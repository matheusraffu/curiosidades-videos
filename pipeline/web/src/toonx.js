// Our own flat 2D cartoon cast (riflemen, officer, townsfolk, kid, parent) + 2D effects, drawn on a canvas.
// Construction v2 (characters.md, our own cast): superellipse heads (pointed crown 1.75 / full jaw 2.3, chin taper,
// seeded side bulge + tilt), bean torsos, single-stroke limbs with ink-dot hands, a thick-thin plum outline weighted
// away from the light, soft painted crescents, deadpan lidded eyes, no blush, no catchlights.
// Design space 600 x 1000 units (soles at y = 975); the canvas transform scales it.
export const INK = "#241726";
export const SKIN = "#ffe2c2";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
                                   
const SH_SKIN     = [0.96, 0.86, 0.84]; // measured shadow/lit ratio on skin heads
const SH_CLOTH     = [0.64, 0.66, 0.74]; // torsos: lit side -> far side ~0.65
const SH_FELT     = [0.62, 0.62, 0.7];

                                              
                      
                                                                                                                             
                                                                                                                                
                
  
                           

const rad = (d        ) => (d * Math.PI) / 180;
const clamp = (x        , a        , b        ) => Math.max(a, Math.min(b, x));
export const mul = (c        , m    ) => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v        , k        ) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c        , k        ) => mul(c, [k, k, k]);
export const mix = (a        , b        , t        ) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s        ) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
/** deterministic per-character random in [0, 1) */
const rnd = (seed        , k        ) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const rotPts = (pts      , a        , cx        , cy        )       =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const rotAbout = (q    , a        , c    )     => rotPts([q], a, c[0], c[1])[0];
const lerp2 = (a    , b    , t        )     => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** smooth curve from a through (near) k to b, as a polyline */
const curve = (a    , k    , b    , n = 10)       => {
  const c     = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out       = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

export const RIFLEMAN         = { jacket: "#357650", pants: "#3d4440", boots: INK, hat: "shako", belt: "#f1efe6", buttons: "#d9dde0", rifle: true };
export const OFFICER         = { ...RIFLEMAN, hat: "shako_tall", buttons: "#e8c45a", sash: "#c0353a", sword: true, moustache: "#4a3020", rifle: false, belt: null, build: "stout" };
export const KID         = { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", build: "kid" };
export const PARENT         = { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a" };
export const SKINS = [SKIN, "#f5c9a0", "#ecd0b6", "#c99067"];

export const soldier = (v = 0, extra                  = {})         => {
  const o         = { ...RIFLEMAN, skin: SKINS[v % 4] };
  if (v % 4 === 1) o.moustache = "#4a3426";
  if (v % 4 === 3) o.moustache = "#2a201a";
  return { ...o, ...extra };
};

export const townsfolk = (v = 0)         => {
  const coats = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9"];
  const o         = { jacket: coats[v % 6], pants: "#3b3f52", boots: "#4a3426", skin: SKINS[v % 4] };
  return v % 2 ? { ...o, hat: "bonnet", dress: ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3] } : { ...o, hat: "tophat" };
};

export class Pen {
  g                          ;
  ol = 12;
  /** [angle, cx, cy] rotation about (cx, cy), optional post-translation [.., dx, dy] */
  rot                  = null;
  constructor(g                          ) { this.g = g; }
  P(x        , y        )     {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0, c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  path(pts      , close         ) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => { const [x, y] = this.P(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    if (close) g.closePath();
  }
  /** filled shape with an ink outline; fill=null draws the outline only */
  poly(pts      , fill               , ol         ) {
    const g = this.g, w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
  }
  ell(cx        , cy        , rx        , ry        , fill               , ol         , a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }
  /** thick round-capped limb with an ink rim (effects, rope) */
  line(pts      , fill        , w        , ink = true) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    if (ink) { this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * this.ol * 0.9; g.stroke(); }
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  stroke(pts      , w        , fill = INK) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  arc(cx        , cy        , rx        , ry        , a0        , a1        , w        , fill = INK) {
    const pts       = [];
    for (let i = 0; i <= 24; i++) pts.push([cx + rx * Math.cos(rad(a0 + ((a1 - a0) * i) / 24)), cy + ry * Math.sin(rad(a0 + ((a1 - a0) * i) / 24))]);
    this.stroke(pts, w, fill);
  }
  dot(cx        , cy        , r        , fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath(); this.g.arc(x, y, r, 0, Math.PI * 2); this.g.fillStyle = fill; this.g.fill();
  }
  /** draw with a closed shape as clip */
  clip(pts      , fn            ) { const g = this.g; g.save(); this.path(pts, true); g.clip(); fn(); g.restore(); }
  /** flat fill + soft crescent on the side away from the light (light = canvas angle the light comes FROM).
   *  Radial ramp centred `shift` R toward the light: flat out to ~0.6 R on the far side, full shadow by ~0.8 R. */
  shadedFill(pts      , base        , shadow        , light        , R        , shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base); gr.addColorStop(r0 / r1, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** broad gradient across a shape along the light: lit edge = base, far edge = shadow (torsos, coats) */
  gradFill(pts      , base        , shadow        , light        , flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; const d = x * dx + y * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base); gr.addColorStop(flat, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** thick-thin ink ring: w(θ) = w0 (1 + k cos(θ − thick)), θ from the contour centroid (canvas angles) */
  inkRing(pts      , w0        , thick        , k = 0.45, col = INK) {
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const out       = [], inn       = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0]; // outward normal for clockwise-on-screen contours
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]); inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r      ) => { r.forEach(([x0, y0], i) => { const [x, y] = this.P(x0, y0); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
    g.beginPath(); trace(out); trace(inn.reverse());
    g.fillStyle = col; g.fill("evenodd");
  }
  /** flat strap with a thin ink rim (cross belts, sash, rifle, handles) */
  band(pts      , fill        , w        , rim        , cap                = "butt") {
    const g = this.g; g.lineCap = cap; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * rim; g.stroke();
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
    g.lineCap = "round";
  }
}

const ellPts = (cx        , cy        , rx        , ry        , a0 = 0, a1 = 360, rot = 0, n = 48)       => {
  const r = rad(rot), pts       = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};

const rrect = (x0        , y0        , x1        , y1        , r        , n = 8)       => {
  const pts       = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};

/** tapered stroke, thick end at a: brows, moustache halves */
const taper = (p     , a    , b    , wa        , wb        , col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  p.poly([[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]], col, 0);
  p.dot(a[0], a[1], wa / 2, col); p.dot(b[0], b[1], wb / 2, col);
};

// ---------------- contours ----------------
                                                                                                                                             

/** superellipse "bean": separate crown / jaw exponents, egg taper (neg = narrower chin), one-side bulge, soft noise.
 *  Points run right -> down -> left -> up (clockwise on screen). */
export const blobPts = (cx        , cy        , B      , n = 72)       => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2);
  const pts       = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};

/** measured head: H/W 0.94, slightly pointed crown (1.75), fuller jaw (2.3), chin taper -0.12, 8 % bulge to the facing side */
export const headBlob = (seed        , a = 118, facing = 0)       => ({
  a, b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
  nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5), nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
  egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
  asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
  rot: rad(8 * (rnd(seed, 7) - 0.5)), noise: 0.008, seed,
});

/** thickest outline direction: away from the light, pulled toward the ground (64 deg measured for upper-left light) */
export const thickAngle = (light        ) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);

// ---------------- faces ----------------
                                                                                                                                
                                                 
                                                                                                               
                                                                                                                            
/** eyes [back, front], brows [inner, outer] offsets in u (+ = down), mouth kind */
const FACE                                                                             = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  stern: { eye: ["lid", "lid"], brow: [3, -2], mouth: "frown" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["squeeze", "squeeze"], brow: [-4, -4], mouth: "laugh" },
  whistle: { eye: ["dash", "dash"], brow: [-2, -4], mouth: "o" },
  nervous: { eye: ["small", "small"], brow: [-3, 2], mouth: "wave" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  relief: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "smileWide" },
  relief_open: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "grin" },
  dazed: { eye: ["spiral", "spiral"], brow: [-3, 2], mouth: "wave" },
  pained: { eye: ["squeeze", "lid"], brow: [-3, 2], mouth: "teeth" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smirk" },
  smile_closed: { eye: ["happy", "happy"], brow: [0, -1], mouth: "smile" },
  lick: { eye: ["dot", "dot"], brow: [0, -1], mouth: "lick" },
};
const halfLid = (k      )       => (k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k);
const eyeKind = (k      , lid        )       =>
  lid >= 1 && k !== "happy" && k !== "squeeze" && k !== "spiral" ? "dash" : lid > 0 ? halfLid(k) : k;
const lidOf = (b                              ) => (b === true ? 1 : Number(b) || 0);

const eye = (p     , kind      , x        , ey        , u        , side        , look        , skin        ) => {
  const lx = x + look * 3 * u, lw = 3.8 * u;
  switch (kind) {
    case "dot": p.ell(lx, ey, 3.8 * u, 5.5 * u, INK, 0); break;
    case "small": p.ell(lx, ey, 3 * u, 4.4 * u, INK, 0); break;
    case "lid": p.ell(lx, ey - u, 7 * u, 6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey - u], [x + 9 * u, ey - u]], lw); break;
    case "slit": p.ell(lx, ey, 7 * u, 2.6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey], [x + 9 * u, ey]], lw); break;
    case "happy": p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw); break;
    case "dash": p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw); break;
    case "squeeze": p.stroke([[x + 6 * u * side, ey - 5 * u], [x - 6 * u * side, ey], [x + 6 * u * side, ey + 5 * u]], lw); break;
    case "shock": case "shockHalf":
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u); p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3 * u);
      if (kind === "shockHalf") { p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360); p.stroke([[x - 11 * u, ey], [x + 11 * u, ey]], 2.6 * u); }
      break;
    default: {
      const s       = [];
      for (let t = 1; t < 15; t++) s.push([x + Math.cos(t * 0.9) * t * 0.55 * u, ey + Math.sin(t * 0.9) * t * 0.55 * u]);
      p.stroke(s, 2.4 * u);
    }
  }
};

/** open "D" mouth with a white teeth band (+ tongue) */
const dmouth = (p     , mx        , y        , rx        , ry        , u        , tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
  p.clip([[mx - rx, y], [mx + rx, y], [mx + rx, y + 3 * u], [mx - rx, y + 3 * u]], () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
  if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};

const mouth = (p     , kind        , mx        , my        , u        , k = 1) => {
  const mw = 4 * u;
  switch (kind) {
    case "dash": p.stroke([[mx - 5.5 * u * k, my], [mx + 5.5 * u * k, my - 0.8 * u]], mw); break;
    case "frown": p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 200, 340, mw); break;
    case "smirk": p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw); break;
    case "smile": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); break;
    case "smileWide": p.arc(mx, my - 4 * u, 11 * u * k, 6 * u, 15, 165, mw); break;
    case "grin": dmouth(p, mx, my - u, 12 * u * k, 8 * u, u); break;
    case "laugh": dmouth(p, mx, my, 16 * u * k, 11 * u, u, true); break;
    case "o": p.ell(mx + 4 * u, my, 3.5 * u, 4 * u, MOUTH, 2.8 * u); break;
    case "O": p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u); break;
    case "wave": { const s       = []; for (let i = 0; i <= 12; i++) s.push([mx - 9 * u * k + i * 1.5 * u * k, my + 1.5 * u * Math.sin(i * 1.3)]); p.stroke(s, 3 * u); break; }
    case "teeth":
      p.poly([[mx - 12 * u * k, my - 4 * u], [mx + 12 * u * k, my - 4 * u], [mx + 11 * u * k, my + 4 * u], [mx - 11 * u * k, my + 4 * u]], WHITE, 3 * u);
      for (const j of [-1, 0, 1]) p.stroke([[mx + j * 6 * u * k, my - 4 * u], [mx + j * 6 * u * k, my + 4 * u]], 1.5 * u);
      break;
    case "lick": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); p.ell(mx + 6 * u * k, my + 3 * u, 3.6 * u, 4.6 * u, TONGUE, 2.4 * u); break;
  }
};

/** face v2 (front / 3-4). u = 1 % of the head path width W. Eyes 26u apart on the centre line, brows 20u up, mouth 20u
 *  down, everything slid toward the facing side. No blush, no catchlights. */
let faceFront = (p     , cx        , cy        , W        , expr      , facing        , look        , lid        , brim         ,
  skin        , moustache         , stout = false) => {
  const u = W / 100, F = FACE[expr], fx = cx + 7 * u * facing;
  const ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
  for (const side of [-1, 1]) {
    const x = fx + side * ex;
    const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    eye(p, kind, x, ey, u, side, look, skin);
    const [dI, dO] = F.brow, by = ey - (brim ? 17 : 20) * u;
    if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u);
  }
  const mx = cx + 8 * u * facing, my = cy + 20 * u;
  mouth(p, F.mouth, mx, my, u);
  if (moustache) for (const s of [-1, 1])
    taper(p, [mx + s * 1.5 * u, cy + 12.5 * u], [mx + s * (stout ? 19 : 15) * u, cy + (stout ? 10.5 : 15) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") p.ell(cx + 40 * u * (facing || 1), cy - 22 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

/** profile face (facing screen-right): one eye, brow, nose tick, mouth near the front edge; no skin bump nose, no ear */
let faceSide = (p     , hx        , hy        , W        , expr      , lid        , brim         , skin        , moustache         , stout = false) => {
  const u = W / 100, F = FACE[expr], ex = hx + 27 * u, ey = hy;
  const kind = eyeKind(F.eye[1], lid);
  eye(p, kind, ex, ey, u, 1, 0.6, skin);
  const by = ey - (brim ? 17 : 20) * u, [dI, dO] = F.brow;
  if (kind === "shock" || kind === "shockHalf") p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
  else taper(p, [ex + 8 * u, by + dI * u], [ex - 7 * u, by - u + dO * u], 5 * u, 2.5 * u);
  p.stroke([[hx + 44 * u, hy + 4 * u], [hx + 47.5 * u, hy + 9 * u], [hx + 43 * u, hy + 10 * u]], 3 * u);
  mouth(p, F.mouth, hx + 33 * u, hy + 21 * u, u, 0.62);
  if (moustache) taper(p, [hx + 41 * u, hy + 13.5 * u], [hx + 25 * u, hy + (stout ? 11.5 : 16) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") p.ell(hx - 30 * u, hy - 24 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

// ---------------- hats ----------------
const BONNET = "#e9cf8f", BONNET_BRIM = "#d6b46a";
/** parts of a hat that sit behind the head (bonnet) */
let hatBehind = (p     , o        , H      , cx        , hc        , light        , thick        , ow        , side         ) => {
  if (o.hat !== "bonnet") return;
  const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc - 0.07 * 2 * H.b, { ...H, a: H.a * 1.17, b: H.b * 1.13, asym: 0, egg: 0.04, seed: H.seed + 3 });
  p.shadedFill(bb, BONNET, mul(BONNET, SH_CLOTH), light, H.a * 1.17);
  p.inkRing(bb, ow * 0.85, thick);
};

let hatOn = (p     , o        , hp      , H      , cx        , hc        , light        , seed        , facing        , side         ) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5)); // tilt with the head, +-2 deg extra
  const R = (pts      ) => rotPts(pts, a, cx, hc);
  const sag = (yb        , wb        )       => {
    const base       = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; base.push([cx + wb * (2 * t - 1), yb + 3 * u * (1 - (2 * t - 1) ** 2)]); }
    return base;
  };
  if (o.hat === "shako" || o.hat === "shako_tall") {
    const tall = o.hat === "shako_tall", yb = crown + 0.25 * HH, ht = (tall ? 0.66 : 0.56) * HH, wb = 46 * u, wt = 52 * u;
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, "#3a3d47", "#24262d", light, wt, 0.4);
    if (tall) p.clip(body, () => p.band(R([[cx - wt - 5 * u, yb - ht + 0.07 * HH], [cx + wt + 5 * u, yb - ht + 0.07 * HH]]), "#e8c45a", 0.06 * HH, 1.5 * u));
    p.poly(body, null, ow);
    const deg = (a * 180) / Math.PI;
    if (side) {
      p.poly(R([[cx + 36 * u, yb - 1 * u], [cx + 60 * u, yb + 8 * u], [cx + 34 * u, yb + 6 * u]]), "#16171b", 2.5 * u);
      const [tx, ty] = R([[cx + 24 * u, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
    } else {
      const [px, py] = R([[cx + 3 * u * facing, yb + 3 * u]])[0];
      p.ell(px, py, 34 * u, 0.045 * HH, "#16171b", 2.5 * u, 0, 180, deg); // peak
      const [bx, by] = R([[cx, yb - 0.45 * ht]])[0];
      p.ell(bx, by, 7 * u, 6 * u, tall ? "#e8c45a" : "#c9ccd2", 2 * u, 0, 360, deg); // badge plate
      p.arc(bx, by, 3.5 * u, 2.8 * u, 200, 500, 1.6 * u);
      const [tx, ty] = R([[cx, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u); // green tuft
    }
  } else if (o.hat === "cap" || o.hat === "hair") {
    const cut = crown + (o.hat === "cap" ? 0.3 : 0.42) * HH;
    const keep = (x        , y        ) => y < cut || (side && o.hat === "hair" && x < cx - 6 * u && y < hc + 0.42 * H.b);
    // start the arc at the first kept point after a dropped one, so the kept run is contiguous and the cut closes it
    const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y))
      .map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03]      );
    if (arc.length < 3) return;
    if (o.hat === "hair") { // scalloped lower edge
      const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
      for (let i = 1; i < 6; i++) arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 4 * u : 0)]);
    }
    const col = o.hat === "cap" ? o.cap  : o.hair ;
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
    p.poly(arc, null, ow);
    if (o.hat === "hair") {
      const s = side ? -1 : facing || 1;
      p.stroke([[cx + s * 10 * u, cut - 30 * u], [cx + s * 2 * u, cut - 12 * u]], 1.2 * u);
    }
    if (o.hat === "cap") {
      const deg = (a * 180) / Math.PI;
      if (side) p.poly(R([[cx + 40 * u, cut - 2 * u], [cx + 74 * u, cut + 4 * u], [cx + 40 * u, cut + 6 * u]]), shade(col, 0.8), ow);
      else {
        const s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), [px, py] = R([[cx + s * 4 * u, cut + 1.5 * u]])[0];
        p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow, 0, 180, deg);
      }
    }
  } else if (o.hat === "tophat") {
    const yb = crown + 0.22 * HH, ht = 0.8 * HH, wb = 0.31 * W, wt = 0.33 * W, col = "#2e2a36";
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt - 4 * u, yb - 0.13 * HH], [cx + wt + 4 * u, yb - 0.13 * HH]]), shade(o.jacket, 0.9), 0.14 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.45 * W, 0.05 * HH, "#1d1b22", ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "bonnet") {
    const [bx, by] = R([[cx + (side ? 6 * u : 0), crown + 0.16 * HH]])[0];
    p.arc(bx, by, 0.5 * W, 0.2 * HH, 200, 340, 7 * u, BONNET_BRIM);
    p.arc(bx, by, 0.5 * W + 3.5 * u, 0.2 * HH + 3.5 * u, 200, 340, 1.2 * u);
    const cy = hc + H.b * 0.98;
    p.stroke([[cx - 14 * u, cy - 4 * u], [cx, cy + 2 * u], [cx + 14 * u, cy - 4 * u]], 2 * u, BONNET_BRIM);
  }
};

// ---------------- bodies ----------------
                                
/** held prop; for the hammer the number is the strike 0 (raised) .. 1 (struck) */
                                                                    

const BUILD                                                                        = {
  adult: { a: 118, torso: 1.1, legs: 1.4, tw: 0.8 },
  stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 },
  kid: { a: 112, torso: 0.85, legs: 1.0, tw: 0.72 },
};

                         
                                                                                                                                            
                                                               
                                                                                      
                                                     
  

const footStroke = (p     , a    , b    , w        , col        ) => {
  if (col !== INK) p.stroke([a, b], w + 3, INK);
  p.stroke([a, b], w, col);
};

