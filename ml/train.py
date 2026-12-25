"""Fine-tune YOLO11 on the merged waste items dataset.

    ml/.venv/Scripts/python ml/train.py [--model yolo11s --name waste-s --batch 16] [--resume]
"""

import argparse
from pathlib import Path

from ultralytics import YOLO

HERE = Path(__file__).parent.resolve()


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--model", default="yolo11n", help="starting weights in ml/weights")
    p.add_argument("--epochs", type=int, default=100)
    p.add_argument("--size", type=int, default=512)
    p.add_argument("--batch", type=int, default=32)
    p.add_argument("--workers", type=int, default=1, help="validation starts twice as many more; each needs 1.5 GB on Windows")
    p.add_argument("--fraction", type=float, default=1.0, help="share of the training set, for quick trials")
    p.add_argument("--name", default="waste")
    p.add_argument("--data", default="items", help="folder in ml/data: items or teacher")
    p.add_argument("--resume", action="store_true")
    a = p.parse_args()

    last = HERE / "runs" / a.name / "weights" / "last.pt"
    if a.resume:
        YOLO(last).train(resume=True)
        return
    YOLO(HERE / "weights" / f"{a.model}.pt").train(
        data=str(HERE / "data" / a.data / "data.yaml"),
        epochs=a.epochs,
        imgsz=a.size,
        batch=a.batch,
        patience=15,
        workers=a.workers,
        fraction=a.fraction,
        device=0,
        seed=7,
        # "auto" picks MuSGD at 0.01 for long runs, which collapsed in epoch 3.
        optimizer="AdamW",
        lr0=0.001,
        cos_lr=True,
        close_mosaic=10,
        # Phones are held at any angle, in poor light and against clutter.
        degrees=15,
        flipud=0.2,
        hsv_v=0.5,
        mixup=0.05,
        project=str(HERE / "runs"),
        name=a.name,
        exist_ok=True,
    )


if __name__ == "__main__":
    main()
