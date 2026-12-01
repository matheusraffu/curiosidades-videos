// Shot plan for "A guerra da lagosta" (Brasil x França, 1961-1963), timed to timing.js (narration 69.3 s, 18 lines). Lines:
// 0 hook (Brazil almost went to WAR over a LOBSTER), 1 the reason is ridiculous, 2 1961: French boats fish lobster off Pernambuco,
// 3 Brazil: it's OURS, 4 France: lobsters SWIM, so anyone can fish them, 5 Brazil: it WALKS on the bottom, on OUR continental
// shelf, 6 imagine a serious meeting about it, 7 a Navy officer said, 8 if the lobster is a fish because it hops, the kangaroo
// is a bird, 9 the catch: the fight got real, 10 1963: France sends a warship, 11 Brazil mobilizes the Navy, during Carnival,
// 12 the government: the lobster will NOT be fished, 13 any shots?, 14 none; the French ship left, 15 the agreement: 26 French
// boats, five years, 16 the weirdest war: no shots, lobster for everyone, 17 does the lobster walk or swim? comment.
// Places: fundo (the lobster on the sea floor), mar (boats and warships off the coast), interior (the meeting room x 24),
// mesa (the desk from above: the map, the paper, the agreement).
import * as THREE from "three";
import { DURATION, PHRASES } from "./timing.js";
import { fxBigStamp, fxStamp2, fxRibbon, fxQ, fxSpark, fxShh, fxYear, fxTitle, fxComment, fxSweat, fxMagnifier, fxConfetti, fxFlagBR,
  fxLagosta, fxCanguru, fxFlagFR, fxMapaNE, fxJornalLag, fxAcordo, fxCarnaval, fxPrato, fxBolha, fxFala } from "./src/toonx.js";
import { lidAt } from "./cast.js";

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


