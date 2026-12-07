// Gevinstprøven · valideringen (BYG-1507). Datatyper, manglende værdier og sammenlignelighed.
// Bruges af registreringen (før noget gemmes) og af importen (før noget i den åbne prøve ændres, MAALESAET.md §13).
// Ukendte felter afvises; en fil fortolkes aldrig efter bedste evne.
import { TILSTANDE, GRUNDE, PRISDELE, KRAEVET, hent, udenforPeriode } from "./model.mjs";

const DATO = /^\d{4}-\d{2}-\d{2}$/;
const TIDSPUNKT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;
export const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const KODE = /^[A-ZÆØÅ]{1,3}$/;
// Valg 8 (Sirius): en tid over et døgn er en advarsel, ikke et loft; den samlede aktive tid for alle bidragydere kan være lang.
export const MAKS_MINUTTER = 1440;

export function gyldigDato(s) {
  if (!DATO.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

// En lille skemabeskrivelse. Hver type kender sin egen prøve.
const tekst = (max = 4000) => ({ t: "tekst", max });
const dato = { t: "dato" };
const datoKraevet = { t: "dato", kraevet: true };
const tidspunkt = { t: "tidspunkt" };
const tal = { t: "tal" };
const minutter = { t: "tal" };
const bool = { t: "bool" };
const valg = (...v) => ({ t: "valg", v });
const obj = (felter) => ({ t: "obj", felter });
const liste = (item, max) => ({ t: "liste", item, max });
const moenster = (re) => ({ t: "moenster", re });

const PRISDEL = obj({
  beloeb: tal, timer: tal,
  beloebstype: valg("", "faktisk", "budget", "skoen"), moms: valg("", "med", "uden"), art: valg("", "intern", "udgift"),
  hyppighed: valg("", "engang", "loebende"), fra: dato, til: dato, taltAndetsteds: bool,
});
const alleGrunde = [...new Set(Object.values(GRUNDE).flat().map((g) => g.kode))];
export const OPGAVE = obj({
  id: moenster(ID), side: valg("uden", "med"), dato: datoKraevet, medarbejder: moenster(KODE), kompleksitet: tekst(60),
  udfoerelse: minutter, kontrol: minutter, genarbejde: minutter, kontrolleret: bool, fejl: bool,
  tilstand: valg("", ...TILSTANDE.map((t) => t.kode)), grund: valg("", ...alleGrunde), opdateret: tidspunkt,
});
export const PAYLOAD = obj({
  myndighed: tekst(80),
  ansvarlig: obj({ navn: tekst(80), rolle: tekst(80) }),
  anvendelse: obj({ loesning: tekst(60), arbejdsgang: tekst(100), brugere: tekst(80) }),
  opgaveenhed: tekst(), udvaelgelse: tekst(),
  perioder: obj({ uden: obj({ fra: dato, til: dato }), med: obj({ fra: dato, til: dato }), indkoeringTil: dato }),
  sammenligning: valg("", "comparison_group", "before_after_switch", "before_after"),
  kvalitet: obj({ faerdig: tekst(), opdages: tekst(), fejl: tekst(), udvaelgelse: tekst() }),
  kompleksitet: liste(tekst(60), 3),
  forventet: obj({ tekst: tekst(250), minutterPrOpgave: { t: "tal", negativ: true }, kilde: obj({ dokument: tekst(100), side: tekst(60), dato }) }),
  holdeOpMed: tekst(), andreAendringer: tekst(350),
  maanedligMaengde: obj({ antal: tal, kilde: tekst(400), sammeArbejdsgang: bool }),
  pris: obj({
    valuta: valg("DKK"), daekning: valg("", "komplet", "delvis", "ukendt"),
    afgraensning: obj({ fra: dato, til: dato, organisation: tekst(60), sammeSomMaalingen: bool }),
    dele: obj(Object.fromEntries(PRISDELE.map((d) => [d.kode, PRISDEL]))),
  }),
  timesats: obj({ kroner: tal, kilde: tekst(400) }),
  frigjortTid: obj({ status: valg("", "planlagt", "besluttet", "observeret", "ikke_fulgt_op"), beskrivelse: tekst(200) }),
  udgave: valg("lille", "stor"),
  gennemgang: obj({ dato, afvigelser: tekst(200) }),
  medarbejdere: liste(moenster(KODE), 500),
  opgaver: liste(OPGAVE, 100000),
  slettet: liste(moenster(ID), 100000),
  laast: tidspunkt,
  aendringer: liste(obj({ felt: tekst(100), fra: tekst(), til: tekst(), tidspunkt: { t: "tidspunkt", kraevet: true } }), 10000),
});

// Prøv en værdi mod skemaet. Returnerer en liste af fejl med stien til feltet.
export function proev(v, s, sti = "") {
  const f = (besked) => [{ felt: sti || "(filen)", besked }];
  switch (s.t) {
    case "tekst": return typeof v === "string" && v.length <= s.max ? [] : f(`skal være tekst på højst ${s.max} tegn`);
    case "dato": return v === "" && !s.kraevet ? [] : typeof v === "string" && gyldigDato(v) ? [] : f("skal være en dato (ÅÅÅÅ-MM-DD)");
    case "tidspunkt": return v === "" && !s.kraevet ? [] : typeof v === "string" && TIDSPUNKT.test(v) && !Number.isNaN(Date.parse(v)) ? [] : f("skal være et tidspunkt");
    case "tal":
      if (v === null) return [];
      if (typeof v !== "number" || !Number.isFinite(v)) return f("skal være et tal eller tomt");
      if (v < 0 && !s.negativ) return f("må ikke være negativ");
      if (s.max !== undefined && v > s.max) return f(`må højst være ${s.max}`);
      return [];
    case "bool": return v === null || typeof v === "boolean" ? [] : f("skal være ja, nej eller tomt");
    case "valg": return s.v.includes(v) ? [] : f("har en værdi, redskabet ikke kender");
    case "moenster": return typeof v === "string" && s.re.test(v) ? [] : f("har en form, redskabet ikke kender");
    case "liste":
      if (!Array.isArray(v)) return f("skal være en liste");
      if (v.length > s.max) return f(`må højst have ${s.max} elementer`);
      return v.flatMap((x, i) => proev(x, s.item, `${sti}[${i}]`));
    case "obj": {
      if (v === null || typeof v !== "object" || Array.isArray(v)) return f("skal være et objekt");
      const ukendte = Object.keys(v).filter((k) => !Object.prototype.hasOwnProperty.call(s.felter, k));
      const mangler = Object.keys(s.felter).filter((k) => !Object.prototype.hasOwnProperty.call(v, k));
      return [
        ...ukendte.map((k) => ({ felt: sti ? `${sti}.${k}` : k, besked: "er et felt, redskabet ikke kender" })),
        ...mangler.map((k) => ({ felt: sti ? `${sti}.${k}` : k, besked: "mangler" })),
        ...Object.keys(s.felter).filter((k) => Object.prototype.hasOwnProperty.call(v, k)).flatMap((k) => proev(v[k], s.felter[k], sti ? `${sti}.${k}` : k)),
      ];
    }
    default: throw new Error(`ukendt skematype ${s.t}`);
  }
}

// Reglerne for én opgave ud over datatyperne. «indenforPeriode» kræves ved registrering. Ved import afvises en opgave uden
// for perioden ikke, så en ændret afgrænsning ikke gør en gemt fil ulæselig; den tæller med, og redskabet siger det ved
// importen, ved den åbne prøve og på resultatsiden (udenforPeriode i model.mjs).
export function opgaveFejl(o, p, { indenforPeriode = true } = {}) {
  const fejl = proev(o, OPGAVE, "");
  const f = (felt, besked) => fejl.push({ felt, besked });
  if (fejl.length) return fejl;
  if (!p.medarbejdere.includes(o.medarbejder)) f("medarbejder", "er ikke en af prøvens bogstavkoder");
  if (p.kompleksitet.length) { if (!p.kompleksitet.includes(o.kompleksitet)) f("kompleksitet", "skal være en af de kategorier, der er valgt i afgrænsningen"); }
  else if (o.kompleksitet !== "") f("kompleksitet", "er ikke valgt i afgrænsningen");
  if (o.kontrolleret !== true && o.fejl !== null) f("fejl", "kan kun registreres på en kontrolleret opgave");
  if (o.kontrolleret === true && o.fejl === null) f("fejl", "skal besvares, når opgaven er kontrolleret");
  if (o.side === "med") {
    if (!o.tilstand) f("tilstand", "skal vælges for en opgave med AI");
    const grunde = GRUNDE[o.tilstand];
    if (grunde) { if (!grunde.some((g) => g.kode === o.grund)) f("grund", "skal vælges fra listen"); }
    else if (o.grund !== "") f("grund", "hører ikke til den valgte tilstand");
  } else if (o.tilstand !== "" || o.grund !== "") f("tilstand", "registreres kun for opgaver med AI");
  if (indenforPeriode && udenforPeriode(o, p)) f("dato", `ligger uden for måleperioden ${o.side === "uden" ? "uden" : "med"} AI`);
  return fejl;
}

// Det, der mangler i afgrænsningen, før der kan registreres (§3: skriv ned, før der måles).
export function afgraensningFejl(p) {
  const fejl = KRAEVET.filter((sti) => { const v = hent(p, sti); return v === "" || v === null || v === undefined; }).map((felt) => ({ felt, besked: "skal udfyldes, før der måles" }));
  const { uden, med, indkoeringTil } = p.perioder;
  if (uden.fra && uden.til && uden.til < uden.fra) fejl.push({ felt: "perioder.uden.til", besked: "ligger før periodens start" });
  if (med.fra && med.til && med.til < med.fra) fejl.push({ felt: "perioder.med.til", besked: "ligger før periodens start" });
  if (indkoeringTil && med.fra && med.til && (indkoeringTil < med.fra || indkoeringTil >= med.til)) fejl.push({ felt: "perioder.indkoeringTil", besked: "skal ligge i perioden med AI, før den slutter" });
  return fejl;
}

// Hele payloaden ved import: datatyper, så opgaverne, så entydighed.
export function payloadFejl(p) {
  const fejl = proev(p, PAYLOAD, "payload");
  if (fejl.length) return fejl;
  const koder = new Set();
  for (const k of p.medarbejdere) { if (koder.has(k)) fejl.push({ felt: "payload.medarbejdere", besked: `bogstavkoden ${k} står to gange` }); koder.add(k); }
  const ids = new Set();
  p.opgaver.forEach((o, i) => {
    if (ids.has(o.id)) fejl.push({ felt: `payload.opgaver[${i}].id`, besked: "opgave-id'et står to gange" });
    ids.add(o.id);
    for (const e of opgaveFejl(o, p, { indenforPeriode: false })) fejl.push({ felt: `payload.opgaver[${i}].${e.felt}`, besked: e.besked });
  });
  return fejl;
}
