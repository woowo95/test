# Gästerna och färdfolket: 15 fynd som höll

Genomgångens Leta för delen gasterna: 32 påståenden prövades, 15 fynd, 15 höll mot prövaren. Sorteringen står sist i filen.

**gasterna-1** (stämmer inte, märkbart)  
Kod: `src/sim/handel.ts, handlarPrat (rad 682) med gastIgen och gastTillbaka i src/sim/gast.ts; gastPredika i src/sim/religion.ts`  
Dokumentet: Fliken Samhället, Religion, "Tron kommer utifrån (steg 15.1.160)": "Gäster och handlare som kommer igen kan också sprida sin hembys tro. Så får också en världslig by en tro med tiden."  
Fynd: Bara handlaren anropar gastPredika, och bara när gastIgen(s, H) är sann. gastIgen frågar om klanpersonen har en sparad kropp, men gastTillbaka (anropas när handlaren kommer, handel.ts rad 404) gör delete kp.kropp. Under besöket är gastIgen därför alltid falsk, och gastPredika körs aldrig. Ingen gäst sprider tro (räknaren tro_gast kan aldrig öka). Marknadsgäster, företagsgäster och sändebud har inget anrop alls.  
Prövaren: Fyndet stämmer. gastTillbaka (gast.ts rad 221–233) gör `delete kp.kropp` och anropas när handlaren kommer (handel.ts rad 404). Småpratet i pratMedHandlare körs bara när fasen är 'vantar' eller 'handlar', alltså efter ankomsten, och då är gastIgen (rad 220, kräver q.kropp) alltid falsk. gastPredika (religion.ts rad 588) har inget annat anrop i src/sim, så tro_gast kan aldrig öka. Marknadsgästen, företagsgästen och sändebudet anropar den inte heller. Dokumentet säger att gäster och handlare som kommer igen kan sprida sin hembys tro.

**gasterna-2** (delvis, märkbart)  
Kod: `src/sim/liv.ts, framling och framlingBeslut (jämför immigrate, rad 453)`  
Dokumentet: Fliken Samhället, Religion, "Tron kommer utifrån (steg 15.1.160)": "Den som flyttar in från en grannby med tro bär hembyns tro och sprider den som de troende i byn, lite lättare så länge tron är ny där."  
Fynd: Bara nybyggaren i immigrate får inflyttadTro. Den som flyttar från en by i världen kommer som främling (byflytt.ts lägger hen i vl.tillHuvud, och regulate anropar framling(s, undefined, fran)). Varken framling eller framlingBeslut anropar inflyttadTro, så en främling som får stanna har ingen tro från hembyn, även om hembyns rad har en.  
Prövaren: Fyndet stämmer. inflyttadTro anropas bara i immigrate (liv.ts rad 453). Den som flyttar via byflytt.ts hamnar i vl.tillHuvud, och regulate anropar då framling(s, undefined, fran) (liv.ts rad 296). Varken framling (rad 340–368) eller framlingBeslut (rad 410–438) sätter p.tro, och det finns ingen annan väg (grep på troUtifran och inflyttadTro). Den som flyttar in från en by med tro får alltså ingen tro från hembyn. Nybyggarna i immigrate bär däremot tron, så felet gäller bara en del av inflyttningen.

