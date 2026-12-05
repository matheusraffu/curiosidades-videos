// Shot plan for "A final das duas bolas" (Montevidéu, 1930), timed to timing.js (narration 61.7 s, 16 lines). Lines:
// 0 hook (the first World Cup final had TWO balls), 1 at least that's what FIFA says, 2 Uruguay 1930, the first World Cup,
// 3 the final: Uruguay v Argentina; thousands of Argentines crossed the river, 4 before the game a fight: each team wanted ITS ball,
// 5 you know the ball's owner in a street game? imagine that in a World Cup final, 6 the fix: one ball per half; the coin gave the
// Argentine one first, 7 first half, Argentine ball: Argentina 2-1, 8 second half, Uruguayan ball... Uruguay turns it: 4-2, champions,
// 9 the Belgian referee left under police escort straight to his ship, 10 the catch, 11 a researcher read the papers of the time:
// NONE mentions two balls, 12 the referee himself wrote the ball was chosen by a coin toss, 13 the photos seem to show the same ball
// all game, 14 that Argentine ball is in a museum in England today, 15 you: two balls or one? comment.
// Places: estadio (the 1930 stadium in sky blue and white), interior (locker room x -24, archive x 0, museum x 24), mesa (book,
// papers, memoir, photos), cidade (the street to the port, the ship).
import * as THREE from "three";
import { DURATION, PHRASES } from "./timing.js";
import { fxBigStamp, fxStamp2, fxQ, fxSpark, fxShh, fxTitle, fxComment, fxSweat, fxMagnifier, fxPoof, fxYear, fxNum, fxFala, fxName, fxScore,
  fxConfetti, fxRimet, fxBandeira, fxMoeda, fxBola, fxLivroOficial, fxMapaRio, fxDivisao, fxJornal30, fxMemorias, fxFoto30, fxNavio, fxFlagBE } from "./src/toonx.js";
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
const flat = (S, key, cw, ch, draw, x, y, z, w, h, rot = 0) => S.cast.fx({ key, cw, ch, draw, x, y, z, w, h, flat: true, rot, kind: "lit" });
const spark = (S, c, t0, P, size = 0.3) => { const k = (c.t - t0) / 0.55; if (k > 0 && k < 1) S.cast.fx({ key: "spark" + Math.round(k * 14), cw: 200, ch: 200, draw: (p) => fxSpark(p, Math.sin(k * Math.PI)), x: P[0], y: P[1], z: P[2], w: size, h: size }); };
const sweat = (S, c, key, x, y, z, sz = 0.05) => {
  for (const [i, s] of [[0, -1], [1, 1]]) { const k = (c.t * 1.4 + i * 0.5) % 1;
    S.cast.fx({ key: key + i, cw: 120, ch: 180, draw: (p) => fxSweat(p), x: x + s * 0.17, y: y + 0.08 - 0.2 * k, z: z + 0.15, w: sz, h: sz * 1.5 }); }
};
/** a puff of dust / a poof at a world point */
const poof = (S, c, t0, P, size = 0.8, key = "poof") => { const k = (c.t - t0) / 0.5; if (k > 0 && k < 1) S.cast.fx({ key: key + Math.round(k * 8), cw: 400, ch: 400, draw: (p) => fxPoof(p, Math.round(k * 8) / 8), x: P[0], y: P[1], z: P[2], w: size, h: size }); };

const q = (x, n) => Math.round((x ?? 0) * n) / n;

// ---------------- the cast (nobody alive: the referee, players, police and the researcher are generic) ----------------
const UYK = { shirt: "#6fb4e6", shorts: "#1e1e24", socks: "#1e1e24", numCol: "#1e1e24", collar: "#1e1e24" };
const ARK = { shirt: "#ffffff", stripe: "#6fb4e6", shorts: "#1e1e24", socks: "#1e1e24", numCol: "#1e1e24", collar: "#6fb4e6" };
const SK = ["#e8b890", "#c99067", "#f0c8a8", "#a06a46", "#d9a07c", "#b07a52"], HAIR = ["#1e1410", "#2b1d16", "#3a2a1e", "#4a3426"];
const plr = (kit, num, i, extra = {}) => ({ o: { jacket: kit.shirt, pants: kit.shorts, boots: "#24242a", hat: "hair", hair: HAIR[i % 4], skin: SK[(i * 3 + num) % SK.length], kit: { ...kit, num }, ...extra }, seed: 600 + i * 7 + num });
const CAST = {
  juiz: { o: { jacket: "#1e1e24", pants: "#5a5a62", boots: "#1e1e22", hat: "cap", cap: "#2a2a30", hair: "#6a4a2a", skin: "#f0c8a8", tie: "#f4f1ea" }, seed: 601 },
  capUY: plr(UYK, 5, 1, { moustache: "#2b1d16" }), capAR: plr(ARK, 4, 2),
  uy1: plr(UYK, 9, 3), uy2: plr(UYK, 7, 4), ar1: plr(ARK, 10, 5), ar2: plr(ARK, 8, 6),
  pol1: { o: { jacket: "#2a3a5a", pants: "#2a3a5a", boots: "#1e1e22", hat: "kepi", cap: "#2a3a5a", hair: "#2b1d16", skin: "#d9a07c", buttons: "#e6c35a", moustache: "#2b1d16" }, seed: 621 },
  pol2: { o: { jacket: "#2a3a5a", pants: "#2a3a5a", boots: "#1e1e22", hat: "kepi", cap: "#2a3a5a", hair: "#3a2a1e", skin: "#e8b890", buttons: "#e6c35a" }, seed: 627 },
  pesq: { o: { jacket: "#6a5a4a", pants: "#3a3a44", boots: "#2a2a30", hat: "hair", hair: "#c8c4bc", skin: "#f0c8a8", moustache: "#c8c4bc", tie: "#2f6a5a" }, seed: 631 },
  dono: { o: { jacket: "#f4cf3a", pants: "#2f4f7a", boots: "#e9e6dc", hat: "hair", hair: "#2b1d16", skin: "#c99067", build: "kid" }, seed: 641 },
  kid1: { o: { jacket: "#d93b3b", pants: "#3a3a44", boots: "#e9e6dc", hat: "hair", hair: "#1e1410", skin: "#a06a46", build: "kid" }, seed: 643 },
  kid2: { o: { jacket: "#2fa35a", pants: "#3a3a44", boots: "#e9e6dc", hat: "cap", cap: "#2f4f7a", hair: "#3a2a1e", skin: "#e8b890", build: "kid" }, seed: 647 },
  voce: { o: { jacket: "#2fa35a", pants: "#3a3f55", boots: "#3a2c26", hat: "hair", hair: "#2b1d16", skin: "#d9a07c" }, seed: 241 },
};
export { CAST, person };

