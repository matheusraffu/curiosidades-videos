// Shot plan for "Você caiu numa fake news de 1938" (A Guerra dos Mundos), timed to timing.js (narration 64.9 s, 16 lines).
// Lines: 0 hook (you + the phone, FAKE NEWS on the 1938 front page), 1 the story everyone tells (the radio, the family, the
// Martians), 2 Sunday Oct 30 1938, Halloween eve, 3 a young Orson Welles tells The War of the Worlds as news, 4 BREAKING,
// 5 imagine YOU in the dark, 6 the papers: PANIC, 7 but there's a detail, 8 the survey that night, 9 almost nobody listening,
// 10 panic stories never confirmed, 11 why exaggerate, 12 radio took their advertisers / call it dangerous, 13 the fake news
// was the news, 14 you believed it, 15 or did you know? comment.
// Every reaction lands 2 frames before its word; cameras glide on smootherstep keys; cuts between places dissolve (3 frames).
import * as THREE from "three";
import { DURATION, PHRASES } from "./timing.js";
import { fxRadio, fxMic, fxOnAir, fxTripod, fxChart, fxComment, fxNewsS, fxMagnifier, fxPumpkin, fxPhoneNews, fxName, fxShh, fxBigStamp, fxStamp2,
  fxTitle, fxSpark, fxQ, fxCal, fxYear, fxRibbon, fxSweat, fxSheet, fxKnock, fxBill, fxCheck } from "./src/toonx.js";
import { lidAt } from "./cast.js";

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
const rnd = (i, s = 1) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------------- narration lookup ----------------
const LINES = [];
for (const p of PHRASES) { const L = (LINES[p.line] ??= { a: p.a, b: p.b, words: [] }); L.b = p.b; L.words.push(...p.words); }
const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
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
/** a point moved from P toward the camera of shot s by d metres (props held in front of a body card) */
const near = (s, u, P, d) => { const c = s.cam(u), p = V(P), cp = V(c.pos).sub(p).normalize(); return p.add(cp.multiplyScalar(d)); };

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
const popAt = (S, c, key, cw, ch, draw, t0, P, w, h, o = {}) => {
  const k = (c.t - t0) / (o.dur ?? 0.16);
  if (k < 0 || (o.until !== undefined && c.t > o.until)) return;
  const sc = o.slam ? 1 + 0.9 * (1 - easeOut(k)) : 0.4 + 0.6 * easeOut(k) + 0.12 * Math.sin(clamp01(k) * Math.PI);
  S.cast.fx({ key, cw, ch, draw, x: P[0], y: P[1], z: P[2], w: w * sc, h: h * sc, rot: o.rot ?? 0, kind: o.kind, face: o.face });
};
const flat = (S, key, cw, ch, draw, x, y, z, w, h, rot = 0) => S.cast.fx({ key, cw, ch, draw, x, y, z, w, h, flat: true, rot, kind: "lit" });
const spark = (S, c, t0, P, size = 0.3) => { const k = (c.t - t0) / 0.55; if (k > 0 && k < 1) S.cast.fx({ key: "spark" + Math.round(k * 14), cw: 200, ch: 200, draw: (p) => fxSpark(p, Math.sin(k * Math.PI)), x: P[0], y: P[1], z: P[2], w: size, h: size }); };

// ---------------- props ----------------
const RADIO = (S, key, x, y, z, w = 0.46, on = 1, t = 0, o = {}) => S.cast.fx({ key: key + (on > 0 ? "on" + (Math.round(t * 12) % 10) : "off"), cw: 440, ch: 480, draw: (p) => fxRadio(p, on, t), x, y, z, w, h: w * 1.09, face: o.face ?? "yaw", kind: "lit" });
const room = (S) => { S.rope.visible = false; S.lid.rotation.x = 0; S.door.leaf.rotation.y = 0; S.ped.visible = false; };
const RT = { x: -37.8, y: 1.05, z: -1.78 }; // the radio on the table of the living room (Louvre set, x -40)

// ---------------- cast ----------------
const VOCE = { o: { jacket: "#3a8fd8", pants: "#2a3a5a", boots: "#2a2a30", hat: "hair", hair: "#2b1d16", skin: "#d9a07c", buttons: "#3a8fd8" }, seed: 241 };
const DAD = { o: { jacket: "#5a4a3a", pants: "#3a3630", boots: "#1e1e22", hat: "hair", hair: "#3a2a1e", skin: "#f0c9a4", tie: "#2f55a0", moustache: "#3a2a1e", buttons: "#d9d4cc" }, seed: 243 };
const MOM = { o: { jacket: "#8a3a5a", dress: "#8a3a5a", pants: "#2e2c34", boots: "#3a2a24", hat: "hair", hair: "#c98a4a", skin: "#f0c9a4", buttons: "#f4efe2" }, seed: 245 };
const KID = { o: { jacket: "#2fa35a", pants: "#3a4a5a", boots: "#2a2a30", hat: "hair", hair: "#c98a4a", skin: "#f0c9a4", buttons: "#f4efe2", build: "kid" }, seed: 247 };
const WELLES = { o: { jacket: "#2a2a30", pants: "#2a2a30", boots: "#141418", hat: "hair", hair: "#1e1410", skin: "#f0c9a4", tie: "#a8242c", buttons: "#d9d4cc" }, seed: 251 };
const OPER = { o: { jacket: "#3a5a8a", dress: "#3a5a8a", pants: "#2e2c34", boots: "#3a2a24", hat: "hair", hair: "#2b1d16", skin: "#e2ad86", buttons: "#f4efe2" }, seed: 253 };
const EDITOR = { o: { jacket: "#e8e2d4", pants: "#3a3630", boots: "#1e1e22", hat: "hair", hair: "#8a8a90", skin: "#e9c09c", tie: "#8a2a2a", moustache: "#8a8a90", buttons: "#3a3630", build: "stout" }, seed: 255 };
const INSP = { o: { jacket: "#4a4640", pants: "#3a3630", boots: "#1e1e22", hat: "bowler", hatCol: "#2b2731", hair: "#3a2a20", skin: "#f0c9a4", moustache: "#3a2a20", tie: "#8a2a2a", build: "stout", buttons: "#d9d4cc" }, seed: 111 };
export const CAST = { VOCE, WELLES };