**gasterna-3** (stämmer inte, märkbart)  
Kod: `src/sim/liv.ts, framlingBeslut och regulate; src/sim/byflytt.ts`  
Dokumentet: Fliken Samhället, Flera samhällen, tribut och diplomati, "Från de byggda stegen": "Invandring och utbrytning: en främling kommer ungefär vart tolfte dygn (vart tolfte år i spelet, knappt två veckor i verkligheten), och byn röstar om hen får stanna, som en fråga i röstsystemet (steg 8.3.1)."  
Fynd: Främlingarna kommer bara när någon i världen flyttar till huvudbyn (byflytt.ts, vl.tillHuvud). Det finns ingen takt på ungefär tolv dygn. Ingen fråga i röstsystemet heller (inget i FRAGOR, rost.ts eller lagar.ts): bybon som talat med främlingen, eller ledaren, avgör med en slumpdragning (rnd < taEmotVilja + påbudet, gånger påbudspoängen).  
Prövaren: Fyndet stämmer. Dokumentet säger på två ställen att byn röstar: punkten i Samhället ("en främling kommer ungefär vart tolfte dygn ... byn röstar om hen får stanna, som en fråga i röstsystemet") och Röstsystemet (steg 8.3.1), där "om en främling får stanna" står bland frågorna i FRAGOR. I koden kommer främlingen bara när någon flyttar från en by i världen (liv.ts rad 296), och framling() anropas annars bara i testerna. Ingen takt räknar fram en främling på ungefär tolv dygn. framlingBeslut avgör med `rnd(s,'klan') < v`, där v byggs av taEmotVilja, påbudet och påbudspoängen hos den som pratat med främlingen. Ingen fråga i rost.ts handlar om främlingar; där finns bara talsmannen.

**gasterna-4** (saknas, litet)  
Kod: `src/sim/gastvardag.ts, gastDor; src/sim/gast.ts, gastTingBort; src/sim/liv.ts, sandebud och beskedVerkar`  
Dokumentet: Fliken Samhället, Flera samhällen, "Grannbyns bud i huvudbyn": "Dör budet före samtalet har hen inte sagt något, och det hen bär blir liggande på marken som en död gästs andra saker."  
Fynd: Gåvan ligger i gästraden (g.gava, en lista HVara), inte bland tingen i s.gastTing. gastDor och kartstridens dödsväg anropar bara gastTingBort, som lägger ut tingen. g.gava läggs aldrig på marken, så gåvan försvinner när budet dör.  
Prövaren: Fyndet stämmer. sandebud (liv.ts rad 304–315) lägger gåvan i gästraden (`gava` i GastRad), inte i s.gastTing. gastDor (gastvardag.ts rad 167) och kartstrid.ts fall anropar bara gastTingBort, och den lägger bara ut s.gastTing och byns ting. Inget lägger g.gava på marken (grep: g.gava läses bara i beskedVerkar och i fangeval). Dör budet försvinner gåvan, fast dokumentet säger att det budet bär ska bli liggande på marken.

**gasterna-5** (delvis, litet)  
Kod: `src/sim/kartstrid.ts, fall (rad 247); src/sim/rovare.ts, gastKrok.dod`  
Dokumentet: Fliken Samhället, Religion, "Skändningen (10.4.13)": "En gäst som dör får en egen rad i KVARLEVOR (främling, att se den minus 0,05)." Och "Grannbyns bud i huvudbyn": "Dödas budet i byn gäller raden dödade i BYHANDELSER."  
Fynd: När en gäst dör i en strid på kartan körs gastKrok.dod, som bara gäller rövare i en flock. Annars sätts bara died och cause, och gastTingBort körs. Gäster utanför en rövarflock kan vara med i slagsmål (kartstrid.ts rad 188), t.ex. sändebudet, handlaren, marknadsgästen eller fången. De får då ingen kropp i KVARLEVOR (nyKvarleva körs bara i gastDor), handlarenDog körs inte och det blir ingen notis. Ingen väg i koden ger byHandelse 'dodade' när ett sändebud dödas.  
Prövaren: Fyndet stämmer. I kartstrid.ts fall (rad 247) går en gäst till gastKrok.dod, som slutar direkt om gästen inte hör till en rövarflock (rovare.ts rad 1278–1280). Annars sätts bara died och cause, och gastTingBort körs. nyKvarleva(s,'framling',…), handlarenDog och notisen finns bara i gastDor. Det finns verkliga vägar dit: fången slåss vid fängelsets dörr (steg.ts rad 331, fången är en gäst utanför flocken), och björnens och vargarnas strider tar med gäster (bjorn.ts och varg.ts, `p.gast ? p.died === undefined ...`). Ingen väg i koden ger 'dodade' för ett sändebud; klanHandelse 'dodade' finns bara i rovare.ts.

