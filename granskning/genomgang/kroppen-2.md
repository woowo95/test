# Kroppen, kläderna och törsten, andra varvet: 17 fynd som höll

Genomgångens Leta för delen kroppen: 40 påståenden prövades, 18 fynd, 17 höll mot prövaren. Sorteringen (dokumentet rättas, steg sist i 16.3 eller kort på Frågor och val) skrivs in här när den är gjord.

**kroppen-v2-1** (stämmer inte, märkbart)  
Kod: `src/sim/utrustning.ts, rustaVal`  
Dokumentet: "När en strid väntas hämtar var och en det bästa vapnet och den bästa rustningen de har tillgång till." (Människan, Striden i detalj: Byta om inför strid, steg 8.7.8)  
Fynd: Villkoret (q.agare === p.id || q.agare === undefined || q.agare < 0) släpper bara igenom den egna rustningen och saker med ägare under noll. Byns ting har ägare 0 (BYN i egendom.ts), så byns rustningar i förrådet hämtas aldrig vid larm. Scenariot rustning lägger ut en av byns läderrustningar men prövar bara den egna brynjan, så det märks inte.  
Prövaren: rustaVal i utrustning.ts släpper bara igenom q.agare === p.id, undefined eller < 0. BYN är 0 i egendom.ts, och lends används inte här som den gör i stepKlader och varmarePlagg. Byns lediga rustning hämtas alltså inte vid larm. LAGERSKYDD i lagervapen.ts gäller bara gängets utrustning. Den enda andra vägen är den timvisa klädseln (stepKlader), där skyddet väger 0,05, och den är inte svaret på larmet.

**kroppen-v2-2** (stämmer inte, grundläggande)  
Kod: `src/sim/halsa.ts, kanGa och forlora (GADELAR, PA_DELEN); src/sim/gang.ts, raden kryper`  
Dokumentet: "Kryckan och träbenet görs bara vid snickarbänken (Bygga, odla och äta: Snickarbänken) och ger tillbaka ungefär hälften av gångfarten." (Människan, Hälsosystemet i detalj: Proteserna)  
Fynd: forlora lägger både benet och foten i p.saknas, och kanGa kräver att färre än två av gådelarna saknas utan att fråga p.protes. Den som förlorat ett helt ben räknas därför för alltid som att hen inte kan gå och kravlar i krypfart (GANG.krypFart), också med träbenet på. Scenariot protes mäter bara rorlighet, som stiger, och inte kanGa eller farten.  
Prövaren: PA_DELEN byggs med STUMP (fotV sitter på benV), så forlora(benV) lägger både benV och fotV i p.saknas. kanGa kräver färre än två saknade gådelar och frågar aldrig p.protes, så svaret blir alltid falskt. I gang.ts ger raden kryper då krypFart 0,3, och raden skador (rorlighetSkador) räknas inte, så träbenets fel på 0,25 har ingen verkan på gången. Scenariot protes mäter bara rorlighet. En ensam förlorad fot fungerar, men inte ett förlorat ben.

**kroppen-v2-3** (saknas, märkbart)  
Kod: `src/sim/uppvaxt.ts, UPPLEVELSER; src/sim/rost.ts, stortas`  
Dokumentet: "störtades som ledare (aggression +1, eller flit +1); vann en ledarstrid (mod +1, eller karisma +1)." (Människan, Individer: Fler upplevelser, Ledarskap)  
Fynd: Registret har bara ledFramgang och ledFordarv för ledarskapet. Raderna för den störtade ledaren och för den som vann ledarstriden finns inte, och ingen upplevelse ges när ledaren avsätts eller striden avgörs.  
Prövaren: UPPLEVELSER har bara ledFramgang och ledFordarv för ledarskapet. stortas i rost.ts anropar inte upplev, och ingen annan plats i src/sim ger en upplevelse när ledaren avsätts eller när ledarstriden avgörs. Dokumentet räknar upp båda under Ledarskap.

**kroppen-v2-4** (saknas, märkbart)  
Kod: `src/sim/forlossning.ts, FORLOPP.blodning, forlossRisk och forlossKropp; src/sim/liv.ts, birth`  
Dokumentet: "blödning efter födseln (ett stort flöde som stoppas med samma vård som en blödning ur ett sår: tryck, förband och vila)" (Människan, Hälsosystemet i detalj: Förlossningen, Förloppen)  
Fynd: Raden är en engångsrisk för modern (0,15 före vården) och en andel hälsa och ork som dras av vid födseln. Inget blod rinner och inget sår uppstår, så ingen kan stoppa blödningen med tryck eller förband efteråt.  
Prövaren: FORLOPP.blodning ger bara en engångsrisk för modern (0,15) och andelar av hälsa och ork som dras av i birth och forlossKropp. Inget sår läggs i p.skador och p.blod ändras inte, så tryck och förband efteråt finns inte. Dokumentet säger uttryckligen ett stort flöde som stoppas med samma vård som ett sår. Steg 16.3.307 beskriver bara hälsan och orken och tar inte bort flödet. Samma fynd som kroppen-v2-2-2.