export const SHOTS = [];
const shot = (o) => { o.id = SHOTS.length + 1; SHOTS.push(o); return o; };
const deskCam = (keys) => (u) => keyCam(keys, u);
const VP = [-40.0, 0, -0.9]; // "you", in the living room

// ================================================================ 0. HOOK: you, the phone; FAKE NEWS on the 1938 front page
const tVoce0 = W(0, "você"), tFake = R(0, "fake"), t1938a = R(0, "1938");
shot({
  name: "hookA", set: "louvre", light: "roomW", a: 0, b: tVoce0 - 0.14, sun: { az: 150, el: 35 },
  cam: (u) => keyCam([{ t: 0, pos: [VP[0] + 0.08, 1.5, VP[2] + 1.95], look: [VP[0], 1.4, VP[2]], fov: 40, roll: -0.04 }, { t: 1.1, pos: [VP[0] + 0.07, 1.5, VP[2] + 1.75], look: [VP[0], 1.41, VP[2]], fov: 39 }], u),
  dof: () => ({ cInf: 2.4, focus: [VP[0], 1.4, VP[2]] }),
  act(S, c) {
    room(S);
    person(S, c, VOCE, { x: VP[0], y: 0, z: VP[2], expr: "shock", arms: "whisperL", lid: 0 });
    const P = near(this, c.u, [VP[0] + 0.05, 0.86, VP[2]], 0.25);
    S.cast.fx({ key: "phoneNews", cw: 220, ch: 380, draw: (p) => fxPhoneNews(p), x: P.x, y: P.y, z: P.z, w: 0.3, h: 0.52, rot: -0.08, kind: "lit" });
    pop(S, this, c, "psiuA", 500, 300, (p) => fxShh(p), 0.12, 1.2, 0.3, 0.18, 0.08, 0.36, { dur: 0.14 });
  },
});
shot({
  name: "hookB", set: "mesa", light: "room", a: tVoce0 - 0.14, b: C(1, 0), sun: { az: 140, el: 60 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0.02, 1.3, 0.3], look: [0, 0, -0.05], fov: 44 }, { t: 0.35, pos: [0.04, 1.75, 0.5], look: [0, 0, -0.05], fov: 46 }, { t: 3.5, pos: [0.02, 1.6, 0.42], look: [0, 0, -0.05], fov: 45 }], u); const sk = shake(u + this.a, tFake + 0.1, 0.03, 0.3); c.pos[1] += sk; return c; },
  dof: () => ({ cInf: 0.8, focus: [0, 0, 0] }),
  act(S, c) {
    flat(S, "news4", 720, 960, (p) => fxNewsS(p, 4), 0, 0.012, 0, 0.86, 1.15, 0.04);
    pop(S, this, c, "fakeStamp", 760, 380, (p) => fxBigStamp(p, "FAKE NEWS", "#d42a2a", "#fbf6ea"), tFake, 1.1, 0.48, 0.24, 0, 0.05, { slam: true, dur: 0.16, rot: -0.14 });
    pop(S, this, c, "y1938", 600, 300, (p) => fxYear(p, 1938), t1938a, 1.2, 0.36, 0.18, 0, 0.36, { dur: 0.14 });
  },
});

