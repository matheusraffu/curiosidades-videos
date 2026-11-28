// Shot plan for "Esse preso não tá dormindo" (the 1962 Alcatraz escape), timed to timing.js (narration 67.6 s, 14 lines).
// Lines: 0 hook (a torch on a sleeping prisoner: the head is fake), 1 its owner escaped from Alcatraz, nobody escaped from,
// 2 1962, an island in freezing water, 3 months digging with a spoon and a vacuum-motor drill, 4 the fake heads: paper, soap,
// paint, real hair, 5 imagine YOU on the night round with the torch on that face, 6 June 11: out the hole, up on the roof,
// down to the sea, 7 a raft of 50 raincoats, 8 the morning count finds only heads, 9 never found, 10 the FBI: probably
// drowned, 11 the 2013 letter ("My name is John Anglin..."), 12 inconclusive, 13 did they make it? comment.
// Every reaction lands 2 frames before its word; cameras glide on smootherstep keys; cuts between places dissolve (3 frames).
import * as THREE from "three";
import { DURATION, PHRASES } from "./timing.js";
import { fxDummy, fxVent, fxSpoon, fxDrill, fxRecipe, fxTorch, fxRaft, fxFBI, fxLetter13, fxBigStamp, fxStamp2, fxTitle, fxYear, fxCal,
  fxName, fxComment, fxQ, fxShh, fxSpark, fxPoof, fxMagnifier, fxEnvelope, fxSheet } from "./src/toonx.js";
import { lidAt } from "./cast.js";
import { ISLAND } from "./world.js";

export const FPS = 30;
export const TOTAL = Math.round(DURATION * FPS);
const LEAD = 2 / FPS;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => { const u = clamp01(x); return u * u * u * (u * (u * 6 - 15) + 10); };
const easeOut = (x) => 1 - (1 - clamp01(x)) ** 3;
const easeIn = (x) => clamp01(x) ** 2;
const lerp = (a, b, k) => a + (b - a) * k;
const lerp3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const V = (a) => new THREE.Vector3(...a);

