// Shot plan for "O vira-lata da Copa" (Viña del Mar, 1962), timed to timing.js (narration 60.2 s, 18 lines). Lines:
// 0 hook (a stray peed on a World Cup player), 1 and it ended up at a Brazilian star's house, 2 Chile 1962, quarter-final: Brazil v
// England, 3 without the injured Pelé, Brazil was Garrincha's team, 4 suddenly a black dog runs onto the pitch, 5 the referee stops
// everything; the English keeper tries to catch it, Garrincha tries... nothing, 6 imagine: a World Cup stopped by a stray, 7 an English
// forward gets on all FOURS and grabs it, 8 but wait, it gets worse, 9 the dog PEED all over his shirt, 10 no spare shirt: he played on
// stinking, 11 his joke: at least the Brazilian defenders kept away, 12 the catch, 13 Brazil won 3-1, two goals by Garrincha, 14 the dog
// was raffled among the players... Garrincha won, 15 it got a name: Bi, for bicampeão, 16 a week later Brazil were champions again,
// 17 you: jinx or lucky charm? comment.
// Places: estadio (the stadium re-dressed for Chile 1962), interior (the locker room x -24), cidade (the street with the house).
import * as THREE from "three";
import { DURATION, PHRASES } from "./timing.js";
import { fxStamp2, fxQ, fxSpark, fxShh, fxTitle, fxComment, fxSweat, fxMagnifier, fxPoof, fxYear, fxNum, fxFala, fxName, fxScore,
  fxConfetti, fxRimet, fxBandeira, fxFlagBR, fxShirt, fxCal, fxVira, fxCao, fxXixi, fxMancha, fxFedor, fxFlagCL, fxChapeu, fxBilhete } from "./src/toonx.js";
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
const cam2 = (p0, l0, f0, p1, l1, f1, T = 3) => (u) => keyCam([{ t: 0, pos: p0, look: l0, fov: f0 }, { t: T, pos: p1, look: l1, fov: f1 }], u);
const shaken = (cam, t0, amp = 0.03) => function (u) { const c = cam(u); c.pos[1] += shake(u + this.a, t0, amp, 0.3); return c; };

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
const popF = (S, s, c, key, cw, ch, draw, t0, xPx, yPx, wFrac, o = {}) => {
  const d = o.d ?? 1.2, cam = s.cam(c.u), halfH = d * Math.tan((cam.fov * Math.PI) / 360), fw = 2 * halfH * 0.5625;
  const w = wFrac * fw, h = (w * ch) / cw;
  pop(S, s, c, key, cw, ch, draw, t0, d, w, h, ((xPx - 540) / 540) * (fw / 2), ((960 - yPx) / 960) * halfH, o);
};
/** a card anchored in the world (centre P), popping in at t0 */
const popAt = (S, c, key, cw, ch, draw, t0, P, w, h, o = {}) => {
  const k = (c.t - t0) / (o.dur ?? 0.16);
  if (k < 0 || (o.until !== undefined && c.t > o.until)) return;
  const sc = o.slam ? 1 + 0.9 * (1 - easeOut(k)) : 0.4 + 0.6 * easeOut(k) + 0.12 * Math.sin(clamp01(k) * Math.PI);
  S.cast.fx({ key, cw, ch, draw, x: P[0], y: P[1], z: P[2], w: w * sc, h: h * sc, rot: o.rot ?? 0, kind: o.kind, face: o.face ?? "yaw" });
};
const spark = (S, c, t0, P, size = 0.3) => { const k = (c.t - t0) / 0.55; if (k > 0 && k < 1) S.cast.fx({ key: "spark" + Math.round(k * 14), cw: 200, ch: 200, draw: (p) => fxSpark(p, Math.sin(k * Math.PI)), x: P[0], y: P[1], z: P[2], w: size, h: size }); };
const sweat = (S, c, key, x, y, z, sz = 0.05) => {
  for (const [i, s] of [[0, -1], [1, 1]]) { const k = (c.t * 1.4 + i * 0.5) % 1;
    S.cast.fx({ key: key + i, cw: 120, ch: 180, draw: (p) => fxSweat(p), x: x + s * 0.17, y: y + 0.08 - 0.2 * k, z: z + 0.15, w: sz, h: sz * 1.5 }); }
};
const poof = (S, c, t0, P, size = 0.8, key = "poof") => { const k = (c.t - t0) / 0.5; if (k > 0 && k < 1) S.cast.fx({ key: key + Math.round(k * 8), cw: 400, ch: 400, draw: (p) => fxPoof(p, Math.round(k * 8) / 8), x: P[0], y: P[1], z: P[2], w: size, h: size }); };
const q = (x, n) => Math.round((x ?? 0) * n) / n;

// ---------------- the cast (nobody alive: Garrincha, the English forward, the keeper and the referee are cartoons) ----------------
const BRK = { shirt: "#f4cf3a", shorts: "#2a4f9a", socks: "#f4f1ea", numCol: "#2a4f9a", collar: "#2f8a4a" };
const ENK = { shirt: "#ffffff", shorts: "#1f2c52", socks: "#f4f1ea", numCol: "#1f2c52", collar: "#1f2c52" };
const GKK = { shirt: "#3a7a4a", shorts: "#1e1e24", socks: "#3a7a4a", numCol: "#f4f1ea", collar: "#1e1e24" };
const SK = ["#e8b890", "#c99067", "#f0c8a8", "#a06a46", "#d9a07c", "#b07a52"], HAIR = ["#1e1410", "#2b1d16", "#3a2a1e", "#4a3426"];
const plr = (kit, num, i, extra = {}) => ({ o: { jacket: kit.shirt, pants: kit.shorts, boots: "#24242a", hat: "hair", hair: HAIR[i % 4], skin: SK[(i * 3 + num) % SK.length], kit: { ...kit, num }, ...extra }, seed: 700 + i * 7 + num });
const CAST = {
  juiz: { o: { jacket: "#1e1e24", pants: "#1e1e24", boots: "#1e1e22", hat: "hair", hair: "#6a4a2a", skin: "#f0c8a8", tie: "#f4f1ea" }, seed: 701 },
  garrincha: plr(BRK, 7, 1, { skin: "#a87050", hair: "#1e1410" }),
  ingles: plr(ENK, 8, 2, { skin: "#f0c8a8", hair: "#3a2a1e" }),
  goleiro: plr(GKK, 1, 3, { skin: "#e8b890", hair: "#2b1d16" }),
  br1: plr(BRK, 3, 4, { skin: "#c99067" }), br2: plr(BRK, 4, 5, { skin: "#8d5a3b" }), cap: plr(BRK, 2, 9, { skin: "#d9a07c", moustache: "#2b1d16" }),
  en1: plr(ENK, 5, 7, { skin: "#e8b890" }), en2: plr(ENK, 10, 8, { skin: "#f0c8a8", hair: "#c8a060" }),
  casa: { o: { jacket: "#f4f1ea", pants: "#3a3f55", boots: "#3a2c26", hat: "hair", hair: "#1e1410", skin: "#a87050" }, seed: 708 },
  voce: { o: { jacket: "#2fa35a", pants: "#3a3f55", boots: "#3a2c26", hat: "hair", hair: "#2b1d16", skin: "#d9a07c" }, seed: 241 },
};
export { CAST, person };

