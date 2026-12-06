# Gevinstprøven · målesættet (udkast v0)

Status: **udkast** til Sirius' gennemgang og Stevens ja. Skrevet af Haruki 6/12 2026.
Intet her er til salg, og intet her står på sitet, før Steven har sagt ja.

Dette dokument er det styrende artefakt for Gevinstprøven. Produktsiden og
redskabet bygges efter det. Ændres metoden, ændres den her først.

Ordene og reglerne er lånt fra AI-overblikkets designnotat om pris og udbytte
(`Bygmedai/bygmedai-11ty`, `docs/design/BYG-1172-pris-og-udbytte.md`), så en
gennemført prøve kan læses af overblikket som enhver anden kilde, hvis kommunen
selv vælger at offentliggøre den.

## 1 Hvad Gevinstprøven er

En kommune måler selv gevinsten af **én** AI-anvendelse. Den måler arbejdet før,
i fire uger med AI og efter. Til sidst står resultatet på **én side**, hvor hvert
tal er mærket **målt**, **skønnet** eller **ikke målt**, og hvor prisen står i
sine dele.

Den er ikke en business case, ikke en revision, ikke juridisk rådgivning og ikke
en garanti for, at der er en gevinst. Et resultat på nul eller et negativt
resultat er et resultat og vises som sådan.

## 2 Hvem gør hvad

| Hvem | Hvad |
| - | - |
| Kommunens ansvarlige (én navngiven person) | Afgrænser anvendelsen, sætter målingen i gang og står for resultatet |
| Medarbejderne i stikprøven | Registrerer tid og fejl på de udvalgte opgaver, uden navne på borgere |
| Steven (begge udgaver) | Et opstartsmøde på en time |
| Steven (den store udgave) | Gennemgår resultatsiden og skriver under på, at metoden er fulgt. Ikke på, at gevinsten er rigtig |

Før I starter: fortæl MED-udvalget, at I måler arbejdstid på én opgavetype i fire
uger, og at resultatet handler om anvendelsen, ikke om den enkelte medarbejder.

## 3 Trin 0 · Afgræns anvendelsen

En anvendelse er fire ting på én gang (BYG-1172 §2): **løsningen**, **arbejdsgangen**,
**hvem der bruger den** og **perioden**. Eksempel: tale til tekst ved samtaler i
jobcentret, tolv sagsbehandlere, uge 3 til 6.

Skriv ned, før der måles:

1. **Opgaveenheden.** Den ene ting, der tælles og tages tid på, fx «én samtale med
   færdigt notat». Den skal være den samme før og efter.
2. **Den forventede gevinst**, som den står i budgettet eller beslutningen, med
   kilde (dokument, side, dato). Det er påstanden, prøven holder op mod data.
3. **Det arbejde, I vil holde op med**, hvis gevinsten kommer. Uden det kan
   frigjort tid ikke følges.
4. **Hvad der ellers ændrer sig** i perioden (ny lov, nye kolleger, ferie,
   omlægning). Det skal stå på resultatsiden, fordi det kan forklare forskellen.

## 4 Trin 1 · Vælg måden at sammenligne på

Tre måder, i rækkefølge efter hvor meget de kan bære. Navnene er dem fra BYG-1172 §4.

| Måde | Hvornår | Hvad den kan sige |
| - | - | - |
| Sammenligningsgruppe (`comparison_group`) | En gruppe bruger AI, en sammenlignelig gruppe gør ikke, i samme uger | Mest. Stadig ikke en årsagseffekt, hvis grupperne ikke er tilfældigt valgt |
| Skiftedage (`before_after` med skift) | AI er allerede i brug og kan slås fra på aftalte dage | Mellem. Samme folk, samme uger |
| Før og efter (`before_after`) | AI er ikke i brug endnu | Mindst. Alt andet, der ændrer sig, ligger i forskellen |

Redskabet skriver valget på resultatsiden med den sætning, der hører til, fx «Før
og efter på samme gruppe. Forskellen kan også skyldes andet, der ændrede sig i
perioden.»

## 5 Trin 2 · Udgangsmåling

Pr. opgave i stikprøven registreres:

- **tid** fra opgaven begynder, til den er færdig, i minutter;
- **fejl fundet bagefter** (ja/nej) og **genarbejde** i minutter;
- **medarbejder** som bogstav (A, B, C …), aldrig som navn;
- **dato**.

Mindst **30 opgaver** fordelt på mindst **5 medarbejdere** og mindst **5
arbejdsdage**. Færre end 30 kan registreres, men resultatsiden siger så «for få
opgaver til at konkludere» og viser ingen forskel.

Ingen borgeres navne, CPR-numre eller sagsindhold. Redskabet har ingen fritekst
ved opgaverne.

## 6 Trin 3 · Fire ugers drift

Hver uge registreres:

- **antal opgaver** af typen i alt, og hvor mange der blev løst med AI;
- **antal gange, AI blev fravalgt**, og hvorfor (fast liste: virkede ikke, for
  langsom, forkert resultat, passede ikke til opgaven, andet).

