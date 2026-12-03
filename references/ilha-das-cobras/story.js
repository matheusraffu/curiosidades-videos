// Shot plan for "A ilha das cobras" (Queimada Grande, SP), timed to timing.js (narration 60.7 s, 18 lines). Lines:
// 0 hook (an island in Brazil FORBIDDEN to you), 1 the reason isn't what you think, 2 Queimada Grande, São Paulo coast,
// 3 the nickname: Snake Island, 4 a lancehead found NOWHERE else, 5 no rats: they learned to hunt BIRDS, 6 the internet swears:
// ONE snake per square metre, 7 imagine stepping off the boat... a snake at every step, 8 the catch: that's 400 THOUSAND
// snakes, 9 scientists estimate a few THOUSAND, 10 the keeper who died with his family, snakes through the window?, 11 LEGEND,
// 12 the twist: the ban isn't only to protect you from the snakes, 13 it protects the snakes... from YOU, 14 endangered;
// smugglers posing as scientists, 15 black market: up to 30 THOUSAND dollars each, 16 the most dangerous animal... is us,
// 17 would you step on it? comment.
// Places: mato (forest floor x 0, clearing x 16, landing x -40, lighthouse x 40), ilha (the island from the sea), mesa (desk).
import * as THREE from "three";
import { DURATION, PHRASES } from "./timing.js";
import { fxBigStamp, fxStamp2, fxRibbon, fxQ, fxSpark, fxShh, fxTitle, fxComment, fxSweat, fxMagnifier, fxName, fxGlobe, fxPensa,
  fxJararaca, fxPassaro, fxRato, fxMapaIlha, fxPostCobra, fxMetro, fxDolar, fxSetaVoce } from "./src/toonx.js";
import { lidAt } from "./cast.js";
import { LOG, BRANCH, LAND, FAROL, ILHA } from "./world.js";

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

// ---------------- the snakes, the bird ----------------
const q = (x, n) => Math.round((x ?? 0) * n) / n;
/** a jararaca card standing on P (ground contact point), width w. o = fxJararaca options plus seed (tongue rhythm),
 *  appear (pops up from the ground at that time), face ("yaw" default), kind, rot */
const cobra = (S, c, P, w, o = {}) => {
  const t = c.t;
  if (o.appear !== undefined && t < o.appear) return;
  const seed = o.seed ?? 0;
  const tf = o.tongue ?? (Math.sin(t * 5.2 + seed * 1.7) > 0.62 ? 1 : 0);
  const oo = { pose: o.pose ?? "coil", mood: o.mood ?? "happy", tongue: q(tf, 2), look: q(o.look, 2), wave: q(o.wave, 1), flip: !!o.flip, blush: !!o.blush, tw: tf > 0 ? q(t, 6) : 0 };
  const key = `cob_${oo.pose}_${oo.mood}_${oo.tongue}_${oo.look}_${oo.wave}_${oo.flip ? 1 : 0}_${oo.blush ? 1 : 0}_${oo.tw}`;
  let sc = 1;
  if (o.appear !== undefined) { const k = (t - o.appear) / 0.2; sc = k >= 1 ? 1 : 0.35 + 0.65 * easeOut(k) + 0.16 * Math.sin(clamp01(k) * Math.PI); }
  const ww = w * sc, h = (ww * 560) / 640;
  S.cast.fx({ key, cw: 640, ch: 560, draw: (p) => fxJararaca(p, oo), x: P[0], y: P[1] + h * 0.42, z: P[2], w: ww, h, face: o.face ?? "yaw", kind: o.kind, rot: o.rot ?? 0 });
};
/** the bird perched at P (feet), width w */
const passaro = (S, c, P, w, o = {}) => {
  const oo = { mood: o.mood ?? "happy", flap: q(o.flap, 4), flip: !!o.flip }, h = (w * 360) / 400;
  S.cast.fx({ key: `ave_${oo.mood}_${oo.flap}_${oo.flip ? 1 : 0}`, cw: 400, ch: 360, draw: (p) => fxPassaro(p, oo), x: P[0], y: P[1] + h * 0.37, z: P[2], w, h, face: "yaw" });
};
const LOGP = (s) => [LOG.x + 0.989 * s, LOG.y + 0.06, LOG.z - 0.149 * s]; // a point on top of the fallen log
const BIRD = [1.55, BRANCH.y + 0.07, BRANCH.z];
// the island dome (same shape as world.js) for sprinkling snakes on it
const domeY = (x, z) => { const dx = (x - ILHA.x) / ILHA.R, dz = (z - ILHA.z) / (ILHA.R * 0.78), k = 1 - dx * dx - dz * dz; return k > 0 ? -3 + (ILHA.H + 3) * Math.sqrt(k) : -3; };
const DOTS = (() => { const out = []; let s = 7; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 44; i++) { const a = r() * Math.PI * 2, f = Math.sqrt(r()) * 0.85, x = ILHA.x + Math.cos(a) * f * ILHA.R, z = ILHA.z + Math.sin(a) * f * ILHA.R * 0.78; out.push([x, domeY(x, z) + 1.5, z, r()]); }
  return out; })();

// ---------------- cast (nobody real) ----------------
const CAST = {
  // "você": the viewer, a tourist in an orange T-shirt and a green cap
  voce: { o: { jacket: "#f08a3c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#2fa35a", hair: "#2b1d16", skin: "#d9a07c" }, seed: 241 },
  // a snake biologist: white coat, khaki cap
  cient: { o: { jacket: "#f4f1ea", pants: "#5a6a3a", boots: "#5a3b2a", hat: "cap", cap: "#c9a26a", hair: "#3a2a20", skin: "#c99067", buttons: "#9aa0aa" }, seed: 503 },
  // the smuggler in a borrowed white coat: bowler hat, thin moustache, red tie
  traf: { o: { jacket: "#f4f1ea", pants: "#2a2a34", boots: "#1e1e22", hat: "bowler", hatCol: "#1a1a20", hair: "#1e1410", skin: "#e2b28c", moustache: "#1e1410", tie: "#c8392f", buttons: "#9aa0aa" }, seed: 517 },
  // the lighthouse keeper of the legend, his wife and their boy
  farol: { o: { jacket: "#2c3e5a", pants: "#2c3e5a", boots: "#1e1e22", hat: "cap", cap: "#22304a", hair: "#6a4a2a", skin: "#f0c9a4", moustache: "#6a4a2a", buttons: "#d9c46a" }, seed: 431 },
  esposa: { o: { jacket: "#c8392f", pants: "#3a3340", boots: "#3b2a22", hat: "long", hair: "#5a3a22", dress: "#c8392f", skin: "#eec39d" }, seed: 433 },
  filho: { o: { jacket: "#f4cf3a", pants: "#3b5b9a", boots: "#f4f1ea", hat: "hair", hair: "#6a4a2a", skin: "#f0c9a4", build: "kid" }, seed: 437 },
};
export { CAST, person };

