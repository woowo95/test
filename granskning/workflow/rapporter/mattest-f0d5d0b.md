# Mattestet (varld f0d5d0be, v543), 28 november 2026

Fem testare med var sin skeptiker. Stegen blev 15.1.204–15.1.216, och frågorna wf29–wf34 står på Frågor och val (systemet mattest).


## maltid

Måltiden och matlagningen är byggda nästan som dokumentet säger: nivåerna, rätternas namn, de passiva tiderna, kocken, variationen och festmåltiden finns i koden, och de nio scenarierna går igenom. Men i byarna når den lagade maten nästan aldrig fram. Bara 5–8 % av måltiderna är lagade eller fina, 0 är fest, och grillat kött, rå mat och råa ägg står för resten.

Fyra saker gör att koden inte följer dokumentet:
1. Förrådsmålet för rätter räknar med sakens ätordning (SAKER.mat, 0,3–6) som om den vore portioner. Därför slutar byn laga mat när den har 0,25–0,65 dygns rätter i stället för 1 dygns.
2. Huvudingrediensen väljs efter värde i stället för i dokumentets ordning, så en gröt av rötter och kött heter Rotgröt.
3. "Soppan värmer den som fryser" är inte byggt, och det finns inget steg för det.
4. Att man tröttnat på något ger ingen avsky.

Två saker säger dokumentet inget om, och dem får Björn avgöra. Råa ägg räknas som rått kött: de ger "Åt rått" och matförgiftning, och 13 av 13 och 18 av 24 i två byar avskyr ägg. Rå växtmat ger inget minus fast tabellen säger Minus. Kokgrop, stekhäll och bakugn har ingen by fått på 45 dygn (45 år i spelet), så festmåltid, stek och bröd syns aldrig i byarna. Kockarna förblir ovana (färdighet 0–4 av 10 efter 45 år i spelet) och bränner 25–32 % av det grillade.

Byarna är facit-byar från v543 (f0d5d0be), sparade vid dygn 20 och 45. Det som fanns i dem vid starten (avskyn för ägg, rätterna i förrådet) kommer från körningen fram till dess, med samma kod.

**Känsla:** Den som tittar på byn ser folk vid grillen hela dagen, och grillat kött, bär, rötter och råa ägg är det som äts. Krukan används några gånger om dygnet, och då blir det nästan alltid "Rotgröt · Lagad". En "Fiskgryta" eller "Köttgryta" syns knappt, fast byn har kött, för köttet hamnar i rotgröten. Tankarna man ser i personrutan är oftast "Åt rått" av ägg, "Ägg igen" eller "Fisk igen" och "Fick äta något äckligt". "Åt en fin måltid" är sällsynt och "Åt en festmåltid" finns inte. Humöret skiljer sig inte synligt efter måltidens nivå: snitthumöret efter enkel mat är 0,53–0,59 och efter lagad 0,51–0,66, för plusset på 0,03 försvinner bland de andra tankarna. Maten känns som överlevnad med lite gröt, inte som det dokumentet beskriver, där maten blir godare och mer varierad när byn växer.

**Siffror:** Facit-byar v543, stegade 3 dygn (3 år i spelet, ungefär tre dagar i verkligheten) från dygn 45, och by 1511 också från dygn 20. Mätskriptet tog 1–2 minuter per by i datortid.

Måltider (en måltid = hungern steg; nivån läst ur tanken "Åt en … måltid"):
- 1511-45: 24 personer, 171 måltider, 12 lagade (7 %), 0 fina, 0 fest. 54 måltider (32 %) hade "Åt rått", varav ungefär 30 portioner råa ägg. rattAtit 42,4 portioner.
- 4634-45: 11 personer, 89 måltider, 6 lagade, 1 fin (8 %). 32 (36 %) hade "Åt rått". 87 ägg åts.
- 1-45: 14 personer, 111 måltider, 5 lagade, 1 fin (5 %). 5 hade "Åt rått".
- 1511-20: 13 personer, 131 måltider, 15 lagade (11 %), 0 fina. rattAtit 44,8 av 123 portioner.

Matlagningen i timmar per 3 dygn:
- Grilla: 12,3 (1511), 11,7 (by 1), 1,4 (4634).
- Koka mat: 0,1–1,0. Grillandet är spritt på 6–10 personer.
- Kokade satser: 2–10. Bränt: 24 av 75 grillat (32 %) i 1511 och 14 av 57 (25 %) i by 1.
- Färdigheten matlagning: högst 2–4 av brannFull 10, de flesta 0.
- Stekt, bakat och gropat: 0 i alla facit-byar vid alla dygn. Tekniken kokgrop, stekhäll och bakugn: 0 personer i alla byar. Stationerna: grill 1, i 1511 också kvarnsten 1.

Rätterna:
- Nästan bara Rotgröt · Lagad, några Rotgröt · Fin och Bärgröt.
- kokRecept på 12 sparade byar: huvud = rötter i 11, bär i 1. andra = kött eller torrkött i 3 (1-30, 1-35, 4634-25), alltså en köttgryta enligt dokumentet.

Förrådsmålet för rätter (rattMat mot matPerDygn):
- 1511-45: 17 portioner räknas som 46,9 mot 49,4.
- 4634-45: 6 portioner räknas som 23,1 mot 23,7.
- 1-45: 21 portioner räknas som 36,8 mot 32,5.
- Andelen timmar då byn vill ha fler rätter: 8 % (1511), 21 % (by 1), 63 % (4634).
- I 4634 brinner elden bara 8 % av timmarna, och en kruka är ledig 8 %.

Tankarna (snittvärde, antal timprov):
- maltid lagad +0,03 och fin +0,06, som i dokumentet.
- Kockens hand +0,006–0,009, eftersom färdigheten är låg.
- atRatt −0,03 (n 225 i 1511, 120 i 4634).
- trottPa −0,02: "Ägg igen" n 140, "Fisk igen" n 139.
- smakAckligt −0,026 (n 114, avsky för ägg).
- vidBordet +0,06.

Smaken:
- Favoriter: +rötter hos 10 av 11 (4634) och 12 av 14 (by 1).
- Avsky: −ägg hos 18 av 24 (1511-45) och 13 av 13 (1511-20).
- Variationen i minnet: 1–5 olika proteiner, oftast 2–3.

Scenarierna maltidsniva, kokning, kocken, variation, favorit, festmaltid, stek, brod och special är OK. De tog 5,6 min datortid, mest väntan på låset.

### Påståenden

- **delvis** – Bygga, odla och äta / Mat: Måltidens nivå (tabellen): Rått: bara råvaran, utan tillagning; rått kött och rå fisk kan ge matförgiftning; humör Minus  
  Minus ges bara för det som har ra: true i SAKER (src/sim/matlagning.ts:124–129, surt −0,03 i 4 timmar), alltså kött, fisk och ägg. Rå växtmat ger 0 (ratter.ts:60, MALTIDSNIVA.ratt humor 0). Råa ägg ger "Åt rått" och matförgiftning (saker.ts:147, ägg ra: true): i 1511-45 var 54 av 171 måltider "rå", mest ägg.
- **ja** – Måltidens nivå: Enkel: en råvara som tillagats över elden, humör noll  
  maltidsNiva i ratter.ts:69 ger enkel för grill, torr, rök, salt och bröd, med humor 0. Grillat kött och grillad fisk är den vanligaste lagade maten i byarna.
- **ja** – Måltidens nivå: Lagad: två grupper, kräver ett kokkärl, litet plus  
  nivaAvGrupper (ratter.ts:91) och kokRecept kräver en ledig kruka (matlagning.ts:298). Tanken är +0,03 och mättes till 0,03. Men bara 5–11 % av måltiderna är lagade.
- **delvis** – Måltidens nivå: Fin: tre grupper varav en är smak, plus  
  I koden: ratter.ts:91, tanken +0,06 (mätt 0,06). I byarna: 0–1 fin måltid per 3 dygn, fast kokRecept ger fin i 100 % av timmarna i alla tre byarna. Förrådsmålet stoppar kokningen (se felet om rattMat).
- **delvis** – Måltidens nivå / Festmåltiden (steg 10.7.28): Fyra eller fler grupper och mer tid, lagas i kokgropen inför högtid och bröllop, stort plus (0,12) för alla som äter  
  Koden finns (matlagning.ts:470–560) och scenariot festmaltid är OK. I alla facit-byar (dygn 5–45) är gropat 0 och festmaltid 0, och ingen person kan tekniken kokgrop (teknik.ts:195, nivå 4, försök). Ingen fest har ätits i byarna.
- **ja** – Festmåltiden: Kokgropen: en ruta, 8 sten, 10 minuter; 6 huvud, 6 av två andra, 3 smak, 12 portioner; 4 minuters förberedelse och 30 minuter i gropen  
  recept.ts:205 sten 8 och min 10; GROP prepMin 4, ganger 3; KATEGORIER.grop.passiv 30; RATT.portioner 4 × 3 = 12 (matlagning.ts). Inte mätt i byarna, eftersom ingen by har en grop.
- **delvis** – Festmåltiden: Tekniken Kokgrop kommer genom försök vid elden  
  teknik.ts:195 har forsok.vid: [], alltså inget krav på en station (inte "vid elden"). Ingen i byarna har kommit på den på 45 dygn (45 år i spelet).
- **nej** – Rätterna och tillagningen: Namn av huvudingrediensen och kategorin med nivån efter; huvudingrediensen är den första som finns i ordningen kött och fisk, säd och rötter, grönt och bär  
  kokReceptAv (matlagning.ts:304–305) väljer huvudingrediensen efter ravaraPoang (värdet), inte efter ordningen. I 1-30, 1-35 och 4634-25 blev rötter + kött eller torrkött "Rotgröt". Av 12 sparade byar har 11 rötter som huvud.
- **delvis** – Rätterna och tillagningen: Sju kategorier: grillat, gryta, soppa, gröt, stek, bröd och gropbakat  
  KATEGORIER i ratter.ts har alla sju. I byarna syns bara gröt och någon gryta. Stek, bröd och gropbakat är 0 i alla byar, eftersom ingen har tekniken stekhäll, bakugn eller kokgrop.
- **ja** – Rätterna och tillagningen: Varje del som är arbete tar 2–4 minuter; gröten kokar 5, grytan 10, soppan 15, degen 20 + 5  
  KOK.prepMin 3, STEK.min 3, BAK.min 3, GROP.prepMin 4; KATEGORIER passiv: grot 5, gryta 10, soppa 15, brod 25. Kocken går därifrån medan krukan står på elden (stepKok).
- **delvis** – Rätterna och tillagningen: Under tiden kan kocken göra annat, men elden måste brinna  
  stepKok (matlagning.ts:385) räknar ner när nagonEld(s), det vill säga när någon eld i byn brinner, inte den eld krukan står i (narmasteEld). Det är bara uppmärksammat; det märks inte i mätningen.
- **ja** – Rätterna och tillagningen: Kokningen dödar smitta  
  Bara rått (SAKER.ra) ger matförgiftning (ratt i matlagning.ts). Rätter ur krukan ger inget.
- **inte byggt** – Rätterna och tillagningen: Soppan värmer den som fryser  
  Ingen kod läser kategorin soppa när man äter (sökt på 'soppa' i src/sim). Det finns inget obyggt steg i Färdplanen. Buljongen värmer (vatskor.ts:86), soppan gör det inte.
- **delvis** – Rätterna och tillagningen: Stekhällen på härden, steken kräver talg och smakar bättre  
  STEK.glad 0,02 och GOTT i behov.ts:140. Scenariot stek är OK. I byarna är stekhäll 0 och stekt 0.
- **delvis** – Rätterna och tillagningen: Brödet från bakugnen håller 6 dygn  
  SAKER.brod och scenariot brod är OK. I byarna finns ingen bakugn och bakat är 0. Kvarnstenen finns i 1511.
- **ja** – Det som gör … / Kocken: Alla kan laga alla rätter; en ovan kock misslyckas oftare och maten blir förstörd; en skicklig kock ger humörhöjning  
  brannDel (matlagning.ts:73) och kockGlad. I byarna bränns 25–32 % av det grillade, och tanken "Maten var vällagad" är +0,006–0,009, eftersom färdigheten är 0–4 av 10 efter 45 dygn. Arbetet sprids på 6–10 personer.
- **ja** – Det som gör … / Variation: Den som fått samma protein för många gånger tröttnar och får tanken "Fisk igen", som drar ner humöret bara lite  
  behov.ts:150–153, VARIATION minns 8 och trött 6, tanke −0,02. Mätt: "Ägg igen" n 140 och "Fisk igen" n 139 timprov. trott_pa_mat 7–38 per 3 dygn.
- **delvis** – Det som gör … / Smak: En riktigt god måltid ger en favorit; matförgiftning, eller att ha tröttnat på något många gånger, ger avsky; bleknar; sprids i samtal; man kan ändra uppfattning  
  Fin måltid ger +0,35 och förgiftning −0,6 (rykten.ts:96–102, behov.ts:148). Smaken bleknar 0,006 per timme och sprids med berattaSmak. Att man tröttnat ger ingen avsky: behov.ts:153 ger bara tanken. Byarna har favoriten rötter hos 10–12 personer och avsky för ägg hos 13–18 (efter förgiftning av råa ägg).
- **delvis** – Det som gör … / Specialrecept: Namnet kommer när en skicklig kock lagar en fin rätt eller en festmåltid, chansen 0,05 per sats, halveras per namn; tradition efter tio  
  special.ts:20–47 som dokumentet säger, och scenariot special är OK. I byarna finns inget namn: kockarna har färdighet 0–4, under SPECIAL.skill 6, och fina rätter är sällsynta.
- **delvis** – Det som gör … / Hur man äter: Att äta vid bord är bättre än på marken; att äta tillsammans ger samtal och gemenskap; vid Envälde äter ledaren först och bäst  
  vidBordet +0,06 (behov.ts:106), mätt 0,06, n 95–149. Att ledaren äter först och bäst vid Envälde finns inte: takeFood (lager.ts:977) och matOrdning (naring.ts:103) väljer efter ätordning och brist, inte efter styret. Ätordningen väljer inte heller den högsta nivån; den lagade rotgröten (mat 4,45) äts efter råa ägg (mat 1).
- **delvis** – Grundtanke: Mat ska både mätta och göra folk nöjda; nivån avgörs av vilka sorters ingredienser som ingår  
  Grupperna avgör nivån (nivaAvGrupper). Men 89–95 % av måltiderna är råa eller enkla, och humöret efter måltiden skiljer sig inte synligt mellan nivåerna (0,51–0,66 mot 0,53–0,59).
- **ja** – Buljong och svagdricka (10.7.24): Buljongen: 2 ben, 1 svamp eller kål, 3 minuter och 15 minuter sjudande, 4 buljong i krukan i 2 dygn, värmer som örtteet  
  vatskor.ts:86 (varm: TE.varm, haller 2), stepKok lägger buljongen i krukan (matlagning.ts:388). Mätt: kokt_buljong 8 (by 1) och 16 (1511-20) på 3 dygn. Koka buljong tog 0,2 timmar.
- **nej** – Förrådsmålet för rätter (Rätterna, steg 10.2.11): Rätter får förrådsmål ur förbrukningen (byn lagar mat när rätterna räcker kortare än ett dygn)  
  matlagning.ts:345–346 räknar amountOf × SAKER.mat, men mat är ätordningen (saker.ts:20). Därför räcker 6–21 portioner som en hel dag av matPerDygn, alltså 0,25–0,65 dygn. Byn vill ha rätter bara 8 % av timmarna i 1511.

### Fel

- **Förrådsmålet för rätter och bröd räknar med ätordningen i stället för portioner** (fel, koden gör inte det dokumentet säger). Dokumentet (steg 10.2.11, och KOK.dygn i koden) säger att byn lagar mat när rätterna räcker kortare än ett dygn av det byn äter. Koden multiplicerar antalet rätter med SAKER[k].mat. Det talet är ätordningen ("i vilken ordning den äts, lägst först", saker.ts:20), 0,85 för en rätt som håller 4 dygn och 4,45 för en som håller 12. Mätt i facit-byarna v543: 1511-45 har 17 portioner, som räknas som 46,9 mot matPerDygn 49,4. 4634-45 har 6 portioner (23,1 mot 23,7), och 1-45 har 21 portioner (36,8 mot 32,5). Byn slutar alltså laga mat vid 0,25–0,65 dygns rätter. Byn vill ha rätter bara 8 % av timmarna (1511), 21 % (by 1) och 63 % (4634). Därför är bara 5–11 % av måltiderna lagade, och folk äter råa ägg och rå mat i stället (32–36 % av måltiderna i 1511 och 4634 var "Åt rått"). Samma fel finns i kanBaka (bröd, mat 5,8: bröd för bara en sjättedels dygn) och i torkVinter och ratOverAv. Orsak: src/sim/matlagning.ts:345. Lösning: Bygg om förrådsmålet efter dokumentet: räkna portioner, inte ätordning. I src/sim/matlagning.ts blir rattMat(s) = Σ över RATT_SAKER av amountOf(s,k), plus portionerna i krukorna som i dag; ingen faktor SAKER[k].mat. Samma ändring görs i kanBaka (rad 447): amountOf(s,'brod') < matPerDygn(s) × BAK.dygn. Den görs också i torkVinter (rad 214): torr = Σ amountOf(s, r.blir) för de syrade, torkade och rökta som är mat. Och i ratOverAv (rad 196): mat = n, så att spara räknas i portioner. KOK.dygn står kvar på 1. Det ändrar byarna och kräver nytt facit.
- **Huvudingrediensen väljs efter värde, inte i dokumentets ordning** (fel, koden gör inte det dokumentet säger). Dokumentet säger: "Huvudingrediensen är den första som finns i ordningen kött och fisk, säd och rötter, grönt och bär." Koden (kokReceptAv) sorterar huvudingredienserna efter ravaraPoang, det vill säga värdet av det byn har. Rötterna, som byn har hundratals av, vinner nästan alltid. kokRecept på 12 sparade byar gav rötter som huvud i 11 av 12. I 1-30 (rötter + kött), 1-35 och 4634-25 (rötter + torrkött) blev det "Rotgröt" fast dokumentet ger en köttgryta. Följderna: byarna äter nästan bara Rotgröt, variationen räknar inte köttet i gröten (proteinAv i ratter.ts läser bara rätter med kött eller fisk som huvud), smaken ger tycke för rötter (+rötter hos 10–12 personer), och fisk- och köttgrytor finns knappt. Dokumentets ordning gäller rättens namn. Att den mest värda råvaran lagas först (steg 10.2.37) kan stå kvar för valet av vad som tas ur förrådet. Orsak: src/sim/matlagning.ts:304. Lösning: Bygg om rättens namn efter dokumentet. I kokReceptAv väljs råvarorna som i dag: den mest värda (ravaraPoang) och en ur en annan grupp. När de är valda sätts hh, kat och rattId efter den av dem vars huvud (INGREDIENSER[k].huvud) kommer först i RATT_HUVUD_LIST (kott, fisk, sad, rot, svamp, bar). Kategorin tas ur RATT_HUVUD[hh].kat: stärkelse bland de andra ger kats[0], annars sista. Rötter + kött blir då Köttgryta och rötter + ägg Rotgröt. Samma regel gäller festRecept (rad 489–500), där id:t ska ta huvudet efter ordningen bland alla råvarorna. Kör scenariot kokning och skriv in fallet rötter + kött i det.
- **Soppan värmer inte den som fryser** (fult, koden gör inte det dokumentet säger). Dokumentet säger under Rätterna och tillagningen: "kokningen dödar smitta, och soppan värmer den som fryser". Ingen kod läser kategorin soppa när någon äter (maltidTanke och eat i behov.ts, inget träff på 'soppa' utanför ratter.ts och kommentarerna). Buljongen värmer (vatskor.ts:86, varm: TE.varm), soppan gör det inte. Det finns inget obyggt steg i Färdplanen för det. I byarna lagas nästan ingen soppa (gröten vinner, se felet om huvudingrediensen), så skillnaden mättes inte. Orsak: src/sim/behov.ts:144. Lösning: Bygg det som en rad i det som redan värmer. Ge KATEGORIER.soppa i src/sim/ratter.ts ett fält varm, med samma värde och tid som örtteet (TE.varm, som buljongen). I eat i behov.ts, där tankarna ges efter måltiden, värms den som åt en rätt vars rattInfo(k).kat har varm på samma sätt som drycken med varm (samma funktion som vatskor-dryckens varm använder). Ingen egen regel för soppan: KATEGORIER får fältet och alla kategorier läses likadant. Scenario: den som fryser och äter soppa blir varmare än den som äter gröt.
- **Att ha tröttnat på något ger ingen avsky** (smasak, koden gör inte det dokumentet säger). Dokumentet (Smak) säger: "matförgiftning, eller att ha tröttnat på något många gånger, ger en avsky". Koden ger bara tanken trottPa (−0,02) när proteinet upprepats VARIATION.trott gånger av VARIATION.minns (behov.ts:153). Smaken rörs inte. Mätt: "Ägg igen" n 140 och "Fisk igen" n 139 timprov på 3 dygn, men ingen avsky har kommit därifrån. Avskyn för ägg (18 av 24 i 1511) kommer av förgiftning av råa ägg. Orsak: src/sim/behov.ts:153. Lösning: Bygg in det där tanken ges. När trottPa ges i maltidTanke (behov.ts:153), anropa smaka(p, 'm:' + smakSak(k), −RYKTE.smakTrott), där k är maten med proteinet mest. smakTrott är ett nytt balanstal i RYKTE (rykten.ts), förslagsvis 0,1. Då krävs ungefär fem gånger "Fisk igen" utan att smaken hinner blekna (smakBlekna 0,006 per timme) innan det blir en avsky (smakFavorit 0,5). Det byggs som ett minne som bleknar, inte som en fast regel.
- **Råa ägg räknas som rått kött: "Åt rått" och matförgiftning, och ingen kan laga dem** (fult, saknas i dokumentet). Dokumentet säger: "Rått kött och rå fisk kan ge matförgiftning." Ägg nämns inte. Ägget har ra: true (saker.ts:147), så ratt() i matlagning.ts ger "Åt rått" (−0,03) och chansen till matförgiftning. Ägg kan inte grillas (RATTER har ingen rad för ägg) och kommer bara i krukan som "andra" när byn kokar, vilket den sällan gör (se felet om förrådsmålet). Mätt: i 4634-45 åts 87 ägg på 3 dygn och 36 % av måltiderna var "Åt rått". 1511-45 hade 32 % och rattAtit 42 av 150 portioner. Avsky för ägg fanns hos 18 av 24 (1511-45) och 13 av 13 (1511-20). Tanken "Fick äta något äckligt" fanns i 114 timprov, och folk fortsätter äta det de avskyr. Orsak: src/sim/saker.ts:147. Lösning: Björn avgör en av två saker. (a) Råa ägg är ofarliga: ta bort ra: true på agg i saker.ts. De räknas då som rå växtmat (0 i humör, ingen förgiftning). (b) Råa ägg är riskabla: skriv det i tabellen under Rått och ge ägget en tillagning, en rad i RAVAROR i matlagning.ts ({ ra: 'agg', grill: … }) eller en stekrad, så att ägg kan lagas till enkel mat. Inget av det ska byggas förrän Björn valt.
- **Rå växtmat ger inget minus, fast tabellen säger Minus för Rått** (smasak, dokumentet säger emot sig självt eller är oklart). Måltidens nivå säger "Rått: Bara råvaran, utan tillagning … Humör: Minus". I koden ger MALTIDSNIVA.ratt humor 0 (ratter.ts:60). Minus ges bara av ra-sakerna (kött, fisk och ägg, matlagning.ts:46, surt −0,03). Kommentaren i matlagning.ts säger "Rå växtmat (bär, rötter, svamp) gör inget". I byarna är bär och rötter den största maten (by 1: 113 bär på 3 dygn) utan minus, så skillnaden mellan rått och enkelt syns inte i humöret (0,59 mot 0,59). Orsak: src/sim/ratter.ts:60. Lösning: Björn avgör om Minus gäller allt rått eller bara rått kött och rå fisk. Gäller det allt, sätt MALTIDSNIVA.ratt humor till ett nytt balanstal MALTID.ratt = −0,01 med tanken "Åt rå mat". maltidTanke i behov.ts ger då tanken också när humor < 0, och surt för kött och fisk står kvar ovanpå. Gäller det bara kött och fisk, skrivs tabellen om till "Minus för rått kött och rå fisk, noll för rå växtmat".
- **Envälde: ledaren äter inte först och bäst** (smasak, koden gör inte det dokumentet säger). "Hur man äter" säger: "Seder och styre avgör vem som får den bästa maten: vid Envälde äter ledaren först och bäst." takeFood (lager.ts:977) och matOrdning (naring.ts:103) väljer maten efter ätordningen (det som förstörs fortast först) och näringsbrist. Ingen läser styret eller måltidens nivå. Den lagade rotgröten (mat 4,45) äts efter råa ägg (mat 1), också av ledaren. Det finns inget obyggt steg om detta i Färdplanen (sökt på "bästa maten", "Envälde" och "äter först"). Orsak: src/sim/lager.ts:969. Lösning: Björn avgör om det ska byggas nu eller bli ett steg. Byggs det: i ordning(s,p) (lager.ts:969) läggs en faktor för måltidens nivå. Den som har rätt till den bästa maten (ett värde ur styret, t.ex. ledaren vid Envälde, ett nytt fält i styrets register) tar maten sorterad efter NIVA_ORDNING först och ätordningen sedan. Alla andra äter som i dag. Ingen regel för just ledaren utanför styrets register.

