// Shot plan for "O polvo Paul" (Copa de 2010), timed to timing.js (narration 63.5 s, 16 lines). Lines:
// 0 hook (an OCTOPUS called EIGHT World Cup games), 1 and for that they wanted to EAT him, 2 2010: Paul lived in an aquarium in
// Germany, 3 the test: two boxes, a mussel in each, each team's flag, 4 the box he opened first was the winner, 5 imagine betting
// your pool on an octopus, 6 he even called Germany's DEFEAT to Serbia, 7 the semi-final: Germany v Spain... he picked SPAIN,
// 8 Spain won, 9 German fans FURIOUS: fry him, sushi..., 10 Spain's government offered him PROTECTION, 11 the final: Spain, EIGHT
// out of eight, 12 the catch: heads or tails, eight in a row is 1 in 256, 13 if 256 animals tried, one would get all of it right...
// and only that one would be famous, 14 psychic? No. Lucky? VERY, 15 would you bet your pool on an octopus? comment.
// Places: fundo (the tank: Paul, the clear boxes), estadio (the stands: YOU, the German fans; the final), mesa (the coin, the grid).
import * as THREE from "three";
import { DURATION, PHRASES } from "./timing.js";
import { fxBigStamp, fxStamp2, fxRibbon, fxQ, fxSpark, fxShh, fxTitle, fxComment, fxSweat, fxMagnifier, fxName, fxYear, fxScore, fxTrophy,
  fxConfetti, fxBolha, fxPolvo, fxCaixa, fxBandeira, fxFrigideira, fxSushi, fxMoeda, fxGrade256, fxBolao } from "./src/toonx.js";
import { lidAt } from "./cast.js";
import { BALL_R } from "./world.js";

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
/** a card anchored in the world (centre P), popping in at t0 */
const popAt = (S, c, key, cw, ch, draw, t0, P, w, h, o = {}) => {
  const k = (c.t - t0) / (o.dur ?? 0.16);
  if (k < 0 || (o.until !== undefined && c.t > o.until)) return;
  const sc = o.slam ? 1 + 0.9 * (1 - easeOut(k)) : 0.4 + 0.6 * easeOut(k) + 0.12 * Math.sin(clamp01(k) * Math.PI);
  S.cast.fx({ key, cw, ch, draw, x: P[0], y: P[1], z: P[2], w: w * sc, h: h * sc, rot: o.rot ?? 0, kind: o.kind, face: o.face });
};
const flat = (S, key, cw, ch, draw, x, y, z, w, h, rot = 0) => S.cast.fx({ key, cw, ch, draw, x, y, z, w, h, flat: true, rot, kind: "lit" });
const spark = (S, c, t0, P, size = 0.3) => { const k = (c.t - t0) / 0.55; if (k > 0 && k < 1) S.cast.fx({ key: "spark" + Math.round(k * 14), cw: 200, ch: 200, draw: (p) => fxSpark(p, Math.sin(k * Math.PI)), x: P[0], y: P[1], z: P[2], w: size, h: size }); };
/** sweat drops sliding off a face at (x, y, z) */
const sweat = (S, c, key, x, y, z, sz = 0.05) => {
  for (const [i, s] of [[0, -1], [1, 1]]) { const k = (c.t * 1.4 + i * 0.5) % 1;
    S.cast.fx({ key: key + i, cw: 120, ch: 180, draw: (p) => fxSweat(p), x: x + s * 0.17, y: y + 0.08 - 0.2 * k, z: z + 0.15, w: sz, h: sz * 1.5 }); }
};
const _v = new THREE.Vector3();
/** world point of a local point on a boat (after S.pose) */
const on = (o, local) => { o.updateMatrixWorld(true); _v.set(...local).applyMatrix4(o.matrixWorld); return [_v.x, _v.y, _v.z]; };

