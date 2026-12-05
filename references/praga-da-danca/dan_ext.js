
// ===================================================================================================================
// Extension for "A praga da dança" (Estrasburgo, 1518; 05/12/2026): a loaf of bread (o.mold dark spots, o.x red X), the
// window seen from inside (shutters open with k, the middle is see-through), notes crossed out (SEM MÚSICA), the
// prescription (RECEITA, k writes the lines), the council's decree (PROIBIDO), a little pipe, a purse of coins, a hot
// sun with a face, a brain (the head). Appended after emu_ext.js in toonx.js (same module scope: p = Pen, txt, txtOut,
// rr, crPts, INK, head, serif, type).
// ===================================================================================================================
const dnK = (x) => Math.max(0, Math.min(1, x));
const DN_PAPER = "#f6efdc", DN_RED = "#c8242c", DN_BROWN = "#6a3a1e";

/** a round loaf (600 x 360); o.mold 0..1 shows dark mould spots, o.x crosses it out */
export const fxPao = (p, o = {}) => {
  p.ell(300, 330, 230, 22, "rgba(40,20,30,0.25)", 0);
  p.poly(crPts([[70, 250], [90, 150], [180, 80], [300, 62], [420, 80], [510, 150], [530, 250], [480, 310], [300, 326], [120, 310]], true, 8), "#d9944a", 8);
  p.poly(crPts([[120, 200], [170, 120], [300, 92], [430, 120], [480, 200], [430, 170], [300, 150], [170, 170]], true, 6), "#e9b06a", 0);
  for (const x of [200, 300, 400]) p.stroke(crPts([[x - 40, 210], [x, 130], [x + 40, 210]], false, 6), 9, "#a8642a");
  const m = dnK(o.mold ?? 0);
  if (m > 0) for (const [x, y, r] of [[160, 220, 26], [250, 260, 18], [340, 200, 30], [420, 250, 22], [220, 160, 16], [380, 140, 14], [300, 290, 15]].slice(0, Math.ceil(7 * m))) {
    p.ell(x, y, r, r * 0.8, "#4a5a2a", 0); p.ell(x + 3, y + 2, r * 0.6, r * 0.45, "#2a2a1e", 0); p.dot(x - r * 0.4, y - r * 0.3, r * 0.22, "#8a9a4a");
  }
  if (o.x) { p.stroke([[110, 60], [490, 320]], 34, INK); p.stroke([[110, 60], [490, 320]], 22, DN_RED); p.stroke([[490, 60], [110, 320]], 34, INK); p.stroke([[490, 60], [110, 320]], 22, DN_RED); }
};

/** the window from inside (540 x 960, meant to cover the frame): a thick wooden frame and two shutters that swing open
 *  with k (0 shut .. 1 open); the middle stays clear so the street shows through */
export const fxJanela = (p, k = 1) => {
  const g = p.g, kk = dnK(k), wood = "#8a5a32", dark = "#5a3a1e";
  g.save();
  // the wall around the window
  g.fillStyle = "#e9dcc0"; g.beginPath(); g.rect(0, 0, 540, 960); g.rect(70, 150, 400, 640); g.fill("evenodd");
  g.restore();
  p.poly([[70, 150], [470, 150], [470, 790], [70, 790]], null, 10);
  for (const [x0, x1] of [[40, 70], [470, 500]]) p.poly([[x0, 120], [x1, 120], [x1, 820], [x0, 820]], wood, 8);
  p.poly([[40, 110], [500, 110], [500, 150], [40, 150]], wood, 8);
  p.poly([[20, 790], [520, 790], [530, 850], [10, 850]], wood, 8);
  // shutters: each one turns about its outer hinge; seen from inside, an open one is a thin slab against the wall
  for (const s of [-1, 1]) {
    const hinge = s < 0 ? 70 : 470, w = 200 * (1 - 0.92 * kk), x1 = hinge - s * w;
    p.poly([[hinge, 150], [x1, 150 + 26 * kk], [x1, 790 - 26 * kk], [hinge, 790]], "#a86a3a", 7);
    if (w > 40) for (let i = 1; i < 6; i++) { const y = 150 + (640 * i) / 6; p.stroke([[hinge - s * 8, y], [x1 + s * 8, y + (y < 470 ? 8 : -8) * kk]], 5, dark); }
  }
  // a flower pot on the sill
  p.poly([[96, 790], [176, 790], [166, 742], [106, 742]], "#c2643a", 6);
  for (const [x, y, c] of [[120, 720, "#e2455a"], [146, 708, "#f4cf3a"], [166, 726, "#e2455a"]]) { p.stroke([[x, y + 10], [x, 748]], 5, "#3f7a3a"); p.ell(x, y, 16, 16, c, 5); }
};

/** two notes under a red no-sign (400 x 400) */
export const fxSemMusica = (p) => {
  p.ell(200, 200, 178, 178, "#ffffff", 10);
  const g = p.g; g.save(); g.translate(78, 70); g.scale(1.1, 1.1); fxNote(p, 1, "#1f2a44"); g.restore();
  p.ell(200, 200, 150, 150, null, 0);
  p.arc(200, 200, 160, 160, 0, 360, 34, DN_RED);
  p.stroke([[88, 88], [312, 312]], 34, DN_RED);
};

