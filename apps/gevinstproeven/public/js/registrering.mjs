// Gevinstprøven · registreringen (BYG-1507): afgrænsningen (MAALESAET.md §3–4), opgaverne (§5–7) og prisen og opfølgningen
// (§8, §10, §12). Laget læser og skriver prøven gennem «app» og kender ikke lageret.
import { h, laesTal, visTal, tal, dato, periode } from "./dom.mjs";
import { hent, tomOpgave, SAMMENLIGNING, TILSTANDE, GRUNDE, PRISDELE, BELOEBSTYPER, DAEKNING, FRIGJORT, GULV, navnPaa, udenforPeriode, iIndkoering } from "./model.mjs";
import { opgaveFejl, afgraensningFejl, KODE, MAKS_MINUTTER } from "./validering.mjs";
import { samletTid, gulvTal, metodeAdvarsler } from "./regn.mjs";

const JA_NEJ = [{ kode: "ja", navn: "Ja" }, { kode: "nej", navn: "Nej" }];
const MOMS = [{ kode: "uden", navn: "Uden moms" }, { kode: "med", navn: "Med moms" }];
const ART = [{ kode: "intern", navn: "Interne ressourcer" }, { kode: "udgift", navn: "En udgift" }];
const HYPPIGHED = [{ kode: "engang", navn: "Engang" }, { kode: "loebende", navn: "Løbende" }];

// Felterne i afgrænsningen, i den rækkefølge målesættet beskriver dem.
export const AFSNIT = [
  { titel: "Hvem og hvad", felter: [
    { sti: "myndighed", label: "Myndigheden", kraevet: true, max: 80 },
    { sti: "ansvarlig.navn", label: "Den ansvarlige, med navn", kraevet: true, max: 80, hjaelp: "Én navngiven person ejer den samlede prøvefil og står for resultatet." },
    { sti: "ansvarlig.rolle", label: "Den ansvarliges rolle", max: 80 },
  ] },
  { titel: "Anvendelsen", tekst: "En anvendelse er fire ting på én gang: løsningen, arbejdsgangen, hvem der bruger den, og perioden.", felter: [
    { sti: "anvendelse.loesning", label: "Løsningen", kraevet: true, max: 60, hjaelp: "Fx tale til tekst eller Copilot." },
    { sti: "anvendelse.arbejdsgang", label: "Arbejdsgangen", kraevet: true, max: 100, hjaelp: "Fx samtaler i jobcentret med færdigt notat." },
    { sti: "anvendelse.brugere", label: "Hvem der bruger den", kraevet: true, max: 80, hjaelp: "Fx tolv sagsbehandlere." },
  ] },
  { titel: "Det, der måles", felter: [
    { sti: "opgaveenhed", label: "Opgaveenheden", type: "tekstfelt", kraevet: true, hjaelp: "Den ene ting, der tælles og tages tid på, fx «én samtale med færdigt notat». Den er den samme uden og med AI." },
    { sti: "udvaelgelse", label: "Udvælgelsesreglen", type: "tekstfelt", kraevet: true, hjaelp: "Hvilke opgaver kommer med, og hvordan de vælges, fx «alle samtaler i perioden» eller «hver anden». Ikke «dem, der passer til AI»." },
  ] },
  { titel: "Perioderne", felter: [
    { sti: "perioder.uden.fra", label: "Målingen uden AI begynder", type: "dato", kraevet: true },
    { sti: "perioder.uden.til", label: "Målingen uden AI slutter", type: "dato", kraevet: true },
    { sti: "perioder.med.fra", label: "Perioden med AI begynder", type: "dato", kraevet: true, hjaelp: "Fire ugers drift med AI, indkøringen medregnet." },
    { sti: "perioder.med.til", label: "Perioden med AI slutter", type: "dato", kraevet: true },
    { sti: "perioder.indkoeringTil", label: "Indkøringen slutter", type: "dato", kraevet: true, hjaelp: "Uge 1 med AI er indkøring. Registreringer til og med denne dag tæller ikke med i målingen, men indkøringens timer hører til prisen." },
  ] },
  { titel: "Måden at sammenligne på", tekst: "Ingen af de tre måder er stærkest i sig selv. Det, der afgør, er hvor sammenlignelige opgaverne og folkene er, og hvordan de er valgt. Ingen af dem viser en årsagseffekt.", felter: [
    { sti: "sammenligning", label: "Sammenligningsmåden", type: "valg", valg: SAMMENLIGNING, kraevet: true, hjaelp: "Sammenligningsgruppe: samtidige perioder og sammenlignelige grupper. Skiftedage: samme medarbejdere, dage valgt på forhånd. Før og efter: samme opgaveenhed og gruppe, med samtidige ændringer registreret." },
  ] },
  { titel: "Kvaliteten", tekst: "De samme kriterier gælder uden og med AI.", felter: [
    { sti: "kvalitet.faerdig", label: "Hvad er en færdig og fagligt acceptabel opgave?", type: "tekstfelt", kraevet: true },
    { sti: "kvalitet.opdages", label: "Hvordan opdages en fejl?", type: "tekstfelt", kraevet: true },
    { sti: "kvalitet.fejl", label: "Hvilke fejl tælles?", type: "tekstfelt", kraevet: true },
    { sti: "kvalitet.udvaelgelse", label: "Hvis ikke alle opgaver kontrolleres: hvordan vælges de kontrollerede?", type: "tekstfelt", hjaelp: "Fx «hver tredje opgave efter dato» eller «alle opgaver fra to faste dage». Samme regel uden og med AI. Kontrolleres kun en del uden en beskrevet regel, tæller kontrollen ikke som en måling af kvaliteten." },
  ] },
  { titel: "Kompleksiteten", tekst: "Kun hvis kompleksiteten betyder meget for tiden: højst tre kategorier, defineret nu, fx enkel, almindelig og kompleks. Lad felterne stå tomme, hvis I ikke bruger kategorier.", kompleksitet: true, felter: [] },
  { titel: "Den forventede gevinst", tekst: "Det er påstanden, prøven holder op mod data, som den står i budgettet eller beslutningen.", felter: [
    { sti: "forventet.tekst", label: "Hvad budgettet eller beslutningen regner med", type: "tekstfelt", kraevet: true, max: 300 },
    { sti: "forventet.minutterPrOpgave", label: "Den forventede gevinst i minutter pr. opgave, hvis den kan siges sådan", type: "tal", negativ: true },
    { sti: "forventet.kilde.dokument", label: "Kilden: dokumentet", kraevet: true, max: 100 },
    { sti: "forventet.kilde.side", label: "Kilden: side", max: 60 },
    { sti: "forventet.kilde.dato", label: "Kilden: dato", type: "dato", kraevet: true },
  ] },
  { titel: "Før I måler", felter: [
    { sti: "holdeOpMed", label: "Det arbejde, I vil holde op med, hvis gevinsten kommer", type: "tekstfelt", kraevet: true, hjaelp: "Uden det kan frigjort tid ikke følges." },
    { sti: "andreAendringer", label: "Hvad ellers ændrer sig i perioden", type: "tekstfelt", max: 500, hjaelp: "Fx ny lov, nye kolleger, ferie eller en omlægning. Det står på resultatsiden, fordi det kan forklare forskellen." },
  ] },
];

