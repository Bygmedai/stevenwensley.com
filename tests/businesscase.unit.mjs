// «Regn baglæns fra beløbet» (/businesscase/, udkast 23/12 2026). Kræver et build (_site) af det, der ligger i repoet.
// Siden er et udkast: den findes ikke i main-bygget, og intet peger på den. På en preview kan den ses, mærket som udkast.
// Den er Gevinstkæden stillet baglæns og må ikke blive en model ved siden af: siden linker til de fem spørgsmål.
// Regneren er sidens eneste script. Det bygges kun sammen med siden, kalder ikke nettet og gemmer intet, og eksemplets svar
// står i siden fra bygget, så den kan læses uden JavaScript. Main-bygget er stadig uden scripts.
// Svaret slutter med grunden («Det holder ikke, fordi …») og kan kopieres: tiden, kontrollen, ejeren og stoppet.
// Den ene prøve bygger en kopi af sitet som preview i en midlertidig mappe (samme greb som tests/gevinstproeven.unit.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync, mkdtempSync, cpSync, symlinkSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import vm from "node:vm";

const KILDE = "src/_includes/businesscase-regner.js";
const R = createRequire(import.meta.url)(resolve(KILDE));
const tekst = (h) => h.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");

test("main-bygget: siden findes ikke, står ikke i sitemap, og intet peger på den", () => {
  assert.ok(!existsSync("_site/businesscase"), "siden eller dens script er bygget uden for en preview");
  assert.ok(!readdirSync("_site", { recursive: true }).some((f) => /regner/.test(f)), "regnerens script ligger ikke i main-bygget");
  assert.doesNotMatch(readFileSync("_site/sitemap.xml", "utf8"), /businesscase/);
  for (const f of readdirSync("_site", { recursive: true }).filter((f) => f.endsWith(".html"))) {
    assert.doesNotMatch(readFileSync(join("_site", f), "utf8"), /href="\/businesscase\/"/, f);
  }
});

