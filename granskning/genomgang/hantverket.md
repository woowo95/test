# Hantverket och stationerna: 16 fynd som höll

Genomgångens Leta för delen hantverket: 64 påståenden prövades, 18 fynd, 16 höll mot prövaren. Sorteringen står sist i filen.

**hantverket-1-1** (stämmer inte, märkbart)  
Kod: `src/sim/stationer.ts, STATIONER.fangstbank (gor/bara/fart)`  
Dokumentet: Bygga, odla och äta, Arbetsstationer och möbler, Fångstbänken (steg 7.4.1 och 7.5.10–7.5.11): "Bänken kommer före mjärden, och mjärdar, snaror och andra fällor görs bara här."  
Fynd: Bara mjärden och buren görs bara vid fångstbänken (bara: ['mjarde', 'bur']). Snaran står i gor och har fart: { snara: STATION.redskapFart }, med kommentaren "snaran görs för hand var som helst, och fortare och bättre här (steg 16.2.3)". Steg 16.2.3 står samtidigt som obockat i Färdplanen, så varken avsnittet eller steget stämmer med koden.  
Prövaren: Stämmer. STATIONER.fangstbank har bara: ['mjarde','bur'] och fart: { snara: STATION.redskapFart }, med kommentaren om steg 16.2.3. Tekniken snara i teknik.ts kräver bara ['rep'] och har nivå 2. Avsnittet Fångstbänken säger att snaror görs bara här, och 7.5.10 (v507) säger detsamma. Steg 16.2.3 står obockat i Färdplanen fast koden redan gör det.

**hantverket-1-2** (stämmer inte, litet)  
Kod: `src/sim/stationer.ts, FORT_VID_SLOJD och STATIONER.flatarbank.bara`  
Dokumentet: Bygga, odla och äta, Arbetsstationer och möbler, tabellen Arbetsstationer, raden Slöjdbänk: "Bara här: korgar, kläderna av skinn, lin och ull, läderrustningen, hjälmen, prästdräkten, manteln, ryggsäcken, vattensäcken, nät, tält och sadlar."  
Fynd: Rocken, barnkläderna, skorna, byxorna, mössan och snöskorna ligger i FORT_VID_SLOJD (fortare och bättre vid bänken, 1,25 gånger) och inte i bara. De sys alltså för hand var som helst, som steg B.72 säger. Tabellen har inte skrivits om efter B.72.  
Prövaren: Stämmer. FORT_VID_SLOJD (stationer.ts:212) har rock, barnklader, skor, byxor, mossa och snoskor, och ingen av dem står i flatarbank.bara. B.72 är bockat (v546) och säger att skinnkläderna sys för hand var som helst. Tabellraden för Slöjdbänken säger ändå 'Bara här: … kläderna av skinn'.

**hantverket-1-3** (stämmer inte, litet)  
Kod: `src/sim/matlagning.ts, torkBrist (och kommentaren i stationer.ts om att byn kan ha flera av allt utom det som är enda, steg 16.3.159)`  
Dokumentet: Bygga, odla och äta, Arbetsstationer och möbler, Var stationerna och förvaringen står: "En torkställning rymmer fyra bitar kött eller fisk, och byn bygger fler, högst fyra."  
Fynd: TORK.rymd = 4 stämmer, men det finns inget tak på fyra ställningar. torkBrist räknar bara hur mycket rått som inte får plats (a.over - a.fri) / TORK.rymd. Byn bygger så många som bristen säger, vilket också följer regeln om att inte ha "högst N". Dokumentets "högst fyra" gäller alltså inte längre.  
Prövaren: Stämmer. torkBrist (matlagning.ts:330) ger clamp((over-fri)/TORK.rymd,0,1), och nyBrist/koBrist har inget tak. tork saknar enda, och kommentaren i StationDef säger att allt utom det som är enda kan finnas i flera, så många som bristen säger (16.3.159). 'Högst fyra' i avsnittet (och i 10.2.11) gäller alltså inte längre.

