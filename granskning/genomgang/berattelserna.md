# Berättelserna, krönikan och notiserna: 12 fynd som höll

Genomgångens Leta för delen berattelserna: 34 påståenden prövades, 12 fynd, 12 höll mot prövaren. Sorteringen (dokumentet rättas, steg sist i 16.3 eller kort på Frågor och val) skrivs in här när den är gjord.

**berattelserna-1** (stämmer inte, märkbart)  
Kod: `src/sim/berattelser.ts, samtalAmne (och NYSS, ADEF)`  
Dokumentet: Människan, Berättelser (flavortext), Byggt (steg 3.9.1–3.9.8): "Samtalens ämnen är registret AMNEN: ämnet med högst prioritet vinner (gräl, varsel, fara, rykte, teknik, kunskap, plats, längtan efter mat, kärlek, tröst och död, annars väder, mat, arbete, barn eller vardag)" och Ämnen från de nya systemen: "Prioriteten följer ämnena som redan finns: det farliga och det nya går före vardagen."  
Fynd: Prioriteten avgör bara bland det som anmäls med delade() (rykte, teknik, plats med flera). Död, väder, mat, arbete, barn och alla ämnen i NYSS (strid, sjukdom, resor, lagar, tro, djur, skörd, fest, järn, myr, kolning) läggs i samma lista som vardag, och ett av dem väljs med hash med lika chans. Talen prio 12–24 för de nya ämnena och 20 för död används aldrig, så strid är inte vanligare än vardag.  
Prövaren: samtalAmne (berattelser.ts 3567–3582): bara det som anmälts med delade() jämförs på prio (delade, rad 3546). Utan delat läggs vardag, död, väder, mat, arbete, barn och alla NYSS-ämnen (strid, sjukdom, resor, lagar, tro, djur, skörd, fest, järn, myr, kolning) i val[], och ämnet dras jämnt med hash(...) * val.length. Prio 20 för död och 11–24 för de nya ämnena läses aldrig där. Dokumentet räknar död bland det som går före 'annars väder … vardag' och säger att det farliga och det nya går före vardagen. Det gör koden inte.

**berattelserna-2** (delvis, märkbart)  
Kod: `src/sim/sjukdom.ts epidemi (rad 270), motgang.ts (rad 224, 236), styre.ts (rad 813, 832, 939), teknik.ts (rad 616), hird.ts brytEd, rovare.ts (rad 1262, 1376), byggnader.ts, byggplan.ts, handel.ts, foretag.ts, ort.ts, skrift.ts, resa.ts, religion.ts, rader.ts, stangning.ts, eldflytt.ts`  
Dokumentet: Människan, Berättelser (flavortext), inledningen: "Alla texter samlas i ett system med ett eget register, så att allt med text ligger på ett ställe: textmallar med många varianter som fylls i med namn, egenskaper, rykten och det som hänt." och Så fungerar berättelserna, Registret: "Hur många varianter en mall har följer av hur mycket det finns att säga och hur ofta spelaren läser den, men aldrig färre än två."  
Fynd: 24 anrop till kronika() i src/sim skriver en fast text direkt i koden, utan mall i BERATTELSER och med en enda variant, t.ex. "${namn} dömdes till döden.", "${sjukdom} gick genom byn. … blev sjuka.", "${namn} bröt sin ed till ${h.name}." och "Byn fick ett torg.". Bara en del av krönikan går genom kronikaBer och registret.  
Prövaren: Det finns 87 anrop till kronika() i src/sim och 41 till kronikaBer(). Många av kronika-anropen skriver en fast mening med en enda variant och ingen mall i BERATTELSER, t.ex. sjukdom.ts:270 ('… gick genom byn. … blev sjuka.'), styre.ts:939 ('… dömdes till döden.'), hird.ts:101 brytEd, byggplan.ts:1086 ('Byn fick ett torg.'), motgang.ts:224/236, teknik.ts:616, rovare.ts:1376, foretag.ts:255 och stangning.ts:89. Det strider mot 'Alla texter samlas i ett system med ett eget register … många varianter' och 'aldrig färre än två'. Dokumentet säger dessutom att epidemin skrivs med en mall när smittan tagit slut, men sjukdom.ts skriver en fast rad.

