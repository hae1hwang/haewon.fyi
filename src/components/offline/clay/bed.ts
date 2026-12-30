// A round, plush "donut" pet bed in cream bobble-fleece: a fat bolster ring around a soft cushion, like a big cloud.

import * as THREE from "three";
import { canvasTexture, clay } from "./kit";

export const BED_R = 0.42; // radius of the bolster ring's centre line
export const BED_TUBE = 0.17;
export const BED_TOP = 0.11; // how high the cushion's surface is, where the sprite lies

export function makeBed() {
  const g = new THREE.Group();

  // bobbly fleece: rounded bumps in a staggered grid, as a bump map
  const bump = canvasTexture(
    256,
    256,
    (c) => {
      c.fillStyle = "#6a6a6a";
      c.fillRect(0, 0, 256, 256);
      const n = 8;
      const s = 256 / n;
      for (let j = -1; j <= n; j++) {
        for (let i = -1; i <= n; i++) {
          const x = (i + (j % 2 ? 0.5 : 0)) * s + s / 2;
          const y = j * s + s / 2;
          const gr = c.createRadialGradient(x, y, 1, x, y, s * 0.55);
          gr.addColorStop(0, "#ffffff");
          gr.addColorStop(0.7, "#b5b5b5");
          gr.addColorStop(1, "#4a4a4a");
          c.fillStyle = gr;
          c.beginPath();
          c.arc(x, y, s * 0.55, 0, Math.PI * 2);
          c.fill();
        }
      }
    },
    false,
  );
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(14, 4);
  const fleece = clay("#f2e5c9", { rough: 0.95 }).clone();
  fleece.bumpMap = bump;
  fleece.bumpScale = 3.2;
  const fleeceIn = fleece.clone();
  fleeceIn.color = new THREE.Color("#ecdcbc");
  const bump2 = bump.clone();
  bump2.repeat.set(7, 7);
  bump2.needsUpdate = true;
  fleeceIn.bumpMap = bump2;

  // the ring (squashed a little so it sits like a stuffed doughnut)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(BED_R, BED_TUBE, 36, 64), fleece);
  ring.rotation.x = Math.PI / 2;
  ring.scale.set(1, 1, 0.82);
  ring.position.y = BED_TUBE * 0.82;
  ring.castShadow = true;
  ring.receiveShadow = true;
  g.add(ring);

  // the cushion in the middle
  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(BED_R + 0.02, BED_R + 0.02, BED_TOP, 48), fleeceIn);
  cushion.position.y = BED_TOP / 2;
  cushion.castShadow = true;
  cushion.receiveShadow = true;
  g.add(cushion);
  // a soft rounded top edge on the cushion
  const lip = new THREE.Mesh(new THREE.TorusGeometry(BED_R + 0.02, 0.025, 12, 48), fleeceIn);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = BED_TOP;
  g.add(lip);
  return g;
}
