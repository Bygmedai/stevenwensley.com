// BYG-1507: Gevinstprøvens regnemodul (apps/gevinstproeven/public/js/regn.mjs) mod regnereglerne i MAALESAET.md v1 §9
// og Sirius' acceptprøver (SIRIUS-AFGOERELSE-2026-12-06.md, afsnit H). Data er syntetiske (tests/gevinstproeven-data.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { beregn, percentil, samletTid } from "../apps/gevinstproeven/public/js/regn.mjs";
import { opgaveFejl, afgraensningFejl } from "../apps/gevinstproeven/public/js/validering.mjs";
import { tomPayload, tomOpgave } from "../apps/gevinstproeven/public/js/model.mjs";
import { maaltTekster, udenforTekst } from "../apps/gevinstproeven/public/js/resultat.mjs";
import { serie, proeve, medPris, opgave, hverdage, gennemfoert } from "./gevinstproeven-data.mjs";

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

test("en tidsforskel, der ikke står alene, kaldes ikke gevinst og giver ingen pris pr. frigjort time (Harukis fund 1)", () => {
  const u = over("uden", () => [10, 2, 0], (i) => ({ fejl: i < 3 }));
  const tilfaelde = {
    tid_fejl_steget: over("med", () => [8, 2, 0], (i) => ({ fejl: i < 8 })),
    tid_kvalitet_ikke_maalt: over("med", () => [8, 2, 0], () => ({ kontrolleret: false, fejl: null })),
  };
  for (const [konklusion, m] of Object.entries(tilfaelde)) {
    const r = beregn(proeve([...u, ...m], (p) => { medPris(p); p.timesats = { kroner: 450, kilde: "Syntetisk" }; }).payload);
    assert.equal(r.konklusion, konklusion);
    assert.equal(r.pris.prTime.beregnet, false, konklusion);
    assert.equal(r.pris.prTime.grund, "tid_staar_ikke_alene", konklusion);
    const ord = maaltTekster(r).map(([x]) => x);
    assert.deepEqual(ord.slice(0, 2), ["Tidsforskel pr. opgave: 2 minutter kortere med AI", "Tidsforskel pr. måned: 13,3 timer ved 400 opgaver"], konklusion);
    assert.doesNotMatch(ord.join(" "), /Gevinst|frigjort/, konklusion);
  }
  // Modprøve: en gevinst, der står alene, hedder gevinst og frigjort tid og har en pris pr. time.
  const g = beregn(proeve([...u, ...over("med", () => [8, 2, 0], (i) => ({ fejl: i < 2 }))], medPris).payload);
  assert.equal(g.konklusion, "gevinst");
  assert.deepEqual(maaltTekster(g).map(([x]) => x).slice(0, 2), ["Gevinst pr. opgave: 2 minutter", "Pr. måned: 13,3 timer frigjort ved 400 opgaver"]);
  assert.equal(g.pris.prTime.beregnet, true);
});

test("registreringer uden for deres måleperiode tælles og siges (Harukis fund 3)", () => {
  const u = over("uden", () => [10, 2, 0]);
  u[0] = { ...u[0], dato: "2026-02-10" }; // en opgave uden AI dateret i perioden med AI
  const r = beregn(proeve([...u, ...over("med", () => [8, 2, 0])]).payload);
  assert.deepEqual(r.udenforPeriode, { uden: 1, med: 0 });
  assert.equal(r.sider.uden.registreret, 30, "den tæller med");
  assert.match(udenforTekst(r), /^Bemærk: 1 registrering ligger uden for sin måleperiode \(uden AI 1, med AI 0\) og tæller med\.$/);
  assert.equal(udenforTekst(beregn(proeve([...over("uden", () => [10, 2, 0]), ...over("med", () => [8, 2, 0])]).payload)), null);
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

test("pris pr. frigjort time: kendte beløb over de timer, der omregnes til samme periode, og titlen kender sine dele", () => {
  const r = beregn(proeve([...over("uden", () => [10, 2, 0]), ...over("med", () => [8, 2, 0])], medPris).payload);
  const t = r.pris.prTime;
  const maaneder = 89 / (365.25 / 12); // 1. februar til 30. april 2026
  naer(t.maaneder, maaneder, "måneder");
  naer(t.timer, ((2 * 400) / 60) * maaneder, "timer");
  assert.equal(t.sum, 42000);
  naer(t.kroner, 42000 / t.timer, "kroner pr. time");
  assert.deepEqual(t.med, ["licens", "oplaering"]);
  assert.deepEqual(t.udeladt, ["anskaffelse", "projekttid", "drift"]);
  // Projekttid, der er talt med andetsteds, kommer ikke med igen.
  const p = proeve([...over("uden", () => [10, 2, 0]), ...over("med", () => [8, 2, 0])], medPris).payload;
  p.pris.dele.projekttid = { ...p.pris.dele.licens, beloeb: 5000, taltAndetsteds: true };
  assert.ok(beregn(p).pris.prTime.udeladt.includes("projekttid"));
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
  assert.deepEqual(felter({ ...ok, kontrolleret: false }), ["fejl"]);
  assert.deepEqual(felter({ ...ok, medarbejder: "Q" }), ["medarbejder"]);
  assert.deepEqual(felter({ ...ok, dato: "2026-03-10" }), ["dato"]);
  assert.deepEqual(felter({ ...ok, side: "uden", dato: "2026-01-06" }), ["tilstand"]);
  assert.deepEqual(felter({ ...ok, udfoerelse: -1 }), ["udfoerelse"]);
  assert.deepEqual(felter({ ...ok, kontrol: 1441 }), ["kontrol"]);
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
