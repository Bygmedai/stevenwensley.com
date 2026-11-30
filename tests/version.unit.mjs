// Stilarkets adresse følger dets indhold (Sirius 30/11 2026). Kræver et build (_site).
// Accept: samme byg laver siderne og filen; en ændret fil giver en ny adresse, en uændret fil den samme;
// stien er fast, så en åben gammel side aldrig får 404 efter en udgivelse eller en tilbagerulning.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";

const { indholdsversion, medVersion } = createRequire(import.meta.url)("../scripts/indholdsversion.cjs");
const SITE = "_site";
const html = readdirSync(SITE, { recursive: true }).filter((f) => f.endsWith(".html"));

test("hver side henter stilarket på den faste sti med versionen af netop den fil, bygget lagde ud", () => {
  const forventet = indholdsversion(readFileSync(join(SITE, "assets/css/tokens.css")));
  assert.ok(html.length > 5);
  for (const f of html) {
    const links = [...readFileSync(join(SITE, f), "utf8").matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => m[1]);
    assert.deepEqual(links, [`/assets/css/tokens.css?v=${forventet}`], f);
  }
});

test("en ændret fil giver en ny version; en uændret fil og et nyt byg giver den samme", () => {
  const css = readFileSync("src/assets/css/tokens.css");
  assert.equal(indholdsversion(css), indholdsversion(Buffer.from(css)));
  assert.notEqual(indholdsversion(css), indholdsversion(Buffer.concat([css, Buffer.from(" ")])));
  assert.match(indholdsversion(css), /^[0-9a-f]{10}$/);
  assert.equal(medVersion("/assets/css/tokens.css"), `/assets/css/tokens.css?v=${indholdsversion(css)}`);
});
