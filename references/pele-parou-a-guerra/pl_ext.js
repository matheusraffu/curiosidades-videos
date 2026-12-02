// ===================================================================================================================
// Extension for "O Pelé parou uma guerra?" (02/12/2026): the map of Nigeria with Biafra and Lagos, the Nigerian flag and
// the Biafran flag (waving), the 1969 Lagos paper (the match, no truce anywhere), the 1977 autobiography, the quote card,
// a white flag on a stick, a crown. Appended after bc_ext.js in toonx.js (same module scope: p = Pen, txt, rr, crPts, INK...).
// ===================================================================================================================
const plK = (x) => Math.max(0, Math.min(1, x));
const plE = (x) => 1 - (1 - plK(x)) ** 3;
const PL_GREEN = "#1f8a4a", PL_RED = "#d42a2a", PL_PAPER = "#f6efdd";

/** map of Nigeria (720 x 640): the country, the Niger and the Benue, Biafra in the south-east (k 0..1 colours it in),
 *  Lagos on the coast (o.lagos 0..1 pops its pin) */
export const fxMapaNG = (p, k = 1, o = {}) => {
  p.poly(rr(12, 12, 708, 628, 28), "#bfe3f6", 7);
  const NG = [[110, 190], [230, 128], [380, 118], [500, 104], [600, 150], [652, 176], [640, 262], [612, 332], [566, 398], [528, 470], [478, 540], [424, 566],
    [384, 528], [334, 566], [282, 536], [232, 506], [160, 486], [104, 474], [92, 400], [102, 300]];
  p.poly(crPts(NG, true, 6), "#e9d9a6", 7);
  const BI = [[384, 528], [424, 566], [478, 540], [528, 470], [566, 398], [520, 366], [452, 362], [388, 384], [346, 444], [338, 506]];
  if (k > 0) { const g = p.g; g.save(); g.globalAlpha = plE(k); p.poly(crPts(BI, true, 6), "#d9734a", 6); g.restore(); }
  p.stroke(crPts([[128, 224], [212, 290], [292, 352], [318, 430], [334, 548]], false, 8), 9, "#3a8fd8");
  p.stroke(crPts([[604, 300], [520, 322], [430, 340], [318, 372]], false, 8), 9, "#3a8fd8");
  txt(p, "NIGÉRIA", 300, 236, 64, INK, 400, "center", head);
  if (k > 0.3) txt(p, "BIAFRA", 470, 450, 44, "#7a1f12", 400, "center", head);
  const kl = o.lagos ?? 0;
  if (kl > 0) {
    const s = plE(kl), x = 128, y = 462;
    p.poly([[x, y], [x - 20 * s, y - 40 * s], [x + 20 * s, y - 40 * s]], PL_RED, 5); p.ell(x, y - 48 * s, 26 * s, 26 * s, PL_RED, 5); p.ell(x, y - 48 * s, 9 * s, 9 * s, "#ffffff", 0);
    txt(p, "LAGOS", x + 92, y - 46, 40, INK, 900);
  }
};

