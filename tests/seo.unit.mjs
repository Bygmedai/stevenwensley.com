// Søgemaskinerne (30/11 2026): Google Search Console-mærket på forsiden, og titler og beskrivelser, som Google kan vise uden at klippe.
// Kræver et build (_site).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const SITE = "_site";
const read = (p) => readFileSync(join(SITE, p), "utf8");
const sider = [...read("sitemap.xml").matchAll(/<loc>https:\/\/stevenwensley\.com(\/[^<]*)<\/loc>/g)].map((m) => m[1]);
const fil = (url) => join(url.slice(1), "index.html");
const ent = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

test("forsiden har Google Search Console-mærket præcis én gang, og ingen anden side har det", () => {
  // Egenskaben https://stevenwensley.com/ er bevist med dette mærke. Fjernes det, mister Steven adgangen til søgedataene, når Google kontrollerer igen.
  const forside = read("index.html");
  assert.equal((forside.match(/<meta name="google-site-verification" content="yuw5Cu3V9xdo4eriR31kGux4n0DhrRJ4Qkqh8av5-Ik">/g) || []).length, 1);
  for (const url of sider.filter((u) => u !== "/")) assert.doesNotMatch(read(fil(url)), /google-site-verification/, url);
});

test("hver side i sitemap har en titel og en beskrivelse, Google kan vise uden at klippe", () => {
  assert.ok(sider.length >= 10, `${sider.length} sider i sitemap`);
  for (const url of sider) {
    const h = read(fil(url));
    const titel = ent(h.match(/<title>([^<]*)<\/title>/)[1]);
    const besk = ent(h.match(/<meta name="description" content="([^"]*)">/)[1]);
    assert.ok(titel.length >= 20 && titel.length <= 60, `${url}: titlen er ${titel.length} tegn`);
    assert.ok(besk.length >= 50 && besk.length <= 160, `${url}: beskrivelsen er ${besk.length} tegn`);
  }
});
