# Gevinstprøven · målesættet (metodeversion 1.1)

Status: **metodeversion 1.1** efter Sirius' review af redskabet 6/12 2026
(ordret på BYG-1507, afgørelse RET) og hans review af dette dokument 7/12 2026
(ordret på BYG-1504, ACCEPTERET_MED_MINDRE_RETTELSER, R1–R4 indarbejdet). v1 bygger på hans første afgørelse samme dag
(`SIRIUS-AFGOERELSE-2026-12-06.md`). Skrevet af Haruki. Steven sagde ja til at
bygge efter v1 6/12 kl. 21.19. Intet her er til salg, og intet her står på sitet,
før Steven har sagt ja.

Dette dokument er det styrende artefakt for Gevinstprøven. Produktsiden og
redskabet bygges efter det. Ændres metoden, ændres den her først, og
metodeversionen tælles op (§13).

Ordene og reglerne er lånt fra AI-overblikkets designnotat om pris og udbytte
(`Bygmedai/bygmedai-11ty`, `docs/design/BYG-1172-pris-og-udbytte.md`), så en
gennemført prøve kan læses af overblikket som enhver anden kilde, hvis kommunen
selv vælger at offentliggøre den.

Hvad der er ændret fra v0: kontroltiden tælles ikke længere to gange (§9),
mislykkede AI-forsøg regnes med (§6, §9), gulvet håndhæves på alle tre krav og
pr. side (§5), kvaliteten defineres før målingen (§3), og der er et felt for, hvad
den frigjorte tid blev brugt til (§10). Stevens underskrift er omformuleret (§2,
§12), og sammenligningsmåderne har ikke længere en rangorden (§4).

Hvad der er ændret fra 1.0 til 1.1 (Sirius' review af redskabet): en positiv
tidsforskel får kun måned, kroner og pris pr. frigjort time, når konklusionen er
en gevinst (§9 regel 5, 9, 10 og 12); nul og negativt omregnes ikke (§9); en
opgave uden for sin måleperiode tæller ikke med (§5, §9 regel 13); den månedlige
mængde skal have en kilde (§9 regel 5); kvalitetskontrollens dækning vises, og
delvis kontrol kræver en udvælgelsesregel (§3, §9 regel 6); pris pr. frigjort
time kræver samme organisatoriske afgrænsning og et sammenhængende
omkostningsgrundlag (§9 regel 10); ved konflikt mellem filer vinder hovedprøven
(§11); og redskabet leveres som statiske filer gennem Workers (§14). Efter
Sirius' review af dokumentet 7/12: tre populationer holdes adskilt (§5, §9 regel
6 og 13); beløbstyperne behandles hver for sig (§9 regel 10); en
sammenligningsgruppe uden overlap får ingen afledte tal (§7, §9 regel 12); og
resultatsiden siger «tidsforskel», når der ikke er en gevinst (§10).

## 1 Hvad Gevinstprøven er

En kommune måler selv gevinsten af **én** AI-anvendelse. Den måler arbejdet uden
AI og med AI og ser, om der er en forskel, når al tiden er talt med: udførelsen,
den faglige kontrol og genarbejdet. Til sidst står resultatet på **én side**, hvor
hvert tal er mærket **målt**, **beregnet**, **skønnet** eller **ikke målt**, og
hvor prisen står i sine dele.

Den er ikke en business case, ikke en revision, ikke juridisk rådgivning og ikke
en garanti for, at der er en gevinst. Et resultat på nul eller et negativt
resultat er et resultat og vises som sådan. Redskabet skal kunne levere et
negativt resultat til en betalende kunde uden at tøve.

## 2 Hvem gør hvad

| Hvem | Hvad |
| - | - |
| Kommunens ansvarlige (én navngiven person) | Afgrænser anvendelsen, ejer den ene samlede prøvefil, samler registreringerne og står for resultatet |
| Medarbejderne i stikprøven | Registrerer tid og fejl på de udvalgte opgaver, uden navne på borgere. Afleverer til den ansvarlige som delfil eller registrerer på kommunens egen fælles arbejdsflade |
| Steven (begge udgaver) | Et opstartsmøde på en time |
| Steven (den store udgave) | En gennemgang på to timer af måle- og beregningsgrundlaget, metoden og kommunens egne oplysninger om afvigelser, fx ved skærmdeling. Steven modtager og opbevarer ikke prøvefilen. Han skriver under på gennemgangen (§12), ikke på, at gevinsten er rigtig |

