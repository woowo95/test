# Kulturen, sporten och framträdandena: 7 fynd som höll

Genomgångens Leta för delen kulturen: 38 påståenden prövades, 8 fynd, 7 höll mot prövaren. Sorteringen (dokumentet rättas, steg sist i 16.3 eller kort på Frågor och val) skrivs in här när den är gjord.

**kulturen-1** (stämmer inte, märkbart)  
Kod: `src/sim/framtradande.ts, framVikt (och raden framtradande i FRITID i src/sim/val.ts)`  
Dokumentet: Samhället, Kultur, sport och konst, Framträdandet som händelse: "Den är ett tal per tid: FRAM.viljaTim (0,1 per timme) gånger kvaliteten, gånger tiden sedan personen senast prövade, räknat tidigast från klockan 18 samma kväll."  
Fynd: FRAM.viljaTim finns inte. framVikt ger en vikt i kvällens dragning i FRITID: FRAM.vilja (0,05) × framKval (× FEST.lust på festdagen). Det finns ingen tid sedan senaste försöket och inget tal per timme, så lusten beror på hur ofta fritidsvalet görs och inte på tiden.  
Prövaren: Dokumentet (Samhället, Framträdandet som händelse, Kallelsen 10.7.9) säger att viljan är ett tal per tid: FRAM.viljaTim (0,1 per timme) gånger kvaliteten gånger tiden sedan personen senast prövade. I koden finns inget viljaTim, ingen tid sedan senaste försöket och inget fält som sparar det. framVikt i src/sim/framtradande.ts returnerar FRAM.vilja (0,05) × framKval × (FEST.lust på festdagen). Det används som vikt för raden framtradande i kvällens dragning i FRITID (val.ts). Dragningen görs varje gång en kvällssyssla tar slut, så hur ofta någon uppträder beror på hur långa de andra kvällssysslorna är och inte på tiden. Steg 13.8.8 flyttade framträdandet in i FRITID, men texten i avsnittet beskriver fortfarande talet per tid.

**kulturen-2** (stämmer inte, litet)  
Kod: `src/sim/sport.ts, horRopet och sportVikt (balanstalen SPORT)`  
Dokumentet: Samhället, Kultur, sport och konst, Matchen som händelse: "De vuxna upp till SPORT.alderTill inom hörhåll (SPORT.nara 20 rutor från hen) som är vakna, kan gå, …"  
Fynd: SPORT.alderTill finns inte bland balanstalen. horRopet och sportVikt kräver bara ALDER.vuxen. Kommentaren i sportVikt säger uttryckligen "ingen åldersgräns uppåt: kroppen (styrkan och smidigheten) avgör (fynd 557)". Dokumentet (och kodkartan överst i sport.ts) beskriver alltså en övre åldersgräns som tagits bort.  
Prövaren: Avsnittet Matchen som händelse (Samlingen) säger fortfarande ”De vuxna upp till SPORT.alderTill”. I koden kräver horRopet och sportVikt bara ALDER.vuxen, och kommentaren säger ”ingen åldersgräns uppåt … (fynd 557)”. Det byggda steget 12.1.84 i Färdplanen säger själv att SPORT.alderTill ska tas bort och att texten ska rättas, men texten i avsnittet står kvar. Det är alltså dokumentet som är inaktuellt, inte koden. Kodkartan överst i sport.ts (rad 11) nämner också fortfarande SPORT.alderTill.

**kulturen-3** (stämmer inte, litet)  
Kod: `src/sim/sport.ts, sportFonster; src/sim/val.ts, raden sport i nivå 3 (tillPoang); src/sim/tid.ts, fonsterVikt`  
Dokumentet: Samhället, Kultur, sport och konst, Matchen som händelse: "De som vill avbryter det de gör och står i matchens lista, och raden sport på nivån Tillfälle (efter vargjakten, utan brådska) för dem dit."  
Fynd: Raden sport räknas som alla andra Tillfällen med tillPoang(VAL.tillSport, sportFonster). sportFonster ger ett fönster från ropet till ropet + SPORT.vanta, och fonsterVikt låter poängen stiga från 1 till 2 gånger det som står på spel när fönstret närmar sig slutet. Brådskan stiger alltså under väntan, precis som hos lyssnaren och handlaren.  
Prövaren: Koden gör det fyndet säger. Raden sport i val.ts använder tillPoang(c, VAL.tillSport, sportFonster), sportFonster ger fönstret från m.start till m.start + SPORT.vanta, och fonsterVikt i tid.ts låter poängen stiga från 1 till 2 gånger spel. Brådskan stiger alltså, medan avsnittet säger ”utan brådska”. Det byggda steget 16.3.86 i Färdplanen säger dock uttryckligen att sport och de andra Tillfällena ska vägas efter hur nära fönstret stänger. Koden följer alltså det senare steget, och det är meningen i avsnittet Matchen som händelse som är inaktuell.

