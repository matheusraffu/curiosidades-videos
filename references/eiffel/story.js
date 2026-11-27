// Shot plan for "O homem que vendeu a Torre Eiffel", timed to timing.js (narration 68.4 s, 16 lines).
// Lines: 0 hook (whisper close-up, whip back to the tower + VENDIDA stamp, the shrug), 1 Paris 1925 / the café / the newspaper /
// the costly tower, 2 the idea, 3 the forged letter / the visiting card, 4 the dealers arrive / the secret salon, 5 the plan
// for sale / scrap, 6 7 000 t / psiu, 7 Poisson + the hook / suspicious, 8 the master move / the bribe, 9 convinced / he pays
// + the bribe, 10 the run + map to Vienna, 11 Poisson ashamed / passes the police, 12 Lustig is back / DE NOVO,
// 13 the phone call / the escape (the gendarme keeps the bowler), 14 Alcatraz / the cell, 15 the death certificate.
// Every reaction lands 2 frames before its word; cameras glide on smootherstep keys and keep creeping in.
import * as THREE from "three";
import { DURATION, PHRASES } from "./timing.js";
import { fxJournal, fxLetter, fxCard, fxBulb, fxPlan, fxTons, fxName, fxHook, fxEnvelope, fxCash, fxCheck, fxEuroMap, fxCert, fxShh, fxBigStamp,
  fxBill, fxBowler, fxTitle, fxBlush, fxSweat, fxSouvenir, fxSpark, fxQ, fxPriii } from "./src/toonx.js";
import { lidAt } from "./cast.js";
import { TOWER, CAFE, HOTEL, POLICE, EASEL, ISLAND } from "./world.js";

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
/** a point `d` metres in front of the camera of shot s at shot-time u, offset (dx right, dy up) */
const inFront = (s, u, d, dx = 0, dy = 0) => {
  const c = s.cam(u), p = V(c.pos), f = V(c.look).sub(p).normalize(), r = new THREE.Vector3().crossVectors(f, V([0, 1, 0])).normalize(), up = new THREE.Vector3().crossVectors(r, f);
  return p.add(f.multiplyScalar(d)).add(r.multiplyScalar(dx)).add(up.multiplyScalar(dy));
};

// ---------------- cast ----------------
const LUSTIG = { o: { jacket: "#2a3350", pants: "#2a3350", boots: "#1e1e22", hat: "bowler", hair: "#1e1410", skin: "#f0c9a4", tie: "#b8242c", buttons: "#d9d4cc", moustache: "#1e1410" }, seed: 21 };
const LUSTIG_NOHAT = { o: { ...LUSTIG.o, hat: "hair" }, seed: 21 };
const LUSTIG_P = { o: { jacket: "#9a9ea8", pants: "#9a9ea8", boots: "#3a3a40", hat: "hair", hair: "#3a3236", skin: "#ecc29c", buttons: "#d9d4cc", moustache: "#4a4044" }, seed: 21 };
const POISSON = { o: { jacket: "#7a5a3a", pants: "#5a4430", boots: "#2a1e18", hat: "bowler", hatCol: "#4a3a2a", hair: "#8a8a90", skin: "#e8b48e", tie: "#2f6a4a", moustache: "#6a6a70", build: "stout", buttons: "#d9c9a0" }, seed: 33 };
const dealer = (jacket, hat, hair, skin, seed, extra = {}) => ({ o: { jacket, pants: "#2e2c34", boots: "#1e1e22", hat, hair, skin, buttons: "#d9d4cc", ...extra }, seed });
const D1 = dealer("#5a5e6a", "tophat", "#d9d4cc", "#e9c09c", 51, { moustache: "#d9d4cc", tie: "#3a3d6a" });
const D2 = dealer("#3f5a46", "hair", "#2b1d16", "#c99067", 55, { tie: "#a8242c", build: "stout" });
const D3 = dealer("#6a4a5a", "bowler", "#5a4030", "#f0c9a4", 59, { hatCol: "#3a2a24", moustache: "#5a4030", tie: "#c9a24a" });
const D4 = dealer("#4a4a50", "hair", "#9a9aa0", "#d9a07c", 63, { tie: "#2f55a0", moustache: "#9a9aa0" });
const N1 = dealer("#2f4a6a", "bowler", "#2b1d16", "#e2ad86", 71, { hatCol: "#1f2a3a", tie: "#e6c35a" });
const N2 = dealer("#7a3a3a", "hair", "#3a2a1e", "#b07a52", 75, { tie: "#f4efe2", build: "stout", moustache: "#3a2a1e" });
const N3 = dealer("#4a6a5a", "tophat", "#c9c4bc", "#f0c9a4", 79, { tie: "#a8242c" });
const N4 = dealer("#5a4a2a", "hair", "#1e1410", "#8d5a3b", 83, { tie: "#3a8fd8" });
const GEND = { o: { jacket: "#1f2c52", pants: "#1f2c52", boots: "#16171b", hat: "kepi", hair: "#2b1d16", skin: "#e2ad86", buttons: "#e6c35a", moustache: "#3a2a1e" }, seed: 45 };
const GEND2 = { o: { ...GEND.o, skin: "#c99067", moustache: undefined, build: "stout" }, seed: 47 };
export const CAST = { LUSTIG, POISSON, D1, D2, D3, D4, GEND };
const CLOSED = ["laugh", "grin", "relief", "smile_closed", "relief_open", "cheer", "wink", "yawn"];
/** a person: P = cast entry; o = { x, y, z, view, mode, expr, dir, ... } */
const person = (S, c, P, o) => {
  const lid = o.lid ?? (CLOSED.includes(o.expr) ? 0 : lidAt(c.t, P.seed, o.swaps ?? []));
  const mirror = o.view === "side" ? (o.dir[0] * c.right.x + o.dir[1] * c.right.z) < 0 : false;
  S.cast.add({ o: P.o, seed: P.seed, lid, mirror, view: "front", ...o });
};
/** a camera-facing overlay card that pops in at t0 (scale overshoot) or slams (from big) */
const pop = (S, s, c, key, cw, ch, draw, t0, d, w, h, dx = 0, dy = 0, o = {}) => {
  const k = (c.t - t0) / (o.dur ?? 0.16);
  if (k < 0 || (o.until !== undefined && c.t > o.until)) return;
  const sc = o.slam ? 1 + 0.9 * (1 - easeOut(k)) : 0.4 + 0.6 * easeOut(k) + 0.12 * Math.sin(clamp01(k) * Math.PI);
  const P = inFront(s, c.u, d, dx, dy);
  S.cast.fx({ key, cw, ch, draw, x: P.x, y: P.y, z: P.z, w: w * sc, h: h * sc, rot: o.rot ?? 0, kind: o.kind });
};
/** a world-anchored camera-facing card that pops (or slams) at t0 */
const popAt = (S, c, key, cw, ch, draw, t0, P, w, h, o = {}) => {
  const k = (c.t - t0) / (o.dur ?? 0.16);
  if (k < 0) return;
  const sc = o.slam ? 1 + 0.9 * (1 - easeOut(k)) : 0.4 + 0.6 * easeOut(k) + 0.12 * Math.sin(clamp01(k) * Math.PI);
  S.cast.fx({ key, cw, ch, draw, x: P[0], y: P[1], z: P[2], w: w * sc, h: h * sc, rot: o.rot ?? 0, kind: o.kind });
};
/** a card lying flat on a table/desk (lit) */
const flat = (S, key, cw, ch, draw, x, y, z, w, h, rot = 0) => S.cast.fx({ key, cw, ch, draw, x, y, z, w, h, flat: true, rot, kind: "lit" });
const spark = (S, c, t0, P, size = 0.3) => { const k = (c.t - t0) / 0.55; if (k > 0 && k < 1) S.cast.fx({ key: "spark" + Math.round(k * 14), cw: 200, ch: 200, draw: (p) => fxSpark(p, Math.sin(k * Math.PI)), x: P[0], y: P[1], z: P[2], w: size, h: size }); };

