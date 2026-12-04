
// ===================================================================================================================
// Extension for "A guerra dos emus" (Austrália, 1932; 04/12/2026): the emu (stands, runs, pecks; moods; a medal), the
// Lewis machine gun on its bipod (o.fire flashes the muzzle, o.jam puffs smoke), the map of Australia with the west
// highlighted, a cartoon tank, a rabbit. Appended after poy_ext.js in toonx.js (same module scope: p = Pen, txt, txtOut,
// rr, crPts, INK, head, serif, type, shade, plFlag, pyK, pyE).
// ===================================================================================================================
const emK = (x) => Math.max(0, Math.min(1, x));
const EMU_BODY = "#7a6650", EMU_DARK = "#5a4a3a", EMU_SKIN = "#6f8fb8", EMU_LEG = "#8a8f9a", EMU_BEAK = "#4a4a50";

/** the emu (600 x 800), facing right, feet at y 770.
 *  o.pose "stand" | "run" | "peck"; o.t leg phase (run); o.mood "happy" | "smug" | "shock" | "angry" | "laugh" | "sly";
 *  o.look -1..1 moves the pupil; o.flip mirrors it; o.medal hangs a medal on its chest; o.blush pink cheeks */
export const fxEmu = (p, o = {}) => {
  const g = p.g, pose = o.pose ?? "stand", mood = o.mood ?? "happy", t = o.t ?? 0;
  g.save();
  if (o.flip) { g.translate(600, 0); g.scale(-1, 1); }
  const run = pose === "run", peck = pose === "peck";
  const lean = run ? 0.16 : peck ? 0.1 : 0;
  // ---- legs (behind the body): hip (x, 470) -> knee -> foot
  const leg = (hx, ph, far) => {
    const a = run ? Math.sin(t * Math.PI * 2 + ph) : 0, lift = run ? Math.max(0, Math.cos(t * Math.PI * 2 + ph)) : 0;
    const kx = hx + 30 + 40 * a, ky = 600 - 20 * lift, fx = hx + 10 + 120 * a, fy = 770 - 70 * lift;
    const col = far ? shade(EMU_LEG, 0.8) : EMU_LEG;
    p.stroke([[hx, 470], [kx, ky], [fx, fy]], 30, INK); p.stroke([[hx, 470], [kx, ky], [fx, fy]], 20, col);
    for (const [dx, dy] of [[36, 4], [26, -14], [-22, 2]]) { p.stroke([[fx, fy], [fx + dx, fy + dy]], 14, INK); p.stroke([[fx, fy], [fx + dx, fy + dy]], 7, col); }
  };
  leg(260, Math.PI, true); leg(300, 0, false);
  // ---- body: a big shaggy oval
  g.save(); g.translate(300, 380); g.rotate(lean);
  const R = []; for (let i = 0; i < 44; i++) { const a = (i / 44) * Math.PI * 2, rr2 = 1 + (Math.sin(a) > 0.2 ? 0.07 * Math.sin(i * 2.1) * (i % 2 ? 1 : -1) : 0);
    R.push([Math.cos(a) * 190 * rr2, Math.sin(a) * 140 * rr2 + (Math.sin(a) > 0 ? 10 * (i % 2) : 0)]); }
  p.poly(R, EMU_BODY, 9);
  for (let i = 0; i < 9; i++) { const x = -150 + i * 36, y = 30 + 20 * Math.sin(i * 1.7); p.stroke([[x, y - 40], [x + 10, y + 50]], 7, EMU_DARK); }
  for (let i = 0; i < 6; i++) { const x = -120 + i * 44; p.stroke([[x, -60], [x + 8, -10]], 6, shade(EMU_BODY, 1.12)); }
  if (o.medal) { p.stroke([[90, -40], [120, 40]], 14, "#c8392f"); p.stroke([[150, -40], [120, 40]], 14, "#1f4fa8"); p.ell(120, 70, 34, 34, "#f4cf3a", 6); txt(p, "★", 120, 74, 36, "#b88a1a", 900); }
  g.restore();
  // ---- neck and head (forward and down when it pecks or runs)
  const hx = peck ? 520 : run ? 470 : 430, hy = peck ? 560 : run ? 170 : 115;
  const N0 = [400 + (run ? 30 : 0), 300 + (run ? 20 : 0)];
  const neck = crPts([N0, [N0[0] + (hx - N0[0]) * 0.5 + (peck ? 40 : -10), N0[1] + (hy - N0[1]) * 0.5 + (peck ? -30 : 0)], [hx - 10, hy + 30]], false, 8);
  p.stroke(neck, 64, INK); p.stroke(neck, 50, EMU_SKIN);
  p.stroke(neck.slice(0, Math.ceil(neck.length * 0.45)), 50, EMU_BODY);
  // head
  p.ell(hx, hy, 62, 52, EMU_SKIN, 8);
  for (let i = 0; i < 5; i++) p.stroke([[hx - 30 + i * 13, hy - 46], [hx - 36 + i * 13, hy - 70 - (i % 2) * 8]], 6, EMU_DARK);
  // beak (pointing right); open when it laughs or is shocked
  const open = mood === "laugh" || mood === "shock" ? 18 : 0;
  p.poly([[hx + 40, hy - 4], [hx + 118, hy + 8], [hx + 44, hy + 20]], EMU_BEAK, 6);
  if (open) p.poly([[hx + 42, hy + 22], [hx + 108, hy + 24 + open], [hx + 40, hy + 30 + open]], shade(EMU_BEAK, 0.8), 6);
  // eye
  const ex = hx + 8, ey = hy - 8, er = mood === "shock" ? 30 : 26, lk = (o.look ?? 0.4) * 8;
  if (mood === "laugh") { p.arc(ex, ey + 6, 18, 14, 200, 340, 7); }
  else {
    p.ell(ex, ey, er, er, "#ffffff", 6);
    p.ell(ex + lk, ey + 2, mood === "shock" ? 8 : 12, mood === "shock" ? 8 : 12, INK, 0);
    p.ell(ex + lk + 4, ey - 3, 4, 4, "#ffffff", 0);
    if (mood === "smug" || mood === "sly") p.poly([[ex - er - 2, ey - er - 2], [ex + er + 2, ey - er - 2], [ex + er + 2, ey - 4], [ex - er - 2, ey - 2]], EMU_SKIN, 5);
    if (mood === "angry") p.stroke([[ex - 30, ey - 34], [ex + 24, ey - 18]], 9, INK);
  }
  if (mood === "happy" || mood === "smug" || mood === "sly") p.arc(hx + 58, hy + 14, 16, 8, 20, 160, 5);
  if (o.blush) p.ell(hx - 18, hy + 22, 16, 9, "rgba(240,120,140,0.6)", 0);
  g.restore();
  // speed lines when running
  if (run && o.lines !== false) for (let i = 0; i < 4; i++) { const y = 260 + i * 70; const x0 = o.flip ? 560 : 20; p.stroke([[x0, y], [x0 + (o.flip ? -1 : 1) * (60 + 20 * (i % 2)), y]], 8, "rgba(36,23,38,0.55)"); }
};

