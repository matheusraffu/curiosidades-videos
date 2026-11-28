// Renderer + post chain from the skill (Bridge.tsx, ported to plain three.js + postprocessing):
//   RenderPass -> InkPass (world ink, own pass) -> [bloom + Neutral tone map + grade] -> SMAA.
// The lens blur (depth of field) is NOT in the chain: its second pass wrote into the buffer that holds the depth texture
// it samples (a WebGL feedback loop), so Chromium dropped that draw on every frame and the films never had any blur.
// shot.dof() is still evaluated (focus/cInf) but has no effect; removing the dead passes also saves render time.
// Life on every shot (opt out per shot with still: true): a tiny handheld drift and a 4 % push-in over the first 0.35 s
// after each cut. Characters get idle sway/breathing and a squash on every reaction in cast.js.
// renderFrame(f) poses the set of each visible shot (crossfades stack two renders) and returns a JPEG data URL.
import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction, SMAAEffect, SMAAPreset, EdgeDetectionMode } from "postprocessing";
import { InkPass, noInkFallback } from "./src/ink.js";
import { LensBlur } from "./src/lensblur.js";
import { GradeEffect, GRADES, gradeFor } from "./src/grade.js";
import { LIGHTS, LOOK } from "./src/lights.js";
import { GRADE_OF, sunFrom } from "./kit.js";
import { SETS } from "./world.js";
import { SHOTS, TOTAL, FPS, layersAt, flashAt, CUES, FLASH_AT } from "./story.js";
import { COVERS } from "./covers.js";

const W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: false, stencil: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const camera = new THREE.PerspectiveCamera(40, W / H, 0.2, 1600);

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w, h) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
const dummy = new THREE.Scene();
// antialiasing: SMAA on the final image (MSAA x4 on SwiftShader costs ~2.6x the frame time for the same look)
const AA = new URLSearchParams(location.search).get("aa") ?? "smaa";
const composer = new EffectComposer(renderer, { multisampling: AA === "msaa" ? 4 : 0, frameBufferType: THREE.HalfFloatType });
const rp = new RenderPass(dummy, camera);
const ink = new InkPass(dummy, camera);
const lens = new LensBlur({ maxCoC: 24, nearScale: 1.2 });
const grade = new GradeEffect(GRADES.day, 1);
composer.addPass(rp);
composer.addPass(ink);
composer.addPass(new EffectPass(camera, makeBloom(), new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), grade));
if (AA === "smaa") composer.addPass(new EffectPass(camera, new SMAAEffect({ preset: SMAAPreset.ULTRA, edgeDetectionMode: EdgeDetectionMode.COLOR })));
composer.setSize(W, H);

const out = document.createElement("canvas"); out.width = W; out.height = H;
const g2 = out.getContext("2d");
const sets = {};
const getSet = (name) => (sets[name] ??= new SETS[name]());
const fwd = new THREE.Vector3(), right = new THREE.Vector3();
const sunCache = new Map();

