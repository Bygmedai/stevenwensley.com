// BYG-1507: Gevinstprøvens regnemodul (apps/gevinstproeven/public/js/regn.mjs) mod regnereglerne i MAALESAET.md v1 §9
// og Sirius' acceptprøver (SIRIUS-AFGOERELSE-2026-12-06.md, afsnit H). Data er syntetiske (tests/gevinstproeven-data.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { beregn, percentil, samletTid, gulvTal } from "../apps/gevinstproeven/public/js/regn.mjs";
import { opgaveFejl, afgraensningFejl } from "../apps/gevinstproeven/public/js/validering.mjs";
import { tomPayload, tomOpgave } from "../apps/gevinstproeven/public/js/model.mjs";
import { maaltTekster, udenforTekst, konklusionstekst } from "../apps/gevinstproeven/public/js/resultat.mjs";
import { serie, proeve, medPris, opgave, hverdage, gennemfoert, PERIODER } from "./gevinstproeven-data.mjs";

const naer = (a, b, besked) => assert.ok(Math.abs(a - b) < 1e-9, `${besked}: ${a} ≠ ${b}`);
// 30 opgaver på hver side, fem medarbejdere og 15 dage: over gulvet.
const over = (side, tid, ekstra) => serie(side, 30, tid, { ekstra });

test("percentil efter én fast regel (type 7, som PERCENTIL.MEDTAG)", () => {
  assert.equal(percentil([4, 1, 3, 2], 0.25), 1.75);
  assert.equal(percentil([4, 1, 3, 2], 0.5), 2.5);
  assert.equal(percentil([4, 1, 3, 2], 0.75), 3.25);
  assert.equal(percentil([7], 0.25), 7);
  assert.equal(percentil([], 0.5), null);
});

test("H · kontroltid før og efter: ingen dobbeltregning (Sirius' eksempel: 20 − 12 = 8, ikke 2)", () => {
  const r = beregn(proeve([...over("uden", () => [16, 4, 0]), ...over("med", () => [6, 6, 0])]).payload);
  assert.equal(r.sider.uden.gennemsnit, 20);
  assert.equal(r.sider.med.gennemsnit, 12);
  assert.equal(r.tid.prOpgave, 8);
  // Genarbejdet tæller med i den samlede tid, og kontroltiden trækkes ikke fra igen.
  assert.equal(samletTid({ udfoerelse: 16, kontrol: 3, genarbejde: 1 }), 20);
});

test("H · positiv median, negativ samlet effekt: begge vises, og der er ingen gevinst", () => {
  // Sirius' eksempel: fire af fem opgaver går fra 10 til 8 minutter, den femte fra 10 til 28.
  const r = beregn(proeve([...over("uden", () => [10, 0, 0]), ...over("med", (i) => (i % 5 === 4 ? [28, 0, 0] : [8, 0, 0]))]).payload);
  assert.equal(r.tid.medianForskel, 2);
  naer(r.tid.prOpgave, -2, "gevinst pr. opgave");
  assert.equal(r.tid.modsat, true);
  assert.equal(r.konklusion, "ingen_gevinst");
});

test("H · nul eller negativ nettogevinst bevares, og der er ingen prisbrøk og ingen omregning", () => {
  for (const [u, m] of [[10, 10], [10, 13]]) {
    const r = beregn(proeve([...over("uden", () => [u, 2, 0]), ...over("med", () => [m, 2, 0])], (p) => { medPris(p); p.timesats = { kroner: 450, kilde: "Syntetisk" }; }).payload);
    assert.equal(r.tid.prOpgave, u - m);
    assert.equal(r.konklusion, "ingen_gevinst");
    // Harukis fund 2: regel 5 og 9 regnes kun ved en positiv gevinst; merforbruget pr. opgave står alene.
    assert.equal(r.maaned, null, "ingen omregning til en måned");
    assert.equal(r.vaerdisat, null, "ingen værdisat tid");
    assert.equal(r.pris.prTime.beregnet, false);
    assert.equal(r.pris.prTime.grund, "ingen_positiv_gevinst");
    const ord = maaltTekster(r).map(([x]) => x).join(" | ");
    assert.equal(ord, u === m ? "Ingen forskel pr. opgave" : "Merforbrug pr. opgave: 3 minutter");
    assert.doesNotMatch(ord, /frigjort|Gevinst|brugt ekstra|-/);
  }
});