// ---------------- props ----------------
/** the stray from the front (sitting): P = centre, w metres wide */
const vira = (S, key, P, w, o = {}) => {
  const t = q(((o.t ?? 0) % 1 + 1) % 1, 8), tilt = q(o.tilt ?? 0, 20), look = q(o.look ?? (o.mood === "sly" || !o.mood ? 0.5 : 0), 4);
  S.cast.fx({ key: key + (o.mood ?? "sly") + t + "_" + tilt + "_" + look + (o.tag ?? ""), cw: 600, ch: 640, draw: (p) => fxVira(p, { ...o, t, tilt, look }), x: P[0], y: P[1], z: P[2], w, h: (w * 640) / 600, face: "yaw", rot: o.rot ?? 0 });
};
/** the stray on the ground (sitting), centre y from its width */
const viraAt = (S, key, x, z, w, o = {}) => vira(S, key, [x, (w * 640) / 600 / 2 + (o.y ?? 0), z], w, o);
/** the stray running, side view (faces right; o.flip faces left) */
const cao = (S, key, x, z, w, o = {}) => {
  const ph = q((((o.ph ?? 0) % 1) + 1) % 1, 8), h = (w * 360) / 520;
  S.cast.fx({ key: key + ph + (o.flip ? "L" : "R"), cw: 520, ch: 360, draw: (p) => fxCao(p, { ...o, ph }), x, y: h / 2 + (o.y ?? 0), z, w, h, face: "yaw" });
};
const ballAt = (S, b, P, spin = 0) => { b.visible = true; b.position.set(P[0], P[1], P[2]); b.rotation.set(spin, spin * 0.6, spin * 0.3); };
const flagPop = (S, s, c, key, code, t0, xPx, yPx, wFrac, o = {}) => popF(S, s, c, key + (Math.round(c.t * 8) % 40), 450, 320,
  (p) => (code === "BR" ? fxFlagBR(p, c.t * 3) : code === "CL" ? fxFlagCL(p, c.t * 3) : fxBandeira(p, code, c.t * 3)), t0, xPx, yPx, wFrac, o);
const board = (S, head, l, r, flash = 0) => { const st = { head, l, r, clock: "", flash: q(flash, 6), cl: "#f4cf3a", cr: "#ffffff", nl: "BRA", nr: "ING" };
  S.cast.fx({ key: "score|" + JSON.stringify(st), cw: 1000, ch: 640, draw: (p) => fxScore(p, st), x: SCORE.x, y: SCORE.y, z: SCORE.z, w: SCORE.w, h: SCORE.h, face: 0 }); };
const confetti = (S, c, P, n = 3) => { for (let i = 0; i < n; i++) S.cast.fx({ key: "conf" + i + q((c.t * 0.6 + i) % 1, 15), cw: 600, ch: 600, draw: (p) => fxConfetti(p, q((c.t * 0.6 + i) % 1, 15), 3 + i), x: P[0] + (i - 1) * 1.2, y: P[1] + 0.3 * i, z: P[2], w: 2.2, h: 2.2 }); };
/** the dog held against the forward's chest; the pee stream (k) and the stain (m) */
const held = (S, c, x, z, o = {}) => vira(S, "held", [x + 0.01, 0.95, z + 0.3], 0.4, { mood: o.mood ?? "happy", t: c.t * 2.2, tilt: o.tilt ?? 0.08 });
const xixi = (S, x, z, k) => { if (k > 0) S.cast.fx({ key: "xixi" + q(k, 10), cw: 400, ch: 400, draw: (p) => fxXixi(p, q(k, 10)), x: x + 0.21, y: 0.66, z: z + 0.36, w: 0.4, h: 0.4 }); };
const mancha = (S, x, z, k) => { if (k > 0) S.cast.fx({ key: "mancha" + q(k, 8), cw: 400, ch: 360, draw: (p) => fxMancha(p, q(k, 8)), x: x + 0.02, y: 0.86, z: z + 0.16, w: 0.52, h: 0.468 }); };
const fedor = (S, c, key, x, y, z, w = 0.42) => S.cast.fx({ key: key + q((c.t * 0.8) % 1, 10), cw: 400, ch: 420, draw: (p) => fxFedor(p, q((c.t * 0.8) % 1, 10) * 7.85), x, y, z, w, h: w * 1.05 });

// ---------------- places ----------------
const STAD = { light: "stad", sun: { az: 150, el: 45 } }, STADG = { light: "stadG", sun: { az: 230, el: 14 } };
const ROOM = { light: "room", sun: { az: 150, el: 48 } };
const TOWNG = { light: "townG", sun: { az: 250, el: 14 } }, TOWN = { light: "town", sun: { az: 150, el: 42 } };
const REF = [0, 0, -1.4];
const LR = -27.2;
const closeCam = (P, y = 1.3, d = 1.45) => cam2([P[0] + 0.06, y + 0.12, P[2] + d], [P[0], y, P[2]], 44, [P[0] + 0.06, y + 0.12, P[2] + d - 0.13], [P[0], y, P[2]], 43, 1.2);

// ---------------- word times ----------------
const tVira0 = R(0, "vira-lata"), tXixi0 = R(0, "xixi"), tCopa0 = R(0, "copa");
const tCasa = R(1, "casa"), tCraque = R(1, "craque"), tBrasil1 = R(1, "brasil");
const tChile = R(2, "chile"), t1962 = R(2, "1962"), tQuartas = R(2, "quartas"), tBrasil2 = R(2, "brasil"), tIng2 = R(2, "inglaterra");
const tPele = R(3, "pelé"), tMachucado = R(3, "machucado"), tGar3 = R(3, "garrincha");
const tRepente = R(4, "repente"), tEntra = R(4, "entra"), tCachorro4 = R(4, "cachorro"), tPreto = R(4, "preto");
const tJuiz = R(5, "juiz"), tTudo = R(5, "tudo"), tGoleiro = R(5, "goleiro"), tPegar = R(5, "pegar"), tGar5 = R(5, "garrincha"), tNada = R(5, "nada");
const tImagina = R(6, "imagina"), tCopa6 = R(6, "copa"), tParada = R(6, "parada"), tVira6 = R(6, "vira-lata");
const tAtacante = R(7, "atacante"), tQuatro = R(7, "quatro"), tAgarra = R(7, "agarra"), tBicho = R(7, "bicho");
const tMas = R(8, "mas"), tPiora = R(8, "piora");
const tXixi9 = R(9, "xixi"), tCamisa9 = R(9, "camisa"), tInteirinha = R(9, "inteirinha");
const tReserva = R(10, "reserva"), tJogou = R(10, "jogou"), tFedendo = R(10, "fedendo");
const tBrincou = R(11, "brincou"), tZagueiros = R(11, "zagueiros"), tLonge = R(11, "longe");
const tDetalhe = R(12, "detalhe");
const t3 = R(13, "3"), tDois = R(13, "dois"), tGar13 = R(13, "garrincha");
const tCachorro14 = R(14, "cachorro"), tSorteado = R(14, "sorteado"), tGanhou14 = R(14, "ganhou"), tGar14 = R(14, "garrincha");
const tNome = R(15, "nome"), tBi = R(15, "bi"), tBicampeao = R(15, "bicampeão");
const tSemana = R(16, "semana"), tCampeao16 = R(16, "campeão");
const tVoce = R(17, "você"), tPeFrio = R(17, "pé-frio"), tAmuleto = R(17, "amuleto"), tComenta = R(17, "comenta");

