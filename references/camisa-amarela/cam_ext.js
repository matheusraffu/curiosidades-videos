// ===================================================================================================================
// Extension for "A camisa amarela" (30/11/2026): the Uruguay and Sweden flags (waving, on a pole), a football shirt
// icon (any colours, optional red X), the winning kit sketch that colours itself in, the four colour swatches, the 1953
// contest front page and the border map (Brasil | Uruguai, the pin at Jaguarão). Appended after dom_ext.js in toonx.js
// (same module scope: Pen API, txt, txtOut, rr, crPts, head, serif, type, textLines, INK).
// ===================================================================================================================
const caK = (x) => Math.max(0, Math.min(1, x));
const caEase = (x) => 1 - (1 - caK(x)) ** 3;
/** a waving cloth between x0..x1, y0..y1: at(u, v) -> canvas point, quad(...) fills a (u, v) rectangle */
const caWave = (x0, x1, y0, y1, w) => {
  const yo = (x) => 12 * Math.sin((x - x0) * 0.018 + w) * ((x - x0) / (x1 - x0));
  const at = (u, v) => { const X = x0 + (x1 - x0) * u; return [X, y0 + (y1 - y0) * v + yo(X)]; };
  const quad = (p, u0, u1, v0, v1, col, ol = 0) => {
    const top = [], bot = [];
    for (let i = 0; i <= 14; i++) { const u = u0 + ((u1 - u0) * i) / 14; top.push(at(u, v0)); bot.unshift(at(u, v1)); }
    p.poly([...top, ...bot], col, ol);
  };
  return { at, quad };
};
/** the Sun of May (Uruguay): rays and a little face */
const caSun = (p, cx, cy, r) => {
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8, r1 = r * 0.95, r2 = r * (i % 2 ? 1.5 : 1.8);
    p.poly([[cx + Math.cos(a - 0.14) * r1, cy + Math.sin(a - 0.14) * r1], [cx + Math.cos(a) * r2, cy + Math.sin(a) * r2], [cx + Math.cos(a + 0.14) * r1, cy + Math.sin(a + 0.14) * r1]], "#f4c43a", 0);
  }
  p.ell(cx, cy, r, r, "#f4c43a", Math.max(2, r * 0.1));
  p.dot(cx - r * 0.33, cy - r * 0.15, r * 0.11, "#a8691a"); p.dot(cx + r * 0.33, cy - r * 0.15, r * 0.11, "#a8691a");
  p.arc(cx, cy + r * 0.12, r * 0.36, r * 0.28, 25, 155, Math.max(2, r * 0.09), "#a8691a");
};
const UY_BLUE = "#2f6cc4", SE_BLUE = "#2a62b8", SE_YEL = "#f6cc2a";
const caUY = (p, F, ol) => {
  F.quad(p, 0, 1, 0, 1, "#ffffff", 0);
  for (const i of [1, 3, 5, 7]) F.quad(p, i < 5 ? 0.3 : 0, 1, i / 9, (i + 1) / 9, UY_BLUE, 0);
  const [sx, sy] = F.at(0.15, 0.275); caSun(p, sx, sy, 21);
  F.quad(p, 0, 1, 0, 1, null, ol);
};
const caSE = (p, F, ol) => {
  F.quad(p, 0, 1, 0, 1, SE_BLUE, 0);
  F.quad(p, 0.31, 0.44, 0, 1, SE_YEL, 0);
  F.quad(p, 0, 1, 0.4, 0.6, SE_YEL, 0);
  F.quad(p, 0, 1, 0, 1, null, ol);
};
/** the Uruguay flag waving on a pole (450 x 320); w = wave phase */
export const fxFlagUY = (p, w = 0) => { p.stroke([[34, 20], [34, 312]], 12, "#7a5a3a"); caUY(p, caWave(44, 430, 34, 234, w), 6); };
/** the Swedish flag waving on a pole (450 x 320) */
export const fxFlagSE = (p, w = 0) => { p.stroke([[34, 20], [34, 312]], 12, "#7a5a3a"); caSE(p, caWave(44, 430, 34, 234, w), 6); };
/** a little hand flag (no pole stick at the bottom: the hand holds it), 450 x 320 */
export const fxFlagUYhand = (p, w = 0) => { p.stroke([[34, 20], [34, 300]], 12, "#7a5a3a"); caUY(p, caWave(44, 430, 34, 234, w), 6); };

