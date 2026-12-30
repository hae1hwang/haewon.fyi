// A little skateboard for the sprite's kickflip: teal deck with a cream stripe, dark grip tape, pink wheels.

import * as THREE from "three";
import { box, clay, cyl } from "./kit";

export function makeSkateboard() {
  const g = new THREE.Group();
  const deckMat = clay("#4fb8b0", { rough: 0.45, bump: 0 });
  const grip = clay("#2b2830", { rough: 0.95, bump: 0 });
  const metal = clay("#b9b4c2", { rough: 0.3, bump: 0, metal: 0.6 });
  const wheel = clay("#f08aa6", { rough: 0.5, bump: 0 });

  const L = 0.62;
  const W = 0.2;
  const half = L / 2;
  const flat = 0.2; // the deck is flat for |x| < flat, then curves up to the nose and tail
  const lift = (x: number) => {
    const t = Math.max(0, (Math.abs(x) - flat) / (half - flat));
    return 0.055 * t * t * (1.6 - 0.6 * t); // eases up, no hard crease
  };
  // one continuous deck: a popsicle-stick outline (flat sides, half-circle ends) bent up at both ends
  const deck = (width: number, thick: number, y0: number, mat: THREE.Material, len = L) => {
    const N = 56;
    const M = 8;
    const h = len / 2;
    const r = width / 2;
    const cap = h - r; // where the half-circle ends begin
    const pos: number[] = [];
    const idx: number[] = [];
    const grid = (top: boolean) => {
      const base = pos.length / 3;
      for (let a = 0; a <= N; a++) {
        const x = -h + (len * a) / N;
        const dx = Math.max(0, Math.abs(x) - cap);
        const hw = Math.sqrt(Math.max(0, r * r - dx * dx));
        for (let b = 0; b <= M; b++) {
          const z = hw * (-1 + (2 * b) / M);
          pos.push(x, y0 + lift(x) + (top ? thick / 2 : -thick / 2), z);
        }
      }
      for (let a = 0; a < N; a++)
        for (let b = 0; b < M; b++) {
          const p = base + a * (M + 1) + b;
          const q = p + M + 1;
          if (top) idx.push(p, p + 1, q, p + 1, q + 1, q);
          else idx.push(p, q, p + 1, p + 1, q, q + 1);
        }
      return base;
    };
    const t0 = grid(true);
    const b0 = grid(false);
    for (const b of [0, M]) {
      for (let a = 0; a < N; a++) {
        const p = t0 + a * (M + 1) + b;
        const q = b0 + a * (M + 1) + b;
        if (b === 0) idx.push(p, q, p + M + 1, p + M + 1, q, q + M + 1);
        else idx.push(p, p + M + 1, q, p + M + 1, q + M + 1, q);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  deck(W, 0.014, 0.075, deckMat);
  deck(W - 0.024, 0.004, 0.0825, grip, L - 0.024); // grip tape, a hair smaller all round
  for (const s of [-1, 1]) {
    for (const z of [-1, 1]) {
      const w = cyl(g, 0.034, 0.034, 0.03, [s * 0.19, 0.036, z * 0.085], wheel, [Math.PI / 2, 0, 0]);
      w.castShadow = true;
    }
    cyl(g, 0.008, 0.008, W - 0.03, [s * 0.19, 0.05, 0], metal, [Math.PI / 2, 0, 0]); // axle
    box(g, [0.045, 0.02, 0.06], [s * 0.19, 0.062, 0], metal, 0.004); // truck
  }
  g.traverse((o) => ((o as THREE.Mesh).isMesh ? ((o as THREE.Mesh).castShadow = true) : null));
  return g;
}