const PRISFELTER = (kode) => [
  { sti: `pris.dele.${kode}.beloeb`, label: "Beløb i kr.", type: "tal", hjaelp: "Lad feltet stå tomt, hvis beløbet ikke kendes. Det bliver aldrig til nul." },
  { sti: `pris.dele.${kode}.timer`, label: "Timer", type: "tal" },
  { sti: `pris.dele.${kode}.beloebstype`, label: "Beløbstype", type: "valg", valg: BELOEBSTYPER },
  { sti: `pris.dele.${kode}.moms`, label: "Moms", type: "valg", valg: MOMS },
  { sti: `pris.dele.${kode}.art`, label: "Interne ressourcer eller en udgift", type: "valg", valg: ART },
  { sti: `pris.dele.${kode}.hyppighed`, label: "Engang eller løbende", type: "valg", valg: HYPPIGHED },
  { sti: `pris.dele.${kode}.fra`, label: "Perioden begynder", type: "dato" },
  { sti: `pris.dele.${kode}.til`, label: "Perioden slutter", type: "dato" },
  ...(kode === "projekttid" ? [{ sti: "pris.dele.projekttid.taltAndetsteds", label: "Er timerne talt med andetsteds?", type: "bool" }] : []),
];

export const PRISAFSNIT = [
  { titel: "Prisens afgrænsning", tekst: "Prisen står for sig selv og bliver ikke trukket fra gevinsten. Kontrol og genarbejde står ikke som en prisdel; de er talt med i tiden.", felter: [
    { sti: "pris.afgraensning.fra", label: "Prisens periode begynder", type: "dato" },
    { sti: "pris.afgraensning.til", label: "Prisens periode slutter", type: "dato" },
    { sti: "pris.afgraensning.organisation", label: "Den organisatoriske afgrænsning", max: 60 },
    { sti: "pris.afgraensning.sammeSomMaalingen", label: "Gælder prisen den samme organisatoriske enhed og arbejdsgang, som er målt?", type: "bool", hjaelp: "Kun når svaret er ja, regnes en pris pr. frigjort time. En pris for hele forvaltningen kan ikke deles med tiden i et pilotteam." },
    { sti: "pris.daekning", label: "Prisens dækning", type: "valg", valg: DAEKNING },
  ] },
  ...PRISDELE.map((d) => ({ titel: d.navn, felter: PRISFELTER(d.kode), del: d.kode })),
  { titel: "Omregningen til en måned", tekst: "Gevinsten pr. opgave ganges med den sammenlignelige månedlige mængde af opgaver i hele den AI-understøttede arbejdsgang, ikke kun dem, hvor AI lykkedes. Resultatet er et skøn.", felter: [
    { sti: "maanedligMaengde.antal", label: "Opgaver pr. måned i den målte arbejdsgang", type: "tal" },
    { sti: "maanedligMaengde.kilde", label: "Hvor tallet kommer fra", max: 400, hjaelp: "Uden en kilde omregnes der ikke til en måned." },
    { sti: "maanedligMaengde.sammeArbejdsgang", label: "Gælder tallet den arbejdsgang, der er målt?", type: "bool" },
  ] },
  { titel: "Værdisat tid", tekst: "Valgfrit. Redskabet omregner ikke tid til kroner af sig selv. Med en timesats og dens kilde vises værdisat tid som et skøn, ikke en kontant besparelse.", felter: [
    { sti: "timesats.kroner", label: "Timesats i kr.", type: "tal" },
    { sti: "timesats.kilde", label: "Timesatsens kilde", max: 400 },
  ] },
  { titel: "Den frigjorte tid", tekst: "Hvad er der sket med den eventuelt frigjorte tid? Prøven kræver ikke, at gevinsten er hentet hjem efter fire uger. Den viser forskellen på målt og realiseret.", felter: [
    { sti: "frigjortTid.status", label: "Hvor langt er I?", type: "valg", valg: FRIGJORT },
    { sti: "frigjortTid.beskrivelse", label: "Kort beskrivelse", type: "tekstfelt", max: 300, hjaelp: "Fx mere tid til borgerne, kortere ventetid eller lavere udgifter." },
  ] },
  { titel: "Udgaven", felter: [
    { sti: "udgave", label: "Udgaven", type: "valg", valg: [{ kode: "lille", navn: "Gevinstprøven" }, { kode: "stor", navn: "Gevinstprøven med gennemgang" }], udenTom: true },
  ] },
];
const GENNEMGANG = { titel: "Gennemgangen", tekst: "Steven gennemgår måle- og beregningsgrundlaget sammen med jer, fx på skærmdeling. Han modtager og opbevarer ikke prøvefilen.", felter: [
  { sti: "gennemgang.dato", label: "Gennemgangens dato", type: "dato" },
  { sti: "gennemgang.afvigelser", label: "Afvigelser fra metoden, som gennemgangen fandt", type: "tekstfelt", max: 200, hjaelp: "Har metoden ikke kunnet følges, står afvigelserne her og på resultatsiden." },
] };