Medarbejderne står som bogstavkoder (A, B, C …). Den ansvarlige fordeler
koderne, før nogen registrerer eller får en delfil, så to medarbejdere aldrig
begge er A. I et lille team er en bogstavkode ikke nødvendigvis anonym, og det
skal den ansvarlige sige til medarbejderne. Den ansvarlige står med navn.

Før I starter: fortæl MED-udvalget, at I måler arbejdstid på én opgavetype i fire
uger, og at resultatet handler om anvendelsen, ikke om den enkelte medarbejder.

## 3 Trin 0 · Afgræns anvendelsen, før der måles

En anvendelse er fire ting på én gang (BYG-1172 §2): **løsningen**, **arbejdsgangen**,
**hvem der bruger den** og **perioden**. Eksempel: tale til tekst ved samtaler i
jobcentret, tolv sagsbehandlere, uge 3 til 6.

Skriv ned, før der måles. Redskabet låser felterne, når den første registrering
er gemt; ændres et felt bagefter, står ændringen og datoen på resultatsiden.

1. **Opgaveenheden.** Den ene ting, der tælles og tages tid på, fx «én samtale med
   færdigt notat». Den skal være den samme uden og med AI.
2. **Udvælgelsesreglen.** Hvilke opgaver kommer med i målingen, og hvordan de
   vælges (fx «alle samtaler i perioden» eller «hver anden»). Ikke «dem, der
   passer til AI».
3. **Måleperioden** for hver side af sammenligningen.
4. **Sammenligningsmåden** (§4).
5. **Kvaliteten.** Hvad en færdig og fagligt acceptabel opgave er, hvordan en fejl
   opdages, og hvilke fejl der tælles. De samme kriterier gælder uden og med AI.
   Kontrolleres kun en del af opgaverne, skrives det ned, hvordan de vælges, og
   reglen er den samme på begge sider.
6. **Kompleksiteten**, hvis den betyder meget for tiden: højst tre kategorier,
   defineret på forhånd (fx enkel, almindelig, kompleks).
7. **Den forventede gevinst**, som den står i budgettet eller beslutningen, med
   kilde (dokument, side, dato). Det er påstanden, prøven holder op mod data.
8. **Det arbejde, I vil holde op med**, hvis gevinsten kommer. Uden det kan
   frigjort tid ikke følges (§10).
9. **Hvad der ellers ændrer sig** i perioden (ny lov, nye kolleger, ferie,
   omlægning). Det skal stå på resultatsiden, fordi det kan forklare forskellen.
10. **Prisens afgrænsning:** periode og organisatorisk afgrænsning for prisen (§8).

## 4 Trin 1 · Vælg måden at sammenligne på

Tre måder. Ingen af dem er stærkest i sig selv: en dårlig sammenligningsgruppe
bærer mindre end veltilrettelagte skiftedage. Det, der afgør, er hvor
sammenlignelige opgaverne og folkene er, og hvordan de er valgt. Navnene er dem
fra BYG-1172 §4.

| Måde | Betingelser | Hvad resultatet kan bære |
| - | - | - |
| Sammenligningsgruppe (`comparison_group`) | Samtidige perioder, sammenlignelige opgaver og grupper | Observeret forskel mellem grupperne |
| Skiftedage (`before_after` med skift) | Samme medarbejdere, dage valgt på forhånd, sammenlignelige opgaver | Observeret forskel mellem arbejdsformer |
| Før og efter (`before_after`) | Samme opgaveenhed, sammenlignelig gruppe, samtidige ændringer registreret | Observeret ændring over tid |

Ingen af de tre viser en årsagseffekt. Redskabet skriver valget på resultatsiden
med den sætning, der hører til, fx «Før og efter på samme gruppe. Forskellen kan
også skyldes andet, der ændrede sig i perioden.»

## 5 Trin 2 · Målingen uden AI

