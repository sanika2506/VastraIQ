import hashlib
import os
import secrets
import time
from typing import Any, Literal

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import APIRouter, Cookie, Depends, FastAPI, Header, HTTPException, Response
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError

from db import engine, sessions, users

app = FastAPI(title="VastraIQ")
hasher = PasswordHasher()


def guard(x_silai: str = Header()) -> None:
    if x_silai != "1":
        raise HTTPException(403)


api = APIRouter(prefix="/api/v1", dependencies=[Depends(guard)])


class Login(BaseModel):
    email: EmailStr
    password: str = Field(min_length=10, max_length=128)


class Signup(Login):
    role: Literal["customer", "tailor"]


def digest(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


User = dict[str, Any]


def current(silai: str = Cookie("")) -> User:
    with engine.connect() as c:
        row = (
            c.execute(
                select(users.c.id, users.c.email, users.c.role)
                .join(sessions)
                .where(
                    sessions.c.digest == digest(silai), sessions.c.expires > time.time()
                )
            )
            .mappings()
            .first()
        )
        if not row:
            raise HTTPException(401)
        return dict(row)


def role(required: str) -> Any:
    def check(user: User = Depends(current)) -> User:
        if user["role"] != required:
            raise HTTPException(403)
        return user

    return check


@api.post("/register")
def register(data: Signup, response: Response) -> User:
    try:
        with engine.begin() as c:
            c.execute(
                users.insert().values(
                    email=data.email.lower(),
                    password=hasher.hash(data.password),
                    role=data.role,
                )
            )
    except IntegrityError:
        raise HTTPException(409)
    return login(data, response)


@api.post("/login")
def login(data: Login, response: Response) -> User:
    with engine.begin() as c:
        row = (
            c.execute(select(users).where(users.c.email == data.email.lower()))
            .mappings()
            .first()
        )
        if not row:
            raise HTTPException(401)
        try:
            hasher.verify(row.password, data.password)
        except VerifyMismatchError:
            raise HTTPException(401)
        token = secrets.token_urlsafe(32)
        c.execute(
            sessions.insert().values(
                owner=row.id, digest=digest(token), expires=int(time.time()) + 86400
            )
        )
        response.set_cookie(
            "silai",
            token,
            max_age=86400,
            httponly=True,
            samesite="strict",
            secure=os.getenv("HTTPS") == "1",
        )
        return dict(id=row.id, email=row.email, role=row.role)


@api.post("/logout")
def logout(response: Response, silai: str = Cookie("")) -> None:
    with engine.begin() as c:
        c.execute(delete(sessions).where(sessions.c.digest == digest(silai)))
    response.delete_cookie("silai")


@api.get("/me")
def me(user: User = Depends(current)) -> User:
    return user


@api.get("/dashboard")
def dashboard(user: User = Depends(role("tailor"))) -> User:
    return user
