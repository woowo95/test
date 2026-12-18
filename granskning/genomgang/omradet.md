# Kartan och byns område: 12 fynd som höll

Genomgångens Leta för delen omradet: 31 påståenden prövades, 12 fynd, 12 höll mot prövaren. Sorteringen (dokumentet rättas, steg sist i 16.3 eller kort på Frågor och val) skrivs in här när den är gjord.

**omradet-1** (delvis, litet)  
Kod: `src/sim/omrade.ts, OMRADE_DELAR (raderna eld och station) och nyckelAv`  
Dokumentet: Världen, Byns område (Området): "Byns område är det som alla byggnader, möbler, stationer, lagerplatser, förrådshus och eldar tillsammans omsluter, plus 2 rutor runt om."  
Fynd: Raden eld ger bara rektangeln för eldPlats(s), alltså den första lägerelden. Raden station tar bara stationerOf(s). En brasa är en station bara medan den byggs. När den är klar flyttas den till s.eldar (brasor.ts) och stationen försvinner. Lägereldarna i s.eldar räknas därför aldrig till området, och de finns inte heller med i cachenyckeln nyckelAv.  
Prövaren: Stämmer. OMRADE_DELAR.eld ger bara eldPlats(s), som är s.fire.at eller kartans eldplats (karta.ts:52), och ingen rad läser s.eldar. nyEld (brasor.ts:62–70) tar bort brasan ur s.stationer och lägger den i s.eldar, så raden station ser den inte längre. nyckelAv läser inte heller s.eldar. Byn ser ändå rätt ut i de flesta fall, eftersom byggV räknas upp i nyEld och antalet stationer ändras, så området räknas om. Det nya området saknar bara den färdiga lägerelden. Ofta ligger den ändå innanför, nära husen där folk sover.

**omradet-2** (delvis, litet)  
Kod: `src/sim/omrade.ts, OMRADE_DELAR (raderna station och lager, utkantStn)`  
Dokumentet: Världen, Byns område (Området): "Latrinen, slaktbänken och fälten räknas inte."  
Fynd: Koden räknar bort varje station som har utkant i STATIONER, inte bara latrinen och slaktbänken. Det gäller också komposten, bikupan, utedasset, bågmålet, kolmilan och blästerugnen. Dessutom räknas utlagret (z.slag 'utlager') och lagerrutor som hör till en station i utkanten bort. Koden går via registret, så det är dokumentets lista som är för kort.  
Prövaren: Stämmer. Raden station tar bort varje station som har utkant: slaktbänk, kompost, bikupa, latrin, utedass, bågmålet (stationer.ts:442), kolmila och blästerugn. Raden lager tar bort utlagret och lagerrutor som hör till en station i utkanten (utkantStn). Andra avsnitt säger att flera av dem står 'i byns utkant', bikupan till exempel, så koden följer tanken med utkanten. Meningen i Byns område nämner ändå bara latrinen, slaktbänken och fälten. Det är dokumentets lista som är för kort, inte koden som är fel.

**omradet-3** (delvis, litet)  
Kod: `src/sim/omrade.ts, OMRADE_DELAR (raderna eld, lager och station); src/sim/karta.ts/kartrecept.ts skapaKarta (stock); src/sim/varld.ts stallVagn`  
Dokumentet: Världen, Byns område (Området): "Elden räknas som en byggnad, så att byn första dygnet (första året i spelet) är elden och kanten runt den."  
Fynd: Redan från start finns den första lagerplatsen (2×2 rutor, helst 4 rutor öster och 1 norr om elden, ur kartans stock i lager.ts). Grundarnas trasiga vagn står som stationen 'vagn' på den. Båda räknas med i området, så byn första dygnet är det höljet som elden och lagerplatsen tillsammans spänner upp, plus kanten. Den är inte bara elden med kanten runt.  
Prövaren: Stämmer. zonesOf (lager.ts:159–162) skapar från början en lagerplats på 2×2 rutor vid kartans stock, som ligger ungefär 4 rutor öster och 1 norr om elden (kartrecept.ts:101–105). stallVagn (varld.ts:47–52) ställer vagnen, en station utan utkant, på den. Både raden lager och raden station räknar in dem, så höljet första dygnet (första året i spelet) spänns upp av elden och lagerplatsen, plus kanten. Meningen 'byn första dygnet är elden och kanten runt den' stämmer alltså inte med koden.

