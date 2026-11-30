// Shot plan for "Quem criou a amarelinha torcia pro Uruguai" (the 1953 contest for Brazil's new shirt), timed to timing.js
// (narration 67.8 s, 15 lines). Lines: 0 hook (the fan whispers; the designer holds up the kit, then a Uruguay flag),
// 1 yes, the shirt you wore in the Cup was born of our worst shame, 2 1950, the final, a packed Maracanã, 3 Brazil in WHITE
// lost to Uruguay 2-1, 4 the country cried, the white shirt became bad luck, 5 a Rio paper's contest: the four flag colours,
// 6 imagine you sending your sketch... among hundreds, 7 who won? a 19-year-old from the Uruguay border, 8 the catch: he
// rooted for URUGUAY, 9 the team that made Brazil cry, 10 yellow shirt, green collar, blue shorts; debut 1954, 11 it gets
// better, 12 the first world title, 1958? in BLUE: Sweden wore yellow too, 13 born of a defeat, drawn by a rival's fan,
// 14 will you keep wearing it? comment.
// Places: estadio (the Maracanã of 1950, the 1954 debut, the 1958 final and the fan of today), interior (the newsroom
// x 0 where the young illustrator works; the locker room x -24), mesa (the desk from above: paper things).
// Every reaction lands 2 frames before its word; cameras glide on smootherstep keys; cuts between places dissolve (3 frames).
import * as THREE from "three";
import { DURATION, PHRASES } from "./timing.js";
import { fxScore, fxBigStamp, fxStamp2, fxRibbon, fxQ, fxGol, fxConfetti, fxSpark, fxShh, fxYear, fxTitle, fxName, fxComment,
  fxNum, fxEnvelope, fxRimet, fxFlagBR, fxSweat, fxMagnifier, fxFlagUY, fxFlagSE, fxFlagUYhand, fxShirt, fxKit, fxColors,
  fxConcurso, fxFronteira, fxVersusCA } from "./src/toonx.js";
import { lidAt } from "./cast.js";
import { SCORE, BALL_R } from "./world.js";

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
const ENV = (S, key, x, z, rot, w = 0.3) => flat(S, key, 600, 420, (p) => fxEnvelope(p, 0), x, 0.014, z, w, w * 0.7, rot);

// ---------------- cast ----------------
const WHITE = "#f4f1ea", NAVY = "#2350b8", CELESTE = "#7cbcea", BLACK = "#1e1e24", YEL = "#f4cf3a", GRN = "#1f8a4a", SEY = "#f6cc2a", SEB = "#2a62b8";
const KITS = {
  br50: { shirt: WHITE, shorts: NAVY, socks: WHITE, numCol: NAVY, collar: NAVY },
  br50GK: { shirt: "#3a3a44", shorts: WHITE, socks: "#3a3a44", longSleeve: true, numCol: WHITE, collar: WHITE },
  uy: { shirt: CELESTE, shorts: BLACK, socks: BLACK, numCol: BLACK, collar: BLACK },
  br54: { shirt: YEL, shorts: NAVY, socks: WHITE, numCol: GRN, collar: GRN },
  br58: { shirt: NAVY, shorts: WHITE, socks: WHITE, numCol: WHITE, collar: WHITE },
  se: { shirt: SEY, shorts: SEB, socks: SEY, numCol: SEB, collar: SEB },
  fan: { shirt: YEL, shorts: NAVY, socks: WHITE, numCol: GRN, collar: GRN },
};
const SK = ["#8d5a3b", "#c99067", "#a06a46", "#e0b08a", "#b07a52", "#7a4a30", "#d9a07c"];
const HAIR = ["#1e1410", "#2b1d16", "#1e1410", "#3a2a1e"];
const plr = (team, num, i, extra = {}) => ({ o: { jacket: KITS[team].shirt, pants: KITS[team].shorts, boots: "#24242a", hat: i % 5 === 3 ? undefined : "hair",
  hair: HAIR[i % 4], skin: SK[(i * 3 + num) % SK.length], kit: { ...KITS[team], num }, ...extra }, seed: 300 + i * 7 + num });
const CAST = {
  // 1950: Brazil in white, Uruguay in sky blue
  br5: plr("br50", 5, 1), br3: plr("br50", 3, 2), br9: plr("br50", 9, 4), br4: plr("br50", 4, 6), br8: plr("br50", 8, 8), br10: plr("br50", 10, 9),
  brGK: plr("br50GK", 1, 3),
  uy7: plr("uy", 7, 5), uy10: plr("uy", 10, 7), uy9: plr("uy", 9, 10), uy4: plr("uy", 4, 11), uy5: plr("uy", 5, 12), uy2: plr("uy", 2, 13),
  // 1954: the new kit
  y10: plr("br54", 10, 14), y9: plr("br54", 9, 16), y7: plr("br54", 7, 17), y4: plr("br54", 4, 19), y6: plr("br54", 6, 20),
  // 1958: Brazil in blue, Sweden in yellow
  b58c: plr("br58", 3, 21, { kit: { ...KITS.br58, num: 3, captain: true } }), b58a: plr("br58", 10, 22), b58b: plr("br58", 7, 23),
  se10: plr("se", 10, 24, { skin: "#f0c8a8", hair: "#d8b46a" }), se5: plr("se", 5, 25, { skin: "#ecc0a0", hair: "#c9a258" }),
  // the fan of today ("você") in the yellow shirt, and the same face in 1953 clothes
  voce: { o: { jacket: YEL, pants: NAVY, boots: "#24242a", hat: "hair", hair: "#2b1d16", skin: "#d9a07c", kit: { ...KITS.fan, num: 10 } }, seed: 241 },
  voce53: { o: { jacket: "#ece4d2", pants: "#4a4038", boots: "#3a2a1e", hat: "hair", hair: "#2b1d16", skin: "#d9a07c", tie: "#2350b8" }, seed: 241 },
  // the 19-year-old illustrator (1953)
  aldyr: { o: { jacket: "#f3eee2", pants: "#5a4a3a", boots: "#3a2a1e", hat: "hair", hair: "#1e1410", skin: "#e2b48c", tie: "#8a2a2a" }, seed: 263 },
  // 1950 fans at the rail
  fanA: { o: { jacket: "#e9e2d0", pants: "#d9d0bc", boots: "#3a2a1e", hat: "bowler", hatCol: "#5a4a3a", hair: "#1e1410", skin: "#c99067", tie: "#2a2a30" }, seed: 411 },
  fanB: { o: { jacket: "#5a6070", pants: "#4a505e", boots: "#2a2a30", hat: "bowler", hatCol: "#2b2731", hair: "#2b1d16", skin: "#8d5a3b", tie: "#8a2a2a", moustache: "#2b1d16" }, seed: 419 },
  fanC: { o: { jacket: "#8a6a4a", pants: "#6a5040", boots: "#2a2a30", hat: "hair", hair: "#3a2a1e", skin: "#e0b08a", tie: "#1f3f7a" }, seed: 427 },
};
export { CAST, person };

