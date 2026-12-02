// Cover plate (stills only): the 10 in the stadium, eyes wide, the ball at his feet, a white flag behind him.
import { person, CAST } from "./story.js";
import { BALL_R } from "./world.js";
import { fxBandeiraBranca } from "./src/toonx.js";
export const COVERS = [
  {
    id: 101, set: "estadio", light: "stad", a: 0, b: 1, t: 0.4, sun: { az: 200, el: 40 },
    cam: () => ({ pos: [0.3, 1.45, 10.5], look: [0, 1.3, 8.0], fov: 46 }),
    dof: () => ({ cInf: 3 }),
    act(S, c) {
      S.reset();
      person(S, c, CAST.pele, { x: 0, y: 0, z: 8.0, expr: "shock", arms: "shrug", lid: 0 });
      S.ball.visible = true; S.ball.position.set(0.3, BALL_R, 8.35);
      S.cast.fx({ key: "covFlag", cw: 360, ch: 420, draw: (p) => fxBandeiraBranca(p, 0.6), x: 0.75, y: 1.9, z: 7.6, w: 0.62, h: 0.72 });
    },
  },
];