**kulturen-4** (särfall, litet)  
Kod: `src/sim/framtradande.ts, gruppVal, instrumentFor och kan`  
Dokumentet: Samhället, Kultur, sport och konst, Framträdandet som händelse: "Ett instrument spelas av en person: i musik behöver varje medspelare ett eget ledigt instrument vid scenen, och i sång spelar en medspelare ett ledigt instrument eller sjunger med." (och "Registret FRAMTRADANDEN säger det största antalet på scenen")  
Fynd: Reglerna för formerna står inte i registret utan som villkor med formernas namn: gruppVal bryter med `d.id === 'musik' && !k`, instrumentFor kräver ett instrument man kan sjunga till bara med `d.id !== 'sang'`, och kan och framVal kräver ett ämne med `d.id !== 'forelasning'`. En rad i FramDef (t.ex. att medspelare måste ha eget instrument, att formen sjungs, att formen kräver ett ämne) skulle kunna säga det, så att en ny form bara blir en rad.  
Prövaren: I framtradande.ts styrs formernas regler av deras namn och inte av fält i FramDef. instrumentFor har d.id !== 'sang' (rad 345), kan har d.id !== 'forelasning' || !!lar (rad 351), gruppVal har d.id === 'musik' && !k (rad 412), och framVal har d.id === 'forelasning' för ämnet (rad 379 och 386). FramDef har instrument, grupp och min men inget fält för att formen sjungs, att varje medspelare måste ha ett eget instrument eller att formen kräver ett ämne. En ny form kan därför inte bli bara en rad i registret, vilket strider mot registerprincipen. Det påverkar inte spelet i dag.

**kulturen-5** (delvis, litet)  
Kod: `src/sim/framtradande.ts, FRAMTRADANDEN och kan`  
Dokumentet: Samhället, Kultur, sport och konst, Scenen: "Instrumenten ställs på den, och utan instrument blir det bara teater, tal eller föreläsningar."  
Fynd: Kvädet saknar både instrument och färdighetskrav och går alltid att framföra utan instrument. Kodens kommentar kallar det den enklaste formen, som finns från början. Utan instrument blir det alltså kväde, tal, föreläsning eller teater. Meningen i dokumentet utelämnar kvädet.  
Prövaren: I FRAMTRADANDEN har kväde inget instrument och inget min, och kan släpper alltid igenom det. Kodens kommentar säger att kvädet är den enklaste formen och finns från början. Utan instrument blir det alltså kväde, tal, föreläsning eller teater. Meningen i avsnittet Scenen (”utan instrument blir det bara teater, tal eller föreläsningar”) utelämnar kvädet, men samma avsnitt nämner kvädet på andra ställen (kväde görs bara ensam, glädjen 0,6). Det är bara en ofullständig mening i dokumentet och betyder inget i spelet.

**kulturen-2-1** (stämmer inte, litet)  
Kod: `src/sim/sport.ts: horRopet, sportVikt och balanstalen SPORT`  
Dokumentet: Fliken Samhället, Kultur, sport och konst, Matchen som händelse (Samlingen, 10.7.12): "De vuxna upp till SPORT.alderTill inom hörhåll (SPORT.nara 20 rutor från hen) som är vakna, kan gå, inte strider, inte gör något som inte ens ett larm avbryter och inte hindras av ett bud eller en rädsla avgör en gång om de vill"  
Fynd: SPORT.alderTill finns inte. horRopet och sportVikt kräver bara att personen är vuxen (ALDER.vuxen). I sportVikt står det uttryckligen att det inte finns någon övre åldersgräns och att kroppen (styrka och smidighet) avgör (fynd 557). Det är bara kodkartan överst i sport.ts som fortfarande nämner SPORT.alderTill.  
Prövaren: Samma fynd som kulturen-2. Avsnittet säger ”De vuxna upp till SPORT.alderTill”, medan horRopet och sportVikt bara kräver ALDER.vuxen och kommentaren säger att det inte finns någon gräns uppåt (fynd 557). Steg 12.1.84 tog bort gränsen och sa att texten skulle rättas, så det är dokumentet (och kodkartan i sport.ts rad 11) som är inaktuellt.

