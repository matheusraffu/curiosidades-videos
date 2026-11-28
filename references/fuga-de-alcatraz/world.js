// The places of the Eiffel short, reused for "O roubo da Mona Lisa", the Saturday films and "A fuga de Alcatraz" (+ the cell's corridor and a sleeping lump) (+ louvre: gallery, service stairs, Peruggia's room). Each set builds its world once; story.js poses it per frame.
//   paris   the Champ de Mars with the Eiffel Tower (z -170), and a Haussmann street lined up with it (z 60..280):
//           a café terrace, a grand hotel entrance and a police station along it
//   salao   the hotel salon: panelled walls, chandelier, long meeting table, easel, window onto the tower
//   mesa    a wooden desk seen from above, for the paper things (newspaper, letter, map, certificate...)
//   cela    a prison cell (x 0) and Alcatraz island at night (x 300)
import * as THREE from "three";
import * as K from "./kit.js";
import { LOOK, LIGHTS } from "./src/lights.js";
import { Cast } from "./cast.js";
import { ctex, rng, grassHD, planksHD, cobbleHD, stoneHD } from "./src/paint.js";
import { Pen, INK } from "./src/toonx.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const smooth = (x) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };

LIGHTS.paris = { ...LIGHTS.day, fogNear: 260, fogFar: 1500, el: 40 };
LOOK.paris = LOOK.day;
K.GRADE_OF.paris = "day";
LIGHTS.parisG = { ...LIGHTS.golden, fogNear: 160, fogFar: 950, el: 12 };
LOOK.parisG = LOOK.golden;
K.GRADE_OF.parisG = "golden";
LIGHTS.room = { ...LIGHTS.day, fogNear: 60, fogFar: 400, lit: [1.5, 1.42, 1.28], shade: [0.42, 0.4, 0.46], lift: [0.08, 0.08, 0.12] };
LOOK.room = LOOK.day;
K.GRADE_OF.room = "day";
LIGHTS.cell = { ...LIGHTS.day, fogNear: 60, fogFar: 400, lit: [1.05, 1.12, 1.4], shade: [0.26, 0.28, 0.4], lift: [0.05, 0.06, 0.12] };
LOOK.cell = LOOK.day;
K.GRADE_OF.cell = "day";
LIGHTS.roomW = { ...LIGHTS.room, lit: [1.62, 1.4, 1.1], shade: [0.42, 0.36, 0.38], lift: [0.09, 0.07, 0.08] };
LOOK.roomW = LOOK.day;
K.GRADE_OF.roomW = "golden";

class SetBase {
  constructor(light) {
    this.scene = new THREE.Scene();
    this.root = new THREE.Group(); this.scene.add(this.root);
    this.sky = new K.Sky(this.root);
    this.rig = new K.Rig(this.root);
    this.cast = new Cast(this.root);
    this.light = light;
    this.clouds = null;
  }
  add(...o) { for (const x of o) this.root.add(x); return o[0]; }
  reset() {}
}

