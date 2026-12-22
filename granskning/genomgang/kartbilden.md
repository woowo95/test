# Kartbilden: 16 fynd som höll

Genomgångens Leta för delen kartbilden: 32 påståenden prövades, 19 fynd, 16 höll mot prövaren. Sorteringen (dokumentet rättas, steg sist i 16.3 eller kort på Frågor och val) skrivs in här när den är gjord.

**kartbilden-1** (stämmer inte, märkbart)  
Kod: `src/ui/natt.ts, FRAG (uPal[32], uM1[32], uM2[32], uM3[32] och slingorna i < 32); samma sak i src/ui/skugga.ts, FRAG; jämför FARGER i src/palett.ts`  
Dokumentet: Spelaren och bilden, Världen och det visuella (Bildstil): "Med färgningen (13.3.2) får den två ramper till, blå och lila, lika dämpade och med samma steg från mörkt till ljust som de andra, och blir 40 färger i tio ramper." och "Natten byter varje färg mot en mörkare ur paletten."  
Fynd: Paletten i palett.ts har 40 färger, men nattens och skuggornas filter läser bara de 32 första. Blått och lila (färg 33–40) finns inte i slingan, så så snart nattfiltret är på (skymning och natt, också i eldens ljus) byts blå och lila kläder mot närmaste färg i de gamla ramperna, t.ex. skiffer, och tappar sin färg. Färdplanens 13.3.2 säger att de 40 färgerna ska gälla "också på natten".  
Prövaren: natt.ts FRAG har uPal/uM1–uM3[32] och båda slingorna går till 32, medan FARGER har 40 färger med blå och lila på plats 33–40. Färgen byts alltså till närmaste av de gamla 32 när filtret är på, även i eldljus (m <= 0). skugga.ts har samma gräns men gäller bara mark och golv, så kläderna drabbas bara av nattfiltret. 13.3.2 (avbockat, v536) säger 40 färger också på natten.

**kartbilden-2** (delvis, märkbart)  
Kod: `src/ui/arbetsbild.ts, ARBETEN; src/ui/manniskor.ts, drawPeople (arb och arm)`  
Dokumentet: Spelaren och bilden, Kartbilden och panelerna (Sitta vid bänken): "Har en station en sittplats (sitt i STATIONER) sitter den som arbetar där på stolen, vänd mot bänken och med arbetets rörelse i armarna."  
Fynd: Rörelsen kommer bara för handlingar som har en egen rad i ARBETEN. Av det som görs vid slöjdbänken, snickarbänken, skrivpulpeten och drejskivan har bara yxa, kniv och spjut en rad. Den som tvinnar rep, syr, skriver, drejar eller snickrar något annat sitter med armarna hängande och stilla.  
Prövaren: Slöjdbänken, snickarbänken, skrivpulpeten och drejskivan har alla sitt: true. drawPeople hämtar rörelsen ur ARBETEN[gor], och av bänkarnas handlingar har bara yxa, kniv och spjut en rad. Övriga får arm 'hanga' och ingen rörelse, fast dokumentet kräver arbetets rörelse i armarna.

**kartbilden-3** (särfall, märkbart)  
Kod: `src/ui/arbetsbild.ts, ARBETEN; src/ui/manniskor.ts, konstanten SLA och raden let arm`  
Dokumentet: Spelaren och bilden, Världen och det visuella (Från de byggda stegen, steg 5.2.4.8): "En handling pekar på en rörelse, ett redskap, en effekt och ett material, och alla går i samma takt."  
Fynd: Kopplingen är en lista med handlingarnas namn i gränssnittet och inte ett fält på handlingens rad i ACTS, och bredvid den finns en andra namnlista, SLA (falla, bygga, krossa, slakta, yxa, dorr), som bestämmer armen. Handlingar som inte är med i någon lista, t.ex. smida, blasa, klyva_plank, rojaSly, klippa och mjolka, får ingen rörelse alls. Ett fält per handling eller ett standardvärde per slag (SLAG) skulle täcka alla.  
Prövaren: Dokumentet säger att en handling pekar på en rörelse. ARBETEN täcker bara ett tiotal handlingar och har inget standardvärde, så smida, blasa, klyva_plank, rojaSly, klippa och mjolka får ingen rörelse. Rättelse: SLA påverkar i praktiken inte bilden, för alla sex namnen finns i ARBETEN och ab.arm skriver över. Den är en död dubblett som kan tas bort. Samma grundorsak som kartbilden-2; bör rättas ihop.

