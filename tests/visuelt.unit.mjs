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

// Retning A (godkendt af Steven 25/12 2026): forsidens hero ligger på den dybe blækflade #11171F. Papir og dæmpet papir skal klare AA på den.
// Den lyse dør (02) har papir som bund, så dæmpet tekst (--mut) er kun tilladt dér.
test("Retning A: papir på den mørke blækflade består AA, og fladen sættes kun på forsidens .us", () => {
  const css = readFileSync("src/assets/css/tokens.css", "utf8");
  assert.match(css, /--nat:#11171F;/);
  assert.match(css, /\.us:not\(\.us-2\)\{background:var\(--nat\);color:var\(--papir\)\}/);
  const nat = "#11171F";
  assert.ok(kontrast(token("papir"), nat) >= 4.5, `papir på blækfladen: ${kontrast(token("papir"), nat).toFixed(2)}:1`);
  assert.ok(kontrast("#C9C3B6", nat) >= 4.5, `dæmpet papir på blækfladen: ${kontrast("#C9C3B6", nat).toFixed(2)}:1`);
  const mut = [...css.matchAll(/\.us[^{}]*\{[^}]*color:var\(--mut\)[^}]*\}/g)].map((m) => m[0]);
  assert.deepEqual(mut.filter((r) => !r.startsWith(".us .doere .dor-p ")), [], "dæmpet tekst (--mut) står på den mørke flade");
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

test("LEGO-billederne er væk fra siderne, og forsiden og /oplaeg/ har hvert sit AI-billede", () => {
  for (const f of html) assert.doesNotMatch(read(f), /robotten-paa-talerstolen|hvem-holder-pennen(-800)?\.jpg|Legetøjsfigurer|legetøjsfigurer/, f);
  // Steven 7/12 2026: fotorealistiske AI-billeder. Forsiden og /oplaeg/ har hvert sit, i to bredder.
  for (const [side, navn] of [["index.html", "pennen"], ["oplaeg/index.html", "salen"]]) {
    const h = read(side);
    assert.match(h, new RegExp(`<img src="/assets/img/ai/${navn}-1600\\.webp" srcset="/assets/img/ai/${navn}-800\\.webp 800w, /assets/img/ai/${navn}-1600\\.webp 1600w"[^>]*width="1600" height="900"`), side);
  }
});

// Steven 7/12 2026: AI-billeder mærkes som hos skiftr, med én linje i foden, ikke ved hvert billede.
test("AI-billeder mærkes kun i foden, på hver side med en fod, og aldrig ved billedet", () => {
  for (const f of html) {
    const h = read(f);
    if (h.includes("<footer>")) assert.match(h, /<p class="ai-note">Nogle billeder på sitet er lavet med AI\.<\/p><\/div><\/footer>/, f);
    assert.doesNotMatch(h, /Illustration lavet med AI/, f);
  }
});

test("hvert AI-billede står i en figur, har alt-tekst og findes i begge bredder", () => {
  let antal = 0;
  for (const f of html) {
    const h = read(f);
    for (const m of h.matchAll(/<figure[^>]*>(?:(?!<\/figure>)[\s\S])*?<img src="\/assets\/img\/ai\/([a-z0-9-]+)-1600\.webp"([^>]*)>(?:(?!<\/figure>)[\s\S])*?<\/figure>/g)) {
      antal++;
      assert.match(m[2], /alt="[^"]{20,}"/, `${f}: ${m[1]} mangler alt-tekst`);
      for (const w of [800, 1600]) assert.ok(existsSync(`_site/assets/img/ai/${m[1]}-${w}.webp`), `${m[1]}-${w}.webp`);
    }
    // Intet AI-billede uden for en figur.
    const alle = (h.match(/<img src="\/assets\/img\/ai\//g) || []).length;
    const iFigur = [...h.matchAll(/<figure[^>]*>(?:(?!<\/figure>)[\s\S])*?<img src="\/assets\/img\/ai\//g)].length;
    assert.equal(alle, iFigur, `${f}: AI-billede uden figur`);
  }
  // Forsiden, /oplaeg/ og de ti artikler.
  assert.ok(antal >= 12, `kun ${antal} AI-billeder fundet`);
});

test("Steven vises kun på rigtige fotos: ingen AI-billede bærer hans navn i alt-teksten", () => {
  for (const f of html) for (const m of read(f).matchAll(/<img src="\/assets\/img\/ai\/[^"]+"[^>]*alt="([^"]*)"/g)) assert.doesNotMatch(m[1], /Steven|Wensley/, f);
});

test("fodens position er den fælles, ikke AI-sloganet alene", () => {
  for (const f of html) if (read(f).includes("<footer>")) assert.match(read(f), /Programledelse, PMO og AI-rådgivning\./, f);
  assert.doesNotMatch(readFileSync("scripts/og.mjs", "utf8"), /const FOD = "AI flytter magt\. Tag ledelsen\.";/);
});

// Steven 7/12 2026: «du må gerne indsætte rigtige billeder af mig». Fotos af Steven bor uden for /ai/, og alt-teksten navngiver ham.
test("rigtige fotos af Steven: om mig, kontakt, oplæg, analyser, artikler, spørgsmål, programledelse, rådgivning og hver artikel", () => {
  const forventet = { "om-mig/index.html": ["steven-roede-briller-redaktionel-960.webp", "steven-armene-over-kors-redaktionel-960.webp"], "kontakt/index.html": ["steven-griner-redaktionel-960.webp"], "oplaeg/index.html": ["steven-griner-redaktionel-960.webp"],
    "analyser/index.html": ["steven-eftertaenksom-redaktionel-960.webp"], "artikler/index.html": ["steven-armene-over-kors-redaktionel-960.webp"], "spoergsmaal/index.html": ["steven-ler-redaktionel-960.webp"],
    "programledelse/index.html": ["steven-staaende-redaktionel-960.webp"], "saadan-kan-jeg-hjaelpe/index.html": ["steven-haenderne-i-siden-redaktionel-960.webp"],
    "analyser/gevinsten-staar-i-budgettet/index.html": [], "analyser/41-millioner-paa-forskud/index.html": [] };
  // Hver artikel har bylinen med foto øverst og forfatterboksen nederst (Steven 7/12 kl. 13.03: den menneskelige vinkel skal stå tydeligt).
  // Hovederne skifter (Steven 7/12 kl. 16.44: «ikke kun det ene der bruges hele tiden»): to forskellige i samme artikel, og alle bruges.
  const hoveder = (f) => [...read(f).matchAll(/<img src="\/assets\/img\/(steven-hoved[a-z-]*-192\.webp)"/g)].map((m) => m[1]);
  const brugte = new Set();
  for (const f of html) if (f.startsWith("artikler/") && f !== "artikler/index.html") {
    const h = hoveder(f);
    assert.equal(h.length, 2, `${f}: byline og forfatterboks`);
    assert.notEqual(h[0], h[1], `${f}: byline og forfatterboks viser samme foto`);
    forventet[f] = h;
    h.forEach((x) => brugte.add(x));
  }
  for (const f of ["analyser/gevinsten-staar-i-budgettet/index.html", "analyser/41-millioner-paa-forskud/index.html", "brev/2026-12/index.html"]) {
    const h = hoveder(f);
    assert.equal(h.length, 1, `${f}: byline`);
    forventet[f] = h;
  }
  assert.ok(brugte.size >= 4, `artiklerne bruger kun ${brugte.size} forskellige hoveder`);
  assert.ok(Object.keys(forventet).length >= 19, "færre sider end ventet");
  for (const [side, filer] of Object.entries(forventet)) {
    const h = read(side);
    for (const fil of filer) {
      const m = h.match(new RegExp(`<img src="/assets/img/${fil.replace(".", "\\.")}"[^>]*alt="([^"]*)"`));
      assert.ok(m, `${side}: ${fil}`);
      assert.match(m[1], /^Steven Wensley/, `${side}: ${fil}`);
      assert.ok(existsSync(`_site/assets/img/${fil}`), fil);
    }
  }
});
