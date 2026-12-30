// The pet: a fluffy white dog, drawn facing right (the page mirrors it when it faces left).
// Built from overlapping shapes: far legs, tail, body, near legs, neck and head, with
// dither on the belly and tail for fur. Three poses: standing/walking, nose-down (eating), curled up asleep.

import { Canvas } from "./canvas";
import { fromMask } from "./sprites";

export const PET_W = 34;
export const PET_H = 22;

export type Pose = "stand" | "eat" | "sleep";
export type Eyes = "open" | "blink" | "happy" | "wide";
export type Mouth = "flat" | "smile" | "tongue";

export type PetFrame = {
  pose: Pose;
  eyes: Eyes;
  mouth: Mouth;
  legs: 0 | 1 | 2; // 0 standing, 1 and 2 the two steps of a walk
  tail: 0 | 1; // two tail positions, for wagging
};

// dither fur shading: every `n`th diagonal of pale cells in a box becomes the mid tone
function fluff(c: Canvas, x0: number, y0: number, x1: number, y1: number, n: number) {
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) if (c.get(x, y) === "e" && (x + y) % n === 0) c.put(x, y, "m");
}

function standMask(f: PetFrame, hx: number, hy: number): Canvas {
  const c = new Canvas(32, 20);
  // shifts for [near hind, near front, far hind, far front] legs as it walks
  const sw = f.legs === 0 ? [0, 0, 0, 0] : f.legs === 1 ? [-1, 1, 1, -1] : [1, -1, -1, 1];

  // far legs, in the mid tone so they sit behind the near ones
  const legs: [number, number][] = [[5 + sw[2], 2], [16 + sw[3], 3]];
  for (const [x] of legs) {
    c.rect(x, 12, 4, 8, "m");
    c.put(x + 4, 19, "m"); // paw
  }

  // bushy tail, curling up
  const tail = f.tail
    ? [[3, 8, 3, 3], [3, 5, 2, 3], [5, 2, 2, 2]]
    : [[3, 8, 3, 3], [2, 5, 2, 3], [3, 2, 2, 2]];
  for (const [x, y, rx, ry] of tail) c.ellipse(x, y, rx, ry, "e");

  // body, with fluffy bumps along the back and a chest
  c.ellipse(13, 9, 9, 4, "e");
  for (const [x, y] of [[8, 5], [12, 4], [16, 4], [20, 5]]) c.ellipse(x, y, 2, 1, "e");
  c.ellipse(20, 10, 4, 4, "e");

  // near legs, with an ink edge down the back so they stand out from the body
  for (const x of [10 + sw[0], 21 + sw[1]]) {
    c.rect(x, 12, 4, 8, "e");
    c.vline(x, 14, 6, "o");
    c.put(x + 4, 19, "e"); // paw
    c.put(x + 4, 18, "o");
  }

  fluff(c, 4, 11, 24, 13, 2);
  fluff(c, 0, 0, 6, 11, 3);

  // neck, head, long snout, floppy ear (with its own outline), dark nose
  if (f.pose === "eat") {
    c.ellipse(22, 9, 3, 4, "e");
    c.ellipse(24, 12, 3, 3, "e");
  } else {
    c.ellipse(21, 8, 3, 4, "e");
  }
  c.ellipse(hx, hy, 4, 4, "e");
  c.ellipse(hx + 4, hy + 2, 3, 2, "e");
  c.disc(hx - 3, hy + 2, 2, 3, "m");
  c.rect(hx + 6, hy + 1, 2, 2, "o");
  if (f.mouth === "tongue") c.rect(hx + 4, hy + 5, 2, 2, "k");
  return c;
}

function sleepMask(): Canvas {
  const c = new Canvas(32, 12);
  c.ellipse(4, 7, 3, 3, "m");
  c.ellipse(9, 10, 6, 1, "m");
  c.ellipse(15, 6, 12, 4, "e");
  for (const [x, y] of [[10, 2], [16, 1], [21, 2]]) c.ellipse(x, y, 2, 1, "e");
  fluff(c, 3, 7, 22, 10, 2);
  c.ellipse(25, 8, 4, 3, "e");
  c.ellipse(29, 9, 2, 2, "e");
  c.ellipse(22, 7, 2, 3, "m");
  c.rect(30, 9, 2, 1, "o");
  c.ellipse(26, 10, 4, 1, "e"); // the paw it rests its chin on
  c.ellipse(16, 10, 7, 1, "m"); // tail wrapped round
  return c;
}

const cache = new Map<string, string[]>();

export function petRows(f: PetFrame): string[] {
  const key = `${f.pose}|${f.eyes}|${f.mouth}|${f.legs}|${f.tail}`;
  const hit = cache.get(key);
  if (hit) return hit;

  let rows: string[];
  if (f.pose === "sleep") {
    const r = fromMask(sleepMask().rows()).map((s) => s.split(""));
    // closed eyes and a calm mouth
    r[8][27] = "o";
    r[8][28] = "o";
    const pad = Array.from({ length: PET_H - r.length }, () => ".".repeat(PET_W));
    rows = [...pad, ...r.map((s) => s.join(""))];
  } else {
    const hx = 24;
    const hy = f.pose === "eat" ? 12 : 5;
    const r = fromMask(standMask(f, hx, hy).rows()).map((s) => s.split(""));
    const put = (x: number, y: number, ch = "o") => {
      if (y >= 0 && y < r.length && x >= 0 && x < PET_W) r[y][x] = ch;
    };
    // face details, in sprite coordinates (the outline adds one pixel all round)
    const ex = hx + 4;
    const ey = hy + 1;
    if (f.eyes === "open") {
      put(ex, ey - 1);
      put(ex, ey);
    } else if (f.eyes === "blink") {
      put(ex - 1, ey);
      put(ex, ey);
    } else if (f.eyes === "happy") {
      put(ex - 1, ey);
      put(ex, ey - 1);
      put(ex + 1, ey);
    } else {
      for (const y of [ey - 2, ey - 1, ey]) {
        put(ex, y);
        put(ex + 1, y);
      }
      put(ex, ey - 2, "e");
    }
    for (let x = hx + 5; x <= hx + 8; x++) put(x, hy + 4);
    if (f.mouth === "smile" || f.mouth === "tongue") put(hx + 4, hy + 3);
    rows = r.map((s) => s.join(""));
  }
  cache.set(key, rows);
  return rows;
}
