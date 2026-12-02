// Shot plan for "O túnel do Banco Central" (Fortaleza, 2005), timed to timing.js (narration 66.2 s, 21 lines). Lines: 0 hook
// (a tunnel to the Banco Central's vault), 1 they took 3.5 tonnes of money, 2 the disguise is the best part, 3 Fortaleza 2005:
// a rented house becomes a grass shop, 4 nobody suspects, 5 inside they dig for 3 months, 6 almost 80 m under the street, with
// light and ventilation, 7 imagine walking past every day: just the grass shop, 8 but wait, it gets worse, 9 Saturday before
// dawn they break the vault floor, 10 piles of 50 notes, 11 164 million, 12 the alarm? didn't ring, 13 the bank noticed on
// Monday, 14 the biggest bank theft in Brazil's history, 15 the catch: too much money draws attention, 16 four days later the
// police stop a car carrier in Minas, 17 money hidden inside the cars, 18 arrests begin, 19 most of the money never turned up,
// 20 would you suspect the grass shop? comment.
// Places: rua (the street, the grass shop, the bank; the road in the hills to the west), sub (the shop's back room x -24, the
// tunnel x 0, the vault x 24), mesa (the desk from above: the cross-section, the paper).
import * as THREE from "three";
import { DURATION, PHRASES } from "./timing.js";
import { fxBigStamp, fxStamp2, fxRibbon, fxQ, fxSpark, fxShh, fxYear, fxTitle, fxComment, fxSweat, fxBulb, fxMagnifier, fxSacoRS, fxFlagBR,
  fxCorte, fxNota50, fxValor, fxPeso, fxCalendario, fxJornalBC, fxGrades, fxZzz, fxPensa, fxTijolo } from "./src/toonx.js";
import { lidAt } from "./cast.js";
import { SHOP, BANKFLAG, TRUCK, ROOM, HOLE_R, TUN, COFRE, HOLE_V } from "./world.js";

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
const flat = (S, key, cw, ch, draw, x, y, z, w, h, rot = 0) => S.cast.fx({ key, cw, ch, draw, x, y, z, w, h, flat: true, rot, kind: "lit" });
/** a camera-facing card anchored in the world (a brick held up, a sack, a note in the air) */
const held = (S, key, cw, ch, draw, x, y, z, w, rot = 0) => S.cast.fx({ key, cw, ch, draw, x, y, z, w, h: (w * ch) / cw, rot });
const spark = (S, c, t0, P, size = 0.3) => { const k = (c.t - t0) / 0.55; if (k > 0 && k < 1) S.cast.fx({ key: "spark" + Math.round(k * 14), cw: 200, ch: 200, draw: (p) => fxSpark(p, Math.sin(k * Math.PI)), x: P[0], y: P[1], z: P[2], w: size, h: size }); };
/** sweat drops sliding off a face at (x, y, z) */
const sweat = (S, c, key, x, y, z, sz = 0.05) => {
  for (const [i, s] of [[0, -1], [1, 1]]) { const k = (c.t * 1.4 + i * 0.5) % 1;
    S.cast.fx({ key: key + i, cw: 120, ch: 180, draw: (p) => fxSweat(p), x: x + s * 0.17, y: y + 0.08 - 0.2 * k, z: z + 0.15, w: sz, h: sz * 1.5 }); }
};
/** a hammer strike cycle 0 (raised) .. 1 (struck) */
const strike = (t, rate = 3.2, ph = 0) => { const k = (t * rate + ph) % 1; return k < 0.35 ? easeOut(k / 0.35) : 1 - smooth((k - 0.35) / 0.65); };

// ---------------- cast (nobody in particular) ----------------
const CAST = {
  // the boss of the gang: red cap, dark jacket, moustache
  chefe: { o: { jacket: "#3a3f4a", pants: "#2a2a34", boots: "#1e1e22", hat: "cap", cap: "#c8392f", hair: "#2a1a13", skin: "#c99067", moustache: "#2a2220" }, seed: 801 },
  // the diggers: dusty khaki with a yellow cap; olive with a moustache
  cav1: { o: { jacket: "#c9a46a", pants: "#5a4a3a", boots: "#3a2a1e", hat: "cap", cap: "#f4cf3a", hair: "#1e1410", skin: "#8d5a3b" }, seed: 813 },
  cav2: { o: { jacket: "#7a8a5a", pants: "#3a3a44", boots: "#2a2a30", hat: "hair", hair: "#3a2a20", skin: "#e0b08a", moustache: "#3a2a20" }, seed: 827 },
  // people in the street
  moco: { o: { jacket: "#3a8fd8", pants: "#2a2a34", boots: "#1e1e22", hat: "hair", hair: "#1e1410", skin: "#8d5a3b" }, seed: 741 },
  dona: { o: { jacket: "#e88aa0", pants: "#3a3340", boots: "#5a3a2a", hat: "long", hair: "#2a1a13", dress: "#d9607a", skin: "#a06a46", hoops: "#e6c35a", lashes: true }, seed: 731 },
  seu: { o: { jacket: "#c9b48a", pants: "#5a4a3a", boots: "#3a2a1e", hat: "cap", cap: "#3a5a3a", hair: "#d8d4cc", skin: "#e0b08a", moustache: "#d8d4cc" }, seed: 721 },
  // the bank clerk on Monday: navy suit, red tie, grey hair
  banc: { o: { jacket: "#2f3a4f", pants: "#2f3a4f", boots: "#1e1e22", hat: "hair", hair: "#8a8a8a", skin: "#e0b08a", tie: "#c8392f", build: "stout" }, seed: 851 },
  // the police officer: navy, cap
  pol: { o: { jacket: "#1f2c52", pants: "#1f2c52", boots: "#1e1e22", hat: "cap", cap: "#1f2c52", hair: "#1e1410", skin: "#a06a46" }, seed: 861 },
};
export { CAST, person };

