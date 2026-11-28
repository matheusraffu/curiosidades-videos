// Shot plan for "A taça do tri foi roubada", timed to timing.js (narration 66.5 s, 14 lines).
// Lines: 0 hook (the thief with the trophy + psiu, whip back + ROUBADA on the empty case), 1 not the first time (1966 front
// page), 2 London 1966 / it vanishes from an exhibition, 3 ransom / not found, 4 a week later: a dog, Pickles, 5 imagine YOU
// walking your dog... it finds the World Cup, 6 1970: tri, forever, 7 forever lasted 13 years, 8 December 1983: the break-in,
// the guard, the cup taken, 9 no dog this time, 10 never seen again / melted?, 11 a replica, 12 a dog took a week, we are still
// looking, 13 and you? comment.
// Every reaction lands 2 frames before its word; cameras glide on smootherstep keys; cuts between places dissolve (3 frames).
import * as THREE from "three";
import { DURATION, PHRASES } from "./timing.js";
import { fxZzz, fxRimet, fxGlass, fxDog, fxPackage, fxNewsS, fxMagnifier, fxMedal, fxCrucible, fxFlagBR, fxRansom, fxComment, fxName, fxShh, fxBigStamp,
  fxTitle, fxSpark, fxQ, fxCal, fxYear, fxRibbon, fxConfetti, fxPoof } from "./src/toonx.js";
import { lidAt } from "./cast.js";
import { PEDS, PEDL } from "./world.js";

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

// ---------------- cast helpers ----------------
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

// ---------------- props ----------------
const TROPHY = (S, key, x, y, z, w = 0.42, o = {}) => S.cast.fx({ key, cw: 360, ch: 560, draw: (p) => fxRimet(p, o.glow ?? 0), x, y, z, w, h: w * 1.556, face: o.face, rot: o.rot ?? 0, kind: o.kind ?? "lit" });
const CASE = (S, x, z, lift = 0) => S.cast.fx({ key: "caseGlass", cw: 620, ch: 860, draw: (p) => fxGlass(p), x, y: 1.5 + lift, z: z + 0.3, w: 0.66, h: 0.9, face: 0, kind: "soft" });
const DOG = (S, key, x, z, w = 0.85, wag = 0, sniff = 0, o = {}) => S.cast.fx({ key: key + Math.round(wag * 8) + "_" + Math.round(sniff * 4), cw: 420, ch: 320, draw: (p) => fxDog(p, wag, sniff), x, y: (w * 0.762) / 2 + (o.y ?? 0), z, w, h: w * 0.762, face: "yaw", kind: "lit", rot: o.rot ?? 0 });
const room = (S, o = {}) => { S.ped.visible = o.ped ?? true; };

// ---------------- cast ----------------
const THIEF = { o: { jacket: "#24242c", pants: "#1e1e24", boots: "#141418", hat: "cap", cap: "#141418", hair: "#1e1410", skin: "#d9a07c", moustache: "#1e1410", buttons: "#3a3a44" }, seed: 141 };
const THIEF2 = { o: { jacket: "#2c2a34", pants: "#1e1e24", boots: "#141418", hat: "cap", cap: "#2a1e18", hair: "#3a2a1e", skin: "#e2ad86", buttons: "#3a3a44", build: "stout" }, seed: 147 };
const VIGIA = { o: { jacket: "#3a4a6a", pants: "#2a3450", boots: "#16171b", hat: "cap", cap: "#2a3450", hair: "#5a4030", skin: "#c99067", buttons: "#e6c35a", moustache: "#5a4030", build: "stout" }, seed: 151 };
const INSP = { o: { jacket: "#4a4640", pants: "#3a3630", boots: "#1e1e22", hat: "bowler", hatCol: "#2b2731", hair: "#3a2a20", skin: "#f0c9a4", moustache: "#3a2a20", tie: "#8a2a2a", build: "stout", buttons: "#d9d4cc" }, seed: 111 };
const BR = { shirt: "#f4d23a", shorts: "#1f4fb0", socks: "#f4f1ea", numCol: "#1f8a3a", collar: "#1f8a3a" };
const player = (num, hair, skin, seed, extra = {}) => ({ o: { jacket: BR.shirt, pants: BR.shorts, boots: "#1e1e22", hat: "hair", hair, skin, kit: { ...BR, num }, ...extra }, seed });
const CAPT = player(4, "#1e1410", "#8d5a3b", 161, { build: "stout" });
const PLAYERS = [player(10, "#1e1410", "#a06a46", 163), player(7, "#2b1d16", "#c99067", 165), player(5, "#1e1410", "#7a4a30", 167), player(11, "#3a2a1e", "#e2ad86", 169)];
const fan = (jacket, hat, hair, skin, seed, extra = {}) => ({ o: { jacket, pants: "#2a3a5a", boots: "#2a2a30", hat, cap: extra.cap ?? "#1f8a3a", hair, skin, buttons: jacket, ...extra }, seed });
const FANS = [fan("#f4d23a", "hair", "#2b1d16", "#c99067", 171), fan("#1f9a4a", "cap", "#1e1410", "#8d5a3b", 173, { cap: "#f4d23a" }), fan("#f4d23a", "hair", "#c98a4a", "#f0c9a4", 175),
  fan("#2a5fc0", "hair", "#1e1410", "#a06a46", 177), fan("#1f9a4a", "hair", "#5a3a2a", "#e2ad86", 179), fan("#f4d23a", "cap", "#2b1d16", "#7a4a30", 181, { cap: "#2a5fc0" })];
