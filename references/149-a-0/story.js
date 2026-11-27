// Shot plan for "149 a 0" (v2 narration), timed to timing.js.
// Lines: 0 the hook (frozen time: the captain steps out and whispers; the world restarts; own goals), 1 "149... de propósito",
// 2 "o motivo" (fans), 3 the map + 2002, 4 the previous round (penalty, the title gone), 5 the champions / the dead last game,
// 6 the plan, 7 the protest / the sneaky trio, 8 kick-off + the first own goal, 9 "de novo" x3 + 36 s, 10 the champions
// just watch, 11 149 own goals, 12 newspaper / the old record / 1885, 13 the record book / Scotland, 14 the federation /
// the coach, 15 the captain, 16 the ending (the keeper on a mountain of balls).
// Every reaction lands 2 frames before its word; cameras glide on smootherstep keys and keep creeping in.
import * as THREE from "three";
import { DURATION, PHRASES } from "./timing.js";
import { fxScore, fxMap, fxTactic, fxWatch, fxNews, fxPlaque, fx1885, fxRecord, fxScot, fxStamp2, fxRibbon, fxQ, fxPriii, fxGol,
  fxGolContra, fxPopcorn, fxMGFlag, fxBall, fxTrophy, fxConfetti, fxGlow, fxPoof, fxSpark, fxSheet } from "./src/toonx.js";
import { LOOK } from "./src/lights.js";
/** the "paused" badge (card 256 x 256): a dark disc with two white bars */
const fxPause = (p) => { const g = p.g; g.fillStyle = "rgba(20,14,30,0.45)"; g.beginPath(); g.arc(128, 128, 118, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#ffffff"; for (const x of [88, 144]) { g.beginPath(); g.roundRect(x, 70, 26, 116, 8); g.fill(); } };
import { lidAt } from "./cast.js";
import { SCORE, BOARD, FLAG, PLAQUE, BALL_R } from "./world.js";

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

// ---------------- narration lookup ----------------
const LINES = [];
for (const p of PHRASES) {
  const L = (LINES[p.line] ??= { a: p.a, b: p.b, words: [] });
  L.b = p.b; L.words.push(...p.words);
}
const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const W = (line, word, n = 0) => {
  const L = LINES[line], hits = L.words.filter((w) => norm(w.w) === norm(word));
  if (!hits.length) throw new Error(`word ${word} not in line ${line}`);
  return (hits[n] ?? hits[0]).a;
};
const phraseA = (line, i = 0) => PHRASES.filter((p) => p.line === line)[i].a;
const C = (line, i = 0) => phraseA(line, i) - 0.12;

// ---------------- cameras ----------------
const keyCam = (keys, u) => {
  let k = keys.length - 1;
  for (let i = 0; i < keys.length - 1; i++) if (u < keys[i + 1].t) { k = i; break; }
  const A = keys[Math.min(k, keys.length - 1)], B = keys[Math.min(k + 1, keys.length - 1)];
  const span = Math.max(1e-3, B.t - A.t), s = A === B ? 0 : smooth((u - A.t) / span);
  const fov = lerp(A.fov, B.fov, s) * (1 - 0.0012 * ((u * FPS) % 100000) * 0.35);
  return { pos: lerp3(A.pos, B.pos, s), look: lerp3(A.look, B.look, s), fov, roll: lerp(A.roll ?? 0, B.roll ?? 0, s) };
};
const rack = (u, t0, a, b, dur = 0.47) => lerp3(a, b, smooth((u - t0) / dur));
const shake = (u, t0, amp = 0.05, dur = 0.35) => { const k = (u - t0) / dur; return k < 0 || k > 1 ? 0 : amp * (1 - k) * Math.sin(k * 40); };
/** a point `d` metres in front of the camera of shot s at shot-time u, offset (dx right, dy up) */
const inFront = (s, u, d, dx = 0, dy = 0) => {
  const c = s.cam(u), p = V(c.pos), f = V(c.look).sub(p).normalize(), r = new THREE.Vector3().crossVectors(f, V([0, 1, 0])).normalize(), up = new THREE.Vector3().crossVectors(r, f);
  return p.add(f.multiplyScalar(d)).add(r.multiplyScalar(dx)).add(up.multiplyScalar(dy));
};

// ---------------- cast ----------------
const KITS = {
  red: { shirt: "#d93b3b", shorts: "#f4f1ea", socks: "#d93b3b", numCol: "#ffffff", collar: "#f4f1ea" },
  redC: { shirt: "#d93b3b", shorts: "#f4f1ea", socks: "#d93b3b", numCol: "#ffffff", collar: "#f4f1ea", captain: true },
  green: { shirt: "#2fa35a", shorts: "#f4f1ea", socks: "#2fa35a", numCol: "#f4cf3a", collar: "#f4cf3a" },
  blue: { shirt: "#3a6fd0", shorts: "#1f2a44", socks: "#3a6fd0", numCol: "#ffffff", collar: "#1f2a44" },
  redGK: { shirt: "#f2c14e", shorts: "#1f2a44", socks: "#f2c14e", gloves: "#ffffff", longSleeve: true, numCol: "#1f2a44", collar: "#1f2a44" },
  ref: { shirt: "#24262e", shorts: "#24262e", socks: "#24262e", collar: "#f4f1ea", num: null },
  nat: { shirt: "#d93b3b", shorts: "#ffffff", socks: "#1f9a52", numCol: "#ffffff", collar: "#1f9a52", captain: true },
};
const SK = ["#8d5a3b", "#a06a46", "#b07a52", "#c99067", "#d9a07c", "#7a4a30", "#b98560"];
const HAIR = ["#1e1410", "#2b1d16", "#1e1410", "#3a2a1e"];
const plr = (team, num, i, extra = {}) => ({ o: { jacket: KITS[team].shirt, pants: KITS[team].shorts, boots: "#24242a", hat: i % 5 === 3 ? undefined : "hair",
  hair: HAIR[i % 4], skin: SK[(i * 3 + num) % SK.length], kit: { ...KITS[team], num }, ...extra }, seed: 100 + i * 7 + num });
const CAST = {
  capR: plr("redC", 10, 2), keeperR: plr("redGK", 1, 6), r9: plr("red", 9, 1), r7: plr("red", 7, 4), r4: plr("red", 4, 8), r6: plr("red", 6, 3), r3: plr("red", 3, 9), r5: plr("red", 5, 11),
  capG: plr("green", 10, 5), g9: plr("green", 9, 7), g5: plr("green", 5, 10), g4: plr("green", 4, 12), g8: plr("green", 8, 13), g11: plr("green", 11, 3), g2: plr("green", 2, 14),
  b9: plr("blue", 9, 15), b3: plr("blue", 3, 16),
  ref: { o: { jacket: KITS.ref.shirt, pants: KITS.ref.shorts, boots: "#1e1e22", hat: "hair", hair: "#2b1d16", skin: "#c99067", kit: KITS.ref, build: "stout" }, seed: 61 },
  nat: { ...plr("nat", 10, 2) },
  coach: { o: { jacket: "#b8322a", pants: "#2a2d35", boots: "#1e1e22", hat: "cap", cap: "#d93b3b", hair: "#3a3a40", skin: "#a06a46", build: "stout", buttons: "#f4f1ea" }, seed: 71 },
  fan1: { o: { jacket: "#d93b3b", pants: "#3a3f55", boots: "#3a2c26", hat: "long", hair: "#1e1410", skin: "#b07a52", buttons: "#f4f1ea", lashes: true }, seed: 81 },
  fan2: { o: { jacket: "#2fa35a", pants: "#3a3f55", boots: "#2a2a30", hat: "cap", cap: "#f4cf3a", hair: "#1e1410", skin: "#8d5a3b", buttons: "#f4cf3a", build: "stout" }, seed: 83 },
  fan3: { o: { jacket: "#f4cf3a", pants: "#3a5f9a", boots: "#2a2a30", hat: "hair", hair: "#1e1410", skin: "#c99067", build: "kid", buttons: "#d93b3b" }, seed: 85 },
  fanB: { o: { jacket: "#3a8fd8", pants: "#3a3f55", boots: "#2a2a30", hat: "cap", cap: "#d93b3b", hair: "#1e1410", skin: "#a06a46", build: "stout", buttons: "#f4f1ea" }, seed: 87 },
  off: (i) => ({ o: { jacket: ["#2f3a5a", "#3a3f4a", "#4a3a3a"][i], pants: "#2a2d35", boots: "#1e1e22", hat: i === 1 ? undefined : "hair", hair: ["#d9d4cc", "#2b1d16", "#8a8a90"][i],
    skin: ["#c99067", "#8d5a3b", "#d9a07c"][i], tie: ["#c0392b", "#2f9a4c", "#2f55a0"][i], buttons: "#2a2d35", build: i === 1 ? "stout" : "adult", moustache: i === 2 ? "#d9d4cc" : undefined }, seed: 91 + i * 3 }),
};
// the national captain is the club captain: same face
CAST.nat.seed = CAST.capR.seed; CAST.nat.o.skin = CAST.capR.o.skin; CAST.nat.o.hair = CAST.capR.o.hair; CAST.nat.o.hat = CAST.capR.o.hat;
const CLOSED = ["laugh", "grin", "relief", "smile_closed", "relief_open", "cheer", "wink", "yawn"];
/** the same person drawn in greys (frozen time) */
const GREY = (P) => {
  const g = (h) => { if (typeof h !== "string" || h[0] !== "#") return h; const n = parseInt(h.slice(1), 16), r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
    const y = Math.round(0.3 * r + 0.59 * gg + 0.11 * b * 1.0); const v = Math.round(y * 0.92 + 14); return "#" + [v, v, Math.min(255, v + 8)].map((x) => x.toString(16).padStart(2, "0")).join(""); };
  const o = {}; for (const [k, v] of Object.entries(P.o)) o[k] = k === "kit" ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, g(b)])) : g(v);
  return { o, seed: P.seed };
};
/** a person: P = CAST entry; o = { x, y, z, view, mode, expr, dir, ... } */
const person = (S, c, P, o) => {
  const lid = CLOSED.includes(o.expr) ? 0 : lidAt(c.t, P.seed, o.swaps ?? []);
  const mirror = o.view === "side" ? (o.dir[0] * c.right.x + o.dir[1] * c.right.z) < 0 : false;
  S.cast.add({ o: P.o, seed: P.seed, lid, mirror, view: "front", ...o });
};
const ballAt = (S, P, spin = 0, which = "ball") => { const b = S[which]; b.visible = true; b.position.set(P[0], P[1], P[2]); b.rotation.set(spin, spin * 0.6, spin * 0.3); };
const arc = (A, B, k, h) => { const p = lerp3(A, B, clamp01(k)); p[1] += h * 4 * clamp01(k) * (1 - clamp01(k)); return p; };
/** goal count on the board at time t (the green team's score = the red team's own goals) */
const tGol1 = W(8, "gol"), tN = [W(9, "novo", 0), W(9, "novo", 1), W(9, "novo", 2)], t149 = W(11, "149"), tFim = W(11, "fim");
const scoreAt = (t) => {
  if (t < tGol1 - LEAD) return 0;
  if (t < tN[0] - LEAD) return 1;
  if (t < tN[1] - LEAD) return 2;
  if (t < tN[2] - LEAD) return 3;
  const t0 = C(9, 3) + 0.1, t1 = t149 - LEAD;
  if (t < t0) return 4;
  return Math.min(149, 4 + Math.floor(145 * Math.pow(clamp01((t - t0) / (t1 - t0)), 1.15)));
};
const flashAtT = (t) => { let f = 0; for (const g of [tGol1, ...tN, t149]) { const d = t - (g - LEAD); if (d >= 0 && d < 0.5) f = Math.max(f, 1 - d / 0.5); } return f; };
const finalBoard = (t) => ({ head: t > tFim - LEAD ? "FIM DE JOGO" : "ÚLTIMA RODADA", l: scoreAt(t), r: 0, flash: Math.round(flashAtT(t) * 6) / 6 });
const board = (S, o) => S.cast.fx({ key: "score|" + JSON.stringify(o), cw: 1000, ch: 640, draw: (p) => fxScore(p, o), x: SCORE.x, y: SCORE.y, z: SCORE.z, w: SCORE.w, h: SCORE.h, face: 0 });
/** a camera-facing overlay card that pops in at t0 (scale overshoot), optional slam (from big) */
const pop = (S, s, c, key, cw, ch, draw, t0, d, w, h, dx = 0, dy = 0, o = {}) => {
  const k = (c.t - t0) / (o.dur ?? 0.16);
  if (k < 0) return;
  const sc = o.slam ? 1 + 0.9 * (1 - easeOut(k)) : 0.4 + 0.6 * easeOut(k) + 0.12 * Math.sin(clamp01(k) * Math.PI);
  const P = inFront(s, c.u, d, dx, dy);
  S.cast.fx({ key, cw, ch, draw, x: P.x, y: P.y, z: P.z, w: w * sc, h: h * sc, rot: o.rot ?? 0, kind: o.kind });
};
/** a desk item (lit, lying flat) */
const desk = (S, key, cw, ch, draw, x, z, w, h, rot = 0, y = 0.004) => S.cast.fx({ key, cw, ch, draw, x, y, z, w, h, flat: true, rot, kind: "lit" });