**omradet-4** (stämmer inte, litet)  
Kod: `src/sim/stationer.ts, STATIONER (utkant.tradFri) och platssökningen för stationer i utkanten (rad ~933: u.tradFri)`  
Dokumentet: Världen, Byns område (Platsen och träden): "En lagerplats undviker träd lite, och bland stationerna undviker bara latrinen dem."  
Fynd: Flaggan tradFri, som gör att platssökningen hoppar över rutor med vuxna träd, är satt på fem stationer: komposten, latrinen, utedasset, kolmilan och blästerugnen.  
Prövaren: Stämmer. utkant.tradFri är satt på kompost (stationer.ts:359), latrin (376), utedass (383), kolmila (513) och blästerugn (520). sokUtkant (rad 933) hoppar över rutor med vuxna träd när u.tradFri är satt. Kommentaren vid gränssnittet (rad 159) säger 'bara latrinen, steg 8.1.14', liksom dokumentet, men registret har fem stationer.

**omradet-5** (särfall, litet)  
Kod: `src/sim/placering.ts, byRutor`  
Dokumentet: Färdplan, steg 11.2.13: "Byarna placeras: byplatserna väljs efter mark och sötvatten med en täthet som är ett balanstal, och huvudbyn läggs på en ledig plats med samma regler." (Världen, Berg och grottor: platserna är "en rad i LANDMARKEN")  
Fynd: byRutor namnger marksorterna direkt: if (m !== 'slatt' && m !== 'skog') continue. Den läser inte LANDMARKEN.by.mark, där samma två sorter redan står. Om byns rad i registret ändras, följer byplatserna inte med. byflytt.ts (nya byar) använder samma byRutor.  
Prövaren: Stämmer som ett särfall, men det gör ingen skillnad i spelet nu. byRutor (placering.ts:33) skriver 'slatt' och 'skog' direkt, fast dess egen kommentar säger att den följer byns rad i LANDMARKEN (landmarken.ts:39, samma två sorter). Grannbyar och byflytt använder samma funktion. laggPlats och hinder (landmarken.ts:108–118) prövar ändå d.mark ur registret. Tas en sort bort ur raden följer placeringen alltså med, men läggs en sort till blir den aldrig en byplats. Rövarlägret i byflytt.ts läser registret, så de två skiljer sig.

**omradet-2-1** (stämmer inte, märkbart)  
Kod: `src/sim/steg.ts narmastTand; src/sim/val.ts walkSpot och platsvalet runt rad 420; src/sim/fynd.ts FYND.bolmort.bas; src/sim/torv.ts torvTakt (bynsMitt i omrade.ts)`  
Dokumentet: Världen, Byns område (Frågorna): "Alla system frågar området. Inget räknas från elden eller byns mitt, utom det som är elden själv: värmen, ljuset, att sitta vid den och att lägga på ved."  
Fynd: Flera system räknar avstånd från byns mitt eller från elden. narmastTand gör varje ruta dyrare ju längre den ligger från bynsMitt (RUNDA.tandHem), och walkSpot och arbetsplatserna slumpar sina punkter runt bynsMitt. Bolmörten växer bara inom FANGST.bolmortR från eldPlats, och torvTakt räknar gångvägen från eldPlats. Totalt anropas bynsMitt på ett 40-tal ställen utanför omrade.ts.  
Prövaren: Stämmer till största delen. narmastTand (steg.ts:1786) gör en ruta dyrare ju längre från bynsMitt den ligger (RUNDA.tandHem). walkSpot (val.ts:482–489) slumpar promenadens mål i en radie runt bynsMitt. FYND.bolmort.bas (fynd.ts:307) kräver att rutan ligger inom FANGST.bolmortR från eldPlats. torvTakt (torv.ts:52) räknar gångvägen från eldPlats. Dokumentet säger 'Inget räknas från elden eller byns mitt, utom det som är elden själv'. Det kan diskuteras om tändmaterialet hör till 'att lägga på ved', men bolmörten, torven och promenaden gör det inte. Det finns två förbehåll. Vid val.ts:420 är mitten bara mitten för sökrutan, och avståndet räknas med utanforByn. Många av de 39 anropen utanför omrade.ts ger bara en riktning eller en startpunkt (tornadon, fältets riktning, kameran), som omrade.ts själv tillåter.

**omradet-2-2** (saknas, märkbart)  
Kod: `src/sim/strak.ts straken`  
Dokumentet: Världen, Byns område (Gångstråken): "Ett lager i området: rutan utanför varje dörr, den kortaste vägen (en ruta bred) från varje dörr till elden, lagren, vattnet och torget (inte till latrinen, steg 9.2.99), helst i mellanrummen mellan husen, och stigarna i och nära byn där folk faktiskt går."  
Fynd: Stråken består bara av vägarna från dörrarna till de fyra målen i MAL. Det finns ingen koppling till de trampade stigarna (marken med låg täckning) och ingenting annat som lägger rutor i ruta. En stig som folk använder ofta blir alltså aldrig ett stråk, och hus, stationer och fält får ställas på den.  
Prövaren: Stämmer. straken (strak.ts:137–149) fyller ruta bara med vägarna i vagarFran från dörrarna till de fyra målen i MAL ('eld', 'lager', 'vatten', 'torg'). Inget läser den trampade marken eller stigarna, och ingenting annat skriver i ruta. Kodens egen kommentar nämner inte heller stigarna. Ledet 'stigarna i och nära byn där folk faktiskt går' saknas alltså, och paStrak hindrar inget bygge på en trampad stig.