// ---------------- word times ----------------
const tIlha0 = R(0, "ilha"), tProib = R(0, "proibida"), tVoce0 = R(0, "você");
const tMotivo = R(1, "motivo"), tPensa = R(1, "pensa");
const tQueimada = R(2, "queimada"), tLitoral = R(2, "litoral"), tPaulo = R(2, "paulo");
const tApelido = R(3, "apelido"), tCobras3 = R(3, "cobras");
const tJararaca = R(4, "jararaca"), tNenhum = R(4, "nenhum"), tMundo = R(4, "mundo");
const tRato = R(5, "rato"), tAprenderam = R(5, "aprenderam"), tPassarinho = R(5, "passarinho");
const tInternet = R(6, "internet"), tJura = R(6, "jura"), tUma = R(6, "uma"), tQuadrado = R(6, "quadrado");
const tImagina = R(7, "imagina"), tVoce7 = R(7, "você"), tBarco = R(7, "barco"), tPasso = R(7, "passo"), tCobra7 = R(7, "cobra");
const tDetalhe = R(8, "detalhe"), tQuatro = R(8, "quatrocentas"), tMil8 = R(8, "mil");
const tCientistas = R(9, "cientistas"), tMilhares = R(9, "milhares");
const tFaroleiro = R(10, "faroleiro"), tFamilia = R(10, "família"), tJanela = R(10, "janela");
const tLenda = R(11, "lenda");
const tVirada = R(12, "virada"), tProibicao = R(12, "proibição"), tVoce12 = R(12, "você"), tCobras12 = R(12, "cobras");
const tProteger13 = R(13, "proteger"), tVoce13 = R(13, "você");
const tIlhoa = R(14, "jararaca-ilhoa"), tExtincao = R(14, "extinção"), tTraficante = R(14, "traficante"), tFingindo = R(14, "fingindo"), tCientista14 = R(14, "cientista");
const tMercado = R(15, "mercado"), tFalam = R(15, "falam"), tTrinta = R(15, "trinta"), tDolares = R(15, "dólares");
const tSeja = R(16, "seja"), tIlha16 = R(16, "ilha"), tBicho = R(16, "bicho"), tPerigoso = R(16, "perigoso"), tNos = R(16, "nós");
const tVoce17 = R(17, "você"), tPisaria = R(17, "pisaria"), tComenta = R(17, "comenta");

export const SHOTS = [];
const shot = (o) => { o.id = SHOTS.length + 1; o.dof ??= () => ({ cInf: 3 }); SHOTS.push(o); return o; };
const deskCam = (k = 0) => (u) => keyCam([{ t: 0, pos: [0.0, 1.78, 0.56], look: [0, 0, 0.2], fov: 45 }, { t: 3.0, pos: [0.0, 1.66 - 0.04 * k, 0.54], look: [0, 0, 0.2], fov: 44 }], u);
const BOATP = [-47.6, 0.6];               // the boat beside the landing rock (bow toward +z)
const DECK = [0.75, 0.93, -0.25];         // the tourist's spot on deck (starboard, by the rock)
const SN = [0, 0, 0];                     // the hero snake's spot on the forest floor