test("A1 · en positiv tidsforskel, der ikke står alene, giver ingen afledte beløb: ingen måned, værdisat tid eller pris pr. time", () => {
  const u = over("uden", () => [10, 2, 0], (i) => ({ fejl: i < 3 }));
  const tilfaelde = {
    fejl_steget: over("med", () => [8, 2, 0], (i) => ({ fejl: i < 8 })),
    kvalitet_ikke_maalt: over("med", () => [8, 2, 0], () => ({ kontrolleret: false, fejl: null })),
  };
  for (const [grund, m] of Object.entries(tilfaelde)) {
    const r = beregn(proeve([...u, ...m], (p) => { medPris(p); p.timesats = { kroner: 450, kilde: "Syntetisk" }; }).payload);
    assert.equal(r.tid.prOpgave, 2, `${grund}: tidsforskellen vises stadig`);
    assert.equal(r.maaned, null, grund);
    assert.equal(r.vaerdisat, null, grund);
    assert.equal(r.pris.prTime.beregnet, false, grund);
    assert.equal(r.pris.prTime.grund, grund);
    assert.deepEqual(maaltTekster(r).map(([x]) => x), ["Tidsforskel pr. opgave: 2 minutter kortere med AI"], grund);
    assert.ok(r.foelsomhed && r.sider.uden.median !== null, `${grund}: følsomhed og median bevares`);
  }
  // Modprøve: en gevinst, der står alene, giver måned, værdisat tid og pris pr. time.
  const g = beregn(proeve([...u, ...over("med", () => [8, 2, 0], (i) => ({ fejl: i < 2 }))], (p) => { medPris(p); p.timesats = { kroner: 450, kilde: "Syntetisk" }; }).payload);
  assert.equal(g.konklusion, "gevinst");
  assert.deepEqual(maaltTekster(g).map(([x]) => x).slice(0, 2), ["Gevinst pr. opgave: 2 minutter", "Pr. måned: 13,3 timer frigjort ved 400 opgaver"]);
  assert.ok(g.vaerdisat && g.pris.prTime.beregnet);
});

test("S3 · delvis kvalitetskontrol uden en beskrevet udvælgelse er et utilstrækkeligt kvalitetsgrundlag", () => {
  const u = over("uden", () => [10, 2, 0], (i) => ({ kontrolleret: i === 0, fejl: i === 0 ? false : null }));
  const m = over("med", () => [8, 2, 0], (i) => ({ kontrolleret: i === 0, fejl: i === 0 ? false : null }));
  const uden = beregn(proeve([...u, ...m], medPris).payload);
  assert.equal(uden.sider.uden.kontroldaekning, 1 / 30);
  assert.equal(uden.kvalitet, "delvis_uden_regel");
  assert.equal(uden.konklusion, "tid_kvalitet_ikke_maalt");
  assert.equal(uden.maaned, null);
  assert.equal(uden.pris.prTime.grund, "kvalitet_delvis");
  // Med en beskrevet udvælgelse holdes fejlandelene op mod hinanden som ellers.
  const med = beregn(proeve([...u, ...m], (p) => { medPris(p); p.kvalitet.udvaelgelse = "Første opgave hver dag"; }).payload);
  assert.equal(med.kvalitet, "ikke_steget");
  assert.equal(med.konklusion, "gevinst");
});

