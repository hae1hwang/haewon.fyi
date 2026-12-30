// What plays on the living-room TV for the "Grand Theft Haewon" easter egg. Everything is drawn live on a 2D canvas
// (nothing is downloaded): a power-on, a stylised "GTH 6" title screen, a short original sunset-drive clip in a generic
// open-world-game style, then the TV switches off again.

export const TV_W = 640;
export const TV_H = 360;
export const GAME_T = 14.2; // seconds he sits there in total
const ON_AT = 0.5; // the TV clicks on a moment after he sits down
const LAND_END = 4.7; // title screen length (after power-on)
const FOOT_END = 12.4; // end of the drive clip
const OFF_END = 13.1; // end of the power-off

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => 1 - Math.pow(1 - clamp01(v), 3);

function mulberry(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Bld = { x: number; w: number; h: number; win: number };
const SPAN = 1400;
const makeLayer = (seed: number, minH: number, maxH: number, minW: number, maxW: number): Bld[] => {
  const r = mulberry(seed);
  const out: Bld[] = [];
  let x = 0;
  while (x < SPAN) {
    const w = minW + r() * (maxW - minW);
    out.push({ x, w, h: minH + r() * (maxH - minH), win: r() });
    x += w + r() * 4;
  }
  return out;
};
let far: Bld[] | null = null;
let near: Bld[] | null = null;

function drawLayer(c: CanvasRenderingContext2D, layer: Bld[], base: number, scroll: number, fill: string, lit: boolean, f: number) {
  c.fillStyle = fill;
  const off = -(scroll % SPAN);
  for (let rep = 0; rep < 2; rep++) {
    for (const b of layer) {
      const x = b.x + off + rep * SPAN;
      if (x > TV_W + 10 || x + b.w < -10) continue;
      c.fillStyle = fill;
      c.fillRect(x, base - b.h, b.w, b.h + 4);
      if (lit) {
        c.fillStyle = "rgba(255,190,110,.85)";
        for (let wy = base - b.h + 6; wy < base - 4; wy += 9) {
          for (let wx = x + 3; wx < x + b.w - 3; wx += 7) {
            if (((Math.floor(wx * 13 + wy * 7 + b.win * 99) & 3) === 0) && Math.sin(f * 0.7 + wx) > -0.9) c.fillRect(wx, wy, 3, 4);
          }
        }
      }
    }
  }
}

function palm(c: CanvasRenderingContext2D, x: number, base: number, s: number, sway: number) {
  c.strokeStyle = "#1a0b24";
  c.fillStyle = "#1a0b24";
  c.lineWidth = Math.max(2, 5 * s);
  c.lineCap = "round";
  const topX = x + sway * s;
  const topY = base - 150 * s;
  c.beginPath();
  c.moveTo(x, base);
  c.quadraticCurveTo(x + 6 * s, base - 80 * s, topX, topY);
  c.stroke();
  c.lineWidth = Math.max(1.5, 3 * s);
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI + (i / 6) * Math.PI;
    const len = 62 * s;
    c.beginPath();
    c.moveTo(topX, topY);
    c.quadraticCurveTo(topX + Math.cos(a) * len * 0.6, topY + Math.sin(a) * len * 0.5 - 18 * s, topX + Math.cos(a) * len, topY + Math.sin(a) * len * 0.15 + 30 * s);
    c.stroke();
  }
}

function sunset(c: CanvasRenderingContext2D, horizon: number) {
  const g = c.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, "#241049");
  g.addColorStop(0.45, "#a62b83");
  g.addColorStop(0.8, "#ff6f61");
  g.addColorStop(1, "#ffc15a");
  c.fillStyle = g;
  c.fillRect(0, 0, TV_W, horizon + 1);
}

function sun(c: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  const glow = c.createRadialGradient(cx, cy, r * 0.5, cx, cy, r * 2.6);
  glow.addColorStop(0, "rgba(255,200,120,.55)");
  glow.addColorStop(1, "rgba(255,120,120,0)");
  c.fillStyle = glow;
  c.fillRect(cx - r * 3, cy - r * 3, r * 6, r * 6);
  const g = c.createLinearGradient(0, cy - r, 0, cy + r);
  g.addColorStop(0, "#fff2a8");
  g.addColorStop(1, "#ff5f7a");
  c.fillStyle = g;
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.fill();
}

