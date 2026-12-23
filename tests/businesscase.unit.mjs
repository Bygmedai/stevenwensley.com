// «Regn baglæns fra beløbet» (/businesscase/, udkast 23/12 2026). Kræver et build (_site) af det, der ligger i repoet.
// Siden er et udkast: den findes ikke i main-bygget, og intet peger på den. På en preview kan den ses, mærket som udkast.
// Den er Gevinstkæden stillet baglæns og må ikke blive en model ved siden af: spørgsmålene står ordret som i gevinstkaede.json.
// Den ene prøve bygger en kopi af sitet som preview i en midlertidig mappe (samme greb som tests/gevinstproeven.unit.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync, mkdtempSync, cpSync, symlinkSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";

const kaede = JSON.parse(readFileSync("src/_data/gevinstkaede.json", "utf8"));
const tekst = (h) => h.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");

test("main-bygget: siden findes ikke, står ikke i sitemap, og intet peger på den", () => {
  assert.ok(!existsSync("_site/businesscase"), "siden er bygget uden for en preview");
  assert.doesNotMatch(readFileSync("_site/sitemap.xml", "utf8"), /businesscase/);
  for (const f of readdirSync("_site", { recursive: true }).filter((f) => f.endsWith(".html"))) {
    assert.doesNotMatch(readFileSync(join("_site", f), "utf8"), /href="\/businesscase\/"/, f);
  }
});

test("preview: siden er mærket som udkast, følger Gevinstkæden ordret, og regnestykket holder", () => {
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
    // Seks trin, og hvert af Gevinstkædens fem spørgsmål står ordret ved sit trin.
    assert.equal((h.match(/<ol class="kun" role="list">([\s\S]*?)<\/ol>/)[1].match(/<li>/g) || []).length, 6);
    for (const l of kaede.led) assert.ok(t.includes(`Gevinstkæden: «${l.spoergsmaal}»`), l.spoergsmaal);
    // Regneeksemplet: 4 årsværk à 1.200 timer på 25.000 fakturaer er godt 11 minutter pr. faktura; med 3 minutters kontrol skal løsningen spare 14.
    const minutter = (4 * 1200 * 60) / 25000;
    assert.ok(minutter > 11 && minutter < 12, `${minutter} minutter`);
    assert.equal(Math.floor(minutter) + 3, 14);
    for (const s of ["25.000 leverandørfakturaer", "fire årsværk", "godt 11 minutter", "tre minutter", "spare 14", "Et regnestykke, ikke en måling.", "1.200 timers arbejde"]) assert.ok(t.includes(s), s);
    // Siden lover ikke, at metoden er prøvet, og den nævner ingen priser.
    assert.ok(t.includes("Ingen organisation har prøvet den endnu."));
    assert.doesNotMatch(t, /\bkr\.|kroner/);
    // Vejen til Steven: det gratis tilbud fra /kontakt/, Gevinstgennemgangen og kontaktknappen.
    assert.match(h, /href="mailto:[^"]+\?subject=Business%20case"/);
    assert.match(h, /href="\/saadan-kan-jeg-hjaelpe\/#gevinstgennemgang"/);
    assert.match(h, /<a class="btn" href="\/kontakt\/">Tal med mig<\/a>/);
    // På previewet peger Gevinstkæden på siden, så sammenhængen kan ses.
    assert.match(readFileSync(join(rod, "_site/saadan-kan-jeg-hjaelpe/index.html"), "utf8"), /<a href="\/businesscase\/">/);
  } finally {
    rmSync(rod, { recursive: true, force: true });
  }
});
