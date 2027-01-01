# Väntande tester

## Steg 11.1.69 Gånganimationen (görs från MacBooken, med Mac minin)

- Bilden avgör redan själv om någon går (riktning() och stalle() i ui/manniskor.ts, sedan steg 10.2.55): benen rör sig när personens plats i bilden (platsAv, utan knuffarna) flyttat sig mer än 1e-4 rutor sedan förra bilden. Ändå syns folk gå på stället.
- Leta grundorsaken i det levande spelet: troligen flyttar platsAv sig lite hela tiden för den som står still (sträckan räknas om när aktiviteten väljs om, eller interpolationen mellan slagen följer en liten flytt i simuleringen). Logga platsAv per bild för en som står still.
- Vakten i testerna (larm när någon ritas med gånganimationen utan att ha flyttat sig) kräver att figurerna ritas: kör den i webbläsaren som `npm run utseende` gör, gärna på Mac minin över natten.

## Frågor till Björn (från natten till 20 november)

- Benspaden görs inte längre i någon av testbyarna på 50 dygn (50 år i spelet, sju veckor i verkligheten): benen går först till sylen, nålarna och snarorna. Den står nu bland det sällsynta i testet. Ska benen räcka till spaden tidigare (en sak för fasens Balans), eller är det rätt att den kommer sent?
- Att grunda en värld med 400 års förhistoria tar ungefär 45 s datortid. Det märks när en ny by grundas. Går det bra, eller ska förhistorien räknas medan spelet redan visas?
- Steg 12.1.11 (vägarna i världen snabbare) säger att det inte ändrar spelet, men bara en av de tre delarna gör det. Vägarna slås nu upp per par i stället för att letas i en lista (byggt, samma spel). De två andra delarna ändrar spelet. Att glömma vägar ingen använt på länge gör att resans plan räknar med fågelvägen gånger omvägen tills vägen gåtts igen. Att räkna resans poäng en gång i timmen (sex minuter i verkligheten) gör att en resenär väljer på poäng som kan vara upp till en timme gamla. Ska de byggas ändå, så att spelet blir lite annorlunda, eller räcker uppslagningen per par tills mätningen (`npm run varldkostnad`) visar att resorna kostar för mycket?

## Steg 16.1.28 Ikappräkningen slutar på 100 % (mäts på MacBooken)

- Mät i webbläsaren på MacBooken med en timmes och sex timmars frånvaro: ingen lång uppgift över 200 ms mellan att stapeln står på 100 % och att sammanställningen syns (Prestanda i utvecklarverktygen). Molnet har ingen riktig webbläsare med arbetaren och sparningen.

## Steg 16.1.138 Byns del till skatten (DELNING.rik 600 → 3000)

- Värdet valdes ur de sparade testbyarna: skattelagen kommer vid en rikedom på 800–1 800, och med 3 000 är byns andel 0,4–0,7 då. Svepet i steget (`npm run jamfor -- 35 16 --svep delning.rik=1500/3000/5000`) är för långt för molnet. Kör det på MacBooken och se att ingen gräns i Gränserna för balansen bryts vid 3 000; välj annars 1 500 eller 5 000 och rätta steget.
- `npm run likhet` körs i fasens kedja.

## Steg 16.3.69 Rutornas huvud (bara gränssnittet)

- Kör `npm run samma` (spelet ska vara oförändrat) och `npm run utseende` (rutorna för hus, station, sjö och fält med styckena under huvudet i hela bredden) på den senaste committen. För långa för molnet; `ui-ren` är grön.

## Steg 16.3.70 De som funderar på en teknik (bara gränssnittet)

- Kört i molnet på commit aca06af9: `npm run samma` gav "Samma utveckling som förut" (1747 s). `npm run utseende` med FALL=dag LAGE=ljust (dator och mobil): inget larm gäller teknikens ruta (.tinfo .tank); larmen som finns (utanfor 3, rader 16, delat 15, liten 4, kontrast 14, palett 4, finger 35, tata 8, overlapp 4, avstand 2, skala 26, punkter utanför paletten på kartan) gäller andra rutor och flikar. Kör hela `npm run utseende` (alla fall och båda lägena) på MacBooken.

## Kända fel i v549, till v550

Björn sa ja den 29 december till att publicera v549 med det här kvar. Hela testlistan är inte omkörd på den sista versionen (e4c7d8766). På 40d858e9c, som bara skiljer i en mening i resedagboken, är de 28 berörda scenarierna gröna och likheten exakt i by 7 och 9.

- Röda: brand (16.3.654), bok (16.3.625), ledarstrid (16.3.619), fullaforrad i vissa slumpföljder.
- Röda sedan v549, med egna steg: grannklaner (16.3.668), hyllval (16.3.669), jaktvarde (16.3.670), kalke (16.3.671) och spjutskold (16.3.672). `faror` (192357aa, med hela 16.3.645): raden om flintan, röd i alla åtta slumpföljder på v549, är grön i alla. Fyra följder (0, 1, 3, 6) är helt gröna. I 2, 4, 5 och 7 är samma rader röda som på v549: andelen matarbete i den svältande byn mot den rika, fritiden (2, 4, 5) och redskapen när elden är släckt (4, 7). Tas i fasens Balans.
- torka (87c1b4a1, 40 minuter): alla elva egna rader är gröna, men vakten säger att en väckt by har 1 863 portioner mat och raden 1 836. Samma tecken som i vackt, vacktskog, somna och vacktutrustning (16.3.675). Kör om den när 16.3.675 är byggt.
- `lagersort` (1d647efc, med hela 16.3.674): raden om att lagerplatserna har olika sorter är röd. Bara Matförrådet har en sort, de andra 15 tar emot allt. Exakt samma rad och samma lager på dcca078f, före steget, och byn är likadan dygn för dygn i 26 dygn. Orsaken: byn har mat-, ved-, material- och redskapslager ute i de första 20 dygnen, sedan töms de in i förrådshusen och tas bort när de stått tomma ett dygn, som Lagerplatserna säger, och provet läser bara dygn 30. En provgranskare avgör om provet ska läsa sorterna varje dygn. Raderna om tiden (dygn 21 mot mediandygnet), frågeminnet och maten är gröna.
- `rivforhus` är rött i frö 6: ingen utbyggnad österut hittas där. `saljhus` är rött när köpet prövas från dygn 30: det högsta budet är 62,4 och det lägsta priset 64,7. Båda är gröna i de slumpföljder provet använder.
- Slingor i valet: ved i by 1511 (16.3.657) och betjana i by 48515 (16.3.658).
- Husprovet kan påverka byn det mäter (16.3.655), och `stallPaRutan` (16.3.656).
- Facit är inte sparat: by 1511 hann inte till dygn 50 på 150 minuter, och vakterna i by 1, 1511 och 4634 skrevs aldrig ut. Sparas i v550 när tidsgränsen är borta.
- By 88110 och 40596 är inte omkörda sedan texten om bären rättades.
- Spelet är ungefär 1,5 gånger tyngre att räkna än v548.

