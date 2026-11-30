// BYG-1408: det visuelle system «Blæk, papir og bronze» (Sirius' designnote v1.0, afsnit 3 og 7). Kræver et build (_site).
// Accept: fælles tokens, WCAG AA-kontrast, selvhostede skrifter, bevægelse kun i CSS og aldrig med reduced motion,
// ingen nye klientscripts, uændret CSP, AI-illustrationer mærket.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const SITE = "_site";
const read = (p) => readFileSync(join(SITE, p), "utf8");
const css = read("assets/css/tokens.css");
const html = readdirSync(SITE, { recursive: true }).filter((f) => f.endsWith(".html"));

const token = (navn) => { const m = css.match(new RegExp(`--${navn}:(#[0-9A-Fa-f]{6})`)); assert.ok(m, `--${navn} mangler`); return m[1]; };
const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const kontrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test("paletten er designnotens, og tekstparrene klarer WCAG AA (4,5:1)", () => {
  assert.equal(token("blaek").toUpperCase(), "#19212B");
  assert.equal(token("skifer").toUpperCase(), "#263544");
  assert.equal(token("papir").toUpperCase(), "#F5F1E8");
  assert.equal(token("sand").toUpperCase(), "#E8E1D4");
  assert.equal(token("bronze").toUpperCase(), "#AD8955");
  const acc = css.match(/\.sw\{--acc:(#[0-9A-Fa-f]{6})/)[1];
  const par = [
    ["tekst på papir", token("blaek"), token("papir")], ["tekst på sand", token("blaek"), token("sand")],
    ["dæmpet på papir", "#4A5260", token("papir")], ["dæmpet på sand", "#4A5260", token("sand")],
    ["accent på papir", acc, token("papir")], ["accent på sand", acc, token("sand")],
    ["papir på blæk", token("papir"), token("blaek")], ["dæmpet på blæk", "#A9B0BA", token("blaek")],
    ["lys bronze på blæk", "#C9A877", token("blaek")], ["bronze på blæk", token("bronze"), token("blaek")],
  ];
  for (const [navn, a, b] of par) assert.ok(kontrast(a, b) >= 4.5, `${navn}: ${kontrast(a, b).toFixed(2)}:1`);
  // Bronze på lys bund er kun pynt (streger, cirkler); som tekst ville den ikke klare AA.
  assert.ok(kontrast(token("bronze"), token("papir")) < 4.5);
});

test("skrifterne er selvhostede, serif-skriften forudindlæses, og intet hentes udefra", () => {
  for (const f of ["inter-latin-wght-normal.woff2", "source-serif-4-latin-600-normal.woff2", "source-serif-4-latin-ext-600-normal.woff2", "OFL-SourceSerif4.txt"]) assert.ok(existsSync(join(SITE, "assets/fonts", f)), f);
  assert.match(css, /font-family:"Source Serif 4";src:url\(\/assets\/fonts\/source-serif-4-latin-600-normal\.woff2\)/);
  for (const f of html) {
    const h = read(f);
    assert.doesNotMatch(h, /fonts\.googleapis|fonts\.gstatic|use\.typekit/, f);
    assert.match(h, /<link rel="preload" href="\/assets\/fonts\/source-serif-4-latin-600-normal\.woff2" as="font" type="font\/woff2" crossorigin>/, f);
  }
  assert.doesNotMatch(css, /@import|url\(https?:/);
});

test("bevægelse kun i CSS: korte overgange, ingen animationer, og intet bevæger sig med reduced motion", () => {
  for (const [, ms] of css.matchAll(/--t:(\d+)ms/g)) assert.ok(+ms >= 150 && +ms <= 220, `--t er ${ms} ms`);
  assert.doesNotMatch(css, /@keyframes|animation:(?!none)/);
  const rm = css.match(/@media \(prefers-reduced-motion: reduce\)\{([^]*?)\}\}/);
  assert.ok(rm, "reglen for reduced motion mangler");
  assert.match(rm[1], /transition:none!important/);
  assert.match(rm[1], /transform:none/);
});

test("ingen nye klientscripts og uændret CSP", () => {
  for (const f of html) assert.doesNotMatch(read(f).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, ""), /<script/i, f);
  assert.match(read("_headers"), /Content-Security-Policy: default-src 'self'; script-src 'self' https:\/\/static\.cloudflareinsights\.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self';/);
});

test("LEGO-billederne er væk fra siderne, og illustrationerne er mærket som lavet med AI", () => {
  for (const f of html) assert.doesNotMatch(read(f), /robotten-paa-talerstolen|hvem-holder-pennen(-800)?\.jpg|Legetøjsfigurer|legetøjsfigurer/, f);
  for (const [side, fil] of [["index.html", "hvem-holder-pennen.svg"], ["oplaeg/index.html", "oplaeg-talerstol.svg"]]) {
    const h = read(side);
    assert.match(h, new RegExp(`<img src="/assets/img/${fil.replace(".", "\\.")}"[^>]*width="1600" height="900"`), side);
    assert.match(h, /Illustration lavet med AI/, side);
    // Illustrationen er en SVG uden scripts eller eksterne referencer.
    const svg = read(`assets/img/${fil}`);
    assert.doesNotMatch(svg, /<script|href="http|xlink:href="http|<foreignObject/i, fil);
  }
});

test("fodens position er den fælles, ikke AI-sloganet alene", () => {
  for (const f of html) if (read(f).includes("<footer>")) assert.match(read(f), /Programledelse, PMO og AI-rådgivning\./, f);
  assert.doesNotMatch(readFileSync("scripts/og.mjs", "utf8"), /const FOD = "AI flytter magt\. Tag ledelsen\.";/);
});
