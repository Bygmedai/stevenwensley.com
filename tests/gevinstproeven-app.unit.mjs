// BYG-1507: Gevinstprøvens redskab i apps/gevinstproeven/ holdes op mod Sirius' afgørelse A og B (SIRIUS-AFGOERELSE-2026-12-06.md):
// egen _headers med hans CSP, ingen netværkskald i koden, ingen tredjepartskode, al tekst som data, et regnemodul uden
// skærm og lager, og et byg, der står for sig selv uden for sitets src/. Browserprøven (gevinstproeven.spec.mjs) prøver
// det samme i en rigtig browser.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";

const APP = "apps/gevinstproeven";
const PUB = join(APP, "public");
const filer = readdirSync(PUB, { recursive: true }).filter((f) => !f.endsWith("/") && /\.(mjs|html|css)$|_headers$/.test(f));
const js = filer.filter((f) => f.endsWith(".mjs"));
const laes = (f) => readFileSync(join(PUB, f), "utf8");
const udenKommentarer = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");

const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none';";

test("_headers har Sirius' CSP ordret og er ikke sitets", () => {
  const h = laes("_headers");
  const linjer = h.split("\n").filter((l) => /^\s+\S/.test(l)).map((l) => l.trim());
  assert.ok(linjer.includes(`Content-Security-Policy: ${CSP}`), "CSP'en");
  assert.equal(linjer.filter((l) => l.startsWith("Content-Security-Policy:")).length, 1);
  assert.doesNotMatch(h, /cloudflareinsights|static\.cloudflareinsights|beacon/i, "ingen Web Analytics");
  assert.notEqual(h, readFileSync("src/_headers", "utf8"));
});

test("ingen netværkskald, ingen HTML fra tekst og ingen kode fra tekst i redskabets kode", () => {
  const forbudt = [/\bfetch\s*\(/, /XMLHttpRequest/, /WebSocket/, /sendBeacon/, /EventSource/, /\bimport\s*\(/, /\.innerHTML\b/, /\.outerHTML\b/, /insertAdjacentHTML/, /document\.write/, /\beval\s*\(/, /new\s+Function\b/, /setTimeout\s*\(\s*["'`]/, /\.srcdoc\b/];
  for (const f of js) {
    const kode = udenKommentarer(laes(f));
    for (const re of forbudt) assert.doesNotMatch(kode, re, `${f}: ${re}`);
  }
});

test("ingen adresser uden for redskabet og kun relative imports: ingen tredjepartskode", () => {
  for (const f of filer.filter((x) => x !== "_headers")) {
    const kode = udenKommentarer(laes(f));
    assert.doesNotMatch(kode, /https?:\/\//, `${f} nævner en adresse`);
    assert.doesNotMatch(kode, /\/\/[a-z0-9-]+\.[a-z]{2,}/i, `${f} nævner en adresse uden protokol`);
  }
  for (const f of js) for (const m of laes(f).matchAll(/^import .* from "([^"]+)";$/gm)) assert.match(m[1], /^\.\/[a-z]+\.mjs$/, `${f} importerer ${m[1]}`);
});

test("index.html: ingen inline-script, ingen stil i siden, ét modul", () => {
  const h = laes("index.html");
  const scripts = [...h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1);
  assert.match(scripts[0][1], /type="module" src="js\/app\.mjs"/);
  assert.equal(scripts[0][2].trim(), "");
  assert.doesNotMatch(h, /<style|\sstyle=|\son[a-z]+=/i);
  assert.match(h, /<html lang="da">/);
  assert.match(h, /<meta name="robots" content="noindex">/);
});

test("regnemodulet og filformatet kender hverken skærm eller lager", () => {
  for (const f of ["js/regn.mjs", "js/model.mjs", "js/validering.mjs", "js/fil.mjs"]) {
    const kode = udenKommentarer(laes(f));
    assert.doesNotMatch(kode, /\b(document|window|localStorage|sessionStorage|navigator|location)\b/, f);
  }
});

test("bygget lægger redskabet, skrifterne og ikonet i sin egen mappe", () => {
  const ud = mkdtempSync(join(tmpdir(), "gevinstproeven-byg-"));
  try {
    execFileSync(process.execPath, [join(APP, "byg.mjs"), ud], { stdio: "pipe" });
    const bygget = readdirSync(ud, { recursive: true }).sort();
    for (const f of ["index.html", "_headers", "app.css", "favicon.ico", "js/app.mjs", "js/regn.mjs", "js/fil.mjs", "fonts/inter-latin-wght-normal.woff2", "fonts/OFL-Inter.txt"]) assert.ok(bygget.includes(f), f);
    assert.ok(!bygget.some((f) => f.includes("node_modules") || f.endsWith(".unit.mjs")), "kun redskabet");
  } finally { rmSync(ud, { recursive: true, force: true }); }
});

test("sitets byg får ikke redskabet med: stevenwensley.com forbliver uden scripts", () => {
  const site = readdirSync("_site", { recursive: true });
  assert.ok(!site.some((f) => /regn\.mjs|registrering\.mjs|gevinstproeven\/js/.test(f)), "redskabets filer ligger ikke i _site");
  assert.ok(!existsSync("src/apps") && !existsSync("src/gevinstproeven-redskab"), "redskabet ligger ikke under src/");
});

// Sirius' afgørelse D1: kun statiske filer. Ingen main, ingen bindinger, ingen workers.dev-adresse.
test("wrangler.jsonc leverer kun statiske filer, som Sirius har afgjort", () => {
  const tekst = readFileSync(join(APP, "wrangler.jsonc"), "utf8").replace(/^\s*\/\/.*$/gm, "");
  const w = JSON.parse(tekst);
  assert.deepEqual(w, { name: "gevinstproeven", compatibility_date: "2026-12-06", workers_dev: false, preview_urls: true, previews: {}, assets: { directory: "./dist" } });
});

test("metodeversionen i sidens fod er den, regnemodulet regner efter", async () => {
  const { METODE } = await import("../apps/gevinstproeven/public/js/model.mjs");
  assert.equal(METODE, "1.1");
  assert.match(laes("index.html"), new RegExp(`metodeversion ${METODE.replace(".", "\\.")} ·`));
});

