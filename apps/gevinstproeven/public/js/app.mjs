// Gevinstprøven · redskabet i browseren (BYG-1507). Binder de fem lag sammen: registrering, validering, regnemodul,
// lagring og resultat. Redskabet laver ingen netværkskald; CSP'en i _headers forbyder dem (connect-src 'none').
import { h, dato, kortDato, tal, tidspunkt } from "./dom.mjs";
import { tomPayload, METODE, SKEMA, AFGRAENSNING, hent, saet, udenforPeriode } from "./model.mjs";
import { lavFil, filTekst, filnavn, laesFil, flet, vaelgIndkommende, kontrolsum, kanonisk, MAKS_BYTES } from "./fil.mjs";
import { lagerVirker, gemLokalt, lokaleProever, hentLokalt, sletLokalt, sletAlle, hentNed } from "./lagring.mjs";
import { visAfgraensning, visRegistrering, visPris, FELTNAVNE } from "./registrering.mjs";
import { visResultat } from "./resultat.mjs";

const RUTER = [
  { id: "proeven", navn: "Prøven" },
  { id: "afgraensning", navn: "Afgrænsning" },
  { id: "registrering", navn: "Registrering" },
  { id: "pris", navn: "Pris og opfølgning" },
  { id: "resultat", navn: "Resultat" },
];

// Tilstanden: den åbne prøve, hvornår den sidst er gemt i browseren og som fil, og om lageret virker.
const S = { proeve: null, meta: { gemt: "", eksporteret: "" }, lager: false, uGemt: false, fejl: [], konflikter: [] };
const nu = () => new Date().toISOString();
const rute = () => (RUTER.some((r) => `#${r.id}` === location.hash) ? location.hash.slice(1) : "proeven");
const feltnavn = (sti) => FELTNAVNE[sti] || "";
const antalUdenfor = (p) => p.opgaver.filter((o) => udenforPeriode(o, p)).length;
// Sirius A3: registreringer uden for perioden bevares, men udelades af beregningen. Ental og flertal (Harukis forslag 8).
const udenforBesked = (p) => { const n = antalUdenfor(p); return !n ? "" : n === 1 ? " 1 registrering ligger uden for sin måleperiode. Den er bevaret, men udeladt af beregningen, og resultatsiden siger det." : ` ${n} registreringer ligger uden for deres måleperiode. De er bevaret, men udeladt af beregningen, og resultatsiden siger det.`; };
const flertal = (n, en, flere) => (n === 1 ? en : flere);
const somTekst = (v) => (Array.isArray(v) ? v.join(", ") : v === true ? "ja" : v === false ? "nej" : v === null || v === undefined ? "" : String(v));

function gemIBrowseren() {
  if (!S.proeve) return;
  const t = S.lager ? gemLokalt(S.proeve, S.meta, nu()) : null;
  if (t) S.meta.gemt = t;
  else if (S.lager) { S.lager = lagerVirker(); if (!S.lager) besked("Browserens lager virker ikke længere. Gem prøven som fil."); }
  visStatus();
}
function aendret() { S.uGemt = true; gemIBrowseren(); }

