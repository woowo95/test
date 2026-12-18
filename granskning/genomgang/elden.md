# Elden och värmen: 16 fynd som höll

Genomgångens Leta för delen elden: 38 påståenden prövades, 16 fynd, 16 höll mot prövaren. Sorteringen står sist i filen.

**elden-1** (stämmer inte, märkbart)  
Kod: `src/sim/eld.ts, ELD.glodTim och brinner()`  
Dokumentet: Bygga, odla och äta, Eld och eldstäder, Byggt nu: "När veden tar slut glöder elden i en timme. Ny ved då får den att brinna igen utan att tändas om."  
Fynd: Glöden lever ELD.glodTim = 12 timmar (f.emberUntil = now + ELD.glodTim * HOUR), inte en timme. Avsnittet Glöden längre ner i samma flik säger också 12, så punkten under Byggt nu är gammal.  
Prövaren: eld.ts rad 56: ELD.glodTim = 12, och brinner() (rad 511) sätter f.emberUntil = now + ELD.glodTim*HOUR. Under Byggt nu står det "glöder elden i en timme", men stycket Glöden längre ner i samma flik säger "Glöden lever 12 timmar efter att elden slocknat (ELD.glodTim)". Punkten under Byggt nu är alltså gammal, och dokumentet säger emot sig självt.

**elden-2** (saknas, märkbart)  
Kod: `src/sim/eld.ts, fireWish() och stepFire()`  
Dokumentet: Bygga, odla och äta, Eld och eldstäder, Byggt nu: "Med seden Förutseende håller man glöden vid liv så att elden går fort att tända."  
Fynd: Önskan om ved (fireWish) har bara fyra delar: den egna kölden, att andra fryser (seden gemenskap), den trivsamma elden och att byn aldrig haft eld. Ingen sed om förutseende eller försiktighet läses i eld.ts, varme.ts eller brasor.ts, och inget håller glöden vid liv.  
Prövaren: fireWish (eld.ts 263–273) har bara fyra delar: den egna kölden, att andra fryser (seden gemenskap), den trivsamma elden och att byn aldrig haft eld. Ordet forutse finns inte i eld.ts, varme.ts, brasor.ts, eldflytt.ts, stationseld.ts eller ljus.ts; den enda seden som läses är gemenskap (eld.ts 267, brasor.ts 50). Ingen kod håller glöden vid liv efter seden Förutseende, men dokumentet säger att man gör det.

**elden-3** (stämmer inte, litet)  
Kod: `src/sim/eld.ts, tandChans()`  
Dokumentet: Bygga, odla och äta, Eld och eldstäder, Byggt nu: "Chansen är låg, påverkas av färdigheten Eldkonst och intelligens och är lägre i istiden."  
Fynd: Det finns ingen färdighet Eldkonst. Chansen räknas ur p.skill.hantverk / ELD.tandSkill och intelligensen (kommentaren: "Eldandet är ingen egen färdighet (steg 3.10.8)"). Stycket Tänddon i samma flik säger också hantverket.  
Prövaren: tandChans (eld.ts 373) räknar chance × (ELD.tandBas + p.skill.hantverk/ELD.tandSkill + intelligens/ELD.tandInt) × istiden × kolet × den blöta veden. Det finns ingen färdighet Eldkonst. Stycket Tänddon i samma flik säger "hantverket, intelligensen …", så det är bara punkten under Byggt nu som är fel.

**elden-4** (stämmer inte, litet)  
Kod: `src/sim/typer.ts, IGNITERS (raden bagborr)`  
Dokumentet: Bygga, odla och äta, Eld och eldstäder, tabellen Tänddon: "Bågborr | 0,2 | ungefär 3 | 2 hö, 1 pinne | 2 min | 60 försök"  
Fynd: IGNITERS har chance: 0.13 för bågborren. Kommentaren säger "ungefär tre försök där flintan tar tretton". Det stämmer med tabellens antal försök men inte med grundchansen 0,2. Flintans 0,035 och eldstålets 0,45 stämmer.  
Prövaren: typer.ts 605: bagborr chance: 0.13. Tabellen Tänddon säger att grundchansen per försök för Bågborr är 0,2. Flintan (0,035) och eldstålet (0,45) stämmer med tabellen. Med tändningens multiplikator, som ger flintan ungefär tretton försök, blir både 0,13 och 0,2 "ungefär 3" försök, så kolumnen med antal försök avgör inte vilket tal som gäller. Grundchansen skiljer sig ändå.