const dealer = (jacket, hat, hair, skin, seed, extra = {}) => ({ o: { jacket, pants: "#2e2c34", boots: "#1e1e22", hat, hair, skin, buttons: "#d9d4cc", ...extra }, seed });
const lady = (dress, hair, skin, seed) => ({ o: { jacket: dress, dress, pants: "#2e2c34", boots: "#3a2a24", hat: "bonnet", hair, skin, buttons: "#f4efe2" }, seed });
const VIS = [dealer("#2f4a6a", "bowler", "#2b1d16", "#e2ad86", 71, { hatCol: "#1f2a3a", tie: "#e6c35a" }), lady("#8a3a5a", "#5a3a2a", "#f0c9a4", 73),
  dealer("#7a3a3a", "hair", "#3a2a1e", "#b07a52", 75, { tie: "#f4efe2", build: "stout", moustache: "#3a2a1e" }), lady("#3a5a8a", "#c98a4a", "#e9c09c", 81),
  dealer("#4a6a5a", "tophat", "#c9c4bc", "#f0c9a4", 79, { tie: "#a8242c" })];
export const CAST = { THIEF, CAPT };

export const SHOTS = [];
const shot = (o) => { o.id = SHOTS.length + 1; SHOTS.push(o); return o; };

// ================================================================ 0. HOOK: the thief, the trophy, ROUBADA on the empty case
const tA = W(0, "a"), tRoubada = R(0, "roubada"), tTaca0 = R(0, "taça");
const TH0 = [PEDS.x - 0.75, 0, PEDS.z + 0.75];
shot({
  name: "hookA", set: "salao", light: "cell", a: 0, b: tA - 0.14, sun: { az: 200, el: 35 },
  cam: (u) => keyCam([
    { t: 0, pos: [TH0[0] + 0.1, 1.5, TH0[2] + 2.05], look: [TH0[0] + 0.05, 1.4, TH0[2]], fov: 40, roll: 0.04 },
    { t: 1.2, pos: [TH0[0] + 0.1, 1.5, TH0[2] + 1.85], look: [TH0[0] + 0.05, 1.41, TH0[2]], fov: 39, roll: 0.02 },
  ], u),
  dof: () => ({ cInf: 2.4, focus: [TH0[0], 1.4, TH0[2]] }),
  act(S, c) {
    room(S);
    person(S, c, THIEF, { x: TH0[0], y: 0, z: TH0[2], expr: "sly", arms: "whisperL", headTilt: 4, lid: 0 });
    const P = near(this, c.u, [TH0[0] + 0.02, 0.92, TH0[2]], 0.22);
    TROPHY(S, "trophyHeld", P.x, P.y, P.z, 0.46, { glow: 0.5 + 0.5 * Math.sin(c.t * 6), rot: -0.06 });
    pop(S, this, c, "psiuA", 500, 300, (p) => fxShh(p), 0.12, 1.2, 0.3, 0.18, 0.08, 0.36, { dur: 0.14 });
  },
});
const T_B = C(1, 0);
shot({
  name: "hookB", set: "salao", light: "cell", a: tA - 0.14, b: T_B, sun: { az: 200, el: 35 },
  cam(u) {
    const c = keyCam([
      { t: 0, pos: [TH0[0] + 0.1, 1.5, TH0[2] + 1.85], look: [TH0[0] + 0.05, 1.41, TH0[2]], fov: 40 },
      { t: 0.42, pos: [PEDS.x - 1.0, 1.6, PEDS.z + 4.3], look: [PEDS.x - 0.35, 1.38, PEDS.z], fov: 48 },
      { t: 2.8, pos: [PEDS.x - 0.95, 1.6, PEDS.z + 3.85], look: [PEDS.x - 0.35, 1.39, PEDS.z], fov: 46 },
    ], u);
    const sk = shake(u + this.a, tRoubada + 0.12, 0.06, 0.3); c.pos[1] += sk; return c;
  },
  dof: () => ({ cInf: 1.0, focus: [PEDS.x, 1.3, PEDS.z] }),
  act(S, c) {
    const t = c.t;
    room(S);
    CASE(S, PEDS.x, PEDS.z);
    person(S, c, THIEF, { x: TH0[0], y: 0, z: TH0[2], expr: t < tRoubada ? "sly" : "grin", arms: t < tRoubada - 0.3 ? "whisperL" : "hips", swaps: [tRoubada] });
    const P = near(this, c.u, [TH0[0] + 0.02, 0.92, TH0[2]], 0.22);
    TROPHY(S, "trophyHeld", P.x, P.y, P.z, 0.46, { glow: 0.5, rot: -0.06 });
    // red (yellow vanished on the cream wall), camera-anchored above the thief's head and inside the frame (it used to run off the right edge)
    pop(S, this, c, "roubada", 760, 380, (p) => fxBigStamp(p, "ROUBADA!"), tRoubada, 1.2, 0.5, 0.25, 0, 0.3, { slam: true, dur: 0.18, rot: -0.12 });
    spark(S, c, tTaca0 + 0.1, [PEDS.x - 0.2, 1.95, PEDS.z + 0.5], 0.3);
  },
});

// ================================================================ 1. not the first time (1966 front page)
const tPrim = R(1, "primeira"), tSumiu = R(1, "sumiu");
const deskCam = (keys) => (u) => keyCam(keys, u);
shot({
  name: "primeira", set: "mesa", light: "room", a: T_B, b: C(2, 0), sun: { az: 140, el: 60 },
  cam: deskCam([{ t: 0, pos: [0.04, 1.85, 0.5], look: [0, 0, -0.05], fov: 46 }, { t: 2.4, pos: [0.02, 1.62, 0.4], look: [0, 0, -0.05], fov: 45 }]),
  dof: () => ({ cInf: 0.8, focus: [0, 0, 0] }),
  act(S, c) {
    const k = easeOut((c.t - (T_B + 0.1)) / 0.32);
    flat(S, "news0", 720, 960, (p) => fxNewsS(p, 0), lerp(0.9, 0, k), 0.012 + (1 - k) * 0.6, lerp(-0.5, 0, k), 0.86, 1.15, 0.06 + (1 - k) * 2.4);
    pop(S, this, c, "qPrim", 220, 320, (p) => fxQ(p, "#f4cf3a"), tSumiu, 1.2, 0.2, 0.29, 0.24, 0.3, { dur: 0.14 });
  },
});

