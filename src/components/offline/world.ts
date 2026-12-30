// The pet's little world. Plain data plus a `step` that runs ~9 times a second; the React side
// only draws whatever is in here. Units are art pixels, not screen pixels. The room is as big as
// the browser window, so its size is set with `fit`. `y` is always the row just below the dog's feet.

import { PET_H, PET_W } from "./dog";
import { SNACKS, SNACK_H, SNACK_W } from "./sprites";

export const TICK_MS = 110;
const WALK = 2; // pixels the dog moves sideways per tick when walking (it moves 1 up or down)

export type Mode = "idle" | "walk" | "eat" | "happy" | "sleep" | "startled";

export type Snack = {
  id: number;
  kind: number;
  x: number;
  y: number; // top, while falling and after landing
  by: number; // the row just below it once landed, which is its place on the floor
  landed: boolean;
  bites: number;
};

export type Particle = {
  id: number;
  kind: "heart" | "crumb" | "z" | "sparkle";
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
};

export type World = {
  t: number;
  bw: number; // room width
  top: number; // the furthest back the dog can stand (its y)
  bottom: number; // the furthest forward
  placed: boolean;
  x: number;
  y: number;
  dir: 1 | -1; // which way the dog faces
  mode: Mode;
  modeT: number;
  walkTo: { x: number; y: number } | null;
  eatId: number | null; // the snack being eaten
  blinkT: number;
  nextBlink: number;
  idle: number; // ticks since the visitor last did anything
  hunger: number; // 0 stuffed .. 100 starving
  overfed: number;
  snacks: Snack[];
  parts: Particle[];
  nextId: number;
  nextKind: number;
  petCool: number;
  petted: number;
  fed: number;
  reduced: boolean; // prefers-reduced-motion: no wandering or hopping
};

