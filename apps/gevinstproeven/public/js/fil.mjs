// Gevinstprøven · prøvefilen (BYG-1507, MAALESAET.md v1 §13 og Sirius' afgørelse C). Del af lagringslaget.
// Filen har skemaversion, metodeversion og en kontrolsum (SHA-256 via Web Crypto). Kontrolsummen kan vise, at filen er
// ændret, uden at summen er regnet om. Den er ikke en manipulationssikring og kaldes ikke sådan.
import { SKEMA, METODE, VAERKTOEJ } from "./model.mjs";
import { payloadFejl, ID } from "./validering.mjs";
import { samletTid } from "./regn.mjs";

const TIDSPUNKT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;
export const MAKS_BYTES = 20 * 1024 * 1024;
const FELTER = ["schemaVersion", "methodVersion", "toolVersion", "trialId", "createdAt", "exportedAt", "payload", "integrity"];

// Deterministisk serialisering: nøgler sorteret (JavaScripts standardsortering af UTF-16-kodeenheder), ingen mellemrum,
// tal som JSON-tal, tekst normaliseret til NFC. Samme prøve giver altid de samme bytes.
export function kanonisk(v) {
  if (v === null) return "null";
  if (typeof v === "boolean") return v ? "true" : "false";
  if (typeof v === "number") {
    if (!Number.isFinite(v)) throw new TypeError("Et tal i prøven er ikke endeligt");
    return JSON.stringify(v);
  }
  if (typeof v === "string") return JSON.stringify(v.normalize("NFC"));
  if (Array.isArray(v)) return `[${v.map(kanonisk).join(",")}]`;
  if (typeof v === "object") return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k.normalize("NFC"))}:${kanonisk(v[k])}`).join(",")}}`;
  throw new TypeError(`Prøven indeholder en værdi af typen ${typeof v}`);
}

export async function sha256(tekst) {
  const h = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(tekst));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Kontrolsummen dækker skemaversion, metodeversion, prøvens id, oprettelsestidspunkt og hele payload.
// exportedAt og toolVersion er ikke med, så samme prøve giver samme sum ved hver eksport.
const daekket = (f) => ({ schemaVersion: f.schemaVersion, methodVersion: f.methodVersion, trialId: f.trialId, createdAt: f.createdAt, payload: f.payload });
export const kontrolsum = (f) => sha256(kanonisk(daekket(f)));

// En prøve i redskabet: { trialId, createdAt, methodVersion, payload }.
export async function lavFil(proeve, exportedAt) {
  const f = {
    schemaVersion: SKEMA,
    methodVersion: proeve.methodVersion,
    toolVersion: VAERKTOEJ,
    trialId: proeve.trialId,
    createdAt: proeve.createdAt,
    exportedAt,
    payload: proeve.payload,
  };
  f.integrity = { algorithm: "SHA-256", digest: await kontrolsum(f) };
  return f;
}

// Filen skrives læseligt. Kontrolsummen regnes på den deterministiske form, så indrykningen er ligegyldig.
export const filTekst = (f) => `${JSON.stringify(f, null, 2)}\n`;

