// Steven 2/1 2027: «Et menneske bruger " til citation og ikke »». Sitets synlige tekst bruger "…", ikke «…».
// Skaden: et citat i «» ligner maskintekst for læseren. Prisen: én gennemlæsning af det byggede site. Kræver et build (_site).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const html = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
  d.isDirectory() ? html(join(dir, d.name)) : d.name.endsWith(".html") ? [join(dir, d.name)] : []);
// Synlig tekst: uden scripts, styles og kommentarer; attributter tæller med (alt, title og beskrivelser læses også).
const synlig = (h) => h.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<!--[\s\S]*?-->/g, " ");

test("ingen side bruger «» som citationstegn", () => {
  const fund = html("_site").flatMap((p) => {
    const t = synlig(readFileSync(p, "utf8"));
    return [...t.matchAll(/[«»]|&[lr]aquo;/g)].map((m) => `${p}: …${t.slice(Math.max(0, m.index - 30), m.index + 30).replace(/\s+/g, " ")}…`);
  });
  assert.deepEqual(fund, []);
});