Pr. opgave i stikprøven registreres:

- **udførelsestid** i minutter: det produktive arbejde med opgaven;
- **kontroltid** i minutter: faglig kontrol af arbejdet, også når et menneske har
  lavet det;
- **genarbejde** i minutter: rettelser efter en fejl, inden for samme
  observationshorisont uden og med AI;
- **fejl fundet** (ja/nej) efter kriterierne fra §3, og om opgaven blev
  kontrolleret;
- **kompleksitet**, hvis den er valgt i §3;
- **medarbejder** som bogstavkode, aldrig som navn;
- **dato**;
- et **stabilt opgave-id**, som redskabet giver, så en delfil kan importeres igen
  uden dobbelttælling.

De tre tider overlapper ikke. Tiden er aktiv medarbejdertid for alle, der
bidrager til opgaven inden for afgrænsningen. **Mangler en tid, er den ikke
målt. Den bliver aldrig til nul.** En samlet tid over et døgn er mulig, når
flere bidrager, og giver en advarsel, ikke en afvisning.

En opgave indgår i målingen, når den ligger inden for sin sides måleperiode, på
AI-siden efter indkøringen (§9 regel 13). Hvilke beregninger den indgår i,
afhænger derefter af, hvad der er registreret:

| Opgaverne | Bruges til |
| - | - |
| Alle registrerede opgaver i perioden | dækningsgrad, fravalg, AI-anvendelse og kvalitetskontrollens dækning |
| Opgaver med alle tre tider | gulv, median, kvartiler, gennemsnit og følsomhed |
| Kvalitetskontrollerede opgaver i perioden | fejl og fejlandel |

En registreret fejl eller et mislykket AI-forsøg tæller altså med, selvom en af
tiderne mangler. En ny
registrering uden for perioden afvises. En importeret registrering uden for
perioden bevares med en synlig advarsel, men tæller ikke med i gulv, tid, fejl
eller følsomhed. Ændres perioden bagefter, regnes det om, hvilke opgaver der
indgår.

**Gulvet** gælder for hver side af sammenligningen og håndhæves på alle tre krav:
mindst **30 opgaver**, mindst **5 medarbejdere** og mindst **5 arbejdsdage**. Under
gulvet viser redskabet de registrerede værdier, men ingen samlet gevinst og
ingen omregning til måned, og resultatet mærkes **utilstrækkeligt målegrundlag**.
Gulvet er et praktisk minimum, ikke en statistisk garanti; 30 registreringer fra
én medarbejder er ikke 30 uafhængige observationer. Hvor arbejdet varierer meget,
anbefales 60 til 100 opgaver pr. side. Et lille team kan stadig bruge redskabet
som en undersøgende prøve.

Ingen borgeres navne, CPR-numre eller sagsindhold. Redskabet har ingen fritekst
ved opgaverne.

## 6 Trin 3 · Fire ugers drift

Hver opgave i den AI-understøttede arbejdsgang, der falder under
udvælgelsesreglen, registreres med en af fire tilstande:

- **ikke egnet** til AI: opgaven selv egner sig ikke (fast liste: opgaven ligger
  uden for det, løsningen kan; oplysningerne må ikke behandles i løsningen;
  andet);
- **AI fravalgt eller opgivet**, med tilbagefald til manuel behandling (fast
  liste: virkede ikke, for langsom, forkert resultat, passede ikke til opgaven,
  løsningen var ikke tilgængelig, andet). At løsningen var nede eller ikke var
  installeret, er en driftsbegrænsning, ikke en uegnet opgave;
- **AI forsøgt, med genstart**: medarbejderen måtte begynde forfra;
- **AI brugt med succes**.

Uge 1 er indkøring. Den tæller ikke med i målingen af den stabiliserede
arbejdsgang, men de timer, indkøringen kostede, står i prisen (§8).

## 7 Trin 4 · Målingen med AI