// ---------------- word times ----------------
const tTunel = R(0, "túnel"), tCofre0 = R(0, "cofre"), tBanco0 = R(0, "banco");
const tLevaram = R(1, "levaram"), tToneladas = R(1, "toneladas"), tDinheiro1 = R(1, "dinheiro");
const tDisfarce = R(2, "disfarce"), tQuadrilha = R(2, "quadrilha"), tMelhor = R(2, "melhor");
const tFortaleza = R(3, "fortaleza"), t2005 = R(3, "2005"), tCasa = R(3, "casa"), tAlugada = R(3, "alugada"), tVira = R(3, "vira"), tGrama3 = R(3, "grama");
const tNinguem = R(4, "ninguém"), tDesconfia = R(4, "desconfia");
const tDentro5 = R(5, "dentro"), tCavam = R(5, "cavam"), tTres5 = R(5, "três"), tMeses = R(5, "meses");
const tOitenta = R(6, "oitenta"), tBaixo = R(6, "baixo"), tRua = R(6, "rua"), tLuz = R(6, "luz"), tVent = R(6, "ventilação");
const tImagina = R(7, "imagina"), tVoce7 = R(7, "você"), tAh = R(7, "ah"), tLoja7 = R(7, "loja");
const tEspera8 = R(8, "espera"), tPiora = R(8, "piora");
const tSabado = R(9, "sábado"), tMadrugada = R(9, "madrugada"), tFuram = R(9, "furam"), tChao = R(9, "chão"), tCofre9 = R(9, "cofre");
const tCara = R(10, "cara"), tPilhas = R(10, "pilhas"), tCinquenta = R(10, "cinquenta");
const tCento = R(11, "cento"), tMilhoes = R(11, "milhões");
const tAlarme = R(12, "alarme"), tNao12 = R(12, "não");
const tAdivinha = R(13, "adivinha"), tPercebeu = R(13, "percebeu"), tSegunda = R(13, "segunda-feira");
const tMaior14 = R(14, "maior"), tHistoria = R(14, "história"), tBrasil = R(14, "brasil");
const tDetalhe = R(15, "detalhe"), tDinheiro15 = R(15, "dinheiro"), tAtencao = R(15, "atenção");
const tQuatro = R(16, "quatro"), tPolicia = R(16, "polícia"), tPara = R(16, "para"), tCegonha = R(16, "caminhão-cegonha"), tMinas = R(16, "minas");
const tEscondido = R(17, "escondido"), tDentro17 = R(17, "dentro"), tCarros = R(17, "carros");
const tComecam = R(18, "começam"), tPrisoes = R(18, "prisões");
const tMaior19 = R(19, "maior"), tDinheiro19 = R(19, "dinheiro"), tNunca = R(19, "nunca");
const tVoce20 = R(20, "você"), tDesconfiaria = R(20, "desconfiaria"), tGrama20 = R(20, "grama"), tComenta = R(20, "comenta");

export const SHOTS = [];
const shot = (o) => { o.id = SHOTS.length + 1; o.dof ??= () => ({ cInf: 3 }); SHOTS.push(o); return o; };
const VX = COFRE.x, HX = HOLE_V.x, HZ = HOLE_V.z, RX = ROOM.x;
const BRFLAG = (S, c, key, F) => S.cast.fx({ key: key + (Math.round(c.t * 8) % 40), cw: 450, ch: 320, draw: (p) => fxFlagBR(p, c.t * 2.5), x: F.x, y: F.y, z: F.z, w: F.w, h: F.h, face: 0, kind: "lit" });
const brick = (S, key, x, y, z, w = 0.42, rot = 0) => held(S, key, 520, 360, (p) => fxTijolo(p), x, y, z, w, rot);

