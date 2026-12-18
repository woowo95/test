# Viltet, fisket och sjön: 13 fynd som höll

Genomgångens Leta för delen naturen: 30 påståenden prövades, 13 fynd, 13 höll mot prövaren. Sorteringen står sist i filen.

**naturen-1-1** (stämmer inte, märkbart)  
Kod: `src/sim/djur.ts, KANINER (grupperMax, ytaPerGrupp) och kaningrupper`  
Dokumentet: Fliken Världen, Värmekartor (Harar: kartan och grupperna, Gränser): "högst 4 grupper på kartan samtidigt och 2–6 harar i varje."  
Fynd: Antalet grupper är inte fast. kaningrupper(s) räknar en grupp per 450 rutor bra harmark (harmarkKarta i fynd.ts) och begränsar till minst 1 och högst KANINER.grupperMax = 8 (steg 16.2.4). Talet 2–6 harar per grupp stämmer (storlek [2, 6]).  
Prövaren: djur.ts rad 80: kaningrupper = clamp(round(harmark/KANINER.ytaPerGrupp), 1, KANINER.grupperMax) med ytaPerGrupp 450 och grupperMax 8. Antalet är alltså inte högst 4. storlek [2, 6] stämmer. Steg 16.2.4 i Färdplanen ('i stället för fasta fyra') är byggt i koden men inte avbockat, och texten i Världen (Gränser) har inte skrivits om.

**naturen-1-2** (stämmer inte, märkbart)  
Kod: `src/sim/djur.ts, KANINER och kaningrupper; src/sim/fynd.ts, harmarkKarta`  
Dokumentet: Fliken Världen, Kartan växer (Djuren, steg 9.1.2): "Antalet vargflockar, rådjur, kaniner, fåglar och björnen är fast per karta (KANINER.grupper, RADJUR.grupper, FAGEL.grupper och en björn), och de får bara mer plats; viltet blir glesare och jägarna får gå längre, vilket är meningen."  
Fynd: Talet KANINER.grupper finns inte. Antalet hargrupper räknas ur hur många rutor på hela kartan som är bra harmark (en grupp per ytaPerGrupp = 450 rutor, högst 8). En större karta med mer bra mark får alltså fler grupper, upp till taket. RADJUR.grupper (2), VILDSVIN.grupper (1) och FAGEL.grupper (5) är fasta som dokumentet säger. Texten är från före steg 16.2.4 och har inte skrivits om.  
Prövaren: KANINER har inget fält grupper, bara ytaPerGrupp och grupperMax (djur.ts rad 44–51). harmark räknar rutorna i harmarkKarta (fynd.ts rad 457) som är minst startMin, och kartan täcker hela W*H. Hur många grupper det blir beror alltså på kartan. Det motsäger 'fast per karta (KANINER.grupper …)' och att scenariot djurantal visar samma antal. Fyndet är samma sak som naturen-1-1 och naturen-2-1.

**naturen-1-3** (stämmer inte, litet)  
Kod: `src/sim/fynd.ts, FANGST.skyggIn/skyggR, bortaOf (skyggOf) och skyggStart`  
Dokumentet: Fliken Världen, Värmekartor (Harar: kartan och grupperna, Byn): "hararna undviker en stor cirkel runt byn: ingen hare inom 8 rutor från lägret, och helt fram först 16 rutor bort."  
Fynd: Skyggheten är 0 närmare än FANGST.skyggIn = 6 rutor från byns område (eller elden och den första lagerplatsen i skyggStart) och når 1 först skyggR = 8 rutor längre bort, alltså 14 rutor. Det är inte 8 och 16. Steget Dynamik i samma avsnitt säger något tredje: "upp till 7 rutor utanför lägerzonen".  
Prövaren: fynd.ts: skyggIn 6 och skyggR 8. I bortaOf är d = clamp((avstånd − 6)/8, 0, 1), och skyggStart räknar likadant från elden och den första lagerplatsen. Skyggheten är alltså 0 inom 6 rutor och full först vid 14, inte vid 8 och 16. Skillnaden är liten, men talen stämmer inte med dokumentet.

