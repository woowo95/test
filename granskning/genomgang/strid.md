# Striden, vakten och rövarna: 19 fynd som höll

Genomgångens Leta för delen strid: 49 påståenden prövades, 23 fynd, 19 höll mot prövaren. Sorteringen (dokumentet rättas, steg sist i 16.3 eller kort på Frågor och val) skrivs in här när den är gjord.

**strid-1-01** (stämmer inte, märkbart)  
Kod: `src/sim/strid.ts, laggTill och plocka`  
Dokumentet: "De här reglerna tvingade fram ett resultat och tas bort: tillägget i stridsmod för den som försvarar sin by (ROVARE.hemma), stenen som fås ur tomma luften, …" (Människan, Striden på kartan, Inga lagningar ovanpå)  
Fynd: Den som kommer till en pågående strid får vapnets fulla antal skott (n.skott = kv.skott) oavsett hur många pilar eller stenar hen har med sig, fast nyStrid räknar Math.min(kv.skott, k.har). Den som plockar upp ett kastvapen eller en båge från marken får också fullt antal skott.  
Prövaren: laggTill (strid.ts) sätter n.skott = kv.skott och plocka sätter VAP[o.v].kast?.skott, medan nyStrid tar Math.min(kv.skott, k.har). personKampe skickar med har, men laggTill läser det inte. Skillnaden märks bara för båge, slunga och sten (12, 12 och 3 skott); för spjuten är 1 skott rätt.

**strid-1-02** (delvis, märkbart)  
Kod: `src/sim/jakt.ts, jaktForsok och jaktKlar`  
Dokumentet: "Jakten på kanin, rådjur, fågel, varg och björn följer samma modell: djuret är en kämpe ur registret, på kartan, och jägarens kast och stick är händelser som ritas." (Människan, Striden på kartan)  
Fynd: Jakten på kanin, rådjur och fågel räknas färdig när försöket börjar, på en egen plan (20×20) med kopior av jägaren och djuret. Utfallet sparas i uppgiften (tk.jf) och förs tillbaka i jaktKlar. Bara varg, björn och vildsvinets motanfall är strider på kartan.  
Prövaren: jaktForsok bygger en egen uppställning (w 20, h 20, nyStrid med eget frö) och räknar utfallet på en gång. Resultatet ligger i tk.jf tills jaktKlar. Steg 10.1.19 lät jakten använda samma kämpar och händelser för bilden, men dokumentet säger 'på kartan', och det gäller bara varg, björn och vildsvinets motanfall.

**strid-1-03** (delvis, märkbart)  
Kod: `src/sim/strid.ts, traffa`  
Dokumentet: "Vid varje träff, efter att rustningen dämpat, räknas en risk för olyckshugg: STRID.otur gånger vapnets skärpa gånger slagets kraft gånger (1 minus skyddet på den delen)." (Människan, Hälsosystemet i detalj, Olyckshugget, steg 9.5.22)  
Fynd: Koden räknar skärpan × graden i kvadrat × STRID.hugg (0,12), och bara när graden är minst STRID.huggMin (0,5), alltså inte vid varje träff. Skyddet halverar risken (skyddHugg 0,5) lika mycket för en skinnrock som för en brynja. STRID.otur finns inte.  
Prövaren: traffa räknar skärpa × g² × STRID.hugg × (skyddHugg om delen har skydd) och kräver g ≥ huggMin. Skyddets storlek på delen ingår inte direkt, bara att det finns, och dokumentet säger linjär kraft och 1 − skyddet. Att talet heter hugg i stället för otur saknar betydelse. Skyddets storlek verkar ändå delvis, eftersom g redan är dämpat av det.

