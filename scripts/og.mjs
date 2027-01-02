#!/usr/bin/env node
// Delebilleder (og:image) til alle sider, lavet ud fra sidernes egne overskrifter.
//
// Hvorfor: QA 19/11 2026 fandt, at delebillederne viste overskrifter fra før
// tekstrevisionen, og at reservebilledet havde det gamle design. Billederne
// laves nu her, og src/_data/og.json husker, hvilken overskrift hvert billede
// er lavet ud fra. tests/og.unit.mjs fejler, hvis en overskrift ændres uden
// at billedet laves om. Kør da: npm run og
//
// Scriptet bygger sitet, læser eyebrow og h1 fra hver side i _site, tegner
// billedet i Chromium (Playwright, som prøverne allerede bruger) og bygger
// igen, så layoutet peger på de nye filer. Det kører ikke i Cloudflare Pages'
// byg; billederne ligger i repoet som almindelige filer.
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";
import { createRequire } from "node:module";
// Hvilket foto af Steven hvert billede viser (Steven 7/12 2026: flere af studiefotoene, ikke det samme overalt).
const { delefoto, sidefoto } = createRequire(import.meta.url)("../src/_data/fotos.js");
// Et billede beholder det foto, det har. delefoto() tæller efter filernes rækkefølge, så en ny artikel flyttede før fotoet på alle dem efter den.
const FØR = JSON.parse(readFileSync("src/_data/og.json", "utf8")).sider;
const foto = (url) => sidefoto[url] || FØR[url]?.foto || delefoto(url);

const BRED = 1200, HØJ = 630;
const STANDARD_EYEBROW = "AI, magt og ledelse";
// BYG-1408 (Sirius' gennemgang af #132): foden siger sitets fælles position, ikke AI-sloganet alene.
const FOD = "Programledelse, PMO og AI-rådgivning";
// Fast liste: én fil pr. side i sitemap. Navnet følger adressen (se ogFil i tests/og.unit.mjs).
// Artiklerne (6/12 2026) og månedsbrevene (BYG-1216) står hver i sin fil i src/artikler/ og src/brev/; listen følger filerne, så en ny artikel eller et nyt brev får sit billede uden at rette her.
// BYG-1506: et kort med sin egen side (anker «/…») får sit billede, før det sættes til salg, så salgsdagen er ét flag.
const PRODUKTER = JSON.parse(readFileSync("src/_data/ydelser.json", "utf8")).kort.filter((k) => (k.anker || "").startsWith("/")).map((k) => k.anker);
const SIDER = ["/", "/programledelse/", "/saadan-kan-jeg-hjaelpe/", "/oplaeg/", "/spoergsmaal/", "/om-mig/", "/kontakt/", "/privatliv/", "/analyser/", "/analyser/41-millioner-paa-forskud/", "/analyser/gevinsten-staar-i-budgettet/", ...artikler(), ...PRODUKTER];
function artikler() {
  return ["src/artikler", "src/brev"].flatMap((d) => readdirSync(d).filter((f) => f.endsWith(".njk")).map((f) => readFileSync(`${d}/${f}`, "utf8").match(/^permalink:\s*(\S+)/m)[1])).sort();
}
export const ogFil = (url) => `/assets/img/og-${url === "/" ? "forside" : url.replace(/^\/|\/$/g, "").replace(/\//g, "-")}.jpg`;

// En blød bindestreg (&shy;) er et knækpunkt på telefonen, ikke en del af overskriften.
const tekst = (s) => s.replace(/<[^>]+>/g, "").replace(/&shy;|\u00ad/g, "").replace(/\s+/g, " ").trim();
const html = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

// «ogLinje» i en sides front matter: en ekstra linje under overskriften. Den skal stå ordret på siden (prøves i tests/og.unit.mjs).
const linjer = {};
for (const f of readdirSync("src", { recursive: true })) {
  if (!f.endsWith(".njk")) continue;
  const fm = readFileSync(`src/${f}`, "utf8").match(/^---\n([\s\S]*?)\n---/);
  const perma = fm && fm[1].match(/^permalink:\s*(\S+)/m);
  const linje = fm && fm[1].match(/^ogLinje:\s*"(.*)"$/m);
  if (perma && linje) linjer[perma[1]] = linje[1];
}

function læs(url) {
  const h = readFileSync(`_site${url}index.html`, "utf8");
  const helt = h.match(/<div class="hero">([\s\S]*?)<\/h1>/)[0];
  const eyebrow = helt.match(/<span class="eyebrow">([\s\S]*?)<\/span>/);
  return { overskrift: tekst(helt.match(/<h1>([\s\S]*?)<\/h1>/)[1]), eyebrow: eyebrow ? tekst(eyebrow[1]) : STANDARD_EYEBROW, linje: linjer[url] || null };
}