/** a football shirt (400 x 400): o = { shirt, collar, cuffs, num, numCol }; x 0..1 crosses it out in red */
export const fxShirt = (p, o = {}, x = 0) => {
  const S = o.shirt ?? "#f4f1ea", C = o.collar ?? "#2350b8";
  p.poly([[130, 62], [168, 46], [200, 74], [232, 46], [270, 62], [358, 112], [326, 182], [290, 162], [292, 362], [108, 362], [110, 162], [74, 182], [42, 112]], S, 7);
  p.poly([[358, 112], [326, 182], [306, 172], [338, 104]], o.cuffs ?? C, 4);
  p.poly([[42, 112], [74, 182], [94, 172], [62, 104]], o.cuffs ?? C, 4);
  p.poly([[168, 46], [200, 104], [232, 46], [218, 44], [200, 80], [182, 44]], C, 4);
  p.stroke([[200, 104], [200, 120]], 3, "rgba(36,23,38,0.35)");
  if (o.num != null) txtOut(p, String(o.num), 200, 246, 118, o.numCol ?? C, INK, 8);
  if (x > 0) {
    const k = caEase(x), g = p.g; g.save(); g.lineCap = "round";
    p.stroke([[76, 76], [76 + 248 * Math.min(1, k * 2), 76 + 268 * Math.min(1, k * 2)]], 30, "#d42a2a");
    if (k > 0.5) p.stroke([[324, 76], [324 - 248 * (k * 2 - 1), 76 + 268 * (k * 2 - 1)]], 30, "#d42a2a");
    g.restore();
  }
};

/** the winning sketch (720 x 960): pencil outline of the kit on squared paper; k = [shirt, collar+cuffs, shorts, socks] 0..1 colour it in */
export const fxKit = (p, k = [1, 1, 1, 1]) => {
  const g = p.g;
  p.poly([[18, 24], [702, 14], [708, 946], [12, 938]], "#fbf7ea", 6);
  g.save(); g.strokeStyle = "rgba(110,140,190,0.18)"; g.lineWidth = 2;
  for (let y = 150; y < 920; y += 38) { g.beginPath(); g.moveTo(34, y); g.lineTo(688, y); g.stroke(); }
  g.restore();
  txt(p, "NOVA CAMISA", 360, 92, 70, "#3a3440", 400, "center", head);
  p.stroke([[200, 136], [520, 136]], 4, "#3a3440");
  const fill = (pts, col, kk) => {
    if (kk > 0) { g.save(); g.globalAlpha = caK(kk); p.poly(pts, col, 0); g.restore(); }
    p.poly(pts, null, 5);
  };
  // the shirt
  fill([[252, 176], [302, 158], [360, 196], [418, 158], [468, 176], [590, 252], [546, 334], [496, 304], [496, 520], [224, 520], [224, 304], [174, 334], [130, 252]], "#f4cf3a", k[0]);
  fill([[590, 252], [546, 334], [524, 322], [566, 242]], "#1f8a4a", k[1]);
  fill([[130, 252], [174, 334], [196, 322], [154, 242]], "#1f8a4a", k[1]);
  fill([[302, 158], [360, 222], [418, 158], [402, 152], [360, 196], [318, 152]], "#1f8a4a", k[1]);
  // the shorts (white side stripe) and the socks
  fill([[236, 560], [484, 560], [506, 722], [384, 722], [360, 642], [336, 722], [214, 722]], "#2350b8", k[2]);
  if (k[2] > 0.6) { g.save(); g.globalAlpha = caK((k[2] - 0.6) / 0.4); p.stroke([[226, 580], [218, 712]], 10, "#ffffff"); p.stroke([[494, 580], [502, 712]], 10, "#ffffff"); g.restore(); }
  fill([[246, 760], [322, 760], [318, 876], [338, 902], [240, 904], [242, 870]], "#ffffff", k[3]);
  fill([[398, 760], [474, 760], [478, 870], [480, 904], [382, 902], [402, 876]], "#ffffff", k[3]);
  if (k[3] > 0.5) { g.save(); g.globalAlpha = caK((k[3] - 0.5) / 0.5); for (const x0 of [246, 398]) { p.poly([[x0, 760], [x0 + 76, 760], [x0 + 76, 778], [x0, 778]], "#1f8a4a", 3); p.poly([[x0, 778], [x0 + 76, 778], [x0 + 76, 792], [x0, 792]], "#f4cf3a", 3); } g.restore(); }
  // pencil hatching where it is still uncoloured
  if (k[0] < 1) { g.save(); g.globalAlpha = 0.25 * (1 - caK(k[0])); for (let i = 0; i < 9; i++) p.stroke([[250 + i * 26, 500], [290 + i * 26, 330]], 3, "#5a5a66"); g.restore(); }
};

