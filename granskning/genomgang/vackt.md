# Det väckta: 22 fynd som höll

Genomgångens Leta för delen vackt: 29 påståenden prövades, 22 fynd, 22 höll mot prövaren. Sorteringen (dokumentet rättas, steg sist i 16.3 eller kort på Frågor och val) skrivs in här när den är gjord.

**vackt-1-1** (delvis, grundläggande)  
Kod: `src/sim/vacktsomna.ts somna; jämför lasFasta i src/sim/radtal.ts`  
Dokumentet: "Medan byn är väckt är byn sanningen och raden skrivs ur den." (Samhället, Den väckta byn i tal) och "Huvudbyn har därför också en rad, som skrivs en gång i timmen ur byn, och en väckt by skrivs tillbaka på samma sätt." (Samhället, Raden i tal)  
Fynd: somna skriver bara tillbaka talen (RADTAL), nya tekniker, minnesbilden och de mötta. Tron (r.tro) och ledaren (r.ledare, r.fasta) läses aldrig ur den väckta byn, och en teknik som ingen i byn längre kan tas inte bort ur r.tek. En ny ledare, en ändrad andel troende eller en tappad teknik är därför ogjord vid nästa besök, medan huvudbyns lasFasta skriver alla tre.  
Prövaren: somna (vacktsomna.ts) skriver RADTAL-skillnaden, lägger till nya tekniker, kör nyaFasta och sparar minnesbilden. r.tro, r.ledare och ledaren i r.fasta skrivs aldrig ur byn, och en tappad teknik tas inte bort ur r.tek. Ingen annan kod gör det för en väckt by; bara lasFasta gör det för huvudbyn. Dokumentet säger 'på samma sätt'.

**vackt-1-2** (stämmer inte, grundläggande)  
Kod: `src/sim/vacktfasta.ts nyaFasta och fastaI; src/sim/vacktsomna.ts somna`  
Dokumentet: "Medan byn är väckt är byn sanningen och raden skrivs ur den." (Samhället, Den väckta byn i tal) och "den som inte längre finns i byn visas inte." (Samhället, Radens regler)  
Fynd: nyaFasta hoppar över den som har died satt, och ingen kod i vackt-filerna skriver hen till r.syn.doda eller sätter dor i r.fasta. Folket minskar med ett, men den döda ledaren, handlaren eller mötta personen ligger kvar i förbindelsen och byggs upp levande vid nästa besök. Bara den slumpvisa gallringen i kandaKrymper (rad.ts) kan råka ta bort hen, och den undantar ledaren.  
Prövaren: nyaFasta hoppar över p.died, och de enda som skriver syn.doda är fangeval.ts, rader.ts och kandaKrymper i rad.ts, som drar slumpvis och undantar ledaren. En fast person som dör i den väckta byn ligger därför kvar i r.syn.personer eller r.fasta och byggs levande igen av fastaI.

**vackt-1-3** (delvis, märkbart)  
Kod: `src/sim/radperson.ts KOHANDELSER.ledare och perioden 'radens ledare'`  
Dokumentet: "Radens regler rör aldrig en rad som läses ur en by." (Samhället, Raden i tal)  
Fynd: Perioderna för mat, kunskap och tro i rad.ts frågar r.vaken, men köhändelsen ledare och perioden 'radens ledare' gör det inte. Infaller ledarens dödstid medan byn är väckt byts ledaren i raden och krönikan får "nyLedare", fast den gamla ledaren lever och leder i den väckta byn.  
Prövaren: KOHANDELSER.ledare och perioden 'radens ledare' i radperson.ts frågar bara lever(), som inte ser på r.vaken, medan mat, kunskap och tro i rad.ts gör det. Infaller dödstiden medan byn är väckt byts ledaren i raden och krönikan får nyLedare. Tiden är högst 3 dygn (3 år i spelet), så det sker sällan, men det stämmer.

