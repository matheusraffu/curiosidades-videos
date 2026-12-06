// Cover plate (stills only): the English forward big and close, shocked, the stray in his arms with a smug grin, the stain; the stadium behind.
import { CAST, person } from "./story.js";
import { fxVira, fxMancha } from "./src/toonx.js";
export const COVERS = [
  {
    id: 101, set: "estadio", light: "stad", a: 0, b: 1, t: 0.4, sun: { az: 150, el: 45 },
    cam: () => ({ pos: [0.05, 1.3, 0.9], look: [0.0, 1.29, -1.4], fov: 50, roll: 0 }),
    dof: () => ({ cInf: 3 }),
    act(S, c) {
      S.reset(); S.ball.visible = false; S.cheer(0.3, 0.6);
      person(S, c, CAST.ingles, { x: 0, y: 0, z: -1.4, expr: "shock", arms: "cross", lid: 0 });
      S.cast.fx({ key: "cvMancha", cw: 400, ch: 360, draw: (p) => fxMancha(p, 1), x: 0.02, y: 0.86, z: -1.24, w: 0.52, h: 0.468 });
      S.cast.fx({ key: "cvVira", cw: 600, ch: 640, draw: (p) => fxVira(p, { mood: "smug", t: 0.2, tilt: -0.08, look: 0.75 }), x: 0.01, y: 0.95, z: -1.1, w: 0.4, h: 0.4267, face: "yaw" });
    },
  },
];
