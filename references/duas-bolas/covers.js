// Cover plate (stills only): the referee big and close, sly, a 1930 ball in each hand, the packed stadium behind him.
import { CAST, person } from "./story.js";
import { fxBola } from "./src/toonx.js";
export const COVERS = [
  {
    id: 101, set: "estadio", light: "stad", a: 0, b: 1, t: 0.4, sun: { az: 150, el: 45 },
    cam: () => ({ pos: [0.04, 1.36, 0.55], look: [0.0, 1.3, -1.4], fov: 52, roll: 0 }),
    dof: () => ({ cInf: 3 }),
    act(S, c) {
      S.reset(); S.ball.visible = false; S.cheer(0.3, 0.5);
      person(S, c, CAST.juiz, { x: 0, y: 0, z: -1.4, expr: "sly", arms: "shrug", look: 0.2, lid: 0 });
      S.cast.fx({ key: "cvAR", cw: 400, ch: 440, draw: (p) => fxBola(p, { kind: "AR" }), x: -0.355, y: 1.1, z: -1.25, w: 0.28, h: 0.308, face: "yaw", rot: 0.1 });
      S.cast.fx({ key: "cvUY", cw: 400, ch: 440, draw: (p) => fxBola(p, { kind: "UY" }), x: 0.355, y: 1.1, z: -1.25, w: 0.3, h: 0.33, face: "yaw", rot: -0.1 });
    },
  },
];
