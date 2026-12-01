// ===================================================================================================================
// Extension for "Proibido morrer" (01/12/2026): the map (the capital and the little town), the bill ("PROJETO DE LEI"),
// the town paper, the health poster, the "NÃO HÁ VAGAS" board, the water-source map, the environmental rule, a globe,
// two foreign papers, a sack of money (R$), the envelope with the message. Appended after ind_ext.js in toonx.js.
// ===================================================================================================================
const pmK = (x) => Math.max(0, Math.min(1, x));
const pmE = (x) => 1 - (1 - pmK(x)) ** 3;
const PM_PAPER = "#f6efdd", PM_RED = "#d42a2a", PM_BLUE = "#3a8fd8", PM_GREEN = "#3f9a4a";
const pmCircle = (cx, cy, r, n = 64) => { const a = []; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; a.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } return a; };
const pmHeart = (cx, cy, s) => { const pts = []; for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2, x = 16 * Math.sin(a) ** 3, y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a); pts.push([cx + x * s, cy - y * s]); } return pts; };
/** a little round-topped headstone (for the drawings) */
const pmTomb = (p, cx, by, w, h, col = "#b9b7b4") => {
  const r = w / 2, pts = [[cx - r, by], [cx - r, by - h + r]];
  for (let i = 0; i <= 16; i++) { const a = Math.PI + (i / 16) * Math.PI; pts.push([cx + Math.cos(a) * r, by - h + r + Math.sin(a) * r]); }
  pts.push([cx + r, by]); p.poly(pts, col, 6);
  p.stroke([[cx - r * 0.45, by - h * 0.5], [cx + r * 0.45, by - h * 0.5]], 5, "#7a7470"); p.stroke([[cx - r * 0.35, by - h * 0.34], [cx + r * 0.35, by - h * 0.34]], 5, "#7a7470");
};

/** schematic map (720 x 560): the capital (grey, buildings) and Biritiba Mirim (green dot) to the east; k draws the road, then the pin */
export const fxMapaSP = (p, k = 1) => {
  p.poly(rr(16, 16, 704, 544, 28), "#f3e9cf", 7);
  p.poly(crPts([[60, 130], [260, 80], [480, 96], [660, 160], [668, 420], [520, 500], [260, 492], [74, 430]], true, 8), "#e6dcae", 0);
  p.poly(crPts([[96, 250], [160, 186], [250, 196], [296, 258], [256, 332], [150, 336]], true, 8), "#c2bdb6", 6);
  for (const [x, h] of [[150, 62], [182, 96], [214, 74], [244, 50]]) p.poly([[x - 13, 300], [x + 13, 300], [x + 13, 300 - h], [x - 13, 300 - h]], "#8f8a92", 4);
  txt(p, "SÃO PAULO", 196, 392, 50, INK, 900);
  const x0 = 300, y0 = 262, x1 = 548, y1 = 250, n = 12, m = Math.round(n * pmK(k * 1.3));
  const at = (a) => [x0 + (x1 - x0) * a, y0 + (y1 - y0) * a - 34 * Math.sin(a * Math.PI)];
  for (let i = 0; i < m; i++) p.stroke([at(i / n), at((i + 0.55) / n)], 10, "#7a5a3a");
  p.ell(566, 250, 28, 28, PM_GREEN, 6);
  const kp = pmE((k - 0.62) / 0.38);
  if (kp > 0) { const y = 250 - 36 - 70 * (1 - kp); p.poly(crPts([[566, y + 34], [532, y - 20], [566, y - 62], [600, y - 20]], true, 6), PM_RED, 6); p.ell(566, y - 22, 13, 13, "#ffffff", 4); }
  txt(p, "BIRITIBA", 566, 334, 46, "#1f5a2a", 900); txt(p, "MIRIM", 566, 382, 46, "#1f5a2a", 900);
};

