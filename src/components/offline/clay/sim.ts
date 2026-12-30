// Bennett's little life: hunger, snacks, wandering, naps. Pure data and maths, no three.js,
// so the renderer just reads it every frame.

import { WALK, type Obstacle } from "./room";
import type { SnackKind } from "./bennett";
import { GAME_T } from "./tv";

export type Mode = "idle" | "walk" | "eat" | "happy" | "sleep" | "startled";

export type Snack = { id: number; kind: SnackKind; x: number; z: number; h: number; age: number; bites: number; claimed: boolean };

export type Mouth = { x: number; z: number };

export type Sim = {
  x: number;
  z: number;
  yaw: number;
  yawTarget: number;
  mode: Mode;
  modeT: number; // seconds in this mode
  idleFor: number; // seconds since anything happened
  hunger: number; // 0..100
  fullness: number; // recent snacks, 2 in a row = food coma
  snacks: Snack[];
  target: { x: number; z: number; exit?: "dining" | "bedroom" } | null;
  eating: Snack | null;
  goal: Snack | null;
  biteT: number;
  petted: number;
  fed: number;
  nextId: number;
  nextWander: number;
  wander: boolean;
  events: string[]; // things the renderer should react to once (crumbs, hearts…)
  atExit: "dining" | "bedroom" | null;
  lift: number; // how high off the floor he is (on the sofa)
  hop: { t: number; fx: number; fz: number; fl: number; tx: number; tz: number; tl: number } | null;
  stage: { x: number; z: number } | null; // the floor spot he hopped up from
  trick: number | null; // seconds into a skateboard kickflip, or null
  trickGo: boolean; // carrying the board out to the open floor to do it
  boardFetch: boolean; // walking to the skateboard to pick it up
  boardReturn: boolean; // walking the board back to where it lives afterwards
  boardState: "home" | "lifting" | "carried" | "placing";
  boardT: number;
  game: number | null; // seconds into playing the console, sat on the yellow chair
  gameGo: boolean; // walking over to the chair to do it
  gameSeat: boolean; // hopping up onto the chair
  fetchGo: boolean; // walking to the console to pick up a controller
  returnGo: boolean; // walking the controller back to the console afterwards
  ctl: number; // which controller he's dealing with (-1 none)
  ctlState: "home" | "lifting" | "carried" | "placing";
  ctlT: number;
  ctlAt: { x: number; z: number }; // where that item sits
  gameKind: "game" | "read"; // playing the console on the chair, or reading a book on the sofa
  strolls: number; // little walks still to take after a snack before he settles down
};

// the open stretch of floor where he does his kickflip
export const BOARD_AT = { x: 4.28, z: 0.68 }; // where the skateboard lies
const boardSpot = (obs: Obstacle[]) => clampToFloor(4.25, 1.25, obs);
export const trickBusy = (s: Sim) => s.trick !== null || s.trickGo || s.boardFetch || s.boardReturn || s.boardState !== "home";
const abortBoard = (s: Sim) => {
  s.trickGo = s.boardFetch = s.boardReturn = false;
  s.boardState = "home"; // a carried board snaps back to its spot
};
export const TRICK_SPOT = { x: 3.7, z: 3.9 };

export const TRICK_T = 3.1;
export function startTrick(s: Sim, obs: Obstacle[]) {
  if (trickBusy(s) || gameBusy(s) || s.hop || (s.lift > 0.02 && s.mode !== "sleep")) return false;
  s.boardFetch = true; // wakes up, fetches the board, carries it out to the spot
  const [bx, bz] = boardSpot(obs);
  s.target = { x: bx, z: bz };
  s.idleFor = 0;
  setMode(s, "walk");
  return true;
}

