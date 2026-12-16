import os

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request

from auth import User, current

router = APIRouter()


@router.post("/ai/fabric-classify")
async def classify(request: Request, user: User = Depends(current)) -> User:
    url = os.getenv("FABRIC_WORKER")
    if not url:
        raise HTTPException(503)
    if request.headers.get("Content-Type") not in ("image/jpeg", "image/png"):
        raise HTTPException(415)
    data = bytearray()
    async for chunk in request.stream():
        if len(data) + len(chunk) > 3000000:
            raise HTTPException(413)
        data.extend(chunk)
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            res = await client.post(url, content=bytes(data))
            if res.status_code == 422:
                raise HTTPException(422)
            res.raise_for_status()
            return dict(res.json())
    except httpx.HTTPError:
        raise HTTPException(503)