### Skeptikerns domar

- **Förrådsmålet för rätter och bröd räknar med ätordningen i stället för portioner**: håller=True, gaffatejp=False, balans=False, björn=False. saker.ts:20 kallar fältet `mat` för 'i vilken ordning den äts, lägst först', och ratter.ts:148 räknar det som rattMat(haller) = 0,45·haller − 0,95, mellan 0,3 och 6. matPerDygn (ekonomi.ts:61–64) är däremot portioner per dygn (24/hungerTim/mattar per person). Ändå gör matlagning.ts:345 `amountOf(s,k) * (SAKER[k]?.mat ?? 1)` och jämför det med matPerDygn·KOK.dygn (rad 346). Kommentaren på rad 288 och steg 10.2.11 (v526, 'förrådsmål ur förbrukningen') säger 'när rätterna räcker kortare än ett dygn av det byn äter'. Samma blandning av enheter finns i kanBaka (rad 447, brod.mat = 5,8), i torkVinter (rad 214) och i ratOverAv (rad 196, där spara delas med mat/n). Min mätning i facit-byarna (v543): 1511-45 har 17 portioner, som räknas som 46,9 mot 49,4. 1511-15 har 19 portioner som räknas som 51,7 mot 41,3. Felet går åt båda hållen: i 1511-10 räknas 27 portioner som 13,9, eftersom rätter som håller 3 dygn har mat 0,4. Jag stegade 2 dygn (2 år i spelet, knappt två veckor i verkligheten). 1511-45 ville laga mat 4 av 48 timmar med det vägda måttet och 48 av 48 med portioner. 4634-45 ville 30 av 48 med det vägda och 48 av 48 med portioner. Råa portioner var 32 % (31,2 av 99) i 1511-45 och 30 % (16,2 av 54) i 4634-45. Lagade och fina måltider var 8 % och 13 %. En reservation: i 1-30 ville byn laga mat alla 48 timmarna, och ändå blev det bara 3 satser och 9 lagade måltider av 33. Förrådsmålet är alltså inte det enda som håller nere matlagningen: en kock i taget, en ledig kruka och eld spelar också in. Testarens 'därför' är för starkt, men felet finns. Lösning: Bygg om förrådsmålet efter steg 10.2.11 så att allt räknas i portioner. I src/sim/matlagning.ts blir rattMat(s) = Σ_{k∈RATT_SAKER} amountOf(s,k) + Σ över krukor som kokar (utan vätska och syrning) av t.kok.n, utan faktorn SAKER[k].mat. kanBaka: amountOf(s,'brod') < matPerDygn(s)·BAK.dygn. torkVinter: torr = Σ_{r∈TORKAS∪ROKAS∪SYRAS, SAKER[r.blir].mat definierad} amountOf(s, r.blir). ratOverAv: n = Σ a, och resultatet är max(0, floor(n − spara)), med spara = matPerDygn·minsta haller (0 när torkVinter gäller). Fältet `mat` används då bara till ätordningen. KOK.dygn och BAK.dygn står kvar på 1. Det ändrar byarna och kräver nytt facit. Efteråt mäts andelen lagade måltider igen, eftersom kocken och krukan också begränsar.
- **Huvudingrediensen (rättens namn) väljs efter värde, inte i dokumentets ordning**: håller=True, gaffatejp=False, balans=False, björn=False. Dokumentet (fliken Bygga, odla och äta, Rätterna och tillagningen) säger: 'Huvudingrediensen är den första som finns i ordningen kött och fisk, säd och rötter, grönt och bär, så att bär och rölleka blir till exempel bärgröt.' matlagning.ts:303–304 sorterar huvudena efter ravaraPoang, och rad 306 tar hh = INGREDIENSER[huvud].huvud från den som vann. kokRecept på 23 sparade byar gav rötter som huvud i 22 och bär i 1. Rötter fanns med i 22: i 1-30 'rotter + kott', i 1-35 och 4634-25 'rotter + torrkott', i 1511-5 'rotter + fisk', och i 4634-10 och 4634-20 'rotter + kott'. Alla blev r_rot_grot, där dokumentet ger köttgryta eller fiskgryta. Följder: NARING[h] (ratter.ts:150) ger rättens näring efter rötterna, och proteinAv (ratter.ts:78–79) ser inget kött. Steg 10.2.37 (v526) säger att 'det som grillas och kokas väljs efter värde i stället för fast ordning'. Det gäller vilka råvaror som tas, inte rättens namn, och avsnittet om namnet har inte skrivits om. Båda kan alltså gälla samtidigt. Lösning: Bygg om namnet efter dokumentet. I kokReceptAv (src/sim/matlagning.ts) väljs råvarorna som i dag: den mest värda efter ravaraPoang, och andra ur en annan grupp, helst stärkelse. Sedan sätts namnhuvudet nh = den av {huvud, andra} vars INGREDIENSER[x].huvud har lägst index i RATT_HUVUD_LIST (kott, fisk, sad, rot, svamp, bar). En råvara utan huvud räknas inte. hh = INGREDIENSER[nh].huvud. Kategorin blir kats[0] om den andra råvaran (den som inte är nh) har gruppen stärkelse, annars kats[last], med kats = RATT_HUVUD[hh].kat. id = rattId(hh, kat, niva, haller). Fälten huvud och andra i KokRecept byter plats så att huvud = nh, och mängderna (RATT.huvud och RATT.andra är båda 2) blir desamma. Samma ordning används för id:t i festRecept (rad 489–500), bland alla råvarorna. Ett fall läggs i scenariot kokning: rötter och kött ger r_kott_gryta_*, och rötter och ägg ger r_rot_grot_*.
- **Soppan värmer inte den som fryser**: håller=True, gaffatejp=False, balans=False, björn=False. Dokumentet (Rätterna och tillagningen) säger: 'Grilla och koka kommer först (9.6.3): kokningen dödar smitta, och soppan värmer den som fryser.' Steg 9.6.3 är bockat (v522). KATEGORIER.soppa (ratter.ts:107) har bara namn, tecken och passiv. 'soppa' förekommer utanför ratter.ts bara i kommentarer och i KATEGORIER.soppa.passiv (matlagning.ts:284, 350 och 352). maltidTanke och eat i behov.ts (rad 114, 135 och 146–153) läser aldrig någon värme. Det som värmer finns bara för drycker: vatskor.ts:160 `if (d.varm && p.warm < KROPP.fryser) p.warm = Math.min(1, p.warm + d.varm)`, och buljongen har varm: TE.varm (vatskor.ts:86). I Färdplanen nämns soppan bara i 9.6.3 (bockat) och 10.7.24 (buljongen, bockat). Inget obyggt steg finns. Hur stor verkan blir i byarna mättes inte. Det lagas sällan soppa, eftersom rötterna vinner huvudet (felet ovan) och svamp bara blir soppa. Lösning: Bygg det som ett fält i registret, som drycken har. Lägg till `varm?: number` i KATEGORIER (src/sim/ratter.ts) och ge soppa: varm = TE.varm (0,15). Bryt ut raden i vatskor.ts:160 till en funktion värm(p, v) = { if (v && p.warm < KROPP.fryser) p.warm = min(1, p.warm + v) } i varme.ts. drack anropar den med d.varm. I eat i behov.ts, efter ata(p, per), anropas värm(p, max över k i per med per[k] > 0 av KATEGORIER[rattInfo(k)?.kat]?.varm ?? 0). Alla kategorier läses likadant, och soppan har ingen egen gren. Scenario: två som fryser (warm under KROPP.fryser) äter, en soppa och en gröt. Den som åt soppa har högre warm efteråt.
- **Råa ägg räknas som rått kött: 'Åt rått' och matförgiftning, och de kan inte lagas för sig**: håller=True, gaffatejp=False, balans=False, björn=True. Dokumentet (tabellen över måltidens nivå, raden Rått) säger: 'Bara råvaran, utan tillagning. Rått kött och rå fisk kan ge matförgiftning.' Ägg nämns bara som protein ('senare ägg, mjölk och ost') och under hönsen, aldrig som rått och riskabelt. Kodens egen definition (saker.ts:21) säger 'ra?: true; // rått kött eller rå fisk', men ägget har ra: true (saker.ts:147). Därför räknar ratt() i matlagning.ts:122–136 ägg som rått: 'rattAtit', tanken atRatt och chansen till förgiftning. Det finns ingen grill- eller stekrad för ägg, så de lagas bara som 'andra' i krukan. kokRecept tog ägg som andra i 1-5, 1-40, 1-45, 1511-40 och 4634-35. Förråden har mycket ägg: 203 i 4634-45, 257 i 1511-10 och 184 i 1511-5. Under 2 dygn (2 år i spelet) var 30–32 % av de ätna portionerna råa i 4634-45 och 1511-45. Koden går emot sin egen definition av ra, men dokumentet säger inget om ägg alls. Därför måste Björn avgöra. Lösning: Björn avgör en av två saker. (a) Råa ägg är ofarliga, vilket stämmer med dokumentets ordalydelse och kodens definition av ra: ta bort ra: true på agg i src/sim/saker.ts:147. Ägg blir då rå mat som rå växtmat: 0 i humör och ingen förgiftning. (b) Råa ägg är riskabla: skriv 'och råa ägg' i raden Rått i dokumentet, och ge ägget en tillagning som rad i registret, en RAVAROR-rad i matlagning.ts ({ ra: 'agg', grill: … }) eller en stekrad, så att de kan lagas till enkel mat. Inget byggs förrän Björn valt. Mitt förslag är (a), eftersom det är det dokumentet säger i dag.

## forvaring

Förvaringen fungerar till hälften. Det som bara är fysik stämmer med dokumentet: maten ruttnar efter temperaturen, i istiden ruttnar inget alls, under tak håller maten 2,5 gånger längre och det som ligger utanför lagret ruttnar fortast. Förrådshusen kommer också och tar emot nästan all mat i de äldre byarna. Men allt som ska få maten att hålla längre händer aldrig i byarna. Ingen av de tre testbyarna kommer på torkställningen på 45 dygn (45 år i spelet, sex veckor i verkligheten), och därför finns heller inget rökeri. Ingen by har salt, så ingen saltar eller syrar heller. Över alla 45 dygn har det torkats, rökts, saltats och syrats 0 saker i varje by. Under första årets vår och sommar ruttnar därför mer mat än byn äter: i en nygrundad by 1511 ruttnade 875 och 402 åts på 15 dygn, och i en ny 4634 ruttnade 476 och 312 åts. Det mesta ruttnar i lagerplatser ute och i högar som ingen burit in. Ordningen man äter i följer inte hållbarheten. I 85–94 % av allt som togs ur förrådet låg det andra högar kvar som skulle ruttna minst 1,5 gånger fortare. Kött åts i skick 0,48–0,52 trots att färskare mat fanns. Det får också förrådsmålen att räkna fel, eftersom matSomHaller räknar med att det som ruttnar först äts först. Mätt med egna skript (tagna bort efteråt) som stegade sparade byar i 3 dygn och två nygrundade byar i 15 dygn med koden i v543. Totalerna i de sparade byarnas statistik är byggda bit för bit av äldre versioner, eftersom varje facit fortsätter från förra facitets byar.

**Känsla:** Den som tittar på en ung by på våren ser lagerplatserna ute svämma över med rötter, bär, ägg och fisk: ungefär 800 saker åt 16 personer som äter 27 om dygnet. Sedan ser man högarna försvinna i förruttnelse dygn för dygn. Ingen bygger en torkställning, ingen hänger upp köttet, och köttet äts halvruttet, i skick ungefär 0,5, medan färska stackar ligger kvar bredvid. Byn ser slösaktig och lite planlös ut, inte förutseende. Det blir bättre i de äldre byarna. Där ligger maten prydligt i förrådshus, 12 hus i by 1511, och i istiden ruttnar inget, så vintern känns trygg. Men förrådshusen är fulla av ved och grenar med maten insprängd, och det torkade som finns har köpts av handlare. Spelaren ser aldrig torkställningen, rökeriet eller surkålskrukan som dokumentet lovar. Hela kedjan om att få maten att hålla syns inte.

**Siffror:** Ruttnat/ätit enligt byns statistik (stat.ruttnat/stat.atit), totalt vid dygn 5–45 i de sparade testbyarna (byggda av äldre versioner):
- By 1: 0/39, 201/87, 203/144, 211/223, 283/282, 284/358, 286/456, 381/590, 548/749.
- By 1511: 3/92, 288/223, 617/403, 683/607, 684/798, 684/970, 691/1137, 691/1334, 691/1576.
- By 4634 (dygn 10, 20, 25, 35, 45): 108/175, 888/424, 964/563, 1040/761, 1270/976.

Torkat, rökt, saltat och syrat är 0 i alla tre byarna i alla sparade lägen. Ingen kan tekniken tork: 0 av 15, 0 av 25 och 0 av 11 personer vid dygn 45. Det finns 0 torkställningar och 0 rökerier.
- Högsta matlagning: by 1 3,9, by 1511 3,9 (vid dygn 25) och 2,4 (vid dygn 45), by 4634 11,9. Försöken kräver 4.
- By 4634 har 0 rep i förrådet vid dygn 25 och 45, så hasMaterial(tork) = false.
- forsok_tork över 45 dygn: by 1 0, by 1511 0, by 4634 3.

Nygrundad by, v543, 15 dygn från vårens början till sommaren, 15 dygn (15 år i spelet, två veckor i verkligheten):
- By 1511: ruttnat 875, ätit 402. Per sort: ägg 252, bär 238, rötter 155, fisk 144, svamp 57, gäddkött 16, vilt 8, övrigt 5. Var: lagerplats ute 551, utanför lagret 324. I genomsnitt låg 802 mat i lagerplatser ute och 110 utanför lagret, och inget förrådshus fanns.
- By 4634: ruttnat 476, ätit 312. Per sort: bär 116, rötter 103, ägg 77, kött 97 (kött 75, fläsk 15, rådjur 7), svamp 47, fisk 35. Var: lagerplats ute 455, utanför 21.
- Ruttnat per dygn (by 1511): 0 de första 5 dygnen, sedan 70–230 vissa dygn.

Ordningen (tagna ur förrådet medan en annan hög som ruttnar minst 1,5 gånger fortare låg kvar):
- ny 1511: 1711 av 1956
- ny 4634: 917 av 1055
- 1511-45: 223 av 262
- 1-45: 310 av 446
- 4634-45: 252 av 269

Skick på det som togs (ny 4634): kött 0,48, rådjurskött 0,44, bär 0,46, fisk 0,57, ägg 0,58, rötter 0,60, svamp 0,29. Samtidigt togs vilt med skick 0,97.

Kyla: by 1511 vid dygn 25–28 och 30–33, i istiden med median −6,4 och −9,2 grader. Ruttnat 0 och 0 på 3 dygn. Sommar 1511-45 med median 9 och högst 25 grader: ruttnat 0, med 101 av 102 mat i förrådshus (12 förrådshus). 1-45: ruttnat 5, alla utanför lagret.

### Påståenden

- **ja** – Bygga, odla och äta: Mat, matlagning och dryck – Förvaring och färskhet: Mat ruttnar med tiden. När skicket når noll har maten ruttnat bort.  
  lager.ts:1077 wearStore sänker skicket per timme och sätter n = 0 vid skick 0 (count 'ruttnat'). I en ny by 1511 ruttnade 875 på 15 dygn.
- **ja** – Förvaring och färskhet: Ju sämre skicket är, desto större är risken för magsjuka.  
  behov.ts:128: under ATA.skamd 0,25 finns en chans för magsjuka. skamdMat = 2 på 15 dygn i en ny by 1511.
- **delvis** – Förvaring och färskhet (steg 9.6.24): Ju sämre skicket, desto mindre värd är maten i valet av vad man äter. Hungern gör all mat mer värd, så den mätte tar färskare mat och den hungrige äter skämd mat när inget bättre finns nära.  
  lager.ts:969 ordning() har ingen poäng, bara en gräns. Ett slag vars snittskick är under SKAMD.matt 0,3 gånger hungern läggs sist, annars gäller den fasta ordningen FOOD (saker.ts:398, sorterad på fältet mat). Avståndet räknas inte. Mätt i en ny by 4634: kött togs i skick 0,48 och svamp i 0,29 medan vilt i 0,97 fanns.
- **ja** – Förvaring och färskhet (steg 9.6.7): En rätts hållbarhet är medelvärdet av ingrediensernas efter mängden, avrundat till stegen 1–20 dygn; salt, talg och örter räknas inte.  
  matlagning.ts hallerMedel (strax efter kokReceptAv) hoppar över det som inte är mat. Rätterna i byarna heter r_rot_grot_lagad_h4, _h6 och _h12, alltså olika hållbarhet efter ingredienserna.
- **nej** – Förvaring och färskhet – Torkning: Torkning på torkställning: kött, fisk, svamp, äpplen och rölleka. Torkar 5 dygn och håller sedan 20 dygn.  
  Koden finns (matlagning.ts TORK och torka(), och scenariot tork är OK). Men i alla tre testbyarna kan ingen tekniken tork på 45 dygn: 0 torkat och 0 torkställningar, se felet om torkställningen. Torkat i lagerplats ute håller 8 dygn, inte 20 (lager.ts:1021).