export const SHOTS = [];
const shot = (o) => { o.id = SHOTS.length + 1; SHOTS.push(o); return o; };
const DAY = { az: 150, el: 46 };

// ================================================================ A. "Espera. Antes de rolar o vídeo...": frozen time inside the goal
// The world is frozen in greys (ball hanging in the air in front of the lens); the red captain slides in, in full colour,
// holds up a hand, then whispers to the camera. On "imagina" time restarts: the ball smashes into the lens (white flash).
const tAntes = W(0, "antes"), tImag = W(0, "imagina"), tOnde = W(0, "onde"), tTodos = W(0, "todos"), tGols0 = W(0, "gols"), tContra0 = W(0, "contra");
const T_REL = tImag - 0.42, T_HIT = tImag - 0.2;
const FREEZE = { sky: { c: ["#d5d8dd", "#c4c8cf", "#b3b8c1", "#a3a9b4", "#949ba7"], e: [0, 3, 8, 16, 40] }, water: LOOK.day.water, cloud: LOOK.day.cloud, bounce: [0, 0, 0], sat: 0.08 };
const BALL0 = [0.53, 1.55, -31.55], BALL_LENS = [0.37, 1.44, -33.12], CAP_A = [0.05, 0, -30.65];
shot({
  name: "freeze", set: "estadio", light: "stad", a: 0, b: C(0, 2), sun: { az: 150, el: 42 },
  cam(u) {
    const c = keyCam([
      { t: 0, pos: [0.35, 1.42, -33.45], look: [0.35, 1.45, -20], fov: 50 },
      { t: tAntes - 0.05, pos: [0.33, 1.42, -33.35], look: [0.3, 1.45, -20], fov: 49 },
      { t: T_REL - 0.04, pos: [0.15, 1.44, -32.7], look: [0.02, 1.46, -20], fov: 42 },
      { t: T_REL + 0.12, pos: [0.35, 1.42, -33.42], look: [0.42, 1.47, -20], fov: 52 },
      { t: 3, pos: [0.35, 1.42, -33.42], look: [0.42, 1.47, -20], fov: 52 },
    ], u);
    const s = shake(u, T_HIT, 0.05, 0.12); c.pos[1] += s; c.look[1] += s;
    return c;
  },
  dof: (u) => ({ cInf: 4, focus: rack(u, T_REL, [CAP_A[0], 1.45, CAP_A[2]], BALL_LENS, 0.2) }),
  act(S, c) {
    S.reset();
    const t = c.t, frozen = t < T_REL, P = (x) => (frozen ? GREY(x) : x);
    if (frozen) c.look = FREEZE;
    // the ball: hanging in the air, then into the lens
    const kb = clamp01((t - T_REL) / (T_HIT - T_REL));
    ballAt(S, lerp3(BALL0, BALL_LENS, easeIn(kb)), frozen ? 0.7 : 0.7 + kb * 8);
    S.ball.visible = t < T_HIT + 0.02;
    // the frozen world: the kicker celebrating far away, the keeper waving it in
    person(S, c, P(CAST.r7), { x: 0.9, y: 0, z: -22.5, expr: "grin", arms: "cheer", armK: 0.6, lid: 0 });
    person(S, c, P(CAST.keeperR), { x: 1.05, y: 0, z: -29.6, expr: "grin", arms: "wave2", wave: 0.5, lid: 0 });
    // the captain steps out of frozen time
    const kin = easeOut(t / 0.22), x = lerp(-0.9, CAP_A[0], kin);
    const whisper = t > tAntes - LEAD && frozen;
    person(S, c, CAST.capR, { x, y: 0, z: CAP_A[2], expr: frozen ? (whisper ? "smug" : "shock") : "grin",
      arms: frozen ? (whisper ? "whisperL" : "raiseL") : "hips", armK: t * 3, headTilt: whisper ? -5 : 0, swaps: [tAntes, T_REL] });
    S.cheer(t, frozen ? 0 : 0.9);
    if (frozen) pop(S, this, c, "pausebadge", 256, 256, (p) => fxPause(p), 0.0, 1.0, 0.11, 0.11, -0.19, 0.31, { kind: "soft", dur: 0.12 });
  },
});

// ================================================================ B. "imagina um jogo de futebol": the aerial sweep over the full stadium
const T_B = tOnde - 0.05;
const FORM_R = [[0, -3], [-6, -8], [6, -8], [-10, -14], [-3, -15], [3, -15], [10, -14], [-6, -22], [6, -22]];
const FORM_G = [[1.5, 3], [-5, 7], [5, 7], [-9, 13], [-2, 14], [2, 14], [9, 13], [-5, 21], [5, 21]];
const REDS = [CAST.r9, CAST.r7, CAST.r4, CAST.r6, CAST.capR, CAST.r3, CAST.r5, CAST.r9, CAST.r7];
const GREENS = [CAST.g9, CAST.g5, CAST.g4, CAST.g8, CAST.capG, CAST.g11, CAST.g2, CAST.g9, CAST.g5];
shot({
  name: "aerial", set: "estadio", light: "stad", a: C(0, 2), b: T_B, sun: { az: 150, el: 46 },
  cam: (u) => keyCam([
    { t: 0, pos: [3, 46, 64], look: [0, 0, -2], fov: 46 },
    { t: T_B - C(0, 2), pos: [0.5, 9.5, 5], look: [0, 3.0, -40], fov: 50 },
  ], u),
  dof: () => ({ cInf: 1.2, focus: [0, 0, -8] }),
  act(S, c) {
    S.reset(); ballAt(S, [0.4, BALL_R, -0.6]);
    board(S, { head: "ÚLTIMA RODADA", l: 0, r: 0 });
    FORM_R.forEach(([x, z], i) => person(S, c, REDS[i], { x, y: 0, z, expr: "neutral" }));
    FORM_G.forEach(([x, z], i) => person(S, c, GREENS[i], { x, y: 0, z, expr: "neutral" }));
    person(S, c, CAST.keeperR, { x: 0, y: 0, z: -30, expr: "smile" });
    person(S, c, CAST.ref, { x: 4.5, y: 0, z: 1.5, expr: "neutral" });
    S.cheer(c.t, 1);
  },
});

