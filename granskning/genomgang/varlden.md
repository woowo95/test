# Världen, färderna och grannbyarna: 11 fynd som höll

Genomgångens Leta för delen varlden: 33 påståenden prövades, 12 fynd, 11 höll mot prövaren. Sorteringen (dokumentet rättas, steg sist i 16.3 eller kort på Frågor och val) skrivs in här när den är gjord.

**varlden-1** (stämmer inte, märkbart)  
Kod: `src/sim/rad.ts, radMat (och RAD.istid)`  
Dokumentet: Fliken Samhället, Flera samhällen, tribut och diplomati, stycket Radens regler: "Maten: de arbetsföra skaffar ett överskott över behovet vid låg trängsel (RAD.overskott, 150 %), som sjunker mot noll när folket når bärkraften och blir brist över den; i istiden är överskottet och bristen en bråkdel (0,3)."  
Fynd: RAD.istid gäller bara överskottet (`istid && tr < 1 ? RAD.istid : 1`). Bristen över bärkraften är lika stor i istiden som annars ("steg 15.1.77: tecknet rättat"). Dessutom dör en del av folket av kylan (RAD.kyla, kylaGrund, teknikernas varme), och det står inte i stycket.  
Prövaren: rad.ts radMat: skaffar = behov * max(0, 1 + RAD.overskott * (istid && tr < 1 ? RAD.istid : 1) * (1 - tr)). Faktorn 0,3 gäller alltså bara när tr < 1, det vill säga överskottet. Över bärkraften är bristen lika stor som annars, och RAD.istid-kommentaren säger själv att 'bristen över bärkraften är lika stor som annars'. Dessutom dör folk av kyla i istiden (RAD.kyla, RAD.kylaGrund, tekTillskott 'varme', rad 164). Stycket Radens regler säger att 'överskottet och bristen' är en bråkdel och nämner ingen kyla. Steg 15.1.77 (v544) ändrade detta, men stycket skrevs inte om.

**varlden-1-2** (delvis, märkbart)  
Kod: `src/sim/resa.ts, resMal och kallelse (RESA.faraDygn)`  
Dokumentet: Fliken Samhället, Flera samhällen, tribut och diplomati, stycket Lederna i tal: "Vatten, bete och fara för en sträcka räknas ur vägens rutor." (och i stycket Sällskapet: "ledens fara drar ner den för den försiktiga")  
Fynd: Vattnet och betet räknas ur vägens rutor, men faran gör det inte. Den är ett fast tal per dygn borta: `fara = 1 - exp(-RESA.faraDygn * dygn)`, och balanstalet säger själv "ett fast tal, inte räknat ur vägens händelser". Samma tal styr kravet på kraft i kallelsen (sl.krav). En väg genom rövarland eller obanad myr är alltså lika farlig som en lika lång väg på trampad slätt.  
Prövaren: resa.ts resMal rad 1617: fara = 1 - exp(-RESA.faraDygn * dygn). Faran beror bara på dygnen, och kommentaren säger 'ett fast tal, inte räknat ur vägens händelser'. kallelse (rad 1691) sätter sl.krav = RESA.kraftPerFara * r.fara ur samma tal. I valet av resa och i kraftkravet räknas faran alltså inte ur vägens rutor, som Lederna i tal säger. En nyans: på själva vägen räknas rånrisken ur de rövarläger som finns nära rutan (Vägens händelser i tal). Men den fara som ledaren väger och som styr kallelsen är fast per dygn.

**varlden-1-3** (stämmer inte, litet)  
Kod: `src/sim/resa.ts, packbehov och karlFor (också fardPlan i src/sim/fardresa.ts)`  
Dokumentet: Fliken Samhället, Flera samhällen, tribut och diplomati, stycket Packningen i tal: "Vattnet är så många vattensäckar som resenärerna dricker på den längsta sträckan utan vatten, när den är längre än ett halvt dygn."  
Fynd: Den längsta torra sträckan räknas ut men kastas (`void torr`). Behållarna räknas med karlFor: resan simuleras timme för timme med nätterna, och en behållare i taget läggs till tills resan inte ger någon skada av törst, högst RESA.sackar (2) per resenär. Gränsen på ett halvt dygn (RESA.utanVatten) används bara i packVatten, som ingen anropar.  
Prövaren: packbehov räknar torr men kastar den (rad 538: void torr). Vattenpacken kommer från karlFor, som simulerar resan timme för timme med nätterna (vattenLangsVagen). Den lägger till en behållare i taget tills resan inte ger någon skada av törst, högst n * RESA.sackar. packVatten, den enda platsen där RESA.utanVatten (ett halvt dygn) används, anropas ingenstans; grep ger bara definitionen. Dokumentets regel om 'längsta sträckan utan vatten, längre än ett halvt dygn' är alltså inte den som gäller.

