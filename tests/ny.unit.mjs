// Design B v2 "Nordisk lys" (BYG-991), i produktion fra 14/11 2026 (S647). Kræver et build (_site).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";

const SITE = "_site";
const read = (p) => readFileSync(join(SITE, p), "utf8");
const NY = ["index.html", "programledelse/index.html", "saadan-kan-jeg-hjaelpe/index.html", "spoergsmaal/index.html", "om-mig/index.html", "kontakt/index.html", "oplaeg/index.html"];

for (const side of NY) {
  test(`${side}: dansk, én h1, tokens.css og .sw-scope, ingen noindex`, () => {
    const h = read(side);
    assert.match(h, /<html lang="da">/);
    assert.doesNotMatch(h, /<meta name="robots"/);
    assert.equal((h.match(/<h1[\s>]/g) || []).length, 1);
    assert.match(h, /href="\/assets\/css\/tokens\.css\?v=[0-9a-f]{10}"/);
    assert.match(h, /<body class="sw">/);
    assert.doesNotMatch(h.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, ""), /<script/i);
    assert.doesNotMatch(h, /fonts\.googleapis|fonts\.gstatic/);
  });
}

test("alle interne links og billeder peger på noget, der findes", () => {
  const døde = [];
  for (const side of NY) {
    for (const [, url] of read(side).matchAll(/(?:href|src)="(\/[^"#?]*)"/g)) {
      const mål = url.endsWith("/") ? join(SITE, url, "index.html") : join(SITE, url);
      if (!existsSync(mål)) døde.push(`${side} → ${url}`);
    }
  }
  assert.deepEqual(døde, []);
});

// BYG-1408: «Blæk, papir og bronze» afløser «Nordisk lys»; accenten er mørk bronze (AA på papir), og begge skrifter er selvhostede.
test("accent #76592D i .sw, Inter og Source Serif 4 selvhostet", () => {
  const css = read("assets/css/tokens.css");
  assert.match(css, /\.sw\{--acc:#76592D/);
  assert.match(css, /url\(\/assets\/fonts\/inter-latin-wght-normal\.woff2\)/);
  assert.match(css, /url\(\/assets\/fonts\/source-serif-4-latin-600-normal\.woff2\)/);
});

test("forsiden: de tre spørgsmål, og procesafsnittet er væk", () => {
  // Tekstgrundlaget, revision 2 (Sirius 20/11 2026): F-17 til F-19 udgår som hel sektion.
  // Underskriften (22/12 2026): de tre konflikt-kort («Her bliver AI en ledelsesopgave») er taget af forsiden, og de tre spørgsmål står som § 1–3 lige under toppen.
  const t = read("index.html");
  assert.ok(t.indexOf("Tre spørgsmål, I skal tage stilling til") > 0);
  assert.doesNotMatch(t, /Her bliver AI en ledelsesopgave/);
  assert.equal((t.match(/<span class="us-p" aria-hidden="true">§ \d<\/span>/g) || []).length, 3);
  assert.doesNotMatch(t, /Vi tager jeres arbejde med ind i rummet|Se former og priser/);
});

test("forsiden, revision 2 og BYG-1405: position, uafhængighed, analysen og bemærkningen ved figuren", () => {
  const h = read("index.html"), t = tekst(h);
  // BYG-1405: den fælles position (Sirius' designnote v1.0) står i toppen; to døre i stedet for AI alene.
  // 2/1 2027: overskriften er Stevens egen fra LinkedIn-opslaget.
  assert.match(h, /<h1>AI har aldrig fyret nogen\. Det gør ledere\.<\/h1>/);
  assert.ok(t.includes("Første samtale: 30 minutter. Gratis."));
  assert.ok(t.includes("Ingen licenssalg og ingen provision fra leverandører."));
  // Analyselinks har beskrivende titler: linket bærer analysens overskrift, ikke «Læs analysen».
  // Underskriften (22/12 2026): Høje-Taastrup-eksemplet og dets note står ikke længere på forsiden; analysen linkes fra tallene.
  assert.match(h, /<a href="\/analyser\/41-millioner-paa-forskud\/">Læs analysen af kommunernes AI-budgetter →<\/a>/);
  assert.doesNotMatch(h, />Læs analysen</);
  assert.doesNotMatch(h, /<figure class="fig">|fig-r|Høje-Taastrup/);
  // 22/12 2026: navngivne udsagn fra Stevens modtagne anbefalinger på LinkedIn (målingen 21/12, der sagde nul, var forkert).
  const a = JSON.parse(readFileSync("src/_data/anbefalinger.json", "utf8"));
  const u = h.match(/<section id="udsagn"[\s\S]*?<\/section>/);
  assert.ok(u, "udsagnene mangler");
  assert.equal((u[0].match(/<blockquote class="cit"/g) || []).length, a.forside.length);
  assert.doesNotMatch(u[0], /<footer/, "røgprøven forventer én footer på siden");
  for (const id of a.forside) {
    const c = a.citater.find((x) => x.id === id);
    assert.ok(u[0].includes(`<strong>${c.navn}</strong>`), `${c.navn} mangler`);
  }
  assert.match(u[0], new RegExp(`Læs alle ${a.antal} anbefalinger på LinkedIn`));
});

test("undersiderne viser hver ét navngivet udsagn, ordret fra anbefalinger.json og ikke et af forsidens", () => {
  const a = JSON.parse(readFileSync("src/_data/anbefalinger.json", "utf8"));
  assert.deepEqual(Object.keys(a.sider), ["programledelse", "saadan-kan-jeg-hjaelpe"]);
  assert.equal(new Set([...a.forside, ...Object.values(a.sider)]).size, a.forside.length + 2, "samme udsagn står to steder");
  for (const [side, id] of Object.entries(a.sider)) {
    const c = a.citater.find((x) => x.id === id);
    const u = read(`${side}/index.html`).match(/<section id="udsagn"[\s\S]*?<\/section>/);
    assert.ok(u, `${side}: udsagnet mangler`);
    assert.equal((u[0].match(/<blockquote class="cit"/g) || []).length, 1, side);
    const t = u[0].replace(/<br>/g, " ").replace(/<[^>]+>/g, "").replace(/&#39;/g, "'").replace(/&amp;/g, "&");
    assert.ok(t.includes(`"${c.citat}"`), `${side}: citatet er ikke ordret`);
    assert.ok(t.includes(`${c.navn}, ${c.rolle} ${c.sammenhaeng}`), `${side}: navn, rolle eller sammenhæng mangler`);
    assert.equal(/<blockquote class="cit" lang="en">/.test(u[0]), c.sprog === "en", side);
    assert.doesNotMatch(u[0], /<footer/, side);
  }
});

test("siderne står i sitemap, og /ny/ og det gamle design er væk", () => {
  const sm = read("sitemap.xml");
  for (const side of NY) assert.ok(sm.includes(`<loc>https://stevenwensley.com/${side.replace("index.html", "")}</loc>`), side);
  assert.doesNotMatch(sm, /\/ny\//);
  for (const f of ["ny", "om", "assets/css/sw.css"]) assert.equal(existsSync(join(SITE, f)), false, f);
  for (const side of [...NY, "privatliv/index.html", "404.html"]) assert.doesNotMatch(read(side), /href="\/ny\/|href="\/om\/"/, side);
});

test("QA #109: afsnitsoverskrifter er h2, FAQ er lukket, ét mål for samtaleknapperne", () => {
  const h = read("saadan-kan-jeg-hjaelpe/index.html");
  // BYG-1408 (Sirius 30/11): AI-sporets fire trin har afløst de tre kort. Rækkefølgen er hovedydelsen, arbejdsformen og de øvrige ydelser, hver under en h2.
  for (const t of ["En opgave at begynde med", "Et ansvar, der kan bruges", "Noget at følge op på"]) assert.doesNotMatch(h, new RegExp(t), t);
  const h2 = [...h.matchAll(/<h2>([^<]+)<\/h2>/g)].map((m) => m[1]);
  assert.deepEqual(h2.slice(0, 3), ["Gevinst&shy;gennemgangen", "Det kan I også hyre mig til", "Hvad der sker, når I tager kontakt"]);
  assert.doesNotMatch(read("spoergsmaal/index.html"), /<details[^>]*\sopen/);
  for (const side of NY) {
    // Revision 2: ingen kalender. Knapperne til en samtale går til kontaktsiden.
    for (const [, href] of read(side).matchAll(/<a[^>]*href="([^"]*)"[^>]*>(?:Tal med mig|Lad os tale|Tal om jeres budget)<\/a>/g)) assert.equal(href, "/kontakt/", side);
    // «Book 30 minutter» må kun stå på et link, der faktisk åbner kalenderen (Calendly, 20/11 2026).
    assert.doesNotMatch(read(side).replace(/<a [^>]*href="https:\/\/calendly\.com\/steven-bygmedai\/new-meeting"[^>]*>Book 30 minutter[^<]*<\/a>/g, ""), /Book 30 minutter|Book et oplæg|uforpligtende snak/, side);
  }
});

test("kalenderen: et link ud til Calendly, kun på Kontakt, og privatlivsteksten nævner den", () => {
  // Steven 20/11 2026, valg A: «Book 30 minutter» står kun på Kontakt; alle «Tal med mig» går dertil (QA 6/12: «Lad os tale» er afløst).
  const site = JSON.parse(readFileSync("src/_data/site.json", "utf8"));
  assert.equal(site.booking, "https://calendly.com/steven-bygmedai/new-meeting");
  const k = read("kontakt/index.html");
  assert.match(k, /<a class="btn" href="https:\/\/calendly\.com\/steven-bygmedai\/new-meeting">Book 30 minutter<\/a><a class="btn ghost" href="mailto:steven@bygmedai\.dk">Skriv til mig<\/a><a class="btn ghost" href="tel:\+4553886061">Ring til mig<\/a>/);
  assert.match(k, /<dt>Kalender<\/dt><dd><a href="https:\/\/calendly\.com\/steven-bygmedai\/new-meeting">Book 30 minutter hos Calendly<\/a><\/dd>/);
  assert.match(k, /Kalenderen ligger hos Calendly\. Dens knapper og mails er på engelsk\./);
  for (const side of [...NY, "privatliv/index.html", "404.html"]) {
    const h = read(side);
    if (side !== "kontakt/index.html") assert.doesNotMatch(h, /calendly\.com\/steven-bygmedai/, side);
    // Ingen indlejret kalender og intet script fra Calendly: CSP'en i src/_headers tillader det ikke.
    assert.doesNotMatch(h, /<iframe|<script[^>]+calendly|assets\.calendly\.com/i, side);
  }
  const p = read("privatliv/index.html");
  assert.match(p, /<h2>Når du booker en samtale<\/h2>/);
  assert.match(p, /href="https:\/\/calendly\.com\/legal\/privacy-notice"/);
});

test("mobilmenu uden JS: details/summary med alle sider", () => {
  const h = read("index.html");
  assert.match(h, /<details class="mnav"><summary/);
  for (const u of ["/", "/saadan-kan-jeg-hjaelpe/", "/oplaeg/", "/spoergsmaal/", "/om-mig/", "/kontakt/"]) assert.ok(h.includes(`href="${u}"`), u);
});

test("ankre har scroll-margin-top under sticky header", () => {
  assert.match(read("assets/css/tokens.css"), /\[id\]\{scroll-margin-top:\d+px\}/);
});

test("ingen gule pladsholdere tilbage", () => {
  for (const side of NY) assert.doesNotMatch(read(side), /class="(ph|phbox)"|VERIFICÉR|STEVEN:/, side);
});

test("priserne er dem, der blev sat 2/1 2027, ekskl. moms", () => {
  const t = read("saadan-kan-jeg-hjaelpe/index.html").replace(/<[^>]+>/g, " ");
  for (const pris of ["En halv dag fra 10.000 kr. ekskl. moms", "40.000 kr. ekskl. moms", "To timer: 2.400 kr.", "Ti timer: 12.000 kr.", "Derefter 1.200 kr. i timen", "Halv dag fra 10.000 kr.", "Heldag fra 18.000 kr.", "Fire halve dage fra 36.000 kr.", "4.000 kr. for en mindre forsamling", "Alle priser er ekskl. moms. Halve og hele dage omfatter formøde og skriftlig opsamling."]) assert.ok(t.includes(pris), pris);
  // De fjernede ydelser fra BYG-991 må ikke komme tilbage. Et beløb, der står i en pris på hylden til salg (BYG-1220), er tilladt.
  const { priser } = createRequire(import.meta.url)("../src/_data/hylde.js");
  for (const side of NY) {
    let h = read(side);
    for (const p of priser) h = h.split(p.tekst).join("");
    assert.doesNotMatch(h, /6\.500|45\.000|39\.500/, side);
  }
});

test("portrætter, illustration, referencer og sprog efter beslutningerne", () => {
  assert.match(read("index.html"), /src="\/assets\/img\/steven-skjorte-redaktionel-960\.webp"/);
  assert.match(read("index.html"), /Nogle billeder på sitet er lavet med AI\./);
  // Situationerne på forsiden er Stevens egne beskrivelser: ingen citater, ingen kundeattribution, intet referenceløfte.
  assert.doesNotMatch(read("index.html"), /Referencer gives på forespørgsel|class="quote"|ikke kundecases/);
  // Salgsplanen 19/11 2026 linkede til anbefalingerne på LinkedIn. 22/12 2026: linket er tilbage med antallet fra
  // src/_data/anbefalinger.json; personlige referencer gives stadig på forespørgsel, øverst på Om mig.
  const om = read("om-mig/index.html");
  assert.match(om, /Personlige referencer gives på forespørgsel\./);
  assert.match(om, /står 15 skriftlige anbefalinger/);
  assert.ok(om.indexOf("Personlige referencer") < om.indexOf("Det, de tre fag har lært mig"));
  assert.doesNotMatch(om, /<dt>Referencer<\/dt>/);
  assert.match(read("om-mig/index.html"), /src="\/assets\/img\/steven-roede-briller-redaktionel-960\.webp"/);
  const faq = read("spoergsmaal/index.html");
  assert.match(faq, /København/); assert.doesNotMatch(faq, /Skandinavien/);
  for (const side of NY) assert.doesNotMatch(read(side), /interim|Bestyrelsesbriefing/i, side);
  const k = read("kontakt/index.html");
  assert.match(k, /Første samtale er gratis og tager 30 minutter\./);
  assert.match(k, /href="mailto:steven@bygmedai\.dk"/); assert.match(k, /href="tel:\+4553886061"/);
  assert.doesNotMatch(k.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, ""), /<form|<iframe|<script/i);
});

// --- S647: de to sites siger det samme om de samme ting ---
const tekst = (h) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const mio = (v) => (Math.abs(v) / 1000).toFixed(2).replace(/0$/, "").replace(".", ",");

test("én mailadresse på hele sitet, den samme som på bygmedai.dk", () => {
  for (const side of [...NY, "privatliv/index.html"]) {
    const h = read(side);
    assert.doesNotMatch(h, /gmail\.com/, side);
    assert.match(h, /mailto:steven@bygmedai\.dk/, side);
  }
});

// BYG-1406 (Sirius' designnote v1.0, afsnit 2): menuen er de to døre, Analyser og Om Steven;
// Steven 6/12 2026: Artikler står i menuen efter Analyser, så artiklerne kan findes. Kontakt er knappen i toppen og står i telefonmenuen.
// Oplæg står ikke længere i menuen, men i foden, så siden stadig kan findes.
test("menuen er de to døre, Analyser, Artikler og Om Steven, og oplæg står i foden", () => {
  const forventet = [["/programledelse/", "Programledelse &amp; PMO"], ["/saadan-kan-jeg-hjaelpe/", "AI &amp; ledelse"], ["/analyser/", "Analyser"], ["/artikler/", "Artikler"], ["/om-mig/", "Om Steven"]];
  for (const side of NY) {
    const h = read(side);
    assert.doesNotMatch(h, /Sådan arbejder jeg/, side);
    const dnav = h.match(/<nav class="dnav" aria-label="Hovedmenu">([\s\S]*?)<\/nav>/)[1];
    assert.deepEqual([...dnav.matchAll(/<a href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map((m) => [m[1], m[2]]), forventet, side);
    const fod = h.match(/<nav aria-label="Fodmenu">([\s\S]*?)<\/nav>/)[1];
    assert.match(fod, /<a href="\/oplaeg\/">Oplæg<\/a>/, side);
  }
  assert.match(read("saadan-kan-jeg-hjaelpe/index.html"), /<h1>Sig det højt, før budgettet gør det\.<\/h1>/);
});

test("oplæg: de fem oplæg, «Hvem ejer den tid» før magten, og prisen", () => {
  const o = tekst(read("oplaeg/index.html"));
  for (const t of ["Jeg siger det, som ingen i rummet har lyst til at sige.", "AI har aldrig fyret nogen. Det gør ledere.", "Hvem ejer den tid, AI frigør?", "AI flytter magt. Hvem får den?", "I har fået agenter. Har I også lært at lede dem?", "AI virker. Det er bagefter, det går galt.", "4.000 kr. ekskl. moms for op til 60 minutter i en mindre forsamling."]) assert.ok(o.includes(t), t);
  assert.ok(o.indexOf("Hvem ejer den tid, AI frigør?") < o.indexOf("AI flytter magt. Hvem får den?"));
  // Revision 2: knapperne åbner mail med emnet Oplæg. De bestiller ingen dato.
  const knapper = [...read("oplaeg/index.html").matchAll(/<a class="btn" href="([^"]+)">Skriv om et oplæg<\/a>/g)].map((m) => m[1]);
  assert.deepEqual(knapper, ["mailto:steven@bygmedai.dk?subject=Opl%C3%A6g", "mailto:steven@bygmedai.dk?subject=Opl%C3%A6g"]);
  assert.match(read("oplaeg/index.html"), /Nogle billeder på sitet er lavet med AI\./);
  assert.match(read("saadan-kan-jeg-hjaelpe/index.html"), /href="\/oplaeg\/"/);
});

test("den offentlige leder er med i de tre spørgsmål", () => {
  // Underskriften (22/12 2026): situationerne er blevet til de tre spørgsmål på forsiden, med de samme ord.
  const t = tekst(read("index.html"));
  for (const x of ["Hvem ejer den tid, AI frigør?", "Hvem skriver under, når maskinen har lavet arbejdet?", "Hvem lærer de nye at dømme?"]) assert.ok(t.includes(x), x);
  assert.ok(t.includes("kontrol, hvis den ansvarlige kan gennemskue arbejdet og afvise resultatet"));
});

test("eksemplet: figurens etiketter og netto svarer til tallene, og kilden står ved figuren", () => {
  const e = JSON.parse(readFileSync("src/_data/eksempel.json", "utf8"));
  assert.equal(e.investeringLabel, mio(e.investering));
  assert.equal(e.aar.length, 4);
  for (const a of e.aar) {
    assert.equal(a.effektiviseringLabel, mio(a.effektivisering), String(a.aar));
    assert.equal(a.netto, e.investering - a.effektivisering, String(a.aar));
    assert.equal(a.nettoLabel, (a.netto > 0 ? "+" : "−") + mio(a.netto), String(a.aar));
    assert.ok(a.effektivisering <= e.skalaMax);
  }
  // Underskriften (22/12 2026): figuren er taget af forsiden. Tallene i dataene er stadig prøvet ovenfor.
  const h = read("index.html");
  assert.doesNotMatch(h, /Budgetforslag: investering og effektivisering/);
  assert.doesNotMatch(tekst(h), /budgetforlig/i);
});

test("eksemplet siger ikke mere, end budgettet dokumenterer, og er bundet til en udgivelse", () => {
  const e = JSON.parse(readFileSync("src/_data/eksempel.json", "utf8"));
  const t = tekst(read("index.html"));
  // Underskriften (22/12 2026): teksten om Høje-Taastrup står ikke på forsiden. Dataene er stadig bundet til en udgivelse.
  assert.equal(e.rammebesparelse2026Label, `${e.rammebesparelse2026}.000 kr.`);
  // Påstande, de viste kilder ikke dokumenterer, og afsenderens forsvarsreplik står ikke på siden.
  assert.doesNotMatch(t, /før effekten er målt|før den er målt|Det er ikke en kritik|ikke længere, om AI frigør tid|Gevinsten er skrevet ind/);
  // Figuren følger en bestemt udgivelse og bestemte poster i AI-overblikket.
  assert.match(e.udgivelse, /^rel-ai-overblikket-\d{3}$/);
  assert.ok(Array.isArray(e.rettelserKontrolleret));
  assert.ok(e.udgivelseUrl.endsWith(`/udgivelser/${e.udgivelse}.json`));
  assert.ok(Array.isArray(e.poster) && e.poster.length >= 3);
  for (const id of e.poster) assert.match(id, /^obs-hoeje-taastrup-/, id);
});

test("AI-overblikket står på Om mig, i foden og ved figuren, og krydslinks siger, hvad læseren finder", () => {
  assert.match(read("om-mig/index.html"), /<dt>AI-overblikket<\/dt>/);
  for (const side of [...NY, "privatliv/index.html"]) assert.match(read(side), /href="https:\/\/bygmedai\.dk\/indsigt\/offentlig-ai\/"[^>]*>AI i det offentlige<\/a>/, side);
  assert.match(read("index.html"), /href="https:\/\/bygmedai\.dk\/indsigt\/offentlig-ai\/"/);
  // Et link til bygmedai.dk siger, hvad læseren finder dér. Ingen side kalder længere Bygmedai en projektbutik.
  assert.match(read("kontakt/index.html"), /<dt>AI i det offentlige<\/dt><dd><a href="https:\/\/bygmedai\.dk\/indsigt\/offentlig-ai\/">Se AI-overblikket<\/a>/);
  assert.match(read("oplaeg/index.html"), /<a href="https:\/\/bygmedai\.dk\/indsigt\/offentlig-ai\/">Se kommunernes budgetter<\/a>/);
  for (const side of [...NY, "privatliv/index.html"]) {
    const h = read(side);
    assert.doesNotMatch(h, /Gå til bygmedai\.dk|Projekter: bygmedai\.dk|min virksomhed for større AI-projekter/, side);
    for (const [, href] of h.matchAll(/href="(https:\/\/bygmedai\.dk\/[^"]*)"/g)) assert.ok(href.includes("/indsigt/offentlig-ai/") || href.includes("/fabrikken/"), `${side} → ${href}`);
  }
});

// BYG-1219: forsiden siger, at arbejdet bygger på AI-overblikket. Linjen har intet tal, før tallet står i en frossen udgave.
// BYG-1405: toppen har kun én lille linje; linjen om AI-overblikket står ved eksemplet fra Høje-Taastrup, som bygger på overblikket.
test("forsiden har én linje om AI-overblikket ved tallene, med link og uden tal", () => {
  // Underskriften (22/12 2026): linjen står i tal-blokken, hvor eksemplet stod. Gevinsthullets egen linje med tal og dato prøves for sig nedenfor.
  const h = read("index.html");
  const tal = h.slice(h.indexOf('<section class="us-tal"'), h.indexOf("</section>", h.indexOf('<section class="us-tal"')));
  assert.ok(tal.length > 0);
  const linjer = [...tal.matchAll(/<p class="micro">([^]*?)<\/p>/g)].map((m) => m[1]).filter((x) => x.startsWith("Bygger på"));
  assert.equal(linjer.length, 1);
  // Steven 21/11: linjen om AI-overblikket og linket til månedsbriefet står som én linje med to links.
  assert.match(linjer[0], /^Bygger på <a href="https:\/\/bygmedai\.dk\/indsigt\/offentlig-ai\/">AI-overblikket<\/a> over det offentlige Danmark, med kilden ved hvert tal\. <a href="mailto:[^"]+">Få månedens ændringer på mail<\/a>: skriv "Tilmeld månedsbriefet" til steven@bygmedai\.dk\.$/);
  assert.doesNotMatch(linjer[0].replace(/<[^>]+>/g, ""), /\d/);
});

// BYG-1217: månedsbriefet som et lille første skridt. Tilmelding med en mail til sitets ene adresse; ingen formular.
test("månedsbriefet: maillink med emne og tekst på forsiden og analyserne, og et afsnit i privatlivsteksten", () => {
  const site = JSON.parse(readFileSync(new URL("../src/_data/site.json", import.meta.url), "utf8"));
  // Steven 21/11: forsiden har den korte linktekst; analysesiderne siger, hvad brevet handler om.
  for (const [side, linktekst] of [["index.html", "Få månedens ændringer på mail"], ["analyser/index.html", "Få månedens nyt om AI i det offentlige i Danmark på mail"], ["analyser/gevinsten-staar-i-budgettet/index.html", "Få månedens nyt om AI i det offentlige i Danmark på mail"]]) {
    const h = read(side);
    const m = [...h.matchAll(new RegExp(`<a href="([^"]+)">${linktekst}</a>`, "g"))];
    assert.equal(m.length, 1, side);
    const u = new URL(m[0][1].replace(/&amp;/g, "&"));
    assert.equal(u.protocol, "mailto:", side);
    assert.equal(u.pathname, site.email, side);
    assert.equal(u.searchParams.get("subject"), "Tilmeld månedsbriefet", side);
    // Haruki 7/12: navnet er «månedsbrevet», men emnet bliver «Tilmeld månedsbriefet», til sorteringen i Gmail fanger begge.
    assert.equal(u.searchParams.get("body"), "Skriv mig på månedsbrevet.", side);
    // Steven 30/11: linket åbner intet uden et mailprogram. Adressen og emnet står derfor også som tekst lige efter linket.
    assert.ok(h.includes(`${m[0][0]}: skriv "${u.searchParams.get("subject")}" til ${site.email}.`), `${side}: adressen og emnet står ikke som tekst`);
  }
  // BYG-1609 (Steven 17/12 kl. 16.53): formularen står kun på /brev/ og i selve brevet; alle andre sider har stadig mailtilmeldingen.
  for (const side of [...NY, "analyser/index.html", "analyser/41-millioner-paa-forskud/index.html", "analyser/gevinsten-staar-i-budgettet/index.html", "privatliv/index.html"]) assert.doesNotMatch(read(side), /<form[\s>]/i, side);
  const p = read("privatliv/index.html").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  assert.match(p, /Månedsbrevet/);
  // Teksten siger det, der sker (BYG-1516). Fra BYG-1609 (18/12): formularen på /brev/ og en mail til sitets adresse.
  assert.ok(p.includes(`Du skriver dig op i formularen på /brev/ eller med en mail til ${site.email}, og jeg gemmer din mailadresse.`), "privatliv: tilmeldingen står ikke, som den sker");
  assert.match(p, /hash af din IP-adresse, ikke selve adressen/);
  // Steven 24/12 (BYG-1216): de tilmeldte samles hos Resend, som sender brevet. Én enkel sætning; ingen forklaring af, hvor data flyttes hen.
  assert.match(p, /Brevet sendes med Resend ?, og din adresse bliver kun brugt til det\./);
  assert.match(p, /Svar "afmeld" på et brev, så sletter jeg dig\./);
  // Formålet og grundlaget: brevet er redaktionelt og ikke en salgskanal (Steven 21/11), og grundlaget er samtykke (GDPR art. 13).
  const afsnit = p.slice(p.indexOf("Månedsbrevet"), p.indexOf("Besøgsstatistik"));
  assert.doesNotMatch(afsnit, /tilbud/i);
  assert.match(afsnit, /Grundlaget er dit samtykke/);
});

// Kladde 6/12 (BYG-1410): gevinsthullet bruger kildesamlingens tal, ikke en frossen udgave. Tallene skal stå med dato,
// kilde og forbeholdet om, at en manglende kilde ikke er det samme som, at myndigheden ikke måler.
test("gevinsthullet: tallene står med dato, kilde og forbehold, og kommer fra overblikket.json", () => {
  const o = JSON.parse(readFileSync(new URL("../src/_data/overblikket.json", import.meta.url), "utf8"));
  const h = read("index.html");
  const hul = h.slice(h.indexOf('<section class="us-tal"'), h.indexOf("</section>", h.indexOf('<section class="us-tal"')));
  assert.ok(hul.length > 0);
  assert.ok(o.maalt <= o.forventet && o.forventet <= o.myndigheder && o.kommuner + o.regioner + o.statslige === o.myndigheder);
  // 2/1 2027: det store tal er de bekræftede økonomiske gevinster; budgettets forventning står ved siden af, med kilden.
  assert.ok(hul.includes(`<p class="us-stor">${o.maaltOekonomi}</p>`) && hul.includes(`<p class="us-mel">${o.budget.mio}</p>`));
  assert.ok(hul.includes(`${o.forventet} har skrevet en forventet gevinst`) && hul.includes(`${o.maalt} har målt en effekt mod et før-tal eller et mål`));
  assert.ok(hul.includes(`regner ${o.budget.kommuner} kommuner med, at AI sparer i ${o.budget.aar}`) && hul.includes(`href="${o.budget.url}"`), "budgettallet står med kilden");
  assert.ok(hul.includes("som vi har fundet, og som en anden læser har bekræftet"), "nullet står med forbeholdet");
  assert.ok(hul.includes(`pr. ${o.aflaest}`), "datoen står ved tallene");
  // 11/12: antallet i forsidens beskrivelse (front matter kan ikke læse data) må ikke drive fra overblikket.json.
  assert.ok(h.includes(`Jeg følger, hvad ${o.myndigheder} myndigheder skriver om AI`), "beskrivelsen og sætningen under overskriften nævner samme antal myndigheder som tallene");
  assert.ok(new RegExp(`<meta name="description" content="[^"]*hvad ${o.myndigheder} myndigheder`).test(h), "meta-beskrivelsen nævner samme antal myndigheder");
  if (o.maaltOekonomi > 0) assert.ok(!tekst(hul).includes("Vi har ikke fundet én krone"), "en økonomisk opgørelse må ikke benægtes");
  assert.ok(o.maaltOekonomi <= o.maalt);
  if (o.maaltOekonomi === 0) assert.ok(tekst(hul).includes("Vi har ikke fundet én krone, der er målt."));
  // 22/12: 0 er det, to læsere har bekræftet. Andre fund venter eller er ikke afgjort, så siden må ikke sige, at ingen har målt.
  assert.doesNotMatch(tekst(hul), /Ingen har (endnu )?målt|myndigheder har målt/);
  assert.ok(hul.includes(`href="${o.kildeUrl}"`), "kilden er linket");
  assert.ok(hul.includes("betyder ikke, at myndigheden ikke måler"), "forbeholdet står");
  assert.ok(hul.includes('href="/saadan-kan-jeg-hjaelpe/#gevinstgennemgang"'));
});

// Haruki 7/12: brevet hedder «månedsbrevet» i al synlig tekst, i titler og i beskrivelser. Kun mail-emnet «Tilmeld månedsbriefet»
// står, indtil sorteringen i Gmail fanger begge former; det citeres der, hvor man bliver bedt om at skrive det.
test("brevet hedder månedsbrevet; kun mail-emnet siger stadig månedsbriefet", () => {
  for (const side of [...NY, "analyser/index.html", "analyser/41-millioner-paa-forskud/index.html", "analyser/gevinsten-staar-i-budgettet/index.html", "privatliv/index.html", "brev/index.html", "brev/2026-12/index.html"]) {
    const h = read(side).replace(/"Tilmeld månedsbriefet"/g, "").replace(/subject=Tilmeld%20m%C3%A5nedsbriefet/g, "");
    assert.doesNotMatch(h.replace(/<!--[^]*?-->/g, ""), /månedsbrief/i, side);
  }
  assert.match(read("brev/index.html"), /<h1>Månedsbrevet fra AI-overblikket<\/h1>/);
});

// Forslag 13/12: trappen på forsiden. Tallene kommer fra overblikket.json (samme aflæsning, dato og kilde som gevinsthullet),
// hver myndighed står én gang, og de myndigheder uden trin står ikke i figuren.
test("trappen på forsiden: tal fra overblikket.json, én gang pr. myndighed, og «målt» som sidste række", () => {
  const o = JSON.parse(readFileSync(new URL("../src/_data/overblikket.json", import.meta.url), "utf8"));
  const h = read("index.html");
  const f = h.slice(h.indexOf('<figure class="fig trappe">'), h.indexOf("</figure>", h.indexOf('<figure class="fig trappe">')));
  assert.ok(f.length > 0, "trappen står på forsiden");
  assert.equal(o.trappe.planlaegger + o.trappe.besluttet + o.trappe.afproever + o.drift + o.udenTrin, o.myndigheder, "hver myndighed står én gang");
  const rk = [...f.matchAll(/<span class="brev-n">([^<]+)<\/span>.*?<span class="brev-v">(\d+)<\/span>/g)].map((m) => [m[1], Number(m[2])]);
  assert.deepEqual(rk, [["Planlægger", o.trappe.planlaegger], ["Har besluttet", o.trappe.besluttet], ["Afprøver", o.trappe.afproever], ["I drift", o.drift], ["Bekræftet målt mod et før-tal eller et mål", o.maalt]]);
  assert.ok(f.includes(`${o.udenTrin} har citater i kildesamlingen, men endnu intet trin`), "myndighederne uden trin er nævnt");
});

// BYG-1587 (Steven 13/12 2026: «go på 4 og 6»): brandmuren mellem rådgivningen og AI-overblikket, og det, Steven siger nej til.
test("brandmuren: samme regler som på bygmedai.dk/om/, fravalget linker til den, og Spørgsmål svarer på fortroligheden", () => {
  const om = tekst(read("om-mig/index.html"));
  assert.match(read("om-mig/index.html"), /<section id="adskilt"/);
  // Ordret som under «Det, der ikke er til salg» på bygmedai.dk/om/ (læst 13/12 2026). Ændres den ene, skal den anden følge med.
  assert.ok(om.includes("Ingen kunde, myndighed eller teknologileverandør kan købe sig til en placering, en fortolkning eller en konklusion."));
  assert.ok(om.includes("vurderer en anden læser end mig teksten, før den udgives. Hvem mine kunder er, offentliggøres ikke."));
  assert.ok(om.includes("Det, jeg får at vide i et rådgivningsforløb, bruges ikke i overblikket."));
  assert.match(read("om-mig/index.html"), /href="https:\/\/bygmedai\.dk\/indsigt\/offentlig-ai\/metode\/"/);
  const h = read("saadan-kan-jeg-hjaelpe/index.html");
  const fravalg = h.slice(h.indexOf('<section id="fravalg">'), h.indexOf("</section>", h.indexOf('<section id="fravalg">')));
  assert.equal((fravalg.match(/<li>/g) || []).length, 4);
  assert.match(fravalg, /href="\/om-mig\/#adskilt"/);
  assert.ok(tekst(fravalg).includes("Jeg sælger ingen licenser og får ingen provision fra leverandører."));
  assert.match(tekst(read("spoergsmaal/index.html")), /Ender det, vi fortæller dig, i AI-overblikket\? Nej\./);
});

test("forsiden: «Det kan I bruge i dag» peger på AI-overblikket, brevet og måleredskabet (Stevens ja 21/12)", () => {
  const h = read("index.html");
  const m = h.match(/<section id="gratis"[\s\S]*?<\/section>/);
  assert.ok(m, "afsnittet mangler");
  assert.match(m[0], /<h2>Det kan I bruge i dag<\/h2>/);
  assert.match(m[0], /href="https:\/\/bygmedai\.dk\/indsigt\/offentlig-ai\/">Find jeres myndighed i AI-overblikket/);
  assert.match(m[0], /href="\/brev\/"/);
  assert.match(m[0], /href="https:\/\/proeven\.stevenwensley\.com\/">Åbn redskabet/);
});

test("underskriftslinjen står kun ved tallet og i kontaktfeltet på forsiden", () => {
  const h = read("index.html");
  const s = [...h.matchAll(/<p class="sign"><span class="sign-l" aria-hidden="true"><\/span><span class="sign-t">([^<]+)<\/span><\/p>/g)].map((m) => m[1]);
  assert.equal(s.length, 2);
  assert.match(s[0], /^Optalt fra kilderne · /);
  assert.equal(s[1], "Steven Wensley · svarer selv");
  assert.match(h.match(/<section id="kontakt">[\s\S]*?<\/section>/)[0], /class="sign"/);
});

// Steven 22/12 2026: det gratis tilbud står også på forsiden og ved Gevinstgennemgangen, og arbejdsarket kan hentes frit.
test("«Send en business case»: samme løfte på forsiden, ved Gevinstgennemgangen og på kontaktsiden", () => {
  const k = tekst(read("kontakt/index.html"));
  for (const side of ["index.html", "saadan-kan-jeg-hjaelpe/index.html"]) {
    const h = read(side);
    const kort = h.match(/<div class="card bc">[\s\S]*?<\/div><\/div>/);
    assert.ok(kort, side);
    assert.match(kort[0], /href="mailto:steven@bygmedai\.dk\?subject=Business%20case"/, side);
    assert.match(kort[0], /href="\/kontakt\/#business-case"/, side);
    for (const s of ["Send en business case. Få tre spørgsmål tilbage.", "nden for 48 timer på hverdage får I tre kritiske spørgsmål", "Jeg læser den selv, og den bliver ikke delt med andre."]) {
      assert.ok(tekst(kort[0]).includes(s), `${side}: ${s}`);
      assert.ok(k.includes(s), `kontakt: ${s}`);
    }
  }
  assert.match(read("kontakt/index.html"), /<section id="business-case"/);
});

test("Gevinstkæden: de fem spørgsmål kommer fra gevinstkaede.json, og arbejdsarket er en PDF på siden", () => {
  const g = JSON.parse(readFileSync(new URL("../src/_data/gevinstkaede.json", import.meta.url), "utf8"));
  const h = read("saadan-kan-jeg-hjaelpe/index.html");
  assert.equal(g.led.length, 5);
  for (const l of g.led) assert.ok(tekst(h).includes(l.spoergsmaal) && tekst(h).includes(l.tekst), l.spoergsmaal);
  assert.ok(h.includes(`href="${g.arbejdsark}"`), "linket til arbejdsarket");
  assert.equal(readFileSync(new URL(`../_site${g.arbejdsark}`, import.meta.url)).subarray(0, 5).toString(), "%PDF-");
});
