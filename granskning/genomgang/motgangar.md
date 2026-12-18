# Motgångarna: brand, flod, storm, torka och isen: 12 fynd som höll

Genomgångens Leta för delen motgangar: 48 påståenden prövades, 13 fynd, 12 höll mot prövaren. Sorteringen står sist i filen.

**motgangar-1-1** (stämmer inte, litet)  
Kod: `src/sim/is.ts, stepIs (balanstalet IS.vakIgen = 0.5)`  
Dokumentet: Världen, Tidsmodell, stycket Vädret: "En vak som frusit lika tjock som sjön finns inte längre, och när isen går upp försvinner alla vakar."  
Fynd: Vakarna filtreras med v.cm < m.cm * IS.vakIgen. En vak tas alltså bort redan när den frusit till hälften av sjöns tjocklek, inte när den är lika tjock. Därefter hugger man genom sjöns hela is där. Kommentaren hänvisar till stegen 15.1.185 och 15.1.219, men dokumentet säger fortfarande lika tjock.  
Prövaren: is.ts rad 94 filtrerar vakarna med v.cm < m.cm * IS.vakIgen, och vakIgen är 0.5. En vak tas alltså bort när den frusit till hälften av sjöns tjocklek. Världen (Vädret) säger "lika tjock som sjön". Färdplanen 15.1.219 bytte till "en del av isens tjocklek runt omkring". Det behövs, eftersom vaken växer efter samma formel som sjön och aldrig hinner ikapp exakt. Men steget anger inget tal, och 0,5 är långt från "lika tjock". Det märks i spelet: när en vak med halva sjöns tjocklek försvinner måste nästa person hugga genom sjöns hela is, så det redskap som räcker (5/15/30 cm) kan bli ett annat. Det som är fel är troligen texten, som borde nämna andelen. Koden avviker ändå från meningen i Världen.

**motgangar-1-2** (delvis, litet)  
Kod: `src/sim/tornado.ts, landar och lyft (TORNADO.flygNara, TORNADO.flygUtkant)`  
Dokumentet: Världen, Motgångar, punkten Tornado (byggt v179, tornado.ts): "... och lyfter saker ur förrådet, som hamnar utspridda tre till åtta rutor från banan; en del går sönder."  
Fynd: Sträckan räknas från sakens egen ruta, åt sidan bort från banan: 5–10 rutor i nära-zonen och 2–4 i utkanten, plus en bit framåt eller bakåt längs banan. I nära-zonen ligger saken redan några rutor från banan, så den landar ofta mer än åtta rutor från den. I utkanten flyger den bara 2–4 rutor. Talen tre till åtta finns inte i koden.  
Prövaren: landar() räknar sträckan från sakens egen ruta, åt sidan bort från banan. Den är TORNADO.flygNara [5,10] nära och flygUtkant [2,4] i utkanten, plus en bit längs banan (landBak). Saken ligger redan 1–5 rutor från banan, beroende på storlek och zon. Därför landar den ungefär 6–15 rutor från banan i nära-zonen och ungefär 5–10 i utkanten. Talen 3–8 finns ingenstans i koden. Att det som ligger nära flyger längre och det i utkanten kortare stämmer med dokumentets punkter. Det är bara meningen "tre till åtta rutor från banan" som inte stämmer.

**motgangar-1-3** (delvis, litet)  
Kod: `src/sim/tornado.ts, svep (djurOf, flockdjurOf, faglarOf, bjornarOf, tamdjurOf)`  
Dokumentet: Världen, Motgångar, punkten Kärnan: "Kärnan förstör allt: hus, dörrar, möbler, stationer, kistor och hyllor med det som ligger i dem, och alla saker. Träden välts och blir liggande stammar. Människor och djur dör (dödsorsaken tornado)."  
Fynd: Kaniner, rådjur, fåglar, björnar och tamdjur dör i kärnan, men vargflockarna går inte igenom tornadon alls. Kommentaren säger "vargflocken är en strid för sig", och varg.ts nämner inte tornadon. Vargar i kärnan eller i nära-zonen klarar sig alltså. De vilda djuren flyger inte heller och skadas inte, som människorna gör: de dör eller klarar sig helt.  
Prövaren: svep() går igenom djurOf, flockdjurOf (FLOCKARTER: rådjur, vildsvin), faglarOf och bjornarOf. Vargarna (s.vargar, vargarOf i djur.ts) är inte med, och varg.ts nämner bara tornadon som ett larm. En varg i kärnan dör alltså inte, fast punkten Kärnan säger att djur dör. De vilda djuren varken flyger eller skadas, fast de har hälsa med blod och sår (djurHalsa). Det överlappar med 2-2.

