
// ===================================================================================================================
// Extension for "O país que não existia" (Poyais, 04/12/2026): the map of the Caribbean with Poyais on the Mosquito Coast
// (k pops the pin, o.x crosses it out), the dream city painting (domed cathedral, opera house, palms, a river of gold;
// o.x crosses it out), the 1822 guidebook, the £200.000 bond, the Bank of Poyais dollar, the land deed, a mosquito
// (wings flap with t), the Venezuelan flag. Appended after pul_ext.js in toonx.js (same module scope: p = Pen, txt,
// txtOut, rr, crPts, INK, head, serif, type, plFlag).
// ===================================================================================================================
const pyK = (x) => Math.max(0, Math.min(1, x));
const pyE = (x) => 1 - (1 - pyK(x)) ** 3;
const PY_RED = "#d42a2a", PY_PAPER = "#f6efdd", PY_GOLD = "#e8b83a";

/** a big red X over a box (x0, y0, x1, y1) */
const pyCross = (p, x0, y0, x1, y1, k = 1) => {
  const s = pyE(k); if (s <= 0) return;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hx = ((x1 - x0) / 2) * s, hy = ((y1 - y0) / 2) * s;
  p.stroke([[cx - hx, cy - hy], [cx + hx, cy + hy]], 34, INK); p.stroke([[cx + hx, cy - hy], [cx - hx, cy + hy]], 34, INK);
  p.stroke([[cx - hx, cy - hy], [cx + hx, cy + hy]], 22, PY_RED); p.stroke([[cx + hx, cy - hy], [cx - hx, cy + hy]], 22, PY_RED);
};

/** map of the Caribbean (760 x 760): Mexico and Central America, Cuba, South America; k 0..1 pops the POYAIS pin on the
 *  Mosquito Coast; o.x 0..1 crosses it out; o.route 0..1 draws the dashed route coming in from the Atlantic (top right) */
export const fxMapaPoyais = (p, k = 1, o = {}) => {
  p.poly(rr(10, 10, 750, 750, 30), "#bfe3f6", 7);
  const g = p.g; g.save(); g.beginPath(); g.rect(14, 14, 732, 732); g.clip();
  const CA = [[-20, 150], [70, 160], [150, 190], [190, 250], [200, 330], [236, 380], [292, 392], [318, 340], [352, 300], [398, 296], [404, 346],
    [372, 392], [430, 402], [500, 404], [540, 430], [530, 480], [560, 540], [600, 600], [640, 660], [620, 700], [574, 668], [520, 640], [470, 590],
    [420, 560], [360, 530], [300, 520], [240, 500], [170, 450], [100, 400], [40, 360], [-20, 340]];
  p.poly(crPts(CA, true, 6), "#e9d9a6", 7);
  p.poly(crPts([[560, 790], [600, 700], [660, 664], [790, 640], [790, 790]], true, 6), "#e9d9a6", 7);
  p.poly(crPts([[430, 186], [520, 170], [610, 196], [680, 232], [640, 244], [560, 222], [480, 214]], true, 6), "#e9d9a6", 6);
  p.poly(crPts([[690, 262], [740, 256], [770, 280], [720, 290]], true, 6), "#e9d9a6", 5);
  p.poly(crPts([[600, 300], [640, 296], [650, 312], [610, 316]], true, 6), "#e9d9a6", 4);
  g.restore();
  txt(p, "MAR DO CARIBE", 590, 380, 34, "#2f6f9f", 900);
  txt(p, "AMÉRICA CENTRAL", 300, 600, 36, "#6a5a3a", 900);
  const kr = o.route ?? 0;
  if (kr > 0) {
    const R = [[760, 120], [700, 260], [640, 360], [580, 420], [548, 452]], n = Math.max(2, Math.round(2 + kr * 40));
    const pts = crPts(R, false, 10), m = Math.max(2, Math.round(pts.length * pyK(kr)));
    g.save(); g.setLineDash([18, 14]); p.stroke(pts.slice(0, m), 8, "#1f3f7a"); g.restore();
  }
  if (k > 0) {
    const s = pyE(k), x = 540, y = 452;
    p.ell(x, y, 78 * s, 60 * s, null, 8); g.save(); g.strokeStyle = PY_RED; g.lineWidth = 9; g.beginPath(); g.ellipse(x, y, 78 * s, 60 * s, 0, 0, Math.PI * 2); g.stroke(); g.restore();
    p.poly([[x, y], [x - 22 * s, y - 46 * s], [x + 22 * s, y - 46 * s]], PY_RED, 5); p.ell(x, y - 54 * s, 28 * s, 28 * s, PY_RED, 5); p.ell(x, y - 54 * s, 10 * s, 10 * s, "#ffffff", 0);
    if (k > 0.5) txtOut(p, "POYAIS", 520, 520 + 0 * s, 74, "#ffe07a", INK, 12);
  }
  if ((o.x ?? 0) > 0) pyCross(p, 420, 360, 660, 590, o.x);
};

