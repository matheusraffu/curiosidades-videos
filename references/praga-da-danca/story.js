// Shot plan for "A praga da dança" (Estrasburgo, 1518), timed to timing.js (narration 61.8 s, 18 lines). Lines:
// 0 hook (a whole town couldn't STOP dancing), 1 the doctors' cure was even WORSE, 2 Strasbourg 1518, hot summer, years of hunger,
// 3 a woman goes out into the street... and starts dancing, no music, 4 all day, faints, next day dances AGAIN, 5 in a week THIRTY+,
// 6 imagine opening your window: the neighbour dancing for THREE days, 7 the doctors' diagnosis: hot blood, 8 the cure? MORE DANCING,
// 9 halls opened, a STAGE, paid MUSICIANS, 10 the catch: it got worse, 11 in a month FOUR HUNDRED, 12 people collapsing; reports of
// dancing to DEATH, 13 the town changed its mind: BANNED music and dance, 14 the dancers taken to pray at a shrine on a hill,
// 15 in September it ended; nobody knows why, 16 mould in the bread? or the fear of a people who had suffered too much? 17 you? comment.
// Places: cidade (the half-timbered street, the square with the stage), interior (the council office x 0, the guild hall x 24),
// mesa (the prescription, the decree, the bread), santuario (the chapel on the hill).
import * as THREE from "three";
import { DURATION, PHRASES } from "./timing.js";
import { fxBigStamp, fxStamp2, fxQ, fxSpark, fxShh, fxTitle, fxComment, fxSweat, fxMagnifier, fxPoof, fxCalendario, fxStars, fxNote, fxDrum,
  fxFlame, fxPensa, fxPao, fxJanela, fxSemMusica, fxReceita, fxDecreto, fxFlauta, fxMoedas, fxSol, fxCerebro } from "./src/toonx.js";
import { lidAt } from "./cast.js";
import { PATH } from "./world.js";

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

const sweatOn = (S, c, P, key, sz = 0.05) => sweat(S, c, key, P[0], P[1], P[2], sz);
const q = (x, n) => Math.round((x ?? 0) * n) / n;

// ---------------- the cast (nobody alive: townsfolk of 1518, generic) ----------------
const lady = (dress, hair, skin, seed) => ({ o: { jacket: dress, dress, pants: "#2e2c34", boots: "#3a2a24", hat: "bonnet", hair, skin, buttons: "#f4efe2", lashes: true }, seed });
const man = (jacket, pants, hair, skin, seed, hat = "hair", x = {}) => ({ o: { jacket, pants, boots: "#3a2a1e", hat, cap: x.cap ?? "#6a4a2a", hair, skin, ...x }, seed });
const CAST = {
  troffea: lady("#b8423a", "#8a4a22", "#f0c8a8", 401),
  viz: man("#6a8a4a", "#4a3a2a", "#6a4a2a", "#e8b890", 411, "cap", { cap: "#8a5a32", moustache: "#6a4a2a" }),
  med1: { o: { jacket: "#2a2630", pants: "#2a2630", boots: "#1e1e22", hat: "tophat", hair: "#8a8a8a", skin: "#f0c8a8", moustache: "#cfcac0", build: "stout" }, seed: 421 },
  med2: { o: { jacket: "#3a2a3a", pants: "#2a2630", boots: "#1e1e22", hat: "tophat", hair: "#3a2a20", skin: "#e8b890" }, seed: 427 },
  cons1: { o: { jacket: "#7a1f2a", pants: "#2a2630", boots: "#1e1e22", hat: "hair", hair: "#d8d4cc", skin: "#f0c8a8", moustache: "#d8d4cc", sash: "#e6c35a" }, seed: 431 },
  cons2: { o: { jacket: "#2f4a6a", pants: "#2a2630", boots: "#1e1e22", hat: "hair", hair: "#4a3426", skin: "#e0b08a" }, seed: 433 },
  cons3: { o: { jacket: "#3a5a3a", pants: "#2a2630", boots: "#1e1e22", hat: "hair", hair: "#6a4a2a", skin: "#f2c9a8", moustache: "#6a4a2a", build: "stout" }, seed: 437 },
  padre: { o: { jacket: "#3a2a24", dress: "#3a2a24", pants: "#3a2a24", boots: "#1e1e22", hat: "hair", hair: "#9a9a9a", skin: "#f0c8a8" }, seed: 441 },
  tamb: man("#c8392f", "#3a3a5a", "#2a1a13", "#c99067", 443, "cap", { cap: "#2f4f7a" }),
  flaut: man("#2f6a9a", "#4a3a2a", "#8a5a2a", "#f0c8a8", 447, "cap", { cap: "#c8392f" }),
  voce: { o: { jacket: "#2fa35a", pants: "#3a3f55", boots: "#3a2c26", hat: "hair", hair: "#2b1d16", skin: "#d9a07c" }, seed: 241 },
};
const FOLK = [
  lady("#3a6aa8", "#5a3a22", "#e8b898", 501), man("#a8642a", "#3a3a44", "#2a1a13", "#c99067", 503, "cap", { cap: "#3f5a3a" }),
  lady("#3f7a3a", "#c98a4a", "#f2c9a8", 505), man("#7a3a5a", "#4a3a2a", "#8a6a3a", "#e8b890", 507, "hair", { moustache: "#8a6a3a" }),
  lady("#c8a030", "#2a1a13", "#b07a52", 509), man("#3a5a8a", "#5a4a3a", "#6a4a2a", "#f0c8a8", 511, "cap", { cap: "#8a3a2a" }),
  lady("#8a3a6a", "#6a4a2a", "#e0b08a", 513), man("#5a7a3a", "#3a3340", "#3a2a20", "#d9a07c", 515, "hair"),
  lady("#d06a3a", "#8a6a3a", "#f2c9a8", 517), man("#2f6a6a", "#4a3a2a", "#c8a060", "#f2c9a8", 519, "cap", { cap: "#5a3a24" }),
  lady("#5a5a9a", "#3a2a20", "#c99067", 521), man("#9a4a2a", "#3a3a44", "#4a3426", "#e8b890", 523, "hair", { moustache: "#4a3426" }),
  lady("#2f8a6a", "#a86a3a", "#f0c8a8", 525), man("#6a5a8a", "#4a3a2a", "#2a1a13", "#b07a52", 527, "cap", { cap: "#c8a030" }),
  lady("#a83a3a", "#5a3a22", "#e8b898", 529), man("#4a6a2a", "#5a4a3a", "#8a8a8a", "#f0c8a8", 531, "hair", { moustache: "#9a9a9a" }),
];
export { CAST, person };

