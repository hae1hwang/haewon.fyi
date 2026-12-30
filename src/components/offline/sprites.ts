// All the pixel art for the offline page, drawn as text grids (one character per pixel,
// "." is see-through). Four greens, like an old handheld's LCD, and 1px lines throughout.

export type Rows = readonly string[];

// every tone is built from the desktop's own beige (#dfdfdb): this is the wall, the rest step lighter and darker
export const PALETTE: Record<string, string> = {
  o: "#3a3a38", // ink, the same as the desktop's labels
  k: "#a3a39d", // dark mid
  m: "#c4c4be", // mid
  a: "#dfdfdb", // the desktop beige
  e: "#f4f4f0", // lightest
};

// Turns a filled shape into a sprite with a 1px ink outline drawn around it.
// "#" cells take the `fill` colour; any other letter is used as that colour directly.
export function fromMask(mask: Rows, fill = "e"): string[] {
  const h = mask.length;
  const w = mask[0].length;
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && mask[y][x] !== ".";
  const out: string[] = [];
  for (let y = -1; y <= h; y++) {
    let row = "";
    for (let x = -1; x <= w; x++) {
      if (solid(x, y)) row += mask[y][x] === "#" ? fill : mask[y][x];
      else if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) row += "o";
      else row += ".";
    }
    out.push(row);
  }
  return out;
}

// ---- small things ----

export const HEART: Rows = [".o.o.", "ooooo", "ooooo", ".ooo.", "..o.."];
export const HEART_EMPTY: Rows = [".o.o.", "o.o.o", "o...o", ".o.o.", "..o.."];

export const SNACKS: Rows[] = [
  // cookie
  fromMask([
    "..###..",
    ".#####.",
    "###o###",
    "#####o#",
    "#o#####",
    ".##o##.",
    "..###..",
  ]),
  // apple
  fromMask([
    "....k..",
    ".mm.mm.",
    "mmmmmmm",
    "mmmmmmm",
    "mmmmmmm",
    ".mmmmm.",
    "..m.m..",
  ]),
  // onigiri
  fromMask([
    "...#...",
    "..###..",
    ".#####.",
    "#######",
    "#######",
    "kkkkkkk",
    "kkkkkkk",
  ]),
];

export const SNACK_W = 9;
export const SNACK_H = 9;

export const CRUMB: Rows = ["k"];
export const SPARKLE: Rows = [".o.", "ooo", ".o."];
export const Z: Rows = ["oooo", "..o.", ".o..", "oooo"];
export const BANG: Rows = ["o", "o", "o", ".", "o"];

// thought bubble with room inside for a 9x9 snack (drawn at 2,2)
export const BUBBLE: Rows = fromMask(
  [
    "..#######..",
    ".#########.",
    "###########",
    "###########",
    "###########",
    "###########",
    "###########",
    "###########",
    "###########",
    ".#########.",
    "..#######..",
    "....###....",
    ".....#.....",
  ],
  "e",
);
export const BUBBLE_W = 13;
export const BUBBLE_H = 15;

// ---- a tiny 3x5 font for the clock ----

const DIGITS: Record<string, Rows> = {
  "0": ["ooo", "o.o", "o.o", "o.o", "ooo"],
  "1": [".o.", "oo.", ".o.", ".o.", "ooo"],
  "2": ["ooo", "..o", "ooo", "o..", "ooo"],
  "3": ["ooo", "..o", "ooo", "..o", "ooo"],
  "4": ["o.o", "o.o", "ooo", "..o", "..o"],
  "5": ["ooo", "o..", "ooo", "..o", "ooo"],
  "6": ["ooo", "o..", "ooo", "o.o", "ooo"],
  "7": ["ooo", "..o", "..o", "..o", "..o"],
  "8": ["ooo", "o.o", "ooo", "o.o", "ooo"],
  "9": ["ooo", "o.o", "ooo", "..o", "ooo"],
  ":": [".", "o", ".", "o", "."],
  " ": [".", ".", ".", ".", "."],
};

const textCache = new Map<string, Rows>();

// "14:23" as sprite rows; a space draws as a gap the width of a colon (for the blinking colon)
export function textRows(text: string): Rows {
  const hit = textCache.get(text);
  if (hit) return hit;
  const rows = ["", "", "", "", ""];
  [...text].forEach((ch, i) => {
    const g = DIGITS[ch] ?? DIGITS[" "];
    for (let r = 0; r < 5; r++) rows[r] += (i ? "." : "") + g[r];
  });
  textCache.set(text, rows);
  return rows;
}

// ---- turning a grid into SVG path data, one path per colour ----

export type ColourPath = { colour: string; d: string };

const pathCache = new WeakMap<Rows, Map<string, ColourPath[]>>();

// `cropFrom`/`cropTo` keep only those columns, which is how a snack gets bitten
export function toPaths(rows: Rows, cropFrom = 0, cropTo = Infinity): ColourPath[] {
  const k = `${cropFrom}:${cropTo}`;
  let perRows = pathCache.get(rows);
  if (!perRows) pathCache.set(rows, (perRows = new Map()));
  const hit = perRows.get(k);
  if (hit) return hit;

  const byColour = new Map<string, string>();
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let end = x;
      while (end + 1 < row.length && row[end + 1] === ch) end++;
      const a = Math.max(x, cropFrom);
      const b = Math.min(end, cropTo - 1);
      if (ch !== "." && b >= a) {
        const colour = PALETTE[ch] ?? "#ff00ff";
        byColour.set(colour, `${byColour.get(colour) ?? ""}M${a} ${y}h${b - a + 1}v1h-${b - a + 1}z`);
      }
      x = end + 1;
    }
  });
  const paths = [...byColour].map(([colour, d]) => ({ colour, d }));
  perRows.set(k, paths);
  return paths;
}
