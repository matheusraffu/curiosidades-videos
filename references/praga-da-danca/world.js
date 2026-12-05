// The places of "A praga da dança" (Estrasburgo, 1518), on the "Guerra dos emus" world: the town re-dressed as a half-timbered
// medieval town with a cathedral spire and a wooden stage in the square, the council room, the desk, and a shrine on a hill. Each set builds its world once;
// story.js poses it per frame (camera, light, cast).
//   cidade    a small town (nobody's real buildings): a street of colourful houses, the church, the square with benches,
//             the municipal cemetery (full) to the east, an empty field and a reservoir to the west
//   interior  the mayor's office (x 0, nameplate PREFEITO) and the council chamber (x 24, CÂMARA MUNICIPAL)
//   estadio   a small Malagasy stadium: pitch, two goals, stands with a painted crowd, scoreboard, floodlights, baobabs
//   interior  three rooms side by side: the locker room (x -24), the federation office (x 0), the record wall (x 24)
//   mesa      a wooden desk seen from above, for the paper things (map, team photo, record book, chalk slate, newspaper)
import * as THREE from "three";
import * as K from "./kit.js";
import { LOOK, LIGHTS } from "./src/lights.js";
import { Cast } from "./cast.js";
import { ctex, rng, grassHD, planksHD } from "./src/paint.js";
import { Pen, INK } from "./src/toonx.js";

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

LIGHTS.town = { ...LIGHTS.day, fogNear: 120, fogFar: 900, el: 42 };
LOOK.town = LOOK.day;
K.GRADE_OF.town = "day";
LIGHTS.townG = { ...LIGHTS.golden, fogNear: 110, fogFar: 800, el: 16 };
LOOK.townG = LOOK.golden;
K.GRADE_OF.townG = "golden";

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
      const g = p.g, cols = ["#1f8a4a", "#f4f1ea", "#1f8a4a"];
      for (let i = 0; i < 12; i++) { g.fillStyle = cols[i % 3]; g.fillRect(i * (2048 / 12), 0, 2048 / 12 + 1, 96); }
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
    this.scoreboard.add(K.mesh(B(13.3, 0.5, 1.0), K.col("#1f8a4a"), { y: 7.0 + 8.85, z: -50.4 }));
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
    const painting = penTex("offPaint", 512, 384, (p) => { const g = p.g; g.fillStyle = "#8a5a2a"; g.fillRect(0, 0, 512, 384); g.fillStyle = "#f2c88a"; g.fillRect(28, 28, 456, 328);
      g.fillStyle = "#e8935a"; g.fillRect(28, 210, 456, 146); g.fillStyle = "#c9764a"; g.fillRect(28, 290, 456, 66);
      for (const [x, h] of [[120, 170], [250, 200], [380, 160]]) { g.fillStyle = "#7a5a46"; g.fillRect(x - 16, 300 - h, 32, h); g.fillStyle = "#4f6a3a"; g.beginPath(); g.ellipse(x, 300 - h, 52, 18, 0, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = "#ffe2a8"; g.beginPath(); g.arc(420, 90, 30, 0, Math.PI * 2); g.fill(); });
    const pm = picture(painting, 1.9, 1.42); pm.position.set(2.6, 2.9, -6.03); this.add(pm);
    // flag pole (flag = fx card from story.js at FLAG)
    this.add(K.mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.3, 8), K.col("#c9a24a"), { x: 5.6, y: 1.65, z: -5.2 }), K.mesh(new THREE.SphereGeometry(0.08, 10, 8), K.col("#e6b93a"), { x: 5.6, y: 3.33, z: -5.2 }));
    // desk, nameplate, chairs, papers, gavel
    const deskM = K.lam("deskM", { map: K.tex(planksHD(), 1.5, 0.5), color: "#8a5232" });
    this.add(K.mesh(B(4.6, 0.12, 1.4), deskM, { y: 0.86, z: -2.6 }), K.mesh(B(4.5, 0.8, 0.1), deskM, { y: 0.42, z: -1.95 }));
    for (const x of [-2.2, 2.2]) this.add(K.mesh(B(0.1, 0.8, 1.3), deskM, { x, y: 0.42, z: -2.6 }));
    const plate = picture(penTex("namePlate", 768, 160, (p) => { const g = p.g; g.fillStyle = "#3a2a1e"; g.fillRect(0, 0, 768, 160); g.strokeStyle = "#e6b93a"; g.lineWidth = 8; g.strokeRect(12, 12, 744, 136); txt(g, "CONSELHO", 384, 84, 104, "#f4d36a"); }), 1.8, 0.375);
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
      txt(g, "SALÃO DA GUILDA", 512, 132, 84, "#f4d36a"); }), 2.5, 0.625);
    plaque.position.set(24, 3.4, -6.03); this.add(plaque);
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


