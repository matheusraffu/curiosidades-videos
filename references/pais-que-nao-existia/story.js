// Shot plan for "O país que não existia" (Poyais, 1822), timed to timing.js (narration 67.0 s, 20 lines). Lines:
// 0 hook (a man INVENTED a COUNTRY... and sold it), 1 hundreds bought it... and WENT there, 2 London, 1821: a Scottish general,
// veteran of the South American wars, 3 he calls himself PRINCE of Poyais, 4 a rich country in Central America: capital,
// OPERA house... rivers of GOLD, 5 there was even a guidebook, 6 he sells cheap land... raises 200 THOUSAND pounds in London,
// 7 and prints Poyais MONEY, 8 imagine you: swap your savings for the new money... sail to paradise, 9 but wait, it gets worse,
// 10 some 250 settlers cross the ocean, 11 they arrive: where's the capital? the opera?, 12 only JUNGLE, 13 Poyais NEVER existed,
// 14 no house, no food... malaria, yellow fever, 15 more than HALF died, 16 and the prince? in Europe... off to France to try
// the SAME scam, 17 arrested, tried... ACQUITTED, 18 he died in Venezuela... on a hero's PENSION, 19 would you buy land in
// Poyais? comment.
// Places: interior (the Poyais office x 0: desk, POYAIS plate, the painting of the dream city; the sales room x 24), mesa (the
// map, the guidebook, the bond, the money), mar (the sailing ship), mato (the landing x -40, the forest x 0, the clearing x 16).
import * as THREE from "three";
import { DURATION, PHRASES } from "./timing.js";
import { fxBigStamp, fxStamp2, fxRibbon, fxQ, fxSpark, fxShh, fxTitle, fxComment, fxSweat, fxName, fxBulb, fxMedal, fxCash, fxEuroMap,
  fxFlagFR, fxGrades, fxCoroa, fxSetaVoce, fxPurse, fxFala, fxMapaPoyais, fxCidade, fxGuia, fxTitulo, fxNotaPoyais, fxTerra, fxMosquito,
  fxFlagVE, fxFaixa, fxMapaEuropa } from "./src/toonx.js";
import { lidAt } from "./cast.js";
import { LAND } from "./world.js";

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
/** two-key camera that keeps creeping in */
const cam2 = (p0, l0, f0, p1, l1, f1, T = 3) => (u) => keyCam([{ t: 0, pos: p0, look: l0, fov: f0 }, { t: T, pos: p1, look: l1, fov: f1 }], u);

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
/** mosquitoes buzzing around frame spots (wings flap every other frame) */
const mosquitos = (S, s, c, key, t0, spots, wFrac = 0.16, d = 1.1) => {
  spots.forEach(([x, y], i) => { const t = c.t, wx = x + 40 * Math.sin(t * 3.1 + i * 2), wy = y + 30 * Math.cos(t * 2.3 + i), fl = Math.round(t * 20) % 2;
    popF(S, s, c, key + i + "_" + fl, 360, 300, (p) => fxMosquito(p, fl ? 0.04 : 0), t0 + 0.12 * i, wx, wy, wFrac, { d, dur: 0.12, rot: 0.15 * Math.sin(t * 4 + i) }); });
};

// ---------------- the cast (nobody alive) ----------------
const CAST = {
  // the "prince": a Scottish general in a red coat with gold buttons, a yellow sash, a tall shako, brown moustache
  mac: { o: { jacket: "#b8242c", pants: "#f4f1ea", boots: "#1e1e22", hat: "shako_tall", hair: "#5a3a22", skin: "#f0c8a8", moustache: "#5a3a22", buttons: "#e6c35a", sash: "#f4cf3a" }, seed: 905 },
  // the same man, old, in Venezuela: grey hair and moustache
  macV: { o: { jacket: "#b8242c", pants: "#f4f1ea", boots: "#1e1e22", hat: "shako_tall", hair: "#c8c4bc", skin: "#ecc4a4", moustache: "#d8d4cc", buttons: "#e6c35a", sash: "#f4cf3a" }, seed: 905 },
  // VOCÊ in 1822: green coat, top hat
  voce: { o: { jacket: "#2f7a5a", pants: "#3b3b4a", boots: "#1e1e22", hat: "tophat", hair: "#2b1d16", skin: "#d9a07c", tie: "#f4f1ea" }, seed: 241 },
  // the buyers in London
  inv1: { o: { jacket: "#2a2a34", pants: "#2a2a34", boots: "#1e1e22", hat: "tophat", hair: "#8a8a8a", skin: "#f0c8a8", moustache: "#8a8a8a", tie: "#f4f1ea", build: "stout" }, seed: 911 },
  inv2: { o: { jacket: "#8a4a7a", pants: "#3a3a44", boots: "#1e1e22", hat: "bonnet", hair: "#6a4a2a", dress: "#9a5a8a", skin: "#f2c9a8", lashes: true }, seed: 917 },
  inv3: { o: { jacket: "#4a5a7a", pants: "#3a3a44", boots: "#3a2a1e", hat: "bowler", hair: "#2a1a13", skin: "#e0b08a" }, seed: 923 },
  // the settlers: a man in a brown coat and cap, a woman in a blue dress and bonnet
  col1: { o: { jacket: "#8a5a3a", pants: "#4a4a3a", boots: "#3a2a1e", hat: "cap", cap: "#5a4a3a", hair: "#a0522d", skin: "#f0c8a8", moustache: "#a0522d" }, seed: 931 },
  col2: { o: { jacket: "#5a7ab8", pants: "#3a3a44", boots: "#3a2a1e", hat: "bonnet", hair: "#3a2a20", dress: "#6a8ac8", skin: "#e8b890", lashes: true }, seed: 937 },
};
export { CAST, person };