const app = {
  p: () => S.proeve.payload,
  proeve: () => S.proeve,
  nu,
  nytId: () => globalThis.crypto.randomUUID(),
  // Et felt ændres. Er afgrænsningen låst, skrives ændringen i prøven med tidspunkt (MAALESAET.md §3).
  aendr(sti, v) {
    const p = S.proeve.payload;
    const foer = hent(p, sti);
    if (kanonisk(foer ?? null) === kanonisk(v ?? null)) return;
    saet(p, sti, v);
    if (p.laast && AFGRAENSNING.includes(sti)) p.aendringer.push({ felt: sti, fra: somTekst(foer).slice(0, 4000), til: somTekst(v).slice(0, 4000), tidspunkt: nu() });
    aendret();
  },
  gemOpgave(o) {
    const p = S.proeve.payload;
    const i = p.opgaver.findIndex((x) => x.id === o.id);
    if (i >= 0) p.opgaver[i] = o; else p.opgaver.push(o);
    if (!p.laast) p.laast = nu();
    aendret();
  },
  // En slettet opgave huskes, så den ikke kommer igen med næste delfil (Harukis forslag 5).
  sletOpgave(id) {
    const p = S.proeve.payload;
    p.opgaver = p.opgaver.filter((o) => o.id !== id);
    if (!p.slettet.includes(id)) p.slettet.push(id);
    aendret();
  },
  vis: (r, opts) => vis(r ?? rute(), opts),
  besked,
  kontrolsum: () => kontrolsum({ schemaVersion: SKEMA, methodVersion: S.proeve.methodVersion, trialId: S.proeve.trialId, createdAt: S.proeve.createdAt, payload: S.proeve.payload }),
};

let beskedTimer;
function besked(tekst) {
  const b = document.getElementById("besked");
  b.textContent = tekst;
  b.hidden = false;
  clearTimeout(beskedTimer);
  beskedTimer = setTimeout(() => { b.hidden = true; b.textContent = ""; }, 7000);
}

function visStatus() {
  const s = document.getElementById("lagerstatus");
  if (!S.proeve) { s.textContent = S.lager ? "Ingen prøve er åben" : "Browserens lager virker ikke"; return; }
  s.textContent = [
    S.lager ? (S.meta.gemt ? `Gemt i browseren ${tidspunkt(S.meta.gemt)}` : "Ikke gemt i browseren endnu") : "Browserens lager virker ikke",
    S.meta.eksporteret ? `Gemt som fil ${tidspunkt(S.meta.eksporteret)}${S.uGemt ? ", ændret siden" : ""}` : "Ikke gemt som fil endnu",
  ].join(" · ");
}

function visFaner(aktiv) {
  const nav = document.getElementById("faner");
  nav.replaceChildren(h("ul", {}, RUTER.filter((r) => S.proeve || r.id === "proeven").map((r) => h("li", {}, h("a", { href: `#${r.id}`, "aria-current": r.id === aktiv ? "page" : null }, r.navn)))));
}

// Ved første visning bliver fokus øverst på siden, så tastaturet begynder ved «Spring til indhold». Ved skift af trin
// flyttes fokus til overskriften, så en skærmlæser hører, hvor man er.
let foersteVisning = true;
async function vis(r, opts = {}) {
  if (!S.proeve && r !== "proeven") r = "proeven";
  visFaner(r);
  visStatus();
  const main = document.getElementById("indhold");
  let v;
  if (r === "afgraensning") v = visAfgraensning(app);
  else if (r === "registrering") v = visRegistrering(app, opts);
  else if (r === "pris") v = visPris(app);
  else if (r === "resultat") v = await visResultat(app);
  else v = visStart();
  main.replaceChildren(v);
  document.title = `${RUTER.find((x) => x.id === r).navn} · Gevinstprøven`;
  const fokus = opts.fokus && document.getElementById(opts.fokus);
  if (fokus) fokus.focus();
  else if (!foersteVisning) { main.querySelector("h1")?.focus({ preventScroll: true }); globalThis.scrollTo(0, 0); }
  foersteVisning = false;
}

// Spørg, før en prøve, der ikke er gemt nogen steder, lukkes.
function maaLukkes() {
  if (!S.proeve || !S.uGemt) return true;
  if (S.lager && S.meta.gemt) return true;
  return globalThis.confirm("Den åbne prøve er ikke gemt som fil, og browserens lager virker ikke. Luk den alligevel?");
}

function nyProeve() {
  if (!maaLukkes()) return;
  S.proeve = { trialId: globalThis.crypto.randomUUID(), createdAt: nu(), methodVersion: METODE, payload: tomPayload() };
  S.meta = { gemt: "", eksporteret: "" };
  S.uGemt = false;
  gemIBrowseren();
  location.hash = "#afgraensning";
  besked("En ny prøve er startet. Begynd med afgrænsningen.");
}