/** the bill (720 x 960): PREFEITURA header, PROJETO DE LEI, 2005, two articles (k reveals the lines), the signature */
export const fxProjeto = (p, k = 1) => {
  p.poly([[20, 18], [700, 12], [706, 944], [14, 948]], PM_PAPER, 7);
  p.poly(crPts([[326, 36], [394, 36], [400, 92], [360, 124], [320, 92]], true, 6), "#e6c35a", 5);
  p.stroke([[360, 50], [360, 108]], 5, "#b8242c"); p.stroke([[334, 72], [386, 72]], 5, "#b8242c");
  txt(p, "PREFEITURA MUNICIPAL", 360, 160, 36, "#4a4450", 800, "center", serif);
  p.stroke([[60, 194], [660, 194]], 4, INK);
  txt(p, "PROJETO DE LEI", 360, 262, 88, INK, 400, "center", head);
  txt(p, "2005", 360, 336, 44, "#4a4450", 700, "center", type);
  const L = [["Art. 1º", 0], ["Fica PROIBIDO", 1], ["morrer na cidade.", 1], ["Art. 2º", 0], ["O povo deve cuidar", 2], ["da saúde para", 2], ["não falecer.", 2]];
  const shown = Math.round(L.length * pmK(k));
  L.slice(0, shown).forEach(([s, kind], i) => {
    const y = 420 + i * 62 + (i >= 3 ? 26 : 0);
    if (kind === 0) txt(p, s, 90, y, 40, "#6a6070", 700, "left", type);
    else txt(p, s, 120, y, kind === 1 ? 54 : 46, kind === 1 ? PM_RED : INK, 700, "left", type);
  });
  p.stroke([[400, 880], [650, 880]], 4, INK);
  if (k >= 1) p.stroke(crPts([[410, 862], [440, 826], [462, 870], [490, 830], [512, 868], [560, 840], [600, 856]], false, 6), 5, "#1f3f7a");
  txt(p, "O Prefeito", 525, 912, 30, "#4a4450", 700, "center", type);
};

/** the town paper (720 x 960): O DIÁRIO, 2005, PREFEITO PROÍBE MORRER!, a crossed-out headstone, columns */
export const fxJornalPM = (p) => {
  p.poly([[18, 22], [702, 14], [706, 944], [14, 940]], "#f3ecdb", 7);
  txt(p, "O DIÁRIO", 360, 92, 96, INK, 800, "center", serif);
  p.stroke([[50, 148], [670, 148]], 5, INK); p.stroke([[50, 160], [670, 160]], 2, INK);
  txt(p, "2005", 360, 188, 28, "#4a4450", 700, "center", type);
  txt(p, "PREFEITO", 360, 280, 120, INK, 400, "center", head);
  txt(p, "PROÍBE MORRER!", 360, 400, 100, PM_RED, 400, "center", head);
  p.poly([[50, 470], [370, 470], [370, 800], [50, 800]], "#e4dccb", 4);
  pmTomb(p, 210, 760, 150, 230);
  p.ell(210, 640, 120, 120, null, 0); p.arc(210, 640, 120, 120, 0, 360, 16, PM_RED); p.stroke([[125, 555], [295, 725]], 16, PM_RED);
  for (let i = 0; i < 9; i++) p.stroke([[400, 486 + i * 36], [670 - (i % 3) * 30, 486 + i * 36]], 9, "#bdb4a2");
  for (let i = 0; i < 3; i++) p.stroke([[50, 840 + i * 32], [670 - (i % 2) * 60, 840 + i * 32]], 9, "#bdb4a2");
};

/** health poster (600 x 760): CUIDE DA SAÚDE!, a big heart, an apple, ORDEM DO PREFEITO */
export const fxSaude = (p) => {
  p.poly(rr(20, 20, 580, 740, 24), "#fffaf0", 7);
  txt(p, "CUIDE DA", 300, 98, 78, PM_GREEN, 400, "center", head);
  txt(p, "SAÚDE!", 300, 188, 96, PM_RED, 400, "center", head);
  p.poly(pmHeart(250, 410, 8.4), "#e2455a", 8);
  p.ell(214, 360, 26, 16, "#f7a3ae", 0, 0, 360, -0.6);
  p.ell(452, 520, 74, 70, "#d93b3b", 7); p.stroke([[452, 452], [462, 412]], 8, "#6b4a36");
  p.poly(crPts([[466, 430], [520, 404], [548, 430], [500, 446]], true, 6), PM_GREEN, 5);
  p.stroke([[40, 640], [560, 640]], 3, "#cfc6b0");
  txt(p, "ORDEM DO PREFEITO", 300, 690, 34, "#4a4450", 700, "center", type);
};

