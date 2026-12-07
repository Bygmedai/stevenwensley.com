// Gevinstprøven · resultatet (BYG-1507). Resultatsiden er ledelsens sammenfatning på én A4-side (MAALESAET.md §10);
// beregningsgrundlaget under den viser metoden, observationerne og prisens detaljer i redskabet.
// Alle tal kommer fra regn.mjs og regnes fra registreringerne hver gang. Hvert tal er mærket målt, beregnet, skønnet
// eller ikke målt (§9 regel 11), og hver prisdel faktisk, budget, skøn eller ikke kendt.
import { h, tal, kr, pct, dato, periode, kortPeriode, kortDato, tidspunkt, maerke } from "./dom.mjs";
import { beregn } from "./regn.mjs";
import { SAMMENLIGNING, TILSTANDE, PRISDELE, BELOEBSTYPER, DAEKNING, FRIGJORT, GULV, UNDERSKRIFT, IKKE_UNDERSKREVET, navnPaa } from "./model.mjs";
import { FELTNAVNE } from "./registrering.mjs";

const minutter = (x) => (x === null || x === undefined ? "ikke målt" : `${tal(x)} min.`);
const maerkTal = (x, art) => maerke(x === null || x === undefined ? "ikke målt" : art);
const abs = (x) => Math.abs(x);
const DELNAVN = Object.fromEntries(PRISDELE.map((d) => [d.kode, d.navn.toLowerCase()]));
// Første bogstav med småt, men ikke i en forkortelse som «AI».
const smaat = (s) => (/^[A-ZÆØÅ][a-zæøå]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const liste = (navne) => (navne.length < 2 ? navne.join("") : `${navne.slice(0, -1).join(", ")} og ${navne[navne.length - 1]}`);

// Overskriften i ord, efter konklusionen fra regnemodulet.
export function konklusionstekst(r) {
  const U = r.sider.uden, M = r.sider.med;
  if (r.konklusion === "utilstraekkeligt") {
    const sider = [!U.gulv.naaet ? "siden uden AI" : null, !M.gulv.naaet ? "siden med AI" : null].filter(Boolean);
    return `Utilstrækkeligt målegrundlag. Gulvet på ${GULV.opgaver} målte opgaver, ${GULV.medarbejdere} medarbejdere og ${GULV.dage} arbejdsdage er ikke nået på ${liste(sider)}. De registrerede værdier står nedenfor, men der er ingen samlet gevinst og ingen omregning til en måned.`;
  }
  const g = r.tid.prOpgave;
  if (r.konklusion === "tid_ikke_samtidig") {
    const forskel = Math.abs(g) < 0.05 ? "Med AI tog en opgave i gennemsnit lige så lang tid som uden, når al tiden er talt med" : `Med AI tog en opgave i gennemsnit ${tal(abs(g))} minutter ${g > 0 ? "kortere" : "længere"} tid end uden, når al tiden er talt med`;
    return `${forskel}, men sammenligningsgruppen er ikke målt i samme periode som gruppen med AI. Tidsforskellen kan derfor ikke stå alene, og der regnes ingen afledte tal.`;
  }
  if (r.konklusion === "ingen_gevinst") {
    return Math.abs(g) < 0.05
      ? "Ingen kapacitetsgevinst. Med AI tog en opgave i gennemsnit lige så lang tid som uden, når al tiden er talt med."
      : `Ingen kapacitetsgevinst. Med AI tog en opgave i gennemsnit ${tal(abs(g))} minutter længere end uden, når al tiden er talt med.`;
  }
  const kortere = `Med AI tog en opgave i gennemsnit ${tal(g)} minutter kortere tid end uden, når al tiden er talt med`;
  if (r.konklusion === "gevinst") return `${kortere}, og andelen af fejl steg ikke.`;
  if (r.konklusion === "tid_fejl_steget") return `${kortere}, men andelen af fejl steg fra ${pct(U.fejlAndel)} til ${pct(M.fejlAndel)}. Tidsforskellen står derfor ikke alene som en gevinst.`;
  if (r.kvalitet === "delvis_uden_regel") return `${kortere}, men kun en del af opgaverne er kontrolleret, og det er ikke beskrevet, hvordan de blev valgt. Tidsforskellen står derfor ikke alene som en gevinst.`;
  return `${kortere}, men kvaliteten er ikke målt på begge sider. Tidsforskellen står derfor ikke alene som en gevinst.`;
}

// Blokken «Målt» efter Sirius' tabel (A1): tidsforskellen pr. opgave vises altid over gulvet; omregning til måned, værdisat
// tid og pris pr. frigjort time kun ved en gevinst, der står alene. Ved nul står «ingen forskel», ved merforbrug merforbruget.
const MAANEDGRUND = {
  ingen_maengde: "der er ingen opgavemængde pr. måned",
  ingen_kilde: "opgavemængden har ingen kilde",
  anden_arbejdsgang: "det er ikke angivet, at opgavemængden gælder den målte arbejdsgang",
};
export function maaltTekster(r) {
  const g = r.tid;
  if (!g) return [["Gevinst pr. opgave: ikke beregnet, fordi gulvet ikke er nået.", "ikke målt"]];
  const ud = [];
  if (r.konklusion === "gevinst") ud.push([`Gevinst pr. opgave: ${tal(g.prOpgave)} minutter`, "beregnet"]);
  else if (r.konklusion === "ingen_gevinst") ud.push([Math.abs(g.prOpgave) < 0.05 ? "Ingen forskel pr. opgave" : `Merforbrug pr. opgave: ${tal(abs(g.prOpgave))} minutter`, "beregnet"]);
  else ud.push([Math.abs(g.prOpgave) < 0.05 ? "Tidsforskel pr. opgave: ingen" : `Tidsforskel pr. opgave: ${tal(abs(g.prOpgave))} minutter ${g.prOpgave > 0 ? "kortere" : "længere"} med AI`, "beregnet"]);
  if (r.maaned) ud.push([`Pr. måned: ${tal(r.maaned.timer)} timer frigjort ved ${tal(r.maaned.antal, 0)} opgaver`, "skønnet"]);
  else if (r.konklusion === "gevinst" && MAANEDGRUND[r.maanedGrund]) ud.push([`Ingen omregning til en måned: ${MAANEDGRUND[r.maanedGrund]}.`, "ikke målt"]);
  if (r.vaerdisat) ud.push([`Værdisat tid: ${kr(r.vaerdisat.kroner)} pr. måned ved ${kr(r.vaerdisat.sats)} i timen, ikke en kontant besparelse`, "skønnet"]);
  return ud;
}

// Registreringer uden for deres måleperiode er bevaret i prøven, men udeladt af beregningen (Sirius A3).
export function udenforTekst(r) {
  const n = r.udenforPeriode.uden + r.udenforPeriode.med;
  if (!n) return null;
  return n === 1
    ? `Bemærk: 1 registrering ligger uden for sin måleperiode (uden AI ${r.udenforPeriode.uden}, med AI ${r.udenforPeriode.med}). Den er bevaret i prøven, men udeladt af beregningen.`
    : `Bemærk: ${n} registreringer ligger uden for deres måleperiode (uden AI ${r.udenforPeriode.uden}, med AI ${r.udenforPeriode.med}). De er bevaret i prøven, men udeladt af beregningen.`;
}

// Advarslerne under «Tid og fejl»: opgaver uden for perioden, en sammenligningsgruppe uden samme periode (valg 3) og tider
// over et døgn (valg 8).
export function advarsler(r) {
  return [
    udenforTekst(r),
    r.advarsler.includes("sammenligningsgruppe_uden_samme_periode") ? "Bemærk: sammenligningsgruppen er ikke målt i samme periode efter indkøringen. En sammenligningsgruppe måles samtidig." : null,
    r.overEtDoegn ? `Bemærk: ${r.overEtDoegn} ${r.overEtDoegn === 1 ? "registrering har" : "registreringer har"} en tid over 1.440 minutter. Kontrollér ${r.overEtDoegn === 1 ? "den" : "dem"}.` : null,
  ].filter(Boolean);
}

export function modsatTekst(r) {
  if (!r.tid || !r.tid.modsat) return null;
  const m = r.tid.medianForskel;
  const medTekst = m > 0 ? `blev ${tal(m)} minutter hurtigere` : m < 0 ? `blev ${tal(abs(m))} minutter langsommere` : "tog lige så lang tid";
  return `Den typiske opgave (medianen) ${medTekst}, mens gennemsnittet peger den anden vej. Begge tal står her, fordi organisationen samlet bruger den tid, gennemsnittet viser.`;
}

// Ændringerne i afgrænsningen, samlet pr. felt: «Hvad ellers ændrer sig i perioden (3 gange, senest 13. feb. 2026)».
function aendringerKort(aendringer) {
  const pr = new Map();
  for (const a of aendringer) { const x = pr.get(a.felt) || { n: 0, senest: "" }; x.n++; if (a.tidspunkt > x.senest) x.senest = a.tidspunkt; pr.set(a.felt, x); }
  const alle = [...pr].map(([felt, x]) => `${FELTNAVNE[felt] || felt} (${x.n === 1 ? "én gang" : `${x.n} gange`}, ${x.n === 1 ? "" : "senest "}${kortDato(x.senest.slice(0, 10))})`);
  return alle.length > 3 ? `${alle.slice(0, 3).join("; ")} og ${alle.length - 3} ${alle.length - 3 === 1 ? "felt" : "felter"} mere` : alle.join("; ");
}

// Det, prøven ikke kan sige (§10).
export function forbehold(r) {
  return [
    "Prøven viser ikke en årsagseffekt.",
    "Prøven måler fejl efter jeres egne kriterier, ikke kvaliteten for borgeren.",
    "Kvartilerne beskriver, hvor forskellige opgaverne er. De er ikke usikkerheden på resultatet.",
    `Gulvet (${GULV.opgaver} opgaver, ${GULV.medarbejdere} medarbejdere og ${GULV.dage} dage pr. side) er et praktisk minimum, ikke en statistisk garanti.`,
    r.maaned ? `Kapaciteten pr. måned er en omregning af målingen med AI${r.sider.med.fra ? ` (${kortPeriode(r.sider.med.fra, r.sider.med.til)})` : ""}, ikke en måling over en måned eller et år.` : null,
    "Tiden er ikke omregnet til en kontant besparelse. Der er ingen lønbesparelse, ROI eller tilbagebetalingstid.",
  ].filter(Boolean);
}

const PRISGRUND = {
  ingen_maanedlig_kapacitet: "Der er ingen beregnet kapacitet pr. måned.",
  ingen_positiv_gevinst: "Kapacitetsgevinsten er nul eller negativ.",
  under_gulvet: "Gulvet er ikke nået.",
  fejl_steget: "Fejlene steg, så tidsforskellen står ikke alene som en gevinst.",
  kvalitet_ikke_maalt: "Kvaliteten er ikke målt på begge sider, så tidsforskellen står ikke alene som en gevinst.",
  kvalitet_delvis: "Kun en del af opgaverne er kontrolleret uden en beskrevet udvælgelse, så tidsforskellen står ikke alene som en gevinst.",
  ikke_samtidig: "Sammenligningsgruppen er ikke målt i samme periode, så tidsforskellen kan ikke stå alene.",
  anden_afgraensning: "Det er ikke angivet, at prisen gælder den samme organisatoriske enhed og arbejdsgang, som er målt.",
  periode_daekker_ikke_maalingen: "Prisens periode dækker ikke perioden med AI.",
  kun_engangsudgifter: "De kendte beløb er engangsudgifter, og de står for sig.",
  mangler_hyppighed: "En prisdel med beløb mangler at sige, om den er engang eller løbende.",
  uens_beloebstyper: "Prisdelene blander faktisk afholdte beløb, budget og skøn.",
  ingen_prisperiode: "Prisens periode er ikke angivet.",
  ingen_kendte_beloeb: "Ingen prisdel har et kendt beløb.",
  uens_perioder: "Prisdelene gælder ikke samme periode som prisens afgrænsning.",
  mangler_beloebstype: "En prisdel med beløb mangler sin beløbstype.",
  uens_moms: "Prisdelene er ikke opgjort på samme momsgrundlag.",
};

function prisdelTekst(d) {
  if (!d.kendt) return "ikke kendt";
  return [d.beloeb !== null ? kr(d.beloeb) : null, d.timer !== null ? `${tal(d.timer)} timer` : null].filter(Boolean).join(" og ");
}
const prisMaerke = (d) => maerke(!d.kendt ? "ikke kendt" : ({ faktisk: "faktisk", budget: "budget", skoen: "skøn" })[d.beloebstype] || "ikke kendt");

// Resultatsiden: ledelsens sammenfatning.
export function resultatside(proeve, r, sum) {
  const p = proeve.payload;
  const U = r.sider.uden, M = r.sider.med;
  const sm = SAMMENLIGNING.find((s) => s.kode === p.sammenligning);
  const raekke = (label, u, m, art) => h("tr", {}, h("th", { scope: "row" }, label), h("td", { class: "tal" }, u), h("td", { class: "tal" }, m), h("td", {}, art));
  const g = r.tid;
  return h("article", { class: "rside", id: "resultatside", "aria-labelledby": "rs-titel" },
    h("header", { class: "rs-top" },
      // Metodeversion og kontrolsum står øverst, så de aldrig ender alene på en side 2 (Harukis fund 4).
      h("p", { class: "rs-id" }, h("span", { class: "eyebrow" }, "Gevinstprøven · resultat"),
        h("span", {}, `Metodeversion ${r.metode} · kontrolsum ${sum ? sum.slice(0, 16) : "…"} · prøve ${proeve.trialId.slice(0, 8)} · udskrevet ${tidspunkt(new Date().toISOString())}`)),
      h("h2", { id: "rs-titel" }, p.anvendelse.loesning || "Anvendelsen"),
      h("p", { class: "rs-meta" }, [p.myndighed, p.anvendelse.arbejdsgang, p.anvendelse.brugere].filter(Boolean).join(" · ")),
      h("p", { class: "rs-meta" }, `Uden AI ${kortPeriode(p.perioder.uden.fra, p.perioder.uden.til)} · med AI ${kortPeriode(p.perioder.med.fra, p.perioder.med.til)}, indkøring til og med ${p.perioder.indkoeringTil ? kortDato(p.perioder.indkoeringTil) : "ikke angivet"} · ansvarlig: ${p.ansvarlig.navn}${p.ansvarlig.rolle ? `, ${p.ansvarlig.rolle}` : ""}`)),
    h("div", { class: `rs-konklusion k-${r.konklusion}` }, h("p", {}, konklusionstekst(r)), modsatTekst(r) ? h("p", {}, modsatTekst(r)) : null),
    h("div", { class: "rs-to" },
      h("section", {}, h("h3", {}, "Forventet"), h("p", {}, p.forventet.tekst, " ", maerke("forventet")),
        p.forventet.minutterPrOpgave !== null ? h("p", {}, `${tal(p.forventet.minutterPrOpgave)} minutter pr. opgave.`) : null,
        h("p", { class: "lille" }, `Kilde: ${[p.forventet.kilde.dokument, p.forventet.kilde.side ? `side ${p.forventet.kilde.side}` : null, dato(p.forventet.kilde.dato)].filter(Boolean).join(", ")}.`)),
      h("section", {}, h("h3", {}, "Målt"), maaltTekster(r).map(([t, m]) => h("p", {}, `${t} `, maerke(m))),
        // R3: sætningen om metoden siger ikke «i samme periode», når perioderne ikke overlapper.
        h("p", { class: "lille" }, !sm ? "Sammenligningsmåden er ikke valgt." : r.advarsler.includes("sammenligningsgruppe_uden_samme_periode") ? "Sammenligningsgruppe. Grupperne er målt i hver sin periode. Forskellen kan derfor også skyldes forskelle mellem perioderne og mellem grupperne." : sm.saetning))),
    h("section", {}, h("h3", {}, "Tid og fejl"),
      h("table", { class: "rs-tabel" },
        h("thead", {}, h("tr", {}, h("th", {}, h("span", { class: "vh" }, "Mål")), h("th", { scope: "col" }, "Uden AI"), h("th", { scope: "col" }, "Med AI"), h("th", { scope: "col" }, h("span", { class: "vh" }, "Mærke")))),
        h("tbody", {},
          raekke("Målte opgaver (registreret)", `${U.maalt} (${U.registreret})`, `${M.maalt} (${M.registreret})`, maerke("målt")),
          raekke("Medarbejdere og arbejdsdage", `${U.medarbejdere} og ${U.dage}`, `${M.medarbejdere} og ${M.dage}`, maerke("målt")),
          raekke("Typisk opgave (median)", minutter(U.median), minutter(M.median), maerkTal(U.median ?? M.median, "beregnet")),
          raekke("Variation (25.–75. percentil)", U.q1 === null ? "ikke målt" : `${tal(U.q1)}–${tal(U.q3)} min.`, M.q1 === null ? "ikke målt" : `${tal(M.q1)}–${tal(M.q3)} min.`, maerkTal(U.q1 ?? M.q1, "beregnet")),
          raekke("Gennemsnitlig samlet tid", minutter(U.gennemsnit), minutter(M.gennemsnit), maerkTal(U.gennemsnit ?? M.gennemsnit, "beregnet")),
          raekke("Kontrolleret", `${U.kontrolleret} af ${U.registreret} (${pct(U.kontroldaekning)})`, `${M.kontrolleret} af ${M.registreret} (${pct(M.kontroldaekning)})`, maerke("målt")),
          raekke("Fejl blandt kontrollerede", `${U.fejl} af ${U.kontrolleret} (${pct(U.fejlAndel)})`, `${M.fejl} af ${M.kontrolleret} (${pct(M.fejlAndel)})`, maerke(U.kontrolleret && M.kontrolleret ? "beregnet" : "ikke målt")))),
      h("p", { class: "lille" }, `Med AI efter indkøringen: ${TILSTANDE.map((t) => `${smaat(t.navn)} ${r.tilstande[t.kode]}`).join(" · ")}${r.tilstandMangler ? ` · uden tilstand ${r.tilstandMangler}` : ""}. Indkøringen: ${r.indkoering.registreret} registreringer, ikke med i målingen. `, maerke("målt")),
      advarsler(r).map((t) => h("p", { class: "lille advar-l" }, t))),
    h("section", {}, h("h3", {}, "Prisen i sine dele"),
      h("ul", { class: "rs-pris" }, r.pris.dele.map((d) => h("li", {}, h("span", {}, PRISDELE.find((x) => x.kode === d.kode).navn), " ", h("span", { class: "tal" }, prisdelTekst(d)), " ", prisMaerke(d)))),
      h("p", { class: "lille" }, `Dækning: ${navnPaa(DAEKNING, r.pris.daekning).toLowerCase() || "ikke angivet"} · ${kortPeriode(r.pris.afgraensning.fra, r.pris.afgraensning.til).replace("ikke målt", "periode ikke angivet")}${r.pris.afgraensning.organisation ? ` · ${r.pris.afgraensning.organisation}` : ""}. Prisen er ikke trukket fra gevinsten.`),
      r.pris.prTime.beregnet
        ? h("p", {}, `Pris pr. frigjort time (${r.pris.prTime.med.map((k) => DELNAVN[k]).join("; ")}; ${navnPaa(BELOEBSTYPER, r.pris.prTime.beloebstype).toLowerCase()}): ${kr(r.pris.prTime.kroner)} ${r.pris.prTime.moms === "med" ? "med" : "uden"} moms. ${r.pris.prTime.engang.length ? `Engangsudgifter står for sig: ${r.pris.prTime.engang.map((k) => DELNAVN[k]).join("; ")}. ` : ""}`, maerke("skønnet"))
        : h("p", { class: "lille" }, `Ingen pris pr. frigjort time. ${PRISGRUND[r.pris.prTime.grund] || ""}`)),
    // Korte tekster står i to spalter; lange i fuld bredde, så siden kan holde (Harukis fund 4).
    h("div", { class: (p.andreAendringer.length + p.frigjortTid.beskrivelse.length > 240 || p.aendringer.length) ? "rs-en" : "rs-to" },
      h("section", {}, h("h3", {}, "Det, der ellers ændrede sig"), h("p", {}, p.andreAendringer || "Intet registreret."),
        p.aendringer.length ? h("p", { class: "lille" }, `Ændret efter første registrering: ${aendringerKort(p.aendringer)}. Alle ændringer står i beregningsgrundlaget.`) : h("p", { class: "lille" }, "Afgrænsningen er ikke ændret efter den første registrering.")),
      // Sirius A1: uden en gevinst, der står alene, er det opfølgning på en forventning, ikke en realiseret effekt.
      h("section", {}, h("h3", {}, r.konklusion === "gevinst" ? "Den frigjorte tid" : "Opfølgning på den forventede gevinst"), h("p", {}, p.frigjortTid.status ? `${navnPaa(FRIGJORT, p.frigjortTid.status)}. ${p.frigjortTid.beskrivelse}` : "Ikke angivet."))),
    h("section", {}, h("h3", {}, "Det, prøven ikke kan sige"), h("ul", { class: "rs-forbehold" }, forbehold(r).map((x) => h("li", {}, x)))),
    p.udgave === "stor" ? h("section", { class: "rs-gennemgang" }, h("h3", {}, "Gennemgang af måle- og beregningsgrundlaget"),
      // Valg 6 (Sirius): redskabet hævder ikke, at gennemgangen har fundet sted. Rapporten står som ikke underskrevet.
      h("p", {}, h("span", { class: "advar-l" }, IKKE_UNDERSKREVET), ` Erklæring til underskrift: «${UNDERSKRIFT}»`),
      p.gennemgang.afvigelser ? h("p", {}, `Afvigelser: ${p.gennemgang.afvigelser}`) : null,
      h("p", { class: "rs-underskrift" }, h("span", {}, `Dato: ${dato(p.gennemgang.dato) || "                    "}`), h("span", {}, "Steven Wensley"))) : null);
}

// Beregningsgrundlaget: alt det, resultatsiden sammenfatter.
export function grundlag(proeve, r) {
  const p = proeve.payload;
  const U = r.sider.uden, M = r.sider.med;
  const tr = (label, ...celler) => h("tr", {}, h("th", { scope: "row" }, label), celler.map((c) => h("td", { class: "tal" }, c)));
  return h("section", { class: "afsnit", "aria-labelledby": "g-titel" },
    h("h2", { id: "g-titel" }, "Beregningsgrundlaget"),
    h("p", { class: "intro" }, "Det hele står også i prøvefilen. Resultaterne genberegnes altid fra registreringerne; et resultat gemmes ikke i filen."),
    udenforTekst(r) ? h("p", { class: "note advar" }, udenforTekst(r), r.udenforPeriode.uden + r.udenforPeriode.med === 1 ? " Den er markeret i listen over registrerede opgaver." : " De er markeret i listen over registrerede opgaver.") : null,
    h("h3", {}, "Siderne"),
    h("div", { class: "rul", tabindex: "0", role: "region", "aria-label": "Siderne" }, h("table", { class: "tabel" },
      h("thead", {}, h("tr", {}, h("th", {}, h("span", { class: "vh" }, "Mål")), h("th", { scope: "col" }, "Uden AI"), h("th", { scope: "col" }, "Med AI"))),
      h("tbody", {},
        tr("Registrerede opgaver", U.registreret, M.registreret),
        tr("Målte opgaver (alle tre tider)", U.maalt, M.maalt),
        tr("Dækningsgrad", pct(U.daekning), pct(M.daekning)),
        tr("Udførelse ikke målt", U.mangler.udfoerelse, M.mangler.udfoerelse),
        tr("Kontrol ikke målt", U.mangler.kontrol, M.mangler.kontrol),
        tr("Genarbejde ikke målt", U.mangler.genarbejde, M.mangler.genarbejde),
        tr("Medarbejdere", `${U.medarbejdere} (gulv ${GULV.medarbejdere})`, `${M.medarbejdere} (gulv ${GULV.medarbejdere})`),
        tr("Arbejdsdage", `${U.dage} (gulv ${GULV.dage})`, `${M.dage} (gulv ${GULV.dage})`),
        tr("Gulvet nået", U.gulv.naaet ? "ja" : "nej", M.gulv.naaet ? "ja" : "nej"),
        tr("Målingens datoer", kortPeriode(U.fra, U.til), kortPeriode(M.fra, M.til)),
        tr("Median", minutter(U.median), minutter(M.median)),
        tr("25. og 75. percentil", U.q1 === null ? "ikke målt" : `${tal(U.q1, 2)} og ${tal(U.q3, 2)}`, M.q1 === null ? "ikke målt" : `${tal(M.q1, 2)} og ${tal(M.q3, 2)}`),
        tr("Gennemsnit", minutter(U.gennemsnit), minutter(M.gennemsnit)),
        tr("Kontrollerede opgaver og fejl", `${U.kontrolleret} og ${U.fejl}`, `${M.kontrolleret} og ${M.fejl}`)))),
    h("h3", {}, "Følsomhed"),
    r.foelsomhed ? h("div", {}, h("p", { class: "intro" }, `${r.konklusion === "gevinst" ? "Gevinsten" : "Tidsforskellen"} pr. opgave, når én medarbejders registreringer ad gangen lades ude på begge sider. Intet slettes fra hovedresultatet.`),
      h("div", { class: "rul", tabindex: "0", role: "region", "aria-label": "Følsomhed" }, h("table", { class: "tabel smal" },
        h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Uden medarbejder"), h("th", { scope: "col" }, r.konklusion === "gevinst" ? "Gevinst pr. opgave" : "Tidsforskel pr. opgave"), h("th", { scope: "col" }, "Fortegnet skifter"))),
        h("tbody", {}, r.foelsomhed.map((x) => h("tr", {}, h("th", { scope: "row" }, x.medarbejder), h("td", { class: "tal" }, x.prOpgave === null ? "kan ikke beregnes" : `${tal(x.prOpgave, 2)} min.`), h("td", {}, x.skifter === null ? "–" : x.skifter ? "ja" : "nej")))))),
      h("p", {}, r.foelsomhed.some((x) => x.skifter) ? `Fortegnet skifter, når ${liste(r.foelsomhed.filter((x) => x.skifter).map((x) => x.medarbejder))} lades ude. Resultatet hviler derfor på få medarbejdere.` : "Fortegnet skifter ikke, når én medarbejder ad gangen lades ude.")) : h("p", { class: "intro" }, "Ikke beregnet, fordi gulvet ikke er nået."),
    h("h3", {}, "Prisen"),
    h("div", { class: "rul", tabindex: "0", role: "region", "aria-label": "Prisen" }, h("table", { class: "tabel" },
      h("thead", {}, h("tr", {}, ["Del", "Beløb og timer", "Beløbstype", "Moms", "Art", "Periode"].map((x) => h("th", { scope: "col" }, x)))),
      h("tbody", {}, r.pris.dele.map((d) => h("tr", {}, h("th", { scope: "row" }, PRISDELE.find((x) => x.kode === d.kode).navn), h("td", { class: "tal" }, prisdelTekst(d)), h("td", {}, d.kendt ? navnPaa(BELOEBSTYPER, d.beloebstype) || "ikke angivet" : "ikke kendt"), h("td", {}, d.moms ? `${d.moms} moms` : "–"), h("td", {}, d.art === "intern" ? "interne ressourcer" : d.art === "udgift" ? "udgift" : "–"), h("td", {}, d.fra || d.til ? periode(d.fra, d.til) : "–")))))),
    r.pris.prTime.beregnet ? h("p", {}, `Pris pr. frigjort time: ${kr(r.pris.prTime.sum)} for ${r.pris.prTime.med.map((k) => DELNAVN[k]).join("; ")} over ${tal(r.pris.prTime.timer)} frigjorte timer i prisens periode (${tal(r.pris.prTime.maaneder, 2)} måneder ganget med kapaciteten pr. måned). Ikke med: ${r.pris.prTime.udeladt.map((k) => DELNAVN[k]).join("; ") || "ingen"}.`) : null,
    h("h3", {}, "Ændringer i afgrænsningen"),
    p.aendringer.length ? h("ul", {}, p.aendringer.map((a) => h("li", {}, `${tidspunkt(a.tidspunkt)}: ${FELTNAVNE[a.felt] || a.felt} ændret fra «${a.fra}» til «${a.til}».`))) : h("p", { class: "intro" }, "Ingen."),
    h("h3", {}, "Regnereglerne"),
    h("ul", { class: "regler" },
      h("li", {}, "Samlet tid pr. opgave = udførelse + kontrol + genarbejde, regnet på hver registrering. Mangler én af de tre, er opgaven ikke målt."),
      h("li", {}, "Median og kvartiler efter én fast regel: lineær interpolation mellem de to nærmeste rangpladser (som PERCENTIL.MEDTAG i et regneark)."),
      h("li", {}, `${r.konklusion === "gevinst" ? "Kapacitetsgevinst" : "Tidsforskel"} pr. opgave = gennemsnitlig samlet tid uden AI minus med AI. Alle opgaver med AI efter indkøringen tæller, også fravalg og genstarter.`),
      h("li", {}, `Under gulvet (${GULV.opgaver} målte opgaver, ${GULV.medarbejdere} medarbejdere og ${GULV.dage} arbejdsdage pr. side) beregnes gevinst, omregning, følsomhed og pris pr. time ikke.`),
      h("li", {}, "Fejl er antal og andel blandt de opgaver, der faktisk blev kontrolleret. Stiger fejlene, eller mangler kvaliteten, står tiden ikke alene som en gevinst."),
      h("li", {}, "Kvalitetskontrollens dækning er andelen af de registrerede opgaver i perioden efter indkøringen, der blev kontrolleret. Er kun en del kontrolleret, skal udvælgelsen være beskrevet."),
      h("li", {}, "Ved en sammenligningsgruppe skal perioden uden AI og perioden med AI efter indkøringen overlappe. Gør de ikke, vises tidsforskellen, men ingen afledte tal."),
      h("li", {}, "Pris pr. frigjort time regnes kun, når konklusionen er en gevinst, og kapaciteten pr. måned kendes. Prisen skal gælde samme organisatoriske enhed og arbejdsgang som målingen, og prisperioden skal dække perioden med AI. Kun løbende prisdele med kendt beløb tæller, og de skal gælde prisperioden og have samme beløbstype og momsgrundlag. Projekttid, der er talt med andetsteds, tæller ikke. Engangsudgifter står for sig.")));
}

export async function visResultat(app) {
  const pr = app.proeve();
  const r = beregn(pr.payload);
  const sum = await app.kontrolsum();
  return h("div", {},
    h("div", { class: "rs-handl" },
      h("h1", { tabindex: "-1" }, "Resultatet"),
      h("p", { class: "lead" }, "Resultatsiden er ledelsens sammenfatning og kan udskrives på én A4-side. Vælg «Gem som PDF» i udskriftsvinduet for at få en PDF."),
      h("p", { class: "acts" }, h("button", { type: "button", class: "btn", onclick: () => globalThis.print() }, "Udskriv resultatsiden"))),
    resultatside(pr, r, sum),
    grundlag(pr, r));
}