// ================================================================ 1. you've heard this one: a radio show made the USA panic over Martians
const tOuviu = R(1, "ouviu"), tRadio1 = R(1, "rádio"), tPanico1 = R(1, "pânico"), tMarc1 = R(1, "marcianos");
shot({
  name: "radio", set: "louvre", light: "roomW", a: C(1, 0), b: C(1, 1) + 0.3, sun: { az: 150, el: 35 },
  cam: (u) => keyCam([{ t: 0, pos: [RT.x - 0.3, 1.25, RT.z + 1.35], look: [RT.x, 1.05, RT.z], fov: 42 }, { t: 1.6, pos: [RT.x - 0.25, 1.22, RT.z + 1.15], look: [RT.x, 1.05, RT.z], fov: 41 }], u),
  dof: () => ({ cInf: 1.6, focus: [RT.x, 1.05, RT.z] }),
  act(S, c) { room(S); RADIO(S, "radioA", RT.x, RT.y, RT.z, 0.46, 1, c.t); },
});
shot({
  name: "familia", set: "louvre", light: "roomW", a: C(1, 1) + 0.3, b: C(1, 2), sun: { az: 150, el: 35 },
  cam: (u) => keyCam([{ t: 0, pos: [-39.85, 1.45, 2.2], look: [-38.95, 1.12, -1.3], fov: 50 }, { t: 3, pos: [-39.75, 1.45, 1.8], look: [-38.95, 1.13, -1.3], fov: 48 }], u),
  dof: () => ({ cInf: 1.2, focus: [-38.7, 1.1, -1.2] }),
  act(S, c) {
    const t = c.t, sh = t > tPanico1;
    room(S);
    RADIO(S, "radioB", RT.x, RT.y, RT.z, 0.46, 1, t);
    person(S, c, DAD, { x: -38.75, y: 0, z: -1.0, expr: sh ? "shock" : "neutral", arms: sh ? "cheer" : undefined, swaps: [tPanico1] });
    person(S, c, MOM, { x: -39.5, y: 0, z: -1.3, expr: sh ? "shock" : "smile", swaps: [tPanico1 + 0.05] });
    person(S, c, KID, { x: -39.1, y: 0, z: -0.35, expr: sh ? "shout" : "smile", swaps: [tPanico1 + 0.1] });
    if (sh) { const ks = (t - tPanico1) / 0.8; if (ks < 1) S.cast.fx({ key: "sweatF", cw: 120, ch: 180, draw: (p) => fxSweat(p), x: -38.5, y: 1.75 - 0.15 * ks, z: -0.9, w: 0.07, h: 0.1 }); }
  },
});
shot({
  name: "marcianos", set: "paris", light: "parisG", a: C(1, 2), b: C(2, 0), sun: { az: 150, el: 10 },
  cam: (u) => keyCam([{ t: 0, pos: [0.5, 1.6, 150], look: [0.5, 9, 190], fov: 52 }, { t: 2.4, pos: [0.4, 1.55, 152], look: [0.5, 11, 190], fov: 50 }], u),
  dof: () => ({ cInf: 0.6, focus: [0, 10, 190] }),
  act(S, c) {
    const t = c.t, k = easeOut((t - C(1, 2)) / 1.6), ray = clamp01((t - tMarc1) / 0.3) * (0.7 + 0.3 * Math.sin(t * 30));
    S.cast.fx({ key: "tripod" + Math.round(ray * 6), cw: 600, ch: 900, draw: (p) => fxTripod(p, ray), x: 0.5, y: lerp(-2, 9.5, k), z: 196, w: 13, h: 19.5, face: "yaw" });
  },
});

// ================================================================ 2. Sunday, October 30, 1938. Halloween eve
const tDom = R(2, "domingo"), t1938b = R(2, "1938"), tHall = R(2, "halloween");
shot({
  name: "domingo", set: "paris", light: "parisG", a: C(2, 0), b: C(3, 0), sun: { az: 160, el: 9 },
  cam: (u) => keyCam([{ t: 0, pos: [6.2, 0.75, 118.5], look: [7.0, 0.65, 121.5], fov: 46 }, { t: 4.5, pos: [6.3, 0.75, 119.1], look: [7.0, 0.65, 121.5], fov: 44 }], u),
  dof: () => ({ cInf: 1.4, focus: [6.9, 0.6, 121.3] }),
  act(S, c) {
    const t = c.t, lit = t > tHall ? 1 : 0;
    pop(S, this, c, "calO", 400, 460, (p) => fxCal(p, "OUTUBRO 1938", "30", "DOMINGO"), tDom, 1.5, 0.42, 0.48, -0.12, 0.32, { dur: 0.15 });
    S.cast.fx({ key: "pumpkin" + lit, cw: 360, ch: 340, draw: (p) => fxPumpkin(p, lit), x: 6.9, y: 0.16 + 0.2, z: 121.3, w: 0.42, h: 0.4, face: "yaw", kind: lit ? undefined : "lit" });
    spark(S, c, tHall + 0.05, [6.95, 0.6, 121.2], 0.3);
  },
});