/** hanging board (640 x 360): NÃO HÁ VAGAS */
export const fxVagas = (p) => {
  p.stroke([[170, 6], [150, 108]], 7, "#5a4a3a"); p.stroke([[470, 6], [490, 108]], 7, "#5a4a3a");
  p.poly(rr(40, 100, 600, 344, 18), "#8a5a32", 8);
  p.poly(rr(62, 122, 578, 322, 12), "#a5703f", 0);
  for (const y of [170, 240, 290]) p.stroke([[80, y], [560, y + 4]], 3, "#8a5a32");
  txtOut(p, "NÃO HÁ", 320, 178, 76, "#fff4d6", INK, 8);
  txtOut(p, "VAGAS", 320, 270, 104, "#f4cf3a", INK, 10);
};

/** the water-source map (720 x 960): the town outline, k floods most of it blue (ÁREA DE MANANCIAL), ka sends the water to the capital */
export const fxManancial = (p, k = 1, ka = 0) => {
  p.poly(rr(16, 16, 704, 944, 26), "#f3e9cf", 7);
  txt(p, "BIRITIBA MIRIM", 360, 92, 62, INK, 400, "center", head);
  const town = crPts([[150, 200], [330, 156], [560, 196], [640, 360], [612, 560], [470, 650], [250, 640], [112, 520], [96, 330]], true, 10);
  p.poly(town, "#cfe3a8", 6);
  for (const [x, y] of [[170, 560], [230, 600], [300, 610], [380, 618], [450, 600], [520, 580]]) { p.poly([[x - 22, y + 16], [x + 22, y + 16], [x, y - 30]], "#3f7a34", 4); }
  const kk = pmE(k);
  if (kk > 0) p.clip(town, () => {
    const g = p.g; g.save(); g.globalAlpha = 0.9; g.fillStyle = "#86c8f0"; g.fillRect(0, 140, 720, 400 * kk); g.restore();
    for (let i = -24; i < 30; i++) p.stroke([[i * 34, 140], [i * 34 + 400 * kk, 140 + 400 * kk]], 4, "#4a9ad8");
  });
  p.poly(town, null, 6);
  if (k > 0.55) { txtOut(p, "ÁREA DE", 370, 300, 64, "#ffffff", "#1f5a9a", 10); txtOut(p, "MANANCIAL", 370, 380, 84, "#ffffff", "#1f5a9a", 12); }
  // the capital (bottom left) and the water running to it
  p.poly(rr(70, 760, 320, 900, 18), "#e4dccb", 4);
  for (const [x, h] of [[110, 70], [150, 110], [196, 86], [240, 120], [282, 64]]) p.poly([[x - 16, 880], [x + 16, 880], [x + 16, 880 - h], [x - 16, 880 - h]], "#8f8a92", 4);
  txt(p, "GRANDE", 500, 800, 54, INK, 400, "center", head); txt(p, "SÃO PAULO", 500, 866, 54, INK, 400, "center", head);
  if (ka > 0) {
    const n = 16, m = Math.round(n * pmK(ka));
    const pt = (a) => [330 - 150 * a, 640 + 110 * a + 30 * Math.sin(a * Math.PI)];
    for (let i = 0; i < m; i++) p.stroke([pt(i / n), pt((i + 1) / n)], 22, PM_BLUE);
    if (ka >= 1) { const e = pt(1); p.poly([[e[0] - 34, e[1] - 6], [e[0] + 14, e[1] - 30], [e[0] + 4, e[1] + 26]], PM_BLUE, 0); }
    for (let i = 0; i < 3; i++) { const a = (ka * 1.4 + i * 0.33) % 1, q = pt(a); if (ka > 0.2) p.poly(crPts([[q[0], q[1] - 26], [q[0] + 13, q[1]], [q[0], q[1] + 12], [q[0] - 13, q[1]]], true, 6), "#bfe6ff", 4); }
  }
};

/** the environmental rule (720 x 960): REGRA AMBIENTAL, the typed rule, PROIBIDO; k crosses out the little cemetery */
export const fxRegraCem = (p, k = 1) => {
  p.poly([[20, 18], [700, 12], [706, 944], [14, 948]], PM_PAPER, 7);
  txt(p, "REGRA AMBIENTAL", 360, 104, 70, INK, 400, "center", head);
  p.stroke([[60, 160], [660, 160]], 4, INK);
  txt(p, "Cemitério novo em", 360, 250, 46, "#3a3440", 700, "center", type);
  txt(p, "área de manancial:", 360, 312, 46, "#3a3440", 700, "center", type);
  txt(p, "PROIBIDO", 360, 440, 132, PM_RED, 400, "center", head);
  pmTomb(p, 300, 790, 120, 190); pmTomb(p, 430, 800, 100, 150, "#a9a6a2");
  const kk = pmE(k);
  if (kk > 0) { p.arc(365, 700, 170, 170, -90, -90 + 360 * kk, 20, PM_RED); if (kk > 0.6) p.stroke([[245, 580], [245 + 240 * pmK((kk - 0.6) / 0.4), 580 + 240 * pmK((kk - 0.6) / 0.4)]], 20, PM_RED); }
  for (let i = 0; i < 2; i++) p.stroke([[90, 520 + i * 40], [630 - i * 90, 520 + i * 40]], 8, "#cfc6b0");
};

