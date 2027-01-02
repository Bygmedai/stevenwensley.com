// Steven 2/1 2027: analysen "41,4 millioner på forskud". Kræver et build (_site).
// Skaden, prøven forhindrer: et tal om en navngiven kommune, som bygmedai.dk ikke bærer, eller et samlet tal, der ikke passer med rækkerne.
// Prisen: prøven skal føres med, når tallene føres ajour fra bygmedai.dk.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const b = JSON.parse(readFileSync("src/_data/budget2028.json", "utf8"));
const o = JSON.parse(readFileSync("src/_data/overblikket.json", "utf8"));
const SIDE = readFileSync("_site/analyser/41-millioner-paa-forskud/index.html", "utf8");
const KILDE = readFileSync("src/analyser/41-millioner-paa-forskud.njk", "utf8");
const tal = (s) => Number(String(s).replace(",", "."));
const tekst = (h) => h.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ");

test("rækkerne passer med det samlede tal, og hver række har kilde og anker på bygmedai.dk", () => {
  assert.equal(b.kommuner.length, b.antal);
  assert.equal(new Set(b.kommuner.map((k) => k.navn)).size, b.antal);
  // Rækkerne er afrundet på bygmedai.dk; summen må højst afvige med afrundingen.
  const sum = b.kommuner.reduce((a, k) => a + tal(k.mio), 0);
  assert.ok(Math.abs(sum - tal(b.mio)) <= 0.05, `sum ${sum} mod ${b.mio}`);
  assert.ok(b.url.startsWith("https://bygmedai.dk/"));
  for (const k of b.kommuner) {
    assert.match(k.anker, /^[a-z0-9-]+-spar$/, k.navn);
    assert.ok(k.linjer.length > 0, k.navn);
    for (const l of k.linjer) assert.ok(l.url.startsWith("https://") && l.citat && l.kilde, `${k.navn}: ${l.hvad}`);
    const linjer = k.linjer.reduce((a, l) => a + l.mio2028, 0);
    assert.ok(Math.abs(linjer - tal(k.mio)) <= 0.005, `${k.navn}: linjerne giver ${linjer}, rækken ${k.mio}`);
  }
});

test("siden viser hver kommune med beløb og link, og det samlede tal", () => {
  const t = tekst(SIDE);
  for (const k of b.kommuner) {
    assert.ok(SIDE.includes(`<a href="${b.url}#${k.anker}">${k.navn}</a>`), k.navn);
    assert.ok(SIDE.includes(`<td>${k.mio}</td><td>${k.itPct} %</td>`), k.navn);
  }
  assert.ok(t.includes(`I alt, ${b.antal} kommuner ${b.mio} ${b.pctIt} %`));
  // Teksten i front matter (delebilledet og beskrivelsen) er skrevet i hånden og skal passe med data.
  for (const linje of [...KILDE.matchAll(/^(?:description|ogLinje): "(.*)"$/gm)].map((m) => m[1])) {
    assert.ok(linje.startsWith(`${b.antal} kommuner har skrevet ind i budgettet, at AI skal spare ${b.mio} millioner kroner i ${b.aar}.`), linje);
  }
  assert.ok(t.includes(`${b.aeldre.mio} af de ${b.mio} millioner er overslag fra budgetterne for 2025`));
  // Haruki 2/1 2027: 41,4 må ikke læses som et nettotal, og forbeholdet om gengivne dagsordener gælder ikke besparelserne.
  assert.ok(t.includes("Ved de andre er udgiften ikke trukket fra, eller også siger kilden det ikke."));
  assert.doesNotMatch(t, /gengiver dagsordenen/);
});

test("nullet siger, hvad vi har fundet, og siger det ikke om myndighederne", () => {
  const t = tekst(SIDE);
  if (o.maaltOekonomi === 0) assert.ok(t.includes(`Blandt de ${o.myndigheder} myndigheder, AI-overblikket følger, har vi ikke fundet én økonomisk gevinst fra AI, der er målt og bekræftet af en anden læser.`));
  assert.doesNotMatch(t, /Ingen (kommuner|myndigheder) har målt|ingen har målt|har ingen AI/i);
  assert.ok(t.includes(`I ${b.udenBeloeb} af de ${b.kommunerIAlt} kommuner har AI-overblikket endnu ikke fundet et beløb til AI. Det betyder ikke, at der ikke er et.`));
});
