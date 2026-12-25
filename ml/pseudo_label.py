"""Name the exact item where a dataset only gives the material.

    ml/.venv/Scripts/python ml/pseudo_label.py --name teacher

Starts from the backbone of a detector trained on the photos with exact labels
(prepare_data.py --teacher) and turns it into a classifier of single items, taught
with every exact label there is, the ones made by hand included. It may only choose
among the items of the material that people labelled. A photo it is not sure about is
left out: calling a bottle just "glass item" would teach the final model to do the same.
Writes ml/data/item_labels.json. How often it is right is measured on the "check" part
of labels_garbage.json, which it never trains on.
"""

import argparse
import collections
import json
import math
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import torch
import torch.nn as nn
from PIL import Image, ImageOps
from ultralytics import YOLO

from items import LABELS, MATERIAL
from prepare_data import HERE, ROOT, records

SIZE = 192
of = lambda m: [l for l in LABELS if MATERIAL[l] == m]
CHOICES = {
    "?plastic": of("plastic"), "?glass": of("glass"), "?metal": of("metal"), "?paper": of("paper"),
    "?cardboard": ["cardboard", "drink_carton", "paper_cup"],
    "?can": ["aluminum_can", "metal_container", "aerosol"],
}
# Few exact labels tell these apart, so an unsure photo keeps the plain name.
GENERAL = {"?paper": "paper_item", "?cardboard": "cardboard"}
# Checked by eye: here the other answers were wrong (flyers named cardboard, foam cups named paper cups,
# printed boxes named drink cartons), so a photo that gets one of them is left out.
TRUSTED = {"?paper": {"paper_item", "newspaper"}, "?cardboard": {"cardboard"}}
MEAN, STD = 0.45, 0.25