// ---------------- places ----------------
const MAC = { x: -0.7, z: -0.9 };                          // the prince, standing in front of his desk (office x 0)
const macCam = (k = 0) => cam2([-0.3, 1.5, 2.0 - 0.1 * k], [-0.4, 1.38, -1.4], 44, [-0.32, 1.5, 1.75 - 0.1 * k], [-0.42, 1.39, -1.4], 43);
const macClose = cam2([-0.62, 1.53, 0.62], [-0.7, 1.5, -0.9], 41, [-0.63, 1.53, 0.48], [-0.7, 1.51, -0.9], 40, 2.5);
const SEAT = { y: 0.6, z: -3.35 };                         // the sales room table (x 23.25 / 24 / 24.75)
const roomCam = cam2([24.05, 1.5, 1.95], [24, 1.3, -3.4], 42, [24.04, 1.5, 1.55], [24, 1.32, -3.4], 41, 2.5);
const VOCE = { x: 24.0, z: -1.1 };                        // YOU, standing in front of the sales table
const voceCam = (k = 0) => cam2([24.0, 1.52, 1.7 - 0.1 * k], [24.0, 1.42, -1.3], 42, [24.0, 1.52, 1.45 - 0.1 * k], [24.0, 1.43, -1.3], 41, 2.5);
const deskCam = (k = 0) => cam2([0.0, 1.78, 0.56], [0, 0, 0.2], 45, [0.0, 1.66 - 0.04 * k, 0.54], [0, 0, 0.2], 44, 3);
const SET1 = [LAND.x + 0.1, LAND.y, LAND.z + 0.5], SET2 = [LAND.x + 0.3, LAND.y, LAND.z - 0.4];   // the settlers on the landing rock
const landCam = (k = 0) => cam2([-50.6, 1.75, 1.7], [-44.4, 1.4, 0.2], 42 - k, [-50.3, 1.75, 1.6], [-44.4, 1.41, 0.2], 41 - k, 2.5);
const shipSea = (S, c, P = [0, 0], ry = -0.55) => S.pose(S.ship, P, ry, c.t, 1.2, 1);

// ---------------- word times ----------------
const tInventou = R(0, "inventou"), tPais0 = R(0, "país"), tVendeu = R(0, "vendeu");
const tCentenas = R(1, "centenas"), tCompraram = R(1, "compraram"), tForam = R(1, "foram");
const tLondres = R(2, "londres"), t1821 = R(2, "1821"), tGeneral = R(2, "general"), tVeterano = R(2, "veterano"), tGuerras = R(2, "guerras");
const tPrincipe3 = R(3, "príncipe"), tPoyais3 = R(3, "poyais");
const tCentral = R(4, "central"), tCapital4 = R(4, "capital"), tOpera4 = R(4, "ópera"), tOuro = R(4, "ouro");
const tGuia = R(5, "guia");
const tVende = R(6, "vende"), tBarata = R(6, "barata"), tDuzentas = R(6, "duzentas"), tLibras = R(6, "libras");
const tImprimir = R(7, "imprimir"), tDinheiro = R(7, "dinheiro");
const tImagina = R(8, "imagina"), tVoce8 = R(8, "você"), tEconomias = R(8, "economias"), tMoeda = R(8, "moeda"), tEmbarca = R(8, "embarca"), tParaiso = R(8, "paraíso");
const tPiora = R(9, "piora");
const tDuzentos10 = R(10, "duzentos"), tOceano = R(10, "oceano");
const tChegam = R(11, "chegam"), tCapital11 = R(11, "capital"), tOpera11 = R(11, "ópera");
const tMato = R(12, "mato");
const tNunca = R(13, "nunca");
const tCasa = R(14, "casa"), tComida = R(14, "comida"), tMalaria = R(14, "malária"), tFebre = R(14, "febre");
const tMetade = R(15, "metade");
const tPrincipe16 = R(16, "príncipe"), tEuropa = R(16, "europa"), tFranca = R(16, "frança"), tMesmo = R(16, "mesmo");
const tPreso = R(17, "preso"), tJulgado = R(17, "julgado"), tAbsolvido = R(17, "absolvido");
const tVenezuela = R(18, "venezuela"), tPensao = R(18, "pensão");
const tVoce19 = R(19, "você"), tCompraria = R(19, "compraria"), tTerreno = R(19, "terreno"), tComenta = R(19, "comenta");

export const SHOTS = [];
const shot = (o) => { o.id = SHOTS.length + 1; o.dof ??= () => ({ cInf: 3 }); SHOTS.push(o); return o; };
const ROOM = { light: "room", sun: { az: 150, el: 48 } }, DESK = { light: "room", sun: { az: 140, el: 60 } };
const SEA = { light: "sea", sun: { az: 150, el: 40 } }, SEAG = { light: "seaG", sun: { az: 200, el: 14 } }, FOREST = { light: "forest", sun: { az: 130, el: 45 } };
const mac = (S, c, o) => person(S, c, o.P ?? CAST.mac, { x: MAC.x, y: 0, z: MAC.z, ...o });
const buyers = (S, c, expr, arms, swaps = []) => [[CAST.inv1, 23.25], [CAST.inv2, 24.0], [CAST.inv3, 24.75]].forEach(([P, x], i) =>
  person(S, c, P, { x, y: SEAT.y, z: SEAT.z, mode: "sit", expr: Array.isArray(expr) ? expr[i] : expr, arms: Array.isArray(arms) ? arms[i] : arms, armK: c.t * 6 + i, swaps }));