**vackt-1-4** (delvis, märkbart)  
Kod: `src/sim/vacktfasta.ts byggFasta; src/sim/vackt.ts byggKunskap; src/sim/vacktsomna.ts somna`  
Dokumentet: "När en by väcks kan ingen det byn tappat, också om det byn kan bygger på det." (Samhället, Radens regler)  
Fynd: En fast person med sparad kropp (kp.kropp) kopieras in med sina gamla tekniker (p.tek), och varken byggFasta eller byggKunskap tar bort dem som inte längre finns i r.tek. Hen kan alltså det byn tappat. När byn somnar samlar somna in alla levandes tekniker, så att den tappade tekniken kommer tillbaka i raden.  
Prövaren: byggFasta kopierar hela kp.kropp med p.tek och nollställer bara släkten. byggKunskap sätter tekniker men tar aldrig bort någon. somna samlar sedan allas tekniker på minst 1 och lägger till dem som saknas i r.tek. Dokumentet säger att ingen kan det byn tappat när den väcks. Samma fynd som 2-2.

**vackt-1-5** (stämmer inte, märkbart)  
Kod: `src/sim/resa.ts radBesok (anropas i ga före vackKrok.framme)`  
Dokumentet: "Byn somnar när den sista besökaren gått: talen skrivs tillbaka, de som sällskapet mött blir fasta personer, och en minnesbild sparas (platsen, husen, gravarna, de heliga platserna och de fasta)." (Samhället, Den väckta byn i tal)  
Fynd: radBesok körs vid ankomsten också när byn är väckt, och lägger en påhittad person med slumpat namn och rollen mott i r.fasta så länge de mötta är färre än RESA.mott. Personen finns inte i den väckta byn som sällskapet går in i, men byggs in som fast vid nästa väckning, utöver dem de verkligen pratat med (nyaFasta).  
Prövaren: I resa.ts rad 1258 körs radBesok före vackKrok.framme, utan fråga om byn är väckt. Är de mötta färre än RESA.mott läggs ett slumpat namn med rollen mott i r.fasta. Byn är då redan byggd utan den personen, och fastaI tar med hen vid nästa väckning.

**vackt-1-6** (stämmer inte, märkbart)  
Kod: `src/sim/resa.ts radBesok och ga; src/sim/vacktgast.ts besokIn`  
Dokumentet: "Ett sällskap som är framme i en by som inte är väckt byter mot radens tillgång och priser, stannar sina dygn, möter byns fasta personer, får platsen som besökt och ändrar radens tal i hela saker." (Samhället, Besöket hos en rad)  
Fynd: radBesok frågar aldrig om byn är väckt. Varor, silver och mat byts mot raden på en gång innan sällskapet kliver in, och ingenting ändras i den väckta byns förråd. Det sålda syns inte i byn, det köpta ligger kvar där, och handeln gäller radens tal i stället för det byn har.  
Prövaren: radBesok säljer och köper mot r.tal och radVaror med radTar och frågar aldrig om byn är väckt; inget i vacktgast.ts ändrar byns förråd efter handeln. Dokumentet begränsar bytet mot raden till en by som inte är väckt. Radens tal blir ändå rätt efteråt, eftersom somna lägger skillnaden ovanpå, men byn man går in i visar inte handeln.

**vackt-1-7** (delvis, märkbart)  
Kod: `src/sim/vackthjalp.ts hjalpBygge och hjalpSteg`  
Dokumentet: "Hjälp på en plats: uppdraget där en by ber om hjälp (bygge, skörd, försvar) och sällskapet arbetar i den väckta byn några dygn." (Färdplan, 11.13.23, avbockat v532)  
Fynd: Bara bygget finns: besökarna går till närmaste ofärdiga husdel och bygger. Skörd och försvar saknas. Finns inget hus att bygga eller saknas material blir det inga hjälptimmar, och hjalpSlut (resa.ts) räknar uppdraget som misslyckat.  
Prövaren: hjalpSteg räknar timmar bara vid en ofärdig husdel med material i förrådet. Skörd och försvar finns inte i koden. besokIn sätter hjalpTim till 0, så utan bygge ger hjalpSlut utfallet misslyckat. Kyrkans uppdrag utlöses dessutom av svält, där ett husbygge inte är hjälpen.

