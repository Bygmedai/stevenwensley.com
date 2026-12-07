// Gevinstprøven · regnemodulet (BYG-1507). Regnereglerne fra MAALESAET.md §9, metodeversion 1.1 (Sirius' review af #146).
// Rene funktioner: ingen DOM, intet lager, intet netværk. Samme input giver samme output, og hvert tal på resultatsiden
// regnes her fra registreringerne. Resultatfelter i en importeret fil bruges aldrig (§13).
// Modulet returnerer tal og koder; ordene står i resultat.mjs.
import { GULV, METODE, PRISDELE, TILSTANDE, udenforPeriode, iIndkoering, indgaar } from "./model.mjs";

export const REGLER = METODE;

// Regel 1: samlet tid pr. opgave = udførelse + kontrol + genarbejde, regnet på den enkelte registrering, før noget
// sammenfattes. Mangler én af de tre, har opgaven ingen samlet tid og tæller som ikke målt. En manglende tid bliver aldrig nul.
export function samletTid(o) {
  const t = [o.udfoerelse, o.kontrol, o.genarbejde];
  return t.every((x) => typeof x === "number" && Number.isFinite(x)) ? t[0] + t[1] + t[2] : null;
}

// Regel 2 og 3: percentil efter én fast regel, type 7 i Hyndman og Fan (1996). Det er den, regnearkenes PERCENTIL.MEDTAG
// og R's quantile() bruger: lineær interpolation mellem de to nærmeste rangpladser, h = (n − 1) · p.
// Medianen er p = 0,5, kvartilerne p = 0,25 og p = 0,75.
export function percentil(tal, p) {
  if (!tal.length) return null;
  const s = [...tal].sort((a, b) => a - b);
  const h = (s.length - 1) * p;
  const lo = Math.floor(h);
  return lo + 1 < s.length ? s[lo] + (h - lo) * (s[lo + 1] - s[lo]) : s[lo];
}

const gennemsnit = (tal) => (tal.length ? tal.reduce((a, b) => a + b, 0) / tal.length : null);
const fortegn = (x) => (x > 0 ? 1 : x < 0 ? -1 : 0);

// Indkøringen og den fælles regel for, hvad der indgår i målingen, bor i model.mjs, så registreringen bruger den samme.
export { iIndkoering, indgaar };

// Én side af sammenligningen.
export function side(opgaver) {
  const maalt = opgaver.filter((o) => samletTid(o) !== null);
  const tider = maalt.map(samletTid);
  const medarbejdere = new Set(maalt.map((o) => o.medarbejder)).size;
  const dage = new Set(maalt.map((o) => o.dato)).size;
  const kontrolleret = opgaver.filter((o) => o.kontrolleret === true);
  const fejl = kontrolleret.filter((o) => o.fejl === true).length;
  const datoer = maalt.map((o) => o.dato).sort();
  const gulv = { opgaver: maalt.length >= GULV.opgaver, medarbejdere: medarbejdere >= GULV.medarbejdere, dage: dage >= GULV.dage };
  return {
    registreret: opgaver.length,
    maalt: maalt.length,
    ikkeMaalt: opgaver.length - maalt.length,
    mangler: {
      udfoerelse: opgaver.filter((o) => o.udfoerelse === null).length,
      kontrol: opgaver.filter((o) => o.kontrol === null).length,
      genarbejde: opgaver.filter((o) => o.genarbejde === null).length,
    },
    daekning: opgaver.length ? maalt.length / opgaver.length : null,
    medarbejdere,
    dage,
    fra: datoer[0] || "",
    til: datoer[datoer.length - 1] || "",
    median: percentil(tider, 0.5),
    q1: percentil(tider, 0.25),
    q3: percentil(tider, 0.75),
    gennemsnit: gennemsnit(tider),
    kontrolleret: kontrolleret.length,
    // Kvalitetskontrollens dækning (Sirius S3 og R1): kontrollerede delt med alle registrerede opgaver i perioden efter
    // indkøringen. Nævneren er fra samme population som kontrollen, ikke kun de tidsmålte opgaver.
    kontroldaekning: opgaver.length ? kontrolleret.length / opgaver.length : null,
    fejl,
    fejlAndel: kontrolleret.length ? fejl / kontrolleret.length : null,
    gulv: { ...gulv, naaet: gulv.opgaver && gulv.medarbejdere && gulv.dage },
  };
}

