// ===================================================================================================================
// Extension for "A Índia descalça" (30/11/2026): the Indian flag (waving), an old leather football boot, the Asian slot
// sheet (two names crossed out, India ticked), FIFA's boot rule (1953), the sea route India -> Brazil with a little ship,
// an empty purse with a moth, the telegram that gives up. Appended after cam_ext.js in toonx.js (same module scope).
// ===================================================================================================================
const inK = (x) => Math.max(0, Math.min(1, x));
const inEase = (x) => 1 - (1 - inK(x)) ** 3;
const IN_SAF = "#ff9a33", IN_GRN = "#1f8f3a", IN_NAVY = "#1c2f8a";
const inIN = (p, F, ol) => {
  F.quad(p, 0, 1, 0, 1 / 3, IN_SAF, 0); F.quad(p, 0, 1, 1 / 3, 2 / 3, "#ffffff", 0); F.quad(p, 0, 1, 2 / 3, 1, IN_GRN, 0);
  const [cx, cy] = F.at(0.5, 0.5), [, ty] = F.at(0.5, 1 / 3), [, by] = F.at(0.5, 2 / 3);
  const g = p.g; g.save(); g.strokeStyle = IN_NAVY; inChakraN(p, cx, cy, (by - ty) * 0.42); g.restore();
  F.quad(p, 0, 1, 0, 1, null, ol);
};
const inChakraN = (p, cx, cy, r) => {
  const g = p.g; g.save(); g.strokeStyle = IN_NAVY; g.lineWidth = Math.max(2, r * 0.14); g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
  g.lineWidth = Math.max(1, r * 0.07);
  for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke(); }
  g.fillStyle = IN_NAVY; g.beginPath(); g.arc(cx, cy, r * 0.2, 0, Math.PI * 2); g.fill(); g.restore();
};
/** the Indian flag waving on a pole (450 x 320); w = wave phase */
export const fxFlagIN = (p, w = 0) => { p.stroke([[34, 20], [34, 312]], 12, "#7a5a3a"); inIN(p, caWave(44, 430, 34, 234, w), 6); };
/** a small flat flag inside a card, any of BR / UY / IN */
const inSmallFlag = (p, which, x0, y0, x1, y1) => { const F = caWave(x0, x1, y0, y1, 0.5); if (which === "IN") inIN(p, F, 4); else if (which === "UY") caUY(p, F, 4); else caFlag(p, "BR", F); };

/** an old leather football boot, side view (440 x 300); x 0..1 crosses it out */
export const fxBoot = (p, x = 0) => {
  const sole = "#2a1e16", leather = "#5a3a22", toe = "#6e4a2c";
  p.poly(crPts([[40, 196], [70, 120], [150, 104], [176, 40], [256, 34], [282, 100], [356, 126], [410, 168], [414, 214], [44, 222]], true, 6), leather, 7);
  p.poly(crPts([[300, 120], [356, 126], [410, 168], [414, 214], [300, 214]], true, 6), toe, 0);
  p.poly(crPts([[40, 196], [70, 120], [150, 104], [176, 40], [256, 34], [282, 100], [356, 126], [410, 168], [414, 214], [44, 222]], true, 6), null, 7);
  p.poly([[34, 212], [420, 206], [422, 236], [36, 242]], sole, 5);
  for (const sx of [80, 150, 300, 380]) p.poly([[sx - 16, 238], [sx + 16, 238], [sx + 10, 270], [sx - 10, 270]], "#1a120c", 4);
  for (let i = 0; i < 5; i++) { const y = 70 + i * 22; p.stroke([[190, y], [262, y + 6]], 6, "#efe2c8"); }
  p.stroke([[176, 40], [190, 150]], 4, "#3a2616");
  if (x > 0) { const k = inEase(x); p.stroke([[40, 30], [40 + 380 * Math.min(1, k * 2), 30 + 240 * Math.min(1, k * 2)]], 26, "#d42a2a"); if (k > 0.5) p.stroke([[420, 30], [420 - 380 * (k * 2 - 1), 30 + 240 * (k * 2 - 1)]], 26, "#d42a2a"); }
};

