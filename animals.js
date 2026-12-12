// Motiven, kategorierna och allt som rösten säger. Själva stegen finns i lessons.js.
if (typeof module !== "undefined" && typeof IMAGE_LESSONS === "undefined") {
  // eslint-disable-next-line no-global-assign
  globalThis.IMAGE_LESSONS = require("./lessons.js").IMAGE_LESSONS;
}
const ANIMALS = IMAGE_LESSONS;

// Kapitel i den ordning de kommer, med ikon
const CHAPTERS = {
  "Översikt": { icon: "pencil-simple-fill", say: "Först ritar vi formen" },
  "Detaljer": { icon: "eye-fill", say: "Nu lägger vi till detaljer" },
  "Mönster": { icon: "dots-nine-bold", say: "Dags för mönster" },
  "Skuggning": { icon: "drop-half-fill", say: "Nu skuggar vi! Luta pennan och dra lätt fram och tillbaka" },
  "Färg": { icon: "palette-fill", say: "Nu färglägger vi" },
};
// Delar upp ett motivs steg i kapitel: [{ name, from, to }] (to = sista stegets index)
function chaptersOf(a) {
  const out = [];
  a.steps.forEach((st, i) => {
    const last = out[out.length - 1];
    if (last && last.name === st.ch) last.to = i; else out.push({ name: st.ch, from: i, to: i });
  });
  return out;
}

const PHRASES = {
  intro: (a) => `Så här blir ${a.def}! Ta fram papper och penna.`,
  chapterDone: () => "Snyggt! Kapitlet är klart.",
  done: (a) => `Bra jobbat! Vad fin ${a.def} blev!`,
  soundOn: () => "Ljudet är på!",
};
function allPhrases() {
  const out = new Set([PHRASES.chapterDone(), PHRASES.soundOn()]);
  Object.values(CHAPTERS).forEach(c => out.add(c.say));
  ANIMALS.forEach(a => {
    out.add(PHRASES.intro(a)); out.add(PHRASES.done(a));
    a.steps.forEach(st => out.add(st.say));
  });
  return [...out];
}

const CATEGORIES = [
  { id: "alla", name: "Alla", icon: "squares-four-fill" },
  { id: "husdjur", name: "Husdjur", icon: "paw-print-fill" },
  { id: "vatten", name: "I vattnet", icon: "fish-fill" },
  { id: "luft", name: "Flyger", icon: "bird-fill" },
  { id: "vilda", name: "Vilda djur", icon: "paw-print-fill" },
  { id: "jul", name: "Jul", icon: "tree-fill" },
];
const META = {
  fisk: ["vatten"], katt: ["husdjur"], hund: ["husdjur"], fagel: ["luft"], skoldpadda: ["vatten"],
  fjaril: ["luft"], elefant: ["vilda"], kanin: ["husdjur"], panda: ["vilda", 1], nyckelpiga: ["luft", 1],
  tomte: ["jul", 1], nisse: ["jul", 1], julgran: ["jul", 1], pepparkaksgubbe: ["jul", 1],
  snogubbe: ["jul", 1], uggla: ["luft", 1], snigel: ["vilda", 1], igelkott: ["vilda", 1],
  "katt-enkel": ["husdjur"], "hund-enkel": ["husdjur"], "kanin-enkel": ["husdjur"], "fagel-enkel": ["luft"],
  "fjaril-enkel": ["luft"], "skoldpadda-enkel": ["vatten"], papegoja: ["luft", 1],
};
ANIMALS.forEach(a => { const m = META[a.base || a.id] || ["vilda"]; a.category = m[0]; a.isNew = !a.base && !!m[1]; });

if (typeof module !== "undefined") module.exports = { ANIMALS, PHRASES, CHAPTERS, chaptersOf, allPhrases };