/** the Lewis machine gun on its bipod (900 x 420), muzzle to the right. o.fire 0..1 flashes the muzzle; o.jam 0..1 puffs smoke */
export const fxMetralhadora = (p, o = {}) => {
  const g = p.g, GUN = "#3a3d45", GUN2 = "#2a2c33", WOOD = "#8a5a32";
  // bipod
  p.stroke([[600, 230], [550, 400]], 16, INK); p.stroke([[600, 230], [550, 400]], 8, GUN);
  p.stroke([[600, 230], [660, 400]], 16, INK); p.stroke([[600, 230], [660, 400]], 8, GUN);
  // stock and grip
  p.poly([[30, 250], [190, 200], [210, 250], [60, 318]], WOOD, 7);
  p.poly([[250, 240], [290, 240], [276, 330], [238, 330]], WOOD, 6);
  // receiver
  p.poly(rr(180, 180, 340, 262, 12), GUN, 7);
  // the finned cooling shroud and the barrel
  p.poly(rr(330, 170, 720, 262, 30), GUN2, 7);
  for (let i = 0; i < 9; i++) p.stroke([[360 + i * 38, 178], [360 + i * 38, 254]], 5, "#5a5e68");
  p.poly(rr(712, 198, 800, 232, 10), GUN, 6);
  // the drum magazine on top
  p.ell(300, 150, 120, 34, GUN, 7); p.ell(300, 140, 120, 30, "#4a4e58", 6); p.ell(300, 138, 26, 9, GUN2, 4);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; p.stroke([[300 + Math.cos(a) * 40, 138 + Math.sin(a) * 11], [300 + Math.cos(a) * 108, 138 + Math.sin(a) * 27]], 3, "#6a6e78"); }
  const kf = emK(o.fire ?? 0);
  if (kf > 0) {
    const cx = 830, cy = 215, s = 0.6 + 0.4 * kf, pts = [];
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = (i % 2 ? 26 : 70) * s; pts.push([cx + Math.cos(a) * r * 1.2, cy + Math.sin(a) * r * 0.8]); }
    p.poly(pts, "#ffd84a", 5); p.ell(cx, cy, 20 * s, 14 * s, "#fff6c0", 0);
  }
  const kj = emK(o.jam ?? 0);
  if (kj > 0) {
    g.save(); g.globalAlpha = 0.85;
    for (const [dx, dy, r] of [[0, 0, 40], [40, -50, 34], [-30, -80, 30], [20, -120, 24]]) p.ell(330 + dx, 70 + dy * kj, r * (0.6 + 0.4 * kj), r * (0.6 + 0.4 * kj), "#d8d4cc", 5);
    g.restore();
  }
};