test("preview: siden er mærket som udkast, peger på Gevinstkæden, og eksemplets svar er regnerens", () => {
  const rod = mkdtempSync(join(tmpdir(), "businesscase-preview-"));
  try {
    for (const f of ["src", "scripts", "apps", "functions", "eleventy.config.js", "package.json", "CNAME", "BingSiteAuth.xml", "favicon.ico", "apple-touch-icon.png"]) if (existsSync(f)) cpSync(f, join(rod, f), { recursive: true });
    symlinkSync(resolve("node_modules"), join(rod, "node_modules"));
    const rent = Object.fromEntries(Object.entries(process.env).filter(([k]) => !["CF_PAGES_BRANCH", "VIS_UDKAST"].includes(k)));
    execFileSync(process.execPath, ["scripts/build-publish.mjs"], { cwd: rod, env: { ...rent, CF_PAGES_BRANCH: "claude/businesscase" }, stdio: "pipe" });
    const h = readFileSync(join(rod, "_site/businesscase/index.html"), "utf8");
    assert.match(h, /<div class="udkast-m" role="note">/);
    assert.match(h, /<meta name="robots" content="noindex, nofollow">/);
    assert.doesNotMatch(readFileSync(join(rod, "_site/sitemap.xml"), "utf8"), /businesscase/);
    assert.match(h, /<h1>Regn baglæns fra beløbet\.<\/h1>/);
    const t = tekst(h);
    // Seks korte trin, og vejen til Gevinstkædens fem spørgsmål står over dem.
    assert.equal((h.match(/<ol class="kun" role="list">([\s\S]*?)<\/ol>/)[1].match(/<li>/g) || []).length, 6);
    assert.match(h, /<a href="\/saadan-kan-jeg-hjaelpe\/#gevinstgennemgang">Gevinstkædens fem spørgsmål<\/a>/);
    // Eksemplets svar står i siden fra bygget og er det, regneren selv ville skrive: felterne og svaret kan ikke sige hver sit.
    const ud = R.tekster(R.regn(R.STANDARD));
    for (const [id, v] of [["regn-hoved", ud.hoved], ["regn-under", ud.under], ["regn-kontrol-t", ud.kontrol], ["regn-dom", ud.dom], ["regn-forklaring", ud.forklaring]]) {
      assert.ok(h.includes(`id="${id}">${v}</p>`), `${id}: ${v}`);
    }
    // De to spørgsmål står som valg, og eksemplets valg er regnerens: fordelt på flere afdelinger, og intet stop aftalt.
    assert.match(h, /<label for="regn-ejer">Hvem afleverer tiden\?<\/label><select id="regn-ejer">/);
    assert.match(h, /<label for="regn-stop">Hvornår stopper I\?<\/label><select id="regn-stop">/);
    for (const [id, v] of [["regn-ejer", R.STANDARD.ejer], ["regn-stop", R.STANDARD.stop]]) {
      const valg = h.match(new RegExp(`<select id="${id}">([\\s\\S]*?)</select>`))[1];
      assert.deepEqual([...valg.matchAll(/<option value="([a-z]+)" selected>/g)].map((m) => m[1]), [v], id);
    }
    // Knappen til at kopiere svaret er skjult, til scriptet har set, at browseren kan.
    assert.match(h, /<button class="btn sm ghost" id="regn-kopi" type="button" hidden>Kopiér svaret<\/button>/);
    for (const [id, v] of [["regn-gevinst", "4"], ["regn-sager", "25.000"], ["regn-idag", "8"], ["regn-kontrol", "3"], ["regn-timer", "1.200"], ["regn-pris", ""]]) {
      assert.match(h, new RegExp(`<input id="${id}" type="text" inputmode="decimal" autocomplete="off" value="${v.replace(".", "\\.")}">`), id);
    }
    assert.match(h, /<div class="regn-f" id="regn-pris-f" hidden>/);
    for (const s of ["25.000 leverandørfakturaer", "fire årsværk", "11,5 minutter pr. sag", "Med 3 minutters kontrol skal den spare 14,5 minutter pr. sag.", "Kontrollen alene er 1.250 timer om året. Det er mere end ét årsværk.", "Det holder ikke, fordi tiden ikke findes, ingen afleverer tiden, og I ikke har aftalt, hvornår I stopper.", "En sag tager 8 minutter i dag. Ingen løsning kan frigøre 11,5.", "fordelt på alle afdelinger", "Et regnestykke, ikke en måling.", "Tallene bliver i jeres browser: intet gemmes, og intet sendes."]) assert.ok(t.includes(s), s);
    // Ét script, hentet fra sitet selv, og ingen kode i siden (CSP'en i src/_headers tillader ikke andet). Scriptet er kildefilen uændret.
    const scripts = [...h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].filter((m) => !/application\/ld\+json/.test(m[1]));
    assert.equal(scripts.length, 1);
    assert.equal(scripts[0][1].trim(), 'src="/businesscase/regner.js" defer');
    assert.equal(scripts[0][2], "");
    assert.doesNotMatch(h, /\son[a-z]+="/);
    assert.equal(readFileSync(join(rod, "_site/businesscase/regner.js"), "utf8").trim(), readFileSync(KILDE, "utf8").trim());
    // Resten af previewet er stadig uden scripts.
    for (const side of ["index.html", "saadan-kan-jeg-hjaelpe/index.html", "kontakt/index.html"]) {
      assert.doesNotMatch(readFileSync(join(rod, "_site", side), "utf8").replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, ""), /<script/i, side);
    }
    // Siden lover ikke, at metoden er prøvet, og den nævner ingen priser.
    assert.ok(t.includes("Ingen organisation har prøvet den endnu."));
    assert.doesNotMatch(t, /\d\s*(kr\.|kroner)/);
    // Én knap til sidst: det gratis tilbud fra /kontakt/.
    const slut = h.slice(h.indexOf('<section id="kontakt"'), h.indexOf("</main>"));
    assert.equal((slut.match(/class="btn[ "]/g) || []).length, 1);
    assert.match(slut, /<a class="btn ghost" href="mailto:[^"]+\?subject=Business%20case">/);
    // Siden kan bruges på fem minutter: under 500 ord i alt, og under 350 uden for regneren. Udkastmærket er ikke talt med.
    const side = h.slice(h.indexOf('<div class="hero">'), h.indexOf("</main>"));
    // Talt som læseren ser siden: af et valgfelt tælles kun det valgte.
    const ord = (x) => tekst(x.replace(/<option value="[a-z]+">[^<]*<\/option>/g, "")).trim().split(" ").length;
    assert.ok(ord(side) < 500, `${ord(side)} ord`);
    const uden = side.slice(0, side.indexOf('<div class="regn">')) + side.slice(side.indexOf('<p class="micro">Et regnestykke, ikke en måling.'));
    assert.notEqual(uden, side);
    assert.ok(ord(uden) < 350, `${ord(uden)} ord uden for regneren`);
    // På previewet peger Gevinstkæden på siden, så sammenhængen kan ses.
    assert.match(readFileSync(join(rod, "_site/saadan-kan-jeg-hjaelpe/index.html"), "utf8"), /<a href="\/businesscase\/">/);
  } finally {
    rmSync(rod, { recursive: true, force: true });
  }
});

