"""Merge the raw datasets into one YOLO dataset with fresh, leak-resistant splits.

    python ml/prepare_data.py

The published splits of garbage-object-detection are unusable for evaluation
(33 paper boxes in validation, no glass in test), so everything is pooled and
split again. Files are named after a class and a running number, and
neighbouring numbers are often near-duplicates, so whole blocks of numbers go
to the same split. Each series (metal, glass...) is split separately, so that
all of them are in train, val and test.
"""

import collections
import hashlib
import io
import json
import re
import shutil
from pathlib import Path

import pyarrow.parquet as pq
from PIL import Image

ROOT = Path(__file__).parent / "data"
OUT = ROOT / "yolo"
LABELS = ["biodegradable", "cardboard", "glass", "metal", "paper", "plastic"]
BLOCK = 25
BOWER_REPEAT = 2  # phone photos are closest to real use, but there are few of them


def split_of(key: str) -> str:
    """Stable pseudo-random split: 80 % train, 10 % val, 10 % test."""
    bucket = int(hashlib.sha256(key.encode()).hexdigest(), 16) % 10
    return {0: "val", 1: "test"}.get(bucket, "train")


def balanced_splits(sizes: dict) -> dict:
    """Split for every (series, block): about 10 % val and 10 % test of the photos of each series."""
    series = collections.defaultdict(list)
    for key in sizes:
        series[key[0]].append(key)
    result = {}
    for name, keys in series.items():
        keys.sort(key=lambda k: hashlib.sha256(f"{k[0]}:{k[1]}".encode()).hexdigest())
        target = sum(sizes[k] for k in keys) / 10
        filled = collections.Counter()
        for k in keys:
            split = next((s for s in ("val", "test") if filled[s] + sizes[k] / 2 <= target), "train")
            filled[split] += sizes[k]
            result[k] = split
        assert all(filled[s] for s in ("train", "val", "test")), f"series {name!r} is missing from a split: {filled}"
    return result


def yolo_line(label: int, x: float, y: float, w: float, h: float, width: int, height: int):
    x1, y1 = max(0.0, x), max(0.0, y)
    x2, y2 = min(float(width), x + w), min(float(height), y + h)
    if x2 - x1 < 2 or y2 - y1 < 2:
        return None
    return (
        f"{label} {(x1 + x2) / 2 / width:.6f} {(y1 + y2) / 2 / height:.6f} "
        f"{(x2 - x1) / width:.6f} {(y2 - y1) / height:.6f}"
    )


def write(source: str, split: str, name: str, image: bytes, lines: list, stats, repeat: int = 1):
    for i in range(repeat):
        stem = f"{source}_{name}" + (f"_r{i}" if i else "")
        (OUT / "images" / split / f"{stem}.jpg").write_bytes(image)
        (OUT / "labels" / split / f"{stem}.txt").write_text("\n".join(lines))
    stats[source, split, "images"] += 1
    for line in lines:
        stats[source, split, LABELS[int(line.split()[0])]] += 1


def add_garbage(stats):
    photos = []
    for folder in ("train", "valid", "test"):
        base = ROOT / "raw" / "garbage" / folder
        coco = json.loads((base / "_annotations.coco.json").read_text(encoding="utf-8"))
        names = {c["id"]: c["name"].lower() for c in coco["categories"]}
        boxes = collections.defaultdict(list)
        for a in coco["annotations"]:
            boxes[a["image_id"]].append(a)
        for im in coco["images"]:
            file = base / Path(im["file_name"]).name
            stem = file.name.split(".rf.")[0]
            m = re.match(r"(.*?)(\d+)_(?:jpe?g|png)$", stem, re.I)
            assert m, f"unexpected file name: {file.name}"
            key = (m[1].lower(), int(m[2]) // BLOCK)
            lines = [
                yolo_line(LABELS.index(names[a["category_id"]]), *a["bbox"], im["width"], im["height"])
                for a in boxes[im["id"]]
                if names[a["category_id"]] in LABELS
            ]
            lines = sorted({x for x in lines if x})
            if lines:
                photos.append((key, file, lines))
    splits = balanced_splits(collections.Counter(key for key, _, _ in photos))
    for key, file, lines in photos:
        write("garbage", splits[key], file.stem.replace(".", "_"), file.read_bytes(), lines, stats)
        stats["series", splits[key], key[0]] += 1


def bower_label(material):
    """None = outside the five categories; the item stays in the picture as background."""
    m = (material or "").lower()
    if "plastic" in m:
        return "plastic"
    if "cardboard" in m:
        return "cardboard"
    if "fiber" in m or "paper" in m:
        return "paper"
    return next((x for x in ("glass", "metal") if x in m), "biodegradable" if "organic" in m else None)


def add_bower(stats):
    materials = collections.Counter()
    images, lines, skipped = {}, collections.defaultdict(list), collections.Counter()
    for batch in pq.ParquetFile(ROOT / "raw" / "bower" / "bower.parquet").iter_batches(64):
        for row in batch.to_pylist():
            materials[row["material"]] += 1
            key = row["image_id"]
            if key not in images:
                with Image.open(io.BytesIO(row["image"]["bytes"])) as im:
                    buffer = io.BytesIO()
                    im.convert("RGB").save(buffer, "JPEG", quality=92)
                    images[key] = (buffer.getvalue(), im.width, im.height)
            data, width, height = images[key]
            label = bower_label(row["material"])
            if label is None:
                skipped[key] += 1
                continue
            x, y = row["x1"], row["y1"]
            # Boxes refer to the annotated size, which may differ from the stored file.
            fx, fy = width / row["image_width"], height / row["image_height"]
            line = yolo_line(
                LABELS.index(label), x * fx, y * fy, (row["x2"] - x) * fx, (row["y2"] - y) * fy, width, height
            )
            if line:
                lines[key].append(line)
    for key, (data, _, _) in images.items():
        split = split_of(f"bower:{key}")
        write("bower", split, key, data, lines[key], stats, BOWER_REPEAT if split == "train" else 1)
    print("bower materials:", dict(materials))


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    for split in ("train", "val", "test"):
        (OUT / "images" / split).mkdir(parents=True)
        (OUT / "labels" / split).mkdir(parents=True)
    stats = collections.Counter()
    add_garbage(stats)
    add_bower(stats)

    names = "\n".join(f"  {i}: {n}" for i, n in enumerate(LABELS))
    head = f"path: {OUT.resolve().as_posix()}\ntrain: images/train\nval: images/val\n"
    (OUT / "data.yaml").write_text(f"{head}test: images/test\nnames:\n{names}\n")
    for source in ("garbage", "bower"):  # separate reports per source, see export_model.py
        files = sorted((OUT / "images" / "test").glob(f"{source}_*.jpg"))
        (OUT / f"test_{source}.txt").write_text("\n".join(f.resolve().as_posix() for f in files))
        (OUT / f"{source}.yaml").write_text(f"{head}test: test_{source}.txt\nnames:\n{names}\n")

    columns = ["images", *LABELS]
    print(f"{'':16}" + "".join(f"{c:>15}" for c in columns))
    for source in ("garbage", "bower"):
        for split in ("train", "val", "test"):
            print(f"{source + ' ' + split:16}" + "".join(f"{stats[source, split, c]:>15}" for c in columns))
    print("\nCatalogue photos per series:")
    for name in sorted({k[2] for k in stats if k[0] == "series"}):
        print(f"{name:16}" + "".join(f"{split:>7}{stats['series', split, name]:>6}" for split in ("train", "val", "test")))


if __name__ == "__main__":
    main()
