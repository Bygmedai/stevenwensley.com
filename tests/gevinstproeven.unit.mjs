// BYG-1506: Gevinstprøvens produktside. Kræver et build (_site) af det, der ligger i repoet.
// Så længe kortet «gevinstproeven» i src/_data/ydelser.json ikke er til salg, findes siden ikke i main-bygget,
// og intet peger på den. På en preview kan den ses, mærket som udkast. Når kortet sættes til salg, står siden i
// sitemap, og priserne står ordret ens på siden, i hylden og i de strukturerede data.
// To af prøverne bygger en kopi af sitet i en midlertidig mappe: en som preview og en med kortet til salg.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync, mkdtempSync, cpSync, symlinkSync, writeFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { visUdkast } = require("../src/_data/udkast.js");
const ydelser = JSON.parse(readFileSync("src/_data/ydelser.json", "utf8"));
const o = JSON.parse(readFileSync("src/_data/overblikket.json", "utf8"));
const kort = ydelser.kort.find((k) => k.id === "gevinstproeven");
const tekst = (h) => h.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");
const sider = (site) => readdirSync(site, { recursive: true }).filter((f) => f.endsWith(".html"));
const ld = (h) => [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

// Sætningen om økonomiske gevinster følger maaltOekonomi (tekst v1, Sirius' afgørelse G 6/12).
const oekonomi = (m) => m === 0 ? "Ingen offentlig opgørelse af en økonomisk gevinst er fundet i de gennemgåede kilder." : `${m} har opgjort en økonomisk gevinst.`;

// Byg en kopi af sitet med et ændret kort, evt. ændrede tal fra overblikket, og et givet miljø. Kopien deler node_modules med repoet.
function byg(navn, { tilSalg, env, overblik }) {
  const rod = mkdtempSync(join(tmpdir(), `gevinstproeven-${navn}-`));
  // apps/ er med, så redskabets prøver (BYG-1507) også kører i kopien.
  for (const f of ["src", "scripts", "tests", "apps", "functions", "eleventy.config.js", "package.json", "CNAME", "BingSiteAuth.xml", "favicon.ico", "apple-touch-icon.png"]) if (existsSync(f)) cpSync(f, join(rod, f), { recursive: true });
  symlinkSync(resolve("node_modules"), join(rod, "node_modules"));
  const p = join(rod, "src/_data/ydelser.json");
  const d = JSON.parse(readFileSync(p, "utf8"));
  d.kort.find((k) => k.id === "gevinstproeven").tilSalg = tilSalg;
  writeFileSync(p, JSON.stringify(d, null, 2));
  if (overblik) {
    const q = join(rod, "src/_data/overblikket.json");
    writeFileSync(q, JSON.stringify({ ...JSON.parse(readFileSync(q, "utf8")), ...overblik }, null, 2));
  }
  const rent = Object.fromEntries(Object.entries(process.env).filter(([k]) => !["CF_PAGES_BRANCH", "VIS_UDKAST"].includes(k)));
  // Samme byg som CI og Cloudflare: Eleventy og kontrollen af nøglefilerne.
  execFileSync(process.execPath, ["scripts/build-publish.mjs"], { cwd: rod, env: { ...rent, ...env }, stdio: "pipe" });
  return { rod, site: join(rod, "_site"), env: { ...rent, ...env }, ryd: () => rmSync(rod, { recursive: true, force: true }) };
}

test("udkast vises kun på previews: aldrig på main, aldrig uden at være bedt om det", () => {
  assert.equal(visUdkast({ CF_PAGES_BRANCH: "main" }), false);
  assert.equal(visUdkast({ CF_PAGES_BRANCH: "main", VIS_UDKAST: "1" }), false);
  assert.equal(visUdkast({ CF_PAGES_BRANCH: "vilde/byg-1506-gevinstproeven-side" }), true);
  assert.equal(visUdkast({}), false);
  assert.equal(visUdkast({ VIS_UDKAST: "1" }), true);
});

test("kortet har de to priser, Steven sagde ja til 6/12, og en side, det peger på", () => {
  assert.deepEqual(kort.priser.map((p) => [p.navn, p.pris, p.fra, p.tekst]), [
    ["Gevinstprøven", 15000, false, "Gevinstprøven: 15.000 kr. ekskl. moms"],
    ["Gevinstprøven med gennemgang", 35000, false, "Gevinstprøven med gennemgang: 35.000 kr. ekskl. moms"],
  ]);
  for (const p of kort.priser) assert.ok(p.indhold, `${p.navn}: hvad prisen dækker`);
  assert.equal(kort.anker, "/gevinstproeven/");
});

test("main-bygget: siden findes, når kortet er til salg, og ellers findes den ikke, og intet peger på den", () => {
  // Prøven springer ikke over: den fejler i begge retninger (CLAUDE.md i bygmedai-11ty, § 13).
  const site = "_site";
  const findes = existsSync(join(site, "gevinstproeven/index.html"));
  assert.equal(findes, kort.tilSalg === true, findes ? "siden er bygget, men kortet er ikke til salg" : "kortet er til salg, men siden mangler");
  if (kort.tilSalg) return;
  assert.doesNotMatch(readFileSync(join(site, "sitemap.xml"), "utf8"), /gevinstproeven/);
  // Haruki 6/12: heller ikke delebilledet eller nogen anden fil må kunne hentes, før kortet er til salg.
  assert.deepEqual(readdirSync(site, { recursive: true }).filter((f) => /gevinstpr/i.test(f)), [], "filer med produktets navn i bygget");
  for (const f of sider(site)) {
    const h = readFileSync(join(site, f), "utf8");
    assert.doesNotMatch(h, /href="[^"]*\/gevinstproeven\//, `${f} peger på siden`);
    assert.ok(!tekst(h).includes("Gevinstprøven"), `${f} nævner Gevinstprøven`);
    assert.ok(!JSON.stringify(ld(h)).includes("Gevinstprøven"), `${f}: de strukturerede data nævner Gevinstprøven`);
  }
});

test("preview: siden kan ses, mærket som udkast, med noindex, uden for sitemap, og intet peger på den", () => {
  const { site, ryd } = byg("preview", { tilSalg: false, env: { CF_PAGES_BRANCH: "vilde/byg-1506-gevinstproeven-side" } });
  try {
    const h = readFileSync(join(site, "gevinstproeven/index.html"), "utf8");
    assert.match(h, /<div class="udkast-m" role="note">/);
    assert.match(h, /<meta name="robots" content="noindex, nofollow">/);
    assert.match(h, /<h1>Mål, hvad jeres AI faktisk giver\.<\/h1>/);
    assert.ok(existsSync(join(site, "assets/img/og-gevinstproeven.jpg")), "previewet har sidens delebillede");
    // Tallene står med dato og kommer fra overblikket.json.
    const t = tekst(h);
    assert.ok(t.includes(`Af ${o.myndigheder} myndigheder i AI-overblikket har ${o.forventet} skrevet en forventet gevinst fra AI ind i egne dokumenter, ${o.forventetOekonomi} af dem økonomisk.`), "tallene");
    assert.ok(t.includes(`${o.maalt} ${o.maalt === 1 ? "myndighed har" : "har"} målt effekten mod et før-tal eller et mål. ${oekonomi(o.maaltOekonomi)}`), "de målte");
    assert.ok(t.includes(`aflæst ${o.aflaest}`), "datoen");
    for (const p of kort.priser) assert.ok(t.includes(p.tekst), p.tekst);
    assert.doesNotMatch(readFileSync(join(site, "sitemap.xml"), "utf8"), /gevinstproeven/);
    for (const f of sider(site).filter((f) => !f.startsWith("gevinstproeven"))) {
      const a = readFileSync(join(site, f), "utf8");
      assert.doesNotMatch(a, /href="[^"]*\/gevinstproeven\//, `${f} peger på siden`);
      assert.ok(!JSON.stringify(ld(a)).includes("Gevinstprøven"), `${f}: de strukturerede data`);
    }
  } finally { ryd(); }
});

test("sætningen om økonomiske gevinster følger maaltOekonomi og står aldrig fast", () => {
  // Byg med det modsatte af det, data siger nu, så begge grene er prøvet, uanset hvad overblikket viser.
  const m = o.maaltOekonomi === 0 ? 2 : 0;
  const { site, ryd } = byg("oekonomi", { tilSalg: false, env: { CF_PAGES_BRANCH: "vilde/byg-1506-gevinstproeven-side" }, overblik: { maaltOekonomi: m } });
  try {
    const t = tekst(readFileSync(join(site, "gevinstproeven/index.html"), "utf8"));
    assert.ok(t.includes(oekonomi(m)), oekonomi(m));
    assert.ok(!t.includes(oekonomi(o.maaltOekonomi)), `den anden gren står stadig: ${oekonomi(o.maaltOekonomi)}`);
  } finally { ryd(); }
});

test("modprøve med kortet til salg: siden står i sitemap uden udkastmærke, og priserne står ordret ens på siden, i hylden og i de strukturerede data", () => {
  const { site, ryd } = byg("til-salg", { tilSalg: true, env: { CF_PAGES_BRANCH: "main" } });
  try {
    const h = readFileSync(join(site, "gevinstproeven/index.html"), "utf8");
    assert.doesNotMatch(h, /udkast-m|name="robots"/);
    assert.match(h, /<link rel="canonical" href="https:\/\/stevenwensley\.com\/gevinstproeven\/">/);
    assert.match(h, /<meta property="og:image" content="https:\/\/stevenwensley\.com\/assets\/img\/og-gevinstproeven\.jpg">/);
    assert.ok(existsSync(join(site, "assets/img/og-gevinstproeven.jpg")), "delebilledet er med, når kortet er til salg");
    assert.match(readFileSync(join(site, "sitemap.xml"), "utf8"), /<loc>https:\/\/stevenwensley\.com\/gevinstproeven\/<\/loc>/);
    const r = readFileSync(join(site, "saadan-kan-jeg-hjaelpe/index.html"), "utf8");
    assert.match(r, /<h4><a href="\/gevinstproeven\/">Gevinstprøven<\/a><\/h4>/, "hylden linker til siden");
    const tilbud = ld(r).find((x) => x["@type"] === "ProfessionalService").hasOfferCatalog.itemListElement;
    for (const p of kort.priser) {
      assert.ok(tekst(h).includes(p.tekst), `siden: ${p.tekst}`);
      assert.ok(tekst(r).includes(p.tekst), `hylden: ${p.tekst}`);
      const t = tilbud.find((x) => x.itemOffered.name === p.navn);
      assert.ok(t, `de strukturerede data: ${p.navn}`);
      assert.equal(t.priceSpecification.price, p.pris, p.navn);
      assert.ok(p.tekst.includes(p.pris.toLocaleString("da-DK")), `${p.navn}: tallet i teksten og i de strukturerede data er det samme`);
    }
  } finally { ryd(); }
});

// Haruki 6/12 (#142): den dag Steven siger ja til salg, skal ét flag være hele ændringen. Prøven sætter kortet til salg i en kopi,
// bygger som main og kører alle de andre enhedsprøver mod det byg. Fejler en af dem, mangler noget, før salget kan ske.
test("salgsdagen er ét flag: med kortet til salg består hele prøvesuiten", () => {
  const { rod, env, ryd } = byg("hele-suiten", { tilSalg: true, env: { CF_PAGES_BRANCH: "main" } });
  try {
    const filer = readdirSync(join(rod, "tests")).filter((f) => f.endsWith(".unit.mjs") && f !== "gevinstproeven.unit.mjs").map((f) => join("tests", f));
    let ud = "";
    // En selvstændig kørsel: uden NODE_TEST_CONTEXT sender den indre kørsel sine resultater til den ydre i stedet for at skrive dem ud.
    const selv = Object.fromEntries(Object.entries(env).filter(([k]) => k !== "NODE_TEST_CONTEXT"));
    try { ud = execFileSync(process.execPath, ["--test", "--test-reporter=tap", ...filer], { cwd: rod, env: selv, stdio: "pipe", encoding: "utf8" }); }
    catch (e) { ud = `${e.stdout || ""}${e.stderr || ""}`; }
    const fejl = [...ud.matchAll(/^not ok \d+ - (.+)$/gm)].map((m) => m[1]);
    assert.deepEqual(fejl, [], `prøver, der fejler med kortet til salg:\n${fejl.join("\n")}`);
    assert.match(ud, /^# fail 0$/m);
  } finally { ryd(); }
});