**elden-5** (stämmer inte, litet)  
Kod: `src/sim/eld.ts, takeFuel(), giveBack(), fuelStock()`  
Dokumentet: Bygga, odla och äta, Eld och eldstäder, Byggt nu: "Bränsle är ved och grenar. Invånarna tar ved först och sedan grenar. Får bränslet inte plats på elden går det tillbaka till förrådet som grenar."  
Fynd: Bränslet är alla saker med fältet bransle i SAKER (också torven, steg 16.3.122). takeFuel tar först det tändmaterial som ligger över tändningens buffert (grenarna, tandOver) och sedan i bransleSlag-ordningen. giveBack ger tillbaka samma hela saker till samma ägare (tog), annars hela vedträn som ved och resten som grenar, inte allt som grenar.  
Prövaren: Bränslet är alla saker med bransle i SAKER (bransleSlag i saker.ts). takeFuel (eld.ts 166–180) tar först det tändmaterial som ligger över buffertarna (tandOver, alltså grenarna) och sedan i bransleSlag-ordningen. Ved tas alltså inte alltid först. giveBack (193–209) ger tillbaka samma hela saker till samma ägare när tog finns, annars hela vedträn som ved och resten som grenar. Dokumentets "ved först, sedan grenar" och "tillbaka som grenar" är den gamla ordningen.

**elden-6** (delvis, märkbart)  
Kod: `src/sim/brasor.ts, stepBrasor(); src/sim/eld.ts, skots(); src/sim/eldflytt.ts, stepEldFlytt()`  
Dokumentet: Bygga, odla och äta, Fler lägereldar (steg 2.9.1 och 4.5.6.8): "Det som driver att en till tänds: byn har vuxit så att alla inte får plats i värmen, eller husen ligger långt från elden; det finns gott om ved, och när veden tryter släcks den extra elden först; kyla och vinter gör en andra eld mer värd; en grupp eller familj med låg gemenskap med resten vill ha en egen eld; och när elden har slocknat utan glöd eller kol tänds den nya där det passar bäst då, nära hus, ved och vatten."  
Fynd: stepBrasor räknar bara sovplatser längre än BRASA.langt från alla eldar (minst BRASA.grupp stycken nära varandra). Om alla får plats i värmen räknas inte. Kylan är en tröskel (coldOf > BRASA.kyla) och väger inte in i viljan (vill = grupp / gruppFull). Gemenskapen är byns sed, som kortar avståndet för alla; en grupps gemenskap med resten räknas inte. När veden tryter sköts de eldar som flest använder (skots, sorterat på brukare), inte den första före den extra. En slocknad eld utan glöd eller kol flyttas aldrig: den tänds på samma plats, och eldflytt flyttar bara när ett hus behöver platsen eller byn vuxit ifrån elden.  
Prövaren: stepBrasor (brasor.ts 74–100) räknar bara sovplatser längre än langt() från alla eldar, i en grupp av minst BRASA.grupp. Om alla får plats i värmen räknas inte. Kylan är bara en tröskel (coldOf > BRASA.kyla), och vill = grupp/gruppFull. Gemenskapen är byns sed, som kortar avståndet; en grupps gemenskap med resten räknas inte. skots (eld.ts 563–569) sköter de eldar som flest använder, inte nödvändigtvis den första före den extra. stepEldFlytt (eldflytt.ts 69–85) flyttar bara när ett hus behöver platsen eller byn vuxit ifrån elden, aldrig för att den slocknat utan glöd.

**elden-7** (delvis, litet)  
Kod: `src/sim/steg.ts, arrive() (tk.act === 'elda')`  
Dokumentet: Bygga, odla och äta, Eld och eldstäder, Byggt nu: "Hen hämtar en famn ved (högst 3), och en i taget gör det vid varje eld."  
Fynd: Det finns inget tak på 3. Mängden är min(det elden vill ha minus det som ligger på, capacity / viktOf('ved'), det hen får ta). Med vedens vikt 5 och capacity = 2·(5 + styrka/2) blir det mellan ungefär 2 och 6 vedträn efter styrkan, upp till eldstadens max. Människan-fliken ("bär så mycket ved elden vill ha och hen orkar") stämmer med koden.  
Prövaren: steg.ts 1270: n = floor(min(fireWant − e.fuel, capacity/viktOf('ved'), bransle)), och det finns inget tak på 3. capacity = 2·handOrkar (lager.ts 1559), där en normalstark vuxen orkar 10 per hand, och veden väger 100/20 = 5. Det blir ungefär 4 vedträn för en normal vuxen och mer för en stark. "En i taget vid varje eld" stämmer (upptagen i eldaVal), men "högst 3" gör det inte.

