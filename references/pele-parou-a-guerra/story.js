// Shot plan for "O Pelé parou uma guerra?" (Nigeria, 1969), timed to timing.js (narration 62.6 s, 17 lines). Lines: 0 hook
// (they say Pelé STOPPED a war), 1 there's a problem with this story, 2 1969: Nigeria at civil war, 3 the government on one
// side, Biafra on the other, a region that wanted to be a country, 4 Santos arrives on an African tour, 5 the legend: both
// sides stopped fighting for 48 hours, 6 just to watch the King, 7 imagine you, a soldier, leaving the trench for the stadium,
// 8 the match did happen: Lagos, 2-2, two goals by Pelé, 9 the catch, 10 researchers read the Nigerian papers of those days,
// 11 not ONE line about a truce, 12 it gets worse: his 1977 autobiography doesn't even mention it, 13 decades later he wrote:
// "I'm not sure it's entirely true", 14 still, the legend went round the world, 15 the King stopped many things... but this
// war, probably not, 16 did you believe it? comment.
// Places: frente (the front line in the savanna), estadio (the stadium in Lagos), mesa (the desk from above: maps, papers).
import * as THREE from "three";
import { DURATION, PHRASES } from "./timing.js";
import { fxScore, fxBigStamp, fxStamp2, fxRibbon, fxQ, fxGol, fxSpark, fxShh, fxYear, fxTitle, fxComment, fxMagnifier, fxCheck, fxGlobe, fxRadio,
  fxMapaNG, fxFlagNG, fxFlagBiafra, fxJornalNG, fxAutobio, fxCitacao, fxBandeiraBranca, fxCoroa, fxNewsLenda } from "./src/toonx.js";
import { lidAt } from "./cast.js";
import { SCORE, BALL_R, FLAG_GOV, FLAG_BIA, RADIO } from "./world.js";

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
const held = (S, key, cw, ch, draw, x, y, z, w, rot = 0) => S.cast.fx({ key, cw, ch, draw, x, y, z, w, h: (w * ch) / cw, rot });
const spark = (S, c, t0, P, size = 0.3) => { const k = (c.t - t0) / 0.55; if (k > 0 && k < 1) S.cast.fx({ key: "spark" + Math.round(k * 14), cw: 200, ch: 200, draw: (p) => fxSpark(p, Math.sin(k * Math.PI)), x: P[0], y: P[1], z: P[2], w: size, h: size }); };
const ballAt = (S, P, spin = 0) => { const b = S.ball; b.visible = true; b.position.set(P[0], P[1], P[2]); b.rotation.set(spin, spin * 0.6, spin * 0.3); };
const arc = (A, B, k, h) => { const p = lerp3(A, B, clamp01(k)); p[1] += h * 4 * clamp01(k) * (1 - clamp01(k)); return p; };
const wave = (S, c, key, F, draw) => S.cast.fx({ key: key + (Math.round(c.t * 8) % 40), cw: 450, ch: 320, draw: (p) => draw(p, c.t * 2.5), x: F.x, y: F.y, z: F.z, w: F.w, h: F.h, face: 0, kind: "lit" });

// ---------------- cast (Pelé is the only real person; everyone else is nobody in particular) ----------------
const KW = { shirt: "#ffffff", shorts: "#ffffff", socks: "#ffffff", numCol: "#1e1e22", collar: "#1e1e22" };
const KG = { shirt: "#1f8a4a", shorts: "#ffffff", socks: "#1f8a4a", numCol: "#ffffff", collar: "#ffffff" };
const CAST = {
  pele: { o: { jacket: "#ffffff", pants: "#ffffff", boots: "#24242a", hat: "hair", hair: "#1e1410", skin: "#5a3826", kit: { ...KW, num: 10 } }, seed: 410 },
  s7: { o: { jacket: "#ffffff", pants: "#ffffff", boots: "#24242a", hat: "hair", hair: "#2b1d16", skin: "#c99067", kit: { ...KW, num: 7 } }, seed: 417 },
  s9: { o: { jacket: "#ffffff", pants: "#ffffff", boots: "#24242a", hat: "hair", hair: "#1e1410", skin: "#8d5a3b", kit: { ...KW, num: 9 } }, seed: 429 },
  n5: { o: { jacket: "#1f8a4a", pants: "#ffffff", boots: "#24242a", hat: "hair", hair: "#1e1410", skin: "#5a3826", kit: { ...KG, num: 5 } }, seed: 435 },
  // the two soldiers: the government's (olive, green cap) and Biafra's (khaki, red cap)
  gov: { o: { jacket: "#5a6a3a", pants: "#4a5a32", boots: "#2a2218", hat: "cap", cap: "#3f4f2a", hair: "#1e1410", skin: "#5a3826" }, seed: 451 },
  bia: { o: { jacket: "#7a6a42", pants: "#5a4a2a", boots: "#2a2218", hat: "cap", cap: "#8a2a22", hair: "#1e1410", skin: "#6a4028", moustache: "#1e1410" }, seed: 463 },
};
export { CAST, person };