// ---------------- props ----------------
/** a hand-held / floating 1930 ball card (kind "AR" | "UY"), w metres wide, anchored at P */
const bola = (S, key, kind, P, w = 0.36, o = {}) => S.cast.fx({ key: key + kind + (o.tag ?? ""), cw: 400, ch: 440, draw: (p) => fxBola(p, { kind, tag: o.tag }), x: P[0], y: P[1], z: P[2], w, h: w * 1.1, face: "yaw", rot: o.rot ?? 0 });
const ballAt = (S, b, P, spin = 0) => { b.visible = true; b.position.set(P[0], P[1], P[2]); b.rotation.set(spin, spin * 0.6, spin * 0.3); };
const flagPop = (S, s, c, key, code, t0, xPx, yPx, wFrac, o = {}) => popF(S, s, c, key + (Math.round(c.t * 8) % 40), 450, 320, (p) => (code === "BE" ? fxFlagBE(p, c.t * 3) : fxBandeira(p, code, c.t * 3)), t0, xPx, yPx, wFrac, o);
const board = (S, head, l, r, flash = 0) => { const st = { head, l, r, clock: "", flash: q(flash, 6), cl: "#6fb4e6", cr: "#ffffff", nl: "URU", nr: "ARG" };
  S.cast.fx({ key: "score|" + JSON.stringify(st), cw: 1000, ch: 640, draw: (p) => fxScore(p, st), x: SCORE.x, y: SCORE.y, z: SCORE.z, w: SCORE.w, h: SCORE.h, face: 0 }); };
const confetti = (S, c, P, n = 3) => { for (let i = 0; i < n; i++) S.cast.fx({ key: "conf" + i + q((c.t * 0.6 + i) % 1, 15), cw: 600, ch: 600, draw: (p) => fxConfetti(p, q((c.t * 0.6 + i) % 1, 15), 3 + i), x: P[0] + (i - 1) * 1.2, y: P[1] + 0.3 * i, z: P[2], w: 2.2, h: 2.2 }); };

// ---------------- places ----------------
const STAD = { light: "stad", sun: { az: 150, el: 45 } }, STADG = { light: "stadG", sun: { az: 230, el: 14 } };
const ROOM = { light: "room", sun: { az: 150, el: 48 } }, DESK = { light: "room", sun: { az: 140, el: 60 } };
const TOWNG = { light: "townG", sun: { az: 250, el: 14 } }, TOWN = { light: "town", sun: { az: 150, el: 42 } };
const deskCam = (k = 0) => cam2([0.0, 1.78, 0.56], [0, 0, 0.2], 45, [0.0, 1.66 - 0.04 * k, 0.54], [0, 0, 0.2], 44, 3);
const paper = (S, key, cw, ch, draw, k = 1, rot = 0.03, x = 0, w = 0.62) => flat(S, key, cw, ch, draw, x, 0.012, -0.9 + 0.9 * k, w, w * ch / cw, rot * (1 - k) + 0.02);
const REF = [0, 0, -1.4];

// ---------------- word times ----------------
const tDuas = R(0, "duas");
const tPelo = R(1, "pelo"), tFifa = R(1, "fifa"), tConta = R(1, "conta");
const tUru2 = R(2, "uruguai"), t1930 = R(2, "1930"), tPrimeira2 = R(2, "primeira");
const tFinal3 = R(3, "final"), tUru3 = R(3, "uruguai"), tArg3 = R(3, "argentina"), tMilhares = R(3, "milhares"), tRio = R(3, "rio");
const tAntes = R(4, "antes"), tBriga = R(4, "briga"), tCada = R(4, "cada"), tSua = R(4, "sua");
const tSabe = R(5, "sabe"), tDono = R(5, "dono"), tPelada = R(5, "pelada"), tImagina = R(5, "imagina"), tCopa5 = R(5, "copa");
const tSolucao = R(6, "solução"), tCada6 = R(6, "cada"), tMoeda = R(6, "moeda"), tArg6 = R(6, "argentina"), tPrim6 = R(6, "primeiro");
const tPrim7 = R(7, "primeiro"), tBolaAr = R(7, "bola"), tDois1 = R(7, "2");
const tSegundo = R(8, "segundo"), tBolaUy = R(8, "uruguaia"), tVira = R(8, "vira"), tQuatro = R(8, "4"), tCampeao = R(8, "campeão");
const tJuiz9 = R(9, "juiz"), tBelga = R(9, "belga"), tEscoltado = R(9, "escoltado"), tNavio = R(9, "navio");
const tDetalhe = R(10, "detalhe");
const tPesq = R(11, "pesquisador"), tJornais = R(11, "jornais"), tNenhum = R(11, "nenhum");
const tProprio = R(12, "próprio"), tEscreveu = R(12, "escreveu"), tCara = R(12, "cara"), tCoroa = R(12, "coroa");
const tFotos = R(13, "fotos"), tMesma = R(13, "mesma"), tTodo = R(13, "todo");
const tEssa = R(14, "essa"), tMuseu = R(14, "museu"), tInglaterra = R(14, "inglaterra");
const tVoce = R(15, "você"), tDuas15 = R(15, "duas"), tSo = R(15, "só"), tComenta = R(15, "comenta");

