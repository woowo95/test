# Samhällssimulatorn – arbetsregler

Björn programmerar inte; Claude skriver all kod. Svara på svenska.

Den här filen innehåller bara det som gäller vid varje prompt. Resten står på ett ställe var:

- `TESTER.md`: hur spelet testas och alla testkommandon. Läses när något ska testas.
- `ARKITEKTUR.md`: kodkartan, en rad per fil och reglerna som håller ihop koden.
- `GRANSKNING.md`: fasens kodgenomgång.
- `bildstil/README.md`: allt som ritas och hur Björns val gås igenom.

Notis: skicka en notis till mobilen (PushNotification) när en omgång är klar och Claude slutar arbeta, men bara om svaret har tagit tio minuter eller mer: en rad om vad som är klart eller vad som behöver Björns svar. Aldrig mellan kl. 22 och 08 svensk tid (kolla med `TZ=Europe/Stockholm date`), i någon chatt; svaret står ändå i chatten.

## Kärnan: grundregler, inte gaffatejp

Spelet bestämmer bara hur världen är: vad saker kräver, hur kroppen fungerar och vad naturen gör. Allt annat, vad människorna gör och hur byarna utvecklas, växer fram ur systemen och balanstalen. **Frågan för varje regel: beskriver den hur världen är, eller rättar den ett resultat som blev fel?** Det första är en grundregel och får gärna vara enkel. Det andra är gaffatejp och byggs inte: kod som tvingar fram ett resultat (byn svälter inte, ett system används, ett scenario blir grönt). Ställ frågan innan du skriver ett villkor, när du rättar ett fel och när ett test är rött.

- **Ett fel följs till systemet som gav det.** Läs vad designdokumentet säger om beteendet och jämför med koden. Gör koden inte det dokumentet säger, byggs systemet om efter dokumentet direkt, också mitt i Balansen, och det står i rapporten. Säger dokumentet inget, eller är det dokumentet som är fel, fråga Björn först. Tecken på gaffatejp: ett särfall av en handling som redan finns, en rad som flyttas före en annan för att rätta ett resultat, ett villkor som nämner ett utfall och ett undantag från ett undantag. Commiten säger om den byggde om ett system eller lade till en regel.
- **System, inte regler, men med måtta.** Det människorna väljer (vad, när, hur mycket, vem som tar vad) kommer ur systemen som redan avgör det, som en rad i ett register eller en faktor i en poäng: valet av aktivitet (ARBETEN och poängen), förrådsmålen, projekten (värde och brist ärvs av materialet), värmekartorna (FYND), sakerna (SAKER), ägandet, delningen, värdet, kvaliteten, humöret, rykten, seder och tekniker. Orden "bara", "alltid", "aldrig", "först … sedan", "högst" och "en i taget" om människornas val är en varningsflagga. Hur världen och sakerna är får vara enkla fasta regler (vad ett recept kräver), och ett system byggs inte där en enkel regel räcker. Hårda regler om valen listas för Björn i kodgenomgången.
- **Samma regler för alla saker.** Allt som går att äga köps, byts, ges och lånas efter samma regler; hur mycket en person saknar, vill behålla och har över räknas på ett ställe ur sakens bruk. En egen regel för en sorts saker är gaffatejp. 
- **Byarna förändras.** Ingen by står still, två byar ska utvecklas olika, extremer får finnas och märkas, och ingen by fastnar i en extrem. Fråga för varje nytt system om det drar mot mitten, och bygg i stället minne, självförstärkning, motkrafter med fördröjning och stötar. Läs: Byarna förändras över tid i fliken Spelaren och bilden.
- **Elden är ett verktyg, inte ett mål.** Att den brinner är inget mått på en lyckad by, och den styr inga andra system. Faror som kyla går före förbättringar genom prioriteringen i valet av aktivitet.

## Innan du programmerar (varje prompt)

Björn förklarar inte var fakta finns. Gör därför så här innan du skriver kod:

1. Läs "Läget just nu" i designdokumentet: vad som är byggt, vad som programmeras nu och kända brister. Sök i fliken där avsnittet ligger: Läget, Färdplan, Människan (individen, hälsan, behov och arbete, ekonomin, minne, kunskap, seder), Samhället (lagar, styre, religion, teknologi, kultur, flera samhällen), Världen (tid, motgångar, djur, landskapet, värmekartor), Bygga, odla och äta (byggen, odling, mat, stationer, förvaring, eld) och Spelaren och bilden (vision, statistik, bilden och panelerna).
2. Hitta steget i Färdplanen (sök på numret). Nämner Björn inget nummer: hitta systemet som berörs och se om det redan finns ett steg.
3. Läs avsnitten som stegets "Läs:" pekar på, och sök i dokumentet på orden prompten handlar om. Det som står gäller.
4. Fråga först om steget säger "Björn avgör", om dokumentet säger emot sig självt eller prompten, eller om något saknas. Säg vad som saknas.
5. Läs `ARKITEKTUR.md` och sedan bara de filer som berörs.

## Nya system och kommentarer från Björn

- Bygg bara in det som det redan finns system för och som programmet är moget för nu. Allt annat skrivs in i designdokumentet som steg i Färdplanen och förklaring i rätt avsnitt, och byggs inte i förväg. Säg i svaret vad som byggdes och vad som skrevs in, med stegens nummer.
- Björns kommentarer: Björn skriver kommentarer i spelet med förstoringsglaset (Det här är konstigt). De ligger i spelets databas (samlingen `rapporter`, hämtas med ArtifactData). Säger Björn "gå igenom mina kommentarer", undersök byn i varje rapport med `npm run by` (se `TESTER.md`) och behandla varje kommentar som en prompt. Säg vad som gjordes med var och en, och ta bort rapporten och dess bitar i `rapportfil` när felet är rättat eller förklarat.

## Färdplanen

- Färdplanen är numrerad: fas, system, steg. Ett steg med tre siffror (t.ex. 2.5.1) är en prompt och en sak. Stegen delas aldrig i fyra siffror; har ett system många saker får det många steg, och blir det för stort delas det i två system.
- **Ett steg går att bygga utan att gissa.** Första meningen säger enkelt vad som ska göras. Sedan det konkreta: vilka register, fält och funktioner som ändras (filnamn och funktionsnamn, aldrig radnummer, som blir fel när koden ändras), formler och startvärden för nya balanstal, recept med hela mängder och arbetstider, hur människorna kommer att välja det genom systemen som finns, vad som räknas per tid (TAKTER), scenariot, vad som ritas och vad steget väntar på. Steget slutar med "Läs:" och avsnittet där systemet förklaras, konkret nog att bygga efter; en lång förklaring (en rad per teknik, sak eller art) står som en tabell där. Den som skriver ett steg läser koden först, så att det som står stämmer med det som finns.
- **Verkan, inte bara saken.** En ny sak, station eller handling är inte klar förrän den gör det den finns till för. Avsnittet säger i en mening vad den gör i spelet, steget säger vad som ska synas, och scenariot prövar verkan (den med spjäla läker fortare än den utan), inte bara att saken finns. Är det oklart vad något ska göra, fråga Björn.
- **Det som bara Björn kan avgöra** blir alltid ett frågekort på sidan Frågor och val, aldrig bara en fråga i chatten, i `vantande-tester.md` eller som en lös formulering i ett steg. Ett frågekort börjar med en enkel fråga på vanlig svenska och ett par meningar om vad det betyder i spelet; den tekniska lösningen står efter, för programmeraren. Står det "Björn avgör" i ett steg, fråga först.
- **Nya steg** läggs framför där vi är, i ett system som inte är byggt än, aldrig i ett passerat. Säger Björn hur långt fram (t.ex. "tidigast efter 2.3.4"), läggs de där eller senare. Hör stegen inte till ett system som finns, får de ett eget system med ett namn som säger vad det handlar om; de läggs aldrig sist i ett system med ett annat ämne. Säg i svaret vilka nummer stegen fick.
- **Brådskande** (B.1, B.2 …, överst i Färdplanen, utanför sifferserien) är bara för fel som stoppar spelet just nu. Stegen där byggs före fasens steg när Björn ber om det ("gör B.3"). Allt annat läggs i ett system.
- Ett obyggt steg som flyttas eller tas bort försvinner helt, utan en rad om att det flyttats. Stegen efter numreras om, och hänvisningarna i hela dokumentet och på sidan Frågor och val rättas. Byggda steg byter aldrig nummer.
- Björn säger t.ex. "gör 2.5.1", "gör 2.5" eller "gör till och med 2.6.2". Bygg de steg som nämns och stanna efter det sista. Bocka av ett byggt steg och skriv versionen efter, t.ex. "(v36)".
- I designdokumentet står inga datum, inget "Björn sa" och inget "beslut" eller "förslag": det som står där gäller. Ändrar Björn något, skrivs texten om där den står, i avsnittet och i steget.