**kartbilden-4** (delvis, litet)  
Kod: `src/ui/stalle.ts, vidArbetet (fältet vidRutan i ACTS, src/sim/handlingar.ts); src/sim/val.ts, raden klippa`  
Dokumentet: Spelaren och bilden, Kartbilden och panelerna (Stå vid arbetet, steg 10.2.78): "Den som arbetar med en ruta (trädet som fälls, bygget, stationen, fåret som klipps) står alltid på en ruta intill den, aldrig på den, och är alltid vänd mot den."  
Fynd: Bilden ställer bara figuren bredvid för handlingar med vidRutan: falla, hugga, klyva, rojaSly och stubbe. klippa saknar fältet, och val.ts sätter platsen till fårets egen punkt (spot: d.x, d.y). Den som klipper ritas därför ovanpå fåret, vänd åt det håll hen kom ifrån.  
Prövaren: Dokumentet nämner uttryckligen fåret som klipps. klippa saknar vidRutan i ACTS, val.ts sätter spot till fårets egen punkt, och vidArbetet ger då undefined. Klippning sker inte vid en station, så inget annat flyttar eller vänder figuren.

**kartbilden-5** (saknas, märkbart)  
Kod: `src/ui/tona.ts, drawTona; src/ui/trad.ts, tonaTrad`  
Dokumentet: Spelaren och bilden, Kartbilden och panelerna (Träden): "Alla kronor som når inom en ruta från en person (steg 10.2.81) (eller från en markerad ruta utan träd) blir helt genomskinliga, och bara stubben ritas kvar och tonar ut mot kanten så att det inte blinkar (steg 9.2.88)."  
Fynd: Ringen (listan nara) fylls bara med byborna och gästerna. Det markerade skickas bara med när det är ett träd (ui.sak som börjar med "r:"), och finns inget träd på rutan gör tonaTrad ingenting. En markerad hög, stubbe, stock, station eller annan ruta utan träd får alltså inga genomskinliga kronor runt sig; högst rastreras en krona som ligger precis framför en sak på marken, en station eller ett hus, markerad eller inte.  
Prövaren: drawTona lägger bara byborna och gästerna i nara, och valt skickas bara för ui.sak som börjar på 'r:'. tonaTrad gör inget med valt när det inte finns någon trädbild på rutan. Dokumentet kräver genomskinliga kronor runt en markerad ruta utan träd på två ställen (Träden, Markeringen av ett träd). Samma fynd som kartbilden-2-2.

**kartbilden-7** (stämmer inte, litet)  
Kod: `src/ui/stalle.ts, stalle (if (l.gor === 'vila') return 'ligga'); src/ui/manniskor.ts, liggBild`  
Dokumentet: Spelaren och bilden, Kartbilden och panelerna (Figurerna): "Figuren sitter bara på en sittplats, en stubbe eller stol vid ett bord eller stolen vid en bänk; den som samtalar, vilar eller äter utan sittplats står."  
Fynd: Den som vilar utan sittplats ritas liggande på marken, aldrig stående. Koden följer de senare stegen 10.2.76 och 16.1.12, så här är det dokumentets mening som är gammal och behöver skrivas om. Villkoret nämner handlingen vila vid namn, fast sittandet är ett fält i ACTS (sitta).  
Prövaren: stalle() ger 'ligga' för vila utan sittplats, och liggBild ritar det. Det följer 10.2.76 ('aldrig stående') och 16.1.12, medan stycket Figurerna fortfarande säger att den som vilar utan sittplats står. Koden är rätt; det är dokumentets mening som ska skrivas om.