**berattelserna-3** (delvis, litet)  
Kod: `src/sim/berattelser.ts, BDEF (BINAMN)`  
Dokumentet: Människan, Berättelser (flavortext), Byggt (steg 3.9.1–3.9.8): "Binamnen: registret BINAMN (fyra namn per intryck, i mannens och kvinnans form) och balansblocket BERATT"  
Fynd: Sex intryck har bara tre namn: duglig, oduglig, medByn, utanByn, olydig och tigger (tigger: 'tiggaren', 'Skålen', 'Tomskål', det första med liten bokstav). De andra har fyra, eller fem där namnen ur steg 15.3.14 lagts till.  
Prövaren: I BDEF (berattelser.ts 126–198) har tigger, duglig, oduglig, olydig, medByn och utanByn exakt tre namn var, och 'tiggaren'/'tiggerskan' har liten bokstav. Dokumentet (Byggt 3.9.1–3.9.8 och Binamnen från de senare faserna) säger fyra namn per intryck. Ingen annan text i Människan eller Samhället ger dessa intryck tre namn.

**berattelserna-4** (stämmer inte, litet)  
Kod: `src/sim/berattelser.ts, BESK_DELAR (delen 'skador', mallen besk_skador)`  
Dokumentet: Människan, Berättelser (flavortext), Mer i beskrivningarna, Vem hen är i byn (3.9.7): "Bestående skador och ärr finns inte i spelet än; de kommer med i beskrivningen när de byggs."  
Fynd: Beskrivningen har redan en del för ärren och de förlorade kroppsdelarna (skadorText, vikt 0,45, steg 12.1.119). Dokumentets mening är föråldrad.  
Prövaren: BESK_DELAR har delen 'skador' (rad 3096, vikt 0,45 för en levande med skadorText). skadorText (rad 3256) läser 'Fick ett ärr i …' och 'Förlorade …' ur p.fame och skriver med mallen besk_skador (steg 12.1.119). Dokumentets mening i Vem hen är i byn (3.9.7), 'Bestående skador och ärr finns inte i spelet än', är alltså föråldrad.

**berattelserna-5** (stämmer inte, litet)  
Kod: `src/sim/berattelser.ts, BDEF (BINAMN)`  
Dokumentet: Människan, Kunskap och lärdomar, Binamnen från de senare faserna (steg 15.3.14–15.3.16): "I koden har bara 25 intryck sina binamn i BINAMN, och de 14 intrycken i Rykten från de nya systemen har inga än. Inget binamn har kommit till sedan fas 10."  
Fynd: BINAMN har namn för de 14 intrycken (bl.a. botare, from, suput, forsvarare, vittberest) och för yrkesnamnen och de nya intrycken ur fas 11–16 (barsark, seglivad, smed, siare, yrkeFiske med flera). Steg 15.3.14–15.3.16 är byggda (v546), men meningen säger fortfarande att namnen saknas.  
Prövaren: BDEF har rader för de 14 intrycken (forsvarare, botare, daligLakare, scenBra, scenDalig, skrivkunnig, from, gudlos, suput, lurendrejare, hederlig, vittberest, brandslackare, djurvan, fangelsekund). Där finns också yrkesnamnen, barsark, seglivad, smed, gammal och siare, och de extra namnen ur 15.3.14 (Bärsärken, Askefisen m.fl.). Färdplanen bockar av 15.3.14–15.3.16 med v546. Ändå säger 'Binamnen från de senare faserna' fortfarande att bara 25 intryck har binamn och att inget kommit till sedan fas 10.