**kroppen-v2-5** (delvis, litet)  
Kod: `src/sim/vatskor.ts, VATSKOR.te och dryckFor`  
Dokumentet: "Hemma dricker man hellre en dryck ur byns krukor när det finns någon: mjölk, saft, kokt vatten, te, vin eller öl." (Människan, Törst)  
Fynd: Teet har inget värde mot törst (torst saknas och slacker är 0), och dryckFor hoppar över drycker utan det. Te dricks bara av den som är sjuk eller fryser och släcker ingen törst.  
Prövaren: VATSKOR.te har slacker 0 och inget fält torst, och dryckFor hoppar över drycker utan torst. Kommentaren säger att teet inte är mot törsten. Stycket Törst räknar upp te bland dryckerna man hellre dricker hemma. Mattabellen beskriver teet bara som värmande och stärkande, så dokumentet är lite tvetydigt och skillnaden är liten.

**kroppen-v2-6** (stämmer inte, litet)  
Kod: `src/sim/klader.ts, PLAGG_DEF.ryggsack`  
Dokumentet: "Den bärs på platsen Ryggen, lämnar båda händerna fria och rymmer 20 vikt, lika mycket för alla oavsett styrka (lika mycket som en vanlig vuxen bär i båda händerna), och väger själv 2." (Människan, Arbetstakten och det man bär: Ryggsäcken, steg 7.1.3)  
Fynd: Plaggets vikt är 1 gånger materialets, så ryggsäcken väger 1 av harskinn och 1,2 av läder.  
Prövaren: PLAGG_DEF.ryggsack har vikt 1 och kladSaker gångrar med materialets vikt: 1 av harskinn och 1,2 av läder. Dokumentet säger att den själv väger 2. Bara av björnskinn blir det 2.

**kroppen-v2-7** (stämmer inte, litet)  
Kod: `src/sim/rus.ts, RUS.sjunker och rusSteg`  
Dokumentet: "Den går över på några timmar i spelet." (Bygga, odla och äta, Mat, matlagning och dryck: Alkohol och droger)  
Fynd: Ruset sjunker 0,15 per verklig timme. En dryck vin (0,35) sitter i drygt två verkliga timmar, vilket är ungefär en månad i spelet, och bakfyllan varar 8 verkliga timmar, ungefär fyra månader i spelet.  
Prövaren: rusSteg sänker ruset med 0,15 per verklig timme (dtSec / HOUR_S). Ett dygn är ett år i spelet, så ett rus på 0,35 varar 2,3 verkliga timmar, ungefär en månad i spelet. Dokumentet säger några timmar i spelet. Troligen är det dokumentets text som ska rättas till verkliga timmar. Samma fynd som kroppen-v2-2-3.

**kroppen-v2-8** (delvis, litet)  
Kod: `src/sim/klader.ts, PLAGG_DEF och kladSkyddStrid`  
Dokumentet: "Alla kläder skyddar lite i strid, inte bara rustningen: varje plagg har i PLAGG ett skydd per kroppsdel och skadeslag (som SKYDD i strid.ts), gånger materialets skydd." (Människan, Striden i detalj: Fler kläder)  
Fynd: Manteln, sjalen, hatten och prästdräkten saknar fältet skydd, så kladSkyddStrid ger inget och de skyddar inte alls. De andra plaggen på kroppen har skydd som dokumentet säger.  
Prövaren: Sjalen, hatten och prästdräkten saknar fältet skydd i PLAGG_DEF, så kladSkyddStrid ger undefined, trots att dokumentet säger att alla kläder skyddar lite. Manteln ska däremot strykas ur fyndet: Samhället, Ledarens mantel, säger att den skyddar inte. Hatten av halm skulle ändå få 0, eftersom materialets skydd är 0.

**kroppen-v2-9** (stämmer inte, litet)  
Kod: `src/sim/klader.ts, PLAGG_DEF.rustning och kladSkyddStrid`  
Dokumentet: "tar bort hälften av vass skada och en tredjedel av trubbig, väger 8 och sänker smidigheten med 2." (Färdplan, steg 8.7.1, v510)  
Fynd: Plaggets tal 0,5 och 0,33 gångras med lädrets skydd 1,4, så rustningen tar 70 % av hugg och stick och 46 % av slag. Vikten blir 6 × 1,2 = 7,2. Läderhjälmen (8.7.2) får på samma sätt 46 % mot slag.  
Prövaren: Läderrustningen görs bara av läder (skydd 1,4, vikt 1,2). 0,5 och 0,33 blir 0,70 och 0,46, och vikten 6 blir 7,2. Steg 8.7.1 anger hälften, en tredjedel och vikt 8 för den färdiga rustningen. Plaggets tal gånger materialets är rätt princip, men grundtalen är inte omräknade så att resultatet blir det som står. Liten skillnad.