function renderShot(s, f) {
  const S = getSet(s.set), t = f / FPS, u = t - s.a;
  const c = s.cam(u, S, s.dur);
  if (!s.still) { // handheld drift + push-in after the cut
    const hs = 0.006 * (s.hand ?? 1), ph = s.id * 2.3, kin = Math.min(1, Math.max(0, u / 0.35));
    c.pos = [c.pos[0] + hs * Math.sin(t * 1.1 + ph), c.pos[1] + 0.8 * hs * Math.sin(t * 1.7 + ph * 1.4), c.pos[2] + 0.6 * hs * Math.sin(t * 0.9 + ph * 0.7)];
    c.fov = c.fov * (1 + 0.04 * (1 - kin * kin * (3 - 2 * kin)));
    c.roll = (c.roll ?? 0) + 0.0025 * Math.sin(t * 0.8 + ph);
  }
  camera.position.set(...c.pos); camera.up.set(0, 1, 0); camera.lookAt(...c.look); camera.rotateZ(c.roll ?? 0);
  camera.fov = c.fov; camera.near = 0.2; camera.far = 1600; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  right.setFromMatrixColumn(camera.matrixWorld, 0);
  // frozen camera-relative sun per shot (skill: lights.ts), moon for the night sets
  let sunDir = sunCache.get(s.id);
  if (!sunDir) {
    if (S.moonDir) sunDir = S.moonDir.clone();
    else if (s.sun) { const c0 = s.cam(0, S, s.dur); sunDir = sunFrom(new THREE.Vector3(...c0.pos), new THREE.Vector3(...c0.look), s.sun.az, s.sun.el); }
    else sunDir = new THREE.Vector3(0.4, 0.7, 0.3).normalize();
    sunCache.set(s.id, sunDir);
  }
  const ctx = { t, u, f, dur: s.dur, a: s.a, right, sunDir };
  S.cast.begin(); S.cast.time = t;
  s.act(S, ctx);
  const L = ctx.preset ?? LIGHTS[s.light], K = ctx.look ?? LOOK[s.light];
  const sunD = ctx.sunDir ?? sunDir;
  const night = s.light === "night";
  const focusPt = new THREE.Vector3(...(s.dof(u).focus ?? c.look));
  S.rig.apply(S.scene, L, K, sunD, focusPt, night ? 40 : 26);
  S.sky.update(camera, K, ctx.skyOpts ?? (night ? { moonDir: S.moonDir, starK: 1 } : s.light === "golden" ? { sunDir: sunD, sunCol: L.sunDisc } : {}));
  if (S.clouds) S.clouds.update(camera);
  S.cast.end(camera, sunD, night ? [0.3, 0.31, 0.42] : [0.2, 0.21, 0.33]);
  noInkFallback(S.root);
  rp.mainScene = S.scene; ink.world = S.scene;
  const d = s.dof(u);
  camera.getWorldDirection(fwd);
  lens.focus = Math.max(0.3, focusPt.clone().sub(camera.position).dot(fwd));
  lens.cInf = d.cInf;
  gradeFor(grade, GRADE_OF[s.light]);
  if (!window.__dry) composer.render(); // tools/framecheck.mjs poses frames without drawing them
}

window.renderFrame = (f) => {
  g2.globalAlpha = 1; g2.fillStyle = "#000"; g2.fillRect(0, 0, W, H);
  if (window.__dry) { const ls = layersAt(f); renderShot(ls[ls.length - 1].shot, f); return ""; }
  for (const l of layersAt(f)) {
    renderShot(l.shot, f);
    g2.globalAlpha = l.alpha; g2.drawImage(renderer.domElement, 0, 0);
  }
  const fl = flashAt(f);
  if (fl > 0) { g2.globalAlpha = fl; g2.fillStyle = "#fffaf0"; g2.fillRect(0, 0, W, H); }
  g2.globalAlpha = 1;
  return out.toDataURL("image/jpeg", 0.94);
};
// cover art (thumbnail stills, not part of the film): render COVERS[i] at its time, lossless
window.renderCover = (i) => {
  const s = COVERS[i];
  s.fa = 0; s.fb = 1; s.dur = 1;
  g2.globalAlpha = 1; g2.fillStyle = "#000"; g2.fillRect(0, 0, W, H);
  renderShot(s, Math.round(s.t * FPS));
  g2.drawImage(renderer.domElement, 0, 0);
  return out.toDataURL("image/png");
};
window.__dbg = { sets, camera, ink, composer };
window.TIMELINE = { total: TOTAL, fps: FPS, flash: FLASH_AT, cues: CUES, shots: SHOTS.map((s) => ({ id: s.id, set: s.set, fa: s.fa, fb: s.fb, a: s.a, b: s.b })) };

(async () => {
  for (const [fam, w, file] of [["Nunito Sans", "400", "nunito-sans-latin-400-normal.woff2"], ["Nunito Sans", "700", "nunito-sans-latin-700-normal.woff2"],
    ["Anton", "400", "Anton-Regular.ttf"], ["Gelasio", "400 900", "Gelasio-var.ttf"], ["Anonymous Pro", "700", "AnonymousPro-Bold.ttf"], ["Crimson Text", "700", "CrimsonText-Bold.ttf"]]) {
    const ff = new FontFace(fam, `url(./fonts/${file})`, { weight: w });
    document.fonts.add(await ff.load());
  }
  window.ready = true;
})();
