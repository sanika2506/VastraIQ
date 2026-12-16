import random

import pytest

from packing import Fabric, Piece, Rect, optimize, validate


def test_limits() -> None:
    p = Piece(width=100, height=80)
    f = Fabric(width=90, length=200, pieces=[p])
    with pytest.raises(ValueError):
        optimize(f)
    p.rotate = True
    assert optimize(f)["remaining"] == 100
    p.count = 2
    f.gap = 1
    with pytest.raises(ValueError):
        optimize(f)
    assert not validate(f, [p, p], {0: Rect(0, 0, 80, 100), 1: Rect(0, 99, 80, 100)})
    assert not validate(f, [p], {0: Rect(0, 0, 100, 80)})


def test_benchmark() -> None:
    rng = random.Random(42)
    results = []
    for _ in range(100):
        f = Fabric(
            width=1400,
            length=50000,
            seam=10,
            gap=5,
            pieces=[
                Piece(
                    width=rng.randint(100, 700),
                    height=rng.randint(150, 900),
                    rotate=i % 2 == 0,
                )
                for i in range(50)
            ],
        )
        r = optimize(f)
        assert len(r["best"]["rects"]) == 50 and r["savings"] >= 0
        results.append(r)
    print(
        "Mean savings",
        sum(r["savings"] for r in results) / 100,
        "Max ms",
        max(r["ms"] for r in results),
    )
