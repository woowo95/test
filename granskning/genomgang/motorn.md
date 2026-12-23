# Klockan, takterna och sparningen: 11 fynd som höll

Genomgångens Leta för delen motorn: 28 påståenden prövades, 15 fynd, 11 höll mot prövaren. Sorteringen (dokumentet rättas, steg sist i 16.3 eller kort på Frågor och val) skrivs in här när den är gjord.

**motorn-1** (stämmer inte, grundläggande)  
Kod: `src/sim/steg.ts taktDt och raderna 'kvällen före styret' och 'styrets kväll' i TAKTER (fas: STR.timme / 24); src/sim/styre.ts kvall, kvallForeStyret, styretsKvall`  
Dokumentet: "En fråga avgörs genom handuppräckning vid elden klockan 20, där domen redan faller." (Samhället, Röstsystemet steg 8.3.1) och "det som händer vid en känd tid räknas vid den tiden" (Läget, Klockan och slagen, Nya system och takten)  
Fynd: taktDt räknar fasen från epoken i UTC, så raderna går kl. 20 UTC, alltså 21 (vinter) eller 22 (sommar) svensk tid (uträknat med samma formel). kvall() kräver sedan att hourOf(s.now), som är lokal tid, är exakt 20, så i svensk tid hoppas doma, rostKvall, tasUppKvall, kyrkaKvall och dopKvall över varje dygn, utom när raden råkar räknas direkt i timmen 20. Testerna går i UTC och ser det inte.  
Prövaren: taktDt delar (now - fas) med perioden från epoken, så raderna 'kvällen före styret' och 'styrets kväll' går kl. 20 UTC, alltså 21 eller 22 svensk tid. kvall() i styre.ts kräver Math.floor(hourOf(now)) === 20 i lokal tid, och hourOf använder getHours(). Villkoret är då falskt varje dygn. doma, rostKvall, kyrkaKvall och dopKvall anropas inte från något annat ställe, och ingen tidszon sätts i src/ui eller src/sim. Testerna kör UTC (src/test/utc.ts) och ser det inte.

**motorn-3** (stämmer inte, märkbart)  
Kod: `src/sim/steg.ts taktDt och TAKTER`  
Dokumentet: "Det som kostar att räkna (behoven, hälsan, slitaget, elden, förrådet, timmens kontroller, växandet, ruttningen, vädret) går på sina egna glesare tider, utspritt över slagen så att inte allt räknas i samma slag" (Läget, Klockan och slagen, Hur klockan går)  
Fynd: Bara rader med en period som inte är hela timmar får en förskjutning ur namnet (namnFas). Alla rader där sek är jämnt delbart med 3600 och som saknar fas får förskjutningen 0, så drygt 90 timrader och raderna för 4, 6 och 24 timmar räknas i samma slag vid timmens början.  
Prövaren: taktDt ger förskjutningen 0 när sek % 3600 === 0 och raden saknar fas. Ungefär 90 timrader, och raderna för 4 och 6 timmar, räknas därför i samma slag vid timmens början. Dokumentet räknar uttryckligen upp timmens kontroller, växandet och vädret bland det som ska spridas över slagen. Kommentaren i koden visar att det är avsiktligt, men dokumentet säger något annat. Samma fynd som motorn-2-1.

**motorn-4** (stämmer inte, litet)  
Kod: `src/sim/historik.ts HISTORIK_TAL, rikRad, histParts; src/sim/kartminne.ts kartminneSteg; src/sim/steg.ts SPARGRANS; src/ui/molnspar.ts sparaMoln`  
Dokumentet: "Det blir ca 35 KB per år i verkligheten." och "Historiken delas i ett dokument per vecka (en tidsålder), så att byns egen sparning inte växer." (Läget, Teknisk plattform, Historik över lång tid)  
Fynd: Historiken har nu 37 nyckeltal, en rikedomsrad per dygn (alla personer och saker) och en kartbild per dygn. I den sparade testbyn 1511 efter 25 dygn är kartbilderna ca 760 KB, krönikan 56 KB och rikedomen 25 KB, alltså långt över 35 KB redan efter en månad. En veckas del får vara 512 KB och delas i flera dokument om 80 000 tecken, och veckorna räknas från grundandet och inte efter tidsåldern.  
Prövaren: HISTORIK_TAL har vuxit, och rikRad och en kartbild per dygn ligger i samma historik. Färdplanen 5.4.5.2 säger själv 5–9 KB per bild, så redan fyra veckors bilder är långt över 35 KB. Varje veckas del får vara 512 KB (SPARGRANS) och skrivs i flera dokument om 80 000 tecken (molnspar.ts). histParts räknar veckorna från s.founded, inte efter tidsåldern. Det är texten i Läget som är gammal; kartbilderna i sig är beskrivna. Storlekarna i testby 1511 har jag inte mätt om.

