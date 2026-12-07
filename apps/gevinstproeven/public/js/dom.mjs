// Gevinstprøven · små hjælpere til skærmen (BYG-1507).
// Al tekst sættes som tekst (textContent, tekstnoder og attributter), aldrig som HTML. Så er en importeret fil med HTML
// eller scripttekst data og ikke kode (Sirius' acceptprøve H). Redskabet bruger hverken innerHTML, outerHTML,
// insertAdjacentHTML, document.write eller eval; tests/gevinstproeven-app.unit.mjs holder øje.

// h("p", { class: "x", onclick: f }, "tekst", barn, [flere]) laver et element.
export function h(tag, attrs = {}, ...boern) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
    else if (k === "value") el.value = v;
    else if (k === "checked" || k === "disabled" || k === "selected" || k === "required") el[k] = !!v;
    else el.setAttribute(k, v === true ? "" : String(v));
  }
  tilfoej(el, boern);
  return el;
}
export function tilfoej(el, boern) {
  for (const b of boern.flat(Infinity)) {
    if (b === null || b === undefined || b === false) continue;
    el.append(b instanceof Node ? b : document.createTextNode(String(b)));
  }
  return el;
}
export const tom = (el) => { el.replaceChildren(); return el; };

// Tal og datoer på dansk. En manglende værdi bliver aldrig til nul.
export function tal(x, dec = 1) {
  if (x === null || x === undefined || Number.isNaN(x)) return "ikke målt";
  const r = Math.abs(x) < 1e-12 ? 0 : x;
  return r.toLocaleString("da-DK", { minimumFractionDigits: 0, maximumFractionDigits: dec });
}
export const kr = (x) => (x === null || x === undefined ? "ikke kendt" : `${x.toLocaleString("da-DK", { maximumFractionDigits: 0 })} kr.`);
export const pct = (x) => (x === null || x === undefined ? "ikke målt" : `${(x * 100).toLocaleString("da-DK", { maximumFractionDigits: 1 })} %`);
export const dato = (s) => (s ? new Date(`${s}T00:00:00Z`).toLocaleDateString("da-DK", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : "");
// «27. feb. 2026»: den korte dato, redskabet skriver overalt.
export const kortDato = (s) => (s ? new Date(`${s}T00:00:00Z`).toLocaleDateString("da-DK", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "");
export const tidspunkt = (s) => (s ? new Date(s).toLocaleString("da-DK", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");
export const periode = (fra, til) => (fra && til ? `${dato(fra)} til ${dato(til)}` : "ikke angivet");
// Kort form til tabeller: «5. jan.–30. jan. 2026».
const kort = (s, aar) => new Date(`${s}T00:00:00Z`).toLocaleDateString("da-DK", { day: "numeric", month: "short", year: aar ? "numeric" : undefined, timeZone: "UTC" });
export const kortPeriode = (fra, til) => (fra && til ? `${kort(fra, fra.slice(0, 4) !== til.slice(0, 4))}–${kort(til, true)}` : "ikke målt");

// Et talfelt læses dansk: «12,5», «30.000» og «30000» er tal; tomt er null (ikke målt eller ikke kendt).
export function laesTal(s) {
  const t = String(s).trim().replace(/\s/g, "");
  if (t === "") return { ok: true, v: null };
  let n;
  if (t.includes(",")) n = Number(t.replace(/\./g, "").replace(",", "."));
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) n = Number(t.replace(/\./g, ""));
  else n = Number(t);
  return Number.isFinite(n) ? { ok: true, v: n } : { ok: false };
}
export const visTal = (v) => (v === null || v === undefined ? "" : v.toLocaleString("da-DK", { maximumFractionDigits: 4, useGrouping: false }));

// Mærket ved et tal (MAALESAET.md §9 regel 11 og §10).
const KLASSE = { "målt": "maalt", "beregnet": "beregnet", "skønnet": "skoennet", "ikke målt": "ikke", "ikke kendt": "ikke", "faktisk": "kendt", "budget": "kendt", "skøn": "skoennet", "forventet": "forventet" };
export const maerke = (art) => h("span", { class: `m m-${KLASSE[art] || "andet"}` }, art);