// ---------------------------------------------------------------- shared helpers
const penTex = (key, w, h, draw) => { const t = ctex(key, w, h, (g) => draw(new Pen(g))); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
const picture = (tex, w, h, o = {}) => K.mesh(new THREE.PlaneGeometry(w, h), K.lam("pic" + tex.uuid, { map: tex, alphaTest: 0.5, side: THREE.DoubleSide }), { cast: false, ...o });
const txt = (g, s, x, y, size, col, weight = 900, font = "'Nunito Sans', sans-serif", spacing = 0) => {
  g.save(); g.fillStyle = col; g.font = `${weight} ${size}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle";
  if (spacing) g.letterSpacing = spacing + "px";
  g.fillText(s, x, y); g.restore();
};

// ---------------------------------------------------------------- the Eiffel Tower (real metres, scaled by SC)
// One square lathe (4 faces) with a painted lattice face texture (legs, the big arch, the two platform friezes, X bracing
// above), alpha-tested so the sky shows through; platform decks, the top cabin, the campanile and the antenna are boxes.
export const SC = 0.52;
const PROF = [[0, 62.5], [10, 55.5], [20, 49.5], [30, 44.5], [40, 40.2], [50, 36.6], [57.6, 34.6], [70, 30.6], [85, 26.6], [100, 23], [115.7, 20.2],
  [140, 16.8], [170, 13.9], [200, 11.7], [230, 10.1], [255, 9.0], [276, 8.3]];
const halfW = (y) => {
  for (let i = 0; i < PROF.length - 1; i++) {
    const [y0, w0] = PROF[i], [y1, w1] = PROF[i + 1];
    if (y <= y1) { const k = (y - y0) / (y1 - y0); return w0 + (w1 - w0) * (k * k * (3 - 2 * k) * 0.35 + k * 0.65); }
  }
  return PROF[PROF.length - 1][1];
};
const TOWER_H = 276, BRONZE = "#8d6447", BRONZE_D = "#5c3e2e";
const latticeTex = () => ctex("eiffelLattice", 512, 4096, (g) => {
  g.clearRect(0, 0, 512, 4096);
  const PXH = 4096 / TOWER_H; // px per metre of height
  const Y = (y) => 4096 - y * PXH; // texture row of height y (v = 0 at the bottom)
  const X = (u) => u * 512;
  g.lineCap = "round"; g.lineJoin = "round";
  const line = (pts, w, c = BRONZE) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach(([u, y], i) => (i ? g.lineTo(X(u), Y(y)) : g.moveTo(X(u), Y(y)))); g.stroke(); };
  // a lattice band between u = a(y) .. b(y) for y in [y0, y1]: chords + X panels of ~panel metres
  const band = (a, b, y0, y1, panel = 7, chord = 7, brace = 3.2) => {
    const n = Math.max(2, Math.round((y1 - y0) / panel));
    for (let i = 0; i < n; i++) {
      const ya = y0 + ((y1 - y0) * i) / n, yb = y0 + ((y1 - y0) * (i + 1)) / n;
      const wa = halfW(ya) * 2, wb2 = halfW(yb) * 2; // face width in metres at both rows
      const ua0 = a(ya), ua1 = b(ya), ub0 = a(yb), ub1 = b(yb);
      const cols = Math.max(1, Math.round(((ua1 - ua0) * wa) / panel));
      for (let c = 0; c < cols; c++) {
        const p0 = ua0 + ((ua1 - ua0) * c) / cols, p1 = ua0 + ((ua1 - ua0) * (c + 1)) / cols;
        const q0 = ub0 + ((ub1 - ub0) * c) / cols, q1 = ub0 + ((ub1 - ub0) * (c + 1)) / cols;
        line([[p0, ya], [q1, yb]], brace); line([[p1, ya], [q0, yb]], brace);
      }
      line([[ua0, ya], [ua1, ya]], brace * 1.3);
      void wb2;
    }
    const steps = 40, L = [], R = [];
    for (let k = 0; k <= steps; k++) { const y = y0 + ((y1 - y0) * k) / steps; L.push([a(y), y]); R.push([b(y), y]); }
    line(L, chord); line(R, chord);
  };
  // legs (0 .. 57.6): two bands at the face edges, about 22 % of the face each
  const legW = (y) => 0.2 + 0.03 * (y / 57.6);
  band(() => 0.012, (y) => legW(y), 0, 57.6, 6.5, 9, 3.6);
  band((y) => 1 - legW(y), () => 0.988, 0, 57.6, 6.5, 9, 3.6);
  // the great arch between the legs, springing low on the legs, apex just under the first floor
  const arch = [];
  for (let k = 0; k <= 40; k++) { const s = k / 40, u = 0.21 + 0.58 * s, y = 4 + 37 * Math.sin(Math.PI * s) ** 0.75; arch.push([u, y]); }
  line(arch, 22, BRONZE); line(arch.map(([u, y]) => [u, y + 3.2]), 6);
  for (let k = 1; k < 12; k++) { const s = k / 12, u = 0.21 + 0.58 * s, y = 4 + 37 * Math.sin(Math.PI * s) ** 0.75; line([[u, y + 1.5], [u, 50.5]], 2.4); }
  // first-floor frieze (50.5 .. 57.6): solid band with a row of small arches cut out
  g.fillStyle = BRONZE; g.fillRect(0, Y(57.6), 512, Y(50.5) - Y(57.6));
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 18; i++) { const x = 14 + i * 27.4; g.beginPath(); g.moveTo(x, Y(51.3)); g.lineTo(x, Y(54.3)); g.arc(x + 9, Y(54.3), 9, Math.PI, 0); g.lineTo(x + 18, Y(51.3)); g.fill(); }
  g.globalCompositeOperation = "source-over";
  // between the floors: legs leaning in and meeting under the second floor
  const lw2 = (y) => 0.23 + 0.27 * smooth((y - 57.6) / (115.7 - 57.6)) ** 1.6;
  band(() => 0.012, (y) => lw2(y), 57.6, 110, 6.5, 8, 3.4);
  band((y) => 1 - lw2(y), () => 0.988, 57.6, 110, 6.5, 8, 3.4);
  line([[0.25, 60], [0.75, 100]], 3); line([[0.75, 60], [0.25, 100]], 3);
  // second-floor frieze (110 .. 115.7)
  g.fillStyle = BRONZE; g.fillRect(0, Y(115.7), 512, Y(110) - Y(115.7));
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 12; i++) { const x = 18 + i * 40; g.fillRect(x, Y(114.4), 22, Y(111.4) - Y(114.4)); }
  g.globalCompositeOperation = "source-over";
  // the upper shaft: one lattice band across the whole face
  band(() => 0.015, () => 0.985, 115.7, 276, 7.5, 7, 3.4);
  // a light horizontal frieze every so often
  for (const y of [160, 200, 240]) line([[0.0, y], [1.0, y]], 5);
});
const friezeTex = () => ctex("eiffelFrieze", 1024, 64, (g) => {
  g.fillStyle = BRONZE; g.fillRect(0, 0, 1024, 64);
  g.fillStyle = BRONZE_D; for (let i = 0; i < 40; i++) { const x = 6 + i * 25.5; g.beginPath(); g.moveTo(x, 54); g.lineTo(x, 26); g.arc(x + 8, 26, 8, Math.PI, 0); g.lineTo(x + 16, 54); g.fill(); }
  g.fillStyle = "#b08560"; g.fillRect(0, 0, 1024, 7);
});
export const eiffel = () => {
  const g = new THREE.Group();
  const pts = [];
  for (let y = 0; y <= TOWER_H + 1e-6; y += 3) pts.push(new THREE.Vector2(halfW(y) * Math.SQRT2 * SC, y * SC));
  let geo = new THREE.LatheGeometry(pts, 4, Math.PI / 4, Math.PI * 2);
  geo = geo.toNonIndexed(); geo.computeVertexNormals();
  const lt = latticeTex(); lt.wrapS = THREE.RepeatWrapping; lt.wrapT = THREE.ClampToEdgeWrapping; lt.repeat.set(4, 1); lt.anisotropy = 8;
  const shell = K.mesh(geo, K.lam("eiffelShell", { map: lt, alphaTest: 0.42, side: THREE.DoubleSide, color: "#ffffff" }), { cast: true, recv: false });
  g.add(shell);
  const fz = friezeTex(); fz.wrapS = THREE.RepeatWrapping;
  const deck = (y, hw, h, rep) => {
    const t = fz.clone(); t.needsUpdate = true; t.wrapS = THREE.RepeatWrapping; t.repeat.set(rep, 1);
    const side = K.lam("eiffelDeck" + y, { map: t }), top = K.col(BRONZE_D);
    g.add(K.mesh(B(2 * hw * SC, h * SC, 2 * hw * SC), [side, side, top, top, side, side], { y: y * SC }));
  };
  deck(57.6 - 1.2, halfW(57.6) + 2.2, 5.5, 3);
  deck(115.7 - 0.8, halfW(115.7) + 1.6, 4.0, 2);
  // top: cabin, campanile, antenna, flag
  const cab = K.col("#7a5640");
  g.add(K.mesh(B(18 * SC, 8 * SC, 18 * SC), cab, { y: (276 + 4) * SC }));
  for (let i = 0; i < 4; i++) { // dark window strip around the cabin
    const a = (i * Math.PI) / 2, s = 9.05 * SC;
    g.add(K.mesh(B(15 * SC, 2.2 * SC, 0.2), K.col("#2f2a3a"), { x: Math.sin(a) * s, y: 280.5 * SC, z: Math.cos(a) * s, ry: a, cast: false }));
  }
  g.add(K.mesh(B(10 * SC, 3 * SC, 10 * SC), K.col("#6b4a38"), { y: 285.5 * SC }));
  g.add(K.mesh(new THREE.CylinderGeometry(3.2 * SC, 4.6 * SC, 10 * SC, 8), cab, { y: 292 * SC }));
  g.add(K.mesh(new THREE.CylinderGeometry(0.55 * SC, 0.9 * SC, 18 * SC, 8), K.col("#4a3a32"), { y: 306 * SC }));
  g.top = (315 * SC);
  return g;
};
export const TOWER = { x: 0, z: -170 };

// ---------------------------------------------------------------- Paris props
const hausTex = (key, wm, floors, o = {}) => ctex("haus" + key, Math.round(wm * 36), Math.round((floors * 3.4 + 1.2) * 36), (g, r) => {
  const PX = 36, W = Math.round(wm * PX), H = Math.round((floors * 3.4 + 1.2) * PX), m = (v) => v * PX;
  const stone = o.stone ?? "#ead9bd", stoneD = "#d8c3a2";
  g.fillStyle = stone; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += m(0.42)) { g.fillStyle = "rgba(160,130,95,0.22)"; g.fillRect(0, y, W, 2); } // stone courses
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,250,240" : "150,120,90"},0.07)`; g.beginPath(); g.ellipse(r() * W, r() * H, m(0.4 + r()), m(0.3 + r() * 0.6), 0, 0, Math.PI * 2); g.fill(); }
  const nWin = Math.max(2, Math.round(wm / 2.6)), pitch = W / nWin;
  for (let f = 0; f < floors; f++) {
    const yTop = H - m(1.2) - (f + 1) * m(3.4), yBase = yTop + m(3.4);
    if (f === 0) { // ground floor: shop fronts / doors, rusticated
      g.fillStyle = stoneD; g.fillRect(0, yTop, W, m(3.4));
      for (let y = yTop; y < yBase; y += m(0.5)) { g.fillStyle = "rgba(120,95,70,0.35)"; g.fillRect(0, y, W, 3); }
      for (let i = 0; i < nWin; i++) {
        const cx = pitch * (i + 0.5), w = pitch * 0.62, h = m(2.7);
        const shop = o.shops && i % 2 === 0;
        g.fillStyle = shop ? (o.shopCol ?? "#2f4a3a") : "#3a2c26"; g.fillRect(cx - w / 2, yBase - h, w, h);
        g.fillStyle = shop ? "#c9e2ef" : "#6b4f3e"; g.fillRect(cx - w / 2 + 6, yBase - h + 6, w - 12, h - (shop ? 30 : 12));
        if (!shop) { g.fillStyle = "#8a6a52"; g.fillRect(cx - 2, yBase - h + 6, 4, h - 12); }
        g.strokeStyle = "#2a1e1a"; g.lineWidth = 3; g.strokeRect(cx - w / 2, yBase - h, w, h);
      }
      continue;
    }
    for (let i = 0; i < nWin; i++) { // tall French windows with iron balconies
      const cx = pitch * (i + 0.5), w = pitch * 0.42, h = m(2.2), y0 = yTop + m(0.55);
      g.fillStyle = "#cdbb9a"; g.fillRect(cx - w / 2 - 6, y0 - 8, w + 12, h + 12); // surround
      g.fillStyle = "#3d4a63"; g.fillRect(cx - w / 2, y0, w, h);
      g.fillStyle = "rgba(190,215,240,0.55)"; g.fillRect(cx - w / 2 + 4, y0 + 4, w / 2 - 6, h * 0.45);
      g.fillStyle = "#efe6d4"; g.fillRect(cx - 2, y0, 4, h); g.fillRect(cx - w / 2, y0 + h * 0.48, w, 4);
      g.fillStyle = "#cdbb9a"; g.fillRect(cx - w / 2 - 10, y0 - 22, w + 20, 14); // cornice over the window
      // balcony railing (every floor on the 2nd, the rest small)
      const full = f === 2 || f === floors - 1, rw = full ? pitch : w + 16, ry = y0 + h - m(0.75);
      g.strokeStyle = "#22252e"; g.lineWidth = 3;
      g.strokeRect(cx - rw / 2, ry, rw, m(0.75));
      for (let x = cx - rw / 2 + 6; x < cx + rw / 2; x += 9) { g.beginPath(); g.moveTo(x, ry); g.lineTo(x, ry + m(0.75)); g.stroke(); }
      if (full) { g.fillStyle = "#cdbb9a"; g.fillRect(cx - pitch / 2, ry + m(0.75), pitch, 8); }
    }
    g.fillStyle = "rgba(150,120,90,0.35)"; g.fillRect(0, yBase - 5, W, 5);
  }
  g.fillStyle = "#cdbb9a"; g.fillRect(0, H - m(1.2) - floors * m(3.4) - 2, W, m(0.6)); // top cornice
});
const slateTex = () => ctex("slate", 512, 512, (g, r) => {
  g.fillStyle = "#6f7d8e"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 18) for (let x = -(y / 18 % 2) * 12; x < 512; x += 24) {
    const v = 0.85 + r() * 0.25; g.fillStyle = `rgb(${Math.round(105 * v)},${Math.round(118 * v)},${Math.round(134 * v)})`; g.fillRect(x + 1, y + 1, 22, 16);
  }
});
/** a Haussmann block: facade facing +z (local), mansard roof with dormers and chimneys; origin at the ground centre */
export const haussmann = (o) => {
  const { w = 16, d = 12, floors = 6, key = "a", stone, shops = false, shopCol } = o;
  const g = new THREE.Group(), h = floors * 3.4 + 1.2;
  const face = K.lam("hf" + key, { map: hausTex(key, w, floors, { stone, shops, shopCol }) });
  const side = K.col(stone ?? "#ead9bd");
  g.add(K.mesh(B(w, h, d), [side, side, side, side, face, side], { y: h / 2 }));
  const slate = K.lam("slateM", { map: K.tex(slateTex(), w / 4, 1) });
  // mansard: a steep trapezoid prism
  const rh = 3.6, inset = 1.6;
  const shape = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(d / 2 - inset, rh), new THREE.Vector2(-d / 2 + inset, rh)]);
  const roof = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false }); roof.translate(0, 0, -w / 2); roof.rotateY(Math.PI / 2);
  g.add(K.mesh(roof, slate, { y: h }));
  const n = Math.max(2, Math.round(w / 2.6));
  for (let i = 0; i < n; i++) { // dormers on the front slope
    const x = -w / 2 + (w / n) * (i + 0.5);
    const dm = new THREE.Group(); dm.position.set(x, h + 1.1, d / 2 - 0.9);
    dm.add(K.mesh(B(1.1, 1.5, 0.8), K.col("#e3d2b4"), {}), K.mesh(B(0.7, 0.9, 0.1), K.col("#3d4a63"), { y: -0.1, z: 0.41, cast: false }));
    dm.add(K.mesh(new THREE.ConeGeometry(0.85, 0.6, 4, 1), slate, { y: 1.0, ry: Math.PI / 4, s: [1, 1, 0.75] }));
    g.add(dm);
  }
  for (const x of [-w * 0.3, w * 0.12, w * 0.38]) g.add(K.mesh(B(0.9, 2.2, 0.7), K.col("#c99a7a"), { x, y: h + rh + 0.4, z: -0.8 }));
  return g;
};
const planeTree = (h = 9, seed = 1) => {
  const g = new THREE.Group(), r = rng(seed);
  g.add(K.mesh(new THREE.CylinderGeometry(0.22, 0.32, h * 0.55, 8), K.col("#8a7a62"), { y: h * 0.27 }));
  const leaf = ["#5f8f45", "#6f9c4c", "#557f3e"];
  for (let i = 0; i < 7; i++) {
    const a = r() * Math.PI * 2, d = 1.2 + r() * 1.4;
    g.add(K.mesh(new THREE.SphereGeometry(1.8 + r() * 1.0, 14, 10), K.col(leaf[i % 3]), { x: Math.cos(a) * d, y: h * 0.62 + r() * h * 0.25, z: Math.sin(a) * d }));
  }
  return g;
};
const cafeTable = () => {
  const g = new THREE.Group();
  g.add(K.mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 20), K.col("#e9e4da"), { y: 0.74 }));
  g.add(K.mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 8), K.col("#2a2a30"), { y: 0.37 }));
  g.add(K.mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 16), K.col("#2a2a30"), { y: 0.015 }));
  return g;
};
const bistroChair = () => {
  const g = new THREE.Group(), cane = K.col("#b8874e"), seat = K.col("#c23a32");
  g.add(K.mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.05, 14), seat, { y: 0.46 }));
  for (const [x, z] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) g.add(K.mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.46, 6), cane, { x, y: 0.23, z }));
  g.add(K.mesh(new THREE.TorusGeometry(0.19, 0.02, 6, 18, Math.PI), cane, { y: 0.72, z: -0.17, rx: 0 }));
  return g;
};