/** the four colours of the flag as paint blobs (900 x 300); k 0..1 pops them in one after another */
export const fxColors = (p, k = 1) => {
  const cols = [["#1f9a4a", "VERDE"], ["#f4d23a", "AMARELO"], ["#2a4fa8", "AZUL"], ["#ffffff", "BRANCO"]];
  cols.forEach(([c, n], i) => {
    const kk = caK(k * 4.2 - i * 1.05);
    if (kk <= 0) return;
    const x = 118 + i * 221, s = 0.35 + 0.65 * caEase(kk) + 0.12 * Math.sin(Math.min(1, kk) * Math.PI);
    p.poly(crPts([[x - 78 * s, 120], [x - 50 * s, 46 + 10 * (1 - s)], [x + 8 * s, 34], [x + 70 * s, 62], [x + 84 * s, 128], [x + 46 * s, 190], [x - 30 * s, 196], [x - 82 * s, 168]], true, 6), c, 7);
  });
  // name labels with a dark outline so they read on any background
  cols.forEach(([c, n], i) => { const kk = caK(k * 4.2 - i * 1.05); if (kk > 0.4) txtOut(p, n, 118 + i * 221, 262, 44, "#ffffff", INK, 7); });
};

/** the 1953 contest front page (720 x 960) */
export const fxConcurso = (p) => {
  p.poly([[18, 22], [702, 14], [706, 944], [14, 940]], "#f3ecdb", 7);
  txt(p, "O NOTICIÁRIO", 360, 92, 66, INK, 800, "center", serif);
  p.stroke([[50, 146], [670, 146]], 5, INK); p.stroke([[50, 158], [670, 158]], 2, INK);
  txt(p, "RIO DE JANEIRO · 1953", 360, 188, 28, "#4a4450", 700, "center", type);
  txt(p, "CONCURSO:", 360, 276, 110, INK, 400, "center", head);
  txt(p, "A NOVA CAMISA", 360, 388, 92, "#1f8a4a", 400, "center", head);
  p.poly([[60, 452], [380, 452], [380, 880], [60, 880]], "#e4dccb", 4);
  const g = p.g; g.save(); g.translate(70, 520); g.scale(0.75, 0.75); g.setLineDash([14, 10]);
  p.poly([[130, 62], [168, 46], [200, 74], [232, 46], [270, 62], [358, 112], [326, 182], [290, 162], [292, 362], [108, 362], [110, 162], [74, 182], [42, 112]], "#f7f2e4", 6);
  g.setLineDash([]); g.restore();
  txtOut(p, "?", 220, 680, 170, "#f4cf3a", INK, 12);
  txt(p, "REGRA:", 528, 492, 50, "#d42a2a", 400, "center", head);
  txt(p, "AS 4 CORES", 528, 556, 52, INK, 400, "center", head);
  txt(p, "DA BANDEIRA", 528, 614, 52, INK, 400, "center", head);
  textLines(p, 410, 680, 670, 7, 28, "#bdb6a6", 8);
};