**motgangar-2-1** (stämmer inte, märkbart)  
Kod: `src/sim/brand.ts, blocket BRAND (sprid), används i brandSteg`  
Dokumentet: Spridningen är chansen per fem sekunder att elden tar sig till en grannruta: BRAND.sprid (0,03) gånger torrheten gånger det som kan brinna på rutan (högt gräs 1, buskar 1, kort gräs 0,6, skog 0,35, ungskog 0,3) och gånger vinden. (fliken Världen, Motgångar, stycket Brandens fart (steg 9.2.24–9.2.25))  
Fynd: BRAND.sprid är 0.008. Kommentaren säger att talet var 0,03 före steg 10.2.17, men dokumentet har inte följt med. Övriga tal i meningen (antändningen per markslag, torrTim 48 och årstiderna) stämmer.  
Prövaren: brand.ts rad 88 har BRAND.sprid = 0.008, med kommentaren "0,03 före 10.2.17". Brandens fart i Världen säger fortfarande BRAND.sprid (0,03). Med det gamla talet sprids branden nästan fyra gånger fortare än koden gör. De andra talen stämmer: kort 0,6, skog 0,35, ung 0,3, högt gräs 1, buske 1 och torrTim 48.

**motgangar-2-2** (stämmer inte, märkbart)  
Kod: `src/sim/tornado.ts, svep (slingan över djurOf, flockdjurOf, faglarOf och bjornarOf)`  
Dokumentet: De vilda djuren som människor. (fliken Världen, Motgångar, punkten Allt annat; jfr punkten Nära: "Människor, djur och lösa saker (…) flyger långt och tar stor skada när de landar; en människa eller ett djur kan dö direkt." och Utkanten: "Människor, djur och lösa saker flyger kortare och tar mindre skada.")  
Fynd: De vilda djuren flyger aldrig och skadas aldrig. I kärnan dör de. Nära dör de med chansen TORNADO.djurNara (0,5), och annars händer inget. I utkanten händer inget alls. De behandlas alltså som tamdjuren, inte som människorna (som i flyger() flyttas, kan dö med dodNara och annars skadas).  
Prövaren: De vilda djuren dör i kärnan, och nära dör de med chansen TORNADO.djurNara (0,5). Annars händer inget, och i utkanten händer inget alls. Ingen landar() eller skada() anropas för dem. Människorna däremot flyger i flyger(), kan dö med dodNara och skadas annars. "De vilda djuren som människor" stämmer alltså inte. Djuren har ändå hälsa med blod och sår (djurHalsa i djur.ts), så de skulle kunna skadas. Bygga-fliken (Djuren i motgångarna) säger bara att de vilda djuren "dör i tornadon som förut", vilket inte tar bort skillnaden mot Världen.

**motgangar-2-3** (saknas, märkbart)  
Kod: `src/sim/tornado.ts, svep, karnan, naraZon och lyft (inget anrop till mjardarOf i fisk.ts)`  
Dokumentet: det som står ute tas som lösa saker (mjärdar, snaror och båtar när de finns). (fliken Världen, Motgångar, punkten Allt annat)  
Fynd: Mjärdar, snaror, burar och fångstgropar finns i s.mjardar (FALLOR i fisk.ts), men tornado.ts rör dem aldrig. De står kvar oskadda även i kärnan. lyft() tar bara högarna (stacksOf), och karnan() tar ting och högar.  
Prövaren: tornado.ts importerar inget ur fisk.ts. karnan() tar ting, stationer, högar och stammar, och lyft() tar bara stacksOf. s.mjardar, med mjärdar, snaror, burar och gropar i FALLOR, rörs aldrig. De står kvar oskadda också i kärnan, fast dokumentet säger att det som står ute tas som lösa saker, och nämner mjärdar och snaror.

**motgangar-2-4** (stämmer inte, litet)  
Kod: `src/sim/tornado.ts, lyft`  
Dokumentet: Liggande stammar och virke flyttas inte, utom i kärnan där de går sönder. (fliken Världen, Motgångar, punkten Allt annat)  
Fynd: lyft() hoppar bara över högar vars sak har mark: true (t.ex. avträdeshögen), högar i förvaring och högar under tak. Virke (SAKER.virke i saker.ts) är en vanlig hög utan mark, så det lyfts i nära-zonen och i utkanten, en del går sönder (sonder/sonderUtkant) och resten hamnar flera rutor bort. Bara liggande stammar (stocks) lämnas i fred.  
Prövaren: SAKER.virke i saker.ts rad 296 saknar mark: true. Det har bara lyft: true, som betyder att det är tungt att bära. lyft() hoppar därför inte över virke. En virkeshög ute, som inte ligger i förvaring eller under tak, lyfts nära och i utkanten, går delvis sönder (sonder/sonderUtkant) och flyttas. Bara de liggande stammarna i stocks lämnas i fred utanför kärnan, så "virke flyttas inte" stämmer inte.

