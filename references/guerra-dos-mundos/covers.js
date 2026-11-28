// Cover plate (stills only): "you" in close-up, shocked, holding the phone with the 1938 front page, the radio glowing
// behind your shoulder. Staged like the hook (shot 1) but a step back so the face sits between the headline box and the
// bottom tag. (The first plate had "you" cut by the left edge and a FAKE NEWS stamp running off the right one.)
import { person, CAST } from "./story.js";
import { fxPhoneNews, fxRadio } from "./src/toonx.js";
const VP = [-40.0, 0, -0.9];
export const COVERS = [
  {
    id: 101, set: "louvre", light: "roomW", a: 0, b: 1, t: 0.4, sun: { az: 150, el: 35 },
    cam: () => ({ pos: [VP[0] + 0.06, 1.38, VP[2] + 2.35], look: [VP[0], 1.3, VP[2]], fov: 42, roll: -0.03 }),
    dof: () => ({ cInf: 2.0, focus: [VP[0], 1.4, VP[2]] }),
    act(S, c) {
      S.rope.visible = false; S.lid.rotation.x = 0; S.door.leaf.rotation.y = 0; S.ped.visible = false;
      person(S, c, CAST.VOCE, { x: VP[0], y: 0, z: VP[2], expr: "shock", arms: "whisperL", lid: 0 });
      S.cast.fx({ key: "cRadio", cw: 440, ch: 480, draw: (p) => fxRadio(p, 1, 0.3), x: VP[0] + 0.45, y: 1.05, z: VP[2] - 0.6, w: 0.36, h: 0.39, face: "yaw", kind: "lit" });
      S.cast.fx({ key: "cPhone", cw: 220, ch: 380, draw: (p) => fxPhoneNews(p), x: VP[0] + 0.06, y: 0.98, z: VP[2] + 0.25, w: 0.3, h: 0.52, rot: -0.08, kind: "lit" });
    },
  },
];
