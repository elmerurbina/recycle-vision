"""Find the item in every RealWaste photo: one object on plain concrete.

    ml/.venv/Scripts/python ml/realwaste_boxes.py

Fits a smooth background to the photo's border, and boxes what differs from it.
Writes ml/data/raw/realwaste/boxes.json: {"Metal/Metal_1.jpg": [x1, y1, x2, y2]}, 0..1.
Photos without a clear single region are left out.
"""

import json
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).parent.resolve() / "data" / "raw" / "realwaste"
PHOTOS = ROOT / "x" / "realwaste-main" / "RealWaste"
N = 160


def find(file: Path):
    im = cv2.imdecode(np.fromfile(file, np.uint8), cv2.IMREAD_REDUCED_COLOR_2)
    lab = cv2.cvtColor(cv2.GaussianBlur(cv2.resize(im, (N, N), interpolation=cv2.INTER_AREA), (3, 3), 0), cv2.COLOR_BGR2LAB).astype(np.float32)
    y, x = np.mgrid[0:N, 0:N].astype(np.float32) / N - 0.5
    terms = np.stack([np.ones_like(x), x, y, x * x, y * y, x * y], -1).reshape(-1, 6)
    flat = lab.reshape(-1, 3)
    edge = (np.maximum(abs(x), abs(y)) > 0.42).ravel()
    keep = edge.copy()
    for _ in range(4):  # refit without the parts of the item that touch the border
        fit = np.linalg.lstsq(terms[keep], flat[keep], rcond=None)[0]
        d = np.linalg.norm((flat - terms @ fit) * [0.7, 1.6, 1.6], axis=1)
        noise = np.median(d[keep]) + 1e-3
        keep = edge & (d < 3 * noise)
        if keep.sum() < 300:
            return None
    rest = (flat - terms @ fit).reshape(N, N, 3)
    spread = np.abs(rest.reshape(-1, 3)[keep]).mean(0) + 0.5
    colour = np.hypot(rest[..., 1], rest[..., 2])
    edges = cv2.magnitude(cv2.Sobel(lab[..., 0], cv2.CV_32F, 1, 0), cv2.Sobel(lab[..., 0], cv2.CV_32F, 0, 1))
    calm = np.percentile(edges.ravel()[keep], 97) + 1e-3
    # A soft shadow is only darker, without colour or sharp edges, so darkness alone needs a big difference.
    mask = ((colour > max(7, 5 * max(spread[1:]))) | (rest[..., 0] > max(14, 5 * spread[0])) | (rest[..., 0] < -75)
            | (edges > max(45, 1.8 * calm))).astype(np.uint8)
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, _, stats, _ = cv2.connectedComponentsWithStats(mask)
    if n < 2:
        return None
    parts = stats[1:]
    big = parts[parts[:, 4] >= max(40, 0.12 * parts[:, 4].max())]
    if not len(big):
        return None
    x1, y1 = big[:, 0].min(), big[:, 1].min()
    x2, y2 = (big[:, 0] + big[:, 2]).max(), (big[:, 1] + big[:, 3]).max()
    area = (x2 - x1) * (y2 - y1) / N / N
    return [float(v) / N for v in (x1, y1, x2, y2)] if 0.01 < area < 0.97 else None


def main():
    files = sorted(PHOTOS.glob("*/*.jpg"))
    with ProcessPoolExecutor(8) as pool:
        boxes = list(pool.map(find, files, chunksize=64))
    result = {f"{f.parent.name}/{f.name}": b for f, b in zip(files, boxes) if b}
    (ROOT / "boxes.json").write_text(json.dumps(result))
    print(len(files), "photos,", len(result), "boxes")


if __name__ == "__main__":
    main()
