// stevenwensley.com med det nye design i produktion (S647, 14/11 2026). Kræver et build (_site).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";

const SITE = "_site";
const URL = "https://stevenwensley.com";
const read = (p) => readFileSync(join(SITE, p), "utf8");
const HOVED = ["index.html", "programledelse/index.html", "saadan-kan-jeg-hjaelpe/index.html", "oplaeg/index.html", "spoergsmaal/index.html", "om-mig/index.html", "kontakt/index.html"];
// Analyserne (salgsplanen 19/11 2026) skal overholde de samme regler som resten af sitet.
// BYG-1506: et kort til salg med sin egen side (anker «/…») er en af sitets sider; før salg findes siden ikke i bygget.
const PRODUKTER = JSON.parse(readFileSync("src/_data/ydelser.json", "utf8")).kort.filter((k) => k.tilSalg && (k.anker || "").startsWith("/")).map((k) => `${k.anker.slice(1)}index.html`);
const SIDER = [...HOVED, "privatliv/index.html", "analyser/index.html", "analyser/gevinsten-staar-i-budgettet/index.html", "artikler/index.html", ...PRODUKTER];
// Artiklerne (6/12 2026): Stevens egne tekster, høstet fra LinkedIn. De følger sidens faste regler (én h1, dansk, kontakt, canonical, sitemap, ingen scripts, ingen døde links).
// Ordreglerne for det gamle site prøves ikke på dem: de er hans tekster, og ordvalget er hans afgørelse. Erfaringen («siden 2006») prøves også her.
const ARTIKLER = existsSync(join(SITE, "artikler")) ? readdirSync(join(SITE, "artikler"), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => `artikler/${d.name}/index.html`) : [];
// Månedsbrevene (BYG-1216, 6/12 2026): Stevens godkendte breve. Samme faste regler som artiklerne.
const BREVE = existsSync(join(SITE, "brev")) ? ["brev/index.html", ...readdirSync(join(SITE, "brev"), { withFileTypes: true }).filter((d) => d.isDirectory() && !["tak", "fejl"].includes(d.name)).map((d) => `brev/${d.name}/index.html`)] : [];
const ALLE = [...SIDER, ...ARTIKLER, ...BREVE];
const sti = (side) => "/" + side.replace("index.html", "");

for (const side of ALLE) {
  test(`${side}: én h1, dansk, knap til kontakt og rigtigt CVR`, () => {
    const h = read(side);
    assert.equal((h.match(/<h1[\s>]/g) || []).length, 1);
    assert.match(h, /<html lang="da">/);
    assert.match(h, /<a class="btn sm" href="\/kontakt\/">Tal med mig<\/a>/);
    assert.match(h, /CVR 37244449/);
  });
}

test("alle interne links og billeder peger på noget, der findes", () => {
  const døde = [];
  for (const side of [...ALLE, "404.html"]) {
    for (const [, url] of read(side).matchAll(/(?:href|src)="(\/[^"#?]*)"/g)) {
      const mål = url.endsWith("/") ? join(SITE, url, "index.html") : join(SITE, url);
      if (!existsSync(mål)) døde.push(`${side} → ${url}`);
    }
  }
  assert.deepEqual(døde, []);
});

test("produktion: ingen noindex, canonical og eget delebillede, og alle sider i sitemap", () => {
  const sm = read("sitemap.xml");
  const billeder = new Set();
  for (const side of ALLE) {
    const h = read(side);
    assert.doesNotMatch(h, /<meta name="robots"/, side);
    assert.ok(h.includes(`<link rel="canonical" href="${URL}${sti(side)}">`), side);
    assert.ok(h.includes(`<meta property="og:url" content="${URL}${sti(side)}">`), side);
    const og = h.match(/<meta property="og:image" content="https:\/\/stevenwensley\.com(\/[^"]+)">/);
    assert.ok(og && existsSync(join(SITE, og[1])), `${side}: delebillede`);
    if (HOVED.includes(side)) billeder.add(og[1]);
    assert.ok(sm.includes(`<loc>${URL}${sti(side)}</loc>`), `${side} i sitemap`);
  }
  assert.equal(billeder.size, HOVED.length, "hver hovedside har sit eget delebillede");
  assert.equal((sm.match(/<loc>/g) || []).length, ALLE.length);
  assert.equal(ARTIKLER.length, 14, "de ti artikler fra LinkedIn, «Hvem handlede?» (8/12 2026), «AI kom ind ad bagdøren» og «Et stop er også et resultat» (14/12 2026) og «Dem, der bliver» (15/1 2027)");
  assert.match(read("404.html"), /<meta name="robots" content="noindex, nofollow">/);
});

