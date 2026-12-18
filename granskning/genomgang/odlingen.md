# Odlingen, marken och skogen: 15 fynd som höll

Genomgångens Leta för delen odlingen: 33 påståenden prövades, 15 fynd, 15 höll mot prövaren. Sorteringen står sist i filen.

**odlingen-1** (stämmer inte, märkbart)  
Kod: `src/sim/odling.ts, stepOdling`  
Dokumentet: Bygga, odla och äta, Odlingen i detalj, Fältens plats: "Vintern får ingen egen regel: frosten tar grödan, och ett fält där inget växer och ingen arbetat på 3 dygn (3 år i spelet) blir gräs (ODLING.grasDygn)." (Grödorna: Kål "tål kyla och kan stå kvar in i kylan".)  
Fynd: Villkoret är `istid || temp < GRODOR[g].frost`. När istiden börjar dör alla ettåriga grödor genast, hur varmt det än är. Kålen med frostgränsen -10 dör alltså i istiden lika fort som bönorna med -2. Det är en egen regel för vintern, och grödornas frostgränser spelar ingen roll då.  
Prövaren: Fyndet stämmer, men effekten är liten, inte märkbar. Rad 787 i src/sim/odling.ts dödar varje ettårig gröda med `istid || temp < GRODOR[g].frost`, och det går emot "Vintern får ingen egen regel" i Fältens plats. Skillnaden i spelet är däremot nästan ingen. Enligt VADER.medel är istiden -10 grader när den börjar (hösten har då glidit klart), och solen drar natten 4,5 grader lägre. Kålen (-10) är den ettåriga gröda som tål mest kyla, och den skulle ändå frysa ihjäl redan första natten i istiden. Bönorna (-2) dör redan på hösten. Inget kan sås i istiden heller, eftersom dygnTillIstid ger 0 där. Regeln sparar alltså bara några timmar. Den bryter mot principen men ändrar knappt något; rättningen är att ta bort `istid ||`.

**odlingen-2** (stämmer inte, märkbart)  
Kod: `src/sim/torst.ts, vattenFram (med vattnaRutor i src/sim/odling.ts)`  
Dokumentet: Bygga, odla och äta, Odlingen i detalj, Vattning: "Att vattna en ruta tar 1–2 minuter."  
Fynd: När bäraren kommer fram till fältet vattnas alla rutor som säcken räcker till på en gång: 10 rutor med säcken, 5 med krukan. Uppgiften tar slut direkt (`p.task = undefined`), så vattningen tar ingen arbetstid alls på fältet.  
Prövaren: Stämmer. vattenFram i src/sim/torst.ts:360 anropas genom LAMNA i steg.ts direkt när bäraren kommer fram. Där vattnar vattnaRutor upp till TORKA.sackRutor rutor (JORD.karlRutor = 5 med krukan) på en gång, och sedan sätts `p.task = undefined`. Det finns inget MEDAN- eller arbetsskede för vattningen på fältet, så den tar ingen tid. Dokumentet säger 1–2 minuter per ruta.

**odlingen-3** (stämmer inte, märkbart)  
Kod: `src/sim/odling.ts, iRader, bredder, nyttFalt`  
Dokumentet: Bygga, odla och äta, Odlingen i detalj, Odlingen: det som är byggt: "Storleken räknas ur familjens förrådsmål för mat (Fältet), minst 16 och högst 64 rutor ... Fältet har 3–12 rader och 3–12 rutor i bredd"; Fältet: "det är minst 16 rutor och högst 64."  
Fynd: `bredder` väljer bredden efter behovet. `iRader` avrundar sedan fröstorleken nedåt till hela rader, minst en (`max(1, floor(n / w))`). Exempel: behovet är 64 och fröna räcker till 16 rutor. Då kan fältet bli 12 brett med en enda rad, alltså 12 rutor. Med behovet 16 och bredden 6 blir det 12 rutor i 2 rader. Nya fält kan alltså ha färre än 16 rutor och färre än 3 rader. Koden följer här 16.3.27 ("minst en" rad), som säger emot de andra meningarna i dokumentet.  
Prövaren: Stämmer. `iRader = w * min(max(1, floor(n/w)), sidaMax)` (odling.ts:322). bredder väljer bredden efter faltBehov, inte efter fröstorleken. Med behovet 64 är bredderna 6–12 möjliga, och med n = 16 ger bredden 9 eller 12 en enda rad, alltså 9 eller 12 rutor. nyttFaltHar kräver bara att storlek är minst faltMin (16) före avrundningen. Fältet kan växa senare med storre, en rad i taget, men det nya fältet har färre än 16 rutor och färre än 3 rader. Dokumentet säger alltså emot sig självt: 16.3.27 och Fältens form säger "minst en" rad, medan Odlingen och Fältet säger minst 16 rutor och 3–12 rader.