export const SHOTS = [];
const shot = (o) => { o.id = SHOTS.length + 1; o.dof ??= () => ({ cInf: 3 }); SHOTS.push(o); return o; };

// ================================================================ 1. HOOK A: "Espera." The stray, close, sly; psiu. Two players behind.
shot({
  name: "hookA", set: "estadio", ...STAD, a: 0, b: C(0, 1),
  cam: cam2([0.05, 0.52, -0.12], [0, 0.44, -1.4], 44, [0.05, 0.52, -0.24], [0, 0.44, -1.4], 43, 1.2),
  act(S, c) {
    S.reset(); S.ball.visible = false; S.cheer(c.t, 0.3);
    viraAt(S, "hA", REF[0], REF[2], 0.62, { mood: "sly", t: c.t * 1.5, look: 0.5 });
    popF(S, this, c, "psiu", 500, 300, (p) => fxShh(p), 0.1, 790, 430, 0.42, { d: 0.6, dur: 0.14 });
  },
});
// ================================================================ 2. HOOK B: "Um vira-lata fez XIXI num jogador da Copa." The forward holds the dog... and it pees.
shot({
  name: "hookB", set: "estadio", ...STAD, a: C(0, 1), b: C(1, 0),
  cam(u) { const c = keyCam([{ t: 0, pos: [0.3, 1.5, -0.15], look: [0, 1.42, -1.4], fov: 42, roll: 0.05 }, { t: 0.3, pos: [0.06, 1.42, 1.0], look: [0, 1.25, -1.4], fov: 44 }, { t: 3, pos: [0.06, 1.42, 0.8], look: [0, 1.25, -1.4], fov: 43 }], u);
    c.pos[1] += shake(u + this.a, tXixi0, 0.03, 0.3); return c; },
  act(S, c) {
    const t = c.t, k = clamp01((t - tXixi0) / 0.5);
    S.reset(); S.ball.visible = false; S.cheer(t, t > tXixi0 ? 0.9 : 0.4);
    person(S, c, CAST.ingles, { x: REF[0], y: 0, z: REF[2], expr: t < tXixi0 ? "grin" : "shock", arms: "cross", swaps: [tXixi0] });
    held(S, c, REF[0], REF[2], { mood: t < tXixi0 ? "happy" : "smug" });
    xixi(S, REF[0], REF[2], k); mancha(S, REF[0], REF[2], clamp01((t - tXixi0 - 0.2) / 0.8));
    popF(S, this, c, "xixiS", 760, 380, (p) => fxStamp2(p, "XIXI", "NA COPA!", "#d99a00", "#fbf6ea"), tXixi0, 540, 1660, 0.66, { d: 1.0, slam: true, dur: 0.16, rot: -0.06 });
  },
});
// ================================================================ 3. "E terminou na casa de um craque do Brasil." The stray at a house door; Brazil flag; who?
shot({
  name: "casa", set: "cidade", ...TOWN, a: C(1, 0), b: C(2, 0),
  cam: cam2([0.25, 0.95, 1.6], [0.1, 0.72, -1.0], 44, [0.25, 0.95, 1.35], [0.1, 0.72, -1.0], 43, 2.5),
  act(S, c) {
    S.reset();
    viraAt(S, "cs", 0.1, -0.8, 0.5, { mood: "happy", t: c.t * 2.5 });
    flagPop(S, this, c, "fBR", "BR", tBrasil1, 280, 430, 0.38, { d: 1.0, dur: 0.15 });
    popF(S, this, c, "qCasa", 220, 300, (p) => fxQ(p, "#f4cf3a"), tCraque, 820, 440, 0.2, { d: 1.0, dur: 0.14, rot: 0.15 });
  },
});
// ================================================================ 4. "Chile, 1962." The stadium; the Chilean flag; 1962.
shot({
  name: "chile", set: "estadio", ...STAD, a: C(2, 0), b: C(2, 2),
  cam: cam2([16, 13, 30], [-8, 4, -34], 54, [15, 12.5, 28], [-8, 5, -34], 53, 3),
  act(S, c) {
    S.reset(); S.ball.visible = false; S.cheer(c.t, 0.3);
    flagPop(S, this, c, "fCL", "CL", tChile, 300, 420, 0.4, { d: 1.0, dur: 0.15 });
    popF(S, this, c, "ano", 600, 300, (p) => fxYear(p, 1962), t1962, 760, 440, 0.42, { d: 1.0, slam: true, dur: 0.15 });
    popF(S, this, c, "copa1", 900, 300, (p) => fxTitle(p, "COPA", "DO MUNDO"), t1962 + 0.4, 540, 1500, 0.8, { d: 1.0, dur: 0.16 });
  },
});
// ================================================================ 5. "Quartas de final: Brasil contra Inglaterra." The two teams; flags; ×.
shot({
  name: "quartas", set: "estadio", ...STAD, a: C(2, 2), b: C(3, 0),
  cam: cam2([0, 1.7, 9.0], [0, 1.15, 0], 46, [0, 1.7, 8.5], [0, 1.16, 0], 45, 2.5),
  act(S, c) {
    const t = c.t;
    S.reset(); S.ball.visible = false; S.cheer(t, 0.4);
    [[CAST.br1, -1.65, 0.1], [CAST.garrincha, -1.05, 0.4], [CAST.br2, -0.45, 0.0]].forEach(([P, x, z], i) => person(S, c, P, { x, y: 0, z, expr: t < tBrasil2 ? "stern" : "proud", arms: i === 1 ? "cross" : "hips", swaps: [tBrasil2] }));
    [[CAST.en1, 0.45, 0.0], [CAST.ingles, 1.05, 0.4], [CAST.en2, 1.65, 0.1]].forEach(([P, x, z], i) => person(S, c, P, { x, y: 0, z, expr: t < tIng2 ? "stern" : "proud", arms: i === 1 ? "cross" : "hips", swaps: [tIng2] }));
    popF(S, this, c, "qf", 900, 300, (p) => fxTitle(p, "QUARTAS", "DE FINAL"), tQuartas, 540, 400, 0.8, { d: 1.0, dur: 0.16, until: tBrasil2 - 0.05 });
    flagPop(S, this, c, "fB", "BR", tBrasil2, 260, 430, 0.36, { d: 1.0, dur: 0.15 });
    flagPop(S, this, c, "fE", "EN", tIng2, 820, 430, 0.36, { d: 1.0, dur: 0.15 });
    popF(S, this, c, "xx", 200, 200, (p) => fxNum(p, "×"), tIng2 + 0.1, 540, 440, 0.18, { d: 1.0, slam: true, dur: 0.14 });
  },
});
// ================================================================ 6. "Sem o Pelé, machucado," The locker room: the yellow 10 shirt, crossed out.
shot({
  name: "pele", set: "interior", ...ROOM, a: C(3, 0), b: C(3, 2),
  cam: cam2([LR + 0.05, 1.5, 1.4], [LR, 1.3, -2.6], 44, [LR + 0.05, 1.5, 1.1], [LR, 1.31, -2.6], 43, 1.8),
  act(S, c) {
    const kx = q(clamp01((c.t - tMachucado) / 0.4), 8);
    popF(S, this, c, "sh10_" + kx, 400, 400, (p) => fxShirt(p, { shirt: "#f4cf3a", collar: "#2f8a4a", num: 10, numCol: "#2a4f9a" }, kx), this.a + 0.05, 540, 860, 0.66, { d: 1.0, dur: 0.15 });
    popF(S, this, c, "mach", 760, 380, (p) => fxStamp2(p, "MACHUCADO", "", "#c8242c", "#fbf6ea"), tMachucado + 0.15, 540, 1560, 0.74, { d: 1.0, slam: true, dur: 0.16, rot: -0.05 });
  },
});
// ================================================================ 7. "o Brasil era do Garrincha." Garrincha with the ball; his name.
shot({
  name: "garrincha", set: "estadio", ...STAD, a: C(3, 2), b: C(4, 0),
  cam: cam2([0.1, 1.35, 2.6], [0, 1.0, -0.6], 46, [0.1, 1.35, 2.3], [0, 1.0, -0.6], 45, 1.6),
  act(S, c) {
    const t = c.t;
    S.reset(); S.cheer(t, 0.7);
    ballAt(S, S.ball, [0.38, BALL_R, -0.3], t * 2);
    person(S, c, CAST.garrincha, { x: 0, y: 0, z: -0.6, expr: t < tGar3 ? "smile" : "grin", arms: "hips", look: 0.3, swaps: [tGar3] });
    popF(S, this, c, "nmG", 900, 240, (p) => fxName(p, "GARRINCHA", "o camisa 7"), tGar3, 540, 1500, 0.8, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 8. "De repente, entra em campo um cachorro preto." The players turn; the stray runs in.
shot({
  name: "entra", set: "estadio", ...STAD, a: C(4, 0), b: C(5, 0),
  cam: cam2([0.2, 1.9, 6.5], [0.2, 0.9, -1.0], 46, [0.2, 1.85, 6.0], [0.2, 0.9, -1.0], 45, 2.5),
  act(S, c) {
    const t = c.t, k = clamp01((t - tEntra) / 1.5), x = lerp(4.6, 0.5, easeOut(k));
    S.reset(); S.ball.visible = true; S.ball.position.set(-0.4, BALL_R, -0.6); S.cheer(t, t > tCachorro4 ? 0.8 : 0.3);
    [[CAST.en1, -1.15, -1.2], [CAST.garrincha, -0.3, -2.0], [CAST.ingles, 0.6, -1.5], [CAST.br1, 1.45, -2.2]].forEach(([P, px, pz], i) =>
      person(S, c, P, { x: px, y: 0, z: pz, expr: t < tRepente ? "neutral" : "shock", arms: t < tRepente ? "hips" : "shrug", look: t < tRepente ? 0 : 0.7, swaps: [tRepente + i * 0.06] }));
    if (t > tEntra - 0.2) cao(S, "en", x, -0.5, 0.72, { flip: true, ph: t * 3.2 });
    popF(S, this, c, "invS", 760, 380, (p) => fxStamp2(p, "UM CACHORRO", "EM CAMPO!", "#c8242c", "#fbf6ea"), tCachorro4, 540, 360, 0.76, { d: 1.0, slam: true, dur: 0.16, rot: 0.05 });
  },
});
// ================================================================ 9. "O juiz para tudo." The referee blows the whistle; JOGO PARADO.
shot({
  name: "juiz", set: "estadio", ...STAD, a: C(5, 0), b: C(5, 1),
  cam: closeCam(REF),
  act(S, c) {
    const t = c.t;
    S.reset(); S.ball.visible = false; S.cheer(t, 0.4);
    person(S, c, CAST.juiz, { x: REF[0], y: 0, z: REF[2], expr: t < tTudo ? "whistle" : "stern", arms: t < tTudo ? "whistle" : "raiseL", swaps: [tTudo] });
    popF(S, this, c, "parado", 760, 380, (p) => fxStamp2(p, "JOGO", "PARADO!", "#c8242c", "#fbf6ea"), tTudo, 540, 1580, 0.72, { d: 1.0, slam: true, dur: 0.16, rot: -0.05 });
  },
});
// ================================================================ 10. "O goleiro inglês tenta pegar..." The keeper lunges at the goal; the stray zips past.
shot({
  name: "goleiro", set: "estadio", ...STAD, a: C(5, 1), b: C(5, 2),
  cam: cam2([0.6, 1.3, -25.4], [0, 0.85, -30], 46, [0.6, 1.3, -25.8], [0, 0.86, -30], 45, 1.6),
  act(S, c) {
    const t = c.t, k = clamp01((t - this.a - 0.2) / 1.15), x = lerp(-1.9, 2.2, k), lunge = clamp01((t - tPegar + 0.2) / 0.35);
    S.reset(); S.ball.visible = false; S.cheer(t, 0.6);
    person(S, c, CAST.goleiro, { x: 0.35 - 0.45 * lunge, y: 0, z: -29.7, expr: t < tPegar ? "stern" : "shock", arms: "push", roll: 0.22 * lunge, swaps: [tPegar] });
    cao(S, "gk", x, -29.0, 0.66, { ph: t * 3.4 });
  },
});
// ================================================================ 11. "o Garrincha tenta... nada." Garrincha reaches; the stray slips away; poof, ?.
shot({
  name: "garTenta", set: "estadio", ...STAD, a: C(5, 2), b: C(6, 0),
  cam: cam2([0.2, 1.4, 2.4], [0, 1.0, -1.0], 46, [0.2, 1.4, 2.1], [0, 1.0, -1.0], 45, 1.7),
  act(S, c) {
    const t = c.t, k = clamp01((t - this.a - 0.25) / 1.1), x = lerp(1.7, -1.8, k);
    S.reset(); S.ball.visible = false; S.cheer(t, 0.6);
    person(S, c, CAST.garrincha, { x: 0, y: 0, z: -1.0, expr: t < tNada ? "grin" : "confused", arms: t < tNada ? "push" : "shrug", roll: t < tNada ? -0.12 : 0, swaps: [tNada] });
    if (k < 1) cao(S, "gt", x, -0.55, 0.62, { flip: true, ph: t * 3.6 });
    poof(S, c, tNada - 0.1, [-0.35, 0.5, -0.6], 0.7);
    popF(S, this, c, "qNada", 220, 300, (p) => fxQ(p, "#f4cf3a"), tNada, 830, 470, 0.2, { d: 1.0, dur: 0.14, rot: 0.15 });
  },
});
// ================================================================ 12. "Imagina você: uma Copa do Mundo parada..." The whole stadium waits; the stray sits in the middle.
shot({
  name: "imagina", set: "estadio", ...STAD, a: C(6, 0), b: C(6, 2),
  cam: cam2([6, 5.2, 9.5], [0, 0.5, -2], 46, [5.7, 4.9, 8.9], [0, 0.6, -2], 45, 3),
  act(S, c) {
    const t = c.t;
    S.reset(); S.ball.visible = true; S.ball.position.set(1.6, BALL_R, -0.4); S.cheer(t, 0.6);
    [[CAST.en1, -2.2, -3.6], [CAST.ingles, -1.5, 0.2], [CAST.garrincha, 2.2, -2.6], [CAST.br1, 2.2, 0.6], [CAST.juiz, 0.4, -4.4], [CAST.br2, -0.6, -4.9], [CAST.en2, 2.8, -4.6]].forEach(([P, x, z], i) =>
      person(S, c, P, { x, y: 0, z, expr: i % 3 === 0 ? "bored" : i % 3 === 1 ? "confused" : "laugh", arms: i % 2 ? "hips" : "cross", look: -0.4 }));
    viraAt(S, "im", 0, -1.6, 0.62, { mood: "happy", t: c.t * 2.5 });
    popF(S, this, c, "paradaS", 760, 380, (p) => fxStamp2(p, "COPA DO MUNDO", "PARADA!", "#c8242c", "#fbf6ea"), tParada, 540, 1560, 0.84, { d: 1.0, slam: true, dur: 0.16, rot: -0.05 });
  },
});
// ================================================================ 13. "por um vira-lata." The stray, close and happy.
shot({
  name: "viraLata", set: "estadio", ...STAD, a: C(6, 2), b: C(7, 0),
  cam: cam2([-0.05, 0.52, -0.15], [0, 0.44, -1.4], 44, [-0.05, 0.52, -0.27], [0, 0.44, -1.4], 43, 1.2),
  act(S, c) {
    S.reset(); S.ball.visible = false; S.cheer(c.t, 0.8);
    viraAt(S, "vl", REF[0], REF[2], 0.62, { mood: "happy", t: c.t * 3, tilt: 0.1 * Math.sin(c.t * 4) });
    popF(S, this, c, "vlS", 760, 380, (p) => fxStamp2(p, "POR UM", "VIRA-LATA!", "#2f6ab0", "#fbf6ea"), tVira6, 540, 1610, 0.78, { d: 0.9, slam: true, dur: 0.16, rot: 0.05 });
  },
});
// ================================================================ 14. "Aí um atacante inglês fica de QUATRO..." Low on the grass: the forward crouched low, the stray in front.
shot({
  name: "quatro", set: "estadio", ...STAD, a: C(7, 0), b: C(7, 1),
  cam: cam2([0.3, 0.6, 1.25], [0, 0.6, -1.4], 44, [0.3, 0.6, 1.0], [0, 0.6, -1.4], 43, 1.8),
  act(S, c) {
    const t = c.t, down = smooth((t - tAtacante) / 0.6);
    S.reset(); S.ball.visible = false; S.cheer(t, 0.5);
    person(S, c, CAST.ingles, { x: REF[0], y: -0.66 * down, z: REF[2], expr: t < tQuatro ? "stern" : "grin", arms: "push", look: -0.2, swaps: [tQuatro] });
    viraAt(S, "q4", 0.08, -0.85, 0.42, { mood: "innocent", t: c.t * 2, tilt: -0.12 });
    popF(S, this, c, "q4S", 760, 380, (p) => fxStamp2(p, "DE QUATRO!", "", "#c8242c", "#fbf6ea"), tQuatro, 540, 330, 0.62, { d: 1.0, slam: true, dur: 0.16, rot: -0.05 });
  },
});
// ================================================================ 15. "e agarra o bicho." Up he comes with the dog in his arms; the crowd cheers.
shot({
  name: "agarra", set: "estadio", ...STAD, a: C(7, 1), b: C(8, 0),
  cam: cam2([-0.5, 1.45, 0.9], [0, 1.25, -1.4], 44, [-0.45, 1.45, 0.7], [0, 1.25, -1.4], 43, 1.2),
  act(S, c) {
    const t = c.t;
    S.reset(); S.ball.visible = false; S.cheer(t, 0.9);
    person(S, c, CAST.ingles, { x: REF[0], y: 0, z: REF[2], expr: "proud", arms: "cross", swaps: [tAgarra] });
    held(S, c, REF[0], REF[2], { mood: "happy" });
    spark(S, c, tAgarra, [0.25, 1.4, REF[2] + 0.45], 0.32);
  },
});
// ================================================================ 16. "Mas espera, piora." The dog in his arms, close: a sly look.
shot({
  name: "piora", set: "estadio", ...STAD, a: C(8, 0), b: C(9, 0),
  cam(u) { const c = cam2([0.04, 0.88, -0.12], [0, 0.82, -1.1], 40, [0.04, 0.88, -0.2], [0, 0.82, -1.1], 39, 1.4)(u); c.pos[1] += shake(u + this.a, tPiora, 0.02, 0.3); return c; },
  act(S, c) {
    const t = c.t;
    S.reset(); S.ball.visible = false; S.cheer(t, 0.3);
    person(S, c, CAST.ingles, { x: REF[0], y: 0, z: REF[2], expr: "proud", arms: "cross" });
    vira(S, "pio", [REF[0] + 0.01, 0.95, REF[2] + 0.3], 0.4, { mood: t < tPiora ? "sly" : "smug", t: c.t * 1.2, look: 0.75, tilt: t < tPiora ? 0.05 : -0.08 });
  },
});
// ================================================================ 17. "O cachorro fez XIXI na camisa dele." The stream; his face; XIXI!
shot({
  name: "xixi", set: "estadio", ...STAD, a: C(9, 0), b: C(9, 1),
  cam(u) { const c = cam2([0.08, 1.42, 0.9], [0, 1.25, -1.4], 44, [0.08, 1.42, 0.7], [0, 1.25, -1.4], 43, 2.2)(u); c.pos[1] += shake(u + this.a, tXixi9, 0.03, 0.3); return c; },
  act(S, c) {
    const t = c.t, k = clamp01((t - tXixi9) / 0.5);
    S.reset(); S.ball.visible = false; S.cheer(t, t > tXixi9 ? 1 : 0.3);
    person(S, c, CAST.ingles, { x: REF[0], y: 0, z: REF[2], expr: t < tXixi9 ? "proud" : t < tCamisa9 + 0.2 ? "shock" : "pained", arms: "cross", swaps: [tXixi9, tCamisa9 + 0.2] });
    held(S, c, REF[0], REF[2], { mood: t < tXixi9 ? "sly" : "smug" });
    xixi(S, REF[0], REF[2], k); mancha(S, REF[0], REF[2], clamp01((t - tXixi9 - 0.2) / 1.2));
    if (t > tCamisa9) sweat(S, c, "swX", REF[0], 1.66, REF[2] + 0.1, 0.05);
    popF(S, this, c, "xixi9", 760, 380, (p) => fxStamp2(p, "XIXI!", "", "#d99a00", "#fbf6ea"), tXixi9, 540, 1670, 0.5, { d: 1.0, slam: true, dur: 0.16, rot: 0.06 });
  },
});
// ================================================================ 18. "Inteirinha." His face, pained; the stain; the stink.
shot({
  name: "inteirinha", set: "estadio", ...STAD, a: C(9, 1), b: C(10, 0),
  cam: cam2([0.05, 1.36, -0.05], [0, 1.25, -1.4], 42, [0.05, 1.36, -0.16], [0, 1.26, -1.4], 41, 1.0),
  act(S, c) {
    const t = c.t;
    S.reset(); S.ball.visible = false; S.cheer(t, 0.9);
    person(S, c, CAST.ingles, { x: REF[0], y: 0, z: REF[2], expr: "pained", arms: "cross" });
    held(S, c, REF[0], REF[2], { mood: "smug" });
    mancha(S, REF[0], REF[2], 1);
    sweat(S, c, "swI", REF[0], 1.66, REF[2] + 0.1, 0.05);
    fedor(S, c, "fdI", REF[0] - 0.22, 0.98, REF[2] + 0.36, 0.22); fedor(S, c, "fdJ", REF[0] + 0.23, 0.95, REF[2] + 0.36, 0.2);
  },
});
// ================================================================ 19. "E não tinha camisa reserva:" The locker room: the white shirt, crossed out.
shot({
  name: "reserva", set: "interior", ...ROOM, a: C(10, 0), b: C(10, 1),
  cam: cam2([LR - 0.6, 1.45, 1.2], [LR + 0.3, 1.25, -2.6], 44, [LR - 0.55, 1.45, 0.95], [LR + 0.3, 1.26, -2.6], 43, 1.6),
  act(S, c) {
    const kx = q(clamp01((c.t - tReserva) / 0.4), 8);
    popF(S, this, c, "sh8_" + kx, 400, 400, (p) => fxShirt(p, { shirt: "#ffffff", collar: "#1f2c52", num: 8, numCol: "#1f2c52" }, kx), this.a + 0.05, 540, 860, 0.66, { d: 1.0, dur: 0.15 });
    popF(S, this, c, "resS", 760, 380, (p) => fxStamp2(p, "SEM CAMISA", "RESERVA", "#c8242c", "#fbf6ea"), tReserva + 0.1, 540, 1560, 0.76, { d: 1.0, slam: true, dur: 0.16, rot: -0.05 });
  },
});
// ================================================================ 20. "ele jogou o resto do jogo... fedendo." He runs with the ball; the stink follows him.
shot({
  name: "fedendo", set: "estadio", ...STAD, a: C(10, 1), b: C(11, 0),
  cam(u) { const t = this.a + u, x = -2.4 + 1.5 * (t - this.a); return { pos: [x + 0.5, 1.5, 3.2], look: [x + 0.4, 1.0, -1.0], fov: 46, roll: 0 }; },
  act(S, c) {
    const t = c.t, x = -2.4 + 1.5 * (t - this.a);
    S.reset(); S.cheer(t, 0.5);
    person(S, c, CAST.ingles, { x, y: 0, z: -1.0, expr: t < tFedendo ? "stern" : "pained", mode: "march", view: "side", dir: [1, 0], phase: (t * 1.9) % 1, swaps: [tFedendo] });
    ballAt(S, S.ball, [x + 0.62, BALL_R, -0.95], t * 6);
    fedor(S, c, "fdR", x - 0.62, 1.22, -1.05, 0.46);
    popF(S, this, c, "fedS", 760, 380, (p) => fxStamp2(p, "FEDENDO!", "", "#4a8a2a", "#fbf6ea"), tFedendo, 540, 370, 0.6, { d: 1.0, slam: true, dur: 0.16, rot: 0.05 });
  },
});
// ================================================================ 21. "Ele brincou: pelo menos os zagueiros do Brasil ficaram longe." The defenders step back.
shot({
  name: "brincou", set: "estadio", ...STAD, a: C(11, 0), b: C(12, 0),
  cam: cam2([0, 1.6, 5.0], [0, 1.15, -1.2], 50, [0, 1.6, 4.7], [0, 1.16, -1.2], 49, 3),
  act(S, c) {
    const t = c.t, back = smooth((t - tLonge + 0.3) / 0.5);
    S.reset(); S.ball.visible = true; S.ball.position.set(0.35, BALL_R, -0.95); S.cheer(t, 0.6);
    person(S, c, CAST.ingles, { x: 0, y: 0, z: -1.2, expr: t < tBrincou ? "pained" : "grin", arms: "hips", swaps: [tBrincou] });
    person(S, c, CAST.br1, { x: -0.95 - 0.45 * back, y: 0, z: -1.5, expr: t < tZagueiros ? "nervous" : "pained", arms: "cross", look: 0.5, swaps: [tZagueiros] });
    person(S, c, CAST.br2, { x: 0.95 + 0.45 * back, y: 0, z: -1.6, expr: t < tZagueiros ? "nervous" : "pained", arms: "shrug", look: -0.5, swaps: [tZagueiros + 0.1] });
    fedor(S, c, "fdB", -0.42, 1.25, -1.05, 0.34); fedor(S, c, "fdC", 0.42, 1.2, -1.05, 0.32);
    popF(S, this, c, "falaB", 560, 320, (p) => fxFala(p, "TÔ LIVRE!", "#2f6ab0"), tBrincou + 0.1, 540, 380, 0.62, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 22. "Só que tem um detalhe." Garrincha, close and sly; the magnifier.
shot({
  name: "detalhe", set: "estadio", ...STAD, a: C(12, 0), b: C(13, 0),
  cam: closeCam(REF),
  act(S, c) {
    const t = c.t;
    S.reset(); S.ball.visible = false; S.cheer(t, 0.3);
    person(S, c, CAST.garrincha, { x: REF[0], y: 0, z: REF[2], expr: t < tDetalhe ? "neutral" : "sly", arms: "cross", look: 0.3, swaps: [tDetalhe] });
    popF(S, this, c, "lupaD", 300, 300, (p) => fxMagnifier(p), tDetalhe, 800, 1640, 0.28, { d: 1.0, dur: 0.15, rot: -0.2 });
  },
});
// ================================================================ 23. "O Brasil ganhou de 3 a 1." The scoreboard: BRA 3 × 1 ING.
shot({
  name: "placar", set: "estadio", ...STAD, a: C(13, 0), b: C(13, 1),
  cam: shaken(cam2([0, 4.0, -24], [0, 9.6, -50], 48, [0, 4.2, -25.5], [0, 9.8, -50], 47, 2), t3, 0.03),
  act(S, c) {
    const t = c.t;
    S.reset(); S.ball.visible = false; S.cheer(t, t > t3 ? 1 : 0.5);
    board(S, "FIM DE JOGO", t < t3 ? 2 : 3, 1, t > t3 && t < t3 + 0.5 ? 1 - (t - t3) / 0.5 : 0);
  },
});
// ================================================================ 24. "Dois gols do Garrincha." Garrincha celebrates; 2 GOLS.
shot({
  name: "gols", set: "estadio", ...STAD, a: C(13, 1), b: C(14, 0),
  cam: cam2([0.05, 1.5, 1.9], [0, 1.45, -1.0], 44, [0.05, 1.5, 1.7], [0, 1.46, -1.0], 43, 1.4),
  act(S, c) {
    const t = c.t;
    S.reset(); S.ball.visible = false; S.cheer(t, 1);
    person(S, c, CAST.garrincha, { x: 0, y: 0, z: -1.0, expr: "laugh", arms: "cheer", armK: t * 6, swaps: [tDois] });
    popF(S, this, c, "golsS", 760, 380, (p) => fxStamp2(p, "2 GOLS", "DO GARRINCHA", "#2f8a3a", "#fbf6ea"), tDois, 540, 1580, 0.8, { d: 1.0, slam: true, dur: 0.16, rot: -0.05 });
    confetti(S, c, [0, 2.4, -1.8]);
  },
});
// ================================================================ 25. "E o cachorro?" Dusk, the empty pitch; the stray alone, head tilted; ?
shot({
  name: "eoCao", set: "estadio", ...STADG, a: C(14, 0), b: C(14, 1),
  cam: cam2([0.05, 0.55, -0.1], [0, 0.44, -1.4], 44, [0.05, 0.55, -0.2], [0, 0.44, -1.4], 43, 1.0),
  act(S, c) {
    S.reset(); S.ball.visible = false; S.crowd("sparse");
    viraAt(S, "eo", REF[0], REF[2], 0.62, { mood: "innocent", t: c.t * 1.2, tilt: 0.16 });
    popF(S, this, c, "qCao", 220, 300, (p) => fxQ(p, "#f4cf3a"), tCachorro14, 820, 430, 0.2, { d: 0.8, dur: 0.14, rot: 0.15 });
  },
});
// ================================================================ 26. "Foi SORTEADO entre os jogadores..." The locker room: the hat with the slips; the stray waits.
shot({
  name: "sorteio", set: "interior", ...ROOM, a: C(14, 1), b: C(14, 2),
  cam: cam2([LR + 0.05, 1.42, 2.4], [LR, 1.15, -2.0], 44, [LR + 0.05, 1.42, 2.15], [LR, 1.16, -2.0], 43, 1.4),
  act(S, c) {
    const t = c.t;
    [[CAST.br1, LR - 0.62, -2.1, "suspicious"], [CAST.garrincha, LR, -2.3, "grin"], [CAST.br2, LR + 0.62, -2.1, "nervous"]].forEach(([P, x, z, e], i) =>
      person(S, c, P, { x, y: 0, z, expr: t < tSorteado ? "neutral" : e, arms: i === 1 ? "hips" : "cross", look: 0.2 - 0.2 * i, swaps: [tSorteado + 0.08 * i] }));
    popAt(S, c, "chapeu", 500, 420, (p) => fxChapeu(p), this.a + 0.1, [LR, 1.02, -1.55], 0.56, 0.47);
    viraAt(S, "so", LR + 0.5, -0.9, 0.4, { mood: "innocent", t: c.t * 2, tilt: -0.1 });
  },
});
// ================================================================ 27. "e quem ganhou foi o Garrincha." Garrincha holds up the ticket: GANHOU!
shot({
  name: "ganhou", set: "interior", ...ROOM, a: C(14, 2), b: C(15, 0),
  cam: cam2([LR + 0.05, 1.42, 2.2], [LR, 1.2, -2.3], 44, [LR + 0.05, 1.42, 1.95], [LR, 1.21, -2.3], 43, 1.6),
  act(S, c) {
    const t = c.t;
    person(S, c, CAST.br1, { x: LR - 0.62, y: 0, z: -2.0, expr: t < tGar14 ? "nervous" : "sad", arms: t < tGar14 ? "cross" : "shrug", swaps: [tGar14] });
    person(S, c, CAST.garrincha, { x: LR, y: 0, z: -2.3, expr: t < tGar14 ? "smile" : "laugh", arms: t < tGar14 ? "hips" : "cheer", armK: t * 5, swaps: [tGar14] });
    person(S, c, CAST.br2, { x: LR + 0.62, y: 0, z: -2.0, expr: t < tGar14 ? "nervous" : "bored", arms: "cross", swaps: [tGar14 + 0.1] });
    popF(S, this, c, "bil" + (t > tGar14 ? "W" : ""), 640, 360, (p) => fxBilhete(p, { num: "07", win: t > tGar14 ? "Garrincha" : "" }), tGanhou14, 540, 1420, 0.74, { d: 1.0, dur: 0.15 });
    if (t > tGar14) confetti(S, c, [LR, 2.4, -2.6]);
  },
});
// ================================================================ 28. "Ganhou até nome:" At home: Garrincha and the stray at the door.
shot({
  name: "nome", set: "cidade", ...TOWNG, a: C(15, 0), b: C(15, 1),
  cam: cam2([0.35, 1.25, 2.4], [0.1, 1.0, -1.0], 44, [0.35, 1.25, 2.15], [0.1, 1.0, -1.0], 43, 1.2),
  act(S, c) {
    S.reset();
    person(S, c, CAST.casa, { x: -0.25, y: 0, z: -1.1, expr: "smile", arms: "hips", look: 0.5, swaps: [tNome] });
    viraAt(S, "nm", 0.45, -0.85, 0.46, { mood: "happy", t: c.t * 2.5 });
  },
});
// ================================================================ 29. "Bi. De bicampeão." The stray, close, with its new tag: BI.
shot({
  name: "bi", set: "cidade", ...TOWNG, a: C(15, 1), b: C(16, 0),
  cam: cam2([0.47, 0.55, 0.4], [0.45, 0.47, -0.85], 44, [0.47, 0.55, 0.3], [0.45, 0.47, -0.85], 43, 1.4),
  act(S, c) {
    const t = c.t;
    S.reset();
    viraAt(S, "bt", 0.45, -0.85, 0.62, { mood: "happy", t: c.t * 3, tag: t > tBi ? "BI" : undefined });
    spark(S, c, tBi, [0.45, 0.32, -0.7], 0.22);
    popF(S, this, c, "nmBi", 900, 240, (p) => fxName(p, "BI", "de bicampeão"), tBicampeao, 540, 1560, 0.8, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 30. "Porque uma semana depois," The stadium at dusk; the calendar: 17 June 1962.
shot({
  name: "semana", set: "estadio", ...STADG, a: C(16, 0), b: C(16, 1),
  cam: cam2([-14, 6, 20], [4, 3, -20], 50, [-13.5, 6, 19], [4, 3.2, -20], 49, 2),
  act(S, c) {
    S.reset(); S.ball.visible = false; S.cheer(c.t, 0.6);
    popF(S, this, c, "cal", 400, 460, (p) => fxCal(p, "JUNHO 1962", "17", "DOMINGO"), tSemana, 540, 900, 0.5, { d: 1.0, dur: 0.16 });
  },
});
// ================================================================ 31. "o Brasil foi campeão de novo." The captain lifts the cup; BICAMPEÃO!
shot({
  name: "taca", set: "estadio", ...STADG, a: C(16, 1), b: C(17, 0),
  cam: cam2([0.05, 1.5, 1.9], [0, 1.55, -1.0], 44, [0.05, 1.5, 1.7], [0, 1.56, -1.0], 43, 1.5),
  act(S, c) {
    const t = c.t;
    S.reset(); S.ball.visible = false; S.cheer(t, 1);
    person(S, c, CAST.cap, { x: 0, y: 0, z: -1.0, expr: "laugh", arms: "trophy", swaps: [tCampeao16] });
    S.cast.fx({ key: "rimet", cw: 360, ch: 560, draw: (p) => fxRimet(p, 0.5), x: 0, y: 2.3, z: -0.95, w: 0.36, h: 0.56, face: "yaw", kind: "lit" });
    confetti(S, c, [0, 2.4, -1.7]);
    popF(S, this, c, "biS", 760, 380, (p) => fxStamp2(p, "BICAMPEÃO!", "", "#2f8a3a", "#fbf6ea"), tCampeao16, 540, 1580, 0.78, { d: 1.0, slam: true, dur: 0.16, rot: -0.05 });
  },
});
// ================================================================ 32. "E você: esse vira-lata foi pé-frio ou amuleto? Comenta aí." YOU with Bi on the pitch.
shot({
  name: "voce", set: "estadio", ...STAD, a: C(17, 0), b: DURATION,
  cam: cam2([0.15, 1.0, 3.2], [0.15, 1.15, -0.4], 44, [0.15, 1.0, 2.95], [0.15, 1.16, -0.4], 43, 3),
  act(S, c) {
    const t = c.t;
    S.reset(); S.ball.visible = false; S.cheer(t, 0.3);
    person(S, c, CAST.voce, { x: -0.18, y: 0, z: -0.4, expr: t < tPeFrio ? "smile" : t < tComenta ? "suspicious" : "grin", arms: "shrug", swaps: [tPeFrio, tComenta] });
    viraAt(S, "vc", 0.5, 0.0, 0.5, { mood: t < tAmuleto ? "innocent" : "smug", t: c.t * 2.5, tag: "BI" });
    popF(S, this, c, "coment", 700, 320, (p) => fxComment(p, "PÉ-FRIO OU AMULETO?", "COMENTA AÍ"), tVoce + 0.1, 540, 340, 0.8, { dur: 0.16 });
  },
});

// ---------------- sound cues ----------------
export const CUES = {
  psiu: 0.1, vira0: tVira0, xixi0: tXixi0, copa0: tCopa0, casa: tCasa, craque: tCraque, brasil1: tBrasil1, chile: tChile, y1962: t1962,
  quartas: tQuartas, brasil2: tBrasil2, ing2: tIng2, pele: tPele, machucado: tMachucado, gar3: tGar3, repente: tRepente, entra: tEntra,
  cachorro4: tCachorro4, preto: tPreto, juiz: tJuiz, tudo: tTudo, goleiro: tGoleiro, pegar: tPegar, gar5: tGar5, nada: tNada,
  imagina: tImagina, copa6: tCopa6, parada: tParada, vira6: tVira6, atacante: tAtacante, quatro: tQuatro, agarra: tAgarra, bicho: tBicho,
  mas: tMas, piora: tPiora, xixi9: tXixi9, camisa9: tCamisa9, inteirinha: tInteirinha, reserva: tReserva, jogou: tJogou, fedendo: tFedendo,
  brincou: tBrincou, zagueiros: tZagueiros, longe: tLonge, detalhe: tDetalhe, tres: t3, dois: tDois, gar13: tGar13, cachorro14: tCachorro14,
  sorteado: tSorteado, ganhou14: tGanhou14, gar14: tGar14, nome: tNome, bi: tBi, bicampeao: tBicampeao, semana: tSemana, campeao16: tCampeao16,
  voce: tVoce, pefrio: tPeFrio, amuleto: tAmuleto, comenta: tComenta,
  cuts: SHOTS.map((s) => s.a), sets: SHOTS.map((s) => s.set), names: SHOTS.map((s) => s.name), lights: SHOTS.map((s) => s.light),
  starts: Object.fromEntries(SHOTS.map((s) => [s.name, s.a])),
};

// ---------------- timeline helpers ----------------
for (const s of SHOTS) { s.fa = Math.round(s.a * FPS); s.fb = Math.min(TOTAL, Math.round(s.b * FPS)); s.dur = s.b - s.a; }
SHOTS[SHOTS.length - 1].fb = TOTAL;
SHOTS.forEach((s, i) => { if (i > 0 && s.xf === undefined && SHOTS[i - 1].set !== s.set) s.xf = 3; });
export const FLASH_AT = tXixi0;
export const shotAt = (f) => SHOTS.find((s) => f >= s.fa && f < s.fb) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f) => {
  const s = shotAt(f), i = SHOTS.indexOf(s);
  if (s.xf && i > 0 && f < s.fa + s.xf) return [{ shot: SHOTS[i - 1], alpha: 1 }, { shot: s, alpha: (f - s.fa + 1) / (s.xf + 1) }];
  return [{ shot: s, alpha: 1 }];
};
/** short white flashes: XIXI (hook), XIXI, 3 a 1 */
const FLASHES = [[tXixi0 + 0.02, 0.3], [tXixi9 + 0.02, 0.3], [t3 + 0.02, 0.25]];
export const flashAt = (f) => { let v = 0; for (const [t0, a] of FLASHES) { const d = f - Math.round(t0 * FPS); if (d >= 0 && d < 4) v = Math.max(v, a * [1, 0.58, 0.29, 0.11][d]); } return v; };
export { V, LINES, W, keyCam, inFront };