// ---------------- dancing and falling ----------------
const ARMS = ["cheer", "wave2", "raiseL", "hips", "cheer", "shrug", "raiseL", "wave2"];
/** a dancer at (x, y, z): bounces on the beat, rocks, swaps arm poses every other beat; o.e energy 0..1, o.ph phase */
const dance = (S, c, P, o = {}) => {
  const e = o.e ?? 1, ph = o.ph ?? 0, beat = c.t * (o.bps ?? 2.2) + ph, b = Math.abs(Math.sin(beat * Math.PI));
  const arms = o.arms ?? ARMS[(Math.floor(beat / 2) + Math.round(ph * 3)) % ARMS.length];
  person(S, c, P, { x: o.x, y: (o.y ?? 0) + 0.1 * e * b, z: o.z, expr: o.expr ?? "grin", arms, armK: c.t * 10 + ph,
    mode: P.o.dress ? "stand" : "march", phase: ((beat * 0.5) % 1 + 1) % 1, tilt: 8 * e * Math.sin(beat * Math.PI * 0.5),
    headTilt: 6 * e * Math.sin(beat * Math.PI * 0.5 + 1), roll: 0.05 * e * Math.sin(beat * Math.PI * 0.5), look: o.look ?? 0, swaps: o.swaps ?? [] });
};
/** someone who collapsed (k 0..1 tips the card over sideways onto the ground) */
const fallen = (S, c, P, o = {}) => {
  const k = easeOut(o.k ?? 1);
  person(S, c, P, { x: o.x, y: (o.y ?? 0) + 0.3 * k, z: o.z, expr: o.expr ?? "sleepy", arms: "shrug", roll: (o.side ?? 1) * (Math.PI / 2) * k, blob: k < 0.5, lid: o.lid, swaps: o.swaps ?? [] });
};
const stars = (S, c, P, key = "st", w = 0.6) => S.cast.fx({ key: key + q((c.t * 1.2) % 1, 12), cw: 420, ch: 210, draw: (p) => fxStars(p, q((c.t * 1.2) % 1, 12)), x: P[0], y: P[1], z: P[2], w, h: w / 2 });
const notes = (S, c, P, n = 3, key = "nt") => { for (let i = 0; i < n; i++) { const k = (c.t * 0.7 + i / n) % 1;
  S.cast.fx({ key: key + i, cw: 200, ch: 240, draw: (p) => fxNote(p, i % 2, ["#1f2a44", "#c8392f", "#2f5a7a"][i % 3]), x: P[0] + 0.5 * Math.sin(k * 5 + i) + (i - 1) * 0.35, y: P[1] + 1.2 * k, z: P[2], w: 0.24, h: 0.29, rot: 0.3 * Math.sin(k * 6 + i) }); } };
