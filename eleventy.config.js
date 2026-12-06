// stevenwensley.com efter oprydningen 4/11 2026 (S639): src → _site.
const { medVersion } = require("./scripts/indholdsversion.cjs");
const { kort } = require("./src/_data/ydelser.json");
const udkast = require("./src/_data/udkast.js");

module.exports = function (eleventyConfig) {
  // Stilarket hentes med en indholdsafledt version (scripts/indholdsversion.cjs): {{ "/assets/css/tokens.css" | version }}.
  eleventyConfig.addFilter("version", (sti) => medVersion(sti));
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/_headers": "_headers" });
  // BYG-1506 (Haruki 6/12): et produkt med sin egen side har sit delebillede i src/produkter/, uden for src/assets.
  // Det kopieres kun med ud, når siden selv bygges: når kortet er til salg, eller på en preview (src/_data/udkast.js).
  for (const k of kort.filter((x) => (x.anker || "").startsWith("/") && (x.tilSalg === true || udkast.vis))) {
    const navn = `og-${k.anker.replace(/^\/|\/$/g, "").replace(/\//g, "-")}.jpg`;
    eleventyConfig.addPassthroughCopy({ [`src/produkter/${navn}`]: `assets/img/${navn}` });
  }
  eleventyConfig.addPassthroughCopy({ "src/_redirects": "_redirects" });
  eleventyConfig.addPassthroughCopy({ "src/robots.txt": "robots.txt" });
  for (const f of ["CNAME", "BingSiteAuth.xml", "favicon.ico", "apple-touch-icon.png"]) eleventyConfig.addPassthroughCopy(f);
  eleventyConfig.setServerOptions({ port: 8080 });
  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk",
    templateFormats: ["njk", "md"],
  };
};
