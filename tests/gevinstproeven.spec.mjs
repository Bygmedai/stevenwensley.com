// BYG-1507: Gevinstprøvens redskab i en rigtig browser, mod Sirius' acceptprøver (SIRIUS-AFGOERELSE-2026-12-06.md, afsnit H).
// Prøven bygger redskabet (apps/gevinstproeven/byg.mjs) og udgiver det med headerne fra _headers, som Cloudflare Pages gør.
// Den bruger ikke BASE_URL. Data er syntetiske (tests/gevinstproeven-data.mjs).
import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { start } from "./gevinstproeven-server.mjs";
import { gennemfoert, serie, hverdage, PERIODER } from "./gevinstproeven-data.mjs";
import { lavFil, filTekst, laesFil, kontrolsum } from "../apps/gevinstproeven/public/js/fil.mjs";
import { beregn } from "../apps/gevinstproeven/public/js/regn.mjs";
import { konklusionstekst } from "../apps/gevinstproeven/public/js/resultat.mjs";

const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none';";
let ud, server;

test.beforeAll(async () => {
  ud = mkdtempSync(join(tmpdir(), "gevinstproeven-spec-"));
  execFileSync(process.execPath, ["apps/gevinstproeven/byg.mjs", ud], { stdio: "pipe" });
  server = await start(ud);
});
test.afterAll(async () => { await server?.stop(); rmSync(ud, { recursive: true, force: true }); });

