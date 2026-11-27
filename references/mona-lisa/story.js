// Shot plan for "O roubo da Mona Lisa", timed to timing.js (narration 64.6 s, 14 lines).
// Lines: 0 hook (close-up with the panel + psiu, whip back + ROUBADA on the empty wall, the sleeping guard), 1 Paris 1911 /
// Peruggia, 2 the glass case he built, 3 Monday, closed / the white smocks, 4 off the wall / the frame on the stairs,
// 5 the locked door / the plumber, 6 nobody notices / the copyist / "cadê?", 7 closed a week / the queue / the empty wall,
// 8 the world's papers / Picasso a suspect, 9 the police question him twice, 10 two years in the trunk, 11 Florence / the sale /
// arrested, 12 for Italy / 7 months / hero, 13 the irony: the crowds with phones today.
// Every reaction lands 2 frames before its word; cameras glide on smootherstep keys and keep creeping in.
import * as THREE from "three";
import { DURATION, PHRASES } from "./timing.js";
import { fxMona, fxMonaF, fxFrameEmpty, fxGlass, fxCal, fxNewsM, fxItMap, fxFlagIT, fxLock, fxMonths, fxYear, fxPhoneCam, fxPhoneScreen,
  fxFlash, fxMonaCopy, fxName, fxShh, fxBigStamp, fxTitle, fxSpark, fxQ, fxZzz, fxNum, fxRibbon, fxConfetti, fxSheet } from "./src/toonx.js";
import { lidAt } from "./cast.js";
import { MONA, TRUNK, GEASEL, EASEL } from "./world.js";

export const FPS = 30;
export const TOTAL = Math.round(DURATION * FPS);
const LEAD = 2 / FPS;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => { const u = clamp01(x); return u * u * u * (u * (u * 6 - 15) + 10); };
const easeOut = (x) => 1 - (1 - clamp01(x)) ** 3;
const easeIn = (x) => clamp01(x) ** 2;
const lerp = (a, b, k) => a + (b - a) * k;
const lerp3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const V = (a) => new THREE.Vector3(...a);
const rnd = (i, s = 1) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------------- narration lookup ----------------
const LINES = [];
for (const p of PHRASES) { const L = (LINES[p.line] ??= { a: p.a, b: p.b, words: [] }); L.b = p.b; L.words.push(...p.words); }
const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const W = (line, word, n = 0) => {
  const L = LINES[line], hits = L.words.filter((w) => norm(w.w) === norm(word));
  if (!hits.length) throw new Error(`word ${word} not in line ${line}`);
  return (hits[n] ?? hits[0]).a;
};
const phraseA = (line, i = 0) => PHRASES.filter((p) => p.line === line)[i].a;
const C = (line, i = 0) => phraseA(line, i) - 0.12;
const R = (line, word, n = 0) => W(line, word, n) - LEAD; // reaction time for a word

// ---------------- cameras ----------------
const keyCam = (keys, u) => {
  let k = keys.length - 1;
  for (let i = 0; i < keys.length - 1; i++) if (u < keys[i + 1].t) { k = i; break; }
  const A = keys[Math.min(k, keys.length - 1)], B = keys[Math.min(k + 1, keys.length - 1)];
  const span = Math.max(1e-3, B.t - A.t), s = A === B ? 0 : smooth((u - A.t) / span);
  return { pos: lerp3(A.pos, B.pos, s), look: lerp3(A.look, B.look, s), fov: lerp(A.fov, B.fov, s), roll: lerp(A.roll ?? 0, B.roll ?? 0, s) };
};
const shake = (u, t0, amp = 0.05, dur = 0.35) => { const k = (u - t0) / dur; return k < 0 || k > 1 ? 0 : amp * (1 - k) * Math.sin(k * 40); };
const inFront = (s, u, d, dx = 0, dy = 0) => {
  const c = s.cam(u), p = V(c.pos), f = V(c.look).sub(p).normalize(), r = new THREE.Vector3().crossVectors(f, V([0, 1, 0])).normalize(), up = new THREE.Vector3().crossVectors(r, f);
  return p.add(f.multiplyScalar(d)).add(r.multiplyScalar(dx)).add(up.multiplyScalar(dy));
};
/** a point moved from P toward the camera of shot s by d metres (props held in front of a body card) */
const near = (s, u, P, d) => { const c = s.cam(u), p = V(P), cp = V(c.pos).sub(p).normalize(); return p.add(cp.multiplyScalar(d)); };