**gasterna-6** (delvis, litet)  
Kod: `src/sim/ort.ts, gastensPlatser; anrop i handel.ts (rad 407), liv.ts framling (rad 357), rovare.ts (rad 206)`  
Dokumentet: Fliken Samhället, Flera samhällen, "Platsen i minnet (blocket ORT)": "En plats blir besökt för alla i ett sällskap som når den, och en gäst har sin hemby som besökt."  
Fynd: gastensPlatser (hembyn och det den känner) körs bara för handlaren, främlingen och rövarna. Sändebudet (liv.ts sandebud), marknadsgästen (marknadsgast.ts nyMarknadsgast), företagsgästen (foretagsgast.ts nyForetagsgast) och följet minns ingen hemby, om inte en sparad kropp råkar ha det.  
Prövaren: Fyndet stämmer. gastensPlatser anropas bara i rovare.ts rad 206, handel.ts rad 407 och liv.ts rad 357 (framling), och nyGast gör det inte själv. sandebud, nyMarknadsgast och nyForetagsgast lär inte gästen hembyn. Bara om en sparad kropp återställs via gastTillbaka kan gästen ha den med sig. Skillnaden är liten: horOmGast tar hembyn ur klanen (gastHemOrt), så ledaren får ändå veta var ett sändebud kommer ifrån. Dokumentets regel att en gäst har sin hemby som besökt följs ändå inte för de här sorterna.

**gasterna-7** (delvis, litet)  
Kod: `src/sim/klaner.ts, kandIgen; src/sim/marknadsgast.ts, nyMarknadsgast; src/sim/foretagsgast.ts, nyForetagsgast; src/sim/gast.ts, gastHem`  
Dokumentet: Fliken Samhället, Flera samhällen, "Grannbyns folk": "En grannby har inte fler personer än sitt folk. ... när huvudbyn känner lika många därifrån som byn har, är nästa kund, handlare eller rövare därifrån någon man redan känner, som kommer igen: helst en med samma roll som är hemma. Den som redan är i byn kommer inte en gång till."  
Fynd: kandIgen ger undefined när alla kända redan är i byn, för listan borta är då tom. nyMarknadsgast och nyForetagsgast gör då en ny person med makeName, och gastHem lägger hen till k.personer när hen går hem. En marknad med fler gäster från en liten by än byn har folk gör därför att antalet kända personer växer över folket.  
Prövaren: Fyndet stämmer. kandIgen (klaner.ts rad 80–86) returnerar undefined när borta är tom, alltså när alla levande kända är gäster i byn. nyMarknadsgast (rad 204–206) och nyForetagsgast (rad 104–106) gör då en ny person med makeName. gastHem (gast.ts rad 211) lägger till hen i k.personer när hen går hem, om sorten inte är handlare. Inget i koden kortar k.personer till folket (bara radperson.ts och fardfolk.ts tar bort enskilda). Antalet kända kan därför bli större än byns folk, tvärt emot "En grannby har inte fler personer än sitt folk". Det händer sällan: det krävs fler samtidiga gäster än en liten by har kända.