export const bodyFront = (p     , o        , opts           ) => {
  const { phase = 0, expr = "neutral", mode = "march", look = 0, blink = false, lift = 60, prop = null, tilt = 0, headTilt = 0, wave,
    light = DEF_LIGHT, facing = 0, seed = 1 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
  // body bob 5 % (march) / 3 % (stroll) of the height, lowest at contact (phase 0 and 0.5)
  const bob = mode === "march" ? 0.025 * tall * Math.cos(2 * two * phase) : mode === "stroll" ? 0.015 * tall * Math.cos(2 * two * phase) : 0;
  const torsoBot = mode === "sit" ? sole - 0.2 * HH : sole - Bd.legs * HH + bob;
  const chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u;
  const legCol = mix(o.pants, INK, 0.55), armCol = mix(o.jacket, INK, 0.5), footCol = o.boots;
  const legW = 5.8 * u, footW = 7.5 * u;
  const KIT = o.kit, skinLimb = mix(skin, INK, 0.16), thighs = [];
  const leg = (pts) => {
    thighs.push(pts);
    if (!KIT) { p.stroke(pts, legW, legCol); return; }
    p.stroke(pts, legW, skinLimb);
    const k = Math.floor(pts.length * 0.5);
    p.stroke(pts.slice(k), legW * 1.12, mix(KIT.socks, INK, 0.1));
    if (KIT.sockBand) p.stroke(pts.slice(k, k + 2), legW * 1.14, KIT.sockBand);
  };
  // ---- legs + feet (not rotated) ----
  p.rot = null;
  if (mode === "sit") {
    for (const side of [-1, 1]) {
      const h     = [300 + side * 15 * u, hipY], k     = [300 + side * 36 * u, hipY + 0.2 * HH], f     = [300 + side * 44 * u, sole - 8 * u];
      leg(curve(h, k, f));
      footStroke(p, [f[0] - side * 2 * u, f[1]], [f[0] + side * 12 * u, f[1] - 5 * u], footW, footCol);
    }
  } else if (mode === "fall") {
    const legs                 = [
      [[300 - 15 * u, hipY], [300 - 46 * u, hipY + 0.5 * HH], [300 - 70 * u, hipY + 0.72 * HH]],
      [[300 + 15 * u, hipY], [300 + 50 * u, hipY + 0.45 * HH], [300 + 76 * u, hipY + 0.22 * HH]],
    ];
    legs.forEach(([h, k, f], i) => {
      leg(curve(h, k, f));
      footStroke(p, f, [f[0] + (i ? 14 : -14) * u, f[1] + (i ? -6 : 4) * u], footW, footCol);
    });
  } else if (o.dress) {
    for (const side of [-1, 1]) {
      const fx = 300 + side * 12 * u, fy = sole - 4 * u;
      p.stroke([[fx, sole - 0.4 * HH], [fx + side * u, fy]], legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 12 * u, fy + u], footW, footCol);
    }
  } else {
    const L = mode === "march" ? lift * 1.25 : mode === "stroll" ? lift * 0.55 : 0;
    for (const [side, ph] of [[-1, 0], [1, 0.5]]         ) {
      const up = Math.max(0, Math.sin(two * (phase + ph))) * L;
      const hx = 300 + side * 15 * u, fx = 300 + side * 22 * u, fy = sole - 4 * u - up;
      const k     = [(hx + fx) / 2 + side * (1.5 * u + up * 0.16), (hipY + fy) / 2 - up * 0.08];
      leg(curve([hx, hipY], k, [fx, fy]));
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u], footW, footCol);
    }
  }
  // football shorts: a band down each thigh + the waist piece (the shirt hangs over its top)
  if (KIT && thighs.length && !o.dress) {
    const sc = KIT.shorts, ri = 1.5 * u, Ta = ((Bd.tw / 2) * W) / 1.06, y0 = torsoBot - 0.2 * HH, y1 = hipY + 0.1 * HH;
    for (const c of thighs) p.band(c.slice(0, Math.max(3, Math.round(c.length * (mode === "sit" ? 0.6 : 0.4)))), sc, 13.5 * u, ri, "round");
    p.poly([[300 - 0.9 * Ta, y0], [300 + 0.9 * Ta, y0], [300 + 0.98 * Ta, y1], [300 - 0.98 * Ta, y1]], sc, ri);
    p.poly([[300 - 0.9 * Ta + ri, y0 + ri], [300 + 0.9 * Ta - ri, y0 + ri], [300 + 0.95 * Ta, y1 + 4 * u], [300 - 0.95 * Ta, y1 + 4 * u]], sc, 0);
  }
  // ---- upper body: rotates about the hips (tilt + a small weight-shift sway on every step) ----
  const sway = mode === "march" ? 1.6 * Math.sin(two * phase) : mode === "stroll" ? 1.0 * Math.sin(two * phase) : 0;
  const A = tilt + sway;
  p.rot = A ? [rad(A), 300, hipY] : null;
  const dress = !!o.dress && mode !== "sit" && mode !== "fall";
  const T       = { a: ((Bd.tw / 2) * W) / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: o.build === "stout" ? 0.17 : 0.12,
    asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (side        )     => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const hang = (side        , fwd        )               => {
    const S = sh(side), ex = tcx + side * (1.12 * T.a + 4 * u);
    const hx = ex + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd);
    return [S, [ex, S[1] + 0.48 * HH], [hx, chin + 1.04 * HH - Math.abs(fwd) * 9 * u]];
  };
  const sw = mode === "march" || mode === "stroll" ? Math.sin(two * phase) : 0;
  // rifle at the order: butt by the right hip, held by the hanging right hand, muzzle past the crown
  const R0     = [300 + 47 * u, torsoBot + 0.12 * HH], R1     = [300 + 64 * u, crown - 0.32 * HH];
  const rifle = !!o.rifle && (mode === "march" || mode === "stand" || mode === "stroll");
                                                   
  const arms        = [];
  const P2 = opts.arms;
  if (P2 && mode !== "fall") for (const side of [-1, 1]) {
    const S = sh(side), wig = Math.sin((opts.armK ?? 0) + side * 1.3) * 5 * u;
    let E, Hd, front = false, late = false;
    if (P2 === "cheer" || P2 === "trophy") {
      E = [tcx + side * (1.1 * T.a + 8 * u), S[1] - 0.3 * HH];
      Hd = P2 === "trophy" ? [300 + side * 21 * u, crown - 0.06 * HH] : [tcx + side * (1.22 * T.a + 12 * u) + wig, S[1] - 0.72 * HH + Math.abs(wig) * 0.6];
    } else if (P2 === "shrug") {
      E = [tcx + side * (1.18 * T.a + 8 * u), S[1] + 0.34 * HH]; Hd = [tcx + side * (1.55 * T.a + 21 * u), S[1] + 0.02 * HH];
    } else if (P2 === "cross") {
      E = [tcx + side * 1.02 * T.a, S[1] + 0.42 * HH]; Hd = [tcx - side * 0.42 * T.a, S[1] + 0.33 * HH + (side > 0 ? 4 * u : 0)]; front = true;
    } else if (P2 === "hips") {
      E = [tcx + side * (1.32 * T.a + 12 * u), S[1] + 0.3 * HH]; Hd = [tcx + side * 0.95 * T.a, torsoBot - 0.14 * HH];
    } else if ((P2 === "point" && side > 0) || (P2 === "pointL" && side < 0)) {
      const ang = opts.pointAng ?? rad(20), L = 0.98 * HH, dx = Math.cos(ang) * side, dy = Math.sin(ang);
      E = [S[0] + dx * L * 0.5, S[1] + dy * L * 0.5]; Hd = [S[0] + dx * L, S[1] + dy * L];
    } else if (P2 === "whistle" && side > 0) {
      E = [tcx + 1.05 * T.a + 6 * u, S[1] + 0.28 * HH]; Hd = [300 + 20 * u + 7 * u * facing, hc + 25 * u]; late = true;
    } else if (P2 === "raiseL" && side < 0) {
      E = [tcx - (1.1 * T.a + 10 * u), S[1] - 0.24 * HH]; Hd = [tcx - (1.2 * T.a + 14 * u) + wig * 0.4, S[1] - 0.64 * HH];
    } else if (P2 === "whisperL" && side < 0) {
      E = [tcx - (1.05 * T.a + 8 * u), S[1] + 0.3 * HH]; Hd = [300 - 31 * u + 7 * u * facing, hc + 23 * u]; late = true;
    } else if (P2 === "wave2" && side > 0) {
      E = [tcx + 1.1 * T.a + 10 * u + 3 * u * (wave ?? 0), S[1] - 0.22 * HH]; Hd = [tcx + 1.18 * T.a + 16 * u + 12 * u * (wave ?? 0), S[1] - 0.6 * HH];
    } else { const hg = hang(side, 0); E = hg[1]; Hd = hg[2]; }
    if (mode === "sit" && (P2 === "shrug" || P2 === "cross" || P2 === "cheer")) { /* keep */ }
    arms.push({ pts: [S, E, Hd], front, late, side });
  }
  else if (mode === "sit") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.1 * T.a + 6 * u), sh(side)[1] + 0.4 * HH], [tcx + side * (1.2 * T.a + 10 * u), torsoBot + 0.04 * HH]], front: false });
  else if (mode === "fall") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.15 * T.a + 12 * u), sh(side)[1] - 0.25 * HH], [tcx + side * (1.3 * T.a + 24 * u), sh(side)[1] - 0.68 * HH]], front: false });
  else {
    arms.push({ pts: prop === "shako" ? hang(-1, 0) : hang(-1, -sw), front: false });
    if (rifle) {
      const G = lerp2(R0, R1, 0.1);
      arms.push({ pts: [sh(1), [tcx + 1.12 * T.a + 5 * u, sh(1)[1] + 0.45 * HH], G], front: false });
    } else if (wave !== undefined) {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 10 * u + 3 * u * wave, S[1] - 0.22 * HH], [tcx + 1.18 * T.a + 16 * u + 12 * u * wave, S[1] - 0.6 * HH]], front: false });
    } else if (prop === "icecream") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.05 * T.a + 4 * u, S[1] + 0.45 * HH], [tcx + 0.5 * T.a, S[1] + 0.4 * HH]], front: true });
    } else if (Array.isArray(prop)) {
      const S = sh(1), k = clamp(prop[1], 0, 1);
      const E = lerp2([tcx + 1.1 * T.a + 10 * u, S[1] - 0.15 * HH], [tcx + 1.2 * T.a + 10 * u, S[1] + 0.3 * HH], k);
      const Hd = lerp2([tcx + 1.15 * T.a + 14 * u, S[1] - 0.55 * HH], [tcx + 1.45 * T.a + 22 * u, S[1] + 0.35 * HH], k);
      arms.push({ pts: [S, E, Hd], front: true });
    } else arms.push({ pts: hang(1, sw), front: false });
  }
  const drawArm = (a     ) => {
    const c = curve(a.pts[0], a.pts[1], a.pts[2]);
    if (!KIT) { p.stroke(c, 5.2 * u, armCol); p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u); return; }
    p.stroke(c, 5.2 * u, skinLimb);
    const sl = c.slice(0, Math.max(2, Math.round(c.length * (KIT.longSleeve ? 0.9 : 0.36))));
    p.band(sl, KIT.shirt, 9.5 * u, 1.4 * u, "round");
    if (KIT.captain && a === arms[0]) { const q = Math.round(c.length * 0.36); p.band(c.slice(q - 1, q + 1), "#f4cf3a", 10 * u, 1.3 * u); }
    p.dot(a.pts[2][0], a.pts[2][1], KIT.gloves ? 8 * u : 5.5 * u, KIT.gloves ?? INK);
  };
  // behind the body: rifle, sword, arms
  if (rifle) {
    p.band([R0, R1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(R0, R1, 0.6), R1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (o.sword && mode !== "sit") {
    const s0     = [tcx - 0.75 * T.a, torsoBot - 0.2 * HH];
    p.band([s0, [s0[0] - Math.sin(rad(25)) * 0.8 * HH, s0[1] + Math.cos(rad(25)) * 0.8 * HH]], "#c9ccd2", 3 * u, 1.2 * u, "round");
  }
  for (const a of arms) if (!a.front && !a.late) drawArm(a);
  // torso / dress: shaded fill -> clothing clipped to it -> thick-thin ink ring
  if (dress) {
    const D       = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0.03 * facing, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(300, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, o.dress , mul(o.dress , SH_CLOTH), light);
    p.inkRing(dp, ow, thick);
    const Sw       = { a: 0.37 * W, b: 0.3 * HH, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: seed + 8 };
    const sp = blobPts(300, chin + 0.12 * HH, Sw);
    p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.inkRing(sp, ow * 0.9, thick);
  } else {
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.clip(tp, () => {
      if (KIT) { kitTorso(p, KIT, tcx + 3 * u * facing, chin, torsoBot, T.a, HH, u); return; }
      if (o.belt) {
        for (const s of [-1, 1]) p.band([[tcx - s * 0.75 * T.a, chin - 0.05 * HH], [tcx + s * 0.8 * T.a, torsoBot - 0.1 * HH]], o.belt , 5.5 * u, 1.8 * u);
        const xc = tcx + 0.025 * T.a, yc = chin - 0.05 * HH + (torsoBot - 0.1 * HH - (chin - 0.05 * HH)) * (0.75 / 1.55);
        p.poly([[xc - 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc + 3.5 * u], [xc - 3.5 * u, yc + 3.5 * u]], "#d9dde0", 1.5 * u);
      }
      if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
      for (let i = 0; i < 4; i++) {
        const y = chin + 0.12 * HH + i * 0.2 * HH;
        if (o.sash && Math.abs(y - (torsoBot - 0.32 * HH)) < 0.08 * HH) continue;
        p.dot(tcx + 2 * u * facing, y, 2.2 * u + 0.8 * u, INK); p.dot(tcx + 2 * u * facing, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
      }
    });
    if (o.sash) { const s = facing || 1; p.poly([[tcx + s * 0.55 * T.a, torsoBot - 0.3 * HH], [tcx + s * 0.75 * T.a, torsoBot + 0.05 * HH], [tcx + s * 0.45 * T.a, torsoBot + 0.02 * HH]], o.sash, 1.6 * u); }
    p.inkRing(tp, ow, thick);
  }
  // in front of the body: hands holding props
  for (const a of arms) if (a.front && !a.late) {
    drawArm(a);
    const [hx, hy] = a.pts[2];
    if (prop === "icecream") {
      p.poly([[hx - 8 * u, hy - 12 * u], [hx + 8 * u, hy - 12 * u], [hx, hy + 7 * u]], "#e0a35a", 1.8 * u);
      p.ell(hx, hy - 19 * u, 11 * u, 10 * u, "#f7c6d9", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (Array.isArray(prop)) {
      const ang = rad(-70 + 105 * clamp(prop[1], 0, 1));
      const Rh = (pts      ) => rotPts(pts, ang, hx, hy);
      p.band(Rh([[hx, hy + 12 * u], [hx, hy - 44 * u]]), "#8a5a34", 5 * u, 1.5 * u, "round");
      p.poly(Rh([[hx - 12 * u, hy - 58 * u], [hx + 20 * u, hy - 58 * u], [hx + 20 * u, hy - 42 * u], [hx - 12 * u, hy - 42 * u]]), "#7d848c", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    }
  }
  if (prop === "shako") { // carried by the left hand
    const [hx, hy] = arms[0].pts[2];
    p.poly([[hx - 14 * u, hy + 3 * u], [hx + 14 * u, hy + 3 * u], [hx + 16 * u, hy + 30 * u], [hx - 16 * u, hy + 30 * u]], "#3a3d47", 2.2 * u);
    p.ell(hx, hy + 31 * u, 3.5 * u, 3.5 * u, "#2b7a4b", 1.5 * u);
    p.dot(hx, hy, 5.5 * u);
  }
  // ---- head: rotates with the body, plus its own tilt about the chin ----
  const Ah = A + headTilt, [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;
  hatBehind(p, o, H, 300, hc, light, thick, ow, false);
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, 300, hc, light, seed, facing, false);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
  faceFront(p, 300, hc, W, expr, facing, look, lid, brim, skin, o.moustache, o.build === "stout");
  p.rot = A ? [rad(A), 300, hipY] : null;
  for (const a of arms) if (a.late) {
    drawArm(a);
    const [hx, hy] = a.pts[2];
    if (P2 === "whistle") { p.poly([[hx - 2 * u, hy - 5 * u], [hx + 13 * u, hy - 6 * u], [hx + 14 * u, hy + 3 * u], [hx - 2 * u, hy + 4 * u]], "#e9c64a", 1.6 * u); p.dot(hx, hy, 5.5 * u); }
  }
  if (P2 === "trophy") trophyArt(p, 300, crown - 0.5 * HH, 0.78 * HH);
  p.rot = null;
};

                        
                                                                                                                                    
                                                                                                                         
                                                 
                                                                                                     
                          
  

/** two-bone leg, knee bending forward (+x) */
const ik = (hip    , ank    , l1        , l2        )     => {
  const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.atan2(dy, dx) - A;
  return [hip[0] + l1 * Math.cos(k), hip[1] + l1 * Math.sin(k)];
};

/** hip height of the seated kid in `swing` mode (design units); swingKid seats the torso bottom on the plank */
const SWING_HIP = 733;

/** side view facing screen-right; march footfalls land at phase 0 (near foot) and 0.5 (far foot), like the front view.
 *  The stance foot is planted: it slides back at exactly the walking speed while the hip rises and falls over it. */
export const bodySide = (p     , o        , opts          ) => {
  const { phase = 0, expr = "neutral", mode = "march", blink = false, stomp = 1, pose = 0, stride = 1, light = DEF_LIGHT, seed = 1 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H       = { ...headBlob(seed, Bd.a, 1), asym: 0.12, rot: rad(3 + 3 * (rnd(seed, 7) - 0.5)) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
  const thick = thickAngle(light), ow = 5 * u;
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1 = legLen / 2, l2 = legLen / 2;
  const nearCol = mix(o.pants, INK, 0.55), farCol = mix(o.pants, INK, 0.75), footCol = o.boots;
                                                        
  const legs         = [];
  let hipY = ankY - legLen * 0.995, lean = 0, nearFwd = 0;
  if (mode === "march") {
    const S = 370 * stride, liftH = Math.max(22, 40 + 70 * (stomp - 1));
    const st = (ph        ) => {
      const c = (((phase + ph) % 1) + 1) % 1;
      if (c < 0.5) { const s = c / 0.5; return { x: S / 2 - S * s, h: 0, stance: true, s }; }
      const s = (c - 0.5) / 0.5; // swing: cycloid in world space, so the foot leaves and lands at zero ground speed
      return { x: -S / 2 + S * s - (S / Math.PI) * Math.sin(2 * Math.PI * s), h: liftH * Math.sin(Math.PI * s), stance: false, s };
    };
    const nL = st(0), fL = st(0.5), stance = nL.stance ? nL : fL;
    const Leff = legLen * (1 - 0.035 * Math.sin(Math.PI * stance.s));
    hipY = ankY - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x));
    for (const [L, near] of [[fL, false], [nL, true]]         )
      legs.push({ ank: [300 + L.x, ankY - L.h], pitch: L.stance ? 0 : rad(35 * Math.sin(Math.PI * L.s) * (1 - 1.6 * L.s)), near });
    lean = 4 + 3 * Math.cos(2 * two * phase); // 7 deg at contact, 1 deg at passing
    nearFwd = nL.x / (S / 2);
  } else if (mode === "push") {
    hipY = ankY - 0.87 * legLen;
    legs.push({ ank: [300 - 0.5 * legLen, ankY], pitch: rad(-8), near: false }, { ank: [300 + 0.32 * legLen, ankY], pitch: 0, near: true });
    lean = 14 * pose;
  } else if (mode === "swing") {
    hipY = SWING_HIP;
    const a = rad(60 * pose);
    for (const [dx, near] of [[-6, false], [0, true]]         ) {
      const knee     = [300 + l1 * 0.98 + dx * u, hipY + 6 * u];
      legs.push({ ank: [knee[0] + l2 * Math.sin(a), knee[1] + l2 * Math.cos(a)], pitch: -a * 0.5, near });
    }
  } else if (mode === "kick") {
    // pose 0 = wind-up (leg back, knee bent), ~0.42 = contact, 1 = follow-through (leg high in front)
    hipY = ankY - 0.985 * legLen;
    const th = rad(-62 + 152 * pose), r = legLen * (pose < 0.33 ? 0.84 : 0.97);
    legs.push({ ank: [300 - 6 * u, ankY], pitch: 0, near: false }, { ank: [300 + Math.sin(th) * r, hipY + Math.cos(th) * r], pitch: rad(50) - th * 0.6, near: true });
    lean = 9 - 20 * pose;
  } else {
    legs.push({ ank: [300 - 4 * u, ankY], pitch: 0, near: false }, { ank: [300 + 4 * u, ankY], pitch: 0, near: true });
  }
  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hip     = [300, hipY];
  p.rot = null;
  for (const L of legs) {
    const knee = mode === "swing" ? ([300 + l1 * 0.98 + (L.near ? 0 : -6 * u), hipY + 6 * u]      ) : ik(hip, L.ank, l1, l2);
    const hp0     = [300 + (L.near ? 0 : -5 * u), hipY];
    if (o.kit) {
      const K = o.kit, sk = mix(skin, INK, L.near ? 0.16 : 0.4);
      p.stroke([hp0, knee, L.ank], 5.8 * u, sk);
      p.stroke([lerp2(knee, L.ank, 0.2), L.ank], 6.4 * u, mix(K.socks, INK, L.near ? 0.1 : 0.38));
      p.band([hp0, lerp2(hp0, knee, 0.52)], L.near ? K.shorts : shade(K.shorts, 0.78), 13.5 * u, 1.5 * u, "round");
    } else p.stroke([hp0, knee, L.ank], 5.8 * u, L.near ? nearCol : farCol);
    const c = Math.cos(L.pitch), s = Math.sin(L.pitch);
    footStroke(p, [L.ank[0] - 3 * u * c, L.ank[1] - 3 * u * s], [L.ank[0] + 13 * u * c, L.ank[1] + 13 * u * s + 0.5 * u],
      7.5 * u, L.near ? footCol : footCol === INK ? INK : shade(footCol, 0.82));
  }
  if (o.kit) p.ell(300, hipY - 0.03 * HH, 0.3 * W, 0.13 * HH, o.kit.shorts, 1.5 * u);
  // ---- upper body leans about the hip ----
  p.rot = lean ? [rad(lean), 300, hipY] : null;
  const T       = { a: (o.build === "stout" ? 0.36 : 0.31) * W, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0.06,
    rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 2 * u, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const armCol = mix(o.jacket, INK, 0.5), farArm = mix(o.jacket, INK, 0.68);
  const S     = [tcx + 0.05 * T.a, chin + 0.14 * HH], aLen = 0.95 * HH;
  const swingArm = (ang        )               => {
    const e     = [S[0] + Math.sin(ang) * aLen * 0.5, S[1] + Math.cos(ang) * aLen * 0.5], a2 = ang + rad(16) * Math.sign(ang || 1);
    return [S, e, [e[0] + Math.sin(a2) * aLen * 0.5, e[1] + Math.cos(a2) * aLen * 0.5]];
  };
  const rifle = !!o.rifle && (mode === "march" || mode === "stand");
  const B0     = [tcx + 0.72 * T.a, chin + 0.58 * HH], B1     = [tcx - 0.95 * T.a - 22 * u, crown - 0.4 * HH];
  let near              , far                     ;
  if (mode === "swing") { near = [S, [S[0] + 12 * u, S[1] - 0.16 * HH], [300 + 6 * u, chin - 0.3 * HH]]; far = [S, [S[0] + 8 * u, S[1] - 0.18 * HH], [300 + 2 * u, chin - 0.36 * HH]]; }
  else if (mode === "push") {
    const reach = 0.55 * HH + 0.45 * HH * pose;
    let hN     = [S[0] + reach, S[1] + 0.06 * HH];
    if (opts.hand) {
      // target is in final canvas units; the arm is drawn inside the lean rotation, so undo it
      const th = -rad(lean), dx = opts.hand[0] - 300, dy = opts.hand[1] - hipY;
      const tg     = [300 + dx * Math.cos(th) - dy * Math.sin(th), hipY + dx * Math.sin(th) + dy * Math.cos(th)];
      hN = [hN[0] + (tg[0] - hN[0]) * pose, hN[1] + (tg[1] - hN[1]) * pose];
    }
    near = [S, [(S[0] + hN[0]) / 2, (S[1] + hN[1]) / 2 + 0.06 * HH], hN];
    far = [S, [(S[0] + hN[0]) / 2 - 4 * u, (S[1] + hN[1]) / 2 - 0.02 * HH], [hN[0] - 6 * u, hN[1] - 0.08 * HH]];
  } else if (rifle) { near = [S, [S[0] - 4 * u, S[1] + 0.42 * HH], B0]; far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0); }
  else if (mode === "kick") { near = swingArm(rad(45 - 110 * pose)); far = swingArm(rad(-40 + 125 * pose)); }
  else { near = swingArm(rad(-30) * nearFwd); far = mode === "march" ? swingArm(rad(30) * nearFwd) : null; }
  const armS = (a, isNear) => {
    const c = curve(a[0], a[1], a[2]);
    if (!o.kit) { p.stroke(c, 5.2 * u, isNear ? armCol : farArm); p.dot(a[2][0], a[2][1], 5.5 * u); return; }
    p.stroke(c, 5.2 * u, mix(skin, INK, isNear ? 0.16 : 0.4));
    p.band(c.slice(0, Math.max(2, Math.round(c.length * (o.kit.longSleeve ? 0.9 : 0.36)))), isNear ? o.kit.shirt : shade(o.kit.shirt, 0.78), 9.5 * u, 1.4 * u, "round");
    p.dot(a[2][0], a[2][1], o.kit.gloves ? 8 * u : 5.5 * u, o.kit.gloves ?? INK);
  };
  if (far) armS(far, false);
  p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.belt) p.band([[tcx - 0.65 * T.a, chin - 0.05 * HH], [tcx + 0.75 * T.a, torsoBot - 0.1 * HH]], o.belt , 5.5 * u, 1.8 * u);
    if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
    if (o.kit) { kitTorso(p, { ...o.kit, num: null }, tcx, chin, torsoBot, T.a, HH, u); return; }
    if (!o.dress) for (let i = 0; i < 3; i++) { const y = chin + 0.16 * HH + i * 0.24 * HH; p.dot(tcx + 0.8 * T.a, y, 3 * u, INK); p.dot(tcx + 0.8 * T.a, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7)); }
  });
  p.inkRing(tp, ow, thick);
  if (rifle) {
    p.band([B0, B1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(B0, B1, 0.6), B1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  armS(near, true);
  // ---- head ----
  const hx = 300 + 4 * u;
  hatBehind(p, o, H, hx, hc, light, thick, ow, true);
  const hp = blobPts(hx, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, hx, hc, light, seed, 1, true);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
  faceSide(p, hx, hc, W, expr, lid, brim, skin, o.moustache, o.build === "stout");
  p.rot = null;
};

/** rope + seat + seated kid on a 700 x 2300 canvas; the pivot is design (350, 20); kid drawn at 0.92 scale */
export const swingKid = (p     , o        , kick        , expr      , light = DEF_LIGHT, blink         = 0) => {
  const rope = 1830, k = 1.1, HH = 2 * headBlob(5, BUILD[o.build ?? "adult"].a, 1).b;
  // two ropes from the pivot to the ends of a wide plank, the kid framed between them: a single rope behind the kid
  // ended at the cap and read as a hanging. Far rope behind the kid, near rope drawn over (clear of the face).
  const seat = rope + 18, x0 = 150, x1 = 550;
  p.line([[350, 20], [x0 + 16, seat + 4]], "#a07a4c", 10);
  p.poly(rrect(x0, seat, x1, seat + 36, 10), "#b5653f", 9);
  const g = p.g;
  g.save();
  g.translate(350 - 300 * k, rope + 18 - (SWING_HIP + 0.12 * HH) * k);
  g.scale(k, k);
  bodySide(new Pen(g), o, { expr, mode: "swing", pose: kick, light, seed: 5, blink });
  g.restore();
  p.line([[350, 20], [x1 - 16, seat + 4]], "#a07a4c", 10);
};

// ---------------- effects ----------------
export const fxNote = (p     , kind        , col = "#1f2a44") => {
  p.ell(70, 200, 46, 34, col, 8, 0, 360, -20);
  p.stroke([[110, 190], [110, 40]], 14);
  if (kind === 0) p.poly([[110, 40], [170, 70], [170, 110], [110, 82]], col, 8);
  else {
    p.ell(150, 170, 40, 30, col, 8, 0, 360, -20);
    p.stroke([[186, 160], [186, 20]], 14);
    p.poly([[110, 40], [186, 20], [186, 50], [110, 70]], col, 8);
  }
};

/** spark / impact star on a 500 x 500 canvas; t in 0..1 */
export const fxBurst = (p     , t        , col = "#fff3b0", rays = 10, r0 = 40, r1 = 230) => {
  const c = 250, e = 1 - (1 - t) ** 3;
  for (let i = 0; i < rays; i++) {
    const a = rad((i * 360) / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
    p.poly([[c + r0 * 0.5 * Math.cos(a + 0.18), c + r0 * 0.5 * Math.sin(a + 0.18)], [c + ra * Math.cos(a), c + ra * Math.sin(a)],
      [c + r0 * 0.5 * Math.cos(a - 0.18), c + r0 * 0.5 * Math.sin(a - 0.18)]], col, Math.max(3, 8 * (1 - t)));
  }
  if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};

/** water splash crown on an 800 x 800 canvas; t in 0..1 */
export const fxSplash = (p     , t        ) => {
  const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
  const blue = "#bfe8ff", deep = "#6cc0f0";
  if (rise > 0.02) {
    const pts       = [];
    for (let i = 0; i < 19; i++) {
      const h = (i % 2 ? 260 : 130) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
      pts.push([c - 330 + (660 * i) / 18, size - 120 - h]);
    }
    p.poly([...pts, [c + 330, size - 90], [c - 330, size - 90]], blue, 10);
    p.ell(c, size - 100, 360, 46, deep, 10);
  }
  for (let i = 0; i < 8; i++) {
    const a = rad(200 + i * 18), d = 120 + 380 * t, y = size - 160 + d * Math.sin(a) + 520 * t * t, r = 26 * (1 - t) + 6;
    if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, blue, 7);
  }
};

/** dust puff on a 300 x 300 canvas; t in 0..1 */
export const fxPuff = (p     , t        ) => {
  for (let i = 0; i < 5; i++) {
    const a = rad(160 + i * 55), d = 40 + 70 * t, r = (34 + 20 * (i % 2)) * (1 - 0.6 * t);
    p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(238,225,205,${(1 - t).toFixed(3)})`, 0);
  }
};

/** circling stars on a 420 x 210 canvas */
export const fxStars = (p     , t        ) => {
  for (let i = 0; i < 4; i++) {
    const a = t * Math.PI * 2 + (i * Math.PI) / 2, x = 210 + 150 * Math.cos(a), y = 110 + 40 * Math.sin(a), pts       = [];
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90); pts.push([x + r * Math.cos(b), y + r * Math.sin(b)]); }
    p.poly(pts, "#ffd84a", 6);
  }
};

/** three jittering strain ticks on a 300 x 300 canvas */
export const fxCreak = (p     , t        ) => {
  const j = 6 * Math.sin(t * 40);
  for (const a of [-30, 0, 30]) {
    const b = rad(a - 90);
    p.stroke([[150 + 70 * Math.cos(b) + j, 230 + 70 * Math.sin(b)], [150 + 100 * Math.cos(b) + 10 + j, 230 + 100 * Math.sin(b)],
      [150 + 130 * Math.cos(b) + j, 230 + 130 * Math.sin(b)]], 10);
  }
};

/** flat water ring (drawn top-down) on a 600 x 600 canvas; t in 0..1 */
export const fxRing = (p     , t        ) => {
  // thin light water rings (white crest, pale blue trailing rings), thinning as they spread
  const g = p.g;
  for (let k = 0; k < 3; k++) {
    const u = t - k * 0.22;
    if (u <= 0 || u >= 1) continue;
    g.beginPath(); g.ellipse(300, 300, 60 + 230 * u, 60 + 230 * u, 0, 0, Math.PI * 2);
    g.strokeStyle = k === 0 ? "#f6fcff" : "#cfe8fa"; g.lineWidth = 9 * (1 - u) + 3; g.stroke();
  }
};

/** text-free sign on a 700 x 520 canvas: "no marching in step on the bridge". A bridge (deck + arch + piers), four
 *  identical pairs of marching legs in the same stride (in step), a bold red X over all of it. */
export const fxSign = (p     ) => {
  const g = p.g, RED = "#d42f2f";
  p.poly(rrect(14, 14, 686, 506, 40), "#f6ecd2", 0);
  p.poly(rrect(14, 14, 686, 506, 40), null, 14);
  // bridge: deck, stone arch underneath, two piers
  p.poly(rrect(70, 352, 630, 384, 8), "#8a5a3a", 9);
  g.beginPath(); g.moveTo(112, 470); g.quadraticCurveTo(350, 300, 588, 470);
  g.strokeStyle = INK; g.lineWidth = 16; g.lineCap = "round"; g.stroke();
  for (const x of [88, 612]) p.poly(rrect(x - 16, 384, x + 16, 470, 4), "#8a5a3a", 9);
  // four identical soldiers' legs mid-stride: same leg forward on every one = in step
  for (const x of [150, 278, 406, 534]) {
    p.poly(rrect(x - 30, 150, x + 30, 214, 14), "#357650", 9);                  // coat hem
    p.stroke([[x - 8, 210], [x + 34, 262], [x + 46, 338]], 15, INK);           // front leg
    p.stroke([[x + 6, 210], [x - 12, 274], [x - 36, 336]], 15, INK);           // back leg
    p.poly(rrect(x + 30, 330, x + 74, 350, 9), INK, 0);                          // boots point forward
    p.poly(rrect(x - 52, 328, x - 8, 348, 9), INK, 0);
  }
  // big red X
  for (const [a, b] of [[[96, 70], [604, 452]], [[604, 70], [96, 452]]]                                          ) {
    p.stroke([a, b], 58, "#ffffff");
    p.stroke([a, b], 42, RED);
  }
};

/** soft cartoon cloud on a 600 x 300 canvas */
export const fxCloud = (p     , seed        ) => {
  const blobs                             = [[150, 190, 80], [250, 150, 105], [360, 160, 95], [450, 195, 70], [300, 210, 90]];
  for (const [x, y, r] of blobs) p.ell(x + ((seed * 37) % 20) - 10, y, r, r * 0.8, "#ffffff", 0);
  p.ell(300, 235, 230, 40, "#ffffff", 0);
};

/** cast shadow on a 128 x 256 canvas: dark soft contact pool at the feet (y 205) and a softer tail that runs up the
 *  canvas = away from the sun, fading with distance; multiply colour (sRGB-encoded linear ratio), white = no change */
export const fxShadow = (p     , col        ) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 256);
  g.save(); g.filter = "blur(9px)";
  const lg = g.createLinearGradient(0, 205, 0, 22);
  lg.addColorStop(0, mix(col, WHITE, 0.08)); lg.addColorStop(0.55, mix(col, WHITE, 0.3)); lg.addColorStop(1, mix(col, WHITE, 0.85));
  g.fillStyle = lg;
  g.beginPath(); g.moveTo(40, 205); g.bezierCurveTo(36, 120, 46, 50, 64, 30); g.bezierCurveTo(82, 50, 92, 120, 88, 205); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2); g.fill();
  g.restore();
};

/** tight contact shadow right under the feet on a 128 x 128 canvas: dark core, short fall-off (multiply colour) */
export const fxContact = (p     , col        ) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.32, 0.02], [0.5, 0.22], [0.66, 0.58], [0.82, 0.88], [1, 1]]         ) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

/** floating wooden plank, side-on, on a 320 x 110 canvas */
export const fxPlank = (p     ) => {
  p.poly(rrect(14, 30, 306, 78, 10), "#a8744a", 9);
  p.line([[40, 46], [150, 44], [270, 50]], "#7d5234", 4);
  p.line([[60, 62], [200, 64], [284, 60]], "#7d5234", 4);
  p.dot(36, 54, 5, INK); p.dot(284, 54, 5, INK);
};

/** floating marching drum (no text) on a 260 x 240 canvas: white shell, red hoops, ink zig-zag cord */
export const fxDrum = (p     ) => {
  p.poly(rrect(40, 70, 220, 190, 16), "#f1ece0", 9);
  p.poly(rrect(32, 58, 228, 86, 12), "#c9373a", 8);
  p.poly(rrect(32, 176, 228, 204, 12), "#c9373a", 8);
  p.line([[52, 88], [82, 172], [112, 88], [142, 172], [172, 88], [202, 172]], INK, 6);
  p.ell(130, 58, 98, 18, "#f7f3ea", 8);
};

/** soft ground contact blob on a 128 x 128 canvas, multiply colour (sRGB-encoded linear ratio) in the centre */
export const fxBlob = (p     , col        ) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  // soft contact shadow: flat core, then a long smooth (roughly gaussian) fall-off to white = no change
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.5, 0.04], [0.64, 0.18], [0.76, 0.42], [0.87, 0.72], [0.95, 0.92], [1, 1]]         ) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

// ===================================================================================================================
// Cast extension for "Um dia na Serra" (appended to toon.js in the same module scope, like the skill's cast file).
// Adds long hair, two new expressions, our two characters' outfits and a few effect cards. Uses the Pen API above.
// ===================================================================================================================

/** Ele: blue jacket, dark jeans, short dark hair.
 *  Ana (from her photos): long near-black hair with curtain bangs and a centre part, warm tan skin, gold hoop earrings,
 *  lashes; a black dress under a light grey cardigan (the cardigan is the torso when she sits or walks in profile). */
export const ELE = { jacket: "#3f6fb5", pants: "#3a3f55", boots: "#3a2c26", hat: "hair", hair: "#2b1d16", skin: "#eec39d", buttons: "#e9e2d3" };
export const ANA = { jacket: "#d8d3ce", pants: "#3a3340", boots: "#3b2a22", hat: "long", hair: "#2a1a13", dress: "#2e2933", skin: "#d39670",
  hoops: "#e3b54c", lashes: true, buttons: "#b9b2ab" };

FACE.yawn = { eye: ["dash", "dash"], brow: [-2, 2], mouth: "O" };
FACE.sleepy = { eye: ["slit", "slit"], brow: [1, 1], mouth: "dash" };
FACE.dreamy = { eye: ["happy", "happy"], brow: [-1, 1], mouth: "smile" };

/** smooth curve through control points (Catmull-Rom), n samples per span */
const crPts = (P, closed = true, n = 8) => {
  const out = [], m = P.length, N = closed ? m : m - 1;
  const at = (i) => (closed ? P[(i + m) % m] : P[Math.max(0, Math.min(m - 1, i))]);
  for (let i = 0; i < N; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  if (!closed) out.push(P[m - 1]);
  return out;
};
/** head-local points [X, Y] (units of H.a / H.b from the head centre, y down) -> canvas, tilted with the head */
const hl = (H, cx, hc, pts) => rotPts(pts.map(([X, Y]) => [cx + X * H.a, hc + Y * H.b]), H.rot, cx, hc);
const mirX = (pts) => pts.map(([X, Y]) => [-X, Y]);

/** the character being drawn right now (hatOn runs just before the face, so the face wrappers can read it) */
let CUR = null;

/** long hair, behind the head: a horseshoe from the crown down past the shoulders on both sides, open under the chin
 *  (the head is drawn over its middle, so nothing reads as a beard). Profile: the same, hanging down the back. */
const _hatBehind = hatBehind;
hatBehind = (p, o, H, cx, hc, light, thick, ow, side) => {
  if (o.tie && !side) {
    const u = (2 * H.a) / 100, ch = hc + H.b * 0.98, L = 0.95 * H.b;
    p.poly(hl(H, cx, hc, [[-0.2, 0.9], [0.2, 0.9], [0, 1.0 + 0.62]]).map(([x, y]) => [x, y]), "#f3f1ec", 1.8 * u);
    const tie = [[cx - 4.5 * u, ch], [cx + 4.5 * u, ch], [cx + 7.5 * u, ch + L * 0.82], [cx, ch + L], [cx - 7.5 * u, ch + L * 0.82]];
    p.poly(tie, o.tie, 1.8 * u);
    p.poly([[cx - 6 * u, ch - 4 * u], [cx + 6 * u, ch - 4 * u], [cx + 4.5 * u, ch + 6 * u], [cx - 4.5 * u, ch + 6 * u]], shade(o.tie, 0.8), 1.8 * u);
  }
  if (o.hat !== "long") return _hatBehind(p, o, H, cx, hc, light, thick, ow, side);
  const col = o.hair, u = (2 * H.a) / 100;
  const right = [[0, -1.12], [0.6, -1.0], [1.02, -0.62], [1.18, -0.05], [1.2, 0.55], [1.15, 1.12], [1.1, 1.58], [1.0, 1.8], [0.86, 1.74], [0.74, 1.82],
    [0.64, 1.48], [0.6, 1.02], [0.52, 0.55], [0.22, 0.3]];
  const front = [...right, ...mirX(right).reverse().slice(0, -1)];
  const prof = [[0.42, -0.98], [-0.2, -1.12], [-0.82, -0.86], [-1.12, -0.25], [-1.18, 0.45], [-1.13, 1.08], [-1.06, 1.6], [-0.92, 1.82], [-0.76, 1.72],
    [-0.6, 1.8], [-0.48, 1.4], [-0.36, 0.95], [-0.1, 0.45], [0.25, -0.05]];
  const bp = hl(H, cx, hc, crPts(side ? prof : front, true, 6));
  p.shadedFill(bp, col, mul(col, SH_FELT), light, 1.15 * H.a, 0.35);
  p.inkRing(bp, ow * 0.9, thick);
  // strand lines in the hanging locks
  const strands = side ? [[[-0.95, 0.75], [-0.88, 1.5]], [[-0.68, 0.95], [-0.7, 1.55]]]
    : [[[0.95, 0.85], [0.92, 1.55]], [[-0.95, 0.85], [-0.92, 1.55]], [[0.8, 1.05], [0.79, 1.5]], [[-0.8, 1.05], [-0.79, 1.5]]];
  for (const s of strands) p.stroke(hl(H, cx, hc, s), 1.3 * u);
};

/** gold hoop hanging from the ear at head-local (X, Y) */
const hoop = (p, H, cx, hc, X, Y, col, u, rs = 1) => {
  const [x, y] = hl(H, cx, hc, [[X, Y]])[0], r = 8.5 * u * rs;
  p.ell(x, y + r, r * 0.92, r, null, 4.4 * u);
  p.arc(x, y + r, r * 0.92, r, 0, 360, 2.2 * u, col);
  p.arc(x, y + r, r * 0.92, r, 200, 250, 0.9 * u, "#fff3c4");
};

/** curtain bangs with a centre part (front / 3-4); profile keeps the short-hair cap. Gold hoops over the hair. */
const _hatOn = hatOn;
hatOn = (p, o, hp, H, cx, hc, light, seed, facing, side) => {
  CUR = o;
  if (o.hat !== "long") return _hatOn(p, o, hp, H, cx, hc, light, seed, facing, side);
  const W = 2 * H.a, u = W / 100, col = o.hair, ow = 0.85 * 5 * u, f = facing || 0;
  if (side) {
    _hatOn(p, { ...o, hat: "hair" }, hp, H, cx, hc, light, seed, facing, side);
    // a soft swoop of the bangs toward the temple
    p.stroke(hl(H, cx, hc, crPts([[0.62, -0.62], [0.34, -0.36], [0.05, -0.2]], false, 6)), 1.4 * u);
    if (o.hoops) hoop(p, H, cx, hc, -0.28, 0.46, o.hoops, u, 0.8); // hangs from the lobe, below the hair line
    return;
  }
  // outer edge: the head outline (scaled 1.035) above cheek level, from the left cheek over the crown to the right cheek
  const loc = hp.map(([x, y]) => { const [rx, ry] = rotPts([[x, y]], -H.rot, cx, hc)[0]; return [(rx - cx) / H.a, (ry - hc) / H.b]; });
  const n = loc.length, yCut = 0.42;
  let i0 = loc.findIndex(([X, Y], i) => Y < yCut && loc[(i + n - 1) % n][1] >= yCut && X < 0); // first point above the cut on the left
  if (i0 < 0) i0 = Math.round(n / 2);
  const outer = [];
  for (let k = 0; k < n; k++) { const q = loc[(i0 + k) % n]; if (q[1] >= yCut && outer.length > 2) break; if (q[1] < yCut) outer.push([q[0] * 1.035, q[1] * 1.035]); }
  // inner edge: right cheek -> up to the centre part -> down to the left cheek (slid toward the facing side with the face)
  const s = 0.14 * f, pk = 0.1 * f;
  const inner = [[0.99, 0.44], [0.86, 0.06], [0.68, -0.26], [0.47, -0.5], [0.22 + pk, -0.66], [pk, -0.76], [-0.22 + pk, -0.66], [-0.47, -0.5], [-0.68, -0.26], [-0.86, 0.06], [-0.99, 0.44]]
    .map(([X, Y]) => [X + s * (1 - Math.abs(X)), Y]);
  const cap = hl(H, cx, hc, [...outer, ...crPts(inner, false, 5)]);
  p.shadedFill(cap, col, mul(col, SH_FELT), light, H.a, 0.35);
  p.poly(cap, null, ow);
  // the part and a couple of strands
  p.stroke(hl(H, cx, hc, [[pk, -0.76], [pk * 0.6, -0.97]]), 1.4 * u);
  p.stroke(hl(H, cx, hc, crPts([[0.12 + pk, -0.9], [0.52 + s, -0.62], [0.78 + s, -0.12]], false, 6)), 1.2 * u);
  p.stroke(hl(H, cx, hc, crPts([[-0.12 + pk, -0.9], [-0.52 + s, -0.62], [-0.78 + s, -0.12]], false, 6)), 1.2 * u);
  if (o.hoops) {
    if (!f) { hoop(p, H, cx, hc, 0.97, 0.36, o.hoops, u); hoop(p, H, cx, hc, -0.97, 0.36, o.hoops, u); }
    else hoop(p, H, cx, hc, -0.9 * f, 0.36, o.hoops, u);
  }
};

/** lashes: a small flick at the outer corner of each eye (only for characters with o.lashes) */
const lashFlick = (p, kind, x, ey, u, side, look) => {
  const lx = x + look * 3 * u, w = 2.3 * u;
  switch (kind) {
    case "dot": case "small":
      p.stroke([[lx + side * 2.6 * u, ey - 4.4 * u], [lx + side * 6.6 * u, ey - 7.6 * u]], w);
      p.stroke([[lx + side * 0.2 * u, ey - 5.4 * u], [lx + side * 2.2 * u, ey - 9.4 * u]], w); break;
    case "lid": p.stroke([[x + side * 8.6 * u, ey - u], [x + side * 12.4 * u, ey - 4.6 * u]], w); break;
    case "slit": case "dash": p.stroke([[x + side * 8.6 * u, ey], [x + side * 12.2 * u, ey - 3.6 * u]], w); break;
    case "happy": p.stroke([[x + side * 7.4 * u, ey + 0.8 * u], [x + side * 11.2 * u, ey - 2.4 * u]], w); break;
    default: break;
  }
};
const _faceFront = faceFront;
faceFront = (p, cx, cy, W, expr, facing, look, lid, brim, skin, moustache, stout = false) => {
  _faceFront(p, cx, cy, W, expr, facing, look, lid, brim, skin, moustache, stout);
  if (!CUR || !CUR.lashes) return;
  const u = W / 100, F = FACE[expr], fx = cx + 7 * u * facing, ex = (F.eye[0] === "shock" ? 12 : 13) * u;
  for (const side of [-1, 1]) {
    const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    lashFlick(p, kind, fx + side * ex, cy, u, side, look);
  }
};
const _faceSide = faceSide;
faceSide = (p, hx, hy, W, expr, lid, brim, skin, moustache, stout = false) => {
  _faceSide(p, hx, hy, W, expr, lid, brim, skin, moustache, stout);
  if (!CUR || !CUR.lashes) return;
  const u = W / 100, kind = eyeKind(FACE[expr].eye[1], lid);
  lashFlick(p, kind, hx + 27 * u, hy, u, 1, 0.6);
};

/** "Zzz" rising from a sleepy head, on a 360 x 360 canvas; t in 0..1 (cartoon symbol, reads the same both ways) */
export const fxZzz = (p, t) => {
  const g = p.g;
  g.lineJoin = "round"; g.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const k = ((t + i / 3) % 1), s = 26 + 26 * k, x = 70 + i * 80 + 30 * k, y = 300 - 210 * k;
    const a = Math.min(1, Math.min(k / 0.15, (1 - k) / 0.25));
    if (a <= 0) continue;
    g.globalAlpha = a;
    const z = [[x - s, y - s], [x + s, y - s], [x - s, y + s], [x + s, y + s]];
    g.beginPath(); z.forEach(([zx, zy], j) => (j ? g.lineTo(zx, zy) : g.moveTo(zx, zy)));
    g.strokeStyle = INK; g.lineWidth = 0.42 * s + 10; g.stroke();
    g.strokeStyle = "#ffffff"; g.lineWidth = 0.42 * s; g.stroke();
  }
  g.globalAlpha = 1;
};

/** steam curls over a cup, on a 300 x 420 canvas; t = seconds (loops) */
export const fxSteam = (p, t) => {
  const g = p.g;
  for (let i = 0; i < 3; i++) {
    const ph = (t / 2.2 + i * 0.33) % 1, a = Math.sin(Math.PI * ph), x0 = 80 + i * 70, y0 = 400 - ph * 120;
    const pts = [];
    for (let k = 0; k <= 16; k++) { const v = k / 16; pts.push([x0 + 18 * Math.sin(v * 6 + i * 2 + t * 2), y0 - v * 230]); }
    g.globalAlpha = 0.85 * a;
    p.stroke(pts, 16, "#ffffff");
  }
  g.globalAlpha = 1;
};

/** small red heart, on a 240 x 220 canvas */
export const fxHeart = (p) => {
  const pts = [];
  for (let i = 0; i <= 60; i++) {
    const a = (i / 60) * Math.PI * 2, x = 16 * Math.sin(a) ** 3, y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
    pts.push([120 + x * 6.2, 104 - y * 6.2]);
  }
  p.poly(pts, "#e2455a", 9);
  p.ell(86, 72, 12, 18, "#ff9aa8", 0, 0, 360, -30);
};

/** phone in a hand showing the time, on a 420 x 640 canvas. Diegetic text, drawn upright (never mirrored). */
export const fxPhone = (p, text) => {
  const g = p.g;
  p.poly(rrect(60, 40, 360, 600, 46), "#23252e", 12);
  p.poly(rrect(84, 70, 336, 560, 26), "#0f1a33", 0);
  const gr = g.createLinearGradient(0, 70, 0, 560); gr.addColorStop(0, "#27407a"); gr.addColorStop(1, "#0f1a33");
  g.fillStyle = gr; p.path(rrect(84, 70, 336, 560, 26), true); g.fill();
  g.fillStyle = "#ffffff"; g.font = "700 96px 'Nunito Sans', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, 210, 250);
  g.font = "600 34px 'Nunito Sans', Arial, sans-serif"; g.fillStyle = "#b9c6ea"; g.fillText("alarme", 210, 330);
  p.ell(210, 470, 46, 46, "#3dbb6a", 6); // big green answer button
  // hand: ink-dot thumb over the side
  p.dot(70, 380, 34, INK); p.dot(70, 380, 26, "#eec39d");
};

/** knock: three short impact ticks, on a 300 x 300 canvas; t in 0..1 */
export const fxKnock = (p, t) => {
  const e = 1 - (1 - Math.min(1, t)) ** 2;
  for (const a of [-40, 0, 40]) {
    const b = rad(a - 180), r0 = 40 + 30 * e, r1 = 90 + 60 * e;
    p.stroke([[150 + r0 * Math.cos(b), 150 + r0 * Math.sin(b)], [150 + r1 * Math.cos(b), 150 + r1 * Math.sin(b)]], 16);
  }
};

/** warm door-light spill / lamp glow (soft additive-looking card), on a 256 x 256 canvas */
export const fxGlow = (p, col = "255,214,150") => {
  const g = p.g, gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, `rgba(${col},0.9)`); gr.addColorStop(0.35, `rgba(${col},0.35)`); gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
};

export { rrect, ellPts };

/** grill flames: three flickering tongues with ink, on a 400 x 300 canvas; t = seconds */
export const fxFlame = (p, t) => {
  for (let i = 0; i < 4; i++) {
    const x = 70 + i * 85, h = 150 + 60 * Math.sin(t * 11 + i * 2.3) + 30 * Math.sin(t * 17 + i), w = 34 + 8 * Math.sin(t * 9 + i);
    const tip = [x + 14 * Math.sin(t * 13 + i), 290 - h];
    const outer = [[x - w, 290], [x - w * 0.9, 290 - h * 0.45], tip, [x + w * 0.9, 290 - h * 0.45], [x + w, 290]];
    p.poly(outer, "#ff8a2a", 7);
    p.poly([[x - w * 0.5, 290], [x - w * 0.4, 290 - h * 0.3], [tip[0] * 0.3 + x * 0.7, 290 - h * 0.62], [x + w * 0.4, 290 - h * 0.3], [x + w * 0.5, 290]], "#ffd34a", 0);
  }
};

// =====================================================================================================================
// "Tião" short: the chimpanzee (front view, all poses), suits with ties, and the story's effect cards.
// Same Pen API and design space as the people: 600 x 1000 units, soles at y = 975, ink rings, light-side shading.
// =====================================================================================================================
export const TIAO = { kind: "chimp", fur: "#4b3528", furDark: "#33241b", mask: "#d9a982", hand: "#c9946f" };
export const TIAO_STATUE = { kind: "chimp", fur: "#7a8c6c", furDark: "#5d6e54", mask: "#98a888", hand: "#8a9a7a", statue: true };

/** chimp expressions: eyes (human eye kinds), brow ridge tilt [inner, outer] (+ = down), mouth */
const CHIMP_FACE = {
  neutral: { eye: ["dot", "dot"], brow: [0.02, -0.02], mouth: "flat" },
  grumpy: { eye: ["small", "small"], brow: [0.12, -0.06], mouth: "frown" },
  smug: { eye: ["lid", "lid"], brow: [0.0, 0.0], mouth: "smirk" },
  grin: { eye: ["happy", "happy"], brow: [-0.06, -0.06], mouth: "grin" },
  shout: { eye: ["shock", "shock"], brow: [-0.1, -0.08], mouth: "O" },
  shrug: { eye: ["dot", "dot"], brow: [-0.1, -0.02], mouth: "wavy" },
  wink: { eye: ["happy", "dot"], brow: [0.02, -0.06], mouth: "smirk" },
  proud: { eye: ["happy", "happy"], brow: [-0.04, -0.04], mouth: "smile" },
  angry: { eye: ["dot", "dot"], brow: [0.16, -0.08], mouth: "teeth" },
};

const chimpMouth = (p, kind, fx, y0, H, u, dark) => {
  const w = 0.34 * H.a, b = H.b;
  switch (kind) {
    case "frown": p.stroke(curve([fx - w, y0 + 0.1 * b], [fx, y0 - 0.06 * b], [fx + w, y0 + 0.1 * b]), 3.2 * u); break;
    case "smirk": p.stroke(curve([fx - w, y0 + 0.02 * b], [fx + 0.1 * w, y0 + 0.06 * b], [fx + w, y0 - 0.12 * b]), 3.2 * u); break;
    case "smile": p.stroke(curve([fx - w, y0 - 0.04 * b], [fx, y0 + 0.16 * b], [fx + w, y0 - 0.04 * b]), 3.2 * u); break;
    case "wavy": { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([fx - w + 2 * w * t, y0 + 0.04 * b * Math.sin(t * Math.PI * 3)]); } p.stroke(pts, 3 * u); break; }
    case "O": p.ell(fx, y0 + 0.06 * b, 0.14 * H.a, 0.17 * b, "#5a1f2a", 2.6 * u); break;
    case "grin": case "teeth": {
      const top = y0 - 0.06 * b, bot = y0 + (kind === "grin" ? 0.3 : 0.16) * b;
      const pts = [[fx - w * 1.05, top]];
      for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push([fx + w * 1.05 * Math.cos(Math.PI * (1 - t)), top + (bot - top) * Math.sin(Math.PI * t) * (kind === "grin" ? 1 : 0.6) + (kind === "teeth" ? 0.12 * b : 0)]); }
      p.poly(pts, "#5a1f2a", 0);
      p.clip(pts, () => { p.poly([[fx - w * 1.2, top - 10 * u], [fx + w * 1.2, top - 10 * u], [fx + w * 1.2, top + 0.09 * b], [fx - w * 1.2, top + 0.09 * b]], "#fbf6ea", 0); });
      p.poly(pts, null, 2.8 * u);
      break;
    }
    default: p.stroke([[fx - w, y0], [fx + w, y0]], 3.2 * u);
  }
};

/** the chimp, front view. opts: { expr, mode: stand|sit, arm: hang|cross|throw|wave|shrug|hold, k (throw 0 wind-up -> 1 release),
 *  wave, prop: mud|poop|cert|null, medal, sash, facing, light, blink, seed, tilt } */
export const chimpFront = (p, o, opts) => {
  const { expr = "neutral", mode = "stand", arm = "hang", k = 0, wave = 0, prop = null, facing = 0, light = DEF_LIGHT, blink = 0, seed = 11, tilt = 0, look = 0 } = opts;
  const F = CHIMP_FACE[expr] ?? CHIMP_FACE.neutral, f = facing, lid = lidOf(blink);
  const H = headBlob(seed, 124, f), W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, thick = thickAngle(light), ow = 5 * u;
  const fur = o.fur, furD = o.furDark, mask = o.mask, handC = o.hand;
  const torsoBot = mode === "sit" ? sole - 0.3 * HH : sole - 0.62 * HH;
  const chin = torsoBot - 1.02 * HH, hc = chin - 0.8 * H.b;
  const T = { a: 0.47 * W, b: 0.5 * (torsoBot - (chin - 0.2 * HH)), nTop: 2.0, nBot: 2.6, egg: 0.2, asym: 0.04 * f, rot: 0, noise: 0.008, seed: seed + 7 };
  const tcx = 300 + 3 * u * f, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const limb = mix(furD, INK, 0.12);
  p.rot = tilt ? [rad(tilt), 300, torsoBot] : null;
  // ---- legs + feet ----
  for (const s of [-1, 1]) {
    const hip = [tcx + s * 0.32 * T.a, torsoBot - 0.12 * HH];
    const knee = mode === "sit" ? [tcx + s * 0.95 * T.a, torsoBot - 0.18 * HH] : [tcx + s * 0.66 * T.a, torsoBot + 0.3 * HH];
    const foot = mode === "sit" ? [tcx + s * 0.78 * T.a, sole - 10 * u] : [tcx + s * 0.55 * T.a, sole - 7 * u];
    p.band(curve(hip, knee, foot), limb, 14 * u, 2.2 * u, "round");
    p.ell(foot[0] + s * 6 * u, foot[1] + 2 * u, 17 * u, 8.5 * u, handC, 2.4 * u);
    for (const d of [-1, 0, 1]) p.stroke([[foot[0] + s * 6 * u + d * 6 * u + s * 9 * u, foot[1] + 4 * u], [foot[0] + s * 6 * u + d * 6 * u + s * 9 * u, foot[1] + 9 * u]], 1.4 * u);
  }
  // ---- arms: shoulder S -> elbow E -> hand Hd ----
  const S = (s) => [tcx + s * 0.8 * T.a, chin + 0.1 * HH];
  const arms = [];
  const hang = (s) => ({ pts: [S(s), [tcx + s * 1.1 * T.a, chin + 0.55 * HH], [tcx + s * 1.02 * T.a, torsoBot + 0.34 * HH]], front: false, s });
  if (arm === "cross") {
    arms.push({ pts: [S(-1), [tcx - 1.02 * T.a, chin + 0.6 * HH], [tcx + 0.48 * T.a, chin + 0.46 * HH]], front: true, s: -1 });
    arms.push({ pts: [S(1), [tcx + 1.02 * T.a, chin + 0.66 * HH], [tcx - 0.48 * T.a, chin + 0.56 * HH]], front: true, s: 1 });
  } else if (arm === "shrug") {
    for (const s of [-1, 1]) arms.push({ pts: [S(s), [tcx + s * 1.25 * T.a, chin + 0.48 * HH], [tcx + s * 1.6 * T.a, chin + 0.12 * HH]], front: false, s, palm: true });
  } else if (arm === "hold") {
    for (const s of [-1, 1]) arms.push({ pts: [S(s), [tcx + s * 1.12 * T.a, chin + 0.56 * HH], [tcx + s * 0.42 * T.a, chin + 0.5 * HH]], front: true, s });
  } else {
    arms.push(hang(-1));
    if (arm === "throw") {
      const e = clamp(k, 0, 1);
      const E = lerp2([tcx + 1.25 * T.a, chin - 0.22 * HH], [tcx + 0.85 * T.a, chin + 0.42 * HH], e);
      const Hd = lerp2([tcx + 0.95 * T.a, chin - 0.82 * HH], [tcx + 0.05 * T.a, chin + 0.7 * HH], e);
      arms.push({ pts: [S(1), E, Hd], front: e > 0.55, s: 1 });
    } else if (arm === "wave") {
      arms.push({ pts: [S(1), [tcx + 1.28 * T.a, chin - 0.04 * HH], [tcx + 1.42 * T.a + 10 * u * wave, chin - 0.62 * HH]], front: false, s: 1, palm: true });
    } else arms.push(hang(1));
  }
  const drawArm = (a) => {
    p.band(curve(a.pts[0], a.pts[1], a.pts[2]), limb, 12 * u, 2.2 * u, "round");
    const [hx, hy] = a.pts[2];
    if (a.palm) p.ell(hx, hy, 11 * u, 12.5 * u, handC, 2.4 * u);
    else p.ell(hx, hy, 10 * u, 9.5 * u, handC, 2.4 * u);
  };
  for (const a of arms) if (!a.front) drawArm(a);
  // ---- torso: fur, a lighter belly, sash, ink ring ----
  p.gradFill(tp, fur, mul(fur, SH_FELT), light);
  p.clip(tp, () => {
    p.ell(tcx + 4 * u * f, torsoBot - 0.42 * T.b, 0.55 * T.a, 0.62 * T.b, mix(fur, mask, 0.22), 0);
    if (opts.sash) {
      const A = [tcx + 1.1 * T.a, chin - 0.12 * HH], B = [tcx - 1.1 * T.a, torsoBot - 0.18 * HH];
      p.band([A, B], "#2f9a4c", 20 * u, 1.8 * u);
      p.band([A, B], "#f4cf3a", 6 * u, 0);
    }
  });
  p.inkRing(tp, ow, thick);
  if (opts.medal) {
    const mx = tcx + 2 * u * f, my = chin + 0.42 * HH;
    p.stroke([[mx - 0.3 * T.a, chin - 0.02 * HH], [mx, my - 12 * u]], 4.5 * u, "#3a64b8");
    p.stroke([[mx + 0.3 * T.a, chin - 0.02 * HH], [mx, my - 12 * u]], 4.5 * u, "#2f55a0");
    p.ell(mx, my, 15 * u, 15 * u, opts.medal, 2.6 * u);
    p.ell(mx, my, 10 * u, 10 * u, null, 1.2 * u);
    const g = p.g; g.save(); g.fillStyle = INK; g.font = `900 ${Math.round(16 * u)}px 'Nunito Sans', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    const [px, py] = p.P(mx, my + 0.6 * u); g.fillText(String(opts.medalText ?? "3"), px, py); g.restore();
  }
  if (prop === "cert") { // certificate between the hands, gold seal
    const cx = tcx, cy = chin + 0.52 * HH, w = 0.62 * T.a, h = 0.42 * HH;
    p.poly([[cx - w, cy - h / 2], [cx + w, cy - h / 2], [cx + w, cy + h / 2], [cx - w, cy + h / 2]], "#fbf3dc", 2.4 * u);
    for (let i = 0; i < 4; i++) p.stroke([[cx - w * 0.7, cy - h * 0.22 + i * h * 0.13], [cx + w * (i === 3 ? 0.2 : 0.7), cy - h * 0.22 + i * h * 0.13]], 1.6 * u, "#b9a57a");
    p.ell(cx + w * 0.55, cy + h * 0.25, 11 * u, 11 * u, "#e6b93a", 2 * u);
    p.poly([[cx + w * 0.5, cy + h * 0.32], [cx + w * 0.44, cy + h * 0.55], [cx + w * 0.56, cy + h * 0.47]], "#c23b3b", 1.4 * u);
  }
  for (const a of arms) if (a.front) drawArm(a);
  // ---- head: ears, fur, crown tuft, face mask, features ----
  const fx = 300 + 0.12 * f * H.a;
  for (const s of [-1, 1]) {
    const ex = 300 + s * 1.0 * H.a - 0.08 * f * H.a, ey = hc - 0.02 * H.b;
    p.ell(ex, ey, 0.3 * H.a, 0.33 * H.a, mix(mask, furD, 0.15), ow * 0.8);
    p.ell(ex + s * 0.03 * H.a, ey, 0.17 * H.a, 0.2 * H.a, mul(mask, [0.86, 0.78, 0.78]), 0);
  }
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, fur, mul(fur, SH_FELT), light, H.a);
  p.poly([[300 - 0.16 * H.a, hc - 0.9 * H.b], [300 - 0.06 * H.a, hc - 1.18 * H.b], [300 + 0.02 * H.a, hc - 0.92 * H.b], [300 + 0.12 * H.a, hc - 1.12 * H.b], [300 + 0.2 * H.a, hc - 0.88 * H.b]], fur, 2.4 * u);
  p.inkRing(hp, ow, thick);
  const eyeY = hc - 0.12 * H.b, eL = [fx - 0.27 * H.a, eyeY], eR = [fx + 0.27 * H.a, eyeY];
  const muz = [fx, hc + 0.42 * H.b];
  const shapes = [ellPts(eL[0], eL[1] - 0.02 * H.b, 0.34 * H.a, 0.33 * H.b), ellPts(eR[0], eR[1] - 0.02 * H.b, 0.34 * H.a, 0.33 * H.b), ellPts(muz[0], muz[1], 0.62 * H.a, 0.42 * H.b)];
  for (const s of shapes) p.poly(s, null, 2.6 * u * 2);
  for (const s of shapes) p.poly(s, mask, 0);
  p.clip(shapes[2], () => p.ell(muz[0] - 0.2 * H.a, muz[1] - 0.18 * H.b, 0.3 * H.a, 0.16 * H.b, mix(mask, "#ffffff", 0.18), 0));
  // brow ridge, eyes, nostrils, mouth
  for (const [side, e] of [[-1, eL], [1, eR]]) {
    const [bi, bo] = F.brow, by = hc - 0.42 * H.b;
    const inner = [e[0] - side * 0.17 * H.a, by + bi * H.b], outer = [e[0] + side * 0.24 * H.a, by + bo * H.b];
    p.band([inner, outer], furD, 7 * u, 1.6 * u, "round");
    const kind = eyeKind(F.eye[side < 0 ? 0 : 1], lid);
    eye(p, kind, e[0], e[1], u, side, look, mask);
  }
  for (const s of [-1, 1]) p.ell(fx + s * 0.075 * H.a, hc + 0.2 * H.b, 2.4 * u, 1.8 * u, INK, 0);
  chimpMouth(p, F.mouth, fx, hc + 0.56 * H.b, H, u, furD);
  // ---- thrown things in the hand (before release) ----
  if ((prop === "mud" || prop === "poop") && arm === "throw" && k < 0.55) {
    const a = arms.find((x) => x.s === 1), [hx, hy] = a.pts[2];
    if (prop === "mud") ballMud(p, hx, hy - 12 * u, 13 * u, u); else poopSwirl(p, hx, hy - 10 * u, 15 * u, u);
  }
  p.rot = null;
};

const ballMud = (p, x, y, r, u) => {
  p.ell(x, y, r, r * 0.92, "#7a5232", 2.4 * u);
  p.ell(x - r * 0.35, y - r * 0.35, r * 0.3, r * 0.22, "#a07450", 0, 0, 360, -30);
};
const poopSwirl = (p, x, y, r, u) => {
  p.ell(x, y + 0.45 * r, 1.05 * r, 0.5 * r, "#6b4426", 2.2 * u);
  p.ell(x, y, 0.8 * r, 0.42 * r, "#6b4426", 2.2 * u);
  p.ell(x, y - 0.38 * r, 0.52 * r, 0.32 * r, "#6b4426", 2.2 * u);
  p.poly([[x - 0.18 * r, y - 0.6 * r], [x + 0.05 * r, y - 0.95 * r], [x + 0.2 * r, y - 0.58 * r]], "#6b4426", 2.2 * u);
  p.ell(x - 0.3 * r, y - 0.05 * r, 0.16 * r, 0.09 * r, "#9a6a44", 0);
};
/** a flying blob of mud / poop (card 200 x 200) */
export const fxMud = (p, spin = 0) => { p.rot = [spin, 100, 100]; ballMud(p, 100, 100, 62, 4.6); p.rot = null; };
export const fxPoop = (p, spin = 0) => { p.rot = [spin * 0.3, 100, 110]; poopSwirl(p, 100, 110, 70, 4.6); p.rot = null; };
/** splat (card 300 x 300), t 0..1 grows */
export const fxSplat = (p, col = "#7a5232", seed = 1) => {
  const pts = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2, r = (i % 2 ? 0.55 : 0.85 + 0.25 * Math.sin(i * 7.3 + seed)) * 120;
    pts.push([150 + Math.cos(a) * r, 150 + Math.sin(a) * r]);
  }
  p.poly(crPts(pts, true, 3), col, 7);
  for (let i = 0; i < 5; i++) { const a = i * 1.3 + seed, d = 135 + 10 * (i % 3); p.ell(150 + Math.cos(a) * d, 150 + Math.sin(a) * d, 12, 11, col, 5); }
  p.ell(120, 115, 26, 16, mix(col, "#ffffff", 0.25), 0, 0, 360, -25);
};
/** confetti burst (card 600 x 600), t 0..1 */
export const fxConfetti = (p, t, seed = 3) => {
  const cols = ["#f2c14e", "#e2455a", "#3a8fd8", "#3fae5b", "#f08a3c", "#ffffff"];
  for (let i = 0; i < 46; i++) {
    const a = rnd(seed, i) * Math.PI * 2, sp = 120 + 180 * rnd(seed, i + 50), x = 300 + Math.cos(a) * sp * Math.min(1, t * 1.6), y = 300 + Math.sin(a) * sp * Math.min(1, t * 1.6) + 260 * t * t;
    const r = 7 + 5 * rnd(seed, i + 90), ang = rnd(seed, i + 7) * 6 + t * 9 * (i % 2 ? 1 : -1);
    p.poly(rotPts([[x - r, y - r * 0.5], [x + r, y - r * 0.5], [x + r, y + r * 0.5], [x - r, y + r * 0.5]], ang, x, y), cols[i % cols.length], 2);
  }
};
const txt = (p, s, x, y, size, col = INK, weight = 900, align = "center", font = "'Nunito Sans', sans-serif") => {
  const g = p.g; g.save(); g.fillStyle = col; g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = "middle";
  g.fillText(s, x, y); g.restore();
};
const txtOut = (p, s, x, y, size, col, out = INK, lw = 10) => {
  const g = p.g; g.save(); g.font = `900 ${size}px 'Nunito Sans', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineJoin = "round"; g.strokeStyle = out; g.lineWidth = lw; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); g.restore();
};
/** chimp head portrait for posters / covers (centre x,y, scale s of the 600-unit design) */
const chimpHead = (p, x, y, s, expr = "smug", sash = false) => {
  const g = p.g; g.save(); g.translate(x - 300 * s, y - 330 * s); g.scale(s, s);
  chimpFront(p, TIAO, { expr, arm: "wave", wave: 0.3, sash, seed: 11, light: rad(-120) });
  g.restore();
};
/** campaign poster (card 600 x 840) */
export const fxPoster = (p, line2 = "PRA PREFEITO") => {
  p.poly([[10, 10], [590, 10], [590, 830], [10, 830]], "#f4cf3a", 8);
  p.poly([[10, 600], [590, 600], [590, 830], [10, 830]], "#2f9a4c", 0);
  p.poly([[10, 10], [590, 10], [590, 830], [10, 830]], null, 8);
  chimpHead(p, 300, 330, 0.62, "smug", true);
  txtOut(p, "TIÃO", 300, 660, 120, "#ffffff", INK, 14);
  txt(p, line2, 300, 770, 54, "#ffffff", 900);
};
/** magazine cover (card 600 x 800) */
export const fxCover = (p) => {
  p.poly([[8, 8], [592, 8], [592, 792], [8, 792]], "#f7f2e8", 8);
  p.poly([[8, 8], [592, 8], [592, 130], [8, 130]], "#e2455a", 0);
  txt(p, "REVISTA DE HUMOR", 300, 72, 52, "#ffffff", 900);
  p.poly([[8, 8], [592, 8], [592, 792], [8, 792]], null, 8);
  chimpHead(p, 300, 345, 0.74, "grin", true);
  p.poly(rotPts([[40, 600], [560, 600], [560, 760], [40, 760]], -0.06, 300, 680), "#f4cf3a", 6);
  txt(p, "TIÃO PRA", 300, 640, 66, INK, 900);
  txt(p, "PREFEITO!", 300, 718, 74, "#c22f45", 900);
};
/** ballot paper, portrait (card 600 x 900), k 0..1 writes "TIÃO" on the blank line */
export const fxBallot = (p, k) => {
  p.poly([[10, 10], [590, 10], [590, 890], [10, 890]], "#fbf6e6", 7);
  txt(p, "ELEIÇÕES 1988", 300, 78, 52, INK, 900);
  txt(p, "PREFEITO", 300, 136, 40, "#6a5a4a", 700);
  p.stroke([[50, 176], [550, 176]], 3, "#b8ab92");
  for (let i = 0; i < 5; i++) { const y = 232 + i * 64; p.poly([[60, y - 18], [96, y - 18], [96, y + 18], [60, y + 18]], null, 3); p.stroke([[122, y], [330 + 110 * (i % 2), y]], 10, "#d9cfb8"); }
  p.stroke([[50, 560], [550, 560]], 3, "#b8ab92");
  txt(p, "OU ESCREVA UM NOME:", 300, 606, 36, "#6a5a4a", 900);
  p.stroke([[60, 790], [540, 790]], 3, "#b8ab92");
  const x1 = 70 + 470 * clamp(k, 0, 1);
  p.clip([[0, 620], [x1, 620], [x1, 880], [0, 880]], () => txt(p, "TIÃO", 300, 712, 150, "#1d3a8a", 700, "center", "'Comic Sans MS', 'Nunito Sans', sans-serif"));
  if (k > 0 && k < 1.02) {
    const px = Math.min(560, x1 + 4), py = 745 - 34 * Math.abs(Math.sin(k * 22));
    p.band([[px, py], [px + 110, py - 190]], "#2f55a0", 24, 3, "round");
    p.poly([[px, py], [px + 12, py - 20], [px - 7, py - 15]], "#e9e2d3", 3);
    p.ell(px + 72, py - 86, 36, 28, "#e8b48f", 4, 0, 360, -58);
  }
};
/** tally board, portrait (card 600 x 800): n votes for Tião */
export const fxBoard = (p, n, glowK = 0) => {
  p.poly([[8, 8], [592, 8], [592, 792], [8, 792]], "#1f3a2e", 8);
  txt(p, "APURAÇÃO", 300, 74, 66, "#e9e2d3", 900);
  p.stroke([[40, 128], [560, 128]], 4, "#e9e2d3");
  for (let i = 0; i < 3; i++) { const y = 186 + i * 66; p.stroke([[60, y], [300 - i * 50, y]], 22, "#5f7a6a"); p.stroke([[400, y], [540 - i * 30, y]], 22, "#5f7a6a"); }
  if (glowK > 0) p.poly([[26, 400], [574, 400], [574, 760], [26, 760]], `rgba(244,207,58,${0.28 * glowK})`, 0);
  txt(p, "TIÃO", 300, 480, 120, "#f4cf3a", 900);
  const s = Math.round(n).toLocaleString("pt-BR");
  txt(p, s, 300, 650, 120, "#ffffff", 900);
};
/** red rubber stamp "NULO" (card 600 x 300) */
export const fxStamp = (p) => {
  const g = p.g; g.save(); g.globalAlpha = 0.9;
  g.strokeStyle = "#d42a2a"; g.lineWidth = 16; g.strokeRect(20, 20, 560, 260);
  txt(p, "NULO", 300, 155, 190, "#d42a2a", 900);
  g.restore();
};
/** record book, open (card 900 x 640) */
export const fxBook = (p, k = 1) => {
  p.poly([[20, 60], [880, 60], [880, 620], [20, 620]], "#7a1f2e", 7);
  const pg = (x0, x1) => [[x0, 80], [x1, 80], [x1, 600], [x0, 600]];
  p.poly(pg(40, 446), "#fbf3dc", 4); p.poly(pg(454, 860), "#fbf3dc", 4);
  txt(p, "LIVRO DOS", 243, 150, 46, "#8a6a2a", 900); txt(p, "RECORDES", 243, 205, 52, "#8a6a2a", 900);
  p.ell(243, 380, 92, 92, "#e6b93a", 5); p.ell(243, 380, 70, 70, null, 3); txt(p, "★", 243, 384, 96, "#fff3c4", 900, "center", "sans-serif");
  txt(p, "CHIMPANZÉ", 657, 170, 54, INK, 900); txt(p, "MAIS VOTADO", 657, 232, 50, INK, 900); txt(p, "DO MUNDO", 657, 292, 50, INK, 900);
  p.stroke([[520, 340], [800, 340]], 4, "#c9b27a");
  txt(p, "400.000", 657, 420, 86, "#c22f45", 900); txt(p, "VOTOS", 657, 492, 44, "#6a5a4a", 900);
  if (k < 1) p.poly([[454, 80], [454 + 406 * (1 - k), 80], [454 + 406 * (1 - k), 600], [454, 600]], "#efe3c2", 4);
};
/** simplified Brazilian flag (card 700 x 490), w = wave phase */
export const fxFlag = (p, w = 0) => {
  const Wv = (x, y) => [x, y + 10 * Math.sin(x / 90 + w)];
  const R = (x0, y0, x1, y1) => { const pts = []; for (let i = 0; i <= 12; i++) pts.push(Wv(x0 + (x1 - x0) * i / 12, y0)); for (let i = 12; i >= 0; i--) pts.push(Wv(x0 + (x1 - x0) * i / 12, y1)); return pts; };
  p.poly(R(20, 30, 680, 460), "#239b4c", 6);
  p.poly([Wv(350, 70), Wv(640, 245), Wv(350, 420), Wv(60, 245)], "#f2c81f", 4);
  const c = Wv(350, 245); p.ell(c[0], c[1], 100, 100, "#2c3f8f", 4);
  p.clip(ellPts(c[0], c[1], 100, 100), () => p.arc(c[0] + 40, c[1] + 210, 250, 250, 236, 304, 18, "#f4f1e6"));
};
/** zoo sign on a post (card 500 x 300) */
export const fxZooSign = (p, s = "TIÃO") => {
  p.poly([[20, 30], [480, 30], [480, 250], [20, 250]], "#8a5a34", 7);
  p.poly([[40, 50], [460, 50], [460, 230], [40, 230]], "#a8744a", 0);
  txt(p, s, 250, 146, 118, "#fbf3dc", 900);
};
/** stage banner (card 1200 x 300) */
export const fxBanner = (p) => {
  p.poly([[10, 10], [1190, 10], [1190, 290], [10, 290]], "#2f9a4c", 8);
  const g = p.g; g.save(); g.strokeStyle = "#f4cf3a"; g.lineWidth = 6; g.strokeRect(30, 30, 1140, 240); g.restore();
  txtOut(p, "TIÃO PREFEITO", 600, 152, 150, "#f4cf3a", INK, 14);
};
/** podium number tile (card 200 x 200) */
export const fxNum = (p, s) => txtOut(p, s, 100, 104, 160, "#ffffff", INK, 12);

// ================================================================ football short (149 x 0)
// extra faces (brow = [inner, outer] drop in u; + = down)
Object.assign(FACE, {
  sad: { eye: ["lid", "lid"], brow: [-4, 2], mouth: "frown" },
  angry: { eye: ["dot", "dot"], brow: [5, -3], mouth: "teeth" },
  smug: { eye: ["lid", "lid"], brow: [1, -2], mouth: "smirk" },
  wink: { eye: ["happy", "dot"], brow: [-2, -3], mouth: "smirk" },
  confused: { eye: ["dot", "small"], brow: [-5, 1], mouth: "wave" },
  yawn: { eye: ["squeeze", "squeeze"], brow: [-2, 1], mouth: "O" },
  bored: { eye: ["slit", "slit"], brow: [1, 1], mouth: "dash" },
  cheer: { eye: ["happy", "happy"], brow: [-4, -4], mouth: "laugh" },
});

/** shirt details, drawn inside the torso clip: stripes / hoops, V collar, number */
const kitTorso = (p, K, cx, chin, bot, Ta, HH, u) => {
  if (K.stripe) for (let i = -3; i <= 3; i++) { const x = cx + i * 0.44 * Ta; p.stroke([[x, chin - 0.3 * HH], [x, bot + 0.1 * HH]], 0.18 * Ta, K.stripe); }
  if (K.hoops) for (let i = 0; i < 6; i++) { const y = chin + i * 0.22 * HH; p.stroke([[cx - 1.4 * Ta, y], [cx + 1.4 * Ta, y]], 0.09 * HH, K.hoops); }
  if (K.band) p.stroke([[cx - 1.4 * Ta, chin + 0.36 * HH], [cx + 1.4 * Ta, chin + 0.36 * HH]], 0.2 * HH, K.band);
  const col = K.collar ?? shade(K.shirt, 0.7);
  p.poly([[cx - 9 * u, chin - 0.04 * HH], [cx + 9 * u, chin - 0.04 * HH], [cx, chin + 0.15 * HH]], col, 1.4 * u);
  if (K.num != null) {
    const g = p.g, [nx, ny] = p.P(cx, chin + 0.56 * HH);
    g.save(); g.translate(nx, ny); if (p.rot) g.rotate(p.rot[0]);
    g.font = `900 ${0.36 * HH}px 'Nunito Sans', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineJoin = "round"; g.lineWidth = 2.6 * u; g.strokeStyle = INK; g.strokeText(String(K.num), 0, 0);
    g.fillStyle = K.numCol ?? "#ffffff"; g.fillText(String(K.num), 0, 0); g.restore();
  }
};

/** a gold cup trophy centred at (cx, cy), total height h */
const trophyArt = (p, cx, cy, h, gold = "#f2c14e") => {
  const s = h / 100, top = cy - 50 * s, ol = Math.max(2, 2.2 * s), dk = shade(gold, 0.78);
  // handles
  for (const sd of [-1, 1]) {
    p.line(crPts([[cx + sd * 22 * s, top + 12 * s], [cx + sd * 36 * s, top + 10 * s], [cx + sd * 37 * s, top + 26 * s], [cx + sd * 20 * s, top + 40 * s]], false, 6), gold, 4.5 * s);
  }
  // bowl
  const bowl = crPts([[cx - 27 * s, top + 4 * s], [cx + 27 * s, top + 4 * s], [cx + 24 * s, top + 30 * s], [cx + 10 * s, top + 50 * s], [cx - 10 * s, top + 50 * s], [cx - 24 * s, top + 30 * s]], true, 6);
  p.poly(bowl, gold, ol);
  p.clip(bowl, () => p.poly([[cx + 6 * s, top], [cx + 30 * s, top], [cx + 30 * s, top + 60 * s], [cx + 4 * s, top + 60 * s]], dk, 0));
  p.ell(cx, top + 4 * s, 27 * s, 5 * s, shade(gold, 1.08), ol);
  p.ell(cx - 12 * s, top + 20 * s, 4 * s, 9 * s, "rgba(255,255,255,0.75)", 0, 0, 360, -12);
  // stem + base
  p.poly([[cx - 5 * s, top + 49 * s], [cx + 5 * s, top + 49 * s], [cx + 7 * s, top + 66 * s], [cx - 7 * s, top + 66 * s]], gold, ol);
  p.ell(cx, top + 67 * s, 15 * s, 4.5 * s, gold, ol);
  p.poly([[cx - 22 * s, top + 72 * s], [cx + 22 * s, top + 72 * s], [cx + 24 * s, top + 100 * s], [cx - 24 * s, top + 100 * s]], "#5a3a22", ol);
  p.poly([[cx - 12 * s, top + 80 * s], [cx + 12 * s, top + 80 * s], [cx + 12 * s, top + 92 * s], [cx - 12 * s, top + 92 * s]], gold, ol * 0.6);
};
export const fxTrophy = (p) => trophyArt(p, 150, 205, 380);

const rr = (x0, y0, x1, y1, r) => rrect(x0, y0, x1, y1, r);
/** stadium scoreboard face (card 1000 x 640): o = { head, l, r, clock, flash } */
export const fxScore = (p, o) => {
  p.poly(rr(10, 10, 990, 630, 40), "#f4cf3a", 9);
  p.poly(rr(34, 34, 966, 606, 26), "#16203c", 5);
  p.poly(rr(56, 54, 944, 150, 16), "#0b1128", 0);
  const g = p.g;
  if (o.flash) { g.save(); g.globalAlpha = 0.35 * o.flash; p.poly(rr(34, 34, 966, 606, 26), "#f4cf3a", 0); g.restore(); }
  txt(p, o.head ?? "", 500, 104, o.head && o.head.length > 10 ? 62 : 80, "#ffd15a", 900);
  // team chips (o.cl / o.cr: colours; o.nl / o.nr: short names next to them)
  for (const [x, c, n] of [[250, o.cl ?? "#2fa35a", o.nl], [750, o.cr ?? "#d93b3b", o.nr]]) {
    p.ell(n ? x - 70 : x, 214, 40, 40, c, 6); p.ell(n ? x - 70 : x, 214, 22, 22, null, 3);
    if (n) txt(p, n, x + 40, 216, 64, "#ffffff", 900);
  }
  if (o.l == null) { // clock mode: a big game clock instead of the score
    p.poly(rr(170, 290, 830, 520, 24), "#0b1128", 0);
    txt(p, o.clock ?? "", 500, 410, 190, "#ffd15a", 900);
    return;
  }
  const sz = (s) => (String(s).length >= 3 ? 178 : 240);
  txt(p, String(o.l), 250, 388, sz(o.l), "#ffffff", 900);
  txt(p, String(o.r ?? 0), 750, 388, sz(o.r ?? 0), "#ffffff", 900);
  txt(p, "×", 500, 380, 110, "#8a93b0", 900);
  if (o.clock) { p.poly(rr(360, 512, 640, 586, 14), "#0b1128", 0); txt(p, o.clock, 500, 551, 54, "#ffd15a", 900); }
};

// ---------------- map: Africa + Madagascar (lon, lat) ----------------
const AFRICA = [[-5.8, 35.8], [-1, 35.3], [3, 36.8], [8.5, 36.9], [10.2, 37.2], [11, 36.8], [10.3, 34.2], [11.5, 33.1], [13.2, 32.9], [15.2, 32.3], [19, 30.3],
  [20.1, 32.1], [23, 32.6], [25, 31.6], [29.9, 31.2], [32.3, 31.3], [32.6, 29.9], [33.5, 27.5], [35.5, 24], [37.2, 21], [38.5, 18], [39.5, 15.5], [42.4, 12.6],
  [43.1, 11.6], [45, 10.4], [48, 11.2], [51.2, 11.8], [50.8, 9.5], [49.5, 6.5], [48, 4.5], [46, 2.5], [45.3, 2], [42.5, -0.4], [40.9, -2.3], [39.7, -4.1],
  [39.3, -6.8], [40.4, -10.5], [40.6, -14.5], [39.5, -16.5], [36.9, -17.9], [34.8, -19.8], [35.5, -22], [35.5, -24], [32.6, -25.9], [31, -29.9], [27.9, -33],
  [25.6, -34], [20, -34.8], [18.4, -34.1], [17.9, -32], [15, -27], [14.5, -22.9], [12, -18], [11.8, -16], [13, -12.5], [13.2, -8.8], [12.3, -6], [9.3, -1],
  [9, 0.5], [9.7, 4], [6, 4.3], [3.4, 6.4], [0, 5.6], [-4, 5.2], [-7.5, 4.4], [-13.2, 8.5], [-14.6, 10.6], [-17.4, 14.7], [-16, 18], [-17, 21], [-15, 24.5],
  [-14, 26], [-13, 27.5], [-9.6, 30.4], [-7.6, 33.6], [-6.8, 34]];
const MADA = [[49.25, -11.95], [49.7, -12.8], [50.1, -13.9], [50.3, -14.9], [50.5, -15.4], [49.8, -16.6], [49.4, -18.15], [48.9, -19.5], [48.4, -20.9],
  [48, -22.15], [47.5, -23.5], [47, -25], [46, -25.3], [45.1, -25.6], [44, -25], [43.65, -23.35], [43.3, -22], [43.8, -20.6], [44.3, -20.3], [44.45, -19],
  [44.1, -17.6], [44.5, -16.2], [46.3, -15.7], [47.1, -15.1], [47.9, -14.3], [48.3, -13.4], [48.9, -12.5]];
/** map card (700 x 960): k = Madagascar highlight 0..1, kA = "ÁFRICA" label 0..1, t = time (pulse) */
export const fxMap = (p, k = 0, kA = 0, t = 0, kY = 0) => {
  const X = (lon) => 92 + (lon + 18) * 7.2, Y = (lat) => 70 + (38 - lat) * 7.2;
  const P = (pts) => pts.map(([lo, la]) => [X(lo), Y(la)]);
  p.poly(rr(14, 14, 686, 946, 34), "#fbf3dc", 8);
  p.poly(rr(40, 40, 660, 750, 22), "#9fd6ea", 4);
  const g = p.g; g.save(); p.path(rr(40, 40, 660, 750, 22), true); g.clip();
  g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 3;
  for (let y = 70; y < 760; y += 46) for (let x = 60 + ((y / 46) % 2) * 40; x < 660; x += 90) { g.beginPath(); g.arc(x, y, 12, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
  g.restore();
  p.poly(crPts(P(AFRICA), true, 3), "#f2d27a", 6);
  p.clip(crPts(P(AFRICA), true, 3), () => { p.poly(crPts(P([[-18, 15], [52, 15], [52, -4], [-18, -4]]), true, 2), "#9bcf6a", 0); p.poly(crPts(P([[-18, -4], [52, -4], [52, -40], [-18, -40]]), true, 2), "#b8d77a", 0); });
  p.poly(crPts(P(AFRICA), true, 3), null, 6);
  if (kA > 0) { g.save(); g.globalAlpha = Math.min(1, kA * 1.5); txtOut(p, "ÁFRICA", X(17), Y(6), 64 * (0.7 + 0.3 * Math.min(1, kA)), "#ffffff", INK, 12); g.restore(); }
  // Madagascar: pulses red, grows a little
  const c = [X(46.9), Y(-19)], sc = 1 + 0.55 * k + 0.06 * k * Math.sin(t * 8);
  const mp = crPts(P(MADA), true, 3).map(([x, y]) => [c[0] + (x - c[0]) * sc, c[1] + (y - c[1]) * sc]);
  if (k > 0) { p.ell(c[0], c[1], 58 * sc, 80 * sc, `rgba(255,255,255,${0.55 * k})`, 0); }
  p.poly(mp, k > 0 ? "#e2453c" : "#f2d27a", 5);
  if (k > 0) {
    const pin = [c[0] + 6, c[1] - 18 - 120 * (1 - Math.min(1, k * 1.4)) ** 2];
    p.poly([[pin[0], pin[1] + 8], [pin[0] - 22, pin[1] - 40], [pin[0] + 22, pin[1] - 40]], "#c22f45", 5);
    p.ell(pin[0], pin[1] - 52, 30, 30, "#e2453c", 6); p.ell(pin[0], pin[1] - 52, 12, 12, "#ffffff", 0);
  }
  p.poly(rr(40, 40, 660, 750, 22), null, 4);
  // label under the map
  if (k > 0) { const s = 0.6 + 0.4 * Math.min(1, k * 1.3); txtOut(p, "MADAGASCAR", 350, 850, 80 * s, "#e2453c", INK, 14); }
  // the year, a red badge in the top-left of the sea
  if (kY > 0) {
    const s = 0.5 + 0.5 * Math.min(1, kY) + 0.12 * Math.sin(Math.min(1, kY) * Math.PI), g2 = p.g;
    g2.save(); g2.translate(178, 150); g2.rotate(-0.1); g2.scale(s, s);
    p.poly(rr(-118, -56, 118, 56, 22), "#c22f45", 6); txt(p, "2002", 0, 4, 84, "#ffffff", 900);
    g2.restore();
  }
};

/** tactics board on an easel (card 720 x 980): k 0..1 draws the plan (arrows to their own goal) */
export const fxTactic = (p, k = 1) => {
  p.poly(rr(16, 16, 704, 964, 26), "#d9dde3", 8);
  p.poly(rr(40, 40, 680, 940, 16), "#fbfbf7", 4);
  txt(p, "PLANO", 360, 112, 96, "#d42a2a", 900, "center", "'Comic Sans MS', 'Nunito Sans', sans-serif");
  p.stroke([[120, 160], [600, 160]], 8, "#d42a2a");
  // pitch, portrait: their own goal at the bottom
  const L = 110, R = 610, T = 210, B = 900, gr = "#2f8a4c";
  p.poly([[L, T], [R, T], [R, B], [L, B]], null, 0);
  const g = p.g; g.save(); g.strokeStyle = gr; g.lineWidth = 6; g.lineJoin = "round";
  g.strokeRect(L, T, R - L, B - T); g.beginPath(); g.moveTo(L, (T + B) / 2); g.lineTo(R, (T + B) / 2); g.stroke();
  g.beginPath(); g.arc(360, (T + B) / 2, 70, 0, Math.PI * 2); g.stroke();
  g.strokeRect(240, T, 240, 90); g.strokeRect(240, B - 90, 240, 90);
  g.lineWidth = 10; g.strokeRect(310, B - 6, 100, 26); g.strokeRect(310, T - 20, 100, 26);
  g.restore();
  // our players (X) around the centre circle, all facing their own goal
  const xs = [[250, 520], [470, 520], [360, 600], [200, 650], [520, 650], [360, 470]];
  for (const [x, y] of xs) { p.stroke([[x - 18, y - 18], [x + 18, y + 18]], 9, "#d42a2a"); p.stroke([[x + 18, y - 18], [x - 18, y + 18]], 9, "#d42a2a"); }
  // the arrows: drawn progressively
  const goal = [360, B - 10];
  xs.forEach(([x, y], i) => {
    const kk = Math.max(0, Math.min(1, k * 1.6 - i * 0.12));
    if (kk <= 0) return;
    const mid = [(x + goal[0]) / 2 + (x < 360 ? -40 : x > 360 ? 40 : 0), (y + goal[1]) / 2];
    const c = crPts([[x, y + 26], mid, goal], false, 10), n = Math.max(2, Math.round(c.length * kk)), part = c.slice(0, n);
    p.stroke(part, 7, "#1d3a8a");
    if (kk >= 1) { const a = part[part.length - 2], b = part[part.length - 1], ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      p.poly([[b[0] + Math.cos(ang) * 6, b[1] + Math.sin(ang) * 6], [b[0] + Math.cos(ang + 2.5) * 30, b[1] + Math.sin(ang + 2.5) * 30], [b[0] + Math.cos(ang - 2.5) * 30, b[1] + Math.sin(ang - 2.5) * 30]], "#1d3a8a", 0); }
  });
  if (k >= 0.9) { const s = Math.min(1, (k - 0.9) * 10);
    p.poly(rr(360 - 150 * s, B - 168 - 34 * s, 360 + 150 * s, B - 168 + 34 * s, 14), "#fff3b0", 4 * s);
    txt(p, "NOSSO GOL", 360, B - 166, 52 * s, "#d42a2a", 900, "center", "'Comic Sans MS', 'Nunito Sans', sans-serif"); }
};

/** stopwatch (card 720 x 900): sec = hand position, k = label pop */
export const fxWatch = (p, sec = 0, k = 1) => {
  const cx = 360, cy = 500, R = 270;
  p.poly(rr(320, 120, 400, 210, 14), "#c9ccd2", 6); p.ell(360, 112, 64, 34, "#d9dde3", 6);
  for (const sd of [-1, 1]) { const a = -Math.PI / 2 + sd * 0.75; p.ell(cx + Math.cos(a) * (R + 26), cy + Math.sin(a) * (R + 26), 30, 22, "#c9ccd2", 6, 0, 360, (a * 180) / Math.PI + 90); }
  p.ell(cx, cy, R + 34, R + 34, "#d9dde3", 9); p.ell(cx, cy, R, R, "#ffffff", 6);
  // the 36-second wedge
  const g = p.g, a0 = -Math.PI / 2, a1 = a0 + (36 / 60) * Math.PI * 2;
  g.save(); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R - 14, a0, a1); g.closePath(); g.fillStyle = "rgba(226,69,60,0.22)"; g.fill(); g.restore();
  for (let i = 0; i < 60; i++) { const a = a0 + (i / 60) * Math.PI * 2, r0 = i % 5 ? R - 26 : R - 46; p.stroke([[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * (R - 12), cy + Math.sin(a) * (R - 12)]], i % 5 ? 4 : 9, INK); }
  const ah = a0 + (sec / 60) * Math.PI * 2;
  p.stroke([[cx - Math.cos(ah) * 40, cy - Math.sin(ah) * 40], [cx + Math.cos(ah) * (R - 40), cy + Math.sin(ah) * (R - 40)]], 10, "#e2453c");
  p.ell(cx, cy, 20, 20, "#e2453c", 5);
  const s = 0.5 + 0.5 * Math.min(1, k);
  txtOut(p, "36s", cx, cy + 120, 120 * s, "#e2453c", INK, 12);
};

/** the morning-after newspaper (card 720 x 960) */
export const fxNews = (p) => {
  p.poly([[20, 20], [700, 30], [690, 940], [24, 930]], "#f4efe2", 7);
  txt(p, "O DIÁRIO", 360, 96, 84, INK, 900, "center", "Georgia, 'Times New Roman', serif");
  p.stroke([[60, 140], [660, 142]], 4, INK); p.stroke([[60, 152], [660, 154]], 2, INK);
  txt(p, "1º DE NOVEMBRO DE 2002", 360, 178, 30, "#4a4450", 700);
  txt(p, "149 × 0", 360, 300, 180, INK, 900);
  txt(p, "PLACAR HISTÓRICO!", 360, 420, 58, "#c22f45", 900);
  // photo: a goal stuffed with balls
  p.poly([[70, 470], [650, 470], [650, 720], [70, 720]], "#cfd6c8", 5);
  p.poly([[70, 640], [650, 640], [650, 720], [70, 720]], "#8fbf6a", 0);
  const g = p.g; g.save(); g.strokeStyle = "#ffffff"; g.lineWidth = 12; g.strokeRect(160, 520, 400, 160); g.restore();
  for (let i = 0; i < 46; i++) { const x = 180 + (i * 53) % 360 + 8 * Math.sin(i), y = 668 - Math.floor(i / 7) * 22 - 10 * Math.sin(i * 1.7); p.ell(x, y, 15, 15, "#ffffff", 3); p.ell(x - 3, y - 2, 5, 5, INK, 0); }
  p.poly([[70, 470], [650, 470], [650, 720], [70, 720]], null, 5);
  for (let c = 0; c < 3; c++) for (let i = 0; i < 7; i++) p.stroke([[70 + c * 200, 760 + i * 24], [240 + c * 200 - (i === 6 ? 60 : 0), 760 + i * 24]], 9, "#bdb6a6");
};

/** framed world-record plaque (card 720 x 900): crack 0..1 shatters the glass from (cx, cy) */
export const fxPlaque = (p, crack = 0) => {
  p.poly(rr(10, 10, 710, 890, 18), "#6e4a30", 8);
  p.poly(rr(50, 50, 670, 850, 10), "#1f3a2e", 5);
  txt(p, "RECORDE", 360, 150, 104, "#f4cf3a", 900); txt(p, "MUNDIAL", 360, 250, 78, "#f4cf3a", 900);
  p.stroke([[150, 310], [570, 310]], 5, "#c9a24a");
  txt(p, "MAIOR GOLEADA", 360, 370, 58, "#e9e2d3", 900); txt(p, "DO FUTEBOL", 360, 432, 58, "#e9e2d3", 900);
  // a little sepia team photo
  p.poly([[200, 500], [520, 500], [520, 760], [200, 760]], "#e8d2a8", 6);
  p.poly([[222, 522], [498, 522], [498, 738], [222, 738]], "#b8915e", 0);
  for (let i = 0; i < 4; i++) { const x = 262 + i * 66; p.ell(x, 600, 22, 25, "#8a6a42", 3); p.poly(rrect(x - 30, 628, x + 30, 738, 12), i % 2 ? "#6e5232" : "#7a5c38", 3); }
  // glass glare
  const g = p.g; g.save(); g.globalAlpha = 0.16; p.poly([[60, 60], [300, 60], [120, 840], [60, 840]], "#ffffff", 0); g.restore();
  if (crack > 0) {
    const cx = 420, cy = 330, k = Math.min(1, crack);
    for (let i = 0; i < 14; i++) {
      const a = i * 0.45 + 0.3 * Math.sin(i * 7.1), L = (180 + 260 * rnd(5, i)) * k, pts = [[cx, cy]];
      for (let j = 1; j <= 4; j++) pts.push([cx + Math.cos(a + 0.18 * Math.sin(i + j * 3)) * L * j / 4, cy + Math.sin(a + 0.18 * Math.cos(i * 2 + j)) * L * j / 4]);
      p.stroke(pts, 5, "rgba(255,255,255,0.9)"); p.stroke(pts, 2, "rgba(60,70,90,0.6)");
    }
    for (let r = 1; r <= 3; r++) { const pts = []; for (let i = 0; i <= 14; i++) { const a = i * 0.45 + 0.3 * Math.sin(i * 7.1), L = r * 55 * k * (0.8 + 0.3 * rnd(9, i + r * 20)); pts.push([cx + Math.cos(a) * L, cy + Math.sin(a) * L]); } p.stroke(pts, 4, "rgba(255,255,255,0.85)"); }
    p.ell(cx, cy, 14 * k, 14 * k, "#ffffff", 0);
  }
};

const SEPIA = { bg: "#c9a979", dark: "#5a4226", mid: "#8a6a42", light: "#e8d2a8", skin: "#d6b088", hair: "#3a2a1a" };
/** 1885 team photo (card 760 x 980), drawn with the cast in sepia; k = year stamp */
export const fx1885 = (p, k = 0) => {
  p.poly(rr(14, 14, 746, 966, 10), "#f2e6cc", 7);
  p.poly([[54, 54], [706, 54], [706, 760], [54, 760]], SEPIA.bg, 5);
  const g = p.g;
  p.clip([[54, 54], [706, 54], [706, 760], [54, 760]], () => {
    p.poly([[54, 560], [706, 560], [706, 760], [54, 760]], "#a88a5c", 0);
    const kit = { shirt: "#7a5c38", shorts: "#efe0c0", socks: "#5a4226", hoops: "#efe0c0", collar: "#efe0c0", longSleeve: true };
    const men = [[150, 0.5, "#3a2a1a", 1], [300, 0.5, "#2a1e12", 2], [450, 0.5, "#4a3420", 3], [600, 0.5, "#3a2a1a", 4], [225, 0.42, "#2a1e12", 5], [525, 0.42, "#4a3420", 6]];
    for (const [x, sc, m, seed] of men.slice(4).concat(men.slice(0, 4))) {
      g.save(); g.translate(x - 300 * sc, (sc < 0.5 ? 330 : 280) + 0 - 0 * sc); g.scale(sc, sc);
      bodyFront(p, { jacket: kit.shirt, pants: kit.shorts, boots: "#2a1e12", hat: "hair", hair: SEPIA.hair, skin: SEPIA.skin, moustache: m, kit }, { mode: "stand", expr: seed % 3 ? "stern" : "neutral", arms: seed === 2 ? "cross" : "hips", seed: seed * 7, light: rad(-120) });
      g.restore();
    }
    // the ball at their feet
    p.ell(380, 712, 34, 34, "#7a5c38", 5); p.stroke([[352, 700], [408, 724]], 4, SEPIA.light);
    // vignette
    const vg = g.createRadialGradient(380, 400, 200, 380, 400, 520); vg.addColorStop(0, "rgba(60,40,20,0)"); vg.addColorStop(1, "rgba(60,40,20,0.55)");
    g.fillStyle = vg; g.fillRect(54, 54, 652, 706);
  });
  p.poly([[54, 54], [706, 54], [706, 760], [54, 760]], null, 5);
  if (k > 0) { const s = 1 + 0.6 * (1 - Math.min(1, k)); g.save(); g.translate(380, 868); g.scale(s, s); g.rotate(-0.04); txt(p, "1885", 0, 0, 150, "#7a1f2e", 900, "center", "Georgia, 'Times New Roman', serif"); g.restore(); }
};

/** record book page (card 760 x 980); k 0..1 swings the cover open */
export const fxRecord = (p, k = 1) => {
  p.poly(rr(10, 30, 750, 970, 18), "#7a1f2e", 7);
  p.poly(rr(40, 50, 720, 950, 8), "#fbf3dc", 4);
  txt(p, "LIVRO DOS", 380, 136, 56, "#8a6a2a", 900); txt(p, "RECORDES", 380, 200, 70, "#8a6a2a", 900);
  p.stroke([[150, 250], [610, 250]], 5, "#c9b27a");
  p.ell(380, 360, 76, 76, "#e6b93a", 6); p.ell(380, 360, 56, 56, null, 3); txt(p, "★", 380, 364, 80, "#fff3c4", 900, "center", "sans-serif");
  txt(p, "149 × 0", 380, 540, 160, "#c22f45", 900);
  txt(p, "MAIOR PLACAR", 380, 668, 62, INK, 900); txt(p, "DA HISTÓRIA", 380, 734, 62, INK, 900); txt(p, "DO FUTEBOL", 380, 800, 62, INK, 900);
  txt(p, "MADAGASCAR · 2002", 380, 884, 40, "#6a5a4a", 900);
  if (k < 1) { // the cover, hinged on the left edge, foreshortened as it opens
    const w = 680 * Math.cos(Math.min(1, k) * Math.PI / 2);
    p.poly([[40, 40], [40 + w, 50 + 30 * k], [40 + w, 950 - 30 * k], [40, 960]], "#8a2535", 6);
    if (w > 200) { txt(p, "RECORDES", 40 + w / 2, 500, 70 * (w / 680), "#e6b93a", 900); }
  }
};

/** Scotland 1885 chalkboard (card 760 x 980): w = flag wave phase, k = "ESCÓCIA" label */
export const fxScot = (p, w = 0, k = 0, kn = 1) => {
  // saltire flag at the top
  const Wv = (x, y) => [x, y + 9 * Math.sin(x / 70 + w)];
  const R = []; for (let i = 0; i <= 12; i++) R.push(Wv(140 + 480 * i / 12, 40)); for (let i = 12; i >= 0; i--) R.push(Wv(140 + 480 * i / 12, 330));
  p.poly(R, "#1f5fb0", 6);
  p.clip(R, () => { p.stroke([Wv(140, 40), Wv(380, 185), Wv(620, 330)], 52, "#ffffff"); p.stroke([Wv(620, 40), Wv(380, 185), Wv(140, 330)], 52, "#ffffff"); });
  p.poly(R, null, 6);
  p.stroke([[132, 30], [132, 380]], 12, "#6e4a30");
  // chalkboard
  p.poly(rr(40, 390, 720, 900, 14), "#8a5a34", 7);
  p.poly(rr(70, 420, 690, 870, 6), "#2f3d34", 0);
  const g = p.g; g.save(); g.globalAlpha = 0.9;
  txt(p, "1885", 380, 490, 64, "#e9e6dc", 700, "center", "'Comic Sans MS', 'Nunito Sans', sans-serif");
  const s = 0.6 + 0.4 * Math.min(1, kn);
  txt(p, "36 × 0", 380, 650, 190 * s, "#f4f1e6", 700, "center", "'Comic Sans MS', 'Nunito Sans', sans-serif");
  p.stroke([[150, 760], [610, 770]], 5, "#e9e6dc");
  g.restore();
  if (k > 0) { const kk = Math.min(1, k); txtOut(p, "ESCÓCIA", 380, 940, 86 * (0.6 + 0.4 * kk), "#ffffff", INK, 14); }
};

/** rubber stamp (card 760 x 380): two lines. The words are shrunk to fit the inner frame (long ones like "PRA SEMPRE!" ran
 *  over it). bg: an optional backing colour (e.g. "#fbf6ea") for a stamp over busy print, which otherwise shows through the
 *  letters ("FAKE NEWS" on a front page read "FAK PANIC! EWS"). */
export const fxStamp2 = (p, l1 = "SUSPENSO", l2 = "", col = "#d42a2a", bg = "") => {
  const g = p.g; g.save(); g.globalAlpha = 0.92;
  if (bg) { g.fillStyle = bg; g.fillRect(24, 24, 712, 332); }
  const fit = (s, size, maxW) => { g.font = `900 ${size}px 'Nunito Sans', sans-serif`; const w = g.measureText(s).width; return w > maxW ? Math.floor((size * maxW) / w) : size; };
  g.strokeStyle = col; g.lineWidth = 18; g.lineJoin = "round"; g.strokeRect(24, 24, 712, 332); g.lineWidth = 6; g.strokeRect(46, 46, 668, 288);
  txt(p, l1, 380, l2 ? 150 : 192, fit(l1, l1.length >= 7 ? 116 : 150, 610), col, 900);
  if (l2) txt(p, l2, 380, 270, fit(l2, l2.length > 14 ? 46 : 76, 610), col, 900);
  g.restore();
};

/** ribbon banner (card 1000 x 320) */
export const fxRibbon = (p, s = "CAMPEÃO!", fill = "#f4cf3a", ink = "#1f6a3a") => {
  p.poly([[20, 90], [130, 90], [100, 160], [130, 230], [20, 230], [60, 160]], shade(fill, 0.75), 6);
  p.poly([[980, 90], [870, 90], [900, 160], [870, 230], [980, 230], [940, 160]], shade(fill, 0.75), 6);
  p.poly([[100, 50], [900, 50], [900, 270], [100, 270]], fill, 7);
  txt(p, s, 500, 164, s.length > 7 ? 124 : 150, ink, 900);
};

/** comic "?" (card 220 x 300) */
export const fxQ = (p, col = "#f4cf3a") => txtOut(p, "?", 110, 160, 260, col, INK, 16);
/** whistle blast text (card 600 x 280) */
export const fxPriii = (p, t = 0) => {
  const pts = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, r = i % 2 ? 110 : 150; pts.push([300 + Math.cos(a) * r * 1.8, 140 + Math.sin(a) * r * 0.8]); }
  p.poly(pts, "#fff3b0", 6);
  txtOut(p, "PRIII!", 300 + 3 * Math.sin(t * 60), 146, 120, "#e2453c", INK, 12);
};
/** "GOL CONTRA!" burst (card 960 x 400) */
export const fxGolContra = (p, t = 0) => {
  const pts = []; for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, r = i % 2 ? 125 : 168; pts.push([480 + Math.cos(a) * r * 2.6, 200 + Math.sin(a) * r * 1.0]); }
  p.poly(pts, "#e2453c", 7);
  txtOut(p, "GOL CONTRA!", 480 + 2 * Math.sin(t * 50), 206, 132, "#ffffff", INK, 16);
};
/** "GOL!" burst (card 700 x 360) */
export const fxGol = (p, t = 0) => {
  const pts = []; for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, r = i % 2 ? 120 : 165; pts.push([350 + Math.cos(a) * r * 1.9, 180 + Math.sin(a) * r * 0.95]); }
  p.poly(pts, "#f4cf3a", 7);
  txtOut(p, "GOL!", 350, 186, 170, "#ffffff", INK, 16);
};
/** popcorn bits flying up (card 400 x 400), t 0..1 */
export const fxPopcorn = (p, t = 0, seed = 2) => {
  for (let i = 0; i < 18; i++) {
    const a = -Math.PI / 2 + (rnd(seed, i) - 0.5) * 2.2, sp = 120 + 120 * rnd(seed, i + 40), x = 200 + Math.cos(a) * sp * t, y = 260 + Math.sin(a) * sp * t + 320 * t * t;
    const r = 13 + 6 * rnd(seed, i + 80);
    p.poly(crPts([[x - r, y], [x - r * 0.4, y - r * 0.9], [x + r * 0.5, y - r * 0.8], [x + r, y], [x + r * 0.3, y + r * 0.8], [x - r * 0.6, y + r * 0.7]], true, 3), "#fff6d6", 3);
  }
};
/** Madagascar flag (card 700 x 470): white hoist band, red over green; w = wave phase */
export const fxMGFlag = (p, w = 0) => {
  const Wv = (x, y) => [x, y + 10 * Math.sin(x / 90 + w)];
  const R = (x0, y0, x1, y1) => { const pts = []; for (let i = 0; i <= 12; i++) pts.push(Wv(x0 + (x1 - x0) * i / 12, y0)); for (let i = 12; i >= 0; i--) pts.push(Wv(x0 + (x1 - x0) * i / 12, y1)); return pts; };
  p.poly(R(240, 30, 680, 245), "#e2453c", 0); p.poly(R(240, 245, 680, 450), "#1f9a52", 0); p.poly(R(20, 30, 240, 450), "#ffffff", 0);
  p.poly(R(20, 30, 680, 450), null, 6);
};
/** soccer ball sprite (card 200 x 200), spin = rotation */
export const fxBall = (p, spin = 0) => {
  p.ell(100, 100, 84, 84, "#ffffff", 6);
  p.rot = [spin, 100, 100];
  const pent = (cx, cy, r, a0) => { const pts = []; for (let i = 0; i < 5; i++) { const a = a0 + (i / 5) * Math.PI * 2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return pts; };
  p.poly(pent(100, 100, 24, -Math.PI / 2), INK, 0);
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i / 5) * Math.PI * 2 + Math.PI / 5; p.clip(ellPts(100, 100, 84, 84), () => p.poly(pent(100 + Math.cos(a) * 74, 100 + Math.sin(a) * 74, 22, a + Math.PI), INK, 0)); }
  p.rot = null;
  p.ell(72, 70, 16, 10, "rgba(255,255,255,0.8)", 0, 0, 360, -30);
};
/** white cartoon "poof" (card 400 x 400), t 0..1 */
export const fxPoof = (p, t = 0) => {
  const k = Math.min(1, t), a = 1 - Math.max(0, (t - 0.55) / 0.45), g = p.g;
  g.save(); g.globalAlpha = Math.max(0, a);
  for (let i = 0; i < 9; i++) { const ang = i * 0.7 + 0.3, d = 30 + 105 * k, r = (58 - 22 * k) * (0.8 + 0.2 * (i % 3)); p.ell(200 + Math.cos(ang) * d, 200 + Math.sin(ang) * d * 0.8, r, r * 0.9, "#ffffff", 5); }
  p.ell(200, 200, 72 * (1 - 0.5 * k), 62 * (1 - 0.5 * k), "#ffffff", 5);
  g.restore();
};
/** four-point twinkle (card 200 x 200), k = size */
export const fxSpark = (p, k = 1) => {
  const pts = []; for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = (i % 2 ? 20 : 88) * k; pts.push([100 + Math.cos(a) * r, 100 + Math.sin(a) * r]); }
  p.poly(pts, "#fff6c8", 4);
};
/** blank cover sheet for the tactics board (card 720 x 980) */
export const fxSheet = (p) => { p.poly(rr(20, 20, 700, 960, 10), "#f2efe6", 6); p.stroke([[90, 300], [630, 300]], 6, "#d9d4c4"); p.stroke([[90, 420], [520, 420]], 6, "#d9d4c4"); txt(p, "?", 360, 640, 260, "#c9c2b0", 900); };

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
// ===================================================================================================================
// Extension for "O roubo da Mona Lisa" (appended after eiffel_ext.js in toonx.js, same module scope).
// The painting (a public-domain work, drawn here in the pen style), its frame and glass, calendars, the world's
// newspapers, the map to Florence, the Italian flag, a padlock, counters and a phone. Uses the Pen API above.
// ===================================================================================================================
FACE.yawn = FACE.yawn ?? { eye: ["squeeze", "squeeze"], brow: [-2, 1], mouth: "O" };
FACE.bored = FACE.bored ?? { eye: ["lid", "lid"], brow: [0, 0], mouth: "dash" };

