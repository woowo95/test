# Bestarna och jakten på rovdjur: 10 fynd som höll

Genomgångens Leta för delen bestar: 32 påståenden prövades, 13 fynd, 10 höll mot prövaren. Sorteringen står sist i filen.

**bestar-1-1** (delvis, märkbart)  
Kod: `src/sim/strid.ts flyTid och stegningen (rad ~1376–1378), src/sim/kampar.ts KAMPAR.varg, src/sim/varg.ts vargStrid`  
Dokumentet: Fliken Människan, Vargen (v158): "Flocken flyr när ledarvargen faller eller hälften inte står kvar, och en svårt skadad varg flyr efter i snitt 5 minuter (Djuren i striden)."  
Fynd: Djuren flyr bara efter flyTid (KAMPAR.varg.fly: hel 20 min, skadad 5 min). När hälften inte står kvar halveras tiden (STRID.flockHalv), men flocken flyr inte direkt. Ledarvargen påverkar inte flykten alls: vargStrid sätter k.ledare = 'fram', men det enda som händer när den faller är att modNu sjunker för sidan, och för djur används inte modNu när de ska fly (mod = fl ? 1 : …). Samma sak gäller modet som vargStrid räknar ur hunger, flockens storlek och vargens drag. Kommentaren överst i varg.ts ("flocken flyr när en varg är svårt skadad eller ledaren faller (STRID.flock)") är också inaktuell.  
Prövaren: Stämmer. I strid.ts rad 1376–1378 flyr ett djur med en fly-rad bara genom flyTid (mod = fl ? 1 : …, modNu används inte). flyTid halverar tiden när hälften av flocken inte står kvar (STRID.flockHalv) men ger ingen direkt flykt. vargStrid (varg.ts rad 679) sätter k.ledare = 'fram' på ledarvargen, men det enda som händer när den faller är att modNu sjunker (MODGIVARE.ledare), och det läses inte för djur. Modet ur hunger och drag (rad 678) går in i k.st.mod/modNu och påverkar alltså inte flykten. Avsnittet Djuren i striden ('flyr den på halva tiden') stämmer med koden, men stycket Vargen säger 'Flocken flyr när ledarvargen faller eller hälften inte står kvar' och stämmer inte. Kommentarerna i varg.ts rad 59 och 68–69 är också gamla.

**bestar-1-2** (stämmer inte, litet)  
Kod: `src/sim/recept.ts RECEPT.tradorr (RT.tradorrVirke, RT.tradorrRep) och src/sim/teknik.ts tekniken tradorr`  
Dokumentet: Fliken Människan, Trädörren och vargen (v167, steg 3.7.21): "en ny dörr av trä i DORRAR (byggnad.ts), med tekniken Trädörr efter timmerväggen och repet, av 4 ved och 1 rep och 20 minuters arbete."  
Fynd: Receptet är { plankor: 2, rep: 1 } och 20 minuter (virket ändrades i steg 4.5.5.2). Det går alltså inte åt någon ved. Tekniken kräver dessutom klyvplats utöver timmervägg och rep.  
Prövaren: Stämmer. RECEPT.tradorr = { plankor: RT.tradorrVirke (2), rep: RT.tradorrRep (1) }, min 20 (recept.ts rad 57–58 och 254). Tekniken tradorr kräver ['timmervagg', 'rep', 'klyvplats'] (teknik.ts rad 168). Stycket Trädörren och vargen säger '4 ved och 1 rep' och nämner bara timmerväggen och repet.

**bestar-1-3** (delvis, litet)  
Kod: `src/sim/rovdjursjakt.ts jaktKallare och src/sim/varg.ts jaktBeslut`  
Dokumentet: Fliken Människan, Vargen (v158): "I dagsljus kallar ledaren eller den modigaste till vargjakt; vilka som följer beror på mod, tycke, seden om strid och matbristen."  
Fynd: Koden följer det senare stycket (steg 3.10.20). Först kallar den som såg flocken (f.sag) om hen vågar, och bara annars ledaren eller den modigaste. Vilka som följer beror också på gehöret för den som kallar (anseende, karisma, vargdödare och ledare). Stycket Vargen säger alltså emot både koden och avsnittet Vem som kallar till vargjakt.  
Prövaren: Stämmer. jaktKallare (rovdjursjakt.ts rad 17–20) väljer först den som såg flocken (sag) om hen vågar, annars ledaren och sist den modigaste. varg.ts rad 608 skickar f.sag, och kommentaren rad 56/63–66 nämner gehöret (anseende, karisma, vargdödare, ledare). Stycket Vargen säger bara 'ledaren eller den modigaste' och nämner inte gehöret. Det är en gammal sammanfattning som säger emot det senare avsnittet.

