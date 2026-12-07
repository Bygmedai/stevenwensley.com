# Gevinstprøven · redskabet

Redskabet, en kommune bruger til selv at måle gevinsten af én AI-anvendelse (BYG-1507). Metoden står i
`docs/gevinstproeven/MAALESAET.md` (v1), og arkitekturen er Sirius' afgørelse 6/12 2026
(`docs/gevinstproeven/SIRIUS-AFGOERELSE-2026-12-06.md`). Begge ligger på PR #140, indtil den er flettet.

Redskabet bor på `proeven.stevenwensley.com` som statiske filer i sit eget Cloudflare Workers-projekt fra dette repo. Det er adskilt fra
stevenwensley.com: sitet i `src/` har stadig ingen scripts, og redskabet får sin egen oprindelse, sin egen `_headers` og
sit eget lager i browseren.

## Det, der ligger fast

- Ingen server, ingen database, ingen konti, ingen Functions eller Workers, ingen tredjepartskode, ingen Web Analytics.
- Ingen netværkskald: CSP'en i `public/_headers` har `connect-src 'none'`, og koden har intet `fetch`.
- Al tekst sættes som tekst. Redskabet bruger ikke `innerHTML`, så en importeret fil er data og aldrig kode.
- Resultaterne regnes altid fra registreringerne. Et resultat gemmes ikke i prøvefilen.

`tests/gevinstproeven-app.unit.mjs` holder reglerne fast i koden; `tests/gevinstproeven.spec.mjs` prøver dem i en browser.

## De fem lag

| Lag | Fil | Ansvar |
| - | - | - |
| Registrering | `public/js/registrering.mjs` | Afgrænsningen, opgaverne, prisen og opfølgningen. Gulvet tælles med regnemodulets `gulvTal` |
| Validering | `public/js/validering.mjs` | Datatyper, manglende værdier, sammenlignelighed; import afvises før noget ændres |
| Regnemodul | `public/js/regn.mjs` | Regnereglerne i MAALESAET.md §9; rene funktioner uden skærm og lager |
| Lagring | `public/js/lagring.mjs`, `public/js/fil.mjs` | Browserens lager som arbejdslager; prøvefilen med version og kontrolsum (§13) |
| Resultat | `public/js/resultat.mjs` | Resultatsiden på én A4-side og beregningsgrundlaget |

`model.mjs` har lister, koder og prøvens tomme form; `dom.mjs` små hjælpere til skærmen; `app.mjs` binder lagene sammen.

Ændres en regneregel, ændres MAALESAET.md først, og `METODE` i `model.mjs` tælles op (nu 1.1, efter Sirius' review af #146). En fil med en anden metodeversion
åbnes ikke, så en afsluttet prøve aldrig stille regnes om efter nye regler.

## Byg og prøv

```bash
node apps/gevinstproeven/byg.mjs                       # bygger til apps/gevinstproeven/dist/ (skrifter og ikon fra sitet)
node --test tests/gevinstproeven-*.unit.mjs            # regnemodulet, filformatet og reglerne i koden (kræver _site for én prøve)
npx playwright test tests/gevinstproeven.spec.mjs      # redskabet i en browser med headerne fra _headers
```

## Udrulning: Cloudflare Workers Static Assets

Sirius' afgørelse D (6/12 2026) erstatter Pages: Cloudflare vil ikke oprette et nyt Pages-projekt fra et repo, der allerede er i
brug. Redskabet leveres som statiske filer gennem Workers Static Assets fra samme repo, med eget byggeoutput, egen `_headers`
og egen udrulning. Der er ingen Worker-serverkode, Functions, runtime-bindings, database, login, API, tredjepartskode eller Web
Analytics. Al behandling af måledata foregår i kommunens browser. Konfigurationen står i `wrangler.jsonc` (ingen `main`).

| Indstilling | Værdi |
| - | - |
| Repository | dette repo |
| Root directory | `apps/gevinstproeven` |
| Byggekommando | `node byg.mjs` |
| Preview-kommando | `npx wrangler preview` |
| Preview | slået til og adgangsbeskyttet (fx Cloudflare Access), indtil Steven siger ja |
| Aktiv produktionsudrulning | ingen før Stevens ja |
| Produktionsdomæne | `proeven.stevenwensley.com`, først ved Stevens ja |
| Web Analytics | slået fra; tjek også, at zonen ikke selv indsætter analytics |
| Watch paths | `apps/gevinstproeven/**`, `src/assets/fonts/**`, `favicon.ico` (bygget henter skrifterne og ikonet fra sitet) |

Cloudflares Worker-previews er som udgangspunkt offentlige; `workers_dev: false` lukker dem ikke. De skal derfor beskyttes,
før der ligger noget på dem. Den sidste acceptprøve (faktisk CSP, ingen tracking og ingen transmission af måledata) køres mod
det rigtige preview, ikke kun lokalt.

## Skemaversion 1

Skema 1 er gjort færdigt før første udlevering (Sirius' afgørelse C): `slettet`, kvalitetens udvælgelse, prisens og
opgavemængdens afgrænsning og de kortere tekstgrænser kom til, mens ingen kunde havde en fil. Fra første udlevering kræver
en ny eller strammere regel i filen en ny skemaversion, så en kommunes fil aldrig afvises eller fortolkes anderledes uden
varsel. En ændret regneregel tæller metodeversionen op (nu 1.1); en fil efter en anden metodeversion åbnes ikke.
