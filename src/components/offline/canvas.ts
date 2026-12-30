// A tiny drawing surface for pixel art: a grid of one-character pixels ("." is see-through)
// with the few shapes the scene and the dog are built from.

export class Canvas {
  readonly g: string[][];

  constructor(
    readonly w: number,
    readonly h: number,
    fill = ".",
  ) {
    this.g = Array.from({ length: h }, () => Array<string>(w).fill(fill));
  }

  get(x: number, y: number) {
    return this.g[y]?.[x] ?? ".";
  }
  put(x: number, y: number, c: string) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && x < this.w && y >= 0 && y < this.h) this.g[y][x] = c;
  }
  rect(x: number, y: number, w: number, h: number, c: string) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(x + i, y + j, c);
  }
  hline(x: number, y: number, len: number, c: string) {
    this.rect(x, y, len, 1, c);
  }
  vline(x: number, y: number, len: number, c: string) {
    this.rect(x, y, 1, len, c);
  }
  // a box with a 1px outline
  box(x: number, y: number, w: number, h: number, fill: string, line = "o") {
    this.rect(x, y, w, h, line);
    this.rect(x + 1, y + 1, w - 2, h - 2, fill);
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, c: string) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
        if (((x - cx) / (rx + 0.5)) ** 2 + ((y - cy) / (ry + 0.5)) ** 2 <= 1) this.put(x, y, c);
  }
  // an ellipse with a 1px outline
  disc(cx: number, cy: number, rx: number, ry: number, fill: string) {
    this.ellipse(cx, cy, rx, ry, "o");
    this.ellipse(cx, cy, rx - 1, ry - 1, fill);
  }
  paste(rows: readonly string[], x: number, y: number) {
    rows.forEach((r, j) => [...r].forEach((ch, i) => ch !== "." && this.put(x + i, y + j, ch)));
  }
  rows(): string[] {
    return this.g.map((r) => r.join(""));
  }
}