async function laes(fil) {
  if (!fil) return null;
  if (fil.size > MAKS_BYTES) { S.fejl = ["Filen er større end 20 MB og er ikke en prøvefil fra redskabet."]; return null; }
  const r = await laesFil(await fil.text(), { feltnavn });
  if (!r.ok) { S.fejl = r.fejl; return null; }
  return r;
}

// Åbn en prøvefil. En ugyldig fil afvises, og intet i den åbne prøve ændres.
async function aabnFil(fil) {
  const r = await laes(fil);
  if (!r) { vis("proeven"); return; }
  if (!maaLukkes()) return;
  const lokal = hentLokalt(r.proeve.trialId);
  if (lokal && kanonisk(lokal.proeve.payload) !== kanonisk(r.proeve.payload) && !globalThis.confirm("Browseren har en anden udgave af samme prøve. Vil du erstatte browserens udgave med filen?")) return;
  S.proeve = r.proeve;
  S.meta = { gemt: "", eksporteret: r.exportedAt };
  S.uGemt = false;
  gemIBrowseren();
  vis("proeven");
  besked(`Prøven er åbnet: ${r.proeve.payload.opgaver.length} registrerede opgaver. Resultatet regnes om fra registreringerne.${udenforBesked(r.proeve.payload)}`);
}

// Læg registreringer fra en medarbejders fil til den åbne prøve (MAALESAET.md §11).
async function laegTil(fil) {
  const r = await laes(fil);
  if (!r) { vis("proeven"); return; }
  const f = flet(S.proeve, r.proeve, nu(), { feltnavn });
  if (!f.ok) { S.fejl = f.fejl; vis("proeven"); return; }
  // Sirius' tillæg til §11: den ansvarlige ser, hvilke registreringer importen fjerner, før den gennemføres.
  if (f.fjernede.length && !globalThis.confirm(`Den indkommende fil har slettet ${f.fjernede.length} ${flertal(f.fjernede.length, "registrering", "registreringer")}, som findes i den åbne prøve:\n${f.fjernede.slice(0, 10).map((o) => `· ${kortDato(o.dato)}, ${o.side === "med" ? "med" : "uden"} AI, medarbejder ${o.medarbejder}${o.minutter === null ? "" : `, ${tal(o.minutter)} min.`}`).join("\n")}${f.fjernede.length > 10 ? `\n· og ${f.fjernede.length - 10} til` : ""}\n\nImporten fjerner ${flertal(f.fjernede.length, "den", "dem")}. Vil du fortsætte?`)) {
    vis("proeven");
    besked("Intet er lagt til. Den åbne prøve er uændret.");
    return;
  }
  S.proeve = f.proeve;
  S.konflikter = f.konflikter;
  aendret();
  vis("proeven");
  besked([
    `${f.tilfoejet} ${flertal(f.tilfoejet, "opgave er", "opgaver er")} lagt til, og ${f.uaendret} fandtes allerede.`,
    f.konflikter.length ? `${f.konflikter.length} ${flertal(f.konflikter.length, "opgave findes", "opgaver findes")} i begge filer med forskellige værdier. Den åbne prøves udgave er beholdt; vælg selv under «Konflikter».` : "",
    f.fjernet ? `${f.fjernet} ${flertal(f.fjernet, "opgave er", "opgaver er")} fjernet, fordi ${flertal(f.fjernet, "den er", "de er")} slettet i den indkommende fil.` : "",
    f.slettede ? `${f.slettede} ${flertal(f.slettede, "opgave er", "opgaver er")} ikke lagt til, fordi ${flertal(f.slettede, "den er", "de er")} slettet.` : "",
    f.afgraensningAfviger ? "Afgrænsningen og prisen i filen afviger fra den åbne prøve og er ikke taget med." : "",
  ].filter(Boolean).join(" ") + udenforBesked(S.proeve.payload));
}