// ---------------- Paul, the boxes ----------------
const q = (x, n) => Math.round((x ?? 0) * n) / n;
/** the octopus card sitting at P (ground point), width w; o = fxPolvo options (t animates the arms) */
const polvo = (S, c, P, w, o = {}) => {
  const oo = { mood: o.mood ?? "happy", t: q(o.t ?? c.t, 8), raise: q(o.raise, 8), look: q(o.look, 2), blush: !!o.blush, crown: !!o.crown, flip: !!o.flip };
  const key = `pol_${oo.mood}_${oo.t}_${oo.raise}_${oo.look}_${oo.blush ? 1 : 0}_${oo.crown ? 1 : 0}_${oo.flip ? 1 : 0}`, h = w;
  S.cast.fx({ key, cw: 640, ch: 640, draw: (p) => fxPolvo(p, oo), x: P[0], y: P[1] + h * 0.44 + (o.dy ?? 0), z: P[2], w, h, face: "yaw" });
};
/** a clear box at P (ground point), width w; drop (0..1) lowers it from above */
const caixa = (S, c, P, w, code, open = 0, drop = 1) => {
  const h = (w * 440) / 480, k = clamp01(drop), dy = (1 - easeOut(k)) * 1.6;
  if (k <= 0) return;
  S.cast.fx({ key: `cx_${code}_${open > 0.5 ? 1 : 0}`, cw: 480, ch: 440, draw: (p) => fxCaixa(p, code, open), x: P[0], y: P[1] + h * 0.41 + dy, z: P[2], w, h, face: "yaw" });
};
const bubbles = (S, c, P, n = 5, spread = 0.6) => {
  for (let i = 0; i < n; i++) { const k = (c.t * 0.45 + i / n) % 1, s = 0.04 + 0.03 * (i % 3);
    S.cast.fx({ key: "bolha", cw: 120, ch: 120, draw: (p) => fxBolha(p), x: P[0] + spread * Math.sin(i * 2.3 + c.t * 0.8) * 0.5, y: P[1] + 0.2 + k * 2.2, z: P[2] + 0.2 * Math.cos(i * 1.7), w: s, h: s }); }
};
const flagPop = (S, s, c, key, code, t0, xPx, yPx, wFrac, o = {}) => popF(S, s, c, key + (Math.round(c.t * 8) % 40), 450, 320, (p) => fxBandeira(p, code, c.t * 3), t0, xPx, yPx, wFrac, o);
const PAUL = [0, 0, -0.1];
const BOXL = [-0.3, 0, 0.62], BOXR = [0.3, 0, 0.62], BW = 0.38;
const tankCam = (k = 0) => (u) => keyCam([{ t: 0, pos: [0.02, 0.95, 2.6 - 0.1 * k], look: [0, 0.42, 0], fov: 50 }, { t: 3.0, pos: [0.02, 0.93, 2.4 - 0.1 * k], look: [0, 0.43, 0], fov: 49 }], u);
const closeCam = (u) => keyCam([{ t: 0, pos: [0.04, 0.66, 1.5], look: [0, 0.5, -0.1], fov: 40 }, { t: 2.0, pos: [0.04, 0.66, 1.36], look: [0, 0.51, -0.1], fov: 39 }], u);

// ---------------- cast (nobody real) ----------------
const CAST = {
  // "você": the viewer, a fan in an orange T-shirt and a green cap
  voce: { o: { jacket: "#f08a3c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#2fa35a", hair: "#2b1d16", skin: "#d9a07c" }, seed: 241 },
  // German fans: black-red-gold
  alem1: { o: { jacket: "#1e1e22", pants: "#3a3a44", boots: "#1e1e22", hat: "cap", cap: "#f4c430", hair: "#c8a060", skin: "#f0c8a8" }, seed: 611 },
  alem2: { o: { jacket: "#d42a2a", pants: "#1e1e22", boots: "#1e1e22", hat: "cap", cap: "#1e1e22", hair: "#8a6a3a", skin: "#f2c9a8", moustache: "#8a6a3a" }, seed: 617 },
};
export { CAST, person };
const FAN = [[CAST.alem1, 22.35, -0.25], [CAST.alem2, 23.05, 0.45]];
const standCam = (u) => keyCam([{ t: 0, pos: [18.4, 1.6, 2.3], look: [22.8, 1.62, 0.1], fov: 46 }, { t: 2.4, pos: [18.7, 1.6, 2.0], look: [22.8, 1.64, 0.1], fov: 45 }], u);
const wideCam = (k = 0) => (u) => keyCam([{ t: 0, pos: [9 + k, 7.5, 34], look: [0, 3.5, -12], fov: 50 }, { t: 2.5, pos: [8 + k, 7.0, 30], look: [0, 3.5, -12], fov: 49 }], u);
const stadium = (S, c) => { S.reset(); S.ball.visible = false; S.cheer(c.t, 1); };

// ---------------- word times ----------------
const tPolvo0 = R(0, "polvo"), tOito0 = R(0, "oito"), tCopa0 = R(0, "copa");
const tCausa = R(1, "causa"), tComer = R(1, "comer");
const t2010 = R(2, "2010"), tPaul = R(2, "paul"), tAquario = R(2, "aquário"), tAlemanha2 = R(2, "alemanha");
const tTeste = R(3, "teste"), tCaixas = R(3, "caixas"), tMexilhao = R(3, "mexilhão"), tBandeira = R(3, "bandeira");
const tAbrisse = R(4, "abrisse"), tPrimeiro = R(4, "primeiro"), tVencedor = R(4, "vencedor");
const tImagina = R(5, "imagina"), tBolao5 = R(5, "bolão"), tPolvo5 = R(5, "polvo");
const tDerrota = R(6, "derrota"), tServia = R(6, "sérvia");
const tSemi = R(7, "semifinal"), tContra = R(7, "contra"), tEscolheu = R(7, "escolheu"), tEspanha7 = R(7, "espanha", 1);
const tDeu = R(8, "deu");
const tFuriosos = R(9, "furiosos"), tFritar = R(9, "fritar"), tSushi = R(9, "sushi");
const tGoverno = R(10, "governo"), tProtecao = R(10, "proteção");
const tFinal = R(11, "final"), tCravou = R(11, "cravou"), tCampea = R(11, "campeã"), tOito11 = R(11, "oito");
const tDetalhe = R(12, "detalhe"), tCoroa = R(12, "coroa"), tSeguidas = R(12, "seguidas"), t256 = R(12, "256");
const tPensa = R(13, "pensa"), tBichos = R(13, "bichos"), tTudo = R(13, "tudo"), tFamoso = R(13, "famoso");
const tSeja = R(14, "seja"), tVidente = R(14, "vidente"), tNao = R(14, "não"), tSortudo = R(14, "sortudo"), tMuito = R(14, "muito");
const tVoce15 = R(15, "você"), tApostaria = R(15, "apostaria"), tComenta = R(15, "comenta");

