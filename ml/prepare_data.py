"""Merge the raw datasets into one YOLO dataset of exact items, with leak-resistant splits.

    ml/.venv/Scripts/python ml/prepare_data.py [--teacher]

Three datasets name the exact item (TACO, BD-DecomWaste, Bower). Open Images does
for all but cans, and two only give the material (RealWaste, garbage). Their items
come from ml/data/item_labels.json, which pseudo_label.py writes with a model
trained on the first group (--teacher leaves the undecided photos out).

Neighbouring photos often show the same object, so whole blocks go to one split.
"""

import argparse
import collections
import hashlib
import json
import re
import shutil
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import pyarrow.parquet as pq
from PIL import Image, ImageOps

from items import BD, LABELS, TACO_LABEL, bower_label

HERE = Path(__file__).parent.resolve()
ROOT = HERE / "data"
RAW = ROOT / "raw"
SIDE = 800
SPLITS = ("train", "val", "test")
REPEAT = {"bower": 2}  # phone photos at home are closest to real use, but there are few of them
# Items with few photos are shown more often.
RARE = {"paper_cup": 5, "aerosol": 4, "textile": 2, "blister_pack": 2, "battery": 2, "drink_carton": 2, "plastic_cup": 2}
GARBAGE_MATERIAL = {"biodegradable": "organic_item", "cardboard": "?cardboard", "glass": "?glass", "metal": "?metal", "paper": "?paper", "plastic": "?plastic"}
REALWASTE_MATERIAL = {
    "Cardboard": "?cardboard", "Food Organics": "organic_item", "Glass": "?glass", "Metal": "?metal", "Paper": "?paper",
    "Plastic": "?plastic", "Textile Trash": "textile", "Vegetation": "organic_item", "Miscellaneous Trash": None,
}


TACO_UNTURNED = {925, 941}


def digest(text) -> int:
    return int(hashlib.sha256(str(text).encode()).hexdigest(), 16)


def corners(x, y, w, h, width, height):
    box = [max(0.0, x / width), max(0.0, y / height), min(1.0, (x + w) / width), min(1.0, (y + h) / height)]
    return box if box[2] - box[0] > 0.004 and box[3] - box[1] > 0.004 else None


# Every reader yields (name, block, file, [[label, x1, y1, x2, y2], ...]).
# A label starting with "?" is a material whose item is not known yet.

def taco():
    base = next(p.parent for p in (RAW / "taco" / "x").rglob("annotations.json"))
    coco = json.loads((base / "annotations.json").read_text(encoding="utf-8"))
    names = {c["id"]: c["name"] for c in coco["categories"]}
    boxes = collections.defaultdict(list)
    for a in coco["annotations"]:
        boxes[a["image_id"]].append(a)
    for im in coco["images"]:
        # The boxes fit the photo as displayed, not as stored. In a few they do not, so those are left out.
        with Image.open(base / im["file_name"]) as photo:
            turn = photo.getexif().get(274, 1)
            size = photo.size[::-1] if turn >= 5 else photo.size
            if size != (im["width"], im["height"]) or (turn == 3 and im["id"] in TACO_UNTURNED):
                continue
        found = []
        for a in boxes[im["id"]]:
            label, box = TACO_LABEL.get(names[a["category_id"]]), corners(*a["bbox"], im["width"], im["height"])
            if label and box:
                found.append([label, *box])
        yield str(im["id"]), im["id"] // 10, base / im["file_name"], found


def bd():
    labels = {p.stem: p for p in (RAW / "bd" / "y").rglob("*.txt")}
    seen = set()
    for file in sorted((RAW / "bd" / "x").rglob("*.jpg")):
        name = file.name.split(".rf.")[0]  # the dataset holds three altered copies of each photo
        if name in seen or file.stem not in labels:
            continue
        seen.add(name)
        found = []
        for line in labels[file.stem].read_text().splitlines():
            c, x, y, w, h = line.split()
            box = corners(float(x) - float(w) / 2, float(y) - float(h) / 2, float(w), float(h), 1, 1)
            if box:
                found.append([BD[int(c)], *box])
        when = re.search(r"(\d{8})_(\d{3})", name)  # photos of the same ten minutes stay together
        yield name, "_".join(when.groups()) if when else name[:7], file, found


