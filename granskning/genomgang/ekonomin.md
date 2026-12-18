# Ekonomin och företagen: 17 fynd som höll

Genomgångens Leta för delen ekonomin: 30 påståenden prövades, 18 fynd, 17 höll mot prövaren. Sorteringen står sist i filen.

**ekonomin-1** (saknas, märkbart)  
Kod: `src/sim/foretag.ts: interface Foretag (fältet hus?: number), foretagTimme, foretagRum, foretagKrok.akut`  
Dokumentet: Fliken Människan, Ekonomi och handel, Företagen: "Ett företag är en ägare, en person, byn eller kyrkan, med ett eller flera hus och några verksamheter." och "Ett företag kan ha flera hus, till exempel ett bryggeri och en servering. Företaget följer husen vid arv."  
Fynd: Ett företag har bara ett hus (f.hus är ett enda id). foretagTimme ger det ett hus, foretagRum ger bara rummen i det huset och foretagKrok.akut bygger ut just det huset. Ett andra hus, till exempel ett bryggeri bredvid serveringen, går inte att ha.  
Prövaren: Dokumentet säger två gånger att ett företag kan ha flera hus (bryggeri och servering). I Foretag är hus ett enda id. foretagTimme ger ett hus bara när f.hus saknas, foretagRum tar rummen där r.hus === f.hus, och foretagKrok.akut bygger ut just q.hus. Ett andra näringshus som ägaren har får aldrig företaget. Det finns inget annat ställe som ger ett företag fler hus.

**ekonomin-2** (stämmer inte, märkbart)  
Kod: `src/sim/dagsarbete.ts: betala (grenen a.av === BYN)`  
Dokumentet: Fliken Människan, Ekonomi och handel, Lönen (steg 10.5.9): "Räcker inte silvret betalas hela saker som byn har över bufferten, det byn har mest över av först, också av den mat som ingen matdel i budgeten fått."  
Fynd: Byn betalar resten bara med mat (FOOD), och bara medan matförrådet ligger över matbufferten. Maten tas i FOOD-ordningen, som är ordningen maten äts i, och inte efter vad byn har mest över av. Andra saker som byn har över bufferten används aldrig.  
Prövaren: I betala (grenen a.av === BYN) går loopen bara över FOOD i listans ordning, så länge foodDaysAll > buffert(mat), och resten betalas också bara med mat. Andra saker byn har över bufferten används aldrig, och ordningen är inte 'mest över av först' som dokumentet säger. bynsTak räknar på samma sätt bara silver och mat, så det är genomgående.

**ekonomin-3** (delvis, märkbart)  
Kod: `src/sim/foretag.ts: startPoang (villkoret !V.hylla || ag <= 0) och VERKSAMHETER.servering/dryck.varor`  
Dokumentet: Fliken Människan, Ekonomi och handel, Företagen, Att starta: "Poängen räknas per vara: det ägaren har över eller kan göra själv, med kunnandet i handel och i arbetet som ger varan och med ägarens egen tid som kostnad."  
Fynd: Poängen räknas per vara bara för en affär som en person äger. För servering och dryck, och för byns och kyrkans företag, räknas den efter den bästa varan. Där bortser varor(s, ag) från ägaren och räknar med all mat och dryck i byn (amountOf, vatskaAv), så det ägaren har över eller kan göra själv och tiden det tar att göra varan kommer inte med.  
Prövaren: I startPoang räknas det per vara, med det ägaren har över (personPart.over), gorKostnad och kunnandet i varans arbete, bara när V.hylla och ag > 0. För servering och dryck, och för byns och kyrkans företag, används e.vinst·kunnande − kunder·tim. Där kommer varorna ur hela byn (amountOf, vatskaAv), och tiden att göra varan räknas inte. Dokumentets mening står i stycket om att starta ett företag eller lägga till en verksamhet och är skriven allmänt, även om exemplet är en affär. Fyndet gäller alltså delvis.

