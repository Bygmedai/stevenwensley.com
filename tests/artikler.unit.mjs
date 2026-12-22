// Artiklerne (6/12 2026). Steven: «originalen bør være på min egen side og ikke på linkedin.»
// Siden her er kilden med kanonisk adresse; LinkedIn er en kopi, der linker hjem. Kræver et build (_site).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const SITE = "_site";
const URL = "https://stevenwensley.com";
const read = (p) => readFileSync(join(SITE, p), "utf8");
const fm = (f) => {
  const s = readFileSync(join("src/artikler", f), "utf8");
  const v = (k) => (s.match(new RegExp(`^\\s*${k}:\\s*"?([^"\\n]*)"?$`, "m")) || [])[1];
  return { permalink: v("permalink"), overskrift: v("overskrift"), dato: v("dato"), linkedin: v("linkedin") };
};
const artikler = readdirSync("src/artikler").filter((f) => f.endsWith(".njk") && f !== "index.njk").map(fm);

// En ny artikel udgives her først; linkedin kommer i front matter, når kopien er lagt op (13/12 2026).
test("tretten artikler, hver med dato og overskrift, og adressen på LinkedIn-kopien, når den findes", () => {
  assert.equal(artikler.length, 13);
  for (const a of artikler) {
    assert.match(a.permalink, /^\/artikler\/[a-z0-9-]+\/$/, a.permalink);
    assert.match(a.dato, /^\d{4}-\d\d-\d\d$/, a.permalink);
    assert.ok(a.overskrift, a.permalink);
    if (a.linkedin !== undefined) assert.match(a.linkedin, /^https:\/\/www\.linkedin\.com\/pulse\//, a.permalink);
  }
  assert.ok(artikler.filter((a) => a.linkedin).length >= 11, "de høstede artikler har alle deres LinkedIn-kopi");
});

test("hver artikel er original her: canonical til sig selv, artikel med udgivelsesdato, og LinkedIn står kun som kopi", () => {
  for (const a of artikler) {
    const h = read(`${a.permalink.slice(1)}index.html`);
    assert.ok(h.includes(`<link rel="canonical" href="${URL}${a.permalink}">`), a.permalink);
    assert.match(h, /<meta property="og:type" content="article">/, a.permalink);
    const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).flat();
    const art = ld.find((x) => x["@type"] === "Article");
    assert.ok(art, `${a.permalink}: Article i JSON-LD`);
    assert.equal(art.datePublished, a.dato, a.permalink);
    // Kopien nævnes én gang, i foden. Ingen af LinkedIns omdirigeringer er blevet hængende i teksten.
    assert.equal((h.match(/href="https:\/\/www\.linkedin\.com\/pulse\//g) || []).length, a.linkedin ? 1 : 0, a.permalink);
    if (a.linkedin) assert.ok(h.includes(`Artiklen står også på <a href="${a.linkedin}">LinkedIn</a>`), a.permalink);
    else assert.doesNotMatch(h, /Artiklen står også på/, a.permalink);
    assert.doesNotMatch(h, /linkedin\.com\/redir|trk=|utm_source/, a.permalink);
    // Bylinjen er taget ud: siden er hans.
    assert.doesNotMatch(h.replace(/<[^>]+>/g, " "), /af Steven Wensley, cand\.mag|· @Steven Wensley/i, a.permalink);
  }
});

test("/artikler/ viser alle artikler, nyeste først; /analyser/ og forsiden viser de tre nyeste", () => {
  // Samme dato: Eleventy sorterer efter fil, og listen vendes; derfor bagerste fil først (13/12 2026, to artikler 14/12).
  const forventet = [...artikler].sort((x, y) => y.dato.localeCompare(x.dato) || y.permalink.localeCompare(x.permalink)).map((a) => a.permalink);
  const vist = (h) => [...h.slice(h.indexOf('<div class="g3 art-k">')).matchAll(/<h[23]><a href="([^"]+)">/g)].map((m) => m[1]);
  assert.deepEqual(vist(read("artikler/index.html")), forventet);
  // Underskriften (22/12 2026): artikellisten er taget af forsiden; /artikler/ og /analyser/ viser dem.
  assert.doesNotMatch(read("index.html"), /<section id="artikler">/);
  for (const side of ["analyser/index.html"]) {
    const h = read(side);
    const blok = h.slice(h.indexOf('<section id="artikler">'), h.indexOf("</section>", h.indexOf('<section id="artikler">')));
    assert.deepEqual(vist(blok), forventet.slice(0, 3), side);
    assert.match(blok, /<a href="\/artikler\/">Alle artikler →<\/a>/, side);
  }
});

test("menuen har Artikler lige efter Analyser", () => {
  const h = read("index.html");
  assert.match(h, /<a href="\/analyser\/"[^>]*>Analyser<\/a><a href="\/artikler\/"[^>]*>Artikler<\/a>|href="\/analyser\/"[^>]*>Analyser<\/a>\s*<a href="\/artikler\/"/);
});

test("links til bygmedai.dk går til AI-overblikket", () => {
  for (const a of artikler) {
    const h = read(`${a.permalink.slice(1)}index.html`);
    for (const [, href] of h.matchAll(/href="(https?:\/\/(?:www\.)?bygmedai\.dk[^"]*)"/gi)) assert.ok(href.includes("/indsigt/offentlig-ai/") || href.includes("/fabrikken/"), `${a.permalink} → ${href}`);
  }
});

test("ingen opfordring til at skrive i kommentarerne: dem er der ingen af her", () => {
  // Steven 6/12: linjerne skal ud.
  for (const a of artikler) assert.doesNotMatch(read(`${a.permalink.slice(1)}index.html`), /kommentarerne/, a.permalink);
});

// QA 6/12 2026: importen fra LinkedIn lagde fire lister to gange, først som ét langt afsnit og lige under som liste
// (bl.a. kildelisterne i «Kære offentlige leder» og «Boblen kan briste»). Ingen tekst må stå både som afsnit og som liste.
test("ingen artikel viser en liste to gange: som afsnit og som liste", () => {
  const tekst = (h) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  for (const a of artikler) {
    const h = read(a.permalink.slice(1) + "index.html");
    for (const m of h.matchAll(/<p>((?:(?!<\/p>).)*)<\/p>\s*<(ul|ol)>((?:(?!<\/\2>).)*)<\/\2>/gs)) {
      const punkter = [...m[3].matchAll(/<li>((?:(?!<\/li>).)*)<\/li>/gs)].map((x) => tekst(x[1]));
      assert.notEqual(tekst(m[1]), punkter.join(" "), `${a.permalink}: «${tekst(m[1]).slice(0, 50)}…» står både som afsnit og som liste`);
    }
  }
});

// Steven 7/12 2026 kl. 11.39 (BYG-1516): erfaringen står som «siden 2006», ikke som et antal år. «Tyve år» i «Boblen» handler
// om techselskaberne og står med bogstaver; den rammes ikke.
test("artiklerne siger «siden 2006» om Stevens erfaring, ikke et antal år", () => {
  for (const a of artikler) assert.doesNotMatch(read(a.permalink.slice(1) + "index.html").replace(/<[^>]+>/g, " "), /\b(18|20) år(s erfaring| med)?\b/, a.permalink);
  for (const s of ["ai-arbejder-mens-vi-sover", "hvad-skete-der-med-de-offentlige-ai-projekter", "hvem-ejer-den-tid-ai-frigoer"]) assert.match(read(`artikler/${s}/index.html`), /siden 2006/, s);
});