## Kända fel i v548, till v549

Björn sa ja den 26 december till att publicera v548 med det här kvar. Testrundan är körd på 21dba89d5: likheten (4 av 4 byar), radmatt (16 byar) och världsgranskningen (sex världar, jämförd med v547) är klara.

Kvar röda, och varför:
- tekniktimmar: 17 av 76 tekniker är röda på ae705b60. Björn har svarat att de får egna steg. Mätt i fyra byar i 35 till 60 dygn (515d6c17) saknas oftast ett led tidigt i en kedja: örtköket byggs inte (rättat i 16.3.456: byggt i 5 av 5 byar), snickarbänken byggs sällan (Balansen, 16.22.5), kälken görs inte (16.3.457), benspaden är värd noll (16.3.458) och ingen köper linfrön (16.3.459). Resten är tal till Balansen (16.22.5). Kör scenariot och `npm run teknik` igen när stegen är byggda.
- Facit är inte sparat: larmen står sist i filen.
- Världsgranskningen: gräns c (byarna blir lika varandra) röd i sex av sex världar, gräns f (datortiden) i två av sex. I v547 är båda röda i alla sex.

- hyllautanplanka: björnen och vargarna är borttagna ur provet och kravet är kvar, men provet är rött med dagens slump. Sedan steg 16.3.452 väger den som tar byns material in vad byns andra projekt behöver det till. Provet kan ändå förbli rött, eftersom hyllan väger mindre än ett bälte (se Balansen nedan).

Till fasens Balans, ur steg 16.3.417: svält, köld och svår sjukdom har nu chansen 0,5 per händelse (`foljdChans` i UPPLEVELSER) i stället för 0,3, som överflödet. Sederna rör sig därför lite oftare efter dem än förut, och trons skalor rör sig med samma chans. Se efter att byarnas seder inte dras för hårt åt ett håll av många svåra vintrar.

Till fasens Balans, ur ihopslagningen på r163-relation:
- `npm run strid` (24 byar, 35 dygn, 35 år i spelet): målet är att en del huggs av i ungefär var tjugonde strid med stenvapen (steg 16.3.367 och 16.3.369). Med 4 byar på v549 med farten (97835644, 2 timmar och 16 minuter i molnet) kraschade inget, och ett hugg träffade fel i 3 av 9 750 strider. Hur ofta en del huggs av är inte avläst, och 24 byar är inte körda.
- knapphet: grönt i 4 av 6 slumpföljder, lika före och efter ihopslagningen. I en svalt någon ihjäl, och i de andra röda fångades inga harar.
- gravvard: rött sedan hop2-ihopslagningen, men av slump: gravstolpen görs i 3 av 8 slumpföljder nu och i 5 av 8 före ihopslagningen. Den görs inom fem timmar eller inte alls på två dygn (två år i spelet), också i byar där alla lever och virket finns. Materialet och den som minns finns hela tiden (gravvardVal svarar), så frågan är varför raden i Förbättra nästan aldrig väljs efter den första dagen. Kravet är orört.

Till fasens Balans, ur mätningen av hyllautanplanka:
- De vuxna promenerar, brottas och vilar på dagen fast ett projekt är öppet och materialet finns. Hyllan stod efter 18 timmar i alla sex slumpföljder före sömnen (16.1.140), eftersom den byggdes på natten när ingen sov. Efter sömnen tog den 98 till 211 timmar i fem av sex och blev inte klar på 240 (tio dygn, tio år i spelet) i den sjätte. Det är bara sett i en by med fyra vuxna. Mät i många byar: hur stor del av den vakna dagen som går till fritid medan ett projekt är öppet och materialet finns.

- brand är rött: valvakten larmar tio gånger för den som släcker elden på en annan (hjalpaBrinnande, 200 val på en timme). Lika rött före och efter ändringen av hungern på Nöd (16.3.531), så den orsakar det inte.
- anfallet är grönt med provets slumpföljd, men i 1 av 8 andra står rövare stilla bakom en rad träd och striden tar inte slut. Det är rättat i steg 16.3.477 (37b67352), som kommer med v549, och stoppade inte v548.
- kladerforst är grönt sedan 16.3.483 (kniven kommer efter 5 timmar, kravet är 48), utan ändring av provet. Det gäller bara om 16.3.483 står kvar (kortet b16-3-larmatt).
- Till fasens Balans (16.22.5): gravvården görs efter 9–22 timmar i stället för 4 (provet gravvard, åtta slumpföljder, kravet är 48), sedan turerna slutar när förrådet räcker (22cbb533a) och ingen längre får egen ved på köpet av en för stor grentur. Se om vården dröjer för länge i riktiga byar.

Till fasens Balans, ur mätningen av klinplan (farten; scenariot prövar att rätt rum väljs och klinas):
- Mät hur ofta en by hinner klina de 15 väggarna i det bästa rummet på 48 timmar (två dygn, två år i spelet). Med husen byggda och ett förrådshus med plats över hann den i 12 av 13 körningar, men inte med dagens slump (7 av 15 väggar). I testbyn som den var hann den i 1 av 7. Medan klinan väntar föds barn, folk flyttar in och förrådet fylls, och husen för dem går före. De vuxna vilar, badar och spelar också mycket på dagen.

Till fasens Balans, ur mätningen av hyllautanplanka före och efter steg 16.3.452:
- Hyllan är värd 0,114 för byn och ett bälte 0,170 för den som saknar ett (vikterna 0,4 och 0,6 i `PROJEKT_TAL`, nästan samma kostnad). Med avdraget är bältet fortfarande värt 0,056, och det görs om inget annat eget projekt är värt mer.
- Hyllan stod inom 240 timmar (tio dygn, tio år i spelet) i 2 av 7 körningar före steget och i 3 av 7 efter (dagens slump och sex slumpföljder; dagens slump röd båda gångerna). Det sista repet var borta efter 37 timmar i sex av sju, både före och efter. Slumpföljderna ändrar bara byns slump och inte bybornas, så de första två dygnen är nästan lika i alla sju.
- Frågan till Balansen: ska en hylla i ett fullt förråd väga mer för byn än ett bälte för en person?

Till fasens Balans, ur mätningen av utlagren (599aa914 på r163-roda, tas in efter v548):
- Maten efter vintern sjönk från 228 till 121 i median i 15 byar på 35 dygn (35 år i spelet) och var lägre i 11 av dem. Ingen svalt och ingen var hungrig, varken före eller efter. Orsaken är okänd.
- Uteslutet: byn slutar inte samla för att den tror att lagret är fullt. Platsen för maten låg över målet i alla 102 mätningar i byarna 1001, 88110 och 48515, och för veden i alla utom en. De tre byarna går dessutom åt olika håll (dygn med mat i snitt: 27 till 18, 15 till 12 och 10 till 22), och folkmängden skiljer sig.

