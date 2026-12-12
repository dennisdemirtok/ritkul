"""Gör stegbilderna rena: vitt papper och samma beskärning för alla steg i ett motiv.
Kör: python3 tools/process-images.py [motiv-id ...]   (behöver Pillow och numpy)
Bearbetade motiv skrivs in i lessons/processed.json så att de inte beskärs två gånger."""
import json, os, sys, glob
import numpy as np
from PIL import Image

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
done_file = os.path.join(root, "lessons", "processed.json")
done = json.load(open(done_file)) if os.path.exists(done_file) else []
ids = sys.argv[1:] or sorted(os.listdir(os.path.join(root, "lessons")))
for lid in ids:
    d = os.path.join(root, "lessons", lid)
    if not os.path.isdir(d) or lid in done:
        continue
    files = sorted(glob.glob(os.path.join(d, "*.jpg")), key=lambda f: int(os.path.basename(f)[:-4]))
    if not files:
        continue
    imgs = [np.asarray(Image.open(f).convert("RGB")).astype(np.float32) for f in files]
    # Vitt papper: skala varje bild så att pappersfärgen blir helt vit
    out = []
    for a in imgs:
        lum = a @ np.array([0.3, 0.59, 0.11], dtype=np.float32)
        paper = np.percentile(a.reshape(-1, 3)[lum.reshape(-1) > np.percentile(lum, 40)], 60, axis=0)
        b = np.clip(a * (255.0 / np.maximum(paper, 1)), 0, 255)
        # Gör nästan vitt helt vitt (tar bort papperskorn)
        l2 = b @ np.array([0.3, 0.59, 0.11], dtype=np.float32)
        soft = np.clip((l2 - 228) / 20, 0, 1)[..., None]
        b = b * (1 - soft) + 255 * soft
        out.append(b)
    # Beskärning: motivets yta i den färdiga bilden, med marginal, kvadratisk
    final = out[-1] @ np.array([0.3, 0.59, 0.11], dtype=np.float32)
    ys, xs = np.where(final < 215)
    h, w = final.shape
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    side = max(x1 - x0, y1 - y0) * 1.14
    side = min(side, w, h)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    left = int(np.clip(cx - side / 2, 0, w - side)); top = int(np.clip(cy - side / 2, 0, h - side))
    box = (left, top, int(left + side), int(top + side))
    for f, b in zip(files, out):
        im = Image.fromarray(b.astype(np.uint8)).crop(box).resize((1024, 1024), Image.LANCZOS)
        im.save(f, quality=86, optimize=True, progressive=True)
    done.append(lid)
    print("klar", lid, box)
json.dump(sorted(done), open(done_file, "w"), indent=1)
