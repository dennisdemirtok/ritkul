// Ritkul – djurens ritsteg.
// Alla koordinater ligger i en 500 x 500-ruta.
//
// steps: ritas i ordning.
//   { say, d }                 vanlig blyertslinje
//   { say, d, thin: true }     tunn detaljlinje (fjäll, ådror, morrhår)
//   { say, dots: [d, ...] }    ifyllda prickar (pupiller, nos)
//   { say, shade: [...] }      skuggning: { d, from:[x,y], to:[x,y] } – mörkast vid "from"
// fills: ytor som kan färgläggas på skärmen efteråt (första längst bak).

function circle(cx, cy, r) {
  return `M${cx - r},${cy} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0`;
}
// Spegla en bana runt mittlinjen x = 250 (bara absoluta M/L/C/Q-kommandon).
function mirror(d) {
  return d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${500 - +x},${y}`);
}
function eye(cx, cy, r) {
  return { ring: circle(cx, cy, r), pupil: circle(cx, cy, r * 0.55) };
}
// Fjäll i rader inom en ellips
function scales(cx, cy, rx, ry, size) {
  let d = "";
  for (let row = 0, y = cy - ry; y <= cy + ry; y += size * 0.9, row++) {
    for (let x = cx - rx + (row % 2) * size / 2; x <= cx + rx; x += size) {
      const nx = (x - cx) / rx, ny = (y - cy) / ry;
      if (nx * nx + ny * ny > 0.8) continue;
      d += `M${x.toFixed(1)},${(y - size / 2).toFixed(1)} Q${(x + size * 0.55).toFixed(1)},${y.toFixed(1)} ${x.toFixed(1)},${(y + size / 2).toFixed(1)} `;
    }
  }
  return d.trim();
}

/* ------------------------------------------------------------------ FISK */
const FISH_TOP = "M95,245 C110,200 170,165 240,160 C300,156 345,185 365,225";
const FISH_BELLY = "M95,255 C115,300 175,335 245,335 C300,335 340,305 365,280";
const FISH_BODY = FISH_TOP + " L365,280 C340,305 300,335 245,335 C175,335 115,300 95,255 Z";
const FISH_TAIL = "M365,225 C388,212 415,182 445,150 C440,200 430,230 438,255 C430,282 440,318 452,362 C420,332 390,300 365,280";
const FISH_DORSAL = "M212,163 C228,122 268,100 322,108 C315,138 328,162 342,190";
const FISH_PEC = "M198,262 C222,246 258,250 272,270 C252,288 220,292 198,262";
const FISH_PELVIC = "M212,332 C222,360 248,374 270,366 C262,352 258,342 256,335";
const FISH_ANAL = "M302,322 C312,346 336,358 354,350 C346,334 348,312 356,293";
const fishEye = eye(140, 230, 13);

/* ------------------------------------------------------------------ KATT */
const CAT_HEAD = "M175,120 C190,95 220,88 250,88 C280,88 310,95 325,120 C345,150 345,195 320,220 C300,240 275,248 250,248 C225,248 200,240 180,220 C155,195 155,150 175,120";
const CAT_EAR_L = "M182,122 C172,95 168,70 172,44 C195,57 215,74 228,92";
const CAT_BODY_L = "M196,236 C166,268 150,328 155,388 C158,420 172,438 196,446";
const CAT_BODY = "M196,236 C166,268 150,328 155,388 C158,420 172,438 196,446 L304,446 C328,438 342,420 345,388 C350,328 334,268 304,236 Z";
const CAT_TAIL = "M338,438 C398,446 440,412 432,352 C428,322 404,310 394,324 C408,342 410,382 382,402 C366,412 350,414 340,410";
const CAT_EYE_L = "M200,160 C210,147 228,147 238,160 C228,172 210,172 200,160";
const CAT_PUPIL_L = "M219,150 C224,156 224,164 219,170 C214,164 214,156 219,150 Z";
const CAT_NOSE = "M240,187 L260,187 C258,195 254,200 250,202 C246,200 242,195 240,187 Z";
const CAT_INNER_EAR = "M186,110 C181,92 180,76 182,62 C196,72 206,82 214,94";
const CAT_WHISKERS = "M215,205 C190,198 165,198 138,203 M215,212 C190,212 168,216 143,225";

/* ------------------------------------------------------------------ HUND */
const DOG_HEAD_L = "M250,95 C200,95 165,125 160,170 C155,210 170,245 195,262";
const DOG_HEAD = "M250,95 C200,95 165,125 160,170 C155,210 170,245 195,262 L305,262 C330,245 345,210 340,170 C335,125 300,95 250,95 Z";
const DOG_EAR_L = "M186,112 C150,100 114,130 109,180 C104,226 120,262 140,268 C160,272 170,250 172,226";
const DOG_MUZZLE = "M215,212 C198,234 198,266 220,282 C236,294 264,294 280,282 C302,266 302,234 285,212";
const DOG_NOSE = "M232,222 C232,211 268,211 268,222 C268,234 256,242 250,242 C244,242 232,234 232,222 Z";
const DOG_CHEST = "M195,262 C180,300 170,350 168,405 L332,405 C330,350 320,300 305,262 Z";
const dogEyeL = eye(210, 180, 11), dogEyeR = eye(290, 180, 11);

/* ------------------------------------------------------------------ FÅGEL */
const BIRD_HEAD = "M124,200 C118,158 148,128 184,130 C214,132 234,152 242,180 C282,194 332,224 378,262";
const BIRD_BELLY = "M126,206 C132,262 178,302 236,306 C288,309 332,296 362,283";
const BIRD_TAIL = "M376,258 L460,290 C463,299 459,308 450,311 L360,284";
const BIRD_WING = "M214,198 C260,192 320,220 366,262 C330,277 282,274 246,256 C220,242 207,220 214,198";
const BIRD_BEAK = "M124,182 L86,195 L126,206";
const BIRD_BODY = BIRD_HEAD + " L360,284 C332,296 288,309 236,306 C178,302 132,262 126,206 Z";
const birdEye = eye(162, 175, 8);

/* ------------------------------------------------------------------ SKÖLDPADDA */
const TURTLE_SHELL = "M120,290 C130,200 200,160 270,160 C340,160 395,205 405,290 Z";
const TURTLE_RIM = "M112,290 L414,290 L406,308 C330,318 190,318 120,308 Z";
const TURTLE_HEAD = "M402,268 C418,240 448,228 470,240 C489,252 489,276 470,286 C455,293 430,292 410,296";
const TURTLE_LEG_F = "M358,310 C362,332 367,350 370,364 L402,364 C399,346 393,326 388,312";
const TURTLE_LEG_B = "M150,310 C146,332 141,350 137,364 L168,364 C170,346 174,326 178,312";

/* ------------------------------------------------------------------ FJÄRIL */
const BF_UP_L = "M244,200 C210,150 150,100 85,105 C60,108 55,130 70,160 C90,195 120,230 160,245 C195,255 225,250 244,240";
const BF_LOW_L = "M244,248 C215,256 170,270 150,305 C135,335 150,370 180,372 C210,374 235,330 247,282";
const BF_VEIN_UP_L = "M244,210 C200,170 150,135 96,124 M244,222 C200,200 150,190 108,196 M244,232 C210,232 175,236 146,242";
const BF_VEIN_LOW_L = "M244,258 C215,280 190,310 176,350 M246,268 C230,300 216,330 206,362";
const BF_BODY = "M250,165 C259,165 261,215 261,260 C261,310 257,360 250,375 C243,360 239,310 239,260 C239,215 241,165 250,165 Z";

/* ------------------------------------------------------------------ ELEFANT */
const EL_BACK = "M200,175 C250,150 340,150 390,178 C425,198 438,240 432,280 C430,300 422,315 412,325";
const EL_HEAD = "M200,175 C170,150 115,150 92,185 C75,212 78,250 92,272";
const EL_TRUNK = "M92,272 C88,320 80,365 70,400 C66,414 80,424 92,414 C100,385 112,345 128,305 C140,318 160,320 175,312";
const EL_EAR = "M160,185 C195,160 245,170 250,215 C256,260 240,300 212,318 C190,326 170,310 165,288";
const EL_BODY = EL_BACK + " L412,325 C330,335 250,335 200,322 L175,312 L128,305 L92,272 C78,250 75,212 92,185 C115,150 170,150 200,175 Z";
const EL_LEG1 = "M200,320 L198,414 C200,425 236,425 238,414 L240,326";
const EL_LEG2 = "M256,328 L258,410 C260,420 290,420 292,410 L292,330";
const EL_LEG3 = "M330,328 L330,414 C332,425 368,425 370,414 L375,322";
const EL_LEG4 = "M386,322 L388,404 C390,414 418,414 420,404 L426,300";
const EL_TUSK = "M140,308 C136,328 120,340 100,344 C114,334 124,322 128,306";

/* ------------------------------------------------------------------ KANIN */
const RB_BODY = "M252,236 C300,225 370,250 395,300 C415,345 405,405 360,425 C330,438 260,440 230,430 C195,418 180,380 182,340 C183,310 190,290 200,275";
const RB_HEAD = "M235,262 C215,275 175,275 155,258 C135,240 132,205 145,182 C160,158 195,150 220,160 C245,170 258,195 255,225";
const RB_EAR_F = "M188,160 C175,118 178,70 198,48 C220,70 222,118 210,158";
const RB_EAR_B = "M215,160 C222,115 242,75 266,64 C276,90 256,135 232,168";
const RB_PAW = "M215,335 C210,370 210,410 218,432 C228,440 248,440 252,432 C248,400 248,370 252,345";
const RB_TAIL = "M398,338 C420,328 434,354 420,372 C412,382 400,374 400,366";
const rbEye = eye(200, 205, 9);

const ANIMALS = [
  {
    id: "fisk", name: "Fisk", def: "fisken",
    steps: [
      { say: "Rita fiskens rygg, från munnen och bakåt", d: FISH_TOP },
      { say: "Nu magen", d: FISH_BELLY },
      { say: "En stor stjärt", d: FISH_TAIL },
      { say: "Munnen", d: "M95,245 C87,248 86,254 95,255 M96,250 L114,251" },
      { say: "Ett runt öga", d: fishEye.ring },
      { say: "Fyll i pupillen", dots: [fishEye.pupil] },
      { say: "Gälen, en böjd linje", d: "M175,178 C200,214 202,286 178,324" },
      { say: "Ryggfenan", d: FISH_DORSAL },
      { say: "Små streck i ryggfenan", d: "M236,158 L246,124 M259,156 L270,112 M282,157 L296,108 M306,164 L318,120", thin: true },
      { say: "Sidofenan", d: FISH_PEC },
      { say: "Fenor under magen", d: FISH_PELVIC + " " + FISH_ANAL },
      { say: "Streck i stjärten", d: "M374,238 L438,165 M376,250 L434,215 M376,265 L434,292 M372,276 L444,346", thin: true },
      { say: "Fjäll, små bågar", d: scales(270, 248, 78, 62, 22), thin: true },
      { say: "Skugga under magen och i stjärten", shade: [
        { d: FISH_BODY, from: [245, 340], to: [245, 270] },
        { d: FISH_TAIL + " Z", from: [450, 255], to: [380, 255] },
        { d: FISH_DORSAL + " Z", from: [300, 108], to: [260, 165] },
      ] },
      { say: "Och några bubblor!", d: circle(62, 175, 10) + " " + circle(42, 132, 7) + " " + circle(64, 96, 5) },
    ],
    fills: [FISH_DORSAL + " Z", FISH_TAIL + " Z", FISH_BODY, FISH_PEC + " Z", FISH_PELVIC + " Z", FISH_ANAL + " Z"],
  },
  {
    id: "katt", name: "Katt", def: "katten",
    steps: [
      { say: "Rita kattens huvud", d: CAT_HEAD },
      { say: "Två spetsiga öron", d: CAT_EAR_L + " " + mirror(CAT_EAR_L) },
      { say: "Insidan av öronen", d: CAT_INNER_EAR + " " + mirror(CAT_INNER_EAR), thin: true },
      { say: "Mandelformade ögon", d: CAT_EYE_L + " " + mirror(CAT_EYE_L) },
      { say: "Smala pupiller", dots: [CAT_PUPIL_L, mirror(CAT_PUPIL_L)] },
      { say: "En liten nos", dots: [CAT_NOSE] },
      { say: "Munnen", d: "M250,202 L250,212 C245,220 235,222 228,216 M250,212 C255,220 265,222 272,216" },
      { say: "Ränder i pannan", d: "M236,99 L239,118 M250,95 L250,116 M264,99 L261,118", thin: true },
      { say: "Kroppen", d: CAT_BODY_L + " " + mirror(CAT_BODY_L) },
      { say: "Framben", d: "M216,300 C212,350 210,400 212,440 M284,300 C288,350 290,400 288,440" },
      { say: "Tassar", d: "M192,446 C192,428 232,428 232,446 L192,446 M268,446 C268,428 308,428 308,446 L268,446 M205,446 L205,439 M219,446 L219,439 M281,446 L281,439 M295,446 L295,439" },
      { say: "En lång svans", d: CAT_TAIL },
      { say: "Morrhår", d: CAT_WHISKERS + " " + mirror(CAT_WHISKERS), thin: true },
      { say: "Skugga under huvudet och i svansen", shade: [
        { d: CAT_BODY, from: [250, 250], to: [250, 330] },
        { d: CAT_TAIL + " Z", from: [400, 412], to: [412, 330] },
        { d: CAT_EAR_L + " Z", from: [172, 50], to: [200, 110] },
        { d: mirror(CAT_EAR_L) + " Z", from: [328, 50], to: [300, 110] },
      ] },
    ],
    fills: [CAT_TAIL + " Z", CAT_BODY, CAT_EAR_L + " Z", mirror(CAT_EAR_L) + " Z", CAT_HEAD + " Z", CAT_EYE_L + " Z", mirror(CAT_EYE_L) + " Z"],
  },
  {
    id: "hund", name: "Hund", def: "hunden",
    steps: [
      { say: "Rita hundens huvud", d: DOG_HEAD_L + " " + mirror(DOG_HEAD_L) },
      { say: "Långa hängöron", d: DOG_EAR_L + " " + mirror(DOG_EAR_L) },
      { say: "Nosen", d: DOG_MUZZLE },
      { say: "En blank nostipp", dots: [DOG_NOSE] },
      { say: "Munnen", d: "M250,242 L250,258 M250,258 C242,268 228,268 222,260 M250,258 C258,268 272,268 278,260" },
      { say: "En liten tunga", d: "M241,266 C241,286 259,286 259,266" },
      { say: "Två ögon", d: dogEyeL.ring + " " + dogEyeR.ring },
      { say: "Pupiller", dots: [dogEyeL.pupil, dogEyeR.pupil] },
      { say: "Ögonbryn", d: "M196,160 C206,152 220,152 228,158 M272,158 C280,152 294,152 304,160", thin: true },
      { say: "Halsen och bröstet", d: "M195,262 C180,300 170,350 168,405 M305,262 C320,300 330,350 332,405" },
      { say: "Ett halsband", d: "M184,300 C224,324 276,324 316,300 M182,314 C224,338 276,338 318,314 " + circle(250, 344, 10) },
      { say: "Lite päls på bröstet", d: "M228,368 L234,384 M250,366 L250,386 M272,368 L266,384 M212,392 L218,404 M288,392 L282,404", thin: true },
      { say: "Skugga i öronen och under hakan", shade: [
        { d: DOG_EAR_L + " Z", from: [140, 268], to: [150, 130] },
        { d: mirror(DOG_EAR_L) + " Z", from: [360, 268], to: [350, 130] },
        { d: DOG_CHEST, from: [250, 290], to: [250, 380] },
      ] },
    ],
    fills: [DOG_CHEST, DOG_HEAD, DOG_EAR_L + " Z", mirror(DOG_EAR_L) + " Z", DOG_MUZZLE + " Z",
      "M184,300 C224,324 276,324 316,300 L318,314 C276,338 224,338 182,314 Z", "M241,266 C241,286 259,286 259,266 Z"],
  },
  {
    id: "fagel", name: "Fågel", def: "fågeln",
    steps: [
      { say: "Rita huvudet och ryggen", d: BIRD_HEAD },
      { say: "En rund mage", d: BIRD_BELLY },
      { say: "En spetsig näbb", d: BIRD_BEAK + " M95,193 L124,194" },
      { say: "Ett öga", d: birdEye.ring },
      { say: "Pupillen", dots: [birdEye.pupil] },
      { say: "Stjärten", d: BIRD_TAIL },
      { say: "Vingen", d: BIRD_WING },
      { say: "Fjädrar i vingen", d: "M236,214 C266,222 300,240 330,258 M250,232 C280,240 310,252 340,266 M300,265 L336,280 M318,268 L350,283", thin: true },
      { say: "Kinden", d: "M140,202 C160,212 185,210 200,196", thin: true },
      { say: "Två ben", d: "M222,306 L214,346 M252,307 L254,346 M200,348 L228,346 M240,348 L268,346" },
      { say: "En gren att sitta på", d: "M70,352 C180,340 320,346 455,358 M70,364 C180,352 320,358 455,370 M70,352 C64,356 64,362 70,364 M455,358 C461,362 461,368 455,370" },
      { say: "Skugga under magen", shade: [
        { d: BIRD_BODY, from: [240, 308], to: [240, 240] },
        { d: BIRD_WING + " Z", from: [330, 272], to: [240, 210] },
      ] },
    ],
    fills: [BIRD_TAIL + " Z", BIRD_BEAK + " Z", BIRD_BODY,
      "M126,206 C132,262 178,302 236,306 C288,309 332,296 362,283 C300,290 230,280 200,250 C170,225 150,215 126,206 Z",
      BIRD_WING + " Z", "M70,352 C180,340 320,346 455,358 L455,370 C320,358 180,352 70,364 Z"],
  },
  {
    id: "skoldpadda", name: "Sköldpadda", def: "sköldpaddan",
    steps: [
      { say: "Rita ett högt, runt skal", d: TURTLE_SHELL },
      { say: "Kanten på skalet", d: TURTLE_RIM },
      { say: "Rutor på skalet", d: "M205,195 C235,185 290,185 318,195 M175,290 C170,250 185,215 205,195 M345,290 C350,250 338,215 318,195 M218,290 C218,256 228,232 242,222 L284,222 C298,232 308,256 308,290 M242,222 L234,186 M284,222 L292,187" },
      { say: "Små streck på kanten", d: "M150,292 L148,312 M190,292 L190,316 M230,292 L230,318 M270,292 L270,318 M310,292 L310,317 M350,292 L352,314 M388,292 L392,310", thin: true },
      { say: "Huvudet", d: TURTLE_HEAD },
      { say: "Ett öga", dots: [circle(452, 256, 6)] },
      { say: "Munnen", d: "M462,278 C470,277 476,273 482,266", thin: true },
      { say: "Ett framben", d: TURTLE_LEG_F + " M376,364 L376,357 M388,364 L388,357" },
      { say: "Ett bakben", d: TURTLE_LEG_B + " M146,364 L146,357 M158,364 L158,357" },
      { say: "En liten svans", d: "M116,296 L84,312 L120,306" },
      { say: "Skugga på skalet och benen", shade: [
        { d: TURTLE_SHELL, from: [260, 292], to: [260, 200] },
        { d: TURTLE_LEG_F + " Z", from: [372, 312], to: [385, 360] },
        { d: TURTLE_LEG_B + " Z", from: [164, 312], to: [152, 360] },
      ] },
    ],
    fills: ["M116,296 L84,312 L120,306 Z", TURTLE_LEG_B + " Z", TURTLE_LEG_F + " Z", TURTLE_HEAD + " Z", TURTLE_SHELL,
      "M218,290 C218,256 228,232 242,222 L284,222 C298,232 308,256 308,290 Z", TURTLE_RIM],
  },
  {
    id: "fjaril", name: "Fjäril", def: "fjärilen",
    steps: [
      { say: "Rita en smal kropp", d: BF_BODY },
      { say: "Ett litet huvud", d: circle(250, 150, 16) },
      { say: "Två antenner", d: "M244,136 C232,102 214,78 196,66 M256,136 C268,102 286,78 304,66 " + circle(194, 64, 4) + " " + circle(306, 64, 4) },
      { say: "Den stora vingen", d: BF_UP_L },
      { say: "Stora vingen på andra sidan", d: mirror(BF_UP_L) },
      { say: "Den lilla vingen", d: BF_LOW_L },
      { say: "Lilla vingen på andra sidan", d: mirror(BF_LOW_L) },
      { say: "Ådror i vingarna", d: [BF_VEIN_UP_L, mirror(BF_VEIN_UP_L), BF_VEIN_LOW_L, mirror(BF_VEIN_LOW_L)].join(" "), thin: true },
      { say: "Prickar längs kanten", d: [circle(88, 128, 7), circle(76, 156, 6), circle(102, 112, 5), circle(162, 356, 6), circle(152, 330, 5),
          circle(412, 128, 7), circle(424, 156, 6), circle(398, 112, 5), circle(338, 356, 6), circle(348, 330, 5)].join(" ") },
      { say: "Skugga närmast kroppen", shade: [
        { d: BF_UP_L + " Z", from: [244, 225], to: [140, 170] },
        { d: mirror(BF_UP_L) + " Z", from: [256, 225], to: [360, 170] },
        { d: BF_LOW_L + " Z", from: [244, 260], to: [175, 340] },
        { d: mirror(BF_LOW_L) + " Z", from: [256, 260], to: [325, 340] },
        { d: BF_BODY, from: [250, 165], to: [250, 375] },
      ] },
    ],
    fills: [BF_UP_L + " Z", mirror(BF_UP_L) + " Z", BF_LOW_L + " Z", mirror(BF_LOW_L) + " Z", BF_BODY, circle(250, 150, 16)],
  },
  {
    id: "elefant", name: "Elefant", def: "elefanten",
    steps: [
      { say: "Rita elefantens rygg", d: EL_BACK },
      { say: "Huvudet", d: EL_HEAD },
      { say: "En lång snabel", d: EL_TRUNK },
      { say: "Rynkor på snabeln", d: "M86,322 L100,325 M81,346 L94,349 M76,370 L88,373", thin: true },
      { say: "Ett stort öra", d: EL_EAR },
      { say: "Ett litet öga", dots: [circle(122, 212, 6)] },
      { say: "En bete", d: EL_TUSK },
      { say: "Främre benen", d: EL_LEG1 + " " + EL_LEG2 },
      { say: "Bakre benen", d: EL_LEG3 + " " + EL_LEG4 },
      { say: "Magen", d: "M240,326 C270,332 310,332 330,328" },
      { say: "En svans med tofs", d: "M430,262 C446,286 449,312 442,336 M436,334 L440,350 M442,336 L450,348" },
      { say: "Tånaglar", d: "M206,420 C208,414 214,414 216,420 M222,420 C224,414 230,414 232,420 M338,420 C340,414 346,414 348,420 M354,420 C356,414 362,414 364,420", thin: true },
      { say: "Skugga i örat och under magen", shade: [
        { d: EL_EAR + " Z", from: [212, 318], to: [200, 190] },
        { d: EL_BODY, from: [300, 335], to: [300, 260] },
        { d: EL_LEG2 + " Z", from: [275, 330], to: [275, 410] },
        { d: EL_LEG4 + " Z", from: [405, 320], to: [405, 400] },
      ] },
    ],
    fills: [EL_LEG2 + " Z", EL_LEG4 + " Z", EL_BODY, EL_LEG1 + " Z", EL_LEG3 + " Z", EL_TRUNK + " Z", EL_EAR + " Z", EL_TUSK + " Z"],
  },
  {
    id: "kanin", name: "Kanin", def: "kaninen",
    steps: [
      { say: "Rita en rund kropp", d: RB_BODY },
      { say: "Huvudet", d: RB_HEAD },
      { say: "Ett långt öra", d: RB_EAR_F },
      { say: "Ett öra till, bakom", d: RB_EAR_B },
      { say: "Insidan av örat", d: "M194,150 C188,118 189,85 198,66", thin: true },
      { say: "Ett öga", d: rbEye.ring },
      { say: "Pupillen", dots: [rbEye.pupil] },
      { say: "Nos och mun", d: "M140,222 C146,218 152,219 154,225 M153,226 C153,234 149,238 143,238 M153,226 C155,234 161,238 167,236" },
      { say: "Morrhår", d: "M160,228 C134,216 116,214 100,216 M160,234 C134,232 116,236 102,244", thin: true },
      { say: "En framtass", d: RB_PAW },
      { say: "En stor baktass", d: "M270,432 C305,446 365,446 388,428" },
      { say: "En fluffig svans", d: RB_TAIL },
      { say: "Lite päls", d: "M300,248 L306,258 M332,256 L336,268 M360,272 L362,284 M290,400 L298,410 M330,396 L336,408", thin: true },
      { say: "Skugga under magen", shade: [
        { d: RB_BODY + " Z", from: [300, 436], to: [300, 340] },
        { d: RB_EAR_B + " Z", from: [232, 165], to: [262, 75] },
      ] },
    ],
    fills: [RB_EAR_B + " Z", RB_BODY + " Z", RB_TAIL + " Z", RB_EAR_F + " Z", RB_HEAD + " Z", RB_PAW + " Z"],
  },
];

/* ==================================================================
   AVANCERADE DJUR – realistisk blyerts med päls, mörka partier och skuggor
   Extra stegtyper:
     { tone: [d, ...] }    mörk, kornig grafityta (t.ex. pandans öron)
     { glints: [d, ...] }  vita glansprickar ovanpå allt
     { d, fur: true }      många korta pälsstreck
   ================================================================== */

// Enkel slumpgenerator med frö, så att bilden blir likadan varje gång
function seeded(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}
// Pälsstreck längs kanten av en ellips (ut från mitten)
function furEdge(cx, cy, rx, ry, count, len, a0, a1, seed) {
  const r = seeded(seed); let d = "";
  for (let i = 0; i < count; i++) {
    const a = a0 + (a1 - a0) * (i + r() * 0.6) / count;
    const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
    const l = len * (0.6 + r() * 0.7), tilt = (r() - 0.5) * 0.5;
    const ox = Math.cos(a + tilt), oy = Math.sin(a + tilt);
    const x0 = x - ox * l * 0.55, y0 = y - oy * l * 0.55, x1 = x + ox * l * 0.45, y1 = y + oy * l * 0.45;
    const bend = (r() - 0.5) * 4;
    d += `M${x0.toFixed(1)},${y0.toFixed(1)} Q${((x0 + x1) / 2 + bend).toFixed(1)},${((y0 + y1) / 2 - bend).toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)} `;
  }
  return d.trim();
}
// Korta pälsstreck utspridda inom en ellips, riktade ut från en punkt
function furField(cx, cy, rx, ry, count, len, fx, fy, seed) {
  const r = seeded(seed); let d = "";
  for (let i = 0; i < count; i++) {
    const t = r() * Math.PI * 2, k = Math.sqrt(r());
    const x = cx + Math.cos(t) * rx * k, y = cy + Math.sin(t) * ry * k;
    let dx = x - fx, dy = y - fy; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
    const l = len * (0.5 + r() * 0.8);
    d += `M${x.toFixed(1)},${y.toFixed(1)} l${(dx * l).toFixed(1)},${(dy * l).toFixed(1)} `;
  }
  return d.trim();
}

/* ------------------------------------------------------------------ PANDA */
const PD_HEAD = "M110,250 C110,160 175,118 250,118 C325,118 390,160 390,250 C390,335 330,392 250,392 C170,392 110,335 110,250";
const PD_EAR_L = "M118,175 C92,150 92,100 128,86 C160,74 190,96 196,124";
const PD_PATCH_L = "M206,226 C180,224 156,248 152,278 C148,304 164,322 186,318 C210,314 228,290 230,262 C232,240 222,227 206,226 Z";
const PD_NOSE = "M226,300 C226,288 274,288 274,300 C274,316 260,326 250,326 C240,326 226,316 226,300 Z";
const PD_MUZZLE = "M196,296 C188,336 214,368 250,370 C286,368 312,336 304,296";
const pdEyeL = { ring: circle(196, 266, 11), pupil: circle(196, 266, 8), glint: circle(192, 262, 3) };

/* ------------------------------------------------------------------ NYCKELPIGA */
const LB_SHELL = "M250,172 C335,172 378,240 378,310 C378,390 322,440 250,440 C178,440 122,390 122,310 C122,240 165,172 250,172";
const LB_PRONOTUM = "M168,190 C172,150 210,128 250,128 C290,128 328,150 332,190 C305,178 280,174 250,174 C220,174 195,178 168,190 Z";
const LB_HEAD = "M214,134 C212,104 230,90 250,90 C270,90 288,104 286,134 C272,128 228,128 214,134 Z";
const LB_SPOTS = [
  circle(196, 236, 20), circle(304, 236, 20),
  circle(168, 310, 24), circle(332, 310, 24),
  circle(214, 380, 21), circle(286, 380, 21),
  "M250,180 C268,180 274,196 266,206 C260,212 240,212 234,206 C226,196 232,180 250,180 Z",
];
const LB_LEG_L = "M136,236 L96,214 L70,226 M126,300 L84,300 L60,322 M136,372 L98,398 L84,430";

ANIMALS.push(
  {
    id: "panda", name: "Panda", def: "pandan", level: "avancerad",
    steps: [
      { say: "Rita en stor, mjuk huvudform", d: PD_HEAD },
      { say: "Två runda öron", d: PD_EAR_L + " " + mirror(PD_EAR_L) },
      { say: "Ögonfläckar som droppar", d: PD_PATCH_L + " " + mirror(PD_PATCH_L) },
      { say: "Små ögon i fläckarna", d: pdEyeL.ring + " " + circle(304, 266, 11) },
      { say: "En rund nos", d: PD_NOSE },
      { say: "Nospartiet", d: PD_MUZZLE, thin: true },
      { say: "Munnen", d: "M250,326 L250,344 M250,344 C240,357 222,357 213,347 M250,344 C260,357 278,357 287,347" },
      { say: "Måla öronen mörka", tone: [PD_EAR_L + " C190,140 160,175 118,175 Z", mirror(PD_EAR_L) + " C310,140 340,175 382,175 Z"] },
      { say: "Måla ögonfläckarna mörka", tone: [PD_PATCH_L, mirror(PD_PATCH_L)] },
      { say: "Mörk nos", tone: [PD_NOSE] },
      { say: "Svarta pupiller", dots: [pdEyeL.pupil, circle(304, 266, 8)] },
      { say: "Blanka ögon", glints: [pdEyeL.glint, circle(300, 262, 3), "M240,298 C244,293 254,293 258,297 C252,299 246,300 240,298 Z"] },
      { say: "Päls runt kanten på huvudet", d: furEdge(250, 255, 140, 137, 90, 16, -2.4, 0.83, 7) + " " + furEdge(250, 255, 140, 137, 60, 16, 1.0, 2.3, 9), fur: true },
      { say: "Päls på öronen", d: furEdge(140, 118, 50, 46, 30, 9, -3.0, -0.2, 3) + " " + furEdge(360, 118, 50, 46, 30, 9, -2.95, -0.15, 4), fur: true },
      { say: "Pälsstrån i ansiktet", d: furField(250, 170, 90, 38, 45, 7, 250, 300, 11) + " " + furField(250, 380, 70, 10, 25, 7, 250, 300, 12) + " " + furField(138, 290, 16, 40, 16, 7, 250, 270, 13) + " " + furField(362, 290, 16, 40, 16, 7, 250, 270, 14), fur: true },
      { say: "Skugga under huvudet och runt nosen", shade: [
        { d: PD_HEAD + " Z", from: [250, 395], to: [250, 300] },
        { d: PD_HEAD + " Z", from: [110, 250], to: [180, 250] },
        { d: PD_HEAD + " Z", from: [390, 250], to: [320, 250] },
        { d: PD_MUZZLE + " Z", from: [250, 372], to: [250, 330] },
      ] },
    ],
    fills: [PD_EAR_L + " Z", mirror(PD_EAR_L) + " Z", PD_HEAD + " Z", PD_MUZZLE + " Z"],
  },
  {
    id: "nyckelpiga", name: "Nyckelpiga", def: "nyckelpigan", level: "avancerad",
    steps: [
      { say: "Rita ett stort ovalt skal", d: LB_SHELL },
      { say: "Halsskölden ovanför", d: LB_PRONOTUM },
      { say: "Ett litet huvud", d: LB_HEAD },
      { say: "En linje mitt på skalet", d: "M250,176 L250,440" },
      { say: "Antenner", d: "M232,96 C220,74 204,62 186,58 M268,96 C280,74 296,62 314,58 " + circle(184, 57, 4) + " " + circle(316, 57, 4), thin: true },
      { say: "Tre ben på ena sidan", d: LB_LEG_L },
      { say: "Tre ben på andra sidan", d: mirror(LB_LEG_L) },
      { say: "Rita prickarna", d: LB_SPOTS.join(" ") },
      { say: "Måla prickarna mörka", tone: LB_SPOTS },
      { say: "Måla huvudet och halsskölden mörka", tone: [LB_HEAD, LB_PRONOTUM.replace("M168,190 C172,150", "M168,190 C172,150")] },
      { say: "Vita fläckar på halsskölden", glints: ["M188,176 C190,160 204,150 216,152 C214,164 204,174 188,176 Z", mirror("M188,176 C190,160 204,150 216,152 C214,164 204,174 188,176 Z")] },
      { say: "Skugga längs kanterna", shade: [
        { d: LB_SHELL + " Z", from: [122, 310], to: [200, 310] },
        { d: LB_SHELL + " Z", from: [378, 310], to: [300, 310] },
        { d: LB_SHELL + " Z", from: [250, 440], to: [250, 340] },
        { d: LB_SHELL + " Z", from: [250, 176], to: [250, 215] },
      ] },
      { say: "Glans på skalet", glints: [
        "M170,232 C180,206 204,192 226,190 C214,202 196,220 186,244 C182,252 168,246 170,232 Z",
        "M298,196 C314,198 330,208 340,224 C326,220 312,214 298,206 Z",
        circle(196, 232, 5), circle(166, 304, 5), circle(298, 230, 4),
      ] },
    ],
    fills: [LB_SHELL + " Z", LB_PRONOTUM, LB_HEAD],
  }
);

/* ==================================================================
   TOMTAR – blir svårare steg för steg: form → detaljer → textur → skuggor
   ================================================================== */

// Skäggstrån: vågiga strån från toppen ner mot skäggets underkant
function beardStrands(count, x0, x1, yTop, bottom, seed) {
  const r = seeded(seed); let d = "";
  for (let i = 0; i < count; i++) {
    const x = x0 + (x1 - x0) * (i + r()) / count;
    const y = yTop + r() * 30;
    const yb = bottom(x) - 6 - r() * 18;
    const len = yb - y;
    if (len < 20) continue;
    const sway = (x - 250) * 0.18 + (r() - 0.5) * 14;
    d += `M${x.toFixed(1)},${y.toFixed(1)} C${(x + sway * 0.3 + (r() - 0.5) * 10).toFixed(1)},${(y + len * 0.35).toFixed(1)} ${(x + sway * 0.8 - (r() - 0.5) * 10).toFixed(1)},${(y + len * 0.7).toFixed(1)} ${(x + sway).toFixed(1)},${yb.toFixed(1)} `;
  }
  return d.trim();
}
// Stickat mönster: rader av små V inom en form som beskrivs av vänster/höger kant per höjd
function knitRows(yFrom, yTo, gap, size, left, right) {
  let d = "";
  for (let y = yFrom; y <= yTo; y += gap) {
    const xl = left(y) + size, xr = right(y) - size;
    for (let x = xl; x <= xr - size; x += size * 1.2) {
      d += `M${x.toFixed(1)},${(y - size * 0.45).toFixed(1)} L${(x + size * 0.5).toFixed(1)},${(y + size * 0.45).toFixed(1)} L${(x + size).toFixed(1)},${(y - size * 0.45).toFixed(1)} `;
    }
  }
  return d.trim();
}

/* ------------------------------------------------------------------ TOMTE */
const TM_CAP = "M150,236 C168,165 215,95 285,52 C305,40 332,46 331,67 C330,84 311,91 298,82 C300,140 322,190 350,236";
const TM_BRIM = "M140,236 C200,251 300,251 360,236 L362,263 C300,279 200,279 138,263 Z";
const TM_NOSE = "M230,264 C214,264 207,279 212,292 C217,306 236,311 250,307 C266,311 286,303 289,289 C293,275 283,264 269,264";
const TM_BEARD = "M152,266 C128,312 138,382 190,421 C215,439 235,446 250,451 C265,446 285,439 310,421 C362,382 372,312 348,266";
const TM_MOUSTACHE = "M250,303 C230,316 200,323 172,310 C188,334 226,334 250,315 M250,303 C270,316 300,323 328,310 C312,334 274,334 250,315";
const TM_ARM_L = "M156,300 C124,328 110,378 122,410";
const TM_MITT_L = "M108,402 C104,422 118,438 136,434 C152,430 156,412 146,400 C136,392 114,392 108,402 Z";
const TM_BOOT_L = "M206,440 L202,468 C190,470 179,477 182,487 L234,487 L234,446";
const tomteBeardBottom = (x) => 451 - Math.pow((x - 250) / 100, 2) * 70;
const tmCapLeft = (y) => 150 + (236 - y) * (135 / 184);
const tmCapRight = (y) => 350 - (236 - y) * (52 / 154);

/* ------------------------------------------------------------------ NISSE */
const NS_FACE = "M178,226 C170,252 172,300 200,328 C215,343 232,350 250,350 C268,350 285,343 300,328 C328,300 330,252 322,226";
const NS_HAT_L = "M166,212 C174,140 220,84 290,64 C336,52 372,64 386,90";
const NS_HAT_R = "M334,212 C334,156 348,122 372,104";
const NS_BRIM = "M158,214 C200,190 300,190 342,214 L344,240 C300,217 200,217 156,240 Z";
const NS_EAR_L = "M174,240 C152,222 138,248 148,270 C156,286 170,284 176,276";
const NS_EYE_L = "M200,252 C200,238 230,238 230,252 C230,268 200,268 200,252 Z";
const NS_SCARF = "M188,338 C220,360 280,360 312,338 L320,378 C280,400 220,400 180,378 Z";
const NS_SCARF_END = "M276,388 L286,452 L316,447 L304,382";
const nsPupil = circle(216, 254, 8);

ANIMALS.push(
  {
    id: "tomte", name: "Tomte", def: "tomten", level: "tomtar",
    steps: [
      { say: "Steg ett: rita en lång, böjd luva", d: TM_CAP },
      { say: "Ett tjockt stickat luvkant", d: TM_BRIM },
      { say: "En stor rund näsa under luvan", d: TM_NOSE },
      { say: "Ett stort skägg som når nästan till marken", d: TM_BEARD },
      { say: "Mustascher som svänger ut åt sidorna", d: TM_MOUSTACHE },
      { say: "Armar", d: TM_ARM_L + " " + mirror(TM_ARM_L) },
      { say: "Tumvantar", d: TM_MITT_L + " " + mirror(TM_MITT_L) + " M138,404 C132,396 128,388 132,380 M362,404 C368,396 372,388 368,380", },
      { say: "Små stövlar", d: TM_BOOT_L + " " + mirror(TM_BOOT_L) },
      { say: "Nu blir det svårare: ränder i luvkanten", d: Array.from({ length: 20 }, (_, i) => { const x = 150 + i * 10.5; return `M${x},${246 + Math.abs(x - 250) * -0.02} L${x},${268 - Math.abs(x - 250) * 0.06}`; }).join(" "), thin: true },
      { say: "Stickat mönster på luvan", d: knitRows(110, 222, 15, 9, tmCapLeft, tmCapRight), thin: true },
      { say: "Långa skäggstrån", d: beardStrands(46, 160, 340, 272, tomteBeardBottom, 21), fur: true },
      { say: "Ännu fler strån i skägget", d: beardStrands(40, 170, 330, 300, tomteBeardBottom, 22) + " " + furEdge(250, 360, 108, 92, 50, 12, 0.3, 2.85, 23), fur: true },
      { say: "Fina strån i mustaschen", d: beardStrands(22, 180, 320, 296, (x) => 352 - Math.abs(x - 250) * 0.2, 24), fur: true },
      { say: "Färga stövlarna och vantarna mörka", tone: [TM_BOOT_L + " Z", mirror(TM_BOOT_L) + " Z"] },
      { say: "Skugga luvan, den är mörkare", shade: [
        { d: TM_CAP + " Z", from: [340, 230], to: [220, 120] },
        { d: TM_CAP + " Z", from: [300, 70], to: [290, 140] },
        { d: TM_BRIM, from: [250, 279], to: [250, 240] },
        { d: TM_MITT_L, from: [118, 434], to: [140, 398] },
        { d: mirror(TM_MITT_L), from: [382, 434], to: [360, 398] },
      ] },
      { say: "Skugga under näsan och mustaschen", shade: [
        { d: TM_NOSE + " Z", from: [270, 306], to: [240, 270] },
        { d: TM_BEARD + " Z", from: [250, 330], to: [250, 350] },
        { d: TM_BEARD + " Z", from: [140, 340], to: [180, 340] },
        { d: TM_BEARD + " Z", from: [360, 340], to: [320, 340] },
      ] },
      { say: "Sist en skugga på marken", shade: [
        { d: "M150,486 C150,470 350,470 350,486 C350,500 150,500 150,486 Z", from: [250, 486], to: [250, 470] },
      ] },
      { say: "Och lite glans på näsan", glints: ["M236,276 C240,270 250,270 254,274 C248,278 241,280 236,276 Z"] },
    ],
    fills: [TM_ARM_L + " L170,330 Z", TM_CAP + " Z", TM_BEARD + " Z", TM_BRIM, TM_NOSE + " Z", TM_MITT_L, mirror(TM_MITT_L)],
  },
  {
    id: "nisse", name: "Nisse", def: "nissen", level: "tomtar",
    steps: [
      { say: "Steg ett: rita luvans kant", d: NS_BRIM },
      { say: "Ett runt ansikte under kanten", d: NS_FACE },
      { say: "En spetsig luva som hänger åt sidan", d: NS_HAT_L + " " + NS_HAT_R },
      { say: "En tofs längst ut", d: circle(392, 106, 20) },
      { say: "Små spetsiga öron", d: NS_EAR_L + " " + mirror(NS_EAR_L) },
      { say: "En halsduk", d: NS_SCARF + " " + NS_SCARF_END },
      { say: "Axlar", d: "M182,374 C142,386 112,420 102,470 M318,374 C358,386 388,420 398,470" },
      { say: "Nu blir det svårare: två ögon", d: NS_EYE_L + " " + mirror(NS_EYE_L) },
      { say: "Pupiller", dots: [nsPupil, circle(284, 254, 8)] },
      { say: "Ögonbryn och fransar", d: "M198,228 C208,220 222,220 232,226 M268,226 C278,220 292,220 302,228 M201,248 L195,244 M204,244 L199,238 M299,248 L305,244 M296,244 L301,238", thin: true },
      { say: "En liten rund näsa", d: "M240,272 C236,290 264,290 260,272 M243,284 C245,286 247,286 248,284 M252,284 C253,286 255,286 257,284" },
      { say: "Ett glatt leende", d: "M216,304 C232,324 268,324 284,304 M212,300 C214,304 216,306 219,306 M288,300 C286,304 284,306 281,306 M236,320 C244,326 256,326 264,320" },
      { say: "Hårtestar under luvan", d: furEdge(250, 232, 82, 22, 26, 14, 0.15, 0.75, 31) + " " + furEdge(250, 232, 82, 22, 26, 14, 2.4, 3.0, 32), fur: true },
      { say: "Fluff på tofsen", d: furEdge(392, 106, 20, 20, 40, 9, -3.14, 3.14, 33), fur: true },
      { say: "Stickat mönster på halsduken", d: knitRows(364, 386, 11, 8, (y) => 186 + (y - 340) * 0.1, (y) => 314 - (y - 340) * 0.1), thin: true },
      { say: "Veck i luvan", d: "M214,192 C222,150 250,112 296,88 M262,194 C266,160 286,128 322,108 M300,196 C302,168 314,142 340,120", thin: true },
      { say: "Små fräknar", dots: [circle(196, 286, 2.2), circle(206, 292, 2), circle(192, 296, 1.8), circle(304, 286, 2.2), circle(294, 292, 2), circle(308, 296, 1.8), circle(244, 264, 1.6), circle(256, 262, 1.6)] },
      { say: "Färga pupillerna blanka", glints: [circle(212, 250, 3), circle(280, 250, 3), circle(220, 258, 1.4), circle(288, 258, 1.4)] },
      { say: "Rosiga kinder med mjuk skugga", shade: [
        { d: circle(198, 292, 20), from: [198, 292], to: [198, 312] },
        { d: circle(302, 292, 20), from: [302, 292], to: [302, 312] },
      ] },
      { say: "Skugga luvan och halsduken", shade: [
        { d: NS_HAT_L + " L372,104 C348,122 334,156 334,212 Z", from: [330, 200], to: [230, 110] },
        { d: NS_BRIM, from: [250, 240], to: [250, 205] },
        { d: NS_SCARF, from: [250, 398], to: [250, 350] },
        { d: NS_SCARF_END + " Z", from: [300, 450], to: [290, 390] },
      ] },
      { say: "Sist skugga under hakan och vid öronen", shade: [
        { d: NS_FACE + " Z", from: [250, 350], to: [250, 318] },
        { d: NS_FACE + " Z", from: [172, 252], to: [205, 252] },
        { d: NS_FACE + " Z", from: [328, 252], to: [295, 252] },
        { d: NS_EAR_L + " Z", from: [150, 262], to: [170, 250] },
        { d: mirror(NS_EAR_L) + " Z", from: [350, 262], to: [330, 250] },
      ] },
    ],
    fills: [NS_HAT_L + " L372,104 C348,122 334,156 334,212 Z", circle(392, 106, 20), NS_EAR_L + " Z", mirror(NS_EAR_L) + " Z", NS_FACE + " Z", NS_BRIM, NS_SCARF, NS_SCARF_END + " Z"],
  }
);

/* ==================================================================
   JUL – blyerts, med lite färg på kulor och knappar
   Extra stegtyp: { color: [{ d, fill }] }  färgad yta med kornig struktur
   ================================================================== */

// En grannivå: öppna sidor + vågig underkant
function treeTier(ty, by, hw, prevHw, scallops, apex) {
  const L = 250 - hw, R = 250 + hw;
  let d = apex ? `M250,${ty} C${250 - hw * 0.3},${ty + (by - ty) * 0.45} ${250 - hw * 0.72},${by - (by - ty) * 0.22} ${L},${by}`
               : `M${250 - prevHw + 14},${ty} C${250 - prevHw - 10},${ty + (by - ty) * 0.4} ${250 - hw * 0.9},${by - (by - ty) * 0.25} ${L},${by}`;
  const w = (R - L) / scallops;
  for (let i = 0; i < scallops; i++) d += ` Q${(L + w * i + w / 2).toFixed(1)},${by + 16} ${(L + w * (i + 1)).toFixed(1)},${by}`;
  d += apex ? ` C${250 + hw * 0.72},${by - (by - ty) * 0.22} ${250 + hw * 0.3},${ty + (by - ty) * 0.45} 250,${ty}`
            : ` C${250 + hw * 0.9},${by - (by - ty) * 0.25} ${250 + prevHw + 10},${ty + (by - ty) * 0.4} ${250 + prevHw - 14},${ty}`;
  return d;
}
function star(cx, cy, R, r) {
  let d = "";
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R;
    d += (i ? " L" : "M") + (cx + Math.cos(a) * rr).toFixed(1) + "," + (cy + Math.sin(a) * rr).toFixed(1);
  }
  return d + " Z";
}
function speckles(cx, cy, rx, ry, count, seed) {
  const r = seeded(seed); const out = [];
  for (let i = 0; i < count; i++) {
    const t = r() * Math.PI * 2, k = Math.sqrt(r());
    out.push(circle(+(cx + Math.cos(t) * rx * k).toFixed(1), +(cy + Math.sin(t) * ry * k).toFixed(1), +(0.9 + r() * 1.3).toFixed(1)));
  }
  return out;
}

/* ------------------------------------------------------------------ JULGRAN */
const XT1 = treeTier(78, 170, 78, 0, 4, true);
const XT2 = treeTier(160, 262, 122, 78, 5, false);
const XT3 = treeTier(250, 370, 170, 122, 7, false);
const XT_TRUNK = "M230,378 L228,416 L272,416 L270,378";
const XT_POT = "M196,416 L304,416 L292,462 L208,462 Z";
const XT_STAR = star(250, 62, 30, 13);
const BAUBLES = [
  { x: 214, y: 186, r: 12, fill: "#d64545" }, { x: 292, y: 196, r: 11, fill: "#e0b43c" },
  { x: 160, y: 282, r: 14, fill: "#3f7fd6" }, { x: 248, y: 236, r: 13, fill: "#d64545" }, { x: 330, y: 280, r: 14, fill: "#3fa36b" },
  { x: 118, y: 388, r: 15, fill: "#e0b43c" }, { x: 200, y: 330, r: 14, fill: "#a35bd6" }, { x: 300, y: 340, r: 15, fill: "#d64545" },
  { x: 380, y: 392, r: 15, fill: "#3f7fd6" }, { x: 250, y: 300, r: 12, fill: "#3fa36b" },
];
const baubleShapes = BAUBLES.map(b => circle(b.x, b.y, b.r));
const baubleCaps = BAUBLES.map(b => `M${b.x - 4},${b.y - b.r - 1} L${b.x - 4},${b.y - b.r - 6} L${b.x + 4},${b.y - b.r - 6} L${b.x + 4},${b.y - b.r - 1} M${b.x},${b.y - b.r - 6} L${b.x},${b.y - b.r - 14}`).join(" ");

/* ------------------------------------------------------------------ PEPPARKAKSGUBBE */
const GB_BODY = "M215,165 C185,140 195,68 250,66 C305,68 315,140 285,165 C305,170 350,168 380,178 C405,188 400,222 375,226 C350,230 320,222 302,222 C304,250 310,280 325,320 C340,360 360,385 350,405 C338,428 305,420 292,398 C278,372 265,350 250,345 C235,350 222,372 208,398 C195,420 162,428 150,405 C140,385 160,360 175,320 C190,280 196,250 198,222 C180,222 150,230 125,226 C100,222 95,188 120,178 C150,168 195,170 215,165 Z";
const GB_BOW = "M226,178 L250,190 L274,178 L274,202 L250,192 L226,202 Z";
const GB_BUTTONS = [circle(250, 240, 11), circle(250, 278, 11), circle(250, 316, 10)];

/* ==================================================================
   Repliker som läses upp. Samma texter används av appen och av
   tools/make-voice.mjs som spelar in dem i förväg.
   ================================================================== */
const PHRASES = {
  intro: (a) => `Så här blir ${a.def}! Tryck på börja rita.`,
  colorIntro: () => "Välj en färg och tryck på bilden!",
  almost: () => "Nästan! Fortsätt längs linjen.",
  done: (a) => `Bra jobbat! Vad fin ${a.def} blev!`,
  soundOn: () => "Ljudet är på!",
};
function allPhrases() {
  const out = new Set([PHRASES.colorIntro(), PHRASES.almost(), PHRASES.soundOn()]);
  ANIMALS.forEach(a => {
    out.add(PHRASES.intro(a)); out.add(PHRASES.done(a));
    a.steps.forEach(st => out.add(st.say));
  });
  return [...out];
}
ANIMALS.push(
  {
    id: "julgran", name: "Julgran", def: "julgranen", level: "jul",
    steps: [
      { say: "Rita granens topp", d: XT1 },
      { say: "Nästa våning, lite bredare", d: XT2 },
      { say: "Den största våningen längst ner", d: XT3 },
      { say: "En stam", d: XT_TRUNK },
      { say: "En kruka att stå i", d: XT_POT + " M200,430 L300,430" },
      { say: "En stjärna i toppen", d: XT_STAR },
      { say: "Rita julkulor", d: baubleShapes.join(" ") },
      { say: "Små hängen på kulorna", d: baubleCaps, thin: true },
      { say: "En girlang runt granen", d: "M196,150 C226,168 270,170 304,146 M150,236 C200,262 300,262 352,230 M112,330 C180,362 320,362 392,326", thin: true },
      { say: "Barr längs grenarna", d: furField(250, 150, 50, 20, 30, 9, 250, 70, 41) + " " + furField(250, 225, 85, 28, 50, 10, 250, 150, 42) + " " + furField(250, 330, 125, 32, 75, 11, 250, 240, 43), fur: true },
      { say: "Färglägg kulorna", color: BAUBLES.map(b => ({ d: circle(b.x, b.y, b.r), fill: b.fill })) },
      { say: "Färglägg stjärnan gul", color: [{ d: XT_STAR, fill: "#f2c94c" }] },
      { say: "Skugga granen, mörkare till höger", shade: [
        { d: XT1 + " Z", from: [325, 170], to: [250, 110] },
        { d: XT2 + " L236,160 Z", from: [372, 262], to: [260, 190] },
        { d: XT3 + " L250,250 Z", from: [420, 370], to: [270, 280] },
        { d: XT_POT, from: [300, 440], to: [220, 440] },
      ] },
      { say: "Skugga på kulorna", shade: BAUBLES.map(b => ({ d: circle(b.x, b.y, b.r), from: [b.x + b.r * 0.7, b.y + b.r * 0.7], to: [b.x - b.r * 0.3, b.y - b.r * 0.3] })) },
      { say: "Glans på kulorna", glints: BAUBLES.map(b => circle(b.x - b.r * 0.38, b.y - b.r * 0.38, b.r * 0.22)) },
    ],
    fills: [XT3 + " Z", XT2 + " Z", XT1 + " Z", XT_TRUNK + " Z", XT_POT],
  },
  {
    id: "pepparkaksgubbe", name: "Pepparkaksgubbe", def: "pepparkaksgubben", level: "jul",
    steps: [
      { say: "Rita pepparkaksgubbens form, huvud, armar och ben", d: GB_BODY },
      { say: "Två ögon", dots: [circle(230, 112, 7), circle(270, 112, 7)] },
      { say: "Ett glatt leende", d: "M224,134 C236,150 264,150 276,134" },
      { say: "En fluga vid halsen", d: GB_BOW + " " + circle(250, 191, 5) },
      { say: "Tre knappar", d: GB_BUTTONS.join(" ") },
      { say: "Glasyr på armarna", d: "M142,182 Q132,190 142,198 Q132,206 142,214 Q132,222 142,228 M358,182 Q368,190 358,198 Q368,206 358,214 Q368,222 358,228", thin: false },
      { say: "Glasyr på benen", d: "M162,384 Q170,394 178,386 Q186,396 194,388 Q200,396 206,392 M338,384 Q330,394 322,386 Q314,396 306,388 Q300,396 294,392" },
      { say: "Färglägg flugan röd", color: [{ d: GB_BOW, fill: "#d64545" }] },
      { say: "Färglägg knapparna", color: [{ d: GB_BUTTONS[0], fill: "#3fa36b" }, { d: GB_BUTTONS[1], fill: "#e0b43c" }, { d: GB_BUTTONS[2], fill: "#3f7fd6" }] },
      { say: "Små prickar som pepparkaksdeg", dots: [...speckles(250, 280, 38, 60, 22, 51), ...speckles(250, 110, 36, 30, 8, 52), ...speckles(165, 200, 30, 10, 6, 53), ...speckles(335, 200, 30, 10, 6, 54), ...speckles(190, 360, 14, 30, 5, 55), ...speckles(310, 360, 14, 30, 5, 56)] },
      { say: "Skugga kanterna, de är mer gräddade", shade: [
        { d: GB_BODY, from: [395, 200], to: [320, 210] },
        { d: GB_BODY, from: [105, 200], to: [180, 210] },
        { d: GB_BODY, from: [250, 430], to: [250, 340] },
        { d: GB_BODY, from: [310, 70], to: [270, 120] },
        { d: GB_BODY, from: [250, 220], to: [250, 290] },
      ] },
      { say: "Glans på knapparna", glints: [circle(246, 236, 3), circle(246, 274, 3), circle(246, 312, 3)] },
    ],
    fills: [GB_BODY, GB_BOW, ...GB_BUTTONS],
  }
);


/* ==================================================================
   Bildlektioner: riktiga blyertsteckningar, en bild per steg.
   Ersätter de handritade versionerna av pandan och tomten.
   ================================================================== */
const IMAGE_LESSONS = [
  {
    id: "panda", name: "Panda", def: "pandan", featured: true,
    blurb: "Gullig panda med mjuk päls, blanka ögon och mörka fläckar.",
    steps: [
      { say: "Börja med enkla former: en stor cirkel, två små öron och ovaler för ögonen", img: "images/panda/1.jpg" },
      { say: "Rita konturerna: ett luddigt huvud, öron, ögonfläckar och nos", img: "images/panda/2.jpg" },
      { say: "Lägg till ögon, mun och små pälsstrån", img: "images/panda/3.jpg" },
      { say: "Skugga lätt: öronen, ögonfläckarna och nosen", img: "images/panda/4.jpg" },
      { say: "Gör det mörka mörkare och låt ögonen glänsa", img: "images/panda/5.jpg" },
    ],
  },
  {
    id: "tomte", name: "Tomte", def: "tomten", featured: true,
    blurb: "En riktig tomte med stickad luva, långt skägg och vantar.",
    steps: [
      { say: "Börja med hjälplinjer för luvan, skägget och kroppen", img: "images/tomte/1.jpg" },
      { say: "Rita konturerna: luva, skägg, rock, vantar och stövlar", img: "images/tomte/2.jpg" },
      { say: "Lägg till detaljer: stickmönster, näsa, bälte och skäggstrån", img: "images/tomte/3.jpg" },
      { say: "Skugga lätt under luvan och i skägget", img: "images/tomte/4.jpg" },
      { say: "Mörka skuggor och fin struktur. Nu är tomten klar!", img: "images/tomte/5.jpg" },
    ],
  },
];
IMAGE_LESSONS.forEach(l => {
  const i = ANIMALS.findIndex(a => a.id === l.id);
  if (i >= 0) ANIMALS[i] = l; else ANIMALS.push(l);
});

// Kategorier och "nytt"-märkning för startsidan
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
};
ANIMALS.forEach(a => { const m = META[a.id] || ["vilda"]; a.category = m[0]; a.isNew = !!m[1]; });

if (typeof module !== "undefined") module.exports = { ANIMALS, PHRASES, allPhrases };