**hantverket-1-4** (stämmer inte, litet)  
Kod: `src/sim/stationer.ts, sokUtkant och STATION.latrinAvst`  
Dokumentet: Bygga, odla och äta, Arbetsstationer och möbler, Var stationerna och förvaringen står: "Slaktbänken står i byns utkant, högst 9 och helst 6 rutor från lägret och husen, och latringropen högst 10 och helst 8 rutor bort (aldrig närmare än 2)"  
Fynd: Högst 10 (latrinTill) och helst 8 (latrinMal) stämmer. Gränsen närmast byn är däremot STATION.latrinAvst = 5: sokUtkant hoppar över varje plats med d < u.avst när u.falt är satt (latrinen och komposten). Gropen hamnar alltså aldrig närmare än 5 rutor, inte 2.  
Prövaren: Stämmer. Latrinen har utkant { falt: true, avst: STATION.latrinAvst (5) }. Den har inget faltNara, så sokUtkant når raden 'if (u.falt && d < u.avst) continue' och hoppar över allt närmare än 5 rutor. Gränsen utkantMin finns också, men latrinAvst är den som gäller. Dokumentets 'aldrig närmare än 2' stämmer inte för latrinen.

**hantverket-1-5** (stämmer inte, litet)  
Kod: `src/sim/byggplan.ts (rivUtanfor(s, t, r) || flyttUrVagen(s, t)) och src/sim/stationer.ts, flyttUrVagen/stationMal`  
Dokumentet: Bygga, odla och äta, Arbetsstationer och möbler, Det som står ute rivs för husen (steg 10.2.77): "Möbler och stationer går inte att lyfta: de tas isär och ger det material en rivning ger."  
Fynd: Där huset ska stå anropas flyttUrVagen, som via stationMal ger ett mål att bäras (t.flytt) när kanBaras säger att den starkaste vuxna orkar vikten. Bara det som är för tungt plockas isär. Det stämmer med stycket Vikten och flytten (16.1.158–16.1.159) i samma avsnitt, men inte med meningen i 10.2.77-stycket.  
Prövaren: Stämmer. byggplan.ts:1574 och 1595 anropar rivUtanfor(...) || flyttUrVagen(s,t), och flyttUrVagen → stationMal sätter t.flytt (bärs) när kanBaras är sant. Bara det som är för tungt får t.isar. Meningen i 10.2.77-stycket ('går inte att lyfta: de tas isär') säger alltså emot både koden och stycket Vikten och flytten i samma avsnitt.

**hantverket-1-6** (delvis, litet)  
Kod: `src/sim/stationer.ts, STATIONER (fältet tek)`  
Dokumentet: Bygga, odla och äta, Arbetsstationer och möbler, Regeln för stationerna: "Varje station är en rad i registret STATIONER och har en egen teknik." och Stationerna i nivå 1: "Varje station och möbel är en egen teknik i teknikträdet, som byn måste komma på innan den kan byggas (steg 2.2.11)."  
Fynd: Flera rader delar teknik: hylla, kista, redskapsställ och bokhylla har tek ['hylla']; säng och vagga ['sang']; vävstol, ylletäcke och fjäderkudde ['vavstol']; krubban ['snickarbank']; litet bord, bord, långbord, högsäte och bänk ['bord']; och träningsdocka, bågmål, vapenställ och rustningsställ ['docka']. Disk, varubord, kubbe, altare, gudabild och bänk har tek [] (ingen teknik alls).  
Prövaren: Stämmer delvis. Fältet tek i STATIONER är som fyndet säger. En del av delningen står uttryckligen i dokumentet: borden i tre storlekar har samma möbel och teknik, vaggan följer tekniken Säng, kubben har ingen egen teknik, täcket och kudden har ingen egen teknik, och dockan och bågmålet ligger under Träna strid (15.5.1). Det som inte står någonstans: kista, redskapsställ och bokhylla under hylla, högsäte och bänk under bord, krubban under snickarbank, och tek [] för disk, varubord, altare, gudabild och trons bänk. För dem stämmer inte den allmänna regeln om 'egen teknik'.