**berattelserna-2-1** (stämmer inte, märkbart)  
Kod: `src/sim/berattelser.ts, samtalAmne (och NYSS, ADEF)`  
Dokumentet: Fliken Människan, Berättelser (flavortext), stycket Byggt: "Samtalens ämnen är registret AMNEN: ämnet med högst prioritet vinner (gräl, varsel, fara, rykte, teknik, kunskap, plats, längtan efter mat, kärlek, tröst och död, annars väder, mat, arbete, barn eller vardag)". Stycket Ämnen från de nya systemen: "Prioriteten följer ämnena som redan finns: det farliga och det nya går före vardagen."  
Fynd: Prioriteten används bara i delade(), alltså för det som faktiskt delas i samtalet. Död och de åtta nya ämnena (strid, sjukdom, resor, lagar, tro, djur, skörd, fest) och järnet läggs i samma lista som vardag, väder, mat, arbete och barn. Ämnet dras sedan jämnt ur listan med hash(s.seed, …) * val.length. Därför vinner ett nyss utkämpat slag eller en död lika sällan som 'Lite av varje' (prio 0), och prio-talen 12–24 i ADEF används aldrig där.  
Prövaren: Det här är samma fel som berattelserna-1. AMNEN[k].prio används bara i delade(). I samtalAmne dras ämnet jämnt ur listan med vardag (prio 0), död (20) och NYSS-ämnena (11–24) med hash(s.seed, …) * val.length. Ett nyss utkämpat slag väljs därför inte oftare än 'Lite av varje'. Dokumentets 'ämnet med högst prioritet vinner' och 'det farliga och det nya går före vardagen' följs inte.

**berattelserna-2-2** (delvis, litet)  
Kod: `src/sim/berattelser.ts, BESK_DELAR och familj()`  
Dokumentet: Fliken Människan, Berättelser (flavortext), Mer i beskrivningarna, punkten Mer ur livet (3.9.8): "familjen (mor till fem, dotter till grundaren, föräldralös, sist i sin ätt, först född i byn); … vanor (favoritplats, uppe tidigt eller sent, pratsam eller tyst); ledarskap; skam (stal, slog); kläderna; …"  
Fynd: BESK_DELAR har ingen del för vanor (favoritplats, uppe tidigt eller sent, pratsam eller tyst) och ingen för kläderna, och det finns inga besk_-mallar för dem. familj() ger bara besk_barn, besk_foraldralos, besk_forstFodd och besk_grundarbarn, så 'sist i sin ätt' saknas också. Steget står ändå som byggt (3.9.1–3.9.8).  
Prövaren: Delarna i BESK_DELAR är grundare, skonhet, aldst, ledare, namn, titel, familj, bast, uppfann, bedrift, skador, tal, larare, rel, langtan, fiende, foralder, utkant, verkstad, langeHus, saknad, forstaJarn, varMed, overlevt, radd, arv, ago, skam, smak och minne. Ingen av dem gäller vanor (favoritplats, tidig/sen, pratsam/tyst) eller kläder, och smakText tar bara arbete, mat och vapen. familj() ger bara besk_barn, besk_foraldralos, besk_forstFodd och besk_grundarbarn, så 'sist i sin ätt' saknas. Ingen sådan text finns heller någon annanstans i src. Punkten Mer ur livet (3.9.8) nämner alla tre, och steget står som byggt.

**berattelserna-2-3** (stämmer inte, litet)  
Kod: `src/sim/berattelser.ts, BESK_DELAR (delen 'skador'), skadorText och mallen besk_skador`  
Dokumentet: Fliken Människan, Berättelser (flavortext), punkten Vem hen är i byn (3.9.7): "Bestående skador och ärr finns inte i spelet än; de kommer med i beskrivningen när de byggs."  
Fynd: Skadorna finns redan i beskrivningen. Delen 'skador' (vikt 0,45) läser ärr och förlorade kroppsdelar ur p.fame genom skadorText ('har två ärr i vänstra benet och förlorat fingrarna …') och skriver dem med mallen besk_skador. Dokumentets mening är gammal.  
Prövaren: Det här är samma fel som berattelserna-4. Delen 'skador' (vikt 0,45), skadorText och besk_skador finns redan (steg 12.1.119). Meningen 'Bestående skador och ärr finns inte i spelet än' i 3.9.7 är gammal.

