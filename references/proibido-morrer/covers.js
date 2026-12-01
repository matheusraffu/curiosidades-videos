// Cover plate (stills only): the mayor, shocked, in front of the cemetery gate.
import { person, CAST } from "./story.js";
export const COVERS = [
  {
    id: 101, set: "cidade", light: "townG", a: 0, b: 1, t: 0.4, sun: { az: 200, el: 22 },
    cam: () => ({ pos: [32.45, 1.42, 2.3], look: [32, 1.65, -1.5], fov: 46 }),
    dof: () => ({ cInf: 3 }),
    act(S, c) {
      S.reset();
      person(S, c, CAST.pref, { x: 32, y: 0, z: -0.9, expr: "shock", arms: "shrug", lid: 0 });
    },
  },
];