// ---------------- word times ----------------
const tPele0 = R(0, "pelé"), tParou0 = R(0, "parou"), tGuerra0 = R(0, "guerra");
const tProblema = R(1, "problema"), tHistoria1 = R(1, "história");
const t1969 = R(2, "1969"), tNigeria = R(2, "nigéria"), tGuerra2 = R(2, "guerra");
const tGoverno = R(3, "governo"), tBiafra = R(3, "biafra"), tRegiao = R(3, "região"), tPais = R(3, "país");
const tSantos = R(4, "santos"), tPele4 = R(4, "pelé"), tTurne = R(4, "turnê"), tAfrica = R(4, "áfrica");
const tLenda = R(5, "lenda"), tLados = R(5, "lados"), tPararam = R(5, "pararam"), tQuarenta = R(5, "quarenta"), tHoras = R(5, "horas");
const tRei6 = R(6, "rei"), tJogar = R(6, "jogar");
const tImagina = R(7, "imagina"), tVoce7 = R(7, "você"), tSoldado = R(7, "soldado"), tLargando = R(7, "largando"), tEstadio = R(7, "estádio");
const tJogo = R(8, "jogo"), tAconteceu = R(8, "aconteceu"), tLagos = R(8, "lagos"), tDois8 = R(8, "dois"), tGols = R(8, "gols"), tPele8 = R(8, "pelé");
const tDetalhe = R(9, "detalhe");
const tPesq = R(10, "pesquisadores"), tJornais = R(10, "jornais"), tDias = R(10, "dias");
const tUma = R(11, "uma"), tTregua = R(11, "trégua");
const tEspera12 = R(12, "espera"), tPiora = R(12, "piora"), tAutobio = R(12, "autobiografia"), t1977 = R(12, "1977"), tCita = R(12, "cita");
const tDecadas = R(13, "décadas"), tEscreveu = R(13, "escreveu"), tCerteza = R(13, "certeza"), tVerdade = R(13, "verdade");
const tMesmo = R(14, "mesmo"), tLenda14 = R(14, "lenda"), tMundo = R(14, "mundo");
const tRei15 = R(15, "rei"), tParou15 = R(15, "parou"), tGuerra15 = R(15, "guerra"), tProv = R(15, "provavelmente"), tNao15 = R(15, "não");
const tVoce16 = R(16, "você"), tAcreditava = R(16, "acreditava"), tComenta = R(16, "comenta");
const GOAL1 = tPele8 + 0.15; // Pelé's goal hits the net

// ---------------- the scoreboard: Santos (white) x Nigeria (green) ----------------
const board = (S, o = {}) => {
  const st = { head: o.head ?? "LAGOS · 1969", l: o.l ?? 2, r: o.r ?? 2, clock: o.clock ?? "90'", flash: Math.round((o.flash ?? 0) * 6) / 6, cl: "#f4f1ea", cr: "#1f8a4a", nl: "SAN", nr: "NGA" };
  S.cast.fx({ key: "score|" + JSON.stringify(st), cw: 1000, ch: 640, draw: (p) => fxScore(p, st), x: SCORE.x, y: SCORE.y, z: SCORE.z, w: SCORE.w, h: SCORE.h, face: 0 });
};

export const SHOTS = [];
const shot = (o) => { o.id = SHOTS.length + 1; o.dof ??= () => ({ cInf: 3 }); SHOTS.push(o); return o; };
const GOV = [-2.4, 0, -0.75], BIA = [2.6, 0, -2.25], PEL = [0, 0, 8.0];