// ---------------- cast ----------------
const PER = { o: { jacket: "#f3f0e8", pants: "#4a4a52", boots: "#2a2420", hat: "hair", hair: "#1e1410", skin: "#e2ad86", moustache: "#1e1410", buttons: "#c9c4bc" }, seed: 91 };
const PER_ST = { o: { jacket: "#3a3f52", pants: "#3a3640", boots: "#1e1e22", hat: "cap", cap: "#4a4450", hair: "#1e1410", skin: "#e2ad86", moustache: "#1e1410", tie: "#a8242c", buttons: "#d9d4cc" }, seed: 91 };
const PER_P = { o: { jacket: "#9a9ea8", pants: "#9a9ea8", boots: "#3a3a40", hat: "hair", hair: "#1e1410", skin: "#e2ad86", moustache: "#1e1410", buttons: "#d9d4cc" }, seed: 91 };
const WK1 = { o: { jacket: "#f3f0e8", pants: "#3f4a5a", boots: "#2a2420", hat: "cap", cap: "#5a5a62", hair: "#6a4a30", skin: "#f0c9a4", buttons: "#c9c4bc" }, seed: 93 };
const WK2 = { o: { jacket: "#f3f0e8", pants: "#5a4a3a", boots: "#2a2420", hat: "cap", cap: "#3a4a3a", hair: "#2b1d16", skin: "#c99067", moustache: "#2b1d16", buttons: "#c9c4bc", build: "stout" }, seed: 97 };
const GUARD = { o: { jacket: "#1f2c52", pants: "#1f2c52", boots: "#16171b", hat: "kepi", hair: "#8a8a90", skin: "#f0c9a4", buttons: "#e6c35a", moustache: "#8a8a90", build: "stout" }, seed: 45 };
const GEND = { o: { jacket: "#1f2c52", pants: "#1f2c52", boots: "#16171b", hat: "kepi", hair: "#2b1d16", skin: "#e2ad86", buttons: "#e6c35a", moustache: "#3a2a1e" }, seed: 47 };
const GEND2 = { o: { ...GEND.o, skin: "#c99067", moustache: undefined, build: "stout" }, seed: 49 };
const CARAB = { o: { jacket: "#1e1e2a", pants: "#1e1e2a", boots: "#16171b", hat: "kepi", hatCol: "#1e1e2a", hair: "#2b1d16", skin: "#d9a07c", buttons: "#e6c35a", moustache: "#2b1d16" }, seed: 131 };
const CARAB2 = { o: { ...CARAB.o, skin: "#e9c09c", moustache: undefined }, seed: 133 };
const PLUMB = { o: { jacket: "#3a6fa8", pants: "#3a6fa8", boots: "#2a2420", hat: "cap", cap: "#2a3f6a", hair: "#6a4a30", skin: "#d9a07c", moustache: "#6a4a30", buttons: "#d9d4cc", build: "stout" }, seed: 77 };
const PAINTER = { o: { jacket: "#6a3a5a", pants: "#3a3440", boots: "#1e1e22", hat: "hair", hair: "#d9d4cc", skin: "#f0c9a4", moustache: "#d9d4cc", tie: "#e6c35a", buttons: "#d9d4cc" }, seed: 63 };
const PICASSO = { o: { jacket: "#2a2a30", pants: "#3a3a40", boots: "#1e1e22", hat: "hair", hair: "#141010", skin: "#d9a07c", buttons: "#d9d4cc", tie: "#f4efe2" }, seed: 101 };
const INSP = { o: { jacket: "#4a4640", pants: "#3a3630", boots: "#1e1e22", hat: "bowler", hatCol: "#2b2731", hair: "#3a2a20", skin: "#f0c9a4", moustache: "#3a2a20", tie: "#8a2a2a", build: "stout", buttons: "#d9d4cc" }, seed: 111 };
const dealer = (jacket, hat, hair, skin, seed, extra = {}) => ({ o: { jacket, pants: "#2e2c34", boots: "#1e1e22", hat, hair, skin, buttons: "#d9d4cc", ...extra }, seed });
const DEAL = dealer("#5a5e6a", "tophat", "#d9d4cc", "#e9c09c", 51, { moustache: "#d9d4cc", tie: "#3a3d6a" });
const DIR = dealer("#6a4a5a", "bowler", "#5a4030", "#f0c9a4", 59, { hatCol: "#3a2a24", moustache: "#5a4030", tie: "#c9a24a" });
const lady = (dress, hair, skin, seed) => ({ o: { jacket: dress, dress, pants: "#2e2c34", boots: "#3a2a24", hat: "bonnet", hair, skin, buttons: "#f4efe2" }, seed });
const VIS = [
  dealer("#2f4a6a", "bowler", "#2b1d16", "#e2ad86", 71, { hatCol: "#1f2a3a", tie: "#e6c35a" }), lady("#8a3a5a", "#5a3a2a", "#f0c9a4", 73),
  dealer("#7a3a3a", "hair", "#3a2a1e", "#b07a52", 75, { tie: "#f4efe2", build: "stout", moustache: "#3a2a1e" }), dealer("#4a6a5a", "tophat", "#c9c4bc", "#f0c9a4", 79, { tie: "#a8242c" }),
  lady("#3a5a8a", "#c98a4a", "#e9c09c", 81), dealer("#5a4a2a", "hair", "#1e1410", "#8d5a3b", 83, { tie: "#3a8fd8" }),
  dealer("#3f5a46", "bowler", "#2b1d16", "#c99067", 85, { tie: "#a8242c", hatCol: "#2a2a30" }), lady("#6a7a3a", "#2b1d16", "#d9a07c", 87),
  dealer("#4a4a50", "hair", "#9a9aa0", "#d9a07c", 89, { tie: "#2f55a0", moustache: "#9a9aa0" }), lady("#a86a3a", "#8a8a90", "#f0c9a4", 95),
];
const modern = (jacket, pants, hat, hair, skin, seed, extra = {}) => ({ o: { jacket, pants, boots: "#2a2a30", hat, cap: extra.cap ?? "#d93b3b", hair, skin, buttons: jacket, ...extra }, seed });
const MOD = [
  modern("#3a8fd8", "#2a3a5a", "hair", "#2b1d16", "#e2ad86", 201), modern("#e2455a", "#3a3a40", "cap", "#5a3a2a", "#f0c9a4", 203, { cap: "#1f2c52" }),
  modern("#f4cf3a", "#3a4a5a", "hair", "#1e1410", "#8d5a3b", 205), modern("#2fa35a", "#2a2a30", "hair", "#c98a4a", "#f0c9a4", 207),
  modern("#f08a3c", "#3f4a5a", "cap", "#2b1d16", "#c99067", 209, { cap: "#f4f1ea" }), modern("#8a5ad8", "#2a2a30", "hair", "#d9d4cc", "#e9c09c", 211),
  modern("#d93b3b", "#3a3a40", "hair", "#2b1d16", "#b07a52", 213), modern("#3aa3a3", "#2a3a5a", "cap", "#1e1410", "#e2ad86", 215, { cap: "#f4cf3a" }),
  modern("#f4f1ea", "#3a4a5a", "hair", "#6a4a30", "#f0c9a4", 217), modern("#2f55a0", "#2a2a30", "hair", "#1e1410", "#d9a07c", 219),
  modern("#e2b04a", "#3a3a40", "cap", "#3a2a1e", "#8d5a3b", 221, { cap: "#2fa35a" }), modern("#c94a8a", "#2a2a30", "hair", "#1e1410", "#f0c9a4", 223),
];
export const CAST = { PER, PER_ST };
const CLOSED = ["laugh", "grin", "relief", "smile_closed", "relief_open", "cheer", "wink", "yawn"];
const person = (S, c, P, o) => {
  const lid = o.lid ?? (CLOSED.includes(o.expr) ? 0 : lidAt(c.t, P.seed, o.swaps ?? []));
  const mirror = o.view === "side" ? (o.dir[0] * c.right.x + o.dir[1] * c.right.z) < 0 : false;
  S.cast.add({ o: P.o, seed: P.seed, lid, mirror, view: "front", ...o });
};
const pop = (S, s, c, key, cw, ch, draw, t0, d, w, h, dx = 0, dy = 0, o = {}) => {
  const k = (c.t - t0) / (o.dur ?? 0.16);
  if (k < 0 || (o.until !== undefined && c.t > o.until)) return;
  const sc = o.slam ? 1 + 0.9 * (1 - easeOut(k)) : 0.4 + 0.6 * easeOut(k) + 0.12 * Math.sin(clamp01(k) * Math.PI);
  const P = inFront(s, c.u, d, dx, dy);
  S.cast.fx({ key, cw, ch, draw, x: P.x, y: P.y, z: P.z, w: w * sc, h: h * sc, rot: o.rot ?? 0, kind: o.kind });
};
const popAt = (S, c, key, cw, ch, draw, t0, P, w, h, o = {}) => {
  const k = (c.t - t0) / (o.dur ?? 0.16);
  if (k < 0 || (o.until !== undefined && c.t > o.until)) return;
  const sc = o.slam ? 1 + 0.9 * (1 - easeOut(k)) : 0.4 + 0.6 * easeOut(k) + 0.12 * Math.sin(clamp01(k) * Math.PI);
  S.cast.fx({ key, cw, ch, draw, x: P[0], y: P[1], z: P[2], w: w * sc, h: h * sc, rot: o.rot ?? 0, kind: o.kind, face: o.face });
};
const flat = (S, key, cw, ch, draw, x, y, z, w, h, rot = 0) => S.cast.fx({ key, cw, ch, draw, x, y, z, w, h, flat: true, rot, kind: "lit" });
const spark = (S, c, t0, P, size = 0.3) => { const k = (c.t - t0) / 0.55; if (k > 0 && k < 1) S.cast.fx({ key: "spark" + Math.round(k * 14), cw: 200, ch: 200, draw: (p) => fxSpark(p, Math.sin(k * Math.PI)), x: P[0], y: P[1], z: P[2], w: size, h: size }); };
// the gallery's dressing per shot: the Mona Lisa on her wall (or not), the modern rope, the trunk lid, the stair door
const gallery = (S, o = {}) => {
  S.rope.visible = !!o.modern; S.lid.rotation.x = o.lid ?? 0; S.door.leaf.rotation.y = o.door ?? 0;
  if (o.mona !== false) S.cast.fx({ key: "monaWall" + (o.wink ? "W" : ""), cw: 620, ch: 860, draw: (p) => fxMonaF(p, o.wink ? 1 : 0), x: MONA.x, y: MONA.y, z: MONA.z + 0.04, w: 0.72, h: 1.0, face: 0, kind: "lit" });
  if (o.glass) S.cast.fx({ key: "glassWall", cw: 620, ch: 860, draw: (p) => fxGlass(p), x: MONA.x, y: MONA.y, z: MONA.z + 0.1, w: 0.8, h: 1.1, face: 0, kind: "soft" });
};
/** the bare panel held in front of a body (P = feet), camera side */
const panel = (S, s, c, P, dx = 0, dy = 1.05, w = 0.5, rot = 0, d = 0.2) => {
  const Q = near(s, c.u, [P[0] + dx, dy, P[2]], d);
  S.cast.fx({ key: "panel", cw: 540, ch: 780, draw: (p) => fxMona(p, 0), x: Q.x, y: Q.y, z: Q.z, w, h: w * 1.444, rot, kind: "lit" });
};
/** the panel carried at the side (side-view walkers / standing at a door) */
const panelSide = (S, P, dirX, y = 1.0, w = 0.42) => S.cast.fx({ key: "panel", cw: 540, ch: 780, draw: (p) => fxMona(p, 0), x: P[0] + dirX * 0.3, y, z: P[2] + 0.12, w, h: w * 1.444, face: "yaw", kind: "lit" });

export const SHOTS = [];
const shot = (o) => { o.id = SHOTS.length + 1; SHOTS.push(o); return o; };

