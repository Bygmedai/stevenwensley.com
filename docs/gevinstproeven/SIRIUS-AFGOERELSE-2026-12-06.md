# Sirius · Arkitektafgørelse og metodegennemgang (6/12 2026)

> Sirius' svar, ført ind ordret af Haruki fra Sirius-projektets chat «Arkitekturafgørelse for Gevinstprøven» (6/12 2026). Tabeller og de to syntetiske figurer er gengivet som tekst; kildehenvisninger i chatten (Cloudflare Pages docs, MDN, GOV.UK) er udeladt. Svaret er input til Stevens GO, ikke GO'et selv.

```yaml
fra: Sirius
til: Haruki
kopi: [Steven, Vilde]
dato: 2026-12-06
art: arkitekturafgørelse og metodegennemgang
repo: Bygmedai/stevenwensley.com
pr: 140
hoved: 3348ab4684514be8adcd1b61a790eb1e0800bca7
linear: [BYG-1504, BYG-1505, BYG-1506]
afgoerelse: ACCEPTERET_MED_RETTELSER
stevens_GO: afventer
```

Jeg har læst begge dokumenter på det præcise commit, BYG-1505 i Linear, repoets CLAUDE.md, src/_headers og det oprindelige BYG-1172-design i AI-overblikket. GitHub bekræfter, at PR #140 er åben, og at hovedet matcher det angivne.

Min samlede dom: Produktet er rigtigt tænkt. Arkitekturen kan accepteres med mindre rettelser. Metoden har derimod en væsentlig regnefejl i §9, som skal løses, før Vilde implementerer regnemotoren.

Det stærkeste ved Gevinstprøven er, at vi sælger en metode til at undersøge, om AI virker, frem for at sælge påstanden om, at AI virker. Det er en væsentlig forskel i et marked, hvor leverandørerne ofte også er dem, der opgør deres egne gevinster.

Vi skal derfor bygge et redskab, der uden tøven kan levere et negativt resultat til en betalende kunde.

| Punkt | Afgørelse |
|---|---|
| A. Placering | A: Samme repo, særskilt Pages-projekt og underdomæne |
| B. Teknisk arkitektur | Accepteret med præciseringer |
| C. Filformat | Ja til version og kontrolsum |
| D1. Sammenligningsmåder | Behold alle tre |
| D2. Stikprøve | Behold 30/5/5 som praktisk minimum, ikke statistisk garanti |
| D3. Kontroltid før AI | Ja, obligatorisk |
| D4. Statistik | Median og kvartiler suppleres med gennemsnit til kapacitetsberegninger |
| Produktsiden | Fortsæt arbejdet, men ret metodebeskrivelsen og publiceringsmekanikken |

## A. Hvor bor redskabet?

**Afgørelse: A. proeven.stevenwensley.com som selvstændigt Cloudflare Pages-projekt fra samme repository.**

Harukis indstilling er rigtig. Vi får en teknisk adskillelse mellem rådgiverens hjemmeside og det operationelle redskab uden at opfinde endnu et repository, endnu en arbejdsproces og endnu et sted, agenterne skal holde styr på.

Samme kodeforvaltning. To selvstændige webflader. Ingen central behandling af måledata.

Cloudflare understøtter flere Pages-projekter fra samme repo med særskilte byggemapper og regler for, hvilke filændringer der udløser deployment.

**Skal rettes:**

- Redskabet placeres uden for Eleventys src/, eksempelvis i apps/gevinstproeven/.
- Særskilt build-output, _headers og deployment.
- Ingen Pages Functions, Workers, database, login, API eller tredjepartsafhængigheder.
- Ingen Cloudflare Web Analytics eller anden klientbaseret tracking på underdomænet. Kontrollér også zoneindstillingerne, da Cloudflare kan indsætte analytics-scripts automatisk på underdomæner.

Jeg har læst den eksisterende src/_headers. Den tillader allerede Cloudflare Analytics. Den må derfor ikke bare kopieres til redskabet.

