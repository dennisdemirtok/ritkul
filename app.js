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
  // Be webbläsaren att inte rensa sparade teckningar när utrymmet blir trångt.
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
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
    $("draw").classList.toggle("screen-mode", mode === "screen"); $("penBar").classList.add("hidden");
    size = 0; sizeSheet();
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
    $("draw").classList.toggle("screen-mode", mode === "screen");
    size = 0; sizeSheet();
    if (mode === "screen") loadInk();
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
    sheet.style.setProperty("--gs", s + "px");
    redrawInk();
  }
  window.addEventListener("resize", () => {
    if (!$("draw").classList.contains("active")) return;
    if (colorMode) { size = 0; sizeSheet(); actxArt.fillStyle = "#fff"; actxArt.fillRect(0, 0, size, size); return; }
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
    // Fokus: det som redan är ritat blir ljusgrått, bara det nya i steget syns svart
    const focusOn = focus() && step > 0 && prev;
    const fade = (im) => { drawArt(im); actxArt.fillStyle = "rgba(255,255,255,.62)"; actxArt.fillRect(0, 0, size, size); };
    const drawFocused = () => {
      if (!focusOn) return drawArt(cur);
      const c1 = document.createElement("canvas"); c1.width = c1.height = size;
      const x1 = c1.getContext("2d", { willReadFrequently: true });
      x1.fillStyle = "#fff"; x1.fillRect(0, 0, size, size); x1.drawImage(prev, 0, 0, size, size);
      const P = x1.getImageData(0, 0, size, size);
      x1.fillRect(0, 0, size, size); x1.drawImage(cur, 0, 0, size, size);
      const C = x1.getImageData(0, 0, size, size), p = P.data, c = C.data;
      for (let i = 0; i < c.length; i += 4) {
        const lp = p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11, lc = c[i] * .3 + c[i + 1] * .59 + c[i + 2] * .11;
        if (lp - lc < 14) for (let k = 0; k < 3; k++) c[i + k] = 255 - (255 - c[i + k]) * 0.38;   // gammalt: ljust
      }
      actxArt.putImageData(C, 0, 0);
    };
    // Medan pennan ritar visas förra steget, så att det nya kommer fram precis där pennan går.
    const animate = window.RitkulStroke && prevSrc !== undefined && step >= 0;
    if (animate) (focusOn ? fade(prev) : drawArt(prev)); else drawFocused();
    renderImage.showCur = () => { if (token === renderImage.n) drawFocused(); };
    renderImage.showPrev = () => { if (token === renderImage.n) (focusOn ? fade(prev) : drawArt(prev)); };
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
      // Pennan ritar en gång. Play-knappen visar den igen. Fortsätt går alltid att trycka på.
      const st = animal.steps[step] || {};
      const opts = { slow: calm() ? 1.6 : 1, hatch: st.ch === "Skuggning" };
      window.RitkulStroke.play(mask, w, cur, opts).then(() => { if (token === renderImage.n) renderImage.showCur(); });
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
    renderTempo(); renderToggles();
    $("prevBtn").classList.toggle("hidden", step === ch.from);
    $("undoBtn").classList.toggle("hidden", mode !== "screen");
    ink.classList.toggle("on", mode === "screen");
    $("penBar").classList.toggle("hidden", mode !== "screen");
    $("draw").classList.toggle("screen-mode", mode === "screen");
    renderImage(st.img, step > 0 ? animal.steps[step - 1].img : null);
    if (chapterSay && step === ch.from) say(chapterSay, st.say); else say(st.say);
  }

  $("nextBtn").onclick = () => {
    pop();
    if (colorMode) { finishColor(); return; }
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
    const want = drawing ? "pause-fill" : "play-fill";
    const b = $("playBtn");
    if (b.dataset.ic !== want) { b.dataset.ic = want; b.innerHTML = icon(want); b.setAttribute("aria-label", drawing ? "Pausa pennan" : "Se pennan rita igen"); }
  }
  setInterval(() => { if ($("draw").classList.contains("active")) syncPlay(); }, 200);

  // Fokus (bara det nya svart) och rutnät som hjälp för storlek och placering
  const focus = () => localStorage.getItem("ritkul-focus") !== "av";
  const gridOn = () => localStorage.getItem("ritkul-grid") === "pa";
  function renderToggles() {
    $("focusBtn").classList.toggle("on", focus());
    $("gridBtn").classList.toggle("on", gridOn());
    $("sheet").classList.toggle("show-grid", gridOn());
  }
  $("focusBtn").onclick = () => { pop(); localStorage.setItem("ritkul-focus", focus() ? "av" : "pa"); renderToggles(); if (step >= 0) renderImage(animal.steps[step].img, step > 0 ? animal.steps[step - 1].img : null); };
  $("gridBtn").onclick = () => {
    pop(); localStorage.setItem("ritkul-grid", gridOn() ? "av" : "pa"); renderToggles();
    if (gridOn()) { $("tipHint").textContent = "Rita ett likadant rutnät, 3 gånger 3 rutor, lätt med blyerts på ditt papper. Då blir det lättare att få rätt storlek."; }
  };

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
  $("drawBack").onclick = () => { hush(); if (colorMode) finishColor(); else openPath(animal); };

  /* ================= Rita på skärmen ================= */
  let strokes = [], cur = null;
  const PEN_SIZES = [0.55, 1.2, 3];
  const PEN_COLORS = ["#2f2c2a", "#e0342f", "#f08a24", "#f5c400", "#2e9e4f", "#2f6fd6", "#8a5a2b", "#f06aa6"];
  const pen = {
    size: +(localStorage.getItem("ritkul-pen-size") || 1),
    color: localStorage.getItem("ritkul-pen-color") || PEN_COLORS[0],
    smooth: localStorage.getItem("ritkul-pen-smooth") !== "av",
    tool: "pen",  // pen | erase | fill
  };
  let colorMode = false, lastRated = null;
  let cleared = null;  // det som suddades bort med "Börja om", så Ångra kan ta tillbaka det
  function clearInk() { strokes = []; redrawInk(); saveInk(); }
  // Pågående skärmteckning sparas per motiv, så den finns kvar om sidan laddas om.
  const inkStore = () => { try { return JSON.parse(localStorage.getItem("ritkul-ink") || "{}"); } catch { return {}; } };
  function saveInk() {
    if (!animal) return;
    const all = inkStore();
    const r4 = v => +v.toFixed(4);
    if (strokes.length) all[animal.id] = strokes.map(t => t.f ? { f: 1, c: t.c, x: r4(t.x), y: r4(t.y) }
      : { w: t.w, c: t.c, e: t.e, p: t.p.map(([x, y]) => [r4(x), r4(y)]) });
    else delete all[animal.id];
    try { localStorage.setItem("ritkul-ink", JSON.stringify(all)); } catch {}
  }
  function loadInk() { strokes = (animal && inkStore()[animal.id]) || []; redrawInk(); }
  function strokeWidth() { return Math.max(2, size / 260) * PEN_SIZES[pen.size]; }
  // Rita ett streck med mjuka kurvor genom mittpunkterna. black=true används när teckningen ska bedömas.
  function drawStroke(s, c = actxInk, sz = size, black = false) {
    if (s.f) return;   // färgytor ritas i eget lager (applyFill)
    c.globalCompositeOperation = s.e && !black ? "destination-out" : "source-over";
    c.strokeStyle = s.e ? "#fff" : black ? "#000" : (s.c || PEN_COLORS[0]); c.lineWidth = Math.max(s.w * sz, black ? 2 : 0);
    c.lineCap = "round"; c.lineJoin = "round";
    const P = s.p.map(([x, y]) => [x * sz, y * sz]);
    c.beginPath(); c.moveTo(P[0][0], P[0][1]);
    if (P.length === 1) c.lineTo(P[0][0] + 0.1, P[0][1]);
    else if (P.length === 2) c.lineTo(P[1][0], P[1][1]);
    else {
      for (let i = 1; i < P.length - 1; i++) c.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2);
      c.lineTo(P[P.length - 1][0], P[P.length - 1][1]);
    }
    c.stroke();
    c.globalCompositeOperation = "source-over";
  }
  // Jämna ut darriga streck: glidande medelvärde (ändpunkterna ligger kvar) och sedan glesa ut punkterna.
  function smoothPts(p) {
    if (p.length < 4) return p;
    // jämnt avstånd mellan punkterna först, så utjämningen blir lika stark oavsett hur snabbt man ritar
    const rs = [p[0]]; let acc = 0;
    for (let i = 1; i < p.length; i++) {
      let [ax, ay] = rs[rs.length - 1]; const [bx, by] = p[i]; let dd = Math.hypot(bx - ax, by - ay);
      while (dd >= 0.005) { const t = 0.005 / dd; ax += (bx - ax) * t; ay += (by - ay) * t; rs.push([ax, ay]); dd = Math.hypot(bx - ax, by - ay); }
    }
    rs.push(p[p.length - 1]);
    if (rs.length < 4) return p;
    let q = rs;
    for (let k = 0; k < 3; k++) q = q.map((pt, i) => {
      if (i === 0 || i === q.length - 1) return pt;
      let sx = 0, sy = 0, n = 0;
      for (let j = Math.max(0, i - 2); j <= Math.min(q.length - 1, i + 2); j++) { sx += q[j][0]; sy += q[j][1]; n++; }
      return [sx / n, sy / n];
    });
    const out = [q[0]];
    for (let i = 1; i < q.length - 1; i++) { const l = out[out.length - 1]; if (Math.hypot(q[i][0] - l[0], q[i][1] - l[1]) > 0.004) out.push(q[i]); }
    out.push(q[q.length - 1]);
    return out;
  }
  // Två lager: färgytor under, streck över. Hinken fyller ytan mellan strecken man ritat,
  // och små glipor i strecken (upp till några pixlar) räknas som stängda.
  const lineCv = document.createElement("canvas"), fillCv = document.createElement("canvas"), lineBase = document.createElement("canvas");
  const lctx = lineCv.getContext("2d", { willReadFrequently: true }), fctx = fillCv.getContext("2d");
  function fitLayers() { [lineCv, fillCv, lineBase].forEach(c => { if (c.width !== ink.width) { c.width = ink.width; c.height = ink.height; } }); }
  function compose() {
    actxInk.clearRect(0, 0, ink.width, ink.height);
    actxInk.drawImage(fillCv, 0, 0); actxInk.drawImage(lineCv, 0, 0);
  }
  function maxFilter(src, w, r) {   // fyrkantig utvidgning, först rader sedan kolumner
    const tmp = new Uint8Array(w * w), out = new Uint8Array(w * w);
    for (let y = 0; y < w; y++) { let last = -1e9; for (let x = 0; x < w; x++) { if (src[y * w + x]) last = x; tmp[y * w + x] = x - last <= r ? 1 : 0; }
      last = 1e9; for (let x = w - 1; x >= 0; x--) { if (src[y * w + x]) last = x; if (last - x <= r) tmp[y * w + x] = 1; } }
    for (let x = 0; x < w; x++) { let last = -1e9; for (let y = 0; y < w; y++) { if (tmp[y * w + x]) last = y; out[y * w + x] = y - last <= r ? 1 : 0; }
      last = 1e9; for (let y = w - 1; y >= 0; y--) { if (tmp[y * w + x]) last = y; if (last - y <= r) out[y * w + x] = 1; } }
    return out;
  }
  function applyFill(f) {
    const W = lineCv.width; if (!W) return;
    const k = W > 800 ? 2 : 1, w = Math.ceil(W / k);
    const sm = document.createElement("canvas"); sm.width = sm.height = w;
    const sx = sm.getContext("2d", { willReadFrequently: true }); sx.drawImage(lineCv, 0, 0, w, w);
    const a = sx.getImageData(0, 0, w, w).data, wall = new Uint8Array(w * w);
    for (let i = 0; i < w * w; i++) wall[i] = a[i * 4 + 3] > 70 ? 1 : 0;
    const x0 = Math.min(w - 1, Math.max(0, Math.floor(f.x * w))), y0 = Math.min(w - 1, Math.max(0, Math.floor(f.y * w)));
    if (wall[y0 * w + x0]) return;   // tryckte på ett streck
    const G = Math.max(2, Math.round(w / 110));
    let block = maxFilter(wall, w, G);
    if (block[y0 * w + x0]) block = wall;   // tryckte precis intill ett streck
    const reg = new Uint8Array(w * w), st = [y0 * w + x0]; reg[y0 * w + x0] = 1;
    while (st.length) {
      const q = st.pop(), x = q % w;
      if (x > 0 && !reg[q - 1] && !block[q - 1]) { reg[q - 1] = 1; st.push(q - 1); }
      if (x < w - 1 && !reg[q + 1] && !block[q + 1]) { reg[q + 1] = 1; st.push(q + 1); }
      if (q >= w && !reg[q - w] && !block[q - w]) { reg[q - w] = 1; st.push(q - w); }
      if (q < w * w - w && !reg[q + w] && !block[q + w]) { reg[q + w] = 1; st.push(q + w); }
    }
    // Väx tillbaka ut till strecken (och lite in under dem), men inte genom dem
    let cur2 = reg;
    for (let it = 0; it < G + 2; it++) {
      const nx = cur2.slice();
      for (let q = 0; q < w * w; q++) if (cur2[q]) {
        const x = q % w;
        if (x > 0 && !wall[q - 1]) nx[q - 1] = 1; if (x < w - 1 && !wall[q + 1]) nx[q + 1] = 1;
        if (q >= w && !wall[q - w]) nx[q - w] = 1; if (q < w * w - w && !wall[q + w]) nx[q + w] = 1;
      }
      cur2 = nx;
    }
    const grown = maxFilter(cur2, w, 1);
    const img = sx.createImageData(w, w), d = img.data;
    const R = parseInt(f.c.slice(1, 3), 16), Gc = parseInt(f.c.slice(3, 5), 16), B = parseInt(f.c.slice(5, 7), 16);
    for (let q = 0; q < w * w; q++) if (grown[q]) { d[q * 4] = R; d[q * 4 + 1] = Gc; d[q * 4 + 2] = B; d[q * 4 + 3] = 255; }
    sx.clearRect(0, 0, w, w); sx.putImageData(img, 0, 0);
    // radera den gamla färgen i ytan och lägg den nya
    fctx.save(); fctx.globalCompositeOperation = "destination-out"; fctx.drawImage(sm, 0, 0, W, W); fctx.restore();
    fctx.drawImage(sm, 0, 0, W, W);
  }
  function redrawInk() {
    fitLayers();
    lctx.clearRect(0, 0, W_(), W_()); fctx.clearRect(0, 0, W_(), W_());
    strokes.forEach(s => { if (!s.f) drawStroke(s, lctx); });
    strokes.forEach(s => { if (s.f) applyFill(s); });
    compose();
  }
  const W_ = () => ink.width;
  function snapBase() { fitLayers(); const b = lineBase.getContext("2d"); b.clearRect(0, 0, W_(), W_()); b.drawImage(lineCv, 0, 0); }
  function drawLive() { lctx.clearRect(0, 0, W_(), W_()); lctx.drawImage(lineBase, 0, 0); if (cur) drawStroke(cur, lctx); compose(); }
  function renderPen() {
    document.querySelectorAll("#penBar [data-size]").forEach(b => b.classList.toggle("on", +b.dataset.size === pen.size));
    document.querySelectorAll("#penBar [data-color]").forEach(b => b.classList.toggle("on", b.dataset.color === pen.color));
    $("smoothBtn").classList.toggle("on", pen.smooth);
    $("eraseBtn").classList.toggle("on", pen.tool === "erase");
    $("fillBtn").classList.toggle("on", pen.tool === "fill");
    ink.classList.toggle("erasing", pen.tool === "erase");
    document.querySelectorAll("#penBar .dot").forEach(d => { d.style.background = pen.color; });
  }
  (function buildPen() {
    const bar = $("penBar");
    PEN_SIZES.forEach((m, i) => {
      const b = document.createElement("button"); b.className = "pen-size"; b.dataset.size = i;
      b.setAttribute("aria-label", ["Tunn penna", "Mellan penna", "Tjock penna"][i]);
      const d = document.createElement("span"); d.className = "dot"; d.style.width = d.style.height = (6 + i * 7) + "px"; b.appendChild(d);
      b.onclick = () => { pen.size = i; localStorage.setItem("ritkul-pen-size", i); renderPen(); };
      bar.insertBefore(b, $("penSep"));
    });
    PEN_COLORS.forEach(col => {
      const b = document.createElement("button"); b.className = "pen-color"; b.dataset.color = col; b.style.background = col;
      b.setAttribute("aria-label", "Färg");
      b.onclick = () => { if (pen.tool === "erase") pen.tool = "pen"; pen.color = col; localStorage.setItem("ritkul-pen-color", col); renderPen(); };
      bar.insertBefore(b, $("eraseBtn"));
    });
    $("eraseBtn").onclick = () => { pen.tool = pen.tool === "erase" ? "pen" : "erase"; renderPen(); };
    $("fillBtn").onclick = () => { pen.tool = pen.tool === "fill" ? "pen" : "fill"; renderPen(); };
    $("smoothBtn").onclick = () => { pen.smooth = !pen.smooth; localStorage.setItem("ritkul-pen-smooth", pen.smooth ? "pa" : "av"); renderPen(); };
    renderPen();
  })();
  const rel = (e) => { const r = ink.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  ink.addEventListener("pointerdown", (e) => {
    if (mode !== "screen" || step < 0) return;
    ink.setPointerCapture(e.pointerId);
    cleared = null;
    if (pen.tool === "fill") { const [x, y] = rel(e); const fe = { f: 1, c: pen.color, x, y }; strokes.push(fe); fitLayers(); applyFill(fe); compose(); saveInk(); return; }
    snapBase();
    cur = pen.tool === "erase" ? { w: Math.max(strokeWidth() * 4, size / 45) / size, e: 1, p: [rel(e)] } : { w: strokeWidth() / size, c: pen.color, p: [rel(e)] };
    strokes.push(cur);
    drawLive();
  });
  ink.addEventListener("pointermove", (e) => {
    if (!cur) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    evs.forEach(ev => cur.p.push(rel(ev)));
    drawLive();
  });
  const endStroke = () => { if (!cur) return; if (pen.smooth) { cur.p = smoothPts(cur.p); drawLive(); } cur = null; saveInk(); };
  ink.addEventListener("pointerup", endStroke);
  ink.addEventListener("pointercancel", endStroke);
  $("undoBtn").onclick = () => {
    pop();
    if (!strokes.length && cleared) { strokes = cleared; cleared = null; } else strokes.pop();
    redrawInk(); saveInk();
  };
  // Börja om: första trycket frågar, andra suddar allt. Ångra tar tillbaka det.
  let clearArm = 0;
  $("clearBtn").onclick = () => {
    if (!strokes.length) return;
    if (Date.now() - clearArm > 3000) { clearArm = Date.now(); $("clearBtn").classList.add("arm"); setTimeout(() => $("clearBtn").classList.remove("arm"), 3000); return; }
    clearArm = 0; $("clearBtn").classList.remove("arm"); pop();
    const keep = strokes; clearInk(); cleared = keep;
  };


  /* ================= Färglägg själv ================= */
  function colorRender(W) {
    const c = document.createElement("canvas"); c.width = c.height = W;
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, W, W); x.drawImage(ink, 0, 0, W, W);
    return c;
  }
  $("colorBtn").onclick = () => {
    pop(); hush();
    colorMode = true;
    $("doneSheet").classList.add("hidden");
    show("draw");
    $("draw").classList.add("color-mode", "screen-mode");
    size = 0; sizeSheet();
    actxArt.fillStyle = "#fff"; actxArt.fillRect(0, 0, size, size); actxGlow.clearRect(0, 0, size, size);
    if (window.RitkulStroke) RitkulStroke.stop();
    setTip("Färg", "Färglägg din teckning!", "Klar!");
    $("tipHint").textContent = "Välj en färg. Tryck med hinken för att fylla, eller måla med pennan.";
    $("tipDots").innerHTML = "";
    ["prevBtn", "playBtn"].forEach(id => $(id).classList.add("hidden"));
    $("undoBtn").classList.remove("hidden");
    ink.classList.add("on"); $("penBar").classList.remove("hidden");
    if (pen.color === PEN_COLORS[0]) pen.color = PEN_COLORS[1];
    pen.tool = "fill"; renderPen(); redrawInk();
  };
  function finishColor() {
    colorMode = false;
    $("draw").classList.remove("color-mode");
    ["prevBtn", "playBtn"].forEach(id => $(id).classList.remove("hidden"));
    pen.tool = "pen"; renderPen();
    openPath(animal);
    showDone();
    if (animal.colorful) {
      const c = document.createElement("canvas"); c.width = c.height = 1024;
      const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 1024, 1024); strokes.forEach(st => drawStroke(st, x, 1024, true));
      const cc = colorRender(1024), keep = lastRated && lastRated.lesson === animal.id ? lastRated.id : null;
      $("rateBtn").classList.add("hidden");
      cc.toBlob(b => rate(b, c, false, cc, keep).then(buildMine), "image/png");
      return;
    }
    colorRender(1200).toBlob(async (blob) => {
      $("doneImg").src = URL.createObjectURL(blob);
      $("doneTitle").textContent = "Vilket fint konstverk!";
      if (lastRated && lastRated.lesson === animal.id) {
        lastRated = { ...lastRated, blob }; await dbPut(lastRated); buildMine();
        $("rateBtn").classList.add("hidden");
        starRow(lastRated.stars, $("doneStars")); $("doneStars").classList.remove("hidden");
        $("doneText").textContent = "Den färglagda teckningen är sparad i Mina teckningar.";
      }
    }, "image/png");
  }

  /* ================= Mina teckningar, stjärnor och klistermärken ================= */
  // Teckningarna sparas i webbläsaren (IndexedDB), inget skickas någonstans.
  const dbp = new Promise((res, rej) => {
    if (!window.indexedDB) return rej();
    const r = indexedDB.open("ritkul", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("drawings", { keyPath: "id" });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  const tx = (mode2) => dbp.then(db => db.transaction("drawings", mode2).objectStore("drawings"));
  const dbAll = () => tx("readonly").then(st => new Promise(res => { const q = st.getAll(); q.onsuccess = () => res(q.result || []); })).catch(() => []);
  const dbPut = (d) => tx("readwrite").then(st => new Promise(res => { st.put(d).onsuccess = res; })).catch(() => {});
  const dbDel = (id) => tx("readwrite").then(st => new Promise(res => { st.delete(id).onsuccess = res; })).catch(() => {});

  const STICKERS = [
    ["heart-fill", "Hjärta"], ["sun-fill", "Sol"], ["flower-tulip-fill", "Tulpan"], ["cat-fill", "Katt"],
    ["rainbow-fill", "Regnbåge"], ["balloon-fill", "Ballong"], ["ice-cream-fill", "Glass"], ["dog-fill", "Hund"],
    ["butterfly-fill", "Fjäril"], ["music-notes-fill", "Musik"], ["snowflake-fill", "Snöflinga"], ["cake-fill", "Tårta"],
    ["rocket-fill", "Raket"], ["medal-fill", "Medalj"], ["crown-fill", "Krona"], ["trophy-fill", "Pokal"],
  ];
  const STARS_PER_STICKER = 3;
  // Bästa stjärnorna per motiv räknas, så att samma motiv inte kan ge stjärnor om och om igen
  function starTotal(list) {
    const best = {};
    list.forEach(d => { best[d.motif] = Math.max(best[d.motif] || 0, d.stars); });
    return Object.values(best).reduce((a, b) => a + b, 0);
  }

  // Gör ett svartvitt "streck-raster" av en bild: hittar mörka streck, beskär till dem och skalar till N×N.
  const N = 128;
  function inkGrid(img, photo) {
    const S = 320, w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
    const k = S / Math.max(w0, h0), w = Math.round(w0 * k), h = Math.round(h0 * k);
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, L = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) L[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
    const ink = new Uint8Array(w * h);
    if (photo) {
      // Foto: jämför varje punkt med sin omgivning, så att skuggor och ojämnt ljus inte räknas som streck
      const R = 10, I = new Float64Array((w + 1) * (h + 1));
      for (let y = 0; y < h; y++) for (let xx = 0, row = 0; xx < w; xx++) { row += L[y * w + xx]; I[(y + 1) * (w + 1) + xx + 1] = I[y * (w + 1) + xx + 1] + row; }
      const m = Math.round(Math.min(w, h) * 0.05);   // bortse från kanterna (bordskant, papperskant)
      const box = (y, xx, r) => {
        const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1), x0 = Math.max(0, xx - r), x1 = Math.min(w, xx + r + 1);
        return (I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0]) / ((y1 - y0) * (x1 - x0));
      };
      // Pappret: det ljusa. Allt utanför pappret (bordet) och strax intill det räknas aldrig som streck.
      const sorted = Float32Array.from(L).sort(), bright = sorted[Math.floor(sorted.length * 0.9)];
      for (let y = m; y < h - m; y++) for (let xx = m; xx < w - m; xx++) {
        if (box(y, xx, 14) < bright * 0.8) continue;
        ink[y * w + xx] = L[y * w + xx] < box(y, xx, R) - 22 ? 1 : 0;
      }
      // Ta bort streck som når ut mot bildens kant: papperskanter, bordskanter och skuggor
      const band = Math.round(Math.min(w, h) * 0.09), seen = new Uint8Array(w * h);
      for (let s0 = 0; s0 < w * h; s0++) {
        if (!ink[s0] || seen[s0]) continue;
        const comp = [s0]; seen[s0] = 1; let edge = false;
        for (let k = 0; k < comp.length; k++) {
          const p = comp[k], px = p % w, py = (p / w) | 0;
          if (px < band || py < band || px >= w - band || py >= h - band) edge = true;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const qx = px + dx, qy = py + dy, qq = qy * w + qx;
            if (qx >= 0 && qy >= 0 && qx < w && qy < h && ink[qq] && !seen[qq]) { seen[qq] = 1; comp.push(qq); }
          }
        }
        if (edge) comp.forEach(p => { ink[p] = 0; });
      }
    } else for (let i = 0; i < w * h; i++) ink[i] = L[i] < 110 ? 1 : 0;
    // Beskär till strecken (bortser från enstaka fläckar längst ut)
    const xs = [], ys = [];
    for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) if (ink[y * w + xx]) { xs.push(xx); ys.push(y); }
    if (xs.length < 30) return null;
    xs.sort((a, b) => a - b); ys.sort((a, b) => a - b);
    const q = (arr, p) => arr[Math.floor((arr.length - 1) * p)];
    const bx0 = q(xs, 0.01), bx1 = q(xs, 0.99), by0 = q(ys, 0.01), by1 = q(ys, 0.99);
    const side = Math.max(bx1 - bx0, by1 - by0, 1), cx = (bx0 + bx1) / 2, cy = (by0 + by1) / 2;
    const g = new Uint8Array(N * N);
    for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) if (ink[y * w + xx]) {
      const gx = Math.floor(((xx - cx) / side + 0.5) * (N - 1)), gy = Math.floor(((y - cy) / side + 0.5) * (N - 1));
      if (gx >= 0 && gy >= 0 && gx < N && gy < N) g[gy * N + gx] = 1;
    }
    g.frame = { w, h, cx, cy, side };
    return g;
  }
  function dilate(g, r) {
    const o = new Uint8Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (g[y * N + x])
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const yy = y + dy, xx = x + dx;
        if (yy >= 0 && xx >= 0 && yy < N && xx < N && dx * dx + dy * dy <= r * r) o[yy * N + xx] = 1;
      }
    return o;
  }
  // Hur lik är teckningen förlagan? Vi jämför formen (siluetten): allt som strecken ringar in fylls i,
  // och sedan mäts hur mycket barnets form och förlagans form täcker varandra. Klotter ger en fyrkantig
  // klump och får låg likhet, en riktig fisk med darriga streck får hög.
  function silhouette(g) {
    const d = dilate(g, 4), out = new Uint8Array(N * N), seen = new Uint8Array(N * N), q = [];   // tjocka streck tätar små glipor
    for (let i = 0; i < N; i++) [i, (N - 1) * N + i, i * N, i * N + N - 1].forEach(k => { if (!d[k] && !seen[k]) { seen[k] = 1; q.push(k); } });
    while (q.length) {
      const k = q.pop(), x = k % N, y = (k / N) | 0;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
        const xx = x + dx, yy = y + dy, kk = yy * N + xx;
        if (xx >= 0 && yy >= 0 && xx < N && yy < N && !seen[kk] && !d[kk]) { seen[kk] = 1; q.push(kk); }
      });
    }
    for (let i = 0; i < N * N; i++) out[i] = seen[i] ? 0 : 1;
    return out;
  }
  function similarity(mine, ref) {
    const a = silhouette(mine), b = silhouette(ref);
    let inter = 0, uni = 0;
    for (let i = 0; i < N * N; i++) { if (a[i] && b[i]) inter++; if (a[i] || b[i]) uni++; }
    return uni ? inter / uni : 0;
  }
  const starsFor = (f) => f >= 0.78 ? 3 : f >= 0.62 ? 2 : 1;   // alla som ritat klart får minst en stjärna
  const lineRef = (a) => { const st = a.steps.filter(x => x.ch !== "Skuggning" && x.ch !== "Färg"); return (st[st.length - 1] || a.steps[a.steps.length - 1]).img; };

  /* Färgpoäng: dela bilden i rutor och se om varje färgad ruta har samma färg som förlagan. */
  const COLOR_CLASSES = [[224, 52, 47], [240, 138, 36], [245, 196, 0], [46, 158, 79], [47, 111, 214], [138, 90, 43], [240, 106, 166]];
  function colorCells(img, f, NC = 20) {
    const c = document.createElement("canvas"); c.width = f.w; c.height = f.h;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.fillStyle = "#fff"; x.fillRect(0, 0, f.w, f.h); x.drawImage(img, 0, 0, f.w, f.h);
    const d = x.getImageData(0, 0, f.w, f.h).data;
    const votes = Array.from({ length: NC * NC }, () => new Array(COLOR_CLASSES.length + 1).fill(0));
    for (let y = 0; y < f.h; y++) for (let xx = 0; xx < f.w; xx++) {
      const gx = Math.floor(((xx - f.cx) / f.side + 0.5) * NC), gy = Math.floor(((y - f.cy) / f.side + 0.5) * NC);
      if (gx < 0 || gy < 0 || gx >= NC || gy >= NC) continue;
      const i = (y * f.w + xx) * 4, r = d[i], g = d[i + 1], b = d[i + 2];
      const v = votes[gy * NC + gx];
      if (Math.max(r, g, b) - Math.min(r, g, b) < 50) { v[COLOR_CLASSES.length]++; continue; }
      let best = 0, bd = 1e9;
      COLOR_CLASSES.forEach(([R, G, B], k) => { const dd = (r - R) ** 2 + (g - G) ** 2 + (b - B) ** 2; if (dd < bd) { bd = dd; best = k; } });
      v[best]++;
    }
    return votes.map(v => {
      const tot = v.reduce((a, b) => a + b, 0), col = tot - v[COLOR_CLASSES.length];
      if (!tot || col < tot * 0.3) return -1;
      let k = 0; for (let j = 1; j < COLOR_CLASSES.length; j++) if (v[j] > v[k]) k = j;
      return k;
    });
  }
  // Varje färg i förlagan väger lika mycket, så en liten del i fel färg (t.ex. stjärten) märks.
  function colorScore(mine, ref) {
    const want = {}, hit = {};
    ref.forEach((k, i) => { if (k < 0) return; want[k] = (want[k] || 0) + 1; if (mine[i] === k) hit[k] = (hit[k] || 0) + 1; });
    const ks = Object.keys(want).filter(k => want[k] >= 3);
    return ks.length ? ks.reduce((a, k) => a + (hit[k] || 0) / want[k], 0) / ks.length : 0;
  }
  const colorStars = (c) => c >= 0.7 ? 2 : c >= 0.35 ? 1 : 0;

  function starRow(n, el2, max = 3) {
    el2.innerHTML = Array.from({ length: max }, (_, i) => i + 1).map(i => `<span class="st ${i <= n ? "on" : ""}" style="animation-delay:${i * 0.25}s">${icon("star-fill")}</span>`).join("");
  }
  const MSG = { 3: "Wow, den är jättelik förlagan!", 2: "Snyggt! Den är lik förlagan.", 1: "Bra kämpat! Nästa gång blir den ännu likare." };

  async function rate(blob, imgEl, photo, colorEl, keepId) {
    const ref = await loaded(lineRef(animal));
    const before = starTotal(await dbAll());
    const mine = inkGrid(imgEl, photo), refG = ref && inkGrid(ref, false);
    const f = mine && refG ? similarity(mine, refG) : 0;
    let stars = starsFor(f), cs = null;
    // Färgglada motiv: upp till två extra stjärnor för rätt färger
    if (animal.colorful && mine && refG) {
      const fin = await loaded(finalImg(animal));
      if (fin) { cs = colorScore(colorCells(colorEl || imgEl, mine.frame), colorCells(fin, refG.frame)); stars += colorStars(cs); }
    }
    const max = animal.colorful ? 5 : 3;

    const d = { id: keepId || Date.now() + "-" + animal.id, max, color: cs == null ? undefined : Math.round(cs * 100), motif: animal.base || animal.id, lesson: animal.id, name: animal.name, date: Date.now(), stars, score: Math.round(f * 100), blob };
    await dbPut(d);
    if (!photo) lastRated = d;
    const after = starTotal(await dbAll());
    const lvl = Math.round(stars / max * 3) || 1;
    $("doneTitle").textContent = { 3: "Wow!", 2: "Snyggt!", 1: "Bra kämpat!" }[lvl];
    starRow(stars, $("doneStars"), max); $("doneStars").classList.remove("hidden");
    $("doneText").textContent = MSG[starsFor(f)] + (cs == null ? "" : cs >= 0.7 ? " Och färgerna blev rätt!" : cs >= 0.35 ? " Några färger blev rätt, testa att måla som förlagan." : " Måla med samma färger som förlagan för fler stjärnor.");
    $("doneImg").src = URL.createObjectURL(blob);
    const unlocked = Math.floor(after / STARS_PER_STICKER) > Math.floor(before / STARS_PER_STICKER) && Math.floor(after / STARS_PER_STICKER) <= STICKERS.length;
    if (unlocked) {
      const [ic, nm] = STICKERS[Math.floor(after / STARS_PER_STICKER) - 1];
      $("newSticker").innerHTML = `<span class="stk on pop">${icon(ic)}</span><b>Nytt klistermärke: ${nm}!</b>`;
      $("newSticker").classList.remove("hidden");
    } else $("newSticker").classList.add("hidden");
    confetti(); chime();
    $("photoBtn").firstChild.nextSibling && ($("photoBtn").childNodes[1].textContent = "Fota igen");
  }

  $("photoInput").onchange = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    const im = new Image();
    im.onload = () => {
      // Spara en mindre kopia av fotot
      const k = 1200 / Math.max(im.naturalWidth, im.naturalHeight), c = document.createElement("canvas");
      c.width = Math.round(im.naturalWidth * Math.min(1, k)); c.height = Math.round(im.naturalHeight * Math.min(1, k));
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      c.toBlob(b => rate(b, c, true, c), "image/jpeg", 0.85);
      URL.revokeObjectURL(im.src);
    };
    im.src = URL.createObjectURL(file);
  };
  $("rateBtn").onclick = () => {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 1024;
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 1024, 1024); strokes.forEach(st => drawStroke(st, x, 1024, true));
    // Stjärnorna räknas på linjerna (svart), men bilden som sparas är den med färg.
    const cc = colorRender(1024);
    cc.toBlob(b => rate(b, c, false, cc), "image/png");
    $("rateBtn").classList.add("hidden");
  };

  async function buildMine() {
    const list = (await dbAll()).sort((a, b) => b.date - a.date);
    $("mineSec").classList.toggle("hidden", !list.length);
    if (!list.length) return;
    const total = starTotal(list);
    $("starTotal").innerHTML = `${icon("star-fill")}${total}`;
    const g = $("gallery"); g.innerHTML = "";
    list.forEach(d => {
      const b = document.createElement("button");
      b.className = "pic";
      const url = URL.createObjectURL(d.blob);
      b.innerHTML = `<img src="${url}" alt="${d.name}"><span class="pic-row"><span>${d.name}</span><span class="mini">${"★".repeat(d.stars)}</span></span>`;
      b.onclick = () => openViewer(d, url);
      g.appendChild(b);
    });
    const have = Math.min(STICKERS.length, Math.floor(total / STARS_PER_STICKER));
    $("stickers").innerHTML = STICKERS.map(([ic, nm], i) => `<span class="stk ${i < have ? "on" : ""}" title="${i < have ? nm : "Låst"}">${icon(i < have ? ic : "star-fill")}</span>`).join("");
    const left = STARS_PER_STICKER - (total % STARS_PER_STICKER);
    $("stickerHint").textContent = have >= STICKERS.length ? "Du har alla!" : `${left} ${left === 1 ? "stjärna" : "stjärnor"} till nästa`;
  }
  function openViewer(d, url) {
    $("viewerImg").src = url;
    starRow(d.stars, $("viewerStars"), d.max || 3);
    $("viewerText").textContent = `${d.name} · ${new Date(d.date).toLocaleDateString("sv-SE")}`;
    $("viewerDel").onclick = async () => { await dbDel(d.id); $("viewer").classList.add("hidden"); buildMine(); };
    $("viewer").classList.remove("hidden");
  }
  $("viewerClose").onclick = () => $("viewer").classList.add("hidden");
  $("viewer").onclick = (e) => { if (e.target === $("viewer")) $("viewer").classList.add("hidden"); };

  /* ================= Klart ================= */
  function showDone() {
    $("doneImg").src = finalImg(animal);
    $("doneTitle").textContent = "Snyggt ritat!";
    $("doneStars").classList.add("hidden");
    $("newSticker").classList.add("hidden");
    const onScreen = mode === "screen" && strokes.length > 0;
    $("doneText").textContent = animal.colorful
      ? (onScreen ? "Färglägg den med samma färger som förlagan, så kan du få 5 stjärnor!" : "Färglägg din teckning som förlagan och fota den. Rätt färger ger upp till 5 stjärnor!")
      : onScreen ? "Tryck på Få stjärnor så ser vi hur lik den blev!" : `Fota din teckning så får du stjärnor efter hur lik den är!`;
    $("photoBtn").classList.toggle("hidden", onScreen);
    $("photoBtn").childNodes[1].textContent = "Fota din teckning";
    $("rateBtn").classList.toggle("hidden", !onScreen);
    $("colorBtn").classList.toggle("hidden", !onScreen);
    $("colorBtn").classList.toggle("go", !!animal.colorful); $("colorBtn").classList.toggle("soft", !animal.colorful);
    $("saveBtn").classList.toggle("hidden", !onScreen);
    $("doneSheet").classList.remove("hidden");
    confetti(); chime();
    say(PHRASES.done(animal));
  }
  $("redoBtn").onclick = () => { resetDone(animal); clearInk(); openPath(animal); };
  $("newBtn").onclick = () => { hush(); buildHome(); show("home"); };
  const _buildHome = buildHome;
  buildHome = function () { _buildHome(); buildMine(); };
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
