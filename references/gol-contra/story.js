// Shot plan for "Esse time fez gol contra de propósito" (Barbados x Granada, 1994), timed to timing.js (narration 62.6 s,
// 13 lines). Lines: 0 hook (the Barbados defender with the ball in front of his own goal; he kicks it in), 1 the smartest
// play ever (a light bulb), 2 1994, Barbados x Granada, a place in the Caribbean Cup, 3 the crazy rule (no draws, a golden
// goal is worth two), 4 Barbados needs +2, it's 2-1, 3 minutes left, 5 the defender passes back... and shoots into his own
// net, 6 2-2: extra time, where a goal is worth two, 7 imagine YOU in Grenada's team, 8 Grenada attacks both goals and
// Barbados defends both, 9 the golden goal: 4-2, through, 10 Grenada's coach: they didn't know which goal to attack, 11 ...
// the rule's author belongs in a madhouse, 12 genius or cheating? comment.
// Every reaction lands 2 frames before its word; cameras glide on smootherstep keys; cuts between places dissolve (3 frames).
// Barbados defends the NORTH goal (z -32, the scoreboard behind it); Grenada the SOUTH goal (z +32).
import * as THREE from "three";
import { DURATION, PHRASES } from "./timing.js";
import { fxScore, fxBigStamp, fxRibbon, fxQ, fxGol, fxGolContra, fxConfetti, fxSpark, fxShh, fxBulb, fxNum, fxYear, fxTitle,
  fxName, fxComment, fxVersus, fxRules, fxArrows2 } from "./src/toonx.js";
import { lidAt } from "./cast.js";
import { SCORE, BALL_R } from "./world.js";

export const FPS = 30;
export const TOTAL = Math.round(DURATION * FPS);
const LEAD = 2 / FPS;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => { const u = clamp01(x); return u * u * u * (u * (u * 6 - 15) + 10); };
const easeOut = (x) => 1 - (1 - clamp01(x)) ** 3;
const lerp = (a, b, k) => a + (b - a) * k;
const lerp3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const V = (a) => new THREE.Vector3(...a);

// ---------------- narration lookup ----------------
const LINES = [];
for (const p of PHRASES) { const L = (LINES[p.line] ??= { a: p.a, b: p.b, words: [] }); L.b = p.b; L.words.push(...p.words); }
const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[.,:;!?…]/g, "").toLowerCase();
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
const flat = (S, key, cw, ch, draw, x, y, z, w, h, rot = 0) => S.cast.fx({ key, cw, ch, draw, x, y, z, w, h, flat: true, rot, kind: "lit" });
const spark = (S, c, t0, P, size = 0.3) => { const k = (c.t - t0) / 0.55; if (k > 0 && k < 1) S.cast.fx({ key: "spark" + Math.round(k * 14), cw: 200, ch: 200, draw: (p) => fxSpark(p, Math.sin(k * Math.PI)), x: P[0], y: P[1], z: P[2], w: size, h: size }); };
const ballAt = (S, P, spin = 0) => { const b = S.ball; b.visible = true; b.position.set(P[0], P[1], P[2]); b.rotation.set(spin, spin * 0.6, spin * 0.3); };
const arc = (A, B, k, h) => { const p = lerp3(A, B, clamp01(k)); p[1] += h * 4 * clamp01(k) * (1 - clamp01(k)); return p; };

// ---------------- cast ----------------
const BLUE = "#2350b8", GOLDK = "#f4cf3a", RED = "#d7262e", GREEN = "#1f8a4a";
const KITS = {
  bar: { shirt: BLUE, shorts: GOLDK, socks: BLUE, numCol: GOLDK, collar: GOLDK },
  barC: { shirt: BLUE, shorts: GOLDK, socks: BLUE, numCol: GOLDK, collar: GOLDK, captain: true },
  barGK: { shirt: "#2fa35a", shorts: "#1f2a44", socks: "#2fa35a", gloves: "#ffffff", longSleeve: true, numCol: "#1f2a44", collar: "#1f2a44" },
  grn: { shirt: RED, shorts: GREEN, socks: GOLDK, numCol: GOLDK, collar: GOLDK },
  grnGK: { shirt: "#2a2a30", shorts: "#2a2a30", socks: GOLDK, gloves: "#ffffff", longSleeve: true, numCol: GOLDK, collar: GOLDK },
};
const SK = ["#8d5a3b", "#7a4a30", "#a06a46", "#6a4028", "#b07a52", "#5a3826", "#9a6440"];
const HAIR = ["#1e1410", "#2b1d16", "#1e1410", "#3a2a1e"];
const plr = (team, num, i, extra = {}) => ({ o: { jacket: KITS[team].shirt, pants: KITS[team].shorts, boots: "#24242a", hat: i % 5 === 3 ? undefined : "hair",
  hair: HAIR[i % 4], skin: SK[(i * 3 + num) % SK.length], kit: { ...KITS[team], num }, ...extra }, seed: 300 + i * 7 + num });
const CAST = {
  zag: plr("bar", 4, 2), gkB: plr("barGK", 1, 6), b9: plr("bar", 9, 1), b10: plr("barC", 10, 4), b7: plr("bar", 7, 8), b5: plr("bar", 5, 3), b11: plr("bar", 11, 9),
  g10: plr("grn", 10, 5), g9: plr("grn", 9, 7), g7: plr("grn", 7, 10), g4: plr("grn", 4, 12), g11: plr("grn", 11, 13), gkG: plr("grnGK", 1, 14),
  coach: { o: { jacket: RED, pants: GREEN, boots: "#1e1e22", hat: "cap", cap: GOLDK, hair: "#2b1d16", skin: "#7a4a30", build: "stout", buttons: GOLDK, moustache: "#2b1d16" }, seed: 371 },
  // "you": the same face as the viewer character of the other films, here in Grenada's red shirt
  voce: { o: { jacket: RED, pants: GREEN, boots: "#24242a", hat: "hair", hair: "#2b1d16", skin: "#d9a07c", kit: { ...KITS.grn, num: 12 } }, seed: 241 },
};
export { CAST, person };