**hantverket-1-8** (delvis, litet)  
Kod: `src/sim/stationseld.ts, ELDSTATIONER.rokeri (kravs: false)`  
Dokumentet: Bygga, odla och äta, Arbetsstationer och möbler, Örtköket (steg 7.6.1–7.6.6): "… och arbetet där går bara när den brinner; detsamma gäller bakugnen och rökeriet (10.2.85)."  
Fynd: Örtköket och bakugnen har kravs: true, men rökeriet har kravs: false, med kommentaren "man tar ner det rökta också när elden är släckt". Arbetet vid rökeriet stoppas alltså inte av att elden är släckt (stationsEld i stationseld.ts släpper igenom det).  
Prövaren: Stämmer. ELDSTATIONER.rokeri har kravs: false (stationseld.ts:27), och eldaForst returnerar false bara när d.kravs är sant. Arbetet vid rökeriet går alltså fast elden är släckt (själva rökningen räknas bara medan den brinner, i stepStationsEld). Dokumentet säger att detsamma som för örtköket gäller rökeriet: arbetet går bara när elden brinner.

**hantverket-2-1** (stämmer inte, litet)  
Kod: `src/sim/mobler.ts, ELDSTATIONER.fyrfat (gnistor: HARD_GNISTOR); src/sim/stationseld.ts, HARD_GNISTOR; src/sim/typer.ts, HEARTHS`  
Dokumentet: Bygga, odla och äta, Arbetsstationer och möbler, Fyrfatet: "Det värmer 2,5 rutor och kastar en tiondel så många gnistor som lägerelden."  
Fynd: Fyrfatet gnistrar som härden: HARD_GNISTOR = härdens spread 0,3 delat med lägereldens 1, alltså tre tiondelar och inte en tiondel. Kommentaren i mobler.ts säger fortfarande "en tiondel".  
Prövaren: Stämmer. HARD_GNISTOR = härdens spread 0,3 / lägereldens 1 = 0,3, och fyrfatet har gnistor: HARD_GNISTOR (mobler.ts:272). Steg 13.1.10 (v535) ändrade det till 'som härden', men stycket Fyrfatet och kommentaren i mobler.ts:269 säger fortfarande en tiondel.

**hantverket-2-2** (stämmer inte, litet)  
Kod: `src/sim/saker.ts, raden ost i SAKER (haller: 20); src/sim/lager.ts, LAGER.maxDygn`  
Dokumentet: Bygga, odla och äta, Arbetsstationer och möbler, Osten: "Osten håller 40 dygn (mjölken 1), mättar som en portion torkat kött och fyller protein och fett."  
Fynd: Osten har haller: 20, som torkat kött. Kommentaren säger att den håller så länge något får hålla i lagret (LAGER.maxDygn = 20), så 40 dygn går inte att nå.  
Prövaren: Stämmer. SAKER.ost har haller: 20, med kommentaren att den håller så länge något får hålla i lagret, och LAGER.maxDygn är 20. Stycket Osten säger 40 dygn.

**hantverket-2-3** (delvis, märkbart)  
Kod: `src/sim/kruka.ts, stepKrukor`  
Dokumentet: Bygga, odla och äta, Arbetsstationer och möbler, Leran och lerkrukan: "Om krukan spricker i bränningen avgör kvaliteten: hantverket, hur torr krukan är och hur jämnt elden brinner." (och strax före: "torkar och bränns sedan i en eld som brinner")  
Fynd: Krukan flyttas aldrig till någon eld. Den bränns där den står så fort någon eld brinner någonstans i byn (nagonEld). Om den spricker avgörs bara av krukans kvalitet (KRUKA.spricka[kvOf(t)]). Hur torr den är räknas inte, för bränningen börjar först vid ler >= 1, och hur jämnt elden brinner räknas inte heller. Ingen skärva blir kvar, krukan försvinner bara.  
Prövaren: Stämmer. stepKrukor torkar först (ler < 1) och bränner sedan krukan där den står, så fort nagonEld(s) är sant. Om den spricker avgör bara KRUKA.spricka[kvOf(t)]. Hur torr den är (bränningen börjar först vid ler >= 1) och hur jämnt elden brinner räknas inte. En sprucken kruka tas bara bort ur s.ting, utan skärvor (det står bara i loggens text).