Er sammenligningsmåden en sammenligningsgruppe, skal de to sider være målt
samtidig. Redskabet kontrollerer, om de effektive måleperioder overlapper, det
vil sige gruppens periode og perioden med AI efter indkøringen. To grupper målt
1.–10. februar og 15.–28. februar ligger i samme måned, men er ikke målt
samtidig. Uden overlap siger resultatet ikke, at grupperne er sammenlignet
samtidig: tidsforskellen vises, men ingen afledte tal (§9 regel 12), før
afgrænsningen er rettet. Om grupperne fagligt er sammenlignelige, afgør kommunen.

Som §5, samme opgaveenhed, samme udvælgelsesregel, samme kvalitetskriterier og
samme gulv. Målingen omfatter **alle** udvalgte opgaver i den AI-understøttede
arbejdsgang, også de mislykkede forsøg, fravalgene og tilbagefaldene til manuel
behandling, ikke kun de opgaver, hvor AI lykkedes. Kontroltiden er den tid, en
medarbejder bruger på at læse, rette og godkende det, AI har lavet.

## 8 Trin 5 · Prisen i sine dele

Prisen tælles i de dele, BYG-1172 §3 bruger. En del, der ikke kendes, står som
**ikke kendt**. Den bliver aldrig til nul.

| Del | Eksempel | Hvad redskabet spørger om |
| - | - | - |
| Licens og brug | licenser, API-forbrug | Beløb, periode, beløbstype |
| Anskaffelse og opsætning | indkøb, integration | Beløb, engang eller løbende |
| Oplæring, omlægning og indkøring | kurser, vejledninger, uge 1 | Beløb eller timer |
| Intern projekttid | projektleder, it | Timer, og om de er talt med andetsteds |
| Drift og support | leverandør, egen it | Beløb, periode |

For hver del: **beløbstype** (faktisk afholdt, budget eller skøn), **valuta og
moms** (med eller uden), om det er **interne ressourcer eller en udgift**, og
**periode**. For prisen samlet: **dækning** (komplet, delvis eller ukendt).
Kontrol og genarbejde står ikke som en prisdel; de er allerede talt med i den
samlede tid (§9), og at tælle dem igen ville være dobbelttælling.

Prisen står for sig selv og bliver ikke trukket fra gevinsten.

## 9 Regnereglerne

Alle regler ligger i ét regnemodul uden kendskab til skærm og lager, og hvert tal
på resultatsiden kan genberegnes fra registreringerne.

1. **Samlet tid pr. opgave** regnes på den enkelte registrering, før noget
   sammenfattes: samlet tid = udførelse + kontrol + genarbejde. Mangler en af de
   tre, har opgaven ingen samlet tid, og den tæller som ikke målt.
2. **Den typiske opgave** vises som medianen af samlet tid uden og med AI.
3. **Variationen** vises som 25. og 75. percentil, beregnet efter én fast,
   dokumenteret regel i regnemodulet. Kvartilerne beskriver, hvor forskellige
   opgaverne er. De er ikke usikkerheden på gevinsten, og det står på siden.
4. **Tidsforskel pr. opgave** = gennemsnitlig samlet tid uden AI −
   gennemsnitlig samlet tid med AI. Den hedder **kapacitetsgevinst** kun, når
   konklusionen er en gevinst (regel 12). Kontroltiden trækkes ikke fra igen; den er
   allerede med i begge sider. Er gevinsten nul eller negativ, står det. Er
   medianen bedre, mens gennemsnittet er dårligere, vises begge, for det er
   præcis den slags resultat, prøven skal kunne afsløre.
5. **Kapacitet pr. måned** = kapacitetsgevinst pr. opgave × den sammenlignelige
   månedlige mængde af opgaver i hele den AI-understøttede arbejdsgang (ikke kun
   succeserne). Mærkes **skønnet** og «en omregning af fire ugers måling, ikke en
   måling over en måned eller et år». Den beregnes kun, når konklusionen er en
   gevinst (regel 12), og når mængden har en kilde og gælder den målte
   arbejdsgang. Er gevinsten nul eller negativ, omregnes den ikke; resultatet
   står pr. opgave som «ingen forskel» eller «merforbrug».
