(() => {
  "use strict";
  const SVGNS = "http://www.w3.org/2000/svg";
  const $ = (id) => document.getElementById(id);

  const COLORS = ["#ff595e", "#ff924c", "#ffca3a", "#8ac926", "#2a9d8f", "#1982c4",
                  "#6a4c93", "#ff8fab", "#8d5524", "#adb5bd", "#2b2d42", "#ffffff"];
  const TRACE_RADIUS = 30;   // hur nära linjen fingret måste vara (i 500-skala)
  const DONE_SHARE = 0.85;   // andel av linjen som måste följas

  const paper = $("paper");
  const fillLayer = $("fillLayer"), brushLayer = $("brushLayer"),
        lineLayer = $("lineLayer"), guideLayer = $("guideLayer"), inkLayer = $("inkLayer");

  let animal = null, step = 0, mode = "trace";      // trace | color
  let samples = [], covered = [], guideEl = null;
  let inkEl = null, inkPts = [], drawing = false, pointerId = null;
  let currentColor = COLORS[0], tool = "fill";
  let soundOn = localStorage.getItem("ritkul-sound") !== "off";

  // ---------- Ljud & tal ----------
  let audio = null;
  function beep(freq = 660, dur = 0.12, type = "sine") {
    if (!soundOn) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(0.15, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
      o.connect(g); g.connect(audio.destination);
      o.start(); o.stop(audio.currentTime + dur);
    } catch (e) { /* inget ljud */ }
  }
  function chime() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.18), i * 110)); }

  let svVoice = null;
  function pickVoice() {
    if (!("speechSynthesis" in window)) return;
    const vs = speechSynthesis.getVoices();
    svVoice = vs.find(v => v.lang && v.lang.toLowerCase().startsWith("sv")) || null;
  }
  if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function say(text) {
    if (!soundOn || !("speechSynthesis" in window) || !svVoice) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = svVoice; u.lang = svVoice.lang; u.rate = 0.95; u.pitch = 1.15;
    speechSynthesis.speak(u);
  }
  function updateSoundBtn() { $("soundBtn").textContent = soundOn ? "🔊" : "🔇"; }
  $("soundBtn").onclick = () => {
    soundOn = !soundOn;
    localStorage.setItem("ritkul-sound", soundOn ? "on" : "off");
    updateSoundBtn();
    if (soundOn) say("Ljudet är på");
  };
  updateSoundBtn();

  // ---------- Hjälpfunktioner ----------
  function el(tag, attrs = {}, parent) {
    const n = document.createElementNS(SVGNS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function clear(g) { while (g.firstChild) g.removeChild(g.firstChild); }
  function toSvg(evt) {
    const pt = paper.createSVGPoint();
    pt.x = evt.clientX; pt.y = evt.clientY;
    return pt.matrixTransform(paper.getScreenCTM().inverse());
  }
  const stars = () => JSON.parse(localStorage.getItem("ritkul-stars") || "{}");
  function giveStar(id) { const s = stars(); s[id] = true; localStorage.setItem("ritkul-stars", JSON.stringify(s)); }

  // ---------- Startsida ----------
  function buildHome() {
    const grid = $("animalGrid");
    grid.innerHTML = "";
    const s = stars();
    ANIMALS.forEach((a) => {
      const card = document.createElement("button");
      card.className = "animal-card";
      card.setAttribute("aria-label", "Rita " + a.name);
      const svg = el("svg", { viewBox: "0 0 500 500" });
      a.fills.forEach(f => el("path", { d: f.d, fill: f.fixed || f.color }, svg));
      a.strokes.forEach(st => el("path", { d: st.d, fill: "none", stroke: "#2b2d42", "stroke-width": 9, "stroke-linecap": "round", "stroke-linejoin": "round" }, svg));
      card.appendChild(svg);
      const name = document.createElement("div");
      name.className = "name"; name.textContent = a.name;
      card.appendChild(name);
      if (s[a.id]) { const st = document.createElement("div"); st.className = "star"; st.textContent = "⭐"; card.appendChild(st); }
      card.onclick = () => startAnimal(a);
      grid.appendChild(card);
    });
  }

  function show(id) {
    document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === id));
  }

  // ---------- Rita ----------
  function startAnimal(a) {
    animal = a; step = 0; mode = "trace";
    [fillLayer, brushLayer, lineLayer, guideLayer, inkLayer].forEach(clear);
    paper.classList.remove("coloring");
    $("colorBar").classList.add("hidden");
    $("celebrate").classList.add("hidden");
    $("drawTitle").textContent = "Rita " + a.article + " " + a.name.toLowerCase();
    // Ytorna läggs in direkt men vita, så att teckningen kan färgas sen.
    a.fills.forEach((f, i) => {
      const p = el("path", { d: f.d, fill: "#ffffff", class: "fill-shape", "data-i": i }, fillLayer);
      p.style.visibility = "hidden";
      if (!f.fixed) p.classList.add("tappable");
    });
    show("draw");
    fitView(a);
    beginStep();
  }

  // Zooma in så att djuret fyller ritytan
  function fitView(a) {
    const tmp = el("g", {}, guideLayer);
    a.strokes.forEach(st => el("path", { d: st.d }, tmp));
    const b = tmp.getBBox();
    guideLayer.removeChild(tmp);
    const size = Math.max(b.width, b.height) + 70;
    const x = b.x + b.width / 2 - size / 2, y = b.y + b.height / 2 - size / 2;
    paper.setAttribute("viewBox", `${x} ${y} ${size} ${size}`);
  }

  function renderDots() {
    const dots = $("dots"); dots.innerHTML = "";
    animal.strokes.forEach((_, i) => {
      const d = document.createElement("span");
      if (mode === "color" || i < step) d.className = "done";
      else if (i === step) d.className = "now";
      dots.appendChild(d);
    });
  }

  function beginStep() {
    clear(guideLayer); clear(inkLayer);
    renderDots();
    const st = animal.strokes[step];
    guideEl = el("path", { d: st.d, class: "guide" }, guideLayer);
    const len = guideEl.getTotalLength();
    samples = [];
    const n = Math.max(8, Math.ceil(len / 6));
    for (let i = 0; i <= n; i++) samples.push(guideEl.getPointAtLength((len * i) / n));
    covered = new Array(samples.length).fill(false);
    const p0 = samples[0];
    el("circle", { cx: p0.x, cy: p0.y, r: 12, class: "guide-start" }, guideLayer);
    $("hint").textContent = (step === 0 ? "Följ den prickade linjen! " : "") + st.say;
    say(st.say);
  }

  function markNear(p) {
    const r2 = TRACE_RADIUS * TRACE_RADIUS;
    for (let i = 0; i < samples.length; i++) {
      if (covered[i]) continue;
      const dx = samples[i].x - p.x, dy = samples[i].y - p.y;
      if (dx * dx + dy * dy <= r2) covered[i] = true;
    }
  }

  function share() { return covered.filter(Boolean).length / covered.length; }

  function completeStep() {
    const st = animal.strokes[step];
    clear(inkLayer); clear(guideLayer);
    const line = el("path", { d: st.d, class: "line pop" }, lineLayer);
    setTimeout(() => line.classList.remove("pop"), 450);
    // Visa ytor (t.ex. ögon) som hör till linjen som just ritats
    revealFillsFor(st.d);
    beep(520 + step * 60, 0.15, "triangle");
    step++;
    if (step < animal.strokes.length) setTimeout(beginStep, 350);
    else setTimeout(startColoring, 450);
  }

  function revealFillsFor(d) {
    animal.fills.forEach((f, i) => {
      if (d.includes(f.d.replace(/ Z$/, "")) || f.d.replace(/ Z$/, "") === d) {
        const p = fillLayer.querySelector(`[data-i="${i}"]`);
        p.style.visibility = "visible";
        if (f.fixed) p.setAttribute("fill", f.fixed);
      }
    });
  }

  // ---------- Färglägg ----------
  function startColoring() {
    mode = "color";
    renderDots();
    fillLayer.querySelectorAll(".fill-shape").forEach((p) => {
      p.style.visibility = "visible";
      const f = animal.fills[+p.dataset.i];
      if (f.fixed) p.setAttribute("fill", f.fixed);
    });
    paper.classList.add("coloring");
    $("colorBar").classList.remove("hidden");
    $("hint").textContent = "Snyggt! Välj en färg och tryck på bilden";
    chime();
    say("Snyggt! Nu kan du färglägga " + (animal.id === "fjaril" ? "fjärilen" : animal.name.toLowerCase() + "en"));
    setTool("fill");
  }

  function buildPalette() {
    const pal = $("palette");
    COLORS.forEach((c) => {
      const b = document.createElement("button");
      b.className = "swatch" + (c === currentColor ? " active" : "");
      b.style.background = c;
      b.setAttribute("aria-label", "Färg");
      b.onclick = () => {
        currentColor = c;
        pal.querySelectorAll(".swatch").forEach(s => s.classList.toggle("active", s === b));
        beep(880, 0.06);
      };
      pal.appendChild(b);
    });
  }

  function setTool(t) {
    tool = t;
    $("fillTool").classList.toggle("active", t === "fill");
    $("brushTool").classList.toggle("active", t === "brush");
  }
  $("fillTool").onclick = () => setTool("fill");
  $("brushTool").onclick = () => setTool("brush");

  function fillAt(evt) {
    const hit = document.elementsFromPoint(evt.clientX, evt.clientY)
      .find(n => n.classList && n.classList.contains("tappable"));
    if (hit) { hit.setAttribute("fill", currentColor); beep(740, 0.08); }
  }

  // ---------- Pekhändelser ----------
  paper.addEventListener("pointerdown", (e) => {
    if (drawing) return;
    e.preventDefault();
    if (mode === "color" && tool === "fill") { fillAt(e); return; }
    drawing = true; pointerId = e.pointerId;
    try { paper.setPointerCapture(e.pointerId); } catch (_) {}
    const p = toSvg(e);
    inkPts = [p];
    if (mode === "trace") {
      inkEl = el("path", { class: "ink", d: `M${p.x},${p.y} l0.1,0` }, inkLayer);
      markNear(p);
    } else {
      inkEl = el("path", { class: "brush", stroke: currentColor, d: `M${p.x},${p.y} l0.1,0` }, brushLayer);
    }
  });

  paper.addEventListener("pointermove", (e) => {
    if (!drawing || e.pointerId !== pointerId) return;
    e.preventDefault();
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of (evs.length ? evs : [e])) {
      const p = toSvg(ev);
      inkPts.push(p);
      if (mode === "trace") markNear(p);
    }
    inkEl.setAttribute("d", "M" + inkPts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" L"));
    if (mode === "trace" && share() >= DONE_SHARE) { drawing = false; completeStep(); }
  });

  function endStroke(e) {
    if (!drawing || (e && e.pointerId !== pointerId)) return;
    drawing = false;
    if (mode === "trace") {
      if (share() >= DONE_SHARE) completeStep();
      else if (share() > 0.3) $("hint").textContent = "Nästan! Fortsätt längs linjen";
    }
  }
  paper.addEventListener("pointerup", endStroke);
  paper.addEventListener("pointercancel", endStroke);

  // ---------- Knappar ----------
  $("homeBtn").onclick = () => { if (window.speechSynthesis) speechSynthesis.cancel(); buildHome(); show("home"); };
  $("restartBtn").onclick = () => startAnimal(animal);
  $("doneBtn").onclick = () => {
    giveStar(animal.id);
    celebrate();
  };
  $("saveBtn").onclick = saveImage;

  function celebrate() {
    const c = $("celebrate");
    c.innerHTML = '<div class="msg">Bra jobbat! ⭐</div>';
    c.classList.remove("hidden");
    const bits = ["⭐", "🎉", "🌈", "💖", "✨", animal.emoji];
    for (let i = 0; i < 28; i++) {
      const s = document.createElement("div");
      s.className = "confetti";
      s.textContent = bits[i % bits.length];
      s.style.left = Math.random() * 100 + "%";
      s.style.animationDuration = 1.8 + Math.random() * 1.8 + "s";
      s.style.animationDelay = Math.random() * 0.6 + "s";
      c.appendChild(s);
    }
    chime();
    say("Bra jobbat!");
    setTimeout(() => c.classList.add("hidden"), 3800);
  }

  function saveImage() {
    const clone = paper.cloneNode(true);
    clone.querySelector("#guideLayer").remove();
    clone.querySelector("#inkLayer").remove();
    clone.setAttribute("width", 1000); clone.setAttribute("height", 1000);
    // Lägg in stilarna direkt så att bilden ser likadan ut
    clone.querySelectorAll(".line").forEach(n => {
      n.setAttribute("fill", "none"); n.setAttribute("stroke", "#2b2d42");
      n.setAttribute("stroke-width", 6); n.setAttribute("stroke-linecap", "round"); n.setAttribute("stroke-linejoin", "round");
    });
    clone.querySelectorAll(".brush").forEach(n => {
      n.setAttribute("fill", "none"); n.setAttribute("stroke-width", 18);
      n.setAttribute("stroke-linecap", "round"); n.setAttribute("stroke-linejoin", "round");
    });
    clone.querySelectorAll("[style]").forEach(n => n.removeAttribute("style"));
    const data = new XMLSerializer().serializeToString(clone);
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement("canvas");
      cv.width = 1000; cv.height = 1000;
      const ctx = cv.getContext("2d");
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, 1000, 1000);
      ctx.drawImage(img, 0, 0, 1000, 1000);
      cv.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = `ritkul-${animal.id}.png`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      }, "image/png");
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(data);
  }

  buildPalette();
  buildHome();
})();