**hantverket-2-4** (saknas, litet)  
Kod: `src/sim/lager.ts, wearTing och slitageNu; src/sim/agande.ts, slitTing; src/sim/matlagning.ts (kokningen)`  
Dokumentet: Bygga, odla och äta, Arbetsstationer och möbler, En kruka till allt: "Krukan slits när den används, mest i elden, och blir till slut skärvor."  
Fynd: En lerkruka slits bara av det vanliga slitaget per timme (slits 0.0002, gånger platsen) och med wearUsed när den används som kärl för att fylla vatten. Att stå på elden med en rätt eller en vätska (t.kok) sliter inget extra, och ingenstans i koden slits krukan mer i elden.  
Prövaren: Stämmer. Lerkrukan slits bara som ett ting per timme (slits 0.0002, via slitageNu/wearAt) och per tur när vatten hämtas (handlingar.ts vatten: haller 150, wearUsed i torst.ts). Kokningen, sjudandet och krukan med t.kok sliter inget extra. Ingen kod sliter krukan mer i elden.

**hantverket-2-5** (delvis, märkbart)  
Kod: `src/sim/forradsmal.ts, REDSKAPMAL.lerkruka och villAv; src/sim/projekt.ts, tillverk (kar); src/sim/boskap.ts, mjölkningen (!ledigFor)`  
Dokumentet: Bygga, odla och äta, Arbetsstationer och möbler, En kruka till allt: "Hur många krukor byn vill ha räknas ur hur mycket de används och hur ofta någon saknat en ledig, som för redskapen, och den som saknar pynt vill ha en kruka som i dag (4.3.4)." (jfr Vätskor och behållare: "så en behållare som saknas blir en brist som projekten och förrådsmålen ser")  
Fynd: REDSKAPMAL.lerkruka är lusten efter pynt, plus 1 när byn saknar vattensäck, plus tjäran som byn vill ha, plus fängelsets kruka. Till det kommer bufferten för slitna krukor. Varken användningen eller att någon saknat en ledig kruka räknas. Saknas en ledig behållare för saft, te, kokt vatten, mjölk, bläck eller vin, går projektet bara inte att göra (kar(s) i projekt.ts, !ledigFor vid mjölkningen), och ingen brist på krukor uppstår. Bara tjäran (krukor) och salvan och limmet (näveraskar) räknas med. Villkoret räknar dessutom vattensäcken och tjäran vid namn.  
Prövaren: Stämmer. REDSKAPMAL.lerkruka är pyntlusten + (ingen vattensäck ? 1 : 0) + tjäran (villHaAv) + fängelsets krukor, och villAv lägger till redskapBuffert (förbrukningen av slitna). Användningen och att någon saknat en ledig räknas inte. I projekt.ts gör kar(s) = ledigFor bara att kan blir falskt, och i boskap.ts stoppar !ledigFor mjölkningen. Ingen brist på krukor uppstår, fast Vätskor och behållare säger att en behållare som saknas ska bli en brist.

**hantverket-2-6** (delvis, litet)  
Kod: `src/sim/vatskor.ts, VATSKOR (fältet i) och ledigaFor; src/sim/kruka.ts, ledigKruka`  
Dokumentet: Bygga, odla och äta, Arbetsstationer och möbler, Tre storlekar: "Den som behöver en kruka tar den som passar bäst av dem som är lediga, och en större går också när den mindre saknas, men den väger mer."  
Fynd: Bara storlekarna i vätskans lista i VATSKOR godtas: teet, spriten, bläcket och brännoljan bara i den lilla, saften, målarfärgen och buljongen bara i den mellanstora, och örten bara i en liten eller mellanstor kruka. Finns ingen ledig av de storlekarna, används ingen större. Den minsta väljs först, men bara bland de storlekar som står i listan.  
Prövaren: Stämmer. ledigaFor filtrerar på VATSKOR[v].i: te, sprit, bläck, bolmörtsdryck och brännolja bara i den lilla, saft, buljong och målarfärg bara i den mellanstora. Den minsta väljs först bland de godtagna, men en större som inte står i listan används aldrig. Dokumentet säger att en större går när den mindre saknas.

