"""Delar varje tungt skuggsteg i två: först den övre halvan, sedan resten.
Skapar lessons/<id>/<n>a.jpg (mellanbilden före steg n). Kör: python3 tools/split-shading.py id:n id:n ..."""
import sys, os
import numpy as np
from PIL import Image
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for arg in sys.argv[1:]:
    lid, n = arg.split(":"); n = int(n)
    d = os.path.join(root, "lessons", lid)
    P = np.asarray(Image.open(f"{d}/{n-1}.jpg").convert("RGB")).astype(np.float32)
    C = np.asarray(Image.open(f"{d}/{n}.jpg").convert("RGB")).astype(np.float32)
    lum = C @ np.array([.3, .59, .11], dtype=np.float32)
    ys = np.where(lum.min(axis=1) < 200)[0]
    mid = (ys.min() + ys.max()) / 2
    h = C.shape[0]; f = h * 0.06
    y = np.arange(h, dtype=np.float32)
    w = np.clip((mid + f - y) / (2 * f), 0, 1)[:, None, None]
    I = np.minimum(P, P * (1 - w) + C * w)   # bara mörkare, aldrig ljusare än förra steget
    Image.fromarray(I.astype(np.uint8)).save(f"{d}/{n}a.jpg", quality=86, optimize=True, progressive=True)
    print("klar", lid, n)