// ================================================================ 2. London 1966: it vanishes from an exhibition
const tLondres = R(2, "londres"), t1966 = R(2, "1966"), tMeses = R(2, "meses"), tDesap = R(2, "desaparece");
shot({
  name: "londres", set: "paris", light: "paris", a: C(2, 0), b: C(2, 2), sun: { az: 300, el: 30 },
  cam: (u) => keyCam([{ t: 0, pos: [-2.5, 9, 92], look: [1.0, 6, 200], fov: 50 }, { t: 3, pos: [-1.8, 6.5, 100], look: [1.0, 5, 200], fov: 48 }], u),
  dof: () => ({ cInf: 0.5, focus: [0, 5, 160] }),
  act(S, c) {
    const t = c.t;
    pop(S, this, c, "titleL" + (t > t1966 ? 2 : 1), 900, 300, (p) => fxTitle(p, "LONDRES", t > t1966 ? "1966" : ""), tLondres, 3, 1.25, 0.42, 0, 0.62, { dur: 0.18 });
  },
});
const EXPO = { x: PEDL.x, z: PEDL.z };
shot({
  name: "expo", set: "louvre", light: "roomW", a: C(2, 2), b: C(3, 0), sun: { az: 140, el: 30 },
  cam: (u) => keyCam([{ t: 0, pos: [0.3, 1.6, 1.5], look: [0, 1.4, EXPO.z], fov: 46 }, { t: 4, pos: [0.25, 1.58, 0.9], look: [0, 1.42, EXPO.z], fov: 44 }], u),
  dof: () => ({ cInf: 1.2, focus: [0, 1.4, EXPO.z] }),
  act(S, c) {
    const t = c.t, gone = t > tDesap + 0.25;
    room(S); S.rope.visible = false; S.lid.rotation.x = 0; S.door.leaf.rotation.y = 0;
    if (!gone) TROPHY(S, "trophyExpo", EXPO.x, 1.06 + 0.33, EXPO.z, 0.42, { glow: 0.4 });
    S.cast.fx({ key: "caseExpo", cw: 620, ch: 860, draw: (p) => fxGlass(p), x: EXPO.x, y: 1.5, z: EXPO.z + 0.3, w: 0.66, h: 0.9, face: 0, kind: "soft" });
    const kp = (t - (tDesap + 0.1)) / 0.5;
    if (kp > 0 && kp < 1) S.cast.fx({ key: "poof" + Math.round(kp * 10), cw: 300, ch: 300, draw: (p) => fxPoof(p, kp), x: EXPO.x, y: 1.4, z: EXPO.z + 0.45, w: 0.9, h: 0.9 });
    [[-0.85, -3.3], [0.8, -3.2], [-0.62, -1.2], [0.66, -1.3]].forEach(([x, z], i) => person(S, c, VIS[i], { x, y: 0, z, expr: gone ? "shock" : (i % 2 ? "smile" : "neutral"), swaps: [tDesap + 0.25] }));
    if (gone) popAt(S, c, "qExpo", 220, 320, (p) => fxQ(p, "#f4cf3a"), tDesap + 0.35, [EXPO.x, 1.7, EXPO.z + 0.4], 0.3, 0.42, { dur: 0.14 });
  },
});

// ================================================================ 3. a ransom note / the cup does not turn up
const tResg = R(3, "resgate"), tAparece = R(3, "aparece");
shot({
  name: "resgate", set: "mesa", light: "room", a: C(3, 0), b: C(3, 1), sun: { az: 140, el: 60 },
  cam: deskCam([{ t: 0, pos: [0.0, 1.6, 0.42], look: [0, 0, -0.02], fov: 46 }, { t: 2.2, pos: [0.02, 1.42, 0.36], look: [0, 0, -0.02], fov: 45 }]),
  dof: () => ({ cInf: 0.8, focus: [0, 0, 0] }),
  act(S, c) {
    const k = easeOut((c.t - (C(3, 0) + 0.05)) / 0.3);
    flat(S, "ransom", 720, 520, (p) => fxRansom(p), lerp(-0.8, 0, k), 0.012, lerp(0.4, 0, k), 0.82, 0.59, -0.05 + (1 - k) * 1.5);
    const kc = easeOut((c.t - (tResg - 0.1)) / 0.3);
    if (c.t > tResg - 0.1) flat(S, "magnif", 300, 300, (p) => fxMagnifier(p), lerp(0.9, 0.25, kc), 0.03, lerp(0.5, 0.1, kc), 0.42, 0.42, 0.3);
  },
});
const SRCH = [3.0, 0.16, 200];
shot({
  name: "naoaparece", set: "paris", light: "paris", a: C(3, 1), b: C(4, 0), sun: { az: 300, el: 30 },
  cam: (u) => keyCam([{ t: 0, pos: [0.4, 1.5, 196.8], look: [3.0, 1.45, 200], fov: 46 }, { t: 1.8, pos: [0.6, 1.5, 197.2], look: [3.0, 1.45, 200], fov: 45 }], u),
  dof: () => ({ cInf: 1.2, focus: [3.0, 1.4, 200] }),
  act(S, c) {
    const t = c.t, sh = t > tAparece;
    person(S, c, INSP, { x: SRCH[0], y: SRCH[1], z: SRCH[2], expr: sh ? "confused" : "suspicious", arms: sh ? "shrug" : "raiseL", look: Math.sin(t * 3) * 0.6, swaps: [tAparece] });
    if (!sh) { const P = near(this, c.u, [SRCH[0] - 0.42, 1.25, SRCH[2]], 0.2); S.cast.fx({ key: "magHeld", cw: 300, ch: 300, draw: (p) => fxMagnifier(p), x: P.x, y: P.y, z: P.z, w: 0.36, h: 0.36, rot: Math.sin(t * 4) * 0.2, kind: "lit" }); }
    popAt(S, c, "qInsp", 220, 320, (p) => fxQ(p, "#f4cf3a"), tAparece + 0.05, [SRCH[0] + 0.05, 2.25, SRCH[2]], 0.26, 0.38, { dur: 0.14 });
  },
});