**motgangar-2-5** (stämmer inte, märkbart)  
Kod: `src/sim/brand.ts, slocknar`  
Dokumentet: Där skogen brann blir marken svart några dygn och en planta står på varje ruta; plantorna växer upp när gräset kommit tillbaka. (fliken Världen, Motgångar, punkten Eldsvåda och skogsbrand (byggt v180, brand.ts))  
Fynd: Ingen planta sätts. Ett stort träd blir en kolnad stam (s.kolnad, torrakan) som står kvar. Ett litet träd blir en svart stubbe och g.trees sätts till 0, och kommentaren säger att plantan brinner upp. Skogen kommer tillbaka bara som vanlig återväxt. Dokumentet säger också emot sig självt: stycket Brandens spår beskriver stubbe och kolnad stam, som koden gör.  
Prövaren: slocknar() i brand.ts sätter ingen planta. Ett stort träd får torrakans ålder och läggs i s.kolnad, och ett litet blir en svart stubbe med g.trees=0. Kommentaren säger själv att plantan brinner upp, och skogen kommer bara tillbaka med den vanliga återväxten. Meningen i punkten Eldsvåda om en planta på varje ruta stämmer alltså inte. Stycket Brandens spår (9.2.26) beskriver det koden gör, så dokumentet säger emot sig självt.

**motgangar-2-6** (delvis, litet)  
Kod: `src/sim/brand.ts, gnistor (BRAND.gnistaR och BRAND.gnistVind)`  
Dokumentet: Gnistorna flyger högst två rutor från elden, och blixten slår ner inom 30 rutor från byn. (fliken Världen, Motgångar, punkten Eldsvåda och skogsbrand)  
Fynd: Gnistan slumpas inom gnistaR (2 rutor) och flyttas sedan med vinden upp till gnistVind × vind (3 rutor i full blåst). Den kan alltså landa upp till fem rutor bort. Punkten Vinden säger att gnistorna flyger med vinden, men "högst två rutor" gäller bara i stiltje.  
Prövaren: gnistor() lägger till fx/fy = vind × BRAND.gnistVind (3) utöver ±gnistaR (2), avrundat. I full blåst kan gnistan alltså landa upp till ungefär fem rutor bort. "Högst två rutor" stämmer bara i stiltje. Punkten Vinden säger att gnistorna flyger med vinden men ger inget tal, så meningen om två rutor är fel när det blåser.

**motgangar-2-7** (stämmer inte, litet)  
Kod: `src/sim/brand.ts, slackaSteg (BRAND.hand och det tredje talet i raderna kort/skog)`  
Dokumentet: med händerna (en halv minut för en ruta kort gräs och ett par minuter för skog, och man kan få brännskador) (fliken Världen, Motgångar, punkten Eldsvåda och skogsbrand)  
Fynd: Takten är BRAND.hand (120 rutor i timmen) gånger hur lätt rutan släcks. Kort gräs har talet 4: 480 rutor i timmen, ungefär 7,5 sekunder per ruta, alltså en fjärdedel av en halv minut. Skog har 0,3: ungefär 1,7 minuter, vilket stämmer. En halv minut gäller för talet 1 (sak).  
Prövaren: slackaSteg: takten är BRAND.hand (120 rutor i timmen) × latt(), där latt() är det tredje talet i raden. För kort gräs är det 4, alltså 480 rutor i timmen och ungefär 7,5 s per ruta. För skog är det 0,3, alltså ungefär 1,7 min per ruta, vilket stämmer med "ett par minuter". En halv minut gäller för talet 1 (sak). För kort gräs stämmer dokumentets halva minut alltså inte, utan det går ungefär fyra gånger fortare.

**motgangar-2-8** (delvis, litet)  
Kod: `src/sim/tornado.ts, naraZon`  
Dokumentet: Nära tar allt stor skada: väggar, tak, dörrar, möbler och stationer förlorar mycket av sitt skick och rasar när det är slut, och träden faller med stor risk. (fliken Världen, Motgångar, punkten Nära)  
Fynd: Bara väggarna tappar skick (TORNADO.storm gånger materialets storm) och rasar vid 0. Dörrar, stationer, möbler och staket har inget skick här. De försvinner helt med chansen TORNADO.trasig (0,5) och klarar sig annars utan skada. Taket påverkas inte för sig, och golven rörs inte i nära-zonen.  
Prövaren: naraZon(): bara väggar tappar skick, v.c minus materialets storm × TORNADO.storm, och rasar vid 0. Dörrar (delete v.dorr), stationer och möbler (taBort) och staket försvinner helt med chansen TORNADO.trasig (0,5) och klarar sig annars helt. Ingen av dem tappar skick. Taket ändras inte för sig, utan bara genom att väggarna rasar. Dokumentets "förlorar mycket av sitt skick och rasar när det är slut" stämmer alltså bara för väggarna.

