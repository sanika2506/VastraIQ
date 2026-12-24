import base64
from io import BytesIO

from fastapi import HTTPException
from PIL import Image, ImageOps
from pydantic import BaseModel, Field

from wardrobe import cipher


class Mark(BaseModel):
    x: float = Field(ge=0, le=1, allow_inf_nan=False)
    y: float = Field(ge=0, le=1, allow_inf_nan=False)


class Reference(BaseModel):
    jpeg: str = Field(min_length=4, max_length=2_000_000)
    note: str = Field(default="", max_length=400)
    marks: list[Mark] = Field(default_factory=list, max_length=6)


def protect_reference(photo: Reference) -> str:
    """Accept bounded JPEG pixels only. Never retain source metadata."""
    try:
        raw = base64.b64decode(photo.jpeg, validate=True)
        with Image.open(BytesIO(raw), formats=["JPEG"]) as source:
            if max(source.size) > 2400 or min(source.size) < 16:
                raise HTTPException(422, "Unsupported image size")
            clean = ImageOps.exif_transpose(source).convert("RGB")
            clean.thumbnail((1280, 1280), Image.Resampling.LANCZOS)
            clean.info.clear()
            output = BytesIO()
            clean.save(output, "JPEG", quality=86)
    except (OSError, ValueError, Image.DecompressionBombError, SyntaxError) as exc:
        raise HTTPException(422, "Invalid reference photo") from exc
    jpeg = base64.b64encode(output.getvalue()).decode("ascii")
    result = photo.model_copy(update={"jpeg": jpeg})
    return cipher.encrypt(result.model_dump_json().encode()).decode("ascii")
