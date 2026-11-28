// ===================================================================================================================
// Extension for the Sunday films (appended after sab_ext.js in toonx.js, same module scope):
// "Gol contra de propósito" (Barbados x Granada 1994: both flags, the versus card, the rules sheet, the double arrow) and
// "A fuga de Alcatraz" (the dummy head, the air vent, the spoon and the drill, the head recipe, the torch beam, the raft,
// the FBI file, the 2013 letter). Uses the Pen API above.
// ===================================================================================================================
const ddStar = (p, cx, cy, r, col) => {
  const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; pts.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); }
  p.poly(pts, col, 0);
};
/** Barbados flag at (x, y), w x h: blue | gold | blue with the black trident */
const ddFlagBB = (p, x, y, w, h) => {
  const g = p.g; g.save(); g.translate(x, y); g.scale(w / 450, h / 300);
  p.poly([[0, 0], [150, 0], [150, 300], [0, 300]], "#1f3f99", 0);
  p.poly([[150, 0], [300, 0], [300, 300], [150, 300]], "#f4cf3a", 0);
  p.poly([[300, 0], [450, 0], [450, 300], [300, 300]], "#1f3f99", 0);
  p.stroke([[225, 96], [225, 236]], 13, "#141418");
  p.stroke(crPts([[182, 92], [188, 134], [225, 154], [262, 134], [268, 92]], false, 8), 11, "#141418");
  for (const x0 of [182, 225, 268]) p.poly([[x0 - 12, 100], [x0, 70], [x0 + 12, 100]], "#141418", 0);
  p.poly([[0, 0], [450, 0], [450, 300], [0, 300]], null, 7);
  g.restore();
};
/** Grenada flag at (x, y), w x h: red border with stars, gold and green triangles, the central star */
const ddFlagGD = (p, x, y, w, h) => {
  const g = p.g; g.save(); g.translate(x, y); g.scale(w / 450, h / 300);
  p.poly([[0, 0], [450, 0], [450, 300], [0, 300]], "#d7262e", 0);
  const L = 42, T = 42, R = 408, B = 258, cx = 225, cy = 150;
  p.poly([[L, T], [R, T], [cx, cy]], "#f4cf3a", 0); p.poly([[L, B], [R, B], [cx, cy]], "#f4cf3a", 0);
  p.poly([[L, T], [L, B], [cx, cy]], "#1f8a4a", 0); p.poly([[R, T], [R, B], [cx, cy]], "#1f8a4a", 0);
  p.ell(cx, cy, 46, 46, "#d7262e", 0); ddStar(p, cx, cy, 32, "#f4cf3a");
  for (const sx of [-1, 0, 1]) { ddStar(p, cx + sx * 112, 21, 15, "#f4cf3a"); ddStar(p, cx + sx * 112, 279, 15, "#f4cf3a"); }
  p.poly([[0, 0], [450, 0], [450, 300], [0, 300]], null, 7);
  g.restore();
};
export const fxFlagBB = (p) => ddFlagBB(p, 10, 10, 430, 280);
export const fxFlagGD = (p) => ddFlagGD(p, 10, 10, 430, 280);
/** BARBADOS x GRANADA with both flags (card 900 x 440) */
export const fxVersus = (p) => {
  p.poly(rr(20, 20, 880, 420, 30), "#16203c", 8);
  ddFlagBB(p, 66, 64, 276, 184); ddFlagGD(p, 558, 64, 276, 184);
  txt(p, "BARBADOS", 204, 330, 62, "#ffffff", 400, "center", head);
  txt(p, "GRANADA", 696, 330, 62, "#ffffff", 400, "center", head);
  txtOut(p, "×", 450, 160, 120, "#f4cf3a", INK, 10);
};
/** the rules sheet (card 720 x 960); k1, k2 (0..1) run a highlighter over rule 1 and rule 2 */
export const fxRules = (p, k1 = 0, k2 = 0) => {
  const g = p.g;
  p.poly(rr(16, 16, 704, 944, 10), "#fbf7ea", 6);
  txt(p, "COPA DO CARIBE · 1994", 360, 98, 34, "#3a3440", 700, "center", serif);
  txt(p, "REGULAMENTO", 360, 176, 84, "#1f2c52", 400, "center", head);
  p.stroke([[90, 232], [630, 232]], 4, "#1f2c52");
  const hl = (y0, y1, k) => { if (k <= 0) return; const x1 = 80 + 570 * Math.min(1, k); g.save(); g.globalAlpha = 0.6; p.poly([[80, y0], [x1, y0], [x1, y1], [80, y1]], "#ffe24a", 0); g.restore(); };
  hl(272, 410, k1); hl(462, 690, k2);
  txt(p, "1.", 96, 312, 58, "#d42a2a", 900, "left");
  txt(p, "NÃO PODE", 166, 312, 64, "#1f2c52", 400, "left", head);
  txt(p, "TER EMPATE", 166, 376, 64, "#1f2c52", 400, "left", head);
  txt(p, "2.", 96, 502, 58, "#d42a2a", 900, "left");
  txt(p, "GOL NA", 166, 502, 64, "#1f2c52", 400, "left", head);
  txt(p, "PRORROGAÇÃO", 166, 572, 64, "#1f2c52", 400, "left", head);
  txt(p, "VALE 2 GOLS", 166, 648, 70, "#d42a2a", 400, "left", head);
  textLines(p, 90, 760, 630, 5, 34, "#c9c1ae", 6);
};
/** a double arrow between two little goals (card 720 x 300); k (0..1) grows the arrow */
export const fxArrows2 = (p, k = 1) => {
  const g = p.g;
  for (const x of [70, 650]) {
    p.poly(rr(x - 46, 86, x + 46, 214, 6), "#ffffff", 6);
    g.save(); g.strokeStyle = "rgba(40,40,60,0.35)"; g.lineWidth = 3;
    for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(x - 46 + i * 18.4, 92); g.lineTo(x - 46 + i * 18.4, 208); g.stroke(); }
    g.restore();
  }
  const w = 32 + 210 * Math.min(1, Math.max(0, k)), c = 360, a = 56;
  p.poly([[c - w, 150], [c - w + a, 96], [c - w + a, 126], [c + w - a, 126], [c + w - a, 96], [c + w, 150], [c + w - a, 204], [c + w - a, 174], [c - w + a, 174], [c - w + a, 204]], "#f4cf3a", 7);
};

