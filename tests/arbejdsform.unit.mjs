// BYG-1407: arbejdsformen i fire trin pr. dør (src/_data/arbejdsform.json). Kræver et build (_site).
// Accept (Sirius' designnote v1.0, afsnit 5 og 7): hvert trin har handling og leverance; ingen opfundne varigheder;
// AI-forløbet kan ende med stop. Forventningerne læses af data, så en ny ordlyd ikke kræver en ny prøve.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const SITE = "_site";
const read = (p) => readFileSync(join(SITE, p), "utf8");
const data = JSON.parse(readFileSync("src/_data/arbejdsform.json", "utf8"));
const udfyldt = (v) => typeof v === "string" && v.trim().length > 0;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const sporHtml = (h, id) => { const m = h.match(new RegExp(`<div class="spor[^"]*" id="arbejdsform-${id}">([\\s\\S]*?)</ol>([\\s\\S]*?)</div>`)); return m && m[1] + "</ol>" + m[2]; };
const trinPaaSiden = (blok) => [...blok.matchAll(/<li><strong>([^<]+)<\/strong><p>([\s\S]*?)<\/p><p class="lev"><span>I står med<\/span> ([\s\S]*?)<\/p><\/li>/g)].map((m) => [m[1], m[2], m[3]]);
const VARIGHED = /\b(\d+|en|et|to|tre|fire|fem|seks|syv|otte|ni|ti|tolv)\s+(minut(ter)?|time[r]?|dag(e)?|uge[r]?|måned(er)?|år)\b/gi;

test("to spor, programledelse først, hver med fire trin med navn, handling og leverance", () => {
  assert.deepEqual(data.spor.map((s) => s.id), ["programledelse", "ai"]);
  for (const s of data.spor) {
    assert.ok(udfyldt(s.navn) && udfyldt(s.url), s.id);
    assert.equal(s.trin.length, 4, `${s.id}: fire trin`);
    for (const t of s.trin) for (const f of ["navn", "handling", "leverance"]) assert.ok(udfyldt(t[f]), `${s.id}/${t.navn}: ${f} mangler`);
  }
});

test("ingen opfundne varigheder: kun den første samtale på 30 minutter, som sitet allerede tilbyder", () => {
  const fundet = [];
  for (const s of data.spor) for (const t of s.trin) for (const f of ["navn", "handling", "leverance"]) for (const m of t[f].matchAll(VARIGHED)) fundet.push(`${s.id}/${t.navn}: ${m[0]}`);
  assert.deepEqual(fundet, ["ai/Afklar problemet: 30 minutter"]);
  assert.match(read("index.html"), /Første samtale: 30 minutter\. Gratis\./);
});

test("AI-forløbet kan ende med stop", () => {
  const sidste = data.spor.find((s) => s.id === "ai").trin.at(-1);
  assert.match(sidste.navn, /stop/i);
  assert.match(sidste.leverance, /stop/i);
});

// BYG-1408 (Sirius 30/11): forsiden viser kun trinnavn og leverance for begge spor og linker til hele forløbet på dørens egen side; kontakten følger lige efter.
const kortPaaSiden = (blok) => [...blok.matchAll(/<li><strong>([^<]+)<\/strong><p class="lev">([\s\S]*?)<\/p><\/li>/g)].map((m) => [m[1], m[2]]);
// Underskriften (22/12 2026): forsiden er kortet ned. Arbejdsformen står på dørenes egne sider; forsiden har kun dørene og kontaktknappen.
test("forsiden viser ikke arbejdsformen, men begge døre fører til dens fulde udgave", () => {
  const h = read("index.html");
  assert.doesNotMatch(h, /id="arbejdsform/);
  for (const s of data.spor) {
    assert.match(h, new RegExp(`<a class="dor [^"]*" href="${s.url}">`), `${s.id}: døren findes i toppen`);
    assert.match(read(s.url.slice(1) + "index.html"), /id="arbejdsform"/, `${s.id}: arbejdsformen står på dørens side`);
  }
});

// Hver dør har sit eget spor fuldt ud, på tværs (Sirius 30/11), under ankeret #arbejdsform, som forsidens link peger på.
for (const [side, id, andet] of [["programledelse/index.html", "programledelse", "ai"], ["saadan-kan-jeg-hjaelpe/index.html", "ai", "programledelse"]]) {
  test(`${side.split("/")[0]} viser sit eget spor fuldt ud og ikke det andet`, () => {
    const h = read(side);
    const s = data.spor.find((x) => x.id === id);
    assert.deepEqual(trinPaaSiden(sporHtml(h, id)), s.trin.map((t) => [esc(t.navn), esc(t.handling), esc(t.leverance)]));
    assert.match(h, new RegExp(`<div class="spor spor-tvaers" id="arbejdsform-${id}">\\s*<ol class="trin4 tvaers" role="list">`));
    assert.match(h, /<section id="arbejdsform" class="mork">/);
    assert.equal(sporHtml(h, andet), null);
  });
}
