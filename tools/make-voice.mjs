// Spelar in alla repliker i appen med ElevenLabs och sparar dem som mp3 i audio/.
// Kör:  ELEVENLABS_API_KEY=... node tools/make-voice.mjs [voice_id] [--check]
// Nya filer lyssnas av med ElevenLabs tal-till-text och spelas in igen om de inte blev svenska.
// --check gör samma sak med alla gamla filer (tal-till-text kan felgissa korta rader, så använd sparsamt).
// Nyckeln används bara här lokalt och sparas aldrig i repot.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { allPhrases } = require("../animals.js");

const KEY = process.env.ELEVENLABS_API_KEY;
if (!KEY) { console.error("Sätt ELEVENLABS_API_KEY"); process.exit(1); }
const API = "https://api.elevenlabs.io/v1";
const H = { "xi-api-key": KEY, "Content-Type": "application/json" };
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "audio");
fs.mkdirSync(outDir, { recursive: true });

async function pickVoice() {
  const arg = process.argv.slice(2).find(a => !a.startsWith("--"));
  if (arg) return arg;
  // Leta efter en glad, varm svensk röst i röstbiblioteket
  const r = await fetch(`${API}/shared-voices?page_size=100&language=sv&sort=usage_character_count_1y`, { headers: H });
  const { voices = [] } = await r.json();
  const score = (v) => {
    const t = `${v.name} ${v.description || ""} ${v.descriptive || ""} ${v.use_case || ""} ${v.accent || ""}`.toLowerCase();
    let s = 0;
    if (/cheer|happy|energ|upbeat|bright|friendly|warm|glad|pigg|lively|playful/.test(t)) s += 5;
    if (/child|kid|story|narrat|conversational|social/.test(t)) s += 2;
    if (/swed|svensk|stockholm/.test(t)) s += 3;
    if (/old|deep|news|serious|calm|meditat|whisper|asmr/.test(t)) s -= 4;
    if (v.age === "young" || v.age === "middle_aged") s += 1;
    return s + Math.log10((v.cloned_by_count || 0) + 1);
  };
  voices.sort((a, b) => score(b) - score(a));
  console.log("Bästa förslagen:");
  voices.slice(0, 6).forEach(v => console.log(` ${v.voice_id}  ${v.name}  (${v.gender}, ${v.age}) – ${(v.description || "").slice(0, 80)}`));
  const v = voices[0];
  if (!v) throw new Error("Hittade ingen svensk röst");
  // Lägg till rösten i kontot så att den kan användas
  await fetch(`${API}/voices/add/${v.public_owner_id}/${v.voice_id}`, {
    method: "POST", headers: H, body: JSON.stringify({ new_name: `Ritkul – ${v.name}` }),
  }).catch(() => {});
  return v.voice_id;
}

const voiceId = await pickVoice();
console.log("Använder röst:", voiceId);
const manifest = { voice: voiceId, files: {} };
const lines = allPhrases();
const CHECK = process.argv.includes("--check");

// svensk = true om det inspelade låter svenskt
async function isSwedish(file) {
  const fd = new FormData();
  fd.append("model_id", "scribe_v1");
  fd.append("file", new Blob([fs.readFileSync(file)], { type: "audio/mpeg" }), "a.mp3");
  const r = await fetch(`${API}/speech-to-text`, { method: "POST", headers: { "xi-api-key": KEY }, body: fd });
  if (!r.ok) { console.warn("kunde inte lyssna av", path.basename(file), r.status); return true; }
  const j = await r.json();
  return /^(sv|swe)/i.test(j.language_code || "");
}
async function record(text, dest, attempt) {
  // Första försöket: samma modell som förut. Vid omtag: modell som tvingas till svenska.
  const strict = attempt > 0;
  const res = await fetch(`${API}/text-to-speech/${voiceId}?output_format=mp3_44100_96`, {
    method: "POST", headers: H,
    body: JSON.stringify({
      text,
      model_id: strict ? "eleven_turbo_v2_5" : "eleven_multilingual_v2",
      ...(strict ? { language_code: "sv" } : {}),
      voice_settings: { stability: strict ? 0.45 : 0.35, similarity_boost: 0.8, style: 0.55, use_speaker_boost: true },
    }),
  });
  if (!res.ok) { console.error("Fel för:", text, res.status, await res.text()); process.exit(1); }
  fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
}

let n = 0, fixed = 0;
for (const text of lines) {
  const file = crypto.createHash("sha1").update(text).digest("hex").slice(0, 12) + ".mp3";
  manifest.files[text] = file;
  const dest = path.join(outDir, file);
  const isNew = !fs.existsSync(dest);
  if (isNew) { await record(text, dest, 0); n++; }
  if (isNew || CHECK) {
    for (let attempt = 1; attempt <= 3 && !(await isSwedish(dest)); attempt++) {
      console.log(`\nInte svenska, spelar in igen (${attempt}): ${text}`);
      await record(text, dest, attempt); fixed++;
    }
  }
  process.stdout.write(`\r${n} nya, ${fixed} omtagna`);
}
fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 1));
console.log(`\nKlart: ${lines.length} repliker, ${n} nyinspelade, ${fixed} omtagna.`);
