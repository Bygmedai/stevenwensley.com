# Gevinstprøven · redskabet

Redskabet, en kommune bruger til selv at måle gevinsten af én AI-anvendelse (BYG-1507). Metoden står i
`docs/gevinstproeven/MAALESAET.md` (v1), og arkitekturen er Sirius' afgørelse 6/12 2026
(`docs/gevinstproeven/SIRIUS-AFGOERELSE-2026-12-06.md`). Begge ligger på PR #140, indtil den er flettet.

Redskabet bor på `proeven.stevenwensley.com` som sit eget Cloudflare Pages-projekt fra dette repo. Det er adskilt fra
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
| Registrering | `public/js/registrering.mjs` | Afgrænsningen, opgaverne, prisen og opfølgningen |
| Validering | `public/js/validering.mjs` | Datatyper, manglende værdier, sammenlignelighed; import afvises før noget ændres |
| Regnemodul | `public/js/regn.mjs` | Regnereglerne i MAALESAET.md §9; rene funktioner uden skærm og lager |
| Lagring | `public/js/lagring.mjs`, `public/js/fil.mjs` | Browserens lager som arbejdslager; prøvefilen med version og kontrolsum (§13) |
| Resultat | `public/js/resultat.mjs` | Resultatsiden på én A4-side og beregningsgrundlaget |

`model.mjs` har lister, koder og prøvens tomme form; `dom.mjs` små hjælpere til skærmen; `app.mjs` binder lagene sammen.

Ændres en regneregel, ændres MAALESAET.md først, og `METODE` i `model.mjs` tælles op. En fil med en anden metodeversion
åbnes ikke, så en afsluttet prøve aldrig stille regnes om efter nye regler.

## Byg og prøv

```bash
node apps/gevinstproeven/byg.mjs                       # bygger til apps/gevinstproeven/dist/ (skrifter og ikon fra sitet)
node --test tests/gevinstproeven-*.unit.mjs            # regnemodulet, filformatet og reglerne i koden (kræver _site for én prøve)
npx playwright test tests/gevinstproeven.spec.mjs      # redskabet i en browser med headerne fra _headers
```

## Cloudflare Pages

Et nyt Pages-projekt, koblet til dette repo:

| Indstilling | Værdi |
| - | - |
| Byggekommando | `node apps/gevinstproeven/byg.mjs` |
| Output | `apps/gevinstproeven/dist` |
| Rodmappe | repoets rod |
| Miljøvariabel | `SKIP_DEPENDENCY_INSTALL=1` (bygget har ingen afhængigheder) |
| Build watch paths | `apps/gevinstproeven/*`, `src/assets/fonts/*`, `favicon.ico` |
| Automatiske produktionsudrulninger | slået fra, indtil Steven siger ja til offentliggørelse |
| Web Analytics | slået fra; tjek også, at zonen ikke selv indsætter analytics på underdomænet |
| Eget domæne | `proeven.stevenwensley.com`, først ved Stevens ja |

Previews pr. gren kan stå til: de har `X-Robots-Tag: noindex` og indeholder ingen data. Data findes kun i browseren hos den,
der bruger redskabet.