// ---------------- word times ----------------
const tQuem = R(0, "quem"), tTorcia0 = R(0, "torcia"), tUru0 = R(0, "uruguai");
const tSim = R(1, "sim"), tCamisa1 = R(1, "camisa"), tNasceu = R(1, "nasceu"), tVerg = R(1, "vergonha");
const t1950 = R(2, "1950"), tFinal = R(2, "final"), tLotado = R(2, "lotado");
const tBranco = R(3, "branco"), tPerdeu = R(3, "perdeu"), tUru3 = R(3, "uruguai"), t21 = R(3, "2");
const tChorou = R(4, "chorou"), tPeFrio = R(4, "pé-frio");
const tJornal = R(5, "jornal"), tConcurso = R(5, "concurso"), tQuatro = R(5, "quatro"), tBandeira = R(5, "bandeira");
const tImag = R(6, "imagina"), tDesenho = R(6, "desenho"), tCentenas = R(6, "centenas");
const tQuem7 = R(7, "quem"), tGaroto = R(7, "garoto"), t19 = R(7, "19"), tFront = R(7, "fronteira");
const tDetalhe = R(8, "detalhe"), tTorcia8 = R(8, "torcia"), tUru8 = R(8, "uruguai");
const tIsso = R(9, "isso"), tChorar = R(9, "chorar");
const tAmarela = R(10, "amarela"), tVerde = R(10, "verde"), tAzul10 = R(10, "azul"), t1954 = R(10, "1954");
const tEspera11 = R(11, "espera"), tMelhor = R(11, "melhor");
const tTitulo = R(12, "título"), t58 = R(12, "58"), tAzul = R(12, "azul"), tSuecia = R(12, "suécia"), tAmarelo = R(12, "amarelo");
const tFamosa = R(13, "famosa"), tDerrota = R(13, "derrota"), tDesenhada = R(13, "desenhada"), tAdv = R(13, "adversário");
const tVoce = R(14, "você"), tVai = R(14, "vai"), tAmarelinha = R(14, "amarelinha"), tComenta = R(14, "comenta");
const HITU = tUru3 + 0.06; // Uruguay's winner hits the net

// ---------------- the scoreboard ----------------
const board = (S, o) => {
  const st = { head: o.head, l: o.l, r: o.r, clock: o.clock, flash: Math.round((o.flash ?? 0) * 6) / 6, cl: o.cl, cr: o.cr, nl: o.nl, nr: o.nr };
  S.cast.fx({ key: "score|" + JSON.stringify(st), cw: 1000, ch: 640, draw: (p) => fxScore(p, st), x: SCORE.x, y: SCORE.y, z: SCORE.z, w: SCORE.w, h: SCORE.h, face: 0 });
};
const B50 = (l, r, o = {}) => ({ head: "BRASIL × URUGUAI", l, r, clock: "1950", cl: WHITE, cr: CELESTE, nl: "BRA", nr: "URU", ...o });
const flashFor = (t, th) => { const d = t - th; return d >= 0 && d < 0.5 ? 1 - d / 0.5 : 0; };
const UYH = (S, c, P, w = 0.36, t0 = -1, o = {}) => popAt(S, c, "uyh" + (Math.round(c.t * 10) % 40), 450, 320, (p) => fxFlagUYhand(p, c.t * 3.2), t0, P, w, w * 0.711, o);

export const SHOTS = [];
const shot = (o) => { o.id = SHOTS.length + 1; o.dof ??= () => ({ cInf: 3 }); SHOTS.push(o); return o; };

// stadium spot: the fan of today stands at the east touchline in front of the packed stand
const FAN = [22.4, 0, -2.0];
// newsroom: the illustrator stands in front of his desk
const ALD = [0, 0, -1.25];