6. **Fejl** vises som antal og andel blandt de opgaver, der faktisk blev
   kontrolleret, uden og med AI, og **dækningen**: hvor mange af de registrerede
   opgaver i perioden der blev kontrolleret. Nævneren er den samme population,
   som kontrollen udvælges fra (§5), ikke kun de tidsmålte opgaver. Er kontrollen delvis, og er der ingen udvælgelsesregel
   for den (§3), er kvalitetsgrundlaget utilstrækkeligt. Mangler
   kvalitetsmålingen, er den utilstrækkelig, eller stiger fejlene, står en
   positiv tidsforskel aldrig alene som en samlet gevinst. Tid og kvalitet står
   ved siden af hinanden; ingen samlet score.
7. **Usikkerheden** vises som antal opgaver, medarbejdere og dage pr. side,
   spredning, dækningsgrad og metodeforbehold. Ingen konfidensintervaller og
   ingen p-værdier i første version: opgaverne klumper sig om medarbejdere og
   dage, og udvælgelsen er ikke tilfældig.
8. **Følsomhed:** redskabet viser, om tidsforskellen skifter fortegn, når én
   medarbejders registreringer ad gangen lades ude. Intet slettes fra
   hovedresultatet.
9. **Kroner.** Redskabet omregner ikke tid til kroner af sig selv. Giver kommunen
   en timesats med kilde, vises «værdisat tid» mærket **skønnet** med teksten
   «ikke en kontant besparelse», men kun når kapacitet pr. måned er beregnet
   (regel 5). Ingen lønbesparelse, ingen ROI og ingen tilbagebetalingstid.
10. **Pris pr. frigjort time** vises kun, når kapacitet pr. måned er beregnet
    (regel 5), og når pris og tid gælder samme anvendelse: samme organisatoriske
    afgrænsning som den målte arbejdsgang, en dokumenteret sammenlignelig periode
    og et sammenhængende omkostningsgrundlag. Faktiske udgifter, budget og skøn
    behandles hver for sig og lægges aldrig sammen. Forholdstallet regnes kun af
    løbende prisdele med samme beløbstype og samme momsgrundlag, og
    engangsudgifter vises særskilt. Titlen navngiver de prisdele, der er med
    (BYG-1172 §7). Kan et meningsfuldt forholdstal ikke regnes, vises prisdelene
    hver for sig uden forholdstallet.
11. **Målt og beregnet** holdes adskilt: et tal regnet af målinger er beregnet,
    og en omregning til måned eller år er skønnet.
12. **Konklusionen styrer de afledte tal.** Er gulvet ikke nået på begge sider
    (§5), beregnes regel 4, 5, 8, 9 og 10 ikke. Er gulvet nået, gælder:

    | Resultat | Tid pr. opgave | Kapacitet pr. måned | Værdisat tid | Pris pr. frigjort time |
    | - | - | - | - | - |
    | Positiv tid, fejl ikke steget | vises | ja | ja | ja |
    | Positiv tid, fejl steget | vises | nej | nej | nej |
    | Positiv tid, kvalitet ikke målt eller utilstrækkelig | vises | nej | nej | nej |
    | Nul | «ingen forskel» | nej | nej | nej |
    | Negativ tid | «merforbrug» | nej | nej | nej |

    «Ja» betyder, at reglens øvrige betingelser også skal være opfyldt. Er
    sammenligningsmåden en sammenligningsgruppe, og overlapper de effektive
    måleperioder ikke (§7), er svaret «nej» i alle tre kolonner, og tiden står
    som tidsforskel. Står tiden ikke som en gevinst, bruger resultatsiden,
    følsomheden og beregningsgrundlaget ordet «tidsforskel» (§10).
13. **Hvilke opgaver indgår.** Én regel i regnemodulet afgør, om en opgave ligger
    i sin måleperiode (§5), og både registreringen og resultatet bruger den, så de
    aldrig tæller forskelligt. Derefter afgør tabellen i §5, hvilke beregninger
    opgaven indgår i.

## 10 Resultatsiden

Resultatsiden er ledelsens sammenfatning og kan printes på én A4-side, uden at
forbehold skjules eller teksten presses ned. Den fulde metode, observationerne,
prisens detaljer og beregningsgrundlaget kan åbnes i redskabet og ligger i
prøvefilen. Siden har:

