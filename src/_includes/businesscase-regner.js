// Regneren på /businesscase/ (udkast 23/12 2026): fra en gevinst i budgettet til minutter pr. sag, og om det kan holde.
// Svaret slutter med grunden: tiden findes ikke, kontrollen spiser gevinsten, ingen afleverer tiden, eller der er ikke aftalt et stop.
// Alt regnes i læserens browser. Filen kalder ikke nettet og gemmer intet: hverken fetch, XMLHttpRequest, sendBeacon,
// WebSocket, cookies eller localStorage. tests/businesscase.unit.mjs læser filen og fejler, hvis et af ordene dukker op.
// Eneste undtagelse er knappen «Kopiér svaret», som lægger svaret på læserens egen udklipsholder, når hun trykker.
// Samme fil bruges tre steder: i browseren, ved bygget (src/_data/baglaens.js skriver eksemplets svar ind i siden, så den
// også kan læses uden JavaScript) og i prøverne. Teksterne sættes med textContent, aldrig som HTML.
(function (rod) {
  "use strict";

  // Regneeksemplet, siden åbner med. Et regnestykke, ikke en måling: læseren skifter tallene ud med sine egne.
  var STANDARD = { gevinst: 4, enhed: "aarsvaerk", pris: null, timer: 1200, sager: 25000, idag: 8, kontrol: 3, ejer: "flere", stop: "ikke" };

  // «25.000», «11,5», «2 200 000» og «1.5» læses, som en dansk læser mener dem. Tomt eller ikke et tal giver null.
  function tal(v) {
    if (typeof v === "number") return isFinite(v) ? v : null;
    var s = String(v == null ? "" : v).replace(/\s|\u00a0/g, "");
    if (s === "") return null;
    if (s.indexOf(",") !== -1) s = s.replace(/\./g, "").replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    if (!/^\d+(\.\d+)?$/.test(s)) return null;
    return Number(s);
  }

  function regn(ind) {
    var gevinst = tal(ind.gevinst), sager = tal(ind.sager), timer = tal(ind.timer), pris = tal(ind.pris);
    var idag = tal(ind.idag), kontrol = tal(ind.kontrol);
    var kr = ind.enhed === "kr";
    if (!(gevinst > 0) || !(sager > 0) || !(timer > 0)) return { udfald: "mangler", kr: kr };
    if (kr && !(pris > 0)) return { udfald: "mangler", kr: kr, pris: true };
    if (kontrol === null) kontrol = 0;
    var aarsvaerk = kr ? gevinst / pris : gevinst;
    var kraevet = (aarsvaerk * timer * 60) / sager;
    var r = {
      kr: kr, gevinst: gevinst, sager: sager, timer: timer, aarsvaerk: aarsvaerk, idag: idag, kontrol: kontrol,
      kraevet: kraevet, medKontrol: kraevet + kontrol, kontrolTimer: (kontrol * sager) / 60,
      kontrolAarsvaerk: (kontrol * sager) / 60 / timer,
      ejer: ind.ejer || "", stop: ind.stop || ""
    };
    if (idag === null || !(idag > 0)) { r.udfald = "maal"; return r; }
    r.rest = idag - kraevet;
    r.andel = kraevet / idag;
    if (r.rest < 0) r.udfald = "umuligt";
    else if (r.rest < kontrol) r.udfald = "kontrol";
    else if (r.rest === 0) r.udfald = "ingen";
    else r.udfald = "kan";
    return r;
  }

  // Dansk talform: punktum mellem tusinder, komma før decimalen, og ingen «,0».
  function dansk(n, decimaler) {
    var f = Math.pow(10, decimaler || 0);
    var dele = String(Math.round(n * f) / f).split(".");
    var hel = dele[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return dele[1] ? hel + "," + dele[1] : hel;
  }
  function minutter(n) { var t = dansk(n, 1); return t + (t === "1" ? " minut" : " minutter"); }

  function tekster(r) {
    if (r.udfald === "mangler") {
      return {
        udfald: r.udfald, hoved: "Sæt tal i felterne", under: "", kontrol: "", svar: "",
        dom: r.pris ? "Skriv, hvad et årsværk koster." : "Gevinsten, antallet af sager og timerne pr. årsværk skal være tal over nul.",
        forklaring: r.pris ? "Så kan kronerne regnes om til tid." : ""
      };
    }
    var hjem = r.kr ? dansk(r.gevinst) + " kr." : dansk(r.gevinst, 1) + " årsværk";
    var ud = {
      udfald: r.udfald,
      hoved: minutter(r.kraevet) + " pr. sag",
      under: "Så meget skal løsningen frigøre på hver af de " + dansk(r.sager) + " sager om året, før " + hjem + " er hentet hjem." +
        (r.kr ? " Det svarer til " + dansk(r.aarsvaerk, 1) + " årsværk." : ""),
      kontrol: r.kontrol > 0
        ? "Med " + dansk(r.kontrol, 1) + (dansk(r.kontrol, 1) === "1" ? " minuts" : " minutters") + " kontrol skal den spare " + minutter(r.medKontrol) +
          " pr. sag. Kontrollen alene er " + dansk(r.kontrolTimer) + " timer om året." +
          (r.kontrolTimer > r.timer ? " Det er mere end " + (r.kontrolAarsvaerk < 2 ? "ét" : dansk(Math.floor(r.kontrolAarsvaerk))) + " årsværk." : "")
        : ""
    };
    // Grundene, i den rækkefølge de vælter regnestykket: tiden, kontrollen, ejeren og stoppet. Hver har en kort form til
    // sætningen «Det holder ikke, fordi …» og en linje, der siger, hvad der mangler. De hårde kan tallene ikke komme udenom.
    var grunde = [], haard = false;
    function grund(kort, linje, erHaard) { grunde.push({ kort: kort, linje: linje }); if (erHaard) haard = true; }
    if (r.udfald === "maal") grund("tiden i dag ikke er målt", "Mål først, hvor lang tid en sag tager i dag. Uden det tal kan ingen se, om minutterne findes.");
    else if (r.udfald === "umuligt") grund("tiden ikke findes", "En sag tager " + minutter(r.idag) + " i dag. Ingen løsning kan frigøre " + dansk(r.kraevet, 1) + ".", true);
    else if (r.udfald === "kontrol") grund("kontrollen spiser gevinsten", "Der er " + minutter(r.rest) + " tilbage til en medarbejder pr. sag, og kontrollen tager " + dansk(r.kontrol, 1) + ".", true);
    else if (r.udfald === "ingen") grund("ingen medarbejder må røre en eneste sag", "Løsningen skal frigøre al den tid, en sag tager i dag.", true);
    if (r.ejer === "flere") grund("ingen afleverer tiden", "Fordelt på flere afdelinger bliver minutterne ikke til en stilling af sig selv.");
    else if (r.ejer !== "en") grund("ingen afleverer tiden", "Ingen leder har sagt ja til at aflevere tiden.");
    if (r.stop !== "aftalt") grund("I ikke har aftalt, hvornår I stopper", "Skriv en dato og et tal ned, før I begynder.");

    if (grunde.length) {
      var korte = grunde.map(function (g) { return g.kort; });
      var sidste = korte.pop();
      ud.dom = "Det holder ikke" + (haard ? "" : " endnu") + ", fordi " + (korte.length ? korte.join(", ") + ", og " : "") + sidste + ".";
      ud.forklaring = grunde.map(function (g) { return g.linje; }).join("\n");
    } else {
      ud.dom = "Det kan holde. Nu kan det prøves.";
      ud.forklaring = "Sætningen, der skal prøves: «En sag tager højst " + minutter(r.rest) + " af en medarbejders tid, kontrollen medregnet. I dag tager den " +
        dansk(r.idag, 1) + ".» Løsningen skal fjerne " + dansk(r.andel * 100) + " % af arbejdet med hver sag.";
    }
    // Svaret, som det kan sendes til en kollega: regnestykket på én linje, så svaret og grundene.
    ud.svar = (r.kr ? dansk(r.gevinst) + " kr. om året (" + dansk(r.aarsvaerk, 1) + " årsværk)" : dansk(r.gevinst, 1) + " årsværk") + " på " + dansk(r.sager) +
      (r.kr ? " sager er " : " sager om året er ") + minutter(r.kraevet) + " pr. sag" + (r.kontrol > 0 ? ", " + dansk(r.medKontrol, 1) + " med kontrol" : "") + ".\n" +
      ud.dom + "\n" + ud.forklaring + "\nRegnet på stevenwensley.com/businesscase/";
    return ud;
  }

  if (typeof module === "object" && module.exports) module.exports = { STANDARD: STANDARD, tal: tal, regn: regn, dansk: dansk, tekster: tekster };

  if (!rod || !rod.document) return;
  var d = rod.document;
  function el(id) { return d.getElementById(id); }
  var felter = { gevinst: el("regn-gevinst"), enhed: el("regn-enhed"), pris: el("regn-pris"), timer: el("regn-timer"), sager: el("regn-sager"), idag: el("regn-idag"), kontrol: el("regn-kontrol"), ejer: el("regn-ejer"), stop: el("regn-stop") };
  var ud = el("regn-ud"), kopi = el("regn-kopi"), svar = "";
  if (!ud || !felter.gevinst) return;
  var udklip = null;
  try { udklip = rod.navigator.clipboard || null; } catch (e) {}

  function vis() {
    var ind = {};
    for (var k in felter) ind[k] = felter[k].value;
    var kr = ind.enhed === "kr";
    el("regn-pris-f").hidden = !kr;
    var t = tekster(regn(ind));
    ud.setAttribute("data-udfald", t.udfald);
    el("regn-hoved").textContent = t.hoved;
    el("regn-under").textContent = t.under;
    el("regn-kontrol-t").textContent = t.kontrol;
    el("regn-dom").textContent = t.dom;
    el("regn-forklaring").textContent = t.forklaring;
    el("regn-under").hidden = !t.under;
    el("regn-kontrol-t").hidden = !t.kontrol;
    el("regn-forklaring").hidden = !t.forklaring;
    svar = t.svar;
    if (kopi) { kopi.textContent = "Kopiér svaret"; kopi.hidden = !udklip || !svar; }
  }
  for (var k in felter) { felter[k].addEventListener("input", vis); felter[k].addEventListener("change", vis); }
  if (kopi && udklip) kopi.addEventListener("click", function () {
    udklip.writeText(svar).then(function () { kopi.textContent = "Kopieret"; }, function () {});
  });
  var note = el("regn-uden-js");
  if (note) note.hidden = true;
  vis();
})(typeof window !== "undefined" ? window : null);
