// Regnerens script hører til udkastet /businesscase/ og bygges kun, når siden selv bygges: på en preview, aldrig på main
// (src/_data/udkast.js). Main-bygget er derfor stadig uden scripts. Skal siden udgives, kræver scriptet Stevens ja til en
// undtagelse fra reglen om ingen scripts i src/ (CLAUDE.md §5); se src/businesscase.11tydata.js.
const udkast = require("./_data/udkast.js");
module.exports = {
  layout: false,
  eleventyExcludeFromCollections: true,
  eleventyComputed: { permalink: () => (udkast.vis ? "/businesscase/regner.js" : false) },
};
