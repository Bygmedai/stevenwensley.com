# Løftet efter humandirection.dk

Steven 21/12 2026: «Læs op på hvordan [vi] byggede og formidlede humandirection. Jeg vil have vi opgraderer stevenwensley til det niveau.»

Skrevet af Haruki 21/12 2026 efter en gennemlæsning af `Bygmedai/humandirection.dk` (designmanualen, forsiden, tilbudssiderne,
billedreglerne og git-historikken) og begge sites set side om side på skærm (1440) og telefon (390). Det er en plan, ikke en lov:
Steven dømmer hvert trin på previewet og fletter.

## Sådan blev humandirection.dk bygget

1. **Én idé før koden.** Designbriefen blev til en manual med én idé, «Konsultationsrummet: et godt rum, ikke et salgskontor»,
   og ét signaturelement, buen. Alt andet følger af idéen: ro som troværdighed, ingen pres, diskretion.
2. **Kundens ord, ikke vores.** Al faglig tekst var pladsholder, til Lai havde skrevet den. Forsiden er i dag hans egne sætninger.
3. **Rigtige billeder med en rolle hver.** Lais fotos fra et shoot i 1600 px, lyssat ens (`docs/billeder/lyssaetning.py`), og en regel
   for, hvilket foto der står hvor (`docs/billeder/lai-fotos.md`). Gamle workshopfotos fra rigtige kursusdage afløste AI-billederne,
   og til sidst var der kun rigtige billeder tilbage. Lais egne stregtegninger blev sitets ikoner.
4. **Små PR'er, læst tilbage live.** Hver PR havde ét formål og blev set på telefonen og skærmen, før den blev meldt klar.

## Sådan formidler humandirection.dk

Forsiden går fra kundens problem til handling i en fast rækkefølge:

| Greb på humandirection.dk | Hvad det gør for læseren | stevenwensley.com i dag (21/12) |
|---|---|---|
| Løfte i én sætning + «Book 15 minutter» + «Ring til Lai» med nummeret stort | Man kan handle fra første skærm | Løfte og to døre; kun «Tal med mig», ingen telefon i toppen (rettet i PR 1) |
| En navngiven kunde lige under toppen, 11 referencer med navn, titel og logo | Andre har været der før | Ingen kundestemmer; et link til anbefalinger på LinkedIn, som LinkedIn ikke viser (rettet i PR 1) |
| Lai i aktion på rigtige workshopfotos | Man ser rummet, man køber | Kun studieportrætter i 341 × 512 (WhatsApp-kopier) |
| Personlig historie i første person («800 gange fyret») | Afsenderen bliver et menneske | «Hvem jeg er» er et CV-afsnit |
| Tilbuddene som rum: foto, hvem, hvor mange, hvor, pris og et dagsprogram 08.30–16.00 | Man ved, hvad man køber | Priser på /saadan-kan-jeg-hjaelpe/, men intet dagsprogram; kurset findes kun som materiale |
| Fire gratis redskaber uden tilmelding + en guide | Man får noget, før man betaler | Gevinstprøvens redskab findes (proeven.stevenwensley.com), men linkes ingen steder |
| Én mørk sektion pr. side, resten papir og tynde linjer | Ro | To mørke bånd på forsiden (erfaringsbåndet er lyst i PR 1) |
| En gratis invitation med dato, kalenderfil og delingsbillede | En grund til at tage kontakt nu | /oplaeg/ uden en dato |

## Idéen for stevenwensley.com

**Beslutningsrummet: hvor nogen skriver under.** Sitet er lokalet, hvor en leder sidder med en gevinst i budgettet og skal stå inde
for den. Det skal føles som et godt styregruppemøde: rolige tal med kilde, én ting ad gangen og en person, der tager ansvar.
Det bærer det, sitet allerede har (gevinsthullet, trappen, casene), og det kursus, Steven vil udbyde («Hvad tør du overlade til AI?»).

Forslag til signaturelement: **underskriftslinjen**, en tynd bronzelinje med en lille tekst under («Ansvarlig», «Målt», «Besluttet»),
brugt sparsomt ved et tal, et citat og kontaktfeltet. Det er ansvar, ikke pen og poesi. Steven afgør det på et preview.

## Rækkefølgen

1. **PR 1 (denne): toppen og ærligheden.** Telefonen i toppen, erfaringsbåndet lyst, løftet om LinkedIn-anbefalinger taget ud.
2. **PR 2: kurset som et rum.** En side for kurset «Hvad tør du overlade til AI?» bygget som /hel-dag på humandirection.dk: hvem,
   hvor mange, hvor, dagsprogrammet time for time, pris (honorar 18.000 kr. pr. dag, Stevens ja 17/12) og en kontaktvej. Kun på preview,
   til Steven siger ja (samme mekanik som Gevinstprøven, `src/_data/udkast.js`).
3. **PR 3: kundens stemme.** Tre til fem navngivne udsagn fra programmerne (NNIT, TCS, Nordea, Nuuday, Banedanmark) under toppen og på
   /programledelse/. Kræver, at Steven beder de personer om et udsagn og deres ja.
4. **PR 4: Steven i aktion.** Fotos fra oplæg, workshops eller styregrupper og originalerne fra fotografen i fuld opløsning,
   med en rolle hver (samme regel som `docs/billeder/lai-fotos.md`). Kræver filerne fra Steven.
5. **PR 5: redskaberne.** Et afsnit «Det kan I bruge i dag»: Gevinstprøvens redskab, AI-overblikket for jeres egen myndighed og
   månedsbrevet, uden tilmelding.
6. **PR 6: underskriftslinjen** og en sidste runde ro på alle sider, hvis Steven vil have signaturen.

Hvad der ikke ændres: sitets regler i `CLAUDE.md` (ingen scripts i siderne, AI-mærket i foden, Steven kun på rigtige fotos,
lånte tal med kilde og dato) og «Tal med mig» → /kontakt/ (Stevens valg A 20/11 2026).
