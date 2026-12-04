// Shot plan for "A guerra dos emus" (Austrália, 1932), timed to timing.js (narration 68.3 s, 18 lines). Lines:
// 0 hook (Australia sent the ARMY against birds), 1 and the birds WON, 2 Australia 1932: WWI veterans grow wheat, 3 then
// TWENTY THOUSAND emus arrive, 4 they eat the wheat, knock the fences down... and the rabbits get in too, 5 the farmers call
// for help... the government sends the ARMY, 6 a major, two soldiers, two machine guns, TEN THOUSAND rounds, 7 imagine you:
// a soldier with a machine gun... against a bird your SIZE, 8 the catch: emus run. A LOT, 9 they scatter in little groups and
// vanish, 10 an ambush, a THOUSAND emus in sight... the gun jams, 11 a gun on a truck... the truck can't catch them, 12 in six
// days the army RETREATS, 13 it gets worse: they come back... TEN rounds per emu, 14 the major: they face machine guns like
// TANKS, 15 the joke in parliament: medals, only for the EMUS, 16 Australia lost a WAR... to birds, 17 army or emus? comment.
// Places: fazenda (the wheat farm: fence, wheat rows, the track, the truck), frente (the army camp in the outback: sandbags,
// tents, the dam), interior (the government office x 0, the parliament x 24), mesa (the map, the machine guns).
import * as THREE from "three";
import { DURATION, PHRASES } from "./timing.js";
import { fxBigStamp, fxStamp2, fxQ, fxSpark, fxShh, fxTitle, fxComment, fxSweat, fxName, fxMedal, fxSetaVoce, fxFala, fxMagnifier,
  fxPoof, fxYear, fxCalendario, fxBandeiraBranca, fxFaixa, fxEmu, fxMetralhadora, fxMapaAU, fxTanque, fxCoelho } from "./src/toonx.js";
import { lidAt } from "./cast.js";
import { FENCE_Z, GAP, DAM } from "./world.js";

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

// ---------------- the emus, the guns, the rabbits ----------------
const q = (x, n) => Math.round((x ?? 0) * n) / n;
const EW = 1.42, EH = (EW * 800) / 600;   // an emu card about 1.7 m tall
/** an emu standing on the ground point P; o: pose, mood, t (leg phase), look, flip, medal, blush, s (scale), dy (hop) */
const emu = (S, c, P, o = {}) => {
  const oo = { pose: o.pose ?? "stand", mood: o.mood ?? "happy", t: q(((o.t ?? c.t * 2.4) % 1 + 1) % 1, 8), look: q(o.look ?? 0.4, 2), flip: !!o.flip, medal: !!o.medal, blush: !!o.blush, lines: o.lines };
  const key = `emu_${oo.pose}_${oo.mood}_${oo.pose === "run" ? oo.t : 0}_${oo.look}_${oo.flip ? 1 : 0}_${oo.medal ? 1 : 0}_${oo.blush ? 1 : 0}_${oo.lines === false ? 0 : 1}`;
  const s = o.s ?? 1, w = EW * s, h = EH * s;
  S.cast.fx({ key, cw: 600, ch: 800, draw: (p) => fxEmu(p, oo), x: P[0], y: (P[1] ?? 0) + h * 0.4625 + (o.dy ?? 0), z: P[2], w, h, face: "yaw" });
};
/** the machine gun card anchored at P (centre), width w */
const gun = (S, c, P, w, o = {}) => {
  const f = q(o.fire ?? 0, 2), j = q(o.jam ?? 0, 4), h = (w * 420) / 900;
  S.cast.fx({ key: `gun_${f}_${j}`, cw: 900, ch: 420, draw: (p) => fxMetralhadora(p, { fire: f, jam: j }), x: P[0], y: P[1], z: P[2], w, h, face: "yaw", rot: o.rot ?? 0 });
};
const coelho = (S, c, P, k, w = 0.34) => { const kk = q(k, 2), h = (w * 360) / 320;
  S.cast.fx({ key: "coelho" + kk, cw: 320, ch: 360, draw: (p) => fxCoelho(p, kk), x: P[0], y: P[1] + h * 0.45, z: P[2], w, h, face: "yaw" }); };

// ---------------- the cast (nobody alive) ----------------
const KHAKI = { jacket: "#8a7a4a", pants: "#6a5a3a", boots: "#3a2a1e", hat: "cap", cap: "#6a5a34", buttons: "#c9a24a" };
const CAST = {
  // the major (moustache, a red band on the cap) and two soldiers
  major: { o: { ...KHAKI, cap: "#5a4a2a", hair: "#4a3426", skin: "#f0c8a8", moustache: "#4a3426", sash: "#b8242c" }, seed: 951 },
  sold1: { o: { ...KHAKI, hair: "#c8a060", skin: "#f2c9a8" }, seed: 957 },
  sold2: { o: { ...KHAKI, hair: "#2a1a13", skin: "#e0b08a" }, seed: 963 },
  // the farmer, a WWI veteran: blue work shirt, brown hat
  faz: { o: { jacket: "#4a6a9a", pants: "#6a5a3a", boots: "#3a2a1e", hat: "cap", cap: "#8a6a4a", hair: "#8a6a3a", skin: "#e8b890", moustache: "#8a6a3a" }, seed: 971 },
  // the man from the government, seated at his desk
  gov: { o: { jacket: "#2f3a4f", pants: "#2f3a4f", boots: "#1e1e22", hat: "hair", hair: "#8a8a8a", skin: "#f0c8a8", tie: "#b8242c", build: "stout" }, seed: 977 },
  // members of parliament
  mp1: { o: { jacket: "#2a2a34", pants: "#2a2a34", boots: "#1e1e22", hat: "hair", hair: "#d8d4cc", skin: "#f0c8a8", moustache: "#d8d4cc", tie: "#f4f1ea" }, seed: 981 },
  mp2: { o: { jacket: "#4a3a5a", pants: "#3a3a44", boots: "#1e1e22", hat: "hair", hair: "#3a2a20", skin: "#e0b08a", tie: "#2f6a5a" }, seed: 983 },
  mp3: { o: { jacket: "#3a4a3a", pants: "#3a3a44", boots: "#1e1e22", hat: "hair", hair: "#6a4a2a", skin: "#f2c9a8", moustache: "#6a4a2a", tie: "#b8242c", build: "stout" }, seed: 987 },
  // VOCÊ as a soldier: khaki with a green cap
  voce: { o: { ...KHAKI, cap: "#2fa35a", hair: "#2b1d16", skin: "#d9a07c" }, seed: 241 },
};
export { CAST, person };

