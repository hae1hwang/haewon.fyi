// Little helpers for building the clay diorama: matte materials with a faint fingerprint texture,
// rounded shapes, and soft blob shadows that stand in for ambient occlusion.

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export type V3 = [number, number, number];

let noise: THREE.CanvasTexture | null = null;
function noiseTexture() {
  if (noise) return noise;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const img = g.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * 100;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  g.filter = "blur(1.2px)";
  g.drawImage(c, 0, 0);
  noise = new THREE.CanvasTexture(c);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.repeat.set(3, 3);
  return noise;
}

type ClayOpts = { rough?: number; bump?: number; map?: THREE.Texture | null; metal?: number; opacity?: number };

const cache = new Map<string, THREE.MeshStandardMaterial>();

// a matte clay material; the same colour and options share one material
export function clay(color: number | string, o: ClayOpts = {}) {
  const key = `${color}|${o.rough}|${o.bump}|${o.metal}|${o.opacity}|${o.map?.uuid ?? ""}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: o.rough ?? 0.82,
    metalness: o.metal ?? 0,
    map: o.map ?? null,
    bumpMap: o.bump === 0 ? null : noiseTexture(),
    bumpScale: o.bump ?? 0.35,
    transparent: o.opacity !== undefined && o.opacity < 1,
    opacity: o.opacity ?? 1,
  });
  cache.set(key, m);
  return m;
}

export function disposeKit() {
  cache.clear();
  noise = null;
}

function place<T extends THREE.Object3D>(o: T, pos?: V3, rot?: V3, scale?: V3) {
  if (pos) o.position.set(...pos);
  if (rot) o.rotation.set(...rot);
  if (scale) o.scale.set(...scale);
  return o;
}

export function add(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  pos?: V3,
  rot?: V3,
  scale?: V3,
  shadow = true,
) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = shadow;
  m.receiveShadow = true;
  place(m, pos, rot, scale);
  parent.add(m);
  return m;
}

// a rounded box centred on `pos`
export function box(parent: THREE.Object3D, size: V3, pos: V3, mat: THREE.Material, r = 0.14, rot?: V3) {
  const rr = Math.max(0.001, Math.min(r, Math.min(...size) / 2 - 0.002));
  return add(parent, new RoundedBoxGeometry(size[0], size[1], size[2], 4, rr), mat, pos, rot);
}

export function ball(parent: THREE.Object3D, r: number, pos: V3, mat: THREE.Material, scale?: V3, rot?: V3) {
  return add(parent, new THREE.SphereGeometry(r, 32, 20), mat, pos, rot, scale);
}

export function cyl(parent: THREE.Object3D, rTop: number, rBottom: number, h: number, pos: V3, mat: THREE.Material, rot?: V3, seg = 28) {
  return add(parent, new THREE.CylinderGeometry(rTop, rBottom, h, seg), mat, pos, rot);
}

export function capsule(parent: THREE.Object3D, r: number, len: number, pos: V3, mat: THREE.Material, rot?: V3, scale?: V3) {
  return add(parent, new THREE.CapsuleGeometry(r, len, 8, 20), mat, pos, rot, scale);
}

// a rounded slab with a profile like a pebble (for oval tables and cushions): radius `rx`/`rz`, thickness `h`
export function pebble(parent: THREE.Object3D, rx: number, rz: number, h: number, pos: V3, mat: THREE.Material) {
  const r = h / 2;
  const pts: THREE.Vector2[] = [];
  pts.push(new THREE.Vector2(0, -r));
  const steps = 8;
  for (let i = 0; i <= steps; i++) {
    const a = -Math.PI / 2 + (i / steps) * Math.PI;
    pts.push(new THREE.Vector2(1 - r + Math.cos(a) * r, Math.sin(a) * r));
  }
  pts.push(new THREE.Vector2(0, r));
  const geo = new THREE.LatheGeometry(pts, 48);
  geo.scale(rx, 1, rz);
  return add(parent, geo, mat, pos);
}

// a soft dark blob on the floor, standing in for ambient occlusion
let blobTex: THREE.CanvasTexture | null = null;
export function blob(parent: THREE.Object3D, x: number, z: number, rx: number, rz: number, opacity = 0.32, y = 0.012) {
  if (!blobTex) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const grad = g.createRadialGradient(64, 64, 6, 64, 64, 64);
    grad.addColorStop(0, "rgba(40,20,10,1)");
    grad.addColorStop(0.55, "rgba(40,20,10,0.55)");
    grad.addColorStop(1, "rgba(40,20,10,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    blobTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(rx * 2, rz * 2),
    new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.renderOrder = 1;
  parent.add(m);
  return m;
}

// a canvas drawn with `draw`, as a texture
export function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
