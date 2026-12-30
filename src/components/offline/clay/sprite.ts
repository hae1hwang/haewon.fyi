// A little round clay sprite you can pet, feed and play with: a plump lilac mochi blob with a green sprout on its head,
// tiny arms and feet, big shiny eyes and pink cheeks. Faces +x in its own space. Same pose interface as the old dog.

import * as THREE from "three";
import { ball, clay, type V3 } from "./kit";
import type { Pose } from "./bennett";

export function makeSprite() {
  const root = new THREE.Group();
  const rig = new THREE.Group(); // squashes and stretches
  root.add(rig);

  const skin = clay("#d9c9f3", { rough: 0.85, bump: 0.35 });
  const limb = clay("#cbb6ec", { rough: 0.85, bump: 0.3 });
  const leaf = clay("#8fd08a", { rough: 0.7, bump: 0.2 });
  const stem = clay("#6fb36c", { rough: 0.7, bump: 0.2 });
  const dark = clay("#2a1f33", { rough: 0.2, bump: 0 });
  const white = clay("#ffffff", { rough: 0.2, bump: 0 });
  const pink = clay("#f4a0b4", { rough: 0.7, bump: 0.1 });
  const mouthMat = clay("#6a2f3f", { rough: 0.5, bump: 0 });

  // body: one soft, slightly pear-shaped blob
  const body = new THREE.Group();
  body.position.y = 0.3;
  rig.add(body);
  ball(body, 0.3, [0, 0, 0], skin, [1, 1.03, 1]);

  // feet
  for (const z of [0.15, -0.15]) ball(rig, 0.09, [0.06, 0.06, z], limb, [1.35, 0.7, 1]);

  // arms: little nubs on shoulders that can wave
  const arms: THREE.Group[] = [];
  for (const z of [0.3, -0.3]) {
    const a = new THREE.Group();
    a.position.set(0.02, 0.32, z);
    rig.add(a);
    ball(a, 0.075, [0, -0.07, z > 0 ? 0.03 : -0.03], limb, [0.9, 1.4, 0.9]);
    arms.push(a);
  }

  // gaming headphones: a band over the head, big cushioned cups on the sides and a little mic boom. Hidden until needed.
  const phones = new THREE.Group();
  phones.position.y = 0.3;
  phones.visible = false;
  rig.add(phones);
  const phoneShell = clay("#2c2a38", { rough: 0.4, bump: 0 });
  const phonePad = clay("#4a4660", { rough: 0.8, bump: 0.1 });
  const phoneGlow = clay("#ff6fa5", { rough: 0.3, bump: 0 });
  const bandArc = Math.PI * 0.8;
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.027, 10, 40, bandArc), phoneShell);
  band.rotation.z = Math.PI / 2 - bandArc / 2; // centred over the top
  band.castShadow = true;
  const bandHolder = new THREE.Group();
  bandHolder.rotation.y = Math.PI / 2; // arc in the plane running ear to ear
  bandHolder.add(band);
  phones.add(bandHolder);
  const cupAngle = bandArc / 2;
  for (const side of [-1, 1]) {
    const cy = 0.335 * Math.cos(cupAngle);
    const cz = side * 0.335 * Math.sin(cupAngle);
    ball(phones, 0.115, [0, cy, cz * 0.97], phoneShell, [1, 1.1, 0.6]);
    ball(phones, 0.08, [0, cy, cz * 1.03], phoneGlow, [0.9, 0.95, 0.35]);
    ball(phones, 0.105, [0, cy, cz * 0.88], phonePad, [1, 1.05, 0.5]);
  }
  // mic boom on the left cup, curling towards his mouth
  ball(phones, 0.012, [0.07, 0.0, -0.3], phoneShell, [4.5, 1, 1]);
  ball(phones, 0.02, [0.16, -0.03, -0.26], phoneGlow, [1, 1, 1]);

  // sprout on its head
  const sprout = new THREE.Group();
  sprout.position.set(0, 0.59, 0);
  rig.add(sprout);
  ball(sprout, 0.018, [0, 0.05, 0], stem, [1, 3.2, 1]);
  ball(sprout, 0.06, [0.045, 0.13, 0.04], leaf, [1.5, 0.45, 0.8], [0, -0.5, 0.45]);
  ball(sprout, 0.06, [-0.03, 0.12, -0.05], leaf, [1.5, 0.45, 0.8], [0, 2.6, -0.4]);

  // face
  const face = new THREE.Group();
  body.add(face);
  const eyes: THREE.Group[] = [];
  for (const z of [0.115, -0.115]) {
    const e = new THREE.Group();
    e.position.set(0.255, 0.085, z);
    face.add(e);
    ball(e, 0.052, [0, 0, 0], dark, [0.55, 1.2, 0.95]);
    ball(e, 0.016, [0.022, 0.026, z > 0 ? -0.012 : 0.012], white);
    ball(e, 0.008, [0.026, -0.018, z > 0 ? 0.014 : -0.014], white);
    eyes.push(e);
  }
  for (const z of [0.2, -0.2]) ball(face, 0.05, [0.225, -0.02, z], pink, [0.35, 0.75, 1]);
  const mouth = new THREE.Group();
  mouth.position.set(0.287, -0.025, 0);
  face.add(mouth);
  const mouthShape = ball(mouth, 0.032, [0, 0, 0], mouthMat, [0.3, 0.55, 1.5]);

  // (the sim moves the whole root; this just animates the parts)
  const pickables: THREE.Object3D[] = [root];

  const setPose = (p: Pose) => {
    const hopWalk = Math.abs(Math.sin(p.phase)) * 0.13 * p.walk;
    const hopHappy = Math.abs(Math.sin(p.t * 9)) * 0.2 * p.happy;
    const hop = hopWalk + hopHappy;
    // squash and stretch: stretched going up, squashed on landing
    const air = Math.max(Math.abs(Math.sin(p.phase)) * p.walk, Math.abs(Math.sin(p.t * 9)) * p.happy);
    const breathe = Math.sin(p.t * 2.1) * 0.02 * (1 - p.walk);
    const sleepSquash = 0.18 * p.crouch;
    const sy = 1 + 0.1 * (air - 0.5) * Math.max(p.walk, p.happy) + breathe - sleepSquash;
    const sxz = 1 / Math.sqrt(Math.max(0.5, sy)) + 0.06 * p.crouch;
    body.scale.set(sxz, sy, sxz);
    rig.position.y = hop - 0.02 * p.crouch;
    // lean forward to nibble, and settle down to sleep
    rig.rotation.z = -0.38 * p.headDown - 0.12 * p.walk * Math.sin(p.phase) * 0 + 0.05 * Math.sin(p.t * 1.1) * (1 - p.crouch);
    rig.rotation.x = 0.1 * Math.sin(p.phase) * p.walk + 0.07 * Math.sin(p.t * 1.3) * p.crouch;
    rig.position.x = 0.06 * p.headDown;
    // arms: swing when hopping, wave up when happy, tuck in when asleep
    const swing = Math.sin(p.phase) * 0.5 * p.walk;
    arms[0].rotation.x = -(0.2 + swing + 1.2 * p.happy * (0.6 + 0.4 * Math.sin(p.t * 9))) * 1 + 0.4 * p.crouch;
    arms[1].rotation.x = (0.2 - swing + 1.2 * p.happy * (0.6 + 0.4 * Math.sin(p.t * 9 + 1))) * 1 - 0.4 * p.crouch;
    arms[0].rotation.z = -0.3 - 0.5 * p.happy;
    arms[1].rotation.z = -0.3 - 0.5 * p.happy;
    // sprout sways, faster when pleased
    sprout.rotation.z = Math.sin(p.t * p.wag * 0.5) * 0.18 - 0.2 * p.crouch;
    sprout.rotation.x = Math.cos(p.t * p.wag * 0.4) * 0.1;
    sprout.position.y = 0.59 - 0.08 * p.crouch - 0.0 * hop;
    // face: blink, ^^ when happy, closed when asleep, mouth chomps when eating
    const closed = Math.max(p.blink, p.crouch, p.happy * 0.7);
    for (const e of eyes) e.scale.set(1, Math.max(0.1, 1 - closed * 0.9), 1);
    const chomp = p.headDown * (0.5 + 0.5 * Math.abs(Math.sin(p.t * 14)));
    mouthShape.scale.set(0.3, 0.55 + 1.2 * chomp + 0.9 * p.happy * 0.7, 1.5 + 0.8 * p.happy);
    mouth.visible = p.crouch < 0.6;
  };

  const dispose = () => {
    root.traverse((o) => {
      if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose();
    });
  };
  const setHeadphones = (on: boolean) => {
    phones.visible = on;
  };
  return { root, setPose, setHeadphones, pickables, dispose };
}

export type Sprite = ReturnType<typeof makeSprite>;
export type { V3 };