// Feltets navn, som det står i loggen over ændringer.
export const FELTNAVNE = Object.fromEntries([...AFSNIT, ...PRISAFSNIT, GENNEMGANG].flatMap((a) => a.felter.map((f) => [f.sti, a.del ? `${a.titel}: ${f.label.toLowerCase()}` : f.label])).concat([["kompleksitet", "Kompleksitetens kategorier"]]));

const idFor = (sti) => `f-${sti.replace(/\./g, "-")}`;

// Ét felt bundet til prøven. En ændring gemmes med det samme; et ugyldigt tal gemmes ikke.
export function felt(app, def, { laast = false } = {}) {
  const id = idFor(def.sti);
  const v = hent(app.p(), def.sti);
  const fejl = h("p", { class: "fejl", id: `${id}-fejl`, hidden: true });
  const taeller = def.max && def.max <= 500 ? h("p", { class: "taeller", id: `${id}-t` }, `${String(v ?? "").length} af ${def.max} tegn`) : null;
  const beskrevet = [def.hjaelp ? `${id}-hj` : null, taeller ? `${id}-t` : null, `${id}-fejl`].filter(Boolean).join(" ");
  const faelles = { id, "aria-describedby": beskrevet, disabled: laast, "aria-required": def.kraevet ? "true" : null };
  let input;
  if (def.type === "tekstfelt") input = h("textarea", { ...faelles, rows: 3, maxlength: def.max || 4000, value: v ?? "" });
  else if (def.type === "dato") input = h("input", { ...faelles, type: "date", value: v || "" });
  else if (def.type === "tal") input = h("input", { ...faelles, type: "text", inputmode: "decimal", autocomplete: "off", value: visTal(v) });
  else if (def.type === "valg") input = h("select", faelles, def.udenTom ? null : h("option", { value: "" }, "Vælg"), def.valg.map((x) => h("option", { value: x.kode, selected: x.kode === v }, x.navn)));
  else if (def.type === "bool") input = h("select", faelles, h("option", { value: "" }, "Vælg"), JA_NEJ.map((x) => h("option", { value: x.kode, selected: (v === true && x.kode === "ja") || (v === false && x.kode === "nej") }, x.navn)));
  else input = h("input", { ...faelles, type: "text", maxlength: def.max || 4000, value: v ?? "" });
  if (taeller) input.addEventListener("input", () => { taeller.textContent = `${input.value.length} af ${def.max} tegn`; });
  input.addEventListener("change", () => {
    let ny = input.value;
    if (def.type === "tal") {
      const r = laesTal(ny);
      if (!r.ok || (r.v !== null && r.v < 0 && !def.negativ)) {
        fejl.textContent = "Skriv et tal, fx 12 eller 12,5. Lad feltet stå tomt, hvis tallet ikke kendes.";
        fejl.hidden = false;
        input.setAttribute("aria-invalid", "true");
        return;
      }
      ny = r.v;
    } else if (def.type === "bool") ny = ny === "ja" ? true : ny === "nej" ? false : null;
    else if (def.type !== "valg" && def.type !== "dato") ny = ny.trim();
    fejl.hidden = true;
    input.removeAttribute("aria-invalid");
    app.aendr(def.sti, ny);
  });
  return h("div", { class: `felt${def.type === "tekstfelt" ? " bred" : ""}` },
    h("label", { for: id }, def.label, def.kraevet ? h("span", { class: "kr" }, " (skal udfyldes)") : null),
    def.hjaelp ? h("p", { class: "hj", id: `${id}-hj` }, def.hjaelp) : null,
    input, taeller, fejl);
}