/** map of Australia (760 x 640): the west (k 0..1) in orange, a pin on the wheat belt, "AUSTRÁLIA" */
export const fxMapaAU = (p, k = 1) => {
  p.poly(rr(10, 10, 750, 630, 28), "#bfe3f6", 7);
  const AU = [[90, 300], [150, 220], [250, 170], [330, 150], [390, 110], [450, 140], [500, 90], [560, 120], [600, 200], [660, 250], [700, 330],
    [690, 430], [640, 500], [560, 560], [480, 560], [420, 520], [360, 500], [280, 520], [200, 540], [130, 520], [90, 450], [70, 380]];
  p.poly(crPts(AU, true, 6), "#e9d9a6", 7);
  if (k > 0) {
    const g = p.g; g.save(); g.globalAlpha = pyE(k);
    p.poly(crPts([[90, 300], [150, 220], [250, 170], [330, 150], [330, 520], [280, 520], [200, 540], [130, 520], [90, 450], [70, 380]], true, 6), "#f0a050", 6);
    g.restore();
  }
  p.poly(crPts([[610, 600], [650, 590], [660, 620], [620, 626]], true, 6), "#e9d9a6", 5);
  txt(p, "AUSTRÁLIA", 470, 330, 58, INK, 400, "center", head);
  if (k > 0.5) {
    const x = 170, y = 420;
    p.poly([[x, y], [x - 20, y - 42], [x + 20, y - 42]], "#d42a2a", 5); p.ell(x, y - 50, 26, 26, "#d42a2a", 5); p.ell(x, y - 50, 9, 9, "#ffffff", 0);
    txtOut(p, "TRIGO", x + 10, y + 50, 50, "#ffe07a", INK, 10);
  }
};

/** a cartoon tank (640 x 400) */
export const fxTanque = (p) => {
  p.poly(rr(60, 250, 580, 350, 50), "#3a3d34", 8);
  for (let i = 0; i < 6; i++) p.ell(120 + i * 80, 300, 34, 34, "#5a5e50", 6);
  p.poly([[80, 250], [560, 250], [520, 170], [120, 170]], "#6f7a4a", 8);
  p.poly(rr(200, 90, 420, 180, 30), "#6f7a4a", 8);
  p.poly(rr(410, 115, 620, 145, 10), "#5a6440", 6);
  p.ell(300, 130, 22, 22, "#f4cf3a", 5); txt(p, "★", 300, 133, 26, "#7a5a12", 900);
};

/** a rabbit (320 x 360), hopping (k 0..1 tucks the legs) */
export const fxCoelho = (p, k = 0) => {
  const C1 = "#b8aea0", C2 = "#9a8f82";
  p.ell(110, 70, 22, 70, C1, 6, 0, 360, -12); p.ell(165, 66, 22, 72, C1, 6, 0, 360, 10);
  p.ell(110, 76, 10, 48, "#f0b4c0", 0, 0, 360, -12); p.ell(165, 72, 10, 50, "#f0b4c0", 0, 0, 360, 10);
  p.ell(170, 250, 110, 80 - 16 * k, C1, 7);
  p.ell(60, 250, 26, 24, "#f4f1ea", 5);
  p.ell(140, 330 - 30 * k, 40, 18, C2, 5); p.ell(250, 320 - 20 * k, 34, 16, C2, 5);
  p.ell(140, 170, 66, 56, C1, 7);
  p.ell(122, 160, 12, 14, "#ffffff", 4); p.ell(124, 162, 6, 7, INK, 0);
  p.ell(170, 160, 12, 14, "#ffffff", 4); p.ell(172, 162, 6, 7, INK, 0);
  p.ell(146, 192, 9, 7, "#e88aa0", 3);
  p.arc(140, 204, 10, 7, 20, 160, 4); p.arc(154, 204, 10, 7, 20, 160, 4);
};