**odlingen-4** (stämmer inte, litet)  
Kod: `src/sim/fynd.ts, FANGST.vildIn/vildR, orortOf och bortaOf`  
Dokumentet: Bygga, odla och äta, Odlingen i detalj, Odlingen: det som är byggt: "Vilda grödor (vild rova på ängarna och vilda ärter i skogsbrynet) växer inte inom 4 rutor från lägret, helt först 9 rutor bort, och upp till 80 % mindre på nött mark."  
Fynd: Avståndet räknas från byns område (bynsAvstand), inte från lägret. Talen är också andra: `vildIn: 2, vildR: 5`. Grödorna saknas alltså inom 2 rutor från området och växer helt först 7 rutor bort. Delen om 80 % mindre på nött mark stämmer (nottMax 0,8).  
Prövaren: Stämmer. I fynd.ts:45 är FANGST.vildIn 2 och vildR 5. bortaOf räknar avståndet med bynsAvstand, som är utGrid(omrade(s)), alltså avståndet till byns område och inte till lägret. Grödorna saknas därför inom 2 rutor från området och växer helt först 7 rutor bort. Dokumentet säger 4 och 9 rutor från lägret. nottMax 0,8 stämmer med dokumentet. Felet är litet och ligger i dokumenttexten.

**odlingen-5** (stämmer inte, litet)  
Kod: `src/sim/odling.ts, faltTillUppgift och faltTillVarde`  
Dokumentet: Bygga, odla och äta, Odlingen i detalj, Odlingen: det som är byggt: "En familj har ett fält."  
Fynd: Sedan steg 13.9.13 kan en familj som redan har ett fält röja ett till. Det är en rad under Försörjning, och den vägs efter vad familjen och resten av byn saknar av mat. Meningen i dokumentet beskriver den gamla regeln.  
Prövaren: Stämmer. faltTillUppgift (odling.ts:489) ger ett fält till åt den som redan äger ett fält eller vars familj har ett. Raden faltTill i val.ts:1080 vägs med faltTillVarde. Färdplanens 13.9.13 (v541) säger just detta: ett fält till är en rad under Försörjning i stället för en regel om ett fält per familj. Meningen "En familj har ett fält" i Odlingen: det som är byggt har inte skrivits om, och kommentaren vid familjFalt (rad 301) är också gammal.

**odlingen-6** (delvis, litet)  
Kod: `src/sim/odling.ts, stepOdling och kravFaktor`  
Dokumentet: Bygga, odla och äta, Odlingen i detalj, Kyla och årstider: "Varje gröda växer bara inom sitt temperaturfönster, och långsammare nära kanterna."  
Fynd: Alla grödor växer över en gemensam gräns, ODLING.vaxGrad = 4 grader. Bara kål och bönor har ett eget fönster (`varm`). Utanför det växer de hälften så fort (0,5) i stället för inte alls, och det finns ingen avtagande växt nära kanterna.  
Prövaren: Stämmer delvis, som fyndet säger. Tillväxten kräver `temp > ODLING.vaxGrad (4) && !istid`, en gemensam gräns för alla grödor. Bara kål och bönor har `varm`, och kravFaktor ger då 0,5 utanför fönstret. Det är ett hårt steg: ingen gröda har ett eget fönster där den inte växer alls, och tillväxten avtar inte nära kanterna. Övre gräns finns bara för bönorna (28) och kålen (18), och även där växer de till hälften. Dokumentet säger "växer bara inom sitt temperaturfönster, och långsammare nära kanterna".

**odlingen-7** (delvis, litet)  
Kod: `src/sim/odling.ts, stepOdling, kravFaktor och bordSkord`  
Dokumentet: Bygga, odla och äta, Odlingen i detalj, Gödsel och kompost: "Med kompost växer grödorna fortare och ger mer. Krävande grödor växer inte alls utan."  
Fynd: Bördigheten påverkar bara skörden (bordSkord) och tröskeln för krävande grödor (kravFaktor ger 0 under `bord`). Hur fort en gröda växer beror inte på bördigheten.  
Prövaren: Stämmer. Tillväxten i stepOdling (rad 799) är vaxtFaktor × fuktFaktor × kravFaktor × tid, och kravFaktor ger bara 0 eller 1 för bördigheten (0 under `bord`). Ingen faktor ger snabbare tillväxt ju högre bördigheten är. Bördigheten höjer bara skörden genom bordSkord (rad 692). Dokumentets "med kompost växer grödorna fortare" stämmer därför inte, men "ger mer" och "krävande grödor växer inte alls utan" stämmer.

