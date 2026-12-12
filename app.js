(() => {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const $ = (id) => document.getElementById(id);
  const INK = "#3A3734";
  // Ikoner: sätt mask-bilden från data-ic
  function icons(root) {
    (root || document).querySelectorAll(".ic[data-ic]").forEach(i => i.style.setProperty("--src", `url("icons/${i.dataset.ic}.svg")`));
  }
  const icon = (name) => `<i class="ic" data-ic="${name}" style="--src:url('icons/${name}.svg')"></i>`;
  const COLORS = ["#f28b82", "#fbbc75", "#fde68a", "#b7e4a7", "#8fd3c8", "#9ecbf5",
                  "#b9a7f2", "#f6b5d0", "#c9a37c", "#a8a29e", "#6b7280", "#ffffff"];

  const paper = $("paper");
  const L = {
    img: $("imgLayer"), fill: $("fillLayer"), brush: $("brushLayer"), shade: $("shadeLayer"),
    line: $("lineLayer"), glint: $("glintLayer"), guide: $("guideLayer"), ink: $("inkLayer"),
  };

  let mode = localStorage.getItem("ritkul-mode") || "paper";   // paper | screen
  let soundOn = localStorage.getItem("ritkul-sound") !== "off";
  let animal = null, step = 0, phase = "intro";               // intro | steps | done | color
  let uid = 0;

  /* ================= Hjälpfunktioner ================= */
  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  const clear = (g) => { while (g.firstChild) g.removeChild(g.firstChild); };
  function toSvg(evt) {
    const pt = paper.createSVGPoint();
    pt.x = evt.clientX; pt.y = evt.clientY;
    return pt.matrixTransform(paper.getScreenCTM().inverse());
  }
  const stars = () => JSON.parse(localStorage.getItem("ritkul-stars") || "{}");
  function giveStar(id) { const s = stars(); s[id] = true; localStorage.setItem("ritkul-stars", JSON.stringify(s)); }

  // Räkna ut en kvadratisk vy som passar djuret
  const viewCache = {};
  function viewFor(a) {
    if (viewCache[a.id]) return viewCache[a.id];
    if (a.steps.some(st => st.img)) return (viewCache[a.id] = [0, 0, 500, 500]);
    const tmp = el("svg", { width: 0, height: 0, style: "position:absolute" }, document.body);
    const g = el("g", {}, tmp);
    a.steps.forEach(st => (st.d ? [st.d] : st.dots || st.tone || st.glints || (st.color && st.color.map(c => c.d)) || st.shade.map(s => s.d)).forEach(d => el("path", { d }, g)));
    const b = g.getBBox();
    tmp.remove();
    const size = Math.max(b.width, b.height) + 60;
    const v = [b.x + b.width / 2 - size / 2, b.y + b.height / 2 - size / 2, size, size];
    viewCache[a.id] = v;
    return v;
  }

  /* ================= Rita ett steg ================= */
  // Skapar elementen för ett steg i angivna lager. Returnerar dem.
  function drawStep(st, layers, svgRoot, extraClass) {
    const out = [];
    if (st.img) {
      const im = el("image", { href: st.img, x: 0, y: 0, width: 500, height: 500, class: "step-img", preserveAspectRatio: "xMidYMid meet" }, layers.img || layers.shade);
      im.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", st.img);
      out.push(im);
    }
    if (st.d) {
      const w = st.fur ? 1.1 : st.thin ? 1.7 : 3.2;
      const p = el("path", {
        d: st.d, class: "line" + (st.thin || st.fur ? " thin" : "") + (st.fur ? " fur" : "") + (extraClass ? " " + extraClass : ""),
        fill: "none", stroke: INK, "stroke-width": w, opacity: st.fur ? 0.65 : 1,
        "stroke-linecap": "round", "stroke-linejoin": "round",
      }, layers.line);
      out.push(p);
    }
    if (st.tone) {
      const g = el("g", { class: "tone" }, layers.shade);
      st.tone.forEach(d => {
        el("path", { d, fill: "#1d1b19", filter: "url(#graphiteDark)" }, g);
        el("path", { d, fill: "url(#hatchFine)", opacity: 0.5 }, g);
      });
      out.push(g);
    }
    if (st.color) {
      const g = el("g", { class: "tone" }, layers.shade);
      st.color.forEach(c => {
        el("path", { d: c.d, fill: c.fill, opacity: 0.9, filter: "url(#graphiteDark)" }, g);
        el("path", { d: c.d, fill: "url(#hatchFine)", opacity: 0.25 }, g);
      });
      out.push(g);
    }
    if (st.glints) st.glints.forEach(d => out.push(el("path", { d, class: "glint", fill: "#fffdf9" }, layers.glint || layers.line)));
    if (st.dots) st.dots.forEach(d => out.push(el("path", { d, class: "dot" + (extraClass ? " " + extraClass : ""), fill: INK }, layers.line)));
    if (st.shade) {
      let defs = svgRoot.querySelector("defs.local");
      if (!defs) defs = el("defs", { class: "local" }, svgRoot);
      const g = el("g", { opacity: 0.5 }, layers.shade);
      st.shade.forEach(sh => {
        const id = "s" + (++uid);
        const grad = el("linearGradient", { id: id + "g", gradientUnits: "userSpaceOnUse",
          x1: sh.from[0], y1: sh.from[1], x2: sh.to[0], y2: sh.to[1] }, defs);
        el("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": 1 }, grad);
        el("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0 }, grad);
        const mask = el("mask", { id: id + "m", maskUnits: "userSpaceOnUse", x: -500, y: -500, width: 1500, height: 1500 }, defs);
        el("path", { d: sh.d, fill: `url(#${id}g)` }, mask);
        // mjuk grafitton + fina streck ovanpå
        el("path", { d: sh.d, fill: INK, opacity: 0.55, mask: `url(#${id}m)`, filter: "url(#graphite)" }, g);
        el("path", { d: sh.d, fill: "url(#hatchFine)", opacity: 0.7, mask: `url(#${id}m)` }, g);
      });
      out.push(g);
    }
    return out;
  }

  function renderAnimalInto(svg, a) {
    const v = viewFor(a);
    svg.setAttribute("viewBox", v.join(" "));
    el("rect", { x: -500, y: -500, width: 1500, height: 1500, fill: "#ffffff" }, svg);
    const img = el("g", {}, svg), shade = el("g", {}, svg), line = el("g", { filter: "url(#pencil)" }, svg), glint = el("g", {}, svg);
    const last = a.steps.filter(st => st.img).pop();
    if (last) drawStep(last, { img }, svg);
    a.steps.forEach(st => { if (!st.img) drawStep(st, { shade, line, glint }, svg); });
  }

  /* ================= Ljud & tal ================= */
  let actx = null;
  function tone(freq, dur = 0.12, vol = 0.08, type = "sine") {
    if (!soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
      o.connect(g); g.connect(actx.destination);
      o.start(); o.stop(actx.currentTime + dur);
    } catch (e) { /* inget ljud */ }
  }
  const pop = () => tone(880, 0.1, 0.06, "triangle");
  const chime = () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.25, 0.07), i * 120));

  let voice = null;
  function pickVoice() {
    const vs = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    voice = vs.find(v => /^sv/i.test(v.lang)) || null;
  }
  if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  // Förinspelade röstfiler (audio/manifest.json). Finns de används de i stället för enhetens röst.
  let voiceFiles = null;
  const player = new Audio();
  player.preload = "auto";
  // iOS kräver att ljud startas från en tryckning första gången: lås upp spelaren då.
  document.addEventListener("pointerdown", function unlock() {
    if (!player.src) player.src = "data:audio/wav;base64,UklGRnQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YVAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==";
    player.muted = true;
    player.play().catch(() => {}).finally(() => { player.pause(); player.muted = false; });
    document.removeEventListener("pointerdown", unlock);
  }, { once: true });
  fetch("audio/manifest.json").then(r => r.ok ? r.json() : null).then(m => { if (m && m.files) voiceFiles = m.files; }).catch(() => {});
  function say(text) {
    if (!soundOn) return;
    if (voiceFiles) {
      const f = voiceFiles[text];
      player.pause();
      if (f) { player.src = "audio/" + f; player.currentTime = 0; player.play().catch(() => {}); }
      return;
    }
    if (!voice) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice; u.lang = voice.lang; u.rate = 0.95; u.pitch = 1.1;
    speechSynthesis.speak(u);
  }
  function hush() {
    player.pause();
    if (window.speechSynthesis) speechSynthesis.cancel();
  }

  function renderSoundBtn() { $("soundBtn").innerHTML = icon(soundOn ? "speaker-high-fill" : "speaker-slash-fill"); }
  $("soundBtn").onclick = () => {
    soundOn = !soundOn;
    localStorage.setItem("ritkul-sound", soundOn ? "on" : "off");
    renderSoundBtn();
    if (soundOn) { pop(); say(PHRASES.soundOn()); }
  };

  /* ================= Startsida ================= */
  function renderMode() {
    document.querySelectorAll(".mode").forEach(b => b.classList.toggle("on", b.dataset.mode === mode));
  }
  document.querySelectorAll(".mode").forEach(b => b.onclick = () => {
    mode = b.dataset.mode; localStorage.setItem("ritkul-mode", mode); renderMode(); pop();
  });

  let category = "alla";
  const lowerName = (a) => a.name.toLowerCase();

  function thumbFor(a) {
    const svg = el("svg", { class: "thumb" });
    renderAnimalInto(svg, a);
    return svg;
  }

  function buildHome() {
    const s = stars();
    // Nytt att rita
    const feat = $("featured");
    feat.innerHTML = "";
    ANIMALS.filter(a => a.featured).forEach(a => {
      const card = document.createElement("button");
      card.className = "feat";
      card.setAttribute("aria-label", "Rita " + a.name);
      card.appendChild(thumbFor(a));
      const info = document.createElement("div");
      info.className = "info";
      info.innerHTML = `<span class="newtag">NYTT</span><h3>${a.name}</h3><p>${a.steps.length} steg. ${a.blurb || ""}</p>
        <span class="go">Rita ${lowerName(a)} ${icon("arrow-right-bold")}</span>`;
      card.appendChild(info);
      card.onclick = () => openAnimal(a);
      feat.appendChild(card);
    });
    // Kategorier
    const chips = $("chips");
    chips.innerHTML = "";
    CATEGORIES.forEach(c => {
      const n = c.id === "alla" ? ANIMALS.length : ANIMALS.filter(a => a.category === c.id).length;
      if (!n) return;
      const b = document.createElement("button");
      b.className = "chip" + (c.id === category ? " on" : "");
      b.innerHTML = `${icon(c.icon)}${c.name} <small>${n}</small>`;
      b.onclick = () => { category = c.id; pop(); buildHome(); };
      chips.appendChild(b);
    });
    // Rutnät
    const grid = $("animalGrid");
    grid.innerHTML = "";
    ANIMALS.filter(a => category === "alla" || a.category === category).forEach(a => {
      const card = document.createElement("button");
      card.className = "card";
      card.setAttribute("aria-label", "Rita " + a.name);
      card.appendChild(thumbFor(a));
      const row = document.createElement("div");
      row.className = "row";
      row.innerHTML = `<span class="name">${a.name}</span><span class="meta">${a.steps.length}</span>`;
      card.appendChild(row);
      const flags = document.createElement("div");
      flags.className = "flags";
      if (s[a.id]) flags.innerHTML += `<span class="badge" title="Ritad">${icon("star-fill")}</span>`;
      if (a.isNew) flags.innerHTML += `<span class="newtag">NYTT</span>`;
      card.appendChild(flags);
      card.onclick = () => openAnimal(a);
      grid.appendChild(card);
    });
  }

  function show(id) { document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === id)); }

  /* ================= Ritsidan ================= */
  function resetLayers() {
    Object.values(L).forEach(clear);
    const defs = paper.querySelector("defs.local");
    if (defs) defs.remove();
  }

  function renderProgress(cur, allDone) {
    const blocks = $("stepBlocks"), list = $("stepList");
    if (blocks.childElementCount !== animal.steps.length) {
      blocks.innerHTML = animal.steps.map(() => "<i></i>").join("");
      list.innerHTML = animal.steps.map((st, i) => `<li><span class="n">${i + 1}</span><span>${st.say}</span></li>`).join("");
    }
    [...blocks.children].forEach((b, i) => { b.className = allDone || i < cur ? "on" : i === cur ? "now" : ""; });
    [...list.children].forEach((li, i) => { li.className = allDone || i < cur ? "done" : i === cur ? "now" : ""; });
    const now = list.children[cur];
    if (now && !allDone) now.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function openAnimal(a) {
    animal = a; step = 0; phase = "intro";
    paper.setAttribute("viewBox", viewFor(a).join(" "));
    $("drawTitle").textContent = a.name;
    $("stepBlocks").innerHTML = "";
    show("draw");
    renderIntro();
  }

  function setDock(which) {
    $("stepDock").classList.toggle("hidden", which !== "step");
    $("doneDock").classList.toggle("hidden", which !== "done");
    $("colorDock").classList.toggle("hidden", which !== "color");
  }

  function renderIntro() {
    resetLayers();
    animal.steps.forEach(st => drawStep(st, L, paper));
    $("intro").classList.remove("hidden");
    renderProgress(-1, false);
    setDock("none");
    say(PHRASES.intro(animal));
  }
  $("startBtn").onclick = () => { $("intro").classList.add("hidden"); phase = "steps"; step = 0; pop(); renderStep(); };

  function renderStep() {
    resetLayers();
    const n = animal.steps.length;
    setDock("step");
    renderProgress(step, false);
    $("prevBtn").disabled = step === 0;
    setNext(mode === "paper" ? (step === n - 1 ? "Klar" : "Nästa") : "Hoppa över");
    for (let i = 0; i < step; i++) drawStep(animal.steps[i], L, paper);
    const st = animal.steps[step];
    $("hint").textContent = st.say;
    say(st.say);
    if (mode === "paper") animateStep(st);
    else startTracing(st);
  }

  // Visa hur steget ritas: linjen "ritas fram" i lila
  function animateStep(st) {
    const els = drawStep(st, L, paper, "current");
    els.forEach(e => {
      if (e.tagName === "path" && e.classList.contains("line")) {
        const len = e.getTotalLength();
        const dur = Math.min(2.2, 0.6 + len / 600);
        e.style.strokeDasharray = len + " " + len;
        e.style.strokeDashoffset = len;
        e.getBoundingClientRect();
        e.style.transition = `stroke-dashoffset ${dur}s ease-in-out, stroke .5s`;
        e.style.strokeDashoffset = 0;
      } else {
        e.style.opacity = 0;
        e.getBoundingClientRect();
        e.style.transition = e.tagName === "image" ? "opacity 1.6s ease" : "opacity 1.2s ease";
        e.style.opacity = (e.tagName === "g" && !e.classList.contains("tone")) ? 0.5 : 1;
      }
    });
  }

  function setNext(label) { $("nextBtn").innerHTML = `<span>${label}</span>${icon("arrow-right-bold")}`; }

  function goNext() {
    hush();
    if (phase !== "steps") return;
    step++;
    if (step >= animal.steps.length) finish();
    else { pop(); renderStep(); }
  }
  $("nextBtn").onclick = goNext;
  $("prevBtn").onclick = () => { if (step > 0) { step--; renderStep(); } };
  $("replayBtn").onclick = () => {
    if (phase === "steps") renderStep();
    else if (phase === "intro") renderIntro();
  };

  /* ================= Spåra på skärmen ================= */
  let trace = null; // { samples, covered, radius, kind }
  let drawing = false, pointerId = null, inkPath = null, inkPts = [];

  function startTracing(st) {
    const v = viewFor(animal);
    if (st.img) {
      const g = drawStep(st, { img: L.guide }, paper)[0];
      g.setAttribute("opacity", 0.38);
      trace = { samples: [], covered: [], radius: 0, need: 2, kind: "free", step: st };
      setNext("Klar med steget");
      return;
    }
    const radius = 24 * v[2] / 500 + 6;
    const samples = [];
    if (st.shade || st.tone || st.color) {
      // Skugga/mörk yta: gnugga över ytan. Rutnät av punkter inuti ytan.
      const preview = el("g", { opacity: st.tone ? 0.12 : 0.18 }, L.guide);
      drawStep(st, { shade: preview, line: L.guide }, paper);
      const shapes = (st.tone || (st.color && st.color.map(c => c.d)) || st.shade.map(s => s.d)).map(d => el("path", { d, fill: "none", class: "area-guide", stroke: "#b3aca2", "stroke-width": 2, "stroke-dasharray": "1 7", "stroke-linecap": "round" }, L.guide));
      shapes.forEach(shape => {
        const b = shape.getBBox();
        const stepSize = Math.max(8, Math.sqrt(b.width * b.height / 40));
        for (let x = b.x; x <= b.x + b.width; x += stepSize)
          for (let y = b.y; y <= b.y + b.height; y += stepSize) {
            let inside = true;
            try { const p = paper.createSVGPoint(); p.x = x; p.y = y; inside = shape.isPointInFill(p); } catch (e) { inside = true; }
            if (inside) samples.push({ x, y });
          }
      });
      trace = { samples, covered: samples.map(() => false), radius: radius * 1.3, need: 0.6, kind: "shade" };
      if (!samples.length) { setTimeout(() => completeTrace(st), 300); return; }
    } else {
      const ds = st.d ? [st.d] : (st.dots || st.glints);
      ds.forEach(d => {
        const g = el("path", { d, class: "guide" }, L.guide);
        const len = g.getTotalLength();
        const n = Math.max(6, Math.ceil(len / 5));
        for (let i = 0; i <= n; i++) samples.push(g.getPointAtLength(len * i / n));
      });
      const s0 = samples[0];
      const dot = el("circle", { cx: s0.x, cy: s0.y, r: 7 * v[2] / 500 + 3, class: "guide-dot" }, L.guide);
      animateGuideDot(dot, L.guide.querySelector(".guide"));
      const spot = st.dots || st.glints;
      trace = { samples, covered: samples.map(() => false), radius: st.fur ? radius * 1.6 : radius,
                need: spot ? 0.5 : st.fur ? 0.55 : 0.82, kind: spot ? "dot" : "line" };
    }
    trace.step = st;
  }

  function animateGuideDot(dot, path) {
    const len = path.getTotalLength();
    const t0 = performance.now();
    const dur = Math.min(2400, 700 + len * 2);
    function frame(t) {
      if (!dot.isConnected) return;
      const k = ((t - t0) % (dur + 900)) / dur;
      if (k <= 1) {
        const p = path.getPointAtLength(len * k);
        dot.setAttribute("cx", p.x); dot.setAttribute("cy", p.y); dot.setAttribute("opacity", 1);
      } else dot.setAttribute("opacity", 0);
      if (!drawing) requestAnimationFrame(frame);
      else dot.setAttribute("opacity", 0);
    }
    requestAnimationFrame(frame);
  }

  // Markera allt nära sträckan från förra punkten till den nya (snabba drag hoppar över punkter)
  let lastP = null;
  function markNear(p) {
    const a = lastP || p; lastP = p;
    const r2 = trace.radius * trace.radius;
    const vx = p.x - a.x, vy = p.y - a.y, vv = vx * vx + vy * vy || 1;
    trace.samples.forEach((s, i) => {
      if (trace.covered[i]) return;
      let t = ((s.x - a.x) * vx + (s.y - a.y) * vy) / vv;
      t = Math.max(0, Math.min(1, t));
      const dx = s.x - (a.x + vx * t), dy = s.y - (a.y + vy * t);
      if (dx * dx + dy * dy <= r2) trace.covered[i] = true;
    });
  }
  const share = () => trace.covered.length ? trace.covered.filter(Boolean).length / trace.covered.length : 0;

  function completeTrace(st) {
    drawing = false;
    trace = null;
    clear(L.guide); clear(L.ink);
    const els = drawStep(st, L, paper, "current");
    els.forEach(e => { if (e.tagName === "g") { const o = e.classList.contains("tone") ? 1 : 0.5; e.style.opacity = 0; e.getBoundingClientRect(); e.style.transition = "opacity .8s"; e.style.opacity = o; } });
    setTimeout(() => els.forEach(e => e.classList && e.classList.remove("current")), 350);
    pop();
    setTimeout(goNext, 650);
  }

  /* ================= Färglägga ================= */
  let color = COLORS[0], tool = "fill";
  function buildPalette() {
    const pal = $("palette");
    COLORS.forEach(c => {
      const b = document.createElement("button");
      b.className = "swatch" + (c === color ? " active" : "");
      b.style.background = c;
      b.setAttribute("aria-label", "Färg");
      b.onclick = () => { color = c; pal.querySelectorAll(".swatch").forEach(s => s.classList.toggle("active", s === b)); pop(); };
      pal.appendChild(b);
    });
  }
  function setTool(t) {
    tool = t;
    $("fillTool").classList.toggle("is-on", t === "fill");
    $("brushTool").classList.toggle("is-on", t === "brush");
  }
  $("fillTool").onclick = () => setTool("fill");
  $("brushTool").onclick = () => setTool("brush");

  function startColoring() {
    phase = "color";
    setDock("color");
    if (!L.fill.childNodes.length) {
      (animal.fills || []).forEach(d => el("path", { d, class: "fill-shape", fill: "#ffffff" }, L.fill));
    }
    $("hint").textContent = "";
    say(PHRASES.colorIntro());
    setTool("fill");
  }
  $("colorBtn").onclick = startColoring;
  $("finishBtn").onclick = () => { phase = "done"; setDock("done"); };

  function fillAt(evt) {
    const hit = document.elementsFromPoint(evt.clientX, evt.clientY).find(n => n.classList && n.classList.contains("fill-shape"));
    if (hit) { hit.setAttribute("fill", color); tone(660, 0.08, 0.05); }
  }

  /* ================= Pekhändelser ================= */
  paper.addEventListener("pointerdown", (e) => {
    if (drawing) return;
    if (phase === "color" && tool === "fill") { e.preventDefault(); fillAt(e); return; }
    const tracing = phase === "steps" && mode === "screen" && trace;
    if (!tracing && phase !== "color") return;
    e.preventDefault();
    drawing = true; pointerId = e.pointerId;
    try { paper.setPointerCapture(e.pointerId); } catch (_) {}
    const p = toSvg(e);
    inkPts = [p];
    if (phase === "color") {
      inkPath = el("path", { class: "brush", stroke: color, d: `M${p.x},${p.y} l0.1,0` }, L.brush);
    } else {
      inkPath = el("path", { class: trace.kind === "shade" ? "scribble" : "ink", d: `M${p.x},${p.y} l0.1,0` }, L.ink);
      lastP = null;
      markNear(p);
    }
  });

  paper.addEventListener("pointermove", (e) => {
    if (!drawing || e.pointerId !== pointerId) return;
    e.preventDefault();
    const evs = (e.getCoalescedEvents && e.getCoalescedEvents().length) ? e.getCoalescedEvents() : [e];
    for (const ev of evs) {
      const p = toSvg(ev);
      inkPts.push(p);
      if (phase === "steps" && trace) markNear(p);
    }
    inkPath.setAttribute("d", "M" + inkPts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" L"));
    if (phase === "steps" && trace && share() >= trace.need) completeTrace(trace.step);
  });

  function endStroke(e) {
    if (!drawing || (e && e.pointerId !== pointerId)) return;
    drawing = false;
    if (phase === "steps" && trace) {
      if (share() >= trace.need) completeTrace(trace.step);
      else {
        if (trace.kind !== "free" && share() > 0.25) { $("hint").textContent = PHRASES.almost(); say(PHRASES.almost()); }
        // starta om guidepricken
        const dot = L.guide.querySelector(".guide-dot"), path = L.guide.querySelector(".guide");
        if (dot && path) animateGuideDot(dot, path);
      }
    }
  }
  paper.addEventListener("pointerup", endStroke);
  paper.addEventListener("pointercancel", endStroke);

  /* ================= Klar ================= */
  function finish() {
    phase = "done";
    resetLayers();
    animal.steps.forEach(st => drawStep(st, L, paper));
    renderProgress(animal.steps.length, true);
    $("colorBtn").classList.toggle("hidden", !(animal.fills && animal.fills.length));
    setDock("done");
    giveStar(animal.id);
    confetti();
    chime();
    say(PHRASES.done(animal));
  }

  function confetti() {
    const c = $("celebrate");
    c.innerHTML = "";
    c.classList.remove("hidden");
    const cols = ["#E12C2C", "#161412", "#FAF5EA", "#E12C2C", "#F0E6D2"];
    for (let i = 0; i < 60; i++) {
      const s = document.createElement("div");
      s.className = "confetti";
      s.style.left = Math.random() * 100 + "%";
      s.style.background = cols[i % cols.length];
      s.style.animationDuration = 2 + Math.random() * 2 + "s";
      s.style.animationDelay = Math.random() * 0.5 + "s";
      c.appendChild(s);
    }
    setTimeout(() => c.classList.add("hidden"), 4600);
  }

  $("homeBtn").onclick = () => { hush(); drawing = false; trace = null; buildHome(); show("home"); };
  $("againBtn").onclick = $("homeBtn").onclick;

  function saveImage() {
    const clone = paper.cloneNode(true);
    clone.querySelector("#guideLayer").remove();
    clone.querySelector("#inkLayer").remove();
    clone.querySelectorAll(".current").forEach(n => n.classList.remove("current"));
    clone.querySelectorAll(".fill-shape").forEach(n => n.setAttribute("style", "mix-blend-mode:multiply"));
    clone.querySelectorAll(".brush").forEach(n => {
      n.setAttribute("fill", "none"); n.setAttribute("stroke-width", 16); n.setAttribute("opacity", 0.8);
      n.setAttribute("stroke-linecap", "round"); n.setAttribute("stroke-linejoin", "round");
    });
    const globalDefs = document.querySelector("body > svg defs").cloneNode(true);
    clone.insertBefore(globalDefs, clone.firstChild);
    clone.setAttribute("width", 1200); clone.setAttribute("height", 1200);
    const data = new XMLSerializer().serializeToString(clone);
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement("canvas");
      cv.width = 1200; cv.height = 1200;
      const ctx = cv.getContext("2d");
      ctx.fillStyle = "#fffdf9"; ctx.fillRect(0, 0, 1200, 1200);
      ctx.drawImage(img, 0, 0, 1200, 1200);
      cv.toBlob(blob => {
        const file = new File([blob], `ritkul-${animal.id}.png`, { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: "Min teckning" }).catch(() => {});
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = file.name;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      }, "image/png");
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(data);
  }
  $("saveBtn").onclick = saveImage;
  $("saveBtn2").onclick = saveImage;

  /* ================= Start ================= */
  icons();
  renderSoundBtn();
  renderMode();
  buildPalette();
  buildHome();
})();