// ---------------------------------------------------------------- 4. cidade: the small town (nobody's real buildings)
//   street along x at z 0 (cobbles, z -3.5..3.5), sidewalks, houses on the north side facing +z (fronts at z -5.4),
//   the church (x -22), the square (praça) south of the street (x -14..2, z 5..15), the cemetery east (gate x 32, z -4;
//   walls x 18..46, z -4..-28; the drawer wall at the back), an empty field (x -60..-44) and a reservoir to the west.
export const CEM = { x: 32, z: -4 };
export const PRACA = { x: -6, z: 9 };
export const CAMPO = { x: -52, z: -13 };
export const IGREJA = { x: -22, z: -8.6 };
const roundTree = (h, c = "#4f8a3a", seed = 1) => {
  const g = new THREE.Group(), r = rng(seed);
  g.add(K.mesh(new THREE.CylinderGeometry(0.03 * h, 0.05 * h, h * 0.55, 8), K.col("#6b4a36"), { y: h * 0.27 }));
  for (let i = 0; i < 4; i++) g.add(K.mesh(new THREE.SphereGeometry(h * (0.22 + 0.06 * r()), 14, 10), K.col(c), { x: (r() - 0.5) * h * 0.36, y: h * (0.64 + 0.12 * r()), z: (r() - 0.5) * h * 0.36 }));
  return g;
};
const GREYS = ["#b9b7b4", "#a9a6a2", "#c8c4bc", "#9e9a96"];
const grave = (seed) => {
  const g = new THREE.Group(), r = rng(seed * 7 + 3), grey = K.col(GREYS[seed % 4]), kind = seed % 3;
  if (kind === 0) { // headstone with a round top
    g.add(K.mesh(B(0.7, 0.75, 0.18), grey, { y: 0.375 }));
    g.add(K.mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.17, 20), grey, { y: 0.75, rx: Math.PI / 2 }));
    g.add(K.mesh(B(0.8, 0.08, 1.5), K.col("#8f8a86"), { y: 0.04, z: 0.8 }));
  } else if (kind === 1) { // cross on a base
    g.add(K.mesh(B(0.55, 0.16, 0.4), grey, { y: 0.08 }), K.mesh(B(0.13, 1.25, 0.13), grey, { y: 0.7 }), K.mesh(B(0.62, 0.13, 0.13), grey, { y: 0.98 }));
    g.add(K.mesh(B(0.7, 0.06, 1.4), K.col("#7a6a5a"), { y: 0.03, z: 0.8 }));
  } else { // family tomb: slab + headboard + a little cross
    g.add(K.mesh(B(1.0, 0.5, 1.9), grey, { y: 0.25, z: 0.55 }), K.mesh(B(1.0, 1.15, 0.22), grey, { y: 0.575, z: -0.42 }));
    g.add(K.mesh(B(0.08, 0.42, 0.08), K.col("#7a7470"), { y: 1.36, z: -0.42 }), K.mesh(B(0.28, 0.08, 0.08), K.col("#7a7470"), { y: 1.44, z: -0.42 }));
  }
  if (r() < 0.55) { const fc = ["#e2455a", "#f4cf3a", "#f4f1ea", "#d9607a", "#8a6ad8"][Math.floor(r() * 5)];
    for (let i = 0; i < 3; i++) g.add(K.mesh(new THREE.SphereGeometry(0.07, 8, 6), K.col(fc), { x: -0.15 + i * 0.15, y: kind === 2 ? 0.56 : 0.12, z: kind === 2 ? 0.2 : 0.3 })); }
  return g;
};
export class Cidade extends SetBase {
  constructor() {
    super("town");
    // ground: grass everywhere (y -0.02), the street (y 0), the square's paving (y 0.006), the cemetery's dirt (y 0.004), its path (y 0.009)
    this.add(K.mesh(new THREE.PlaneGeometry(900, 900), K.lam("tGrass", { map: K.tex(grassHD(), 160, 160), color: "#a6cf6a" }), { rx: -Math.PI / 2, y: -0.02, cast: false }));
    const cob = K.lam("tCob", { map: K.tex(K.cobbleHD(), 30, 2.2), color: "#c9bfae" });
    this.add(K.mesh(new THREE.PlaneGeometry(130, 7), cob, { rx: -Math.PI / 2, x: -5, y: 0, cast: false }));
    this.add(K.mesh(B(87, 0.14, 1.9), K.col("#d8d0c2"), { x: -26.5, y: 0.07, z: -4.45 }), K.mesh(B(130, 0.14, 1.5), K.col("#d8d0c2"), { x: -5, y: 0.07, z: 4.25 }));
    // houses (north side), leaving the church plot (x -26..-18) and the cemetery (x > 17) free
    const WALLS = ["#f2e2c0", "#e8b4a0", "#f0d488", "#cfe0e8", "#f4ecdc", "#e9c49a", "#d9b8d0", "#d8e4c0"];
    const SHUT = ["#6a3a24", "#3f5a3a", "#7a3b2c", "#2f4f7a", "#5a3a24", "#2f5a4a", "#7a3b2c", "#6a3a24"];
    let i = 0;
    for (const [x0, x1] of [[-41, -27], [-17, 16]]) for (let x = x0; x + 6.2 <= x1 + 0.01; ) {
      const w = 6.2 + ((i * 37) % 3) * 0.9, h = 5.4 + ((i * 53) % 2) * 0.7;
      const hs = K.house({ w, d: 7, h, wall: WALLS[i % 8], shutter: SHUT[i % 8], roof: i % 3 ? "#9a4a32" : "#7a3a2a", roofH: 3.6, timber: true, key: "md" + (i % 8) });
      hs.position.set(x + w / 2, 0.14, -5.4 - 3.5); this.add(hs); x += w + 0.15; i++;
    }
    // the church: white nave, a bell tower with a pointed roof and a cross; a little paved forecourt
    const ch = new THREE.Group(); ch.position.set(IGREJA.x, 0, -14); this.add(ch);
    const white = K.col("#f6f2e8"), trim = K.col("#e6c35a"), dk = K.col("#7a3b2c");
    ch.add(K.mesh(B(7.2, 6.2, 11), white, { y: 3.1 }));
    const roofM = K.lam("chRoof", { map: K.tex(K.roofHD("#b5563c"), 3, 2) });
    const cr = K.gableRoof(11, 7.2, 2.6, 0.4, roofM, white); cr.rotation.y = Math.PI / 2; cr.position.y = 6.2; ch.add(cr);
    ch.add(K.mesh(B(3.0, 10.5, 3.0), white, { y: 5.25, z: 5.0 }), K.mesh(new THREE.ConeGeometry(2.25, 3.2, 4), K.col("#b5563c"), { y: 12.1, z: 5.0, ry: Math.PI / 4 }));
    ch.add(K.mesh(B(0.16, 1.4, 0.16), trim, { y: 14.3, z: 5.0 }), K.mesh(B(0.8, 0.16, 0.16), trim, { y: 14.5, z: 5.0 }));
    ch.add(K.mesh(B(1.4, 1.7, 0.1), K.col("#3a2a24"), { y: 8.6, z: 6.52, cast: false }), K.mesh(B(1.6, 2.9, 0.12), dk, { y: 1.45, z: 6.54, cast: false }));
    ch.add(K.mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 18), K.col("#3a2a24"), { y: 5.2, z: 6.52, rx: Math.PI / 2, cast: false }));
    for (const x of [-2.5, 2.5]) ch.add(K.mesh(B(0.9, 1.6, 0.1), K.col("#5a7ab0"), { x, y: 3.4, z: 5.52, cast: false }));
    this.add(K.mesh(new THREE.PlaneGeometry(9, 3.6), K.lam("chYard", { map: K.tex(K.cobbleHD(), 3, 1.2), color: "#e2d8c6" }), { rx: -Math.PI / 2, x: IGREJA.x, y: 0.15, z: -7.3, cast: false }));
    // the square (south of the street): paving, trees, benches, flower beds, a lamp
    this.add(K.mesh(new THREE.PlaneGeometry(18, 11), K.lam("tPraca", { map: K.tex(K.cobbleHD(), 6, 4), color: "#e6dccb" }), { rx: -Math.PI / 2, x: PRACA.x, y: 0.006, z: 10.5, cast: false }));
    for (const [x, z, h, s] of [[-13.5, 6.6, 5.5, 3], [-13.5, 15.5, 6.2, 4], [4.8, 6.4, 5.8, 5], [3.4, 17.5, 6, 6]]) { const t = roundTree(h, ["#4f8a3a", "#5a9a44", "#3f7a34"][s % 3], s); t.position.set(x, 0, z); this.add(t); }
    const bench = () => { const g = new THREE.Group(), wd = K.col("#8a5a32"), ir = K.col("#3a3f4a");
      g.add(K.mesh(B(1.8, 0.08, 0.5), wd, { y: 0.48 }), K.mesh(B(1.8, 0.45, 0.07), wd, { y: 0.78, z: -0.24, rx: -0.12 }));
      for (const x of [-0.75, 0.75]) g.add(K.mesh(B(0.07, 0.48, 0.5), ir, { x, y: 0.24 }));
      return g; };
    this.benches = [];
    for (const [x, z, ry] of [[-11.2, 8.6, 0.5], [-0.8, 8.6, -0.5]]) { const b = bench(); b.position.set(x, 0.006, z); b.rotation.y = ry; this.add(b); this.benches.push(b); }
    for (const [x, z] of []) { this.add(K.mesh(new THREE.CylinderGeometry(1.3, 1.4, 0.35, 24), K.col("#e8dcc4"), { x, y: 0.18, z }), K.mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.1, 24), K.col("#5a8a3a"), { x, y: 0.36, z, cast: false }));
      for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; this.add(K.mesh(new THREE.SphereGeometry(0.16, 8, 6), K.col(k % 2 ? "#e2455a" : "#f4cf3a"), { x: x + Math.cos(a) * 0.8, y: 0.48, z: z + Math.sin(a) * 0.8 })); } }
    // the cathedral's pink sandstone tower and spire behind the roofs (wide shots)
    const sand = K.col("#c98a7a"), sandD = K.col("#a86a5e");
    const cat = new THREE.Group(); cat.position.set(6, 0, -34); this.add(cat);
    cat.add(K.mesh(B(16, 22, 12), sand, { y: 11 }), K.mesh(B(7, 40, 7), sand, { x: -3, y: 20 }), K.mesh(B(5, 8, 5), sandD, { x: -3, y: 44 }));
    cat.add(K.mesh(new THREE.ConeGeometry(3.4, 20, 8), sandD, { x: -3, y: 58 }), K.mesh(B(0.3, 2.4, 0.3), K.col("#e6c35a"), { x: -3, y: 69 }));
    for (const x of [-6, 0, 6]) cat.add(K.mesh(B(1.6, 5, 0.2), K.col("#5a3a4a"), { x, y: 12, z: 6.05, cast: false }));
    cat.add(K.mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.2, 24), K.col("#7a5aa0"), { x: 0, y: 17, z: 6.05, rx: Math.PI / 2, cast: false }));
    // the wooden stage in the square (story: S.stage(k) raises it, 0 = gone)
    this.stageG = new THREE.Group(); this.stageG.position.set(PRACA.x, 0.006, 10.6); this.add(this.stageG);
    const plank = K.lam("stagePl", { map: K.tex(planksHD(), 2.5, 1.5), color: "#b98552" });
    this.stageG.add(K.mesh(B(5.6, 0.12, 3.4), plank, { y: 0.84 }), K.mesh(B(5.6, 0.78, 0.1), K.lam("stageFr", { map: K.tex(planksHD(), 2.5, 0.4), color: "#9a6a3e" }), { y: 0.39, z: 1.65 }));
    for (const x of [-2.7, 2.7]) for (const z of [-1.6, 1.6]) this.stageG.add(K.mesh(B(0.16, 0.8, 0.16), K.col("#7a4e2e"), { x, y: 0.4, z }));
    for (let k = 0; k < 3; k++) this.stageG.add(K.mesh(B(1.2, 0.26, 0.4), plank, { x: 2.0, y: 0.13 + k * 0.26, z: 1.9 + 0.4 * (2 - k) }));
    for (const x of [-2.6, 2.6]) { this.stageG.add(K.mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), K.col("#7a4e2e"), { x, y: 2.1, z: -1.6 }));
      this.stageG.add(K.mesh(new THREE.ConeGeometry(0.22, 0.5, 4), K.col("#c8392f"), { x, y: 3.6, z: -1.6, cast: false })); }
    const bunt = K.lam("stageBunt", { map: ctex("buntT", 512, 64, (g) => { const cols = ["#c8392f", "#f4cf3a", "#3a7ac8", "#2fa35a"]; for (let i = 0; i < 8; i++) { g.fillStyle = cols[i % 4]; g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 64, 0); g.lineTo(i * 64 + 32, 60); g.closePath(); g.fill(); } }), alphaTest: 0.5, side: THREE.DoubleSide });
    this.stageG.add(K.mesh(new THREE.PlaneGeometry(5.2, 0.6), bunt, { y: 3.1, z: -1.6, cast: false }));
    // the cemetery: white walls, the gate with its sign, graves packed in rows, the drawer wall at the back
    const wallM = K.col("#f2efe6"), cap = K.col("#c9c2b6");
    const wall = (x, z, w, d, cy = 1.96) => this.add(K.mesh(B(w, 1.9, d), wallM, { x, y: 0.95, z }), K.mesh(B(w + 0.1, 0.12, d + 0.1), cap, { x, y: cy, z }));
    wall(24.0, -4, 12.0, 0.3); wall(40.0, -4, 12.0, 0.3); wall(18, -16, 0.3, 24, 1.972); wall(46, -16, 0.3, 24, 1.972); wall(32, -28, 28.3, 0.3, 1.984);
    for (const x of [30.3, 33.7]) this.add(K.mesh(B(0.6, 3.0, 0.6), K.col("#f6f3ec"), { x, y: 1.5, z: -4 }), K.mesh(new THREE.SphereGeometry(0.26, 12, 10), cap, { x, y: 3.24, z: -4 }));
    this.add(K.mesh(B(4.0, 0.5, 0.4), K.col("#f6f3ec"), { x: 32, y: 2.75, z: -4 }));
    const sign = picture(penTex("cemSign", 1024, 304, (p) => { const g = p.g; g.fillStyle = "#2b2731"; g.fillRect(0, 0, 1024, 304); g.strokeStyle = "#e6c35a"; g.lineWidth = 10; g.strokeRect(12, 12, 1000, 280);
      txt(g, "CEMITÉRIO", 512, 120, 150, "#f4f1ea"); txt(g, "MUNICIPAL", 512, 232, 74, "#e6c35a"); }), 3.0, 0.89);
    sign.position.set(32, 3.25, -3.77); this.add(sign);
    // open iron gate leaves
    for (const s of [-1, 1]) { const lf = new THREE.Group(); lf.position.set(32 + s * 1.38, 0, -4); lf.rotation.y = s * 1.2;
      for (let k = 0; k < 5; k++) lf.add(K.mesh(B(0.05, 2.0, 0.05), K.col("#2a2a30"), { x: -s * (0.14 + k * 0.27), y: 1.0 }));
      for (const y of [0.25, 1.75]) lf.add(K.mesh(B(1.3, 0.06, 0.06), K.col("#2a2a30"), { x: -s * 0.66, y }));
      this.add(lf); }
    this.add(K.mesh(new THREE.PlaneGeometry(27.4, 23.6), K.col("#b9a98a"), { rx: -Math.PI / 2, x: 32, y: 0.004, z: -16, cast: false }));
    this.add(K.mesh(new THREE.PlaneGeometry(2.6, 22), K.col("#e2d8c2"), { rx: -Math.PI / 2, x: 32, y: 0.009, z: -15.2, cast: false }));
    this.add(K.mesh(new THREE.PlaneGeometry(2.8, 0.5), K.col("#e2d8c2"), { rx: -Math.PI / 2, x: 32, y: 0.009, z: -3.75, cast: false }));
    let sd = 1;
    for (let z = -7.6; z >= -23.6; z -= 2.6) for (let x = 19.8; x <= 44.4; x += 1.7) {
      if (Math.abs(x - 32) < 1.7) continue;
      const gr = grave(sd++); gr.position.set(x, 0.004, z); gr.rotation.y = ((sd * 13) % 7 - 3) * 0.012; this.add(gr);
    }
    const drawers = penTex("gavetas", 1024, 256, (p) => { const g = p.g; g.fillStyle = "#e9e4da"; g.fillRect(0, 0, 1024, 256);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 16; c++) { const x = 8 + c * 63.5, y = 8 + r * 61; g.fillStyle = ["#c9c4ba", "#bdb7ac", "#d2cdc4"][(r * 5 + c * 3) % 3]; g.fillRect(x, y, 58, 55);
        g.strokeStyle = "rgba(60,50,40,0.5)"; g.lineWidth = 2; g.strokeRect(x, y, 58, 55); g.fillStyle = "#8a7a5a"; g.fillRect(x + 17, y + 20, 24, 12);
        if ((r * 7 + c * 11) % 5 === 0) { g.fillStyle = ["#e2455a", "#f4cf3a", "#d9607a"][c % 3]; g.beginPath(); g.arc(x + 48, y + 44, 6, 0, Math.PI * 2); g.fill(); } } });
    const dwM = [wallM, wallM, wallM, wallM, K.lam("gavM", { map: drawers }), wallM];
    this.add(K.mesh(B(16, 4.0, 1.4), dwM, { x: 32, y: 2.0, z: -26.9 }));
    for (const [x, z] of [[19.2, -26.8], [44.8, -26.8], [19.0, -5.0]]) { const t = K.pine(6.5, "#2f5a3e"); t.position.set(x, 0, z); this.add(t); }
    // the gravedigger's shovel leaning on the gate pillar (story toggles it)
    this.shovel = new THREE.Group(); this.shovel.position.set(29.6, 0.009, -3.55); this.shovel.rotation.z = 0.25;
    this.shovel.add(K.mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 8), K.col("#8a5a32"), { y: 0.85 }), K.mesh(B(0.26, 0.34, 0.03), K.col("#8f949c"), { y: 0.17 }));
    this.add(this.shovel);
    // a wooden crate the mayor climbs on (story toggles it)
    this.crate = K.mesh(B(0.9, 0.5, 0.7), K.lam("crateM", { map: K.tex(planksHD(), 1, 0.5), color: "#b07a4a" }), { x: -22, y: 0.4, z: -4.6 }); this.add(this.crate);
    // the empty field to the west (fenced) and the reservoir, hills with forest all around
    for (const [x, z, len, ry] of [[-52, -5.75, 16, 0], [-52, -21, 16, 0], [-60, -13.4, 15.2, Math.PI / 2], [-44, -13.4, 15.2, Math.PI / 2]]) { const f = K.fence(len, 1.0, "#8a6a4a"); f.position.set(x, 0, z); f.rotation.y = ry; this.add(f); }
    this.add(K.mesh(new THREE.PlaneGeometry(36, 40), K.lam("tWater", { color: "#5aa8d8" }), { rx: -Math.PI / 2, x: -46, y: 0.01, z: -52, cast: false }));
    for (const [x, z, r, h, c] of [[-60, -130, 60, 26, "#5f9a4a"], [10, -150, 70, 30, "#558f44"], [80, -120, 55, 22, "#689f52"], [-140, -70, 50, 24, "#5f9a4a"], [130, -40, 50, 20, "#6aa050"], [-30, 140, 60, 18, "#6aa050"], [70, 150, 55, 20, "#5f9a4a"]])
      this.add(K.hill(x, z, r, h, c));
    let s = 11;
    for (const [cx, cz, n, sp] of [[-75, -40, 8, 7], [60, -45, 7, 7], [-5, -48, 9, 8], [40, 40, 6, 9], [-40, 40, 6, 9]]) for (let k = 0; k < n; k++) {
      const t = roundTree(7 + ((k * 7) % 4), ["#3f7a34", "#4f8a3a", "#2f6a2e"][k % 3], s++); t.position.set(cx + ((k * 37) % 5 - 2) * sp, 0, cz + ((k * 23) % 3 - 1) * sp * 0.8); this.add(t);
    }
  }
  /** the stage: k 0 = not there, 1 = built (it rises out of the ground, a little overshoot) */
  stage(k = 1) { this.stageG.visible = k > 0.01; this.stageG.scale.set(1, Math.max(0.01, k), 1); }
  reset() { this.shovel.visible = false; this.crate.visible = false; this.stage(0); }
}


