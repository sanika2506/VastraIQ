import os
from uuid import uuid4

from sqlalchemy import (
    Column,
    Float,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    UniqueConstraint,
    create_engine,
)

engine = create_engine(
    os.getenv("DATABASE_URL", "sqlite:///silai.db"), pool_pre_ping=True
)
meta = MetaData()


def pk() -> Column[str]:
    return Column("id", String(36), primary_key=True, default=lambda: str(uuid4()))


def owner() -> Column[str]:
    return Column(
        "owner", String(36), ForeignKey("users.id"), nullable=False, index=True
    )


users = Table(
    "users",
    meta,
    pk(),
    Column("email", String, unique=True, nullable=False),
    Column("password", String, nullable=False),
    Column("role", String, nullable=False),
)
sessions = Table(
    "sessions",
    meta,
    pk(),
    owner(),
    Column("digest", String, unique=True),
    Column("expires", Integer, nullable=False),
)

shops = Table(
    "shops",
    meta,
    pk(),
    owner(),
    Column("name", String, nullable=False),
    Column("city", String, nullable=False),
    Column("service", String, nullable=False),
    Column("paise", Integer, nullable=False),
    Column("demo", Integer, default=0, nullable=False),
    Column("address", String(200)),
    Column("latitude", Float),
    Column("longitude", Float),
    Column("hours", String(120)),
    Column("phone", String(25)),
)
for_table = {}
for name in ["measurements", "designs"]:
    for_table[name] = Table(
        name, meta, pk(), owner(), Column("payload", String, nullable=False)
    )


def shop_key() -> Column[str]:
    return Column(
        "shop", String(36), ForeignKey("shops.id"), nullable=False, index=True
    )


orders = Table(
    "orders",
    meta,
    pk(),
    owner(),
    shop_key(),
    Column("slot", Integer, nullable=False),
    Column("state", String, nullable=False),
    Column("design", String, nullable=False),
    Column("profile", String),
    Column("paise", Integer),
    Column("rating", Integer),
    Column("review", String(400)),
    UniqueConstraint("shop", "slot"),
)
order_references = Table(
    "order_references",
    meta,
    Column("booking", String(36), ForeignKey("orders.id"), primary_key=True),
    Column("payload", String, nullable=False),
)
history = Table(
    "history",
    meta,
    pk(),
    Column("booking", String(36), ForeignKey("orders.id")),
    Column("state", String),
    Column("stamp", Integer),
    owner(),
)
entries = Table(
    "entries",
    meta,
    pk(),
    shop_key(),
    Column("kind", String),
    Column("label", String),
    Column("amount", Integer),
    Column("stamp", Integer),
)
layouts = Table(
    "layouts",
    meta,
    pk(),
    owner(),
    Column("data", String, nullable=False),
    Column("stamp", Integer, nullable=False),
)