- **nej** – Förvaring och färskhet – Rökning: Rökning i rökeriet: kött och fisk (steg 9.6.8).  
  teknik.ts:200: rökeriet kräver tork. Stat rokt = 0 och 0 rökerier i alla byar.
- **ej mätt** – Förvaring och färskhet – Saltning: Saltning kräver salt. Byn vid sjön köper det av handlarna. Saltat kött och fisk håller längre.  
  Ingen by hade salt att salta med (statistiken har bara saltOver och saltHaft, ingen saltning). tillverka.ts:19–24 vill alltid ha 8 saltat oavsett överskott, se felet om saltningen.
- **ej mätt** – Förvaring och färskhet – Syrning (13.6.2): Byn syrar den kål och fisk som finns över det den hinner äta (samma överskott som styr torkningen).  
  Koden finns: forradsmal.ts:361 syraVill ur ratOverAv. By 4634 kan syrning (forsok_syrning 39) men har inget salt, så ingen syrning syns i byns statistik.
- **nej** – Förvaring och färskhet – Syrning: Fisken kan också torkas, rökas eller saltas, och överskottet väljer mellan sätten efter värdet.  
  matlagning.ts:192 ratOver ger torkningen och rökeriet samma överskott var för sig utan något val, och saltningen räknar inte med överskottet alls (tillverka.ts:19, vill: 8).
- **ja** – Förvaring och färskhet – Kyla: Under istiden fryser maten i förrådet och håller länge av sig själv.  
  lager.ts:1011 ruttTemp: under 0 grader ruttnar maten 0,05 gånger så fort. Sparade by 1511 vid dygn 25 och 30, i istiden med median −6 och −9 grader: 0 ruttnat på 3 dygn vardera, 3 dygn (3 år i spelet, tre dagar i verkligheten).
- **inte byggt** – Förvaring och färskhet – Kyla: Senare kommer ishus.  
  Ingen rad i STATIONER eller BYGGNADER och inget steg i Färdplanen.
- **inte byggt** – Förvaring och färskhet – Resornas mat: Byn torkar, röker, syrar och saltar också maten till sina resor. Behovet blir ett förrådsmål för den förädlade maten.  
  Steg 15.1.93–15.1.95 är inte bockade.
- **ej mätt** – Arbetsstationer och möbler – Var stationerna och förvaringen står: En torkställning rymmer fyra bitar kött eller fisk, och byn bygger fler, högst fyra.  
  matlagning.ts TORK.rymd 4. Ingen by har någon torkställning.
- **ej mätt** – Byggsystemet – Torkhuset (steg 7.3.5): Ute torkar inget medan det regnar. I torkhuset går torkningen i alla väder.  
  blotved.ts:45 flyttar q.t framåt i regn för ställningar som inte står under tak. Det finns inga ställningar i byarna.
- **ja** – Byggsystemet – Förrådshusen växer med förrådet (10.2.67) och Lagerplatserna: Förrådshusen växer med förrådet. Förrådshuset tar emot allt, och den som lägger ner något lägger det i lagerplatsen med högst prioritet.  
  byggnader.ts:609 ger förrådshuset prio 3, högre än Matförrådet med 2. Sparade 1511-45: 12 förrådshus och 101 av 102 mat i förrådshus. 1-45: 966 av 1026. Men i de nya byarna fanns inget förrådshus efter 15 dygn.
- **ja** – Arbetsstationer och möbler – Förråden växer (12.1.18): Det som inte får plats i ett förråd ligger på marken och förstörs fortare.  
  lager.ts:1027 wearMult: utanför lagret gånger LAGER.ute 1,5 och vädret. I en ny by 1511 ruttnade 324 av 875 utanför lagret, där i genomsnitt bara 110 av 912 mat låg.
- **ja** – Förvaring och lager – Slitage per stack: Kyla och tak gör att saker håller längre.  
  lager.ts:1027: under tak gånger LAGER.inne 0,4. Mätt: i förrådshusen i 1511-45 ruttnade 0 på 3 dygn sommartid.
- **delvis** – Mat, matlagning och dryck – Syrning och Drycker: Lagrets gräns är 20 dygn; surkålen och surfisken håller 20 dygn.  
  lager.ts:63 och 1021: 20 dygn gäller bara under tak i 20 grader. I en lagerplats ute håller allt med haller ≥ 8 som mest 8 dygn (golvet 1/(20·24·0,4) per timme gånger 1).
- **nej** – Djuren i detalj – Osten: Osten håller 40 dygn.  
  saker.ts:356 ost haller: 20 (steg 12.1.193 är bockat). Dokumentets stycke om osten säger fortfarande 40.
- **ja** – Mat – Honung och mjöd: Honungskakan ruttnar inte.  
  saker.ts:320 honung har ingen haller. Skick 1,00 på det som togs i 1511-45.
- **nej** – Förvaring och färskhet / steg 2.8.2 och ARKITEKTUR (matSomHaller): Det som ruttnar först äts först (2.8.2). Mat som håller räknas som om byn äter det som ruttnar först först (3.10.9).  
  lager.ts:979 takeFood går efter FOOD-ordningen, och lager.ts:869 takeOwn tar den närmaste stacken av slaget, inte den sämsta. I en ny by 1511 togs 1711 av 1956 medan en hög som ruttnar minst 1,5 gånger fortare låg kvar (ny 4634: 917 av 1055).
- **ej mätt** – Snabbläget: Ruttningen räknas som ett tillstånd som ändras med tiden, på samma sätt i båda lägena.  
  Likheten får inte köras i den här granskningen. wearStore räknar per timme med dtSec, alltså per tid.

### Fel

- **Torkställningen, och därmed rökeriet, kommer aldrig i testbyarna** (fel, fel i koden). Dokumentet säger: "Det kött och den fisk som byn inte hinner äta torkar på ställningen och håller sedan länge i lagret". Tekniken är på nivå 4, och målet är att den kommer inom 5 dygn (5 år i spelet) från att den blivit öppen. I alla tre testbyarna kan ingen tekniken på 45 dygn (45 år i spelet, sex veckor i verkligheten), och torkat och rökt är 0. Det finns tre spärrar:
1. Försöket kräver matlagning 4 (TEKTAL.forsokSkill), men den högsta matlagningen är 3,9 i by 1 och 1511. Övningen vid grillen sprids på 5–7 kockar.
2. By 4634 har en kock med matlagning 11,9, men 0 rep i förrådet, så hasMaterial(tork) är falskt. Rep går bara att få om något förbrukar det.
3. forsokVal väljer den teknik personen kommit längst mot, och vid lika läge den som står först i registret. Därför prövar kockarna kokgrop, utedass och syrning (forsok_kokgrop 330) men nästan aldrig tork (3 försök).
Följden: i en nygrundad by ruttnar mer än byn äter under första sommaren. I by 1511 ruttnade 875 och 402 åts på 15 dygn, och i by 4634 ruttnade 476 och 312 åts. 97 av det ruttna i 4634 var kött och 179 i 1511 var fisk, alltså sådant som skulle ha torkats. Orsak: src/sim/teknik.ts:260 (forsokSkill: 4), teknik.ts:305 (hasMaterial), teknik.ts:391 forsokVal (väljer efter p.tek och sedan registrets ordning), teknik.ts:201 (tork kräver försök vid grillen), matlagning.ts:44 (MATLAG.ovning 0,15). Lösning: Ett nytt system som aldrig används rättas direkt i systemet:

1. I teknik.ts forsokVal väljs bland de tekniker kanForsoka godtar den med högst poäng. Poängen är (p.tek[id] + TEKTAL.forsokNytta × nytta(s, t)), där nytta för en teknik med rad i FORRAD eller vars effekt är förvaring (raden rad.forvaring > 0) är det glidande medlet av maten som ruttnar per dygn (s.ruttet, samma mått som torkhuset använder i 10.11.6) delat med matPerDygn(s). Det nya balanstalet heter TEKTAL.forsokNytta, med 1 att börja med. Registrets ordning avgör då bara vid helt lika poäng. Hur andra tekniker får sin nytta säger dokumentet inget om, så Björn avgör om nyttan ska vara en kolumn per teknik i TEKNIK eller bara gälla förvaringen.
2. Rep och annat material som ett öppet försök kräver får en buffert på samma sätt som projektens brist: i forradsmal.ts materialBuffert läggs 1 till för varje material i forbrukas(t) för en teknik där canThink och skill gäller för någon i byn men hasMaterial är falskt.
3. Kontrollera med npm run teknik att tork kommer inom TEKTAL.nivaDygn för nivå 4 (5 dygn). Gör den inte det, sänk forsokSkill från 4 till 3 (eller höj MATLAG.ovning från 0,15 till 0,3) och mät igen.

Scenario: en by med grill, rep och 50 kött som ruttnar får tekniken tork inom 5 dygn.
- **Ordningen man äter i följer inte skicket eller hållbarheten, och förrådsmålen räknar som om den gjorde det** (fel, koden gör inte det dokumentet säger). Dokumentet (9.6.24) säger att maten väljs "med en poäng där värdet sjunker med skicket och risken för magsjuka, och hungern gör all mat mer värd". Steg 2.8.2 och 3.10.9 säger att det som ruttnar först äts först.

Så gör koden: takeFood går efter den fasta listan FOOD, sorterad på fältet mat. Lök (håller 10 dygn) äts före bröd (6), äpplen (8) före rötter (6) och honung (ruttnar aldrig) före bönor och ärter (20). Skicket räknas bara som en gräns på slagets snitt (SKAMD.matt 0,3 gånger hungern). Inom ett slag tas den närmaste stacken, fast kommentaren vid SKAMD säger "av den det sämsta".

Mätt: i 87 % av det som togs ur förrådet i en ny by 1511 (1711 av 1956) och i 87 % i en ny 4634 (917 av 1055) låg en annan hög kvar som skulle ruttna minst 1,5 gånger fortare. Kött togs i skick 0,48, rådjur i 0,44 och svamp i 0,29.

matSomHaller (lager.ts:1052), som foodDays i ekonomi.ts:65 och därmed förrådsmålen bygger på, räknar med att byn äter i ordningen efter hållbarhet. Byn tror därför att mer mat hinner ätas än som verkligen gör det. I by 1511 låg i snitt 800 mat i lagret åt 16 personer som äter 27 om dygnet, och mycket av det ruttnade. Orsak: src/sim/lager.ts:969 ordning(), lager.ts:979 takeFood, lager.ts:869 takeOwn (sorterar på avståndet), saker.ts:398 FOOD (sorterad på mat), lager.ts:958 skickKrav. Lösning: Bygg om valet av mat efter dokumentet, i lager.ts.

Poängen räknas per stack, inte per slag: poäng(a) = mattar(k) × f(a.c) × (1 + h) × (1 + ATA.forst × 24 / timKvar(a)).
- f(c) = 1 över ATA.halvSkick 0,5 och (ATA.halvSkick + c) under, som mättnaden i eat redan räknar.
- Under ATA.skamd 0,25 dras dessutom (ATA.skamd − c) / ATA.skamd × ATA.skamdChans × SJUK.skamd × ATA.sjukVikt av.
- h = hungern, p.hunger / KROPP.hungrig.
- timKvar(a) = a.c / (wearAt(k, wearMult(s, a.x, a.y), true, temp) × ruttSmuts), samma tal som matSomHaller.
- Nya balanstal: ATA.forst = 1 och ATA.sjukVikt = 2.

ordning() ger stackarna sorterade på poängen, och takeOwn tar ur den stack valet pekar på i stället för den närmaste. Avståndet ger ett avdrag på ATA.nara per ruta, med 0,02 att börja med, så att något bättre långt bort inte alltid vinner.

Samma ordning används i matSomHaller, så att förrådsmålen räknar med den verkliga ordningen.

Scenario: med samma hunger äts en stack fisk i skick 0,8 före en stack rötter i skick 1, och den mätte tar en färsk stack framför en stack i skick 0,3.
- **Saltningen väljs inte ur överskottet, och torkningen och rökningen delar överskottet utan något val** (fult, koden gör inte det dokumentet säger). Dokumentet säger: "Fisken kan också torkas, rökas eller saltas, och överskottet väljer mellan sätten efter värdet", och att byn torkar, röker, syrar och saltar det den inte hinner äta.

Så gör koden:
- Saltningen har ett fast mål, vill: 8, för saltad fisk och varje köttslag. När byn har salt saltar den därför in färskt kött som den skulle hinna äta och slutar vid 8 hur mycket som än ruttnar.
- Torkningen och rökeriet räknar var för sig samma ratOver, så den som hinner först tar överskottet. Inget jämför värdet av rökt (smakar bättre, går på 1 dygn) med torkat (5 dygn).

Mätt i byarna: ej mätt, eftersom ingen by hade salt eller torkställning. Felet syns i koden. Orsak: src/sim/tillverka.ts:19–24 (salta_fisk och salta_* med vill: 8), forradsmal.ts:355 tillverkVill, matlagning.ts:192 ratOver (samma överskott till tork och rokeri). Lösning: I forradsmal.ts TILLVERKVILL läggs saltfisk och saltkott in på samma sätt som surkal:
- saltfisk: amountOf(s, 'saltfisk') + floor(ratOverAv(s, ['fisk']) / 4) × 4
- saltkott: amountOf(s, 'saltkott') + floor(ratOverAv(s, köttslagen) / 4) × 4

vill: 8 i tillverka.ts tas bort för de raderna.

Vilket sätt som tar överskottet avgörs av en poäng per sätt (tork, rokeri, salt, syra): (grundvarde(blir) − grundvarde(ra)) / arbetsminuter per sak, gånger 1 om stationen, krukan eller saltet finns, annars 0. Överskottet ratOverAv delas så att det sätt som har högst poäng får det först, och resten går till nästa. Det görs på ett ställe i matlagning.ts (en ny funktion overskottTill(s, satt)) som torkHamtas, torkArbete, syraVill och saltets TILLVERKVILL frågar.
- **Dokumentet säger 20 dygn för det torkade, men i en lagerplats ute håller det 8** (smasak, dokumentet säger emot sig självt eller är oklart). Dokumentet säger att torkat "håller sedan 20 dygn" och att surkålen "håller 20 dygn (lagrets gräns)". I koden gäller 20 dygn bara under tak i 20 grader. Golvet för slitaget är 1/(LAGER.maxDygn × 24 × LAGER.inne) i timmen, gånger 1 i en lagerplats ute. Allt med haller ≥ 8 håller därför som mest 8 dygn i en lagerplats ute och ungefär 5 utanför lagret.

I de nygrundade byarna låg all mat i lagerplatser ute de första 15 dygnen: 802 i snitt, och 0 förrådshus. Orsak: src/sim/lager.ts:1021 (wearAt) och lager.ts:63 (maxDygn 20, inne 0,4). Lösning: Björn avgör en av två vägar:
(a) Dokumentet skrivs om till "håller 20 dygn under tak och 8 dygn i en lagerplats ute", så att det är taket som gör förrådshuset värt att bygga. Koden ändras inte.
(b) Golvet räknas utan LAGER.inne, alltså 1/(LAGER.maxDygn × 24) i timmen gånger wearMult. Då håller det torkade 20 dygn ute och 50 under tak, och LAGER.maxDygn betyder "ute i lagret".
- **Osten: dokumentet säger 40 dygn, koden 20** (smasak, dokumentet säger emot sig självt eller är oklart). Stycket om osten säger "Osten håller 40 dygn (mjölken 1)". saker.ts har haller: 20 sedan steg 12.1.193, som är bockat och satte ostens tal efter lagrets tak. Stycket i dokumentet skrevs inte om. Orsak: src/sim/saker.ts:356. Lösning: Dokumentets stycke Osten ändras till "håller 20 dygn (lagrets gräns)". Det ska Björn godkänna, eftersom granskningen inte skriver i dokumentet. Koden ändras inte.

### Skeptikerns domar