// ---------------------------------------------------------------- 1. Paris
export const STREET = { z0: 70, z1: 290 }; // the street runs along z at x = 0, toward the tower
export const CAFE = { x: 7.2, z: 118 };      // terrace on the east sidewalk, facing west (-x)
export const HOTEL = { x: -9.6, z: 176 };    // grand entrance on the west side, facing east (+x)
export const POLICE = { x: 9.6, z: 214 };    // police station door on the east side, facing west
export class Paris extends SetBase {
  constructor() {
    super("paris");
    // ground: lawn (Champ de Mars) + gravel alleys, then the street
    const lawn = K.lam("pLawn", { map: K.tex(grassHD(), 60, 60), color: "#9fcf6a" });
    this.add(K.mesh(new THREE.PlaneGeometry(1600, 1600), K.col("#9aa86a"), { rx: -Math.PI / 2, y: -0.05, cast: false }));
    this.add(K.mesh(new THREE.PlaneGeometry(120, 330), lawn, { rx: -Math.PI / 2, z: -40, cast: false }));
    const gravel = K.col("#e2cfa8");
    this.add(K.mesh(new THREE.PlaneGeometry(16, 274), gravel, { rx: -Math.PI / 2, y: 0.01, z: -68, cast: false })); // ends at z 69: under the street it was coplanar with the cobbles (z-fighting stripes)
    for (const x of [-38, 38]) this.add(K.mesh(new THREE.PlaneGeometry(8, 330), gravel, { rx: -Math.PI / 2, y: 0.01, x, z: -40, cast: false }));
    this.add(K.mesh(new THREE.PlaneGeometry(160, 120), gravel, { rx: -Math.PI / 2, y: 0.008, z: -170, cast: false })); // under the tower
    // the tower
    this.tower = eiffel(); this.tower.position.set(TOWER.x, 0, TOWER.z); this.add(this.tower);
    // plane trees along the lawn
    for (const x of [-48, -30, 30, 48]) for (let z = -110; z <= 50; z += 13) { const t = planeTree(9 + ((z * 7 + x) % 3), (z + 400) * 3 + x); t.position.set(x, 0, z); this.add(t); }
    // the street: cobbles, kerbs, sidewalks
    const cob = K.lam("pCob", { map: K.tex(cobbleHD(), 3, 40), color: "#c9c2b8" });
    const len = STREET.z1 - STREET.z0, zc = (STREET.z0 + STREET.z1) / 2;
    this.add(K.mesh(new THREE.PlaneGeometry(12, len), cob, { rx: -Math.PI / 2, y: 0.01, z: zc, cast: false }));
    for (const s of [-1, 1]) {
      this.add(K.mesh(B(3.6, 0.16, len), K.col("#d6d0c4"), { x: s * 7.8, y: 0.08, z: zc }));
      for (let z = STREET.z0 + 8; z < STREET.z1; z += 16) { const l = K.streetlight(); l.position.set(s * 6.3, 0.16, z); l.rotation.y = s > 0 ? Math.PI : 0; this.add(l); }
    }
    // building rows: west (x -9.6, facing +x) and east (x +9.6, facing -x)
    const stones = ["#ecdcc0", "#e6d3b5", "#efe2c9", "#e3cfaf"];
    let k = 0;
    for (const s of [-1, 1]) for (let z = STREET.z0 + 8; z < STREET.z1; z += 16.5) {
      const skip = (s < 0 && Math.abs(z - HOTEL.z) < 12) || (s > 0 && Math.abs(z - POLICE.z) < 9);
      if (skip) continue;
      const b = haussmann({ w: 16.2, d: 14, floors: 6, key: "row" + (k % 4) + (s > 0 && Math.abs(z - CAFE.z) < 9 ? "cafe" : ""), stone: stones[k % 4], shops: true, shopCol: ["#2f4a3a", "#6a2f2f", "#2f3f6a"][k % 3] });
      b.position.set(s * (9.6 + 7), 0, z); b.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2; this.add(b); k++;
    }
    // the café: awning + terrace
    const awn = penTex("awning", 512, 128, (p) => { const g = p.g; for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#f3ede2" : "#b8322a"; g.fillRect(i * 32, 0, 32, 100); }
      for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#f3ede2" : "#b8322a"; g.beginPath(); g.arc(i * 32 + 16, 100, 16, 0, Math.PI); g.fill(); } });
    const aw = K.mesh(new THREE.PlaneGeometry(12, 2.6), K.lam("awnM", { map: awn, alphaTest: 0.5, side: THREE.DoubleSide }), { x: CAFE.x + 0.95, y: 3.25, z: CAFE.z, ry: -Math.PI / 2, rx: 0 });
    aw.rotation.order = "YXZ"; aw.rotation.x = -0.55; this.add(aw);
    const sign = picture(penTex("cafeSign", 512, 96, (p) => { const g = p.g; g.fillStyle = "#1f3a2c"; g.fillRect(0, 0, 512, 96); g.strokeStyle = "#e6c35a"; g.lineWidth = 6; g.strokeRect(6, 6, 500, 84); txt(g, "CAFÉ DU MARCHÉ", 256, 50, 54, "#f2d27a", 900, "Gelasio, serif", 2); }), 6.4, 1.2);
    sign.position.set(CAFE.x + 2.45, 4.75, CAFE.z); sign.rotation.y = -Math.PI / 2; this.add(sign);
    for (const [dx, dz] of [[-0.9, -3.6], [-1.6, -0.8], [-0.9, 2.2], [-2.2, 4.4], [-1.0, 5.2]]) {
      const t = cafeTable(); t.position.set(CAFE.x + dx, 0.16, CAFE.z + dz); this.add(t);
      for (const [cx, cz, ry] of [[0.55, 0, -Math.PI / 2], [-0.55, 0, Math.PI / 2]]) { const c = bistroChair(); c.position.set(CAFE.x + dx + cx, 0.16, CAFE.z + dz + cz); c.rotation.y = ry; this.add(c); }
    }
    // the grand hotel (west side): a colonnaded block, steps, red carpet, sign
    const hotel = new THREE.Group(); hotel.position.set(HOTEL.x - 7, 0, HOTEL.z); hotel.rotation.y = Math.PI / 2; this.add(hotel);
    const hb = haussmann({ w: 24, d: 14, floors: 6, key: "hotel", stone: "#f1e6d2" }); hotel.add(hb);
    for (let i = 0; i < 8; i++) {
      const x = -10.5 + i * 3;
      hotel.add(K.mesh(new THREE.CylinderGeometry(0.42, 0.48, 9.6, 14), K.col("#f6eedd"), { x, y: 3.4 + 4.8, z: 7.5 }));
      hotel.add(K.mesh(B(1.2, 0.5, 1.2), K.col("#e8dcc4"), { x, y: 3.4 + 0.25, z: 7.5 }), K.mesh(B(1.2, 0.5, 1.2), K.col("#e8dcc4"), { x, y: 13.25, z: 7.5 }));
    }
    hotel.add(K.mesh(B(25, 0.9, 2.2), K.col("#efe3cc"), { y: 13.9, z: 7.4 }));
    hotel.add(K.mesh(B(25, 3.4, 1.6), K.col("#e4d6bc"), { y: 1.7, z: 7.6 })); // arcade base
    for (let i = 0; i < 5; i++) hotel.add(K.mesh(B(2.2, 2.7, 0.2), K.col("#3a2a24"), { x: -8 + i * 4, y: 1.45, z: 8.42, cast: false }));
    hotel.add(K.mesh(B(3.2, 3.0, 0.2), K.col("#6b4a2e"), { x: 0, y: 1.5, z: 8.45, cast: false })); // main door
    hotel.add(K.mesh(B(3.4, 0.05, 6), K.col("#b0242c"), { y: 0.2, z: 11.3, cast: false })); // red carpet across the sidewalk
    for (let i = 0; i < 3; i++) hotel.add(K.mesh(B(6, 0.16, 0.6), K.col("#e8e0d0"), { y: 0.08 + i * 0.16, z: 8.9 - i * 0.6 }));
    const hs = picture(penTex("hotelSign", 768, 128, (p) => { const g = p.g; g.clearRect(0, 0, 768, 128); txt(g, "GRAND HÔTEL", 384, 66, 92, "#c9a24a", 900, "Gelasio, serif", 10); }), 8.4, 1.4);
    hs.position.set(0, 12.1, 8.31); hotel.add(hs);
    for (const x of [-2.2, 2.2]) { const lp = K.streetlight(); lp.scale.setScalar(0.6); lp.position.set(x, 0.3, 9.3); lp.rotation.y = x < 0 ? Math.PI : 0; hotel.add(lp); }
    // the police station (east side)
    const pol = new THREE.Group(); pol.position.set(POLICE.x + 7, 0, POLICE.z); pol.rotation.y = -Math.PI / 2; this.add(pol);
    pol.add(haussmann({ w: 14, d: 14, floors: 5, key: "police", stone: "#e2d6c2" }));
    pol.add(K.mesh(B(2.4, 3.2, 0.25), K.col("#2c3f73"), { y: 1.6, z: 7.1, cast: false }));
    pol.add(K.mesh(B(2.8, 0.3, 0.6), K.col("#d8ccb6"), { y: 3.35, z: 7.2 }));
    const ps = picture(penTex("policeSign", 512, 128, (p) => { const g = p.g; g.fillStyle = "#2c3f73"; g.fillRect(0, 0, 512, 128); g.strokeStyle = "#ffffff"; g.lineWidth = 6; g.strokeRect(8, 8, 496, 112); txt(g, "POLICE", 256, 68, 84, "#ffffff", 900, "'Nunito Sans', sans-serif", 12); }), 3.6, 0.9);
    ps.position.set(0, 4.15, 7.15); pol.add(ps);
    const lamp = new THREE.Group(); lamp.position.set(1.8, 3.6, 7.6); lamp.add(K.mesh(B(0.5, 0.6, 0.5), K.col("#2c3f73"), {}), K.mesh(B(0.36, 0.4, 0.52), K.glow(4.5, 4.2, 6), { cast: false }));
    pol.add(lamp);
    // a far skyline ring so the horizon is Paris, not empty fields
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2, R = 420, x = Math.cos(a) * R, z = Math.sin(a) * R - 60;
      const b = haussmann({ w: 60, d: 20, floors: 6, key: "far" + (i % 3), stone: stones[i % 4] }); b.position.set(x, 0, z); b.lookAt(0, 0, -60); this.add(b);
    }
  }
}

// ---------------------------------------------------------------- 2. the hotel salon
export const EASEL = { x: -3.1, y: 1.75, z: -2.3, w: 1.45, h: 1.95 };
export const WINDOW_VIEW = { x: 3.2, y: 2.6, z: -5.85, w: 2.0, h: 3.0 };
export class Salao extends SetBase {
  constructor() {
    super("roomW");
    const floor = ctex("parquet", 512, 512, (g, r) => {
      for (let y = 0; y < 512; y += 32) for (let x = 0; x < 512; x += 64) {
        const off = (y / 32) % 2 ? 32 : 0, v = 0.85 + r() * 0.25;
        g.fillStyle = `rgb(${Math.round(176 * v)},${Math.round(116 * v)},${Math.round(70 * v)})`; g.fillRect(x + off, y, 63, 31);
        g.fillStyle = "rgba(60,30,15,0.35)"; g.fillRect(x + off, y + 30, 64, 2); g.fillRect(x + off + 62, y, 2, 32);
      }
    });
    this.add(K.mesh(new THREE.PlaneGeometry(16, 14), K.lam("salFloor", { map: K.tex(floor, 4, 3.5) }), { rx: -Math.PI / 2, cast: false }));
    const panel = ctex("salPanel", 512, 512, (g) => {
      g.fillStyle = "#f1e4c8"; g.fillRect(0, 0, 512, 512);
      g.strokeStyle = "#c9a24a"; g.lineWidth = 8; g.strokeRect(46, 40, 420, 430);
      g.lineWidth = 3; g.strokeRect(66, 60, 380, 390);
      g.fillStyle = "rgba(201,162,74,0.5)"; for (const [x, y] of [[66, 60], [446, 60], [66, 450], [446, 450]]) { g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.fill(); }
    });
    const wall = K.lam("salWall", { map: K.tex(panel, 6, 2) }), wallS = K.lam("salWallS", { map: K.tex(panel, 5, 2) });
    const H = 5.2;
    this.add(K.mesh(B(16, H, 0.3), wall, { y: H / 2, z: -6.1, cast: false }));
    for (const s of [-1, 1]) this.add(K.mesh(B(0.3, H, 14), wallS, { x: s * 8, y: H / 2, cast: false }));
    this.add(K.mesh(B(16, 0.5, 0.42), K.col("#c9a24a"), { y: H - 0.25, z: -5.9, cast: false })); // cornice
    this.add(K.mesh(B(16, 0.32, 0.36), K.col("#8a5a3a"), { y: 0.16, z: -5.9, cast: false })); // skirting
    // tall windows with red drapes; the right one looks out at the tower (a painted view card)
    const view = penTex("towerView", 400, 600, (p) => {
      const g = p.g, gr = g.createLinearGradient(0, 0, 0, 600); gr.addColorStop(0, "#f7c98a"); gr.addColorStop(0.6, "#f2a77a"); gr.addColorStop(1, "#e9c3a4");
      g.fillStyle = gr; g.fillRect(0, 0, 400, 600);
      g.fillStyle = "#c4a6b2"; for (let i = 0; i < 9; i++) g.fillRect(i * 46, 470 - (i % 3) * 16, 44, 140);
      g.fillStyle = "#6b4a3a"; g.beginPath(); g.moveTo(150, 520); g.quadraticCurveTo(190, 330, 196, 90); g.lineTo(204, 90); g.quadraticCurveTo(210, 330, 250, 520); g.closePath(); g.fill();
      g.fillRect(168, 410, 64, 10); g.fillRect(183, 300, 34, 8); g.fillRect(197, 60, 6, 36);
      g.fillStyle = "#f2a77a"; g.beginPath(); g.ellipse(200, 520, 30, 60, 0, Math.PI, 0); g.fill();
    });
    const wv = picture(view, WINDOW_VIEW.w, WINDOW_VIEW.h); wv.position.set(WINDOW_VIEW.x, WINDOW_VIEW.y, WINDOW_VIEW.z); this.add(wv);
    for (const x of [-3.2, WINDOW_VIEW.x]) {
      if (x !== WINDOW_VIEW.x) { const v2 = picture(view, 2.0, 3.0); v2.position.set(x, 2.6, -5.85); v2.scale.x = -1; this.add(v2); }
      this.add(K.mesh(B(2.3, 0.18, 0.2), K.col("#e8d6b0"), { x, y: 4.15, z: -5.8 }), K.mesh(B(2.3, 0.18, 0.2), K.col("#e8d6b0"), { x, y: 1.05, z: -5.8 }));
      this.add(K.mesh(B(0.08, 3.0, 0.08), K.col("#e8d6b0"), { x, y: 2.6, z: -5.78, cast: false }));
      for (const s of [-1, 1]) {
        const drape = K.mesh(new THREE.CylinderGeometry(0.34, 0.5, 4.3, 12, 1, false, 0, Math.PI), K.col("#a8242c"), { x: x + s * 1.35, y: 2.45, z: -5.72, ry: Math.PI });
        this.add(drape);
      }
      this.add(K.mesh(B(3.3, 0.5, 0.3), K.col("#8f1d24"), { x, y: 4.55, z: -5.7 }));
    }
    // a big gilded mirror between the windows
    this.add(K.mesh(B(1.4, 2.4, 0.08), K.col("#c9a24a"), { x: 0, y: 2.7, z: -5.92 }), K.mesh(B(1.15, 2.1, 0.05), K.lam("mirror", { color: "#cfd8df" }), { x: 0, y: 2.7, z: -5.86, cast: false }));
    // the chandelier
    const ch = new THREE.Group(); ch.position.set(0, 4.0, -1.6);
    ch.add(K.mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6), K.col("#c9a24a"), { y: 0.6 }));
    ch.add(K.mesh(new THREE.TorusGeometry(0.55, 0.04, 8, 28), K.col("#d6b25a"), { rx: Math.PI / 2 }));
    ch.add(K.mesh(new THREE.SphereGeometry(0.22, 14, 10), K.col("#e2c46a"), { y: -0.05 }));
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; ch.add(K.mesh(new THREE.SphereGeometry(0.075, 10, 8), K.glow(6, 5, 3.2), { x: Math.cos(a) * 0.55, y: 0.1, z: Math.sin(a) * 0.55, cast: false })); }
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; ch.add(K.mesh(new THREE.OctahedronGeometry(0.05), K.glow(3.2, 3.2, 3.6), { x: Math.cos(a) * 0.42, y: -0.28, z: Math.sin(a) * 0.42, cast: false })); }
    this.add(ch); this.chandelier = ch;
    // the long meeting table with a green baize top, six chairs
    const top = K.col("#2f6a4a"), wood = K.lam("salWood", { map: K.tex(planksHD(), 1, 0.3), color: "#7a4a2e" });
    this.add(K.mesh(B(5.0, 0.1, 1.5), top, { y: 0.8, z: -1.4 }), K.mesh(B(5.16, 0.12, 1.66), wood, { y: 0.74, z: -1.4 }));
    this.add(K.mesh(B(5.16, 0.5, 0.06), wood, { y: 0.5, z: -0.6 })); // modesty panel on the near side
    for (const [x, z] of [[-2.35, -2.05], [2.35, -2.05], [-2.35, -0.75], [2.35, -0.75]]) this.add(K.mesh(B(0.12, 0.72, 0.12), wood, { x, y: 0.36, z }));
    for (const x of [-1.6, -0.8, 0, 0.8, 1.6]) for (const s of [-1]) {
      const c = new THREE.Group(); c.position.set(x, 0, -1.4 + s * 1.05); c.rotation.y = s > 0 ? 0 : Math.PI;
      c.add(K.mesh(B(0.56, 0.1, 0.52), K.col("#a8242c"), { y: 0.5 }), K.mesh(B(0.56, 0.86, 0.08), wood, { y: 0.98, z: 0.26 }));
      for (const [lx, lz] of [[-0.24, -0.22], [0.24, -0.22], [-0.24, 0.22], [0.24, 0.22]]) c.add(K.mesh(B(0.06, 0.48, 0.06), wood, { x: lx, y: 0.24, z: lz }));
      this.add(c);
    }
    // papers, inkwell and a candlestick telephone on the table / side table
    for (const [x, z, r] of [[-1.2, -1.2, 0.2], [0.3, -1.6, -0.1], [1.4, -1.25, 0.3]]) this.add(K.mesh(B(0.34, 0.01, 0.24), K.col("#fbf6e6"), { x, y: 0.86, z, ry: r, cast: false }));
    this.add(K.mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 12), K.col("#1f2a44"), { x: -1.95, y: 0.9, z: -1.75 }));
    const side = new THREE.Group(); side.position.set(6.4, 0, -4.4);
    side.add(K.mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 18), wood, { y: 0.92 }), K.mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.9, 8), wood, { y: 0.45 }));
    const phone = new THREE.Group(); phone.position.y = 0.95;
    phone.add(K.mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.05, 14), K.col("#1e1e24"), {}), K.mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.36, 8), K.col("#1e1e24"), { y: 0.2 }),
      K.mesh(new THREE.CylinderGeometry(0.06, 0.03, 0.07, 12), K.col("#1e1e24"), { y: 0.4, rx: 0.5 }));
    side.add(phone); this.add(side); this.phoneSpot = V(6.4, 1.3, -4.4);
    // the easel (its board is an fx card from story.js at EASEL)
    const easel = new THREE.Group(); easel.position.set(EASEL.x, 0, EASEL.z + 0.06);
    for (const [x, z, rz, rx] of [[-0.6, 0.12, 0.1, -0.1], [0.6, 0.12, -0.1, -0.1], [0, -0.45, 0, 0.28]]) easel.add(K.mesh(new THREE.CylinderGeometry(0.035, 0.04, 2.7, 6), K.col("#5a3a26"), { x, y: 1.3, z, rz, rx }));
    easel.add(K.mesh(B(1.6, 0.08, 0.14), K.col("#5a3a26"), { y: 0.72, z: 0.16 }));
    this.add(easel);
    // double doors on the left wall
    this.add(K.mesh(B(0.2, 3.1, 2.2), K.col("#f6efe0"), { x: -7.82, y: 1.55, z: 0.6, cast: false }));
    for (const z of [0.05, 1.15]) this.add(K.mesh(B(0.1, 2.6, 0.9), K.col("#e8d6b0"), { x: -7.72, y: 1.4, z, cast: false }));
    this.add(K.mesh(new THREE.SphereGeometry(0.05, 8, 6), K.col("#c9a24a"), { x: -7.66, y: 1.35, z: 0.5 }), K.mesh(new THREE.SphereGeometry(0.05, 8, 6), K.col("#c9a24a"), { x: -7.66, y: 1.35, z: 0.7 }));
    this.add(K.mesh(new THREE.PlaneGeometry(16, 14), K.col("#efe2c6"), { y: H, rx: Math.PI / 2, cast: false })); // ceiling
    this.ped = pedestal(); this.ped.position.set(PEDS.x, 0, PEDS.z); this.add(this.ped);
  }
}
/** a display pedestal (top at y 1.06), hidden unless a story shows it (S.ped.visible = true) */
const pedestal = () => {
  const g = new THREE.Group(), stone = K.col("#e2d6bc");
  g.add(K.mesh(B(0.8, 0.08, 0.8), stone, { y: 0.04 }), K.mesh(B(0.62, 0.94, 0.62), K.col("#4a2c1c"), { y: 0.55 }), K.mesh(B(0.8, 0.08, 0.8), stone, { y: 1.06 }));
  g.visible = false; return g;
};
export const PEDS = { x: 4.4, z: -3.3 };   // salon pedestal (the trophy room)
export const PEDL = { x: 0, z: -2.4 };     // gallery pedestal (the exhibition)