**motorn-5** (delvis, märkbart)  
Kod: `src/sim/malm.ts sokMalm; src/sim/mossa.ts sok; src/sim/skogsvard.ts foljdKrok.viltNara; src/sim/fynd.ts FYND.bolmort.bas`  
Dokumentet: "Ingenting räknas som ”x rutor från elden”, inte heller från byns mitt, lekplatsen, ett hus eller något annat enskilt ställe. Det som händer i eller runt byn räknas från byns område (6.2.1)" (Läget, Teknisk plattform, Allt räknas från byn, aldrig från elden)  
Fynd: Malmens och mossans plats väljs med avdrag för avståndet till eldPlats, och "vilt nära byn" är 30 rutor från bynsMitt i stället för från området. Bolmörten växer bara inom 20 rutor från elden; den har redan det obyggda steget 16.3.277, men malmen, mossan och viltet står inte i det.  
Prövaren: sokMalm och sok i mossa.ts drar av avståndet till eldPlats (0,01 per ruta), viltNara mäter 30 rutor från bynsMitt, och FYND.bolmort.bas mäter från eldPlats. Grundprincipen förbjuder både elden och byns mitt. Steg 16.3.277 tar upp bolmörten, torven och tändmaterialet men inte malmen, mossan eller viltet. För malmen och mossan är avdraget litet och avgör mest mellan lika rika rutor.

**motorn-6** (delvis, märkbart)  
Kod: `src/sim/rovare.ts, src/sim/varg.ts och src/sim/bin.ts (FAROR.push); src/sim/kartstrid.ts faraNara`  
Dokumentet: "Faran är nära när ett hot (rövare, vargar, björnen, branden) och en bybo kan nå varandra under ett slag, plus synhållet (14 rutor)." (Läget, Klockan och slagen, Hur klockan går)  
Fynd: Rövarna ger korta steg oavsett avstånd så fort gänget har setts och inte är klart eller anfaller, vargarna oavsett avstånd när flocken anfaller, och uppretade bin ger alltid korta steg. Byn kan alltså gå i halvsekundssteg medan gänget är långt bort, och bina och striderna på kartan nämns inte i meningen.  
Prövaren: FAROR i rovare.ts är sann när f.sedd är satt och gänget inte är klart, utan avstånd. Raden i varg.ts är sann vid 'anfaller' utan avstånd, och raden i bin.ts så fort s.retade har något. Dokumentet säger på två ställen (Läget och Människan, Korta steg när faran är nära) att faran gäller när hotet och en bybo kan nå varandra, plus synhållet.

**motorn-2-1** (stämmer inte, märkbart)  
Kod: `src/sim/steg.ts: taktDt och registret TAKTER`  
Dokumentet: Läget, Klockan och slagen (Hur klockan går): "Det som kostar att räkna (behoven, hälsan, slitaget, elden, förrådet, timmens kontroller, växandet, ruttningen, vädret) går på sina egna glesare tider, utspritt över slagen så att inte allt räknas i samma slag, och valet av aktivitet och vägsökningen görs när något är klart eller något nytt syns."  
Fynd: taktDt sätter förskjutningen till 0 för varje rad vars period är hela timmar och som saknar egen fas (t.sek % 3600 === 0 ? 0 : namnFas). Över 90 rader (växandet, vädret, husens och förrådets timkontroller, relationerna, ryktena med flera) räknas därför i samma slag, det första i varje timme; bara rader med kortare period eller egen fas sprids ut.  
Prövaren: Samma sak som motorn-3: t.sek % 3600 === 0 ? 0 : namnFas i taktDt. Bara rader med kortare period eller egen fas sprids ut, medan dokumentet säger att också timmens kontroller, växandet och vädret är utspridda.

