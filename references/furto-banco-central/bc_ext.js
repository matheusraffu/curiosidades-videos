// ===================================================================================================================
// Extension for "O túnel do Banco Central" (02/12/2026): the cross-section (the grass shop, the street, the bank and its
// vault, the tunnel that grows under the street), an old R$ 50 note, the counter (R$ ... MILHÕES), a 3,5 t weight,
// calendar pages, the paper (O MAIOR FURTO DA HISTÓRIA), jail bars, "Zzz", a thought cloud, a money brick.
// Appended after lag_ext.js in toonx.js (same module scope: p = Pen, txt, txtOut, rr, crPts, INK, head, serif, type).
// ===================================================================================================================
const bcK = (x) => Math.max(0, Math.min(1, x));
const bcE = (x) => 1 - (1 - bcK(x)) ** 3;
const BC_PAPER = "#f6efdd", BC_RED = "#d42a2a", BC_NOTE = "#c89a5a", BC_NOTE_D = "#8a5a2e", BC_GRASS = "#4fae4a";

/** a little brick of R$ 50 notes, 3/4 view (cx, cy = centre of the top face; s = scale) */
const bcBrick = (p, cx, cy, s = 1) => {
  const w = 70 * s, d = 26 * s, h = 26 * s;
  p.poly([[cx - w / 2, cy], [cx + w / 2, cy], [cx + w / 2 + d, cy - d * 0.6], [cx - w / 2 + d, cy - d * 0.6]], "#dcb57a", 3 * s);
  p.poly([[cx - w / 2, cy], [cx + w / 2, cy], [cx + w / 2, cy + h], [cx - w / 2, cy + h]], BC_NOTE, 3 * s);
  p.poly([[cx + w / 2, cy], [cx + w / 2 + d, cy - d * 0.6], [cx + w / 2 + d, cy + h - d * 0.6], [cx + w / 2, cy + h]], BC_NOTE_D, 3 * s);
  p.poly([[cx - 8 * s, cy], [cx + 8 * s, cy], [cx + 8 * s, cy + h], [cx - 8 * s, cy + h]], "#f4f1ea", 0);
  p.poly([[cx - 8 * s, cy], [cx + 8 * s, cy], [cx + 8 * s + d, cy - d * 0.6], [cx - 8 * s + d, cy - d * 0.6]], "#f4f1ea", 0);
};

/** the cross-section (1000 x 760). k: 0 -> 1 digs the shaft, the tunnel under the street, then up into the vault.
 *  o.label shows "≈ 80 m" over the tunnel, o.lights 0..1 lights the bulbs, o.walker (0..1) a person walking on the pavement,
 *  o.money fills the vault with bricks, o.gone empties it */