// ---------------------------------------------------------------- 3. the desk (seen from above)
export class Mesa extends SetBase {
  constructor() {
    super("room");
    this.add(K.mesh(new THREE.PlaneGeometry(60, 60), K.col("#5a4a40"), { y: -0.8, rx: -Math.PI / 2, cast: false }));
    const top = K.lam("mesaTop", { map: K.tex(planksHD(), 2.2, 1.4), color: "#b07a4a" });
    this.add(K.mesh(B(6.5, 0.12, 4.2), top, { y: -0.06 }));
    const pen = new THREE.Group(); pen.position.set(1.6, 0.03, 0.95); pen.rotation.y = 0.6;
    pen.add(K.mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.5, 8), K.col("#1e1e24"), { rz: Math.PI / 2 }), K.mesh(new THREE.ConeGeometry(0.02, 0.07, 8), K.col("#c9a24a"), { x: 0.285, rz: -Math.PI / 2 }));
    this.add(pen);
    const ink = new THREE.Group(); ink.position.set(2.3, 0, -1.1);
    ink.add(K.mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.18, 14), K.col("#2a3a5a"), { y: 0.09 }), K.mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 10), K.col("#1e1e24"), { y: 0.21 }));
    this.add(ink);
    const cup = K.cup(); cup.position.set(-2.6, 0, -1.3); cup.scale.setScalar(1.3); this.add(cup);
  }
}