**kartbilden-2-1** (delvis, grundläggande)  
Kod: `src/ui/gaster.ts, GASTER; src/ui/manniskor.ts, ritaRovarna och drawPeople (raden `if (!f || !sedd.has(p.id) ...) continue`)`  
Dokumentet: "Alla andra på kartan har sitt namn i liten text under fötterna (ui/namnskyltar.ts), också gästerna: handlaren och hens följe, främlingen, sändebudet, fången, kunden, besökaren, marknadsgästen och rövaren (steg 16.3.62)." (Spelaren och bilden, Kartbilden och panelerna: Namnskyltarna)  
Fynd: GASTER har bara rader för handlare, rövare, främling, torg, kund och sändebud. Gästsorterna folje, fange och besok i GASTSORTER saknar rad, så de får ingen figur. Därmed får de inget namn, ingen ljuscirkel och går inte att trycka på; av karavanens läger ritas bara tält, vagnar och djur.  
Prövaren: GASTER har rader för handlare, rövare, främling, torg, kund och sändebud, men inga för folje, fange och besok. Gäster ritas bara via gaster(), och living() utesluter dem. figurFot saknas då, så namnet hoppas över i drawPeople, och gastAt och ljuscirklarna använder samma lista. Dokumentet och 16.3.62 räknar upp följet, fången och besökaren.

**kartbilden-2-2** (saknas, märkbart)  
Kod: `src/ui/tona.ts, drawTona (och tonaTrad i src/ui/trad.ts)`  
Dokumentet: "När en ruta utan träd är markerad blir kronorna runt den genomskinliga, som runt en person." (Spelaren och bilden, Kartbilden och panelerna: Markeringen av ett träd)  
Fynd: Listan nara, som gör kronorna i ringen till bara stam, fylls bara med byborna och gästerna. Den enda markering som läses är ett träd (ui.sak som börjar på "r:"). En markerad stubbe, stock, fältruta, grav eller lagerruta ändrar inga kronor, fast kommentaren i trad.ts säger att ringen gäller "folket och det man valt".  
Prövaren: Stämmer, men är samma fynd som kartbilden-5: nara får bara folk och gäster, och bara ett markerat träd ('r:') skickas till tonaTrad. En markerad ruta utan träd ändrar inga kronor. Räkna dem som en rättning.

**kartbilden-2-3** (stämmer inte, märkbart)  
Kod: `src/ui/terrang.ts, drawNight (DJUPNATT * (1 - lightLevel(t))); src/sim/tid.ts, lightLevel; src/ui/natt.ts, stallNatt`  
Dokumentet: "Mörkret läggs i hela steg över kartan: skymningen ett steg, natten två och mitt i natten tre (MORKARE i palett.ts), utan raster mellan stegen" (Spelaren och bilden, Kartbilden och panelerna: Natten)  
Fynd: lightLevel är 0 hela tiden från 19.30 till 06.30, så hela natten ligger på tre steg. Ett och två steg finns bara under skymningens och gryningens enda timme, ungefär 20 minuter var. Någon skillnad mellan natt och mitt i natten finns inte.  
Prövaren: lightLevel är 0 från 19.30 till 06.30, så klockans mörker är DJUPNATT = 3 hela natten. Steg ett och två syns bara under skymningens och gryningens timme. Dokumentet säger skymningen ett steg, natten två och mitt i natten tre. Inget annat ställe i drawNight eller stallNatt skiljer natten från mitt i natten.

**kartbilden-2-4** (delvis, märkbart)  
Kod: `src/ui/manniskor.ts, drawPeople (pratRuta vid hp.y * TS - 13, två ställen); src/ui/handel.ts, drawGodkant (handslaget vid q.y * TS - 18)`  
Dokumentet: "Alla symboler som ritas över en person (aktiviteten, samtalet, Zzz och de andra) står ovanför huvudet med lite luft emellan, så att ansiktet alltid syns." (Spelaren och bilden, Kartbilden och panelerna: Symbolerna över huvudet)  
Fynd: Byborna räknar symbolens plats från figurens topp plus SYMBOL_LUFT (8 punkter). Handlarens bubbla ställs i stället med mitten på fast höjd 13 punkter över platsen. Figuren är 20 punkter hög med toppen ungefär 14 punkter över platsen, så bubblan täcker ansiktet. Handslaget (10 punkter högt från -18) ligger också över ansiktet på båda som byter.  
Prövaren: Bubblorna för handlaren ritas med mitten på hp.y*TS - 13 på två ställen, medan figuren (20 punkter hög, foten vid y + 4,5) har toppen ungefär 14–15 punkter över platsen. Bubblan täcker då ansiktet. Handslaget ritas från q.y*TS - 18 och är 10 punkter högt, alltså också över ansiktet. Byborna och rövarna räknar från figurens topp med SYMBOL_LUFT.