**motorn-2-2** (delvis, märkbart)  
Kod: `src/sim/varg.ts: kommer, bytesJakt, jaktBeslut; src/sim/kult.ts: vanhelga; src/sim/skogsvard.ts: vindfallen; src/sim/rester.ts: stepKompost (REST.upptackTim); src/sim/smuts.ts: regnetTvattar; src/sim/bjorn.ts: jaktBeslut`  
Dokumentet: Läget, Klockan och slagen (Varningen): "Varje chans och takt räknas per tid gånger stegets längd, aldrig per slag eller per anrop, så att en ändring av stegets längd inte ändrar hur ofta något händer (10.2.15)."  
Fynd: Flera chanser och takter är fasta tal per anrop och tar inte emot tiden sedan sist: vargflocken som kommer (VARG.kommer), vargens kanin och jakt, björnjakten, vanhelgandet, vindfällena, upptäckten av komposten och regnet som tvättar. De stämmer bara så länge anropet kommer exakt en gång i timmen (vanhelgandet en gång per dygn). Ändras radens period i TAKTER, eller räknas raden direkt första gången (taktDt ger då bara slagets längd), ges ändå en hel timmes chans.  
Prövaren: kommer, bytesJakt och jaktBeslut i varg.ts, jaktBeslut i bjorn.ts, vanhelga, vindfallen, upptäckten i stepKompost (REST.upptackTim) och regnetTvattar använder fasta tal per anrop. stepKompost får dt men använder den inte för chansen; de andra får ingen dt för den. De stämmer i dag för att anropet kommer en gång i timmen eller dygnet, men dokumentet säger 'aldrig per slag eller per anrop'. Invändningen om första anropet gäller bara raderna i TAKTER, inte vargarna och björnen, som har egen timgräns.

**motorn-2-3** (delvis, litet)  
Kod: `src/sim/varg.ts: vargSteg (nyTimme); src/sim/bjorn.ts: björnens steg (s.bjornJakt.timme); src/sim/kult.ts: kultTimme (timme % 24 === 0)`  
Dokumentet: Läget, Klockan och slagen (Nya system och takten): "Varje nytt system får en rad i registret TAKTER som säger hur ofta det räknas, satt efter hur fort det ändras på riktigt, och slaget anropar systemen bara genom registret, så att det inte går att glömma."  
Fynd: Några system har en egen dold klocka inne i en rad med annan takt. Raden vargarna står som varje slag men räknar själv ut en ny timme för hungern, att en flock kommer, kaninjakten och jaktbeslutet; björnjakten minns sin egen timme; vanhelgandet körs en gång per dygn inne i timraden kultTimme. Registret visar alltså inte hur ofta de räknas.  
Prövaren: vargSteg (raden har sek 0) räknar själv ut nyTimme för flockens ankomst, hungern, kaninjakten och jaktbeslutet. bjornSteg minns s.bjornJakt.timme, och kultTimme kör vanhelga bara när timmen % 24 === 0. Registret visar alltså inte de takterna, fast dokumentet säger att raden säger hur ofta systemet räknas. Litet: anropen går ändå genom registret och ger rätt takt i dag.

**motorn-2-5** (delvis, litet)  
Kod: `src/sim/bin.ts och src/sim/rovare.ts: FAROR.push; src/sim/kartstrid.ts: faraNara`  
Dokumentet: Läget, Klockan och slagen (Hur klockan går): "Faran är nära när ett hot (rövare, vargar, björnen, branden) och en bybo kan nå varandra under ett slag, plus synhållet (14 rutor)."  
Fynd: Uppretade bin är också en fara i FAROR men prövas utan avstånd: finns ett uppretat bo någonstans går hela byn i halvsekundssteg, också när ingen är nära. Rövarraden ger korta steg hela tiden medan byn vet om ett gäng som inte är klart (f.sedd !== undefined && !f.klar), hur långt bort det än är. En pågående strid på kartan räknas också alltid.  
Prövaren: FAROR i bin.ts är !!s.retade?.length utan avstånd, rövarraden gäller vid sedd och inte klar utan avstånd, och faraNara är sann vid varje kartstrid. Dokumentet kräver att hotet och en bybo kan nå varandra. Litet för bina, eftersom boet lugnar sig efter 10 minuter, och en strid har oftast folk nära. Överlappar motorn-6.

