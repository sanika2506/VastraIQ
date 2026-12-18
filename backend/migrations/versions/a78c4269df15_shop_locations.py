"""Add opt-in public shop locations and contact details."""

import sqlalchemy as sa
from alembic import op

revision = "a78c4269df15"
down_revision = "bbe8d9d4d00c"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("shops", sa.Column("address", sa.String(200)))
    op.add_column("shops", sa.Column("latitude", sa.Float()))
    op.add_column("shops", sa.Column("longitude", sa.Float()))
    op.add_column("shops", sa.Column("hours", sa.String(120)))
    op.add_column("shops", sa.Column("phone", sa.String(25)))


def downgrade() -> None:
    for column in ("phone", "hours", "longitude", "latitude", "address"):
        op.drop_column("shops", column)
