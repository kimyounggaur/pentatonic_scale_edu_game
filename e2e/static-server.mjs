// Serve Next's exported pages (npm run build) without introducing a runtime server dependency.
import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { resolve, extname, sep } from "node:path";

const root = resolve("out");
if (!existsSync(root)) {
  console.error("Run npm run build (or npm run check) before npm run e2e.");
  process.exit(1);
}
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};
createServer((req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url || "/", "http://localhost").pathname);
    const requested = resolve(root, "." + path);
    if (!(requested === root || requested.startsWith(root + sep))) {
      res.writeHead(403).end();
      return;
    }
    const file = [requested, requested + ".html", resolve(requested, "index.html")]
      .find((p) => existsSync(p) && statSync(p).isFile());
    if (!file) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "Content-Type": types[extname(file)] || "application/octet-stream" });
    createReadStream(file).pipe(res);
  } catch {
    res.writeHead(400).end();
  }
}).listen(3217, "127.0.0.1", () => console.log("펜타 판다: http://127.0.0.1:3217"));
