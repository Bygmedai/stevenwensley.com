#!/usr/bin/env node
// Laver arbejdsarket «Min gevinstkæde» (én A4-side) som PDF i src/assets/filer/. Køres i hånden, når src/_data/gevinstkaede.json ændres:
//   node scripts/arbejdsark.mjs
// Spørgsmålene er de samme som på /saadan-kan-jeg-hjaelpe/. Skrifterne er sitets egne og indlejres i filen.
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const rod = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const g = JSON.parse(readFileSync(`${rod}/src/_data/gevinstkaede.json`, "utf8"));
const font = (f) => `url(data:font/woff2;base64,${readFileSync(`${rod}/src/assets/fonts/${f}`).toString("base64")}) format("woff2")`;
const linjer = (n) => '<div class="l"></div>'.repeat(n);
const led = g.led.map((l, i) => `<section><h2>${i + 1}. ${l.spoergsmaal}</h2><p>${l.ark}</p>${l.kryds.length ? `<p class="k">${l.kryds.map((k) => `<span><i></i>${k}</span>`).join("")}</p>` : ""}${linjer(2)}</section>`).join("");

const html = `<!doctype html><html lang="da"><head><meta charset="utf-8"><title>Min gevinstkæde · arbejdsark fra Steven Wensley</title><style>
@font-face{font-family:Inter;src:${font("inter-latin-wght-normal.woff2")};font-weight:100 900}
@font-face{font-family:Serif4;src:${font("source-serif-4-latin-600-normal.woff2")};font-weight:600}
@page{size:A4;margin:14mm 18mm}
*{box-sizing:border-box}body{margin:0;font:400 10pt/1.4 Inter;color:#19212B}
h1{font:600 25pt/1.1 Serif4;margin:0 0 2mm}.ind{margin:0 0 5mm;padding-bottom:4mm;border-bottom:.5mm solid #AD8955;color:#4A5260}
section{margin:0 0 4.2mm;break-inside:avoid}h2{font:600 11.5pt/1.3 Inter;margin:0}p{margin:.5mm 0 0;color:#4A5260}
.k span{display:inline-block;margin:1mm 8mm 0 0;color:#19212B}.k i{display:inline-block;width:3.4mm;height:3.4mm;border:.3mm solid #19212B;margin-right:2mm;vertical-align:-.5mm}
.l{height:7.6mm;border-bottom:.25mm solid #9A9484}
footer{border-top:.5mm solid #AD8955;padding-top:3mm;font-size:9pt;color:#4A5260}footer a{color:#76592D}
</style></head><body><h1>Min gevinstkæde</h1>
<p class="ind">Vælg én opgave, hvor I bruger AI eller regner med at gøre det. Svar på de fem spørgsmål. Et tomt felt er også et svar: Det er dér, I skal begynde.</p>
<section><h2>Opgaven</h2><p>Hvad er opgaven, og hvor lang tid bruger I på den i dag?</p>${linjer(2)}</section>
${led}
<section><h2>Det gør jeg som det første</h2><p>Skriv også en dato.</p>${linjer(1)}</section>
<footer>Steven Wensley · Har I en business case for AI, så send den. Du får tre spørgsmål tilbage, gratis: <a href="https://stevenwensley.com/kontakt/#business-case">stevenwensley.com/kontakt</a></footer>
</body></html>`;

const ud = `${rod}/src${g.arbejdsark}`;
mkdirSync(dirname(ud), { recursive: true });
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const side = await browser.newPage();
await side.setContent(html, { waitUntil: "load" });
await side.evaluate(() => document.fonts.ready);
await side.pdf({ path: ud, preferCSSPageSize: true, printBackground: true, tagged: true });
await browser.close();
console.log(`Skrev ${ud}`);
