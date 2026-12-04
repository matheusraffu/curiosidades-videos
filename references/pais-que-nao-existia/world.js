// The places of "A ilha das cobras" (Queimada Grande), built on the guerra-da-lagosta world (estadio, interior, mesa, mar,
// fundo are kept as they were). New here:
//   ilha      Queimada Grande seen from the sea: forest dome, rocky cliffs, the lighthouse and the keeper's house on the top
//   mato      on the island: the forest floor (x 0), the clearing for the square-metre grid (x 16), the rocky landing with
//             the boat and the PROIBIDO DESEMBARCAR sign (x -40), the lighthouse and the keeper's house (x 40)
// (original header follows)
// The places of "A guerra da lagosta" (Brasil x França, 1961-1963), built on the 149 x 0 / Proibido morrer world. Each set builds
// its world once; story.js poses it per frame (camera, light, cast).
//   mar       the sea off Pernambuco: French lobster boats, a French destroyer, Brazilian warships, the green coast far north
//   fundo     the sea floor (sand, rocks, seaweed, coral) where the lobster walks
//   interior  the Navy office (x 0, nameplate MARINHA) and the meeting room (x 24, SALA DE REUNIÕES)
//   mesa      the desk from above (maps, papers)
//   estadio   a small Malagasy stadium: pitch, two goals, stands with a painted crowd, scoreboard, floodlights, baobabs
//   interior  three rooms side by side: the locker room (x -24), the federation office (x 0), the record wall (x 24)
//   mesa      a wooden desk seen from above, for the paper things (map, team photo, record book, chalk slate, newspaper)
import * as THREE from "three";
import * as K from "./kit.js";
import { LOOK, LIGHTS } from "./src/lights.js";
import { Cast } from "./cast.js";
import { ctex, rng, grassHD, planksHD } from "./src/paint.js";
import { Pen, INK, fxPlaca, fxCidade } from "./src/toonx.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const at = (o, v) => { o.position.copy(v); return o; };
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const smooth = (x) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };

// a calmer haze for the open stadium (the hills stay readable)
LIGHTS.stad = { ...LIGHTS.day, fogNear: 70, fogFar: 700 };
LOOK.stad = LOOK.day;
K.GRADE_OF.stad = "day";
LIGHTS.stadG = { ...LIGHTS.golden, fogNear: 80, fogFar: 650, el: 12 };
LOOK.stadG = LOOK.golden;
K.GRADE_OF.stadG = "golden";
LIGHTS.room = { ...LIGHTS.day, fogNear: 60, fogFar: 400, lit: [1.5, 1.42, 1.28], shade: [0.42, 0.4, 0.46], lift: [0.08, 0.08, 0.12] };
LOOK.room = LOOK.day;
K.GRADE_OF.room = "day";

LIGHTS.sea = { ...LIGHTS.day, fogNear: 160, fogFar: 1300, el: 44 };
LOOK.sea = LOOK.day;
K.GRADE_OF.sea = "day";
LIGHTS.seaG = { ...LIGHTS.golden, fogNear: 150, fogFar: 1100, el: 14 };
LOOK.seaG = LOOK.golden;
K.GRADE_OF.seaG = "golden";
// under water: a blue-green haze close in, the light from above
LIGHTS.deep = { ...LIGHTS.day, el: 70, lit: [1.05, 1.35, 1.4], shade: [0.22, 0.38, 0.48], lift: [0.05, 0.12, 0.16], fog: "#2a8aa8", fogNear: 4, fogFar: 34,
  top: "#16607e", hor: "#3fa9ba", sky: "#5cc0cc", ground: "#2a6a70", hemiI: 0.7 };
LOOK.deep = { ...LOOK.day, sky: { c: ["#3fa9ba", "#3196ae", "#2683a0", "#1c6f90", "#125676"], e: [0, 3, 8, 16, 40] } };
K.GRADE_OF.deep = "day";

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
}

