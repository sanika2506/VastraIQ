"""Explicit demo initialization. Never run against production."""

import os

from sqlalchemy import select

from auth import hasher
from db import engine, shops, users

if os.getenv("APP_ENV") != "demo":
    raise SystemExit("Set APP_ENV=demo on an isolated demo database")
with engine.begin() as c:
    for role in ["customer", "tailor"]:
        email = role + "@example.com"
        if not c.scalar(select(users.c.id).where(users.c.email == email)):
            c.execute(
                users.insert().values(
                    email=email,
                    role=role,
                    password=hasher.hash(os.environ["DEMO_PASSWORD"]),
                )
            )

with engine.begin() as conn:
    uid = conn.scalar(select(users.c.id).where(users.c.email == "tailor@example.com"))
    if not conn.scalar(select(shops.c.id).where(shops.c.owner == uid)):
        for name, city, service, paise in [
            ("Aabha Studio", "Pune", "Kurti", 85000),
            ("Neel Atelier", "Mumbai", "Blouse", 95000),
            ("Sutra", "Pune", "Shirt", 70000),
        ]:
            conn.execute(
                shops.insert().values(
                    owner=uid,
                    name=name,
                    city=city,
                    service=service,
                    paise=paise,
                    demo=1,
                )
            )
