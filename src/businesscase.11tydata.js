// «Regn baglæns fra beløbet» (Steven 23/12 2026: «Hvad med businesscase modellen til stevenwensley»): siden findes kun på en preview,
// til Steven siger ja til teksten. På main bygges den ikke; den har noindex og står ikke i sitemap. Samme regel som kurset og
// Gevinstprøven (src/_data/udkast.js). Når den skal ud: slet denne fil, giv siden «permalink: /businesscase/» og «layout: layout.njk»
// i front matter, lav delebilledet (npm run og), og gør linket på /saadan-kan-jeg-hjaelpe/ ubetinget.
// Regneren (src/businesscase-regner.njk, src/_includes/businesscase-regner.js) er sitets første script og kræver Stevens ja til en
// undtagelse fra reglen om ingen scripts i src/ (CLAUDE.md §5) og en linje i de prøver, der holder siderne fri for scripts.
// Uden det ja kan regneren i stedet flytte til redskabet på proeven.stevenwensley.com, og siden står med det faste eksempel.
const udkast = require("./_data/udkast.js");

module.exports = {
  layout: "layout.njk",
  erUdkast: true,
  noindex: true,
  eleventyExcludeFromCollections: true,
  eleventyComputed: {
    permalink: () => (udkast.vis ? "/businesscase/" : false),
  },
};