export const SHOTS = [];
const shot = (o) => { o.id = SHOTS.length + 1; SHOTS.push(o); return o; };

// ================================================================ 0. HOOK
// A: "Espera." — extreme close-up, finger to the lips, the tower soft behind (golden hour)
const tEsse = W(0, "esse"), tVend = R(0, "vendeu"), tTorre0 = R(0, "torre"), tNem = R(0, "nem");
const L0 = [0.3, 0, 21.4];
shot({
  name: "hookA", set: "paris", light: "parisG", a: 0, b: tEsse - 0.14, sun: { az: 160, el: 9 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.42, 1.56, 22.75], look: [0.31, 1.52, 21.4], fov: 40, roll: -0.04 },
    { t: 1.2, pos: [0.36, 1.55, 22.4], look: [0.31, 1.52, 21.4], fov: 38, roll: -0.02 },
  ], u),
  dof: () => ({ cInf: 3.2, focus: [0.3, 1.5, 21.4] }),
  act(S, c) {
    person(S, c, LUSTIG, { x: L0[0], y: 0, z: L0[2], expr: "sly", arms: "whisperL", headTilt: -4, lid: 0 });
    pop(S, this, c, "psiuA", 500, 300, (p) => fxShh(p), 0.12, 0.9, 0.26, 0.16, 0.1, 0.25, { dur: 0.14 });
  },
});
// B: whip back + up: the whole tower behind him; VENDIDA slams onto it on "vendeu"
const T_B = C(0, 2);
shot({
  name: "hookB", set: "paris", light: "parisG", a: tEsse - 0.14, b: T_B, sun: { az: 165, el: 9 },
  cam(u) {
    const c = keyCam([
      { t: 0, pos: [0.38, 1.55, 22.6], look: [0.3, 1.52, 21.4], fov: 40 },
      { t: 0.42, pos: [2.4, 0.62, 31.2], look: [0.4, 70, -170], fov: 52 },
      { t: 3, pos: [2.2, 0.66, 30.2], look: [0.4, 72, -170], fov: 50 },
    ], u);
    const sk = shake(u + this.a, tVend + 0.12, 0.08, 0.3); c.pos[1] += sk; c.look[1] += sk * 40;
    return c;
  },
  dof: () => ({ cInf: 0.8, focus: [0.3, 1.5, 21.4] }),
  act(S, c) {
    const t = c.t;
    person(S, c, LUSTIG, { x: L0[0], y: 0, z: L0[2], expr: t < tVend ? "sly" : "grin", arms: t < tVend - 0.3 ? "whisperL" : "hips", swaps: [tVend] });
    popAt(S, c, "vendida", 760, 380, (p) => fxBigStamp(p, "VENDIDA!"), tVend, [TOWER.x + 2, 62, TOWER.z + 30], 78, 39, { slam: true, dur: 0.18, rot: -0.12 });
    spark(S, c, tTorre0 + 0.25, [TOWER.x - 16, 150, TOWER.z + 30], 16);
  },
});
// C: "E ela NEM era dele." — the shrug
shot({
  name: "hookC", set: "paris", light: "parisG", a: T_B, b: C(1, 0), sun: { az: 150, el: 10 },
  cam: (u) => keyCam([
    { t: 0, pos: [1.0, 1.1, 24.6], look: [0.3, 1.6, 21.4], fov: 46 },
    { t: 2, pos: [0.85, 1.15, 24.0], look: [0.3, 1.62, 21.4], fov: 43 },
  ], u),
  dof: () => ({ cInf: 2.4, focus: [0.3, 1.4, 21.4] }),
  act(S, c) {
    const t = c.t;
    person(S, c, LUSTIG, { x: L0[0], y: 0, z: L0[2], expr: t < tNem ? "smile" : "wink", arms: t < tNem ? "hips" : "shrug", headTilt: t < tNem ? 0 : 6, swaps: [tNem] });
    popAt(S, c, "vendida2", 760, 380, (p) => fxBigStamp(p, "VENDIDA!"), -1, [TOWER.x + 2, 62, TOWER.z + 30], 78, 39, { rot: -0.12 });
    spark(S, c, tNem + 0.05, [L0[0] - 0.32, 1.85, L0[2] + 0.2], 0.28);
  },
});