**elden-8** (delvis, litet)  
Kod: `src/sim/eldflytt.ts, flyttaElden()`  
Dokumentet: Bygga, odla och äta, Eld och eldstäder: "Elden flyttas (v116). … flyttar en vuxen elden på dagen: den släcks, stenarna bärs till en fri plats (ingen vägg inom 2 rutor), grillen följer med och elden tänds igen med flinta."  
Fynd: Brann eller glödde elden bärs glöden med: emberUntil = now + ELD.glodTim * HOUR på den nya platsen, och den som lägger på ved blåser liv i den utan att tända (addFuel). Bara en släckt eld tänds om, och då med byns bästa tänddon eller en brand, inte bara med flinta.  
Prövaren: flyttaElden (eldflytt.ts 102–103): brann eller glödde elden, får den nya platsen emberUntil = now + ELD.glodTim*HOUR. Glöden bärs alltså med och kan blåsas liv i (addFuel); elden tänds inte om med flinta som en del av flytten. En släckt eld tänds sedan av raden tanda med byns tänddon. Dokumentets "tänds igen med flinta" stämmer inte längre.

**elden-9** (delvis, litet)  
Kod: `src/sim/varme.ts, SVALKA och svalkaSatt(); src/sim/val.ts, raden svalka`  
Dokumentet: Bygga, odla och äta, Eld och eldstäder: "Värmen styr lite (v121). Den som är för varm (över 1,3, idealet är 1) tar av sig varma kläder, får tanken För varm och vill bada, men arbetar som vanligt. Först över 1,7 (KROPP.extremVarm) lämnar man arbetet för att svalka sig i skuggan."  
Fynd: KROPP.forVarm (1,3) styr tanken, svetten och lusten att bada, men inte avklädningen. Plaggen väljs i valet efter temperaturen, utan gräns (som Människan-fliken säger). Över 1,7 tar raden svalka (nivå 2) det bästa sättet i SVALKA: skuggan, huset, samlingshuset, badet eller att ta av sig ett plagg, inte bara skuggan.  
Prövaren: KROPP.forVarm (folk.ts 33) används för tanken (vader.ts 75, steg.ts 936), svetten (steg.ts 898), badet (val.ts 1953) och skuggan i solen (val.ts 275). Avklädningen i stepKlader (utrustning.ts 349–353) går efter plaggPoang och temperaturen ute, inte efter kroppens värme över 1,3. Över extremVarm väljer svalkan det bästa av SVALKA (varme.ts 178–203): skuggan, huset man sover i, samlingshuset, badet eller att ta av ett plagg. Det är inte bara skuggan.

**elden-10** (särfall, litet)  
Kod: `src/sim/eld.ts, forageItems(), tandPaRutan(), tandPlocka()`  
Dokumentet: Bygga, odla och äta, Eld och eldstäder, Byggt nu: "Insamlare hittar flinta (ovanlig, oftast vid stenarna), stenar till eldringen, hö och små pinnar när förrådet behöver det."  
Fynd: Valet av tändmaterial går genom registret tandSlag, men insamlingen nämner sakerna vid namn: forageItems har en egen rad för 'torrgras' (ELD.hoTakt) och en för 'grenar' (ELD.grenarTakt). tandPaRutan och tandPlocka grenar på k === 'torrgras' och behandlar allt annat som kvistar. Ett nytt tändmaterial i registret skulle aldrig samlas, eller räknas som kvistar på rutan.  
Prövaren: forageItems (eld.ts 641–642) har en egen rad för 'torrgras' och en för 'grenar' med var sin takt. tandPaRutan (682) och tandPlocka (695) grenar på k === 'torrgras' och behandlar allt annat som kvistar. tandSlag läser registret (forradsmal.ts 249), men ett tredje tändmaterial skulle aldrig samlas här, eller räknas som kvistar på rutan. Med dagens två material märks det inte i spelet, men det är ett särfall mot registret.