/** the dream city (900 x 660): a framed painting of St Joseph, capital of Poyais: domed cathedral, opera house with columns,
 *  palms, a river with gold, the sun. o.frame draws the gilt frame (default on); o.x 0..1 crosses it out; o.glint 0..1 sparkles */
export const fxCidade = (p, o = {}) => {
  const g = p.g, fr = o.frame ?? true, x0 = fr ? 46 : 0, y0 = fr ? 46 : 0, x1 = fr ? 854 : 900, y1 = fr ? 614 : 660;
  if (fr) { p.poly(rr(8, 8, 892, 652, 18), "#b88a3a", 8); p.poly(rr(26, 26, 874, 634, 10), "#e0b24a", 5); }
  g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
  const sky = g.createLinearGradient(0, y0, 0, y1); sky.addColorStop(0, "#7fc4f0"); sky.addColorStop(0.55, "#ffe2a8"); sky.addColorStop(1, "#ffd08a");
  g.fillStyle = sky; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  p.ell(730, 150, 56, 56, "#fff3b0", 5);
  for (const [cx, cy, r, c] of [[160, 470, 260, "#7fb85a"], [520, 480, 300, "#6aa84f"], [820, 470, 220, "#7fb85a"]]) p.ell(cx, cy, r, 120, c, 6);
  // the opera house (right): steps, columns, pediment
  p.poly([[520, 470], [800, 470], [800, 330], [520, 330]], "#f6efe0", 6);
  p.poly([[500, 334], [820, 334], [660, 250]], "#f0e2c4", 6);
  for (let i = 0; i < 6; i++) { const x = 545 + i * 46; p.poly([[x, 466], [x + 18, 466], [x + 18, 346], [x, 346]], "#ffffff", 4); }
  txt(p, "ÓPERA", 660, 306, 30, "#8a5a2a", 900);
  p.poly([[500, 470], [820, 470], [830, 490], [490, 490]], "#e2d3b0", 5);
  // the cathedral (left): body, two towers, golden dome with a cross
  p.poly([[130, 480], [400, 480], [400, 330], [130, 330]], "#fbf6ea", 6);
  for (const x of [130, 360]) { p.poly([[x, 330], [x + 40, 330], [x + 40, 220], [x, 220]], "#fbf6ea", 6); p.poly([[x - 6, 222], [x + 46, 222], [x + 20, 170]], "#c8392f", 5); }
  p.ell(265, 330, 96, 96, PY_GOLD, 6, 180, 360);
  p.stroke([[265, 234], [265, 190]], 8, INK); p.stroke([[248, 206], [282, 206]], 8, INK);
  p.poly(rr(240, 400, 290, 480, 24), "#8a5a3a", 5);
  for (const x of [170, 330]) p.poly(rr(x, 380, x + 30, 430, 14), "#7fc4f0", 4);
  // palms
  const palm = (x, y, h) => {
    p.stroke(crPts([[x, y], [x + 8, y - h * 0.5], [x - 4, y - h]], false, 6), 14, "#8a6a3a");
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, ex = x - 4 + Math.cos(a) * 70, ey = y - h + Math.sin(a) * 30 + 16;
      p.poly(crPts([[x - 4, y - h], [(x - 4 + ex) / 2, Math.min(ey, y - h) - 18], [ex, ey], [(x - 4 + ex) / 2, Math.min(ey, y - h) + 4]], true, 5), "#3f9a4a", 4); }
  };
  palm(70, 560, 230); palm(450, 540, 180); palm(860, 560, 220);
  // the river of gold
  const RV = [[x0 - 10, 560], [200, 540], [420, 590], [640, 550], [x1 + 10, 580], [x1 + 10, y1 + 10], [x0 - 10, y1 + 10]];
  p.poly(crPts(RV, true, 6), "#4aa3d8", 6);
  const gl = o.glint ?? 0.5;
  for (let i = 0; i < 14; i++) { const x = 90 + i * 55 + (i % 3) * 10, y = 600 + ((i * 37) % 40); const r = 7 + 4 * Math.sin(i * 1.7 + gl * 6);
    p.ell(x, y, r * 1.3, r, "#ffd84a", 3); }
  g.restore();
  if ((o.x ?? 0) > 0) pyCross(p, 150, 110, 750, 550, o.x);
};

