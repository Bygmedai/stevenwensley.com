// BYG-1507: en lille statisk server til Gevinstprøvens browserprøve. Den udgiver det byggede redskab med headerne fra
// _headers, sådan som Cloudflare Pages gør, så CSP'en prøves som en rigtig header. Den logger hver forespørgsel.
// Kun til prøverne; ingen afhængigheder.
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, resolve, sep } from "node:path";

const TYPER = { ".html": "text/html; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2", ".ico": "image/x-icon", ".json": "application/json", ".txt": "text/plain; charset=utf-8" };

// Læs _headers: en sti på sin egen linje, headerne indrykket under den. Kun «/*» bruges af redskabet.
export function headere(mappe) {
  const ud = {};
  let sti = null;
  for (const linje of readFileSync(join(mappe, "_headers"), "utf8").split("\n")) {
    if (!linje.trim() || linje.trim().startsWith("#")) continue;
    if (!/^\s/.test(linje)) { sti = linje.trim(); ud[sti] = {}; continue; }
    const i = linje.indexOf(":");
    ud[sti][linje.slice(0, i).trim()] = linje.slice(i + 1).trim();
  }
  return ud;
}

export function start(mappe) {
  const rod = resolve(mappe);
  const h = headere(rod)["/*"] || {};
  const log = [];
  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://lokal");
    log.push({ metode: req.method, sti: url.pathname, tid: Date.now() });
    let fil = resolve(rod, `.${decodeURIComponent(url.pathname)}`);
    if (!fil.startsWith(rod + sep) && fil !== rod) { res.writeHead(403).end(); return; }
    if (existsSync(fil) && statSync(fil).isDirectory()) fil = join(fil, "index.html");
    if (!existsSync(fil) || fil.endsWith("_headers")) { res.writeHead(404, { ...h, "Content-Type": "text/plain; charset=utf-8" }).end("Ikke fundet"); return; }
    res.writeHead(200, { ...h, "Content-Type": TYPER[extname(fil)] || "application/octet-stream" });
    res.end(readFileSync(fil));
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok({ url: `http://127.0.0.1:${server.address().port}`, log, stop: () => new Promise((s) => server.close(s)) })));
}