const fil = async (pr) => ({ name: "proeve.json", mimeType: "application/json", buffer: Buffer.from(filTekst(await lavFil(pr, "2026-03-02T10:00:00.000Z"))) });
// Åbn en prøve og se, at netop den er åbnet. Har browseren en anden udgave af samme prøve, spørger redskabet, om den skal
// erstattes; prøven svarer ja.
async function aabn(page, pr) {
  await page.goto(`${server.url}/#proeven`);
  const ja = (d) => d.accept();
  page.on("dialog", ja);
  await page.evaluate(() => { document.getElementById("besked").textContent = ""; });
  await page.locator("#aabn-fil-input").setInputFiles(await fil(pr));
  await expect(page.locator("#besked")).toContainText(`Prøven er åbnet: ${pr.payload.opgaver.length} registrerede opgaver`);
  page.off("dialog", ja);
}
async function hentFil(page) {
  await page.goto(`${server.url}/#proeven`);
  const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Gem prøvefil" }).click()]);
  return readFileSync(await d.path(), "utf8");
}
const sider = (pdf) => (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;

test("H · netværk: CSP'en er en rigtig header, kun egne filer hentes, og et netværkskald blokeres", async ({ page }) => {
  const forespurgt = [];
  page.on("request", (r) => forespurgt.push(r));
  const svar = await page.goto(`${server.url}/`);
  expect(svar.headers()["content-security-policy"]).toBe(CSP);
  expect(svar.headers()["x-content-type-options"]).toBe("nosniff");
  await aabn(page, gennemfoert());
  await page.goto(`${server.url}/#resultat`);
  await expect(page.locator(".rs-konklusion")).toBeVisible();
  await hentFil(page);
  for (const r of forespurgt) {
    const u = new URL(r.url());
    if (u.protocol === "blob:" || u.protocol === "data:") continue;
    expect(`${u.protocol}//${u.host}`, r.url()).toBe(server.url);
    expect(r.method(), r.url()).toBe("GET");
    expect(u.search, r.url()).toBe("");
    expect(r.postData(), r.url()).toBeNull();
  }
  expect(await page.evaluate(() => fetch("/").then(() => "sendt", () => "blokeret"))).toBe("blokeret");
});

test("hele forløbet fra opstart: afgrænsning, registrering, rettelse, delfil uden dobbelttælling og resultatside", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto(`${server.url}/`);
  await page.getByRole("button", { name: "Start en ny prøve" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Afgræns anvendelsen, før der måles");
  const udfyld = { myndighed: "Syntetisk Kommune (prøvedata)", "ansvarlig-navn": "Prøveperson Ansvarlig", "anvendelse-loesning": "Tale til tekst (syntetisk)", "anvendelse-arbejdsgang": "Samtaler med færdigt notat", "anvendelse-brugere": "Fem sagsbehandlere", opgaveenhed: "Én samtale med færdigt notat", udvaelgelse: "Alle samtaler i perioden", "perioder-uden-fra": PERIODER.uden.fra, "perioder-uden-til": PERIODER.uden.til, "perioder-med-fra": PERIODER.med.fra, "perioder-med-til": PERIODER.med.til, "perioder-indkoeringTil": PERIODER.indkoeringTil, "kvalitet-faerdig": "Godkendt af en kollega", "kvalitet-opdages": "Kollegakontrol", "kvalitet-fejl": "Faktuelle fejl", "forventet-tekst": "Fem minutter pr. samtale", "forventet-kilde-dokument": "Syntetisk budgetnotat", "forventet-kilde-dato": "2025-10-01", holdeOpMed: "Efterbehandling af notater" };
  for (const [id, v] of Object.entries(udfyld)) { await page.locator(`#f-${id}`).fill(v); await page.locator(`#f-${id}`).blur(); }
  await page.locator("#f-sammenligning").selectOption("before_after");
  await page.goto(`${server.url}/#registrering`);
  for (let i = 0; i < 5; i++) await page.getByRole("button", { name: "Tilføj en medarbejder" }).click();
  await expect(page.locator(".koder li")).toHaveCount(5);
  // To opgaver gennem formularen, kun med tastaturet efter hvert valg.
  const opgave = async (side, dato, m, t, tilstand) => {
    await page.locator("#o-side").selectOption(side);
    await page.locator("#o-dato").fill(dato);
    await page.locator("#o-medarbejder").selectOption(m);
    await page.locator("#o-udfoerelse").fill(t[0]);
    await page.locator("#o-kontrol").fill(t[1]);
    await page.locator("#o-genarbejde").fill(t[2]);
    await page.locator("#o-kontrolleret").selectOption("ja");
    await page.locator("#o-fejl").selectOption("nej");
    if (tilstand) await page.locator("#o-tilstand").selectOption(tilstand);
    await page.locator("#o-genarbejde").press("Enter");
    await expect(page.locator("#besked")).toContainText("Opgaven er gemt");
  };
  await opgave("uden", "2026-01-06", "A", ["16", "4", "0"]);
  await opgave("med", "2026-02-10", "B", ["6,5", "5", "0"], "succes");
  await expect(page.locator(".opgaver tbody tr")).toHaveCount(2);
  // En ugyldig opgave gemmes ikke og siger hvorfor.
  await page.locator("#o-side").selectOption("med");
  await page.locator("#o-dato").fill("2026-02-11");
  await page.locator("#o-tilstand").selectOption("fravalgt");
  await page.getByRole("button", { name: "Gem opgaven" }).click();
  await expect(page.getByRole("alert")).toContainText("Grunden skal vælges fra listen");
  await expect(page.locator(".opgaver tbody tr")).toHaveCount(2);
  // Ret en opgave.
  await page.getByRole("button", { name: /Ret opgaven fra 2026-01-06/ }).click();
  await page.locator("#o-udfoerelse").fill("17");
  await page.getByRole("button", { name: "Gem ændringen" }).click();
  await expect(page.locator(".opgaver tbody tr").filter({ hasText: "2026-01-06" })).toContainText("21");
  // Afgrænsningen er nu låst: en ændring skrives i prøven.
  await page.goto(`${server.url}/#afgraensning`);
  await expect(page.locator(".note").first()).toContainText("Afgrænsningen er låst");
  await page.locator("#f-andreAendringer").fill("Ny kollega i uge 2");
  await page.locator("#f-andreAendringer").blur();

  const gemt = await laesFil(await hentFil(page));
  expect(gemt.ok).toBe(true);
  const p = gemt.proeve.payload;
  expect(p.opgaver.length).toBe(2);
  expect(p.aendringer.map((a) => [a.felt, a.til])).toEqual([["andreAendringer", "Ny kollega i uge 2"]]);
  expect(p.opgaver.find((o) => o.side === "med").udfoerelse).toBe(6.5);

  // En medarbejders delfil af samme prøve med de mange registreringer. Lagt til to gange: ingen dobbelttælling.
  const del = structuredClone(gemt.proeve);
  del.payload.opgaver.push(...gennemfoert().payload.opgaver);
  const delfil = { name: "delfil.json", mimeType: "application/json", buffer: Buffer.from(filTekst(await lavFil(del, "2026-03-03T10:00:00.000Z"))) };
  await page.locator("#laeg-til-input").setInputFiles(delfil);
  await expect(page.locator("#besked")).toContainText(`${gennemfoert().payload.opgaver.length} opgaver er lagt til`);
  await page.locator("#laeg-til-input").setInputFiles(delfil);
  await expect(page.locator("#besked")).toContainText("0 opgaver er lagt til");

  const slut = await laesFil(await hentFil(page));
  expect(slut.proeve.payload.opgaver.length).toBe(2 + gennemfoert().payload.opgaver.length);
  await page.goto(`${server.url}/#resultat`);
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator(".rs-konklusion p").first()).toHaveText(konklusionstekst(beregn(slut.proeve.payload)));
  await expect(page.locator(".rs-id")).toContainText(`Metodeversion 1.1 · kontrolsum ${(await kontrolsum({ ...slut.proeve, schemaVersion: 1 })).slice(0, 16)}`);
  expect(sider(await page.pdf({ format: "A4", preferCSSPageSize: true }))).toBe(1);
});

test("H · eksport og genimport i browseren: samme data og samme beregning på siden", async ({ page }) => {
  await aabn(page, gennemfoert());
  await page.goto(`${server.url}/#resultat`);
  const foer = await page.locator("#resultatside .rs-tabel").innerText();
  const tekst = await hentFil(page);
  await page.getByRole("button", { name: "Luk prøven" }).click();
  await page.locator("#aabn-fil-input").setInputFiles({ name: "igen.json", mimeType: "application/json", buffer: Buffer.from(tekst) });
  await expect(page.locator("#besked")).toContainText("Prøven er åbnet");
  await page.goto(`${server.url}/#resultat`);
  expect(await page.locator("#resultatside .rs-tabel").innerText()).toBe(foer);
  expect((await laesFil(tekst)).proeve.payload).toEqual(gennemfoert().payload);
});

test("H · ændret kontrolsum, ukendt skemaversion og ugyldig fil afvises uden at overskrive den åbne prøve", async ({ page }) => {
  await aabn(page, gennemfoert());
  const antal = await page.locator(".fakta").innerText();
  const f = JSON.parse(filTekst(await lavFil(gennemfoert(), "2026-03-02T10:00:00.000Z")));
  f.payload.opgaver[0].kontrol = 0;
  for (const [tekst, forventet] of [[JSON.stringify(f), "Kontrolsummen passer ikke"], [JSON.stringify({ ...f, schemaVersion: 2 }), "skemaversion 2"], ["ikke en fil", "ikke gyldig JSON"]]) {
    await page.locator("#aabn-fil-input").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from(tekst) });
    await expect(page.getByRole("alert")).toContainText(forventet);
    expect(await page.locator(".fakta").innerText()).toBe(antal);
  }
  await page.locator("#laeg-til-input").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(f)) });
  await expect(page.getByRole("alert")).toContainText("Kontrolsummen passer ikke");
  expect(await page.locator(".fakta").innerText()).toBe(antal);
});