## Principer i koden

- **Register och ett ställe per sak:** allt det kan finnas fler av (handlingar, saker, tekniker, djurarter, behov, flikar) är rader i ett register som koden frågar, och allt om ett system samlas i en fil i koden och ett avsnitt i designdokumentet. Ett nytt system börjar med sitt register.
- **Klockan och takterna:** det levande läget och ikappräkningen räknar alltid likadant; inget görs bara i ikappräkningen för att spara tid. Allt räknas per tid och aldrig per slag: en chans, ett behov, ett slitage eller en sträcka är ett tal per tid gånger tiden sedan sist. Varje nytt system får en rad i registret `TAKTER` efter hur fort saken ändras på riktigt och anropas bara genom registret. Det som händer vid en känd tid räknas vid den tiden. Nya aktiviteter planerar en sträcka i taget och väljer om när de är klara eller något nytt syns. Kontrollera med `npm run likhet` när arbete, gång, samtal eller lärande ändras. Läs: Klockan och slagen i fliken Läget.
- **Hela resurser:** inget recept, bygge, byte, pris eller utfall är mindre än en hel resurs. Slitage och arbetet mot nästa sak är inga resurser och får ha decimaler.
- **Arbetstider** följer "Arbetstider (riktlinje)" i fliken Människan, i riktiga minuter (en minut är ungefär sex timmar i spelet): en liten sak 2–4 minuter, en stor sak högst 5, en station eller möbel 10–20, en tur att samla 3–10. Det man väntar på (jäsning, torkning, läkning) är inget arbete och följer klockan. Vakten för arbetstiderna larmar i testerna.
- **Skickligheten:** allt som görs går fortare och blir bättre ju skickligare den som gör det är (KUNNA), och varje ny handling får sin färdighet (ovar i ACTS). Läs: Arbetsdelningen i fliken Människan.
- **Arbetsstationer:** följ "Regeln för stationerna" (fliken Bygga, odla och äta): en sak görs vid högst en station, och varje recept är "bara här" eller "fortare och bättre här".
- **Vätskor ligger i behållare:** ingen vätska (och inget kladdigt som salva och lim) skapas, fraktas eller förvaras utan en behållare, som syns med vätskan i och blir kvar tom. Läs: Vätskor och behållare (fliken Bygga, odla och äta).
- **Gränssnittet:** symboler först, och förklaringen kommer när man trycker eller håller musen över.
- **Allt som ritas** följer `bildstil/README.md`: en platshållare medan det programmeras, och tre versioner i bildstilens valdel när steget är klart.
- **Tid i svar och dokument:** skriv ut vad ett tidsspann betyder. Ett dygn är ett år i spelet och en vecka en tidsålder, t.ex. "28 dygn (28 år i spelet, fyra veckor i verkligheten)".

## Instruktionerna hålls små

- Varje instruktionsfil har ett jobb, som står överst i den (listan överst i den här filen).
- Skriv om, lägg inte till: en ny regel ersätter eller slås ihop med den gamla där den står. Ingen historik ("efter v143", "Björn sa") i reglerna; den finns i git.
- Gränserna: `CLAUDE.md` högst 2 500 ord, `ARKITEKTUR.md` högst 3 000, `TESTER.md` högst 4 000. Vakten för instruktionerna larmar i testerna när en fil växer över sin gräns; då kortas filen, gränsen höjs inte.
- Fasens kodgenomgång läser instruktionsfilerna och tar bort det som inte gäller, slår ihop det som säger samma sak och rättar det som säger emot (`GRANSKNING.md`).