// ================================================================ 1. Paris, 1925 / the café / the newspaper / the costly tower
const tParis = R(1, "paris"), t1925 = R(1, "1925"), tLustig1 = R(1, "lustig"), tJornal = R(1, "jornal"), tVelha = R(1, "velha"), tCara = R(1, "cara");
shot({
  name: "paris", set: "paris", light: "paris", a: C(1, 0), b: C(1, 2), sun: { az: 120, el: 34 },
  cam: (u) => keyCam([
    { t: 0, pos: [22, 64, 318], look: [0, 46, -170], fov: 46 },
    { t: 2.8, pos: [7, 30, 258], look: [0, 40, -170], fov: 44 },
  ], u),
  dof: () => ({ cInf: 0.4, focus: [0, 40, -170] }),
  act(S, c) {
    const t = c.t;
    pop(S, this, c, "title" + (t > t1925 ? 2 : 1), 900, 300, (p) => fxTitle(p, "PARIS", t > t1925 ? "1925" : ""), tParis, 6, 2.5, 0.84, 0, 1.35, { dur: 0.18 });
  },
});
const LCAFE = [CAFE.x - 1.05, 0.16, CAFE.z - 0.8]; // Lustig on the street-side chair of the second table
shot({
  name: "cafe", set: "paris", light: "paris", a: C(1, 2), b: tJornal - 0.12, sun: { az: 70, el: 36 },
  cam: (u) => keyCam([
    { t: 0, pos: [4.0, 1.22, 115.3], look: [LCAFE[0], 1.08, LCAFE[2]], fov: 44 },
    { t: 1.5, pos: [4.35, 1.22, 115.7], look: [LCAFE[0], 1.1, LCAFE[2]], fov: 41 },
  ], u),
  dof: () => ({ cInf: 1.6, focus: [LCAFE[0], 1.0, LCAFE[2]] }),
  act(S, c) {
    person(S, c, LUSTIG, { x: LCAFE[0], y: LCAFE[1], z: LCAFE[2], mode: "sit", expr: "neutral", look: -0.4 });
    const P = lerp3(LCAFE, [4.2, 1.22, 115.5], 0.14);
    S.cast.fx({ key: "paperHeld", cw: 720, ch: 960, draw: (p) => fxJournal(p, 0), x: P[0], y: 0.74, z: P[2], w: 0.46, h: 0.61, kind: "lit" });
    pop(S, this, c, "nameLustig", 900, 240, (p) => fxName(p, "VICTOR LUSTIG", "golpista"), tLustig1, 1.0, 0.42, 0.112, 0, 0.21, { dur: 0.15 });
  },
});
shot({
  name: "jornal", set: "mesa", light: "room", a: tJornal - 0.12, b: C(1, 3), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.04, 1.72, 0.42], look: [0, 0, -0.06], fov: 42 },
    { t: 1.6, pos: [0.02, 1.18, 0.0], look: [0, 0, -0.25], fov: 40 },
  ], u),
  dof: () => ({ cInf: 0.8, focus: [0, 0, -0.2] }),
  act(S, c) {
    const k = clamp01((c.t - tVelha) / 0.25);
    flat(S, "journalDesk" + Math.round(k * 4), 720, 960, (p) => fxJournal(p, k), 0, 0.012, 0, 0.9, 1.2, 0.04);
  },
});
shot({
  name: "cara", set: "paris", light: "paris", a: C(1, 3), b: C(2, 0), sun: { az: 140, el: 40 },
  cam: (u) => keyCam([
    { t: 0, pos: [12, 1.6, -96], look: [0, 40, -170], fov: 54 },
    { t: 1.9, pos: [10.5, 2.2, -100], look: [0, 44, -170], fov: 52 },
  ], u),
  dof: () => ({ cInf: 0.4, focus: [0, 40, -170] }),
  act(S, c) {
    const t = c.t;
    for (let i = 0; i < 14; i++) { // banknotes flutter out of the tower, toward and past the camera
      const t0 = tCara - 0.1 + i * 0.05, k = (t - t0) / 1.4;
      if (k < 0 || k > 1) continue;
      const a = rnd(i, 3) * Math.PI * 2, P0 = [TOWER.x + Math.cos(a) * 10, 32 + rnd(i, 5) * 14, TOWER.z + 6];
      const P1 = [P0[0] + (rnd(i, 7) - 0.5) * 70, P0[1] + 10 + rnd(i, 9) * 30, TOWER.z + 60 + rnd(i, 11) * 30];
      const P = lerp3(P0, P1, easeOut(k));
      S.cast.fx({ key: "bill" + (i % 3), cw: 300, ch: 150, draw: (p) => fxBill(p), x: P[0], y: P[1], z: P[2], w: 6, h: 3, rot: Math.sin(t * 6 + i) * 0.6 });
    }
  },
});

// ================================================================ 2. the idea
const tIdeia = R(2, "ideia");
shot({
  name: "ideia", set: "paris", light: "paris", a: C(2, 0), b: C(3, 0), sun: { az: 70, el: 36 },
  cam: (u) => keyCam([
    { t: 0, pos: [4.55, 1.22, 115.9], look: [LCAFE[0], 1.22, LCAFE[2]], fov: 42 },
    { t: 1.4, pos: [4.75, 1.24, 116.2], look: [LCAFE[0], 1.25, LCAFE[2]], fov: 39 },
  ], u),
  dof: () => ({ cInf: 2.4, focus: [LCAFE[0], 1.2, LCAFE[2]] }),
  act(S, c) {
    const t = c.t, down = easeOut((t - (tIdeia - 0.45)) / 0.3);
    person(S, c, LUSTIG, { x: LCAFE[0], y: LCAFE[1], z: LCAFE[2], mode: "sit", expr: t < tIdeia ? "neutral" : "sly", swaps: [tIdeia] });
    const P = lerp3(LCAFE, [4.6, 1.2, 115.9], 0.16);
    S.cast.fx({ key: "paperHeld", cw: 720, ch: 960, draw: (p) => fxJournal(p, 0), x: P[0], y: lerp(1.12, 0.62, down), z: P[2], w: 0.5, h: 0.66, kind: "lit" });
    const kb = (t - tIdeia) / 0.16;
    if (kb > 0) { const P2 = inFront(this, c.u, 1.55, 0.02, 0.36); S.cast.fx({ key: "bulb", cw: 300, ch: 360, draw: (p) => fxBulb(p, 1), x: P2.x, y: P2.y, z: P2.z, w: 0.27 * (0.5 + 0.5 * easeOut(kb)), h: 0.32 * (0.5 + 0.5 * easeOut(kb)) }); }
  },
});

// ================================================================ 3. the forged letter / the visiting card
const tFals = R(3, "falsifica"), tPapeis = R(3, "papeis"), tVice = R(3, "vice-diretor");
shot({
  name: "falsifica", set: "mesa", light: "room", a: C(3, 0), b: C(3, 1), sun: { az: 140, el: 60 },
  cam(u) {
    const c = keyCam([{ t: 0, pos: [0.06, 1.62, 0.35], look: [0, 0, -0.04], fov: 42 }, { t: 1.8, pos: [0.04, 1.42, 0.28], look: [0, 0, 0.02], fov: 41 }], u);
    const sk = shake(u + this.a, tFals + 0.1, 0.02, 0.25); c.pos[1] += sk; return c;
  },
  dof: () => ({ cInf: 0.8, focus: [0, 0, 0] }),
  act(S, c) {
    const t = c.t, kS = clamp01((t - tFals) / 0.12), kG = clamp01((t - tPapeis) / 0.9);
    flat(S, "letter" + Math.round(kS * 6) + "_" + Math.round(kG * 12), 720, 960, (p) => fxLetter(p, kS, kG), 0, 0.012, 0, 0.9, 1.2, -0.03);
  },
});
shot({
  name: "vice", set: "salao", light: "roomW", a: C(3, 1), b: C(4, 0), sun: { az: 60, el: 40 },
  cam: (u) => keyCam([
    { t: 0, pos: [-0.35, 1.45, 2.9], look: [-1.0, 1.42, 0.5], fov: 44 },
    { t: 2.8, pos: [-0.55, 1.48, 2.3], look: [-1.0, 1.45, 0.5], fov: 41 },
  ], u),
  dof: () => ({ cInf: 2.0, focus: [-1.0, 1.4, 0.5] }),
  act(S, c) {
    const t = c.t;
    person(S, c, LUSTIG, { x: -1.0, y: 0, z: 0.5, expr: t < tVice ? "smile" : "proud", arms: "hips", swaps: [tVice] });
    pop(S, this, c, "visit", 800, 440, (p) => fxCard(p), tVice, 2.0, 0.62, 0.34, 0.24, 0.3, { dur: 0.15, rot: 0.06 });
  },
});