/** the border (720 x 720): Brazil (green) above, Uruguay (sand) below, the sea at the bottom right; k 0..1 drops the pin on Jaguarão */
export const fxFronteira = (p, k = 1) => {
  const g = p.g, box = rr(16, 16, 704, 704, 26);
  p.poly(box, "#5aa6d8", 0);
  p.clip(box, () => {
    const B = crPts([[0, 430], [110, 392], [205, 420], [300, 372], [392, 404], [470, 360], [560, 388], [720, 338]], false, 8);
    p.poly([[0, 0], [720, 0], ...B.slice().reverse()], "#86c46e", 0);
    p.poly([...B, [720, 500], [620, 560], [520, 610], [430, 650], [330, 720], [0, 720]], "#efd9a0", 0);
    p.poly([[720, 500], [620, 560], [520, 610], [430, 650], [330, 720], [720, 720]], "#5aa6d8", 0);
    p.stroke([[720, 500], [620, 560], [520, 610], [430, 650], [330, 720]], 6, INK);
    g.save(); g.setLineDash([22, 14]); p.stroke(B, 9, "#d42a2a"); g.restore();
  });
  p.poly(box, null, 7);
  // country labels with their little flags
  { const F = caWave(52, 168, 128, 204, 0.4); caFlag(p, "BR", F); }
  txtOut(p, "BRASIL", 440, 168, 92, "#ffffff", "#1f5a2a", 12);
  { const F = caWave(52, 168, 512, 588, 0.8); caUY(p, F, 4); }
  txtOut(p, "URUGUAI", 446, 552, 92, "#ffffff", "#1f3f7a", 12);
  // the pin (drops in), then the town tag
  const kk = caEase(k), px = 392, py = 404 - 180 * (1 - kk);
  if (k > 0) {
    p.ell(px, 404, 26 * kk, 9 * kk, "rgba(36,23,38,0.35)", 0);
    p.poly(crPts([[px, py], [px - 30, py - 50], [px - 26, py - 86], [px, py - 102], [px + 26, py - 86], [px + 30, py - 50]], true, 6), "#d42a2a", 6);
    p.ell(px, py - 70, 12, 12, "#ffffff", 4);
  }
  if (k > 0.85) { p.poly(rr(214, 432, 570, 492, 14), "#ffffff", 5); txt(p, "JAGUARÃO", 392, 464, 46, INK, 400, "center", head); }
};
/** small flat flags for the map labels */
const caFlag = (p, which, F) => {
  if (which === "BR") {
    F.quad(p, 0, 1, 0, 1, "#1f9a4a", 0);
    const [cx, cy] = F.at(0.5, 0.5), [lx] = F.at(0.08, 0.5), [rx] = F.at(0.92, 0.5), [, ty] = F.at(0.5, 0.1), [, by] = F.at(0.5, 0.9);
    const r = (by - ty) * 0.3;
    p.poly([[lx, cy], [cx, ty], [rx, cy], [cx, by]], "#f4d23a", 0); p.ell(cx, cy, r, r, "#2a3f8f", 0);
    F.quad(p, 0, 1, 0, 1, null, 4);
  }
};
/** "BRASIL × URUGUAI" style card with both flags (900 x 440); which = "UY" or "SE" on the right */
export const fxVersusCA = (p, which = "UY", rName = "URUGUAI") => {
  p.poly(rr(20, 20, 880, 420, 30), "#16203c", 8);
  { const F = caWave(66, 342, 64, 248, 0.3); caFlag(p, "BR", F); }
  { const F = caWave(558, 834, 64, 248, 0.6); if (which === "SE") caSE(p, F, 6); else caUY(p, F, 6); }
  txt(p, "BRASIL", 204, 330, 62, "#ffffff", 400, "center", head);
  txt(p, rName, 696, 330, 62, "#ffffff", 400, "center", head);
  txtOut(p, "×", 450, 160, 120, "#f4cf3a", INK, 10);
};