**strid-1-04** (saknas, grundläggande)  
Kod: `src/sim/strid.ts, AVSIKTER; src/sim/kartstrid.ts, gralBlirSlagsmal och setRanStrid; src/sim/rader.ts, SKAL`  
Dokumentet: "Avsikten räknas fram ur situationen (ett gräl, svält, hämnd, en räd), byns seder (Förlikning – Fejd), religionen (Fridsam – Krigisk) och lagarna (förbud mot dråp drar nedåt)." (Människan, Striden i detalj, Avsikt: från lek till utrotning)  
Fynd: Avsikten är en fast konstant per slags strid: grälet och rånet startar alltid som 'slagsmal', och räden har en fast avsikt per skäl. Sederna, religionen och lagarna drar den varken upp eller ned. Tukta, jaga bort och utrota finns inte i registret.  
Prövaren: gralBlirSlagsmal och setRanStrid startar alltid 'slagsmal', och SKAL har en fast avsikt per skäl. För räden är det rätt enligt 'Avsikten avgör vad motståndaren kan göra' (skälet ger den), men för gräl och rån saknas sederna, religionen och lagarna. De enda undantagen är att byn väljer 'kuva' vid ledigt fängelse och Förlikning (rovare.ts:885) och att den blodtörstige slår den som ligger. Tukta, jaga bort och utrota finns inte i AVSIKTER. Olika mål i samma räd är det obyggda steget 17.1.2, men det täcker inte detta.

**strid-1-05** (särfall, märkbart)  
Kod: `src/sim/strid.ts, TVA_HAND och personKampe; används också i lagervapen.ts (bevapnaBy) och radanfall.ts`  
Dokumentet: "Hur många händer en sak tar är dynamiskt: det räknas fram ur sakens vikt och styrkan hos den som håller den." (Människan, Striden i detalj, Utrustning)  
Fynd: En lista med namn (flintspjut, fiskespjut, bage, jarnspjut) avgör vilka vapen som aldrig går ihop med sköld, oavsett bärarens styrka. handerFor i utrustning.ts räknar redan händerna men används inte här, så ett nytt tungt vapen får sköld om ingen skriver in det i listan.  
Prövaren: TVA_HAND är en namnlista som används i personKampe, lagervapen.ts och radanfall.ts, och ingen av dem frågar handerFor. Dokumentet låter registret låsa bågen till två händer, men spjuten ska följa vikten och styrkan.

**strid-1-06** (särfall, litet)  
Kod: `src/sim/strid.ts, slaEtt0 och djurStrid`  
Dokumentet: "En ny fiende är en ny rad och nya attacker i registret, inte ny kod för striden." (Människan, Striden på kartan, Kämpar ur ett register)  
Fynd: Björnens växling mellan ram och bett är ett villkor på namnet (a.vapen === 'bjornram') med ett eget tal, STRID.bjornBett. KAMPAR har en lista med vapen per djur, men bara det första används, så ett nytt djur med två attacker kräver ny kod.  
Prövaren: slaEtt0 (strid.ts:1005) har villkoret a.vapen === 'bjornram' med STRID.bjornBett, och djurStrid tar bara d.vapen[0]. Björnens rad i KAMPAR har bara 'bjornram', så bettet står i koden och inte i registret.

**strid-1-07** (saknas, märkbart)  
Kod: `src/sim/roller.ts, rollVid`  
Dokumentet: "den gömde som ser en vän falla utan att någon hjälper kan ta mod till sig (empatin och relationen, STRID.vardMod)" (Människan, Tre roller vid larm, steg 9.5.19)  
Fynd: Rollerna väljs om när någon skadas, men valet räknar bara viljan (rovarVilja) och hotets tillägg. Empatin och relationen till den fallne ingår inte, och STRID.vardMod finns inte.  
Prövaren: rollVid räknar bara viljan plus hotets tillägg, och ingen av dem har empatin eller relationen till den fallne. vardMod finns inte. Ropet på hjälp täcker det inte: handlingen gomma har 'rop' i fortsatter, så den gömde avbryts inte av det.

**strid-1-08** (särfall, märkbart)  
Kod: `src/sim/kartstrid.ts, kartStridSteg; src/sim/rovare.ts, EFTER.rovare`  
Dokumentet: "Samma tre roller gäller vid alla larm, så det som i dag står om vargarna och rövarna (de svaga gömmer sig, de modiga väntar med vapen vid elden) blir ett fall av detta." (Människan, Tre roller vid larm, steg 9.5.19)  
Fynd: Att den som flytt väljer roll på nytt och har mindre vilja (gavSig, larmRoll nollas) gäller bara när striden är mot rövare: villkoret är g.efter?.typ === 'rovare'. Den som flyr från vargar eller en björn behåller sin roll och samma vilja.  
Prövaren: kartStridSteg nollar larmRoll och sätter gavSig bara när g.efter.typ är 'rovare', och varg.ts och bjorn.ts gör det inte själva. Rollen väljs om när någon skadas (larmV), men då med samma vilja, så den som flytt från vargar kan bli kämpe igen direkt. Avdraget på viljan nämns i dokumentet bara för rövarna, men att den som flyr blir hjälpare eller gömd gäller alla larm.