// ---------------------------------------------------------------- 5. frente: the front line in the savanna (nobody's real place)
//   two sandbag walls facing the camera (the government's at x -4, z 0; Biafra's at x 4.5, z -1.5), trenches behind them,
//   a tent and a flag pole on each side (the flags are fx cards from story.js at FLAG_GOV / FLAG_BIA), a crate with a radio
//   spot (RADIO), baobabs, palms and red hills around.
export const FLAG_GOV = { x: -3.4, y: 3.1, z: -1.3, w: 1.5, h: 1.07 };
export const FLAG_BIA = { x: 4.0, y: 3.1, z: -2.8, w: 1.5, h: 1.07 };
export const RADIO = { x: -5.4, y: 1.0, z: 0.9 };
export const DAM = { x: 4, z: -13 };
LIGHTS.sav = { ...LIGHTS.day, fogNear: 90, fogFar: 700, el: 46 };
LOOK.sav = LOOK.day; K.GRADE_OF.sav = "day";
LIGHTS.savG = { ...LIGHTS.golden, fogNear: 90, fogFar: 650, el: 14 };
LOOK.savG = LOOK.golden; K.GRADE_OF.savG = "golden";
export class Frente extends SetBase {
  constructor() {
    super("sav");
    this.add(K.mesh(new THREE.PlaneGeometry(1400, 1400), K.lam("savGrass", { map: K.tex(grassHD(), 200, 200), color: "#c9b86a" }), { rx: -Math.PI / 2, y: -0.02, cast: false }));
    const sandM = K.col("#c9b07a"), sandD = K.col("#a8905e"), dirt = K.col("#6e4a2e");
    const wall = (x0, z, n, rows = 3) => { const g = new THREE.Group(); g.position.set(x0, 0, z); this.add(g);
      for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) g.add(K.mesh(new THREE.SphereGeometry(0.36, 14, 10), (i + r) % 2 ? sandM : sandD, { x: i * 0.66 + (r % 2) * 0.33, y: 0.2 + r * 0.32, s: [1.0, 0.5, 0.72] }));
      return g; };
    wall(-4.6, 0.0, 6); wall(0.9, -1.5, 6);
    this.add(K.mesh(new THREE.PlaneGeometry(4.6, 1.3), dirt, { rx: -Math.PI / 2, x: -2.4, y: 0.005, z: -0.9, cast: false }));
    this.add(K.mesh(new THREE.PlaneGeometry(4.6, 1.3), dirt, { rx: -Math.PI / 2, x: 2.9, y: 0.005, z: -2.4, cast: false }));
    const tent = (x, z, c) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = 0.5;
      g.add(K.mesh(new THREE.ConeGeometry(1.7, 2.2, 4), K.col(c), { y: 1.1, ry: Math.PI / 4 })); this.add(g); };
    tent(-7.5, -4.0, "#7a8a4a"); tent(7.5, -6.0, "#8a7a4a");
    this.crate = K.mesh(B(0.8, 0.6, 0.6), K.lam("crateM", { map: K.tex(planksHD(), 1, 0.5), color: "#b07a4a" }), { x: RADIO.x, y: 0.3, z: RADIO.z }); this.add(this.crate);
    for (const [x, z, h, sd] of [[-16, -14, 12, 1], [16, -18, 11, 2], [-26, -30, 14, 3], [26, -34, 13, 4], [2, -40, 12, 5], [-11, -9, 8, 6], [-21, -20, 9, 7], [20, -26, 9, 8]]) this.add(at(euc(h, sd), V(x, 0, z)));
    // the dam (açude) to the east: water, a muddy rim, reeds
    this.add(K.mesh(new THREE.CylinderGeometry(6.6, 6.9, 0.02, 40), K.col("#8a6a4a"), { x: DAM.x, y: 0.0, z: DAM.z, cast: false }));
    this.add(K.mesh(new THREE.CylinderGeometry(5.8, 5.8, 0.03, 40), K.col("#5a9ac8"), { x: DAM.x, y: 0.012, z: DAM.z, cast: false }));
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, rr2 = 6.2 + 0.4 * Math.sin(i * 3.1); if (Math.sin(a) > 0.3) continue;
      for (let k = 0; k < 3; k++) this.add(K.mesh(new THREE.ConeGeometry(0.06, 1.1 + 0.3 * k, 4), K.col(k % 2 ? "#7a8a3a" : "#5f7a34"), { x: DAM.x + Math.cos(a) * rr2 + 0.15 * k, y: 0.5, z: DAM.z + Math.sin(a) * rr2, rz: (k - 1) * 0.15 })); }
    for (const [x, z, R, H, s] of [[-150, -260, 120, 46, 1], [60, -300, 140, 58, 2], [240, -200, 110, 40, 3], [-280, -80, 100, 38, 4]]) this.add(redHill(x, z, R, H, s, 0));
    this.clouds = new K.Clouds(this.root, LOOK.day.cloud, [[-160, 120, -460, 220, 0], [60, 150, -520, 260, 1], [230, 110, -430, 200, 2]]);
  }
  reset() { this.crate.visible = true; if (this.truck) this.truck.visible = false; }
}