// ---------------------------------------------------------------- title screen
function landing(c: CanvasRenderingContext2D, u: number) {
  const horizon = TV_H * 0.62;
  sunset(c, horizon);
  sun(c, TV_W / 2, horizon - 6, 72);
  // retro slits through the sun
  c.fillStyle = "#e9566f";
  for (let i = 0; i < 6; i++) c.fillRect(TV_W / 2 - 80, horizon - 52 + i * 11, 160, 2 + i * 0.9);
  if (!far) far = makeLayer(3, 20, 70, 14, 34);
  if (!near) near = makeLayer(9, 30, 120, 18, 44);
  drawLayer(c, far, horizon, u * 3, "#43195f", false, u);
  drawLayer(c, near, horizon + 2, u * 6 + 300, "#1d0b33", true, u);
  c.fillStyle = "#12061f";
  c.fillRect(0, horizon + 2, TV_W, TV_H - horizon);
  palm(c, 70, TV_H + 6, 1.5, Math.sin(u * 1.2) * 4);
  palm(c, 578, TV_H + 6, 1.7, Math.sin(u * 1.1 + 1) * 4);
  palm(c, 150, TV_H + 6, 0.95, Math.sin(u * 1.3 + 2) * 3);

  // title
  const a = ease(u / 0.9);
  const sc = 1.1 - 0.1 * ease(u / 3.2);
  c.save();
  c.globalAlpha = a;
  c.translate(TV_W / 2, TV_H * 0.4);
  c.scale(sc, sc);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = "italic 900 118px Impact, 'Arial Black', 'Helvetica Neue', sans-serif";
  const grad = c.createLinearGradient(0, -60, 0, 60);
  grad.addColorStop(0, "#fff5d6");
  grad.addColorStop(0.5, "#ff9fcb");
  grad.addColorStop(1, "#ff7a45");
  c.lineJoin = "round";
  c.lineWidth = 12;
  c.strokeStyle = "#2b0d44";
  c.strokeText("GTH 6", 0, 0);
  c.fillStyle = grad;
  c.fillText("GTH 6", 0, 0);
  c.font = "700 17px 'Helvetica Neue', Arial, sans-serif";
  c.fillStyle = "#fff";
  c.shadowColor = "rgba(40,10,70,.9)";
  c.shadowBlur = 6;
  (c as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "7px";
  c.fillText("GRAND THEFT HAEWON", 3, 78);
  (c as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "0px";
  c.restore();

  if (u > 1.6 && Math.floor((u - 1.6) / 0.55) % 2 === 0) {
    c.save();
    c.textAlign = "center";
    c.font = "700 15px 'Helvetica Neue', Arial, sans-serif";
    c.fillStyle = "#fff";
    c.shadowColor = "rgba(0,0,0,.7)";
    c.shadowBlur = 5;
    (c as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "4px";
    c.fillText("PRESS START", TV_W / 2, TV_H - 34);
    c.restore();
  }
  c.fillStyle = "rgba(255,255,255,.55)";
  c.font = "10px 'Helvetica Neue', Arial, sans-serif";
  c.textAlign = "center";
  c.fillText("A totally real game. Coming soon.", TV_W / 2, TV_H - 12);
}

// ---------------------------------------------------------------- the drive
function drive(c: CanvasRenderingContext2D, f: number) {
  const horizon = TV_H * 0.5;
  sunset(c, horizon);
  sun(c, TV_W * 0.62, horizon - 14, 56);
  if (!far) far = makeLayer(3, 20, 70, 14, 34);
  if (!near) near = makeLayer(9, 30, 120, 18, 44);
  const boost = 1 + 0.9 * clamp01((f - 3.5) / 1.2);
  drawLayer(c, far, horizon, f * 14 * boost, "#4b1d63", false, f);
  drawLayer(c, near, horizon + 1, f * 34 * boost + 300, "#210c38", true, f);
  c.fillStyle = "#1b0e2c";
  c.fillRect(0, horizon, TV_W, TV_H - horizon);

  // road
  const vx = TV_W / 2 + Math.sin(f * 0.5) * 18;
  c.fillStyle = "#2c2440";
  c.beginPath();
  c.moveTo(vx - 14, horizon);
  c.lineTo(vx + 14, horizon);
  c.lineTo(TV_W * 0.98, TV_H);
  c.lineTo(TV_W * 0.02, TV_H);
  c.closePath();
  c.fill();
  c.strokeStyle = "rgba(255,170,120,.7)";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(vx - 14, horizon);
  c.lineTo(TV_W * 0.02, TV_H);
  c.moveTo(vx + 14, horizon);
  c.lineTo(TV_W * 0.98, TV_H);
  c.stroke();
  const speed = 1.3 * boost;
  c.fillStyle = "#ffe6a8";
  for (let k = 0; k < 14; k++) {
    const p = ((k / 14 + f * speed * 0.35) % 1 + 1) % 1;
    const p2 = Math.min(1, p + 0.035);
    const y1 = horizon + (TV_H - horizon) * p * p;
    const y2 = horizon + (TV_H - horizon) * p2 * p2;
    const w1 = 0.5 + 6 * p;
    const w2 = 0.5 + 6 * p2;
    const x1 = vx + (TV_W / 2 - vx) * p * 0.0;
    c.beginPath();
    c.moveTo(x1 - w1, y1);
    c.lineTo(x1 + w1, y1);
    c.lineTo(x1 + w2, y2);
    c.lineTo(x1 - w2, y2);
    c.closePath();
    c.fill();
  }
  // palms rushing past on both sides
  for (let k = 0; k < 6; k++) {
    const p = ((k / 6 + f * speed * 0.22) % 1 + 1) % 1;
    const s = 0.12 + 1.5 * p * p;
    const y = horizon + (TV_H - horizon) * p * p + 4;
    const off = 30 + 330 * p * p;
    palm(c, vx - off, y, s, Math.sin(f + k) * 3);
    palm(c, vx + off + 20, y, s, Math.sin(f * 1.1 + k * 2) * 3);
  }

  // the car, from behind
  const sway = Math.sin(f * 2.4) * 5 + Math.sin(f * 0.9) * 8;
  const cx = TV_W / 2 + sway;
  const cy = TV_H * 0.84 + Math.sin(f * 14) * 0.8;
  c.save();
  c.translate(cx, cy);
  c.rotate(Math.sin(f * 2.4) * 0.012);
  c.fillStyle = "rgba(0,0,0,.35)";
  c.beginPath();
  c.ellipse(0, 18, 78, 9, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#0f0d14";
  c.fillRect(-62, 6, 22, 16);
  c.fillRect(40, 6, 22, 16);
  const body = c.createLinearGradient(0, -30, 0, 16);
  body.addColorStop(0, "#ff4f8b");
  body.addColorStop(1, "#b81f63");
  c.fillStyle = body;
  c.beginPath();
  c.roundRect(-72, -14, 144, 30, 9);
  c.fill();
  c.fillStyle = "#e33d78";
  c.beginPath();
  c.moveTo(-50, -14);
  c.lineTo(-36, -36);
  c.lineTo(36, -36);
  c.lineTo(50, -14);
  c.closePath();
  c.fill();
  c.fillStyle = "#2a1640";
  c.beginPath();
  c.moveTo(-41, -16);
  c.lineTo(-31, -32);
  c.lineTo(31, -32);
  c.lineTo(41, -16);
  c.closePath();
  c.fill();
  const tail = 0.65 + 0.35 * Math.sin(f * 8);
  c.fillStyle = `rgba(255,60,70,${0.8 + 0.2 * tail})`;
  c.shadowColor = "#ff3b4a";
  c.shadowBlur = 14;
  c.fillRect(-68, -6, 24, 7);
  c.fillRect(44, -6, 24, 7);
  c.shadowBlur = 0;
  c.fillStyle = "#f6f0dc";
  c.fillRect(-14, 0, 28, 10);
  c.fillStyle = "#222";
  c.font = "700 8px Arial, sans-serif";
  c.textAlign = "center";
  c.fillText("GTH 6", 0, 8);
  c.restore();

  // sirens: the screen edge pulses red and blue once the "wanted" level shows up
  if (f > 3.4) {
    const a = 0.18 + 0.14 * Math.sin(f * 14);
    const side = Math.sin(f * 7) > 0;
    const sg = c.createLinearGradient(side ? 0 : TV_W, 0, side ? TV_W * 0.5 : TV_W * 0.5, 0);
    sg.addColorStop(0, side ? `rgba(255,40,70,${a})` : `rgba(60,110,255,${a})`);
    sg.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = sg;
    c.fillRect(0, 0, TV_W, TV_H);
  }

  // HUD
  c.save();
  c.textBaseline = "middle";
  // minimap
  c.fillStyle = "rgba(12,8,24,.75)";
  c.beginPath();
  c.arc(58, TV_H - 62, 40, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "rgba(255,255,255,.8)";
  c.lineWidth = 2;
  c.stroke();
  c.save();
  c.beginPath();
  c.arc(58, TV_H - 62, 38, 0, Math.PI * 2);
  c.clip();
  c.strokeStyle = "#6c5aa8";
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(20, TV_H - 40 + ((f * 18) % 30));
  c.lineTo(58, TV_H - 62);
  c.lineTo(96, TV_H - 90 + ((f * 18) % 30));
  c.moveTo(58, TV_H - 110);
  c.lineTo(58, TV_H - 20);
  c.stroke();
  c.strokeStyle = "#ff6fae";
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(58, TV_H - 62);
  c.lineTo(58, TV_H - 110);
  c.stroke();
  c.restore();
  c.fillStyle = "#fff";
  c.beginPath();
  c.moveTo(58, TV_H - 70);
  c.lineTo(52, TV_H - 55);
  c.lineTo(64, TV_H - 55);
  c.closePath();
  c.fill();
  // health and armour
  c.fillStyle = "rgba(0,0,0,.55)";
  c.fillRect(104, TV_H - 74, 86, 8);
  c.fillRect(104, TV_H - 60, 86, 8);
  c.fillStyle = "#6fe39a";
  c.fillRect(104, TV_H - 74, 86, 8);
  c.fillStyle = "#6fb7ff";
  c.fillRect(104, TV_H - 60, 62, 8);
  // money
  c.textAlign = "right";
  c.font = "800 26px Impact, 'Arial Black', sans-serif";
  c.fillStyle = "#fff";
  c.shadowColor = "rgba(0,0,0,.8)";
  c.shadowBlur = 5;
  c.fillText(`$${(1250000 + Math.floor(f * 380)).toLocaleString("en-US")}`, TV_W - 18, 28);
  // stars
  if (f > 3.4) {
    for (let i = 0; i < 5; i++) {
      const on = i < 3;
      c.fillStyle = on ? (Math.floor(f * 4) % 2 ? "#ffd84a" : "#ffffff") : "rgba(255,255,255,.25)";
      c.font = "20px Arial, sans-serif";
      c.fillText("★", TV_W - 18 - (4 - i) * 22, 56);
    }
  }
  // subtitle
  if (f > 0.6 && f < 3.2) {
    c.textAlign = "center";
    c.font = "600 13px 'Helvetica Neue', Arial, sans-serif";
    c.fillStyle = "#fff";
    c.fillText("\u201CJust one more lap around the block.\u201D", TV_W / 2, TV_H - 22);
  } else if (f > 4.4 && f < 7.4) {
    c.textAlign = "center";
    c.font = "600 13px 'Helvetica Neue', Arial, sans-serif";
    c.fillStyle = "#fff";
    c.fillText("\u201COkay, now we are in trouble.\u201D", TV_W / 2, TV_H - 22);
  }
  c.restore();
}

// ---------------------------------------------------------------- the whole timeline
// returns false while the TV is off (the caller hides the screen)
export function drawTv(c: CanvasRenderingContext2D, t: number): boolean {
  if (t < ON_AT || t > ON_AT + OFF_END + 0.1) return false;
  const u = t - ON_AT;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = "#000";
  c.fillRect(0, 0, TV_W, TV_H);

  // squash for the power-on and power-off effects
  let sy = 1;
  let sx = 1;
  let bright = 0;
  if (u < 0.4) {
    sy = Math.max(0.006, ease(u / 0.4));
    bright = 1 - u / 0.4;
  } else if (u > FOOT_END) {
    const k = (u - FOOT_END) / (OFF_END - FOOT_END);
    sy = Math.max(0.004, 1 - ease(k * 1.6));
    sx = k > 0.62 ? Math.max(0.02, 1 - (k - 0.62) / 0.38) : 1;
    bright = k;
  }
  c.save();
  c.translate(TV_W / 2, TV_H / 2);
  c.scale(sx, sy);
  c.translate(-TV_W / 2, -TV_H / 2);
  if (u < LAND_END) landing(c, u);
  else drive(c, u - LAND_END - 0.25);
  // flash on the cut from the title to the clip
  const cut = u - LAND_END;
  if (cut > -0.15 && cut < 0.3) {
    c.fillStyle = `rgba(255,255,255,${Math.max(0, 1 - Math.abs(cut - 0.05) / 0.25)})`;
    c.fillRect(0, 0, TV_W, TV_H);
  }
  c.restore();
  if (bright > 0) {
    c.fillStyle = `rgba(255,255,255,${Math.min(0.9, bright)})`;
    c.fillRect(TV_W / 2 - TV_W * 0.5 * sx, TV_H / 2 - Math.max(1.5, TV_H * 0.5 * sy), TV_W * sx, Math.max(3, TV_H * sy));
  }

  // CRT feel: scanlines and a soft vignette
  c.fillStyle = "rgba(0,0,0,.12)";
  for (let y = 0; y < TV_H; y += 3) c.fillRect(0, y, TV_W, 1);
  const v = c.createRadialGradient(TV_W / 2, TV_H / 2, TV_H * 0.35, TV_W / 2, TV_H / 2, TV_W * 0.62);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,.5)");
  c.fillStyle = v;
  c.fillRect(0, 0, TV_W, TV_H);
  return true;
}

// how bright the glow the TV throws into the room is right now (0..1)
export function tvGlow(t: number): number {
  if (t < ON_AT || t > ON_AT + OFF_END) return 0;
  const u = t - ON_AT;
  if (u < 0.4) return ease(u / 0.4) * 0.6;
  if (u > FOOT_END) return Math.max(0, 1 - (u - FOOT_END) / (OFF_END - FOOT_END));
  const flick = 0.85 + 0.15 * Math.sin(t * 17) * Math.sin(t * 5.3);
  return flick * (u < LAND_END ? 0.8 : 1);
}
