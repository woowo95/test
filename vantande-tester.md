# Väntande tester

## Steg 11.1.69 Gånganimationen (görs från MacBooken, med Mac minin)

- Bilden avgör redan själv om någon går (riktning() och stalle() i ui/manniskor.ts, sedan steg 10.2.55): benen rör sig när personens plats i bilden (platsAv, utan knuffarna) flyttat sig mer än 1e-4 rutor sedan förra bilden. Ändå syns folk gå på stället.
- Leta grundorsaken i det levande spelet: troligen flyttar platsAv sig lite hela tiden för den som står still (sträckan räknas om när aktiviteten väljs om, eller interpolationen mellan slagen följer en liten flytt i simuleringen). Logga platsAv per bild för en som står still.
- Vakten i testerna (larm när någon ritas med gånganimationen utan att ha flyttat sig) kräver att figurerna ritas: kör den i webbläsaren som `npm run utseende` gör, gärna på Mac minin över natten.

## Frågor till Björn (från natten till 20 november)

- Benspaden görs inte längre i någon av testbyarna på 50 dygn (50 år i spelet, sju veckor i verkligheten): benen går först till sylen, nålarna och snarorna. Den står nu bland det sällsynta i testet. Ska benen räcka till spaden tidigare (en sak för fasens Balans), eller är det rätt att den kommer sent?
- Att grunda en värld med 400 års förhistoria tar ungefär 45 s datortid. Det märks när en ny by grundas. Går det bra, eller ska förhistorien räknas medan spelet redan visas?
- Steg 12.1.11 (vägarna i världen snabbare) säger att det inte ändrar spelet, men bara en av de tre delarna gör det. Vägarna slås nu upp per par i stället för att letas i en lista (byggt, samma spel). De två andra delarna ändrar spelet. Att glömma vägar ingen använt på länge gör att resans plan räknar med fågelvägen gånger omvägen tills vägen gåtts igen. Att räkna resans poäng en gång i timmen (sex minuter i verkligheten) gör att en resenär väljer på poäng som kan vara upp till en timme gamla. Ska de byggas ändå, så att spelet blir lite annorlunda, eller räcker uppslagningen per par tills mätningen (`npm run varldkostnad`) visar att resorna kostar för mycket?

## Steg 16.1.28 Ikappräkningen slutar på 100 % (mäts på MacBooken)

- Mät i webbläsaren på MacBooken med en timmes och sex timmars frånvaro: ingen lång uppgift över 200 ms mellan att stapeln står på 100 % och att sammanställningen syns (Prestanda i utvecklarverktygen). Molnet har ingen riktig webbläsare med arbetaren och sparningen.

## Steg 16.1.138 Byns del till skatten (DELNING.rik 600 → 3000)

- Värdet valdes ur de sparade testbyarna: skattelagen kommer vid en rikedom på 800–1 800, och med 3 000 är byns andel 0,4–0,7 då. Svepet i steget (`npm run jamfor -- 35 16 --svep delning.rik=1500/3000/5000`) är för långt för molnet. Kör det på MacBooken och se att ingen gräns i Gränserna för balansen bryts vid 3 000; välj annars 1 500 eller 5 000 och rätta steget.
- `npm run likhet` körs i fasens kedja.

## Steg 16.3.69 Rutornas huvud (bara gränssnittet)

- Kör `npm run samma` (spelet ska vara oförändrat) och `npm run utseende` (rutorna för hus, station, sjö och fält med styckena under huvudet i hela bredden) på den senaste committen. För långa för molnet; `ui-ren` är grön.

## Steg 16.3.70 De som funderar på en teknik (bara gränssnittet)

- Kört i molnet på commit aca06af9: `npm run samma` gav "Samma utveckling som förut" (1747 s). `npm run utseende` med FALL=dag LAGE=ljust (dator och mobil): inget larm gäller teknikens ruta (.tinfo .tank); larmen som finns (utanfor 3, rader 16, delat 15, liten 4, kontrast 14, palett 4, finger 35, tata 8, overlapp 4, avstand 2, skala 26, punkter utanför paletten på kartan) gäller andra rutor och flikar. Kör hela `npm run utseende` (alla fall och båda lägena) på MacBooken.

## Före v548 (system 16.1 och 16.3): röda scenarier

Granskaren har gått igenom 16.3 och fynden är rättade. Ett 60-tal scenarier var röda, de flesta sedan fas 16 och några redan vid v547. Över 40 är rättade nu, ett per commit. v548 publiceras inte förrän de här är gröna och kedjan `npm run kedja -- "npm run -s koll" "npm run -s likhet"` gått igenom på den senaste committen. Därefter körs `npm run hus` för 16.3.9, 16.3.16 och 16.3.25. 16.3.10 och 16.3.26 väntar på att 16.3.9 är grön.

Körda lokalt på 2be0bd2e (koll) och rättade efter det. Allt som inte väntar på Björn är grönt, utom det under Väntar på annat.