**kulturen-2-3** (delvis, litet)  
Kod: `src/sim/bildsten.ts: registret BILDMOTIV och bildHandelser`  
Dokumentet: Fliken Samhället, Kultur, sport och konst, Bildstenens motiv (steg 13.9.15 och 13.9.16): "det heliga (en syn, en bön i nöd som fick svar, en högtid, trons grundande och gudarna själva), [...] och byns egna händelser (grundandet, en svält eller en brand som byn klarade). Varje sorts händelse är en rad i registret BILDMOTIV med sin vikt och sina motiv."  
Fynd: Raden helig har upplevelserna bonHjalpte, tecken och syn samt trons gudar (gud: true), men ingen händelse eller upplevelse för en högtid. Raden byn har slackte, forutseende, hardVinter, svalt, brand, oversvamning och tornado, men inget om byns grundande. Det finns heller ingen sådan upplevelse i UPPLEVELSER som skulle kunna kopplas in. En bildsten om en högtid eller om grundandet kan alltså aldrig resas.  
Prövaren: BILDMOTIV i bildsten.ts har raden helig med bonHjalpte, tecken och syn, och trons gudar läggs till via gudarOf (för grundaren som egen händelse, vilket delvis täcker trons grundande). Raden byn har slackte, forutseende, hardVinter, svalt, brand, oversvamning och tornado. Det finns ingen rad för en högtid och ingen för byns grundande, och i UPPLEVELSER (uppvaxt.ts) finns ingen upplevelse för någon av dem. Den närmaste är fester, som inte är kopplad till BILDMOTIV. Dokumentet nämner uttryckligen ”en högtid” och ”grundandet” bland motiven, så sådana bildstenar kan aldrig resas. Fyndet håller delvis: trons grundande täcks till en del av gudarna.


## Sorteringen

**kulturen-1**: Dokumentet rättat. Steg 13.8.8 (v536, avbockat) gjorde framträdandet till en rad i FRITID, och koden hänvisar till det steget. Jag rättade Samhället, Kultur, sport och konst, Framträdandet som händelse (Kallelsen). Där står nu att viljan att uppträda är raden framträdande i kvällens dragning i registret FRITID, klockan 18 till 23 och högst ett framträdande per kväll. Vikten är FRAM.vilja (0,05) gånger kvaliteten, och på festdagen gånger FEST.lust. FRAM.viljaTim och tiden sedan förra försöket är borttagna ur texten. Dragningen görs bara när personen väljer fritid, inte varje slag, så den beror inte på slagets längd.

**kulturen-2, kulturen-2-1**: Dokumentet rättat. Steg 12.1.84 (avbockat) tog bort SPORT.alderTill och lät kroppen avgöra (fynd 557). Jag rättade Samhället, Kultur, sport och konst, Matchen som händelse (Samlingen). "De vuxna upp till SPORT.alderTill inom hörhåll" blev "De vuxna inom hörhåll", och efter formeln står nu "Det finns ingen åldersgräns uppåt: styrkan och smidigheten avgör." Kodkartan överst i src/sim/sport.ts nämner fortfarande SPORT.alderTill. Den är bara en kommentar, och jag har inte ändrat den eftersom ingen kod fick ändras.

**kulturen-3**: Dokumentet rättat. Steg 16.3.86 (avbockat) gör att alla Tillfällen vägs efter det som står på spel och hur nära fönstret är att stänga, och koden hänvisar till det steget i sportFonster. Jag rättade Samhället, Kultur, sport och konst, Matchen som händelse (Samlingen). "(efter vargjakten, utan brådska)" är borta. Där står nu att raden sport, som de andra Tillfällena, vägs efter det som står på spel (att matchen blir av) och att brådskan stiger under väntan som hos handlaren.

**kulturen-4**: Steg 16.3.264.

**kulturen-5**: Dokumentet rättat. Andra ställen i samma avsnitt nämner redan kvädet som en form utan instrument (gruppen och glädjen, steg 10.7.10, v528). Kvädet har funnits sedan steg 4.3.2. Jag rättade Samhället, Kultur, sport och konst, Scenen: "utan instrument blir det bara teater, tal eller föreläsningar" blev "utan instrument blir det bara kväde, tal, föreläsning eller teater".

**kulturen-2-3**: Steg 16.3.265.