test("regneren: regnestykket holder, og hvert udfald siger det rigtige", () => {
  // 4 årsværk à 1.200 timer på 25.000 sager er 11,52 minutter pr. sag; med 3 minutters kontrol 14,52. Kontrollen er 1.250 timer.
  const r = R.regn(R.STANDARD);
  assert.equal(r.kraevet, (4 * 1200 * 60) / 25000);
  assert.equal(r.medKontrol, r.kraevet + 3);
  assert.equal(r.kontrolTimer, 1250);
  assert.equal(r.udfald, "umuligt");
  const med = (o) => R.regn({ ...R.STANDARD, ...o });
  assert.equal(med({ idag: "" }).udfald, "maal");
  assert.equal(med({ idag: "13" }).udfald, "kontrol");
  assert.equal(med({ idag: "11,52", kontrol: "" }).udfald, "ingen");
  assert.equal(med({ idag: "20" }).udfald, "kan");
  // Svaret slutter med grunden. De hårde grunde (tiden, kontrollen) giver «holder ikke»; mangler kun ejer eller stop, er det «endnu».
  const svar = (o) => R.tekster(med(o));
  assert.equal(svar({}).dom, "Det holder ikke, fordi tiden ikke findes, ingen afleverer tiden, og I ikke har aftalt, hvornår I stopper.");
  assert.equal(svar({}).forklaring, "En sag tager 8 minutter i dag. Ingen løsning kan frigøre 11,5.\nFordelt på flere afdelinger bliver minutterne ikke til en stilling af sig selv.\nSkriv en dato og et tal ned, før I begynder.");
  assert.equal(svar({ idag: "", ejer: "en", stop: "aftalt" }).dom, "Det holder ikke endnu, fordi tiden i dag ikke er målt.");
  assert.equal(svar({ idag: "13", ejer: "en", stop: "aftalt" }).dom, "Det holder ikke, fordi kontrollen spiser gevinsten.");
  assert.equal(svar({ idag: "13", ejer: "en", stop: "aftalt" }).forklaring, "Der er 1,5 minutter tilbage til en medarbejder pr. sag, og kontrollen tager 3.");
  assert.equal(svar({ idag: "11,52", kontrol: "", ejer: "en", stop: "aftalt" }).dom, "Det holder ikke, fordi ingen medarbejder må røre en eneste sag.");
  assert.equal(svar({ idag: "20", ejer: "flere", stop: "aftalt" }).dom, "Det holder ikke endnu, fordi ingen afleverer tiden.");
  assert.equal(svar({ idag: "20", ejer: "ingen", stop: "aftalt" }).forklaring, "Ingen leder har sagt ja til at aflevere tiden.");
  assert.equal(svar({ idag: "20", ejer: "en", stop: "ikke" }).dom, "Det holder ikke endnu, fordi I ikke har aftalt, hvornår I stopper.");
  assert.equal(svar({ idag: "20", ejer: "", stop: "" }).dom, "Det holder ikke endnu, fordi ingen afleverer tiden, og I ikke har aftalt, hvornår I stopper.");
  assert.equal(svar({ idag: "20", ejer: "en", stop: "aftalt" }).dom, "Det kan holde. Nu kan det prøves.");
  // Det, der kopieres, er regnestykket på én linje, svaret, grundene og hvor det er regnet.
  assert.equal(svar({ ejer: "en", stop: "aftalt" }).svar, "4 årsværk på 25.000 sager om året er 11,5 minutter pr. sag, 14,5 med kontrol.\nDet holder ikke, fordi tiden ikke findes.\nEn sag tager 8 minutter i dag. Ingen løsning kan frigøre 11,5.\nRegnet på stevenwensley.com/businesscase/");
  assert.equal(R.tekster(med({ gevinst: "" })).svar, "");
  assert.equal(R.tekster(med({ idag: "20", ejer: "en", stop: "aftalt" })).forklaring, "Sætningen, der skal prøves: «En sag tager højst 8,5 minutter af en medarbejders tid, kontrollen medregnet. I dag tager den 20.» Løsningen skal fjerne 58 % af arbejdet med hver sag.");
  assert.equal(R.tekster(med({ kontrol: "1" })).kontrol, "Med 1 minuts kontrol skal den spare 12,5 minutter pr. sag. Kontrollen alene er 417 timer om året.");
  // Kroner regnes om til årsværk med læserens egen pris; uden pris regnes der ikke.
  const kr = R.regn({ gevinst: "2.200.000", enhed: "kr", pris: "550.000", timer: "1.200", sager: "25.000", idag: "8", kontrol: "3" });
  assert.equal(kr.aarsvaerk, 4);
  assert.equal(kr.kraevet, r.kraevet);
  assert.match(R.tekster(kr).under, /før 2\.200\.000 kr\. er hentet hjem\. Det svarer til 4 årsværk\.$/);
  assert.match(R.tekster(kr).svar, /^2\.200\.000 kr\. om året \(4 årsværk\) på 25\.000 sager er 11,5 minutter pr\. sag, 14,5 med kontrol\.\n/);
  assert.equal(R.tekster(R.regn({ gevinst: "2.200.000", enhed: "kr", pris: "", timer: "1.200", sager: "25.000" })).dom, "Skriv, hvad et årsværk koster.");
  for (const o of [{ gevinst: "" }, { gevinst: "0" }, { sager: "abc" }, { sager: "-5" }, { timer: "0" }]) assert.equal(med(o).udfald, "mangler", JSON.stringify(o));
  // Tal læses, som en dansk læser skriver dem.
  assert.deepEqual(["25.000", "2 200 000", "11,5", "1.5", "1.250,5", "", "abc", "-3", "1e3"].map(R.tal), [25000, 2200000, 11.5, 1.5, 1250.5, null, null, null, null]);
});