- anvendelsen, perioden og den ansvarlige;
- den forventede gevinst med kilde, ved siden af det målte;
- måden at sammenligne på og den sætning, der hører til;
- tid (typisk opgave, variation og tidsforskel, der kun hedder
  kapacitetsgevinst, når konklusionen er en gevinst), fejl med
  kvalitetskontrollens dækning og opgavernes fire tilstande fra §6, hvert tal
  mærket målt, beregnet, skønnet eller ikke målt, med antal opgaver,
  medarbejdere og datoer, og antallet af registreringer uden for perioden, som
  er udeladt;
- prisen i sine dele, hver mærket faktisk, budget, skøn eller ikke kendt, og
  prisens dækning;
- det, der ellers ændrede sig i perioden, og ændringer i afgrænsningen undervejs;
- **hvad der er sket med den eventuelt frigjorte tid**: planlagt, besluttet,
  observeret eller ikke fulgt op, med en kort beskrivelse (mere borgertid,
  kortere ventetid, lavere udgifter). Prøven kræver ikke, at gevinsten er
  realiseret efter fire uger; den viser forskellen på målt og realiseret. Er
  konklusionen ikke en gevinst, hedder afsnittet «Opfølgning på den forventede
  gevinst», og kommunens planer står der uden at blive kaldt en effekt;
- det, prøven ikke kan sige (fx ingen årsagseffekt, ingen måling af kvaliteten
  for borgeren, hvis den ikke er målt);
- metodeversionen, prøvens id og kontrolsummens korte form, øverst;
- i den store udgave: Stevens gennemgang med underskrift (§12) og dato. Er den
  ikke underskrevet, står det tydeligt, og siden siger ikke, at en gennemgang
  har fundet sted.

Tekstfelterne, der står på resultatsiden, har synlige længdegrænser, så siden
kan holde sig til én A4-side uden at noget skæres af i stilhed. Steven valgte
6/12: resultatsiden i 9 pt, og grænserne er 350 tegn for det, der ellers
ændrede sig, 250 for den forventede gevinst, 200 for den frigjorte tid og 200
for gennemgangens afvigelser. Den fulde tekst står i beregningsgrundlaget, og
beregningsgrundlaget kan rumme en længere forklaring end sammenfatningen.

## 11 Data, lagring og uafhængighed

- Alt registreres og regnes i browseren. Redskabet sender ingen måledata til os,
  og vi opbevarer intet.
- Browserens lager er arbejdslager, ikke dokumentation. Redskabet viser, om det
  virker, hvornår prøven sidst er gemt, og hvornår en fil sidst er eksporteret.
  Lokale prøver kan slettes med én knap.
- Kommunens ansvarlige ejer én samlet prøvefil. Medarbejderne kan aflevere
  delfiler, som den ansvarlige importerer; opgave-id'et forhindrer
  dobbelttælling. Har samme opgave forskellige værdier i de to filer, beholdes
  hovedprøvens udgave; den ansvarlige ser forskellen og kan vælge den
  indkommende. Ens registreringer springes over, og nye lægges til. En opgave,
  der er slettet i en af filerne, kommer ikke igen, uanset hvilken fil der
  lægges til hvilken: listen over slettede opgaver er foreningsmængden af begge
  filers lister. Den ansvarlige ser, hvilke eksisterende registreringer en
  import vil fjerne, før importen gennemføres. At en opgave mangler i en
  delfil, er ikke en sletning. Ingen synkronisering, ingen brugerstyring, ingen
  server.
- Resultatet er kommunens. Offentliggør kommunen det, kan AI-overblikket høste det
  som enhver anden kilde, med de samme regler og en anden læser. Der er ingen
  direkte forbindelse mellem redskabet og overblikket.
- Et køb ændrer intet i det, overblikket viser om kommunen, og giver ingen særlig
  adgang, klassifikation eller behandling.

## 12 Hvad hver udgave indeholder

| | 15.000 kr. ekskl. moms | 35.000 kr. ekskl. moms |
| - | - | - |
| Redskabet og målesættet | ja | ja |
| Opstartsmøde, en time | ja | ja |
| Stevens gennemgang af måle- og beregningsgrundlaget, to timer | nej | ja |
| Stevens underskrift på gennemgangen | nej | ja |

