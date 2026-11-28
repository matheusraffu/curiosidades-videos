// ===================================================================================================================
// Extension for "O roubo da Mona Lisa" (appended after eiffel_ext.js in toonx.js, same module scope).
// The painting (a public-domain work, drawn here in the pen style), its frame and glass, calendars, the world's
// newspapers, the map to Florence, the Italian flag, a padlock, counters and a phone. Uses the Pen API above.
// ===================================================================================================================
FACE.yawn = FACE.yawn ?? { eye: ["squeeze", "squeeze"], brow: [-2, 1], mouth: "O" };
FACE.bored = FACE.bored ?? { eye: ["lid", "lid"], brow: [0, 0], mouth: "dash" };

/** the Mona Lisa itself, in a 540 x 780 design box at (x, y) scaled s; wink 0..1 closes her left eye */
const monaArt = (p, x = 0, y = 0, s = 1, wink = 0) => {
  const g = p.g; g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.rect(0, 0, 540, 780); g.clip();
  const gr = g.createLinearGradient(0, 0, 0, 780);
  gr.addColorStop(0, "#bcc6a2"); gr.addColorStop(0.32, "#95a787"); gr.addColorStop(0.56, "#74825f"); gr.addColorStop(1, "#4b4632");
  g.fillStyle = gr; g.fillRect(0, 0, 540, 780);
  g.fillStyle = "#86a398"; // far blue-green mountains, the left horizon higher than the right
  g.beginPath(); g.moveTo(0, 245); g.bezierCurveTo(50, 200, 120, 236, 178, 258); g.lineTo(178, 470); g.lineTo(0, 470); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(362, 300); g.bezierCurveTo(420, 262, 480, 300, 540, 266); g.lineTo(540, 470); g.lineTo(362, 470); g.closePath(); g.fill();
  g.fillStyle = "#cdd8c4"; g.fillRect(0, 258, 172, 8); g.fillRect(368, 318, 172, 7);
  g.fillStyle = "#7f7548"; // middle ground
  g.beginPath(); g.moveTo(0, 382); g.bezierCurveTo(70, 352, 130, 392, 188, 374); g.lineTo(188, 780); g.lineTo(0, 780); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(352, 402); g.bezierCurveTo(430, 374, 490, 410, 540, 394); g.lineTo(540, 780); g.lineTo(352, 780); g.closePath(); g.fill();
  g.lineCap = "round"; g.strokeStyle = "#d2b67c"; g.lineWidth = 8;
  g.beginPath(); g.moveTo(26, 476); g.bezierCurveTo(110, 444, 40, 410, 132, 392); g.stroke(); // the winding road
  g.strokeStyle = "#9a8658"; g.lineWidth = 6; g.beginPath(); g.arc(472, 446, 26, Math.PI, 0); g.stroke(); // the bridge
  // long dark hair falling to the shoulders (behind everything)
  p.poly(crPts([[270, 90], [204, 116], [180, 196], [176, 300], [160, 382], [146, 446], [204, 436], [224, 332], [232, 240], [270, 150], [308, 240], [316, 332], [336, 436], [394, 446], [380, 382], [364, 300], [360, 196], [336, 116]], true, 6), "#2b1d13", 4);
  // the dark dress, a pyramid
  p.poly(crPts([[206, 352], [148, 400], [108, 472], [80, 600], [60, 790], [480, 790], [462, 600], [432, 472], [392, 400], [334, 352]], true, 6), "#3b2b1b", 5);
  // the ochre sleeves with their folds
  p.poly(crPts([[88, 566], [150, 522], [240, 602], [330, 642], [420, 612], [474, 640], [474, 726], [380, 726], [280, 706], [160, 666], [84, 646]], true, 6), "#8d6c2e", 4);
  for (const [a, b] of [[[118, 584], [198, 644]], [[300, 664], [362, 694]], [[402, 644], [452, 694]], [[180, 560], [226, 612]]]) p.stroke([a, b], 3, "#5e4518");
  // neckline (skin) and the embroidered hem
  p.poly(crPts([[198, 372], [342, 372], [332, 420], [270, 442], [208, 420]], true, 6), "#e2b27b", 3);
  p.stroke(crPts([[194, 376], [270, 448], [346, 376]], false, 6), 4, "#a8843a");
  p.poly([[244, 296], [296, 296], [302, 378], [238, 378]], "#d8aa74", 3); // neck
  // the face: warm oval, soft shadow on her left
  p.ell(270, 212, 70, 90, "#eac18b", 4);
  g.save(); g.beginPath(); g.ellipse(270, 212, 68, 88, 0, 0, Math.PI * 2); g.clip();
  const fs = g.createLinearGradient(220, 0, 345, 0); fs.addColorStop(0, "rgba(255,240,210,0.25)"); fs.addColorStop(0.6, "rgba(120,80,40,0)"); fs.addColorStop(1, "rgba(110,70,35,0.35)");
  g.fillStyle = fs; g.fillRect(190, 110, 170, 210); g.restore();
  p.arc(270, 150, 66, 30, 200, 340, 2.5, "rgba(40,28,18,0.55)"); // the thin veil over the forehead
  const eye = (x, closed) => {
    if (closed) { p.arc(x, 206, 12, 7, 200, 340, 4, "#3a2616"); return; }
    p.ell(x, 206, 12, 6, "#f3e4c8", 2); p.ell(x + 3, 206, 5, 5.5, "#3a2616", 0); p.arc(x, 203, 13, 7, 200, 340, 3, "#5a3a20");
  };
  eye(242, false); eye(298, wink > 0.5);
  p.stroke([[272, 212], [277, 246], [266, 252]], 3, "#9a6a3e"); // nose
  p.stroke(crPts([[246, 272], [258, 276], [272, 277], [286, 274], [297, 267]], false, 6), 3.5, "#7a3e2a"); // the smile
  p.stroke([[297, 267], [302, 262]], 2.5, "#7a3e2a"); p.stroke([[243, 269], [247, 273]], 2.5, "#7a3e2a");
  // hands crossed in front, the right one over the left wrist
  p.poly(crPts([[226, 652], [300, 630], [372, 642], [374, 674], [300, 692], [232, 686]], true, 6), "#e6b982", 3);
  p.poly(crPts([[282, 642], [362, 620], [424, 632], [422, 662], [352, 678], [288, 672]], true, 6), "#efc58f", 3);
  for (let i = 0; i < 4; i++) p.stroke([[382 + i * 9, 632 + i * 2], [412 + i * 3, 648 + i * 4]], 2, "#b98a5a");
  g.fillStyle = "rgba(170,140,50,0.13)"; g.fillRect(0, 0, 540, 780); // old varnish
  g.restore();
  p.poly([[x, y], [x + 540 * s, y], [x + 540 * s, y + 780 * s], [x, y + 780 * s]], null, 5);
};
/** the bare poplar panel (540 x 780) */
export const fxMona = (p, wink = 0) => monaArt(p, 0, 0, 1, wink);
const goldFrame = (p, W, H, b) => {
  const g = p.g; g.save(); g.fillStyle = "#c99a3a"; g.beginPath(); g.rect(6, 6, W - 12, H - 12); g.rect(b, H - b, W - 2 * b, -(H - 2 * b)); g.fill("evenodd");
  g.strokeStyle = "#f2d27a"; g.lineWidth = 4; g.strokeRect(16, 16, W - 32, H - 32); g.strokeStyle = "#8a6420"; g.lineWidth = 5; g.strokeRect(b - 8, b - 8, W - 2 * b + 16, H - 2 * b + 16);
  g.restore();
  p.poly([[6, 6], [W - 6, 6], [W - 6, H - 6], [6, H - 6]], null, 6); p.poly([[b, b], [W - b, b], [W - b, H - b], [b, H - b]], null, 4);
};
/** the panel in its gilded frame (620 x 860) */
export const fxMonaF = (p, wink = 0) => { goldFrame(p, 620, 860, 40); monaArt(p, 40, 40, 1, wink); };
/** the empty frame left on the stairs (620 x 860) */
export const fxFrameEmpty = (p) => goldFrame(p, 620, 860, 40);
/** a pane of glass (620 x 860), drawn soft (kind "soft") */
export const fxGlass = (p) => {
  const g = p.g; g.fillStyle = "rgba(200,232,250,0.26)"; g.fillRect(10, 10, 600, 840);
  g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = 10; g.strokeRect(12, 12, 596, 836);
  g.lineCap = "round"; g.strokeStyle = "rgba(255,255,255,0.75)";
  for (const [x0, y0, x1, y1, w] of [[90, 330, 330, 90, 26], [150, 420, 420, 150, 12], [300, 800, 560, 540, 18]]) { g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
};
/** tear-off calendar page (400 x 460) */
export const fxCal = (p, top = "AGOSTO 1911", big = "21", sub = "SEGUNDA") => {
  p.poly(rr(20, 34, 380, 444, 24), "#fbf7ea", 7);
  p.poly(rr(20, 34, 380, 140, 24), "#c22f45", 7);
  for (const x of [110, 290]) { p.ell(x, 36, 16, 16, "#3a3440", 5); }
  txt(p, top, 200, 90, top.length > 10 ? 50 : 60, "#ffffff", 400, "center", head);
  txt(p, big, 200, 278, big.length > 3 ? 112 : 178, INK, 400, "center", head);
  if (sub) txt(p, sub, 200, 398, 50, "#c22f45", 400, "center", head);
};
const NEWS = [
  { mast: "LE JOURNAL", date: "PARIS — AOÛT 1911", h1: "LA JOCONDE", h2: "A DISPARU !", col: "#b8242c" },
  { mast: "THE DAILY GAZETTE", date: "NEW YORK — AUGUST 1911", h1: "MONA LISA", h2: "STOLEN!", col: "#1f2c52" },
  { mast: "LA GAZZETTA", date: "ROMA — AGOSTO 1911", h1: "RUBATA", h2: "LA GIOCONDA!", col: "#1f6a3a" },
  { mast: "O DIÁRIO", date: "RIO DE JANEIRO — AGOSTO 1911", h1: "ROUBARAM A", h2: "MONA LISA!", col: "#b8242c" },
];
/** the world's front pages (720 x 960), i = 0..3 */
export const fxNewsM = (p, i = 0) => {
  const N = NEWS[i % NEWS.length];
  p.poly([[18, 22], [702, 14], [706, 944], [14, 940]], "#f3ecdb", 7);
  txt(p, N.mast, 360, 92, N.mast.length > 12 ? 70 : 88, INK, 800, "center", serif);
  p.stroke([[50, 146], [670, 146]], 5, INK); p.stroke([[50, 158], [670, 158]], 2, INK);
  txt(p, N.date, 360, 186, 26, "#4a4450", 700, "center", type);
  txt(p, N.h1, 360, 270, 100, INK, 400, "center", head);
  txt(p, N.h2, 360, 378, 92, N.col, 400, "center", head);
  monaArt(p, 70, 452, 0.5, 0);
  textLines(p, 370, 470, 670, 15, 28, "#bdb6a6", 8);
};
/** map with the route Paris -> Florence (900 x 700); k draws the route */
export const fxItMap = (p, k = 0) => {
  p.poly(rr(16, 16, 884, 684, 18), "#bfe0f0", 6);
  p.poly(crPts([[40, 110], [250, 60], [470, 80], [700, 50], [870, 110], [880, 330], [700, 360], [600, 330], [520, 380], [430, 330], [300, 420], [160, 470], [50, 420]], true, 5), "#eadcb5", 5);
  p.poly(crPts([[520, 380], [600, 340], [650, 420], [720, 500], [800, 560], [840, 640], [780, 650], [730, 590], [660, 540], [590, 470], [540, 430]], true, 5), "#e8d4a6", 5); // the boot
  p.stroke(crPts([[430, 160], [520, 250], [600, 330]], false, 6), 3, "#c9b98e");
  const P = [270, 210], F = [610, 450];
  const pts = []; for (let i = 0; i <= 40; i++) { const s = i / 40; pts.push([P[0] + (F[0] - P[0]) * s, P[1] + (F[1] - P[1]) * s - 70 * Math.sin(Math.PI * s)]); }
  const n = Math.round(40 * Math.min(1, k));
  const g = p.g; g.save(); g.setLineDash([22, 16]); p.stroke(pts.slice(0, n + 1), 9, "#c22f45"); g.restore();
  p.ell(P[0], P[1], 16, 16, "#1f2c52", 5); p.ell(F[0], F[1], 16, 16, "#c22f45", 5);
  txt(p, "PARIS", P[0], P[1] + 54, 48, INK, 400, "center", head); txt(p, "FLORENÇA", F[0] - 30, F[1] + 56, 48, "#c22f45", 400, "center", head);
  if (k > 0 && k < 1.2) { const [x, y] = pts[Math.min(40, n)]; p.poly(rr(x - 34, y - 26, x + 34, y + 18, 8), "#2b2731", 4); p.ell(x - 18, y + 22, 9, 9, "#2b2731", 3); p.ell(x + 18, y + 22, 9, 9, "#2b2731", 3); p.poly(rr(x + 12, y - 44, x + 26, y - 24, 3), "#2b2731", 3); }
};
/** the Italian tricolour on a pole (450 x 320); w = wave phase */
export const fxFlagIT = (p, w = 0) => {
  p.stroke([[34, 20], [34, 312]], 12, "#7a5a3a"); p.ell(34, 18, 12, 12, "#e6c35a", 4);
  const cols = ["#2f9a4a", "#f4f1ea", "#d23a3a"], x0 = 44, x1 = 430, y0 = 34, y1 = 234;
  const yo = (x) => 12 * Math.sin((x - x0) * 0.018 + w) * ((x - x0) / (x1 - x0));
  for (let b = 0; b < 3; b++) {
    const a = x0 + ((x1 - x0) * b) / 3, c = x0 + ((x1 - x0) * (b + 1)) / 3, top = [], bot = [];
    for (let i = 0; i <= 8; i++) { const x = a + ((c - a) * i) / 8; top.push([x, y0 + yo(x)]); bot.unshift([x, y1 + yo(x)]); }
    p.poly([...top, ...bot], cols[b], 0);
  }
  const out = []; for (let i = 0; i <= 24; i++) { const x = x0 + ((x1 - x0) * i) / 24; out.push([x, y0 + yo(x)]); }
  for (let i = 24; i >= 0; i--) { const x = x0 + ((x1 - x0) * i) / 24; out.push([x, y1 + yo(x)]); }
  p.poly(out, null, 6);
};
/** padlock (300 x 380) */
export const fxLock = (p) => {
  p.arc(150, 150, 84, 100, 180, 360, 30, "#9aa0aa"); p.arc(150, 150, 84, 100, 180, 360, 6);
  p.poly(rr(40, 150, 260, 350, 26), "#e0b040", 7);
  p.ell(150, 228, 22, 22, INK, 0); p.poly([[140, 236], [160, 236], [168, 300], [132, 300]], INK, 0);
};
/** "7 MESES" counter (900 x 420) */
export const fxMonths = (p, n = 7) => {
  p.poly(rr(20, 30, 880, 390, 30), "#2b2731", 8);
  txt(p, String(n), 450, 168, 200, "#f4cf3a", 400, "center", head);
  txt(p, n === 1 ? "MÊS PRESO" : "MESES PRESO", 450, 322, 70, "#f3ead6", 400, "center", head);
};
/** a year counter (600 x 300) */
export const fxYear = (p, y = 1911) => {
  p.poly(rr(20, 24, 580, 276, 26), "#2b2731", 8);
  txt(p, String(y), 300, 152, 170, "#f4cf3a", 400, "center", head);
};
/** a phone seen from behind, held up to film (200 x 340); flash 0..1 */
export const fxPhoneCam = (p, flash = 0) => {
  p.poly(rr(30, 20, 170, 300, 26), "#23252e", 8);
  p.ell(70, 64, 16, 16, "#0f1a33", 4); p.ell(70, 64, 7, 7, "#3a5a9a", 0);
  p.ell(110, 60, 8, 8, flash > 0 ? "#fffbe6" : "#6a6a72", 2);
  if (flash > 0) { const g = p.g; g.save(); g.globalAlpha = Math.min(1, flash); const r = g.createRadialGradient(110, 60, 4, 110, 60, 90); r.addColorStop(0, "rgba(255,255,240,1)"); r.addColorStop(1, "rgba(255,255,240,0)"); g.fillStyle = r; g.fillRect(10, 0, 190, 160); g.restore(); }
  p.dot(36, 230, 30, INK); p.dot(36, 230, 23, "#eec39d"); p.dot(164, 230, 30, INK); p.dot(164, 230, 23, "#eec39d");
};
/** the copyist's canvas on the easel (540 x 780): primed canvas, the top half already painted, charcoal lines below */
export const fxMonaCopy = (p) => {
  p.poly([[8, 8], [532, 8], [532, 772], [8, 772]], "#efe8d8", 5);
  const g = p.g; g.save(); g.beginPath(); g.rect(10, 10, 520, 380); g.clip(); monaArt(p, 10, 10, 520 / 540, 0); g.restore();
  p.stroke(crPts([[150, 420], [120, 560], [96, 760]], false, 6), 3, "#5a5048"); p.stroke(crPts([[390, 420], [430, 560], [450, 760]], false, 6), 3, "#5a5048");
  p.stroke(crPts([[230, 640], [300, 628], [380, 640]], false, 6), 3, "#5a5048");
};
/** a phone seen from the front, filming the painting (200 x 340); flash 0..1 */
export const fxPhoneScreen = (p, flash = 0) => {
  p.poly(rr(30, 20, 170, 300, 24), "#23252e", 8);
  const g = p.g; g.save(); g.beginPath(); g.rect(42, 40, 116, 240); g.clip(); g.fillStyle = "#6a2a2e"; g.fillRect(42, 40, 116, 240); monaArt(p, 58, 70, 0.155, 0); g.restore();
  p.dot(36, 236, 30, INK); p.dot(36, 236, 23, "#eec39d"); p.dot(164, 236, 30, INK); p.dot(164, 236, 23, "#eec39d");
  if (flash > 0) { g.save(); g.globalAlpha = Math.min(1, flash); const r = g.createRadialGradient(100, 60, 4, 100, 60, 100); r.addColorStop(0, "rgba(255,255,240,1)"); r.addColorStop(1, "rgba(255,255,240,0)"); g.fillStyle = r; g.fillRect(0, 0, 200, 200); g.restore(); }
};
/** a camera-flash star (200 x 200), k 0..1 */
export const fxFlash = (p, k = 1) => {
  const g = p.g; g.save(); g.globalAlpha = Math.sin(Math.PI * Math.min(1, k));
  const r = g.createRadialGradient(100, 100, 2, 100, 100, 96); r.addColorStop(0, "rgba(255,255,250,1)"); r.addColorStop(0.35, "rgba(255,250,220,0.85)"); r.addColorStop(1, "rgba(255,250,220,0)");
  g.fillStyle = r; g.fillRect(0, 0, 200, 200);
  g.strokeStyle = "rgba(255,255,255,0.95)"; g.lineCap = "round"; g.lineWidth = 7;
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4; g.beginPath(); g.moveTo(100 - Math.cos(a) * 92, 100 - Math.sin(a) * 92); g.lineTo(100 + Math.cos(a) * 92, 100 + Math.sin(a) * 92); g.stroke(); }
  g.restore();
};