// ---------------------------------------------------------------- 4. the cell (x 0) and Alcatraz island at night (x 300)
export const ISLAND = { x: 300, z: -120 };
export class Cela extends SetBase {
  constructor() {
    super("cell");
    const st = K.lam("cellStone", { map: K.tex(stoneHD("cellSt", ["#a9a39a", "#9d978e", "#b3ada4", "#958f87"], "#7a746c"), 2, 1.2) });
    this.add(K.mesh(new THREE.PlaneGeometry(8, 8), K.col("#7d776f"), { rx: -Math.PI / 2, cast: false }));
    this.add(K.mesh(B(6, 3.4, 0.3), st, { y: 1.7, z: -2.2, cast: false }));
    for (const s of [-1, 1]) this.add(K.mesh(B(0.3, 3.4, 4.6), st, { x: s * 2.2, y: 1.7, z: 0, cast: false }));
    // high barred window with moonlight
    this.add(K.mesh(B(0.9, 0.6, 0.1), K.glow(1.4, 1.6, 2.4), { y: 2.7, z: -2.04, cast: false }));
    for (let i = -1; i <= 1; i++) this.add(K.mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 6), K.col("#2a2a30"), { x: i * 0.22, y: 2.7, z: -2.0 }));
    this.add(K.mesh(new THREE.PlaneGeometry(8, 8), K.col("#8a847c"), { y: 3.4, rx: Math.PI / 2, cast: false })); // ceiling
    // cot with a grey blanket
    this.add(K.mesh(B(0.8, 0.12, 1.9), K.col("#6b6e78"), { x: 1.5, y: 0.48, z: -1.0 }), K.mesh(B(0.84, 0.06, 1.94), K.col("#4a4c55"), { x: 1.5, y: 0.4, z: -1.0 }));
    for (const [x, z] of [[1.15, -1.9], [1.85, -1.9], [1.15, -0.1], [1.85, -0.1]]) this.add(K.mesh(B(0.05, 0.4, 0.05), K.col("#3a3a40"), { x, y: 0.2, z }));
    // the bars at the front (z 1.2), with a door section that slides (story.js moves this.door)
    const bar = K.col("#3a3d45");
    for (let i = 0; i < 12; i++) { const x = -2.05 + i * 0.37; if (x > -0.1 && x < 1.0) continue; this.add(K.mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.3, 8), bar, { x, y: 1.65, z: 1.2 })); }
    this.add(K.mesh(B(4.4, 0.08, 0.08), bar, { y: 3.25, z: 1.2 }), K.mesh(B(4.4, 0.08, 0.08), bar, { y: 0.1, z: 1.2 }));
    this.door = new THREE.Group(); this.door.position.set(0.45, 0, 1.24);
    for (let i = 0; i < 4; i++) this.door.add(K.mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.1, 8), bar, { x: -0.55 + i * 0.37, y: 1.6 }));
    this.door.add(K.mesh(B(1.2, 0.07, 0.07), bar, { y: 1.5 }), K.mesh(B(0.14, 0.2, 0.08), K.col("#6a6d75"), { x: -0.55, y: 1.45 }));
    this.add(this.door);
    this.add(K.mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16), K.glow(2.6, 2.5, 2.2), { y: 3.38, z: 0, cast: false }));
    // the corridor outside ("Broadway"): a longer floor and the facing row of cells across it, for the guard's round
    this.add(K.mesh(new THREE.PlaneGeometry(16, 3.1), K.col("#7d776f"), { rx: -Math.PI / 2, y: 0.002, z: 2.7, cast: false }));
    this.add(K.mesh(new THREE.PlaneGeometry(16, 3.1), K.col("#8a847c"), { y: 3.4, z: 2.7, rx: Math.PI / 2, cast: false }));
    const cf = ctex("cellFront", 1024, 256, (g) => { g.fillStyle = "#b3ada4"; g.fillRect(0, 0, 1024, 256);
      for (let i = 0; i < 4; i++) { const x = 20 + i * 256; g.fillStyle = "#1c1d24"; g.fillRect(x, 34, 216, 222); g.fillStyle = "#3a3d45";
        for (let k = 0; k < 9; k++) g.fillRect(x + 10 + k * 25, 34, 6, 222); g.fillRect(x, 34, 216, 8); g.fillRect(x, 140, 216, 6); } });
    this.add(K.mesh(new THREE.PlaneGeometry(16, 3.4), K.lam("cellFrontM", { map: cf }), { y: 1.7, z: 4.2, ry: Math.PI, cast: false }));
    for (const x of [-3.2, 3.2]) this.add(K.mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 12), K.glow(2.2, 2.1, 1.8), { x, y: 3.38, z: 2.7, cast: false }));
    for (const sx of [-1, 1]) this.add(K.mesh(new THREE.PlaneGeometry(3.1, 3.4), st, { x: sx * 7.95, y: 1.7, z: 2.7, ry: -sx * Math.PI / 2, cast: false })); // the corridor's ends
    // a sleeping "body" under the blanket (hidden unless a story shows it: S.lump.visible = true)
    this.lump = K.mesh(new THREE.SphereGeometry(1, 20, 12), K.col("#5f6270"), { x: 1.5, y: 0.52, z: -0.85, s: [0.32, 0.16, 0.72] });
    this.lump.visible = false; this.add(this.lump);
    // ---- Alcatraz at night: dark sea, the rock, the cell block, the lighthouse
    const I = ISLAND;
    this.add(K.mesh(new THREE.PlaneGeometry(1400, 1400), K.col("#1e2c48"), { x: I.x, y: -0.2, z: I.z, rx: -Math.PI / 2, cast: false }));
    this.add(K.mesh(new THREE.SphereGeometry(60, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), K.col("#5a5a52"), { x: I.x, y: -6, z: I.z, s: [1.4, 0.42, 0.9], cast: false }));
    const blockTex = ctex("alcaBlock", 1024, 256, (g) => { g.fillStyle = "#d9d3c3"; g.fillRect(0, 0, 1024, 256);
      for (let r = 0; r < 3; r++) for (let i = 0; i < 22; i++) { const x = 18 + i * 46, y = 40 + r * 70; g.fillStyle = "#2f3444"; g.fillRect(x, y, 26, 40); g.fillStyle = "#c9c3b2"; for (let b = 1; b < 4; b++) g.fillRect(x + b * 6.5, y, 2, 40); }
      g.fillStyle = "rgba(90,80,70,0.25)"; for (let i = 0; i < 30; i++) g.fillRect(Math.random() * 1024, 0, 3, 256); });
    const bm = K.lam("alcaBlockM", { map: blockTex }), bs = K.col("#cfc9b8");
    this.add(K.mesh(B(56, 13, 18), [bs, bs, K.col("#b9b3a3"), bs, bm, bm], { x: I.x - 6, y: 16 + 6.5, z: I.z + 4 }));
    const wt = new THREE.Group(); wt.position.set(I.x - 40, 16, I.z - 4);
    for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) wt.add(K.mesh(new THREE.CylinderGeometry(0.25, 0.25, 16, 6), K.col("#8a8478"), { x, y: 8, z }));
    wt.add(K.mesh(new THREE.CylinderGeometry(4, 4, 6, 16), K.col("#9a9488"), { y: 19 }), K.mesh(new THREE.ConeGeometry(4.3, 1.8, 16), K.col("#7d776c"), { y: 22.9 }));
    this.add(wt);
    const lh = new THREE.Group(); lh.position.set(I.x + 34, 14, I.z + 12);
    lh.add(K.mesh(new THREE.CylinderGeometry(1.6, 2.4, 22, 12), K.col("#e8e2d2"), { y: 11 }), K.mesh(new THREE.CylinderGeometry(1.9, 1.9, 2.2, 12), K.glow(7, 6, 3), { y: 23, cast: false }),
      K.mesh(new THREE.ConeGeometry(2.2, 2.2, 12), K.col("#3a3d45"), { y: 25.2 }));
    this.add(lh); this.lamp = V(I.x + 34, 37, I.z + 12);
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(180, 14), new THREE.MeshBasicMaterial({ map: K.softTex("beam", "255,240,200"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9, fog: false }));
    beam.geometry.translate(90, 0, 0); beam.position.copy(this.lamp); beam.layers.set(K.NOINK); beam.renderOrder = 5; this.add(beam); this.beam = beam;
    const sign = picture(penTex("alcaSign", 768, 160, (p) => { const g = p.g; g.fillStyle = "#e8e2d2"; g.fillRect(0, 0, 768, 160); g.strokeStyle = "#2a2a30"; g.lineWidth = 8; g.strokeRect(8, 8, 752, 144); txt(g, "ALCATRAZ", 384, 84, 104, "#2a2a30", 900, "Gelasio, serif", 14); }), 22, 4.6);
    sign.position.set(I.x - 6, 22, I.z + 13.2); this.add(sign);
  }
}