def hand_cans():
    return json.loads((HERE / "labels_cans.json").read_text())


def bower():
    cans, photos = hand_cans(), collections.defaultdict(list)
    table = pq.read_table(RAW / "bower" / "bower.parquet", columns=["image_id", "material", "object", "x1", "y1", "x2", "y2", "image_width", "image_height"])
    for r in table.to_pylist():
        label = bower_label(r["object"], r["material"])
        box = corners(r["x1"], r["y1"], r["x2"] - r["x1"], r["y2"] - r["y1"], r["image_width"], r["image_height"])
        if r["object"] == "Can/Tin/Cylinder" and r["material"] == "Metal":
            label = next(b[0] for b in cans[r["image_id"]] if abs(b[1] - r["x1"] / r["image_width"]) < 1e-3)
        photos[r["image_id"]] += [[label, *box]] if label and box else []
    for key, found in photos.items():
        yield key, key, RAW / "bower" / "images" / f"{key}.jpg", found


def openimages():
    cans = hand_cans()
    for key, found in json.loads((RAW / "openimages" / "boxes.json").read_text()).items():
        result = []
        for label, *box in found:
            if label == "can":
                label = next((b[0] or "?can" for b in cans.get(key, []) if max(abs(p - q) for p, q in zip(b[1:], box)) < 1e-3), "?can")
            result.append([label, *box])
        yield key.replace("/", "_"), key, RAW / "openimages" / "images" / f"{key.replace('/', '_')}.jpg", result


def realwaste():
    boxes = json.loads((RAW / "realwaste" / "boxes.json").read_text())
    by_hand = json.loads((HERE / "labels_realwaste.json").read_text())  # null: not clear enough to say
    for key, box in boxes.items():
        folder, file = key.split("/")
        label = REALWASTE_MATERIAL[folder]
        number = int(re.search(r"(\d+)\.jpg$", file)[1])
        label = by_hand.get(file[:-4].replace(" ", "_")) or label
        yield file[:-4].replace(" ", "_"), f"{folder}:{number // 15}", RAW / "realwaste" / "x" / "realwaste-main" / "RealWaste" / folder / file, [[label, *box]] if label else []


def garbage():
    for folder in ("train", "valid", "test"):
        base = RAW / "garbage" / folder
        coco = json.loads((base / "_annotations.coco.json").read_text(encoding="utf-8"))
        names = {c["id"]: c["name"].lower() for c in coco["categories"]}
        boxes = collections.defaultdict(list)
        for a in coco["annotations"]:
            boxes[a["image_id"]].append(a)
        for im in coco["images"]:
            stem = im["file_name"].split(".rf.")[0]
            m = re.match(r"(.*?)(\d+)_(?:jpe?g|png)$", stem, re.I)
            found = []
            for a in boxes[im["id"]]:
                label, box = GARBAGE_MATERIAL.get(names[a["category_id"]]), corners(*a["bbox"], im["width"], im["height"])
                if label and box:
                    found.append([label, *box])
            # Piles with dozens of boxes are market stalls and factory stock, not something a user scans.
            if 0 < len(found) <= 15:
                yield Path(im["file_name"]).stem.replace(".", "_"), f"{m[1].lower()}:{int(m[2]) // 25}", base / im["file_name"], found


SOURCES = {f.__name__: f for f in (taco, bd, bower, openimages, realwaste, garbage)}