// ================================================================ 1. HOOK A: "Espera." The boss whispers in the tunnel (close, moving).
shot({
  name: "hookA", set: "sub", light: "tunnel", a: 0, b: C(0, 1), sun: { az: 165, el: 50 },
  cam: (u) => keyCam([{ t: 0, pos: [0.14, 1.5, -6.05], look: [0, 1.43, -8], fov: 37, roll: 0.02 }, { t: 1.1, pos: [0.1, 1.5, -6.25], look: [0, 1.45, -8], fov: 36 }], u),
  act(S, c) {
    S.reset(); S.spin(c.t);
    person(S, c, CAST.chefe, { x: 0, y: 0, z: -8, expr: "sly", arms: "whisperL" });
    popF(S, this, c, "psiu", 500, 300, (p) => fxShh(p), 0.1, 790, 470, 0.42, { dur: 0.14 });
  },
});
// ================================================================ 2. HOOK B: "Um TÚNEL..." A rush down the tunnel; the stamp.
shot({
  name: "hookB", set: "sub", light: "tunnel", a: C(0, 1), b: C(0, 2), sun: { az: 170, el: 55 },
  cam(u) {
    const c = keyCam([{ t: 0, pos: [0.15, 1.3, 1.6], look: [0, 1.1, -40], fov: 52, roll: -0.04 }, { t: 0.9, pos: [0.1, 1.28, -3.6], look: [0, 1.1, -50], fov: 50, roll: 0.03 }], u);
    c.pos[1] += shake(u + this.a, tTunel, 0.04, 0.3); return c;
  },
  act(S, c) {
    S.reset(); S.spin(c.t);
    popF(S, this, c, "tunelStamp", 760, 380, (p) => fxBigStamp(p, "TÚNEL!", "#d42a2a", "#fbf6ea"), tTunel, 540, 760, 0.8, { slam: true, dur: 0.16, rot: -0.08 });
  },
});
// ================================================================ 3. HOOK C: "...até o cofre do Banco Central." The boss pops up through the vault floor.
shot({
  name: "hookC", set: "sub", light: "vault", a: C(0, 2), b: C(1, 0), sun: { az: 170, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [24.5, 1.05, 3.9], look: [24.0, 0.85, -1.5], fov: 48 }, { t: 2.3, pos: [24.42, 1.02, 3.55], look: [24.0, 0.85, -1.5], fov: 47 }], u),
  act(S, c) {
    S.reset();
    const t = c.t, up = smooth((t - (tCofre0 - 0.35)) / 0.4);
    person(S, c, CAST.chefe, { x: HX, y: lerp(-1.75, -0.98, up), z: HZ, expr: t < tBanco0 ? "shock" : "grin", arms: t < tBanco0 ? "hips" : "cheer", armK: t * 6, swaps: [tCofre0, tBanco0] });
    spark(S, c, tCofre0 - 0.2, [HX, 0.25, HZ + 0.2], 0.9);
    popF(S, this, c, "cofreT", 900, 300, (p) => fxTitle(p, "COFRE DO", "BANCO CENTRAL"), tBanco0, 540, 330, 0.86, { dur: 0.15 });
  },
});
// ================================================================ 4. "E levaram TRÊS TONELADAS e meia de dinheiro." The gang passes bricks down the hole; 3,5 t.
shot({
  name: "toneladas", set: "sub", light: "vault", a: C(1, 0), b: C(2, 0), sun: { az: 160, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [26.7, 1.75, 3.75], look: [23.6, 0.95, -0.6], fov: 52 }, { t: 3.2, pos: [26.4, 1.7, 3.3], look: [23.6, 0.95, -0.6], fov: 51 }], u),
  act(S, c) {
    S.reset();
    const t = c.t, k = clamp01((t - this.a) / 3.0);
    S.vault({ full: 1 - 0.55 * k });
    const ph = (t * 1.3) % 1;
    person(S, c, CAST.cav1, { x: 23.0, y: 0, z: -0.9, expr: t < tToneladas ? "grin" : "laugh", arms: "cheer", armK: 0, swaps: [tLevaram, tToneladas] });
    brick(S, "brk1", 23.0, 2.3 + 0.04 * Math.sin(t * 9), -0.9, 0.5);
    person(S, c, CAST.cav2, { x: HX + 0.15, y: -0.95, z: HZ, expr: "proud", arms: "cheer", armK: t * 4, swaps: [tToneladas] });
    brick(S, "brk2", lerp(23.4, HX + 0.15, ph), 1.5 - 0.6 * ph + 0.5 * Math.sin(ph * Math.PI), lerp(-0.6, HZ, ph), 0.4, ph * 2);
    person(S, c, CAST.chefe, { x: 25.7, y: 0, z: -1.7, expr: t < tToneladas ? "smug" : "proud", arms: "pointL", pointAng: 0.4, swaps: [tToneladas] });
    popF(S, this, c, "peso", 520, 480, (p) => fxPeso(p), tToneladas, 540, 420, 0.5, { slam: true, dur: 0.16, rot: 0.05 });
  },
});
// ================================================================ 5. "E o disfarce da quadrilha é a melhor parte." The boss on the pavement, all innocence.
shot({
  name: "disfarce", set: "rua", light: "town", a: C(2, 0), b: C(3, 0), sun: { az: 200, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [-0.3, 1.62, -0.75], look: [-0.8, 1.62, -4.5], fov: 46 }, { t: 3.0, pos: [-0.35, 1.6, -1.15], look: [-0.8, 1.6, -4.5], fov: 45 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.chefe, { x: -0.8, y: 0.14, z: -4.3, expr: t < tDisfarce ? "smile" : t < tMelhor ? "sly" : "wink", arms: t < tDisfarce ? "hips" : t < tMelhor ? "whisperL" : "pointL", pointAng: -0.5, swaps: [tDisfarce, tMelhor] });
    popF(S, this, c, "lupa", 400, 400, (p) => fxMagnifier(p), tDisfarce, 800, 600, 0.3, { dur: 0.15 });
    popF(S, this, c, "disfT", 900, 300, (p) => fxTitle(p, "O DISFARCE", "PERFEITO"), tMelhor, 540, 330, 0.82, { dur: 0.15 });
  },
});
// ================================================================ 6. "Fortaleza, 2005." The street from above the square: palms, houses, the bank at the end.
shot({
  name: "fortaleza", set: "rua", light: "town", a: C(3, 0), b: C(3, 2), sun: { az: 150, el: 46 },
  cam: (u) => keyCam([{ t: 0, pos: [3.6, 7.2, 13.4], look: [24, 1.6, -7], fov: 50 }, { t: 2.2, pos: [4.4, 6.9, 12.6], look: [24, 1.6, -7], fov: 49 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.dona, { x: 8.0 + (t - this.a) * 0.9, y: 0.14, z: -3.9, mode: "stroll", phase: t * 1.4, expr: "smile" });
    person(S, c, CAST.seu, { x: 16.5, y: 0.14, z: 4.3, expr: "neutral", arms: "cross" });
    BRFLAG(S, c, "bankflag", BANKFLAG);
    popF(S, this, c, "fortT", 900, 300, (p) => fxTitle(p, "FORTALEZA", "CEARÁ"), tFortaleza, 540, 330, 0.84, { dur: 0.15, until: t2005 - 0.05 });
    popF(S, this, c, "y2005", 600, 300, (p) => fxYear(p, 2005), t2005, 540, 360, 0.62, { dur: 0.15 });
  },
});
// ================================================================ 7. "Uma casa alugada vira loja de GRAMA SINTÉTICA." ALUGA-SE becomes the grass shop.
shot({
  name: "casa", set: "rua", light: "town", a: C(3, 2), b: C(4, 0), sun: { az: 160, el: 44 },
  cam(u) { const c = keyCam([{ t: 0, pos: [12.75, 2.15, 3.6], look: [12.75, 2.0, -5.4], fov: 56 }, { t: 3.0, pos: [12.75, 2.1, 3.0], look: [12.75, 2.0, -5.4], fov: 55 }], u); c.pos[1] += shake(u + this.a, tVira, 0.03, 0.3); return c; },
  act(S, c) {
    S.reset();
    const t = c.t, loja = t >= tVira;
    S.shopMode(loja ? "loja" : "aluga");
    person(S, c, CAST.chefe, { x: 12.0, y: 0.14, z: -4.75, expr: loja ? (t < tGrama3 ? "smile" : "grin") : "neutral", arms: loja ? (t < tGrama3 ? "hips" : "wave2") : "cross", armK: t * 6, swaps: [tVira, tGrama3] });
    spark(S, c, tVira, [SHOP.x, 3.2, SHOP.z + 0.3], 2.2);
    popF(S, this, c, "alugT", 900, 300, (p) => fxTitle(p, "CASA", "ALUGADA"), tAlugada, 540, 330, 0.78, { dur: 0.15, until: tVira - 0.04 });
  },
});
// ================================================================ 8. "Ninguém desconfia." Neighbours wave; the shopkeeper winks.
shot({
  name: "ninguem", set: "rua", light: "town", a: C(4, 0), b: C(5, 0), sun: { az: 180, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [12.65, 1.6, 1.7], look: [12.7, 1.45, -4.6], fov: 48 }, { t: 1.6, pos: [12.66, 1.6, 1.4], look: [12.7, 1.46, -4.6], fov: 47 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.dona, { x: 11.55 + (t - this.a) * 0.2, y: 0.14, z: -3.85, expr: "smile", arms: "wave2", armK: t * 7 });
    person(S, c, CAST.chefe, { x: 12.6, y: 0.14, z: -4.8, expr: t < tDesconfia ? "smile" : "wink", arms: t < tDesconfia ? "wave2" : "whisperL", armK: t * 7, swaps: [tDesconfia] });
    person(S, c, CAST.seu, { x: 13.7, y: 0.14, z: -3.8, expr: "smile", arms: "hips" });
  },
});
// ================================================================ 9. "Lá dentro," The back room: a digger climbs out of the hole.
shot({
  name: "dentro", set: "sub", light: "room", a: C(5, 0), b: C(5, 1), sun: { az: 160, el: 55 },
  cam: (u) => keyCam([{ t: 0, pos: [-22.6, 1.75, 3.2], look: [-24.8, 0.55, -1.6], fov: 50 }, { t: 0.8, pos: [-22.7, 1.72, 2.9], look: [-24.8, 0.56, -1.6], fov: 49 }], u),
  act(S, c) {
    S.reset();
    const t = c.t, up = smooth((t - this.a) / 0.6);
    person(S, c, CAST.cav1, { x: HOLE_R.x, y: lerp(-1.4, -0.55, up), z: HOLE_R.z + 0.15, expr: "proud", arms: "cheer", armK: 0, swaps: [tDentro5] });
    person(S, c, CAST.cav2, { x: RX + 1.0, y: 0, z: -2.0, expr: "sly", arms: "hips" });
  },
});
// ================================================================ 10. "eles cavam." The tunnel face: hammers and flying dirt.
shot({
  name: "cavam", set: "sub", light: "tunnel", a: C(5, 1), b: C(5, 2), sun: { az: 150, el: 55 },
  cam: (u) => keyCam([{ t: 0, pos: [0.5, 1.25, -68.3], look: [-0.2, 1.0, -71.6], fov: 48 }, { t: 1.0, pos: [0.48, 1.25, -68.55], look: [-0.2, 1.0, -71.6], fov: 47 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.cav1, { x: -0.38, y: 0, z: -71.2, expr: "angry", prop: ["hammer", strike(t)], swaps: [tCavam] });
    person(S, c, CAST.cav2, { x: 0.3, y: 0, z: -70.6, expr: "shout", prop: ["hammer", strike(t, 3.2, 0.5)], swaps: [tCavam] });
    spark(S, c, tCavam, [-0.2, 0.9, -71.6], 0.7);
    spark(S, c, tCavam + 0.3, [0.3, 0.6, -71.4], 0.6);
  },
});
// ================================================================ 11. "Por TRÊS meses." Tired diggers; the calendar flips May, June, July.
shot({
  name: "meses", set: "sub", light: "tunnel", a: C(5, 2), b: C(6, 0), sun: { az: 150, el: 55 },
  cam: (u) => keyCam([{ t: 0, pos: [-0.35, 1.45, -67.6], look: [0.2, 1.15, -71.0], fov: 46 }, { t: 1.5, pos: [-0.33, 1.45, -67.9], look: [0.2, 1.16, -71.0], fov: 45 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.cav1, { x: -0.35, y: 0, z: -71.1, expr: "nervous", prop: ["hammer", strike(t, 1.6)], swaps: [tTres5] });
    person(S, c, CAST.cav2, { x: 0.45, y: 0, z: -70.4, expr: "sad", arms: "hips", swaps: [tMeses] });
    sweat(S, c, "swC", 0.45, 1.52, -70.4);
    const m = t < tTres5 ? "MAIO" : t < tMeses ? "JUNHO" : "JULHO";
    popF(S, this, c, "cal" + m, 420, 470, (p) => fxCalendario(p, "2005", m, "", "#3a8fd8"), this.a + 0.05, 540, 330, 0.36, { dur: 0.12 });
  },
});
// ================================================================ 12. "Quase OITENTA metros por baixo da rua..." The cross-section on the desk: the tunnel grows.
shot({
  name: "oitenta", set: "mesa", light: "room", a: C(6, 0), b: C(6, 1), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 1.74, 0.3], look: [0, 0, -0.02], fov: 45 }, { t: 2.4, pos: [0.0, 1.68, 0.29], look: [0, 0, -0.02], fov: 44 }], u),
  act(S, c) {
    const t = c.t, k = Math.round(lerp(0.3, 1, clamp01((t - this.a) / (tRua - this.a + 0.2))) * 24) / 24;
    const kl = Math.round(clamp01((t - tOitenta) / 0.3) * 6) / 6;
    flat(S, "corte" + k + "_" + kl, 1000, 760, (p) => fxCorte(p, k, { label: kl }), 0.0, 0.012, 0.0, 0.76, 0.578, 0);
  },
});
// ================================================================ 13. "com luz e até ventilação." Inside: the bulbs come on one by one; the fan spins.
shot({
  name: "luz", set: "sub", light: "tunnel", a: C(6, 1), b: C(7, 0), sun: { az: 165, el: 55 },
  cam: (u) => keyCam([{ t: 0, pos: [0.3, 1.18, -2.3], look: [-0.05, 1.08, -40], fov: 50 }, { t: 2.1, pos: [0.28, 1.17, -2.8], look: [-0.05, 1.08, -40], fov: 49 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    S.lightUp(t < tLuz ? 0 : Math.floor((t - tLuz) * 16) + 1);
    S.spin(t < tVent ? 0 : (t - tVent) ** 1.6 * 2.2);
    popF(S, this, c, "bulb" + (t > tLuz + 0.15 ? 1 : 0), 300, 300, (p) => fxBulb(p, t > tLuz + 0.15 ? 1 : 0), tLuz, 790, 470, 0.28, { dur: 0.15 });
    popF(S, this, c, "ventR", 1000, 320, (p) => fxRibbon(p, "VENTILAÇÃO!", "#7fd0f0", "#1f3f7a"), tVent, 540, 360, 0.8, { dur: 0.15 });
  },
});
// ================================================================ 14. "Imagina você passando ali todo dia:" A passer-by strolls past the shop.
shot({
  name: "imagina", set: "rua", light: "town", a: C(7, 0), b: C(7, 1), sun: { az: 190, el: 44 },
  cam(u) { const x = lerp(9.0, 11.0, smooth(u / 2.3)); return { pos: [x + 0.4, 1.55, -0.4], look: [x, 1.4, -3.9], fov: 46 }; },
  act(S, c) {
    S.reset();
    const t = c.t, x = lerp(9.0, 11.0, smooth((t - this.a) / 2.3));
    person(S, c, CAST.moco, { x, y: 0.14, z: -3.6, mode: "stroll", phase: t * 1.6, expr: t < tVoce7 ? "neutral" : "bored", swaps: [tVoce7] });
    popF(S, this, c, "voceR", 1000, 320, (p) => fxRibbon(p, "VOCÊ", "#f4cf3a", "#1f3f7a"), tVoce7, 540, 560, 0.5, { dur: 0.15 });
  },
});
// ================================================================ 15. "ah, é só a loja de grama." The passer-by shrugs it off.
shot({
  name: "soloja", set: "rua", light: "town", a: C(7, 1), b: C(8, 0), sun: { az: 190, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [11.45, 1.5, -2.35], look: [11.1, 1.5, -4.4], fov: 40 }, { t: 1.8, pos: [11.47, 1.5, -2.55], look: [11.1, 1.52, -4.4], fov: 39 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.moco, { x: 11.1, y: 0.14, z: -4.0, expr: t < tLoja7 ? "bored" : "smile", arms: t < tLoja7 ? "hips" : "shrug", swaps: [tAh], lid: 0 });
    popF(S, this, c, "pensa", 900, 420, (p) => fxPensa(p), tAh, 540, 400, 0.88, { dur: 0.18 });
  },
});
// ================================================================ 16. "Mas espera, piora." The boss in the tunnel: a finger up, then the grin.
shot({
  name: "piora", set: "sub", light: "tunnel", a: C(8, 0), b: C(9, 0), sun: { az: 165, el: 50 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0.15, 1.5, -27.9], look: [0, 1.42, -30], fov: 38 }, { t: 1.9, pos: [0.12, 1.5, -28.2], look: [0, 1.44, -30], fov: 37 }], u); c.pos[1] += shake(u + this.a, tPiora, 0.03, 0.3); return c; },
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.chefe, { x: 0, y: 0, z: -30, expr: t < tPiora ? "sly" : "grin", arms: t < tPiora ? "raiseL" : "pointL", pointAng: -1.3, swaps: [tEspera8, tPiora] });
    popF(S, this, c, "pioraStamp", 760, 380, (p) => fxBigStamp(p, "PIORA!", "#d42a2a", "#fbf6ea"), tPiora, 540, 360, 0.7, { slam: true, dur: 0.15, rot: -0.07 });
  },
});
// ================================================================ 17. "Num sábado de madrugada," The vault at night, quiet; the calendar.
shot({
  name: "sabado", set: "sub", light: "vaultN", a: C(9, 0), b: C(9, 1), sun: { az: 160, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [26.6, 2.3, 3.6], look: [23.6, 1.0, -2.0], fov: 52 }, { t: 1.5, pos: [26.4, 2.25, 3.3], look: [23.6, 1.0, -2.0], fov: 51 }], u),
  act(S, c) {
    S.reset(); S.vault({ lights: false, hole: false });
    popF(S, this, c, "calSab", 420, 470, (p) => fxCalendario(p, "AGOSTO", "SÁB", "madrugada", "#1f2c52"), tSabado, 790, 470, 0.38, { dur: 0.15 });
  },
});
// ================================================================ 18. "eles furam o chão do cofre." The floor bursts; the boss comes up.
shot({
  name: "furam", set: "sub", light: "vaultN", a: C(9, 1), b: C(10, 0), sun: { az: 160, el: 60 },
  cam(u) { const c = keyCam([{ t: 0, pos: [24.95, 0.95, 3.5], look: [24.0, 0.32, 0.9], fov: 46 }, { t: 1.9, pos: [24.85, 0.93, 3.25], look: [24.0, 0.34, 0.9], fov: 45 }], u); c.pos[1] += shake(u + this.a, tFuram, 0.05, 0.4); return c; },
  act(S, c) {
    S.reset();
    const t = c.t, up = smooth((t - tChao) / 0.35);
    S.vault({ lights: false, hole: t >= tFuram });
    if (t >= tChao - 0.05) person(S, c, CAST.chefe, { x: HX, y: lerp(-1.7, -1.0, up), z: HZ, expr: "sly", prop: ["hammer", t < tCofre9 ? 0 : strike(t, 2)], swaps: [tChao, tCofre9] });
    spark(S, c, tFuram, [HX, 0.25, HZ + 0.2], 1.4);
    popF(S, this, c, "cracT", 760, 380, (p) => fxBigStamp(p, "CRAC!", "#d42a2a", "#fbf6ea"), tFuram, 540, 380, 0.64, { slam: true, dur: 0.15, rot: 0.06 });
  },
});
// ================================================================ 19. "E dão de cara com pilhas de notas de cinquenta." Face to face with the money.
shot({
  name: "pilhas", set: "sub", light: "vaultN", a: C(10, 0), b: C(11, 0), sun: { az: 170, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [24.35, 0.92, 3.05], look: [24.0, 0.62, -1.0], fov: 44 }, { t: 3.0, pos: [24.3, 0.9, 2.75], look: [24.0, 0.62, -1.0], fov: 43 }], u),
  act(S, c) {
    S.reset(); S.vault({ lights: false });
    const t = c.t;
    person(S, c, CAST.chefe, { x: HX, y: -1.0, z: HZ, expr: t < tPilhas ? "shock" : t < tCinquenta ? "relief_open" : "grin", arms: t < tCinquenta ? "hips" : "cheer", armK: t * 6, swaps: [tCara, tPilhas, tCinquenta] });
    popF(S, this, c, "nota50", 640, 300, (p) => fxNota50(p), tCinquenta, 540, 420, 0.62, { dur: 0.16, rot: -0.06 });
  },
});
// ================================================================ 20. "Cento e sessenta e quatro MILHÕES de reais." The counter; the gang loads the bricks.
shot({
  name: "milhoes", set: "sub", light: "vaultN", a: C(11, 0), b: C(12, 0), sun: { az: 160, el: 60 },
  cam(u) { const c = keyCam([{ t: 0, pos: [26.5, 1.8, 3.7], look: [23.6, 1.0, -0.6], fov: 52 }, { t: 3.0, pos: [26.2, 1.75, 3.3], look: [23.6, 1.0, -0.6], fov: 51 }], u); c.pos[1] += shake(u + this.a, tMilhoes, 0.03, 0.3); return c; },
  act(S, c) {
    S.reset();
    const t = c.t, k = clamp01((t - tCento) / (tMilhoes - tCento));
    S.vault({ lights: false, full: 0.7 - 0.4 * clamp01((t - this.a) / 3) });
    const ph = (t * 1.5) % 1;
    person(S, c, CAST.cav1, { x: 23.0, y: 0, z: -0.9, expr: "laugh", arms: "cheer", armK: 0, swaps: [tMilhoes] });
    brick(S, "brk3", 23.0, 2.3 + 0.04 * Math.sin(t * 9), -0.9, 0.5);
    person(S, c, CAST.cav2, { x: HX + 0.15, y: -0.95, z: HZ, expr: "grin", arms: "cheer", armK: t * 4, swaps: [tMilhoes] });
    brick(S, "brk4", lerp(23.4, HX + 0.15, ph), 1.5 - 0.6 * ph + 0.5 * Math.sin(ph * Math.PI), lerp(-0.6, HZ, ph), 0.4, ph * 2);
    person(S, c, CAST.chefe, { x: 25.7, y: 0, z: -1.7, expr: t < tMilhoes ? "smug" : "laugh", arms: t < tMilhoes ? "hips" : "cheer", armK: t * 6, swaps: [tMilhoes] });
    const kk = Math.round(k * 41) / 41;
    popF(S, this, c, "valor" + kk, 920, 340, (p) => fxValor(p, kk), tCento, 540, 360, 0.84, { dur: 0.15 });
  },
});
// ================================================================ 21. "O alarme? Não tocou." The red bell on the wall: silence.
shot({
  name: "alarme", set: "sub", light: "vaultN", a: C(12, 0), b: C(13, 0), sun: { az: 170, el: 50 },
  cam(u) { const c = keyCam([{ t: 0, pos: [26.75, 2.7, -1.55], look: [28.6, 2.85, -3.6], fov: 44 }, { t: 1.8, pos: [26.9, 2.72, -1.8], look: [28.6, 2.87, -3.6], fov: 43 }], u); c.pos[0] += shake(u + this.a, tNao12, 0.02, 0.3); return c; },
  act(S, c) {
    S.reset(); S.vault({ lights: false });
    const t = c.t;
    popF(S, this, c, "alarmeQ", 220, 300, (p) => fxQ(p, "#f4cf3a"), tAlarme, 820, 520, 0.2, { dur: 0.14, until: tNao12 - 0.03 });
    const zk = Math.round(((t * 0.9) % 1) * 24) / 24;
    popF(S, this, c, "zzz" + zk, 360, 360, (p) => fxZzz(p, zk), tNao12, 790, 520, 0.34, { dur: 0.16 });
    popF(S, this, c, "naoTocou", 760, 380, (p) => fxStamp2(p, "NÃO", "TOCOU", "#d42a2a", "#fbf6ea"), tNao12, 540, 1180, 0.7, { slam: true, dur: 0.15, rot: -0.06 });
  },
});
// ================================================================ 22. "E adivinha quando o banco percebeu?" Morning: the empty vault, the door starts to open.
shot({
  name: "adivinha", set: "sub", light: "vault", a: C(13, 0), b: C(13, 1), sun: { az: 170, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [24.35, 1.55, 3.6], look: [24.0, 1.4, -4.5], fov: 50 }, { t: 1.8, pos: [24.32, 1.54, 3.2], look: [24.0, 1.4, -4.5], fov: 49 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    S.vault({ full: false, door: 0.12 * smooth((t - tPercebeu) / 0.5) });
    popF(S, this, c, "advQ", 220, 300, (p) => fxQ(p, "#f4cf3a"), tAdivinha, 540, 420, 0.22, { dur: 0.14 });
  },
});
// ================================================================ 23. "Só na SEGUNDA-FEIRA." The clerk in the open door; the calendar.
shot({
  name: "segunda", set: "sub", light: "vault", a: C(13, 1), b: C(14, 0), sun: { az: 170, el: 60 },
  cam(u) { const c = keyCam([{ t: 0, pos: [24.55, 1.48, 0.4], look: [24.0, 1.42, -5.2], fov: 42 }, { t: 1.8, pos: [24.5, 1.48, 0.0], look: [24.0, 1.44, -5.2], fov: 41 }], u); c.pos[1] += shake(u + this.a, tSegunda, 0.03, 0.3); return c; },
  act(S, c) {
    S.reset();
    const t = c.t;
    S.vault({ full: false, door: lerp(0.12, 1, smooth((t - this.a) / 0.5)) });
    person(S, c, CAST.banc, { x: 24.0, y: 0, z: -5.6, expr: t < tSegunda ? "confused" : "shock", arms: t < tSegunda ? "hips" : "shrug", swaps: [tSegunda] });
    popF(S, this, c, "calSeg", 420, 470, (p) => fxCalendario(p, "AGOSTO", "SEGUNDA", "dia 8", "#d42a2a"), tSegunda, 790, 470, 0.38, { slam: true, dur: 0.15, rot: 0.06 });
  },
});
// ================================================================ 24. "O maior furto a banco da história do Brasil." The paper on the desk; the flag.
shot({
  name: "maior", set: "mesa", light: "room", a: C(14, 0), b: C(15, 0), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 1.78, 0.56], look: [0, 0, 0.2], fov: 45 }, { t: 2.9, pos: [0.0, 1.64, 0.54], look: [0, 0, 0.2], fov: 44 }], u),
  act(S, c) {
    const t = c.t, k = easeOut((t - (this.a + 0.04)) / 0.4);
    flat(S, "jornalBC", 720, 960, (p) => fxJornalBC(p), 0.0, 0.012, -0.9 + 0.9 * k, 0.62, 0.827, 0.15 * (1 - k) - 0.03);
    popF(S, this, c, "flagBR" + (Math.round(t * 8) % 40), 450, 320, (p) => fxFlagBR(p, t * 2.5), tBrasil, 800, 1000, 0.34, { d: 0.8, dur: 0.15 });
  },
});
// ================================================================ 25. "Só que tem um detalhe:" Back room: the boss among the sacks; the magnifier.
shot({
  name: "detalhe", set: "sub", light: "room", a: C(15, 0), b: C(15, 1), sun: { az: 160, el: 55 },
  cam: (u) => keyCam([{ t: 0, pos: [-21.05, 1.38, 3.05], look: [-21.0, 1.0, 0.85], fov: 46 }, { t: 1.3, pos: [-21.08, 1.38, 2.8], look: [-21.0, 1.02, 0.85], fov: 45 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.chefe, { x: -21.0, y: 0, z: 0.85, expr: t < tDetalhe ? "smug" : "suspicious", arms: t < tDetalhe ? "cross" : "raiseL", swaps: [tDetalhe] });
    held(S, "saco1", 420, 460, (p) => fxSacoRS(p), -20.62, 0.3, 1.45, 0.5, 0.1);
    held(S, "saco2", 420, 460, (p) => fxSacoRS(p), -21.4, 0.28, 1.5, 0.46, -0.12);
    popF(S, this, c, "lupa2", 400, 400, (p) => fxMagnifier(p), tDetalhe, 800, 560, 0.3, { dur: 0.15 });
  },
});
// ================================================================ 26. "dinheiro demais chama atenção." The boss carries sacks out; the neighbours stare.
shot({
  name: "atencao", set: "rua", light: "town", a: C(15, 1), b: C(16, 0), sun: { az: 200, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [12.75, 1.75, 2.0], look: [12.75, 1.45, -4.6], fov: 50 }, { t: 2.2, pos: [12.75, 1.73, 1.6], look: [12.75, 1.47, -4.6], fov: 49 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.chefe, { x: 12.75, y: 0.14, z: -4.75, expr: t < tAtencao ? "grin" : "nervous", arms: "cheer", armK: 0, swaps: [tDinheiro15, tAtencao] });
    held(S, "sacoL", 420, 460, (p) => fxSacoRS(p), 12.2, 2.05, -4.6, 0.62, -0.15);
    held(S, "sacoR", 420, 460, (p) => fxSacoRS(p), 13.3, 2.05, -4.6, 0.62, 0.15);
    if (t > tAtencao) sweat(S, c, "swA", 12.75, 1.55, -4.75);
    person(S, c, CAST.dona, { x: 11.7, y: 0.14, z: -3.7, expr: t < tDinheiro15 + 0.3 ? "neutral" : "suspicious", arms: "cross", swaps: [tDinheiro15 + 0.3] });
    person(S, c, CAST.seu, { x: 13.8, y: 0.14, z: -3.7, expr: t < tAtencao ? "confused" : "shock", arms: t < tAtencao ? "hips" : "shrug", swaps: [tAtencao] });
    popF(S, this, c, "q1", 220, 300, (p) => fxQ(p, "#f4cf3a"), tAtencao, 200, 760, 0.13, { dur: 0.14 });
    popF(S, this, c, "q2", 220, 300, (p) => fxQ(p, "#f4cf3a"), tAtencao + 0.1, 880, 760, 0.13, { dur: 0.14 });
  },
});
// ================================================================ 27. "Quatro dias depois," The car carrier on a road in the hills.
shot({
  name: "quatro", set: "rua", light: "town", a: C(16, 0), b: C(16, 1), sun: { az: 120, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [-64.0, 2.4, 9.0], look: [-79, 2.0, 0.5], fov: 46 }, { t: 1.3, pos: [-64.3, 2.35, 8.6], look: [-78, 2.0, 0.5], fov: 45 }], u),
  act(S, c) {
    S.reset(); S.police.visible = false;
    S.truck.position.x = TRUCK.x - 6 + 3.5 * (c.t - this.a);
    popF(S, this, c, "quatroT", 900, 300, (p) => fxTitle(p, "4 DIAS", "DEPOIS"), tQuatro, 540, 330, 0.8, { dur: 0.15 });
  },
});
// ================================================================ 28. "a polícia para um caminhão-cegonha em Minas..." The officer stops it; MINAS GERAIS.
shot({
  name: "policia", set: "rua", light: "town", a: C(16, 1), b: C(17, 0), sun: { az: 140, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [-66.5, 1.5, 2.8], look: [-73.5, 1.42, -0.1], fov: 44 }, { t: 2.4, pos: [-66.9, 1.5, 2.55], look: [-73.5, 1.44, -0.1], fov: 43 }], u),
  act(S, c) {
    S.reset(); S.siren(c.t);
    const t = c.t;
    S.truck.position.x = TRUCK.x - 1.2 * (1 - smooth((t - this.a) / 0.9));
    person(S, c, CAST.pol, { x: -69.6, y: 0, z: 1.25, expr: t < tPara ? "stern" : "shout", arms: t < tPara ? "hips" : "raiseL", swaps: [tPolicia, tPara] });
    popF(S, this, c, "minasT", 900, 300, (p) => fxTitle(p, "MINAS GERAIS", "BR"), tMinas, 540, 330, 0.84, { dur: 0.15 });
    popF(S, this, c, "pareR", 1000, 320, (p) => fxRibbon(p, "PAROU!", "#f4cf3a", "#1f3f7a"), tPara, 540, 330, 0.66, { dur: 0.15, until: tMinas - 0.05 });
  },
});
// ================================================================ 29. "com dinheiro escondido DENTRO dos carros." Bricks burst out of a car on the carrier.
shot({
  name: "carros", set: "rua", light: "town", a: C(17, 0), b: C(18, 0), sun: { az: 150, el: 44 },
  cam(u) { const c = keyCam([{ t: 0, pos: [-80.2, 1.75, 5.9], look: [-83.4, 1.7, 0.3], fov: 50 }, { t: 2.6, pos: [-80.4, 1.73, 5.4], look: [-83.4, 1.72, 0.3], fov: 49 }], u); c.pos[1] += shake(u + this.a, tDentro17, 0.03, 0.3); return c; },
  act(S, c) {
    S.reset(); S.siren(c.t);
    const t = c.t;
    person(S, c, CAST.pol, { x: -82.2, y: 0, z: 2.5, expr: t < tDentro17 ? "suspicious" : "shock", arms: t < tDentro17 ? "pointL" : "shrug", pointAng: 0.5, swaps: [tEscondido, tDentro17] });
    for (let i = 0; i < 9; i++) {
      const k = (t - tDentro17 - i * 0.09) / 1.2; if (k < 0) continue;
      const a = i * 2.3, x = -83.6 + Math.cos(a) * 1.1 * k, y = 2.0 + 2.2 * k - 1.9 * k * k, z = 0.9 + 1.1 * k + Math.sin(a) * 0.3 * k;
      if (i % 2) brick(S, "fly" + i, x, y, z, 0.5, k * 4 + i); else held(S, "note" + i, 640, 300, (p) => fxNota50(p), x, y, z, 0.55, k * 5 + i);
    }
    popF(S, this, c, "dinStamp", 760, 380, (p) => fxBigStamp(p, "DINHEIRO!", "#d42a2a", "#fbf6ea"), tDentro17, 540, 330, 0.72, { slam: true, dur: 0.15, rot: -0.07 });
  },
});
// ================================================================ 30. "Começam as prisões." The gang behind bars.
shot({
  name: "prisoes", set: "sub", light: "room", a: C(18, 0), b: C(19, 0), sun: { az: 170, el: 55 },
  cam(u) { const c = keyCam([{ t: 0, pos: [-24.0, 1.45, 2.6], look: [-24.0, 1.3, -2.4], fov: 50 }, { t: 1.5, pos: [-24.0, 1.45, 2.4], look: [-24.0, 1.31, -2.4], fov: 49 }], u); c.pos[0] += shake(u + this.a, tPrisoes, 0.03, 0.3); return c; },
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.cav1, { x: -24.95, y: 0, z: -2.5, expr: t < tPrisoes ? "nervous" : "sad", arms: "hips", swaps: [tPrisoes] });
    person(S, c, CAST.chefe, { x: -24.0, y: 0, z: -2.7, expr: t < tPrisoes ? "nervous" : "angry", arms: "cross", swaps: [tPrisoes] });
    person(S, c, CAST.cav2, { x: -23.05, y: 0, z: -2.5, expr: t < tPrisoes ? "confused" : "sad", arms: "shrug", swaps: [tPrisoes] });
    popF(S, this, c, "grades", 640, 900, (p) => fxGrades(p), tPrisoes, 540, 900, 1.02, { slam: true, dur: 0.16, d: 1.0 });
    popF(S, this, c, "presos", 760, 380, (p) => fxBigStamp(p, "PRESOS!", "#d42a2a", "#fbf6ea"), tPrisoes + 0.12, 540, 330, 0.7, { slam: true, dur: 0.15, rot: 0.06, d: 0.9 });
  },
});
// ================================================================ 31. "Mas a maior parte do dinheiro..." The empty vault, slowly.
shot({
  name: "vazio", set: "sub", light: "vault", a: C(19, 0), b: C(19, 1), sun: { az: 160, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [27.0, 2.3, 3.7], look: [23.6, 0.95, -1.8], fov: 54 }, { t: 1.8, pos: [26.6, 2.2, 3.2], look: [23.6, 0.95, -1.8], fov: 53 }], u),
  act(S, c) {
    S.reset(); S.vault({ full: false });
    popF(S, this, c, "vazioQ", 220, 300, (p) => fxQ(p, "#f4cf3a"), tDinheiro19, 540, 520, 0.22, { dur: 0.14 });
  },
});
// ================================================================ 32. "NUNCA apareceu." Closer on the empty shelves; the stamp.
shot({
  name: "nunca", set: "sub", light: "vault", a: C(19, 1), b: C(20, 0), sun: { az: 160, el: 60 },
  cam(u) { const c = keyCam([{ t: 0, pos: [25.4, 1.5, 2.2], look: [27.6, 1.4, -1.4], fov: 46 }, { t: 1.4, pos: [25.3, 1.5, 1.9], look: [27.6, 1.42, -1.4], fov: 45 }], u); c.pos[1] += shake(u + this.a, tNunca, 0.03, 0.3); return c; },
  act(S, c) {
    S.reset(); S.vault({ full: false });
    popF(S, this, c, "nuncaStamp", 760, 380, (p) => fxStamp2(p, "NUNCA", "APARECEU", "#d42a2a", "#fbf6ea"), tNunca, 540, 760, 0.84, { slam: true, dur: 0.16, rot: -0.08 });
  },
});
// ================================================================ 33. "E você: desconfiaria da loja de grama? Comenta aí." The shopkeeper at his door (back to the hook).
shot({
  name: "voce", set: "rua", light: "town", a: C(20, 0), b: DURATION, sun: { az: 185, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [12.85, 1.7, -0.85], look: [12.75, 2.05, -5.0], fov: 50 }, { t: 3.3, pos: [12.84, 1.69, -1.25], look: [12.75, 2.07, -5.0], fov: 49 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.chefe, { x: 12.75, y: 0.14, z: -4.75, expr: t < tDesconfiaria ? "smile" : t < tComenta ? "sly" : "wink", arms: t < tDesconfiaria ? "pointL" : t < tComenta ? "hips" : "wave2", pointAng: -0.4, armK: t * 7, swaps: [tVoce20, tDesconfiaria, tComenta] });
    popF(S, this, c, "desconfiaria", 700, 320, (p) => fxComment(p, "DESCONFIARIA?", "COMENTA AÍ"), tVoce20 + 0.1, 540, 720, 0.78, { dur: 0.16 });
  },
});