**strid-1-09** (delvis, märkbart)  
Kod: `src/sim/strid.ts, valjMal`  
Dokumentet: "Var och en väljer mål själv: det närmaste hotet, den som anfaller ens familj, den svagaste." (Människan, Striden i detalj, Ingen taktik, steg 15.5.9)  
Fynd: Valet väger avståndet, trängseln, en vän i nöd (alla på samma sida räknas lika), den som anfaller ledaren och banret. Familjebandet och hur svag motståndaren är räknas inte.  
Prövaren: valjMal väger avstånd, trängsel, vän i nöd (nodAv, lika för alla på samma sida), ledarens skydd och banret. Varken familjebandet eller motståndarens svaghet finns med.

**strid-1-10** (stämmer inte, litet)  
Kod: `src/sim/rovare.ts, ROVARE.testVanta och ROVARE.lurMin`  
Dokumentet: "Testknappen startar samma förlopp som ett anfall som kommer av sig självt. Bara väntan är kortare." (Människan, Striden på kartan)  
Fynd: Testgänget rastar 4 minuter, medan ett vanligt gäng rastar 1–5 minuter (i snitt 3). Väntan i testläget är alltså oftast längre än den vanliga.  
Prövaren: testVanta är 4 minuter och lurMin [1, 5], i snitt 3, så testets väntan är oftast längre. Kodens kommentar säger att det är för att man ska hinna se rastplatsen, men dokumentet och steg 10.1.16 säger att testknappen kortar väntan. Samma fynd som strid-2-6.

**strid-1-11** (delvis, litet)  
Kod: `src/sim/hird.ts, hirdVarde`  
Dokumentet: "Den hungriga och den fattiga går därför lättare med." (Människan, Striden i detalj, Hirden, steg 15.5.5)  
Fynd: Bara hungern höjer värdet av att gå med (HIRD.hunger × (1 − mättnaden)). Hur lite personen äger ingår inte.  
Prövaren: hirdVarde har HIRD.hunger × (1 − p.hunger) men inget om vad personen äger. matVarde är lika för alla och skiljer inte den fattiga från den rika.

**strid-1-12** (delvis, litet)  
Kod: `src/sim/rovare.ts, raden i FAROR`  
Dokumentet: "När ett hot kan nå någon (ett hot och en bybo är närmare varandra än det båda tillsammans hinner gå på ett slag, plus synhållet; varje slags hot är en rad i FAROR) går hela byn i korta steg" (Människan, Striden på kartan)  
Fynd: Byn går i korta steg så länge ett gäng är sett och inte klart eller anfaller, hur långt bort det än är. Avståndet prövas bara för ett gäng som ingen sett. Kodens kommentar säger att det är avsiktligt, för larmets skull, men dokumentet nämner det inte.  
Prövaren: FAROR i rovare.ts är sann när gänget anfaller eller är sett och inte klart, utan att avståndet prövas (kanNa används bara i den sista grenen). Dokumentet och steg 10.2.18 säger att avståndet avgör. Avsikten (larmet led för led) står bara i kodens kommentar. Det kostar mest datortid och ändrar lite i spelet.

**strid-2-1** (särfall, grundläggande)  
Kod: `src/sim/rader.ts hamndKlar och radSeger; src/sim/rovare.ts letaSteg och taSteg`  
Dokumentet: Människan, Striden i detalj (Anfallarna): "Är personen på slagfältet riktar sig alla dit; gömmer hen sig slås motståndet ner först och sedan letas hus för hus, och dörren huggs sönder; är anfallarna fler än försvararna går överskottet (skillnaden, minst 1) förbi slagfältet direkt för att leta."  
Fynd: Finns den eftersökte inom RADER.hittaNara (3 rutor) från gängets mitt, eller i huset gänget nått, anropar hamndKlar die(s, m, 'rovare') direkt: hen dör utan slag, sår eller chans att fly. Överskottet som går förbi slagfältet finns inte i koden; letandet börjar först när flocken är framme och ingen står emot.  
Prövaren: letaSteg och radSeger anropar hamndKlar när målet är inom hittaNara eller i huset, och den anropar die(s, m, 'rovare') direkt utan strid. Inget i koden skickar ett överskott förbi slagfältet; letandet börjar i taSteg när ingen står emot.