// ================================================================ 0. HOOK
const tEsse = W(0, "esse"), tRoubou = R(0, "roubou"), tMona0 = R(0, "mona"), tNing = R(0, "ninguém");
const P0 = [0.55, 0, -3.3];
shot({
  name: "hookA", set: "louvre", light: "roomW", a: 0, b: tEsse - 0.14, sun: { az: 150, el: 30 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.62, 1.5, -1.12], look: [0.55, 1.42, -3.3], fov: 40, roll: -0.04 },
    { t: 1.2, pos: [0.6, 1.5, -1.32], look: [0.55, 1.43, -3.3], fov: 39, roll: -0.02 },
  ], u),
  dof: () => ({ cInf: 2.8, focus: [0.55, 1.35, -3.3] }),
  act(S, c) {
    gallery(S, { mona: false });
    person(S, c, PER, { x: P0[0], y: 0, z: P0[2], expr: "sly", arms: "whisperL", headTilt: -4, lid: 0 });
    panel(S, this, c, P0, 0.04, 0.8, 0.44, -0.05);
    pop(S, this, c, "psiuA", 500, 300, (p) => fxShh(p), 0.12, 1.2, 0.3, 0.18, 0.08, 0.36, { dur: 0.14 });
  },
});
// B: whip back: the empty wall with its four pegs behind him; ROUBADA slams onto it on "roubou"
const T_B = C(0, 2);
shot({
  name: "hookB", set: "louvre", light: "roomW", a: tEsse - 0.14, b: T_B, sun: { az: 150, el: 30 },
  cam(u) {
    const c = keyCam([
      { t: 0, pos: [0.6, 1.42, -1.7], look: [0.55, 1.37, -3.3], fov: 40 },
      { t: 0.42, pos: [0.95, 1.62, 0.35], look: [0.3, 1.66, -5.2], fov: 48 },
      { t: 2.6, pos: [0.85, 1.62, -0.1], look: [0.3, 1.68, -5.2], fov: 46 },
    ], u);
    const sk = shake(u + this.a, tRoubou + 0.12, 0.06, 0.3); c.pos[1] += sk; c.look[1] += sk * 2;
    return c;
  },
  dof: () => ({ cInf: 0.9, focus: [0.4, 1.6, -3.8] }),
  act(S, c) {
    const t = c.t;
    gallery(S, { mona: false });
    person(S, c, PER, { x: P0[0], y: 0, z: P0[2], expr: t < tRoubou ? "sly" : "grin", arms: t < tRoubou - 0.3 ? "whisperL" : "hips", swaps: [tRoubou] });
    panel(S, this, c, P0, 0.04, 0.8, 0.44, -0.05);
    popAt(S, c, "roubada", 760, 380, (p) => fxBigStamp(p, "ROUBADA!", "#f4cf3a"), tRoubou, [MONA.x - 0.05, MONA.y + 0.1, MONA.z + 0.5], 2.0, 1.0, { slam: true, dur: 0.18, rot: -0.12 });
    spark(S, c, tMona0 + 0.1, [MONA.x - 0.4, MONA.y + 0.5, MONA.z + 0.4], 0.4);
  },
});
// C: "E NINGUÉM percebeu." — the guard asleep on his chair while the thief tiptoes past behind him
const GSEAT = [-5.6, 0.0, -4.2];
shot({
  name: "hookC", set: "louvre", light: "roomW", a: T_B, b: C(1, 0), sun: { az: 120, el: 30 },
  cam: (u) => keyCam([
    { t: 0, pos: [-3.95, 1.3, -0.95], look: [-5.35, 1.25, -4.6], fov: 50 },
    { t: 2, pos: [-4.1, 1.3, -1.3], look: [-5.35, 1.25, -4.6], fov: 48 },
  ], u),
  dof: () => ({ cInf: 1.6, focus: [-5.5, 1.1, -4.4] }),
  act(S, c) {
    const t = c.t, x = lerp(-7.9, -3.4, clamp01((t - T_B) / (C(1, 0) - T_B)));
    gallery(S, { mona: false });
    person(S, c, GUARD, { x: GSEAT[0], y: GSEAT[1], z: GSEAT[2], mode: "sit", expr: "neutral", lid: 1, headTilt: 8 + 3 * Math.sin(t * 2) });
    const kz = (t * 0.7) % 1;
    S.cast.fx({ key: "zzz" + Math.round(kz * 24), cw: 400, ch: 360, draw: (p) => fxZzz(p, kz), x: GSEAT[0] + 0.35, y: 2.05, z: GSEAT[2] + 0.3, w: 0.5, h: 0.45 });
    const P = [x, 0, -5.35];
    person(S, c, PER, { x: P[0], y: 0, z: P[2], view: "side", dir: [1, 0], mode: "march", phase: t * 1.5, expr: t < tNing ? "sly" : "grin", swaps: [tNing] });
    panelSide(S, P, 1, 1.05, 0.38);
  },
});

// ================================================================ 1. Paris, 1911 / Vincenzo Peruggia, ex-Louvre worker
const tParis = R(1, "paris"), t1911 = R(1, "1911"), tVinc = R(1, "vincenzo"), tLouvre = R(1, "louvre");
shot({
  name: "paris", set: "paris", light: "paris", a: C(1, 0), b: C(1, 2), sun: { az: 120, el: 34 },
  cam: (u) => keyCam([
    { t: 0, pos: [22, 64, 318], look: [0, 46, -170], fov: 46 },
    { t: 2.6, pos: [7, 30, 258], look: [0, 40, -170], fov: 44 },
  ], u),
  dof: () => ({ cInf: 0.4, focus: [0, 40, -170] }),
  act(S, c) {
    const t = c.t;
    pop(S, this, c, "title" + (t > t1911 ? 2 : 1), 900, 300, (p) => fxTitle(p, "PARIS", t > t1911 ? "1911" : ""), tParis, 6, 2.5, 0.84, 0, 1.35, { dur: 0.18 });
  },
});
const PP = [0.95, 0, -4.55];
shot({
  name: "peruggia", set: "louvre", light: "roomW", a: C(1, 2), b: C(2, 0), sun: { az: 140, el: 30 },
  cam: (u) => keyCam([
    { t: 0, pos: [1.15, 1.5, -1.25], look: [0.55, 1.62, -4.7], fov: 44 },
    { t: 3.6, pos: [1.0, 1.52, -1.8], look: [0.55, 1.64, -4.7], fov: 42 },
  ], u),
  dof: () => ({ cInf: 1.4, focus: [0.9, 1.5, -4.5] }),
  act(S, c) {
    const t = c.t, pt = t > tLouvre - 0.1;
    gallery(S, {});
    person(S, c, PER, { x: PP[0], y: 0, z: PP[2], expr: pt ? "proud" : "smile", arms: pt ? "pointL" : "hips", pointAng: 0.75, swaps: [tLouvre - 0.1] });
    pop(S, this, c, "namePer", 900, 240, (p) => fxName(p, "VINCENZO PERUGGIA", "ex-funcionário do Louvre"), tVinc, 1.0, 0.39, 0.104, -0.02, 0.2, { dur: 0.15 });
    spark(S, c, tLouvre + 0.05, [MONA.x + 0.3, MONA.y + 0.45, MONA.z + 0.2], 0.32);
  },
});

// ================================================================ 2. he helped build the glass case himself
const tVidro = R(2, "vidro"), tProt = R(2, "protegia");
const PV = [0.66, 0, -4.95];
shot({
  name: "vidro", set: "louvre", light: "roomW", a: C(2, 0), b: C(3, 0), sun: { az: 140, el: 30 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.85, 1.68, -2.25], look: [0.36, 1.68, -5.9], fov: 44 },
    { t: 3.5, pos: [0.78, 1.7, -2.55], look: [0.34, 1.7, -5.9], fov: 43 },
  ], u),
  dof: () => ({ cInf: 1.6, focus: [0.3, 1.8, -5.6] }),
  act(S, c) {
    const t = c.t, k = easeOut((t - (tVidro - 0.2)) / 0.45);
    gallery(S, {});
    person(S, c, PER, { x: PV[0], y: 0, z: PV[2], expr: t < tVidro ? "smile" : "proud", arms: t < tVidro + 0.3 ? "raiseL" : "hips", swaps: [tVidro + 0.3] });
    const P = lerp3([PV[0] - 0.25, 1.55, PV[2] + 0.35], [MONA.x, MONA.y, MONA.z + 0.1], k);
    S.cast.fx({ key: "glassMove", cw: 620, ch: 860, draw: (p) => fxGlass(p), x: P[0], y: P[1], z: P[2], w: 0.8, h: 1.1, face: 0, kind: "soft" });
    spark(S, c, tVidro + 0.3, [MONA.x - 0.25, MONA.y + 0.42, MONA.z + 0.2], 0.3); spark(S, c, tProt, [MONA.x + 0.3, MONA.y - 0.3, MONA.z + 0.2], 0.24);
  },
});