// ================================================================ 4. a week later: guess who finds it? A dog. Pickles.
const tSem = R(4, "semana"), tAdiv = R(4, "adivinha"), tCach4 = R(4, "cachorro"), tPickles = R(4, "pickles");
shot({
  name: "semana", set: "paris", light: "paris", a: C(4, 0), b: C(4, 2), sun: { az: 150, el: 35 },
  cam: (u) => keyCam([{ t: 0, pos: [-1.4, 1.55, 228], look: [3.2, 1.2, 233], fov: 48 }, { t: 3.2, pos: [-1.1, 1.5, 228.6], look: [3.2, 1.15, 233], fov: 46 }], u),
  dof: () => ({ cInf: 1.0, focus: [3.2, 1.0, 233] }),
  act(S, c) {
    const t = c.t, k = clamp01((t - (C(4, 0) + 0.1)) / 1.0), day = 20 + Math.min(7, Math.floor(8 * k));
    pop(S, this, c, "calM" + day, 400, 460, (p) => fxCal(p, "MARÇO 1966", String(day), day === 27 ? "1 SEMANA" : ""), C(4, 0) + 0.05, 1.7, 0.42, 0.48, -0.16, 0.3, { dur: 0.15 });
    pop(S, this, c, "qAdiv", 220, 320, (p) => fxQ(p, "#f4cf3a"), tAdiv + 0.2, 1.5, 0.3, 0.44, 0.12, -0.05, { dur: 0.14 });
    S.cast.fx({ key: "pkgStreet", cw: 400, ch: 300, draw: (p) => fxPackage(p, 0), x: 3.4, y: 0.16 + 0.17, z: 233.2, w: 0.46, h: 0.35, face: "yaw", kind: "lit" });
  },
});
const DOGP = [2.75, 233.25];
shot({
  name: "cachorro", set: "paris", light: "paris", a: C(4, 2), b: C(5, 0), sun: { az: 150, el: 35 },
  cam: (u) => keyCam([{ t: 0, pos: [2.45, 0.66, 234.75], look: [3.0, 0.42, 233.2], fov: 44 }, { t: 2.4, pos: [2.5, 0.64, 234.5], look: [3.0, 0.42, 233.2], fov: 42 }], u),
  dof: () => ({ cInf: 1.8, focus: [3.0, 0.4, 233.2] }),
  act(S, c) {
    const t = c.t, kin = easeOut((t - C(4, 2)) / 0.5);
    DOG(S, "dogA", lerp(1.6, DOGP[0], kin), DOGP[1], 0.8, (t * 3) % 1, t > tCach4 + 0.4 ? 0.6 + 0.4 * Math.sin(t * 9) : 0, { y: 0.16 });
    S.cast.fx({ key: "pkgStreet", cw: 400, ch: 300, draw: (p) => fxPackage(p, 0), x: 3.4, y: 0.16 + 0.17, z: 233.2, w: 0.46, h: 0.35, face: "yaw", kind: "lit" });
    pop(S, this, c, "nameDog", 900, 240, (p) => fxName(p, "PICKLES", "o cachorro detetive"), tPickles, 1.0, 0.39, 0.104, 0, 0.21, { dur: 0.15 });
  },
});

// ================================================================ 5. imagine YOU walking your dog... and it finds the World Cup
const tImag = R(5, "imagina"), tAcha = R(5, "acha");
shot({
  name: "imagina", set: "paris", light: "paris", a: C(5, 0), b: C(5, 1), sun: { az: 160, el: 35 },
  cam(u) { const z = lerp(150, 154.5, u / 2.5); return { pos: [6.3, 1.15 + 0.03 * Math.sin(u * 9), z], look: [6.75, 0.5, z + 2.6], fov: 48, roll: 0.02 * Math.sin(u * 4.5) }; },
  dof: () => ({ cInf: 1.2, focus: [6.6, 0.4, 154] }),
  act(S, c) {
    const u = c.u, z = lerp(150, 154.5, u / 2.5) + 1.6;
    DOG(S, "dogWalk", 6.75, z, 0.78, (u * 4) % 1, 0, { y: 0.16 + 0.03 * Math.abs(Math.sin(u * 9)) });
    pop(S, this, c, "voce", 900, 240, (p) => fxName(p, "VOCÊ", "passeando com o cachorro"), tImag + 0.1, 1.0, 0.36, 0.096, 0, 0.22, { dur: 0.15 });
  },
});
shot({
  name: "acha", set: "paris", light: "paris", a: C(5, 1), b: C(6, 0), sun: { az: 160, el: 35 },
  cam: (u) => keyCam([{ t: 0, pos: [6.55, 0.62, 160.5], look: [6.9, 0.45, 162.6], fov: 46 }, { t: 2, pos: [6.6, 0.6, 160.8], look: [6.9, 0.45, 162.6], fov: 44 }], u),
  dof: () => ({ cInf: 1.6, focus: [7.0, 0.4, 162.6] }),
  act(S, c) {
    const t = c.t, ko = easeOut((t - (tAcha + 0.1)) / 0.6);
    DOG(S, "dogFind", 6.72, 162.45, 0.72, (t * 4) % 1, ko > 0 ? 0 : 0.8 + 0.2 * Math.sin(t * 10), { y: 0.16 });
    S.cast.fx({ key: "pkgOpen" + Math.round(ko * 10), cw: 400, ch: 300, draw: (p) => fxPackage(p, ko), x: 7.15, y: 0.16 + 0.2, z: 162.6, w: 0.52, h: 0.39, face: "yaw", kind: "lit" });
    spark(S, c, tAcha + 0.4, [7.15, 0.75, 162.7], 0.3); spark(S, c, tAcha + 0.6, [7.0, 0.55, 162.8], 0.22);
  },
});