**vackt-1-8** (särfall, märkbart)  
Kod: `src/sim/vackt.ts GEMENSAMMA och byggHus`  
Dokumentet: "ett hem per hushåll och gemensamma hus efter teknikerna" (Samhället, Den väckta byn i tal)  
Fynd: Vilka gemensamma hus som byggs är en lista med namn: ['samling', 'torkhus', 'vedbod']. Hirdhus och fähus, som har egna behov (akut) i registret BYGGNADER, byggs aldrig av byggarna, fast träningsdockan ställs ut och betesdjuren läggs dit. Ett nytt gemensamt hus i registret kommer inte heller med; ett fält på raden i BYGGNADER kunde säga det.  
Prövaren: GEMENSAMMA i vackt.ts är en fast lista med samling, torkhus och vedbod. Hirdhus och fähus har akut i BYGGNADER men byggs inte av någon byggare; bara verkstad, förråd och hemmen byggs på andra ställen. Byn kan själv planera dem när den lever, men inkörningen är bara 6 timmar. Samma fynd som 2-12.

**vackt-1-9** (särfall, litet)  
Kod: `src/sim/vacktfalt.ts byggDjuren`  
Dokumentet: "Byggaren för fälten och djuren, efter teknikerna." (Färdplan, 11.13.20, avbockat v532)  
Fynd: Djuren är hund och höna, som nämns vid namn i koden, och därutöver de arter som har bete i TAMDJUR. Grisen har inget bete och nämns inte, så en väckt by har aldrig grisar, vilka tekniker den än kan. En ny art utan bete skulle inte heller komma med; ett fält per art i TAMDJUR (chans och antal) kunde ersätta namnen.  
Prövaren: byggDjuren nämner hund och hona vid namn och tar annars bara arter med bete. Grisen i TAMDJUR saknar bete (ute och fangas) och kommer aldrig med. Skillnaden är liten.

**vackt-2-1** (stämmer inte, grundläggande)  
Kod: `src/sim/vacktro.ts byggTro, src/sim/vacktfasta.ts fastaI och byggFasta`  
Dokumentet: "…relationerna, tron, sederna och styret, och liven och krönikan bakåt…" (Samhället, Flera samhällen, Den väckta byn i tal). Steg 11.13.19 i Färdplanen: "Byggaren för tron, sederna och styret, ur radens tro och ledare."  
Fynd: byggTro letar efter den vars fastRoll är 'ledare'. I en by som huvudbyn har förbindelse med (r.syn) är ledaren också hövding i r.syn.personer (synFor i grannbyar.ts, synLedare i radperson.ts), och fastaI behåller då rollen 'hovding'. Ingen hittas, ledareUrRad anropas aldrig och byn vaknar utan ledare. Scenariot vackttro märker det inte, eftersom kontrollen går igenom när ingen med rollen finns (!fl).  
Prövaren: synFor ger hövdingen ledarens namn och synLedare lägger in den nya ledaren med rollen hovding. fastaI behåller kp.roll och sätter bara q.fp, så fastRoll blir 'hovding'. byggTro letar bara efter 'ledare' och avslutar utan ledareUrRad. Scenariot vackttro godkänns när ingen sådan finns (!fl).

**vackt-2-2** (stämmer inte, märkbart)  
Kod: `src/sim/vacktfasta.ts byggFasta, src/sim/vackt.ts byggKunskap, src/sim/vacktsomna.ts somna`  
Dokumentet: "När en by väcks kan ingen det byn tappat, också om det byn kan bygger på det." (Samhället, Flera samhällen, Radens regler)  
Fynd: En fast person med sparad kropp (kp.kropp) kommer in med hela sin gamla p.tek, och byggKunskap lägger bara till och tar aldrig bort det som inte står i r.tek. Kan hen en teknik som byn tappat finns den i den väckta byn, och somna skriver sedan tillbaka den till r.tek så att byn får den igen.  
Prövaren: Samma fynd som 1-4: kp.kropp kommer in med hela sin p.tek, byggKunskap tar inte bort det som saknas i r.tek, och somna skriver tillbaka det till raden.