async function gemFil() {
  const t = nu();
  const f = await lavFil(S.proeve, t);
  hentNed(filTekst(f), filnavn(S.proeve));
  S.meta.eksporteret = t;
  S.uGemt = false;
  gemIBrowseren();
  besked(`Prøven er gemt som filen ${filnavn(S.proeve)}. Læg den, hvor I gemmer dokumenter.`);
  if (rute() === "proeven") vis("proeven", { fokus: "gem-fil" });
}

function filKnap(tekst, id, handling, klasse = "btn g") {
  const input = h("input", { type: "file", accept: ".json,application/json", hidden: true, id: `${id}-input`, onchange: async () => { const fil = input.files[0]; input.value = ""; await handling(fil); } });
  return [h("button", { type: "button", class: klasse, id, onclick: () => input.click() }, tekst), input];
}

function aabenProeve() {
  const p = S.proeve.payload;
  return h("section", { class: "afsnit aaben", "aria-labelledby": "a-aaben" },
    h("h2", { id: "a-aaben" }, "Den åbne prøve"),
    h("p", { class: "aaben-navn" }, p.anvendelse.loesning || "Prøve uden navn", p.myndighed ? `, ${p.myndighed}` : ""),
    h("ul", { class: "fakta" },
      h("li", {}, `Startet ${dato(S.proeve.createdAt.slice(0, 10))}`),
      h("li", {}, `${p.opgaver.length} registrerede opgaver`),
      antalUdenfor(p) ? h("li", { class: "advar-l" }, antalUdenfor(p) === 1 ? "1 uden for sin måleperiode og udeladt" : `${antalUdenfor(p)} uden for deres måleperiode og udeladt`) : null,
      h("li", {}, S.meta.eksporteret ? `Sidst gemt som fil ${tidspunkt(S.meta.eksporteret)}${S.uGemt ? ", ændret siden" : ""}` : "Ikke gemt som fil endnu")),
    h("p", { class: "acts" },
      h("button", { type: "button", class: "btn", id: "gem-fil", onclick: gemFil }, "Gem prøvefil"),
      filKnap("Læg registreringer til fra en fil", "laeg-til", laegTil),
      h("a", { class: "btn g", href: "#afgraensning" }, "Fortsæt med prøven")),
    h("p", { class: "hj" }, "Medarbejderne kan registrere i hver sin kopi af prøvefilen og aflevere den til den ansvarlige, som lægger registreringerne til her. Fordel medarbejdernes bogstaver under Registrering, før kopierne sendes ud; to medarbejdere må ikke selv tage det samme bogstav. Hver opgave har sit eget id, så en fil, der lægges til igen, tæller ikke dobbelt, og en slettet opgave kommer ikke igen."),
    h("p", { class: "acts" },
      h("button", { type: "button", class: "lnk", onclick: () => { if (maaLukkes()) { S.proeve = null; vis("proeven"); besked("Prøven er lukket."); } } }, "Luk prøven"),
      S.lager ? h("button", { type: "button", class: "lnk", onclick: () => { if (globalThis.confirm("Slet prøven i denne browser? En gemt prøvefil påvirkes ikke.")) { sletLokalt(S.proeve.trialId); S.proeve = null; vis("proeven"); besked("Prøven er slettet i browseren."); } } }, "Slet prøven i browseren") : null));
}

