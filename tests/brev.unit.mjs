// Månedsbriefet som side (BYG-1216, 6/12 2026). Steven: originalen bor her, mailen er kopien. Kræver et build (_site).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const read = (p) => readFileSync(join("_site", p), "utf8");
const breve = readdirSync("src/brev").filter((f) => f !== "index.njk" && f.endsWith(".njk"));

test("hvert brev har sin adresse efter måneden og står på /brev/, nyeste først", () => {
  const liste = read("brev/index.html");
  const permalinks = breve.map((f) => readFileSync(join("src/brev", f), "utf8").match(/^permalink:\s*(\S+)/m)[1]);
  for (const p of permalinks) {
    assert.match(p, /^\/brev\/\d{4}-\d{2}\/$/);
    assert.ok(liste.includes(`href="${p}"`), p);
  }
  const vist = [...liste.matchAll(/<h2><a href="(\/brev\/[^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(vist, [...permalinks].sort().reverse());
});

test("december-brevet: grafens tal og ordlyd står på siden, med dato og forbehold", () => {
  const h = read("brev/2026-12/index.html");
  const r = [...h.matchAll(/<span class="brev-n">([^<]+)<\/span>.*?<span class="brev-v">(\d+)<\/span>/g)].map((m) => [m[1], Number(m[2])]);
  assert.deepEqual(r, [["Har en forventet gevinst skrevet ned", 53], ["heraf en økonomisk gevinst", 16], ["Har AI i drift", 44], ["Har opgjort effekten med tal", 1], ["Har opgjort en økonomisk gevinst", 0]]);
  // Nul tegnes ikke som en bjælke.
  const nul = h.slice(h.lastIndexOf('<li class=" brev-f">'));
  assert.doesNotMatch(nul.slice(0, nul.indexOf("</li>")), /brev-b/);
  assert.match(h, /Aflæst 6\. december 2026/);
  assert.match(h, /At en kilde mangler, betyder ikke, at myndigheden ikke måler\./);
  assert.match(h, /href="\/artikler\/gevinsten-der-blev-hentet-hjem\/"/);
});

test("januar-brevet: grafens tal står på siden, med dato, forbehold og links til de to artikler", () => {
  const h = read("brev/2027-01/index.html");
  const r = [...h.matchAll(/<span class="brev-n">([^<]+)<\/span>.*?<span class="brev-v">(\d+)<\/span>/g)].map((m) => [m[1], Number(m[2])]);
  assert.deepEqual(r, [["Har AI i drift", 90], ["heraf i jobcentret gennem fagsystemet Fasit", 14], ["Har dokumenteret, at de stoppede en løsning", 14], ["Har målt effekten og sammenlignet den", 3], ["Har målt en økonomisk gevinst", 0]]);
  assert.match(h, /Aflæst 31\. december 2026/);
  // Nul tegnes ikke som en bjælke.
  const nul = h.slice(h.lastIndexOf('<li class=" brev-f">'));
  assert.doesNotMatch(nul.slice(0, nul.indexOf("</li>")), /brev-b/);
  assert.match(h, /At en kilde mangler, betyder ikke, at myndigheden ikke måler\./);
  for (const a of ["/artikler/ai-kom-ind-ad-bagdoeren/", "/artikler/et-stop-er-ogsaa-et-resultat/"]) assert.match(h, new RegExp(`href="${a}"`), a);
});

test("brevene sælger ikke: ingen priser, ingen ydelser nævnt i brevets tekst", () => {
  for (const f of breve) {
    const side = `brev/${f.replace(".njk", "")}/index.html`;
    const h = read(side);
    // «mio. kr.» er et beløb fra en kilde (Skattestyrelsens gevinst i januar), ikke en pris.
    const tekst = h.slice(h.indexOf('<div class="txt artikel">'), h.indexOf("</section>", h.indexOf('<div class="txt artikel">'))).replace(/\d+ mio\. kr\./g, "");
    assert.doesNotMatch(tekst, /kr\.|kroner|pris|Gevinstgennemgang|Gevinstprøve|oplæg|kursus/i, side);
  }
});

test("/analyser/ linker til brevene", () => {
  assert.match(read("analyser/index.html"), /<a href="\/brev\/">Læs brevene<\/a>/);
});