**gasterna-2-1** (stämmer inte, märkbart)  
Kod: `src/sim/liv.ts sandebud (gåvan läggs i GastRad.gava) och src/sim/gastvardag.ts gastDor / src/sim/gast.ts gastTingBort; src/sim/kartstrid.ts fall`  
Dokumentet: Fliken Samhället, Grannbyns bud i huvudbyn: "Dör budet före samtalet har hen inte sagt något, och det hen bär blir liggande på marken som en död gästs andra saker."  
Fynd: Gåvan ligger i listan p.gast.gava och inte bland budets ting (s.gastTing). När budet dör lägger gastTingBort bara tingen på rutan, så gåvan försvinner helt. Den kommer inte heller tillbaka till grannbyn, eftersom beskedFram i byhandling.ts redan har tömt f.last.  
Prövaren: Fyndet stämmer; det är samma sak som gasterna-4. Gåvan ligger i p.gast.gava (liv.ts sandebud), och gastTingBort lägger bara s.gastTing på rutan. Grannbyn får inte gåvan tillbaka: beskedFram (byhandling.ts rad 686) flyttar f.last.varor till budTillHuvud och sätter `f.last = undefined`. Gåvan försvinner alltså ur världen när budet dör, i stället för att bli liggande på marken som dokumentet säger.

**gasterna-2-2** (saknas, märkbart)  
Kod: `src/sim/kartstrid.ts fall (grenen p.gast) och src/sim/rovare.ts gastKrok.dod`  
Dokumentet: Fliken Samhället, Grannbyns bud i huvudbyn: "Dödas budet i byn gäller raden dödade i BYHANDELSER."  
Fynd: Bara rövare får klanHandelse 'dodade' (gastKrok.dod i rovare.ts, som avbryter direkt när gästen inte hör till en rövarflock). Ett sändebud som dödas i en strid får bara died och gastTingBort. Ingen byhändelse dödade räknas, och ingen kvarleva läggs heller, fast det står i Skändningen att en gäst som dör får en egen rad i KVARLEVOR.  
Prövaren: Fyndet stämmer. klanHandelse 'dodade' för en gäst finns bara i gastKrok.dod (rovare.ts rad 1284), och den avbryter när gästen inte hör till en rövarflock. Ett sändebud som dör i en strid på kartan får bara died, cause och gastTingBort (kartstrid.ts rad 247). Det blir ingen byHandelse 'dodade' och ingen rad i KVARLEVOR, eftersom nyKvarleva bara finns i gastDor. Det finns ingen strid där byborna anfaller ett bud, men budet kan hamna i björnens eller vargarnas strid. Då saknas i alla fall kvarlevan som dokumentet kräver för varje gäst som dör.

**gasterna-2-3** (delvis, litet)  
Kod: `src/sim/liv.ts framlingSteg och beskedVerkar; src/sim/tankar.ts pratadeSandebud`  
Dokumentet: Fliken Samhället, Grannbyns bud i huvudbyn: "När samtalet är slut ändras huvudbyns syn på avsändaren, gåvan som budet bär läggs i byns förråd, och ledaren får en tanke efter tonen."  
Fynd: Ledaren får tanken pratadeSandebud (+0,05) när samtalet börjar, och den är densamma vid ett vänligt och ett ovänligt besked. beskedVerkar, som körs när samtalet är slut, ger ingen tanke alls.  
Prövaren: Fyndet stämmer. Den enda tanken är pratadeSandebud (tankar.ts rad 131, v 0.05). Den ges när samtalet börjar (liv.ts rad 381) och är densamma vid ett vänligt och ett ovänligt besked. beskedVerkar (liv.ts rad 318–337) ändrar synen och lägger gåvan i förrådet men ger ingen tanke. Dokumentet säger att ledaren får en tanke efter tonen när samtalet är slut.