// Sirius S4: ved konflikt om samme opgave beholdes den åbne prøves udgave. Den ansvarlige ser forskellen og vælger selv.
const OPGAVEFELTER = [["side", "Side"], ["dato", "Dato"], ["medarbejder", "Medarbejder"], ["kompleksitet", "Kompleksitet"], ["udfoerelse", "Udførelse"], ["kontrol", "Kontrol"], ["genarbejde", "Genarbejde"], ["kontrolleret", "Kontrolleret"], ["fejl", "Fejl"], ["tilstand", "Tilstand"], ["grund", "Grund"]];
function konfliktpanel() {
  const som = (v) => (v === null || v === "" ? "–" : v === true ? "ja" : v === false ? "nej" : String(v));
  const fjern = (id) => { S.konflikter = S.konflikter.filter((k) => k.id !== id); vis("proeven", { fokus: S.konflikter.length ? "a-konflikter" : "gem-fil" }); };
  return h("section", { class: "afsnit", "aria-labelledby": "a-konflikter" },
    h("h2", { id: "a-konflikter", tabindex: "-1" }, `Konflikter fra den sidste fil (${S.konflikter.length})`),
    h("p", { class: "intro" }, "Disse opgaver findes i begge filer med forskellige værdier. Den åbne prøves udgave er beholdt. Du afgør, hvilken der er rigtig; computerens ur gør ikke."),
    h("ul", { class: "konflikter" }, S.konflikter.map((k) => {
      const forskel = OPGAVEFELTER.filter(([f]) => kanonisk(k.aaben[f] ?? null) !== kanonisk(k.indkommende[f] ?? null));
      return h("li", {},
        h("p", {}, h("strong", {}, `Opgaven fra ${k.aaben.dato}, ${k.aaben.side === "uden" ? "uden" : "med"} AI, medarbejder ${k.aaben.medarbejder}`)),
        h("p", { class: "lille" }, `Den åbne: ${forskel.map(([f, n]) => `${n.toLowerCase()} ${som(k.aaben[f])}`).join(", ")}. Den indkommende: ${forskel.map(([f, n]) => `${n.toLowerCase()} ${som(k.indkommende[f])}`).join(", ")}.`),
        h("p", { class: "acts" },
          h("button", { type: "button", class: "btn g", onclick: () => {
            const r = vaelgIndkommende(S.proeve, k.indkommende, { feltnavn });
            if (!r.ok) { S.fejl = r.fejl; fjern(k.id); return; }
            S.proeve = r.proeve; aendret(); besked("Den indkommende udgave er brugt."); fjern(k.id);
          } }, "Brug den indkommende"),
          h("button", { type: "button", class: "lnk", onclick: () => { besked("Den åbne prøves udgave er beholdt."); fjern(k.id); } }, "Behold den åbne")));
    })));
}