**berattelserna-2-4** (delvis, litet)  
Kod: `src/sim/berattelser.ts, BESK_DELAR (delen 'uppfann') och uppfann()`  
Dokumentet: Fliken Människan, Berättelser (flavortext), punkten Vem hen är i byn (3.9.7): "grundare av byn; de viktiga händelser hen var med om (krönikans händelser); uppfinnare när hen kommit på mycket; …"  
Fynd: Delen får vikten 0,75 så snart p.fame har en enda rad som börjar med 'Uppfann ' (uppfann(b.p).length > 0). Det finns ingen gräns för hur mycket, och vikten är densamma för en uppfinning som för tio.  
Prövaren: BESK_DELAR, delen 'uppfann' (rad 3094): vikten är uppfann(b.p).length ? 0.75 : 0. Det räcker alltså med en rad 'Uppfann …' i p.fame, och vikten är densamma för en uppfinning som för tio. Eftermälet (rad 3296) gör likadant. Dokumentet säger 'uppfinnare när hen kommit på mycket', och någon tröskel för det finns inte i koden. Effekten är liten, eftersom bara enstaka personer uppfinner något.

**berattelserna-2-5** (delvis, litet)  
Kod: `src/sim/berattelser.ts, DRAG (rad 2894) och jämförelseorden för arvet (rad 3051)`  
Dokumentet: Fliken Människan, Berättelser (flavortext), Mer i beskrivningarna: "Orden i DRAG: \"seg\" blir \"uthållig\", eftersom seg också kan betyda långsam, och \"snart trött\" blir \"lätt att trötta ut\"."  
Fynd: DRAG har uthallighet: ['uthållig', 'snabbt trött'], inte 'lätt att trötta ut'. Jämförelsen som arvet använder har fortfarande 'segare', alltså ordet som skulle bort.  
Prövaren: DRAG (rad 2894) har uthallighet: ['uthållig', 'snabbt trött']. Det är varken 'snart trött' eller dokumentets 'lätt att trötta ut', så halva ändringen är inte gjord. Fyndet har ett litet fel: 'segare' på rad 3051 står i BLEV, som blevOrd använder för vad en upplevelse gjorde med personen (minnet), inte för arvet. BLEV är inte heller DRAG, så dokumentets mening gäller strängt taget bara 'snabbt trött'. Det ordet stämmer ändå inte med dokumentet, så fyndet håller i huvudsak.

**berattelserna-2-6** (delvis, litet)  
Kod: `src/sim/berattelser.ts, VAR_MED och varMed()`  
Dokumentet: Fliken Människan, Berättelser (flavortext), stycket Mallar från de nya systemen: "Eftermälet och beskrivningen av en person använder samma mallar för det hen var med om."  
Fynd: VAR_MED kopplar upplevelser till k_brand, k_tornado, k_flod, k_epidemi, k_rovare, k_resa, k_ratt och k_djur, och k_tro kommer bara med för den som grundade tron. k_handel finns inte där. Ett stort byte som personen gjorde kommer alltså aldrig med i hens beskrivning eller eftermäle, och tron bara för grundaren.  
Prövaren: VAR_MED (rad 3201) saknar k_handel. Mallen k_handel har dessutom bara iBy-varianter och inga iPerson-varianter, och det finns ingen upplevelse i UPPLEVELSER för ett stort byte. Ett byte personen gjorde kan alltså aldrig komma med i beskrivningen eller eftermälet. varMed ger k_tro bara för den som grundade tron. Den som var med när ett troshus blev klart får ingenting, fast k_tro har person-varianter. Dokumentet säger att eftermälet och beskrivningen använder samma mallar för det personen var med om, och handeln är en av de tio mallarna.

