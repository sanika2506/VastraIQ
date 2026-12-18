import json
import os
from typing import Literal

from cryptography.fernet import Fernet
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import delete, select

from auth import User, role
from db import engine, for_table, orders, shops

router = APIRouter()
customer = role("customer")
cipher = Fernet(os.environ["DATA_KEY"])


class Profile(BaseModel):
    name: str = Field(min_length=1, max_length=50)
    mm: dict[
        Literal[
            "chest",
            "waist",
            "hip",
            "shoulder",
            "sleeve",
            "length",
            "neck",
            "armhole",
            "inseam",
        ],
        int,
    ] = Field(min_length=1)


class GarmentPreview(BaseModel):
    color: str = Field(pattern=r"^#[0-9a-fA-F]{6}$")
    neckline: Literal["round", "v", "square", "collared"]
    sleeve: Literal["sleeveless", "short", "three-quarter", "long"]
    pattern: Literal["solid", "stripes", "dots"]


class Design(BaseModel):
    garment: str = Field(min_length=1, max_length=50)
    notes: str = Field(min_length=1, max_length=600)
    preview: GarmentPreview | None = None


@router.get("/shops")
def browse() -> list[User]:
    with engine.connect() as c:
        listings = [
            dict(r) for r in c.execute(select(shops).order_by(shops.c.paise)).mappings()
        ]
        public: dict[str, list[User]] = {}
        for row in c.execute(
            select(orders.c.shop, orders.c.rating, orders.c.review)
            .where(orders.c.rating.is_not(None), orders.c.state == "COMPLETED")
            .order_by(orders.c.slot.desc())
        ):
            public.setdefault(row.shop, []).append(
                dict(rating=row.rating, review=row.review)
            )
        for listing in listings:
            listing["reviews"] = public.get(listing["id"], [])
        return listings


@router.get("/shops/{slug}")
def shop(slug: str) -> User:
    with engine.connect() as c:
        r = c.execute(select(shops).where(shops.c.id == slug)).mappings().first()
        if not r:
            raise HTTPException(404)
        return dict(r)


def save(kind: str, data: BaseModel, user: User) -> str:
    with engine.begin() as c:
        return str(
            c.execute(
                for_table[kind]
                .insert()
                .returning(for_table[kind].c.id)
                .values(
                    owner=user["id"],
                    payload=cipher.encrypt(
                        data.model_dump_json(exclude_none=True).encode()
                    ).decode(),
                )
            ).scalar_one()
        )


@router.post("/measurements")
def profile(data: Profile, user: User = Depends(customer)) -> str:
    if not all(1 <= v <= 5000 for v in data.mm.values()):
        raise HTTPException(422)
    return save("measurements", data, user)


@router.post("/designs")
def design(data: Design, user: User = Depends(customer)) -> str:
    return save("designs", data, user)


Kind = Literal["designs", "measurements"]


@router.get("/{kind}")
def records(kind: Kind, user: User = Depends(customer)) -> list[User]:
    table = for_table[kind]
    with engine.connect() as c:
        return [
            dict(id=r.id, **json.loads(cipher.decrypt(r.payload)))
            for r in c.execute(select(table).where(table.c.owner == user["id"]))
        ]


@router.delete("/{kind}/{key}")
def remove(kind: Kind, key: str, user: User = Depends(customer)) -> None:
    table = for_table[kind]
    with engine.begin() as c:
        if not c.execute(
            delete(table).where(table.c.id == key, table.c.owner == user["id"])
        ).rowcount:
            raise HTTPException(404)