/** a flag waving (450 x 320): bands is a list of colours; vertical bands when vert, else horizontal; o.sun draws Biafra's rising sun */
const plFlag = (p, w, bands, vert, o = {}) => {
  p.stroke([[34, 20], [34, 312]], 12, "#7a5a3a");
  const x0 = 44, x1 = 430, y0 = 34, y1 = 234, yo = (x) => 12 * Math.sin((x - x0) * 0.018 + w) * ((x - x0) / (x1 - x0));
  const n = bands.length;
  for (let b = 0; b < n; b++) {
    const top = [], bot = [];
    if (vert) {
      const xa = x0 + ((x1 - x0) * b) / n, xb = x0 + ((x1 - x0) * (b + 1)) / n;
      for (let i = 0; i <= 6; i++) { const x = xa + ((xb - xa) * i) / 6; top.push([x, y0 + yo(x)]); bot.unshift([x, y1 + yo(x)]); }
    } else {
      const ya = y0 + ((y1 - y0) * b) / n, yb = y0 + ((y1 - y0) * (b + 1)) / n;
      for (let i = 0; i <= 16; i++) { const x = x0 + ((x1 - x0) * i) / 16; top.push([x, ya + yo(x)]); bot.unshift([x, yb + yo(x)]); }
    }
    p.poly([...top, ...bot], bands[b], 0);
  }
  if (o.sun) { const cx = 237, cy = 134 + yo(237);
    for (let i = 0; i < 11; i++) { const a = Math.PI + (i / 10) * Math.PI; p.stroke([[cx + Math.cos(a) * 34, cy + Math.sin(a) * 34 + 18], [cx + Math.cos(a) * 58, cy + Math.sin(a) * 58 + 18]], 7, "#f4cf3a"); }
    p.poly([[cx - 34, cy + 18], [cx + 34, cy + 18], ...Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [cx + Math.cos(a) * 34, cy + 18 - Math.sin(a) * 34]; })], "#f4cf3a", 0); }
  const top = [], bot = []; for (let i = 0; i <= 16; i++) { const x = x0 + ((x1 - x0) * i) / 16; top.push([x, y0 + yo(x)]); bot.unshift([x, y1 + yo(x)]); }
  p.path([...top, ...bot], true); p.g.lineWidth = 7; p.g.strokeStyle = INK; p.g.stroke();
};
export const fxFlagNG = (p, w = 0) => plFlag(p, w, [PL_GREEN, "#ffffff", PL_GREEN], true);
export const fxFlagBiafra = (p, w = 0) => plFlag(p, w, ["#c8392f", "#1e1e22", "#2f8a3a"], false, { sun: true });

/** the Lagos paper the morning after the match (720 x 960); k 0..1 sweeps a highlighter looking for "truce" (nothing) */
export const fxJornalNG = (p, k = 0) => {
  p.poly([[18, 22], [702, 14], [706, 944], [14, 940]], "#f3ecdb", 7);
  txt(p, "LAGOS DAILY", 360, 92, 84, INK, 800, "center", serif);
  p.stroke([[50, 146], [670, 146]], 5, INK); p.stroke([[50, 158], [670, 158]], 2, INK);
  txt(p, "MONDAY, 27 JANUARY 1969", 360, 186, 26, "#4a4450", 700, "center", type);
  txt(p, "SANTOS 2, NIGERIA 2", 360, 262, 64, INK, 400, "center", head);
  txt(p, "Pelé scores twice in Lagos", 360, 326, 32, "#3a3440", 700, "center", serif);
  p.poly([[60, 362], [380, 362], [380, 600], [60, 600]], "#d9d0bc", 4);
  p.ell(220, 470, 58, 58, "#ffffff", 5); p.stroke([[190, 440], [250, 500]], 5, INK); p.stroke([[250, 440], [190, 500]], 5, INK);
  for (let i = 0; i < 8; i++) p.stroke([[410, 380 + i * 28], [664 - (i % 3) * 30, 380 + i * 28]], 6, "#b9b0a0");
  for (let i = 0; i < 9; i++) p.stroke([[60, 640 + i * 30], [664 - (i % 4) * 40, 640 + i * 30]], 6, "#b9b0a0");
  if (k > 0) { const g = p.g, y = 380 + Math.min(1, k) * 520; g.save(); g.globalAlpha = 0.35; g.fillStyle = "#f4cf3a"; g.fillRect(52, y - 18, 620, 36); g.restore(); }
};

/** the 1977 autobiography (520 x 700): a plain cover, a ball, the year */
export const fxAutobio = (p) => {
  p.poly(rr(30, 20, 500, 680, 16), "#1f3f7a", 8);
  p.poly([[30, 36], [70, 36], [70, 664], [30, 664]], "#16305e", 0);
  p.stroke([[70, 30], [70, 670]], 5, INK);
  txt(p, "AUTOBIOGRAFIA", 285, 140, 50, "#f4cf3a", 400, "center", head);
  p.ell(285, 330, 110, 110, "#ffffff", 7);
  for (const [x, y] of [[285, 330], [215, 290], [355, 290], [240, 400], [330, 400]]) p.ell(x, y, 26, 24, INK, 0);
  txt(p, "1977", 285, 560, 120, "#ffffff", 400, "center", head);
};