test("H · lokal lagring utilgængelig: tydelig besked, og fileksporten virker", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, "localStorage", { get() { throw new DOMException("Lageret er slået fra", "SecurityError"); } }));
  await page.goto(`${server.url}/`);
  await expect(page.locator("#lagerboks")).toContainText("Browserens lager virker ikke her");
  await aabn(page, gennemfoert());
  await expect(page.locator("#lagerstatus")).toContainText("Browserens lager virker ikke");
  const tekst = await hentFil(page);
  expect((await laesFil(tekst)).ok).toBe(true);
});

test("H · afbrudt net efter indlæsning: registrering, beregning og eksport virker", async ({ page, context }) => {
  await aabn(page, gennemfoert());
  await page.goto(`${server.url}/#registrering`);
  await context.setOffline(true);
  await page.locator("#o-side").selectOption("uden");
  await page.locator("#o-dato").fill("2026-01-07");
  await page.locator("#o-medarbejder").selectOption("C");
  for (const [id, v] of [["udfoerelse", "15"], ["kontrol", "4"], ["genarbejde", "0"]]) await page.locator(`#o-${id}`).fill(v);
  await page.getByRole("button", { name: "Gem opgaven" }).click();
  await expect(page.locator("#besked")).toContainText("41 uden AI");
  await page.evaluate(() => { location.hash = "#resultat"; });
  await expect(page.locator(".rs-konklusion")).toBeVisible();
  await page.evaluate(() => { location.hash = "#proeven"; });
  const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Gem prøvefil" }).click()]);
  expect((await laesFil(readFileSync(await d.path(), "utf8"))).proeve.payload.opgaver.length).toBe(gennemfoert().payload.opgaver.length + 1);
  await context.setOffline(false);
});