// ================================================================ C1-C3. "onde TODOS os gols são contra": three own goals, cut on the beat
const T_C2 = tGols0 - 0.16, T_C3 = tContra0 - 0.12;
const HIT_C1 = tTodos + 0.06, HIT_C2 = tGols0 + 0.06, HIT_C3 = tContra0 + 0.14;
shot({
  name: "c1", set: "estadio", light: "stad", a: T_B, b: T_C2, sun: { az: 150, el: 42 },
  cam: (u) => keyCam([
    { t: 0, pos: [4.5, 1.5, -24.9], look: [0.9, 1.25, -32.0], fov: 42 },
    { t: 1, pos: [4.3, 1.48, -25.3], look: [0.9, 1.22, -32.0], fov: 40 },
  ], u),
  dof: () => ({ cInf: 4, focus: [0.6, 1.2, -31.5] }),
  act(S, c) {
    S.reset(); board(S, { head: "ÚLTIMA RODADA", l: 1, r: 0 });
    const t = c.t, k = (t - (HIT_C1 - 0.55)) / 0.55;
    if (k < 1) ballAt(S, arc([1.2, 2.2, -21], [0.2, 1.15, -33.6], k, 0.35), t * 14);
    else ballAt(S, [0.2, Math.max(BALL_R, 1.15 - 9 * (t - HIT_C1) ** 2), -33.6], t * 3);
    if (t > HIT_C1) S.bulge(-1, 0.2, 1.15, 0.5 * Math.exp(-(t - HIT_C1) / 0.3) * Math.min(1, (t - HIT_C1) / 0.06));
    person(S, c, CAST.keeperR, { x: 2.3, y: 0, z: -31.0, expr: t > HIT_C1 ? "grin" : "smile", arms: "pointL", pointAng: 0.3 });
    S.cheer(t, 0.6);
  },
});
shot({
  name: "c2", set: "estadio", light: "stad", a: T_C2, b: T_C3, sun: { az: -160, el: 40 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.6, 1.45, -36.0], look: [0.3, 1.6, -18], fov: 46 },
    { t: 1, pos: [0.6, 1.45, -35.9], look: [0.3, 1.6, -18], fov: 45 },
  ], u),
  dof: () => ({ cInf: 6, focus: [0.4, 1.4, -26] }),
  act(S, c) {
    S.reset(); board(S, { head: "ÚLTIMA RODADA", l: 2, r: 0 });
    const t = c.t, k = (t - (HIT_C2 - 0.4)) / 0.4;
    ballAt(S, k < 1 ? arc([1.8, 1.2, -21], [0.5, 1.35, -33.6], k, 0.4) : [0.5, 1.35 - 0.6 * clamp01((t - HIT_C2) * 2), -33.7], t * 12);
    if (t > HIT_C2) S.bulge(-1, 0.5, 1.35, 0.6 * Math.exp(-(t - HIT_C2) / 0.25) * Math.min(1, (t - HIT_C2) / 0.05));
    person(S, c, CAST.r4, { x: -1.4, y: 0, z: -23.5, expr: "grin", arms: "cheer", armK: t * 10 });
    person(S, c, CAST.keeperR, { x: -2.9, y: 0, z: -30.8, expr: "smile", arms: "wave2", wave: Math.sin(t * 7) });
    S.cheer(t, 0.6);
  },
});
shot({
  name: "c3", set: "estadio", light: "stad", a: T_C3, b: C(1), sun: { az: 150, el: 42 },
  cam: (u) => keyCam([
    { t: 0, pos: [-4.0, 1.15, -24.4], look: [0.4, 1.05, -31.0], fov: 44 },
    { t: 1.1, pos: [-3.7, 1.18, -24.9], look: [0.4, 1.1, -31.2], fov: 42 },
  ], u),
  dof: () => ({ cInf: 4, focus: [-0.6, 1.0, -26.6] }),
  act(S, c) {
    S.reset(); board(S, { head: "ÚLTIMA RODADA", l: 3, r: 0 });
    const t = c.t, tk = HIT_C3 - 0.32, pose = clamp01((t - (tk - 0.2)) / 0.45);
    person(S, c, CAST.r6, { x: -0.6, y: 0, z: -26.6, view: "side", dir: [0.25, -1], mode: "kick", pose, expr: t < tk ? "angry" : "grin" });
    const kb = (t - tk) / (HIT_C3 - tk);
    ballAt(S, kb < 0 ? [-0.45, BALL_R, -26.95] : kb < 1 ? arc([-0.45, BALL_R, -26.95], [0.3, 1.0, -33.5], kb, 0.5) : [0.3, Math.max(BALL_R, 1.0 - 8 * (t - HIT_C3) ** 2), -33.6], t * 14);
    if (t > HIT_C3) S.bulge(-1, 0.3, 1.0, 0.55 * Math.exp(-(t - HIT_C3) / 0.3) * Math.min(1, (t - HIT_C3) / 0.05));
    person(S, c, CAST.keeperR, { x: 2.2, y: 0, z: -31.2, expr: "grin", arms: "pointL", pointAng: 0.25 });
    if (t > HIT_C3) pop(S, this, c, "golcontra" + Math.round(t * 30) % 2, 960, 400, (p) => fxGolContra(p, t), HIT_C3, 4.2, 1.45, 0.6, 0, 0.62, { dur: 0.14 });
    S.cheer(t, t > HIT_C3 ? 1 : 0.4);
  },
});

// ================================================================ D. "Cento e quarenta e nove.": the scoreboard slams to 149
const t149h = W(1, "149"), T149L = t149h + 0.77;
shot({
  name: "slam", set: "estadio", light: "stad", a: C(1), b: C(1, 1), sun: { az: 160, el: 40 },
  cam(u) {
    const T = (x) => x - C(1);
    const c = keyCam([
      { t: 0, pos: [0, 9.3, -12.6], look: [0, 10.9, -50], fov: 40 },
      { t: T(T149L), pos: [0, 9.6, -16.0], look: [0, 10.95, -50], fov: 35 },
      { t: 2, pos: [0, 9.6, -16.6], look: [0, 11.0, -50], fov: 34 },
    ], u);
    const s = shake(u, T(T149L), 0.12, 0.3); c.pos[1] += s; c.look[1] += s; c.look[0] += s * 0.6;
    return c;
  },
  dof: () => ({ cInf: 2, focus: [0, 11, -49] }),
  act(S, c) {
    S.reset(); S.ball.visible = false;
    const k = clamp01((c.t - (t149h + 0.02)) / (T149L - t149h - 0.02)), n = k >= 1 ? 149 : Math.floor(149 * easeIn(k));
    board(S, { head: "FIM DE JOGO", l: n, r: 0, flash: k >= 1 ? Math.round(6 * clamp01(1 - (c.t - T149L) / 0.5)) / 6 : 0 });
    S.cheer(c.t, k >= 1 ? 1 : 0.3);
  },
});

// ================================================================ E. "De propósito.": the captain winks
const tProp1 = W(1, "proposito");
shot({
  name: "wink", set: "estadio", light: "stad", a: C(1, 1), b: C(2), sun: { az: 150, el: 40 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.2, 1.5, -5.0], look: [0.0, 1.2, -8.5], fov: 34 },
    { t: 1.45, pos: [0.15, 1.5, -5.6], look: [0.0, 1.22, -8.5], fov: 31 },
  ], u),
  dof: () => ({ cInf: 6, focus: [0, 1.55, -7.9] }),
  act(S, c) {
    S.reset(); S.ball.visible = false;
    board(S, { head: "FIM DE JOGO", l: 149, r: 0 });
    const w = c.t > tProp1 - LEAD;
    person(S, c, CAST.capR, { x: 0, y: 0, z: -7.9, expr: w ? "wink" : "smug", swaps: [tProp1] });
    const ks = (c.t - (tProp1 - LEAD)) / 0.5;
    if (ks > 0 && ks < 1) S.cast.fx({ key: "spark" + Math.round(ks * 16), cw: 200, ch: 200, draw: (p) => fxSpark(p, Math.sin(ks * Math.PI)), x: -0.2, y: 1.72, z: -7.75, w: 0.3, h: 0.3 });
    S.cheer(c.t, 0.5);
  },
});

// ================================================================ F. "E o motivo é ainda mais absurdo.": fans in the east stand, shock
const tAbsurda = W(2, "absurdo");
const rowX = (i) => 26.4 + i * 0.85 + 0.25, rowY = (i) => 0.95 + i * 0.48;
shot({
  name: "fans", set: "estadio", light: "stad", a: C(2), b: C(3), sun: { az: -150, el: 44 },
  cam: (u) => keyCam([
    { t: 0, pos: [18.2, 3.05, 0.55], look: [28.9, 2.95, 0.5], fov: 31 },
    { t: 2.8, pos: [18.9, 3.1, 0.5], look: [28.9, 3.0, 0.5], fov: 28 },
  ], u),
  dof: () => ({ cInf: 5, focus: [rowX(2), 3.0, 0.6] }),
  act(S, c) {
    S.reset(); S.ball.visible = false;
    const sh = c.t > tAbsurda - LEAD;
    person(S, c, CAST.fan1, { x: rowX(2) - 0.2, y: rowY(2), z: -0.35, expr: sh ? "shock" : "smile", look: sh ? 0 : 0.6, swaps: [tAbsurda] });
    person(S, c, CAST.fan2, { x: rowX(3) - 0.2, y: rowY(3), z: 0.55, expr: sh ? "shock" : "neutral", swaps: [tAbsurda + 0.07] });
    person(S, c, CAST.fan3, { x: rowX(2) - 0.2, y: rowY(2), z: 1.4, expr: sh ? "shock" : "grin", arms: sh ? "cheer" : undefined, armK: 0, swaps: [tAbsurda + 0.03] });
    const kp = (c.t - (tAbsurda - LEAD)) / 0.9;
    if (kp > 0 && kp < 1) S.cast.fx({ key: "pop" + Math.round(kp * 30), cw: 400, ch: 400, draw: (p) => fxPopcorn(p, kp, 4), x: rowX(2) - 0.35, y: rowY(2) + 1.45, z: -0.35, w: 1.1, h: 1.1 });
  },
});

// ================================================================ G. "Foi em Madagascar, na África, em 2002.": the map on the desk
const tMada = W(3, "madagascar"), tAfrica = W(3, "africa"), t2002 = W(3, "2002");
shot({
  name: "map", set: "mesa", light: "room", a: C(3), b: C(4), xf: 5, sun: { az: 160, el: 55 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.05, 2.12, 0.62], look: [0, 0, 0.07], fov: 40 },
    { t: 3.3, pos: [0.04, 1.88, 0.55], look: [0, 0, 0.05], fov: 40 },
  ], u),
  dof: () => ({ cInf: 2, focus: [0, 0, -0.15] }),
  act(S, c) {
    const k = clamp01((c.t - (tMada - LEAD)) / 0.35), kA = clamp01((c.t - (tAfrica - LEAD)) / 0.3), kY = clamp01((c.t - (t2002 - LEAD)) / 0.18);
    desk(S, "map" + Math.round(k * 20) + "|" + Math.round(kA * 10) + "|" + Math.round(kY * 10) + "|" + Math.round(c.t * 10), 700, 960, (p) => fxMap(p, k, kA, c.t, kY), 0, -0.2, 0.7, 0.96, 0.03);
  },
});