**omradet-2-3** (delvis, märkbart)  
Kod: `src/sim/skog.ts skaGravas/stubbHinder, rojSpot`  
Dokumentet: Världen, Byns område (Gångstråken): "Det som står i vägen tas bort som ett behov i projekten (träd fälls, stubbar grävs bort, buskar, plantor och ungträd röjs), först framför dörrarna."  
Fynd: skaGravas tar bara med stubbar som står under ett bygge, på ett fält som ska röjas eller på en lagerplats, så en stubbe på ett stråk grävs aldrig bort. sokData i strak.ts drar dessutom stråken rakt över stubbar. rojSpot fäller träden på stråken före andra träd (−1000), men tar dem i ordningen närmast byn och inte först vid dörrarna. Bara slyet (slySpot) börjar vid dörrarna (ruta 2).  
Prövaren: Stämmer. skaGravas (skog.ts:224–230) tar bara stubbar på g.built, på fältrutor som ska röjas och i lagerplatser. En stubbe på ett stråk grävs aldrig bort. sokData (strak.ts) prövar inga stubbar, så stråken går rakt över dem. rojSpot (skog.ts:95–99) drar av 1000 för varje stråkruta, alltså strak[i] > 0, utan att skilja på ruta 2 (framför en dörr). Sedan tas träden i ordningen närmast byn. Bara slySpot ger ruta 2 företräde. Träd och buskar tas alltså bort, men stubbarna saknas, och 'först framför dörrarna' gäller bara slyet.

**omradet-2-4** (delvis, litet)  
Kod: `src/sim/omrade.ts OMRADE_DELAR (raden eld); src/sim/brasor.ts nyEld`  
Dokumentet: Världen, Byns område (Området): "Byns område är det som alla byggnader, möbler, stationer, lagerplatser, förrådshus och eldar tillsammans omsluter, plus 2 rutor runt om."  
Fynd: Raden eld i OMRADE_DELAR ger bara den första elden (eldPlats, en ruta). När lägerelden är färdigbyggd plockar nyEld bort den ur s.stationer och lägger den i s.eldar, och ingen rad i registret läser s.eldar. En färdig lägereld räknas därför inte till området, fast den gjorde det medan den byggdes, och en härd på två gånger två rutor räknas som en enda ruta.  
Prövaren: Samma sak som omradet-1, och den stämmer. Raden eld ger bara {eldPlats, 1×1}. nyEld flyttar den färdiga brasan ur s.stationer till s.eldar, och ingen rad läser s.eldar. Medan brasan byggdes räknades den med i raden station, men inte när den är klar. eldensRutor (karta.ts:55) ger 2×2 rutor för en härd, men området räknar bara en ruta för eldplatsen. Den skillnaden gör nästan ingenting, eftersom kanten på 2 rutor ändå täcker det mesta.

**omradet-2-5** (stämmer inte, litet)  
Kod: `src/sim/stationer.ts sokUtkant och STATIONER (utkant.tradFri)`  
Dokumentet: Världen, Byns område (Platsen och träden): "En lagerplats undviker träd lite, och bland stationerna undviker bara latrinen dem."  
Fynd: Kompost, latrin, utedass, kolmila och blästerugn har alla utkant.tradFri och söker en plats helt utan vuxna träd. Utan yxa i byn undviker dessutom varje station i utkanten träden, och en arbetande station i utkanten kräver att raden framför den är fri från träd.  
Prövaren: Stämmer. Fem stationer har tradFri: kompost, latrin, utedass, kolmila och blästerugn. sokUtkant (stationer.ts:933) hoppar över rutor med vuxna träd när det står '(u.tradFri || !yxa)'. Utan yxa i byn undviker alltså varje station i utkanten träden. För en station där någon arbetar (arbetar(def)) kräver rad 944 dessutom att raden framför stationen är fri från vuxna träd. Dokumentets 'bara latrinen' är för snävt. Att utan yxa undvika träden är visserligen en följd av hur världen är, eftersom ingen kan fälla dem.