// ---------------- the lobster, the boats ----------------
/** the lobster card standing on the sand (or anywhere): P = feet point, w = card width; o = fxLagosta options */
const lob = (S, c, P, w, o = {}, extra = {}) => {
  const q = (x, n) => Math.round((x ?? 0) * n) / n;
  const walk = o.walk !== undefined ? q(((o.walk % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2), 4 / Math.PI) : undefined;
  const oo = { ...o, walk, swim: q(o.swim, 8), hop: q(o.hop, 8) };
  const key = `lob_${oo.mood ?? "happy"}_${walk ?? "n"}_${oo.swim}_${oo.hop}_${oo.flip ? 1 : 0}_${oo.blush ? 1 : 0}`;
  const h = (w * 420) / 640;
  S.cast.fx({ key, cw: 640, ch: 420, draw: (p) => fxLagosta(p, oo), x: P[0], y: P[1] + h / 2 - h * 0.18, z: P[2], w, h, ...extra });
  if (P[1] < 0.05) S.cast.fx({ key: "lobShadow", cw: 200, ch: 100, draw: (p) => p.ell(100, 50, 92, 40, "rgba(10,40,50,0.35)", 0), x: P[0], y: 0.012, z: P[2], w: w * 0.8, h: w * 0.3, flat: true, kind: "lit" });
};
/** bubbles rising around a point */
const bubbles = (S, c, P, n = 5, spread = 0.6) => {
  for (let i = 0; i < n; i++) { const k = (c.t * 0.45 + i / n) % 1, s = 0.04 + 0.03 * (i % 3);
    S.cast.fx({ key: "bolha", cw: 120, ch: 120, draw: (p) => fxBolha(p), x: P[0] + spread * Math.sin(i * 2.3 + c.t * 0.8) * 0.5, y: P[1] + 0.2 + k * 2.2, z: P[2] + 0.2 * Math.cos(i * 1.7), w: s, h: s }); }
};
const _v = new THREE.Vector3();
/** world point of a local point on a boat (after S.pose) */
const on = (o, local) => { o.updateMatrixWorld(true); _v.set(...local).applyMatrix4(o.matrixWorld); return [_v.x, _v.y, _v.z]; };
/** a waving flag on a mast top (the card's pole sits on the mast) */
const flagOn = (S, c, key, o, local, fr = true, w = 1.4) => {
  const [x, y, z] = on(o, local), r = c.right;
  S.cast.fx({ key: key + (Math.round(c.t * 8) % 40), cw: 450, ch: 320, draw: (p) => (fr ? fxFlagFR : fxFlagBR)(p, c.t * 3), x: x + r.x * w * 0.42, y: y - w * 0.31, z: z + r.z * w * 0.42, w, h: w * 0.711 });
};
// the French fleet spread out (boat index, x, z, heading)
const FLEET = [[0, -4, -6, 1.2], [1, 7, -15, 2.0], [2, -11, -22, 0.6], [3, 13, -30, 2.6], [4, 1, -36, 1.0], [5, -17, -42, 1.8], [6, 19, -48, 0.3], [7, -6, -54, 2.2]];
const fleet = (S, c, flags = true, n = 8) => FLEET.slice(0, n).forEach(([i, x, z, ry]) => { S.pose(S.fish[i], [x, z], ry, c.t, 1, i); if (flags) flagOn(S, c, "ff" + i, S.fish[i], S.fish[i].flagAt, true, 1.1); });
const LOBP = [0, 0, 0]; // the lobster's spot on the sea floor

// ---------------- cast (nobody in particular) ----------------
const CAST = {
  // the Brazilian Navy officer: white uniform, white cap
  ofi: { o: { jacket: "#f4f1ea", pants: "#f4f1ea", boots: "#1e1e22", hat: "kepi", hatCol: "#f4f1ea", hair: "#2a2220", skin: "#c99067", moustache: "#2a2220", buttons: "#e6c35a" }, seed: 811 },
  // the French fisherman: red cap, blue jacket, moustache
  pesc: { o: { jacket: "#2f5f9a", pants: "#3a3a44", boots: "#3a2a1e", hat: "cap", cap: "#c8392f", hair: "#6a4a2a", skin: "#f0c8a8", moustache: "#6a4a2a" }, seed: 823 },
  // the diplomats
  dipfr: { o: { jacket: "#2a2a34", pants: "#2a2a34", boots: "#1e1e22", hat: "bowler", hatCol: "#1a1a20", hair: "#8a6a3a", skin: "#f0c8a8", moustache: "#8a6a3a", tie: "#1f3f9a" }, seed: 837 },
  dipbr: { o: { jacket: "#4a4f5e", pants: "#3a3a44", boots: "#1e1e22", hat: "hair", hair: "#1e1410", skin: "#a06a46", tie: "#2a6a3a" }, seed: 845 },
};
export { CAST, person };

// ---------------- word times ----------------
const tGuerra0 = R(0, "guerra"), tLagosta0 = R(0, "lagosta");
const tMotivo = R(1, "motivo"), tRidiculo = R(1, "ridiculo");
const t1961 = R(2, "1961"), tBarcos = R(2, "barcos"), tPescam = R(2, "pescam"), tPernambuco = R(2, "pernambuco");
const tReclama = R(3, "reclama"), tNossa3 = R(3, "nossa");
const tFranca4 = R(4, "franca"), tNada4 = R(4, "nada"), tPescar4 = R(4, "pescar");
const tRebate = R(5, "rebate"), tAnda5 = R(5, "anda"), tPlataforma = R(5, "plataforma");
const tImagina = R(6, "imagina"), tSeria = R(6, "seria"), tAnda6 = R(6, "anda"), tNada6 = R(6, "nada");
const tOficial = R(7, "oficial"), tMandou = R(7, "mandou");
const tPeixe = R(8, "peixe"), tPulinhos = R(8, "pulinhos"), tCanguru = R(8, "canguru"), tAve = R(8, "ave");
const tDetalhe = R(9, "detalhe"), tBriga = R(9, "briga"), tPapel = R(9, "papel");
const t1963 = R(10, "1963"), tFranca10 = R(10, "franca"), tNavio10 = R(10, "navio"), tGuerra10 = R(10, "guerra");
const tBrasil11 = R(11, "brasil"), tMobiliza = R(11, "mobiliza"), tMarinha11 = R(11, "marinha"), tCarnaval = R(11, "carnaval");
const tGoverno = R(12, "governo"), tNao12 = R(12, "nao"), tPescada = R(12, "pescada");
const tEspera13 = R(13, "espera"), tTiro13 = R(13, "tiro");
const tNenhum = R(14, "nenhum"), tNavio14 = R(14, "navio"), tEmbora = R(14, "embora");
const tAcordo = R(15, "acordo"), tVinte = R(15, "vinte"), tCinco = R(15, "cinco");
const tSeja16 = R(16, "seja"), tEsquisita = R(16, "esquisita"), tTiro16 = R(16, "tiro"), tLagosta16 = R(16, "lagosta"), tTodo = R(16, "todo");
const tVoce = R(17, "voce"), tAnda17 = R(17, "anda"), tNada17 = R(17, "nada"), tComenta = R(17, "comenta");

export const SHOTS = [];
const shot = (o) => { o.id = SHOTS.length + 1; o.dof ??= () => ({ cInf: 3 }); SHOTS.push(o); return o; };
const ROOM = { ofi: 23.25, br: 24.0, fr: 24.75, y: 0.6, z: -3.35 };
const deskCam = (k = 0) => (u) => keyCam([{ t: 0, pos: [0.0, 1.78, 0.56], look: [0, 0, 0.2], fov: 45 }, { t: 3.0, pos: [0.0, 1.66 - 0.04 * k, 0.54], look: [0, 0, 0.2], fov: 44 }], u);

// ================================================================ 1. HOOK A: "Espera." The lobster whispers (close, on the sea floor).
shot({
  name: "hookA", set: "fundo", light: "deep", a: 0, b: C(0, 1), sun: { az: 150, el: 70 },
  cam: (u) => keyCam([{ t: 0, pos: [0.3, 0.46, 1.25], look: [0.17, 0.4, 0], fov: 38, roll: 0.02 }, { t: 1.1, pos: [0.29, 0.46, 1.15], look: [0.17, 0.41, 0], fov: 37 }], u),
  act(S, c) {
    lob(S, c, LOBP, 0.9, { mood: "sly" });
    bubbles(S, c, [0.3, 0, -0.4], 4, 0.8);
    popF(S, this, c, "psiu", 500, 300, (p) => fxShh(p), 0.1, 760, 560, 0.42, { dur: 0.14 });
  },
});
// ================================================================ 2. HOOK B: "O Brasil quase entrou em GUERRA... por causa de LAGOSTA." The warship; the stamp; the lobster.
shot({
  name: "hookB", set: "mar", light: "sea", a: C(0, 1), b: C(1, 0), sun: { az: 120, el: 40 },
  cam(u) { const c = keyCam([{ t: 0, pos: [6.5, 2.0, 12], look: [5, 5, -14], fov: 50, roll: -0.04 }, { t: 0.3, pos: [4.5, 1.3, 9], look: [0, 5.5, -14], fov: 50 }, { t: 4.0, pos: [4.2, 1.3, 8], look: [0, 5.6, -14], fov: 49 }], u);
    c.pos[1] += shake(u + this.a, tGuerra0, 0.05, 0.3); return c; },
  act(S, c) {
    S.reset();
    S.pose(S.br[0], [0, -14], 0, c.t, 1, 0);
    flagOn(S, c, "brmast", S.br[0], S.br[0].flagAt, false, 2.4);
    popF(S, this, c, "guerraStamp", 760, 380, (p) => fxBigStamp(p, "GUERRA!", "#d42a2a", "#fbf6ea"), tGuerra0, 540, 360, 0.8, { slam: true, dur: 0.16, rot: -0.08 });
    if (c.t >= tLagosta0) popF(S, this, c, "lobHook", 640, 420, (p) => fxLagosta(p, { mood: "shock" }), tLagosta0, 540, 1180, 0.8, { slam: true, dur: 0.16, rot: 0.05 });
  },
});
// ================================================================ 3. "E o motivo é RIDÍCULO." The lobster, smug.
shot({
  name: "ridiculo", set: "fundo", light: "deep", a: C(1, 0), b: C(2, 0), sun: { az: 150, el: 70 },
  cam: (u) => keyCam([{ t: 0, pos: [-0.35, 0.55, 1.9], look: [0.05, 0.3, 0], fov: 42 }, { t: 2.2, pos: [-0.3, 0.55, 1.7], look: [0.05, 0.31, 0], fov: 41 }], u),
  act(S, c) {
    const t = c.t;
    lob(S, c, LOBP, 0.9, { mood: t < tRidiculo ? "happy" : "smug", blush: t > tRidiculo });
    bubbles(S, c, [-0.4, 0, -0.5], 4, 0.8);
    popF(S, this, c, "motivoQ", 220, 300, (p) => fxQ(p, "#f4cf3a"), tMotivo, 820, 520, 0.2, { dur: 0.14, until: tRidiculo - 0.05 });
    popF(S, this, c, "ridiculo", 1000, 320, (p) => fxRibbon(p, "RIDÍCULO!", "#f4cf3a", "#8a1f1f"), tRidiculo, 540, 360, 0.86, { dur: 0.15 });
  },
});
// ================================================================ 4. "1961." The French boats off the coast.
shot({
  name: "y1961", set: "mar", light: "sea", a: C(2, 0), b: C(2, 1), sun: { az: 140, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [2, 3.0, 7], look: [-4, 1.2, -40], fov: 50 }, { t: 2.0, pos: [1.6, 2.9, 6], look: [-4, 1.2, -40], fov: 49 }], u),
  act(S, c) {
    S.reset(); fleet(S, c);
    popF(S, this, c, "y1961", 600, 300, (p) => fxYear(p, 1961), t1961, 540, 420, 0.62, { dur: 0.15 });
  },
});
// ================================================================ 5. "Barcos franceses pescam lagosta em Pernambuco." The fisherman; the map.
shot({
  name: "barcos", set: "mar", light: "sea", a: C(2, 1), b: C(3, 0), sun: { az: 130, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [2.6, 2.1, 4.7], look: [0.7, 1.95, 0], fov: 42 }, { t: 2.6, pos: [2.4, 2.1, 4.3], look: [0.7, 1.97, 0], fov: 41 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    S.pose(S.fish[0], [0, 0], Math.PI / 2, t, 1, 0);
    S.pose(S.fish[1], [-9, -16], 1.0, t, 1, 1); S.pose(S.fish[2], [8, -24], 2.4, t, 1, 2);
    const d = on(S.fish[0], [0.2, 0.93, 0.9]);
    person(S, c, CAST.pesc, { x: d[0], y: d[1], z: d[2], expr: t < tPescam ? "smile" : "grin", arms: t < tPescam ? "hips" : "cheer", armK: t * 5, swaps: [tBarcos, tPescam] });
    popF(S, this, c, "frflagB" + (Math.round(t * 8) % 40), 450, 320, (p) => fxFlagFR(p, t * 3), tBarcos, 820, 380, 0.36, { dur: 0.15 });
    popF(S, this, c, "lobPesca", 640, 420, (p) => fxLagosta(p, { mood: "shock" }), tPescam + 0.1, 330, 1000, 0.42, { dur: 0.15, rot: -0.15, until: tPernambuco - 0.05 });
    popF(S, this, c, "mapaNE", 720, 960, (p) => fxMapaNE(p, 0, 1), tPernambuco, 830, 1180, 0.4, { d: 1.0, dur: 0.16 });
  },
});
// ================================================================ 6. "O Brasil reclama: essa lagosta é NOSSA." The Brazilian officer on deck.
shot({
  name: "reclama", set: "mar", light: "sea", a: C(3, 0), b: C(4, 0), sun: { az: 120, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [7.95, 3.55, 3.4], look: [7.4, 3.38, 0], fov: 40 }, { t: 1.6, pos: [7.9, 3.55, 3.15], look: [7.4, 3.4, 0], fov: 39 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    S.pose(S.br[0], [0, 0], Math.PI / 2, t, 0.4, 0);
    const d = on(S.br[0], [0, 1.98, 7.4]);
    person(S, c, CAST.ofi, { x: d[0], y: d[1], z: d[2], expr: t < tNossa3 ? "stern" : "angry", arms: t < tNossa3 ? "cross" : "pointL", pointAng: 0.3, swaps: [tReclama, tNossa3] });
    popF(S, this, c, "nossaStamp", 760, 380, (p) => fxStamp2(p, "É", "NOSSA!", "#1f8f3a", "#fbf6ea"), tNossa3, 540, 380, 0.7, { slam: true, dur: 0.16, rot: -0.06 });
    popF(S, this, c, "brflag6" + (Math.round(t * 8) % 40), 450, 320, (p) => fxFlagBR(p, t * 3), tNossa3 + 0.15, 820, 760, 0.3, { dur: 0.15 });
  },
});
// ================================================================ 7. "A França responde: lagosta NADA." The fisherman; the swimming lobster.
shot({
  name: "franca", set: "mar", light: "sea", a: C(4, 0), b: C(4, 2), sun: { az: 130, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [2.2, 2.25, 3.5], look: [0.9, 2.0, 0.3], fov: 40 }, { t: 2.6, pos: [2.1, 2.25, 3.2], look: [0.9, 2.02, 0.3], fov: 39 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    S.pose(S.fish[0], [0, 0], Math.PI / 2, t, 1, 0);
    const d = on(S.fish[0], [0.2, 0.93, 0.9]);
    person(S, c, CAST.pesc, { x: d[0], y: d[1], z: d[2], expr: t < tNada4 ? "smug" : "sly", arms: t < tNada4 ? "cross" : "pointL", pointAng: -0.3, swaps: [tFranca4, tNada4] });
    const ks = Math.round(clamp01((t - tNada4) / 0.3) * 4) / 4;
    popF(S, this, c, "lobSwim" + ks + (Math.round(t * 6) % 2), 640, 420, (p) => fxLagosta(p, { mood: "happy", swim: 0.6 + 0.4 * (Math.round(t * 6) % 2), flip: true }), tNada4, 540, 1120, 0.6, { dur: 0.16 });
    popF(S, this, c, "nadaFala", 560, 320, (p) => fxFala(p, "NADA!", "#1f3f9a", true), tNada4, 560, 380, 0.6, { dur: 0.15 });
  },
});
// ================================================================ 8. "É de quem pescar." The fisherman grabs one.
shot({
  name: "pescar", set: "mar", light: "sea", a: C(4, 2), b: C(5, 0), sun: { az: 130, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [3.0, 1.9, 2.6], look: [0.9, 1.9, 0.3], fov: 40 }, { t: 1.2, pos: [2.85, 1.9, 2.45], look: [0.9, 1.92, 0.3], fov: 39 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    S.pose(S.fish[0], [0, 0], Math.PI / 2, t, 1, 0);
    const d = on(S.fish[0], [0.2, 0.93, 0.9]);
    person(S, c, CAST.pesc, { x: d[0], y: d[1], z: d[2], expr: "grin", arms: "cheer", armK: t * 6, swaps: [tPescar4] });
    popF(S, this, c, "lobPeg", 640, 420, (p) => fxLagosta(p, { mood: "shock" }), tPescar4 - 0.2, 800, 1250, 0.4, { dur: 0.15, rot: 0.25 });
  },
});
// ================================================================ 9. "O Brasil rebate: ela ANDA no fundo." The lobster walks on the sand.
shot({
  name: "anda", set: "fundo", light: "deep", a: C(5, 0), b: C(5, 2), sun: { az: 150, el: 70 },
  cam: (u) => keyCam([{ t: 0, pos: [-0.6, 0.55, 2.2], look: [-0.45, 0.3, 0], fov: 44 }, { t: 2.6, pos: [0.25, 0.55, 2.2], look: [0.4, 0.3, 0], fov: 43 }], u),
  act(S, c) {
    const t = c.t, x = -0.6 + 0.4 * (t - this.a);
    lob(S, c, [x, 0, 0], 0.9, { mood: "happy", walk: t * 9 });
    bubbles(S, c, [x + 0.3, 0, -0.5], 4, 0.8);
    popF(S, this, c, "andaFala", 560, 320, (p) => fxFala(p, "ANDA!", "#1f8f3a"), tAnda5, 540, 380, 0.6, { dur: 0.15 });
  },
});
// ================================================================ 10. "na NOSSA plataforma continental." The map: the shelf.
shot({
  name: "plataforma", set: "mesa", light: "room", a: C(5, 2), b: C(6, 0), sun: { az: 140, el: 60 },
  cam: deskCam(),
  act(S, c) {
    const t = c.t, k = easeOut((t - (this.a + 0.04)) / 0.4);
    const ks = Math.round(clamp01((t - tPlataforma + 0.3) / 0.8) * 10) / 10;
    flat(S, "mapNE" + ks, 720, 960, (p) => fxMapaNE(p, ks, 0), 0.0, 0.012, -0.9 + 0.9 * k, 0.62, 0.827, 0.12 * (1 - k) + 0.02);
  },
});
// ================================================================ 11. "Imagina você numa reunião séria," The meeting room.
shot({
  name: "reuniao", set: "interior", light: "room", a: C(6, 0), b: C(6, 1), sun: { az: 150, el: 48 },
  cam: (u) => keyCam([{ t: 0, pos: [24.05, 1.5, 1.95], look: [24, 1.3, -3.4], fov: 42 }, { t: 2.2, pos: [24.04, 1.5, 1.55], look: [24, 1.32, -3.4], fov: 41 }], u),
  act(S, c) {
    const t = c.t;
    [[CAST.ofi, ROOM.ofi], [CAST.dipbr, ROOM.br], [CAST.dipfr, ROOM.fr]].forEach(([P, x], i) => person(S, c, P, { x, y: ROOM.y, z: ROOM.z, mode: "sit", expr: "stern", arms: "cross", swaps: [tImagina, tSeria] }));
    lob(S, c, [24.0, 0.93, -2.4], 0.42, { mood: t < tSeria ? "happy" : "sly" });
  },
});
// ================================================================ 12. "discutindo se lagosta anda ou nada." Brazil: ANDA! France: NADA!
shot({
  name: "discutindo", set: "interior", light: "room", a: C(6, 1), b: C(7, 0), sun: { az: 150, el: 48 },
  cam: (u) => keyCam([{ t: 0, pos: [24.38, 1.4, -0.3], look: [24.38, 1.15, -3.35], fov: 40 }, { t: 2.2, pos: [24.38, 1.4, -0.4], look: [24.38, 1.16, -3.35], fov: 39.5 }], u),
  act(S, c) {
    const t = c.t;
    person(S, c, CAST.dipbr, { x: ROOM.br, y: ROOM.y, z: ROOM.z, mode: "sit", expr: t < tAnda6 ? "stern" : "angry", arms: t < tAnda6 ? "cross" : "pointL", pointAng: 0.2, swaps: [tAnda6] });
    person(S, c, CAST.dipfr, { x: ROOM.fr, y: ROOM.y, z: ROOM.z, mode: "sit", expr: t < tNada6 ? "suspicious" : "angry", arms: t < tNada6 ? "cross" : "pointL", pointAng: 0.2, swaps: [tNada6] });
    lob(S, c, [24.38, 0.93, -2.4], 0.42, { mood: t < tAnda6 ? "happy" : t < tNada6 ? "smug" : "shock" });
    popF(S, this, c, "andaF", 560, 320, (p) => fxFala(p, "ANDA!", "#1f8f3a"), tAnda6, 290, 300, 0.42, { dur: 0.14 });
    popF(S, this, c, "nadaF", 560, 320, (p) => fxFala(p, "NADA!", "#1f3f9a", true), tNada6, 790, 330, 0.42, { dur: 0.14 });
  },
});
// ================================================================ 13. "Aí um oficial da Marinha mandou essa:" The officer, finger up.
shot({
  name: "oficial", set: "interior", light: "room", a: C(7, 0), b: C(8, 0), sun: { az: 150, el: 48 },
  cam: (u) => keyCam([{ t: 0, pos: [23.3, 1.4, -0.9], look: [23.25, 1.26, -3.35], fov: 40 }, { t: 2.0, pos: [23.29, 1.4, -1.1], look: [23.25, 1.27, -3.35], fov: 39 }], u),
  act(S, c) {
    const t = c.t;
    person(S, c, CAST.ofi, { x: ROOM.ofi, y: ROOM.y, z: ROOM.z, mode: "sit", expr: t < tMandou ? "neutral" : "sly", arms: t < tMandou ? "cross" : "raiseL", swaps: [tOficial, tMandou] });
  },
});
// ================================================================ 14. "se a lagosta é peixe porque dá pulinhos..." The lobster hops.
shot({
  name: "pulinhos", set: "fundo", light: "deep", a: C(8, 0), b: C(8, 1), sun: { az: 150, el: 70 },
  cam: (u) => keyCam([{ t: 0, pos: [0.15, 0.6, 2.4], look: [0.1, 0.45, 0], fov: 44 }, { t: 2.6, pos: [0.12, 0.6, 2.2], look: [0.1, 0.46, 0], fov: 43 }], u),
  act(S, c) {
    const t = c.t, ph = Math.max(0, t - tPulinhos + 0.4), hop = Math.abs(Math.sin(ph * 4.2));
    lob(S, c, [0, 0.35 * hop, 0], 0.9, { mood: "happy", hop: hop > 0.2 ? 1 : 0 });
    if (hop < 0.2) S.cast.fx({ key: "lobShadow", cw: 200, ch: 100, draw: (p) => p.ell(100, 50, 92, 40, "rgba(10,40,50,0.35)", 0), x: 0, y: 0.012, z: 0, w: 0.72, h: 0.27, flat: true, kind: "lit" });
    popF(S, this, c, "peixeT", 900, 300, (p) => fxTitle(p, "É PEIXE?", "DÁ PULINHOS..."), tPeixe, 540, 360, 0.8, { dur: 0.15 });
  },
});
// ================================================================ 15. "o canguru é uma AVE." The kangaroo with wings; the meeting room in shock.
shot({
  name: "canguru", set: "interior", light: "room", a: C(8, 1), b: C(9, 0), sun: { az: 150, el: 48 },
  cam: (u) => keyCam([{ t: 0, pos: [24.76, 1.42, -0.75], look: [24.75, 1.24, -3.35], fov: 40 }, { t: 1.5, pos: [24.76, 1.42, -0.95], look: [24.75, 1.25, -3.35], fov: 39 }], u),
  act(S, c) {
    const t = c.t;
    person(S, c, CAST.dipfr, { x: ROOM.fr, y: ROOM.y, z: ROOM.z, mode: "sit", expr: t < tCanguru ? "suspicious" : t < tAve ? "confused" : "shock", arms: t < tAve ? "cross" : "shrug", swaps: [tCanguru, tAve] });
    const fl = Math.round((0.5 + 0.5 * Math.sin(t * 14)) * 4) / 4;
    popF(S, this, c, "canguru" + fl, 520, 620, (p) => fxCanguru(p, fl), tCanguru, 280, 420, 0.38, { dur: 0.16 });
    popF(S, this, c, "aveStamp", 760, 380, (p) => fxBigStamp(p, "AVE?!", "#d42a2a", "#fbf6ea"), tAve, 770, 330, 0.48, { slam: true, dur: 0.16, rot: -0.08 });
  },
});
// ================================================================ 16. "Só que tem um detalhe:" The officer on deck, whispering.
shot({
  name: "detalhe", set: "mar", light: "sea", a: C(9, 0), b: C(9, 1), sun: { az: 120, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [8.1, 3.5, 3.3], look: [7.4, 3.38, 0], fov: 40 }, { t: 1.6, pos: [8.05, 3.5, 3.1], look: [7.4, 3.4, 0], fov: 39 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    S.pose(S.br[0], [0, 0], Math.PI / 2, t, 0.4, 0);
    const d = on(S.br[0], [0, 1.98, 7.4]);
    person(S, c, CAST.ofi, { x: d[0], y: d[1], z: d[2], expr: t < tDetalhe ? "neutral" : "sly", arms: t < tDetalhe ? "cross" : "whisperL", swaps: [tDetalhe] });
    popF(S, this, c, "lupa", 400, 400, (p) => fxMagnifier(p), tDetalhe, 790, 600, 0.3, { dur: 0.15 });
  },
});
// ================================================================ 17. "a briga saiu do papel." The map: SAIU DO PAPEL.
shot({
  name: "papel", set: "mesa", light: "room", a: C(9, 1), b: C(10, 0), sun: { az: 140, el: 60 },
  cam(u) { const c = deskCam(1)(u); c.pos[1] += shake(u + this.a, tPapel, 0.02, 0.3); return c; },
  act(S, c) {
    flat(S, "mapNE1", 720, 960, (p) => fxMapaNE(p, 1, 1), 0.0, 0.012, 0.0, 0.62, 0.827, 0.02);
    popF(S, this, c, "papelStamp", 760, 380, (p) => fxStamp2(p, "SAIU DO", "PAPEL!", "#d42a2a", "#fbf6ea"), tPapel, 540, 760, 0.82, { d: 0.7, slam: true, dur: 0.16, rot: -0.1 });
  },
});
// ================================================================ 18. "1963." The French destroyer on the horizon.
shot({
  name: "y1963", set: "mar", light: "seaG", a: C(10, 0), b: C(10, 1), sun: { az: 200, el: 14 },
  cam: (u) => keyCam([{ t: 0, pos: [0, 2.6, 20], look: [10, 3.5, -100], fov: 46 }, { t: 2.0, pos: [0, 2.6, 18.5], look: [10, 3.5, -100], fov: 45 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    S.pose(S.fr, [40 - 6 * (t - this.a), -110], -Math.PI / 2, t, 0.5, 3);
    flagOn(S, c, "frmast", S.fr, S.fr.flagAt, true, 3.2);
    popF(S, this, c, "y1963", 600, 300, (p) => fxYear(p, 1963), t1963, 540, 420, 0.62, { dur: 0.15 });
  },
});
// ================================================================ 19. "A França manda um navio de GUERRA." The destroyer close, from below.
shot({
  name: "navioFR", set: "mar", light: "seaG", a: C(10, 1), b: C(11, 0), sun: { az: 200, el: 14 },
  cam(u) { const c = keyCam([{ t: 0, pos: [-7, 1.6, 8], look: [2, 6, -26], fov: 50 }, { t: 2.8, pos: [-6.4, 1.6, 6.8], look: [2, 6.2, -26], fov: 49 }], u); c.pos[1] += shake(u + this.a, tGuerra10, 0.05, 0.3); return c; },
  act(S, c) {
    S.reset();
    const t = c.t;
    S.pose(S.fr, [0, -32], 0.35, t, 0.5, 3);
    flagOn(S, c, "frmast2", S.fr, S.fr.flagAt, true, 2.6);
    popF(S, this, c, "navioStamp", 760, 380, (p) => fxStamp2(p, "NAVIO DE", "GUERRA!", "#d42a2a", "#fbf6ea"), tGuerra10, 540, 1240, 0.8, { slam: true, dur: 0.16, rot: 0.06 });
  },
});
// ================================================================ 20. "E o Brasil?" The officer on deck, a question.
shot({
  name: "brasil", set: "mar", light: "sea", a: C(11, 0), b: C(11, 1), sun: { az: 120, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [7.7, 3.55, 3.4], look: [7.4, 3.38, 0], fov: 40 }, { t: 1.6, pos: [7.72, 3.55, 3.2], look: [7.4, 3.4, 0], fov: 39 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    S.pose(S.br[0], [0, 0], Math.PI / 2, t, 0.4, 0);
    const d = on(S.br[0], [0, 1.98, 7.4]);
    person(S, c, CAST.ofi, { x: d[0], y: d[1], z: d[2], expr: "confused", arms: "shrug", swaps: [tBrasil11] });
    popF(S, this, c, "brasilQ", 220, 300, (p) => fxQ(p, "#f4cf3a"), tBrasil11, 820, 520, 0.2, { dur: 0.14 });
  },
});
// ================================================================ 21. "Mobiliza a Marinha." Three warships in line.
shot({
  name: "marinha", set: "mar", light: "sea", a: C(11, 1), b: C(11, 2), sun: { az: 140, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [18, 4.5, 12], look: [-18, 2.5, -40], fov: 50 }, { t: 1.4, pos: [17.4, 4.4, 11.2], look: [-18, 2.5, -40], fov: 49 }], u),
  act(S, c) {
    S.reset();
    const t = c.t, dx = 6 * (t - this.a);
    [[-14, -24], [-34, -40], [-54, -56]].forEach(([x, z], i) => { S.pose(S.br[i], [x + dx, z], Math.PI / 2, t, 0.5, i); flagOn(S, c, "brf" + i, S.br[i], S.br[i].flagAt, false, 2.6); });
    popF(S, this, c, "marinhaT", 900, 300, (p) => fxTitle(p, "A MARINHA", "EM ALERTA!"), tMarinha11, 540, 360, 0.8, { dur: 0.15 });
  },
});
// ================================================================ 22. "em pleno CARNAVAL." The officer under confetti.
shot({
  name: "carnaval", set: "mar", light: "sea", a: C(11, 2), b: C(12, 0), sun: { az: 120, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [7.95, 3.5, 3.5], look: [7.4, 3.38, 0], fov: 40 }, { t: 1.6, pos: [7.9, 3.5, 3.3], look: [7.4, 3.4, 0], fov: 39 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    S.pose(S.br[0], [0, 0], Math.PI / 2, t, 0.4, 0);
    const d = on(S.br[0], [0, 1.98, 7.4]);
    person(S, c, CAST.ofi, { x: d[0], y: d[1], z: d[2], expr: t < tCarnaval ? "nervous" : "shock", arms: t < tCarnaval ? "hips" : "shrug", swaps: [tCarnaval] });
    if (t > tCarnaval - 0.1) for (const [i, x] of [[0, 125], [1, 955]]) popF(S, this, c, "confetti" + i + (Math.round(t * 10) % 30), 600, 600, (p) => fxConfetti(p, t * 0.6 + i, 3 + i), tCarnaval - 0.1, x, 820, 0.23, { d: 1.0, dur: 0.12 });
    popF(S, this, c, "mascara" + (Math.round(t * 6) % 12), 560, 420, (p) => fxCarnaval(p, t), tCarnaval, 790, 1300, 0.4, { dur: 0.16, rot: 0.12 });
    popF(S, this, c, "carnavalT", 1000, 320, (p) => fxRibbon(p, "CARNAVAL!", "#f4cf3a", "#8a1f8a"), tCarnaval, 540, 360, 0.86, { dur: 0.15 });
  },
});
// ================================================================ 23. "O governo avisou: a lagosta NÃO vai ser pescada." The paper; NÃO.
shot({
  name: "avisou", set: "mesa", light: "room", a: C(12, 0), b: C(13, 0), sun: { az: 140, el: 60 },
  cam(u) { const c = deskCam()(u); c.pos[1] += shake(u + this.a, tNao12, 0.02, 0.3); return c; },
  act(S, c) {
    const t = c.t, k = easeOut((t - (this.a + 0.04)) / 0.4);
    flat(S, "jornalLag", 720, 960, (p) => fxJornalLag(p), 0.0, 0.012, -0.9 + 0.9 * k, 0.62, 0.827, 0.1 * (1 - k) - 0.03);
    popF(S, this, c, "naoStamp", 760, 380, (p) => fxBigStamp(p, "NÃO!", "#d42a2a", "#fbf6ea"), tNao12, 800, 900, 0.5, { d: 0.7, slam: true, dur: 0.16, rot: 0.12 });
  },
});
// ================================================================ 24. "Mas espera: teve tiro?" The face-off.
shot({
  name: "tiro", set: "mar", light: "sea", a: C(13, 0), b: C(14, 0), sun: { az: 160, el: 30 },
  cam: (u) => keyCam([{ t: 0, pos: [4, 5.5, 12], look: [0.5, 3.2, -60], fov: 40 }, { t: 1.6, pos: [4, 5.4, 11], look: [0.5, 3.2, -60], fov: 39 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    S.pose(S.br[0], [0, -10], Math.PI, t, 0.5, 0); flagOn(S, c, "brT", S.br[0], S.br[0].sternFlag, false, 1.6);
    S.pose(S.fr, [2, -55], 0, t, 0.5, 3); flagOn(S, c, "frT", S.fr, S.fr.flagAt, true, 2.6);
    popF(S, this, c, "tiroQ", 220, 300, (p) => fxQ(p, "#f4cf3a"), tTiro13, 540, 700, 0.2, { dur: 0.14 });
  },
});
// ================================================================ 25. "Nenhum." NENHUM TIRO.
shot({
  name: "nenhum", set: "mar", light: "sea", a: C(14, 0), b: C(14, 1), sun: { az: 160, el: 30 },
  cam: (u) => keyCam([{ t: 0, pos: [4, 5.5, 12], look: [0.5, 3.2, -60], fov: 40 }, { t: 1.6, pos: [4, 5.4, 11], look: [0.5, 3.2, -60], fov: 39 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    S.pose(S.br[0], [0, -10], Math.PI, t, 0.5, 0); flagOn(S, c, "brT", S.br[0], S.br[0].sternFlag, false, 1.6);
    S.pose(S.fr, [2, -55], 0, t, 0.5, 3); flagOn(S, c, "frT", S.fr, S.fr.flagAt, true, 2.6);
    popF(S, this, c, "nenhumStamp", 760, 380, (p) => fxStamp2(p, "NENHUM", "TIRO!", "#1f8f3a", "#fbf6ea"), tNenhum, 540, 760, 0.8, { slam: true, dur: 0.16, rot: -0.07 });
  },
});
// ================================================================ 26. "E o navio francês foi embora." The officer waves the destroyer goodbye.
shot({
  name: "embora", set: "mar", light: "seaG", a: C(14, 1), b: C(15, 0), sun: { az: 200, el: 14 },
  cam: (u) => keyCam([{ t: 0, pos: [6.4, 3.5, 5.6], look: [8.6, 3.0, -40], fov: 46 }, { t: 1.6, pos: [6.45, 3.5, 5.3], look: [8.6, 3.0, -40], fov: 45 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    S.pose(S.br[0], [0, 0], Math.PI / 2, t, 0.4, 0);
    const d = on(S.br[0], [-1.8, 1.98, 7.2]);
    person(S, c, CAST.ofi, { x: d[0], y: d[1], z: d[2], expr: t < tEmbora ? "smug" : "grin", arms: "wave2", armK: t * 7, swaps: [tEmbora] });
    S.pose(S.fr, [12, -50 - 9 * (t - this.a)], Math.PI, t, 0.5, 3); flagOn(S, c, "frE", S.fr, S.fr.sternFlag, true, 1.8);
  },
});
// ================================================================ 27. "No fim, um acordo:" The agreement is signed.
shot({
  name: "acordo", set: "mesa", light: "room", a: C(15, 0), b: C(15, 2), sun: { az: 140, el: 60 },
  cam: deskCam(),
  act(S, c) {
    const t = c.t, k = easeOut((t - (this.a + 0.04)) / 0.4), ks = Math.round(clamp01((t - tAcordo) / 0.8) * 6) / 6;
    flat(S, "acordo" + ks, 720, 960, (p) => fxAcordo(p, ks), 0.0, 0.012, -0.9 + 0.9 * k, 0.62, 0.827, 0.1 * (1 - k) - 0.02);
  },
});
// ================================================================ 28. "vinte e seis barcos franceses puderam pescar por cinco anos." The fleet.
shot({
  name: "vinteseis", set: "mar", light: "sea", a: C(15, 2), b: C(16, 0), sun: { az: 140, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [6, 9, 18], look: [0, 0, -30], fov: 52 }, { t: 3.4, pos: [5, 8.4, 15.5], look: [0, 0, -30], fov: 51 }], u),
  act(S, c) {
    S.reset(); fleet(S, c);
    popF(S, this, c, "vinteT", 900, 300, (p) => fxTitle(p, "26 BARCOS", "POR 5 ANOS"), tVinte, 540, 360, 0.82, { dur: 0.15 });
  },
});
// ================================================================ 29. "Ou seja: a guerra mais esquisita do Brasil acabou sem tiro..." Side by side, smiling.
shot({
  name: "ouseja", set: "interior", light: "room", a: C(16, 0), b: C(16, 2), sun: { az: 150, el: 48 },
  cam: (u) => keyCam([{ t: 0, pos: [23.63, 1.4, 0.0], look: [23.62, 1.15, -3.35], fov: 40 }, { t: 3.5, pos: [23.63, 1.4, -0.1], look: [23.62, 1.16, -3.35], fov: 39.5 }], u),
  act(S, c) {
    const t = c.t;
    person(S, c, CAST.ofi, { x: 23.25, y: ROOM.y, z: ROOM.z, mode: "sit", expr: t < tTiro16 ? "smile" : "grin", arms: t < tTiro16 ? "cross" : "cheer", armK: t * 5, swaps: [tEsquisita, tTiro16] });
    person(S, c, CAST.dipfr, { x: 24.0, y: ROOM.y, z: ROOM.z, mode: "sit", expr: t < tTiro16 ? "smile" : "laugh", arms: t < tTiro16 ? "cross" : "cheer", armK: t * 5 + 1, swaps: [tEsquisita, tTiro16] });
    popF(S, this, c, "semTiro", 760, 380, (p) => fxStamp2(p, "SEM", "TIRO!", "#1f8f3a", "#fbf6ea"), tTiro16, 540, 380, 0.66, { slam: true, dur: 0.16, rot: -0.06 });
  },
});
// ================================================================ 30. "e com lagosta pra todo mundo." Dinner.
shot({
  name: "todomundo", set: "interior", light: "room", a: C(16, 2), b: C(17, 0), sun: { az: 150, el: 48 },
  cam: (u) => keyCam([{ t: 0, pos: [24.0, 2.0, 1.5], look: [24, 0.9, -3.2], fov: 46 }, { t: 1.9, pos: [24.0, 1.98, 1.3], look: [24, 0.91, -3.2], fov: 46 }], u),
  act(S, c) {
    const t = c.t;
    [[CAST.ofi, ROOM.ofi, "grin"], [CAST.dipbr, ROOM.br, "laugh"], [CAST.dipfr, ROOM.fr, "grin"]].forEach(([P, x, e], i) => person(S, c, P, { x, y: ROOM.y, z: ROOM.z, mode: "sit", expr: e, arms: "cheer", armK: t * 6 + i, swaps: [tLagosta16, tTodo] }));
    for (const x of [ROOM.ofi, ROOM.br, ROOM.fr]) flat(S, "prato", 600, 420, (p) => fxPrato(p), x, 0.935, -2.42, 0.5, 0.35, 0);
    popF(S, this, c, "pratoBig", 600, 420, (p) => fxPrato(p), tLagosta16 - 0.1, 540, 1250, 0.62, { dur: 0.16 });
  },
});
// ================================================================ 31. "E você: lagosta anda ou nada? Comenta aí." (back to the hook)
shot({
  name: "voce", set: "fundo", light: "deep", a: C(17, 0), b: DURATION, sun: { az: 150, el: 70 },
  cam: (u) => keyCam([{ t: 0, pos: [0.32, 0.48, 1.4], look: [0.15, 0.4, 0], fov: 40 }, { t: 3.0, pos: [0.3, 0.48, 1.25], look: [0.15, 0.41, 0], fov: 39 }], u),
  act(S, c) {
    const t = c.t;
    lob(S, c, LOBP, 0.9, { mood: t < tComenta ? "sly" : "happy", walk: t < tAnda17 ? undefined : t * 6 });
    bubbles(S, c, [0.3, 0, -0.4], 4, 0.8);
    popF(S, this, c, "andaOuNada", 700, 320, (p) => fxComment(p, "ANDA OU NADA?", "COMENTA AÍ"), tVoce + 0.1, 540, 360, 0.84, { dur: 0.16 });
  },
});

// ---------------- sound cues ----------------
export const CUES = {
  psiu: 0.1, guerra0: tGuerra0, lagosta0: tLagosta0, motivo: tMotivo, ridiculo: tRidiculo, y1961: t1961, barcos: tBarcos, pescam: tPescam,
  pernambuco: tPernambuco, reclama: tReclama, nossa3: tNossa3, franca4: tFranca4, nada4: tNada4, pescar4: tPescar4, rebate: tRebate, anda5: tAnda5,
  plataforma: tPlataforma, imagina: tImagina, seria: tSeria, anda6: tAnda6, nada6: tNada6, oficial: tOficial, mandou: tMandou, peixe: tPeixe,
  pulinhos: tPulinhos, canguru: tCanguru, ave: tAve, detalhe: tDetalhe, briga: tBriga, papel: tPapel, y1963: t1963, franca10: tFranca10,
  navio10: tNavio10, guerra10: tGuerra10, brasil11: tBrasil11, mobiliza: tMobiliza, marinha11: tMarinha11, carnaval: tCarnaval, governo: tGoverno,
  nao12: tNao12, pescada: tPescada, espera13: tEspera13, tiro13: tTiro13, nenhum: tNenhum, navio14: tNavio14, embora: tEmbora, acordo: tAcordo,
  vinte: tVinte, cinco: tCinco, seja16: tSeja16, esquisita: tEsquisita, tiro16: tTiro16, lagosta16: tLagosta16, todo: tTodo, voce: tVoce,
  anda17: tAnda17, nada17: tNada17, comenta: tComenta,
  cuts: SHOTS.map((s) => s.a), sets: SHOTS.map((s) => s.set), names: SHOTS.map((s) => s.name),
  starts: Object.fromEntries(SHOTS.map((s) => [s.name, s.a])),
};

// ---------------- timeline helpers ----------------
for (const s of SHOTS) { s.fa = Math.round(s.a * FPS); s.fb = Math.min(TOTAL, Math.round(s.b * FPS)); s.dur = s.b - s.a; }
SHOTS[SHOTS.length - 1].fb = TOTAL;
SHOTS.forEach((s, i) => { if (i > 0 && s.xf === undefined && SHOTS[i - 1].set !== s.set) s.xf = 3; });
export const FLASH_AT = tGuerra0;
export const shotAt = (f) => SHOTS.find((s) => f >= s.fa && f < s.fb) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f) => {
  const s = shotAt(f), i = SHOTS.indexOf(s);
  if (s.xf && i > 0 && f < s.fa + s.xf) return [{ shot: SHOTS[i - 1], alpha: 1 }, { shot: s, alpha: (f - s.fa + 1) / (s.xf + 1) }];
  return [{ shot: s, alpha: 1 }];
};
/** short white flashes: GUERRA, NAVIO DE GUERRA, AVE?! */
const FLASHES = [[tGuerra0 + 0.02, 0.35], [tGuerra10 + 0.02, 0.3], [tAve + 0.02, 0.3]];
export const flashAt = (f) => { let v = 0; for (const [t0, a] of FLASHES) { const d = f - Math.round(t0 * FPS); if (d >= 0 && d < 4) v = Math.max(v, a * [1, 0.58, 0.29, 0.11][d]); } return v; };
export { V, LINES, W, keyCam, inFront };