Till fasens Balans, ur mätningen av kaninjakt:
- Björnen dödade en till tre bybor på tio dygn (tio år i spelet) i fem av sex byar på liten karta, och i by 1 dog dessutom åtta och nio av våld. Då vårdar de som är kvar i stället för att skaffa mat.
- Förslag, om provet kaninjakt blir rött igen för att björnen dödat byn: kör provets by utan björnens anfall (`env: { BALANS: 'bjornmote.anfall=0,bjornmote.anfallUngar=0' }` på scenariot) med samma krav på jakten. Provet handlar om kaninjakten, och björnen prövas i sina egna prov. Väntar på Björns ja, eftersom provet ändras.

Till fasens Balans, ur mätningen av troutifran (tron som kommer med en inflyttare, `TRO.sprid` i religion.ts):
- Mätt i testbyn med frö 1511 och olika slump, sex gånger åtta dygn (åtta år i spelet, drygt en vecka i verkligheten). I fem av dem hade den troende 103–202 samtal med 11–16 personer, ungefär ett till två per par och dygn; i den sjätte 664, de flesta under ett enda dygn. Kommentaren vid talet räknar med hundratals på några dygn.
- Chansen att en som inte tror börjar tro är i snitt ungefär 5 på 10 000 per samtal och som mest 27. Summan av chanserna blev 0,04–0,17 på åtta dygn, i snitt 0,08. I samma takt tar det ungefär 100 dygn innan någon tar tron, och på 20 dygn (20 år i spelet, knappt tre veckor) händer det i ungefär var sjätte by (uträknat ur åtta dygn, inte kört).
- I två av de sex fanns ingen troende kvar efter fyra till fem dygn. I fem av sex växte en annan tro fram under tiden.
- Mät i många byar hur många dygn det tar innan en bybo börjar tro på en tro som kommit med en inflyttare. Scenariot troutifran prövar att varje länk i spridningen fungerar, inte farten.

Till fasens Balans (16.12), ur balansen före v548: varld 77274a550, 16 byar i 35 dygn (35 år i spelet, fem veckor i verkligheten):
- Gränserna hölls: ingen by dog ut, den mittersta gick från 5 till 8 invånare (sämst 3, bäst 22) och ingen svalt i den mittersta byn. Fyra byar hade fem eller färre.
- Döda, 62: kroppen gav upp 13, björn 10, varg 10, våld i byn 9, olycka 5, sjukdom 5, törst 3, rövare 3, barnsäng 2, svält 2. Två av de tre törstdöda berodde på ett fel som är rättat (16.3.549).
- "När kroppen gav upp" är den slumpvisa döden av en utsliten kropp före 60 år (KROPP.dodAlder), inte skador eller hunger. De 13 var 28 till 60 år, sju av dem över 50.
- Tre byar krympte fort, för att flera vuxna dog tätt utan att någon ersatte dem. By 96029 (14 till 5): tre av rövare på en gång, en av ålder och fyra flyttade. By 103948 (12 till 4): sju döda på tio dygn (ålder, vargar, björn, olycka, svamp), tre lämnade byn och ingen kom. By 80191 (9 till 2): tre i strid med vildsvin, två av vargar och två av svält samma dag.
- 27 lämnade sin by vid giftermål, 23 av andra skäl; 18 kom vid giftermål och 12 av andra skäl. By 8920 blev av med åtta vid giftermål och slutade på 3.

Kvar från 16.1:
- Skylten vid lagret (16.1.170, f16_lagerskylt) publiceras med bildstilen.
- Skärmbilder med `npm run utseende` för 16.1.103, 105–107, 116, 117, 136, 144, 145, 146 och 148.

## Steg 16.3.72 Värdet i .thoughts behåller sin bredd (bara gränssnittet)

- Kör `npm run samma` (spelet ska vara oförändrat) och `npm run utseende` (humörets och behovens förklaringar i personfliken, dator och mobil) på den senaste committen. För långa för molnet; scenariot `tankevarden` är grönt.

## Steg 16.3.73 Talet och ordet samtal står ihop (bara gränssnittet)

- Kör `npm run samma` (spelet ska vara oförändrat) och `npm run utseende` (Relationer i personfliken: "1037 samtal" på en rad, dator och mobil) på den senaste committen. För långa för molnet; scenariot `ui-ren` är grönt.

## Steg 16.3.74 Raden under grafen i Byns tal bryts mellan delarna (bara gränssnittet)

- Kör `npm run samma` (spelet ska vara oförändrat) och `npm run utseende` (Byns tal: datumet, tipset och "nu" under den första grafen, dator och mobil) på den senaste committen. För långa för molnet; scenariot `grafaxlar` är grönt.

## Steg 16.3.75 Mitten i listan över skador och brister får sin fulla bredd (bara gränssnittet)

- Kör `npm run samma` (spelet ska vara oförändrat) och `npm run utseende` (fliken Hälsa hos en med skador och en brist: namnen på en rad, texten till höger bryts, dator och mobil) på den senaste committen. För långa för molnet; scenariot `skaderader` är grönt.

## Steg 16.3.76 Etiketten ovanför värdet i en smal ruta (bara gränssnittet)

- Kör `npm run samma` (spelet ska vara oförändrat) och `npm run utseende` (Styret med legitimitetens delar utfällda: etiketten ovanför värdet i rutan Legitimitet på datorn, bredvid i mobilen; grannklanernas rutor och budgeten) på den senaste committen. För långa för molnet; scenariot `smalarutor` är grönt.

## Steg 16.3.77 Rutan över porträttraden (bara gränssnittet)

- Kör `npm run samma` (spelet ska vara oförändrat) och `npm run utseende` (rutan över porträttraden med porträttet längst till höger: figuren och sista raden till vänster om runstenarna, dator och mobil) på den senaste committen. För långa för molnet; scenariot `portrattruta` är grönt.

## Steg 16.3.78 Raden By ur testerna bryts mellan fälten och knapparna (bara gränssnittet)

- Kör `npm run samma` (spelet ska vara oförändrat) och `npm run utseende` (inställningarna i testläget: "+ By ur testerna" på en rad och knappen ⤒ inne i panelen, dator och mobil) på den senaste committen. För långa för molnet; scenariot `testbyrad` är grönt.

## Steg 16.3.79 Det stora porträttet i personens ruta är 128 punkter i mobilen (bara gränssnittet)