// ---------------------------------------------------------------- shared: eucalyptus, the 1930s army truck
/** a eucalyptus: a pale slim trunk, a couple of limbs and grey-green crowns */
const euc = (h = 10, seed = 1) => {
  const g = new THREE.Group(), r = rng(seed * 11 + 5), bark = K.col("#d9cfbf");
  g.add(K.mesh(new THREE.CylinderGeometry(0.16, 0.26, h * 0.7, 8), bark, { y: h * 0.35, rz: (r() - 0.5) * 0.1 }));
  for (let i = 0; i < 2; i++) { const a = r() * Math.PI * 2; g.add(K.mesh(new THREE.CylinderGeometry(0.07, 0.11, h * 0.32, 6), bark, { x: Math.cos(a) * 0.5, y: h * 0.72, z: Math.sin(a) * 0.5, rz: Math.cos(a) * 0.5, rx: -Math.sin(a) * 0.5 })); }
  for (let i = 0; i < 5; i++) { const a = r() * Math.PI * 2, d = 0.6 + r() * 1.3;
    g.add(K.mesh(new THREE.IcosahedronGeometry(h * (0.13 + 0.05 * r()), 1), K.col(["#7a9a6a", "#6a8a5e", "#8aa478"][i % 3]), { x: Math.cos(a) * d, y: h * (0.82 + 0.14 * r()), z: Math.sin(a) * d, s: [1, 0.8, 1] })); }
  return g;
};
/** the 1930s army truck, bow toward +x: bonnet, cab, flatbed with low sides; story.js poses S.truck and turns S.wheels */
const truck = () => {
  const g = new THREE.Group(), olive = K.col("#4f5f3a"), dark = K.col("#2a2c26"), wood = K.col("#8a6a4a");
  g.add(K.mesh(B(5.4, 0.25, 1.7), dark, { y: 0.7 }));
  g.add(K.mesh(B(1.5, 0.9, 1.4), olive, { x: 1.95, y: 1.25 }));
  g.add(K.mesh(B(0.1, 0.8, 1.2), K.col("#8a8f8a"), { x: 2.72, y: 1.22, cast: false }));
  g.add(K.mesh(B(1.3, 1.5, 1.9), olive, { x: 0.65, y: 1.55 }));
  g.add(K.mesh(B(0.06, 0.55, 1.5), K.col("#5a7a9c"), { x: 1.31, y: 1.85, cast: false }));
  g.add(K.mesh(B(1.45, 0.12, 2.0), K.col("#3a4a2e"), { x: 0.65, y: 2.36 }));
  g.add(K.mesh(B(2.9, 0.14, 2.1), wood, { x: -1.4, y: 0.98 }));
  for (const z of [-1.02, 1.02]) g.add(K.mesh(B(2.9, 0.45, 0.08), wood, { x: -1.4, y: 1.27, z }));
  g.add(K.mesh(B(0.08, 0.45, 2.1), wood, { x: -2.83, y: 1.27 }));
  g.wheels = [];
  for (const [x, z] of [[1.9, 0.95], [1.9, -0.95], [-1.6, 0.95], [-1.6, -0.95]]) {
    const w = new THREE.Group(); w.position.set(x, 0.48, z);
    w.add(K.mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.28, 16), dark, { rx: Math.PI / 2 }), K.mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 10), K.col("#8a8f8a"), { rx: Math.PI / 2 }));
    w.add(K.mesh(B(0.08, 0.6, 0.31), K.col("#5a5e58"), {}));
    g.add(w); g.wheels.push(w);
  }
  for (const z of [-0.95, 0.95]) g.add(K.mesh(B(1.3, 0.12, 0.42), olive, { x: 1.9, y: 1.02, z }), K.mesh(B(1.3, 0.12, 0.42), olive, { x: -1.6, y: 1.02, z }));
  g.add(K.mesh(new THREE.SphereGeometry(0.13, 10, 8), K.col("#f4f1ea"), { x: 2.72, y: 1.5, z: 0.55 }), K.mesh(new THREE.SphereGeometry(0.13, 10, 8), K.col("#f4f1ea"), { x: 2.72, y: 1.5, z: -0.55 }));
  return g;
};

