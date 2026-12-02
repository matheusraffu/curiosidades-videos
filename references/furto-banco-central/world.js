// The places of "O túnel do Banco Central" (Fortaleza, 2005), built on the "Proibido morrer" town. Each set builds its world
// once; story.js poses it per frame (camera, light, cast).
//   rua    a street in Fortaleza (nobody's real buildings): colourful houses, the grass shop (x 12.75), the bank (x 32), the
//          church and the square with palms; far to the west (x -80) a road in the hills with the car carrier and a police car
//   sub    underground: the shop's back room with the hole (x -24), the tunnel (x 0, running along -z), the vault (x 24)
//   mesa   a wooden desk seen from above, for the paper things
import * as THREE from "three";
import * as K from "./kit.js";
import { LOOK, LIGHTS } from "./src/lights.js";
import { Cast } from "./cast.js";
import { ctex, rng, grassHD, planksHD } from "./src/paint.js";
import { Pen, INK } from "./src/toonx.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const smooth = (x) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };

LIGHTS.room = { ...LIGHTS.day, fogNear: 60, fogFar: 400, lit: [1.5, 1.42, 1.28], shade: [0.42, 0.4, 0.46], lift: [0.08, 0.08, 0.12] };
LOOK.room = LOOK.day; K.GRADE_OF.room = "day";
LIGHTS.town = { ...LIGHTS.day, fogNear: 120, fogFar: 900, el: 42 };
LOOK.town = LOOK.day; K.GRADE_OF.town = "day";
LIGHTS.townG = { ...LIGHTS.golden, fogNear: 110, fogFar: 800, el: 16 };
LOOK.townG = LOOK.golden; K.GRADE_OF.townG = "golden";
// underground: warm bulb light, the far end of the tunnel sinks into brown darkness
LIGHTS.tunnel = { ...LIGHTS.day, lit: [1.55, 1.16, 0.78], shade: [0.36, 0.26, 0.22], lift: [0.09, 0.06, 0.04], fog: "#2a1a10", fogNear: 6, fogFar: 40, hemiI: 0.45 };
LOOK.tunnel = LOOK.day; K.GRADE_OF.tunnel = "day";
// the vault: cool steel under strip lights; vaultN = the same room at night, lights off
LIGHTS.vault = { ...LIGHTS.day, fogNear: 40, fogFar: 300, lit: [1.32, 1.38, 1.5], shade: [0.38, 0.4, 0.5], lift: [0.07, 0.08, 0.12] };
LOOK.vault = LOOK.day; K.GRADE_OF.vault = "day";
LIGHTS.vaultN = { ...LIGHTS.day, fogNear: 30, fogFar: 200, lit: [0.85, 0.92, 1.2], shade: [0.17, 0.19, 0.3], lift: [0.04, 0.05, 0.1], hemiI: 0.32 };
LOOK.vaultN = LOOK.day; K.GRADE_OF.vaultN = "day";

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
const roundTree = (h, c = "#4f8a3a", seed = 1) => {
  const g = new THREE.Group(), r = rng(seed);
  g.add(K.mesh(new THREE.CylinderGeometry(0.03 * h, 0.05 * h, h * 0.55, 8), K.col("#6b4a36"), { y: h * 0.27 }));
  for (let i = 0; i < 4; i++) g.add(K.mesh(new THREE.SphereGeometry(h * (0.22 + 0.06 * r()), 14, 10), K.col(c), { x: (r() - 0.5) * h * 0.36, y: h * (0.64 + 0.12 * r()), z: (r() - 0.5) * h * 0.36 }));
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
// bricks of old R$ 50 notes: ochre bundles with a white paper band (a texture for shelves and pallets)
const moneyTex = () => ctex("bcMoney", 512, 256, (g) => {
  g.fillStyle = "#6a4422"; g.fillRect(0, 0, 512, 256);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const x = c * 128 + 4, y = r * 64 + 4, w = 120, h = 56;
    g.fillStyle = ["#c99a5a", "#d2a565", "#bf9050"][(r + c) % 3]; g.fillRect(x, y, w, h);
    g.strokeStyle = "rgba(90,52,20,0.55)"; g.lineWidth = 2; for (let k = 8; k < h; k += 8) { g.beginPath(); g.moveTo(x + 2, y + k); g.lineTo(x + w - 2, y + k); g.stroke(); }
    g.fillStyle = "#f4f1ea"; g.fillRect(x + w / 2 - 12, y, 24, h);
    g.fillStyle = "#6a4422"; g.font = "900 15px 'Nunito Sans', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("50", x + w / 2, y + h / 2);
    g.strokeStyle = "#3a2410"; g.lineWidth = 3; g.strokeRect(x, y, w, h);
  }
});