## Källor

- Spelet (artefakt): https://claude.ai/artifact/TdCUKPj4wC55BVGq7db14n
- Designdokumentet (Claude Docs): https://claude.ai/artifact/McP5446XiGQaJ3hbs9YXrc. Läs "Läget just nu" först.
- Bildstilen och guiden för allt som ritas: https://claude.ai/artifact/Khx8Ggn4CdRb76UpZLnQww. Källkoden i `bildstil/`; `node bildstil/bygg.cjs` ger `bildstil/bildstil.html`, som publiceras till samma URL. Utelämna `capabilities` vid ny publicering, så att databasen med Björns val finns kvar.
- Frågor och val: https://claude.ai/artifact/8DZNRDeXHmru6xCS9gkFg8 (Björns svar i samlingen `svar`).

## Bygga och publicera

- `npm install`, sedan `npm run build`. Det ger `samhallssimulatorn.html`, och i `publicera/` källkoden som .txt och fillistan `filer.json`.
- Publicera när ett system i Färdplanen är klart och dess tester är gröna, inte efter varje steg. Varje steg committas och pushas ändå för sig.
- Publicera alltid till samma artefakt-URL så att Björns sparade by och länk finns kvar: `file_path` = `samhallssimulatorn.html`, `url` = spelets URL och `files` = innehållet i `publicera/filer.json`.
- Commiten som publiceras säger versionen inom parentes, t.ex. "(v44)", så att `jamfor --mot v44` hittar den.
- Uppdatera "Läget just nu" när något nytt är byggt, och bocka av steget i Färdplanen.
- "Programmeras nu" i "Läget just nu" har en kort rad per chatt som programmerar: steget skrivs där vid start och tas bort när det är publicerat ("(inget)" annars). Det som återstår i ett avbrutet steg skrivs i steget, eller i `vantande-tester.md` om det väntar på MacBooken.

## Testerna i korthet

Detaljerna och alla kommandon står i `TESTER.md`.

- Efter varje steg: typkontrollen och stegets eget scenario (`npm run scenario -- [namn]`). Committa och pusha varje steg för sig.
- Efter det sista steget i ett system: kedjan `npm run kedja -- "npm run -s koll" "npm run -s likhet"`, och i fasens Balans dessutom balansen, jamfor och 90 dygn. Direkt efter ett steg som ändrar grunden (slump, förråd, tid, stegens ordning): det stora testet.
- **Granskaren efter varje system:** när systemets sista steg är byggt, före publiceringen, läser en hjälpare utan programmerarens sammanhang stegen, avsnitten och ändringarna i koden och letar efter det som är ihåligt: något som finns men aldrig väljs, något som väljs men inte gör något, och en länk som saknas (värde, recept, teknik, bild). Fynden rättas innan systemet publiceras. Se `GRANSKNING.md`.
- I molnet (`CLAUDE_CODE_REMOTE` är `true`) skjuts de långa testerna upp: skriv committen, systemet och testerna den är skyldig i `vantande-tester.md`, och publicera inte förrän de gått igenom. Behövs ett långt test för att hitta ett fel, får det köras i molnet; säg varför. På MacBooken läses `vantande-tester.md` först vid varje prompt, och det som väntar körs en gång på den senaste committen innan det Björn bad om görs.
- **Ett rött scenario betyder att bygget inte är klart.** Ett scenario som prövar verkan görs aldrig om till information, försvagas eller tas bort för att bli grönt, utom när Björn sagt ja.
- Rätta direkt bara det som är fel: vaktlarm, krascher, scenarier som inte går igenom, ett nytt system som aldrig används och kod som inte gör det designdokumentet säger. Allt annat (byar som dör ut, hunger, humör) rättas bara om det bryter en gräns i fasens Balans (Gränserna för balansen). Balansera aldrig i ett vanligt steg.
- Ta skärmbilder bara när utseendet ändrats; kontrollera annars text på sidan.

## Enklare modeller

Lämna enklare uppgifter (långa tester, att söka fakta, mekaniska ändringar efter ett mönster) till en billigare modell. Simuleringen, likheten, balansen och designen gör huvudmodellen. En hjälpare måste få allt den behöver i uppdraget.