// ---------------- sound cues ----------------
export const CUES = {
  psiu: 0.1, tunel: tTunel, cofre0: tCofre0, banco0: tBanco0, levaram: tLevaram, toneladas: tToneladas, disfarce: tDisfarce, melhor: tMelhor,
  fortaleza: tFortaleza, y2005: t2005, alugada: tAlugada, vira: tVira, grama3: tGrama3, desconfia: tDesconfia, dentro5: tDentro5, cavam: tCavam,
  tres5: tTres5, meses: tMeses, oitenta: tOitenta, luz: tLuz, vent: tVent, imagina: tImagina, voce7: tVoce7, ah: tAh, espera8: tEspera8, piora: tPiora,
  sabado: tSabado, furam: tFuram, chao: tChao, pilhas: tPilhas, cinquenta: tCinquenta, cento: tCento, milhoes: tMilhoes, alarme: tAlarme, nao12: tNao12,
  adivinha: tAdivinha, percebeu: tPercebeu, segunda: tSegunda, maior14: tMaior14, brasil: tBrasil, detalhe: tDetalhe, atencao: tAtencao,
  quatro: tQuatro, policia: tPolicia, para: tPara, minas: tMinas, dentro17: tDentro17, prisoes: tPrisoes, dinheiro19: tDinheiro19, nunca: tNunca,
  voce20: tVoce20, comenta: tComenta,
  cuts: SHOTS.map((s) => s.a), sets: SHOTS.map((s) => s.set), names: SHOTS.map((s) => s.name),
  starts: Object.fromEntries(SHOTS.map((s) => [s.name, s.a])),
};

