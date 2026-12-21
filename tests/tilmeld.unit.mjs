// Tilmeldingen til månedsbrevet (BYG-1609): functions/tilmeld.js prøves med en falsk KV, uden netværk.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Filen er .js uden "type": "module" i package.json (Pages bygger den selv); prøven læser den som modul fra en midlertidig kopi.
const mappe = mkdtempSync(join(tmpdir(), "tilmeld-"));
const sti = join(mappe, "tilmeld.mjs");
writeFileSync(sti, readFileSync("functions/tilmeld.js", "utf8"));
const { onRequestPost, onRequest, renMail } = await import(sti);

function kv() {
  const m = new Map();
  return { m, get: async (k) => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); } };
}
function post(felter, { origin = "https://stevenwensley.com", ip = "203.0.113.7", type = "application/x-www-form-urlencoded", url = "https://stevenwensley.com/tilmeld" } = {}) {
  const headers = { "Content-Type": type, "CF-Connecting-IP": ip };
  if (origin) headers.Origin = origin;
  return new Request(url, { method: "POST", headers, body: new URLSearchParams(felter).toString() });
}
const sted = (r) => r.headers.get("Location");

test("en gyldig adresse gemmes og får tak-siden", async () => {
  const TILMELDING = kv();
  const r = await onRequestPost({ request: post({ email: "  Ledelse@Eksempel.DK ", firma: "" }), env: { TILMELDING } });
  assert.equal(r.status, 303);
  assert.equal(sted(r), "/brev/tak/");
  const gemt = [...TILMELDING.m].filter(([k]) => k.startsWith("e:"));
  assert.equal(gemt.length, 1);
  assert.equal(JSON.parse(gemt[0][1]).email, "ledelse@eksempel.dk");
});

test("samme adresse to gange giver én post", async () => {
  const TILMELDING = kv();
  for (let i = 0; i < 2; i++) await onRequestPost({ request: post({ email: "a@b.dk" }), env: { TILMELDING } });
  assert.equal([...TILMELDING.m.keys()].filter((k) => k.startsWith("e:")).length, 1);
});

test("honningkrukken udfyldt: robotten får tak, og intet gemmes", async () => {
  const TILMELDING = kv();
  const r = await onRequestPost({ request: post({ email: "a@b.dk", firma: "Spam A/S" }), env: { TILMELDING } });
  assert.equal(sted(r), "/brev/tak/");
  assert.equal(TILMELDING.m.size, 0);
});

test("ugyldig adresse, fremmed oprindelse og forkert indholdstype giver fejlsiden og gemmer intet", async () => {
  const TILMELDING = kv();
  for (const request of [post({ email: "ikke-en-mail" }), post({ email: "a@b" }), post({ email: "a b@c.dk" }), post({ email: "a@b.dk" }, { origin: "https://ond.example" }), post({ email: "a@b.dk" }, { origin: null }), post({ email: "a@b.dk" }, { type: "application/json" })]) {
    assert.equal(sted(await onRequestPost({ request, env: { TILMELDING } })), "/brev/fejl/");
  }
  assert.equal(TILMELDING.m.size, 0);
});

test("uden KV-binding gemmes intet, og siden siger fejl (fail closed)", async () => {
  assert.equal(sted(await onRequestPost({ request: post({ email: "a@b.dk" }), env: {} })), "/brev/fejl/");
});

test("højst fem forsøg pr. IP pr. time, og IP'en gemmes kun som hash", async () => {
  const TILMELDING = kv();
  const svar = [];
  for (let i = 0; i < 7; i++) svar.push(sted(await onRequestPost({ request: post({ email: `n${i}@b.dk` }), env: { TILMELDING } })));
  assert.deepEqual(svar, ["/brev/tak/", "/brev/tak/", "/brev/tak/", "/brev/tak/", "/brev/tak/", "/brev/fejl/", "/brev/fejl/"]);
  assert.ok([...TILMELDING.m.keys()].every((k) => !k.includes("203.0.113.7")));
});

test("GET og andet end POST sendes til /brev/", async () => {
  assert.equal(sted(await onRequest({ request: new Request("https://stevenwensley.com/tilmeld") })), "/brev/");
});

test("renMail: små bogstaver, ingen mellemrum eller styretegn", () => {
  assert.equal(renMail(" A@B.dk "), "a@b.dk");
  assert.equal(renMail("a@b.dk\nbcc:x@y.dk"), null);
  assert.equal(renMail("x".repeat(250) + "@b.dk"), null);
});

test("siderne: formularen poster til /tilmeld, har honningkrukken og intet script", () => {
  for (const side of ["_site/brev/index.html", "_site/brev/2026-12/index.html"]) {
    const h = readFileSync(side, "utf8");
    assert.match(h, /<form class="tilm" method="post" action="\/tilmeld">/, side);
    assert.match(h, /name="email" type="email"[^>]*required/, side);
    assert.match(h, /name="firma"/, side);
    assert.doesNotMatch(h.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, ""), /<script/i, side);
  }
  for (const side of ["_site/brev/tak/index.html", "_site/brev/fejl/index.html"]) assert.match(readFileSync(side, "utf8"), /<meta name="robots" content="noindex, nofollow">/, side);
  assert.doesNotMatch(readFileSync("_site/sitemap.xml", "utf8"), /brev\/(tak|fejl)/);
});
