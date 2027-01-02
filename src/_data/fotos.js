// Rigtige fotos af Steven, og hvilket der står hvor (Steven 7/12 2026: «flere af disse billeder … og ikke kun det ene der bruges hele tiden»).
// Studiefotoene er 341 × 512 (WhatsApp-kopier); originalerne fra fotografen er ikke fundet endnu. Byt filerne ud med samme navne, når de kommer.
// Kun rigtige fotos her, aldrig AI (CLAUDE.md § 5). Fotoene med hat og læderjakke (steven-hat-og-jakke, steven-hat-staaende) er taget helt af sitet (Steven 2/1 2027).

// Hovederne i bylinen øverst i en artikel og i forfatterboksen nederst. Udsnit af studiefotoene, 192 × 192.
const hoveder = [
  { fil: "steven-hoved-192.webp", alt: "Steven Wensley" },
  { fil: "steven-hoved-smil-192.webp", alt: "Steven Wensley" },
  { fil: "steven-hoved-roede-briller-192.webp", alt: "Steven Wensley med røde briller" },
  { fil: "steven-hoved-griner-192.webp", alt: "Steven Wensley griner" },
];

const { readdirSync, readFileSync } = require("node:fs");
const { join } = require("node:path");

// Samme adresse giver altid samme tal, så en side ikke skifter foto fra byg til byg.
const tal = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

// Artikler, analyser og breve i fast orden (filnavn), så hovederne fordeles jævnt i stedet for efter tilfældighed.
const tekster = ["artikler", "analyser", "brev"].flatMap((d) => readdirSync(join(__dirname, "..", d)).filter((f) => f.endsWith(".njk")).sort()
  .map((f) => (readFileSync(join(__dirname, "..", d, f), "utf8").match(/^permalink:\s*(\S+)/m) || [])[1]).filter(Boolean));
const plads = (url) => (tekster.includes(url) ? tekster.indexOf(url) : tal(url));

// Bylinen tager ét hoved, forfatterboksen et andet, så de to er forskellige i samme artikel.
const hoved = (url, forskyd = 0) => hoveder[(plads(url) + forskyd * 2) % hoveder.length];

// Delebillederne (scripts/og.mjs): en side med sit eget foto viser det; resten skiftes mellem studiefotoene.
const sidefoto = {
  "/": "steven-skjorte.jpg",
  "/programledelse/": "steven-staaende.jpg",
  "/saadan-kan-jeg-hjaelpe/": "steven-haenderne-i-siden.jpg",
  "/oplaeg/": "steven-interview-1228.webp",
  "/spoergsmaal/": "steven-ler.jpg",
  "/om-mig/": "steven-roede-briller.jpg",
  "/kontakt/": "steven-griner.jpg",
  "/privatliv/": "steven-rolig.jpg",
  "/analyser/": "steven-eftertaenksom.jpg",
  "/artikler/": "steven-armene-over-kors.jpg",
  "/artikler/dem-der-bliver/": "steven-skjorte.jpg",
};
const studie = ["steven-rolig.jpg", "steven-armene-over-kors.jpg", "steven-roede-briller.jpg", "steven-ler.jpg", "steven-eftertaenksom.jpg",
  "steven-griner.jpg", "steven-skjorte.jpg", "steven-haand-i-siden.jpg", "steven-haenderne-i-siden.jpg", "steven-staaende.jpg"];
const delefoto = (url) => sidefoto[url] || studie[plads(url) % studie.length];

module.exports = { hoveder, hoved, sidefoto, studie, delefoto };