// ================================================================ 3. on an American radio, a young Orson Welles tells The War of the Worlds as if it were the news
const tAmer = R(3, "americana"), tWelles = R(3, "welles"), tGuerra = R(3, "guerra"), tNotic = R(3, "noticiário");
const WP = [-1.55, 0, 0.35];
const studio = (S, c) => {
  S.cast.fx({ key: "onair" + (Math.round(c.t * 3) % 2), cw: 600, ch: 200, draw: (p) => fxOnAir(p, Math.round(c.t * 3) % 2 === 0 ? 1 : 0.85), x: -1.6, y: 3.2, z: -5.85, w: 1.2, h: 0.4, face: 0 });
};
shot({
  name: "estudio", set: "salao", light: "roomW", a: C(3, 0), b: C(3, 1) + 1.0, sun: { az: 40, el: 45 },
  cam: (u) => keyCam([{ t: 0, pos: [-0.6, 2.2, 3.8], look: [-1.5, 1.7, -2.0], fov: 52 }, { t: 2.2, pos: [-0.75, 1.9, 3.3], look: [-1.5, 1.65, -2.0], fov: 50 }], u),
  dof: () => ({ cInf: 0.8, focus: [-1.5, 1.4, 0.3] }),
  act(S, c) {
    const t = c.t;
    studio(S, c);
    person(S, c, WELLES, { x: WP[0], y: 0, z: WP[2], expr: "smile", arms: "hips" });
    S.cast.fx({ key: "mic", cw: 260, ch: 620, draw: (p) => fxMic(p), x: WP[0] + 0.32, y: 0.72, z: WP[2] + 0.4, w: 0.3, h: 0.72, face: "yaw", kind: "lit" });
    pop(S, this, c, "titleUS", 900, 300, (p) => fxTitle(p, "RÁDIO", "ESTADOS UNIDOS"), tAmer - 0.4, 2.4, 1.0, 0.33, 0, 0.75, { dur: 0.16, until: tWelles - 0.2 });
  },
});
shot({
  name: "welles", set: "salao", light: "roomW", a: C(3, 1) + 1.0, b: C(4, 0), sun: { az: 40, el: 45 },
  cam: (u) => keyCam([{ t: 0, pos: [WP[0] + 0.25, 1.52, WP[2] + 1.9], look: [WP[0] + 0.1, 1.45, WP[2]], fov: 42 }, { t: 3, pos: [WP[0] + 0.2, 1.52, WP[2] + 1.65], look: [WP[0] + 0.1, 1.46, WP[2]], fov: 41 }], u),
  dof: () => ({ cInf: 2.0, focus: [WP[0], 1.4, WP[2]] }),
  act(S, c) {
    const t = c.t, drama = t > tNotic - 0.2;
    studio(S, c);
    person(S, c, WELLES, { x: WP[0], y: 0, z: WP[2], expr: drama ? "shout" : "sly", arms: drama ? "pointL" : "hips", pointAng: 0.3, swaps: [tNotic - 0.2] });
    const M = near(this, c.u, [WP[0] + 0.28, 0.98, WP[2]], 0.3);
    S.cast.fx({ key: "mic", cw: 260, ch: 620, draw: (p) => fxMic(p), x: M.x, y: M.y, z: M.z, w: 0.26, h: 0.62, kind: "lit" });
    pop(S, this, c, "nameW", 900, 240, (p) => fxName(p, "ORSON WELLES", "e A Guerra dos Mundos"), tWelles - 0.25, 1.0, 0.39, 0.104, 0, 0.21, { dur: 0.15 });
  },
});

// ================================================================ 4. BREAKING: the Martians have landed!
const tPlantao = R(4, "plantão"), tChegaram = R(4, "chegaram");
shot({
  name: "plantao", set: "louvre", light: "cell", a: C(4, 0), b: C(5, 0), sun: { az: 150, el: 35 },
  cam(u) { const c = keyCam([{ t: 0, pos: [RT.x - 0.2, 1.15, RT.z + 1.2], look: [RT.x, 1.05, RT.z], fov: 44 }, { t: 2.4, pos: [RT.x - 0.15, 1.12, RT.z + 0.85], look: [RT.x, 1.05, RT.z], fov: 42 }], u); const sk = shake(u + this.a, tChegaram + 0.05, 0.03, 0.3); c.pos[1] += sk; return c; },
  dof: () => ({ cInf: 1.6, focus: [RT.x, 1.05, RT.z] }),
  act(S, c) {
    const t = c.t;
    room(S);
    RADIO(S, "radioP", RT.x, RT.y, RT.z, 0.46, 1, t * 2);
    pop(S, this, c, "plantao", 1000, 320, (p) => fxRibbon(p, "PLANTÃO!", "#e8302c", "#ffffff"), tPlantao, 1.2, 0.46, 0.147, 0, 0.32, { dur: 0.15 }); // the frame is 0.52 m wide here
    // 0.6 m: in front of the radio (at 1.2 m it hid behind it); 0.22 m fits the 0.27 m-wide frame at that distance
    pop(S, this, c, "marcPop", 760, 380, (p) => fxBigStamp(p, "MARCIANOS!", "#e8302c", "#fbf6ea"), tChegaram, 0.6, 0.22, 0.11, 0, 0.0, { slam: true, dur: 0.16, rot: -0.08 });
  },
});

// ================================================================ 5. imagine YOU at home, hearing this in the dark
const tImag = R(5, "imagina"), tEscuro = R(5, "escuro");
shot({
  name: "imagina", set: "louvre", light: "cell", a: C(5, 0), b: C(6, 0), sun: { az: 150, el: 35 },
  cam: (u) => keyCam([{ t: 0, pos: [-38.95, 1.35, 1.25], look: [-38.25, 1.0, -1.6], fov: 50 }, { t: 3, pos: [-38.85, 1.3, 0.8], look: [-38.15, 1.0, -1.7], fov: 48 }], u),
  dof: () => ({ cInf: 1.4, focus: [RT.x, 1.05, RT.z] }),
  act(S, c) {
    const t = c.t, dark = clamp01((t - tEscuro) / 0.4);
    room(S);
    RADIO(S, "radioI", RT.x, RT.y, RT.z, 0.46, 1, t);
    person(S, c, VOCE, { x: -38.5, y: 0, z: -0.55, mode: "sit", expr: dark > 0 ? "nervous" : "neutral", look: 0.6, swaps: [tEscuro] });
    pop(S, this, c, "voceTag", 900, 240, (p) => fxName(p, "VOCÊ", "em casa, no escuro"), tImag + 0.1, 1.0, 0.36, 0.096, 0, 0.22, { dur: 0.15 });
    if (dark > 0) { const P = inFront(this, c.u, 0.5, 0, 0); S.cast.fx({ key: "dark", cw: 64, ch: 64, draw: (p) => { p.g.fillStyle = "rgba(10,12,30,1)"; p.g.fillRect(0, 0, 64, 64); }, x: P.x, y: P.y, z: P.z, w: 2, h: 3, kind: "soft", opacity: 0.45 * dark }); }
  },
});

