// A clay Great-Pyrenees-ish puppy, built from soft blobs. Faces +x in its own space.

import * as THREE from "three";
import { add, ball, capsule, clay, type V3 } from "./kit";

export type Pose = {
  walk: number; // 0..1 how much he is walking
  phase: number; // walk cycle
  crouch: number; // 0 standing .. 1 curled up asleep
  headDown: number; // 0 .. 1 nose to the floor (eating)
  happy: number; // 0..1 hopping, tongue out, ^^ eyes
  blink: number; // 0 open .. 1 closed
  wag: number; // tail wag speed
  t: number; // clock in seconds
};

export function makeBennett() {
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);

  const fur = clay("#f8f3e8", { rough: 0.95, bump: 0.8 });
  const furShade = clay("#ece3d2", { rough: 0.95, bump: 0.8 });
  const earMat = clay("#f3eadb", { rough: 0.95, bump: 0.6 });
  const dark = clay("#2a211d", { rough: 0.3, bump: 0 });
  const pink = clay("#f0908f", { rough: 0.6, bump: 0.1 });

  // torso: a plump smooth body, a deep chest and a round rump
  ball(rig, 0.43, [0, 0.64, 0], fur, [1.2, 0.96, 1.04]);
  ball(rig, 0.37, [0.37, 0.68, 0], fur, [1, 1.08, 1.06]); // chest
  ball(rig, 0.37, [-0.34, 0.64, 0], furShade, [1, 1.0, 1.04]); // rump
  // a fluffy ruff around the neck, and a few feathery tufts
  const tuftSpots: [V3, number][] = [
    [[0.55, 0.9, 0.2], 0.17], [[0.55, 0.9, -0.2], 0.17], [[0.62, 0.62, 0.0], 0.2], [[0.52, 0.5, 0.23], 0.13], [[0.52, 0.5, -0.23], 0.13],
    [[-0.1, 0.3, 0.28], 0.11], [[-0.1, 0.3, -0.28], 0.11], [[-0.48, 0.45, 0.2], 0.12], [[-0.48, 0.45, -0.2], 0.12],
  ];
  tuftSpots.forEach(([p, r], i) => ball(rig, r, p, i % 2 ? fur : furShade));

  // legs: pivot at the hip, swing from there
  const legs: THREE.Group[] = [];
  const legAt = (x: number, z: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.46, z);
    capsule(pivot, 0.1, 0.22, [0, -0.2, 0], fur);
    ball(pivot, 0.115, [0.03, -0.4, 0], furShade, [1.25, 0.8, 1.0]); // paw
    rig.add(pivot);
    legs.push(pivot);
    return pivot;
  };
  const fl = legAt(0.36, 0.22);
  const fr = legAt(0.36, -0.22);
  const bl = legAt(-0.34, 0.22);
  const br = legAt(-0.34, -0.22);

  // tail
  const tail = new THREE.Group();
  tail.position.set(-0.58, 0.84, 0);
  rig.add(tail);
  for (const [x, y, r] of [[-0.1, 0.06, 0.15], [-0.26, 0.13, 0.17], [-0.42, 0.16, 0.17], [-0.56, 0.1, 0.14]] as const) {
    ball(tail, r, [x, y, 0], fur, [1.1, 1, 1]);
    ball(tail, r * 0.8, [x, y - 0.03, 0.09], furShade);
    ball(tail, r * 0.8, [x, y - 0.03, -0.09], furShade);
  }

  // head
  const head = new THREE.Group();
  head.position.set(0.62, 1.0, 0);
  rig.add(head);
  ball(head, 0.3, [0, 0, 0], fur, [1.0, 0.98, 1.05]);
  ball(head, 0.16, [0.22, -0.1, 0.13], fur); // cheeks
  ball(head, 0.16, [0.22, -0.1, -0.13], fur);
  ball(head, 0.17, [0.34, -0.09, 0], fur, [1.35, 0.85, 0.9]); // muzzle
  ball(head, 0.065, [0.55, -0.02, 0], dark, [1.1, 0.85, 1.25]); // nose
  const eyes: THREE.Mesh[] = [];
  for (const z of [0.13, -0.13]) {
    const e = ball(head, 0.05, [0.27, 0.1, z * 1.1], dark, [0.8, 1, 0.8]);
    eyes.push(e);
    ball(head, 0.017, [0.3, 0.125, z * 1.05], clay("#ffffff", { rough: 0.2, bump: 0 })); // shine
  }
  const tongue = capsule(head, 0.032, 0.07, [0.47, -0.17, 0], pink, [0, 0, 1.2]);
  tongue.visible = false;
  // floppy ears
  const earL = new THREE.Group();
  earL.position.set(-0.04, 0.12, 0.3);
  head.add(earL);
  ball(earL, 0.11, [0, -0.17, 0.03], earMat, [0.9, 2.0, 0.55]);
  const earR = new THREE.Group();
  earR.position.set(-0.04, 0.12, -0.3);
  head.add(earR);
  ball(earR, 0.11, [0, -0.17, -0.03], earMat, [0.9, 2.0, 0.55]);

  // everything he can be petted by
  const pickables: THREE.Object3D[] = [root];

  const setPose = (p: Pose) => {
    const walkSwing = Math.sin(p.phase) * 0.65 * p.walk;
    const hop = p.happy * Math.abs(Math.sin(p.t * 9)) * 0.14;
    const bob = Math.abs(Math.sin(p.phase * 2)) * 0.035 * p.walk;
    rig.position.y = -0.34 * p.crouch + bob + hop;
    rig.rotation.z = -0.04 * p.walk;
    rig.rotation.x = 0;
    // legs
    fl.rotation.set(0, 0, walkSwing - 1.35 * p.crouch);
    br.rotation.set(0, 0, walkSwing);
    fr.rotation.set(0, 0, -walkSwing - 1.35 * p.crouch);
    bl.rotation.set(0, 0, -walkSwing);
    for (const l of [fl, fr, bl, br]) l.scale.y = 1 - 0.7 * p.crouch;
    bl.rotation.z += 1.1 * p.crouch;
    br.rotation.z += 1.1 * p.crouch;
    bl.position.z = 0.22 + 0.1 * p.crouch;
    br.position.z = -0.22 - 0.1 * p.crouch;
    // head
    const down = Math.max(p.headDown, p.crouch * 0.8);
    head.position.set(0.62 + 0.14 * down, 1.0 - 0.52 * p.headDown - 0.3 * p.crouch + 0.03 * Math.sin(p.t * 3) * (1 - down), 0);
    head.rotation.z = -0.95 * p.headDown - 0.35 * p.crouch + 0.05 * Math.sin(p.phase * 2) * p.walk;
    head.rotation.x = 0.0;
    head.rotation.y = 0.08 * Math.sin(p.t * 1.3) * (1 - p.crouch);
    // ears flop when walking / hopping
    const flop = 0.18 * Math.sin(p.phase * 2 + 1) * p.walk + 0.25 * p.happy * Math.sin(p.t * 9);
    earL.rotation.set(0.55 + 0.1 * p.headDown, 0, flop + 0.1);
    earR.rotation.set(-0.55 - 0.1 * p.headDown, 0, flop + 0.1);
    // tail
    tail.rotation.set(0, Math.sin(p.t * p.wag) * 0.5 * Math.min(1, p.wag / 6), 0.25 * (1 - p.crouch) - 0.5 * p.crouch);
    tail.position.y = 0.82 - 0.1 * p.crouch;
    // face
    const closed = Math.max(p.blink, p.crouch, p.happy * 0.65);
    for (const e of eyes) e.scale.set(0.8, Math.max(0.12, 1 - closed * 0.88), 0.8);
    tongue.visible = p.happy > 0.4 && p.crouch < 0.5;
  };

  const dispose = () => {
    root.traverse((o) => {
      if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose();
    });
  };

  // a small shadow disc follows him on the floor
  return { root, setPose, pickables, dispose, head, add };
}

