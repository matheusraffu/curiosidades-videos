// Shot plan for "A Índia desistiu da Copa de 1950 por causa de chuteira?" (myth vs fact), timed to timing.js (narration 68.7 s,
// 14 lines). Lines: 0 hook (a barefoot Indian player; the flag, the boot), 1 that's the legend; the truth is weirder,
// 2 1950: the Cup in Brazil, 3 India got the Asian slot without playing (the others withdrew), 4 but India didn't come either,
// 5 the legend: FIFA banned them from playing barefoot, 6 they did play barefoot: London 1948 vs France, lost 2-1, 7 the catch:
// FIFA didn't require boots (rule from 1953), 8 so why?, 9 imagine half the world by ship, little money, no time to train,
// 10 the organisers offered help; the federation dithered and gave up, 11 for them the Olympics were everything,
// 12 the only World Cup India ever reached, it turned down, 13 did you believe the boot story? comment.
// Places: estadio (the Maracanã of 1950, London 1948), interior (the federation office x 0; the locker room x -24),
// mesa (the desk from above: the slot sheet, the rule book, the sea route).
import * as THREE from "three";
import { DURATION, PHRASES } from "./timing.js";
import { fxScore, fxBigStamp, fxStamp2, fxRibbon, fxQ, fxSpark, fxShh, fxYear, fxTitle, fxComment, fxEnvelope, fxRimet, fxFlagBR,
  fxMedal, fxShirt, fxMagnifier, fxSweat, fxFlagIN, fxBoot, fxVaga, fxRegra, fxRota, fxPurse, fxTelegrama, fxRelogio } from "./src/toonx.js";
import { lidAt } from "./cast.js";
import { SCORE, BALL_R, FLAG } from "./world.js";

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
/** pop placed in frame pixels: centre (xPx, yPx) of the 1080 x 1920 frame, width = wFrac of the frame width (at d, default 1.2 m) */
const popF = (S, s, c, key, cw, ch, draw, t0, xPx, yPx, wFrac, o = {}) => {
  const d = o.d ?? 1.2, cam = s.cam(c.u), halfH = d * Math.tan((cam.fov * Math.PI) / 360), fw = 2 * halfH * 0.5625;
  const w = wFrac * fw, h = (w * ch) / cw;
  pop(S, s, c, key, cw, ch, draw, t0, d, w, h, ((xPx - 540) / 540) * (fw / 2), ((960 - yPx) / 960) * halfH, o);
};
const popAt = (S, c, key, cw, ch, draw, t0, P, w, h, o = {}) => {
  const k = (c.t - t0) / (o.dur ?? 0.16);
  if (k < 0 || (o.until !== undefined && c.t > o.until)) return;
  const sc = o.slam ? 1 + 0.9 * (1 - easeOut(k)) : 0.4 + 0.6 * easeOut(k) + 0.12 * Math.sin(clamp01(k) * Math.PI);
  S.cast.fx({ key, cw, ch, draw, x: P[0], y: P[1], z: P[2], w: w * sc, h: h * sc, rot: o.rot ?? 0, kind: o.kind, face: o.face });
};
const flat = (S, key, cw, ch, draw, x, y, z, w, h, rot = 0) => S.cast.fx({ key, cw, ch, draw, x, y, z, w, h, flat: true, rot, kind: "lit" });
const ballAt = (S, P, spin = 0) => { const b = S.ball; b.visible = true; b.position.set(P[0], P[1], P[2]); b.rotation.set(spin, spin * 0.6, spin * 0.3); };
const arc = (A, B, k, h) => { const p = lerp3(A, B, clamp01(k)); p[1] += h * 4 * clamp01(k) * (1 - clamp01(k)); return p; };
/** tears: two drops sliding down from the eyes of a face at (x, y, z); off = [dx, dz] toward the camera */
const tears = (S, c, key, x, y, z, off = [0, 0.18], sz = 0.034) => {
  for (const [i, s] of [[0, -1], [1, 1]]) {
    const k = (c.t * 1.3 + i * 0.45) % 1, side = off[0] !== 0 ? [0, s * 0.075] : [s * 0.075, 0];
    S.cast.fx({ key: key + i, cw: 120, ch: 180, draw: (p) => fxSweat(p), x: x + off[0] + side[0], y: y - 0.02 - 0.17 * k, z: z + off[1] + side[1], w: sz, h: sz * 1.5 });
  }
};
const spark = (S, c, t0, P, size = 0.3) => { const k = (c.t - t0) / 0.55; if (k > 0 && k < 1) S.cast.fx({ key: "spark" + Math.round(k * 14), cw: 200, ch: 200, draw: (p) => fxSpark(p, Math.sin(k * Math.PI)), x: P[0], y: P[1], z: P[2], w: size, h: size }); };
const ENV = (S, key, x, z, rot, w = 0.3) => flat(S, key, 600, 420, (p) => fxEnvelope(p, 0), x, 0.014, z, w, w * 0.7, rot);

