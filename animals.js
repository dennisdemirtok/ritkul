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