const rnd = (i, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** n dancers scattered over a box (x0..x1, z0..z1) */
const crowd = (S, c, n, x0, x1, z0, z1, o = {}) => {
  for (let i = 0; i < n; i++) {
    const x = x0 + (x1 - x0) * ((i * 0.618 + rnd(i, 1) * 0.3) % 1), z = z0 + (z1 - z0) * ((i * 0.382 + rnd(i, 2) * 0.35) % 1);
    if (o.skip && o.skip(x, z)) continue;
    dance(S, c, FOLK[(i + (o.off ?? 0)) % FOLK.length], { x, z, ph: rnd(i, 3) * 2, e: o.e ?? 0.9, expr: o.exprs ? o.exprs[i % o.exprs.length] : ["grin", "nervous", "laugh", "dazed"][i % 4], bps: 2.0 + 0.4 * rnd(i, 4) });
  }
};

// ---------------- places ----------------
const TOWN = { light: "town", sun: { az: 150, el: 42 } }, TOWNG = { light: "townG", sun: { az: 235, el: 16 } };
const ROOM = { light: "room", sun: { az: 150, el: 48 } }, DESK = { light: "room", sun: { az: 140, el: 60 } };
const HOME = [-2.0, 0, -2.3];                 // Frau Troffea's spot in the street, in front of her door
const DOOR = [-2.2, 0.14, -5.0];
const closeCam = (P, k = 0, dy = 0) => cam2([P[0] + 0.06, 1.5 + dy, P[2] + 1.3 - 0.05 * k], [P[0], 1.46 + dy, P[2]], 40, [P[0] + 0.06, 1.5 + dy, P[2] + 1.15 - 0.05 * k], [P[0], 1.47 + dy, P[2]], 39, 2.5);
const midCam = (P, k = 0) => cam2([P[0] + 0.2, 1.45, P[2] + 3.0 - 0.1 * k], [P[0], 1.15, P[2]], 44, [P[0] + 0.2, 1.45, P[2] + 2.7 - 0.1 * k], [P[0], 1.16, P[2]], 43, 3);
const streetCam = (k = 0) => cam2([0.4, 2.1, 10.5 - 0.3 * k], [0, 1.6, -3], 50, [0.4, 2.1, 9.8 - 0.3 * k], [0, 1.62, -3], 49, 3);
const squareCam = (k = 0) => cam2([-6, 2.3, 21.5 - 0.3 * k], [-6, 1.5, 9], 46, [-6, 2.3, 20.6 - 0.3 * k], [-6, 1.52, 9], 45, 3);
const deskCam = (k = 0) => cam2([0.0, 1.78, 0.56], [0, 0, 0.2], 45, [0.0, 1.66 - 0.04 * k, 0.54], [0, 0, 0.2], 44, 3);
const officeCam = (k = 0) => cam2([0.05, 1.45, 0.75 - 0.15 * k], [0, 1.32, -3.4], 42, [0.04, 1.45, 0.45 - 0.15 * k], [0, 1.33, -3.4], 41, 2.5);
const docs = (S, c, expr, arms, swaps = [], o = {}) => [[CAST.med1, -0.45], [CAST.med2, 0.5]].forEach(([P, x], i) =>
  person(S, c, P, { x, y: 0.6, z: -3.35, mode: "sit", expr: Array.isArray(expr) ? expr[i] : expr, arms: Array.isArray(arms) ? arms[i] : arms, armK: c.t * 6 + i, swaps, ...o }));
const paper = (S, key, cw, ch, draw, k = 1, rot = 0.03) => flat(S, key, cw, ch, draw, 0.0, 0.012, -0.9 + 0.9 * k, 0.62, 0.827, rot * (1 - k) + 0.02);

// ---------------- word times ----------------
const tParar = R(0, "parar"), tDancar0 = R(0, "dançar");
const tPior = R(1, "pior");
const tEstras = R(2, "estrasburgo"), t1518 = R(2, "1518"), tVerao = R(2, "verão"), tFome = R(2, "fome");
const tMulher = R(3, "mulher"), tRua = R(3, "rua"), tComeca = R(3, "começa"), tSem = R(3, "sem");
const tInteiro = R(4, "inteiro"), tDesmaia = R(4, "desmaia"), tSeguinte = R(4, "seguinte"), tNovo = R(4, "novo");
const tSemana = R(5, "semana"), tTrinta = R(5, "trinta");
const tImagina = R(6, "imagina"), tJanela = R(6, "janela"), tVizinho = R(6, "vizinho"), tTres = R(6, "três");
const tMedicos7 = R(7, "médicos"), tDiag = R(7, "diagnóstico"), tSangue = R(7, "sangue");
const tRemedio8 = R(8, "remédio"), tMais = R(8, "mais");
const tSaloes = R(9, "salões"), tPalco = R(9, "palco"), tPagou = R(9, "pagou"), tMusicos = R(9, "músicos");
const tDetalhe = R(10, "detalhe"), tPiorou = R(10, "piorou");
const tMes = R(11, "mês"), tQuatro = R(11, "quatrocentos");
const tCaindo = R(12, "caindo"), tExaustao = R(12, "exaustão"), tRelato = R(12, "relato"), tMorrer = R(12, "morrer");
const tMudou = R(13, "mudou"), tProibiu = R(13, "proibiu");
const tLevou = R(14, "levou"), tRezar = R(14, "rezar"), tSantuario = R(14, "santuário"), tMontanha = R(14, "montanha");
const tSetembro = R(15, "setembro"), tAcabou = R(15, "acabou"), tNinguem = R(15, "ninguém"), tQue = R(15, "quê");
const tFungo = R(16, "fungo"), tPao16 = R(16, "pão"), tMedo = R(16, "medo"), tSofria = R(16, "sofria");
const tVoce = R(17, "você"), tPao17 = R(17, "pão"), tCabeca = R(17, "cabeça"), tComenta = R(17, "comenta");

export const SHOTS = [];
const shot = (o) => { o.id = SHOTS.length + 1; o.dof ??= () => ({ cInf: 3 }); SHOTS.push(o); return o; };

// ================================================================ 1. HOOK A: "Espera." Frau Troffea, close, already dancing; psiu.
shot({
  name: "hookA", set: "cidade", ...TOWN, a: 0, b: C(0, 1),
  cam: cam2([HOME[0] + 0.06, 1.52, HOME[2] + 1.05], [HOME[0], 1.48, HOME[2]], 40, [HOME[0] + 0.06, 1.52, HOME[2] + 0.95], [HOME[0], 1.48, HOME[2]], 39, 1.2),
  act(S, c) {
    S.reset();
    dance(S, c, CAST.troffea, { x: HOME[0], z: HOME[2], expr: "nervous", e: 0.7, arms: "cheer" });
    popF(S, this, c, "psiu", 500, 300, (p) => fxShh(p), 0.1, 790, 470, 0.42, { d: 0.6, dur: 0.14 });
  },
});
// ================================================================ 2. HOOK B: "Uma cidade inteira não conseguia PARAR de dançar." The street full of dancers; NÃO PARA!
shot({
  name: "hookB", set: "cidade", ...TOWN, a: C(0, 1), b: C(1, 0),
  cam(u) { const c = keyCam([{ t: 0, pos: [-1.6, 1.55, -0.6], look: [-2.0, 1.45, -2.3], fov: 40, roll: 0.05 }, { t: 0.32, pos: [0.4, 2.1, 10.5], look: [0, 1.6, -3], fov: 50 }, { t: 3, pos: [0.4, 2.1, 9.9], look: [0, 1.62, -3], fov: 49 }], u);
    c.pos[1] += shake(u + this.a, tParar, 0.03, 0.3); return c; },
  act(S, c) {
    S.reset();
    dance(S, c, CAST.troffea, { x: HOME[0], z: HOME[2], expr: "nervous", e: 0.8 });
    crowd(S, c, 13, -6.5, 6.0, -2.8, 4.5, { skip: (x, z) => Math.abs(x - HOME[0]) < 0.9 && Math.abs(z - HOME[2]) < 0.9 });
    popF(S, this, c, "naoPara", 760, 380, (p) => fxStamp2(p, "NÃO PARA!", "", "#c8242c", "#fbf6ea"), tParar, 540, 400, 0.76, { d: 1.0, slam: true, dur: 0.16, rot: -0.06 });
  },
});
// ================================================================ 3. "E o remédio dos médicos... foi ainda PIOR." The physicians, proud; PIOR!
shot({
  name: "remedio", set: "interior", ...ROOM, a: C(1, 0), b: C(2, 0),
  cam: shaken(officeCam(), tPior, 0.02),
  act(S, c) {
    const t = c.t;
    docs(S, c, t < tPior ? ["proud", "sly"] : ["shock", "nervous"], t < tPior ? ["pointL", "cross"] : "shrug", [tPior]);
    popF(S, this, c, "receitaP", 720, 960, (p) => fxReceita(p, 0), this.a + 0.25, 860, 1640, 0.28, { d: 1.0, dur: 0.15, until: tPior });
    popF(S, this, c, "piorS", 760, 380, (p) => fxBigStamp(p, "PIOR!", "#c8242c", "#fbf6ea"), tPior, 540, 420, 0.7, { d: 1.0, slam: true, dur: 0.16, rot: -0.07 });
  },
});
// ================================================================ 4. "Estrasburgo, 1518." The town, the cathedral spire; ESTRASBURGO, 1518.
shot({
  name: "estras", set: "cidade", ...TOWN, a: C(2, 0), b: C(2, 2),
  cam: cam2([7.5, 2.2, 30], [5.5, 9, -34], 54, [7.3, 2.3, 28.5], [5.5, 13, -34], 54, 2.8),
  act(S, c) {
    S.reset();
    [[CAST.viz, 4.2, -2.6], [FOLK[0], 7.6, -2.2], [FOLK[3], 9.8, -2.9]].forEach(([P, x, z], i) => person(S, c, P, { x, y: 0, z, expr: "neutral", mode: "stroll", phase: (c.t * 0.9 + i * 0.3) % 1, look: 0.3 }));
    popF(S, this, c, "estrasT", 900, 300, (p) => fxTitle(p, "ESTRASBURGO", "JULHO DE 1518"), tEstras, 540, 1500, 0.86, { d: 1.0, dur: 0.16 });
  },
});
// ================================================================ 5. "Verão quente, anos de fome." Hot sun, sweaty townsfolk; the bread crossed out.
shot({
  name: "calor", set: "cidade", ...TOWN, a: C(2, 2), b: C(3, 0),
  cam: cam2([1.2, 1.5, 2.6], [1.0, 1.25, -1.0], 44, [1.2, 1.5, 2.3], [1.0, 1.26, -1.0], 43, 2),
  act(S, c) {
    const t = c.t;
    S.reset();
    [[FOLK[1], 0.45, -1.0, 0], [FOLK[2], 1.55, -1.2, 1]].forEach(([P, x, z, i]) => {
      person(S, c, P, { x, y: 0, z, expr: t < tFome ? "pained" : "nervous", arms: t < tFome ? (i ? "hips" : "cross") : "shrug", swaps: [tVerao, tFome] });
      sweatOn(S, c, [x, 1.5, z], "sw" + i, 0.05);
    });
    popF(S, this, c, "sol" + q((t * 2) % 1, 8), 400, 400, (p) => fxSol(p, q((t * 2) % 1, 8)), tVerao, 300, 380, 0.36, { d: 1.0, dur: 0.15 });
    popF(S, this, c, "paoX", 600, 360, (p) => fxPao(p, { x: true }), tFome, 760, 400, 0.4, { d: 1.0, slam: true, dur: 0.15, rot: 0.05 });
  },
});
// ================================================================ 6. "Uma mulher sai na rua..." Frau Troffea steps out of her door.
shot({
  name: "sai", set: "cidade", ...TOWN, a: C(3, 0), b: C(3, 1),
  cam: cam2([-1.2, 1.55, 2.8], [-2.0, 1.25, -2.8], 44, [-1.2, 1.55, 2.5], [-2.0, 1.26, -2.8], 43, 2),
  act(S, c) {
    const t = c.t, k = smooth((t - tMulher + 0.1) / 1.0);
    S.reset();
    const x = lerp(DOOR[0], HOME[0], k), z = lerp(DOOR[2], HOME[2], k), y = k < 0.3 ? 0.14 : 0;
    person(S, c, CAST.troffea, { x, y, z, expr: t < tRua ? "neutral" : "smile", mode: k > 0 && k < 1 ? "stroll" : "stand", phase: (t * 1.1) % 1, look: 0.2, swaps: [tRua] });
  },
});
// ================================================================ 7. "e começa a dançar." She starts dancing and can't stop.
shot({
  name: "comeca", set: "cidade", ...TOWN, a: C(3, 1), b: C(3, 2),
  cam: midCam(HOME),
  act(S, c) {
    const t = c.t, e = smooth((t - tComeca) / 0.4);
    S.reset();
    if (e <= 0) person(S, c, CAST.troffea, { x: HOME[0], y: 0, z: HOME[2], expr: "smile", look: 0.2 });
    else dance(S, c, CAST.troffea, { x: HOME[0], z: HOME[2], e, expr: "shock", swaps: [tComeca] });
  },
});
// ================================================================ 8. "Sem música." The neighbours stare; no music.
shot({
  name: "semMusica", set: "cidade", ...TOWN, a: C(3, 2), b: C(4, 0),
  cam: cam2([-0.4, 1.5, 3.6], [-1.4, 1.2, -2.6], 46, [-0.4, 1.5, 3.3], [-1.4, 1.21, -2.6], 45, 2),
  act(S, c) {
    S.reset();
    dance(S, c, CAST.troffea, { x: HOME[0], z: HOME[2], expr: "nervous" });
    person(S, c, CAST.viz, { x: -0.5, y: 0, z: -3.3, expr: "suspicious", arms: "cross", look: -0.8 });
    person(S, c, FOLK[0], { x: -2.95, y: 0, z: -3.6, expr: "shock", arms: "shrug", look: 0.8 });
    popF(S, this, c, "semMus", 400, 400, (p) => fxSemMusica(p), tSem, 760, 470, 0.36, { d: 1.0, slam: true, dur: 0.15 });
  },
});
// ================================================================ 9. "Dança o dia inteiro," Golden hour, she still dances; sweat.
shot({
  name: "diaInteiro", set: "cidade", ...TOWNG, a: C(4, 0), b: C(4, 1),
  cam: cam2([-1.0, 1.9, 5.2], [-2.0, 1.2, -2.3], 46, [-1.0, 1.9, 4.8], [-2.0, 1.21, -2.3], 45, 2),
  act(S, c) {
    S.reset();
    dance(S, c, CAST.troffea, { x: HOME[0], z: HOME[2], expr: "pained", e: 0.7 });
    sweatOn(S, c, [HOME[0], 1.55, HOME[2]], "swT", 0.06);
  },
});
// ================================================================ 10. "desmaia." She collapses; stars.
shot({
  name: "desmaia", set: "cidade", ...TOWNG, a: C(4, 1), b: C(4, 2),
  cam: cam2([-3.0, 1.25, 1.9], [-3.05, 0.55, -2.3], 44, [-3.0, 1.2, 1.7], [-3.05, 0.55, -2.3], 43, 1.5),
  act(S, c) {
    const t = c.t, k = clamp01((t - tDesmaia) / 0.3);
    S.reset();
    if (k <= 0) dance(S, c, CAST.troffea, { x: HOME[0], z: HOME[2], expr: "dazed", e: 0.5 });
    else { fallen(S, c, CAST.troffea, { x: HOME[0], z: HOME[2], k, expr: k < 1 ? "dazed" : "sleepy", swaps: [tDesmaia] });
      if (k >= 1) stars(S, c, [HOME[0] - 1.45, 0.85, HOME[2] + 0.1], "stT", 0.62); }
  },
});
// ================================================================ 11. "e no dia seguinte," Morning; she springs up; DIA 2.
shot({
  name: "seguinte", set: "cidade", ...TOWN, a: C(4, 2), b: C(4, 3),
  cam: cam2([-2.5, 1.35, 2.6], [-2.6, 0.9, -2.3], 46, [-2.5, 1.37, 2.4], [-2.6, 0.92, -2.3], 45, 1.5),
  act(S, c) {
    const t = c.t, k = 1 - clamp01((t - tSeguinte - 0.25) / 0.25);
    S.reset();
    if (k > 0) fallen(S, c, CAST.troffea, { x: HOME[0], z: HOME[2], k, expr: "sleepy" });
    else person(S, c, CAST.troffea, { x: HOME[0], y: 0, z: HOME[2], expr: "shock", arms: "shrug", swaps: [tSeguinte + 0.5] });
    popF(S, this, c, "dia2", 420, 470, (p) => fxCalendario(p, "JULHO", "DIA 2", "", "#c8242c"), tSeguinte, 850, 1660, 0.26, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 12. "dança de NOVO." Dancing again; DE NOVO!
shot({
  name: "deNovo", set: "cidade", ...TOWN, a: C(4, 3), b: C(5, 0),
  cam: shaken(closeCam(HOME, 0, -0.05), tNovo, 0.025),
  act(S, c) {
    S.reset();
    dance(S, c, CAST.troffea, { x: HOME[0], z: HOME[2], expr: "nervous" });
    popF(S, this, c, "deNovo", 760, 380, (p) => fxStamp2(p, "DE NOVO!", "", "#c8242c", "#fbf6ea"), tNovo, 540, 1640, 0.62, { d: 0.9, slam: true, dur: 0.16, rot: 0.05 });
  },
});
// ================================================================ 13. "Em uma semana, mais de TRINTA dançavam com ela." The street fills up; 1 SEMANA; +30.
shot({
  name: "trinta", set: "cidade", ...TOWN, a: C(5, 0), b: C(6, 0),
  cam: shaken(streetCam(1), tTrinta, 0.02),
  act(S, c) {
    const t = c.t, n = t < tTrinta ? 6 : 16;
    S.reset();
    dance(S, c, CAST.troffea, { x: HOME[0], z: HOME[2], expr: "nervous" });
    crowd(S, c, n, -6.5, 6.0, -2.8, 4.8, { off: 2, skip: (x, z) => Math.abs(x - HOME[0]) < 0.9 && Math.abs(z - HOME[2]) < 0.9 });
    popF(S, this, c, "semana", 420, 470, (p) => fxCalendario(p, "JULHO", "1 SEMANA", "", "#c8242c"), tSemana, 850, 1660, 0.26, { d: 1.0, dur: 0.15 });
    popF(S, this, c, "mais30", 760, 380, (p) => fxStamp2(p, "MAIS DE 30", "", "#c8242c", "#fbf6ea"), tTrinta, 520, 420, 0.7, { d: 1.0, slam: true, dur: 0.16, rot: -0.05 });
  },
});
// ================================================================ 14. "Imagina você abrindo a janela..." Your window opens onto the street.
const WIN = [-4.5, 3.3, -4.6];
shot({
  name: "janela", set: "cidade", ...TOWN, a: C(6, 0), b: C(6, 1), still: true,
  cam: cam2(WIN, [-4.5, 1.6, 4], 50, [WIN[0], WIN[1], WIN[2] + 0.25], [-4.5, 1.55, 4], 49, 2.5),
  act(S, c) {
    const t = c.t, k = smooth((t - this.a - 0.35) / 0.7);
    S.reset();
    dance(S, c, CAST.viz, { x: -4.3, z: 1.2, expr: "dazed", e: 0.8 });
    dance(S, c, FOLK[4], { x: -6.4, z: 2.8, ph: 0.7, expr: "nervous", e: 0.8 });
    popF(S, this, c, "jan" + q(k, 20), 540, 960, (p) => fxJanela(p, k), this.a - 1, 540, 960, 1.08, { d: 0.45, dur: 0.01 });
  },
});
// ================================================================ 15. "e o vizinho dançando há TRÊS dias." The neighbour, wrecked; 3 DIAS.
shot({
  name: "vizinho", set: "cidade", ...TOWN, a: C(6, 1), b: C(7, 0),
  cam: closeCam([-4.3, 0, 1.2], 1),
  act(S, c) {
    S.reset();
    dance(S, c, CAST.viz, { x: -4.3, z: 1.2, expr: "dazed", e: 0.75 });
    sweatOn(S, c, [-4.3, 1.55, 1.2], "swV", 0.05);
    popF(S, this, c, "tres", 420, 470, (p) => fxCalendario(p, "JULHO", "3 DIAS", "", "#c8242c"), tTres, 850, 1660, 0.24, { d: 0.9, slam: true, dur: 0.15 });
  },
});
// ================================================================ 16. "Os médicos deram o diagnóstico:" The physicians examine a dancer.
shot({
  name: "medicos", set: "interior", ...ROOM, a: C(7, 0), b: C(7, 1),
  cam: officeCam(1),
  act(S, c) {
    docs(S, c, ["suspicious", "stern"], ["cross", "pointL"], [tDiag]);
    popF(S, this, c, "lupa", 300, 300, (p) => fxMagnifier(p), tDiag, 540, 1600, 0.3, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 17. "sangue quente." The head physician, sure of himself; SANGUE QUENTE with flames.
shot({
  name: "sangue", set: "interior", ...ROOM, a: C(7, 1), b: C(8, 0),
  cam: cam2([-0.42, 1.38, -1.75], [-0.45, 1.32, -3.35], 40, [-0.42, 1.38, -1.88], [-0.45, 1.33, -3.35], 39, 1.5),
  act(S, c) {
    const t = c.t;
    person(S, c, CAST.med1, { x: -0.45, y: 0.6, z: -3.35, mode: "sit", expr: t < tSangue ? "stern" : "proud", arms: t < tSangue ? "cross" : "pointL", swaps: [tSangue] });
    popF(S, this, c, "sangueS", 760, 380, (p) => fxStamp2(p, "SANGUE", "QUENTE", "#c8242c", "#fbf6ea"), tSangue, 540, 1420, 0.7, { d: 0.9, slam: true, dur: 0.16, rot: -0.04 });
    popF(S, this, c, "chama" + q((t * 3) % 1, 10), 400, 300, (p) => fxFlame(p, q(t * 3, 10)), tSangue + 0.1, 540, 1620, 0.62, { d: 0.9, dur: 0.15 });
  },
});
// ================================================================ 18. "E o remédio?" The prescription being written.
shot({
  name: "receita", set: "mesa", ...DESK, a: C(8, 0), b: C(8, 1),
  cam: deskCam(),
  act(S, c) {
    const k = smooth((c.u - 0.05) / 0.35), kl = q(clamp01((c.t - this.a - 0.2) / 0.6), 5);
    paper(S, "rec" + kl, 720, 960, (p) => fxReceita(p, kl), k);
  },
});
// ================================================================ 19. "MAIS DANÇA." The stamp slams on the prescription.
shot({
  name: "maisDanca", set: "mesa", ...DESK, a: C(8, 1), b: C(9, 0),
  cam: shaken(deskCam(1), tMais, 0.03),
  act(S, c) {
    paper(S, "recFull", 720, 960, (p) => fxReceita(p, 1), 1);
    popF(S, this, c, "maisD", 760, 380, (p) => fxStamp2(p, "MAIS", "DANÇA!", "#c8242c", ""), tMais, 540, 760, 0.8, { d: 1.0, slam: true, dur: 0.16, rot: -0.1 });
  },
});
// ================================================================ 20. "A cidade abriu salões," The guild hall turned dance floor.
shot({
  name: "saloes", set: "interior", ...ROOM, a: C(9, 0), b: C(9, 1),
  cam: cam2([24.1, 1.7, 3.2], [24, 1.25, -3.0], 46, [24.1, 1.7, 2.8], [24, 1.26, -3.0], 45, 2),
  act(S, c) {
    [[FOLK[2], 22.3, -0.6], [FOLK[3], 23.6, 0.4], [FOLK[6], 25.0, -0.4], [FOLK[7], 26.0, 0.6], [FOLK[10], 24.4, -1.4]].forEach(([P, x, z], i) =>
      dance(S, c, P, { x, z, ph: i * 0.37, expr: ["grin", "nervous", "laugh", "dazed", "grin"][i] }));
    notes(S, c, [22.0, 1.6, 0.0], 2, "ntS"); notes(S, c, [26.0, 1.7, 0.0], 2, "ntT");
  },
});
// ================================================================ 21. "montou um PALCO..." The stage rises in the square.
shot({
  name: "palco", set: "cidade", ...TOWN, a: C(9, 1), b: C(9, 2),
  cam: shaken(squareCam(), tPalco + 0.2, 0.025),
  act(S, c) {
    const t = c.t, k = clamp01((t - tPalco) / 0.3), ks = k < 1 ? easeOut(k) * 1.08 : 1 + 0.08 * Math.max(0, 1 - (t - tPalco - 0.3) / 0.2);
    S.reset(); S.stage(ks);
    [[FOLK[0], -7.9, 14.4], [FOLK[5], -4.1, 14.6], [FOLK[8], -8.9, 7.6], [FOLK[9], -3.1, 7.8]].forEach(([P, x, z], i) => dance(S, c, P, { x, z, ph: i * 0.41, expr: ["grin", "nervous", "laugh", "dazed"][i] }));
    if (k >= 1) [[FOLK[12], -7.4, 10.4], [FOLK[13], -4.8, 10.8]].forEach(([P, x, z], i) => dance(S, c, P, { x, y: 0.9, z, ph: i * 0.5, expr: "laugh" }));
    poof(S, c, tPalco + 0.3, [-6, 0.6, 12.6], 2.4, "pfP");
    popF(S, this, c, "palcoS", 760, 380, (p) => fxStamp2(p, "UM PALCO!", "", "#8a5a32", "#fbf6ea"), tPalco + 0.1, 540, 400, 0.66, { d: 1.0, slam: true, dur: 0.16, rot: 0.05 });
  },
});
// ================================================================ 22. "e pagou MÚSICOS." Drummer and piper on the stage; coins; notes.
shot({
  name: "musicos", set: "cidade", ...TOWN, a: C(9, 2), b: C(10, 0),
  cam: cam2([-5.9, 1.95, 16.2], [-6.0, 1.75, 10.6], 44, [-5.9, 1.95, 15.8], [-6.0, 1.76, 10.6], 43, 2),
  act(S, c) {
    const t = c.t, bt = Math.abs(Math.sin(t * 2.2 * Math.PI));
    S.reset(); S.stage(1);
    person(S, c, CAST.tamb, { x: -6.6, y: 0.9, z: 10.6, expr: "grin", arms: bt > 0.5 ? "cheer" : "hips", armK: t * 9, swaps: [tMusicos] });
    S.cast.fx({ key: "drum", cw: 280, ch: 230, draw: (p) => fxDrum(p), x: -6.6, y: 1.72, z: 10.85, w: 0.52, h: 0.43, face: "yaw" });
    person(S, c, CAST.flaut, { x: -5.4, y: 0.9, z: 10.6, expr: "whistle", arms: "whistle", swaps: [tMusicos] });
    S.cast.fx({ key: "flauta", cw: 300, ch: 80, draw: (p) => fxFlauta(p), x: -5.18, y: 2.18, z: 10.75, w: 0.4, h: 0.107, face: "yaw", rot: -0.55 });
    notes(S, c, [-6.0, 2.6, 10.8], 4, "ntM");
    popF(S, this, c, "moedas", 400, 300, (p) => fxMoedas(p), tPagou, 820, 1660, 0.32, { d: 1.0, slam: true, dur: 0.15 });
  },
});
// ================================================================ 23. "Só que tem um detalhe: piorou." The head physician sweats; PIOROU.
shot({
  name: "piorou", set: "interior", ...ROOM, a: C(10, 0), b: C(11, 0),
  cam: shaken(cam2([-0.42, 1.38, -1.8], [-0.45, 1.32, -3.35], 40, [-0.42, 1.38, -1.95], [-0.45, 1.33, -3.35], 39, 1.5), tPiorou, 0.02),
  act(S, c) {
    const t = c.t;
    person(S, c, CAST.med1, { x: -0.45, y: 0.6, z: -3.35, mode: "sit", expr: t < tPiorou ? "sly" : "shock", arms: t < tPiorou ? "cross" : "shrug", swaps: [tDetalhe, tPiorou], still: true });
    if (t > tPiorou) sweatOn(S, c, [-0.45, 1.5, -3.35], "swM", 0.045);
    popF(S, this, c, "piorouS", 760, 380, (p) => fxStamp2(p, "PIOROU", "", "#c8242c", "#fbf6ea"), tPiorou, 540, 1430, 0.66, { d: 0.9, slam: true, dur: 0.16, rot: 0.05 });
  },
});
// ================================================================ 24. "Em um mês, eram uns QUATROCENTOS dançando." The whole square, from above; 1 MÊS; 400.
shot({
  name: "quatrocentos", set: "cidade", ...TOWN, a: C(11, 0), b: C(12, 0),
  cam: shaken(cam2([-4.5, 8.5, 27], [-5, 0.8, 5], 48, [-4.5, 8.2, 25.6], [-5, 0.9, 5], 47, 3), tQuatro, 0.03),
  act(S, c) {
    const t = c.t;
    S.reset(); S.stage(1);
    crowd(S, c, 30, -15, 4, -2.5, 15, { skip: (x, z) => x > -9.2 && x < -2.8 && z > 8.6 && z < 12.6 });
    [[FOLK[12], -7.6, 10.2], [FOLK[13], -4.6, 10.8], [CAST.tamb, -6.4, 9.8]].forEach(([P, x, z], i) => dance(S, c, P, { x, y: 0.9, z, ph: i * 0.5, expr: "laugh" }));
    popF(S, this, c, "mes", 420, 470, (p) => fxCalendario(p, "AGOSTO", "1 MÊS", "", "#c8242c"), tMes, 230, 1500, 0.28, { d: 1.0, dur: 0.15 });
    popF(S, this, c, "400", 760, 380, (p) => fxStamp2(p, "400", "DANÇANDO", "#c8242c", "#fbf6ea"), tQuatro, 520, 440, 0.7, { d: 1.0, slam: true, dur: 0.16, rot: -0.05 });
  },
});
// ================================================================ 25. "Gente caindo de exaustão." Dancers drop one by one; stars.
shot({
  name: "exaustao", set: "cidade", ...TOWNG, a: C(12, 0), b: C(12, 1),
  cam: cam2([0.2, 1.7, 6.2], [0, 0.95, -1.0], 46, [0.2, 1.7, 5.8], [0, 0.96, -1.0], 45, 2),
  act(S, c) {
    const t = c.t;
    S.reset();
    [[FOLK[1], -0.5, -0.6, tCaindo, 1], [FOLK[4], 0.5, 0.5, tCaindo + 0.45, -1], [FOLK[7], 1.3, -0.9, tExaustao, -1]].forEach(([P, x, z, t0, side], i) => {
      const k = clamp01((t - t0) / 0.3);
      if (k <= 0) dance(S, c, P, { x, z, ph: i * 0.6, expr: "dazed", e: 0.5 });
      else { fallen(S, c, P, { x, z, k, side, expr: "dazed" }); if (k >= 1) stars(S, c, [x - side * 1.45, 0.85, z + 0.1], "stE" + i, 0.5); }
    });
    [[FOLK[10], -1.7, -2.6], [FOLK[11], 2.0, -2.4]].forEach(([P, x, z], i) => dance(S, c, P, { x, z, ph: i, expr: "pained", e: 0.55 }));
  },
});
// ================================================================ 26. "E tem relato de quem dançou até MORRER." A dancer lies still; the others don't stop.
shot({
  name: "morrer", set: "cidade", ...TOWNG, a: C(12, 1), b: C(13, 0),
  cam: cam2([-1.3, 1.45, 3.9], [-1.35, 0.75, -0.2], 44, [-1.3, 1.4, 3.6], [-1.35, 0.73, -0.2], 43, 2),
  act(S, c) {
    const t = c.t;
    S.reset();
    fallen(S, c, FOLK[3], { x: -0.6, z: -0.2, k: 1, side: 1, expr: "sleepy", lid: 1 });
    [[FOLK[2], -2.7, -2.6], [FOLK[9], -0.4, -3.0], [FOLK[6], 0.4, -1.8]].forEach(([P, x, z], i) => dance(S, c, P, { x, z, ph: i * 0.5, expr: "pained", e: 0.6 }));
    popF(S, this, c, "morrerS", 760, 380, (p) => fxStamp2(p, "ATÉ MORRER", "", "#5a1a1e", "#fbf6ea"), tMorrer, 540, 1520, 0.74, { d: 1.0, slam: true, dur: 0.16, rot: -0.04 });
  },
});
// ================================================================ 27. "Aí a cidade mudou de ideia:" The council turns around.
shot({
  name: "mudou", set: "interior", ...ROOM, a: C(13, 0), b: C(13, 1),
  cam: officeCam(),
  act(S, c) {
    const t = c.t;
    [[CAST.cons2, -0.72], [CAST.cons1, 0.0], [CAST.cons3, 0.72]].forEach(([P, x], i) => person(S, c, P, { x, y: 0.6, z: -3.35, mode: "sit",
      expr: t < tMudou ? "nervous" : i === 1 ? "stern" : "shout", arms: t < tMudou ? "cross" : i === 1 ? "raiseL" : "pointL", armK: t * 6 + i, swaps: [tMudou] }));
  },
});
// ================================================================ 28. "PROIBIU música e dança." The decree; PROIBIDO.
shot({
  name: "proibiu", set: "mesa", ...DESK, a: C(13, 1), b: C(14, 0),
  cam: shaken(deskCam(), tProibiu, 0.03),
  act(S, c) {
    const k = smooth((c.u - 0.02) / 0.3), kl = q(clamp01((c.t - this.a) / 0.5), 3);
    paper(S, "dec" + kl, 720, 960, (p) => fxDecreto(p, kl), k);
    popF(S, this, c, "proibS", 760, 380, (p) => fxBigStamp(p, "PROIBIDO", "#c8242c", ""), tProibiu, 540, 800, 0.8, { d: 1.0, slam: true, dur: 0.16, rot: -0.12 });
  },
});
// ================================================================ 29. "E levou os dançarinos pra rezar num santuário na montanha." The procession up the hill to the chapel.
shot({
  name: "santuario", set: "santuario", ...TOWN, a: C(14, 0), b: C(15, 0),
  cam: cam2([13, 5.5, 12], [0.5, 5.2, -14], 46, [12.2, 5.6, 10.8], [0.5, 5.4, -14], 45, 3),
  act(S, c) {
    const u = c.u, walkers = [CAST.padre, FOLK[0], CAST.troffea, FOLK[1], FOLK[4], FOLK[5], FOLK[8]];
    walkers.forEach((P, i) => {
      const k = 0.47 - i * 0.055 + 0.012 * u, A = PATH(k), Bp = PATH(k + 0.01);
      const dx = Bp[0] - A[0], dz = Bp[2] - A[2], l = Math.hypot(dx, dz);
      person(S, c, P, { x: A[0], y: A[1], z: A[2], expr: i === 0 ? "stern" : ["dazed", "pained", "sleepy"][i % 3], mode: "march", view: "side", dir: [dx / l, dz / l], phase: (c.t * 0.9 + i * 0.27) % 1 });
    });
    popF(S, this, c, "santS", 760, 380, (p) => fxStamp2(p, "SANTUÁRIO", "", "#2f5a7a", "#fbf6ea"), tSantuario, 540, 420, 0.62, { d: 1.0, dur: 0.16 });
  },
});
// ================================================================ 30. "Em setembro... a dança acabou." The square, calm; SETEMBRO; ACABOU.
shot({
  name: "setembro", set: "cidade", ...TOWNG, a: C(15, 0), b: C(15, 2),
  cam: squareCam(1),
  act(S, c) {
    const t = c.t;
    S.reset();
    [[FOLK[0], -8.0, 14.0], [FOLK[5], -4.0, 14.2], [CAST.troffea, -6.0, 10.6], [FOLK[9], -8.6, 8.6], [FOLK[2], -3.4, 8.4]].forEach(([P, x, z], i) =>
      person(S, c, P, { x, y: 0, z, expr: t < tAcabou ? "sleepy" : "relief_open", arms: t < tAcabou ? undefined : i % 2 ? "shrug" : "cross", swaps: [tAcabou] }));
    popF(S, this, c, "set", 420, 470, (p) => fxCalendario(p, "1518", "SETEMBRO", "", "#2f5a7a"), tSetembro, 850, 1660, 0.26, { d: 1.0, dur: 0.15 });
    popF(S, this, c, "acabou", 760, 380, (p) => fxStamp2(p, "ACABOU", "", "#2f7a3a", "#fbf6ea"), tAcabou, 520, 420, 0.66, { d: 1.0, slam: true, dur: 0.16, rot: -0.05 });
  },
});
// ================================================================ 31. "E ninguém sabe por quê." Frau Troffea, puzzled; question marks.
shot({
  name: "porque", set: "cidade", ...TOWN, a: C(15, 2), b: C(16, 0),
  cam: cam2([HOME[0] + 0.06, 1.48, HOME[2] + 1.6], [HOME[0], 1.4, HOME[2]], 40, [HOME[0] + 0.06, 1.48, HOME[2] + 1.45], [HOME[0], 1.41, HOME[2]], 39, 2),
  act(S, c) {
    const t = c.t;
    S.reset();
    person(S, c, CAST.troffea, { x: HOME[0], y: 0, z: HOME[2], expr: t < tQue ? "suspicious" : "dazed", arms: "shrug", swaps: [tNinguem, tQue], still: true });
    [[300, 420, 0], [800, 380, 0.15], [560, 300, 0.3]].forEach(([x, y, dt], i) => popF(S, this, c, "q" + i, 220, 300, (p) => fxQ(p, "#f4cf3a"), tQue + dt - 0.2, x, y, 0.18, { d: 0.8, dur: 0.14, rot: (i - 1) * 0.2 }));
  },
});
// ================================================================ 32. "Fungo no pão?" The bread under the magnifier; mould.
shot({
  name: "fungo", set: "mesa", ...DESK, a: C(16, 0), b: C(16, 1),
  cam: deskCam(1),
  act(S, c) {
    const km = q(clamp01((c.t - tFungo) / 0.5), 6);
    flat(S, "paoM" + km, 600, 360, (p) => fxPao(p, { mold: km }), 0.0, 0.012, -0.05, 0.7, 0.42, 0.04);
    popF(S, this, c, "lupaP", 300, 300, (p) => fxMagnifier(p), tPao16, 640, 700, 0.42, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 33. "Ou o medo de um povo que já sofria demais?" Townsfolk huddled; the thought cloud.
shot({
  name: "medo", set: "cidade", ...TOWNG, a: C(16, 1), b: C(17, 0),
  cam: cam2([0.2, 1.55, 3.6], [0.1, 1.3, -1.2], 44, [0.2, 1.55, 3.3], [0.1, 1.31, -1.2], 43, 2),
  act(S, c) {
    const t = c.t;
    S.reset();
    [[FOLK[6], -0.7, -1.3], [FOLK[7], 0.1, -1.0], [FOLK[8], 0.9, -1.4]].forEach(([P, x, z], i) => person(S, c, P, { x, y: 0, z, expr: t < tSofria ? "nervous" : "pained", arms: i === 1 ? "cross" : "shrug", swaps: [tMedo, tSofria] }));
    popF(S, this, c, "pensa", 900, 420, (p) => fxPensa(p, "FOME, DOENÇA,", "MEDO..."), tMedo, 540, 380, 0.86, { d: 1.0, dur: 0.16 });
  },
});
// ================================================================ 34. "E você: foi o pão ou foi a cabeça? Comenta aí." YOU between the bread and the brain; then you start dancing too.
shot({
  name: "voce", set: "cidade", ...TOWN, a: C(17, 0), b: DURATION,
  cam: cam2([0.0, 1.5, 5.0], [0.0, 1.32, 1.2], 44, [0.0, 1.5, 4.7], [0.0, 1.33, 1.2], 43, 3),
  act(S, c) {
    const t = c.t;
    S.reset();
    if (t < tComenta) person(S, c, CAST.voce, { x: 0, y: 0, z: 1.2, expr: t < tPao17 ? "smile" : "suspicious", arms: t < tPao17 ? "hips" : "shrug", swaps: [tPao17, tCabeca] });
    else dance(S, c, CAST.voce, { x: 0, z: 1.2, expr: "shock", e: smooth((t - tComenta) / 0.3) });
    popF(S, this, c, "paoV", 600, 360, (p) => fxPao(p, { mold: 0.6 }), tPao17, 190, 1060, 0.3, { d: 1.0, dur: 0.15, rot: -0.08 });
    popF(S, this, c, "cerebro", 400, 320, (p) => fxCerebro(p), tCabeca, 890, 1060, 0.26, { d: 1.0, dur: 0.15, rot: 0.08 });
    popF(S, this, c, "coment", 700, 320, (p) => fxComment(p, "PÃO OU CABEÇA?", "COMENTA AÍ"), tVoce + 0.1, 540, 360, 0.84, { dur: 0.16 });
  },
});

// ---------------- sound cues ----------------
export const CUES = {
  psiu: 0.1, parar: tParar, dancar0: tDancar0, pior: tPior, estras: tEstras, y1518: t1518, verao: tVerao, fome: tFome, mulher: tMulher,
  comeca: tComeca, sem: tSem, inteiro: tInteiro, desmaia: tDesmaia, seguinte: tSeguinte, novo: tNovo, semana: tSemana, trinta: tTrinta,
  imagina: tImagina, janela: tJanela, vizinho: tVizinho, tres: tTres, medicos7: tMedicos7, diag: tDiag, sangue: tSangue, remedio8: tRemedio8,
  mais: tMais, saloes: tSaloes, palco: tPalco, pagou: tPagou, musicos: tMusicos, detalhe: tDetalhe, piorou: tPiorou, mes: tMes, quatro: tQuatro,
  caindo: tCaindo, exaustao: tExaustao, relato: tRelato, morrer: tMorrer, mudou: tMudou, proibiu: tProibiu, levou: tLevou, rezar: tRezar,
  santuario: tSantuario, montanha: tMontanha, setembro: tSetembro, acabou: tAcabou, ninguem: tNinguem, que: tQue, fungo: tFungo, pao16: tPao16,
  medo: tMedo, sofria: tSofria, voce: tVoce, pao17: tPao17, cabeca: tCabeca, comenta: tComenta,
  cuts: SHOTS.map((s) => s.a), sets: SHOTS.map((s) => s.set), names: SHOTS.map((s) => s.name), lights: SHOTS.map((s) => s.light),
  starts: Object.fromEntries(SHOTS.map((s) => [s.name, s.a])),
};

// ---------------- timeline helpers ----------------
for (const s of SHOTS) { s.fa = Math.round(s.a * FPS); s.fb = Math.min(TOTAL, Math.round(s.b * FPS)); s.dur = s.b - s.a; }
SHOTS[SHOTS.length - 1].fb = TOTAL;
SHOTS.forEach((s, i) => { if (i > 0 && s.xf === undefined && SHOTS[i - 1].set !== s.set) s.xf = 3; });
export const FLASH_AT = tParar;
export const shotAt = (f) => SHOTS.find((s) => f >= s.fa && f < s.fb) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f) => {
  const s = shotAt(f), i = SHOTS.indexOf(s);
  if (s.xf && i > 0 && f < s.fa + s.xf) return [{ shot: SHOTS[i - 1], alpha: 1 }, { shot: s, alpha: (f - s.fa + 1) / (s.xf + 1) }];
  return [{ shot: s, alpha: 1 }];
};
/** short white flashes: NÃO PARA, MAIS DANÇA, PROIBIDO */
const FLASHES = [[tParar + 0.02, 0.3], [tMais + 0.02, 0.3], [tProibiu + 0.02, 0.25]];
export const flashAt = (f) => { let v = 0; for (const [t0, a] of FLASHES) { const d = f - Math.round(t0 * FPS); if (d >= 0 && d < 4) v = Math.max(v, a * [1, 0.58, 0.29, 0.11][d]); } return v; };
export { V, LINES, W, keyCam, inFront };
