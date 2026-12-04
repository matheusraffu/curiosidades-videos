// Cover plate (stills only): the "prince" big and close, smug, with the crown and a Poyais dollar, the dream city painting behind.
import { fxCoroa, fxNotaPoyais } from "./src/toonx.js";
import { person, CAST } from "./story.js";
export const COVERS = [
  {
    id: 101, set: "interior", light: "room", a: 0, b: 1, t: 0.4, sun: { az: 150, el: 48 },
    cam: () => ({ pos: [2.6, 1.75, -2.9], look: [2.6, 1.62, -6.0], fov: 50, roll: 0 }),
    dof: () => ({ cInf: 3 }),
    act(S, c) {
      person(S, c, CAST.mac, { x: 2.6, y: 0, z: -5.2, expr: "smug", arms: "raiseL", lid: 0.2 });
      S.cast.fx({ key: "covCrown", cw: 400, ch: 300, draw: (p) => fxCoroa(p), x: 2.6, y: 2.1, z: -5.1, w: 0.44, h: 0.33, face: "yaw" });
      S.cast.fx({ key: "covNota", cw: 820, ch: 420, draw: (p) => fxNotaPoyais(p), x: 3.0, y: 1.2, z: -4.95, w: 0.46, h: 0.236, rot: 0.12, face: "yaw" });
    },
  },
];
