// BYG-1405: forsidens top med portræt og to døre, og bevisbjælken lige under. Kræver et build (_site).
// Bevisbjælkens punkter står i src/_data/beviser.json med en kilde hver. Forventningerne her læses af data,
// så en ny ordlyd i beviser.json ikke kræver en ny prøve; en manglende kilde gør.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const SITE = "_site";
const read = (p) => readFileSync(join(SITE, p), "utf8");
const beviser = JSON.parse(readFileSync("src/_data/beviser.json", "utf8"));
const html = readdirSync(SITE, { recursive: true }).filter((f) => f.endsWith(".html"));
const forside = read("index.html");
const top = forside.slice(forside.indexOf('<div class="hero">'), forside.indexOf('<section class="bevis"'));

test("hvert punkt i bevisbjælken har tekst og en verificeret kilde", () => {
  assert.equal(beviser.punkter.length, 4, "fire punkter (Sirius' designnote, BYG-1405)");
  const ids = new Set();
  for (const p of beviser.punkter) {
    assert.match(p.id || "", /^[a-z0-9-]+$/, JSON.stringify(p));
    assert.ok(!ids.has(p.id), `${p.id} står to gange`); ids.add(p.id);
    assert.ok(typeof p.tekst === "string" && p.tekst.trim().length > 0, `${p.id}: tekst mangler`);
    assert.ok(p.kilde && typeof p.kilde === "object", `${p.id}: kilde mangler`);
    assert.ok(typeof p.kilde.type === "string" && p.kilde.type.length > 0, `${p.id}: kilde.type mangler`);
    assert.ok(typeof p.kilde.reference === "string" && p.kilde.reference.trim().length > 0, `${p.id}: kilde.reference mangler`);
    assert.equal(p.kilde.verified, true, `${p.id}: kilden er ikke verificeret`);
  }
});

test("bevisbjælken står lige under toppen og viser punkterne i rækkefølge", () => {
  const bjaelke = forside.match(/<section class="bevis"[^>]*><div class="w"><ul>([\s\S]*?)<\/ul><\/div><\/section>/);
  assert.ok(bjaelke, "bevisbjælken findes");
  const vist = [...bjaelke[1].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
  assert.deepEqual(vist, beviser.punkter.map((p) => p.tekst));
  // Lige under toppen: intet andet afsnit mellem toppen og bjælken.
  assert.ok(top.length > 0);
  assert.doesNotMatch(top, /<section/);
});

test("kildehenvisningerne kommer ikke ud i den offentlige HTML", () => {
  for (const f of html) {
    const h = read(f);
    for (const p of beviser.punkter) assert.ok(!h.includes(p.kilde.reference), `${f}: kilden for ${p.id}`);
    assert.doesNotMatch(h, /Steven_Wensley_ICT|Emner\/06-Job/, f);
  }
});

test("nuværende kunder nævnes ikke på nogen side", () => {
  for (const f of html) assert.doesNotMatch(read(f), /\bEEA\b|\bDXC\b/, f);
});

// Sirius' gennemgang af #131 (30/11): dørenes destinationer er låst og prøvet, og der er en direkte kontaktvej i toppen og der, hvor dørene lander.
const site = JSON.parse(readFileSync("src/_data/site.json", "utf8"));
const kontakt = (h) => h.includes(`<a class="btn" href="${site.cta.url}">${site.cta.text}</a>`);

test("toppen har begge døre med låste destinationer, AI og ledelse først (kladde 6/12), én kontaktknap og én lille linje", () => {
  // BYG-1408: hver dør har sin egen klasse (dor-p, dor-a) og et nummer foran navnet.
  const doere = [...top.matchAll(/<a class="dor[^"]*" href="([^"]+)">(?:<span class="dor-n"[^>]*>\d+<\/span>)?<strong>([^<]+)<\/strong>/g)].map((m) => [m[2], m[1]]);
  // BYG-1406: døren til programledelse går til /programledelse/ (før: erfaringen på Om mig).
  assert.deepEqual(doere, [["AI og ledelse", "/saadan-kan-jeg-hjaelpe/"], ["Programledelse og PMO", "/programledelse/"]]);
  assert.equal((top.match(/<a class="btn/g) || []).length, 1);
  assert.ok(kontakt(top), "kontaktknappen står i toppen");
  assert.equal((top.match(/<p class="micro[^"]*">/g) || []).length, 1);
  // Løftet 21/12 2026: telefonen står i toppen ved siden af knappen, som et link og ikke som en knap mere.
  assert.match(top, new RegExp(`<a class="top-tel" href="tel:\\${site.telefonLink}"><span>Ring til mig</span><strong>`));
});

test("dørene lander et sted med en direkte kontaktvej", () => {
  const main = (side) => { const h = read(side); return h.slice(h.indexOf("<main"), h.indexOf("</main>")); };
  assert.ok(kontakt(main("programledelse/index.html")), "/programledelse/ har kontaktknappen i selve siden");
  assert.match(main("saadan-kan-jeg-hjaelpe/index.html"), new RegExp(`href="${site.cta.url}"`), "Rådgivning har en kontaktvej i selve siden");
});

test("portrættet står i toppen med navn og «Historiker. Programleder.», og det er ikke det store billede", () => {
  const fig = top.match(/<figure class="top-pt">([\s\S]*?)<\/figure>/);
  assert.ok(fig, "portrættet står i toppen");
  const img = fig[1].match(/<img [^>]*>/)[0];
  // Retning A (godkendt af Steven 25/12 2026): det fritlagte, redaktionelle portræt i 960 px, hentet straks med høj prioritet.
  assert.match(img, /src="\/assets\/img\/steven-skjorte-redaktionel-960\.webp"/);
  // Faste mål, så siden ikke hopper (CLS). Portrættet er nu en del af første skærm og hentes derfor straks.
  assert.match(img, /width="960" height="1441"/);
  assert.match(img, /loading="eager"/);
  assert.match(img, /fetchpriority="high"/);
  assert.match(fig[1], /<figcaption><strong>Steven Wensley<\/strong>Historiker\. Programleder\.<\/figcaption>/);
  // Linjen står én gang på forsiden; om-afsnittet gentager den ikke.
  assert.equal(forside.split("Historiker. Programleder.").length - 1, 1);
});

// Underskriften (22/12 2026): Høje-Taastrup-eksemplet er taget af forsiden og bliver i analysen. Figuren må ikke stå her igen uden Stevens ja.
test("Høje-Taastrup-eksemplet står ikke på forsiden", () => {
  assert.doesNotMatch(forside, /eks-w|Et eksempel fra en rigtig kommune|<div class="eks">/);
});
