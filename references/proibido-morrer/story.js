// Shot plan for "Proibido morrer" (Biritiba Mirim, 2005), timed to timing.js (narration 68.2 s, 19 lines). Lines: 0 hook (a town
// in SP tried to ban dying), 1 and the reason made sense, 2 2005, Biritiba Mirim, near the capital, 3 the mayor sends the council
// a bill: dying is forbidden, 4 imagine reading it in the paper, 5 it even said: take care of your health, so as not to die,
// 6 the catch, 7 the cemetery was full, no room left, 8 a new one? not allowed either, 9 most of the town is a water-source area
// for Greater São Paulo, 10 the environmental rules blocked a new cemetery, 11 so: no place to bury, better nobody dies,
// 12 did anyone take it seriously?, 13 no: it was a protest, 14 and it worked: the story went round the world, 15 it never became
// law, and nobody stopped dying, 16 two years later the state paid for a new cemetery, 17 death wasn't banned, but the message
// got through, 18 would you obey this law? comment.
// Places: cidade (the square, the street and the church, the cemetery gate, the rows, the drawer wall, the empty field),
// interior (the mayor's office x 0, the council chamber x 24), mesa (the desk from above: the bill, the water map, the rule).
import * as THREE from "three";
import { DURATION, PHRASES } from "./timing.js";
import { fxBigStamp, fxStamp2, fxRibbon, fxQ, fxSpark, fxShh, fxYear, fxTitle, fxComment, fxSweat, fxBulb, fxHeart, fxLock, fxCheck,
  fxMagnifier, fxMapaSP, fxProjeto, fxJornalPM, fxSaude, fxVagas, fxManancial, fxRegraCem, fxGlobe, fxNewsEN, fxSacoRS, fxRecado, fxFlagBR } from "./src/toonx.js";
import { lidAt } from "./cast.js";
import { FLAG, FLAG2 } from "./world.js";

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
const spark = (S, c, t0, P, size = 0.3) => { const k = (c.t - t0) / 0.55; if (k > 0 && k < 1) S.cast.fx({ key: "spark" + Math.round(k * 14), cw: 200, ch: 200, draw: (p) => fxSpark(p, Math.sin(k * Math.PI)), x: P[0], y: P[1], z: P[2], w: size, h: size }); };
/** sweat drops sliding off a face at (x, y, z) */
const sweat = (S, c, key, x, y, z, sz = 0.05) => {
  for (const [i, s] of [[0, -1], [1, 1]]) { const k = (c.t * 1.4 + i * 0.5) % 1;
    S.cast.fx({ key: key + i, cw: 120, ch: 180, draw: (p) => fxSweat(p), x: x + s * 0.17, y: y + 0.08 - 0.2 * k, z: z + 0.15, w: sz, h: sz * 1.5 }); }
};

// ---------------- cast (nobody in particular) ----------------
const CAST = {
  // the mayor: stout, navy suit, red tie, moustache
  pref: { o: { jacket: "#2f3a4f", pants: "#2f3a4f", boots: "#1e1e22", hat: "hair", hair: "#3a3436", skin: "#c99067", moustache: "#2a2220", tie: "#c8392f", build: "stout" }, seed: 701 },
  // the gravedigger: cap, blue overalls
  cov: { o: { jacket: "#4a6a8a", pants: "#3a4a5a", boots: "#5a3a22", hat: "cap", cap: "#6a5a3a", hair: "#2a2220", skin: "#a06a46", moustache: "#2a2220" }, seed: 713 },
  // townsfolk
  seu: { o: { jacket: "#c9b48a", pants: "#5a4a3a", boots: "#3a2a1e", hat: "cap", cap: "#3a5a3a", hair: "#d8d4cc", skin: "#e0b08a", moustache: "#d8d4cc" }, seed: 721 },
  dona: { o: { jacket: "#e88aa0", pants: "#3a3340", boots: "#5a3a2a", hat: "long", hair: "#2a1a13", dress: "#d9607a", skin: "#a06a46", hoops: "#e6c35a", lashes: true }, seed: 731 },
  moco: { o: { jacket: "#3a8fd8", pants: "#2a2a34", boots: "#1e1e22", hat: "hair", hair: "#1e1410", skin: "#8d5a3b" }, seed: 741 },
  moca: { o: { jacket: "#f4cf3a", pants: "#3a3340", boots: "#5a3a2a", hat: "long", hair: "#6a3a1e", dress: "#2fa35a", skin: "#e8b898", lashes: true }, seed: 751 },
  // the councillors
  ver: (i) => ({ o: { jacket: ["#e9e2d0", "#4a4f5e", "#6a5a4a"][i], pants: "#3a3a44", boots: "#1e1e22", hat: i === 1 ? "bowler" : "hair", hatCol: "#2b2731", hair: ["#2b1d16", "#1e1410", "#8a8a8a"][i],
    skin: ["#b07a52", "#8d5a3b", "#e0b08a"][i], tie: ["#1f3f7a", "#8a2a2a", "#2a6a3a"][i], moustache: i === 2 ? "#8a8a8a" : undefined, build: i === 1 ? "stout" : undefined }, seed: 760 + i * 9 }),
};
export { CAST, person };

