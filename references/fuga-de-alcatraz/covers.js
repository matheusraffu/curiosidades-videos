// Cover plate (stills only): night, the torch on the "sleeping" prisoner, the crack showing: the head is fake.
// The headline box covers the top and the tag the bottom: the face sits in between.
import { fxDummy, fxTorch } from "./src/toonx.js";
export const COVERS = [
  {
    id: 101, set: "cela", light: "cell", a: 0, b: 1, t: 0.4, sun: { az: 140, el: 50 },
    cam: () => ({ pos: [1.32, 1.12, 0.3], look: [1.5, 0.76, -1.7], fov: 40, roll: -0.03 }),
    dof: () => ({ cInf: 1.6, focus: [1.5, 0.8, -1.68] }),
    act(S, c) {
      S.door.position.x = 0.45; S.lump.visible = true;
      S.cast.fx({ key: "cDummy", cw: 560, ch: 380, draw: (p) => fxDummy(p, 0.7), x: 1.5, y: 0.8, z: -1.68, w: 0.6, h: 0.407 });
      S.cast.fx({ key: "cTorch", cw: 600, ch: 420, draw: (p) => fxTorch(p), x: 1.275, y: 0.975, z: -0.6, w: 0.5, h: 0.35, kind: "soft", opacity: 0.6 });
    },
  },
];
