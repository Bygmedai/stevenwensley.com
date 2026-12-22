// Tre retninger for forsiden (Steven 22/12 2026): et prøveark til art directoren, ikke en side til besøgende.
// Findes kun på en preview, har noindex og står ikke i sitemap; intet peger på den. Samme regel som kurset (src/_data/udkast.js).
const udkast = require("./_data/udkast.js");

module.exports = {
  layout: "layout.njk",
  erUdkast: true,
  noindex: true,
  eleventyExcludeFromCollections: true,
  eleventyComputed: {
    permalink: () => (udkast.vis ? "/retninger/" : false),
  },
};