export type Bennett = ReturnType<typeof makeBennett>;

// ---------------------------------------------------------------- snacks

export type SnackKind = "cookie" | "apple" | "onigiri";

export function makeSnack(kind: SnackKind) {
  const g = new THREE.Group();
  if (kind === "cookie") {
    add(g, new THREE.CylinderGeometry(0.15, 0.15, 0.06, 28), clay("#e0a860"), [0, 0.03, 0]);
    for (const [x, z] of [[-0.05, -0.04], [0.06, 0.02], [-0.02, 0.07], [0.07, -0.07], [-0.08, 0.04]] as const) {
      ball(g, 0.028, [x, 0.065, z], clay("#5b3a26"), [1, 0.6, 1]);
    }
  } else if (kind === "apple") {
    ball(g, 0.13, [0, 0.12, 0], clay("#d9453c"), [1, 0.92, 1]);
    capsule(g, 0.012, 0.05, [0, 0.27, 0], clay("#6b4a2e"));
    ball(g, 0.04, [0.04, 0.27, 0], clay("#5a9a4b"), [1.5, 0.3, 0.8], [0, 0, 0.3]);
  } else {
    const s = new THREE.Shape();
    s.moveTo(-0.1, -0.1);
    s.quadraticCurveTo(0, -0.14, 0.1, -0.1);
    s.quadraticCurveTo(0.14, -0.08, 0.1, 0);
    s.lineTo(0.02, 0.12);
    s.quadraticCurveTo(0, 0.15, -0.02, 0.12);
    s.lineTo(-0.1, 0);
    s.quadraticCurveTo(-0.14, -0.08, -0.1, -0.1);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4 });
    geo.translate(0, 0, -0.06);
    const rice = add(g, geo, clay("#f6f1e6"), [0, 0.14, 0], [Math.PI / 2 - 0.4, 0, 0]);
    rice.rotation.x = -Math.PI / 2 + 0.25;
    rice.position.y = 0.06;
    add(g, new THREE.BoxGeometry(0.17, 0.05, 0.12), clay("#1f2a24"), [0, 0.07, 0.045]);
  }
  return g;
}