// R1 (Sirius 7/12): dækningens nævner er alle registrerede opgaver i perioden efter indkøringen, samme population som
// kontrollen. En registrering uden tid og uden kontrolsvar er en ikke-kontrolleret opgave.
test("R1 · en registrering uden tid og uden kontrolsvar tæller som ikke kontrolleret i dækningen", () => {
  const u = over("uden", () => [10, 2, 0]);
  const m = over("med", () => [8, 2, 0]);
  const tom = opgave("med", "2026-02-20", "A", [null, null, null], { kontrolleret: null, fejl: null });
  const r = beregn(proeve([...u, ...m, tom], medPris).payload);
  assert.equal(r.sider.med.registreret, 31);
  assert.equal(r.sider.med.maalt, 30);
  assert.equal(r.sider.med.kontrolleret, 30);
  assert.equal(r.sider.med.kontroldaekning, 30 / 31);
  assert.equal(r.kvalitet, "delvis_uden_regel");
  assert.equal(r.konklusion, "tid_kvalitet_ikke_maalt");
  // Med en beskrevet udvælgelse står gevinsten igen.
  const r1 = beregn(proeve([...u, ...m, tom], (p) => { medPris(p); p.kvalitet.udvaelgelse = "Alle opgaver med kendt tid"; }).payload);
  assert.equal(r1.konklusion, "gevinst");
  // En målt opgave uden kontrol er stadig en delvis kontrol.
  const m2 = over("med", () => [8, 2, 0], (i) => (i === 0 ? { kontrolleret: false, fejl: null } : {}));
  const r2 = beregn(proeve([...u, ...m2], medPris).payload);
  assert.equal(r2.sider.med.kontroldaekning, 29 / 30);
  assert.equal(r2.kvalitet, "delvis_uden_regel");
});

test("A3 · en opgave uden for sin måleperiode bevares, men indgår ikke i gulv, tid, fejl og følsomhed", () => {
  const u = over("uden", (i) => (i === 0 ? [99, 2, 0] : [10, 2, 0]), (i) => ({ fejl: i === 0 }));
  u[0] = { ...u[0], dato: "2026-02-10" }; // en opgave uden AI dateret i perioden med AI
  const p = proeve([...u, ...over("med", () => [8, 2, 0])]).payload;
  const r = beregn(p);
  assert.deepEqual(r.udenforPeriode, { uden: 1, med: 0 });
  assert.equal(p.opgaver.length, 60, "bevaret i prøven");
  assert.equal(r.sider.uden.registreret, 29, "udeladt af siden");
  assert.equal(r.sider.uden.gennemsnit, 12, "den lange tid tæller ikke");
  assert.equal(r.sider.uden.fejl, 0, "dens fejl tæller ikke");
  assert.equal(r.gulvNaaet, false, "29 opgaver er under gulvet");
  assert.equal(r.konklusion, "utilstraekkeligt");
  assert.match(udenforTekst(r), /^Bemærk: 1 registrering ligger uden for sin måleperiode \(uden AI 1, med AI 0\)\. Den er bevaret i prøven, men udeladt af beregningen\.$/);
});

test("A3 · registreringen og regnemodulet tæller gulvet ens, også når afgrænsningen ændres bagefter", () => {
  const p = proeve([...over("uden", () => [10, 2, 0]), ...over("med", () => [8, 2, 0])]).payload;
  const ens = () => { const r = beregn(p); const g = gulvTal(p); assert.deepEqual(g, { uden: { opgaver: r.sider.uden.maalt, medarbejdere: r.sider.uden.medarbejdere, dage: r.sider.uden.dage }, med: { opgaver: r.sider.med.maalt, medarbejdere: r.sider.med.medarbejdere, dage: r.sider.med.dage } }); return g; };
  assert.equal(ens().uden.opgaver, 30);
  p.perioder.uden.til = "2026-01-20"; // perioden forkortes, efter der er registreret
  const g = ens();
  assert.ok(g.uden.opgaver < 30, "færre opgaver indgår");
  assert.equal(beregn(p).konklusion, "utilstraekkeligt");
  assert.equal(p.opgaver.length, 60, "intet slettes");
});

test("H · manglende kontroltid: ingen påstand om nettogevinst, og den manglende tid bliver ikke nul", () => {
  const r = beregn(proeve([...over("uden", () => [16, null, 0]), ...over("med", () => [6, 6, 0])], medPris).payload);
  assert.equal(r.sider.uden.maalt, 0);
  assert.equal(r.sider.uden.mangler.kontrol, 30);
  assert.equal(r.sider.uden.gennemsnit, null);
  assert.equal(r.tid, null);
  assert.equal(r.konklusion, "utilstraekkeligt");
  assert.equal(r.maaned, null);
  assert.equal(r.pris.prTime.beregnet, false);
});