// ---------------------------------------------------------------- 6. fazenda: a wheat farm in Western Australia, 1932 (nobody's real farm)
//   the wheat field north of the wire fence (FENCE_Z), rows of wheat (alpha cards) from z -6 to -30 between x -20 and 40,
//   a dirt track south of the fence, the farmhouse with its water tank and windmill to the west (x -27), eucalyptus,
//   low red hills. S.broken(on) shows the gap in the fence at x 0..4 knocked down; S.truck is posed by story.js.
export const FENCE_Z = -4.5;
export const GAP = { x: 2.0, z: FENCE_Z };
LIGHTS.farm = { ...LIGHTS.day, fogNear: 90, fogFar: 700, el: 50 }; LOOK.farm = LOOK.day; K.GRADE_OF.farm = "day";
LIGHTS.farmG = { ...LIGHTS.golden, fogNear: 90, fogFar: 650, el: 14 }; LOOK.farmG = LOOK.golden; K.GRADE_OF.farmG = "golden";
export class Fazenda extends SetBase {
  constructor() {
    super("farm");
    this.add(K.mesh(new THREE.PlaneGeometry(1400, 1400), K.lam("farmGrass", { map: K.tex(grassHD(), 200, 200), color: "#cdbb72" }), { rx: -Math.PI / 2, y: -0.02, cast: false }));
    // the track (y 0.003) and the field's soil (y 0.006)
    this.add(K.mesh(new THREE.PlaneGeometry(160, 3.2), K.col("#b98f5f"), { rx: -Math.PI / 2, x: 10, y: 0.003, z: -1.6, cast: false }));
    this.add(K.mesh(new THREE.PlaneGeometry(60, 28), K.col("#b8923e"), { rx: -Math.PI / 2, x: 10, y: 0.006, z: -19.5, cast: false }));
    // rows of wheat: alpha cards facing the camera side (+z)
    const wheat = (key, seed) => { const t = ctex(key, 1024, 256, (g, rr2) => { g.clearRect(0, 0, 1024, 256);
      for (let i = 0; i < 300; i++) { const x = rr2() * 1024, h = 140 + rr2() * 100, lean = (rr2() - 0.5) * 34, c = ["#e8c25a", "#d9ad3f", "#f0d27a", "#c99a35"][i % 4];
        g.strokeStyle = "#a87a2a"; g.lineWidth = 5; g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(x + lean * 0.3, 256 - h * 0.6, x + lean, 256 - h); g.stroke();
        g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(x + lean * 0.3, 256 - h * 0.6, x + lean, 256 - h); g.stroke();
        g.fillStyle = c; g.beginPath(); g.ellipse(x + lean, 256 - h - 12, 8, 22, lean * 0.012, 0, Math.PI * 2); g.fill(); } });
      t.wrapS = THREE.RepeatWrapping; t.repeat.set(10, 1); return K.lam(key + "M", { map: t, alphaTest: 0.5, side: THREE.DoubleSide }); };
    const wm = [wheat("wheatA", 1), wheat("wheatB", 2)];
    for (let k = 0; k < 16; k++) { const z = -5.6 - k * 1.55, h = 1.05 + 0.08 * (k % 3);
      this.add(K.mesh(new THREE.PlaneGeometry(60, h), wm[k % 2], { x: 10 + (k % 2) * 0.7, y: h / 2, z, cast: false })); }
    // the fence: two long runs and the gap segment (intact or knocked down)
    for (const [x0, x1] of [[-22, 0], [4, 42]]) { const f = K.fence(x1 - x0, 1.1, "#8a6a4a"); f.position.set((x0 + x1) / 2, 0, FENCE_Z); this.add(f); }
    this.gapOk = K.fence(4, 1.1, "#8a6a4a"); this.gapOk.position.set(GAP.x, 0, FENCE_Z); this.add(this.gapOk);
    this.gapBad = new THREE.Group(); this.gapBad.position.set(GAP.x, 0, FENCE_Z); this.add(this.gapBad);
    const fm = K.col("#8a6a4a");
    this.gapBad.add(K.mesh(B(0.12, 1.1, 0.12), fm, { x: -1.2, y: 0.4, rz: 0.9 }), K.mesh(B(0.12, 1.1, 0.12), fm, { x: 0.6, y: 0.3, z: 0.3, rx: -1.2 }));
    this.gapBad.add(K.mesh(B(4.0, 0.09, 0.07), fm, { x: 0.1, y: 0.05, z: 0.6, ry: 0.25 }), K.mesh(B(3.6, 0.09, 0.07), fm, { x: -0.3, y: 0.05, z: 1.1, ry: -0.15 }));
    // the farmhouse, the water tank and the windmill (west)
    const hs = K.house({ w: 8, d: 6, h: 3.2, wall: "#efe6d2", shutter: "#6a8f5a", roof: "#9aa3a8", roofH: 1.5, key: "farmH" }); hs.position.set(-27, 0, -12); hs.rotation.y = 0.35; this.add(hs);
    const tank = new THREE.Group(); tank.position.set(-21.5, 0, -8.5); this.add(tank);
    for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) tank.add(K.mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 6), K.col("#6b4a30"), { x, y: 1.1, z }));
    tank.add(K.mesh(new THREE.CylinderGeometry(1.25, 1.25, 1.8, 20), K.col("#a8b0b4"), { y: 3.1 }), K.mesh(new THREE.ConeGeometry(1.35, 0.45, 20), K.col("#8f979c"), { y: 4.22 }));
    this.mill = new THREE.Group(); this.mill.position.set(-17.5, 0, -10); this.add(this.mill);
    for (const [x, z] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) this.mill.add(K.mesh(new THREE.CylinderGeometry(0.06, 0.08, 8.3, 6), K.col("#8a8f94"), { x: x * 0.55, y: 4.1, z: z * 0.55, rz: -x * 0.11, rx: z * 0.11 }));
    this.rotor = new THREE.Group(); this.rotor.position.set(0, 8.4, 0.45); this.mill.add(this.rotor);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; this.rotor.add(K.mesh(B(0.34, 1.3, 0.04), K.col("#c9ced2"), { x: Math.cos(a) * 0.85, y: Math.sin(a) * 0.85, rz: a - Math.PI / 2 })); }
    this.rotor.add(K.mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.3, 10), K.col("#5a5e62"), { rx: Math.PI / 2 }));
    this.mill.add(K.mesh(B(0.05, 0.9, 1.6), K.col("#c9ced2"), { y: 8.4, z: -1.0 }));
    // eucalyptus and hills
    for (const [x, z, h, sd] of [[-34, -6, 11, 11], [-12, -38, 12, 12], [26, -40, 13, 13], [46, -12, 10, 14], [-30, 10, 9, 15], [40, 12, 10, 16], [56, -30, 12, 17]]) this.add(at(euc(h, sd), V(x, 0, z)));
    for (const [x, z, R, H, sd] of [[-150, -260, 120, 40, 1], [80, -300, 140, 50, 2], [260, -220, 110, 36, 3], [-300, -60, 100, 30, 4]]) this.add(redHill(x, z, R, H, sd, 0));
    this.truck = truck(); this.add(this.truck);
    this.clouds = new K.Clouds(this.root, LOOK.day.cloud, [[-160, 120, -460, 220, 0], [60, 150, -520, 260, 1], [230, 110, -430, 200, 2]]);
    this.reset();
  }
  reset() { this.broken(false); this.truck.visible = false; this.rotor.rotation.z = 0; }
  broken(on) { this.gapOk.visible = !on; this.gapBad.visible = on; }
  /** the truck at (x, z) heading ry, wheels turned by the distance travelled, bouncing with t */
  drive(x, z, ry, t, dist = 0, bump = 1) {
    const T = this.truck; T.visible = true; T.position.set(x, 0.04 * bump * Math.abs(Math.sin(t * 9)), z); T.rotation.set(0.02 * bump * Math.sin(t * 7), ry, 0.03 * bump * Math.sin(t * 11));
    for (const w of T.wheels) w.rotation.z = -dist / 0.48;
  }
}

