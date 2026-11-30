// Cover plate (stills only): the 19-year-old illustrator grinning, the yellow kit sketch in one hand and a Uruguay flag in the
// other. The headline box covers the top, the tag the bottom: the face sits between them.
import { person, CAST } from "./story.js";
import { fxKit, fxFlagUYhand } from "./src/toonx.js";
export const COVERS = [
  {
    id: 101, set: "interior", light: "room", a: 0, b: 1, t: 0.4, sun: { az: 150, el: 48 },
    cam: () => ({ pos: [0.12, 1.62, 2.1], look: [0.0, 1.58, -1.25], fov: 40 }),
    dof: () => ({ cInf: 3 }),
    act(S, c) {
      person(S, c, CAST.aldyr, { x: 0, y: 0, z: -1.25, expr: "grin", arms: "cheer", armK: 1.2, lid: 0 });
      S.cast.fx({ key: "covKit", cw: 720, ch: 960, draw: (p) => fxKit(p), x: -0.42, y: 1.4, z: -0.95, w: 0.42, h: 0.56, kind: "lit" });
      S.cast.fx({ key: "covUY", cw: 450, ch: 320, draw: (p) => fxFlagUYhand(p, 1.0), x: 0.42, y: 1.66, z: -0.95, w: 0.4, h: 0.284 });
    },
  },
];