// ================================================================ 6. 1970: Brazil is tri and keeps the cup FOREVER
const t1970 = R(6, "1970"), tTri = R(6, "tricampeão"), tSempre = R(6, "sempre");
shot({
  name: "y1970", set: "mesa", light: "room", a: C(6, 0), b: C(6, 1), sun: { az: 140, el: 60 },
  cam: deskCam([{ t: 0, pos: [0.04, 1.85, 0.5], look: [0, 0, -0.05], fov: 46 }, { t: 2, pos: [0.02, 1.65, 0.42], look: [0, 0, -0.05], fov: 45 }]),
  dof: () => ({ cInf: 0.8, focus: [0, 0, 0] }),
  act(S, c) {
    const k = easeOut((c.t - (C(6, 0) + 0.05)) / 0.3);
    flat(S, "news2", 720, 960, (p) => fxNewsS(p, 2), lerp(-0.9, 0, k), 0.012 + (1 - k) * 0.6, lerp(-0.5, 0, k), 0.86, 1.15, -0.05 - (1 - k) * 2.4);
    pop(S, this, c, "y1970", 600, 300, (p) => fxYear(p, 1970), t1970, 1.3, 0.42, 0.21, 0, 0.42, { dur: 0.14 });
  },
});
const FESTA_Z = 130;
const festa = (S, c, cheer = true) => {
  const t = c.t;
  [[-1.3, 0.7], [1.25, 0.6], [-2.2, 1.4], [2.15, 1.3], [-0.6, 1.6], [0.75, 1.7]].forEach(([x, dz], i) => person(S, c, FANS[i], { x, y: 0.01, z: FESTA_Z + dz, expr: i % 2 ? "laugh" : "grin", arms: cheer ? "cheer" : "hips", armK: t * 7 + i }));
  for (const [i, x] of [[0, -1.7], [1, 1.6]]) S.cast.fx({ key: "flagBR" + i + "_" + Math.round((t * 8 + i * 3) % 12), cw: 450, ch: 320, draw: (p) => fxFlagBR(p, t * 8 + i * 3), x, y: 2.5, z: FESTA_Z + 1.2, w: 0.66, h: 0.47 });
};
shot({
  name: "tri", set: "paris", light: "paris", a: C(6, 1), b: R(6, "direito") - 0.1, sun: { az: 200, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [0.2, 1.55, FESTA_Z - 4.2], look: [0, 1.5, FESTA_Z], fov: 48 }, { t: 2, pos: [0.15, 1.55, FESTA_Z - 3.6], look: [0, 1.52, FESTA_Z], fov: 46 }], u),
  dof: () => ({ cInf: 1.0, focus: [0, 1.4, FESTA_Z] }),
  act(S, c) {
    const t = c.t;
    festa(S, c);
    PLAYERS.slice(0, 2).forEach((P, i) => person(S, c, P, { x: i ? 0.55 : -0.55, y: 0.01, z: FESTA_Z - 0.3, expr: "laugh", arms: "cheer", armK: t * 6 + i }));
    pop(S, this, c, "triStamp", 1000, 320, (p) => fxRibbon(p, "TRI!"), tTri, 2.0, 0.95, 0.3, 0, 0.55, { dur: 0.15 });
    const kc = clamp01((t - tTri) / 1.2);
    if (kc > 0) { const P = inFront(this, c.u, 1.9, 0, 0.25); S.cast.fx({ key: "confT" + Math.round(kc * 30), cw: 600, ch: 600, draw: (p) => fxConfetti(p, kc, 7), x: P.x, y: P.y, z: P.z, w: 1.4, h: 1.4 }); }
  },
});
shot({
  name: "sempre", set: "paris", light: "paris", a: R(6, "direito") - 0.1, b: C(7, 0), sun: { az: 200, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [0.1, 1.2, FESTA_Z - 2.6], look: [0, 1.9, FESTA_Z], fov: 50 }, { t: 2.4, pos: [0.05, 1.15, FESTA_Z - 2.2], look: [0, 2.0, FESTA_Z], fov: 50 }], u),
  dof: () => ({ cInf: 1.2, focus: [0, 1.8, FESTA_Z] }),
  act(S, c) {
    const t = c.t;
    festa(S, c, true);
    person(S, c, CAPT, { x: 0, y: 0.01, z: FESTA_Z - 0.2, expr: "laugh", arms: "trophy" });
    TROPHY(S, "trophyUp", 0, 2.25 + 0.05 * Math.sin(t * 5), FESTA_Z - 0.15, 0.42, { glow: 0.6 + 0.4 * Math.sin(t * 7), face: "yaw" });
    // in FRONT of the captain (1 m; he stands ~2.2 m away) and above the trophy: at 2 m it sat behind his face
    pop(S, this, c, "sempreStamp", 760, 380, (p) => fxBigStamp(p, "PRA SEMPRE!", "#1f8a3a"), tSempre, 1.0, 0.42, 0.21, 0, 0.335, { slam: true, dur: 0.16, rot: -0.08 });
    const kc = clamp01((t - (tSempre - 0.1)) / 1.2);
    if (kc > 0) { const P = inFront(this, c.u, 1.9, 0, 0.25); S.cast.fx({ key: "confS" + Math.round(kc * 30), cw: 600, ch: 600, draw: (p) => fxConfetti(p, kc, 9), x: P.x, y: P.y, z: P.z, w: 1.4, h: 1.4 }); }
  },
});

// ================================================================ 7. forever lasted thirteen years
const tTreze = R(7, "treze");
const caseCam = (dx = 0) => (u) => keyCam([{ t: 0, pos: [PEDS.x - 1.4 + dx, 1.55, PEDS.z + 3.0], look: [PEDS.x - 0.1, 1.4, PEDS.z], fov: 44 }, { t: 3, pos: [PEDS.x - 1.25 + dx, 1.55, PEDS.z + 2.6], look: [PEDS.x - 0.1, 1.42, PEDS.z], fov: 43 }], u);
shot({
  name: "treze", set: "salao", light: "roomW", a: C(7, 0), b: C(8, 0), sun: { az: 40, el: 45 },
  cam: caseCam(),
  dof: () => ({ cInf: 1.2, focus: [PEDS.x, 1.4, PEDS.z] }),
  act(S, c) {
    const t = c.t, k = clamp01((t - (C(7, 0) + 0.3)) / (tTreze + 0.3 - C(7, 0) - 0.3)), year = 1970 + Math.round(13 * easeIn(k));
    room(S);
    TROPHY(S, "trophyCase", PEDS.x, 1.06 + 0.33, PEDS.z, 0.42, { glow: 0.3 });
    CASE(S, PEDS.x, PEDS.z);
    pop(S, this, c, "yr" + year, 600, 300, (p) => fxYear(p, year), C(7, 0) + 0.25, 1.4, 0.46, 0.23, 0, 0.42, { dur: 0.14 });
  },
});