- Kör `npm run samma` (spelet ska vara oförändrat) och `npm run utseende` (personens ruta: porträttet 160 punkter på datorn och 128 i mobilen, det hen gör på en rad bredvid) på den senaste committen. För långa för molnet; scenariot `storaportrattet` är grönt.

## Röda på r163-hop2 (de korta scenarierna, cc0de39e; resten är körda efter varje ihopslagning)

- Likheten på helheten (08536401: omgång 2, varld med v548 och 16.3.557, 558, 565, 570, 598, 601 och 604; 720 timmar): by 3 (med resa), 5 och 9 är lika. By 7 är lika på eb907ffd (720 timmar).
- Strid på v549 med farten (97835644, 4 byar i 35 dygn, 35 år i spelet, ingen jämförelse med v548): inget kraschade. 11 054 strider, de flesta jakt. Rövarna vann 25 av 44 anfall, fast världen räknade med 82 % i snitt. Resten av körningen (24 byar mot v548) görs i Balansen. Att titta på där: på jakt räknas jägaren som för skadad i 152 strider utan att ha fått en skada; vargarnas strider slutar med död i 80 % av fallen (gränsen är 70); den lilla lerkrukan ligger kvar med skicket 0 (vakten redskap, i tre byar); ett baner låg i vattnet (63 larm i by 24758); och vakten för pronomen larmade för "henne" i en tävling (k_tavling, by 1001).
- Uppgraderingarna av sparade byar på r163-hop2 är numrerade 86–107 efter v548. En gren som slås ihop efter det får sina nummer flyttade till 108 och uppåt.
- forsoning (kortet b16-3-forsoning): väntar på Björns svar.
- stridplats: grön sedan 16.3.477 (37b67352). Provet är ändrat av en provgranskare: den som är på väg till sin nästa motståndare räknas inte som långt från den, men den som står still eller går av och an gör det.
- Från alla korta på ce12ee93 (1 476 gröna, 17 röda). Fyra var fel uppställda och är rättade (stanga, kista, helskala, karrad), och djurethalls var ett fel i spelet som är rättat. Kvar, jämfört med f4bd5176 (före r163-kunskap) i fyra andra slumpföljder:
  - tradorr: sämre med r163-kunskap. Röd i 8 av 9 slumpföljder efter (dc38a171), i 4 av 9 före. Vargarna vid den stängda dörren.
  - brinner och forsonsed: slump, röda i den vanliga följden men gröna i fyra andra. Före var de röda i den vanliga, och forsonsed dessutom i 1 av 4 andra.
  - Gröna i den vanliga slumpföljden under omgång 2, men inte körda i andra följder än: kudde, linstart, verkstad, verkstadshylla, utlager, stalle och flagga. De var slumpkänsliga förut: blir ett rött i testrundan, kör `npm run foljder` på det före och efter 97b129ed.
- kalkesten: rött i ungefär hälften av slumpföljderna, också före ihopslagningen 97b129ed. Byn bygger hus och trägolv och lägger ingen sten. Byggs i 16.3.595.
- handlarlast: rött med rätta i en del slumpföljder. Handlarens karta kommer ur intet. Rättas i 16.3.600.
- ledarstrid: kan vara röd tills 16.3.619, också i v548. Vännen som skyddar ledaren tar bara ungefär 2 % av slagen, och på 6 000 strider träffas ledaren 0,6 % mer sällan.
- fullaforrad: röd av slump i slumpföljd 4 och 9 på raden "i byn vars förråd ligger mellan bufferten och taket fylls maten eller veden på", också utan r163-jagtak.
- bok (16.3.228): raden om att någon i en by hinner lära sig en teknik ur en bok är röd. Boken tar 20 timmar att läsa, den flitigaste läste sig till knappt hälften på tio dygn, och en bok som ligger ute faller sönder efter 8 till 10 dygn. Rättas i spelet (`bokLangsam`, lärotiden efter teknikens egen tid), inte i provet.
- tidsvarde (16.3.548, finns inte i v548): röd i två av fyra slumpföljder på fb8561856. Orsaken är inte undersökt.
- vapenhot, kravsredskap, slaktredskap, torkandras, andrasfisk, valmaterial och baner: röda här, rättade på r163-hop2-helhet (sista omgången). Raden om varda i valmaterial är grön sedan 16.3.613.
- hamndstrid (16.3.376): grönt sedan 16.3.556, med yxor och samma krav, i sex slumpföljder (3 till 8 av 20 snabba kom undan). Kvar för 16.3.556: `npm run likhet`, och `npm run strid` i full storlek mot 1b8d12f7 (döda, flydda och hur länge striderna är).

- svamp är långt och inte kört klart sedan 16.3.497. By 17 larmade före steget för slakten (vakten).

## Fasens Balans: iakttagelser från provgranskningen

- `STRID.vardMod` (hur mycket en gömd vågar för en vän) spelar nästan ingen roll: en frisk vuxen gömmer sig bara när sidornas styrka drar ner viljan, och då räcker varje tillägg över noll.
- Björnen: dokumentet säger att den anfaller sällan, men i provets by 6 slutade 11 av 17 möten med anfall (fyra slumpföljder; talen är 0,1 och 0,35 med ungar). Litet underlag.
- I provet ryggsack valde hungriga vuxna (0,2–0,4) ofta samtal, promenad eller vila när maten var slut. Provet tömmer all mat varje timme, så det är inte säkert att spelet gör fel. Inte utrett.

## Fasens Balans: arbeten som inte hinns med på dagen (efter ihopslagningen av 16.3)

Mätt i molnet på r163-hop2 (2fbc66de) med den vanliga och sex till åtta andra slumpföljder, före och efter ihopslagningen. Inget är ändrat i scenarierna eller i koden. Tas tillsammans med att fritiden går före projekten på dagen.

- krukstorlek: grön i den vanliga och 4 av 6 nya följder (i två krossas saften inte alls i ett av lägena). Orsaken är inte utredd.
- forbvagt: grön i den vanliga följden. I 9 av 12 nya är raden om lite sopor mot ved strax över bufferten röd: veden väger ibland mer (40 av 40) och ibland mindre (0 av 40) än soporna, och grenar till förrådet och brottningen väljs före båda. De andra raderna är gröna i alla tolv.
- stentur: ett förslag till ändrat prov väntar på Björns svar och ligger i `granskning/stentur.patch` (inte tillämpat; `git apply granskning/stentur.patch`).

## Fasens Balans: striderna blev kortare utan känd orsak

- I mätningen med 60 strider gick kämparna ungefär 20 600 steg vid 650c60fd och 7 800 vid 8bc4d397, där grenarna r163-panel och r163-varld slogs ihop, och andelen vändningar steg från 8,1 till 9,1 %. Orsaken är inte utredd. Jämför de två committerna och avgör om de kortare striderna är rätt.

## Steg 16.3.500 Byns rustning hämtas vid larm