test("H · importeret HTML og scripttekst vises som tekst og køres aldrig", async ({ page }) => {
  let dialog = false;
  page.on("dialog", async (d) => { dialog = true; await d.dismiss(); });
  const pr = gennemfoert();
  const farlig = '<img src=x onerror="alert(1)"><script>alert(2)</script>';
  pr.payload.anvendelse.loesning = farlig;
  pr.payload.andreAendringer = "<b>fed</b> <svg onload=alert(3)>";
  await aabn(page, pr);
  await page.goto(`${server.url}/#resultat`);
  await expect(page.locator("#rs-titel")).toHaveText(farlig);
  await expect(page.locator("#resultatside")).toContainText("<b>fed</b> <svg onload=alert(3)>");
  expect(await page.locator("#resultatside img, #resultatside script, #resultatside svg, #resultatside b").count()).toBe(0);
  await page.goto(`${server.url}/#afgraensning`);
  await expect(page.locator("#f-anvendelse-loesning")).toHaveValue(farlig);
  expect(dialog).toBe(false);
});

test("H · print: resultatsiden er én læselig A4-side, også i den store udgave og under gulvet", async ({ page }) => {
  // Tekst i en realistisk længde (Harukis gennemgang af #146) og alle felter på resultatsiden fyldt til deres grænse.
  // Grænserne og 9 pt er Stevens valg 6/12 kl. 22.59 (Harukis kommentar på #146): 250, 350, 200 og 200 tegn.
  const tekst = (n) => "Sagsbehandlerne i jobcentret skrev notater efter hver samtale, og budgettet regnede med kortere tid. ".repeat(20).slice(0, n).trimEnd();
  const lang = (graenser) => (p) => {
    p.udgave = "stor";
    Object.assign(p.forventet, { tekst: tekst(graenser ? 250 : 230) });
    p.andreAendringer = tekst(graenser ? 350 : 330);
    p.frigjortTid.beskrivelse = tekst(200);
    p.gennemgang = { dato: "2026-03-10", afvigelser: tekst(200) };
    if (graenser) {
      p.anvendelse = { loesning: tekst(60), arbejdsgang: tekst(100), brugere: tekst(80) };
      p.myndighed = tekst(80); p.ansvarlig = { navn: tekst(80), rolle: tekst(80) };
      p.forventet.kilde.dokument = tekst(100); p.pris.afgraensning.organisation = tekst(60);
      p.aendringer = ["myndighed", "opgaveenhed", "andreAendringer", "holdeOpMed", "udvaelgelse"].map((felt, i) => ({ felt, fra: "", til: "x", tidspunkt: `2026-02-1${i}T09:00:00.000Z` }));
    }
  };
  for (const tilpas of [lang(false), lang(true), (p) => p, (p) => { p.udgave = "stor"; p.gennemgang = { dato: "2026-03-10", afvigelser: "Kontroltiden uden AI blev registreret fra uge 2. To medarbejdere registrerede genarbejde samlet for flere opgaver; de er rettet efter aftale." }; p.aendringer = [1, 2, 3].map((i) => ({ felt: "andreAendringer", fra: "", til: `Ændring ${i}`, tidspunkt: `2026-02-1${i}T09:00:00.000Z` })); p.andreAendringer = "En ny kollega begyndte i uge 2 med AI, og jobcentret flyttede to dage i februar."; }, (p) => { p.opgaver = p.opgaver.slice(0, 20); }]) {
    const pr = gennemfoert();
    tilpas(pr.payload);
    await aabn(page, pr);
    await page.goto(`${server.url}/#resultat`);
    await expect(page.locator("#resultatside")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.emulateMedia({ media: "print" });
    expect(await page.locator("#resultatside").isVisible()).toBe(true);
    expect(await page.locator(".top").isVisible()).toBe(false);
    expect(sider(await page.pdf({ format: "A4", preferCSSPageSize: true }))).toBe(1);
    // Brødteksten står i 9 pt (12 px) og går ikke længere ned (Sirius, A4; Stevens valg 6/12).
    expect(await page.locator("#resultatside").evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBe(12);
    // Regnereglen for prisen siger, hvad koden kræver (Harukis fund 3, 7/12).
    await expect(page.locator(".regler")).toContainText("samme beløbstype og momsgrundlag");
    // Læselig: ingen tekst under 6,5 punkt (mærkerne er de mindste).
    const mindst = await page.evaluate(() => Math.min(...[...document.querySelectorAll("#resultatside *")].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize))));
    expect(mindst).toBeGreaterThanOrEqual(8.6); // 6,5 pt = 8,67 px
    await page.emulateMedia({ media: "screen" });
  }
});