// ---------------- places ----------------
const BAGS = { z: 0.0 };                                       // the sandbag wall (frente), soldiers behind it
const TROOP = [[CAST.sold1, -3.4, -0.65], [CAST.major, -2.6, -0.7], [CAST.sold2, -1.8, -0.65]];
const GUN_ON_BAGS = [-0.9, 1.05, 0.32];
const bagsCam = (k = 0) => cam2([-1.7, 1.6, 5.8 - 0.15 * k], [-2.1, 1.12, -0.4], 48, [-1.72, 1.6, 5.45 - 0.15 * k], [-2.1, 1.13, -0.4], 47);
const farmCam = (x = 0, k = 0) => cam2([x, 1.55, 3.7 - 0.2 * k], [x, 1.15, -6], 46, [x, 1.55, 3.3 - 0.2 * k], [x, 1.16, -6], 45);
const deskCam = (k = 0) => cam2([0.0, 1.78, 0.56], [0, 0, 0.2], 45, [0.0, 1.66 - 0.04 * k, 0.54], [0, 0, 0.2], 44, 3);
const emuClose = (P, k = 0) => cam2([P[0] + 0.31, 1.52, P[2] + 1.35 - 0.05 * k], [P[0] + 0.3, 1.5, P[2]], 40, [P[0] + 0.31, 1.52, P[2] + 1.2 - 0.05 * k], [P[0] + 0.3, 1.51, P[2]], 39, 2.5);
const ROOM = { light: "room", sun: { az: 150, el: 48 } }, DESK = { light: "room", sun: { az: 140, el: 60 } };
const FARM = { light: "farm", sun: { az: 140, el: 50 } }, FARMG = { light: "farmG", sun: { az: 210, el: 14 } }, SAV = { light: "sav", sun: { az: 150, el: 46 } };
const troop = (S, c, expr, arms, swaps = [], o = {}) => TROOP.forEach(([P, x, z], i) => person(S, c, P, { x, y: 0, z, expr: Array.isArray(expr) ? expr[i] : expr, arms: Array.isArray(arms) ? arms[i] : arms, armK: c.t * 6 + i, swaps, ...o }));

// ---------------- word times ----------------
const tAustralia0 = R(0, "austrália"), tExercito0 = R(0, "exército"), tPassaros0 = R(0, "pássaros");
const tGanharam = R(1, "ganharam");
const tAustralia2 = R(2, "austrália"), t1932 = R(2, "1932"), tSoldados2 = R(2, "ex-soldados"), tTrigo2 = R(2, "trigo");
const tVinte = R(3, "vinte"), tEmus3 = R(3, "emus");
const tComem = R(4, "comem"), tDerrubam = R(4, "derrubam"), tCoelhos = R(4, "coelhos");
const tSocorro = R(5, "socorro"), tGoverno = R(5, "governo"), tExercito5 = R(5, "exército");
const tMajor = R(6, "major"), tDois = R(6, "dois"), tDuas = R(6, "duas"), tDez6 = R(6, "dez");
const tVoce7 = R(7, "você"), tSoldado7 = R(7, "soldado"), tMetralhadora7 = R(7, "metralhadora"), tPassarinho7 = R(7, "passarinho"), tTamanho = R(7, "tamanho");
const tDetalhe = R(8, "detalhe"), tCorre = R(8, "corre"), tMuito = R(8, "muito");
const tEspalham = R(9, "espalham"), tSomem = R(9, "somem");
const tEmboscada = R(10, "emboscada"), tMil10 = R(10, "mil"), tTrava = R(10, "trava");
const tCaminhao11 = R(11, "caminhão"), tAlcanca = R(11, "alcança");
const tSeis = R(12, "seis"), tRecua = R(12, "recua");
const tPiora = R(13, "piora"), tVoltam = R(13, "voltam"), tDez13 = R(13, "dez");
const tMajor14 = R(14, "major"), tEnfrentam = R(14, "enfrentam"), tTanques = R(14, "tanques");
const tParlamento = R(15, "parlamento"), tPiada = R(15, "piada"), tMedalha = R(15, "medalha"), tEmus15 = R(15, "emus");
const tPerdeu = R(16, "perdeu"), tGuerra16 = R(16, "guerra"), tPassarinho16 = R(16, "passarinho");
const tVoce17 = R(17, "você"), tApostaria = R(17, "apostaria"), tEmus17 = R(17, "emus"), tComenta = R(17, "comenta");

export const SHOTS = [];
const shot = (o) => { o.id = SHOTS.length + 1; o.dof ??= () => ({ cInf: 3 }); SHOTS.push(o); return o; };