**naturen-1-4** (stämmer inte, märkbart)  
Kod: `src/sim/steg.ts, arbetsTakt/workStep (ACTS.jakt har takt: 0); src/sim/djur.ts, viltFallt, kaninStorlek, grupperOf och narvaroAt`  
Dokumentet: Fliken Världen, Värmekartor (Reglerna för lagren, Harar): "jagas de försvinner de där och sprider sig tillbaka om platsen lämnas i fred." Och under Gränser: "En grupp som jagas krymper, och en grupp som jagats slut kommer tillbaka först när dess tid är slut, på en ny plats."  
Fynd: Jakten tar aldrig något ur viltlagret. ACTS.jakt har takt: 0, så arbetsTakt ger ingen del och workStep anropar inte takeFrom för 'jakt'. En fälld hare tas i stället bort som individ (s.djurDoda), och hela kartans harbestånd (s.vilt.kanin) minskar med ett djur. Beståndet växer tillbaka per tid överallt (viltSteg), inte på platsen. Gruppens n står fast hela dess tid (kaninStorlek), så narvaroAt räknar gruppen som full även när den har jagats tom. Kommentaren överst i djur.ts ("Den krymper när den jagas (där lagret är tömt)") är också gammal.  
Prövaren: Delvis rätt. ACTS.jakt har takt: 0, så arbetsTakt ger ingen del, och workStep anropar inte takeFrom (steg.ts rad 1889). jakt.ts tar inget ur lagret: en fälld hare går till dodaDjur, och viltFallt sänker hela beståndet. Lagret 'jakt' töms bara av snaror och burar (fisk.ts rad 83). Beståndet växer tillbaka per tid överallt i viltSteg, inte på platsen, och narvaroAt väger med g.n, som står fast. Meningen i Reglerna för lagren ('jagas de försvinner de där och sprider sig tillbaka om platsen lämnas i fred') beskriver alltså lagret fel. Men meningen under Gränser stämmer i spelet: djurOf hoppar över döda harar, så gruppen syns krympa. En tom grupp är tom tills den byter plats (glomTim 24 h är längre än livTim 12 h). Den delen av fyndet håller inte. Kommentaren i djur.ts rad 18 är gammal.

**naturen-1-5** (stämmer inte, litet)  
Kod: `src/sim/redskap.ts, DJUR.kanin (slakt)`  
Dokumentet: Fliken Världen, Värmekartor (Djur, byggt v29): "kaninen ger 3 kött, 1 ben, 1 skinn och 1 talg, och med 15 % chans ett rep av senorna om slaktaren kan Rep."  
Fynd: Raden är slakt: { kott: 3, ben: 2, skinn: 1, talg: 1 }, alltså två ben (sedan steg 12.1.151, för benspadens skull). I istiden blir skinnet ett vitskinn. Chansen till rep (0,15) stämmer.  
Prövaren: redskap.ts rad 153: slakt { kott: 3, ben: 2, skinn: 1, talg: 1 }, med kommentaren 'två ben, så att benspaden kommer tidigare (steg 12.1.151)', och vinter: { skinn: 'vitskinn' }. rep 0.15 stämmer. Dokumentets '1 ben' är gammalt.

**naturen-2-1** (stämmer inte, märkbart)  
Kod: `src/sim/djur.ts: KANINER, harmark och kaningrupper`  
Dokumentet: Världen, Kartan växer, Djuren (steg 9.1.2): "Antalet vargflockar, rådjur, kaniner, fåglar och björnen är fast per karta (KANINER.grupper, RADJUR.grupper, FAGEL.grupper och en björn), och de får bara mer plats; viltet blir glesare och jägarna får gå längre, vilket är meningen."  
Fynd: KANINER.grupper finns inte. Antalet hargrupper räknas i kaningrupper som en grupp per KANINER.ytaPerGrupp (450) rutor bra harmark, minst 1 och högst grupperMax (8). Harmarken räknas ur fyndkartan (harmarkKarta), som skalas med ytan, så en större karta får fler hargrupper tills taket nås. Rådjur (RADJUR.grupper 2) och fåglar (FAGEL.grupper 5) är fasta, som dokumentet säger.  
Prövaren: Samma sak som naturen-1-2: KANINER.grupper finns inte, och kaningrupper räknar antalet ur harmarken (max 8). RADJUR.grupper och FAGEL.grupper är fasta. Steg 16.2.4 är byggt i koden men inte avbockat, och avsnittet Kartan växer (Djuren) är inte omskrivet.