function afsnit(app, a, laast = false) {
  return h("section", { class: "afsnit", "aria-labelledby": `a-${a.titel.replace(/\W+/g, "")}` },
    h("h2", { id: `a-${a.titel.replace(/\W+/g, "")}` }, a.titel),
    a.tekst ? h("p", { class: "intro" }, a.tekst) : null,
    a.kompleksitet ? kompleksitet(app, laast) : null,
    h("div", { class: "felter" }, a.felter.map((f) => felt(app, f))));
}

function kompleksitet(app, laast) {
  const k = app.p().kompleksitet;
  const brugt = app.p().opgaver.some((o) => o.kompleksitet);
  const laes = () => [...rod.querySelectorAll("input")].map((i) => i.value.trim()).filter((x, i, a) => x && a.indexOf(x) === i);
  const rod = h("div", { class: "felter" }, [0, 1, 2].map((i) => h("div", { class: "felt" },
    h("label", { for: `f-kompleksitet-${i}` }, `Kategori ${i + 1}`),
    h("input", { id: `f-kompleksitet-${i}`, type: "text", maxlength: 60, value: k[i] || "", disabled: laast && brugt, onchange: () => app.aendr("kompleksitet", laes()) }))));
  return h("div", {}, laast && brugt ? h("p", { class: "hj" }, "Kategorierne kan ikke ændres, når der er registreret opgaver med dem.") : null, rod);
}