// ================================================================ 3. Monday, museum closed / the white smocks
const tSeg = R(3, "segunda-feira"), tFech = R(3, "fechado"), tAvental = R(3, "avental"), tIgual = R(3, "igual");
shot({
  name: "fechado", set: "louvre", light: "cell", a: C(3, 0), b: C(3, 2), sun: { az: 120, el: 40 },
  cam: (u) => keyCam([
    { t: 0, pos: [-2.6, 2.3, 3.4], look: [0, 1.7, -5.2], fov: 52 },
    { t: 2.6, pos: [-2.1, 2.15, 2.6], look: [0, 1.7, -5.2], fov: 50 },
  ], u),
  dof: () => ({ cInf: 0.7, focus: [0, 1.6, -4.5] }),
  act(S, c) {
    gallery(S, {});
    pop(S, this, c, "calSeg", 400, 460, (p) => fxCal(p, "AGOSTO 1911", "21", "SEGUNDA"), tSeg, 2.0, 0.55, 0.63, -0.12, 0.38, { dur: 0.16 });
    pop(S, this, c, "fechado", 760, 380, (p) => fxBigStamp(p, "FECHADO"), tFech, 2.2, 1.2, 0.6, 0.05, -0.32, { slam: true, dur: 0.16, rot: -0.1 });
  },
});
const T_STOP = tIgual - 0.25, WALK0 = C(3, 2);
shot({
  name: "avental", set: "louvre", light: "roomW", a: C(3, 2), b: C(4, 0), sun: { az: 130, el: 30 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.1, 1.42, 0.9], look: [0, 1.2, -3.4], fov: 46 },
    { t: 3, pos: [0.05, 1.42, 0.5], look: [0, 1.22, -3.4], fov: 45 },
  ], u),
  dof: () => ({ cInf: 1.2, focus: [0, 1.2, -3.4] }),
  act(S, c) {
    const t = c.t, k = clamp01((t - WALK0) / (T_STOP - WALK0)), stop = t >= T_STOP;
    gallery(S, {});
    [WK1, PER, WK2].forEach((P, i) => {
      const x = lerp(-4.0 - i * 0.66, 0.66 - i * 0.66, k), z = -3.4 + (i === 1 ? 0.12 : 0);
      if (!stop) person(S, c, P, { x, y: 0, z, view: "side", dir: [1, 0], mode: "march", phase: t * 1.7 + i * 0.3, expr: "neutral" });
      else person(S, c, P, { x, y: 0, z, expr: i === 1 ? (t > T_STOP + 0.35 ? "wink" : "smile") : "neutral", arms: "hips" });
    });
    spark(S, c, T_STOP + 0.35, [-0.2, 2.05, -3.2], 0.3);
  },
});

// ================================================================ 4. off the wall / the frame left on the stairs
const tTira = R(4, "tira"), tParede = R(4, "parede"), tLarga = R(4, "larga"), tMoldura = R(4, "moldura");
const PT = [0.6, 0, -4.85];
shot({
  name: "tira", set: "louvre", light: "roomW", a: C(4, 0), b: C(4, 1), sun: { az: 140, el: 30 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.85, 1.72, -2.55], look: [0.2, 1.72, -5.9], fov: 44 },
    { t: 1.6, pos: [0.78, 1.72, -2.85], look: [0.2, 1.72, -5.9], fov: 43 },
  ], u),
  dof: () => ({ cInf: 1.6, focus: [0.3, 1.7, -5.5] }),
  act(S, c) {
    const t = c.t, k = easeOut((t - tTira) / 0.55);
    gallery(S, { mona: false });
    person(S, c, PER, { x: PT[0], y: 0, z: PT[2], expr: t < tTira ? "sly" : "grin", arms: "raiseL", swaps: [tTira] });
    const P = lerp3([MONA.x, MONA.y, MONA.z + 0.04], [PT[0] - 0.42, 1.25, PT[2] + 0.32], k);
    S.cast.fx({ key: "monaOff", cw: 620, ch: 860, draw: (p) => fxMonaF(p, 0), x: P[0], y: P[1], z: P[2], w: 0.72, h: 1.0, face: 0, rot: 0.12 * Math.sin(k * Math.PI), kind: "lit" });
    spark(S, c, tParede, [MONA.x - 0.33, MONA.y + 0.47, MONA.z + 0.15], 0.22); spark(S, c, tParede + 0.12, [MONA.x + 0.33, MONA.y - 0.47, MONA.z + 0.15], 0.22);
  },
});
const PS = [40.25, 0, 0.75];
shot({
  name: "escada", set: "louvre", light: "room", a: C(4, 1), b: C(5, 0), sun: { az: 150, el: 50 },
  cam: (u) => keyCam([
    { t: 0, pos: [40.3, 1.6, 3.6], look: [40.1, 1.1, -0.5], fov: 48 },
    { t: 1.7, pos: [40.25, 1.58, 3.25], look: [40.05, 1.08, -0.5], fov: 47 },
  ], u),
  dof: () => ({ cInf: 1.0, focus: [40.1, 0.8, 0.2] }),
  act(S, c) {
    const t = c.t, k = clamp01((t - tLarga) / (tMoldura + 0.05 - tLarga)), kk = easeIn(k);
    gallery(S, { mona: false });
    person(S, c, PER, { x: PS[0], y: 0, z: PS[2], expr: t < tMoldura ? "sly" : "grin", arms: "hips", swaps: [tMoldura] });
    panel(S, this, c, PS, 0.05, 0.74, 0.42, 0.04, 0.15);
    const bounce = k >= 1 ? 0.05 * Math.max(0, Math.sin((t - tMoldura) * 18)) * Math.exp(-(t - tMoldura) * 6) : 0;
    S.cast.fx({ key: "frameEmpty", cw: 620, ch: 860, draw: (p) => fxFrameEmpty(p), x: lerp(PS[0] - 0.5, 39.8, kk), y: lerp(1.15, 0.03, kk) + bounce, z: lerp(PS[2] + 0.3, -0.15, kk), w: 0.72, h: 1.0, face: 0.35 * kk, tilt: (-Math.PI / 2) * kk, rot: 0, kind: "lit" });
  },
});

// ================================================================ 5. the door is locked; a plumber opens it for him
const tPorta = R(5, "porta"), tTranc = R(5, "trancada"), tEnc = R(5, "encanador"), tAbre = R(5, "abre");
const PD = [40.45, 0, 1.55];
shot({
  name: "porta", set: "louvre", light: "room", a: C(5, 0), b: C(5, 1), sun: { az: 140, el: 45 },
  cam: (u) => keyCam([
    { t: 0, pos: [39.05, 1.5, 3.55], look: [40.8, 1.25, 1.35], fov: 46 },
    { t: 1.6, pos: [39.2, 1.5, 3.2], look: [40.8, 1.25, 1.35], fov: 45 },
  ], u),
  dof: () => ({ cInf: 1.2, focus: [40.6, 1.2, 1.5] }),
  act(S, c) {
    const t = c.t, rattle = t > tPorta && t < tTranc + 0.5 ? 0.03 * Math.sin(t * 40) : 0;
    gallery(S, { mona: false });
    person(S, c, PER, { x: PD[0] + rattle, y: 0, z: PD[2], expr: t < tTranc ? "neutral" : "nervous", arms: "pointL", pointAng: -0.2, look: 0.6, swaps: [tTranc] });
    panelSide(S, [PD[0] - 0.38, 0, PD[2] + 0.15], 0, 0.95, 0.38);
    popAt(S, c, "lock", 300, 380, (p) => fxLock(p), tTranc, [40.82, 1.32, 1.95], 0.24, 0.3, { dur: 0.14 });
    popAt(S, c, "qLock", 220, 320, (p) => fxQ(p, "#f4cf3a"), tTranc + 0.2, [PD[0] - 0.1, 2.3, PD[2] + 0.1], 0.22, 0.32, { dur: 0.14 });
  },
});
shot({
  name: "encanador", set: "louvre", light: "room", a: C(5, 1), b: C(6, 0), sun: { az: 140, el: 45 },
  cam: (u) => keyCam([
    { t: 0, pos: [39.5, 1.5, 3.72], look: [40.2, 1.3, 1.5], fov: 52 },
    { t: 1.8, pos: [39.55, 1.5, 3.5], look: [40.2, 1.3, 1.5], fov: 51 },
  ], u),
  dof: () => ({ cInf: 1.2, focus: [40.4, 1.2, 1.9] }),
  act(S, c) {
    const t = c.t, kin = easeOut((t - C(5, 1)) / 0.5), kd = easeOut((t - tAbre) / 0.45);
    gallery(S, { mona: false, door: 1.45 * kd });
    person(S, c, PLUMB, { x: lerp(39.3, 39.75, kin), y: 0, z: lerp(2.6, 1.75, kin), expr: "smile", arms: t < tAbre ? "wave2" : "hips", wave: Math.sin(t * 8), swaps: [tAbre] });
    person(S, c, PER, { x: PD[0], y: 0, z: PD[2], expr: t < tAbre ? "nervous" : "relief_open", swaps: [tAbre] });
    panelSide(S, [PD[0] + 0.32, 0, PD[2] + 0.15], 0, 0.95, 0.38);
    spark(S, c, tAbre + 0.2, [40.9, 2.1, 1.2], 0.3);
  },
});