// ================================================================ 4. the dealers arrive / the secret meeting
const tSucat = R(4, "sucateiros"), tSecreta = R(4, "secreta"), tLuxo = R(4, "luxo");
const DOOR_Z = HOTEL.z, WALK_X = -7.4;
shot({
  name: "chegam", set: "paris", light: "paris", a: C(4, 0), b: tSecreta - 0.42, sun: { az: 60, el: 40 },
  cam: (u) => keyCam([
    { t: 0, pos: [5.6, 1.7, 167.2], look: [-7.4, 2.1, 172.6], fov: 48 },
    { t: 2.5, pos: [4.6, 1.65, 167.8], look: [-7.4, 2.0, 172.9], fov: 46 },
  ], u),
  dof: () => ({ cInf: 1.0, focus: [WALK_X, 1.3, 174] }),
  act(S, c) {
    const t = c.t;
    [D1, POISSON, D2, D3, D4].forEach((P, i) => {
      const t0 = C(4, 0) + 0.05 + i * 0.27, z = lerp(166.0, DOOR_Z - 0.2, clamp01((t - t0) / 1.9));
      if (t < t0 - 0.05) return;
      if (z > DOOR_Z - 0.5) return; // gone in through the door
      person(S, c, P, { x: WALK_X, y: 0.16, z, view: "side", dir: [0, 1], mode: "stroll", phase: (t - t0) * 1.6, expr: i === 1 ? "smile" : "neutral" });
    });
  },
});
const SEATS = [-1.6, -0.8, 0, 0.8, 1.6], SZ = -2.45, LHEAD = [-2.75, 0, -1.55];
const SY = 0.22; // seat lift: the faces clear the table top
const seated = (S, c, list, exprs, o = {}) => list.forEach((P, i) => { if (P) person(S, c, P, { x: SEATS[i], y: SY, z: SZ, mode: "sit", expr: exprs[i] ?? "neutral", ...(o[i] ?? {}) }); });
const MEET1 = [D1, D2, D3, POISSON, D4];
const plan = (S, kTag, kScrap) => S.cast.fx({ key: "plan" + Math.round(kTag * 8) + "_" + Math.round(kScrap * 10), cw: 720, ch: 980, draw: (p) => fxPlan(p, kTag, kScrap), x: EASEL.x, y: EASEL.y, z: EASEL.z, w: EASEL.w, h: EASEL.h, face: 0, kind: "lit" });
shot({
  name: "secreta", set: "salao", light: "roomW", a: tSecreta - 0.42, b: C(5, 0), sun: { az: 40, el: 45 },
  cam: (u) => keyCam([
    { t: 0, pos: [-1.0, 3.8, 4.6], look: [-1.2, 2.6, -1.6], fov: 56 },
    { t: 1.4, pos: [-1.2, 1.62, 4.3], look: [-1.15, 1.3, -1.8], fov: 56 },
    { t: 2.5, pos: [-1.45, 1.56, 3.55], look: [-1.3, 1.3, -1.8], fov: 53 },
  ], u),
  dof: () => ({ cInf: 1.0, focus: [-0.3, 1.3, -1.9] }),
  act(S, c) {
    const t = c.t;
    seated(S, c, MEET1, ["neutral", "neutral", "neutral", "smile", "neutral"]);
    person(S, c, LUSTIG, { x: LHEAD[0], y: 0, z: LHEAD[2], expr: "sly", arms: t > tSecreta - 0.05 && t < tSecreta + 1.0 ? "whisperL" : "hips" });
    plan(S, 0, 0);
    spark(S, c, tLuxo, [0.45, 3.85, -1.3], 0.35); spark(S, c, tLuxo + 0.18, [-0.4, 3.75, -1.6], 0.25);
  },
});

// ================================================================ 5. the plan for sale / as scrap
const tVender = R(5, "vender"), tSucata = R(5, "sucata"), tRecado = R(5, "recado");
shot({
  name: "recado", set: "salao", light: "roomW", a: C(5, 0), b: C(5, 2), sun: { az: 40, el: 45 },
  cam: (u) => keyCam([
    { t: 0, pos: [-1.0, 1.55, 1.6], look: [-2.75, 1.55, -1.9], fov: 46 },
    { t: 2.8, pos: [-1.35, 1.55, 1.05], look: [-2.85, 1.6, -1.95], fov: 43 },
  ], u),
  dof: () => ({ cInf: 1.6, focus: [-2.6, 1.5, -1.8] }),
  act(S, c) {
    const t = c.t, kTag = clamp01((t - tVender) / 0.22);
    person(S, c, LUSTIG, { x: LHEAD[0] + 0.25, y: 0, z: LHEAD[2], expr: t < tVender ? "smile" : "grin", arms: "pointL", pointAng: 0.5, swaps: [tVender] });
    plan(S, kTag, 0);
    seated(S, c, [D1, D2, null, null, null], ["neutral", "neutral"]);
  },
});
shot({
  name: "sucata", set: "salao", light: "roomW", a: C(5, 2), b: C(6, 0), sun: { az: 40, el: 45 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.0, 1.3, 1.7], look: [0.0, 1.22, -2.45], fov: 46 },
    { t: 1.2, pos: [0.05, 1.3, 1.45], look: [0.0, 1.22, -2.45], fov: 45 },
  ], u),
  dof: () => ({ cInf: 1.4, focus: [0, 1.25, SZ] }),
  act(S, c) {
    const t = c.t, sh = t > tSucata;
    seated(S, c, [null, D2, D3, POISSON, null], [null, sh ? "shock" : "neutral", sh ? "shock" : "neutral", sh ? "shock" : "smile"], { 1: { swaps: [tSucata] }, 2: { swaps: [tSucata] }, 3: { swaps: [tSucata] } });
    pop(S, this, c, "qmark", 220, 320, (p) => fxQ(p, "#f4cf3a"), tSucata + 0.05, 2.2, 0.26, 0.38, 0.0, 0.55, { dur: 0.14 });
  },
});

