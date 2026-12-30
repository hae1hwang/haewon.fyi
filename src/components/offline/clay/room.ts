// The living room as a clay diorama: two walls and a floor, cut away at the front like a doll house.
// Units are roughly metres. x runs along the right-hand wall, z along the left-hand wall (window wall),
// y is up. The camera looks in from +x, +z.

import * as THREE from "three";
import { TV_H, TV_W } from "./tv";
import { makeSkateboard } from "./skate";
import { add, ball, blob, box, canvasTexture, clay, cyl, pebble, type V3 } from "./kit";

// real-world metres: a 4.8 m square living room with a 2.6 m ceiling
export const ROOM = { W: 4.8, D: 4.8, H: 2.6, T: 0.15 };

export type Obstacle = { x: number; z: number; r: number };

const rand = (() => {
  let s = 7;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
})();

// ---------------------------------------------------------------- textures

// wool rug: checked, with a dense, uneven pile. The same fibres are drawn into a colour map and a bump map.
function rugTexture(bump = false) {
  const N = 1024;
  return canvasTexture(
    N,
    N,
    (g) => {
      let seed = bump ? 3 : 3; // same seed so colour and bump line up
      const rr = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
      g.fillStyle = bump ? "#808080" : "#7d4130";
      g.fillRect(0, 0, N, N);
      const n = 8;
      const cell = N / n;
      const line = 14;
      // pile tone variation, in soft patches
      if (!bump) {
        for (let i = 0; i < 160; i++) {
          const x = rr() * N;
          const y = rr() * N;
          const gr = g.createRadialGradient(x, y, 0, x, y, 40 + rr() * 60);
          const dark = rr() < 0.5;
          gr.addColorStop(0, dark ? "rgba(60,20,10,0.16)" : "rgba(190,110,80,0.14)");
          gr.addColorStop(1, "rgba(0,0,0,0)");
          g.fillStyle = gr;
          g.fillRect(x - 100, y - 100, 200, 200);
        }
      }
      // cream stripes (a tufted band, so a bit rougher edged)
      for (let i = 0; i <= n; i++) {
        const p = i * cell;
        g.fillStyle = bump ? "#9a9a9a" : "#ecdcc0";
        g.fillRect(p - line / 2, 0, line, N);
        g.fillRect(0, p - line / 2, N, line);
      }
      // wool fibres: thousands of short curly strokes in every direction
      for (let i = 0; i < 26000; i++) {
        const x = rr() * N;
        const y = rr() * N;
        const ang = rr() * Math.PI * 2;
        const len = 5 + rr() * 9;
        const cx = x + Math.cos(ang + 0.8) * len * 0.5;
        const cy = y + Math.sin(ang + 0.8) * len * 0.5;
        g.lineWidth = 1 + rr() * 1.4;
        if (bump) {
          const v = Math.floor(70 + rr() * 130);
          g.strokeStyle = `rgb(${v},${v},${v})`;
        } else {
          const t = rr();
          g.strokeStyle = t < 0.4 ? "rgba(60,22,12,0.35)" : t < 0.7 ? "rgba(170,100,70,0.3)" : "rgba(236,215,185,0.22)";
        }
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(cx, cy, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        g.stroke();
      }
    },
    !bump,
  );
}

// New York seen through the window: Chrysler and Empire State in the distance, brick buildings nearer.
// The same plan is drawn for day (golden hour) and night; the night one also reports where its lit windows are.
function drawCity(g: CanvasRenderingContext2D, night: boolean, lights: [number, number][]) {
  let seed = 11;
  const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const Wc = 1024;
  const Hc = 512;
  const sky = g.createLinearGradient(0, 0, 0, Hc);
  if (night) {
    sky.addColorStop(0, "#0a0e2c");
    sky.addColorStop(0.55, "#2b2459");
    sky.addColorStop(1, "#7a456a");
  } else {
    sky.addColorStop(0, "#7fb0dc");
    sky.addColorStop(0.45, "#f3cf9e");
    sky.addColorStop(1, "#ffc98a");
  }
  g.fillStyle = sky;
  g.fillRect(0, 0, Wc, Hc);
  if (!night) {
    const glow = g.createRadialGradient(760, 330, 10, 760, 330, 420);
    glow.addColorStop(0, "rgba(255,170,80,0.55)");
    glow.addColorStop(1, "rgba(255,170,80,0)");
    g.fillStyle = glow;
    g.fillRect(0, 0, Wc, Hc);
  }
  const lit = (x: number, y: number, w: number, h: number, chance: number) => {
    const on = r() < chance;
    if (!night) return;
    if (on) {
      g.fillStyle = "#ffcf7a";
      g.fillRect(x, y, w, h);
      if (lights.length < 260) lights.push([x + w / 2, y + h / 2]);
    }
  };

  // far fillers (hazy midtown blocks)
  let x = -10;
  while (x < Wc) {
    const w = 40 + r() * 50;
    const top = 195 + r() * 95;
    g.fillStyle = night ? "#1a1941" : "#cba291";
    g.fillRect(x, top, w, Hc - top);
    // classic setbacks: a stepped crown on the taller blocks, a water tower on some
    const step = r();
    if (step < 0.6 && w > 55) {
      g.fillRect(x + w * 0.18, top - 16, w * 0.64, 17);
      if (step < 0.3) g.fillRect(x + w * 0.34, top - 28, w * 0.32, 13);
    } else if (step > 0.85) {
      g.fillRect(x + w * 0.3, top - 15, 14, 12);
      g.beginPath();
      g.moveTo(x + w * 0.3 - 1, top - 15);
      g.lineTo(x + w * 0.3 + 7, top - 22);
      g.lineTo(x + w * 0.3 + 15, top - 15);
      g.fill();
    }
    for (let wy = top + 8; wy < 440; wy += 11) for (let wx = x + 5; wx < x + w - 6; wx += 9) lit(wx, wy, 3, 4, 0.18);
    x += w + 2;
  }

  // Chrysler Building (left) and Empire State Building (right)
  const tower = (fill: string) => {
    g.fillStyle = fill;
  };
  const body = night ? "#1a1941" : "#c79d8b";
  const LS = 1.06;
  const lift = 50;
  const pushL = (cx: number, dx: number, px: number, py: number) => lights.push([cx + dx + (px - cx) * LS, Hc + lift + (py - Hc) * LS]);
  const enter = (cx: number, dx: number) => {
    g.save();
    g.translate(cx + dx, Hc + lift);
    g.scale(LS, LS);
    g.translate(-cx, -Hc);
  };
  const glint = night ? "#ffe9b8" : "#f0d6bf";
  // Chrysler
  enter(330, 170); // sits in the middle pane, clear of the window bars
  tower(body);
  g.fillRect(300, 232, 60, Hc - 232);
  g.fillRect(306, 160, 48, 80);
  g.fillStyle = night ? "#d9bd85" : glint;
  for (let i = 0; i < 5; i++) {
    const rad = 26 - i * 4.6;
    g.beginPath();
    g.arc(330, 168 - i * 8, rad, Math.PI, 0);
    g.closePath();
    g.fillStyle = i % 2 ? body : night ? "#cdb07a" : "#e2c3ad";
    g.fill();
  }
  g.fillStyle = night ? "#ffe9b8" : glint;
  g.beginPath();
  g.moveTo(327, 130);
  g.lineTo(330, 72);
  g.lineTo(333, 130);
  g.fill();
  if (night) {
    g.fillStyle = "#cdb07a";
    for (let wy = 172; wy < 232; wy += 9) g.fillRect(312, wy, 36, 2);
    pushL(330, 170, 330, 100);
    pushL(330, 170, 330, 150);
  }
  g.restore();
  // Empire State
  enter(644, 186); // sits in the right pane
  tower(body);
  g.fillRect(596, 270, 96, Hc - 270);
  g.fillRect(610, 208, 68, 70);
  g.fillRect(620, 168, 48, 44);
  g.fillRect(629, 136, 30, 36);
  g.fillRect(636, 104, 16, 36);
  g.fillStyle = night ? "#d9bd85" : glint;
  g.beginPath();
  g.moveTo(640, 106);
  g.lineTo(644, 56);
  g.lineTo(648, 106);
  g.fill();
  g.fillRect(643, 40, 2, 20);
  if (night) {
    for (const [ty, th, tx, tw] of [[208, 70, 610, 68], [168, 44, 620, 48], [136, 36, 629, 30], [104, 36, 636, 16]] as const) {
      g.fillStyle = "#d9b676";
      g.fillRect(tx + 2, ty + 3, tw - 4, 4);
      for (let wy = ty + 12; wy < ty + th - 2; wy += 9) {
        g.fillStyle = "#e8bd70";
        for (let wx = tx + 4; wx < tx + tw - 4; wx += 8) if (r() < 0.55) g.fillRect(wx, wy, 3, 4);
      }
    }
    pushL(644, 186, 644, 62);
    pushL(644, 186, 644, 118);
    pushL(644, 186, 640, 190);
  }
  g.restore();

  // nearer brick buildings
  const palette = night ? ["#2c1f33", "#35222f", "#281d30", "#30243a"] : ["#c68a5e", "#b46a4a", "#d3a578", "#b87455", "#cf9c70"];
  x = -20;
  while (x < Wc) {
    const w = 110 + r() * 110;
    const top = 300 + r() * 70;
    g.fillStyle = palette[Math.floor(r() * palette.length)];
    g.fillRect(x, top, w, Hc - top);
    if (r() < 0.45) {
      // rooftop water tower
      const wx0 = x + 14 + r() * (w - 50);
      g.fillStyle = night ? "#1b1530" : "#8a6048";
      g.fillRect(wx0, top - 17, 17, 14);
      g.beginPath();
      g.moveTo(wx0 - 1, top - 17);
      g.lineTo(wx0 + 8.5, top - 26);
      g.lineTo(wx0 + 18, top - 17);
      g.fill();
      g.fillRect(wx0 + 2, top - 4, 2, 4);
      g.fillRect(wx0 + 13, top - 4, 2, 4);
      g.fillStyle = palette[0];
    }
    if (!night) {
      g.fillStyle = "rgba(255,190,110,0.18)";
      g.fillRect(x + w - 22, top, 22, Hc - top); // sunlit edge
    }
    for (let wy = top + 14; wy < 470; wy += 17) {
      for (let wx = x + 8; wx < x + w - 10; wx += 15) {
        if (night) lit(wx, wy, 7, 9, 0.35);
        else {
          r();
          g.fillStyle = "rgba(90,55,40,0.3)";
          g.fillRect(wx, wy, 7, 9);
        }
      }
    }
    x += w + 5;
  }
}

function cityTextures() {
  const lights: [number, number][] = [];
  const day = canvasTexture(1024, 512, (g) => drawCity(g, false, []));
  const night = canvasTexture(1024, 512, (g) => drawCity(g, true, lights));
  return { day, night, lights };
}

function ribTexture() {
  return canvasTexture(16, 256, (g) => {
    g.fillStyle = "#f6ead2";
    g.fillRect(0, 0, 16, 256);
    g.fillStyle = "rgba(150,110,70,0.55)";
    for (let y = 6; y < 256; y += 8) g.fillRect(0, y, 16, 1.6);
  });
}

// ---------------------------------------------------------------- extra textures + helpers

function archTexture() {
  return canvasTexture(128, 160, (g) => {
    g.fillStyle = "#efe3cc";
    g.fillRect(0, 0, 128, 160);
    g.strokeStyle = "#cdbb9d";
    g.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      const r = 58 - i * 11;
      g.beginPath();
      g.moveTo(64 - r, 160);
      g.lineTo(64 - r, 70);
      g.arc(64, 70, r, Math.PI, 0);
      g.lineTo(64 + r, 160);
      g.stroke();
    }
  });
}