test("en slettet opgave kommer ikke igen med en delfil, og en tæller viser tegnene i et felt med grænse", async ({ page }) => {
  const pr = gennemfoert();
  await aabn(page, pr);
  await page.goto(`${server.url}/#registrering`);
  page.once("dialog", (d) => d.accept());
  await page.locator(".opgaver tbody tr").first().getByRole("button", { name: /^Slet opgaven/ }).click();
  await expect(page.locator("#besked")).toContainText("Opgaven er slettet");
  await page.goto(`${server.url}/#proeven`);
  await page.locator("#laeg-til-input").setInputFiles(await fil(pr));
  await expect(page.locator("#besked")).toContainText("0 opgaver er lagt til");
  await expect(page.locator("#besked")).toContainText("1 opgave er ikke lagt til, fordi den er slettet.");
  await expect(page.locator(".fakta")).toContainText(`${pr.payload.opgaver.length - 1} registrerede opgaver`);
  await page.goto(`${server.url}/#afgraensning`);
  await expect(page.locator("#f-anvendelse-loesning-t")).toHaveText(`${pr.payload.anvendelse.loesning.length} af 60 tegn`);
  await page.locator("#f-anvendelse-loesning").fill("Tale til tekst");
  await expect(page.locator("#f-anvendelse-loesning-t")).toHaveText("14 af 60 tegn");
  await expect(page.locator("#f-anvendelse-loesning")).toHaveAttribute("maxlength", "60");
});

test("tillæg til §11 · den ansvarlige ser de registreringer, en import fjerner, og kan sige nej", async ({ page }) => {
  const pr = gennemfoert();
  await aabn(page, pr);
  const del = structuredClone(pr);
  const [vaek] = del.payload.opgaver.splice(0, 1);
  del.payload.slettet = [...del.payload.slettet, vaek.id];
  const antal = `${pr.payload.opgaver.length} registrerede opgaver`;
  // Nej: intet ændres.
  let tekst = "";
  page.once("dialog", async (d) => { tekst = d.message(); await d.dismiss(); });
  await page.locator("#laeg-til-input").setInputFiles(await fil(del));
  await expect(page.locator("#besked")).toContainText("Intet er lagt til. Den åbne prøve er uændret.");
  expect(tekst).toContain("Den indkommende fil har slettet 1 registrering, som findes i den åbne prøve:");
  // Haruki 7/12, forslag 1: datoen som resten af redskabet («27. feb. 2026») og minuttallet med.
  const min = vaek.udfoerelse + vaek.kontrol + vaek.genarbejde;
  expect(tekst).toMatch(new RegExp(`· \\d{1,2}\\. [a-zæøå]+\\.? ${vaek.dato.slice(0, 4)}, ${vaek.side === "med" ? "med" : "uden"} AI, medarbejder ${vaek.medarbejder}, ${min.toLocaleString("da-DK")} min\\.`));
  expect(tekst).not.toContain(vaek.dato);
  await expect(page.locator(".fakta")).toContainText(antal);
  expect((await laesFil(await hentFil(page))).proeve.payload.opgaver.some((o) => o.id === vaek.id)).toBe(true);
  // Ja: registreringen fjernes.
  page.once("dialog", (d) => d.accept());
  await page.locator("#laeg-til-input").setInputFiles(await fil(del));
  await expect(page.locator(".fakta")).toContainText(`${pr.payload.opgaver.length - 1} registrerede opgaver`);
  expect((await laesFil(await hentFil(page))).proeve.payload.opgaver.some((o) => o.id === vaek.id)).toBe(false);
});

test("R3 · en sammenligningsgruppe i hver sin periode giver en tidsforskel uden afledte tal, og siden modsiger ikke sig selv", async ({ page }) => {
  const pr = gennemfoert();
  pr.payload.sammenligning = "comparison_group"; // januar og februar overlapper ikke
  await aabn(page, pr);
  await page.goto(`${server.url}/#resultat`);
  const rs = page.locator("#resultatside");
  await expect(rs.locator(".rs-konklusion")).toContainText("men sammenligningsgruppen er ikke målt i samme periode som gruppen med AI");
  await expect(rs).toContainText("Tidsforskel pr. opgave");
  await expect(rs).not.toContainText("Kapacitetsgevinst");
  await expect(rs).toContainText("Grupperne er målt i hver sin periode.");
  await expect(rs).not.toContainText("observeret mellem to grupper i samme periode");
  await expect(rs).toContainText("Ingen pris pr. frigjort time. Sammenligningsgruppen er ikke målt i samme periode");
});

