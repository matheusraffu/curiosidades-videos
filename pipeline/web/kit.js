// World kit for "Um dia na Serra": light presets for our four times of day, the sky, and every prop built from
// primitives with the skill's painted canvas textures (paint.js) and two-tone materials (shade.js).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { twoTone, untone, TONE, CHAR } from "./src/shade.js";
import { NOINK } from "./src/ink.js";
import { LIGHTS, LOOK } from "./src/lights.js";
import { ctex, rep, rng, grassHD, stoneHD, planksHD, cobbleHD, roofHD, facadeHD, cloudHD, beamHD, brick } from "./src/paint.js";

export { NOINK, untone };

// ---------------- light presets: day + golden come from the skill, night + dawn are ours ----------------
LIGHTS.night = {
  ...LIGHTS.day, az: 55, el: 38,
  lit: [0.44, 0.52, 0.86], shade: [0.11, 0.13, 0.27], lift: [0.02, 0.03, 0.09], lambert: 0.35, sideK: 0.84, term: 0.2,
  charTint: [0.8, 0.86, 1.0], charShade: 0.9, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.86, 0.86, 1.0],
  fog: "#27305c", fogNear: 40, fogFar: 330, sunCol: "#b4c8ff", sunI: 1.6,
};
LOOK.night = {
  sky: { c: ["#36407a", "#273064", "#1a2350", "#111a3e", "#0a1130"], e: [0, 4, 10, 22, 50] },
  water: LOOK.day.water, cloud: { lit: "#7783b2", mid: "#55608f", shade: "#353f6a" }, bounce: [0, 0, 0], sat: 1.0,
};
LIGHTS.dawn = {
  ...LIGHTS.golden, az: 0, el: 5,
  lit: [1.5, 0.86, 0.52], shade: [0.3, 0.25, 0.44], lift: [0.08, 0.07, 0.2],
  charTint: [1.0, 0.86, 0.74], fog: "#f0b09c", fogNear: 70, fogFar: 650, sunDisc: "#ffd7a8", sunCol: "#ffb27a", sunI: 5,
};
LOOK.dawn = {
  sky: { c: ["#ffd29a", "#f8aa88", "#dc8b98", "#9277aa", "#46558f"], e: [0, 3, 9, 20, 45] },
  water: LOOK.golden.water, cloud: { lit: "#ffdcc4", mid: "#f3b4b0", shade: "#a58fc6" }, bounce: [0.04, 0.02, 0], sat: 1.1,
};
LIGHTS.morning = { ...LIGHTS.day, az: 70, el: 30, lit: [1.6, 1.46, 1.22] };
LOOK.morning = { ...LOOK.day, sky: { c: ["#cfe0f2", "#acc9ec", "#7fb0e6", "#5f97dd", "#3f7cd0"], e: [0, 3, 8, 16, 40] } };
export const GRADE_OF = { night: "day", dawn: "golden", day: "day", morning: "day", golden: "golden" };

// ---------------- materials ----------------
const MATS = new Map();
/** cached two-tone Lambert material (the skill's world shading) */
export const lam = (key, params) => {
  let m = MATS.get(key);
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial(params)); MATS.set(key, m); }
  return m;
};
export const col = (hex) => lam("c" + hex, { color: hex });
/** self-lit HDR material (bulbs, windows, flames): bright enough to bloom (threshold 1.0) */
export const glow = (r, g, b) => {
  const key = `g${r},${g},${b}`;
  let m = MATS.get(key);
  if (!m) { m = new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false, toneMapped: true }); MATS.set(key, m); }
  return m;
};
export const tex = (t, rx, ry) => rep(t, rx, ry);