// the yellow chair: he walks to the floor in front of it, hops up and plays facing the TV
export const CHAIR = { x: 2.0, z: 3.98, h: 0.34 };
export const TV_AT = { x: 1.59, z: 0.1 };
// the green sofa: he hops up onto its seat from the floor in front of it, and reads there facing the room
export const READ_SEAT = { x: 0.78, z: 1.6, h: 0.43 }; // the right-hand seat: the open floor in front of the left one is boxed in by the coffee table
export const READ_T = 9;
const seatOf = (s: Sim) => (s.gameKind === "read" ? READ_SEAT : CHAIR);
// the floor in front of where he sits, where he stops before hopping up (and hops back down to)
const stageSpot = (s: Sim, obs: Obstacle[]) => (s.gameKind === "read" ? clampToFloor(1.5, 1.5, obs) : clampToFloor(CHAIR.x, 3.3, obs));
const gameLen = (s: Sim) => (s.gameKind === "read" ? READ_T : GAME_T);
const gameFacing = (s: Sim) => (s.gameKind === "read" ? -Math.PI / 4 : Math.atan2(-(TV_AT.z - s.z), TV_AT.x - s.x));
export const gameBusy = (s: Sim) => s.game !== null || s.gameSeat || s.gameGo || s.fetchGo || s.returnGo || s.ctlState !== "home";
// where he stands to reach the console, in front of controller `at`
const consoleSpot = (s: Sim, obs: Obstacle[]) => clampToFloor(s.ctlAt.x, s.ctlAt.z < 1.2 ? 1.05 : s.ctlAt.z, obs);
const abortGame = (s: Sim) => {
  s.gameGo = s.fetchGo = s.returnGo = s.gameSeat = false;
  s.game = null;
  s.ctl = -1;
  s.ctlState = "home"; // a carried controller snaps back to its spot
};
export function startGame(s: Sim, obs: Obstacle[], idx: number, cx: number, cz: number, kind: "game" | "read" = "game") {
  if (trickBusy(s) || gameBusy(s) || s.hop) return false;
  s.ctl = idx;
  s.gameKind = kind;
  s.ctlAt = { x: cx, z: cz };
  const [fx, fz] = consoleSpot(s, obs);
  s.fetchGo = true; // first he fetches a controller from the console
  s.stage = null;
  s.target = { x: fx, z: fz };
  s.idleFor = 0;
  if (s.goal) s.goal.claimed = false;
  s.goal = null;
  s.eating = null;
  setMode(s, "walk");
  return true;
}

// the sofa's seat cushions: snacks dropped here make him hop up
export const SOFA = { minX: 0.45, maxX: 1.15, minZ: 1.1, maxZ: 3.4, h: 0.43 };
export const onSofa = (x: number, z: number) => x > SOFA.minX && x < SOFA.maxX && z > SOFA.minZ && z < SOFA.maxZ;

export const MOUTH = 0.32;

// where the plush bed is: he walks there to nap
export const BED = { x: 3.0, z: 1.7 };
const atBed = (s: Sim) => Math.hypot(s.x - BED.x, s.z - BED.z) < 0.12; // how far in front of his middle his nose is

export function newSim(wander = true): Sim {
  return {
    // he's already curled up in his bed when you arrive
    x: BED.x,
    z: BED.z,
    yaw: -Math.PI / 4,
    yawTarget: -Math.PI / 4,
    mode: "sleep",
    modeT: 0,
    idleFor: 0,
    hunger: 64,
    fullness: 0,
    snacks: [],
    target: null,
    eating: null,
    goal: null,
    biteT: 0,
    petted: 0,
    fed: 0,
    nextId: 1,
    nextWander: 5 + Math.random() * 4,
    wander,
    events: [],
    atExit: null,
    lift: 0,
    hop: null,
    stage: null,
    trick: null,
    trickGo: false,
    boardFetch: false,
    boardReturn: false,
    boardState: "home",
    boardT: 0,
    game: null,
    gameGo: false,
    gameSeat: false,
    fetchGo: false,
    returnGo: false,
    ctl: -1,
    ctlState: "home",
    ctlT: 0,
    ctlAt: { x: 1.4, z: 0.4 },
    gameKind: "game",
    strolls: 0,
  };
}

export const isHungry = (s: Sim) => s.hunger >= 60 && s.mode !== "sleep";
export const hearts = (s: Sim) => (s.hunger < 34 ? 3 : s.hunger < 62 ? 2 : 1);

// ---- walkable-space grid: furniture inflated by a clearance margin, so routes never squeeze through gaps he can't fit
const CELL = 0.08;
const CLEAR = 0.14;
type Grid = { x0: number; z0: number; nx: number; nz: number; main: Uint8Array };
const grids = new WeakMap<Obstacle[], Grid>();

