(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const icon = (name) => `<i class="ic" data-ic="${name}" style="--src:url('icons/${name}.svg')"></i>`;
  function icons(root) {
    (root || document).querySelectorAll(".ic[data-ic]").forEach(i => i.style.setProperty("--src", `url("icons/${i.dataset.ic}.svg")`));
  }

  let mode = localStorage.getItem("ritkul-mode") || "paper";   // paper | screen
  let soundOn = localStorage.getItem("ritkul-sound") !== "off";
  let animal = null, chapters = [], step = 0, chapterEnd = 0;

  /* ================= Sparad framgång ================= */
  // ritkul-progress: { motiv-id: antal klara steg }
  const progress = () => JSON.parse(localStorage.getItem("ritkul-progress") || "{}");
  const doneSteps = (a) => progress()[a.id] || 0;
  function setDone(a, n) {
    const p = progress();
    p[a.id] = Math.max(p[a.id] || 0, n);
    localStorage.setItem("ritkul-progress", JSON.stringify(p));
  }
  function resetDone(a) { const p = progress(); delete p[a.id]; localStorage.setItem("ritkul-progress", JSON.stringify(p)); }
  const finalImg = (a) => a.steps[a.steps.length - 1].img;

  /* ================= Ljud ================= */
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
  // Förinspelade röstfiler (audio/manifest.json) används i första hand.
  let voiceFiles = null;
  const player = new Audio();
  player.preload = "auto";
  // iOS kräver att ljud startas från en tryckning första gången: lås upp spelaren då.
  document.addEventListener("pointerdown", function unlock() {
    if (!player.src) player.src = "data:audio/wav;base64,UklGRnQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YVAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==";
    player.muted = true;
    player.play().catch(() => {}).finally(() => { player.pause(); player.muted = false; });
  }, { once: true });
  fetch("audio/manifest.json").then(r => r.ok ? r.json() : null).then(m => { if (m && m.files) voiceFiles = m.files; }).catch(() => {});
  let sayQueue = [];
  function say(...texts) {
    hush();
    if (!soundOn) return;
    sayQueue = texts.slice();
    playNext();
  }
  function playNext() {
    const text = sayQueue.shift();
    if (!text) return;
    if (voiceFiles && voiceFiles[text]) {
      player.src = "audio/" + voiceFiles[text]; player.currentTime = 0;
      player.onended = playNext;
      player.play().catch(() => {});
      return;
    }
    if (!voice) return playNext();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice; u.lang = voice.lang; u.rate = 0.95; u.pitch = 1.1;
    u.onend = playNext;
    speechSynthesis.speak(u);
  }
  function hush() {
    sayQueue = []; player.onended = null; player.pause();
    if (window.speechSynthesis) speechSynthesis.cancel();
  }
  function renderSoundBtns() {
    ["soundBtn", "pathSound"].forEach(id => { $(id).innerHTML = icon(soundOn ? "speaker-high-fill" : "speaker-slash-fill"); });
  }
  ["soundBtn", "pathSound"].forEach(id => $(id).onclick = () => {
    soundOn = !soundOn;
    localStorage.setItem("ritkul-sound", soundOn ? "on" : "off");
    renderSoundBtns();
    if (soundOn) { pop(); say(PHRASES.soundOn()); } else hush();
  });

  function show(id) { document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === id)); }

  /* ================= Startsidan ================= */
  function renderMode() { document.querySelectorAll(".mode").forEach(b => b.classList.toggle("on", b.dataset.mode === mode)); }
  document.querySelectorAll(".mode").forEach(b => b.onclick = () => {
    mode = b.dataset.mode; localStorage.setItem("ritkul-mode", mode); renderMode(); pop();
  });

  let category = "alla";
  let level = localStorage.getItem("ritkul-level") || "alla";
  const LEVELS = [{ id: "alla", name: "Alla nivåer" }, { id: "latt", name: "Lätt" }, { id: "mellan", name: "Mellan" }, { id: "svar", name: "Svår" }];
  const LEVEL_NAME = { latt: "Lätt", mellan: "Mellan", svar: "Svår" };
  const levelTag = (a) => `<span class="lvl lvl-${a.level}">${"<b></b>".repeat({ latt: 1, mellan: 2, svar: 3 }[a.level] || 2)}${LEVEL_NAME[a.level] || ""}</span>`;
  function thumbFor(a) {
    const im = document.createElement("img");
    im.className = "thumb"; im.src = finalImg(a); im.alt = ""; im.loading = "lazy"; im.decoding = "async";
    return im;
  }
  function buildHome() {
    const feat = $("featured");
    feat.innerHTML = "";
    const anyFeat = ANIMALS.some(a => a.featured);
    feat.classList.toggle("hidden", !anyFeat); $("featHead").classList.toggle("hidden", !anyFeat);
    ANIMALS.filter(a => a.featured).forEach(a => {
      const card = document.createElement("button");
      card.className = "feat";
      card.setAttribute("aria-label", "Rita " + a.name);
      card.appendChild(thumbFor(a));
      const info = document.createElement("div");
      info.className = "info";
      info.innerHTML = `<span class="newtag">NYTT</span><h3>${a.name}</h3><p>${a.steps.length} steg. ${a.blurb || ""}</p>
        <span class="go">Rita ${a.name.toLowerCase()} ${icon("arrow-right-bold")}</span>`;
      card.appendChild(info);
      card.onclick = () => openPath(a);
      feat.appendChild(card);
    });
    const levels = $("levels");
    levels.innerHTML = "";
    LEVELS.forEach(l => {
      const n = l.id === "alla" ? ANIMALS.length : ANIMALS.filter(a => a.level === l.id).length;
      if (!n) return;
      const b = document.createElement("button");
      b.className = "lvl-btn" + (l.id === level ? " on" : "") + " lb-" + l.id;
      b.innerHTML = `${l.id === "alla" ? "" : `<span class="pips">${"<b></b>".repeat({ latt: 1, mellan: 2, svar: 3 }[l.id])}</span>`}${l.name} <small>${n}</small>`;
      b.onclick = () => { level = l.id; localStorage.setItem("ritkul-level", level); pop(); buildHome(); };
      levels.appendChild(b);
    });
    const inLevel = ANIMALS.filter(a => level === "alla" || a.level === level);
    const chips = $("chips");
    chips.innerHTML = "";
    CATEGORIES.forEach(c => {
      const n = c.id === "alla" ? inLevel.length : inLevel.filter(a => a.category === c.id).length;
      if (!n) return;
      const b = document.createElement("button");
      b.className = "chip" + (c.id === category ? " on" : "");
      b.innerHTML = `${icon(c.icon)}${c.name} <small>${n}</small>`;
      b.onclick = () => { category = c.id; pop(); buildHome(); };
      chips.appendChild(b);
    });
    const grid = $("animalGrid");
    grid.innerHTML = "";
    if (category !== "alla" && !inLevel.some(a => a.category === category)) category = "alla";
    inLevel.filter(a => category === "alla" || a.category === category).forEach(a => {
      const card = document.createElement("button");
      card.className = "card";
      card.setAttribute("aria-label", "Rita " + a.name);
      card.appendChild(thumbFor(a));
      const row = document.createElement("div");
      row.className = "row";
      row.innerHTML = `<span class="nm"><span class="name">${a.name}</span>${levelTag(a)}</span><span class="meta" title="steg">${a.steps.length}</span>`;
      card.appendChild(row);
      const flags = document.createElement("div");
      flags.className = "flags";
      const d = doneSteps(a);
      if (d >= a.steps.length) flags.innerHTML += `<span class="badge" title="Ritad">${icon("star-fill")}</span>`;
      else if (d > 0) flags.innerHTML += `<span class="prog">${d}/${a.steps.length}</span>`;
      if (a.isNew) flags.innerHTML += `<span class="newtag">NYTT</span>`;
      card.appendChild(flags);
      card.onclick = () => openPath(a);
      grid.appendChild(card);
    });
  }

  /* ================= Kapitelvägen ================= */
  const images = {};   // förladdade bilder
  function preload(a) {
    a.steps.forEach(st => {
      if (images[st.img]) return;
      const im = new Image();
      im.decoding = "async"; im.src = st.img;
      images[st.img] = im;
    });
  }
  const loaded = (src) => new Promise(res => {
    const im = images[src] || (images[src] = Object.assign(new Image(), { src }));
    if (im.complete && im.naturalWidth) res(im); else { im.onload = () => res(im); im.onerror = () => res(null); }
  });

  function openPath(a, opts = {}) {
    hush(); pop();
    animal = a;
    chapters = chaptersOf(a);
    preload(a);
    $("pathTitle").textContent = a.name;
    $("pathSub").textContent = `${LEVEL_NAME[a.level] || ""} · ${a.steps.length} steg · ${chapters.length} kapitel`;
    $("doneSheet").classList.add("hidden");
    show("path");
    renderTrail(opts.justFinished);
  }

  function renderTrail(justFinished) {
    const d = doneSteps(animal);
    const total = animal.steps.length;
    const curCh = chapters.findIndex(c => d <= c.to);          // -1 = allt klart
    const trail = $("trail");
    trail.innerHTML = "";
    const node = (cls, inner, label, sub, onclick) => {
      const b = document.createElement("button");
      b.className = "node " + cls;
      b.setAttribute("role", "listitem");
      b.innerHTML = `<span class="disc">${inner}</span><span class="lbl">${label}</span>${sub ? `<span class="nsub">${sub}</span>` : ""}`;
      b.onclick = onclick;
      trail.appendChild(b);
      return b;
    };
    const link = (on) => { const s = document.createElement("span"); s.className = "link" + (on ? " on" : ""); trail.appendChild(s); };

    node("done intro", icon("play-fill"), "Så blir det", "", () => playIntro());
    chapters.forEach((c, i) => {
      const state = d > c.to ? "done" : i === curCh ? "now" : "todo";
      link(state !== "todo");
      const n = c.to - c.from + 1;
      const inner = `<img src="${animal.steps[c.to].img}" alt="">${state === "done" ? `<span class="tick">${icon("check-bold")}</span>` : ""}`;
      node(state, inner, c.name, `${n} steg`, () => startChapter(i));
    });
    link(d >= total);
    node((d >= total ? "done" : "todo") + " finish", icon("star-fill"), "Klart!", "", () => { if (d >= total) showDone(); else startChapter(Math.max(curCh, 0)); });

    const ch = chapters[curCh < 0 ? chapters.length - 1 : curCh];
    const chIdx = curCh < 0 ? chapters.length : curCh + 1;
    $("chapterTag").innerHTML = curCh < 0
      ? `<small>${animal.name}</small><b>Klart!</b>`
      : `<small>Kapitel ${chIdx} av ${chapters.length}</small><b>${ch.name}</b>`;
    icons(trail);
    const now = trail.querySelector(".node.now");
    if (now) requestAnimationFrame(() => now.scrollIntoView({ inline: "center", block: "nearest", behavior: justFinished ? "smooth" : "auto" }));
    if (justFinished && curCh >= 0) { chime(); say(PHRASES.chapterDone()); }
    else if (justFinished) showDone();
    else if (d === 0) say(PHRASES.intro(animal));
  }

  $("pathHome").onclick = () => { hush(); buildHome(); show("home"); };

  // Inledningen: visa hela teckningen, sedan första kapitlet
  function playIntro() {
    pop();
    step = -1; chapterEnd = -1;
    show("draw");
    sizeSheet();
    setTip("Så här blir det", `Så här blir ${animal.def}! Vi ritar det steg för steg.`, "Börja");
    $("stepCount").textContent = `${animal.steps.length} steg`;
    $("prevBtn").classList.add("hidden");
    $("undoBtn").classList.add("hidden");
    renderImage(finalImg(animal), null);
    say(PHRASES.intro(animal));
  }

  function startChapter(i) {
    pop();
    const c = chapters[i];
    chapterEnd = c.to;
    step = c.from;
    show("draw");
    sizeSheet();
    if (mode === "screen" && step === 0) clearInk();
    renderStep(CHAPTERS[c.name] && CHAPTERS[c.name].say);
  }

  /* ================= Ritsidan ================= */
  const art = $("art"), glow = $("glow"), ink = $("ink");
  const actxArt = art.getContext("2d"), actxGlow = glow.getContext("2d"), actxInk = ink.getContext("2d");
  let size = 0;

  function sizeSheet() {
    const sheet = $("sheet");
    const r = sheet.getBoundingClientRect();
    const s = Math.floor(Math.min(r.width, r.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const px = Math.round(s * dpr);
    if (px === size) return;
        size = px;
    [art, glow, ink].forEach(c => { c.width = px; c.height = px; c.style.width = s + "px"; c.style.height = s + "px"; });
    redrawInk();
  }
  window.addEventListener("resize", () => {
    if (!$("draw").classList.contains("active")) return;
    size = 0; sizeSheet();
    if (step >= 0) renderImage(animal.steps[step].img, null); else renderImage(finalImg(animal), null);
  });

  function setTip(chapter, text, next) {
    $("tipChapter").textContent = chapter;
    $("tipText").textContent = text;
    $("nextBtn").innerHTML = `<span>${next}</span>${icon("arrow-right-bold")}`;
    const tip = $("tip");
    tip.classList.remove("in"); void tip.offsetWidth; tip.classList.add("in");
  }

  async function renderImage(src, prevSrc) {
    const token = ++renderImage.n;
    const [cur, prev] = await Promise.all([loaded(src), prevSrc ? loaded(prevSrc) : null]);
    if (token !== renderImage.n || !cur) return;
    const drawArt = (im) => { actxArt.fillStyle = "#fff"; actxArt.fillRect(0, 0, size, size); if (im) actxArt.drawImage(im, 0, 0, size, size); };
    // Medan pennan ritar visas förra steget, så att det nya kommer fram precis där pennan går.
    const animate = window.RitkulStroke && prevSrc !== undefined && step >= 0;
    drawArt(animate ? prev : cur);
    renderImage.showCur = () => { if (token === renderImage.n) drawArt(cur); };
    renderImage.showPrev = () => { if (token === renderImage.n) drawArt(prev); };
    art.classList.toggle("guide", mode === "screen" && step >= 0);
    actxGlow.clearRect(0, 0, size, size);
    glow.classList.remove("pulse", "shown");
    if (window.RitkulStroke) window.RitkulStroke.stop();
    if (prevSrc !== undefined && step >= 0) highlightNew(cur, prev);
  }
  renderImage.n = 0;

  // Hitta det som är nytt i det här steget och låt pennan rita fram det i blyerts (stroke-anim.js).
  function highlightNew(cur, prev) {
    const w = 400;
    const c = document.createElement("canvas"); c.width = w; c.height = w;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.fillStyle = "#fff"; x.fillRect(0, 0, w, w); x.drawImage(cur, 0, 0, w, w);
    const a = x.getImageData(0, 0, w, w);
    x.fillStyle = "#fff"; x.fillRect(0, 0, w, w); if (prev) x.drawImage(prev, 0, 0, w, w);
    const b = x.getImageData(0, 0, w, w);
    const raw = new Uint8Array(w * w);
    const lum = (d, i) => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
    for (let i = 0; i < a.data.length; i += 4) {
      const diff = lum(b.data, i) - lum(a.data, i);   // positivt = mörkare nu
      if (diff > 14) raw[i >> 2] = Math.min(255, diff * 3);
    }
    // Växa masken en pixel, så att även strecks mjuka kanter följer med pennan
    const mask = new Uint8Array(w * w);
    for (let y = 1; y < w - 1; y++) for (let xx = 1; xx < w - 1; xx++) {
      let m = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) m = Math.max(m, raw[(y + dy) * w + xx + dx]);
      mask[y * w + xx] = m;
    }
    if (window.RitkulStroke) {
      const token = renderImage.n;
      // På Lätt ritar pennan långsammare och visar varje steg två gånger
      const easy = animal && animal.level === "latt";
      const st = animal.steps[step] || {};
      const opts = { slow: calm() ? 1.6 : 1, hatch: st.ch === "Skuggning" };
      window.RitkulStroke.play(mask, w, cur, opts).then(ok => {
        if (token !== renderImage.n) return;
        renderImage.showCur();
        if (!ok || !easy) return;
        setTimeout(() => {
          if (token !== renderImage.n) return;
          renderImage.showPrev();
          window.RitkulStroke.play(mask, w, cur, opts).then(() => { if (token === renderImage.n) renderImage.showCur(); });
        }, 700);
      });
    } else renderImage.showCur();
  }

  function renderStep(chapterSay) {
    const st = animal.steps[step];
    const ch = chapters.find(c => step >= c.from && step <= c.to);
    const firstShade = animal.steps.findIndex(x => x.ch === "Skuggning");
    $("tipHint").textContent = st.ch !== "Skuggning" ? "" : step === firstShade
      ? "Så skuggar du: luta pennan och dra lätt fram och tillbaka med små streck, precis som pennan visar."
      : "Tryck lite hårdare där det ska vara mörkast. Lämna det ljusa vitt.";
    setTip(st.ch, st.say, step === chapterEnd ? (step === animal.steps.length - 1 ? "Klar!" : "Klart kapitel") : "Fortsätt");
    $("tipDots").innerHTML = Array.from({ length: ch.to - ch.from + 1 }, (_, i) =>
      `<i class="${ch.from + i < step ? "on" : ch.from + i === step ? "now" : ""}"></i>`).join("");
    $("stepCount").textContent = `${step + 1} / ${animal.steps.length}`;
    renderTempo();
    $("prevBtn").classList.toggle("hidden", step === ch.from);
    $("undoBtn").classList.toggle("hidden", mode !== "screen");
    ink.classList.toggle("on", mode === "screen");
    renderImage(st.img, step > 0 ? animal.steps[step - 1].img : null);
    if (chapterSay && step === ch.from) say(chapterSay, st.say); else say(st.say);
  }

  $("nextBtn").onclick = () => {
    if ($("nextBtn").classList.contains("waiting")) return;   // låt pennan rita klart först
    pop();
    if (step < 0) { const i = chapters.findIndex(c => doneSteps(animal) <= c.to); startChapter(i < 0 ? 0 : i); return; }
    setDone(animal, step + 1);
    if (step >= chapterEnd) { openPath(animal, { justFinished: true }); return; }
    step++;
    renderStep();
  };
  $("prevBtn").onclick = () => { if (step > 0) { pop(); step--; renderStep(); } };
  // Play/paus: under tiden pennan ritar pausar knappen, annars ritar pennan steget igen
  $("playBtn").onclick = () => {
    const S = window.RitkulStroke;
    if (S && S.playing) { pop(); S.paused ? S.resume() : S.pause(); syncPlay(); return; }
    $("replayBtn").onclick();
  };
  function syncPlay() {
    const S = window.RitkulStroke, drawing = S && S.playing && !S.paused;
    $("nextBtn").classList.toggle("waiting", !!(S && S.playing));
    const want = drawing ? "pause-fill" : "play-fill";
    const b = $("playBtn");
    if (b.dataset.ic !== want) { b.dataset.ic = want; b.innerHTML = icon(want); b.setAttribute("aria-label", drawing ? "Pausa pennan" : "Se pennan rita igen"); }
  }
  setInterval(() => { if ($("draw").classList.contains("active")) syncPlay(); }, 200);

  // Tempo: Lugnt (långsam penna, standard) eller Snabbt.
  const calm = () => localStorage.getItem("ritkul-tempo") !== "snabbt";   // lugnt är standard
  function renderTempo() {
    const c = calm();
    $("tempoBtn").innerHTML = `${icon(c ? "hourglass-medium-fill" : "rabbit-fill")}<span>${c ? "Lugnt" : "Snabbt"}</span>`;
  }
  $("tempoBtn").onclick = () => { pop(); localStorage.setItem("ritkul-tempo", calm() ? "snabbt" : "lugnt"); renderTempo(); $("replayBtn").onclick(); };
  $("replayBtn").onclick = () => {
    pop();
    if (step >= 0) { renderImage(animal.steps[step].img, step > 0 ? animal.steps[step - 1].img : null); say(animal.steps[step].say); }
  };
  $("drawBack").onclick = () => { hush(); openPath(animal); };

  /* ================= Rita på skärmen ================= */
  let strokes = [], cur = null;
  function clearInk() { strokes = []; actxInk.clearRect(0, 0, ink.width, ink.height); }
  function strokeWidth() { return Math.max(2, size / 260); }
  function drawStroke(s) {
    actxInk.strokeStyle = "#2f2c2a"; actxInk.lineWidth = s.w * size; actxInk.lineCap = "round"; actxInk.lineJoin = "round";
    actxInk.beginPath();
    s.p.forEach(([x, y], i) => (i ? actxInk.lineTo(x * size, y * size) : actxInk.moveTo(x * size, y * size)));
    if (s.p.length === 1) actxInk.lineTo(s.p[0][0] * size + 0.1, s.p[0][1] * size);
    actxInk.stroke();
  }
  function redrawInk() { actxInk.clearRect(0, 0, ink.width, ink.height); strokes.forEach(drawStroke); }
  const rel = (e) => { const r = ink.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  ink.addEventListener("pointerdown", (e) => {
    if (mode !== "screen" || step < 0) return;
    ink.setPointerCapture(e.pointerId);
    cur = { w: strokeWidth() / size, p: [rel(e)] };
    strokes.push(cur);
    drawStroke(cur);
  });
  ink.addEventListener("pointermove", (e) => {
    if (!cur) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    evs.forEach(ev => cur.p.push(rel(ev)));
    redrawInk();
  });
  const endStroke = () => { cur = null; };
  ink.addEventListener("pointerup", endStroke);
  ink.addEventListener("pointercancel", endStroke);
  $("undoBtn").onclick = () => { pop(); strokes.pop(); redrawInk(); };

  /* ================= Klart ================= */
  function showDone() {
    $("doneImg").src = finalImg(animal);
    $("doneText").textContent = `Du har ritat ${animal.def} i ${animal.steps.length} steg.`;
    $("saveBtn").classList.toggle("hidden", !(mode === "screen" && strokes.length));
    $("doneSheet").classList.remove("hidden");
    confetti(); chime();
    say(PHRASES.done(animal));
  }
  $("redoBtn").onclick = () => { resetDone(animal); clearInk(); openPath(animal); };
  $("newBtn").onclick = () => { hush(); buildHome(); show("home"); };
  $("doneSheet").onclick = (e) => { if (e.target === $("doneSheet")) $("doneSheet").classList.add("hidden"); };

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

  $("saveBtn").onclick = () => {
    const cv = document.createElement("canvas");
    cv.width = 1200; cv.height = 1200;
    const x = cv.getContext("2d");
    x.fillStyle = "#fff"; x.fillRect(0, 0, 1200, 1200);
    x.drawImage(ink, 0, 0, 1200, 1200);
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

  /* ================= Start ================= */
  icons();
  renderSoundBtns();
  renderMode();
  // Visa bara motiv vars bilder är klara (lessons/processed.json)
  fetch("lessons/processed.json").then(r => r.ok ? r.json() : null).catch(() => null).then(ready => {
    if (Array.isArray(ready)) {
      const keep = ANIMALS.filter(a => ready.includes(a.base || a.id));
      ANIMALS.length = 0; keep.forEach(a => ANIMALS.push(a));
    }
    buildHome();
  });
})();
