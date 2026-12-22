import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sammenlign } from "../scripts/tjek-overblik.mjs";

const lokal = JSON.parse(readFileSync("src/_data/overblikket.json", "utf8"));

test("ens tal giver ingen forskelle", () => {
  assert.deepEqual(sammenlign(lokal, structuredClone(lokal)), []);
});

test("et ændret tal på bygmedai.dk bliver meldt med begge tal", () => {
  const fjern = structuredClone(lokal);
  fjern.trappe.afproever = lokal.trappe.afproever - 1;
  assert.deepEqual(sammenlign(lokal, fjern), [`trappe.afproever: forsiden siger ${lokal.trappe.afproever}, overblikket siger ${fjern.trappe.afproever}`]);
});

test("et felt, der forsvinder, er en fejl og ikke et nul", () => {
  const fjern = structuredClone(lokal);
  delete fjern.maalt;
  assert.throws(() => sammenlign(lokal, fjern), /mangler tallet «maalt»/);
});