function gridFor(obs: Obstacle[]): Grid {
  let g = grids.get(obs);
  if (g) return g;
  const x0 = WALK.minX - 0.05;
  const z0 = WALK.minZ - 0.05;
  const nx = Math.ceil((WALK.maxX - WALK.minX + 0.1) / CELL) + 1;
  const nz = Math.ceil((WALK.maxZ - WALK.minZ + 0.1) / CELL) + 1;
  const free = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * CELL;
      const z = z0 + j * CELL;
      let ok = x >= WALK.minX && x <= WALK.maxX && z >= WALK.minZ && z <= WALK.maxZ;
      if (ok) for (const o of obs) if (Math.hypot(x - o.x, z - o.z) < o.r + CLEAR) { ok = false; break; }
      free[j * nx + i] = ok ? 1 : 0;
    }
  // keep only the biggest connected pocket of free space
  const comp = new Int32Array(nx * nz).fill(-1);
  let best = -1;
  let bestN = 0;
  let id = 0;
  for (let k = 0; k < nx * nz; k++) {
    if (!free[k] || comp[k] >= 0) continue;
    let n = 0;
    const q = [k];
    comp[k] = id;
    while (q.length) {
      const c = q.pop()!;
      n++;
      const ci = c % nx;
      const cj = (c / nx) | 0;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = ci + di;
        const nj = cj + dj;
        if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue;
        const nk = nj * nx + ni;
        if (free[nk] && comp[nk] < 0) {
          comp[nk] = id;
          q.push(nk);
        }
      }
    }
    if (n > bestN) {
      bestN = n;
      best = id;
    }
    id++;
  }
  const main = new Uint8Array(nx * nz);
  for (let k = 0; k < nx * nz; k++) main[k] = comp[k] === best ? 1 : 0;
  g = { x0, z0, nx, nz, main };
  grids.set(obs, g);
  return g;
}

const cellOf = (g: Grid, x: number, z: number): [number, number] => [
  Math.min(g.nx - 1, Math.max(0, Math.round((x - g.x0) / CELL))),
  Math.min(g.nz - 1, Math.max(0, Math.round((z - g.z0) / CELL))),
];

// the nearest spot he can actually stand and get to
function snapToMain(g: Grid, x: number, z: number): [number, number] {
  const [ci, cj] = cellOf(g, x, z);
  if (g.main[cj * g.nx + ci] && Math.abs(g.x0 + ci * CELL - x) < CELL && Math.abs(g.z0 + cj * CELL - z) < CELL) return [x, z];
  let bd = 1e9;
  let bi = ci;
  let bj = cj;
  for (let j = 0; j < g.nz; j++)
    for (let i = 0; i < g.nx; i++) {
      if (!g.main[j * g.nx + i]) continue;
      const d = (i - ci) ** 2 + (j - cj) ** 2;
      if (d < bd) {
        bd = d;
        bi = i;
        bj = j;
      }
    }
  return [g.x0 + bi * CELL, g.z0 + bj * CELL];
}

function lineFree(g: Grid, ax: number, az: number, bx: number, bz: number) {
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) / (CELL * 0.5));
  for (let t = 0; t <= n; t++) {
    const [i, j] = cellOf(g, ax + ((bx - ax) * t) / n, az + ((bz - az) * t) / n);
    if (!g.main[j * g.nx + i]) return false;
  }
  return true;
}