- **Torkställningen, och därmed rökeriet, kommer aldrig i testbyarna**: håller=True, gaffatejp=False, balans=False, björn=True. Dokumentet (TEKNIK-raden tork, teknik.ts:201, och Förvaring och färskhet) säger: "Det kött och den fisk som byn inte hinner äta torkar på ställningen och håller sedan länge i lagret". Tekniken har niva 4, och TEKTAL.nivaDygn (teknik.ts:257) ger målet 5 dygn (5 år i spelet). Egen mätning i de sparade byarna efter 45 dygn (45 år i spelet, drygt sex veckor i verkligheten), där ingen kan tork och torkat är 0 i alla tre: by 1 har 15 personer, högsta matlagning 3,9/1,9, rep 0, ruttnat 548 och ätit 749. By 1511 har 25 personer, högsta matlagning 2,4, rep 0, ruttnat 691 och ätit 1576. By 4634 har 11 personer, högsta matlagning 11,9, rep 0, hasMaterial(tork)=false, ruttnat 1270 och ätit 976, med forsok_kokgrop 330 och forsok_tork 3. Spärr 3 är den avgörande: i 4634 efter 20 dygn finns 1 rep och hasMaterial(tork)=true, och kockarna har matlagning 8,6/7,3. Ändå hade tork bara fått 3 försök (kokgrop 80). forsokVal (teknik.ts:391) väljer `p.tek[t.id] > p.tek[bast.id]`, så vid lika läge vinner den rad som står först, och kokgrop står före tork i TEKNIK. När kokgrop fått sitt första framsteg vinner den sedan för alltid. Spärr 1 stämmer (forsokSkill 4, teknik.ts:260). Spärr 2 stämmer också: FORRADSMAL rep `min: () => 0` (forradsmal.ts:168), och materialBuffert räknar bara projektSaknar. Ett försök är inget projekt. Inget obyggt steg i Färdplanen nämner forsokVal eller forsokSkill. Lösningen behöver rättas på två punkter. (a) Bufferten för rep går emot dokumentet. Människan, Förråden: "De andra materialen (sten, flinta, virke, lera, rep …) har ingen buffert och hämtas när ett projekt, ett bygge eller ett fält behöver dem, på projektets nivå". Försökets material ska därför räknas som det ett projekt saknar, inte läggas i en buffert. (b) Vad ett försök ska väljas efter säger dokumentet inget om. Det enda som finns är kommentaren "så att försöken samlas på en sak". Viktningen efter nytta är därför ett beslut för Björn. Att en teknik som behövs aldrig prövas är ändå ett system som aldrig används, och det rättas. Lösning: 1) Valet av försök (teknik.ts, forsokVal). Bland teknikerna som kanForsoka godtar väljs den med högst poäng: poang(t) = p.tek[t.id] + TEKTAL.forsokNytta × nytta(s, t). För en teknik med rad.forvaring > 0 (tork, rokeri) är nytta(s, t) = clamp(ruttetPerDygn(s) / matPerDygn(s), 0, 1). ruttetPerDygn är det glidande medlet av s.stat.ruttnat, samma mått som torkhuset och förrådsmålen redan använder. För andra tekniker är nytta 0. Det nya balanstalet heter TEKTAL.forsokNytta och börjar på 1. Registrets ordning avgör då bara vid helt lika poäng. Björn avgör om nyttan sedan ska bli en kolumn för alla tekniker i TEKNIK. 2) Materialet till ett försök (forradsmal.ts, där s.projektSaknar räknas en gång i timmen). Saknar en öppen teknik bara sitt material, det vill säga canThink, oppen och skill ≥ forsokSkill gäller för någon i byn men hasMaterial är falskt, läggs forbrukas(t) med 1 av varje till projektSaknar[k].beh med försökets värde. Ingen buffert läggs till i MATERIALMAL. Rep hämtas då som för ett projekt, och dokumentets regel för materialen utan buffert håller. 3) Mät med npm run teknik att tork kommer inom TEKTAL.nivaDygn[3] = 5 dygn (5 år i spelet). Gör den inte det, är resten balans för fasens Balans: forsokSkill från 4 till 3, eller MATLAG.ovning från 0,15 till 0,3. Scenario: en by med grill, 1 rep, en kock med matlagning ≥ 4 och 50 kött som ruttnar får tork inom 5 dygn, och en likadan by utan ruttnande mat prövar som förut.
- **Ordningen man äter i följer inte skicket eller hållbarheten, och förrådsmålen räknar som om den gjorde det**: håller=True, gaffatejp=False, balans=False, björn=False. Dokumentet, Förvaring och färskhet (9.6.24): "Ju sämre skicket är, desto större är risken för magsjuka och desto mindre värd är maten i valet av vad man äter. Hungern gör all mat mer värd, så den mätte tar färskare mat och den hungrige äter skämd mat när inget bättre finns nära." Kommentaren vid lager.ts:950 säger "Maten som förstörs fortast äts först, och av den det sämsta". Kommentaren vid matSomHaller (lager.ts:1050) säger "tar det som ruttnar först först". Koden gör något annat. takeFood (lager.ts:979) går efter ordning() → matOrdning → FOOD (saker.ts:398), som är sorterad på fältet mat. Egen utskrift av FOOD med mat och hållbarhet: appel 3,8 (8 dygn) före bar 4 (3 dygn), lok 5,5 (10 dygn) före brod 5,8 (6 dygn), honung 6 (ruttnar aldrig) före arter och bonor (20 dygn). Inom ett slag tar takeOwn (lager.ts:869) stacken närmast den som äter, inte den sämsta. Skicket kommer bara in som en gräns på snittet för hela slaget (skickKrav = SKAMD.matt × clamp(hunger / KROPP.hungrig), lager.ts:958). Riktningen där stämmer: p.hunger är mättnaden, så den mätte har kravet 0,3 och den svältande 0. Egen mätning i by 1511 från dygn 5, stegad 2 dygn (2 år i spelet, två dygn i verkligheten), med bara det som tas under ata och barmat: allt som togs (25 av 25) togs medan en annan hög som ruttnar minst 1,5 gånger fortare låg kvar. Honung och lök i skick 0,92 åts medan fisk och ägg ruttnade, och svamp i skick 0,35 åts. Under tiden ruttnade 231 och 47 portioner åts. Testarens 87 % räknade alla uttag, också kockens ingredienser (koka_mat är 128 av 248 uttag), och de väljs av matlagningen, inte av takeFood. Felet håller ändå. Lösningen har ett teckenfel: med h = p.hunger / KROPP.hungrig blir den mätte mest kräsen åt fel håll. h måste vara 1 − mättnaden. Lösning: Bygg om valet av mat i lager.ts efter dokumentet, med en poäng per stack i stället för en fast ordning per slag. poang(a, p) = mattar(k) × f(a.c) × (1 + h) × (1 + ATA.forst × 24 / max(1, timKvarStack(a))) − ATA.nara × avstånd(p, a) − skamdAvdrag(a.c). Delarna: h = 1 − clamp(p.hunger / KROPP.hungrig, 0, 1), så att hungern gör all mat mer värd. f(c) = 1 när c ≥ ATA.halvSkick (0,5), annars (ATA.halvSkick + c), samma kurva som mättnaden i eat. skamdAvdrag(c) = c < ATA.skamd ? (ATA.skamd − c) / ATA.skamd × ATA.skamdChans × SJUK.skamd × ATA.sjukVikt : 0. timKvarStack(a) = a.c / (wearAt(k, wearMult(s, a.x, a.y), true, temp) × ruttSmuts(s, a.x, a.y)), samma tal som matSomHaller. Bristen (matOrdning) blir en faktor (1 + NARINGBAL-värdet för bristen) i stället för en sortering. Nya balanstal: ATA.forst = 1, ATA.sjukVikt = 2, ATA.nara = 0,02 per ruta. takeFood går igenom stackarna efter poängen, och takeOwn tar ur den stack valet pekar på, inte den närmaste. SKAMD.matt och skickKrav tas bort, eftersom f och avdraget ersätter dem. forstaMat och HAMTAS.maltid använder samma poäng. matSomHaller räknar på den verkliga ordningen: stackarna sorteras på poängen för en genomsnittlig hungrig person (h = 0,5, utan avståndsavdrag), så att foodDays och förrådsmålen räknar med den ordningen. Scenario: med samma hunger äts fisk i skick 0,8 (1 dygn) före rötter i skick 1 (6 dygn), och den mätte tar en färsk stack framför en i skick 0,3 medan den svältande tar den skämda om den ligger närmast.
- **Saltningen väljs inte ur överskottet, och torkningen, rökningen och syrningen delar samma överskott utan något val**: håller=True, gaffatejp=False, balans=False, björn=False. Dokumentet, Syrning: "Fisken kan också torkas, rökas eller saltas, och överskottet väljer mellan sätten efter värdet". Resornas mat: "Byn torkar, röker, syrar och saltar … det den inte hinner äta … och vilket sätt väljs efter värdet som förut". Koden: salta_fisk och salta_<köttslag> har `vill: 8` (tillverka.ts:19 och 24). saltfisk och saltkott saknas i MATERIALMAL och i TILLVERKVILL (forradsmal.ts:357–363), så tillverkVill (forradsmal.ts:355) ger det fasta 8. Det gäller oavsett om köttet ruttnar eller skulle ha ätits färskt. ratOver (matlagning.ts:192) och ratOverAv räknas för sig i torkHamtas, torkArbete, torka (rad 205, 225, 254) och i syraVill (rad 343), så tork, rokeri och syrning tar var för sig hela överskottet. Ingenting jämför värdet av de olika sätten. I byarna går det inte att mäta, eftersom ingen testby har salt, tork eller rökeri (se fel 1). Felet syns i koden. Steg 15.1.94 (obyggt) handlar om resornas behov, inte om valet mellan sätten, så det överlappar inte. Lösning: Bygg ett gemensamt val av överskottet i matlagning.ts: overskottTill(s, satt, ravaror) ger den del av ratOverAv(s, ravaror) som går till sättet satt. Varje sätt ∈ {tork, rokeri, salt, syra} får poängen v(satt) = (grundvarde(blir) − grundvarde(ra)) / min(satt) × finns(satt). min(satt) är arbetsminuterna per sak ur receptet eller TORK.timme. finns är 1 om stationen (tork, rokeri), en ledig stor lerkruka (syra) eller salt i förrådet finns, annars 0. Överskottet fördelas efter fallande v: det bästa sättet får upp till det det rymmer i passet (lediga platser, en sats i krukan, saltet räcker till), och resten går till nästa. torkHamtas, torkArbete, torka, syraVill och saltens rad frågar overskottTill i stället för ratOver eller ratOverAv. I forradsmal.ts TILLVERKVILL läggs till: saltfisk: s => amountOf(s, 'saltfisk') + floor(overskottTill(s, 'salt', ['fisk']) / RECEPT.saltfisk.ger) × RECEPT.saltfisk.ger, och saltkott på samma sätt med KOTTSLAG. vill: 8 tas bort ur salta_fisk och salta_*. Scenario: en by med fisköverskott, tork och salt torkar eller saltar efter poängen och saltar inget när fisken hinner ätas.

## atandet

Jag har prövat ätandet, hungern och näringen mot fliken Människan (Näring, Svälten, Behovsstegen, Eget i förrådet, Stöld, Maten genom budgeten, Fattigdom) i koden och i sju sparade testbyar (1-30 i istiden, 1-40, 1511-20, 1511-40, 4634-35, 4634-45 och 1511-45). Varje by stegades fyra dygn med ett eget skript. Det blir fyra år i spelet per by, sammanlagt 24 bydygn. Facit-byarna är gjorda med den här koden (commit 595f935c), så inget kommer från en äldre version. Jag körde också två nödprov där all mat gavs till en enda vuxen.

Hungern och svälten fungerar som dokumentet säger. Ingen hade mättnaden på noll under någon mätt timme. Ingen dog av svält eller brist, varken under mätningen eller i byarnas statistik för 45 dygn (45 år i spelet). I nödproven delades maten genom gåvor, byten och samlande inom några timmar i spelet, under en minut i verkligheten. Behovsstegen följer dokumentet: eget, byte, byns, gåva och sist stöld. Stöld mot 1 − empati/17, svält på 5 timmar och gåvoreglerna (barnet får det sista, släkten behåller en portion, andra ett dygns mat) stämmer också.

Felen ligger i näringen och i vem som tar vad:
1. Mineraler räcker inte ens med blandad kost med kött och fisk. Därför går en tredjedel av byborna med yrsel och kramp.
2. Barnen äter byns rötter i stället för föräldrarnas kött och får fettbrist i istiden. Orsaken är att ordningen "eget, familjens, byns" inte är byggd.
3. Hur fort näringen sjunker beror inte på arbete, kyla, sår eller graviditet.
4. Kockarna lagar inte efter vad byn längtar efter.
5. Delningen till byn är nästan borta efter fem dygn (fem år i spelet), långt innan skatten kommer.
Till det kommer några mindre saker: matdelen glömmer den som inte kan gå, och tre tal i dokumentet är gamla.

**Känsla:** Maten känns trygg och lite tråkig. Ingen ser utsvulten ut. Mättnaden ligger jämnt kring 0,62 hos alla grupper, och folk äter så fort den går under 0,45, ungefär två gånger per dygn och vuxen. Svält som något man ser hända finns inte i en vanlig by. Det spännande sitter i stället i bristerna i fliken Hälsa, men där ser det slumpartat ut: var tredje vuxen och barn har yrsel och kramp fast de äter fisk och kött. I istiden har två av tre barn "fryser lätt" medan föräldrarna har kött i förrådet. En spelare som tittar på en familj ser alltså barnen längta efter fett bredvid pappans egna köttstackar, och förstår inte varför han inte ger dem något.

**Siffror:** Mätningen: fyra dygn per by (fyra år i spelet), prov varje timme i spelet, grupper efter ålder och om personen ligger sjuk. Testerna tog 3–4 min datortid per by, vilket inte har med spelets tid att göra.

Mättnad i snitt: 0,60–0,64 i alla grupper och byar.
Andel prov under ätgränsen 0,45: vuxna 3,9–7,5 %, barn 4,0–10,1 % (högst i 4634-45), gamla 2,0–4,8 %.
Mättnad 0: 0 prov. Längsta tid under 0,225: 1 timme i spelet (4634-35), annars 0.
Döda av svält eller brist: 0 under mätningen och 0 i alla facit-byar efter 45 dygn.

Portioner per person och dygn (stat.atit): 1-40 2,27; 1511-40 2,13; 4634-35 2,34; 4634-45 2,46. Byarnas glidande snitt atTakt är 1,98–3,21. Dokumentet säger 3,8, och kroppensMat ger 1,98 för en vuxen.

Andel personstimmar med brist:
- Mineraler: vuxna 6–35 %, barn 13–59 % (1511-20: vuxna 35 %, barn 59 %), gamla 20–62 %.
- Fett: vuxna 14–40 %, barn 8–68 % (1-30 i istiden: barn 68 %, vuxna 40 %, sjuka 100 %).
- Vitaminer: 0–16 %.
- Protein: 0–18 %, de sjuka i 4634-35 53 %.
- Energi: under 3 %.

Kvoten mellan intag och förbrukning när mättnaden hålls jämn (1 = jämvikt):
- Blandat av rötter, bär, fisk och kött: mineral 0,69, fett 0,66, vitamin 1,41.
- Bara fisk: mineral 0,84. Bara harkött: mineral 0,65.
- Torkat kött och torkad fisk (vintern): vitamin 0,26, mineral 0,75.
- Svamp: mineral 1,51, den enda vanliga maten i jämvikt.

Delning (s.delning.andel): 1-5 0,38; 1-45 0,30; 1511-5 0,12; 1511 från dygn 20 0 (skatten); 4634-20 0,03 utan skatt.
Byns rikedom: 485–898 efter 5–10 dygn och 1131–2218 efter 20–45 dygn, mot DELNING.rik 600.
Andel av maten i förrådet som är byns: 0–7 %. Budgeten har inga matdelar i någon facit-by.

Gåvor av mat på fyra dygn: 0–18, byten av mat 2–62, stöld av mat 0, tiggare 0.

Nödprov 4634-45 (sommar) och 1-30 (istid): all mat flyttades till en vuxen och alla andra sattes på mättnad 0,1. Efter 6 timmar i spelet (1,5 min i verkligheten) var ingen under 0,2. Lägsta mättnad 0,02 och lägsta hälsa 0,98. På 18 timmar gav det 3–7 gåvor, 7–9 byten och 11 köp av granne. Ingen stal och ingen dog.

### Påståenden

- **ja** – Människan, Hälsosystemet (Näring): Varje person har fem näringsvärden som fylls av maten och sjunker med tiden; mättnaden är en sammanfattning, och den som är mätt kan ändå ha brist.  
  naring.ts:47-80 (NARING, mattnad, naringSjunker), steg.ts:786. I byarna har vuxna med mättnad 0,63 i snitt ändå mineralbrist 6–35 % av timmarna.
- **delvis** – Människan, Näring (tabellen, Energi): Trötthet: arbetar och går långsammare och behöver sova mer.  
  naring.ts:96 trottFaktor gör bara att vilan sjunker fortare (steg.ts:733). Arbetet blir långsammare först indirekt, när låg vila sänker medvetandet (halsa.ts:348, 355). Gången påverkas inte. Energibrist under 3 % i byarna.
- **ja** – Människan, Näring (tabellen, Fett): Fryser lättare, så kylan blir farligare.  
  naring.ts:97 frysFaktor i varmeDelar (steg.ts:762). Fettbrist hos 68 % av barnen i 1-30 i istiden.
- **delvis** – Människan, Näring (tabellen, Vitaminer): Skörbjugg: blir oftare sjuk, sår läker dåligt och humöret sjunker.  
  naring.ts:100 lakFaktor (såren), sjukdom.ts:230 naringMot (motståndet, v543) och tanken langtar (humöret) finns. Koden gör dessutom något dokumentet inte säger: hälsan sjunker till döden på 120 timmar vid full brist (NARINGBAL.skorbjugg, steg.ts:841, dödsorsak skorbjugg). Vitaminbrist 0–16 % av timmarna, ingen död.
- **delvis** – Människan, Näring (tabellen, Mineraler): Salt, grönt, kött och fisk; brist ger yrsel, kramp och svaga ben, och den som arbetar hårt i värme tappar salt fortare.  
  Verkan och svetten finns (naring.ts:98-99, 70). Men kött och fisk fyller inte mineralerna: bara fisk ger kvoten 0,84, harkött 0,65 och blandad kost 0,69. Mineralbrist hos 13–59 % av barnen och 6–35 % av de vuxna.
- **delvis** – Människan, Näring (Värdena sjunker olika fort): Energin går åt fortast och vitaminerna långsammast, så att skörbjugg kommer först efter en lång tid med ensidig mat, till exempel en lång istid.  
  naring.ts:39-43: takt energi 1,1, vitamin 0,8 (lika med fett, mineral 0,9). Med torkat kött och fisk (kvot 0,26) går vitaminerna från 0,7 till brist på ungefär 18 timmar, under ett år i spelet. Istiden är en vecka i verkligheten. Ingen vitaminbrist i istidsbyn 1-30, eftersom den hade rötter och bär.
- **nej** – Människan, Näring (Tungt arbete, Kyla, Sjukdom och sår, Barn som växer, gravid och ammar): Tungt arbete tar energi och protein, kyla energi och fett, värme och hårt arbete mineraler, sjukdom och sår protein och vitaminer; barn som växer och den som är gravid eller ammar behöver mer av allt.  
  naringSjunker (naring.ts:67-71) tar bara svetten för mineral (steg.ts:786). Inget av det andra finns, och barnen sjunker 0,7 gånger långsammare (KROPP.hungerBarn, folk.ts:47). Inget obyggt steg i Färdplanen.
- **delvis** – Människan, Näring (Den som har brist söker sig till mat): Den med brist söker mat med just den näringen och pratar om det, så att samlare, jägare och kockar vet vad byn behöver, och det blir mer värt att hämta och laga just det.  
  matOrdning (naring.ts:103, lager.ts:970), berattaBrist (naring.ts:116) och onskan i bestWork (val.ts:1401, 1408) finns, och scenariot brist är OK. Kocken väljer råvara med ravaraPoang (matlagning.ts:68, 304-305) utan längtan eller brist.
- **ja** – Människan, Näring: Brist visas som en symbol i fliken Hälsa, och förklaringen kommer fram med musen.  
  ui/flikar/person.ts:338, 352 (bristTecken och raden med förklaring). Jag såg på koden, inga skärmbilder.
- **ja** – Människan, Svälten: Hälsan sjunker från full till död på 5 timmar när mättnaden når 0.  
  steg.ts:832 och KROPP.svaltTim 5 (folk.ts:49). Ingen nådde mättnad 0 i byarna (0 prov), så ingen svalt.
- **ja** – Människan, Svälten; Bygga, Förvaring och färskhet: Hungern gör all mat mer värd, så den hungrige äter skämd mat som den mätte lämnar.  
  skickKrav och ordning (lager.ts:957-975), scenariot svalt OK. skamdMat 1–3 gånger på 45 dygn i 1511 och 4634.
- **delvis** – Människan, Arbetsdelningen (Förrådet och samlandet): Hur länge förrådet räcker räknas på vad folk faktiskt äter (ett glidande snitt av portionerna, ungefär 3,8 per person och dygn).  
  Snittet finns (ekonomi.ts:49-56), men talet stämmer inte: atit per person och dygn 2,13–2,46 i fyra byar, atTakt 1,98–3,21, kroppensMat 1,98 för en vuxen.
- **ja** – Människan, Behovsstegen: Sitt eget, byta av någon i närheten, byns förråd, be om det som gåva i samtal, och stjäla först när bristen håller på att döda en.  
  behovSteg (behov.ts:216-228). Nödproven: 7–9 byten och 3–7 gåvor, ingen stöld, och alla var över 0,2 efter 6 timmar i spelet.
- **ja** – Människan, Behovsstegen: Gåvor av mat: förälder till barn delar också det sista, partner och släkt behåller en portion, andra ett dygns mat.  
  overOf (behov.ts:277-278) med forsorjer, isFamily och MAT.kvar = kroppensMat. Nödprovet 1-30: barn som inte är R:s (Ulva 5 år, Erian 1 år) föll till 0,02–0,09 och var tillbaka över 0,45 inom ett dygn.
- **nej** – Människan, Ägande (Eget i förrådet): Till sig själv tar man sitt eget först, sedan familjens, byns och andras.  
  takeOrder (egendom.ts:39) ger eget, byns, familjens. mayTake och takeLimit (lager.ts:291, 295) räknar bara eget och byns, så familjens mat äts aldrig direkt. I istidsbyn 1-30 åt barnen mest byns mat (27 måltider mot 5 egna) och hade fettbrist 68 %, de vuxna med eget kött 40 %.
- **ja** – Människan, Stöld: Man stjäl när hälsan är under 1 − empati/17 medan man svälter; den bestulne märker det nästa gång hen tar av sitt eget; relationen blir 15 sämre.  
  desperat (behov.ts:266) med fara = 1 − hälsa, noticeTheft (behov.ts:400), DELA.stoldOp 15. stold_mat 0 i alla byar, eftersom ingen var nära döden.
- **delvis** – Människan, Ägande (Delning, Sammanhållning styr fördelningen): Ju fattigare byn är, desto mer ger man till byn; andelen är 1 − rikedom/taket, en ny by (rikedom omkring 55) ger fyra femtedelar, och taket höjs till 600 så att också en rikare by ger till byn tills skatten införs.  
  Formeln finns (delning.ts:18-30). Rikedomen är 485–898 redan efter 5–10 dygn, så andelen kommer nästan bara från seden: 1511-5 0,12 och 4634-20 0,03 utan skatt. Byns del av maten är 0–7 %.
- **delvis** – Människan, Maten genom budgeten: Med matdelar äter man ur byns förråd bara ur en del som ger en mat; sjuka är de som ligger eller inte kan gå.  
  Scenariot matbudget är OK. Ingen facit-by har matdelar (s.budget saknas eller är tom), så det syns inte i byarna. svag (budget.ts:67) räknar bara ligger(p), inte den som inte kan gå.
- **ja** – Människan, Fattigdom: Den som varken har egen mat, något att byta med eller rätt till mat ur byns förråd samlar själv och ber annars dem hen möter; folk ger också till en främling.  
  Nödprovet 4634-45: de två som inte var släkt med R (Ufast 68 år, Aldis 19 år) kom upp från 0,02–0,05 på 6 timmar i spelet genom samling och gåvor, och tiggare räknades 1 gång. DELA.geFrammande 0,15 (behov.ts:80).
- **ej mätt** – Människan, Arbetsordningen (Nöd och vård, Tillfälle): Inom Nöd och vård väger det som dödar fortast mest; den svårt hungriga äter före den lite törstiga, och Tillfälle går före vanlig hunger.  
  Raden hungrig på nivå 2 och ata på nivå 4 (val.ts:791, 864), byggt i 13.8.9 (v537). Ingen i byarna kom ner till svår hunger, så det gick inte att se.
- **ej mätt** – Människan, Spärren för den egna maten (13.9.6): Den som har mindre mat än familjens gräns arbetar för maten innan hen tar ett projekt.  
  egenGrans (behov.ts:733). Det hör till arbetsdelningen och mättes inte i min del.

### Fel