**naturen-2-2** (saknas, litet)  
Kod: `src/sim/fisk.ts: valjFisk (och steg.ts UTFALL.fiske)`  
Dokumentet: Världen, Värmekartor, Fiskarter och fiskkött (steg 7.4.3–7.4.4): "Det finns inte mer fisk längre ut från stranden, men vissa arter är lättare att fånga där, och dit når man från bryggan (7.3.10)."  
Fynd: valjFisk väljer arten bara efter årstiden (sasong), om det är mjärden och om det är nätet. Platsen påverkar inte arten. Bryggan gör bara att man når längre ut och får rent vatten (sjo.ts vattenOf, smuts.ts vattenSmuts). Ingen art är lättare att fånga längre ut.  
Prövaren: valjFisk (fisk.ts rad 44) väljer bara efter sasong[årstid], mjärden och nat-faktorn. Platsen och avståndet från stranden används inte, och inget annat ställe gör arten beroende av platsen. Meningen står i presens och är inte skriven som något som kommer senare. Liten skillnad.

**naturen-2-3** (delvis, litet)  
Kod: `src/sim/fisk.ts: FISKAR (och redskap.ts DJUR)`  
Dokumentet: Världen, Värmekartor, Fiskarter och fiskkött: "Varje art är en rad i djurregistret med var den finns, årstid, storlek, hur mycket kött den ger, hur mycket den sliter på redskapet och hur sällsynt den är"  
Fynd: FISKAR har bara namn, sak, sasong (hur gärna arten nappar per årstid), slit, mjarde och nat. Köttet står i DJUR i redskap.ts. Det finns inget fält för var arten finns, så alla arter finns i allt vatten. Det finns heller inget fält för storlek eller hur sällsynt arten är; det enda som liknar sällsynthet är vikterna i sasong.  
Prövaren: FiskDef har bara namn, sak, sasong, slit, mjarde? och nat?. Köttet står i DJUR (redskap.ts), där alla fiskar har mat: 1. Inget fält säger var arten finns, och det finns inget fält för storlek eller sällsynthet. Sällsyntheten finns bara indirekt, genom vikterna i sasong och nat. Liten skillnad.

**naturen-2-4** (delvis, litet)  
Kod: `src/sim/steg.ts: UTFALL.fiske (tk.mortBete); hamtning.ts HAMTAS.fiske`  
Dokumentet: Världen, Värmekartor, Fiskarter och fiskkött: "Rensningen ger också fiskrens, som senare kan bli agn." (och: "En mört är ett bättre bete än masken: den som har en mört med sig när hen fiskar får ungefär en tredjedel fler napp, och en mört går åt per fisketur.")  
Fynd: Fiskrensen används redan som agn (steg 9.8.7). Har fiskaren fiskrens tas den före mörten, och den ger samma ökning av nappen (MJARDE.beteNapp 1,33). Dokumentets avsnitt talar om agnet som något som kommer senare och nämner bara mörten som bete.  
Prövaren: steg.ts rad 1322: har fiskaren fiskrens (mayTake/iBordan) används den före mörten och ger samma beteNapp (1,33), med statistiken fiskrensBete. Steg 9.8.7 är avbockat (v523). 'som senare kan bli agn' är alltså gammalt, och avsnittet nämner bara mörten som bete.