const dageI = (fra, til) => Math.round((Date.parse(`${til}T00:00:00Z`) - Date.parse(`${fra}T00:00:00Z`)) / 86400000) + 1;
const naesteDag = (d) => new Date(Date.parse(`${d}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);
const MAANED_DAGE = 365.25 / 12;

// De opgaver, der indgår i målingen, delt på siderne (Sirius A3). Opgaver uden for deres periode og indkøringen er ude.
export function maalingen(p) {
  const inkl = p.opgaver.filter((o) => indgaar(o, p));
  return { uden: inkl.filter((o) => o.side === "uden"), med: inkl.filter((o) => o.side === "med") };
}

// Gulvets tal pr. side. Registreringen viser dem med den samme funktion, så den aldrig siger 30, når regnemodulet siger 29.
export function gulvTal(p) {
  const m = maalingen(p);
  const t = (os) => { const x = side(os); return { opgaver: x.maalt, medarbejdere: x.medarbejdere, dage: x.dage }; };
  return { uden: t(m.uden), med: t(m.med) };
}

// Regel 6 og Sirius S3: kvaliteten. Ingen kontrol på en side er ikke målt. Er kun en del kontrolleret, skal kommunen have
// beskrevet, hvordan de kontrollerede opgaver blev valgt; ellers er kvalitetsgrundlaget utilstrækkeligt.
export function kvalitetAf(U, M, p) {
  if (!U.kontrolleret || !M.kontrolleret) return "ikke_maalt";
  if ((U.kontrolleret < U.registreret || M.kontrolleret < M.registreret) && !p.kvalitet.udvaelgelse.trim()) return "delvis_uden_regel";
  return M.fejlAndel > U.fejlAndel ? "steget" : "ikke_steget";
}

// Valg 3 (Sirius): redskabet vurderer ikke, om grupperne er sammenlignelige, men det kan se en modstrid mellem perioderne
// og den valgte metode. En sammenligningsgruppe skal måles i samme periode, efter indkøringen.
export function metodeAdvarsler(p) {
  const a = [];
  const { uden, med, indkoeringTil } = p.perioder;
  if (p.sammenligning === "comparison_group" && uden.fra && uden.til && med.fra && med.til) {
    const medFra = indkoeringTil && indkoeringTil >= med.fra ? naesteDag(indkoeringTil) : med.fra;
    if (uden.til < medFra || uden.fra > med.til) a.push("sammenligningsgruppe_uden_samme_periode");
  }
  return a;
}

// Regel 10, §8 og Sirius S1: prisen i sine dele og pris pr. frigjort time. Forholdstallet regnes kun, når der er en gevinst,
// der står alene, og prisen dokumenteret gælder den samme anvendelse: samme organisatoriske enhed og arbejdsgang, en
// periode, der dækker målingen med AI, og et sammenhængende grundlag af løbende udgifter med samme beløbstype og moms.
// Engangsudgifter står for sig. Ved tvivl vises delene hver for sig uden forholdstal.
export function pris(p, maaned, konklusion = "gevinst", kvalitet = "ikke_steget") {
  const af = p.pris.afgraensning;
  const dele = PRISDELE.map((d) => {
    const x = p.pris.dele[d.kode];
    const kendt = x.beloeb !== null || x.timer !== null;
    return { kode: d.kode, ...x, kendt };
  });
  const prTime = { beregnet: false, grund: "" };
  const kandidater = dele.filter((d) => d.beloeb !== null && !(d.kode === "projekttid" && d.taltAndetsteds === true));
  const engang = kandidater.filter((d) => d.hyppighed === "engang");
  const med = kandidater.filter((d) => d.hyppighed !== "engang");
  const mf = p.perioder.med;
  if (konklusion === "utilstraekkeligt") prTime.grund = "under_gulvet";
  else if (konklusion === "ingen_gevinst") prTime.grund = "ingen_positiv_gevinst";
  else if (konklusion === "tid_fejl_steget") prTime.grund = "fejl_steget";
  else if (konklusion === "tid_kvalitet_ikke_maalt") prTime.grund = kvalitet === "delvis_uden_regel" ? "kvalitet_delvis" : "kvalitet_ikke_maalt";
  else if (konklusion === "tid_ikke_samtidig") prTime.grund = "ikke_samtidig";
  else if (!maaned) prTime.grund = "ingen_maanedlig_kapacitet";
  else if (af.sammeSomMaalingen !== true) prTime.grund = "anden_afgraensning";
  else if (!af.fra || !af.til || af.til < af.fra) prTime.grund = "ingen_prisperiode";
  else if (!(mf.fra && mf.til && af.fra <= mf.fra && af.til >= mf.til)) prTime.grund = "periode_daekker_ikke_maalingen";
  else if (!med.length) prTime.grund = engang.length ? "kun_engangsudgifter" : "ingen_kendte_beloeb";
  else if (med.some((d) => d.hyppighed !== "loebende")) prTime.grund = "mangler_hyppighed";
  else if (med.some((d) => d.fra !== af.fra || d.til !== af.til)) prTime.grund = "uens_perioder";
  else if (med.some((d) => !d.beloebstype)) prTime.grund = "mangler_beloebstype";
  else if (med.some((d) => d.beloebstype !== med[0].beloebstype)) prTime.grund = "uens_beloebstyper";
  else if (!med[0].moms || med.some((d) => d.moms !== med[0].moms)) prTime.grund = "uens_moms";
  else {
    const maaneder = dageI(af.fra, af.til) / MAANED_DAGE;
    const timer = (maaned.minutter / 60) * maaneder;
    const sum = med.reduce((a, d) => a + d.beloeb, 0);
    Object.assign(prTime, {
      beregnet: true,
      grund: "",
      kroner: sum / timer,
      sum,
      timer,
      maaneder,
      moms: med[0].moms,
      beloebstype: med[0].beloebstype,
      med: med.map((d) => d.kode),
      engang: engang.map((d) => d.kode),
      udeladt: dele.filter((d) => !med.includes(d)).map((d) => d.kode),
    });
  }
  return { dele, daekning: p.pris.daekning, afgraensning: af, prTime };
}

// Hele beregningen af én prøve.
export function beregn(p) {
  const { uden, med } = maalingen(p);
  const udenfor = p.opgaver.filter((o) => udenforPeriode(o, p));
  const indkoering = p.opgaver.filter((o) => !udenforPeriode(o, p) && iIndkoering(o, p));
  const U = side(uden);
  const M = side(med);
  const tilstande = Object.fromEntries(TILSTANDE.map((t) => [t.kode, med.filter((o) => o.tilstand === t.kode).length]));
  const gulvNaaet = U.gulv.naaet && M.gulv.naaet;
  const kvalitet = kvalitetAf(U, M, p);

  // Regel 4 og 12: kapacitetsgevinst pr. opgave = gennemsnitlig samlet tid uden AI − med AI, kun over gulvet.
  // Kontroltiden er med i begge sider og trækkes ikke fra igen.
  let tid = null;
  if (gulvNaaet) {
    const prOpgave = U.gennemsnit - M.gennemsnit;
    const medianForskel = U.median - M.median;
    tid = { prOpgave, medianForskel, modsat: fortegn(prOpgave) !== fortegn(medianForskel) };
  }

  // Overskriften: under gulvet, ingen gevinst (nul eller negativ), en tidsforskel, der ikke kan stå alene, eller en gevinst.
  // R3 (Sirius 7/12): en sammenligningsgruppe uden overlap mellem de effektive måleperioder efter indkøringen er ikke en
  // samtidig sammenligning. Tidsforskellen vises, men den står ikke som en gevinst, og der kommer ingen afledte tal.
  const ikkeSamtidig = metodeAdvarsler(p).includes("sammenligningsgruppe_uden_samme_periode");
  // Haruki 7/12: R3 prøves før fortegnet. Et merforbrug målt i hver sin periode kan heller ikke stå alene som «ingen gevinst».
  const konklusion = !tid ? "utilstraekkeligt" : ikkeSamtidig ? "tid_ikke_samtidig" : tid.prOpgave <= 0 ? "ingen_gevinst" : kvalitet === "steget" ? "tid_fejl_steget" : kvalitet !== "ikke_steget" ? "tid_kvalitet_ikke_maalt" : "gevinst";

  // Regel 5, Sirius A1 og S2: kapacitet pr. måned = gevinst pr. opgave × den sammenlignelige månedlige mængde i den målte
  // arbejdsgang. Kun ved en gevinst, der står alene, og kun når mængden har en kilde og gælder den målte arbejdsgang. Skønnet.
  const mg = p.maanedligMaengde;
  const maanedGrund = konklusion !== "gevinst" ? "ingen_gevinst" : !(typeof mg.antal === "number" && mg.antal > 0) ? "ingen_maengde" : !mg.kilde.trim() ? "ingen_kilde" : mg.sammeArbejdsgang !== true ? "anden_arbejdsgang" : "";
  const maaned = maanedGrund ? null : { minutter: tid.prOpgave * mg.antal, timer: (tid.prOpgave * mg.antal) / 60, antal: mg.antal };

  // Regel 9: værdisat tid kun med en omregning til måned og en timesats, der har en kilde. Skønnet, ikke en kontant besparelse.
  const sats = p.timesats;
  const vaerdisat = maaned && typeof sats.kroner === "number" && sats.kroner > 0 && sats.kilde.trim() ? { kroner: maaned.timer * sats.kroner, sats: sats.kroner } : null;

  // Regel 8: følsomhed. Én medarbejder ad gangen lades ude på begge sider. Intet slettes fra hovedresultatet.
  let foelsomhed = null;
  if (tid) {
    const maalte = [...uden, ...med].filter((o) => samletTid(o) !== null);
    const koder = [...new Set(maalte.map((o) => o.medarbejder))].sort();
    foelsomhed = koder.map((kode) => {
      const u = uden.filter((o) => o.medarbejder !== kode).map(samletTid).filter((t) => t !== null);
      const m = med.filter((o) => o.medarbejder !== kode).map(samletTid).filter((t) => t !== null);
      const prOpgave = u.length && m.length ? gennemsnit(u) - gennemsnit(m) : null;
      return { medarbejder: kode, prOpgave, skifter: prOpgave === null ? null : fortegn(prOpgave) !== fortegn(tid.prOpgave) };
    });
  }

  return {
    metode: REGLER,
    sider: { uden: U, med: M },
    indkoering: { registreret: indkoering.length },
    tilstande,
    tilstandMangler: med.filter((o) => !o.tilstand).length,
    // Registreringer uden for deres sides måleperiode: bevaret i prøven, udeladt af beregningen (Sirius A3).
    udenforPeriode: { uden: udenfor.filter((o) => o.side === "uden").length, med: udenfor.filter((o) => o.side === "med").length },
    // Valg 8 (Sirius): en tid over et døgn er en advarsel, ikke et loft.
    overEtDoegn: p.opgaver.filter((o) => [o.udfoerelse, o.kontrol, o.genarbejde].some((t) => typeof t === "number" && t > 1440)).length,
    advarsler: metodeAdvarsler(p),
    gulvNaaet,
    kvalitet,
    tid,
    konklusion,
    maaned,
    maanedGrund,
    vaerdisat,
    foelsomhed,
    pris: pris(p, maaned, konklusion, kvalitet),
  };
}