**odlingen-8** (delvis, litet)  
Kod: `src/sim/odling.ts, rutaKlar (steget bereda) och odlaHamtas`  
Dokumentet: Bygga, odla och äta, Odlingen i detalj, Gödsel och kompost: "Bara färdig kompost bärs till fältet och höjer bördigheten, och att gödsla en ruta tar 1–2 minuter."  
Fynd: Komposten läggs på i samma ögonblick som rutans grävning blir klar. Den tar ingen tid utöver grävningens 4 minuter (eller mindre med redskap), så gödslingen har ingen egen arbetstid.  
Prövaren: Stämmer. I rutaKlar, steget 'bereda' (odling.ts:682), dras 1 kompost och bördigheten höjs i samma ögonblick som rutans grävning blir klar. workOdla räknar bara minPer('bereda') = beredaMin, och odlaHamtas hämtar bara komposten. Ingen minut läggs på för att gödsla, så dokumentets "1–2 minuter" per ruta finns inte i koden.

**odlingen-9** (delvis, litet)  
Kod: `src/sim/odling.ts, grodaPoang och grodorNu`  
Dokumentet: Bygga, odla och äta, Odlingen i detalj, Säden från handlarna: "Vilken gröda som sås på en ruta avgörs av en poäng över alla rader i GRODOR, efter fröna som finns, förrådsmålen och grödans krav, så att också linet sås."  
Fynd: Poängen räknar bristen mot ett eget balanstal, `ODLING.villPer` (6 per invånare), och inte mot förrådsmålen i forradsmal.ts. Fröna ingår inte i poängen. De används bara som filter i grodaRuta, där den första grödan i listan som personen har frön till väljs.  
Prövaren: Stämmer delvis och smalare än fyndet. grodaPoang räknar bristen som `1 - amountOf / (folk * ODLING.villPer)`, ett eget balanstal och inte förrådsmålen (forradsmal.ts). Det är den verkliga skillnaden: ett andra mått på behovet bredvid förrådsmålen. Att fröna och grödans krav (bord) är filter i grodaRuta, som väljer den första grödan i den sorterade listan som personen har frön till och som trivs på rutan, går däremot att läsa in i "efter fröna som finns ... och grödans krav". Den delen är ingen tydlig avvikelse.

**odlingen-10** (saknas, litet)  
Kod: `src/sim/odling.ts, Ruta och stepOdling`  
Dokumentet: Bygga, odla och äta, Odlingen i detalj, Jorden: "Bearbetning: sjunker långsamt tillbaka om rutan inte används."  
Fynd: Rutorna har inget värde för bearbetning. En grävd ruta står kvar i steget 'sa' tills hela fältet blir gräs efter ODLING.grasDygn (3 dygn). Då försvinner allt på en gång, inte långsamt och inte ruta för ruta.  
Prövaren: Stämmer. Ruta (odling.ts:165) har bara st, g, v, m, kvar, fu och sj, och inget värde för bearbetning. En grävd ruta står kvar i 'sa'. När inget växer och f.rord är äldre än grasDygn (3 dygn, 3 år i spelet) tas hela fältet bort på en gång i stepOdling (rad 803). Jorden sjunker alltså inte långsamt tillbaka ruta för ruta. Bearbetningen saknas, och felet är litet.

**odlingen-2-1** (stämmer inte, märkbart)  
Kod: `src/sim/skog.ts axeTask (och nearestStock); src/sim/projekt.ts raden virke, uppgift`  
Dokumentet: Världen, Mark, stigar och skog (Stockarna): "Viljan att fälla ett nytt träd sjunker med antalet stockar som ligger i byn, så att stockarna oftast tas om hand innan nästa träd fälls. [...] Hur mycket viljan sjunker är ett balanstal, ingen fast gräns (steg 9.2.87)."  
Fynd: Det finns inget balanstal för det längre. 16.3.136 tog bort SKOG.liggande, och nu sänks värdet bara genom att veden i stockarna räknas som lager på väg (stockLager). Dessutom har axeTask en fast ordning: har personen en ledig yxa och det finns någon stock med ved kvar, var den än ligger, så huggs den alltid, och ett träd fälls bara när ingen stock finns. Virkets uppgift gör likadant: klyvStam först, annars fälls ett träd. Det är en hård regel av typen "först … sedan", och texten i dokumentet är inaktuell.  
Prövaren: Stämmer. Steg 16.3.136 i Färdplanen tog bort SKOG.liggande och fallVilja. Viljan sänks nu bara genom att stockLager räknas som lager på väg i förrådsmålen (forradsmal.ts:158–165). Stycket Stockarna säger fortfarande att det är ett balanstal (9.2.87) och har inte skrivits om. axeTask (skog.ts:308) tar alltid nearestStock först, alltså varje stock med ved > 0 i stocks(s), och fäller ett träd bara när ingen sådan finns. Virkets uppgift i projekt.ts:329 gör likadant med klyvStam före treeSpot. Det är en fast ordning "först stocken, sedan trädet", inte "oftast" som dokumentet säger.