// ---------------------------------------------------------------- 1. rua: a street in Fortaleza
//   street along x at z 0 (cobbles, z -3.5..3.5), houses on the north side facing +z (fronts at z -5.4), the grass shop
//   (x 9.5..16), the bank (x 19..45, front z -6.4, forecourt, low wall, flag), the church (x -22), the square (south).
//   The road to the west (x < -55) has no houses: hills, the car carrier (x -84, cab front at x -75, heading +x) and the
//   police car parked across its way (x -72.6, facing +x).
export const SHOP = { x: 12.75, z: -5.4 };
export const BANK = { x: 32, z: -6.4 };
export const BANKFLAG = { x: 21.2, y: 5.6, z: -5.6, w: 2.1, h: 1.5 };
export const PRACA = { x: -6, z: 9 };
export const IGREJA = { x: -22, z: -8.6 };
export const TRUCK = { x: -84, z: 0.0 };
export class Rua extends SetBase {
  constructor() {
    super("town");
    this.add(K.mesh(new THREE.PlaneGeometry(900, 900), K.lam("tGrass", { map: K.tex(grassHD(), 160, 160), color: "#a6cf6a" }), { rx: -Math.PI / 2, y: -0.02, cast: false }));
    const cob = K.lam("tCob", { map: K.tex(K.cobbleHD(), 40, 2.2), color: "#c9bfae" });
    this.add(K.mesh(new THREE.PlaneGeometry(180, 7), cob, { rx: -Math.PI / 2, x: -30, y: 0, cast: false }));
    this.add(K.mesh(B(108, 0.14, 1.9), K.col("#d8d0c2"), { x: -6, y: 0.07, z: -4.45 }), K.mesh(B(108, 0.14, 1.5), K.col("#d8d0c2"), { x: -6, y: 0.07, z: 4.25 }));
    // houses (north side), leaving the church plot (x -26..-18), the shop (x 9.5..16) and the bank (x > 17)
    const WALLS = ["#f4cf3a", "#7fb8e0", "#9fd08a", "#f2ebdd", "#f0a050", "#c9a0e0", "#7fd0c0", "#e8a87c"];
    const SHUT = ["#2f5f9a", "#7a3b2c", "#3f7a3a", "#2f5f9a", "#5a3a8a", "#7a3b2c", "#2f6a5a", "#a83a2a"];
    let i = 0;
    for (const [x0, x1] of [[-47, -27], [-17, 9.3]]) for (let x = x0; x + 6.2 <= x1 + 0.01; ) {
      const w = 6.2 + ((i * 37) % 3) * 0.9, h = 3.6 + ((i * 53) % 2) * 0.5;
      const hs = K.house({ w, d: 7, h, wall: WALLS[i % 8], shutter: SHUT[i % 8], roof: i % 3 ? "#b5563c" : "#a84a32", roofH: 1.8, key: "bc" + (i % 8) });
      hs.position.set(x + w / 2, 0.14, -5.4 - 3.5); this.add(hs); x += w + 0.15; i++;
    }
    // ---- the grass shop: a pink house, the green sign, rolls of artificial grass and a sample lawn on the pavement
    const shop = K.house({ w: 6.5, d: 7, h: 3.9, wall: "#e88aa0", shutter: "#3f7a3a", roof: "#b5563c", roofH: 1.8, key: "bcShop" });
    shop.position.set(SHOP.x, 0.14, SHOP.z - 3.5); this.add(shop);
    this.signGrama = picture(penTex("bcGramaSign", 840, 500, (p) => { const g = p.g; g.fillStyle = "#2f8a3a"; g.fillRect(0, 0, 840, 500);
      g.fillStyle = "#4fbf4a"; for (let x = 0; x < 840; x += 16) { g.beginPath(); g.moveTo(x, 500); g.lineTo(x + 8, 446 - (x * 7) % 22); g.lineTo(x + 16, 500); g.fill(); }
      g.strokeStyle = "#f4f1ea"; g.lineWidth = 10; g.strokeRect(14, 14, 812, 472);
      txt(g, "GRAMA", 420, 126, 150, "#ffffff"); txt(g, "SINTÉTICA", 420, 266, 104, "#f4f1ea"); txt(g, "jardins · campos · quintais", 420, 370, 40, "#e6f6d0", 700); }), 2.9, 1.73);
    this.signGrama.position.set(SHOP.x, 3.12, SHOP.z + 0.05); this.add(this.signGrama);
    this.signAluga = picture(penTex("bcAluga", 512, 300, (p) => { const g = p.g; g.fillStyle = "#fbf6ea"; g.fillRect(0, 0, 512, 300); g.strokeStyle = "#d42a2a"; g.lineWidth = 14; g.strokeRect(10, 10, 492, 280);
      txt(g, "ALUGA-SE", 256, 128, 96, "#d42a2a"); txt(g, "tratar aqui", 256, 222, 44, "#3a3440", 700); }), 1.5, 0.88);
    this.signAluga.position.set(SHOP.x + 1.9, 1.75, SHOP.z + 0.05); this.add(this.signAluga);
    this.rolls = new THREE.Group(); this.add(this.rolls);
    const grassM = K.lam("bcRoll", { color: "#4fae4a" }), backM = K.col("#2a6a2a");
    for (const [x, y, z] of [[SHOP.x - 2.6, 0.36, SHOP.z + 0.75], [SHOP.x - 2.6, 0.36, SHOP.z + 1.3], [SHOP.x - 2.6, 0.78, SHOP.z + 1.02]]) {
      this.rolls.add(K.mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.2, 16), grassM, { x, y, z, rz: Math.PI / 2 }));
      for (const s of [-1, 1]) this.rolls.add(K.mesh(new THREE.CircleGeometry(0.2, 16), backM, { x: x + s * 0.605, y, z, ry: s * Math.PI / 2, cast: false }));
    }
    this.rolls.add(K.mesh(B(1.7, 0.03, 1.1), K.lam("bcLawn", { map: K.tex(grassHD(), 2, 1.3), color: "#5fcf5a" }), { x: SHOP.x + 1.9, y: 0.155, z: SHOP.z + 0.85 }));
    this.rolls.add(K.mesh(B(0.06, 1.0, 0.06), K.col("#7a5a3a"), { x: SHOP.x + 2.9, y: 0.64, z: SHOP.z + 1.3 }));
    const price = picture(penTex("bcPrice", 320, 220, (p) => { const g = p.g; g.fillStyle = "#f4cf3a"; g.fillRect(0, 0, 320, 220); g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(4, 4, 312, 212);
      txt(g, "PROMOÇÃO", 160, 70, 46, "#d42a2a"); txt(g, "R$ 9,90 m²", 160, 150, 50, INK); }), 0.7, 0.48);
    price.position.set(SHOP.x + 2.9, 1.2, SHOP.z + 1.33); this.rolls.add(price);
    // ---- the bank: a three-storey block, window bands, the plaque, the forecourt, a low wall with a gate, the flag pole
    const bank = new THREE.Group(); bank.position.set(BANK.x, 0.14, BANK.z - 7); this.add(bank);
    const face = penTex("bcBankFace", 1024, 420, (p) => { const g = p.g; g.fillStyle = "#d9dcdf"; g.fillRect(0, 0, 1024, 420);
      for (let r = 0; r < 3; r++) { g.fillStyle = "#6f97bd"; g.fillRect(20, 30 + r * 92, 984, 58); g.fillStyle = "#9fc0de"; g.fillRect(20, 30 + r * 92, 984, 12);
        g.fillStyle = "#c9ccd0"; for (let x = 20; x <= 1004; x += 48) g.fillRect(x, 30 + r * 92, 6, 58); }
      g.fillStyle = "#2b2731"; g.fillRect(232, 300, 560, 62); g.strokeStyle = "#e6c35a"; g.lineWidth = 6; g.strokeRect(240, 306, 544, 50);
      txt(g, "BANCO CENTRAL", 512, 332, 46, "#f4cf3a");
      g.fillStyle = "#4a6a8a"; g.fillRect(420, 368, 184, 52); g.fillStyle = "#8fb0cc"; for (let x = 424; x < 600; x += 46) g.fillRect(x, 372, 40, 48); });
    const grey = K.col("#d2d5d9");
    bank.add(K.mesh(B(26, 10.6, 14), [grey, grey, K.col("#b9bcc0"), grey, K.lam("bcBankF", { map: face }), grey], { y: 5.3 }));
    bank.add(K.mesh(B(26.6, 0.5, 14.6), K.col("#c4c7cb"), { y: 10.85 }));
    for (const x of [-3.2, 3.2]) bank.add(K.mesh(B(0.7, 3.4, 0.7), K.col("#eef0f2"), { x, y: 1.7, z: 7.4 }));
    bank.add(K.mesh(B(8, 0.35, 1.6), K.col("#eef0f2"), { y: 3.5, z: 7.5 }));
    bank.add(K.mesh(B(7, 0.12, 1.2), K.col("#c4c7cb"), { y: 0.06, z: 7.6 }), K.mesh(B(6, 0.12, 0.8), K.col("#c4c7cb"), { y: 0.18, z: 7.4 }));
    this.add(K.mesh(B(28, 0.14, 1.0), K.col("#cfc8bb"), { x: BANK.x, y: 0.07, z: -5.9 }));
    for (const [x, w] of [[24.25, 11.5], [39.75, 11.5]]) this.add(K.mesh(B(w, 0.9, 0.25), K.col("#eceae4"), { x, y: 0.59, z: -5.35 }), K.mesh(B(w, 0.1, 0.35), K.col("#b9b4aa"), { x, y: 1.08, z: -5.35 }));
    this.add(K.mesh(new THREE.CylinderGeometry(0.05, 0.05, 6.4, 8), K.col("#d0d4da"), { x: BANKFLAG.x - 1.1, y: 3.34, z: BANKFLAG.z }));
    for (const [x, z] of [[18.6, -5.0], [45.4, -5.0]]) { const t = palm(8.5, Math.round(x * 7)); t.position.set(x, 0.14, z); this.add(t); }
    // the church; the square with palms, benches, a flower bed; street lights
    const ch = new THREE.Group(); ch.position.set(IGREJA.x, 0, -14); this.add(ch);
    const white = K.col("#f6f2e8"), trim = K.col("#e6c35a"), dk = K.col("#7a3b2c");
    ch.add(K.mesh(B(7.2, 6.2, 11), white, { y: 3.1 }));
    const roofM = K.lam("chRoof", { map: K.tex(K.roofHD("#b5563c"), 3, 2) });
    const cr = K.gableRoof(11, 7.2, 2.6, 0.4, roofM, white); cr.rotation.y = Math.PI / 2; cr.position.y = 6.2; ch.add(cr);
    ch.add(K.mesh(B(3.0, 10.5, 3.0), white, { y: 5.25, z: 5.0 }), K.mesh(new THREE.ConeGeometry(2.25, 3.2, 4), K.col("#b5563c"), { y: 12.1, z: 5.0, ry: Math.PI / 4 }));
    ch.add(K.mesh(B(0.16, 1.4, 0.16), trim, { y: 14.3, z: 5.0 }), K.mesh(B(0.8, 0.16, 0.16), trim, { y: 14.5, z: 5.0 }));
    ch.add(K.mesh(B(1.4, 1.7, 0.1), K.col("#3a2a24"), { y: 8.6, z: 6.52, cast: false }), K.mesh(B(1.6, 2.9, 0.12), dk, { y: 1.45, z: 6.54, cast: false }));
    for (const x of [-2.5, 2.5]) ch.add(K.mesh(B(0.9, 1.6, 0.1), K.col("#5a7ab0"), { x, y: 3.4, z: 5.52, cast: false }));
    this.add(K.mesh(new THREE.PlaneGeometry(9, 3.6), K.lam("chYard", { map: K.tex(K.cobbleHD(), 3, 1.2), color: "#e2d8c6" }), { rx: -Math.PI / 2, x: IGREJA.x, y: 0.15, z: -7.3, cast: false }));
    this.add(K.mesh(new THREE.PlaneGeometry(18, 11), K.lam("tPraca", { map: K.tex(K.cobbleHD(), 6, 4), color: "#e6dccb" }), { rx: -Math.PI / 2, x: PRACA.x, y: 0.006, z: 10.5, cast: false }));
    for (const [x, z, h, s] of [[-13, 7, 7.5, 3], [-12.5, 14, 8.2, 4], [0.5, 7.2, 7.8, 5], [1, 14.2, 8, 6]]) { const t = palm(h, s * 11); t.position.set(x, 0, z); this.add(t); }
    { const t = roundTree(6.5, "#4f8a3a", 7); t.position.set(-6, 0, 15); this.add(t); }
    for (const [x, z] of [[7, 6.4], [26, 6.4], [40, 6.4], [-30, 6.4], [-44, 6.4]]) { const t = palm(7.2, Math.round(Math.abs(x) * 3 + 5)); t.position.set(x, 0, z); this.add(t); }
    const bench = () => { const g = new THREE.Group(), wd = K.col("#8a5a32"), ir = K.col("#3a3f4a");
      g.add(K.mesh(B(1.8, 0.08, 0.5), wd, { y: 0.48 }), K.mesh(B(1.8, 0.45, 0.07), wd, { y: 0.78, z: -0.24, rx: -0.12 }));
      for (const x of [-0.75, 0.75]) g.add(K.mesh(B(0.07, 0.48, 0.5), ir, { x, y: 0.24 }));
      return g; };
    for (const [x, z, ry] of [[-9.5, 9.0, 0], [-2.5, 9.0, 0], [-6, 13.2, Math.PI]]) { const b = bench(); b.position.set(x, 0.006, z); b.rotation.y = ry; this.add(b); }
    this.add(K.mesh(new THREE.CylinderGeometry(1.3, 1.4, 0.35, 24), K.col("#e8dcc4"), { x: -6, y: 0.18, z: 11 }), K.mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.1, 24), K.col("#5a8a3a"), { x: -6, y: 0.36, z: 11, cast: false }));
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; this.add(K.mesh(new THREE.SphereGeometry(0.16, 8, 6), K.col(k % 2 ? "#e2455a" : "#f4cf3a"), { x: -6 + Math.cos(a) * 0.8, y: 0.48, z: 11 + Math.sin(a) * 0.8 })); }
    for (let x = -50; x <= 50; x += 13) { if (x === 15) continue; const l = K.streetlight(); l.position.set(x, 0.14, 4.4); l.rotation.y = Math.PI / 2; this.add(l); }
    // ---- the road in the hills (Minas): the car carrier heading +x, stopped by a police car
    const truck = new THREE.Group(); truck.position.set(TRUCK.x, 0, TRUCK.z); this.add(truck); this.truck = truck;
    const red = K.col("#c8392f"), dark = K.col("#2a2a30"), steel = K.col("#8f949c");
    truck.add(K.mesh(B(2.5, 2.7, 2.5), red, { x: 7.7, y: 1.75 }));
    truck.add(K.mesh(B(0.06, 1.0, 2.1), K.col("#5f7d9c"), { x: 8.96, y: 2.35, cast: false }), K.mesh(B(0.2, 0.35, 2.5), K.col("#3a3a42"), { x: 9.0, y: 0.7 }));
    for (const z of [-0.85, 0.85]) truck.add(K.mesh(new THREE.SphereGeometry(0.14, 12, 8), K.glow(1, 1, 0.9), { x: 8.98, y: 0.95, z, s: [0.4, 1, 1] }));
    truck.add(K.mesh(B(15, 0.25, 2.5), dark, { x: -0.6, y: 1.05 }), K.mesh(B(14, 0.16, 2.5), steel, { x: -1.0, y: 3.1 }));
    for (let x = -7.4; x <= 6; x += 2.7) for (const z of [-1.18, 1.18]) truck.add(K.mesh(B(0.12, 2.1, 0.12), steel, { x, y: 2.1, z }));
    for (const x of [7.9, 4.2, 3.0, -5.6, -6.8]) for (const z of [-1.1, 1.1]) truck.add(K.mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.36, 18), dark, { x, y: 0.52, z, rx: Math.PI / 2 }));
    this.cars = [];
    for (const [x, y, c] of [[-4.8, 1.18, "#3a8fd8"], [0.4, 1.18, "#f4f1ea"], [-5.2, 3.18, "#f4cf3a"], [0.0, 3.18, "#2fa35a"]]) {
      const car = K.car(c); car.scale.setScalar(0.88); car.rotation.y = Math.PI / 2; car.position.set(x, y, 0); truck.add(car); this.cars.push(car);
    }
    const pol = K.car("#f4f4f4"); pol.position.set(-72.6, 0, 0.0); pol.rotation.y = Math.PI / 2; this.add(pol); this.police = pol;
    pol.add(K.mesh(B(1.94, 0.22, 1.0), K.col("#1f2c52"), { y: 0.62, z: 0.3 }));
    this.sirenB = K.mesh(B(0.5, 0.16, 0.3), K.glow(0.3, 0.5, 3), { x: -0.28, y: 1.66, z: -0.25 }); this.sirenR = K.mesh(B(0.5, 0.16, 0.3), K.glow(3, 0.2, 0.2), { x: 0.28, y: 1.66, z: -0.25 });
    pol.add(this.sirenB, this.sirenR);
    for (const [x, z, r, h, c] of [[-130, -70, 60, 30, "#5f9a4a"], [-170, 30, 70, 34, "#558f44"], [-90, 70, 50, 24, "#689f52"], [-110, -150, 70, 36, "#558f44"], [-40, -130, 60, 26, "#5f9a4a"], [60, -140, 70, 30, "#558f44"], [-30, 140, 60, 18, "#6aa050"], [70, 150, 55, 20, "#5f9a4a"]])
      this.add(K.hill(x, z, r, h, c));
    let s = 11;
    for (const [cx, cz, n, sp] of [[-95, -30, 8, 6], [-100, 30, 7, 7], [-62, -40, 6, 7], [-60, 35, 6, 8], [40, 40, 6, 9]]) for (let k = 0; k < n; k++) {
      const t = roundTree(7 + ((k * 7) % 4), ["#3f7a34", "#4f8a3a", "#2f6a2e"][k % 3], s++); t.position.set(cx + ((k * 37) % 5 - 2) * sp, 0, cz + ((k * 23) % 3 - 1) * sp * 0.8); this.add(t);
    }
  }
  shopMode(m) { const loja = m !== "aluga"; this.signGrama.visible = loja; this.rolls.visible = loja; this.signAluga.visible = !loja; }
  siren(t) { const on = Math.floor(t * 5) % 2 === 0; this.sirenB.visible = on; this.sirenR.visible = !on; }
  reset() { this.shopMode("loja"); this.sirenB.visible = this.sirenR.visible = true; this.truck.position.set(TRUCK.x, 0, TRUCK.z); this.police.visible = true; }
}

