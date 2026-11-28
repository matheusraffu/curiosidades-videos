// Characters and effect cards as lit flat sprites (from the skill's cast.ts: canvas pool, yaw billboards, cardShade,
// contact blobs, blinks), driven by a simple per-frame list from story.js.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxContact, chimpFront } from "./src/toonx.js";
import { NOINK } from "./src/ink.js";
import { cardShade, blobMaterial, CARD_K } from "./src/cardshade.js";
import { twoTone } from "./src/shade.js";

const FPS = 30;
// ---------------- canvas pool ----------------
const makeEntry = (w, h) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  live = new Map(); free = []; reqs = [];
  req(key, w, h, k, draw) { const r = { key: `${w}x${h}|${key}`, w, h, k, draw }; this.reqs.push(r); return r; }
  flush() {
    const want = new Map();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d");
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);

class Actor {
  constructor(parent) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(BODY, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
class Fx {
  constructor(parent) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.lit = twoTone(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind(kind) {
    const t = this.r?.tex;
    if (!t) return;
    if (kind === "blob") {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    } else if (kind === "soft") { this.soft.map = t; this.mesh.material = this.soft; this.mesh.renderOrder = 3; }
    else if (kind === "lit") { this.lit.map = t; this.dmat.map = t; this.mesh.material = this.lit; this.mesh.customDepthMaterial = this.dmat; this.mesh.renderOrder = 2; }
    else { this.mat.map = t; this.mesh.material = this.mat; this.mesh.renderOrder = 2; }
    this.mesh.castShadow = kind === "lit"; this.mesh.receiveShadow = kind === "lit";
  }
}

// ---------------- life ----------------
const hh = (i, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v, n = 120) => Math.round(v * n) / n;
const LID = [0.5, 1, 1, 0.5];
/** eyelid 0..1: blinks every 0.5-2.3 s, 4 frames each, plus one across every expression swap (hides the swap) */
export const lidAt = (t, i, swaps = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - 2 / FPS) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
/** drawing resolution by distance (for the 1080 x 1920 output) */
const tier = (d) => (d < 3 ? [1200, 2000, 2.0] : d < 6.5 ? [840, 1400, 1.4] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4]);

const toSrgb = (v) => { const c = Math.min(1, Math.max(0, v)); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c, k) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");

// ---------------- the cast manager ----------------
export class Cast {
  constructor(root) { this.root = root; this.pool = new Pool(); this.actors = []; this.fxs = []; this.items = []; this.fxItems = []; }
  begin() { this.items = []; this.fxItems = []; }
  /** a = { o: outfit, seed, x, y, z, view: "front"|"side", mirror, mode, expr, phase, look, lid, prop, wave, tilt, headTilt,
   *        stride, pose, hand, facing, scale, blob (default true) } */
  add(a) { this.items.push(a); }
  /** f = { key, cw, ch, draw, x, y, z, w, h, flat, rot, kind: "cut"|"soft"|"blob", face: "cam"|"yaw"|number } */
  fx(f) { this.fxItems.push(f); }
  end(cam, sunDir, contactCol = [0.2, 0.21, 0.33]) {
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    const camUp = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    const places = [];
    for (const a of this.items) {
      const scale = a.scale ?? 1;
      const d = cam.position.distanceTo(new THREE.Vector3(a.x, a.y + 1.2 * scale, a.z)) / scale;
      const [w, h, k] = tier(d);
      // canvas angle the light comes from on this upright card (45-degree steps), mirrored with the card
      const sx = sunDir.dot(right) * (a.mirror ? -1 : 1), sy = -sunDir.dot(camUp);
      const light = Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
      const side = a.view === "side";
      const opts = side
        ? { phase: a.phase ?? 0, expr: a.expr ?? "neutral", mode: a.mode ?? "stand", blink: a.lid ?? 0, stride: a.stride ?? 1, pose: a.pose ?? 0, hand: a.hand, light, seed: a.seed }
        : { phase: a.phase ?? 0, expr: a.expr ?? "neutral", mode: a.mode ?? "stand", look: a.look ?? 0, blink: a.lid ?? 0, prop: a.prop ?? null, wave: a.wave,
          tilt: a.tilt ?? 0, headTilt: a.headTilt ?? 0, light, facing: a.facing ?? 0, seed: a.seed, arms: a.arms, armK: a.armK, pointAng: a.pointAng };
      const chimp = a.o.kind === "chimp";
      if (chimp) Object.assign(opts, { arm: a.arm ?? "hang", k: a.k ?? 0, sash: !!a.sash, medal: a.medal ?? null, medalText: a.medalText, prop: a.prop ?? null });
      const key = (chimp ? "C|" : side ? "S|" : "F|") + JSON.stringify(a.o) + fkey(opts);
      const r = this.pool.req(key, w, h, k, (p) => (chimp ? chimpFront(p, a.o, opts) : side ? bodySide(p, a.o, opts) : bodyFront(p, a.o, opts)));
      places.push({ a, r, scale });
      if (a.blob !== false) {
        const cc = hexOf(contactCol, 1);
        this.fx({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: a.x, y: a.y + 0.02, z: a.z, w: 0.62 * scale, h: 0.46 * scale, flat: true, rot: 0, kind: "blob" });
      }
    }
    const fxr = this.fxItems.map((f) => ({ f, r: this.pool.req(f.key, f.cw, f.ch, 1, f.draw) }));
    this.pool.flush();
    while (this.actors.length < places.length) this.actors.push(new Actor(this.root));
    while (this.fxs.length < fxr.length) this.fxs.push(new Fx(this.root));
    this.actors.forEach((ac, i) => {
      const P = places[i];
      ac.mesh.visible = !!P;
      if (!P) return;
      ac.r = P.r; ac.bind();
      const m = ac.mesh, a = P.a;
      // life (no canvas redraw): weight-shift sway around the feet, breathing, and a squash-and-stretch on every
      // reaction (a.swaps = the times the expression/pose changes). a.still: true turns it off.
      const t = this.time ?? 0, ph = (a.seed ?? 1) * 1.731;
      let roll = a.roll ?? 0, sx = 1, sy = 1;
      if (!a.still) {
        if (a.view !== "side") roll += ((a.mode ?? "stand") === "sit" ? 0.008 : 0.018) * Math.sin(t * 1.55 + ph);
        sy *= 1 + 0.01 * Math.sin(t * 2.3 + ph * 1.3); sx /= Math.sqrt(sy);
        const sw = (a.swaps ?? []).filter((x) => x <= t).pop();
        if (sw !== undefined && t - sw < 0.34) { const k = (t - sw) / 0.34, amp = 0.075 * (1 - k) * Math.sin(k * Math.PI * 2.2); sy *= 1 + amp; sx *= 1 - 0.6 * amp; }
      }
      m.position.set(a.x, a.y, a.z);
      m.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z), roll);
      m.scale.set((a.mirror ? -P.scale : P.scale) * sx, P.scale * sy, P.scale);
    });
    this.fxs.forEach((fx, i) => {
      const P = fxr[i];
      fx.mesh.visible = !!P;
      if (!P) return;
      fx.r = P.r; fx.bind(P.f.kind ?? "cut");
      const f = P.f, m = fx.mesh;
      m.position.set(f.x, f.y, f.z);
      if (f.flat) { m.rotation.order = "XYZ"; m.rotation.set(-Math.PI / 2, 0, f.rot ?? 0); }
      else if (f.face === "yaw") { m.rotation.order = "YXZ"; m.rotation.set(0, Math.atan2(cam.position.x - f.x, cam.position.z - f.z), f.rot ?? 0); }
      else if (typeof f.face === "number") { m.rotation.order = "YXZ"; m.rotation.set(f.tilt ?? 0, f.face, f.rot ?? 0); }
      else { m.quaternion.copy(cam.quaternion); if (f.rot) m.rotateZ(f.rot); }
      if ((f.kind ?? "cut") === "soft") fx.soft.opacity = f.opacity ?? 1;
      m.scale.set(f.w, f.h, 1);
    });
  }
}