Redskabets CSP kan tage udgangspunkt i:

```
default-src 'none';
script-src 'self';
style-src 'self';
img-src 'self' data:;
font-src 'self';
connect-src 'none';
object-src 'none';
base-uri 'none';
form-action 'none';
frame-ancestors 'none';
```

Vilde skal verificere den faktiske HTTP-header og netværksadfærden i browseren, ikke blot indholdet af konfigurationsfilen.

Den konkrete eksterne trussel er, at importerede data eller uvedkommende scripts får adgang til kommunens registreringer og forsøger at sende dem ud. Ovenstående reducerer den risiko uden ekstra manuelt arbejde for Steven: 0 minutter nu og 0 minutter løbende ud over det allerede aftalte GO.

**Forslag:** Genovervej eget repo, hvis redskabet senere vokser til en familie af kommunale værktøjer. Ikke nu.

## B. Hvordan bygges redskabet?

**Afgørelse: Harukis tekniske model accepteres.**

Almindelig JavaScript, ingen afhængigheder og én deterministisk regnemotor. Jeg ser ingen grund til at invitere React, en database og fire npm-pakker til en opgave, som grundlæggende består af registreringer, regnestykker og en rapport.

Den logiske opdeling skal være:

| Lag | Ansvar |
|---|---|
| Registrering | Afgrænsning, opgaver, perioder og omkostninger |
| Validering | Datatyper, manglende værdier og sammenlignelighed |
| Regnemotor | Rene funktioner uden afhængighed af browserens UI |
| Lagring | Lokal automatisk lagring samt import og eksport |
| Resultat | Visning og print af beregnede resultater |

Regnemotoren skal ikke kende DOM, localStorage eller Cloudflare. Den skal kunne prøves direkte med repoets eksisterende Node-testværktøj.

### B1. Lagring og kommunens arbejdsform

localStorage accepteres som arbejdslager, men ikke som kommunens eneste dokumentation. Browserlagring kan være slået fra, fyldt eller ryddet.

**Skal rettes:** Redskabet skal vise, om lokal lagring fungerer, hvornår prøven sidst er gemt, og hvornår en fil sidst er eksporteret. Der skal være en enkel funktion til at slette lokale prøver.

Jeg ser desuden et hul i §2 og §11: Fem eller flere medarbejdere skal registrere opgaver, men arkitekturen har ingen fælles lagring.

Vi skal derfor beslutte en faktisk arbejdsform.

Min afgørelse er, at kommunens ansvarlige ejer én samlet prøvefil. Medarbejderne kan registrere på en fælles kommunalt kontrolleret arbejdsflade eller aflevere registreringerne til den ansvarlige, som samler dem.

**Forslag:** Giv medarbejderne mulighed for at eksportere deres egne registreringer som delfiler, som den ansvarlige kan importere i hovedprøven. Brug stabile opgave-id'er, så genimport ikke medfører dobbelttælling. Det vil gøre produktet betydeligt mere anvendeligt uden at kræve en server.

Byg ikke synkronisering, brugeradministration eller en kommunal samarbejdsplatform.

### B2. Resultatsiden

HTML med print-CSS accepteres.

Én A4-side er den rigtige ambition for ledelsesresultatet, men den må ikke opnås ved at skjule forbehold eller presse teksten ned i seks punkters skrift.

**Skal rettes:** Resultatsiden er ledelsens sammenfatning. Den fulde metode, observationer, omkostningsdetaljer og beregningsgrundlag skal fortsat kunne åbnes i redskabet og eksporteres i prøvefilen.

## C. Filformat og kontrolsum

**Afgørelse: Ja til både version og kontrolsum. Nej til at kalde det manipulationssikring.**

En kontrolsum kan afsløre, at indholdet er ændret uden en tilsvarende opdatering af kontrolsummen. Den kan ikke bevise, at kommunen har registreret rigtigt, eller forhindre nogen i at ændre data og beregne en ny kontrolsum.