// ================================================================ 1. HOOK A: "Espera." The fan whispers (close, already moving).
shot({
  name: "hookA", set: "estadio", light: "stadG", a: 0, b: C(0, 1), sun: { az: 210, el: 30 },
  cam: (u) => keyCam([{ t: 0, pos: [20.25, 1.5, -1.55], look: [22.4, 1.42, -2.0], fov: 36, roll: 0.02 }, { t: 1.2, pos: [20.4, 1.5, -1.6], look: [22.4, 1.44, -2.0], fov: 35 }], u),
  act(S, c) {
    S.reset();
    person(S, c, CAST.voce, { x: FAN[0], y: 0, z: FAN[2], expr: "sly", arms: "whisperL" });
    popF(S, this, c, "psiu", 500, 300, (p) => fxShh(p), 0.1, 790, 470, 0.42, { dur: 0.14 });
    S.cheer(c.t, 0.15);
  },
});
// ================================================================ 2. HOOK B: "Quem criou a amarelinha... torcia pro URUGUAI."
// The 19-year-old in the newsroom slams his sketch up (the beat at 1.1 s), then pulls out a Uruguay flag.
shot({
  name: "hookB", set: "interior", light: "room", a: C(0, 1), b: C(1, 0), sun: { az: 150, el: 48 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0.28, 1.42, 2.3], look: [0.0, 1.28, -1.25], fov: 42 }, { t: 3.5, pos: [0.24, 1.43, 2.0], look: [0.0, 1.29, -1.25], fov: 41 }], u); c.pos[1] += shake(u + this.a, tUru0, 0.03, 0.3); return c; },
  act(S, c) {
    const t = c.t;
    person(S, c, CAST.aldyr, { x: ALD[0], y: 0, z: ALD[2], expr: t < tTorcia0 ? "proud" : "grin", arms: t < tTorcia0 ? "raiseL" : "cheer", armK: t * 8, swaps: [tTorcia0] });
    popAt(S, c, "kitH", 720, 960, (p) => fxKit(p), tQuem, [-0.4, 1.46, -0.95], 0.42, 0.56, { slam: true, dur: 0.16, kind: "lit" });
    if (t > tTorcia0) UYH(S, c, [0.42, 1.72, -0.95], 0.4, tTorcia0);
    popF(S, this, c, "torciaStamp", 760, 380, (p) => fxStamp2(p, "TORCIA PRO", "URUGUAI!", "#2f6cc4", "#fbf6ea"), tUru0, 540, 300, 0.86, { slam: true, dur: 0.16, rot: -0.07 });
  },
});
// ================================================================ 3. "Sim: a camisa que você vestiu na Copa..." The fan looks at his own shirt.
shot({
  name: "sim", set: "estadio", light: "stadG", a: C(1, 0), b: C(1, 2), sun: { az: 210, el: 30 },
  cam: (u) => keyCam([{ t: 0, pos: [19.7, 1.46, -2.5], look: [22.4, 1.24, -2.0], fov: 40 }, { t: 3.0, pos: [19.95, 1.46, -2.45], look: [22.4, 1.26, -2.0], fov: 39 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.voce, { x: FAN[0], y: 0, z: FAN[2], expr: t < tCamisa1 ? "shock" : "confused", arms: "shrug", swaps: [tSim, tCamisa1] });
    popF(S, this, c, "suaCamisa", 900, 300, (p) => fxTitle(p, "A SUA CAMISA", "DA COPA"), tCamisa1, 540, 330, 0.82, { dur: 0.15 });
    S.cheer(t, 0.12);
  },
});
// ================================================================ 4. "...nasceu da maior VERGONHA do nosso futebol." 1950: a player in white, crying.
shot({
  name: "vergonha", set: "estadio", light: "stadG", a: C(1, 2), b: C(2, 0), sun: { az: 200, el: 24 },
  cam: (u) => keyCam([{ t: 0, pos: [0.3, 1.5, -24.9], look: [0.0, 1.3, -27.8], fov: 40 }, { t: 3.0, pos: [0.26, 1.52, -25.3], look: [0.0, 1.32, -27.8], fov: 39 }], u),
  act(S, c) {
    S.reset(); S.crowd("sparse"); S.ball.visible = false; board(S, B50(1, 2));
    person(S, c, CAST.br5, { x: 0, y: 0, z: -27.8, expr: "sad", arms: "cross", headTilt: 0.12 });
    tears(S, c, "tearV", 0, 1.47, -27.8, [0, 0.16]);
    person(S, c, CAST.br9, { x: -1.9, y: 0, z: -30.2, expr: "sad", arms: "hips" });
    popF(S, this, c, "vergStamp", 760, 380, (p) => fxStamp2(p, "A MAIOR", "VERGONHA", "#d42a2a", "#fbf6ea"), tVerg, 540, 300, 0.84, { slam: true, dur: 0.16, rot: -0.06 });
  },
});
// ================================================================ 5. "1950." The packed stadium from the south stand: both teams lined up.
shot({
  name: "y1950", set: "estadio", light: "stad", a: C(2, 0), b: C(2, 1), sun: { az: 160, el: 46 },
  cam: (u) => keyCam([{ t: 0, pos: [0, 9.5, 30], look: [0, 2.2, -4], fov: 46 }, { t: 2.2, pos: [0, 8.2, 25], look: [0, 2.1, -4], fov: 45 }], u),
  act(S, c) {
    S.reset(); board(S, B50(0, 0, { clock: "FINAL" }));
    const t = c.t;
    [CAST.br5, CAST.br3, CAST.br9, CAST.br4, CAST.br8, CAST.br10].forEach((P, i) => person(S, c, P, { x: -4.6 + i * 1.84, y: 0, z: -1.6, expr: i % 2 ? "stern" : "smile", arms: "hips" }));
    [CAST.uy7, CAST.uy10, CAST.uy9, CAST.uy4, CAST.uy5, CAST.uy2].forEach((P, i) => person(S, c, P, { x: -4.6 + i * 1.84, y: 0, z: 1.6, expr: i % 2 ? "stern" : "smile", arms: "hips" }));
    ballAt(S, [0, BALL_R, 0]);
    popF(S, this, c, "y1950", 600, 300, (p) => fxYear(p, 1950), t1950, 540, 330, 0.62, { dur: 0.15 });
    S.cheer(t, 0.3);
  },
});
// ================================================================ 6. "Final da Copa, no Maracanã LOTADO." Low, across the pitch to the packed west stand.
shot({
  name: "lotado", set: "estadio", light: "stad", a: C(2, 1), b: C(3, 0), sun: { az: 140, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [-8.5, 1.7, 8.0], look: [-26, 5.2, -4.0], fov: 50 }, { t: 2.8, pos: [-9.3, 1.75, 6.8], look: [-26, 5.4, -5.5], fov: 48 }], u),
  act(S, c) {
    S.reset(); S.ball.visible = false;
    const t = c.t;
    popF(S, this, c, "finalT", 900, 440, (p) => fxVersusCA(p, "UY", "URUGUAI"), tFinal, 540, 330, 0.8, { dur: 0.15, until: tLotado - 0.05 });
    popF(S, this, c, "lotadoR", 1000, 320, (p) => fxRibbon(p, "LOTADO!", "#f4cf3a", "#1f6a3a"), tLotado, 540, 330, 0.8, { dur: 0.15 });
    S.cheer(t, t > tLotado ? 0.9 : 0.35);
  },
});
// ================================================================ 7. "O Brasil jogava de BRANCO..." The captain in white.
shot({
  name: "branco", set: "estadio", light: "stad", a: C(3, 0), b: C(3, 1), sun: { az: 200, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [-1.5, 1.45, 1.0], look: [-2.0, 1.22, -2.0], fov: 40 }, { t: 1.9, pos: [-1.55, 1.46, 0.7], look: [-2.0, 1.24, -2.0], fov: 39 }], u),
  act(S, c) {
    S.reset(); S.ball.visible = false;
    const t = c.t;
    person(S, c, CAST.br5, { x: -2.0, y: 0, z: -2.0, expr: t < tBranco ? "proud" : "smile", arms: "hips", swaps: [tBranco] });
    person(S, c, CAST.br3, { x: -2.9, y: 0, z: -4.8, expr: "stern", arms: "cross" });
    popF(S, this, c, "whiteShirt", 400, 400, (p) => fxShirt(p, { shirt: WHITE, collar: NAVY, num: 5, numCol: NAVY }), tBranco, 800, 400, 0.4, { dur: 0.16 });
    S.cheer(t, 0.2);
  },
});
// ================================================================ 8. "...e perdeu pro Uruguai." From behind the net: Uruguay's winner goes in.
shot({
  name: "perdeu", set: "estadio", light: "stad", a: C(3, 1), b: C(3, 2), sun: { az: -160, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [0.9, 1.4, -35.9], look: [0.4, 1.3, -22], fov: 48 }, { t: 1.5, pos: [0.9, 1.4, -35.8], look: [0.4, 1.35, -22], fov: 47 }], u), // no shake: the net is right in front of the lens
  act(S, c) {
    S.reset(); board(S, B50(1, c.t < HITU ? 1 : 2));
    const t = c.t, tk = HITU - 0.45, pose = clamp01((t - (tk - 0.22)) / 0.45) * 0.7;
    person(S, c, CAST.uy7, { x: 0.8, y: 0, z: -27.2, view: "side", dir: [0, -1], mode: "kick", pose, expr: t < tk ? "stern" : "grin", swaps: [tk] });
    const kb = (t - tk) / (HITU - tk);
    if (kb < 1) ballAt(S, kb < 0 ? [0.6, BALL_R, -27.6] : arc([0.6, BALL_R, -27.6], [-1.4, 0.7, -33.6], kb, 0.3), t * 12);
    else ballAt(S, [-1.4, Math.max(BALL_R, 0.7 - 9 * (t - HITU) ** 2), -33.62], t * 3);
    if (t > HITU) S.bulge(-1, 1.4, 0.7, 0.5 * Math.exp(-(t - HITU) / 0.3) * Math.min(1, (t - HITU) / 0.06));
    person(S, c, CAST.brGK, { x: 1.2 + 0.9 * smooth((t - (tk - 0.2)) / 0.4), y: 0, z: -31.3, expr: t > HITU ? "shock" : "stern", arms: "wave2", wave: 0.3 });
    person(S, c, CAST.br3, { x: -1.8, y: 0, z: -23.0, expr: t > HITU ? "shock" : "nervous", arms: "hips" });
    if (t > HITU) popF(S, this, c, "golUy", 700, 360, (p) => fxGol(p, t), HITU, 540, 420, 0.78, { dur: 0.15 });
    S.cheer(t, t > HITU ? 0.1 : 0.35);
  },
});
// ================================================================ 9. "2 a 1." The board.
shot({
  name: "placar", set: "estadio", light: "stad", a: C(3, 2), b: C(4, 0), sun: { az: 200, el: 44 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 8.2, -22.0], look: [0, 10.6, -50], fov: 42 }, { t: 1.2, pos: [0.0, 8.5, -24.0], look: [0, 10.8, -50], fov: 40 }], u),
  act(S, c) {
    S.reset(); S.crowd("sparse"); S.ball.visible = false;
    board(S, B50(1, 2, { flash: flashFor(c.t, t21) * 0.7, clock: "FIM DE JOGO" }));
  },
});
// ================================================================ 10. "O país chorou." Three fans of 1950 at the rail, in tears; the stand empties.
shot({
  name: "chorou", set: "estadio", light: "stadG", a: C(4, 0), b: C(4, 1), sun: { az: 220, el: 16 },
  cam: (u) => keyCam([{ t: 0, pos: [19.2, 1.5, -1.6], look: [22.6, 1.32, -2.2], fov: 44 }, { t: 1.4, pos: [19.4, 1.5, -1.7], look: [22.6, 1.34, -2.2], fov: 43 }], u),
  act(S, c) {
    S.reset(); S.crowd("sparse"); S.ball.visible = false;
    person(S, c, CAST.fanA, { x: 22.7, y: 0, z: -2.2, expr: "sad", arms: "cross" });
    person(S, c, CAST.fanB, { x: 23.3, y: 0, z: -2.85, expr: "sad", arms: "hips" });
    person(S, c, CAST.fanC, { x: 23.4, y: 0, z: -1.75, expr: "sad", arms: "cross" });
    tears(S, c, "tearA", 22.7, 1.6, -2.2, [-0.16, 0]);
  },
});
// ================================================================ 11. "E a camisa branca virou PÉ-FRIO." The locker room: the white shirt gets crossed out.
shot({
  name: "pefrio", set: "interior", light: "room", a: C(4, 1), b: C(5, 0), sun: { az: 150, el: 48 },
  cam(u) { const c = keyCam([{ t: 0, pos: [-27.0, 1.5, -1.6], look: [-27.6, 1.3, -5.3], fov: 42 }, { t: 2.3, pos: [-27.1, 1.5, -2.0], look: [-27.6, 1.32, -5.3], fov: 41 }], u); c.pos[1] += shake(u + this.a, tPeFrio, 0.03, 0.3); return c; },
  act(S, c) {
    const t = c.t, kx = clamp01((t - tPeFrio) / 0.35);
    popAt(S, c, "whiteX" + Math.round(kx * 12), 400, 400, (p) => fxShirt(p, { shirt: WHITE, collar: NAVY, num: 5, numCol: NAVY }, kx), -1, [-27.6, 1.42, -5.2], 0.9, 0.9, { face: 0, kind: "lit" });
    popF(S, this, c, "pefrioStamp", 760, 380, (p) => fxBigStamp(p, "PÉ-FRIO!", "#d42a2a", "#fbf6ea"), tPeFrio, 540, 320, 0.8, { slam: true, dur: 0.16, rot: -0.08 });
  },
});
// ================================================================ 12. "Aí um jornal do Rio fez um concurso:" The front page slides onto the desk.
shot({
  name: "concurso", set: "mesa", light: "room", a: C(5, 0), b: C(5, 1), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 1.5, 0.34], look: [0, 0, -0.02], fov: 45 }, { t: 2.2, pos: [0.0, 1.3, 0.3], look: [0, 0, -0.04], fov: 44 }], u),
  act(S, c) {
    const k = easeOut((c.t - (this.a + 0.05)) / 0.45);
    flat(S, "concurso", 720, 960, (p) => fxConcurso(p), 0.0, 0.012, -0.9 + 0.9 * k, 0.62, 0.827, 0.18 * (1 - k) - 0.03);
    ENV(S, "envA", 0.42, 0.52, 0.5); ENV(S, "envB", -0.46, -0.6, -0.3);
  },
});
// ================================================================ 13. "...uma camisa nova, com as QUATRO cores da bandeira." The rule, the colours, the flag.
shot({
  name: "cores", set: "mesa", light: "room", a: C(5, 1), b: C(6, 0), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 1.15, 0.3], look: [0.0, 0, -0.02], fov: 44 }, { t: 2.6, pos: [0.03, 1.06, 0.28], look: [0.03, 0, -0.01], fov: 43 }], u),
  act(S, c) {
    flat(S, "concurso", 720, 960, (p) => fxConcurso(p), 0.0, 0.012, 0.0, 0.62, 0.827, -0.03);
    ENV(S, "envA", 0.42, 0.52, 0.5);
    const kc = clamp01((c.t - tQuatro) / 0.75);
    popF(S, this, c, "cores" + Math.round(kc * 16), 900, 300, (p) => fxColors(p, kc), tQuatro, 540, 1020, 0.86, { d: 0.6, dur: 0.12 });
    popF(S, this, c, "flagBR" + (Math.round(c.t * 8) % 40), 450, 320, (p) => fxFlagBR(p, c.t * 3), tBandeira, 540, 420, 0.6, { d: 0.6, dur: 0.15 });
  },
});
// ================================================================ 14. "Imagina você mandando o seu desenho..." You, in 1953, with your envelope.
shot({
  name: "imagina", set: "interior", light: "room", a: C(6, 0), b: C(6, 1), sun: { az: 150, el: 48 },
  cam: (u) => keyCam([{ t: 0, pos: [-0.28, 1.42, 2.2], look: [0.0, 1.28, -1.25], fov: 42 }, { t: 2.1, pos: [-0.24, 1.43, 1.9], look: [0.0, 1.29, -1.25], fov: 41 }], u),
  act(S, c) {
    const t = c.t, kf = easeOut((t - (tDesenho + 0.2)) / 0.5);
    person(S, c, CAST.voce53, { x: ALD[0], y: 0, z: ALD[2], expr: t < tDesenho ? "smile" : "grin", arms: t < tDesenho + 0.2 ? "raiseL" : "wave2", wave: Math.sin(t * 9), swaps: [tDesenho] });
    popAt(S, c, "envFly", 600, 420, (p) => fxEnvelope(p, 0), tImag, [-0.38 - 1.2 * kf, 1.6 + 0.9 * kf, -0.95 + 0.3 * kf], 0.34, 0.238, { dur: 0.15, kind: "lit", rot: 0.15 + 0.6 * kf });
    popF(S, this, c, "voceTag", 900, 240, (p) => fxName(p, "VOCÊ", "em 1953"), tImag + 0.15, 540, 330, 0.7, { dur: 0.15 });
  },
});
// ================================================================ 15. "...junto com CENTENAS de outros. E quem ganhou?" Envelopes rain on the desk.
const ENVS = Array.from({ length: 46 }, (_, i) => { const r = (n) => ((Math.sin(i * 91.7 + n * 13.1) * 43758.5) % 1 + 1) % 1; return { x: (r(1) - 0.5) * 0.95, z: (r(2) - 0.5) * 1.3, rot: (r(3) - 0.5) * 2.4, k: i / 46 }; });
shot({
  name: "centenas", set: "mesa", light: "room", a: C(6, 1), b: C(7, 1), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 1.2, 0.3], look: [0, 0, -0.02], fov: 45 }, { t: 3.0, pos: [0.0, 1.62, 0.38], look: [0, 0, -0.02], fov: 46 }], u),
  act(S, c) {
    const t = c.t, t0 = this.a + 0.1, t1 = tQuem7 - 0.1;
    ENVS.forEach((e, i) => {
      const ti = t0 + (t1 - t0) * Math.pow(e.k, 0.7);
      if (t < ti) return;
      const kd = easeOut((t - ti) / 0.18), s = 1 + 0.5 * (1 - kd);
      flat(S, "envR" + i, 600, 420, (p) => fxEnvelope(p, 0), e.x, 0.014 + i * 0.0006, e.z, 0.26 * s, 0.182 * s, e.rot);
    });
    popF(S, this, c, "centStamp", 760, 380, (p) => fxBigStamp(p, "CENTENAS!", "#d42a2a", "#fbf6ea"), tCentenas, 540, 330, 0.84, { d: 0.7, slam: true, dur: 0.16, rot: -0.07, until: tQuem7 - 0.05 });
    popF(S, this, c, "quemQ", 220, 300, (p) => fxQ(p, "#f4cf3a"), tQuem7, 540, 560, 0.34, { d: 0.7, dur: 0.14 });
  },
});
// ================================================================ 16. "Um garoto de 19 anos," The winner: the young illustrator.
shot({
  name: "garoto", set: "interior", light: "room", a: C(7, 1), b: C(7, 2), sun: { az: 150, el: 48 },
  cam: (u) => keyCam([{ t: 0, pos: [0.32, 1.43, 1.9], look: [0.0, 1.28, -1.25], fov: 41 }, { t: 1.7, pos: [0.28, 1.44, 1.6], look: [0.0, 1.29, -1.25], fov: 40 }], u),
  act(S, c) {
    const t = c.t;
    person(S, c, CAST.aldyr, { x: ALD[0], y: 0, z: ALD[2], expr: t < t19 ? "smile" : "proud", arms: "wave2", wave: Math.sin(t * 8), swaps: [t19] });
    popF(S, this, c, "aldyrTag", 900, 240, (p) => fxName(p, "ALDYR SCHLEE", "19 anos · ilustrador"), tGaroto, 540, 1060, 0.8, { dur: 0.15 });
  },
});
// ================================================================ 17. "...da fronteira com o Uruguai." The map: the pin drops on Jaguarão.
shot({
  name: "fronteira", set: "mesa", light: "room", a: C(7, 2), b: C(8, 0), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 1.3, 0.3], look: [0, 0, -0.02], fov: 45 }, { t: 1.8, pos: [0.0, 1.16, 0.28], look: [0, 0, -0.02], fov: 44 }], u),
  act(S, c) {
    const k = clamp01((c.t - tFront) / 0.4);
    flat(S, "front" + Math.round(k * 12), 720, 720, (p) => fxFronteira(p, k), 0.0, 0.012, 0.0, 0.56, 0.56, 0.04);
    ENV(S, "envA", 0.42, 0.52, 0.5);
  },
});
// ================================================================ 18. "Só que tem um detalhe:" Close on him: sly.
shot({
  name: "detalhe", set: "interior", light: "room", a: C(8, 0), b: C(8, 1), sun: { az: 150, el: 48 },
  cam: (u) => keyCam([{ t: 0, pos: [0.12, 1.52, 0.55], look: [0.0, 1.42, -1.25], fov: 38 }, { t: 1.3, pos: [0.1, 1.53, 0.4], look: [0.0, 1.43, -1.25], fov: 37 }], u),
  act(S, c) {
    person(S, c, CAST.aldyr, { x: ALD[0], y: 0, z: ALD[2], expr: "sly", arms: "whisperL" });
    popF(S, this, c, "lupa", 300, 300, (p) => fxMagnifier(p), tDetalhe, 790, 420, 0.36, { dur: 0.15 });
  },
});
// ================================================================ 19. "...o garoto torcia pro URUGUAI." He waves the flag and cheers.
shot({
  name: "torcia", set: "interior", light: "room", a: C(8, 1), b: C(9, 0), sun: { az: 150, el: 48 },
  cam(u) { const c = keyCam([{ t: 0, pos: [-0.28, 1.42, 2.3], look: [0.0, 1.28, -1.25], fov: 42 }, { t: 2.6, pos: [-0.24, 1.43, 2.0], look: [0.0, 1.29, -1.25], fov: 41 }], u); c.pos[1] += shake(u + this.a, tUru8, 0.03, 0.3); return c; },
  act(S, c) {
    const t = c.t;
    person(S, c, CAST.aldyr, { x: ALD[0], y: 0, z: ALD[2], expr: t < tTorcia8 ? "sly" : "laugh", arms: t < tTorcia8 ? "hips" : "cheer", armK: t * 9, swaps: [tTorcia8] });
    if (t > tTorcia8) UYH(S, c, [0.42, 1.74, -0.95], 0.4, tTorcia8);
    popF(S, this, c, "torciaStamp2", 760, 380, (p) => fxStamp2(p, "TORCIA PRO", "URUGUAI!", "#2f6cc4", "#fbf6ea"), tUru8, 540, 300, 0.86, { slam: true, dur: 0.16, rot: -0.07 });
  },
});
// ================================================================ 20. "Isso mesmo. Pro time que fez o Brasil chorar." 1950: Uruguay celebrates, Brazil cries.
shot({
  name: "isso", set: "estadio", light: "stadG", a: C(9, 0), b: C(10, 0), sun: { az: 200, el: 22 },
  cam: (u) => keyCam([{ t: 0, pos: [0.6, 1.5, -19.2], look: [0.2, 1.3, -24.5], fov: 44 }, { t: 3.0, pos: [0.58, 1.52, -19.6], look: [0.2, 1.32, -24.5], fov: 43 }], u),
  act(S, c) {
    S.reset(); S.ball.visible = false; board(S, B50(1, 2));
    const t = c.t, k = t * 10;
    person(S, c, CAST.uy7, { x: 0.9, y: 0, z: -23.4, expr: "cheer", arms: "cheer", armK: k });
    person(S, c, CAST.uy10, { x: -0.5, y: 0, z: -23.9, expr: "laugh", arms: "cheer", armK: k + 1.3 });
    person(S, c, CAST.br5, { x: 0.25, y: 0, z: -26.8, expr: "sad", arms: "cross" });
    if (t > tChorar) tears(S, c, "tearI", 0.25, 1.47, -26.8, [0, 0.16]);
    popF(S, this, c, "flagUY" + (Math.round(t * 8) % 40), 450, 320, (p) => fxFlagUY(p, t * 3), tIsso, 790, 380, 0.42, { dur: 0.15 });
    S.cheer(t, 0.15);
  },
});
// ================================================================ 21. "Camisa amarela, gola verde, calção azul." The sketch colours itself in.
shot({
  name: "kit", set: "mesa", light: "room", a: C(10, 0), b: C(10, 3), sun: { az: 140, el: 60 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 1.42, 0.33], look: [0, 0, -0.02], fov: 45 }, { t: 2.9, pos: [0.0, 1.24, 0.3], look: [0, 0, -0.02], fov: 44 }], u),
  act(S, c) {
    const t = c.t, r = (t0) => Math.round(clamp01((t - t0) / 0.35) * 8) / 8;
    const k = [r(tAmarela), r(tVerde), r(tAzul10), r(tAzul10 + 0.3)];
    flat(S, "kit" + k.join("_"), 720, 960, (p) => fxKit(p, k), 0.0, 0.012, 0.0, 0.6, 0.8, 0.03);
    ENV(S, "envB", -0.46, -0.6, -0.3);
  },
});
// ================================================================ 22. "Estreou em 1954." The new kit on the pitch.
shot({
  name: "estreou", set: "estadio", light: "stad", a: C(10, 3), b: C(11, 0), sun: { az: 160, el: 46 },
  cam: (u) => keyCam([{ t: 0, pos: [0.0, 2.1, 5.8], look: [0, 1.3, -1.6], fov: 44 }, { t: 2.4, pos: [0.0, 1.95, 5.0], look: [0, 1.32, -1.6], fov: 43 }], u),
  act(S, c) {
    S.reset(); S.ball.visible = false;
    const t = c.t, k = t * 9;
    [[CAST.y10, 0, -1.6], [CAST.y9, -1.3, -1.9], [CAST.y7, 1.3, -1.9], [CAST.y4, -0.65, -3.7], [CAST.y6, 0.65, -3.7]].forEach(([P, x, z], i) =>
      person(S, c, P, { x, y: 0, z, expr: i % 2 ? "grin" : "proud", arms: t > t1954 ? "cheer" : "hips", armK: k + i, swaps: [t1954] }));
    popF(S, this, c, "y1954", 600, 300, (p) => fxYear(p, 1954), t1954, 540, 330, 0.62, { dur: 0.15 });
    const kc = clamp01((t - t1954) / 1.2);
    if (kc > 0) S.cast.fx({ key: "conf54" + Math.round(kc * 30), cw: 600, ch: 600, draw: (p) => fxConfetti(p, kc, 5), x: 0, y: 3.4, z: -6.5, w: 4.2, h: 4.2 });
    S.cheer(t, t > t1954 ? 0.8 : 0.4);
  },
});
// ================================================================ 23. "Mas espera, que fica melhor." Back to the fan: finger up.
shot({
  name: "melhor", set: "estadio", light: "stadG", a: C(11, 0), b: C(12, 0), sun: { az: 210, el: 30 },
  cam: (u) => keyCam([{ t: 0, pos: [19.9, 1.48, -2.75], look: [22.4, 1.3, -2.0], fov: 38 }, { t: 1.9, pos: [20.05, 1.48, -2.7], look: [22.4, 1.32, -2.0], fov: 37 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.voce, { x: FAN[0], y: 0, z: FAN[2], expr: t < tMelhor ? "sly" : "grin", arms: "raiseL", swaps: [tEspera11, tMelhor] });
    S.cheer(t, 0.12);
  },
});
// ================================================================ 24. "O primeiro título mundial do Brasil, em 58?" The cup, the year, a question mark.
shot({
  name: "titulo", set: "estadio", light: "stad", a: C(12, 0), b: C(12, 2), sun: { az: 200, el: 40 },
  cam: (u) => keyCam([{ t: 0, pos: [0, 1.6, 8.0], look: [0, 3.0, -12], fov: 46 }, { t: 3.0, pos: [0, 1.7, 6.6], look: [0, 3.2, -12], fov: 45 }], u),
  act(S, c) {
    S.reset(); S.ball.visible = false; S.scoreboard.visible = false;
    const t = c.t;
    popF(S, this, c, "taca" + (Math.round(t * 8) % 16), 360, 560, (p) => fxRimet(p, 0.5 + 0.5 * Math.sin(t * 6)), tTitulo, 540, 760, 0.4, { dur: 0.18 });
    popF(S, this, c, "y1958", 600, 300, (p) => fxYear(p, 1958), t58, 540, 250, 0.58, { dur: 0.15 });
    popF(S, this, c, "q58", 220, 300, (p) => fxQ(p, "#f4cf3a"), t58 + 0.35, 850, 760, 0.22, { dur: 0.14 });
    S.cheer(t, 0.3);
  },
});
// ================================================================ 25. "Foi de AZUL." Brazil in blue lifts the cup.
shot({
  name: "azul", set: "estadio", light: "stad", a: C(12, 2), b: C(12, 3), sun: { az: -40, el: 30 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0.2, 1.3, 14.0], look: [0, 0.75, 19.6], fov: 46 }, { t: 1.3, pos: [0.2, 1.32, 14.3], look: [0, 0.78, 19.6], fov: 45 }], u); c.pos[1] += shake(u + this.a, tAzul, 0.03, 0.3); return c; },
  act(S, c) {
    S.reset(); S.ball.visible = false;
    const t = c.t, k = t * 10;
    person(S, c, CAST.b58c, { x: 0, y: 0, z: 19.6, expr: "laugh", arms: "trophy", armK: k });
    person(S, c, CAST.b58a, { x: -1.0, y: 0, z: 20.4, expr: "cheer", arms: "cheer", armK: k + 1 });
    person(S, c, CAST.b58b, { x: 1.05, y: 0, z: 20.5, expr: "laugh", arms: "cheer", armK: k + 2 });
    popF(S, this, c, "azulStamp", 760, 380, (p) => fxBigStamp(p, "DE AZUL!", "#2350b8", "#fbf6ea"), tAzul, 540, 1110, 0.7, { slam: true, dur: 0.16, rot: -0.07 });
    S.cheer(t, 0.8);
  },
});
// ================================================================ 26. "A Suécia também jogava de amarelo." Blue Brazil and yellow Sweden side by side.
shot({
  name: "suecia", set: "estadio", light: "stad", a: C(12, 3), b: C(13, 0), sun: { az: -40, el: 30 },
  cam: (u) => keyCam([{ t: 0, pos: [0, 1.45, 14.9], look: [0, 1.22, 19.8], fov: 44 }, { t: 2.2, pos: [0, 1.46, 15.2], look: [0, 1.24, 19.8], fov: 43 }], u),
  act(S, c) {
    S.reset(); S.ball.visible = false;
    const t = c.t;
    person(S, c, CAST.b58a, { x: -0.72, y: 0, z: 19.8, expr: t < tAmarelo ? "smile" : "confused", arms: t < tAmarelo ? "hips" : "shrug", swaps: [tAmarelo] });
    person(S, c, CAST.se10, { x: 0.72, y: 0, z: 19.8, expr: t < tAmarelo ? "proud" : "smug", arms: t < tAmarelo ? "cross" : "pointL", pointAng: -1.0, swaps: [tSuecia, tAmarelo] });
    popF(S, this, c, "versusSE", 900, 440, (p) => fxVersusCA(p, "SE", "SUÉCIA"), tSuecia, 540, 330, 0.8, { dur: 0.15, until: tAmarelo - 0.05 });
    popF(S, this, c, "shirtBR", 400, 400, (p) => fxShirt(p, { shirt: YEL, collar: GRN }), tAmarelo, 300, 330, 0.32, { dur: 0.15 });
    popF(S, this, c, "eqSign", 200, 200, (p) => fxNum(p, "="), tAmarelo + 0.12, 540, 330, 0.16, { dur: 0.14 });
    popF(S, this, c, "shirtSE", 400, 400, (p) => fxShirt(p, { shirt: SEY, collar: SEB }), tAmarelo + 0.2, 780, 330, 0.32, { dur: 0.15 });
    S.cheer(t, 0.3);
  },
});
// ================================================================ 27. "Ou seja: a camisa mais famosa do mundo nasceu de uma derrota..."
shot({
  name: "ouseja", set: "interior", light: "room", a: C(13, 0), b: C(13, 2), sun: { az: 150, el: 48 },
  cam: (u) => keyCam([{ t: 0, pos: [0.28, 1.42, 2.3], look: [0.0, 1.28, -1.25], fov: 42 }, { t: 4.0, pos: [0.22, 1.43, 1.9], look: [0.0, 1.29, -1.25], fov: 41 }], u),
  act(S, c) {
    const t = c.t;
    person(S, c, CAST.aldyr, { x: ALD[0], y: 0, z: ALD[2], expr: t < tDerrota ? "proud" : "sad", arms: "raiseL", swaps: [tFamosa, tDerrota] });
    popAt(S, c, "kitH2", 720, 960, (p) => fxKit(p), -1, [-0.4, 1.46, -0.95], 0.42, 0.56, { kind: "lit" });
    popF(S, this, c, "famosaR", 900, 300, (p) => fxTitle(p, "A MAIS FAMOSA", "DO MUNDO"), tFamosa, 540, 300, 0.84, { dur: 0.15, until: tDerrota - 0.05 });
    if (t > tDerrota) popF(S, this, c, "score50", 1000, 640, (p) => fxScore(p, B50(1, 2)), tDerrota, 540, 330, 0.6, { dur: 0.15 });
  },
});
// ================================================================ 28. "...e foi desenhada por um torcedor do adversário." Wink, the Uruguay flag.
shot({
  name: "adversario", set: "interior", light: "room", a: C(13, 2), b: C(14, 0), sun: { az: 150, el: 48 },
  cam: (u) => keyCam([{ t: 0, pos: [-0.22, 1.45, 1.9], look: [0.0, 1.32, -1.25], fov: 40 }, { t: 2.8, pos: [-0.18, 1.46, 1.6], look: [0.0, 1.33, -1.25], fov: 39 }], u),
  act(S, c) {
    const t = c.t;
    person(S, c, CAST.aldyr, { x: ALD[0], y: 0, z: ALD[2], expr: t < tAdv ? "smug" : "wink", arms: "raiseL", swaps: [tDesenhada, tAdv] });
    UYH(S, c, [-0.3, 1.9, -0.95], 0.38, tDesenhada);
  },
});
// ================================================================ 29. "E você: vai continuar vestindo a amarelinha depois dessa? Comenta aí." (the loop)
shot({
  name: "voce", set: "estadio", light: "stadG", a: C(14, 0), b: DURATION, sun: { az: 210, el: 30 },
  cam: (u) => keyCam([{ t: 0, pos: [20.0, 1.48, -1.45], look: [22.4, 1.3, -2.0], fov: 38 }, { t: 3.6, pos: [20.2, 1.48, -1.55], look: [22.4, 1.32, -2.0], fov: 37 }], u),
  act(S, c) {
    S.reset();
    const t = c.t;
    person(S, c, CAST.voce, { x: FAN[0], y: 0, z: FAN[2], expr: t < tAmarelinha ? "sly" : t < tComenta ? "proud" : "wink", arms: t < tAmarelinha ? "pointL" : "hips", pointAng: -0.4, swaps: [tVoce, tComenta] });
    popF(S, this, c, "vaiVestir", 700, 320, (p) => fxComment(p, "AINDA VAI VESTIR?", "COMENTA AÍ"), tVai, 540, 330, 0.8, { dur: 0.16 });
    S.cheer(t, 0.15);
  },
});

