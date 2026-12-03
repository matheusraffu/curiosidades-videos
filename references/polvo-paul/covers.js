// Cover plate (stills only): Paul big and close in the tank, the German and Spanish boxes in front of him.
import { fxPolvo, fxCaixa } from "./src/toonx.js";
export const COVERS = [
  {
    id: 101, set: "fundo", light: "deep", a: 0, b: 1, t: 0.4, sun: { az: 150, el: 70 },
    cam: () => ({ pos: [0.02, 0.82, 2.15], look: [0, 0.5, 0], fov: 46, roll: 0 }),
    dof: () => ({ cInf: 3 }),
    act(S, c) {
      S.cast.fx({ key: "covPolvo", cw: 640, ch: 640, draw: (p) => fxPolvo(p, { mood: "sly", t: 0.5, raise: 1 }), x: 0, y: 0.95 * 0.44, z: -0.1, w: 0.95, h: 0.95, face: "yaw" });
      const h = (0.36 * 440) / 480;
      S.cast.fx({ key: "covBoxL", cw: 480, ch: 440, draw: (p) => fxCaixa(p, "DE", 0), x: -0.27, y: h * 0.41, z: 0.5, w: 0.36, h, face: "yaw" });
      S.cast.fx({ key: "covBoxR", cw: 480, ch: 440, draw: (p) => fxCaixa(p, "ES", 1), x: 0.27, y: h * 0.41, z: 0.5, w: 0.36, h, face: "yaw" });
    },
  },
];
