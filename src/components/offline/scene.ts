// The living room, drawn into a pixel grid sized to the browser window. A wall with string lights
// and hanging lamps, a baseboard, plank floor and a rug, and a row of furniture along the wall:
// as many pieces of the list below as fit the width, spread out evenly. Four tones of the desktop beige.

import { Canvas } from "./canvas";
import type { Rows } from "./sprites";

export type Scene = { rows: Rows; flames: { x: number; y: number }[] };

type Ctx = { c: Canvas; base: number; top: number; flames: { x: number; y: number }[] };
type Piece = { w: number; draw: (cx: Ctx, ox: number) => void };

// ---- furniture ----

// a window with curtains and a night sky; its height follows the wall's
function drawWindow(cx: Ctx, ox: number, bottom: number) {
  const { c, top } = cx;
  const h = Math.max(18, Math.min(46, bottom - top + 1));
  const y = bottom - h + 1;
  c.hline(ox - 4, y - 2, 36, "o");
  c.vline(ox - 5, y - 3, 3, "o");
  c.vline(ox + 32, y - 3, 3, "o");
  c.box(ox, y, 29, h, "k");
  for (let i = 0; i < 7; i++) {
    const sx = ox + 8 + ((i * 7) % 15);
    const sy = y + 3 + ((i * 5) % Math.max(4, h - 6));
    if (sx !== ox + 14 && sy !== y + (h >> 1)) c.put(sx, sy, "e");
  }
  c.ellipse(ox + 22, y + 7, 3, 3, "e");
  c.ellipse(ox + 23, y + 6, 3, 3, "k");
  c.vline(ox + 14, y, h, "o");
  c.hline(ox, y + (h >> 1), 29, "o");
  for (const x of [ox, ox + 23]) {
    c.rect(x, y, 6, h, "m");
    c.vline(x + 2, y + 1, h - 2, "k");
    c.vline(x + 4, y + 1, h - 2, "k");
    c.hline(x, y + Math.round(h * 0.7), 6, "o");
  }
  c.vline(ox + 5, y, h, "o");
  c.vline(ox + 23, y, h, "o");
}

function windowSofa(cx: Ctx, ox: number) {
  const { c, base } = cx;
  drawWindow(cx, ox + 6, base - 16);
  const sill = [["o", base - 15], ["e", base - 14], ["o", base - 13]] as const;
  for (const [col, y] of sill) c.hline(ox + 4, y, 33, col);
  c.box(ox + 4, base - 12, 34, 14, "m");
  c.box(ox, base - 7, 8, 12, "m");
  c.box(ox + 34, base - 7, 8, 12, "m");
  c.box(ox + 8, base - 3, 26, 8, "e");
  c.vline(ox + 21, base - 2, 6, "o");
  c.disc(ox + 14, base - 6, 4, 4, "e");
  for (let i = 0; i < 5; i++) c.put(ox + 11 + i, base - 9 + i, "k");
  for (const x of [2, 3, 39, 40]) c.rect(ox + x, base + 5, 1, 2, "o");
}

function tallWindow(cx: Ctx, ox: number) {
  const { c, base } = cx;
  drawWindow(cx, ox + 2, base - 16);
  for (const [col, y] of [["o", base - 15], ["e", base - 14], ["o", base - 13]] as const) c.hline(ox, y, 33, col);
  // a radiator under it
  c.box(ox + 6, base - 11, 21, 12, "m");
  for (let x = ox + 9; x < ox + 25; x += 3) c.vline(x, base - 10, 10, "k");
}

function plant(cx: Ctx, ox: number) {
  const { c, base } = cx;
  const m = ox + 6;
  c.vline(m, base - 10, 8, "o");
  c.vline(m - 3, base - 6, 4, "o");
  c.vline(m + 3, base - 6, 4, "o");
  c.disc(m, base - 13, 4, 6, "k");
  c.disc(m - 6, base - 7, 3, 5, "k");
  c.disc(m + 6, base - 7, 3, 5, "k");
  c.vline(m, base - 17, 8, "m");
  c.vline(m - 6, base - 10, 5, "m");
  c.vline(m + 6, base - 10, 5, "m");
  c.box(m - 5, base - 3, 11, 2, "e");
  c.box(m - 4, base - 1, 9, 6, "m");
}

