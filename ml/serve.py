"""Private CPU worker. Only the authenticated API can reach this compose service."""

import hashlib
import io
import json
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

import torch
from PIL import Image, ImageOps
from torchvision.models import MobileNet_V3_Small_Weights, mobilenet_v3_small


def load() -> tuple[torch.nn.Module, dict[str, object]]:
    report = json.loads(Path("output/report.json").read_text())
    path = Path("output/fabric.pt")
    if hashlib.sha256(path.read_bytes()).hexdigest() != report["version"]:
        raise ValueError("Model checksum mismatch")
    net = mobilenet_v3_small(num_classes=len(report["classes"]))
    net.load_state_dict(torch.load(path, map_location="cpu", weights_only=True))
    return net.eval(), report


torch.set_num_threads(2)
model, card = load()
transform = MobileNet_V3_Small_Weights.DEFAULT.transforms()


class Handler(BaseHTTPRequestHandler):
    @torch.inference_mode()
    def do_POST(self) -> None:
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 3000000:
                raise ValueError
            with Image.open(
                io.BytesIO(self.rfile.read(size)), formats=["JPEG", "PNG"]
            ) as im:
                if im.width * im.height > 12000000:
                    raise ValueError
                image = transform(ImageOps.exif_transpose(im).convert("RGB"))
        except (OSError, ValueError, Image.DecompressionBombError):
            self.send_error(422)
            return
        prediction = model(image.unsqueeze(0)).softmax(1)[0]
        score = float(prediction.max())
        labels = card["classes"]
        assert isinstance(labels, list)
        threshold = card["threshold"]
        assert isinstance(threshold, (int, float))
        answer = dict(
            predicted_class=labels[int(prediction.argmax())]
            if score >= threshold
            else None,
            confidence=score,
            requires_confirmation=True,
            model_version=card["version"],
            classes=labels,
            pilot=card.get("pilot", False),
        )
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(answer).encode())


HTTPServer(("0.0.0.0", 8090), Handler).serve_forever()