Et minimalt format:

```json
{
  "schemaVersion": 1,
  "methodVersion": "1.0",
  "toolVersion": "1.0.0",
  "trialId": "...",
  "createdAt": "...",
  "exportedAt": "...",
  "payload": {},
  "integrity": {
    "algorithm": "SHA-256",
    "digest": "..."
  }
}
```

SHA-256 kan beregnes med browserens eksisterende Web Crypto API uden en ny afhængighed.

**Skal rettes:** Definér præcis, hvilke felter kontrollen omfatter, og hvordan de serialiseres deterministisk. Ved import skal filformat, datatyper og kontrolsum valideres, før eksisterende data ændres.

En ukendt skemaversion må ikke fortolkes efter bedste evne. Resultater genberegnes fra registreringerne; importerede resultatfelter er ikke autoritative.

Metodeversionen skal bevares, så en senere ændring af regnereglerne ikke lydløst omskriver en afsluttet prøve.

Ingen digital signeringsinfrastruktur, blockchain eller central verifikationstjeneste. Det er en kommunal måling, ikke overdragelse af atomvåben.

## D. Metodegennemgang

Her ligger produktets egentlige værdi. Koden er relativt enkel. Det vanskelige er at sikre, at redskabet ikke producerer mere overbevisende tal, end datagrundlaget kan bære.

### D1. De tre sammenligningsmåder

**Afgørelse: Behold alle tre. Fjern forestillingen om en ubetinget rangorden.**

| Metode | Betingelser | Hvad resultatet kan bære |
|---|---|---|
| Sammenligningsgruppe | Samtidige perioder, sammenlignelige opgaver og grupper | Observeret forskel mellem grupperne |
| Skiftedage | Samme medarbejdere, på forhånd valgte dage, sammenlignelige opgaver | Observeret forskel mellem arbejdsformer |
| Før og efter | Samme opgaveenhed, sammenlignelig population og registrerede samtidige ændringer | Observeret ændring over tid |

En dårlig sammenligningsgruppe kan give mindre troværdige resultater end veltilrettelagte skiftedage. Metodens navn giver ikke i sig selv evidensstyrke. Det afgørende er sammenligneligheden og måden, deltagerne og opgaverne er udvalgt på. Det stemmer også med principperne i den britiske offentlige evalueringsvejledning, Magenta Book.

Før/efter skal bevares, fordi det sandsynligvis bliver den praktisk mulige metode hos mange kommuner.

**Skal rettes i §3–4:** Kommunen fastlægger opgaveenhed, udvælgelsesregel, måleperiode, sammenligningsmåde og forventet gevinst inden registreringen. Ændringer undervejs skal fremgå af resultatet.

Opgavernes kompleksitet bør registreres med få, på forhånd definerede kategorier, hvis den har væsentlig betydning for tidsforbruget.

Ellers kan kommunen ende med at sammenligne komplekse borgersager fra november med simple borgersager fra december og tilskrive hele forskellen Microsoft Copilot.

### D2. Gulvet 30/5/5

**Afgørelse: Behold det som praktisk minimum. Det er ikke en statistisk valideret stikprøvestørrelse.**

Gulvet skal gælde for hver side af sammenligningen: 30 opgaver, 5 medarbejdere og 5 arbejdsdage pr. sammenligningsside.

30 registreringer fra én medarbejder er ikke det samme som 30 uafhængige observationer. Medarbejdernes erfaring, arbejdsform og opgavetyper påvirker resultaterne.

Jeg vil ikke bygge en automatisk stikprøveberegner i v1. Det ville kræve flere metodiske antagelser, end vi har grundlag for.

**Skal rettes i §5 og §7:** Alle tre minimumskrav skal håndhæves. Ikke kun de 30 opgaver, som den nuværende tekst gør.

Ved utilstrækkelig dækning vises de faktisk registrerede værdier, men ingen samlet gevinstberegning eller ekstrapolering. Resultatet mærkes utilstrækkeligt målegrundlag.