// ---------------- sound cues ----------------
export const CUES = {
  psiu: 0.1, quem: tQuem, torcia0: tTorcia0, uru0: tUru0, sim: tSim, camisa1: tCamisa1, nasceu: tNasceu, verg: tVerg, y1950: t1950, final: tFinal, lotado: tLotado,
  branco: tBranco, perdeu: tPerdeu, hitu: HITU, e21: t21, chorou: tChorou, pefrio: tPeFrio, jornal: tJornal, concurso: tConcurso, quatro: tQuatro,
  bandeira: tBandeira, imag: tImag, desenho: tDesenho, centenas: tCentenas, quem7: tQuem7, garoto: tGaroto, n19: t19, front: tFront, detalhe: tDetalhe,
  torcia8: tTorcia8, uru8: tUru8, isso: tIsso, chorar: tChorar, amarela: tAmarela, verde: tVerde, azul10: tAzul10, y1954: t1954, espera11: tEspera11,
  melhor: tMelhor, titulo: tTitulo, y58: t58, azul: tAzul, suecia: tSuecia, amarelo: tAmarelo, famosa: tFamosa, derrota: tDerrota, desenhada: tDesenhada, adv: tAdv,
  voce: tVoce, vai: tVai, amarelinha: tAmarelinha, comenta: tComenta,
  cuts: SHOTS.map((s) => s.a), sets: SHOTS.map((s) => s.set), names: SHOTS.map((s) => s.name),
  starts: Object.fromEntries(SHOTS.map((s) => [s.name, s.a])),
};