test("A3 · en opgave uden for sin måleperiode bevares, udelades af beregningen og siges ved importen, ved prøven og på resultatsiden", async ({ page }) => {
  const pr = gennemfoert();
  pr.payload.opgaver[0].dato = "2026-02-10"; // en opgave uden AI dateret i perioden med AI
  await page.goto(`${server.url}/#proeven`);
  await page.locator("#aabn-fil-input").setInputFiles(await fil(pr));
  await expect(page.locator("#besked")).toContainText("1 registrering ligger uden for sin måleperiode. Den er bevaret, men udeladt af beregningen, og resultatsiden siger det.");
  await expect(page.locator(".fakta")).toContainText("1 uden for sin måleperiode og udeladt");
  await page.goto(`${server.url}/#resultat`);
  await expect(page.locator("#resultatside")).toContainText("Bemærk: 1 registrering ligger uden for sin måleperiode (uden AI 1, med AI 0). Den er bevaret i prøven, men udeladt af beregningen.");
  await expect(page.locator("#resultatside .rs-tabel")).toContainText("39 (39)");
  await page.goto(`${server.url}/#registrering`);
  await expect(page.locator(".opgaver tbody tr").filter({ hasText: "uden for perioden" })).toHaveCount(1);
});

test("S4 · en konflikt fra en delfil overskriver ikke den åbne prøve, og den ansvarlige kan vælge den indkommende", async ({ page }) => {
  const pr = gennemfoert();
  await aabn(page, pr);
  const del = structuredClone(pr);
  del.payload.opgaver[0] = { ...del.payload.opgaver[0], udfoerelse: 25, opdateret: "2027-01-01T00:00:00.000Z" };
  await page.locator("#laeg-til-input").setInputFiles(await fil(del));
  await expect(page.locator("#besked")).toContainText("1 opgave findes i begge filer med forskellige værdier. Den åbne prøves udgave er beholdt");
  const panel = page.locator("section[aria-labelledby=a-konflikter]");
  await expect(panel).toContainText("Den åbne: udførelse 16. Den indkommende: udførelse 25.");
  expect((await laesFil(await hentFil(page))).proeve.payload.opgaver[0].udfoerelse).toBe(16);
  await page.locator("#laeg-til-input").setInputFiles(await fil(del));
  await page.getByRole("button", { name: "Brug den indkommende" }).click();
  await expect(page.locator("#besked")).toContainText("Den indkommende udgave er brugt");
  await expect(panel).toHaveCount(0);
  expect((await laesFil(await hentFil(page))).proeve.payload.opgaver[0].udfoerelse).toBe(25);
});

test("valg 6 · den store udgave står som ikke underskrevet, og redskabet hævder ikke, at gennemgangen har fundet sted", async ({ page }) => {
  const pr = gennemfoert();
  pr.payload.udgave = "stor";
  await aabn(page, pr);
  await page.goto(`${server.url}/#resultat`);
  const g = page.locator(".rs-gennemgang");
  await expect(g).toContainText("Ikke underskrevet. Erklæringen gælder først, når Steven Wensley har skrevet under nedenfor.");
  await expect(g).toContainText("Erklæring til underskrift: «Jeg har gennemgået prøvens fremlagte måle- og beregningsgrundlag.");
});

test("tastatur, navne og telefon: alle felter har et navn, og ingen side ruller vandret ved 390 px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await aabn(page, gennemfoert());
  for (const r of ["proeven", "afgraensning", "registrering", "pris", "resultat"]) {
    await page.goto(`${server.url}/#${r}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), r).toBeLessThanOrEqual(390);
    const uden = await page.evaluate(() => [...document.querySelectorAll("input:not([type=file]),select,textarea,button")].filter((e) => !e.labels?.length && !e.getAttribute("aria-label") && !e.textContent.trim()).map((e) => e.id || e.outerHTML.slice(0, 60)));
    expect(uden, r).toEqual([]);
  }
  // Med tastaturet: spring til indhold, så fanerne.
  await page.goto(`${server.url}/#proeven`);
  await page.reload();
  await page.keyboard.press("Tab");
  await expect(page.locator(".skip")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator(".brand")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator(".faner a").first()).toBeFocused();
  // Et skift af trin flytter fokus til trinnets overskrift.
  await page.locator(".faner a", { hasText: "Resultat" }).press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
});