// ================================================================ 6. 7 000 tonnes / nobody may know
const tSete = R(6, "sete"), tFerro = R(6, "ferro"), tNing = R(6, "ninguem");
shot({
  name: "tons", set: "paris", light: "paris", a: C(6, 0), b: C(6, 1), sun: { az: 150, el: 38 },
  cam: (u) => keyCam([
    { t: 0, pos: [5, 1.1, -104], look: [0, 58, -170], fov: 56 },
    { t: 2.7, pos: [3.6, 1.0, -110], look: [0, 64, -170], fov: 54 },
  ], u),
  dof: () => ({ cInf: 0.4, focus: [0, 40, -170] }),
  act(S, c) {
    const t = c.t, k = clamp01((t - tSete) / (tFerro - tSete)), n = Math.round(7000 * easeOut(k) / 50) * 50;
    pop(S, this, c, "tons" + n, 900, 420, (p) => fxTons(p, n), tSete, 8, 3.9, 1.82, 0, 2.15, { dur: 0.16 });
  },
});
shot({
  name: "segredo", set: "salao", light: "roomW", a: C(6, 1), b: C(7, 0), sun: { az: 40, el: 45 },
  cam: (u) => keyCam([
    { t: 0, pos: [-2.2, 1.55, -0.2], look: [-2.75, 1.52, -1.55], fov: 40 },
    { t: 1.6, pos: [-2.35, 1.55, -0.38], look: [-2.75, 1.52, -1.55], fov: 38 },
  ], u),
  dof: () => ({ cInf: 2.6, focus: [-2.75, 1.5, -1.55] }),
  act(S, c) {
    person(S, c, LUSTIG, { x: LHEAD[0], y: 0, z: LHEAD[2], expr: "sly", arms: "whisperL", headTilt: -5 });
    pop(S, this, c, "psiu2", 500, 300, (p) => fxShh(p), tNing, 1.3, 0.36, 0.22, 0.17, 0.28, { dur: 0.14 });
  },
});

// ================================================================ 7. Poisson bites / gets suspicious
const tAndre = R(7, "andre"), tMorde = R(7, "morde"), tIsca = R(7, "isca"), tFica = R(7, "fica"), tDesc = R(7, "desconfiado");
const PX = SEATS[3];
shot({
  name: "poisson", set: "salao", light: "roomW", a: C(7, 0), b: C(7, 3), sun: { az: 40, el: 45 },
  cam: (u) => keyCam([
    { t: 0, pos: [-1.5, 1.32, 0.45], look: [-1.5, 1.26, SZ], fov: 42 },
    { t: 0.8, pos: [PX, 1.32, 0.2], look: [PX, 1.28, SZ], fov: 41 },
    { t: 2.6, pos: [PX + 0.02, 1.32, -0.05], look: [PX, 1.3, SZ], fov: 40 },
  ], u),
  dof: () => ({ cInf: 1.6, focus: [PX, 1.3, SZ] }),
  act(S, c) {
    const t = c.t;
    seated(S, c, MEET1, ["neutral", "neutral", "neutral", t < tIsca ? "smile" : "grin", "neutral"], { 3: { swaps: [tIsca] } });
    pop(S, this, c, "namePoisson", 900, 240, (p) => fxName(p, "ANDRÉ POISSON", "sucateiro"), tAndre, 0.9, 0.38, 0.1, 0, 0.2, { dur: 0.15, until: tMorde - 0.3 });
    const kh = (t - (tMorde - 0.25)) / 0.32;
    if (kh > 0) S.cast.fx({ key: "hook", cw: 300, ch: 600, draw: (p) => fxHook(p, Math.sin(t * 5)), x: PX + 0.26, y: lerp(2.7, 1.72, easeOut(kh)), z: SZ + 0.32, w: 0.26, h: 0.52 });
  },
});
shot({
  name: "desconf", set: "salao", light: "roomW", a: C(7, 3), b: C(8, 0), sun: { az: 40, el: 45 },
  cam: (u) => keyCam([
    { t: 0, pos: [PX + 0.08, 1.3, -1.0], look: [PX, 1.24, SZ], fov: 40 },
    { t: 1.6, pos: [PX + 0.04, 1.3, -1.2], look: [PX, 1.24, SZ], fov: 37 },
  ], u),
  dof: () => ({ cInf: 2.6, focus: [PX, 1.38, SZ] }),
  act(S, c) {
    const t = c.t;
    person(S, c, POISSON, { x: PX, y: SY, z: SZ, mode: "sit", expr: t < tFica ? "smile" : "suspicious", look: t > tFica ? 0.5 : 0, swaps: [tFica] });
    pop(S, this, c, "qmark2", 220, 320, (p) => fxQ(p, "#f4cf3a"), tDesc, 1.2, 0.14, 0.2, 0.22, 0.32, { dur: 0.14 });
  },
});

// ================================================================ 8. the master move: a bribe
const tMestre = R(8, "mestre"), tPropina1 = R(8, "propina");
shot({
  name: "mestre", set: "salao", light: "roomW", a: C(8, 0), b: C(8, 1), sun: { az: 40, el: 45 },
  cam: (u) => keyCam([
    { t: 0, pos: [-2.2, 1.25, -0.25], look: [-2.75, 1.5, -1.55], fov: 44 },
    { t: 2.8, pos: [-2.42, 1.32, -0.62], look: [-2.75, 1.5, -1.55], fov: 40 },
  ], u),
  dof: () => ({ cInf: 2.4, focus: [-2.75, 1.5, -1.55] }),
  act(S, c) {
    const t = c.t;
    person(S, c, LUSTIG, { x: LHEAD[0], y: 0, z: LHEAD[2], expr: t < tMestre ? "sly" : "wink", arms: t < tMestre ? "cross" : "hips", swaps: [tMestre] });
    spark(S, c, tMestre, [LHEAD[0] - 0.22, 1.72, LHEAD[2] + 0.25], 0.22);
  },
});
const LBRIBE = [PX - 0.62, 0, SZ - 0.35];
shot({
  name: "propina", set: "salao", light: "roomW", a: C(8, 1), b: C(9, 0), sun: { az: 40, el: 45 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.35, 1.35, 0.6], look: [0.4, 1.15, -1.9], fov: 44 },
    { t: 1.6, pos: [0.4, 1.32, 0.35], look: [0.42, 1.12, -1.9], fov: 42 },
  ], u),
  dof: () => ({ cInf: 1.6, focus: [0.4, 1.1, -1.9] }),
  act(S, c) {
    const t = c.t;
    person(S, c, LUSTIG, { x: LBRIBE[0], y: 0, z: LBRIBE[2], expr: "sly", arms: "whisperL", tilt: 6 });
    person(S, c, POISSON, { x: PX, y: SY, z: SZ, mode: "sit", expr: t < tPropina1 ? "suspicious" : "shock", swaps: [tPropina1] });
    const k = easeOut((t - (tPropina1 - 0.2)) / 0.4);
    flat(S, "envEmpty", 600, 420, (p) => fxEnvelope(p, 0), lerp(-0.6, 0.62, k), 0.862, -1.25, 0.42, 0.29, 0.15);
  },
});

