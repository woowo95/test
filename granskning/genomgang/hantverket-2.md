# Hantverket, stationerna och kvaliteten, andra varvet: 9 fynd som höll

Genomgångens Leta för delen hantverket: 36 påståenden prövades, 11 fynd, 9 höll mot prövaren. Sorteringen (dokumentet rättas, steg sist i 16.3 eller kort på Frågor och val) skrivs in här när den är gjord.

**hantverket-v2-1** (stämmer inte, märkbart)  
Kod: `src/sim/forradsmal.ts, nyBrist (sista grenen); src/sim/projekt.ts, koKrok.harKo och koKrok.vid; KO-raderna (satKo) i matlagning.ts, brann.ts, brygg.ts och skrift.ts`  
Dokumentet: Bygga, odla och äta, Arbetsstationer och möbler, Vad en station som saknas är värd (steg 16.1.157): "En station som ingen skulle använda är inte värd något bara för att den saknas." och "Bakugnen, kokgropen, rökeriet, blästerugnen, brunnen, scenen och skrivpulpeten har ännu inget eget mått och räknas som saknade tills byn har en."  
Fynd: Bakugnen, kokgropen, rökeriet, blästerugnen och skrivpulpeten har ett mått sedan 16.3.159: KO räknar arbetet för baka, gropa, roka, blasa och skriva i minuter, och koKrok.vid lägger ihop det. Men harKo frågar bara om ett projekt görs vid stationen, inte om den har en rad i KO eller djur som väntar, så nyBrist ger full brist 1 fast måttet kan vara 0. Detsamma gäller slaktbänken, grillen och bryggkaret (KO för grilla, brygga och tappa, djuren i koKrok.vid), som inte ens står i dokumentets lista.  
Prövaren: Koden stämmer med beskrivningen. nyBrist (forradsmal.ts:537) ger 1 när harKo är falskt, och harKo i projekt.ts:546 ser bara på projektens ko, inte på KO eller djuren som koKrok.vid (rad 547–563) räknar. Inget projekt har grilla, brygga, tappa, slakta, rensa, baka, gropa, roka, blasa eller skriva i sin ko, så en saknad slaktbänk, grillställning eller bryggkar får full brist också när inget väntar. Det bryter mot huvudregeln 'En station som ingen skulle använda är inte värd något'. Förbehåll: för bakugnen, kokgropen, rökeriet, blästerugnen och skrivpulpeten säger dokumentet uttryckligen att de räknas som saknade tills byn har en, så där följer koden texten. Det som är föråldrat är motiveringen 'ännu inget eget mått', eftersom måttet finns sedan 16.3.159. Tydligast är felet för slaktbänken, grillen och bryggkaret, som inte står bland undantagen.

**hantverket-v2-2** (särfall, litet)  
Kod: `src/sim/stationer.ts, BARBAR och raden som sätter d.vikt`  
Dokumentet: Bygga, odla och äta, Arbetsstationer och möbler, Vikten och flytten (steg 16.1.158–16.1.159): "Möblerna som en vuxen orkar bära väger som sitt material: mattorna, kistan, vaggan, hyllorna, sängen, halmbädden, gudabilden, bordet och skrivpulpeten."  
Fynd: Vikterna är en handskriven lista med möblernas namn (BARBAR) och räknas inte ur av och viktOf. Sedan materialens vikter står i kilo i saker.ts stämmer listan inte: halmbädden har 12 men 4 hö och 2 grenar väger 1,8, och hyllan och redskapsstället har 5 men en planka och ett rep väger 2,5. En möbel som inte står i listan får minst 40 kilo och går aldrig att bära, vad den än är gjord av (fyrfatet är 3 lera, 6 kilo, och kubben 1 virke, 16 kilo).  
Prövaren: stationer.ts:572–573: BARBAR är en handskriven lista per möbelnamn, och allt annat får minst STATION.tung = 40 kilo. Halmbädden är 4 hö och 2 grenar à 0,3 kilo, alltså 1,8 kilo mot listans 12. Hyllan är 1 planka (2) och 1 rep (0,5), alltså 2,5 mot 5. Dokumentet säger att de väger som sitt material. Liten betydelse: alla i listan går ändå att bära. Fyrfatet och kubben står inte i dokumentets lista över bärbara möbler, så den delen är bara en följd av golvet på 40 kilo.