**kroppen-v2-2-1** (saknas, märkbart)  
Kod: `src/sim/barsele.ts, iselenSteg och seleVal; src/sim/handlingar.ts, raden iselen; src/sim/steg.ts, nodAvbryter`  
Dokumentet: Människan, Fler kläder, Bärselen (13.2.3): "När barnet blir hungrigt går det ur selen som förut, och modern tar upp det igen nästa gång hon väljer ett arbete."  
Fynd: iselenSteg lägger bara ner barnet när modern inte längre bär det eller när det fyllt 1 år. Hungern prövas aldrig: uppgiften gäller ett dygn, raden har nodFri, och nodAvbryter gäller ändå inte barn under 3 år. Maten tas bara inom räckhåll (iRackhall i needLadder), så ett hungrigt barn följer med modern och kan inte äta förrän hon kommer nära maten eller lägger sig.  
Prövaren: iselenSteg släpper barnet bara när modern inte längre bär det eller när det fyllt ett år, och seleVal behåller c0 tills hon sover eller saknar selen. Raden iselen har nodFri, och nodAvbryter kräver dessutom minst ALDER.smabarn, så hungern avbryter aldrig. needLadder tar maten bara inom räckhåll (iRackhall), så barnet äter bara när modern råkar vara nära mat. Dokumentet säger att barnet går ur selen när det blir hungrigt.

**kroppen-v2-2-2** (saknas, märkbart)  
Kod: `src/sim/forlossning.ts, FORLOPP.blodning, forlossRisk och forlossKropp; src/sim/liv.ts, birth`  
Dokumentet: Människan, Förlossningen, Förloppen: "blödning efter födseln (ett stort flöde som stoppas med samma vård som en blödning ur ett sår: tryck, förband och vila)"  
Fynd: Raden är bara en risk (mor 0,15) som dras en gång när barnet föds, och en andel av hälsan och orken som tas bort. Inget sår och inget flöde uppstår, moderns blod ändras inte, och ingen kan trycka eller lägga förband efteråt. Remsor i byn sänker bara risken i förväg genom vardKvalitet. Steg 16.3.307 lade till hälsan och orken men inget flöde.  
Prövaren: Samma sak som kroppen-v2-4: birth, forlossRisk och forlossKropp skapar varken sår eller flöde och rör inte p.blod. Vården sänker bara risken i förväg. Dokumentet beskriver ett stort flöde som stoppas med tryck, förband och vila.

**kroppen-v2-2-3** (stämmer inte, märkbart)  
Kod: `src/sim/rus.ts, RUS.sjunker och rusSteg`  
Dokumentet: Bygga, odla och äta, Alkohol och droger: "Den går över på några timmar i spelet."  
Fynd: Ruset sjunker med 0,15 per verklig timme (dtSec / HOUR_S). En öl (0,25) går över på 1,7 verkliga timmar, ungefär 25 dagar i spelet, och den som är full (0,6) är nykter först efter 4 verkliga timmar, ungefär två månader i spelet. Dokumentets tid stämmer bara om den menar verkliga timmar, så det är troligen dokumentet som ska rättas.  
Prövaren: RUS.sjunker är 0,15 per verklig timme, så en öl eller ett rus går över på 1,7 till 4 verkliga timmar, alltså veckor till månader i spelet, mot dokumentets några timmar i spelet. Troligen ska dokumentet rättas. Samma fynd som kroppen-v2-7.

**kroppen-v2-2-4** (delvis, litet)  
Kod: `src/sim/liv.ts, birth`  
Dokumentet: Människan, Förlossningen, Förloppen: "tvillingar (två barn, längre och svårare)"  
Fynd: Barnens risk dras bara en gång. Dör det första barnet återvänder funktionen (return) innan det andra skapas, så båda försvinner men räknas som ett dödfött, med texten "X barn dog när det föddes. Det blev tvillingar." Överlever det första prövas inte det andra, så en tvilling kan aldrig dö medan den andra lever.  
Prövaren: birth drar risk.barn en gång och gör return innan något barn skapas. Då räknas ett dödfött, med texten Det blev tvillingar, och det andra barnet finns inte. Överlever det första skapas tvillingen utan egen dragning. En tvilling kan alltså aldrig dö vid födseln medan den andra lever.

