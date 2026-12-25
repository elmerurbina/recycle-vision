"""Contact sheets of boxes, to check labels by eye: used by the other scripts."""
from PIL import Image, ImageDraw, ImageOps


def sheet(items, out, cols=8, cell=190):
    """items: [(image file, [x1, y1, x2, y2] in 0..1, caption)]"""
    rows = -(-len(items) // cols)
    page = Image.new("RGB", (cols * cell, rows * cell))
    for i, (file, b, caption) in enumerate(items):
        with Image.open(file) as im:
            im = ImageOps.exif_transpose(im).convert("RGB")
            w, h = im.size
            mx, my = (b[2] - b[0]) * 0.25, (b[3] - b[1]) * 0.25
            crop = im.crop((int(max(0, b[0] - mx) * w), int(max(0, b[1] - my) * h), int(min(1, b[2] + mx) * w) + 1, int(min(1, b[3] + my) * h) + 1))
        crop.thumbnail((cell, cell))
        x, y = i % cols * cell, i // cols * cell
        page.paste(crop, (x, y))
        d = ImageDraw.Draw(page)
        d.rectangle([x, y, x + 6 * len(caption) + 4, y + 11], fill="black")
        d.text((x + 2, y), caption, fill="yellow")
    page.save(out)