export const SHOTS = [];
const shot = (o) => { o.id = SHOTS.length + 1; o.dof ??= () => ({ cInf: 3 }); SHOTS.push(o); return o; };
const deskCam = (k = 0) => (u) => keyCam([{ t: 0, pos: [0.0, 1.78, 0.56], look: [0, 0, 0.2], fov: 45 }, { t: 3.0, pos: [0.0, 1.66 - 0.04 * k, 0.54], look: [0, 0, 0.2], fov: 44 }], u);

// ================================================================ 1. HOOK A: "Espera." Paul whispers (close, in the tank).
shot({
  name: "hookA", set: "fundo", light: "deep", a: 0, b: C(0, 1), sun: { az: 150, el: 70 },
  cam: (u) => keyCam([{ t: 0, pos: [0.06, 0.66, 1.05], look: [0, 0.6, -0.1], fov: 38, roll: 0.03 }, { t: 1.1, pos: [0.05, 0.66, 0.95], look: [0, 0.61, -0.1], fov: 37 }], u),
  act(S, c) {
    polvo(S, c, PAUL, 0.95, { mood: "sly" });
    bubbles(S, c, [0.4, 0, -0.5], 4, 0.8);
    popF(S, this, c, "psiu", 500, 300, (p) => fxShh(p), 0.1, 800, 520, 0.4, { d: 0.5, dur: 0.14 });
  },
});
// ================================================================ 2. HOOK B: "Um POLVO acertou OITO jogos da Copa." Paul and the boxes; the stamp.
shot({
  name: "hookB", set: "fundo", light: "deep", a: C(0, 1), b: C(1, 0), sun: { az: 150, el: 70 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0.04, 0.74, 1.3], look: [0, 0.62, -0.1], fov: 40, roll: -0.08 }, { t: 0.3, pos: [0.02, 0.92, 2.45], look: [0, 0.5, 0], fov: 44 }, { t: 2.9, pos: [0.02, 0.9, 2.25], look: [0, 0.51, 0], fov: 43 }], u);
    c.pos[1] += shake(u + this.a, tOito0, 0.03, 0.3); return c; },
  act(S, c) {
    const t = c.t;
    polvo(S, c, PAUL, 0.95, { mood: t < tOito0 ? "happy" : "laugh", raise: t > tOito0 ? 1 : 0, blush: t > tOito0 });
    caixa(S, c, BOXL, BW, "DE"); caixa(S, c, BOXR, BW, "ES");
    bubbles(S, c, [0.5, 0, -0.6], 4, 0.8);
    popF(S, this, c, "oitoStamp", 760, 380, (p) => fxStamp2(p, "ACERTOU", "8 JOGOS!", "#1f8f3a", "#fbf6ea"), tOito0, 540, 360, 0.8, { d: 1.0, slam: true, dur: 0.16, rot: -0.06 });
  },
});
// ================================================================ 3. "E por causa disso... quiseram COMER ele." Paul, scared; the pan and the sushi.
shot({
  name: "comer", set: "fundo", light: "deep", a: C(1, 0), b: C(2, 0), sun: { az: 150, el: 70 },
  cam: closeCam,
  act(S, c) {
    const t = c.t;
    polvo(S, c, PAUL, 0.95, { mood: t < tCausa ? "happy" : t < tComer ? "sly" : "scared" });
    bubbles(S, c, [-0.4, 0, -0.5], 4, 0.8);
    popF(S, this, c, "frigideira", 560, 420, (p) => fxFrigideira(p), tComer, 290, 330, 0.42, { d: 0.7, dur: 0.15, rot: -0.1 });
    popF(S, this, c, "sushi", 420, 320, (p) => fxSushi(p), tComer + 0.3, 800, 360, 0.36, { d: 0.7, dur: 0.15, rot: 0.1 });
    if (t > tComer) for (let i = 0; i < 2; i++) { const k = (t * 1.4 + i * 0.5) % 1;
      S.cast.fx({ key: "psw" + i, cw: 120, ch: 180, draw: (p) => fxSweat(p), x: (i ? 0.22 : -0.22), y: 0.95 - 0.2 * k, z: 0.05, w: 0.06, h: 0.09 }); }
  },
});
// ================================================================ 4. "Copa de 2010." The stadium, wide.
shot({
  name: "y2010", set: "estadio", light: "stad", a: C(2, 0), b: C(2, 1), sun: { az: 160, el: 40 },
  cam: wideCam(),
  act(S, c) {
    stadium(S, c);
    popF(S, this, c, "y2010", 600, 300, (p) => fxYear(p, 2010), t2010, 540, 420, 0.62, { dur: 0.15 });
  },
});
// ================================================================ 5. "O polvo Paul morava num aquário na Alemanha." Paul waves; his tag; the flag.
shot({
  name: "aquario", set: "fundo", light: "deep", a: C(2, 1), b: C(3, 0), sun: { az: 150, el: 70 },
  cam: (u) => keyCam([{ t: 0, pos: [0.05, 0.72, 1.85], look: [0, 0.46, -0.1], fov: 42 }, { t: 2.7, pos: [0.04, 0.71, 1.65], look: [0, 0.47, -0.1], fov: 41 }], u),
  act(S, c) {
    const t = c.t;
    polvo(S, c, PAUL, 0.95, { mood: "happy", raise: 0.6 + 0.4 * Math.sin(t * 6) });
    bubbles(S, c, [0.5, 0, -0.6], 5, 0.9);
    popF(S, this, c, "paulTag", 900, 240, (p) => fxName(p, "PAUL", "o polvo"), tPaul, 540, 1450, 0.8, { d: 0.9, dur: 0.15 });
    flagPop(S, this, c, "deFlag", "DE", tAlemanha2, 760, 430, 0.38, { d: 0.9, dur: 0.15 });
  },
});
// ================================================================ 6. "O teste: duas caixas," The boxes sink into the tank.
shot({
  name: "teste", set: "fundo", light: "deep", a: C(3, 0), b: C(3, 2), sun: { az: 150, el: 70 },
  cam: tankCam(),
  act(S, c) {
    const t = c.t;
    polvo(S, c, PAUL, 0.95, { mood: t < tCaixas ? "neutral" : "happy", look: Math.sin(t * 3) * 0.8 });
    caixa(S, c, BOXL, BW, "none", 0, (t - tCaixas + 0.2) / 0.5); caixa(S, c, BOXR, BW, "none", 0, (t - tCaixas - 0.05) / 0.5);
    bubbles(S, c, [0, 0, -0.6], 5, 1.2);
  },
});
// ================================================================ 7. "um mexilhão em cada," Close on a box: the mussel.
shot({
  name: "mexilhao", set: "fundo", light: "deep", a: C(3, 2), b: C(3, 3), sun: { az: 150, el: 70 },
  cam: (u) => keyCam([{ t: 0, pos: [-0.27, 0.52, 1.75], look: [-0.3, 0.24, 0.62], fov: 42 }, { t: 1.1, pos: [-0.27, 0.51, 1.66], look: [-0.3, 0.24, 0.62], fov: 41 }], u),
  act(S, c) {
    caixa(S, c, BOXL, BW, "none"); caixa(S, c, BOXR, BW, "none");
    polvo(S, c, PAUL, 0.95, { mood: "happy", look: -0.6 });
    popF(S, this, c, "mexQ", 220, 300, (p) => fxQ(p, "#f4cf3a"), tMexilhao, 800, 520, 0.18, { d: 0.5, dur: 0.14 });
  },
});
// ================================================================ 8. "e a bandeira de cada time." The flags: Germany, Australia.
shot({
  name: "bandeira", set: "fundo", light: "deep", a: C(3, 3), b: C(4, 0), sun: { az: 150, el: 70 },
  cam: tankCam(1),
  act(S, c) {
    const t = c.t;
    polvo(S, c, PAUL, 0.95, { mood: "happy", look: t < tBandeira + 0.5 ? -0.7 : 0.7 });
    caixa(S, c, BOXL, BW, t < tBandeira ? "none" : "DE"); caixa(S, c, BOXR, BW, t < tBandeira + 0.25 ? "none" : "AU");
    flagPop(S, this, c, "flagL", "DE", tBandeira, 280, 1130, 0.34, { d: 1.0, dur: 0.15 });
    flagPop(S, this, c, "flagR", "AU", tBandeira + 0.25, 800, 1130, 0.34, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 9. "A caixa que ele abrisse primeiro..." Paul reaches for the German box.
shot({
  name: "abrisse", set: "fundo", light: "deep", a: C(4, 0), b: C(4, 1), sun: { az: 150, el: 70 },
  cam: tankCam(2),
  act(S, c) {
    const t = c.t, k = clamp01((t - tAbrisse) / 0.8);
    polvo(S, c, [PAUL[0] - 0.12 * k, 0, PAUL[2]], 0.95, { mood: "sly", raise: k, look: 0.7, flip: true });
    caixa(S, c, BOXL, BW, "DE", t > tPrimeiro ? 1 : 0); caixa(S, c, BOXR, BW, "AU");
  },
});
// ================================================================ 10. "era o vencedor." VENCEDOR.
shot({
  name: "vencedor", set: "fundo", light: "deep", a: C(4, 1), b: C(5, 0), sun: { az: 150, el: 70 },
  cam: tankCam(2),
  act(S, c) {
    polvo(S, c, [PAUL[0] - 0.12, 0, PAUL[2]], 0.95, { mood: "smug", raise: 1, look: 0.7, flip: true });
    caixa(S, c, BOXL, BW, "DE", 1); caixa(S, c, BOXR, BW, "AU");
    popF(S, this, c, "vencStamp", 760, 380, (p) => fxStamp2(p, "VENCEDOR!", "", "#1f8f3a", "#fbf6ea"), tVencedor, 540, 380, 0.8, { d: 1.0, slam: true, dur: 0.16, rot: -0.06 });
  },
});
// ================================================================ 11. "Imagina você apostando o bolão num polvo." YOU in the stands with the slip.
shot({
  name: "bolao", set: "estadio", light: "stad", a: C(5, 0), b: C(6, 0), sun: { az: 150, el: 40 },
  cam: standCam,
  act(S, c) {
    stadium(S, c);
    const t = c.t;
    person(S, c, CAST.voce, { x: 22.7, y: 0, z: 0.2, expr: t < tBolao5 ? "smile" : "grin", arms: t < tBolao5 ? "hips" : "cheer", armK: t * 6, swaps: [tBolao5] });
    popF(S, this, c, "bolaoSlip" + Math.round(clamp01((t - tBolao5) / 1.2) * 5), 600, 780, (p) => fxBolao(p, clamp01((t - tBolao5) / 1.2)), tBolao5, 820, 1150, 0.34, { d: 1.2, dur: 0.15, rot: 0.06 });
  },
});
// ================================================================ 12. "Ele previu até a DERROTA da Alemanha pra Sérvia." Paul picks Serbia; the score.
shot({
  name: "servia", set: "fundo", light: "deep", a: C(6, 0), b: C(7, 0), sun: { az: 150, el: 70 },
  cam: tankCam(1),
  act(S, c) {
    const t = c.t, k = clamp01((t - tDerrota + 0.3) / 0.7);
    polvo(S, c, [PAUL[0] + 0.12 * k, 0, PAUL[2]], 0.95, { mood: t < tDerrota ? "neutral" : "sly", raise: k, look: 0.7 });
    caixa(S, c, BOXL, BW, "DE"); caixa(S, c, BOXR, BW, "RS", t > tDerrota + 0.2 ? 1 : 0);
    popF(S, this, c, "placarRS", 1000, 640, (p) => fxScore(p, { head: "COPA 2010", l: 0, r: 1, cl: "#ffffff", nl: "ALE", cr: "#c8202a", nr: "SÉR" }), tServia, 540, 380, 0.82, { d: 1.0, dur: 0.16 });
  },
});
// ================================================================ 13. "Aí veio a semifinal:" The stadium at dusk; SEMIFINAL.
shot({
  name: "semifinal", set: "estadio", light: "stadG", a: C(7, 0), b: C(7, 1), sun: { az: 200, el: 14 },
  cam: wideCam(3),
  act(S, c) {
    stadium(S, c);
    popF(S, this, c, "semiT", 900, 300, (p) => fxTitle(p, "SEMIFINAL", "COPA DE 2010"), tSemi, 540, 400, 0.84, { dur: 0.15 });
  },
});
// ================================================================ 14. "Alemanha contra Espanha..." Paul hesitates between the boxes.
shot({
  name: "contra", set: "fundo", light: "deep", a: C(7, 1), b: C(7, 2), sun: { az: 150, el: 70 },
  cam: tankCam(),
  act(S, c) {
    const t = c.t;
    polvo(S, c, PAUL, 0.95, { mood: "neutral", look: Math.sin(t * 4) > 0 ? 0.8 : -0.8 });
    caixa(S, c, BOXL, BW, "DE"); caixa(S, c, BOXR, BW, "ES");
    flagPop(S, this, c, "cDE", "DE", this.a + 0.1, 280, 420, 0.32, { d: 1.0, dur: 0.15 });
    flagPop(S, this, c, "cES", "ES", tContra + 0.2, 800, 420, 0.32, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 15. "e ele escolheu a ESPANHA." The Spanish box; ESPANHA!
shot({
  name: "escolheu", set: "fundo", light: "deep", a: C(7, 2), b: C(8, 0), sun: { az: 150, el: 70 },
  cam(u) { const c = tankCam(2)(u); c.pos[1] += shake(u + this.a, tEspanha7, 0.03, 0.3); return c; },
  act(S, c) {
    const t = c.t, k = clamp01((t - tEscolheu) / 0.6);
    polvo(S, c, [PAUL[0] + 0.12 * k, 0, PAUL[2]], 0.95, { mood: t < tEspanha7 ? "sly" : "laugh", raise: k, look: 0.7 });
    caixa(S, c, BOXL, BW, "DE"); caixa(S, c, BOXR, BW, "ES", t > tEspanha7 - 0.1 ? 1 : 0);
    popF(S, this, c, "espStamp", 760, 380, (p) => fxBigStamp(p, "ESPANHA!", "#c8202a", "#fbf6ea"), tEspanha7, 540, 380, 0.8, { d: 1.0, slam: true, dur: 0.16, rot: -0.07 });
  },
});
// ================================================================ 16. "Deu Espanha." The score.
shot({
  name: "deu", set: "estadio", light: "stadG", a: C(8, 0), b: C(9, 0), sun: { az: 200, el: 14 },
  cam: wideCam(2),
  act(S, c) {
    stadium(S, c);
    popF(S, this, c, "placarES", 1000, 640, (p) => fxScore(p, { head: "SEMIFINAL", l: 0, r: 1, cl: "#ffffff", nl: "ALE", cr: "#c8202a", nr: "ESP" }), tDeu, 540, 900, 0.86, { dur: 0.16 });
  },
});
// ================================================================ 17. "Os torcedores alemães ficaram FURIOSOS:" The German fans in the stands.
shot({
  name: "furiosos", set: "estadio", light: "stad", a: C(9, 0), b: C(9, 1), sun: { az: 150, el: 40 },
  cam(u) { const c = standCam(u); c.pos[1] += shake(u + this.a, tFuriosos, 0.04, 0.3); return c; },
  act(S, c) {
    stadium(S, c);
    const t = c.t;
    FAN.forEach(([P, x, z], i) => person(S, c, P, { x, y: 0, z, expr: t < tFuriosos ? "stern" : i ? "shout" : "angry", arms: t < tFuriosos ? "cross" : i ? "raiseL" : "pointL", pointAng: 0.3, swaps: [tFuriosos + 0.05 * i] }));
  },
});
// ================================================================ 18. "falaram em fritar o polvo, em virar sushi..." The pan; the sushi.
shot({
  name: "fritar", set: "estadio", light: "stad", a: C(9, 1), b: C(10, 0), sun: { az: 150, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [19.0, 1.55, 1.2], look: [22.7, 1.6, 0.15], fov: 44 }, { t: 2.6, pos: [19.3, 1.55, 1.0], look: [22.7, 1.62, 0.15], fov: 43 }], u),
  act(S, c) {
    stadium(S, c);
    const t = c.t;
    FAN.forEach(([P, x, z], i) => person(S, c, P, { x, y: 0, z, expr: i ? "shout" : "angry", arms: i ? "raiseL" : "pointL", pointAng: 0.3, swaps: [] }));
    popF(S, this, c, "frig2", 560, 420, (p) => fxFrigideira(p), tFritar, 300, 470, 0.44, { d: 1.2, dur: 0.15, rot: -0.1 });
    popF(S, this, c, "sushi2", 420, 320, (p) => fxSushi(p), tSushi, 790, 470, 0.38, { d: 1.2, dur: 0.15, rot: 0.1 });
  },
});
// ================================================================ 19. "E o governo da Espanha ofereceu PROTEÇÃO pra ele." Paul, protected.
shot({
  name: "protecao", set: "fundo", light: "deep", a: C(10, 0), b: C(11, 0), sun: { az: 150, el: 70 },
  cam: (u) => keyCam([{ t: 0, pos: [0.05, 0.72, 1.85], look: [0, 0.46, -0.1], fov: 42 }, { t: 3.0, pos: [0.04, 0.71, 1.65], look: [0, 0.47, -0.1], fov: 41 }], u),
  act(S, c) {
    const t = c.t;
    polvo(S, c, PAUL, 0.95, { mood: t < tProtecao ? "happy" : "smug", blush: t > tProtecao });
    bubbles(S, c, [0.5, 0, -0.6], 4, 0.8);
    flagPop(S, this, c, "esFlag", "ES", tGoverno, 770, 430, 0.38, { d: 0.9, dur: 0.15 });
    popF(S, this, c, "protStamp", 760, 380, (p) => fxStamp2(p, "PROTEÇÃO", "OFICIAL!", "#1f8f3a", "#fbf6ea"), tProtecao, 540, 1460, 0.78, { d: 0.9, slam: true, dur: 0.16, rot: -0.06 });
  },
});
// ================================================================ 20. "Na final, ele cravou:" Netherlands or Spain; Paul goes for Spain.
shot({
  name: "final", set: "fundo", light: "deep", a: C(11, 0), b: C(11, 2), sun: { az: 150, el: 70 },
  cam: tankCam(1),
  act(S, c) {
    const t = c.t, k = clamp01((t - tCravou + 0.3) / 0.6);
    polvo(S, c, [PAUL[0] + 0.12 * k, 0, PAUL[2]], 0.95, { mood: t < tCravou ? "neutral" : "smug", raise: k, look: 0.7 });
    caixa(S, c, BOXL, BW, "NL"); caixa(S, c, BOXR, BW, "ES", t > tCravou ? 1 : 0);
    popF(S, this, c, "finalT", 900, 300, (p) => fxTitle(p, "A FINAL", "HOLANDA × ESPANHA"), this.a + 0.1, 540, 380, 0.84, { dur: 0.15 });
  },
});
// ================================================================ 21. "Espanha campeã." The final: confetti, the trophy.
shot({
  name: "campea", set: "estadio", light: "stadG", a: C(11, 2), b: C(11, 3), sun: { az: 200, el: 14 },
  cam: wideCam(1),
  act(S, c) {
    stadium(S, c);
    const t = c.t;
    for (const [i, x] of [[0, 160], [1, 920]]) popF(S, this, c, "confetti" + i + (Math.round(t * 10) % 30), 600, 600, (p) => fxConfetti(p, t * 0.6 + i, 3 + i), this.a, x, 820, 0.26, { d: 1.0, dur: 0.12 });
    popF(S, this, c, "trofeu", 300, 420, (p) => fxTrophy(p), tCampea - 0.2, 540, 900, 0.36, { dur: 0.16 });
    flagPop(S, this, c, "esFlag2", "ES", this.a + 0.05, 540, 420, 0.5, { dur: 0.15 });
  },
});
// ================================================================ 22. "OITO em oito." 8 EM 8.
shot({
  name: "oito", set: "fundo", light: "deep", a: C(11, 3), b: C(12, 0), sun: { az: 150, el: 70 },
  cam(u) { const c = closeCam(u); c.pos[1] += shake(u + this.a, tOito11, 0.02, 0.3); return c; },
  act(S, c) {
    polvo(S, c, PAUL, 0.95, { mood: "laugh", blush: true, raise: 1 });
    bubbles(S, c, [0.4, 0, -0.5], 5, 0.9);
    popF(S, this, c, "oitoEm8", 760, 380, (p) => fxStamp2(p, "8 EM 8!", "", "#1f8f3a", "#fbf6ea"), tOito11, 540, 300, 0.74, { d: 0.7, slam: true, dur: 0.16, rot: -0.06 });
  },
});
// ================================================================ 23. "Só que tem um detalhe:" YOU in the stands, whispering.
shot({
  name: "detalhe", set: "estadio", light: "stad", a: C(12, 0), b: C(12, 1), sun: { az: 150, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [20.6, 1.6, 1.3], look: [22.7, 1.55, 0.2], fov: 40 }, { t: 1.3, pos: [20.75, 1.6, 1.2], look: [22.7, 1.56, 0.2], fov: 39 }], u),
  act(S, c) {
    stadium(S, c);
    const t = c.t;
    person(S, c, CAST.voce, { x: 22.7, y: 0, z: 0.2, expr: t < tDetalhe ? "neutral" : "sly", arms: t < tDetalhe ? "hips" : "whisperL", swaps: [tDetalhe] });
    popF(S, this, c, "lupa", 400, 400, (p) => fxMagnifier(p), tDetalhe, 800, 640, 0.3, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 24. "no cara ou coroa, acertar oito seguidas é uma chance em 256." The coin; eight heads; 1 EM 256.
shot({
  name: "moeda", set: "mesa", light: "room", a: C(12, 1), b: C(13, 0), sun: { az: 140, el: 60 },
  cam: deskCam(1),
  act(S, c) {
    const t = c.t, a = this.a;
    // the big coin flipping until "seguidas"
    if (t < tSeguidas) { const ph = (t - a) * 5, s = Math.abs(Math.cos(ph * Math.PI)), side = Math.floor(ph + 0.5) % 2;
      popF(S, this, c, "moeda" + side + Math.round(s * 6), 400, 400, (p) => fxMoeda(p, side, Math.round(s * 6) / 6), a + 0.05, 540, 760, 0.5, { d: 1.0, dur: 0.12 }); }
    // eight small coins, all CARA, one per beat, on the desk
    for (let i = 0; i < 8; i++) { const ti = tSeguidas - 0.1 + i * 0.16; if (t > ti) flat(S, "moedaF", 400, 400, (p) => fxMoeda(p, 0, 1), -0.285 + (i % 4) * 0.19, 0.012, 0.0 + Math.floor(i / 4) * 0.21, 0.17, 0.17, 0.1 * (i % 3 - 1)); }
    popF(S, this, c, "chance", 900, 300, (p) => fxTitle(p, "1 CHANCE", "EM 256"), t256, 540, 1290, 0.84, { d: 1.0, slam: true, dur: 0.16, rot: -0.04 });
  },
});
// ================================================================ 25. "Pensa: se 256 bichos tentassem," The grid of 256.
shot({
  name: "grade", set: "mesa", light: "room", a: C(13, 0), b: C(13, 2), sun: { az: 140, el: 60 },
  cam: deskCam(),
  act(S, c) {
    const t = c.t, k = easeOut((t - (this.a + 0.04)) / 0.4);
    flat(S, "grade0", 800, 800, (p) => fxGrade256(p, 0), 0.0, 0.012, -0.8 + 0.8 * k, 0.62, 0.62, 0.08 * (1 - k));
  },
});
// ================================================================ 26. "um ia acertar tudo..." One golden winner.
shot({
  name: "tudo", set: "mesa", light: "room", a: C(13, 2), b: C(13, 3), sun: { az: 140, el: 60 },
  cam: deskCam(1),
  act(S, c) {
    const t = c.t;
    flat(S, t < tTudo ? "grade0" : "grade1", 800, 800, (p) => fxGrade256(p, t < tTudo ? 0 : 1), 0.0, 0.012, 0.0, 0.62, 0.62, 0);
  },
});
// ================================================================ 27. "e só esse ia ficar famoso." Paul with a crown, camera flashes.
shot({
  name: "famoso", set: "fundo", light: "deep", a: C(13, 3), b: C(14, 0), sun: { az: 150, el: 70 },
  cam: closeCam,
  act(S, c) {
    const t = c.t;
    polvo(S, c, PAUL, 0.95, { mood: t < tFamoso ? "happy" : "laugh", crown: t > tFamoso - 0.1, blush: t > tFamoso });
    for (let i = 0; i < 4; i++) { const t0 = this.a + 0.2 + i * 0.37, P = [[-0.32, 0.95, 0.15], [0.34, 1.0, 0.12], [-0.28, 0.45, 0.25], [0.3, 0.5, 0.2]][i]; spark(S, c, t0, P, 0.28); }
  },
});
// ================================================================ 28. "Ou seja: vidente? Não." Paul close; VIDENTE? NÃO.
shot({
  name: "vidente", set: "fundo", light: "deep", a: C(14, 0), b: C(14, 3), sun: { az: 150, el: 70 },
  cam: closeCam,
  act(S, c) {
    const t = c.t;
    polvo(S, c, PAUL, 0.95, { mood: t < tNao ? "smug" : "sly" });
    popF(S, this, c, "videnteR", 1000, 320, (p) => fxRibbon(p, "VIDENTE?", "#f4cf3a", "#3a1f6a"), tVidente, 540, 300, 0.84, { d: 0.7, dur: 0.15, until: tNao - 0.05 });
    popF(S, this, c, "naoStamp", 760, 380, (p) => fxBigStamp(p, "NÃO!", "#d42a2a", "#fbf6ea"), tNao, 540, 310, 0.6, { d: 0.7, slam: true, dur: 0.16, rot: 0.08 });
  },
});
// ================================================================ 29. "Sortudo? MUITO." Paul laughs; SORTUDO.
shot({
  name: "sortudo", set: "fundo", light: "deep", a: C(14, 3), b: C(15, 0), sun: { az: 150, el: 70 },
  cam(u) { const c = closeCam(u); c.pos[1] += shake(u + this.a, tMuito, 0.02, 0.3); return c; },
  act(S, c) {
    const t = c.t;
    polvo(S, c, PAUL, 0.95, { mood: t < tMuito ? "sly" : "laugh", blush: t > tMuito, raise: t > tMuito ? 1 : 0 });
    popF(S, this, c, "sortudoStamp", 760, 380, (p) => fxStamp2(p, "SORTUDO?", "MUITO!", "#1f8f3a", "#fbf6ea"), tMuito, 540, 310, 0.76, { d: 0.7, slam: true, dur: 0.16, rot: -0.06 });
  },
});
// ================================================================ 30. "E você: apostaria o seu bolão num polvo? Comenta aí." (back to the hook)
shot({
  name: "voce", set: "estadio", light: "stadG", a: C(15, 0), b: DURATION, sun: { az: 200, el: 16 },
  cam: (u) => keyCam([{ t: 0, pos: [18.6, 1.6, 2.2], look: [22.7, 1.75, 0.2], fov: 46 }, { t: 3.0, pos: [18.9, 1.6, 1.9], look: [22.7, 1.76, 0.2], fov: 45 }], u),
  act(S, c) {
    stadium(S, c);
    const t = c.t;
    person(S, c, CAST.voce, { x: 22.7, y: 0, z: 0.2, expr: t < tApostaria ? "smile" : t < tComenta ? "confused" : "grin", arms: t < tApostaria ? "hips" : "shrug", swaps: [tApostaria, tComenta] });
    popF(S, this, c, "polvoMini", 640, 640, (p) => fxPolvo(p, { mood: "sly", t: 0 }), tApostaria, 830, 1220, 0.3, { d: 1.2, dur: 0.15 });
    popF(S, this, c, "apostaria", 700, 320, (p) => fxComment(p, "APOSTARIA?", "COMENTA AÍ"), tVoce15 + 0.1, 540, 330, 0.82, { dur: 0.16 });
  },
});

// ---------------- sound cues ----------------
export const CUES = {
  psiu: 0.1, polvo0: tPolvo0, oito0: tOito0, copa0: tCopa0, causa: tCausa, comer: tComer, y2010: t2010, paul: tPaul, aquario: tAquario, alemanha2: tAlemanha2,
  teste: tTeste, caixas: tCaixas, mexilhao: tMexilhao, bandeira: tBandeira, abrisse: tAbrisse, primeiro: tPrimeiro, vencedor: tVencedor, imagina: tImagina,
  bolao5: tBolao5, polvo5: tPolvo5, derrota: tDerrota, servia: tServia, semi: tSemi, contra: tContra, escolheu: tEscolheu, espanha7: tEspanha7, deu: tDeu,
  furiosos: tFuriosos, fritar: tFritar, sushi: tSushi, governo: tGoverno, protecao: tProtecao, final: tFinal, cravou: tCravou, campea: tCampea, oito11: tOito11,
  detalhe: tDetalhe, coroa: tCoroa, seguidas: tSeguidas, n256: t256, pensa: tPensa, bichos: tBichos, tudo: tTudo, famoso: tFamoso, seja: tSeja,
  vidente: tVidente, nao: tNao, sortudo: tSortudo, muito: tMuito, voce15: tVoce15, apostaria: tApostaria, comenta: tComenta,
  cuts: SHOTS.map((s) => s.a), sets: SHOTS.map((s) => s.set), names: SHOTS.map((s) => s.name), lights: SHOTS.map((s) => s.light),
  starts: Object.fromEntries(SHOTS.map((s) => [s.name, s.a])),
};

// ---------------- timeline helpers ----------------
for (const s of SHOTS) { s.fa = Math.round(s.a * FPS); s.fb = Math.min(TOTAL, Math.round(s.b * FPS)); s.dur = s.b - s.a; }
SHOTS[SHOTS.length - 1].fb = TOTAL;
SHOTS.forEach((s, i) => { if (i > 0 && s.xf === undefined && SHOTS[i - 1].set !== s.set) s.xf = 3; });
export const FLASH_AT = tOito0;
export const shotAt = (f) => SHOTS.find((s) => f >= s.fa && f < s.fb) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f) => {
  const s = shotAt(f), i = SHOTS.indexOf(s);
  if (s.xf && i > 0 && f < s.fa + s.xf) return [{ shot: SHOTS[i - 1], alpha: 1 }, { shot: s, alpha: (f - s.fa + 1) / (s.xf + 1) }];
  return [{ shot: s, alpha: 1 }];
};
/** short white flashes: 8 JOGOS, ESPANHA, 8 EM 8, NÃO */
const FLASHES = [[tOito0 + 0.02, 0.3], [tEspanha7 + 0.02, 0.3], [tOito11 + 0.02, 0.3], [tNao + 0.02, 0.25]];
export const flashAt = (f) => { let v = 0; for (const [t0, a] of FLASHES) { const d = f - Math.round(t0 * FPS); if (d >= 0 && d < 4) v = Math.max(v, a * [1, 0.58, 0.29, 0.11][d]); } return v; };
export { V, LINES, W, keyCam, inFront };