**varlden-1-4** (delvis, litet)  
Kod: `src/sim/resa.ts, packbehov`  
Dokumentet: Fliken Samhället, Flera samhällen, tribut och diplomati, stycket Packningen i tal: "Går inte allt in tas det som ger mest värde per vikt, och maten går före handelsvarorna."  
Fynd: När behovet inte ryms skärs det i en fast ordning: vattnet först, sedan maten, tälten och fodret ("vattnet först, sedan maten, tälten och fodret"). Inget värde per vikt vägs. RESA.behovVarde är skrivet för en sådan värdering ("så mycket är en portion mat, en vattensäck, ett hö eller ett tält värt") men används ingenstans. Bara handelsvarorna sorteras efter vinst per vikt (resaVaror).  
Prövaren: Kärnan stämmer. packbehov skär i fast ordning när behovet inte ryms (kommentaren 'vattnet först, sedan maten, tälten och fodret'): vatten via tagKarlVikt, sedan mat, tält och foder, utan värde per vikt. Med lika värde per sak skulle värde per vikt ge en annan ordning: hö (vikt 1) före tält (vikt 10) och mat före vattensäck (vikt 2). Fyndet har dock fel i en sak: RESA.behovVarde används, i utvagLage (släppa utrustning), packaMat, vagmote och letandets poäng, men inte i packbehov. Skillnaden märks bara när bärförmågan inte räcker. Litet.

**varlden-1-5** (saknas, litet)  
Kod: `src/sim/resa.ts, RESMAL.slakt och resMal`  
Dokumentet: Fliken Samhället, Flera samhällen, tribut och diplomati, stycket Sällskapet (blocket RESA): "ett skäl (en rad i registret RESMAL: handel, uppdrag, turné, besök hos släkt, att se en plats som bara är ett rykte)"  
Fynd: Raden slakt ('Besök hos släkt', stannar 2 dygn) finns i RESMAL, men resMal ger den aldrig något värde och sätter aldrig skal = 'slakt', och inget annat ställe i koden väljer den. Skälen som går att välja är sändebud, handel, turné, budbärare, uppdrag, hämta (gruvan) och se. Ingen reser alltså för att hälsa på släkt.  
Prövaren: RESMAL.slakt ('Besök hos släkt', stannar 2) finns, men resMal sätter skal bara till sandebud, handel, turne, budbarare, uppdrag, hamta och se (raderna 1590–1613). Ingen kod i src/sim sätter skal 'slakt'; grep hittar den bara i scenariot vakengrans i fas11.ts, som skapar ett sällskap med 'slakt' för hand. I spelet reser alltså ingen för att besöka släkt.

**varlden-1-6** (stämmer inte, märkbart)  
Kod: `src/sim/grannbyar.ts, nyRad (via utbrytning → nyGrannby → placera)`  
Dokumentet: Fliken Samhället, Flera samhällen, tribut och diplomati, stycket Raden mäts mot testbyarna: "En ny by kan nivå 1 av teknikerna från början, som testbyarna." (och i stycket Flytten, nya byar och undergången: "Den nya byn minns sin moderby och kan en del av dess tekniker.")  
Fynd: nyRad ger raden `tek: []`. En by som grundas när en familj bryter sig ut ur huvudbyn (utbrytning, KLAN.utbrytFran 30) börjar därför utan en enda teknik, varken nivå 1 (radKrok.startTek, som förhistoriens byar får) eller något av huvudbyns. Den får dem bara med radKunskaps chans per dygn. Detsamma gäller grannbyar som får en ny rad utan förhistoria. En by som delar sig i världen (nyBy i byflytt.ts) tar däremot över en del av moderbyns tekniker.  
Prövaren: grannbyar.ts nyRad sätter tek: [], och varken placera, nyGrannby eller utbrytning lägger till tekniker efteråt. radKrok.startTek (nivå 1, satt i rad.ts) används bara i forhistoria.ts. En utbrytning ur huvudbyn (KLAN.utbrytFran) får därför noll tekniker, varken nivå 1 eller något från huvudbyn. Detsamma gäller nya klaner i nyaGrannbyar när ingen förhistoria finns. Det går emot 'En ny by kan nivå 1 av teknikerna från början' och 'kan en del av dess tekniker'.

