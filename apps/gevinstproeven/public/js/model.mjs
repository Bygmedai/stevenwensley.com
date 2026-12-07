// Gevinstprøven · fælles definitioner (BYG-1507).
// Styrende artefakt: docs/gevinstproeven/MAALESAET.md v1 (#140, df21b58). Paragrafhenvisningerne (§) peger dertil.
// Modulet kender hverken skærm eller lager. Det bruges af alle fem lag og af prøverne i tests/.

export const SKEMA = 1;            // prøvefilens skemaversion (§13)
// Metodeversion 1.1 (Sirius' review af #146, 6/12 2026): afledte beløb kun ved en gevinst, der står alene; opgaver uden
// for deres måleperiode udelades af beregningen; pris pr. frigjort time kræver samme afgrænsning, ens beløbstype og løbende
// udgifter; omregning til måned kræver en kilde; delvis kvalitetskontrol kræver en beskrevet udvælgelse.
// En fil efter metodeversion 1.0 åbnes ikke, så den aldrig stille regnes om efter de nye regler (§13).
export const METODE = "1.1";       // metodeversionen, som regnereglerne i regn.mjs følger (§9, §13)
export const VAERKTOEJ = "1.0.0";  // redskabets version; står i filen, men ikke i kontrolsummen

// Gulvet (§5): pr. side af sammenligningen, alle tre krav.
export const GULV = Object.freeze({ opgaver: 30, medarbejdere: 5, dage: 5 });

// Sammenligningsmåderne (§4) med koderne fra BYG-1172 §4 og den sætning, der hører til.
// Sætningen for før og efter er målesættets egen; de to andre følger tabellens «Hvad resultatet kan bære».
export const SAMMENLIGNING = Object.freeze([
  { kode: "comparison_group", navn: "Sammenligningsgruppe", saetning: "Sammenligningsgruppe. Forskellen er observeret mellem to grupper i samme periode. Den kan også skyldes forskelle mellem grupperne." },
  { kode: "before_after_switch", navn: "Skiftedage", saetning: "Skiftedage på samme medarbejdere. Forskellen er observeret mellem to arbejdsformer. Den kan også skyldes forskelle mellem dagene." },
  { kode: "before_after", navn: "Før og efter", saetning: "Før og efter på samme gruppe. Forskellen kan også skyldes andet, der ændrede sig i perioden." },
]);

// Opgavernes fire tilstande i den AI-understøttede arbejdsgang (§6).
export const TILSTANDE = Object.freeze([
  { kode: "ikke_egnet", navn: "Opgaven er ikke egnet til AI" },
  { kode: "fravalgt", navn: "AI fravalgt eller opgivet" },
  { kode: "genstart", navn: "AI forsøgt, med genstart" },
  { kode: "succes", navn: "AI brugt med succes" },
]);

// Faste lister over grunde (§6). Listen for fravalg er målesættets plus «Løsningen var ikke tilgængelig», som Sirius har
// flyttet hertil: en utilgængelig løsning er en driftsbegrænsning, ikke en uegnet opgave. Listen for «ikke egnet» er Vildes
// forslag, accepteret af Sirius.
export const GRUNDE = Object.freeze({
  fravalgt: [
    { kode: "virkede_ikke", navn: "Virkede ikke" },
    { kode: "for_langsom", navn: "For langsom" },
    { kode: "forkert_resultat", navn: "Forkert resultat" },
    { kode: "passede_ikke", navn: "Passede ikke til opgaven" },
    { kode: "ikke_tilgaengelig", navn: "Løsningen var ikke tilgængelig" },
    { kode: "andet", navn: "Andet" },
  ],
  ikke_egnet: [
    { kode: "uden_for_loesningen", navn: "Opgaven ligger uden for det, løsningen kan" },
    { kode: "oplysninger_maa_ikke", navn: "Oplysningerne må ikke behandles i løsningen" },
    { kode: "andet", navn: "Andet" },
  ],
});

// Prisens dele (§8, BYG-1172 §3).
export const PRISDELE = Object.freeze([
  { kode: "licens", navn: "Licens og brug" },
  { kode: "anskaffelse", navn: "Anskaffelse og opsætning" },
  { kode: "oplaering", navn: "Oplæring, omlægning og indkøring" },
  { kode: "projekttid", navn: "Intern projekttid" },
  { kode: "drift", navn: "Drift og support" },
]);
export const BELOEBSTYPER = Object.freeze([{ kode: "faktisk", navn: "Faktisk afholdt" }, { kode: "budget", navn: "Budget" }, { kode: "skoen", navn: "Skøn" }]);
export const DAEKNING = Object.freeze([{ kode: "komplet", navn: "Komplet" }, { kode: "delvis", navn: "Delvis" }, { kode: "ukendt", navn: "Ukendt" }]);
export const FRIGJORT = Object.freeze([
  { kode: "planlagt", navn: "Planlagt" },
  { kode: "besluttet", navn: "Besluttet" },
  { kode: "observeret", navn: "Observeret" },
  { kode: "ikke_fulgt_op", navn: "Ikke fulgt op" },
]);