function visStart() {
  const fejl = S.fejl;
  S.fejl = [];
  const lokale = lokaleProever().filter((x) => !S.proeve || x.trialId !== S.proeve.trialId);
  return h("div", {},
    h("h1", { tabindex: "-1" }, "Gevinstprøven"),
    h("p", { class: "lead" }, "Mål selv, hvad én AI-anvendelse giver: arbejdet uden AI og med AI, med al tiden talt med. Til sidst står resultatet på én side, hvor hvert tal er mærket målt, beregnet, skønnet eller ikke målt."),
    fejl.length ? h("div", { class: "note advar", role: "alert" }, h("p", {}, "Filen er ikke brugt. Intet i den åbne prøve er ændret:"), h("ul", {}, fejl.map((x) => h("li", {}, x)))) : null,
    S.proeve && S.konflikter.length ? konfliktpanel() : null,
    h("p", { class: `note ${S.lager ? "ok" : "advar"}`, id: "lagerboks" }, S.lager
      ? "Browserens lager virker. Prøven gemmes her, mens I arbejder. Lageret er arbejdslager, ikke dokumentation: gem prøven som fil, og læg filen, hvor I gemmer dokumenter."
      : "Browserens lager virker ikke her. Redskabet virker stadig, men intet gemmes i browseren. Gem prøven som fil, før I lukker siden."),
    S.proeve ? aabenProeve() : null,
    h("section", { class: "afsnit", "aria-labelledby": "a-begynd" },
      h("h2", { id: "a-begynd" }, S.proeve ? "En anden prøve" : "Begynd"),
      h("p", { class: "acts" }, h("button", { type: "button", class: S.proeve ? "btn g" : "btn", onclick: nyProeve }, "Start en ny prøve"), filKnap("Åbn en prøvefil", "aabn-fil", aabnFil))),
    lokale.length ? h("section", { class: "afsnit", "aria-labelledby": "a-lokale" },
      h("h2", { id: "a-lokale" }, "Prøver i denne browser"),
      h("ul", { class: "lokale" }, lokale.map((x) => h("li", {},
        x.ulaeselig ? h("span", {}, "En prøve, redskabet ikke kan læse") : h("span", {}, `${x.navn}${x.myndighed ? `, ${x.myndighed}` : ""} · ${x.antal} opgaver · gemt ${tidspunkt(x.gemt)}`),
        x.ulaeselig ? null : h("button", { type: "button", class: "lnk", onclick: () => { if (!maaLukkes()) return; const y = hentLokalt(x.trialId); if (y) { S.proeve = y.proeve; S.meta = y.meta; S.uGemt = false; vis("proeven"); besked("Prøven er åbnet."); } } }, "Åbn"),
        h("button", { type: "button", class: "lnk", onclick: () => { if (globalThis.confirm("Slet prøven i denne browser? En gemt prøvefil påvirkes ikke.")) { sletLokalt(x.trialId); vis("proeven"); besked("Prøven er slettet i browseren."); } } }, "Slet")))),
      h("p", {}, h("button", { type: "button", class: "lnk", onclick: () => { if (globalThis.confirm("Slet alle prøver i denne browser? Gemte prøvefiler påvirkes ikke.")) { const n = sletAlle(); S.proeve = null; vis("proeven"); besked(`${n} prøver er slettet i browseren.`); } } }, "Slet alle prøver i denne browser"))) : null,
    h("section", { class: "afsnit", "aria-labelledby": "a-saadan" },
      h("h2", { id: "a-saadan" }, "Sådan foregår det"),
      h("ol", { class: "trin" },
        h("li", {}, h("strong", {}, "Afgræns anvendelsen."), " Opgaven, udvælgelsen, perioderne, sammenligningsmåden, kvaliteten og den gevinst, budgettet regner med. Før der måles."),
        h("li", {}, h("strong", {}, "Mål uden AI."), " Tid og fejl på mindst 30 opgaver, fordelt på mindst fem medarbejdere og fem arbejdsdage."),
        h("li", {}, h("strong", {}, "Fire uger med AI."), " Alle opgaver tæller, også dem, hvor AI blev fravalgt eller ikke lykkedes. Uge 1 er indkøring."),
        h("li", {}, h("strong", {}, "Mål med AI."), " Samme slags opgaver, målt på samme måde og med samme minimum som uden AI."),
        h("li", {}, h("strong", {}, "Resultatsiden."), " Prisen delt op, det ukendte markeret som ukendt, og hvad I brugte den frigjorte tid til."))),
    h("section", { class: "afsnit", "aria-labelledby": "a-data" },
      h("h2", { id: "a-data" }, "Jeres data bliver hos jer"),
      h("p", {}, "Redskabet kører i browseren og sender ingen måledata nogen steder. Prøven gemmes i browseren, mens I arbejder, og som en fil, jeres ansvarlige ejer. Medarbejderne står med bogstaver, ikke navne. Registrér ingen navne på borgere, ingen CPR-numre og intet sagsindhold.")));
}

function start() {
  S.lager = lagerVirker();
  const seneste = lokaleProever().find((x) => !x.ulaeselig);
  if (seneste) { const x = hentLokalt(seneste.trialId); if (x) { S.proeve = x.proeve; S.meta = x.meta; } }
  globalThis.addEventListener("hashchange", () => vis(rute()));
  globalThis.addEventListener("beforeunload", (e) => { if (S.proeve && S.uGemt && !(S.lager && S.meta.gemt)) { e.preventDefault(); e.returnValue = ""; } });
  vis(rute());
}

start();