// Afgrænsningen (§3–4).
export function visAfgraensning(app) {
  const p = app.p();
  const mangler = afgraensningFejl(p);
  return h("div", {},
    h("h1", { tabindex: "-1" }, "Afgræns anvendelsen, før der måles"),
    h("p", { class: "lead" }, "Skriv det ned, før den første opgave registreres. Når den første registrering er gemt, er afgrænsningen låst: en ændring bagefter står med dato på resultatsiden."),
    metodeAdvarsler(p).includes("sammenligningsgruppe_uden_samme_periode") ? h("p", { class: "note advar" }, "Sammenligningsgruppen er valgt, men perioderne uden og med AI ligger ikke samtidig efter indkøringen. En sammenligningsgruppe måles i samme periode.") : null,
    p.laast ? h("p", { class: "note" }, `Afgrænsningen er låst siden ${dato(p.laast.slice(0, 10))}. I kan stadig rette, men hver ændring skrives i prøven og står på resultatsiden.`) : null,
    mangler.length ? h("div", { class: "note advar", role: "note" }, h("p", {}, `Før der kan registreres, mangler ${mangler.length === 1 ? "ét felt" : `${mangler.length} felter`}:`),
      h("ul", {}, mangler.map((e) => h("li", {}, h("a", { href: `#${idFor(e.felt)}`, onclick: (ev) => { ev.preventDefault(); document.getElementById(idFor(e.felt))?.focus(); } }, FELTNAVNE[e.felt] || e.felt), e.besked === "skal udfyldes, før der måles" ? null : ` ${e.besked}`)))) : h("p", { class: "note ok" }, "Afgrænsningen er udfyldt. I kan begynde at registrere."),
    AFSNIT.map((a) => afsnit(app, a, !!p.laast)),
    h("p", { class: "acts" }, h("a", { class: "btn", href: "#registrering" }, "Videre til registreringen")));
}

// Medarbejdernes bogstavkoder.
function naesteKode(koder) {
  const alfabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZÆØÅ";
  for (let n = 1; n <= 2; n++) {
    const alle = n === 1 ? [...alfabet] : [...alfabet].flatMap((a) => [...alfabet].map((b) => a + b));
    const fri = alle.find((k) => !koder.includes(k));
    if (fri) return fri;
  }
  return null;
}

function medarbejdere(app) {
  const p = app.p();
  const brugt = new Set(p.opgaver.map((o) => o.medarbejder));
  return h("section", { class: "afsnit", "aria-labelledby": "a-medarbejdere" },
    h("h2", { id: "a-medarbejdere" }, "Medarbejderne"),
    h("p", { class: "intro" }, "Medarbejderne står med bogstaver, ikke navne. I et lille team kan et bogstav stadig pege på en person, og det skal medarbejderne vide. Fortæl også MED-udvalget, at I måler arbejdstid på én opgavetype i fire uger, og at resultatet handler om anvendelsen, ikke om den enkelte medarbejder."),
    h("p", { class: "intro" }, "Den ansvarlige fordeler bogstaverne her, før kopier af prøvefilen sendes ud til medarbejderne. To medarbejdere må ikke selv tage det samme bogstav."),
    h("ul", { class: "koder" }, p.medarbejdere.map((k) => h("li", {}, h("span", { class: "kode" }, k),
      brugt.has(k) ? null : h("button", { type: "button", class: "lnk", "aria-label": `Fjern ${k}`, onclick: () => { app.aendr("medarbejdere", p.medarbejdere.filter((x) => x !== k)); app.vis(undefined, { fokus: "tilfoej-medarbejder" }); app.besked(`Medarbejder ${k} er fjernet.`); } }, "Fjern")))),
    h("p", {}, h("button", { type: "button", class: "btn g", id: "tilfoej-medarbejder", onclick: () => { const k = naesteKode(p.medarbejdere); if (k && KODE.test(k)) { app.aendr("medarbejdere", [...p.medarbejdere, k]); app.vis(undefined, { fokus: "tilfoej-medarbejder" }); app.besked(`Medarbejder ${k} er tilføjet.`); } } }, "Tilføj en medarbejder")));
}