// Stevens underskrift på gennemgangen i den store udgave (§12), ordret.
// Redskabet hævder aldrig, at gennemgangen har fundet sted (Sirius' afgørelse om valg 6): rapporten står som ikke underskrevet.
export const IKKE_UNDERSKREVET = "Ikke underskrevet. Erklæringen gælder først, når Steven Wensley har skrevet under nedenfor.";
export const UNDERSKRIFT = "Jeg har gennemgået prøvens fremlagte måle- og beregningsgrundlag. Min vurdering af metodens anvendelse og eventuelle afvigelser fremgår af gennemgangen. Jeg har ikke foretaget uafhængig revision af kommunens registreringer.";

// Felterne i afgrænsningen (§3). Når den første registrering er gemt, låses de: en ændring bagefter skrives i «aendringer»
// og står på resultatsiden. «kraevet» er det, der skal stå, før der kan registreres.
export const AFGRAENSNING = Object.freeze([
  "myndighed", "ansvarlig.navn", "ansvarlig.rolle",
  "anvendelse.loesning", "anvendelse.arbejdsgang", "anvendelse.brugere",
  "opgaveenhed", "udvaelgelse",
  "perioder.uden.fra", "perioder.uden.til", "perioder.med.fra", "perioder.med.til", "perioder.indkoeringTil",
  "sammenligning", "kvalitet.faerdig", "kvalitet.opdages", "kvalitet.fejl", "kvalitet.udvaelgelse", "kompleksitet",
  "forventet.tekst", "forventet.minutterPrOpgave", "forventet.kilde.dokument", "forventet.kilde.side", "forventet.kilde.dato",
  "holdeOpMed", "andreAendringer",
]);
export const KRAEVET = Object.freeze([
  "myndighed", "ansvarlig.navn", "anvendelse.loesning", "anvendelse.arbejdsgang", "anvendelse.brugere",
  "opgaveenhed", "udvaelgelse", "perioder.uden.fra", "perioder.uden.til", "perioder.med.fra", "perioder.med.til", "perioder.indkoeringTil",
  "sammenligning", "kvalitet.faerdig", "kvalitet.opdages", "kvalitet.fejl",
  "forventet.tekst", "forventet.kilde.dokument", "forventet.kilde.dato", "holdeOpMed",
]);

export function tomPrisdel() {
  return { beloeb: null, timer: null, beloebstype: "", moms: "", art: "", hyppighed: "", fra: "", til: "", taltAndetsteds: null };
}

// En ny, tom prøve. Alle felter findes fra begyndelsen, så filen altid har samme form.
export function tomPayload() {
  return {
    myndighed: "",
    ansvarlig: { navn: "", rolle: "" },
    anvendelse: { loesning: "", arbejdsgang: "", brugere: "" },
    opgaveenhed: "",
    udvaelgelse: "",
    perioder: { uden: { fra: "", til: "" }, med: { fra: "", til: "" }, indkoeringTil: "" },
    sammenligning: "",
    kvalitet: { faerdig: "", opdages: "", fejl: "", udvaelgelse: "" },
    kompleksitet: [],
    forventet: { tekst: "", minutterPrOpgave: null, kilde: { dokument: "", side: "", dato: "" } },
    holdeOpMed: "",
    andreAendringer: "",
    maanedligMaengde: { antal: null, kilde: "", sammeArbejdsgang: null },
    pris: {
      valuta: "DKK",
      daekning: "",
      afgraensning: { fra: "", til: "", organisation: "", sammeSomMaalingen: null },
      dele: Object.fromEntries(PRISDELE.map((d) => [d.kode, tomPrisdel()])),
    },
    timesats: { kroner: null, kilde: "" },
    frigjortTid: { status: "", beskrivelse: "" },
    udgave: "lille",
    gennemgang: { dato: "", afvigelser: "" },
    medarbejdere: [],
    opgaver: [],
    slettet: [],
    laast: "",
    aendringer: [],
  };
}

export function tomOpgave() {
  return { id: "", side: "", dato: "", medarbejder: "", kompleksitet: "", udfoerelse: null, kontrol: null, genarbejde: null, kontrolleret: null, fejl: null, tilstand: "", grund: "", opdateret: "" };
}

// Læs og skriv et felt ud fra en sti som «perioder.uden.fra».
export function hent(o, sti) {
  return sti.split(".").reduce((v, k) => (v == null ? undefined : v[k]), o);
}
export function saet(o, sti, vaerdi) {
  const dele = sti.split(".");
  const sidste = dele.pop();
  const m = dele.reduce((v, k) => v[k], o);
  m[sidste] = vaerdi;
}

// Ligger opgaven uden for måleperioden for sin side? En periode, der ikke er udfyldt, siger intet.
export function udenforPeriode(o, p) {
  const per = p.perioder[o.side];
  return !!(per && per.fra && per.til && (o.dato < per.fra || o.dato > per.til));
}

// §6: uge 1 er indkøring. Registreringer med AI til og med indkøringens sidste dag (inklusiv) tæller ikke med i målingen
// af den stabiliserede arbejdsgang. Indkøringens timer hører til prisen (§8).
export function iIndkoering(o, p) {
  return o.side === "med" && !!p.perioder.indkoeringTil && o.dato <= p.perioder.indkoeringTil;
}

// Indgår opgaven i målingen? Den ene funktion, regnemodulet og registreringens gulv begge bruger (Sirius A3), så de altid
// tæller det samme. En opgave uden for sin periode bevares i prøven, men indgår ikke; heller ikke indkøringen.
export function indgaar(o, p) {
  return !udenforPeriode(o, p) && !iIndkoering(o, p);
}

export const navnPaa = (liste, kode) => (liste.find((x) => x.kode === kode) || {}).navn || "";