// ================================================================ 8. December 1983: thieves break into the CBF, tie up the guard, take the cup
const t1983 = R(8, "1983"), tInvad = R(8, "invadem"), tRio = R(8, "rio"), tVigia = R(8, "vigia"), tLevam = R(8, "levam");
shot({
  name: "dez83", set: "salao", light: "cell", a: C(8, 0), b: C(8, 1), sun: { az: 200, el: 35 },
  cam: caseCam(0.4),
  dof: () => ({ cInf: 1.2, focus: [PEDS.x, 1.4, PEDS.z] }),
  act(S, c) {
    room(S);
    TROPHY(S, "trophyCase", PEDS.x, 1.06 + 0.33, PEDS.z, 0.42, { glow: 0.15 });
    CASE(S, PEDS.x, PEDS.z);
    pop(S, this, c, "calD", 400, 460, (p) => fxCal(p, "DEZEMBRO", "1983", "RIO DE JANEIRO"), t1983 - 0.2, 1.7, 0.44, 0.5, -0.17, 0.3, { dur: 0.15 });
  },
});
shot({
  name: "invadem", set: "salao", light: "cell", a: C(8, 1), b: C(8, 3), sun: { az: 200, el: 35 },
  cam: (u) => keyCam([{ t: 0, pos: [-3.4, 1.5, 2.6], look: [-6.6, 1.3, 0.4], fov: 48 }, { t: 3, pos: [-3.7, 1.5, 2.3], look: [-6.6, 1.3, 0.4], fov: 46 }], u),
  dof: () => ({ cInf: 1.2, focus: [-6.2, 1.3, 0.6] }),
  act(S, c) {
    const t = c.t;
    room(S);
    [THIEF, THIEF2].forEach((P, i) => {
      const t0 = C(8, 1) + 0.1 + i * 0.35, k = clamp01((t - t0) / 2.4);
      if (t < t0) return;
      person(S, c, P, { x: lerp(-7.4, -4.9 + i * 0.7, k), y: 0, z: 0.6 + i * 0.45, view: "side", dir: [1, 0], mode: "march", phase: (t - t0) * 1.3, expr: "sly" });
    });
    pop(S, this, c, "rio", 900, 300, (p) => fxTitle(p, "RIO DE JANEIRO", "SEDE DA CBF"), tRio - 0.05, 2.2, 0.92, 0.31, 0, 0.62, { dur: 0.16 });
  },
});
shot({
  name: "vigia", set: "salao", light: "cell", a: C(8, 3), b: C(8, 4), sun: { az: 200, el: 35 },
  cam: (u) => keyCam([{ t: 0, pos: [2.2, 1.5, 0.9], look: [3.2, 1.35, -1.9], fov: 46 }, { t: 1.2, pos: [2.25, 1.5, 0.6], look: [3.2, 1.36, -1.9], fov: 45 }], u),
  dof: () => ({ cInf: 1.4, focus: [3.2, 1.3, -1.9] }),
  act(S, c) {
    const t = c.t, up = t > tVigia - 0.1;
    room(S);
    person(S, c, VIGIA, { x: 3.45, y: 0, z: -2.1, expr: up ? "shock" : "neutral", arms: up ? "cheer" : undefined, armK: 0.2, swaps: [tVigia - 0.1] });
    person(S, c, THIEF2, { x: 2.65, y: 0, z: -1.55, expr: "stern", arms: "pointL", pointAng: -0.2 });
  },
});
shot({
  name: "levam", set: "salao", light: "cell", a: C(8, 4), b: C(9, 0), sun: { az: 200, el: 35 },
  cam: (u) => keyCam([{ t: 0, pos: [PEDS.x - 1.2, 1.55, PEDS.z + 3.6], look: [PEDS.x - 0.55, 1.35, PEDS.z], fov: 48 }, { t: 1.3, pos: [PEDS.x - 1.3, 1.55, PEDS.z + 3.4], look: [PEDS.x - 0.7, 1.35, PEDS.z], fov: 48 }], u),
  dof: () => ({ cInf: 1.2, focus: [PEDS.x, 1.4, PEDS.z] }),
  act(S, c) {
    const t = c.t, k = easeOut((t - (tLevam - 0.15)) / 0.45), run = clamp01((t - (tLevam + 0.35)) / 0.8);
    room(S);
    CASE(S, PEDS.x, PEDS.z, 0.6 * easeOut((t - C(8, 4)) / 0.4));
    const TP = lerp3([PEDS.x, 1.06 + 0.33, PEDS.z], [PEDS.x - 0.95 - 1.1 * run, 0.95, PEDS.z + 0.85], k);
    TROPHY(S, "trophyGrab", TP[0], TP[1], TP[2], 0.4, { glow: 0.3 });
    person(S, c, THIEF, { x: PEDS.x - 0.75 - 1.1 * run, y: 0, z: PEDS.z + 0.75, view: run > 0 ? "side" : "front", dir: [-1, 0], mode: run > 0 ? "march" : "stand", phase: t * 3, expr: "grin", arms: run > 0 ? undefined : "raiseL" });
  },
});