// ---------------- timeline helpers ----------------
for (const s of SHOTS) { s.fa = Math.round(s.a * FPS); s.fb = Math.min(TOTAL, Math.round(s.b * FPS)); s.dur = s.b - s.a; }
SHOTS[SHOTS.length - 1].fb = TOTAL;
// a 3-frame dissolve where the place changes (a different set, or another room of the underground set)
const place = (s) => (s.set === "sub" ? "sub" + Math.round(s.cam(0).pos[0] / 24) : s.set === "rua" && s.cam(0).pos[0] < -55 ? "estrada" : s.set);
SHOTS.forEach((s, i) => { if (i > 0 && s.xf === undefined && place(SHOTS[i - 1]) !== place(s)) s.xf = 3; });
export const FLASH_AT = tTunel;
export const shotAt = (f) => SHOTS.find((s) => f >= s.fa && f < s.fb) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f) => {
  const s = shotAt(f), i = SHOTS.indexOf(s);
  if (s.xf && i > 0 && f < s.fa + s.xf) return [{ shot: SHOTS[i - 1], alpha: 1 }, { shot: s, alpha: (f - s.fa + 1) / (s.xf + 1) }];
  return [{ shot: s, alpha: 1 }];
};
/** short white flashes: TÚNEL, the floor breaking, DINHEIRO */
const FLASHES = [[tTunel + 0.02, 0.35], [tFuram + 0.02, 0.3], [tDentro17 + 0.02, 0.3]];
export const flashAt = (f) => { let v = 0; for (const [t0, a] of FLASHES) { const d = f - Math.round(t0 * FPS); if (d >= 0 && d < 4) v = Math.max(v, a * [1, 0.58, 0.29, 0.11][d]); } return v; };
export { V, LINES, W, keyCam, inFront };
