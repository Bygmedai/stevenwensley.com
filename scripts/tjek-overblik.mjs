// Holder forsidens tal (src/_data/overblikket.json) op mod det, bygmedai.dk udgiver nu (BYG-1610).
// Køres i hånden eller af en daglig vagt, aldrig under byg: node scripts/tjek-overblik.mjs
// Afslutter med 0, når tallene er ens, 1 når de er drevet fra hinanden, og 2 når filen ikke kan hentes eller læses.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const ADRESSE = "https://bygmedai.dk/indsigt/offentlig-ai/forside-tal.json";
const FELTER = ["myndigheder", "kommuner", "regioner", "statslige", "forventet", "forventetOekonomi", "maalt", "maaltOekonomi", "drift", "trappe.planlaegger", "trappe.besluttet", "trappe.afproever", "udenTrin"];
const hent = (o, sti) => sti.split(".").reduce((v, k) => v?.[k], o);

// Alle forskelle som linjer. Mangler et felt i en af filerne, er det en fejl og ikke et nul.
export function sammenlign(lokal, fjern) {
  const forskelle = [];
  for (const f of FELTER) {
    const her = hent(lokal, f);
    const der = hent(fjern, f);
    if (!Number.isInteger(her)) throw new Error(`overblikket.json mangler tallet «${f}»`);
    if (!Number.isInteger(der)) throw new Error(`forside-tal.json mangler tallet «${f}»`);
    if (her !== der) forskelle.push(`${f}: forsiden siger ${her}, overblikket siger ${der}`);
  }
  return forskelle;
}

async function main() {
  const lokal = JSON.parse(readFileSync(new URL("../src/_data/overblikket.json", import.meta.url), "utf8"));
  const svar = await fetch(ADRESSE, { signal: AbortSignal.timeout(20000) });
  if (!svar.ok) throw new Error(`${ADRESSE} svarede ${svar.status}`);
  const fjern = await svar.json();
  const forskelle = sammenlign(lokal, fjern);
  console.log(`Forsiden: aflæst ${lokal.aflaest}. Overblikket: opgjort ${fjern.opgjort}.`);
  console.log(forskelle.length ? forskelle.join("\n") : "Tallene er ens.");
  process.exitCode = forskelle.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => { console.error(e.message); process.exitCode = 2; });
}