// ================================================================ 9. this time no dog showed up
const tNenhum = R(9, "nenhum"), tApar = R(9, "apareceu");
shot({
  name: "nenhum", set: "paris", light: "paris", a: C(9, 0), b: C(10, 0), sun: { az: 150, el: 35 },
  cam: (u) => keyCam([{ t: 0, pos: [2.4, 0.66, 234.8], look: [3.0, 0.4, 233.2], fov: 44 }, { t: 2.5, pos: [2.45, 0.64, 234.5], look: [3.0, 0.4, 233.2], fov: 42 }], u),
  dof: () => ({ cInf: 1.4, focus: [2.9, 0.4, 233.2] }),
  act(S, c) {
    const t = c.t, kz = (t * 0.7) % 1;
    DOG(S, "dogNap", DOGP[0], DOGP[1], 0.8, 0, 1, { y: 0.16 - 0.05 });
    S.cast.fx({ key: "zzzDog" + Math.round(kz * 24), cw: 400, ch: 360, draw: (p) => fxZzz(p, kz), x: DOGP[0] + 0.35, y: 0.95, z: DOGP[1] + 0.1, w: 0.42, h: 0.38 });
    popAt(S, c, "qDog", 220, 320, (p) => fxQ(p, "#f4cf3a"), tApar, [DOGP[0] - 0.25, 1.05, DOGP[1] + 0.1], 0.3, 0.42, { dur: 0.14 });
  },
});

// ================================================================ 10. never seen again / some say it was melted
const tNunca = R(10, "nunca"), tVista = R(10, "vista"), tDerr = R(10, "derretida");
shot({
  name: "nunca", set: "mesa", light: "room", a: C(10, 0), b: C(10, 1), sun: { az: 140, el: 60 },
  cam: deskCam([{ t: 0, pos: [0.04, 1.75, 0.45], look: [0, 0, -0.05], fov: 46 }, { t: 2, pos: [0.02, 1.55, 0.38], look: [0, 0, -0.05], fov: 45 }]),
  dof: () => ({ cInf: 0.8, focus: [0, 0, 0] }),
  act(S, c) {
    const t = c.t, k = easeOut((t - (C(10, 0) + 0.05)) / 0.3);
    flat(S, "news3", 720, 960, (p) => fxNewsS(p, 3), lerp(0.9, 0, k), 0.012 + (1 - k) * 0.6, lerp(-0.5, 0, k), 0.86, 1.15, 0.05 + (1 - k) * 2.4);
    const a = t * 1.6;
    if (t > tNunca) flat(S, "magnif", 300, 300, (p) => fxMagnifier(p), 0.22 * Math.cos(a), 0.03, 0.18 * Math.sin(a), 0.4, 0.4, 0.3);
  },
});
shot({
  name: "derretida", set: "mesa", light: "room", a: C(10, 1), b: C(11, 0), sun: { az: 140, el: 60 },
  cam: deskCam([{ t: 0, pos: [0.02, 1.7, 0.42], look: [0, 0, -0.02], fov: 44 }, { t: 2.2, pos: [0.0, 1.45, 0.35], look: [0, 0, -0.02], fov: 43 }]),
  dof: () => ({ cInf: 0.8, focus: [0, 0, 0] }),
  act(S, c) {
    const t = c.t, k = clamp01((t - (tDerr - 0.4)) / 1.0);
    flat(S, "cruc" + Math.round(k * 20) + "_" + (Math.round(t * 8) % 2), 400, 400, (p) => fxCrucible(p, k), 0, 0.014, 0, 0.9, 0.9, 0);
    pop(S, this, c, "qDerr", 220, 320, (p) => fxQ(p, "#f4cf3a"), tDerr + 0.3, 1.2, 0.2, 0.29, 0.15, 0.3, { dur: 0.14 }); // dx 0.22 cut it at the right edge
  },
});

// ================================================================ 11. Brazil got a replica
const tReplica = R(11, "réplica");
shot({
  name: "replica", set: "salao", light: "roomW", a: C(11, 0), b: C(12, 0), sun: { az: 40, el: 45 },
  cam: caseCam(0.2),
  dof: () => ({ cInf: 1.2, focus: [PEDS.x, 1.4, PEDS.z] }),
  act(S, c) {
    const t = c.t;
    room(S);
    TROPHY(S, "trophyRep", PEDS.x, 1.06 + 0.33, PEDS.z, 0.42, { glow: 0.2 });
    CASE(S, PEDS.x, PEDS.z);
    popAt(S, c, "repTag", 900, 240, (p) => fxName(p, "RÉPLICA", "a original nunca voltou"), tReplica, [PEDS.x - 0.1, 0.78, PEDS.z + 0.55], 0.7, 0.19, { dur: 0.15 });
  },
});