function findPath(g: Grid, sx: number, sz: number, tx: number, tz: number): [number, number][] {
  const [si, sj] = cellOf(g, ...snapToMain(g, sx, sz));
  const [ti, tj] = cellOf(g, ...snapToMain(g, tx, tz));
  const N = g.nx * g.nz;
  const gs = new Float32Array(N).fill(Infinity);
  const from = new Int32Array(N).fill(-1);
  const closed = new Uint8Array(N);
  const open: number[] = [];
  const h = (i: number, j: number) => Math.hypot(i - ti, j - tj);
  const sk = sj * g.nx + si;
  gs[sk] = 0;
  open.push(sk);
  const tk = tj * g.nx + ti;
  while (open.length) {
    let bi = 0;
    let bf = Infinity;
    for (let n = 0; n < open.length; n++) {
      const c = open[n];
      const f = gs[c] + h(c % g.nx, (c / g.nx) | 0);
      if (f < bf) {
        bf = f;
        bi = n;
      }
    }
    const c = open.splice(bi, 1)[0];
    if (c === tk) break;
    closed[c] = 1;
    const ci = c % g.nx;
    const cj = (c / g.nx) | 0;
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = ci + di;
        const nj = cj + dj;
        if (ni < 0 || nj < 0 || ni >= g.nx || nj >= g.nz) continue;
        const nk = nj * g.nx + ni;
        if (!g.main[nk] || closed[nk]) continue;
        if (di && dj && (!g.main[cj * g.nx + ni] || !g.main[nj * g.nx + ci])) continue; // no cutting corners
        const ng = gs[c] + Math.hypot(di, dj);
        if (ng < gs[nk]) {
          gs[nk] = ng;
          from[nk] = c;
          if (!open.includes(nk)) open.push(nk);
        }
      }
  }
  const cells: [number, number][] = [];
  if (from[tk] >= 0 || tk === sk) for (let c = tk; c >= 0; c = from[c]) cells.push([g.x0 + (c % g.nx) * CELL, g.z0 + ((c / g.nx) | 0) * CELL]);
  cells.reverse();
  // pull the string tight: drop waypoints he can see past
  const out: [number, number][] = [];
  let ax = sx;
  let az = sz;
  for (let k = 0; k < cells.length; k++) {
    const nxt = cells[k + 1];
    if (nxt && lineFree(g, ax, az, nxt[0], nxt[1])) continue;
    out.push(cells[k]);
    ax = cells[k][0];
    az = cells[k][1];
  }
  out.push([tx, tz]);
  return out;
}

export function clampToFloor(x: number, z: number, obs: Obstacle[]): [number, number] {
  x = Math.min(WALK.maxX, Math.max(WALK.minX, x));
  z = Math.min(WALK.maxZ, Math.max(WALK.minZ, z));
  return snapToMain(gridFor(obs), x, z);
}

const wake = (s: Sim) => {
  s.idleFor = 0;
  if (s.mode === "sleep") setMode(s, "startled");
};

export function setMode(s: Sim, m: Mode) {
  s.mode = m;
  s.modeT = 0;
}

export function dropSnack(s: Sim, obs: Obstacle[], atX?: number, atZ?: number, kind?: SnackKind, h = 0) {
  const kinds: SnackKind[] = ["cookie", "apple", "onigiri"];
  if (s.snacks.filter((k) => k.bites < 3).length >= 3) return false;
  let x = atX ?? 1.6 + Math.random() * 2.4;
  let z = atZ ?? 1.0 + Math.random() * 3.4;
  if (h === 0) [x, z] = clampToFloor(x, z, obs);
  // not on top of the dog
  if (h === 0 && Math.hypot(x - s.x, z - s.z) < 0.4) {
    x += Math.cos(s.yaw + 1.2) * 0.6;
    z -= Math.sin(s.yaw + 1.2) * 0.6;
    [x, z] = clampToFloor(x, z, obs);
  }
  s.snacks.push({ id: s.nextId++, kind: kind ?? kinds[s.nextId % 3], x, z, h, age: 0, bites: 0, claimed: false });
  wake(s);
  if (s.mode === "eat") return true;
  return true;
}

export function petBennett(s: Sim) {
  if (gameBusy(s)) return false; // he's busy with the console
  s.petted++;
  s.idleFor = 0;
  s.target = null;
  abortBoard(s);
  s.gameGo = false;
  s.eating = null;
  setMode(s, "happy");
  s.events.push("heart");
  return true;
}

function startHop(s: Sim, tx: number, tz: number, tl: number) {
  s.hop = { t: 0, fx: s.x, fz: s.z, fl: s.lift, tx, tz, tl };
  s.target = null;
  setMode(s, "walk");
}

export function sendTo(s: Sim, exit: "dining" | "bedroom", x: number, z: number) {
  wake(s);
  s.target = { x, z, exit };
  s.atExit = null;
  if (s.mode !== "walk") setMode(s, "walk");
}

const stuck = new WeakMap<Sim, { t: number; x: number; z: number }>();
const paths = new WeakMap<Sim, { tx: number; tz: number; pts: [number, number][] }>();