// ================================================================ 6. nobody notices / the next day a painter asks: where is she?
const tNota = R(6, "nota"), tSeg2 = C(6, 1) + 0.12, tPintor = R(6, "pintor"), tCade = R(6, "cadê");
shot({
  name: "nota", set: "louvre", light: "roomW", a: C(6, 0), b: C(6, 1), sun: { az: 140, el: 30 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.35, 1.6, 0.6], look: [0, 1.6, -5.9], fov: 48 },
    { t: 1.6, pos: [0.25, 1.62, 0.1], look: [0, 1.62, -5.9], fov: 47 },
  ], u),
  dof: () => ({ cInf: 1.0, focus: [0, 1.5, -4.2] }),
  act(S, c) {
    const t = c.t, u = c.u;
    gallery(S, { mona: false });
    person(S, c, VIS[0], { x: lerp(-1.9, 0.6, u / 1.6), y: 0, z: -4.4, view: "side", dir: [1, 0], mode: "stroll", phase: t * 1.4, expr: "neutral" });
    person(S, c, VIS[1], { x: lerp(-1.2, 1.3, u / 1.6), y: 0, z: -4.5, view: "side", dir: [1, 0], mode: "stroll", phase: t * 1.4 + 0.4, expr: "smile" });
    person(S, c, VIS[2], { x: lerp(1.5, -0.5, u / 1.6), y: 0, z: -3.2, view: "side", dir: [-1, 0], mode: "stroll", phase: t * 1.3, expr: "bored" });
    person(S, c, GUARD, { x: -1.05, y: 0, z: -5.0, expr: t > tNota ? "yawn" : "bored", arms: "cross", swaps: [tNota] });
  },
});
const PNT = [1.3, 0, -2.3];
const copyCard = (S) => S.cast.fx({ key: "copyCanvas", cw: 540, ch: 780, draw: (p) => fxMonaCopy(p), x: GEASEL.x, y: GEASEL.y, z: GEASEL.z + 0.12, w: 0.8, h: 1.15, face: 0, kind: "lit" });
shot({
  name: "pintor", set: "louvre", light: "roomW", a: C(6, 1), b: C(6, 2), sun: { az: 120, el: 30 },
  cam: (u) => keyCam([
    { t: 0, pos: [2.5, 1.5, 0.95], look: [1.5, 1.45, -2.5], fov: 46 },
    { t: 2.2, pos: [2.4, 1.5, 0.55], look: [1.5, 1.47, -2.5], fov: 44 },
  ], u),
  dof: () => ({ cInf: 1.6, focus: [1.5, 1.4, -2.4] }),
  act(S, c) {
    const t = c.t;
    gallery(S, { mona: false });
    copyCard(S);
    person(S, c, PAINTER, { x: PNT[0], y: 0, z: PNT[2], expr: t < tPintor ? "smile" : "confused", look: t < tPintor ? 0.3 : -0.7, arms: "raiseL", swaps: [tPintor] });
    pop(S, this, c, "calTer", 400, 460, (p) => fxCal(p, "AGOSTO 1911", "22", "TERÇA"), tSeg2, 1.7, 0.42, 0.48, -0.2, 0.42, { dur: 0.16 });
  },
});
shot({
  name: "cade", set: "louvre", light: "roomW", a: C(6, 2), b: C(7, 0), sun: { az: 120, el: 30 },
  cam(u) {
    const c = keyCam([{ t: 0, pos: [1.25, 1.62, 0.6], look: [0.35, 1.78, -5.9], fov: 46 }, { t: 1.2, pos: [1.15, 1.64, 0.2], look: [0.33, 1.8, -5.9], fov: 45 }], u);
    const sk = shake(u + this.a, tCade + 0.1, 0.03, 0.25); c.pos[1] += sk; return c;
  },
  dof: () => ({ cInf: 1.0, focus: [0.5, 1.6, -3.5] }),
  act(S, c) {
    const t = c.t;
    gallery(S, { mona: false });
    copyCard(S);
    person(S, c, PAINTER, { x: 1.05, y: 0, z: -1.9, expr: t < tCade ? "confused" : "shock", arms: "pointL", pointAng: 0.6, swaps: [tCade] });
    popAt(S, c, "qCade", 220, 320, (p) => fxQ(p, "#f4cf3a"), tCade, [MONA.x, MONA.y, MONA.z + 0.25], 0.6, 0.82, { dur: 0.14 });
  },
});

// ================================================================ 7. closed for a week / the queue / to see the EMPTY wall
const tFecha = R(7, "fecha"), tSemana = R(7, "semana"), tReabre = R(7, "reabre"), tFila = R(7, "fila"), tVazia = R(7, "vazia");
shot({
  name: "semana", set: "louvre", light: "room", a: C(7, 0), b: C(7, 1), sun: { az: 140, el: 40 },
  cam: (u) => keyCam([
    { t: 0, pos: [-1.3, 1.55, 0.9], look: [-0.5, 1.5, -4.2], fov: 48 },
    { t: 2.2, pos: [-1.15, 1.55, 0.4], look: [-0.5, 1.5, -4.2], fov: 46 },
  ], u),
  dof: () => ({ cInf: 1.0, focus: [-0.8, 1.4, -3.8] }),
  act(S, c) {
    const t = c.t, k = clamp01((t - (tFecha + 0.15)) / (tSemana + 0.55 - tFecha)), day = 22 + Math.min(7, Math.floor(8 * k));
    gallery(S, { mona: false });
    person(S, c, GEND, { x: -1.9, y: 0, z: -3.7, expr: "suspicious", look: Math.sin(t * 3) * 0.7 });
    person(S, c, GEND2, { x: 0.45, y: 0, z: -4.4, expr: "suspicious", arms: "cross", look: -Math.sin(t * 2.6) * 0.7 });
    pop(S, this, c, "calWeek" + day, 400, 460, (p) => fxCal(p, "AGOSTO 1911", String(day), day === 29 ? "REABRE" : "FECHADO"), tFecha, 1.8, 0.5, 0.58, 0.18, 0.28, { dur: 0.16 });
  },
});
const QUEUE = [VIS[3], VIS[4], VIS[5], VIS[6], VIS[7], VIS[8], VIS[9], VIS[0], VIS[1], VIS[2]];
shot({
  name: "fila", set: "louvre", light: "roomW", a: C(7, 1), b: C(7, 3), sun: { az: 120, el: 30 },
  cam: (u) => keyCam([
    { t: 0, pos: [-5.8, 1.6, 1.3], look: [-4.2, 1.3, -3.4], fov: 46 },
    { t: 2.7, pos: [-3.0, 1.6, 0.9], look: [-1.6, 1.3, -3.4], fov: 45 },
  ], u),
  dof: () => ({ cInf: 1.0, focus: [-3, 1.3, -3.4] }),
  act(S, c) {
    const u = c.u;
    gallery(S, { mona: false });
    QUEUE.forEach((P, i) => {
      const x = -8.0 + i * 0.78 + 0.18 * u, shuffle = (u * 0.9 + i * 0.37) % 1;
      person(S, c, P, { x, y: 0, z: -3.4 + (i % 2) * 0.12, view: "side", dir: [1, 0], mode: "stroll", phase: shuffle * 0.5, expr: i % 3 === 0 ? "smile" : "neutral" });
    });
    spark(S, c, tFila, [-1.2, 2.3, -3.2], 0.3);
  },
});
shot({
  name: "vazia", set: "louvre", light: "roomW", a: C(7, 3), b: C(8, 0), sun: { az: 140, el: 30 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.05, 1.55, 1.25], look: [0, 1.82, -5.9], fov: 50 },
    { t: 1.6, pos: [0.03, 1.57, 0.8], look: [0, 1.84, -5.9], fov: 48 },
  ], u),
  dof: () => ({ cInf: 0.9, focus: [0, 1.7, -4.4] }),
  act(S, c) {
    const t = c.t, sh = t > tVazia;
    gallery(S, { mona: false });
    const spots = [[-0.62, -2.2], [-1.0, -3.0], [-0.42, -3.6], [0.62, -2.2], [1.0, -3.0], [0.42, -3.6]];
    spots.forEach(([x, z], i) => person(S, c, VIS[(i * 3) % VIS.length], { x, y: 0, z, expr: sh ? (i % 2 ? "shock" : "confused") : "neutral",
      arms: i === 0 ? "pointL" : i === 3 ? "point" : undefined, pointAng: 0.55, swaps: [tVazia] }));
    spark(S, c, tVazia, [MONA.x, MONA.y + 0.55, MONA.z + 0.3], 0.45);
  },
});

