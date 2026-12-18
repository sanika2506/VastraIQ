"""One optional public review for each completed order."""

import sqlalchemy as sa
from alembic import op

revision = "9a317de52b1a"
down_revision = "a78c4269df15"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("orders", sa.Column("rating", sa.Integer()))
    op.add_column("orders", sa.Column("review", sa.String(400)))


def downgrade() -> None:
    op.drop_column("orders", "review")
    op.drop_column("orders", "rating")
