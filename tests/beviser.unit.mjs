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

test("toppen har begge døre med låste destinationer, programledelse først, én kontaktknap og én lille linje", () => {
  const doere = [...top.matchAll(/<a class="dor" href="([^"]+)"><strong>([^<]+)<\/strong>/g)].map((m) => [m[2], m[1]]);
  // Indtil /programledelse/ findes (BYG-1406), går døren til erfaringen på Om mig. BYG-1406 ændrer destinationen her.
  assert.deepEqual(doere, [["Programledelse og PMO", "/om-mig/#erfaring"], ["AI og ledelse", "/saadan-kan-jeg-hjaelpe/"]]);
  assert.equal((top.match(/<a class="btn/g) || []).length, 1);
  assert.ok(kontakt(top), "kontaktknappen står i toppen");
  assert.equal((top.match(/<p class="micro">/g) || []).length, 1);
});

test("dørene lander et sted med en direkte kontaktvej", () => {
  const om = read("om-mig/index.html");
  const erfaring = om.match(/<section id="erfaring">([\s\S]*?)<\/section>/);
  assert.ok(erfaring, "ankeret #erfaring findes på Om mig");
  assert.ok(kontakt(erfaring[1]), "kontaktknappen står i afsnittet, døren lander i");
  const raad = read("saadan-kan-jeg-hjaelpe/index.html");
  const main = raad.slice(raad.indexOf("<main"), raad.indexOf("</main>"));
  assert.match(main, new RegExp(`href="${site.cta.url}"`), "Rådgivning har en kontaktvej i selve siden");
});

test("portrættet står i toppen med navn og «Historiker. Digter. Programleder.», og det er ikke det store billede", () => {
  const fig = top.match(/<figure class="top-pt">([\s\S]*?)<\/figure>/);
  assert.ok(fig, "portrættet står i toppen");
  const img = fig[1].match(/<img [^>]*>/)[0];
  assert.match(img, /src="\/assets\/img\/steven-skjorte\.jpg"/);
  // Faste mål, så siden ikke hopper (CLS). Overskriften skal være LCP-elementet: portrættet hentes først, når siden er lagt ud.
  assert.match(img, /width="341" height="512"/);
  assert.match(img, /loading="lazy"/);
  assert.doesNotMatch(img, /fetchpriority="high"/);
  assert.match(fig[1], /<figcaption><strong>Steven Wensley<\/strong>Historiker\. Digter\. Programleder\.<\/figcaption>/);
  // Linjen står én gang på forsiden; om-afsnittet gentager den ikke.
  assert.equal(forside.split("Historiker. Digter. Programleder.").length - 1, 1);
});

test("Høje-Taastrup-figuren har en overskrift, der siger, hvorfor den står der", () => {
  const i = forside.indexOf('<div class="w eks-w">');
  assert.ok(i > 0);
  assert.match(forside.slice(i, forside.indexOf('<div class="eks">', i)), /<h2>Et eksempel fra en rigtig kommune<\/h2>/);
});
