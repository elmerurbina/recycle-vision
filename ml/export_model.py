"""Export to ONNX, check it against PyTorch, measure it, and install it in the app.

    ml/.venv/Scripts/python ml/export_model.py [--name waste-s] [--install]

Writes ml/reports/<name>.json. With --install it also puts the model in the app:
assets/model/waste.onnx, assets/model/model.json and ml/reports/evaluation.json.
Choose between models by their validation scores, so the test scores stay honest.
The test split is used here only, never during training.
"""

import argparse
import datetime
import json
import shutil
from pathlib import Path

import numpy as np
import onnxruntime as ort
import torch
from ultralytics import YOLO
from ultralytics.utils.metrics import box_iou

from prepare_data import LABELS

HERE = Path(__file__).parent.resolve()
DATA = HERE / "data" / "yolo"
SIZE = 512
MODEL_DIR = HERE.parent / "assets" / "model"


def parity(weights: Path, onnx: Path) -> float:
    """Largest difference between the two runtimes on the same input."""
    x = torch.rand(1, 3, SIZE, SIZE, generator=torch.Generator().manual_seed(0))
    net = YOLO(weights).model.float().eval().fuse()
    with torch.no_grad():
        expected = net(x)[0].numpy()
    actual = ort.InferenceSession(str(onnx), providers=["CPUExecutionProvider"]).run(None, {"images": x.numpy()})[0]
    assert actual.shape == (1, 4 + len(LABELS), expected.shape[2]), actual.shape
    # Boxes are in pixels, scores in 0..1: compare both on a 0..1 scale.
    scale = np.array([SIZE] * 4 + [1] * len(LABELS), dtype=np.float32)[None, :, None]
    return float(np.abs((expected - actual) / scale).max())


def measure(model: YOLO, yaml: str, split: str = "test") -> dict:
    r = model.val(data=str(DATA / yaml), split=split, imgsz=SIZE, batch=1, workers=0, rect=False, plots=False, verbose=False)
    b = r.box
    return {
        "precision": round(float(b.mp), 4),
        "recall": round(float(b.mr), 4),
        "mAP50": round(float(b.map50), 4),
        "mAP50_95": round(float(b.map), 4),
        "perClass": {
            LABELS[c]: {"precision": round(float(b.p[i]), 3), "recall": round(float(b.r[i]), 3), "mAP50": round(float(b.ap50[i]), 3)}
            for i, c in enumerate(b.ap_class_index)
        },
    }


def calibration(model: YOLO) -> list:
    """How often the app's answer is right in each confidence band of SRS 6.6."""
    bands = [(0.25, 0.4), (0.4, 0.5), (0.5, 0.6), (0.6, 0.7), (0.7, 0.85), (0.85, 1.01)]
    hits = {b: [0, 0] for b in bands}
    for source in ("garbage", "bower"):
        files = (DATA / f"test_{source}.txt").read_text().split("\n")
        for file in files:
            r = model.predict(file, imgsz=SIZE, conf=0.25, iou=0.45, agnostic_nms=True, max_det=20, rect=False, verbose=False)[0]
            h, w = r.orig_shape
            text = (DATA / "labels" / "test" / f"{Path(file).stem}.txt").read_text().split("\n")
            truth = torch.tensor([[float(v) for v in t.split()] for t in text if t]).reshape(-1, 5)
            xy, wh = truth[:, 1:3] * torch.tensor([w, h]), truth[:, 3:5] * torch.tensor([w, h])
            gt = torch.cat([xy - wh / 2, xy + wh / 2], 1)
            for box, conf, cls in zip(r.boxes.xyxy.cpu(), r.boxes.conf.cpu(), r.boxes.cls.cpu()):
                ok = False
                if len(gt):
                    ious = box_iou(box[None].float(), gt.float())[0]
                    ok = bool(((ious >= 0.5) & (truth[:, 0] == cls)).any())
                band = next(b for b in bands if b[0] <= conf < b[1])
                hits[band][0] += ok
                hits[band][1] += 1
    return [{"from": a, "to": min(b, 1.0), "detections": n, "correct": round(k / n, 3) if n else None} for (a, b), (k, n) in hits.items()]


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--name", default="waste")
    p.add_argument("--install", action="store_true")
    a = p.parse_args()
    weights = HERE / "runs" / a.name / "weights" / "best.pt"
    onnx = Path(YOLO(weights).export(format="onnx", imgsz=SIZE, opset=17, simplify=True, dynamic=False, nms=False))
    difference = parity(weights, onnx)
    assert difference < 1e-2, f"ONNX output differs from PyTorch by {difference}"

    deployed = YOLO(onnx, task="detect")
    base = Path(torch.load(weights, map_location="cpu", weights_only=False)["train_args"]["model"]).stem
    report = {
        "model": base,
        "trainedOn": ["keremberke/garbage-object-detection (CC BY 4.0)", "BowerApp/bower-waste-annotations (MIT)"],
        "inputSize": SIZE,
        "sizeMB": round(onnx.stat().st_size / 1e6, 2),
        "onnxMaxDifference": difference,
        "validation": measure(deployed, "data.yaml", "val"),
        "test": {"all": measure(deployed, "data.yaml"), "garbage": measure(deployed, "garbage.yaml"), "bower": measure(deployed, "bower.yaml")},
        "calibration": calibration(deployed),
    }
    (HERE / "reports").mkdir(exist_ok=True)
    (HERE / "reports" / f"{a.name}.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))
    if not a.install:
        return
    (HERE / "reports" / "evaluation.json").write_text(json.dumps(report, indent=2) + "\n")

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    shutil.copy(onnx, MODEL_DIR / "waste.onnx")
    overall = report["test"]["all"]
    meta = {
        "name": f"{base}-waste",
        "version": datetime.date.today().isoformat(),
        "inputSize": SIZE,
        "labels": LABELS,
        "metrics": {k: overall[k] for k in ("precision", "recall", "mAP50")},
    }
    (MODEL_DIR / "model.json").write_text(json.dumps(meta, indent=2) + "\n")


if __name__ == "__main__":
    main()
