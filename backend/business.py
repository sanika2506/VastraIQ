import json
import time
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, model_validator
from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError

from auth import User, current, role
from db import engine, entries, for_table, history, orders, shops
from wardrobe import cipher, customer

router = APIRouter()
tailor = role("tailor")


def now() -> int:
    return int(time.time())


class StoreLocation(BaseModel):
    address: str | None = Field(default=None, max_length=200)
    latitude: float | None = Field(default=None, ge=-90, le=90, allow_inf_nan=False)
    longitude: float | None = Field(default=None, ge=-180, le=180, allow_inf_nan=False)
    hours: str | None = Field(default=None, max_length=120)
    phone: str | None = Field(default=None, pattern=r"^\+?[0-9][0-9 ()-]{5,23}$")

    @model_validator(mode="after")
    def complete_pin(self) -> "StoreLocation":
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("Latitude and longitude must be supplied together")
        return self


class Store(StoreLocation):
    name: str = Field(min_length=2, max_length=80)
    city: str = Field(min_length=2, max_length=60)
    service: str = Field(min_length=2, max_length=80)
    paise: int = Field(gt=0, le=100000000)


@router.post("/shops")
def publish(data: Store, user: User = Depends(tailor)) -> str:
    with engine.begin() as c:
        return str(
            c.scalar(
                shops.insert()
                .values(**data.model_dump(), owner=user["id"])
                .returning(shops.c.id)
            )
        )


@router.patch("/shops/{shop_id}/location")
def update_location(
    shop_id: str, data: StoreLocation, user: User = Depends(tailor)
) -> str:
    with engine.begin() as c:
        changed = c.scalar(
            update(shops)
            .where(shops.c.id == shop_id, shops.c.owner == user["id"])
            .values(**data.model_dump())
            .returning(shops.c.id)
        )
    if changed is None:
        raise HTTPException(404)
    return str(changed)


class Booking(BaseModel):
    shop: str
    slot: int
    design: str
    profile: str = ""


