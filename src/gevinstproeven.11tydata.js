// Gevinstprøven (BYG-1506): siden findes kun, når kortet «gevinstproeven» i ydelser.json er til salg, eller på en preview.
// Så længe kortet ikke er til salg, står siden ikke i sitemap, har noindex og bærer et udkastmærke, og intet på sitet peger på den.
// tests/gevinstproeven.unit.mjs prøver begge tilstande med et byg af en kopi.
const { kort } = require("./_data/ydelser.json");
const { fakturaLink } = require("./_data/hylde.js");
const site = require("./_data/site.json");
const udkast = require("./_data/udkast.js");

const k = kort.find((x) => x.id === "gevinstproeven");
const tilSalg = k.tilSalg === true;

module.exports = {
  layout: "layout.njk",
  // Kortet bærer priserne og handlingen; «Bestil på faktura» bliver et maillink som på hylden (BYG-1221).
  produkt: { ...k, handling: k.handling.faktura ? { ...k.handling, url: fakturaLink(site.email, k.titel) } : k.handling },
  erUdkast: !tilSalg,
  noindex: !tilSalg,
  eleventyExcludeFromCollections: !tilSalg,
  eleventyComputed: {
    permalink: () => (tilSalg || udkast.vis ? "/gevinstproeven/" : false),
  },
};
