"""Copy the private Render database during the one-time cutover."""

import os

import psycopg
from psycopg import sql


TABLES = (
    "users", "sessions", "shops", "measurements", "designs", "orders",
    "history", "entries", "layouts",
)


def migrate() -> None:
    source_url = os.environ["MIGRATION_SOURCE_URL"].replace(
        "postgresql+psycopg://", "postgresql://", 1
    )
    target_url = os.environ["MIGRATION_TARGET_URL"]
    with psycopg.connect(target_url, connect_timeout=15) as target:
        target.execute("SELECT pg_advisory_xact_lock(5737291)")
        target.execute("CREATE SCHEMA IF NOT EXISTS vastraiq_cutover")
        target.execute(
            "CREATE TABLE IF NOT EXISTS vastraiq_cutover.completed "
            "(completed_at timestamptz NOT NULL DEFAULT now())"
        )
        if target.execute("SELECT 1 FROM vastraiq_cutover.completed").fetchone():
            print("Database copy already completed.", flush=True)
            return

        relations = [sql.Identifier("public", table) for table in TABLES]
        with psycopg.connect(source_url, connect_timeout=15) as source:
            source.execute("SET LOCAL lock_timeout = '20s'")
            source.execute(
                sql.SQL("LOCK TABLE {} IN SHARE ROW EXCLUSIVE MODE").format(
                    sql.SQL(", ").join(relations)
                )
            )
            if source.execute("SELECT version_num FROM alembic_version").fetchall() != (
                target.execute("SELECT version_num FROM alembic_version").fetchall()
            ):
                raise RuntimeError("Source and target schema revisions differ")

            counts = {}
            for table, relation in zip(TABLES, relations, strict=True):
                count = sql.SQL("SELECT count(*) FROM {}").format(relation)
                if target.execute(count).fetchone() != (0,):
                    raise RuntimeError(f"Target table {table} already contains data")
                cursor = source.execute(
                    sql.SQL("SELECT * FROM {} LIMIT 0").format(relation)
                )
                columns = sql.SQL(", ").join(
                    sql.Identifier(column.name) for column in cursor.description
                )
                copy_table = sql.SQL("COPY {} ({})").format(relation, columns)
                with source.cursor().copy(
                    copy_table + sql.SQL(" TO STDOUT")
                ) as reader, target.cursor().copy(
                    copy_table + sql.SQL(" FROM STDIN")
                ) as writer:
                    for block in reader:
                        writer.write(block)
                source_count = source.execute(count).fetchone()
                if target.execute(count).fetchone() != source_count:
                    raise RuntimeError(f"Row counts differ for {table}")
                counts[table] = source_count[0]

            # The old service can still receive traffic until Render promotes
            # this instance. Block late writes with a time-limited guard.
            source.execute("CREATE SCHEMA IF NOT EXISTS vastraiq_cutover")
            source.execute(
                "CREATE TABLE IF NOT EXISTS vastraiq_cutover.pause "
                "(until_at timestamptz NOT NULL)"
            )
            source.execute("TRUNCATE vastraiq_cutover.pause")
            source.execute(
                "INSERT INTO vastraiq_cutover.pause VALUES "
                "(clock_timestamp() + interval '15 minutes')"
            )
            source.execute("""
                CREATE OR REPLACE FUNCTION vastraiq_cutover.block_late_writes()
                RETURNS trigger LANGUAGE plpgsql AS $$
                BEGIN
                    IF EXISTS (SELECT 1 FROM vastraiq_cutover.pause
                               WHERE until_at > clock_timestamp()) THEN
                        RAISE EXCEPTION 'VastraIQ database switch in progress'
                            USING ERRCODE = '55000';
                    END IF;
                    RETURN NULL;
                END;
                $$
                """)
            for relation in relations:
                source.execute(
                    sql.SQL("""
                        CREATE OR REPLACE TRIGGER vastraiq_block_late_writes
                        BEFORE INSERT OR UPDATE OR DELETE OR TRUNCATE ON {}
                        FOR EACH STATEMENT
                        EXECUTE FUNCTION vastraiq_cutover.block_late_writes()
                        """).format(relation)
                )
            target.execute("INSERT INTO vastraiq_cutover.completed DEFAULT VALUES")
        target.commit()
    print(f"Database copy validated. Rows by table: {counts}", flush=True)


if __name__ == "__main__":
    try:
        migrate()
    except Exception as error:
        raise SystemExit(
            f"Database copy failed ({type(error).__name__}, "
            f"SQLSTATE {getattr(error, 'sqlstate', None)})."
        ) from None