// ---------------- word times ----------------
const tCidade0 = R(0, "cidade"), tProibir0 = R(0, "proibir"), tMorrer0 = R(0, "morrer");
const tPior = R(1, "pior"), tMotivo = R(1, "motivo"), tTodo = R(1, "todo");
const t2005 = R(2, "2005"), tBiritiba = R(2, "biritiba"), tPertinho = R(2, "pertinho");
const tPrefeito = R(3, "prefeito"), tCamara = R(3, "camara"), tProjeto3 = R(3, "projeto"), tProibido3 = R(3, "proibido");
const tImagina = R(4, "imagina"), tJornal = R(4, "jornal"), tIsso = R(4, "isso");
const tInstrucao = R(5, "instrucao"), tPovo = R(5, "povo"), tSaude = R(5, "saude"), tFalecer = R(5, "falecer");
const tDetalhe = R(6, "detalhe");
const tCemiterio7 = R(7, "cemiterio"), tLotado = R(7, "lotado"), tCabia = R(7, "cabia"), tNinguem7 = R(7, "ninguem");
const tNovo8 = R(8, "novo"), tPodia = R(8, "podia");
const tMaior = R(9, "maior"), tManancial = R(9, "manancial"), tAgua = R(9, "agua"), tGrande = R(9, "grande");
const tRegras = R(10, "regras"), tTravavam = R(10, "travavam"), tNovo10 = R(10, "novo");
const tSeja11 = R(11, "seja"), tEnterrar = R(11, "enterrar"), tMelhor = R(11, "melhor"), tMorrer11 = R(11, "morrer");
const tEspera12 = R(12, "espera"), tSerio = R(12, "serio");
const tNao13 = R(13, "nao"), tProtesto = R(13, "protesto"), tAtencao = R(13, "atencao");
const tChamou = R(14, "chamou"), tHistoria = R(14, "historia"), tMundo = R(14, "mundo");
const tNunca = R(15, "nunca"), tLei15 = R(15, "lei"), tClaro = R(15, "claro"), tParou = R(15, "parou");
const tDois = R(16, "dois"), tDinheiro = R(16, "dinheiro"), tEstado = R(16, "estado"), tNovo16 = R(16, "novo");
const tMorte = R(17, "morte"), tProibida = R(17, "proibida"), tRecado = R(17, "recado"), tChegou = R(17, "chegou");
const tVoce = R(18, "voce"), tObedeceria = R(18, "obedeceria"), tLei18 = R(18, "lei"), tComenta = R(18, "comenta");

export const SHOTS = [];
const shot = (o) => { o.id = SHOTS.length + 1; o.dof ??= () => ({ cInf: 3 }); SHOTS.push(o); return o; };
const MP = [-6, 0.006, 7.2];        // the mayor in the square (hook and end), the street and the houses behind him
const GATE = [32, 0.0, -0.9];       // the mayor in front of the cemetery gate
const BRFLAG = (S, c, key, F) => S.cast.fx({ key: key + (Math.round(c.t * 8) % 40), cw: 450, ch: 320, draw: (p) => fxFlagBR(p, c.t * 2.5), x: F.x, y: F.y, z: F.z, w: F.w, h: F.h, face: 0, kind: "lit" });