// ---------------------------------------------------------------- 2. sub: the shop's back room, the tunnel, the vault
export const ROOM = { x: -24 };
export const HOLE_R = { x: -25.0, z: -1.2 };
export const TUN = { x: 0, w: 1.7, h: 2.0, z0: 3, z1: -72 };
export const COFRE = { x: 24 };
export const HOLE_V = { x: 24.0, z: 1.2 };
export class Sub extends SetBase {
  constructor() {
    super("tunnel");
    const plank = (key, c, rx, ry) => K.lam(key, { map: K.tex(planksHD(), rx, ry), color: c });
    const dirt = K.col("#7a5232"), dirtD = K.col("#5e3e24");
    // ---- A. the shop's back room (x -24): plank floor, plaster walls, the hole with a ladder, dirt, sacks, buckets, grass rolls
    const RX = ROOM.x;
    this.add(K.mesh(B(10, 0.1, 10), plank("bcRoomFloor", "#b8865a", 3, 3), { x: RX, y: -0.05, cast: false }));
    const plaster = K.col("#eadcc0"), plasterD = K.col("#c9b48e");
    this.add(K.mesh(B(10, 3.4, 0.2), plaster, { x: RX, y: 1.7, z: -5.0, cast: false }), K.mesh(B(10, 1.0, 0.22), plasterD, { x: RX, y: 0.5, z: -4.98, cast: false }));
    for (const s of [-1, 1]) this.add(K.mesh(B(0.2, 3.4, 10), plaster, { x: RX + s * 5, y: 1.7, cast: false }), K.mesh(B(0.22, 1.0, 10), plasterD, { x: RX + s * 4.98, y: 0.5, cast: false }));
    this.add(K.mesh(B(1.5, 0.02, 1.5), K.col("#120a06"), { x: HOLE_R.x, y: 0.004, z: HOLE_R.z, cast: false }));
    for (const [dx, dz, w, d] of [[0, -0.8, 1.7, 0.12], [0, 0.8, 1.7, 0.12], [-0.8, 0, 0.12, 1.5], [0.8, 0, 0.12, 1.5]]) this.add(K.mesh(B(w, 0.08, d), K.col("#8a5a32"), { x: HOLE_R.x + dx, y: 0.04, z: HOLE_R.z + dz }));
    const lad = new THREE.Group(); lad.position.set(HOLE_R.x + 0.1, 0, HOLE_R.z - 0.35); lad.rotation.x = -0.22; this.add(lad);
    for (const x of [-0.25, 0.25]) lad.add(K.mesh(B(0.07, 2.6, 0.07), K.col("#a8784a"), { x, y: 0.3 }));
    for (let y = -0.7; y < 1.6; y += 0.36) lad.add(K.mesh(B(0.5, 0.05, 0.05), K.col("#a8784a"), { y }));
    for (const [x, z, sx, sy, sz] of [[RX + 1.6, -3.3, 1.4, 0.7, 1.1], [RX + 3.0, -2.2, 1.0, 0.55, 0.9], [RX - 3.2, -3.4, 1.2, 0.8, 1.0]])
      this.add(K.mesh(new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), dirt, { x, y: 0, z, s: [sx, sy, sz] }));
    const sackM = K.col("#c9a46a");
    for (const [x, y, z, r] of [[RX + 3.6, 0.22, 0.6, 0.2], [RX + 3.6, 0.22, 1.3, -0.1], [RX + 3.6, 0.62, 0.95, 0.05], [RX + 2.9, 0.22, 1.0, 0.3]])
      this.add(K.mesh(new THREE.SphereGeometry(0.34, 14, 10), sackM, { x, y, z, s: [1.3, 0.68, 0.9], ry: r }));
    for (const [x, z] of [[RX - 1.4, 0.4], [RX - 1.0, -0.2]]) { this.add(K.mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.36, 14), K.col("#7d848c"), { x, y: 0.18, z }), K.mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 14), dirtD, { x, y: 0.34, z, cast: false })); }
    const shovel = new THREE.Group(); shovel.position.set(RX - 4.7, 0, -4.6); shovel.rotation.z = -0.2; this.add(shovel);
    shovel.add(K.mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 8), K.col("#8a5a32"), { y: 0.85 }), K.mesh(B(0.26, 0.34, 0.03), K.col("#8f949c"), { y: 0.17 }));
    const grassM = K.lam("bcRoll", { color: "#4fae4a" });
    for (const [y, z] of [[0.23, 2.2], [0.23, 2.7], [0.66, 2.45]]) this.add(K.mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.2, 16), grassM, { x: RX - 4.2, y, z, rz: Math.PI / 2 }));
    this.add(K.mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.8, 4), K.col("#2a2a30"), { x: RX - 0.2, y: 3.0, z: -0.8 }), K.mesh(new THREE.SphereGeometry(0.09, 12, 10), K.glow(3, 2.6, 1.6), { x: RX - 0.2, y: 2.56, z: -0.8 }));
    // ---- B. the tunnel (x 0, z 3 -> -72): plank walls, canvas ceiling, frames, a string of bulbs, a ventilation duct, a fan
    const L = TUN.z0 - TUN.z1, zc = (TUN.z0 + TUN.z1) / 2, w = TUN.w, h = TUN.h;
    this.add(K.mesh(new THREE.PlaneGeometry(w + 0.3, L), K.lam("bcTunFloor", { map: K.tex(K.cobbleHD(), 1, 30), color: "#8a5e38" }), { rx: -Math.PI / 2, x: 0, y: 0, z: zc, cast: false }));
    for (const s of [-1, 1]) this.add(K.mesh(B(0.12, h + 0.1, L), plank("bcTunWall", "#a8784a", 30, 1), { x: s * (w / 2 + 0.06), y: h / 2, z: zc, cast: false }));
    this.add(K.mesh(B(w + 0.36, 0.12, L), K.col("#5f6f80"), { x: 0, y: h + 0.06, z: zc, cast: false }));
    const frameM = K.col("#b07a4a");
    for (let z = TUN.z0 - 0.6; z > TUN.z1 + 0.5; z -= 1.8) {
      for (const s of [-1, 1]) this.add(K.mesh(B(0.14, h, 0.14), frameM, { x: s * (w / 2 - 0.07), y: h / 2, z, cast: false }));
      this.add(K.mesh(B(w, 0.14, 0.14), frameM, { y: h - 0.07, z, cast: false }));
    }
    this.add(K.mesh(new THREE.CylinderGeometry(0.012, 0.012, L, 4), K.col("#2a2a30"), { x: -0.2, y: h - 0.16, z: zc, rx: Math.PI / 2, cast: false }));
    this.bulbOn = K.glow(3.2, 2.7, 1.6); this.bulbOff = K.col("#5a524a");
    this.bulbs = [];
    for (let z = TUN.z0 - 1.5; z > TUN.z1 + 1; z -= 3.6) {
      this.add(K.mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 4), K.col("#2a2a30"), { x: -0.2, y: h - 0.24, z, cast: false }));
      const b = K.mesh(new THREE.SphereGeometry(0.07, 12, 10), this.bulbOn, { x: -0.2, y: h - 0.34, z, cast: false }); this.add(b); this.bulbs.push(b);
    }
    this.add(K.mesh(new THREE.CylinderGeometry(0.12, 0.12, L, 12), K.col("#c9ccd2"), { x: w / 2 - 0.22, y: h - 0.26, z: zc, rx: Math.PI / 2, cast: false }));
    for (let z = TUN.z0 - 1; z > TUN.z1; z -= 0.9) this.add(K.mesh(new THREE.TorusGeometry(0.125, 0.012, 6, 16), K.col("#9a9ea6"), { x: w / 2 - 0.22, y: h - 0.26, z, cast: false }));
    this.add(K.mesh(B(w + 0.4, h + 0.4, 0.3), dirtD, { x: 0, y: h / 2, z: TUN.z1 - 0.1, cast: false }));
    for (const [z, x] of [[-8, -0.45], [-21, 0.4], [-36, -0.4]]) { this.add(K.mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.36, 14), K.col("#7d848c"), { x, y: 0.18, z, cast: false }), K.mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 14), dirtD, { x, y: 0.34, z, cast: false })); }
    this.fan = new THREE.Group(); this.fan.position.set(-0.3, 0.85, -6.6); this.add(this.fan);
    this.fan.add(K.mesh(new THREE.TorusGeometry(0.3, 0.03, 8, 28), K.col("#c9ccd2"), { cast: false }));
    this.fan.add(K.mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), K.col("#3a3f4a"), { y: -0.45, cast: false }));
    this.fanSpin = new THREE.Group(); this.fan.add(this.fanSpin);
    for (let k = 0; k < 4; k++) { const b = K.mesh(B(0.09, 0.24, 0.02), K.col("#3a8fd8"), { cast: false }); b.position.set(Math.sin((k * Math.PI) / 2) * 0.13, Math.cos((k * Math.PI) / 2) * 0.13, 0); b.rotation.z = -(k * Math.PI) / 2; this.fanSpin.add(b); }
    this.fanSpin.add(K.mesh(new THREE.SphereGeometry(0.05, 10, 8), K.col("#3a3f4a"), { cast: false }));
    // ---- C. the vault (x 24): steel panel walls, the round door (back wall, opens onto a lit corridor), shelves and pallets
    //      of money, strip lights, the alarm bell, and the hole in the floor (debris, a warm glow from the tunnel below)
    const CX = COFRE.x;
    const panels = penTex("bcPanels", 512, 512, (p) => { const g = p.g; g.fillStyle = "#8f99a6"; g.fillRect(0, 0, 512, 512);
      for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { const x = c * 256, y = r * 256; g.fillStyle = (r + c) % 2 ? "#97a1ae" : "#8a94a1"; g.fillRect(x + 6, y + 6, 244, 244);
        g.strokeStyle = "#5f6874"; g.lineWidth = 6; g.strokeRect(x + 6, y + 6, 244, 244); g.fillStyle = "#c9d0d8"; for (const [a, b] of [[20, 20], [236, 20], [20, 236], [236, 236]]) { g.beginPath(); g.arc(x + a, y + b, 6, 0, 7); g.fill(); } } });
    panels.wrapS = panels.wrapT = THREE.RepeatWrapping;
    const steelW = K.lam("bcSteelW", { map: K.tex(panels, 4, 2) });
    this.add(K.mesh(B(9.4, 0.1, 9.4), K.lam("bcVaultFloor", { map: K.tex(K.cobbleHD(), 3, 3), color: "#a9adb4" }), { x: CX, y: -0.05, z: -0.5, cast: false }));
    this.add(K.mesh(B(9.4, 0.12, 9.4), K.col("#7d8590"), { x: CX, y: 3.86, z: -0.5, cast: false }));
    for (const s of [-1, 1]) this.add(K.mesh(B(0.2, 3.9, 9.4), steelW, { x: CX + s * 4.7, y: 1.95, z: -0.5, cast: false }));
    this.add(K.mesh(B(9.4, 3.9, 0.2), steelW, { x: CX, y: 1.95, z: 4.2, cast: false }));
    for (const [x, y, ww, hh] of [[CX - 3.2, 1.95, 3.0, 3.9], [CX + 3.2, 1.95, 3.0, 3.9], [CX, 3.45, 3.4, 0.9]]) this.add(K.mesh(B(ww, hh, 0.3), steelW, { x, y, z: -5.1, cast: false }));
    this.add(K.mesh(new THREE.TorusGeometry(1.62, 0.16, 10, 40), K.col("#5f6874"), { x: CX, y: 1.6, z: -4.92, cast: false }));
    this.add(K.mesh(B(3.4, 0.1, 0.6), K.col("#5f6874"), { x: CX, y: 0.05, z: -5.0, cast: false }));
    this.add(K.mesh(B(4, 0.1, 6), K.col("#d9d2c4"), { x: CX, y: -0.05, z: -8.2, cast: false }), K.mesh(B(4, 0.1, 6), K.col("#f2efe6"), { x: CX, y: 3.4, z: -8.2, cast: false }));
    for (const s of [-1, 1]) this.add(K.mesh(B(0.2, 3.4, 6), K.col("#efe6d2"), { x: CX + s * 2, y: 1.7, z: -8.2, cast: false }));
    this.add(K.mesh(B(4, 3.4, 0.2), K.col("#e6dcc6"), { x: CX, y: 1.7, z: -11.2, cast: false }));
    this.add(K.mesh(B(1.2, 0.08, 0.3), K.glow(3, 3, 2.8), { x: CX, y: 3.33, z: -8.2, cast: false }));
    this.door = new THREE.Group(); this.door.position.set(CX - 1.5, 1.6, -4.72); this.add(this.door);
    const doorM = K.col("#a7b0bb"), boltM = K.col("#e6c35a");
    this.door.add(K.mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.42, 44), doorM, { x: 1.5, rx: Math.PI / 2, cast: false }));
    this.door.add(K.mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.44, 44), K.col("#b9c1ca"), { x: 1.5, z: 0.01, rx: Math.PI / 2, cast: false }));
    this.door.add(K.mesh(new THREE.TorusGeometry(0.48, 0.055, 10, 30), K.col("#5f6874"), { x: 1.5, z: 0.32, cast: false }));
    for (let k = 0; k < 3; k++) this.door.add(K.mesh(B(0.96, 0.08, 0.06), K.col("#5f6874"), { x: 1.5, z: 0.32, rz: (k * Math.PI) / 3, cast: false }));
    this.door.add(K.mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.2, 16), K.col("#5f6874"), { x: 1.5, z: 0.3, rx: Math.PI / 2, cast: false }));
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; this.door.add(K.mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 10), boltM, { x: 1.5 + Math.cos(a) * 1.35, y: Math.sin(a) * 1.35, z: 0.24, rx: Math.PI / 2, cast: false })); }
    for (const y of [-0.8, 0.8]) this.door.add(K.mesh(B(0.3, 0.42, 0.5), K.col("#5f6874"), { x: 0.05, y, cast: false }));
    const money = K.lam("bcMoneyM", { map: moneyTex() }), shelfM = K.col("#6f7884");
    this.shelfMoney = [];
    for (const s of [-1, 1]) {
      const x = CX + s * 4.15;
      for (const y of [0.42, 1.22, 2.02, 2.82]) this.add(K.mesh(B(0.8, 0.06, 7.2), shelfM, { x, y, z: -0.6, cast: false }));
      for (const z of [-4.1, -0.6, 2.9]) this.add(K.mesh(B(0.8, 2.9, 0.08), shelfM, { x, y: 1.45, z, cast: false }));
      for (const y of [0.45, 1.25, 2.05]) for (const z of [-2.35, 1.15]) { const m = K.mesh(B(0.7, 0.5, 3.3), money, { x, y: y + 0.25, z, cast: false }); this.add(m); this.shelfMoney.push(m); }
    }
    this.pallets = new THREE.Group(); this.add(this.pallets);
    for (const [x, z, hh] of [[CX - 2.0, -2.6, 1.1], [CX + 2.0, -2.6, 1.3], [CX - 2.2, -0.4, 0.8]]) {
      this.pallets.add(K.mesh(B(1.3, 0.14, 1.1), K.lam("bcPallet", { map: K.tex(planksHD(), 1, 0.5), color: "#c08a5a" }), { x, y: 0.07, z, cast: false }));
      this.pallets.add(K.mesh(B(1.2, hh, 1.0), money, { x, y: 0.14 + hh / 2, z, cast: false }));
    }
    this.lampOn = K.glow(2.8, 2.9, 3.0); this.lampOff = K.col("#4a525c");
    this.lamps = [CX - 1.8, CX + 1.8].map((x) => { const m = K.mesh(B(0.5, 0.06, 2.2), this.lampOn, { x, y: 3.78, z: -0.5, cast: false }); this.add(m); return m; });
    this.bell = new THREE.Group(); this.bell.position.set(CX + 4.58, 3.1, -3.6); this.add(this.bell);
    this.bell.add(K.mesh(new THREE.SphereGeometry(0.3, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), K.col("#d42a2a"), { rz: Math.PI / 2, cast: false }));
    this.bell.add(K.mesh(B(0.06, 0.34, 0.34), K.col("#3a3f4a"), { x: 0.04, y: -0.5, cast: false }), K.mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 8), K.col("#3a3f4a"), { x: -0.08, rz: Math.PI / 2, cast: false }));
    this.hole = new THREE.Group(); this.hole.position.set(HOLE_V.x, 0, HOLE_V.z); this.add(this.hole);
    this.hole.add(K.mesh(new THREE.CircleGeometry(0.66, 32), K.col("#140b06"), { y: 0.003, rx: -Math.PI / 2, cast: false }));
    this.hole.add(K.mesh(new THREE.CircleGeometry(0.34, 24), K.glow(1.2, 0.72, 0.3), { y: 0.005, rx: -Math.PI / 2, cast: false }));
    const r = rng(77);
    for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2 + r() * 0.3, d = 0.7 + r() * 0.12, s = 0.1 + r() * 0.12;
      this.hole.add(K.mesh(B(s * 1.4, s * 0.7, s), K.col(["#9aa0a8", "#b0b5bc", "#868c94"][k % 3]), { x: Math.cos(a) * d, y: s * 0.3, z: Math.sin(a) * d, ry: r() * 3, rz: (r() - 0.5) * 0.6, cast: false })); }
    for (let k = 0; k < 8; k++) { const a = r() * 6.28, d = 1.0 + r() * 0.7; this.hole.add(K.mesh(B(0.08, 0.05, 0.07), K.col("#8f949c"), { x: Math.cos(a) * d, y: 0.025, z: Math.sin(a) * d, ry: r() * 3, cast: false })); }
  }
  /** bulbs: the first n bulbs (from the entrance) on; default all */
  lightUp(n = Infinity) { this.bulbs.forEach((b, i) => { b.material = i < n ? this.bulbOn : this.bulbOff; }); }
  /** the vault's state: lights, hole, money (true = full, a number 0..1 = that share of the shelves, false = empty), door 0..1 */
  vault(o = {}) {
    const { lights = true, hole = true, full = true, door = 0 } = o;
    this.lamps.forEach((m) => { m.material = lights ? this.lampOn : this.lampOff; });
    this.hole.visible = hole;
    this.shelfMoney.forEach((m, i) => { m.visible = full === true || (typeof full === "number" && i / this.shelfMoney.length < full); });
    this.pallets.visible = full === true;
    this.door.rotation.y = -door * 1.75;
  }
  spin(t) { this.fanSpin.rotation.z = -t * 14; }
  reset() { this.lightUp(); this.vault(); this.spin(0); }
}

// ---------------------------------------------------------------- 3. the desk (seen from above)
export class Mesa extends SetBase {
  constructor() {
    super("room");
    this.add(K.mesh(new THREE.PlaneGeometry(60, 60), K.col("#6a5a4e"), { y: -0.8, rx: -Math.PI / 2, cast: false }));
    const top = K.lam("mesaTop", { map: K.tex(planksHD(), 2.2, 1.4), color: "#c08a5a" });
    this.add(K.mesh(B(6.5, 0.12, 4.2), top, { y: -0.06 }));
    this.add(K.mesh(B(2.2, 0.01, 1.5), K.col("#2f5f4a"), { x: -1.6, y: 0.005, z: 0.2, cast: false }));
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

export const SETS = { rua: Rua, sub: Sub, mesa: Mesa };
export { smooth, V };