// ---------------- narration lookup ----------------
const LINES = [];
for (const p of PHRASES) { const L = (LINES[p.line] ??= { a: p.a, b: p.b, words: [] }); L.b = p.b; L.words.push(...p.words); }
const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[.,:;!?…"]/g, "").toLowerCase();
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
const deskCam = (keys) => (u) => keyCam(keys, u);

// ---------------- cast helpers ----------------
const CLOSED = ["laugh", "grin", "relief", "smile_closed", "relief_open", "cheer", "wink", "yawn"];
const person = (S, c, P, o) => {
  const lid = o.lid ?? (CLOSED.includes(o.expr) ? 0 : lidAt(c.t, P.seed, o.swaps ?? []));
  const mirror = o.view === "side" ? (o.dir[0] * c.right.x + o.dir[1] * c.right.z) < 0 : false;
  S.cast.add({ o: P.o, seed: P.seed, lid, mirror, view: "front", ...o });
};
const popK = (c, t0, dur = 0.16, slam = false) => { const k = (c.t - t0) / dur; return k < 0 ? -1 : slam ? 1 + 0.9 * (1 - easeOut(k)) : 0.4 + 0.6 * easeOut(k) + 0.12 * Math.sin(clamp01(k) * Math.PI); };
const pop = (S, s, c, key, cw, ch, draw, t0, d, w, h, dx = 0, dy = 0, o = {}) => {
  const sc = popK(c, t0, o.dur ?? 0.16, o.slam);
  if (sc < 0 || (o.until !== undefined && c.t > o.until)) return;
  const P = inFront(s, c.u, d, dx, dy);
  S.cast.fx({ key, cw, ch, draw, x: P.x, y: P.y, z: P.z, w: w * sc, h: h * sc, rot: o.rot ?? 0, kind: o.kind, opacity: o.opacity });
};
/** a card lying on the desk that pops in at t0 */
const flatPop = (S, c, key, cw, ch, draw, t0, x, z, w, h, rot = 0, y = 0.012) => {
  const sc = popK(c, t0, 0.16); if (sc < 0) return;
  S.cast.fx({ key, cw, ch, draw, x, y, z, w: w * sc, h: h * sc, flat: true, rot, kind: "lit" });
};
const flat = (S, key, cw, ch, draw, x, y, z, w, h, rot = 0) => S.cast.fx({ key, cw, ch, draw, x, y, z, w, h, flat: true, rot, kind: "lit" });
const spark = (S, c, t0, P, size = 0.3) => { const k = (c.t - t0) / 0.55; if (k > 0 && k < 1) S.cast.fx({ key: "spark" + Math.round(k * 14), cw: 200, ch: 200, draw: (p) => fxSpark(p, Math.sin(k * Math.PI)), x: P[0], y: P[1], z: P[2], w: size, h: size }); };

// ---------------- cast ----------------
const MORRIS = { o: { jacket: "#8fa9c9", pants: "#4a5260", boots: "#2a2a30", hat: "hair", hair: "#3a2a20", skin: "#e2b28c", buttons: "#e8e4da" }, seed: 401 };
const JOHN = { o: { jacket: "#8fa9c9", pants: "#4a5260", boots: "#2a2a30", hat: "hair", hair: "#8a5a32", skin: "#e9c09c", buttons: "#e8e4da" }, seed: 403 };
const CLAR = { o: { jacket: "#8fa9c9", pants: "#4a5260", boots: "#2a2a30", hat: "hair", hair: "#5a3a22", skin: "#e2a882", buttons: "#e8e4da" }, seed: 405 };
const GUARD = { o: { jacket: "#2c3e5a", pants: "#2c3e5a", boots: "#1e1e22", hat: "cap", cap: "#22304a", hair: "#3a2a20", skin: "#f0c9a4", tie: "#1e1e22", buttons: "#d9c46a", build: "stout", moustache: "#3a2a20" }, seed: 411 };
// "you": the viewer character of the other films, here as a night guard
const VOCEG = { o: { jacket: "#2c3e5a", pants: "#2c3e5a", boots: "#1e1e22", hat: "cap", cap: "#22304a", hair: "#2b1d16", skin: "#d9a07c", tie: "#1e1e22", buttons: "#d9c46a" }, seed: 241 };
export const CAST = { MORRIS, JOHN, CLAR, GUARD, VOCEG };
export { person };

// ---------------- props ----------------
const I = ISLAND;
const HEAD = [1.5, 0.8, -1.68]; // the dummy on its pillow at the back end of the cot
/** the cell's state for this film (the set keeps its state between shots, so every cell shot sets all of it) */
const cell = (S, o = {}) => { S.door.position.x = o.door ?? 0.45; S.lump.visible = o.lump ?? true; S.beam.rotation.y = 0.9 - (o.t ?? 0) * 1.4; };
const dummy = (S, key, k, o = {}) => S.cast.fx({ key: key + Math.round(k * 8), cw: 560, ch: 380, draw: (p) => fxDummy(p, k), x: o.x ?? HEAD[0], y: o.y ?? HEAD[1], z: o.z ?? HEAD[2], w: o.w ?? 0.6, h: (o.w ?? 0.6) * 0.679, rot: o.rot ?? 0 });
const VENT = [-0.9, 0.5, -2.04];
const vent = (S, scrape, open) => S.cast.fx({ key: "vent" + Math.round(scrape * 6) + "_" + Math.round(open * 8), cw: 320, ch: 300, draw: (p) => fxVent(p, scrape, open), x: VENT[0], y: VENT[1], z: VENT[2], w: 0.42, h: 0.394, face: 0, kind: "lit" });

export const SHOTS = [];
const shot = (o) => { o.id = SHOTS.length + 1; SHOTS.push(o); return o; };

// ---------------- word times ----------------
const tEsse = R(0, "esse"), tMentira = R(0, "mentira"), tAlca1 = R(1, "alcatraz"), tNinguem = R(1, "ninguém");
const t1962 = R(2, "1962"), tGelada = R(2, "gelada");
const tMeses = R(3, "meses"), tColher = R(3, "colher"), tFurad = R(3, "furadeira"), tAspir = R(3, "aspirador");
const tEnganar = R(4, "enganar"), tCabecas4 = R(4, "cabeças"), tPapel = R(4, "papel"), tSabao = R(4, "sabão"), tTinta = R(4, "tinta"), tCabelo = R(4, "cabelo");
const tImag = R(5, "imagina"), tLanterna = R(5, "lanterna"), tCara = R(5, "cara");
const t11 = R(6, "11"), tSairam = R(6, "saíram"), tBuraco = R(6, "buraco"), tTelhado = R(6, "telhado"), tDesceram = R(6, "desceram"), tMar = R(6, "mar");
const tBote = R(7, "bote"), t50 = R(7, "50");
const tManha = R(8, "manhã"), tContagem = R(8, "contagem"), tAcharam = R(8, "acharam"), tCabecas8 = R(8, "cabeças");
const tTres9 = R(9, "três"), tNunca = R(9, "nunca"), tVivos = R(9, "vivos"), tMortos = R(9, "mortos");
const tFBI10 = R(10, "fbi"), tAfogaram = R(10, "afogaram");
const t2013 = R(11, "2013"), tCarta = R(11, "carta"), tJohn = R(11, "john"), tAlca11 = R(11, "alcatraz");
const tAnalisou = R(12, "analisou"), tResultado = R(12, "resultado"), tInconc = R(12, "inconclusivo");
const tVoce13 = R(13, "você"), tLado = R(13, "lado"), tComenta = R(13, "comenta");

// ================================================================ 0a. HOOK: "Espera. Esse preso não tá dormindo."
// Night, the cell from the bars: a torch beam on a man asleep under his blanket. The camera creeps in on his face.
shot({
  name: "hookA", set: "cela", light: "cell", a: 0, b: C(0, 2), sun: { az: 140, el: 50 },
  cam: (u) => keyCam([{ t: 0, pos: [1.4, 1.14, -0.15], look: [1.5, 0.8, -1.7], fov: 40 }, { t: 2.9, pos: [1.43, 1.1, -0.35], look: [1.5, 0.8, -1.7], fov: 39 }], u),
  dof: () => ({ cInf: 1.6, focus: HEAD }),
  act(S, c) {
    const t = c.t; cell(S, { t });
    dummy(S, "dumA", 0);
    pop(S, this, c, "torchA", 600, 420, (p) => fxTorch(p), 0, 0.9, 0.42, 0.29, -0.1 + 0.02 * Math.sin(t * 1.3), -0.01, { dur: 0.01, kind: "soft", opacity: 0.6 });
    pop(S, this, c, "psiuA", 500, 300, (p) => fxShh(p), 0.12, 1.2, 0.3, 0.18, 0.08, 0.36, { dur: 0.14, until: tEsse - 0.1 });
  },
});
// ================================================================ 0b. "Essa cabeça é de MENTIRA." (close: the cracks show, FALSA!)
shot({
  name: "hookB", set: "cela", light: "cell", a: C(0, 2), b: C(1, 0), sun: { az: 140, el: 50 },
  cam(u) { const c = keyCam([{ t: 0, pos: [1.45, 1.06, -0.1], look: [1.5, 0.8, -1.7], fov: 40 }, { t: 2.2, pos: [1.47, 1.02, -0.3], look: [1.5, 0.8, -1.7], fov: 38 }], u); c.pos[1] += shake(u + this.a, tMentira, 0.02, 0.3); return c; },
  dof: () => ({ cInf: 1.6, focus: HEAD }),
  act(S, c) {
    const t = c.t; cell(S, { t });
    const k = clamp01((t - tMentira) / 0.3);
    dummy(S, "dumB", k, { rot: -0.12 * smooth((t - tMentira) / 0.5) });
    pop(S, this, c, "torchB", 600, 420, (p) => fxTorch(p), 0, 0.8, 0.36, 0.25, -0.09, -0.01, { dur: 0.01, kind: "soft", opacity: 0.6 });
    pop(S, this, c, "falsa", 760, 380, (p) => fxBigStamp(p, "FALSA!", "#d42a2a", "#fbf6ea"), tMentira, 0.9, 0.27, 0.135, 0.01, 0.2, { slam: true, dur: 0.16, rot: -0.1 }); // the frame is 0.36 m wide here
  },
});
// ================================================================ 1. "E o dono dela fugiu de Alcatraz. A prisão de onde ninguém escapava."
shot({
  name: "ilha", set: "cela", light: "night", a: C(1, 0), b: C(2, 0), sun: { az: 140, el: 30 },
  cam: (u) => keyCam([{ t: 0, pos: [I.x - 70, 10, I.z + 175], look: [I.x + 4, 24, I.z], fov: 42 }, { t: 4.6, pos: [I.x - 58, 11, I.z + 150], look: [I.x + 4, 24, I.z], fov: 40 }], u),
  dof: () => ({ cInf: 0.3, focus: [I.x, 20, I.z] }),
  act(S, c) {
    const t = c.t; cell(S, { t });
    pop(S, this, c, "alcaT", 900, 300, (p) => fxTitle(p, "ALCATRAZ", "SÃO FRANCISCO, EUA"), tAlca1, 3.0, 1.0, 0.333, 0, 0.82, { dur: 0.15 });
    pop(S, this, c, "fugaImp", 760, 380, (p) => fxStamp2(p, "FUGA", "IMPOSSÍVEL", "#d42a2a", "#fbf6ea"), tNinguem, 3.0, 0.9, 0.45, 0, -0.8, { slam: true, dur: 0.16, rot: -0.08 });
  },
});
// ================================================================ 2. "1962. Uma ilha cercada de água gelada."
shot({
  name: "y1962", set: "cela", light: "night", a: C(2, 0), b: C(3, 0), sun: { az: 140, el: 30 },
  cam: (u) => keyCam([{ t: 0, pos: [I.x - 24, 1.6, I.z + 118], look: [I.x - 4, 16, I.z], fov: 44 }, { t: 4.4, pos: [I.x - 22, 1.9, I.z + 104], look: [I.x - 4, 17, I.z], fov: 42 }], u),
  dof: () => ({ cInf: 0.3, focus: [I.x, 20, I.z] }),
  act(S, c) {
    const t = c.t; cell(S, { t });
    pop(S, this, c, "y1962", 600, 300, (p) => fxYear(p, 1962), t1962, 3.0, 0.62, 0.31, 0, 0.92, { dur: 0.15 });
    pop(S, this, c, "gelada", 900, 300, (p) => fxTitle(p, "ÁGUA GELADA", "BAÍA DE SÃO FRANCISCO"), tGelada - 0.3, 3.0, 1.0, 0.333, 0, -0.9, { dur: 0.15 });
  },
});
// ================================================================ 3a. "Três presos passaram meses cavando a parede da cela."
shot({
  name: "cavando", set: "cela", light: "cell", a: C(3, 0), b: C(3, 1), sun: { az: 140, el: 50 },
  cam: (u) => keyCam([{ t: 0, pos: [0.55, 1.45, 1.1], look: [-0.6, 0.95, -1.9], fov: 50 }, { t: 3.2, pos: [0.45, 1.42, 0.8], look: [-0.62, 0.92, -1.9], fov: 48 }], u),
  dof: () => ({ cInf: 1.6, focus: [-0.8, 0.9, -1.8] }),
  act(S, c) {
    const t = c.t; cell(S, { t });
    dummy(S, "dumC", 0);
    const scrape = clamp01((t - (C(3, 0) + 0.3)) / 2.6);
    vent(S, scrape, 0);
    person(S, c, MORRIS, { x: -0.35, y: 0, z: -1.5, expr: "sly", arms: "pointL", pointAng: -0.9 + 0.25 * Math.sin(t * 9) });
    S.cast.fx({ key: "spoonHeld", cw: 160, ch: 440, draw: (p) => fxSpoon(p), x: -0.7, y: 0.56, z: -1.9, w: 0.055, h: 0.15, rot: 0.9 + 0.2 * Math.sin(t * 9) });
    if (scrape > 0) S.cast.fx({ key: "dust" + (Math.round(t * 10) % 6), cw: 300, ch: 300, draw: (p) => fxPoof(p, (t * 2) % 1), x: VENT[0], y: VENT[1] - 0.1, z: VENT[2] + 0.12, w: 0.22, h: 0.22, kind: "soft", opacity: 0.6 });
    pop(S, this, c, "mesesT", 900, 300, (p) => fxTitle(p, "MESES", "CAVANDO À NOITE"), tMeses, 1.4, 0.5, 0.167, 0, 0.47, { dur: 0.15 });
  },
});
// ================================================================ 3b. "Com colher afiada... e uma furadeira feita com motor de aspirador." (the desk)
shot({
  name: "ferramentas", set: "mesa", light: "room", a: C(3, 1), b: C(4, 0), sun: { az: 140, el: 60 },
  cam: deskCam([{ t: 0, pos: [0.0, 1.25, 0.28], look: [0, 0, -0.02], fov: 44 }, { t: 3.8, pos: [0.01, 1.16, 0.25], look: [0, 0, -0.02], fov: 43 }]),
  dof: () => ({ cInf: 0.8, focus: [0, 0, 0] }),
  act(S, c) {
    const t = c.t;
    flatPop(S, c, "spoonD", 160, 440, (p) => fxSpoon(p), tColher, -0.12, -0.05, 0.1, 0.275, 0.35);
    spark(S, c, tColher + 0.15, [-0.15, 0.05, -0.16], 0.12);
    flatPop(S, c, "drillD", 480, 300, (p) => fxDrill(p, t * 3), tFurad, 0.07, 0.08, 0.3, 0.19, -0.2);
    pop(S, this, c, "aspT", 900, 300, (p) => fxTitle(p, "MOTOR DE", "ASPIRADOR"), tAspir, 0.9, 0.36, 0.12, 0, -0.26, { dur: 0.15 });
  },
});
// ================================================================ 4. "Pra enganar os guardas, fizeram cabeças falsas: papel, sabão, tinta... e cabelo de verdade."
shot({
  name: "cabecas", set: "mesa", light: "room", a: C(4, 0), b: C(5, 0), sun: { az: 140, el: 60 },
  cam: deskCam([{ t: 0, pos: [0.0, 1.3, 0.3], look: [0, 0, -0.04], fov: 44 }, { t: 6, pos: [0.0, 1.22, 0.26], look: [0, 0, -0.06], fov: 43 }]),
  dof: () => ({ cInf: 0.8, focus: [0, 0, 0] }),
  act(S, c) {
    const t = c.t;
    [["#e2b28c", "#3a2a20"], ["#e9c09c", "#8a5a32"], ["#e2a882", "#5a3a22"]].forEach(([sk, hr], i) =>
      flatPop(S, c, "headD" + i, 560, 380, (p) => fxDummy(p, 0, sk, hr, true), tEnganar + i * 0.25, -0.18 + i * 0.18, 0.13, 0.2, 0.136, (i - 1) * 0.12));
    spark(S, c, tCabecas4, [0.0, 0.05, 0.1], 0.14);
    let k = 0; [tPapel, tSabao, tTinta, tCabelo].forEach((t0, i) => { if (t > t0) k = i + clamp01((t - t0) / 0.3) * 0.34; });
    k = Math.round(k * 20) / 20;
    if (t > tPapel) flat(S, "recipe" + k, 1000, 300, (p) => fxRecipe(p, k), 0, 0.016, -0.15, 0.53, 0.159, 0);
  },
});
// ================================================================ 5a. "Imagina você fazendo a ronda de madrugada..." (YOU, the night guard, past the bars)
shot({
  name: "ronda", set: "cela", light: "cell", a: C(5, 0), b: C(5, 1), sun: { az: 140, el: 50 },
  cam: (u) => keyCam([{ t: 0, pos: [-2.9, 1.55, 2.8], look: [0.6, 1.35, 2.45], fov: 44 }, { t: 2.5, pos: [-2.75, 1.55, 2.75], look: [0.5, 1.38, 2.45], fov: 43 }], u),
  dof: () => ({ cInf: 1.6, focus: [0.2, 1.4, 2.6] }),
  act(S, c) {
    const t = c.t; cell(S, { t });
    const k = clamp01((t - C(5, 0)) / 2.2), x = lerp(1.6, -0.5, smooth(k)), walking = k < 1;
    person(S, c, VOCEG, { x, y: 0, z: 2.6, mode: walking ? "stroll" : "stand", phase: t * 1.7, expr: walking ? "bored" : "suspicious", arms: walking ? undefined : "pointL", pointAng: 0.5, swaps: [C(5, 0) + 2.2] });
    pop(S, this, c, "voceTag", 900, 240, (p) => fxName(p, "VOCÊ", "guarda de Alcatraz"), tImag + 0.1, 1.0, 0.36, 0.096, 0, 0.22, { dur: 0.15 });
  },
});
// ================================================================ 5b. "...e passando a lanterna nessa cara." (the torch on the dummy)
shot({
  name: "lanterna", set: "cela", light: "cell", a: C(5, 1), b: C(6, 0), sun: { az: 140, el: 50 },
  cam: (u) => keyCam([{ t: 0, pos: [1.1, 1.45, 1.0], look: [1.5, 0.8, -1.7], fov: 40 }, { t: 2.4, pos: [1.4, 1.12, -0.25], look: [1.5, 0.8, -1.7], fov: 39 }], u),
  dof: () => ({ cInf: 1.6, focus: HEAD }),
  act(S, c) {
    const t = c.t; cell(S, { t });
    dummy(S, "dumL", 0);
    const kb = clamp01((t - (tLanterna - 0.2)) / 0.4);
    if (kb > 0) pop(S, this, c, "torchL", 600, 420, (p) => fxTorch(p), tLanterna - 0.2, 0.9, 0.42, 0.29, lerp(-0.28, -0.1, kb), -0.01, { dur: 0.01, kind: "soft", opacity: 0.6 * kb });
    pop(S, this, c, "qCara", 220, 320, (p) => fxQ(p, "#f4cf3a"), tCara, 0.9, 0.09, 0.13, 0.13, 0.12, { dur: 0.14 });
  },
});
// ================================================================ 6a. "Na noite de 11 de junho," (the cell, the calendar)
shot({
  name: "junho", set: "cela", light: "cell", a: C(6, 0), b: C(6, 1), sun: { az: 140, el: 50 },
  cam: (u) => keyCam([{ t: 0, pos: [0.35, 1.5, 3.4], look: [0.4, 1.05, -1.0], fov: 46 }, { t: 1.6, pos: [0.35, 1.48, 3.0], look: [0.4, 1.05, -1.0], fov: 45 }], u),
  dof: () => ({ cInf: 1.6, focus: [0.4, 1, -1] }),
  act(S, c) {
    const t = c.t; cell(S, { t });
    dummy(S, "dumJ", 0);
    vent(S, 1, 0);
    person(S, c, MORRIS, { x: -0.3, y: 0, z: -1.45, expr: "sly", arms: "hips" });
    pop(S, this, c, "cal11", 400, 460, (p) => fxCal(p, "JUNHO 1962", "11", "SEGUNDA"), t11 - 0.1, 1.6, 0.3, 0.345, 0.1, 0.42, { dur: 0.15 });
  },
});
// ================================================================ 6b. "...saíram pelo buraco," (the grille comes off; he squeezes into the hole)
shot({
  name: "buraco", set: "cela", light: "cell", a: C(6, 1), b: C(6, 2), sun: { az: 140, el: 50 },
  cam: (u) => keyCam([{ t: 0, pos: [0.15, 0.95, 0.45], look: [-0.75, 0.6, -2.05], fov: 50 }, { t: 1.3, pos: [0.08, 0.92, 0.25], look: [-0.78, 0.6, -2.05], fov: 49 }], u),
  dof: () => ({ cInf: 1.6, focus: VENT }),
  act(S, c) {
    const t = c.t; cell(S, { t });
    const open = clamp01((t - (C(6, 1) + 0.05)) / 0.3), ks = clamp01((t - tBuraco + 0.1) / 0.45);
    vent(S, 1, open);
    if (ks < 1) person(S, c, MORRIS, { x: lerp(-0.4, VENT[0], ks), y: lerp(0, 0.32, ks), z: lerp(-1.8, -1.99, ks), scale: lerp(0.95, 0.1, easeIn(ks)), expr: ks > 0 ? "grin" : "sly", arms: "hips", swaps: [tBuraco - 0.1] });
    if (ks > 0.85) S.cast.fx({ key: "poofB" + Math.round(clamp01((t - tBuraco - 0.25) / 0.4) * 6), cw: 300, ch: 300, draw: (p) => fxPoof(p, clamp01((t - tBuraco - 0.25) / 0.4)), x: VENT[0], y: VENT[1], z: VENT[2] + 0.15, w: 0.35, h: 0.35, kind: "soft", opacity: 0.8 });
  },
});
// ================================================================ 6c. "...subiram no telhado... e desceram até o mar." (three tiny figures on the cellhouse roof)
const ROOF = 29.0, RZ = I.z - 6;
shot({
  name: "telhado", set: "cela", light: "night", a: C(6, 2), b: C(7, 0), sun: { az: 140, el: 30 },
  cam: (u) => keyCam([{ t: 0, pos: [I.x - 34, 36, I.z + 46], look: [I.x - 10, 27, RZ + 10], fov: 40 }, { t: 2.8, pos: [I.x - 33, 34, I.z + 42], look: [I.x - 12, 23, RZ + 10], fov: 40 }], u),
  dof: () => ({ cInf: 0.3, focus: [I.x - 14, 26, RZ] }),
  act(S, c) {
    const t = c.t; cell(S, { t });
    const kr = clamp01((t - C(6, 2)) / 1.3), kd = clamp01((t - tDesceram) / 0.7);
    [MORRIS, JOHN, CLAR].forEach((P, i) => {
      const x = lerp(I.x - 2 - i * 1.4, I.x - 17 - i * 1.4, smooth(kr)), y = kd > 0 ? lerp(ROOF, 8, easeIn(kd)) : ROOF; // down the wall and out of sight behind the rock
      person(S, c, P, { x, y, z: I.z + 12.6 - i * 0.5, view: "side", dir: [-1, 0], mode: "march", phase: t * 2.4 + i * 0.3, stride: 1.3, expr: "grin", scale: 1.6 });
    });
  },
});
// ================================================================ 7. "Num bote feito com mais de 50 capas de chuva."
const RAFT = [I.x - 70, 0.35, I.z + 70];
shot({
  name: "bote", set: "cela", light: "night", a: C(7, 0), b: C(8, 0), sun: { az: 140, el: 30 },
  cam: (u) => keyCam([{ t: 0, pos: [RAFT[0] + 2.0, 1.3, RAFT[2] + 9.5], look: [RAFT[0], 0.9, RAFT[2]], fov: 44 }, { t: 3.2, pos: [RAFT[0] + 1.6, 1.35, RAFT[2] + 8.2], look: [RAFT[0], 0.95, RAFT[2]], fov: 42 }], u),
  dof: () => ({ cInf: 0.6, focus: RAFT }),
  act(S, c) {
    const t = c.t; cell(S, { t });
    S.cast.fx({ key: "raft" + (Math.round(t * 8) % 16), cw: 680, ch: 320, draw: (p) => fxRaft(p, Math.round(t * 8) / 8), x: RAFT[0] - 0.4 * (t - C(7, 0)), y: RAFT[1] + 0.05 * Math.sin(t * 2), z: RAFT[2], w: 3.0, h: 1.41, face: "yaw", rot: 0.03 * Math.sin(t * 1.7) });
    pop(S, this, c, "capas", 900, 300, (p) => fxTitle(p, "MAIS DE 50", "CAPAS DE CHUVA"), t50, 3.0, 1.0, 0.333, 0, 0.82, { dur: 0.15 });
  },
});
// ================================================================ 8a. "De manhã, na contagem," (daylight, a guard at the bars with his list)
shot({
  name: "manha", set: "cela", light: "room", a: C(8, 0), b: C(8, 2), sun: { az: 140, el: 50 },
  cam: (u) => keyCam([{ t: 0, pos: [-1.6, 1.55, 4.05], look: [0.2, 1.1, -0.2], fov: 48 }, { t: 1.6, pos: [-1.5, 1.55, 3.9], look: [0.2, 1.1, -0.2], fov: 47 }], u),
  dof: () => ({ cInf: 1.6, focus: [0.5, 1.2, 1.9] }),
  act(S, c) {
    const t = c.t; cell(S, { t });
    dummy(S, "dumM", 0);
    person(S, c, GUARD, { x: -0.9, y: 0, z: 1.65, expr: t < tContagem ? "bored" : "suspicious", arms: "pointL", pointAng: 0.3, swaps: [tContagem] });
    S.cast.fx({ key: "clip", cw: 720, ch: 960, draw: (p) => fxSheet(p), x: -1.12, y: 1.0, z: 1.9, w: 0.16, h: 0.21, rot: 0.15 });
    pop(S, this, c, "qConta", 220, 320, (p) => fxQ(p, "#f4cf3a"), tContagem + 0.25, 2.0, 0.16, 0.23, 0.08, 0.4, { dur: 0.14 });
  },
});
// ================================================================ 8b. "...os guardas acharam só as cabeças." (the blanket comes off: FUGIRAM!)
shot({
  name: "acharam", set: "cela", light: "room", a: C(8, 2), b: C(9, 0), sun: { az: 140, el: 50 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0.15, 1.45, 1.15], look: [1.05, 0.9, -1.5], fov: 50 }, { t: 2.2, pos: [0.2, 1.42, 0.95], look: [1.1, 0.88, -1.5], fov: 48 }], u); c.pos[1] += shake(u + this.a, tCabecas8, 0.03, 0.3); return c; },
  dof: () => ({ cInf: 1.6, focus: HEAD }),
  act(S, c) {
    const t = c.t, kp = clamp01((t - tAcharam) / 0.35);
    cell(S, { t, door: 1.75, lump: kp < 0.5 });
    const roll = easeOut(clamp01((t - tAcharam - 0.1) / 0.5));
    dummy(S, "dumR", clamp01((t - tAcharam) / 0.3), { x: HEAD[0] - 0.25 * roll, y: HEAD[1] - 0.18 * roll, z: HEAD[2] + 0.35 * roll, rot: 0.9 * roll });
    person(S, c, GUARD, { x: 0.75, y: 0, z: -1.45, expr: t < tAcharam ? "suspicious" : "shock", arms: t < tAcharam ? "pointL" : "raiseL", pointAng: -0.3, swaps: [tAcharam] });
    pop(S, this, c, "fugiram", 760, 380, (p) => fxBigStamp(p, "FUGIRAM!", "#d42a2a", "#fbf6ea"), tCabecas8, 1.2, 0.44, 0.22, 0, 0.41, { slam: true, dur: 0.16, rot: -0.1 }); // above his eyes
  },
});
// ================================================================ 9. "Os três nunca foram encontrados. Nem vivos... nem mortos." (dawn: the empty bay)
shot({
  name: "nunca", set: "cela", light: "dawn", a: C(9, 0), b: C(10, 0), sun: { az: 100, el: 8 },
  cam: (u) => keyCam([{ t: 0, pos: [I.x - 44, 3.0, I.z + 150], look: [I.x - 10, 12, I.z], fov: 44 }, { t: 4.2, pos: [I.x - 40, 3.4, I.z + 138], look: [I.x - 10, 13, I.z], fov: 42 }], u),
  dof: () => ({ cInf: 0.3, focus: [I.x, 15, I.z] }),
  act(S, c) {
    const t = c.t; cell(S, { t });
    [tTres9, tTres9 + 0.3, tTres9 + 0.6].forEach((t0, i) => pop(S, this, c, "q3_" + i, 220, 320, (p) => fxQ(p, "#f4cf3a"), t0, 3.0, 0.32, 0.46, -0.45 + i * 0.45, 0.25 - (i % 2) * 0.12, { dur: 0.14, rot: (i - 1) * 0.15 }));
    pop(S, this, c, "desap", 760, 380, (p) => fxBigStamp(p, "DESAPARECIDOS", "#d42a2a", "#fbf6ea"), tMortos, 3.0, 0.95, 0.475, 0, -0.85, { slam: true, dur: 0.16, rot: -0.08 });
  },
});
// ================================================================ 10. "O FBI concluiu que eles provavelmente se afogaram." (the case file)
shot({
  name: "fbi", set: "mesa", light: "room", a: C(10, 0), b: C(11, 0), sun: { az: 140, el: 60 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0.0, 1.5, 0.38], look: [0, 0, -0.02], fov: 45 }, { t: 3, pos: [0.0, 1.32, 0.32], look: [0, 0, 0.02], fov: 44 }], u); c.pos[1] += shake(u + this.a, tAfogaram, 0.02, 0.3); return c; },
  dof: () => ({ cInf: 0.8, focus: [0, 0, 0] }),
  act(S, c) {
    const t = c.t, k = clamp01((t - tAfogaram) / 0.16);
    flat(S, "fbiFile" + Math.round(k * 8), 720, 960, (p) => fxFBI(p, k), 0, 0.012, 0, 0.66, 0.88, 0.03);
  },
});
// ================================================================ 11a. "Só que em 2013, a polícia recebeu uma carta:" (the year, the envelope)
shot({
  name: "carta", set: "mesa", light: "room", a: C(11, 0), b: C(11, 2), sun: { az: 140, el: 60 },
  cam: deskCam([{ t: 0, pos: [0.0, 1.3, 0.3], look: [0, 0, -0.02], fov: 44 }, { t: 3, pos: [0.0, 1.18, 0.27], look: [0, 0, -0.02], fov: 43 }]),
  dof: () => ({ cInf: 0.8, focus: [0, 0, 0] }),
  act(S, c) {
    const t = c.t, k = easeOut((t - tCarta) / 0.5);
    if (k > 0) S.cast.fx({ key: "letterOut", cw: 720, ch: 960, draw: (p) => fxLetter13(p, 0), x: 0.02, y: 0.01, z: 0.02 - 0.2 * k, w: 0.3, h: 0.4, flat: true, rot: -0.06, kind: "lit" });
    flatPop(S, c, "env0", 600, 420, (p) => fxEnvelope(p, 0), C(11, 1) + 0.1, 0, 0.02, 0.56, 0.392, -0.06);
    pop(S, this, c, "y2013", 600, 300, (p) => fxYear(p, 2013), t2013, 0.9, 0.3, 0.15, 0, 0.24, { dur: 0.15 });
  },
});
// ================================================================ 11b. "Meu nome é John Anglin. Eu fugi de Alcatraz em junho de 1962." (the letter writes itself)
shot({
  name: "john", set: "mesa", light: "room", a: C(11, 2), b: C(12, 0), sun: { az: 140, el: 60 },
  cam: deskCam([{ t: 0, pos: [0.0, 1.32, 0.34], look: [0, 0, -0.02], fov: 45 }, { t: 5, pos: [0.0, 1.12, 0.22], look: [0, 0, -0.06], fov: 43 }]),
  dof: () => ({ cInf: 0.8, focus: [0, 0, 0] }),
  act(S, c) {
    const t = c.t, k = clamp01((t - (C(11, 2) + 0.1)) / (W(11, "1962") + 0.6 - C(11, 2)));
    flat(S, "letter" + Math.round(k * 40), 720, 960, (p) => fxLetter13(p, k), 0, 0.012, 0, 0.66, 0.88, -0.03);
    spark(S, c, tAlca11 + 0.1, [0.2, 0.05, -0.05], 0.12);
  },
});
// ================================================================ 12. "O FBI analisou. Resultado: inconclusivo." (the magnifier)
shot({
  name: "analise", set: "mesa", light: "room", a: C(12, 0), b: C(13, 0), sun: { az: 140, el: 60 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0.0, 1.3, 0.3], look: [0, 0, -0.02], fov: 44 }, { t: 3.4, pos: [0.0, 1.22, 0.28], look: [0, 0, -0.02], fov: 43 }], u); c.pos[1] += shake(u + this.a, tInconc, 0.02, 0.3); return c; },
  dof: () => ({ cInf: 0.8, focus: [0, 0, 0] }),
  act(S, c) {
    const t = c.t;
    flat(S, "letterFull", 720, 960, (p) => fxLetter13(p, 1), 0, 0.012, 0, 0.66, 0.88, -0.03);
    const km = clamp01((t - tAnalisou) / 2.0);
    S.cast.fx({ key: "magL", cw: 300, ch: 300, draw: (p) => fxMagnifier(p), x: lerp(-0.18, 0.16, km) + 0.03 * Math.sin(t * 3), y: 0.08, z: lerp(-0.25, 0.1, km), w: 0.3, h: 0.3, flat: true, rot: 0.3, kind: "lit" });
    pop(S, this, c, "inconc", 760, 380, (p) => fxBigStamp(p, "INCONCLUSIVO", "#d42a2a", "#fbf6ea"), tInconc, 0.9, 0.34, 0.17, 0, -0.06, { slam: true, dur: 0.16, rot: -0.1 });
  },
});
// ================================================================ 13. "E você: acha que eles chegaram do outro lado? Comenta aí." (the raft fading into the night)
shot({
  name: "voce", set: "cela", light: "night", a: C(13, 0), b: DURATION, sun: { az: 140, el: 30 },
  cam: (u) => keyCam([{ t: 0, pos: [RAFT[0] - 6, 1.4, RAFT[2] + 26], look: [RAFT[0] + 8, 2.4, RAFT[2] - 40], fov: 44 }, { t: 3.3, pos: [RAFT[0] - 6, 1.45, RAFT[2] + 24], look: [RAFT[0] + 8, 2.5, RAFT[2] - 40], fov: 43 }], u),
  dof: () => ({ cInf: 0.6, focus: RAFT }),
  act(S, c) {
    const t = c.t; cell(S, { t });
    S.cast.fx({ key: "raftF" + (Math.round(t * 8) % 16), cw: 680, ch: 320, draw: (p) => fxRaft(p, Math.round(t * 8) / 8), x: RAFT[0] - 2 + 0.5 * (t - C(13, 0)), y: RAFT[1], z: RAFT[2] - 4 - 1.2 * (t - C(13, 0)), w: 3.0, h: 1.41, face: "yaw" });
    pop(S, this, c, "qLado", 220, 320, (p) => fxQ(p, "#f4cf3a"), tLado, 3.0, 0.3, 0.44, 0.32, 0.5, { dur: 0.14 });
    pop(S, this, c, "comenta", 700, 320, (p) => fxComment(p, "CHEGARAM VIVOS?", "COMENTA AÍ"), tVoce13 - 0.2, 1.2, 0.52, 0.24, 0, -0.3, { dur: 0.16 });
  },
});

