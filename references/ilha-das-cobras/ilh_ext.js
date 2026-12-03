
// ===================================================================================================================
// Extension for "A ilha das cobras" (03/12/2026): the golden lancehead (jararaca-ilhoa: coiled, raised or low, moods,
// tongue), a little bird (flaps, moods), a mouse with a red X, the PROIBIDO DESEMBARCAR sign, the map of the São Paulo
// coast with the island and the 33 km line, the phone with the viral post, the square-metre tile, a stack of dollars and
// a "VOCÊ" arrow. Appended after pl_ext.js in toonx.js (same module scope: p = Pen, txt, txtOut, rr, crPts, INK, head...).
// ===================================================================================================================
const ihK = (x) => Math.max(0, Math.min(1, x));
const ihS = (a, b, x) => { const u = ihK((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const IH_BODY = "#e2b54e", IH_DARK = "#a87a2e", IH_SPOT = "#8f6424", IH_BELLY = "#f4e0a0", IH_RED = "#d42a2a", IH_PAPER = "#f6efdd";

/** thick tube along a centreline with a width function: ink pass, colour pass, belly highlight, blotches */
const ihTube = (p, pts, wf, o = {}) => {
  const g = p.g, n = pts.length;
  g.lineCap = "round"; g.lineJoin = "round";
  for (const [pass, col, extra] of [[0, INK, 13], [1, o.body ?? IH_BODY, 0]]) {
    for (let i = 0; i < n - 1; i++) {
      const w = wf((i + 0.5) / (n - 1)) * 2 + extra;
      g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(pts[i][0], pts[i][1]); g.lineTo(pts[i + 1][0], pts[i + 1][1]); g.stroke();
    }
  }
  // the lighter belly side (below the centreline) and the darker back
  for (let i = 0; i < n - 1; i++) {
    const a = pts[i], b = pts[i + 1]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const w = wf((i + 0.5) / (n - 1)), nx = -dy, ny = dx, s = ny >= 0 ? 1 : -1;
    g.strokeStyle = o.belly ?? IH_BELLY; g.lineWidth = w * 0.55; g.beginPath();
    g.moveTo(a[0] + nx * s * w * 0.42, a[1] + ny * s * w * 0.42); g.lineTo(b[0] + nx * s * w * 0.42, b[1] + ny * s * w * 0.42); g.stroke();
  }
  // blotches every ~38 px
  let acc = 0;
  for (let i = 0; i < n - 1; i++) {
    const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); acc += l;
    if (acc < 38) continue; acc = 0;
    const t = i / (n - 1), w = wf(t); if (w < 12 || t > 0.93) continue;
    p.ell(a[0], a[1], w * 0.42, w * 0.3, o.spot ?? IH_SPOT, 0, 0, 360, Math.atan2(b[1] - a[1], b[0] - a[0]));
  }
};
/** the snake's head, front view, centre (hx, hy), scale s; o: mood, tongue 0..1, look -1..1, blush, tilt (radians) */
const ihHead = (p, hx, hy, s, o) => {
  const g = p.g, mood = o.mood ?? "happy";
  g.save(); g.translate(hx, hy); g.rotate(o.tilt ?? 0); g.scale(s, s);
  const shape = crPts([[-78, -26], [-58, -62], [0, -74], [58, -62], [78, -26], [62, 20], [30, 50], [0, 56], [-30, 50], [-62, 20]], true, 6);
  // tongue first (behind the chin) when out
  const tg = ihK(o.tongue ?? 0);
  if (tg > 0.05) {
    const L = 34 + 40 * tg, wob = 7 * Math.sin((o.tw ?? 0) * 9);
    const tp = [[14, 36], [14 + L * 0.5, 44 + L * 0.2 + wob * 0.4], [14 + L, 46 + L * 0.3 + wob]], e = tp[2];
    p.stroke(tp, 13, INK); p.stroke(tp, 7, "#e2453c");
    for (const [fx, fy] of [[16, -8], [14, 12]]) { p.stroke([e, [e[0] + fx, e[1] + fy]], 11, INK); p.stroke([e, [e[0] + fx, e[1] + fy]], 6, "#e2453c"); }
  }
  p.poly(shape, o.body ?? IH_BODY, 7);
  // darker cap and the cheek stripe
  p.clip(shape, () => { p.poly(crPts([[-80, -30], [-50, -70], [50, -70], [80, -30], [40, -40], [0, -36], [-40, -40]], true, 6), IH_DARK, 0);
    for (const sd of [-1, 1]) p.stroke([[sd * 40, -10], [sd * 76, 10]], 7, IH_DARK); });
  p.poly(shape, null, 7);
  p.dot(-13, 32, 4); p.dot(13, 32, 4);
  // eyes
  const big = mood === "shock" || mood === "scared" ? 1.28 : 1, lx = 6 * (o.look ?? 0);
  if (mood === "laugh" || mood === "love") {
    for (const sd of [-1, 1]) p.arc(sd * 32, -22, 18, 14, 200, 340, 7, INK);
  } else {
    for (const sd of [-1, 1]) {
      const ex = sd * 33, ey = -24;
      p.ell(ex, ey, 23 * big, 25 * big, "#ffffff", 5);
      const pr = mood === "shock" || mood === "scared" ? 0.7 : 1;
      p.ell(ex + lx + sd * 2, ey + 3, 8 * pr, 14 * pr, INK, 0); p.ell(ex + lx + sd * 2 + 3, ey - 4, 3, 3, "#ffffff", 0);
      // lids and brows by mood
      const top = ey - 25 * big;
      if (mood === "sly" || mood === "smug") p.poly([[ex - 25, top - 2], [ex + 25, top - 2], [ex + 25, ey - 4 + (sd > 0 ? 4 : -2)], [ex - 25, ey - 4 + (sd > 0 ? -2 : 4)]], o.body ?? IH_BODY, 5);
      if (mood === "angry") p.poly([[ex - 25, top - 2], [ex + 25, top - 2], [ex + 25, ey - (sd > 0 ? 14 : 2)], [ex - 25, ey - (sd > 0 ? 2 : 14)]], o.body ?? IH_BODY, 5);
      if (mood === "sad") p.poly([[ex - 25, top - 2], [ex + 25, top - 2], [ex + 25, ey - (sd > 0 ? 4 : 16)], [ex - 25, ey - (sd > 0 ? 16 : 4)]], o.body ?? IH_BODY, 5);
      if (mood === "shock" || mood === "scared") p.stroke([[ex - 18, top - 14], [ex + 18, top - 18 + sd * 2]], 6, INK);
    }
  }
  // mouth
  if (mood === "shock") p.ell(0, 30, 16, 14, "#5a1f2a", 5);
  else if (mood === "scared") p.stroke(crPts([[-30, 30], [-15, 24], [0, 32], [15, 24], [30, 30]], false, 6), 6, INK);
  else if (mood === "sad" || mood === "angry") p.stroke(crPts([[-28, 34], [0, 24], [28, 34]], false, 6), 6, INK);
  else if (mood === "sly" || mood === "smug") p.stroke(crPts([[-30, 24], [0, 30], [26, 18], [34, 12]], false, 6), 6, INK);
  else { p.poly(crPts([[-34, 18], [0, 22], [34, 18], [20, 36], [0, 40], [-20, 36]], true, 6), "#5a1f2a", 5); p.ell(0, 34, 12, 5, "#e2453c", 0); }
  if (o.blush) { g.save(); g.globalAlpha = 0.55; p.ell(-52, 8, 14, 8, "#f07a8a", 0); p.ell(52, 8, 14, 8, "#f07a8a", 0); g.restore(); }
  g.restore();
};

/** the golden lancehead (640 x 560; it touches the ground at y ~515). o: pose (coil | up | low), mood (happy | sly | smug |
 *  shock | scared | sad | angry | laugh), tongue 0..1, tw (tongue wobble time), look -1..1, wave (body phase), flip, blush */
export const fxJararaca = (p, o = {}) => {
  const g = p.g, pose = o.pose ?? "coil", wv = o.wave ?? 0;
  g.save();
  if (o.flip) { g.translate(640, 0); g.scale(-1, 1); }
  // soft ground shadow
  g.save(); g.globalAlpha = 0.22; p.ell(330, 522, 250, 22, "#2a2010", 0); g.restore();
  if (pose === "coil") {
    // three stacked rings (bottom first), then the neck rising from the top ring to the head
    const ring = (cx, cy, rx, ry, w) => { const pts = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } ihTube(p, pts, () => w); };
    ring(310, 478, 190, 40, 30); ring(318, 430, 150, 34, 28); ring(326, 388, 110, 28, 26);
    // the tail tip peeking out at the left
    ihTube(p, crPts([[150, 492], [100, 500], [60, 494]], false, 6), (t) => 22 * (1 - t) + 6);
    const sw = 10 * Math.sin(wv);
    const neck = crPts([[360, 400], [430, 380], [440, 320], [400 + sw, 260], [410 + sw, 200], [440 + sw, 168]], false, 8);
    ihTube(p, neck, (t) => 26 - 2 * t);
    ihHead(p, 448 + sw, 132, 1.12, o);
  } else if (pose === "up") {
    // lying S on the ground, then rising
    const pts = []; for (let i = 0; i <= 12; i++) { const x = 40 + i * 40; pts.push([x, 500 - 12 * Math.sin(i * 0.9 + wv) * (i / 12)]); }
    const all = crPts([...pts, [540, 470], [560, 410], [526, 350], [480, 300], [455, 240], [468, 188]], false, 6);
    ihTube(p, all, (t) => 8 + 22 * ihS(0, 0.35, t) - 3 * ihS(0.85, 1, t));
    ihHead(p, 476, 150, 1.12, o);
  } else {
    // low and sneaky: the whole body on the ground, head at the right, close to the ground
    const pts = []; for (let i = 0; i <= 13; i++) { const x = 30 + i * 36; pts.push([x, 500 - 16 * Math.sin(i * 0.8 + wv)]); }
    const all = crPts([...pts, [530, 470], [556, 440]], false, 6);
    ihTube(p, all, (t) => 8 + 22 * ihS(0, 0.35, t));
    ihHead(p, 560, 400, 0.85, { ...o, tilt: (o.tilt ?? 0) + 0.12 });
  }
  g.restore();
};

/** a little songbird (400 x 360), side view facing right; o: mood (happy | shock | scared), flap 0..1, flip */
export const fxPassaro = (p, o = {}) => {
  const g = p.g, mood = o.mood ?? "happy", fl = ihK(o.flap ?? 0);
  g.save(); if (o.flip) { g.translate(400, 0); g.scale(-1, 1); }
  // tail
  p.poly([[110, 190], [30, 170], [40, 210], [110, 220]], "#5a4a3a", 6);
  // legs
  for (const x of [190, 220]) { p.stroke([[x, 260], [x - 4, 312]], 7, "#e8a23a"); p.stroke([[x - 18, 314], [x + 12, 314]], 6, "#e8a23a"); }
  // body
  p.poly(crPts([[100, 200], [160, 140], [250, 130], [300, 170], [290, 240], [220, 270], [140, 258]], true, 8), "#7a6250", 7);
  p.poly(crPts([[170, 200], [250, 186], [286, 220], [230, 260], [170, 250]], true, 8), "#e8b07a", 0);
  // head
  p.ell(292, 140, 62, 58, "#6a5444", 7);
  p.poly([[346, 132], [392, 144], [346, 158]], "#f2b630", 5);
  if (mood === "shock" || mood === "scared") { p.ell(304, 126, 20, 22, "#ffffff", 5); p.ell(308, 128, 6, 6, INK, 0); p.stroke([[288, 92], [318, 86]], 5, INK); }
  else { p.ell(306, 128, 14, 16, "#ffffff", 4); p.ell(310, 130, 7, 8, INK, 0); p.ell(312, 126, 2.5, 2.5, "#ffffff", 0); }
  // wing (flaps up)
  const a = -0.2 - 1.3 * fl;
  g.save(); g.translate(190, 180); g.rotate(a);
  p.poly(crPts([[0, 0], [70, -20], [120, 10], [60, 40], [-10, 30]], true, 8), "#5f4a3a", 6);
  for (let k = 0; k < 3; k++) p.stroke([[40 + k * 22, -4 + k * 4], [70 + k * 18, 22 + k * 2]], 3, "#3a2a20");
  g.restore();
  if (mood === "scared") for (let i = 0; i < 3; i++) p.stroke([[350 + i * 14, 70 - i * 8], [368 + i * 14, 52 - i * 8]], 5, INK);
  g.restore();
};

/** a grey mouse (480 x 360) with an optional big red X over it */
export const fxRato = (p, crossed = true) => {
  p.stroke(crPts([[120, 250], [70, 270], [40, 230], [60, 190]], false, 8), 10, INK); p.stroke(crPts([[120, 250], [70, 270], [40, 230], [60, 190]], false, 8), 5, "#e8a0a8");
  p.poly(crPts([[110, 250], [150, 170], [260, 150], [350, 200], [370, 250], [300, 280], [160, 282]], true, 8), "#9a9aa2", 7);
  p.ell(300, 150, 42, 46, "#9a9aa2", 6); p.ell(300, 150, 24, 28, "#e8a0a8", 0);
  p.ell(372, 228, 10, 9, "#e8607a", 4); p.ell(344, 206, 10, 12, "#ffffff", 4); p.ell(347, 208, 5, 6, INK, 0);
  for (const dy of [-10, 6]) p.stroke([[372, 236 + dy * 0.4], [420, 226 + dy]], 3, INK);
  for (const x of [190, 290]) p.stroke([[x, 280], [x, 300]], 8, "#9a9aa2");
  if (crossed) { p.stroke([[60, 60], [420, 320]], 46, "#ffffff"); p.stroke([[420, 60], [60, 320]], 46, "#ffffff"); p.stroke([[60, 60], [420, 320]], 34, IH_RED); p.stroke([[420, 60], [60, 320]], 34, IH_RED); }
};

/** the landing sign (900 x 560): PROIBIDO DESEMBARCAR with a crossed-out walking person */
export const fxPlaca = (p) => {
  p.poly(rr(16, 16, 884, 544, 30), "#f7f3e8", 9);
  p.poly(rr(40, 40, 860, 520, 22), null, 5);
  // the icon: a red circle with a slash over a walking figure
  p.ell(200, 280, 130, 130, "#ffffff", 0);
  p.dot(200, 196, 22, INK); p.stroke([[200, 222], [190, 300]], 18, INK); p.stroke([[190, 300], [150, 370]], 16, INK); p.stroke([[190, 300], [230, 368]], 16, INK);
  p.stroke([[198, 240], [150, 280]], 14, INK); p.stroke([[198, 240], [246, 270]], 14, INK);
  p.g.save(); p.g.lineWidth = 26; p.g.strokeStyle = IH_RED; p.g.beginPath(); p.g.arc(200, 280, 120, 0, Math.PI * 2); p.g.stroke(); p.g.restore();
  p.stroke([[118, 198], [282, 362]], 26, IH_RED);
  txt(p, "PROIBIDO", 580, 210, 120, IH_RED, 400, "center", head);
  txt(p, "DESEMBARCAR", 580, 330, 88, INK, 400, "center", head);
  txt(p, "ÁREA PROTEGIDA", 580, 430, 46, "#3a5a3a", 800, "center");
};

/** the map (720 x 960): the São Paulo coast at the top, the island below, the 33 km line drawn as k goes 0..1 */
export const fxMapaIlha = (p, k = 1) => {
  p.poly(rr(16, 16, 704, 944, 28), "#9fd0ea", 7);
  p.clip(rr(16, 16, 704, 944, 28), () => {
    p.poly(crPts([[0, 0], [720, 0], [720, 250], [600, 290], [470, 330], [330, 380], [200, 420], [80, 470], [0, 500]], true, 8), "#cfe3a0", 6);
    p.poly(crPts([[0, 0], [720, 0], [720, 140], [560, 170], [380, 210], [200, 250], [0, 300]], true, 8), "#9cc77a", 0);
    for (let i = 0; i < 9; i++) p.arc(80 + i * 70, 600 + 30 * (i % 3), 26, 10, 200, 340, 4, "rgba(255,255,255,0.7)");
  });
  txt(p, "SÃO PAULO", 470, 110, 64, "#2f5a2a", 400, "center", head);
  p.dot(560, 268, 11, INK); txt(p, "SANTOS", 600, 228, 36, INK, 800, "center");
  p.dot(250, 398, 11, INK); txt(p, "ITANHAÉM", 250, 356, 36, INK, 800, "center");
  // the island
  p.poly(crPts([[400, 760], [450, 730], [510, 742], [530, 780], [490, 810], [420, 800]], true, 8), "#4f9a44", 6);
  txt(p, "QUEIMADA", 466, 852, 44, INK, 400, "center", head); txt(p, "GRANDE", 466, 900, 44, INK, 400, "center", head);
  // the dashed line from the coast to the island
  const a = [256, 412], b = [452, 744], kk = ihK(k), e = [a[0] + (b[0] - a[0]) * kk, a[1] + (b[1] - a[1]) * kk];
  const g = p.g; g.save(); g.setLineDash([22, 16]); g.lineCap = "round"; g.lineWidth = 9; g.strokeStyle = IH_RED; g.beginPath(); g.moveTo(...a); g.lineTo(...e); g.stroke(); g.restore();
  if (kk > 0.6) { p.poly(rr(170, 540, 350, 620, 18), "#ffffff", 5); txt(p, "33 KM", 260, 582, 54, IH_RED, 400, "center", head); }
};

/** the phone with the viral post (560 x 980) */
export const fxPostCobra = (p, likes = 1) => {
  p.poly(rr(20, 20, 540, 960, 60), "#1e1e24", 8);
  p.poly(rr(48, 80, 512, 900, 18), "#ffffff", 0);
  p.ell(280, 52, 40, 8, "#3a3a44", 0);
  p.ell(104, 136, 30, 30, "#f4cf3a", 4); txt(p, "@fatos_chocantes", 290, 136, 34, INK, 800, "center");
  p.poly(rr(70, 190, 490, 560, 10), "#5f8a46", 0);
  for (let r2 = 0; r2 < 5; r2++) for (let c = 0; c < 6; c++) { const x = 100 + c * 66, y = 230 + r2 * 66; p.stroke(crPts([[x - 22, y + 14], [x - 6, y - 6], [x + 8, y + 10], [x + 22, y - 8]], false, 5), 14, INK); p.stroke(crPts([[x - 22, y + 14], [x - 6, y - 6], [x + 8, y + 10], [x + 22, y - 8]], false, 5), 8, IH_BODY); }
  txt(p, "1 COBRA POR", 280, 640, 62, INK, 400, "center", head);
  txt(p, "METRO QUADRADO!!", 280, 712, 58, IH_RED, 400, "center", head);
  txt(p, "URGENTE!!!", 280, 784, 50, INK, 900, "center");
  const hx = 120, hy = 860; p.poly(crPts([[hx, hy + 22], [hx - 26, hy], [hx - 20, hy - 18], [hx, hy - 10], [hx + 20, hy - 18], [hx + 26, hy]], true, 6), IH_RED, 0);
  txt(p, likes >= 1 ? "2,3 mi" : Math.round(likes * 2300) + " mil", 230, 860, 40, IH_RED, 900, "center");
  txt(p, "480 mil", 400, 860, 36, "#3a3a44", 800, "center");
};

/** one square metre on the ground (400 x 400): a dashed square and the label */
export const fxMetro = (p, label = true) => {
  const g = p.g; g.save(); g.setLineDash([26, 16]); g.lineWidth = 12; g.strokeStyle = "#fffbe8"; g.strokeRect(24, 24, 352, 352); g.restore();
  if (label) txtOut(p, "1 m²", 200, 330, 56, "#fffbe8", INK, 10);
};

/** a stack of dollars (640 x 420) */
export const fxDolar = (p) => {
  for (let i = 0; i < 4; i++) { const y = 300 - i * 46, x = 80 + (i % 2) * 18;
    p.poly(rr(x, y - 70, x + 460, y + 40, 12), "#a9d18e", 6); p.poly(rr(x + 18, y - 54, x + 442, y + 24, 8), null, 3);
    p.ell(x + 230, y - 15, 44, 34, "#cfe8b8", 4); txt(p, "$", x + 230, y - 13, 56, "#2f6a2a", 900); txt(p, "100", x + 70, y - 30, 30, "#2f6a2a", 900); txt(p, "100", x + 390, y + 2, 30, "#2f6a2a", 900); }
  p.poly(rr(250, 84, 330, 352, 6), "#f4f1ea", 4);
};

/** a "VOCÊ" label with an arrow pointing down (420 x 520) */
export const fxSetaVoce = (p) => {
  p.poly(rr(40, 30, 380, 170, 26), "#f4cf3a", 8);
  txt(p, "VOCÊ", 210, 104, 100, INK, 400, "center", head);
  p.poly([[160, 180], [260, 180], [260, 330], [330, 330], [210, 480], [90, 330], [160, 330]], "#f4cf3a", 8);
};