// ================================================================ 1. HOOK A: "Espera." The prince, close, whispering.
shot({
  name: "hookA", set: "interior", ...ROOM, a: 0, b: C(0, 1),
  cam: cam2([-0.6, 1.53, 0.45], [-0.7, 1.5, -0.9], 40, [-0.61, 1.53, 0.35], [-0.7, 1.5, -0.9], 39, 1.2),
  act(S, c) {
    mac(S, c, { expr: "sly", arms: "whisperL", swaps: [] });
    popF(S, this, c, "psiu", 500, 300, (p) => fxShh(p), 0.1, 800, 560, 0.4, { d: 0.5, dur: 0.14 });
  },
});
// ================================================================ 2. HOOK B: "Um homem inventou um PAÍS... e vendeu." The bulb, the map, VENDIDO.
shot({
  name: "hookB", set: "interior", ...ROOM, a: C(0, 1), b: C(1, 0),
  cam(u) { const c = keyCam([{ t: 0, pos: [-0.62, 1.53, 0.45], look: [-0.7, 1.5, -0.9], fov: 40, roll: -0.06 }, { t: 0.3, pos: [-0.3, 1.5, 1.9], look: [-0.42, 1.4, -1.4], fov: 44 }, { t: 2.6, pos: [-0.32, 1.5, 1.7], look: [-0.42, 1.41, -1.4], fov: 43 }], u);
    c.pos[1] += shake(u + this.a, tPais0, 0.03, 0.3); return c; },
  act(S, c) {
    const t = c.t;
    mac(S, c, { expr: t < tInventou ? "sly" : t < tVendeu ? "smug" : "grin", arms: t < tPais0 ? "hips" : "raiseL", swaps: [tInventou, tPais0, tVendeu] });
    popF(S, this, c, "bulb", 300, 360, (p) => fxBulb(p, 1), tInventou, 230, 560, 0.22, { d: 0.9, dur: 0.14, until: tPais0 });
    popF(S, this, c, "mapaHook", 760, 760, (p) => fxMapaPoyais(p, 1), tPais0, 770, 800, 0.48, { d: 0.9, slam: true, dur: 0.16, rot: 0.05 });
    popF(S, this, c, "vendido", 760, 380, (p) => fxStamp2(p, "VENDIDO!", "", "#1f8f3a", "#fbf6ea"), tVendeu, 540, 1380, 0.8, { d: 0.9, slam: true, dur: 0.16, rot: -0.07 });
  },
});
// ================================================================ 3. "E centenas de pessoas compraram..." The buyers at the sales table, cheering with deeds.
shot({
  name: "compraram", set: "interior", ...ROOM, a: C(1, 0), b: C(1, 1),
  cam: roomCam,
  act(S, c) {
    const t = c.t;
    buyers(S, c, t < tCompraram ? "smile" : ["grin", "laugh", "grin"], t < tCompraram ? "cross" : "cheer", [tCompraram]);
    popF(S, this, c, "centenas", 900, 300, (p) => fxTitle(p, "CENTENAS", "DE COMPRADORES"), tCentenas, 540, 380, 0.82, { dur: 0.15 });
    for (const [i, x] of [[0, 190], [1, 890]]) popF(S, this, c, "deedB" + i, 700, 520, (p) => fxTerra(p), tCompraram + 0.1 * i, x, 1250, 0.26, { d: 1.2, dur: 0.15, rot: i ? 0.12 : -0.12 });
  },
});
// ================================================================ 4. "e FORAM pra lá." The sailing ship leaves (golden light).
shot({
  name: "foram", set: "mar", ...SEAG, a: C(1, 1), b: C(2, 0),
  cam: cam2([-3, 4.2, 26], [0, 5, 0], 46, [-2.7, 4.3, 23.5], [0, 5.1, 0], 45, 2),
  act(S, c) { S.reset(); shipSea(S, c, [0, 0], -0.6); },
});
// ================================================================ 5. "Londres, 1821." The office, wide; LONDRES 1821.
shot({
  name: "londres", set: "interior", ...ROOM, a: C(2, 0), b: C(2, 2),
  cam: cam2([0.3, 2.3, 4.6], [-0.2, 1.7, -3.0], 50, [0.25, 2.2, 4.0], [-0.2, 1.7, -3.0], 49, 3),
  act(S, c) {
    mac(S, c, { expr: "smile", arms: "hips", swaps: [] });
    popF(S, this, c, "londresT", 900, 300, (p) => fxTitle(p, "LONDRES", "1821"), tLondres, 540, 400, 0.84, { dur: 0.15 });
  },
});
// ================================================================ 6. "Chega um general escocês," The prince, proud; his tag.
shot({
  name: "general", set: "interior", ...ROOM, a: C(2, 2), b: C(2, 3),
  cam: macCam(),
  act(S, c) {
    const t = c.t;
    mac(S, c, { expr: t < tGeneral ? "smile" : "proud", arms: "hips", swaps: [tGeneral] });
    popF(S, this, c, "macTag", 900, 240, (p) => fxName(p, "GREGOR MACGREGOR", "general escocês"), tGeneral, 540, 360, 0.84, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 7. "veterano das guerras da América do Sul." The medal; VETERANO.
shot({
  name: "veterano", set: "interior", ...ROOM, a: C(2, 3), b: C(3, 0),
  cam: macCam(1),
  act(S, c) {
    const t = c.t;
    mac(S, c, { expr: "proud", arms: t < tVeterano ? "hips" : "raiseL", swaps: [tVeterano] });
    popF(S, this, c, "medal", 260, 360, (p) => fxMedal(p), tVeterano, 330, 1110, 0.2, { d: 1.0, dur: 0.15 });
    popF(S, this, c, "vetR", 900, 300, (p) => fxTitle(p, "VETERANO", "DE GUERRA"), tGuerras, 540, 380, 0.84, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 8. "Ele se apresenta como PRÍNCIPE de Poyais." Close: the crown lands.
shot({
  name: "principe", set: "interior", ...ROOM, a: C(3, 0), b: C(4, 0),
  cam(u) { const c = macClose(u); c.pos[1] += shake(u + this.a, tPrincipe3, 0.02, 0.3); return c; },
  act(S, c) {
    const t = c.t, k = clamp01((t - tPrincipe3 + 0.25) / 0.25);
    mac(S, c, { expr: t < tPrincipe3 ? "smile" : "smug", arms: "hips", swaps: [tPrincipe3] });
    if (k > 0) popF(S, this, c, "coroa", 400, 300, (p) => fxCoroa(p), tPrincipe3 - 0.25, 540, 330 + 200 * (1 - easeOut(k)), 0.42, { d: 0.8, dur: 0.12 });
    popF(S, this, c, "princTag", 900, 240, (p) => fxName(p, "PRÍNCIPE", "de Poyais"), tPoyais3, 540, 1480, 0.8, { d: 0.8, dur: 0.15 });
  },
});
// ================================================================ 9. "Um país rico, na América Central:" The map on the desk; the pin.
shot({
  name: "mapa", set: "mesa", ...DESK, a: C(4, 0), b: C(4, 2),
  cam: deskCam(),
  act(S, c) {
    const t = c.t, k = easeOut((t - (this.a + 0.04)) / 0.4), kp = Math.round(clamp01((t - tCentral) / 0.3) * 6) / 6;
    flat(S, "mapa" + kp, 760, 760, (p) => fxMapaPoyais(p, kp), 0.0, 0.012, -0.8 + 1.0 * k + 0.02, 0.64, 0.64, 0.08 * (1 - k));
  },
});
// ================================================================ 10. "capital, teatro de ÓPERA... e rios com OURO." The dream painting; the tags.
shot({
  name: "cidade", set: "interior", ...ROOM, a: C(4, 2), b: C(5, 0),
  cam: cam2([2.6, 2.86, -1.45], [2.6, 2.88, -6.03], 44, [2.6, 2.87, -1.75], [2.6, 2.88, -6.03], 43, 3.5),
  act(S, c) {
    popF(S, this, c, "capT", 1000, 320, (p) => fxFaixa(p, "CAPITAL", "#fbf6ea", "#1f3f7a"), tCapital4, 290, 700, 0.4, { d: 1.0, dur: 0.15 });
    popF(S, this, c, "opT", 1000, 320, (p) => fxFaixa(p, "ÓPERA", "#fbf6ea", "#7a1f12"), tOpera4, 800, 700, 0.36, { d: 1.0, dur: 0.15 });
    popF(S, this, c, "ouroT", 1000, 320, (p) => fxFaixa(p, "OURO!", "#f4cf3a", "#7a5a12"), tOuro, 540, 1420, 0.5, { d: 1.0, slam: true, dur: 0.15 });
    for (let i = 0; i < 4; i++) spark(S, c, tOuro + 0.1 + i * 0.22, [2.0 + i * 0.4, 2.42 + 0.05 * (i % 2), -5.85], 0.22);
  },
});
// ================================================================ 11. "Tinha até guia de viagem." The guidebook on the desk.
shot({
  name: "guia", set: "mesa", ...DESK, a: C(5, 0), b: C(6, 0),
  cam: deskCam(1),
  act(S, c) {
    const t = c.t, k = easeOut((t - (tGuia - 0.25)) / 0.35);
    flat(S, "mapaG", 760, 760, (p) => fxMapaPoyais(p, 1), -0.18, 0.010, 0.1, 0.5, 0.5, -0.12);
    if (t > tGuia - 0.25) flat(S, "guia", 560, 760, (p) => fxGuia(p), 0.08, 0.016, -0.6 + 0.72 * k, 0.4, 0.543, 0.1 - 0.06 * k);
  },
});
// ================================================================ 12. "Ele vende terra barata..." The prince sells a deed at the sales table.
shot({
  name: "vende", set: "interior", ...ROOM, a: C(6, 0), b: C(6, 1),
  cam: cam2([23.35, 1.5, 1.7], [23.45, 1.4, -1.6], 42, [23.35, 1.5, 1.45], [23.45, 1.41, -1.6], 41, 2),
  act(S, c) {
    const t = c.t;
    buyers(S, c, ["smile", "grin", "smile"], "cross");
    person(S, c, CAST.mac, { x: 23.2, y: 0, z: -1.0, expr: t < tBarata ? "smile" : "grin", arms: t < tVende ? "hips" : "raiseL", swaps: [tVende, tBarata] });
    popF(S, this, c, "terra", 700, 520, (p) => fxTerra(p), tVende, 790, 1200, 0.46, { d: 1.0, dur: 0.15, rot: 0.06 });
  },
});
// ================================================================ 13. "e capta DUZENTAS MIL libras em Londres." The bond on the desk; £ 200 MIL.
shot({
  name: "duzentas", set: "mesa", ...DESK, a: C(6, 1), b: C(7, 0),
  cam(u) { const c = deskCam(2)(u); c.pos[1] += shake(u + this.a, tDuzentas, 0.02, 0.3); return c; },
  act(S, c) {
    const t = c.t, k = easeOut((t - (this.a + 0.04)) / 0.4);
    flat(S, "titulo", 900, 600, (p) => fxTitulo(p), 0.0, 0.012, -0.8 + 0.98 * k, 0.62, 0.413, -0.06 * (1 - k));
    for (let i = 0; i < 3; i++) if (t > tLibras + i * 0.15) flat(S, "cashD" + i, 600, 360, (p) => fxCash(p), -0.22 + i * 0.22, 0.02 + 0.002 * i, 0.42 + 0.03 * (i % 2), 0.24, 0.156, 0.2 * (i - 1));
    popF(S, this, c, "libras", 760, 380, (p) => fxStamp2(p, "£ 200 MIL", "EM LONDRES", "#1f8f3a", "#fbf6ea"), tDuzentas, 540, 330, 0.76, { d: 1.0, slam: true, dur: 0.16, rot: -0.06 });
  },
});
// ================================================================ 14. "E ainda manda imprimir o DINHEIRO de Poyais." Poyais dollars rain on the desk.
shot({
  name: "dinheiro", set: "mesa", ...DESK, a: C(7, 0), b: C(8, 0),
  cam: deskCam(1),
  act(S, c) {
    const t = c.t;
    for (let i = 0; i < 9; i++) { const ti = tImprimir + i * 0.16, k = easeOut((t - ti) / 0.25); if (t < ti) continue;
      flat(S, "nota", 820, 420, (p) => fxNotaPoyais(p), -0.2 + ((i * 37) % 5) * 0.1, 0.012 + 0.002 * i, -0.3 + ((i * 53) % 7) * 0.13 - 0.4 * (1 - k), 0.36, 0.184, ((i * 29) % 9 - 4) * 0.08); }
    popF(S, this, c, "dinR", 900, 300, (p) => fxTitle(p, "DINHEIRO", "DE POYAIS"), tDinheiro, 540, 340, 0.82, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 15. "Imagina você:" YOU, in 1822, at the sales table.
shot({
  name: "imagina", set: "interior", ...ROOM, a: C(8, 0), b: C(8, 1),
  cam: voceCam(),
  act(S, c) {
    const t = c.t;
    buyers(S, c, ["smile", "neutral", "smile"], "cross");
    person(S, c, CAST.voce, { x: VOCE.x, y: 0, z: VOCE.z, expr: t < tVoce8 ? "neutral" : "smile", arms: "hips", swaps: [tVoce8] });
    popF(S, this, c, "seta", 420, 520, (p) => fxSetaVoce(p), tVoce8, 830, 640, 0.3, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 16. "troca suas economias pela moeda nova..." The purse goes, the Poyais dollar comes.
shot({
  name: "troca", set: "interior", ...ROOM, a: C(8, 1), b: C(8, 2),
  cam: voceCam(1),
  act(S, c) {
    const t = c.t;
    buyers(S, c, ["smile", "neutral", "smile"], "cross");
    person(S, c, CAST.voce, { x: VOCE.x, y: 0, z: VOCE.z, expr: t < tMoeda ? "smile" : "grin", arms: t < tMoeda ? "hips" : "cheer", armK: t * 6, swaps: [tEconomias, tMoeda] });
    popF(S, this, c, "purse", 400, 400, (p) => fxPurse(p, 0), tEconomias, 260, 1150, 0.3, { d: 1.0, dur: 0.15, until: tMoeda });
    popF(S, this, c, "notaV", 820, 420, (p) => fxNotaPoyais(p), tMoeda, 540, 420, 0.7, { d: 1.0, slam: true, dur: 0.15, rot: -0.05 });
  },
});
// ================================================================ 17. "e embarca pro paraíso." The ship under sail.
shot({
  name: "embarca", set: "mar", ...SEAG, a: C(8, 2), b: C(9, 0),
  cam: cam2([-6, 3.2, 20], [0, 5, 0], 48, [-5.4, 3.3, 18], [0, 5.1, 0], 47, 2),
  act(S, c) {
    S.reset(); shipSea(S, c, [0, 0], 0.35);
    popF(S, this, c, "paraiso", 900, 300, (p) => fxTitle(p, "RUMO AO", "PARAÍSO"), tParaiso, 540, 380, 0.82, { dur: 0.15 });
  },
});
// ================================================================ 18. "Mas espera, piora." The prince, close, counting the money.
shot({
  name: "piora", set: "interior", ...ROOM, a: C(9, 0), b: C(10, 0),
  cam: macClose,
  act(S, c) {
    const t = c.t;
    mac(S, c, { expr: t < tPiora ? "smug" : "sly", arms: t < tPiora ? "hips" : "whisperL", swaps: [] });
    popF(S, this, c, "cashP", 600, 360, (p) => fxCash(p), this.a + 0.1, 870, 1420, 0.28, { d: 0.8, dur: 0.15, rot: 0.1 });
  },
});
// ================================================================ 19. "Uns duzentos e cinquenta colonos atravessam o oceano..." The ship mid-ocean; 250 COLONOS.
shot({
  name: "oceano", set: "mar", ...SEA, a: C(10, 0), b: C(11, 0),
  cam: cam2([-22, 7, -14], [0, 4, 0], 46, [-19, 6.5, -12.5], [0, 4.1, 0], 45, 3),
  act(S, c) {
    S.reset(); shipSea(S, c, [0, 0], 0.9);
    popF(S, this, c, "n250", 900, 300, (p) => fxTitle(p, "250", "COLONOS"), tDuzentos10, 540, 380, 0.7, { dur: 0.15 });
  },
});
// ================================================================ 20. "e chegam." The landing: the ship at anchor, the settlers on the rock.
shot({
  name: "chegam", set: "mato", ...FOREST, a: C(11, 0), b: C(11, 1),
  cam: cam2([-39.2, 2.0, 3.6], [-46.5, 1.4, -0.2], 46, [-39.6, 2.0, 3.3], [-46.5, 1.41, -0.2], 45, 1.5),
  act(S, c) {
    S.reset(); S.pose(S.ship, [-66, -9], 1.5, c.t, 1, 2);
    person(S, c, CAST.col1, { x: SET1[0], y: SET1[1], z: SET1[2], expr: "grin", arms: "cheer", armK: c.t * 6, swaps: [tChegam] });
    person(S, c, CAST.col2, { x: SET2[0], y: SET2[1], z: SET2[2], expr: "smile", arms: "wave2", armK: c.t * 6, swaps: [tChegam] });
  },
});
// ================================================================ 21. "Cadê a capital?" The settlers look around; question marks.
shot({
  name: "cadeCapital", set: "mato", ...FOREST, a: C(11, 1), b: C(11, 2),
  cam: landCam(),
  act(S, c) {
    const t = c.t;
    S.reset();
    person(S, c, CAST.col1, { x: SET1[0], y: SET1[1], z: SET1[2], expr: "confused", arms: "shrug", headTilt: 6 * Math.sin(t * 3), swaps: [tCapital11] });
    person(S, c, CAST.col2, { x: SET2[0], y: SET2[1], z: SET2[2], expr: "confused", arms: "hips", headTilt: -6 * Math.sin(t * 3 + 1), swaps: [tCapital11] });
    popF(S, this, c, "falaCap", 560, 320, (p) => fxFala(p, "CAPITAL?", "#1f3f7a"), tCapital11, 330, 470, 0.46, { d: 1.2, dur: 0.15 });
    popF(S, this, c, "q1", 220, 300, (p) => fxQ(p, "#f4cf3a"), tCapital11 + 0.2, 830, 560, 0.16, { d: 1.2, dur: 0.14 });
  },
});
// ================================================================ 22. "Cadê a ópera?" Closer on the settler woman.
shot({
  name: "cadeOpera", set: "mato", ...FOREST, a: C(11, 2), b: C(12, 0),
  cam: cam2([-47.7, 1.56, -0.25], [-44.3, 1.5, -0.4], 40, [-47.5, 1.56, -0.3], [-44.3, 1.51, -0.4], 39, 1.5),
  act(S, c) {
    const t = c.t;
    S.reset();
    person(S, c, CAST.col2, { x: SET2[0], y: SET2[1], z: SET2[2], expr: t < tOpera11 ? "confused" : "shock", arms: "shrug", swaps: [tOpera11] });
    popF(S, this, c, "falaOp", 560, 320, (p) => fxFala(p, "ÓPERA?", "#7a1f12", true), tOpera11, 760, 470, 0.46, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 23. "Só tinha MATO." The forest, wide; SÓ MATO!
shot({
  name: "mato", set: "mato", ...FOREST, a: C(12, 0), b: C(13, 0),
  cam(u) { const c = keyCam([{ t: 0, pos: [0.3, 1.5, 3.6], look: [0, 1.9, -5], fov: 52 }, { t: 1.6, pos: [0.25, 1.5, 3.1], look: [0, 1.95, -5], fov: 51 }], u);
    c.pos[1] += shake(u + this.a, tMato, 0.03, 0.3); return c; },
  act(S, c) {
    S.reset();
    person(S, c, CAST.col1, { x: -0.32, y: 0, z: 0.4, expr: "shock", arms: "shrug", swaps: [tMato] });
    person(S, c, CAST.col2, { x: 0.36, y: 0, z: 0.1, expr: "shock", arms: "hips", swaps: [tMato] });
    popF(S, this, c, "soMato", 760, 380, (p) => fxBigStamp(p, "SÓ MATO!", "#2f7a3a", "#fbf6ea"), tMato, 540, 400, 0.72, { d: 1.0, slam: true, dur: 0.16, rot: -0.07 });
  },
});
// ================================================================ 24. "Poyais NUNCA existiu." The painting gets a red X; NUNCA EXISTIU.
shot({
  name: "nunca", set: "interior", ...ROOM, a: C(13, 0), b: C(14, 0),
  cam(u) { const c = cam2([2.6, 2.85, -2.4], [2.6, 2.88, -6.03], 44, [2.6, 2.86, -2.6], [2.6, 2.88, -6.03], 43, 2)(u); c.pos[1] += shake(u + this.a, tNunca, 0.03, 0.3); return c; },
  act(S, c) {
    const t = c.t, k = Math.round(clamp01((t - tNunca) / 0.25) * 4) / 4;
    if (t > tNunca) popF(S, this, c, "cidX" + k, 900, 660, (p) => fxCidade(p, { x: k, frame: false }), tNunca, 540, 900, 0.8, { d: 1.0, dur: 0.01 });
    popF(S, this, c, "nuncaS", 760, 380, (p) => fxStamp2(p, "NUNCA", "EXISTIU!", "#d42a2a", "#fbf6ea"), tNunca + 0.15, 540, 1420, 0.8, { d: 0.9, slam: true, dur: 0.16, rot: -0.07 });
  },
});
// ================================================================ 25. "Sem casa, sem comida..." The clearing: the settlers, sad.
shot({
  name: "semcasa", set: "mato", ...FOREST, a: C(14, 0), b: C(14, 2),
  cam: cam2([16.1, 1.55, 2.8], [16.05, 1.3, -2.3], 42, [16.1, 1.55, 2.4], [16.05, 1.31, -2.3], 41, 3),
  act(S, c) {
    const t = c.t;
    S.reset();
    person(S, c, CAST.col1, { x: 15.6, y: 0, z: -2.0, expr: "sad", arms: "cross", swaps: [tCasa] });
    person(S, c, CAST.col2, { x: 16.5, y: 0, z: -2.4, expr: t < tComida ? "sad" : "nervous", arms: "hips", swaps: [tComida] });
    popF(S, this, c, "semCasa", 1000, 320, (p) => fxFaixa(p, "SEM CASA", "#fbf6ea", "#5a3a22"), tCasa, 320, 420, 0.5, { d: 1.2, dur: 0.15 });
    popF(S, this, c, "semComida", 1000, 320, (p) => fxFaixa(p, "SEM COMIDA", "#fbf6ea", "#5a3a22"), tComida, 750, 580, 0.52, { d: 1.2, dur: 0.15 });
  },
});
// ================================================================ 26. "veio a malária, a febre amarela..." The settler, sick; mosquitoes.
shot({
  name: "malaria", set: "mato", ...FOREST, a: C(14, 2), b: C(15, 0),
  cam: cam2([15.72, 1.52, -0.45], [15.62, 1.5, -2.0], 41, [15.71, 1.52, -0.6], [15.62, 1.51, -2.0], 40, 2.5),
  act(S, c) {
    const t = c.t;
    S.reset();
    person(S, c, CAST.col1, { x: 15.6, y: 0, z: -2.0, expr: t < tFebre ? "nervous" : "dazed", arms: "cross", swaps: [tMalaria, tFebre] });
    sweat(S, c, "swC", 15.6, 1.5, -2.0, 0.05);
    mosquitos(S, this, c, "mq", tMalaria - 0.1, [[230, 760], [850, 640], [800, 1180]], 0.17, 0.8);
    popF(S, this, c, "malR", 1000, 320, (p) => fxFaixa(p, "MALÁRIA", "#fbf6ea", "#7a1f12"), tMalaria, 540, 330, 0.56, { d: 0.8, dur: 0.15 });
    popF(S, this, c, "febR", 1000, 320, (p) => fxFaixa(p, "FEBRE AMARELA", "#f4cf3a", "#7a1f12"), tFebre, 540, 1470, 0.74, { d: 0.8, dur: 0.15 });
  },
});
// ================================================================ 27. "e mais da METADE dos colonos morreu." The landing at night, empty; the ship.
shot({
  name: "metade", set: "mato", light: "nightF", sun: { az: 200, el: 30 }, a: C(15, 0), b: C(16, 0),
  cam: cam2([-39.2, 2.2, 3.6], [-47, 1.3, -0.5], 46, [-39.6, 2.15, 3.3], [-47, 1.31, -0.5], 45, 2),
  act(S, c) {
    S.reset(); S.pose(S.ship, [-66, -9], 1.5, c.t, 1, 2);
    popF(S, this, c, "metadeT", 900, 300, (p) => fxTitle(p, "MAIS DA METADE", "MORREU"), tMetade, 540, 400, 0.84, { dur: 0.16 });
  },
});
// ================================================================ 28. "E o príncipe?" The prince in his office, smug, cash in hand.
shot({
  name: "principe16", set: "interior", ...ROOM, a: C(16, 0), b: C(16, 1),
  cam: macCam(),
  act(S, c) {
    mac(S, c, { expr: "smug", arms: "raiseL", swaps: [tPrincipe16] });
    popF(S, this, c, "q16", 220, 300, (p) => fxQ(p, "#f4cf3a"), tPrincipe16, 720, 640, 0.18, { d: 1.0, dur: 0.14 });
    popF(S, this, c, "cash16", 600, 360, (p) => fxCash(p), tPrincipe16 + 0.15, 800, 1240, 0.34, { d: 1.0, dur: 0.15, rot: -0.1 });
  },
});
// ================================================================ 29. "Tava na Europa..." The map of Europe.
shot({
  name: "europa", set: "interior", ...ROOM, a: C(16, 1), b: C(16, 2),
  cam: macCam(1),
  act(S, c) {
    mac(S, c, { expr: "smile", arms: "hips", swaps: [tEuropa] });
    popF(S, this, c, "euroMap", 900, 700, (p) => fxMapaEuropa(p, 0), tEuropa, 760, 600, 0.5, { d: 1.0, dur: 0.15, rot: 0.04 });
  },
});
// ================================================================ 30. "e foi pra França tentar o MESMO golpe." The French flag; DE NOVO!
shot({
  name: "franca", set: "interior", ...ROOM, a: C(16, 2), b: C(17, 0),
  cam(u) { const c = macCam(2)(u); c.pos[1] += shake(u + this.a, tMesmo, 0.02, 0.3); return c; },
  act(S, c) {
    const t = c.t;
    mac(S, c, { expr: t < tMesmo ? "sly" : "grin", arms: t < tMesmo ? "hips" : "cheer", armK: t * 6, swaps: [tFranca, tMesmo] });
    const kr = Math.round(clamp01((t - this.a) / 0.6) * 10) / 10;
    popF(S, this, c, "euroMap" + kr, 900, 700, (p) => fxMapaEuropa(p, kr), this.a, 760, 600, 0.5, { d: 1.0, dur: 0.01, rot: 0.04, until: tFranca });
    popF(S, this, c, "frFlag" + (Math.round(t * 8) % 40), 450, 320, (p) => fxFlagFR(p, t * 3), tFranca, 780, 600, 0.42, { d: 1.0, dur: 0.15 });
    popF(S, this, c, "deNovo", 760, 380, (p) => fxStamp2(p, "DE NOVO!", "", "#d42a2a", "#fbf6ea"), tMesmo, 540, 1400, 0.74, { d: 1.0, slam: true, dur: 0.16, rot: -0.06 });
  },
});
// ================================================================ 31. "Foi preso, julgado..." Behind bars.
shot({
  name: "preso", set: "interior", ...ROOM, a: C(17, 0), b: C(17, 2),
  cam: macClose,
  act(S, c) {
    const t = c.t;
    mac(S, c, { expr: t < tJulgado ? "nervous" : "shock", arms: "cross", swaps: [tPreso, tJulgado] });
    sweat(S, c, "swM", MAC.x, 1.5, MAC.z, 0.05);
    popF(S, this, c, "grades", 640, 900, (p) => fxGrades(p), tPreso, 540, 960, 1.06, { d: 0.6, slam: true, dur: 0.14 });
    popF(S, this, c, "julgR", 1000, 320, (p) => fxFaixa(p, "JULGADO", "#fbf6ea", "#1f3f7a"), tJulgado, 540, 1480, 0.62, { d: 0.55, dur: 0.15 });
  },
});
// ================================================================ 32. "e ABSOLVIDO." He laughs; ABSOLVIDO!
shot({
  name: "absolvido", set: "interior", ...ROOM, a: C(17, 2), b: C(18, 0),
  cam(u) { const c = macCam(1)(u); c.pos[1] += shake(u + this.a, tAbsolvido, 0.03, 0.3); return c; },
  act(S, c) {
    const t = c.t;
    mac(S, c, { expr: t < tAbsolvido ? "smile" : "laugh", arms: t < tAbsolvido ? "hips" : "cheer", armK: t * 7, swaps: [tAbsolvido] });
    popF(S, this, c, "absS", 760, 380, (p) => fxBigStamp(p, "ABSOLVIDO!", "#1f8f3a", "#fbf6ea"), tAbsolvido, 540, 1380, 0.82, { d: 1.0, slam: true, dur: 0.16, rot: -0.07 });
  },
});
// ================================================================ 33. "No fim, morreu na Venezuela..." Old, with the Venezuelan flag.
shot({
  name: "venezuela", set: "interior", ...ROOM, a: C(18, 0), b: C(18, 2),
  cam: macCam(),
  act(S, c) {
    const t = c.t;
    mac(S, c, { P: CAST.macV, expr: "smile", arms: "hips", swaps: [tVenezuela] });
    popF(S, this, c, "veFlag" + (Math.round(t * 8) % 40), 450, 320, (p) => fxFlagVE(p, t * 3), tVenezuela, 780, 560, 0.4, { d: 1.0, dur: 0.15 });
  },
});
// ================================================================ 34. "ganhando PENSÃO de herói." The medal; PENSÃO DE HERÓI.
shot({
  name: "pensao", set: "interior", ...ROOM, a: C(18, 2), b: C(19, 0),
  cam(u) { const c = macClose(u); c.pos[1] += shake(u + this.a, tPensao, 0.02, 0.3); return c; },
  act(S, c) {
    const t = c.t;
    mac(S, c, { P: CAST.macV, expr: t < tPensao ? "smile" : "proud", arms: "hips", swaps: [tPensao] });
    popF(S, this, c, "medal34", 260, 360, (p) => fxMedal(p), tPensao, 820, 1450, 0.2, { d: 0.75, dur: 0.15 });
    popF(S, this, c, "pensaoS", 760, 380, (p) => fxStamp2(p, "PENSÃO", "DE HERÓI", "#1f8f3a", "#fbf6ea"), tPensao + 0.1, 540, 330, 0.76, { d: 0.75, slam: true, dur: 0.16, rot: -0.06 });
  },
});
// ================================================================ 35. "E você: compraria um terreno em Poyais? Comenta aí." YOU with the Poyais dollar.
shot({
  name: "voce", set: "interior", ...ROOM, a: C(19, 0), b: DURATION,
  cam: voceCam(),
  act(S, c) {
    const t = c.t;
    buyers(S, c, ["smile", "neutral", "smile"], "cross");
    person(S, c, CAST.voce, { x: VOCE.x, y: 0, z: VOCE.z, expr: t < tCompraria ? "smile" : t < tComenta ? "confused" : "grin", arms: t < tCompraria ? "hips" : "shrug", swaps: [tCompraria, tComenta] });
    popF(S, this, c, "notaV2", 820, 420, (p) => fxNotaPoyais(p), tTerreno, 800, 1180, 0.36, { d: 1.2, dur: 0.15, rot: 0.08 });
    popF(S, this, c, "compraria", 700, 320, (p) => fxComment(p, "COMPRARIA?", "COMENTA AÍ"), tVoce19 + 0.1, 540, 330, 0.82, { dur: 0.16 });
  },
});

// ---------------- sound cues ----------------
export const CUES = {
  psiu: 0.1, inventou: tInventou, pais0: tPais0, vendeu: tVendeu, centenas: tCentenas, compraram: tCompraram, foram: tForam,
  londres: tLondres, y1821: t1821, general: tGeneral, veterano: tVeterano, guerras: tGuerras, principe3: tPrincipe3, poyais3: tPoyais3,
  central: tCentral, capital4: tCapital4, opera4: tOpera4, ouro: tOuro, guia: tGuia, vende: tVende, barata: tBarata, duzentas: tDuzentas,
  libras: tLibras, imprimir: tImprimir, dinheiro: tDinheiro, imagina: tImagina, voce8: tVoce8, economias: tEconomias, moeda: tMoeda,
  embarca: tEmbarca, paraiso: tParaiso, piora: tPiora, duzentos10: tDuzentos10, oceano: tOceano, chegam: tChegam, capital11: tCapital11,
  opera11: tOpera11, mato: tMato, nunca: tNunca, casa: tCasa, comida: tComida, malaria: tMalaria, febre: tFebre, metade: tMetade,
  principe16: tPrincipe16, europa: tEuropa, franca: tFranca, mesmo: tMesmo, preso: tPreso, julgado: tJulgado, absolvido: tAbsolvido,
  venezuela: tVenezuela, pensao: tPensao, voce19: tVoce19, compraria: tCompraria, comenta: tComenta,
  cuts: SHOTS.map((s) => s.a), sets: SHOTS.map((s) => s.set), names: SHOTS.map((s) => s.name), lights: SHOTS.map((s) => s.light),
  starts: Object.fromEntries(SHOTS.map((s) => [s.name, s.a])),
};

// ---------------- timeline helpers ----------------
for (const s of SHOTS) { s.fa = Math.round(s.a * FPS); s.fb = Math.min(TOTAL, Math.round(s.b * FPS)); s.dur = s.b - s.a; }
SHOTS[SHOTS.length - 1].fb = TOTAL;
SHOTS.forEach((s, i) => { if (i > 0 && s.xf === undefined && SHOTS[i - 1].set !== s.set) s.xf = 3; });
export const FLASH_AT = tPais0;
export const shotAt = (f) => SHOTS.find((s) => f >= s.fa && f < s.fb) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f) => {
  const s = shotAt(f), i = SHOTS.indexOf(s);
  if (s.xf && i > 0 && f < s.fa + s.xf) return [{ shot: SHOTS[i - 1], alpha: 1 }, { shot: s, alpha: (f - s.fa + 1) / (s.xf + 1) }];
  return [{ shot: s, alpha: 1 }];
};
/** short white flashes: PAÍS, SÓ MATO, NUNCA EXISTIU, ABSOLVIDO */
const FLASHES = [[tPais0 + 0.02, 0.3], [tMato + 0.02, 0.3], [tNunca + 0.02, 0.3], [tAbsolvido + 0.02, 0.25]];
export const flashAt = (f) => { let v = 0; for (const [t0, a] of FLASHES) { const d = f - Math.round(t0 * FPS); if (d >= 0 && d < 4) v = Math.max(v, a * [1, 0.58, 0.29, 0.11][d]); } return v; };
export { V, LINES, W, keyCam, inFront };
