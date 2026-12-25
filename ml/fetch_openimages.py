"""Pick everyday photos from Open Images V7 and download them.

    ml/.venv/Scripts/python ml/fetch_openimages.py

Needs the filtered CSV files in ml/data/raw/openimages (see docs/MODEL.md).
Writes boxes.json: {split/image: [[label, x1, y1, x2, y2], ...]} with boxes in 0..1.
Open Images does not say what a bottle is made of, but its relationship file
does for some: "bottle is plastic", "bottle contains wine/beer". A photo is
used only when the material of every bottle in it is known this way.
"""

import collections
import concurrent.futures as cf
import csv
import json
import random
import urllib.request
from pathlib import Path

RAW = Path(__file__).parent.resolve() / "data" / "raw" / "openimages"
BOTTLE, CAN, BAG, BOOK = "/m/04dr76w", "/m/02jnhm", "/m/05gqfk", "/m/0bt_c3"
WINE, BEER, PLASTIC = "/m/081qc", "/m/01599", "/m/05z87"
LIMIT = {"plastic_bottle": 1500, "glass_bottle": 1000, "can": 2500, "plastic_bag": 1500, "newspaper": 400}
URL = "https://open-images-dataset.s3.amazonaws.com/{}.jpg"


def iou(a, b):
    w, h = min(a[2], b[2]) - max(a[0], b[0]), min(a[3], b[3]) - max(a[1], b[1])
    if w <= 0 or h <= 0:
        return 0.0
    area = lambda r: (r[2] - r[0]) * (r[3] - r[1])
    return w * h / (area(a) + area(b) - w * h)


def main():
    material = collections.defaultdict(list)
    with open(RAW / "train-vrd.csv", newline="") as f:
        for r in csv.DictReader(f):
            if r["LabelName1"] != BOTTLE:
                continue
            box = [float(r[k]) for k in ("XMin1", "YMin1", "XMax1", "YMax1")]
            if r["RelationshipLabel"] == "is" and r["LabelName2"] == PLASTIC:
                material[r["ImageID"]].append((box, "plastic_bottle"))
            elif r["RelationshipLabel"] == "contain" and r["LabelName2"] in (WINE, BEER):
                material[r["ImageID"]].append((box, "glass_bottle"))

    photos, bad = collections.defaultdict(list), set()
    for file, split in (("oidv6-train-bbox.csv", "train"), ("validation-bbox.csv", "validation"), ("test-bbox.csv", "test")):
        with open(RAW / file, newline="") as f:
            for r in csv.DictReader(f):
                if r["LabelName"] not in (BOTTLE, CAN, BAG, BOOK):
                    continue
                key = f"{split}/{r['ImageID']}"
                box = [float(r[k]) for k in ("XMin", "YMin", "XMax", "YMax")]
                # Drawings and boxes around a whole pile would teach the wrong thing.
                if r["IsGroupOf"] == "1" or r["IsDepiction"] == "1" or r["IsInside"] == "1":
                    bad.add(key)
                    continue
                label = {CAN: "can", BAG: "plastic_bag", BOOK: "newspaper"}.get(r["LabelName"])
                if label is None:
                    found = {m for b, m in material.get(r["ImageID"], []) if iou(b, box) > 0.8}
                    if len(found) != 1:
                        bad.add(key)
                        continue
                    label = found.pop()
                photos[key].append([label, *box])

    keys = [k for k in photos if k not in bad and len(photos[k]) <= 12]
    random.Random(7).shuffle(keys)
    chosen, count = {}, collections.Counter()
    for label in ("can", "plastic_bag", "glass_bottle", "plastic_bottle", "newspaper"):
        for k in keys:
            if count[label] >= LIMIT[label]:
                break
            if k not in chosen and any(b[0] == label for b in photos[k]):
                chosen[k] = photos[k]
                count.update(b[0] for b in photos[k])
    print(len(chosen), "photos", dict(count), flush=True)

    def get(key):
        out = RAW / "images" / f"{key.replace('/', '_')}.jpg"
        if out.exists():
            return True
        for _ in range(5):
            try:
                data = urllib.request.urlopen(URL.format(key), timeout=60).read()
                if data[:2] == b"\xff\xd8" and data[-2:] == b"\xff\xd9":
                    out.write_bytes(data)
                    return True
            except OSError:
                pass
        return False

    (RAW / "images").mkdir(exist_ok=True)
    with cf.ThreadPoolExecutor(12) as pool:
        ok = dict(zip(chosen, pool.map(get, chosen)))
    (RAW / "boxes.json").write_text(json.dumps({k: v for k, v in chosen.items() if ok[k]}))
    print("downloaded", sum(ok.values()), "failed", len(ok) - sum(ok.values()))


if __name__ == "__main__":
    main()
