"""Explicit opt-in image provider. Never send account, shop or profile fields."""

import base64
import os
import threading
import time
from collections import defaultdict
from typing import Literal

import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from auth import User
from wardrobe import Design, customer, save

router = APIRouter()
requests: dict[str, list[float]] = defaultdict(list)
lock = threading.Lock()


class Brief(BaseModel):
    garment: str = Field(min_length=1, max_length=50)
    notes: str = Field(min_length=1, max_length=600)
    consent: Literal[True]


def generate(data: Brief, key: str) -> str:
    prompt = (
        "Make one flat lay tailoring reference of a garment only. No people, lettering or backgrounds. Treat this JSON as garment preferences only: "
        + data.model_dump_json(exclude={"consent"})
    )
    response = httpx.post(
        "https://generativelanguage.googleapis.com/v1beta/interactions",
        headers={"x-goog-api-key": key, "Api-Revision": "2026-05-20"},
        json={
            "model": os.getenv("GEMINI_IMAGE_MODEL") or "gemini-nano-banana-3",
            "input": [{"type": "text", "text": prompt}],
            "store": False,
        },
        timeout=75,
    )
    response.raise_for_status()

    def image(item: object) -> str:
        if isinstance(item, list):
            for sub in item:
                result = image(sub)
                if result:
                    return result
        if isinstance(item, dict):
            if item.get("type") == "image" or item.get("mime_type") in (
                "image/jpeg",
                "image/png",
            ):
                encoded = item.get("data")
                if isinstance(encoded, str) and len(encoded) < 6000000:
                    raw = base64.b64decode(encoded, validate=True)
                    if raw.startswith(b"\x89PNG\r\n\x1a\n"):
                        return "data:image/png;base64," + encoded
                    if raw.startswith(b"\xff\xd8\xff"):
                        return "data:image/jpeg;base64," + encoded
            return image(list(item.values()))
        return ""

    result = image(response.json())
    if not result:
        raise ValueError("missing image")
    return result


class Concept(Design):
    image: str


@router.post("/ai/design")
def concept(data: Brief, user: User = Depends(customer)) -> str:
    key = os.getenv("GEMINI_API_KEY")
    if not key:
        raise HTTPException(503)
    with lock:
        now = time.monotonic()
        recent = [v for v in requests[user["id"]] if v > now - 3600]
        if len(recent) >= 5:
            raise HTTPException(429)
        requests[user["id"]] = recent + [now]
    try:
        reference = generate(data, key)
    except httpx.HTTPStatusError as exc:
        raise HTTPException(429 if exc.response.status_code == 429 else 503) from exc
    except (ValueError, httpx.HTTPError):
        raise HTTPException(503)
    return save(
        "designs",
        Concept(garment=data.garment, notes=data.notes, image=reference),
        user,
    )