// Som data-adresser: siden sættes med setContent, og Chromium henter ikke en fil:-adresse derfra, hverken til et billede eller en skrift.
const font = (f) => `data:font/woff2;base64,${readFileSync(resolve("src/assets/fonts", f)).toString("base64")}`;
const billede = (f) => `data:image/${f.endsWith(".webp") ? "webp" : "jpeg"};base64,${readFileSync(resolve("src/assets/img", f)).toString("base64")}`;
const side = ({ overskrift, eyebrow, linje, foto }) => `<!doctype html><html lang="da"><head><meta charset="utf-8"><style>
@font-face{font-family:Inter;src:url(${font("inter-latin-wght-normal.woff2")}) format("woff2");font-weight:100 900}
@font-face{font-family:Inter;src:url(${font("inter-latin-ext-wght-normal.woff2")}) format("woff2");font-weight:100 900;unicode-range:U+0100-024F}
@font-face{font-family:"Source Serif 4";src:url(${font("source-serif-4-latin-600-normal.woff2")}) format("woff2");font-weight:600}
@font-face{font-family:"Source Serif 4";src:url(${font("source-serif-4-latin-ext-600-normal.woff2")}) format("woff2");font-weight:600;unicode-range:U+0100-02AF}
*{box-sizing:border-box;margin:0}
body{width:${BRED}px;height:${HØJ}px;background:#F5F1E8;color:#19212B;font-family:Inter,sans-serif;font-feature-settings:"cv11","ss01";display:flex;border-left:14px solid #19212B}
.tekst{flex:1;min-width:0;padding:64px 64px 56px 80px;display:flex;flex-direction:column}
.foto{width:380px;height:${HØJ}px;flex:none;object-fit:cover;object-position:50% 20%;display:block}
.top{display:flex;justify-content:space-between;align-items:center;gap:40px}
.brand{font-family:"Source Serif 4",serif;font-weight:600;font-size:32px;letter-spacing:-.01em}.brand b{font-weight:600;color:#76592D}
.eb{font-size:17px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:#76592D;line-height:1.35}
.midt{flex:1;display:flex;flex-direction:column;justify-content:center;gap:22px}
h1{font-family:"Source Serif 4",serif;font-weight:600;letter-spacing:-.018em;line-height:1.06}
.linje{font-size:26px;line-height:1.3;color:#4A5260;font-weight:500}
.fod{display:flex;justify-content:space-between;gap:24px;border-top:3px solid #AD8955;padding-top:22px;font-size:20px;color:#4A5260}
</style></head><body>
<div class="tekst">
<div class="top"><div class="brand">Steven <b>Wensley</b></div></div>
<div class="midt"><div class="eb">${html(eyebrow)}</div><h1 id="h">${html(overskrift)}</h1>${linje ? `<p class="linje">${html(linje)}</p>` : ""}</div>
<div class="fod"><span>${FOD}</span><span>stevenwensley.com</span></div>
</div>
<img class="foto" src="${billede(foto)}" alt="">
</body></html>`;

// Første byg uden nøglefilskontrollen: nye sider har endnu ikke deres billede.
// Med VIS_UDKAST=1, så produktsider, der endnu ikke er til salg, også bygges og kan læses (src/_data/udkast.js).
execSync("node -e \"require('fs').rmSync('_site',{recursive:true,force:true})\" && npx @11ty/eleventy --quiet", { stdio: "inherit", env: { ...process.env, VIS_UDKAST: "1" } });
const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: BRED, height: HØJ }, deviceScaleFactor: 1 });
const manifest = { _kommentar: "Lavet af scripts/og.mjs (npm run og). Hver side har sit eget delebillede; «overskrift», «eyebrow» og «linje» er de tekster, billedet er lavet ud fra, «foto» er fotoet af Steven (src/_data/fotos.js), og «sha256» er billedfilens fingeraftryk. tests/og.unit.mjs holder dem op mod siderne. Ret ikke i hånden.", reserve: null, sider: {} };