**hantverket-v2-3** (delvis, litet)  
Kod: `src/sim/stationer.ts, STATIONER.smedja.delar, nastaAv och rivDel`  
Dokumentet: Bygga, odla och äta, Arbetsstationer och möbler, Stationer i flera delar (steg 9.4 och 12.1.17): "Varje del är ett eget bygge med eget material och egen arbetstid (12.1.17)"  
Fynd: Örtköket och fångstbänken har av och min på varje del, men smedjans delar (Ässjan och Städet) har bara namn, bild och storlek. Ässjan tar därför hela smedjans material när den börjar (nastaAv faller tillbaka på d.av), och städet byggs utan material (dl[i]?.av ?? {}). Rivs en av smedjans delar med rivDel kommer inget material tillbaka, och den byggs upp igen gratis. Tiden delas lika mellan delarna (delMin).  
Prövaren: STATIONER.smedja.delar har varken av eller min. nastaAv ger hela d.av för den första delen och {} för städet, och delMin delar tiden lika. rivDel går igenom dl.av ?? {} och ger inget tillbaka, och den rivna delen byggs sedan upp utan material. Dokumentet säger att varje del är ett eget bygge med eget material och egen arbetstid, och Färdplanen 16.1.166 räknar smedjan som en station i delar.

**hantverket-v2-4** (stämmer inte, litet)  
Kod: `src/sim/teknik.ts, raden fyrfat (effekt)`  
Dokumentet: Bygga, odla och äta, Arbetsstationer och möbler, Fyrfatet: "Det värmer 2,5 rutor och kastar gnistor som härden, tre tiondelar så många som lägerelden (13.1.10)."  
Fynd: Elden räknar rätt (HARD_GNISTOR), men texten som spelaren läser i teknikens inforuta säger fortfarande "och det gnistrar nästan inte", från tiden före 13.1.10. Spelet säger alltså att fatet nästan är ofarligt, fast det kan tända ett hus som härden kan.  
Prövaren: teknik.ts:273 har effekten 'och det gnistrar nästan inte', medan ELDSTATIONER.fyrfat i mobler.ts:272 har gnistor: HARD_GNISTOR och brand.ts:419 låter fatet gnistra som härden. Texten är kvar från före 13.1.10.

**hantverket-v2-5** (delvis, litet)  
Kod: `src/sim/skrift.ts, skrivKlar (nTools(s, 'penna') > 0 och wearTool); src/sim/handlingar.ts, raden skriva`  
Dokumentet: Bygga, odla och äta, Arbetsstationer och möbler, Fjäderpennan: "Den ligger på en redskapsplats vid skrivpulpeten, och byn vill ha en penna per pulpet. Det som skrivs med penna får 0,1 högre chans till bra kvalitet, också vid elden." (jfr Hämtningen: "Inget flyttas av sig självt. Den som tar något ur förrådet tar det ur en stack hen står vid, inom två rutor")  
Fynd: Handlingen skriva har inget redskap, så ingen tar eller hämtar pennan. När bladet är klart frågar koden bara om det finns en penna någonstans i byn. Då får bladet tillägget 0,1, och pennan slits där den ligger, också när skrivaren sitter vid elden långt från pulpeten eller när flera skriver samtidigt med samma enda penna.  
Prövaren: skrivKlar (skrift.ts:528–530) frågar bara nTools(s, 'penna') > 0, alltså om byn har en penna någonstans, ger tillägget och sliter på den. Raden skriva i handlingar.ts har inget redskap, och inget annat ställe tar eller hämtar pennan. Att tillägget gäller också vid elden är rätt enligt dokumentet, men skrivaren behöver aldrig ha pennan, och flera kan dela på en samtidigt.

**hantverket-v2-2-1** (saknas, märkbart)  
Kod: `src/sim/lager.ts, load; src/sim/utrustning.ts, paSigVikt; src/sim/saker.ts, viktOf`  
Dokumentet: Bygga, odla och äta, Arbetsstationer och möbler, Den stora krukan: "Full väger den krukans vikt och innehållets, och styrkan avgör om någon orkar bära den, med en hand eller båda (Arbetstakten och det man bär: Vikt)." Samma flik, Vätskor och behållare: "En full behållare väger sitt eget och sitt innehåll (Vikt)."  
Fynd: Bördan och det man har på sig räknar bara viktOf(g.k), sakens egen vikt; innehållet (Ting.inne) räknas aldrig och vätskorna har ingen vikt. En stor lerkruka med 10 delar väger 2, precis som en tom, och en full tunna väger 6.  
Prövaren: load (lager.ts:1617) och paSigVikt (utrustning.ts:297) lägger ihop viktOf(k), och viktOf är bara SAKER[k].vikt. Ingen kod räknar Ting.inne i vikten. Dokumentet säger på två ställen att en full behållare väger sitt eget och sitt innehåll, och Färdplanen har inget obyggt steg för det.