// ---- the floor: a layer of 45 cm boards sitting on a base slab. One plan feeds both the texture and the 3D board edges.
const PLANK_M = 0.45;
const FLOOR_COLS = ["#e0a265", "#d79a5e", "#e6ac70", "#d29058", "#dca065"];
type Board = { row: number; x0: number; len: number; col: number }; // x0 / len in texture pixels (1024 px = 4.8 m)
function floorPlan(): Board[] {
  let seed = 5;
  const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const out: Board[] = [];
  const rows = Math.ceil(4.8 / PLANK_M);
  for (let row = 0; row < rows; row++) {
    let x = -r() * 500;
    while (x < 1024) {
      const len = 380 + r() * 420;
      out.push({ row, x0: x, len, col: Math.floor(r() * FLOOR_COLS.length) });
      x += len;
    }
  }
  return out;
}

// glossy planks like the reference: wavy two-tone "watery" figure on every board, faint seams
function floorTexture(plan: Board[]) {
  const px = 1024;
  return canvasTexture(px, px, (g) => {
    const plank = (PLANK_M / 4.8) * px;
    g.fillStyle = "#a8683a";
    g.fillRect(0, 0, px, px);
    const wave = (x0: number, x1: number, yc: number, amp: number, color: string) => {
      const ph = rand() * 6;
      const f1 = 0.012 + rand() * 0.012;
      const f2 = 0.04 + rand() * 0.03;
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(x0, yc);
      for (let x = x0; x <= x1; x += 4) g.lineTo(x, yc - amp * (0.55 + 0.45 * Math.sin(x * f1 + ph)) - 3 * Math.sin(x * f2 + ph * 2));
      for (let x = x1; x >= x0; x -= 4) g.lineTo(x, yc + amp * (0.55 + 0.45 * Math.sin(x * f1 * 1.3 + ph * 1.7)) + 3 * Math.sin(x * f2 + ph));
      g.closePath();
      g.fill();
    };
    for (const b of plan) {
      const y = b.row * plank;
      g.fillStyle = FLOOR_COLS[b.col];
      g.fillRect(b.x0, y, b.len, plank);
      g.save();
      g.beginPath();
      g.rect(b.x0, y, b.len, plank);
      g.clip();
      for (let k = 0; k < 4; k++) wave(b.x0, b.x0 + b.len, y + plank * (0.2 + 0.2 * k), 8 + rand() * 8, "rgba(255,226,170,0.42)");
      for (let k = 0; k < 4; k++) wave(b.x0, b.x0 + b.len, y + plank * (0.25 + 0.18 * k), 6 + rand() * 8, "rgba(150,82,32,0.3)");
      g.restore();
    }
  });
}