**varlden-2-1** (stämmer inte, märkbart)  
Kod: `src/sim/byhandling.ts, beskedTon (och vanVilja); src/sim/sandebud.ts, huvudBudVal`  
Dokumentet: Samhället, Flera samhällen, "Varför en by skickar besked": "Vänligt: handelsvinsten byn tror på hos den andra byn plus rädslan för den (den andras styrka mot den egna, gånger den andras skala Krigisk), gånger empati, karisma och trons Fridsam, minus resans dygn gånger ledens fara. Ovänligt: byns egen negativa syn på den andra, gånger aggression, trons Krigisk och seden Krig, gånger den egna styrkan mot den andras. [...] Kyrkans poäng väger tron tyngre: hur lika de två byarnas tro är i det vänliga, och trons Krigisk mot en by med annan tro i det ovänliga."  
Fynd: Den vänliga poängen räknas bara ur hur långt relationen ligger under ett mål (vanVilja), gånger karisma, styrkekvoten och (1 − den egna trons Krigisk/2). Handelsvinsten, empatin, den andra byns Krigisk och resans dygn gånger ledens fara finns inte med. Den ovänliga poängen saknar seden Krig. Staten och kyrkan i huvudbyn använder samma beskedTon och skiljer sig bara i ledarens egenskaper. Trons likhet mellan byarna och Krigisk mot en annan tro finns inte med.  
Prövaren: byhandling.ts beskedTon: van = vanVilja(c, beskedMal) * (0.5 + karisma) * radsla(c) * (1 - c.krig/2) - kostnad, och ovan = fejd * (0.5 + aggression) * (0.5 + c.krig) / radsla(c) - kostnad. c.krig är den egna trons krigiskhet (byCtx rad 309), och radsla är bara styrkekvoten. Handelsvinsten, empatin, den andras Krigisk, resans dygn gånger fara, seden Krig och trons likhet saknas. sandebud.ts huvudBudVal anropar samma beskedTon för staten och kyrkan och byter bara led (ledarens eller översteprästens egenskaper). Kyrkans tyngre vikt på tron finns alltså inte.

**varlden-2-2** (delvis, märkbart)  
Kod: `src/sim/byhandling.ts, fardFart; src/sim/fardresa.ts, fardLetaFart, fardLeta, fardSom och fardPlan`  
Dokumentet: Samhället, Flera samhällen, "Alla resor i ett system": "Varje resa i världen, från huvudbyn eller från en annan by, är ett sällskap med samma regler: packningen, maten, vattnet, orken, nattens rast, tälten, farten, vägens händelser, mötena och utvägarna. Det finns ingen förenklad resa för världens byar, så att resorna inte glider ifrån varandra, och en ändring i resornas regler gäller alla."  
Fynd: En färds fart är bara snöns faktor gånger orken (fardFart). Lasten (lastFart), barn och gamla i en flyttfärd, skadade ben och packdjurets eller vagnens fart räknas inte, och vägen räknas alltid till fots ('fots'). Färderna har inga UTVAGAR. Letandet sker bara hela dagen när maten tagit slut (letaHel), aldrig som en vald del av dagen. Färdfolkets färdigheter är fasta på 10 (FARD_FARDIGHET i resa.ts).  
Prövaren: byhandling.ts fardFart = snöfaktor * orkFart(f), och gaLangs anropas alltid med 'fots' (rad 521). Vägen räknas till fots (vagMellan/sparadVag 'fots'). Lastens fart (lastFart), barn och gamla och skadade ben (personFart) och djurens och vagnens fart, som sallskapFart har, saknas. UTVAGAR körs bara för Sallskap. Färderna letar bara med letaHel, hela dagen när maten tagit slut (fardresa.ts rad 192 och 230). resa.ts basta ger FARD_FARDIGHET = 10 för färder. Det går emot 'ingen förenklad resa för världens byar'.

**varlden-2-3** (delvis, märkbart)  
Kod: `src/sim/byhandling.ts, BYHANDLINGAR; src/sim/rader.ts, SKAL och radKommer`  
Dokumentet: Samhället, Flera samhällen, "Relationen och läget mellan två byar": "Det en by kan göra mot en annan är rader i registret BYHANDLINGAR (handelsfärd, gåva, skicka besked, plundra, hämnas, heligt krig, ge sig av mot ett uppdrag; att föreslå förbund och be om fred kommer senare), och varje by väljer en per dygn efter poäng, vägd av ledarens personlighet och trons skalor."  
Fynd: BYHANDLINGAR har gava, besked, plundra, krig, fred, handel, uppdrag och gruva, men ingen rad för hämnd eller heligt krig. Hämnd och heligt krig finns bara som skäl (SKAL i rader.ts) till en plundring som redan kommer till huvudbyn. Skälet lottas med fasta vikter (RADER.viktHamnd 0,2, viktHeligt 0,1) och väljs inte efter poäng. Mellan två byar i världen finns hämnd och heligt krig inte alls.  
Prövaren: BYHANDLINGAR har bara gava, besked, plundra, krig, fred, handel, uppdrag och gruva. Hämnd och heligt krig finns bara som SKAL i rader.ts för en flock som kommer till huvudbyn. Skälet lottas med fasta vikter (viktPlundra 1, viktHamnd 0,2, viktHeligt 0,1) och väljs inte efter en poäng per dygn. Mellan två rader i världen finns de inte. Dokumentet räknar 'hämnas, heligt krig' bland raderna i BYHANDLINGAR, och bara förbund och fred sägs komma senare.