// Retning A (godkendt af Steven 25/12 2026): forsidens delebillede har samme mørke blækflade, skarpe typografi og fritlagte,
// varme monokrome portræt som den nye hero. Teksterne er de samme som før (eyebrow og h1 fra siden).
const forside = ({ overskrift, eyebrow }) => `<!doctype html><html lang="da"><head><meta charset="utf-8"><style>
@font-face{font-family:Inter;src:url(${font("inter-latin-wght-normal.woff2")}) format("woff2");font-weight:100 900}
@font-face{font-family:Inter;src:url(${font("inter-latin-ext-wght-normal.woff2")}) format("woff2");font-weight:100 900;unicode-range:U+0100-024F}
@font-face{font-family:"Source Serif 4";src:url(${font("source-serif-4-latin-600-normal.woff2")}) format("woff2");font-weight:600}
@font-face{font-family:"Source Serif 4";src:url(${font("source-serif-4-latin-ext-600-normal.woff2")}) format("woff2");font-weight:600;unicode-range:U+0100-02AF}
*{box-sizing:border-box;margin:0}
body{width:${BRED}px;height:${HØJ}px;background:#11171F;color:#F5F1E8;font-family:Inter,sans-serif;font-feature-settings:"cv11","ss01";position:relative;overflow:hidden;border-left:10px solid #C9A877}
.glo{position:absolute;right:-40px;top:60px;width:620px;height:620px;background:radial-gradient(circle,rgba(201,168,119,.24),rgba(201,168,119,.06) 45%,transparent 68%)}
.tekst{position:absolute;left:80px;top:0;bottom:0;width:660px;display:flex;flex-direction:column;padding:56px 0 48px}
.brand{font-family:"Source Serif 4",serif;font-weight:600;font-size:30px;letter-spacing:-.01em}.brand b{font-weight:600;color:#C9A877}
.midt{flex:1;display:flex;flex-direction:column;justify-content:center;gap:22px;padding-top:6px}
.eb{display:flex;align-items:center;gap:14px;font-size:16px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:#C9A877}
.eb::before{content:"";width:36px;height:1px;background:#C9A877}
.kaempe{font-family:"Source Serif 4",serif;font-weight:600;font-size:92px;line-height:.92;letter-spacing:-.035em;color:#F5F1E8}
.linje{display:flex;align-items:center;gap:14px;width:520px}
.linje .x{font-family:"Source Serif 4",serif;font-size:34px;color:#C9A877;line-height:1}
.linje .s{flex:1;height:1px;background:#C9A877}
.linje .p{width:64px;height:18px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 88 30'%3E%3Cpath d='M2 22 24 11l8 0 0 14-8 1z' fill='%23C9A877'/%3E%3Cpath d='M34 10h40q12 1 12 7.500t-12 7.500H34z' fill='%23C9A877'/%3E%3Cpath d='M3 22l17-2.500' stroke='%2311171F' stroke-width='1.400'/%3E%3Ccircle cx='22' cy='19' r='1.800' fill='%2311171F'/%3E%3C/svg%3E") center/contain no-repeat}
h1{font-family:"Source Serif 4",serif;font-weight:600;font-size:34px;line-height:1.12;letter-spacing:-.015em;color:#F5F1E8;max-width:20ch}
.fod{display:flex;justify-content:space-between;position:relative;z-index:2;background:#11171F;border-top:1px solid rgba(201,168,119,.38);padding-top:18px;font-size:19px;color:#C9C3B6}
.pt{position:absolute;right:48px;bottom:0;width:392px}
.pt img{display:block;width:100%;height:auto;-webkit-mask-image:linear-gradient(90deg,transparent,#000 9%,#000 91%,transparent);mask-image:linear-gradient(90deg,transparent,#000 9%,#000 91%,transparent)}
</style></head><body>
<div class="glo"></div>
<div class="tekst">
<div class="brand">Steven <b>Wensley</b></div>
<div class="midt"><div class="eb">${html(eyebrow)}</div><div class="kaempe">Hvem skriver<br>under?</div>
<div class="linje"><span class="x">×</span><span class="s"></span><span class="p"></span></div>
<h1>${html(overskrift)}</h1></div>
<div class="fod"><span>${FOD}</span><span>stevenwensley.com</span></div>
</div>
<div class="pt"><img src="${billede("steven-skjorte-redaktionel-960.webp")}" alt=""></div>
</body></html>`;

async function tegn(data, fil) {
  if (fil === "/assets/img/og-forside.jpg") {
    await p.setContent(forside(data), { waitUntil: "load" });
    await p.evaluate(() => document.fonts.ready);
    await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
    const buf = await p.screenshot({ type: "jpeg", quality: 88 });
    writeFileSync("src" + fil, buf);
    return { fil, ...data, foto: "steven-skjorte-redaktionel-960.webp", sha256: createHash("sha256").update(buf).digest("hex") };
  }
  await p.setContent(side(data), { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  // Største skriftstørrelse, hvor overskriften kan stå på højst tre linjer.
  await p.evaluate((harLinje) => {
    const h = document.getElementById("h");
    for (let s = harLinje ? 64 : 80; s >= 40; s -= 2) {
      h.style.fontSize = s + "px";
      if (h.getBoundingClientRect().height <= s * 1.06 * (harLinje ? 2 : 3) + 2 && document.querySelector(".tekst").scrollHeight <= innerHeight) break;
    }
  }, !!data.linje);
  const buf = await p.screenshot({ type: "jpeg", quality: 88 });
  // Et produkts billede ligger i src/produkter/ og kopieres kun med ud, når siden bygges (eleventy.config.js, BYG-1506).
  writeFileSync(PRODUKTER.some((u) => ogFil(u) === fil) ? `src/produkter/${fil.split("/").pop()}` : `src${fil}`, buf);
  return { fil, ...data, sha256: createHash("sha256").update(buf).digest("hex") };
}

for (const url of SIDER) {
  manifest.sider[url] = await tegn({ ...læs(url), foto: foto(url) }, ogFil(url));
  console.log("OG:", url, "→", manifest.sider[url].fil);
}
// Reservebilledet (404 og den gamle adresse /og-image.png): forsidens tekst.
manifest.reserve = await tegn({ ...læs("/"), foto: foto("/") }, "/assets/img/og.jpg");
await browser.close();
writeFileSync("src/_data/og.json", JSON.stringify(manifest, null, 2) + "\n");
execSync("node scripts/build-publish.mjs", { stdio: "inherit" });
