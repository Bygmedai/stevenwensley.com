// Overskrifternes niveauer (QA 6/12 2026): en skærmlæser springer mellem overskrifterne og bruger niveauet som kort over siden.
// Hver side har én h1 først, og ingen overskrift springer et niveau over på vej ned (h1 → h3 uden h2). Kræver et build (_site).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const sider = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? sider(p) : p.endsWith(".html") ? [p] : []; });
// Udkastsider bygges kun på previews; de prøves der, hvor de findes.
const alle = sider("_site");

test("hver side: én h1 først, og ingen overskrift springer et niveau over", () => {
  assert.ok(alle.length >= 20, `fandt kun ${alle.length} sider`);
  for (const fil of alle) {
    const h = readFileSync(fil, "utf8");
    const krop = h.slice(h.indexOf("<body"));
    const niveauer = [...krop.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
    assert.equal(niveauer[0], 1, `${fil}: første overskrift er h${niveauer[0]}`);
    assert.equal(niveauer.filter((n) => n === 1).length, 1, `${fil}: én h1`);
    niveauer.forEach((n, i) => { if (i) assert.ok(n <= niveauer[i - 1] + 1, `${fil}: h${niveauer[i - 1]} efterfølges af h${n}`); });
  }
});