/** the 1822 guidebook (560 x 760) */
export const fxGuia = (p) => {
  p.poly(rr(26, 20, 540, 744, 16), "#2f5f4a", 8);
  p.poly([[26, 36], [70, 36], [70, 728], [26, 728]], "#244a3a", 0); p.stroke([[70, 26], [70, 738]], 5, INK);
  p.poly(rr(96, 60, 512, 704, 10), null, 0); const g = p.g; g.save(); g.strokeStyle = PY_GOLD; g.lineWidth = 6; g.strokeRect(96, 60, 416, 644); g.lineWidth = 2; g.strokeRect(108, 72, 392, 620); g.restore();
  txt(p, "SKETCH OF THE", 304, 136, 34, "#f3e3b0", 700, "center", serif);
  txt(p, "MOSQUITO SHORE", 304, 182, 40, "#f3e3b0", 700, "center", serif);
  txt(p, "POYAIS", 304, 300, 104, PY_GOLD, 400, "center", head);
  // a palm emblem
  p.stroke([[304, 560], [310, 430]], 12, "#c9a24a");
  for (let i = 0; i < 6; i++) { const a = Math.PI + (i / 5) * Math.PI; p.stroke(crPts([[310, 430], [310 + Math.cos(a) * 40, 430 + Math.sin(a) * 30 - 10], [310 + Math.cos(a) * 80, 430 + Math.sin(a) * 50 + 20]], false, 5), 10, "#c9a24a"); }
  txt(p, "1822", 304, 640, 56, "#f3e3b0", 400, "center", head);
};

/** the Poyais bond (900 x 600): £200.000 at 6%, London 1822, a red seal */
export const fxTitulo = (p) => {
  p.poly(rr(14, 14, 886, 586, 10), PY_PAPER, 7);
  const g = p.g; g.save(); g.strokeStyle = "#2f5f4a"; g.lineWidth = 10; g.strokeRect(44, 44, 812, 512); g.lineWidth = 3; g.strokeRect(62, 62, 776, 476); g.restore();
  for (const [x, y] of [[44, 44], [856, 44], [44, 556], [856, 556]]) p.ell(x, y, 22, 22, "#2f5f4a", 5);
  txt(p, "EMPRÉSTIMO DE POYAIS", 450, 128, 50, "#2f5f4a", 400, "center", head);
  txt(p, "£ 200.000", 450, 280, 150, INK, 400, "center", head);
  txt(p, "JUROS DE 6% · LONDRES, 1822", 450, 400, 34, "#4a4450", 700, "center", type);
  p.ell(740, 470, 62, 62, "#b8242c", 6); p.ell(740, 470, 40, 40, "#9a1a22", 0); txt(p, "P", 740, 474, 50, "#f3c0b0", 400, "center", head);
  p.stroke(crPts([[120, 490], [180, 470], [240, 500], [300, 470], [350, 492]], false, 6), 5, "#2a2a6a");
};

