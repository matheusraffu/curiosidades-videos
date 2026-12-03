// Cover plate (stills only): the jararaca-ilhoa big and close on the landing rock, the PROIBIDO DESEMBARCAR sign behind it.
import { fxJararaca } from "./src/toonx.js";
import { LAND } from "./world.js";
export const COVERS = [
  {
    id: 101, set: "mato", light: "forest", a: 0, b: 1, t: 0.4, sun: { az: 130, el: 45 },
    cam: () => ({ pos: [-45.75, 1.0, 1.75], look: [-42.2, 1.22, -1.35], fov: 48, roll: 0 }),
    dof: () => ({ cInf: 3 }),
    act(S, c) {
      S.reset();
      const w = 0.9, h = (w * 560) / 640;
      S.cast.fx({ key: "covSnake", cw: 640, ch: 560, draw: (p) => fxJararaca(p, { pose: "coil", mood: "sly", tongue: 1, tw: 0.3 }), x: -44.55, y: LAND.y + h * 0.42, z: 0.35, w, h, face: "yaw" });
    },
  },
];