// ================================================================ 6. the next day the papers say: the country panicked!
const tJornais = R(6, "jornais"), tCapa = R(6, "capa"), tPanico2 = R(6, "pânico");
shot({
  name: "jornais", set: "mesa", light: "room", a: C(6, 0), b: C(6, 2), sun: { az: 140, el: 60 },
  cam: deskCam([{ t: 0, pos: [0.04, 1.85, 0.5], look: [0, 0, -0.05], fov: 46 }, { t: 2.4, pos: [0.02, 1.65, 0.42], look: [0, 0, -0.05], fov: 45 }]),
  dof: () => ({ cInf: 0.8, focus: [0, 0, 0] }),
  act(S, c) {
    const t = c.t;
    [[4, tJornais - 0.1, [-0.14, -0.06], 0.1], [5, tCapa, [0.12, 0.05], -0.08]].forEach(([i, t0, P, r], j) => {
      if (t < t0) return; const k = easeOut((t - t0) / 0.28);
      flat(S, "newsJ" + i, 720, 960, (p) => fxNewsS(p, i), lerp(P[0] + (j ? 0.9 : -0.9), P[0], k), 0.012 + j * 0.004 + (1 - k) * 0.6, lerp(P[1] - 0.5, P[1], k), 0.84, 1.12, r + (1 - k) * 2.4);
    });
  },
});
shot({
  name: "panico", set: "paris", light: "paris", a: C(6, 2), b: C(7, 0), sun: { az: 150, el: 35 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0, 1.5, 145.6], look: [0, 1.5, 150.5], fov: 48 }, { t: 1.4, pos: [0, 1.5, 146.1], look: [0, 1.5, 150.5], fov: 47 }], u); const sk = shake(u + this.a, tPanico2 + 0.05, 0.04, 0.3); c.pos[1] += sk; return c; },
  dof: () => ({ cInf: 1.2, focus: [0, 1.4, 150] }),
  act(S, c) {
    const t = c.t;
    [[DAD, -0.9, 150.3], [MOM, 0.85, 150.6], [KID, 0.05, 149.7], [INSP, -1.9, 151.4], [OPER, 1.85, 151.3]].forEach(([P, x, z], i) => {
      const run = Math.sin(t * 9 + i) * 0.04;
      person(S, c, P, { x: x + run, y: 0.01, z, expr: i % 2 ? "shock" : "shout", arms: "cheer", armK: t * 9 + i });
    });
    pop(S, this, c, "panicStamp", 760, 380, (p) => fxBigStamp(p, "PÂNICO!"), tPanico2, 2.0, 0.8, 0.4, 0, 0.55, { slam: true, dur: 0.16, rot: -0.08 }); // frame 0.98 m wide at 2 m
  },
});

// ================================================================ 7. but there's a detail
const tDetalhe = R(7, "detalhe");
shot({
  name: "detalhe", set: "salao", light: "roomW", a: C(7, 0), b: C(8, 0), sun: { az: 40, el: 45 },
  cam: (u) => keyCam([{ t: 0, pos: [-2.55, 1.52, 0.4], look: [-2.75, 1.48, -1.55], fov: 40 }, { t: 1.4, pos: [-2.6, 1.52, 0.1], look: [-2.75, 1.49, -1.55], fov: 39 }], u),
  dof: () => ({ cInf: 2.0, focus: [-2.75, 1.45, -1.55] }),
  act(S, c) {
    const t = c.t;
    person(S, c, INSP, { x: -2.75, y: 0, z: -1.55, expr: t < tDetalhe ? "suspicious" : "sly", arms: "raiseL", swaps: [tDetalhe] });
    const M = near(this, c.u, [-3.15, 1.4, -1.55], 0.2);
    S.cast.fx({ key: "magHeld", cw: 300, ch: 300, draw: (p) => fxMagnifier(p), x: M.x, y: M.y, z: M.z, w: 0.34, h: 0.34, rot: 0.2, kind: "lit" });
    spark(S, c, tDetalhe + 0.05, [-2.5, 1.95, -1.4], 0.26);
  },
});

