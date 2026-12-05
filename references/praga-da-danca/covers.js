// Cover plate (stills only): Frau Troffea big and close, dancing and worried, the half-timbered street full of dancers behind her.
import { CAST, person } from "./story.js";
const FOLKC = [
  { o: { jacket: "#3a6aa8", dress: "#3a6aa8", pants: "#2e2c34", boots: "#3a2a24", hat: "bonnet", hair: "#5a3a22", skin: "#e8b898", buttons: "#f4efe2", lashes: true }, seed: 501 },
  { o: { jacket: "#a8642a", pants: "#3a3a44", boots: "#3a2a1e", hat: "cap", cap: "#3f5a3a", hair: "#2a1a13", skin: "#c99067" }, seed: 503 },
  { o: { jacket: "#3f7a3a", dress: "#3f7a3a", pants: "#2e2c34", boots: "#3a2a24", hat: "bonnet", hair: "#c98a4a", skin: "#f2c9a8", buttons: "#f4efe2", lashes: true }, seed: 505 },
  { o: { jacket: "#7a3a5a", pants: "#4a3a2a", boots: "#3a2a1e", hat: "hair", hair: "#8a6a3a", skin: "#e8b890", moustache: "#8a6a3a" }, seed: 507 },
];
export const COVERS = [
  {
    id: 101, set: "cidade", light: "town", a: 0, b: 1, t: 0.4, sun: { az: 150, el: 42 },
    cam: () => ({ pos: [-1.95, 1.42, -0.15], look: [-2.0, 1.32, -2.3], fov: 50, roll: 0 }),
    dof: () => ({ cInf: 3 }),
    act(S, c) {
      S.reset();
      person(S, c, CAST.troffea, { x: -2.0, y: 0, z: -2.3, expr: "nervous", arms: "cheer", armK: 1.2, tilt: 6, headTilt: -5, lid: 0 });
      [[-3.05, -4.6, "grin", "wave2"], [-0.95, -4.7, "laugh", "cheer"], [-3.6, -6.5, "dazed", "raiseL"], [-0.4, -6.6, "grin", "shrug"]].forEach(([x, z, expr, arms], i) =>
        person(S, c, FOLKC[i], { x, y: 0.14 + 0.06 * (i % 2), z, expr, arms, armK: i, tilt: (i % 2 ? -7 : 7), lid: 0 }));
    },
  },
];