**motorn-2-7** (stämmer inte, litet)  
Kod: `src/test/koll.ts (Promise.all över typkontroll, test.ts, scenario.ts, undantag.ts); src/test/pool.ts: pool`  
Dokumentet: Läget, Testerna och deras tid (Så delas testerna på processer): "Varje by, varje bit av en by och varje långt scenario körs i en egen process, och så många processer som datorn har kärnor går samtidigt."  
Fynd: I npm run koll har test.ts och scenario.ts var sin kö som var för sig startar upp till ett jobb per kärna, och typkontrollen och räknaren för särfall går bredvid. Medan testbyarnas bitar pågår kan ungefär dubbelt så många processer som kärnor gå samtidigt. En kommentar i pool.ts nämner själv 25 processer på 10 kärnor.  
Prövaren: koll.ts startar typkontrollen, test.ts, scenario.ts och undantag.ts med Promise.all. test.ts och scenario.ts har var sin pool() med cpus().length som gräns, och ingen gemensam gräns finns. Kommentaren i pool.ts nämner själv 25 processer på 10 kärnor. Dokumentet säger så många processer som datorn har kärnor. Rör bara testerna, inte spelet.

**motorn-2-8** (delvis, litet)  
Kod: `src/test/koll.ts (korSkript('undantag.ts'))`  
Dokumentet: Läget, Testerna och deras tid (Så delas testerna på processer): "Det stora testet (npm run koll) startar tre saker på en gång: typkontrollen, testbyarna (npm test) och alla scenarier."  
Fynd: koll startar fyra saker: också räknaren för särfall (undantag.ts mot test/undantag.json). Den måste vara grön för att facit ska sparas och ger annars felkod 1. Dokumentets beskrivning av testet nämner den inte.  
Prövaren: koll.ts startar också undantag.ts, och gront och felkoden kräver att den är grön. Dokumentets avsnitt om testerna säger 'startar tre saker' och räknar inte upp den. Räknaren nämns i Arbetsgången, men inte som en del av koll. Bara en rättelse i texten.

## Sorteringen

- **motorn-1**: steg 16.3.380.
- **motorn-3, motorn-2-1**: steg 16.3.381.
- **motorn-4**: dokument. Rättat i fliken Läget, Teknisk plattform (Historik över lång tid): rikedomen och kartbilden per dygn är med, veckans bilder får ta högst 256 KB och glesas ut efter fyra veckor, veckorna räknas från grundandet, och en veckas del får vara 512 KB och delas på flera dokument över 80 000 tecken. Talet 35 KB per år är borta. De byggda stegen 5.4.5.2 (kartbilderna), 6.9.13 (rikedomen), 11.2.2 (gränserna) och 12.1.138 (fler tal) ändrade saken.
- **motorn-5**: steg 16.3.382.
- **motorn-6, motorn-2-5**: steg 16.3.383.
- **motorn-2-2**: steg 16.3.384.
- **motorn-2-3**: steg 16.3.385.
- **motorn-2-7**: dokument. Rättat i fliken Läget, Testerna och deras tid (Så delas testerna på processer): testbyarna och scenarierna har var sin kö, och varje kö kör så många processer samtidigt som datorn har kärnor. Att fler processer än kärnor går samtidigt är redan löst i det byggda steget 9.2.64, där de korta jobben körs med lägre prioritet, och det står längre ner i samma stycke.
- **motorn-2-8**: dokument. Rättat i fliken Läget, Testerna och deras tid (Så delas testerna på processer): det stora testet startar fyra saker, också räknaren för särfall (npm run undantag). Det byggda steget B.79 lade in den i koll.