// ---------------- sound cues ----------------
export const CUES = {
  psiu: 0.12, esse: tEsse, mentira: tMentira, alca1: tAlca1, ninguem: tNinguem, y1962: t1962, gelada: tGelada, meses: tMeses, colher: tColher, furad: tFurad, aspir: tAspir,
  enganar: tEnganar, cabecas4: tCabecas4, papel: tPapel, sabao: tSabao, tinta: tTinta, cabelo: tCabelo, imag: tImag, lanterna: tLanterna, cara: tCara,
  y11: t11, sairam: tSairam, buraco: tBuraco, telhado: tTelhado, desceram: tDesceram, mar: tMar, bote: tBote, c50: t50, manha: tManha, contagem: tContagem,
  acharam: tAcharam, cabecas8: tCabecas8, tres9: tTres9, nunca: tNunca, vivos: tVivos, mortos: tMortos, fbi10: tFBI10, afogaram: tAfogaram, y2013: t2013, carta: tCarta,
  john: tJohn, alca11: tAlca11, analisou: tAnalisou, resultado: tResultado, inconc: tInconc, voce13: tVoce13, lado: tLado, comenta: tComenta,
  cuts: SHOTS.map((s) => s.a), sets: SHOTS.map((s) => s.set), names: SHOTS.map((s) => s.name),
  starts: Object.fromEntries(SHOTS.map((s) => [s.name, s.a])),
};