/** the Asian slot for 1950 (720 x 960): k1 crosses out the two others, k2 ticks India */
export const fxVaga = (p, k1 = 1, k2 = 1) => {
  p.poly(rr(16, 16, 704, 944, 10), "#fbf7ea", 6);
  txt(p, "COPA DO MUNDO · 1950", 360, 98, 36, "#3a3440", 700, "center", serif);
  txt(p, "VAGA DA ÁSIA", 360, 184, 88, "#1f2c52", 400, "center", head);
  p.stroke([[90, 240], [630, 240]], 4, "#1f2c52");
  const rows = [["FILIPINAS", 360], ["BIRMÂNIA", 520], ["ÍNDIA", 700]];
  rows.forEach(([n, y], i) => {
    txt(p, n, 120, y, 78, i < 2 ? "#5a5560" : "#1f2c52", 400, "left", head);
    if (i < 2) {
      const kk = inK(k1 * 2 - i * 0.6);
      if (kk > 0) { p.stroke([[100, y - 4], [100 + 470 * kk, y + 4]], 12, "#d42a2a"); if (kk >= 1) txt(p, "DESISTIU", 560, y + 52, 34, "#d42a2a", 900, "center"); }
    } else if (k2 > 0) {
      const kk = inEase(k2), g = p.g; g.save(); g.globalAlpha = 0.55 * kk; p.poly([[96, y - 52], [96 + 520 * kk, y - 52], [96 + 520 * kk, y + 48], [96, y - 52 + 100]], "#ffe24a", 0); g.restore();
      txt(p, n, 120, y, 78, "#1f2c52", 400, "left", head);
      if (kk > 0.3) p.stroke([[520, y - 4], [552, y + 30], [612, y - 50]], 16, "#1f8a4a");
    }
  });
  inSmallFlag(p, "IN", 380, 652, 470, 712);
  textLines(p, 90, 820, 630, 3, 34, "#c8c0ae", 8);
};

/** FIFA's boot rule (720 x 960): k highlights the line with the year */
export const fxRegra = (p, k = 1) => {
  const g = p.g;
  p.poly(rr(16, 16, 704, 944, 10), "#fbf7ea", 6);
  txt(p, "REGRAS DO JOGO", 360, 110, 84, "#1f2c52", 400, "center", head);
  txt(p, "EQUIPAMENTO DO JOGADOR", 360, 182, 34, "#3a3440", 700, "center", serif);
  p.stroke([[90, 230], [630, 230]], 4, "#1f2c52");
  textLines(p, 90, 290, 630, 3, 36, "#c8c0ae", 8);
  if (k > 0) { g.save(); g.globalAlpha = 0.6; p.poly([[80, 430], [80 + 560 * inK(k), 430], [80 + 560 * inK(k), 640], [80, 640]], "#ffe24a", 0); g.restore(); }
  txt(p, "CHUTEIRA", 360, 482, 92, "#1f2c52", 400, "center", head);
  txt(p, "OBRIGATÓRIA:", 360, 570, 72, "#1f2c52", 400, "center", head);
  txtOut(p, "SÓ EM 1953", 360, 712, 96, "#d42a2a", INK, 10);
  textLines(p, 90, 800, 630, 3, 36, "#c8c0ae", 8);
};

/** the sea route (900 x 600): India on the right, Brazil on the left, a dotted arc; k 0..1 sails the ship along it */
export const fxRota = (p, k = 0) => {
  p.poly(rr(16, 16, 884, 584, 30), "#5aa6d8", 7);
  const g = p.g; g.save(); g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 3;
  for (let i = 0; i < 7; i++) { const y = 90 + i * 70; g.beginPath(); for (let x = 40; x < 860; x += 20) g.lineTo(x, y + 6 * Math.sin(x * 0.05 + i)); g.stroke(); }
  g.restore();
  // the two lands
  p.poly(crPts([[30, 250], [120, 210], [210, 260], [230, 380], [170, 520], [90, 560], [30, 540]], true, 6), "#86c46e", 6);
  p.poly(crPts([[690, 160], [800, 150], [870, 210], [860, 330], [790, 420], [720, 360], [680, 260]], true, 6), "#e8c27a", 6);
  txtOut(p, "BRASIL", 130, 410, 52, "#ffffff", "#1f5a2a", 9);
  txtOut(p, "ÍNDIA", 780, 300, 52, "#ffffff", "#7a4a1a", 9);
  inSmallFlag(p, "BR", 78, 300, 168, 356); inSmallFlag(p, "IN", 732, 196, 822, 250);
  // the dotted arc and the ship
  const A = [700, 330], B = [220, 400], arc = (u) => [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u - 260 * u * (1 - u)];
  g.save(); g.setLineDash([18, 14]); p.stroke(Array.from({ length: 41 }, (_, i) => arc(i / 40)), 7, "#ffffff"); g.restore();
  const [sx, sy] = arc(inK(k));
  g.save(); g.translate(sx, sy); g.rotate(-0.08 + 0.06 * Math.sin(k * 30));
  p.poly([[-58, -6], [58, -6], [40, 26], [-44, 26]], "#3a2a22", 5);
  p.poly([[-34, -6], [-34, -38], [20, -38], [20, -6]], "#f4f1ea", 4);
  p.poly([[-20, -38], [-20, -64], [2, -64], [2, -38]], "#d93b3b", 4);
  p.ell(-8, -78, 12, 8, "rgba(255,255,255,0.8)", 0); p.ell(4, -94, 16, 10, "rgba(255,255,255,0.6)", 0);
  g.restore();
};