// ================================================================ 1. HOOK A: "Espera." A soldier whispers behind the sandbags (close).
shot({
  name: "hookA", set: "frente", light: "sav", a: 0, b: C(0, 1), sun: { az: 200, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [-2.22, 1.5, 1.38], look: [-2.4, 1.43, -0.75], fov: 37, roll: 0.02 }, { t: 1.2, pos: [-2.26, 1.5, 1.2], look: [-2.4, 1.45, -0.75], fov: 36 }], u),
  act(S, c) {
    S.reset();
    person(S, c, CAST.gov, { x: GOV[0], y: GOV[1], z: GOV[2], expr: "sly", arms: "whisperL" });
    popF(S, this, c, "psiu", 500, 300, (p) => fxShh(p), 0.1, 790, 470, 0.42, { dur: 0.14 });
  },
});
// ================================================================ 2. HOOK B: "Dizem que o Pelé PAROU uma guerra." The 10 in the stadium; the stamp.
shot({
  name: "hookB", set: "estadio", light: "stad", a: C(0, 1), b: C(1, 0), sun: { az: 200, el: 40 },
  cam(u) {
    const c = keyCam([{ t: 0, pos: [1.6, 1.3, 12.6], look: [0.4, 1.6, 6.0], fov: 46, roll: -0.05 }, { t: 0.3, pos: [0.4, 1.5, 10.4], look: [0, 1.42, 8.0], fov: 42 }, { t: 2.4, pos: [0.36, 1.5, 10.1], look: [0, 1.44, 8.0], fov: 41 }], u);
    c.pos[1] += shake(u + this.a, tParou0, 0.04, 0.3); return c;
  },
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.pele, { x: PEL[0], y: 0, z: PEL[2], expr: t < tParou0 ? "smile" : "proud", arms: t < tParou0 ? "hips" : "cheer", armK: t * 6, swaps: [tPele0, tParou0] });
    ballAt(S, [0.32, BALL_R, PEL[2] + 0.25]);
    popF(S, this, c, "coroa0", 400, 300, (p) => fxCoroa(p), tPele0, 540, 520, 0.3, { dur: 0.15 });
    popF(S, this, c, "parouStamp", 760, 380, (p) => fxStamp2(p, "PAROU", "UMA GUERRA?", "#d42a2a", "#fbf6ea"), tParou0, 540, 1560, 0.78, { slam: true, dur: 0.16, rot: -0.07 });
  },
});
// ================================================================ 3. "Mas tem um problema nessa história." The desk: MITO OU VERDADE?
shot({
  name: "problema", set: "mesa", light: "room", a: C(1, 0), b: C(2, 0), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 1.7, 0.5], look: [0, 0, 0.1], fov: 45 }, { t: 2.2, pos: [0.0, 1.6, 0.48], look: [0, 0, 0.1], fov: 44 }], u),
  act(S, c) {
    const t = c.t, k = easeOut((t - (this.a + 0.04)) / 0.4);
    flat(S, "jornalNG0", 720, 960, (p) => fxJornalNG(p, 0), 0.0, 0.012, -0.9 + 0.9 * k, 0.62, 0.827, 0.15 * (1 - k) - 0.03);
    popF(S, this, c, "mito", 760, 380, (p) => fxStamp2(p, "MITO", "OU VERDADE?", "#d42a2a", "#fbf6ea"), tProblema, 540, 820, 0.84, { d: 0.7, slam: true, dur: 0.16, rot: -0.1 });
  },
});
// ================================================================ 4. "1969." The front line in the savanna.
shot({
  name: "y1969", set: "frente", light: "sav", a: C(2, 0), b: C(2, 1), sun: { az: 150, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [0.1, 3.2, 12.8], look: [0.1, 1.3, -2.0], fov: 50 }, { t: 2.0, pos: [0.1, 3.0, 12.0], look: [0.1, 1.3, -2.0], fov: 49 }], u),
  act(S, c) {
    S.reset();
    person(S, c, CAST.gov, { x: GOV[0], y: GOV[1], z: GOV[2], expr: "stern", arms: "cross" });
    person(S, c, CAST.bia, { x: BIA[0], y: BIA[1], z: BIA[2], expr: "stern", arms: "cross" });
    wave(S, c, "fgov", FLAG_GOV, fxFlagNG); wave(S, c, "fbia", FLAG_BIA, fxFlagBiafra);
    popF(S, this, c, "y1969", 600, 300, (p) => fxYear(p, 1969), t1969, 540, 400, 0.62, { dur: 0.15 });
  },
});
// ================================================================ 5. "A Nigéria está em GUERRA civil." The map; the stamp.
shot({
  name: "nigeria", set: "mesa", light: "room", a: C(2, 1), b: C(3, 0), sun: { az: 140, el: 60 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0.0, 1.72, 0.32], look: [0, 0, -0.02], fov: 45 }, { t: 2.0, pos: [0.0, 1.64, 0.31], look: [0, 0, -0.02], fov: 44 }], u); c.pos[1] += shake(u + this.a, tGuerra2, 0.02, 0.3); return c; },
  act(S, c) {
    const t = c.t, k = easeOut((t - (this.a + 0.04)) / 0.4);
    flat(S, "mapaNG0", 720, 640, (p) => fxMapaNG(p, 0), 0.0, 0.012, -0.12 - 0.8 * (1 - k), 0.74, 0.658, 0.12 * (1 - k));
    popF(S, this, c, "guerraCivil", 760, 380, (p) => fxStamp2(p, "GUERRA", "CIVIL", "#d42a2a", "#fbf6ea"), tGuerra2, 540, 760, 0.7, { d: 0.7, slam: true, dur: 0.15, rot: -0.08 });
  },
});
// ================================================================ 6. "De um lado, o governo." The government's soldier and flag.
shot({
  name: "governo", set: "frente", light: "sav", a: C(3, 0), b: C(3, 2), sun: { az: 170, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [-2.65, 1.9, 3.3], look: [-2.8, 2.0, -1.0], fov: 50 }, { t: 1.6, pos: [-2.67, 1.9, 3.0], look: [-2.8, 2.01, -1.0], fov: 49 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.gov, { x: GOV[0], y: 0, z: GOV[2], expr: t < tGoverno ? "neutral" : "stern", arms: t < tGoverno ? "hips" : "cross", swaps: [tGoverno] });
    wave(S, c, "fgov", FLAG_GOV, fxFlagNG);
    popF(S, this, c, "govR", 1000, 320, (p) => fxRibbon(p, "GOVERNO", "#f4f1ea", "#1f8a4a"), tGoverno, 540, 360, 0.66, { dur: 0.15 });
  },
});
// ================================================================ 7. "Do outro, Biafra," Biafra's soldier and flag.
shot({
  name: "biafra", set: "frente", light: "sav", a: C(3, 2), b: C(3, 4), sun: { az: 170, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [2.95, 1.9, 1.8], look: [2.95, 2.0, -2.5], fov: 50 }, { t: 1.4, pos: [2.97, 1.9, 1.5], look: [2.95, 2.01, -2.5], fov: 49 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.bia, { x: BIA[0], y: 0, z: BIA[2], expr: t < tBiafra ? "neutral" : "angry", arms: t < tBiafra ? "hips" : "cross", swaps: [tBiafra] });
    wave(S, c, "fbia", FLAG_BIA, fxFlagBiafra);
    popF(S, this, c, "biaR", 1000, 320, (p) => fxRibbon(p, "BIAFRA", "#f4cf3a", "#7a1f12"), tBiafra, 540, 360, 0.6, { dur: 0.15 });
  },
});
// ================================================================ 8. "uma região que queria virar país." The map: Biafra colours in.
shot({
  name: "regiao", set: "mesa", light: "room", a: C(3, 4), b: C(4, 0), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 1.64, 0.31], look: [0, 0, -0.02], fov: 44 }, { t: 2.0, pos: [0.0, 1.56, 0.3], look: [0, 0, -0.02], fov: 43 }], u),
  act(S, c) {
    const t = c.t, k = Math.round(clamp01((t - tRegiao) / 0.8) * 10) / 10;
    flat(S, "mapaNG" + k, 720, 640, (p) => fxMapaNG(p, k), 0.0, 0.012, -0.12, 0.74, 0.658, 0);
    popF(S, this, c, "flagBia" + (Math.round(t * 8) % 40), 450, 320, (p) => fxFlagBiafra(p, t * 2.5), tPais, 790, 1340, 0.36, { d: 0.8, dur: 0.15 });
  },
});
// ================================================================ 9. "E no meio disso chega o Santos do Pelé," The white team walks onto the pitch.
shot({
  name: "santos", set: "estadio", light: "stad", a: C(4, 0), b: C(4, 1), sun: { az: 160, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [0.2, 1.7, 15.5], look: [0, 1.25, 8.0], fov: 46 }, { t: 2.2, pos: [0.2, 1.65, 14.6], look: [0, 1.27, 8.0], fov: 45 }], u),
  act(S, c) {
    S.reset(); S.ball.visible = false;
    const t = c.t, go = (t - this.a) * 0.9;
    for (const [P, x, dz] of [[CAST.s7, -0.9, 0.4], [CAST.pele, 0, 0], [CAST.s9, 0.9, 0.4]])
      person(S, c, P, { x, y: 0, z: 7.0 + dz + go, mode: "stroll", phase: t * 1.5 + x, expr: P === CAST.pele && t > tPele4 ? "grin" : "smile", swaps: [tSantos, tPele4] });
    popF(S, this, c, "santosT", 900, 300, (p) => fxTitle(p, "SANTOS", "1969"), tSantos, 540, 330, 0.8, { dur: 0.15 });
  },
});
// ================================================================ 10. "numa turnê pela África." Pelé waves; the ribbon.
shot({
  name: "turne", set: "estadio", light: "stad", a: C(4, 1), b: C(5, 0), sun: { az: 160, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [0.3, 1.5, 10.6], look: [0, 1.45, 8.0], fov: 42 }, { t: 1.6, pos: [0.32, 1.5, 10.3], look: [0, 1.46, 8.0], fov: 41 }], u),
  act(S, c) {
    S.reset(); S.ball.visible = false;
    const t = c.t;
    person(S, c, CAST.pele, { x: 0, y: 0, z: PEL[2], expr: "grin", arms: "wave2", armK: t * 7, swaps: [tTurne] });
    popF(S, this, c, "turneT", 900, 300, (p) => fxTitle(p, "TURNÊ", "NA ÁFRICA"), tTurne, 540, 330, 0.8, { dur: 0.15 });
  },
});
// ================================================================ 11. "A lenda diz:" The front, quiet; the title.
shot({
  name: "lenda", set: "frente", light: "savG", a: C(5, 0), b: C(5, 1), sun: { az: 200, el: 18 },
  cam: (u) => keyCam([{ t: 0, pos: [0.1, 2.6, 11.6], look: [0.1, 1.35, -2.0], fov: 50 }, { t: 1.2, pos: [0.1, 2.5, 11.2], look: [0.1, 1.35, -2.0], fov: 49 }], u),
  act(S, c) {
    S.reset();
    person(S, c, CAST.gov, { x: GOV[0], y: 0, z: GOV[2], expr: "suspicious", arms: "cross" });
    person(S, c, CAST.bia, { x: BIA[0], y: 0, z: BIA[2], expr: "suspicious", arms: "cross" });
    wave(S, c, "fgov", FLAG_GOV, fxFlagNG); wave(S, c, "fbia", FLAG_BIA, fxFlagBiafra);
    popF(S, this, c, "lendaT", 900, 300, (p) => fxTitle(p, "A LENDA", "DIZ..."), tLenda, 540, 330, 0.8, { dur: 0.15 });
  },
});
// ================================================================ 12. "os dois lados pararam de lutar por QUARENTA E OITO horas..." White flags; 48 HORAS.
shot({
  name: "horas", set: "frente", light: "savG", a: C(5, 1), b: C(6, 0), sun: { az: 200, el: 18 },
  cam(u) { const c = keyCam([{ t: 0, pos: [-2.3, 1.85, 3.6], look: [-2.4, 1.75, -1.0], fov: 50 }, { t: 1.2, pos: [-2.3, 1.85, 3.5], look: [-2.4, 1.75, -1.0], fov: 50 }, { t: 2.3, pos: [2.7, 1.85, 2.4], look: [2.6, 1.75, -2.4], fov: 50 }, { t: 3.4, pos: [2.7, 1.85, 2.2], look: [2.6, 1.75, -2.4], fov: 49 }], u); c.pos[1] += shake(u + this.a, tQuarenta, 0.03, 0.3); return c; },
  act(S, c) {
    S.reset();
    const t = c.t, up = t > tPararam;
    person(S, c, CAST.gov, { x: GOV[0], y: 0, z: GOV[2], expr: up ? "smile" : "stern", arms: up ? "cheer" : "cross", armK: 0, swaps: [tPararam] });
    person(S, c, CAST.bia, { x: BIA[0], y: 0, z: BIA[2], expr: up ? "grin" : "stern", arms: up ? "cheer" : "cross", armK: 0, swaps: [tPararam + 0.15] });
    if (up) { held(S, "bb1" + (Math.round(t * 8) % 30), 360, 420, (p) => fxBandeiraBranca(p, t * 4), GOV[0] + 0.45, 2.15, GOV[2], 0.7);
      held(S, "bb2" + (Math.round(t * 8) % 30), 360, 420, (p) => fxBandeiraBranca(p, t * 4 + 1), BIA[0] + 0.45, 2.15, BIA[2], 0.7); }
    popF(S, this, c, "horas48", 760, 380, (p) => fxStamp2(p, "48 HORAS", "SEM GUERRA?", "#d42a2a", "#fbf6ea"), tQuarenta, 540, 360, 0.84, { slam: true, dur: 0.16, rot: -0.06 });
  },
});
// ================================================================ 13. "só pra ver o Rei jogar." Pelé juggles; the crown.
shot({
  name: "rei", set: "estadio", light: "stad", a: C(6, 0), b: C(7, 0), sun: { az: 170, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [0.35, 1.45, 10.7], look: [0, 1.35, 8.0], fov: 44 }, { t: 1.5, pos: [0.37, 1.45, 10.4], look: [0, 1.36, 8.0], fov: 43 }], u),
  act(S, c) {
    S.reset();
    const t = c.t, ph = (t * 1.6) % 1;
    person(S, c, CAST.pele, { x: 0, y: 0, z: PEL[2], expr: "proud", arms: "hips", swaps: [tRei6] });
    ballAt(S, [0.25, BALL_R + 1.1 * 4 * ph * (1 - ph), PEL[2] + 0.35], t * 8);
    S.cheer(t, 1);
    popF(S, this, c, "coroa", 400, 300, (p) => fxCoroa(p), tRei6, 540, 470, 0.34, { dur: 0.15 });
  },
});
// ================================================================ 14. "Imagina você, soldado," The soldier, close: VOCÊ.
shot({
  name: "imagina", set: "frente", light: "sav", a: C(7, 0), b: C(7, 2), sun: { az: 190, el: 42 },
  cam: (u) => keyCam([{ t: 0, pos: [-2.25, 1.5, 1.45], look: [-2.4, 1.45, -0.75], fov: 38 }, { t: 1.2, pos: [-2.27, 1.5, 1.25], look: [-2.4, 1.46, -0.75], fov: 37 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.gov, { x: GOV[0], y: 0, z: GOV[2], expr: t < tSoldado ? "neutral" : "suspicious", arms: t < tSoldado ? "hips" : "pointL", pointAng: -0.4, swaps: [tVoce7] });
    popF(S, this, c, "voceR", 1000, 320, (p) => fxRibbon(p, "VOCÊ", "#f4cf3a", "#1f3f7a"), tVoce7, 540, 400, 0.5, { dur: 0.15 });
  },
});
// ================================================================ 15. "largando a trincheira pra ir pro estádio." The soldier cheers in the stadium.
shot({
  name: "estadio", set: "estadio", light: "stad", a: C(7, 2), b: C(8, 0), sun: { az: 150, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [18.2, 1.6, 2.4], look: [23.0, 1.7, 0.4], fov: 46 }, { t: 2.4, pos: [18.5, 1.6, 2.1], look: [23.0, 1.72, 0.4], fov: 45 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    S.cheer(t, 1);
    person(S, c, CAST.gov, { x: 22.6, y: 0, z: 0.4, expr: t < tEstadio ? "smile" : "laugh", arms: "cheer", armK: t * 8, swaps: [tLargando, tEstadio] });
    popF(S, this, c, "radio", 440, 480, (p) => fxRadio(p, 1, t), tLargando, 830, 1240, 0.26, { dur: 0.15 });
  },
});
// ================================================================ 16. "E o jogo aconteceu mesmo:" The scoreboard: SANTOS x NIGÉRIA.
shot({
  name: "jogo", set: "estadio", light: "stad", a: C(8, 0), b: C(8, 1), sun: { az: 150, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 6.0, -23.0], look: [0, 10.4, -50.0], fov: 44 }, { t: 1.6, pos: [0.0, 6.4, -25.0], look: [0, 10.6, -50.0], fov: 43 }], u),
  act(S, c) {
    S.reset();
    board(S, { l: 0, r: 0, clock: "0'" });
    popF(S, this, c, "check", 300, 300, (p) => fxCheck(p), tAconteceu, 820, 1300, 0.22, { dur: 0.15 });
  },
});
// ================================================================ 17. "em Lagos, dois a dois," The scoreboard turns 2 x 2.
shot({
  name: "lagos", set: "estadio", light: "stad", a: C(8, 1), b: C(8, 3), sun: { az: 150, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [-1.2, 6.6, -21.5], look: [0, 10.9, -50.0], fov: 45 }, { t: 1.2, pos: [-1.1, 6.8, -22.3], look: [0, 11.0, -50.0], fov: 44 }], u),
  act(S, c) {
    S.reset();
    const t = c.t, d2 = t >= tDois8;
    board(S, { l: d2 ? 2 : 1, r: d2 ? 2 : 1, flash: d2 ? clamp01(1 - (t - tDois8) / 0.5) : 0 });
    popF(S, this, c, "lagosR", 1000, 320, (p) => fxRibbon(p, "LAGOS", "#f4cf3a", "#1f6a3a"), tLagos, 540, 1480, 0.56, { dur: 0.15 });
  },
});
// ================================================================ 18. "com dois gols do Pelé." Pelé shoots, the net bulges: GOL!
shot({
  name: "gols", set: "estadio", light: "stad", a: C(8, 3), b: C(9, 0), sun: { az: 160, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [2.5, 1.35, -21.9], look: [0.0, 1.15, -28.5], fov: 48 }, { t: 1.9, pos: [2.35, 1.35, -22.4], look: [0.0, 1.15, -28.5], fov: 47 }], u),
  act(S, c) {
    S.reset();
    const t = c.t, kick = GOAL1 - 0.45, kb = (t - kick) / 0.45;
    person(S, c, CAST.pele, { x: 0.9, y: 0, z: -25.2, expr: t < GOAL1 ? "stern" : "laugh", arms: t < GOAL1 ? "hips" : "cheer", armK: t * 8, swaps: [kick, GOAL1] });
    if (kb < 1) ballAt(S, kb < 0 ? [0.7, BALL_R, -25.9] : arc([0.7, BALL_R, -25.9], [-0.6, 1.2, -33.6], kb, 0.5), t * 12);
    else ballAt(S, [-0.6, Math.max(BALL_R, 1.2 - 9 * (t - GOAL1) ** 2), -33.6], t * 3);
    if (t > GOAL1) S.bulge(-1, -0.6, 1.2, 0.55 * Math.exp(-(t - GOAL1) / 0.3) * Math.min(1, (t - GOAL1) / 0.06));
    S.cheer(t, t > GOAL1 ? 1 : 0.3);
    const gk = Math.round(((t - GOAL1) * 6) % 6);
    popF(S, this, c, "gol" + gk, 700, 360, (p) => fxGol(p, gk / 6), GOAL1, 540, 400, 0.74, { slam: true, dur: 0.16, rot: -0.05 });
    popF(S, this, c, "doisGols", 900, 300, (p) => fxTitle(p, "2 GOLS", "DO PELÉ"), GOAL1 + 0.35, 540, 1540, 0.78, { dur: 0.15 });
  },
});
// ================================================================ 19. "Só que tem um detalhe:" The paper, the magnifier.
shot({
  name: "detalhe", set: "mesa", light: "room", a: C(9, 0), b: C(10, 0), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 1.5, 0.45], look: [0, 0, 0.12], fov: 45 }, { t: 1.4, pos: [0.0, 1.42, 0.44], look: [0, 0, 0.12], fov: 44 }], u),
  act(S, c) {
    flat(S, "jornalNG0", 720, 960, (p) => fxJornalNG(p, 0), 0.0, 0.012, -0.03, 0.62, 0.827, -0.03);
    popF(S, this, c, "lupa", 400, 400, (p) => fxMagnifier(p), tDetalhe, 620, 820, 0.4, { d: 0.7, dur: 0.15 });
  },
});
// ================================================================ 20. "pesquisadores leram os jornais nigerianos daqueles dias..." Papers pile up; the highlighter.
shot({
  name: "jornais", set: "mesa", light: "room", a: C(10, 0), b: C(11, 0), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 1.78, 0.56], look: [0, 0, 0.2], fov: 45 }, { t: 3.2, pos: [0.0, 1.66, 0.54], look: [0, 0, 0.2], fov: 44 }], u),
  act(S, c) {
    const t = c.t;
    for (const [i, x, z, r, t0] of [[0, -0.32, -0.15, 0.18, this.a], [1, 0.3, -0.05, -0.14, tJornais - 0.1], [2, 0.02, 0.08, 0.04, tDias - 0.2]]) {
      const k = easeOut((t - t0) / 0.35); if (t < t0) continue;
      const kh = i === 2 ? Math.round(clamp01((t - tDias) / 1.2) * 12) / 12 : 0;
      flat(S, "jng" + i + "_" + kh, 720, 960, (p) => fxJornalNG(p, kh), x, 0.012 + i * 0.002, z - 0.8 * (1 - k), 0.56, 0.747, r + 0.3 * (1 - k));
    }
  },
});
// ================================================================ 21. "e não acharam UMA linha sobre trégua." The stamp.
shot({
  name: "tregua", set: "mesa", light: "room", a: C(11, 0), b: C(12, 0), sun: { az: 140, el: 60 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0.0, 1.6, 0.5], look: [0, 0, 0.12], fov: 45 }, { t: 2.4, pos: [0.0, 1.5, 0.48], look: [0, 0, 0.12], fov: 44 }], u); c.pos[1] += shake(u + this.a, tUma, 0.02, 0.3); return c; },
  act(S, c) {
    flat(S, "jng2_1", 720, 960, (p) => fxJornalNG(p, 1), 0.02, 0.016, 0.02, 0.6, 0.8, 0.04);
    popF(S, this, c, "nenhuma", 760, 380, (p) => fxStamp2(p, "NADA", "SOBRE TRÉGUA", "#d42a2a", "#fbf6ea"), tUma, 540, 820, 0.86, { d: 0.7, slam: true, dur: 0.16, rot: -0.1 });
  },
});
// ================================================================ 22. "Mas espera, piora:" The soldier raises a finger; PIORA.
shot({
  name: "piora", set: "frente", light: "sav", a: C(12, 0), b: C(12, 2), sun: { az: 190, el: 42 },
  cam(u) { const c = keyCam([{ t: 0, pos: [2.7, 1.5, -0.1], look: [2.6, 1.44, -2.25], fov: 38 }, { t: 1.6, pos: [2.72, 1.5, -0.3], look: [2.6, 1.45, -2.25], fov: 37 }], u); c.pos[1] += shake(u + this.a, tPiora, 0.03, 0.3); return c; },
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.bia, { x: BIA[0], y: 0, z: BIA[2], expr: t < tPiora ? "sly" : "smug", arms: "raiseL", swaps: [tEspera12, tPiora] });
    popF(S, this, c, "pioraStamp", 760, 380, (p) => fxBigStamp(p, "PIORA!", "#d42a2a", "#fbf6ea"), tPiora, 540, 360, 0.7, { slam: true, dur: 0.15, rot: -0.07 });
  },
});
// ================================================================ 23. "na autobiografia de 1977," The book lands on the desk.
shot({
  name: "autobio", set: "mesa", light: "room", a: C(12, 2), b: C(12, 3), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 1.55, 0.45], look: [0, 0, 0.1], fov: 45 }, { t: 2.8, pos: [0.0, 1.45, 0.44], look: [0, 0, 0.1], fov: 44 }], u),
  act(S, c) {
    const t = c.t, k = easeOut((t - (this.a + 0.04)) / 0.4);
    flat(S, "livro", 520, 700, (p) => fxAutobio(p), 0.0, 0.03, -0.05 - 0.8 * (1 - k), 0.5, 0.673, 0.1 * (1 - k) - 0.05);
  },
});
// ================================================================ 24. "o próprio Pelé nem cita a história." NEM CITA.
shot({
  name: "naocita", set: "mesa", light: "room", a: C(12, 3), b: C(13, 0), sun: { az: 140, el: 60 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0.0, 1.45, 0.44], look: [0, 0, 0.1], fov: 44 }, { t: 2.2, pos: [0.0, 1.38, 0.43], look: [0, 0, 0.1], fov: 43 }], u); c.pos[1] += shake(u + this.a, tCita, 0.02, 0.3); return c; },
  act(S, c) {
    flat(S, "livro", 520, 700, (p) => fxAutobio(p), 0.0, 0.03, -0.05, 0.5, 0.673, -0.05);
    popF(S, this, c, "nemCita", 760, 380, (p) => fxStamp2(p, "NEM", "UMA PALAVRA", "#d42a2a", "#fbf6ea"), tCita, 540, 820, 0.86, { d: 0.7, slam: true, dur: 0.16, rot: -0.09 });
  },
});
// ================================================================ 25. "Décadas depois, ele escreveu:" The title.
shot({
  name: "decadas", set: "mesa", light: "room", a: C(13, 0), b: C(13, 2), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [0.4, 1.6, 0.55], look: [0.3, 0, 0.0], fov: 45 }, { t: 1.8, pos: [0.38, 1.5, 0.53], look: [0.3, 0, 0.0], fov: 44 }], u),
  act(S, c) {
    flat(S, "livro", 520, 700, (p) => fxAutobio(p), 0.1, 0.03, -0.1, 0.5, 0.673, 0.15);
    popF(S, this, c, "decT", 900, 300, (p) => fxTitle(p, "DÉCADAS", "DEPOIS..."), tDecadas, 540, 700, 0.82, { d: 0.7, dur: 0.15 });
  },
});
// ================================================================ 26. "não tenho certeza se é totalmente verdade." The quote.
shot({
  name: "citacao", set: "mesa", light: "room", a: C(13, 2), b: C(14, 0), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 1.5, 0.45], look: [0, 0, 0.1], fov: 45 }, { t: 2.6, pos: [0.0, 1.42, 0.44], look: [0, 0, 0.1], fov: 44 }], u),
  act(S, c) {
    flat(S, "livro", 520, 700, (p) => fxAutobio(p), 0.05, 0.03, -0.05, 0.5, 0.673, 0.08);
    popF(S, this, c, "citacao", 900, 420, (p) => fxCitacao(p), this.a + 0.1, 540, 760, 0.94, { d: 0.7, dur: 0.18, rot: -0.03 });
  },
});
// ================================================================ 27. "Mesmo assim, a lenda correu o mundo." Papers spin in; the globe.
shot({
  name: "mundo", set: "mesa", light: "room", a: C(14, 0), b: C(15, 0), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 1.78, 0.56], look: [0, 0, 0.2], fov: 45 }, { t: 2.6, pos: [0.0, 1.68, 0.55], look: [0, 0, 0.2], fov: 44 }], u),
  act(S, c) {
    const t = c.t;
    flat(S, "livroM", 520, 700, (p) => fxAutobio(p), -0.05, 0.03, -0.05, 0.5, 0.673, 0.12);
    const spin = (t0) => ({ dur: 0.3, rot: -Math.PI * 2 * (1 - easeOut((t - t0) / 0.3)) + 0.1 });
    popF(S, this, c, "lenda0", 600, 780, (p) => fxNewsLenda(p, 0), tLenda14, 330, 700, 0.5, { d: 0.8, ...spin(tLenda14) });
    popF(S, this, c, "lenda1", 600, 780, (p) => fxNewsLenda(p, 1), tMundo - 0.25, 760, 1080, 0.46, { d: 0.75, ...spin(tMundo - 0.25) });
    popF(S, this, c, "globe" + (Math.round(t * 10) % 80), 560, 560, (p) => fxGlobe(p, t), tMundo, 800, 360, 0.36, { d: 0.7, dur: 0.16 });
  },
});
// ================================================================ 28. "O Rei parou muita coisa..." Pelé stops the ball under his foot; the crown.
shot({
  name: "reiParou", set: "estadio", light: "stadG", a: C(15, 0), b: C(15, 1), sun: { az: 200, el: 16 },
  cam: (u) => keyCam([{ t: 0, pos: [0.35, 1.3, 10.8], look: [0, 1.0, 8.0], fov: 46 }, { t: 1.6, pos: [0.37, 1.3, 10.5], look: [0, 1.01, 8.0], fov: 45 }], u),
  act(S, c) {
    S.reset();
    const t = c.t, kb = clamp01((t - this.a) / 0.5);
    person(S, c, CAST.pele, { x: 0, y: 0, z: PEL[2], expr: t < tParou15 ? "smile" : "proud", arms: "hips", swaps: [tRei15, tParou15] });
    ballAt(S, [lerp(1.4, 0.28, easeOut(kb)), BALL_R, PEL[2] + 0.4], (1 - kb) * 10);
    popF(S, this, c, "coroa2", 400, 300, (p) => fxCoroa(p), tRei15, 540, 300, 0.3, { dur: 0.15 });
  },
});
// ================================================================ 29. "mas essa guerra, provavelmente, não." Back at the front: MITO.
shot({
  name: "provavelmente", set: "frente", light: "savG", a: C(15, 1), b: C(16, 0), sun: { az: 200, el: 18 },
  cam(u) { const c = keyCam([{ t: 0, pos: [2.7, 1.85, 2.3], look: [2.6, 1.75, -2.4], fov: 50 }, { t: 0.5, pos: [2.7, 1.85, 2.2], look: [2.6, 1.75, -2.4], fov: 50 }, { t: 1.5, pos: [-2.3, 1.85, 3.5], look: [-2.4, 1.75, -1.0], fov: 50 }, { t: 2.7, pos: [-2.3, 1.85, 3.3], look: [-2.4, 1.75, -1.0], fov: 49 }], u); c.pos[1] += shake(u + this.a, tNao15, 0.03, 0.3); return c; },
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.gov, { x: GOV[0], y: 0, z: GOV[2], expr: t < tNao15 ? "stern" : "angry", arms: "cross", swaps: [tGuerra15, tNao15] });
    person(S, c, CAST.bia, { x: BIA[0], y: 0, z: BIA[2], expr: t < tNao15 ? "stern" : "angry", arms: "cross", swaps: [tGuerra15 + 0.1, tNao15] });
    wave(S, c, "fgov", FLAG_GOV, fxFlagNG); wave(S, c, "fbia", FLAG_BIA, fxFlagBiafra);
    popF(S, this, c, "mitoStamp", 760, 380, (p) => fxBigStamp(p, "MITO!", "#d42a2a", "#fbf6ea"), tNao15, 540, 360, 0.7, { slam: true, dur: 0.16, rot: -0.07 });
  },
});
// ================================================================ 30. "E você: acreditava nessa? Comenta aí." Pelé, close, winks (back to the hook).
shot({
  name: "voce", set: "estadio", light: "stadG", a: C(16, 0), b: DURATION, sun: { az: 200, el: 16 },
  cam: (u) => keyCam([{ t: 0, pos: [0.3, 1.5, 10.2], look: [0, 1.43, 8.0], fov: 40 }, { t: 2.6, pos: [0.32, 1.5, 9.9], look: [0, 1.45, 8.0], fov: 39 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.pele, { x: 0, y: 0, z: PEL[2], expr: t < tAcreditava ? "smile" : t < tComenta ? "sly" : "wink", arms: t < tAcreditava ? "pointL" : t < tComenta ? "shrug" : "wave2", pointAng: -0.4, armK: t * 7, swaps: [tVoce16, tAcreditava, tComenta] });
    ballAt(S, [0.32, BALL_R, PEL[2] + 0.3]);
    popF(S, this, c, "acreditava", 700, 320, (p) => fxComment(p, "ACREDITAVA?", "COMENTA AÍ"), tVoce16 + 0.1, 540, 330, 0.82, { dur: 0.16 });
  },
});

// ---------------- sound cues ----------------
export const CUES = {
  psiu: 0.1, pele0: tPele0, parou0: tParou0, problema: tProblema, y1969: t1969, guerra2: tGuerra2, governo: tGoverno, biafra: tBiafra, regiao: tRegiao,
  pais: tPais, santos: tSantos, turne: tTurne, lenda: tLenda, pararam: tPararam, quarenta: tQuarenta, rei6: tRei6, voce7: tVoce7, soldado: tSoldado,
  largando: tLargando, estadio: tEstadio, aconteceu: tAconteceu, lagos: tLagos, dois8: tDois8, goal1: GOAL1, detalhe: tDetalhe, jornais: tJornais,
  dias: tDias, uma: tUma, piora: tPiora, autobio: tAutobio, cita: tCita, decadas: tDecadas, certeza: tCerteza, lenda14: tLenda14, mundo: tMundo,
  rei15: tRei15, parou15: tParou15, nao15: tNao15, voce16: tVoce16, comenta: tComenta,
  cuts: SHOTS.map((s) => s.a), sets: SHOTS.map((s) => s.set), names: SHOTS.map((s) => s.name),
  starts: Object.fromEntries(SHOTS.map((s) => [s.name, s.a])),
};

// ---------------- timeline helpers ----------------
for (const s of SHOTS) { s.fa = Math.round(s.a * FPS); s.fb = Math.min(TOTAL, Math.round(s.b * FPS)); s.dur = s.b - s.a; }
SHOTS[SHOTS.length - 1].fb = TOTAL;
SHOTS.forEach((s, i) => { if (i > 0 && s.xf === undefined && SHOTS[i - 1].set !== s.set) s.xf = 3; });
export const FLASH_AT = tParou0;
export const shotAt = (f) => SHOTS.find((s) => f >= s.fa && f < s.fb) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f) => {
  const s = shotAt(f), i = SHOTS.indexOf(s);
  if (s.xf && i > 0 && f < s.fa + s.xf) return [{ shot: SHOTS[i - 1], alpha: 1 }, { shot: s, alpha: (f - s.fa + 1) / (s.xf + 1) }];
  return [{ shot: s, alpha: 1 }];
};
/** short white flashes: PAROU, the goal, MITO */
const FLASHES = [[tParou0 + 0.02, 0.35], [GOAL1 + 0.02, 0.3], [tNao15 + 0.02, 0.3]];
export const flashAt = (f) => { let v = 0; for (const [t0, a] of FLASHES) { const d = f - Math.round(t0 * FPS); if (d >= 0 && d < 4) v = Math.max(v, a * [1, 0.58, 0.29, 0.11][d]); } return v; };
export { V, LINES, W, keyCam, inFront };