**bestar-1-5** (delvis, litet)  
Kod: `src/sim/djur.ts dragOf och src/sim/varg.ts (Vargflock.hunger)`  
Dokumentet: Fliken Människan, Vargen (v158): "Varje varg har ålder, styrka, mod och hunger."  
Fynd: dragOf ger varje varg ålder, styrka, snabbhet, tålighet och mod. Hungern finns bara som ett tal för hela flocken (f.hunger), och det är det talet som växer, sjunker och styr anfall, stöld och strid.  
Prövaren: Stämmer. dragOf (djur.ts rad 712–716) ger alder, styrka, snabbhet, talighet, mod och tamhet men ingen hunger. Hungern är f.hunger på Vargflock (varg.ts rad 251, 272, 446 och 772) och delas av hela flocken. Stycket Vargen säger 'Varje varg har ålder, styrka, mod och hunger'. Skillnaden är liten i spelet, för hungern styr hela flockens anfall, stöld och strid.

**bestar-2-1** (saknas, märkbart)  
Kod: `src/sim/roller.ts LARMHOT (rader fylls bara av varg.ts LARMHOT.varg och rovare.ts LARMHOT.rovare); src/sim/bjorn.ts bjornSteg (larma(s, 'bjorn', …))`  
Dokumentet: Människan, Viltet, björnen och rövarna, Vargflocken vid byn (steg 9.2.121–9.2.122): "Handlingen att gömma sig heter efter hotet: Gömmer sig för vargarna, för rövarna eller för björnen."  
Fynd: LARMHOT har bara raderna varg och rovare. Larmet om björnen (larma 'bjorn' i bjornSteg och från vakthunden) sparar bara p.larm.bjorn och en orostanke. Ingen kod läser det larmet för att välja en roll eller gömma sig, så ingen gömmer sig för björnen.  
Prövaren: Stämmer. LARMHOT fylls bara av varg.ts rad 310 (varg) och rovare.ts rad 619 (rovare). rollVid och handlingen gomma med hot anropas bara för 'varg' och 'rovare' (varg.ts rad 350, 356, 367 och 607, rovare.ts rad 625–641). bjornSteg anropar bara larma(s, 'bjorn', …) (bjorn.ts rad 102 och 114). Ingen kod väljer en roll eller gömmer sig på björnlarmet. Stycket Vargflocken vid byn säger 'Gömmer sig för … björnen'.

**bestar-2-2** (saknas, märkbart)  
Kod: `src/sim/djurflykt.ts DJURFAROR och tamFaraSteg`  
Dokumentet: Bygga, odla och äta, Djurens egenskaper (steg 10.10.29): "Modet är om djuret står kvar eller flyr för en fara (vargen, de uppretade bina, elden, tornadon)"  
Fynd: Registret DJURFAROR har bara tre rader: uppretade bin, elden och vargarna. Tornadon finns inte med, och tornado.ts låter inte heller djuren fly. Tamdjuren dör eller överlever bara efter vilken zon de står i.  
Prövaren: Stämmer. DJURFAROR (djurflykt.ts rad 27–31) har bara uppretade bin, elden och vargarna. tornado.ts rad 295–298 dödar tamdjur efter zon och chans (TORNADO.djurNara) och flyttar dem inte. Djurens egenskaper (steg 10.10.29) räknar upp tornadon bland farorna djuret flyr för.

**bestar-2-3** (stämmer inte, litet)  
Kod: `src/sim/djurflykt.ts DJURFAROR (raden 'elden': brinnande(s)) och tamFaraSteg`  
Dokumentet: Bygga, odla och äta, Djuren i motgångarna (steg 10.10.10): "I eldsvådan dör ett tamdjur som står på en ruta som brinner, med takten BRAND.djurDor (1 per timme, räknat per tid). Djuren flyr inte elden."  
Fynd: DJURFAROR har raden 'elden' med de brinnande rutorna (brinnande i brand.ts), så tamdjuren flyr från eldsvådan efter sitt mod. Dokumentet säger också emot sig självt: Djurens egenskaper säger att djuren flyr för elden.  
Prövaren: Stämmer. DJURFAROR har raden 'elden' med brinnande(s) (djurflykt.ts rad 29), så tamFaraSteg låter tamdjuren fly från brinnande rutor. Djuren i motgångarna (steg 10.10.10) säger 'Djuren flyr inte elden', och Djurens egenskaper (steg 10.10.29) i samma flik säger att modet avgör om djuret flyr för elden. Det äldre stycket är inaktuellt.

**bestar-2-4** (delvis, litet)  
Kod: `src/sim/djurflykt.ts tamFaraSteg`  
Dokumentet: Bygga, odla och äta, Djurens egenskaper (steg 10.10.29): "Ett dragdjur som flyr lämnar släden stående med lasset, och den som körde hämtar djuret med repet."  
Fynd: Släden släpps (g.djur = undefined) och kusken avbryts (avbryt). Ingen hämtar djuret med repet: enligt kommentaren i filen går djuret själv tillbaka till sin hage, som efter en tur, och det finns ingen handling för att hämta det.  
Prövaren: Stämmer. tamFaraSteg sätter g.djur = undefined och anropar avbryt på kusken (djurflykt.ts rad 44–50), och djuret går själv tillbaka till hagen via stepBete (kommentaren rad 5, fordon.ts rad 109). Vallningen (vallaVal i hage.ts) hämtar bara djur utan hage eller från en hage som lämnas, alltså inte ett dragdjur som har en hage. Ingen hämtar djuret med repet, varken kusken eller någon annan.