/** a Bank of Poyais dollar (820 x 420) */
export const fxNotaPoyais = (p) => {
  p.poly(rr(10, 10, 810, 410, 18), "#e6efd2", 7);
  const g = p.g; g.save(); g.strokeStyle = "#3f6a4a"; g.lineWidth = 8; g.strokeRect(36, 36, 748, 348); g.lineWidth = 2; g.strokeRect(50, 50, 720, 320); g.restore();
  for (let i = 0; i < 9; i++) p.stroke([[60, 80 + i * 32], [760, 80 + i * 32]], 2, "rgba(63,106,74,0.18)");
  txt(p, "BANK OF POYAIS", 410, 92, 46, "#2f5a3a", 700, "center", serif);
  p.ell(410, 228, 110, 92, "#d6e4c0", 6);
  // the vignette: a palm and a sailing ship
  p.stroke([[380, 300], [388, 200]], 9, "#3f6a4a");
  for (let i = 0; i < 5; i++) { const a = Math.PI + (i / 4) * Math.PI; p.stroke([[388, 200], [388 + Math.cos(a) * 52, 210 + Math.sin(a) * 30 + 14]], 8, "#3f6a4a"); }
  p.poly([[420, 288], [490, 288], [480, 304], [430, 304]], "#3f6a4a", 3); p.stroke([[455, 288], [455, 222]], 4, "#3f6a4a"); p.poly([[458, 226], [490, 280], [458, 280]], "#f6f3e6", 3);
  txt(p, "ONE DOLLAR", 410, 348, 40, "#2f5a3a", 400, "center", head);
  for (const [x, y] of [[110, 120], [710, 120], [110, 300], [710, 300]]) { p.ell(x, y, 46, 46, "#f6f3e6", 5); txt(p, "1", x, y + 4, 60, "#2f5a3a", 400, "center", head); }
};

/** the land deed (700 x 520): 100 acres in Poyais for just £11 */
export const fxTerra = (p) => {
  p.poly([[16, 22], [684, 12], [690, 506], [10, 500]], PY_PAPER, 7);
  txt(p, "TERRA EM POYAIS", 350, 82, 54, "#2f5f4a", 400, "center", head);
  p.stroke([[60, 124], [640, 124]], 4, INK);
  p.poly(rr(60, 150, 300, 440, 10), "#bfe3a0", 5);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) p.stroke([[60 + i * 60, 150], [60 + i * 60, 440]], 2, "rgba(60,90,40,0.35)");
  for (const [x, y] of [[120, 250], [230, 330], [150, 390]]) { p.stroke([[x, y + 30], [x, y - 10]], 6, "#8a6a3a"); p.ell(x, y - 18, 30, 16, "#3f9a4a", 4); }
  txt(p, "100", 480, 220, 120, INK, 400, "center", head);
  txt(p, "ACRES", 480, 300, 48, INK, 400, "center", head);
  txtOut(p, "SÓ £ 11", 480, 400, 66, "#ffe07a", PY_RED, 12);
};