// ---------------- cast ----------------
const WHITE = "#f4f1ea", NAVY = "#2350b8", SKY = "#8cc8f0", RED = "#d93b3b";
const INSK = ["#a0663e", "#8d5a3b", "#b07a52", "#7a4a30", "#9a6440", "#a87048"];
// India: sky blue and white, and BAREFOOT (socks and boots in skin tones); France 1948: blue, white, red socks
const ind = (num, i, extra = {}) => { const skin = INSK[i % INSK.length]; return { o: { jacket: SKY, pants: WHITE, boots: skin, hat: "hair", hair: "#1e1410", skin,
  kit: { shirt: SKY, shorts: WHITE, socks: skin, numCol: NAVY, collar: NAVY, num }, ...extra }, seed: 500 + i * 7 + num }; };
const fra = (num, i) => ({ o: { jacket: NAVY, pants: WHITE, boots: "#24242a", hat: "hair", hair: ["#3a2a1e", "#8a6a3a", "#1e1410"][i % 3], skin: ["#f0c8a8", "#e8b898", "#ecc0a0"][i % 3],
  kit: { shirt: NAVY, shorts: WHITE, socks: RED, numCol: WHITE, collar: WHITE, num } }, seed: 560 + i * 7 + num });
const br50 = (num, i) => ({ o: { jacket: WHITE, pants: NAVY, boots: "#24242a", hat: "hair", hair: "#1e1410", skin: ["#8d5a3b", "#c99067", "#a06a46", "#e0b08a", "#b07a52", "#7a4a30"][i % 6],
  kit: { shirt: WHITE, shorts: NAVY, socks: WHITE, numCol: NAVY, collar: NAVY, num } }, seed: 600 + i * 7 + num });
const CAST = {
  in10: ind(10, 0), in7: ind(7, 1), in9: ind(9, 2), in4: ind(4, 3),
  fr9: fra(9, 0), fr5: fra(5, 1), fr11: fra(11, 2),
  br: [br50(5, 0), br50(3, 1), br50(9, 2), br50(4, 3), br50(8, 4), br50(10, 5)],
  // "the FIFA" of the legend: a stern official (nobody in particular)
  fifa: { o: { jacket: "#2a2a34", pants: "#2a2a34", boots: "#1e1e22", hat: "bowler", hatCol: "#1a1a20", hair: "#b0aaa0", skin: "#e8c0a0", moustache: "#b0aaa0", tie: "#8a2a2a", build: "stout" }, seed: 621 },
  // the federation officials (nobody in particular)
  off: (i) => ({ o: { jacket: ["#e9e2d0", "#4a4f5e", "#6a5a4a"][i], pants: "#3a3a44", boots: "#1e1e22", hat: i === 1 ? "bowler" : "hair", hatCol: "#2b2731", hair: ["#2b1d16", "#1e1410", "#6a6a6a"][i],
    skin: ["#a0663e", "#8d5a3b", "#b07a52"][i], tie: ["#1f3f7a", "#8a2a2a", "#2a6a3a"][i], moustache: i === 2 ? "#6a6a6a" : undefined, build: i === 1 ? "stout" : undefined }, seed: 640 + i * 9 }),
};
export { CAST, person };

// ---------------- word times ----------------
const tPais = R(0, "país"), tDesistiu0 = R(0, "desistiu"), tChut0 = R(0, "chuteira");
const tLenda = R(1, "lenda"), tVerdade = R(1, "verdade"), tEsq = R(1, "esquisita");
const t1950 = R(2, "1950"), tBrasil2 = R(2, "brasil");
const tIndia3 = R(3, "índia"), tVaga = R(3, "vaga"), tDesistiram = R(3, "desistiram");
const tIndia4 = R(4, "índia"), tVeio = R(4, "veio");
const tLenda5 = R(5, "lenda"), tFifa5 = R(5, "fifa"), tProibiu = R(5, "proibiu"), tDescalcos = R(5, "descalços");
const tJogavam = R(6, "jogavam"), tAssim = R(6, "assim"), t48 = R(6, "48"), tFranca = R(6, "frança"), tChao = R(6, "chão"), tPerderam = R(6, "perderam"), t21 = R(6, "2");
const tDetalhe = R(7, "detalhe"), tExigia = R(7, "exigia"), tChut7 = R(7, "chuteira"), tRegra = R(7, "regra"), t1953 = R(7, "1953");
const tVieram = R(8, "vieram");
const tImag = R(9, "imagina"), tNavio = R(9, "navio"), tDinheiro = R(9, "dinheiro"), tTempo = R(9, "tempo"), tTreinar = R(9, "treinar");
const tOrg = R(10, "organizadores"), tAjuda = R(10, "ajuda"), tFed = R(10, "federação"), tEnrolou = R(10, "enrolou"), tEnrolou2 = R(10, "enrolou", 1), tDesistiu10 = R(10, "desistiu");
const tCraques = R(11, "craques"), tOlimp = R(11, "olimpíada"), tTudo = R(11, "tudo");
const tResultado = R(12, "resultado"), tUnica = R(12, "única"), tRecusou = R(12, "recusou");
const tVoce = R(13, "você"), tChut13 = R(13, "chuteira"), tComenta = R(13, "comenta");
const KICK = tAssim + 0.15; // the barefoot kick

