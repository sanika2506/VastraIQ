"""Store optional visual references separately from reusable designs."""

import sqlalchemy as sa
from alembic import op

revision = "c4016a0b25aa"
down_revision = "9a317de52b1a"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "order_references",
        sa.Column("booking", sa.String(36), sa.ForeignKey("orders.id"), primary_key=True),
        sa.Column("payload", sa.String(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("order_references")