// Filnavnet: æ, ø og å skrives ae, oe og aa, før resten af navnet gøres til almindelige tegn.
const TRANSLIT = { æ: "ae", ø: "oe", å: "aa", Æ: "Ae", Ø: "Oe", Å: "Aa" };
export const filnavn = (proeve) => {
  const navn = (proeve.payload.anvendelse.loesning || "proeve").replace(/[æøåÆØÅ]/g, (c) => TRANSLIT[c]).normalize("NFKD").replace(/[^\w-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).toLowerCase() || "proeve";
  return `gevinstproeven-${navn}-${proeve.trialId.slice(0, 8)}.json`;
};

// En fejl i payload sagt, så en ansvarlig i en kommune kan finde den: hvilken opgave (dato, side og medarbejder) og hvilket
// felt, med feltets navn fra skærmen, ikke den interne sti. «feltnavn» giver navnet på et felt i afgrænsningen eller prisen.
const OPGAVEFELT = { id: "opgave-id'et", side: "siden", dato: "datoen", medarbejder: "medarbejderen", kompleksitet: "kompleksiteten", udfoerelse: "udførelsen", kontrol: "kontroltiden", genarbejde: "genarbejdet", kontrolleret: "svaret på, om den blev kontrolleret", fejl: "fejlen", tilstand: "tilstanden", grund: "grunden", opdateret: "tidspunktet for sidste ændring" };
const datoTekst = (s) => (typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) ? new Date(`${s}T00:00:00Z`).toLocaleDateString("da-DK", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : "en ukendt dato");
export function beskriv(e, payload, feltnavn = () => "") {
  const m = /^payload\.opgaver\[(\d+)\](?:\.([A-Za-z]+))?/.exec(e.felt);
  if (m) {
    const o = payload && Array.isArray(payload.opgaver) ? payload.opgaver[Number(m[1])] : null;
    const hvem = o && typeof o === "object"
      ? `Opgaven fra ${datoTekst(o.dato)}${o.side === "uden" ? " uden AI" : o.side === "med" ? " med AI" : ""}${typeof o.medarbejder === "string" && /^[A-ZÆØÅ]{1,3}$/.test(o.medarbejder) ? `, medarbejder ${o.medarbejder}` : ""}`
      : `Opgave nr. ${Number(m[1]) + 1}`;
    const felt = m[2] ? (OPGAVEFELT[m[2]] || `feltet «${m[2]}»`) : "";
    return `${hvem}: ${felt ? `${felt} ` : ""}${e.besked}.`;
  }
  const sti = e.felt.replace(/^payload\.?/, "").replace(/\[\d+\]$/, "");
  const navn = sti ? feltnavn(sti) || `Feltet «${sti}»` : "Prøven";
  return `${navn} ${e.besked}.`;
}
const beskrivAlle = (pf, payload, feltnavn) => [...pf.slice(0, 20).map((e) => beskriv(e, payload, feltnavn)), ...(pf.length > 20 ? [`… og ${pf.length - 20} fejl mere.`] : [])];

// Læs en fil. Alt valideres, før noget gives videre: format, datatyper, versioner og kontrolsum.
// Svaret er { ok: true, proeve } eller { ok: false, fejl: [tekster] }. En afvist fil ændrer intet.
export async function laesFil(tekst, { feltnavn } = {}) {
  const nej = (...fejl) => ({ ok: false, fejl });
  if (typeof tekst !== "string") return nej("Filen kunne ikke læses som tekst.");
  if (new TextEncoder().encode(tekst).length > MAKS_BYTES) return nej("Filen er større end 20 MB og er ikke en prøvefil fra redskabet.");
  let f;
  try { f = JSON.parse(tekst); } catch { return nej("Filen er ikke en prøvefil: den er ikke gyldig JSON."); }
  if (f === null || typeof f !== "object" || Array.isArray(f)) return nej("Filen er ikke en prøvefil.");
  const ukendte = Object.keys(f).filter((k) => !FELTER.includes(k));
  const mangler = FELTER.filter((k) => !Object.prototype.hasOwnProperty.call(f, k));
  if (mangler.includes("schemaVersion")) return nej("Filen er ikke en prøvefil: den har ingen skemaversion.");
  if (f.schemaVersion !== SKEMA) return nej(`Filen har skemaversion ${JSON.stringify(f.schemaVersion)}, som denne version af redskabet ikke kender. Den er ikke åbnet.`);
  if (ukendte.length || mangler.length) return nej(...ukendte.map((k) => `Filen har et felt, redskabet ikke kender: ${k}.`), ...mangler.map((k) => `Filen mangler feltet ${k}.`));
  if (f.methodVersion !== METODE) return nej(`Filen er lavet efter metodeversion ${JSON.stringify(f.methodVersion)}. Denne version af redskabet regner efter metodeversion ${METODE} og åbner den ikke.`);
  const fejl = [];
  if (typeof f.toolVersion !== "string" || !/^\d+\.\d+\.\d+$/.test(f.toolVersion)) fejl.push("Redskabets version i filen har en ukendt form.");
  if (typeof f.trialId !== "string" || !ID.test(f.trialId)) fejl.push("Prøvens id har en ukendt form.");
  for (const k of ["createdAt", "exportedAt"]) if (typeof f[k] !== "string" || !TIDSPUNKT.test(f[k])) fejl.push(`Tidspunktet ${k} har en ukendt form.`);
  const i = f.integrity;
  if (!i || typeof i !== "object" || Array.isArray(i) || Object.keys(i).sort().join() !== "algorithm,digest" || i.algorithm !== "SHA-256" || typeof i.digest !== "string" || !/^[0-9a-f]{64}$/.test(i.digest)) fejl.push("Filens kontrolsum har en ukendt form.");
  if (fejl.length) return nej(...fejl);
  let sum;
  try { sum = await kontrolsum(f); } catch { return nej("Filen indeholder værdier, redskabet ikke kan læse."); }
  if (sum !== i.digest) return nej("Kontrolsummen passer ikke: filen er ændret, efter den blev gemt, uden at summen er regnet om. Den er ikke åbnet.");
  const pf = payloadFejl(f.payload);
  if (pf.length) return nej(...beskrivAlle(pf, f.payload, feltnavn));
  return { ok: true, proeve: { trialId: f.trialId, createdAt: f.createdAt, methodVersion: f.methodVersion, payload: f.payload }, exportedAt: f.exportedAt };
}

// Læg registreringerne fra en anden fil af samme prøve til den åbne (en medarbejders delfil, MAALESAET.md §11).
// - Nye opgave-id'er lægges til; identiske registreringer ignoreres, så en fil, der lægges til igen, ikke tæller dobbelt.
// - Sletninger følger med begge veje (Harukis fund 7): de to lister over slettede id'er forenes, og en opgave, der er
//   slettet i en af filerne, er væk fra den åbne prøve og lægges ikke til igen.
// - Findes samme opgave i begge filer med forskellige værdier, beholdes den åbne prøves udgave (Sirius S4). Konflikten gives
//   tilbage, så den ansvarlige kan se den og vælge den indkommende med vaelgIndkommende(). Computerens ur afgør intet.
// Afgrænsningen og prisen i den anden fil bruges ikke. Funktionen ændrer ikke sine argumenter.
export function flet(aaben, anden, nu, { feltnavn } = {}) {
  if (aaben.trialId !== anden.trialId) return { ok: false, fejl: ["Filen hører til en anden prøve. Kun registreringer fra samme prøve kan lægges til."] };
  const payload = structuredClone(aaben.payload);
  const slettet = new Set([...payload.slettet, ...anden.payload.slettet]);
  const foer = payload.opgaver.length;
  // De registreringer, importen fjerner, fordi den indkommende fil har slettet dem. De vises, før importen gennemføres.
  const fjernede = payload.opgaver.filter((o) => slettet.has(o.id)).map((o) => ({ id: o.id, side: o.side, dato: o.dato, medarbejder: o.medarbejder, minutter: samletTid(o) }));
  payload.opgaver = payload.opgaver.filter((o) => !slettet.has(o.id));
  payload.slettet = [...slettet];
  const tal = { tilfoejet: 0, uaendret: 0, slettede: 0, fjernet: foer - payload.opgaver.length };
  const konflikter = [];
  const efterId = new Map(payload.opgaver.map((o, i) => [o.id, i]));
  for (const o of anden.payload.opgaver) {
    if (slettet.has(o.id)) { tal.slettede++; continue; }
    if (!efterId.has(o.id)) { payload.opgaver.push(structuredClone(o)); efterId.set(o.id, payload.opgaver.length - 1); tal.tilfoejet++; continue; }
    const egen = payload.opgaver[efterId.get(o.id)];
    if (kanonisk(egen) === kanonisk(o)) tal.uaendret++;
    else konflikter.push({ id: o.id, aaben: structuredClone(egen), indkommende: structuredClone(o) });
  }
  payload.medarbejdere = [...new Set([...payload.medarbejdere, ...anden.payload.medarbejdere])].sort((a, b) => a.length - b.length || a.localeCompare(b, "da"));
  if (payload.opgaver.length && !payload.laast) payload.laast = nu;
  // Registreringerne skal også passe til den åbne prøves afgrænsning (fx dens kategorier for kompleksitet).
  const pf = payloadFejl(payload);
  if (pf.length) return { ok: false, fejl: ["Registreringerne i filen passer ikke til den åbne prøve og er ikke lagt til.", ...beskrivAlle(pf, payload, feltnavn)] };
  const felter = (p) => { const { opgaver, medarbejdere, laast, aendringer, slettet: s, ...rest } = p; return kanonisk(rest); };
  return { ok: true, proeve: { ...aaben, payload }, ...tal, fjernede, konflikter, afgraensningAfviger: felter(aaben.payload) !== felter(anden.payload) };
}

// Den ansvarlige vælger den indkommende udgave af en opgave i en konflikt. Den valideres mod den åbne prøve, før den bruges.
export function vaelgIndkommende(proeve, opgave, { feltnavn } = {}) {
  const payload = structuredClone(proeve.payload);
  const i = payload.opgaver.findIndex((o) => o.id === opgave.id);
  if (i < 0 || payload.slettet.includes(opgave.id)) return { ok: false, fejl: ["Opgaven findes ikke længere i den åbne prøve."] };
  payload.opgaver[i] = structuredClone(opgave);
  const pf = payloadFejl(payload);
  if (pf.length) return { ok: false, fejl: beskrivAlle(pf, payload, feltnavn) };
  return { ok: true, proeve: { ...proeve, payload } };
}