const board = (S, o) => {
  const st = { head: o.head, l: o.l, r: o.r, clock: o.clock, flash: Math.round((o.flash ?? 0) * 6) / 6, cl: o.cl, cr: o.cr, nl: o.nl, nr: o.nr };
  S.cast.fx({ key: "score|" + JSON.stringify(st), cw: 1000, ch: 640, draw: (p) => fxScore(p, st), x: SCORE.x, y: SCORE.y, z: SCORE.z, w: SCORE.w, h: SCORE.h, face: 0 });
};
const B48 = (l, r, o = {}) => ({ head: "ÍNDIA × FRANÇA", l, r, clock: "LONDRES 1948", cl: SKY, cr: NAVY, nl: "IND", nr: "FRA", ...o });
const flashFor = (t, th) => { const d = t - th; return d >= 0 && d < 0.5 ? 1 - d / 0.5 : 0; };
const INFLAG = (S, c, key, t0, x, y, w, s, o = {}) => popF(S, s, c, key + (Math.round(c.t * 8) % 40), 450, 320, (p) => fxFlagIN(p, c.t * 3), t0, x, y, w, o);

export const SHOTS = [];
const shot = (o) => { o.id = SHOTS.length + 1; o.dof ??= () => ({ cInf: 3 }); SHOTS.push(o); return o; };
const PL = [22.4, 0, -2.0]; // the Indian no. 10 at the east touchline, the packed stand behind him