- **Mineralerna räcker inte ens med kött och fisk** (fel, koden gör inte det dokumentet säger). Dokumentet (Människan, Näring) säger att mineraler finns i "salt, grönt, kött och fisk" och att brist ger yrsel, kramp och svaga ben. Med NARING och innehållet i SAKER ger ingen vanlig kost jämvikt utom svamp. Kvoten mellan intag och förbrukning, när mättnaden hålls jämn, är 0,84 med bara fisk, 0,65 med bara harkött, 0,78 med bara rötter och 0,69 med blandad kost av rötter, bär, fisk och kött. Därför går mineralerna alltid nedåt. I byarna har barnen mineralbrist 13–59 % av timmarna, de vuxna 6–35 % och de gamla 20–62 % (1511-20: vuxna 35 %, barn 59 %). Gången går då upp till 25 % långsammare och arbetet 15 %. Orsak: src/sim/naring.ts:43 (takt 0,9), src/sim/saker.ts:62-66, 128-162, 197, 237-242 (mineral 0,5–0,7 i kött och fisk). Lösning: Mineralhalten i kött och fisk byggs om efter dokumentet. Höj `mineral` i SAKER för allt kött, all fisk och deras grillade och torkade former (kott, fisk, vilt, radjurkott, farkott, svinkott, kokott, getkott, fagelkott, bjornkott, vargkott, fagel, gadda, mort, gaddkott, mortkott, abborre, grillfisk, grillkott, grillgadda, grillmort, torrkott, torrfisk, torrgadda, torrmort, och raderna som görs ur djurregistret) från 0,5–0,9 till 1,2. Det ger kvoten 1,34 med bara fisk, 1,20 med bara harkött och ungefär 0,95 med blandad kost. Takten i NARING ändras inte, så att vitaminerna fortfarande sjunker långsammast. Pröva sedan, utan att ändra koden, med `npm run jamfor -- 35 16 --satt ...` om halten görs till ett balanstal, och bekräfta med scenariot brist och mätningen att mineralbristen faller under ungefär 10 % i blandad kost.
- **Barnen äter inte föräldrarnas mat: ordningen eget, familjens, byns finns inte** (fel, koden gör inte det dokumentet säger). Dokumentet (Ägande, Eget i förrådet) säger: "Till sig själv tar man sitt eget först, sedan familjens, byns och andras." Koden tar eget, byns och sedan familjens, och för maten räknas familjens del inte alls. Ett barn som försörjs får därför föräldrarnas mat bara som gåva, och gåvan kommer bara när barnet saknar all mat. Den som har brist väljer dessutom bara bland det hen själv får ta (matOrdning). I istidsbyn 1-30 åt barnen 27 måltider ur byns förråd (rötter) och 5 av sitt eget, medan de vuxna åt 33 av sitt eget (kött). Barnen hade fettbrist 68 % av timmarna mot 40 % för de vuxna, och de sjuka 100 %. I istiden betyder fettbrist att man fryser lättare. Orsak: src/sim/egendom.ts:39 (rank: eget, byns, familjens), src/sim/lager.ts:291 (mayTake = eget + byns), src/sim/lager.ts:295 (takeLimit). Lösning: Bygg ordningen som dokumentet säger. (1) takeOrder i egendom.ts: till sig själv (common = false) blir rangen eget 0, familjens 1, byns 2 och andras 3, i stället för `1 - r`. (2) mayTake och takeLimit i lager.ts räknar för maten också det familjen har över åt p, med samma tal som gåvan: overOf(s, q, MAT, p) för varje q där forsorjer(s, q, p) eller q.partner === p.id, så att föräldern ger det sista till barnet och partnern behåller en portion. Då väljer matOrdning (naring.ts:103) bland familjens mat också, och barnet med fettbrist tar förälderns kött före byns rötter. Det som tas ur familjens del räknas som en gåva (count gava_mat) och inte som stöld. Kontrollera med `npm run likhet` och ett scenario där barnet med fettbrist äter förälderns kött när byns förråd har rötter. Säger Björn i stället att Behovsstegen ska gälla (familjen bara genom gåvan), är det dokumentets text i Eget i förrådet som ska skrivas om. Hur barnen får det de har brist på måste han då avgöra.
- **Hur fort näringen sjunker beror inte på vad personen gör** (fult, koden gör inte det dokumentet säger). Dokumentet (Näring, Värdena sjunker olika fort) säger att tungt arbete tar energi och protein, kyla energi och fett, sjukdom och sår protein och vitaminer, och att barn som växer och den som är gravid eller ammar behöver mer av allt. naringSjunker tar bara svetten (mineraler för den som är för varm och arbetar tungt). Allt annat sjunker lika fort för alla, och barnen 0,7 gånger långsammare. I byarna syns ingen skillnad mellan den som bär stockar och den som vilar. Det finns inget obyggt steg om det i Färdplanen. Orsak: src/sim/naring.ts:67-71 (naringSjunker), src/sim/steg.ts:786. Lösning: Bygg om naringSjunker efter dokumentet. Varje värde k sjunker med sjunker(k) × h × (1 + Σ faktorerna som gäller k). Faktorerna är nya balanstal i NARINGBAL: arbete (energi och protein när viloSlag(p) === 'restArbete'), kyla (energi och fett när p.warm < KROPP.fryser, gånger hur kall man är), lakning (protein och vitaminer när isSick(p) eller p har öppna sår), och gravid (alla värden under graviditet och amning), startvärden 0,3. steg.ts:786 skickar in viloSlaget, värmen, sjukdomen och graviditeten. Allt räknas per timme gånger tiden sedan sist. Faktorerna gör att mättnaden sjunker fortare för den som arbetar. Om KROPP.hungerTim sedan ska höjas, så att en vanlig dag ger samma hunger, avgör Björn. Om barnens KROPP.hungerBarn 0,7 ska bli 1 eller mer, när dokumentet säger att barn som växer behöver mer, måste också Björn avgöra. Kör `npm run likhet`.
- **Kocken lagar inte efter vad byn längtar efter** (smasak, koden gör inte det dokumentet säger). Dokumentet (Näring) säger att samlare, jägare och kockar vet vad byn behöver, "och det blir mer värt att hämta och laga just det". Hämtandet följer längtan genom onskan i bestWork. Kocken väljer huvudråvara med ravaraPoang, alltså mängden gånger grundvärdet och hur långt råvaran ruttnat, utan att se någon brist eller längtan. I 1511-20 hade 59 % av barnen mineralbrist medan rätterna valdes som vanligt. Orsak: src/sim/matlagning.ts:68 (ravaraPoang), src/sim/matlagning.ts:304-305 (kokReceptAv), src/sim/naring.ts:123-131 (onskan bara för arbetena). Lösning: Dela onskan i naring.ts i två delar. Den första blir `langtanVarde(p, k, now)` = 1 + NARINGBAL.onskan × max över x av (vill(p, x) × naringI(k)[x] / basta(x)), med vill som i dag (egen brist, eller längtan man hört och minns). onskan blir max över matens slag för arbetet, som i dag. I kokReceptAv (och grillVara, matlagning.ts:72) gångras ravaraPoang(s, k, …) med langtanVarde(p, k, s.now) för kocken p. Inget nytt tal behövs. Kör `npm run likhet`.
- **Delningen till byn är borta efter fem dygn, långt innan skatten** (fult, dokumentet säger emot sig självt eller är oklart). Dokumentet (Eget i förrådet, Sammanhållning styr fördelningen) säger att andelen är 1 − rikedom/taket och att en ny by med rikedom omkring 55 ger fyra femtedelar. Taket höjdes till 600 "så att också en rikare by ger till byn tills skatten införs". I testbyarna är rikedomen 485–898 efter 5–10 dygn och 1131–2218 efter 20–45 dygn. Andelen kommer då nästan bara från seden: 1511 dygn 5 0,12, 4634 dygn 20 0,03 utan skatt, och byn 1 0,30 bara för att Sammanhållningen står på 1,00. Byns del av maten i förrådet är 0–7 %, så den gemensamma maten finns nästan inte, och barn och fattiga lever på gåvor. Orsak: src/sim/delning.ts:18 (DELNING.rik 600), src/sim/delning.ts:22-25. Lösning: Det här är ett balanstal och hör till fasens Balans, inte ett vanligt steg. Pröva DELNING.rik med `npm run jamfor -- 35 16 --svep delning.rik=1500/3000/5000`, så att andelen är tydlig fram till skatten. Med 3000 blir den 0,62 vid rikedomen 1131 och 0,39 vid 1828. Björn måste avgöra om delningen ska vara kvar så länge, och om hur långt den ska räcka. Siffrorna i texten ("rikedom omkring 55", "1 − rikedom/250") skrivs om efter det.
- **Matdelen för barn, gamla och sjuka glömmer den som inte kan gå** (smasak, koden gör inte det dokumentet säger). Dokumentet (Maten genom budgeten) säger: "sjuka de som ligger eller inte kan gå". Funktionen svag räknar bara ligger(p), alltså den som är sjuk och ligger. Den som har ett brutet ben eller saknar ett ben men inte är sjuk får därför inte mat ur delen för barn, gamla och sjuka. Ingen facit-by har matdelar, så det syns inte i byarna än, men det slår in så fort en by röstar fram delen. Orsak: src/sim/budget.ts:67 (svag). Lösning: I budget.ts:67 läggs `|| !kanGa(p)` till i svag (kanGa från halsa.ts:321), så att den som inte kan gå räknas som sjuk i matdelen och i dess behov (ater). Lägg till ett fall i scenariot matbudget: en vuxen som inte kan gå men inte är sjuk äter ur delen.
- **Skörbjugg dödar, fast dokumentet bara säger att man blir sjuk** (smasak, dokumentet säger emot sig självt eller är oklart). Tabellen i Näring säger om vitaminbrist: "Skörbjugg: blir oftare sjuk, sår läker dåligt och humöret sjunker." Koden låter dessutom hälsan sjunka från full till död på 120 timmar vid full brist (5 dygn, 5 år i spelet), med dödsorsaken skörbjugg. Bristens text i spelet säger "Hälsan sjunker". Med torkat kött och torkad fisk (kvoten 0,26) kommer bristen efter ungefär 18 timmar, alltså under det första året i en istid som varar en vecka. Ingen har dött av skörbjugg i testbyarna, eftersom de har rötter och bär. Orsak: src/sim/naring.ts:28 (NARINGBAL.skorbjugg 120), src/sim/naring.ts:101, src/sim/steg.ts:841, 846. Lösning: Björn måste avgöra om skörbjugg ska kunna döda. Ja: tabellens rad skrivs "…, humöret sjunker och till sist sjunker hälsan". Nej: raden `p.health -= dtSec / HOUR_S * skorbjugg(p)` i steg.ts:841 och dödsorsaken skorbjugg tas bort, och vitaminbristen verkar bara genom motståndet (naringMot), såren och humöret.
- **Talen för portionerna i dokumentet är gamla** (smasak, saknas i dokumentet). Människan (Förrådet och samlandet) säger "ungefär 3,8 per person och dygn". Byarna åt 2,13–2,46 portioner per person och dygn under de fyra dygnen (1-40 2,27, 1511-40 2,13, 4634-35 2,34, 4634-45 2,46). Det glidande snittet atTakt var 1,98–3,21, och kroppensMat är 1,98 för en vuxen (24 / hungerTim 22 / mattar 0,55). Orsak: src/sim/ekonomi.ts:43-46 (kroppensMat), src/sim/folk.ts:45-46. Lösning: Texten i Förrådet och samlandet skrivs om till "ungefär 2 per vuxen och dygn (barnen mindre)". Koden ändras inte.

### Skeptikerns domar

- **Mineralerna räcker inte ens med kött och fisk**: håller=False, gaffatejp=False, balans=True, björn=True. Dokumentet (Människan, Näring, tabellen) säger bara var mineralerna finns: "Salt, grönt, kött och fisk". Koden stämmer med det: kött och fisk har mineral 0,5–0,9 (saker.ts:64-65, 128-162, 237-242). Dokumentet säger ingenstans att kött eller fisk ensamt ska räcka. Om ensidig mat står det i stället att den ger brist ("skörbjugg kommer först efter en lång tid med ensidig mat"). Testarens kvot stämmer i sig: TAKT = 1/0,9525 = 1,05 och förbrukningen 0,9 × 1,05 = 0,945, så fisk ger 0,79/0,945 = 0,84. Den bortser dock från att det som fyller ett värde över 1 går förlorat (ata, naring.ts:96-100), så den som äter mycket protein äter fler portioner än kvoten räknar med. Grönt och salt räcker: kål ger 1,25, svamp 1,51 och saltfisk 1,54. Systemet styr redan mot dem: den som har mineralbrist längtar efter svamp (langtar, naring.ts:43), matOrdning väljer det som fyller bristen, och onskan gör det mer värt att samla. Mätningen motsäger att "mineralerna alltid går nedåt". Jag stegade sparade byar 24 timmar (fyra minuter riktig tid, ett dygn i spelet). 1-30 och 4634-20: ingen har mineralbrist, och medelvärdet ligger på 0,57–0,79. 1511-5: vuxna 6 % och barn 12 %. 1511-20: vuxna 50 % och barn 51 %, med medelvärdet 0,22. Bristen beror alltså på byn och årstiden, inte på att kosten aldrig kan räcka. Om halten i kött och fisk höjs till 1,2 blir salt (saltkött 1,3, steg 9.6.19 med uppgiften att fylla mineralerna) och svampen nästan meningslösa. Lösning: Ingen ombyggnad, eftersom koden gör det dokumentet säger. I fasens Balans undersöks varför 1511-20 har mineralbrist hos hälften av invånarna. Frågorna är om byn har svamp, kål eller salt inom räckhåll, och om onskan (NARINGBAL.onskan 0,5) och matOrdning faktiskt får folk att samla svamp. Det mäts per by med byns statistik över vad som äts. Bara om det systemet fungerar och bristen ändå bryter en gräns prövas halten som balanstal, med samma faktor på alla kött- och fiskrader i SAKER, med `npm run jamfor -- 35 16 --svep`. Dessförinnan måste mineralhalten göras till ett balanstal, t.ex. NARINGBAL.mineralKott som multiplicerar `mineral` för saker med ra eller i köttgruppen. Den ska inte sättas fast till 1,2 i ett vanligt steg.
- **Barnen äter inte föräldrarnas mat: ordningen eget, familjens, byns finns inte**: håller=True, gaffatejp=False, balans=False, björn=True. Dokumentet säger emot sig självt. Eget i förrådet (Människan): "Till sig själv tar man sitt eget först, sedan familjens, byns och andras". Behovsstegen (behov.ts): "sitt eget, byta till sig det av någon i närheten, byns förråd, be om det som gåva i samtal, och stjäla", där familjen bara kommer in genom gåvan ("förälder till barn delar också det sista"). Koden följer Behovsstegen. I takeOrder (egendom.ts:34-40) blir rangen eget 0, byns 1 och släkt 2, enligt kommentaren "eget, byns, familjens, andras". mayTake (lager.ts:291) är bara ownsAmount + villageAmount, så familjens mat kan aldrig tas direkt, och matOrdning sorterar bara det man får ta. Gåvan går genom willing och forsorjer (behov.ts:274, 528) i askForGift. Mätningen bekräftar följden. I 1-30, stegad 24 timmar (fyra minuter riktig tid, ett dygn i spelet), har barnen fettbrist 99 % av timmarna mot 50 % för de vuxna. I 1511-5 är det 11 % mot 3 %. Fettbrist gör att kylan biter mer (frysFaktor 1 + 0,4). Lösning: Björn avgör först vilken text som gäller. (A) Eget i förrådet gäller. Då byggs ordningen om: i takeOrder (egendom.ts) blir rangen till sig själv (common = false) eget 0, familjens (partner och isKin) 1, byns 2 och andras 3. mayTake och takeLimit (lager.ts:291, 295) räknar för maten dessutom Σ overOf(s, q, MAT, p) över de q där forsorjer(s, q, p) eller q.partner === p.id. overOf är samma tal som gåvan använder, så föräldern ger det sista till barnet och partnern behåller en portion. Det som tas ur familjens del räknas som gava_mat i byns statistik och inte som stöld. matOrdning (naring.ts:103) väljer då också bland familjens mat. Kontrollera med `npm run likhet` och ett scenario där ett barn med fettbrist äter förälderns kött när byns förråd bara har rötter. (B) Behovsstegen gäller. Då skrivs meningen i Eget i förrådet om till "eget, byns, och familjens genom gåvan". Björn avgör då hur barnens brist ska nå föräldern, t.ex. att askForGift vid brist ber om det slag som fyller bristen och inte bara när barnet saknar all mat.
- **Hur fort näringen sjunker beror inte på vad personen gör**: håller=True, gaffatejp=False, balans=False, björn=False. Dokumentet (Människan, Näring, Värdena sjunker olika fort) säger: "Hur fort de sjunker beror också på vad personen gör och på omständigheterna: Tungt arbete (hugga trä, bära, bygga) tar energi och protein. Kyla tar energi och fett. Värme och hårt arbete tar törst och mineraler. Sjukdom och sår tar protein och vitaminer medan kroppen läker. Barn som växer och den som är gravid eller ammar behöver mer av allt." Koden: naringSjunker (naring.ts:67-71) har bara faktorn svett, för mineraler. steg.ts:786 skickar bara in vs === 'restArbete' && p.warm > KROPP.forVarm. Barnen får KROPP.hungerBarn 0,7, alltså långsammare och inte "mer av allt" (folk.ts:47). Ingen tar hänsyn till kyla (KROPP.fryser 0,35), isSick (sjukdom.ts:143), sår eller pregnantSince (typer.ts:292). gastvardag.ts:105 anropar utan faktorer. I Färdplanen finns inget obyggt steg om det: sökningen på mineral, sjunker och näring gav bara byggda steg. Lösning: naringSjunker (naring.ts) byggs om efter dokumentet. Varje värde k sjunker per timme med sjunker(k, hungerTim) × h × (1 + Σ f), där f är de faktorer som gäller för k. Faktorerna är nya balanstal i NARINGBAL, med startvärden som sätts i Balansen. arbete 0,3 gäller energi och protein när viloSlag(p) === 'restArbete'. kyla 0,3 gäller energi och fett, gånger clamp((KROPP.fryser − p.warm)/KROPP.fryser, 0, 1). lakning 0,3 gäller protein och vitaminer när isSick(p, now) eller p har öppna sår. gravid 0,3 gäller alla värden när p.pregnantSince är satt eller now − p.lastBirth < NARINGBAL.ammaTim × HOUR. svett finns kvar för mineraler. steg.ts:786 och gastvardag.ts:105 skickar in ett objekt med dessa villkor i stället för en enda boolean. Allt räknas per timme gånger tiden sedan sist. Björn avgör två saker. Den första är om KROPP.hungerTim (22) ska höjas, så att en vanlig dag ger samma hunger som förut. Den andra är om barnens KROPP.hungerBarn 0,7 ska ersättas av en faktor för växande barn som ligger på 1 eller mer (dokumentet: "behöver mer av allt"), vilket ändrar hur mycket mat byarna behöver. Kör `npm run likhet` och scenarierna naring och brist.
- **Delningen till byn är borta efter fem dygn, långt innan skatten**: håller=True, gaffatejp=False, balans=True, björn=True. Dokumentet (Eget i förrådet): "Andelen som ges är 1 − rikedom/250, så en ny by (rikedom omkring 55) ger fyra femtedelar ... Taket höjs till 600 (10.5.1), så att också en rikare by ger till byn tills skatten införs". Steg 10.5.1 (v528) säger: "DELNING.rik höjs från 250 till 600 (startvärde som sätts i Balansen)". Det är alltså uttryckligen ett balanstal. Koden: delning.ts:18 rik 600, andelOf = clamp(1 − rik/600) och seden ± 0,3 (delning.ts:22-30). Mätningen, 24 timmar per by (fyra minuter riktig tid, ett dygn i spelet): 1511-5 har rikedomen 1050 och andelen 0,11; 4634-20 har 1199 och 0,03; 1-30 har 1127 och 0,30, och den kommer helt från seden; 1511-20 har 1760 och 0,00. Redan efter fem dygn (fem år i spelet) är rikedomen över 1000, alltså nästan dubbelt så hög som taket. Siffrorna i texten (250, 55) är inaktuella och säger emot meningen om 600. Lösning: Detta är ett balanstal för fasens Balans, inte ett vanligt steg. Pröva `npm run jamfor -- 35 16 --svep delning.rik=1500/3000/5000`. Vid 3000 blir andelen 1 − 1131/3000 = 0,62 vid rikedomen 1131 och 0,39 vid 1828. Björn avgör hur länge delningen ska märkas före skatten, alltså vid vilken rikedom andelen ska vara ungefär noll. Efter det skrivs Eget i förrådet om med det valda taket och en riktig rikedom för en ny by, i stället för "1 − rikedom/250" och "rikedom omkring 55".

## skaffa

Jag läste avsnitten Odlingen, Djuren, Grundtanke och Ingredienser i fliken Bygga, odla och äta. I fliken Människan läste jag Förråden, Försörjning, Förbättra är aldrig tom, Arbetstider och Arbetsdelningen. Varje påstående prövade jag mot koden. Jag stegade också de sparade testbyarna 1, 1511 och 4634 med egna skript: från dygn 20 till 35 (hösten och hela istiden, 15 dygn, 15 år i spelet, drygt två veckor i verkligheten) och från våren i fem dygn.

Det som fungerar som dokumentet säger:
- Förrådsmålen räknas ur förbrukningen. Matens buffert är 4 dygn och taket 2 gånger bufferten.
- Bara den mat räknas som hinner ätas innan den ruttnar.
- Skörden är Rädda.
- Frosten tar de ettåriga grödorna.
- Ingen by svalt under istiden.

Fyra saker i systemen gör inte det dokumentet säger, och de syns tydligt i byarna:
1. Utsädet räknas per frösort som ungefär 5–8 frön, men ett nytt fält kräver 16 av en sort. Fröna över målet säljs till handlaren. By 4634 kan odla från dygn 10 men har inget fält på 45 dygn.
2. Byns egen rad för mat drivs av att byn själv äger 1 % av maten. Fångsten går till 94–97 % till den som samlar. De rika samlar därför vidare, och maten ruttnar: i 4634 ruttnade 1270 portioner mot 976 ätna på 45 dygn, i 1511 under dygn 5–15 614 ruttnade mot 311 ätna.
3. Arbetena vägs inte efter vad en timme faktiskt ger. Fisket ger 1,4–1,8 fiskar i timmen och samlandet 11–25 bär och rötter, men byarna lägger lika många timmar på båda.
4. Vinterförrådet av torkad mat (4 dygn) blir aldrig av. Ingen av byarna kommer på torkställningen på 45 dygn, fast den är nivå 4 med målet 5 dygn.