// ================================================================ 5. the previous round (golden): red vs blue, clock "89:00"
shot({
  set: "estadio", light: "stadG", a: C(4), b: C(4, 1), sun: { az: 155, el: 13 },
  cam: (u) => keyCam([
    { t: 0, pos: [5.5, 7.0, 3.5], look: [0, 4.6, -40], fov: 42 },
    { t: 2.2, pos: [5.0, 6.6, 1.5], look: [0, 4.7, -40], fov: 41 },
  ], u),
  dof: () => ({ cInf: 2, focus: [0, 1, -18] }),
  act(S, c) {
    S.reset(); S.ball.visible = true;
    board(S, { head: "RODADA ANTERIOR", l: null, clock: "89:00" });
    const u = c.t;
    const runners = [[CAST.r9, -3, -12, [1, -0.3]], [CAST.b9, -1.2, -13.5, [1, -0.2]], [CAST.r4, 2.5, -16, [-0.4, -1]], [CAST.b3, 4.0, -14.5, [-0.2, -1]], [CAST.r7, -6.5, -19, [1, 0.2]], [CAST.r5, 7, -21, [-1, 0]]];
    runners.forEach(([P, x, z, d], i) => {
      const sp = 3.2, nx = x + d[0] * sp * (u - C(4)), nz = z + d[1] * sp * (u - C(4));
      person(S, c, P, { x: nx, y: 0, z: nz, view: "side", dir: d, mode: "march", phase: u * 1.6 + i * 0.37, stride: 1.5, expr: i % 2 ? "stern" : "angry" });
    });
    ballAt(S, [-0.4 + 3.4 * (u - C(4)), BALL_R, -13.0 - 0.6 * (u - C(4))], u * 8);
    S.cheer(u, 0.6);
  },
});

// ================================================================ 6. "um pênalti polêmico, no fim do jogo": the referee points to the spot
const tPen = W(4, "penalti"), tFimJ = W(4, "fim");
shot({
  set: "estadio", light: "stadG", a: C(4, 1), b: C(4, 3), sun: { az: 150, el: 12 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.95, 1.58, -14.4], look: [0.8, 2.75, -40], fov: 42 },
    { t: 2.5, pos: [0.9, 1.56, -15.1], look: [0.8, 2.85, -40], fov: 40 },
  ], u),
  dof: () => ({ cInf: 4, focus: [1.3, 1.5, -20.6] }),
  act(S, c) {
    S.reset(); ballAt(S, [0, BALL_R, -23.5]);
    board(S, { head: "RODADA ANTERIOR", l: null, clock: c.t > tFimJ - LEAD ? "90:00" : "89:59" });
    const blow = c.t > tPen - LEAD;
    person(S, c, CAST.ref, { x: 1.0, y: 0, z: -20.6, expr: blow ? "whistle" : "stern", arms: blow ? (c.t < tPen + 0.55 ? "whistle" : "point") : undefined, pointAng: 0.42, swaps: [tPen] });
    person(S, c, CAST.r6, { x: -0.15, y: 0, z: -21.7, expr: blow ? "angry" : "neutral", arms: blow ? "shrug" : undefined, swaps: [tPen + 0.1] });
    person(S, c, CAST.b9, { x: 2.0, y: 0, z: -22.6, expr: blow ? "cheer" : "neutral", arms: blow ? "cheer" : undefined, armK: c.t * 12, swaps: [tPen + 0.15] });
    person(S, c, CAST.r4, { x: -0.9, y: 0, z: -24.8, expr: blow ? "shock" : "neutral", swaps: [tPen + 0.2] });
    if (blow && c.t < tPen + 0.8) pop(S, this, c, "priii" + Math.round(c.t * 30) % 3, 600, 280, (p) => fxPriii(p, c.t), tPen - LEAD, 3.6, 0.9, 0.42, -0.36, 0.3);
    S.cheer(c.t, blow ? 0.8 : 0.3);
  },
});

// ================================================================ 7. "tirou o título de um dos times": the trophy vanishes in a poof
const tTitulo = W(4, "titulo");
shot({
  set: "estadio", light: "stadG", a: C(4, 3), b: C(5), sun: { az: -150, el: 12 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.7, 1.55, -15.3], look: [0.65, 1.55, -26], fov: 42 },
    { t: 2.1, pos: [0.68, 1.55, -15.9], look: [0.65, 1.55, -26], fov: 40 },
  ], u),
  dof: () => ({ cInf: 4, focus: [0.6, 1.4, -20] }),
  act(S, c) {
    S.reset(); S.ball.visible = false;
    board(S, { head: "RODADA ANTERIOR", l: null, clock: "90:00" });
    S.pedestal.visible = true; S.pedestal.position.set(1.18, 0, -20.4);
    const gone = c.t > tTitulo - LEAD, kp = (c.t - (tTitulo - LEAD)) / 0.6;
    if (!gone) S.cast.fx({ key: "trophy", cw: 300, ch: 420, draw: (p) => fxTrophy(p), x: 1.18, y: 1.1 + 0.42, z: -20.4, w: 0.6, h: 0.84, face: "yaw", kind: "lit" });
    if (kp > 0 && kp < 1) S.cast.fx({ key: "poof" + Math.round(kp * 24), cw: 400, ch: 400, draw: (p) => fxPoof(p, kp), x: 1.18, y: 1.5, z: -20.25, w: 1.5, h: 1.5 });
    person(S, c, CAST.capR, { x: 0.15, y: 0, z: -20.1, expr: gone ? (kp < 0.4 ? "shock" : "sad") : "smile", look: gone ? 0 : 0.8, arms: gone ? undefined : "point", pointAng: -0.15, swaps: [tTitulo] });
  },
});

// ================================================================ 8. "o adversário já era campeão": the green team lifts the trophy
const tCampeao = W(5, "campeao");
shot({
  set: "estadio", light: "stad", a: C(5), b: C(5, 1), sun: { az: 150, el: 40 },
  cam: (u) => keyCam([
    { t: 0, pos: [-3.3, 1.62, 1.15], look: [-11, 2.05, 1.1], fov: 44 },
    { t: 2.0, pos: [-3.7, 1.6, 1.12], look: [-11, 2.1, 1.1], fov: 42 },
  ], u),
  dof: () => ({ cInf: 4, focus: [-8.2, 1.5, 1.0] }),
  act(S, c) {
    S.reset(); S.ball.visible = false;
    const k = c.t * 11;
    person(S, c, CAST.capG, { x: -8.1, y: 0, z: 1.1, expr: "cheer", arms: "trophy", armK: k });
    person(S, c, CAST.g9, { x: -8.5, y: 0, z: 0.3, expr: "cheer", arms: "cheer", armK: k + 1 });
    person(S, c, CAST.g4, { x: -8.6, y: 0, z: 1.95, expr: "laugh", arms: "cheer", armK: k + 2.3 });
    person(S, c, CAST.g11, { x: -9.5, y: 0, z: 1.45, expr: "cheer", arms: "cheer", armK: k + 0.7 });
    const kc = (c.t - C(5)) / 1.9;
    if (kc > 0 && kc < 1) S.cast.fx({ key: "conf" + Math.round(kc * 40), cw: 600, ch: 600, draw: (p) => fxConfetti(p, kc, 5), x: -8.0, y: 3.2, z: 1.2, w: 4.2, h: 4.2 });
    pop(S, this, c, "ribbon", 1000, 320, (p) => fxRibbon(p, "CAMPEÃO!"), tCampeao - LEAD, 4.6, 2.5, 0.8, 0, 1.25);
    S.cheer(c.t, 1);
  },
});

// ================================================================ 9. "o último jogo não valia mais nada": empty stands, "ÚLTIMA RODADA", a fan yawns
const tNada = W(5, "nada");
const nRowZ = (i) => -38.2 - i * 0.85 - 0.25;
shot({
  set: "estadio", light: "stad", a: C(5, 1), b: C(6), sun: { az: 155, el: 40 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.0, 7.4, -13.5], look: [0, 9.6, -50], fov: 38 },
    { t: 0.55, pos: [0.0, 7.2, -14.5], look: [0, 9.5, -50], fov: 38 },
    { t: 1.45, pos: [-1.55, 3.15, -35.2], look: [-2.1, 2.65, -42], fov: 38 },
    { t: 2.4, pos: [-1.6, 3.1, -35.7], look: [-2.1, 2.65, -42], fov: 36 },
  ], u),
  dof: (u) => ({ cInf: 4, focus: rack(u, 0.6, [0, 10, -49], [-2.1, 3.0, nRowZ(2)], 0.9) }),
  act(S, c) {
    S.reset(); S.crowd("sparse"); ballAt(S, [0, BALL_R, 0]);
    board(S, { head: "ÚLTIMA RODADA", l: 0, r: 0 });
    const y = c.t > tNada - LEAD - 0.1;
    person(S, c, CAST.fanB, { x: -2.1, y: rowY(2), z: nRowZ(2) + 0.2, mode: "sit", expr: y ? "yawn" : "bored", swaps: [tNada - 0.1] });
  },
});

