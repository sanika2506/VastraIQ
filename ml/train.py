"""Train from locally audited photos. No raw images leave this process."""

import hashlib
import json
import random
import time
from pathlib import Path
from typing import Any

import torch
from PIL import Image, ImageOps
from sklearn.metrics import classification_report, confusion_matrix, f1_score
from torch import nn
from torch.utils.data import DataLoader, Dataset
from torchvision import transforms as T
from torchvision.models import MobileNet_V3_Small_Weights, mobilenet_v3_small

from samples import partition

weights = MobileNet_V3_Small_Weights.DEFAULT


class Photos(Dataset[tuple[torch.Tensor, int]]):
    def __init__(self, items: list[tuple[Path, int]], training: bool) -> None:
        self.items = items
        self.transform = (
            T.Compose(
                [T.RandomHorizontalFlip(), T.RandomRotation(8), weights.transforms()]
            )
            if training
            else weights.transforms()
        )

    def __len__(self) -> int:
        return len(self.items)

    def __getitem__(self, index: int) -> tuple[torch.Tensor, int]:
        path, label = self.items[index]
        with Image.open(path) as image:
            return self.transform(ImageOps.exif_transpose(image).convert("RGB")), label


def train(root: Path, out: Path, *, smoke: bool = False, pilot: bool = False) -> None:
    torch.set_num_threads(2)
    torch.manual_seed(42)
    random.seed(42)
    if pilot:
        from selection import selected

        labels, parts = selected(root)
    else:
        labels, parts = partition(root)
    loaders = {
        k: DataLoader(Photos(v, k == "train"), batch_size=8, shuffle=k == "train")
        for k, v in parts.items()
    }
    model = mobilenet_v3_small(weights=None if smoke else weights)
    model.requires_grad_(False)
    model.classifier[-1] = nn.Linear(model.classifier[-1].in_features, len(labels))

    def epoch(lr: float) -> None:
        model.train()
        for m in model.modules():
            if isinstance(m, nn.BatchNorm2d):
                m.eval()
        opt = torch.optim.AdamW(
            (p for p in model.parameters() if p.requires_grad), lr=lr
        )
        for x, y in loaders["train"]:
            opt.zero_grad()
            loss = nn.functional.cross_entropy(model(x), y)
            loss.backward()
            opt.step()

    @torch.inference_mode()
    def evaluate(split: str) -> tuple[list[int], list[int], list[float]]:
        model.eval()
        truth: list[int] = []
        predictions: list[int] = []
        scores: list[float] = []
        for x, y in loaders[split]:
            prob, choice = model(x).softmax(1).max(1)
            truth.extend(y.tolist())
            predictions.extend(choice.tolist())
            scores.extend(prob.tolist())
        return truth, predictions, scores

    epoch(0.001)
    baseline = float(f1_score(*evaluate("validation")[:2], average="macro"))
    model.features[-2:].requires_grad_(True)
    for _ in range(1 if smoke else 4):
        epoch(0.0001)
    truth, pred, scores = evaluate("validation")
    # Minimum confidence achieving 80% empirical precision on accepted validation photos.
    threshold = 1.01
    for cutoff in sorted(set(scores)):
        accepted = [a == b for a, b, s in zip(truth, pred, scores) if s >= cutoff]
        if (
            len(accepted) >= max(5, len(scores) // 4)
            and sum(accepted) / len(accepted) >= 0.8
        ):
            threshold = cutoff
            break
    start = time.perf_counter()
    y, p, conf = evaluate("test")
    elapsed = time.perf_counter() - start
    report: dict[str, Any] = {
        "baseline_validation_macro_f1": baseline,
        "classes": labels,
        "threshold": threshold,
        "test": classification_report(
            y, p, target_names=labels, output_dict=True, zero_division=0
        ),
        "confusion_matrix": confusion_matrix(y, p).tolist(),
        "rejected": sum(v < threshold for v in conf) / len(conf),
        "batch_including_io_ms_per_image": 1000 * elapsed / len(conf),
        "images": {k: len(v) for k, v in parts.items()},
    }
    if smoke:
        print("Synthetic pipeline smoke test passed. No model or metrics saved.")
        return
    out.mkdir(exist_ok=True)
    path = out / "fabric.pt"
    torch.save(model.state_dict(), path)
    report["pilot"] = pilot
    report["version"] = hashlib.sha256(path.read_bytes()).hexdigest()
    (out / "report.json").write_text(json.dumps(report, indent=2))


if __name__ == "__main__":
    train(Path("datasets/reviewed"), Path("output"))