Byarna klarar ändå vintern på ett stort förråd av rötter, nötter och ärter som håller och fryser.

**Känsla:** Byn ser rik och lat ut. Vuxna lägger 0,8–1,8 timmar per dygn på maten i 1511 och 1, och 3–5,6 timmar i 4634, och resten av dagen vilar de, berättar, pratar och sportar. Förrådet är nästan alltid över taket: 8–41 dygns mat mot ett tak på 8.

Samtidigt ruttnar högar av bär, svamp och fisk varje vår och sommar, ofta mer än byn äter. Fiskarna står vid stranden en hel dag för en handfull abborrar medan samlarna kommer hem med fulla famnar, och det märks inte att byn väljer det som lönar sig.

Inför vintern syns ingen förberedelse: ingen torkställning, ingen hängande fisk. I 4634 finns inte ens ett fält, fast alla kan odla och byn plockat tusentals vilda frön. Vintern går ändå lugnt, eftersom rotförrådet är stort och maten fryser.

En spelare som tittar ser en by som har mat i överflöd men inte planerar. Det dokumentet beskriver märks inte: att odling gör byn bofast och att byn lagrar inför istiden.

**Siffror:** Mina egna körningar på v543 (f0d5d0be), slag 300 s. Höst och istid från dygn 20 i 15 dygn; våren från dygn 5 och 10 i 5 dygn. Datortiden var 22 s per dygn för 1511, och det har inget med spelets tid att göra.

Timmar på maten per vuxen och dygn (samla + jaga + fiska + odla):
- 1511: hösten 0,77, istiden 1,43
- 4634: hösten 3,20, istiden 1,62, våren 5,12 och sommaren 5,56
- 1: hösten 0,91, istiden 1,82

Som jämförelse i 1511 hela körningen: berätta 3,4, vila 3,1, samtal 2,7 och sport 1,7 timmar per vuxen och dygn.

Vad en timme ger:
- Samla: 11,4 (4634 höst), 25,2 (1 höst), 22,8 (4634 vår) och 5,2 (4634 sommar) bär och rötter.
- Fiske: 1,4–1,8 fiskar (4634: 189 fiskar på 133 timmar; 1511 vår: 58 på 33; 4634 vår: 61 på 39).
- Jakt: 0,22–1,38 fångster (en hare är 2 vilt, som blir 3 kött).
- Fält: 15–36 i skörd per timme på fältet (1511 vår 51 på 3,4 timmar; höst 63 på 2,6 timmar), med de fleråriga grödorna inräknade.

Förrådsmålen (förbrukning mpd mot kroppens behov):
- 1511: mpd 41,0 mot 29,9, alltså 1,37 gånger, buffert 4,0 dygn och tak 8,0.
- 4634: mpd 28,7 mot 17,9.
- 1: mpd 5,2 mot 4,0.

Maten i dygn som håller (fd) och totalt (fdAll):
- 4634 vår: fd 7,2, fdAll 41,7.
- 4634 höst: fd 16,7 som stiger till 41,1; taket är 8.

Före och efter istiden (portioner, dygn som håller):
- 1511: 278 (8,5) vid istidens början och 294 (7,7) på våren; lägst 8,1 under istiden.
- 4634: 902 (40,8) och 756 (31,9); lägst 35,6.
- 1: 354 (24,6) och 286 (13,3); lägst 16,3.
- Ingen svält; högst 3 hungriga åt gången.

Torkad mat mot vinterns mål (4 dygn × mpd):
- 1511: 2–4 mot 128.
- 4634: 12–48 mot 107–129, utan någon torkställning.
- Ingen by kan tekniken tork efter 45 dygn. Antal försök med den: 4634 3, 1511 0, 1 0.

Ruttnat mot ätet (sparade byar):
- 4634 dygn 10–20: 780 mot 249.
- 4634 dygn 45: 1270 mot 976.
- 1511 dygn 5–15: 614 mot 311.
- 1 dygn 5–10: 201 mot 48.

Byns egen del (4634 dygn 10–12):
- Byn äger 0,7–1,6 % av maten.
- Byns mat räcker 0,05–0,22 dygn mot byns buffert på 0,19–0,28.
- Delningsandelen är 0,04–0,06.
- Familjerna har 0–109 dygn mat.
- På 2 dygn: 94 portioner ruttnade, 37 åts.

Fälten:
- 4634: inget fält på 45 dygn, fast 9 av 9 kan odla från dygn 20.
- Utsädet per sort är 5 frön (dygn 20) och 8 (dygn 35).
- 16 ärtfrön gick till 0 på 12 timmar, när de byttes till handlaren Bjerun.
- 1: 2 fält först dygn 45.
- 1511: fälten är 20, 18 och 19 rutor fast behovet är 64, 64 och 19; de står kvar genom istiden för att hassel och äppelträd vilar på dem.

### Påståenden

- **ja** – Människan: Förråden: Bufferten räknas ur förbrukningen: det byn har ätit de senaste dygnen gånger hur länge det ska räcka. Maten 4 dygn.  
  forradsmal.ts:55 matDygn 4; ekonomi.ts:61 matPerDygn = max(kroppen, folk × atTakt), ett glidande snitt av räknaren atit (atGlid 1/24 i timmen, ungefär ett dygn). 1511: mpd 41,0 mot kroppens 29,9.
- **ja** – Människan: Förråden: Bara den mat räknas som hinner ätas innan den ruttnar.  
  ekonomi.ts:65 foodDays via matSomHaller (lager.ts:1054). 4634 vår: fd 7,2 mot fdAll 41,7.
- **nej** – Människan: Förråden: Taket 2 gånger bufferten; över taket sjunker behovet mot noll, så att annat arbete och fritiden vinner. Ingen rad samlar för att samla.  
  Kurvan finns (val.ts:1342 mjuktTak). Men byns rad och familjens rad håller samlandet igång: 4634 höst fd 16,7 som stiger till 41,1 mot taket 8 med 3,2 mat-timmar per vuxen och dygn, och ruttnat 780 mot ätet 249 under dygn 10–20 (se felet om byns rad).
- **nej** – Människan: Arbetsordningen (Förråden, per jag): Byn har sin buffert för det byn äger, familjen sin och personen sin, så att en fattig familj samlar medan en rik tar projekt.  
  val.ts:1360–1375. I 4634 dygn 10 fiskar folk med 40–109 dygns egen familjemat 'för byn' (skälet: 'byns mat räcker 0,1 dygn, resten är familjernas'), eftersom byn bara äger 1 % och får 6 % av fångsten.
- **nej** – Människan: Försörjning: Maten är flera rader (samla, jaga, fiska, fält) som delar samma behov, och varje rad vägs med hur mycket en timme ger där just nu.  
  val.ts:1395: yieldR = platsens rikedom (0,05–1,3) × FANGST.handFiske 0,55 × redskapets 'ger' (metspö 4,3). Fisket tror alltså att det ger 2,4 gånger samlandet, men ger 1,4–1,8 fiskar i timmen mot samlandets 11–25. 4634 höst: fiske 56 timmar, samla 53 timmar.
- **delvis** – Människan: Försörjning: Arbetet på ett fält som finns (så, rensa, vattna) är en av matens rader under samma behov.  
  val.ts:965: faltArbete har den fasta poängen VAL.faltVikt = 1 (val.ts:169), oberoende av byns brist och av vad en timme ger.
- **nej** – Människan: Arbetsordningen (Eldens del): Inför och under istiden hängs mat upp tills byn har torkad mat för några dygn.  
  matlagning.ts:211 torkVinter (TORK.vinterDygn 4) finns, men ingen av byarna kan tekniken tork efter 45 dygn och torka-timmarna är 0. Torkat: 1511 2–4 mot målet 128, 4634 12–48 mot 107–129.
- **inte byggt** – Bygga, odla och äta: Förvaring (Syrning) och Resornas mat: Surkålen och det torkade och rökta räknas i vinterförrådet.  
  I byarna finns ingen torkning, rökning eller syrning, eftersom teknikerna saknas. Koden räknar SYRAS i torkVinter (matlagning.ts:213).
- **delvis** – Bygga, odla och äta: Odlingen, Grundtanke: Byn måste planera: spara frön, bereda jorden, skörda före kylan och lagra inför istiden.  
  Skörden före kylan sker (1511: skörd 63 under höstens dygn 0–4). Fröna sparas inte till ett fält (4634 har inget fält på 45 dygn), och det byn lagrar inför istiden är det som råkar finnas: 1511 går från 392 till 278 portioner under hösten, 4634 från 494 till 907.
- **delvis** – Odlingen: det som är byggt: Tekniken Odling kommer byarna på efter 16–24 dygn.  
  I de sparade byarna kan 2 av 4 (by 1), 9 av 15 (1511) och 5 av 9 (4634) odla redan dygn 10, alltså tidigare än dokumentet säger. Byarna är sparade av facit 595f935c; varje del om 5 dygn började från byar som den förra koden byggt.
- **nej** – Odlingen: det som är byggt / Fältet: Ett nytt fält läggs först när ägaren har frön till 16 rutor; byn behöver spara tillräckligt till nästa sådd.  
  odling.ts:776–789: utsade = familjer × 16 / 13 sorter, alltså 5–8 per sort, och froBrist summerar alla sorter (också nötter, rölleka och blomma). 4634: 16 ärtfrön sjönk till 0 på 12 timmar genom byten med handlaren; inget fält på 45 dygn.
- **delvis** – Odlingen: Fältet: Storleken räknas ur familjens förrådsmål för mat, minst 16 och högst 64 rutor, så att en stor familj får ett stort fält.  
  odling.ts:281 räknar ur kroppensMat och den fasta FORRADSMAL.mat.dygn, inte ur förbrukningen eller buffert(); odling.ts:285 storlek = min(behov, frön) när fältet läggs, sedan växer det aldrig. 1511: fälten 20, 18 och 19 rutor mot behoven 64, 64 och 19 under hela körningen.
- **ja** – Odlingen: det som är byggt: Röja tar 3 minuter per ruta, gräva 4 (1,5 med benspaden), så 1 och skörda 2.  
  odling.ts:77–90: rojaMin 3, beredaMin 4, beredaSpade 4/1,5, saMin 1, skordaMin 2. Inte mätt i byn.
- **delvis** – Odlingen: Fältet: Det grundläggande fältet ger ungefär 1,5 gånger så mycket mat per arbetad timme som att samla.  
  Skörd per timme på fältet 15–36 (1511 vår 15,0, höst 24,5, sommar 35,8) mot samlandets 11–25 (4634 och 1). Kvoten blir ungefär 1–2,5, men skörden av de fleråriga (hassel, äpple) räknas med och kräver ingen sådd.
- **ja** – Odlingen: Kyla och årstider: Att skörda före kylan är det viktigaste arbetet på hösten och går före förbättringar.  
  val.ts:888–893: raden falt på nivå 5 (Rädda) för det mogna. 1511 höst: fälten mogna dygn 2 och skördade dygn 2–4 (skörd 20, 26 och 6).
- **ja** – Odlingen: Kyla och årstider: Frost dödar ettåriga grödor; under istiden växer nästan inget; de fleråriga vilar.  
  odling.ts:722 (istiden eller temperaturen under grödans frost tar de ettåriga, flerarig undantas). 1511: under istiden står rutorna 'sa' och hassel och äppelträd 'vaxer'.
- **delvis** – Odlingen: Fältens plats: Ett fält där inget växer och ingen arbetat på 3 dygn blir gräs; därför är de flesta fälten borta efter istiden.  
  odling.ts:738 grasDygn 3. I 1511 överlever alla tre fälten istiden: en hasselruta eller ett äppelträd räknas som att något växer, så 13–16 tomma rutor av 18–20 står kvar.
- **ja** – Djuren: Mjölken / Arbetsordningen: Mjölkningen ligger på Försörjning, eftersom mjölken är mat.  
  val.ts:963 mjolka niva 6. 1511: mjölkat 3 på hösten och 1 under istiden (getter).
- **delvis** – Djuren: Vintern: Byn slaktar på hösten det den inte kan föda över vintern (höstslakten).  
  val.ts:906 avliva med skälet 'Höet räcker inte över istiden'. 1511: 2 tamdjur slaktade på hösten; att skälet var höet är inte mätt.
- **ej mätt** – Djuren: Hönsen: Hönsen ger ägg varje dag utom i istiden.  
  Ingen av testbyarna har höns.
- **ej mätt** – Människan: Arbetstider: En tur att samla tar 3–10 minuter med gången inräknad.  
  Vakten för arbetstiderna (kor.ts:78) larmar i testerna, och testerna är gröna på f0d5d0be. Jag mätte inte själv.
- **ej mätt** – Människan: Arbetsdelningen (Mätningen): Matens timmar per invånare ska falla med tekniken.  
  Det kräver 70 dygn med npm run dynamik, som inte fick köras. På 15 dygn: 0,8–5,6 timmar per vuxen och dygn.
- **ja** – Människan: Förråden: Inför och under istiden är vedens buffert 1,5 gånger så stor (maten har ingen sådan faktor, steg 13.8.6).  
  forradsmal.ts:128: bara ved × FORRAD.kyla. Matens buffert 4,0 dygn både på hösten och under istiden i 1511 och 4634.

### Fel

- **Utsädet räcker aldrig till ett fält, och fröna säljs** (fel, koden gör inte det dokumentet säger). Dokumentet säger: 'ett nytt fält läggs först när ägaren har frön till 16 rutor (1 frö per ruta)' och 'byn behöver spara tillräckligt till nästa sådd'.

Koden: utsade() sätter målet för en familj utan fält till faltMin / FROSORTER.length per sort, alltså ceil(familjer × 16 / 13), 5 frön per sort dygn 20 och 8 dygn 35. froBrist() summerar 'har' över alla 13 sorter, också nötter, rölleka och blomma, som inte är utsäde för ett fält.

Byn tycker därför att den har nog frön, slutar plocka och säljer allt över 5–8 per sort som 'över'. En enda sort kommer aldrig upp i 16.

I 4634 dygn 35: artfron 16 och alla vuxna fick uppgiften röja ett fält, men 12 timmar senare var artfron 0 efter byten med handlaren Bjerun ('många ärtfrön'). 4634 kan odla från dygn 10 och har plockat vilda frön tusentals gånger, men har inget fält på 45 dygn. By 1 får sina första 2 fält dygn 45. Orsak: src/sim/odling.ts:776-789 (utsade, froBrist); behalla i src/sim/behov.ts:782 använder utsadeKrok. Lösning: Bygg om utsädet efter dokumentet i odling.ts.

1. utsade(s, k) = (rutorna på fälten med k) + (k === sorten(s) ? fronFamiljer(s) × ODLING.faltMin × ODLING.froPerRuta : 0). sorten(s) är det frö av grodorNu(s) med plats 'falt' som byn redan har flest av, eller som finns vilt (VILDA), så att varje familj utan fält vill ha 16 av en sort.

2. froBrist(s) = störst över sorterna av max(0, 1 − har_k / vill_k), i stället för summan över alla sorter.

Då behåller bynKvar och behalla (som redan frågar utsadeKrok) de 16 fröna, och de säljs inte. Inga balanstal ändras.
- **Byns rad för mat skickar de rika att samla, och maten ruttnar** (fel, koden gör inte det dokumentet säger). Dokumentet (Förråden, Bufferten per jag) säger: byn har sin buffert för det byn äger, 'så att en fattig familj samlar medan en rik tar projekt', och 'Ingen rad samlar för att samla'.

Koden: wBy mäter byns egen mat (fd × bynsMatAndel) mot buffert × delningsandel och vägs mot hela fångsten. Men det man samlar är ens eget, och bara andelen (s.delning.andel 0,04–0,06) går till byn. Byns del äts först av kocken.

I 4634 dygn 10–12 äger byn 0,7–1,6 % av maten. Byns mat räcker 0,05–0,22 dygn mot byns buffert 0,19–0,28, och familjerna har 40–109 dygn. Byns rad står därför alltid nästan fullt. Fiskarna har skälet 'Byn behöver mat, byns mat räcker 0,1 dygn, resten är familjernas'.

Följden: 4634 lägger 5,1 timmar per vuxen och dygn på maten på våren, och mat-dygnen stiger på hösten från 16,7 till 41,1 mot taket 8. Ruttnat mot ätet:
- 4634 dygn 10–20: 780 mot 249; 45 dygn: 1270 mot 976.
- 1511 dygn 5–15: 614 mot 311.
- 1 dygn 5–10: 201 mot 48. Orsak: src/sim/val.ts:1360-1375 (bestWork: wBy, wFood = max(wBy, wEgen)); src/sim/val.ts:1350 matTal. Lösning: Bygg om vägningen efter ägandet i val.ts bestWork. Varje jag får den del av fångsten som verkligen blir dess: a = s.delning?.andel ?? 1 och wFood = wBy × a + wEgen × (1 − a), i stället för max(wBy, wEgen).

I en fattig by (a nära 1) är det som i dag. I 4634 (a 0,06) blir byns del ungefär 3,2 × 0,06 ≈ 0,19, under M.min 0,4, så att den rike tar projekt eller fritid. Inga balanstal ändras.

Björn kan dessutom avgöra om byns egen del ska fyllas med gåvor eller skatt från de rikas överskott, som annars ruttnar; det säger dokumentet inget om.
- **Matens rader vägs inte efter vad en timme ger** (fel, koden gör inte det dokumentet säger). Dokumentet (Försörjning) säger: 'varje rad vägs med hur mycket en timme ger där just nu'.

Koden: yieldR = platsens rikedom (klämd mellan 0,05 och 1,3) × FANGST.handFiske 0,55 × toolGain, som är redskapets 'ger' (metspö 4,3, nät 6, korg 1,9, spjut 2,5). Det är tal som inte motsvarar fångsten. Med metspö tror raden att fisket ger 2,4 gånger samlandet.

I byarna ger fisket 1,4–1,8 fiskar i timmen (4634: 189 på 133 timmar; 1511 vår: 58 på 33; 4634 vår: 61 på 39) och samlandet 11–25 bär och rötter i timmen (4634 höst 11,4; 1 höst 25,2; 4634 vår 22,8). Jakten ger 0,2–1,4 fångster i timmen, och en fångst är 3 kött.

Ändå lägger 4634 på hösten 56 timmar på fiske och 53 på samling, och under istiden 58 timmar på fiske. Orsak: src/sim/val.ts:1395 (yieldR); src/sim/fynd.ts:48 handFiske; src/sim/handlingar.ts:124-126 redskap.ger. Lösning: Bygg om yieldR i val.ts bestWork så att den är portioner per timme för p på platsen.

Använd samma takt som arbetet själv räknar med (arbetsTakt i steg.ts, med redskapet och skickligheten), gånger portionerna per enhet: en fisk är 1 portion och en gädda 2, och vilt räknas som slakten ger (kanin 2 vilt blir 3 kött). Gör samma sak för gången till och från platsen. Dela med samlandets takt på en lagom rik plats som referens.

Ta bort handFiske och redskap.ger som egna faktorer i raden, eftersom de redan finns i takten.
- **Vinterförrådet av torkad mat blir aldrig av: byarna kommer inte på torkställningen** (fel, saknas i dokumentet). Dokumentet (Eldens del) säger: 'inför och under istiden hängs mat upp tills byn har torkad mat för några dygn'. TORK.vinterDygn är 4, och tekniken tork har nivå 4 med målet TEKTAL.nivaDygn[3] = 5 dygn efter att den blivit öppen.

I alla tre byarna har 5–12 personer rep och grill, men ingen kan tork vid dygn 45. Försök med tork: 4634 3, 1511 0, 1 0. Under samma tid gör 4634 330 försök på kokgropen, 1511 158 på fyrfatet och 188 på örtkoket.

forsokVal väljer alltid 'den teknik hen kommit längst mot'. En teknik man aldrig prövat får aldrig sitt första försök så länge något annat är påbörjat.

I 4634 på hösten ligger 83–105 svampar över, och byn vill ha 107–129 torkade portioner men har ingen torkställning. Torkat finns bara 2–48, köpt. Orsak: src/sim/teknik.ts:391-397 (forsokVal); src/sim/matlagning.ts:211-216 (torkVinter). Lösning: Björn avgör hur valet bland försöken ska göras; dokumentet säger bara 'efter sedvanan och personens nyfikenhet'.

Mitt förslag är en poäng i forsokVal i stället för den hårda regeln 'längst mot': poäng = (1 + p.tek[id]) × (1 + t.rad.forvaring × byns brist på det tekniken ger). För tork är bristen max(maten som ruttnat det senaste dygnet av det som torkas / matPerDygn, 1 − torkat / (matPerDygn × TORK.vinterDygn)) när kallTid. Tekniken som byn behöver prövas då fram. Inget balanstal ändras.
- **Fältarbetet har en fast poäng i stället för matens behov** (fult, koden gör inte det dokumentet säger). Dokumentet säger: 'Maten är flera rader som delar på samma behov: samla, jaga, fiska och arbeta på ett fält som redan finns (så, rensa och vattna). Behovet är byns brist på mat, och varje rad vägs med hur mycket en timme ger'.