**hantverket-2-7** (delvis, litet)  
Kod: `src/sim/vatskor.ts, torstDryck.snoIn och snoSmalt; src/sim/steg.ts, START.smalta`  
Dokumentet: Bygga, odla och äta, Arbetsstationer och möbler, Vätskor och behållare: "Snön smälts i en lerkruka (steg 10.2.50): när isen ligger på sjön och en eld brinner fyller den törstige en ledig lerkruka med snö och ställer den vid elden."  
Fynd: snoIn fyller en ledig kruka med snö där den står och flyttar den inte. Den törstige går till elden utan krukan. snoSmalt gör snön till vatten när någon eld i byn brinner (nagonEld), inte en eld vid krukan, och snoDrick ger vatten direkt när väntan är slut.  
Prövaren: Stämmer. snoIn (vatskor.ts:208) fyller ledigFor(s,'sno') där krukan står, utan att flytta den, och den törstige går till närmaste eld (ELDARBETEN.smalta). snoSmalt (rad 212) kräver bara nagonEld(s), inte en eld vid krukan. snoDrick gör innehållet till vatten direkt när arbetet är klart. Dokumentet säger att krukan ställs vid elden och smälter där.

**hantverket-2-8** (saknas, litet)  
Kod: `src/sim/bygg.ts, finishDorr`  
Dokumentet: Bygga, odla och äta, Arbetsstationer och möbler, Kvalitetens nivåer och vad de gör: "Kvalitet har redskap och vapen, kläder, utrustning (bälte, vattensäck, korg) och möbler (bädd, bord, hylla, kista, dörr)."  
Fynd: Dörren hängs som b.dorr = k på väggbiten och får aldrig någon kvalitet. Inget anrop till nyKvalitet eller rullaKvalitet görs för dörrar, och inget q sätts. Bara golven får en kvalitet bland byggbitarna (bygg.ts rad 255).  
Prövaren: Stämmer. finishDorr (bygg.ts:460) tar materialet och sätter bara b.dorr = k. Varken nyKvalitet eller rullaKvalitet anropas, och Bit har inget fält för dörrens kvalitet (q gäller golvet). Dokumentet räknar upp dörren bland möblerna med kvalitet.

**hantverket-2-9** (stämmer inte, litet)  
Kod: `src/sim/saker.ts, viktOf och VIKT_STACK; raderna ved, virke, skinn, vilt, flinta, rep och ben`  
Dokumentet: Bygga, odla och äta, Arbetsstationer och möbler, Stackarna efter vikt och volym: "Träet är delat i ved (bränsle, vedträn, 20 i en stack, 1 kg styck) och virke (... 16 kg styck, ...)" och "Andra stackar: harskinn 30 (0,3 kg), fällt vilt 5 (4 kg), flinta 20 (1 kg), rep 40 (0,5 kg) och ben 40 (0,5 kg)."  
Fynd: Antalet i varje stack stämmer, men vikten är VIKT_STACK (100) delat med stacken när raden saknar egen vikt. Det ger ved 5, flinta 5, harskinn 3,3, rep och ben 2,5, och viltet har vikt 8. Virket har 16 på samma skala, som en hand bär (LAGER.handBas 5 + styrkan/2). Mot veden är virket alltså drygt 3 gånger så tungt i koden, men 16 gånger enligt dokumentet. Koden kallar talet "påhittat, inte kg".  
Prövaren: Stämmer. viktOf ger VIKT_STACK/stack när raden saknar egen vikt: ved 5, flinta 5, harskinn 3,3, rep och ben 2,5. Viltet har vikt 8 och virket 16, på samma skala som en hand bär (handBas 5 + styrka/2, högst cirka 15). Virket är alltså 3,2 gånger veden och viltet 1,6 gånger, mot 16 och 4 gånger enligt dokumentets kg. Det spelar roll i spelet: med dokumentets tal skulle en hand bära 10 till 15 ved, men i koden bär den 2 till 3.

## Sorteringen

**hantverket-1-1**: Dokumentet rättat. Bygga, odla och äta, Arbetsstationer och möbler, Fångstbänken: nu står att mjärdar och burar görs bara vid bänken. Snaran görs för hand var som helst och fortare och bättre vid bänken, av 1 rep, 2 grenar och 1 ben på 4 minuter. Tekniken Snaran kräver bara repet och kommer genom jakten, och en snara av bättre kvalitet slits långsammare. Steg 16.2.3 är byggt i koden (commit 6aa54979, scenariot snaratidig) och stegets text i Färdplanen säger detsamma. Det är inte avbockat än, eftersom fas 16 inte är publicerad. Avbockningen görs vid publiceringen.

