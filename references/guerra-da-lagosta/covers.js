// Cover plate (stills only): the lobster, shocked, in front of a Brazilian warship.
import { person, CAST } from "./story.js";
import { fxLagosta } from "./src/toonx.js";
export const COVERS = [
  {
    id: 101, set: "mar", light: "sea", a: 0, b: 1, t: 0.4, sun: { az: 120, el: 40 },
    cam: () => ({ pos: [2.6, 1.7, 12.5], look: [0.6, 2.6, -20], fov: 48 }),
    dof: () => ({ cInf: 3 }),
    act(S, c) {
      S.reset();
      S.pose(S.br[0], [0, -20], 0.15, 0.4, 1, 0);
      S.cast.fx({ key: "covLob", cw: 640, ch: 420, draw: (p) => fxLagosta(p, { mood: "shock" }), x: 2.4, y: 1.35, z: 9.0, w: 1.45, h: 0.95 });
    },
  },
];