// ================================================================ 9. convinced; he pays the tower... and the bribe
const tProvou = R(9, "isso"), tGov2 = R(9, "governo"), tPaga = R(9, "paga"), tPropina2 = R(9, "propina");
shot({
  name: "provou", set: "salao", light: "roomW", a: C(9, 0), b: C(9, 2), sun: { az: 40, el: 45 },
  cam: (u) => keyCam([
    { t: 0, pos: [PX - 0.05, 1.3, -0.95], look: [PX, 1.24, SZ], fov: 40 },
    { t: 3, pos: [PX - 0.02, 1.3, -1.2], look: [PX, 1.24, SZ], fov: 37 },
  ], u),
  dof: () => ({ cInf: 2.6, focus: [PX, 1.38, SZ] }),
  act(S, c) {
    const t = c.t, nod = t > tGov2 - 0.1 && t < tGov2 + 0.7 ? 7 * Math.sin((t - tGov2 + 0.1) * 12) : 0;
    person(S, c, POISSON, { x: PX, y: SY, z: SZ, mode: "sit", expr: t < tProvou ? "suspicious" : "relief_open", headTilt: nod, swaps: [tProvou] });
    pop(S, this, c, "check", 300, 300, (p) => fxCheck(p), tProvou + 0.25, 1.3, 0.24, 0.24, -0.3, 0.3, { dur: 0.15 });
  },
});
shot({
  name: "paga", set: "mesa", light: "room", a: C(9, 2), b: C(10, 0), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.02, 1.75, 0.55], look: [0, 0, -0.05], fov: 46 },
    { t: 2.3, pos: [0.0, 1.55, 0.45], look: [0, 0, -0.05], fov: 45 },
  ], u),
  dof: () => ({ cInf: 0.8, focus: [0, 0, 0] }),
  act(S, c) {
    const t = c.t, k1 = easeOut((t - (tPaga - 0.15)) / 0.4), k2 = easeOut((t - (tPropina2 - 0.18)) / 0.4);
    flat(S, "cash", 600, 360, (p) => fxCash(p), -0.08, 0.012, lerp(1.2, -0.22, k1), 0.7, 0.42, 0.08);
    if (t > tPropina2 - 0.2) flat(S, "envFull", 600, 420, (p) => fxEnvelope(p, 1), lerp(1.4, 0.22, k2), 0.02, lerp(0.9, 0.36, k2), 0.56, 0.39, -0.12);
  },
});

// ================================================================ 10. he runs off to Vienna
const tDinheiro = R(10, "dinheiro"), tViena = R(10, "viena"), T_MAP = tViena - 0.55;
shot({
  name: "foge", set: "paris", light: "paris", a: C(10, 0), b: T_MAP, sun: { az: 60, el: 38 },
  cam(u) { const z = lerp(181, 196, (u) / 1.6); return { pos: [4.6, 1.35, z - 0.6], look: [-3.0, 1.15, z + 0.4], fov: 46, roll: 0 }; },
  dof: (u) => ({ cInf: 1.4, focus: [-3.0, 1.1, lerp(181, 196, u / 1.6)] }),
  act(S, c) {
    const u = c.u, z = lerp(181, 196, u / 1.6) + 0.35;
    person(S, c, LUSTIG, { x: -3.0, y: 0.01, z, view: "side", dir: [0, 1], mode: "march", phase: u * 3.2, expr: "grin" });
    S.cast.fx({ key: "suitcash", cw: 600, ch: 360, draw: (p) => fxCash(p), x: -2.85, y: 0.62, z: z + 0.18, w: 0.5, h: 0.3, rot: Math.sin(u * 20) * 0.1 });
    for (let i = 0; i < 9; i++) { // banknotes trailing behind
      const t0 = i * 0.14, k = (u - t0) / 0.9; if (k < 0 || k > 1) continue;
      const zb = lerp(181, 196, t0 / 1.6) + 0.1, P = [-3.0 + (rnd(i, 2) - 0.5) * 0.6, 0.9 + 0.5 * Math.sin(k * 3) - 0.9 * k * k, zb - k * 0.4];
      S.cast.fx({ key: "bill" + (i % 3), cw: 300, ch: 150, draw: (p) => fxBill(p), x: P[0], y: Math.max(0.03, P[1]), z: P[2], w: 0.24, h: 0.12, rot: Math.sin(u * 9 + i) * 0.8 });
    }
  },
});
shot({
  name: "mapa", set: "mesa", light: "room", a: T_MAP, b: C(11, 0), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.0, 1.75, 0.45], look: [0, 0, -0.02], fov: 46 },
    { t: 1.2, pos: [0.03, 1.6, 0.4], look: [0.02, 0, 0.0], fov: 45 },
  ], u),
  dof: () => ({ cInf: 0.8, focus: [0, 0, 0] }),
  act(S, c) {
    const k = clamp01((c.t - (T_MAP + 0.08)) / (tViena + 0.1 - T_MAP));
    flat(S, "map" + Math.round(k * 40), 900, 700, (p) => fxEuroMap(p, k), 0, 0.012, 0, 1.28, 1.0, 0.02);
  },
});

// ================================================================ 11. Poisson: so ashamed he never goes to the police
const tVerg = R(11, "vergonha"), tPol1 = R(11, "policia");
const PT = [3.0, 0, -112];
shot({
  name: "vergonha", set: "paris", light: "paris", a: C(11, 0), b: C(11, 2), sun: { az: 130, el: 36 },
  cam: (u) => keyCam([
    { t: 0, pos: [4.1, 1.15, -107.4], look: [3.0, 1.7, -112], fov: 46 },
    { t: 2.3, pos: [3.8, 1.2, -108.3], look: [3.0, 1.72, -112], fov: 43 },
  ], u),
  dof: () => ({ cInf: 1.8, focus: [3.0, 1.3, -112] }),
  act(S, c) {
    const t = c.t;
    person(S, c, POISSON, { x: PT[0], y: 0.01, z: PT[2], expr: t < tVerg ? "neutral" : "nervous", headTilt: t < tVerg ? 0 : -8, look: t < tVerg ? 0.6 : 0, swaps: [tVerg] });
    const P = lerp3(PT, [4.1, 1.15, -107.4], 0.08);
    S.cast.fx({ key: "contract", cw: 720, ch: 960, draw: (p) => fxLetter(p, 1, 1), x: P[0] + 0.05, y: 0.95, z: P[2], w: 0.34, h: 0.45, kind: "lit", rot: -0.08 });
    if (t > tVerg) { const Pb = lerp3([PT[0], 1.42, PT[2]], [4.1, 1.15, -107.4], 0.06); S.cast.fx({ key: "blush", cw: 400, ch: 160, draw: (p) => fxBlush(p), x: Pb[0], y: 1.43, z: Pb[2], w: 0.34, h: 0.13 }); }
    const ks = (t - (tVerg + 0.2)) / 0.8;
    if (ks > 0 && ks < 1) S.cast.fx({ key: "sweat", cw: 120, ch: 180, draw: (p) => fxSweat(p), x: PT[0] + 0.24, y: 1.75 - 0.15 * ks, z: PT[2] + 0.1, w: 0.07, h: 0.1 });
  },
});
const PZ = (t) => lerp(208.5, 219, clamp01((t - C(11, 2)) / 1.6));
shot({
  name: "policia1", set: "paris", light: "paris", a: C(11, 2), b: C(12, 0), sun: { az: 80, el: 38 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.6, 1.7, 209.5], look: [9.0, 2.4, 214.2], fov: 52 },
    { t: 1.5, pos: [0.9, 1.65, 210.6], look: [9.0, 2.2, 215.2], fov: 50 },
  ], u),
  dof: () => ({ cInf: 1.0, focus: [7.6, 1.3, 214] }),
  act(S, c) {
    const t = c.t, z = PZ(t), shakeHead = t > tPol1 - 0.1 && t < tPol1 + 0.55;
    if (shakeHead) person(S, c, POISSON, { x: 7.4, y: 0.16, z, expr: "nervous", headTilt: 9 * Math.sin((t - tPol1) * 22) });
    else person(S, c, POISSON, { x: 7.4, y: 0.16, z, view: "side", dir: [0, 1], mode: "stroll", phase: t * 1.7, expr: "nervous" });
  },
});