**berattelserna-2-7** (saknas, litet)  
Kod: `src/sim/kvalitet.ts, nyKvalitet; src/sim/historik.ts, KRONIKA_KAT; src/ui/flikar/kronika.ts, delen fritid`  
Dokumentet: Fliken Spelaren och bilden, Krönikans kategorier (steg 9.2.73): "… och Fritid (framträdanden, matcher, mästerverk och hedersnamn; Fritid från steg 9.2.67 blir en av kategorierna)."  
Fynd: Ett mästerverk ger bara en notis ('masterverk') och en rad i loggen; ingen rad skrivs i krönikan (kvalitet.ts anropar aldrig kronika). Fritid i Krönikan visar bara fritidLista med framträdanden och matcher, så mästerverken syns inte i någon del av krönikan.  
Prövaren: nyKvalitet (kvalitet.ts 84–98) gör en notis, en loggrad, handelse, gudHandelse och upplev för ett mästerverk, men anropar aldrig kronika eller kronikaBer, och någon k_mastarverk finns inte. Fritid i KRONIKA_KAT har slagen fritid, hedersnamn, oknamn, slaktnamn och k_skadadLek. Krönikans Fritid-del (ui/flikar/kronika.ts:74) visar bara fritidLista med framträdanden och matcher. Dokumentet (Krönikans kategorier, 9.2.73) räknar mästerverk till Fritid, men de syns ingenstans i krönikan.


## Sorteringen

**berattelserna-1,berattelserna-2-1**: Steg 16.3.281.

**berattelserna-2**: Steg 16.3.282.

**berattelserna-3**: Steg 16.3.283.

**berattelserna-4,berattelserna-2-3**: Dokumentet rättat. Fliken Människan, Berättelser (flavortext), Mer i beskrivningarna, punkten Vem hen är i byn (3.9.7). Meningen om att bestående skador inte finns än är bytt mot: "Det kroppen bär efter livet står också med för den som lever: ärren och de kroppsdelar hen förlorat ("har två ärr i vänstra benet och har förlorat fingrarna på vänster hand")." Grund: delen skador i BESK_DELAR med skadorText och besk_skador, som kodens kommentar knyter till det byggda steget 12.1.119.

**berattelserna-5**: Inget behövs. Meningen som fyndet citerar ("bara 25 intryck sina binamn ... Inget binamn har kommit till sedan fas 10") fanns inte när jag sökte i fliken Människan (sökt på Tomskål, Folktalaren och de andra namnen och på avsnittet Binamnen från de senare faserna under Kunskap och lärdomar). Den är redan omskriven eller borta. BINAMN har de 14 intrycken och yrkesnamnen, och 15.3.14–15.3.16 är avbockade (v546), så inget behöver göras.

**berattelserna-2-2**: Steg 16.3.284.

**berattelserna-2-4**: Steg 16.3.285.

**berattelserna-2-5**: Dokumentet rättat. Fliken Människan, Berättelser (flavortext), Mer i beskrivningarna, punkten Orden i DRAG. Texten säger nu att uthålligheten heter "uthållig" och "snabbt trött", och att ordet seg inte används, varken i DRAG eller när texten säger vad en upplevelse gjorde med hen, eftersom seg också kan betyda långsam. Grund: det byggda steget 5.5.4 (v375) bytte "lätt att trötta ut" mot "snabbt trött" (vaktlarmet "ut ut i fingerspetsarna"). Ordet segare i BLEV är kvar som kodfel; det står som steg i nästa rad med samma id. Det fyndet kallar "jämförelsen för arvet" är BLEV, minnets jämförelse (berattelser.ts:3050).

**berattelserna-2-5**: Steg 16.3.286.

**berattelserna-2-6**: Steg 16.3.287.

**berattelserna-2-7**: Steg 16.3.288.