- `npm run strid` (24 byar i 35 dygn, ungefär ett halvt dygn i molnet): hur många som är rustade och hur det går i striderna när byns och de lånade rustningarna hämtas vid larm. Sedan `koll` och `likhet` med de andra stegen i 16.3.

## Steg 16.3.501 Den som har träben eller krycka går igen

- `npm run likhet` (steget ber om den), tillsammans med de andra stegen i 16.3.

## Steg 16.3.502 Den störtade och den som vann makten

- `koll` och `likhet` tillsammans med de andra stegen i 16.3.

## Steg 16.3.503 Blödningen efter födseln

- `npm run likhet`: modern blöder, vårdas och kan dö efter födseln. Inte körd i molnet.
- Till fasens Balans: hur många mödrar som dör i förloppet blodning med vanlig vård. Flödet (`HALSA.fodselBlod` 2) valdes så att det blir ungefär som den gamla engångsrisken (5,7 av 40 mödrar): 3 av 40 dog i byar med remsor och mossa, och 9 av 40 i en mätning där tre byar saknade förband. Utan hjälp dog alla. Mät i de stora byarna i `npm run balans`.

## Steg 16.3.504 Teet släcker törst

- `npm run likhet` (steget ber om den), tillsammans med de andra stegen i 16.3.
- Till fasens Balans: om teet räcker till de sjuka när det också dricks mot törsten (`DRYCK.teVarde` 0,65 och målet `vill: 2` i `koka_te`).

## Steg 16.3.505 Ryggsäcken väger 2

- `npm run likhet` (steget ber om den), tillsammans med de andra stegen i 16.3.

## Steg 16.3.506 Sjalen, hatten och prästdräkten skyddar lite

- `koll`, `likhet` och `npm run strid` tillsammans med de andra stegen i 16.3: skyddet räknas också när kläderna väljs (`plaggPoang`), i stridsvärdet och i utrustningen hos byarna i världen (`utrustningFor`, där en billig hatt nu kan följa med).

## Steg 16.3.507 Läderrustningen och läderhjälmen

- `npm run strid` (steget ber om den): läderrustningen tar 50 procent av vasst och 33 av trubbigt i stället för 70 och 46, så striderna där någon bär den blir farligare. `koll` och `likhet` tillsammans med de andra stegen i 16.3.

## Steg 16.3.513 Bryggan står under vatten vid översvämning

- Kör `npm run likhet` och `npm run samma` på den senaste committen (i byar utan brygga, eller utan översvämning, ska spelet vara oförändrat). Inget sparat fält ändras. För långa för molnet; scenariot `bryggflod` är grönt.

## Steg 16.3.514 Djuret i snaran och buren är ett riktigt djur

- Kör `npm run likhet` och `npm run samma` på den senaste committen (skillnader väntas i byar med snaror och burar). Inget sparat fält ändras. För långa för molnet; scenariot `falldjur` är grönt.
- Balansen: snaran och buren mättes i tolv kartor utan by. Där byn jagat ut hararna (beståndet under 0,1) fångar snarorna nästan inget längre, som avsett; se i fasens Balans om småviltet räcker.

## Steg 16.3.515 Fåglarna har ett bestånd

- Kör `npm run likhet` och `npm run samma` på den senaste committen (skillnader väntas: fågelflockarnas storlek följer beståndet i `s.vilt.fagel`, som är 1 i en gammal by). För långa för molnet; scenariot `fagelbestand` är grönt.
- Balansen: fågelbeståndet växer med `FAGEL.vaxer` 0,5 och `FAGEL.invandrar` 0,1 om dygnet, mellan rådjuret (0,1 och 0,02) och haren (1 och 0,1). Se i fasens Balans hur många fåglar byarna fäller och om flockarna hinner växa till sig.

## Steg 16.3.508 Det hungriga barnet går ur bärselen

- `npm run likhet` (steget ber om den), tillsammans med de andra stegen i 16.3.

## Steg 16.3.509 Tvillingar är två barn

- `koll` och `likhet` tillsammans med de andra stegen i 16.3 (den dödfödda får nu en rad i krönikan, ur mallen `k_dodfodd`), och `npm run texter` när de andra mallarna prövas.

## Steg 16.3.510 Den berusade pratar mer

- `npm run likhet` (steget ber om den), tillsammans med de andra stegen i 16.3.

## Steg 16.3.511 Ledarens mantel värmer som en kappa

- `npm run likhet` (steget ber om den), tillsammans med de andra stegen i 16.3.

## Steg 16.3.558 Den som är framme utan mat byter, ber eller stannar (ändrar byarna)

- `npm run likhet -- 240 2` är körd på 34d80570: by 3 (med en resa) och by 5 är exakt lika i 240 timmar (tio dygn, tio år i spelet). Den fulla längden, 720 timmar i fyra byar, körs med de andra stegen i 16.3.
- Mätt i provet `framme` (24 resor till fyra byar med för lite mat): 12 av 48 dör, mot 36 när raden stanna inte går att välja. Som de två verkliga svältresorna från grenen relation (tre sändebud och en ensam släkting utan silver och varor, till en by med 1,5 dygns väg och synen 8): alla kommer hem, mot ingen när byn inte har något att ge och raden stanna är borta.
- Mätt i by 1 i 26 dygn (26 år i spelet): gästerna hos oss fick 107 portioner, bytte till sig 42 och stannade för mat 18 gånger; ingen av byns egna resenärer dog. Mätningen är från f700567e, innan färderna till vår by väntade på sitt folk, innan gästerna räknade med det de kan byta till sig och innan matsäcken räknades från början (gastMat). By 2, 4 och 5 är inte mätta. Mät dem i 35 dygn: döda på vägen hem, maten som byts och ges och hur länge sällskapen stannar, före (46ef83e1) och efter.
- Till fasens Balans: se om det gästerna får och byter till sig (i by 1 ungefär sex portioner per dygn) är rimligt mot byns egen mat, särskilt i små byar.

## Steg 16.3.557 Ingen reser utan maten och vattnet den behöver (ändrar byarna)

