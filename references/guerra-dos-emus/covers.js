// Cover plate (stills only): the emu big and close with its medal, smug, the wheat behind it.
import { fxEmu } from "./src/toonx.js";
export const COVERS = [
  {
    id: 101, set: "fazenda", light: "farm", a: 0, b: 1, t: 0.4, sun: { az: 140, el: 50 },
    cam: () => ({ pos: [0.03, 1.32, 0.95], look: [0.0, 1.22, -2.0], fov: 46, roll: 0 }),
    dof: () => ({ cInf: 3 }),
    act(S, c) {
      S.reset(); S.broken(true);
      const w = 1.42, h = (w * 800) / 600;
      S.cast.fx({ key: "covEmu", cw: 600, ch: 800, draw: (p) => fxEmu(p, { mood: "smug", medal: true, blush: true, look: 0.6 }), x: 0, y: h * 0.4625, z: -2.0, w, h, face: "yaw" });
    },
  },
];
