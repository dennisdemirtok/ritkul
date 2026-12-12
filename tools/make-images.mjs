// Tar fram stegbilderna för alla bildlektioner med Gemini (nano banana).
// Kör:  GEMINI_API_KEY=... node tools/make-images.mjs [motiv-id ...]
// Nyckeln används bara här lokalt och sparas aldrig i repot. Befintliga bilder hoppas över.
//
// Så blir stegen exakt i linje med varandra:
//  1. Den färdiga teckningen (sista steget) genereras från text.
//  2. Den rena linjeteckningen (sista steget före Skuggning) görs genom att ta bort skuggningen ur den.
//  3. Varje tidigare linjesteg görs baklänges: steget efter, minus just det som det steget lägger till.
//  4. Skugg- och färgsteg görs från den färdiga teckningen med bara den skuggning/färg som hunnit läggas på.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { IMAGE_LESSONS, LESSON_STYLE } = require("../lessons.js");

const KEY = process.env.GEMINI_API_KEY;
if (!KEY) { console.error("Sätt GEMINI_API_KEY"); process.exit(1); }
const MODEL = process.env.GEMINI_MODEL || "gemini-3-pro-image-preview";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const only = process.argv.slice(2);
const lessons = IMAGE_LESSONS.filter(l => !l.fixed && !l.base && (!only.length || only.includes(l.id)));

async function gemini(prompt, imagePath) {
  const parts = [{ text: prompt }];
  if (imagePath) parts.push({ inline_data: { mime_type: "image/jpeg", data: fs.readFileSync(imagePath).toString("base64") } });
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
        method: "POST",
        headers: { "x-goog-api-key": KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "1:1" } },
        }),
      });
      const j = await r.json();
      const img = j.candidates?.[0]?.content?.parts?.find(p => p.inlineData || p.inline_data);
      if (img) return Buffer.from((img.inlineData || img.inline_data).data, "base64");
      throw new Error(JSON.stringify(j).slice(0, 300));
    } catch (e) {
      console.warn(`  försök ${attempt} misslyckades: ${e.message}`);
      await new Promise(res => setTimeout(res, 4000 * attempt));
    }
  }
  throw new Error("Gav upp");
}

// Sparar som jpg i 1024x1024 (sips finns på alla Mac-datorer)
function saveJpg(buf, file) {
  const tmp = file + ".raw";
  fs.writeFileSync(tmp, buf);
  try {
    execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "88", "-Z", "1024", tmp, "--out", file], { stdio: "ignore" });
    fs.unlinkSync(tmp);
  } catch { fs.renameSync(tmp, file); }
}

const KEEP = "Keep the exact same paper, framing, position, size and pencil style. Do not move, redraw or restyle anything that is kept.";

async function lesson(l) {
  const dir = path.join(root, "lessons", l.id);
  fs.mkdirSync(dir, { recursive: true });
  const n = l.steps.length;
  const file = i => path.join(dir, `${i + 1}.jpg`);
  const isTone = st => st.ch === "Skuggning" || st.ch === "Färg";
  const lineIdx = l.steps.map(isTone).lastIndexOf(false);
  const job = async (i, prompt, from) => {
    if (fs.existsSync(file(i))) return;
    console.log(`${l.id} ${i + 1}/${n}`);
    saveJpg(await gemini(prompt, from), file(i));
  };

  await job(n - 1, `${LESSON_STYLE}\nSubject: ${l.final}.`);
  await job(lineIdx, `Edit this pencil drawing: remove ALL shading, tone and colour so only the clean outline drawing remains, with every line, detail and pattern line still there. Pure white paper. ${KEEP}`, file(n - 1));

  // Linjestegen tas fram baklänges, en borttagning i taget, så att inget hoppar in och ut mellan stegen.
  for (let i = lineIdx - 1; i >= 0; i--) {
    const remove = l.steps[i + 1].add;
    await job(i, `Edit this pencil line drawing. Erase ONLY this part: ${remove}. Leave clean white paper where it was. Every other line stays exactly as it is, pixel for pixel. No shading. ${KEEP}`, file(i + 1));
  }
  const toneJobs = [];
  for (let i = lineIdx + 1; i < n - 1; i++) {
    const tones = l.steps.slice(lineIdx + 1, i + 1).map(s => s.add).join("; then ");
    const hasColour = l.steps.slice(lineIdx + 1, i + 1).some(s => s.ch === "Färg");
    toneJobs.push(job(i, `Edit this drawing to show an earlier stage of the drawing lesson. Keep the complete outline drawing. Keep only this much shading and colour: ${tones}. ${hasColour ? "" : "Remove all colour, everything is grey graphite. "}Anything beyond that stays unshaded white paper. ${KEEP}`, file(n - 1)));
  }
  await Promise.all(toneJobs);
}

const queue = [...lessons];
await Promise.all(Array.from({ length: 3 }, async () => {
  while (queue.length) {
    const l = queue.shift();
    try { await lesson(l); console.log(`✓ ${l.id}`); } catch (e) { console.error(`✗ ${l.id}: ${e.message}`); }
  }
}));
