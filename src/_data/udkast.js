// Udkast, der kun må ses på en preview (BYG-1506): en side til noget, der ikke er til salg endnu, bygges aldrig på main.
// Cloudflare Pages sætter CF_PAGES_BRANCH ved hvert byg. Uden for Cloudflare (CI og lokalt) er udkast skjult,
// medmindre VIS_UDKAST=1. Main viser aldrig udkast, heller ikke med VIS_UDKAST. tests/gevinstproeven.unit.mjs prøver reglen.
function visUdkast(env = process.env) {
  if (env.CF_PAGES_BRANCH) return env.CF_PAGES_BRANCH !== "main";
  return env.VIS_UDKAST === "1";
}
module.exports = { vis: visUdkast(), visUdkast };
