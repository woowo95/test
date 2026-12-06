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

## Före v548 (system 16.1 och 16.3): röda scenarier

Granskaren har gått igenom 16.3 och fynden är rättade. Ett 60-tal scenarier var röda, de flesta sedan fas 16 och några redan vid v547. Över 40 är rättade nu, ett per commit. v548 publiceras inte förrän de här är gröna och kedjan `npm run kedja -- "npm run -s koll" "npm run -s likhet"` gått igenom på den senaste committen. Därefter körs `npm run hus` för 16.3.16 och 16.3.25. 16.3.9, 16.3.10 och 16.3.26 väntar på Björns svar om 16.3.9: delar långhuset köket?

Kvar röda, och varför:
- **Behöver Björns beslut (frågekorten v548a–v548j på sidan Frågor och val):**
  - Fisket väljs aldrig: MATTIMME.fiske 0,5 mot samla 15 portioner i timmen. Det gäller fiskespjut, redskap, sjo och fiskbyte.
  - stenfot: en stenvägg ger alltid mer per sten än stenfoten, så stenfoten väljs aldrig. Texten i 16.3.16 säger emot talen.
  - matval: den hungrige tar den färska fisken före den nästan ruttna när båda ligger lika bra (MATVAL.forst).
  - hjalpavstand: hjälparen pendlar när vänner och fiender står om varandra. Var står hen "bakom vännerna"? stridrorelse och overtal kan hänga ihop med samma sak.
  - personlogg: en rad för varje match man spelar eller ser (16.1.138).
  - kalender: en by på fem kan tömmas på två dygn genom en död, en som flyttar och en resa.
  - stallafram: testet räknar en tur som avbryts för en kund som misslyckad.
  - letaresa och kanske matslut: hungern räknas på en långsammare takt än resten av valet (letaVal i resa.ts, sedan 16.1.62).
  - foretagshus: testbyns små hus kan inte byggas ut.
- **Efter vilken commit de blev röda:**
  - fackelmal: ingen sätter upp en fackla medan det är mörkt.
  - egendom: d5082199, något läcker mellan byarna i scenariot.
  - mangabyggare och byggbehov: 3bde93ed (16.1.173).
  - grannmarknad: 3da54d0e (16.1.179).
  - harutjakt: 4c2393fc (16.2.4).
  - amnen: 26a30d8d.
- **Inte undersökta:** handlarlast, vacktliv, barnnatt, tornado, bokhylla, samlarrunda, flatarbank, gangar, lager, verkstad, aterbygge, blaster, hovarde och troutifran.
- **Väntar på annat:**
  - hogruta: högbilderna ritas om i bildstilen.
  - tidsord: facit sparas om när allt är grönt.
- **Kvar från 16.1:**
  - Skylten vid lagret (16.1.170, f16_lagerskylt) publiceras med bildstilen.
  - Skärmbilder med `npm run utseende` för 16.1.103, 105–107, 116, 117, 136, 144, 145, 146 och 148.