/** the physicians' prescription (720 x 960): k 0..1 writes the lines */
export const fxReceita = (p, k = 1) => {
  p.poly([[20, 18], [700, 12], [706, 944], [14, 948]], DN_PAPER, 7);
  p.ell(360, 92, 56, 56, "#2f6a5a", 5); p.stroke([[360, 62], [360, 122]], 16, "#f6efdc"); p.stroke([[330, 92], [390, 92]], 16, "#f6efdc");
  txt(p, "RECEITA", 360, 210, 96, INK, 400, "center", head);
  p.stroke([[60, 262], [660, 262]], 4, INK);
  const L = [["Paciente:", 0], ["a cidade", 1], ["Diagnóstico:", 0], ["sangue quente", 1], ["Remédio:", 0]];
  const shown = Math.round(L.length * dnK(k));
  L.slice(0, shown).forEach(([s, kind], i) => txt(p, s, kind ? 130 : 80, 340 + i * 82, kind ? 58 : 44, kind ? "#1f3f7a" : "#6a6070", 700, "left", kind ? serif : type));
  p.stroke([[400, 880], [650, 880]], 4, INK);
  if (k >= 1) p.stroke(crPts([[410, 862], [440, 826], [462, 870], [490, 830], [512, 868], [560, 840], [600, 856]], false, 6), 5, "#1f3f7a");
};

/** the council's decree (720 x 960) */
export const fxDecreto = (p, k = 1) => {
  p.poly([[20, 18], [700, 12], [706, 944], [14, 948]], DN_PAPER, 7);
  txt(p, "CONSELHO DA CIDADE", 360, 90, 38, "#4a4450", 800, "center", serif);
  p.stroke([[60, 128], [660, 128]], 4, INK);
  txt(p, "DECRETO", 360, 210, 100, INK, 400, "center", head);
  txt(p, "1518", 360, 284, 44, "#4a4450", 700, "center", type);
  const L = [["Fica PROIBIDO", 1], ["dançar e tocar", 2], ["música em público.", 2]];
  const shown = Math.round(L.length * dnK(k));
  L.slice(0, shown).forEach(([s, kind], i) => txt(p, s, 360, 410 + i * 78, kind === 1 ? 62 : 50, kind === 1 ? DN_RED : INK, 700, "center", type));
  p.ell(560, 820, 70, 70, DN_RED, 6); p.ell(560, 820, 50, 50, "#a81c22", 0); { const st = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 14 : 34; st.push([560 + r * Math.cos(a), 820 + r * Math.sin(a)]); } p.poly(st, "#f4cf3a", 0); }
  p.stroke([[110, 860], [400, 860]], 4, INK);
};

/** a wooden pipe (300 x 80), mouth end on the left */
export const fxFlauta = (p) => {
  p.poly([[16, 30], [250, 22], [286, 12], [290, 68], [250, 58], [16, 50]], "#b07a42", 6);
  for (const x of [90, 125, 160, 195]) p.dot(x, 40, 7, INK);
};

/** a purse spilling coins (400 x 300) */
export const fxMoedas = (p) => {
  p.poly(crPts([[120, 120], [80, 230], [140, 280], [260, 280], [300, 220], [250, 120]], true, 6), "#8a5a32", 7);
  p.stroke([[130, 118], [250, 118]], 12, "#5a3a1e");
  for (const [x, y] of [[300, 262], [340, 250], [322, 226], [360, 270], [280, 236]]) { p.ell(x, y, 30, 22, "#f4cf3a", 6); p.ell(x, y, 16, 11, "#e2b02a", 0); }
};

/** a hot sun with a sweaty face (400 x 400) */
export const fxSol = (p, t = 0) => {
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + t * 0.6, r0 = 120, r1 = 178 + 10 * Math.sin(t * 6 + i);
    p.poly([[200 + Math.cos(a - 0.12) * r0, 200 + Math.sin(a - 0.12) * r0], [200 + Math.cos(a) * r1, 200 + Math.sin(a) * r1], [200 + Math.cos(a + 0.12) * r0, 200 + Math.sin(a + 0.12) * r0]], "#f4a020", 6); }
  p.ell(200, 200, 118, 118, "#f9cf3a", 8);
  p.arc(160, 186, 18, 12, 200, 340, 7); p.arc(240, 186, 18, 12, 200, 340, 7);
  p.ell(200, 246, 26, 18, "#7a2a2a", 6);
  p.poly(crPts([[290, 150], [302, 176], [290, 190], [278, 176]], true, 4), "#9fd8f4", 4);
};

/** a pink brain (400 x 320), the head */
export const fxCerebro = (p) => {
  p.poly(crPts([[60, 170], [80, 90], [160, 50], [250, 50], [330, 80], [360, 160], [330, 230], [250, 262], [150, 262], [80, 230]], true, 8), "#f2a6b8", 8);
  for (const L of [[[120, 100], [150, 140], [120, 180]], [[200, 70], [190, 120], [220, 160], [200, 210]], [[280, 90], [260, 140], [300, 180]], [[150, 220], [200, 240], [250, 220]], [[310, 200], [280, 230]]])
    p.stroke(crPts(L, false, 6), 7, "#c86a84");
  p.stroke([[190, 262], [200, 300], [230, 300]], 22, INK); p.stroke([[190, 262], [200, 300], [230, 300]], 12, "#e88aa0");
};
