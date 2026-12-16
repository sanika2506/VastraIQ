"""Expected path: datasets/<class>/<physical_sample_id>/<photo>."""

import random
from hashlib import sha256
from pathlib import Path


def partition(root: Path) -> tuple[list[str], dict[str, list[tuple[Path, int]]]]:
    rng = random.Random(42)
    labels = sorted(p.name for p in root.iterdir() if p.is_dir())
    if len(labels) < 2:
        raise ValueError("Need at least two reviewed fabric classes")
    result: dict[str, list[tuple[Path, int]]] = {
        "train": [],
        "validation": [],
        "test": [],
    }
    samples: set[str] = set()
    hashes: set[bytes] = set()
    for i, label in enumerate(labels):
        groups = sorted(g for g in (root / label).iterdir() if g.is_dir())
        if len(groups) < 5:
            raise ValueError("Need >=5 distinct physical samples for " + label)
        rng.shuffle(groups)
        n = max(1, len(groups) // 5)
        for j, g in enumerate(groups):
            if g.name in samples:
                raise ValueError("Reused physical sample ID: " + g.name)
            samples.add(g.name)
            split = "test" if j < n else "validation" if j < 2 * n else "train"
            files = sorted(
                p for p in g.iterdir() if p.suffix.lower() in (".jpg", ".jpeg", ".png")
            )
            if not files:
                raise ValueError("Missing photos in " + str(g))
            for p in files:
                digest = sha256(p.read_bytes()).digest()
                if digest in hashes:
                    raise ValueError("Duplicate photo: " + str(p))
                hashes.add(digest)
                result[split].append((p, i))
    return labels, result
