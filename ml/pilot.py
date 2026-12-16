"""Prepare a limited TextileClass-7 experiment. Never treat dates as verified sample IDs."""

import hashlib
import json
import re
from collections import defaultdict
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

HASH = "b90f79d1a54c1c1d8a1b95d466525ede394a2fd8c3affd83a69b97c9f8e3c242"


def prepare(sheets: bool = True) -> None:
    with ZipFile("datasets/full.zip") as archive:
        raw = archive.read(next(n for n in archive.namelist() if n.endswith(".zip")))
    if hashlib.sha256(raw).hexdigest() != HASH:
        raise ValueError("Unexpected archive")
    output = Path("datasets/pilot")
    output.mkdir(exist_ok=True)
    with ZipFile(BytesIO(raw)) as z:
        groups: dict[tuple[str, str], list[str]] = defaultdict(list)
        for n in sorted(z.namelist()):
            m = re.fullmatch(r"[^/]+/(Denim|Wool)/IMG_?(2026\d{4})_?(\d{6}).*jpg", n)
            if m:
                groups[m.group(1), m.group(2)].append(n)
        print({str(k): len(v) for k, v in groups.items()})
        manifest: dict[str, list[str]] = defaultdict(list)
        seen = set()
        for (label, day), files in sorted(groups.items()):
            split = {
                "20260523": "train",
                "20260527": "test",
                "20260603": "validation",
                "20260601": "validation",
            }.get(day)
            if not split:
                continue
            for n in files:
                source = n.split(".rf.")[0]
                if source in seen:
                    continue
                seen.add(source)
                data = z.read(n)
                digest = hashlib.sha256(data).hexdigest()
                if digest in seen:
                    continue
                seen.add(digest)
                key = label + "-" + split
                path = output / (key + "-" + str(len(manifest[key])) + ".jpg")
                path.write_bytes(data)
                manifest[key].append(n)
        (output / "manifest.json").write_text(json.dumps(manifest, indent=2))
        if not sheets:
            return
        from PIL import Image, ImageDraw

        for key, paths in manifest.items():
            for start in range(0, len(paths), 100):
                sheet = Image.new(
                    "RGB",
                    (800, 94 * ((len(paths[start : start + 100]) + 9) // 10)),
                    "white",
                )
                draw = ImageDraw.Draw(sheet)
                for i, _ in enumerate(paths[start : start + 100]):
                    with Image.open(
                        output / (key + "-" + str(start + i) + ".jpg")
                    ) as im:
                        x, y = i % 10 * 80, i // 10 * 94
                        sheet.paste(im.resize((80, 80)), (x, y))
                        draw.text((x, y + 80), str(start + i), fill="black")
                sheet.save(output / (key + str(start) + ".jpg"))


if __name__ == "__main__":
    prepare()