// ---------------------------------------------------------------- shared props
const penTex = (key, w, h, draw) => { const t = ctex(key, w, h, (g) => draw(new Pen(g))); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
const picture = (tex, w, h) => K.mesh(new THREE.PlaneGeometry(w, h), K.lam("pic" + tex.uuid, { map: tex, alphaTest: 0.5, side: THREE.DoubleSide }), { cast: false });
const txt = (g, s, x, y, size, col, weight = 900, font = "'Nunito Sans', sans-serif") => {
  g.save(); g.fillStyle = col; g.font = `${weight} ${size}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, x, y); g.restore();
};

// the football: white with black pentagons around the 12 icosahedron vertices (three.js sphere UVs)
const ICO = (() => {
  const t = (1 + Math.sqrt(5)) / 2;
  return [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]]
    .map((a) => { const l = Math.hypot(...a); return a.map((x) => x / l); });
})();
const ballTex = (sepia = false) => ctex("footballTex" + sepia, 512, 256, (g) => {
  const img = g.createImageData(512, 256), d = img.data;
  const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const nz = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
  const fr = ICO.map((n) => { const t1 = nz(cr(Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], n)); return [n, t1, cr(n, t1)]; });
  const R = 0.36, c36 = Math.cos(Math.PI / 5), seg = (2 * Math.PI) / 5;
  const W = sepia ? [232, 214, 178] : [250, 250, 246], Bk = sepia ? [90, 66, 38] : [36, 30, 40];
  for (let y = 0; y < 256; y++) for (let x = 0; x < 512; x++) {
    const th = (Math.PI * (y + 0.5)) / 256, ph = (2 * Math.PI * (x + 0.5)) / 512;
    const v = [-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th)];
    let best = -2, bi = 0;
    for (let i = 0; i < 12; i++) { const dd = v[0] * fr[i][0][0] + v[1] * fr[i][0][1] + v[2] * fr[i][0][2]; if (dd > best) { best = dd; bi = i; } }
    const [n, t1, t2] = fr[bi], ang = Math.acos(Math.min(1, best));
    const a = Math.atan2(v[0] * t2[0] + v[1] * t2[1] + v[2] * t2[2], v[0] * t1[0] + v[1] * t1[1] + v[2] * t1[2]);
    const m = ((a % seg) + seg) % seg - seg / 2, rb = (R * c36) / Math.cos(m);
    const k = (y * 512 + x) * 4, inside = ang < rb, seam = !inside && Math.abs(ang - rb) < 0.03;
    const c = inside ? Bk : seam ? [170, 170, 170] : W;
    d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
});
export const BALL_R = 0.17;
const ballMat = () => K.lam("ballM", { map: ballTex() });
const makeBall = (r = BALL_R) => K.mesh(new THREE.SphereGeometry(r, 28, 18), ballMat(), {});

/** a mound of balls: InstancedMesh on a dome surface (radius R, height H, ball radius r), plus a white core */
const ballPile = (R, H, r, sx = 1, seed = 1) => {
  const g = new THREE.Group(), rr = rng(seed), pts = [];
  const hy = (q) => H * Math.pow(Math.max(0, 1 - (q / R) ** 2), 0.75);
  for (const layer of [0, 1]) {
    for (let q = layer ? 0.9 * r : 0; q < R + r * 0.5; q += 1.75 * r) {
      const n = Math.max(1, Math.round((2 * Math.PI * q) / (1.85 * r)));
      for (let j = 0; j < n; j++) {
        const a = (2 * Math.PI * (j + rr() * 0.4)) / n + q, qq = q + (rr() - 0.5) * 0.4 * r;
        pts.push([qq * Math.cos(a) * sx, hy(Math.min(R, qq)) + r * (layer ? 0.2 : 0.75) - (layer ? 0.5 * r : 0), qq * Math.sin(a)]);
      }
    }
  }
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 18, 12), ballMat(), pts.length);
  const m = new THREE.Matrix4(), qn = new THREE.Quaternion(), e = new THREE.Euler();
  pts.forEach(([x, y, z], i) => { e.set(rr() * 6, rr() * 6, rr() * 6); qn.setFromEuler(e); m.compose(V(x, Math.max(r * 0.9, y), z), qn, V(1, 1, 1)); im.setMatrixAt(i, m); });
  im.castShadow = true; im.receiveShadow = true;
  g.add(im);
  const core = K.mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), K.col("#e9e6dc"), { s: [R * sx * 0.97, Math.max(0.01, H - r * 0.3), R * 0.97] });
  g.add(core);
  g.userData.count = pts.length; g.userData.top = H + r;
  return g;
};

// ---------------------------------------------------------------- Madagascar plants
const baobab = (h = 12, seed = 1) => {
  const g = new THREE.Group(), r = rng(seed), bark = K.col(r() < 0.5 ? "#b4967c" : "#a8896e");
  const rb = h * 0.13;
  g.add(K.mesh(new THREE.CylinderGeometry(rb * 0.82, rb * 1.08, h, 16), bark, { y: h / 2 }));
  g.add(K.mesh(new THREE.SphereGeometry(rb * 0.82, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), bark, { y: h }));
  const leaf = K.col(r() < 0.5 ? "#5f8a46" : "#6b9450");
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + r(), L = h * (0.22 + 0.1 * r()), tilt = 0.7 + 0.35 * r();
    const br = K.mesh(new THREE.CylinderGeometry(rb * 0.12, rb * 0.22, L, 7), bark, {});
    br.position.set(Math.cos(a) * L * 0.45 * Math.sin(tilt), h + L * 0.45 * Math.cos(tilt), Math.sin(a) * L * 0.45 * Math.sin(tilt));
    br.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt);
    g.add(br);
    g.add(K.mesh(new THREE.IcosahedronGeometry(h * 0.085, 1), leaf, { x: Math.cos(a) * L * 0.9 * Math.sin(tilt), y: h + L * 0.95 * Math.cos(tilt) + h * 0.03, z: Math.sin(a) * L * 0.9 * Math.sin(tilt) }));
  }
  return g;
};
/** ravenala, the traveller's tree: a flat fan of long leaves on a short trunk */
const ravenala = (h = 7, seed = 1) => {
  const g = new THREE.Group(), r = rng(seed), trunkH = h * 0.42;
  g.add(K.mesh(new THREE.CylinderGeometry(0.16, 0.22, trunkH, 8), K.col("#8a7a62"), { y: trunkH / 2 }));
  const fan = new THREE.Group(); fan.position.y = trunkH; fan.rotation.y = r() * Math.PI;
  const mat = K.lam("ravL" + seed % 2, { color: seed % 2 ? "#4f8a46" : "#5a9450", side: THREE.DoubleSide });
  for (let i = 0; i < 13; i++) {
    const a = -1.25 + (2.5 * i) / 12, L = h * (0.5 + 0.08 * Math.cos(a * 2)), sh = new THREE.Shape();
    sh.moveTo(-0.05, 0); sh.lineTo(0.05, 0); sh.quadraticCurveTo(0.42, L * 0.55, 0.06, L); sh.quadraticCurveTo(-0.42, L * 0.55, -0.05, 0);
    const m = K.mesh(new THREE.ShapeGeometry(sh, 8), mat, {}); m.rotation.z = a; fan.add(m);
  }
  g.add(fan);
  return g;
};
const palm = (h = 7, seed = 1) => {
  const g = new THREE.Group(), r = rng(seed), lean = 0.12 + 0.1 * r(), dir = r() * Math.PI * 2, trunk = K.col("#8a6a4a");
  const segs = 7; let x = 0, z = 0, y = 0;
  for (let i = 0; i < segs; i++) {
    const t = i / segs, sh = h / segs, ang = lean * (0.4 + t);
    g.add(K.mesh(new THREE.CylinderGeometry(0.15 - 0.05 * t, 0.19 - 0.05 * t, sh * 1.05, 8), trunk, { x, y: y + sh / 2, z, rx: Math.sin(dir) * ang, rz: -Math.cos(dir) * ang }));
    x += Math.cos(dir) * Math.sin(ang) * sh; z += Math.sin(dir) * Math.sin(ang) * sh; y += Math.cos(ang) * sh;
  }
  const leafMat = K.lam("palmLeaf", { color: "#4a9a52", side: THREE.DoubleSide });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + r(), len = 2.4 + 0.8 * r();
    const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.quadraticCurveTo(len * 0.5, 0.45, len, 0); shape.quadraticCurveTo(len * 0.5, -0.45, 0, 0);
    const leaf = K.mesh(new THREE.ShapeGeometry(shape, 8), leafMat, { x, y: y + 0.05, z });
    leaf.rotation.order = "YZX"; leaf.rotation.set(Math.PI / 2, -a, -0.35 - 0.25 * r());
    g.add(leaf);
  }
  return g;
};
/** a hill of red earth with a green cap, and little houses on its flank (the highlands) */
const redHill = (x, z, R, H, seed, houses = 6) => {
  const g = new THREE.Group(); g.position.set(x, -0.5, z);
  const geo = new THREE.SphereGeometry(R, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), p = geo.attributes.position, rr = rng(seed);
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y * (H / R) * (1 + 0.06 * Math.sin(p.getX(i) * 0.08 + seed) * Math.cos(p.getZ(i) * 0.07))); }
  geo.computeVertexNormals();
  g.add(K.mesh(geo, K.col("#5f8f45"), { cast: false }));
  const cap = new THREE.SphereGeometry(R * 0.995, 48, 12, 0, Math.PI * 2, 0, Math.PI * 0.32), cp = cap.attributes.position;
  for (let i = 0; i < cp.count; i++) cp.setY(i, cp.getY(i) * (H / R) + 0.4);
  cap.computeVertexNormals();
  g.add(K.mesh(cap, K.col("#7aab55"), { cast: false }));
  const walls = ["#f1e4c8", "#e8c9a8", "#f4f1ea", "#e7b27a", "#d9e2ea"], roofs = ["#b5563c", "#9a4a36", "#c2643a"];
  for (let i = 0; i < houses; i++) {
    const a = -Math.PI / 2 + (rr() - 0.5) * 2.0, q = R * (0.45 + 0.4 * rr()), y = H * Math.pow(1 - (q / R) ** 2, 0.5);
    const hw = 3 + 2 * rr(), hh = 2.6 + 1.6 * rr();
    const hs = new THREE.Group(); hs.position.set(Math.cos(a) * q, y - 0.4, Math.sin(a) * q); hs.rotation.y = -a + Math.PI / 2;
    hs.add(K.mesh(B(hw, hh, hw * 0.8), K.col(walls[i % 5]), { y: hh / 2, cast: false }));
    hs.add(K.mesh(new THREE.ConeGeometry(hw * 0.78, 1.6, 4), K.col(roofs[i % 3]), { y: hh + 0.8, ry: Math.PI / 4, s: [1, 1, 0.8], cast: false }));
    g.add(hs);
  }
  return g;
};

// ---------------------------------------------------------------- crowd strips (one painted row of seated fans)
const SKINS = ["#8d5a3b", "#a06a46", "#b07a52", "#c99067", "#d9a07c", "#7a4a30"];
const SHIRTS = ["#d93b3b", "#2fa35a", "#f4f1ea", "#f4cf3a", "#3a8fd8", "#e2455a", "#2fa35a", "#d93b3b", "#ffffff", "#f08a3c"];
const crowdTex = (key, dens, seed, cheer = 0.25) => ctex(key, 1024, 128, (g) => {
  const r = rng(seed), n = 22, w = 1024 / n;
  g.clearRect(0, 0, 1024, 128);
  const seat = ["#c23b3b", "#2a8a4a", "#e9e6dc"];
  for (let i = 0; i < n; i++) {
    const x = i * w + w / 2 + (r() - 0.5) * 6;
    g.fillStyle = seat[(i + seed) % 3]; g.strokeStyle = INK; g.lineWidth = 3;
    g.beginPath(); g.roundRect(x - 0.36 * w, 74, 0.72 * w, 54, 8); g.fill(); g.stroke();
    if (r() > dens) continue;
    const shirt = SHIRTS[Math.floor(r() * SHIRTS.length)], skin = SKINS[Math.floor(r() * SKINS.length)], up = r() < cheer;
    // arms up behind the head
    if (up) { g.strokeStyle = skin; g.lineWidth = 7; g.lineCap = "round"; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 12, 64); g.lineTo(x + s * 22, 22 + 8 * r()); g.stroke(); } }
    g.fillStyle = shirt; g.strokeStyle = INK; g.lineWidth = 3.5;
    g.beginPath(); g.roundRect(x - 0.3 * w, 52, 0.6 * w, 80, 14); g.fill(); g.stroke();
    g.fillStyle = skin; g.beginPath(); g.arc(x, 36, 15, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = r() < 0.15 ? "#f4cf3a" : "#1e1410";
    g.beginPath(); g.arc(x, 31, 15.5, Math.PI * 1.05, Math.PI * 1.95); g.closePath(); g.fill();
    if (r() < 0.12) { g.fillStyle = ["#d93b3b", "#2fa35a", "#f4cf3a"][Math.floor(r() * 3)]; g.beginPath(); g.ellipse(x, 22, 17, 7, 0, Math.PI, 0); g.fill(); g.stroke(); }
  }
});
/** a stand: stepped concrete (rows x stepD deep, stepH rise) along L, crowd strips per row; local +x = away from the pitch */
const stand = (L, rows, stepD, stepH, h0, seed, roof = false) => {
  const g = new THREE.Group(), sh = new THREE.Shape();
  sh.moveTo(0, 0); sh.lineTo(0, h0);
  for (let i = 0; i < rows; i++) { const y = h0 + i * stepH; sh.lineTo(i * stepD, y); sh.lineTo((i + 1) * stepD, y); }
  const D = rows * stepD, top = h0 + (rows - 1) * stepH;
  sh.lineTo(D, top + 1.4); sh.lineTo(D + 0.4, top + 1.4); sh.lineTo(D + 0.4, 0); sh.lineTo(0, 0);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false }); geo.translate(0, 0, -L / 2);
  g.add(K.mesh(geo, K.col("#c9c2b4"), { cast: false }));
  g.add(K.mesh(B(0.25, 0.9, L), K.col("#f4f1ea"), { x: -0.05, y: h0 + 0.45, cast: false }));
  const full = new THREE.Group(), sparse = new THREE.Group(); full.name = "full"; sparse.name = "sparse";
  for (let i = 0; i < rows; i++) {
    for (const [grp, dens, key] of [[full, 0.93, "cf"], [sparse, 0.1, "cs"]]) {
      const t = K.tex(crowdTex(key + ((seed + i) % 4), dens, 7 + ((seed + i) % 4) * 13), L / 12, 1);
      t.offset.x = (i * 0.37 + seed * 0.21) % 1;
      const m = K.mesh(new THREE.PlaneGeometry(L, 1.31), K.lam(`crowd${key}${seed}_${i}`, { map: t, alphaTest: 0.5, side: THREE.DoubleSide }), { cast: false });
      m.position.set(i * stepD + 0.5 * stepD, h0 + i * stepH + 0.62, 0); m.rotation.y = -Math.PI / 2;
      m.userData.y0 = m.position.y; m.userData.ph = i * 1.7 + seed;
      grp.add(m);
    }
  }
  g.add(full, sparse);
  g.userData = { full, sparse };
  if (roof) {
    g.add(K.mesh(B(D - 1.5, 0.25, L + 1), K.col("#e9e6dc"), { x: D / 2 + 1.2, y: top + 4.6, cast: true }));
    g.add(K.mesh(B(D - 1.5, 0.5, 0.3), K.col("#d93b3b"), { x: D / 2 + 1.2, y: top + 4.35, z: L / 2 + 0.5, cast: false }));
    for (let z = -L / 2 + 4; z <= L / 2 - 4; z += 12) g.add(K.mesh(B(0.3, 4.8, 0.3), K.col("#9a9fa8"), { x: D, y: top + 2.3, z }));
  }
  return g;
};

// ---------------------------------------------------------------- 1. the stadium
// pitch 42 x 64 m, long axis along z; the north goal (z = -32) is the one the red team scores into; scoreboard behind it
export const PITCH = { hw: 21, hl: 32, goalW: 7.32, goalH: 2.44 };
export class Estadio extends SetBase {
  constructor() {
    super("stad");
    const { hw, hl } = PITCH;
    this.add(K.mesh(new THREE.PlaneGeometry(1400, 1400), K.lam("redEarth", { color: "#6f9e4a" }), { rx: -Math.PI / 2, y: -0.03, cast: false }));
    // grass with mowing stripes
    const stripes = penTex("pitchStripes", 512, 2048, (p) => {
      const g = p.g, r = rng(5);
      for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? "#5aa646" : "#66b350"; g.fillRect(0, (i * 2048) / 14, 512, 2048 / 14 + 1); }
      for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? "rgba(40,90,30,0.13)" : "rgba(200,240,150,0.10)"; g.fillRect(r() * 512, r() * 2048, 2, 3 + r() * 4); }
    });
    this.add(K.mesh(new THREE.PlaneGeometry(52, 78), K.lam("pitchM", { map: stripes }), { rx: -Math.PI / 2, cast: false }));
    // lines (thin planes, crisp at any distance)
    const lm = K.lam("lineM", { color: "#f7f7f0" }), lw = 0.14, ly = 0.012;
    const seg = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0) + lw; const m = K.mesh(new THREE.PlaneGeometry(L, lw), lm, { cast: false }); m.position.set((x0 + x1) / 2, ly, (z0 + z1) / 2); m.rotation.set(-Math.PI / 2, 0, -Math.atan2(z1 - z0, x1 - x0)); return this.add(m); };
    const rect = (x0, z0, x1, z1) => { seg(x0, z0, x1, z0); seg(x1, z0, x1, z1); seg(x1, z1, x0, z1); seg(x0, z1, x0, z0); };
    const ring = (x, z, r, a0 = 0, al = Math.PI * 2) => { const m = K.mesh(new THREE.RingGeometry(r - lw / 2, r + lw / 2, 96, 1, a0, al), lm, { cast: false }); m.position.set(x, ly, z); m.rotation.x = -Math.PI / 2; return this.add(m); };
    const dot = (x, z, r = 0.16) => { const m = K.mesh(new THREE.CircleGeometry(r, 20), lm, { cast: false }); m.position.set(x, ly, z); m.rotation.x = -Math.PI / 2; this.add(m); };
    rect(-hw, -hl, hw, hl); seg(-hw, 0, hw, 0); ring(0, 0, 6.5); dot(0, 0, 0.2);
    for (const s of [-1, 1]) {
      rect(-13, s * hl, 13, s * (hl - 12)); rect(-6, s * hl, 6, s * (hl - 4.5)); dot(0, s * (hl - 8.5));
      const a = Math.asin(3.5 / 6.5); // arc outside the box only
      ring(0, s * (hl - 8.5), 6.5, s < 0 ? Math.PI + a : a, Math.PI - 2 * a);
      for (const sx of [-1, 1]) ring(sx * hw, s * hl, 0.8, sx > 0 ? (s < 0 ? Math.PI / 2 : Math.PI) : (s < 0 ? 0 : -Math.PI / 2), Math.PI / 2);
    }
    // corner flags
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      this.add(K.mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), K.col("#f4f1ea"), { x: sx * hw, y: 0.75, z: sz * hl }));
      const f = K.mesh(new THREE.PlaneGeometry(0.45, 0.32), K.lam("cflag", { color: "#f4cf3a", side: THREE.DoubleSide }), { x: sx * hw + 0.24, y: 1.32, z: sz * hl, cast: false }); this.add(f);
    }
    // goals with nets; the north net's back panel can bulge
    this.goals = {};
    for (const s of [-1, 1]) this.goals[s] = this.goal(s);
    // advertising-free perimeter boards: Madagascar colours and stars
    const boardTex = penTex("boards", 2048, 96, (p) => {
      const g = p.g, cols = ["#1f3f99", "#f4cf3a", "#1f3f99"];
      for (let i = 0; i < 12; i++) { g.fillStyle = cols[i % 3]; g.fillRect(i * (2048 / 12), 0, 2048 / 12 + 1, 96); txt(g, "★", i * (2048 / 12) + 2048 / 24, 50, 64, i % 3 === 1 ? "#1f3f99" : "#f4cf3a"); }
    });
    const bm = K.lam("boardM", { map: boardTex, side: THREE.DoubleSide });
    for (const s of [-1, 1]) {
      this.add(K.mesh(new THREE.PlaneGeometry(70, 0.95), bm, { x: s * 24.6, y: 0.48, rz: 0, ry: s * -Math.PI / 2, cast: false }));
      this.add(K.mesh(new THREE.PlaneGeometry(48, 0.95), bm, { z: s * 36.2, y: 0.48, ry: s < 0 ? 0 : Math.PI, cast: false }));
    }
    // stands: east, west (with a roof), behind both goals
    const rows = 12, stepD = 0.85, stepH = 0.48, h0 = 0.95;
    this.stands = [];
    const mk = (L, pos, ry, seed, roof) => { const st = stand(L, rows, stepD, stepH, h0, seed, roof); st.position.copy(pos); st.rotation.y = ry; this.add(st); this.stands.push(st); return st; };
    mk(74, V(26.4, 0, 0), 0, 1, false);
    mk(74, V(-26.4, 0, 0), Math.PI, 2, true);
    mk(50, V(0, 0, -38.2), Math.PI / 2, 3, false);
    mk(50, V(0, 0, 38.2), -Math.PI / 2, 4, false);
    this.crowd("full");
    // the scoreboard (its face is an fx card from story.js at z = SCORE.z, facing +z)
    this.scoreboard = new THREE.Group(); this.add(this.scoreboard);
    for (const x of [-4.2, 4.2]) this.scoreboard.add(K.mesh(B(0.5, 7.0, 0.5), K.col("#5a606b"), { x, y: 3.5, z: -50.4 }));
    this.scoreboard.add(K.mesh(B(12.9, 8.6, 0.7), K.col("#2a2f3a"), { y: 7.0 + 4.3, z: -50.4 }));
    this.scoreboard.add(K.mesh(B(13.3, 0.5, 1.0), K.col("#1f3f99"), { y: 7.0 + 8.85, z: -50.4 }));
    // floodlights at the corners
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const t = new THREE.Group(); t.position.set(sx * 33, 0, sz * 45); t.rotation.y = Math.atan2(-sx, -sz);
      t.add(K.mesh(new THREE.CylinderGeometry(0.28, 0.55, 26, 10), K.col("#9aa0aa"), { y: 13 }));
      const bank = K.mesh(B(5.2, 3.0, 0.5), K.col("#c9ced6"), { y: 26.6, rx: -0.35 }); t.add(bank);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) t.add(K.mesh(B(1.0, 0.7, 0.1), K.col("#f4f1e6"), { x: -1.9 + i * 1.27, y: 25.8 + j * 0.85, z: 0.3 + j * 0.3, rx: -0.35, cast: false }));
      this.add(t);
    }
    // dugouts on the west touchline
    for (const z of [-6.5, 6.5]) {
      const d = new THREE.Group(); d.position.set(-23.6, 0, z);
      d.add(K.mesh(B(0.15, 2.1, 5.2), K.col("#e9e6dc"), { x: -0.7, y: 1.05 }), K.mesh(B(1.7, 0.12, 5.4), K.col("#1f3f99"), { y: 2.15, rz: -0.08 }));
      d.add(K.mesh(B(1.5, 2.1, 0.12), K.col("#e9e6dc"), { y: 1.05, z: 2.6 }), K.mesh(B(1.5, 2.1, 0.12), K.col("#e9e6dc"), { y: 1.05, z: -2.6 }));
      d.add(K.mesh(B(0.6, 0.45, 4.8), K.col("#2a8a4a"), { x: -0.25, y: 0.22 }));
      this.add(d);
    }
    // outside: highlands of red earth with houses, baobabs and traveller's trees
    for (const [x, z, R, H, s, n] of [[-150, -260, 120, 46, 1, 9], [60, -300, 140, 58, 2, 10], [240, -200, 110, 40, 3, 7], [-280, -80, 100, 38, 4, 6],
      [280, 40, 120, 44, 5, 8], [-240, 200, 120, 40, 6, 7], [120, 260, 130, 46, 7, 8], [-60, 300, 120, 42, 8, 7]]) this.add(redHill(x, z, R, H, s, n));
    for (const [x, z, h] of [[-46, -30, 13], [-50, 12, 15], [47, -22, 14], [52, 20, 12], [-30, -62, 14], [36, -64, 13], [-34, 62, 13], [30, 66, 15], [0, -70, 12]]) this.add(at(palm(h * 0.8, x * 3 + z), V(x, 0, z)));
    for (const [x, z, h] of [[-42, -8, 7], [-43, 30, 7.5], [43, 4, 6.5], [44, 38, 7], [-14, -58, 7], [16, -59, 6.5], [-12, 58, 7], [14, 59, 7.5]]) this.add(at(palm(h, Math.round(x + z)), V(x, 0, z)));
    for (const [x, z, h] of [[-55, -48, 9], [56, -50, 8.5], [-57, 48, 9], [58, 50, 8]]) this.add(at(palm(h, x + z), V(x, 0, z)));
    this.clouds = new K.Clouds(this.root, LOOK.day.cloud, [[-160, 120, -460, 220, 0], [60, 150, -520, 260, 1], [230, 110, -430, 200, 2], [-260, 100, 300, 200, 3]]);
    // balls
    this.ball = makeBall(); this.add(this.ball); this.ball.position.set(0, BALL_R, 0);
    this.ball2 = makeBall(); this.add(this.ball2); this.ball2.visible = false;
    this.pileGoal = ballPile(2.0, 1.75, BALL_R * 1.05, 1.65, 3); this.pileGoal.position.set(0, 0, -33.1); this.add(this.pileGoal);
    this.pileBig = ballPile(4.2, 4.4, 0.24, 1.25, 9); this.pileBig.position.set(0, 0, -30.2); this.add(this.pileBig);
    // a pedestal for the lost trophy (shot 7)
    this.pedestal = new THREE.Group();
    this.pedestal.add(K.mesh(B(0.7, 1.0, 0.7), K.col("#f4f1ea"), { y: 0.5 }), K.mesh(B(0.8, 0.1, 0.8), K.col("#c9a24a"), { y: 1.03 }), K.mesh(B(0.8, 0.1, 0.8), K.col("#c9a24a"), { y: 0.05 }));
    this.add(this.pedestal); this.pedestal.visible = false;
  }
  goal(s) {
    const g = new THREE.Group(); g.position.set(0, 0, s * PITCH.hl); g.rotation.y = s < 0 ? 0 : Math.PI;
    const W = PITCH.goalW / 2, Hh = PITCH.goalH, r = 0.07, post = K.col("#f9f9f4"), D = 2.0;
    for (const x of [-W, W]) g.add(K.mesh(new THREE.CylinderGeometry(r, r, Hh, 12), post, { x, y: Hh / 2 }));
    g.add(K.mesh(new THREE.CylinderGeometry(r, r, 2 * W + 2 * r, 12), post, { y: Hh, rz: Math.PI / 2 }));
    const bar = K.col("#8a9098");
    for (const x of [-W, W]) { g.add(K.mesh(new THREE.CylinderGeometry(0.03, 0.03, Hh * 0.92, 6), bar, { x, y: Hh * 0.46, z: -D })); g.add(K.mesh(new THREE.CylinderGeometry(0.03, 0.03, D, 6), bar, { x, y: 0.03, z: -D / 2, rx: Math.PI / 2 })); }
    const netT = ctex("netTex", 128, 128, (gg) => { gg.clearRect(0, 0, 128, 128); gg.strokeStyle = "#ffffff"; gg.lineWidth = 9; gg.beginPath(); gg.moveTo(0, 0); gg.lineTo(128, 128); gg.moveTo(128, 0); gg.lineTo(0, 128); gg.stroke(); });
    const nm = (rx, ry) => { const t = K.tex(netT, rx, ry); return K.lam("netM" + rx.toFixed(1) + ry.toFixed(1), { map: t, alphaTest: 0.35, side: THREE.DoubleSide }); };
    const back = new THREE.PlaneGeometry(2 * W, Hh * 0.92, 28, 10), CELL = 0.17;
    const bm = K.mesh(back, nm(2 * W / CELL, Hh * 0.92 / CELL), { y: Hh * 0.46, z: -D, cast: false }); g.add(bm);
    const topG = new THREE.PlaneGeometry(2 * W, Math.hypot(D, Hh * 0.08)), tm = K.mesh(topG, nm(2 * W / CELL, D / CELL), { y: Hh * 0.96, z: -D / 2, rx: -Math.PI / 2 + 0.04, cast: false }); g.add(tm);
    for (const x of [-W, W]) {
      const sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, Hh), new THREE.Vector2(D, Hh * 0.92), new THREE.Vector2(D, 0)]);
      const sm = K.mesh(new THREE.ShapeGeometry(sh), nm(D / CELL, Hh / CELL), { x, ry: Math.PI / 2, cast: false }); g.add(sm);
    }
    for (const c of g.children) if (c.material && c.material.alphaTest > 0) K.noink(c);
    g.userData.back = bm; g.userData.base = Float32Array.from(back.attributes.position.array);
    this.add(g);
    return g;
  }
  /** push the back net out around local (x, y) by amount a (m) */
  bulge(s, x, y, a) {
    const g = this.goals[s], m = g.userData.back, pos = m.geometry.attributes.position, base = g.userData.base;
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3], by = base[i * 3 + 1] + PITCH.goalH * 0.46;
      const k = Math.exp(-((bx - x) ** 2 + (by - y) ** 2) / 1.2);
      pos.setZ(i, base[i * 3 + 2] - a * k);
    }
    pos.needsUpdate = true;
  }
  crowd(kind) { for (const st of this.stands) { st.userData.full.visible = kind === "full"; st.userData.sparse.visible = kind === "sparse"; } }
  /** cheering crowd: rows hop (k 0..1) */
  cheer(t, k) {
    for (const st of this.stands) for (const grp of [st.userData.full, st.userData.sparse]) for (const m of grp.children)
      m.position.y = m.userData.y0 + k * 0.09 * Math.max(0, Math.sin(t * 10 + m.userData.ph));
  }
  reset() {
    this.ball.visible = true; this.ball2.visible = false; this.pileGoal.visible = false; this.pileBig.visible = false; this.pedestal.visible = false;
    this.crowd("full"); this.cheer(0, 0); this.bulge(-1, 0, 1, 0); this.bulge(1, 0, 1, 0); this.scoreboard.visible = true;
  }
}
export const SCORE = { x: 0, y: 11.3, z: -50.02, w: 12.0, h: 7.68 };

// ---------------------------------------------------------------- 2. interior: locker room | federation office | record wall
export class Interior extends SetBase {
  constructor() {
    super("room");
    const room = (cx, floorMat, wallLow, wallHigh, key) => {
      this.add(K.mesh(new THREE.PlaneGeometry(15, 13), floorMat, { x: cx, rx: -Math.PI / 2, cast: false }));
      this.add(K.mesh(B(15, 1.4, 0.3), wallLow, { x: cx, y: 0.7, z: -6.2, cast: false }), K.mesh(B(15, 3.4, 0.3), wallHigh, { x: cx, y: 1.4 + 1.7, z: -6.2, cast: false }));
      for (const s of [-1, 1]) this.add(K.mesh(B(0.3, 1.4, 13), wallLow, { x: cx + s * 7.5, y: 0.7, cast: false }), K.mesh(B(0.3, 3.4, 13), wallHigh, { x: cx + s * 7.5, y: 3.1, cast: false }));
    };
    // ---- A. locker room (x = -24)
    const tiles = (key, c1, c2, n) => ctex(key, 256, 256, (g) => { const s = 256 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? c1 : c2; g.fillRect(i * s, j * s, s, s); } g.strokeStyle = "rgba(60,70,90,0.35)"; g.lineWidth = 2; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 256); g.moveTo(0, i * s); g.lineTo(256, i * s); g.stroke(); } });
    room(-24, K.lam("lockFloor", { map: K.tex(tiles("lockFloorT", "#d9e2ea", "#c9d4de", 4), 8, 7) }), K.lam("lockLow", { map: K.tex(tiles("lockLowT", "#5f8fc4", "#6a98ca", 4), 8, 1) }), K.col("#f1e9d8"), "A");
    const lockerT = penTex("lockerT", 256, 512, (p) => { const g = p.g; g.fillStyle = "#c8392f"; g.fillRect(0, 0, 256, 512); g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(6, 6, 244, 500);
      g.fillStyle = "#9a2a22"; for (let i = 0; i < 5; i++) g.fillRect(70, 50 + i * 22, 116, 10); g.fillStyle = "#e9e6dc"; g.fillRect(200, 250, 18, 60); });
    const lm = K.lam("lockerM", { map: lockerT });
    for (let i = 0; i < 12; i++) { const x = -24 - 6.6 + i * 1.2; this.add(K.mesh(B(1.12, 2.3, 0.55), [K.col("#a8302a"), K.col("#a8302a"), K.col("#a8302a"), K.col("#a8302a"), lm, lm], { x, y: 1.15, z: -5.75 })); }
    // number plates on lockers
    for (let i = 0; i < 12; i++) { const n = i + 1, pl = picture(penTex("lockNum" + n, 128, 96, (p) => { p.g.fillStyle = "#f4f1ea"; p.g.fillRect(0, 0, 128, 96); txt(p.g, String(n), 64, 50, 66, "#1e1e24"); }), 0.34, 0.25); pl.position.set(-24 - 6.6 + i * 1.2, 2.0, -5.46); this.add(pl); }
    // the bench and a few bags/towels
    this.add(K.mesh(B(6.5, 0.12, 0.7), K.lam("benchPl", { map: K.tex(planksHD(), 2, 0.5), color: "#c08a5a" }), { x: -24, y: 0.48, z: -2.6 }));
    for (const x of [-26.8, -21.2]) this.add(K.mesh(B(0.12, 0.48, 0.6), K.col("#6e4a30"), { x, y: 0.24, z: -2.6 }));
    this.add(K.mesh(B(0.9, 0.12, 0.5), K.col("#f4f1ea"), { x: -26, y: 0.6, z: -2.6 }), K.mesh(B(0.7, 0.4, 0.45), K.col("#2a8a4a"), { x: -21.8, y: 0.74, z: -2.6 }));
    // the easel for the tactics board (the board is an fx card: BOARD)
    const easel = new THREE.Group(); easel.position.set(-24, 0, -3.9);
    for (const [x, z, rz, rx] of [[-0.55, 0.12, 0.1, -0.1], [0.55, 0.12, -0.1, -0.1], [0, -0.45, 0, 0.28]]) easel.add(K.mesh(new THREE.CylinderGeometry(0.035, 0.04, 2.6, 6), K.col("#6e4a30"), { x, y: 1.25, z, rz, rx }));
    easel.add(K.mesh(B(1.5, 0.08, 0.14), K.col("#6e4a30"), { y: 0.98, z: 0.16 }));
    this.add(easel);
    for (const x of [-28, -20]) this.add(K.mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 20), K.glow(3, 2.9, 2.6), { x, y: 4.45, z: -2, cast: false }));
    // ---- B. the federation office (x = 0)
    room(0, K.lam("offFloor", { map: K.tex(planksHD(), 3, 3), color: "#b8865a" }), K.lam("offLow", { map: K.tex(planksHD(), 3, 0.4), color: "#8a5a3a" }), K.col("#efe4cc"), "B");
    const win = penTex("offWin", 512, 384, (p) => { const g = p.g; g.fillStyle = "#e9dcc0"; g.fillRect(0, 0, 512, 384); const gr = g.createLinearGradient(0, 30, 0, 350); gr.addColorStop(0, "#9fd0f2"); gr.addColorStop(1, "#d9eefa"); g.fillStyle = gr; g.fillRect(30, 30, 452, 324);
      g.fillStyle = "#7aa860"; g.beginPath(); g.ellipse(160, 360, 220, 90, 0, Math.PI, 0); g.fill(); g.fillStyle = "#b9653e"; g.beginPath(); g.ellipse(390, 370, 200, 70, 0, Math.PI, 0); g.fill();
      g.fillStyle = "#e9dcc0"; g.fillRect(250, 30, 12, 324); g.fillRect(30, 186, 452, 12); g.strokeStyle = "#6e4a30"; g.lineWidth = 12; g.strokeRect(30, 30, 452, 324); });
    const wm = picture(win, 3.2, 2.4); wm.position.set(-3.2, 2.9, -6.03); this.add(wm);
    const painting = penTex("offPaintPoy", 900, 660, (p) => fxCidade(p, { glint: 0.3 }));
    const pm = picture(painting, 1.9, 1.393); pm.position.set(2.6, 2.9, -6.03); this.add(pm);
    // flag pole (flag = fx card from story.js at FLAG)
    this.add(K.mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.3, 8), K.col("#c9a24a"), { x: 5.6, y: 1.65, z: -5.2 }), K.mesh(new THREE.SphereGeometry(0.08, 10, 8), K.col("#e6b93a"), { x: 5.6, y: 3.33, z: -5.2 }));
    // desk, nameplate, chairs, papers, gavel
    const deskM = K.lam("deskM", { map: K.tex(planksHD(), 1.5, 0.5), color: "#8a5232" });
    this.add(K.mesh(B(4.6, 0.12, 1.4), deskM, { y: 0.86, z: -2.6 }), K.mesh(B(4.5, 0.8, 0.1), deskM, { y: 0.42, z: -1.95 }));
    for (const x of [-2.2, 2.2]) this.add(K.mesh(B(0.1, 0.8, 1.3), deskM, { x, y: 0.42, z: -2.6 }));
    const plate = picture(penTex("namePlate", 768, 160, (p) => { const g = p.g; g.fillStyle = "#3a2a1e"; g.fillRect(0, 0, 768, 160); g.strokeStyle = "#e6b93a"; g.lineWidth = 8; g.strokeRect(12, 12, 744, 136); txt(g, "POYAIS", 384, 84, 104, "#f4d36a"); }), 1.8, 0.375);
    plate.scale.set(0.68, 0.68, 1); plate.position.set(0, 1.02, -2.0); plate.rotation.x = -0.25; this.add(plate);
    this.add(K.mesh(B(1.27, 0.27, 0.08), K.col("#3a2a1e"), { y: 1.015, z: -2.05, rx: -0.25 }));
    for (const x of [-1.05, 0, 1.05]) { this.add(K.mesh(B(0.85, 1.8, 0.15), K.col("#3a2a2a"), { x, y: 1.55, z: -3.9 }), K.mesh(B(0.8, 0.12, 0.8), K.col("#4a3434"), { x, y: 0.68, z: -3.45 })); }
    for (const [x, rz] of [[-1.3, 0.1], [1.2, -0.2], [0.2, 0.05]]) this.add(K.mesh(B(0.42, 0.012, 0.3), K.col("#fbf6e6"), { x, y: 0.93, z: -2.35, ry: rz }));
    const gav = new THREE.Group(); gav.position.set(1.75, 0.95, -2.3); gav.rotation.y = 0.6;
    gav.add(K.mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 10), K.col("#6e4a30"), { rz: Math.PI / 2 }), K.mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), K.col("#6e4a30"), { z: 0.16, rx: Math.PI / 2 }));
    this.add(gav); this.gavel = gav;
    // ---- C. the council chamber (x = 24): panelled walls, the long table, chairs, the plaque
    room(24, K.lam("camFloor", { map: K.tex(planksHD(), 3, 3), color: "#a8764e" }), K.lam("camLow", { map: K.tex(planksHD(), 3, 0.4), color: "#7a4a2e" }), K.col("#e9dcc0"), "C");
    const plaque = picture(penTex("camPlaque", 1024, 256, (p) => { const g = p.g; g.fillStyle = "#3a2a1e"; g.fillRect(0, 0, 1024, 256); g.strokeStyle = "#e6b93a"; g.lineWidth = 10; g.strokeRect(14, 14, 996, 228);
      txt(g, "ESCRITÓRIO DE POYAIS", 512, 132, 76, "#f4d36a"); }), 2.5, 0.625);
    plaque.position.set(24, 3.75, -6.03); this.add(plaque);
    const camT = K.lam("camTable", { map: K.tex(planksHD(), 2, 0.5), color: "#7a4a2e" });
    this.add(K.mesh(B(6.4, 0.12, 1.3), camT, { x: 24, y: 0.86, z: -2.7 }), K.mesh(B(6.3, 0.8, 0.1), camT, { x: 24, y: 0.42, z: -2.1 }));
    for (const x of [20.9, 27.1]) this.add(K.mesh(B(0.1, 0.8, 1.2), camT, { x, y: 0.42, z: -2.7 }));
    for (const x of [21.75, 23.25, 24, 24.75, 26.25]) this.add(K.mesh(B(0.66, 1.6, 0.14), K.col("#5a2a2a"), { x, y: 1.45, z: -3.95 }), K.mesh(B(0.62, 0.12, 0.7), K.col("#6a3434"), { x, y: 0.68, z: -3.5 }));
    for (const [x, rz] of [[21.8, 0.12], [23.1, -0.1], [24.6, 0.06], [26.0, -0.14]]) this.add(K.mesh(B(0.42, 0.012, 0.3), K.col("#fbf6e6"), { x, y: 0.93, z: -2.45, ry: rz }));
    for (const x of [22.2, 25.8]) this.add(K.mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.28, 8), K.col("#3a3a40"), { x, y: 1.06, z: -2.3 }), K.mesh(new THREE.SphereGeometry(0.05, 10, 8), K.col("#2a2a30"), { x, y: 1.22, z: -2.3 }));
    this.add(K.mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.3, 8), K.col("#c9a24a"), { x: 29.6, y: 1.65, z: -5.2 }), K.mesh(new THREE.SphereGeometry(0.08, 10, 8), K.col("#e6b93a"), { x: 29.6, y: 3.33, z: -5.2 }));
    this.add(K.mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 24), K.glow(3, 2.8, 2.4), { x: 24, y: 4.45, z: -3.0, cast: false }));
  }
  reset() {}
}
export const BOARD = { x: -24, y: 1.95, z: -3.78, w: 1.36, h: 1.85 };
export const FLAG = { x: 6.5, y: 2.75, z: -5.18, w: 1.75, h: 1.18 };
export const FLAG2 = { x: 30.5, y: 2.75, z: -5.18, w: 1.75, h: 1.18 }; // the chamber's flag pole

// ---------------------------------------------------------------- 3. the desk (seen from above)
export class Mesa extends SetBase {
  constructor() {
    super("room");
    this.add(K.mesh(new THREE.PlaneGeometry(60, 60), K.col("#6a5a4e"), { y: -0.8, rx: -Math.PI / 2, cast: false }));
    const top = K.lam("mesaTop", { map: K.tex(planksHD(), 2.2, 1.4), color: "#c08a5a" });
    this.add(K.mesh(B(6.5, 0.12, 4.2), top, { y: -0.06 }));
    this.add(K.mesh(B(2.2, 0.01, 1.5), K.col("#2f5f4a"), { x: -1.6, y: 0.005, z: 0.2, cast: false }));
    // props around the edges
    const cup = K.cup(); cup.position.set(2.1, 0, -1.2); cup.scale.setScalar(1.3); this.add(cup);
    const pencil = new THREE.Group(); pencil.position.set(1.5, 0.03, 0.9); pencil.rotation.y = 0.7;
    pencil.add(K.mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6), K.col("#f4cf3a"), { rz: Math.PI / 2 }), K.mesh(new THREE.ConeGeometry(0.025, 0.07, 6), K.col("#e8c9a0"), { x: 0.285, rz: -Math.PI / 2 }));
    this.add(pencil);
    this.add(K.mesh(B(0.5, 0.05, 0.34), K.col("#2a2a34"), { x: -2.4, y: 0.025, z: -1.3 }), K.mesh(B(0.44, 0.012, 0.28), K.col("#b8242c"), { x: -2.4, y: 0.052, z: -1.3, cast: false }));
    const stampT = new THREE.Group(); stampT.position.set(-1.9, 0, -1.55); stampT.rotation.y = 0.4;
    stampT.add(K.mesh(B(0.26, 0.06, 0.16), K.col("#6e4a30"), { y: 0.03 }), K.mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.2, 10), K.col("#6e4a30"), { y: 0.16 }), K.mesh(new THREE.SphereGeometry(0.07, 12, 10), K.col("#8a2a2a"), { y: 0.3 }));
    this.add(stampT);
    const plant = new THREE.Group(); plant.position.set(2.6, 0, 1.4);
    plant.add(K.mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.35, 16), K.col("#c2643a"), { y: 0.17 }));
    for (let i = 0; i < 7; i++) { const a = i * 0.9; plant.add(K.mesh(new THREE.SphereGeometry(0.14, 10, 8), K.col("#5a9450"), { x: Math.cos(a) * 0.13, y: 0.42 + 0.06 * (i % 3), z: Math.sin(a) * 0.13 })); }
    this.add(plant);
  }
  reset() {}
}


// ---------------------------------------------------------------- 4. mar: the sea off Pernambuco (the coast far to the north, z -330)
//   the boats and ships are built once at the origin; story.js places and rocks them per shot (S.fish[i], S.fr, S.br[i])
const fishingBoat = (hull = "#2f5f9a", cabin = "#f4f1ea") => {
  const g = new THREE.Group(), H = K.col(hull), deck = K.col("#c9a26a"), wood = K.col("#7a5a3a");
  g.add(K.mesh(B(2.4, 1.1, 5.6), H, { y: 0.25 }));
  g.add(K.mesh(B(1.7, 1.1, 1.7), H, { y: 0.25, z: 2.8, ry: Math.PI / 4 }));
  g.add(K.mesh(B(2.5, 0.14, 5.7), deck, { y: 0.86 }), K.mesh(B(1.8, 0.14, 1.8), deck, { y: 0.855, z: 2.8, ry: Math.PI / 4 }));
  g.add(K.mesh(B(2.46, 0.14, 5.66), K.col("#f4f1ea"), { y: 0.62 }));
  g.add(K.mesh(B(1.5, 1.2, 1.6), K.col(cabin), { y: 1.5, z: -1.5 }), K.mesh(B(1.7, 0.12, 1.8), K.col("#c8392f"), { y: 2.16, z: -1.5 }));
  g.add(K.mesh(B(1.3, 0.42, 0.04), K.col("#2a3a4a"), { y: 1.7, z: -0.69, cast: false }));
  g.add(K.mesh(new THREE.CylinderGeometry(0.06, 0.07, 4.2, 8), wood, { y: 2.9, z: 0.6 }));
  for (const [x, z] of [[-0.6, 1.2], [0.5, 1.4], [-0.1, 2.35]]) g.add(K.mesh(B(0.62, 0.42, 0.5), K.col("#b08a5a"), { x, y: 1.14, z }));
  for (const [x, z] of [[-0.6, 1.2], [0.5, 1.4], [-0.1, 2.35]]) for (const dx of [-0.2, 0, 0.2]) g.add(K.mesh(B(0.03, 0.43, 0.52), K.col("#6e4a30"), { x: x + dx, y: 1.145, z, cast: false }));
  g.flagAt = [0, 4.6, 0.6];
  return g;
};
const warship = (hull = "#8d949c") => {
  const g = new THREE.Group(), Hm = K.col(hull), dk = K.col("#6a7078"), dark = K.col("#33383f");
  g.add(K.mesh(B(5.0, 2.6, 30), Hm, { y: 0.6 }), K.mesh(B(3.54, 2.6, 3.54), Hm, { y: 0.6, z: 15, ry: Math.PI / 4 }));
  g.add(K.mesh(B(5.06, 0.1, 30.06), dk, { y: 1.93 }), K.mesh(B(3.6, 0.1, 3.6), dk, { y: 1.925, z: 15, ry: Math.PI / 4 }));
  g.add(K.mesh(B(5.1, 0.3, 30.1), K.col("#f2f0ea"), { y: 1.55, cast: false }));
  g.add(K.mesh(B(3.6, 2.0, 8), Hm, { y: 2.95, z: 2 }), K.mesh(B(3.0, 1.6, 3.6), Hm, { y: 4.75, z: 3.4 }));
  g.add(K.mesh(B(3.04, 0.5, 0.06), dark, { y: 5.0, z: 5.21, cast: false }));
  for (const s of [-1, 1]) g.add(K.mesh(B(0.06, 0.5, 2.6), dark, { x: s * 1.52, y: 5.0, z: 3.4, cast: false }));
  g.add(K.mesh(new THREE.CylinderGeometry(0.9, 1.0, 3.4, 14), Hm, { y: 4.6, z: -2.4 }), K.mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.5, 14), dark, { y: 6.5, z: -2.4 }));
  g.add(K.mesh(new THREE.CylinderGeometry(0.08, 0.1, 6, 8), dark, { y: 8.4, z: 1.2 }), K.mesh(B(2.4, 0.12, 0.12), dark, { y: 10.0, z: 1.2 }));
  g.add(K.mesh(B(1.2, 0.5, 0.3), dark, { y: 10.8, z: 1.2 }));
  for (const [z, ry] of [[9.5, 0], [-11, Math.PI]]) { const t = new THREE.Group(); t.position.set(0, 1.98, z); t.rotation.y = ry;
    t.add(K.mesh(B(2.0, 0.9, 2.2), Hm, { y: 0.45 }), K.mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.6, 8), dark, { y: 0.55, z: 1.9, rx: Math.PI / 2 }));
    g.add(t); }
  for (const s of [-1, 1]) g.add(K.mesh(B(0.05, 0.5, 26), K.col("#d8d8d0"), { x: s * 2.45, y: 2.25, cast: false }));
  g.flagAt = [0, 11.6, 1.2]; g.sternFlag = [0, 3.2, -14.6];
  return g;
};

/** a two-masted sailing ship of the 1820s, bow toward +z: dark hull with a yellow band, square white sails, a red flag */
const veleiro = () => {
  const g = new THREE.Group(), hull = K.col("#5a3a24"), band = K.col("#e6c35a"), deck = K.col("#b08a5a"), wood = K.col("#6b4a30"), sail = K.col("#f4efe0");
  g.add(K.mesh(B(3.2, 1.8, 11), hull, { y: 0.5 }));
  g.add(K.mesh(B(2.26, 1.8, 2.26), hull, { y: 0.5, z: 5.5, ry: Math.PI / 4 }));
  g.add(K.mesh(B(3.26, 0.22, 11.06), band, { y: 1.0 }));
  g.add(K.mesh(B(3.3, 0.14, 11.1), deck, { y: 1.42 }));
  g.add(K.mesh(B(3.0, 1.0, 2.2), hull, { y: 1.95, z: -4.4 }));
  g.add(K.mesh(B(3.06, 0.16, 2.26), band, { y: 2.42, z: -4.4 }));
  for (const [z, h] of [[2.4, 10.5], [-1.6, 12]]) {
    g.add(K.mesh(new THREE.CylinderGeometry(0.11, 0.15, h, 8), wood, { y: 1.4 + h / 2, z }));
    for (const [y, w, sh] of [[1.4 + h * 0.4, 4.6, h * 0.34], [1.4 + h * 0.76, 3.5, h * 0.24]]) {
      g.add(K.mesh(new THREE.CylinderGeometry(0.06, 0.06, w + 0.5, 6), wood, { y: y + sh / 2 + 0.06, z, rz: Math.PI / 2 }));
      g.add(K.mesh(B(w, sh, 0.1), sail, { y, z: z + 0.14 }));
    }
  }
  g.add(K.mesh(new THREE.CylinderGeometry(0.06, 0.1, 4.4, 6), wood, { y: 2.1, z: 7.7, rx: Math.PI / 2 - 0.35 }));
  g.add(K.mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.0, 5), wood, { y: 3.4, z: -5.4 }));
  g.add(K.mesh(B(0.05, 0.7, 1.1), K.col("#c8392f"), { y: 4.0, z: -6.0 }));
  return g;
};
export class Mar extends SetBase {
  constructor() {
    super("sea");
    const wave = ctex("seaWave", 256, 256, (g, r) => { g.fillStyle = "#3a9ed6"; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 70; i++) { const x = r() * 256, y = r() * 256, w = 10 + r() * 26; g.strokeStyle = r() < 0.6 ? "rgba(255,255,255,0.35)" : "rgba(20,80,140,0.25)"; g.lineWidth = 2;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 4, x + w, y); g.stroke(); } });
    this.add(K.mesh(new THREE.PlaneGeometry(3000, 3000), K.lam("seaM", { map: K.tex(wave, 260, 260) }), { rx: -Math.PI / 2, y: 0, cast: false }));
    // the coast of Pernambuco far north: a beach, palms, green hills
    this.add(K.mesh(new THREE.PlaneGeometry(1400, 40), K.col("#e8d6a0"), { rx: -Math.PI / 2, y: 0.05, z: -330, cast: false }));
    this.add(K.mesh(new THREE.PlaneGeometry(1400, 200), K.col("#6fae4a"), { rx: -Math.PI / 2, y: 0.1, z: -450, cast: false }));
    for (const [x, z, r, h, c] of [[-260, -470, 140, 55, "#5f9a4a"], [-40, -500, 170, 70, "#558f44"], [220, -480, 150, 60, "#689f52"], [460, -470, 130, 50, "#5f9a4a"], [-480, -460, 120, 45, "#689f52"]])
      this.add(K.hill(x, z, r, h, c, 0.1));
    let s = 3;
    for (let x = -420; x <= 420; x += 26) { const p = palm(9 + (s % 4), s++); p.position.set(x + ((s * 17) % 9) - 4, 0.1, -352 - ((s * 13) % 10)); p.scale.setScalar(1.3); this.add(p); }
    // the boats and the ships (story.js places them)
    this.fish = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => this.add(fishingBoat(["#2f5f9a", "#c8392f", "#2f7a5a", "#e6b93a"][i % 4], i % 3 ? "#f4f1ea" : "#e6dcc6")));
    this.fr = this.add(warship("#7f8a96"));
    this.br = [0, 1, 2].map(() => this.add(warship("#9aa1a8")));
    this.ship = this.add(veleiro());
    this.reset();
  }
  reset() {
    for (const b of [...this.fish, this.fr, ...this.br, this.ship]) { b.visible = false; b.rotation.set(0, 0, 0); }
  }
  /** place a boat/ship: P = [x, z], heading ry (0 = bow toward +z), t = time (it rocks), k = rock amount */
  pose(o, P, ry, t, k = 1, seed = 0) {
    o.visible = true; o.position.set(P[0], 0.06 * k * Math.sin(t * 1.4 + seed), P[1]);
    o.rotation.set(0.02 * k * Math.sin(t * 1.1 + seed * 2), ry, 0.035 * k * Math.sin(t * 0.9 + seed));
  }
}

// ---------------------------------------------------------------- 5. fundo: the sea floor (the lobster's home), x 0, z 0
export class Fundo extends SetBase {
  constructor() {
    super("deep");
    const sand = ctex("seaSand", 512, 512, (g, r) => { g.fillStyle = "#c9c99a"; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 46; i++) { g.strokeStyle = r() < 0.5 ? "rgba(170,150,100,0.4)" : "rgba(255,245,210,0.35)"; g.lineWidth = 3; g.beginPath(); const y = r() * 512;
        g.moveTo(0, y); for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + 6 * Math.sin(x / 30 + i)); g.stroke(); }
      for (let i = 0; i < 300; i++) { g.fillStyle = "rgba(140,120,80,0.35)"; g.fillRect(r() * 512, r() * 512, 2, 2); } });
    this.add(K.mesh(new THREE.PlaneGeometry(240, 240), K.lam("sandM", { map: K.tex(sand, 30, 30) }), { rx: -Math.PI / 2, cast: false }));
    const r = rng(77);
    const clear = (x, z) => z > -2.5 && Math.abs(x) < 4.5; // keep the lobster's stage and the cameras free
    for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, d = 2.4 + r() * 22, x = Math.cos(a) * d, z = Math.sin(a) * d - 4, rk = K.rock(0.3 + r() * 1.1, ["#7a8a8a", "#8f8a86", "#6f7a7e"][i % 3], i + 3); if (clear(x, z)) continue; rk.position.set(x, 0.1, z); this.add(rk); }
    const weed = (h, c) => { const g = new THREE.Group(); for (let k = 0; k < 4; k++) g.add(K.mesh(new THREE.ConeGeometry(0.09, h * (0.7 + 0.3 * ((k * 7) % 3) / 2), 5), K.col(c), { x: (k - 1.5) * 0.12, y: h * 0.4, rz: (k - 1.5) * 0.12 })); return g; };
    for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, d = 5 + r() * 16, x = Math.cos(a) * d, z = Math.sin(a) * d - 6, w = weed(0.5 + r() * 0.9, ["#3f8a4a", "#2f7a3a", "#5a9a3a"][i % 3]); if (clear(x, z)) continue; w.position.set(x, 0, z); this.add(w); }
    for (let i = 0; i < 14; i++) { const a = r() * Math.PI * 2, d = 4.5 + r() * 14, c = ["#f08a7a", "#f4b04a", "#e86aa0", "#ffd07a"][i % 4];
      const g = new THREE.Group(); for (let k = 0; k < 5; k++) g.add(K.mesh(new THREE.SphereGeometry(0.1 + 0.03 * (k % 3), 10, 8), K.col(c), { x: (k % 3 - 1) * 0.12, y: 0.1 + 0.08 * Math.floor(k / 2), z: (k % 2) * 0.08 }));
      const x = Math.cos(a) * d, z = Math.sin(a) * d - 5; if (clear(x, z)) continue; g.position.set(x, 0, z); this.add(g); }
  }
  reset() {}
}


export { smooth, V, ballPile };

// ---------------------------------------------------------------- 6. ilha: Queimada Grande seen from the sea
LIGHTS.seaN = { ...LIGHTS.night, fogNear: 260, fogFar: 1500 };
LOOK.seaN = LOOK.night;
K.GRADE_OF.seaN = "day";
LIGHTS.forest = { ...LIGHTS.day, fogNear: 16, fogFar: 150, fog: "#a9c9b0", el: 58 };
LOOK.forest = LOOK.day;
K.GRADE_OF.forest = "day";
LIGHTS.nightF = { ...LIGHTS.night, fogNear: 14, fogFar: 120 };
LOOK.nightF = LOOK.night;
K.GRADE_OF.nightF = "day";

const LEAVES = ["#3f7a3a", "#4f8a3e", "#2f6a34", "#5a9a44", "#467f3c"];
/** an Atlantic-forest tree: a slim trunk and a lumpy crown */
const tropTree = (h, seed) => {
  const g = new THREE.Group(), r = rng(seed);
  g.add(K.mesh(new THREE.CylinderGeometry(0.12 * h * 0.1 + 0.08, 0.16 * h * 0.1 + 0.12, h, 8), K.col(r() < 0.5 ? "#6b5038" : "#7a5e42"), { y: h / 2 }));
  const n = 4 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = h * 0.12 * r();
    g.add(K.mesh(new THREE.IcosahedronGeometry(h * (0.17 + 0.07 * r()), 1), K.col(LEAVES[Math.floor(r() * LEAVES.length)]), { x: Math.cos(a) * d, y: h * (0.92 + 0.12 * r()), z: Math.sin(a) * d }));
  }
  return g;
};
/** the lighthouse: white tower with a red band, lantern (glass that can glow) and a red cap; returns {g, glass, lampY} */
const lighthouse = (s = 1) => {
  const g = new THREE.Group(), W = K.col("#f4f1ea"), R = K.col("#c8392f");
  g.add(K.mesh(new THREE.CylinderGeometry(1.25 * s, 1.75 * s, 10 * s, 16), W, { y: 5 * s }));
  g.add(K.mesh(new THREE.CylinderGeometry(1.42 * s, 1.5 * s, 1.4 * s, 16), R, { y: 6.4 * s, cast: false }));
  g.add(K.mesh(new THREE.CylinderGeometry(1.7 * s, 1.7 * s, 0.25 * s, 16), K.col("#3a3d45"), { y: 10.1 * s }));
  const glass = K.mesh(new THREE.CylinderGeometry(1.05 * s, 1.05 * s, 1.6 * s, 14), K.col("#5a7a8a"), { y: 11.0 * s, cast: false });
  g.add(glass);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.add(K.mesh(new THREE.CylinderGeometry(0.05 * s, 0.05 * s, 1.6 * s, 5), K.col("#2a2d35"), { x: Math.cos(a) * 1.07 * s, y: 11.0 * s, z: Math.sin(a) * 1.07 * s })); }
  g.add(K.mesh(new THREE.ConeGeometry(1.35 * s, 1.3 * s, 16), R, { y: 12.45 * s }));
  g.add(K.mesh(new THREE.SphereGeometry(0.18 * s, 8, 6), K.col("#3a3d45"), { y: 13.2 * s }));
  // door
  g.add(K.mesh(B(0.9 * s, 1.8 * s, 0.1), K.col("#3a5a7a"), { y: 0.9 * s, z: 1.68 * s, cast: false }));
  return { g, glass, lampY: 11.0 * s };
};
const LAMP_ON = K.glow(6.5, 5.6, 3.0), LAMP_OFF = K.col("#5a7a8a");
const beamMesh = (len, wid) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(len, wid), new THREE.MeshBasicMaterial({ map: K.softTex("beam", "255,240,200"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85, fog: false }));
  m.geometry.translate(len / 2, 0, 0); m.layers.set(K.NOINK); m.renderOrder = 5; return m;
};
const seaMat = () => {
  const wave = ctex("seaWave", 256, 256, (g, r) => { g.fillStyle = "#3a9ed6"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 70; i++) { const x = r() * 256, y = r() * 256, w = 10 + r() * 26; g.strokeStyle = r() < 0.6 ? "rgba(255,255,255,0.35)" : "rgba(20,80,140,0.25)"; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 4, x + w, y); g.stroke(); } });
  return K.lam("seaM", { map: K.tex(wave, 260, 260) });
};
export const ILHA = { x: 0, z: -300, R: 110, H: 52 };
export class Ilha extends SetBase {
  constructor() {
    super("sea");
    const I = ILHA, r = rng(404);
    this.add(K.mesh(new THREE.PlaneGeometry(4000, 4000), seaMat(), { rx: -Math.PI / 2, y: 0, cast: false }));
    // the dome (slightly oval) and a lower shoulder to the east
    this.add(K.mesh(new THREE.SphereGeometry(I.R, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), K.col("#4a8a3c"), { x: I.x, y: -3, z: I.z, s: [1, (I.H + 3) / I.R, 0.78], cast: false }));
    this.add(K.mesh(new THREE.SphereGeometry(70, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), K.col("#4f9040"), { x: I.x + 78, y: -3, z: I.z + 12, s: [1, 30 / 70, 0.7], cast: false }));
    const surf = (x, z) => { const dx = (x - I.x) / I.R, dz = (z - I.z) / (I.R * 0.78), q = 1 - dx * dx - dz * dz; return q > 0 ? -3 + (I.H + 3) * Math.sqrt(q) : -3; };
    // the forest canopy: lumps on the dome
    for (let i = 0; i < 150; i++) {
      const a = r() * Math.PI * 2, f = Math.sqrt(r()) * 0.9, x = I.x + Math.cos(a) * f * I.R, z = I.z + Math.sin(a) * f * I.R * 0.78;
      if (Math.hypot(x - (I.x - 8), z - (I.z + 6)) < 16) continue; // the lighthouse clearing
      this.add(K.mesh(new THREE.IcosahedronGeometry(5 + r() * 4, 1), K.col(LEAVES[i % LEAVES.length]), { x, y: surf(x, z) - 1.2, z, cast: false }));
    }
    // rocky cliffs at the waterline
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2 + r() * 0.05, rx = I.R * (0.97 + 0.04 * r()), x = I.x + Math.cos(a) * rx, z = I.z + Math.sin(a) * rx * 0.78;
      const rk = K.rock(7 + r() * 6, ["#7d7a72", "#8f8a80", "#6e6a62"][i % 3], i + 11); rk.position.set(x, 0.5, z); this.add(rk);
    }
    for (let i = 0; i < 22; i++) { const a = r() * Math.PI * 2, x = I.x + 78 + Math.cos(a) * 66, z = I.z + 12 + Math.sin(a) * 46; const rk = K.rock(5 + r() * 4, "#86827a", i + 101); rk.position.set(x, 0.3, z); this.add(rk); }
    // the clearing on the top: the lighthouse and the keeper's house
    const top = [I.x - 8, surf(I.x - 8, I.z + 6), I.z + 6];
    this.add(K.mesh(new THREE.CylinderGeometry(15, 15, 1, 24), K.col("#7a9a4a"), { x: top[0], y: top[1] - 0.4, z: top[2], cast: false }));
    const L = lighthouse(1.4); L.g.position.set(top[0] - 3, top[1], top[2] - 2); this.add(L.g); this.glass = L.glass;
    const hs = K.house({ w: 7, d: 5, h: 3.4, wall: "#f2ede0", shutter: "#3a6a8a", roof: "#b5563c", key: "farolI", roofH: 2 }); hs.position.set(top[0] + 7, top[1] - 0.2, top[2] + 3); this.add(hs);
    this.lamp = V(top[0] - 3, top[1] + L.lampY * 1.4 / 1.4 + 0.0, top[2] - 2); this.lamp.y = top[1] + 11.0 * 1.4;
    this.beam = beamMesh(320, 22); this.beam.position.copy(this.lamp); this.add(this.beam);
    // the coast of São Paulo, far north
    for (const [x, z, rr2, h, c] of [[-500, -1180, 260, 70, "#5f8a5a"], [-120, -1220, 300, 90, "#587f55"], [320, -1190, 260, 75, "#628c5c"], [700, -1210, 240, 60, "#5a8656"]]) this.add(K.hill(x, z, rr2, h, c, 0));
    this.boat = this.add(fishingBoat("#2f7a5a", "#f4f1ea"));
    this.reset();
  }
  reset() { this.boat.visible = false; this.night(false); }
  /** lamp and beam on at night (t turns the beam) */
  night(on, t = 0) { this.glass.material = on ? LAMP_ON : LAMP_OFF; this.beam.visible = on; this.beam.rotation.set(0, 0.6 - t * 1.3, 0); }
  pose(o, P, ry, t, k = 1, seed = 0) {
    o.visible = true; o.position.set(P[0], 0.06 * k * Math.sin(t * 1.4 + seed), P[1]);
    o.rotation.set(0.02 * k * Math.sin(t * 1.1 + seed * 2), ry, 0.035 * k * Math.sin(t * 0.9 + seed));
  }
}

// ---------------------------------------------------------------- 7. mato: on the island
//   x 0     the forest floor: rocks, ferns, bushes, a fallen log (LOG) and a low branch (BRANCH) for snakes and birds
//   x 16    an open clearing for the square-metre grid (story.js lays the squares)
//   x -40   the rocky landing: the sea (x < -43), flat rocks, the boat (S.boat, story.js poses it) and the sign
//   x 40    the lighthouse and the keeper's house (S.night(on) lights the window and the lamp)
export const LOG = { x: -1.3, y: 0.42, z: -1.7 };
export const BRANCH = { x0: 0.5, x1: 2.6, y: 1.32, z: -1.55 };
export const LAND = { x: -44.6, y: 0.36, z: 0.4 };   // the flat landing rock (top)
export const FAROL = { x: 44, z: -9, house: [38.5, -6] };
export class Mato extends SetBase {
  constructor() {
    super("forest");
    const r = rng(909);
    const litter = ctex("matoChao", 512, 512, (g, rr2) => { g.fillStyle = "#6f6a42"; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 420; i++) { const x = rr2() * 512, y = rr2() * 512, a = rr2() * Math.PI; g.save(); g.translate(x, y); g.rotate(a);
        g.fillStyle = ["#8a7a4a", "#5f6e34", "#7a5a32", "#9a8a56", "#566a30"][i % 5]; g.beginPath(); g.ellipse(0, 0, 9 + rr2() * 7, 4 + rr2() * 2, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
      for (let i = 0; i < 40; i++) { g.strokeStyle = "rgba(70,50,30,0.6)"; g.lineWidth = 2; const x = rr2() * 512, y = rr2() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20 - rr2() * 40, y + 20 - rr2() * 40); g.stroke(); } });
    this.add(K.mesh(new THREE.PlaneGeometry(113, 140), K.lam("matoChaoM", { map: K.tex(litter, 28, 34) }), { rx: -Math.PI / 2, x: 13.5, y: 0, z: -40, cast: false }));
    // the island rising behind everything
    this.add(K.hill(6, -70, 60, 34, "#4a8a3c", 0));
    for (let i = 0; i < 40; i++) { const a = r() * Math.PI, d = 30 + r() * 30, x = 6 + Math.cos(a) * d, z = -70 + Math.sin(-a) * d * 0.4 - 4; this.add(K.mesh(new THREE.IcosahedronGeometry(4 + r() * 3, 1), K.col(LEAVES[i % 5]), { x, y: 2 + r() * 6, z, cast: false })); }
    const fern = (s, seed) => { const g = new THREE.Group(), q = rng(seed); for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2 + q(); g.add(K.mesh(new THREE.ConeGeometry(0.07 * s, 0.9 * s, 4), K.col(k % 2 ? "#4f9a44" : "#3f8a3a"), { x: Math.cos(a) * 0.25 * s, y: 0.32 * s, z: Math.sin(a) * 0.25 * s, rx: Math.sin(a) * 0.9, rz: -Math.cos(a) * 0.9 })); } return g; };
    const place = (o, x, z, y = 0) => { o.position.set(x, y, z); this.add(o); return o; };
    // ---- x 0: the forest floor
    const keep0 = (x, z) => z > -3.2 && Math.abs(x) < 3.6;
    for (let i = 0; i < 46; i++) { const x = -14 + r() * 28, z = -26 + r() * 22; if (keep0(x, z)) continue; place(tropTree(6 + r() * 5, i + 3), x, z); }
    for (let i = 0; i < 40; i++) { const x = -10 + r() * 20, z = -16 + r() * 16; if (keep0(x, z)) continue; place(K.bush(0.5 + r() * 0.7, LEAVES[i % 5]), x, z); }
    for (let i = 0; i < 26; i++) { const x = -8 + r() * 16, z = -10 + r() * 12; if (keep0(x, z) && z > -2.6) continue; place(fern(0.8 + r() * 0.6, i + 41), x, z); }
    for (let i = 0; i < 18; i++) { const x = -7 + r() * 14, z = -9 + r() * 12; if (keep0(x, z) && z > -2.4) continue; const rk = K.rock(0.3 + r() * 0.6, ["#8f8a80", "#7d786e", "#9a958a"][i % 3], i + 71); place(rk, x, z, 0.12); }
    // the stage props: a fallen log, rocks, a fern and a tree with a low branch
    this.add(K.mesh(new THREE.CylinderGeometry(0.22, 0.26, 2.8, 12), K.col("#7a5a3a"), { x: LOG.x, y: 0.24, z: LOG.z, rz: Math.PI / 2, ry: 0.15 }));
    for (const [x, z, s, seed] of [[-2.6, -0.6, 0.55, 5], [2.9, -0.2, 0.45, 6], [-3.2, -2.2, 0.7, 7]]) place(K.rock(s, "#8f8a80", seed), x, z, 0.1);
    place(fern(1.1, 77), 3.2, -2.6); place(fern(0.9, 78), -3.4, -0.4);
    place(tropTree(9, 99), BRANCH.x1 + 0.2, BRANCH.z - 0.1);
    this.add(K.mesh(new THREE.CylinderGeometry(0.06, 0.09, BRANCH.x1 - BRANCH.x0 + 0.2, 8), K.col("#6b4a30"), { x: (BRANCH.x0 + BRANCH.x1) / 2, y: BRANCH.y, z: BRANCH.z, rz: Math.PI / 2 + 0.08 }));
    for (const [x, y] of [[0.7, 1.42], [1.2, 1.46]]) this.add(K.mesh(new THREE.IcosahedronGeometry(0.22, 1), K.col("#4f8a3e"), { x, y, z: BRANCH.z - 0.05 }));
    // ---- x 16: the clearing (open ground, a ring of rocks and bushes)
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, d = 6.5 + r() * 2.5, x = 16 + Math.cos(a) * d, z = -3 + Math.sin(a) * d * 0.8; if (z > 1) continue; place(i % 2 ? K.bush(0.6 + r() * 0.5, LEAVES[i % 5]) : K.rock(0.4 + r() * 0.4, "#8a857c", i + 201), x, z, i % 2 ? 0 : 0.1); }
    for (let i = 0; i < 24; i++) { const x = 4 + r() * 26, z = -22 + r() * 12; place(tropTree(6 + r() * 4, i + 301), x, z); }
    // ---- x -40: the landing
    this.add(K.mesh(new THREE.PlaneGeometry(1200, 1600), seaMat(), { rx: -Math.PI / 2, x: -643, y: -0.3, z: 0, cast: false }));
    this.add(K.mesh(new THREE.PlaneGeometry(1.6, 160), K.col("#7d786e"), { rx: -Math.PI / 2, x: -43.6, y: -0.15, z: -40, cast: false }));
    // smooth boulders along the shore (low-poly rocks read as shards up close) and the flat landing slab
    const boulder = (rad, c, sx, sy, sz) => K.mesh(new THREE.SphereGeometry(rad, 16, 10), K.col(c), { s: [sx, sy, sz] });
    for (let i = 0; i < 22; i++) { const z = -30 + i * 2.6 + r() * 0.8; if (Math.abs(z - LAND.z) < 2.8) continue; place(boulder(1.1 + r() * 0.6, ["#8a857c", "#7d786e", "#968f84"][i % 3], 1.1, 0.5 + r() * 0.2, 1.0), -43.3 + r() * 0.6, z, -0.05); }
    const slab = K.mesh(new THREE.CylinderGeometry(2.0, 2.2, 0.66, 24), K.col("#8f8a80"), { x: LAND.x + 0.4, y: LAND.y - 0.33, z: LAND.z });
    this.add(slab);
    for (const [x, z, rad, sy] of [[-42.0, 2.9, 0.9, 0.55], [-42.2, -2.3, 1.0, 0.5], [-41.0, 1.3, 0.55, 0.6]]) place(boulder(rad, "#86827a", 1.1, sy, 1.0), x, z, 0.0);
    for (let i = 0; i < 16; i++) { const x = -38 + r() * 10, z = -14 + r() * 26; if (z > -3.5 && z < 5) continue; place(tropTree(6 + r() * 4, i + 601), x, z); }
    for (let i = 0; i < 18; i++) { const x = -39.5 + r() * 9, z = -10 + r() * 22; if (z > -2.8 && z < 4 && x < -36) continue; place(K.bush(0.6 + r() * 0.6, LEAVES[i % 5]), x, z); }
    this.boat = this.add(fishingBoat("#2f7a5a", "#f4f1ea"));
    this.ship = this.add(veleiro());
    // ---- x 40: the lighthouse and the keeper's house
    const L = lighthouse(1.15); L.g.position.set(FAROL.x, 0, FAROL.z); this.add(L.g); this.glass = L.glass;
    this.lamp = V(FAROL.x, L.lampY, FAROL.z);
    this.beam = beamMesh(160, 9); this.beam.position.copy(this.lamp); this.add(this.beam);
    const hs = K.house({ w: 6, d: 4.5, h: 3.0, wall: "#f2ede0", shutter: "#3a6a8a", roof: "#b5563c", key: "farolM", roofH: 1.8 });
    hs.position.set(FAROL.house[0], 0, FAROL.house[1]); this.add(hs);
    // a big lit window on the front (z + 2.25), to the right of the door
    this.win = K.mesh(new THREE.PlaneGeometry(1.0, 0.9), K.col("#2a3446"), { x: FAROL.house[0] + 1.7, y: 1.75, z: FAROL.house[1] + 2.27, cast: false }); this.add(this.win);
    for (const [w, h, dx, dy] of [[1.16, 0.08, 0, 0.49], [1.16, 0.08, 0, -0.49], [0.08, 1.0, 0.54, 0], [0.08, 1.0, -0.54, 0], [0.05, 0.9, 0, 0], [1.0, 0.05, 0, 0]])
      this.add(K.mesh(B(w, h, 0.06), K.col("#5a3a22"), { x: FAROL.house[0] + 1.7 + dx, y: 1.75 + dy, z: FAROL.house[1] + 2.29, cast: false }));
    for (let i = 0; i < 16; i++) { const x = 30 + r() * 24, z = -22 + r() * 8; place(tropTree(6 + r() * 4, i + 701), x, z); }
    for (let i = 0; i < 14; i++) { const x = 31 + r() * 18, z = -14 + r() * 10; if (x > 34 && x < 47 && z > -12) continue; place(K.bush(0.6 + r() * 0.5, LEAVES[i % 5]), x, z); }
    this.reset();
  }
  reset() { this.boat.visible = false; this.ship.visible = false; this.night(false); }
  night(on, t = 0) {
    this.glass.material = on ? LAMP_ON : LAMP_OFF; this.beam.visible = on; this.beam.rotation.set(0, 1.2 - t * 1.3, 0);
    this.win.material = on ? K.glow(2.4, 1.9, 1.0) : K.col("#2a3446");
  }
  pose(o, P, ry, t, k = 1, seed = 0, y0 = -0.3) {
    o.visible = true; o.position.set(P[0], y0 + 0.05 * k * Math.sin(t * 1.4 + seed), P[1]);
    o.rotation.set(0.02 * k * Math.sin(t * 1.1 + seed * 2), ry, 0.03 * k * Math.sin(t * 0.9 + seed));
  }
}

export const SETS = { estadio: Estadio, interior: Interior, mesa: Mesa, mar: Mar, fundo: Fundo, ilha: Ilha, mato: Mato };