test("regneren: kalder ikke nettet, gemmer intet og skriver kun tekst", () => {
  const kode = readFileSync(KILDE, "utf8").replace(/^\s*\/\/.*$/gm, "");
  assert.doesNotMatch(kode, /fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|localStorage|sessionStorage|indexedDB|cookie|location|navigator(?!\.clipboard)|innerHTML|outerHTML|insertAdjacent|document\.write|eval|Function\(|import\s*\(|src\s*=|href\s*=/);
  // Udklipsholderen er den eneste vej ud af siden, og kun som skrivning, når læseren trykker.
  assert.deepEqual(kode.match(/navigator\.clipboard|clipboard\.[a-zA-Z]+|udklip\.[a-zA-Z]+/g), ["navigator.clipboard", "udklip.writeText"]);
  // Nunjucks læser filen ved bygget: ingen skabelontegn i koden.
  assert.doesNotMatch(readFileSync(KILDE, "utf8"), /\{\{|\{%|\{#/);
  // Kørt mod en side af løse felter: svaret følger felterne, og prisfeltet vises kun, når der regnes i kroner.
  const ids = ["regn-gevinst", "regn-enhed", "regn-pris", "regn-timer", "regn-sager", "regn-idag", "regn-kontrol", "regn-ejer", "regn-stop", "regn-kopi", "regn-ud", "regn-hoved", "regn-under", "regn-kontrol-t", "regn-dom", "regn-forklaring", "regn-pris-f", "regn-uden-js"];
  const el = Object.fromEntries(ids.map((id) => [id, { value: "", hidden: false, textContent: "", attr: {}, lyt: [], addEventListener(t, f) { this.lyt.push(f); }, setAttribute(k, v) { this.attr[k] = v; } }]));
  Object.assign(el["regn-gevinst"], { value: "4" }); Object.assign(el["regn-enhed"], { value: "aarsvaerk" }); Object.assign(el["regn-timer"], { value: "1.200" });
  Object.assign(el["regn-sager"], { value: "25.000" }); Object.assign(el["regn-idag"], { value: "8" }); Object.assign(el["regn-kontrol"], { value: "3" });
  Object.assign(el["regn-ejer"], { value: "flere" }); Object.assign(el["regn-stop"], { value: "ikke" });
  el["regn-pris-f"].hidden = true; el["regn-kopi"].hidden = true;
  const klip = [];
  const window = { document: { getElementById: (id) => el[id] || null }, navigator: { clipboard: { writeText: (x) => { klip.push(x); return { then: (f) => f() }; } } } };
  vm.runInNewContext(readFileSync(KILDE, "utf8"), { window });
  assert.equal(el["regn-dom"].textContent, "Det holder ikke, fordi tiden ikke findes, ingen afleverer tiden, og I ikke har aftalt, hvornår I stopper.");
  // Knappen vises, når browseren kan kopiere, og lægger netop det viste svar på udklipsholderen.
  assert.equal(el["regn-kopi"].hidden, false);
  el["regn-kopi"].lyt[0]();
  assert.deepEqual(klip, [R.tekster(R.regn(R.STANDARD)).svar]);
  assert.equal(el["regn-kopi"].textContent, "Kopieret");
  assert.equal(el["regn-ud"].attr["data-udfald"], "umuligt");
  assert.equal(el["regn-uden-js"].hidden, true);
  assert.equal(el["regn-pris-f"].hidden, true);
  el["regn-idag"].value = "20"; el["regn-idag"].lyt[0]();
  assert.equal(el["regn-kopi"].textContent, "Kopiér svaret");
  assert.equal(el["regn-dom"].textContent, "Det holder ikke endnu, fordi ingen afleverer tiden, og I ikke har aftalt, hvornår I stopper.");
  el["regn-ejer"].value = "en"; el["regn-ejer"].lyt[0](); el["regn-stop"].value = "aftalt"; el["regn-stop"].lyt[0]();
  assert.equal(el["regn-dom"].textContent, "Det kan holde. Nu kan det prøves.");
  el["regn-enhed"].value = "kr"; el["regn-enhed"].lyt[0]();
  assert.equal(el["regn-pris-f"].hidden, false);
  assert.equal(el["regn-hoved"].textContent, "Sæt tal i felterne");
  assert.equal(el["regn-under"].hidden, true);
  assert.equal(el["regn-kopi"].hidden, true);
  // Uden udklipsholder (ældre browser, eller en side uden https) bliver knappen aldrig vist.
  const el2 = Object.fromEntries(ids.map((id) => [id, { ...el[id], lyt: [], attr: {} }]));
  el2["regn-enhed"].value = "aarsvaerk"; el2["regn-kopi"].hidden = true;
  vm.runInNewContext(readFileSync(KILDE, "utf8"), { window: { document: { getElementById: (id) => el2[id] || null } } });
  assert.equal(el2["regn-kopi"].hidden, true);
  assert.equal(el2["regn-kopi"].lyt.length, 0);
});