test("H · under 30/5/5: utilstrækkeligt målegrundlag på hvert af de tre krav for sig", () => {
  const tilfaelde = {
    opgaver: [serie("uden", 29, () => [10, 2, 0]), over("med", () => [8, 2, 0])],
    medarbejdere: [serie("uden", 30, () => [10, 2, 0], { medarbejdere: ["A", "B", "C", "D"] }), over("med", () => [8, 2, 0])],
    dage: [serie("uden", 30, () => [10, 2, 0], { dage: hverdage("2026-01-05", "2026-01-08") }), over("med", () => [8, 2, 0])],
  };
  for (const [krav, [u, m]] of Object.entries(tilfaelde)) {
    const r = beregn(proeve([...u, ...m], medPris).payload);
    assert.equal(r.sider.uden.gulv[krav], false, krav);
    assert.equal(r.gulvNaaet, false, krav);
    assert.equal(r.konklusion, "utilstraekkeligt", krav);
    // Regel 12: gevinst, omregning, følsomhed og pris pr. time beregnes ikke. De registrerede værdier står stadig.
    assert.equal(r.tid, null, krav);
    assert.equal(r.maaned, null, krav);
    assert.equal(r.foelsomhed, null, krav);
    assert.equal(r.pris.prTime.beregnet, false, krav);
    assert.ok(r.sider.uden.median !== null, `${krav}: den typiske opgave vises stadig`);
  }
  // Modprøve: præcis på gulvet er nok.
  assert.equal(beregn(proeve([...over("uden", () => [10, 2, 0]), ...over("med", () => [8, 2, 0])]).payload).gulvNaaet, true);
});

test("H · mislykket AI-forsøg: ressourceforbruget regnes med i gennemsnittet med AI", () => {
  const fejlslag = (i) => (i % 3 === 0 ? { tilstand: "fravalgt", grund: "virkede_ikke" } : i % 3 === 1 ? { tilstand: "genstart" } : {});
  const r = beregn(proeve([...over("uden", () => [10, 2, 0]), ...over("med", (i) => (i % 3 === 2 ? [4, 2, 0] : [12, 3, 1]), fejlslag)]).payload);
  // Kun succeserne ville give 6 minutter; alle opgaver giver (20 · 16 + 10 · 6) / 30.
  naer(r.sider.med.gennemsnit, (20 * 16 + 10 * 6) / 30, "gennemsnit med AI");
  naer(r.tid.prOpgave, 12 - (20 * 16 + 10 * 6) / 30, "gevinst pr. opgave");
  assert.equal(r.tilstande.fravalgt, 10);
  assert.equal(r.tilstande.genstart, 10);
  assert.equal(r.tilstande.succes, 10);
});

test("indkøringen (uge 1) tæller ikke med i målingen med AI", () => {
  const indk = serie("med", 10, () => [60, 10, 10], { dage: hverdage("2026-02-02", "2026-02-06") });
  const r = beregn(proeve([...over("uden", () => [10, 2, 0]), ...indk, ...over("med", () => [8, 2, 0])]).payload);
  assert.equal(r.indkoering.registreret, 10);
  assert.equal(r.sider.med.registreret, 30);
  assert.equal(r.tid.prOpgave, 2);
});

test("H · ukendt omkostning vises ikke som nul", () => {
  const r = beregn(proeve([...over("uden", () => [10, 2, 0]), ...over("med", () => [8, 2, 0])], medPris).payload);
  const drift = r.pris.dele.find((d) => d.kode === "drift");
  assert.equal(drift.kendt, false);
  assert.equal(drift.beloeb, null);
  assert.ok(r.pris.prTime.udeladt.includes("drift"), "en ukendt del står som udeladt i pris pr. time");
});

test("H · uens perioder for pris og effekt: ingen pris pr. frigjort time", () => {
  const p = proeve([...over("uden", () => [10, 2, 0]), ...over("med", () => [8, 2, 0])], medPris).payload;
  assert.equal(beregn(p).pris.prTime.beregnet, true, "modprøve: samme periode giver en pris pr. time");
  p.pris.dele.licens.til = "2026-12-31";
  const r = beregn(p);
  assert.equal(r.pris.prTime.beregnet, false);
  assert.equal(r.pris.prTime.grund, "uens_perioder");
});