**naturen-2-5** (delvis, litet)  
Kod: `src/sim/steg.ts: UTFALL.fiske`  
Dokumentet: Världen, Värmekartor, Fiskarter och fiskkött: "En mört är ett bättre bete än masken: den som har en mört med sig när hen fiskar får ungefär en tredjedel fler napp, och en mört går åt per fisketur."  
Fynd: Mörten ersätter inte masken. Med metspöet grävs masken fram som förut (tk.mask, REDSKAP.maskPerGrav), och varje napp tar en mask. Mörten (eller fiskrensen) multiplicerar bara chansen till napp med beteNapp, utöver masken. Med spjut och med händerna ger den samma ökning, fast inget bete används där.  
Prövaren: steg.ts UTFALL.fiske: med metspöet grävs masken fram som förut (rd.bete, tk.mask += maskPerGrav), och tk.mask-- för varje napp, också när fiskaren har mört med sig. Mörten ersätter alltså inte masken utan gör bara handFish större med beteNapp, och det gäller för alla redskap. Att mörten hjälper vid allt fiske stämmer med 'när hen fiskar'. Skillnaden är bara att masken ändå grävs fram, och den är liten.

**naturen-2-6** (stämmer inte, litet)  
Kod: `src/sim/handlingar.ts: ACTS.fiske.redskap`  
Dokumentet: Världen, Fiske i steg: "Byggt: steg 1 (med händerna, med räknade försök och napp), steg 2 (träspjut), flintspjut (håller fyra gånger så länge, används också vid jakt) och metspö (mask grävs fram, nappar oftast och fisken sitter bäst)."  
Fynd: Nätet nappar oftare och håller fisken bättre än metspöet: nat har napp 0,3 och hall 0,85, metspo har napp 0,17 och hall 0,65. Meningen skrevs innan nätet byggdes (steg 9.6.16) och stämmer inte längre. Järnspjutet finns också, men det nämns inte.  
Prövaren: handlingar.ts rad 181: nat har napp 0.3 och hall 0.85, metspo har napp 0.17 och hall 0.65. 'metspö … nappar oftast och fisken sitter bäst' stämmer alltså inte längre, fast samma stycke säger att nätet är byggt. Järnspjutet (napp 0.13, haller 960) nämns inte.

**naturen-2-7** (stämmer inte, litet)  
Kod: `src/sim/teknik.ts: raden bikupa (upptack)`  
Dokumentet: Bygga, odla och äta, Djuren i detalj, Bikupan (steg 10.10.16), som Världens avsnitt Vildbina hänvisar till: "Tekniken Bikupa (nivå 4) kräver korgen och prövas fram vid slöjdbänken med hantverket, när byn tagit 3 honungskakor ur vildbon."  
Fynd: Upptäckten kräver antal 6 i statistiken honungVild: { slag: 'antal', stat: 'honungVild', antal: 6 }. Det är sex kakor, men kommentaren på samma rad säger tre.  
Prövaren: teknik.ts rad 114: upptack { slag: 'antal', stat: 'honungVild', antal: 6 }, men kommentaren på samma rad säger 3 kakor. honungVild räknas i honungskakor (bin.ts vildTim, 'honungskakor i timmen'). Scenariot i fas10.ts räknar också med 6 kakor för en medelmåttig person. Dokumentets '3 honungskakor' stämmer alltså inte.

**naturen-2-8** (särfall, litet)  
Kod: `src/sim/steg.ts: UTFALL.fiske`  
Dokumentet: Världen, Värmekartor, Fiskarter och fiskkött: "Det som fångas är en hel fisk av en art, och den första arten är abborre"  
Fynd: Koden väljer var fångsten hamnar med villkoret if (k === 'abborre') tk.carry += fick; else bar(k, fick). Arten nämns vid namn, fast registret redan säger vad fisket ger (ACTS.fiske.ger = 'abborre'). Lägger man till en art som handlingen ger, måste villkoret ändras.  
Prövaren: steg.ts rad 1340: if (k === 'abborre') tk.carry += fick; else bar(k, fick). Det motsvarar ACTS.fiske.ger = 'abborre', men arten står vid namn i stället för d.ger. Koden fungerar i dag, och dokumentet motsägs inte ('den första arten är abborre'). Det är ett litet särfall som bara spelar roll om handlingens ger ändras.

## Sorteringen