**ekonomin-4** (delvis, litet)  
Kod: `src/sim/forradsmal.ts: foretagMal; src/sim/foretag.ts: foretagDygn, saljKrok.salt`  
Dokumentet: Fliken Människan, Ekonomi och handel, Företagen, Varorna: "Det företaget sålt av varje vara blir ägarens förrådsmål för varan, räknat ur försäljningen som byns förrådsmål räknas ur förbrukningen. ... En vara som inte säljer får inget mål."  
Fynd: saltVara halveras varje dygn men tas aldrig bort, och foretagMal avrundar uppåt med Math.ceil(n * materialDygn) så snart n > 0. En vara som sålts en gång ger därför ägaren ett mål på minst 1 nästan för alltid (tills talet blir 0 i flyttal, efter ungefär tusen dygn, tusen år i spelet), fast den inte säljer längre.  
Prövaren: foretagDygn halverar saltVara men tar aldrig bort det, och saljKrok.salt tar med varje nyckel. foretagMal ger Math.ceil(n·2) ≥ 1 så snart n > 0. En vara som slutat sälja ger alltså ägaren ett mål på 1 i mycket lång tid. Byns förrådsmål avrundar förbrukningen med r3 (forradsmal.ts rad 310), så där blir små tal 0. Det strider mot 'En vara som inte säljer får inget mål'. Verkan i spelet är liten.

**ekonomin-5** (särfall, litet)  
Kod: `src/sim/foretag.ts: sortNamn och bastaStart (par = [..., ['servering', 'dryck']])`  
Dokumentet: Fliken Människan, Ekonomi och handel, Företagen: "En taverna är ingen egen sort, utan namnet på ett företag med servering och dryck, som rumstypernas kombinationer."  
Fynd: Kombinationen står inte i ett register som rumstypernas kombinationer (slag 'kombination' i rum.ts). sortNamn nämner servering och dryck vid namn och ger 'Taverna'. bastaStart prövar bara ett hårdkodat par, ['servering', 'dryck'], fast kommentaren säger "alla som delar rum tillsammans". Andra verksamheter som delar rumstyp, som stall och djurhandel (båda fahus), prövas aldrig tillsammans vid starten.  
Prövaren: sortNamn ger 'Taverna' genom att nämna servering och dryck vid namn, och i bastaStart prövas bara det hårdkodade paret ['servering','dryck'] tillsammans, fast kommentaren säger 'alla som delar rum'. Rumstyperna har kombinationer som rader (slag 'kombination' i rum.ts), men företagen har inget sådant register. Stall och djurhandel (båda fähus) prövas aldrig tillsammans vid en start, men kan läggas ihop senare med bastaUtok och utoka. Verkan är därför liten.

**ekonomin-6** (saknas, litet)  
Kod: `src/sim/dagsarbete.ts: anstallDygn (krav = egetVarde · timmar); src/sim/lon.ts: lonOmtanke; src/sim/omtanke.ts: omtankeOm`  
Dokumentet: Fliken Människan, Ekonomi och handel, Lönen (steg 10.5.9): "Den som är skyldig skatt värderar lönen högre, eftersom silvret är mer värt för hen."  
Fynd: Skatteskulden (skuldFaktor i skatt.ts) höjer bara silvrets värde i bytena (BRUK_SILVER i behov.ts) och i husförsäljningen. Lönen i valet (p.anst.w · lonFick) och det arbetaren begär i lönesamtalet (egetVarde) räknas utan skulden, så den som är skyldig skatt värderar inte lönen högre.  
Prövaren: skuldFaktor används bara i BRUK_SILVER (behov.ts) och i husförsäljningen (byggplan.ts). Lönen i valet (omtankeOm: p.anst.w·lonFick och lonOmtanke) och kravet i lönesamtalet (egetVarde·timmar i anstallDygn) räknas utan skulden. Den som är skyldig skatt värderar alltså inte lönen högre, som dokumentet säger.

**ekonomin-7** (delvis, litet)  
Kod: `src/sim/dagsarbete.ts: anstallDygn (varde = b.tim · vantatVerk) och lonDygn`  
Dokumentet: Fliken Människan, Ekonomi och handel, Dagsarbetet (steg 14.1.4): "Den som betalar bjuder högst vad arbetet är värt, efter hur mycket personen hann och hur bra det blev förra gången. Skickligheten, flitigheten och ryktet som mästare väger därför in av sig själva."  
Fynd: Budet räknas bara ur verket, alltså de timmar personen hann gånger farten (vantatVerk, p.verk). Hur bra det blev, till exempel kvaliteten på det som gjordes, sparas inte och väger inte in. Ryktet som mästare kommer bara in genom farten.  
Prövaren: anstallDygn räknar varde = b.tim·vantatVerk. p.verk är timmarna gånger kunnaFart, som bara beror på färdigheten (kunna.ts). Ingen kvalitet sparas i Anst eller p.verk, och inget rykte som mästare kommer in. Dokumentet säger 'hur mycket personen hann och hur bra det blev förra gången'. Skickligheten väger in genom farten, men 'hur bra det blev' och ryktet gör det inte. Verkan är liten, eftersom de flesta dagsverken (vakt, bygge, vård) inte har någon kvalitet att mäta.