// Formularen til én opgave. «rettes» er en opgave, der rettes; ellers en ny.
function opgaveForm(app, rettes, forrige) {
  const p = app.p();
  const o = rettes ? structuredClone(rettes) : { ...tomOpgave(), side: forrige?.side || "uden", dato: forrige?.dato || "", medarbejder: forrige?.medarbejder || "", kompleksitet: forrige?.kompleksitet || "", kontrolleret: forrige?.kontrolleret ?? null };
  const fejlliste = h("div", { class: "note advar", role: "alert", hidden: true });
  const f = {};
  const vaelg = (id, label, valg, v, hj) => h("div", { class: "felt" }, h("label", { for: id }, label), hj ? h("p", { class: "hj", id: `${id}-hj` }, hj) : null,
    (f[id] = h("select", { id, "aria-describedby": hj ? `${id}-hj` : null }, h("option", { value: "" }, "Vælg"), valg.map((x) => h("option", { value: x.kode, selected: x.kode === v }, x.navn)))));
  const minut = (id, label, v) => h("div", { class: "felt smal" }, h("label", { for: id }, label), (f[id] = h("input", { id, type: "text", inputmode: "decimal", autocomplete: "off", value: visTal(v), "aria-describedby": "o-tider-hj" })));
  const tilstandFelt = h("div", { class: "felter" });
  const visTilstand = () => {
    const side = f["o-side"].value;
    tilstandFelt.hidden = side !== "med";
    const grunde = GRUNDE[f["o-tilstand"]?.value];
    f["o-grund-boks"].hidden = !grunde;
    f["o-grund"].replaceChildren(h("option", { value: "" }, "Vælg"), (grunde || []).map((g) => h("option", { value: g.kode, selected: g.kode === o.grund }, g.navn)));
  };
  const visFejlFelt = () => { f["o-fejl-boks"].hidden = f["o-kontrolleret"].value !== "ja"; };

  const form = h("form", { class: "opgave", novalidate: true, "aria-labelledby": "o-titel" },
    h("h2", { id: "o-titel" }, rettes ? "Ret opgaven" : "Registrér en opgave"),
    fejlliste,
    h("div", { class: "felter" },
      vaelg("o-side", "Side af sammenligningen", [{ kode: "uden", navn: "Uden AI" }, { kode: "med", navn: "Med AI" }], o.side),
      h("div", { class: "felt" }, h("label", { for: "o-dato" }, "Dato"), (f["o-dato"] = h("input", { id: "o-dato", type: "date", value: o.dato }))),
      vaelg("o-medarbejder", "Medarbejder", p.medarbejdere.map((k) => ({ kode: k, navn: k })), o.medarbejder),
      p.kompleksitet.length ? vaelg("o-kompleksitet", "Kompleksitet", p.kompleksitet.map((k) => ({ kode: k, navn: k })), o.kompleksitet) : null),
    h("fieldset", { class: "tider" }, h("legend", {}, "Tid i minutter"),
      h("p", { class: "hj", id: "o-tider-hj" }, "Aktiv medarbejdertid for alle, der bidrager til opgaven. De tre tider overlapper ikke. Lad et felt stå tomt, hvis tiden ikke er målt: så er opgaven ikke målt, og tiden bliver aldrig til nul."),
      h("div", { class: "felter" }, minut("o-udfoerelse", "Udførelse", o.udfoerelse), minut("o-kontrol", "Faglig kontrol", o.kontrol), minut("o-genarbejde", "Genarbejde", o.genarbejde))),
    h("div", { class: "felter" },
      vaelg("o-kontrolleret", "Blev opgaven kontrolleret?", JA_NEJ, o.kontrolleret === true ? "ja" : o.kontrolleret === false ? "nej" : ""),
      (f["o-fejl-boks"] = vaelg("o-fejl", "Blev der fundet en fejl?", JA_NEJ, o.fejl === true ? "ja" : o.fejl === false ? "nej" : "", "Efter kriterierne i afgrænsningen."))),
    tilstandFelt,
    h("p", { class: "acts" },
      h("button", { type: "submit", class: "btn" }, rettes ? "Gem ændringen" : "Gem opgaven"),
      rettes ? h("button", { type: "button", class: "btn g", onclick: () => app.vis() }, "Fortryd") : null));
  tilstandFelt.append(vaelg("o-tilstand", "Hvordan gik det med AI?", TILSTANDE, o.tilstand), (f["o-grund-boks"] = vaelg("o-grund", "Grunden", [], o.grund)));
  f["o-side"].addEventListener("change", visTilstand);
  f["o-tilstand"].addEventListener("change", visTilstand);
  f["o-kontrolleret"].addEventListener("change", visFejlFelt);
  visTilstand();
  visFejlFelt();

  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const fejl = [];
    const t = {};
    for (const k of ["udfoerelse", "kontrol", "genarbejde"]) {
      const r = laesTal(f[`o-${k}`].value);
      if (!r.ok) fejl.push({ felt: k, besked: "skal være et tal i minutter eller tomt" });
      else if (r.v !== null && r.v < 0) fejl.push({ felt: k, besked: "må ikke være negativ" });
      t[k] = r.ok ? r.v : null;
    }
    const side = f["o-side"].value;
    const kontrolleret = f["o-kontrolleret"].value === "ja" ? true : f["o-kontrolleret"].value === "nej" ? false : null;
    const ny = {
      ...o,
      id: o.id || app.nytId(),
      side,
      dato: f["o-dato"].value,
      medarbejder: f["o-medarbejder"].value,
      kompleksitet: f["o-kompleksitet"]?.value || "",
      ...t,
      kontrolleret,
      fejl: kontrolleret === true ? (f["o-fejl"].value === "ja" ? true : f["o-fejl"].value === "nej" ? false : null) : null,
      tilstand: side === "med" ? f["o-tilstand"].value : "",
      grund: side === "med" && GRUNDE[f["o-tilstand"].value] ? f["o-grund"].value : "",
      opdateret: app.nu(),
    };
    if (!fejl.length) fejl.push(...opgaveFejl(ny, p));
    if (fejl.length) {
      const navne = { side: "Side", dato: "Dato", medarbejder: "Medarbejder", kompleksitet: "Kompleksitet", udfoerelse: "Udførelse", kontrol: "Faglig kontrol", genarbejde: "Genarbejde", fejl: "Fejl", tilstand: "Hvordan det gik med AI", grund: "Grunden", id: "Opgave-id", opdateret: "Tidspunkt" };
      fejlliste.replaceChildren(h("p", {}, "Opgaven er ikke gemt:"), h("ul", {}, fejl.map((e) => h("li", {}, `${navne[e.felt] || e.felt} ${e.besked}.`))));
      fejlliste.hidden = false;
      fejlliste.focus?.();
      return;
    }
    // Valg 8 (Sirius): over et døgn er en advarsel, ikke et loft.
    const lang = ["udfoerelse", "kontrol", "genarbejde"].filter((k) => typeof ny[k] === "number" && ny[k] > MAKS_MINUTTER);
    if (lang.length && !globalThis.confirm(`En tid er over ${MAKS_MINUTTER.toLocaleString("da-DK")} minutter, altså mere end et døgn. Gem opgaven alligevel?`)) return;
    app.gemOpgave(ny);
    app.vis(undefined, { forrige: ny, fokus: "o-udfoerelse" });
    const s = app.p().opgaver;
    app.besked(`Opgaven er gemt. ${s.filter((x) => x.side === "uden").length} uden AI og ${s.filter((x) => x.side === "med").length} med AI.`);
  });
  fejlliste.setAttribute("tabindex", "-1");
  return form;
}

