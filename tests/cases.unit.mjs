// BYG-1406: casene fra CV'et (src/_data/cases.json) på forsiden og /programledelse/. Kræver et build (_site).
// Felterne følger Sirius' designnote v1.0, afsnit 4. Forventningerne læses af data: en ny case kræver ingen ny prøve,
// men en case uden kilde eller uden et obligatorisk felt får prøven til at fejle.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const SITE = "_site";
const read = (p) => readFileSync(join(SITE, p), "utf8");
const data = JSON.parse(readFileSync("src/_data/cases.json", "utf8"));
const FELTER = ["id", "sector", "title", "context", "responsibility", "scale", "duration", "outcome", "source"];
const TEKST = ["sector", "title", "context", "responsibility", "scale", "duration"];
const udfyldt = (v) => typeof v === "string" && v.trim().length > 0;
// CV'ets «Nul» er tallet 0 i et nøgletal.
const normaliser = (s) => s.replace(/\bNul\b/g, "0");
// Teksten, som Nunjucks skriver den ud (autoescape).
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const kilde = (k, hvad) => {
  assert.ok(k && typeof k === "object", `${hvad}: kilde mangler`);
  assert.equal(k.type, "cv", `${hvad}: kilden skal være CV'et`);
  assert.ok(udfyldt(k.reference), `${hvad}: kilde.reference mangler`);
  assert.equal(k.verified, true, `${hvad}: kilden er ikke verificeret`);
};

test("seks cases, hver med præcis de obligatoriske felter og en verificeret kilde", () => {
  assert.equal(data.cases.length, 6);
  const ids = new Set();
  for (const c of data.cases) {
    assert.deepEqual(Object.keys(c).sort(), [...FELTER].sort(), `${c.id}: felterne`);
    assert.match(c.id, /^[a-z0-9-]+$/, c.id);
    assert.ok(!ids.has(c.id), `${c.id} står to gange`); ids.add(c.id);
    for (const f of TEKST) assert.ok(udfyldt(c[f]), `${c.id}: ${f} mangler`);
    // Et resultat står kun, når CV'et siger det: enten null eller en tekst, aldrig en tom streng.
    assert.ok(c.outcome === null || udfyldt(c.outcome), `${c.id}: outcome skal være null eller en tekst`);
    kilde(c.source, c.id);
  }
});

test("certificeringerne har navn, år og en verificeret kilde", () => {
  assert.ok(data.certificeringer.length > 0);
  for (const k of data.certificeringer) { assert.ok(udfyldt(k.navn)); assert.ok(Number.isInteger(k.aar) && k.aar > 1990, `${k.navn}: år`); kilde(k.source, k.navn); }
  // Steven 30/11 2026: PM² står ikke i CV'erne og står heller ikke på sitet.
  assert.ok(!data.certificeringer.some((k) => /PM²/.test(k.navn)));
});