- `npm run likhet -- 240 2` är körd på fceaeb53: by 3 (med en resa) och by 5 är exakt lika i 240 timmar (tio dygn, tio år i spelet). Den fulla längden, 720 timmar i fyra byar, körs med de andra stegen i 16.3.
- Farten: `reslikhet` tar längre tid än före steget för att en resenär i den by som provas nu går på turné till en grannby, som då väcks och räknas med alla sina 30 invånare. Mätt över provets fyra dygn: 2,8 s processortid per timme utan en väckt by (3,0 före steget) och 28,4 s i de 27 timmar grannbyn var väckt. Samma läge med samma väckta by tar lika lång tid i båda versionerna (93 s före, 88 s efter i fyra timmar), och `planLager` anropas lika ofta.
- Letandet, mätt på 248 färder (en som går, en portion mat eller sju tiondelar av det vägen kräver): 111 kommer fram levande till målet när de kan leta mot 90 utan, och 71 mot 62 kommer hem igen (mätt på 48bbb7fb). Före rättningen 99 mot 115 och 62 mot 31. Den fulla likheten ska köras på 48bbb7fb eller senare: uträkningen av maten på vägen och hur länge utvägen att leta varar ändrades där.
- Mätt i by 1, 2, 5 och 6 i 35 dygn (35 år i spelet), före (c3409312) och efter (fceaeb53): 19 resor med 31 resenärer före, 24 med 33 efter. Två resor (fyra resenärer) gick utan mat nog före, och alla fyra svalt ihjäl; ingen efter. Ingen törstade ihjäl.
- Till fasens Balans: byn syr nu vattensäckar när en resa väntar på dem (`VANTAR.resor`), men i by 1, 2 och 5 blev det en eller två på 35 dygn, fast byn ville ha tre till fem: skinnet går till kläderna först. Se i många byar om de längre resorna (två dygn och mer) blir av.

## Steg 16.3.512 Ämbetets plagg är en rad i registret

- `npm run samma` (steget ber om den) mot 16.3.511. Så länge byn varken har eller vill ha en mantel (ledaren har inte suttit en tidsålder, 7 dygn, med mer än hälften av legitimiteten) ska byarna vara lika. Därefter väntas detta skilja, och det är rätt: manteln är byns och inte sömmarens (`toolDone` i redskap.ts), så ingen enskild byter, säljer eller ärver den, och den räknas i byns egendom (bara byn själv kan sälja den, när den är över och ingen leder byn), och ingen familj vill sy en egen (`egen` i projekt.ts), så att byn syr färre mantlar. Skiljer något före det är det ett fel.

## Steg 16.3.448 Projekten och husen vägs mot de andra raderna på Förbättra (ändrar byarna)

- Kör i testrundan efter steget: `npm run likhet` och hela byns utveckling igen (`npm run koll` och `npm run balans -- 24 35`, 24 byar i 35 dygn, 35 år i spelet, fem veckor i verkligheten). Se efter att stationerna och redskapen fortfarande görs, att husen byggs ut och om, och att ingen gräns i Gränserna för balansen bryts. Spelet ska inte vara oförändrat, så `npm run samma` ger skillnader.

## Steg 16.3.527 Vuxnas upplevelser bleknar också i sederna (ändrar byarna)

- `npm run likhet` (steget ber om den), tillsammans med de andra stegen i 16.3. Spelet ska inte vara oförändrat från det första dygn då en vuxens upplevelse bleknat ett steg utan att glömmas (15 dygn, 15 år i spelet, drygt två veckor i verkligheten), så `npm run samma` ger skillnader därefter.

## Steg 16.3.528 Vanan gäller målet, inte metoden (ändrar byarna)

- `npm run likhet` (steget ber om den), tillsammans med de andra stegen i 16.3. Spelet ska inte vara oförändrat från den första gången någon fällt, huggit eller grävt torv, så `npm run samma` ger skillnader därefter.

## Steg 16.3.529 Raden för läggningen säger allt som ingår i den

- `npm run samma` mot 16.3.528. Spelet ska vara helt oförändrat: bara texten i fliken Seder ändras, och föräldraskapet och andligheten läses nu ur fälten `foralder` och `andlighet` på sedens rad i SEDER i stället för ur villkor i koden. Skiljer något är det ett fel.

## Steg 16.3.516 Fångstgropen fångar de stora djur som går där

- Kör `npm run likhet` och `npm run samma` på den senaste committen (skillnader väntas i byar med fällor: gropen tar också vildsvin, och fångsten ur alla fällor bärs hem av den som vittjar i stället för att ligga i förrådet direkt). Inget sparat fält ändras. För långa för molnet; scenariot `gropvilt` är grönt.
- Balansen: chansen `MJARDE.gropFangst` 0,05 per timme är densamma för ett vildsvin som för ett rådjur, och turerna hem med fångsten ur fällorna tar tid som de inte tog förut. Se i fasens Balans hur ofta fällorna vittjas och hur mycket vildsvin groparna ger.

## Steg 16.3.517 Djurfiltret visar alla vilda djur

- Kör `npm run samma` (spelet ska vara oförändrat: bara det som visas ändras) och `npm run utseende` på den senaste committen. För långa för molnet; scenariot `djurlager` är grönt. Två byar i åtta timmar, en i istiden och en på sommaren, var lika före och efter steget.

## Steg 16.3.518 Rådjuren betar i skymningen

- Kör `npm run likhet` och `npm run samma` på den senaste committen (skillnader väntas där någon jagar rådjur, vargarna tar ett eller en fångstgrop ligger nära: djuren står på andra rutor än förut). Fångstgropen och buren grävs och sätts där flest djur håller till under dygnet, vägt mot vägen dit; det jagade djuret (alla arter) springer till platsen det sedan har, runt vatten och väggar; och vargflocken tar den hare eller det rådjur som står närmast. En grupp eller flock som skräms vid kartans kant eller i ett hörn springer längs kanten i stället för att stå kvar (`gruppFlyr`), så skillnader väntas också där. Inget sparat fält ändras. För långa för molnet; scenariot `skymningsbete` är grönt.
- Balansen: rådjuren är ute två timmar om dygnet (klockan 6.30 till 7.30 och 18.30 till 19.30) och står annars i skogen, där de märker jägaren senare (`JAKT.skog` 0,5) men träden tar fler kast. Se i fasens Balans hur många rådjur byarna fäller.

## Steg 16.3.561 Ett företag säljs bara när dess hus står färdigt

- `npm run likhet` och `npm run samma`, tillsammans med de andra stegen i 16.3. Skillnader väntas först när ett företag som är till salu mister sitt hus eller har ett hus som rasat eller byggs ut, och när en familj som skulle köpa ett hus inte längre har råd med säljarens lägsta pris (`husAffar` i byggplan.ts). Texterna för vanliga byten är desamma. Inget sparat fält ändras.

## Steg 16.3.559 Ett projekt som kräver torr ved skaffar torr ved (ändrar byarna)

- `npm run likhet` (steget ber om den) och `npm run samma`, tillsammans med de andra stegen i 16.3. Skillnader väntas i byar som vill ha kol eller järn när veden är blöt: folk hugger då ny ved till kolmilan i stället för att vänta på att den gamla torkar. Före den första milan ska byarna vara lika. Inget sparat fält ändras.
- Mätt på den hopslagna koden, blaster i sex byar med myr (kartan 120 × 120, före = recepten utan fältet torr): timmar till det första järnet före och efter 25/25, 30/30, 52/53, 30/30, 35/35, och i den sjätte (frö 41) kom inget järn på 72 timmar i någon av dem. Veden i förrådet var i medel 57–86 före och 57–75 efter, som mest 163 före och 90 efter. Rättningen gör alltså sällan skillnad när veden är torr från början; i blotmila, där all ved är blöt, tänds milan efter 0,6–1,2 timmar mot 6,3, aldrig och 0,8 utan den.