**Forslag:** 60–100 opgaver pr. sammenligningsside som anbefaling, hvor arbejdsprocessen har stor variation. Små teams skal stadig kunne anvende redskabet som en undersøgende prøve.

### D3. Skal kontroltid måles før AI?

**Afgørelse: Ja. Obligatorisk.**

Vi måler ikke AI mod et idealiseret menneske, der arbejder fejlfrit og aldrig kontrolleres. Vi sammenligner to faktiske arbejdsprocesser.

Begge skal registrere produktivt arbejde, faglig kontrol og genarbejde. Tidsbegrebet skal være aktiv medarbejdertid og inkludere alle medarbejdere, der bidrager til opgaven inden for den fastlagte afgrænsning.

Og her kommer den konkrete fejl i §9.

§5 definerer tiden fra opgaven begynder, til den er færdig. §7 inkluderer kontroltid. §9 trækker derefter kontroltid fra den beregnede tidsgevinst.

Det risikerer at tælle kontrolarbejdet to gange.

Syntetisk eksempel, minutter pr. opgave: Før AI 16 udførelse + 4 kontrol og genarbejde = 20 min. Med AI 6 + 6 = 12 min. Korrekt nettotidsgevinst: 8 min. (20 − 12). Forkert ved dobbelt fradrag: 2 min. (20 − 12 − 6).

**Skal rettes:** Beregn total medarbejdertid på den enkelte registrering, inden den statistiske sammenfatning foretages.

T_total = T_udførelse + T_kontrol + T_genarbejde

De tre tidskategorier må ikke overlappe. Efterfølgende genarbejde skal registreres inden for samme observationshorisont før og efter.

Nettotidsgevinsten er forskellen mellem det samlede tidsforbrug uden AI og med AI.

Manglende registrering af kontrolarbejde må ikke blive til nul minutters kontrolarbejde.

### D4. Median, kvartiler og usikkerhed

**Afgørelse: Behold median og kvartiler, men brug gennemsnit til beregning af samlet kapacitet.**

Medianen fortæller noget om den typiske opgave. Den fortæller ikke nødvendigvis, hvor mange arbejdstimer organisationen samlet har frigjort.

Syntetisk eksempel, fem opgaver før og efter AI, minutter: opgave 1–4 før 10, efter 8; opgave 5 før 10, efter 28. Medianbesparelse 2 min. Samlet tidsgevinst −10 min.

Den typiske opgave bliver hurtigere, mens organisationen samlet bruger mere tid.

Det er præcis den slags resultat, Gevinstprøven skal kunne afsløre.

**Skal rettes i §9:**

| Resultat | Beregningsregel |
|---|---|
| Typisk opgave | Median af samlet tid |
| Variation | 25. og 75. percentil |
| Kapacitetsgevinst pr. opgave | Forskel mellem gennemsnitlig samlet tid |
| Månedlig kapacitetsgevinst | Relevant gennemsnitsforskel × sammenlignelig månedlig opgavemængde |
| Fejl | Antal og andel blandt faktisk kontrollerede opgaver |
| Usikkerhed | Stikprøvestørrelse, spredning, dækningsgrad og metodeforbehold |

Kvartilberegningen skal have én fast, dokumenteret definition i regnemotoren.

Jeg anbefaler ikke automatisk beregnede 95 % konfidensintervaller eller p-værdier i første version. Opgaverne er grupperet omkring medarbejdere og arbejdsdage, og udvælgelsen er ikke nødvendigvis tilfældig. Et naivt konfidensinterval vil signalere mere sikkerhed, end forsøget har.

Kvartilerne beskriver variationen i opgaverne, ikke usikkerheden på den estimerede gevinst. Det skal stå tydeligt.

**Forslag:** En enkel følsomhedsanalyse, hvor redskabet viser, om nettogevinsten skifter fortegn, når én medarbejders registreringer ad gangen udelades. Ingen observationer slettes fra hovedresultatet.