**ekonomin-8** (delvis, litet)  
Kod: `src/sim/foretag.ts: starta (mest = verk.length === 1 && VERKSAMHETER[verk[0]].hylla ...)`  
Dokumentet: Fliken Människan, Ekonomi och handel, Företagen, Att starta: "Företaget får namn efter det det väntas sälja mest av, till exempel Hildulfs krukor."  
Fynd: Bara en affär som startas ensam får namn efter varan. Servering, dryck, nattlogi, stall och djurhandel heter efter sorten ("Xs servering", "Xs taverna"), och en affär som tas upp i ett företag som redan finns (utoka) byter inte namn.  
Prövaren: I starta får ett företag namn efter varan bara när verk.length === 1 och verksamheten är affären (hylla). Annars används sortNamn, till exempel 'Xs servering'. Dokumentets mening är allmän, men samma dokument säger att servering och dryck tillsammans heter taverna, så för det paret stämmer koden med dokumentet. Att utoka inte byter namn har inget stöd i dokumentet, som bara talar om namnet vid starten. Fyndet gäller delvis och är litet.

**ekonomin-9** (saknas, litet)  
Kod: `src/sim/foretag.ts: interface Verksamhet och VERKSAMHETER; DAGSVERK.foretag`  
Dokumentet: Fliken Människan, Ekonomi och handel, Företagen: "Varje rad säger vad verksamheten behöver (rumstyp och stationer), vad den säljer och vilka arbeten den har."  
Fynd: Raderna har rum, sak (stationen) och varor, men inget fält för arbetena. Arbetena i ett företag är de samma för alla verksamheter: betjana och stallaFram, som DAGSVERK.foretag.gor nämner vid namn.  
Prövaren: Interface Verksamhet har rum, sak, varor, noje med flera, men inget fält för arbetena. Arbetena i ett företag är desamma för alla, betjana och stallaFram, och står vid namn i DAGSVERK.foretag.gor och i kassa och affar. Dokumentet säger uttryckligen att varje rad säger 'vilka arbeten den har'.

**ekonomin-10** (delvis, litet)  
Kod: `src/sim/foretag.ts: DAGSVERK.foretag.bud`  
Dokumentet: Fliken Människan, Ekonomi och handel, Företagen, De anställda: "Ägaren börjar ofta ensam och sköter alla arbeten. När hens timmar inte räcker och ett arbete är värt mer än lönen anställer hen någon med dagsarbetet."  
Fynd: Ett bud görs bara när kunder gått ur kön utan att bli betjänade (f.lamnat > 0), och timmen värderas efter kundens vinst vid disken. Andra arbeten i företaget, som att göra eller samla varorna, fylla på varubordet eller brygga, ger aldrig en anställning, hur mycket de än är värda.  
Prövaren: I DAGSVERK.foretag.bud blir det ett bud bara om f.lamnat > 0, och timmen värderas med kundVinst/timKund, alltså kunderna vid disken. Att ställa fram, göra eller samla varor och brygga ger aldrig ett bud. Dokumentet säger att ägaren anställer när timmarna inte räcker och ett arbete, vilket som helst, är värt mer än lönen.

**ekonomin-2-1** (delvis, märkbart)  
Kod: `src/sim/foretag.ts, DAGSVERK.foretag (gor och bud); src/sim/kassa.ts, arbetarI och betjanar`  
Dokumentet: Fliken Människan, Ekonomi och handel, Kassan och affären: "Den som är anställd i verksamheten under dygnet gör verksamhetens andra arbeten, som att brygga, bära och städa, och går till disken när någon väntar." Och under Företagen, Varorna: "Ägaren samlar eller gör varorna i sitt vanliga arbete, och den anställda hjälper till."  
Fynd: Anställningen räknas bara som arbete när den anställda betjänar (betjana) eller ställer fram varor (stallaFram); arbetarI gör hen bara mer villig att betjäna och ställa fram. Inget gör att hen brygger, städar, bär eller gör varor åt ägaren, och budet kommer bara när kunder gått ur kön (f.lamnat).  
Prövaren: Två saker stämmer. DAGSVERK.foretag.gor räknar verk bara för betjana och stallaFram med ref till företaget. arbetarI (kassa.ts) höjer bara viljan att betjäna, och betjanar används för disken och för att ställa fram. Det enda andra är att omtankeOm ökar omtanken om ägaren (anst.w), och det kan dra den anställda mot ägarens projekt i allmänhet. Men det räknas inte som anställningens arbete, och inget gör att hen brygger, städar eller gör varor åt verksamheten. Budet kommer bara när kunder lämnat kön. Fyndet gäller delvis.