export function newWorld(reduced: boolean): World {
  return {
    t: 0,
    bw: 112,
    top: 56,
    bottom: 64,
    placed: false,
    x: 40,
    y: 64,
    dir: 1,
    mode: "idle",
    modeT: 0,
    walkTo: null,
    eatId: null,
    blinkT: 0,
    nextBlink: 20,
    idle: 0,
    hunger: 64, // a bit peckish, so the first thing it does is ask for a snack
    overfed: 0,
    snacks: [],
    parts: [],
    nextId: 1,
    nextKind: 0,
    petCool: 0,
    petted: 0,
    fed: 0,
    reduced,
  };
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const maxX = (w: World) => Math.max(0, w.bw - PET_W);

// (re)sets the size of the room and where on the floor the dog may stand
export function fit(w: World, bw: number, top: number, bottom: number) {
  w.bw = bw;
  w.top = top;
  w.bottom = Math.max(top, bottom);
  if (!w.placed) {
    w.placed = true;
    w.x = Math.round(maxX(w) / 2);
    w.y = Math.round((w.top + w.bottom) / 2);
  }
  w.x = clamp(w.x, 0, maxX(w));
  w.y = clamp(w.y, w.top, w.bottom);
  w.walkTo = null;
  for (const s of w.snacks) {
    s.x = clamp(s.x, 0, Math.max(0, bw - SNACK_W));
    s.by = clamp(s.by, w.top, w.bottom);
    if (s.landed) s.y = s.by - SNACK_H;
  }
}

export const petCenter = (w: World) => w.x + PET_W / 2;

function spawn(w: World, p: Omit<Particle, "id" | "age">) {
  w.parts.push({ ...p, id: w.nextId++, age: 0 });
}

function hearts(w: World, n: number) {
  for (let i = 0; i < n; i++) {
    spawn(w, {
      kind: "heart",
      x: n === 1 ? w.x + rand(8, PET_W - 12) : w.x + 6 + i * 10 + rand(0, 3),
      y: w.y - PET_H - 2 - rand(0, 3) - i * 2,
      vx: rand(-0.3, 0.3),
      vy: -0.7,
      life: 15,
    });
  }
}

// where the dog should stand to eat a snack: right beside it, on whichever side is nearer
function standSpot(w: World, s: Snack) {
  const fromLeft = petCenter(w) < s.x + SNACK_W / 2;
  const left = s.x - PET_W - 1;
  const right = s.x + SNACK_W + 1;
  let x = fromLeft ? left : right;
  if (x < 0 || x > maxX(w)) x = fromLeft ? right : left;
  return { x: clamp(x, 0, maxX(w)), y: s.by };
}

export const isHungry = (w: World) => w.hunger >= 60;

// 1 to 3 hearts for the little status display, fuller the less hungry it is
export const happiness = (w: World) => (w.hunger < 34 ? 3 : w.hunger < 67 ? 2 : 1);

// ---- things the visitor can do ----

export function pet(w: World) {
  w.idle = 0;
  if (w.mode === "sleep") {
    w.mode = "startled";
    w.modeT = 5;
    return;
  }
  if (w.mode !== "eat") {
    w.mode = "happy";
    w.modeT = 14;
    w.walkTo = null;
  }
  if (w.petCool <= 0) {
    hearts(w, 1);
    w.petted++;
    w.petCool = 3;
  }
}

// drops a snack; `atX`/`atY` is where on the floor (art pixels), or leave them out for a random spot
export function dropSnack(w: World, atX?: number, atY?: number) {
  if (w.snacks.length >= 3) return;
  w.idle = 0;
  let x: number;
  if (atX !== undefined) {
    x = atX - SNACK_W / 2;
  } else {
    // somewhere the dog has to walk to
    x = rand(2, w.bw - SNACK_W - 2);
    for (let i = 0; i < 8 && Math.abs(x + SNACK_W / 2 - petCenter(w)) < 26; i++) {
      x = rand(2, w.bw - SNACK_W - 2);
    }
  }
  w.snacks.push({
    id: w.nextId++,
    kind: w.nextKind++ % SNACKS.length,
    x: Math.round(clamp(x, 0, w.bw - SNACK_W)),
    y: -SNACK_H,
    by: Math.round(clamp(atY ?? rand(w.top, w.bottom), w.top, w.bottom)),
    landed: false,
    bites: 0,
  });
}

// ---- one tick ----

export function step(w: World) {
  w.t++;
  w.idle++;
  if (w.petCool > 0) w.petCool--;
  if (w.t % 40 === 0) w.hunger = Math.min(100, w.hunger + 2);

  // particles
  for (const p of w.parts) {
    p.age++;
    p.x += p.vx;
    p.y += p.vy;
    if (p.kind === "crumb") p.vy += 0.35;
    if (p.kind === "heart") p.x += Math.sin((p.age + p.id) / 2) * 0.35;
  }
  w.parts = w.parts.filter((p) => p.age < p.life);

  // snacks fall, and wake a sleeping dog when they land (it can smell them)
  for (const s of w.snacks) {
    if (s.landed) continue;
    s.y = Math.min(s.by - SNACK_H, s.y + 3);
    if (s.y === s.by - SNACK_H) {
      s.landed = true;
      if (w.mode === "sleep") {
        w.mode = "startled";
        w.modeT = 5;
      }
    }
  }

  // blinking
  if (w.blinkT > 0) w.blinkT--;
  else if (w.t >= w.nextBlink) {
    w.blinkT = 2;
    w.nextBlink = w.t + Math.round(rand(25, 55));
  }

  switch (w.mode) {
    case "sleep": {
      if (w.t % 12 === 0) {
        const nose = w.dir === 1 ? w.x + PET_W - 8 : w.x + 4;
        spawn(w, { kind: "z", x: nose, y: w.y - 12, vx: 0.25 * w.dir, vy: -0.5, life: 22 });
      }
      if (w.modeT > 0 && --w.modeT === 0) w.mode = "idle";
      return;
    }
    case "startled":
    case "happy": {
      if (--w.modeT <= 0) w.mode = "idle";
      return;
    }
    case "eat": {
      const s = w.snacks.find((n) => n.id === w.eatId);
      if (!s) {
        w.mode = "idle";
        return;
      }
      w.dir = s.x >= w.x ? 1 : -1;
      w.modeT--;
      // three bites, then the last of it is gone
      if (w.modeT === 8 || w.modeT === 5 || w.modeT === 2) {
        s.bites++;
        const mouthX = w.dir === 1 ? w.x + PET_W - 2 : w.x + 2;
        for (let i = 0; i < 3; i++) {
          spawn(w, {
            kind: "crumb",
            x: mouthX,
            y: w.y - 6,
            vx: rand(-0.6, 0.6),
            vy: rand(-1.2, -0.4),
            life: 7,
          });
        }
      }
      if (w.modeT <= 0) {
        w.snacks = w.snacks.filter((n) => n !== s);
        w.eatId = null;
        w.fed++;
        if (w.hunger <= 0) w.overfed++;
        w.hunger = Math.max(0, w.hunger - 38);
        w.idle = 0;
        if (w.overfed >= 2) {
          // too many snacks: a food coma
          w.overfed = 0;
          w.mode = "sleep";
          w.modeT = 90;
          w.snacks = [];
        } else {
          w.mode = "happy";
          w.modeT = 14;
          hearts(w, 2);
        }
      }
      return;
    }
  }

  // idle or walking: first priority is any snack lying around
  const target = w.snacks
    .filter((s) => s.landed)
    .sort((a, b) => Math.hypot(a.x - w.x, a.by - w.y) - Math.hypot(b.x - w.x, b.by - w.y))[0];
  if (target) w.walkTo = standSpot(w, target);

  if (w.walkTo !== null) {
    const dx = w.walkTo.x - w.x;
    const dy = w.walkTo.y - w.y;
    if (Math.abs(dx) <= WALK && Math.abs(dy) <= 1) {
      w.x = w.walkTo.x;
      w.y = w.walkTo.y;
      w.walkTo = null;
      if (target) {
        w.mode = "eat";
        w.modeT = 11;
        w.eatId = target.id;
        w.dir = target.x >= w.x ? 1 : -1;
      } else {
        w.mode = "idle";
      }
    } else {
      if (dx !== 0) {
        w.x += Math.sign(dx) * Math.min(WALK, Math.abs(dx));
        w.dir = dx > 0 ? 1 : -1;
      }
      if (dy !== 0) w.y += Math.sign(dy);
      w.mode = "walk";
    }
    return;
  }

  w.mode = "idle";
  // now and then, wander off somewhere
  if (!w.reduced && Math.random() < 0.025) {
    const to = { x: Math.round(rand(0, maxX(w))), y: Math.round(rand(w.top, w.bottom)) };
    if (Math.hypot(to.x - w.x, to.y - w.y) >= 14) w.walkTo = to;
  }
  // nobody around: curl up
  if (w.idle > 260) {
    w.mode = "sleep";
    w.modeT = 0;
  }
}