/** a mosquito (360 x 300), t flaps the wings */
export const fxMosquito = (p, t = 0) => {
  const g = p.g, f = Math.sin(t * 40);
  g.save(); g.globalAlpha = 0.55;
  p.ell(170, 110 - 20 * f, 70, 34, "#e8f4ff", 4, 0, 360, -30 - 25 * f); p.ell(210, 110 - 20 * f, 70, 34, "#e8f4ff", 4, 0, 360, 30 + 25 * f);
  g.restore();
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.stroke(crPts([[190 + s * 10, 170], [190 + s * (40 + i * 24), 200 + i * 10], [190 + s * (60 + i * 30), 270]], false, 5), 5, INK);
  p.ell(150, 168, 70, 26, "#8a6a5a", 6, 0, 360, -12);
  for (let i = 0; i < 4; i++) p.stroke([[110 + i * 22, 150 + i * 4], [104 + i * 22, 186 + i * 3]], 5, "#5a3a2a");
  p.ell(236, 160, 34, 30, "#7a5a4a", 6);
  p.ell(262, 150, 24, 24, "#5a3a3a", 5); p.ell(268, 144, 7, 7, "#ffffff", 0); p.ell(270, 145, 3.5, 3.5, INK, 0);
  p.stroke([[282, 160], [344, 196]], 5, INK);
};

/** the Venezuelan flag (450 x 320), waving */
export const fxFlagVE = (p, w = 0) => plFlag(p, w, ["#f4cf3a", "#1f4fa8", "#d42a2a"], false);

/** a ribbon banner like fxRibbon (1000 x 320), but the word is sized to fit the band */
export const fxFaixa = (p, s = "OURO!", fill = "#f4cf3a", ink = "#1f6a3a") => {
  p.poly([[20, 90], [130, 90], [100, 160], [130, 230], [20, 230], [60, 160]], shade(fill, 0.75), 6);
  p.poly([[980, 90], [870, 90], [900, 160], [870, 230], [980, 230], [940, 160]], shade(fill, 0.75), 6);
  p.poly([[100, 50], [900, 50], [900, 270], [100, 270]], fill, 7);
  const g = p.g; let size = 140; g.save(); g.font = `900 ${size}px 'Nunito Sans', sans-serif`; const w = g.measureText(s).width; g.restore();
  if (w > 730) size = Math.floor((size * 730) / w);
  txt(p, s, 500, 164, size, ink, 900);
};

/** Europe (900 x 700): Britain with LONDRES, the continent with PARIS; k 0..1 draws the dashed hop London -> Paris */
export const fxMapaEuropa = (p, k = 0) => {
  p.poly(rr(16, 16, 884, 684, 18), "#bfe0f0", 6);
  const g = p.g; g.save(); g.beginPath(); g.rect(20, 20, 860, 660); g.clip();
  p.poly(crPts([[380, 330], [470, 300], [560, 220], [700, 150], [900, 140], [900, 700], [420, 700], [330, 610], [300, 520], [350, 450]], true, 6), "#eadcb5", 6);
  p.poly(crPts([[240, 100], [300, 120], [322, 220], [356, 330], [336, 410], [250, 424], [232, 360], [196, 300], [220, 220], [198, 160]], true, 6), "#eadcb5", 6);
  p.poly(crPts([[110, 220], [176, 206], [192, 290], [128, 312]], true, 6), "#eadcb5", 5);
  g.restore();
  const L = [300, 360], Pa = [470, 480];
  const pts = []; for (let i = 0; i <= 30; i++) { const s = i / 30; pts.push([L[0] + (Pa[0] - L[0]) * s + 40 * Math.sin(Math.PI * s), L[1] + (Pa[1] - L[1]) * s]); }
  const n = Math.round(30 * pyK(k));
  if (n > 0) { g.save(); g.setLineDash([20, 14]); p.stroke(pts.slice(0, n + 1), 9, PY_RED); g.restore(); }
  p.ell(L[0], L[1], 16, 16, "#1f2c52", 5); p.ell(Pa[0], Pa[1], 16, 16, PY_RED, 5);
  txt(p, "LONDRES", L[0] - 10, L[1] - 50, 46, INK, 400, "center", head);
  txt(p, "PARIS", Pa[0] + 20, Pa[1] + 54, 46, PY_RED, 400, "center", head);
  txt(p, "EUROPA", 680, 300, 64, "#6a5a3a", 400, "center", head);
};
