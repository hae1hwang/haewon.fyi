"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { PET_H, PET_W, petRows, type PetFrame } from "./dog";
import { FLAME, buildScene } from "./scene";
import {
  BANG,
  BUBBLE,
  BUBBLE_H,
  BUBBLE_W,
  CRUMB,
  HEART,
  HEART_EMPTY,
  SNACKS,
  SNACK_W,
  SPARKLE,
  Z,
  textRows,
  toPaths,
  type Rows,
} from "./sprites";
import {
  TICK_MS,
  dropSnack,
  fit,
  happiness,
  isHungry,
  newWorld,
  pet,
  step,
  type World,
} from "./world";

// What the closed site shows: a pixel dog in a cosy living room that fills the window.
// The room is a grid of pixels sized to the screen (each pixel `s` screen pixels wide), so the
// 1px lines stay crisp. The message and buttons sit in a little dialog box at the bottom.

type Layout = {
  W: number; // grid size
  H: number;
  s: number; // screen pixels per grid pixel
  base: number; // where the wall meets the floor
  top: number; // the dog's furthest-back row
  bottom: number; // and furthest-forward
};

// a whole number of device pixels per grid pixel, so every line is the same thickness
function pickScale(vw: number, dpr: number) {
  const base = vw < 640 ? 3 : vw < 900 ? 4 : vw < 1200 ? 5 : 6;
  for (const d of [0, 0.5, -0.5, 1, -1]) {
    const s = base + d;
    if (s >= 2 && Number.isInteger(Math.round(s * dpr * 1000) / 1000)) return s;
  }
  return base;
}

function layoutFor(vw: number, vh: number, reservePx: number): Layout {
  const s = pickScale(vw, window.devicePixelRatio || 1);
  const W = Math.ceil(vw / s);
  const H = Math.ceil(vh / s);
  const bottom = Math.max(30, H - Math.ceil(reservePx / s));
  const base = Math.max(40, Math.min(88, Math.round(H * 0.38), bottom - 24));
  return { W, H, s, base, top: base + 9, bottom };
}

// a frozen copy of the world, so React never reads the live one while it's being changed
function snapshot(w: World): World {
  return { ...w, snacks: w.snacks.map((s) => ({ ...s })), parts: w.parts.map((p) => ({ ...p })) };
}

function Sprite({
  rows,
  x,
  y,
  cropFrom,
  cropTo,
  opacity,
  flip,
  width,
}: {
  rows: Rows;
  x: number;
  y: number;
  cropFrom?: number;
  cropTo?: number;
  opacity?: number;
  flip?: boolean;
  width?: number;
}) {
  const transform = flip
    ? `translate(${Math.round(x) + (width ?? rows[0].length)} ${Math.round(y)}) scale(-1 1)`
    : `translate(${Math.round(x)} ${Math.round(y)})`;
  return (
    <g transform={transform} opacity={opacity}>
      {toPaths(rows, cropFrom, cropTo).map((p) => (
        <path key={p.colour} d={p.d} fill={p.colour} />
      ))}
    </g>
  );
}

// how the dog looks right now
function frameFor(w: World): { frame: PetFrame; dy: number } {
  const hop = !w.reduced && w.t % 2 === 0;
  const walking = w.mode === "walk";
  let pose: PetFrame["pose"] = "stand";
  let eyes: PetFrame["eyes"] = "open";
  let mouth: PetFrame["mouth"] = "flat";
  let dy = 0;
  // a lazy wag while it waits, a fast one when it's happy
  let tail: PetFrame["tail"] = Math.floor(w.t / 5) % 2 === 0 ? 0 : 1;

  switch (w.mode) {
    case "sleep":
      pose = "sleep";
      break;
    case "startled":
      eyes = "wide";
      dy = w.reduced ? 0 : -3;
      break;
    case "happy":
      eyes = "happy";
      mouth = "tongue";
      tail = w.t % 2 === 0 ? 0 : 1;
      dy = hop ? -1 : 0;
      break;
    case "eat":
      pose = "eat";
      mouth = w.modeT % 3 === 0 ? "flat" : "tongue";
      break;
    default:
      if (w.blinkT > 0) eyes = "blink";
      mouth = w.hunger < 40 ? "smile" : "flat";
      if (walking) {
        tail = w.t % 3 === 0 ? 0 : 1;
        dy = hop ? -1 : 0;
      }
  }

  return {
    dy,
    frame: { pose, eyes, mouth, tail, legs: walking ? (w.t % 2 === 0 ? 1 : 2) : 0 },
  };
}

function PixelIcon({ rows, unit }: { rows: Rows; unit: number }) {
  return (
    <svg
      width={rows[0].length * unit}
      height={rows.length * unit}
      viewBox={`0 0 ${rows[0].length} ${rows.length}`}
      shapeRendering="crispEdges"
      aria-hidden
    >
      {toPaths(rows).map((p) => (
        <path key={p.colour} d={p.d} fill={p.colour} />
      ))}
    </svg>
  );
}

