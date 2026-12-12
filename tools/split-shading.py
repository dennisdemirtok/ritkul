"""Delar varje tungt skuggsteg i två: först ett lätt lager överallt (halva skuggan), sedan resten.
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
    I = np.minimum(P, P + 0.45 * (C - P))   # ett lätt första lager, som när man skuggar på riktigt
    Image.fromarray(I.astype(np.uint8)).save(f"{d}/{n}a.jpg", quality=86, optimize=True, progressive=True)
    print("klar", lid, n)