/** an empty purse with a moth flying out (400 x 400); k 0..1 flaps */
export const fxPurse = (p, k = 0) => {
  p.poly(crPts([[70, 170], [330, 170], [350, 330], [200, 370], [50, 330]], true, 6), "#8a4a2a", 7);
  p.poly(crPts([[70, 170], [200, 120], [330, 170], [200, 200]], true, 6), "#6e3a20", 6);
  p.ell(200, 180, 14, 14, "#e6b93a", 4);
  const y = 110 - 40 * inK(k), a = Math.sin(k * 40) * 0.5;
  p.poly([[200, y], [150, y - 40 - 20 * a], [170, y + 10]], "#d8d0c0", 4); p.poly([[210, y], [260, y - 40 + 20 * a], [240, y + 10]], "#d8d0c0", 4);
  p.ell(205, y + 4, 10, 18, "#9a8a70", 3);
};

/** the telegram (720 x 600): k 0..1 slams the red DESISTIMOS stamp */
export const fxTelegrama = (p, k = 0) => {
  p.poly(rr(16, 16, 704, 584, 8), "#f3e7c4", 6);
  p.poly([[16, 16], [704, 16], [704, 110], [16, 110]], "#e9d49a", 0); p.poly(rr(16, 16, 704, 584, 8), null, 6);
  txt(p, "TELEGRAMA", 360, 66, 62, "#5a3a1a", 400, "center", head);
  txt(p, "DE: FEDERAÇÃO INDIANA", 60, 160, 32, "#3a3440", 700, "left", type);
  txt(p, "PARA: COPA DO MUNDO 1950", 60, 206, 32, "#3a3440", 700, "left", type);
  p.stroke([[60, 240], [660, 240]], 3, "#8a7a5a");
  txt(p, "NAO VAMOS. STOP.", 60, 300, 40, INK, 700, "left", type);
  txt(p, "POUCO TEMPO. STOP.", 60, 356, 40, INK, 700, "left", type);
  if (k > 0) { const g = p.g, s = 1 + 0.6 * (1 - inEase(k)); g.save(); g.translate(360, 470); g.rotate(-0.12); g.scale(s, s); const q = rr(-250, -64, 250, 64, 12); p.stroke([...q, q[0]], 10, "#d42a2a"); txt(p, "DESISTIMOS", 0, 6, 92, "#d42a2a", 400, "center", head); g.restore(); }
};

/** an alarm clock ringing (400 x 420); k = time (s) for the shake and the hands */
export const fxRelogio = (p, k = 0) => {
  const g = p.g, sh = Math.sin(k * 60) * 0.06; g.save(); g.translate(200, 230); g.rotate(sh);
  for (const s of [-1, 1]) { p.ell(s * 92, -142, 46, 34, "#d93b3b", 6); p.stroke([[s * 60, -110], [s * 40, -92]], 10, INK); }
  p.stroke([[-80, 140], [-110, 180]], 14, INK); p.stroke([[80, 140], [110, 180]], 14, INK);
  p.ell(0, 0, 160, 160, "#d93b3b", 8); p.ell(0, 0, 126, 126, "#fbf7ea", 5);
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; p.stroke([[Math.cos(a) * 104, Math.sin(a) * 104], [Math.cos(a) * 118, Math.sin(a) * 118]], 6, INK); }
  const a1 = k * 7, a2 = k * 0.6;
  p.stroke([[0, 0], [Math.sin(a1) * 96, -Math.cos(a1) * 96]], 8, INK); p.stroke([[0, 0], [Math.sin(a2) * 62, -Math.cos(a2) * 62]], 12, INK);
  p.dot(0, 0, 12, "#d93b3b");
  g.restore();
  for (const [x, y, r] of [[40, 70, 0.6], [360, 80, -0.6], [30, 300, 2.6], [372, 300, -2.6]]) { g.save(); g.translate(x, y); g.rotate(r); p.stroke([[-18, 0], [18, 0]], 8, INK); g.restore(); }
};
