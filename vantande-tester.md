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

## System 16.1 (till och med 16.1.181): återstår före v548

- Kedjan `npm run kedja -- "npm run -s koll" "npm run -s likhet"` stoppades efter tre minuter: kör den på den senaste committen. Likheten för 16.1.178 är grön; 179–181 är inte prövade med likheten.
- Scenariot hogruta är rött: högbilderna som är större än rutan (lök några och många, pilarna några och många, torrgräset många, byggstenen och kalken) ritas om i bildstilen, en version var som Björn säger ja eller nej till (steg 16.1.167). Nyckeln till bild-API:t finns inte på MacBooken.
- Skylten vid lagret (16.1.170) har tre versioner i bildstilen (f16_lagerskylt); bildstilen publiceras med spelet.
- Granskaren efter systemet (`npm run granska` och arbetsflödet granska), sedan publiceringen (v548) och "Läget just nu". Stegen 16.1.162–181 är redan avbockade med v548 och avvikelserna inskrivna; 16.1.167 står kvar med det som återstår.
- Skärmbilder med `npm run utseende` för stegen som ändrat bilden: 16.1.103, 105–107, 116, 117, 136, 144, 145, 146 och 148.

## System 16.3 (16.3.11–16.3.25): återstår före v548

- Kedjan `npm run kedja -- "npm run -s koll" "npm run -s likhet"` stoppades medan koll gick (Björn stängde testet). Kör den på den senaste committen; den gäller också 16.1 ovan.
- `npm run hus` för 16.3.16 och 16.3.25 (hur många vägar och stenfötter byarna väljer).
- Granskaren efter systemet (`npm run granska` och arbetsflödet granska), sedan publiceringen av spelet (v548) och bildstilen. Stegen 16.3.11–25 är avbockade med v548.
- 16.3.9, 16.3.10 och 16.3.26 väntar på Björns svar om 16.3.9 (delar långhuset köket?).
