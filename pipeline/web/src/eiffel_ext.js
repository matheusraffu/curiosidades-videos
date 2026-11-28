
// ===================================================================================================================
// Extension for "O homem que vendeu a Torre Eiffel" (appended after cast_ext.js in toonx.js, same module scope).
// Adds the bowler and the kepi, two faces, and the paper/effect cards of this story. Uses the Pen API above.
// ===================================================================================================================
FACE.suspicious = { eye: ["slit", "slit"], brow: [5, 0], mouth: "dash" };
FACE.sly = { eye: ["lid", "lid"], brow: [1, -4], mouth: "smirk" };
FACE.proud = { eye: ["happy", "happy"], brow: [-1, -3], mouth: "smirk" };
FACE.shout = { eye: ["shock", "shock"], brow: [4, -2], mouth: "O" };

const _hatOnE = hatOn;
hatOn = (p, o, hp, H, cx, hc, light, seed, facing, side) => {
  if (o.hat !== "bowler" && o.hat !== "kepi") return _hatOnE(p, o, hp, H, cx, hc, light, seed, facing, side);
  CUR = o;
  _hatOnE(p, { ...o, hat: "hair" }, hp, H, cx, hc, light, seed, facing, side); // the hair shows under the brim
  const W = 2 * H.a, u = W / 100, ow = 0.85 * 5 * u, f = side ? 0.22 : (facing || 0) * 0.1, deg = (H.rot * 180) / Math.PI;
  if (o.hat === "bowler") {
    const col = o.hatCol ?? "#2b2731";
    const [bx, by] = hl(H, cx, hc, [[f * 0.6, -0.6]])[0];
    p.ell(bx, by, (side ? 1.08 : 1.16) * H.a, 0.13 * H.b, mul(col, [0.82, 0.82, 0.82]), ow, 0, 360, deg); // brim
    const dome = hl(H, cx, hc, crPts([[-0.84 + f, -0.62], [-0.83 + f, -1.04], [-0.56 + f, -1.42], [f, -1.57], [0.56 + f, -1.42], [0.83 + f, -1.04], [0.84 + f, -0.62]], false, 6));
    p.shadedFill(dome, col, mul(col, SH_FELT), light, H.a, 0.35);
    p.poly(dome, null, ow);
    p.poly(hl(H, cx, hc, [[-0.845 + f, -0.64], [0.845 + f, -0.64], [0.84 + f, -0.8], [-0.84 + f, -0.8]]), o.band ?? "#544250", 1.4 * u);
    p.arc(...hl(H, cx, hc, [[-0.3 + f, -1.2]])[0], 0.28 * H.a, 0.16 * H.b, 200, 280, 2.2 * u, "rgba(255,255,255,0.35)");
  } else { // kepi: a short drum leaning forward, flat top, black visor, gold band
    const col = o.hatCol ?? "#1f2c52";
    const body = hl(H, cx, hc, [[-0.86 + f, -0.6], [0.86 + f, -0.6], [0.76 + f * 1.4, -1.42], [-0.74 + f * 1.4, -1.36]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, H.a, 0.35);
    p.poly(body, null, ow);
    p.poly(hl(H, cx, hc, [[-0.86 + f, -0.62], [0.86 + f, -0.62], [0.85 + f, -0.78], [-0.85 + f, -0.78]]), "#b8242c", 1.4 * u);
    p.stroke(hl(H, cx, hc, [[-0.8 + f, -0.84], [0.8 + f, -0.84]]), 1.6 * u, "#e6c35a");
    p.ell(...hl(H, cx, hc, [[f, -1.08]])[0], 0.12 * H.a, 0.12 * H.b, "#e6c35a", 1.6 * u);
    if (side) p.poly(hl(H, cx, hc, [[0.5, -0.62], [1.12, -0.5], [1.0, -0.42], [0.5, -0.5]]), "#16171b", 1.8 * u);
    else { const [vx, vy] = hl(H, cx, hc, [[f * 0.5, -0.6]])[0]; p.ell(vx, vy, 0.74 * H.a, 0.1 * H.b, "#16171b", ow * 0.8, 0, 180, deg); }
  }
};

// ---------------------------------------------------------------- cards (sizes in comments: cw x ch)
const serif = "Gelasio, 'Crimson Text', serif", type = "'Anonymous Pro', monospace", head = "Anton, sans-serif";
const scribble = (p, x, y, w, col = "#1f2a5a", seed = 3) => {
  const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push([x + w * t, y + 10 * Math.sin(t * 19 + seed) + 6 * Math.sin(t * 7 + seed * 2)]); }
  p.stroke(pts, 4, col);
};
const textLines = (p, x0, y0, x1, n, gap = 26, col = "#c8c0ae", w = 8) => { for (let i = 0; i < n; i++) p.stroke([[x0, y0 + i * gap], [x1 - (i === n - 1 ? (x1 - x0) * 0.35 : (i * 37) % 60), y0 + i * gap]], w, col); };
/** tower drawing (line art) inside a box, for the newspaper and the easel plan */
const towerSketch = (p, cx, base, h, col = INK, w = 5, rust = 0) => {
  const hw = h * 0.23, pt = (k) => cx + hw * Math.pow(1 - k, 1.9) * 1.0;
  const L = [], R = [];
  for (let i = 0; i <= 20; i++) { const k = i / 20, y = base - h * k, x = hw * Math.pow(1 - k, 1.8) + h * 0.012; L.push([cx - x, y]); R.push([cx + x, y]); }
  p.stroke(L, w, col); p.stroke(R, w, col);
  const yy = (k) => base - h * k, xx = (k) => hw * Math.pow(1 - k, 1.8) + h * 0.012;
  p.stroke([[cx - xx(0.2) - 6, yy(0.2)], [cx + xx(0.2) + 6, yy(0.2)]], w * 1.3, col);
  p.stroke([[cx - xx(0.42) - 4, yy(0.42)], [cx + xx(0.42) + 4, yy(0.42)]], w * 1.1, col);
  p.arc(cx, base, hw * 0.55, h * 0.14, 180, 360, w, col);
  for (let i = 0; i < 9; i++) { const a = 0.05 + i * 0.1, b = a + 0.1; p.stroke([[cx - xx(a), yy(a)], [cx + xx(b), yy(b)]], w * 0.45, col); p.stroke([[cx + xx(a), yy(a)], [cx - xx(b), yy(b)]], w * 0.45, col); }
  p.stroke([[cx, yy(1)], [cx, yy(1) - h * 0.06]], w, col);
  void pt;
  if (rust) for (let i = 0; i < 14; i++) { const k = (i * 0.071) % 0.9, s = (i % 2 ? 1 : -1); p.ell(cx + s * xx(k) * 0.7, yy(k), 9 + (i % 3) * 4, 7, `rgba(196,96,40,${0.55 * rust})`, 0); }
};
/** "PARIS · 1925" title (900 x 300) */
export const fxTitle = (p, l1 = "PARIS", l2 = "1925") => {
  p.poly(rr(30, 40, 870, 260, 26), "#1f2c52", 8);
  const q = rr(48, 58, 852, 242, 18); p.stroke([...q, q[0]], 4, "#e6c35a");
  txt(p, l1, 450, 120, 92, "#f3ead6", 400, "center", head);
  txt(p, l2, 450, 205, 78, "#e6c35a", 400, "center", head);
};
/** the 1925 newspaper (720 x 960); k (0..1) reddens the headline box */
export const fxJournal = (p, k = 0) => {
  p.poly([[18, 22], [702, 14], [706, 944], [14, 940]], "#f3ecdb", 7);
  txt(p, "LE QUOTIDIEN", 360, 92, 92, INK, 800, "center", serif);
  p.stroke([[50, 146], [670, 146]], 5, INK); p.stroke([[50, 158], [670, 158]], 2, INK);
  txt(p, "PARIS — MAI 1925", 190, 184, 26, "#4a4450", 700, "center", type); txt(p, "25 CENTIMES", 560, 184, 26, "#4a4450", 700, "center", type);
  if (k > 0) { const g = p.g; g.save(); g.globalAlpha = 0.25 * k; g.fillStyle = "#d42a2a"; g.fillRect(40, 214, 640, 236); g.restore(); }
  txt(p, "LA TOUR EIFFEL", 360, 262, 96, INK, 400, "center", head);
  txt(p, "COÛTE TROP CHER !", 360, 370, 88, "#b8242c", 400, "center", head);
  txt(p, "Vieille et rouillée, faut-il la démonter ?", 360, 438, 30, "#3a3440", 700, "center", serif);
  p.poly([[60, 470], [400, 470], [400, 880], [60, 880]], "#e4dccb", 4);
  towerSketch(p, 230, 860, 360, "#3a3440", 5, 1);
  textLines(p, 430, 488, 670, 15, 26, "#bdb6a6", 8);
  p.poly([[60, 470], [400, 470], [400, 880], [60, 880]], null, 4);
};
/** the forged letter (720 x 960); kStamp 0..1 (CONFIDENTIEL lands), kSign 0..1 (signature drawn) */
export const fxLetter = (p, kStamp = 1, kSign = 1) => {
  p.poly([[16, 16], [704, 16], [704, 944], [16, 944]], "#fbf7ea", 6);
  p.ell(360, 112, 58, 58, "#d9b25a", 5); p.ell(360, 112, 40, 40, null, 3); txt(p, "RF", 360, 114, 40, "#7a5a1e", 800, "center", serif);
  txt(p, "RÉPUBLIQUE FRANÇAISE", 360, 202, 30, "#3a3440", 700, "center", serif);
  txt(p, "MINISTÈRE DES POSTES", 360, 252, 46, "#1f2c52", 800, "center", serif);
  txt(p, "ET TÉLÉGRAPHES", 360, 300, 46, "#1f2c52", 800, "center", serif);
  p.stroke([[110, 340], [610, 340]], 3, "#1f2c52");
  txt(p, "Paris, le 8 mai 1925", 520, 378, 24, "#3a3440", 700, "center", type);
  textLines(p, 90, 430, 630, 12, 30, "#c9c1ae", 7);
  txt(p, "Le Directeur Général Adjoint", 470, 820, 26, "#3a3440", 700, "center", serif);
  if (kSign > 0) { const g = p.g; g.save(); g.beginPath(); g.rect(330, 840, 300 * kSign, 90); g.clip(); scribble(p, 360, 880, 230, "#1f2a5a", 5); g.restore(); }
  if (kStamp > 0) {
    const g = p.g; g.save(); g.translate(250, 640); g.rotate(-0.22); g.scale(1 + 0.7 * (1 - kStamp), 1 + 0.7 * (1 - kStamp)); g.globalAlpha = Math.min(1, kStamp * 1.6) * 0.88;
    g.strokeStyle = "#cf2a2a"; g.lineWidth = 10; g.strokeRect(-200, -56, 400, 112); txt(p, "CONFIDENTIEL", 0, 4, 58, "#cf2a2a", 400, "center", head); g.restore();
  }
};
/** visiting card (800 x 440) */
export const fxCard = (p) => {
  p.poly(rr(16, 16, 784, 424, 18), "#fbf8ee", 6); const q = rr(36, 36, 764, 404, 10); p.stroke([...q, q[0]], 3, "#c9a24a");
  txt(p, "MINISTÈRE DES POSTES ET TÉLÉGRAPHES", 400, 98, 28, "#3a3440", 700, "center", serif);
  txt(p, "Directeur Général", 400, 200, 66, "#1f2c52", 800, "center", serif);
  txt(p, "ADJOINT", 400, 280, 60, "#1f2c52", 400, "center", head);
  txt(p, "— Paris —", 400, 362, 28, "#7a5a1e", 700, "center", serif);
};
/** idea bulb (300 x 360); k glow 0..1 */
export const fxBulb = (p, k = 1) => {
  if (k > 0) for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r0 = 118, r1 = 118 + 46 * k; p.stroke([[150 + Math.cos(a) * r0, 150 + Math.sin(a) * r0], [150 + Math.cos(a) * r1, 150 + Math.sin(a) * r1]], 9, "#f4cf3a"); }
  p.ell(150, 140, 80, 84, k > 0 ? "#fff1a0" : "#f2efe6", 7);
  p.poly(rr(112, 214, 188, 280, 8), "#b9bcc4", 6); p.stroke([[114, 236], [186, 236]], 4); p.stroke([[114, 258], [186, 258]], 4);
  p.stroke([[128, 160], [150, 120], [172, 160]], 5, "#c9a24a");
};
/** the easel plan of the tower (720 x 980); kTag 0..1 hangs the red À VENDRE tag; kScrap crosses it into scrap */
export const fxPlan = (p, kTag = 0, kScrap = 0) => {
  p.poly(rr(20, 20, 700, 960, 10), "#24406e", 6);
  const g = p.g; g.save(); g.strokeStyle = "rgba(255,255,255,0.12)"; g.lineWidth = 2; for (let x = 40; x < 700; x += 40) { g.beginPath(); g.moveTo(x, 30); g.lineTo(x, 950); g.stroke(); } for (let y = 40; y < 960; y += 40) { g.beginPath(); g.moveTo(30, y); g.lineTo(690, y); g.stroke(); } g.restore();
  towerSketch(p, 360, 880, 720, "#e9f1ff", 6, 0);
  txt(p, "TOUR EIFFEL", 360, 86, 54, "#e9f1ff", 400, "center", head);
  txt(p, "7 300 t de fer", 560, 620, 34, "#e9f1ff", 700, "center", type);
  if (kScrap > 0) { const s = Math.min(1, kScrap * 1.5); p.stroke([[120, 300], [120 + 480 * s, 300 + 520 * s]], 18, "#e24a3a"); if (kScrap > 0.5) { const t = (kScrap - 0.5) * 2; p.stroke([[600, 300], [600 - 480 * t, 300 + 520 * t]], 18, "#e24a3a"); } }
  if (kTag > 0) {
    const g2 = p.g; g2.save(); g2.translate(470, 200); g2.rotate(0.18 + 0.4 * (1 - kTag)); g2.globalAlpha = Math.min(1, kTag * 2);
    p.stroke([[-120, -60], [0, 0]], 4, "#f4efe2");
    p.poly([[-10, -10], [210, -10], [250, 50], [210, 110], [-10, 110]], "#d42a2a", 6); p.ell(10, 50, 12, 12, "#f4efe2", 4);
    txt(p, "À VENDRE", 118, 52, 52, "#ffffff", 400, "center", head); g2.restore();
  }
};
/** tonnage counter (900 x 420) */
export const fxTons = (p, n = 7000) => {
  p.poly(rr(20, 30, 880, 390, 30), "#2b2731", 8);
  const s = n >= 1000 ? `${Math.floor(n / 1000)}.${String(n % 1000).padStart(3, "0")}` : String(n);
  txt(p, "+" + s, 450, 170, 200, "#f4cf3a", 400, "center", head);
  txt(p, "TONELADAS DE FERRO", 450, 320, 64, "#f3ead6", 400, "center", head);
};
/** name tag (900 x 240) */
export const fxName = (p, l1 = "ANDRÉ POISSON", l2 = "sucateiro") => {
  p.poly([[30, 40], [820, 30], [870, 120], [820, 210], [30, 200]], "#f4cf3a", 8);
  txt(p, l1, 420, 100, 84, INK, 400, "center", head);
  txt(p, l2, 420, 172, 38, "#4a3a20", 700, "center", serif);
};
/** fish hook with a gold coin as bait (300 x 600) */
export const fxHook = (p, swing = 0) => {
  const g = p.g; g.save(); g.translate(150, 0); g.rotate(swing * 0.12);
  p.stroke([[0, 0], [0, 330]], 4, "#3a3440");
  p.poly([[-6, 330], [6, 330], [6, 430], [-6, 430]], "#b9bcc4", 4);
  p.arc(30, 430, 36, 50, 0, 180, 12, "#9aa0aa"); p.arc(30, 430, 36, 50, 0, 180, 3);
  p.poly([[66, 430], [78, 386], [56, 404]], "#9aa0aa", 4);
  p.ell(30, 512, 46, 46, "#f4cf3a", 6); txt(p, "F", 30, 514, 50, "#8a6a1e", 900);
  g.restore();
};
/** envelope (600 x 420); k 0 flat .. 1 bulging with banknotes */
export const fxEnvelope = (p, k = 0) => {
  if (k > 0) for (let i = 0; i < 4; i++) { const x = 130 + i * 90, h = 70 + 60 * k + (i % 2) * 20; p.poly([[x, 150 - h], [x + 140, 150 - h - 14], [x + 146, 160], [x + 6, 172]], "#9cc78a", 5); txt(p, "1000", x + 74, 140 - h + 40, 30, "#2f5a2a", 900); }
  const b = 10 * k;
  p.poly([[40, 130 - b], [560, 130 - b], [566 + b, 390], [34 - b, 390]], "#efe3c2", 7);
  p.poly([[40, 130 - b], [300, 270 + b], [560, 130 - b]], null, 5);
  p.stroke([[34 - b, 390], [250, 250]], 4); p.stroke([[566 + b, 390], [350, 250]], 4);
};
/** stack of banknotes (600 x 360) */
export const fxCash = (p) => {
  for (let i = 0; i < 5; i++) { const y = 250 - i * 34, x = 60 + (i % 2) * 18; p.poly(rr(x, y, x + 470, y + 90, 8), i === 4 ? "#a8d48e" : "#8fbf78", 5); }
  p.poly(rr(78, 106, 548, 196, 8), "#a8d48e", 5); p.poly(rr(270, 106, 330, 196, 2), "#e6c35a", 3);
  txt(p, "1000 F", 160, 152, 40, "#2f5a2a", 900); txt(p, "1000 F", 450, 152, 40, "#2f5a2a", 900);
};
/** green check (300 x 300) */
export const fxCheck = (p) => { p.ell(150, 150, 120, 120, "#3aa35a", 8); p.stroke([[86, 156], [134, 204], [218, 104]], 26, "#ffffff"); };
/** Europe map with the route Paris -> Vienna (900 x 700); k draws the route, t moves the train */
export const fxEuroMap = (p, k = 0) => {
  p.poly(rr(16, 16, 884, 684, 18), "#bfe0f0", 6);
  const land = [[60, 120], [260, 70], [460, 90], [640, 60], [860, 120], [870, 640], [520, 670], [300, 640], [200, 560], [110, 600], [40, 470], [90, 330]];
  p.poly(crPts(land, true, 5), "#eadcb5", 5);
  p.stroke(crPts([[300, 120], [420, 260], [560, 300], [700, 380], [820, 360]], false, 6), 3, "#c9b98e");
  p.stroke(crPts([[120, 380], [260, 330], [380, 420], [470, 520]], false, 6), 3, "#c9b98e");
  const P = [250, 300], Vv = [690, 360];
  const pts = []; for (let i = 0; i <= 40; i++) { const s = i / 40; pts.push([P[0] + (Vv[0] - P[0]) * s, P[1] + (Vv[1] - P[1]) * s - 90 * Math.sin(Math.PI * s)]); }
  const n = Math.round(40 * Math.min(1, k));
  const g = p.g; g.save(); g.setLineDash([22, 16]); p.stroke(pts.slice(0, n + 1), 9, "#c22f45"); g.restore();
  p.ell(P[0], P[1], 16, 16, "#1f2c52", 5); p.ell(Vv[0], Vv[1], 16, 16, "#c22f45", 5);
  txt(p, "PARIS", P[0], P[1] + 52, 46, INK, 400, "center", head); txt(p, "VIENA", Vv[0], Vv[1] + 52, 46, "#c22f45", 400, "center", head);
  if (k > 0 && k < 1.2) { const [x, y] = pts[Math.min(40, n)]; p.poly(rr(x - 34, y - 26, x + 34, y + 18, 8), "#2b2731", 4); p.ell(x - 18, y + 22, 9, 9, "#2b2731", 3); p.ell(x + 18, y + 22, 9, 9, "#2b2731", 3); p.poly(rr(x + 12, y - 44, x + 26, y - 24, 3), "#2b2731", 3); }
};
/** the death certificate (720 x 1000); k reveals the occupation (typewriter), kRing circles it */
export const fxCert = (p, k = 0, kRing = 0) => {
  p.poly([[16, 16], [704, 16], [704, 984], [16, 984]], "#f6f1e2", 6);
  p.stroke([[40, 40], [680, 40], [680, 960], [40, 960], [40, 40]], 3, "#8a7a5a");
  txt(p, "CERTIDÃO DE ÓBITO", 360, 120, 58, INK, 400, "center", head);
  p.stroke([[90, 168], [630, 168]], 3, "#8a7a5a");
  const row = (y, label, val) => { txt(p, label, 80, y, 30, "#5a5040", 700, "left", type); if (val) txt(p, val, 80, y + 44, 38, "#1f2a5a", 700, "left", type); p.stroke([[80, y + 70], [640, y + 70]], 2, "#c9bfa6"); };
  row(230, "NOME:", "VICTOR LUSTIG");
  row(350, "FALECIMENTO:", "11 / 03 / 1947");
  row(470, "LOCAL:", "SPRINGFIELD, EUA");
  txt(p, "PROFISSÃO:", 80, 600, 34, "#5a5040", 700, "left", type);
  const full = "APRENDIZ", full2 = "DE VENDEDOR", n = Math.round((full.length + full2.length) * Math.min(1, k));
  txt(p, full.slice(0, Math.min(n, full.length)), 80, 676, 64, "#b8242c", 700, "left", type);
  if (n > full.length) txt(p, full2.slice(0, n - full.length), 80, 752, 64, "#b8242c", 700, "left", type);
  if (kRing > 0) { const g = p.g; g.save(); g.strokeStyle = "#d42a2a"; g.lineWidth = 9; g.beginPath(); g.ellipse(310, 712, 280, 110, -0.05, -Math.PI * 0.6, -Math.PI * 0.6 + Math.PI * 2.1 * Math.min(1, kRing)); g.stroke(); g.restore(); }
  scribble(p, 420, 900, 200, "#3a3440", 9);
};
/** speech-bubble whisper "psiu..." (500 x 300) */
export const fxShh = (p) => { p.poly(crPts([[60, 60], [440, 50], [460, 200], [200, 214], [120, 280], [130, 210], [50, 190]], true, 5), "#ffffff", 7); txt(p, "psiu…", 255, 132, 86, INK, 900); };
/** stamp "DE NOVO!" / "VENDIDA!" etc (760 x 380): reuse fxStamp2 */
export const fxBigStamp = (p, s, col = "#d42a2a", bg = "") => fxStamp2(p, s, "", col, bg);
/** banknote (300 x 150) */
export const fxBill = (p) => { p.poly(rr(10, 10, 290, 140, 10), "#a8d48e", 5); p.ell(150, 75, 34, 34, "#8fbf78", 3); txt(p, "1000", 70, 75, 30, "#2f5a2a", 900); txt(p, "F", 236, 75, 34, "#2f5a2a", 900); };
/** the bowler hat alone (grabbed by the gendarme) (300 x 220) */
export const fxBowler = (p) => { p.ell(150, 168, 136, 26, "#3a3540", 6); p.poly(crPts([[48, 164], [52, 96], [100, 46], [150, 36], [200, 46], [248, 96], [252, 164]], false, 6), "#2b2731", 6); p.poly([[48, 150], [252, 150], [252, 172], [48, 172]], "#544250", 3); };
/** blush with embarrassment lines (400 x 160) */
export const fxBlush = (p) => { const g = p.g; g.save(); g.globalAlpha = 0.7; p.ell(90, 80, 70, 38, "#f07a8a", 0); p.ell(310, 80, 70, 38, "#f07a8a", 0); g.restore();
  for (const x of [60, 90, 120, 280, 310, 340]) p.stroke([[x + 10, 58], [x - 6, 102]], 6, "#c84a5a"); };
/** sweat drop (120 x 180) */
export const fxSweat = (p) => p.poly(crPts([[60, 14], [96, 110], [60, 160], [24, 110]], true, 6), "#bfe6ff", 6);
/** souvenir: a little tower with a VENDIDA tag (600 x 800) */
export const fxSouvenir = (p) => {
  towerSketch(p, 230, 760, 700, "#8d6447", 14, 0);
  const g = p.g; g.save(); g.translate(400, 330); g.rotate(0.22);
  p.stroke([[-150, -40], [0, 0]], 5, "#3a3440");
  p.poly([[-6, -50], [180, -50], [214, 10], [180, 70], [-6, 70]], "#d42a2a", 7); p.ell(14, 10, 12, 12, "#f4efe2", 4);
  txt(p, "VENDIDA", 104, 12, 44, "#ffffff", 400, "center", "Anton, sans-serif"); g.restore();
};
