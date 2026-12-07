// Gevinstprøven · lagringen (BYG-1507, MAALESAET.md §11 og Sirius' afgørelse B1).
// Browserens lager (localStorage) er arbejdslager, ikke dokumentation. Det kan være slået fra, fyldt eller ryddet, så hvert
// kald er pakket ind, og redskabet virker også uden. Prøvefilen er kommunens dokumentation (fil.mjs).
import { payloadFejl } from "./validering.mjs";
import { SKEMA, METODE } from "./model.mjs";

const FORAN = "gevinstproeven.v1.";
const noegle = (trialId) => `${FORAN}${trialId}`;

function lager() {
  try { return globalThis.localStorage || null; } catch { return null; }
}

// Virker lageret lige nu? Prøv at skrive og slette en lille værdi.
export function lagerVirker() {
  const l = lager();
  if (!l) return false;
  try { l.setItem(`${FORAN}proeve`, "1"); l.removeItem(`${FORAN}proeve`); return true; } catch { return false; }
}

// Gem prøven i browseren. Svarer med tidspunktet, eller null, hvis det ikke lykkedes.
export function gemLokalt(proeve, meta, nu) {
  const l = lager();
  if (!l) return null;
  try {
    l.setItem(noegle(proeve.trialId), JSON.stringify({ schemaVersion: SKEMA, proeve, meta: { ...meta, gemt: nu } }));
    return nu;
  } catch { return null; }
}

// Prøverne i denne browser, nyeste først. En post, der ikke kan læses, vises som ulæselig og kan slettes.
export function lokaleProever() {
  const l = lager();
  if (!l) return [];
  const ud = [];
  try {
    for (let i = 0; i < l.length; i++) {
      const k = l.key(i);
      if (!k || !k.startsWith(FORAN) || k === `${FORAN}proeve`) continue;
      const trialId = k.slice(FORAN.length);
      const x = hentLokalt(trialId);
      ud.push(x ? { trialId, navn: x.proeve.payload.anvendelse.loesning || "Prøve uden navn", myndighed: x.proeve.payload.myndighed, antal: x.proeve.payload.opgaver.length, gemt: x.meta.gemt || "", eksporteret: x.meta.eksporteret || "" } : { trialId, ulaeselig: true, gemt: "" });
    }
  } catch { return ud; }
  return ud.sort((a, b) => (b.gemt || "").localeCompare(a.gemt || ""));
}

// Hent en prøve. Den valideres som en importeret fil, før den bruges.
export function hentLokalt(trialId) {
  const l = lager();
  if (!l) return null;
  try {
    const x = JSON.parse(l.getItem(noegle(trialId)));
    if (!x || x.schemaVersion !== SKEMA || !x.proeve || x.proeve.methodVersion !== METODE || x.proeve.trialId !== trialId) return null;
    if (payloadFejl(x.proeve.payload).length) return null;
    return { proeve: x.proeve, meta: { gemt: x.meta?.gemt || "", eksporteret: x.meta?.eksporteret || "" } };
  } catch { return null; }
}

export function sletLokalt(trialId) {
  const l = lager();
  try { l?.removeItem(noegle(trialId)); return true; } catch { return false; }
}

export function sletAlle() {
  const l = lager();
  if (!l) return 0;
  try {
    const k = [];
    for (let i = 0; i < l.length; i++) if (l.key(i)?.startsWith(FORAN)) k.push(l.key(i));
    k.forEach((x) => l.removeItem(x));
    return k.length;
  } catch { return 0; }
}

// Giv brugeren en fil at gemme. Intet sendes nogen steder: filen laves i browseren.
export function hentNed(tekst, navn) {
  const url = URL.createObjectURL(new Blob([tekst], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = navn;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
