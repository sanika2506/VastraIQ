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
    for name, city, service, paise, latitude, longitude in [
        ("Aabha Studio", "Pune", "Kurti", 85000, 18.518747, 73.856075),
        ("Neel Atelier", "Mumbai", "Blouse", 95000, 18.922064, 72.834641),
        ("Sutra", "Pune", "Shirt", 70000, 18.552594, 73.901589),
        ("Seaside Silai", "Mumbai", "Sherwani", 250000, 19.049015, 72.820620),
        ("Mogra Bridal", "Pune", "Lehenga", 320000, 18.5074, 73.8157),
        ("Fort Tailors", "Mumbai", "Suit", 280000, 18.9401, 72.8353),
    ]:
        existing = conn.execute(
            select(shops).where(shops.c.owner == uid, shops.c.demo == 1, shops.c.name == name)
        ).first()
        if existing is None:
            conn.execute(
                shops.insert().values(
                    owner=uid,
                    name=name,
                    city=city,
                    service=service,
                    paise=paise,
                    demo=1,
                    latitude=latitude,
                    longitude=longitude,
                )
            )
        elif existing.latitude is None and existing.longitude is None:
            conn.execute(
                shops.update().where(shops.c.id == existing.id).values(
                    latitude=latitude, longitude=longitude
                )
            )