// walks along a route planned around the furniture; false when he's been going nowhere, so the caller can give up
function steer(s: Sim, dt: number, tx: number, tz: number, obs: Obstacle[], speed: number): boolean {
  const g = gridFor(obs);
  let pl = paths.get(s);
  if (!pl || Math.hypot(pl.tx - tx, pl.tz - tz) > 0.02) {
    pl = { tx, tz, pts: findPath(g, s.x, s.z, tx, tz) };
    paths.set(s, pl);
  }
  while (pl.pts.length > 1 && Math.hypot(pl.pts[0][0] - s.x, pl.pts[0][1] - s.z) < 0.1) pl.pts.shift();
  const [wx, wz] = pl.pts[0] ?? [tx, tz];
  let dx = wx - s.x;
  let dz = wz - s.z;
  const d = Math.hypot(dx, dz) || 1;
  dx /= d;
  dz /= d;
  const px = s.x;
  const pz = s.z;
  const stepLen = Math.min(speed * dt, d);
  s.x += dx * stepLen;
  s.z += dz * stepLen;
  const mx = s.x - px;
  const mz = s.z - pz;
  if (Math.hypot(mx, mz) > speed * dt * 0.3) s.yawTarget = Math.atan2(-mz, mx);

  let st = stuck.get(s);
  if (!st) stuck.set(s, (st = { t: 0, x: s.x, z: s.z }));
  st.t += dt;
  if (st.t > 1.5) {
    const moved = Math.hypot(s.x - st.x, s.z - st.z);
    st.t = 0;
    st.x = s.x;
    st.z = s.z;
    if (moved < 0.25) {
      paths.delete(s);
      return false;
    }
  }
  return true;
}