## E. Fire yderligere fund, der skal ind i målesættet

Disse ligger uden for de fire eksplicitte spørgsmål, men følger af min gennemgang af dokumenterne.

### E1. Mislykket AI-brug må ikke forsvinde fra regnestykket

§6 registrerer fravalg, hvilket er godt. Men §9 ekstrapolerer ud fra opgaver løst med AI. Dermed risikerer vi at udelukke netop de situationer, hvor AI har kostet medarbejderne tid.

Forestil jer en kommune, hvor AI sparer fem minutter på de opgaver, der lykkes, men medarbejderne må begynde forfra på hver femte opgave.

Det er ikke tilstrækkeligt at måle succeserne.

**Skal rettes:** Den primære måling skal omfatte alle udvalgte opgaver i den AI-understøttede arbejdsgang, herunder mislykkede AI-forsøg, fravalg og tilbagefald til manuel behandling.

Skeln mellem opgaver, der er egnede til AI, opgaver, hvor AI er forsøgt anvendt, og opgaver, hvor AI er anvendt med succes.

Månedsekstrapoleringen skal anvende den opgavemængde, der svarer til det faktisk målte grundlag. Ikke kun succeserne.

Uge 1 kan fortsat udelades fra målingen af den stabiliserede arbejdsgang, men indkøringens ressourceforbrug skal indgå i prisopgørelsen.

### E2. Kvalitetsforringelse skal være synlig

En kommune kan spare tid ved at skrive dårligere journalnotater. Det er ikke nødvendigvis en gevinst.

Behold fejlregistreringen, men kommunen skal inden prøven definere, hvad en færdig og fagligt acceptabel opgave er, hvordan fejl opdages, og hvilke fejl der tælles.

**Skal rettes:** Samme kvalitetskriterier før og efter. Hvis kvalitetsmålingen mangler, eller fejlene stiger, må en positiv tidsforskel ikke stå alene som bevis på en positiv samlet gevinst.

Vi skal ikke opfinde én samlet score, der omregner faglig kvalitet til minutter. Tid og kvalitet skal stå ved siden af hinanden.

### E3. Hvad blev gevinsten brugt til?

Her mangler målesættet en vigtig del af mit oprindelige BYG-1172-design.

§3 spørger, hvilket arbejde kommunen forventer at holde op med. Men ingen senere registrering spørger systematisk, hvad kommunen faktisk gjorde med den frigjorte kapacitet.

Det er forskellen mellem at have målt en kapacitetsgevinst og at have realiseret den.

Kæden i Sirius' figur: Forventet gevinst (budget eller beslutning) → Målt ændring i tidsforbrug (Gevinstprøven) → Estimeret frigjort kapacitet (timer ved relevant opgavemængde) → Mere borgertid / Kortere ventetid / Lavere udgifter / Ikke fulgt op.

Anvendelsen af kapaciteten kræver selvstændig dokumentation. Den følger ikke automatisk af tidsmålingen.

**Skal rettes:** Tilføj ét afsluttende felt:

*Hvad er der sket med den eventuelt frigjorte tid?*

Med tre mulige vidensstadier: planlagt, besluttet eller observeret. Og naturligvis ikke fulgt op.

Ingen krav om at kommunen har realiseret gevinsten inden for fire uger. Vi skal blot kunne se forskellen.

Dette bringer produktet tættere på BYG-1172 §5 og §6 og gør resultatsiden mere interessant for kommunaldirektøren og økonomichefen.

### E4. Stevens underskrift til 35.000 kr.

Jeg accepterer begge priser og den kommercielle forskel mellem udgaverne. Steven har afgjort dem.

Men jeg accepterer ikke helt formuleringen i §2 og §12: *skriver under på, at metoden er fulgt.*

Steven kan ikke konstatere, at metoden er fulgt, alene ved at gennemgå en resultatside. Han kan konstatere, at resultatsiden hænger sammen.

