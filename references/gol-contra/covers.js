// Cover plate (stills only): the Barbados no. 4, smug, thumb over his shoulder at his own net with the ball in it;
// the scoreboard behind says 2 x 2. The headline box covers the top, the tag the bottom: the face sits between them.
import { person, CAST } from "./story.js";
import { fxScore } from "./src/toonx.js";
import { SCORE, BALL_R } from "./world.js";
export const COVERS = [
  {
    id: 101, set: "estadio", light: "stad", a: 0, b: 1, t: 0.4, sun: { az: 200, el: 44 },
    cam: () => ({ pos: [0.7, 1.25, -24.2], look: [0.35, 1.42, -30.0], fov: 44, roll: -0.03 }),
    dof: () => ({ cInf: 3, focus: [0, 1.4, -28.4] }),
    act(S, c) {
      S.reset();
      const st = { head: "BARBADOS × GRANADA", l: 2, r: 2, clock: "87'", cl: "#2350b8", cr: "#d7262e", nl: "BAR", nr: "GRN" };
      S.cast.fx({ key: "coverScore", cw: 1000, ch: 640, draw: (p) => fxScore(p, st), x: SCORE.x, y: SCORE.y, z: SCORE.z, w: SCORE.w, h: SCORE.h, face: 0 });
      person(S, c, CAST.zag, { x: 0.0, y: 0, z: -28.3, expr: "smug", arms: "pointL", pointAng: 2.6, lid: 0 });
      S.ball.visible = true; S.ball.position.set(1.15, 0.6, -33.55);
      S.bulge(-1, 1.15, 0.6, 0.35);
      person(S, c, CAST.gkB, { x: 2.3, y: 0, z: -31.2, expr: "grin", arms: "cross", lid: 0 });
    },
  },
];