export const fxCorte = (p, k = 1, o = {}) => {
  const g = p.g;
  p.poly(rr(10, 10, 990, 750, 30), "#bfe3f6", 7);
  g.save(); p.clip(rr(14, 14, 986, 746, 28), () => {
    // soil with strata
    p.poly([[0, 300], [1000, 300], [1000, 760], [0, 760]], "#b98552", 0);
    for (const [y, c] of [[380, "#a8784a"], [470, "#9a6c40"], [600, "#8c6038"], [700, "#7e5530"]]) p.poly([[0, y], [1000, y - 8], [1000, y + 30], [0, y + 34]], c, 0);
    for (let i = 0; i < 26; i++) { const x = (i * 137) % 980 + 10, y = 330 + ((i * 89) % 400); p.ell(x, y, 7, 5, "#7a5230", 0); }
    // pavement and street
    p.poly([[0, 284], [1000, 284], [1000, 304], [0, 304]], "#8f8a86", 4);
    p.poly([[330, 286], [600, 286], [600, 302], [330, 302]], "#5c5a60", 0);
    for (let x = 350; x < 590; x += 60) p.poly([[x, 292], [x + 30, 292], [x + 30, 296], [x, 296]], "#f4f1ea", 0);
  });
  // the shop (left): pink house, green sign
  p.poly([[50, 284], [290, 284], [290, 150], [50, 150]], "#e88aa0", 6);
  p.poly([[36, 154], [304, 154], [170, 82]], "#b5563c", 6);
  p.poly(rr(70, 166, 270, 214, 8), BC_GRASS, 5);
  txt(p, "GRAMA", 170, 191, 34, "#ffffff", 900);
  p.poly([[150, 284], [190, 284], [190, 232], [150, 232]], "#7a3b2c", 4);
  for (const x of [80, 238]) p.poly([[x, 262], [x + 28, 262], [x + 28, 236], [x, 236]], "#8fd0f0", 4);
  // the bank (right): grey block, plaque
  p.poly([[640, 284], [975, 284], [975, 80], [640, 80]], "#cfd3d8", 6);
  for (let r = 0; r < 3; r++) p.poly([[660, 108 + r * 50], [955, 108 + r * 50], [955, 134 + r * 50], [660, 134 + r * 50]], "#7fa6c8", 3);
  p.poly(rr(668, 248, 948, 280, 6), "#2b2731", 4);
  txt(p, "BANCO CENTRAL", 808, 265, 28, "#f4cf3a", 900);
  // the vault (under the bank)
  p.poly([[690, 410], [930, 410], [930, 540], [690, 540]], "#9aa3ad", 7);
  txt(p, "COFRE", 810, 438, 30, "#2b2731", 900);
  const gone = o.gone ?? 0;
  if ((o.money ?? 1) > 0) for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) { if ((r * 4 + c) / 8 < gone) continue; bcBrick(p, 728 + c * 52, 486 + r * 24 - (r ? 30 : 0), 0.62); }
  // the tunnel: shaft (170, 300 -> 620), run (170 -> 760 at y 620), up (760, 620 -> 540)
  const P = [[170, 300], [170, 620], [760, 620], [760, 540]], L = [320, 590, 80], tot = L[0] + L[1] + L[2];
  let left = bcK(k) * tot; const pts = [P[0]];
  for (let i = 0; i < 3 && left > 0; i++) { const a = P[i], b = P[i + 1], u = Math.min(1, left / L[i]); pts.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); left -= L[i]; }
  p.stroke(pts, 40, INK); p.stroke(pts, 30, "#3a2618");
  if (pts.length > 2) { // wooden frames along the run
    const run = pts.slice(1); for (let x = 200; x < run[run.length - 1][0] - 10 && x < 750; x += 46) p.stroke([[x, 606], [x, 634]], 5, "#c08a5a");
  }
  const lights = o.lights ?? 0;
  if (lights > 0) for (let x = 210; x < 740; x += 46) { const on = (x - 210) / 530 < lights; if (on) { p.ell(x + 20, 612, 12, 12, "rgba(255,214,120,0.55)", 0); p.ell(x + 20, 612, 5, 5, "#ffe9a8", 0); } }
  if (k < 0.999) { const [hx, hy] = pts[pts.length - 1]; p.ell(hx, hy, 15, 15, "#f4cf3a", 4); p.stroke([[hx - 6, hy - 22], [hx + 10, hy - 34]], 5, "#7a7f88"); }
  if (o.label) {
    const kl = bcE(o.label);
    g.save(); g.globalAlpha = kl;
    p.stroke([[190, 680], [740, 680]], 6, "#ffffff"); p.poly([[178, 680], [202, 668], [202, 692]], "#ffffff", 0); p.poly([[752, 680], [728, 668], [728, 692]], "#ffffff", 0);
    p.poly(rr(370, 650, 580, 712, 20), "#f4cf3a", 5);
    txt(p, "≈ 80 m", 475, 682, 44, INK, 900);
    g.restore();
  }
  if (o.walker !== undefined) { // a little person walking past the shop, unaware
    const x = 120 + 520 * o.walker, b = Math.abs(Math.sin(o.walker * 40)) * 4;
    p.stroke([[x - 6, 282], [x - 2, 258 - b]], 6, "#2a2a34"); p.stroke([[x + 6, 282], [x + 2, 258 - b]], 6, "#2a2a34");
    p.poly(rr(x - 12, 224 - b, x + 12, 262 - b, 8), "#3a8fd8", 4); p.ell(x, 210 - b, 13, 15, "#e0b08a", 4);
  }
};

/** an old R$ 50 note (640 x 300): ochre, the "50", a jaguar spot pattern */
export const fxNota50 = (p) => {
  p.poly(rr(16, 16, 624, 284, 18), "#d9b27a", 7);
  p.poly(rr(34, 34, 606, 266, 12), "#c89a5a", 3);
  p.ell(210, 150, 92, 92, "#e8cf9e", 4);
  for (let i = 0; i < 11; i++) { const a = i * 0.57, r = 30 + (i % 3) * 18; p.ell(210 + Math.cos(a) * r, 150 + Math.sin(a) * r * 0.9, 10, 8, "#8a5a2e", 0); p.ell(210 + Math.cos(a) * r, 150 + Math.sin(a) * r * 0.9, 4, 3, "#e8cf9e", 0); }
  txt(p, "50", 470, 150, 150, "#6a3f1c", 400, "center", head);
  txt(p, "REAIS", 470, 236, 34, "#6a3f1c", 900);
  txt(p, "R$", 80, 70, 30, "#6a3f1c", 900);
};

/** the counter (920 x 340): "R$ <n> MILHÕES", n = round(164 * k) */
export const fxValor = (p, k = 1) => {
  p.poly(rr(20, 20, 900, 320, 30), "#1f6a3a", 8);
  const q = rr(40, 40, 880, 300, 20); p.stroke([...q, q[0]], 5, "#f4cf3a");
  txt(p, "R$ " + Math.round(164 * bcK(k)), 460, 140, 132, "#f4cf3a", 400, "center", head);
  txt(p, "MILHÕES", 460, 252, 74, "#ffffff", 400, "center", head);
};