**bestar-2-5** (stämmer inte, litet)  
Kod: `src/sim/recept.ts RECEPT.tradorr (RT.tradorrVirke, RT.tradorrRep); src/sim/byggnad.ts DORRAR.tradorr`  
Dokumentet: Människan, Trädörren och vargen (v167, steg 3.7.21): "en ny dörr av trä i DORRAR (byggnad.ts), med tekniken Trädörr efter timmerväggen och repet, av 4 ved och 1 rep och 20 minuters arbete."  
Fynd: Receptet är 2 plankor (RT.tradorrVirke: 2, sedan steg 4.5.5.2) och 1 rep. Ved ingår inte. De 20 minuterna stämmer.  
Prövaren: Stämmer. Det är samma fynd som bestar-1-2: RECEPT.tradorr är { plankor: 2, rep: 1 }, 20 minuter (recept.ts rad 57–58 och 254), och DORRAR.tradorr tar RECEPT.tradorr.av (byggnad.ts rad 89). Dokumentet säger 4 ved.

**bestar-2-6** (stämmer inte, litet)  
Kod: `src/sim/strid.ts VAPEN.bjornram och träffen (rad 970, STRID.bjornBett)`  
Dokumentet: Människan, Viltet, björnen och rövarna, Björnen: "Björnens ramar ger i dag skärsår, för de räknas som hugg; med steg 9.5.13 ger de klösmärken (slaget riv) och dess käftar bett, som vargens käftar redan ger."  
Fynd: Det är redan byggt. bjornram har slag: 'riv', och vart tredje slag (STRID.bjornBett) blir ett bett. Ramarna ger inga skärsår längre, så texten om hur det är "i dag" är gammal.  
Prövaren: Stämmer. VAPEN.bjornram har slag: 'riv' (strid.ts rad 270), och vart STRID.bjornBett (3) träff blir ett bett (rad 106 och 970). Steg 9.5.13 är avbockat (v522). Stycket Björnen säger fortfarande att ramarna 'i dag' ger skärsår och att steg 9.5.13 ska ändra det, så texten är gammal.

## Sorteringen

**bestar-1-1**: Dokumentet rättat. Fliken Människan, Viltet, björnen och rövarna, stycket Vargen (v158): meningen om att flocken flyr när ledarvargen faller är omskriven efter Djuren i striden, som redan är omskrivet (steg B.11 och B.25, B.25 i commit 523b7cec). Den lyder nu: "En varg flyr efter i snitt 20 minuter när den är hel och 5 minuter när den är svårt skadad, och flocken flyr på halva tiden när hälften inte står kvar (Djuren i striden)." Kodens kommentar överst i src/sim/varg.ts ("ledaren faller (STRID.flock)") är också gammal, men ingen kod är ändrad. Observera också att B.25 inte är avbockad i Färdplanen, fast koden är byggd.

**bestar-1-2,bestar-2-5**: Dokumentet rättat. Fliken Människan, stycket Trädörren och vargen (steg 3.7.21): steg 10.2.90 (v527) bytte virke och ved mot plankor och lade klyvplatsen till teknikens krav. Texten lyder nu: "med tekniken Trädörr efter timmerväggen, repet och klyvplatsen, av 2 plankor och 1 rep och 20 minuters arbete."

**bestar-1-3**: Dokumentet rättat. Fliken Människan, stycket Vargen (v158): steg 3.10.20 (v202) och stycket Vem som kallar till vargjakt säger hur det är. Meningen lyder nu: "I dagsljus kallar den som såg flocken till vargjakt om hen vågar, annars ledaren eller den modigaste; vilka som följer beror på mod, tycke, seden om strid, matbristen och gehöret för den som kallar (Vem som kallar till vargjakt)."

**bestar-1-5**: Dokumentet rättat. Fliken Människan, stycket Vargen (v158): steg 10.10.29 (v529) gav alla djur samma fem egenskaper (stycket Djurens egenskaper). Meningen lyder nu: "Varje varg har ålder, styrka, snabbhet, tålighet och mod (Djurens egenskaper i fliken Bygga, odla och äta), och hungern räknas för hela flocken."

**bestar-2-6**: Dokumentet rättat. Fliken Människan, stycket Björnen: steg 9.5.13 är byggt (v522). Meningen lyder nu: "Björnens ramar ger klösmärken (slaget riv), och vart tredje slag är ett bett med käftarna, som vargens käftar ger."

**bestar-2-3**: Dokumentet rättat. Fliken Bygga, odla och äta, stycket Djuren i motgångarna (steg 10.10.10): steg 10.10.29 är byggt efter 10.10.10 i samma version (v529), och kodens kommentar i src/sim/djurflykt.ts nämner det. Steget gav djuren flykt för faror, och elden är en av dem enligt Djurens egenskaper. Meningen "Djuren flyr inte elden." lyder nu: "Djuren flyr för elden efter sitt mod (Djurens egenskaper), och det som inte hinner undan dör."

**bestar-2-1**: Steg 16.3.191.

**bestar-2-2**: Steg 16.3.192.

**bestar-2-4**: Steg 16.3.193.