export const SHOTS = [];
const shot = (o) => { o.id = SHOTS.length + 1; o.dof ??= () => ({ cInf: 3 }); SHOTS.push(o); return o; };

// ================================================================ 1. HOOK A: "Espera." The referee, close, a ball in each hand; psiu.
shot({
  name: "hookA", set: "estadio", ...STAD, a: 0, b: C(0, 1),
  cam: cam2([REF[0] + 0.06, 1.42, REF[2] + 1.45], [REF[0], 1.3, REF[2]], 44, [REF[0] + 0.06, 1.42, REF[2] + 1.32], [REF[0], 1.3, REF[2]], 43, 1.2),
  act(S, c) {
    S.reset(); S.ball.visible = false;
    person(S, c, CAST.juiz, { x: REF[0], y: 0, z: REF[2], expr: "sly", arms: "shrug", look: 0.3 });
    bola(S, "hA", "AR", [REF[0] - 0.3, 1.02, REF[2] + 0.15], 0.22, { rot: 0.1 });
    bola(S, "hA", "UY", [REF[0] + 0.3, 1.02, REF[2] + 0.15], 0.24, { rot: -0.1 });
    popF(S, this, c, "psiu", 500, 300, (p) => fxShh(p), 0.1, 790, 470, 0.42, { d: 0.6, dur: 0.14 });
  },
});
// ================================================================ 2. HOOK B: "A primeira final de Copa teve DUAS bolas." The centre spot: two balls; DUAS BOLAS!
shot({
  name: "hookB", set: "estadio", ...STAD, a: C(0, 1), b: C(1, 0),
  cam(u) { const c = keyCam([{ t: 0, pos: [0.3, 1.45, -0.4], look: [0.0, 1.4, -1.4], fov: 42, roll: 0.05 }, { t: 0.32, pos: [0, 1.15, 4.4], look: [0, 0.75, -0.6], fov: 46 }, { t: 3, pos: [0, 1.1, 4.0], look: [0, 0.72, -0.6], fov: 45 }], u);
    c.pos[1] += shake(u + this.a, tDuas, 0.03, 0.3); return c; },
  act(S, c) {
    const t = c.t;
    S.reset();
    ballAt(S, S.ball, [-0.32, BALL_R, 0.3], 0.3); ballAt(S, S.ball2, [0.32, BALL_R, 0.3], 1.4);
    person(S, c, CAST.capUY, { x: -0.95, y: 0, z: -0.6, expr: t < tDuas ? "stern" : "shout", arms: t < tDuas ? "cross" : "pointL", swaps: [tDuas] });
    person(S, c, CAST.capAR, { x: 0.95, y: 0, z: -0.6, expr: t < tDuas ? "stern" : "shout", arms: t < tDuas ? "cross" : "hips", swaps: [tDuas] });
    person(S, c, CAST.juiz, { x: 0, y: 0, z: -1.6, expr: t < tDuas ? "neutral" : "shock", arms: t < tDuas ? undefined : "shrug", swaps: [tDuas] });
    popF(S, this, c, "duasS", 760, 380, (p) => fxStamp2(p, "DUAS BOLAS!", "", "#c8242c", "#fbf6ea"), tDuas, 540, 1560, 0.78, { d: 1.0, slam: true, dur: 0.16, rot: -0.06 });
  },
});
// ================================================================ 3. "Pelo menos... é o que a FIFA conta." The official history book; a question mark.
shot({
  name: "oficial", set: "mesa", ...DESK, a: C(1, 0), b: C(2, 0),
  cam: deskCam(),
  act(S, c) {
    const k = smooth((c.u - 0.05) / 0.35), kl = q(clamp01((c.t - this.a - 0.3) / 1.2), 4);
    paper(S, "livro" + kl, 720, 960, (p) => fxLivroOficial(p, kl), k);
    popF(S, this, c, "qOf", 220, 300, (p) => fxQ(p, "#f4cf3a"), tConta, 860, 500, 0.2, { d: 1.0, dur: 0.14, rot: 0.15 });
  },
});
// ================================================================ 4. "Uruguai, 1930. A primeira Copa do Mundo." The stadium, the tower; the flag; 1930.
shot({
  name: "uruguai", set: "estadio", ...STAD, a: C(2, 0), b: C(3, 0),
  cam: cam2([16, 13, 30], [-8, 4, -34], 54, [15, 12.5, 28], [-8, 5, -34], 53, 3),
  act(S, c) {
    S.reset(); S.ball.visible = false; S.cheer(c.t, 0.3);
    flagPop(S, this, c, "fUY", "UY", tUru2, 300, 420, 0.4, { d: 1.0, dur: 0.15 });
    popF(S, this, c, "ano", 600, 300, (p) => fxYear(p, 1930), t1930, 760, 430, 0.42, { d: 1.0, slam: true, dur: 0.15 });
    popF(S, this, c, "copa1", 900, 300, (p) => fxTitle(p, "A 1ª COPA", "DO MUNDO"), tPrimeira2, 540, 1500, 0.8, { d: 1.0, dur: 0.16 });
  },
});
// ================================================================ 5. "Final: Uruguai contra Argentina." The two teams; the flags; ×.
shot({
  name: "final", set: "estadio", ...STAD, a: C(3, 0), b: C(3, 2),
  cam: cam2([0, 1.7, 9.0], [0, 1.15, 0], 46, [0, 1.7, 8.5], [0, 1.16, 0], 45, 2.5),
  act(S, c) {
    const t = c.t;
    S.reset(); S.ball.visible = false;
    [[CAST.uy1, -2.0, 0.1], [CAST.capUY, -1.3, 0.4], [CAST.uy2, -0.6, 0.0]].forEach(([P, x, z], i) => person(S, c, P, { x, y: 0, z, expr: t < tUru3 ? "stern" : "proud", arms: i === 1 ? "cross" : "hips", swaps: [tUru3] }));
    [[CAST.ar2, 0.6, 0.0], [CAST.capAR, 1.3, 0.4], [CAST.ar1, 2.0, 0.1]].forEach(([P, x, z], i) => person(S, c, P, { x, y: 0, z, expr: t < tArg3 ? "stern" : "proud", arms: i === 1 ? "cross" : "hips", swaps: [tArg3] }));
    flagPop(S, this, c, "fU", "UY", tUru3, 260, 430, 0.36, { d: 1.0, dur: 0.15 });
    flagPop(S, this, c, "fA", "AR", tArg3, 820, 430, 0.36, { d: 1.0, dur: 0.15 });
    popF(S, this, c, "xx", 200, 200, (p) => fxNum(p, "×"), tArg3 + 0.1, 540, 440, 0.18, { d: 1.0, slam: true, dur: 0.14 });
  },
});
// ================================================================ 6. "Milhares de argentinos cruzaram o rio." The packed stands; the River Plate map with boats.
shot({
  name: "rio", set: "estadio", ...STAD, a: C(3, 2), b: C(4, 0),
  cam: cam2([12, 3.0, 10], [27, 5.5, -2], 50, [12.5, 3.0, 9.0], [27, 5.6, -2], 49, 2.5),
  act(S, c) {
    S.reset(); S.ball.visible = false; S.cheer(c.t, 0.8);
    const k = q(clamp01((c.t - tMilhares) / 1.6), 20);
    popF(S, this, c, "rio" + k, 900, 640, (p) => fxMapaRio(p, k), tMilhares, 540, 1080, 0.84, { d: 1.0, dur: 0.16 });
  },
});
// ================================================================ 7. "Antes do jogo, uma briga:" The locker room: the captains face off, each with his ball.
const LR = -27.2;
shot({
  name: "briga", set: "interior", ...ROOM, a: C(4, 0), b: C(4, 2),
  cam: cam2([LR + 0.05, 1.5, 1.4], [LR, 1.3, -2.6], 44, [LR + 0.05, 1.5, 1.05], [LR, 1.31, -2.6], 43, 2),
  act(S, c) {
    const t = c.t;
    person(S, c, CAST.capUY, { x: LR - 0.75, y: 0, z: -1.6, expr: t < tBriga ? "stern" : "shout", arms: "pointL", swaps: [tBriga] });
    person(S, c, CAST.capAR, { x: LR + 0.75, y: 0, z: -1.6, expr: t < tBriga ? "stern" : "shout", arms: "hips", swaps: [tBriga] });
    bola(S, "bb", "UY", [LR - 1.12, 1.0, -1.45], 0.3); bola(S, "bb", "AR", [LR + 1.12, 1.0, -1.45], 0.27);
    popF(S, this, c, "fala1", 560, 320, (p) => fxFala(p, "A NOSSA!", "#3f7ad0"), tBriga, 300, 430, 0.42, { d: 1.0, dur: 0.15 });
    popF(S, this, c, "fala2", 560, 320, (p) => fxFala(p, "NÃO, A NOSSA!", "#c8242c", true), tBriga + 0.35, 780, 560, 0.46, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 8. "cada time queria jogar com a SUA bola." The two balls up front, labelled.
shot({
  name: "suaBola", set: "interior", ...ROOM, a: C(4, 2), b: C(5, 0),
  cam: shaken(cam2([LR + 0.05, 1.35, 0.6], [LR, 1.15, -2.6], 44, [LR + 0.05, 1.35, 0.35], [LR, 1.16, -2.6], 43, 2), tSua, 0.02),
  act(S, c) {
    const t = c.t;
    person(S, c, CAST.capUY, { x: LR - 0.7, y: 0, z: -1.9, expr: "stern", arms: "cross" });
    person(S, c, CAST.capAR, { x: LR + 0.7, y: 0, z: -1.9, expr: "stern", arms: "cross" });
    popF(S, this, c, "bUY", 400, 440, (p) => fxBola(p, { kind: "UY", tag: "URUGUAI" }), this.a + 0.15, 290, 1300, 0.4, { d: 1.0, dur: 0.15, slam: t > tSua - 0.2 && t < tSua + 0.2 });
    popF(S, this, c, "bAR", 400, 440, (p) => fxBola(p, { kind: "AR", tag: "ARGENTINA" }), this.a + 0.35, 790, 1300, 0.4, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 9. "Sabe o dono da bola, na pelada?" Kids in the street; the ball's owner, smug.
shot({
  name: "dono", set: "cidade", ...TOWN, a: C(5, 0), b: C(5, 2),
  cam: cam2([0.3, 1.25, 3.4], [0.1, 0.95, -1.0], 44, [0.3, 1.25, 3.1], [0.1, 0.96, -1.0], 43, 2),
  act(S, c) {
    const t = c.t;
    S.reset();
    person(S, c, CAST.dono, { x: 0.1, y: 0, z: -0.8, expr: t < tDono ? "smile" : "sly", arms: "hips", swaps: [tDono] });
    bola(S, "dn", "AR", [0.42, 0.62, -0.7], 0.22);
    person(S, c, CAST.kid1, { x: -0.8, y: 0, z: -1.4, expr: t < tPelada ? "neutral" : "pained", arms: t < tPelada ? undefined : "shrug", swaps: [tPelada] });
    person(S, c, CAST.kid2, { x: 0.95, y: 0, z: -1.6, expr: t < tPelada ? "neutral" : "nervous", arms: "cross", swaps: [tPelada] });
    popF(S, this, c, "donoT", 900, 240, (p) => fxName(p, "O DONO DA BOLA", "manda no jogo"), tDono, 540, 1500, 0.8, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 10. "Imagina isso numa final de Copa." The captains on the pitch, each hugging his ball.
shot({
  name: "imagina", set: "estadio", ...STAD, a: C(5, 2), b: C(6, 0),
  cam: cam2([0, 1.5, 4.2], [0, 1.2, -0.6], 44, [0, 1.5, 3.8], [0, 1.21, -0.6], 43, 2.5),
  act(S, c) {
    const t = c.t;
    S.reset(); S.ball.visible = false; S.cheer(t, 0.4);
    person(S, c, CAST.capUY, { x: -0.8, y: 0, z: -0.6, expr: t < tCopa5 ? "stern" : "shout", arms: "cross", look: 0.6, swaps: [tCopa5] });
    person(S, c, CAST.capAR, { x: 0.8, y: 0, z: -0.6, expr: t < tCopa5 ? "stern" : "shout", arms: "cross", look: -0.6, swaps: [tCopa5] });
    bola(S, "im", "UY", [-0.8, 1.0, -0.42], 0.3); bola(S, "im", "AR", [0.8, 1.0, -0.42], 0.27);
    popF(S, this, c, "copaQ", 760, 380, (p) => fxStamp2(p, "NUMA FINAL", "DE COPA!", "#c8242c", "#fbf6ea"), tCopa5, 540, 400, 0.7, { d: 1.0, slam: true, dur: 0.16, rot: 0.05 });
  },
});
// ================================================================ 11. "A solução: uma bola pra cada tempo." The referee rules; the split card.
shot({
  name: "solucao", set: "estadio", ...STAD, a: C(6, 0), b: C(6, 2),
  cam: cam2([0.05, 1.5, 2.0], [0, 1.3, -1.4], 44, [0.05, 1.5, 1.7], [0, 1.31, -1.4], 43, 2),
  act(S, c) {
    const t = c.t;
    S.reset(); S.ball.visible = false;
    person(S, c, CAST.juiz, { x: REF[0], y: 0, z: REF[2], expr: t < tSolucao ? "neutral" : "proud", arms: t < tSolucao ? "hips" : "raiseL", armK: t * 3, swaps: [tSolucao] });
    popF(S, this, c, "div", 900, 520, (p) => fxDivisao(p), tCada6, 540, 420, 0.86, { d: 1.0, dur: 0.16 });
  },
});
// ================================================================ 12. "Na moeda, a argentina saiu primeiro." The coin spins; ARGENTINA first.
shot({
  name: "moeda", set: "estadio", ...STAD, a: C(6, 2), b: C(7, 0),
  cam: cam2([0.05, 1.45, 1.6], [0, 1.4, -1.4], 42, [0.05, 1.45, 1.35], [0, 1.41, -1.4], 41, 2),
  act(S, c) {
    const t = c.t, land = tArg6, spinning = t < land;
    S.reset(); S.ball.visible = false;
    person(S, c, CAST.juiz, { x: REF[0], y: 0, z: REF[2], expr: spinning ? "suspicious" : "smile", arms: spinning ? "raiseL" : "point", look: spinning ? 0 : 0.4, swaps: [land] });
    const sp = spinning ? Math.abs(Math.cos((t - this.a) * 14)) : 1, side = spinning ? Math.floor((t - this.a) * 14 / Math.PI) % 2 : 0;
    popF(S, this, c, "moeda" + side + q(sp, 6), 400, 400, (p) => fxMoeda(p, side, q(sp, 6)), this.a + 0.05, 540, spinning ? 420 - 160 * Math.sin(clamp01((t - this.a) / (land - this.a)) * Math.PI) : 470, 0.34, { d: 1.0, dur: 0.12 });
    flagPop(S, this, c, "fAr", "AR", land, 820, 1170, 0.4, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 13. "Primeiro tempo, bola argentina: Argentina 2 a 1." The Argentine ball in play; the board: URU 1 × 2 ARG.
shot({
  name: "tempo1", set: "estadio", ...STAD, a: C(7, 0), b: C(8, 0),
  cam: cam2([1.5, 1.6, -15], [0, 6.5, -50], 50, [1.5, 1.6, -16.5], [0, 6.8, -50], 49, 3),
  act(S, c) {
    const t = c.t;
    S.reset(); S.cheer(t, t > tDois1 ? 0.9 : 0.3);
    ballAt(S, S.ball, [0.6, BALL_R, -18.5], t * 3);
    board(S, "1º TEMPO", t < tDois1 ? 1 : 1, t < tDois1 ? 1 : 2, t > tDois1 && t < tDois1 + 0.5 ? 1 - (t - tDois1) / 0.5 : 0);
    [[CAST.ar1, -1.4, -20.5], [CAST.ar2, 2.4, -21.5]].forEach(([P, x, z], i) => person(S, c, P, { x, y: 0, z, expr: t < tDois1 ? "stern" : "laugh", arms: t < tDois1 ? "hips" : "cheer", armK: t * 7 + i, swaps: [tDois1] }));
    popF(S, this, c, "tagAR", 400, 440, (p) => fxBola(p, { kind: "AR", tag: "ARGENTINA" }), tBolaAr, 250, 1650, 0.28, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 14. "Segundo tempo, bola uruguaia..." The ball is swapped: the Uruguayan one on the spot.
shot({
  name: "tempo2", set: "estadio", ...STAD, a: C(8, 0), b: C(8, 2),
  cam: cam2([0.3, 1.25, 3.5], [0, 0.75, -0.5], 46, [0.3, 1.23, 3.2], [0, 0.75, -0.5], 45, 2),
  act(S, c) {
    const t = c.t;
    S.reset(); S.ball.visible = false;
    ballAt(S, S.ball2, [0, BALL_R, 0], 0.8);
    person(S, c, CAST.juiz, { x: -0.72, y: 0, z: -1.3, expr: "proud", arms: "point", look: 0.4 });
    person(S, c, CAST.capUY, { x: 0.75, y: 0, z: -1.4, expr: t < tBolaUy ? "stern" : "grin", arms: t < tBolaUy ? "cross" : "cheer", armK: t * 6, swaps: [tBolaUy] });
    popF(S, this, c, "tagUY", 400, 440, (p) => fxBola(p, { kind: "UY", tag: "URUGUAI" }), tBolaUy, 540, 420, 0.36, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 15. "e o Uruguai vira: 4 a 2." The board flips: URU 4 × 2 ARG.
shot({
  name: "vira", set: "estadio", ...STAD, a: C(8, 2), b: C(8, 4),
  cam: shaken(cam2([0, 4.0, -24], [0, 9.6, -50], 48, [0, 4.2, -25.5], [0, 9.8, -50], 47, 2), tQuatro, 0.03),
  act(S, c) {
    const t = c.t;
    S.reset(); S.ball.visible = false; S.cheer(t, t > tQuatro ? 1 : 0.5);
    const sc = t < tVira ? 1 : t < tVira + 0.45 ? 2 : t < tQuatro ? 3 : 4;
    board(S, "2º TEMPO", sc, 2, t > tQuatro && t < tQuatro + 0.5 ? 1 - (t - tQuatro) / 0.5 : 0);
    popF(S, this, c, "vira", 760, 380, (p) => fxStamp2(p, "VIRADA!", "", "#2f6ab0", "#fbf6ea"), tQuatro, 540, 1640, 0.7, { d: 1.0, slam: true, dur: 0.16, rot: -0.05 });
  },
});
// ================================================================ 16. "Campeão." The Uruguayan captain lifts the cup; confetti.
shot({
  name: "campeao", set: "estadio", ...STADG, a: C(8, 4), b: C(9, 0),
  cam: cam2([0.05, 1.5, 1.9], [0, 1.55, -1.0], 44, [0.05, 1.5, 1.7], [0, 1.56, -1.0], 43, 1.5),
  act(S, c) {
    const t = c.t;
    S.reset(); S.ball.visible = false; S.cheer(t, 1);
    person(S, c, CAST.capUY, { x: 0, y: 0, z: -1.0, expr: "laugh", arms: "trophy", swaps: [tCampeao] });
    S.cast.fx({ key: "rimet", cw: 360, ch: 560, draw: (p) => fxRimet(p, 0.5), x: 0, y: 2.3, z: -0.95, w: 0.36, h: 0.56, face: "yaw", kind: "lit" });
    confetti(S, c, [0, 2.4, -1.7]);
  },
});
// ================================================================ 17. "O juiz, um belga, saiu escoltado pela polícia direto pro navio." Down the street to the ship.
shot({
  name: "navio", set: "cidade", ...TOWNG, a: C(9, 0), b: C(10, 0),
  cam(u) { const t = this.a + u, x0 = 3.2 - 1.9 * Math.max(0, t - tEscoltado + 0.3); return { pos: [x0 + 0.9, 1.55, 3.4], look: [x0 + 0.7, 1.15, -0.4], fov: 46, roll: 0 }; },
  act(S, c) {
    const t = c.t, x0 = 3.2 - 1.9 * Math.max(0, t - tEscoltado + 0.3), run = t > tEscoltado - 0.3;
    S.reset();
    [[CAST.pol1, 0.0, -0.55], [CAST.juiz, 0.75, 0.15], [CAST.pol2, 1.5, -0.45]].forEach(([P, dx, dz], i) => {
      person(S, c, P, { x: x0 + dx, y: 0, z: dz, expr: i === 1 ? (run ? "nervous" : "neutral") : "stern", mode: run ? "march" : "stand", view: run ? "side" : "front", dir: [-1, 0], phase: (t * 1.6 + i * 0.3) % 1, swaps: [tEscoltado] });
    });
    popF(S, this, c, "navio", 900, 520, (p) => fxNavio(p), tNavio, 540, 420, 0.8, { d: 1.0, dur: 0.16 });
    flagPop(S, this, c, "fBE", "BE", tBelga, 820, 1640, 0.3, { d: 1.0, dur: 0.15, until: tNavio });
  },
});
// ================================================================ 18. "Só que tem um detalhe." A researcher in the archive, suspicious; magnifier.
shot({
  name: "detalhe", set: "interior", ...ROOM, a: C(10, 0), b: C(11, 0),
  cam: cam2([0.05, 1.42, 0.5], [0, 1.33, -3.4], 42, [0.05, 1.42, 0.2], [0, 1.34, -3.4], 41, 1.5),
  act(S, c) {
    const t = c.t;
    person(S, c, CAST.pesq, { x: 0, y: 0.6, z: -3.35, mode: "sit", expr: t < tDetalhe ? "neutral" : "suspicious", arms: "cross", look: 0.3, swaps: [tDetalhe] });
    popF(S, this, c, "lupaD", 300, 300, (p) => fxMagnifier(p), tDetalhe, 800, 1640, 0.28, { d: 1.0, dur: 0.15, rot: -0.2 });
  },
});
// ================================================================ 19. "Um pesquisador foi atrás dos jornais da época..." Old papers slide in; the magnifier sweeps.
shot({
  name: "jornais", set: "mesa", ...DESK, a: C(11, 0), b: C(11, 1),
  cam: deskCam(),
  act(S, c) {
    const u = c.u;
    [[-0.34, 0.06, 0], [0.0, -0.06, 1], [0.34, 0.04, 2]].forEach(([x, rot, i]) => { const k = smooth((u - 0.15 - i * 0.3) / 0.4); if (k > 0) paper(S, "jn" + i, 720, 960, (p) => fxJornal30(p, i), k, rot, x, 0.4); });
    const m = clamp01((u - 1.0) / 1.0);
    S.cast.fx({ key: "lupaJ", cw: 300, ch: 300, draw: (p) => fxMagnifier(p), x: -0.35 + 0.7 * m, y: 0.12, z: -0.05 + 0.05 * Math.sin(m * 6), w: 0.26, h: 0.26, flat: true, rot: 0.3, kind: "lit" });
  },
});
// ================================================================ 20. "NENHUM fala em duas bolas." The stamp over the papers.
shot({
  name: "nenhum", set: "mesa", ...DESK, a: C(11, 1), b: C(12, 0),
  cam: shaken(deskCam(1), tNenhum, 0.03),
  act(S, c) {
    [[-0.34, 0.06, 0], [0.0, -0.06, 1], [0.34, 0.04, 2]].forEach(([x, rot, i]) => paper(S, "jn" + i, 720, 960, (p) => fxJornal30(p, i), 1, rot, x, 0.4));
    popF(S, this, c, "nenhumS", 760, 380, (p) => fxStamp2(p, "NENHUM", "FALA EM DUAS BOLAS", "#c8242c", ""), tNenhum, 540, 760, 0.84, { d: 1.0, slam: true, dur: 0.16, rot: -0.08 });
  },
});
// ================================================================ 21. "O próprio juiz escreveu que a bola foi escolhida no cara ou coroa." The memoir; the coin.
shot({
  name: "memorias", set: "mesa", ...DESK, a: C(12, 0), b: C(13, 0),
  cam: deskCam(),
  act(S, c) {
    const t = c.t, k = smooth((c.u - 0.05) / 0.35), kl = q(clamp01((t - tEscreveu) / 1.4), 3);
    paper(S, "mem" + kl, 720, 960, (p) => fxMemorias(p, kl), k);
    const sp = Math.abs(Math.cos((t - tCara) * 12)), side = Math.floor((t - tCara) * 12 / Math.PI) % 2;
    if (t > tCara) popF(S, this, c, "moedaM" + side + q(sp, 6), 400, 400, (p) => fxMoeda(p, side, q(sp, 6)), tCara, 820, 1080, 0.26, { d: 1.0, dur: 0.12 });
  },
});
// ================================================================ 22. "E nas fotos, parece a mesma bola o jogo todo." Two photos, the same ball circled; =.
shot({
  name: "fotos", set: "mesa", ...DESK, a: C(13, 0), b: C(14, 0),
  cam: deskCam(1),
  act(S, c) {
    const t = c.t, u = c.u;
    [[-0.25, -0.2, 0.06, "1º TEMPO", 0], [0.25, 0.1, -0.05, "2º TEMPO", 1]].forEach(([x, z, rot, tag, i]) => { const k = smooth((u - 0.1 - i * 0.35) / 0.4);
      if (k > 0) flat(S, "foto" + i, 600, 460, (p) => fxFoto30(p, { tag }), x, 0.012 + 0.002 * i, z - 0.8 * (1 - k), 0.46, 0.353, rot); });
    popF(S, this, c, "igual", 200, 200, (p) => fxNum(p, "="), tMesma, 540, 700, 0.2, { d: 1.0, slam: true, dur: 0.14 });
    popF(S, this, c, "mesmaS", 760, 380, (p) => fxStamp2(p, "A MESMA", "BOLA?", "#2f6ab0", "#fbf6ea"), tTodo, 540, 400, 0.6, { d: 1.0, slam: true, dur: 0.16, rot: 0.05 });
  },
});
// ================================================================ 23. "Essa bola argentina, aliás, tá hoje num museu... na Inglaterra." The glass case; England's flag.
shot({
  name: "museu", set: "interior", ...ROOM, a: C(14, 0), b: C(15, 0),
  cam: cam2([24.4, 1.75, 1.4], [24, 1.3, -1.2], 40, [24.3, 1.68, 0.9], [24, 1.32, -1.2], 39, 3),
  act(S, c) {
    S.reset();
    popF(S, this, c, "museuT", 900, 240, (p) => fxName(p, "BOLA DA FINAL", "Copa de 1930"), tMuseu, 540, 1500, 0.8, { d: 1.0, dur: 0.15 });
    flagPop(S, this, c, "fEN", "EN", tInglaterra, 800, 420, 0.38, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 24. "E você: duas bolas ou uma só? Comenta aí." YOU on the pitch with the two balls.
shot({
  name: "voce", set: "estadio", ...STAD, a: C(15, 0), b: DURATION,
  cam: cam2([0.0, 1.5, 3.6], [0.0, 1.3, -0.4], 44, [0.0, 1.5, 3.3], [0.0, 1.31, -0.4], 43, 3),
  act(S, c) {
    const t = c.t;
    S.reset(); S.ball.visible = false; S.cheer(t, 0.3);
    person(S, c, CAST.voce, { x: 0, y: 0, z: -0.4, expr: t < tDuas15 ? "smile" : t < tComenta ? "suspicious" : "grin", arms: "shrug", swaps: [tDuas15, tComenta] });
    bola(S, "vc", "AR", [-0.62, 1.05, -0.25], 0.26); bola(S, "vc", "UY", [0.62, 1.05, -0.25], 0.29);
    popF(S, this, c, "coment", 700, 320, (p) => fxComment(p, "DUAS BOLAS OU UMA SÓ?", "COMENTA AÍ"), tVoce + 0.1, 540, 360, 0.86, { dur: 0.16 });
  },
});

// ---------------- sound cues ----------------
export const CUES = {
  psiu: 0.1, duas: tDuas, pelo: tPelo, fifa: tFifa, conta: tConta, uru2: tUru2, y1930: t1930, primeira2: tPrimeira2, final3: tFinal3, uru3: tUru3,
  arg3: tArg3, milhares: tMilhares, rio: tRio, antes: tAntes, briga: tBriga, cada: tCada, sua: tSua, sabe: tSabe, dono: tDono, pelada: tPelada,
  imagina: tImagina, copa5: tCopa5, solucao: tSolucao, cada6: tCada6, moeda: tMoeda, arg6: tArg6, prim6: tPrim6, prim7: tPrim7, bolaAr: tBolaAr,
  dois1: tDois1, segundo: tSegundo, bolaUy: tBolaUy, vira: tVira, quatro: tQuatro, campeao: tCampeao, juiz9: tJuiz9, belga: tBelga,
  escoltado: tEscoltado, navio: tNavio, detalhe: tDetalhe, pesq: tPesq, jornais: tJornais, nenhum: tNenhum, proprio: tProprio, escreveu: tEscreveu,
  cara: tCara, coroa: tCoroa, fotos: tFotos, mesma: tMesma, todo: tTodo, essa: tEssa, museu: tMuseu, inglaterra: tInglaterra, voce: tVoce,
  duas15: tDuas15, so: tSo, comenta: tComenta,
  cuts: SHOTS.map((s) => s.a), sets: SHOTS.map((s) => s.set), names: SHOTS.map((s) => s.name), lights: SHOTS.map((s) => s.light),
  starts: Object.fromEntries(SHOTS.map((s) => [s.name, s.a])),
};

// ---------------- timeline helpers ----------------
for (const s of SHOTS) { s.fa = Math.round(s.a * FPS); s.fb = Math.min(TOTAL, Math.round(s.b * FPS)); s.dur = s.b - s.a; }
SHOTS[SHOTS.length - 1].fb = TOTAL;
SHOTS.forEach((s, i) => { if (i > 0 && s.xf === undefined && SHOTS[i - 1].set !== s.set) s.xf = 3; });
export const FLASH_AT = tDuas;
export const shotAt = (f) => SHOTS.find((s) => f >= s.fa && f < s.fb) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f) => {
  const s = shotAt(f), i = SHOTS.indexOf(s);
  if (s.xf && i > 0 && f < s.fa + s.xf) return [{ shot: SHOTS[i - 1], alpha: 1 }, { shot: s, alpha: (f - s.fa + 1) / (s.xf + 1) }];
  return [{ shot: s, alpha: 1 }];
};
/** short white flashes: DUAS BOLAS, 4 a 2, NENHUM */
const FLASHES = [[tDuas + 0.02, 0.3], [tQuatro + 0.02, 0.3], [tNenhum + 0.02, 0.25]];
export const flashAt = (f) => { let v = 0; for (const [t0, a] of FLASHES) { const d = f - Math.round(t0 * FPS); if (d >= 0 && d < 4) v = Math.max(v, a * [1, 0.58, 0.29, 0.11][d]); } return v; };
export { V, LINES, W, keyCam, inFront };
