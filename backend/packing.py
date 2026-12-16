"""Rectangle envelopes. All lengths in integral millimetres."""

from itertools import combinations
from time import perf_counter
from typing import Annotated, Any, NamedTuple

from pydantic import BaseModel, Field

Size = Annotated[int, Field(gt=0, le=100000)]


class Piece(BaseModel):
    width: Size
    height: Size
    count: int = Field(default=1, ge=1, le=80)
    rotate: bool = False


class Fabric(BaseModel):
    width: Size
    length: Size
    gap: int = Field(default=0, ge=0, le=500)
    seam: int = Field(default=0, ge=0, le=500)
    pieces: list[Piece] = Field(min_length=1, max_length=80)


class Rect(NamedTuple):
    x: int
    y: int
    w: int
    h: int

    @property
    def right(self) -> int:
        return self.x + self.w

    @property
    def bottom(self) -> int:
        return self.y + self.h


def validate(f: Fabric, items: list[Piece], placed: dict[int, Rect]) -> bool:
    if set(placed) != set(range(len(items))):
        return False
    for i, r in placed.items():
        p = items[i]
        if r.x < 0 or r.y < 0 or r.right > f.width or r.bottom > f.length:
            return False
        size = (r.w - 2 * f.seam, r.h - 2 * f.seam)
        if size != (p.width, p.height) and not (
            p.rotate and size == (p.height, p.width)
        ):
            return False
    for a, b in combinations(placed.values(), 2):
        if min(a.right - b.x, b.right - a.x, a.bottom - b.y, b.bottom - a.y) > -f.gap:
            return False
    return True


def split(free: set[Rect], used: Rect) -> set[Rect]:
    result = set()
    for r in free:
        if (
            r.right <= used.x
            or r.x >= used.right
            or r.bottom <= used.y
            or r.y >= used.bottom
        ):
            result.add(r)
            continue
        if r.x < used.x:
            result.add(Rect(r.x, r.y, used.x - r.x, r.h))
        if used.right < r.right:
            result.add(Rect(used.right, r.y, r.right - used.right, r.h))
        if r.y < used.y:
            result.add(Rect(r.x, r.y, r.w, used.y - r.y))
        if used.bottom < r.bottom:
            result.add(Rect(r.x, used.bottom, r.w, r.bottom - used.bottom))
    return {
        a
        for a in result
        if not any(
            a != b
            and b.x <= a.x
            and b.y <= a.y
            and a.right <= b.right
            and a.bottom <= b.bottom
            for b in result
        )
    }


def pack(f: Fabric, items: list[Piece], mode: int) -> dict[str, Any]:
    # The trailing edge includes a virtual strip so gaps apply only between pieces.
    g = f.gap
    free = {Rect(0, 0, f.width + g, 100000000)}
    shelves: list[Rect] = []
    out: dict[int, Rect] = {}

    def options(p: Piece) -> list[tuple[int, int]]:
        w, h = p.width + 2 * f.seam, p.height + 2 * f.seam
        return [(w, h), (h, w)] if p.rotate else [(w, h)]

    def rank(i: int) -> int:
        p = items[i]
        if mode == 1:
            return p.width * p.height
        if mode == 2:
            return max(p.width, p.height)
        return p.height

    for i in sorted(range(len(items)), key=rank, reverse=True):
        sizes = options(items[i])
        if not mode:
            for j, s in enumerate(shelves):
                fits = [(w, h) for w, h in sizes if w <= s.w and h <= s.h]
                if fits:
                    w, h = fits[0]
                    out[i] = Rect(s.x, s.y, w, h)
                    shelves[j] = Rect(s.x + w + g, s.y, s.w - w - g, s.h)
                    break
            else:
                fits = [(w, h) for w, h in sizes if w <= f.width]
                if not fits:
                    raise ValueError("width")
                w, h = fits[0]
                y = shelves[-1].bottom + g if shelves else 0
                out[i] = Rect(0, y, w, h)
                shelves.append(Rect(w + g, y, f.width - w - g, h))
        else:
            candidates = [
                (r.y + h, min(r.w - w, r.h - h), r.x, Rect(r.x, r.y, w, h))
                for r in free
                for w, h in sizes
                if w + g <= r.w and h + g <= r.h
            ]
            if not candidates:
                raise ValueError("width")
            p1 = min(candidates)[-1]
            out[i] = p1
            free = split(free, Rect(p1.x, p1.y, p1.w + g, p1.h + g))
    used = max(r.bottom for r in out.values())
    if not validate(f.model_copy(update={"length": max(f.length, used)}), items, out):
        raise RuntimeError("invalid geometry")
    return dict(
        length=used,
        utilization=round(
            100 * sum(p.w * p.h for p in out.values()) / (used * f.width), 2
        ),
        rects=[out[i]._asdict() for i in range(len(items))],
        method="MaxRects" if mode else "FFD",
    )


def optimize(f: Fabric) -> dict[str, Any]:
    start = perf_counter()
    items = [p for p in f.pieces for _ in range(p.count)]
    if len(items) > 80:
        raise ValueError("limit")
    baseline = pack(f, items, 0)
    best = min(
        [pack(f, items, m) for m in (1, 2, 3)] + [baseline], key=lambda x: x["length"]
    )
    if best["length"] > f.length:
        raise ValueError("length")
    return dict(
        fabric=f.model_dump(),
        baseline=baseline,
        best=best,
        savings=round(100 * (1 - best["length"] / baseline["length"]), 2),
        remaining=f.length - best["length"],
        ms=round(1000 * (perf_counter() - start), 2),
    )
