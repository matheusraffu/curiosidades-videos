// ===================================================================================================================
// Extension for the Saturday films (appended after mona_ext.js in toonx.js, same module scope):
// "A taça do tri" (the trophy, the dog, the newspaper bundle, the crucible, a magnifier, a medal) and
// "A Guerra dos Mundos" (the 1930s radio, the microphone, the ON AIR light, the tripod, a bar chart, a comment bubble),
// plus front pages for both. Uses the Pen API above.
// ===================================================================================================================
const GOLD = "#e9b93c", GOLD_L = "#f9e08a", GOLD_D = "#a8781e";
/** the winged World Cup trophy (360 x 560); glow 0..1 adds a gleam */
const rimetArt = (p, x = 0, y = 0, s = 1, glow = 0) => {
  const g = p.g; g.save(); g.translate(x, y); g.scale(s, s);
  const gr = g.createLinearGradient(100, 0, 260, 0); gr.addColorStop(0, GOLD_D); gr.addColorStop(0.45, GOLD_L); gr.addColorStop(1, GOLD_D);
  // base: a blue stone plinth with a gold band
  p.poly([[100, 470], [260, 470], [272, 545], [88, 545]], "#2f4f9a", 5);
  p.poly([[96, 492], [264, 492], [266, 508], [94, 508]], GOLD, 3);
  // the column / the goddess's robe
  p.poly(crPts([[150, 472], [160, 400], [168, 330], [176, 300], [184, 300], [192, 330], [200, 400], [210, 472]], true, 6), gr, 4);
  // wings
  for (const sd of [-1, 1]) {
    const w = [[180 + sd * 12, 290], [180 + sd * 60, 250], [180 + sd * 92, 190], [180 + sd * 84, 236], [180 + sd * 70, 268], [180 + sd * 34, 312]];
    p.poly(crPts(w, true, 6), gr, 4);
    for (let i = 0; i < 3; i++) p.stroke([[180 + sd * (30 + i * 14), 300 - i * 14], [180 + sd * (58 + i * 12), 258 - i * 20]], 3, GOLD_D);
  }
  p.ell(180, 282, 15, 16, gr, 3); // head
  // arms raised, holding the cup
  for (const sd of [-1, 1]) p.stroke([[180 + sd * 10, 300], [180 + sd * 26, 236], [180 + sd * 30, 176]], 9, GOLD_D);
  // the octagonal cup
  p.poly([[104, 92], [256, 92], [244, 120], [222, 162], [138, 162], [116, 120]], gr, 5);
  p.poly([[100, 84], [260, 84], [256, 96], [104, 96]], GOLD_L, 4);
  p.stroke([[150, 100], [160, 156]], 4, "rgba(255,255,255,0.7)");
  if (glow > 0) { g.globalAlpha = Math.min(1, glow); for (const [sx, sy, r] of [[132, 110, 22], [232, 300, 16]]) { p.stroke([[sx - r, sy], [sx + r, sy]], 5, "#ffffff"); p.stroke([[sx, sy - r], [sx, sy + r]], 5, "#ffffff"); } g.globalAlpha = 1; }
  g.restore();
};
export const fxRimet = (p, glow = 0) => rimetArt(p, 0, 0, 1, glow);
/** a black-and-white mixed collie, side view facing right (420 x 320); wag 0..1, sniff 0..1 lowers the head */
export const fxDog = (p, wag = 0, sniff = 0) => {
  const g = p.g, hy = 140 + 50 * sniff, hx = 318 + 10 * sniff;
  const ta = -0.9 + 0.5 * Math.sin(wag * Math.PI * 2);
  p.stroke([[110, 170], [110 + Math.cos(ta) * 70 - 20, 170 + Math.sin(ta) * 70]], 18, INK); // tail
  p.stroke([[110, 170], [110 + Math.cos(ta) * 70 - 20, 170 + Math.sin(ta) * 70]], 11, "#1d1b22");
  for (const [x, w] of [[140, 1], [175, 1], [255, 1], [285, 1]]) { p.stroke([[x, 200], [x + 2, 278]], 17, INK); p.stroke([[x, 200], [x + 2, 278]], 11, "#1d1b22"); p.stroke([[x + 1, 256], [x + 2, 278]], 11, "#f4f1ea"); void w; }
  p.ell(212, 182, 112, 58, "#1d1b22", 6); // body
  p.ell(262, 204, 52, 34, "#f4f1ea", 0); // white chest
  p.stroke([[265, 160], [hx - 8, hy + 10]], 34, "#1d1b22"); // neck
  p.ell(hx, hy, 52, 44, "#1d1b22", 6); // head
  p.poly(crPts([[hx + 6, hy + 6], [hx + 72, hy + 18], [hx + 74, hy + 36], [hx + 30, hy + 42], [hx + 4, hy + 30]], true, 6), "#f4f1ea", 5); // white muzzle
  p.ell(hx + 74, hy + 20, 10, 8, INK, 0); // nose
  p.poly(crPts([[hx - 30, hy - 28], [hx - 8, hy - 40], [hx - 2, hy + 6], [hx - 26, hy + 14]], true, 5), "#2a2830", 4); // ear
  p.ell(hx + 22, hy - 8, 7, 8, "#ffffff", 0); p.ell(hx + 24, hy - 7, 4, 5, INK, 0); // eye
  p.arc(hx + 46, hy + 30, 14, 8, 20, 160, 4, INK); // smile
};
/** the bundle wrapped in newspaper and string (400 x 300); open 0..1 peels it to show the cup */
export const fxPackage = (p, open = 0) => {
  if (open > 0) rimetArt(p, 110, -10 - 30 * open, 0.5, open);
  p.poly(crPts([[40, 120 + 40 * open], [360, 110 + 40 * open], [372, 270], [28, 276]], true, 6), "#e9e4d6", 6);
  textLines(p, 70, 150 + 40 * open, 330, 4, 26, "#b9b2a2", 7);
  p.stroke([[200, 112 + 40 * open], [200, 272]], 5, "#8a6a3a"); p.stroke([[34, 196], [366, 190]], 5, "#8a6a3a");
};
const NEWS2 = [
  { mast: "THE DAILY GAZETTE", date: "LONDON — MARCH 1966", h1: "WORLD CUP", h2: "STOLEN!", col: "#b8242c", art: "cup" },
  { mast: "THE DAILY GAZETTE", date: "LONDON — MARCH 1966", h1: "FOUND", h2: "BY A DOG!", col: "#1f2c52", art: "dog" },
  { mast: "O DIÁRIO", date: "RIO DE JANEIRO — JUNHO 1970", h1: "BRASIL", h2: "É TRI!", col: "#1f8a3a", art: "cup" },
  { mast: "O DIÁRIO", date: "RIO DE JANEIRO — DEZEMBRO 1983", h1: "ROUBARAM", h2: "A TAÇA!", col: "#b8242c", art: "empty" },
  { mast: "THE DAILY GAZETTE", date: "NEW YORK — OCTOBER 31, 1938", h1: "RADIO WAR", h2: "PANIC!", col: "#b8242c", art: "tripod" },
  { mast: "THE MORNING POST", date: "NEW JERSEY — OCTOBER 31, 1938", h1: "MARTIANS", h2: "TERROR!", col: "#1f2c52", art: "radio" },
];
/** front pages for the Saturday films (720 x 960), i = 0..5 */
export const fxNewsS = (p, i = 0) => {
  const N = NEWS2[i % NEWS2.length];
  p.poly([[18, 22], [702, 14], [706, 944], [14, 940]], "#f3ecdb", 7);
  txt(p, N.mast, 360, 92, N.mast.length > 12 ? 66 : 88, INK, 800, "center", serif);
  p.stroke([[50, 146], [670, 146]], 5, INK); p.stroke([[50, 158], [670, 158]], 2, INK);
  txt(p, N.date, 360, 186, 26, "#4a4450", 700, "center", type);
  txt(p, N.h1, 360, 272, 104, INK, 400, "center", head);
  txt(p, N.h2, 360, 384, 96, N.col, 400, "center", head);
  p.poly([[60, 452], [380, 452], [380, 880], [60, 880]], "#e4dccb", 4);
  const g = p.g; g.save(); g.beginPath(); g.rect(62, 454, 316, 424); g.clip();
  if (N.art === "cup") rimetArt(p, 130, 470, 0.72);
  else if (N.art === "dog") { g.translate(20, 560); g.scale(0.82, 0.82); fxDog(p, 0.2, 0); }
  else if (N.art === "empty") { p.poly([[110, 860], [330, 860], [330, 820], [110, 820]], "#5a3a26", 4); p.poly([[120, 820], [320, 820], [320, 500], [120, 500]], "rgba(200,232,250,0.35)", 5); txt(p, "?", 220, 670, 160, "#b8242c", 400, "center", head); }
  else if (N.art === "tripod") { g.translate(40, 450); g.scale(0.5, 0.48); fxTripod(p, 0); }
  else if (N.art === "radio") { g.translate(80, 480); g.scale(0.62, 0.62); fxRadio(p, 1); }
  g.restore(); p.poly([[60, 452], [380, 452], [380, 880], [60, 880]], null, 4);
  textLines(p, 410, 470, 670, 15, 28, "#bdb6a6", 8);
};
/** magnifying glass (300 x 300) */
export const fxMagnifier = (p) => { p.stroke([[190, 190], [280, 280]], 30, INK); p.stroke([[190, 190], [280, 280]], 20, "#7a4a2a"); p.ell(130, 130, 100, 100, "rgba(200,232,250,0.55)", 12); p.arc(110, 110, 60, 60, 200, 280, 8, "#ffffff"); };
/** a medal on a ribbon (260 x 360) */
export const fxMedal = (p) => { p.poly([[70, 10], [190, 10], [160, 170], [100, 170]], "#c22f45", 5); p.poly([[112, 10], [148, 10], [140, 170], [120, 170]], "#f4f1ea", 0); p.ell(130, 250, 92, 92, GOLD, 7); p.ell(130, 250, 66, 66, GOLD_L, 3); txt(p, "★", 130, 256, 90, GOLD_D, 900); };
/** a crucible of molten gold on the fire (400 x 400); k 0..1 how much has melted */
export const fxCrucible = (p, k = 0) => {
  p.poly([[70, 140], [330, 140], [300, 330], [100, 330]], "#4a4a52", 7);
  const g = p.g, gr = g.createLinearGradient(0, 150, 0, 230); gr.addColorStop(0, "#fff1a8"); gr.addColorStop(1, "#f08a2c");
  p.poly([[82, 162 - 20 * k], [318, 162 - 20 * k], [312, 200], [88, 200]], gr, 0);
  if (k < 1) rimetArt(p, 140, 150 - 330 * (1 - k) - 40, 0.36 * (1 - 0.5 * k));
  for (let i = 0; i < 5; i++) { const x = 110 + i * 45; p.poly(crPts([[x - 24, 400], [x - 10, 352 - (i % 2) * 20], [x, 380], [x + 12, 340 - (i % 3) * 14], [x + 24, 400]], true, 5), i % 2 ? "#f4a03a" : "#e8542c", 0); }
};
/** a 1930s cathedral radio (440 x 480); on 0..1 lights the dial and sends sound waves */
export const fxRadio = (p, on = 1, t = 0) => {
  const g = p.g, gr = g.createLinearGradient(80, 0, 360, 0); gr.addColorStop(0, "#5a3420"); gr.addColorStop(0.5, "#9a6236"); gr.addColorStop(1, "#5a3420");
  p.poly(crPts([[90, 460], [90, 200], [120, 110], [220, 70], [320, 110], [350, 200], [350, 460]], true, 10), gr, 7);
  p.poly(crPts([[130, 330], [130, 200], [160, 140], [220, 118], [280, 140], [310, 200], [310, 330]], true, 8), "#c9a46a", 5);
  for (const x of [170, 205, 240, 275]) p.stroke([[x, 150 + Math.abs(x - 222) * 0.5], [x, 330]], 7, "#7a5230");
  p.poly(rr(150, 350, 290, 400, 10), on > 0 ? "#ffd75a" : "#8a7a5a", 4); p.stroke([[220, 356], [232, 394]], 4, "#b8242c");
  for (const x of [130, 310]) p.ell(x, 420, 18, 18, "#3a2414", 4);
  if (on > 0) { g.save(); g.globalAlpha = Math.min(1, on); for (let i = 0; i < 3; i++) { const r = 40 + ((t * 60 + i * 34) % 100); for (const sd of [-1, 1]) p.arc(220 + sd * 150, 200, r * 0.6, r, sd > 0 ? -60 : 120, sd > 0 ? 60 : 240, 6, "#f4f1ea"); } g.restore(); }
};
/** a vintage ribbon microphone on a stand (260 x 620) */
export const fxMic = (p) => {
  p.stroke([[130, 300], [130, 600]], 14, "#3a3a40"); p.poly(rr(60, 588, 200, 612, 8), "#3a3a40", 4);
  p.poly(rr(70, 40, 190, 300, 50), "#c9ccd4", 7);
  for (let y = 80; y < 280; y += 22) p.stroke([[86, y], [174, y]], 4, "#8a8e98");
  p.poly(rr(64, 150, 196, 190, 6), "#2a2a30", 3); txt(p, "NO AR", 130, 172, 28, "#f4cf3a", 400, "center", head);
};
/** the ON AIR light (600 x 200) */
export const fxOnAir = (p, on = 1) => { p.poly(rr(10, 20, 590, 180, 26), "#2a1414", 7); p.poly(rr(34, 40, 566, 160, 16), on ? "#e8302c" : "#5a2a2a", 3); txt(p, "NO AR", 300, 104, 96, on ? "#fff4e0" : "#8a5a5a", 400, "center", head); };
/** a Martian tripod (600 x 900); ray 0..1 fires the heat ray */
export const fxTripod = (p, ray = 0) => {
  const g = p.g;
  for (const [x0, x1, x2] of [[300, 120, 60], [300, 470, 540], [300, 300, 330]]) { p.stroke([[x0, 300], [x1, 600], [x2, 890]], 22, INK); p.stroke([[x0, 300], [x1, 600], [x2, 890]], 14, "#6a7a72"); p.ell(x1, 600, 18, 18, "#4a5a52", 4); }
  for (let i = 0; i < 3; i++) { const pts = []; for (let k = 0; k <= 8; k++) pts.push([220 + i * 80 + 20 * Math.sin(k * 0.9 + i), 300 + k * 26]); p.stroke(pts, 8, "#3a4a42"); }
  p.poly(crPts([[160, 300], [170, 210], [230, 150], [300, 136], [370, 150], [430, 210], [440, 300]], true, 8), "#8a9a92", 7);
  p.poly([[150, 296], [450, 296], [430, 330], [170, 330]], "#5a6a62", 5);
  p.ell(300, 232, 36, 30, "#e8302c", 5); p.ell(292, 224, 12, 10, "#ffd0c0", 0);
  if (ray > 0) { g.save(); g.globalAlpha = Math.min(1, ray); const gr = g.createLinearGradient(300, 260, 600, 0); gr.addColorStop(0, "rgba(255,240,180,1)"); gr.addColorStop(1, "rgba(255,120,60,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(320, 240); g.lineTo(600, 60); g.lineTo(600, 160); g.closePath(); g.fill(); g.restore(); }
};
/** bar chart (700 x 600): who was listening; k grows the bars */
export const fxChart = (p, k = 1) => {
  p.poly(rr(10, 10, 690, 590, 24), "#fbf7ea", 7);
  txt(p, "QUEM TAVA OUVINDO?", 350, 70, 54, INK, 400, "center", head);
  p.stroke([[80, 520], [640, 520]], 6, INK);
  const h1 = 340 * Math.min(1, k), h2 = 14 * Math.min(1, k * 1.5);
  p.poly([[120, 520 - h1], [300, 520 - h1], [300, 520], [120, 520]], "#3a6fd0", 5);
  p.poly([[400, 520 - h2], [580, 520 - h2], [580, 520], [400, 520]], "#d93b3b", 5);
  txt(p, "OUTROS PROGRAMAS", 210, 558, 30, "#3a6fd0", 400, "center", head);
  txt(p, "MARCIANOS", 490, 556, 34, "#d93b3b", 400, "center", head);
  if (k >= 1) p.arc(490, 500, 80, 40, 0, 360, 6, "#d93b3b");
};
/** comment bubble CTA (700 x 320) */
export const fxComment = (p, l1 = "E VOCÊ?", l2 = "COMENTA AÍ") => {
  p.poly(crPts([[40, 40], [660, 30], [672, 230], [260, 240], [150, 300], [170, 236], [36, 226]], true, 6), "#ffffff", 7);
  txt(p, l1, 350, 100, 72, INK, 400, "center", head); txt(p, l2, 350, 182, 64, "#d93b3b", 400, "center", head);
};
/** the Brazilian flag waving (450 x 320); w = wave phase */
export const fxFlagBR = (p, w = 0) => {
  p.stroke([[34, 20], [34, 312]], 12, "#7a5a3a");
  const x0 = 44, x1 = 430, y0 = 34, y1 = 234, yo = (x) => 12 * Math.sin((x - x0) * 0.018 + w) * ((x - x0) / (x1 - x0));
  const top = [], bot = []; for (let i = 0; i <= 16; i++) { const x = x0 + ((x1 - x0) * i) / 16; top.push([x, y0 + yo(x)]); bot.unshift([x, y1 + yo(x)]); }
  p.poly([...top, ...bot], "#1f9a4a", 6);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + yo(cx);
  p.poly([[x0 + 30, cy], [cx, y0 + 22 + yo(cx)], [x1 - 30, cy], [cx, y1 - 22 + yo(cx)]], "#f4d23a", 0);
  p.ell(cx, cy, 52, 52, "#2a3f8f", 0); p.arc(cx, cy + 30, 62, 40, 200, 340, 7, "#f4f1ea");
};
/** a ransom note in cut-out letters (720 x 520) */
export const fxRansom = (p) => {
  p.poly([[20, 30], [700, 18], [706, 500], [14, 508]], "#f6f1e2", 6);
  const word = "RESGATE", cols = ["#d93b3b", "#1f2c52", "#2fa35a", "#111111", "#c98a2a", "#6a3a8a", "#d93b3b"], fonts = [head, serif, type, head, serif, head, type];
  for (let i = 0; i < word.length; i++) { const x = 90 + i * 84, y = 220 + (i % 2 ? -14 : 12), g = p.g; g.save(); g.translate(x, y); g.rotate((i % 3 - 1) * 0.12); p.poly(rr(-38, -56, 38, 56, 4), i % 2 ? "#ffffff" : "#efe6c8", 3); txt(p, word[i], 0, 4, 84, cols[i], 400, "center", fonts[i]); g.restore(); }
  textLines(p, 90, 350, 640, 4, 34, "#c8c0ae", 8);
};
/** a jack-o'-lantern (360 x 340); k 0..1 lights it */
export const fxPumpkin = (p, k = 1) => {
  p.stroke([[180, 70], [190, 20]], 16, "#4a6a2a");
  for (const [x, rx] of [[110, 80], [250, 80], [180, 92]]) p.ell(x, 200, rx, 120, "#e8842c", 6);
  const col = k > 0 ? "#ffe28a" : "#3a1a0a";
  p.poly([[110, 170], [150, 130], [160, 185]], col, 4); p.poly([[250, 170], [210, 130], [200, 185]], col, 4);
  p.poly([[90, 230], [130, 250], [160, 236], [200, 252], [230, 236], [270, 230], [240, 290], [120, 290]], col, 4);
};
/** a phone showing the 1938 headline (220 x 380) */
export const fxPhoneNews = (p) => {
  p.poly(rr(20, 10, 200, 370, 26), "#23252e", 8);
  p.poly(rr(34, 40, 186, 330, 10), "#f3ecdb", 0);
  txt(p, "1938", 110, 70, 30, "#4a4450", 700, "center", type);
  txt(p, "PÂNICO", 110, 120, 42, INK, 400, "center", head); txt(p, "MARCIANO!", 110, 162, 30, "#b8242c", 400, "center", head);
  textLines(p, 48, 200, 172, 5, 22, "#bdb6a6", 6);
  p.dot(30, 250, 28, INK); p.dot(30, 250, 21, "#eec39d"); p.dot(190, 250, 28, INK); p.dot(190, 250, 21, "#eec39d");
};