**ekonomin-2-2** (delvis, märkbart)  
Kod: `src/sim/konkurrens.ts, dygnet-kroken och foretagBord.finare; src/sim/foretag.ts, utoka och foretagDygn`  
Dokumentet: Fliken Människan, Ekonomi och handel, Företagen, Kunderna och konkurrensen: "Det svagare tjänar mindre och sänker priset, höjer kvaliteten, byter verksamhet eller stänger."  
Fynd: Priset sänks per vara och rummet görs finare (mattan), och stangning.ts säljer eller stänger. En verksamhet tas aldrig bort eller byts ut: f.verk ändras bara av utoka, som lägger till. Varornas kvalitet höjs inte som svar på konkurrensen.  
Prövaren: I konkurrens.ts sänks eller höjs priset per vara, och foretagBord.finare gör rummet finare. stangning.ts säljer eller stänger. f.verk ändras bara av utoka, som lägger till: ingen kod tar bort eller byter en verksamhet. Ingen kod höjer heller varornas kvalitet som svar på att det går dåligt. Dokumentet nämner 'höjer kvaliteten, byter verksamhet'.

**ekonomin-2-3** (särfall, litet)  
Kod: `src/sim/foretag.ts, bastaStart och sortNamn`  
Dokumentet: Fliken Människan, Ekonomi och handel, Företagen, Verksamheterna: "En taverna är ingen egen sort, utan namnet på ett företag med servering och dryck, som rumstypernas kombinationer."  
Fynd: Kombinationen står hårdkodad: bastaStart prövar varje verksamhet för sig och bara paret ['servering', 'dryck'] tillsammans (kommentaren säger 'alla som delar rum'), och sortNamn ger 'Taverna' genom att nämna servering och dryck vid namn. Stall och djurhandel delar rumstypen fahus men prövas aldrig tillsammans vid en start. Inget register över kombinationerna, som för rumstyperna.  
Prövaren: Samma som ekonomin-5. bastaStart prövar varje verksamhet för sig och bara det hårdkodade paret servering och dryck, och sortNamn nämner dem vid namn. Det finns inget kombinationsregister som för rumstyperna. Stall och djurhandel kan bara läggas ihop senare med utoka, så verkan är liten.

**ekonomin-2-4** (delvis, märkbart)  
Kod: `src/sim/dagsarbete.ts, betala (anropas av lonDygn; lön och budgetdelar i src/sim/lon.ts)`  
Dokumentet: Fliken Människan, Ekonomi och handel, Lönen (steg 10.5.9): "Räcker inte silvret betalas hela saker som byn har över bufferten, det byn har mest över av först, också av den mat som ingen matdel i budgeten fått." Dagsarbetet: "Lönen är ett och samma system för byn, kyrkan och personerna."  
Fynd: Byn betalar resten bara med mat, i FOOD-listans ordning, så länge matens dygn räcker över matbufferten. Andra saker byn har över används inte, och ordningen är inte det byn har mest över av. Kyrkan betalar bara med silver: varken personens gren (a.av > 0) eller byns gren gäller för kyrkan, så resten stryks.  
Prövaren: Byns gren i betala betalar bara med mat i FOOD-ordningen, medan matdygnen ligger över bufferten. Det är inte det byn har mest över av, och inga andra saker används. För kyrkan är a.av < 0 och a.del saknas, så varken personens gren (a.av > 0) eller byns gren körs, och kyrkan betalar bara med silver. Kyrkans bud har dock formaga = silverAv som tak, så den anställer sällan för mer silver än den har. Skillnaden för kyrkan märks därför mest om silvret minskat under året. Huvudfyndet om byn står sig.

**ekonomin-2-5** (delvis, litet)  
Kod: `src/sim/kopbuffert.ts, kopval`  
Dokumentet: Fliken Människan, Ekonomi och handel, Köpa i stället för att samla (steg 14.1.15): "För bytet är det varorna man får för en timme att gå dit och handla, i affären, serveringen, på marknaden eller av en granne som har över, och priset vägs med vad silvret eller det man betalar med är värt för personen (Värdet)."  
Fynd: kopval prövar bara affären (erbjudandet för 'affar') och en granne som har över. Serveringen är en egen rad i valet (val.ts, 'servering') som vägs med hungern och inte med vad en timme samlande ger, och marknaden nås bara på fritiden (marknad.ts). Ingen av dem ingår i raden som vägs mot att samla.  
Prövaren: kopval prövar bara erbjudandet i affären och grannar som har över. Serveringen är en egen rad i val.ts (id 'servering'), som vägs med hungern (nodUnder) och inte mot vad en timme samlande ger. Marknaden nås bara på fritiden. Dokumentet räknar uttryckligen upp affären, serveringen, marknaden och grannen som det som vägs mot samlandet. Fyndet gäller delvis och är litet.

