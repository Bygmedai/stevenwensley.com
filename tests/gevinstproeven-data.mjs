// BYG-1507: syntetiske prøvedata til Gevinstprøvens prøver. Alt her er opdigtet til prøverne og hører kun hjemme i tests/.
// Ingen rigtige myndigheder, personer eller tal.
import { tomPayload, METODE } from "../apps/gevinstproeven/public/js/model.mjs";

// Et opgave-id med den form, redskabet giver (UUID v4), men forudsigeligt, så prøverne er ens hver gang.
let taeller = 0;
export const id = (n = ++taeller) => `00000000-0000-4000-8000-${n.toString(16).padStart(12, "0")}`;
export const TRIAL = "11111111-2222-4333-8444-555555555555";

// Arbejdsdage i en periode (mandag til fredag).
export function hverdage(fra, til) {
  const d = [];
  for (let t = Date.parse(`${fra}T00:00:00Z`); t <= Date.parse(`${til}T00:00:00Z`); t += 86400000) {
    const x = new Date(t);
    if (x.getUTCDay() % 6 !== 0) d.push(x.toISOString().slice(0, 10));
  }
  return d;
}

export const PERIODER = { uden: { fra: "2026-01-05", til: "2026-01-30" }, med: { fra: "2026-02-02", til: "2026-02-27" }, indkoeringTil: "2026-02-06" };
export const MEDARBEJDERE = ["A", "B", "C", "D", "E"];

export function afgraensning(p = tomPayload()) {
  Object.assign(p, {
    myndighed: "Syntetisk Kommune (prøvedata)",
    ansvarlig: { navn: "Prøveperson Ansvarlig", rolle: "Digitaliseringschef (opdigtet)" },
    anvendelse: { loesning: "Tale til tekst (syntetisk)", arbejdsgang: "Samtaler med færdigt notat", brugere: "Fem sagsbehandlere" },
    opgaveenhed: "Én samtale med færdigt notat",
    udvaelgelse: "Alle samtaler i perioden",
    perioder: structuredClone(PERIODER),
    sammenligning: "before_after",
    kvalitet: { faerdig: "Notatet er godkendt af en kollega", opdages: "Kollegakontrol af hvert notat", fejl: "Faktuelle fejl og manglende oplysninger", udvaelgelse: "" },
    forventet: { tekst: "Budgettet regner med fem minutter pr. samtale", minutterPrOpgave: 5, kilde: { dokument: "Syntetisk budgetnotat", side: "4", dato: "2025-10-01" } },
    holdeOpMed: "Efterbehandling af notater",
    andreAendringer: "Ingen",
    medarbejdere: [...MEDARBEJDERE],
  });
  return p;
}

// En opgave. «t» er [udførelse, kontrol, genarbejde]; null er ikke målt.
export function opgave(side, dato, medarbejder, t, ekstra = {}) {
  return {
    id: id(), side, dato, medarbejder, kompleksitet: "",
    udfoerelse: t[0], kontrol: t[1], genarbejde: t[2],
    kontrolleret: true, fejl: false,
    tilstand: side === "med" ? "succes" : "", grund: "",
    opdateret: "2026-03-01T12:00:00.000Z",
    ...ekstra,
  };
}

// n opgaver på én side, fordelt på medarbejdere og dage efter tur. «tid(i)» giver tiderne for opgave nr. i.
export function serie(side, n, tid, { medarbejdere = MEDARBEJDERE, dage, ekstra = () => ({}) } = {}) {
  const ds = dage || (side === "uden" ? hverdage(PERIODER.uden.fra, PERIODER.uden.til) : hverdage("2026-02-09", PERIODER.med.til));
  return Array.from({ length: n }, (_, i) => opgave(side, ds[i % ds.length], medarbejdere[i % medarbejdere.length], tid(i), ekstra(i)));
}

// En hel prøve med afgrænsning og de givne opgaver.
export function proeve(opgaver = [], tilpas = () => {}) {
  const p = afgraensning();
  p.opgaver = opgaver;
  p.laast = opgaver.length ? "2026-01-05T08:00:00.000Z" : "";
  tilpas(p);
  return { trialId: TRIAL, createdAt: "2026-01-02T09:00:00.000Z", methodVersion: METODE, payload: p };
}

// Prisen udfyldt for perioden februar til april.
export function medPris(p) {
  p.pris.daekning = "delvis";
  p.pris.afgraensning = { fra: "2026-02-01", til: "2026-04-30", organisation: "Jobcentret (syntetisk)", sammeSomMaalingen: true };
  p.pris.dele.licens = { beloeb: 30000, timer: null, beloebstype: "faktisk", moms: "uden", art: "udgift", hyppighed: "loebende", fra: "2026-02-01", til: "2026-04-30", taltAndetsteds: null };
  p.pris.dele.oplaering = { beloeb: 12000, timer: 40, beloebstype: "skoen", moms: "uden", art: "intern", hyppighed: "engang", fra: "2026-02-01", til: "2026-04-30", taltAndetsteds: null };
  p.maanedligMaengde = { antal: 400, kilde: "Syntetisk sagsstatistik", sammeArbejdsgang: true };
  return p;
}

// Den gennemførte syntetiske prøve fra opstart til resultatside: over gulvet på begge sider, en gevinst med AI, mislykkede
// forsøg, indkøring, en kontrolleret kvalitet og en delvist kendt pris.
export function gennemfoert() {
  taeller = 1000;
  const uden = serie("uden", 40, (i) => [16 + (i % 5), 4, i % 8 === 0 ? 3 : 0], { ekstra: (i) => ({ fejl: i % 10 === 0 }) });
  const indk = serie("med", 10, (i) => [12, 6, 2], { dage: hverdage("2026-02-02", "2026-02-06"), ekstra: () => ({ tilstand: "fravalgt", grund: "for_langsom" }) });
  const tilstande = (i) => (i % 10 === 0 ? { tilstand: "fravalgt", grund: "forkert_resultat" } : i % 10 === 5 ? { tilstand: "genstart" } : i % 13 === 0 ? { tilstand: "ikke_egnet", grund: "oplysninger_maa_ikke" } : { tilstand: "succes" });
  const med = serie("med", 45, (i) => (i % 10 === 0 ? [18, 3, 2] : i % 10 === 5 ? [14, 6, 3] : [7, 5, i % 9 === 0 ? 4 : 0]), { ekstra: (i) => ({ ...tilstande(i), fejl: i % 12 === 0 }) });
  return proeve([...uden, ...indk, ...med], (p) => {
    medPris(p);
    p.timesats = { kroner: 450, kilde: "Syntetisk timesats fra økonomiafdelingen" };
    p.frigjortTid = { status: "planlagt", beskrivelse: "Mere tid til samtaler med borgerne (syntetisk)" };
  });
}