export const mesh = (geo, mat, o = {}) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(o.x ?? 0, o.y ?? 0, o.z ?? 0);
  m.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0);
  if (o.s) m.scale.set(...(Array.isArray(o.s) ? o.s : [o.s, o.s, o.s]));
  m.castShadow = o.cast ?? true; m.receiveShadow = o.recv ?? true;
  return m;
};
export const noink = (o) => { o.traverse((c) => c.layers.set(NOINK)); return o; };
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// ---------------- sky, sun, moon, stars, clouds ----------------
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
const moonTex = () => ctex("moon", 256, 256, (g) => {
  g.fillStyle = "#fff6dc"; g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.fill();
  g.fillStyle = "rgba(200,190,170,0.45)";
  for (const [x, y, r] of [[90, 100, 22], [160, 150, 30], [110, 170, 14], [170, 85, 12]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
});
export const softTex = (key, rgba) => ctex("soft" + key, 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, `rgba(${rgba},0.95)`); gr.addColorStop(0.4, `rgba(${rgba},0.4)`); gr.addColorStop(1, `rgba(${rgba},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});

export class Sky {
  constructor(root) {
    this.mat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.mat);
    this.mesh.renderOrder = -1; this.mesh.frustumCulled = false; this.mesh.layers.set(NOINK);
    this.disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex(), color: new THREE.Color(1.6, 1.55, 1.4), fog: false, depthWrite: false, transparent: true }));
    this.moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(0.35, 0.4, 0.6), fog: false, depthWrite: false,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.disc.renderOrder = -0.5; this.halo.renderOrder = 5; this.moon.renderOrder = -0.5;
    for (const m of [this.mesh, this.disc, this.halo, this.moon, this.moonHalo]) { m.frustumCulled = false; m.layers.set(NOINK); root.add(m); }
    // stars: two point sizes, upper hemisphere only
    this.stars = [];
    const r = rng(7);
    for (const [n, size, k] of [[900, 2.2, 1.6], [140, 3.6, 2.6]]) {
      const p = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const az = r() * Math.PI * 2, el = Math.asin(0.06 + 0.94 * r() ** 0.8);
        p.set([Math.cos(az) * Math.cos(el) * 1000, Math.sin(el) * 1000, Math.sin(az) * Math.cos(el) * 1000], i * 3);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3));
      const pts = new THREE.Points(g, new THREE.PointsMaterial({ size, sizeAttenuation: false, color: new THREE.Color(k, k, k * 1.05), fog: false, transparent: true, depthWrite: false }));
      pts.frustumCulled = false; pts.layers.set(NOINK); root.add(pts); this.stars.push(pts);
    }
  }
  /** look = LOOK entry (or a blend), sunDir/moonDir = world directions; starK = star opacity 0..1 */
  update(cam, look, { sunDir = null, sunCol = "#ffcf9e", sunK = 1, moonDir = null, starK = 0 } = {}) {
    const su = this.mat.uniforms;
    look.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = look.sky.e.map((d) => THREE.MathUtils.degToRad(d));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.mesh.position.copy(cam.position);
    for (const s of this.stars) { s.position.copy(cam.position); s.material.opacity = starK; s.visible = starK > 0.01; }
    this.disc.visible = this.halo.visible = !!sunDir;
    if (sunDir) {
      const D = this.dist ?? 900;
      this.disc.position.copy(cam.position).addScaledVector(sunDir, D);
      this.disc.scale.setScalar(2 * D * Math.tan(THREE.MathUtils.degToRad(2.1)));
      this.disc.material.color.setRGB(6.0 * sunK, 4.4 * sunK, 2.6 * sunK);
      this.halo.position.copy(this.disc.position); this.halo.scale.setScalar(2 * D * Math.tan(THREE.MathUtils.degToRad(26)));
      this.halo.material.color.set(sunCol).multiplyScalar(1.3 * sunK);
    }
    this.moon.visible = this.moonHalo.visible = !!moonDir;
    if (moonDir) {
      this.moon.position.copy(cam.position).addScaledVector(moonDir, 900);
      this.moon.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(2.4)));
      this.moonHalo.position.copy(this.moon.position); this.moonHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(14)));
    }
  }
}

/** painted cloud billboards (skill's cloudHD) that turn to the camera on yaw */
export class Clouds {
  constructor(root, pal, list) {
    this.list = list.map(([x, y, z, w, seed]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudHD(seed, pal), transparent: true, depthWrite: false, fog: true }));
      m.position.set(x, y, z); m.scale.set(w, w / 2, 1); m.layers.set(NOINK); m.renderOrder = 0.2; root.add(m);
      return m;
    });
  }
  update(cam) { for (const m of this.list) m.lookAt(cam.position.x, m.position.y, cam.position.z); }
}

/** top-down soft cloud tops for a sea of clouds (canvas painted, white = lit tops, lilac = shade between puffs) */
export const cloudSeaTex = (key, lit, shade) => ctex("cloudsea" + key, 1024, 1024, (g, r) => {
  g.fillStyle = shade; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 520; i++) {
    const x = r() * 1024, y = r() * 1024, rad = 24 + r() * 70;
    for (const [dx, dy] of [[0, 0], [1024, 0], [-1024, 0], [0, 1024], [0, -1024]]) {
      const gr = g.createRadialGradient(x + dx - rad * 0.25, y + dy - rad * 0.25, 0, x + dx, y + dy, rad);
      gr.addColorStop(0, lit); gr.addColorStop(0.7, lit); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(x + dx, y + dy, rad, 0, Math.PI * 2); g.fill();
    }
  }
});

// ---------------- the light rig ----------------
export class Rig {
  constructor(root) {
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    root.add(this.sun, this.sun.target);
    this.fog = new THREE.Fog("#bccbec", 25, 420);
  }
  /** apply a light preset (L from LIGHTS, K from LOOK) with the sun direction, shadows fit around focus */
  apply(scene, L, K, sunDir, focus, radius = 30) {
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -radius; sc.right = radius; sc.top = radius; sc.bottom = -radius; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (radius / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
  }
}
/** world direction toward the sun from az (deg from the camera's forward, + = screen right) and elevation */
export const sunFrom = (cam, look, az, el) => {
  const fx = look.x - cam.x, fz = look.z - cam.z, nn = Math.hypot(fx, fz) || 1, x = fx / nn, z = fz / nn;
  const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
  const hx = x * Math.cos(a) - z * Math.sin(a), hz = z * Math.cos(a) + x * Math.sin(a);
  return new THREE.Vector3(hx * Math.cos(e), Math.sin(e), hz * Math.cos(e)).normalize();
};

// ---------------- ground & terrain ----------------
export const ground = (size, map, repeat, color = "#ffffff") => {
  const m = mesh(new THREE.PlaneGeometry(size, size), lam("ground" + size + repeat + color + (map ? map.uuid : ""), { map: map ? tex(map, repeat, repeat) : null, color }), { rx: -Math.PI / 2, cast: false });
  return m;
};
/** heightfield terrain: f(x, z) -> y */
export const terrain = (size, seg, f, mat) => {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, f(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  return mesh(g, mat, { cast: false });
};
export const hill = (x, z, r, h, color, y0 = 0) => mesh(new THREE.SphereGeometry(r, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), col(color), { x, y: y0, z, s: [1, h / r, 1], cast: false });
export const mountain = (x, z, r, h, color, y0 = 0) => {
  const g = new THREE.ConeGeometry(r, h, 40, 6);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { // round the tip a little
    const y = p.getY(i) / h + 0.5, k = 1 - 0.18 * Math.max(0, y - 0.75) / 0.25;
    p.setX(i, p.getX(i) * (y > 0.98 ? 0.6 : 1)); p.setZ(i, p.getZ(i) * (y > 0.98 ? 0.6 : 1)); p.setY(i, p.getY(i) * k);
  }
  g.computeVertexNormals();
  return mesh(g, col(color), { x, y: y0 + h / 2, z, cast: false });
};

// ---------------- buildings ----------------
/** gable roof prism along x (ridge along x), eaves overhang o; returns a group */
export const gableRoof = (w, d, rh, o, roofMat, gableMat) => {
  const g = new THREE.Group(), hw = w / 2 + o, hd = d / 2 + o;
  const slope = Math.hypot(hd, rh), ang = Math.atan2(rh, hd);
  for (const s of [-1, 1]) {
    const m = mesh(B(2 * hw, 0.16, slope), roofMat);
    m.position.set(0, rh / 2, s * hd / 2); m.rotation.x = s * ang;
    g.add(m);
  }
  const shape = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rh - 0.05)]);
  const tg = new THREE.ShapeGeometry(shape);
  for (const s of [-1, 1]) { const m = mesh(tg, gableMat); m.position.set(s * w / 2, 0, 0); m.rotation.y = s * Math.PI / 2; m.material.side = THREE.DoubleSide; g.add(m); }
  return g;
};
/** house: front facade (windows/door) facing +z; wall/roof colours; returns group with origin at the ground centre */
export const house = (o) => {
  const { w = 8, d = 7, h = 6, wall = "#e9dcc3", shutter = "#6a8f5a", roof = "#b5563c", timber = false, brick: br = false, door = true, roofH = 3, key = "h" } = o;
  const g = new THREE.Group();
  const fkey = `${key}${w}${h}${wall}${shutter}${timber}${br}${door}`;
  const face = lam("fac" + fkey, { map: facadeHD(fkey, w, h, { wall, shutter, door, timber, brick: br }) });
  const back = lam("facb" + fkey, { map: facadeHD(fkey + "b", w, h, { wall, shutter, door: false, timber, brick: br }) });
  const side = col(wall);
  const walls = mesh(B(w, h, d), [side, side, side, side, face, back], { y: h / 2 });
  g.add(walls);
  const rmat = lam("roof" + roof, { map: tex(roofHD(roof), w / 3, 2) });
  const r = gableRoof(w, d, roofH, 0.45, rmat, side);
  r.position.y = h; g.add(r);
  if (o.chimney) g.add(mesh(B(0.7, 1.6, 0.7), col("#8c5a46"), { x: w * 0.25, y: h + roofH * 0.7, z: -d * 0.15 }));
  return g;
};
/** half-timbered chalet (Capivari style): steep roof, timber facade, gable window */
export const chalet = (o) => house({ roofH: (o.w ?? 7) * 0.62, timber: true, ...o });

// ---------------- trees ----------------
/** 3D araucaria: tall bare trunk, candelabra branches curving up to a flat crown of cup-shaped tufts */
export const araucaria = (h, seed = 1, colTrunk = "#6b4a36", colLeaf = "#2f5a3e") => {
  const g = new THREE.Group(), r = rng(seed * 13 + 5), trunk = col(colTrunk), leaf = col(colLeaf);
  g.add(mesh(new THREE.CylinderGeometry(0.06 * h * 0.18, 0.1 * h * 0.18 + 0.12, h, 10), trunk, { y: h / 2 }));
  const R = 0.3 * h, top = h * 0.985;
  for (let i = 0; i < 5; i++) {
    const t = (i + 0.5) / 5, ye = h * (0.86 - 0.16 * t), n = 5 + (i % 2);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + i * 0.7 + r() * 0.4, reach = R * (0.35 + 0.65 * t) * (0.9 + 0.2 * r());
      const tip = new THREE.Vector3(Math.cos(a) * reach, top - 0.04 * h * t - r() * 0.02 * h, Math.sin(a) * reach);
      const mid = new THREE.Vector3(Math.cos(a) * reach * 0.62, ye + 0.02 * h, Math.sin(a) * reach * 0.62);
      const base = new THREE.Vector3(0, ye, 0);
      for (const [p0, p1, rr] of [[base, mid, 0.009 * h], [mid, tip, 0.007 * h]]) {
        const len = p0.distanceTo(p1), cyl = mesh(new THREE.CylinderGeometry(rr * 0.8, rr, len, 6), trunk);
        cyl.position.copy(p0).add(p1).multiplyScalar(0.5);
        cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize());
        g.add(cyl);
      }
      const tuft = mesh(new THREE.SphereGeometry(0.105 * h, 14, 8), leaf, { s: [1, 0.32, 1] });
      tuft.position.copy(tip); g.add(tuft);
      const mt = mesh(new THREE.SphereGeometry(0.06 * h, 12, 8), leaf, { s: [1, 0.4, 1] });
      mt.position.copy(mid).lerp(tip, 0.45); g.add(mt);
    }
  }
  const cap = mesh(new THREE.SphereGeometry(0.12 * h, 14, 8), leaf, { y: top + 0.01 * h, s: [1, 0.3, 1] });
  g.add(cap);
  return g;
};
export const pine = (h, c = "#2f5a3e") => {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.08 * h * 0.3, 0.1 * h * 0.3, h * 0.3, 8), col("#6b4a36"), { y: h * 0.15 }));
  for (let i = 0; i < 3; i++) g.add(mesh(new THREE.ConeGeometry(h * (0.3 - i * 0.06), h * 0.42, 14), col(c), { y: h * (0.38 + i * 0.2) }));
  return g;
};
export const bush = (r, c = "#4f7a3a") => {
  const g = new THREE.Group();
  for (const [x, y, z, k] of [[0, 0.6, 0, 1], [0.7, 0.45, 0.2, 0.75], [-0.65, 0.45, 0.1, 0.8]]) g.add(mesh(new THREE.SphereGeometry(r * k, 14, 10), col(c), { x: x * r, y: y * r, z: z * r }));
  return g;
};
export const flowerPot = (c = "#d9607a") => {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.36, 12), col("#b5653f"), { y: 0.18 }));
  g.add(mesh(new THREE.SphereGeometry(0.26, 12, 8), col("#4f7a3a"), { y: 0.5 }));
  for (const [x, z] of [[0.1, 0.12], [-0.12, 0.08], [0.02, -0.1]]) g.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), col(c), { x, y: 0.66, z }));
  return g;
};

// ---------------- vehicles & street ----------------
/** cartoon hatchback along +z, origin at ground centre; .lights = head/tail light meshes */
export const car = (color = "#d64a3b") => {
  const g = new THREE.Group(), body = col(color), dark = col("#26262c");
  g.add(mesh(new RoundedBoxGeometry(1.9, 0.62, 4.0, 4, 0.2), body, { y: 0.66 }));
  g.add(mesh(new RoundedBoxGeometry(1.66, 0.62, 2.3, 4, 0.22), col("#5f7d9c"), { y: 1.2, z: -0.25 }));
  g.add(mesh(new RoundedBoxGeometry(1.7, 0.1, 2.1, 2, 0.05), body, { y: 1.53, z: -0.25 }));
  for (const x of [-0.84, 0.84]) g.add(mesh(B(0.04, 0.5, 2.24), body, { x, y: 1.2, z: -0.25 })); // door frames between windows
  for (const [x, z] of [[-0.95, 1.3], [0.95, 1.3], [-0.95, -1.3], [0.95, -1.3]]) {
    g.add(mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 22), dark, { x, y: 0.38, z, rz: Math.PI / 2 }));
    g.add(mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.3, 14), col("#c9ccd2"), { x: x * 1.01, y: 0.38, z, rz: Math.PI / 2 }));
  }
  g.add(mesh(B(1.96, 0.18, 0.2), col("#3a3a42"), { y: 0.42, z: 2.02 }));
  g.add(mesh(B(1.96, 0.18, 0.2), col("#3a3a42"), { y: 0.42, z: -2.02 }));
  g.lights = [];
  for (const x of [-0.62, 0.62]) {
    const hl = mesh(new THREE.SphereGeometry(0.15, 14, 10), glow(1, 1, 1), { x, y: 0.72, z: 1.98, s: [1, 0.8, 0.5] });
    const tl = mesh(B(0.3, 0.14, 0.06), glow(1, 0.1, 0.1), { x, y: 0.78, z: -2.01 });
    g.add(hl, tl); g.lights.push(hl, tl);
  }
  return g;
};
/** headlight beams: two soft additive cones (no ink), pointing +z */
export const beams = () => {
  const g = new THREE.Group();
  const t = ctex("beam", 64, 256, (c) => { const gr = c.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "rgba(255,240,200,0)"); gr.addColorStop(1, "rgba(255,240,200,0.55)"); c.fillStyle = gr; c.fillRect(0, 0, 64, 256); });
  for (const x of [-0.62, 0.62]) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(1.6, 9, 20, 1, true), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.7, 1.98 + 4.5);
    g.add(m);
  }
  return noink(g);
};
export const streetlight = () => {
  const g = new THREE.Group(), metal = col("#3b3f4a");
  g.add(mesh(new THREE.CylinderGeometry(0.08, 0.11, 4.6, 10), metal, { y: 2.3 }));
  g.add(mesh(B(1.1, 0.08, 0.08), metal, { x: 0.5, y: 4.55 }));
  g.add(mesh(new THREE.ConeGeometry(0.32, 0.3, 14, 1, true), metal, { x: 1.0, y: 4.45 }));
  g.bulb = mesh(new THREE.SphereGeometry(0.16, 14, 10), glow(9, 6.4, 3.2), { x: 1.0, y: 4.3, cast: false });
  g.add(g.bulb);
  return g;
};
/** soft light pool on the ground (additive, no ink) */
export const lightPool = (r, rgba = "255,196,120", k = 0.55) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * r, 2 * r), new THREE.MeshBasicMaterial({ map: softTex(rgba, rgba), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: k, fog: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.03; m.layers.set(NOINK); m.renderOrder = 0.6;
  return m;
};
export const glowCard = (w, h, rgba = "255,200,130", k = 0.8) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: softTex(rgba, rgba), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: k, fog: false }));
  m.layers.set(NOINK); m.renderOrder = 4;
  return m;
};

/** road ribbon along a curve; lane line painted; follows the curve's y */
const roadTex = () => ctex("road", 256, 512, (g, r) => {
  g.fillStyle = "#4a4a52"; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 1400; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.05)"; g.fillRect(r() * 256, r() * 512, 2 + r() * 3, 2 + r() * 3); }
  g.fillStyle = "#e8d27a"; g.fillRect(122, 40, 12, 180); g.fillRect(122, 296, 12, 180);
  g.fillStyle = "#d8d8d0"; g.fillRect(8, 0, 8, 512); g.fillRect(240, 0, 8, 512);
});
export const road = (curve, width, segs = 400) => {
  const pos = [], uv = [], idx = [], up = new THREE.Vector3(0, 1, 0), len = curve.getLength();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, p = curve.getPointAt(t), tg = curve.getTangentAt(t), side = new THREE.Vector3().crossVectors(up, tg).normalize();
    for (const s of [-1, 1]) { const q = p.clone().addScaledVector(side, (s * width) / 2); pos.push(q.x, q.y + 0.05, q.z); uv.push(s < 0 ? 0 : 1, (t * len) / 8); }
    if (i < segs) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const t = roadTex();
  return mesh(g, lam("road", { map: t }), { cast: false });
};

// ---------------- furniture & props ----------------
export const table = (w = 1.6, d = 0.9, h = 0.78, top = "#9a6a44", cloth = null) => {
  const g = new THREE.Group();
  const topMat = cloth ? lam("cloth" + cloth, { map: clothTex(cloth) }) : lam("plk" + top, { map: tex(planksHD(), 1, 1), color: top });
  g.add(mesh(B(w, 0.07, d), topMat, { y: h }));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(mesh(B(0.07, h, 0.07), col("#6e4a30"), { x: x * (w / 2 - 0.1), y: h / 2, z: z * (d / 2 - 0.1) }));
  return g;
};
const clothTex = (c) => ctex("cloth" + c, 256, 256, (g) => {
  g.fillStyle = "#f7f1e6"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = c; for (let i = 0; i < 8; i += 2) { g.globalAlpha = 0.55; g.fillRect(i * 32, 0, 32, 256); g.fillRect(0, i * 32, 256, 32); }
  g.globalAlpha = 1;
});
export const chair = (c = "#7a5236") => {
  const g = new THREE.Group(), m = col(c);
  g.add(mesh(B(0.48, 0.06, 0.48), m, { y: 0.46 }));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(mesh(B(0.05, 0.46, 0.05), m, { x: x * 0.2, y: 0.23, z: z * 0.2 }));
  g.add(mesh(B(0.48, 0.5, 0.05), m, { y: 0.74, z: -0.22 }));
  return g;
};
export const cup = () => {
  const g = new THREE.Group(), white = col("#f4f1ea");
  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.09, 18), white, { y: 0.045 }));
  g.add(mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.005, 18), col("#5a3424"), { y: 0.085 }));
  g.add(mesh(new THREE.TorusGeometry(0.03, 0.009, 8, 16), white, { x: 0.066, y: 0.05, rz: 0 }));
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.012, 20), white, { y: 0.004 }));
  return g;
};
export const paoPlate = () => {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.02, 24), col("#f4f1ea"), { y: 0.01 }));
  const r = rng(3);
  for (let i = 0; i < 7; i++) {
    const a = r() * Math.PI * 2, d = i ? 0.06 + r() * 0.05 : 0;
    g.add(mesh(new THREE.SphereGeometry(0.033, 14, 10), col("#e9b866"), { x: Math.cos(a) * d * 0.8, y: 0.04, z: Math.sin(a) * d * 0.8, s: [1, 0.78, 1] }));
  }
  return g;
};
export const grill = () => {
  const g = new THREE.Group();
  g.add(mesh(B(1.6, 0.9, 0.8), lam("brick", { map: tex(brick(), 1.5, 1) }), { y: 0.45 }));
  g.add(mesh(B(1.4, 0.06, 0.62), col("#2a2a30"), { y: 0.93 }));
  g.coals = mesh(B(1.3, 0.04, 0.5), glow(5.5, 1.6, 0.35), { y: 0.88, cast: false });
  g.add(g.coals);
  for (let i = 0; i < 9; i++) g.add(mesh(B(0.025, 0.02, 0.62), col("#1b1b20"), { x: -0.6 + i * 0.15, y: 0.97 }));
  g.meat = [];
  for (const [x, z] of [[-0.35, 0], [0.05, -0.05], [0.42, 0.04]]) {
    const m = mesh(new RoundedBoxGeometry(0.34, 0.07, 0.22, 2, 0.03), col("#6e3220"), { x, y: 1.015, z, ry: 0.2 * x });
    const fat = mesh(new RoundedBoxGeometry(0.35, 0.074, 0.035, 2, 0.012), col("#d8b27a"), { x, y: 1.016, z: z + 0.105, ry: 0.2 * x });
    g.add(m, fat); g.meat.push(m);
    for (let k = -1; k <= 1; k++) g.add(mesh(B(0.025, 0.004, 0.2), col("#3a1d12"), { x: x + k * 0.09, y: 1.052, z, ry: 0.2 * x + 0.6, cast: false }));
  }
  return g;
};
export const fence = (len, h = 1.0, c = "#7a5236") => {
  const g = new THREE.Group(), m = col(c);
  for (let x = -len / 2; x <= len / 2 + 0.01; x += 1.6) g.add(mesh(B(0.12, h, 0.12), m, { x, y: h / 2 }));
  for (const y of [h * 0.45, h * 0.88]) g.add(mesh(B(len, 0.09, 0.07), m, { y }));
  return g;
};
/** wooden take-off ramp (paragliding) sloping down along +x from its origin */
export const ramp = (len = 7, w = 2.6) => {
  const g = new THREE.Group(), deck = lam("ramp", { map: tex(planksHD(), 1, 2) }), beam = col("#6e4a30");
  const slope = 0.22, ang = Math.atan(slope);
  const d = mesh(B(len, 0.12, w), deck, { x: len / 2, y: -len * slope / 2 + 0.05, rz: -ang });
  g.add(d);
  for (const x of [1.5, len * 0.55, len - 0.4]) for (const z of [-w / 2 + 0.15, w / 2 - 0.15]) {
    const hgt = 1.2 + x * slope * 1.6;
    g.add(mesh(B(0.14, hgt, 0.14), beam, { x, y: -x * slope - hgt / 2 + 0.02, z }));
  }
  for (const z of [-w / 2 + 0.05, w / 2 - 0.05]) g.add(mesh(B(len * 0.35, 0.07, 0.07), beam, { x: len * 0.18, y: 0.6 - len * 0.18 * slope, z, rz: -ang }));
  return g;
};
/** front door in a wall: frame + leaf on a hinge (leaf.rotation.y opens it) + warm light behind */
export const doorway = (wallMat, doorCol = "#7a3b2c") => {
  const g = new THREE.Group();
  for (const x of [-0.65, 0.65]) g.add(mesh(B(0.2, 2.4, 0.18), col("#f2ebdd"), { x, y: 1.2, z: 0.02 }));
  g.add(mesh(B(1.5, 0.26, 0.2), col("#f2ebdd"), { y: 2.33, z: 0.02 }));
  g.inside = mesh(B(1.1, 2.2, 0.05), glow(2.6, 1.8, 0.95), { y: 1.1, z: -0.12, cast: false });
  g.add(g.inside);
  const hinge = new THREE.Group(); hinge.position.set(-0.53, 0, 0.12);
  const leaf = mesh(B(1.06, 2.14, 0.07), col(doorCol), { x: 0.53, y: 1.07 });
  hinge.add(leaf, mesh(new THREE.SphereGeometry(0.045, 10, 8), col("#e0c060"), { x: 0.92, y: 1.05, z: 0.06 }));
  for (const y of [0.55, 1.55]) hinge.add(mesh(B(0.8, 0.6, 0.02), col("#8e4a36"), { x: 0.53, y, z: 0.045 }));
  g.add(hinge); g.leaf = hinge;
  g.add(mesh(B(1.9, 0.18, 0.7), col("#cfc6b6"), { y: 0.09, z: 0.4 }));
  return g;
};
export const rock = (r, c = "#8f8a86", seed = 1) => {
  const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position, rr = rng(seed);
  for (let i = 0; i < p.count; i++) { const k = 0.8 + 0.35 * rr(); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.7, p.getZ(i) * k); }
  g.computeVertexNormals();
  return mesh(g, col(c));
};
export { planksHD, stoneHD, cobbleHD, grassHD, roofHD, beamHD, rng };