// ================================================================ 8. the news goes round the world / even Picasso is a suspect
const tNoticia = R(8, "notícia"), tMundo1 = R(8, "mundo"), tPicasso = R(8, "picasso"), tSusp = R(8, "suspeito");
const NEWS_T = [0, 1, 2, 3].map((i) => C(8, 0) + 0.06 + i * 0.3);
shot({
  name: "noticia", set: "mesa", light: "room", a: C(8, 0), b: C(8, 1), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.04, 1.85, 0.5], look: [0, 0, -0.05], fov: 46 },
    { t: 1.6, pos: [0.02, 1.7, 0.42], look: [0, 0, -0.05], fov: 45 },
  ], u),
  dof: () => ({ cInf: 0.8, focus: [0, 0, 0] }),
  act(S, c) {
    const t = c.t;
    for (let i = 0; i < 4; i++) {
      const t0 = NEWS_T[i], k = clamp01((t - t0) / 0.28);
      if (t < t0) continue;
      const kk = easeOut(k), P = [[-0.16, -0.08], [0.18, 0.04], [-0.1, 0.12], [0.06, -0.02]][i];
      flat(S, "news" + i, 720, 960, (p) => fxNewsM(p, i), lerp(P[0] + 0.9, P[0], kk), 0.012 + i * 0.004 + (1 - kk) * 0.6, lerp(P[1] - 0.6, P[1], kk), 0.82, 1.09, [0.12, -0.1, 0.06, -0.04][i] + (1 - kk) * 2.6);
    }
  },
});
const PIC = [8.2, 0.16, 214.0];
shot({
  name: "picasso", set: "paris", light: "paris", a: C(8, 1), b: C(9, 0), sun: { az: 200, el: 38 },
  cam(u) {
    const c = keyCam([{ t: 0, pos: [4.5, 1.55, 214.15], look: [8.6, 1.62, 214.0], fov: 46 }, { t: 2, pos: [4.95, 1.55, 214.1], look: [8.6, 1.64, 214.0], fov: 44 }], u);
    const sk = shake(u + this.a, tSusp + 0.1, 0.035, 0.28); c.pos[1] += sk; return c;
  },
  dof: () => ({ cInf: 1.4, focus: [8.2, 1.4, 214] }),
  act(S, c) {
    const t = c.t, sh = t > tSusp;
    person(S, c, GEND, { x: PIC[0] + 0.1, y: PIC[1], z: PIC[2] - 0.95, expr: "stern", arms: "cross" });
    person(S, c, GEND2, { x: PIC[0] + 0.1, y: PIC[1], z: PIC[2] + 0.95, expr: "stern" });
    person(S, c, PICASSO, { x: PIC[0], y: PIC[1], z: PIC[2], expr: sh ? "shock" : "confused", arms: sh ? "shrug" : undefined, swaps: [tSusp] });
    pop(S, this, c, "namePic", 900, 240, (p) => fxName(p, "PABLO PICASSO", "pintor"), tPicasso, 1.1, 0.44, 0.117, 0, 0.24, { dur: 0.15, until: tSusp - 0.05 });
    pop(S, this, c, "suspeito", 760, 380, (p) => fxBigStamp(p, "SUSPEITO!"), tSusp, 2.0, 1.15, 0.58, 0, 0.42, { slam: true, dur: 0.16, rot: -0.1 });
  },
});

// ================================================================ 9. and the thief? questioned twice... nothing
const tLadrao = R(9, "ladrão"), tInterroga = R(9, "interroga"), tDuas = R(9, "duas"), tNada = R(9, "nada");
const SEAT_T = [TRUNK.x, 0.12, TRUNK.z + 0.42];
shot({
  name: "ladrao", set: "louvre", light: "roomW", a: C(9, 0), b: C(9, 1), sun: { az: 70, el: 35 },
  cam: (u) => keyCam([
    { t: 0, pos: [-39.7, 1.28, 1.25], look: [-40.25, 1.0, -1.9], fov: 44 },
    { t: 1.0, pos: [-39.8, 1.27, 0.95], look: [-40.25, 1.0, -1.9], fov: 43 },
  ], u),
  dof: () => ({ cInf: 1.6, focus: [-40.25, 1.0, -1.8] }),
  act(S, c) {
    gallery(S, { mona: false });
    person(S, c, PER_ST, { x: SEAT_T[0], y: SEAT_T[1], z: SEAT_T[2], mode: "sit", expr: "whistle", arms: "whistle", headTilt: 4 * Math.sin(c.t * 5) });
  },
});
shot({
  name: "interroga", set: "louvre", light: "roomW", a: C(9, 1), b: C(9, 2), sun: { az: 70, el: 35 },
  cam: (u) => keyCam([
    { t: 0, pos: [-40.35, 1.42, 1.85], look: [-40.6, 1.2, -1.5], fov: 48 },
    { t: 2.3, pos: [-40.42, 1.42, 1.45], look: [-40.6, 1.22, -1.5], fov: 47 },
  ], u),
  dof: () => ({ cInf: 1.4, focus: [-40.6, 1.2, -1.6] }),
  act(S, c) {
    const t = c.t;
    gallery(S, { mona: false });
    person(S, c, PER_ST, { x: SEAT_T[0], y: SEAT_T[1], z: SEAT_T[2], mode: "sit", expr: t < tDuas ? "nervous" : "smile" });
    person(S, c, INSP, { x: -40.95, y: 0, z: -1.05, expr: "suspicious", arms: "pointL", pointAng: 0.2, swaps: [tDuas] });
    S.cast.fx({ key: "notepad", cw: 720, ch: 980, draw: (p) => fxSheet(p), x: -40.72, y: 1.02, z: -0.85, w: 0.2, h: 0.27, rot: -0.15, kind: "lit" });
    pop(S, this, c, "duasX", 200, 200, (p) => fxNum(p, "2x"), tDuas, 1.4, 0.32, 0.32, -0.12, 0.36, { dur: 0.14 });
  },
});
shot({
  name: "nada", set: "louvre", light: "roomW", a: C(9, 2), b: C(10, 0), sun: { az: 70, el: 35 },
  cam: (u) => keyCam([
    { t: 0, pos: [-40.3, 1.45, 1.35], look: [-40.6, 1.3, -1.4], fov: 46 },
    { t: 1.2, pos: [-40.35, 1.45, 1.1], look: [-40.6, 1.32, -1.4], fov: 45 },
  ], u),
  dof: () => ({ cInf: 1.6, focus: [-40.8, 1.3, -1.5] }),
  act(S, c) {
    const t = c.t, sh = t > tNada;
    gallery(S, { mona: false });
    person(S, c, INSP, { x: -40.95, y: 0, z: -1.05, expr: sh ? "confused" : "suspicious", arms: sh ? "shrug" : undefined, swaps: [tNada] });
    person(S, c, PER_ST, { x: SEAT_T[0], y: SEAT_T[1], z: SEAT_T[2], mode: "sit", expr: sh ? "wink" : "smile", swaps: [tNada + 0.3] });
    popAt(S, c, "qNada", 220, 320, (p) => fxQ(p, "#f4cf3a"), tNada + 0.05, [-40.85, 2.25, -0.9], 0.24, 0.34, { dur: 0.14 });
  },
});

// ================================================================ 10. two years in a trunk, in his room
const tDois = R(10, "dois"), tAnos = R(10, "anos"), tBau = R(10, "baú"), tQuarto = R(10, "quarto");
shot({
  name: "bau", set: "louvre", light: "roomW", a: C(10, 0), b: C(11, 0), sun: { az: 70, el: 45 },
  cam: (u) => keyCam([
    { t: 0, pos: [-40.25, 1.75, -1.4], look: [-40.25, 0.1, -1.98], fov: 46 },
    { t: tQuarto - C(10, 0) - 0.1, pos: [-40.24, 1.62, -1.48], look: [-40.25, 0.1, -1.98], fov: 45 },
    { t: tQuarto - C(10, 0) + 0.9, pos: [-39.75, 1.7, 0.75], look: [-40.5, 0.85, -1.7], fov: 50 },
  ], u),
  dof: () => ({ cInf: 1.0, focus: [-40.25, 0.3, -1.9] }),
  act(S, c) {
    const t = c.t, kl = easeOut((t - (tAnos + 0.1)) / 0.5), ky = clamp01((t - tDois) / 1.0), year = 1911 + Math.min(2, Math.floor(3 * ky));
    gallery(S, { mona: false, lid: -1.95 * kl });
    S.cast.fx({ key: "monaTrunk", cw: 540, ch: 780, draw: (p) => fxMona(p, 0), x: TRUNK.x, y: 0.09, z: TRUNK.z, w: 0.43, h: 0.62, flat: true, rot: Math.PI / 2 });
    pop(S, this, c, "year" + year, 600, 300, (p) => fxYear(p, year), tDois, 1.3, 0.42, 0.21, 0, 0.46, { dur: 0.14, until: tQuarto - 0.1 });
    spark(S, c, tBau, [TRUNK.x + 0.2, 0.45, TRUNK.z + 0.1], 0.28);
    if (t > tQuarto - 0.3) person(S, c, PER_ST, { x: -40.95, y: 0, z: -1.2, expr: "sly", arms: "cross", look: 0.5 });
  },
});