// ================================================================ 8. that same night a survey asked what people were listening to
const tNoite = R(8, "noite"), tPesq = R(8, "pesquisa"), tOuvindo = R(8, "ouvindo");
shot({
  name: "pesquisa", set: "salao", light: "roomW", a: C(8, 0), b: C(9, 0), sun: { az: 40, el: 45 },
  cam: (u) => keyCam([{ t: 0, pos: [4.75, 1.5, -1.4], look: [6.15, 1.35, -4.0], fov: 46 }, { t: 3.5, pos: [4.95, 1.5, -1.85], look: [6.15, 1.36, -4.0], fov: 44 }], u),
  dof: () => ({ cInf: 1.6, focus: [6.0, 1.35, -3.9] }),
  act(S, c) {
    const t = c.t;
    person(S, c, OPER, { x: 5.95, y: 0, z: -3.75, expr: t < tOuvindo ? "smile" : "suspicious", arms: "whisperL", swaps: [tOuvindo] });
    const M = near(this, c.u, [5.45, 1.05, -3.75], 0.2);
    S.cast.fx({ key: "sheetP", cw: 720, ch: 980, draw: (p) => fxSheet(p), x: M.x, y: M.y, z: M.z, w: 0.26, h: 0.35, rot: -0.12, kind: "lit" });
    if (t > tPesq) pop(S, this, c, "qPesq", 220, 320, (p) => fxQ(p, "#f4cf3a"), tOuvindo, 1.6, 0.26, 0.38, 0.18, 0.42, { dur: 0.14 });
    if (Math.floor(t * 4) % 2 === 0 && t > tPesq - 0.3) S.cast.fx({ key: "ring", cw: 300, ch: 300, draw: (p) => fxKnock(p, (t * 2) % 1), x: 6.45, y: 1.6, z: -4.3, w: 0.3, h: 0.3 });
  },
});

// ================================================================ 9. result? almost nobody was listening
const tResult = R(9, "resultado"), tNinguem = R(9, "ninguém");
shot({
  name: "resultado", set: "mesa", light: "room", a: C(9, 0), b: C(10, 0), sun: { az: 140, el: 60 },
  cam: deskCam([{ t: 0, pos: [0.0, 1.55, 0.36], look: [0, 0, -0.02], fov: 46 }, { t: 3, pos: [0.02, 1.4, 0.32], look: [0, 0, -0.02], fov: 45 }]),
  dof: () => ({ cInf: 0.8, focus: [0, 0, 0] }),
  act(S, c) {
    const k = clamp01((c.t - (tResult + 0.1)) / (tNinguem + 0.4 - tResult));
    flat(S, "chart" + Math.round(k * 20), 700, 600, (p) => fxChart(p, k), 0, 0.012, -0.05, 0.64, 0.55, 0.02); // smaller and higher: the caption (1450) goes under the labels
  },
});

// ================================================================ 10. and most panic stories were never confirmed
const tMaioria = R(10, "maioria"), tConf = R(10, "confirmada");
shot({
  name: "confirmada", set: "mesa", light: "room", a: C(10, 0), b: C(11, 0), sun: { az: 140, el: 60 },
  cam: deskCam([{ t: 0, pos: [0.04, 1.8, 0.48], look: [0, 0, -0.05], fov: 46 }, { t: 3, pos: [0.02, 1.6, 0.4], look: [0, 0, -0.05], fov: 45 }]),
  dof: () => ({ cInf: 0.8, focus: [0, 0, 0] }),
  act(S, c) {
    flat(S, "newsJ5", 720, 960, (p) => fxNewsS(p, 5), 0, 0.012, 0, 0.86, 1.15, -0.04);
    // under the headline (it stays readable), on a paper backing, inside the 0.56 m-wide frame; caption at 1450 below it
    pop(S, this, c, "naoConf", 760, 380, (p) => fxStamp2(p, "NÃO", "CONFIRMADO", "#d42a2a", "#fbf6ea"), tConf - 0.1, 1.2, 0.4, 0.2, 0, -0.105, { slam: true, dur: 0.16, rot: -0.14 });
  },
});

// ================================================================ 11. so why did the papers exaggerate?
const tExag = R(11, "exageraram");
const EDP = [1.55, 0, -0.15];
shot({
  name: "exageraram", set: "salao", light: "roomW", a: C(11, 0), b: C(12, 0), sun: { az: 40, el: 45 },
  cam: (u) => keyCam([{ t: 0, pos: [EDP[0] - 0.3, 1.52, EDP[2] + 1.95], look: [EDP[0], 1.45, EDP[2]], fov: 42 }, { t: 2, pos: [EDP[0] - 0.25, 1.52, EDP[2] + 1.7], look: [EDP[0], 1.46, EDP[2]], fov: 41 }], u),
  dof: () => ({ cInf: 2.0, focus: [EDP[0], 1.4, EDP[2]] }),
  act(S, c) {
    const t = c.t;
    person(S, c, EDITOR, { x: EDP[0], y: 0, z: EDP[2], expr: t < tExag ? "neutral" : "nervous", arms: "cross", swaps: [tExag] });
    pop(S, this, c, "nameEd", 900, 240, (p) => fxName(p, "OS JORNAIS", "o dono do jornal"), C(11, 0) + 0.2, 1.0, 0.36, 0.096, 0, 0.21, { dur: 0.15 });
    pop(S, this, c, "qEx", 220, 320, (p) => fxQ(p, "#f4cf3a"), tExag + 0.2, 1.0, 0.16, 0.24, 0.2, 0.3, { dur: 0.14 });
  },
});