// ================================================================ 12. in England a dog solved it in a week; here we're still looking
const tIngl = R(12, "inglaterra"), tSemana2 = R(12, "semana"), tAqui = R(12, "aqui"), tHoje = R(12, "hoje");
shot({
  name: "inglaterra", set: "paris", light: "paris", a: C(12, 0), b: C(12, 2), sun: { az: 150, el: 35 },
  cam: (u) => keyCam([{ t: 0, pos: [1.7, 0.78, 235.2], look: [3.0, 0.62, 233.2], fov: 44 }, { t: 3.4, pos: [1.85, 0.76, 234.8], look: [3.0, 0.62, 233.2], fov: 42 }], u),
  dof: () => ({ cInf: 1.6, focus: [2.9, 0.6, 233.2] }),
  act(S, c) {
    const t = c.t;
    DOG(S, "dogProud", DOGP[0], DOGP[1], 0.82, (t * 3) % 1, 0, { y: 0.16 });
    popAt(S, c, "medal", 260, 360, (p) => fxMedal(p), tIngl + 0.3, [DOGP[0] + 0.12, 0.62, DOGP[1] + 0.2], 0.17, 0.24, { dur: 0.15 });
    // the frame is only 0.77 m wide at 1.7 m (fov 44): 0.62 m keeps the stamp inside it
    pop(S, this, c, "umaSemana", 760, 380, (p) => fxBigStamp(p, "1 SEMANA", "#1f8a3a"), tSemana2, 1.7, 0.62, 0.31, 0, 0.36, { slam: true, dur: 0.16, rot: -0.08 });
  },
});
shot({
  name: "hoje", set: "salao", light: "roomW", a: C(12, 2), b: C(13, 0), sun: { az: 40, el: 45 },
  cam: (u) => keyCam([{ t: 0, pos: [PEDS.x - 1.9, 1.55, PEDS.z + 3.6], look: [PEDS.x - 0.6, 1.35, PEDS.z], fov: 50 }, { t: 3, pos: [PEDS.x - 1.75, 1.55, PEDS.z + 3.2], look: [PEDS.x - 0.6, 1.36, PEDS.z], fov: 48 }], u),
  dof: () => ({ cInf: 1.0, focus: [PEDS.x - 0.5, 1.3, PEDS.z] }),
  act(S, c) {
    const t = c.t, k = clamp01((t - (tAqui + 0.1)) / (tHoje + 0.2 - tAqui)), year = 1984 + Math.round((2026 - 1984) * easeIn(k));
    room(S);
    CASE(S, PEDS.x, PEDS.z);
    [[INSP, -1.35, 0.55], [VIGIA, -0.55, 1.05], [FANS[0], 0.75, 0.9]].forEach(([P, dx, dz], i) => {
      person(S, c, P, { x: PEDS.x + dx, y: 0, z: PEDS.z + dz, expr: i === 1 ? "confused" : "suspicious", look: Math.sin(t * 2.5 + i) * 0.7, arms: "raiseL" });
      const M = near(this, c.u, [PEDS.x + dx - 0.4, 1.3 + 0.06 * Math.sin(t * 4 + i), PEDS.z + dz], 0.18);
      S.cast.fx({ key: "magHeld", cw: 300, ch: 300, draw: (p) => fxMagnifier(p), x: M.x, y: M.y, z: M.z, w: 0.32, h: 0.32, rot: Math.sin(t * 3 + i) * 0.25, kind: "lit" });
    });
    pop(S, this, c, "yr" + year, 600, 300, (p) => fxYear(p, year), tAqui + 0.05, 1.6, 0.5, 0.25, 0, 0.5, { dur: 0.14 });
  },
});

// ================================================================ 13. and you: do you think it still exists? comment
const tVoce = R(13, "você"), tExiste = R(13, "existe"), tComenta = R(13, "comenta");
shot({
  name: "voce", set: "salao", light: "roomW", a: C(13, 0), b: DURATION + 1, sun: { az: 40, el: 45 },
  cam: (u) => keyCam([{ t: 0, pos: [PEDS.x - 0.5, 1.5, PEDS.z + 2.2], look: [PEDS.x - 0.05, 1.45, PEDS.z], fov: 44 }, { t: 3, pos: [PEDS.x - 0.45, 1.5, PEDS.z + 1.9], look: [PEDS.x - 0.05, 1.47, PEDS.z], fov: 43 }], u),
  dof: () => ({ cInf: 1.4, focus: [PEDS.x, 1.4, PEDS.z] }),
  act(S, c) {
    const t = c.t;
    room(S);
    CASE(S, PEDS.x, PEDS.z);
    popAt(S, c, "qEnd", 220, 320, (p) => fxQ(p, "#f4cf3a"), tExiste - 0.3, [PEDS.x, 1.45, PEDS.z + 0.35], 0.36, 0.52, { dur: 0.14 });
    pop(S, this, c, "comenta", 700, 320, (p) => fxComment(p, "E VOCÊ?", "COMENTA AÍ"), tComenta - 0.25, 1.4, 0.6, 0.27, 0, -0.33, { dur: 0.16 });
  },
});

// ---------------- sound cues ----------------
export const CUES = {
  psiu: 0.12, a0: tA - 0.14, roubada: tRoubada, taca0: tTaca0, prim: tPrim, sumiu: tSumiu, londres: tLondres, y1966: t1966, meses: tMeses, desap: tDesap,
  resg: tResg, aparece: tAparece, sem: tSem, adiv: tAdiv, cach4: tCach4, pickles: tPickles, imag: tImag, acha: tAcha, y1970: t1970, tri: tTri, sempre: tSempre,
  treze: tTreze, y1983: t1983, invad: tInvad, rio: tRio, vigia: tVigia, levam: tLevam, nenhum: tNenhum, apar: tApar, nunca: tNunca, vista: tVista, derr: tDerr,
  replica: tReplica, ingl: tIngl, semana2: tSemana2, aqui: tAqui, hoje: tHoje, voce: tVoce, existe: tExiste, comenta: tComenta,
  cuts: SHOTS.map((s) => s.a), sets: SHOTS.map((s) => s.set), names: SHOTS.map((s) => s.name),
  starts: Object.fromEntries(SHOTS.map((s) => [s.name, s.a])),
};

// ---------------- timeline helpers ----------------
for (const s of SHOTS) { s.fa = Math.round(s.a * FPS); s.fb = Math.min(TOTAL, Math.round(s.b * FPS)); s.dur = s.b - s.a; }
SHOTS[SHOTS.length - 1].fb = TOTAL;
// a soft 3-frame dissolve where the place changes (hard cuts inside a place)
SHOTS.forEach((s, i) => { if (i > 0 && s.xf === undefined && SHOTS[i - 1].set !== s.set) s.xf = 3; });
export const FLASH_AT = tRoubada;
export const shotAt = (f) => SHOTS.find((s) => f >= s.fa && f < s.fb) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f) => {
  const s = shotAt(f), i = SHOTS.indexOf(s);
  if (s.xf && i > 0 && f < s.fa + s.xf) return [{ shot: SHOTS[i - 1], alpha: 1 }, { shot: s, alpha: (f - s.fa + 1) / (s.xf + 1) }];
  return [{ shot: s, alpha: 1 }];
};
/** short white flashes: ROUBADA slamming onto the case, PRA SEMPRE */
const FLASHES = [[tRoubada + 0.02, 0.5], [tSempre + 0.02, 0.3]];
export const flashAt = (f) => { let v = 0; for (const [t0, a] of FLASHES) { const d = f - Math.round(t0 * FPS); if (d >= 0 && d < 4) v = Math.max(v, a * [1, 0.58, 0.29, 0.11][d]); } return v; };
export { V, LINES, W, person, keyCam, inFront };
