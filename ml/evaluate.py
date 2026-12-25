"""How often the app's answer is right, for one or more models, decoded as the app does it.

    ml/.venv/Scripts/python ml/evaluate.py items-n items-s [--split val] [--old ml/data/yolo-old.onnx]

An answer is right when its box covers a labelled item (IoU 0.5) of the same kind. "Item" asks for the
exact item, "material" only for its material. A model with the six old material labels is scored on material.
"""

import argparse
import collections
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import torch
from PIL import Image
from ultralytics import YOLO
from ultralytics.utils.nms import TorchNMS

from items import LABELS, MATERIAL

HERE = Path(__file__).parent.resolve()
DATA = HERE / "data" / "items"
SIZE = 512
GENERAL = {"plastic": "plastic_item", "paper": "paper_item", "glass": "glass_item", "metal": "metal_item"}
OLD = {"biodegradable": "organic", "cardboard": "paper", "glass": "glass", "metal": "metal", "paper": "paper", "plastic": "plastic"}
BANDS = [0.25, 0.4, 0.5, 0.6, 0.7, 0.8, 0.85, 0.9, 1.01]


def load(file):
    with Image.open(file) as im:
        im = im.convert("RGB")
        w, h = im.size
        s = SIZE / max(w, h)
        nw, nh = round(w * s), round(h * s)
        px, py = (SIZE - nw) // 2, (SIZE - nh) // 2
        page = np.full((SIZE, SIZE, 3), 114, np.uint8)
        page[py:py + nh, px:px + nw] = np.asarray(im.resize((nw, nh), Image.BILINEAR))
    text = (DATA / "labels" / file.parent.name / f"{file.stem}.txt").read_text().split("\n")
    truth = torch.tensor([[float(v) for v in t.split()] for t in text if t]).reshape(-1, 5)
    xy, wh = truth[:, 1:3] * torch.tensor([nw, nh]) + torch.tensor([px, py]), truth[:, 3:5] * torch.tensor([nw, nh])
    return torch.from_numpy(page).permute(2, 0, 1), truth[:, 0].int(), torch.cat([xy - wh / 2, xy + wh / 2], 1)


@torch.no_grad()
def raw(weights, files):
    """[(boxes, class scores, true classes, true boxes)] for every photo, after the app's NMS across classes."""
    net = YOLO(weights).model.float().eval().fuse().cuda().half()
    out = []
    with ThreadPoolExecutor(12) as pool:
        for i in range(0, len(files), 32):
            part = list(pool.map(load, files[i:i + 32]))
            for o, (_, cls, gt) in zip(net(torch.stack([p[0] for p in part]).cuda().half() / 255)[0].float(), part):
                o = o.T[o[4:].max(0).values >= 0.05]
                box = torch.cat([o[:, :2] - o[:, 2:4] / 2, o[:, :2] + o[:, 2:4] / 2], 1)
                keep = TorchNMS.nms(box, o[:, 4:].max(1).values, 0.45)[:20]
                out.append((box[keep].cpu(), o[keep, 4:].cpu(), cls, gt))
    return out


def answer(scores, names, fallback):
    """(label, how sure). With fallback, an unclear item of a clear material is named after the material."""
    best = int(scores.argmax())
    label, sure = names[best], float(scores[best])
    if fallback and sure < fallback and label in MATERIAL and MATERIAL[label] in GENERAL:
        same = [i for i, n in enumerate(names) if MATERIAL[n] == MATERIAL[label]]
        together = 1 - float((1 - scores[same]).prod())
        if together > sure:
            return GENERAL[MATERIAL[label]], together
    return label, sure


def right(label, true):
    material = OLD.get(label) or MATERIAL[label]
    return label == true, material == MATERIAL[true]


def score(found, names, fallback=0.0, least=0.25):
    """The first answer of each photo, and all answers by how sure the model is."""
    first, bands = collections.Counter(), collections.defaultdict(collections.Counter)
    for box, scores, cls, gt in found:
        answers = [(b, *answer(s, names, fallback)) for b, s in zip(box, scores)]
        answers = sorted((x for x in answers if x[2] >= least), key=lambda x: -x[2])
        first["photos"] += 1
        for k, (b, label, sure) in enumerate(answers):
            inter = (torch.minimum(gt[:, 2:], b[2:]) - torch.maximum(gt[:, :2], b[:2])).clamp(min=0).prod(1) if len(gt) else torch.zeros(0)
            area = (b[2:] - b[:2]).prod() + (gt[:, 2:] - gt[:, :2]).prod(1) - inter
            hits = [right(label, LABELS[int(c)]) for c, i, a in zip(cls, inter, area) if i / a >= 0.5]
            item, material = any(h[0] for h in hits), any(h[1] for h in hits)
            band = max(e for e in BANDS if e <= sure)
            for c in (bands[band], first) if k == 0 else (bands[band],):
                c["answers"] += 1
                c["item"] += item
                c["material"] += material
    return first, bands


def files_of(source, split):
    return sorted((DATA / "images" / split).glob(f"{source}_*.jpg"))


def main():
    p = argparse.ArgumentParser()
    p.add_argument("names", nargs="*")
    p.add_argument("--split", default="val")
    p.add_argument("--sources", default="taco,bd,bower,openimages,realwaste,garbage")
    p.add_argument("--old", action="append", default=[], help="runs with the six old labels")
    p.add_argument("--fallback", type=float, nargs="*", default=[0.0])
    a = p.parse_args()
    for run in [*a.old, *a.names]:
        weights = HERE / "runs" / run / "weights" / "best.pt"
        names = list(YOLO(weights).names.values())
        found = {s: raw(weights, files_of(s, a.split)) for s in a.sources.split(",")}
        for fallback in a.fallback if run not in a.old else [0.0]:
            print(f"\n{run} on {a.split}, fallback below {fallback}\n{'':12}{'photos':>8}{'answered':>10}{'item':>8}{'material':>10}")
            everything = []
            for source, f in found.items():
                c, _ = score(f, names, fallback)
                everything += f
                n = max(c["photos"], 1)
                print(f"{source:12}{c['photos']:>8}{c['answers'] / n:>10.1%}{c['item'] / n:>8.1%}{c['material'] / n:>10.1%}")
            _, bands = score(everything, names, fallback)
            print("sure from   answers  item right  material right")
            for low in sorted(bands):
                b = bands[low]
                print(f"{low:<12}{b['answers']:>7}{b['item'] / b['answers']:>12.1%}{b['material'] / b['answers']:>16.1%}")


if __name__ == "__main__":
    main()