// ---------------- word times ----------------
const tProp = R(0, "propósito"), tContra0 = R(0, "contra"), tGenial = R(1, "genial"), tTalvez = R(1, "talvez");
const t1994 = R(2, "1994"), tBarb = R(2, "barbados"), tValendo = R(2, "valendo");
const tRegra = R(3, "regra"), tEmpatar = R(3, "empatar"), tProrr3 = R(3, "prorrogação"), tDois3 = R(3, "dois");
const tPrecisava = R(4, "precisava"), tDois4 = R(4, "dois"), tPlacar = R(4, "2"), tFaltavam = R(4, "faltavam");
const tToca = R(5, "toca"), tRecebe = R(5, "recebe"), tChuta = R(5, "chuta"), tProprio = R(5, "próprio");
const t22 = R(6, "2"), tEmpate = R(6, "empate"), tDois6 = R(6, "dois");
const tImag = R(7, "imagina"), tEntend = R(7, "entendendo"), tTres7 = R(7, "três");
const tAtacar = R(8, "atacar"), tDois8 = R(8, "dois"), tPorque = R(8, "porque"), tDefende = R(8, "defende");
const tProrr9 = R(9, "prorrogação"), tOuro = R(9, "ouro"), tDois9 = R(9, "dois"), t42 = R(9, "4"), tClass = R(9, "classificado");
const tTecnico = R(10, "técnico"), tNem = R(10, "nem"), tAtacar10 = R(10, "atacar");
const tInventou = R(11, "inventou"), tHosp = R(11, "hospício");
const tVoce12 = R(12, "você"), tGenial12 = R(12, "genial"), tTrapaca = R(12, "trapaça"), tComenta = R(12, "comenta");
const HIT1 = tProp + 0.12;   // the hook's own goal hits the net
const HIT2 = tProprio + 0.1; // the real one
const HIT3 = tOuro + 0.08;   // the golden goal

// ---------------- the scoreboard: Barbados (blue, left) x Grenada (red, right) ----------------
const scoreAt = (t) => (t < HIT2 - 0.02 ? [2, 1] : t < HIT3 ? [2, 2] : [4, 2]);
const board = (S, t, o = {}) => {
  const [l, r] = o.score ?? scoreAt(t);
  const head = o.head ?? (t < HIT2 ? "BARBADOS × GRANADA" : t < tProrr9 ? "EMPATE" : t < HIT3 ? "PRORROGAÇÃO" : "FIM DE JOGO");
  const clock = o.clock ?? (t < HIT2 ? "87'" : t < tProrr9 ? "90'" : "94'");
  const st = { head, l, r, clock, flash: Math.round((o.flash ?? 0) * 6) / 6, cl: BLUE, cr: RED, nl: "BAR", nr: "GRN" };
  S.cast.fx({ key: "score|" + JSON.stringify(st), cw: 1000, ch: 640, draw: (p) => fxScore(p, st), x: SCORE.x, y: SCORE.y, z: SCORE.z, w: SCORE.w, h: SCORE.h, face: 0 });
};
const flashFor = (t, th) => { const d = t - th; return d >= 0 && d < 0.5 ? 1 - d / 0.5 : 0; };

export const SHOTS = [];
const shot = (o) => { o.id = SHOTS.length + 1; SHOTS.push(o); return o; };

