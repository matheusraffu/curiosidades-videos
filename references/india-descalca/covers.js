// Cover plate (stills only): the barefoot Indian no. 10, shocked, with the old boot and the Indian flag.
import { person, CAST } from "./story.js";
import { fxBoot, fxFlagIN } from "./src/toonx.js";
export const COVERS = [
  {
    id: 101, set: "estadio", light: "stadG", a: 0, b: 1, t: 0.4, sun: { az: 210, el: 30 },
    cam: () => ({ pos: [19.3, 1.25, -1.9], look: [22.4, 1.2, -2.0], fov: 42 }),
    dof: () => ({ cInf: 3 }),
    act(S, c) {
      S.reset(); S.ball.visible = false;
      person(S, c, CAST.in10, { x: 22.4, y: 0, z: -2.0, expr: "shock", arms: "shrug", lid: 0 });
      S.cast.fx({ key: "covBoot", cw: 440, ch: 300, draw: (p) => fxBoot(p), x: 22.0, y: 0.95, z: -2.32, w: 0.42, h: 0.286, kind: "lit", rot: -0.1 });
      S.cast.fx({ key: "covIN", cw: 450, ch: 320, draw: (p) => fxFlagIN(p, 1.0), x: 22.0, y: 1.12, z: -1.62, w: 0.34, h: 0.242 });
    },
  },
];