**kartbilden-2-5** (delvis, litet)  
Kod: `src/ui/vaderbild.ts, drawVader (steg) jämfört med src/ui/terrang.ts, drawNight`  
Dokumentet: "Regnets färger tas ur samma mörkare steg som kartan (MORKARE i palett.ts), så att regnet blir mörkare i skymningen och på natten i stället för att lysa ljust." (Spelaren och bilden, Kartbilden och panelerna: Regnet på natten)  
Fynd: Kartans mörker är klockans mörker plus vaderMork (moln, regn och dimma, upp till 0,8 steg eller mer), men regnets steg räknas bara ur lightLevel. När det regnar i skymningen eller gryningen kan kartan därför ligga ett steg mörkare än dropparna. Regnet byter dessutom steg på en gång över hela skärmen, medan kartans steg sveper över under en minut.  
Prövaren: drawNight lägger vaderMork (moln 0,5 och regn 0,3 plus dimma) till klockans mörker, men drawVader räknar steget bara ur lightLevel. I skymning och gryning med regn kan kartan därför ligga ett steg mörkare än dropparna. Regnet byter dessutom steg direkt medan kartan sveper i en minut. På djup natt är båda 3, så skillnaden är liten.

**kartbilden-2-7** (delvis, märkbart)  
Kod: `src/ui/manniskor.ts, ritaRovarna (ben, arm och ligger)`  
Dokumentet: "Den som sitter vid vattnet, samtalar, vilar, värmer sig eller kokar har stående eller sittande bild. Vakten prövar det bilden faktiskt får in, för varje handling i ACTS." (Spelaren och bilden, Kartbilden och panelerna: En källa för rörelsen)  
Fynd: Gästerna går inte genom stalle(), vidStationen eller iSangen. En gäst ritas bara gående, stående, i strid eller fallen. En kund som "Äter vid bordet" (gaster.ts) ritas därför stående, och en gäst som sover eller vilar ritas också stående, utan symbol över huvudet.  
Prövaren: ritaRovarna ger bara gång, stå, strid eller ligga när kämpen fallit, och anropar aldrig stalle() eller iSangen. Gäster sover på riktigt (g.sover i gastvardag.ts: handlaren, kunden i köpt bädd) och kunder får handlingen maltid på en ledig plats, men båda ritas stående utan symbol. Dokumentet säger att den som sover ligger. Att den som vilar står är däremot tillåtet i meningen som citeras.

**kartbilden-2-8** (särfall, litet)  
Kod: `src/ui/manniskor.ts, ritaRovarna (sp.texture = figurTex(...))`  
Dokumentet: "Handlaren ritas som en person, med kropp, hår och kläder som slumpas fram på samma sätt som kolonisterna, i stället för som en cirkel." (Spelaren och bilden, Kartbilden och panelerna: Handlaren)  
Fynd: Figuren väljs med namngivna fall: rövare får rovarSkapad, den vars sort är texten 'Främling' får skapad, och alla andra (sändebud, kund, marknadsgäst) får handlarSkapad. En ny gästsort ser alltså ut som en handlare tills någon ändrar villkoret. Vilket utseende sorten har borde stå på dess rad i GASTER eller GASTSORTER.  
Prövaren: Figuren väljs med r ? rovarSkapad : g.sort === 'Främling' ? skapad : handlarSkapad, alltså på en visningstext, och sändebud, kund och marknadsgäst faller i handlarens gren. Meningen om handlaren är i sig uppfylld (varje gäst får ett eget slumpat utseende ur namnet), så det är bara ett särfall mot principen om register: inget syns fel för handlaren själv.

**kartbilden-2-9** (särfall, märkbart)  
Kod: `src/ui/interaktion.ts, showHover (here = living(s)); src/ui/manniskor.ts, drawPeople (medGast, s.handlare?.id === o) och ritaRovarna (bb = r && ...); src/sim/gastvardag.ts (converse utan events)`  
Dokumentet: "Pekar man på någon som pratar säger texten vad slags samtal det är, så att pratbubblans färg får ett ord." (Spelaren och bilden, Tydligare gränssnitt: kartan och det runt om)  
Fynd: Rutan i hörnet räknar bara upp byborna: pekar man på en gäst står varken namnet, handlingen eller samtalet där. Bubblor för gäster finns bara i två namngivna fall, handlaren och rövarna. När en marknadsgäst samtalar anropas converse utan events, så samtalet ger ingen egen bubbla hos någon av dem.  
Prövaren: showHover bygger here ur living(s), och alive() utesluter gäster, så ingen gäst nämns i rutan. gastvardag.ts anropar converse(s, p, [q]) utan events, så marknadsgästens samtal ger ingen bubbla. Gästbubblor ritas bara för handlaren och rövarna.