// ================================================================ 10. "tinha um plano": the locker room; the coach unveils the plan
const tPlano = W(6, "plano");
shot({
  set: "interior", light: "room", a: C(6), b: C(7), sun: { az: 155, el: 50 },
  cam: (u) => keyCam([
    { t: 0, pos: [-23.95, 1.72, 2.6], look: [-24.4, 1.48, -3.8], fov: 42 },
    { t: 1.5, pos: [-23.97, 1.72, 2.3], look: [-24.4, 1.48, -3.8], fov: 42 },
    { t: 2.95, pos: [-24.0, 1.78, 1.7], look: [-24.35, 1.56, -3.8], fov: 40 },
  ], u),
  dof: () => ({ cInf: 3, focus: [-24.4, 1.8, -3.5] }),
  act(S, c) {
    const rev = c.t > tPlano - LEAD, k = clamp01((c.t - (tPlano - LEAD)) / 0.7), ks = clamp01((c.t - (tPlano - LEAD)) / 0.22);
    S.cast.fx({ key: "tactic" + Math.round(k * 30), cw: 720, ch: 980, draw: (p) => fxTactic(p, k), x: BOARD.x, y: BOARD.y, z: BOARD.z, w: BOARD.w, h: BOARD.h, face: 0, tilt: -0.08, kind: "lit" });
    if (ks < 1) S.cast.fx({ key: "sheet", cw: 720, ch: 980, draw: (p) => fxSheet(p), x: BOARD.x + 0.4 * easeIn(ks), y: BOARD.y + 2.2 * easeIn(ks), z: BOARD.z + 0.03 + 0.3 * ks, w: BOARD.w, h: BOARD.h, face: 0, tilt: -0.08, rot: -0.6 * ks, kind: "lit" });
    person(S, c, CAST.coach, { x: -24.85, y: 0, z: -2.95, expr: rev ? "grin" : "smug", arms: rev ? "point" : "hips", pointAng: -0.25, swaps: [tPlano] });
    person(S, c, CAST.r9, { x: -23.05, y: 0.0, z: -0.6, view: "side", dir: [-0.5, -1], mode: "stand", expr: rev ? "shock" : "neutral", swaps: [tPlano + 0.1] });
  },
});

// ================================================================ 11. "protestar contra a arbitragem": the red team glares at the referee
const tArb = W(7, "arbitragem");
shot({
  set: "estadio", light: "stad", a: C(7), b: C(7, 1), sun: { az: 150, el: 44 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.3, 1.5, -0.4], look: [0.2, 1.75, -14], fov: 42 },
    { t: 2.45, pos: [0.28, 1.5, -1.0], look: [0.2, 1.8, -14], fov: 40 },
  ], u),
  dof: () => ({ cInf: 4, focus: [0.1, 1.5, -5.6] }),
  act(S, c) {
    S.reset(); ballAt(S, [1.2, BALL_R, -5.0]);
    board(S, { head: "ÚLTIMA RODADA", l: 0, r: 0 });
    const g = c.t > tArb - LEAD;
    person(S, c, CAST.ref, { x: 0.1, y: 0, z: -5.6, expr: g ? "nervous" : "neutral", look: g ? -0.7 : 0, swaps: [tArb] });
    person(S, c, CAST.capR, { x: -0.95, y: 0, z: -7.9, expr: "angry", arms: "cross" });
    person(S, c, CAST.r7, { x: 0.55, y: 0, z: -8.6, expr: "angry", arms: "cross" });
    person(S, c, CAST.r4, { x: 1.65, y: 0, z: -7.7, expr: "stern", arms: "hips" });
    person(S, c, CAST.r9, { x: -1.6, y: 0, z: -9.6, expr: "stern", arms: "cross" });
  },
});

// ================================================================ 12. "mas do jeito MAIS estranho possível": the sneaky trio
const tMais = W(7, "mais"), tEstr = W(7, "estranho");
shot({
  name: "trio", set: "estadio", light: "stad", a: C(7, 1), b: C(8), sun: { az: 150, el: 40 },
  cam: (u) => { const T = (t) => t - C(7, 1); return keyCam([
    { t: 0, pos: [0.1, 1.5, -1.6], look: [0.0, 1.3, -20], fov: 44 },
    { t: T(tMais), pos: [0.1, 1.5, -2.0], look: [0.0, 1.3, -20], fov: 43 },
    { t: T(tEstr) + 0.2, pos: [0.08, 1.48, -3.0], look: [0.0, 1.32, -20], fov: 41 },
    { t: 3.2, pos: [0.08, 1.48, -3.2], look: [0.0, 1.33, -20], fov: 40 },
  ], u); },
  dof: () => ({ cInf: 5, focus: [0, 1.5, -7.9] }),
  act(S, c) {
    S.reset(); S.ball.visible = false;
    board(S, { head: "ÚLTIMA RODADA", l: 0, r: 0 });
    const g = c.t > tEstr - LEAD;
    person(S, c, CAST.r7, { x: -0.64, y: 0, z: -8.45, expr: g ? "grin" : "smug", arms: "hips", swaps: [tEstr + 0.05] });
    person(S, c, CAST.r9, { x: 0.64, y: 0, z: -8.55, expr: g ? "grin" : "smug", arms: "cross", swaps: [tEstr + 0.1] });
    person(S, c, CAST.capR, { x: 0, y: 0, z: -7.9, expr: g ? "wink" : "smug", swaps: [tEstr] });
    [[-0.9, 1.85, -8.35, 0], [-0.2, 1.76, -7.75, 0.08], [0.85, 1.86, -8.45, 0.16]].forEach(([x, y, z, d], j) => {
      const ks = (c.t - (tEstr - LEAD) - d) / 0.5;
      if (ks > 0 && ks < 1) S.cast.fx({ key: "spk" + j + Math.round(ks * 16), cw: 200, ch: 200, draw: (p) => fxSpark(p, Math.sin(ks * Math.PI)), x, y, z, w: 0.26, h: 0.26 });
    });
  },
});

// ================================================================ 13. kick-off: the whistle, the tap... and the reds turn around
const tApitou = W(8, "apitou"), tBola = W(8, "bola"), tSaida = W(8, "saida");
const KO = { A: [-0.35, -0.3], B: [1.5, -1.4] };
shot({
  set: "estadio", light: "stad", a: C(8), b: C(8, 1), sun: { az: -150, el: 42 },
  cam: (u) => keyCam([
    { t: 0, pos: [4.2, 3.6, 9.8], look: [0.1, 0.5, -2.6], fov: 42 },
    { t: 3.3, pos: [3.8, 3.3, 8.8], look: [0.1, 0.55, -2.8], fov: 41 },
  ], u),
  dof: () => ({ cInf: 3, focus: [0.5, 1, -1] }),
  act(S, c) {
    S.reset();
    board(S, { head: "ÚLTIMA RODADA", l: 0, r: 0 });
    const t = c.t, wh = t > tApitou - LEAD, tap = tBola - LEAD;
    // ball: on the spot, tapped to B, stopped under his foot
    const kb = clamp01((t - tap) / 0.7);
    ballAt(S, kb > 0 ? lerp3([0, BALL_R, 0], [KO.B[0] - 0.1, BALL_R, KO.B[1] + 0.25], easeOut(kb)) : [0, BALL_R, 0], kb * 9);
    person(S, c, CAST.ref, { x: 2.5, y: 0, z: 0.9, expr: wh ? "whistle" : "neutral", arms: wh && t < tApitou + 0.5 ? "whistle" : undefined, swaps: [tApitou] });
    if (wh && t < tApitou + 0.75) pop(S, this, c, "priii" + Math.round(t * 30) % 3, 600, 280, (p) => fxPriii(p, t), tApitou - LEAD, 5, 1.2, 0.56, 0.35, 0.9);
    // red: A taps then everyone turns to face their own goal (north), one after another
    const turnAt = (i) => tBola + 0.75 + i * 0.16;
    const reds = [[CAST.r9, KO.A[0], KO.A[1]], [CAST.r7, KO.B[0], KO.B[1]], [CAST.r4, -1.9, -3.6], [CAST.r6, 2.2, -4.7], [CAST.capR, 0.2, -6.6]];
    reds.forEach(([P, x, z], i) => {
      const tt = i === 0 ? tSaida - LEAD : turnAt(i), north = t > tt;
      const kick = i === 0 && t > tap - 0.25 && t < tap + 0.45;
      person(S, c, P, { x, y: 0, z, view: "side", dir: north ? [0, -1] : [0, 1], mode: kick ? "kick" : "stand", pose: kick ? clamp01((t - (tap - 0.25)) / 0.5) * 0.7 : 0,
        expr: north && t > turnAt(0) ? "smug" : "neutral" });
    });
    const greens = [[CAST.g9, -1.4, 3.3], [CAST.g5, 1.2, 3.9], [CAST.g4, -0.2, 5.6]];
    greens.forEach(([P, x, z], i) => {
      const puz = t > turnAt(1) + 0.2 + i * 0.08;
      person(S, c, P, { x, y: 0, z, view: "side", dir: [0, -1], mode: "stand", expr: puz ? "confused" : "neutral" });
    });
    S.cheer(t, 0.15);
  },
});

// ================================================================ 14a. "e eles chutaram": the big kick toward their own goal
const tChut = W(8, "chutaram"), T14B = W(8, "pro") - 0.1;
shot({
  set: "estadio", light: "stad", a: C(8, 1), b: T14B, sun: { az: -150, el: 44 },
  cam: (u) => keyCam([
    { t: 0, pos: [6.6, 1.3, -0.7], look: [1.1, 1.2, -2.1], fov: 42 },
    { t: 1.6, pos: [6.3, 1.32, -0.8], look: [1.1, 1.3, -2.3], fov: 41 },
  ], u),
  dof: () => ({ cInf: 4, focus: [2.6, 1.1, -1.7] }),
  act(S, c) {
    S.reset(); board(S, finalBoard(c.t));
    const t = c.t, tc = tChut - LEAD, pose = clamp01((t - (tc - 0.3)) / 0.55);
    person(S, c, CAST.r7, { x: KO.B[0], y: 0, z: KO.B[1], view: "side", dir: [0, -1], mode: "kick", pose: t < tc - 0.3 ? 0 : pose, expr: t < tc ? "angry" : "grin", swaps: [tc] });
    const kb = (t - (tc - 0.05)) / 0.9;
    ballAt(S, kb < 0 ? [KO.B[0] - 0.1, BALL_R, KO.B[1] - 0.45] : arc([KO.B[0] - 0.1, BALL_R, KO.B[1] - 0.45], [0.6, 2.2, -16], kb, 2.6), t * 14);
    person(S, c, CAST.g9, { x: -0.8, y: 0, z: -0.35, view: "side", dir: [0, -1], mode: "stand", expr: t > tc + 0.15 ? "shock" : "confused" });
    S.cheer(t, 0.2);
  },
});

