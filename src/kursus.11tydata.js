// Kurset «Hvad tør du overlade til AI?» (løftet efter humandirection.dk, Steven 21/12 2026): siden findes kun på en preview,
// til Steven siger ja og kurset er afprøvet på prøvedagen. På main bygges den ikke; den har noindex og står ikke i sitemap.
// Samme regel som Gevinstprøven (src/_data/udkast.js). Programmet og teksten er pakkesiden fra kursusmaterialet (17/12 2026).
const udkast = require("./_data/udkast.js");

module.exports = {
  layout: "layout.njk",
  erUdkast: true,
  noindex: true,
  eleventyExcludeFromCollections: true,
  eleventyComputed: {
    permalink: () => (udkast.vis ? "/kursus/" : false),
  },
};
