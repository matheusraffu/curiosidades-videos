// Cover plate (stills only): the boss of the gang pops up through the vault floor, eyes wide, the money behind him.
import { person, CAST } from "./story.js";
import { HOLE_V } from "./world.js";
export const COVERS = [
  {
    id: 101, set: "sub", light: "vault", a: 0, b: 1, t: 0.4, sun: { az: 170, el: 60 },
    cam: () => ({ pos: [24.3, 1.0, 3.5], look: [24.0, 0.42, -1.0], fov: 46 }),
    dof: () => ({ cInf: 3 }),
    act(S, c) {
      S.reset();
      person(S, c, CAST.chefe, { x: HOLE_V.x, y: -0.92, z: HOLE_V.z, expr: "shock", arms: "cheer", armK: 0.5, lid: 0 });
    },
  },
];