**ekonomin-2-6** (delvis, litet)  
Kod: `src/sim/foretag.ts, starta`  
Dokumentet: Fliken Människan, Ekonomi och handel, Företagen, Att starta: "Företaget får namn efter det det väntas sälja mest av, till exempel Hildulfs krukor."  
Fynd: Namnet efter varan ges bara när företaget har en enda verksamhet och den är affären (hylla). Andra företag (servering, dryck, nattlogi, stall, djurhandel) får verksamhetens sortnamn (sortNamn), till exempel 'Hildulfs servering' och inte namnet på maten de väntas sälja mest av.  
Prövaren: Samma som ekonomin-8. Bara en affär som startas ensam får namn efter varan (mest i starta), och andra får sortNamn. Dokumentet säger att företaget får namn efter det det väntas sälja mest av, men det säger också att servering och dryck heter taverna, så just det fallet stämmer med dokumentet. Gäller delvis och är litet.

**ekonomin-2-7** (särfall, litet)  
Kod: `src/sim/verksamheter.ts, VERK.baddar och villBadd; src/sim/foretag.ts, FORETAG.bordKunder och foretagBord.rum`  
Dokumentet: Fliken Människan, Ekonomi och handel, En vid varje disk, och inga tak (steg 15.1.154–15.1.155): "Antalet varubord, hur många gånger en gäst köper och hur mycket det väger att ställa fram har inga tak: borden följer vad ägaren har att sälja och rummets storlek, gästen köper så länge hen har silver, orkar bära och något lockar, och att ställa fram vägs som annat arbete."  
Fynd: Varubordet saknar tak, men nattlogiets bäddar har ett fast tak, VERK.baddar = 4 ('så många bäddar har ett nattlogi högst'), och serveringens bordsplatser FORETAG.bordKunder = 6 ('vill ett företag högst ha'). Båda är 'högst N' i stället för att följa efterfrågan (gästerna som är trötta, kunderna samtidigt) och rummets storlek. Dokumentet nämner bara varubordet vid namn, så det här är en fråga om samma princip.  
Prövaren: Koden har båda taken. villBadd kräver n < VERK.baddar (4), och foretagBord.rum tar Math.min(FORETAG.bordKunder (6), …), som biter redan vid ungefär 30 invånare med två verksamheter. Dokumentets mening om 'inga tak' nämner bara varubord, köp och att ställa fram, inte bäddar eller bordsplatser. Därför är det här principen (CLAUDE.md: 'högst N' om val är en varningsflagga, borden ska följa efterfrågan och rummets storlek) och inte en uttrycklig text. Det ska listas för Björn som en hård regel.

## Sorteringen

**ekonomin-1**: Kort gg18 på Frågor och val.

**ekonomin-2,ekonomin-2-4**: Steg 16.3.233.

**ekonomin-3**: Steg 16.3.234.

**ekonomin-4**: Steg 16.3.235.

**ekonomin-5,ekonomin-2-3**: Steg 16.3.236.

**ekonomin-6**: Steg 16.3.237.

**ekonomin-7**: Steg 16.3.238.

**ekonomin-8,ekonomin-2-6**: Dokumentet rättat. Fliken Människan, Ekonomi och handel, Företagen, Att starta: meningen 'Företaget får namn efter det det väntas sälja mest av, till exempel Hildulfs krukor.' blev 'En affär får namn efter varan den väntas sälja mest av, till exempel Hildulfs krukor. Andra företag heter efter sina verksamheter, till exempel Hildulfs servering eller Hildulfs taverna.' Steg 15.1.96 (v543) gav namnet efter varan bara till affären, och avsnittet säger själv att taverna är namnet på ett företag med servering och dryck. Att en servering som tar upp dryck inte byter namn till taverna tas med i steget för ekonomin-5.

**ekonomin-9,ekonomin-2-1**: Steg 16.3.239.

**ekonomin-10**: Steg 16.3.240.

**ekonomin-2-2**: Kort gg19 på Frågor och val.

**ekonomin-2-5**: Kort gg20 på Frågor och val.

**ekonomin-2-7**: Kort gg21 på Frågor och val.