**elden-2-1** (delvis, märkbart)  
Kod: `src/sim/eld.ts, eldarFor, hemEld och sitterVid (anropas från stepFire, eldaVal och tandaVal)`  
Dokumentet: Bygga, odla och äta, Eld och elden > Glöden, nävern och ljuset > Varje eld har sina egna: "Önskan om ved på en eld räknas bara från dem som använder den: de som är vakna och nära, i samma rum för en eld inne, och den som lagar mat över den."  
Fynd: eldarFor tar alltid med hemelden, alltså den eld vars sovplatser personen ligger närmast (Fire.folk i brasor.ts), var personen än befinner sig. Den som arbetar långt ute i skogen lägger alltså fortfarande sin önskan (frysa, kylan ute) på hemelden. Nära räknas bara som avståndet ELD.vidR (4 rutor) i sitterVid. Rummet prövas aldrig för en eld inne: den som står bakom väggen räknas, och den som är längre bort i samma stora rum räknas inte.  
Prövaren: eldarFor (eld.ts 540) = hemEld(s,p) eller sitterVid. hemEld (240) är den eld vars Fire.folk innehåller p, annars s.fire, var p än befinner sig. stepFire (549–553) lägger alltså den vakna personens önskan, med den egna kölden, på hemelden också när hen är långt borta. sitterVid (242–245) prövar bara avståndet ELD.vidR till personen eller målet och prövar aldrig rummet för en eld inne. Dokumentet säger "vakna och nära, i samma rum för en eld inne".

**elden-2-2** (stämmer inte, märkbart)  
Kod: `src/sim/forradsmal.ts, MATERIALMAL.torrgras.min (och kallt)`  
Dokumentet: Bygga, odla och äta, Eld och elden > Glöden, nävern och ljuset > Varje eld har sina egna: "Inget extra lager tändmaterial samlas inför vintern; hur stora lagren är bestämmer ledarens påbud."  
Fynd: Höets minsta mängd (tändmaterialet 'grass') multipliceras med FORRAD.kyla (1,5) när kallt(s) gäller, det vill säga inför och under istiden (kallTid), eller när det är kallt ute. Byn samlar alltså ett extra lager tändmaterial inför vintern, oberoende av påbudet. Steg 13.8.6 i Färdplanen ("kylan höjer höets buffert som reserv till elden") säger samma sak som koden, så dokumentet säger här emot sig självt.  
Prövaren: forradsmal.ts 213: torrgras.min = tand(s) × (kallt(s) || coldOf(temperature(s)) > 0 ? FORRAD.kyla : 1), där kallt = kallTid(ageIndex(s)) (rad 172), och kommentaren säger "kylan höjer reserven till elden (steg 13.8.6)". Byn samlar alltså mer hö inför och under istiden. Dokumentets "Inget extra lager tändmaterial samlas inför vintern" stämmer inte med koden och säger emot steg 13.8.6.

**elden-2-3** (delvis, märkbart)  
Kod: `src/sim/ljus.ts, facklaVal (anropas från chooseTask i val.ts och turSteg i steg.ts)`  
Dokumentet: Bygga, odla och äta, Eld och elden > Glöden, nävern och ljuset > Facklan: "Den som går ut i mörkret utanför ljuset (till latrinen, vakten, den som arbetar ute på natten) tänder en vid elden om byn har facklor."  
Fynd: facklaVal tänder genast en ledig fackla (friFackla) åt personen där hen står, så snart någon eld någonstans brinner (nagonEld). Hen behöver inte gå till elden eller dit facklan ligger. Den som står ute i mörkret långt från byn får alltså en tänd fackla i handen direkt.  
Prövaren: facklaVal (ljus.ts 156–168): behöver p ljus (behoverLjus: mörkt där hen är eller dit hen går) och brinner någon eld någonstans (nagonEld), får friFackla genast tand = p.id. Ingen gång till elden eller dit facklan ligger krävs, och facklan lyser sedan där p står (LJUSKALLOR.fackla). Den anropas också i turSteg (steg.ts 1189) mitt ute i mörkret. Dokumentet säger "tänder en vid elden".

