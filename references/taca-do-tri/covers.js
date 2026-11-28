// Cover plate (stills only): the thief winking with the trophy next to the empty case.
// (A ROUBADA stamp here ran off the frame and the headline already says it: no stamp on the plate.)
import { person, CAST } from "./story.js";
import { fxRimet, fxGlass } from "./src/toonx.js";
import { PEDS } from "./world.js";
export const COVERS = [
  {
    id: 101, set: "salao", light: "cell", a: 0, b: 1, t: 0.4, sun: { az: 200, el: 35 },
    cam: () => ({ pos: [PEDS.x - 1.35, 1.42, PEDS.z + 3.1], look: [PEDS.x - 0.45, 1.5, PEDS.z], fov: 46, roll: 0 }),
    dof: () => ({ cInf: 1.0, focus: [PEDS.x, 1.3, PEDS.z] }),
    act(S, c) {
      S.ped.visible = true;
      person(S, c, CAST.THIEF, { x: PEDS.x - 0.85, y: 0, z: PEDS.z + 0.8, expr: "wink", arms: "hips", lid: 0 });
      // held at chest height so the cover's bottom label doesn't hide it
      S.cast.fx({ key: "coverTrophy", cw: 360, ch: 560, draw: (p) => fxRimet(p, 1), x: PEDS.x - 0.72, y: 1.02, z: PEDS.z + 1.05, w: 0.4, h: 0.62, kind: "lit" });
      S.cast.fx({ key: "coverCase", cw: 620, ch: 860, draw: (p) => fxGlass(p), x: PEDS.x, y: 1.5, z: PEDS.z + 0.3, w: 0.66, h: 0.9, face: 0, kind: "soft" });
    },
  },
];