// Listen over opgaver, nyeste dato først.
function opgaveliste(app) {
  const p = app.p();
  const liste = [...p.opgaver].sort((a, b) => b.dato.localeCompare(a.dato) || b.opdateret.localeCompare(a.opdateret));
  const jn = (v) => (v === true ? "ja" : v === false ? "nej" : "–");
  return h("section", { class: "afsnit", "aria-labelledby": "a-opgaver" },
    h("h2", { id: "a-opgaver" }, `Registrerede opgaver (${p.opgaver.length})`),
    liste.length ? h("div", { class: "rul", tabindex: "0", role: "region", "aria-label": "Registrerede opgaver" }, h("table", { class: "tabel opgaver" },
      h("thead", {}, h("tr", {}, ["Dato", "Side", "Medarb.", "Udførelse", "Kontrol", "Genarb.", "I alt", "Kontrolleret", "Fejl", "Med AI"].map((x) => h("th", { scope: "col" }, x)), h("th", { scope: "col" }, h("span", { class: "vh" }, "Handlinger")))),
      h("tbody", {}, liste.map((o) => {
        const ude = udenforPeriode(o, p);
        return h("tr", {},
          h("td", {}, o.dato, ude ? h("span", { class: "m m-ikke" }, "uden for perioden, udeladt") : null, iIndkoering(o, p) ? h("span", { class: "m m-andet" }, "indkøring") : null),
          h("td", {}, o.side === "uden" ? "Uden AI" : "Med AI"),
          h("td", {}, o.medarbejder),
          ...[o.udfoerelse, o.kontrol, o.genarbejde, samletTid(o)].map((x) => h("td", { class: "tal" }, tal(x))),
          h("td", {}, jn(o.kontrolleret)), h("td", {}, jn(o.fejl)),
          h("td", {}, o.side === "med" ? navnPaa(TILSTANDE, o.tilstand) : ""),
          h("td", { class: "handl" },
            h("button", { type: "button", class: "lnk", "aria-label": `Ret opgaven fra ${o.dato}, medarbejder ${o.medarbejder}`, onclick: () => app.vis(undefined, { rettes: o.id, fokus: "o-titel" }) }, "Ret"),
            h("button", { type: "button", class: "lnk", "aria-label": `Slet opgaven fra ${o.dato}, medarbejder ${o.medarbejder}`, onclick: () => { if (globalThis.confirm(`Slet opgaven fra ${o.dato} (medarbejder ${o.medarbejder})?`)) { app.sletOpgave(o.id); app.vis(); app.besked("Opgaven er slettet."); } } }, "Slet")));
      })))) : h("p", { class: "intro" }, "Der er ikke registreret nogen opgaver endnu."));
}