// ---------------------------------------------------------------- 7. santuario: a chapel on top of a green hill (nobody's real building)
//   the hill is a dome (centre HILL, radius r, height h); a dirt path climbs it from the camera side (z +) to the chapel on top;
//   pines around, blue mountains far behind. hillY(x, z) gives the ground height for the walkers.
export const HILL = { x: 0, z: -30, r: 34, h: 9 };
export const hillY = (x, z) => { const d2 = ((x - HILL.x) ** 2 + (z - HILL.z) ** 2) / HILL.r ** 2; return d2 >= 1 ? 0 : HILL.h * Math.sqrt(1 - d2); };
export const PATH = (k) => { const z = 4 - 30 * k, x = 3.2 * Math.sin(k * 5.2) - 1.0 * k; return [x, hillY(x, z), z]; };
export class Santuario extends SetBase {
  constructor() {
    super("town");
    this.add(K.mesh(new THREE.PlaneGeometry(900, 900), K.lam("sGrass", { map: K.tex(grassHD(), 160, 160), color: "#a6cf6a" }), { rx: -Math.PI / 2, y: -0.02, cast: false }));
    const geo = new THREE.SphereGeometry(HILL.r, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2);
    this.add(K.mesh(geo, K.lam("sHill", { map: K.tex(grassHD(), 30, 12), color: "#9cc964" }), { x: HILL.x, y: -0.01, z: HILL.z, s: [1, HILL.h / HILL.r, 1], cast: false }));
    // the path: small quads laid on the dome, a little above it
    const dirt = K.col("#d8c49a");
    for (let i = 0; i < 60; i++) {
      const k0 = i / 60, k1 = (i + 1) / 60, A = PATH(k0), Bp = PATH(k1), len = Math.hypot(Bp[0] - A[0], Bp[1] - A[1], Bp[2] - A[2]) + 0.06;
      const m = K.mesh(new THREE.PlaneGeometry(1.5, len), dirt, { cast: false });
      m.position.set((A[0] + Bp[0]) / 2, (A[1] + Bp[1]) / 2 + 0.05, (A[2] + Bp[2]) / 2);
      m.lookAt(V(Bp[0], Bp[1] + 0.05, Bp[2])); m.rotateX(-Math.PI / 2);
      this.add(m);
    }
    // the chapel on top: white nave, red roof, a small bell tower with a cross, a dark door facing the path
    const top = PATH(1), ch = new THREE.Group(); ch.position.set(top[0], top[1] - 0.1, top[2] - 4.5); this.add(ch); this.chapel = ch;
    const white = K.col("#f6f2e8");
    ch.add(K.mesh(B(5.2, 4.2, 7.5), white, { y: 2.1 }));
    const roofM = K.lam("capRoof", { map: K.tex(K.roofHD("#b5563c"), 2, 1.5) });
    const cr = K.gableRoof(7.5, 5.2, 2.2, 0.3, roofM, white); cr.rotation.y = Math.PI / 2; cr.position.y = 4.2; ch.add(cr);
    ch.add(K.mesh(B(2.0, 7.2, 2.0), white, { y: 3.6, z: 3.2 }), K.mesh(new THREE.ConeGeometry(1.6, 2.4, 4), K.col("#b5563c"), { y: 8.4, z: 3.2, ry: Math.PI / 4 }));
    ch.add(K.mesh(B(0.14, 1.2, 0.14), K.col("#e6c35a"), { y: 10.1, z: 3.2 }), K.mesh(B(0.7, 0.14, 0.14), K.col("#e6c35a"), { y: 10.3, z: 3.2 }));
    ch.add(K.mesh(B(1.3, 2.3, 0.1), K.col("#6a3a24"), { y: 1.15, z: 4.22, cast: false }), K.mesh(B(0.9, 1.1, 0.1), K.col("#3a2a24"), { y: 5.6, z: 4.22, cast: false }));
    for (const [x, z, h] of [[-9, -8, 7], [-12, -14, 8], [9, -10, 7.5], [12, -18, 8], [-7, -26, 6.5], [7, -27, 7], [-15, 2, 7], [15, -2, 6.5], [-4, -40, 7], [5, -42, 6]]) {
      const t = K.pine(h, "#2f5a3e"); t.position.set(x, hillY(x, z) - 0.1, z); this.add(t); }
    for (const [x, z, r, h, c] of [[-120, -240, 110, 70, "#7a9ac0"], [60, -260, 130, 85, "#6f8fb8"], [200, -220, 100, 60, "#7fa0c4"], [-240, -180, 90, 50, "#86a6c8"]]) this.add(K.mountain ? K.mountain(x, z, r, h, c) : K.hill(x, z, r, h, c));
    for (const [x, z, r, h, c] of [[-70, -90, 50, 16, "#6aa050"], [70, -95, 55, 18, "#5f9a4a"]]) this.add(K.hill(x, z, r, h, c));
    this.clouds = new K.Clouds(this.root, LOOK.day.cloud, [[-160, 120, -460, 220, 0], [60, 150, -520, 260, 1], [230, 110, -430, 200, 2]]);
  }
  reset() {}
}

export const SETS = { estadio: Estadio, interior: Interior, mesa: Mesa, cidade: Cidade, frente: Frente, fazenda: Fazenda, santuario: Santuario };
export { smooth, V, ballPile };