// ================================================================ 14b. "...pro próprio gol": the keeper steps aside, the ball hits the net
shot({
  set: "estadio", light: "stad", a: T14B, b: C(9), sun: { az: 150, el: 42 },
  cam: (u) => keyCam([
    { t: 0, pos: [4.7, 1.5, -24.4], look: [0.9, 1.25, -32.0], fov: 42 },
    { t: 1.3, pos: [4.5, 1.48, -24.9], look: [0.9, 1.22, -32.0], fov: 40 },
  ], u),
  dof: () => ({ cInf: 4, focus: [0.6, 1.2, -31.5] }),
  act(S, c) {
    S.reset(); board(S, finalBoard(c.t));
    const t = c.t, th = tGol1 - LEAD, k = (t - (th - 0.75)) / 0.75;
    if (k < 1) ballAt(S, arc([1.2, 2.4, -17], [0.2, 1.15, -33.6], k, 0.4), t * 14);
    else ballAt(S, [0.2 + 0.3 * clamp01(t - th), Math.max(BALL_R, 1.15 - 3 * (t - th) ** 2 * 3), -33.6 + 0.4 * clamp01((t - th) * 2)], t * 3);
    if (t > th) S.bulge(-1, 0.2, 1.15, 0.5 * Math.exp(-(t - th) / 0.3) * Math.min(1, (t - th) / 0.06));
    person(S, c, CAST.keeperR, { x: 2.1 + 0.5 * smooth((t - T14B) / 0.4), y: 0, z: -31.0, expr: t > th ? "grin" : "smile", arms: "pointL", pointAng: 0.3 });
    if (t > th) pop(S, this, c, "gol", 700, 360, (p) => fxGol(p, t), th, 4.5, 1.35, 0.69, -0.15, 0.95);
    S.cheer(t, t > th ? 0.4 : 0.1);
  },
});

// ================================================================ 15. "De novo.": from behind the net, the ball comes at the lens
const tN1 = tN[0];
shot({
  set: "estadio", light: "stad", a: C(9), b: C(9, 1), sun: { az: -160, el: 40 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.7, 1.45, -36.1], look: [0.3, 1.6, -18], fov: 46 },
    { t: 1.0, pos: [0.7, 1.45, -36.0], look: [0.3, 1.6, -18], fov: 45 },
  ], u),
  dof: () => ({ cInf: 6, focus: [0.4, 1.4, -26] }),
  act(S, c) {
    S.reset(); board(S, finalBoard(c.t));
    const t = c.t, th = tN1 - LEAD + 0.05, k = (t - (th - 0.45)) / 0.45;
    ballAt(S, k < 1 ? arc([2.2, 1.2, -20], [0.5, 1.35, -33.6], k, 0.5) : [0.5, 1.35 - 0.6 * clamp01((t - th) * 2), -33.7], t * 12);
    if (t > th) S.bulge(-1, 0.5, 1.35, 0.6 * Math.exp(-(t - th) / 0.25) * Math.min(1, (t - th) / 0.05));
    person(S, c, CAST.r6, { x: 2.8, y: 0, z: -21.5, expr: "smug", arms: "hips" });
    person(S, c, CAST.r4, { x: -1.6, y: 0, z: -23.5, expr: "grin", arms: t > th ? "shrug" : undefined });
    person(S, c, CAST.keeperR, { x: -2.9, y: 0, z: -30.8, expr: "smile", arms: "wave2", wave: Math.sin(t * 7) });
  },
});

// ================================================================ 16. "E de novo.": the scoreboard ticks over
const tN2 = tN[1];
shot({
  set: "estadio", light: "stad", a: C(9, 1), b: C(9, 2), sun: { az: 150, el: 42 },
  cam: (u) => keyCam([
    { t: 0, pos: [0, 8.8, -12.5], look: [0, 10.4, -50], fov: 38 },
    { t: 1.0, pos: [0, 8.9, -13.6], look: [0, 10.5, -50], fov: 37, roll: 0.0 },
  ], u),
  dof: () => ({ cInf: 3, focus: [0, 11, -49] }),
  act(S, c) {
    S.reset(); S.ball.visible = false;
    board(S, finalBoard(c.t));
    if (c.t > tN2 - LEAD) pop(S, this, c, "gol2", 700, 360, (p) => fxGol(p, c.t), tN2 - LEAD, 9, 3.2, 1.65, 0, -1.6);
    S.cheer(c.t, 0.3);
  },
});

// ================================================================ 17. "E de novo.": the keeper sits and lets it roll in
const tN3 = tN[2];
shot({
  set: "estadio", light: "stad", a: C(9, 2), b: C(9, 3), sun: { az: 150, el: 44 },
  cam: (u) => keyCam([
    { t: 0, pos: [2.5, 1.0, -25.2], look: [0.8, 0.85, -32.5], fov: 42 },
    { t: 1.2, pos: [2.35, 1.0, -25.6], look: [0.8, 0.85, -32.5], fov: 41 },
  ], u),
  dof: () => ({ cInf: 4, focus: [-0.4, 0.8, -30.5] }),
  act(S, c) {
    S.reset(); board(S, finalBoard(c.t));
    const t = c.t, th = tN3 - LEAD + 0.1, k = (t - (th - 0.7)) / 0.7;
    ballAt(S, k < 1 ? lerp3([3.0, BALL_R, -25.8], [1.5, BALL_R, -33.5], clamp01(k)) : [1.5, BALL_R, -33.6], t * 6);
    if (t > th) S.bulge(-1, 1.5, 0.3, 0.3 * Math.exp(-(t - th) / 0.3) * Math.min(1, (t - th) / 0.05));
    person(S, c, CAST.keeperR, { x: 0.45, y: 0, z: -30.4, mode: "sit", expr: t > th - 0.3 ? "yawn" : "bored", swaps: [th - 0.3] });
  },
});

// ================================================================ 18. "um gol contra a cada 36 segundos": the stopwatch, the board racing
const t36 = W(9, "36");
shot({
  set: "estadio", light: "stad", a: C(9, 3), b: C(10), sun: { az: 150, el: 42 },
  cam: (u) => keyCam([
    { t: 0, pos: [0, 8.6, -13.5], look: [0, 5.2, -50], fov: 40 },
    { t: 2.8, pos: [0, 8.5, -14.6], look: [0, 5.3, -50], fov: 39 },
  ], u),
  dof(u) { return { cInf: 1.4, focus: inFront(this, u, 1.6).toArray() }; },
  act(S, c) {
    S.reset(); S.ball.visible = false;
    board(S, finalBoard(c.t));
    const sec = ((c.t - C(9, 3)) * 52) % 60, k = clamp01((c.t - (t36 - LEAD)) / 0.25);
    pop(S, this, c, "watch" + Math.round(sec * 2) + "|" + Math.round(k * 8), 720, 900, (p) => fxWatch(p, sec, k), C(9, 3), 1.6, 0.36, 0.45, 0, -0.07, { dur: 0.25 });
    S.cheer(c.t, 0.25);
  },
});

// ================================================================ 19. "o time campeão só ficava parado": the greens stand and watch balls fly by
const tParado = W(10, "parado");
shot({
  set: "estadio", light: "stad", a: C(10), b: C(10, 2), sun: { az: 150, el: 42 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.2, 1.55, -5.8], look: [0.1, 1.25, 6], fov: 40 },
    { t: 2.75, pos: [0.15, 1.55, -4.9], look: [0.1, 1.27, 6], fov: 38 },
  ], u),
  dof: () => ({ cInf: 4, focus: [0, 1.4, 2.2] }),
  act(S, c) {
    S.reset(); board(S, finalBoard(c.t));
    const t = c.t;
    // a ball every 0.9 s from the right of frame, over everyone's heads toward the north goal (behind the camera)
    const ph = (t - C(10)) / 0.9, i = Math.floor(ph), k = ph - i;
    ballAt(S, arc([-2.5 + 4 * (i % 2), 0.6, 9], [0.6 - 1.2 * (i % 2), 3.0, -9], k, 1.6), t * 12);
    const look = clamp01(1 - k * 1.4) * 1.6 - 0.8;
    const greens = [[CAST.g9, -1.5, 2.6], [CAST.g5, -0.5, 2.2], [CAST.capG, 0.55, 2.4], [CAST.g4, 1.6, 2.9]];
    greens.forEach(([P, x, z], j) => person(S, c, P, { x, y: 0, z, expr: t > tParado - LEAD ? (j % 2 ? "bored" : "neutral") : "neutral", look: -look, swaps: [tParado] }));
  },
});

// ================================================================ 20. "olhando, sem entender nada": one of them, question marks
const tEnt = W(10, "entender");
shot({
  set: "estadio", light: "stad", a: C(10, 2), b: C(11), sun: { az: 150, el: 42 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.15, 1.5, -3.3], look: [0.0, 1.42, 4], fov: 36 },
    { t: 2.4, pos: [0.12, 1.5, -2.9], look: [0.0, 1.44, 4], fov: 35 },
  ], u),
  dof: () => ({ cInf: 5, focus: [0, 1.6, 0.7] }),
  act(S, c) {
    S.reset(); board(S, finalBoard(c.t));
    const t = c.t;
    const ph = (t - C(10, 2)) / 1.1, i = Math.floor(ph), k = ph - i;
    ballAt(S, arc([4.5, 0.6, 7], [-4.5, 2.2, 5], k, 1.0), t * 12);
    person(S, c, CAST.g9, { x: 0, y: 0, z: 0.7, expr: t > tEnt - LEAD ? "confused" : "neutral", look: Math.sin(t * 3) * 0.8, headTilt: t > tEnt - LEAD ? 6 : 0, swaps: [tEnt] });
    [[-0.28, 2.33, 0], [0.05, 2.5, 0.12], [0.33, 2.36, 0.24]].forEach(([dx, y, d], j) => {
      const kq = (t - (tEnt - LEAD) - d) / 0.2;
      if (kq > 0) { const s = 0.4 + 0.6 * easeOut(kq) + 0.15 * Math.sin(clamp01(kq) * Math.PI); S.cast.fx({ key: "q" + j, cw: 220, ch: 300, draw: (p) => fxQ(p, j === 1 ? "#ffffff" : "#f4cf3a"), x: dx, y: y + 0.04 * Math.sin(t * 6 + j), z: 0.55, w: 0.24 * s, h: 0.33 * s, rot: (j - 1) * 0.25 }); }
    });
  },
});