test("det gamle er væk: ingen compliance, ingen vibekodning, intet engelsk, intet gammelt design", () => {
  for (const side of SIDER) {
    const tekst = read(side).replace(/<[^>]+>/g, " ");
    assert.doesNotMatch(tekst, /NIS2|ISO 42001|AI Act|DORA|Lovable|vibe|Playbook|governance/i, side);
    assert.doesNotMatch(tekst, /Preview af design|ikke publiceret/, side);
    assert.doesNotMatch(read(side), /sw\.css|dm-serif/, side);
  }
  for (const gammel of ["about.html", "services.html", "nis2-gap-assessment.html", "lovable-til-drift.html", "insights", "ny", "om", "assets/css/sw.css"]) {
    assert.equal(existsSync(join(SITE, gammel)), false, gammel);
  }
});

test("AI-billederne er mærket i foden, og portrætterne er fotos", () => {
  assert.match(read("index.html"), /Nogle billeder på sitet er lavet med AI\./);
  assert.match(read("index.html"), /steven-skjorte-redaktionel-960\.webp/);
  assert.match(read("oplaeg/index.html"), /Nogle billeder på sitet er lavet med AI\./);
  assert.match(read("om-mig/index.html"), /steven-roede-briller-redaktionel-960\.webp/);
});