// ================================================================ 0a. HOOK: "Espera. Esse time fez gol contra..."
// The Barbados no. 4 in front of his own goal, ball at his feet, finger to his lips; then a thumb over his shoulder at the net.
shot({
  name: "hookA", set: "estadio", light: "stad", a: 0, b: C(0, 2), sun: { az: 200, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [0.55, 1.42, -25.7], look: [0.05, 1.5, -29.0], fov: 40, roll: -0.03 }, { t: 2.6, pos: [0.5, 1.44, -26.2], look: [0.05, 1.5, -29.0], fov: 39 }], u),
  dof: () => ({ cInf: 3, focus: [0, 1.4, -28.6] }),
  act(S, c) {
    S.reset(); board(S, c.t);
    const t = c.t, tThumb = tContra0 - 0.3;
    person(S, c, CAST.zag, { x: 0, y: 0, z: -28.6, expr: t < tThumb ? "sly" : "smug", arms: t < tThumb ? "whisperL" : "pointL", pointAng: 2.3, swaps: [tThumb] });
    ballAt(S, [0.35, BALL_R, -28.25]);
    person(S, c, CAST.gkB, { x: 2.0, y: 0, z: -31.0, expr: "bored", arms: "cross" });
    pop(S, this, c, "psiuG", 500, 300, (p) => fxShh(p), 0.12, 1.2, 0.3, 0.18, 0.1, 0.36, { dur: 0.14, until: tThumb + 0.1 });
    S.cheer(t, 0.1);
  },
});
// ================================================================ 0b. "...DE PROPÓSITO": he smashes it into his own net, the keeper steps aside
shot({
  name: "hookB", set: "estadio", light: "stad", a: C(0, 2), b: C(1, 0), sun: { az: 200, el: 44 },
  cam(u) { const c = keyCam([{ t: 0, pos: [9.5, 1.6, -26.0], look: [0.0, 1.0, -30.2], fov: 52 }, { t: 1.8, pos: [9.0, 1.58, -26.3], look: [0.0, 1.0, -30.2], fov: 50 }], u); c.pos[1] += shake(u + this.a, HIT1, 0.05, 0.35); return c; },
  dof: () => ({ cInf: 3, focus: [0.5, 1.2, -30] }),
  act(S, c) {
    S.reset(); board(S, c.t);
    const t = c.t, tk = HIT1 - 0.42, pose = clamp01((t - (tk - 0.22)) / 0.45) * 0.7;
    person(S, c, CAST.zag, { x: 1.0, y: 0, z: -29.0, view: "side", dir: [0, -1], mode: "kick", pose, expr: t < tk ? "sly" : "grin", swaps: [tk] });
    const kb = (t - tk) / (HIT1 - tk);
    if (kb < 1) ballAt(S, kb < 0 ? [1.05, BALL_R, -29.4] : arc([1.05, BALL_R, -29.4], [0.1, 1.0, -33.6], kb, 0.4), t * 12);
    else ballAt(S, [0.1, Math.max(BALL_R, 1.0 - 9 * (t - HIT1) ** 2), -33.6], t * 3);
    if (t > HIT1) S.bulge(-1, 0.1, 1.0, 0.5 * Math.exp(-(t - HIT1) / 0.3) * Math.min(1, (t - HIT1) / 0.06));
    person(S, c, CAST.gkB, { x: 1.8 + 0.6 * smooth((t - (tk - 0.3)) / 0.4), y: 0, z: -31.2, expr: t > HIT1 ? "grin" : "bored", arms: t > HIT1 ? "wave2" : "cross", wave: Math.sin(t * 8) });
    pop(S, this, c, "propStamp", 760, 380, (p) => fxBigStamp(p, "DE PROPÓSITO!"), tProp, 2.6, 1.0, 0.5, 0, 0.55, { slam: true, dur: 0.16, rot: -0.08 });
    S.cheer(t, t > HIT1 ? 0.3 : 0.1);
  },
});
// ================================================================ 1. "E foi, talvez, a jogada mais genial da história do futebol."
shot({
  name: "genial", set: "estadio", light: "stad", a: C(1, 0), b: C(2, 0), sun: { az: 200, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [0.4, 1.5, -24.9], look: [0.0, 1.55, -28.2], fov: 38 }, { t: 4.4, pos: [0.38, 1.52, -25.6], look: [0.0, 1.6, -28.2], fov: 37 }], u),
  dof: () => ({ cInf: 3, focus: [0, 1.4, -28.2] }),
  act(S, c) {
    S.reset(); board(S, c.t, { score: [2, 2], head: "BARBADOS × GRANADA", clock: "87'" });
    const t = c.t;
    person(S, c, CAST.zag, { x: 0, y: 0, z: -28.2, expr: t < tGenial ? "smug" : "proud", arms: "pointL", pointAng: 2.9, swaps: [tGenial] });
    pop(S, this, c, "bulb", 300, 300, (p) => fxBulb(p, 1), tGenial, 2.6, 0.5, 0.5, 0.05, 0.62, { dur: 0.16 });
    pop(S, this, c, "genialQ", 220, 320, (p) => fxQ(p, "#f4cf3a"), tTalvez, 2.6, 0.26, 0.38, -0.42, 0.5, { dur: 0.14, until: tGenial - 0.05 });
    S.cheer(t, 0.08);
  },
});
// ================================================================ 2. "1994. Barbados contra Granada, valendo vaga na Copa do Caribe."
// The stadium from the south stand: both teams lined up at the centre circle, the scoreboard far behind.
shot({
  name: "y1994", set: "estadio", light: "stad", a: C(2, 0), b: C(3, 0), sun: { az: 160, el: 46 },
  cam: (u) => keyCam([{ t: 0, pos: [0, 9.5, 30], look: [0, 2.2, -4], fov: 46 }, { t: 5.5, pos: [0, 7.2, 22], look: [0, 2.0, -4], fov: 44 }], u),
  dof: () => ({ cInf: 6, focus: [0, 1, 0] }),
  act(S, c) {
    S.reset(); board(S, c.t, { score: [0, 0], head: "COPA DO CARIBE", clock: "1994" });
    const t = c.t;
    const blues = [CAST.b10, CAST.zag, CAST.b9, CAST.b7, CAST.b5, CAST.b11], reds = [CAST.g10, CAST.g9, CAST.g7, CAST.g4, CAST.g11, CAST.voce];
    blues.forEach((P, i) => person(S, c, P, { x: -4.6 + i * 1.84, y: 0, z: -1.6, expr: i % 2 ? "stern" : "smile", arms: "hips" }));
    reds.forEach((P, i) => person(S, c, P, { x: -4.6 + i * 1.84, y: 0, z: 1.6, expr: i % 2 ? "stern" : "smile", arms: "hips" }));
    ballAt(S, [0, BALL_R, 0]);
    pop(S, this, c, "y1994", 600, 300, (p) => fxYear(p, 1994), t1994, 3.0, 0.62, 0.31, 0, 0.92, { dur: 0.15, until: tBarb - 0.05 });
    pop(S, this, c, "versus", 900, 440, (p) => fxVersus(p), tBarb, 3.0, 1.16, 0.567, 0, 0.82, { dur: 0.16 });
    pop(S, this, c, "copaT", 900, 300, (p) => fxTitle(p, "COPA DO CARIBE", "VALE VAGA"), tValendo, 3.0, 1.0, 0.333, 0, -0.95, { dur: 0.15 });
    S.cheer(t, 0.15);
  },
});
// ================================================================ 3. "O campeonato tinha uma regra maluca: não podia empatar... e gol na prorrogação valia DOIS."
shot({
  name: "regra", set: "mesa", light: "room", a: C(3, 0), b: C(4, 0), sun: { az: 140, el: 60 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0.0, 1.45, 0.34], look: [0, 0, -0.02], fov: 45 }, { t: 2.4, pos: [0.0, 1.3, 0.3], look: [0, 0, -0.02], fov: 44 },
    { t: 3.6, pos: [0.0, 1.0, 0.29], look: [0, 0, 0.07], fov: 44 }, { t: 5.6, pos: [0.0, 0.92, 0.27], look: [0, 0, 0.07], fov: 43 }], u); c.pos[1] += shake(u + this.a, tDois3, 0.02, 0.3); return c; },
  dof: () => ({ cInf: 0.8, focus: [0, 0, 0] }),
  act(S, c) {
    const t = c.t, k1 = clamp01((t - tEmpatar) / 0.5), k2 = clamp01((t - tProrr3) / 0.7);
    flat(S, "rules" + Math.round(k1 * 10) + "_" + Math.round(k2 * 10), 720, 960, (p) => fxRules(p, k1, k2), 0, 0.012, 0, 0.62, 0.827, 0.02);
    pop(S, this, c, "maluca", 220, 320, (p) => fxQ(p, "#f4cf3a"), tRegra + 0.1, 1.0, 0.1, 0.145, 0.15, 0.26, { dur: 0.14, until: tEmpatar - 0.1 });
    pop(S, this, c, "vale2", 760, 380, (p) => fxBigStamp(p, "VALE 2!", "#d42a2a", "#fbf6ea"), tDois3, 0.8, 0.26, 0.13, 0.03, 0.2, { slam: true, dur: 0.16, rot: -0.12 }); // top: the caption sits at 1450
  },
});
// ================================================================ 4a. "Barbados precisava ganhar por dois gols de diferença."
shot({
  name: "precisa", set: "estadio", light: "stad", a: C(4, 0), b: C(4, 1), sun: { az: 200, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [-0.4, 1.5, -15.6], look: [0.1, 1.55, -19.2], fov: 40 }, { t: 3, pos: [-0.35, 1.5, -16.1], look: [0.1, 1.58, -19.2], fov: 39 }], u),
  dof: () => ({ cInf: 3, focus: [0, 1.4, -19.2] }),
  act(S, c) {
    S.reset(); board(S, c.t);
    const t = c.t;
    person(S, c, CAST.b10, { x: 0.1, y: 0, z: -19.2, expr: t < tDois4 ? "nervous" : "stern", arms: t < tDois4 ? "hips" : "raiseL", swaps: [tDois4] });
    person(S, c, CAST.b7, { x: -1.6, y: 0, z: -21.5, expr: "nervous", arms: "hips" });
    pop(S, this, c, "plus2", 200, 200, (p) => fxNum(p, "+2"), tDois4, 2.4, 0.42, 0.42, 0.26, 0.5, { dur: 0.16 });
    S.cheer(t, 0.05);
  },
});
// ================================================================ 4b. "Tava 2 a 1. Faltavam três minutos." (the scoreboard)
shot({
  name: "placar", set: "estadio", light: "stad", a: C(4, 1), b: C(5, 0), sun: { az: 200, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 8.2, -22.0], look: [0, 10.6, -50], fov: 42 }, { t: 2.6, pos: [0.0, 8.6, -24.5], look: [0, 10.8, -50], fov: 40 }], u),
  dof: () => ({ cInf: 6, focus: [0, 11, -50] }),
  act(S, c) {
    S.reset();
    const t = c.t;
    board(S, t, { head: t < tFaltavam ? "BARBADOS × GRANADA" : "FALTAM 3 MIN", clock: "87'", flash: flashFor(t, tPlacar) * 0.6 });
    S.cheer(t, 0.05);
  },
});
// ================================================================ 5a. "Aí o zagueiro de Barbados toca pro goleiro, recebe de volta..."
const PASS_A = tToca + 0.15, PASS_B = tRecebe + 0.05;
shot({
  name: "toca", set: "estadio", light: "stad", a: C(5, 0), b: tChuta - 0.3, sun: { az: 150, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [9.5, 1.6, -26.6], look: [0.6, 1.0, -29.6], fov: 50 }, { t: 3.6, pos: [9.0, 1.58, -26.9], look: [0.6, 1.0, -29.6], fov: 48 }], u),
  dof: () => ({ cInf: 4, focus: [0.6, 1, -29.4] }),
  act(S, c) {
    S.reset(); board(S, c.t);
    const t = c.t, Z = [1.3, -28.0], G = [0.3, -30.9];
    const k1 = (t - PASS_A) / 0.6, k2 = (t - PASS_B) / 0.6;
    let B;
    if (k1 < 0) B = [Z[0] - 0.2, BALL_R, Z[1] - 0.35];
    else if (k1 < 1) B = lerp3([Z[0] - 0.2, BALL_R, Z[1] - 0.35], [G[0] + 0.25, BALL_R, G[1] + 0.45], easeOut(k1));
    else if (k2 < 0) B = [G[0] + 0.25, BALL_R, G[1] + 0.45];
    else B = lerp3([G[0] + 0.25, BALL_R, G[1] + 0.45], [Z[0] - 0.2, BALL_R, Z[1] - 0.35], easeOut(k2));
    ballAt(S, B, t * 6);
    const kick1 = t > PASS_A - 0.2 && t < PASS_A + 0.3 ? clamp01((t - (PASS_A - 0.2)) / 0.4) * 0.45 : 0;
    person(S, c, CAST.zag, { x: Z[0], y: 0, z: Z[1], view: "side", dir: [0, -1], mode: kick1 > 0 ? "kick" : "stand", pose: kick1, expr: "sly" });
    const kick2 = t > PASS_B - 0.2 && t < PASS_B + 0.3 ? clamp01((t - (PASS_B - 0.2)) / 0.4) * 0.45 : 0;
    person(S, c, CAST.gkB, { x: G[0], y: 0, z: G[1], view: "side", dir: [0, 1], mode: kick2 > 0 ? "kick" : "stand", pose: kick2, expr: "sly" });
    person(S, c, CAST.g9, { x: 2.6, y: 0, z: -24.6, expr: "confused", arms: "hips" });
    S.cheer(t, 0.05);
  },
});
// ================================================================ 5b. "...e chuta pro PRÓPRIO gol." From behind the net: the ball comes in.
shot({
  name: "chuta", set: "estadio", light: "stad", a: tChuta - 0.3, b: C(6, 0), sun: { az: -160, el: 40 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0.9, 1.4, -35.9], look: [0.4, 1.3, -22], fov: 48 }, { t: 1.8, pos: [0.9, 1.4, -35.8], look: [0.4, 1.35, -22], fov: 47 }], u); c.pos[1] += shake(u + this.a, HIT2, 0.05, 0.35); return c; },
  dof: () => ({ cInf: 6, focus: [0.4, 1.3, -28] }),
  act(S, c) {
    S.reset(); board(S, c.t);
    const t = c.t, tk = HIT2 - 0.45, pose = clamp01((t - (tk - 0.22)) / 0.45) * 0.7;
    person(S, c, CAST.zag, { x: 0.8, y: 0, z: -27.2, view: "side", dir: [0, -1], mode: "kick", pose, expr: t < tk ? "sly" : "grin", swaps: [tk] });
    const kb = (t - tk) / (HIT2 - tk);
    if (kb < 1) ballAt(S, kb < 0 ? [0.6, BALL_R, -27.6] : arc([0.6, BALL_R, -27.6], [0.5, 1.3, -33.6], kb, 0.4), t * 12);
    else ballAt(S, [0.5, Math.max(BALL_R, 1.3 - 9 * (t - HIT2) ** 2), -33.62], t * 3);
    if (t > HIT2) S.bulge(-1, -0.5, 1.3, 0.55 * Math.exp(-(t - HIT2) / 0.3) * Math.min(1, (t - HIT2) / 0.06));
    person(S, c, CAST.gkB, { x: -1.6 - 0.8 * smooth((t - (tk - 0.4)) / 0.4), y: 0, z: -31.2, expr: t > HIT2 ? "grin" : "sly", arms: "cross" });
    person(S, c, CAST.g9, { x: -1.6, y: 0, z: -22.5, expr: t > HIT2 ? "shock" : "confused", arms: "hips" });
    person(S, c, CAST.g10, { x: 3.4, y: 0, z: -21.6, expr: t > HIT2 ? "shock" : "confused", arms: "hips" });
    if (t > HIT2) pop(S, this, c, "golC", 960, 400, (p) => fxGolContra(p, t), HIT2, 4.0, 1.4, 0.583, 0, 0.6, { dur: 0.15 });
    S.cheer(t, t > HIT2 ? 0.35 : 0.08);
  },
});
// ================================================================ 6a. "2 a 2. Empate leva pra prorrogação." (the board)
shot({
  name: "empate", set: "estadio", light: "stad", a: C(6, 0), b: C(6, 2), sun: { az: 200, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 8.4, -23.0], look: [0, 10.6, -50], fov: 42 }, { t: 2.5, pos: [0.0, 8.8, -25.5], look: [0, 10.8, -50], fov: 40 }], u),
  dof: () => ({ cInf: 6, focus: [0, 11, -50] }),
  act(S, c) {
    S.reset();
    const t = c.t;
    board(S, t, { score: [2, 2], head: t < tEmpate ? "BARBADOS × GRANADA" : "PRORROGAÇÃO?", clock: "87'", flash: flashFor(t, t22) * 0.8 });
    S.cheer(t, 0.15);
  },
});
// ================================================================ 6b. "E lá, um gol vale dois." (the no. 4 winks)
shot({
  name: "lavale2", set: "estadio", light: "stad", a: C(6, 2), b: C(7, 0), sun: { az: 200, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [0.45, 1.48, -25.3], look: [0.0, 1.55, -28.4], fov: 38 }, { t: 1.6, pos: [0.42, 1.5, -25.7], look: [0.0, 1.58, -28.4], fov: 37 }], u),
  dof: () => ({ cInf: 3, focus: [0, 1.4, -28.4] }),
  act(S, c) {
    S.reset(); board(S, c.t, { score: [2, 2], head: "PRORROGAÇÃO?", clock: "87'" });
    const t = c.t;
    person(S, c, CAST.zag, { x: 0, y: 0, z: -28.4, expr: t < tDois6 ? "sly" : "wink", arms: "raiseL", swaps: [tDois6] });
    pop(S, this, c, "vale2b", 760, 380, (p) => fxBigStamp(p, "1 GOL = 2", "#d42a2a", "#fbf6ea"), tDois6, 2.4, 0.66, 0.33, 0, 0.6, { slam: true, dur: 0.16, rot: -0.08 });
  },
});
// ================================================================ 7. "Imagina você no time de Granada, entendendo isso em três minutos..."
shot({
  name: "imagina", set: "estadio", light: "stad", a: C(7, 0), b: C(8, 0), sun: { az: 160, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [0.3, 1.45, -8.6], look: [0.0, 1.5, -12.2], fov: 40 }, { t: 3.8, pos: [0.28, 1.47, -9.4], look: [0.0, 1.54, -12.2], fov: 38 }], u),
  dof: () => ({ cInf: 3, focus: [0, 1.4, -12.2] }),
  act(S, c) {
    S.reset(); board(S, c.t, { score: [2, 2], clock: "88'" });
    const t = c.t;
    person(S, c, CAST.voce, { x: 0, y: 0, z: -12.2, expr: t < tEntend ? "confused" : "shock", arms: t < tEntend ? "shrug" : "hips", swaps: [tEntend] });
    pop(S, this, c, "voceTag", 900, 240, (p) => fxName(p, "VOCÊ", "camisa 12 de Granada"), tImag + 0.1, 1.0, 0.31, 0.083, 0, 0.22, { dur: 0.15 });
    pop(S, this, c, "qV1", 220, 320, (p) => fxQ(p, "#f4cf3a"), tImag + 0.6, 2.4, 0.22, 0.32, -0.3, 0.42, { dur: 0.14 });
    pop(S, this, c, "qV2", 220, 320, (p) => fxQ(p, "#ffffff"), tImag + 0.9, 2.4, 0.18, 0.26, 0.3, 0.48, { dur: 0.14, rot: 0.2 });
    pop(S, this, c, "min3", 600, 300, (p) => fxYear(p, "3 MIN"), tTres7, 2.4, 0.5, 0.25, 0, -0.62, { dur: 0.15 });
  },
});
// ================================================================ 8a. "Granada começa a atacar os DOIS gols, porque até gol contra servia pra eles."
// From high on the east side: the reds split and run at BOTH goals.
shot({
  name: "ataca", set: "estadio", light: "stad", a: C(8, 0), b: C(8, 2), sun: { az: 160, el: 46 },
  cam: (u) => keyCam([{ t: 0, pos: [0.5, 13.5, 17.0], look: [0, 0, -2.5], fov: 50 }, { t: 3.9, pos: [0.4, 12.4, 15.4], look: [0, 0, -2.5], fov: 50 }], u),
  dof: () => ({ cInf: 8, focus: [0, 0, 0] }),
  act(S, c) {
    S.reset(); board(S, c.t, { score: [2, 2], clock: "89'" });
    const t = c.t, k = clamp01((t - (tAtacar - 0.3)) / 3.2);
    const reds = [CAST.g10, CAST.g9, CAST.g7, CAST.g4, CAST.g11, CAST.voce];
    reds.forEach((P, i) => {
      const north = i % 2 === 0, x = -3.6 + i * 1.45, z = north ? -4 - 9 * k : -1 + 6 * k;
      person(S, c, P, { x, y: 0, z, view: "side", dir: [0, north ? -1 : 1], mode: k > 0 ? "march" : "stand", phase: t * 2.6 + i * 0.4, stride: 1.6, expr: "shout" });
    });
    const blues = [CAST.zag, CAST.b10, CAST.b9, CAST.b7];
    blues.forEach((P, i) => person(S, c, P, { x: -3.0 + i * 2.0, y: 0, z: (i % 2 ? 1 : -1) * (5 + 8 * k) - 2.5, view: "side", dir: [0, i % 2 ? 1 : -1], mode: k > 0 ? "march" : "stand", phase: t * 2.6 + i, stride: 1.6, expr: "nervous" }));
    ballAt(S, [0.3, BALL_R, -2.5 + 4 * k], t * 6);
    pop(S, this, c, "arrows", 720, 300, (p) => fxArrows2(p, clamp01((t - tDois8) / 0.4)), tDois8, 6, 2.6, 1.08, 0, 0.2, { dur: 0.16, rot: Math.PI / 2 });
    S.cheer(t, 0.3);
  },
});
// ================================================================ 8b. "E Barbados defende os dois." (a blue keeper-for-a-minute on Grenada's line)
shot({
  name: "defende", set: "estadio", light: "stad", a: C(8, 2), b: C(9, 0), sun: { az: -20, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [-0.3, 1.5, 23.4], look: [0.1, 1.3, 31.2], fov: 52 }, { t: 1.8, pos: [-0.28, 1.5, 23.9], look: [0.1, 1.3, 31.2], fov: 51 }], u),
  dof: () => ({ cInf: 4, focus: [0.2, 1.3, 31] }),
  act(S, c) {
    S.reset(); board(S, c.t, { score: [2, 2], clock: "90'" });
    const t = c.t;
    person(S, c, CAST.b7, { x: -0.8, y: 0, z: 31.0, expr: t < tDefende ? "nervous" : "stern", arms: "wave2", wave: Math.sin(t * 9), swaps: [tDefende] });
    person(S, c, CAST.gkG, { x: 1.0, y: 0, z: 31.3, expr: "confused", arms: "shrug" });
    person(S, c, CAST.g9, { x: -0.2, y: 0, z: 27.8, view: "side", dir: [0, 1], mode: "march", phase: t * 2.6, stride: 1.4, expr: "shout" });
    ballAt(S, [0.2, BALL_R, 28.4], t * 6);
    S.cheer(t, 0.3);
  },
});
// ================================================================ 9a. "Prorrogação. Barbados faz o gol de ouro..." (the no. 9 shoots at Grenada's goal)
shot({
  name: "ouro", set: "estadio", light: "stadG", a: C(9, 0), b: C(9, 2), sun: { az: -40, el: 18 },
  cam(u) { const c = keyCam([{ t: 0, pos: [-0.4, 1.5, 17.6], look: [0.6, 1.2, 31.5], fov: 46 }, { t: 2.6, pos: [-0.35, 1.48, 18.4], look: [0.6, 1.2, 31.5], fov: 44 }], u); c.pos[1] += shake(u + this.a, HIT3, 0.05, 0.35); return c; },
  dof: () => ({ cInf: 4, focus: [0.4, 1.2, 30] }),
  act(S, c) {
    S.reset(); board(S, c.t);
    const t = c.t, tk = HIT3 - 0.5, pose = clamp01((t - (tk - 0.22)) / 0.45) * 0.7;
    person(S, c, CAST.b9, { x: -0.5, y: 0, z: 22.4, view: "side", dir: [0.1, 1], mode: "kick", pose, expr: t < tk ? "stern" : "grin", swaps: [tk] });
    const kb = (t - tk) / (HIT3 - tk), path = (k) => arc([-0.7, BALL_R, 22.8], [1.6, 1.6, 33.6], k, 0.5);
    if (kb < 1) ballAt(S, kb < 0 ? [-0.7, BALL_R, 22.8] : path(kb), t * 14);
    else ballAt(S, [1.6, Math.max(BALL_R, 1.6 - 9 * (t - HIT3) ** 2), 33.62], t * 3);
    if (t > HIT3) S.bulge(1, -1.6, 1.6, 0.55 * Math.exp(-(t - HIT3) / 0.3) * Math.min(1, (t - HIT3) / 0.06));
    if (kb > 0 && kb < 1) spark(S, c, tk + 0.05, path(kb), 0.5);
    person(S, c, CAST.gkG, { x: -1.0 - 0.6 * smooth((t - tk) / 0.5), y: 0, z: 31.2, expr: t > HIT3 ? "shock" : "stern", arms: "wave2", wave: 0.4 });
    pop(S, this, c, "prorrT", 900, 300, (p) => fxTitle(p, "PRORROGAÇÃO", "GOL DE OURO VALE 2"), tProrr9, 2.6, 0.96, 0.32, 0, 0.66, { dur: 0.15 });
    if (t > HIT3) pop(S, this, c, "golOuro", 700, 360, (p) => fxGol(p, t), HIT3, 4.0, 1.2, 0.62, 0, 0.1, { dur: 0.15 });
    S.cheer(t, t > HIT3 ? 0.6 : 0.2);
  },
});
// ================================================================ 9b. "...que vale DOIS. 4 a 2." (the board)
shot({
  name: "quatro", set: "estadio", light: "stadG", a: C(9, 2), b: C(9, 4), sun: { az: -40, el: 18 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 8.4, -23.0], look: [0, 10.6, -50], fov: 42 }, { t: 2.2, pos: [0.0, 8.8, -25.5], look: [0, 10.8, -50], fov: 40 }], u),
  dof: () => ({ cInf: 6, focus: [0, 11, -50] }),
  act(S, c) {
    S.reset();
    const t = c.t, sc = t < t42 ? [2, 2] : [4, 2];
    board(S, t, { score: sc, head: t < t42 ? "GOL DE OURO" : "FIM DE JOGO", clock: "94'", flash: flashFor(t, t42) });
    pop(S, this, c, "vale2c", 760, 380, (p) => fxBigStamp(p, "VALE 2!", "#d42a2a", "#fbf6ea"), tDois9, 5.0, 1.5, 0.75, 0, -1.45, { slam: true, dur: 0.16, rot: -0.1, until: t42 - 0.05 });
    S.cheer(t, 0.6);
  },
});
// ================================================================ 9c. "Classificado."
shot({
  name: "classif", set: "estadio", light: "stadG", a: C(9, 4), b: C(10, 0), sun: { az: -40, el: 18 },
  cam: (u) => keyCam([{ t: 0, pos: [0.2, 1.6, 15.2], look: [0, 1.5, 19.6], fov: 46 }, { t: 1.2, pos: [0.2, 1.62, 14.8], look: [0, 1.55, 19.6], fov: 46 }], u),
  dof: () => ({ cInf: 3, focus: [0, 1.4, 19.6] }),
  act(S, c) {
    S.reset(); board(S, c.t);
    const t = c.t;
    [[CAST.b9, 0, 19.6], [CAST.zag, -0.8, 20.6], [CAST.b10, 0.85, 20.5], [CAST.gkB, -1.25, 22.2], [CAST.b7, 1.3, 22.3]].forEach(([P, x, z], i) =>
      person(S, c, P, { x, y: 0, z, expr: i % 2 ? "laugh" : "cheer", arms: "cheer", armK: t * 9 + i }));
    pop(S, this, c, "classR", 1000, 320, (p) => fxRibbon(p, "CLASSIFICADO!", "#f4cf3a", "#1f3f99"), tClass, 1.4, 0.48, 0.154, 0, 0.2, { dur: 0.15 });
    const kc = clamp01((t - (tClass - 0.2)) / 1.2);
    if (kc > 0) { const P = inFront(this, c.u, 1.9, 0, 0.25); S.cast.fx({ key: "confC" + Math.round(kc * 30), cw: 600, ch: 600, draw: (p) => fxConfetti(p, kc, 4), x: P.x, y: P.y, z: P.z, w: 1.4, h: 1.4 }); }
    S.cheer(t, 0.8);
  },
});
// ================================================================ 10. "O técnico de Granada disse que os jogadores nem sabiam pra qual gol atacar."
shot({
  name: "tecnico", set: "estadio", light: "stadG", a: C(10, 0), b: C(11, 0), sun: { az: 200, el: 20 },
  cam: (u) => keyCam([{ t: 0, pos: [-18.4, 1.55, -5.4], look: [-21.8, 1.5, -6.5], fov: 40 }, { t: 4.6, pos: [-18.9, 1.55, -5.6], look: [-21.8, 1.55, -6.5], fov: 38 }], u),
  dof: () => ({ cInf: 3, focus: [-21.8, 1.4, -6.5] }),
  act(S, c) {
    S.reset(); board(S, c.t);
    const t = c.t;
    person(S, c, CAST.coach, { x: -21.8, y: 0, z: -6.5, expr: t < tNem ? "angry" : "confused", arms: t < tNem ? "cross" : "shrug", swaps: [tNem] });
    pop(S, this, c, "coachTag", 900, 240, (p) => fxName(p, "TÉCNICO", "de Granada"), tTecnico + 0.05, 1.0, 0.36, 0.096, 0, 0.22, { dur: 0.15 });
    pop(S, this, c, "qualGol", 700, 320, (p) => fxComment(p, "PRA QUAL GOL", "A GENTE ATACA?!"), tNem, 1.6, 0.6, 0.274, 0.03, -0.42, { dur: 0.16 });
    pop(S, this, c, "arrowsT", 720, 300, (p) => fxArrows2(p, clamp01((t - tAtacar10) / 0.3)), tAtacar10, 1.6, 0.5, 0.21, 0, 0.42, { dur: 0.14 });
  },
});
// ================================================================ 11. "E que quem inventou essa regra devia ir pro hospício."
shot({
  name: "hospicio", set: "estadio", light: "stadG", a: C(11, 0), b: C(12, 0), sun: { az: 200, el: 20 },
  cam(u) { const c = keyCam([{ t: 0, pos: [-19.6, 1.55, -5.9], look: [-21.8, 1.55, -6.5], fov: 38 }, { t: 2.6, pos: [-19.9, 1.56, -6.0], look: [-21.8, 1.6, -6.5], fov: 36 }], u); c.pos[1] += shake(u + this.a, tHosp, 0.03, 0.3); return c; },
  dof: () => ({ cInf: 3, focus: [-21.8, 1.4, -6.5] }),
  act(S, c) {
    S.reset(); board(S, c.t);
    const t = c.t;
    person(S, c, CAST.coach, { x: -21.8, y: 0, z: -6.5, expr: t < tHosp ? "angry" : "shout", arms: t < tHosp ? "pointL" : "raiseL", pointAng: 0.4, swaps: [tHosp] });
    pop(S, this, c, "hospB", 700, 320, (p) => fxComment(p, "QUEM INVENTOU ISSO", "PRO HOSPÍCIO!"), tInventou, 1.4, 0.54, 0.247, 0.02, -0.36, { dur: 0.16 });
  },
});
// ================================================================ 12. "E você: isso foi genial ou trapaça? Comenta aí." (back to the no. 4: the loop)
shot({
  name: "voce", set: "estadio", light: "stad", a: C(12, 0), b: DURATION, sun: { az: 200, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [0.5, 1.45, -25.5], look: [0.05, 1.52, -28.6], fov: 40 }, { t: 3.6, pos: [0.48, 1.46, -26.0], look: [0.05, 1.55, -28.6], fov: 39 }], u),
  dof: () => ({ cInf: 3, focus: [0, 1.4, -28.6] }),
  act(S, c) {
    S.reset(); board(S, c.t, { score: [2, 1], head: "BARBADOS × GRANADA", clock: "87'" });
    const t = c.t;
    person(S, c, CAST.zag, { x: 0, y: 0, z: -28.6, expr: t < tComenta ? "sly" : "wink", arms: "pointL", pointAng: -0.4, swaps: [tComenta] });
    ballAt(S, [0.35, BALL_R, -28.25]);
    person(S, c, CAST.gkB, { x: 2.0, y: 0, z: -31.0, expr: "bored", arms: "cross" });
    pop(S, this, c, "genOuTrap", 700, 320, (p) => fxComment(p, "GENIAL OU TRAPAÇA?", "COMENTA AÍ"), tGenial12 - 0.3, 1.2, 0.52, 0.24, 0, -0.3, { dur: 0.16 });
  },
});