## Steg 16.3.612 Redskapet görs före materialet (ändrar byarna)

- `npm run likhet` och `npm run samma`, tillsammans med de andra stegen i 16.3. Skillnader väntas där ett projekt saknar ved: utan ledig yxa görs yxan med projektets värde, och går det inte väntar projektet i stället för att folk samlar grenar eller gräver torv. Inget sparat fält ändras.
- blotmila: provet är ändrat av en provgranskare (9c2641d67) och grönt i fyra slumpföljder. Raden om regnet räknar nu bara veden och tiden som går till kolet, inte veden från träden som fälls där långhuset och fälten ska vara.

## Steg 16.3.613 Den skadade och hjälparen turas inte om att trycka (ändrar byarna)

- `npm run likhet` och `npm run samma`, tillsammans med de andra stegen i 16.3. Skillnader väntas där någon blöder ur ett stort sår: hjälparen trycker i pass på tio minuter (`HALSA.tryckPass`) i stället för att välja om varje minut, och den skadade håller stilla. Övningen i läkekonst och tacksamheten kommer en gång per pass, alltså mer sällan för den som bara trycker. Uppgiften får två valfria fält (`hallsStill`, `tryck`); ingen uppgradering behövs.

## Steg 16.3.614 Familjens ved räknas som familjens mat (ändrar byarna)

- `npm run likhet` och `npm run samma`, tillsammans med de andra stegen i 16.3. Skillnader väntas där någon i en familj har ved och en annan fryser, tänder eller lägger på: hen tar partnerns eller släktens ved (en gåva, som maten, räknad i `gava_familjeved`) i stället för att be om den, hämta ny eller vänta. Betet, rusmedlet, bröllopets mat och den mat man jämför krogen med räknar också familjens. Inget sparat fält ändras.

## Steg 16.3.615 Den som ber om mat får mat hen äter (ändrar byarna)

- `npm run likhet` och `npm run samma`, tillsammans med de andra stegen i 16.3. Skillnader väntas i byar där en tro förbjuder mat eller ett djur är heligt (gåvor och byten av den maten), och där någon hungrig bara har familjens mat eller fryser med bara familjens ved: hen saknar den inte längre i `BRUK` och byter inte till sig mer. Inget sparat fält ändras.

## Steg 16.3.618 Den som köper mat till sig själv köper mat hen äter (ändrar byarna)

- `npm run likhet` och `npm run samma`, tillsammans med de andra stegen i 16.3. Skillnader väntas i byar där en tro förbjuder mat eller ett djur är heligt: köpen i affären, av grannen och av handlaren, och bytena, värderar maten hen inte äter som överflöd, och hen köper mat också när hen bara har sådan. Inget sparat fält ändras.

## Steg 16.3.562 Klockan räknar sekunderna, och proven kalender och kloka

- Kör `npm run likhet` på den senaste committen (24ec74a0 eller senare). Skillnader mot förut väntas: vaktpassen och matcherna börjar och slutar upp till en minut tidigare.
- Provet `kalender` är rött på r163-motor ihop med r163-hop2 (2f389465) av hur det mäter precis kl. 07.00.00. Ett förslag och utskrifterna till provgranskaren ligger i `granskning/provunderlag/kalender-kloka/`. Provet är inte ändrat.
- Provet `kloka` föll i 1 av 6 byar på 9e83231b och i 2 av 6 på 54265861. Det ser ut som slump. Utskrifterna ligger i samma mapp.

## Steg 16.3.539, 16.3.569 och 16.3.573 Samlarna, minnet och samtalen

- Kör `npm run likhet` och `npm run samma` på den senaste committen i testrundan för v549 (skillnader väntas: samlandet, minnet på 40 lärdomar och valet av vad man berättar). Stegens egna scenarier är gröna.
- Långsamma byar: by 17 tog ungefär 40 minuter i åtta dygn och by 1 ungefär 30 (med `minne.faraNyhet=6`), mot normalt 2–4. Troligen slingorna där folk väljer samma sak om och om igen (torka, grilla, slakta, gömma sig, fackla), som är rättade på v548-b. Mät by 17 och by 1 igen (`npx tsx src/test/bykunskap.ts 17`) när v548 är hopslaget.
- `samlarfynd` är grönt med minsta marginal: 41 ägg mot gränsen 40,9. Ungefär hälften av äggen som hittas ryms inte i bördan, och det räknar provets väntade tal inte med. Blir raden röd: rätta det väntade talet genom provgranskaren, inte gränsen.

## Steg 16.3.455 Radens rikedom räknar med maten

- Kör `npm run likhet` och `npm run samma` i testrundan för v549 (skillnader väntas: priserna på mat, vapnen byarna har råd med, plundringarna och de väckta byarna).
- Till fasens Balans: radens byar har mat för ungefär 33 dygn (33 år i spelet), testbyarna för 9 till 17, så radens hela rikedom är högre än testbyarnas så länge maten är det. `RAD.rikPer` är inställt med lika mycket mat.

## Steg 16.3.477 Den som slåss står inte still framför någon hen inte når

- Kör `npm run likhet` och `npm run strid` i testrundan för v549 (kämparnas gång och val av mål är ändrade: döda, flydda och hur länge striderna är). Scenarierna tradrad, overtal, anfallet, stridrorelse, hjalpavstand, intillslag, stridplats, dragundan och hamndstrid är gröna.
- rovarstrid: provet är ändrat av en provgranskare (f7d364bf) och grönt i 140 av 140 slumpföljder. Det mäter var striden börjar, inte var den är efter en minut.

## Steg 16.3.550 Fällningen gäller trädet som valdes

- Kör `npm run likhet` och `npm run samma` i testrundan för v549 (skillnader väntas bara där ett träd, sly, en stubbe eller en stam står på en ruta som inte går att stå på). Scenarierna tradbredvid, flodrest, stockval, jarnredskap och slitage är gröna.
- I flodrest valdes trädet i husets vägg 590 gånger före steget och en gång efter. Vakten (`VALFLEST=1`) visar ändå 60 val på en timme: vården väljs om varje minut medan den väntar, en annan sak som fanns före steget.

## Steg 16.3.552 Arbetet där en teknik kan komma är värt det tekniken ger (ändrar byarna)