**hantverket-1-2**: Dokumentet rättat. Bygga, odla och äta, tabellen Arbetsstationer, raden Slöjdbänk: Bara här säger nu kläderna av lin och ull i stället för kläderna av skinn, lin och ull. Under Fortare och bättre här (1,25 gånger) står nu kläderna av skinn (rocken, byxorna, skorna, mössan och barnkläderna) och snöskorna. B.72 (v546) ändrade det efter 13.1.1.

**hantverket-1-3**: Dokumentet rättat. Bygga, odla och äta, Arbetsstationer och möbler, Var stationerna och förvaringen står: "och byn bygger fler, högst fyra" heter nu "och byn bygger en till när det råa som ska torkas inte får plats på dem som finns". Steg 16.3.159 (avbockat) säger att kön avgör hur många stationer det blir.

**hantverket-1-4**: Dokumentet rättat. Bygga, odla och äta, Arbetsstationer och möbler, Var stationerna och förvaringen står: latringropen står nu "aldrig närmare än 5" i stället för 2, som STATION.latrinAvst. Kodens kommentar hänvisar till det byggda steget 4.5.4.5 (v259), och 6.2.9 (v404) behöll latrinen 8 rutor bort.

**hantverket-1-5**: Dokumentet rättat. Bygga, odla och äta, Arbetsstationer och möbler, Det som står ute rivs för husen: "Möbler och stationer går inte att lyfta: de tas isär …" heter nu "En möbel eller station som den starkaste vuxna orkar bära bärs bort, och en som är för tung plockas isär och ger det material en rivning ger (Vikten och flytten)". Stycket Vikten och flytten i samma avsnitt är redan omskrivet, och 16.1.158–16.1.159 är byggda i koden (commit c5ee1659 och b32bb218).

**hantverket-1-6**: Dokumentet rättat. Bygga, odla och äta, Arbetsstationer och möbler: Regeln för stationerna säger nu att varje station byggs med en teknik i teknikträdet. Flera stationer och möbler kan dela en teknik, som sängen och vaggan, och några enkla har ingen, som kubben och vattenhon. Stationerna i nivå 1 säger nu "hör till en teknik … Flera kan dela en teknik, och några enkla har ingen". Andra ställen i dokumentet säger redan detta: vaggan följer tekniken Säng, täcket och kudden har ingen egen teknik, och inte heller kubben och vattenhon.

**hantverket-1-8**: Inget behövs. Det som spelet ger stämmer med dokumentet. Rökningen räknas bara medan rökeriets eld brinner: stepStationsEld lägger till q.rok bara när elden är tänd, och veden går åt där som 10.2.85 säger. Med kravs: false går det också att hänga upp och ta ner när elden är släckt. Det är bärande och inget rökarbete, och ingen rökning går fortare av det.

**hantverket-2-1**: Dokumentet rättat. Bygga, odla och äta, Arbetsstationer och möbler, Fyrfatet: nu står "kastar gnistor som härden, tre tiondelar så många som lägerelden (13.1.10)". Steg 13.1.10 (v535) gav fyrfatet härdens gnistor, alltså härdens spread 0,3 mot lägereldens 1. Kommentaren i mobler.ts som säger "en tiondel" är gammal men ändrades inte, eftersom ingen kod fick röras.

**hantverket-2-2**: Dokumentet rättat. Bygga, odla och äta, Arbetsstationer och möbler, Osten: nu står "Osten håller 20 dygn (20 år i spelet), lika länge som det torkade och så länge något håller i lagret (mjölken 1 dygn). Den mättar …". Steg 12.1.193 (avbockat) satte ostens tal efter lagrets tak, LAGER.maxDygn 20.

**hantverket-2-3**: Kort gg8 på Frågor och val.

**hantverket-2-4**: Steg 16.3.208.

**hantverket-2-5**: Steg 16.3.209.

**hantverket-2-6**: Steg 16.3.210.

**hantverket-2-7**: Steg 16.3.211.

**hantverket-2-8**: Steg 16.3.212.

**hantverket-2-9**: Kort gg9 på Frågor och val.

