// Hylden på /saadan-kan-jeg-hjaelpe/ (BYG-1220): kun det, der er til salg, kommer frem.
// Trinnene er ordnet efter, hvor meget lederen binder sig, ikke efter beløb. Et trin uden kort til salg vises ikke.
// Data: ydelser.json. De strukturerede data (ld.js) bruger samme liste, så de aldrig nævner noget, siden ikke viser.
// BYG-1221: «Bestil på faktura» åbner en mail til sitets ene adresse med emne og felter udfyldt. Ingen formular.
// Offentlige købere betaler sjældent med kort; EAN-nummeret bruges til den elektroniske faktura.
const FELTER = ["Antal:", "Organisation:", "CVR:", "EAN-nummer:", "Rekvisitions- eller ordrenummer:", "Kontaktperson (navn, mail og telefon):"];
function fakturaLink(email, titel) {
  const emne = `Bestilling på faktura: ${titel}`;
  const tekst = [`Vi vil gerne bestille: ${titel}`, "", ...FELTER].join("\r\n");
  return `mailto:${email}?subject=${encodeURIComponent(emne)}&body=${encodeURIComponent(tekst)}`;
}

function byg({ trin, kort }, email = require("./site.json").email) {
  const medHandling = (k) => (k.handling && k.handling.faktura ? { ...k, handling: { ...k.handling, url: fakturaLink(email, k.titel) } } : k);
  const tilSalg = kort.filter((k) => k.tilSalg === true).map(medHandling);
  // Det fremhævede kort står som sidens hovedydelse og ikke igen på hylden (Sirius 30/11). Et trin, der kun havde det, vises ikke.
  const fremhaevet = tilSalg.find((k) => k.fremhaevet === true) || null;
  const synlige = trin.map((t) => ({ ...t, kort: tilSalg.filter((k) => k.trin === t.id && k !== fremhaevet) })).filter((t) => t.kort.length > 0);
  return {
    trin: synlige,
    fremhaevet,
    // Prisrækkerne til salg: hovedydelsens først, så hylden i sidens rækkefølge.
    priser: [...(fremhaevet ? fremhaevet.priser : []), ...synlige.flatMap((t) => t.kort.flatMap((k) => k.priser))],
    // Forsidens henvisning til det første trin vises først, når der er noget til salg i det.
    proevSelv: synlige.some((t) => t.id === "proev-selv"),
    // Forsidens stribe «Tre måder at begynde» henter titel, tekst og pris herfra, så priserne kun står ét sted.
    efterId: Object.fromEntries(tilSalg.map((k) => [k.id, k])),
  };
}

module.exports = { ...byg(require("./ydelser.json")), byg, fakturaLink, FELTER };