// Karrierelinjen (BYG-1406 punkt 3): årstal fra CV'erne, en kilde pr. post, og en post med en case linker til den.
test("karrierelinjen har periode, kunde, rolle og kilde, og dens links peger på cases, der findes", () => {
  assert.ok(data.karriere.length > 0);
  const ids = new Set(data.cases.map((c) => c.id));
  for (const k of data.karriere) {
    for (const f of ["periode", "kunde", "rolle"]) assert.ok(udfyldt(k[f]), `${k.kunde}: ${f} mangler`);
    assert.match(k.periode, /^(19|20)\d\d(–((19|20)\d\d)?)?$/, `${k.kunde}: periode`);
    assert.ok(k.case === null || ids.has(k.case), `${k.kunde}: casen ${k.case} findes ikke`);
    kilde(k.source, k.kunde);
  }
  for (const c of data.cases) assert.ok(data.karriere.some((k) => k.case === c.id), `${c.id} mangler i karrierelinjen`);
  // BYG-1408 (Sirius 30/11): en akse med tydelig nutid («i dag» ved en periode uden slutår), og en post med en case er markeret og har et synligt link til den.
  const h = read("programledelse/index.html");
  const vist = [...h.matchAll(/<li( class="k-c")?><span class="k-p">([^<]+)(<span class="k-nu">i dag<\/span>)?<\/span><span class="k-r"><strong>([^<]+)<\/strong> ([^<]+?)(?: <a class="k-l" href="#([^"]+)">Se casen<\/a>)?<\/span><\/li>/g)]
    .map((m) => [m[2], !!m[3], m[4], m[5], m[6] || null, !!m[1]]);
  assert.deepEqual(vist, data.karriere.map((k) => [esc(k.periode), k.periode.endsWith("–"), esc(k.kunde), esc(k.rolle), k.case, !!k.case]));
  for (const k of data.karriere) if (k.case) assert.match(h, new RegExp(`<article class="case[^"]*" id="${k.case}">`), `${k.case}: ankeret findes`);
  assert.ok(vist.some((v) => v[1]), "nutiden er markeret");
});

test("/programledelse/ viser alle seks cases i dataenes rækkefølge, med resultat kun hvor CV'et siger det", () => {
  const h = read("programledelse/index.html");
  const kort = [...h.matchAll(/<article class="case[^"]*" id="([^"]+)">([\s\S]*?)<\/article>/g)];
  assert.deepEqual(kort.map((m) => m[1]), data.cases.map((c) => c.id));
  for (const [i, c] of data.cases.entries()) {
    const k = kort[i][2];
    for (const f of TEKST) assert.ok(k.includes(esc(c[f])), `${c.id}: ${f} står ikke på siden`);
    // Den fremhævede case viser sit resultat som det store tal (Sirius 30/11); tal og ord står ordret i CV'ets resultat. De andre har resultatet i listen.
    const t = data.noegletal.find((x) => x.case === c.id);
    if (c.outcome && c.id === data.fremhaevet && t) {
      assert.ok(k.includes(`<p class="tal-l">Resultat</p><p class="tal-v">${esc(t.vaerdi)} <span class="tal-e">${esc(t.efter)}</span></p>`), `${c.id}: det store resultat mangler`);
      assert.ok(normaliser(c.outcome).includes(`${t.vaerdi} ${t.efter}`), `${c.id}: tallet står ikke i resultatet`);
    } else if (c.outcome) assert.ok(k.includes(`<dt>Resultat</dt><dd>${esc(c.outcome)}</dd>`), `${c.id}: resultatet mangler`);
    else assert.doesNotMatch(k, /Resultat/, `${c.id}: resultat uden kilde`);
  }
  // Sirius 30/11: året er erhvervelsesåret; teksten må ikke antyde, at certificeringen er aktiv i dag.
  for (const k of data.certificeringer) assert.ok(h.includes(`<li>${esc(k.navn)} <span>erhvervet ${k.aar}</span></li>`), k.navn);
});

test("forsiden viser de tre udvalgte cases og linker til alle seks", () => {
  assert.equal(data.forside.length, 3);
  for (const id of data.forside) assert.ok(data.cases.some((c) => c.id === id), `forsiden nævner ${id}, som ikke findes`);
  const h = read("index.html");
  const afsnit = h.slice(h.indexOf('<section class="erfaring">'), h.indexOf("</section>", h.indexOf('<section class="erfaring">')));
  assert.deepEqual([...afsnit.matchAll(/<article class="case[^"]*" id="([^"]+)">/g)].map((m) => m[1]), data.forside);
  assert.match(afsnit, /<a href="\/programledelse\/">/);
  // Sirius 30/11: hver case på forsiden har et synligt link til hele casen, og kontakten står lige efter casene.
  for (const id of data.forside) assert.match(afsnit, new RegExp(`<p class="case-l"><a href="/programledelse/#${id}">Hele casen<span class="vh"> om [^<]+</span></a></p>`), id);
  assert.match(afsnit, /<div class="acts mt efter-cases"><a href="\/programledelse\/">[^<]+<\/a><a class="btn" href="\/kontakt\/">Tal med mig<\/a><\/div>/);
  // Afsnittet står lige efter bevisbjælken og gevinsthullet (kladde 6/12; før: lige efter bevisbjælken, Sirius' designnote, afsnit 2).
  // Underskriften (22/12 2026): bevisbjælken, de tre spørgsmål, tallene og business case-kortet kommer før casene.
  const raekke = ["bevis", "us-par", "us-tal", "us-bc", "erfaring"].map((k) => h.indexOf(`<section class="${k}"`));
  assert.ok(raekke.every((i) => i > 0) && raekke.every((i, n) => n === 0 || i > raekke[n - 1]), "rækkefølgen er bevis, spørgsmål, tal, business case, erfaring");
});

test("kildehenvisningerne kommer ikke ud i den offentlige HTML", () => {
  const html = readdirSync(SITE, { recursive: true }).filter((f) => f.endsWith(".html"));
  const kilder = [...data.cases.map((c) => c.source.reference), ...data.certificeringer.map((k) => k.source.reference), ...data.karriere.map((k) => k.source.reference)];
  for (const f of html) {
    const h = read(f);
    for (const r of kilder) assert.ok(!h.includes(r) && !h.includes(esc(r)), `${f}: ${r}`);
    assert.doesNotMatch(h, /BYG-14\d\d|Harukis uddrag/, f);
  }
});

test("/programledelse/ står i sitemap og har et rasterdelebillede", () => {
  assert.match(read("sitemap.xml"), /<loc>https:\/\/stevenwensley\.com\/programledelse\/<\/loc>/);
  const h = read("programledelse/index.html");
  assert.match(h, /<meta property="og:image" content="https:\/\/stevenwensley\.com\/assets\/img\/og-programledelse\.jpg">/);
  assert.match(h, /<link rel="canonical" href="https:\/\/stevenwensley\.com\/programledelse\/">/);
});

// BYG-1408 (Sirius' gennemgang af #132): én fremhævet case og tre nøgletal som separate mål. Hvert tal står i sin case; intet lægges sammen.
test("den fremhævede case og nøgletallene kommer fra casene", () => {
  const ids = new Set(data.cases.map((c) => c.id));
  assert.ok(ids.has(data.fremhaevet), "den fremhævede case findes");
  assert.equal(data.fremhaevet, data.forside[0], "forsiden begynder med den fremhævede case");
  assert.equal(data.noegletal.length, 3);
  // Sirius 30/11: tre forskellige cases og tre forskellige slags størrelse; målet («vaerdi» og «efter») står ordret i sin case.
  assert.equal(new Set(data.noegletal.map((t) => t.case)).size, 3);
  for (const t of data.noegletal) {
    assert.ok(ids.has(t.case), `${t.vaerdi}: casen ${t.case} findes ikke`);
    const c = data.cases.find((x) => x.id === t.case);
    assert.ok(udfyldt(t.efter), `${t.vaerdi}: målet mangler sine ord`);
    assert.ok(normaliser(`${c.scale} ${c.outcome || ""} ${c.context}`).includes(`${t.vaerdi} ${t.efter}`), `${t.vaerdi} ${t.efter} står ikke i casen ${t.case}`);
    assert.ok(udfyldt(t.tekst), `${t.vaerdi}: sammenhængen mangler`);
  }
  const h = read("programledelse/index.html");
  // Hvert mål er et link til sin case med en synlig etiket.
  const maal = [...h.matchAll(/<a class="maal-a" href="#([^"]+)"><span class="maal-v">([^<]+) <span class="maal-e">([^<]+)<\/span><\/span><span class="maal-t">([^<]+)<\/span><span class="maal-l">Se casen<\/span><\/a>/g)].map((m) => m.slice(1));
  assert.deepEqual(maal, data.noegletal.map((t) => [t.case, esc(t.vaerdi), esc(t.efter), esc(t.tekst)]));
  assert.match(h, new RegExp(`<article class="case case-f" id="${data.fremhaevet}">`));
  assert.match(read("index.html"), new RegExp(`<article class="case case-f" id="${data.fremhaevet}">`));
});