test("pris pr. frigjort time: løbende, kendte beløb over de timer, der omregnes til prisens periode; engangsudgifter står for sig", () => {
  const r = beregn(proeve([...over("uden", () => [10, 2, 0]), ...over("med", () => [8, 2, 0])], medPris).payload);
  const t = r.pris.prTime;
  const maaneder = 89 / (365.25 / 12); // 1. februar til 30. april 2026
  naer(t.maaneder, maaneder, "måneder");
  naer(t.timer, ((2 * 400) / 60) * maaneder, "timer");
  assert.equal(t.sum, 30000, "kun licensen; oplæringen er en engangsudgift");
  naer(t.kroner, 30000 / t.timer, "kroner pr. time");
  assert.deepEqual(t.med, ["licens"]);
  assert.deepEqual(t.engang, ["oplaering"]);
  assert.equal(t.beloebstype, "faktisk");
  assert.deepEqual(t.udeladt, ["anskaffelse", "oplaering", "projekttid", "drift"]);
  // Projekttid, der er talt med andetsteds, kommer ikke med igen.
  const p = proeve([...over("uden", () => [10, 2, 0]), ...over("med", () => [8, 2, 0])], medPris).payload;
  p.pris.dele.projekttid = { ...p.pris.dele.licens, beloeb: 5000, taltAndetsteds: true };
  assert.ok(beregn(p).pris.prTime.udeladt.includes("projekttid"));
});

test("S1 · intet prisforhold for en anden enhed, uforenelige beløbstyper, kun engangsudgifter eller en periode, der ikke dækker målingen", () => {
  const grund = (tilpas) => { const p = proeve([...over("uden", () => [10, 2, 0]), ...over("med", () => [8, 2, 0])], medPris).payload; tilpas(p); return beregn(p).pris.prTime; };
  assert.equal(grund(() => {}).beregnet, true, "modprøve");
  assert.equal(grund((p) => { p.pris.afgraensning.sammeSomMaalingen = false; }).grund, "anden_afgraensning");
  assert.equal(grund((p) => { p.pris.afgraensning.sammeSomMaalingen = null; }).grund, "anden_afgraensning");
  assert.equal(grund((p) => { p.pris.dele.drift = { ...p.pris.dele.licens, beloeb: 8000, beloebstype: "budget" }; }).grund, "uens_beloebstyper");
  assert.equal(grund((p) => { p.pris.dele.licens.hyppighed = "engang"; }).grund, "kun_engangsudgifter");
  assert.equal(grund((p) => { p.pris.dele.licens.hyppighed = ""; }).grund, "mangler_hyppighed");
  assert.equal(grund((p) => { p.pris.afgraensning.fra = "2026-02-15"; p.pris.dele.licens.fra = "2026-02-15"; }).grund, "periode_daekker_ikke_maalingen");
});

test("S2 · omregning til en måned kræver en kilde og den målte arbejdsgang", () => {
  const r = (tilpas) => { const p = proeve([...over("uden", () => [10, 2, 0]), ...over("med", () => [8, 2, 0])], (x) => { medPris(x); x.timesats = { kroner: 450, kilde: "Syntetisk" }; }).payload; tilpas(p); return beregn(p); };
  assert.ok(r(() => {}).maaned, "modprøve");
  const udenKilde = r((p) => { p.maanedligMaengde.kilde = ""; });
  assert.equal(udenKilde.maaned, null);
  assert.equal(udenKilde.vaerdisat, null);
  assert.equal(udenKilde.maanedGrund, "ingen_kilde");
  assert.ok(maaltTekster(udenKilde).some(([x]) => x === "Ingen omregning til en måned: opgavemængden har ingen kilde."));
  assert.equal(r((p) => { p.maanedligMaengde.sammeArbejdsgang = false; }).maanedGrund, "anden_arbejdsgang");
  assert.equal(r((p) => { p.maanedligMaengde.antal = null; }).maanedGrund, "ingen_maengde");
});