// ================================================================ 1. HOOK A: "Espera." The barefoot no. 10 whispers (close, moving).
shot({
  name: "hookA", set: "estadio", light: "stadG", a: 0, b: C(0, 1), sun: { az: 210, el: 30 },
  cam: (u) => keyCam([{ t: 0, pos: [20.25, 1.5, -1.55], look: [22.4, 1.42, -2.0], fov: 36, roll: 0.02 }, { t: 1.2, pos: [20.4, 1.5, -1.6], look: [22.4, 1.44, -2.0], fov: 35 }], u),
  act(S, c) {
    S.reset();
    person(S, c, CAST.in10, { x: PL[0], y: 0, z: PL[2], expr: "sly", arms: "whisperL" });
    popF(S, this, c, "psiu", 500, 300, (p) => fxShh(p), 0.1, 790, 470, 0.42, { dur: 0.14 });
    S.cheer(c.t, 0.15);
  },
});
// ================================================================ 2. HOOK B: "Um país desistiu da Copa no Brasil... por causa de CHUTEIRA?" Full body: bare feet.
shot({
  name: "hookB", set: "estadio", light: "stadG", a: C(0, 1), b: C(1, 0), sun: { az: 210, el: 30 },
  cam(u) { const c = keyCam([{ t: 0, pos: [18.7, 1.05, -1.75], look: [22.4, 0.98, -2.0], fov: 44 }, { t: 4.0, pos: [18.95, 1.05, -1.78], look: [22.4, 1.0, -2.0], fov: 43 }], u); c.pos[1] += shake(u + this.a, tChut0, 0.03, 0.3); return c; },
  act(S, c) {
    S.reset(); S.ball.visible = false;
    const t = c.t;
    person(S, c, CAST.in10, { x: PL[0], y: 0, z: PL[2], expr: t < tChut0 ? "proud" : "shock", arms: t < tChut0 ? "hips" : "shrug", swaps: [tDesistiu0, tChut0] });
    INFLAG(S, c, "inflagH", tPais, 820, 300, 0.36, this, { slam: true, dur: 0.16 });
    popF(S, this, c, "bootH", 440, 300, (p) => fxBoot(p), tChut0, 300, 360, 0.44, { slam: true, dur: 0.16, rot: -0.1 });
    popF(S, this, c, "bootQ", 220, 300, (p) => fxQ(p, "#f4cf3a"), tChut0 + 0.3, 540, 330, 0.16, { dur: 0.14 });
    S.cheer(t, 0.2);
  },
});
// ================================================================ 3. "Pelo menos é o que diz a lenda. A verdade é bem mais ESQUISITA."
shot({
  name: "lenda", set: "estadio", light: "stadG", a: C(1, 0), b: C(2, 0), sun: { az: 210, el: 30 },
  cam: (u) => keyCam([{ t: 0, pos: [19.7, 1.46, -2.5], look: [22.4, 1.26, -2.0], fov: 40 }, { t: 4.0, pos: [19.95, 1.46, -2.45], look: [22.4, 1.28, -2.0], fov: 39 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.in10, { x: PL[0], y: 0, z: PL[2], expr: t < tVerdade ? "smug" : "sly", arms: t < tVerdade ? "cross" : "pointL", pointAng: -0.5, swaps: [tLenda, tVerdade] });
    popF(S, this, c, "mito", 900, 300, (p) => fxTitle(p, "É LENDA...", "OU VERDADE?"), tLenda, 540, 330, 0.82, { dur: 0.15 });
    S.cheer(t, 0.12);
  },
});
// ================================================================ 4. "1950. A Copa ia ser aqui, no Brasil." The packed stadium.
shot({
  name: "y1950", set: "estadio", light: "stad", a: C(2, 0), b: C(3, 0), sun: { az: 160, el: 46 },
  cam: (u) => keyCam([{ t: 0, pos: [0, 9.5, 30], look: [0, 2.2, -4], fov: 46 }, { t: 3.6, pos: [0, 7.8, 23.5], look: [0, 2.1, -4], fov: 45 }], u),
  act(S, c) {
    S.reset(); S.ball.visible = false; board(S, { head: "COPA DO MUNDO", clock: "1950" });
    const t = c.t;
    CAST.br.forEach((P, i) => person(S, c, P, { x: -4.6 + i * 1.84, y: 0, z: -1.0, expr: i % 2 ? "grin" : "smile", arms: t > tBrasil2 ? "cheer" : "hips", armK: t * 9 + i, swaps: [tBrasil2] }));
    popF(S, this, c, "y1950", 600, 300, (p) => fxYear(p, 1950), t1950, 540, 330, 0.62, { dur: 0.15, until: tBrasil2 - 0.05 });
    popF(S, this, c, "flagBR" + (Math.round(t * 8) % 40), 450, 320, (p) => fxFlagBR(p, t * 3), tBrasil2, 540, 360, 0.5, { dur: 0.15 });
    S.cheer(t, t > tBrasil2 ? 0.8 : 0.35);
  },
});
// ================================================================ 5. "E a Índia ganhou a vaga sem entrar em campo: os outros times da Ásia desistiram."
shot({
  name: "vaga", set: "mesa", light: "room", a: C(3, 0), b: C(4, 0), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 1.5, 0.34], look: [0, 0, -0.02], fov: 45 }, { t: 5.0, pos: [0.0, 1.28, 0.3], look: [0, 0, -0.03], fov: 44 }], u),
  act(S, c) {
    const t = c.t, k = easeOut((t - (this.a + 0.05)) / 0.45);
    const k2 = Math.round(clamp01((t - tVaga) / 0.4) * 8) / 8, k1 = Math.round(clamp01((t - tDesistiram) / 0.6) * 10) / 10;
    flat(S, "vaga" + k1 + "_" + k2, 720, 960, (p) => fxVaga(p, k1, k2), 0.0, 0.012, -0.9 + 0.9 * k, 0.62, 0.827, 0.15 * (1 - k) - 0.03);
    ENV(S, "envA", 0.42, 0.52, 0.5);
  },
});
// ================================================================ 6. "Só que a Índia também não veio." The flag, then NÃO VEIO.
shot({
  name: "naoveio", set: "estadio", light: "stad", a: C(4, 0), b: C(5, 0), sun: { az: 200, el: 44 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0, 1.6, 6.0], look: [0, 2.6, -12], fov: 46 }, { t: 1.8, pos: [0, 1.65, 5.2], look: [0, 2.7, -12], fov: 45 }], u); c.pos[1] += shake(u + this.a, tVeio, 0.03, 0.3); return c; },
  act(S, c) {
    S.reset(); S.ball.visible = false; S.scoreboard.visible = false;
    const t = c.t;
    INFLAG(S, c, "inflag6", this.a + 0.05, 540, 820, 0.62, this, { dur: 0.16 });
    popF(S, this, c, "naoVeio", 760, 380, (p) => fxStamp2(p, "NÃO", "VEIO!", "#d42a2a", "#fbf6ea"), tVeio, 540, 760, 0.7, { slam: true, dur: 0.16, rot: -0.1 });
    S.cheer(t, 0.1);
  },
});
// ================================================================ 7. "A lenda diz que a FIFA proibiu os indianos de jogar DESCALÇOS." The stern official points at his feet.
shot({
  name: "proibiu", set: "estadio", light: "stadG", a: C(5, 0), b: C(6, 0), sun: { az: 210, el: 30 },
  cam(u) { const c = keyCam([{ t: 0, pos: [18.4, 1.05, -2.3], look: [22.5, 0.98, -2.3], fov: 44 }, { t: 3.6, pos: [18.7, 1.05, -2.3], look: [22.5, 1.0, -2.3], fov: 43 }], u); c.pos[1] += shake(u + this.a, tDescalcos, 0.03, 0.3); return c; },
  act(S, c) {
    S.reset(); S.ball.visible = false;
    const t = c.t;
    person(S, c, CAST.fifa, { x: 22.5, y: 0, z: -2.95, expr: t < tProibiu ? "stern" : "angry", arms: t < tProibiu ? "cross" : "pointL", pointAng: 0.9, swaps: [tProibiu] });
    person(S, c, CAST.in10, { x: 22.6, y: 0, z: -1.65, expr: t < tProibiu ? "neutral" : "nervous", arms: "hips", swaps: [tProibiu] });
    popF(S, this, c, "lendaT", 900, 300, (p) => fxTitle(p, "A LENDA:", "A FIFA PROIBIU?"), tLenda5, 540, 330, 0.82, { dur: 0.15, until: tDescalcos - 0.05 });
    popF(S, this, c, "proibStamp", 760, 380, (p) => fxStamp2(p, "PROIBIDO", "DESCALÇO!", "#d42a2a", "#fbf6ea"), tDescalcos, 540, 330, 0.86, { slam: true, dur: 0.16, rot: -0.07 });
    S.cheer(t, 0.15);
  },
});
// ================================================================ 8. "E eles jogavam assim mesmo!" The barefoot kick.
shot({
  name: "assim", set: "estadio", light: "stad", a: C(6, 0), b: C(6, 1), sun: { az: 160, el: 46 },
  cam: (u) => keyCam([{ t: 0, pos: [3.6, 1.05, 10.6], look: [0.2, 0.85, 10.0], fov: 46 }, { t: 1.6, pos: [3.45, 1.05, 10.55], look: [0.2, 0.86, 10.0], fov: 45 }], u),
  act(S, c) {
    S.reset();
    const t = c.t, tk = KICK, pose = clamp01((t - (tk - 0.22)) / 0.45) * 0.7;
    person(S, c, CAST.in7, { x: 0.2, y: 0, z: 10.0, view: "side", dir: [0, -1], mode: "kick", pose, expr: t < tk ? "stern" : "grin", swaps: [tk] });
    const kb = (t - tk) / 0.6;
    if (kb < 0) ballAt(S, [0.15, BALL_R, 9.55]); else if (kb < 1) ballAt(S, arc([0.15, BALL_R, 9.55], [0.0, 1.6, 4.5], kb, 0.6), t * 12); else S.ball.visible = false;
    if (kb > 0 && kb < 1) spark(S, c, tk, [0.15, 0.3, 9.5], 0.5);
    popF(S, this, c, "peChao", 1000, 320, (p) => fxRibbon(p, "DESCALÇO!", "#f4cf3a", "#1f6a3a"), tAssim, 540, 330, 0.8, { dur: 0.15 });
    S.cheer(t, 0.3);
  },
});
// ================================================================ 9. "Nas Olimpíadas de 48, encararam a França quase todos de pé no chão..."
shot({
  name: "olimp48", set: "estadio", light: "stadG", a: C(6, 1), b: C(6, 3), sun: { az: 200, el: 26 },
  cam: (u) => keyCam([{ t: 0, pos: [0, 1.1, 5.6], look: [0, 0.95, -0.4], fov: 46 }, { t: 5.5, pos: [0, 1.1, 5.0], look: [0, 0.97, -0.4], fov: 45 }], u),
  act(S, c) {
    S.reset(); S.ball.visible = false;
    const t = c.t;
    [[CAST.in10, -0.7, -0.2], [CAST.in9, -1.25, -1.2], [CAST.in4, -0.35, -1.7]].forEach(([P, x, z], i) => person(S, c, P, { x, y: 0, z, expr: i ? "stern" : "proud", arms: "hips" }));
    [[CAST.fr9, 0.7, -0.2], [CAST.fr5, 1.25, -1.2], [CAST.fr11, 0.35, -1.7]].forEach(([P, x, z], i) => person(S, c, P, { x, y: 0, z, expr: i ? "stern" : "smug", arms: "cross" }));
    popF(S, this, c, "y1948", 600, 300, (p) => fxYear(p, 1948), t48, 540, 330, 0.6, { dur: 0.15, until: tFranca - 0.05 });
    popF(S, this, c, "versusIF", 900, 300, (p) => fxTitle(p, "ÍNDIA × FRANÇA", "LONDRES 1948"), tFranca, 540, 330, 0.84, { dur: 0.15 });
    popF(S, this, c, "chaoR", 1000, 320, (p) => fxRibbon(p, "PÉ NO CHÃO!", "#f4cf3a", "#1f6a3a"), tChao, 540, 1500, 0.7, { dur: 0.15 });
    S.cheer(t, 0.25);
  },
});
// ================================================================ 10. "...e perderam de 2 a 1." The board.
shot({
  name: "placar48", set: "estadio", light: "stadG", a: C(6, 3), b: C(7, 0), sun: { az: 200, el: 26 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 8.2, -22.0], look: [0, 10.6, -50], fov: 42 }, { t: 1.6, pos: [0.0, 8.5, -24.0], look: [0, 10.8, -50], fov: 40 }], u),
  act(S, c) {
    S.reset(); S.ball.visible = false;
    board(S, B48(1, c.t < t21 ? 1 : 2, { flash: flashFor(c.t, t21) * 0.7 }));
  },
});
// ================================================================ 11. "Só que tem um detalhe: a FIFA nem exigia chuteira." The rule book.
shot({
  name: "detalhe", set: "mesa", light: "room", a: C(7, 0), b: C(7, 2), sun: { az: 140, el: 60 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0.0, 1.5, 0.34], look: [0, 0, -0.02], fov: 45 }, { t: 3.2, pos: [0.0, 1.32, 0.3], look: [0, 0, -0.02], fov: 44 }], u); c.pos[1] += shake(u + this.a, tChut7, 0.02, 0.3); return c; },
  act(S, c) {
    const t = c.t, k = easeOut((t - (this.a + 0.05)) / 0.45);
    const kh = Math.round(clamp01((t - tExigia) / 0.6) * 10) / 10;
    flat(S, "regra" + kh, 720, 960, (p) => fxRegra(p, kh), 0.0, 0.012, -0.9 + 0.9 * k, 0.62, 0.827, 0.15 * (1 - k) - 0.03);
    ENV(S, "envB", -0.46, -0.6, -0.3);
    popF(S, this, c, "mitoStamp", 760, 380, (p) => fxBigStamp(p, "MITO!", "#d42a2a", "#fbf6ea"), tChut7, 540, 520, 0.8, { d: 0.7, slam: true, dur: 0.16, rot: -0.1 });
  },
});
// ================================================================ 12. "Essa regra só veio em 1953." Close on the line, the highlighter.
shot({
  name: "regra", set: "mesa", light: "room", a: C(7, 2), b: C(8, 0), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 1.14, 0.18], look: [0, 0, 0.02], fov: 44 }, { t: 2.8, pos: [0.0, 1.04, 0.17], look: [0, 0, 0.02], fov: 43 }], u),
  act(S, c) {
    flat(S, "regra1", 720, 960, (p) => fxRegra(p, 1), 0.0, 0.012, 0.0, 0.62, 0.827, -0.03);
    ENV(S, "envB", -0.46, -0.6, -0.3);
    popF(S, this, c, "y1953", 600, 300, (p) => fxYear(p, 1953), t1953, 540, 400, 0.6, { d: 0.6, dur: 0.15 });
  },
});
// ================================================================ 13. "Então por que eles não vieram?"
shot({
  name: "porque", set: "estadio", light: "stadG", a: C(8, 0), b: C(9, 0), sun: { az: 210, el: 30 },
  cam: (u) => keyCam([{ t: 0, pos: [19.9, 1.48, -2.75], look: [22.4, 1.3, -2.0], fov: 38 }, { t: 1.8, pos: [20.05, 1.48, -2.7], look: [22.4, 1.32, -2.0], fov: 37 }], u),
  act(S, c) {
    S.reset();
    person(S, c, CAST.in10, { x: PL[0], y: 0, z: PL[2], expr: "confused", arms: "shrug" });
    popF(S, this, c, "porqueQ", 220, 300, (p) => fxQ(p, "#f4cf3a"), tVieram, 800, 420, 0.26, { dur: 0.14 });
    S.cheer(c.t, 0.12);
  },
});
// ================================================================ 14. "Imagina você atravessando meio mundo de navio... com pouco dinheiro... e sem tempo pra treinar."
shot({
  name: "navio", set: "mesa", light: "room", a: C(9, 0), b: C(10, 0), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 1.32, 0.3], look: [0, 0, -0.02], fov: 45 }, { t: 5.6, pos: [0.0, 1.18, 0.28], look: [0, 0, -0.02], fov: 44 }], u),
  act(S, c) {
    const t = c.t, ks = Math.round(clamp01((t - (tImag + 0.3)) / (tDinheiro - tImag)) * 40) / 40;
    flat(S, "rota" + ks, 900, 600, (p) => fxRota(p, ks), 0.0, 0.012, -0.12, 0.62, 0.413, 0.0);
    ENV(S, "envA", 0.42, 0.52, 0.5);
    popF(S, this, c, "purse" + (Math.round(t * 10) % 20), 400, 400, (p) => fxPurse(p, (t - tDinheiro) % 1), tDinheiro, 320, 1020, 0.36, { d: 0.6, dur: 0.15 });
    popF(S, this, c, "clock" + (Math.round(t * 15) % 30), 400, 420, (p) => fxRelogio(p, t), tTempo, 760, 1020, 0.34, { d: 0.6, dur: 0.15 });
  },
});
// ================================================================ 15. "Os organizadores até ofereceram ajuda com a viagem." An envelope full of money lands on the federation's desk.
shot({
  name: "ajuda", set: "interior", light: "room", a: C(10, 0), b: C(10, 1), sun: { az: 150, el: 48 },
  cam: (u) => keyCam([{ t: 0, pos: [0.1, 1.42, 0.2], look: [0.0, 1.05, -3.35], fov: 42 }, { t: 2.8, pos: [0.08, 1.42, -0.1], look: [0.0, 1.06, -3.35], fov: 41 }], u),
  act(S, c) {
    const t = c.t;
    person(S, c, CAST.off(0), { x: 0, y: 0.6, z: -3.35, mode: "sit", expr: t < tAjuda ? "neutral" : "smile", arms: "cross", swaps: [tAjuda] });
    popF(S, this, c, "envAjuda", 600, 420, (p) => fxEnvelope(p, 1), tAjuda, 540, 1060, 0.5, { dur: 0.16 });
    popF(S, this, c, "ajudaT", 900, 300, (p) => fxTitle(p, "AJUDA COM", "A VIAGEM"), tOrg + 0.3, 540, 330, 0.8, { dur: 0.15 });
    S.cast.fx({ key: "inflagPole" + (Math.round(t * 8) % 40), cw: 450, ch: 320, draw: (p) => fxFlagIN(p, t * 2.5), x: FLAG.x, y: FLAG.y, z: FLAG.z, w: FLAG.w, h: FLAG.h, face: 0, kind: "lit" });
  },
});
// ================================================================ 16. "Mas a federação enrolou, enrolou... e desistiu." Three officials dither; the telegram.
shot({
  name: "enrolou", set: "interior", light: "room", a: C(10, 1), b: C(11, 0), sun: { az: 150, el: 48 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0.12, 1.45, 3.3], look: [0.0, 0.95, -3.4], fov: 44 }, { t: 3.3, pos: [0.1, 1.45, 2.7], look: [0.0, 0.97, -3.4], fov: 43 }], u); c.pos[1] += shake(u + this.a, tDesistiu10 + 0.2, 0.02, 0.3); return c; },
  act(S, c) {
    const t = c.t;
    [0, 1, 2].forEach((i) => person(S, c, CAST.off(i), { x: [-1.05, 0, 1.05][i], y: 0.6, z: -3.35, mode: "sit",
      expr: t < tDesistiu10 ? ["bored", "confused", "bored"][i] : ["shrug", "nervous", "sad"][i] === "shrug" ? "neutral" : ["neutral", "nervous", "sad"][i],
      arms: t < tDesistiu10 ? (i === 1 ? "shrug" : "cross") : "shrug", swaps: [tEnrolou, tEnrolou2, tDesistiu10] }));
    const kt = clamp01((t - (tDesistiu10 + 0.2)) / 0.35);
    popF(S, this, c, "telegrama" + Math.round(kt * 8), 720, 600, (p) => fxTelegrama(p, kt), tDesistiu10, 540, 330, 0.62, { dur: 0.16 });
    S.cast.fx({ key: "inflagPole" + (Math.round(t * 8) % 40), cw: 450, ch: 320, draw: (p) => fxFlagIN(p, t * 2.5), x: FLAG.x, y: FLAG.y, z: FLAG.z, w: FLAG.w, h: FLAG.h, face: 0, kind: "lit" });
  },
});
// ================================================================ 17. "E um dos craques do time contou depois: pra eles, a Olimpíada era TUDO." The locker room: the medal.
shot({
  name: "olimpiada", set: "interior", light: "room", a: C(11, 0), b: C(12, 0), sun: { az: 150, el: 48 },
  cam: (u) => keyCam([{ t: 0, pos: [-26.3, 1.44, 0.75], look: [-26.5, 1.28, -2.4], fov: 42 }, { t: 4.0, pos: [-26.32, 1.45, 0.45], look: [-26.5, 1.29, -2.4], fov: 41 }], u),
  act(S, c) {
    const t = c.t;
    person(S, c, CAST.in10, { x: -26.5, y: 0, z: -2.4, expr: t < tOlimp ? "smile" : "proud", arms: t < tTudo ? "hips" : "cheer", armK: t * 8, swaps: [tCraques, tOlimp, tTudo] });
    popF(S, this, c, "medal", 260, 340, (p) => fxMedal(p), tOlimp, 900, 760, 0.28, { dur: 0.16 });
    popF(S, this, c, "tudoT", 900, 300, (p) => fxTitle(p, "A OLIMPÍADA", "ERA TUDO"), tTudo, 540, 330, 0.8, { dur: 0.15 });
  },
});
// ================================================================ 18. "Resultado: a única Copa que a Índia conseguiu na história... ela mesma recusou."
shot({
  name: "recusou", set: "estadio", light: "stadG", a: C(12, 0), b: C(13, 0), sun: { az: 200, el: 18 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0.3, 1.45, 3.4], look: [0, 1.28, 0], fov: 42 }, { t: 5.0, pos: [0.26, 1.46, 2.9], look: [0, 1.3, 0], fov: 41 }], u); c.pos[1] += shake(u + this.a, tRecusou, 0.03, 0.3); return c; },
  act(S, c) {
    S.reset(); S.crowd("sparse"); S.ball.visible = false; S.scoreboard.visible = false;
    const t = c.t;
    person(S, c, CAST.in10, { x: 0, y: 0, z: 0, expr: t < tRecusou ? "sad" : "nervous", arms: "cross", swaps: [tUnica, tRecusou] });
    popF(S, this, c, "tacaR" + (Math.round(t * 8) % 16), 360, 560, (p) => fxRimet(p, 0.5 + 0.5 * Math.sin(t * 5)), tUnica, 790, 420, 0.26, { dur: 0.18 });
    popF(S, this, c, "recusouStamp", 760, 380, (p) => fxStamp2(p, "RECUSOU!", "", "#d42a2a", "#fbf6ea"), tRecusou, 540, 1180, 0.62, { slam: true, dur: 0.16, rot: -0.08 });
  },
});
// ================================================================ 19. "E você: acreditava na história da chuteira? Comenta aí." (back to the hook)
shot({
  name: "voce", set: "estadio", light: "stadG", a: C(13, 0), b: DURATION, sun: { az: 210, el: 30 },
  cam: (u) => keyCam([{ t: 0, pos: [20.0, 1.48, -1.45], look: [22.4, 1.3, -2.0], fov: 38 }, { t: 3.4, pos: [20.2, 1.48, -1.55], look: [22.4, 1.32, -2.0], fov: 37 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.in10, { x: PL[0], y: 0, z: PL[2], expr: t < tComenta ? "sly" : "wink", arms: t < tChut13 ? "pointL" : "hips", pointAng: -0.4, swaps: [tVoce, tChut13, tComenta] });
    popF(S, this, c, "bootV", 440, 300, (p) => fxBoot(p), tChut13, 800, 1000, 0.34, { dur: 0.16, rot: 0.1 });
    popF(S, this, c, "acreditava", 700, 320, (p) => fxComment(p, "ACREDITAVA?", "COMENTA AÍ"), tVoce + 0.1, 540, 330, 0.8, { dur: 0.16 });
    S.cheer(t, 0.15);
  },
});

// ---------------- sound cues ----------------
export const CUES = {
  psiu: 0.1, pais: tPais, desistiu0: tDesistiu0, chut0: tChut0, lenda: tLenda, verdade: tVerdade, esq: tEsq, y1950: t1950, brasil2: tBrasil2,
  india3: tIndia3, vaga: tVaga, desistiram: tDesistiram, india4: tIndia4, veio: tVeio, lenda5: tLenda5, proibiu: tProibiu, descalcos: tDescalcos,
  jogavam: tJogavam, kick: KICK, y48: t48, franca: tFranca, chao: tChao, perderam: tPerderam, e21: t21, detalhe: tDetalhe, exigia: tExigia, chut7: tChut7,
  regra: tRegra, y1953: t1953, vieram: tVieram, imag: tImag, navio: tNavio, dinheiro: tDinheiro, tempo: tTempo, org: tOrg, ajuda: tAjuda, fed: tFed,
  enrolou: tEnrolou, enrolou2: tEnrolou2, desistiu10: tDesistiu10, craques: tCraques, olimp: tOlimp, tudo: tTudo, resultado: tResultado, unica: tUnica,
  recusou: tRecusou, voce: tVoce, chut13: tChut13, comenta: tComenta,
  cuts: SHOTS.map((s) => s.a), sets: SHOTS.map((s) => s.set), names: SHOTS.map((s) => s.name),
  starts: Object.fromEntries(SHOTS.map((s) => [s.name, s.a])),
};

// ---------------- timeline helpers ----------------
for (const s of SHOTS) { s.fa = Math.round(s.a * FPS); s.fb = Math.min(TOTAL, Math.round(s.b * FPS)); s.dur = s.b - s.a; }
SHOTS[SHOTS.length - 1].fb = TOTAL;
SHOTS.forEach((s, i) => { if (i > 0 && s.xf === undefined && SHOTS[i - 1].set !== s.set) s.xf = 3; });
export const FLASH_AT = tDescalcos;
export const shotAt = (f) => SHOTS.find((s) => f >= s.fa && f < s.fb) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f) => {
  const s = shotAt(f), i = SHOTS.indexOf(s);
  if (s.xf && i > 0 && f < s.fa + s.xf) return [{ shot: SHOTS[i - 1], alpha: 1 }, { shot: s, alpha: (f - s.fa + 1) / (s.xf + 1) }];
  return [{ shot: s, alpha: 1 }];
};
/** short white flashes: the boot slam, the PROIBIDO stamp, the MITO stamp */
const FLASHES = [[tChut0 + 0.02, 0.35], [tDescalcos + 0.02, 0.35], [tChut7 + 0.02, 0.35]];
export const flashAt = (f) => { let v = 0; for (const [t0, a] of FLASHES) { const d = f - Math.round(t0 * FPS); if (d >= 0 && d < 4) v = Math.max(v, a * [1, 0.58, 0.29, 0.11][d]); } return v; };
export { V, LINES, W, keyCam, inFront };