@router.post("/orders")
def request_quote(data: Booking, user: User = Depends(customer)) -> str:
    if data.slot <= now() or data.slot > now() + 31536000 or data.slot % 3600 != 1800:
        raise HTTPException(422)
    if not 10 <= ((data.slot + 19800) // 3600) % 24 <= 17:
        raise HTTPException(422)
    try:
        with engine.begin() as c:
            if not c.scalar(select(shops.c.id).where(shops.c.id == data.shop)):
                raise HTTPException(404)

            def snapshot(kind: str, key: str) -> str:
                table = for_table[kind]
                payload = c.scalar(
                    select(table.c.payload).where(
                        table.c.id == key, table.c.owner == user["id"]
                    )
                )
                if not payload:
                    raise HTTPException(404)
                return str(payload)

            key = str(
                c.scalar(
                    orders.insert()
                    .values(
                        owner=user["id"],
                        shop=data.shop,
                        slot=data.slot,
                        design=snapshot("designs", data.design),
                        profile=snapshot("measurements", data.profile)
                        if data.profile
                        else None,
                        state="QUOTE_REQUESTED",
                    )
                    .returning(orders.c.id)
                )
            )
            c.execute(
                history.insert().values(
                    booking=key, owner=user["id"], state="QUOTE_REQUESTED", stamp=now()
                )
            )
            return key
    except IntegrityError:
        raise HTTPException(409)


steps = [
    "QUOTE_REQUESTED",
    "QUOTED",
    "CONFIRMED",
    "FABRIC_RECEIVED",
    "CUTTING",
    "STITCHING",
    "QUALITY_CHECK",
    "READY_FOR_DELIVERY",
    "DELIVERED",
    "COMPLETED",
]
scope = orders.join(shops)


@router.get("/orders")
def mine(user: User = Depends(current)) -> list[User]:
    with engine.connect() as c:
        result = []
        for row in c.execute(
            select(orders, shops.c.name)
            .select_from(scope)
            .where((orders.c.owner == user["id"]) | (shops.c.owner == user["id"]))
            .order_by(orders.c.slot)
        ).mappings():
            item = dict(row)
            for k in ["design", "profile"]:
                if item[k]:
                    item[k] = json.loads(cipher.decrypt(item[k]))
            item["history"] = [
                dict(r)
                for r in c.execute(
                    select(history.c.state, history.c.stamp)
                    .where(history.c.booking == row.id)
                    .order_by(history.c.stamp)
                ).mappings()
            ]
            result.append(item)
        return result


class Review(BaseModel):
    rating: int = Field(ge=1, le=5, strict=True)
    review: str = Field(max_length=400)


@router.post("/orders/{key}/review")
def review_order(key: str, data: Review, user: User = Depends(customer)) -> None:
    with engine.begin() as c:
        saved = c.scalar(
            update(orders)
            .where(
                orders.c.id == key,
                orders.c.owner == user["id"],
                orders.c.state == "COMPLETED",
                orders.c.rating.is_(None),
            )
            .values(rating=data.rating, review=data.review.strip())
            .returning(orders.c.id)
        )
        if saved is None:
            raise HTTPException(409)


class Change(BaseModel):
    state: str
    paise: int | None = Field(None, gt=0, le=100000000)


@router.patch("/orders/{key}/status")
def advance(key: str, data: Change, user: User = Depends(current)) -> None:
    with engine.begin() as c:
        r = (
            c.execute(
                select(orders, shops.c.owner.label("vendor"))
                .select_from(scope)
                .where(orders.c.id == key)
                .with_for_update()
            )
            .mappings()
            .first()
        )
        if not r or user["id"] not in (r.owner, r.vendor):
            raise HTTPException(404)
        if (
            data.state not in steps
            or steps.index(data.state) != steps.index(r.state) + 1
        ):
            raise HTTPException(409)
        if user["id"] != (
            r.owner if data.state in ("CONFIRMED", "COMPLETED") else r.vendor
        ):
            raise HTTPException(403)
        values: User = {"state": data.state}
        if data.state == "QUOTED":
            if not data.paise:
                raise HTTPException(422)
            values["paise"] = data.paise
        if data.state == "COMPLETED":
            values["profile"] = None
        if not c.execute(
            update(orders)
            .where(orders.c.id == key, orders.c.state == r.state)
            .values(**values)
        ).rowcount:
            raise HTTPException(409)
        c.execute(
            history.insert().values(
                owner=user["id"], booking=key, state=data.state, stamp=now()
            )
        )


@router.delete("/orders/{key}/share")
def revoke(key: str, user: User = Depends(customer)) -> None:
    with engine.begin() as c:
        if not c.execute(
            update(orders)
            .where(orders.c.id == key, orders.c.owner == user["id"])
            .values(profile=None)
        ).rowcount:
            raise HTTPException(404)


class Entry(BaseModel):
    kind: Literal["inventory", "ledger"]
    label: str = Field(min_length=1, max_length=80)
    amount: int = Field(ge=-100000000, le=100000000)
    shop: str


@router.post("/entries")
def record(data: Entry, user: User = Depends(tailor)) -> None:
    with engine.begin() as c:
        if not c.scalar(
            select(shops.c.id)
            .where(shops.c.id == data.shop, shops.c.owner == user["id"])
            .with_for_update()
        ):
            raise HTTPException(403)
        if data.kind == "inventory":
            total = c.scalar(
                select(func.sum(entries.c.amount)).where(
                    entries.c.shop == data.shop,
                    entries.c.kind == data.kind,
                    entries.c.label == data.label,
                )
            )
            if (total or 0) + data.amount < 0:
                raise HTTPException(409)
        c.execute(entries.insert().values(**data.model_dump(), stamp=now()))


@router.get("/entries")
def journal(user: User = Depends(tailor)) -> list[User]:
    with engine.connect() as c:
        return [
            dict(r)
            for r in c.execute(
                select(entries)
                .join(shops)
                .where(shops.c.owner == user["id"])
                .order_by(entries.c.stamp.desc())
            ).mappings()
        ]