**naturen-1-1,naturen-1-2,naturen-2-1**: Dokumentet rättat. Fliken Världen, Kartan växer (Djuren, steg 9.1.2): KANINER.grupper är struket. Texten säger nu att vargflockarna, rådjuren, fåglarna och björnen är fasta per karta, och att hararna följer marken (steg 16.2.4): en hargrupp per KANINER.ytaPerGrupp (450) rutor bra harmark, minst en och högst KANINER.grupperMax (8), så att en större karta med mer harmark får fler grupper upp till taket. Raden om scenariot djurantal säger bara att det prövar 120 och 240 rutor. Fliken Världen, Värmekartor (Harar: kartan och grupperna, Gränser): "högst 4 grupper" är ersatt med en grupp per 450 rutor bra harmark, minst en och högst 8 (steg 16.2.4), och 2–6 harar i varje när beståndet är fullt, färre när det är lägre. Att observera: 16.2.4 är byggt (commit 4c2393fc, och koden nämner steget) men är inte avbockat i Färdplanen. Scenariot djurantal (src/test/scenarier/fas9.ts) kontrollerar fortfarande att kartan med 240 rutor och den med 120 har lika många hargrupper, och det stämmer inte med 16.2.4.

**naturen-1-4**: Dokumentet rättat. Fliken Världen, Värmekartor (Reglerna för lagren, Harar): "jagas de försvinner de där och sprider sig tillbaka om platsen lämnas i fred" är ersatt. Nu står det att jakten inte tar något ur kartan, att hararna ligger i ett bestånd för hela kartan som flockarterna (steg 15.1.200, v544), och att en fälld hare är borta ur sin grupp och beståndet då har ett djur mindre och växer tillbaka med tiden över hela kartan. Under Gränser står nu att en grupp som jagas krymper eftersom de fällda hararna är borta ur den, och att en grupp som jagats slut kommer tillbaka på en ny plats när dess tid är slut, med en storlek efter beståndet då. Kommentarerna överst i src/sim/djur.ts ("Den krymper när den jagas (där lagret är tömt)") och vid grupperOf säger fortfarande det gamla. Det är koden och har inte rättats här.

**naturen-1-5**: Dokumentet rättat. Fliken Världen, Värmekartor (Djur, byggt v29): "kaninen ger 3 kött, 1 ben" är ändrat till "3 kött, 2 ben, 1 skinn och 1 talg (steg 12.1.151)". Steg 12.1.151 är avbockat och säger att kaninen ger 2 ben.

**naturen-2-4**: Dokumentet rättat. Fliken Världen, Värmekartor (Fiskarter och fiskkött): "som senare kan bli agn" är ändrat till att fiskrensen är agn (steg 9.8.7, v523): den som har fiskrens med sig tar den före mörten, och fiskrensen ger lika många fler napp som mörten.

**naturen-2-6**: Dokumentet rättat. Fliken Världen, Värmekartor (Fiske i steg, raden Byggt): om metspöet står nu att det nappar oftare än spjutet och att fisken sitter bättre, inte att det nappar oftast och håller fisken bäst. Efter meningen om mjärden och nätet (steg 9.6.16, v522) står nu att nätet nappar oftast av redskapen och håller fisken bäst. Järnspjutet nämns inte i dokumentet. Det är inte ändrat här.

**naturen-2-7**: Dokumentet rättat. Fliken Bygga, odla och äta, Djuren i detalj (Bikupan, steg 10.10.16): nu står det att tekniken Bikupa kräver korgen, kommer när byn tagit 6 honungskakor ur vildbon (se Teknikernas passiva sätt i fliken Samhället, där tabellen redan säger 6 sedan steg 16.2.11) och också kan prövas fram vid slöjdbänken med hantverket. Kommentaren i teknik.ts ("3 honungskakor") är kod och har inte rättats här.

**naturen-1-3**: Kort gg2 på Frågor och val.

**naturen-2-2,naturen-2-3**: Kort gg3 på Frågor och val.

**naturen-2-8**: Steg 16.3.197.

**naturen-2-5**: Inget behövs. Det dokumentet säger om mörten stämmer med koden: ungefär en tredjedel fler napp (MJARDE.beteNapp 1,33) och en mört per fisketur, för alla redskap och arter, som det avbockade steget 7.4.4 säger. Att masken ändå sitter på kroken när man metar säger inte emot texten, eftersom "bättre än masken" beskriver hur mycket mer det nappar.