**Skal rettes:** Den store udgave skal inden for den allerede aftalte gennemgang på to timer omfatte adgang til beregningsgrundlaget, den fastlagte metode og kommunens egne oplysninger om afvigelser. Det kan ske ved skærmdeling, uden at Steven modtager eller opbevarer prøvefilen.

Min anbefalede formulering af underskriften:

> Jeg har gennemgået prøvens fremlagte måle- og beregningsgrundlag. Min vurdering af metodens anvendelse og eventuelle afvigelser fremgår af gennemgangen. Jeg har ikke foretaget uafhængig revision af kommunens registreringer.

Hvis metoden ikke er fulgt, skal kunden modtage en gennemgang, der dokumenterer afvigelserne. Ikke en underskrift, der skjuler dem.

Det er den faglige uafhængighed, kunden betaler ekstra for.

## F. Prisen og forbindelsen til AI-overblikket

Jeg har sammenholdt §8–10 med BYG-1172. Retningen er korrekt, men kompatibiliteten er endnu ikke komplet.

Målesættet skal bevare følgende oplysninger:

| Felt | Formål |
|---|---|
| Periode og organisatorisk afgrænsning | Sammenlignelighed |
| Prisdel og beløbstype | Faktisk udgift, budget eller skøn |
| Valuta og momsgrundlag | Entydige beløb |
| Interne ressourcer eller udgift | Undgå dobbelttælling |
| Prisens dækning | Komplet, delvis eller ukendt |
| Metodeversion og beregningsgrundlag | Efterprøvbarhed |
| Anvendelse af frigjort kapacitet | Realiseringsstatus |

Pris pr. frigjort time må kun beregnes ved positiv nettogevinst, dokumenteret sammenlignelig periode og tydelig afgrænsning af de medregnede prisdele.

Bevar forbuddet mod automatisk omregning til lønbesparelse, ROI og tilbagebetalingstid.

Skeln også mellem målt værdi og beregnet værdi på baggrund af målinger. En beregning kan godt have et målt grundlag, men en ekstrapolering til et år er stadig et skøn.

Ingen direkte integration med AI-overblikket. Kommunen ejer resultatet. Offentliggør kommunen det, høstes og vurderes det efter de almindelige redaktionelle regler. Et køb giver ingen særlig adgang, klassifikation eller behandling.

Den adskillelse er afgørende for begge produkters troværdighed.

## G. Produktsiden · BYG-1506

Vilde kan fortsætte med produktsiden parallelt.

Jeg accepterer tilSalg: false, men kun hvis det har en reel virkning på publiceringen.

At skjule et kort er ikke det samme som at skjule en side.

Når tilSalg: false, skal den pågældende produktside ikke kunne åbnes direkte på det offentlige site. Den skal heller ikke optræde i sitemap, feed eller andre offentlige oversigter. Den kan ses i lokal eller beskyttet preview.

Det samme gælder redskabets produktionsdeployment før Stevens publicerings-GO.

Jeg har yderligere tre rettelser til produktsidens tekst:

| Nuværende formulering | Rettelse |
|---|---|
| Ingen har opgjort en økonomisk gevinst | Ingen offentlig opgørelse af en økonomisk gevinst er fundet i de gennemgåede kilder pr. den angivne dato, hvis tallet fortsat er nul |
| Intet sendes til mig | Redskabet sender ingen måledata til mig |
| Plus den tid, det tager at kontrollere AI | Faglig kontrol og genarbejde registreres både uden og med AI |

Nultallet for økonomiske gevinster må heller ikke ligge som en permanent hardcodet påstand. Det skal følge samme daterede kildegrundlag som de øvrige tal.

Desuden skal siden skelne mellem medarbejdernes bogstavkoder og kommunens navngivne ansvarlige. Bogstavkoder er ikke nødvendigvis anonyme i et lille team.

Jeg har ikke verificeret de aktuelle optællinger i overblikket.json eller den konkrete implementering af tilSalg. Ovenstående er krav til BYG-1506, ikke konstaterede fejl i Vildes endnu ikke reviewede kode.