// ---------------- sound cues ----------------
export const CUES = {
  psiu: 0.12, prop: tProp, hit1: HIT1, genial: tGenial, y1994: t1994, barb: tBarb, valendo: tValendo, regra: tRegra, empatar: tEmpatar, dois3: tDois3,
  precisava: tPrecisava, dois4: tDois4, placar: tPlacar, faltavam: tFaltavam, toca: tToca, passA: PASS_A, passB: PASS_B, chuta: tChuta, hit2: HIT2,
  e22: t22, empate: tEmpate, dois6: tDois6, imag: tImag, entend: tEntend, atacar: tAtacar, dois8: tDois8, porque: tPorque, defende: tDefende,
  prorr9: tProrr9, ouro: tOuro, hit3: HIT3, dois9: tDois9, q42: t42, classif: tClass, tecnico: tTecnico, nem: tNem, hosp: tHosp, voce12: tVoce12, trapaca: tTrapaca, comenta: tComenta,
  cuts: SHOTS.map((s) => s.a), sets: SHOTS.map((s) => s.set), names: SHOTS.map((s) => s.name),
  starts: Object.fromEntries(SHOTS.map((s) => [s.name, s.a])),
};

// ---------------- timeline helpers ----------------
for (const s of SHOTS) { s.fa = Math.round(s.a * FPS); s.fb = Math.min(TOTAL, Math.round(s.b * FPS)); s.dur = s.b - s.a; }
SHOTS[SHOTS.length - 1].fb = TOTAL;
SHOTS.forEach((s, i) => { if (i > 0 && s.xf === undefined && SHOTS[i - 1].set !== s.set) s.xf = 3; });
export const FLASH_AT = HIT2;
export const shotAt = (f) => SHOTS.find((s) => f >= s.fa && f < s.fb) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f) => {
  const s = shotAt(f), i = SHOTS.indexOf(s);
  if (s.xf && i > 0 && f < s.fa + s.xf) return [{ shot: SHOTS[i - 1], alpha: 1 }, { shot: s, alpha: (f - s.fa + 1) / (s.xf + 1) }];
  return [{ shot: s, alpha: 1 }];
};
/** short white flashes: the hook's own goal, the real one, the golden goal */
const FLASHES = [[HIT1 + 0.02, 0.4], [HIT2 + 0.02, 0.5], [HIT3 + 0.02, 0.45]];
export const flashAt = (f) => { let v = 0; for (const [t0, a] of FLASHES) { const d = f - Math.round(t0 * FPS); if (d >= 0 && d < 4) v = Math.max(v, a * [1, 0.58, 0.29, 0.11][d]); } return v; };
export { V, LINES, W, keyCam, inFront };