Uge 1 er indkøring og tæller ikke med i eftermålingen.

## 7 Trin 4 · Eftermåling

Som udgangsmålingen, samme opgaveenhed, mindst 30 opgaver, i uge 4. Med AI
registreres desuden **kontroltid**: den tid, en medarbejder bruger på at læse,
rette og godkende det, AI har lavet. Den er en del af prisen, ikke en fodnote.

## 8 Trin 5 · Prisen i sine dele

Prisen tælles i de dele, BYG-1172 §3 bruger. En del, der ikke kendes, står som
**ikke kendt**. Den bliver aldrig til nul.

| Del | Eksempel | Hvad redskabet spørger om |
| - | - | - |
| Licens og brug | licenser, API-forbrug | Beløb, periode, faktisk afholdt eller budget |
| Anskaffelse og opsætning | indkøb, integration | Beløb, engang eller løbende |
| Oplæring og omlægning | kurser, vejledninger | Beløb eller timer |
| Intern projekttid | projektleder, it | Timer, og om de er talt med andetsteds |
| Drift og support | leverandør, egen it | Beløb, periode |
| Faglig kontrol og genarbejde | fra målingen | Beregnes af redskabet |

Hvert beløb mærkes **faktisk afholdt**, **budget** eller **skøn**. Prisen står for
sig selv og bliver ikke trukket fra gevinsten.

## 9 Regnereglerne

1. **Tid pr. opgave** vises som median og spredning (25 til 75 pct.) før og efter,
   ikke som et gennemsnit alene.
2. **Bruttotid sparet** pr. opgave = median før − median efter.
3. **Nettotid sparet** pr. opgave = bruttotid − kontroltid − ekstra genarbejde.
   Er nettotiden nul eller negativ, står det.
4. **Tid pr. måned** = nettotid × antal opgaver med AI i uge 2 til 4, omregnet til
   en måned. Mærkes **skønnet** og «årlig takt er ikke en måling over et år».
5. **Kroner.** Redskabet omregner ikke tid til kroner af sig selv. Giver kommunen
   en timesats med kilde, vises «værdisat tid» mærket **skønnet** med teksten
   «ikke en kontant besparelse». Ingen ROI og ingen tilbagebetalingstid.
6. **Pris pr. frigjort time** vises kun, når pris og tid gælder samme anvendelse
   og periode, og titlen navngiver de prisdele, der er med (BYG-1172 §7).
7. **Fejl** vises som andel af opgaverne før og efter, med antal.

## 10 Resultatsiden

Én side, der kan printes som PDF. Den har:

- anvendelsen, perioden og den ansvarlige;
- den forventede gevinst med kilde, ved siden af det målte;
- måden at sammenligne på og den sætning, der hører til;
- tid, fejl, kontrol og fravalg, hvert tal mærket målt, skønnet eller ikke målt,
  med antal opgaver og datoer;
- prisen i sine dele, hver mærket faktisk, budget, skøn eller ikke kendt;
- det, der ellers ændrede sig i perioden;
- det, prøven ikke kan sige (fx ingen årsagseffekt ved før og efter, ingen
  måling af kvaliteten for borgeren, hvis den ikke er målt);
- i den store udgave: Stevens underskrift på, at metoden er fulgt, med dato.

## 11 Data og uafhængighed

- Alt registreres og regnes i browseren. Intet sendes til os, og vi opbevarer
  intet. Kommunen gemmer sin prøve som fil og kan åbne den igen.
- Resultatet er kommunens. Offentliggør kommunen det, kan AI-overblikket høste det
  som enhver anden kilde, med de samme regler og en anden læser.
- Et køb ændrer intet i det, overblikket viser om kommunen.

## 12 Hvad hver udgave indeholder

| | 15.000 kr. ekskl. moms | 35.000 kr. ekskl. moms |
| - | - | - |
| Redskabet og målesættet | ja | ja |
| Opstartsmøde, en time | ja | ja |
| Stevens gennemgang af resultatsiden | nej | ja, to timer |
| Stevens underskrift på, at metoden er fulgt | nej | ja |

Priserne er Stevens ja via koordinatoren 6/12 2026 («fuld kraft frem» på
redskabsrapporten). Ydelsen sættes først til salg, når redskabet kan leveres og
er prøvet hele vejen igennem (se Linear-sagerne).

## 13 Åbne spørgsmål til Sirius

1. Holder tre sammenligningsmåder, eller skal før og efter fravælges helt?
2. Er 30 opgaver, 5 medarbejdere og 5 dage et forsvarligt gulv, eller skal
   gulvet afhænge af spredningen?
3. Skal kontroltid også måles i udgangsmålingen (kontrol af menneskers arbejde),
   så nettotiden sammenligner lige med lige?
4. Er median og kvartiler den rigtige visning for en digitaliseringschef, eller
   skal der et interval på forskellen?