// ---------------- Alcatraz ----------------
/** the dummy head asleep on its pillow, blanket to the chin (card 560 x 380); k (0..1) shows it's fake (cracks, a broken nose);
 *  bare: just the head (the workshop) */
export const fxDummy = (p, k = 0, skin = "#e2b28c", hair = "#3a2a20", bare = false) => {
  const g = p.g;
  if (!bare) p.poly(rr(40, 50, 520, 262, 60), "#f3efe6", 6); // pillow
  p.ell(280, 172, 98, 108, skin, 7); // face
  p.poly(crPts([[180, 166], [186, 104], [232, 64], [292, 56], [352, 74], [384, 124], [382, 170], [356, 130], [304, 112], [246, 118], [206, 148]], true, 6), hair, 6);
  for (const x of [246, 314]) p.stroke(crPts([[x - 22, 172], [x, 184], [x + 22, 172]], false, 6), 6, INK);
  p.stroke(crPts([[270, 190], [266, 206], [280, 210]], false, 5), 4, shade(skin, 0.7)); // nose
  p.stroke(crPts([[262, 232], [280, 238], [298, 232]], false, 6), 5, INK);
  if (!bare) { p.poly(crPts([[14, 268], [140, 246], [280, 262], [420, 244], [546, 266], [546, 376], [14, 376]], true, 6), "#5a5f6e", 7); // blanket
    p.stroke([[60, 306], [500, 300]], 5, "#4a4e5c"); }
  if (k > 0) {
    g.save(); g.globalAlpha = Math.min(1, k);
    p.stroke([[318, 92], [300, 128], [318, 150], [302, 178]], 5, "#6a4a30");
    p.stroke([[216, 196], [234, 184], [228, 214]], 4, "#6a4a30");
    p.ell(276, 206, 15, 11, "#d9d2c0", 4); // the broken nose: white plaster underneath
    for (const [x, y] of [[352, 200], [206, 136], [338, 236]]) p.ell(x, y, 9, 6, "#d9d2c0", 0);
    g.restore();
  }
};
/** the air vent at the back of the cell (card 320 x 300); scrape (0..1) chips the edge, open (0..1) pulls the grill away */
export const fxVent = (p, scrape = 0, open = 0) => {
  const g = p.g;
  if (scrape > 0 || open > 0) p.poly(crPts([[44, 46], [160, 30], [280, 48], [292, 156], [282, 262], [160, 276], [40, 262], [28, 150]], true, 4), open > 0 ? "#121216" : "#6f6a62", 6);
  if (scrape > 0) for (let i = 0; i < Math.round(scrape * 14); i++) { const a = i * 0.45, r = 118 + (i % 3) * 6; p.ell(160 + Math.cos(a) * r, 150 + Math.sin(a) * r * 0.92, 6, 4, "#d9d2c4", 0); }
  g.save(); g.translate(160 + open * 90, 150 + open * 70); g.rotate(open * 0.6); g.scale(1 - open * 0.35, 1 - open * 0.35);
  p.poly(rr(-100, -92, 100, 92, 10), "#8a8f98", 7);
  for (let i = 0; i < 7; i++) p.stroke([[-80, -70 + i * 23.5], [80, -70 + i * 23.5]], 8, "#3a3d45");
  g.restore();
};
/** a sharpened cafeteria spoon (card 160 x 440) */
export const fxSpoon = (p) => {
  p.poly(crPts([[64, 140], [70, 300], [80, 420], [92, 300], [96, 140]], true, 6), "#c9ccd2", 6);
  p.ell(80, 82, 52, 70, "#d9dde3", 6); p.ell(80, 90, 34, 48, "#bfc3ca", 0);
  p.stroke([[60, 34], [56, 60]], 4, "#ffffff"); // the sharpened edge gleams
};
/** the home-made drill: a vacuum-cleaner motor, a bit and a cord (card 480 x 300) */
export const fxDrill = (p, spin = 0) => {
  p.poly(rr(60, 90, 270, 220, 40), "#c9463c", 7); // the motor housing
  for (let i = 0; i < 4; i++) p.stroke([[100 + i * 40, 104], [100 + i * 40, 206]], 6, "#9a3028");
  p.poly(rr(262, 132, 312, 178, 8), "#8a8f98", 6); // chuck
  p.poly([[312, 146], [450, 152], [450, 158], [312, 164]], "#c9ccd2", 5); // bit
  for (let i = 0; i < 5; i++) { const x = 326 + i * 24 + (spin * 24) % 24; p.stroke([[x, 147], [x + 10, 163]], 3, "#7a7f88"); }
  p.stroke(crPts([[70, 200], [30, 240], [60, 280], [140, 270], [180, 292]], false, 8), 8, "#2a2a30"); // cord
};
/** the head recipe: paper + soap + paint + hair (card 1000 x 300); k counts the items shown (0..4) */
export const fxRecipe = (p, k = 4) => {
  const g = p.g, xs = [110, 360, 610, 860];
  const item = (i, draw) => { const kk = Math.max(0, Math.min(1, (k - i) * 3)); if (kk <= 0) return; g.save(); g.translate(xs[i], 140); g.scale(0.5 + 0.5 * kk, 0.5 + 0.5 * kk); draw(); g.restore();
    if (i < 3 && k >= i + 1) txtOut(p, "+", xs[i] + 125, 150, 70, "#ffffff", INK, 8); };
  item(0, () => { p.poly(rr(-64, -60, 64, 64, 24), "#f7f5ef", 6); p.ell(0, -60, 64, 18, "#ecebe4", 5); p.ell(0, -60, 18, 6, "#c9c4b6", 3); }); // toilet roll
  item(1, () => { p.poly(rr(-76, -40, 76, 44, 22), "#f2c6d6", 6); p.stroke([[-40, -12], [36, -12]], 5, "#ffffff"); txt(p, "SABÃO", 0, 16, 26, "#a85a7a", 900); }); // soap
  item(2, () => { p.poly([[-56, -46], [56, -46], [50, 64], [-50, 64]], "#d9a07c", 6); p.ell(0, -46, 56, 14, "#e9b48c", 5); p.stroke([[40, -50], [72, -96]], 7, "#7a4a2a"); p.poly(rr(64, -118, 84, -92, 4), "#c98a60", 3); }); // paint pot + brush
  item(3, () => { for (let i = 0; i < 9; i++) p.stroke(crPts([[-50 + i * 12, 54], [-60 + i * 14, 0], [-40 + i * 10, -52]], false, 6), 8, "#3a2a20"); }); // a hair tuft
  const labels = ["PAPEL", "SABÃO", "TINTA", "CABELO"];
  for (let i = 0; i < 4; i++) if (k > i + 0.15) txtOut(p, labels[i], xs[i], 262, 44, "#ffffff", INK, 8);
};
/** a torch beam (soft card 600 x 420): the torch off the left edge, the beam fanning right to a bright spot. Everything fades
 *  out before the card's edges (a glow cut by the card edge showed as a hard line across the frame). */