/** a big iron weight (520 x 480) with "3,5 t" */
export const fxPeso = (p) => {
  p.arc(260, 150, 84, 100, 180, 360, 30, "#3a3a42");
  p.poly([[110, 150], [410, 150], [480, 440], [40, 440]], "#4a4a54", 8);
  p.poly([[132, 170], [200, 170], [150, 420], [70, 420]], "#6a6a76", 0);
  txt(p, "3,5 t", 270, 312, 120, "#f4cf3a", 400, "center", head);
};

/** a calendar page (420 x 470): top band (month) and the big line */
export const fxCalendario = (p, top = "AGOSTO", big = "SÁB", sub = "", col = BC_RED) => {
  p.poly(rr(20, 40, 400, 450, 22), "#fbf6ea", 7);
  p.poly([[20, 62], [20, 40 + 22], [42, 40], [378, 40], [400, 62], [400, 142], [20, 142]], col, 7);
  for (const x of [110, 310]) { p.ell(x, 40, 16, 16, "#d9d4c8", 5); p.stroke([[x, 20], [x, 56]], 9, "#7a7f88"); }
  txt(p, top, 210, 94, 50, "#ffffff", 900);
  txt(p, big, 210, sub ? 262 : 296, big.length > 5 ? 84 : 140, INK, 400, "center", head);
  if (sub) txt(p, sub, 210, 380, 54, "#4a4450", 900);
};

/** the paper (720 x 960) */
export const fxJornalBC = (p) => {
  p.poly([[18, 22], [702, 14], [706, 944], [14, 940]], "#f3ecdb", 7);
  txt(p, "O DIÁRIO", 360, 92, 96, INK, 800, "center", serif);
  p.stroke([[50, 150], [670, 150]], 5, INK); p.stroke([[50, 162], [670, 162]], 2, INK);
  txt(p, "FORTALEZA, 9 DE AGOSTO DE 2005", 360, 190, 26, "#4a4450", 700, "center", type);
  txt(p, "O MAIOR FURTO", 360, 272, 80, INK, 400, "center", head);
  txt(p, "DA HISTÓRIA", 360, 362, 80, BC_RED, 400, "center", head);
  txt(p, "Túnel de 80 metros leva R$ 164 milhões do Banco Central", 360, 428, 25, "#3a3440", 700, "center", serif);
  // the drawing: the tunnel under the street
  p.poly([[60, 470], [660, 470], [660, 700], [60, 700]], "#e6dcc6", 5);
  p.poly([[60, 540], [660, 540], [660, 700], [60, 700]], "#c9a47a", 0);
  p.poly([[80, 540], [200, 540], [200, 480], [80, 480]], "#e88aa0", 4);
  p.poly([[480, 540], [640, 540], [640, 470], [480, 470]], "#bfc4ca", 4);
  p.stroke([[140, 545], [140, 650], [560, 650], [560, 600]], 18, "#3a2618");
  p.poly([[520, 560], [620, 560], [620, 610], [520, 610]], "#9aa3ad", 4);
  for (let i = 0; i < 9; i++) { p.stroke([[80, 740 + i * 22], [640 - (i % 3) * 40, 740 + i * 22]], 6, "#b9b0a0"); }
};

/** jail bars (640 x 900), transparent between the bars */
export const fxGrades = (p) => {
  for (let i = 0; i < 6; i++) { const x = 50 + i * 108; p.poly([[x, 10], [x + 26, 10], [x + 26, 890], [x, 890]], "#5a5e68", 6); p.stroke([[x + 7, 30], [x + 7, 870]], 4, "#9aa0aa"); }
  for (const y of [120, 760]) p.poly([[20, y], [620, y], [620, y + 34], [20, y + 34]], "#4a4e58", 6);
};

/** a thought cloud (900 x 420) with two lines */
export const fxPensa = (p, l1 = "AH, É SÓ A", l2 = "LOJA DE GRAMA") => {
  const C = [[150, 150, 110], [300, 110, 120], [470, 100, 120], [630, 120, 115], [760, 170, 100], [700, 260, 105], [520, 290, 120], [330, 285, 115], [170, 250, 100]];
  for (const [x, y, r] of C) p.ell(x, y, r, r * 0.8, "#ffffff", 7);
  for (const [x, y, r] of C) p.ell(x, y, r, r * 0.8, "#ffffff", 0);
  p.ell(150, 360, 30, 24, "#ffffff", 6); p.ell(90, 400, 16, 13, "#ffffff", 5);
  txt(p, l1, 450, 165, 64, INK, 400, "center", head);
  txt(p, l2, 450, 250, 72, BC_GRASS, 400, "center", head);
};

/** one big brick of R$ 50 notes (520 x 360), for pops */
export const fxTijolo = (p) => { bcBrick(p, 230, 170, 3.2); };