function fireplace(cx: Ctx, ox: number) {
  const { c, base } = cx;
  c.box(ox + 4, base - 19, 28, 23, "m");
  [base - 15, base - 11, base - 7, base - 3, base + 1].forEach((y, i) => {
    c.hline(ox + 5, y, 26, "k");
    for (let x = ox + 5 + (i % 2) * 4; x < ox + 31; x += 8) c.vline(x, y - 3, 3, "k");
  });
  c.rect(ox + 11, base - 10, 14, 14, "o");
  c.put(ox + 11, base - 10, "m");
  c.put(ox + 24, base - 10, "m");
  c.rect(ox + 13, base, 10, 3, "k");
  cx.flames.push({ x: ox + 13, y: base - 9 });
  c.box(ox, base - 22, 36, 3, "e");
  // on the mantel: a candle and a little plant
  c.box(ox + 7, base - 28, 3, 6, "e");
  c.put(ox + 8, base - 30, "o");
  c.put(ox + 8, base - 29, "k");
  c.box(ox + 26, base - 26, 6, 4, "m");
  c.disc(ox + 27, base - 29, 2, 3, "k");
  c.disc(ox + 30, base - 30, 2, 3, "k");
  // a picture above it
  c.box(ox + 13, base - 37, 12, 10, "e");
  c.rect(ox + 14, base - 30, 10, 2, "k");
  c.rect(ox + 16, base - 32, 3, 2, "k");
  c.put(ox + 17, base - 33, "k");
  c.rect(ox + 20, base - 31, 3, 1, "k");
  c.put(ox + 21, base - 35, "o");
}

function bookshelf(cx: Ctx, ox: number) {
  const { c, base, top } = cx;
  const h = Math.max(30, Math.min(68, base - top));
  const y0 = base - h;
  c.box(ox, y0, 26, h + 4, "m");
  let n = 0;
  for (let sy = y0 + 11; sy < base + 2; sy += 11) {
    c.hline(ox + 1, sy, 24, "o");
    // books standing in the gap above this shelf
    let x = ox + 2;
    while (x < ox + 23) {
      n++;
      const bw = 2 + (n % 2);
      const bh = 5 + ((n * 3) % 4);
      const col = ["e", "k", "o", "e", "m"][n % 5];
      c.rect(x, sy - bh, bw, bh, col);
      c.vline(x, sy - bh, bh, "o");
      x += bw + (n % 7 === 0 ? 3 : 0);
    }
  }
}

function table(cx: Ctx, ox: number) {
  const { c, base } = cx;
  // pampas grass in a vase
  c.vline(ox + 16, base - 36, 15, "o");
  c.vline(ox + 13, base - 31, 11, "o");
  c.vline(ox + 19, base - 32, 12, "o");
  c.disc(ox + 16, base - 36, 2, 3, "e");
  c.disc(ox + 13, base - 32, 2, 3, "e");
  c.disc(ox + 19, base - 33, 2, 3, "e");
  c.box(ox + 14, base - 23, 5, 9, "e");
  // round table on two pillars
  c.box(ox + 8, base - 11, 7, 15, "k");
  c.box(ox + 19, base - 11, 7, 15, "k");
  c.box(ox, base - 15, 34, 4, "m");
  c.hline(ox + 1, base - 13, 32, "k");
}

function floorLamp(cx: Ctx, ox: number) {
  const { c, base } = cx;
  for (let y = base - 42; y < base - 18; y++)
    for (let x = ox - 5; x <= ox + 13; x++)
      if ((x + y) % 2 === 0 && ((x - ox - 4) / 9) ** 2 + ((y - base + 30) / 12) ** 2 <= 1) c.put(x, y, "e");
  c.vline(ox + 4, base - 29, 32, "o");
  c.hline(ox + 1, base + 3, 7, "o");
  c.paste(["..ooooo..", ".oeeeeeo.", "ooooooooo"], ox, base - 33);
}

function gallery(cx: Ctx, ox: number) {
  const { c, base, top } = cx;
  const y = Math.max(top + 2, base - 46);
  c.box(ox, y + 6, 10, 13, "e");
  c.rect(ox + 2, y + 13, 6, 3, "k");
  c.put(ox + 5, y + 9, "o");
  c.box(ox + 13, y, 15, 10, "e");
  c.rect(ox + 15, y + 6, 11, 2, "k");
  c.rect(ox + 18, y + 4, 4, 2, "k");
  c.box(ox + 14, y + 13, 9, 8, "e");
  c.disc(ox + 18, y + 17, 2, 2, "m");
  c.box(ox + 24, y + 14, 5, 7, "e");
}

const SEQUENCE: Piece[] = [
  { w: 42, draw: windowSofa },
  { w: 13, draw: plant },
  { w: 36, draw: fireplace },
  { w: 26, draw: bookshelf },
  { w: 33, draw: tallWindow },
  { w: 34, draw: table },
  { w: 9, draw: floorLamp },
  { w: 29, draw: gallery },
  { w: 13, draw: plant },
];

// ---- the room ----