**elden-2-4** (särfall, litet)  
Kod: `src/sim/varme.ts, VARMA, raderna tandmat och ved`  
Dokumentet: Bygga, odla och äta, Eld och elden > Glöden, nävern och ljuset > Varje eld har sina egna: "Det gäller alla eldstäder lika, och den första elden är inte särskild."  
Fynd: Raderna för att hämta tändmaterial och ved räknar värmen med l.s.fire, alltså den första lägerelden. Raden ved jämför dessutom förrådet med den första eldens maxFuel. Det görs också för den som hör till en annan lägereld eller härd. Raderna elda och tanda frågar däremot personens egna eldar (eldarFor).  
Prövaren: varme.ts 108: raden tandmat räknar l.ny(l.s.fire, …). Rad 115: raden ved har villkoret fuelStock < hearthOf(l.s.fire).maxFuel och räknar l.ny(l.s.fire, …). Båda använder alltså den första elden också för den som hör till en annan lägereld eller härd, medan elda och tanda använder eldarFor. Det bryter mot "den första elden är inte särskild". Skillnaden i spelet är liten (värdet av turen och en tröskel).

**elden-2-5** (delvis, litet)  
Kod: `src/sim/ljus.ts, morkaPlatser`  
Dokumentet: Bygga, odla och äta, Eld och elden > Glöden, nävern och ljuset > Uppsatta facklor: "Byn vill också ha ljus över hela sitt område: där en del av byn ligger längre än en facklas sken från elden och de uppsatta facklorna sätts en fackla upp."  
Fynd: Gränsen är ett fast tal i koden, FACKLA.r × 1,5 = 18 rutor, och inget balanstal. Den är varken facklans räckvidd (12) eller skenet så som dokumentet definierar det (räckvidden gånger 1 + MORKER.skenUt, alltså 15). Avståndet mäts också från alla eldar, även de som är släckta.  
Prövaren: morkaPlatser (ljus.ts 244–264): gr = FACKLA.r * 1.5 = 18 rutor, ett fast 1,5 i koden och inget balanstal. Avståndet mäts från alla eldarOf(s), också de släckta, och de uppsatta facklorna. En facklas sken är enligt dokumentet r × (1 + MORKER.skenUt) ≈ 15, och räckvidden är 12. Skillnaden är liten: färre facklor än dokumentets regel ger.

**elden-2-6** (delvis, litet)  
Kod: `src/sim/ljus.ts, LJUSKALLOR`  
Dokumentet: Bygga, odla och äta, Eld och elden > Glöden, nävern och ljuset > Ljuskällorna: "Ljuskällorna är rader i ett register med hur långt de lyser, hur länge de brinner och vad de kostar."  
Fynd: En rad i LJUSKALLOR har bara namn och en funktion kallor som ger platserna och räckvidden. Brinntiden finns i andra block (FACKLA.brinnTim, LJUS och LJUSSORTER), och kostnaden finns i RECEPT. Registret säger alltså inte hur länge en källa brinner eller vad den kostar.  
Prövaren: LJUSKALLOR (ljus.ts 61–83) har för varje rad bara namn och kallor, som ger platserna och räckvidden r. Brinntiden finns i FACKLA.brinnTim, LJUS och LJUSSORTER, och kostnaden i RECEPT. Registret säger alltså inte hur länge en källa brinner eller vad den kostar, som dokumentet säger. Det märks inte i spelet. Det gäller registrets form.

## Sorteringen

**elden-1**: Dokumentet rättat. Bygga, odla och äta, Eld och eldstäder, Byggt nu: "glöder elden i en timme" blev "glöder elden i 12 timmar (ett halvt år i spelet)". Steg 6.3.2 (v417, avbockat) säger 12 timmar, och det gör också stycket Glöden.

**elden-2**: Steg 16.3.203.

**elden-3**: Dokumentet rättat. Bygga, odla och äta, Eld och eldstäder, Byggt nu (stycket Tändning med flinta): "påverkas av färdigheten Eldkonst och intelligens" blev "påverkas av hantverket och intelligensen ... Eldandet är ingen egen färdighet." Steg 3.10.8 (v190, avbockat) och kommentaren i tandChans säger samma sak.