**gasterna-2-4** (stämmer inte, märkbart)  
Kod: `src/sim/byhandling.ts beskedTon (med vanVilja, fejdMot, radsla)`  
Dokumentet: Fliken Samhället, Varför en by skickar besked: "Vänligt: handelsvinsten byn tror på hos den andra byn plus rädslan för den (den andras styrka mot den egna, gånger den andras skala Krigisk), gånger empati, karisma och trons Fridsam, minus resans dygn gånger ledens fara. Ovänligt: byns egen negativa syn på den andra, gånger aggression, trons Krigisk och seden Krig, gånger den egna styrkan mot den andras."  
Fynd: Det vänliga är vanVilja (hur långt relationen ligger under målet 30) gånger (0,5 + karisma) gånger radsla gånger (1 − egen Krigisk/2), minus en fast kostnad (beskedKostnad 0,15). Handelsvinsten, empatin, den andras skala Krigisk och resans dygn gånger ledens fara finns inte med. Det ovänliga är fejdMot gånger (0,5 + aggression) gånger (0,5 + krig) delat med radsla, och seden Krig finns inte med.  
Prövaren: Fyndet stämmer. Det vänliga i beskedTon (byhandling.ts rad 375–380) är vanVilja × (0,5 + karisma) × radsla × (1 − krig/2) − beskedKostnad. Det ovänliga är fejd × (0,5 + aggression) × (0,5 + krig) / radsla − beskedKostnad, där krig är den egna trons krigiskhet (ByCtx.krig = r.tro.krig). Det som saknas mot dokumentet: handelsvinsten, empatin, den andra byns skala Krigisk, resans dygn gånger ledens fara (bara en fast kostnad på 0,15) och seden Krig. Rädslan (radsla) och trons Fridsam (1 − krig/2) finns, så formeln är bara delvis som dokumentet säger.

**gasterna-2-5** (saknas, märkbart)  
Kod: `src/sim/sandebud.ts huvudBudVal; src/sim/byhandling.ts BYHANDLINGAR.besked och beskedTon`  
Dokumentet: Fliken Samhället, Varför en by skickar besked: "Poängen räknas för en person: den som har makten för staten och trons ledare för kyrkan, i huvudbyn som i grannbyn. Kyrkans poäng väger tron tyngre: hur lika de två byarnas tro är i det vänliga, och trons Krigisk mot en by med annan tro i det ovänliga."  
Fynd: I huvudbyn räknar kyrkan med samma beskedTon som staten. Bara egenskaperna (led) byts mot översteprästens, och hur lika troerna är eller om tron är en annan vägs inte in. Grannbyarna väljer raden besked en gång, med ledarens egenskaper, så där finns ingen kyrka som sänder bud.  
Prövaren: Fyndet stämmer. huvudBudVal (sandebud.ts rad 35–53) räknar beskedTon på samma sätt för staten och kyrkan. Bara led byts mot budgivarens egenskaper, och c.krig är huvudbyns rads tro. Hur lika de två byarnas tro är, och trons Krigisk mot en by med annan tro, finns inte med. Grannbyarna har bara raden besked i BYHANDLINGAR, med ledarens egenskaper (byCtx), så där finns ingen kyrka som skickar bud. Dokumentet säger att kyrkans poäng väger tron tyngre, i huvudbyn som i grannbyn.

**gasterna-2-6** (stämmer inte, märkbart)  
Kod: `src/sim/foretagsgast.ts RANG.hovding och nyForetagsgast`  
Dokumentet: Fliken Människan, Gästerna och ryktet (steg 14.1.10 och 14.1.11): "En hövding, en präst eller en rik person är en finare gäst av det hen är."  
Fynd: RANG.hovding.roll är /hövding/i (med ö), men klanens hövding sparas med roll 'hovding' (utan ö) i radperson.ts. Därför är har alltid tom för en hövding, och nyForetagsgast byter id till 'rik' ("if (id === 'hovding' && !har.length) id = 'rik'"). En hövding kommer aldrig som gäst, inte heller när rang skickas med.  
Prövaren: Fyndet stämmer. RANG.hovding.roll är /hövding/i (foretagsgast.ts rad 59), men klanens hövding sparas med roll 'hovding' utan ö (radperson.ts rad 57, klaner.ts rad 113), och ingen roll sätts någonstans med ö. Därför är `har` alltid tom, och rad 103 byter id till 'rik'. Ingen hövding kommer som företagets gäst, inte heller när rang = 'hovding' skickas med. Dokumentet säger att hövdingen är en av de finare gästerna.