**vackt-2-3** (delvis, märkbart)  
Kod: `src/sim/vacktsomna.ts somna, jämfört med skrivHuvudRad och lasFasta i src/sim/radtal.ts`  
Dokumentet: "Huvudbyn har därför också en rad, som skrivs en gång i timmen ur byn, och en väckt by skrivs tillbaka på samma sätt." (Samhället, Flera samhällen, Raden i tal)  
Fynd: För huvudbyn skrivs talen, teknikerna, tron, ledaren, varorna och husen. somna skriver bara RADTAL-talens skillnad och lägger till nya tekniker. Tron (andelen troende eller en ny tro), ett ledarbyte och tekniker som gått förlorade medan byn var väckt når aldrig raden, så de är ogjorda vid nästa besök.  
Prövaren: Samma fynd som 1-1: somna skriver inte tron, ledaren eller förlorade tekniker. Varorna och husen raderas och räknas om ur rikedomen i stället för att skrivas ur byn som i skrivHuvudRad.

**vackt-2-4** (delvis, märkbart)  
Kod: `src/sim/vacktsomna.ts somna (och filens huvud), src/sim/vackt.ts vaknar, src/sim/rad.ts PERIODRADER`  
Dokumentet: "Medan byn är väckt är byn sanningen och raden skrivs ur den." och "Det världen gör mot en väckt by tas emot av raden när byn somnat." (Samhället, Flera samhällen, Den väckta byn i tal)  
Fynd: Raden skrivs inte ur byn medan den är väckt, bara en gång när den somnar. Det världen gör (anfall, handel, gåvor) ändrar raden direkt och syns aldrig i den väckta byn. Vid somnandet läggs byns egna ändringar ovanpå.  
Prövaren: Medan byn är väckt skrivs raden aldrig ur den: raden huvudbyns rad i TAKTER hoppar över s.vackt, och bara somna skriver. Anfall och handel ändrar raden direkt i stället för när byn somnat. Slutresultatet för talen blir nästan detsamma, så det som märks är att raden har gamla tal i högst 3 dygn (3 år i spelet) och att byn inte märker det som sker mot den.

**vackt-2-5** (saknas, märkbart)  
Kod: `src/sim/vakt.ts, src/sim/vackt.ts vackKlar`  
Dokumentet: "En vakt kontrollerar efter bygget att invånarna är radens antal, att rikedomen och maten ligger nära raden, att alla har ett hem och att alla resurser är hela." (Samhället, Flera samhällen, Den väckta byn i tal)  
Fynd: Vakten finns inte: vakt.ts nämner inte väckta byar och vackKlar kontrollerar inget. Bara scenarierna i fas11.ts prövar detta. Redan inskrivet som det obyggda steget 16.3.273.  
Prövaren: vakt.ts nämner inga väckta byar, och vackKlar kontrollerar inget. Dokumentet kräver vakten, och steg 16.3.273 är inskrivet och obyggt, så inget nytt steg behövs.

**vackt-2-6** (delvis, litet)  
Kod: `src/sim/vackt.ts byggHem, sovsalar och kanTimra`  
Dokumentet: "…ett hem per hushåll och gemensamma hus efter teknikerna…" (Samhället, Flera samhällen, Den väckta byn i tal)  
Fynd: Bara ett par vars familj är minst HUS.familjMin (3) får ett eget familjehus. Ensamma och par utan barn läggs i gemensamma sovsalar. Kan ingen timmerväggen byggs inga hem alls. Det liknar huvudbyns regler, så troligen är det texten som ska ändras.  
Prövaren: byggHem ger ett eget hus bara när familjen är minst HUS.familjMin, sovsalar tar resten, och utan timmervägg byggs inga hem. Meningen 'ett hem per hushåll' stämmer alltså inte ordagrant. Koden följer byns vanliga regler för sovsal och familjehus (Byggnadsregistret), så det är texten som bör rättas, inte koden.

**vackt-2-7** (delvis, märkbart)  
Kod: `src/sim/vacktrester.ts byggRester, grenen karavanrest`  
Dokumentet: "Ruinens och karavanrestens rester ritas där, med sakerna där de lämnades, och rövarlägrets karta har det stulna vid mitten." (Samhället, Flera samhällen, Uppdragen som de är byggda: Den lilla kartan)  
Fynd: För en karavanrest läggs bara två trasiga vagnar ut, och sedan avslutas funktionen. Sakerna som finns kvar läggs aldrig på kartan, som de gör för ruinen och rövarlägret.  
Prövaren: Grenen karavanrest i byggRester lägger bara vagnar och returnerar. Resten har ett innehåll (gomma.ts, FYNDSETT.karavanrest), men det läggs aldrig som stackar på kartan. Dokumentet säger 'med sakerna där de lämnades' om både ruinen och karavanresten.