Koden: faltArbete har poang = VAL.faltVikt (1) så fort det finns arbete på familjens fält, oberoende av bristen och av skörden per timme. Den väger alltså lika mycket när förrådet är 41 dygn som när det är tomt.

I 1511 är fältarbetet litet (bereda 2,3, så 0,8 och skörda 0,5 timmar på 5 dygn på våren), eftersom fälten är små. Med fler fält (se felet om utsädet) blir den fasta poängen märkbar. Orsak: src/sim/val.ts:965 (faltArbete); src/sim/val.ts:169 VAL.faltVikt. Lösning: Gör raden till en av matens rader i val.ts: poang = dag(c).wBy och wEgen vägda som i bestWork (samma wFood) × fältets portioner per timme mot samlandets referens.

Portioner per timme = GRODOR[g].perRuta × skordAndel / (minuterna per ruta för steget / fart), med tiden för sådd och beredning medräknad över grödans dygn. VAL.faltVikt tas bort.
- **Fältets storlek räknas ur kroppen och fröna, inte ur förrådsmålet, och växer aldrig** (smasak, koden gör inte det dokumentet säger). Dokumentet säger: 'Hur stort fältet är räknas ur familjens matbehov via förrådsmålen, så att en stor familj får ett stort fält; minst 16, högst 64'.

Koden: faltBehov = familjens kroppensMat × FORRADSMAL.mat.dygn (det fasta talet 4) × matt × 3,5 / 3. Det är inte förbrukningen (i 1511 är matPerDygn 1,37 gånger kroppen) och inte buffert(s, 'mat') med påbud och seder. Fältet får n = min(behov, frön) när det röjs och växer sedan aldrig.

1511: fälten 20, 18 och 19 rutor mot behoven 64, 64 och 19 under alla 20 dygnen jag följde. Orsak: src/sim/odling.ts:281 (faltBehov), src/sim/odling.ts:285 (storlek), src/sim/odling.ts:552. Lösning: I odling.ts: faltBehov = clamp(ceil(matPerDygn(s) × familjens storlek / max(1, folket) × buffert(s, 'mat') × FORRADSMAL.mat.matt × ODLING.faltForrad / ODLING.rutaMat), 16, 64), så att behovet följer förbrukningen och påbuden.

Björn avgör om ett fält som lagts med färre rutor än behovet ska få fler rader när fröna finns, eller om steget 13.9.13 (ett fält till) räcker; dokumentet säger inget.

### Skeptikerns domar

- **Utsädet räcker aldrig till ett fält, och fröna säljs**: håller=True, gaffatejp=False, balans=False, björn=False. Dokumentet säger, i Bygga odla och äta (Odlingen: det som är byggt): 'ett nytt fält läggs först när ägaren har frön till 16 rutor (1 frö per ruta)'. I Förråden står att fröna 'hämtas när ... ett fält behöver dem'. Felet finns, men testaren har delvis fel orsak.

Mätningen i 4634 dygn 35, stegad 24 timmar (en tiondels dygn riktig tid, ungefär 2,4 timmar i spelet):
- Alla 16 ärtfrön ägs av personer: Osgerd har 14 och Rabjörn, i samma familj, 2. Byns egen del (villageAmount) är 0.
- Efter ungefär 18 timmar är de borta. Loggen säger att 'Rabjörn betalade med ... två ärtfrön' och att Osgerd gav saker till Bjerun.
- Det som säljer dem är alltså inte behalla() i behov.ts:787, som gäller byns del.
- Sakregistret ger artfron raden BRUK_OVRIGT (brukAv('artfron').id = 'ovrigt', behall 0, behov.ts:653). Därför säger payable(Osgerd) {artfron: 14}: hela utsädet går att byta bort.
- Det bryter också regeln Samma regler för alla saker (13.9.9) om att varje sak ska ha sin rad där.

Testarens andra del stämmer i koden men visade sig inte i mätningen:
- utsade() i odling.ts:780 ger varje sort fronFamiljer × 16 / 13, alltså 8 per sort med 6 familjer.
- FROSORTER innehåller notter, rolleka och blomma. rolleka och blomma är grödor i krukor, inte på fältet.
- froBrist (odling.ts:785) summerar över sorterna. Men den var 0,71–0,90 under hela mätningen, så byn slutade inte plocka här. Lösning: Bygg om utsädet efter dokumentet i två delar. Inga balanstal ändras.

1) Personernas frön, i behov.ts och odling.ts:
- Lägg till en rad BRUK_UTSADE i BRUK för k i FROSORTER där GRODOR har plats 'falt'.
- behall(s, p, k) = rutorna med k på familjens fält × froPerRuta, plus för en familj utan fält med k === familjensSort(s, p): max(0, faltMin × froPerRuta − det de andra i familjen äger av k).
- familjensSort(s, p) är den sort av grodorNu(s) som familjen äger flest av. Finns ingen, tas den som växer vilt.
- saknar(s, p, k) = max(0, behall − ownsAmount).
- Då tar payable(), byten och gåvor inte utsädet, och raden följer samma regler som alla andra saker.

2) Byns del, i odling.ts:
- utsade(s, k) = (rutorna med k på fälten) × froPerRuta, plus (k === bynsSort(s) ? fronFamiljer(s) × faltMin × froPerRuta : 0). FROSORTER filtreras till plats 'falt'.
- froBrist(s) = det största värdet över sorterna av max(0, 1 − har_k / vill_k), i stället för kvoten av summorna.
- **Byns rad för mat skickar de rika att samla, och maten ruttnar**: håller=True, gaffatejp=False, balans=False, björn=False. Dokumentet säger, i Människan (Förråden): 'Bufferten räknas per jag: byn har sin för det byn äger, familjen sin för det familjen äger ... så att en fattig familj samlar medan en rik tar projekt'.

Koden: val.ts:1351 matTal och val.ts:1363 wBy jämför byns egen del (fd × bynsMatAndel) med buffert × andel. val.ts:1375 sätter wFood = max(wBy, wEgen). Men av det man samlar går bara andelen (delning.ts:30) till byn.

Mätningen ur de sparade byarna (wBy utan omtanken, M.min 0,4):
- 4634 dygn 10: andel 0,064, byn äger 1,2 % av maten, fdBy 0,09 mot malBy 0,28, wBy 2,33. Ingen av de 9 har en egen nöd (wNod > 0: 0 av 9).
- 4634 dygn 20: andel 0,030, fdBy 0,07 mot 0,12, wBy 1,63. Ingen av de 9 har en egen nöd.
- by 1 dygn 10: andel 0,46, wBy 1,17.

De rika får alltså ett behov på 1,6–2,3, fyra–sex gånger M.min, för att fylla en del där bara 3–6 % av det de samlar hamnar. Testarens ruttnad-siffror har jag inte mätt om. Lösning: I val.ts bestWork vägs raden efter hur stor del av fångsten som hamnar hos varje jag: a = s.delning?.andel ?? 1 och wFood = wBy × a + wEgen × (1 − a), i stället för max(wBy, wEgen). wBy behåller omtanken.

- Med a = 1 (allt delas) blir det wBy.
- Med a = 0 (1511) blir det wEgen.
- I 4634 dygn 10 blir byns del 2,33 × 0,94 × 0,064 ≈ 0,14.

Samma vikt används där matens rader frågar dag(c).wBy, wEgen (till exempel faltTill och köpraden). Inga balanstal ändras.

Björn kan avgöra om byns del ska fyllas på annat sätt (gåvor eller skatt ur överskottet). Det säger dokumentet inget om, och det hör inte till rättningen.
- **Matens rader vägs inte efter vad en timme ger**: håller=True, gaffatejp=False, balans=False, björn=False. Dokumentet säger, i Människan (Försörjning): 'varje rad vägs med hur mycket en timme ger där just nu: årstiden, vad platserna har kvar ..., redskapen'.

Koden: val.ts:1395 räknar yieldR = clamp(prospekt, 0,05, 1,3) × FANGST.handFiske 0,55 (fynd.ts:48) × toolGain. toolGain (val.ts:1483) är redskapets ger: metspö och spjut 4,3, nät 6, korg 1,9 (handlingar.ts:124–126). Med metspö blir fisket 2,37 mot samlandets 1,9 med korg.

Mätningen i 4634 dygn 35, 24 timmar (räknat med var 60:e sekund):
- Fisket: 27,7 timmar gav 7 fiskar, 0,25 i timmen.
- Samlandet: 1,9 timmar gav 28, 14,7 i timmen.
- Jakten: 1 timme gav 3 fångster.

Alla matslagen är 1 portion (MAT.per saknar bär, rötter och abborre). En fisktimme ger alltså ungefär 1/60 av en samlartimme, men fisket får 15 gånger fler timmar. Siffrorna är ännu tydligare än testarens 1,4–1,8. Lösning: Bygg om yieldR i val.ts bestWork så att den är portioner per timme för p på platsen, delat med samlandets portioner per timme på en plats med rikedomen 1 (referensen):

yieldR = (taktPerSek(s, p, w, plats) × 3600 × portioner(ger) / (1 + gångtid / arbetstid)) / referens

- taktPerSek är samma takt som arbetet räknar i steg.ts arbetsTakt, med redskapet, skickligheten och platsens rikedom. Bryt ut den till en funktion som båda anropar.
- För fisket är takten napp × hall per försök gånger 3600 / forsokSek, med redskapets napp och hall.
- portioner är MAT.per, och för vilt det slakten ger i kött.
- Ta bort FANGST.handFiske och redskap.ger som egna faktorer i yieldR. VAL.prospektMin och prospektMax står kvar som gränser för platsens rikedom.
- Kör npm run likhet, eftersom valet av arbete ändras.
- **Byarna kommer inte på torkställningen, så vinterförrådet av torkad mat blir aldrig av**: håller=True, gaffatejp=False, balans=False, björn=True. Koden: teknik.ts:391–397 forsokVal väljer bara 'den teknik hen kommit längst mot' (p.tek störst). En teknik på 0 får aldrig ett försök så länge en annan är påbörjad. Det är en hård regel om människornas val som dokumentet inte nämner. Dokumentet säger bara hur ofta, 'efter sedvanan och personens nyfikenhet' (steg 4.2.1.2).

Mätningen ur de sparade byarna dygn 45:
- tork kräver rep och grill, en grillstation och matlagning ≥ TEKTAL.forsokSkill 4. Alla tre byarna har en grill.
- 4634: bara Ufast når matlagning 4. Hens forsokVal är kokgrop, med framsteg 0,79, och tork står på 0,00.
- 1511 och 1: ingen når matlagning 4, så tork går inte att pröva alls där, vad forsokVal än gör.

Felet holds alltså, men testarens orsak förklarar bara 4634. I de andra är det skicklighetströskeln. Lösning: Björn avgör hur valet bland försöken ska göras och om matlagning 4 ska krävas för tork.

Förslag till forsokVal i teknik.ts, en poäng i stället för 'längst mot':

poäng(t) = (1 + p.tek[t]) × (1 + Σ_k t.rad[k] × byns brist på det tekniken ger)

- För tork, under kallTid: bristen = max(ruttnat det senaste dygnet av det som kan torkas / matPerDygn, 1 − torkat / (matPerDygn × TORK.vinterDygn)).
- Välj den största poängen, med lika vikt som brytning i registrets ordning.

Inget balanstal ändras. Om tröskeln forsokSkill 4 ska stå kvar för en teknik på nivå 4 är en egen fråga för Björn, eftersom 1511 och 1 inte kan pröva tork alls.
- **Fältarbetet har en fast poäng i stället för matens behov**: håller=True, gaffatejp=False, balans=False, björn=False. Dokumentet säger, i Människan (Försörjning): 'Maten är flera rader som delar på samma behov: samla, jaga, fiska och arbeta på ett fält som redan finns (så, rensa och vattna). Behovet är byns brist på mat, och varje rad vägs med hur mycket en timme ger'. Steg 13.8.3 (v537) flyttade fältarbetet till Försörjning.

Koden: val.ts:965 faltArbete har poang = VAL.faltVikt (1, val.ts:169) så fort faltNu ger något. Varken wFood eller skörden per timme är med. faltTill (val.ts:968) vägs däremot med faltTillVarde.

Det är byggt, och inget obyggt steg i Färdplanen tar upp det. Verkan i byarna är liten i dag eftersom fälten är få (se felet om utsädet). Jag har inte mätt den. Lösning: I val.ts görs faltArbete till en av matens rader:

poang = wFood(c) × faltPerTimme(s, p) / referens

- wFood(c) är samma vikt som i bestWork, efter rättningen i felet om byns rad för mat. Den läggs i Dag.
- faltPerTimme = GRODOR[g].perRuta × skordAndel / (minuterna per ruta för stegets alla arbeten till skörden / 60 / fart). fart är redskapet och skickligheten i Odling, som i faltTillVarde.
- referens är samlandets referens från felet om vad en timme ger.
- VAL.faltVikt tas bort, och faltTill använder samma vikt i stället för VAL.faltVikt.

## dryck

Drycken och vattnet (v543, commit f0d5d0be). Törsten fungerar som dokumentet säger: folk dricker 4,5–5 gånger per person och dygn, ingen ligger farligt törstig när byarna sparas, och ingen dör av törst. Saft, kokat vatten, krukvatten av smält snö, mjölk och buljong dricks i alla tre testbyarna. Varje vätska ligger i en behållare, i hela delar, och de tomma krukorna blir kvar. Ingen vätska ligger lös i förrådet.

Bryggningen har däremot aldrig kommit igång. I testbyarna 1, 1511 och 4634 har inget vin, öl, mjöd, cider, ingen svagdricka och ingen sprit bryggts på 45 dygn (45 år i spelet, drygt sex veckor i verkligheten). Därför har heller ingen druckit alkohol, blivit berusad eller fått bakfylla. Ruset, bakfyllan, tunnans mognad, mjödet och spriten syns alltså inte i byarna. Scenarierna går igenom, men det beror på att de lägger vattnet i en säck från början.

Byn 4634 har haft ett färdigt bryggkar från senast dygn 35 till dygn 45 (minst tio år i spelet). Karet har stått tomt hela tiden, med två bybor som kan vinet, 45 bär och 34 dygns mat mot en buffert på 4. Det finns två orsaker. (1) Ingen hämtar vatten till karet. Vattnet tas bara om något annat råkar ha lämnat vatten i en kruka, och det vattnet dricks upp. (2) Bryggandet har en fast poäng på 0,4 bland arbetena som gör byn bättre, oavsett hur mycket dryck byn saknar. Det förlorar mot försöken med tekniker nästan varje gång. Att karet står tomt räknas inte som brist någonstans.

Ett experiment visar det: när jag höll vatten i en kruka hela tiden (136 av 143 timmar på sex dygn) bryggdes ändå ingenting. Valet av vad man brygger fanns med som möjlighet alla 46 ljusa timmar, men det vann bara 3 gånger och utfördes aldrig. Allt detta mäts i byar från v543, eftersom de sparade byarna i facit kommer från den versionen.

**Känsla:** Vattnet känns levande. Folk går till sjön, smälter snö i krukor vid elden på vintern, bär vatten åt den som ligger och dricker hellre saft eller kokat vatten när det finns hemma. Saften är byns lilla glädje, och i 1511 dricks den hundratals gånger. Men byn kommer aldrig vidare. Bryggkaret i 4634 står tomt i tio år i spelet med bär och folk som kan det, och ingen kväll vid elden har en kopp vin eller öl. Inget rus, inget gräl i fyllan, ingen bakfylla och ingen fest med mjöd. För en spelare ser det ut som att dryckerna är ritade men inte finns: kulturen kring drycken, som dokumentet beskriver noga, uteblir helt.

**Siffror:** Sparade testbyar v543 (test/facit-byar). Dygn 40→45, fem dygn: by 1, 15 invånare: drack vid vattnet 236, krukvatten 40, kokt 80, saft 10, mjölk 4. By 1511, 23 invånare: vid vattnet 224, krukvatten 38, kokt 162, saft 45, mjölk 12, buljong 4, bar vatten 73 gånger. By 4634, dygn 35→45 och 10 invånare: vid vattnet 302, krukvatten 77, saft 15, mjölk 20.

Tillfällen att dricka per person och dygn: 4,6 / 5,1 / 4,9 / 4,7, och 4,5 i 1511 dygn 20→25. Lägsta törst när byn sparas 0,41–0,49, median 0,65–0,77. Ingen har dött av törst.

Saft: gjort_saft 10 satser = 50 saft i by 1 dygn 35→40, 41 druckna, ingen surnad (saftSur 0). Sammanlagt dygn 45: saftDrucken 66 / 444 / 25.

Alkohol: drack_vin, drack_ol, drack_mjod, drack_cider, drack_svagdricka och drack_sprit är 0 i alla byar och alla sparade dygn. Brygt och bakfylla 0. Ingen har rus.

Bryggkaret: bara i 4634 (station_bryggkar=1, tek_bryggkar=2, 1–2 kan vinet). Det har ingen sats och brygt=0 både dygn 35 och 45. Vid dygn 35: bär 45 (sats 10), mat 34 dygn mot bufferten 4,1, harReceptVatten falskt.

Steget från 4634-35 i fem dygn: receptvatten fanns 17 av 118 h, inget bryggt. Med 4 vatten tillagt: 31 av 118 h, inget bryggt. Med vatten fyllt hela tiden: 136 av 143 h på sex dygn, inget bryggt, och 155 av de 158 påfyllningarna dracks som krukvatten.

Valet på Förbättra under två dygn med vatten: brygga fanns som kandidat 46 av 46 ljusa timmar, med poängen 0,39 mot den bästa radens 1,00. Bästa rad: forsok 40, brygga 3, handelVara 2, underhall 1. De två som kan vinet var på Förbättra en enda gång (forsok).

Kärlen dygn 45: by 1 har 6 mellanstora krukor, 2 små och 3 näveraskar; 1511 har 9 mellanstora, 9 små och 3 askar; 4634 har 1 mellanstor. Vätska utan behållare: 0. Fel behållare eller decimaler: 0.

Scenarierna torst, vattensack, dryckval, drycker, mjod, saft, vin, ol, rus, bakfylla, tunna och cider är OK.

Körtider (datorns tid, inte spelets): ett dygn i en sparad by tar ungefär 19 s.

### Påståenden

- **ja** – Människan, Näring (Törst): Från släckt till uttorkad på 9 timmar för den som är vaken och inte arbetar tungt; i sömnen mindre än hälften så fort; fortare för den som är varm, arbetar tungt eller har diarré  
  torst.ts:42-46 (tim 9, somn 0.4, varm 1.5, tungt 1.5) och torstDelar torst.ts:94-100 med SJUK.diarre. I byarna dricker man 4,5–5,1 gånger per person och dygn, vilket stämmer med takten och gränsen 0,45.
- **ja** – Människan, Törst: När knappt hälften är kvar går man och dricker; när törsten nästan är slut dricker man genast, före allt annat utom toanöden  
  TORST.torstig 0.45 och farligt 0.15 (torst.ts:47-49). När byarna sparas är den lägsta törsten 0,41–0,49 och medianen 0,65–0,77, och ingen är under 0,15.
- **ja** – Människan, Törst: Man dricker vid vattnet och bär inte hem det; det tar 3 minuter  
  DRICKA i torst.ts:73-76, drickMin 3. Stat drack: 168–302 per fem eller tio dygn i varje by.
- **delvis** – Människan, Törst: Hemma dricker man hellre en dryck ur byns krukor: mjölk, saft, kokt vatten, te, vin eller öl  
  DRICKA har raden dryck först (torst.ts:73). Mjölk, saft, kokt vatten, krukvatten och buljong dricks (koktDrucket 162 i 1511 på fem dygn). Vin, öl, mjöd och cider har inget torst-värde i VATSKOR (vatskor.ts:80-89), så dryckFor (vatskor.ts:168) tar dem aldrig mot törsten. Teet har slacker 0. Se felet om dokumentet.
- **ej mätt** – Människan, Törst: Vattnet är olika smutsigt; smutsigt vatten kan ge ont i magen; var vattnet är rent blir lärdomar  
  torst.ts:233-244 (observe, smutsigt, magont). Scenariot torst är OK. Jag räknade inte magont i byarna.
- **ja** – Människan, Törst / Bygga, Vätskor och behållare: När isen ligger smälter man snö i en lerkruka vid elden (15 minuter); finns inget bättre nära äter man snö, som släcker hälften och kyler  
  DRICKA smalta och ata_sno, TORST.snoMin 15 och snoSlacker 0.5. I byarna: smalt sno 30 / 114 / 2 och at sno 36 / 84 / 77 fram till dygn 45. Krukvattnet av snön dricks (krukvattenDrucket 151 / 336 / 89).
- **ja** – Människan, Törst: Den som inte kan gå får vatten buret till sig, i säck, kruka eller händerna; det i händerna släcker bara en del  
  vattenVal och vattenFram (torst.ts:280-353), TORST.hander 0.35. Stat bar vatten 122 / 317 / 115 och bar vatten i handerna 60 / 105 / 43 fram till dygn 45.
- **ja** – Människan, Törst: Spädbarnet dricker av sin mor, som törstar för två, och de små barnen får dryck av en vuxen i familjen  
  smabarnDricker (torst.ts:104-113). Stat ammade 7 / 11 / 4 och barnDrack 15 / 24 / 3.