test("gamle adresser 301'er til levende sider, og ingen regel peger på en død side", () => {
  const r = read("_redirects");
  for (const gammel of ["/about", "/services-da", "/nis2-gap-assessment", "/lovable-til-drift", "/for-brokers", "/insights/*", "/templates", "/templates.html", "/en", "/om", "/om/", "/ny", "/ny/*"]) {
    assert.match(r, new RegExp(`^${gammel.replace(/[*/.]/g, (c) => "\\" + c)}\\s+\\S+\\s+301`, "m"), gammel);
  }
  assert.match(r, /^\/ny\/\*\s+\/:splat\s+301$/m);
  assert.match(r, /^\/om\/\s+\/om-mig\/\s+301$/m);
  for (const [, dest] of r.matchAll(/^\S+\s+(\/[^\s#]*)\S*\s+301/gm)) {
    if (dest.includes(":")) continue; // /:splat peger på den tilsvarende side på roden
    const mål = dest.endsWith("/") ? join(SITE, dest, "index.html") : join(SITE, dest);
    assert.ok(existsSync(mål), `redirect til ${dest} findes ikke`);
  }
  // Ingen regel peger længere på den gamle Om-side eller på et anker, der ikke findes på forsiden.
  assert.doesNotMatch(r, /\s\/om\/\s+301|\s\/#ydelser\s+301/);
  assert.match(read("saadan-kan-jeg-hjaelpe/index.html"), /id="ydelser"/);
});

test("gamle adresser virker også med skråstreg til sidst, og ingen regel skygger for en levende side", () => {
  // Cloudflare Pages matcher /en og /en/ hver for sig: 19/11 2026 gav /en/ og /forloeb/ 404.
  const regler = new Map([...read("_redirects").matchAll(/^(\/\S*)\s+(\S+)\s+301$/gm)].map(([, fra, til]) => [fra, til]));
  const stjerner = [...regler.keys()].filter((fra) => fra.endsWith("/*")).map((fra) => fra.slice(0, -1));
  const mangler = [];
  for (const [fra, til] of regler) {
    if (fra.endsWith("/") || fra.endsWith("*") || /\.[a-z]+$/i.test(fra)) continue;
    if (stjerner.some((s) => `${fra}/`.startsWith(s))) continue; // dækket af en regel med stjerne, fx /insights/*
    if (regler.get(`${fra}/`) !== til) mangler.push(`${fra}/ → ${til}`);
  }
  assert.deepEqual(mangler, []);
  const skygger = [...regler.keys()].filter((fra) => fra.endsWith("/") && existsSync(join(SITE, fra, "index.html")));
  assert.deepEqual(skygger, []);
});

test("ingen serverfunktioner ud over tilmeldingen, og ingen scripts i siderne", () => {
  // BYG-1609: den ene undtagelse er functions/tilmeld.js (månedsbrevet). Enhver anden fil i functions/ er en ny undtagelse og kræver Stevens ja.
  assert.deepEqual(existsSync("functions") ? readdirSync("functions").sort() : [], ["tilmeld.js"]);
  // Kun datablokke til søgemaskiner (application/ld+json) er tilladt; de køres ikke.
  for (const side of [...ALLE, "404.html"]) assert.doesNotMatch(read(side).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, ""), /<script/i, side);
});

test("oplæg har prisen ekskl. moms, og de gamle priser er væk", () => {
  const oplaeg = read("oplaeg/index.html").replace(/<[^>]+>/g, " ");
  assert.match(oplaeg, /4\.000 kr\. ekskl\. moms for op til 60 minutter i en mindre forsamling\./);
  // Steven 2/1 2027: 12.000 kr. var for meget. Den pris må ikke stå nogen steder på sitet.
  for (const side of SIDER) assert.doesNotMatch(read(side), /12\.000 kr/, side);
  // De gamle priser (BYG-991) må ikke komme tilbage. Et beløb, der står i en pris på hylden til salg (BYG-1220), er tilladt.
  const { priser } = createRequire(import.meta.url)("../src/_data/hylde.js");
  for (const side of SIDER) {
    let h = read(side);
    for (const p of priser) h = h.split(p.tekst).join("");
    assert.doesNotMatch(h, /6\.500|45\.000/, side);
  }
});

test("erfaringen står som «siden 2006», ikke som et antal år", () => {
  // Steven 7/12 2026 kl. 11.39 (kortet under BYG-1516): «siden 2006». Formuleringen er Sirius': «Jeg har arbejdet med
  // IT-projekter og programmer siden 2006.» Før stod der 18 og siden 20 år. Et antal år forældes; et årstal gør ikke.
  // Artiklerne prøves i artikler.unit.mjs.
  for (const side of ALLE) assert.doesNotMatch(read(side).replace(/<[^>]+>/g, " "), /\b18 års?\b|\b20 års erfaring\b/, side);
  for (const side of SIDER) assert.doesNotMatch(read(side).replace(/<[^>]+>/g, " "), /\b(18|20) års?\b/, side);
  assert.match(read("index.html"), /har arbejdet med IT-projekter og programmer siden 2006\./);
  assert.match(read("index.html"), /<li>IT-projekter og programmer siden 2006<\/li>/);
  assert.match(read("om-mig/index.html"), /har siden 2006 arbejdet med IT-projekter og programmer/);
});

test("«Digter» står ingen steder i sitets tekst (Steven 21/12 2026: ikke relevant for en køber)", () => {
  for (const f of [...SIDER, ...ARTIKLER, ...BREVE]) assert.doesNotMatch(read(f).replace(/<(script|style)[\s\S]*?<\/\1>/g, ""), /\bdigter/i, f);
});

test("historikeren, sproget og programlederen er foldet ud: hvorfor, ikke kun hvem", () => {
  const forside = read("index.html").replace(/<[^>]+>/g, " ");
  // Revision 2: de tre fag står som de spørgsmål, Steven stiller, og hvad de giver køberen.
  for (const ord of ["Hvad bygger det på?", "Hvad mener I egentlig?", "Hvem får det til at ske?"]) assert.ok(forside.includes(ord), ord);
  const om = read("om-mig/index.html");
  assert.doesNotMatch(om, /digter|tkbars/i);
  for (const ord of ["Historikeren: Hvad bygger det på?", "Sproget: Hvad mener vi præcist?", "Programlederen: Hvem gør hvad?"]) assert.ok(om.includes(ord), ord);
  // En agents rettigheder, værktøjer og godkendelser er også grænser: sproget er ikke det eneste sted.
  assert.doesNotMatch(om, /eneste sted, I kan sætte dens grænser|1880/);
  assert.doesNotMatch(om, /ser det, andre overser/);
});

test("privatliv: afsnittene er bevaret, og måling uden cookies er nævnt", () => {
  const t = read("privatliv/index.html").replace(/<[^>]+>/g, " ");
  for (const s of ["bruger jeg oplysningerne til at svare på din henvendelse", "Dataansvarlig", "Når du booker en samtale", "Calendly", "Jeg sælger og deler ikke dine oplysninger", "Cloudflare Web Analytics", "uden cookies", "Datatilsynet"]) assert.ok(t.includes(s), s);
});