**strid-2-2** (stämmer inte, grundläggande)  
Kod: `src/sim/rader.ts huggDorr och stangdDorrBit; src/sim/rovare.ts gaMot, taPlats och nastaHog; src/sim/byggnad.ts gridOf (solid)`  
Dokumentet: Människan, Striden i detalj (Anfallarna): "Målet är sakerna, i ordningen: det som ligger ute och i förrådet, öppna hus, sedan stängda trädörrar som huggs sönder (Dörrar mot anfallare) och larmar byn."  
Fynd: Bara väggar är hinder för rövarnas gång, så de går rakt in genom en stängd trädörr och tar det som ligger där. En plundrare hugger bara när hela byn, även inne i husen, saknar varje sak att ta. Då väljs den första stängda dörren i listan (find), inte den närmaste, och hen hugger den från platsen där hen står.  
Prövaren: gridOf sätter solid bara för färdiga väggar, så findPath går genom en öppning med stängd dörr. huggDorr utan mål hugger bara när amountOf är under 1 för varje sak i hela byn, tar första dörren med find och prövar inte avståndet. nastaHog tar stackar också inne i hus.

**strid-2-4** (stämmer inte, märkbart)  
Kod: `src/sim/strid.ts STRID.smitta och falla`  
Dokumentet: Människan, Striden i detalj (Att ge upp i en räd): "för varje bybo som redan gett upp sjunker de kvarvarandes mod med 0,1 (rader.smitta), så att det går fortare och fortare."  
Fynd: Talet är 0,03 och ligger i STRID, inte i RADER, gånger modfallet för vanan och det som står på spel. Det gäller dessutom båda sidor i alla strider, inte bara byborna i en räd.  
Prövaren: STRID.smitta är 0,03 och dras i falla från alla på samma sida när någon ger upp, i alla strider och gånger modFall. Dokumentet säger 0,1 för byborna i en räd, och inget annat ställe jag hittade ger 0,03.

**strid-2-5** (stämmer inte, märkbart)  
Kod: `src/sim/rader.ts tandaHus`  
Dokumentet: Människan, Striden i detalj (Dörrar mot anfallare): "Att tända ett hus (3.8.5) tar tid, går inte i regn och görs bara när anfallarna vill utrota byn eller av de blodtörstiga."  
Fynd: Regnet stämmer. Annars räcker det att klanens inställning är högst −60 och en lottning på 20 %, oavsett skäl och utan att någons blodtörst räknas. Det tar ingen tid, och det är alltid det första färdiga huset i listan som brinner, var gänget än står.  
Prövaren: tandaHus prövar bara klanens inställning (högst −60), regnet, om ett hus redan är tänt och chansen 0,2. Den tar första klara huset med find och tänder det i samma ögonblick. Skälet och blodtörsten läses inte, fast kommentaren ovanför säger det.

**strid-2-6** (stämmer inte, märkbart)  
Kod: `src/sim/rovare.ts ROVARE.testVanta och ROVARE.lurMin (väntan sätts i f.till)`  
Dokumentet: Människan, Viltet, björnen och rövarna (Testknappen): "låter den vänta en kort stund (ROVARE.testVanta, en minut i verkligheten, ungefär sex timmar i spelet) så att byn hinner se den och samlas. Sedan går den till anfall. Den vanliga väntan på 15–30 minuter i verkligheten gäller inte i testläget."  
Fynd: En vanlig flock väntar 1–5 minuter (lurMin) och testflocken 4 minuter (testVanta). Testflocken väntar alltså oftast längre än en vanlig flock, tvärtemot dokumentet.  
Prövaren: testVanta är 4 minuter mot dokumentets en minut, och en vanlig flock väntar 1–5 (lurMin). Dokumentets 15–30 minuter är gammalt sedan B.27, men testets väntan är ändå oftast längre än den vanliga. Samma fynd som strid-1-10.