// ---------------------------------------------------------------- 5. the Louvre (Mona Lisa): gallery (x 0), service stairs (x 40), Peruggia's room (x -40)
export const MONA = { x: 0, y: 1.92, z: -5.9, w: 0.62, h: 0.9 };   // the bare poplar panel (fx card); framed card 0.72 x 1.0
export const STAIR = { x: 40, z: 0 };
export const SDOOR = { x: 41.08, z: 1.3 };                         // service door on the right wall of the stair landing (faces -x)
export const ROOM = { x: -40, z: 0 };
export const TRUNK = { x: -40.25, z: -1.95 };
export const GEASEL = { x: 2.05, y: 1.55, z: -2.6, w: 0.95, h: 1.2 };
const artTex = (key, kind, seed) => penTex("art" + key, 400, 300 * (kind === "tall" ? 1.4 : 1), (p) => {
  const g = p.g, W = 400, H = kind === "tall" ? 420 : 300, r = rng(seed);
  if (kind === "tall") { // a dark old-master portrait
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#3a3226"); gr.addColorStop(1, "#1e1a14"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = "#2a2018"; g.beginPath(); g.ellipse(200, 360, 150, 120, 0, Math.PI, 0); g.fill();
    g.fillStyle = ["#d9a77a", "#e2b48a", "#c99a6a"][seed % 3]; g.beginPath(); g.ellipse(200, 170, 62, 78, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = ["#5a1e1e", "#1e2a4a", "#2a3a22"][seed % 3]; g.fillRect(90, 300, 220, 120);
    g.fillStyle = "#f2ece0"; g.fillRect(160, 270, 80, 26);
    g.fillStyle = "#2a1a10"; g.beginPath(); g.ellipse(200, 112, 70, 36, 0, Math.PI, 0); g.fill();
  } else if (kind === "sea") {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#f2d29a"); gr.addColorStop(0.55, "#d9a46a"); gr.addColorStop(1, "#3a5a6a"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = "#2f4a5a"; g.fillRect(0, 190, W, 110);
    g.fillStyle = "#4a3a2a"; g.beginPath(); g.moveTo(120, 190); g.lineTo(150, 80); g.lineTo(156, 190); g.fill(); g.fillStyle = "#f2ece0"; g.beginPath(); g.moveTo(156, 90); g.lineTo(210, 170); g.lineTo(156, 170); g.fill();
  } else { // a pastoral landscape
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#9ec3d9"); gr.addColorStop(0.5, "#e8dcb4"); gr.addColorStop(1, "#5a6a3a"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = "#6a7a42"; g.beginPath(); g.moveTo(0, 210); g.bezierCurveTo(120, 160, 260, 230, 400, 180); g.lineTo(400, 300); g.lineTo(0, 300); g.fill();
    g.fillStyle = "#3a4a26"; for (let i = 0; i < 3; i++) { const x = 60 + r() * 280; g.beginPath(); g.ellipse(x, 170 + r() * 30, 34, 46, 0, 0, Math.PI * 2); g.fill(); g.fillRect(x - 4, 200, 8, 40); }
    g.fillStyle = "rgba(255,255,255,0.7)"; g.beginPath(); g.ellipse(110 + r() * 160, 60, 60, 18, 0, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = "rgba(150,110,40,0.18)"; g.fillRect(0, 0, W, H); // old varnish
});
/** a gilded frame with a painting, on a wall facing +z (local); origin at the picture centre */
const framedArt = (key, kind, seed, w, h) => {
  const gr = new THREE.Group(), gold = K.col("#c99a3a"), goldD = K.col("#9a7226"), b = Math.min(w, h) * 0.09;
  gr.add(K.mesh(B(w + 2 * b, h + 2 * b, 0.08), goldD, { z: 0.0 }));
  for (const [x, y, ww, hh] of [[0, h / 2 + b / 2, w + 2 * b, b], [0, -h / 2 - b / 2, w + 2 * b, b], [-w / 2 - b / 2, 0, b, h], [w / 2 + b / 2, 0, b, h]]) gr.add(K.mesh(B(ww, hh, 0.12), gold, { x, y, z: 0.03 }));
  const pic = picture(artTex(key, kind, seed), w, h); pic.position.z = 0.05; gr.add(pic);
  return gr;
};
export class Louvre extends SetBase {
  constructor() {
    super("roomW");
    // ---- the gallery ----
    const floor = ctex("parquet", 512, 512, (g, r) => {
      for (let y = 0; y < 512; y += 32) for (let x = 0; x < 512; x += 64) {
        const off = (y / 32) % 2 ? 32 : 0, v = 0.85 + r() * 0.25;
        g.fillStyle = `rgb(${Math.round(176 * v)},${Math.round(116 * v)},${Math.round(70 * v)})`; g.fillRect(x + off, y, 63, 31);
        g.fillStyle = "rgba(60,30,15,0.35)"; g.fillRect(x + off, y + 30, 64, 2); g.fillRect(x + off + 62, y, 2, 32);
      }
    });
    this.add(K.mesh(new THREE.PlaneGeometry(18, 13), K.lam("louFloor", { map: K.tex(floor, 4.5, 3.2) }), { rx: -Math.PI / 2, z: -0.5, cast: false }));
    const damask = ctex("louWall", 512, 512, (g) => {
      g.fillStyle = "#8a2a2e"; g.fillRect(0, 0, 512, 512);
      g.fillStyle = "rgba(255,190,170,0.07)";
      for (let y = 0; y < 512; y += 128) for (let x = 0; x < 512; x += 128) { const ox = (y / 128) % 2 ? 64 : 0; g.beginPath(); g.ellipse(x + ox + 32, y + 64, 22, 40, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(x + ox + 32, y + 30, 10, 14, 0, 0, Math.PI * 2); g.fill(); }
    });
    const H = 6.4, wall = K.lam("louWallM", { map: K.tex(damask, 7, 2.5) }), wallS = K.lam("louWallS", { map: K.tex(damask, 5, 2.5) });
    this.add(K.mesh(B(18, H, 0.3), wall, { y: H / 2, z: -6.1, cast: false }));
    for (const s of [-1, 1]) this.add(K.mesh(B(0.3, H, 13), wallS, { x: s * 9, y: H / 2, z: -0.5, cast: false }));
    this.add(K.mesh(B(18, H, 0.3), wall, { y: H / 2, z: 6.0, cast: false }));
    this.add(K.mesh(B(18, 0.55, 0.42), K.col("#c9a24a"), { y: H - 0.28, z: -5.9, cast: false }));
    this.add(K.mesh(B(18, 0.34, 0.36), K.col("#5a3422"), { y: 0.17, z: -5.9, cast: false }));
    for (const s of [-1, 1]) { this.add(K.mesh(B(0.42, 0.55, 13), K.col("#c9a24a"), { x: s * 8.8, y: H - 0.28, z: -0.5, cast: false })); this.add(K.mesh(B(0.36, 0.34, 13), K.col("#5a3422"), { x: s * 8.8, y: 0.17, z: -0.5, cast: false })); }
    // skylight ceiling
    this.add(K.mesh(new THREE.PlaneGeometry(18, 13), K.col("#efe2c6"), { y: H, z: -0.5, rx: Math.PI / 2, cast: false }));
    this.add(K.mesh(new THREE.PlaneGeometry(10, 6), K.glow(2.2, 2.15, 2.0), { y: H - 0.02, z: -1.5, rx: Math.PI / 2, cast: false }));
    // the paintings, hung salon-style around the Mona Lisa's spot
    const hang = (key, kind, seed, w, h, x, y, z = -5.92, ry = 0) => { const f = framedArt(key, kind, seed, w, h); f.position.set(x, y, z); f.rotation.y = ry; this.add(f); };
    hang("L1", "land", 3, 2.6, 1.8, -3.5, 2.55); hang("T1", "tall", 1, 1.5, 2.0, 3.35, 2.45); hang("S1", "sea", 5, 1.2, 0.9, -1.35, 4.05);
    hang("L2", "land", 7, 1.3, 0.95, 1.55, 4.1); hang("T2", "tall", 2, 1.4, 1.9, -6.6, 2.4); hang("L3", "land", 9, 1.9, 1.35, 6.7, 2.6);
    hang("T3", "tall", 4, 1.0, 1.35, -3.6, 4.55); hang("S2", "sea", 11, 1.5, 1.05, 3.4, 4.6);
    for (const [k, kind, sd, w, h, z] of [["W1", "land", 13, 2.4, 1.6, -3.5], ["W2", "tall", 5, 1.4, 1.9, -0.2], ["W3", "sea", 15, 1.8, 1.2, 3.0]]) { hang(k + "a", kind, sd, w, h, -8.83, 2.5, z, Math.PI / 2); hang(k + "b", kind, sd + 1, w, h, 8.83, 2.5, z, -Math.PI / 2); }
    // the Mona Lisa's spot: a paler patch and the four iron pegs (the panel itself is an fx card from story.js)
    this.add(K.mesh(B(0.9, 1.18, 0.02), K.col("#9a3a3a"), { x: MONA.x, y: MONA.y, z: -5.945, cast: false }));
    for (const [dx, dy] of [[-0.33, -0.47], [0.33, -0.47], [-0.33, 0.47], [0.33, 0.47]]) this.add(K.mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.12, 8), K.col("#26262c"), { x: MONA.x + dx, y: MONA.y + dy, z: -5.9, rx: Math.PI / 2 }));
    // velvet benches, the guard's chair, the copyist's easel
    for (const [x, z] of [[-4.6, 1.6], [4.6, 1.6]]) { this.add(K.mesh(B(2.2, 0.16, 0.7), K.col("#7a1e24"), { x, y: 0.46, z }), K.mesh(B(2.1, 0.38, 0.6), K.col("#3a2418"), { x, y: 0.19, z })); }
    const gc = K.chair("#5a3422"); gc.position.set(-5.6, 0, -4.2); gc.rotation.y = 0.5; this.add(gc);
    const easel = new THREE.Group(); easel.position.set(GEASEL.x, 0, GEASEL.z + 0.05);
    for (const [x, z, rz, rx] of [[-0.42, 0.1, 0.1, -0.1], [0.42, 0.1, -0.1, -0.1], [0, -0.4, 0, 0.28]]) easel.add(K.mesh(new THREE.CylinderGeometry(0.03, 0.035, 2.2, 6), K.col("#5a3a26"), { x, y: 1.05, z, rz, rx }));
    easel.add(K.mesh(B(1.1, 0.06, 0.12), K.col("#5a3a26"), { y: 0.92, z: 0.14 })); this.add(easel); this.easel = easel;
    // modern times: brass posts and a red rope in front of the wall (story.js toggles this.rope)
    const rope = new THREE.Group();
    for (const x of [-1.9, -0.65, 0.65, 1.9]) rope.add(K.mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.0, 10), K.col("#c9a24a"), { x, y: 0.5, z: -4.7 }), K.mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.04, 14), K.col("#c9a24a"), { x, y: 0.02, z: -4.7 }));
    for (const x of [-1.275, 0, 1.275]) rope.add(K.mesh(new THREE.TorusGeometry(0.62, 0.025, 6, 20, Math.PI), K.col("#b0242c"), { x, y: 0.98, z: -4.7, rz: Math.PI }));
    rope.visible = false; this.add(rope); this.rope = rope;
    // ---- the service stairs (x 40) ----
    const S0 = STAIR, plaster = K.col("#e9dfcb"), stoneM = K.lam("stairSt", { map: K.tex(stoneHD("stairSt", ["#cfc4b2", "#c6bba8", "#d8cdbb", "#bfb3a0"], "#9a8f7e"), 1, 1) });
    this.add(K.mesh(new THREE.PlaneGeometry(3.2, 6.5), stoneM, { x: S0.x, rx: -Math.PI / 2, z: 0.6, cast: false }));
    for (let i = 0; i < 12; i++) this.add(K.mesh(B(2.0, 0.19 * (i + 1), 0.32), stoneM, { x: S0.x, y: 0.095 * (i + 1), z: -0.9 - i * 0.32 }));
    this.add(K.mesh(B(0.2, 6, 9), plaster, { x: S0.x - 1.1, y: 3, z: -0.5, cast: false }));
    this.add(K.mesh(B(0.2, 6, 5.7), plaster, { x: S0.x + 1.1, y: 3, z: -2.15, cast: false }), K.mesh(B(0.2, 6, 2.1), plaster, { x: S0.x + 1.1, y: 3, z: 2.95, cast: false }),
      K.mesh(B(0.2, 3.6, 1.2), plaster, { x: S0.x + 1.1, y: 4.2, z: 1.3, cast: false }));
    this.add(K.mesh(B(2.4, 6, 0.2), plaster, { x: S0.x, y: 3, z: -5.0, cast: false }), K.mesh(new THREE.PlaneGeometry(2.4, 9), K.col("#e2d6c0"), { x: S0.x, y: 4.6, z: -0.5, rx: Math.PI / 2, cast: false }));
    this.add(K.mesh(B(0.1, 0.06, 4.6), K.col("#6a4a32"), { x: S0.x - 0.95, y: 1.6, z: -2.4, rx: -0.53 })); // hand rail
    this.add(K.mesh(B(0.06, 0.9, 0.7), K.glow(2.4, 2.3, 2.0), { x: S0.x - 0.99, y: 3.2, z: -2.6, cast: false })); // small window
    const dw = K.doorway(plaster, "#6a4a32"); dw.position.set(SDOOR.x, 0, SDOOR.z); dw.rotation.y = -Math.PI / 2; this.add(dw); this.door = dw;
    this.add(K.mesh(B(2.4, 6, 0.2), plaster, { x: S0.x, y: 3, z: 3.9, cast: false }));
    // ---- Peruggia's room (x -40) ----
    const R0 = ROOM, boards = K.lam("roomBoards", { map: K.tex(planksHD(), 1.5, 1.5), color: "#a0704a" });
    const paper = ctex("roomPaper", 256, 256, (g) => { g.fillStyle = "#c9d2a8"; g.fillRect(0, 0, 256, 256); g.fillStyle = "rgba(90,110,60,0.25)"; for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 6, 256); for (let y = 16; y < 256; y += 64) for (let x = 16; x < 256; x += 32) { g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fill(); } });
    const pw = K.lam("roomPaperM", { map: K.tex(paper, 3, 1.4) });
    this.add(K.mesh(new THREE.PlaneGeometry(6, 6), boards, { x: R0.x, rx: -Math.PI / 2, cast: false }));
    this.add(K.mesh(B(6, 3.2, 0.2), pw, { x: R0.x, y: 1.6, z: -2.6, cast: false }));
    for (const s of [-1, 1]) this.add(K.mesh(B(0.2, 3.2, 6), pw, { x: R0.x + s * 3, y: 1.6, cast: false }));
    this.add(K.mesh(new THREE.PlaneGeometry(6, 6), K.col("#e8e0cc"), { x: R0.x, y: 3.2, rx: Math.PI / 2, cast: false }));
    this.add(K.mesh(B(1.0, 1.2, 0.06), K.glow(2.3, 2.2, 1.9), { x: R0.x + 1.5, y: 1.9, z: -2.48, cast: false }));
    this.add(K.mesh(B(1.2, 0.08, 0.1), K.col("#efe6d2"), { x: R0.x + 1.5, y: 1.3, z: -2.45 }), K.mesh(B(0.06, 1.2, 0.08), K.col("#efe6d2"), { x: R0.x + 1.5, y: 1.9, z: -2.44, cast: false }));
    this.add(K.mesh(B(0.5, 1.5, 0.1), K.col("#b0503a"), { x: R0.x + 0.82, y: 1.95, z: -2.42 }));
    this.add(K.mesh(B(0.95, 0.4, 2.0), K.col("#6a4a32"), { x: R0.x - 2.4, y: 0.2, z: -1.4 }), K.mesh(B(0.9, 0.14, 1.95), K.col("#e8e2d4"), { x: R0.x - 2.4, y: 0.47, z: -1.4 }),
      K.mesh(B(0.94, 0.08, 1.3), K.col("#8a3a3a"), { x: R0.x - 2.4, y: 0.56, z: -1.05 }), K.mesh(B(0.6, 0.14, 0.34), K.col("#f4f1ea"), { x: R0.x - 2.4, y: 0.6, z: -2.15 }));
    const tb = K.table(0.9, 0.6, 0.78, "#8a5a36"); tb.position.set(R0.x + 2.1, 0, -1.6); this.add(tb);
    const ch = K.chair("#6a4a32"); ch.position.set(R0.x + 2.1, 0, -0.9); ch.rotation.y = Math.PI; this.add(ch);
    // the trunk with the false bottom: a hollow box and a lid on a hinge (story.js opens this.lid)
    const T = TRUNK, wood = K.col("#7a4a2a"), band = K.col("#3a3a40");
    const tr = new THREE.Group(); tr.position.set(T.x, 0, T.z); this.add(tr);
    tr.add(K.mesh(B(1.0, 0.06, 0.56), wood, { y: 0.03 }));
    for (const s of [-1, 1]) { tr.add(K.mesh(B(1.0, 0.5, 0.05), wood, { y: 0.25, z: s * 0.255 })); tr.add(K.mesh(B(0.05, 0.5, 0.56), wood, { x: s * 0.475, y: 0.25 })); }
    for (const x of [-0.3, 0.3]) tr.add(K.mesh(B(0.05, 0.52, 0.6), band, { x, y: 0.25 }));
    const lid = new THREE.Group(); lid.position.set(0, 0.5, -0.28); tr.add(lid);
    lid.add(K.mesh(B(1.04, 0.1, 0.6), K.col("#8a5a32"), { y: 0.05, z: 0.3 }));
    for (const x of [-0.3, 0.3]) lid.add(K.mesh(B(0.05, 0.11, 0.62), band, { x, y: 0.05, z: 0.3 }));
    lid.add(K.mesh(B(0.12, 0.12, 0.04), K.col("#d9b25a"), { y: -0.02, z: 0.61 }));
    this.lid = lid;
    this.ped = pedestal(); this.ped.position.set(PEDL.x, 0, PEDL.z); this.add(this.ped);
  }
}

export const SETS = { paris: Paris, salao: Salao, mesa: Mesa, cela: Cela, louvre: Louvre };
export { smooth, V, halfW };