def crops(job):
    """The items of one photo, each cut out with a small margin on a grey square."""
    file, boxes = job
    with Image.open(file) as im:
        im.draft("RGB", (1024, 1024))
        im = ImageOps.exif_transpose(im).convert("RGB")
    w, h = im.size
    out = []
    for x1, y1, x2, y2 in boxes:
        mx, my = (x2 - x1) * 0.08, (y2 - y1) * 0.08
        c = im.crop((int(max(0, x1 - mx) * w), int(max(0, y1 - my) * h), int(min(1, x2 + mx) * w) + 1, int(min(1, y2 + my) * h) + 1))
        c = ImageOps.contain(c, (SIZE, SIZE), Image.BILINEAR)
        page = Image.new("RGB", (SIZE, SIZE), (114, 114, 114))
        page.paste(c, ((SIZE - c.width) // 2, (SIZE - c.height) // 2))
        out.append(np.asarray(page))
    return out


def cut(photos, name):
    """All crops in one file on disk: they do not fit in memory."""
    n = sum(len(p["boxes"]) for p in photos)
    store = np.lib.format.open_memmap(ROOT / f"crops_{name}.npy", mode="w+", dtype=np.uint8, shape=(n, SIZE, SIZE, 3))
    i = 0
    with ThreadPoolExecutor(12) as pool:
        for start in range(0, len(photos), 256):
            for found in pool.map(crops, [(p["file"], [b[1:] for b in p["boxes"]]) for p in photos[start:start + 256]]):
                store[i:i + len(found)] = found
                i += len(found)
    return store


class Classifier(nn.Module):
    def __init__(self, weights):
        super().__init__()
        layers = list(YOLO(weights).model.float().model.children())[:9]  # backbone up to SPPF; all in sequence
        self.features = nn.Sequential(*layers).requires_grad_(True)  # saved models load frozen
        self.head = nn.Sequential(nn.Dropout(0.3), nn.Linear(512, len(LABELS)))

    def forward(self, x):
        return self.head(self.features(x).mean((2, 3)))


def tensor(batch):
    return (torch.from_numpy(batch).cuda(non_blocking=True).permute(0, 3, 1, 2).float() / 255 - MEAN) / STD


def augment(x):
    """Any turn, mirror, zoom, light and blur: waste lies in every direction."""
    n = len(x)
    a, s = torch.rand(n, device="cuda") * 2 * math.pi, 0.8 + torch.rand(n, device="cuda") * 0.6
    flip = torch.randint(0, 2, (n,), device="cuda") * 2.0 - 1
    m = torch.zeros(n, 2, 3, device="cuda")
    m[:, 0, 0], m[:, 0, 1], m[:, 1, 0], m[:, 1, 1] = a.cos() * s * flip, -a.sin() * s, a.sin() * s * flip, a.cos() * s
    m[:, :, 2] = (torch.rand(n, 2, device="cuda") - 0.5) * 0.3
    x = nn.functional.grid_sample(x, nn.functional.affine_grid(m, x.shape, align_corners=False), align_corners=False)
    gain = 1 + (torch.rand(n, 3, 1, 1, device="cuda") - 0.5) * 0.2
    x = x * gain * (0.7 + torch.rand(n, 1, 1, 1, device="cuda") * 0.6) + (torch.rand(n, 1, 1, 1, device="cuda") - 0.5) * 0.6
    if torch.rand(1) < 0.3:
        x = nn.functional.avg_pool2d(x, 3, 1, 1)
    return x


def fit(weights, store, labels, repeat, epochs):
    net = Classifier(weights).cuda()
    count = np.bincount(labels, minlength=len(LABELS))
    weight = repeat / np.sqrt(count[labels])
    weight = weight / weight.sum()
    batch, steps = 128, len(labels) // 128
    opt = torch.optim.AdamW([{"params": net.features.parameters(), "lr": 3e-4}, {"params": net.head.parameters(), "lr": 2e-3}], weight_decay=0.05)
    plan = torch.optim.lr_scheduler.OneCycleLR(opt, [3e-4, 2e-3], total_steps=epochs * steps, pct_start=0.1)
    scaler, rng = torch.amp.GradScaler("cuda"), np.random.default_rng(0)
    for epoch in range(epochs):
        net.train()
        total = 0
        order = rng.choice(len(labels), steps * batch, p=weight)
        with ThreadPoolExecutor(2) as pool:
            for idx, x in pool.map(lambda k: (order[k * batch:(k + 1) * batch], store[np.sort(order[k * batch:(k + 1) * batch])]), range(steps)):
                y = torch.from_numpy(labels[np.sort(idx)]).cuda()
                with torch.autocast("cuda"):
                    loss = nn.functional.cross_entropy(net(augment(tensor(x))), y, label_smoothing=0.05)
                opt.zero_grad()
                scaler.scale(loss).backward()
                scaler.step(opt)
                scaler.update()
                plan.step()
                total += loss.item()
        print(f"epoch {epoch + 1}/{epochs} loss {total / steps:.3f}", flush=True)
    return net.eval()


@torch.no_grad()
def predict(net, store):
    out = []
    for i in range(0, len(store), 256):
        x = tensor(np.array(store[i:i + 256]))
        with torch.autocast("cuda"):
            views = [net(v) for v in (x, x.flip(3), x.flip(2), x.rot90(1, (2, 3)))]
        out.append(torch.stack(views).float().mean(0).cpu())
    return torch.cat(out).numpy()


def choose(label, scores):
    """(best item of the material, how sure)"""
    ids = [LABELS.index(l) for l in CHOICES[label]]
    p = np.exp(scores[ids] - scores[ids].max())
    p /= p.sum()
    return CHOICES[label][int(p.argmax())], float(p.max())


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--name", default="teacher")
    p.add_argument("--epochs", type=int, default=14)
    p.add_argument("--sure", type=float, default=0.8)
    a = p.parse_args()

    everything = list(records())
    hand = json.loads((HERE / "labels_garbage.json").read_text())
    known, todo, check = [], [], []
    for r in everything:
        exact = [b for b in r["boxes"] if not b[0].startswith("?") and (b[3] - b[1]) * (b[4] - b[2]) > 0.002]
        if exact and r["split"] == "train":
            known.append({**r, "boxes": exact, "repeat": 1})
        if any(b[0].startswith("?") for b in r["boxes"]) or r["source"] == "openimages":
            todo.append(r)
        if r["source"] == "garbage":
            for part, target in (("train", known), ("check", check)):
                found = [[hand[part][f"{r['name']}#{i}"], *b[1:]] for i, b in enumerate(r["boxes"]) if f"{r['name']}#{i}" in hand[part]]
                if found:
                    target.append({**r, "boxes": found, "repeat": 4})
    # Photos of the check are never taught, not even their other boxes.
    unseen = {r["name"] for r in check}
    known = [r for r in known if r["name"] not in unseen]
    labels = np.array([LABELS.index(b[0]) for r in known for b in r["boxes"]])
    repeat = np.array([r["repeat"] for r in known for _ in r["boxes"]], float)
    print(len(labels), "items to learn from", dict(collections.Counter(LABELS[i] for i in labels)), flush=True)
    net = fit(HERE / "runs" / a.name / "weights" / "best.pt", cut(known, "known"), labels, repeat, a.epochs)

    truth = [b[0] for r in check for b in r["boxes"]]
    said = [choose("?" + MATERIAL[t], s) for t, s in zip(truth, predict(net, cut(check, "check")))]
    for level in (0, 0.6, 0.7, 0.8, 0.9):
        kept = [(t, s[0]) for t, s in zip(truth, said) if s[1] >= level]
        print(f"check: sure >= {level}: right {sum(t == s for t, s in kept)} of {len(kept)}, kept {len(kept) / len(truth):.0%}")
    print("mistakes:", collections.Counter((t, s[0]) for t, s in zip(truth, said) if s[1] >= a.sure and t != s[0]).most_common(12))

    scores = iter(predict(net, cut(todo, "todo")))
    result, count, clash = {}, collections.Counter(), 0
    for r in todo:
        boxes, keep = [], True
        for i, (label, *b) in enumerate(r["boxes"]):
            s = next(scores)
            fixed = next((hand[part][f"{r['name']}#{i}"] for part in hand if r["source"] == "garbage" and f"{r['name']}#{i}" in hand[part]), None)
            if fixed:
                item = fixed
            elif label.startswith("?"):
                item, sure = choose(label, s)
                item = item if sure >= a.sure else GENERAL.get(label)
                item = item if item in TRUSTED.get(label, {item}) else None
                # A tiny unsure item in the background is no reason to lose the photo.
                if item is None and (b[2] - b[0]) * (b[3] - b[1]) < 0.01:
                    continue
                count[label, item] += 1
            else:
                item = label
                other = {"plastic_bottle": "glass_bottle", "glass_bottle": "plastic_bottle"}.get(label)
                if other and s[LABELS.index(other)] - s[LABELS.index(label)] > 1.5:  # some bottles have the wrong material
                    keep, clash = False, clash + 1
            keep &= item is not None
            boxes.append([item, *b])
        result[f"{r['source']}_{r['name']}"] = boxes if keep and boxes else None
    (ROOT / "item_labels.json").write_text(json.dumps(result))
    for (label, item), n in sorted(count.items(), key=lambda x: (x[0][0], -x[1])):
        print(f"{label:12} {str(item):18} {n}")
    print("bottle material clashes:", clash, "| photos kept:", sum(v is not None for v in result.values()), "of", len(result))


if __name__ == "__main__":
    main()
