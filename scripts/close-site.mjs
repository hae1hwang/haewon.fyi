// Runs automatically after `npm run build` (npm's "postbuild"). If the site is closed
// (CLOSED in src/data/offline.ts), it deletes everything from the built `out/` folder except the
// closed page and what it needs (the /offline and /offline-clay preview pages are dev-only, so they're removed too), so no image, PDF or file can be reached by typing its address.
// When the site is open it does nothing.
import { readFileSync, readdirSync, rmSync, existsSync } from "node:fs";
import { join } from "node:path";

const closed = /const CLOSED = true;/.test(readFileSync("src/data/offline.ts", "utf8"));
if (!closed) {
  console.log("close-site: site is open, leaving out/ as built");
  process.exit(0);
}

// kept: the pages, Next's own files, the link-preview images and favicon, and the domain's CNAME
const keep = [
  /^_next$/,
  /^__next\./,
  /^index\.(html|txt)$/,
  /^404\.html$/,
  /^_not-found/,
  /^favicon\.ico$/,
  /^(opengraph|twitter)-image\.png$/,
  /^CNAME$/,
  /^\.nojekyll$/,
];

const out = "out";
if (!existsSync(out)) {
  console.error("close-site: no out/ folder to trim");
  process.exit(1);
}
const removed = [];
for (const name of readdirSync(out)) {
  if (keep.some((re) => re.test(name))) continue;
  rmSync(join(out, name), { recursive: true, force: true });
  removed.push(name);
}
console.log(`close-site: site is closed, removed from out/: ${removed.join(", ") || "nothing"}`);