**odlingen-2-2** (saknas, märkbart)  
Kod: `src/sim/skogsvard.ts vindfallen (anropas från TAKTER i steg.ts)`  
Dokumentet: Världen, Skogen som byn sköter (Vindfällen): "Ett träd som faller på någon skadar hen, så den som är i skogen i hård vind söker skydd."  
Fynd: vindfallen gör bara om trädet till en stock och en stubbe och räknar vindfall. Ingen person får skada, och ingenstans i koden söker någon skydd i hård vind: ingen annan fil läser VINDFALL eller vindfallen. Dessutom kan också ungträd falla, eftersom villkoret är trees ≥ FOREST (0,5), fast texten säger vuxna träd.  
Prövaren: Huvuddelen stämmer: vindfallen (skogsvard.ts:145) gör bara om trädet till en stock och en stubbe och räknar vindfall. Ingen person skadas, och bara skogsvard.ts och steg.ts nämner vindfall, så ingen söker skydd i hård vind. Delen om ungträd stämmer däremot inte. FOREST (0,5, vag.ts:28) är spelets gräns för vuxen skog: isForest och fellTree använder samma gräns, och under den är rutan ungskog (fartUng). Villkoret `trees >= FOREST` betyder alltså just vuxna träd.

**odlingen-2-3** (stämmer inte, märkbart)  
Kod: `src/sim/mark.ts growGround (raden med b[i] || g.built?.[i] → tabortBuske); byggplanen/placeringen läser inte buskar`  
Dokumentet: Världen, Skogen som byn sköter (Buskar): "Buskarna ger grenar att samla, man går långsammare genom dem (som ungskog), ingenting byggs på dem förrän de röjts, och de brinner lätt."  
Fynd: Ingen placering av hus, lager eller station frågar om en buske. När en ruta blir planerad eller byggd (g.built, eller lagerplats eller eld) tar growGround bort busken av sig själv nästa timme, utan arbete. Röjning av buskar (arSly/slySpot i skog.ts) finns bara för gångstråken, och fält röjer sina rutor själva. Buskar hindrar alltså inte bygget, och det blir inget arbete att röja dem innan.  
Prövaren: Stämmer. growGround (mark.ts:195) kör tabortBuske på varje ruta som är byggd eller planerad (g.built) eller ligger vid elden eller i lagret (b[i]). Det sker nästa timme och utan arbete. Byggplanen, lagerplatserna och stationerna läser inte buske; grep ger inga träffar där. Röjning av buskar (arSly och rojaSly) finns bara för gångstråken, och fälten röjer sina egna rutor. Busken hindrar alltså inte bygget, tvärt emot "ingenting byggs på dem förrän de röjts".

**odlingen-2-4** (stämmer inte, litet)  
Kod: `src/sim/gang.ts GANG.fartMark (används av markFart i vag.ts)`  
Dokumentet: Världen, Mark, stigar och skog (Byggt nu): "Fart: skog långsammast, plantor och högt gräs medel, kort gräs och stig snabbast. Invånarna föredrar upptrampad mark. Sand är nästan som gräs, sten långsammare."  
Fynd: fartMark ger sten 1, samma fart som kort gräs och stig, och sand 0,9, samma som högt gräs. Sten är alltså inte långsammare. Avsnittet Byns område (Gångfarten) i samma flik säger också "sten 1", så dokumentet säger emot sig självt.  
Prövaren: Stämmer. T = [Vatten, Sand, Gras, Skog, Sten, Lera] och GANG.fartMark = [0, 0.9, 1, 1, 1, 0.9], så sten har farten 1 och sand 0,9. Dokumentet säger emot sig självt: Byggt nu säger "sten långsammare", medan Gångfarten (6.2.7) säger "sten 1". Koden följer det nyare avsnittet, så meningen i Byggt nu ska rättas. Det är en skillnad i dokumentet och ingen i spelet.