/** the quote (900 x 420): “Não tenho certeza se é totalmente verdade.” — Pelé, 2007 */
export const fxCitacao = (p) => {
  p.poly(rr(20, 20, 880, 400, 30), "#fbf6ea", 7);
  txt(p, "“", 90, 120, 160, "#d42a2a", 400, "center", serif);
  txt(p, "NÃO TENHO CERTEZA SE", 470, 130, 56, INK, 400, "center", head);
  txt(p, "É TOTALMENTE VERDADE.”", 470, 210, 56, INK, 400, "center", head);
  txt(p, "— PELÉ, 2007", 620, 320, 40, "#4a4450", 900);
};

/** a white flag on a stick (360 x 420), w = wave phase */
export const fxBandeiraBranca = (p, w = 0) => {
  p.stroke([[60, 30], [60, 410]], 12, "#7a5a3a");
  const x0 = 66, x1 = 330, y0 = 40, y1 = 210, yo = (x) => 14 * Math.sin((x - x0) * 0.025 + w) * ((x - x0) / (x1 - x0));
  const top = [], bot = []; for (let i = 0; i <= 14; i++) { const x = x0 + ((x1 - x0) * i) / 14; top.push([x, y0 + yo(x)]); bot.unshift([x, y1 + yo(x) - 18 * ((x - x0) / (x1 - x0))]); }
  p.poly([...top, ...bot], "#ffffff", 7);
};

/** a gold crown (400 x 300) */
export const fxCoroa = (p) => {
  p.poly([[40, 250], [360, 250], [380, 80], [290, 160], [200, 50], [110, 160], [20, 80]], "#f4cf3a", 8);
  p.poly([[40, 250], [360, 250], [356, 280], [44, 280]], "#e0a92a", 6);
  for (const [x, y, c] of [[200, 200, "#d42a2a"], [110, 210, "#3a8fd8"], [290, 210, "#2fa35a"]]) p.ell(x, y, 18, 18, c, 5);
  for (const [x, y] of [[20, 80], [200, 50], [380, 80]]) p.ell(x, y, 16, 16, "#fbf6ea", 5);
};

/** a foreign paper spreading the legend (600 x 780); i picks the masthead and the headline */
export const fxNewsLenda = (p, i = 0) => {
  p.poly([[16, 18], [584, 12], [588, 766], [12, 762]], i ? "#efe6d0" : "#f6f1e4", 7);
  txt(p, i ? "THE GAZETTE" : "THE NEWS", 300, 82, i ? 70 : 80, INK, 800, "center", serif);
  p.stroke([[44, 132], [556, 132]], 5, INK);
  txt(p, i ? "48-HOUR TRUCE" : "PELÉ STOPPED", 300, 222, i ? 74 : 86, INK, 400, "center", head);
  txt(p, i ? "TO SEE PELÉ!" : "A WAR!", 300, 318, 92, PL_RED, 400, "center", head);
  p.poly([[44, 380], [290, 380], [290, 600], [44, 600]], "#e4dccb", 4);
  p.ell(167, 490, 70, 70, "#ffffff", 6); p.stroke([[132, 455], [202, 525]], 6, INK); p.stroke([[202, 455], [132, 525]], 6, INK);
  for (let r = 0; r < 6; r++) p.stroke([[316, 396 + r * 36], [556 - (r % 2) * 40, 396 + r * 36]], 8, "#bdb4a2");
  for (let r = 0; r < 3; r++) p.stroke([[44, 644 + r * 34], [556 - (r % 2) * 70, 644 + r * 34]], 8, "#bdb4a2");
};