// ================================================================ 1. HOOK A: "Espera." An emu, close, whispering.
const HERO = [0, 0, -2.0];
shot({
  name: "hookA", set: "fazenda", ...FARM, a: 0, b: C(0, 1),
  cam: cam2([0.36, 1.53, -0.75], [0.3, 1.5, -2.0], 40, [0.36, 1.53, -0.85], [0.3, 1.5, -2.0], 39, 1.2),
  act(S, c) {
    S.reset();
    emu(S, c, HERO, { mood: "sly", look: 0.8 });
    popF(S, this, c, "psiu", 500, 300, (p) => fxShh(p), 0.1, 300, 560, 0.4, { d: 0.5, dur: 0.14 });
  },
});
// ================================================================ 2. HOOK B: "A Austrália mandou o EXÉRCITO contra pássaros." The troop; EXÉRCITO; an emu barges in.
shot({
  name: "hookB", set: "frente", ...SAV, a: C(0, 1), b: C(1, 0),
  cam(u) { const c = keyCam([{ t: 0, pos: [-2.55, 1.5, 1.6], look: [-2.6, 1.45, -0.7], fov: 40, roll: -0.06 }, { t: 0.3, pos: [-1.7, 1.6, 6.1], look: [-2.1, 1.15, -0.6], fov: 48 }, { t: 2.8, pos: [-1.72, 1.6, 5.85], look: [-2.1, 1.16, -0.6], fov: 48 }], u);
    c.pos[1] += shake(u + this.a, tExercito0, 0.03, 0.3); return c; },
  act(S, c) {
    const t = c.t;
    S.reset();
    troop(S, c, t < tPassaros0 ? ["stern", "proud", "stern"] : "shock", t < tExercito0 ? "hips" : t < tPassaros0 ? ["cross", "raiseL", "cross"] : "shrug", [tExercito0, tPassaros0]);
    gun(S, c, GUN_ON_BAGS, 1.3);
    popF(S, this, c, "exStamp", 760, 380, (p) => fxStamp2(p, "EXÉRCITO", "", "#2f5a3a", "#fbf6ea"), tExercito0, 540, 360, 0.74, { d: 1.0, slam: true, dur: 0.16, rot: -0.06 });
    if (t > tPassaros0 - 0.1) emu(S, c, [0.4 - 0.6 * (1 - easeOut((t - tPassaros0 + 0.1) / 0.3)), 0, 0.9], { mood: "smug", look: -0.8, flip: true });
  },
});
// ================================================================ 3. "E os pássaros... GANHARAM." Emus hopping in front of the wheat; GANHARAM!
shot({
  name: "ganharam", set: "fazenda", ...FARM, a: C(1, 0), b: C(2, 0),
  cam: farmCam(0.5),
  act(S, c) {
    const t = c.t;
    S.reset();
    [[-0.35, -2.7, 0], [0.5, -2.2, 1], [1.35, -2.8, 2]].forEach(([x, z, i]) => emu(S, c, [x, 0, z], { mood: t < tGanharam ? "happy" : "laugh", dy: t > tGanharam ? 0.18 * Math.abs(Math.sin((t - tGanharam) * 7 + i)) : 0, flip: i === 2, look: i === 2 ? -0.4 : 0.4 }));
    popF(S, this, c, "ganhStamp", 760, 380, (p) => fxStamp2(p, "GANHARAM!", "", "#1f8f3a", "#fbf6ea"), tGanharam, 540, 380, 0.8, { d: 1.0, slam: true, dur: 0.16, rot: -0.06 });
  },
});
// ================================================================ 4. "Austrália, 1932." The map; the west; 1932.
shot({
  name: "mapa", set: "mesa", ...DESK, a: C(2, 0), b: C(2, 2),
  cam: deskCam(),
  act(S, c) {
    const t = c.t, k = easeOut((t - (this.a + 0.04)) / 0.4), kw = q(clamp01((t - tAustralia2) / 0.4), 4);
    flat(S, "mapaAU" + kw, 760, 640, (p) => fxMapaAU(p, kw), 0.0, 0.012, -0.8 + 1.0 * k, 0.66, 0.556, 0.08 * (1 - k));
    popF(S, this, c, "y1932", 600, 300, (p) => fxYear(p, 1932), t1932, 540, 1500, 0.6, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 5. "Ex-soldados da Primeira Guerra plantam trigo." The farmer, a veteran, by his wheat.
shot({
  name: "trigo", set: "fazenda", ...FARM, a: C(2, 2), b: C(3, 0),
  cam: cam2([-0.2, 1.55, 0.9], [-0.35, 1.38, -3.0], 42, [-0.22, 1.55, 0.6], [-0.35, 1.39, -3.0], 41),
  act(S, c) {
    const t = c.t;
    S.reset();
    person(S, c, CAST.faz, { x: -0.45, y: 0, z: -2.9, expr: t < tTrigo2 ? "proud" : "grin", arms: t < tTrigo2 ? "hips" : "raiseL", swaps: [tSoldados2, tTrigo2] });
    popF(S, this, c, "medalF", 260, 360, (p) => fxMedal(p), tSoldados2, 360, 1120, 0.16, { d: 1.0, dur: 0.15 });
    popF(S, this, c, "fazTag", 900, 240, (p) => fxName(p, "EX-SOLDADO", "da 1ª Guerra"), tSoldados2 + 0.2, 540, 360, 0.8, { d: 1.0, dur: 0.15 });
    popF(S, this, c, "trigoT", 1000, 320, (p) => fxFaixa(p, "TRIGO", "#f4cf3a", "#7a5a12"), tTrigo2, 790, 760, 0.42, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 6. "Aí chegam uns VINTE MIL emus." A flock runs in across the track.
const FLOCK = Array.from({ length: 13 }, (_, i) => ({ x0: 5 + (i % 5) * 1.6 + (i * 37 % 7) * 0.3, z: -0.6 - (i % 4) * 0.9 - (i * 13 % 5) * 0.25, v: 3.2 + (i % 3) * 0.5, ph: (i * 0.37) % 1 }));
shot({
  name: "vinte", set: "fazenda", ...FARM, a: C(3, 0), b: C(4, 0),
  cam: cam2([2.0, 3.0, 11.5], [2.6, 1.0, -2.5], 50, [1.8, 2.9, 10.8], [2.6, 1.0, -2.5], 49, 2.5),
  act(S, c) {
    const t = c.t, u = t - this.a;
    S.reset();
    for (const e of FLOCK) emu(S, c, [e.x0 - e.v * u, 0, e.z], { pose: "run", t: u * 2.6 + e.ph, mood: "happy", flip: true, lines: false });
    popF(S, this, c, "vinteT", 900, 300, (p) => fxTitle(p, "20 MIL", "EMUS"), tVinte, 540, 380, 0.8, { d: 1.2, slam: true, dur: 0.16 });
  },
});
// ================================================================ 7. "Comem o trigo," An emu pecks at the wheat.
shot({
  name: "comem", set: "fazenda", ...FARM, a: C(4, 0), b: C(4, 1),
  cam: cam2([-1.6, 1.25, -1.4], [-0.9, 0.9, -5.0], 42, [-1.55, 1.25, -1.6], [-0.9, 0.9, -5.0], 41, 1.2),
  act(S, c) {
    const t = c.t, pk = Math.sin(t * 9) > 0;
    S.reset(); S.broken(true);
    emu(S, c, [GAP.x - 2.6, 0, FENCE_Z - 0.9], { pose: pk ? "peck" : "stand", mood: "happy", look: 0.8 });
    for (let i = 0; i < 3; i++) spark(S, c, this.a + 0.15 + i * 0.25, [GAP.x - 1.7 + 0.2 * i, 0.6, FENCE_Z - 0.5], 0.18);
  },
});
// ================================================================ 8. "derrubam as cercas..." The fence goes down; an emu walks through.
shot({
  name: "cercas", set: "fazenda", ...FARM, a: C(4, 1), b: C(4, 2),
  cam: shaken(cam2([GAP.x + 0.3, 1.5, 1.8], [GAP.x, 0.95, FENCE_Z], 44, [GAP.x + 0.3, 1.5, 1.5], [GAP.x, 0.96, FENCE_Z], 43, 1.2), tDerrubam),
  act(S, c) {
    const t = c.t;
    S.reset(); S.broken(t > tDerrubam);
    emu(S, c, [GAP.x + 0.2, 0, FENCE_Z + (t > tDerrubam ? 1.2 * easeOut((t - tDerrubam) / 0.8) : -0.3)], { pose: t > tDerrubam ? "run" : "stand", t: t * 2.6, mood: t > tDerrubam ? "smug" : "angry", lines: false });
    poof(S, c, tDerrubam, [GAP.x - 0.6, 0.5, FENCE_Z + 0.3], 1.1);
    popF(S, this, c, "cracS", 760, 380, (p) => fxBigStamp(p, "CRAC!", "#8a4a1a", "#fbf6ea"), tDerrubam, 540, 380, 0.6, { d: 1.0, slam: true, dur: 0.14, rot: -0.08 });
  },
});
// ================================================================ 9. "e os coelhos entram junto." Rabbits hop in through the gap.
shot({
  name: "coelhos", set: "fazenda", ...FARM, a: C(4, 2), b: C(5, 0),
  cam: cam2([GAP.x - 0.4, 1.3, 1.9], [GAP.x, 0.6, FENCE_Z - 0.5], 44, [GAP.x - 0.4, 1.3, 1.6], [GAP.x, 0.61, FENCE_Z - 0.5], 43, 1.5),
  act(S, c) {
    const t = c.t;
    S.reset(); S.broken(true);
    for (let i = 0; i < 5; i++) { const t0 = tCoelhos - 0.3 + i * 0.22, k = clamp01((t - t0) / 1.4); if (t < t0) continue;
      const hopK = Math.abs(Math.sin((t - t0) * 9)), x = GAP.x - 1.2 + i * 0.55 + 0.3 * Math.sin(i), z = FENCE_Z + 2.2 - 3.0 * k;
      coelho(S, c, [x, 0.25 * hopK, z], hopK > 0.6 ? 1 : 0); }
    popF(S, this, c, "coelhoT", 1000, 320, (p) => fxFaixa(p, "COELHOS!", "#fbf6ea", "#5a3a22"), tCoelhos, 540, 380, 0.5, { d: 1.2, dur: 0.15 });
  },
});
// ================================================================ 10. "Os fazendeiros pedem socorro..." The farmer shouts.
shot({
  name: "socorro", set: "fazenda", ...FARM, a: C(5, 0), b: C(5, 1),
  cam: cam2([-0.3, 1.52, 0.4], [-0.45, 1.42, -2.9], 42, [-0.31, 1.52, 0.15], [-0.45, 1.43, -2.9], 41, 1.5),
  act(S, c) {
    const t = c.t;
    S.reset(); S.broken(true);
    person(S, c, CAST.faz, { x: -0.45, y: 0, z: -2.9, expr: t < tSocorro ? "nervous" : "shout", arms: t < tSocorro ? "cross" : "wave2", armK: t * 8, swaps: [tSocorro] });
    popF(S, this, c, "falaSoc", 560, 320, (p) => fxFala(p, "SOCORRO!", "#d93b3b", true), tSocorro, 760, 520, 0.5, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 11. "e o governo manda o EXÉRCITO." The government; EXÉRCITO!
shot({
  name: "governo", set: "interior", ...ROOM, a: C(5, 1), b: C(6, 0),
  cam: shaken(cam2([0.15, 1.42, 0.5], [0.0, 1.08, -3.35], 42, [0.1, 1.42, 0.05], [0.0, 1.1, -3.35], 41, 2), tExercito5),
  act(S, c) {
    const t = c.t;
    person(S, c, CAST.gov, { x: 0, y: 0.6, z: -3.35, mode: "sit", expr: t < tExercito5 ? "stern" : "shout", arms: t < tExercito5 ? "cross" : "pointL", pointAng: -0.4, swaps: [tGoverno, tExercito5] });
    popF(S, this, c, "exStamp5", 760, 380, (p) => fxStamp2(p, "EXÉRCITO!", "", "#2f5a3a", "#fbf6ea"), tExercito5, 540, 360, 0.76, { d: 1.0, slam: true, dur: 0.16, rot: -0.06 });
  },
});
// ================================================================ 12. "Um major, dois soldados," The troop by the tent; the tags.
shot({
  name: "major", set: "frente", ...SAV, a: C(6, 0), b: C(6, 2),
  cam: cam2([-5.4, 1.55, 3.4], [-5.5, 1.3, -1.6], 44, [-5.4, 1.55, 3.0], [-5.5, 1.31, -1.6], 43, 2),
  act(S, c) {
    const t = c.t;
    S.reset();
    person(S, c, CAST.major, { x: -5.5, y: 0, z: -1.5, expr: "proud", arms: t < tMajor ? "hips" : "raiseL", swaps: [tMajor] });
    person(S, c, CAST.sold1, { x: -6.3, y: 0, z: -2.1, expr: "stern", arms: "hips", swaps: [tDois] });
    person(S, c, CAST.sold2, { x: -4.7, y: 0, z: -2.1, expr: "stern", arms: "hips", swaps: [tDois] });
    popF(S, this, c, "tMaj", 1000, 320, (p) => fxFaixa(p, "1 MAJOR", "#f4cf3a", "#2f5a3a"), tMajor, 540, 380, 0.5, { d: 1.0, dur: 0.15 });
    popF(S, this, c, "tSold", 1000, 320, (p) => fxFaixa(p, "2 SOLDADOS", "#fbf6ea", "#2f5a3a"), tDois, 540, 560, 0.6, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 13. "duas metralhadoras e DEZ MIL balas." Two guns on the desk; 10 MIL BALAS.
shot({
  name: "metralhadoras", set: "mesa", ...DESK, a: C(6, 2), b: C(7, 0),
  cam: shaken(deskCam(1), tDez6),
  act(S, c) {
    const t = c.t;
    for (let i = 0; i < 2; i++) { const t0 = tDuas + i * 0.25, k = easeOut((t - t0) / 0.35); if (t < t0) continue;
      flat(S, "gunF", 900, 420, (p) => fxMetralhadora(p), (i ? 0.06 : -0.04), 0.012 + 0.004 * i, -0.15 + i * 0.3 - 0.6 * (1 - k), 0.64, 0.3, i ? 0.08 : -0.06); }
    popF(S, this, c, "balasT", 900, 300, (p) => fxTitle(p, "10 MIL", "BALAS"), tDez6, 540, 1460, 0.72, { d: 1.0, slam: true, dur: 0.16 });
  },
});
// ================================================================ 14. "Imagina você:" YOU, a soldier in the camp.
const VOCE = [-0.38, 0, 1.4];
const voceCam = (k = 0) => cam2([-0.3, 1.52, 4.4 - 0.1 * k], [-0.33, 1.4, 1.0], 42, [-0.3, 1.52, 4.15 - 0.1 * k], [-0.33, 1.41, 1.0], 41, 2.5);
shot({
  name: "imagina", set: "frente", ...SAV, a: C(7, 0), b: C(7, 1),
  cam: voceCam(),
  act(S, c) {
    const t = c.t;
    S.reset();
    person(S, c, CAST.voce, { x: VOCE[0], y: 0, z: VOCE[2], expr: t < tVoce7 ? "neutral" : "smile", arms: "hips", swaps: [tVoce7] });
    popF(S, this, c, "seta", 420, 520, (p) => fxSetaVoce(p), tVoce7, 820, 640, 0.28, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 15. "soldado, de metralhadora..." YOU with the machine gun.
shot({
  name: "soldado", set: "frente", ...SAV, a: C(7, 1), b: C(7, 3),
  cam: voceCam(1),
  act(S, c) {
    const t = c.t;
    S.reset();
    person(S, c, CAST.voce, { x: VOCE[0], y: 0, z: VOCE[2], expr: t < tMetralhadora7 ? "smile" : "proud", arms: "hips", swaps: [tSoldado7, tMetralhadora7] });
    if (t > tMetralhadora7) gun(S, c, [VOCE[0] + 0.15, 0.95, VOCE[2] + 0.35], 0.95 * (0.4 + 0.6 * easeOut((t - tMetralhadora7) / 0.16)));
  },
});
// ================================================================ 16. "contra um passarinho do seu TAMANHO." YOU and an emu, eye to eye.
shot({
  name: "tamanho", set: "frente", ...SAV, a: C(7, 3), b: C(8, 0),
  cam: shaken(cam2([0.0, 1.5, 4.9], [0.05, 1.3, 1.2], 44, [0.0, 1.5, 4.6], [0.05, 1.31, 1.2], 43, 2), tTamanho),
  act(S, c) {
    const t = c.t;
    S.reset();
    person(S, c, CAST.voce, { x: VOCE[0], y: 0, z: VOCE[2], expr: t < tTamanho ? "nervous" : "shock", arms: t < tTamanho ? "hips" : "shrug", swaps: [tPassarinho7, tTamanho] });
    emu(S, c, [0.7, 0, 1.2], { mood: t < tTamanho ? "happy" : "smug", look: -1, flip: true });
    sweat(S, c, "swV", VOCE[0], 1.5, VOCE[2], 0.05);
    popF(S, this, c, "tamS", 760, 380, (p) => fxStamp2(p, "DO SEU", "TAMANHO!", "#d42a2a", "#fbf6ea"), tTamanho, 540, 380, 0.72, { d: 1.0, slam: true, dur: 0.16, rot: -0.06 });
  },
});
// ================================================================ 17. "Só que tem um detalhe:" The emu, close, sly; the magnifier.
const EMU2 = [3, 0, -3];
shot({
  name: "detalhe", set: "frente", ...SAV, a: C(8, 0), b: C(8, 1),
  cam: emuClose(EMU2),
  act(S, c) {
    S.reset();
    emu(S, c, EMU2, { mood: "sly", look: 0.8 });
    popF(S, this, c, "lupa", 300, 300, (p) => fxMagnifier(p), tDetalhe, 300, 640, 0.3, { d: 0.9, dur: 0.15 });
  },
});
// ================================================================ 18. "emu corre. MUITO." It sprints across the plain; MUITO!
shot({
  name: "corre", set: "frente", ...SAV, a: C(8, 1), b: C(9, 0),
  cam(u) { const x = 6 + 5.5 * u; return keyCam([{ t: 0, pos: [x - 0.6, 1.4, 6.2], look: [x, 1.1, 0], fov: 46 }, { t: 9, pos: [x - 0.6, 1.4, 6.2], look: [x, 1.1, 0], fov: 46 }], u); },
  hand: 1.6,
  act(S, c) {
    const t = c.t, u = t - this.a, boost = t > tMuito ? (t - tMuito) * 9 : 0;
    S.reset();
    emu(S, c, [6 + 5.5 * u + boost, 0, 0], { pose: "run", t: u * (t > tMuito ? 4.2 : 2.8), mood: t > tMuito ? "laugh" : "happy" });
    if (t > tMuito) poof(S, c, tMuito, [6 + 5.5 * (tMuito - this.a) - 0.6, 0.4, 0.2], 1.0, "dust");
    popF(S, this, c, "muitoS", 760, 380, (p) => fxBigStamp(p, "MUITO!", "#d42a2a", "#fbf6ea"), tMuito, 540, 380, 0.7, { d: 1.0, slam: true, dur: 0.16, rot: -0.07 });
  },
});
// ================================================================ 19. "Eles se espalham em grupinhos... e somem." The flock scatters; poof.
const GROUPS = [[-1, -0.2], [1, -0.3], [0.1, -1]];
shot({
  name: "espalham", set: "frente", ...SAV, a: C(9, 0), b: C(10, 0),
  cam: cam2([4, 2.6, 6.8], [4, 0.9, -3], 46, [4, 2.5, 6.3], [4, 0.9, -3], 45, 2.5),
  act(S, c) {
    const t = c.t, k = clamp01((t - tEspalham) / 1.5);
    S.reset();
    GROUPS.forEach(([dx, dz], g) => { for (let i = 0; i < 3; i++) {
      const bx = 4 + (i - 1) * 0.9 + g * 0.3, bz = -3 + (i % 2) * 0.7, x = bx + dx * 7 * k, z = bz + dz * 6 * k;
      if (t < tSomem) emu(S, c, [x, 0, z], { pose: t > tEspalham ? "run" : "stand", t: t * 2.6 + i * 0.3 + g * 0.2, mood: "happy", flip: dx < 0, lines: false, s: 0.9 });
      poof(S, c, tSomem + 0.05 * (i + g), [x, 0.8, z], 1.2, "pf" + g + i);
    } });
  },
});
// ================================================================ 20. "Numa emboscada, com MIL emus na mira..." The troop behind the sandbags; the flock by the dam.
shot({
  name: "emboscada", set: "frente", ...SAV, a: C(10, 0), b: C(10, 2),
  cam: cam2([-3.6, 3.0, 6.5], [-1.2, 0.8, -3.0], 50, [-3.55, 2.9, 6.1], [-1.2, 0.8, -3.0], 50, 3),
  act(S, c) {
    const t = c.t;
    S.reset();
    troop(S, c, ["stern", "suspicious", "stern"], "cross", [tEmboscada]);
    gun(S, c, GUN_ON_BAGS, 1.3);
    for (let i = 0; i < 14; i++) { const x = DAM.x - 4.2 + (i % 7) * 1.1 + (i * 0.37 % 1), z = DAM.z + 6.4 - Math.floor(i / 7) * 1.8 - (i % 3) * 0.4;
      emu(S, c, [x - 0.5 * Math.sin(t * 0.8 + i), 0, z], { mood: "happy", pose: i % 4 ? "stand" : "peck", flip: i % 2 === 0, s: 0.95 }); }
    popF(S, this, c, "milT", 900, 300, (p) => fxTitle(p, "MIL EMUS", "NA MIRA"), tMil10, 540, 380, 0.78, { d: 1.2, dur: 0.15 });
  },
});
// ================================================================ 21. "a metralhadora trava." Close on the gun: smoke; TRAVOU!
shot({
  name: "trava", set: "frente", ...SAV, a: C(10, 2), b: C(11, 0),
  cam: shaken(cam2([-1.25, 1.75, 2.5], [-1.3, 1.25, -0.2], 42, [-1.26, 1.75, 2.3], [-1.3, 1.26, -0.2], 41, 1.2), tTrava),
  act(S, c) {
    const t = c.t, kf = t < tTrava ? (Math.round(t * 20) % 2) : 0, kj = clamp01((t - tTrava) / 0.5);
    S.reset();
    person(S, c, CAST.major, { x: -1.75, y: 0, z: -0.75, expr: t < tTrava ? "stern" : "shock", arms: "cross", swaps: [tTrava] });
    gun(S, c, GUN_ON_BAGS, 1.3, { fire: kf, jam: kj });
    popF(S, this, c, "travS", 760, 380, (p) => fxStamp2(p, "TRAVOU!", "", "#d42a2a", "#fbf6ea"), tTrava, 540, 380, 0.7, { d: 1.0, slam: true, dur: 0.16, rot: -0.07 });
    popF(S, this, c, "qTrava", 220, 300, (p) => fxQ(p, "#f4cf3a"), tTrava + 0.25, 820, 700, 0.14, { d: 1.0, dur: 0.14 });
  },
});
// ================================================================ 22. "Botam a arma num caminhão..." The truck with the gun on the track.
const TRUCK_V = 3.2;
shot({
  name: "caminhao", set: "fazenda", ...FARM, a: C(11, 0), b: C(11, 1),
  cam(u) { const x = -6 + TRUCK_V * u; return keyCam([{ t: 0, pos: [x + 3.2, 2.0, 7.0], look: [x, 1.4, -1.2], fov: 44 }, { t: 9, pos: [x + 3.2, 2.0, 7.0], look: [x, 1.4, -1.2], fov: 44 }], u); },
  act(S, c) {
    const t = c.t, u = t - this.a, x = -6 + TRUCK_V * u;
    S.reset(); S.broken(true);
    S.drive(x, -1.2, 0, t, TRUCK_V * u);
    person(S, c, CAST.sold1, { x: x - 1.3, y: 1.05, z: -1.2, expr: "stern", arms: "cross", swaps: [] });
    gun(S, c, [x - 0.6, 1.62, -0.75], 1.1);
    popF(S, this, c, "camT", 1000, 320, (p) => fxFaixa(p, "NO CAMINHÃO!", "#fbf6ea", "#2f5a3a"), tCaminhao11, 540, 380, 0.6, { d: 1.2, dur: 0.15 });
  },
});
// ================================================================ 23. "e o caminhão não alcança." The emus pull away; the truck bumps behind.
shot({
  name: "alcanca", set: "fazenda", ...FARMG, a: C(11, 1), b: C(12, 0),
  cam(u) { const x = 4 + 1.6 * u; return keyCam([{ t: 0, pos: [x, 3.0, 12], look: [x, 1.0, -1.2], fov: 52 }, { t: 9, pos: [x, 3.0, 12], look: [x, 1.0, -1.2], fov: 52 }], u); },
  act(S, c) {
    const t = c.t, u = t - this.a;
    S.reset(); S.broken(true);
    S.drive(-1 + 2.0 * u, -1.2, 0, t, 2.0 * u, 2.2);
    person(S, c, CAST.sold1, { x: -2.3 + 2.0 * u, y: 1.05, z: -1.2, expr: "nervous", arms: "shrug", swaps: [] });
    for (let i = 0; i < 4; i++) emu(S, c, [3 + i * 1.4 + 3.5 * u, 0, -0.6 - (i % 2) * 1.3], { pose: "run", t: u * 2.8 + i * 0.27, mood: i % 2 ? "laugh" : "happy", lines: false });
    for (let i = 0; i < 3; i++) poof(S, c, this.a + 0.1 + i * 0.45, [-3.6 + 2.0 * (0.1 + i * 0.45), 0.5, -1.0], 1.0, "dust" + i);
  },
});
// ================================================================ 24. "Em seis dias, o exército RECUA." 6 DIAS; the white flag; RECUA!
shot({
  name: "recua", set: "frente", ...SAV, a: C(12, 0), b: C(13, 0),
  cam: shaken(bagsCam(), tRecua),
  act(S, c) {
    const t = c.t;
    S.reset();
    troop(S, c, t < tRecua ? "sad" : ["sad", "nervous", "sad"], t < tRecua ? "cross" : ["cross", "shrug", "cross"], [tSeis, tRecua]);
    popF(S, this, c, "cal6", 420, 470, (p) => fxCalendario(p, "NOV 1932", "6 DIAS", "", "#2f5a3a"), tSeis, 280, 520, 0.3, { d: 1.0, dur: 0.15, rot: -0.06 });
    if (t > tRecua - 0.2) popAt(S, c, "bBranca" + (Math.round(t * 6) % 12), 360, 420, (p) => fxBandeiraBranca(p, t * 3), tRecua - 0.2, [-2.2, 2.0, -0.6], 0.7, 0.82);
    popF(S, this, c, "recuaS", 760, 380, (p) => fxBigStamp(p, "RECUA!", "#d42a2a", "#fbf6ea"), tRecua, 540, 1380, 0.7, { d: 1.0, slam: true, dur: 0.16, rot: -0.07 });
  },
});
// ================================================================ 25. "Mas espera, piora:" The emu, close, laughing.
shot({
  name: "piora", set: "fazenda", ...FARM, a: C(13, 0), b: C(13, 2),
  cam: emuClose(HERO, 1),
  act(S, c) {
    const t = c.t;
    S.reset();
    emu(S, c, HERO, { mood: t < tPiora ? "smug" : "laugh", look: 0.8, blush: t > tPiora });
  },
});
// ================================================================ 26. "eles voltam... e gastam DEZ balas pra cada emu." Back at the sandbags; 10 BALAS PRA CADA EMU.
shot({
  name: "voltam", set: "frente", ...SAV, a: C(13, 2), b: C(14, 0),
  cam: shaken(bagsCam(1), tDez13, 0.02),
  act(S, c) {
    const t = c.t;
    S.reset();
    troop(S, c, ["stern", "angry", "stern"], "cross", [tVoltam, tDez13]);
    gun(S, c, GUN_ON_BAGS, 1.3, { fire: t > tDez13 - 0.3 && t < tDez13 + 0.9 ? Math.round(t * 20) % 2 : 0 });
    popF(S, this, c, "dezT", 900, 300, (p) => fxTitle(p, "10 BALAS", "PRA CADA EMU"), tDez13, 540, 380, 0.8, { d: 1.0, slam: true, dur: 0.16 });
  },
});
// ================================================================ 27. "O major disse: eles enfrentam metralhadora como TANQUES." The major; the tank.
shot({
  name: "tanques", set: "frente", ...SAV, a: C(14, 0), b: C(15, 0),
  cam: shaken(cam2([-5.4, 1.5, 0.6], [-5.5, 1.42, -1.5], 42, [-5.4, 1.5, 0.35], [-5.5, 1.43, -1.5], 41, 3), tTanques),
  act(S, c) {
    const t = c.t;
    S.reset();
    person(S, c, CAST.major, { x: -5.5, y: 0, z: -1.5, expr: t < tEnfrentam ? "stern" : t < tTanques ? "nervous" : "shock", arms: t < tTanques ? "cross" : "shrug", swaps: [tMajor14, tEnfrentam, tTanques] });
    popF(S, this, c, "falaMaj", 560, 320, (p) => fxFala(p, "SÃO TANQUES!", "#2f5a3a", true), tEnfrentam, 600, 360, 0.5, { d: 1.0, dur: 0.15 });
    popF(S, this, c, "tanque", 640, 400, (p) => fxTanque(p), tTanques, 790, 1500, 0.44, { d: 1.0, slam: true, dur: 0.16, rot: -0.04 });
  },
});
// ================================================================ 28. "No parlamento, a piada:" The members laugh.
shot({
  name: "parlamento", set: "interior", ...ROOM, a: C(15, 0), b: C(15, 2),
  cam: cam2([24.05, 1.5, 1.95], [24, 1.3, -3.4], 42, [24.04, 1.5, 1.55], [24, 1.32, -3.4], 41, 2.5),
  act(S, c) {
    const t = c.t;
    [[CAST.mp1, 23.25], [CAST.mp2, 24.0], [CAST.mp3, 24.75]].forEach(([P, x], i) => person(S, c, P, { x, y: 0.6, z: -3.35, mode: "sit",
      expr: t < tPiada ? (i === 1 ? "stern" : "neutral") : ["laugh", "grin", "laugh"][i], arms: t < tPiada ? "cross" : "cheer", armK: t * 7 + i, swaps: [tPiada] }));
    popF(S, this, c, "piadaF", 560, 320, (p) => fxFala(p, "HA HA HA!", "#7a1f12"), tPiada, 300, 1150, 0.44, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 29. "medalha, só se for pros EMUS." The emu gets the medal.
shot({
  name: "medalha", set: "fazenda", ...FARM, a: C(15, 2), b: C(16, 0),
  cam: cam2([0.15, 1.45, 1.0], [0.15, 1.25, -2.0], 42, [0.15, 1.45, 0.75], [0.15, 1.26, -2.0], 41, 2),
  act(S, c) {
    const t = c.t;
    S.reset();
    emu(S, c, HERO, { mood: t < tEmus15 ? "happy" : "smug", medal: t > tEmus15, blush: t > tEmus15, look: 0.6 });
    popF(S, this, c, "medalP", 260, 360, (p) => fxMedal(p), tMedalha, 540, 380, 0.24, { d: 1.0, dur: 0.15, until: tEmus15 });
    if (t > tEmus15) for (let i = 0; i < 3; i++) spark(S, c, tEmus15 + i * 0.2, [0.15 + (i - 1) * 0.4, 1.5 + 0.2 * (i % 2), -1.7], 0.25);
  },
});
// ================================================================ 30. "Ou seja: a Austrália perdeu uma GUERRA... pra passarinho." The emus celebrate; EMUS 1 × 0 EXÉRCITO.
shot({
  name: "perdeu", set: "fazenda", ...FARMG, a: C(16, 0), b: C(17, 0),
  cam: shaken(farmCam(0.5, 1), tGuerra16),
  act(S, c) {
    const t = c.t;
    S.reset(); S.broken(true);
    [[-0.35, -2.7, 0], [0.5, -2.2, 1], [1.35, -2.8, 2]].forEach(([x, z, i]) => emu(S, c, [x, 0, z], { mood: i === 1 && t > tPassarinho16 ? "smug" : "laugh", dy: 0.16 * Math.abs(Math.sin(t * 6 + i)), flip: i === 2, look: i === 2 ? -0.4 : 0.4 }));
    popF(S, this, c, "placar", 900, 300, (p) => fxTitle(p, "EMUS 1 × 0", "EXÉRCITO"), tGuerra16, 540, 380, 0.84, { d: 1.0, slam: true, dur: 0.16 });
  },
});
// ================================================================ 31. "E você: apostaria no exército ou nos emus? Comenta aí." YOU and the emu.
shot({
  name: "voce", set: "frente", ...SAV, a: C(17, 0), b: DURATION,
  cam: cam2([0.0, 1.5, 5.1], [0.05, 1.32, 1.2], 44, [0.0, 1.5, 4.8], [0.05, 1.33, 1.2], 43, 3),
  act(S, c) {
    const t = c.t;
    S.reset();
    person(S, c, CAST.voce, { x: VOCE[0], y: 0, z: VOCE[2], expr: t < tApostaria ? "smile" : t < tComenta ? "confused" : "grin", arms: t < tApostaria ? "hips" : "shrug", swaps: [tApostaria, tComenta] });
    emu(S, c, [0.7, 0, 1.2], { mood: t < tEmus17 ? "happy" : "smug", look: -1, flip: true });
    popF(S, this, c, "coment", 700, 320, (p) => fxComment(p, "EXÉRCITO OU EMUS?", "COMENTA AÍ"), tVoce17 + 0.1, 540, 360, 0.84, { dur: 0.16 });
  },
});

// ---------------- sound cues ----------------
export const CUES = {
  psiu: 0.1, australia0: tAustralia0, exercito0: tExercito0, passaros0: tPassaros0, ganharam: tGanharam, australia2: tAustralia2, y1932: t1932,
  soldados2: tSoldados2, trigo2: tTrigo2, vinte: tVinte, emus3: tEmus3, comem: tComem, derrubam: tDerrubam, coelhos: tCoelhos, socorro: tSocorro,
  governo: tGoverno, exercito5: tExercito5, major: tMajor, dois: tDois, duas: tDuas, dez6: tDez6, voce7: tVoce7, soldado7: tSoldado7,
  metralhadora7: tMetralhadora7, tamanho: tTamanho, detalhe: tDetalhe, corre: tCorre, muito: tMuito, espalham: tEspalham, somem: tSomem,
  emboscada: tEmboscada, mil10: tMil10, trava: tTrava, caminhao11: tCaminhao11, alcanca: tAlcanca, seis: tSeis, recua: tRecua, piora: tPiora,
  voltam: tVoltam, dez13: tDez13, enfrentam: tEnfrentam, tanques: tTanques, parlamento: tParlamento, piada: tPiada, medalha: tMedalha, emus15: tEmus15,
  perdeu: tPerdeu, guerra16: tGuerra16, passarinho16: tPassarinho16, voce17: tVoce17, apostaria: tApostaria, comenta: tComenta,
  cuts: SHOTS.map((s) => s.a), sets: SHOTS.map((s) => s.set), names: SHOTS.map((s) => s.name), lights: SHOTS.map((s) => s.light),
  starts: Object.fromEntries(SHOTS.map((s) => [s.name, s.a])),
};

// ---------------- timeline helpers ----------------
for (const s of SHOTS) { s.fa = Math.round(s.a * FPS); s.fb = Math.min(TOTAL, Math.round(s.b * FPS)); s.dur = s.b - s.a; }
SHOTS[SHOTS.length - 1].fb = TOTAL;
SHOTS.forEach((s, i) => { if (i > 0 && s.xf === undefined && SHOTS[i - 1].set !== s.set) s.xf = 3; });
export const FLASH_AT = tExercito0;
export const shotAt = (f) => SHOTS.find((s) => f >= s.fa && f < s.fb) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f) => {
  const s = shotAt(f), i = SHOTS.indexOf(s);
  if (s.xf && i > 0 && f < s.fa + s.xf) return [{ shot: SHOTS[i - 1], alpha: 1 }, { shot: s, alpha: (f - s.fa + 1) / (s.xf + 1) }];
  return [{ shot: s, alpha: 1 }];
};
/** short white flashes: EXÉRCITO, GANHARAM, TRAVOU, RECUA */
const FLASHES = [[tExercito0 + 0.02, 0.3], [tGanharam + 0.02, 0.3], [tTrava + 0.02, 0.3], [tRecua + 0.02, 0.25]];
export const flashAt = (f) => { let v = 0; for (const [t0, a] of FLASHES) { const d = f - Math.round(t0 * FPS); if (d >= 0 && d < 4) v = Math.max(v, a * [1, 0.58, 0.29, 0.11][d]); } return v; };
export { V, LINES, W, keyCam, inFront };