// ================================================================ 12. radio was taking their advertisers; the perfect chance to call radio dangerous
const tRoub = R(12, "roubando"), tAnunc = R(12, "anunciantes"), tChance = R(12, "chance"), tPerigoso = R(12, "perigoso");
shot({
  name: "anunciantes", set: "mesa", light: "room", a: C(12, 0), b: C(12, 1), sun: { az: 140, el: 60 },
  cam: deskCam([{ t: 0, pos: [0.0, 1.75, 0.45], look: [0, 0, -0.02], fov: 48 }, { t: 3, pos: [0.02, 1.6, 0.4], look: [0, 0, -0.02], fov: 47 }]),
  dof: () => ({ cInf: 0.8, focus: [0, 0, 0] }),
  act(S, c) {
    const t = c.t;
    flat(S, "newsSmall", 720, 960, (p) => fxNewsS(p, 4), -0.19, 0.012, 0.05, 0.33, 0.44, 0.1); // both inside the ±0.39 m frame
    flat(S, "radioDesk", 440, 480, (p) => fxRadio(p, 1, 0), 0.2, 0.014, -0.05, 0.32, 0.35, -0.06);
    for (let i = 0; i < 10; i++) {
      const t0 = tRoub - 0.2 + i * 0.16, k = (t - t0) / 0.7; if (k < 0) continue;
      const kk = easeOut(Math.min(1, k)), x = lerp(-0.19, 0.17 + 0.05 * (i % 3), kk), y = 0.03 + 0.25 * Math.sin(Math.PI * Math.min(1, k)) + i * 0.002, z = lerp(0.05, -0.1 + 0.04 * (i % 4), kk);
      flat(S, "bill" + (i % 3), 300, 150, (p) => fxBill(p), x, y, z, 0.15, 0.075, i * 0.7 + kk * 2);
    }
  },
});
shot({
  name: "perigoso", set: "salao", light: "roomW", a: C(12, 1), b: C(13, 0), sun: { az: 40, el: 45 },
  cam: (u) => keyCam([{ t: 0, pos: [EDP[0] - 0.25, 1.52, EDP[2] + 1.8], look: [EDP[0], 1.45, EDP[2]], fov: 42 }, { t: 3, pos: [EDP[0] - 0.2, 1.52, EDP[2] + 1.55], look: [EDP[0], 1.46, EDP[2]], fov: 41 }], u),
  dof: () => ({ cInf: 2.0, focus: [EDP[0], 1.4, EDP[2]] }),
  act(S, c) {
    const t = c.t;
    person(S, c, EDITOR, { x: EDP[0], y: 0, z: EDP[2], expr: t < tChance ? "sly" : "grin", arms: "pointL", pointAng: 0.2, swaps: [tChance] });
    const P = near(this, c.u, [EDP[0] + 0.45, 1.1, EDP[2]], 0.25);
    RADIO(S, "radioEd", P.x, P.y, P.z, 0.34, 0, 0, { face: undefined });
    // above his head and inside the 0.55 m-wide frame (it ran off the bottom-right corner); the caption sits under it (560)
    pop(S, this, c, "perigo", 760, 380, (p) => fxBigStamp(p, "PERIGO!"), tPerigoso, 1.3, 0.4, 0.2, 0, 0.355, { slam: true, dur: 0.16, rot: -0.12 });
  },
});

// ================================================================ 13. the fake news wasn't the radio show... it was the news about it
const tSeja = R(13, "seja"), tProg = R(13, "programa"), tNoticia = R(13, "notícia");
shot({
  name: "ouseja", set: "louvre", light: "roomW", a: C(13, 0), b: C(13, 2), sun: { az: 150, el: 35 },
  cam: (u) => keyCam([{ t: 0, pos: [RT.x - 0.25, 1.2, RT.z + 1.2], look: [RT.x, 1.05, RT.z], fov: 44 }, { t: 3, pos: [RT.x - 0.2, 1.18, RT.z + 0.95], look: [RT.x, 1.05, RT.z], fov: 42 }], u),
  dof: () => ({ cInf: 1.6, focus: [RT.x, 1.05, RT.z] }),
  act(S, c) {
    room(S);
    RADIO(S, "radioO", RT.x, RT.y, RT.z, 0.46, 1, c.t);
    pop(S, this, c, "check", 300, 300, (p) => fxCheck(p), tProg, 1.0, 0.22, 0.22, 0.17, 0.25, { dur: 0.15 });
  },
});
shot({
  name: "noticia", set: "mesa", light: "room", a: C(13, 2), b: C(14, 0), sun: { az: 140, el: 60 },
  cam(u) { const c = keyCam([{ t: 0, pos: [0.04, 1.6, 0.42], look: [0, 0, -0.05], fov: 46 }, { t: 2, pos: [0.02, 1.45, 0.36], look: [0, 0, -0.05], fov: 45 }], u); const sk = shake(u + this.a, tNoticia + 0.1, 0.03, 0.3); c.pos[1] += sk; return c; },
  dof: () => ({ cInf: 0.8, focus: [0, 0, 0] }),
  act(S, c) {
    flat(S, "news4b", 720, 960, (p) => fxNewsS(p, 4), 0, 0.012, 0, 0.86, 1.15, 0.03);
    pop(S, this, c, "fakeStamp2", 760, 380, (p) => fxBigStamp(p, "FAKE NEWS", "#d42a2a", "#fbf6ea"), tNoticia, 1.0, 0.44, 0.22, 0, 0.0, { slam: true, dur: 0.16, rot: -0.14 });
  },
});