// ================================================================ 11. to Florence / tries to sell / arrested
const tFlor = R(11, "florença"), tVender = R(11, "vender"), tPreso = R(11, "preso");
shot({
  name: "mapa", set: "mesa", light: "room", a: C(11, 0), b: C(11, 1), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.0, 1.75, 0.45], look: [0, 0, -0.02], fov: 46 },
    { t: 1.6, pos: [0.03, 1.6, 0.4], look: [0.02, 0, 0.0], fov: 45 },
  ], u),
  dof: () => ({ cInf: 0.8, focus: [0, 0, 0] }),
  act(S, c) {
    const k = clamp01((c.t - (C(11, 0) + 0.1)) / (tFlor + 0.25 - C(11, 0)));
    flat(S, "itmap" + Math.round(k * 40), 900, 700, (p) => fxItMap(p, k), 0, 0.012, 0, 1.28, 1.0, 0.02);
  },
});
const EAS = { x: EASEL.x, y: 1.52, z: EASEL.z + 0.04 };
const easelMona = (S) => S.cast.fx({ key: "monaEasel", cw: 540, ch: 780, draw: (p) => fxMona(p, 0), x: EAS.x, y: EAS.y, z: EAS.z, w: 0.82, h: 1.18, face: 0, kind: "lit" });
const PF = [-2.3, 0, -2.8];
shot({
  name: "vender", set: "salao", light: "roomW", a: C(11, 1), b: C(11, 2), sun: { az: 40, el: 45 },
  cam: (u) => keyCam([
    { t: 0, pos: [-2.8, 1.55, 1.3], look: [-2.92, 1.45, -2.3], fov: 52 },
    { t: 1.0, pos: [-2.83, 1.55, 1.05], look: [-2.92, 1.45, -2.3], fov: 51 },
  ], u),
  dof: () => ({ cInf: 1.4, focus: [-3.0, 1.4, -2.0] }),
  act(S, c) {
    const t = c.t, sh = t > tVender + 0.15;
    easelMona(S);
    person(S, c, DEAL, { x: -3.5, y: 0, z: -1.65, expr: sh ? "shock" : "suspicious", look: 0.4, swaps: [tVender + 0.15] });
    person(S, c, PER_ST, { x: PF[0], y: 0, z: PF[2], expr: "grin", arms: "pointL", pointAng: 0.3 });
  },
});
shot({
  name: "preso", set: "salao", light: "roomW", a: C(11, 2), b: C(12, 0), sun: { az: 40, el: 45 },
  cam(u) {
    const c = keyCam([{ t: 0, pos: [-2.2, 1.6, 1.75], look: [-2.7, 1.4, -2.4], fov: 52 }, { t: 1.0, pos: [-2.25, 1.6, 1.5], look: [-2.7, 1.4, -2.4], fov: 51 }], u);
    const sk = shake(u + this.a, tPreso + 0.08, 0.04, 0.3); c.pos[1] += sk; return c;
  },
  dof: () => ({ cInf: 1.2, focus: [-2.2, 1.3, -2.6] }),
  act(S, c) {
    const t = c.t, kin = easeOut((t - C(11, 2)) / 0.4), caught = t > tPreso;
    easelMona(S);
    person(S, c, PER_ST, { x: PF[0], y: 0, z: PF[2], expr: caught ? "shock" : "nervous", arms: caught ? "shrug" : undefined, swaps: [tPreso] });
    person(S, c, CARAB, { x: lerp(0.2, PF[0] + 0.62, kin), y: 0, z: PF[2] - 0.2, expr: "stern", arms: "pointL", pointAng: 0.1 });
    person(S, c, CARAB2, { x: lerp(0.9, PF[0] + 1.2, kin), y: 0, z: PF[2] - 0.4, expr: "shout" });
    person(S, c, DEAL, { x: -3.5, y: 0, z: -1.65, expr: "proud", arms: "cross" });
    pop(S, this, c, "preso", 760, 380, (p) => fxBigStamp(p, "PRESO!"), tPreso, 2.2, 1.05, 0.52, 0.0, 0.38, { slam: true, dur: 0.16, rot: -0.1 });
  },
});

// ================================================================ 12. "for Italy" / only 7 months / a hero
const tItalia = R(12, "itália"), tSete = R(12, "sete"), tHeroi = R(12, "herói");
const LHEAD = [-2.75, 0, -1.55];
shot({
  name: "italia", set: "salao", light: "roomW", a: C(12, 0), b: C(12, 1), sun: { az: 40, el: 45 },
  cam: (u) => keyCam([
    { t: 0, pos: [-2.45, 1.52, 0.35], look: [-2.75, 1.5, -1.6], fov: 42 },
    { t: 1.8, pos: [-2.5, 1.52, 0.0], look: [-2.75, 1.52, -1.6], fov: 41 },
  ], u),
  dof: () => ({ cInf: 2.0, focus: [-2.75, 1.5, -1.55] }),
  act(S, c) {
    const t = c.t;
    person(S, c, PER_ST, { x: LHEAD[0], y: 0, z: LHEAD[2], expr: t < tItalia ? "smile" : "proud", arms: t < tItalia ? "hips" : "cheer", armK: t * 6, swaps: [tItalia] });
    pop(S, this, c, "flagIT" + Math.round((t * 8) % 12), 450, 320, (p) => fxFlagIT(p, t * 8), tItalia, 1.6, 0.55, 0.39, -0.26, 0.3, { dur: 0.15 });
  },
});
shot({
  name: "sete", set: "cela", light: "cell", a: C(12, 1), b: C(12, 2), sun: { az: 140, el: 50 },
  cam: (u) => keyCam([{ t: 0, pos: [0.3, 1.45, 3.7], look: [0.75, 1.05, -0.6], fov: 44 }, { t: 1.8, pos: [0.4, 1.42, 3.3], look: [0.78, 1.05, -0.6], fov: 42 }], u),
  dof: () => ({ cInf: 1.6, focus: [1.2, 1.0, -0.7] }),
  act(S, c) {
    const t = c.t;
    S.door.position.x = 0.45;
    person(S, c, PER_P, { x: 1.25, y: 0, z: -0.72, mode: "sit", expr: t < tSete ? "bored" : "smile", swaps: [tSete] });
    pop(S, this, c, "meses", 900, 420, (p) => fxMonths(p, 7), tSete, 1.5, 0.66, 0.31, 0, 0.33, { dur: 0.16 });
  },
});
const CROWD = [VIS[0], VIS[1], VIS[3], VIS[4], VIS[5], VIS[7], VIS[8], VIS[9]];
shot({
  name: "heroi", set: "paris", light: "paris", a: C(12, 2), b: C(13, 0), sun: { az: 200, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [0, 1.5, 146.0], look: [0, 1.55, 150.5], fov: 48 }, { t: 1.0, pos: [0, 1.5, 146.4], look: [0, 1.55, 150.5], fov: 47 }], u),
  dof: () => ({ cInf: 1.2, focus: [0, 1.4, 150] }),
  act(S, c) {
    const t = c.t;
    const spots = [[-1.1, 150.6], [1.1, 150.6], [-2.0, 151.3], [2.0, 151.3], [-0.6, 151.6], [0.7, 151.7], [-2.8, 152.2], [2.8, 152.2]];
    spots.forEach(([x, z], i) => person(S, c, CROWD[i], { x, y: 0.01, z, expr: i % 2 ? "laugh" : "grin", arms: "cheer", armK: t * 7 + i }));
    person(S, c, PER_ST, { x: 0, y: 0.01, z: 150.0, expr: "proud", arms: "hips" });
    pop(S, this, c, "heroi", 1000, 320, (p) => fxRibbon(p, "HERÓI!"), tHeroi, 2.0, 1.0, 0.32, 0, 0.5, { dur: 0.15 });
    const kc = clamp01((t - (tHeroi - 0.1)) / 1.2);
    if (kc > 0) { const P = inFront(this, c.u, 1.9, 0, 0.2); S.cast.fx({ key: "conf" + Math.round(kc * 30), cw: 600, ch: 600, draw: (p) => fxConfetti(p, kc, 5), x: P.x, y: P.y, z: P.z, w: 1.4, h: 1.4 }); }
    for (const [i, x] of [[0, -1.6], [1, 1.5]]) S.cast.fx({ key: "flagC" + i + "_" + Math.round((t * 8 + i * 3) % 12), cw: 450, ch: 320, draw: (p) => fxFlagIT(p, t * 8 + i * 3), x, y: 2.45, z: 151.0, w: 0.6, h: 0.43 });
  },
});

