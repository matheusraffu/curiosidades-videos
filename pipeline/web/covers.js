// Cover plate for the Reel (stills only): Lustig grinning in front of the golden tower with the VENDIDA stamp on it.
import { person, CAST } from "./story.js";
import { fxBigStamp, fxSpark } from "./src/toonx.js";
export const COVERS = [
  {
    id: 101, set: "paris", light: "parisG", a: 0, b: 1, t: 0.4, sun: { az: 160, el: 10 },
    cam: () => ({ pos: [1.2, 0.85, 26.4], look: [0.35, 36, -170], fov: 50, roll: 0 }),
    dof: () => ({ cInf: 1.0, focus: [0.3, 1.5, 21.4] }),
    act(S, c) {
      person(S, c, CAST.LUSTIG, { x: 0.3, y: 0, z: 21.4, expr: "wink", arms: "hips", lid: 0 });
      S.cast.fx({ key: "coverStamp", cw: 760, ch: 380, draw: (p) => fxBigStamp(p, "VENDIDA!"), x: 2, y: 66, z: -140, w: 80, h: 40, rot: -0.12 });
      S.cast.fx({ key: "cspark", cw: 200, ch: 200, draw: (p) => fxSpark(p, 1), x: -0.05, y: 1.82, z: 21.6, w: 0.3, h: 0.3 });
    },
  },
];