test("valg 3 og 8 · en sammenligningsgruppe i forskellige perioder og en tid over et døgn giver advarsler, ikke afvisninger", () => {
  const p = proeve([...over("uden", () => [10, 2, 0]), ...over("med", (i) => (i === 0 ? [1500, 2, 0] : [8, 2, 0]))]).payload;
  p.sammenligning = "comparison_group";
  const r = beregn(p);
  assert.deepEqual(r.advarsler, ["sammenligningsgruppe_uden_samme_periode"], "januar og februar overlapper ikke");
  assert.equal(r.overEtDoegn, 1);
  // R3 (Sirius 7/12): uden overlap er tidsforskellen ikke en gevinst, og der kommer ingen afledte tal.
  const u3 = beregn(proeve([...over("uden", () => [10, 2, 0]), ...over("med", () => [8, 2, 0])], (q) => { medPris(q); q.sammenligning = "comparison_group"; q.timesats = { kroner: 450, kilde: "Syntetisk" }; }).payload);
  assert.equal(u3.konklusion, "tid_ikke_samtidig");
  assert.equal(u3.tid.prOpgave, 2);
  assert.equal(u3.maaned, null);
  assert.equal(u3.vaerdisat, null);
  assert.equal(u3.pris.prTime.beregnet, false);
  assert.equal(u3.pris.prTime.grund, "ikke_samtidig");
  assert.ok(konklusionstekst(u3).includes("ikke målt i samme periode"));
  assert.ok(maaltTekster(u3).some(([x]) => x.startsWith("Tidsforskel pr. opgave")));
  // Haruki 7/12 (genskabt som hans fund): uden AI 26/1–6/2, med AI 2/2–27/2 med indkøring til 6/2, 15 min. uden og 25 med.
  // Perioderne overlapper kun i indkøringen. R3 prøves før fortegnet: ikke «ingen gevinst», men en tidsforskel, der ikke
  // kan stå alene, og som siger «længere».
  const langsom = proeve([...serie("uden", 40, () => [13, 2, 0], { dage: hverdage("2026-01-26", "2026-02-06") }), ...serie("med", 40, () => [23, 2, 0])], (q) => {
    medPris(q); q.sammenligning = "comparison_group"; q.timesats = { kroner: 450, kilde: "Syntetisk" };
    q.perioder.uden = { fra: "2026-01-26", til: "2026-02-06" };
  }).payload;
  const u4 = beregn(langsom);
  assert.equal(u4.konklusion, "tid_ikke_samtidig");
  assert.equal(u4.tid.prOpgave, -10);
  assert.equal(u4.maaned, null);
  assert.equal(u4.pris.prTime.grund, "ikke_samtidig");
  assert.equal(konklusionstekst(u4), "Med AI tog en opgave i gennemsnit 10 minutter længere tid end uden, når al tiden er talt med, men sammenligningsgruppen er ikke målt i samme periode som gruppen med AI. Tidsforskellen kan derfor ikke stå alene, og der regnes ingen afledte tal.");
  assert.ok(!konklusionstekst(u4).includes("kapacitetsgevinst"));
  assert.deepEqual(maaltTekster(u4).map(([x]) => x), ["Tidsforskel pr. opgave: 10 minutter længere med AI"]);
  p.perioder.uden = { fra: "2026-02-09", til: "2026-02-27" };
  assert.deepEqual(beregn(p).advarsler, [], "samme periode efter indkøringen");
  p.sammenligning = "before_after";
  p.perioder.uden = { ...PERIODER.uden };
  assert.deepEqual(beregn(p).advarsler, [], "før og efter må ligge i hver sin periode");
});

test("fejl: andel blandt kontrollerede; stiger fejlene eller mangler kvaliteten, står tiden ikke alene", () => {
  const u = over("uden", () => [10, 2, 0], (i) => ({ fejl: i < 3 }));
  const stiger = beregn(proeve([...u, ...over("med", () => [8, 2, 0], (i) => ({ fejl: i < 6 }))]).payload);
  assert.equal(stiger.sider.uden.fejlAndel, 0.1);
  assert.equal(stiger.sider.med.fejlAndel, 0.2);
  assert.equal(stiger.kvalitet, "steget");
  assert.equal(stiger.konklusion, "tid_fejl_steget");
  const ukontrolleret = beregn(proeve([...u, ...over("med", () => [8, 2, 0], () => ({ kontrolleret: false, fejl: null }))]).payload);
  assert.equal(ukontrolleret.sider.med.fejlAndel, null);
  assert.equal(ukontrolleret.konklusion, "tid_kvalitet_ikke_maalt");
  const gevinst = beregn(proeve([...u, ...over("med", () => [8, 2, 0], (i) => ({ fejl: i < 2 }))]).payload);
  assert.equal(gevinst.konklusion, "gevinst");
});