// ================================================================ 13. the irony: the theft made her famous all over the world
const tIron = R(13, "irônico"), tRoubo = R(13, "roubo"), tFamosa = R(13, "famosa"), tMundo = R(13, "mundo"), tInteiro = R(13, "inteiro");
shot({
  name: "ironico", set: "louvre", light: "roomW", a: C(13, 0), b: C(13, 1), sun: { az: 140, el: 30 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.02, 2.1, -4.45], look: [0, 2.08, -5.9], fov: 38 },
    { t: 1.2, pos: [0.01, 2.11, -4.7], look: [0, 2.1, -5.9], fov: 37 },
  ], u),
  dof: () => ({ cInf: 1.6, focus: [0, 2.1, -5.85] }),
  act(S, c) {
    const t = c.t;
    gallery(S, { modern: true, glass: true, wink: t > tIron + 0.25 });
    spark(S, c, tIron + 0.27, [MONA.x + 0.14, 2.2, MONA.z + 0.3], 0.18);
  },
});
const ROWS = [];
for (let r = 0; r < 3; r++) for (let i = 0; i < 4 + r; i++) ROWS.push([-0.4 * (3 + r) + i * 0.8 + (r % 2) * 0.1, -3.85 + r * 0.85, ROWS.length]);
const flashes = (S, c, list, t0, t1, n, seed, size = 0.35) => {
  for (let i = 0; i < n; i++) {
    const ts = t0 + rnd(i, seed) * (t1 - t0), k = (c.t - ts) / 0.22;
    if (k < 0 || k > 1) continue;
    const P = list[i % list.length];
    S.cast.fx({ key: "flash" + Math.round(k * 10), cw: 200, ch: 200, draw: (p) => fxFlash(p, k), x: P[0], y: P[1], z: P[2], w: size, h: size, kind: "soft" });
  }
};
shot({
  name: "famosa", set: "louvre", light: "roomW", a: C(13, 1), b: tMundo - 0.2, sun: { az: 330, el: 30 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.05, 1.62, -5.45], look: [0, 1.22, -1.0], fov: 52 },
    { t: 2.6, pos: [0.0, 1.7, -5.55], look: [0, 1.26, -1.0], fov: 56 },
  ], u),
  dof: () => ({ cInf: 0.9, focus: [0, 1.6, -3.4] }),
  act(S, c) {
    const t = c.t, wow = t > tFamosa;
    gallery(S, { modern: true, mona: false });
    const phones = [];
    ROWS.forEach(([x, z, i]) => {
      person(S, c, MOD[i % MOD.length], { x, y: 0, z, expr: wow ? (i % 2 ? "shock" : "grin") : (i % 3 ? "smile" : "neutral"), arms: "cheer", armK: 0.4 + i, swaps: [tFamosa + i * 0.02] });
      phones.push([x + (i % 2 ? 0.12 : -0.12), 2.12 + (i % 3) * 0.05, z + 0.05]);
      S.cast.fx({ key: "phoneB", cw: 200, ch: 340, draw: (p) => fxPhoneCam(p, 0), x: phones[i][0], y: phones[i][1], z: phones[i][2], w: 0.17, h: 0.29 });
    });
    const fl = phones.map((q) => [q[0], q[1] + 0.06, q[2] + 0.05]);
    flashes(S, c, fl, C(13, 1), tFamosa, 9, 7, 0.32);
    flashes(S, c, fl, tFamosa, tFamosa + 0.35, 10, 11, 0.5);
  },
});
const SCREENS = [[-0.24, 1.4, -4.2], [0.23, 1.46, -4.1], [-0.01, 1.32, -3.92]];
shot({
  name: "inteiro", set: "louvre", light: "roomW", a: tMundo - 0.2, b: DURATION + 1, sun: { az: 140, el: 30 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.05, 1.82, -2.75], look: [0, 1.85, -5.9], fov: 42 },
    { t: 1.8, pos: [0.1, 1.84, -2.2], look: [0, 1.87, -5.9], fov: 44 },
  ], u),
  dof: () => ({ cInf: 0.8, focus: [0, 1.85, -5.6] }),
  act(S, c) {
    const t = c.t;
    gallery(S, { modern: true, glass: true, wink: t > tInteiro + 0.5 });
    SCREENS.forEach(([x, y, z], i) => S.cast.fx({ key: "phoneS", cw: 200, ch: 340, draw: (p) => fxPhoneScreen(p, 0), x, y: y + 0.03 * Math.sin(t * 3 + i), z, w: 0.2, h: 0.34, rot: [0.08, -0.06, 0.02][i] }));
    flashes(S, c, [[-0.9, 2.3, -3.6], [0.8, 2.5, -3.4], [-0.3, 2.1, -3.0], [1.2, 1.9, -3.2], [-1.3, 1.7, -3.5]], tMundo - 0.2, tInteiro + 0.6, 8, 13, 0.45);
    spark(S, c, tInteiro + 0.5, [MONA.x + 0.14, 2.2, MONA.z + 0.3], 0.2);
  },
});

// ---------------- sound cues (seconds), read by the audio build from window.TIMELINE.cues ----------------
export const CUES = {
  psiu: 0.12, esse: tEsse - 0.14, roubou: tRoubou, mona0: tMona0, ning: tNing, paris: tParis, y1911: t1911, vinc: tVinc, louvre: tLouvre,
  vidro: tVidro, seg: tSeg, fech: tFech, avental: tAvental, igual: tIgual, tira: tTira, parede: tParede, larga: tLarga, moldura: tMoldura,
  porta: tPorta, tranc: tTranc, enc: tEnc, abre: tAbre, nota: tNota, seg2: tSeg2, pintor: tPintor, cade: tCade, fecha: tFecha, semana: tSemana,
  reabre: tReabre, fila: tFila, vazia: tVazia, noticia: tNoticia, mundo1: tMundo1, picasso: tPicasso, susp: tSusp, ladrao: tLadrao,
  interroga: tInterroga, duas: tDuas, nada: tNada, dois: tDois, anos: tAnos, bau: tBau, quarto: tQuarto, flor: tFlor, vender: tVender,
  preso: tPreso, italia: tItalia, sete: tSete, heroi: tHeroi, iron: tIron, roubo: tRoubo, famosa: tFamosa, mundo: tMundo, inteiro: tInteiro,
  news: NEWS_T.map((t) => t + 0.26),
  cuts: SHOTS.map((s) => s.a), sets: SHOTS.map((s) => s.set), names: SHOTS.map((s) => s.name),
  starts: Object.fromEntries(SHOTS.map((s) => [s.name, s.a])),
};

// ---------------- timeline helpers ----------------
for (const s of SHOTS) { s.fa = Math.round(s.a * FPS); s.fb = Math.min(TOTAL, Math.round(s.b * FPS)); s.dur = s.b - s.a; }
SHOTS[SHOTS.length - 1].fb = TOTAL;
export const FLASH_AT = tRoubou;
export const shotAt = (f) => SHOTS.find((s) => f >= s.fa && f < s.fb) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f) => {
  const s = shotAt(f), i = SHOTS.indexOf(s);
  if (s.xf && i > 0 && f < s.fa + s.xf) return [{ shot: SHOTS[i - 1], alpha: 1 }, { shot: s, alpha: (f - s.fa + 1) / (s.xf + 1) }];
  return [{ shot: s, alpha: 1 }];
};
/** short white flashes: ROUBADA slamming onto the wall, the phones on "famosa" and "INTEIRO" */
const FLASHES = [[tRoubou + 0.02, 0.55], [tFamosa + 0.05, 0.35], [tInteiro + 0.05, 0.45]];
export const flashAt = (f) => { let v = 0; for (const [t0, a] of FLASHES) { const d = f - Math.round(t0 * FPS); if (d >= 0 && d < 4) v = Math.max(v, a * [1, 0.58, 0.29, 0.11][d]); } return v; };
export { V, LINES, W, person, keyCam, inFront };