- `npm run likhet` (steget ber om den), tillsammans med de andra stegen i 16.3. Mät också i åtta byar i 35 dygn (35 år i spelet, fem veckor i verkligheten) före och efter: projektens och lärandets del av de vuxnas vakna tid, stationerna, teknikerna och när byn kom på dem, och invånarna. Blir teknikerna tydligt långsammare ställs det i fasens Balans. Spelet ska inte vara oförändrat, så `npm run samma` ger skillnader.

Till v549, ur körningarna före v548:
- I byarna 32677 och 40596 byter hus funktion mellan verkstad och näringshus 42 och 40 gånger på 25 dygn (25 år i spelet), mot 0–3 gånger i de andra fyra (`npm run hus -- 6 25` på 9e83231b0). Det är inte undersökt om det är samma hus som byter fram och tillbaka. Är det det, saknar valet av funktion minne.
- "Letar efter flinta" valdes 228 gånger på en timme av Viik i by 4 på liten karta (120 × 120, `korBy(4, 8)`), dygn 5,5, på 8e99ea973 med hämtningens och frösamlingens rättningar inne men inte spjutets och plankornas. Det kom inte igen när också de var inne, och orsaken är inte undersökt. Vakten "väljer om" i korBy larmar om det händer i testbyarna, och då stoppar det v548.
- Köpare och säljare väljer om ofta i handeln (by 4634, dygn 25–29: Osbjörn och Uan, "Hämtar varor att sälja", som mest 81 val på en timme, under vaktens gräns 100). Spåra och rätta i v549.
- Försöket med en teknik (`forsokKlar` i src/sim/teknik.ts) förbrukar det material som ligger inom räckhåll oavsett ägare, också för den som aldrig tar av andra. Fanns före v548. Rättas i v549.
- Den som gömmer sig vid elden när det är trångt (`glesPlats` i src/sim/trangsel.ts) kan få en plats på andra sidan vattnet: spridningen runt elden frågar inte om vägen. Bara läst. Rättas i v549.
- Larmen i facit på 7e25d1584 (by 1, 1511 och 4634, 50 dygn), till v549: köpa och sälja (`handla`) valdes som mest ungefär 144 gånger på en timme i by 1 (Bjefrid, dygn 42,6) och 109 i by 4634 (Osbjörn dygn 24,6, Bjehild dygn 47,7), bygga ungefär 119 i by 4634 (Bjehild, dygn 17,4), och Ira stod i en vägg en gång när hen vallade (by 4634, dygn 34,0). Kända och med egna steg: samla (16.3.565) som mest 172 (by 1511, dygn 25,0) och bära (16.3.566) som mest 5 870 (by 4634, dygn 18,0). Gränsen är 100. Facit är inte sparat förrän de är rättade.

## Steg 16.3.519 Allt vilt undviker byn som den är nu

- Kör `npm run likhet` och `npm run samma` i testrundan för v549 (skillnader väntas överallt där rådjur, vildsvin och fåglar jagas, fångas eller syns: flockarna står på nya platser i alla byar från dag ett). Hararna står på samma platser som förut.
- Scenarierna viltplats, djurlager, skymningsbete, gropvilt, radjur, vildsvin, faglar, kaninbyn, falldjur, fagelbestand, djurantal och vargradjur är gröna.
- `gropplats` och `jaktval` är gröna efter provgranskarens ändringar av uppställningarna. Också gröna: chanstid, jaktkast, jaktmal, levandekort, malmomrade, motvind, slungstenar, smabett, smyg, varnatanke, viltbestand, vapenhot, jakthem, redskap, oxkon, kaninjakt och arbete.
- `barnjakt` och `tornadodjur` är gröna efter provgranskarens ändringar av uppställningarna.

## Steg 16.3.520 De vilda djurens mod och tålighet följer arten

- Björnen slåss med sin egen kropp (styrka, tålighet, mod och fart kring artens värde, bjornStrid i src/sim/bjorn.ts), så björnstrider slutar annorlunda i `samma`.
- Kör `npm run likhet` och `npm run samma` i testrundan för v549 (skillnader väntas överallt där djur jagas eller vargar slåss: hur långt bort varje djur märker jägaren och hur det tål skador). Scenarierna djurmod, djuregenskaper, individer, jaktval och vargstold är gröna.
- `smyg` är grönt i 8 av 8 slumpföljder sedan flocken flyr åt det håll där den kommer längst från faran (gruppFlyr i src/sim/djur.ts, före 4 av 8). Hararna och flockarterna flyr därför andra vägar vid kartans kant, stränder och stängsel, vilket syns i `samma`. `vargbett` är rött i följd 1 och 5 av 8, likadant före steget.
- `harflykt` kraschar likadant före steget (0dc15ace9): i försök 33 och 39 av 40 blir jaktens byte ett annat djur än en hare, och provet slår då upp en harflock som inte finns. I de 34 försök som gäller en hare håller alla kontrollerna.

## Steg 16.3.521 En station som saknas värderas efter hela kön

- Kör `npm run likhet` (steget ber om den) och `npm run samma` i testrundan för v549. Skillnader väntas i alla byar: slaktbänken, bakugnen, kokgropen, rökeriet, blästerugnen, skrivpulpeten, grillen och bryggkaret byggs när något väntar vid dem och inte bara för att de saknas.
- Scenarierna saknadko, kostation, stationsbrist, stationsvarde, blaster, slaktbank, rokeri, grill, brygga, bryggbrist och stationsteknik är gröna. Kör också `stationsforsok` (avbröts efter 20 minuter här utan svar).
- `skrivpulpet` är grönt efter provgranskarens ändring: provets by har nu bläck, pergament och något att skriva.
- Kör också `bok` (avbröts efter fyra minuter här, det är ett långt prov). `skriftkvalitet`, `skrivlust`, `kartkopia` och `kostation` är gröna efter ändringen av kön vid pulpeten.
- Till fasens Balans: i de sparade testbyarna 1 (dygn 10 och 40) gick bristen på de stationer byn saknar från 1 till mellan 0 och 0,33, utom rökeriet i den äldre byn (0,75). Mät när byarna bygger dem och kommer på teknikerna, före och efter. Grillen värderas efter det råa som måste grillas inom timmen (KO i `src/sim/matlagning.ts`), som är lite i en by som äter upp sin fisk.

## Steg 16.3.522 Möblernas vikt räknas ur materialet

- Kör `npm run likhet` (steget ber om den) och `npm run samma` i testrundan för v549. Skillnader väntas där en möbel står i vägen eller i fel rum: kubben, fyrfatet, de stora borden, bänken, altaret, krubban och rustningsstället bärs nu av den som orkar i stället för att plockas isär, och halmbädden väger 1,8 kilo i stället för 12, så att den som bär den går fortare.
- Scenarierna mobelvikt, stationsvikt, flytt, felrum och satsikvar är gröna.