**omradet-2-6** (delvis, litet)  
Kod: `src/sim/odling.ts hittaSite`  
Dokumentet: Världen, Byns område (Fälten i gläntor): "Varje vuxet träd på platsen kostar som 8 rutors avstånd, ungskog och buskar lite."  
Fynd: Kostnaden för platsen är unga += tr >= FOREST ? ODLING.skogKost : tr, och den läser bara trädlagret (g.trees). Buskarna ligger i ett eget lager (g.buske, arBuske i buskar.ts), som varken rutaFri eller hittaSite läser. En plats full av buskar kostar alltså lika lite som bar mark.  
Prövaren: Stämmer. hittaSite (odling.ts:417) räknar 'unga += tr >= FOREST ? ODLING.skogKost : tr' och läser bara g.trees. Buskarna ligger i ett eget lager (arBuske/g.buske), och varken rutaFri (odling.ts:373–377) eller hittaSite läser det. En ruta med en buske kostar alltså 0, som bar mark, fast dokumentet säger att 'ungskog och buskar' kostar lite.

**omradet-2-7** (saknas, litet)  
Kod: `src/sim/strak.ts vagarFran`  
Dokumentet: Världen, Byns område (Gångstråken): "... den kortaste vägen (en ruta bred) från varje dörr till elden, lagren, vattnet och torget (inte till latrinen, steg 9.2.99), helst i mellanrummen mellan husen ..."  
Fynd: vagarFran är en vanlig bredden-först-sökning, där alla rutor man kan gå på kostar lika mycket och grannarna prövas i fast ordning. Inget får sökningen att föredra rutorna mellan husen framför andra vägar som är lika korta.  
Prövaren: Stämmer. vagarFran (strak.ts:110–135) är en vanlig bredden-först-sökning med fyra grannar i fast ordning: norr, öster, söder, väster. Alla rutor man kan gå på kostar lika mycket, och av två lika korta vägar vinner den som sökningen når först i grannarnas ordning. Inget i sokData eller vagarFran föredrar mellanrummen mellan husen. Ledet 'helst i mellanrummen mellan husen' finns alltså inte i koden.


## Sorteringen

**omradet-1,omradet-2-4**: Steg 16.3.274.

**omradet-2**: Dokumentet rättat. Världen, Byns område (Området): "Latrinen, slaktbänken och fälten räknas inte." är omskrivet till "Stationerna som står i byns utkant (som latrinen, slaktbänken, komposten och kolmilan), lagerrutan bredvid en sådan station, utlagret och fälten räknas inte." Grund: steg 16.1.171 (v548) säger att lagerrutan bredvid en station i utkanten inte räknas, och steg 16.1.175 (v548) säger att utlagret inte räknas. Koden följer registret (utkant i STATIONER), så alla åtta stationerna i utkanten räknas bort.

**omradet-3**: Dokumentet rättat. Världen, Byns område (Området): meningen om första dygnet lyder nu "Elden räknas som en byggnad. Byn första dygnet (första året i spelet) är därför elden och den första lagerplatsen, där grundarnas trasiga vagn står, och kanten runt dem." Grund: steg 11.6.13 (v532) ställer grundarnas vagn på startplatsen med de första resurserna. Den första lagerplatsen (kartans stock) räknas med i området.

**omradet-4,omradet-2-5**: Steg 16.3.275.

**omradet-5**: Steg 16.3.276.

**omradet-2-1**: Dokumentet rättat. Världen, Byns område (Frågorna): meningen "Inget räknas från elden eller byns mitt ..." är omskriven. Den lyder nu: "Alla system frågar området, och avståndet till byn räknas från området. Det som behöver en punkt att utgå från, som husen som dras mot mitten, ordningen i lagren och djuren som strövar i byn, utgår från byns mitt: torget när det finns, annars områdets mitt. Från elden räknas bara det som är elden själv: värmen, ljuset, att sitta vid den och att lägga på ved." Grund: flera byggda steg använder byns mitt som punkt. Det är 6.2.4 (v399, husen nära byns mitt, blixten och tornadon), 7.3.13 (v507, torget är byns centrum), 9.2.109, 16.1.169 och 16.1.175 (v548, lagren efter avståndet till mitten) och 16.3.60 (hönsen inom HONS.r från byns mitt). Bolmörten, torven och tändmaterialet räknar fortfarande avståndet till byn från elden eller mitten. De är fel även mot den nya texten och har fått ett eget steg (nästa post med samma id).

**omradet-2-1**: Steg 16.3.277.

**omradet-2-2**: Kort gg28 på Frågor och val.

**omradet-2-3**: Steg 16.3.278.

**omradet-2-6**: Steg 16.3.279.

**omradet-2-7**: Steg 16.3.280.