function PixelButton({
  icon,
  unit,
  onClick,
  children,
}: {
  icon: Rows;
  unit: number;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2 border border-[#3a3a38] bg-[#f4f4f0] px-4 py-1.5 text-[13px] font-semibold text-[#3a3a38] shadow-[0_2px_0_#3a3a38] transition-transform hover:bg-white active:translate-y-[1px] active:shadow-[0_1px_0_#3a3a38] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--aqua-accent)]"
    >
      <PixelIcon rows={icon} unit={unit} />
      {children}
    </button>
  );
}

const clockText = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  // the colon blinks every second
  return `${pad(d.getHours())}${d.getSeconds() % 2 ? " " : ":"}${pad(d.getMinutes())}`;
};

export function Offline() {
  const world = useRef<World | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const pointerX = useRef<number | null>(null);
  const layoutRef = useRef<Layout | null>(null);
  const told = useRef({ pet: false, feed: false });
  const [view, setView] = useState<World>(() => newWorld(false));
  const [layout, setLayout] = useState<Layout | null>(null);
  const [clock, setClock] = useState("");

  const scene = useMemo(
    () => (layout ? buildScene(layout.W, layout.H, layout.base, layout.top, layout.bottom) : null),
    [layout],
  );

  // the dog's heartbeat
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const w = (world.current = newWorld(reduced));
    let timer: number | undefined;

    const tick = () => {
      // when it's just sitting there, the dog turns to face the visitor's pointer
      const svg = svgRef.current;
      if (svg && w.mode === "idle" && pointerX.current !== null) {
        const r = svg.getBoundingClientRect();
        const centre = r.left + (w.x + PET_W / 2) * (layoutRef.current?.s ?? 4);
        const dx = pointerX.current - centre;
        if (Math.abs(dx) > 40) w.dir = dx > 0 ? 1 : -1;
      }
      step(w);
      setView(snapshot(w));
      setClock(clockText());
    };
    const start = () => {
      if (timer === undefined) timer = window.setInterval(tick, TICK_MS);
    };
    const stop = () => {
      window.clearInterval(timer);
      timer = undefined;
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    const onPointer = (e: PointerEvent) => (pointerX.current = e.clientX);

    start();
    tick();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pointermove", onPointer);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  // size the room to the window, leaving space under the dog's floor for the dialog box
  useEffect(() => {
    const apply = () => {
      const panel = panelRef.current;
      // the box, its gap from the bottom edge, and the footer line below it
      const reserve = panel ? panel.offsetHeight + 56 : 200;
      const next = layoutFor(window.innerWidth, window.innerHeight, reserve);
      layoutRef.current = next;
      if (world.current) fit(world.current, next.W, next.top, next.bottom);
      setLayout((prev) =>
        prev && prev.W === next.W && prev.H === next.H && prev.s === next.s && prev.base === next.base && prev.bottom === next.bottom
          ? prev
          : next,
      );
    };
    apply();
    window.addEventListener("resize", apply);
    const ro = new ResizeObserver(apply);
    if (panelRef.current) ro.observe(panelRef.current);
    return () => {
      window.removeEventListener("resize", apply);
      ro.disconnect();
    };
  }, []);

  const doPet = useCallback(() => {
    const w = world.current;
    if (!w) return;
    pet(w);
    setView(snapshot(w));
    if (!told.current.pet) {
      told.current.pet = true;
      track("offline-pet");
    }
  }, []);

  const doFeed = useCallback((atX?: number, atY?: number) => {
    const w = world.current;
    if (!w) return;
    dropSnack(w, atX, atY);
    setView(snapshot(w));
    if (!told.current.feed) {
      told.current.feed = true;
      track("offline-feed");
    }
  }, []);

  // where a pointer is on the pixel grid
  const toArt = (e: React.PointerEvent) => {
    const r = svgRef.current!.getBoundingClientRect();
    const s = layoutRef.current?.s ?? 4;
    return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s };
  };
  const overPet = (a: { x: number; y: number }) => {
    const w = world.current;
    return !!w && a.x >= w.x - 2 && a.x <= w.x + PET_W + 2 && a.y >= w.y - PET_H - 3 && a.y <= w.y + 1;
  };

  const { frame, dy } = frameFor(view);
  const showBubble = isHungry(view) && view.snacks.length === 0 && (view.mode === "idle" || view.mode === "walk");
  const bubbleBob = !view.reduced && Math.floor(view.t / 4) % 2 === 0 ? 0 : 1;
  const bubbleX = view.dir === 1 ? view.x + PET_W - BUBBLE_W - 1 : view.x + 1;
  const bubbleY = view.y - PET_H - BUBBLE_H - 1 + bubbleBob;
  const flame = FLAME[view.reduced ? 0 : Math.floor(view.t / 2) % 2];
  const nextSnack = SNACKS[view.nextKind % SNACKS.length];
  const hearts = happiness(view);
  const clockRows = clock ? textRows(clock) : null;

  // things standing on the floor are drawn back to front
  const drawn: { y: number; node: React.ReactNode }[] = view.snacks.map((s) => {
    const bite = s.bites * 3;
    const fromLeft = view.x < s.x;
    return {
      y: s.by,
      node: (
        <Sprite
          key={`s${s.id}`}
          rows={SNACKS[s.kind]}
          x={s.x}
          y={s.y}
          cropFrom={fromLeft ? bite : 0}
          cropTo={fromLeft ? SNACK_W : SNACK_W - bite}
        />
      ),
    };
  });
  drawn.push({
    y: view.y + 0.5,
    node: (
      <g key="dog">
        <rect x={view.x + 4} y={view.y} width={PET_W - 8} height={1} fill="#3a3a38" opacity={0.22} />
        <Sprite
          rows={petRows(frame)}
          x={view.x}
          y={view.y - PET_H + dy}
          flip={view.dir === -1}
          width={PET_W}
        />
      </g>
    ),
  });
  drawn.sort((a, b) => a.y - b.y);

  return (
    <main className="fixed inset-0 overflow-hidden" style={{ background: "var(--desktop-bg)" }}>
      {layout && scene && (
        <svg
          ref={svgRef}
          viewBox={`0 0 ${layout.W} ${layout.H}`}
          width={layout.W * layout.s}
          height={layout.H * layout.s}
          className="absolute left-0 top-0 block max-w-none cursor-pointer select-none"
          style={{ touchAction: "none" }}
          shapeRendering="crispEdges"
          role="img"
          aria-label="A fluffy white dog in a cosy living room. Tap the dog to pet it, or tap the floor to drop it a snack."
          onPointerDown={(e) => {
            const a = toArt(e);
            if (overPet(a)) doPet();
            else doFeed(a.x, a.y);
          }}
          onPointerMove={(e) => {
            // stroking: a mouse just passes over, a finger has to be down
            if ((e.pointerType === "mouse" || e.buttons > 0) && overPet(toArt(e))) doPet();
          }}
        >
          <Sprite rows={scene.rows} x={0} y={0} />
          {scene.flames.map((f) => (
            <Sprite key={f.x} rows={flame} x={f.x} y={f.y} />
          ))}

          {drawn.map((d) => d.node)}

          {/* thought bubble asking for a snack */}
          {showBubble && (
            <>
              <Sprite rows={BUBBLE} x={bubbleX} y={bubbleY} />
              <Sprite rows={nextSnack} x={bubbleX + 2} y={bubbleY + 2} />
            </>
          )}
          {view.mode === "startled" && (
            <Sprite rows={BANG} x={view.dir === 1 ? view.x + PET_W - 8 : view.x + 8} y={view.y - PET_H - 5} />
          )}

          {/* hearts, crumbs, zzz */}
          {view.parts.map((p) => {
            const fade = p.life - p.age <= 4 ? 0.5 : 1;
            const rows = p.kind === "heart" ? HEART : p.kind === "z" ? Z : p.kind === "sparkle" ? SPARKLE : CRUMB;
            return <Sprite key={p.id} rows={rows} x={p.x} y={p.y} opacity={fade} />;
          })}

          {/* status: hearts on the left, the visitor's local time on the right */}
          {[0, 1, 2].map((i) => (
            <Sprite key={i} rows={i < hearts ? HEART : HEART_EMPTY} x={4 + i * 7} y={3} />
          ))}
          {clockRows && <Sprite rows={clockRows} x={layout.W - 4 - clockRows[0].length} y={3} />}
        </svg>
      )}

      {/* the message, as a little dialog box at the bottom */}
      <div
        ref={panelRef}
        className="absolute bottom-10 left-1/2 w-[min(92vw,380px)] -translate-x-1/2 border border-[#3a3a38] bg-[#f4f4f0] px-5 py-4 text-center shadow-[0_3px_0_#3a3a38]"
      >
        <p className="text-balance text-[15px] leading-[1.45] text-[#3a3a38]">
          I&rsquo;m making some updates to haewon.fyi. Back soon!
        </p>
        <div className="mt-3.5 flex justify-center gap-3">
          <PixelButton icon={HEART} unit={3} onClick={doPet}>
            Pet
          </PixelButton>
          <PixelButton icon={nextSnack} unit={2} onClick={() => doFeed()}>
            Feed
          </PixelButton>
        </div>
        <p className="mt-2.5 h-3.5 text-[11px] leading-[14px] text-[#8a8a85]" aria-live="off">
          {view.petted + view.fed > 0 ? `petted ${view.petted}× · fed ${view.fed}×` : ""}
        </p>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-4 py-2.5 text-[11px] text-[#7d7d79] opacity-80">
        Haewon Hwang · Made in NYC ♡
      </div>
    </main>
  );
}
