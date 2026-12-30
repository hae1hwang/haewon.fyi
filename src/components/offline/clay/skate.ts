// A little skateboard for the sprite's kickflip: teal deck with a cream stripe, dark grip tape, pink wheels.

import * as THREE from "three";
import { box, clay, cyl } from "./kit";

export function makeSkateboard() {
  const g = new THREE.Group();
  const deckMat = clay("#4fb8b0", { rough: 0.45, bump: 0 });
  const stripe = clay("#fff3dc", { rough: 0.5, bump: 0 });
  const grip = clay("#2b2830", { rough: 0.95, bump: 0 });
  const metal = clay("#b9b4c2", { rough: 0.3, bump: 0, metal: 0.6 });
  const wheel = clay("#f08aa6", { rough: 0.5, bump: 0 });

  const L = 0.62;
  const W = 0.17;
  box(g, [L - 0.14, 0.014, W], [0, 0.075, 0], deckMat, 0.006); // flat middle
  box(g, [L - 0.14, 0.003, W - 0.02], [0, 0.0835, 0], grip, 0.001); // grip tape
  box(g, [0.03, 0.004, W + 0.002], [0, 0.065, 0], stripe, 0.001);
  for (const s of [-1, 1]) {
    const kick = box(g, [0.11, 0.014, W], [s * (L / 2 - 0.045), 0.092, 0], deckMat, 0.006); // kicked-up nose and tail
    kick.rotation.z = s * 0.38;
    const kg = box(g, [0.1, 0.003, W - 0.02], [s * (L / 2 - 0.045), 0.1, 0], grip, 0.001);
    kg.rotation.z = s * 0.38;
    for (const z of [-1, 1]) {
      const w = cyl(g, 0.034, 0.034, 0.03, [s * 0.19, 0.036, z * 0.075], wheel, [Math.PI / 2, 0, 0]);
      w.castShadow = true;
    }
    cyl(g, 0.008, 0.008, W - 0.03, [s * 0.19, 0.05, 0], metal, [Math.PI / 2, 0, 0]); // axle
    box(g, [0.045, 0.02, 0.06], [s * 0.19, 0.062, 0], metal, 0.004); // truck
  }
  g.traverse((o) => ((o as THREE.Mesh).isMesh ? ((o as THREE.Mesh).castShadow = true) : null));
  return g;
}