**kroppen-v2-2-5** (saknas, litet)  
Kod: `src/sim/samtal.ts, converse (RUS.gral och RUS.flirt); src/sim/rus.ts, RUS; src/sim/syner.ts`  
Dokumentet: Bygga, odla och äta, Alkohol och droger: "De ger glädje och avslappning och gör folk mer pratsamma."  
Fynd: Alkoholens rus (rusAv) ändrar i samtalen bara chansen till gräl och flirt. Synernas rus (p.syn) läses inte alls i samtal.ts. Inget tal i RUS eller SYN gör att den berusade pratar oftare, så bara glädjen finns.  
Prövaren: rusAv används i samtal.ts bara för gräl och flirt, och p.syn läses inte där. Vikten för samtal i FRITID (val.ts) beror på p.social, natten och påbudet, inte på ruset. Inget i RUS eller syner.ts gör den berusade mer pratsam, som dokumentet säger.

**kroppen-v2-2-6** (stämmer inte, litet)  
Kod: `src/sim/klader.ts, PLAGG_DEF.ryggsack (vikt) och kladSaker`  
Dokumentet: Människan, Arbetstakten och det man bär, Ryggsäcken (steg 7.1.3): "rymmer 20 vikt, lika mycket för alla oavsett styrka (lika mycket som en vanlig vuxen bär i båda händerna), och väger själv 2."  
Fynd: Plaggets vikt är 1 och gångras med materialets: 1 kg av harskinn och 1,2 kg av läder. Bara av kohud (1,6) och björnskinn (2) kommer den nära eller upp till 2. Att den rymmer 20 stämmer.  
Prövaren: PLAGG_DEF.ryggsack.vikt är 1 och gångras med materialets vikt, så ryggsäcken väger 1 till 1,2 av harskinn och läder mot dokumentets 2. Samma fynd som kroppen-v2-6.

**kroppen-v2-2-7** (stämmer inte, litet)  
Kod: `src/sim/klader.ts, PLAGG_DEF.mantel och PLAGG_DEF.kappa (varme), KLADMATERIAL och kladSaker`  
Dokumentet: Samhället, Ledarens mantel (steg 8.3.14): "Den värmer som en kappa, skyddar inte och ger anseende som halsbandet (8.3.15)."  
Fynd: Manteln har värmen 0,2 och kappan 0,3, gånger materialets. Kappan görs bara av ylle och tar bort 60 % av kylan, medan manteln av ylle tar 40 % och av harskinn 20 %. Manteln värmer alltså två tredjedelar så mycket som kappan i samma tyg, och en tredjedel när den är av harskinn.  
Prövaren: Manteln har värmen 0,2 och kappan 0,3, och båda gångras med materialets. I ylle blir det 0,4 mot 0,6, och manteln av harskinn ger 0,2. Både avsnittet Ledarens mantel och steg 8.3.14 säger att den värmer som en kappa.

**kroppen-v2-2-8** (särfall, litet)  
Kod: `src/sim/utrustning.ts, arMantel, stepKlader och varmarePlagg`  
Dokumentet: Samhället, Ledarens mantel (steg 8.3.14): "Den tillhör byn, inte ledaren: när ledaren dör eller avsätts går den till nästa ledare, och den som störtas tappar den."  
Fynd: Regeln följs, men genom arMantel, som jämför plaggets namn med 'mantel' och frågas på flera ställen i stepKlader och i varmarePlagg. Registret PLAGG har redan fälten for (prast, tro, barn, vuxen) och roll, med PASSAR för vem plagget passar. Ledaren saknas där, så ett annat ämbetsplagg skulle kräva ny kod.  
Prövaren: arMantel jämför med plaggets namn och används i stepKlader (fem ställen) och varmarePlagg. Registret har fältet for med PASSAR (prast, tro, barn, vuxen), men ingen rad för ledaren. Regeln i dokumentet följs, så fyndet gäller bara att det är ett särfall i koden i stället för en rad i registret.

## Sorteringen

- **kroppen-v2-1**: Steg 16.3.500
- **kroppen-v2-2**: Steg 16.3.501
- **kroppen-v2-3**: Steg 16.3.502
- **kroppen-v2-4, kroppen-v2-2-2**: Steg 16.3.503
- **kroppen-v2-5**: Steg 16.3.504
- **kroppen-v2-6, kroppen-v2-2-6**: Steg 16.3.505
- **kroppen-v2-7, kroppen-v2-2-3**: Kort b16-3-rus
- **kroppen-v2-8**: Steg 16.3.506
- **kroppen-v2-9**: Steg 16.3.507
- **kroppen-v2-2-1**: Steg 16.3.508
- **kroppen-v2-2-4**: Steg 16.3.509
- **kroppen-v2-2-5**: Steg 16.3.510
- **kroppen-v2-2-7**: Steg 16.3.511
- **kroppen-v2-2-8**: Steg 16.3.512
