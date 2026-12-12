# Kontroll: hur mycket ny linje varje rit-steg lägger till (procent av slutbildens linjer).
# Kör från repots rot: python3 tools/audit-steps.py  [motiv-id ...]
# Riktmärke: steg 1 under 20 %, inget steg över 20 % (en stor kontur kan vara undantag).
import json, sys, numpy as np
from PIL import Image
def binary_dilation(m, iterations=1):
    m=m.copy()
    for _ in range(iterations):
        n=m.copy(); n[1:]|=m[:-1]; n[:-1]|=m[1:]; n[:,1:]|=m[:,:-1]; n[:,:-1]|=m[:,1:]; m=n
    return m
sys.path.insert(0,'.')
import subprocess
L = json.loads(subprocess.check_output(['node','-e','const {IMAGE_LESSONS}=require("./lessons.js");console.log(JSON.stringify(IMAGE_LESSONS.map(l=>({id:l.id,base:l.base,steps:l.steps.map(s=>({ch:s.ch,say:s.say,img:s.img}))}))))']))
proc = set(json.load(open('lessons/processed.json')))
def dark(p): 
    a = np.asarray(Image.open(p).convert('L').resize((300,300)))
    return a < 120
only = set(sys.argv[1:])
for l in L:
    if (l.get('base') or l['id']) not in proc: continue
    if only and l['id'] not in only: continue
    lines = [s for s in l['steps'] if s['ch'] in ('Översikt','Detaljer')]
    if not lines: continue
    masks = [dark(s['img']) for s in lines]
    total = masks[-1].sum() or 1
    prev = np.zeros_like(masks[0]); out=[]
    for s,m in zip(lines,masks):
        new = m & ~binary_dilation(prev, iterations=2)
        out.append(round(100*new.sum()/total))
        prev = m
    flag = [f"{i+1}:{v}%" for i,v in enumerate(out) if v>20]
    print(f"{l['id']:18} n={len(lines):2} steg1={out[0]:3}%  max={max(out):3}%  stora={flag}")