**strid-2-10** (delvis, litet)  
Kod: `src/sim/rader.ts iFarten och RADER.ifarten; src/sim/rovare.ts hemat`  
Dokumentet: Människan, Striden i detalj (Anfallarna): "Den som flyr och passerar inom en ruta från en sak eller ett förråd, utan försvarare inom två rutor, griper en sak i farten med 50 % chans (rader.ifarten), en sak per flyende."  
Fynd: Chansen är 0,7 per sekund så länge hen är nära saken, inte 50 % en gång. Varje vuxen bybo inom två rutor hindrar, också den som gömmer sig eller sover, inte bara försvarare. Bara lösa stackar räknas, aldrig redskap.  
Prövaren: iFarten läser bara s.stackar, aldrig redskapen, och varje vuxen bybo inom 2 rutor hindrar, också den som sover eller gömmer sig. Chansen per sekund är däremot rätt enligt steg 10.2.15 (allt räknas per tid), så den delen av fyndet är bara gammal text.

**strid-2-11** (stämmer inte, litet)  
Kod: `src/sim/strid.ts STRID.kropp och STRID.flyTrang`  
Dokumentet: Människan, Striden: det som är byggt (Fiender blockerar vägen): "i striden kommer man aldrig närmare än STRID.kropp (0,6 rutor) till en fiende som står, utom den man går mot (man slår ändå på minst 0,8 rutor), och aldrig in i en vägg."  
Fynd: STRID.kropp är 0,8 rutor. Den som flyr får dessutom tränga sig förbi på 0,5 rutor (flyTrang), ett undantag som meningen inte nämner.  
Prövaren: STRID.kropp är 0,8 mot dokumentets 0,6, och jag hittade inget steg som anger 0,8. Undantaget flyTrang är däremot beslutat i B.45 (flykten förbi fienden) och saknas bara i meningen. Skillnaden är liten, och det räcker troligen att rätta texten.

## Sorteringen

- **strid-1-01**: steg 16.3.366.
- **strid-1-02**: kort gg30.
- **strid-1-03**: steg 16.3.367.
- **strid-1-04**: steg 16.3.368.
- **strid-1-05**: steg 16.3.369.
- **strid-1-06**: steg 16.3.370.
- **strid-1-07**: steg 16.3.371.
- **strid-1-08**: steg 16.3.372.
- **strid-1-09**: steg 16.3.373.
- **strid-1-10**: steg 16.3.374.
- **strid-2-6**: dokument. Fliken Människan, Viltet, björnen och rövarna, stycket som börjar Testknappen: den vanliga väntan är en till fem minuter i verkligheten (ROVARE.lurMin) i stället för 15 till 30, enligt det byggda steget B.27. Resten av fyndet, att testgänget väntar fyra minuter och inte en, är samma sak som strid-1-10 och rättas i det steget.
- **strid-1-11**: steg 16.3.375.
- **strid-1-12**: finns. täcks av steget Korta steg bara när hotet kan nå någon (motorn)
- **strid-2-1**: steg 16.3.376.
- **strid-2-2**: steg 16.3.377.
- **strid-2-4**: dokument. Fliken Människan, Striden i detalj, Att ge upp i en räd: smittan är 0,03 (STRID.smitta), gäller i all strid och på båda sidor, mer för den rädda och mindre för den vana och den som har mycket som står på spel. Det byggda steget B.65 sänkte talet, och Modet hos människor säger redan att vännerna bara väger lite.
- **strid-2-5**: steg 16.3.378.
- **strid-2-10**: steg 16.3.379.
- **strid-2-11**: dokument. Fliken Människan, Striden: det som är byggt, Fiender blockerar vägen: STRID.kropp är 0,8 rutor, och den som flyr utan friare väg får tränga sig förbi på 0,5 rutor (STRID.flyTrang). De byggda stegen B.19 och B.45 ändrade det. OBS till den som startat mig, inte om fyndet: ett skript jag körde skrev av misstag över en annan agents sparade sökresultat, tool-results/toolu_0173oTuXsrSwsMoAy7XBCABb.json (agent a22991d432562ce9b), mellan ungefär 15.15 och 15.16 UTC. Jag körde om exakt samma sökning och lade tillbaka svaret, men det är dokumentet som det såg ut då och inte den ursprungliga filen. Läste den agenten filen under den minuten bör dess svar kontrolleras.
