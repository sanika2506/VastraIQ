from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image

from train import train

with TemporaryDirectory() as temp:
    root = Path(temp)
    for i in range(10):
        d = root / str(i % 2) / str(i)
        d.mkdir(parents=True)
        Image.new("RGB", (256, 256), (i * 20, 60, 80)).save(d / "fixture.png")
    train(root, root, smoke=True)