export const fxTorch = (p) => {
  const g = p.g, gr = g.createLinearGradient(0, 0, 560, 0);
  gr.addColorStop(0, "rgba(255,246,200,0.7)"); gr.addColorStop(0.55, "rgba(255,240,190,0.32)"); gr.addColorStop(1, "rgba(255,240,190,0)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(0, 192); g.lineTo(560, 60); g.lineTo(560, 360); g.lineTo(0, 228); g.closePath(); g.fill();
  const rg = g.createRadialGradient(450, 210, 8, 450, 210, 138); rg.addColorStop(0, "rgba(255,250,220,0.5)"); rg.addColorStop(1, "rgba(255,250,220,0)");
  g.fillStyle = rg; g.beginPath(); g.arc(450, 210, 138, 0, Math.PI * 2); g.fill();
};
/** the raincoat raft with three escapees paddling, side view on the water (card 680 x 320); t = time */
export const fxRaft = (p, t = 0) => {
  const g = p.g;
  for (let i = 0; i < 3; i++) { // the three heads and paddles
    const x = 200 + i * 130, bob = 4 * Math.sin(t * 3 + i);
    p.poly(rr(x - 34, 120 + bob, x + 34, 200 + bob, 18), "#7d9cc9", 5);
    p.ell(x, 98 + bob, 30, 32, ["#e2b28c", "#d9a07c", "#e9c09c"][i], 5);
    p.poly(crPts([[x - 30, 92 + bob], [x - 22, 66 + bob], [x + 4, 60 + bob], [x + 28, 70 + bob], [x + 32, 92 + bob]], true, 6), ["#3a2a20", "#6a4a2a", "#2b1d16"][i], 4);
    const a = Math.sin(t * 4 + i * 1.3) * 0.5;
    p.stroke([[x + 20, 150 + bob], [x + 20 + Math.cos(-1.1 + a) * 120, 150 + bob - Math.sin(-1.1 + a) * 120]], 8, "#8a6a40");
  }
  p.poly(crPts([[40, 196], [120, 236], [340, 248], [560, 236], [640, 196], [600, 230], [340, 262], [80, 230]], true, 8), "#c9b25a", 7); // the raft
  for (let i = 0; i < 7; i++) p.stroke([[110 + i * 70, 212], [116 + i * 70, 246]], 4, "#8a7a3a"); // raincoat seams
  g.save(); g.globalAlpha = 0.9;
  p.poly(crPts([[0, 250], [100, 238 + 6 * Math.sin(t * 2)], [220, 252], [340, 240 + 6 * Math.sin(t * 2 + 1)], [460, 252], [580, 240], [680, 250], [680, 320], [0, 320]], true, 8), "#2a4a7a", 0);
  g.restore();
};
/** the FBI case file (card 720 x 960); k (0..1) slams the conclusion stamp */
export const fxFBI = (p, k = 0) => {
  p.poly(rr(16, 16, 704, 944, 10), "#e9dfc6", 6);
  p.poly(rr(16, 16, 704, 170, 10), "#1f2c52", 6);
  txt(p, "FBI", 360, 96, 96, "#f4ead2", 400, "center", head);
  txt(p, "CASO: FUGA DE ALCATRAZ", 360, 230, 44, "#1f2c52", 400, "center", head);
  txt(p, "11-12 DE JUNHO DE 1962", 360, 282, 30, "#3a3440", 700, "center", type);
  for (let i = 0; i < 3; i++) { // three mugshot frames
    const x = 140 + i * 220;
    p.poly(rr(x - 80, 330, x + 80, 520, 8), "#cfc6b0", 5);
    p.ell(x, 412, 44, 50, "#9a917e", 0); p.poly([[x - 70, 520], [x - 60, 470], [x + 60, 470], [x + 70, 520]], "#9a917e", 0);
    txt(p, ["MORRIS", "J. ANGLIN", "C. ANGLIN"][i], x, 552, 26, "#3a3440", 700, "center", type);
  }
  textLines(p, 90, 610, 630, 4, 36, "#b9ae94", 7);
  if (k > 0) {
    const g = p.g; g.save(); g.translate(360, 830); g.rotate(-0.1); g.scale(1 + 0.6 * (1 - k), 1 + 0.6 * (1 - k)); g.globalAlpha = Math.min(1, k * 1.6) * 0.9;
    g.strokeStyle = "#cf2a2a"; g.lineWidth = 10; g.strokeRect(-290, -82, 580, 164);
    txt(p, "PROVAVELMENTE", 0, -30, 54, "#cf2a2a", 400, "center", head); txt(p, "AFOGADOS", 0, 40, 70, "#cf2a2a", 400, "center", head);
    g.restore();
  }
};
/** the 2013 letter, hand-written (card 720 x 960); k (0..1) reveals the lines */
export const fxLetter13 = (p, k = 1) => {
  p.poly(rr(16, 16, 704, 944, 8), "#fbf9f2", 6);
  for (let i = 0; i < 16; i++) p.stroke([[60, 140 + i * 50], [660, 140 + i * 50]], 2, "#bcd0e6");
  p.stroke([[120, 40], [120, 930]], 2, "#e6a0a0");
  const lines = ["My name is", "John Anglin.", "I escaped from", "Alcatraz in", "June 1962..."];
  const ink = "#1f2a6a", hand = "italic 400 70px 'Crimson Text', Gelasio, serif";
  const g = p.g; g.save(); g.fillStyle = ink; g.font = hand; g.textBaseline = "alphabetic";
  lines.forEach((s, i) => {
    const kk = Math.max(0, Math.min(1, k * lines.length - i)); if (kk <= 0) return;
    g.save(); g.beginPath(); g.rect(130, 120 + i * 100, 560 * kk, 110); g.clip(); g.fillText(s, 140 + (i % 2) * 10, 184 + i * 100); g.restore();
  });
  g.restore();
  if (k >= 1) scribble(p, 380, 720, 220, ink, 7);
};