// ================================================================ 14. and YOU believed it until today / 15. or did you know? comment
const tVoce14 = R(14, "você"), tHoje = R(14, "hoje"), tSabia = R(15, "sabia"), tComenta = R(15, "comenta");
shot({
  name: "voce", set: "louvre", light: "roomW", a: C(14, 0), b: C(15, 0), sun: { az: 150, el: 35 },
  cam: (u) => keyCam([{ t: 0, pos: [VP[0] + 0.1, 1.5, VP[2] + 2.3], look: [VP[0], 1.4, VP[2]], fov: 44 }, { t: 2.2, pos: [VP[0] + 0.08, 1.5, VP[2] + 1.95], look: [VP[0], 1.41, VP[2]], fov: 42 }], u),
  dof: () => ({ cInf: 2.0, focus: [VP[0], 1.4, VP[2]] }),
  act(S, c) {
    const t = c.t;
    room(S);
    person(S, c, VOCE, { x: VP[0], y: 0, z: VP[2], expr: t < tHoje ? "shock" : "laugh", arms: t < tHoje ? "raiseL" : "shrug", swaps: [tHoje] });
    const P = near(this, c.u, [VP[0] - 0.42, 1.2, VP[2]], 0.25);
    if (t < tHoje) S.cast.fx({ key: "phoneNews", cw: 220, ch: 380, draw: (p) => fxPhoneNews(p), x: P.x, y: P.y, z: P.z, w: 0.26, h: 0.45, rot: 0.1, kind: "lit" });
    pop(S, this, c, "voceTag2", 900, 240, (p) => fxName(p, "VOCÊ", "acreditou até hoje"), tVoce14 - 0.05, 1.0, 0.36, 0.096, 0, 0.22, { dur: 0.15, until: tHoje + 0.6 });
  },
});
shot({
  name: "comenta", set: "louvre", light: "roomW", a: C(15, 0), b: DURATION + 1, sun: { az: 150, el: 35 },
  cam: (u) => keyCam([{ t: 0, pos: [VP[0] + 0.08, 1.5, VP[2] + 1.95], look: [VP[0], 1.41, VP[2]], fov: 42 }, { t: 2, pos: [VP[0] + 0.07, 1.5, VP[2] + 1.75], look: [VP[0], 1.41, VP[2]], fov: 40 }], u),
  dof: () => ({ cInf: 2.0, focus: [VP[0], 1.4, VP[2]] }),
  act(S, c) {
    const t = c.t;
    room(S);
    person(S, c, VOCE, { x: VP[0], y: 0, z: VP[2], expr: t < tComenta ? "sly" : "wink", arms: "pointL", pointAng: -0.4, swaps: [tComenta] });
    pop(S, this, c, "comenta", 700, 320, (p) => fxComment(p, "OU JÁ SABIA?", "COMENTA AÍ"), tSabia - 0.3, 1.2, 0.52, 0.24, 0, -0.3, { dur: 0.16 });
  },
});

// ---------------- sound cues ----------------
export const CUES = {
  psiu: 0.12, voce0: tVoce0 - 0.14, fake: tFake, y1938a: t1938a, ouviu: tOuviu, radio1: tRadio1, panico1: tPanico1, marc1: tMarc1, dom: tDom, y1938b: t1938b, hall: tHall,
  amer: tAmer, welles: tWelles, guerra: tGuerra, notic: tNotic, plantao: tPlantao, chegaram: tChegaram, imag: tImag, escuro: tEscuro, jornais: tJornais, capa: tCapa,
  panico2: tPanico2, detalhe: tDetalhe, noite: tNoite, pesq: tPesq, ouvindo: tOuvindo, result: tResult, ninguem: tNinguem, maioria: tMaioria, conf: tConf, exag: tExag,
  roub: tRoub, anunc: tAnunc, chance: tChance, perigoso: tPerigoso, seja: tSeja, prog: tProg, noticia: tNoticia, voce14: tVoce14, hoje: tHoje, sabia: tSabia, comenta: tComenta,
  cuts: SHOTS.map((s) => s.a), sets: SHOTS.map((s) => s.set), names: SHOTS.map((s) => s.name),
  starts: Object.fromEntries(SHOTS.map((s) => [s.name, s.a])),
};

// ---------------- timeline helpers ----------------
for (const s of SHOTS) { s.fa = Math.round(s.a * FPS); s.fb = Math.min(TOTAL, Math.round(s.b * FPS)); s.dur = s.b - s.a; }
SHOTS[SHOTS.length - 1].fb = TOTAL;
SHOTS.forEach((s, i) => { if (i > 0 && s.xf === undefined && SHOTS[i - 1].set !== s.set) s.xf = 3; });
export const FLASH_AT = tFake;
export const shotAt = (f) => SHOTS.find((s) => f >= s.fa && f < s.fb) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f) => {
  const s = shotAt(f), i = SHOTS.indexOf(s);
  if (s.xf && i > 0 && f < s.fa + s.xf) return [{ shot: SHOTS[i - 1], alpha: 1 }, { shot: s, alpha: (f - s.fa + 1) / (s.xf + 1) }];
  return [{ shot: s, alpha: 1 }];
};
/** short white flashes: FAKE NEWS, the Martians landing, FAKE NEWS again */
const FLASHES = [[tFake + 0.02, 0.5], [tChegaram + 0.02, 0.35], [tNoticia + 0.02, 0.45]];
export const flashAt = (f) => { let v = 0; for (const [t0, a] of FLASHES) { const d = f - Math.round(t0 * FPS); if (d >= 0 && d < 4) v = Math.max(v, a * [1, 0.58, 0.29, 0.11][d]); } return v; };
export { V, LINES, W, person, keyCam, inFront };