Kvar röda, och varför:
- **Väntar på Björns svar (frågekorten v548k–v548y på sidan Frågor och val):**
  - fiskespjut, redskap, sjo, fiskbyte och abborre (v548k): samlandet ger alltid mer mat i timmen än fisket.
  - stenfot (v548l): timmer blir alltid billigast per år.
  - nattsomn (v548m): den som är utvilad när mörkret kommer lägger sig aldrig.
  - barnnatt (v548o): tre byten på en natt i 3–5 av 40 körningar.
  - overtal och hjalpavstand (v548p): få strider, precis vid gränserna.
  - hovarde (v548q): skäran görs fort men står på plats 14.
  - aterbygge (v548r): ett hus byggs ut just när byn väcks.
  - blaster (v548s): en liten by som delar allt gräver ingen malm.
  - troutifran (v548t): testbyn dör ut.
  - stenring (v548u): två stenar över när ringen läggs.
  - rovarflyr (v548v): gänget räknas som hot igen när en björn anfaller det.
  - radmat (v548w): testbyn plundras ner till tre.
  - hararna (v548x): på kartor i scenariernas och spelets storlek når alla kartor taket åtta grupper.
  - anfallet (v548y): gänget rör sig i 22 av 79 prov; striden är längre i den nya testbyn.
- Körda: `npm run likhet` (4 av 4 byar exakt lika i 30 dygn), radregler och radhandel (inga fel; raden ligger långt från facit i folk, mat och rikedom, vilket hör till fasens Balans) och `npm run hus` (två textvakter rättade i 971ddb17).
- Kvar att köra: `npm run varldgranska`, radmatt och fas 15:s resescenarier. Kedjan med koll körs när frågekorten är besvarade, på MacBooken: i molnet (fyra kärnor) blev `npm run koll` inte klart på två timmar på 8a2ba454 (16.3.119). Stegen 16.3.100–119 är byggda sedan den senaste kedjan; 16.3.105, 110 och 118 väntar på frågekorten sp8–sp10.
- **Väntar på annat:**
  - hogruta: högbilderna ritas om i bildstilen.
  - tidsord: facit sparas om när allt är grönt.
- **Kvar från 16.1:**
  - Skylten vid lagret (16.1.170, f16_lagerskylt) publiceras med bildstilen.
  - Skärmbilder med `npm run utseende` för 16.1.103, 105–107, 116, 117, 136, 144, 145, 146 och 148.

## Steg 16.3.72 Värdet i .thoughts behåller sin bredd (bara gränssnittet)

- Kör `npm run samma` (spelet ska vara oförändrat) och `npm run utseende` (humörets och behovens förklaringar i personfliken, dator och mobil) på den senaste committen. För långa för molnet; scenariot `tankevarden` är grönt.

## Steg 16.3.73 Talet och ordet samtal står ihop (bara gränssnittet)

- Kör `npm run samma` (spelet ska vara oförändrat) och `npm run utseende` (Relationer i personfliken: "1037 samtal" på en rad, dator och mobil) på den senaste committen. För långa för molnet; scenariot `ui-ren` är grönt.

## Steg 16.3.74 Raden under grafen i Byns tal bryts mellan delarna (bara gränssnittet)

- Kör `npm run samma` (spelet ska vara oförändrat) och `npm run utseende` (Byns tal: datumet, tipset och "nu" under den första grafen, dator och mobil) på den senaste committen. För långa för molnet; scenariot `grafaxlar` är grönt.

## Steg 16.3.75 Mitten i listan över skador och brister får sin fulla bredd (bara gränssnittet)

- Kör `npm run samma` (spelet ska vara oförändrat) och `npm run utseende` (fliken Hälsa hos en med skador och en brist: namnen på en rad, texten till höger bryts, dator och mobil) på den senaste committen. För långa för molnet; scenariot `skaderader` är grönt.

## Steg 16.3.76 Etiketten ovanför värdet i en smal ruta (bara gränssnittet)

- Kör `npm run samma` (spelet ska vara oförändrat) och `npm run utseende` (Styret med legitimitetens delar utfällda: etiketten ovanför värdet i rutan Legitimitet på datorn, bredvid i mobilen; grannklanernas rutor och budgeten) på den senaste committen. För långa för molnet; scenariot `smalarutor` är grönt.

## Steg 16.3.77 Rutan över porträttraden (bara gränssnittet)

- Kör `npm run samma` (spelet ska vara oförändrat) och `npm run utseende` (rutan över porträttraden med porträttet längst till höger: figuren och sista raden till vänster om runstenarna, dator och mobil) på den senaste committen. För långa för molnet; scenariot `portrattruta` är grönt.

## Steg 16.3.78 Raden By ur testerna bryts mellan fälten och knapparna (bara gränssnittet)

- Kör `npm run samma` (spelet ska vara oförändrat) och `npm run utseende` (inställningarna i testläget: "+ By ur testerna" på en rad och knappen ⤒ inne i panelen, dator och mobil) på den senaste committen. För långa för molnet; scenariot `testbyrad` är grönt.

## Steg 16.3.79 Det stora porträttet i personens ruta är 128 punkter i mobilen (bara gränssnittet)

- Kör `npm run samma` (spelet ska vara oförändrat) och `npm run utseende` (personens ruta: porträttet 160 punkter på datorn och 128 i mobilen, det hen gör på en rad bredvid) på den senaste committen. För långa för molnet; scenariot `storaportrattet` är grönt.