// Status for gulvet, så den ansvarlige kan se, hvor langt hver side er.
function gulvstatus(p) {
  // Samme tal som regnemodulet: gulvTal bruger den fælles regel for, hvad der indgår (Sirius A3).
  const g = gulvTal(p);
  const tael = (side) => g[side];
  const raekke = (navn, s) => h("tr", {}, h("th", { scope: "row" }, navn), ...["opgaver", "medarbejdere", "dage"].map((k) => h("td", { class: `tal${s[k] >= GULV[k] ? " ok" : ""}` }, `${s[k]} af ${GULV[k]}`)));
  return h("section", { class: "afsnit", "aria-labelledby": "a-gulv" },
    h("h2", { id: "a-gulv" }, "Gulvet"),
    h("p", { class: "intro" }, "Pr. side mindst 30 målte opgaver, 5 medarbejdere og 5 arbejdsdage. Under gulvet viser resultatet de registrerede værdier, men ingen samlet gevinst. Gulvet er et praktisk minimum, ikke en statistisk garanti; hvor arbejdet varierer meget, anbefales 60 til 100 opgaver pr. side."),
    h("div", { class: "rul" }, h("table", { class: "tabel smal" }, h("thead", {}, h("tr", {}, h("th", {}, h("span", { class: "vh" }, "Side")), h("th", { scope: "col" }, "Opgaver"), h("th", { scope: "col" }, "Medarbejdere"), h("th", { scope: "col" }, "Arbejdsdage"))),
      h("tbody", {}, raekke("Uden AI", tael("uden")), raekke("Med AI, efter indkøringen", tael("med"))))));
}

// Registreringen (§5–7).
export function visRegistrering(app, { rettes, forrige } = {}) {
  const p = app.p();
  const mangler = afgraensningFejl(p);
  const opg = rettes ? p.opgaver.find((o) => o.id === rettes) : null;
  return h("div", {},
    h("h1", { tabindex: "-1" }, "Registrér opgaverne"),
    h("p", { class: "lead" }, mangler.length ? "Ingen navne på borgere, ingen CPR-numre og intet sagsindhold." : `Uden AI: ${periode(p.perioder.uden.fra, p.perioder.uden.til)}. Med AI: ${periode(p.perioder.med.fra, p.perioder.med.til)}, indkøringen til og med ${dato(p.perioder.indkoeringTil)}. Ingen navne på borgere, ingen CPR-numre og intet sagsindhold.`),
    medarbejdere(app),
    mangler.length ? h("div", { class: "note advar" }, h("p", {}, "Afgrænsningen skal udfyldes, før der kan registreres. "), h("p", {}, h("a", { href: "#afgraensning" }, "Gå til afgrænsningen"))) :
      !p.medarbejdere.length ? h("p", { class: "note advar" }, "Tilføj medarbejderne, før der kan registreres.") : opgaveForm(app, opg, forrige),
    gulvstatus(p),
    opgaveliste(app));
}

// Prisen og opfølgningen (§8, §10, §12).
export function visPris(app) {
  const p = app.p();
  return h("div", {},
    h("h1", { tabindex: "-1" }, "Prisen i sine dele og opfølgningen"),
    h("p", { class: "lead" }, "For hver del: beløb eller timer, beløbstype, moms, om det er interne ressourcer eller en udgift, og perioden. En del, der ikke kendes, står som ikke kendt. Den bliver aldrig til nul."),
    PRISAFSNIT.map((a) => afsnit(app, a, false)),
    p.udgave === "stor" ? afsnit(app, GENNEMGANG, false) : null,
    h("p", { class: "acts" }, h("a", { class: "btn", href: "#resultat" }, "Se resultatet")));
}