**gasterna-2-7** (delvis, litet)  
Kod: `src/sim/handel.ts pratMedHandlare; src/sim/religion.ts gastPredika`  
Dokumentet: Fliken Samhället, Tron kommer utifrån (steg 15.1.160): "Gäster och handlare som kommer igen kan också sprida sin hembys tro."  
Fynd: gastPredika anropas bara i handlarens småprat. Marknadsgäster, företagens gäster och andra gäster som kommer igen samtalar med byborna (converse) men sprider aldrig sin hembys tro.  
Prövaren: Fyndet stämmer. gastPredika anropas bara i pratMedHandlare (handel.ts rad 682). Varken converse, marknadsgästens fritid eller företagets gäst anropar den, så de sprider aldrig hembyns tro. Det är värre än fyndet säger: enligt gasterna-1 sprider inte heller handlaren tron, eftersom gastIgen alltid är falsk under besöket.

**gasterna-2-8** (delvis, litet)  
Kod: `src/sim/ort.ts gastensPlatser, anropad i rovare.ts, handel.ts och liv.ts framling`  
Dokumentet: Fliken Samhället, Platsen i minnet (blocket ORT): "En plats blir besökt för alla i ett sällskap som når den, och en gäst har sin hemby som besökt."  
Fynd: Bara rövaren, handlaren och främlingen får platserna i hembyn (gastensPlatser). Sändebudet (liv.ts sandebud), marknadsgästen (marknadsgast.ts nyMarknadsgast) och företagets gäst (foretagsgast.ts nyForetagsgast) får ingen lärdom om sin hemby och kan inte berätta om den i samtalen.  
Prövaren: Fyndet stämmer, som gasterna-6. gastensPlatser anropas bara för rövaren, handlaren och främlingen. Sändebudet, marknadsgästen och företagets gäst får ingen lärdom om sin hemby, så de har den inte med sig i samtalen med byborna. En begränsning: horOmGast tar hembyn ur klanen, inte ur gästens lärdomar, så ledaren som pratar med ett sändebud får ändå veta var det kommer ifrån (liv.ts rad 381).

## Sorteringen

**gasterna-1,gasterna-2-7**: Steg 16.3.241.

**gasterna-2**: Steg 16.3.242.

**gasterna-3**: Dokumentet rättat. Fliken Samhället, Flera samhällen, tribut och diplomati, listan "Från de byggda stegen": punkten om invandring är omskriven. De byggda stegen 11.3.5 (v531) och 11.6.13 (v532) gör att främlingarna kommer med flytten mellan byarna, och 4.4.4.2 (v244) låter ledaren avgöra. Nu står det: "den som flyttar från en by i världen till huvudbyn kommer som främling (11.3.5, 11.6.13). Det finns ingen egen takt för främlingarna; de kommer när folk flyttar. Ledaren avgör om hen får stanna, efter byns vilja att ta emot och påbudet Gäster och främlingar, och utan ledare avgör byn. Byn röstar inte om främlingen." Resten av punkten, om utbrytningen, är kvar. Att notera: koden i framlingBeslut har redan det som står i det obockade steget 16.1.77 (lydnaden hos den som talat med främlingen, och brottet läggs på hen). Steget kan behöva bockas av eller strykas av den som går igenom Färdplanen.

**gasterna-4,gasterna-2-1**: Steg 16.3.243.

**gasterna-5,gasterna-2-2**: Steg 16.3.244.

**gasterna-6,gasterna-2-8**: Steg 16.3.245.

**gasterna-7**: Steg 16.3.246.

**gasterna-2-3**: Steg 16.3.247.

**gasterna-2-4**: Steg 16.3.248.

**gasterna-2-5**: Kort gg22 på Frågor och val.

**gasterna-2-6**: Steg 16.3.249.