// ================================================================ 12. a little later he is back... and sells it AGAIN
const tVolta = R(12, "volta"), tNovo = R(12, "novo");
shot({
  name: "volta", set: "paris", light: "paris", a: C(12, 0), b: C(12, 2), sun: { az: 60, el: 40 }, xf: 8,
  cam: (u) => keyCam([
    { t: 0, pos: [-1.6, 1.55, 171.2], look: [-7.2, 1.7, 177.2], fov: 46 },
    { t: 2.2, pos: [-2.2, 1.55, 172.2], look: [-7.2, 1.68, 177.0], fov: 43 },
  ], u),
  dof: () => ({ cInf: 1.6, focus: [-6.9, 1.4, 176.4] }),
  act(S, c) {
    const t = c.t, kin = easeOut((t - (tVolta - 0.9)) / 0.8), z = lerp(182.5, 176.4, kin);
    if (t > tVolta - 0.95) person(S, c, LUSTIG, { x: -6.9, y: 0.16, z, expr: t < tVolta ? "smile" : "wink", arms: t < tVolta ? "hips" : "wave2", wave: Math.sin(t * 8), swaps: [tVolta] });
    spark(S, c, tVolta + 0.05, [-6.6, 2.05, 176.0], 0.3);
  },
});
const MEET2 = [N1, N2, N3, N4, null];
shot({
  name: "denovo", set: "salao", light: "roomW", a: C(12, 2), b: C(13, 0), sun: { az: 40, el: 45 },
  cam(u) {
    const c = keyCam([{ t: 0, pos: [-1.0, 1.5, 2.9], look: [-1.7, 1.35, -1.8], fov: 50 }, { t: 1.9, pos: [-1.1, 1.5, 2.5], look: [-1.75, 1.36, -1.8], fov: 48 }], u);
    const sk = shake(u + this.a, tNovo + 0.08, 0.04, 0.3); c.pos[1] += sk; return c;
  },
  dof: () => ({ cInf: 1.2, focus: [-1.0, 1.3, -1.9] }),
  act(S, c) {
    const t = c.t;
    seated(S, c, MEET2, ["neutral", "smile", "neutral", "neutral"]);
    person(S, c, LUSTIG, { x: LHEAD[0] + 0.25, y: 0, z: LHEAD[2], expr: "grin", arms: "pointL", pointAng: 0.5 });
    plan(S, 1, 0);
    pop(S, this, c, "denovo", 760, 380, (p) => fxBigStamp(p, "DE NOVO!"), tNovo, 2.2, 1.25, 0.62, 0.05, 0.25, { slam: true, dur: 0.16, rot: -0.1 });
  },
});

// ================================================================ 13. someone calls the police; he escapes by a hair (the bowler stays behind)
const tPol2 = R(13, "policia"), tEscapa = R(13, "escapa"), tPouco = R(13, "pouco");
shot({
  name: "telefone", set: "salao", light: "roomW", a: C(13, 0), b: C(13, 2), sun: { az: 40, el: 45 },
  cam: (u) => keyCam([
    { t: 0, pos: [4.3, 1.5, -2.0], look: [6.05, 1.45, -4.1], fov: 44 },
    { t: 2, pos: [4.6, 1.5, -2.4], look: [6.05, 1.45, -4.1], fov: 41 },
  ], u),
  dof: () => ({ cInf: 2.0, focus: [6.0, 1.4, -4.0] }),
  act(S, c) {
    const t = c.t;
    person(S, c, N2, { x: 5.7, y: 0, z: -4.3, expr: t < tPol2 ? "suspicious" : "shout", arms: "whisperL", swaps: [tPol2] });
    if (t < tPol2 + 0.9) pop(S, this, c, "priii" + Math.round(t * 30) % 3, 600, 280, (p) => fxPriii(p, t), tPol2, 2.0, 0.9, 0.42, 0.1, 0.42, { dur: 0.12 });
  },
});
const RUN_X = (t) => lerp(-6.0, 5.5, clamp01((t - C(13, 2)) / 1.5));
shot({
  name: "fuga", set: "paris", light: "paris", a: C(13, 2), b: C(14, 0), sun: { az: 70, el: 38 },
  cam: (u) => keyCam([
    { t: 0, pos: [-0.9, 1.4, 171.4], look: [-1.8, 1.25, 177.0], fov: 48 },
    { t: 1.6, pos: [0.6, 1.4, 171.6], look: [1.0, 1.25, 177.0], fov: 48 },
  ], u),
  dof: () => ({ cInf: 1.0, focus: [0, 1.2, 176.5] }),
  act(S, c) {
    const t = c.t, x = RUN_X(t), lost = t > tEscapa;
    person(S, c, lost ? LUSTIG_NOHAT : LUSTIG, { x, y: 0.01, z: 176.3, view: "side", dir: [1, 0], mode: "march", phase: t * 3.4, expr: lost ? "shock" : "grin", swaps: [tEscapa] });
    const gx = lerp(-5.2, -1.1, easeOut((t - (tEscapa - 0.45)) / 0.4));
    person(S, c, GEND, { x: Math.min(gx, x - 0.55), y: 0.01, z: 176.6, view: "side", dir: [1, 0], mode: "march", phase: t * 3.0, expr: lost ? "angry" : "shout" });
    if (lost) { // the bowler pops off his head and ends up in the gendarme's hand
      const ky = easeOut((t - tEscapa) / 0.28), xLost = RUN_X(tEscapa), hx = lerp(xLost, Math.min(gx, x - 0.55) + 0.36, ky);
      S.cast.fx({ key: "bowlerHat", cw: 300, ch: 220, draw: (p) => fxBowler(p), x: hx, y: lerp(2.0, 1.22, ky) + 0.25 * Math.sin(ky * Math.PI), z: 176.2, w: 0.34, h: 0.25, rot: (1 - ky) * 2.2 + 0.2 * Math.sin(t * 9) });
    }
    person(S, c, GEND2, { x: lerp(-7.5, -3.6, clamp01((t - C(13, 2)) / 1.4)), y: 0.01, z: 177.2, view: "side", dir: [1, 0], mode: "march", phase: t * 3.0 + 0.3, expr: "shout" });
  },
});