**varlden-2-4** (delvis, litet)  
Kod: `src/sim/resa.ts, sallskapFart (RESA.snoFart); src/sim/byhandling.ts, fardFart`  
Dokumentet: Samhället, Flera samhällen, "Farten i tal": "Snö ger 0,8 utan snöskor."  
Fynd: Sällskapets fart multipliceras med RESA.snoFart (0,8) så fort snön på marken är minst RESA.snoFran, oavsett om resenärerna bär snöskor. Snöskorna (snoTar i klader.ts) räknas bara i gången i byn (gang.ts), inte på resan.  
Prövaren: sallskapFart (resa.ts rad 1181) och fardFart (byhandling.ts rad 507) multiplicerar med RESA.snoFart när snoPaMarken >= RESA.snoFran, utan att se på snöskor. snoTar och snöskor läses bara i gang.ts och utrustning.ts (gången i byn), aldrig i resa.ts. Med snöskor går sällskapet alltså lika långsamt som utan, tvärt emot 'Snö ger 0,8 utan snöskor'.

**varlden-2-6** (delvis, litet)  
Kod: `src/sim/vackt.ts, vackBy och BYGGARE; src/sim/vakt.ts`  
Dokumentet: Samhället, Flera samhällen, "Den väckta byn i tal": "En vakt kontrollerar efter bygget att invånarna är radens antal, att rikedomen och maten ligger nära raden, att alla har ett hem och att alla resurser är hela."  
Fynd: Ingen vakt i spelet kontrollerar den väckta byn efter bygget; vakt.ts nämner inte väckta byar. Antalet invånare, rikedomen och maten mot raden kontrolleras bara i scenarierna i src/test/scenarier/fas11.ts och visas i mätverktyget test/vacktmatt.ts. En by som byggs fel i ett vanligt spel eller i npm test larmar därför inte.  
Prövaren: Varken vackt.ts eller någon vakt i src/test (formvakter, tackvakt med flera) kontrollerar den väckta byn efter bygget. grep på vackta, vackBy och vackTest i testkoden ger bara scenarierna (fas11, fas16-1, fas16-3, sparning), mätverktyget vacktmatt.ts, varldkostnad.ts och textkoll.ts. sim/vakt.ts är byns vaktroll, inte en testvakt. Dokumentets 'En vakt kontrollerar efter bygget att invånarna är radens antal ...' finns alltså bara som scenarier och mätning, inte som en vakt som larmar i ett vanligt spel eller i npm test.

## Sorteringen

**varlden-1**: Dokumentet rättat. Fliken Samhället, Flera samhällen, stycket Radens regler. Steg 15.1.77 (v544) ändrade det, och kodens kommentar nämner steget. Meningen om istiden säger nu att bara överskottet är en bråkdel (RAD.istid, 0,3) och att bristen över bärkraften är lika stor som annars. Nya meningar om kylan: utan skydd dör RAD.kyla (2 %) av folket per dygn (ett år i spelet), elden tar bort hälften (RAD.kylaGrund), och teknikernas kolumn för värme tar bort mer. När skyddet når 1 dör ingen av kylan.

**varlden-1-2**: Steg 16.3.266.

**varlden-1-3**: Dokumentet rättat. Fliken Samhället, Flera samhällen, stycket Packningen i tal. Kodens kommentar i packbehov nämner steg 15.1.86 (v544), som är byggt efter 15.1.88 (v543), och det ändrade sättet att räkna. Ny text: Vattnet är så många behållare att vägen dit, tiden framme och vägen hem inte ger någon skada av törst. Resan prövas timme för timme med nätterna, i sällskapets fart delad med ledarens marginal. En behållare läggs till i taget, den som rymmer flest klunkar för sin vikt först, och en resenär bär högst två (RESA.sackar). Det döda talet RESA.utanVatten och packVatten bör tas bort vid nästa kodgenomgång.

**varlden-1-4**: Steg 16.3.267.

**varlden-1-5**: Steg 16.3.268.

**varlden-1-6**: Steg 16.3.269.

**varlden-2-1**: Steg 16.3.270.

**varlden-2-2**: Kort gg27 på Frågor och val.

**varlden-2-3**: Steg 16.3.271.

**varlden-2-4**: Steg 16.3.272.

**varlden-2-6**: Steg 16.3.273.

