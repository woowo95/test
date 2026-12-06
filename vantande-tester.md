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

Granskaren har gått igenom 16.3 och fynden är rättade. Ett 60-tal scenarier var röda, de flesta sedan fas 16 och några redan vid v547. Över 40 är rättade nu, ett per commit. v548 publiceras inte förrän de här är gröna och kedjan `npm run kedja -- "npm run -s koll" "npm run -s likhet"` gått igenom på den senaste committen. Därefter körs `npm run hus` för 16.3.9, 16.3.16 och 16.3.25. 16.3.10 och 16.3.26 väntar på att 16.3.9 är grön.

Körda lokalt på 27e6860d. Gröna: radkunskap, radglomska, radglomska2, radbar, floder, flodslinga, letaresa, matslut, stallafram, personlogg, matval, kalender, mattimme, foretagshus, nyttrum, nyttflygel, forradsrum, hemmen, kokrum, egendom, grannmarknad, amnen, handlarlast, tornado, flatarbank och gangar.

Kvar röda, och varför:
- **Väntar på Björns svar (frågekorten v548k–v548o på sidan Frågor och val):**
  - fiskespjut, redskap, sjo och fiskbyte (v548k): spjutet ger ungefär 2–3 fiskar i timmen mot samlandets 19–32 portioner, och längtan efter protein väger högst 1,5 gånger, så ingen fiskar.
  - stenfot (v548l): timmer kostar ungefär 3 och stenfoten ungefär 19,5 (byggsten med frakt), och stenfoten håller 3,3 gånger så länge, så timmer vinner alltid.
  - nattsomn (v548m): vilan stiger vid elden på natten, så den som är utvilad när mörkret kommer lägger sig aldrig.
  - barnnatt (v548o): ett utvilat barn går till elden ungefär en gång på sex när det vaknar; tre byten händer i 3–5 av 40 körningar, före och efter leran.
- **Undersöks:** bokhylla, verkstad, mangabyggare, byggbehov, hovarde, lager, aterbygge (byggen), blaster, fackelmal, harutjakt, samlarrunda, vacktliv, troutifran, hjalpavstand, stridrorelse och overtal.
- Kvar att köra: `npm run likhet`, `npm run varldgranska`, radmatt, radregler, radhandel och fas 15:s resescenarier.
- **Väntar på annat:**
  - hogruta: högbilderna ritas om i bildstilen.
  - tidsord: facit sparas om när allt är grönt.
- **Kvar från 16.1:**
  - Skylten vid lagret (16.1.170, f16_lagerskylt) publiceras med bildstilen.
  - Skärmbilder med `npm run utseende` för 16.1.103, 105–107, 116, 117, 136, 144, 145, 146 och 148.