- **ej mätt** – Människan, Törst: Utan vatten läker hälsan inte, och från full hälsa dör man av törst på 6 timmar  
  TORST.laker 0.2 och tomTim 6 (torst.ts:51-52). Ingen i byarna kom ner under 0,41, så det prövades inte.
- **ja** – Bygga, Dryck: Dryckernas egenskaper står i VÄTSKOR; vad som dricks väljs efter värdet och smaken, aldrig radernas ordning; kvällsdrycken är en chans per tid  
  vatskor.ts:65-90, dryckFor och kvallsVal (vatskor.ts:168-192) och raden dryck i FRITID (val.ts:1674). Scenariot dryckval är OK. I byarna har ingen kvällsdryck druckits, eftersom ingen finns.
- **ja** – Bygga, Drycker upptäcks i steg (Saft): 10 bär krossas i en mellanstor lerkruka till 5 saft; saften står kvar i krukan, håller 2 dygn och blir sedan sur  
  VATSKOR.saft haller 2, i lerkruka_mellan, och vatskorTimme (vatskor.ts:131). By 1 dygn 35→40: 10 satser (50 saft), 41 druckna, ingen surnad.
- **nej** – Bygga, Drycker upptäcks i steg (Vin): Vinet upptäcks genom matlagningen; 10 bär och vatten i bryggkaret, jäser 3 dygn, 5 vin per stor kruka; håller 40 dygn  
  Recepten stämmer (BRYGD i brygg.ts:39; VATSKOR.vin haller 40). Men inget vin bryggs i någon testby. I 4634 står karet tomt från dygn 35 till 45 med bär 45 och mat 34 dygn. Se felen om vattnet och poängen.
- **inte byggt** – Bygga, Drycker upptäcks i steg (Öl): Ölet upptäcks när byn har korn och gjort vin några gånger; malt 3 dygn, jäser 2 dygn, första satsen dubbelt så länge och kan bli sur; 8 öl som håller 6 dygn  
  Koden finns (olUpptackt brygg.ts:110, BRYGG.olVin 2, surForsta 0.3, TORK.maltDygn 3, haller 6). Men den nås aldrig i byarna, eftersom inget vin bryggs (brygt_vin 0). Mätt som ej i bruk: ol 0 kan i alla byar. Scenariot ol är OK.
- **ej mätt** – Bygga, Cider: 10 äpplen utan vatten jäser 2 dygn till 5 cider, håller 6 dygn och mognar inte  
  BRYGD.cider (vatten false, dygn 2, ger 5) och VATSKOR.cider haller 6, ingen MOGNAD. Inga äpplen i 4634 (appel 0). Scenariot cider är OK.
- **delvis** – Bygga, Buljong och svagdricka: Buljong: 4 som står i krukan 2 dygn, släcker halva törsten, värmer. Svagdricka: 2 malt, 1 dygn, 8 i en stor kruka som håller 4 dygn, släcker helt, värde 1,05, alkohol 0,05; karet brygger det byn har störst brist på  
  Buljong dricks i byarna (buljongDrucken 39 i 1511). Svagdrickan kräver ölets teknik, som ingen by har. bryggVal sorterar efter brist (brygg.ts:53-54). Scenariot drycker är OK.
- **nej** – Bygga, Honung och mjöd: Tekniken Mjöd kommer när byn har honung och har gjort vin två gånger; 3 kakor, jäser 4 dygn, 5 mjöd som håller 20 dygn, alkohol 0,3  
  mjodUpptackt (brygg.ts:132) kräver brygt_vin ≥ 2, så mjödet stannar bakom vinet. 4634 har 80 honungskakor dygn 35 men ingen kan mjödet. Raderna stämmer (BRYGD.mjod, VATSKOR.mjod haller 20, alkohol 0.3). Scenariot mjod är OK.
- **inte byggt** – Bygga, Spriten: Sprit först när byn gjort både vin och öl åtta gånger; brännpanna; 2 sprit (1 för den ovane); starkast 0,7, kvällsvärde 0,8  
  Koden finns (TEKNIK.sprit tidigast brygt_vin/ol 8, brannKlar brygg.ts:121, VATSKOR.sprit 0.7, DRYCK.spritKvall 0.8). Den nås aldrig i byarna.
- **ej mätt** – Bygga, Tunnan: Vin i tunnan bäst efter 25 dygn, i krukan ett steg under efter 15; mjöd mognar bara i tunnan; en tunna ute fylls av regnet  
  TUNNA och MOGNAD (tunna.ts:17-27) stämmer med dokumentet. Ingen tunna finns i testbyarna (laggkar 0). Scenariot tunna är OK.
- **ej mätt** – Bygga, Alkohol och droger: Berusningen sänker förmågorna mer ju mer man druckit och går över på några timmar i spelet; mycket alkohol ger gräl, flirt och slagsmål och dagen efter bakfylla  
  rus.ts:24-50 och rusSteg (rus.ts:76). Scenarierna rus och bakfylla är OK. I byarna har ingen druckit alkohol: stat drack_* 0 och bakfylla 0. RUS.sjunker 0.15 per timme gör att ett vin (0,35) varar 2,3 timmar i verkligheten, alltså ungefär 35 dygn i spelet. Se oklarheten.
- **delvis** – Bygga, Dryck (Dryckeshornet): Den som dricker öl, mjöd eller vin dricker ur sitt eget horn, annars byns; byn vill ha ett horn per tre som druckit  
  hornKrok.f anropas i drickAlkohol (rus.ts:71) för varje dryck med alkohol, alltså också svagdricka, cider och sprit. Hornet görs i 4634 (hornGjorda 5) men används aldrig, eftersom ingen dricker.
- **ja** – Bygga, Vätskor och behållare: En vätska finns bara i en behållare; när den används blir den tomma behållaren kvar; hela delar  
  vatskor.ts:96-127 (fyllVatska, taVatska). I sex sparade byar är amountOf för varje vätska 0 (ingen ligger lös i förrådet), varje t.inne är ett heltal i en behållare som VÄTSKOR tillåter, och 7–20 tomma kärl finns kvar per by.
- **nej** – Bygga, Vätskor och behållare (Att fylla ett kärl): Att fylla ett kärl vid vattnet tar några sekunder, vad vattnet än ska till: den som inte kan gå, elden, fältet, hon, karet eller grytan  
  Vattnet till karet hämtas aldrig. villFylla (torst.ts:263) fyller bara en kruka eller säck för örtkökets recept (TILLVERKA), inte för BRYGD, bakugnen eller färgbadet. I 4634 fanns receptvatten bara 17 av 118 timmar, och då var det resterna av smält snö.

### Fel

- **Ingen hämtar vatten till bryggkaret** (fel, koden gör inte det dokumentet säger). Dokumentet (Vätskor och behållare, Att fylla ett kärl) säger att vatten fylls i ett kärl "vad vattnet än ska till: ... karet eller grytan". Vin, öl, svagdricka och mjöd kräver vatten (BRYGD.vatten). Men bryggVal och bryggKlar väljer bort satsen när harReceptVatten är falskt, och inget arbete fyller ett kärl för karet. villFylla i torst.ts tittar bara på TILLVERKA, alltså örtköket. Vattnet kommer därför bara av en slump, när snö råkat smälta i en kruka, och det dricks snart upp som krukvatten. I by 4634 stod karet tomt från dygn 35 till 45 (minst tio år i spelet). Bär (45), mat (34 dygn mot bufferten 4,1) och två som kan vinet fanns, men receptvatten fanns bara 17 av 118 timmar på fem dygn. Inget vin, öl, mjöd eller sprit har gjorts i någon testby, och därför syns inte heller ruset, bakfyllan, tunnan eller hornet. Orsak: src/sim/torst.ts:263 (villFylla), src/sim/brygg.ts:62 och 145 (harReceptVatten). Lösning: Bygg om villFylla i src/sim/torst.ts efter dokumentet. Fyllningen till recepten ska fråga alla som använder receptvatten, inte bara TILLVERKA. Lägg en krok i torst.ts, receptVattenKrok = { vill: (s, p) => boolean[] }, som brygg.ts, matlagning.ts (kanBaka) och farg.ts sätter. Kroken svarar sant när personen eller någon i byn kunde göra receptet nu om bara vattnet fanns, alltså samma villkor som bryggVal och kanBaka utom harReceptVatten. Poängen för att fylla (TORST.hamtaKok × kroppLust) gäller då för alla som behöver vattnet. Karets behov av vatten blir på så sätt en brist som valet ser, som dokumentet säger om behållaren som saknas. Ingen ny regel för vinet; samma väg som örtköket redan har.
- **Bryggandet har en fast poäng som aldrig växer med bristen** (fel, dokumentet säger emot sig självt eller är oklart). Dokumentet säger att karet brygger den dryck byn har störst brist på mot sitt förrådsmål, och (steg 13.8.7) att bryggningen vägs med poäng mot de andra raderna på Förbättra. I koden är poängen VAL.forbBrygga × brus, i snitt 0,39, oberoende av hur stor bristen är. Andra rader har poäng efter värde eller brist, som fylla (forbFylla × det som är kvar), tjäran (värdet) och försöken. Jag fyllde på vatten hela tiden i by 4634 i sex dygn (vatten fanns 136 av 143 timmar), och ändå bryggdes ingenting. Brygga var kandidat alla 46 ljusa timmar men den bästa raden på Förbättra bara 3 gånger. forsok vann 40 gånger med poängen omkring 1,0. De två som kan vinet kom till Förbättra en enda gång på två dygn. Orsak: src/sim/val.ts:691 (raden brygga i FORBATTRA), VAL.forbBrygga val.ts:189. Lösning: Björn avgör om bryggningen ska vägas efter bristen. Är svaret ja, bygg om raden brygga i FORBATTRA (val.ts:691) så att poängen följer förrådsmålet som de andra raderna: sc = VAL.forbBrygga × brist(v) × brus. Här är brist(v) = 1 − vatskaAv(s, v) / villHaAv(s, v) för den dryck bryggVal valt, samma brist som bryggVal redan sorterar efter i brygg.ts:53. Tappa och bränna kan ha bristen 1. Pröva sedan talet med npm run jamfor -- 35 24 --svep val.forbBrygga=0.4/0.8/1.2, mot gränsen "varje nytt system används i de flesta byarna". Om svaret är nej återstår bara balanstalet VAL.forbBrygga, från 0,4 till ungefär 1,0 (i nivå med forsok). Det prövas i fasens Balans och först efter rättningen om vattnet.
- **Vin och öl dricks aldrig mot törsten, fast Törst säger det** (fult, dokumentet säger emot sig självt eller är oklart). Människan, Törst: "Hemma dricker man hellre en dryck ur byns krukor när det finns någon: mjölk, saft, kokt vatten, te, vin eller öl." I VÄTSKOR har vin, öl, mjöd och cider inget torst-värde, och teet har slacker 0. dryckFor tar bara drycker med torst-värde, så vin och öl dricks bara på kvällen och te bara av den som fryser eller är sjuk. Dryck-avsnittet säger att varje rad har sitt "hur gärna den dricks mot törsten", och koden följer det avsnittet. Det går inte att mäta i byarna, eftersom inget vin finns. Orsak: src/sim/vatskor.ts:80-89 (VATSKOR vin, ol, mjod, cider, te), vatskor.ts:168 (dryckFor). Lösning: Björn avgör om vin och öl ska kunna släcka törsten hemma. Är svaret ja: ge vin, öl, mjöd och cider ett torst-värde i VATSKOR (nya balanstal DRYCK.vinTorst och DRYCK.olTorst, under vattnets 0,9, till exempel 0,6), så att dryckFor kan välja dem och budet Inget rus fortsätter att gälla. Är svaret nej: rätta meningen i Törst så att den räknar upp det som har ett torst-värde (mjölk, saft, kokt vatten, krukvatten, buljong och svagdricka) och säger att vin och öl dricks på kvällen.
- **Rusets och bakfyllans längd står i timmar i spelet men räknas i verkliga timmar** (smasak, dokumentet säger emot sig självt eller är oklart). Alkohol och droger säger att berusningen "går över på några timmar i spelet" och att bakfyllan kommer "dagen efter". RUS.sjunker är 0,15 per verklig timme. Ett vin (0,35) varar då 2,3 timmar i verkligheten, ungefär 35 dygn i spelet, och fylla på 0,6 varar 4 timmar, ungefär två månader i spelet. Bakfyllan varar RUS.bakTim = 8 verkliga timmar, ungefär fyra månader i spelet. Törst-avsnittet skriver sina timmar som verkliga timmar ("9 timmar, drygt fyra månader i spelet"). Om ruset är det oklart vilken klocka som menas. Det går inte att mäta i byarna, eftersom ingen dricker. Orsak: src/sim/rus.ts:27 (RUS.sjunker), rus.ts:49 (RUS.bakTim). Lösning: Björn avgör vilken klocka ruset följer. Följer det kvällen i verkligheten, som det är byggt, skrivs avsnittet om: "går över på några timmar (ungefär en månad i spelet), och bakfyllan varar en natt". Ska ruset vara över på några timmar i spelet blir RUS.sjunker ungefär 15 per timme, och då måste RUS.fylla och kvällens dragning prövas om.
- **Svagdrickan går som alkohol: horn, supit och små barn** (smasak, saknas i dokumentet). Svagdrickan har alkohol 0,05, och drickHemma skickar alla drycker med alkohol genom drickAlkohol. Varje svagdricka slits då på ett dryckeshorn, fast dokumentet säger att hornet hör till öl, mjöd och vin. Den läggs också till p.supit och räknas som en drickare i förrådsmålet för horn (en per tre som druckit). Den ger rus 0,05. smabarnDricker (torst.ts:112) anropar dryckFor utan någon gräns för åldern, så ett litet barn kan få svagdricka och rus. Dokumentet säger inget om barn och alkohol. Det går inte att mäta i byarna, eftersom svagdricka saknas. Orsak: src/sim/vatskor.ts:151 (drickHemma, grenen d.alkohol), src/sim/rus.ts:71 (hornKrok.f), src/sim/torst.ts:112. Lösning: Björn avgör två saker: om hornet gäller alla drycker med alkohol eller bara de med alkohol ≥ RUS.kanns (0,1), och om barn ska kunna få dryck med alkohol. Med gränsen RUS.kanns flyttas hornKrok.f och p.supit i drickAlkohol (rus.ts) innanför villkoret a >= RUS.kanns, som tanken redan har. Svagdrickan blir då en vanlig dryck mot törsten, utan horn och utan supande. För barnen skrivs Björns svar in i avsnittet Törst.

### Skeptikerns domar

- **Ingen hämtar vatten till bryggkaret**: håller=True, gaffatejp=False, balans=False, björn=False. Dokumentet (Bygga, odla och äta, Att fylla ett kärl, steg 12.1.37) säger att kärlet fylls "vad vattnet än ska till: den som inte kan gå, elden som ska släckas, fältet, hon, karet eller grytan". Koden fyller bara för örtköket. src/sim/torst.ts:263 villFylla frågar bara TILLVERKA_LIST (d.vatten && amountOf < tillverkVill ...), och kommentaren på rad 260 säger "örtköket behöver vatten". brygg.ts:62 (`if (d.vatten && !harReceptVatten(s)) continue;`) och brygg.ts:145 hoppar över satsen utan vatten, så bryggkarets behov syns aldrig för den som hämtar vatten. kanBaka (matlagning.ts:447) och farg.ts:102 har samma lucka. Min mätning: jag stegade by 4634 från den sparade byn vid dygn 35 i 5 dygn (5 år i spelet, 120 timmar i spelet; körningen tog 1 min datortid). Byn hade 1 kar och 2 som kunde vinet (en dog under tiden) och ingen som kunde ölet. Receptvatten fanns 18 av 120 timmar. Säckar fylldes 20 gånger, alla av örtkökets väg (räknaren 'sack fylld', torst.ts:314), och krukvatten dracks 13 gånger. brygt_* ökade med 0. Den sparade byns statistik hade inga brygt_-, jast_- eller tappat_-räknare alls. Det finns inget obyggt steg i Färdplanen om detta. Lösning: Bygg om villFylla i src/sim/torst.ts efter dokumentet, så att den frågar alla recept som tar receptvatten och inte bara TILLVERKA. Lägg till en exporterad krok i torst.ts: `receptVattenKrok = { vill: [] as ((s: State, p: Person) => boolean)[] }`. brygg.ts lägger dit `(s,p) => bryggVal utan harReceptVatten-villkoret ger act 'brygga' för en brygd med vatten`. Gör det genom att flytta villkoret på brygg.ts:62 till en parameter, `bryggVal(s, p, { utanVatten: true })`. matlagning.ts lägger dit kanBaka utan sista ledet `&& harReceptVatten(s)`, och farg.ts sitt villkor från rad 102 utan harReceptVatten. villFylla blir `!fylldSack(s) && enTillDar(...) && (TILLVERKA_LIST.some(...) || receptVattenKrok.vill.some(f => f(s, p)))`. Poängen ändras inte: vk = TORST.hamtaKok × kroppLust, alltså samma väg som örtköket redan har. Ingen ny regel för vinet. Texten i vattenVal ('till örtköket') blir 'till byns recept'. Scenario: ett kar, 10 bär, gott om mat, en som kan vinet och ingen vatten i byn. Inom några timmar i spelet fylls ett kärl och en sats vin läggs i karet.
- **Bryggningens poäng på Förbättra växer inte med bristen**: håller=True, gaffatejp=False, balans=False, björn=False. Koden: src/sim/val.ts:691, raden brygga, har `sc: VAL.forbBrygga * brus(c)`, med VAL.forbBrygga = 0,4 på val.ts:189. Poängen beror inte på hur mycket dryck som fattas. Dokumentet (Människan, Förråden) säger: "Mellan bufferten och taket fylls resursen på Förbättra, där behovet vägs med poäng mot de andra raderna och mot fritiden ... behovet sjunker ju närmare taket förrådet är." Dryckerna har förrådsmål (villHaAv). Bygga, odla och äta säger: "Karet brygger den dryck som byn har störst brist på mot sitt förrådsmål." bryggVal sorterar redan efter den bristen (brygg.ts:53–54), men raden i valet använder den inte. Dokumentet säger alltså vad som ska gälla, så det är inget beslut för Björn. Min mätning i by 4634 från dygn 35, i 5 dygn: bryggVal gav ett arbete åt någon som kan vinet i 17 timmar, nästan alla de timmar då receptvatten fanns, men ingen sats bryggdes (brygt_* = 0). Det stämmer med testarens mätning: brygga var bästa raden 3 av 46 gånger, mot forsok omkring 1,0. Lösning: Bygg om raden brygga i FORBATTRA (src/sim/val.ts:691) efter Förråden: `sc = VAL.forbBrygga × brist × brus(c)`. För act 'brygga' och 'malta' är brist = 1 − vatskaAv(s, b.v) / villHaAv(s, b.v), samma funktion som brygg.ts:53. Exportera den som `bryggBrist(s, v)` och låt bryggVal returnera den i b. För 'tappa' och 'branna' är brist = 1, eftersom satsen är klar och väntar. Prova sedan VAL.forbBrygga i fasens Balans och inte i ett vanligt steg, först när vattnet (fel 1) är rättat: `npm run jamfor -- 35 24 --svep val.forbBrygga=0.4/0.8/1.2`, mot gränsen att varje nytt system används i de flesta byarna. Själva talet är balans, men att poängen saknar bristen är ett fel i bygget.
- **Vin och öl dricks aldrig mot törsten, fast Törst säger det**: håller=True, gaffatejp=False, balans=False, björn=True. Människan, Törst: "Hemma dricker man hellre en dryck ur byns krukor när det finns någon: mjölk, saft, kokt vatten, te, vin eller öl." Bygga, odla och äta, Dryck: varje rad i VÄTSKOR har sitt eget "hur gärna den dricks mot törsten och på kvällen", och mjödet beskrivs bara med sitt kvällsvärde ("på kvällen lika eftertraktat som vinet"). Koden: src/sim/vatskor.ts, där vin, ol, cider och mjod har bara kvall och inget torst. te har slacker 0 och kommentaren "inte mot törsten". dryckFor (vatskor.ts, `if (t === undefined || !dryckKarl(s, k)) continue;`) hoppar därför över dem. De två avsnitten säger emot varandra: Törst räknar upp te, vin och öl, medan Dryck och koden låter dem vara kvällsdrycker eller drycker för den som fryser. Det går inte att mäta i byarna, eftersom inget vin eller öl har bryggts i någon testby (se fel 1). Lösning: Björn avgör om vin, öl och mjöd ska kunna släcka törsten hemma. Ja: lägg till balanstalen DRYCK.vinTorst och DRYCK.olTorst (till exempel 0,6, under vattnets 0,9) i src/sim/vatskor.ts. Sätt torst: DRYCK.vinTorst på vin och mjod och torst: DRYCK.olTorst på ol och cider i VATSKOR. Då väljer dryckFor dem efter värdet och smaken, och budet Inget rus gäller fortfarande. Nej: skriv om meningen i Törst så att den räknar upp det som har ett torst-värde (mjölk, saft, kokt vatten, krukvatten, buljong och svagdricka) och säger att vin, öl och mjöd dricks på kvällen och teet av den som fryser eller är sjuk.
