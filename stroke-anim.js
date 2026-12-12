// Animerade streck med three.js: en blyertspenna ritar det nya i varje steg,
// i den ordning ett barn skulle rita det, så att rörelsen syns.
// app.js anropar window.RitkulStroke.play(mask, w, bild) med de pixlar som är nya i steget och stegets bild.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const PAD = 0.25;                 // canvasen är större än pappret så att pennan får plats
const sheet = document.getElementById("sheet");
const art = document.getElementById("art");
const canvas = document.createElement("canvas");
canvas.id = "pencil";
canvas.setAttribute("aria-hidden", "true");
document.getElementById("ink").before(canvas);

const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setClearColor(0x000000, 0);
const scene = new THREE.Scene();
// Världen: pappret är 0..1 i x och y (y uppåt). Bildkoordinater (y nedåt) vänds med Y().
const camera = new THREE.OrthographicCamera(-PAD, 1 + PAD, 1 + PAD, -PAD, -10, 10);
camera.position.z = 5;
const Y = (y) => 1 - y;
scene.add(new THREE.HemisphereLight(0xffffff, 0xbbaa99, 2.2));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(-2, -3, 6);
scene.add(sun);

/* ---------- Strecken: en plan yta där pixlarna tänds i ritordning ---------- */
const W = 400;
const timeData = new Uint8Array(W * W * 4);
const timeTex = new THREE.DataTexture(timeData, W, W, THREE.RGBAFormat);
timeTex.flipY = false;
timeTex.magFilter = THREE.LinearFilter;
timeTex.minFilter = THREE.LinearFilter;
const strokeMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { tTime: { value: timeTex }, tImg: { value: null }, uProgress: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tTime; uniform sampler2D tImg; uniform float uProgress; varying vec2 vUv;
    void main(){
      vec4 s = texture2D(tTime, vec2(vUv.x, 1.0 - vUv.y));
      float t = (s.r * 255.0 * 256.0 + s.g * 255.0) / 65535.0;
      if (s.a < 0.02 || t > uProgress) discard;
      // Själva blyertsstrecken från stegets bild, i full upplösning: skarpa och grå, aldrig färgade
      gl_FragColor = vec4(texture2D(tImg, vUv).rgb, 1.0);
    }`,
});
const strokePlane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), strokeMat);
strokePlane.position.set(0.5, 0.5, 0);
strokePlane.scale.set(1, 1, 1);
scene.add(strokePlane);

/* ---------- Pennan ---------- */
function makePencil() {
  const g = new THREE.Group();
  const L = 0.34, R = 0.022, tipL = 0.055;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, L, 6),
    new THREE.MeshStandardMaterial({ color: 0xf3c33c, roughness: 0.55 }));
  body.position.y = tipL + L / 2;
  const wood = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.28, tipL * 0.75, 6),
    new THREE.MeshStandardMaterial({ color: 0xe9c99a, roughness: 0.9 }));
  wood.position.y = tipL * 0.25 + tipL * 0.75 / 2;
  wood.rotation.y = Math.PI;
  const lead = new THREE.Mesh(new THREE.ConeGeometry(R * 0.28, tipL * 0.25, 12),
    new THREE.MeshStandardMaterial({ color: 0x3a3836, roughness: 0.4 }));
  lead.position.y = tipL * 0.125;
  lead.rotation.x = Math.PI;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.06, R * 1.06, 0.03, 16),
    new THREE.MeshStandardMaterial({ color: 0xc9ccd1, metalness: 0.7, roughness: 0.3 }));
  band.position.y = tipL + L + 0.015;
  const eraser = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.04, 16),
    new THREE.MeshStandardMaterial({ color: 0xf08aa0, roughness: 0.8 }));
  eraser.position.y = tipL + L + 0.05;
  g.add(body, wood, lead, band, eraser);
  // spetsen i origo, pennan pekar uppåt-höger och lutar mot betraktaren
  const holder = new THREE.Group();
  g.rotation.z = -Math.PI * 0.22;   // luta mot övre högra hörnet
  g.rotation.x = 0.55;               // toppen lutar mot betraktaren
  holder.add(g);
  return holder;
}
const pencil = makePencil();
pencil.visible = false;
scene.add(pencil);

/* ---------- Ritordning ur de nya pixlarna ---------- */
function buildPath(mask, w, out, hatch) {
  const C = 3, gw = Math.ceil(w / C);
  // 1. punkter: tyngdpunkten i varje litet rutnätsfält som har streck
  const sx = new Float32Array(gw * gw), sy = new Float32Array(gw * gw), sn = new Uint16Array(gw * gw);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    if (!mask[y * w + x]) continue;
    const c = ((y / C) | 0) * gw + ((x / C) | 0);
    sx[c] += x; sy[c] += y; sn[c]++;
  }
  const pts = [], cellPt = new Int32Array(gw * gw).fill(-1);
  for (let c = 0; c < gw * gw; c++) if (sn[c] >= 2) { cellPt[c] = pts.length; pts.push({ x: sx[c] / sn[c], y: sy[c] / sn[c], c }); }
  if (!pts.length) return null;
  const n = pts.length, order = [];
  if (hatch) {
    // Skuggning: pennan drar korta snedstreck fram och tillbaka, ruta för ruta uppifrån, som man skuggar på riktigt
    const T = 42, B = 7;
    const key = (p) => {
      const ty = Math.floor(p.y / T), tx = Math.floor(p.x / T);
      const tile = ty * 1000 + (ty % 2 ? 999 - tx : tx);
      const r = Math.floor((p.x + p.y) / B);
      return [tile, r, (p.x - p.y) * (r % 2 ? -1 : 1)];
    };
    const ks = pts.map(key);
    const idx = pts.map((_, i) => i).sort((a, b) => ks[a][0] - ks[b][0] || ks[a][1] - ks[b][1] || ks[a][2] - ks[b][2]);
    order.push(...idx);
  } else {
    // girig vandring: gå alltid till närmaste orörda punkt; långt hopp = pennan lyfts
    const used = new Uint8Array(n);
    let cur = 0;
    for (let i = 1; i < n; i++) if (pts[i].x + pts[i].y * 0.6 < pts[cur].x + pts[cur].y * 0.6) cur = i;
    for (let k = 0; k < n; k++) {
      used[cur] = 1; order.push(cur);
      let best = -1, bd = Infinity;
      for (let j = 0; j < n; j++) if (!used[j]) {
        const dx = pts[j].x - pts[cur].x, dy = pts[j].y - pts[cur].y, d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = j; }
      }
      if (best < 0) break;
      cur = best;
    }
  }
  const LIFT = 14;
  let dist = 0;
  order.forEach((i, k) => {
    if (k) {
      const p = pts[order[k - 1]], d = Math.hypot(pts[i].x - p.x, pts[i].y - p.y);
      pts[i].lift = d > LIFT;
      dist += d > LIFT ? 22 : d;          // pennlyft tar en kort, fast stund
    }
    pts[i].t = dist;
  });
  const total = Math.max(1, dist);
  // 3. varje pixel tänds när pennan passerar dess fält
  // tomma pixlar får tiden "sist", så att mjuk filtrering inte tänder något före pennan
  for (let i = 0; i < out.length; i += 4) { out[i] = 255; out[i + 1] = 255; out[i + 2] = 0; out[i + 3] = 0; }
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const a = mask[y * w + x];
    if (!a) continue;
    let p = cellPt[((y / C) | 0) * gw + ((x / C) | 0)];
    if (p < 0) continue;
    const t = Math.round((pts[p].t / total) * 65535), i = (y * w + x) * 4;
    out[i] = t >> 8; out[i + 1] = t & 255; out[i + 3] = a;
  }
  return { path: order.map(i => ({ x: pts[i].x / w, y: pts[i].y / w, t: pts[i].t / total, lift: !!pts[i].lift })), length: total };
}

/* ---------- Uppspelning ---------- */
let anim = null, imgTex = null;
function resize() {
  const css = art.getBoundingClientRect().width || art.clientWidth;
  if (!css) return;
  const full = css * (1 + 2 * PAD);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(full, full, false);
  canvas.style.width = canvas.style.height = full + "px";
}
new ResizeObserver(resize).observe(art);

function pencilAt(path, p) {
  // binärsök punkten för framsteget p
  let lo = 0, hi = path.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (path[m].t <= p) lo = m; else hi = m - 1; }
  const a = path[lo], b = path[Math.min(lo + 1, path.length - 1)];
  const f = b.t > a.t ? Math.min(1, (p - a.t) / (b.t - a.t)) : 0;
  const up = b.lift ? Math.sin(f * Math.PI) : 0;
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, up };
}

function frame(now) {
  if (!anim || anim.paused) return;
  const { start, dur, path } = anim;
  const raw = (now - start) / dur;
  const p = Math.min(1, Math.max(0, raw));
  strokeMat.uniforms.uProgress.value = p;
  if (raw < 1) {
    const q = pencilAt(path, p);
    const wob = Math.sin(now / 60) * 0.0015;
    pencil.position.set(q.x + wob, Y(q.y) + q.up * 0.03, 0.2 + q.up * 0.4);
    pencil.scale.setScalar(1 + q.up * 0.08);
    pencil.visible = true;
  } else {
    // pennan lyfter och glider ut till höger
    const k = Math.min(1, (raw - 1) * 2.5);
    const last = path[path.length - 1];
    pencil.position.set(last.x + k * 0.5, Y(last.y) + k * 0.25, 0.2 + k);
    pencil.visible = k < 1;
  }
  renderer.render(scene, camera);
  if (raw < 1.4) requestAnimationFrame(frame);
  else { const done = anim.done; anim = null; pencil.visible = false; strokeMat.uniforms.uProgress.value = 0; renderer.render(scene, camera); done && done(); }
}

window.RitkulStroke = {
  // mask: Uint8Array(w*w) med täckning 0..255 för det nya i steget
  play(mask, w, img, opts = {}) {
    if (w !== W) return Promise.resolve(false);
    resize();
    const res = buildPath(mask, w, timeData, !!opts.hatch);
    if (!res) { this.stop(); return Promise.resolve(false); }
    timeTex.needsUpdate = true;
    if (!img) return Promise.resolve(false);
    if (!imgTex || imgTex.image !== img) {
      if (imgTex) imgTex.dispose();
      imgTex = new THREE.Texture(img);
      imgTex.colorSpace = THREE.NoColorSpace;   // gråtonerna ska komma ut exakt som i bilden
      imgTex.anisotropy = 4;
      imgTex.needsUpdate = true;
      strokeMat.uniforms.tImg.value = imgTex;
    }
    // längre streck får ta lite längre tid, men aldrig för länge för ett barn
    const slow = opts.slow || 1;   // Lätt-nivån ritar långsammare
    const dur = Math.min(slow > 1 ? 8000 : 6000, Math.max(1400 * slow, res.length * 2.6 * slow));
    canvas.classList.add("on");
    return new Promise(resolve => {
      const prev = anim; anim = { start: performance.now(), dur, path: res.path, done: () => resolve(true) };
      if (prev && prev.done) prev.done = null;
      if (!prev) requestAnimationFrame(frame);
    });
  },
  // Visa allt direkt utan penna (t.ex. när man byter steg mitt i)
  stop() {
    if (anim) { anim.done = null; anim = null; }
    pencil.visible = false;
    strokeMat.uniforms.uProgress.value = 0;
    renderer.render(scene, camera);
  },
  // Paus: pennan stannar där den är tills man trycker igen
  pause() { if (anim && !anim.paused) { anim.paused = performance.now(); } },
  resume() {
    if (anim && anim.paused) { anim.start += performance.now() - anim.paused; anim.paused = 0; requestAnimationFrame(frame); }
  },
  get playing() { return !!anim; },
  get paused() { return !!(anim && anim.paused); },
  ready: true,
};