// ---------------- timeline helpers ----------------
for (const s of SHOTS) { s.fa = Math.round(s.a * FPS); s.fb = Math.min(TOTAL, Math.round(s.b * FPS)); s.dur = s.b - s.a; }
SHOTS[SHOTS.length - 1].fb = TOTAL;
// dissolve where the place changes: another set, or the cell <-> the island (same set, 300 m apart)
const place = (s) => s.set + (s.set === "cela" ? (["ilha", "y1962", "telhado", "bote", "nunca", "voce"].includes(s.name) ? ":island" : ":cell") : "");
SHOTS.forEach((s, i) => { if (i > 0 && s.xf === undefined && place(SHOTS[i - 1]) !== place(s)) s.xf = 3; });
export const FLASH_AT = tMentira;
export const shotAt = (f) => SHOTS.find((s) => f >= s.fa && f < s.fb) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f) => {
  const s = shotAt(f), i = SHOTS.indexOf(s);
  if (s.xf && i > 0 && f < s.fa + s.xf) return [{ shot: SHOTS[i - 1], alpha: 1 }, { shot: s, alpha: (f - s.fa + 1) / (s.xf + 1) }];
  return [{ shot: s, alpha: 1 }];
};
/** short white flashes: FALSA!, FUGIRAM!, INCONCLUSIVO */
const FLASHES = [[tMentira + 0.02, 0.45], [tCabecas8 + 0.02, 0.4], [tInconc + 0.02, 0.35]];
export const flashAt = (f) => { let v = 0; for (const [t0, a] of FLASHES) { const d = f - Math.round(t0 * FPS); if (d >= 0 && d < 4) v = Math.max(v, a * [1, 0.58, 0.29, 0.11][d]); } return v; };
export { V, LINES, W, keyCam, inFront };