// ================================================================ 21. "no fim, foram 149 gols contra": the stuffed goal, the board lands on 149
shot({
  set: "estadio", light: "stad", a: C(11), b: C(12), sun: { az: 150, el: 40 },
  cam: (u) => keyCam([
    { t: 0, pos: [1.6, 1.8, -24.0], look: [0, 2.3, -40], fov: 42 },
    { t: 1.3, pos: [1.6, 1.85, -23.4], look: [0, 2.6, -40], fov: 42 },
    { t: 3.95, pos: [2.0, 2.6, -15.5], look: [0, 6.0, -42], fov: 46 },
  ], u),
  dof: (u) => ({ cInf: 3, focus: rack(u, 1.4, [0, 1.6, -32.5], [0, 6, -40], 2.0) }),
  act(S, c) {
    S.reset(); S.ball.visible = false; S.pileGoal.visible = true;
    board(S, finalBoard(c.t));
    const t = c.t, wh = t > tFim - LEAD;
    person(S, c, CAST.ref, { x: 3.6, y: 0, z: -26.0, expr: wh ? "whistle" : "neutral", arms: wh && t < tFim + 0.7 ? "whistle" : undefined, swaps: [tFim] });
    if (wh && t < tFim + 0.85) pop(S, this, c, "priii" + Math.round(t * 30) % 3, 600, 280, (p) => fxPriii(p, t), tFim - LEAD, 4.5, 1.2, 0.56, 0.65, 0.6);
    person(S, c, CAST.keeperR, { x: -4.6, y: 0, z: -31.0, expr: t > t149 - LEAD ? "grin" : "smile", arms: "hips" });
    S.cheer(t, t > t149 - LEAD ? 0.7 : 0.2);
  },
});

// ================================================================ 22. "mas a história não acaba aí": the newspaper spins onto the desk
const tHist = W(12, "historia");
shot({
  set: "mesa", light: "room", a: C(12), b: C(12, 1), xf: 5, sun: { az: 160, el: 55 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.05, 2.15, 0.63], look: [0, 0, 0.07], fov: 40 },
    { t: 2.0, pos: [0.04, 1.92, 0.56], look: [0, 0, 0.05], fov: 40 },
  ], u),
  dof: () => ({ cInf: 2, focus: [0, 0, -0.15] }),
  act(S, c) {
    const k = easeOut((c.t - C(12)) / Math.max(0.3, tHist - C(12) + 0.1));
    desk(S, "news", 720, 960, (p) => fxNews(p), 0, -0.22, 0.72, 0.96, (1 - k) * 7.5 + 0.04, 0.004 + (1 - k) * 0.9);
  },
});

// ================================================================ 23. "o recorde que eles quebraram": the plaque's glass cracks
const tQueb = W(12, "quebraram");
shot({
  set: "interior", light: "room", a: C(12, 1), b: C(12, 2), sun: { az: 150, el: 50 },
  cam: (u) => keyCam([
    { t: 0, pos: [24.1, 2.3, -1.6], look: [24.0, 2.35, -6], fov: 40 },
    { t: 1.8, pos: [24.05, 2.32, -2.2], look: [24.0, 2.38, -6], fov: 38 },
  ], u),
  dof: () => ({ cInf: 3, focus: [24, 2.6, -6] }),
  act(S, c) {
    const th = tQueb - LEAD, kc = clamp01((c.t - th) / 0.12), sh = shake(c.t - th, 0, 0.02);
    S.cast.fx({ key: "plaque" + Math.round(kc * 6), cw: 720, ch: 900, draw: (p) => fxPlaque(p, kc), x: PLAQUE.x + sh, y: PLAQUE.y, z: PLAQUE.z, w: PLAQUE.w, h: PLAQUE.h, face: 0, kind: "lit" });
    const kb = (c.t - (th - 0.35)) / 0.35;
    if (kb > 0 && kb < 1.6) {
      const P = kb < 1 ? lerp3([24.75, 1.75, -2.9], [24.35, 3.0, -5.9], kb) : lerp3([24.35, 3.0, -5.9], [24.9, 1.0, -4.4], kb - 1);
      S.cast.fx({ key: "fball" + Math.round(kb * 10), cw: 200, ch: 200, draw: (p) => fxBall(p, kb * 6), x: P[0], y: P[1], z: P[2], w: 0.36, h: 0.36 });
    }
  },
});

// ================================================================ 24. "era de 1885": the old team photo; the year stamps on
const t1885 = W(12, "1885");
shot({
  set: "mesa", light: "room", a: C(12, 2), b: C(13), xf: 4, sun: { az: 160, el: 55 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.06, 2.12, 0.62], look: [0, 0, 0.07], fov: 40 },
    { t: 2.7, pos: [0.05, 1.9, 0.55], look: [0, 0, 0.05], fov: 40 },
  ], u),
  dof: () => ({ cInf: 2, focus: [0, 0, -0.15] }),
  act(S, c) {
    const k = clamp01((c.t - (t1885 - LEAD)) / 0.15);
    desk(S, "photo1885" + Math.round(k * 6), 760, 980, (p) => fx1885(p, k), 0, -0.2, 0.74, 0.955, -0.04);
  },
});

// ================================================================ 25. "foi parar no Guinness": the record book opens on 149 x 0
const tGuin = W(13, "guinness"), tFut = W(13, "futebol");
shot({
  set: "mesa", light: "room", a: C(13), b: C(13, 1), sun: { az: 160, el: 55 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.05, 2.14, 0.63], look: [0, 0, 0.07], fov: 40 },
    { t: 3.5, pos: [0.04, 1.9, 0.55], look: [0, 0, 0.05], fov: 40 },
  ], u),
  dof: () => ({ cInf: 2, focus: [0, 0, -0.15] }),
  act(S, c) {
    const k = easeOut((c.t - (tGuin - LEAD)) / 0.5);
    desk(S, "book" + Math.round(k * 24), 760, 980, (p) => fxRecord(p, k), 0, -0.2, 0.74, 0.955, 0.02);
    const kg = clamp01((c.t - (tFut - LEAD)) / 0.3) * clamp01(1 - (c.t - tFut - 0.6) / 0.5);
    if (kg > 0) S.cast.fx({ key: "bookglow" + Math.round(kg * 8), cw: 256, ch: 256, draw: (p) => fxGlow(p, "255,236,170"), x: 0, y: 0.03, z: -0.36, w: 0.4 * (0.6 + 0.4 * kg), h: 0.4 * (0.6 + 0.4 * kg), flat: true, kind: "soft", opacity: kg });
  },
});

// ================================================================ 26. "o recorde anterior: 36 a 0, na Escócia": the chalk slate + the saltire
const t36b = W(13, "36"), tEsc = W(13, "escocia");
shot({
  set: "mesa", light: "room", a: C(13, 1), b: C(14), sun: { az: 160, el: 55 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.06, 2.14, 0.63], look: [0, 0, 0.07], fov: 40 },
    { t: 3.4, pos: [0.05, 1.9, 0.55], look: [0, 0, 0.05], fov: 40 },
  ], u),
  dof: () => ({ cInf: 2, focus: [0, 0, -0.15] }),
  act(S, c) {
    const kn = clamp01((c.t - (t36b - LEAD)) / 0.2), ke = clamp01((c.t - (tEsc - LEAD)) / 0.25), w = c.t * 3;
    desk(S, "scot" + Math.round(w * 4) % 75 + "|" + Math.round(kn * 6) + "|" + Math.round(ke * 6), 760, 980, (p) => fxScot(p, w, ke, kn), 0, -0.2, 0.74, 0.955, 0.03);
  },
});

// ================================================================ 27. "a federação não achou graça nenhuma": three stern officials, the gavel
const tGraca = W(14, "graca");
shot({
  set: "interior", light: "room", a: C(14), b: C(14, 1), sun: { az: 150, el: 48 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.12, 1.45, 3.3], look: [0.0, 0.92, -3.4], fov: 44 },
    { t: 2.85, pos: [0.1, 1.45, 2.8], look: [0.0, 0.95, -3.4], fov: 42 },
  ], u),
  dof: () => ({ cInf: 3, focus: [0, 1.4, -3.4] }),
  act(S, c) {
    const t = c.t, tg = tGraca - LEAD, up = clamp01((t - (tg - 0.35)) / 0.3), down = clamp01((t - tg) / 0.06);
    S.gavel.rotation.set(0, 0.6, -(up - down) * 0.9); S.gavel.position.y = 0.95 + 0.25 * (up - down);
    [0, 1, 2].forEach((i) => person(S, c, CAST.off(i), { x: [-1.05, 0, 1.05][i], y: 0.6, z: -3.35, mode: "sit", expr: t > tg ? (i === 1 ? "angry" : "stern") : (i === 2 ? "bored" : "stern"), arms: i === 1 ? undefined : "cross", swaps: [tGraca] }));
    S.cast.fx({ key: "mgflag" + Math.round(t * 8) % 50, cw: 700, ch: 470, draw: (p) => fxMGFlag(p, t * 2.5), x: FLAG.x, y: FLAG.y, z: FLAG.z, w: FLAG.w, h: FLAG.h, face: 0, kind: "lit" });
  },
});

// ================================================================ 28. "o técnico levou 3 anos de suspensão": SUSPENSO / 3 ANOS
const tSusp = W(14, "suspensao"), t3 = W(14, "3");
shot({
  set: "interior", light: "room", a: C(14, 1), b: C(15), sun: { az: 150, el: 48 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.0, 1.5, 3.4], look: [-0.05, 1.12, -3], fov: 40 },
    { t: 2.65, pos: [0.0, 1.5, 2.9], look: [-0.05, 1.14, -3], fov: 38 },
  ], u),
  dof: () => ({ cInf: 4, focus: [-0.3, 1.5, -1.0] }),
  act(S, c) {
    const t = c.t, ts = tSusp - LEAD;
    S.gavel.rotation.set(0, 0.6, 0); S.gavel.position.y = 0.95;
    [0, 1, 2].forEach((i) => person(S, c, CAST.off(i), { x: [-1.05, 0, 1.05][i], y: 0.6, z: -3.35, mode: "sit", expr: "stern", arms: "cross" }));
    person(S, c, CAST.coach, { x: -0.1, y: 0, z: -0.9, expr: t > t3 - LEAD ? (t > ts ? "sad" : "nervous") : "smug", swaps: [t3, tSusp] });
    pop(S, this, c, "susp3", 760, 380, (p) => fxStamp2(p, "SUSPENSO", "3 ANOS"), ts, 2.2, 0.74, 0.37, 0, 0.36, { slam: true, dur: 0.12, rot: -0.12 });
  },
});