// ================================================================ 1. HOOK A: "Espera." The mayor whispers (close, moving).
shot({
  name: "hookA", set: "cidade", light: "townG", a: 0, b: C(0, 1), sun: { az: 215, el: 24 },
  cam: (u) => keyCam([{ t: 0, pos: [-5.72, 1.5, 9.35], look: [-6, 1.42, 7.2], fov: 36, roll: 0.02 }, { t: 1.2, pos: [-5.78, 1.5, 9.2], look: [-6, 1.44, 7.2], fov: 35 }], u),
  act(S, c) {
    S.reset();
    person(S, c, CAST.pref, { x: MP[0], y: MP[1], z: MP[2], expr: "sly", arms: "whisperL" });
    popF(S, this, c, "psiu", 500, 300, (p) => fxShh(p), 0.1, 790, 470, 0.42, { dur: 0.14 });
  },
});
// ================================================================ 2. HOOK B: "Uma cidade de São Paulo tentou PROIBIR morrer." Whip to the cemetery gate; the stamp.
shot({
  name: "hookB", set: "cidade", light: "townG", a: C(0, 1), b: C(1, 0), sun: { az: 200, el: 22 },
  cam(u) {
    const c = keyCam([{ t: 0, pos: [33.6, 1.5, 4.4], look: [35.5, 1.7, -3.0], fov: 46, roll: -0.05 }, { t: 0.28, pos: [32.3, 1.3, 5.4], look: [32, 1.95, -3.0], fov: 46 }, { t: 3.6, pos: [32.25, 1.3, 4.7], look: [32, 1.95, -3.0], fov: 45 }], u);
    c.pos[1] += shake(u + this.a, tProibir0, 0.04, 0.3); return c;
  },
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.pref, { x: GATE[0], y: GATE[1], z: GATE[2], expr: t < tProibir0 ? "smug" : t < tMorrer0 ? "stern" : "angry", arms: t < tProibir0 ? "hips" : "pointL", pointAng: 0.5, swaps: [tCidade0, tProibir0, tMorrer0] });
    popF(S, this, c, "proibStamp", 760, 380, (p) => fxStamp2(p, "PROIBIDO", "MORRER!", "#d42a2a", "#fbf6ea"), tProibir0, 540, 340, 0.8, { slam: true, dur: 0.16, rot: -0.08 });
  },
});
// ================================================================ 3. "E o pior: o motivo fazia TODO sentido." Closer on the mayor at the gate.
shot({
  name: "pior", set: "cidade", light: "townG", a: C(1, 0), b: C(2, 0), sun: { az: 200, el: 22 },
  cam: (u) => keyCam([{ t: 0, pos: [32.5, 1.62, 1.3], look: [32, 1.3, -0.9], fov: 40 }, { t: 3.5, pos: [32.46, 1.62, 1.05], look: [32, 1.32, -0.9], fov: 39 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.pref, { x: GATE[0], y: GATE[1], z: GATE[2], expr: t < tTodo ? "suspicious" : "proud", arms: t < tTodo ? "cross" : "pointL", pointAng: -1.2, swaps: [tPior, tMotivo, tTodo] });
    popF(S, this, c, "piorQ", 220, 300, (p) => fxQ(p, "#f4cf3a"), tPior, 820, 420, 0.22, { dur: 0.14, until: tTodo - 0.05 });
    popF(S, this, c, "sentidoT", 900, 300, (p) => fxTitle(p, "O MOTIVO", "FAZ SENTIDO"), tTodo, 540, 330, 0.82, { dur: 0.15 });
  },
});
// ================================================================ 4. "2005." The town from above the square: the street, the houses, the church.
shot({
  name: "y2005", set: "cidade", light: "town", a: C(2, 0), b: C(2, 1), sun: { az: 150, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [9, 2.5, 0.6], look: [-24, 4.6, -4.6], fov: 52 }, { t: 1.4, pos: [8.2, 2.45, 0.5], look: [-24, 4.6, -4.6], fov: 51 }], u),
  act(S, c) {
    S.reset();
    person(S, c, CAST.dona, { x: 0.5, y: 0, z: 0.9, expr: "smile", arms: "hips" });
    person(S, c, CAST.seu, { x: -6, y: 0.14, z: -4.4, expr: "neutral", arms: "cross" });
    popF(S, this, c, "y2005", 600, 300, (p) => fxYear(p, 2005), t2005, 540, 420, 0.62, { dur: 0.15 });
  },
});
// ================================================================ 5. "Biritiba Mirim, uma cidadezinha pertinho da capital." The church, then the map.
shot({
  name: "biritiba", set: "cidade", light: "town", a: C(2, 1), b: C(3, 0), sun: { az: 150, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [-21.2, 2.2, 8.5], look: [-22, 6.5, -10], fov: 50 }, { t: 3.4, pos: [-21.4, 1.9, 6.6], look: [-22, 6.8, -10], fov: 49 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.moca, { x: -19.6, y: 0.14, z: -4.4, expr: "smile", arms: "wave2", armK: t * 6 });
    person(S, c, CAST.moco, { x: -24.3, y: 0.14, z: -4.9, expr: "grin", arms: "hips" });
    popF(S, this, c, "bmT", 900, 300, (p) => fxTitle(p, "BIRITIBA MIRIM", "SÃO PAULO"), tBiritiba, 540, 330, 0.84, { dur: 0.15, until: tPertinho - 0.05 });
    const km = Math.round(clamp01((t - (tPertinho + 0.1)) / 0.8) * 12) / 12;
    popF(S, this, c, "mapa" + km, 720, 560, (p) => fxMapaSP(p, km), tPertinho, 540, 1040, 0.86, { dur: 0.16 });
  },
});
// ================================================================ 6. "O prefeito manda pra Câmara um projeto de lei:" The mayor at his desk.
shot({
  name: "prefeito", set: "interior", light: "room", a: C(3, 0), b: C(3, 1), sun: { az: 150, el: 48 },
  cam: (u) => keyCam([{ t: 0, pos: [0.15, 1.42, 0.5], look: [0.0, 1.08, -3.35], fov: 42 }, { t: 2.6, pos: [0.1, 1.42, 0.05], look: [0.0, 1.1, -3.35], fov: 41 }], u),
  act(S, c) {
    const t = c.t;
    person(S, c, CAST.pref, { x: 0, y: 0.6, z: -3.35, mode: "sit", expr: t < tCamara ? "smug" : "sly", arms: t < tProjeto3 ? "cross" : "pointL", pointAng: -0.4, swaps: [tPrefeito, tCamara, tProjeto3] });
    popF(S, this, c, "projP", 720, 960, (p) => fxProjeto(p, 0), tProjeto3, 790, 1180, 0.34, { dur: 0.16, rot: 0.06 });
    BRFLAG(S, c, "brflagO", FLAG);
  },
});
// ================================================================ 7. "fica PROIBIDO morrer." The bill on the desk; the stamp.
shot({
  name: "proibido", set: "mesa", light: "room", a: C(3, 1), b: C(4, 0), sun: { az: 140, el: 60 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0.0, 1.78, 0.56], look: [0, 0, 0.2], fov: 45 }, { t: 2.2, pos: [0.0, 1.62, 0.53], look: [0, 0, 0.2], fov: 44 }], u); c.pos[1] += shake(u + this.a, tProibido3, 0.02, 0.3); return c; },
  act(S, c) {
    const t = c.t, k = easeOut((t - (this.a + 0.04)) / 0.4);
    const kl = Math.round(clamp01(0.3 + (t - this.a) / 1.1) * 7) / 7;
    flat(S, "proj" + kl, 720, 960, (p) => fxProjeto(p, kl), 0.0, 0.012, -0.9 + 0.9 * k, 0.62, 0.827, 0.15 * (1 - k) - 0.03);
    popF(S, this, c, "proibStamp2", 760, 380, (p) => fxStamp2(p, "PROIBIDO", "MORRER!", "#d42a2a", "#fbf6ea"), tProibido3, 540, 820, 0.86, { d: 0.7, slam: true, dur: 0.16, rot: -0.1 });
  },
});
// ================================================================ 8. "Imagina você abrindo o jornal e lendo isso." A man on a bench opens the paper.
shot({
  name: "jornal", set: "cidade", light: "town", a: C(4, 0), b: C(5, 0), sun: { az: 160, el: 46 },
  cam: (u) => keyCam([{ t: 0, pos: [-9.35, 1.22, 11.3], look: [-9.5, 1.0, 8.9], fov: 42 }, { t: 2.6, pos: [-9.38, 1.2, 11.0], look: [-9.5, 1.02, 8.9], fov: 41 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.seu, { x: -9.5, y: 0.45, z: 8.95, mode: "sit", expr: t < tIsso ? "neutral" : "shock", arms: "hips", swaps: [tJornal, tIsso] });
    popF(S, this, c, "jornalPM", 720, 960, (p) => fxJornalPM(p), tJornal, 540, 1330, 0.62, { d: 1.0, dur: 0.18, rot: -0.04 });
  },
});
// ================================================================ 9. "E tinha até instrução: o povo deveria cuidar da saúde..." The square does gymnastics.
shot({
  name: "saude", set: "cidade", light: "town", a: C(5, 0), b: C(5, 2), sun: { az: 160, el: 46 },
  cam: (u) => keyCam([{ t: 0, pos: [-5.6, 1.6, 14.6], look: [-6, 1.15, 8.0], fov: 46 }, { t: 3.4, pos: [-5.7, 1.55, 13.6], look: [-6, 1.15, 8.0], fov: 45 }], u),
  act(S, c) {
    S.reset();
    const t = c.t, go = t > tPovo;
    [[CAST.dona, -7.0, 8.0], [CAST.moco, -6.0, 7.4], [CAST.moca, -5.0, 8.0]].forEach(([P, x, z], i) =>
      person(S, c, P, { x, y: 0.006, z, expr: go ? ["grin", "proud", "smile"][i] : "neutral", arms: go ? (Math.floor(t * 2.6 + i) % 2 ? "cheer" : "hips") : "hips", armK: t * 6 + i, swaps: [tPovo, tSaude] }));
    popF(S, this, c, "saudeP", 600, 760, (p) => fxSaude(p), tInstrucao, 540, 360, 0.36, { dur: 0.16 });
    popF(S, this, c, "heart", 240, 200, (p) => fxHeart(p), tSaude, 840, 820, 0.2, { dur: 0.14 });
  },
});
// ================================================================ 10. "...pra não falecer." The old man, sweating, keeps going.
shot({
  name: "falecer", set: "cidade", light: "town", a: C(5, 2), b: C(6, 0), sun: { az: 160, el: 46 },
  cam: (u) => keyCam([{ t: 0, pos: [-2.15, 1.5, 10.0], look: [-2.4, 1.38, 7.6], fov: 38 }, { t: 1.4, pos: [-2.2, 1.5, 9.8], look: [-2.4, 1.4, 7.6], fov: 37 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.seu, { x: -2.4, y: 0.006, z: 7.6, expr: t < tFalecer ? "nervous" : "shock", arms: Math.floor(t * 3) % 2 ? "cheer" : "hips", armK: t * 7, swaps: [tFalecer] });
    sweat(S, c, "swF", -2.4, 1.55, 7.6);
    popF(S, this, c, "falecerT", 1000, 320, (p) => fxRibbon(p, "NÃO FALEÇA!", "#f4cf3a", "#8a1f1f"), tFalecer, 540, 340, 0.84, { dur: 0.15 });
  },
});
// ================================================================ 11. "Só que tem um detalhe." The gravedigger in the gateway.
shot({
  name: "detalhe", set: "cidade", light: "town", a: C(6, 0), b: C(7, 0), sun: { az: 200, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [32.9, 1.5, -0.6], look: [31.6, 1.34, -4.9], fov: 42 }, { t: 1.6, pos: [32.75, 1.5, -1.3], look: [31.6, 1.36, -4.9], fov: 41 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    S.shovel.position.set(31.05, 0.009, -5.1); S.shovel.rotation.set(0, 0, 0.18);
    person(S, c, CAST.cov, { x: 31.6, y: 0.009, z: -4.9, expr: t < tDetalhe ? "neutral" : "sly", arms: t < tDetalhe ? "cross" : "whisperL", swaps: [tDetalhe] });
    popF(S, this, c, "lupa", 400, 400, (p) => fxMagnifier(p), tDetalhe, 790, 640, 0.3, { dur: 0.15 });
  },
});
// ================================================================ 12. "O cemitério da cidade estava LOTADO." The rows from above the wall; the stamp.
shot({
  name: "lotado", set: "cidade", light: "town", a: C(7, 0), b: C(7, 1), sun: { az: 200, el: 40 },
  cam(u) { const c = keyCam([{ t: 0, pos: [32, 8.0, 1.5], look: [32, 0, -15], fov: 52 }, { t: 2.6, pos: [32, 7.2, 0.4], look: [32, 0, -15], fov: 50 }], u); c.pos[1] += shake(u + this.a, tLotado, 0.05, 0.3); return c; },
  act(S, c) {
    S.reset();
    popF(S, this, c, "lotadoStamp", 760, 380, (p) => fxBigStamp(p, "LOTADO!", "#d42a2a", "#fbf6ea"), tLotado, 540, 900, 0.86, { slam: true, dur: 0.16, rot: -0.08 });
  },
});
// ================================================================ 13. "Não cabia mais ninguém." The gravedigger at the full drawer wall.
shot({
  name: "naocabia", set: "cidade", light: "town", a: C(7, 1), b: C(8, 0), sun: { az: 200, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [32.45, 1.5, -21.7], look: [32, 1.5, -25.4], fov: 44 }, { t: 1.4, pos: [32.4, 1.5, -22.0], look: [32, 1.52, -25.4], fov: 43 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    S.shovel.position.set(33.0, 0.009, -25.5); S.shovel.rotation.set(0, 0, -0.2);
    person(S, c, CAST.cov, { x: 32, y: 0.009, z: -25.3, expr: t < tCabia ? "sad" : "confused", arms: "shrug", swaps: [tCabia, tNinguem7] });
    popF(S, this, c, "vagas", 640, 360, (p) => fxVagas(p), tCabia, 540, 400, 0.62, { dur: 0.18 });
  },
});
// ================================================================ 14. "E fazer um novo?" The mayor at the empty field.
shot({
  name: "novo", set: "cidade", light: "town", a: C(8, 0), b: C(8, 1), sun: { az: 120, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [-51.0, 1.62, -0.4], look: [-52.3, 1.36, -6.0], fov: 46 }, { t: 1.4, pos: [-51.1, 1.62, -0.7], look: [-52.3, 1.38, -6.0], fov: 45 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.pref, { x: -52, y: 0.14, z: -4.5, expr: t < tNovo8 ? "confused" : "smile", arms: "pointL", pointAng: -0.35, swaps: [tNovo8] });
    popF(S, this, c, "novoT", 900, 300, (p) => fxTitle(p, "CEMITÉRIO", "NOVO?"), tNovo8 - 0.25, 540, 330, 0.8, { dur: 0.15 });
  },
});
// ================================================================ 15. "Também não podia." Same place: NÃO PODE.
shot({
  name: "naopodia", set: "cidade", light: "town", a: C(8, 1), b: C(9, 0), sun: { az: 120, el: 44 },
  cam(u) { const c = keyCam([{ t: 0, pos: [-51.55, 1.64, -2.3], look: [-52, 1.5, -4.5], fov: 40 }, { t: 1.3, pos: [-51.6, 1.64, -2.5], look: [-52, 1.52, -4.5], fov: 39 }], u); c.pos[1] += shake(u + this.a, tPodia, 0.03, 0.3); return c; },
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.pref, { x: -52, y: 0.14, z: -4.5, expr: t < tPodia ? "nervous" : "shock", arms: t < tPodia ? "hips" : "shrug", swaps: [tPodia] });
    popF(S, this, c, "naoPode", 760, 380, (p) => fxStamp2(p, "NÃO", "PODE!", "#d42a2a", "#fbf6ea"), tPodia, 540, 1360, 0.7, { slam: true, dur: 0.16, rot: 0.07 });
  },
});
// ================================================================ 16. "A maior parte da cidade é área de MANANCIAL:" The map floods blue.
shot({
  name: "manancial", set: "mesa", light: "room", a: C(9, 0), b: C(9, 1), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 1.78, 0.56], look: [0, 0, 0.2], fov: 45 }, { t: 2.8, pos: [0.0, 1.64, 0.54], look: [0, 0, 0.2], fov: 44 }], u),
  act(S, c) {
    const t = c.t, k = easeOut((t - (this.a + 0.04)) / 0.4);
    const kf = Math.round(clamp01((t - tMaior) / (tManancial - tMaior + 0.2)) * 12) / 12;
    flat(S, "man" + kf, 720, 960, (p) => fxManancial(p, kf, 0), 0.0, 0.012, -0.9 + 0.9 * k, 0.62, 0.827, 0.12 * (1 - k) + 0.02);
  },
});
// ================================================================ 17. "protege a água que abastece a Grande São Paulo." Closer: the water runs to the capital.
shot({
  name: "agua", set: "mesa", light: "room", a: C(9, 1), b: C(10, 0), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 1.66, 0.58], look: [0, 0, 0.22], fov: 44 }, { t: 2.4, pos: [0.0, 1.56, 0.57], look: [0, 0, 0.22], fov: 43 }], u),
  act(S, c) {
    const t = c.t, ka = Math.round(clamp01((t - tAgua) / 1.2) * 16) / 16, kd = ka >= 1 ? Math.round(((t * 1.2) % 1) * 10) / 10 : 0;
    flat(S, "man1_" + ka + "_" + kd, 720, 960, (p) => fxManancial(p, 1, ka >= 1 ? 1 + kd * 0.0001 : ka), 0.0, 0.012, 0.0, 0.62, 0.827, 0.02);
  },
});
// ================================================================ 18. "E as regras ambientais travavam cemitério novo ali." The rule; the padlock.
shot({
  name: "regras", set: "mesa", light: "room", a: C(10, 0), b: C(11, 0), sun: { az: 140, el: 60 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0.0, 1.78, 0.56], look: [0, 0, 0.2], fov: 45 }, { t: 3.0, pos: [0.0, 1.62, 0.53], look: [0, 0, 0.2], fov: 44 }], u); c.pos[1] += shake(u + this.a, tTravavam, 0.02, 0.3); return c; },
  act(S, c) {
    const t = c.t, k = easeOut((t - (this.a + 0.04)) / 0.4);
    const kx = Math.round(clamp01((t - tNovo10) / 0.6) * 10) / 10;
    flat(S, "regra" + kx, 720, 960, (p) => fxRegraCem(p, kx), 0.0, 0.012, -0.9 + 0.9 * k, 0.62, 0.827, 0.15 * (1 - k) - 0.03);
    popF(S, this, c, "cadeado", 300, 360, (p) => fxLock(p), tTravavam, 840, 1000, 0.24, { d: 0.7, slam: true, dur: 0.16, rot: 0.1 });
  },
});
// ================================================================ 19. "Ou seja: se não tem onde enterrar..." The mayor has an idea.
shot({
  name: "ideia", set: "interior", light: "room", a: C(11, 0), b: C(11, 2), sun: { az: 150, el: 48 },
  cam: (u) => keyCam([{ t: 0, pos: [0.2, 1.4, -0.6], look: [0.0, 1.22, -3.35], fov: 40 }, { t: 2.2, pos: [0.15, 1.4, -0.95], look: [0.0, 1.24, -3.35], fov: 39 }], u),
  act(S, c) {
    const t = c.t;
    person(S, c, CAST.pref, { x: 0, y: 0.6, z: -3.35, mode: "sit", expr: t < tEnterrar ? "confused" : "sly", arms: t < tEnterrar ? "cross" : "raiseL", swaps: [tSeja11, tEnterrar] });
    popF(S, this, c, "bulb" + (t > tEnterrar + 0.2 ? 1 : 0), 300, 300, (p) => fxBulb(p, t > tEnterrar + 0.2 ? 1 : 0), tEnterrar, 780, 520, 0.3, { dur: 0.15 });
  },
});
// ================================================================ 20. "...melhor ninguém morrer." The idea: PROIBIDO MORRER.
shot({
  name: "melhor", set: "interior", light: "room", a: C(11, 2), b: C(12, 0), sun: { az: 150, el: 48 },
  cam(u) { const c = keyCam([{ t: 0, pos: [-0.15, 1.38, -1.2], look: [0.0, 1.24, -3.35], fov: 40 }, { t: 1.3, pos: [-0.12, 1.38, -1.4], look: [0.0, 1.26, -3.35], fov: 39 }], u); c.pos[1] += shake(u + this.a, tMorrer11, 0.03, 0.3); return c; },
  act(S, c) {
    const t = c.t;
    person(S, c, CAST.pref, { x: 0, y: 0.6, z: -3.35, mode: "sit", expr: t < tMorrer11 ? "grin" : "proud", arms: "pointL", pointAng: -0.3, swaps: [tMelhor, tMorrer11] });
    popF(S, this, c, "proibStamp3", 760, 380, (p) => fxStamp2(p, "PROIBIDO", "MORRER!", "#d42a2a", "#fbf6ea"), tMorrer11 - 0.2, 540, 1240, 0.78, { slam: true, dur: 0.16, rot: 0.06 });
  },
});
// ================================================================ 21. "Mas espera: alguém levou isso a sério?" The council looks at each other.
shot({
  name: "serio", set: "interior", light: "room", a: C(12, 0), b: C(13, 0), sun: { az: 150, el: 48 },
  cam: (u) => keyCam([{ t: 0, pos: [24.05, 1.5, 1.95], look: [24, 1.3, -3.4], fov: 42 }, { t: 2.3, pos: [24.04, 1.5, 1.55], look: [24, 1.32, -3.4], fov: 41 }], u),
  act(S, c) {
    const t = c.t;
    [0, 1, 2].forEach((i) => person(S, c, CAST.ver(i), { x: [23.25, 24, 24.75][i], y: 0.6, z: -3.35, mode: "sit", expr: t < tSerio ? ["suspicious", "bored", "suspicious"][i] : ["confused", "suspicious", "confused"][i],
      arms: i === 1 ? "cross" : t < tSerio ? "cross" : "shrug", swaps: [tEspera12, tSerio] }));
    popF(S, this, c, "serioQ", 220, 300, (p) => fxQ(p, "#f4cf3a"), tSerio, 540, 640, 0.16, { dur: 0.14 });
    BRFLAG(S, c, "brflagC", FLAG2);
  },
});
// ================================================================ 22. "Não!" The council bursts out laughing.
shot({
  name: "nao", set: "interior", light: "room", a: C(13, 0), b: C(13, 1), sun: { az: 150, el: 48 },
  cam: (u) => keyCam([{ t: 0, pos: [24.0, 1.42, -0.9], look: [24, 1.24, -3.35], fov: 42 }, { t: 0.9, pos: [24.0, 1.42, -1.05], look: [24, 1.25, -3.35], fov: 41 }], u),
  act(S, c) {
    person(S, c, CAST.ver(1), { x: 24, y: 0.6, z: -3.35, mode: "sit", expr: "laugh", arms: "hips", swaps: [tNao13] });
    popF(S, this, c, "naoStamp", 760, 380, (p) => fxBigStamp(p, "NÃO!", "#d42a2a", "#fbf6ea"), tNao13, 540, 380, 0.6, { slam: true, dur: 0.14, rot: -0.06 });
  },
});
// ================================================================ 23. "Era um PROTESTO, pra chamar atenção." The mayor on a crate in front of the church.
shot({
  name: "protesto", set: "cidade", light: "town", a: C(13, 1), b: C(14, 0), sun: { az: 150, el: 44 },
  cam(u) { const c = keyCam([{ t: 0, pos: [-21.6, 1.45, -1.3], look: [-22, 1.95, -4.6], fov: 46 }, { t: 2.3, pos: [-21.64, 1.45, -1.65], look: [-22, 1.98, -4.6], fov: 45 }], u); c.pos[1] += shake(u + this.a, tProtesto, 0.03, 0.3); return c; },
  act(S, c) {
    S.reset(); S.crate.visible = true;
    const t = c.t;
    person(S, c, CAST.pref, { x: -22, y: 0.65, z: -4.6, expr: t < tProtesto ? "shout" : "angry", arms: t < tAtencao ? "cheer" : "pointL", armK: t * 8, pointAng: -0.6, swaps: [tProtesto, tAtencao] });
    popF(S, this, c, "protestoStamp", 760, 380, (p) => fxBigStamp(p, "PROTESTO!", "#d42a2a", "#fbf6ea"), tProtesto, 540, 330, 0.82, { slam: true, dur: 0.16, rot: -0.07 });
  },
});
// ================================================================ 24. "E chamou: a história rodou o mundo." Papers spin in; the globe.
shot({
  name: "mundo", set: "mesa", light: "room", a: C(14, 0), b: C(15, 0), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 1.78, 0.56], look: [0, 0, 0.2], fov: 45 }, { t: 2.6, pos: [0.0, 1.68, 0.55], look: [0, 0, 0.2], fov: 44 }], u),
  act(S, c) {
    const t = c.t;
    flat(S, "jornalFlat", 720, 960, (p) => fxJornalPM(p), -0.05, 0.012, -0.05, 0.6, 0.8, 0.08);
    const spin = (t0) => ({ dur: 0.3, rot: -Math.PI * 2 * (1 - easeOut((t - t0) / 0.3)) + 0.1 });
    popF(S, this, c, "newsEN0", 600, 780, (p) => fxNewsEN(p, 0), tChamou, 330, 700, 0.5, { d: 0.8, ...spin(tChamou) });
    popF(S, this, c, "newsEN1", 600, 780, (p) => fxNewsEN(p, 1), tHistoria, 760, 1080, 0.46, { d: 0.75, ...spin(tHistoria) });
    popF(S, this, c, "globe" + (Math.round(t * 10) % 80), 560, 560, (p) => fxGlobe(p, t), tMundo, 800, 360, 0.36, { d: 0.7, dur: 0.16 });
  },
});
// ================================================================ 25. "O projeto nunca virou lei." The bill: NUNCA VIROU LEI.
shot({
  name: "naolei", set: "mesa", light: "room", a: C(15, 0), b: C(15, 1), sun: { az: 140, el: 60 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0.0, 1.7, 0.55], look: [0, 0, 0.2], fov: 45 }, { t: 1.8, pos: [0.0, 1.58, 0.53], look: [0, 0, 0.2], fov: 44 }], u); c.pos[1] += shake(u + this.a, tLei15, 0.02, 0.3); return c; },
  act(S, c) {
    flat(S, "proj1", 720, 960, (p) => fxProjeto(p, 1), 0.0, 0.012, 0.0, 0.62, 0.827, -0.03);
    popF(S, this, c, "naoLeiStamp", 760, 380, (p) => fxStamp2(p, "NUNCA", "VIROU LEI", "#d42a2a", "#fbf6ea"), tLei15, 540, 860, 0.84, { d: 0.7, slam: true, dur: 0.16, rot: -0.12 });
  },
});
// ================================================================ 26. "E, claro, ninguém parou de morrer." The gravedigger shrugs at the gate.
shot({
  name: "claro", set: "cidade", light: "town", a: C(15, 1), b: C(16, 0), sun: { az: 200, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [31.2, 1.48, -1.4], look: [31.9, 1.34, -4.9], fov: 40 }, { t: 2.2, pos: [31.3, 1.48, -1.75], look: [31.9, 1.36, -4.9], fov: 39 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    S.shovel.position.set(32.55, 0.009, -5.15); S.shovel.rotation.set(0, 0, -0.18);
    person(S, c, CAST.cov, { x: 31.9, y: 0.009, z: -4.9, expr: t < tParou ? "smug" : "grin", arms: t < tClaro ? "cross" : "shrug", swaps: [tClaro, tParou] });
  },
});
// ================================================================ 27. "Mas dois anos depois, saiu dinheiro do estado pra um cemitério NOVO." The office: the money.
shot({
  name: "dinheiro", set: "interior", light: "room", a: C(16, 0), b: C(17, 0), sun: { az: 150, el: 48 },
  cam: (u) => keyCam([{ t: 0, pos: [0.12, 1.42, 0.3], look: [0.0, 1.1, -3.35], fov: 42 }, { t: 4.0, pos: [0.08, 1.42, -0.3], look: [0.0, 1.12, -3.35], fov: 41 }], u),
  act(S, c) {
    const t = c.t;
    person(S, c, CAST.pref, { x: 0, y: 0.6, z: -3.35, mode: "sit", expr: t < tDinheiro ? "neutral" : t < tNovo16 ? "grin" : "laugh", arms: t < tDinheiro ? "cross" : "cheer", armK: t * 8, swaps: [tDois, tDinheiro, tNovo16] });
    popF(S, this, c, "doisAnos", 900, 300, (p) => fxTitle(p, "DOIS ANOS", "DEPOIS..."), tDois, 540, 330, 0.8, { dur: 0.15, until: tNovo16 - 0.05 });
    popF(S, this, c, "saco", 420, 460, (p) => fxSacoRS(p), tDinheiro, 820, 860, 0.3, { dur: 0.16 });
    popF(S, this, c, "cemNovo", 900, 300, (p) => fxTitle(p, "CEMITÉRIO", "NOVO!"), tNovo16, 540, 330, 0.8, { dur: 0.15 });
    BRFLAG(S, c, "brflagD", FLAG);
  },
});
// ================================================================ 28. "Ou seja: a morte não foi proibida... mas o recado chegou." Back in the square: the envelope, the check.
shot({
  name: "recado", set: "cidade", light: "townG", a: C(17, 0), b: C(18, 0), sun: { az: 215, el: 24 },
  cam: (u) => keyCam([{ t: 0, pos: [-5.5, 1.48, 10.6], look: [-6, 1.3, 7.2], fov: 42 }, { t: 4.2, pos: [-5.6, 1.48, 10.0], look: [-6, 1.32, 7.2], fov: 41 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.pref, { x: MP[0], y: MP[1], z: MP[2], expr: t < tProibida ? "neutral" : t < tRecado ? "sly" : "proud", arms: t < tProibida ? "hips" : t < tRecado ? "shrug" : "cross", swaps: [tMorte, tProibida, tRecado, tChegou] });
    popF(S, this, c, "proibStampX", 760, 380, (p) => fxStamp2(p, "PROIBIDO", "MORRER?", "#6a6a74", "#fbf6ea"), tMorte, 540, 330, 0.7, { dur: 0.15, rot: -0.06, until: tRecado - 0.05 });
    popF(S, this, c, "recadoEnv", 600, 420, (p) => fxRecado(p), tRecado, 540, 360, 0.6, { dur: 0.2, rot: 0.05 });
    popF(S, this, c, "check", 300, 300, (p) => fxCheck(p), tChegou, 800, 560, 0.24, { dur: 0.15 });
  },
});
// ================================================================ 29. "E você: obedeceria essa lei? Comenta aí." (back to the hook)
shot({
  name: "voce", set: "cidade", light: "townG", a: C(18, 0), b: DURATION, sun: { az: 215, el: 24 },
  cam: (u) => keyCam([{ t: 0, pos: [-5.74, 1.5, 9.45], look: [-6, 1.42, 7.2], fov: 37 }, { t: 3.0, pos: [-5.8, 1.5, 9.3], look: [-6, 1.44, 7.2], fov: 36 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.pref, { x: MP[0], y: MP[1], z: MP[2], expr: t < tComenta ? "sly" : "wink", arms: t < tLei18 ? "pointL" : "hips", pointAng: -0.4, swaps: [tVoce, tLei18, tComenta] });
    popF(S, this, c, "obedeceria", 700, 320, (p) => fxComment(p, "OBEDECERIA?", "COMENTA AÍ"), tVoce + 0.1, 540, 330, 0.82, { dur: 0.16 });
  },
});

// ---------------- sound cues ----------------
export const CUES = {
  psiu: 0.1, cidade0: tCidade0, proibir0: tProibir0, morrer0: tMorrer0, pior: tPior, todo: tTodo, y2005: t2005, biritiba: tBiritiba, pertinho: tPertinho,
  prefeito: tPrefeito, camara: tCamara, projeto3: tProjeto3, proibido3: tProibido3, imagina: tImagina, jornal: tJornal, isso: tIsso,
  instrucao: tInstrucao, povo: tPovo, saude: tSaude, falecer: tFalecer, detalhe: tDetalhe, cemiterio7: tCemiterio7, lotado: tLotado, cabia: tCabia,
  novo8: tNovo8, podia: tPodia, maior: tMaior, manancial: tManancial, agua: tAgua, grande: tGrande, regras: tRegras, travavam: tTravavam, novo10: tNovo10,
  seja11: tSeja11, enterrar: tEnterrar, melhor: tMelhor, morrer11: tMorrer11, espera12: tEspera12, serio: tSerio, nao13: tNao13, protesto: tProtesto,
  atencao: tAtencao, chamou: tChamou, historia: tHistoria, mundo: tMundo, nunca: tNunca, lei15: tLei15, claro: tClaro, parou: tParou, dois: tDois,
  dinheiro: tDinheiro, estado: tEstado, novo16: tNovo16, morte: tMorte, proibida: tProibida, recado: tRecado, chegou: tChegou, voce: tVoce,
  obedeceria: tObedeceria, lei18: tLei18, comenta: tComenta,
  cuts: SHOTS.map((s) => s.a), sets: SHOTS.map((s) => s.set), names: SHOTS.map((s) => s.name),
  starts: Object.fromEntries(SHOTS.map((s) => [s.name, s.a])),
};

// ---------------- timeline helpers ----------------
for (const s of SHOTS) { s.fa = Math.round(s.a * FPS); s.fb = Math.min(TOTAL, Math.round(s.b * FPS)); s.dur = s.b - s.a; }
SHOTS[SHOTS.length - 1].fb = TOTAL;
SHOTS.forEach((s, i) => { if (i > 0 && s.xf === undefined && SHOTS[i - 1].set !== s.set) s.xf = 3; });
export const FLASH_AT = tProibir0;
export const shotAt = (f) => SHOTS.find((s) => f >= s.fa && f < s.fb) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f) => {
  const s = shotAt(f), i = SHOTS.indexOf(s);
  if (s.xf && i > 0 && f < s.fa + s.xf) return [{ shot: SHOTS[i - 1], alpha: 1 }, { shot: s, alpha: (f - s.fa + 1) / (s.xf + 1) }];
  return [{ shot: s, alpha: 1 }];
};
/** short white flashes: the PROIBIDO stamp, the bill stamp, LOTADO */
const FLASHES = [[tProibir0 + 0.02, 0.35], [tProibido3 + 0.02, 0.3], [tLotado + 0.02, 0.3]];
export const flashAt = (f) => { let v = 0; for (const [t0, a] of FLASHES) { const d = f - Math.round(t0 * FPS); if (d >= 0 && d < 4) v = Math.max(v, a * [1, 0.58, 0.29, 0.11][d]); } return v; };
export { V, LINES, W, keyCam, inFront };
