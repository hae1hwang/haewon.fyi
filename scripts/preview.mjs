// `npm run preview`: builds the site the way the live deploy does, then serves `out/` on
// http://localhost:4000 with GitHub Pages' rules (unknown addresses get 404.html). It shows the
// site as it will be live, closed or open, whatever CLOSED says in src/data/offline.ts.
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const build = spawnSync("npm", ["run", "build"], { stdio: "inherit" });
if (build.status !== 0) process.exit(build.status ?? 1);

const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css",
  ".txt": "text/plain", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg",
  ".svg": "image/svg+xml", ".ico": "image/x-icon", ".pdf": "application/pdf", ".woff2": "font/woff2",
  ".mp4": "video/mp4", ".webp": "image/webp", ".gif": "image/gif",
};
const root = join(process.cwd(), "out");
const exists = (p) => stat(p).then((s) => s.isFile(), () => false);

createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^(\.\.[/\\])+/, "");
  const tries = [join(root, path), join(root, path, "index.html"), join(root, `${path}.html`)];
  let file = null;
  for (const t of tries) if (t.startsWith(root) && (await exists(t))) { file = t; break; }
  const status = file ? 200 : 404;
  file ??= join(root, "404.html");
  res.writeHead(status, { "content-type": types[extname(file)] ?? "application/octet-stream" });
  res.end(await readFile(file));
}).listen(4000, () => console.log("\nPreviewing the built site at http://localhost:4000\n"));