// ================================================================ 29. the captain of the national team, the flag, SUSPENSO
const tCap = W(15, "capitao"), tMad2 = W(15, "madagascar"), tSusp2 = W(15, "suspenso");
shot({
  set: "estadio", light: "stad", a: C(15), b: C(16), sun: { az: 150, el: 42 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.45, 1.15, -14.4], look: [0.2, 1.15, -40], fov: 40 },
    { t: 4.7, pos: [0.4, 1.15, -15.6], look: [0.2, 1.2, -40], fov: 38 },
  ], u),
  dof: () => ({ cInf: 4, focus: [0.2, 1.5, -19.6] }),
  act(S, c) {
    S.reset(); S.ball.visible = false;
    board(S, { head: "FIM DE JOGO", l: 149, r: 0 });
    const t = c.t, kf = easeOut((t - (tMad2 - LEAD - 0.5)) / 0.6);
    if (kf > 0) S.cast.fx({ key: "bigflag" + Math.round(t * 8) % 60, cw: 700, ch: 470, draw: (p) => fxMGFlag(p, t * 2.2), x: 0, y: 2.6 + 2.8 * kf, z: -41.4, w: 9.5, h: 6.4, face: 0, kind: "lit" });
    const ts = tSusp2 - LEAD;
    person(S, c, CAST.nat, { x: 0.2, y: 0, z: -19.6, expr: t > ts ? "sad" : "smile", arms: t > ts ? undefined : "hips", swaps: [tSusp2] });
    pop(S, this, c, "susp2", 760, 380, (p) => fxStamp2(p, "SUSPENSO", "ATÉ O FIM DA TEMPORADA"), ts, 2.2, 0.8, 0.4, 0, 0.42, { slam: true, dur: 0.12, rot: 0.08 });
    S.cheer(t, 0.5);
  },
});

// ================================================================ 30. "perder de 149 a 0 já é ruim": the red team slumps under the board
const tRuim = W(16, "ruim");
shot({
  set: "estadio", light: "stad", a: C(16), b: C(16, 1), sun: { az: 150, el: 40 },
  cam: (u) => keyCam([
    { t: 0, pos: [0.12, 1.6, -12.9], look: [0.1, 3.6, -45], fov: 44 },
    { t: 3.2, pos: [0.1, 1.6, -13.6], look: [0.1, 3.75, -45], fov: 42 },
  ], u),
  dof: () => ({ cInf: 3, focus: [0, 1.5, -18.5] }),
  act(S, c) {
    S.reset(); S.ball.visible = false;
    board(S, { head: "FIM DE JOGO", l: 149, r: 0 });
    const t = c.t, sl = t > tRuim - LEAD;
    [[CAST.r9, -0.68, -18.6], [CAST.r7, 0.1, -18.2], [CAST.r4, 0.88, -18.8]].forEach(([P, x, z], i) =>
      person(S, c, P, { x, y: 0, z, expr: sl ? (i === 1 ? "pained" : "sad") : "neutral", tilt: sl ? (i - 1) * 4 : 0, headTilt: sl ? 10 : 0, swaps: [tRuim] }));
  },
});

// ================================================================ 31. "de propósito... e ainda ser punido": coach + captain on the bench; PUNIDOS
const tProp = W(16, "proposito"), tPun = W(16, "punido");
shot({
  set: "estadio", light: "stad", a: C(16, 1), b: C(16, 3), sun: { az: -150, el: 44 },
  cam: (u) => keyCam([
    { t: 0, pos: [-18.4, 1.25, -6.4], look: [-23.7, 0.72, -6.45], fov: 40 },
    { t: 3.2, pos: [-19.0, 1.23, -6.42], look: [-23.7, 0.74, -6.45], fov: 38 },
  ], u),
  dof: () => ({ cInf: 4, focus: [-23.5, 1.0, -6.4] }),
  act(S, c) {
    S.reset(); S.ball.visible = false; board(S, { head: "FIM DE JOGO", l: 149, r: 0 });
    const t = c.t, w = t > tProp - LEAD, pn = t > tPun - LEAD;
    person(S, c, CAST.coach, { x: -23.45, y: 0.36, z: -6.88, mode: "sit", expr: pn ? "shock" : w ? "wink" : "neutral", swaps: [tProp, tPun] });
    person(S, c, CAST.capR, { x: -23.45, y: 0.36, z: -6.0, mode: "sit", expr: pn ? "sad" : w ? "smug" : "neutral", swaps: [tProp + 0.07, tPun + 0.05] });
    pop(S, this, c, "punidos", 760, 380, (p) => fxStamp2(p, "PUNIDOS", ""), tPun - LEAD, 2.0, 0.66, 0.33, 0, 0.36, { slam: true, dur: 0.12, rot: -0.1 });
    S.cheer(t, 0.2);
  },
});

// ================================================================ 32. "é outro nível": the keeper on top of a mountain of balls
const tNivel = W(16, "nivel");
shot({
  set: "estadio", light: "stad", a: C(16, 3), b: DURATION + 1, sun: { az: 150, el: 40 },
  cam: (u) => keyCam([
    { t: 0, pos: [1.0, 2.6, -23.4], look: [0, 3.9, -32], fov: 42 },
    { t: 1.75, pos: [0.55, 5.0, -26.2], look: [0, 4.75, -32], fov: 40 },
  ], u),
  dof: () => ({ cInf: 3, focus: [0, 4.6, -30.2] }),
  act(S, c) {
    S.reset(); S.ball.visible = false; S.pileBig.visible = true;
    board(S, { head: "FIM DE JOGO", l: 149, r: 0 });
    const t = c.t, top = S.pileBig.userData.top;
    person(S, c, CAST.keeperR, { x: 0, y: top - 0.25, z: -30.2, mode: "sit", expr: "grin", arms: "wave2", wave: Math.sin(t * 8) });
    const ks = (t - (tNivel - LEAD)) / 0.6;
    if (ks > 0 && ks < 1) S.cast.fx({ key: "spark2" + Math.round(ks * 16), cw: 200, ch: 200, draw: (p) => fxSpark(p, Math.sin(ks * Math.PI)), x: 0.5, y: top + 1.25, z: -29.9, w: 0.45, h: 0.45 });
    S.cheer(t, 0.8);
  },
});

// ---------------- shot names (the audio build places its sections by name) ----------------
const MID = ["prev", "pen", "trophy", "champ", "last", "plan", "protest", "trio", "kick", "kick2", "goal", "dn1", "dn2", "dn3", "watch", "parado",
  "confused", "pile", "news", "plaque", "y1885", "book", "scot", "fed", "coach", "cap", "sad", "bench", "final"];
SHOTS.slice(SHOTS.length - MID.length).forEach((s, i) => { s.name = MID[i]; });

// ---------------- sound cues (seconds), read by the audio build from window.TIMELINE.cues ----------------
export const CUES = {
  antes: tAntes - LEAD, rel: T_REL, hit: T_HIT, imag: tImag, hitC1: HIT_C1, hitC2: HIT_C2, kickC3: HIT_C3 - 0.32, hitC3: HIT_C3, t149h, land149: T149L,
  prop1: tProp1 - LEAD, absurda: tAbsurda - LEAD, mada: tMada - LEAD, africa: tAfrica - LEAD, y2002: t2002 - LEAD,
  pen: tPen - LEAD, fimJ: tFimJ - LEAD, titulo: tTitulo - LEAD, campeao: tCampeao - LEAD, nada: tNada - LEAD, plano: tPlano - LEAD, arb: tArb - LEAD,
  estr: tEstr - LEAD, apitou: tApitou - LEAD, bola: tBola - LEAD, chut: tChut - LEAD, gol1: tGol1 - LEAD, n1: tN1 - LEAD + 0.05, n2: tN2 - LEAD,
  n3: tN3 - LEAD + 0.1, t36: t36 - LEAD, parado: tParado - LEAD, ent: tEnt - LEAD, fim: tFim - LEAD, t149: t149 - LEAD, hist: tHist,
  queb: tQueb - LEAD, y1885: t1885 - LEAD, guin: tGuin - LEAD, fut: tFut - LEAD, n36: t36b - LEAD, esc: tEsc - LEAD, graca: tGraca - LEAD,
  susp: tSusp - LEAD, susp2: tSusp2 - LEAD, ruim: tRuim - LEAD, prop: tProp - LEAD, pun: tPun - LEAD, nivel: tNivel - LEAD,
  cuts: SHOTS.map((s) => s.a), sets: SHOTS.map((s) => s.set), names: SHOTS.map((s) => s.name),
  starts: Object.fromEntries(SHOTS.map((s) => [s.name, s.a])),
};

// ---------------- timeline helpers ----------------
for (const s of SHOTS) { s.fa = Math.round(s.a * FPS); s.fb = Math.min(TOTAL, Math.round(s.b * FPS)); s.dur = s.b - s.a; }
SHOTS[SHOTS.length - 1].fb = TOTAL;
export const FLASH_AT = T_HIT;
export const shotAt = (f) => SHOTS.find((s) => f >= s.fa && f < s.fb) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f) => {
  const s = shotAt(f), i = SHOTS.indexOf(s);
  if (s.xf && i > 0 && f < s.fa + s.xf) return [{ shot: SHOTS[i - 1], alpha: 1 }, { shot: s, alpha: (f - s.fa + 1) / (s.xf + 1) }];
  return [{ shot: s, alpha: 1 }];
};
/** white flash when the ball hits the lens (spans the cut into the aerial shot) */
export const flashAt = (f) => { const d = f - Math.round(T_HIT * FPS); return d >= 0 && d < 7 ? [1, 0.95, 0.8, 0.6, 0.4, 0.22, 0.1][d] : 0; };
export { V, LINES, W, person, board, CAST, keyCam, inFront };