**kartbilden-2-10** (delvis, litet)  
Kod: `src/ui/natt.ts, FRAG (m = clamp(sb - max(3.3 * ljus, folk), 0.0, 3.0)) och SKEN_BORJAR`  
Dokumentet: "skenet är fullt ljust ut till ungefär en tredjedel av räckvidden, tonar sedan ut i en mjuk kurva och fortsätter som ett svagt sken en fjärdedel utanför räckvidden (MORKER.skenUt)" (Spelaren och bilden, Kartan: sömnen, zoomen, skenet och gången)  
Fynd: Kurvan börjar vid en tredjedel, men ljuset gångras med 3,3 innan det dras från mörkret. Allt mörker är därför borta längre ut: enligt min uträkning till ungefär halva räckvidden vid tre steg mörker, tre fjärdedelar vid två steg och nio tiondelar vid ett steg i skymningen.  
Prövaren: Efterräknat ur FRAG: med uBorjar = 0,267 av skenets radie och 3,3 * ljus är mörkret helt borta till cirka 0,50 av räckvidden vid tre steg, 0,73 vid två och 0,92 vid ett. Dokumentet säger fullt ljust till ungefär en tredjedel. Litet: antingen justeras faktorn eller skrivs meningen om, tillsammans med stycket Eldens ljus som säger halva vägen.

**kartbilden-2-11** (delvis, litet)  
Kod: `src/ui/natt.ts, stallNatt (folk.slice(0, MAX_FOLK), MAX_FOLK = 64); src/ui/terrang.ts, drawNight`  
Dokumentet: "I mörkret har varje människa på kartan en liten, svag ljuscirkel runt sig, så att man ser var folk är." (Spelaren och bilden, Ljuset kring människorna)  
Fynd: Högst 64 cirklar ritas, och de tas i listans ordning med byborna först och gästerna sist, utan att välja dem som syns på skärmen (ljuskällorna har ett sådant urval i ljusIVyn). I en by med 50 invånare och många gäster eller rövare blir de sista utan cirkel, också när de är mitt på skärmen.  
Prövaren: stallNatt tar folk.slice(0, 64) ur listan [byborna, gästerna] som drawNight bygger utan urval efter skärmen; bara de som står vid en ljuskälla som bärs eller är uppsatt filtreras bort. Eldarna har ljusIVyn. Över 64 personer på kartan tappar de sista gästerna sin cirkel, fast dokumentet säger varje människa. Händer bara i stora byar med många gäster.

## Sorteringen

- **kartbilden-1**: steg 16.3.386.
- **kartbilden-2,kartbilden-3**: steg 16.3.387.
- **kartbilden-4**: steg 16.3.388.
- **kartbilden-5,kartbilden-2-2**: steg 16.3.389.
- **kartbilden-7**: dokument. Fliken Spelaren och bilden, Kartbilden och panelerna. I stycket Figurerna står nu att den som samtalar eller äter utan sittplats står, och att den som vilar utan sittplats ligger på marken (steg 10.2.76, avbockat). I stycket En källa för rörelsen står nu att den som vilar sitter på en sittplats eller ligger. Att koden nämner handlingen vila vid namn tas med i steget för kartbilden-2-7. Steg 16.1.12 är byggt i koden (liggBild i manniskor.ts) men är inte avbockat i Färdplanen.
- **kartbilden-2-1**: steg 16.3.390.
- **kartbilden-2-3**: steg 16.3.391.
- **kartbilden-2-4**: steg 16.3.392.
- **kartbilden-2-5**: steg 16.3.393.
- **kartbilden-2-7**: steg 16.3.394.
- **kartbilden-2-8**: steg 16.3.395.
- **kartbilden-2-9**: steg 16.3.396.
- **kartbilden-2-10**: steg 16.3.397.
- **kartbilden-2-11**: steg 16.3.398.