Underskriften lyder:

> Jeg har gennemgået prøvens fremlagte måle- og beregningsgrundlag. Min vurdering
> af metodens anvendelse og eventuelle afvigelser fremgår af gennemgangen. Jeg har
> ikke foretaget uafhængig revision af kommunens registreringer.

Er metoden ikke fulgt, får kommunen en gennemgang, der dokumenterer
afvigelserne, ikke en underskrift, der skjuler dem.

Priserne er Stevens ja via koordinatoren 6/12 2026 («fuld kraft frem» på
redskabsrapporten). Ydelsen sættes først til salg, når redskabet kan leveres og
er prøvet hele vejen igennem (se Linear-sagerne).

## 13 Prøvefilen

```json
{
  "schemaVersion": 1,
  "methodVersion": "1.1",
  "toolVersion": "1.0.0",
  "trialId": "…",
  "createdAt": "…",
  "exportedAt": "…",
  "payload": {},
  "integrity": { "algorithm": "SHA-256", "digest": "…" }
}
```

- Kontrolsummen dækker `schemaVersion`, `methodVersion`, `trialId`, `createdAt`
  og hele `payload`, serialiseret deterministisk: nøgler sorteret, ingen
  mellemrum, tal som JSON-tal, tekst i NFC. `exportedAt` og `toolVersion` er ikke
  med, så samme prøve giver samme sum ved hver eksport.
- Kontrolsummen kan vise, at filen er ændret uden at summen er regnet om. Den er
  **ikke** en manipulationssikring og kaldes ikke sådan.
- Ved import valideres format, datatyper og kontrolsum, før noget i den åbne
  prøve ændres. En ugyldig fil afvises og overskriver intet. En ukendt
  skemaversion afvises.
- Resultater genberegnes altid fra registreringerne. Resultatfelter i en fil
  tæller ikke.
- Metodeversionen følger prøven, så en senere ændring af reglerne ikke stille
  omskriver en afsluttet prøve. Redskabet regner kun efter sin egen
  metodeversion; en fil med en anden afvises med en forklaring og regnes ikke
  om i stilhed. Version 1.0 blev aldrig udleveret. Afløses en udleveret
  metodeversion senere af en ny, skal tidligere prøver stadig kunne åbnes og
  regnes efter deres egen metode, fx med en bevaret udgave af redskabet. Det
  kræver ikke flere regnemotorer nu.
- Skemaversion 1 gøres færdig før første udlevering. Første udlevering er den
  første fil hos en kommune, også i en ekstern pilot, ikke først den første
  betalende kunde. Derefter giver enhver ændring, der gør tidligere gyldige
  prøvefiler ugyldige, en ny skemaversion.

## 14 Hvor redskabet bor (Sirius' afgørelse A og B)

- `proeven.stevenwensley.com`. Redskabet leveres som statiske filer gennem
  Cloudflare Workers Static Assets fra dette repo, kilden i
  `apps/gevinstproeven/` uden for Eleventys `src/`, med eget byggeoutput, egen
  `_headers` og egen udrulning (Sirius 6/12, erstatter Pages, fordi Cloudflares
  oprettelsesguide for Pages afviste at koble et nyt projekt til dette repo,
  som allerede er i brug).
  Byggets overvågede stier er `apps/gevinstproeven/**`, `src/assets/fonts/**`
  og `favicon.ico`, fordi bygget henter skrift og ikon derfra.
- Almindelig JavaScript, ingen afhængigheder. Fem lag: registrering, validering,
  regnemodul (rene funktioner, prøvet med repoets Node-prøver), lagring og
  resultat.
- Ingen Worker-serverkode, Functions, runtime-bindings, database, login i
  redskabet, API, tredjepartskode eller Web Analytics. Al behandling af
  måledata foregår i kommunens browser. `src/_headers` kopieres ikke. CSP:
  `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none';`
- Adgangsbeskyttede previews kan bruges til afprøvning. Aktiv
  produktionsudrulning og offentliggørelse på produktets domæne sker først efter
  Stevens ja, og det samme gælder produktsiden.