**elden-4**: Dokumentet rättat. Bygga, odla och äta, Eld och eldstäder, tabellen Tänddon: bågborrens grundchans 0,2 blev 0,13. Steg 10.6.13 (v528) och tabellens egen kolumn säger ungefär 3 försök, och det ger 0,13 när flintan med 0,035 tar ungefär 13. Med 0,2 vore det ungefär 2. Koden har alltid haft 0,13. Byggda steget 10.6.13 säger fortfarande "flintans sexton" (före ändringen till 0,035); det rördes inte.

**elden-5**: Dokumentet rättat. Bygga, odla och äta, Eld och eldstäder, Byggt nu (stycket Bränsle): texten säger nu att bränsle är allt som har ett bränslevärde på sin rad i SAKER (ved, grenar och torv). Invånarna tar först de grenar som ligger över det tändningen behöver och sedan i bränslets ordning (det torra före det blöta, det som värmer mest först). Det som inte får plats går tillbaka som samma hela saker till samma ägare. Det följer de byggda stegen 16.3.122, 12.1.52 och 12.1.215.

**elden-6**: Kort gg7 på Frågor och val.

**elden-7**: Dokumentet rättat. Bygga, odla och äta, Eld och eldstäder, Byggt nu: "Hen hämtar en famn ved (högst 3)" blev "Hen hämtar så mycket ved som elden vill ha och hen orkar bära, i hela vedträn". Steg 10.2.7 (v526) tog bort regeln om en famn i taget. "En i taget vid varje eld" står kvar; koden gör så (fylls i varme.ts).

**elden-8**: Dokumentet rättat. Bygga, odla och äta, Eld och eldstäder, stycket Elden flyttas (v116): "den släcks ... och elden tänds igen med flinta" blev att glöden bärs med och glöder på den nya platsen i 12 timmar (ett halvt år i spelet), så att den som lägger på ved blåser liv i den. En släckt eld tänds som andra eldar, med byns bästa tänddon eller en brand. Det följer kodens kommentar om steg 10.2.8 och de byggda stegen 10.6.12 och 10.6.13.

**elden-9**: Dokumentet rättat. Bygga, odla och äta, Eld och eldstäder, stycket Värmen styr lite (v121): plaggen väljs efter temperaturen utan någon egen gräns. Över 1,7 svalkar man sig på det sätt som gör en svalast de närmaste timmarna: i skuggan, i ett hus, i samlingshuset, i vattnet eller genom att ta av sig ett plagg (registret SVALKA). Det följer steg 13.8.1 (v536).

**elden-10**: Steg 16.3.204.

**elden-2-1**: Steg 16.3.205.

**elden-2-2**: Dokumentet rättat. Bygga, odla och äta, Eld och elden > Glöden, nävern och ljuset > Varje eld har sina egna: "Inget extra lager tändmaterial samlas inför vintern" blev att höets buffert är 1,5 gånger större inför och under istiden och när det är kallt ute (FORRAD.kyla), som en reserv till elden (steg 13.8.6). I övrigt bestämmer ledarens påbud hur stora lagren är. Steg 13.8.6 (v536) är byggt och yngre än 6.3.1 (v417).

**elden-2-3**: Steg 16.3.206.

**elden-2-4**: Steg 16.3.207.

**elden-2-5**: Dokumentet rättat. Bygga, odla och äta, Glöden, nävern och ljuset > Uppsatta facklor: "längre än en facklas sken från elden och de uppsatta facklorna" blev "längre än en och en halv facklas räckvidd (18 rutor) från en eldplats eller en uppsatt fackla ... (steg 16.1.142)". Steg 16.1.142 säger FACKLA.r × 1,5 och är byggt i koden (commit 45b3156a med kommentaren i ljus.ts) men står inte avbockat i Färdplanen; det bör bockas av. Att 1,5 är ett fast tal i koden och inget balanstal ändrar inte vad spelet gör.

**elden-2-6**: Inget behövs. Det betyder inget i spelet. Ljuskällorna är ett register (LJUSKALLOR, steg 6.3.4) med plats och räckvidd. Brinntiderna står i samma fil (FACKLA, LJUS och LJUSSORTER i ljus.ts) och kostnaden i RECEPT, där alla recept hör hemma enligt principen om ett ställe per sak. En ny ljuskälla blir ändå en rad där och ett recept.