**vackt-2-8** (delvis, märkbart)  
Kod: `src/sim/vackthjalp.ts hjalpBygge och hjalpSteg, src/sim/resa.ts hjalpSlut`  
Dokumentet: "Hjälp på en plats: uppdraget där en by ber om hjälp (bygge, skörd, försvar) och sällskapet arbetar i den väckta byn några dygn." (Färdplan, steg 11.13.23)  
Fynd: Bara bygget finns; skörd och försvar saknas. Behöver byn inget hus, eller saknas materialet i förrådet, räknas inga timmar. Då blir uppdraget misslyckat och ger ingen belöning, även om byn bad om hjälp av ett annat skäl, till exempel svält.  
Prövaren: Samma fynd som 1-7: bara bygget räknas, och utan hus eller material blir timmarna 0 och uppdraget misslyckat, också när uppdraget kom av svält (kyrkuppdrag.ts).

**vackt-2-9** (delvis, litet)  
Kod: `src/ui/varldskarta.ts sallskapHtml`  
Dokumentet: "Rutan för byn har knappen Gå in medan egna bybor är där; då visas den byn i hela spelet, med byns namn och knappen Hem överst." (Samhället, Flera samhällen, Den väckta byn i tal)  
Fynd: Knappen ritas bara i sällskapets ruta, på raden Skede. Den som trycker på byn på världskartan får ingen Gå in-knapp. Byns namn och knappen Hem överst finns.  
Prövaren: I varldskarta.ts skapas data-gain bara i sallskapHtml, på raden Skede. Byns ruta visar sort, namn och flikar utan knappen. Dokumentet säger att rutan för byn har den.

**vackt-2-10** (stämmer inte, märkbart)  
Kod: `src/sim/vacktfasta.ts nyaFasta och kroppAv`  
Dokumentet: "De fasta personerna (ledaren, högst två handlare och de huvudbyn träffat) sparas i liten form: namn, kön, född, roll, några egenskaper och relationerna till huvudbyns folk; resten byggs ur nyckeln när personen behövs." (Samhället, Flera samhällen, Radens regler)  
Fynd: När byn somnar sparas hela personen (kroppen, minnena, teknikerna, tankarna) i kp.kropp för var och en som besökarna pratat med och för de fasta som redan finns i förbindelsen. Det blir fler för varje besök utan något tak.  
Prövaren: nyaFasta sätter kp.kropp = kroppAv(p), hela personen utom några fält, för varje levande person i förbindelsen och för varje ny mött. Inget tak finns, och kandaKrymper lägger bara namn i doda utan att ta bort personen eller kroppen. Dokumentet säger liten form.

**vackt-2-11** (delvis, litet)  
Kod: `src/sim/steg.ts SPARGRANS och delGrans`  
Dokumentet: "Varje del har en gräns i en vakt för storleken: radens tal, byns historik, de fasta personerna, lederna och minnesbilden." (Samhället, Flera samhällen, Världens kostnad och lagringen)  
Fynd: Hela världen har en enda gemensam gräns (varlden, 1536 KB). Radens tal, de fasta personerna, lederna och minnesbilden har ingen egen gräns, så det syns inte vilken del som växer.  
Prövaren: SPARGRANS i steg.ts har en enda rad för världen (varlden 1536 KB), och testvakten jämför bara de delarna. Radens tal, de fasta personerna, lederna och minnesbilden har ingen egen gräns eller mätning någonstans i koden.

**vackt-2-12** (särfall, märkbart)  
Kod: `src/sim/vackt.ts GEMENSAMMA och byggHus`  
Dokumentet: "…ett hem per hushåll och gemensamma hus efter teknikerna…" (Samhället, Flera samhällen, Den väckta byn i tal)  
Fynd: Vilka gemensamma hus som byggs är en lista med namn i koden (samling, torkhus, vedbod) i stället för ett fält i registret BYGGNADER. Fähus, hirdhus, fängelse, näringshus och troshus byggs därför aldrig när byn väcks, även om deras rad i registret säger att byn behöver dem.  
Prövaren: Samma fynd som 1-8: listan GEMENSAMMA nämner tre hus, och fähus, hirdhus, fängelse, näringshus och troshus byggs aldrig av byggarna, fast deras rader i BYGGNADER har akut. För näringshus, fängelse och troshus är behovet ofta noll i en nybyggd by; fähus och hirdhus är det som märks.

