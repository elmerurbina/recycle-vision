"""Export to ONNX, check it against PyTorch, measure it, and install it in the app.

    ml/.venv/Scripts/python ml/export_model.py [--name items-s] [--install]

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

from evaluate import files_of, raw, score
from items import LABELS

HERE = Path(__file__).parent.resolve()
DATA = HERE / "data" / "items"
SIZE = 512
SOURCES = ("taco", "bd", "bower", "openimages", "realwaste", "garbage")
EXACT_ITEM_FROM = 0.5  # as in src/config/detection.ts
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


def answers(weights: Path) -> dict:
    """What a user sees: how often the first answer names the right item, or at least the right material."""
    found = {s: raw(weights, files_of(s, "test")) for s in SOURCES}
    out = {}
    for source, f in [*found.items(), ("all", [x for f in found.values() for x in f])]:
        c, bands = score(f, LABELS, EXACT_ITEM_FROM)
        n = c["photos"]
        out[source] = {"photos": n, "answered": round(c["answers"] / n, 3), "item": round(c["item"] / n, 3), "material": round(c["material"] / n, 3)}
    out["bySureness"] = [
        {"from": low, "answers": b["answers"], "item": round(b["item"] / b["answers"], 3), "material": round(b["material"] / b["answers"], 3)}
        for low, b in sorted(bands.items())
    ]
    return out


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--name", default="items-n")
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
        "trainedOn": [
            "TACO (CC BY 4.0)", "BD-DecomWaste (CC BY 4.0)", "RealWaste (CC BY 4.0)", "Open Images V7 (annotations CC BY 4.0)",
            "keremberke/garbage-object-detection (CC BY 4.0)", "BowerApp/bower-waste-annotations (MIT)",
        ],
        "inputSize": SIZE,
        "sizeMB": round(onnx.stat().st_size / 1e6, 2),
        "onnxMaxDifference": difference,
        "validation": measure(deployed, "data.yaml", "val"),
        "test": {"all": measure(deployed, "data.yaml"), **{s: measure(deployed, f"{s}.yaml") for s in SOURCES}},
        "answers": answers(weights),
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