// ---------------- timeline helpers ----------------
for (const s of SHOTS) { s.fa = Math.round(s.a * FPS); s.fb = Math.min(TOTAL, Math.round(s.b * FPS)); s.dur = s.b - s.a; }
SHOTS[SHOTS.length - 1].fb = TOTAL;
SHOTS.forEach((s, i) => { if (i > 0 && s.xf === undefined && SHOTS[i - 1].set !== s.set) s.xf = 3; });
export const FLASH_AT = HITU;
export const shotAt = (f) => SHOTS.find((s) => f >= s.fa && f < s.fb) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f) => {
  const s = shotAt(f), i = SHOTS.indexOf(s);
  if (s.xf && i > 0 && f < s.fa + s.xf) return [{ shot: SHOTS[i - 1], alpha: 1 }, { shot: s, alpha: (f - s.fa + 1) / (s.xf + 1) }];
  return [{ shot: s, alpha: 1 }];
};
/** short white flashes: the hook stamp, Uruguay's winner, the blue stamp */
const FLASHES = [[tUru0 + 0.02, 0.35], [HITU + 0.02, 0.45], [tAzul + 0.02, 0.4]];
export const flashAt = (f) => { let v = 0; for (const [t0, a] of FLASHES) { const d = f - Math.round(t0 * FPS); if (d >= 0 && d < 4) v = Math.max(v, a * [1, 0.58, 0.29, 0.11][d]); } return v; };
export { V, LINES, W, keyCam, inFront };