def records():
    """All photos as dicts, with their split. Splits do not depend on the labels, so they never change."""
    for source, read in SOURCES.items():
        photos = [dict(source=source, name=n, block=b, file=str(f), boxes=x) for n, b, f, x in read()]
        if source == "bower":  # same split as earlier models, so that they can be compared
            for p in photos:
                p["split"] = {0: "val", 1: "test"}.get(digest(f"bower:{p['name']}") % 10, "train")
        else:
            sizes = collections.Counter(p["block"] for p in photos)
            series = collections.defaultdict(list)
            for block in sizes:
                series[str(block).split(":")[0] if ":" in str(block) else ""].append(block)
            where = {}
            for blocks in series.values():
                blocks.sort(key=lambda b: digest(f"{source}:{b}"))
                target, filled = sum(sizes[b] for b in blocks) / 10, collections.Counter()
                for b in blocks:
                    split = next((s for s in ("val", "test") if filled[s] + sizes[b] / 2 <= target), "train")
                    filled[split] += sizes[b]
                    where[b] = split
            for p in photos:
                p["split"] = where[p["block"]]
        yield from photos


def write(job):
    file, stem, split, out, lines, repeat = job
    with Image.open(file) as im:
        im.draft("RGB", (SIDE, SIDE))
        im = ImageOps.exif_transpose(im).convert("RGB")
        im.thumbnail((SIDE, SIDE))
        for i in range(repeat):
            name = stem + (f"_r{i}" if i else "")
            im.save(f"{out}/images/{split}/{name}.jpg", quality=90)
            Path(f"{out}/labels/{split}/{name}.txt").write_text("\n".join(lines))


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--teacher", action="store_true", help="only photos whose items are known")
    a = p.parse_args()
    out = ROOT / ("teacher" if a.teacher else "items")
    if out.exists():
        shutil.rmtree(out)
    for split in SPLITS:
        for kind in ("images", "labels"):
            (out / kind / split).mkdir(parents=True)
    guesses = {} if a.teacher else json.loads((ROOT / "item_labels.json").read_text())

    jobs, stats, dropped = [], collections.Counter(), collections.Counter()
    for r in records():
        boxes, stem = r["boxes"], f"{r['source']}_{r['name']}"
        if stem in guesses:
            boxes = guesses[stem]
        if boxes is None or any(b[0].startswith("?") for b in boxes) or (a.teacher and r["source"] == "garbage"):
            dropped[r["source"]] += 1
            continue
        lines = [f"{LABELS.index(l)} {(x1 + x2) / 2:.6f} {(y1 + y2) / 2:.6f} {x2 - x1:.6f} {y2 - y1:.6f}" for l, x1, y1, x2, y2 in boxes]
        stats[r["source"], r["split"]] += 1
        stats.update((b[0], r["split"]) for b in boxes)
        jobs.append((r["file"], stem, r["split"], str(out), sorted(set(lines)), max([REPEAT.get(r["source"], 1)] + [RARE.get(b[0], 1) for b in boxes]) if r["split"] == "train" else 1))
    with ProcessPoolExecutor(8) as pool:
        for _ in pool.map(write, jobs, chunksize=32):
            pass

    names = "\n".join(f"  {i}: {n}" for i, n in enumerate(LABELS))
    head = f"path: {out.as_posix()}\ntrain: images/train\nval: images/val\n"
    (out / "data.yaml").write_text(f"{head}test: images/test\nnames:\n{names}\n")
    for source in SOURCES:
        files = sorted((out / "images" / "test").glob(f"{source}_*.jpg"))
        (out / f"test_{source}.txt").write_text("\n".join(f.as_posix() for f in files))
        (out / f"{source}.yaml").write_text(f"{head}test: test_{source}.txt\nnames:\n{names}\n")

    for title, rows in (("photos", list(SOURCES)), ("boxes", LABELS)):
        print(f"\n{title:18}" + "".join(f"{s:>8}" for s in SPLITS))
        for name in rows:
            print(f"{name:18}" + "".join(f"{stats[name, s]:>8}" for s in SPLITS) + (f"   left out: {dropped[name]}" if dropped[name] else ""))


if __name__ == "__main__":
    main()
