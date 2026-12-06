// Gevinstprøven · regnemodulet (BYG-1507). Regnereglerne fra MAALESAET.md v1 §9, metodeversion 1.0.
// Rene funktioner: ingen DOM, intet lager, intet netværk. Samme input giver samme output, og hvert tal på resultatsiden
// regnes her fra registreringerne. Resultatfelter i en importeret fil bruges aldrig (§13).
// Modulet returnerer tal og koder; ordene står i resultat.mjs.
import { GULV, METODE, PRISDELE, TILSTANDE, udenforPeriode } from "./model.mjs";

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

// §6: uge 1 er indkøring. Registreringer med AI til og med indkøringens sidste dag tæller ikke med i målingen af den
// stabiliserede arbejdsgang. Indkøringens timer hører til prisen (§8).
export function iIndkoering(o, p) {
  return o.side === "med" && !!p.perioder.indkoeringTil && o.dato <= p.perioder.indkoeringTil;
}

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
    fejl,
    fejlAndel: kontrolleret.length ? fejl / kontrolleret.length : null,
    gulv: { ...gulv, naaet: gulv.opgaver && gulv.medarbejdere && gulv.dage },
  };
}

const dageI = (fra, til) => Math.round((Date.parse(`${til}T00:00:00Z`) - Date.parse(`${fra}T00:00:00Z`)) / 86400000) + 1;
const MAANED_DAGE = 365.25 / 12;

// Regel 10 og §8: prisen i sine dele og pris pr. frigjort time. Pris pr. frigjort time kun ved en gevinst, der står
// alene (regel 6): er tidsforskellen nul eller negativ, steg fejlene, eller er kvaliteten ikke målt, beregnes den ikke.
export function pris(p, maaned, konklusion = "gevinst") {
  const af = p.pris.afgraensning;
  const dele = PRISDELE.map((d) => {
    const x = p.pris.dele[d.kode];
    const kendt = x.beloeb !== null || x.timer !== null;
    return { kode: d.kode, ...x, kendt };
  });
  const prTime = { beregnet: false, grund: "" };
  const med = dele.filter((d) => d.beloeb !== null && !(d.kode === "projekttid" && d.taltAndetsteds === true));
  if (konklusion === "ingen_gevinst") prTime.grund = "ingen_positiv_gevinst";
  else if (konklusion === "tid_fejl_steget" || konklusion === "tid_kvalitet_ikke_maalt") prTime.grund = "tid_staar_ikke_alene";
  else if (!maaned) prTime.grund = "ingen_maanedlig_kapacitet";
  else if (!(maaned.minutter > 0)) prTime.grund = "ingen_positiv_gevinst";
  else if (!af.fra || !af.til || af.til < af.fra) prTime.grund = "ingen_prisperiode";
  else if (!med.length) prTime.grund = "ingen_kendte_beloeb";
  else if (med.some((d) => d.fra !== af.fra || d.til !== af.til)) prTime.grund = "uens_perioder";
  else if (med.some((d) => !d.beloebstype)) prTime.grund = "mangler_beloebstype";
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
      med: med.map((d) => d.kode),
      udeladt: dele.filter((d) => !med.includes(d)).map((d) => d.kode),
    });
  }
  return { dele, daekning: p.pris.daekning, afgraensning: af, prTime };
}

// Hele beregningen af én prøve.
export function beregn(p) {
  const uden = p.opgaver.filter((o) => o.side === "uden");
  const medAlle = p.opgaver.filter((o) => o.side === "med");
  const indkoering = medAlle.filter((o) => iIndkoering(o, p));
  const med = medAlle.filter((o) => !iIndkoering(o, p));
  const U = side(uden);
  const M = side(med);
  const tilstande = Object.fromEntries(TILSTANDE.map((t) => [t.kode, med.filter((o) => o.tilstand === t.kode).length]));
  const gulvNaaet = U.gulv.naaet && M.gulv.naaet;

  // Regel 6: fejl blandt de opgaver, der faktisk blev kontrolleret. Ingen samlet score.
  const kvalitet = !U.kontrolleret || !M.kontrolleret ? "ikke_maalt" : M.fejlAndel > U.fejlAndel ? "steget" : "ikke_steget";

  // Regel 4 og 12: kapacitetsgevinst pr. opgave = gennemsnitlig samlet tid uden AI − med AI, kun over gulvet.
  // Kontroltiden er med i begge sider og trækkes ikke fra igen.
  let tid = null;
  if (gulvNaaet) {
    const prOpgave = U.gennemsnit - M.gennemsnit;
    const medianForskel = U.median - M.median;
    tid = { prOpgave, medianForskel, modsat: fortegn(prOpgave) !== fortegn(medianForskel) };
  }

  // Overskriften: under gulvet, ingen gevinst (nul eller negativ), en tidsforskel, der ikke kan stå alene, eller en gevinst.
  const konklusion = !tid ? "utilstraekkeligt" : tid.prOpgave <= 0 ? "ingen_gevinst" : kvalitet === "ikke_steget" ? "gevinst" : kvalitet === "steget" ? "tid_fejl_steget" : "tid_kvalitet_ikke_maalt";

  // Regel 5: kapacitet pr. måned = gevinst pr. opgave × den sammenlignelige månedlige mængde i hele arbejdsgangen. Skønnet.
  // Kun ved en positiv tidsforskel: ved nul eller merforbrug står forskellen pr. opgave alene (Harukis gennemgang af #146).
  const antal = p.maanedligMaengde.antal;
  const maaned = tid && tid.prOpgave > 0 && typeof antal === "number" && antal > 0 ? { minutter: tid.prOpgave * antal, timer: (tid.prOpgave * antal) / 60, antal } : null;

  // Regel 9: værdisat tid kun med en timesats, der har en kilde. Skønnet, ikke en kontant besparelse.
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
    // Registreringer uden for deres sides måleperiode. De tæller med; redskabet siger det ved import og på resultatsiden.
    udenforPeriode: { uden: uden.filter((o) => udenforPeriode(o, p)).length, med: medAlle.filter((o) => udenforPeriode(o, p)).length },
    gulvNaaet,
    kvalitet,
    tid,
    konklusion,
    maaned,
    vaerdisat,
    foelsomhed,
    pris: pris(p, maaned, konklusion),
  };
}