test("følsomhed: fortegnet skifter, når én medarbejder lades ude, og hovedresultatet er uændret", () => {
  // A er langsommere uden AI end alle andre; uden A er der ingen gevinst.
  const r = beregn(proeve([...over("uden", (i) => (i % 5 === 0 ? [40, 2, 0] : [10, 2, 0])), ...over("med", () => [11, 2, 0])]).payload);
  naer(r.tid.prOpgave, 5, "hovedresultatet");
  const a = r.foelsomhed.find((x) => x.medarbejder === "A");
  naer(a.prOpgave, -1, "uden A");
  assert.equal(a.skifter, true);
  assert.equal(r.foelsomhed.filter((x) => x.skifter).length, 1);
});

test("værdisat tid kræver en timesats med kilde og er en omregning af måneden", () => {
  const p = proeve([...over("uden", () => [10, 2, 0]), ...over("med", () => [8, 2, 0])], medPris).payload;
  p.timesats = { kroner: 450, kilde: "" };
  assert.equal(beregn(p).vaerdisat, null);
  p.timesats.kilde = "Syntetisk";
  naer(beregn(p).vaerdisat.kroner, ((2 * 400) / 60) * 450, "kroner");
});

test("den gennemførte syntetiske prøve: over gulvet, gevinst, indkøring og tilstande", () => {
  const r = beregn(gennemfoert().payload);
  assert.equal(r.gulvNaaet, true);
  assert.equal(r.konklusion, "gevinst");
  assert.equal(r.indkoering.registreret, 10);
  assert.deepEqual(r.tilstande, { ikke_egnet: 3, fravalgt: 5, genstart: 4, succes: 33 });
  naer(r.sider.uden.gennemsnit, 22.375, "uden AI");
  naer(r.sider.med.gennemsnit, 655 / 45, "med AI");
  assert.equal(r.pris.prTime.beregnet, true);
});

test("validering af en opgave: tilstand, grund, fejl, medarbejder og periode", () => {
  const p = proeve([]).payload;
  const ok = opgave("med", "2026-02-10", "A", [5, 2, 0]);
  assert.deepEqual(opgaveFejl(ok, p), []);
  const felter = (o) => opgaveFejl(o, p).map((e) => e.felt).sort();
  assert.deepEqual(felter({ ...ok, tilstand: "" }), ["tilstand"]);
  assert.deepEqual(felter({ ...ok, tilstand: "fravalgt", grund: "" }), ["grund"]);
  assert.deepEqual(felter({ ...ok, tilstand: "fravalgt", grund: "virkede_ikke" }), []);
  // Valg 1 (Sirius): «Løsningen var ikke tilgængelig» er en grund til fravalg, ikke til «ikke egnet».
  assert.deepEqual(felter({ ...ok, tilstand: "fravalgt", grund: "ikke_tilgaengelig" }), []);
  assert.deepEqual(felter({ ...ok, tilstand: "ikke_egnet", grund: "ikke_tilgaengelig" }), ["grund"]);
  assert.deepEqual(felter({ ...ok, kontrolleret: false }), ["fejl"]);
  assert.deepEqual(felter({ ...ok, medarbejder: "Q" }), ["medarbejder"]);
  assert.deepEqual(felter({ ...ok, dato: "2026-03-10" }), ["dato"]);
  assert.deepEqual(felter({ ...ok, side: "uden", dato: "2026-01-06" }), ["tilstand"]);
  assert.deepEqual(felter({ ...ok, udfoerelse: -1 }), ["udfoerelse"]);
  // Valg 8 (Sirius): over et døgn er en advarsel, ikke en afvisning.
  assert.deepEqual(felter({ ...ok, kontrol: 1441 }), []);
  assert.deepEqual(felter({ ...ok, dato: "2026-02-30" }), ["dato"]);
  assert.deepEqual(felter({ ...tomOpgave(), id: ok.id, side: "uden", dato: "2026-01-06", medarbejder: "A", opdateret: ok.opdateret }), [], "alle tider tomme er tilladt: ikke målt");
});

test("afgrænsningen skal stå, før der måles, og indkøringen ligger i perioden med AI", () => {
  assert.ok(afgraensningFejl(tomPayload()).length >= 15);
  const p = proeve([]).payload;
  assert.deepEqual(afgraensningFejl(p), []);
  p.perioder.indkoeringTil = "2026-03-01";
  assert.deepEqual(afgraensningFejl(p).map((e) => e.felt), ["perioder.indkoeringTil"]);
});