// ================================================================ 14. years later: Alcatraz
const tAlca = R(14, "alcatraz");
shot({
  name: "ilha", set: "cela", light: "night", a: C(14, 0), b: C(14, 1), sun: { az: 140, el: 30 }, xf: 8,
  cam: (u) => keyCam([
    { t: 0, pos: [ISLAND.x - 70, 10, ISLAND.z + 175], look: [ISLAND.x + 12, 24, ISLAND.z], fov: 42 },
    { t: 1.0, pos: [ISLAND.x - 62, 11, ISLAND.z + 160], look: [ISLAND.x + 12, 24, ISLAND.z], fov: 41 },
  ], u),
  dof: () => ({ cInf: 0.3, focus: [ISLAND.x, 20, ISLAND.z] }),
  act(S, c) { S.beam.rotation.y = 0.9 - c.t * 1.4; S.door.position.x = 0.45; },
});
shot({
  name: "cela", set: "cela", light: "cell", a: C(14, 1), b: C(15, 0), sun: { az: 140, el: 50 },
  cam(u) {
    const c = keyCam([{ t: 0, pos: [0.3, 1.45, 3.7], look: [0.7, 1.05, -0.6], fov: 44 }, { t: 1.8, pos: [0.4, 1.42, 3.3], look: [0.75, 1.05, -0.6], fov: 42 }], u);
    const sk = shake(u + this.a, tAlca + 0.05, 0.03, 0.25); c.pos[1] += sk; return c;
  },
  dof: () => ({ cInf: 1.6, focus: [1.2, 1.0, -0.7] }),
  act(S, c) {
    const t = c.t, kd = easeIn((t - (tAlca - 0.3)) / 0.3);
    S.door.position.x = lerp(1.75, 0.45, kd);
    person(S, c, LUSTIG_P, { x: 1.25, y: 0, z: -0.72, mode: "sit", expr: t < tAlca ? "bored" : "sad", swaps: [tAlca] });
  },
});

// ================================================================ 15. the death certificate: "aprendiz de vendedor"
const tAprendiz = R(15, "aprendiz"), tVendedor = R(15, "vendedor"), tProf = R(15, "profissao");
shot({
  name: "certidao", set: "mesa", light: "room", a: C(15, 0), b: DURATION + 1, sun: { az: 140, el: 60 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.0, 1.45, -0.2], look: [0, 0, -0.38], fov: 44 },
    { t: tProf - C(15, 0), pos: [0.0, 1.42, -0.12], look: [-0.02, 0, -0.3], fov: 44 },
    { t: tProf + 1.0 - C(15, 0), pos: [-0.06, 1.3, 0.42], look: [-0.07, 0, 0.17], fov: 48 },
    { t: tVendedor + 0.12 - C(15, 0), pos: [-0.06, 1.26, 0.42], look: [-0.07, 0, 0.18], fov: 47 },
    { t: tVendedor + 0.75 - C(15, 0), pos: [0.06, 1.95, 0.8], look: [0.04, 0, 0.02], fov: 54 },
  ], u),
  dof: () => ({ cInf: 0.8, focus: [0, 0, 0.05] }),
  act(S, c) {
    const t = c.t, k = clamp01((t - tAprendiz) / (tVendedor + 0.2 - tAprendiz)), kr = clamp01((t - (tVendedor + 0.02)) / 0.4);
    flat(S, "cert" + Math.round(k * 19) + "_" + Math.round(kr * 10), 720, 1000, (p) => fxCert(p, k, kr), 0, 0.012, 0, 0.86, 1.2, 0);
    flat(S, "souvenir", 600, 800, (p) => fxSouvenir(p), 0.58, 0.014, 0.3, 0.36, 0.48, -0.18);
    flat(S, "bowlerDesk", 300, 220, (p) => fxBowler(p), -0.6, 0.014, -0.55, 0.38, 0.28, 0.3);
  },
});

// ---------------- sound cues (seconds), read by the audio build from window.TIMELINE.cues ----------------
export const CUES = {
  psiu: 0.12, esse: tEsse - 0.14, vend: tVend, nem: tNem, paris: tParis, y1925: t1925, lustig: tLustig1, jornal: tJornal, velha: tVelha, cara: tCara,
  ideia: tIdeia, fals: tFals, papeis: tPapeis, vice: tVice, sucat: tSucat, secreta: tSecreta, luxo: tLuxo, recado: tRecado, vender: tVender, sucata: tSucata,
  sete: tSete, ferro: tFerro, ning: tNing, andre: tAndre, morde: tMorde, isca: tIsca, desc: tDesc, mestre: tMestre, propina1: tPropina1,
  provou: tProvou + 0.25, gov2: tGov2, paga: tPaga, propina2: tPropina2, dinheiro: tDinheiro, viena: tViena, verg: tVerg, pol1: tPol1, volta: tVolta,
  novo: tNovo, pol2: tPol2, escapa: tEscapa, pouco: tPouco, alca: tAlca, aprendiz: tAprendiz, vendedor: tVendedor,
  cuts: SHOTS.map((s) => s.a), sets: SHOTS.map((s) => s.set), names: SHOTS.map((s) => s.name),
  starts: Object.fromEntries(SHOTS.map((s) => [s.name, s.a])),
};

// ---------------- timeline helpers ----------------
for (const s of SHOTS) { s.fa = Math.round(s.a * FPS); s.fb = Math.min(TOTAL, Math.round(s.b * FPS)); s.dur = s.b - s.a; }
SHOTS[SHOTS.length - 1].fb = TOTAL;
export const FLASH_AT = tVend;
export const shotAt = (f) => SHOTS.find((s) => f >= s.fa && f < s.fb) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f) => {
  const s = shotAt(f), i = SHOTS.indexOf(s);
  if (s.xf && i > 0 && f < s.fa + s.xf) return [{ shot: SHOTS[i - 1], alpha: 1 }, { shot: s, alpha: (f - s.fa + 1) / (s.xf + 1) }];
  return [{ shot: s, alpha: 1 }];
};
/** a short white flash when VENDIDA slams onto the tower */
export const flashAt = (f) => { const d = f - Math.round((tVend + 0.02) * FPS); return d >= 0 && d < 4 ? [0.55, 0.32, 0.16, 0.06][d] : 0; };
export { V, LINES, W, person, keyCam, inFront };