**odlingen-2-5** (stämmer inte, litet)  
Kod: `src/sim/mark.ts growGround (grannräkningen med !inMap(x + dx, y + dy))`  
Dokumentet: Världen, Mark, stigar och skog (Senare): "Kartkanten räknas som skog där rutan innanför kanten är jord. Även om all skog på kartan huggs ner kan ny skog då sprida sig in från kanten."  
Fynd: Det är redan byggt (steg 6.5.8, v441): en granne utanför kartan räknas som skog när ett frö ska gro. Ändå står meningen under rubriken "Senare", alltså som om det inte vore byggt.  
Prövaren: Stämmer. growGround (mark.ts:217) räknar en granne utanför kartan som skog (`!inMap(...) || trees >= FOREST`), och steg 6.5.8 är avbockat (v441). Ändå står punkten under rubriken "Senare" i Mark, stigar och skog. Det är bara en rubrik i dokumentet som är fel; spelet påverkas inte.

## Sorteringen

**odlingen-1**: Steg 16.3.198.

**odlingen-2,odlingen-8**: Steg 16.3.199.

**odlingen-3**: Dokumentet rättat. Steg 16.3.27 är byggt: hela rader, minst en (n = w × max(1, floor(storlek / w))), och avsnittet Fältens form och utseende säger redan "minst en". Rättat i fliken Bygga, odla och äta, Odlingen i detalj. I "Odlingen: det som är byggt" står nu "16–64 rutor", och "Fältet har 3–12 rader och 3–12 rutor i bredd" är ersatt med: bredden 3–12 rutor väljs så att fältet får 3–12 rader när det har alla sina rutor, och ett nytt fält får bara de hela rader som fröna räcker till, minst en. Det kan därför börja med färre än 16 rutor och växer sedan en rad i taget. I stycket Fältet: "det ska ha 16–64 rutor, men ett nytt fält börjar med de hela rader som ägarens frön räcker till."

**odlingen-4**: Dokumentet rättat. Steg 6.2.4 är byggt (v399): fynden räknar "nära byn" från byns område med mindre tal. Rättat i fliken Bygga, odla och äta, Odlingen i detalj, "Odlingen: det som är byggt". Där står nu att de vilda grödorna inte växer inom 2 rutor från byns område och växer helt först 7 rutor bort.

**odlingen-5**: Dokumentet rättat. Steg 13.9.13 är byggt (v541): ett fält till är en rad under Försörjning. Rättat i fliken Bygga, odla och äta, Odlingen i detalj, "Odlingen: det som är byggt". "En familj har ett fält." är ersatt med "En familj röjer först ett fält, och ett fält till när familjen och de andra i byn saknar mat (Arbetsdelningen: Maten åt resten i fliken Människan)."

**odlingen-6**: Dokumentet rättat. Steg 9.7.8 är byggt (v522), och kodens kommentar till kravFaktor nämner det: utanför sina temperaturer växer grödan hälften så fort. Rättat i fliken Bygga, odla och äta, Odlingen i detalj, Kyla och årstider. Där står nu att grödorna växer när det är varmare än 4 grader (ODLING.vaxGrad), och att kål (2–18 grader) och bönor (12–28 grader) har ett fönster där de växer bäst och växer hälften så fort utanför det.

**odlingen-7**: Steg 16.3.200.

**odlingen-9**: Kort gg4 på Frågor och val.

**odlingen-10**: Kort gg5 på Frågor och val.

**odlingen-2-1**: Kort gg6 på Frågor och val.

**odlingen-2-2**: Steg 16.3.201.

**odlingen-2-3**: Steg 16.3.202.

**odlingen-2-4**: Dokumentet rättat. Steg 6.2.7 är byggt (v402) med talen i avsnittet Gångfarten (sten 1, sand 0,9). Rättat i fliken Världen, Mark, stigar och skog, Byggt nu, raden Fart: "Sand är som högt gräs, och på sten går man som på kort gräs (Gångfarten)."

**odlingen-2-5**: Dokumentet rättat. Steg 6.5.8 är byggt (v441). Rättat i fliken Världen, Mark, stigar och skog. Raden om kartkanten under Senare är borttagen, och under Byggt nu har raden "Skogen sprider sig som en våg" fått meningen "Kartkanten räknas som skog där rutan innanför kanten är jord, så att ny skog kan sprida sig in från kanten även om all skog på kartan huggits ner (steg 6.5.8)."