export function step(s: Sim, dt: number, obs: Obstacle[]) {
  s.modeT += dt;
  if (s.mode !== "walk") stuck.delete(s); // the wedge check only counts while he's really walking
  s.idleFor += dt;
  s.hunger = Math.min(100, s.hunger + dt * 0.32);
  for (const k of s.snacks) k.age += dt;

  // turn towards where he's heading
  let dy = s.yawTarget - s.yaw;
  dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  s.yaw += dy * Math.min(1, dt * (s.mode === "walk" ? 9 : 6));

  // doing a kickflip: the renderer plays it; when it's over he goes straight back to sleep
  if (s.trick !== null) {
    s.trick += dt;
    s.idleFor = 0;
    s.yawTarget = -Math.PI / 4; // always faces the camera while he skates
    if (s.trick >= TRICK_T) {
      s.trick = null;
      s.idleFor = 0;
      s.boardReturn = true; // carries the board back where it lives
      const [bx, bz] = boardSpot(obs);
      s.target = { x: bx, z: bz };
      setMode(s, "walk");
    }
    return;
  }

  // picking the skateboard up off the floor / setting it down again
  if (s.boardState === "lifting" || s.boardState === "placing") {
    s.boardT += dt;
    s.idleFor = 0;
    s.yawTarget = Math.atan2(-(BOARD_AT.z - s.z), BOARD_AT.x - s.x);
    if (s.boardT >= 0.9) {
      if (s.boardState === "lifting") {
        s.boardState = "carried";
        s.trickGo = true; // now out to the open floor with it
        s.target = { x: TRICK_SPOT.x, z: TRICK_SPOT.z };
        setMode(s, "walk");
      } else {
        s.boardState = "home";
        s.idleFor = 99; // then straight back to sleep
        s.nextWander = 40;
        setMode(s, "idle");
      }
    }
    return;
  }

  // picking a controller up off the console / putting it back
  if (s.ctlState === "lifting" || s.ctlState === "placing") {
    s.ctlT += dt;
    s.idleFor = 0;
    s.yawTarget = Math.atan2(-(s.ctlAt.z - s.z), s.ctlAt.x - s.x);
    if (s.ctlT >= 0.9) {
      if (s.ctlState === "lifting") {
        s.ctlState = "carried";
        const [cx, cz] = stageSpot(s, obs);
        s.gameGo = true; // now off to the chair with it
        s.target = { x: cx, z: cz };
        setMode(s, "walk");
      } else {
        s.ctlState = "home";
        s.ctl = -1;
        s.strolls = 1;
        s.nextWander = 2;
        setMode(s, "idle");
      }
    }
    return;
  }

  // playing the console on the yellow chair: the renderer plays the TV; when it's over he hops back down
  if (s.game !== null && !s.hop) {
    s.game += dt;
    s.idleFor = 0;
    s.yawTarget = gameFacing(s);
    if (s.game >= gameLen(s)) {
      s.game = null;
      s.returnGo = true; // hops down and carries the controller back
      if (s.stage) startHop(s, s.stage.x, s.stage.z, 0);
      setMode(s, "idle");
    }
    return;
  }

  // mid-hop: a springy arc between the floor and the sofa
  if (s.hop) {
    const h = s.hop;
    h.t += dt;
    const u = Math.min(1, h.t / 0.75);
    const e = u * u * (3 - 2 * u);
    s.x = h.fx + (h.tx - h.fx) * e;
    s.z = h.fz + (h.tz - h.fz) * e;
    s.lift = h.fl + (h.tl - h.fl) * e + 0.22 * Math.sin(Math.PI * u);
    s.yawTarget = Math.atan2(-(h.tz - h.fz), h.tx - h.fx);
    if (u >= 1) {
      s.lift = h.tl;
      s.hop = null;
      if (s.gameSeat) {
        s.gameSeat = false;
        s.game = 0;
        s.yawTarget = gameFacing(s);
        s.yaw = s.yawTarget;
        setMode(s, "idle");
      } else if (h.tl > 0 && s.goal && s.snacks.includes(s.goal)) {
        s.yawTarget = Math.PI;
        s.eating = s.goal;
        s.goal.claimed = true;
        s.biteT = 0;
        setMode(s, "eat");
      } else if (s.returnGo) {
        s.stage = null;
        const [rx, rz] = consoleSpot(s, obs);
        s.target = { x: rx, z: rz };
        setMode(s, "walk");
      } else {
        s.stage = null;
        setMode(s, "happy");
      }
    }
    return;
  }
  // woken or distracted up on the sofa with nothing to eat: hop back down
  if (s.lift > 0.01 && s.mode !== "eat" && s.stage) {
    startHop(s, s.stage.x, s.stage.z, 0);
    return;
  }

  switch (s.mode) {
    case "startled":
      if (s.modeT > 0.7) setMode(s, "idle");
      break;
    case "happy":
      if (s.modeT > 1.9) setMode(s, "idle");
      break;
    case "sleep":
      if (s.fullness > 0 && s.modeT > 9) s.fullness = 0;
      break;
    case "eat": {
      const sn = s.eating;
      if (!sn) return setMode(s, "idle");
      s.biteT += dt;
      if (s.biteT > 0.85) {
        s.biteT = 0;
        sn.bites++;
        s.events.push("crumbs");
        if (sn.bites >= 3) {
          s.snacks = s.snacks.filter((k) => k !== sn);
          s.eating = null;
          s.hunger = Math.max(0, s.hunger - 38);
          s.fed++;
          s.fullness++;
          s.events.push("fed");
          s.events.push("heart");
          // full and happy: stretch his legs with a couple of strolls, then idle, then back to bed
          s.strolls = 2;
          s.idleFor = 0;
          s.nextWander = 1.5;
          if (s.lift > 0.01 && s.stage) startHop(s, s.stage.x, s.stage.z, 0);
          else setMode(s, "happy");
        }
      }
      break;
    }
    case "idle":
    case "walk": {
      // the nearest snack that's landed
      if (!s.eating && !s.trickGo && !s.boardFetch && !s.boardReturn && !s.gameGo && !s.fetchGo && !s.returnGo && !(s.target && s.target.exit)) {
        let best: Snack | null = null;
        let bd = 1e9;
        for (const k of s.snacks) {
          if (k.age < 0.8 || k.bites >= 3) continue;
          const d = Math.hypot(k.x - s.x, k.z - s.z);
          if (d < bd) {
            bd = d;
            best = k;
          }
        }
        if (best) {
          // stand so his nose lands on it, coming from where he already is
          const ang = Math.atan2(s.z - best.z, s.x - best.x);
          const [px, pz] = best.h > 0 ? clampToFloor(1.55, best.z, obs) : clampToFloor(best.x + Math.cos(ang) * MOUTH, best.z + Math.sin(ang) * MOUTH, obs);
          s.target = { x: px, z: pz };
          if (s.mode !== "walk") setMode(s, "walk");
          s.goal = best;
        }
      }

      if (s.target) {
        const dist = Math.hypot(s.target.x - s.x, s.target.z - s.z);
        const goal = s.goal;
        if (dist > 0.06) {
          if (s.mode !== "walk") setMode(s, "walk");
          if (!steer(s, dt, s.target.x, s.target.z, obs, 0.95)) {
            // wedged: give up on this target (and any snack goal) and settle
            s.target = null;
            abortBoard(s);
            abortGame(s);
            if (s.goal) s.goal.claimed = false;
            s.goal = null;
            s.snacks = s.snacks.filter((k) => k.age < 12 || k.bites > 0);
            setMode(s, "idle");
            s.nextWander = 1.5;
          }
        } else if (s.target.exit) {
          s.atExit = s.target.exit;
          s.target = null;
          setMode(s, "idle");
          s.yawTarget = s.atExit === "dining" ? Math.PI / 2 : 0;
        } else if (goal && s.snacks.includes(goal) && goal.h > 0) {
          // a snack on the sofa: hop up beside it
          s.stage = { x: s.x, z: s.z };
          startHop(s, goal.x + 0.22, goal.z, goal.h);
        } else if (goal && s.snacks.includes(goal)) {
          s.yawTarget = Math.atan2(-(goal.z - s.z), goal.x - s.x);
          s.target = null;
          s.eating = goal;
          goal.claimed = true;
          s.biteT = 0;
          setMode(s, "eat");
        } else if (s.fetchGo) {
          // at the console: reach up and lift the controller off it
          s.fetchGo = false;
          s.target = null;
          s.ctlState = "lifting";
          s.ctlT = 0;
          setMode(s, "idle");
        } else if (s.returnGo) {
          s.returnGo = false;
          s.target = null;
          s.ctlState = "placing";
          s.ctlT = 0;
          setMode(s, "idle");
        } else if (s.gameGo) {
          // at the foot of the chair: hop up onto it
          s.gameGo = false;
          s.target = null;
          s.stage = { x: s.x, z: s.z };
          s.gameSeat = true;
          startHop(s, seatOf(s).x, seatOf(s).z, seatOf(s).h);
        } else if (s.boardFetch) {
          // at the board: reach down and pick it up
          s.boardFetch = false;
          s.target = null;
          s.boardState = "lifting";
          s.boardT = 0;
          setMode(s, "idle");
        } else if (s.boardReturn) {
          s.boardReturn = false;
          s.target = null;
          s.boardState = "placing";
          s.boardT = 0;
          setMode(s, "idle");
        } else if (s.trickGo) {
          // at the spot: face the room and drop the board
          s.trickGo = false;
          s.target = null;
          s.yawTarget = -Math.PI / 4;
          s.yaw = s.yawTarget;
          s.trick = 0;
          setMode(s, "idle");
        } else {
          s.target = null;
          setMode(s, "idle");
        }
      } else {
        if (s.mode === "walk") setMode(s, "idle");
        // wander a little, or nod off
        s.nextWander -= dt;
        if (s.wander && s.nextWander <= 0 && s.mode === "idle") {
          const [wx, wz] = clampToFloor(s.x + (Math.random() - 0.5) * 2, s.z + (Math.random() - 0.5) * 1.6, obs);
          if (Math.hypot(wx - s.x, wz - s.z) > 0.45) {
            s.target = { x: wx, z: wz };
            setMode(s, "walk");
          }
          if (s.strolls > 0) {
            s.strolls--;
            s.nextWander = 1.5 + Math.random() * 1.5;
          } else s.nextWander = 6 + Math.random() * 8;
        }
        if (s.idleFor > 14 && s.mode === "idle") {
          if (atBed(s)) {
            s.yawTarget = -Math.PI / 4; // curl up facing the room
            setMode(s, "sleep");
          } else {
            {
              const [bx, bz] = [BED.x, BED.z];
              s.target = { x: bx, z: bz };
            }
            setMode(s, "walk");
          }
        }
      }
      break;
    }
  }
}
