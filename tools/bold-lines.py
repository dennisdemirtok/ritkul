"""Gör linjerna svarta och tydliga i alla steg i ett motiv, på samma sätt i varje steg så att stegen
fortsätter ligga i linje. Skuggningen rörs inte: i skuggstegen mörkas bara linjeteckningens streck.
Kör: python3 tools/bold-lines.py id ...   (gjorda motiv står i lessons/bold.json)"""
import json, os, sys, subprocess
import numpy as np
from PIL import Image, ImageFilter
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
done_f = os.path.join(root, "lessons", "bold.json")
done = json.load(open(done_f)) if os.path.exists(done_f) else []
lessons = json.loads(subprocess.check_output(["node", "-e",
  'const {IMAGE_LESSONS}=require("./lessons.js");console.log(JSON.stringify(IMAGE_LESSONS.filter(l=>!l.base).map(l=>({id:l.id,steps:l.steps.map(s=>({ch:s.ch,img:s.img}))}))))'], cwd=root))
W = np.array([.3, .59, .11], dtype=np.float32)

def bold(lum):
    im = Image.fromarray(np.clip(lum, 0, 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3))
    l2 = np.asarray(im).astype(np.float32)
    ink = np.clip((238 - l2) / 238, 0, 1) ** 0.4            # 0 = papper, 1 = streck
    return 255 * (1 - ink) + 25 * ink                        # streck blir nästan svarta

def save(path, a, newlum):
    lum = a @ W
    out = np.clip(a * (newlum / np.maximum(lum, 1))[..., None], 0, 255)
    Image.fromarray(out.astype(np.uint8)).save(path, quality=88, optimize=True, progressive=True)

for lid in sys.argv[1:]:
    if lid in done: print("redan", lid); continue
    l = next(x for x in lessons if x["id"] == lid)
    tone = [s["ch"] in ("Skuggning", "Färg") for s in l["steps"]]
    line_idx = max(i for i, t in enumerate(tone) if not t)
    line_bold = None
    for i, s in enumerate(l["steps"]):
        p = os.path.join(root, s["img"])
        a = np.asarray(Image.open(p).convert("RGB")).astype(np.float32)
        if not tone[i]:
            b = bold(a @ W)
            if i == line_idx: line_bold = b
            save(p, a, np.minimum(a @ W, b))
    for i, s in enumerate(l["steps"]):
        if tone[i]:
            p = os.path.join(root, s["img"])
            a = np.asarray(Image.open(p).convert("RGB")).astype(np.float32)
            save(p, a, np.minimum(a @ W, line_bold))
    done.append(lid); print("klar", lid)
json.dump(sorted(done), open(done_f, "w"), indent=1)
