// Indholdsafledt version til filer, siderne henter (Sirius 30/11 2026).
// Stien er fast, og «?v=» er de første 10 tegn af filens sha256. En ændring i filen giver en ny adresse, så browsere og
// Cloudflare henter den nye udgave; en uændret fil beholder sin adresse. En åben gammel side får aldrig 404, for filen
// ligger på samme sti efter hver udgivelse og hver tilbagerulning. Cloudflare gemmer adresser med forskellig «?v=» hver for sig.
const { createHash } = require("node:crypto");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const indholdsversion = (indhold) => createHash("sha256").update(indhold).digest("hex").slice(0, 10);

// «/assets/css/tokens.css» → «/assets/css/tokens.css?v=<version>». Filen læses fra src/, som Eleventy kopierer uændret til _site/.
const medVersion = (sti, rod = "src") => `${sti}?v=${indholdsversion(readFileSync(join(rod, sti)))}`;

module.exports = { indholdsversion, medVersion };
