import json
import time

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select

from auth import User, role
from db import engine, layouts
from packing import Fabric, optimize

router = APIRouter(prefix="/optimizer/layouts")
tailor = role("tailor")


@router.post("")
def create(f: Fabric, user: User = Depends(tailor)) -> User:
    try:
        result = optimize(f)
    except ValueError as e:
        raise HTTPException(422, str(e))
    with engine.begin() as c:
        result["id"] = c.scalar(
            layouts.insert()
            .values(owner=user["id"], data=json.dumps(result), stamp=int(time.time()))
            .returning(layouts.c.id)
        )
    return result


@router.get("")
def saved(user: User = Depends(tailor)) -> list[User]:
    with engine.connect() as c:
        return [
            dict(id=r.id, **json.loads(r.data))
            for r in c.execute(
                select(layouts)
                .where(layouts.c.owner == user["id"])
                .order_by(layouts.c.stamp.desc())
                .limit(30)
            )
        ]