// ================================================================ 1. HOOK A: "Espera." The jararaca whispers (close, forest floor).
shot({
  name: "hookA", set: "mato", light: "forest", a: 0, b: C(0, 1), sun: { az: 150, el: 55 },
  cam: (u) => keyCam([{ t: 0, pos: [0.2, 0.52, 1.08], look: [0.16, 0.47, 0], fov: 38, roll: 0.03 }, { t: 0.9, pos: [0.19, 0.52, 0.98], look: [0.16, 0.48, 0], fov: 37 }], u),
  act(S, c) {
    S.reset();
    cobra(S, c, SN, 0.75, { mood: "sly", seed: 1 });
    popF(S, this, c, "psiu", 500, 300, (p) => fxShh(p), 0.1, 800, 560, 0.4, { d: 0.5, dur: 0.14 });
  },
});
// ================================================================ 2. HOOK B: "Tem uma ilha no Brasil PROIBIDA pra você." The landing sign; the stamp.
shot({
  name: "hookB", set: "mato", light: "forest", a: C(0, 1), b: C(1, 0), sun: { az: 120, el: 45 },
  cam(u) { const c = keyCam([{ t: 0, pos: [-47.4, 2.3, 3.6], look: [-43.0, 1.2, -2.8], fov: 46, roll: -0.09 }, { t: 0.28, pos: [-44.95, 1.75, 0.8], look: [-41.0, 1.32, -1.95], fov: 44 }, { t: 2.9, pos: [-44.75, 1.75, 0.62], look: [-41.0, 1.34, -1.95], fov: 43 }], u);
    c.pos[1] += shake(u + this.a, tProib, 0.05, 0.3); return c; },
  act(S, c) {
    S.reset();
    popF(S, this, c, "proibStamp", 760, 380, (p) => fxBigStamp(p, "PROIBIDA!", "#d42a2a", "#fbf6ea"), tProib, 540, 1290, 0.84, { d: 2.0, slam: true, dur: 0.16, rot: -0.07 });
    cobra(S, c, [-41.06, 2.05, -1.97], 0.72, { pose: "low", mood: "sly", seed: 2, appear: tVoce0 - 0.05 });
  },
});
// ================================================================ 3. "E o motivo não é o que você pensa." YOU on the boat, puzzled.
shot({
  name: "motivo", set: "mato", light: "forest", a: C(1, 0), b: C(2, 0), sun: { az: 140, el: 45 },
  cam: (u) => keyCam([{ t: 0, pos: [-44.6, 1.85, 0.85], look: [-46.85, 1.88, 0.3], fov: 44 }, { t: 2.6, pos: [-44.8, 1.85, 0.75], look: [-46.85, 1.89, 0.3], fov: 43 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    S.pose(S.boat, BOATP, 0, t, 0.5, 0);
    const d = on(S.boat, DECK);
    person(S, c, CAST.voce, { x: d[0], y: d[1], z: d[2], expr: t < tMotivo ? "neutral" : t < tPensa ? "confused" : "suspicious", arms: t < tPensa ? "hips" : "shrug", swaps: [tMotivo, tPensa] });
    popF(S, this, c, "motivoQ", 220, 300, (p) => fxQ(p, "#f4cf3a"), tMotivo, 820, 470, 0.2, { dur: 0.14, until: tPensa - 0.05 });
    popF(S, this, c, "pensaCloud", 900, 420, (p) => fxPensa(p, "É POR CAUSA", "DAS COBRAS?"), tPensa, 540, 400, 0.86, { dur: 0.18 });
  },
});
// ================================================================ 4. "Queimada Grande," The island from the sea.
shot({
  name: "queimada", set: "ilha", light: "sea", a: C(2, 0), b: C(2, 1), sun: { az: 130, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [150, 62, 170], look: [-6, 26, -300], fov: 40 }, { t: 1.4, pos: [140, 60, 150], look: [-6, 26, -300], fov: 39 }], u),
  act(S, c) {
    S.reset();
    S.pose(S.boat, [70, 20], 2.4, c.t, 1, 0);
    popF(S, this, c, "queimadaT", 900, 300, (p) => fxTitle(p, "QUEIMADA GRANDE", "LITORAL DE SÃO PAULO"), tQueimada + 0.05, 540, 360, 0.84, { dur: 0.15 });
  },
});
// ================================================================ 5. "no litoral de São Paulo." The map: the coast, the island, 33 km.
shot({
  name: "litoral", set: "mesa", light: "room", a: C(2, 1), b: C(3, 0), sun: { az: 140, el: 60 },
  cam: deskCam(),
  act(S, c) {
    const t = c.t, k = easeOut((t - (this.a + 0.04)) / 0.4), ks = Math.round(clamp01((t - tLitoral) / 0.9) * 10) / 10;
    flat(S, "mapaIlha" + ks, 720, 960, (p) => fxMapaIlha(p, ks), 0.0, 0.012, -0.86 + 0.9 * k, 0.6, 0.8, 0.1 * (1 - k) - 0.02);
  },
});
// ================================================================ 6. "O apelido?" Snakes peeking out on the forest floor.
shot({
  name: "apelido", set: "mato", light: "forest", a: C(3, 0), b: C(3, 1), sun: { az: 150, el: 55 },
  cam: (u) => keyCam([{ t: 0, pos: [-0.05, 0.55, 2.5], look: [-0.15, 0.36, -1.0], fov: 50 }, { t: 1.2, pos: [-0.05, 0.56, 2.3], look: [-0.15, 0.37, -1.0], fov: 49 }], u),
  act(S, c) {
    S.reset();
    cobra(S, c, LOGP(0.45), 0.55, { pose: "up", mood: "sly", seed: 3, flip: true });
    cobra(S, c, [0.5, 0, -0.85], 0.6, { mood: "smug", seed: 4 });
    cobra(S, c, [-0.55, 0, -0.1], 0.55, { pose: "low", mood: "happy", seed: 5 });
    popF(S, this, c, "apelidoQ", 220, 300, (p) => fxQ(p, "#f4cf3a"), tApelido, 540, 460, 0.2, { dur: 0.14 });
  },
});
// ================================================================ 7. "Ilha das COBRAS." Snakes everywhere; the title slams.
shot({
  name: "cobras", set: "mato", light: "forest", a: C(3, 1), b: C(4, 0), sun: { az: 150, el: 55 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0.0, 0.72, 2.6], look: [-0.1, 0.36, -1.0], fov: 50 }, { t: 1.4, pos: [0.0, 1.0, 3.2], look: [-0.1, 0.34, -1.1], fov: 50 }], u);
    c.pos[1] += shake(u + this.a, tCobras3, 0.04, 0.3); return c; },
  act(S, c) {
    S.reset();
    const a = this.a;
    cobra(S, c, LOGP(0.45), 0.55, { pose: "up", mood: "sly", seed: 3, flip: true });
    cobra(S, c, [0.5, 0, -0.85], 0.6, { mood: "smug", seed: 4 });
    cobra(S, c, [-0.55, 0, -0.1], 0.55, { pose: "low", mood: "happy", seed: 5 });
    [[1.25, -0.2, "coil", "happy"], [-1.4, -0.7, "up", "sly"], [0.95, -2.2, "coil", "laugh"], [-1.9, -2.6, "coil", "smug"], [1.7, -1.4, "low", "sly"], [-0.2, -2.9, "up", "happy"], [0.2, 0.6, "low", "smug"]]
      .forEach(([x, z, pose, mood], i) => cobra(S, c, [x, 0, z], 0.55, { pose, mood, seed: 6 + i, flip: x > 0.6 && pose !== "low", appear: a + 0.15 + i * 0.09 }));
    popF(S, this, c, "ilhaCobrasT", 900, 300, (p) => fxTitle(p, "ILHA DAS", "COBRAS!"), tCobras3, 540, 380, 0.84, { slam: true, dur: 0.16, rot: -0.04 });
  },
});
// ================================================================ 8. "Lá vive uma jararaca que não existe em NENHUM outro lugar do mundo." The star; the globe.
shot({
  name: "jararaca", set: "mato", light: "forest", a: C(4, 0), b: C(5, 0), sun: { az: 150, el: 55 },
  cam: (u) => keyCam([{ t: 0, pos: [0.22, 0.6, 1.55], look: [0.14, 0.44, 0], fov: 40 }, { t: 3.6, pos: [0.2, 0.56, 1.25], look: [0.14, 0.45, 0], fov: 39 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    cobra(S, c, SN, 0.75, { mood: t < tNenhum ? "happy" : "laugh", blush: t > tNenhum, seed: 1 });
    popF(S, this, c, "nomeTag", 900, 240, (p) => fxName(p, "JARARACA-ILHOA", "Bothrops insularis"), tJararaca, 540, 1330, 0.84, { d: 0.8, dur: 0.15, until: tNenhum - 0.05 });
    popF(S, this, c, "globe" + (Math.round(t * 10) % 80), 560, 560, (p) => fxGlobe(p, t), tNenhum, 270, 420, 0.36, { d: 0.7, dur: 0.16 });
    popF(S, this, c, "soAqui", 760, 380, (p) => fxStamp2(p, "SÓ EXISTE", "AQUI!", "#1f8f3a", "#fbf6ea"), tNenhum + 0.35, 540, 1320, 0.8, { d: 0.8, slam: true, dur: 0.16, rot: -0.06 });
  },
});
// ================================================================ 9. "Sem rato pra comer," No mice here.
shot({
  name: "semrato", set: "mato", light: "forest", a: C(5, 0), b: C(5, 1), sun: { az: 150, el: 55 },
  cam: (u) => keyCam([{ t: 0, pos: [-0.12, 0.62, 1.75], look: [0.05, 0.42, 0], fov: 42 }, { t: 1.4, pos: [-0.1, 0.61, 1.6], look: [0.05, 0.43, 0], fov: 41 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    cobra(S, c, SN, 0.75, { mood: t < tRato ? "happy" : "sad", seed: 1, tongue: 0 });
    popF(S, this, c, "rato", 480, 360, (p) => fxRato(p, true), tRato, 560, 520, 0.5, { d: 0.9, dur: 0.15 });
  },
});
// ================================================================ 10. "elas aprenderam a caçar PASSARINHO." The bird on the branch.
shot({
  name: "passarinho", set: "mato", light: "forest", a: C(5, 1), b: C(6, 0), sun: { az: 150, el: 55 },
  cam: (u) => keyCam([{ t: 0, pos: [1.32, 0.92, 1.2], look: [1.45, 0.86, -1.2], fov: 44 }, { t: 2.0, pos: [1.33, 0.92, 1.05], look: [1.45, 0.87, -1.2], fov: 43 }], u),
  act(S, c) {
    S.reset();
    const t = c.t, scared = t > tPassarinho;
    cobra(S, c, [1.3, 0, -0.85], 0.8, { pose: scared ? "up" : "coil", mood: scared ? "smug" : "sly", look: 0.6, seed: 2, tongue: scared ? 1 : undefined });
    passaro(S, c, BIRD, 0.4, { mood: scared ? "scared" : "happy", flap: scared ? 0.5 + 0.5 * Math.sin(t * 30) : 0 });
  },
});
// ================================================================ 11. "A internet jura:" The viral post on a phone.
shot({
  name: "internet", set: "mesa", light: "room", a: C(6, 0), b: C(6, 1), sun: { az: 140, el: 60 },
  cam: deskCam(1),
  act(S, c) {
    const t = c.t, k = easeOut((t - (this.a + 0.04)) / 0.35), lk = Math.round(clamp01((t - tInternet) / 0.9) * 8) / 8;
    flat(S, "post" + lk, 560, 980, (p) => fxPostCobra(p, lk), 0.0, 0.012, -0.8 + 0.8 * k, 0.48, 0.84, -0.06 * (1 - k) + 0.03);
  },
});
// ================================================================ 12. "UMA cobra por metro quadrado." The clearing marked in square metres, a snake in each.
const GRID = []; for (let r = 0; r < 5; r++) for (let col = 0; col < 4; col++) GRID.push([14.5 + col * 1.0, -5.4 + r * 1.0, r * 4 + col]);
shot({
  name: "metro", set: "mato", light: "forest", a: C(6, 1), b: C(7, 0), sun: { az: 140, el: 55 },
  cam: (u) => keyCam([{ t: 0, pos: [16.0, 3.4, 2.6], look: [16.0, 0.2, -3.2], fov: 46 }, { t: 2.0, pos: [16.0, 3.2, 2.2], look: [16.0, 0.2, -3.2], fov: 45 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    for (const [x, z, i] of GRID) {
      flat(S, i === 17 ? "metroL" : "metro", 400, 400, (p) => fxMetro(p, i === 17), x, 0.012, z, 0.96, 0.96, 0);
      const first = i === 17, ta = first ? tUma : tUma + 0.25 + ((i * 7) % 19) * 0.045;
      cobra(S, c, [x, 0.02, z - 0.1], 0.5, { pose: "coil", mood: ["happy", "sly", "smug", "laugh"][i % 4], seed: i, flip: i % 2 === 1, appear: ta });
    }
  },
});
// ================================================================ 13. "Imagina você descendo do barco..." YOU step onto the rock.
shot({
  name: "descendo", set: "mato", light: "forest", a: C(7, 0), b: C(7, 1), sun: { az: 140, el: 45 },
  cam: (u) => keyCam([{ t: 0, pos: [-42.3, 1.8, 2.9], look: [-46.1, 1.55, 0.35], fov: 48 }, { t: 2.0, pos: [-42.5, 1.8, 2.7], look: [-45.9, 1.55, 0.35], fov: 47 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    S.pose(S.boat, BOATP, 0, t, 0.5, 0);
    const d = on(S.boat, DECK), k = smooth((t - (tBarco - 0.4)) / 1.0);
    const x = lerp(d[0], -45.25, k), y = lerp(d[1], LAND.y + 0.08, k) + 0.12 * Math.sin(Math.PI * k), z = lerp(d[2], 0.35, k);
    person(S, c, CAST.voce, { x, y, z, expr: t < tVoce7 ? "smile" : "grin", arms: t < tVoce7 ? "hips" : "wave2", armK: t * 6, mode: k > 0.02 && k < 0.98 ? "stroll" : "stand", phase: t * 2.2, swaps: [tVoce7] });
    popAt(S, c, "setaVoce", 420, 520, (p) => fxSetaVoce(p), tVoce7, [x, y + 2.25, z], 0.42, 0.52, { dur: 0.15 });
  },
});
// ================================================================ 14. "e cada passo, uma cobra." Snakes pop under every step.
shot({
  name: "passo", set: "mato", light: "forest", a: C(7, 1), b: C(8, 0), sun: { az: 140, el: 45 },
  cam: (u) => keyCam([{ t: 0, pos: [-42.3, 1.5, 2.75], look: [-44.7, 1.22, 0.45], fov: 48 }, { t: 2.0, pos: [-42.4, 1.5, 2.55], look: [-44.6, 1.23, 0.45], fov: 47 }], u),
  act(S, c) {
    S.reset();
    const t = c.t, a = this.a, k = clamp01((t - a) / 1.5);
    S.pose(S.boat, BOATP, 0, t, 0.5, 0);
    const jump = t > tCobra7 ? 0.28 * Math.max(0, Math.sin(Math.min(Math.PI, (t - tCobra7) * 6))) : 0;
    const x = lerp(-45.25, -44.3, k), y = LAND.y + 0.08 + jump, z = lerp(0.35, 0.55, k);
    person(S, c, CAST.voce, { x, y, z, expr: t < tPasso ? "smile" : t < tCobra7 ? "nervous" : "shock", arms: t < tCobra7 ? "hips" : "cheer", armK: t * 8, mode: t < tCobra7 ? "stroll" : "stand", phase: t * 2.6, swaps: [tPasso, tCobra7] });
    cobra(S, c, [-44.95, LAND.y, 0.85], 0.42, { pose: "low", mood: "angry", seed: 3, appear: tPasso });
    cobra(S, c, [-45.2, LAND.y, -0.15], 0.42, { pose: "coil", mood: "sly", seed: 4, flip: true, appear: tPasso + 0.25 });
    cobra(S, c, [-43.95, LAND.y, 0.95], 0.48, { pose: "up", mood: "happy", seed: 5, appear: tCobra7 });
    if (t > tCobra7) sweat(S, c, "sw14", x, y + 1.55, z, 0.06);
  },
});
// ================================================================ 15. "Só que tem um detalhe:" The snake biologist, whispering.
shot({
  name: "detalhe", set: "mato", light: "forest", a: C(8, 0), b: C(8, 1), sun: { az: 150, el: 50 },
  cam: (u) => keyCam([{ t: 0, pos: [0.42, 1.52, 1.5], look: [0.3, 1.42, -0.6], fov: 40 }, { t: 1.4, pos: [0.41, 1.52, 1.35], look: [0.3, 1.43, -0.6], fov: 39 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.cient, { x: 0.3, y: 0, z: -0.6, expr: t < tDetalhe ? "neutral" : "sly", arms: t < tDetalhe ? "hips" : "whisperL", swaps: [tDetalhe] });
    popF(S, this, c, "lupa", 400, 400, (p) => fxMagnifier(p), tDetalhe, 800, 640, 0.3, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 16. "isso daria mais de QUATROCENTAS MIL cobras." The island covered in snakes.
shot({
  name: "quatrocentas", set: "ilha", light: "sea", a: C(8, 1), b: C(9, 0), sun: { az: 120, el: 42 },
  cam(u) { const c = keyCam([{ t: 0, pos: [-150, 95, 40], look: [0, 22, -300], fov: 42 }, { t: 3.2, pos: [-135, 88, 10], look: [0, 22, -300], fov: 41 }], u);
    c.pos[1] += shake(u + this.a, tQuatro, 1.2, 0.35); return c; },
  act(S, c) {
    S.reset();
    DOTS.forEach(([x, y, z, r], i) => cobra(S, c, [x, y, z], 11, { mood: ["happy", "sly", "smug", "laugh"][i % 4], seed: i, flip: r > 0.5, tongue: 0, appear: tQuatro - 0.2 + r * 0.9 }));
    popF(S, this, c, "quatroT", 900, 300, (p) => fxTitle(p, "MAIS DE 400 MIL", "COBRAS?!"), tQuatro, 540, 380, 0.86, { slam: true, dur: 0.16, rot: 0.04 });
  },
});
// ================================================================ 17. "Os cientistas estimam só alguns MILHARES." The count; MITO.
shot({
  name: "milhares", set: "mato", light: "forest", a: C(9, 0), b: C(10, 0), sun: { az: 140, el: 55 },
  cam: (u) => keyCam([{ t: 0, pos: [16.35, 1.55, 2.3], look: [16.0, 1.15, -1.3], fov: 44 }, { t: 2.6, pos: [16.3, 1.55, 2.0], look: [16.0, 1.16, -1.3], fov: 43 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.cient, { x: 16.0, y: 0, z: -1.3, expr: t < tMilhares ? "smile" : "proud", arms: t < tMilhares ? "pointL" : "hips", pointAng: 0.5 * Math.sin(t * 3), swaps: [tMilhares] });
    [[15.15, -0.9, "coil", "happy", false], [16.85, -0.75, "coil", "sly", true], [15.5, -2.6, "low", "smug", false], [17.1, -2.5, "up", "happy", true]]
      .forEach(([x, z, pose, mood, flip], i) => cobra(S, c, [x, 0, z], 0.5, { pose, mood, flip, seed: 20 + i }));
    popF(S, this, c, "cientTag", 900, 240, (p) => fxName(p, "CIENTISTA", "biólogo de cobras"), tCientistas, 540, 1330, 0.8, { d: 1.0, dur: 0.15, until: tMilhares - 0.05 });
    popF(S, this, c, "mitoStamp", 760, 380, (p) => fxStamp2(p, "MITO!", "SÓ ALGUNS MILHARES", "#d42a2a", "#fbf6ea"), tMilhares, 540, 1300, 0.84, { d: 1.0, slam: true, dur: 0.16, rot: -0.06 });
  },
});
// ================================================================ 18. "E o faroleiro morto com a família," Night at the lighthouse: the keeper's family.
const FAM = [[CAST.farol, 38.2, -1.5], [CAST.esposa, 39.05, -1.75], [CAST.filho, 39.8, -1.35]];
shot({
  name: "faroleiro", set: "mato", light: "nightF", a: C(10, 0), b: C(10, 1), sun: { az: 150, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [37.6, 1.7, 5.6], look: [39.8, 2.6, -4.0], fov: 46 }, { t: 1.8, pos: [37.7, 1.7, 5.0], look: [39.8, 2.62, -4.0], fov: 45 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    S.night(true, t);
    FAM.forEach(([P, x, z], i) => person(S, c, P, { x, y: 0, z, expr: t < tFamilia ? "neutral" : "nervous", arms: i === 0 ? "hips" : undefined, swaps: [tFamilia] }));
  },
});
// ================================================================ 19. "por cobras que entraram pela janela?" Snakes climbing to the window.
const WIN = [FAROL.house[0] + 1.7, 1.75, FAROL.house[1] + 2.27];
shot({
  name: "janela", set: "mato", light: "nightF", a: C(10, 1), b: C(11, 0), sun: { az: 150, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [41.3, 1.5, 1.6], look: [40.75, 1.3, -3.7], fov: 46 }, { t: 1.8, pos: [41.28, 1.52, 1.3], look: [40.75, 1.32, -3.7], fov: 45 }], u),
  act(S, c) {
    S.reset();
    const t = c.t, a = this.a, cl = clamp01((t - a) / 1.6);
    S.night(true, t);
    person(S, c, CAST.farol, { x: WIN[0] + 1.35, y: 0, z: WIN[2] + 1.1, expr: t < tJanela ? "nervous" : "shock", arms: t < tJanela ? undefined : "shrug", swaps: [tJanela] });
    [[-0.3, 0.05, 0.0, 1.35], [0.32, -0.25, 0.3, 1.5]].forEach(([dx, y0, lag, rot], i) => {
      const k = clamp01(cl * 1.3 - lag), y = lerp(y0, WIN[1] - 0.95, k);
      cobra(S, c, [WIN[0] + dx, y, WIN[2] + 0.05 + 0.01 * i], 0.8, { pose: "low", mood: i === 1 ? "smug" : "sly", seed: 30 + i, face: 0, kind: "lit", rot: rot });
    });
    popF(S, this, c, "janelaQ", 220, 300, (p) => fxQ(p, "#f4cf3a"), tJanela, 300, 520, 0.2, { d: 1.2, dur: 0.14 });
  },
});
// ================================================================ 20. "LENDA." The stamp; the family laughs it off.
shot({
  name: "lenda", set: "mato", light: "nightF", a: C(11, 0), b: C(12, 0), sun: { az: 150, el: 40 },
  cam(u) { const c = keyCam([{ t: 0, pos: [37.8, 1.7, 5.2], look: [39.6, 2.3, -4.0], fov: 46 }, { t: 1.0, pos: [37.85, 1.7, 5.0], look: [39.6, 2.32, -4.0], fov: 45 }], u);
    c.pos[1] += shake(u + this.a, tLenda, 0.05, 0.3); return c; },
  act(S, c) {
    S.reset();
    const t = c.t;
    S.night(true, t);
    FAM.forEach(([P, x, z], i) => person(S, c, P, { x, y: 0, z, expr: t < tLenda + 0.15 ? "nervous" : i === 1 ? "relief_open" : "laugh", arms: t < tLenda + 0.15 ? undefined : "cheer", armK: t * 6 + i, swaps: [tLenda + 0.15] }));
    popF(S, this, c, "lendaStamp", 760, 380, (p) => fxBigStamp(p, "LENDA!", "#d42a2a", "#fbf6ea"), tLenda, 540, 560, 0.8, { d: 1.4, slam: true, dur: 0.16, rot: -0.08 });
  },
});
// ================================================================ 21. "Agora, a virada:" Back to day: the snake turns to us.
shot({
  name: "virada", set: "mato", light: "forest", a: C(12, 0), b: C(12, 2), sun: { az: 150, el: 55 },
  cam: (u) => keyCam([{ t: 0, pos: [-0.6, 0.55, 1.1], look: [0.4, 0.42, -0.2], fov: 40, roll: 0.12 }, { t: 0.3, pos: [0.16, 0.52, 1.1], look: [0.14, 0.44, 0], fov: 39 }, { t: 1.6, pos: [0.15, 0.52, 1.0], look: [0.14, 0.45, 0], fov: 38 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    cobra(S, c, SN, 0.75, { mood: t < tVirada ? "sly" : "smug", seed: 1 });
    popF(S, this, c, "viradaR", 1000, 320, (p) => fxRibbon(p, "A VIRADA!", "#f4cf3a", "#8a1f1f"), tVirada, 540, 1340, 0.86, { d: 0.55, dur: 0.15 });
  },
});
// ================================================================ 22. "a proibição não é só pra proteger você das cobras." YOU, relieved; a snake on the rock.
shot({
  name: "protegeVoce", set: "mato", light: "forest", a: C(12, 2), b: C(13, 0), sun: { az: 140, el: 45 },
  cam: (u) => keyCam([{ t: 0, pos: [-44.1, 1.55, 2.0], look: [-46.85, 1.62, 0.35], fov: 48 }, { t: 3.3, pos: [-44.35, 1.55, 1.8], look: [-46.85, 1.63, 0.35], fov: 47 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    S.pose(S.boat, BOATP, 0, t, 0.5, 0);
    const d = on(S.boat, DECK);
    person(S, c, CAST.voce, { x: d[0], y: d[1], z: d[2], expr: t < tVoce12 ? "neutral" : "proud", arms: t < tVoce12 ? "cross" : "hips", swaps: [tVoce12] });
    popAt(S, c, "setaVoce", 420, 520, (p) => fxSetaVoce(p), tVoce12, [d[0], d[1] + 2.25, d[2]], 0.42, 0.52, { dur: 0.15 });
    cobra(S, c, [-45.3, LAND.y, 0.55], 0.45, { pose: "coil", mood: "scared", seed: 6, flip: true, appear: tCobras12 - 0.05 });
  },
});
// ================================================================ 23. "É pra proteger as cobras..." The snakes huddle; PROTEGIDA.
shot({
  name: "protegeCobras", set: "mato", light: "forest", a: C(13, 0), b: C(13, 1), sun: { az: 150, el: 55 },
  cam: (u) => keyCam([{ t: 0, pos: [0.02, 0.42, 1.75], look: [0.0, 0.3, 0], fov: 44 }, { t: 1.6, pos: [0.02, 0.42, 1.6], look: [0.0, 0.31, 0], fov: 43 }], u),
  act(S, c) {
    S.reset();
    cobra(S, c, [-0.3, 0, -0.15], 0.42, { mood: "scared", seed: 7, look: 0.4 });
    cobra(S, c, [0.3, 0, -0.25], 0.42, { mood: "scared", seed: 8, flip: true, look: -0.4 });
    cobra(S, c, [0.02, 0, 0.12], 0.4, { pose: "low", mood: "sad", seed: 9 });
    popF(S, this, c, "protegida", 760, 380, (p) => fxStamp2(p, "ESPÉCIE", "PROTEGIDA", "#1f8f3a", "#fbf6ea"), tProteger13, 540, 420, 0.78, { d: 0.8, slam: true, dur: 0.16, rot: -0.05 });
  },
});
// ================================================================ 24. "de VOCÊ." YOU, from the snakes' eye level.
shot({
  name: "deVoce", set: "mato", light: "forest", a: C(13, 1), b: C(14, 0), sun: { az: 150, el: 55 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0.12, 0.28, 1.15], look: [0.0, 1.35, -1.4], fov: 52 }, { t: 1.0, pos: [0.12, 0.28, 1.05], look: [0.0, 1.37, -1.4], fov: 51 }], u);
    c.pos[1] += shake(u + this.a, tVoce13, 0.03, 0.3); return c; },
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.voce, { x: 0.0, y: 0, z: -1.4, expr: t < tVoce13 ? "confused" : "nervous", arms: t < tVoce13 ? "hips" : "shrug", swaps: [tVoce13] });
    cobra(S, c, [0.22, 0, 0.32], 0.4, { mood: "scared", seed: 10, flip: true, tongue: 0 });
    popF(S, this, c, "deVoceStamp", 760, 380, (p) => fxBigStamp(p, "DE VOCÊ!", "#d42a2a", "#fbf6ea"), tVoce13, 540, 1250, 0.82, { d: 0.6, slam: true, dur: 0.16, rot: 0.06 });
  },
});
// ================================================================ 25. "A jararaca-ilhoa tá ameaçada de EXTINÇÃO," Alone on the log.
shot({
  name: "extincao", set: "mato", light: "forest", a: C(14, 0), b: C(14, 1), sun: { az: 150, el: 55 },
  cam: (u) => keyCam([{ t: 0, pos: [-0.78, 0.86, 0.15], look: [-0.86, 0.66, -1.75], fov: 42 }, { t: 2.6, pos: [-0.8, 0.84, -0.1], look: [-0.86, 0.67, -1.75], fov: 41 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    cobra(S, c, LOGP(0.42), 0.62, { mood: t < tExtincao ? "neutral" : "sad", seed: 11, tongue: 0 });
    popF(S, this, c, "extincaoStamp", 760, 380, (p) => fxStamp2(p, "AMEAÇADA", "DE EXTINÇÃO", "#d42a2a", "#fbf6ea"), tExtincao, 540, 1330, 0.84, { d: 0.9, slam: true, dur: 0.16, rot: -0.06 });
  },
});
// ================================================================ 26. "e já teve traficante fingindo ser cientista." The fake scientist.
shot({
  name: "traficante", set: "mato", light: "forest", a: C(14, 1), b: C(15, 0), sun: { az: 150, el: 50 },
  cam: (u) => keyCam([{ t: 0, pos: [-0.2, 1.5, 1.7], look: [-0.3, 1.36, -0.8], fov: 42 }, { t: 2.4, pos: [-0.21, 1.5, 1.45], look: [-0.3, 1.37, -0.8], fov: 41 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.traf, { x: -0.3, y: 0, z: -0.8, expr: t < tFingindo ? "sly" : t < tCientista14 ? "wink" : "smug", arms: t < tCientista14 ? "whisperL" : "hips", swaps: [], still: true }); // close-up: no reaction squash (it reads as a one-frame glitch)
    popF(S, this, c, "trafQ", 220, 300, (p) => fxQ(p, "#f4cf3a"), tTraficante + 0.1, 820, 480, 0.2, { dur: 0.14 });
    popF(S, this, c, "falsoTag", 900, 240, (p) => fxName(p, "CIENTISTA", "(só que não)"), tCientista14, 540, 1320, 0.8, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 27. "No mercado ilegal, falam em até TRINTA MIL dólares por uma." Night; the money.
shot({
  name: "mercado", set: "mato", light: "nightF", a: C(15, 0), b: C(16, 0), sun: { az: 150, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [0.1, 1.5, 1.8], look: [0.0, 1.35, -0.8], fov: 42 }, { t: 3.6, pos: [0.08, 1.5, 1.45], look: [0.0, 1.36, -0.8], fov: 41 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.traf, { x: 0.0, y: 0, z: -0.8, expr: t < tTrinta ? "sly" : "grin", arms: t < tTrinta ? "cross" : "cheer", armK: t * 6, swaps: [tFalam, tTrinta] });
    popF(S, this, c, "dolar", 640, 420, (p) => fxDolar(p), tFalam, 800, 1110, 0.4, { d: 1.0, dur: 0.16, rot: 0.08 });
    popF(S, this, c, "trintaT", 900, 300, (p) => fxTitle(p, "ATÉ US$ 30 MIL", "POR UMA COBRA"), tTrinta, 540, 380, 0.86, { slam: true, dur: 0.16, rot: -0.04 });
  },
});
// ================================================================ 28. "Ou seja: na Ilha das Cobras," The island at sunset.
shot({
  name: "ouseja", set: "ilha", light: "seaG", a: C(16, 0), b: C(16, 2), sun: { az: 200, el: 12 },
  cam: (u) => keyCam([{ t: 0, pos: [210, 34, 110], look: [-6, 32, -300], fov: 40 }, { t: 2.2, pos: [196, 34, 86], look: [-6, 32, -300], fov: 39 }], u),
  act(S, c) {
    S.reset();
    S.pose(S.boat, [40, -120], 1.2, c.t, 1, 0);
  },
});
// ================================================================ 29. "o bicho mais perigoso..." The snake looks at us.
shot({
  name: "perigoso", set: "mato", light: "forest", a: C(16, 2), b: C(16, 3), sun: { az: 150, el: 55 },
  cam: (u) => keyCam([{ t: 0, pos: [0.19, 0.5, 1.1], look: [0.15, 0.45, 0], fov: 38 }, { t: 1.5, pos: [0.18, 0.5, 0.98], look: [0.15, 0.46, 0], fov: 37 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    cobra(S, c, SN, 0.75, { mood: t < tPerigoso ? "neutral" : "sly", seed: 1, look: t < tPerigoso ? 0 : -0.6 });
    popF(S, this, c, "perigosoQ", 220, 300, (p) => fxQ(p, "#f4cf3a"), tPerigoso, 830, 520, 0.2, { d: 0.5, dur: 0.14 });
  },
});
// ================================================================ 30. "somos nós." The humans; the stamp.
shot({
  name: "somosNos", set: "mato", light: "forest", a: C(16, 3), b: C(17, 0), sun: { az: 150, el: 50 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0.0, 1.42, 2.7], look: [0.0, 1.22, -0.9], fov: 44 }, { t: 1.0, pos: [0.0, 1.42, 2.55], look: [0.0, 1.23, -0.9], fov: 43 }], u);
    c.pos[1] += shake(u + this.a, tNos, 0.04, 0.3); return c; },
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.voce, { x: -0.45, y: 0, z: -0.9, expr: t < tNos ? "confused" : "shock", arms: t < tNos ? "hips" : "shrug", swaps: [tNos] });
    person(S, c, CAST.traf, { x: 0.45, y: 0, z: -1.0, expr: t < tNos ? "sly" : "nervous", arms: t < tNos ? "cross" : "shrug", swaps: [tNos + 0.05] });
    cobra(S, c, [0.62, 0, 0.75], 0.5, { mood: "smug", seed: 12, flip: true });
    popF(S, this, c, "nosStamp", 760, 380, (p) => fxBigStamp(p, "SOMOS NÓS!", "#d42a2a", "#fbf6ea"), tNos, 540, 420, 0.84, { d: 1.2, slam: true, dur: 0.16, rot: -0.07 });
  },
});
// ================================================================ 31. "E você: pisaria nessa ilha? Comenta aí." (back to the hook)
shot({
  name: "voce", set: "mato", light: "forest", a: C(17, 0), b: DURATION, sun: { az: 140, el: 45 },
  cam: (u) => keyCam([{ t: 0, pos: [-43.7, 1.35, 3.3], look: [-46.3, 1.55, 0.45], fov: 50 }, { t: 2.8, pos: [-43.85, 1.35, 3.0], look: [-46.3, 1.56, 0.45], fov: 49 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    S.pose(S.boat, BOATP, 0, t, 0.5, 0);
    const d = on(S.boat, DECK);
    person(S, c, CAST.voce, { x: d[0], y: d[1], z: d[2], expr: t < tPisaria ? "nervous" : "confused", arms: t < tPisaria ? "hips" : "shrug", swaps: [tPisaria] });
    cobra(S, c, [-45.05, LAND.y, 1.05], 0.6, { mood: t < tComenta ? "sly" : "laugh", seed: 13, flip: true });
    popF(S, this, c, "pisaria", 700, 320, (p) => fxComment(p, "PISARIA AQUI?", "COMENTA AÍ"), tVoce17 + 0.1, 540, 280, 0.8, { dur: 0.16 });
  },
});

// ---------------- sound cues ----------------
export const CUES = {
  psiu: 0.1, ilha0: tIlha0, proib: tProib, voce0: tVoce0, motivo: tMotivo, pensa: tPensa, queimada: tQueimada, litoral: tLitoral, paulo: tPaulo,
  apelido: tApelido, cobras3: tCobras3, jararaca: tJararaca, nenhum: tNenhum, mundo: tMundo, rato: tRato, aprenderam: tAprenderam,
  passarinho: tPassarinho, internet: tInternet, jura: tJura, uma: tUma, quadrado: tQuadrado, imagina: tImagina, voce7: tVoce7, barco: tBarco,
  passo: tPasso, cobra7: tCobra7, detalhe: tDetalhe, quatro: tQuatro, mil8: tMil8, cientistas: tCientistas, milhares: tMilhares,
  faroleiro: tFaroleiro, familia: tFamilia, janela: tJanela, lenda: tLenda, virada: tVirada, proibicao: tProibicao, voce12: tVoce12,
  cobras12: tCobras12, proteger13: tProteger13, voce13: tVoce13, ilhoa: tIlhoa, extincao: tExtincao, traficante: tTraficante,
  fingindo: tFingindo, cientista14: tCientista14, mercado: tMercado, falam: tFalam, trinta: tTrinta, dolares: tDolares, seja: tSeja,
  ilha16: tIlha16, bicho: tBicho, perigoso: tPerigoso, nos: tNos, voce17: tVoce17, pisaria: tPisaria, comenta: tComenta,
  cuts: SHOTS.map((s) => s.a), sets: SHOTS.map((s) => s.set), names: SHOTS.map((s) => s.name), lights: SHOTS.map((s) => s.light),
  starts: Object.fromEntries(SHOTS.map((s) => [s.name, s.a])),
};

// ---------------- timeline helpers ----------------
for (const s of SHOTS) { s.fa = Math.round(s.a * FPS); s.fb = Math.min(TOTAL, Math.round(s.b * FPS)); s.dur = s.b - s.a; }
SHOTS[SHOTS.length - 1].fb = TOTAL;
const placeOf = (s) => s.set + (s.set === "mato" ? Math.round(s.cam(0).pos[0] / 20) : "");
SHOTS.forEach((s, i) => { if (i > 0 && s.xf === undefined && placeOf(SHOTS[i - 1]) !== placeOf(s)) s.xf = 3; });
export const FLASH_AT = tProib;
export const shotAt = (f) => SHOTS.find((s) => f >= s.fa && f < s.fb) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f) => {
  const s = shotAt(f), i = SHOTS.indexOf(s);
  if (s.xf && i > 0 && f < s.fa + s.xf) return [{ shot: SHOTS[i - 1], alpha: 1 }, { shot: s, alpha: (f - s.fa + 1) / (s.xf + 1) }];
  return [{ shot: s, alpha: 1 }];
};
/** short white flashes: PROIBIDA, LENDA, DE VOCÊ, SOMOS NÓS */
const FLASHES = [[tProib + 0.02, 0.35], [tLenda + 0.02, 0.3], [tVoce13 + 0.02, 0.28], [tNos + 0.02, 0.3]];
export const flashAt = (f) => { let v = 0; for (const [t0, a] of FLASHES) { const d = f - Math.round(t0 * FPS); if (d >= 0 && d < 4) v = Math.max(v, a * [1, 0.58, 0.29, 0.11][d]); } return v; };
export { V, LINES, W, keyCam, inFront };
