# stevenwensley.com — CLAUDE.md

> Orientering for `Bygmedai/stevenwensley.com`. Læs den først, hver session.

```yaml
meta:
  repo: Bygmedai/stevenwensley.com
  sprog: dansk
  ændring_kræver: [Stevens godkendelse]
  version: v1.2 (2026-12-06): Gevinstprøvens redskab i §5 (BYG-1507); v1.1 (2026-11-30): designbeskrivelsen i §5 efter BYG-1408; v1 (2026-11-15)
```

## 1. Hvad sitet er

Stevens eget site: rådgiver for ledelsen om AI, magt og ansvar. Her bor analyserne, oplæggene og figurerne. Data og metode bor på bygmedai.dk i AI-overblikket (`Bygmedai/bygmedai-11ty`); dette site genbruger udgivne tal derfra og udgiver ingen selv.

Sitet er Stevens stemme. Tekst, tone og billeder er hans afgørelse. Du ejer koden omkring dem.

## 2. Tal, der er lånt

Et tal på dette site, som kommer fra AI-overblikket, er en afskrift. Tre regler:

- **Tallet peger på sin udgivelse.** `src/_data/eksempel.json` har `udgivelse` (id), `udgivelseUrl`, `poster` (oplysningernes id'er) og `rettelserKontrolleret` (de rettelser, figuren er holdt op imod). Hver udgivelse kan hentes uændret på bygmedai.dk, og hver oplysning har sit eget anker på kommunesiden.
- **Rettes en oplysning i AI-overblikket, skal figuren her kontrolleres.** `docs/udgivelser/genbrug.json` i `bygmedai-11ty` fører listen over genbrugssteder, og en prøve dér fejler, indtil stedet er kontrolleret og ført ajour. Det er to repoer og to PR'er: ret her, og før listen ajour dér.
- **Intet tal uden kilde, og ingen opdigtede tal.** Et budgetkrav kaldes et budgetkrav, ikke en målt effekt.

## 3. Sådan arbejder du

```yaml
gren:        vilde/<emne> eller vilde/byg-<nummer>-<emne>; PR mod main
omfang:      én PR, ét formål
øverst:      «Sådan ser du det»: hvor ændringen kan ses, og hvad Steven skal klikke på
synligt:     billede af før og efter, på telefon og på skærm
pr_tekst:    hvad der er bygget, hvad der er prøvet, og hvad der ikke er
aldrig:      du godkender og fletter ikke selv
```

Steven fletter det, læseren kan se: udseende, nye sider og tekster. Resten fletter Haruki, når en anden end byggeren har godkendt det. Er en PR begge dele, fletter Steven. Kundernes sites, betaling, sletning og rigtige data kræver stadig hans ja. Rører PR'en workflows, afhængigheder, `src/_headers`, `src/_redirects` eller CNAME, skriver du det, så den, der godkender, læser det grundigt.

## 4. Kommandoer

```bash
npm ci
node scripts/build-publish.mjs        # byg til _site/ og kontrollér nøglefilerne
node --test tests/*.unit.mjs          # enhedsprøver på bygget
npx playwright test                   # røgprøver i browser
```

CI (`.github/workflows/test.yml`) kører de samme tre. `_site/` udgives af Cloudflare Pages.

`dependabot-auto-merge.yml` godkender og fletter selv visse Dependabot-PR'er, når CI er grøn.

## 5. Stak og faste regler

```yaml
generator:  Eleventy + Nunjucks, src/ → _site/
design:     «Blæk, papir og bronze» (BYG-1408): blæk #19212B, papir #F5F1E8, bronze #AD8955 (streger og pynt), accent #76592D (links); kun dansk.
            Farver og kontraster står i src/assets/css/tokens.css og prøves i tests/visuelt.unit.mjs
skrift:     Inter til brødtekst og Source Serif 4 til overskrifter og store tal, begge selvhostet (src/assets/fonts/)
scripts:    ingen scripts og ingen serverfunktioner i siderne; menuen virker uden JavaScript. Eneste undtagelse (BYG-1609, Steven 17/12 2026):
            functions/tilmeld.js tager imod tilmeldingen til månedsbrevet fra en almindelig formular på /brev/, uden JavaScript, og gemmer adressen
            i Stevens egen Cloudflare KV (binding TILMELDING, sættes i Pages-projektet). Uden bindingen gemmer den intet og viser fejlsiden. Flere filer i functions/ kræver Stevens ja
redskab:    apps/gevinstproeven/ er Gevinstprøvens redskab på proeven.stevenwensley.com (BYG-1507): eget Pages-projekt, egen
            _headers med connect-src 'none', JavaScript uden afhængigheder og uden netværk. Reglen om ingen scripts gælder
            stadig sitet i src/. Regnereglerne følger docs/gevinstproeven/MAALESAET.md; se apps/gevinstproeven/README.md
billeder:   AI-billeder mærkes med én linje i foden på alle sider: «Nogle billeder på sitet er lavet med AI.» Ingen mærketekst ved
            det enkelte billede (Steven 7/12 2026). Steven vises kun på rigtige fotos.
adresser:   alle gamle adresser viderestilles i src/_redirects; slet ingen uden Stevens ja
kontakt:    én mailadresse på hele sitet, den samme som på bygmedai.dk
links:      et link til bygmedai.dk går til AI-overblikket eller fabrikken og siger, hvad læseren finder dér
```

Reglerne har prøver i `tests/`. README.md har det korte overblik; koden på `main` viser den faktiske adfærd.