**motgangar-2-9** (stämmer inte, litet)  
Kod: `src/sim/tornado.ts, stormen (TORNADO.stormTrad); src/sim/skogsvard.ts, vindfallen (VINDFALL.chans)`  
Dokumentet: Stormen: medan tornadon är på kartan blåser det hårt överallt, och varje vuxet träd på kartan har en liten risk att falla (talet i TORNADO, delat med vindfällena). (fliken Världen, Motgångar, punkten Stormen)  
Fynd: Talen delas inte. Stormen använder TORNADO.stormTrad (0,01 per tornado, gånger storlekens storm). Vindfällena har ett eget block VINDFALL (chans 0,0002 i timmen, från 0,8) och räknas inte alls medan en tornado pågår. stormTrad används ingen annanstans.  
Prövaren: stormen() använder TORNADO.stormTrad (0,01 × storlekens storm). Det talet används bara där (grep). Vindfällena i skogsvard.ts har ett eget block, VINDFALL (chans och fran), och slås helt av medan tornadon pågår (rad 147: return om tornadoNu). Talet delas alltså inte med vindfällena, som dokumentet säger.

## Sorteringen

**motgangar-1-1**: Dokumentet rättat. Fliken Världen, Tidsmodell, stycket Vädret (vakarna). Steg 15.1.219 är byggt (v544) och bytte talet mot en del av isens tjocklek runt omkring, och koden har 0,5. Meningen lyder nu: "En vak som frusit till hälften så tjock som isen runt omkring har vuxit ihop med sjön och finns inte längre (talet vakIgen i blocket IS), och när isen går upp försvinner alla vakar."

**motgangar-1-2**: Dokumentet rättat. Fliken Världen, Motgångar, punkten Tornado. Zonerna som byggdes i 6.4.10 och 6.4.11 (v427, v428) gav sträckorna i TORNADO.flygNara och flygUtkant. "tre till åtta rutor från banan" lyder nu: "åt sidan bort från banan, fem till tio rutor från där de låg när de lyfts nära banan och två till fyra rutor i utkanten".

**motgangar-1-3,motgangar-2-2**: Steg 16.3.194.

**motgangar-2-1**: Dokumentet rättat. Fliken Världen, Motgångar, stycket Brandens fart. Steg 10.2.17 är byggt (v526), och kodens kommentar säger att talet var 0,03 före det steget. Talet är nu BRAND.sprid (0,008).

**motgangar-2-3**: Steg 16.3.195.

**motgangar-2-4**: Steg 16.3.196.

**motgangar-2-5**: Dokumentet rättat. Fliken Världen, Motgångar, punkten Eldsvåda och skogsbrand. Steg 9.2.26 är byggt (v513), och stycket Brandens spår beskriver redan stubben och den kolnade stammen. Meningen lyder nu: "Där skogen brann blir marken svart i tre dygn (tre år i spelet). Ett stort träd blir en kolnad stam och ett litet en svart stubbe (Brandens spår), och skogen kommer tillbaka med den vanliga återväxten."

**motgangar-2-6**: Dokumentet rättat. Fliken Världen, Motgångar, punkten Eldsvåda och skogsbrand. Steg 6.4.4 är byggt (v421), och koden hänvisar till det när gnistorna flyttas med vinden. Meningen lyder nu: "Gnistorna flyger högst två rutor från elden i stiltje och upp till tre rutor till med vinden i full blåst".

**motgangar-2-7**: Dokumentet rättat. Fliken Världen, Motgångar, punkten Eldsvåda och skogsbrand. Steg 6.4.2 är byggt och gav kort gräs talet 4 (väldigt lätt att släcka), och 9.9.4 (v524) satte BRAND.hand till 120 rutor i timmen. Texten lyder nu: "ungefär åtta sekunder i spelet för en ruta kort gräs och knappt två minuter i spelet för skog".

**motgangar-2-8**: Kort gg1 på Frågor och val.

**motgangar-2-9**: Dokumentet rättat. Fliken Världen, Motgångar, punkten Stormen. Steg 6.5.5 byggdes efter stormen (v438) och gav vindfällena ett eget block VINDFALL, som inte räknas under en tornado (skogsvard.ts). Parentesen lyder nu: "(talet stormTrad i TORNADO, gånger tornadons storlek; vindfällena har egna tal i blocket VINDFALL och räknas inte medan tornadon är på kartan)".

