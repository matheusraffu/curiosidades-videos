// Cover plate for the Reel (stills only): Peruggia grinning with the Mona Lisa in his arms, ROUBADA stamped on the empty wall.
import { person, CAST } from "./story.js";
import { fxMona, fxBigStamp, fxSpark } from "./src/toonx.js";
import { MONA } from "./world.js";
export const COVERS = [
  {
    id: 101, set: "louvre", light: "roomW", a: 0, b: 1, t: 0.4, sun: { az: 150, el: 30 },
    cam: () => ({ pos: [0.72, 1.42, -0.55], look: [0.38, 1.5, -5.0], fov: 46, roll: 0 }),
    dof: () => ({ cInf: 0.9, focus: [0.55, 1.4, -3.3] }),
    act(S, c) {
      S.rope.visible = false; S.lid.rotation.x = 0; S.door.leaf.rotation.y = 0;
      person(S, c, CAST.PER, { x: 0.55, y: 0, z: -3.3, expr: "wink", arms: "hips", lid: 0 });
      S.cast.fx({ key: "coverPanel", cw: 540, ch: 780, draw: (p) => fxMona(p, 0), x: 0.5, y: 0.98, z: -3.05, w: 0.5, h: 0.72, rot: -0.05, kind: "lit" });
      S.cast.fx({ key: "coverStamp", cw: 760, ch: 380, draw: (p) => fxBigStamp(p, "ROUBADA!", "#f4cf3a"), x: MONA.x, y: MONA.y + 0.05, z: MONA.z + 0.5, w: 1.9, h: 0.95, rot: -0.12 });
      S.cast.fx({ key: "cspark", cw: 200, ch: 200, draw: (p) => fxSpark(p, 1), x: 0.82, y: 1.3, z: -3.0, w: 0.22, h: 0.22 });
    },
  },
];