/** the Mona Lisa itself, in a 540 x 780 design box at (x, y) scaled s; wink 0..1 closes her left eye */
const monaArt = (p, x = 0, y = 0, s = 1, wink = 0) => {
  const g = p.g; g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.rect(0, 0, 540, 780); g.clip();
  const gr = g.createLinearGradient(0, 0, 0, 780);
  gr.addColorStop(0, "#bcc6a2"); gr.addColorStop(0.32, "#95a787"); gr.addColorStop(0.56, "#74825f"); gr.addColorStop(1, "#4b4632");
  g.fillStyle = gr; g.fillRect(0, 0, 540, 780);
  g.fillStyle = "#86a398"; // far blue-green mountains, the left horizon higher than the right
  g.beginPath(); g.moveTo(0, 245); g.bezierCurveTo(50, 200, 120, 236, 178, 258); g.lineTo(178, 470); g.lineTo(0, 470); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(362, 300); g.bezierCurveTo(420, 262, 480, 300, 540, 266); g.lineTo(540, 470); g.lineTo(362, 470); g.closePath(); g.fill();
  g.fillStyle = "#cdd8c4"; g.fillRect(0, 258, 172, 8); g.fillRect(368, 318, 172, 7);
  g.fillStyle = "#7f7548"; // middle ground
  g.beginPath(); g.moveTo(0, 382); g.bezierCurveTo(70, 352, 130, 392, 188, 374); g.lineTo(188, 780); g.lineTo(0, 780); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(352, 402); g.bezierCurveTo(430, 374, 490, 410, 540, 394); g.lineTo(540, 780); g.lineTo(352, 780); g.closePath(); g.fill();
  g.lineCap = "round"; g.strokeStyle = "#d2b67c"; g.lineWidth = 8;
  g.beginPath(); g.moveTo(26, 476); g.bezierCurveTo(110, 444, 40, 410, 132, 392); g.stroke(); // the winding road
  g.strokeStyle = "#9a8658"; g.lineWidth = 6; g.beginPath(); g.arc(472, 446, 26, Math.PI, 0); g.stroke(); // the bridge
  // long dark hair falling to the shoulders (behind everything)
  p.poly(crPts([[270, 90], [204, 116], [180, 196], [176, 300], [160, 382], [146, 446], [204, 436], [224, 332], [232, 240], [270, 150], [308, 240], [316, 332], [336, 436], [394, 446], [380, 382], [364, 300], [360, 196], [336, 116]], true, 6), "#2b1d13", 4);
  // the dark dress, a pyramid
  p.poly(crPts([[206, 352], [148, 400], [108, 472], [80, 600], [60, 790], [480, 790], [462, 600], [432, 472], [392, 400], [334, 352]], true, 6), "#3b2b1b", 5);
  // the ochre sleeves with their folds
  p.poly(crPts([[88, 566], [150, 522], [240, 602], [330, 642], [420, 612], [474, 640], [474, 726], [380, 726], [280, 706], [160, 666], [84, 646]], true, 6), "#8d6c2e", 4);
  for (const [a, b] of [[[118, 584], [198, 644]], [[300, 664], [362, 694]], [[402, 644], [452, 694]], [[180, 560], [226, 612]]]) p.stroke([a, b], 3, "#5e4518");
  // neckline (skin) and the embroidered hem
  p.poly(crPts([[198, 372], [342, 372], [332, 420], [270, 442], [208, 420]], true, 6), "#e2b27b", 3);
  p.stroke(crPts([[194, 376], [270, 448], [346, 376]], false, 6), 4, "#a8843a");
  p.poly([[244, 296], [296, 296], [302, 378], [238, 378]], "#d8aa74", 3); // neck
  // the face: warm oval, soft shadow on her left
  p.ell(270, 212, 70, 90, "#eac18b", 4);
  g.save(); g.beginPath(); g.ellipse(270, 212, 68, 88, 0, 0, Math.PI * 2); g.clip();
  const fs = g.createLinearGradient(220, 0, 345, 0); fs.addColorStop(0, "rgba(255,240,210,0.25)"); fs.addColorStop(0.6, "rgba(120,80,40,0)"); fs.addColorStop(1, "rgba(110,70,35,0.35)");
  g.fillStyle = fs; g.fillRect(190, 110, 170, 210); g.restore();
  p.arc(270, 150, 66, 30, 200, 340, 2.5, "rgba(40,28,18,0.55)"); // the thin veil over the forehead
  const eye = (x, closed) => {
    if (closed) { p.arc(x, 206, 12, 7, 200, 340, 4, "#3a2616"); return; }
    p.ell(x, 206, 12, 6, "#f3e4c8", 2); p.ell(x + 3, 206, 5, 5.5, "#3a2616", 0); p.arc(x, 203, 13, 7, 200, 340, 3, "#5a3a20");
  };
  eye(242, false); eye(298, wink > 0.5);
  p.stroke([[272, 212], [277, 246], [266, 252]], 3, "#9a6a3e"); // nose
  p.stroke(crPts([[246, 272], [258, 276], [272, 277], [286, 274], [297, 267]], false, 6), 3.5, "#7a3e2a"); // the smile
  p.stroke([[297, 267], [302, 262]], 2.5, "#7a3e2a"); p.stroke([[243, 269], [247, 273]], 2.5, "#7a3e2a");
  // hands crossed in front, the right one over the left wrist
  p.poly(crPts([[226, 652], [300, 630], [372, 642], [374, 674], [300, 692], [232, 686]], true, 6), "#e6b982", 3);
  p.poly(crPts([[282, 642], [362, 620], [424, 632], [422, 662], [352, 678], [288, 672]], true, 6), "#efc58f", 3);
  for (let i = 0; i < 4; i++) p.stroke([[382 + i * 9, 632 + i * 2], [412 + i * 3, 648 + i * 4]], 2, "#b98a5a");
  g.fillStyle = "rgba(170,140,50,0.13)"; g.fillRect(0, 0, 540, 780); // old varnish
  g.restore();
  p.poly([[x, y], [x + 540 * s, y], [x + 540 * s, y + 780 * s], [x, y + 780 * s]], null, 5);
};
/** the bare poplar panel (540 x 780) */
export const fxMona = (p, wink = 0) => monaArt(p, 0, 0, 1, wink);
const goldFrame = (p, W, H, b) => {
  const g = p.g; g.save(); g.fillStyle = "#c99a3a"; g.beginPath(); g.rect(6, 6, W - 12, H - 12); g.rect(b, H - b, W - 2 * b, -(H - 2 * b)); g.fill("evenodd");
  g.strokeStyle = "#f2d27a"; g.lineWidth = 4; g.strokeRect(16, 16, W - 32, H - 32); g.strokeStyle = "#8a6420"; g.lineWidth = 5; g.strokeRect(b - 8, b - 8, W - 2 * b + 16, H - 2 * b + 16);
  g.restore();
  p.poly([[6, 6], [W - 6, 6], [W - 6, H - 6], [6, H - 6]], null, 6); p.poly([[b, b], [W - b, b], [W - b, H - b], [b, H - b]], null, 4);
};
/** the panel in its gilded frame (620 x 860) */
export const fxMonaF = (p, wink = 0) => { goldFrame(p, 620, 860, 40); monaArt(p, 40, 40, 1, wink); };
/** the empty frame left on the stairs (620 x 860) */
export const fxFrameEmpty = (p) => goldFrame(p, 620, 860, 40);
/** a pane of glass (620 x 860), drawn soft (kind "soft") */
export const fxGlass = (p) => {
  const g = p.g; g.fillStyle = "rgba(200,232,250,0.26)"; g.fillRect(10, 10, 600, 840);
  g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = 10; g.strokeRect(12, 12, 596, 836);
  g.lineCap = "round"; g.strokeStyle = "rgba(255,255,255,0.75)";
  for (const [x0, y0, x1, y1, w] of [[90, 330, 330, 90, 26], [150, 420, 420, 150, 12], [300, 800, 560, 540, 18]]) { g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
};
/** tear-off calendar page (400 x 460) */
export const fxCal = (p, top = "AGOSTO 1911", big = "21", sub = "SEGUNDA") => {
  p.poly(rr(20, 34, 380, 444, 24), "#fbf7ea", 7);
  p.poly(rr(20, 34, 380, 140, 24), "#c22f45", 7);
  for (const x of [110, 290]) { p.ell(x, 36, 16, 16, "#3a3440", 5); }
  txt(p, top, 200, 90, top.length > 10 ? 50 : 60, "#ffffff", 400, "center", head);
  txt(p, big, 200, 278, big.length > 3 ? 112 : 178, INK, 400, "center", head);
  if (sub) txt(p, sub, 200, 398, 50, "#c22f45", 400, "center", head);
};
const NEWS = [
  { mast: "LE JOURNAL", date: "PARIS — AOÛT 1911", h1: "LA JOCONDE", h2: "A DISPARU !", col: "#b8242c" },
  { mast: "THE DAILY GAZETTE", date: "NEW YORK — AUGUST 1911", h1: "MONA LISA", h2: "STOLEN!", col: "#1f2c52" },
  { mast: "LA GAZZETTA", date: "ROMA — AGOSTO 1911", h1: "RUBATA", h2: "LA GIOCONDA!", col: "#1f6a3a" },
  { mast: "O DIÁRIO", date: "RIO DE JANEIRO — AGOSTO 1911", h1: "ROUBARAM A", h2: "MONA LISA!", col: "#b8242c" },
];
/** the world's front pages (720 x 960), i = 0..3 */
export const fxNewsM = (p, i = 0) => {
  const N = NEWS[i % NEWS.length];
  p.poly([[18, 22], [702, 14], [706, 944], [14, 940]], "#f3ecdb", 7);
  txt(p, N.mast, 360, 92, N.mast.length > 12 ? 70 : 88, INK, 800, "center", serif);
  p.stroke([[50, 146], [670, 146]], 5, INK); p.stroke([[50, 158], [670, 158]], 2, INK);
  txt(p, N.date, 360, 186, 26, "#4a4450", 700, "center", type);
  txt(p, N.h1, 360, 270, 100, INK, 400, "center", head);
  txt(p, N.h2, 360, 378, 92, N.col, 400, "center", head);
  monaArt(p, 70, 452, 0.5, 0);
  textLines(p, 370, 470, 670, 15, 28, "#bdb6a6", 8);
};
/** map with the route Paris -> Florence (900 x 700); k draws the route */
export const fxItMap = (p, k = 0) => {
  p.poly(rr(16, 16, 884, 684, 18), "#bfe0f0", 6);
  p.poly(crPts([[40, 110], [250, 60], [470, 80], [700, 50], [870, 110], [880, 330], [700, 360], [600, 330], [520, 380], [430, 330], [300, 420], [160, 470], [50, 420]], true, 5), "#eadcb5", 5);
  p.poly(crPts([[520, 380], [600, 340], [650, 420], [720, 500], [800, 560], [840, 640], [780, 650], [730, 590], [660, 540], [590, 470], [540, 430]], true, 5), "#e8d4a6", 5); // the boot
  p.stroke(crPts([[430, 160], [520, 250], [600, 330]], false, 6), 3, "#c9b98e");
  const P = [270, 210], F = [610, 450];
  const pts = []; for (let i = 0; i <= 40; i++) { const s = i / 40; pts.push([P[0] + (F[0] - P[0]) * s, P[1] + (F[1] - P[1]) * s - 70 * Math.sin(Math.PI * s)]); }
  const n = Math.round(40 * Math.min(1, k));
  const g = p.g; g.save(); g.setLineDash([22, 16]); p.stroke(pts.slice(0, n + 1), 9, "#c22f45"); g.restore();
  p.ell(P[0], P[1], 16, 16, "#1f2c52", 5); p.ell(F[0], F[1], 16, 16, "#c22f45", 5);
  txt(p, "PARIS", P[0], P[1] + 54, 48, INK, 400, "center", head); txt(p, "FLORENÇA", F[0] - 30, F[1] + 56, 48, "#c22f45", 400, "center", head);
  if (k > 0 && k < 1.2) { const [x, y] = pts[Math.min(40, n)]; p.poly(rr(x - 34, y - 26, x + 34, y + 18, 8), "#2b2731", 4); p.ell(x - 18, y + 22, 9, 9, "#2b2731", 3); p.ell(x + 18, y + 22, 9, 9, "#2b2731", 3); p.poly(rr(x + 12, y - 44, x + 26, y - 24, 3), "#2b2731", 3); }
};
/** the Italian tricolour on a pole (450 x 320); w = wave phase */
export const fxFlagIT = (p, w = 0) => {
  p.stroke([[34, 20], [34, 312]], 12, "#7a5a3a"); p.ell(34, 18, 12, 12, "#e6c35a", 4);
  const cols = ["#2f9a4a", "#f4f1ea", "#d23a3a"], x0 = 44, x1 = 430, y0 = 34, y1 = 234;
  const yo = (x) => 12 * Math.sin((x - x0) * 0.018 + w) * ((x - x0) / (x1 - x0));
  for (let b = 0; b < 3; b++) {
    const a = x0 + ((x1 - x0) * b) / 3, c = x0 + ((x1 - x0) * (b + 1)) / 3, top = [], bot = [];
    for (let i = 0; i <= 8; i++) { const x = a + ((c - a) * i) / 8; top.push([x, y0 + yo(x)]); bot.unshift([x, y1 + yo(x)]); }
    p.poly([...top, ...bot], cols[b], 0);
  }
  const out = []; for (let i = 0; i <= 24; i++) { const x = x0 + ((x1 - x0) * i) / 24; out.push([x, y0 + yo(x)]); }
  for (let i = 24; i >= 0; i--) { const x = x0 + ((x1 - x0) * i) / 24; out.push([x, y1 + yo(x)]); }
  p.poly(out, null, 6);
};
/** padlock (300 x 380) */
export const fxLock = (p) => {
  p.arc(150, 150, 84, 100, 180, 360, 30, "#9aa0aa"); p.arc(150, 150, 84, 100, 180, 360, 6);
  p.poly(rr(40, 150, 260, 350, 26), "#e0b040", 7);
  p.ell(150, 228, 22, 22, INK, 0); p.poly([[140, 236], [160, 236], [168, 300], [132, 300]], INK, 0);
};
/** "7 MESES" counter (900 x 420) */
export const fxMonths = (p, n = 7) => {
  p.poly(rr(20, 30, 880, 390, 30), "#2b2731", 8);
  txt(p, String(n), 450, 168, 200, "#f4cf3a", 400, "center", head);
  txt(p, n === 1 ? "MÊS PRESO" : "MESES PRESO", 450, 322, 70, "#f3ead6", 400, "center", head);
};
/** a year counter (600 x 300) */
export const fxYear = (p, y = 1911) => {
  p.poly(rr(20, 24, 580, 276, 26), "#2b2731", 8);
  txt(p, String(y), 300, 152, 170, "#f4cf3a", 400, "center", head);
};
/** a phone seen from behind, held up to film (200 x 340); flash 0..1 */
export const fxPhoneCam = (p, flash = 0) => {
  p.poly(rr(30, 20, 170, 300, 26), "#23252e", 8);
  p.ell(70, 64, 16, 16, "#0f1a33", 4); p.ell(70, 64, 7, 7, "#3a5a9a", 0);
  p.ell(110, 60, 8, 8, flash > 0 ? "#fffbe6" : "#6a6a72", 2);
  if (flash > 0) { const g = p.g; g.save(); g.globalAlpha = Math.min(1, flash); const r = g.createRadialGradient(110, 60, 4, 110, 60, 90); r.addColorStop(0, "rgba(255,255,240,1)"); r.addColorStop(1, "rgba(255,255,240,0)"); g.fillStyle = r; g.fillRect(10, 0, 190, 160); g.restore(); }
  p.dot(36, 230, 30, INK); p.dot(36, 230, 23, "#eec39d"); p.dot(164, 230, 30, INK); p.dot(164, 230, 23, "#eec39d");
};
/** the copyist's canvas on the easel (540 x 780): primed canvas, the top half already painted, charcoal lines below */
export const fxMonaCopy = (p) => {
  p.poly([[8, 8], [532, 8], [532, 772], [8, 772]], "#efe8d8", 5);
  const g = p.g; g.save(); g.beginPath(); g.rect(10, 10, 520, 380); g.clip(); monaArt(p, 10, 10, 520 / 540, 0); g.restore();
  p.stroke(crPts([[150, 420], [120, 560], [96, 760]], false, 6), 3, "#5a5048"); p.stroke(crPts([[390, 420], [430, 560], [450, 760]], false, 6), 3, "#5a5048");
  p.stroke(crPts([[230, 640], [300, 628], [380, 640]], false, 6), 3, "#5a5048");
};
/** a phone seen from the front, filming the painting (200 x 340); flash 0..1 */
export const fxPhoneScreen = (p, flash = 0) => {
  p.poly(rr(30, 20, 170, 300, 24), "#23252e", 8);
  const g = p.g; g.save(); g.beginPath(); g.rect(42, 40, 116, 240); g.clip(); g.fillStyle = "#6a2a2e"; g.fillRect(42, 40, 116, 240); monaArt(p, 58, 70, 0.155, 0); g.restore();
  p.dot(36, 236, 30, INK); p.dot(36, 236, 23, "#eec39d"); p.dot(164, 236, 30, INK); p.dot(164, 236, 23, "#eec39d");
  if (flash > 0) { g.save(); g.globalAlpha = Math.min(1, flash); const r = g.createRadialGradient(100, 60, 4, 100, 60, 100); r.addColorStop(0, "rgba(255,255,240,1)"); r.addColorStop(1, "rgba(255,255,240,0)"); g.fillStyle = r; g.fillRect(0, 0, 200, 200); g.restore(); }
};
/** a camera-flash star (200 x 200), k 0..1 */
export const fxFlash = (p, k = 1) => {
  const g = p.g; g.save(); g.globalAlpha = Math.sin(Math.PI * Math.min(1, k));
  const r = g.createRadialGradient(100, 100, 2, 100, 100, 96); r.addColorStop(0, "rgba(255,255,250,1)"); r.addColorStop(0.35, "rgba(255,250,220,0.85)"); r.addColorStop(1, "rgba(255,250,220,0)");
  g.fillStyle = r; g.fillRect(0, 0, 200, 200);
  g.strokeStyle = "rgba(255,255,255,0.95)"; g.lineCap = "round"; g.lineWidth = 7;
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4; g.beginPath(); g.moveTo(100 - Math.cos(a) * 92, 100 - Math.sin(a) * 92); g.lineTo(100 + Math.cos(a) * 92, 100 + Math.sin(a) * 92); g.stroke(); }
  g.restore();
};
// ===================================================================================================================
// Extension for the Saturday films (appended after mona_ext.js in toonx.js, same module scope):
// "A taça do tri" (the trophy, the dog, the newspaper bundle, the crucible, a magnifier, a medal) and
// "A Guerra dos Mundos" (the 1930s radio, the microphone, the ON AIR light, the tripod, a bar chart, a comment bubble),
// plus front pages for both. Uses the Pen API above.
// ===================================================================================================================
const GOLD = "#e9b93c", GOLD_L = "#f9e08a", GOLD_D = "#a8781e";
/** the winged World Cup trophy (360 x 560); glow 0..1 adds a gleam */
const rimetArt = (p, x = 0, y = 0, s = 1, glow = 0) => {
  const g = p.g; g.save(); g.translate(x, y); g.scale(s, s);
  const gr = g.createLinearGradient(100, 0, 260, 0); gr.addColorStop(0, GOLD_D); gr.addColorStop(0.45, GOLD_L); gr.addColorStop(1, GOLD_D);
  // base: a blue stone plinth with a gold band
  p.poly([[100, 470], [260, 470], [272, 545], [88, 545]], "#2f4f9a", 5);
  p.poly([[96, 492], [264, 492], [266, 508], [94, 508]], GOLD, 3);
  // the column / the goddess's robe
  p.poly(crPts([[150, 472], [160, 400], [168, 330], [176, 300], [184, 300], [192, 330], [200, 400], [210, 472]], true, 6), gr, 4);
  // wings
  for (const sd of [-1, 1]) {
    const w = [[180 + sd * 12, 290], [180 + sd * 60, 250], [180 + sd * 92, 190], [180 + sd * 84, 236], [180 + sd * 70, 268], [180 + sd * 34, 312]];
    p.poly(crPts(w, true, 6), gr, 4);
    for (let i = 0; i < 3; i++) p.stroke([[180 + sd * (30 + i * 14), 300 - i * 14], [180 + sd * (58 + i * 12), 258 - i * 20]], 3, GOLD_D);
  }
  p.ell(180, 282, 15, 16, gr, 3); // head
  // arms raised, holding the cup
  for (const sd of [-1, 1]) p.stroke([[180 + sd * 10, 300], [180 + sd * 26, 236], [180 + sd * 30, 176]], 9, GOLD_D);
  // the octagonal cup
  p.poly([[104, 92], [256, 92], [244, 120], [222, 162], [138, 162], [116, 120]], gr, 5);
  p.poly([[100, 84], [260, 84], [256, 96], [104, 96]], GOLD_L, 4);
  p.stroke([[150, 100], [160, 156]], 4, "rgba(255,255,255,0.7)");
  if (glow > 0) { g.globalAlpha = Math.min(1, glow); for (const [sx, sy, r] of [[132, 110, 22], [232, 300, 16]]) { p.stroke([[sx - r, sy], [sx + r, sy]], 5, "#ffffff"); p.stroke([[sx, sy - r], [sx, sy + r]], 5, "#ffffff"); } g.globalAlpha = 1; }
  g.restore();
};
export const fxRimet = (p, glow = 0) => rimetArt(p, 0, 0, 1, glow);
/** a black-and-white mixed collie, side view facing right (420 x 320); wag 0..1, sniff 0..1 lowers the head */
export const fxDog = (p, wag = 0, sniff = 0) => {
  const g = p.g, hy = 140 + 50 * sniff, hx = 318 + 10 * sniff;
  const ta = -0.9 + 0.5 * Math.sin(wag * Math.PI * 2);
  p.stroke([[110, 170], [110 + Math.cos(ta) * 70 - 20, 170 + Math.sin(ta) * 70]], 18, INK); // tail
  p.stroke([[110, 170], [110 + Math.cos(ta) * 70 - 20, 170 + Math.sin(ta) * 70]], 11, "#1d1b22");
  for (const [x, w] of [[140, 1], [175, 1], [255, 1], [285, 1]]) { p.stroke([[x, 200], [x + 2, 278]], 17, INK); p.stroke([[x, 200], [x + 2, 278]], 11, "#1d1b22"); p.stroke([[x + 1, 256], [x + 2, 278]], 11, "#f4f1ea"); void w; }
  p.ell(212, 182, 112, 58, "#1d1b22", 6); // body
  p.ell(262, 204, 52, 34, "#f4f1ea", 0); // white chest
  p.stroke([[265, 160], [hx - 8, hy + 10]], 34, "#1d1b22"); // neck
  p.ell(hx, hy, 52, 44, "#1d1b22", 6); // head
  p.poly(crPts([[hx + 6, hy + 6], [hx + 72, hy + 18], [hx + 74, hy + 36], [hx + 30, hy + 42], [hx + 4, hy + 30]], true, 6), "#f4f1ea", 5); // white muzzle
  p.ell(hx + 74, hy + 20, 10, 8, INK, 0); // nose
  p.poly(crPts([[hx - 30, hy - 28], [hx - 8, hy - 40], [hx - 2, hy + 6], [hx - 26, hy + 14]], true, 5), "#2a2830", 4); // ear
  p.ell(hx + 22, hy - 8, 7, 8, "#ffffff", 0); p.ell(hx + 24, hy - 7, 4, 5, INK, 0); // eye
  p.arc(hx + 46, hy + 30, 14, 8, 20, 160, 4, INK); // smile
};
/** the bundle wrapped in newspaper and string (400 x 300); open 0..1 peels it to show the cup */
export const fxPackage = (p, open = 0) => {
  if (open > 0) rimetArt(p, 110, -10 - 30 * open, 0.5, open);
  p.poly(crPts([[40, 120 + 40 * open], [360, 110 + 40 * open], [372, 270], [28, 276]], true, 6), "#e9e4d6", 6);
  textLines(p, 70, 150 + 40 * open, 330, 4, 26, "#b9b2a2", 7);
  p.stroke([[200, 112 + 40 * open], [200, 272]], 5, "#8a6a3a"); p.stroke([[34, 196], [366, 190]], 5, "#8a6a3a");
};
const NEWS2 = [
  { mast: "THE DAILY GAZETTE", date: "LONDON — MARCH 1966", h1: "WORLD CUP", h2: "STOLEN!", col: "#b8242c", art: "cup" },
  { mast: "THE DAILY GAZETTE", date: "LONDON — MARCH 1966", h1: "FOUND", h2: "BY A DOG!", col: "#1f2c52", art: "dog" },
  { mast: "O DIÁRIO", date: "RIO DE JANEIRO — JUNHO 1970", h1: "BRASIL", h2: "É TRI!", col: "#1f8a3a", art: "cup" },
  { mast: "O DIÁRIO", date: "RIO DE JANEIRO — DEZEMBRO 1983", h1: "ROUBARAM", h2: "A TAÇA!", col: "#b8242c", art: "empty" },
  { mast: "THE DAILY GAZETTE", date: "NEW YORK — OCTOBER 31, 1938", h1: "RADIO WAR", h2: "PANIC!", col: "#b8242c", art: "tripod" },
  { mast: "THE MORNING POST", date: "NEW JERSEY — OCTOBER 31, 1938", h1: "MARTIANS", h2: "TERROR!", col: "#1f2c52", art: "radio" },
];
/** front pages for the Saturday films (720 x 960), i = 0..5 */
export const fxNewsS = (p, i = 0) => {
  const N = NEWS2[i % NEWS2.length];
  p.poly([[18, 22], [702, 14], [706, 944], [14, 940]], "#f3ecdb", 7);
  txt(p, N.mast, 360, 92, N.mast.length > 12 ? 66 : 88, INK, 800, "center", serif);
  p.stroke([[50, 146], [670, 146]], 5, INK); p.stroke([[50, 158], [670, 158]], 2, INK);
  txt(p, N.date, 360, 186, 26, "#4a4450", 700, "center", type);
  txt(p, N.h1, 360, 272, 104, INK, 400, "center", head);
  txt(p, N.h2, 360, 384, 96, N.col, 400, "center", head);
  p.poly([[60, 452], [380, 452], [380, 880], [60, 880]], "#e4dccb", 4);
  const g = p.g; g.save(); g.beginPath(); g.rect(62, 454, 316, 424); g.clip();
  if (N.art === "cup") rimetArt(p, 130, 470, 0.72);
  else if (N.art === "dog") { g.translate(20, 560); g.scale(0.82, 0.82); fxDog(p, 0.2, 0); }
  else if (N.art === "empty") { p.poly([[110, 860], [330, 860], [330, 820], [110, 820]], "#5a3a26", 4); p.poly([[120, 820], [320, 820], [320, 500], [120, 500]], "rgba(200,232,250,0.35)", 5); txt(p, "?", 220, 670, 160, "#b8242c", 400, "center", head); }
  else if (N.art === "tripod") { g.translate(40, 450); g.scale(0.5, 0.48); fxTripod(p, 0); }
  else if (N.art === "radio") { g.translate(80, 480); g.scale(0.62, 0.62); fxRadio(p, 1); }
  g.restore(); p.poly([[60, 452], [380, 452], [380, 880], [60, 880]], null, 4);
  textLines(p, 410, 470, 670, 15, 28, "#bdb6a6", 8);
};
/** magnifying glass (300 x 300) */
export const fxMagnifier = (p) => { p.stroke([[190, 190], [280, 280]], 30, INK); p.stroke([[190, 190], [280, 280]], 20, "#7a4a2a"); p.ell(130, 130, 100, 100, "rgba(200,232,250,0.55)", 12); p.arc(110, 110, 60, 60, 200, 280, 8, "#ffffff"); };
/** a medal on a ribbon (260 x 360) */
export const fxMedal = (p) => { p.poly([[70, 10], [190, 10], [160, 170], [100, 170]], "#c22f45", 5); p.poly([[112, 10], [148, 10], [140, 170], [120, 170]], "#f4f1ea", 0); p.ell(130, 250, 92, 92, GOLD, 7); p.ell(130, 250, 66, 66, GOLD_L, 3); txt(p, "★", 130, 256, 90, GOLD_D, 900); };
/** a crucible of molten gold on the fire (400 x 400); k 0..1 how much has melted */
export const fxCrucible = (p, k = 0) => {
  p.poly([[70, 140], [330, 140], [300, 330], [100, 330]], "#4a4a52", 7);
  const g = p.g, gr = g.createLinearGradient(0, 150, 0, 230); gr.addColorStop(0, "#fff1a8"); gr.addColorStop(1, "#f08a2c");
  p.poly([[82, 162 - 20 * k], [318, 162 - 20 * k], [312, 200], [88, 200]], gr, 0);
  if (k < 1) rimetArt(p, 140, 150 - 330 * (1 - k) - 40, 0.36 * (1 - 0.5 * k));
  for (let i = 0; i < 5; i++) { const x = 110 + i * 45; p.poly(crPts([[x - 24, 400], [x - 10, 352 - (i % 2) * 20], [x, 380], [x + 12, 340 - (i % 3) * 14], [x + 24, 400]], true, 5), i % 2 ? "#f4a03a" : "#e8542c", 0); }
};
/** a 1930s cathedral radio (440 x 480); on 0..1 lights the dial and sends sound waves */
export const fxRadio = (p, on = 1, t = 0) => {
  const g = p.g, gr = g.createLinearGradient(80, 0, 360, 0); gr.addColorStop(0, "#5a3420"); gr.addColorStop(0.5, "#9a6236"); gr.addColorStop(1, "#5a3420");
  p.poly(crPts([[90, 460], [90, 200], [120, 110], [220, 70], [320, 110], [350, 200], [350, 460]], true, 10), gr, 7);
  p.poly(crPts([[130, 330], [130, 200], [160, 140], [220, 118], [280, 140], [310, 200], [310, 330]], true, 8), "#c9a46a", 5);
  for (const x of [170, 205, 240, 275]) p.stroke([[x, 150 + Math.abs(x - 222) * 0.5], [x, 330]], 7, "#7a5230");
  p.poly(rr(150, 350, 290, 400, 10), on > 0 ? "#ffd75a" : "#8a7a5a", 4); p.stroke([[220, 356], [232, 394]], 4, "#b8242c");
  for (const x of [130, 310]) p.ell(x, 420, 18, 18, "#3a2414", 4);
  if (on > 0) { g.save(); g.globalAlpha = Math.min(1, on); for (let i = 0; i < 3; i++) { const r = 40 + ((t * 60 + i * 34) % 100); for (const sd of [-1, 1]) p.arc(220 + sd * 150, 200, r * 0.6, r, sd > 0 ? -60 : 120, sd > 0 ? 60 : 240, 6, "#f4f1ea"); } g.restore(); }
};
/** a vintage ribbon microphone on a stand (260 x 620) */
export const fxMic = (p) => {
  p.stroke([[130, 300], [130, 600]], 14, "#3a3a40"); p.poly(rr(60, 588, 200, 612, 8), "#3a3a40", 4);
  p.poly(rr(70, 40, 190, 300, 50), "#c9ccd4", 7);
  for (let y = 80; y < 280; y += 22) p.stroke([[86, y], [174, y]], 4, "#8a8e98");
  p.poly(rr(64, 150, 196, 190, 6), "#2a2a30", 3); txt(p, "NO AR", 130, 172, 28, "#f4cf3a", 400, "center", head);
};
/** the ON AIR light (600 x 200) */
export const fxOnAir = (p, on = 1) => { p.poly(rr(10, 20, 590, 180, 26), "#2a1414", 7); p.poly(rr(34, 40, 566, 160, 16), on ? "#e8302c" : "#5a2a2a", 3); txt(p, "NO AR", 300, 104, 96, on ? "#fff4e0" : "#8a5a5a", 400, "center", head); };
/** a Martian tripod (600 x 900); ray 0..1 fires the heat ray */
export const fxTripod = (p, ray = 0) => {
  const g = p.g;
  for (const [x0, x1, x2] of [[300, 120, 60], [300, 470, 540], [300, 300, 330]]) { p.stroke([[x0, 300], [x1, 600], [x2, 890]], 22, INK); p.stroke([[x0, 300], [x1, 600], [x2, 890]], 14, "#6a7a72"); p.ell(x1, 600, 18, 18, "#4a5a52", 4); }
  for (let i = 0; i < 3; i++) { const pts = []; for (let k = 0; k <= 8; k++) pts.push([220 + i * 80 + 20 * Math.sin(k * 0.9 + i), 300 + k * 26]); p.stroke(pts, 8, "#3a4a42"); }
  p.poly(crPts([[160, 300], [170, 210], [230, 150], [300, 136], [370, 150], [430, 210], [440, 300]], true, 8), "#8a9a92", 7);
  p.poly([[150, 296], [450, 296], [430, 330], [170, 330]], "#5a6a62", 5);
  p.ell(300, 232, 36, 30, "#e8302c", 5); p.ell(292, 224, 12, 10, "#ffd0c0", 0);
  if (ray > 0) { g.save(); g.globalAlpha = Math.min(1, ray); const gr = g.createLinearGradient(300, 260, 600, 0); gr.addColorStop(0, "rgba(255,240,180,1)"); gr.addColorStop(1, "rgba(255,120,60,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(320, 240); g.lineTo(600, 60); g.lineTo(600, 160); g.closePath(); g.fill(); g.restore(); }
};
/** bar chart (700 x 600): who was listening; k grows the bars */
export const fxChart = (p, k = 1) => {
  p.poly(rr(10, 10, 690, 590, 24), "#fbf7ea", 7);
  txt(p, "QUEM TAVA OUVINDO?", 350, 70, 54, INK, 400, "center", head);
  p.stroke([[80, 520], [640, 520]], 6, INK);
  const h1 = 340 * Math.min(1, k), h2 = 14 * Math.min(1, k * 1.5);
  p.poly([[120, 520 - h1], [300, 520 - h1], [300, 520], [120, 520]], "#3a6fd0", 5);
  p.poly([[400, 520 - h2], [580, 520 - h2], [580, 520], [400, 520]], "#d93b3b", 5);
  txt(p, "OUTROS PROGRAMAS", 210, 558, 30, "#3a6fd0", 400, "center", head);
  txt(p, "MARCIANOS", 490, 556, 34, "#d93b3b", 400, "center", head);
  if (k >= 1) p.arc(490, 500, 80, 40, 0, 360, 6, "#d93b3b");
};
/** comment bubble CTA (700 x 320) */
export const fxComment = (p, l1 = "E VOCÊ?", l2 = "COMENTA AÍ") => {
  p.poly(crPts([[40, 40], [660, 30], [672, 230], [260, 240], [150, 300], [170, 236], [36, 226]], true, 6), "#ffffff", 7);
  txt(p, l1, 350, 100, 72, INK, 400, "center", head); txt(p, l2, 350, 182, 64, "#d93b3b", 400, "center", head);
};
/** the Brazilian flag waving (450 x 320); w = wave phase */
export const fxFlagBR = (p, w = 0) => {
  p.stroke([[34, 20], [34, 312]], 12, "#7a5a3a");
  const x0 = 44, x1 = 430, y0 = 34, y1 = 234, yo = (x) => 12 * Math.sin((x - x0) * 0.018 + w) * ((x - x0) / (x1 - x0));
  const top = [], bot = []; for (let i = 0; i <= 16; i++) { const x = x0 + ((x1 - x0) * i) / 16; top.push([x, y0 + yo(x)]); bot.unshift([x, y1 + yo(x)]); }
  p.poly([...top, ...bot], "#1f9a4a", 6);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + yo(cx);
  p.poly([[x0 + 30, cy], [cx, y0 + 22 + yo(cx)], [x1 - 30, cy], [cx, y1 - 22 + yo(cx)]], "#f4d23a", 0);
  p.ell(cx, cy, 52, 52, "#2a3f8f", 0); p.arc(cx, cy + 30, 62, 40, 200, 340, 7, "#f4f1ea");
};
/** a ransom note in cut-out letters (720 x 520) */
export const fxRansom = (p) => {
  p.poly([[20, 30], [700, 18], [706, 500], [14, 508]], "#f6f1e2", 6);
  const word = "RESGATE", cols = ["#d93b3b", "#1f2c52", "#2fa35a", "#111111", "#c98a2a", "#6a3a8a", "#d93b3b"], fonts = [head, serif, type, head, serif, head, type];
  for (let i = 0; i < word.length; i++) { const x = 90 + i * 84, y = 220 + (i % 2 ? -14 : 12), g = p.g; g.save(); g.translate(x, y); g.rotate((i % 3 - 1) * 0.12); p.poly(rr(-38, -56, 38, 56, 4), i % 2 ? "#ffffff" : "#efe6c8", 3); txt(p, word[i], 0, 4, 84, cols[i], 400, "center", fonts[i]); g.restore(); }
  textLines(p, 90, 350, 640, 4, 34, "#c8c0ae", 8);
};
/** a jack-o'-lantern (360 x 340); k 0..1 lights it */
export const fxPumpkin = (p, k = 1) => {
  p.stroke([[180, 70], [190, 20]], 16, "#4a6a2a");
  for (const [x, rx] of [[110, 80], [250, 80], [180, 92]]) p.ell(x, 200, rx, 120, "#e8842c", 6);
  const col = k > 0 ? "#ffe28a" : "#3a1a0a";
  p.poly([[110, 170], [150, 130], [160, 185]], col, 4); p.poly([[250, 170], [210, 130], [200, 185]], col, 4);
  p.poly([[90, 230], [130, 250], [160, 236], [200, 252], [230, 236], [270, 230], [240, 290], [120, 290]], col, 4);
};
/** a phone showing the 1938 headline (220 x 380) */
export const fxPhoneNews = (p) => {
  p.poly(rr(20, 10, 200, 370, 26), "#23252e", 8);
  p.poly(rr(34, 40, 186, 330, 10), "#f3ecdb", 0);
  txt(p, "1938", 110, 70, 30, "#4a4450", 700, "center", type);
  txt(p, "PÂNICO", 110, 120, 42, INK, 400, "center", head); txt(p, "MARCIANO!", 110, 162, 30, "#b8242c", 400, "center", head);
  textLines(p, 48, 200, 172, 5, 22, "#bdb6a6", 6);
  p.dot(30, 250, 28, INK); p.dot(30, 250, 21, "#eec39d"); p.dot(190, 250, 28, INK); p.dot(190, 250, 21, "#eec39d");
};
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