**hantverket-v2-2-2** (stämmer inte, litet)  
Kod: `src/sim/lager.ts, newZone, bristSort och satSort`  
Dokumentet: Bygga, odla och äta, Förvaring och lager (steg 2), Lagerplatserna: "När byn får sin andra lagerplats sorteras förrådet: maten för sig i Matförrådet och materialet för sig i Materiallagret. Fler lagerplatser tar emot allt."  
Fynd: Den första lagerplatsen blir Matförråd, men den nya får den sort som har flest högar utan plats (kan bli vedlager eller redskapsförråd) eller ingen sort alls. Den tredje och senare får en sort på samma sätt. Koden följer stycket Sorteringen i förrådet (16.1.168), så dokumentet säger emot sig självt.  
Prövaren: newZone (lager.ts:1548–1552) gör den första platsen till Matförråd, men den nya får bristSort, som kan bli ved, redskap eller mat, eller ingen sort alls. Senare platser får också en sort. Stycket Lagerplatserna säger Materiallagret och att fler lagerplatser tar emot allt. Koden följer det andra stycket, Sorterna i Sorteringen i förrådet: 'En ny lagerplats får den sort som saknar mest plats'. Dokumentet säger alltså emot sig självt, och det är stycket Lagerplatserna som bör skrivas om, inte koden.

**hantverket-v2-2-3** (delvis, litet)  
Kod: `src/sim/lager.ts, newZone, satSort, bytSort och zonVarde`  
Dokumentet: Bygga, odla och äta, Förvaring och lager (steg 2), Lagerplatserna: "Varje lagerplats har en prioritet, och matförrådet har den högsta. Den som lägger ner något lägger det i den lagerplats med högst prioritet som tar emot slaget"  
Fynd: Prioritet 2 sätts bara på byns första lagerplats vid den första uppdelningen. Ett senare matförråd får 0, och när ett lager byter sort följer den gamla prioriteten med till den nya sorten. Platsen väljs efter zonVarde: prioriteten minus avståndet till byns mitt gånger hur ofta slaget hämtas.  
Prövaren: prio 2 sätts bara på z0 vid den första uppdelningen i newZone. En senare lagerplats får 0 också när bristSort gör den till matförråd, och satSort och bytSort rör inte prio, så prioriteten följer med när sorten byts. zonVarde (rad 716) är prio minus avståndet gånger hur ofta slaget hämtas. Liten betydelse, eftersom allows ändå bara släpper in sortens egna saker i en sorterad plats.

**hantverket-v2-2-4** (delvis, litet)  
Kod: `src/sim/lager.ts, hemForvarRuta och hemSpot; src/sim/stationer.ts, STATIONER (forvar.privat)`  
Dokumentet: Bygga, odla och äta, Sorteringen i förrådet, Ägarens saker: "Det en person eller familj äger helt läggs helst i deras egen kista eller hylla där de sover, och bärs hem när det finns plats där."  
Fynd: Bara förvaring med forvar.privat räknas, och det har bara kistan (samt familjens förrådsrum). En hylla där familjen sover tar aldrig emot familjens saker på det sättet.  
Prövaren: hemForvarRuta (lager.ts:756) kräver forvar.privat, som bara kistan har (stationer.ts:336). hemSpot provar bara kistorna och familjens förrådsrum. Hyllan har forvar utan privat och ställs i lagret, så den tar aldrig emot ägarens saker där hen sover. Dokumentet säger 'kista eller hylla där de sover'.

## Sorteringen

- **hantverket-v2-1**: Steg 16.3.521
- **hantverket-v2-2**: Steg 16.3.522
- **hantverket-v2-3**: Steg 16.3.523
- **hantverket-v2-4**: Steg 16.3.524
- **hantverket-v2-5**: Steg 16.3.525
- **hantverket-v2-2-1**: Steg 16.3.526
- **hantverket-v2-2-2, hantverket-v2-2-3**: Dokumentet rättat. Bygga, odla och äta, Lagerplatserna. Steg 16.1.168 och 16.1.175 är byggda (v548) och ändrade saken. Texten säger nu att den första lagerplatsen blir Matförrådet, att den nya och alla efter den får sorten som saknar mest plats eller ingen sort, och att en sak läggs där värdet är högst: platsens prioritet minus avståndet till byns mitt gånger hur ofta slaget hämtas. Prioriteten hör till platsen och inte till sorten: ett förrådshus går före den första lagerplatsen, som går före de andra ute. Bärlistans rad säger nu högre värde i stället för högre prioritet.
- **hantverket-v2-2-4**: Dokumentet rättat. Bygga, odla och äta, Sorteringen i förrådet, Ägarens saker. Det byggda steget 16.1.174 (v548) säger att det byggdes med familjens kistor och inte hyllor, och 16.3.26 gav familjen ett förrådsrum. Texten säger nu att sakerna läggs i ägarens egen kista där hen sover eller i familjens förrådsrum.