**vackt-2-13** (särfall, litet)  
Kod: `src/sim/vacktrester.ts byggRester`  
Dokumentet: "Allt som har en plats är en rad i registret LANDMARKEN." (Samhället, Flera samhällen, Världen i tal: landmärkena)  
Fynd: Innehållet på kartan väljs med villkor på sortens namn (karavanrest, gravhog, rovarlager, ruin). De andra sorterna med karta (helig plats, runsten, fyndplats, gömma, rastplats) får en tom karta, och en ny sort kräver ett nytt villkor i stället för en uppgift på raden i LANDMARKEN.  
Prövaren: byggRester väljer på p.k med fyra namn och returnerar annars. LANDMARKEN har karta: true men inget fält för kartans innehåll, så helig plats, runsten, fyndplats, gömma och rastplats får en karta utan något på. Dokumentmeningen kräver inte uttryckligen innehållet på raden, men särfallet finns.

## Sorteringen

- **vackt-1-1, vackt-2-3**: steg 16.3.353.
- **vackt-1-2**: steg 16.3.354.
- **vackt-1-3**: steg 16.3.355.
- **vackt-1-4, vackt-2-2**: steg 16.3.356.
- **vackt-1-5**: steg 16.3.357.
- **vackt-1-6**: steg 16.3.358.
- **vackt-1-7, vackt-2-8**: steg 16.3.359.
- **vackt-1-8, vackt-2-12**: steg 16.3.360.
- **vackt-1-9**: steg 16.3.361.
- **vackt-2-1**: steg 16.3.362.
- **vackt-2-4**: dokument. Samhället, Flera samhällen, Den väckta byn i tal. Texten säger nu att radens regler står still medan byn är väckt, att raden skrivs ur byn när den somnar, och att det världen gör (anfall, handel och gåvor från andra byar) tas emot av raden och inte syns i byn, så att båda delarna finns kvar. Det avbockade steget 11.13.12 och kommentaren överst i vacktsomna.ts säger detta.
- **vackt-2-5**: finns. 16.3.273
- **vackt-2-6**: dokument. Samhället, Flera samhällen, Den väckta byn i tal. Texten säger nu hem åt alla som i huvudbyn: ett eget familjehus åt varje familj på minst HUS.familjMin personer (3) och sovsalar åt de andra, och att en by som inte kan bygga timmerväggar inte har några hus. Meningen om vakten säger att alla har ett hem om byn kan bygga hus. Grunden är Byggnadsregistret i fliken Bygga, odla och äta och huvudbyns egen regel i byggnader.ts. Steg 16.3.273 bör få samma tillägg: alla har ett hem om byn kan bygga hus.
- **vackt-2-7**: steg 16.3.363.
- **vackt-2-9**: steg 16.3.364.
- **vackt-2-10**: dokument. Samhället, Flera samhällen, Radens regler. Avsnittet Grannbyns folk är nyare och säger att varje gäst som går hem sparas som en hel person och att grannbyns personer inte är fler än byns folk. Taket finns i koden i kandaKrymper (rad.ts). Texten säger nu att de fasta sparas i liten form med egenskaperna ur nyckeln, att den som varit gäst eller som besökarna pratat med sparas som en hel person, och att de kända aldrig är fler än byns folk.
- **vackt-2-11**: dokument. Samhället, Flera samhällen, Världens kostnad och lagringen. Avsnittet Grannbyns folk säger redan att världens del av sparfilen har samma gräns som folkets. Texten räknar nu upp delarna i SPARGRANS och säger att världen är en del med en gemensam gräns (1536 KB), där radernas tal, de fasta personerna, lederna och minnesbilderna ligger, och att en väckt bys delar har huvudbyns gränser.
- **vackt-2-13**: steg 16.3.365.