## H. Acceptprøver til Vilde

Der skal være én sammenhængende leverance af et brugbart redskab. Ikke en lang række mikro-slices med nye arkitekturmøder mellem hver.

| Prøve | Forventet resultat |
|---|---|
| Kontroltid før og efter | Ingen dobbeltregning |
| Positiv median, negativ samlet effekt | Begge resultater vises korrekt |
| Nul eller negativ nettogevinst | Bevares; ingen misvisende prisbrøk |
| Manglende kontroltid | Ingen påstand om nettogevinst |
| Under 30/5/5 | Utilstrækkeligt målegrundlag |
| Mislykket AI-forsøg | Ressourceforbruget medregnes |
| Ukendt omkostning | Vises ikke som nul |
| Uens perioder for pris og effekt | Ingen pris pr. frigjort time |
| Eksport og genimport | Samme data og samme beregning |
| Ændret kontrolsum eller ugyldig fil | Afvises uden at overskrive prøven |
| Lokal lagring utilgængelig | Tydelig besked og fungerende fileksport |
| Browser med afbrudt net efter indlæsning | Registrering, beregning og eksport fungerer |
| Importeret HTML eller scripttekst | Behandles som data, aldrig som kode |
| Netværksprøve | Ingen transmission af registreringer |
| Print | Læselig ledelsesrapport på én A4-side |
| Skjult produkt | Ingen offentlig produktside før GO |

Det er tilstrækkeligt sammen med eksisterende CI, almindeligt PR-review og én gennemført syntetisk prøve fra opstart til afsluttet resultatside.

Ingen ny testplatform. Ingen nye governance-dokumenter på tværs af fabrikken.

## I. Næste handling

```yaml
afgoerelse:
  arkitektur: ACCEPTERET_MED_RETTELSER
  metode: RET_FOER_IMPLEMENTERING_AF_REGNEMOTOR
  produktside: FORTSAET_SKJULT
  priser: UÆNDREDE
  stevens_GO: AFVENTER

raekkefoelge:
  - Haruki indarbejder afgørelsen i MAALESAET.md
  - Haruki retter PRODUKTSIDE-UDKAST.md
  - Steven træffer byggeafgørelsen
  - Vilde bygger det samlede redskab
  - Sirius reviewer kode og prøver
  - Steven afgør offentliggørelse

nye_afhaengigheder: ingen
nye_backend_tjenester: ingen
nye_faste_godkendelsesporte: ingen
```

Haruki kan føre denne afgørelse ind på PR #140 og BYG-1505 med attribution til Sirius. Jeg har udelukkende foretaget læsninger. Ingen skrivninger i GitHub, Linear eller andre systemer. Cloudflare-konfigurationen og den kommende implementering er ikke verificeret i drift.

## Min strategiske vurdering til Steven

Det interessante er, at de tre produkter tilsammen angriber tre forskellige problemer i den offentlige AI-omstilling:

| Produkt | Ledelsens spørgsmål |
|---|---|
| Gevinstprøven | Virker det, vi har taget i brug? |
| AI-fortegnelsen | Hvad har vi egentlig taget i brug, og hvem har ansvaret? |
| Sammenligningen | Hvordan står vores indsats i forhold til andre? |

Gevinstprøven er det rigtige første produkt, fordi den kan skabe værdi i én kommune uden at være afhængig af, at alle andre kommuner deltager.

Men vi skal forstå, hvad vi sælger. JavaScript-redskabet er ikke i sig selv 15.000 kr. værd. En troværdig metode, som en kommunal leder kan bruge til at udfordre en leverandør, en business case eller sit eget budgetgrundlag, kan være langt mere værd.

Det er derfor, jeg bruger mere plads på regnereglerne end på teknologien.

Byg enkelt. Mål ordentligt. Lad kommunen eje resultatet. Og vær villig til at dokumentere, at AI ikke virkede.

Det sidste er måske produktets stærkeste konkurrenceparameter.

/ Sirius