// `base` is where the wall meets the floor; the dog walks between rows floorTop and floorBottom
export function buildScene(W: number, H: number, base: number, floorTop: number, floorBottom: number): Scene {
  const c = new Canvas(W, H, "a");
  const top = 18; // the wall below the status display and the string lights
  const cx: Ctx = { c, base, top, flames: [] };

  // wallpaper dots
  for (let j = 0; j * 8 + 3 < base - 3; j++)
    for (let i = 0; i * 8 < W; i++) c.put(3 + i * 8 + (j % 2) * 4, 3 + j * 8, "m");

  // floor: baseboard, then planks
  c.hline(0, base, W, "o");
  c.rect(0, base + 1, W, 3, "e");
  c.hline(0, base + 4, W, "o");
  c.rect(0, base + 5, W, H - base - 5, "m");
  for (let r = 0, y = base + 11; y < H; r++, y += 9) {
    c.hline(0, y, W, "k");
    for (let x = (r * 47) % 96; x < W; x += 96) c.vline(x, y - 8, 8, "k");
  }

  // string lights along the top
  const period = 40;
  for (let x = 0; x < W; x++) {
    const t = ((x % period) - period / 2) / (period / 2);
    const y = 12 + Math.round(5 * (1 - t * t));
    c.put(x, y, "k");
    if (x % 8 === 4) {
      c.put(x, y + 1, "o");
      c.put(x - 1, y + 2, "k");
      c.put(x + 1, y + 2, "k");
      c.put(x, y + 2, "e");
      c.put(x, y + 3, "k");
    }
  }

  // rug in the middle of the walkable floor
  const rcx = Math.round(W / 2);
  const rcy = Math.round((floorTop + floorBottom) / 2) - 3;
  const rrx = Math.max(24, Math.min(70, Math.round(W * 0.26)));
  const rry = Math.max(6, Math.min(22, Math.round((floorBottom - floorTop) * 0.6)));
  c.ellipse(rcx, rcy, rrx, rry, "o");
  c.ellipse(rcx, rcy, rrx - 1, rry - 1, "a");
  c.ellipse(rcx, rcy, rrx - 5, Math.max(2, rry - 3), "k");
  c.ellipse(rcx, rcy, rrx - 6, Math.max(1, rry - 4), "a");
  for (let x = rcx - rrx + 8; x <= rcx + rrx - 8; x += 6) c.put(x, rcy, "m");

  // furniture: as many pieces as fit, spread evenly across the wall
  const margin = 3;
  const minGap = 5;
  const chosen: Piece[] = [];
  let used = 0;
  for (const p of SEQUENCE) {
    if (used + p.w + (chosen.length ? minGap : 0) + 2 * margin > W) break;
    chosen.push(p);
    used += p.w + (chosen.length > 1 ? minGap : 0);
  }
  const total = chosen.reduce((s, p) => s + p.w, 0);
  const gap = chosen.length > 1 ? (W - 2 * margin - total) / (chosen.length - 1) : 0;
  const placed: { p: Piece; x: number }[] = [];
  let px = chosen.length > 1 ? margin : Math.round((W - total) / 2);
  for (const p of chosen) {
    placed.push({ p, x: Math.round(px) });
    px += p.w + gap;
  }

  // hanging lamps go over the plants, the lowest things on the wall, so nothing hangs in front of anything
  const lampXs = placed.filter((q) => q.p.draw === plant).map((q) => q.x + 6);
  if (lampXs.length === 0) lampXs.push(Math.round(W / 2));
  const shadeY = Math.max(22, Math.min(base - 40, 46));

  // light from the lamps: a cone of dither on the wall
  for (const lx of lampXs) {
    for (let y = shadeY + 6; y < base; y++) {
      const half = 3 + (y - shadeY - 6) * 0.62;
      for (let x = Math.ceil(lx - half); x <= Math.floor(lx + half); x++) if ((x + y) % 2 === 0) c.put(x, y, "e");
    }
    c.ellipse(lx, shadeY + 6, 6, 3, "e");
  }

  for (const { p, x } of placed) p.draw(cx, x);

  // the hanging lamps, in front of everything
  for (const lx of lampXs) {
    c.vline(lx, 0, shadeY, "o");
    c.paste(
      ["....ooooo....", "..ooeeeeeoo..", ".oeeeeeeeeeo.", "ooooooooooooo", "....oeeeo....", ".....ooo....."],
      lx - 6,
      shadeY,
    );
  }

  return { rows: c.rows(), flames: cx.flames };
}

// the fire flickers between two frames, drawn over the dark opening
export const FLAME: Rows[] = [
  ["....k....", "...kk....", "...kkk...", "..kkekk..", "..kkeek..", ".kkeeekk.", ".kkeeeek.", ".kkeeekk.", "..kkkkk.."],
  [".....k...", "....kk...", "...kkk...", "..kkekk..", ".kkkeek..", ".kkeeekk.", ".kkeeeek.", ".kkeeekk.", "..kkkkk.."],
];