/** a cartoon globe (560 x 560); t spins the continents */
export const fxGlobe = (p, t = 0) => {
  const C = pmCircle(280, 280, 236);
  p.poly(C, "#4aa3e0", 0);
  p.clip(C, () => {
    const sh = ((t * 70) % 520 + 520) % 520;
    for (const off of [-520, 0]) {
      const dx = sh + off;
      p.poly(crPts([[120 + dx, 120], [220 + dx, 96], [250 + dx, 190], [190 + dx, 260], [130 + dx, 230]], true, 8), "#5fbf6a", 5);
      p.poly(crPts([[200 + dx, 300], [270 + dx, 290], [290 + dx, 380], [240 + dx, 470], [200 + dx, 400]], true, 8), "#5fbf6a", 5);
      p.poly(crPts([[380 + dx, 110], [480 + dx, 130], [500 + dx, 220], [430 + dx, 250], [390 + dx, 190]], true, 8), "#5fbf6a", 5);
      p.poly(crPts([[400 + dx, 300], [470 + dx, 320], [460 + dx, 400], [410 + dx, 380]], true, 8), "#5fbf6a", 5);
    }
  });
  p.poly(C, null, 8);
  p.ell(200, 170, 60, 30, "rgba(255,255,255,0.35)", 0, 0, 360, -0.6);
};

/** foreign papers (600 x 780): i 0 = NEWS "TOWN BANS DYING!", i 1 = GAZETTE "MAYOR: DON'T DIE!" */
export const fxNewsEN = (p, i = 0) => {
  p.poly([[16, 18], [584, 12], [588, 766], [12, 762]], i ? "#efe6d0" : "#f6f1e4", 7);
  txt(p, i ? "THE GAZETTE" : "THE NEWS", 300, 82, i ? 70 : 80, INK, 800, "center", serif);
  p.stroke([[44, 132], [556, 132]], 5, INK);
  txt(p, i ? "MAYOR:" : "TOWN BANS", 300, 222, 92, INK, 400, "center", head);
  txt(p, i ? "DON'T DIE!" : "DYING!", 300, 318, 92, PM_RED, 400, "center", head);
  p.poly([[44, 380], [290, 380], [290, 600], [44, 600]], "#e4dccb", 4);
  pmTomb(p, 167, 580, 100, 160);
  for (let r = 0; r < 6; r++) p.stroke([[316, 396 + r * 36], [556 - (r % 2) * 40, 396 + r * 36]], 8, "#bdb4a2");
  for (let r = 0; r < 3; r++) p.stroke([[44, 644 + r * 34], [556 - (r % 2) * 70, 644 + r * 34]], 8, "#bdb4a2");
};

/** a sack of money (420 x 460) with R$ */
export const fxSacoRS = (p) => {
  p.poly(crPts([[150, 128], [270, 128], [356, 250], [380, 380], [300, 440], [120, 440], [40, 380], [64, 250]], true, 10), "#c9a45a", 7);
  p.poly(crPts([[156, 128], [130, 60], [210, 92], [290, 60], [264, 128]], true, 6), "#b8934e", 6);
  p.stroke([[150, 130], [270, 130]], 10, "#7a5a32");
  txtOut(p, "R$", 210, 318, 132, "#3f9a4a", INK, 10);
};

/** the envelope with the message (600 x 420): RECADO on it, a red seal */
export const fxRecado = (p) => {
  p.poly([[40, 70], [560, 70], [566, 390], [34, 390]], "#efe3c2", 7);
  p.poly([[40, 70], [300, 230], [560, 70]], null, 5);
  p.stroke([[34, 390], [250, 230]], 4); p.stroke([[566, 390], [350, 230]], 4);
  p.ell(300, 230, 40, 40, "#b8242c", 5);
  txt(p, "RECADO", 300, 330, 70, "#1f3f7a", 400, "center", head);
};