function tubeBetween(parent: THREE.Object3D, a: V3, b: V3, r: number, mat: THREE.Material) {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const m = add(parent, new THREE.CylinderGeometry(r, r, va.distanceTo(vb), 10), mat, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  return m;
}

// ---------------------------------------------------------------- the room (everything in metres, real product sizes)

export const BOARD_SCALE = 1.5; // the skateboard is drawn at this size everywhere
export function buildRoom() {
  const { W, D, H, T } = ROOM;
  const g = new THREE.Group();
  const obstacles: Obstacle[] = [];

  const BOARD = 0.11; // thickness of the flooring layer; the base slab sits under it
  const wallMat = clay("#f1e3cb");
  const trimMat = clay("#f7eddb");
  const blackFrame = clay("#25262a", { rough: 0.5, bump: 0.1 });
  const chrome = clay("#d8dce2", { rough: 0.25, metal: 0.8, bump: 0 });

  // floor slab and a glossy oak plank floor
  box(g, [W + T, 0.2, D + T], [(W - T) / 2, -(BOARD + 0.1), (D - T) / 2], clay("#e8d5b0"), 0.003);
  const plan = floorPlan();
  const floorMat = new THREE.MeshPhysicalMaterial({ map: floorTexture(plan), roughness: 0.38, clearcoat: 0.4, clearcoatRoughness: 0.3, envMapIntensity: 1.3 });

  const toM = 4.8 / 1024;
  let hs = 23;
  const hr = () => ((hs = (hs * 16807) % 2147483647) - 1) / 2147483646;
  for (const b of plan) {
    const xa = Math.max(0, b.x0 * toM);
    const xb = Math.min(W, (b.x0 + b.len) * toM);
    if (xb - xa < 0.02) continue;
    const za = b.row * PLANK_M;
    const zb = Math.min(D, za + PLANK_M);
    const lipX = 0; // the boards overhang the base a little at the two front edges
    const lipZ = 0;
    // hand-laid: every board gets its own gap, a hair of twist and a hair of height
    const gx = 0.006 + hr() * 0.012;
    const gz = 0.006 + hr() * 0.012;
    const bm = box(g, [xb - xa - gx + lipX, BOARD, zb - za - gz + lipZ], [(xa + xb) / 2 + lipX / 2 + (hr() - 0.5) * 0.006, -BOARD / 2 + (hr() - 0.5) * 0.003, (za + zb) / 2 + lipZ / 2 + (hr() - 0.5) * 0.006], floorMat, 0.022);
    bm.rotation.y = (hr() - 0.5) * 0.008;
  }
  // dark underlay so the gaps between boards read as deep seams
  const under = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ color: "#240f04", roughness: 0.9 }));
  under.rotation.x = -Math.PI / 2;
  under.position.set(W / 2, -BOARD + 0.004, D / 2);
  under.receiveShadow = true;
  g.add(under);

  // walls: TV wall along x, window wall along z with the window cut out
  box(g, [W + T, H + BOARD, T], [(W - T) / 2, (H - BOARD) / 2, -T / 2], wallMat, 0.04);
  const wz0 = 0.6;
  const wz1 = 4.4;
  const wy0 = 0.85;
  const wy1 = 2.1;
  // the window wall is one solid piece with the window cut clean through it (no seams)
  const BV = 0.04; // soft rounded edges, like a Blender bevel
  const wallShape = new THREE.Shape();
  wallShape.moveTo(-0.02, -BOARD + BV);
  wallShape.lineTo(D - BV, -BOARD + BV);
  wallShape.lineTo(D - BV, H - BV);
  wallShape.lineTo(-0.02, H - BV);
  wallShape.closePath();
  const hole = new THREE.Path(); // the bevel eats into the opening, so it is drawn a little bigger
  hole.moveTo(wz0 - BV, wy0 - BV);
  hole.lineTo(wz0 - BV, wy1 + BV);
  hole.lineTo(wz1 + BV, wy1 + BV);
  hole.lineTo(wz1 + BV, wy0 - BV);
  hole.closePath();
  wallShape.holes.push(hole);
  const winWall = new THREE.Mesh(new THREE.ExtrudeGeometry(wallShape, { depth: T - 2 * BV, bevelEnabled: true, bevelThickness: BV, bevelSize: BV, bevelSegments: 6, curveSegments: 4 }), wallMat);
  winWall.rotation.y = -Math.PI / 2;
  winWall.position.x = -BV;
  winWall.castShadow = true;
  winWall.receiveShadow = true;
  g.add(winWall);

  // soft contact shadow where the walls meet the floor
  const aoTex = canvasTexture(
    4,
    64,
    (g2) => {
      const gr = g2.createLinearGradient(0, 0, 0, 64);
      gr.addColorStop(0, "rgba(255,255,255,1)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g2.fillStyle = gr;
      g2.fillRect(0, 0, 4, 64);
    },
    false,
  );
  const aoMat = new THREE.MeshBasicMaterial({ color: "#4a2208", alphaMap: aoTex, transparent: true, opacity: 0.34, depthWrite: false });
  const ao1 = new THREE.Mesh(new THREE.PlaneGeometry(W, 0.6), aoMat);
  ao1.rotation.x = -Math.PI / 2;
  ao1.position.set(W / 2, 0.008, 0.3);
  g.add(ao1);
  const ao2 = new THREE.Mesh(new THREE.PlaneGeometry(D, 0.6), aoMat);
  ao2.rotation.set(-Math.PI / 2, 0, 0);
  ao2.rotation.order = "YXZ";
  ao2.rotation.y = Math.PI / 2;
  ao2.position.set(0.3, 0.008, D / 2);
  g.add(ao2);

  // window with black frame and a city behind it
  const fx = -T / 2;
  const wmid = (wy0 + wy1) / 2;
  const frame = (size: V3, pos: V3) => box(g, size, pos, blackFrame, 0.01);
  frame([0.08, 0.06, wz1 - wz0], [fx, wy0 + 0.03, (wz0 + wz1) / 2]);
  frame([0.08, 0.06, wz1 - wz0], [fx, wy1 - 0.03, (wz0 + wz1) / 2]);
  frame([0.08, wy1 - wy0, 0.06], [fx, wmid, wz0 + 0.03]);
  frame([0.08, wy1 - wy0, 0.06], [fx, wmid, wz1 - 0.03]);
  for (let i = 1; i <= 2; i++) frame([0.06, wy1 - wy0, 0.05], [fx, wmid, wz0 + ((wz1 - wz0) * i) / 3]);
  frame([0.06, 0.05, wz1 - wz0], [fx, wmid + 0.08, (wz0 + wz1) / 2]);
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(wz1 - wz0, wy1 - wy0),
    new THREE.MeshStandardMaterial({ color: "#d6ecf5", transparent: true, opacity: 0.16, roughness: 0.05 }),
  );
  glass.rotation.y = Math.PI / 2;
  glass.position.set(fx, wmid, (wz0 + wz1) / 2);
  g.add(glass);
  // the sill stops where the curtains begin, so it never shows through them
  box(g, [0.18, 0.05, 3.22], [0.07, wy0 + 0.01, 2.37], trimMat, 0.02); // empty sill

  let sash: THREE.Group | null = null;
  let sashLift = 0;
  // ----------------------------------------------------------- leftmost window: the lower sash slides up; closed, it sits exactly on the fixed frame like the other panes
  {
    const zL = wz0 + ((wz1 - wz0) * 2) / 3; // centre of the right-hand mullion
    const zR = wz1 - 0.03; // centre of the frame edge
    const yB = wy0 + 0.03; // centre of the bottom bar
    const yT = wmid + 0.08; // centre of the horizontal bar
    const sx = fx + 0.012;
    sash = new THREE.Group();
    g.add(sash);
    sashLift = (yT - yB) * 0.46;
    const bar = (size: V3, pos: V3) => box(sash!, size, [sx, pos[1], pos[2]], blackFrame, 0.008);
    bar([0.07, 0.06, zR - zL], [0, yB, (zL + zR) / 2]);
    bar([0.07, 0.05, zR - zL], [0, yT, (zL + zR) / 2]);
    bar([0.07, yT - yB, 0.06], [0, (yB + yT) / 2, zL]);
    bar([0.07, yT - yB, 0.06], [0, (yB + yT) / 2, zR]);
    const sashGlass = new THREE.Mesh(new THREE.PlaneGeometry(zR - zL, yT - yB - 0.06), new THREE.MeshStandardMaterial({ color: "#d6ecf5", transparent: true, opacity: 0.16, roughness: 0.05, depthWrite: false }));
    sashGlass.rotation.y = Math.PI / 2;
    sashGlass.position.set(sx, (yB + yT) / 2, (zL + zR) / 2);
    sash.add(sashGlass);
  }

  let windCurtains: (wind: number, t: number) => void = () => {};
  // ----------------------------------------------------------- dreamy linen curtains on a black rod, either side of the sofa
  {
    const rodY = 2.38;
    const rodX = 0.075;
    const rod = clay("#1d1d20", { rough: 0.45, bump: 0 });
    tubeBetween(g, [rodX, rodY, 0.03], [rodX, rodY, D - 0.03], 0.013, rod);
    ball(g, 0.03, [rodX, rodY, 0.02], rod);
    ball(g, 0.03, [rodX, rodY, D - 0.02], rod);
    const linen = new THREE.MeshPhysicalMaterial({
      color: "#f6efdc",
      roughness: 1,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      sheen: 1,
      sheenRoughness: 0.8,
      sheenColor: new THREE.Color("#fff6e2"),
      emissive: new THREE.Color("#ffe8bd"),
      emissiveIntensity: 0.16,
    });
    type Panel = { geo: THREE.PlaneGeometry; za: number; w: number; hgt: number; pleats: number; billow: number; sway: number; slideDir: number; ts: Float32Array; ss: Float32Array };
    const panels: Panel[] = [];
    // gusts come as separate puffs: a quick lift, a slow settle, and calm in between (like the reference: it hangs straight, then the
    // free lower part of the cloth is flung out and sideways, and falls back)
    const burst = (t: number) => {
      const a = Math.pow(0.5 + 0.5 * Math.sin(t * 0.62), 2.4);
      const b = Math.pow(0.5 + 0.5 * Math.sin(t * 1.07 + 2.0), 2.4);
      return Math.min(1, 0.08 + 1.0 * Math.max(a, b * 0.85));
    };
    const shape = (pn: Panel, wind: number, t: number) => {
      const pos = pn.geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const tt = pn.ts[i];
        const sv = pn.ss[i];
        const hang = 1 - sv; // 0 at the rod, 1 at the floor
        const fold = 0.038 * Math.sin(tt * pn.pleats * Math.PI * 2) * (0.7 + 0.5 * hang);
        // the puff reaches the lower cloth a moment after the upper, so the swing travels down it, and the hem is flung out the most
        const bf = burst(t - sv * 0.45 + tt * 0.12) * wind;
        const swing = pn.billow * 0.7 * bf * Math.pow(hang, 1.45);
        // a little quicker flutter on top, strongest on the free lower cloth
        const flutter = pn.sway * 0.05 * bf * Math.pow(hang, 1.3) * Math.sin(t * 5.6 - sv * 4.5 + tt * 3.3) * (0.5 + 0.5 * tt);
        const drift = pn.sway * 0.03 * wind * hang * Math.sin(t * 0.8 + tt * 2.0); // the right-hand curtain just stirs in place
        const lift = swing + flutter + drift;
        // the pleats stay vertical folds, and they deepen as the cloth fills with air
        const deepen = 1 + 2.0 * Math.min(1, Math.max(0, lift) / 0.4);
        // the swung cloth also slides sideways along the wall, so the hem sweeps out on a diagonal rather than bowing
        const side = pn.billow * 0.18 * bf * Math.pow(hang, 1.45) * pn.slideDir;
        const yy = sv * pn.hgt;
        const zz = pn.za + tt * pn.w + side;
        pos.setXYZ(i, rodX + 0.02 + fold * deepen + lift, yy, zz);
      }
      pos.needsUpdate = true;
      pn.geo.computeVertexNormals();
    };
    const panel = (za: number, zb: number, pleats: number, billow: number, sway: number, slideDir: number) => {
      const w = zb - za;
      const hgt = rodY - 0.01;
      const geo = new THREE.PlaneGeometry(w, hgt, 56, 60);
      const pos = geo.attributes.position;
      const ts = new Float32Array(pos.count);
      const ss = new Float32Array(pos.count);
      for (let i = 0; i < pos.count; i++) {
        ts[i] = (pos.getX(i) + w / 2) / w;
        ss[i] = (pos.getY(i) + hgt / 2) / hgt;
      }
      const pn: Panel = { geo, za, w, hgt, pleats, billow, sway, slideDir, ts, ss };
      panels.push(pn);
      shape(pn, 0, 0);
      const m = new THREE.Mesh(geo, linen);
      m.castShadow = true;
      g.add(m);
      for (let k = 0; k <= pleats * 2; k++) {
        const t = k / (pleats * 2);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.006, 8, 18), rod);
        ring.position.set(rodX, rodY, za + 0.02 + t * (w - 0.04));
        g.add(ring);
      }
    };
    panel(0.14, 0.74, 4, 0.06, 0.45, 1); // right of the sofa (by the corner table)
    panel(4.04, 4.66, 4, 1, 1.0, -1); // left of the sofa, by the open window: billows and sways
    windCurtains = (wind: number, t: number) => {
      for (const pn of panels) shape(pn, wind, t);
    };
  }

  const ct2 = cityTextures();
  const cityPlane = (map: THREE.Texture, x: number, transparent: boolean) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 1.5), new THREE.MeshBasicMaterial({ map, toneMapped: false, transparent, opacity: transparent ? 0 : 1 }));
    m.rotation.y = Math.PI / 2;
    m.position.set(x, 0.4, 1.3);
    g.add(m);
    return m;
  };
  cityPlane(ct2.day, -1.2, false);
  const nightCity = cityPlane(ct2.night, -1.19, true);
  nightCity.visible = false;
  // twinkling lights: the lit windows of the night skyline, in six groups that pulse out of step
  const twinkle: THREE.Points[] = [];
  for (let k = 0; k < 6; k++) {
    const pts = ct2.lights.filter((_, i) => i % 6 === k);
    const arr = new Float32Array(pts.length * 3);
    pts.forEach(([u, v], i) => {
      arr[i * 3] = -1.18;
      arr[i * 3 + 1] = 0.4 + (0.5 - v / 512) * 1.5;
      arr[i * 3 + 2] = 1.3 - (u / 1024 - 0.5) * 4.0;
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    const pm = new THREE.PointsMaterial({ color: 0xffc971, size: 2.6, sizeAttenuation: false, transparent: true, depthWrite: false, opacity: 0, toneMapped: false });
    const pt = new THREE.Points(geo, pm);
    pt.visible = false;
    g.add(pt);
    twinkle.push(pt);
  }

  // ----------------------------------------------------------- rug: RugsUSA Melrose checked, 9' x 12' (2.74 x 3.66 m), long side along z, like the sofa
  const rugTex = rugTexture();
  const rugBump = rugTexture(true);
  for (const t of [rugTex, rugBump]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 3.66 / 2.74);
    t.anisotropy = 8;
  }
  const rugMat = new THREE.MeshPhysicalMaterial({ map: rugTex, bumpMap: rugBump, bumpScale: 2.2, roughness: 1, sheen: 1, sheenRoughness: 0.9, sheenColor: new THREE.Color("#d9a68a") });
  box(g, [2.74, 0.022, 3.66], [2.2, 0.011, 2.45], clay("#7d4130", { rough: 1, bump: 0 }), 0.01); // thick wool edge
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 3.62), rugMat);
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(2.2, 0.0225, 2.45); // starts 15 cm in front of the USM (its front is at z = 0.47)
  rug.receiveShadow = true;
  g.add(rug);
  // wool pile: stacked "shells" that each keep only some of the fibres, so the pile has real height, strands and a fuzzy edge
  const fibreTex = canvasTexture(
    256,
    256,
    (g2) => {
      let sd = 17;
      const r2 = () => ((sd = (sd * 16807) % 2147483647) - 1) / 2147483646;
      g2.fillStyle = "#000";
      g2.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 256 * 256; i++) {
        const v = Math.floor(r2() * 255);
        g2.fillStyle = `rgb(${v},${v},${v})`;
        g2.fillRect(i % 256, Math.floor(i / 256), 1, 1);
      }
    },
    false,
  );
  fibreTex.wrapS = fibreTex.wrapT = THREE.RepeatWrapping;
  fibreTex.repeat.set(2.7 / 0.16, 3.62 / 0.16);
  fibreTex.magFilter = THREE.NearestFilter;
  const pileGeo = new THREE.PlaneGeometry(2.7, 3.62);
  const SHELLS = 10;
  const PILE = 0.03;
  for (let i = 1; i <= SHELLS; i++) {
    const k = i / SHELLS;
    const shade = 0.55 + 0.5 * k;
    const m = new THREE.MeshStandardMaterial({ map: rugTex, color: new THREE.Color(shade, shade * 0.97, shade * 0.95), alphaMap: fibreTex, alphaTest: 0.12 + 0.8 * k, roughness: 1, side: THREE.DoubleSide });
    const shell = new THREE.Mesh(pileGeo, m);
    shell.rotation.x = -Math.PI / 2;
    shell.position.set(2.2, 0.0225 + PILE * k, 2.45);
    g.add(shell);
  }

  // a fine woven-fabric bump, so upholstery reads as cloth rather than smooth clay
  const weaveBump = (rep: number) => {
    const t = canvasTexture(128, 128, (c) => {
      c.fillStyle = "#808080";
      c.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 4) {
        for (let x = 0; x < 128; x += 4) {
          const o = ((x + y) / 4) % 2 === 0;
          c.fillStyle = o ? "#b4b4b4" : "#505050";
          c.fillRect(x, y, 4, 4);
          c.fillStyle = o ? "#cfcfcf" : "#707070";
          c.fillRect(x + 1, y + 1, 2, 2);
        }
      }
      for (let i = 0; i < 2500; i++) {
        const v = 100 + Math.floor(Math.random() * 70);
        c.fillStyle = `rgb(${v},${v},${v})`;
        c.fillRect(Math.random() * 128, Math.random() * 128, 1, 1);
      }
    }, false);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rep, rep);
    return t;
  };
  const fabric = (color: string, rep: number, rough = 0.95) => {
    const m = clay(color, { rough }).clone();
    m.bumpMap = weaveBump(rep);
    m.bumpScale = 2.2;
    return m;
  };

  // ----------------------------------------------------------- Vetsak 3-seater: 272 x 115 x 60 cm, seat 37 cm
  const sage = fabric("#86a08a", 14);
  const sageDark = fabric("#789480", 14);
  const sofaL = 2.72;
  const sofaZ1 = 3.71; // starts a foot (30 cm) from the corner table
  const sofaC = sofaZ1 - sofaL / 2;
  const vet = new THREE.Group();
  vet.scale.setScalar(1.05); // 5% bigger, scaled about its wall-flush start corner
  vet.position.set(0, 0, (sofaZ1 - sofaL) * (1 - 1.05));
  g.add(vet);
  // a Vetsak-style modular sofa: two pillowy seat modules in front of two tall back modules. Each is its own rounded block,
  // set flush against its neighbours, so the soft edges themselves make the creases and the shadows between them
  const armW = 0.3; // the chunky left arm takes the end of the run, so the sofa keeps its overall length
  const lm = (sofaL - armW) / 2;
  const z0 = sofaZ1 - sofaL; // the far (right-hand) end
  for (const i of [0, 1]) {
    const zc = z0 + lm / 2 + i * lm;
    box(vet, [0.84, 0.4, lm], [0.73, 0.2, zc], sageDark, 0.12); // seat module
    box(vet, [0.36, 0.7, lm], [0.2, 0.35, zc], sage, 0.12); // back module
  }
  box(vet, [1.13, 0.6, armW], [0.585, 0.3, sofaZ1 - armW / 2], sage, 0.12); // arm, same height as in the reference photo: above the seat, below the back
  for (const z of [sofaC - 0.9, sofaC, sofaC + 0.9]) obstacles.push({ x: 0.6, z, r: 0.75 });
  blob(g, 0.7, sofaC, 0.9, 1.5, 0.28);

  // ----------------------------------------------------------- Dims Caldera black side table (one tier), nearly flush in the corner
  // (no spec found: about 62 cm square, lowered to the Vetsak's 37 cm seat height, sized from the photo)
  const ebony = clay("#1f2124", { rough: 0.55 });
  const stx = 0.39;
  const stz = 0.39;
  const stS = 0.62;
  box(g, [stS, 0.045, stS], [stx, 0.3475, stz], ebony, 0.018);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) box(g, [0.05, 0.325, 0.05], [stx + dx * (stS / 2 - 0.04), 0.1625, stz + dz * (stS / 2 - 0.04)], ebony, 0.015);
  cyl(g, 0.22, 0.22, 0.006, [stx, 0.373, stz], clay("#17181a", { rough: 0.6 }));
  blob(g, stx, stz, 0.55, 0.55, 0.28);
  obstacles.push({ x: stx, z: stz, r: 0.42 });

  // ----------------------------------------------------------- 65" TV and the 150 x 35 x 50 cm USM Haller console
  const tvx = 1.59; // console starts about half a foot (14 cm) from the corner table
  box(g, [1.45, 0.83, 0.04], [tvx, 1.3, 0.07], clay("#121016", { rough: 0.2, bump: 0 }), 0.015);
  box(g, [1.4, 0.78, 0.01], [tvx, 1.3, 0.095], clay("#1a1424", { rough: 0.08, bump: 0, metal: 0.2 }), 0.005);
  // the screen the easter egg plays on: dark and hidden until he sits down with a controller
  const tvCanvas = document.createElement("canvas");
  tvCanvas.width = TV_W;
  tvCanvas.height = TV_H;
  const tvTex = new THREE.CanvasTexture(tvCanvas);
  tvTex.colorSpace = THREE.SRGBColorSpace;
  const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.78), new THREE.MeshBasicMaterial({ map: tvTex, toneMapped: false }));
  tvScreen.position.set(tvx, 1.3, 0.102);
  tvScreen.visible = false;
  g.add(tvScreen);
  const tvLight = new THREE.PointLight(0x9db4ff, 0, 0, 1.4); // lit from the start (at 0) so switching it on never recompiles the room
  tvLight.position.set(tvx, 1.3, 0.75);
  g.add(tvLight);
  const controllerHits: THREE.Mesh[] = [];
  // an open book for the reading easter egg: two page blocks in a shallow V over a cover, with faint lines of text
  const openBook = new THREE.Group();
  const openCover = clay("#b5533c", { rough: 0.6, bump: 0.1 });
  const pageMat = clay("#f6edd6", { rough: 0.9, bump: 0 });
  const inkMat = clay("#8a7f6a", { rough: 1, bump: 0 });
  for (const side of [-1, 1]) {
    const half = new THREE.Group();
    half.rotation.z = side * 0.32; // outer edges lift towards the reader: the V opens at them
    openBook.add(half);
    box(half, [0.2, 0.012, 0.29], [side * 0.1, -0.012, 0], openCover, 0.004); // cover
    box(half, [0.19, 0.03, 0.27], [side * 0.098, 0.006, 0], pageMat, 0.004); // pages
    for (let i = 0; i < 6; i++) box(half, [0.14, 0.002, 0.006], [side * 0.1, 0.0225, -0.1 + i * 0.04], inkMat, 0.001);
  }
  openBook.visible = false;
  g.add(openBook);
  // things the sprite can pick up and carry off (controllers and books): `kind` decides what he does with them
  const stackBooks: THREE.Object3D[] = []; // the coffee table's books, for the hint outline
  const items: { grp: THREE.Group; parent: THREE.Object3D; pos: THREE.Vector3; rotY: number; scale: number; kind: "game" | "read"; cover?: string }[] = [];
  // the whole TV is a tap target too
  const tvHit = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.9), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  tvHit.position.set(tvx, 1.3, 0.11);
  tvHit.visible = false;
  tvHit.userData.noTip = true; // clicking it plays too, but only the controllers show the hover hint
  g.add(tvHit);
  controllerHits.push(tvHit);
  const usm = new THREE.Group();
  usm.scale.setScalar(1.05); // 5% bigger, scaled about its left end at the wall
  usm.position.set((tvx - 0.75) * (1 - 1.05), 0, 0.06 * (1 - 1.05));
  g.add(usm);
  const usmBlue = clay("#1c45b0", { rough: 0.4, bump: 0.15 });
  const cw = 0.75;
  const cd = 0.35;
  const cx0 = tvx - cw;
  const cz = 0.06 + cd / 2 + 0.01;
  const yb = 0.07;
  const yt = 0.5;
  for (let bay = 0; bay < 2; bay++) {
    const xc = cx0 + bay * cw + cw / 2;
    box(usm, [cw - 0.012, 0.015, cd], [xc, yt, cz], usmBlue, 0.005);
    box(usm, [cw - 0.012, 0.015, cd], [xc, yb, cz], usmBlue, 0.005);
    box(usm, [cw - 0.012, yt - yb, 0.012], [xc, (yt + yb) / 2, cz - cd / 2 + 0.006], usmBlue, 0.005);
    box(usm, [cw - 0.026, yt - yb - 0.026, 0.015], [xc, (yt + yb) / 2, cz + cd / 2], usmBlue, 0.007); // front flap
    box(usm, [0.16, 0.012, 0.018], [xc, yt - 0.04, cz + cd / 2 + 0.012], chrome, 0.004);
  }
  for (let i = 0; i <= 2; i++) {
    const x = cx0 + i * cw;
    for (const y of [yb, yt]) for (const z of [cz - cd / 2, cz + cd / 2]) ball(usm, 0.018, [x, y, z], chrome);
    for (const z of [cz - cd / 2, cz + cd / 2]) tubeBetween(usm, [x, yb, z], [x, yt, z], 0.007, chrome);
    for (const y of [yb, yt]) tubeBetween(usm, [x, y, cz - cd / 2], [x, y, cz + cd / 2], 0.007, chrome);
    for (const z of [cz - cd / 2, cz + cd / 2]) cyl(usm, 0.01, 0.013, 0.07, [x, 0.035, z], chrome);
  }
  for (const y of [yb, yt]) for (const z of [cz - cd / 2, cz + cd / 2]) tubeBetween(usm, [cx0, y, z], [cx0 + 2 * cw, y, z], 0.007, chrome);
  obstacles.push({ x: tvx - 0.35, z: 0.35, r: 0.45 }, { x: tvx + 0.35, z: 0.35, r: 0.45 });

  // ----------------------------------------------------------- Sonali oval coffee table, 140 x 81 x 39 cm, long way
  const oak = clay("#eadfc8", { rough: 0.7, bump: 0.5 });
  const ctx = 2.0;
  const ctz = 2.35;
  const ct = new THREE.Group();
  ct.scale.setScalar(1.05); // 5% bigger, about its centre
  ct.position.set(ctx * (1 - 1.05), 0, ctz * (1 - 1.05));
  g.add(ct);
  pebble(ct, 0.405, 0.7, 0.083, [ctx, 0.345, ctz], oak);
  box(ct, [0.15, 0.3, 0.28], [ctx, 0.15, ctz - 0.38], oak, 0.05); // arched leg
  const archFace = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.3), new THREE.MeshStandardMaterial({ map: archTexture(), roughness: 0.8 }));
  archFace.position.set(ctx + 0.076, 0.15, ctz - 0.38);
  archFace.rotation.y = Math.PI / 2;
  ct.add(archFace);
  ball(ct, 0.15, [ctx, 0.15, ctz + 0.38], oak); // sphere leg
  ball(ct, 0.15, [ctx + 0.03, 0.15, ctz - 0.5], oak); // matching sphere leg on the right end, out where it shows
  blob(g, ctx, ctz, 0.6, 0.95, 0.3);
  for (const dz of [-0.4, 0, 0.4]) obstacles.push({ x: ctx, z: ctz + dz, r: 0.5 });

  // ----------------------------------------------------------- IKEA SOTENÄS in yellow, 86 x 81 x 68 cm, facing the TV
  const chair = new THREE.Group();
  chair.position.set(2.0, 0, 4.05); // same x as the coffee table, so they line up
  chair.rotation.y = Math.PI / 2;
  chair.scale.set(0.66 * 1.05, 0.6 * 1.05, 0.62 * 1.05);
  g.add(chair);
  const yellow = clay("#f0d41a", { rough: 0.8 });
  const shape = new THREE.Shape();
  shape.moveTo(0.55, 0.5);
  shape.quadraticCurveTo(0.3, 0.4, -0.05, 0.38);
  shape.quadraticCurveTo(-0.3, 0.4, -0.42, 0.7);
  shape.quadraticCurveTo(-0.5, 0.88, -0.52, 1.0);
  shape.quadraticCurveTo(-0.6, 0.95, -0.58, 0.8);
  shape.quadraticCurveTo(-0.55, 0.45, -0.3, 0.3);
  shape.quadraticCurveTo(0.1, 0.27, 0.55, 0.38);
  shape.quadraticCurveTo(0.6, 0.45, 0.55, 0.5);
  const shellGeo = new THREE.ExtrudeGeometry(shape, { depth: 1.25, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.07, bevelSegments: 5, curveSegments: 24 });
  shellGeo.translate(0, 0, -0.625);
  add(chair, shellGeo, yellow, [0, 0.14, 0]);
  const rail = (z: number) => {
    const pts: V3[] = [[-0.45, 0.04, z], [0.3, 0.04, z], [0.5, 0.2, z], [0.42, 0.32, z]];
    for (let i = 0; i < pts.length - 1; i++) tubeBetween(chair, pts[i], pts[i + 1], 0.022, yellow);
    for (const p of pts) ball(chair, 0.022, p, yellow);
    tubeBetween(chair, [-0.45, 0.04, z], [-0.3, 0.3, z], 0.022, yellow);
  };
  rail(0.5);
  rail(-0.5);
  tubeBetween(chair, [-0.45, 0.04, 0.5], [-0.45, 0.04, -0.5], 0.022, yellow);
  tubeBetween(chair, [0.3, 0.04, 0.5], [0.3, 0.04, -0.5], 0.022, yellow);
  blob(g, 2.0, 4.05, 0.6, 0.6, 0.28);
  obstacles.push({ x: 2.0, z: 4.05, r: 0.5 });

  // ----------------------------------------------------------- money plant (Pachira) in a stacked cream planter on a wooden cross pedestal
  const mp = new THREE.Group();
  mp.position.set(2.78, 0, 0.36);
  g.add(mp);
  const pine = clay("#d9a066", { rough: 0.7 });
  box(mp, [0.3, 0.06, 0.07], [0, 0.03, 0], pine, 0.02);
  box(mp, [0.07, 0.06, 0.3], [0, 0.03, 0], pine, 0.02);
  box(mp, [0.14, 0.06, 0.14], [0, 0.09, 0], pine, 0.02);
  const potCream = clay("#ebdfcb", { rough: 0.75 });
  ball(mp, 0.17, [0, 0.17, 0], potCream, [1, 0.5, 1]);
  ball(mp, 0.15, [0, 0.27, 0], potCream, [1, 0.5, 1]);
  cyl(mp, 0.12, 0.12, 0.01, [0, 0.32, 0], clay("#4a3a2c"));
  ball(mp, 0.09, [0, 0.4, 0], clay("#7a6a4f"), [1, 1.5, 1]); // swollen trunk base
  const trunkMat = clay("#8a7656", { rough: 0.8 });
  tubeBetween(mp, [0, 0.45, 0], [0.02, 0.78, 0.01], 0.03, trunkMat);
  tubeBetween(mp, [0.02, 0.78, 0.01], [-0.03, 0.95, 0.03], 0.022, trunkMat);
  const mpLeaf = [clay("#2f6b3a", { rough: 0.5 }), clay("#3f7d45", { rough: 0.5 }), clay("#2a5f35", { rough: 0.5 })];
  const clusters: [number, number, number, number][] = [[0.0, 1.0, 0.0, 0], [0.2, 0.9, 0.05, 1], [-0.2, 0.86, 0.1, 2], [0.05, 0.84, -0.2, 3], [-0.08, 0.92, 0.2, 4], [0.18, 0.76, -0.12, 5]];
  clusters.forEach(([cx, cy, cz, ci]) => {
    tubeBetween(mp, [0, 0.8, 0.01], [cx, cy - 0.04, cz], 0.012, trunkMat);
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * Math.PI * 2 + ci;
      const leaf = ball(mp, 0.06, [cx + Math.cos(ang) * 0.1, cy + 0.02 - 0.02 * (k % 2), cz + Math.sin(ang) * 0.1], mpLeaf[(ci + k) % 3], [3.2, 0.2, 1.1], [0, -ang, -0.25]);
      leaf.castShadow = true;
    }
  });
  blob(g, 2.78, 0.36, 0.3, 0.3, 0.28);
  obstacles.push({ x: 2.78, z: 0.4, r: 0.3 });

  // ----------------------------------------------------------- wooden folding screen and green Tokyobike, in the corner right of the USM
  const wood = clay("#d9a35c", { rough: 0.6 });
  const woodDark = clay("#cc9650", { rough: 0.6 });
  const slats = 30;
  for (let i = 0; i < slats; i++) {
    const t = i / (slats - 1);
    box(g, [0.055, 1.85, 0.07], [3.1 + t * 1.55, 0.925, 0.12 + Math.sin(t * Math.PI * 5) * 0.06], i % 2 ? wood : woodDark, 0.02, [0, Math.cos(t * Math.PI * 5) * 0.35, 0]);
  }
  const bike = new THREE.Group();
  bike.position.set(3.9, 0, 0.3);
  bike.rotation.y = Math.PI + 0.08; // handlebars towards the USM
  bike.scale.setScalar(0.8);
  g.add(bike);
  const bikeGreen = clay("#2f5d44", { rough: 0.45 });
  const tyre = clay("#1e1e20");
  const steel = clay("#c9ccd1", { metal: 0.6, rough: 0.35, bump: 0 });
  for (const x of [-0.62, 0.62]) {
    add(bike, new THREE.TorusGeometry(0.43, 0.04, 14, 40), tyre, [x, 0.47, 0]);
    add(bike, new THREE.TorusGeometry(0.4, 0.012, 8, 40), steel, [x, 0.47, 0]).castShadow = false;
    ball(bike, 0.045, [x, 0.47, 0], steel);
  }
  const frameTube = (a: V3, b: V3) => tubeBetween(bike, a, b, 0.024, bikeGreen);
  frameTube([-0.62, 0.47, 0], [-0.18, 0.5, 0]);
  frameTube([-0.18, 0.5, 0], [-0.3, 1.0, 0]);
  frameTube([-0.3, 1.0, 0], [0.4, 0.96, 0]);
  frameTube([-0.18, 0.5, 0], [0.4, 0.96, 0]);
  frameTube([0.4, 0.96, 0], [0.62, 0.47, 0]);
  frameTube([-0.3, 1.0, 0], [-0.62, 0.47, 0]);
  frameTube([0.4, 0.96, 0], [0.46, 1.14, 0]);
  tubeBetween(bike, [0.46, 1.14, -0.28], [0.46, 1.14, 0.28], 0.02, steel); // handlebar
  box(bike, [0.3, 0.05, 0.12], [-0.34, 1.05, 0], clay("#8a5233"), 0.025); // saddle
  obstacles.push({ x: 3.5, z: 0.6, r: 0.5 }, { x: 4.3, z: 0.6, r: 0.5 });

  // ----------------------------------------------------------- lamps: Panthella table lamp on the Dims table, paper Akari on the floor left of the Vetsak
  const lampLights: { light: THREE.PointLight; mats: THREE.MeshStandardMaterial[]; level: number; emissive: number; flame?: THREE.Object3D; phase?: number }[] = [];
  {
    // Louis Poulsen Panthella: a trumpet-flared stem that rises into a big opal-glass dome
    const baseMat = new THREE.MeshStandardMaterial({ color: "#c98a96", roughness: 0.3, metalness: 0.05 });
    const shadeMat = new THREE.MeshStandardMaterial({ color: "#c98a96", roughness: 0.2, emissive: new THREE.Color("#ff9fb4"), emissiveIntensity: 0 });
    const bulbMat = new THREE.MeshStandardMaterial({ color: "#ffe3b0", emissive: new THREE.Color("#ffb060"), emissiveIntensity: 0.1 });
    const bl = new THREE.Group();
    bl.position.set(stx, 0.376, stz);
    bl.scale.setScalar(1.35);
    g.add(bl);
    // stem profile (radius, height): wide soft foot easing into a thin neck
    const stemProf: THREE.Vector2[] = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const y = t * 0.2;
      const r = 0.011 + 0.07 * Math.pow(1 - t, 3.2);
      stemProf.push(new THREE.Vector2(r, y));
    }
    stemProf.unshift(new THREE.Vector2(0.001, 0));
    const stem = new THREE.Mesh(new THREE.LatheGeometry(stemProf, 40), baseMat);
    stem.castShadow = true;
    bl.add(stem);
    // the dome: a wide, slightly flattened hemisphere with a thin rim
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), shadeMat);
    dome.scale.set(1, 0.72, 1);
    dome.position.y = 0.2;
    dome.castShadow = true;
    bl.add(dome);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.004, 8, 48), baseMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.2;
    bl.add(rim);
    ball(bl, 0.035, [0, 0.215, 0], bulbMat);
    const light = new THREE.PointLight(0xffa860, 0, 0, 1.2);
    light.position.set(0, 0.22, 0);
    bl.add(light);
    lampLights.push({ light, mats: [shadeMat, bulbMat], level: 2.6, emissive: 1.5 });

    const ak = new THREE.Group();
    const ax = 0.47;
    const az = 4.2;
    ak.position.set(ax, 0, az);
    g.add(ak);
    const paperTex = ribTexture();
    const paper = new THREE.MeshStandardMaterial({ map: paperTex, color: "#fff4e0", roughness: 0.9, side: THREE.DoubleSide, emissive: new THREE.Color("#ff8a40"), emissiveMap: paperTex, emissiveIntensity: 0 });
    const prof: THREE.Vector2[] = [];
    for (let i = 0; i <= 28; i++) {
      const t = i / 28;
      const rr = Math.max(0.06 - 0.03 * t, 0.17 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.55));
      prof.push(new THREE.Vector2(rr, 0.15 + t * 0.4));
    }
    const lantern = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), paper);
    lantern.castShadow = true;
    ak.add(lantern);
    const wire = clay("#202124", { rough: 0.5, bump: 0 });
    for (let k = 0; k < 3; k++) {
      const an = (k / 3) * Math.PI * 2 + 0.4;
      tubeBetween(ak, [Math.cos(an) * 0.05, 0.16, Math.sin(an) * 0.05], [Math.cos(an) * 0.15, 0.005, Math.sin(an) * 0.15], 0.0045, wire);
    }
    tubeBetween(ak, [-0.03, 0.55, 0], [-0.03, 0.62, 0], 0.004, wire);
    tubeBetween(ak, [0.03, 0.55, 0], [0.03, 0.62, 0], 0.004, wire);
    tubeBetween(ak, [-0.03, 0.62, 0], [0.03, 0.62, 0], 0.004, wire);
    const aLight = new THREE.PointLight(0xff6a3a, 0, 0, 1.2);
    aLight.position.set(0, 0.34, 0);
    ak.add(aLight);
    lampLights.push({ light: aLight, mats: [paper], level: 3.0, emissive: 1.8 });
    blob(g, ax, az, 0.3, 0.3, 0.26);
    obstacles.push({ x: ax, z: az, r: 0.28 });
  }

  // night = 0..1; t = seconds (for the twinkling)
  // ----------------------------------------------------------- little decor: candles, books and game controllers
  {
    const flameMat = new THREE.MeshStandardMaterial({ color: "#ffd98a", emissive: new THREE.Color("#ffb347"), emissiveIntensity: 1.6 });
    const candle = (parent: THREE.Object3D, x: number, y: number, z: number, h: number, r: number, body: string, glass = false) => {
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      parent.add(grp);
      if (glass) {
        cyl(grp, r + 0.012, r + 0.012, h * 0.9, [0, (h * 0.9) / 2, 0], clay("#8d6a52", { rough: 0.5, bump: 0 }));
        cyl(grp, r, r, 0.004, [0, h * 0.9, 0], clay(body, { rough: 0.6, bump: 0 }));
      } else cyl(grp, r, r, h, [0, h / 2, 0], clay(body, { rough: 0.65, bump: 0 }));
      const top = glass ? h * 0.9 : h;
      cyl(grp, 0.002, 0.002, 0.014, [0, top + 0.006, 0], clay("#2a2420", { bump: 0 }));
      const flame = add(grp, new THREE.SphereGeometry(0.009, 12, 10), flameMat, [0, top + 0.024, 0], undefined, [0.8, 1.6, 0.8]);
      flame.castShadow = false;
      const light = new THREE.PointLight(0xffa24a, 0, 1.3, 1.6);
      light.position.set(0, top + 0.04, 0);
      grp.add(light);
      lampLights.push({ light, mats: [], level: 0.5, emissive: 0, flame, phase: Math.random() * 100 });
    };
    const bookGroups: { grp: THREE.Group; parent: THREE.Object3D; rotY: number; cover: string }[] = [];
    const book = (parent: THREE.Object3D, x: number, y: number, z: number, w: number, d: number, h: number, cover: string, rotY: number) => {
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      grp.rotation.y = rotY;
      parent.add(grp);
      // a hardback in one solid colour: thick boards top and bottom and a spine, with only a hairline of page edge showing
      const coverMat = clay(cover, { rough: 0.6, bump: 0.04 });
      box(grp, [w - 0.012, h - 0.016, d - 0.012], [0.003, h / 2, 0], clay("#f1e6cc", { rough: 0.9, bump: 0 }), 0.002); // pages, inset
      box(grp, [w + 0.006, 0.009, d + 0.006], [0, 0.0045, 0], coverMat, 0.004);
      box(grp, [w + 0.006, 0.009, d + 0.006], [0, h - 0.0045, 0], coverMat, 0.004);
      box(grp, [0.012, h, d + 0.006], [-w / 2 - 0.001, h / 2, 0], coverMat, 0.004); // spine
      bookGroups.push({ grp, parent, rotY, cover });
      stackBooks.push(grp);
      return h;
    };
    const CTL_SCALE = 1.8; // the controllers are drawn big enough to spot and tap
    const controller = (parent: THREE.Object3D, x: number, y: number, z: number, rotY: number, body: string, accent: string) => {
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      grp.rotation.y = rotY;
      parent.add(grp);
      const m = clay(body, { rough: 0.45, bump: 0 });
      const dark = clay("#26262b", { rough: 0.5, bump: 0 });
      box(grp, [0.07, 0.024, 0.11], [0, 0.017, 0], m, 0.011); // body (wide across z)
      for (const sz of [-1, 1]) ball(grp, 0.024, [-0.03, 0.014, sz * 0.056], m, [1.5, 0.7, 0.85]); // grips swept back
      cyl(grp, 0.008, 0.009, 0.008, [0.002, 0.034, -0.026], dark); // sticks
      cyl(grp, 0.008, 0.009, 0.008, [-0.012, 0.034, 0.012], dark);
      for (const [dx, dz] of [[0.016, 0.038], [0.004, 0.049], [-0.008, 0.038], [0.004, 0.027]] as const) ball(grp, 0.0042, [dx, 0.031, dz], clay(accent, { bump: 0 })); // face buttons
      ball(grp, 0.005, [0.018, 0.03, -0.004], dark); // centre button
      grp.scale.setScalar(CTL_SCALE);
      // a roomy invisible target so a small controller is easy to hover and tap
      const hitMesh = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial());
      hitMesh.position.set(0, 0.02, 0);
      hitMesh.visible = false;
      hitMesh.userData.ctl = items.length; // which item this target belongs to
      hitMesh.userData.tip = "play Grand Theft Haewon!";
      grp.add(hitMesh);
      controllerHits.push(hitMesh);
      items.push({ grp, parent, pos: grp.position.clone(), rotY, scale: CTL_SCALE, kind: "game" });
    };

    // coffee table (children of `ct`, which is scaled about its centre; top surface at y = 0.3865)
    const cty = 0.3865;
    const BK = 1.5; // the coffee-table books are drawn bigger so they read as books
    book(ct, ctx - 0.1, cty, ctz + 0.2, 0.28 * BK, 0.2 * BK, 0.04 * BK, "#b5533c", 0.35);
    book(ct, ctx - 0.1, cty + 0.04 * BK, ctz + 0.2, 0.25 * BK, 0.18 * BK, 0.032 * BK, "#3d5a80", -0.2);
    book(ct, ctx - 0.1, cty + 0.072 * BK, ctz + 0.2, 0.21 * BK, 0.15 * BK, 0.026 * BK, "#e1b36a", 0.5);
    // the candles huddle together at the end of the table, drawn larger
    const CK = 3; // the two tall sticks
    candle(ct, ctx + 0.09, cty, ctz - 0.33, 0.07 * 2.2, 0.03 * 2.2, "#f6ead1", true); // the squat jar candle
    candle(ct, ctx + 0.03, cty, ctz - 0.4, 0.1 * CK, 0.018 * CK, "#e9c4cf");
    candle(ct, ctx + 0.15, cty, ctz - 0.4, 0.06 * CK, 0.016 * CK, "#e9c4cf");

    // console (children of `usm`; top at y = yt + 0.0075)
    const uy = yt + 0.0075;
    controller(usm, cx0 + 0.19, uy, cz - 0.02, 0.4, "#f3f1ec", "#d96a6a");
    controller(usm, cx0 + 0.54, uy, cz + 0.03, -0.25, "#2b2d36", "#6aa6d9");
    candle(usm, cx0 + 0.92, uy, cz - 0.02, 0.06, 0.028, "#d9b3a6", true); // where the books used to be

    // the books are an easter egg too: hover a stack for "read", click and he fetches the top book to read on the sofa
    // (the coffee table's three books are created first: the top one is index 2)
    for (const [bi, at] of [[2, [ctx - 0.1, cty + 0.075 * BK, ctz + 0.2]]] as const) {
      const b = bookGroups[bi];
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), new THREE.MeshBasicMaterial());
      hit.position.set(at[0], at[1], at[2]);
      hit.visible = false;
      hit.userData.ctl = items.length;
      hit.userData.tip = "read!";
      b.parent.add(hit);
      controllerHits.push(hit);
      items.push({ grp: b.grp, parent: b.parent, pos: b.grp.position.clone(), rotY: b.rotY, scale: 1, kind: "read", cover: b.cover });
    }
  }

  // the leftmost window is a tap target: it opens and closes (and turns the sound on and off)
  const windowHit = new THREE.Mesh(new THREE.PlaneGeometry(wz1 - (wz0 + ((wz1 - wz0) * 2) / 3), wy1 - wy0), new THREE.MeshBasicMaterial());
  windowHit.rotation.y = Math.PI / 2;
  windowHit.position.set(0.02, (wy0 + wy1) / 2, (wz0 + ((wz1 - wz0) * 2) / 3 + wz1) / 2);
  windowHit.visible = false;
  g.add(windowHit);

  const setWindow = (open: number) => {
    if (sash) sash.position.y = open * sashLift;
  };
  const setNight = (n: number, t: number) => {
    nightCity.visible = n > 0.01;
    (nightCity.material as THREE.MeshBasicMaterial).opacity = n;
    twinkle.forEach((p, i) => {
      p.visible = n > 0.01;
      // like real windows: mostly steady, a few groups click off for a while
      (p.material as THREE.PointsMaterial).opacity = n * (Math.sin(t * (0.21 + i * 0.07) + i * 2.1) > 0.8 ? 0.15 : 0.9);
    });
    for (const l of lampLights) {
      if (l.flame) {
        // candles: lit only at night, with a lively flicker
        const ph = l.phase ?? 0;
        const f = 1 + 0.16 * Math.sin(t * 13 + ph) + 0.1 * Math.sin(t * 23.7 + ph * 1.7) + 0.06 * Math.sin(t * 41 + ph * 0.6);
        l.light.intensity = n * l.level * f;
        l.flame.visible = n > 0.05;
        l.flame.scale.set(0.8 * (1 - 0.08 * (f - 1)), 1.6 * f, 0.8);
        l.flame.rotation.z = 0.12 * Math.sin(t * 9 + ph);
        continue;
      }
      l.light.intensity = n * l.level;
      for (const m of l.mats) m.emissiveIntensity = n * l.emissive;
    }
  };

  // the sprite's skateboard, left on the floor in front of the bike
  const restingBoard = makeSkateboard();
  restingBoard.position.set(4.28, 0, 0.68);
  restingBoard.scale.setScalar(BOARD_SCALE);
  restingBoard.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      (o as THREE.Mesh).castShadow = true;
      (o as THREE.Mesh).receiveShadow = true;
    }
  });
  g.add(restingBoard);
  // hovering or tapping the board is the kickflip easter egg
  const boardHit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.3, 0.4), new THREE.MeshBasicMaterial());
  boardHit.position.set(4.28, 0.1, 0.68);
  boardHit.rotation.y = 0;
  boardHit.visible = false;
  boardHit.userData.skate = true;
  boardHit.userData.tip = "do a kickflip!";
  g.add(boardHit);
  controllerHits.push(boardHit);


  return { group: g, obstacles, controllerHits, windowHit, restingBoard, stackBooks, items, openBook: { grp: openBook, cover: openCover }, tv: { screen: tvScreen, canvas: tvCanvas, tex: tvTex, light: tvLight }, setNight, setWindow, setWind: (w: number, t: number) => windCurtains(w, t), floorMat };
}

// where the dog may walk
export const WALK = { minX: 1.2, maxX: 4.3, minZ: 0.75, maxZ: 4.55 };

// the two doors out of the room: the bottom-left edge (z = D) and the bottom-right edge (x = W)
export const EXITS = {
  dining: { x: 2.0, z: 4.5, outX: 2.4, outZ: ROOM.D + 0.55 },
  bedroom: { x: 4.25, z: 3.7, outX: ROOM.W + 0.55, outZ: 3.5 },
};
