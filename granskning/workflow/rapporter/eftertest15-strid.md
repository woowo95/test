# Eftertest 15: strid (varld 784ab940)

## Sammanfattning

Stridstest 3 på grenen varld (784ab940). Det jämförs med stridstest 2 (feb4b3f, v539). Jag körde `npm run strid -- 16 35` (16 byar i 35 dygn, alltså 35 år i spelet och fem veckor i verkligheten; datorns tid var 61 min, med flock). Utskriften ligger i /home/user/test/granskning/workflow/rapporter/matt-784ab94-strid.txt.

Jag spelade också in sju rövaranfall i de sparade testbyarna, med samma byar, timmar och gängstorlekar som förra gången, och mätte dem med samma analys. Två byar fanns inte kvar: 4634-30 och 4634-35 saknas i facit-byar, så jag tog 4634-25 (2,5 h, 5 rövare) och 4634-40 (0,1 h, 3 rövare). Byarna stegades bara 0,1–3 h fram, som förra gången, för att siffrorna ska gå att jämföra. Allt i anfallen räknas alltså med den nya koden. Det som kommer från en äldre version är byns förråd, vapen, kläder och kroppar, och vem som var vakt när byn sparades.

Inspelningarna ligger i /home/user/test/granskning/workflow/insp/784ab94/. Inspelningsskriptet ligger i skript/sgin15.ts och analysen i skript/strid15-ana.py. Mina zz-filer under src/test är borttagna.

**Det som har blivit bättre:**
- Striderna är farliga. Bland rövarstridernas träffar var 13,2 % minst 0,2, mot 5,7 %. Utan skydd var det 17,2 % och med läderrustning eller pälsar 3,7 %.
- Det dör folk. I anfallen dog 3 bybor och 2 rövare, mot 0. 11 skadades svårt.
- Den blodtörstiga hugger den som ligger (15.1.67). Sterndis dog så.
- Rövaren plundrar på 4–55 s mot 210–1248 s.
- Kämparna rör sig mer: de står stilla 83–94 % av tiden mot 94–99 %.
- Inget gömmer sig längre där gänget plundrar.
- Rövarna har bågar och slungor.
- I 16 byar kom 2 gäng (förut 0 i 12 byar).

**Det som har blivit sämre eller inte verkar:**
- Striderna har blivit kortare. I arenan tar tre mot tre 144 s mot 242 s, och yxa mot yxa 107 s mot 198 s. I byarna tar vargstriderna 115 s mot 158 s, björnen 52 s mot 175 s och vildsvinet 117 s mot 232 s. Målet i 15.1.66, minst 4 minuter (en dag i spelet) för mittenstriden, nås inte i arenan.
- Stenarna (15.1.69) kommer aldrig till kämparna i byarna: 0 kastade stenar i fyra strider. Därför kastar hjälparna inte heller (15.1.70).
- 2 av 4 nattgäng sågs först efter att de anfallit, mot 0 av 4. Nattens enda vakt fryser och går in, och ingen tar över passet.
- Den som flytt kan gå tillbaka genom striden till sin vårdplats.

I 16 byar blev det ingen rövarstrid: båda gängen var så starka att byn gömde sig.

## Känslan

Nu känns striden farlig på riktigt. Folk blöder och faller vid olika mycket blod (0,48–0,75). Ibland dör någon, och en rövare kan gå fram och hugga den som ligger. Kämparna skjuts bakåt och flyttar sig, så det är inte längre stela led som står och byter skråmor. Rövarna tar det de vill ha och är borta på en halv minut, som Björn vill, och gänget med bågar och slungor känns som en annan sorts fiende.

Striderna har däremot blivit för korta på sina ställen. Ett anfall kan vara avgjort på två och en halv minut. Björnen är klar på under en minut, och tre mot tre i arenan på 144 s. Spelaren hinner knappt se vad som händer.

En del ser fortfarande konstigt ut. Byborna utan vapen slåss med bara händerna fast stenarna ligger i förrådet. Den som flytt går rakt tillbaka genom striden för att lägga om sitt sår. På natten finns ofta ingen vakt, eftersom den enda vakten fryser och sitter inne i huset, så gänget står plötsligt i byn.

På bild (1511-30, dag) ser man rövarnas rostorange namn med varningsmärket, blodstänk på snön runt klungan och en bybo som ligger en bit bort. Det är farligt och lätt att se vilken sida som är vilken. Kämparna står ändå i en klump på två–tre rutor, och namnen hamnar ovanpå varandra.

## Bättre eller sämre

Bättre:
- Träffar på minst 0,2: 13,2 % mot 5,7 %.
- Döda i anfallen: 3 bybor och 2 rövare mot 0.
- Blod vid fall: 0,48–0,75 mot 0,67–0,70. Det spretar mer, som det ska.
- Plundringen: 4–55 s mot 210–1248 s.
- Hela anfallet, från att gänget kom till att det var borta: 430–865 s mot 515–2500 s.
- Andel av tiden kämparna står stilla: 83–94 % mot 94–99 %.
- Längst stilla i ett svep: 100–210 s mot 216–566 s.
- Gömda inom 3 rutor från en plundrare: 1–7 s mot upp till 1248 s.
- Gäng på 35 dygn: 2 i 16 byar mot 0 i 12.
- Döda per vildsvinsstrid: 0,60 mot 0,55.
- Döda per vargstrid: 0,45 mot 0,16.
- Andel slag som gav mer än en skråma: vargar 5,0 % mot 2,0 %, björn 4,6 % mot 2,2 %, vildsvin 5,6 % mot 3,7 %.

Sämre:
- Stridernas längd. I arenan: tre mot tre 144 s mot 242 s, yxa mot yxa 107 s mot 198 s. I byarna (median): vargar 115 s mot 158 s, björnen 52 s mot 175 s, vildsvinet 117 s mot 232 s, brottningen 76 s mot 103 s.
- Nattgäng sedda före anfallet: 2 av 4 mot 4 av 4.
- Rövarnas träffar: 38 % mot 48 %.

Lika:
- Strider per anfall: 4 av 7 i båda testerna.
- Byborna träffar 47 % mot 40 %.
- Skadan per träff i medianen: 0,01 i båda.
- De som flydde med ordentligt sår: 6 av 7 mot 7 av 8.
- Slagsmål: median 16 s mot 15 s.
- Rövarstrider i `npm run strid`: 0 i båda.

## Siffrorna

**npm run strid -- 16 35** (784ab940): 16 av 16 byar, 15934 strider, datorns tid 3639 s.
- Brottning: 14451 strider, median 76 s, 10 % oavgjorda.
- Slagsmål: 1231, median 16 s.
- Vildsvin: 98 strider, median 117 s. Mer än en skråma 5,6 %, minst 0,2 utan skydd 13,7 %. 0,60 döda per strid, byns döda 10.
- Björnen: 51 strider, median 52 s. 4,6 %, utan skydd 10,7 %. 39 av 40 som flydde hade ett sår.
- Vargar: 42 strider, median 115 s. 5,0 %, utan skydd 11,1 %, 0,45 döda per strid.
- Rövarstrider 0. Gäng 2, båda från byar: 4 och 10 rövare med 10 svärd och 4 bågar, chansen som världen räknade med 73 % och 91 %. Båda vann utan strid. Rikaste tredjedelen 1 gäng ✗.
- Arenan: tre med spjut mot tre med yxa 144 s (104–204), yxa mot yxa 107 s, slagsmål 471 s, brottning 104 s, björnen mot en 86 s.

**Inspelningarna.** Tider i sekunder riktig tid från att gänget kom (1 s är ungefär 6 min i spelet). Sedd / rastplats / anfall / rövarstrid / plundring / borta.
- 1-30, natt, 4 rövare: 251,5 (efter anfallet) / 95 / 234 / 253–773 = 520 s / 778–782 / 865.
- 1-35, dag, 8 rövare: 73,5 / 95 / 302 / ingen strid / 323–345 / 445.
- 1-40, natt, 10 rövare: 80 / 110 / 250 / ingen strid / 277–310 / 430.
- 1511-25, natt, 6 rövare: 195 (efter anfallet) / 115 / 177 / 209,5–355 = 145,5 s / 202–209 / 460.
- 1511-30, dag, 2 rövare: 88 / 90 / 175 / 198–526,5 = 328,5 s / ingen plundring, rövarna flydde / 635.
- 4634-25, dag, 5 rövare: 170,5 / 140 / 319 / 101,5–486 = 384,5 s / 499–528 / 625.
- 4634-40, natt, 3 rövare: 308 / 105 / 381 / ingen strid / 446–501 / 585.

**Träffar och skador i rövarstriderna:**
- Rövarna träffade 251 av 666 (38 %), byborna 210 av 444 (47 %).
- Skada per träff: median 0,01, och 57 % av träffarna var under 0,02.
- Träffar på minst 0,2: 61 av 461 (13,2 %). Utan skydd 17,2 % (326 träffar), med kläder eller läderrustning 3,7 % (135 träffar). Ingen bar ringbrynja.

**Döda och skadade:**
- Döda bybor 3: Sterndis och Ingmund i striden, Halar av blodförlust efteråt. Döda rövare 2.
- Svårt skadade enligt byloggen: 3 + 2 + 1 + 5 = 11 (förra gången 13).
- Blod vid fall: 0,48, 0,56, 0,58, 0,59, 0,60, 0,62, 0,68, 0,69, 0,69, 0,70, 0,75.
- Flydde: 7, varav 6 med ett sår på minst 0,2 eller blod under 0,85.
- Träffar på någon som ligger: 12. Blodtörst på minst 0,35 hade 1 av 16 rövare och 7 av 19 bybor.
- Knuffar som trycker bakåt ('trycks'): 20–40 per strid.

**Rörelsen:** kämparna stod stilla 94 / 83 / 91 / 92 % av halvsekunderna. Längst stilla 210 / 100 / 188 / 148 s. Stridens största sida var i medianen 3,5 / 4,8 / 9,2 / 6,8 rutor.

**Stenar och hjälpare:** 0 kastade stenar. 1 hjälpare (Gua), som kom som närmast 1,94 rutor från en rövare och inte kastade något.

**Arenan med andra balanstal** (200 strider var, median för tre mot tre / yxa mot yxa, och döda vid yxa för att döda):
- Koden: 145 / 102 s, 14 döda.
- modSkada 2: 182 / 147 s, 55 döda.
- modSkada 1,5: 190 / 177–180 s, 116 döda.
- latthet 11: 173 / 140 s, 31 döda.

## Stegen

- **15.1.57** (ja): Ska synas: gängets läge blinkar inte till 'flyr' medan en rövare slåss. Mätningen: i 7 anfall fanns 0 bilder där f.gor var 'flyr' medan någon rövare hade handlingen 'sla'. Förra gången hände det i 1511-30 vid t=665,5. Någon rövare som flydde ut ur kartan medan en annan slogs fanns inte med i inspelningarna, så det särfallet prövades inte direkt.
- **15.1.58** (ja): Ska synas: ingen gömmer sig där gänget plundrar. Gömda inom 3 rutor från en rövare som tar: 1-35 Oveig 1 s; 1-40 Ranunn 2 s och Oveig 2 s; 4634-25 Madleif 5 s och Kolleif 7 s; 4634-40 Ufast 6 s och Edgaut 1 s. Förra gången satt Borkborg 1248 s och Ragny 408 s där.
- **15.1.59** (delvis): Ska synas: hjälparna står utanför striden. Bara en hjälpare fanns i alla anfall (Gua, 4634-25). Hon kom som närmast 1,94 rutor från en rövare (STRID.hjalpAvst är 4), fick en träff på 0,31 och flydde. Hon pendlade inte. Förra gången var det 0,8–1,6 rutor och 32 av 138 träffar på hjälpare. För få hjälpare för en säker slutsats.
- **15.1.60** (delvis): Ska synas: den som flytt vårdar sig längre från rövarna. Ulvlaug var 6,6 rutor bort, Halar 6,2, Osgerd 6,6, Gua 5,7 och Frörhild 6,2 (förra gången Halorm 0,72). Men Vileif (1511-30) flydde 6 rutor norrut. Vid t=341 valde han en vårdplats söderut och gick vid t=346 0,41 rutor förbi en rövare som slogs. Platsen väljs bara efter faran där, inte längs vägen dit.
- **15.1.61** (ej mätt): Ska synas: vakten står ute. I två nattanfall (1-30 och 1511-25) fanns ingen vakt alls. Den enda som valts som vakt (Igik, värme 0,29, respektive Sterndis, värme 0,05) värmde sig i 240+ s, se felet om vakten. I 1-40 (Yrdvi) och 4634-40 (Uan) fanns en vakt, och där sågs gänget före anfallet: 80 s mot 250 s och 308 s mot 381 s. Att vakten stod ute mättes inte (inget husfält i min inspelning).
- **15.1.62** (ej mätt): Blodets stänk spelades inte in den här gången. På skärmbilderna syns stänk åt olika håll runt kämparna och en mörk pöl där en föll, men det minsta stänket mättes inte.
- **15.1.63** (ej mätt): Ingen dörr höggs i de 7 anfallen, och i strid-körningen kom bara 2 gäng. Inget att mäta.
- **15.1.64** (delvis): Ska synas: rikedomen lockar gäng, minst hälften av byarna får ett. I npm run strid kom 2 gäng i 16 byar (förra gången 0 i 12): by 96029 (rikedom 173 per person, tredje rikast) och 56434 (125). Gränsen i B.71 ✗: rikaste tredjedelen hade 1 gäng, medianen 0.
- **15.1.65** (ja): Ska synas: rövaren tar sin börda på en gång och går. Plundringen räckte 4, 22, 33, 7, 29 och 55 s, och längst i 'ta' per rövare var 3–30 s. Förra gången 210–1248 s. 1-40: 10 rövare tog 59 saker på 33 s. Hela anfallet var 430–865 s, mot 515–2500 s.
- **15.1.66** (delvis): Ska synas: 10–15 % av träffarna utan skydd blir minst 0,2, högst 6 % med ringbrynja, och mittenstriden håller minst 4 min. I byarna utan skydd: vargar 11,1 %, björnen 10,7 %, vildsvinet 13,7 % ✓. I rövarstriderna 17,2 % utan skydd (över målet) och 3,7 % med läder eller pälsar. Ringbrynja fanns inte. Längden: rövarstriderna 145,5, 328,5, 384,5 och 520 s (en under 4 min), arenan tre mot tre 144 s (förra gången 242) ✗.
- **15.1.67** (ja): Ska synas: den blodtörstiga hugger den som ligger. 12 träffar på någon som låg. 1511-25: rövaren -57 (torst ≥ 0,35) högg Sterndis fyra gånger (0,26–0,46) efter att hon fallit vid t=212, och hon dog vid t=222. Ingmund dog likadant vid t=327. 1511-30: bybon 19 högg en fallen rövare (0,55 och 0,66), och rövaren dog. 3 döda bybor och 2 döda rövare, mot 0.
- **15.1.68** (ja): Ska synas: knuffen och det tunga slaget trycker tillbaka, och kämparna står mindre stilla. 'trycks' 20–40 gånger per rövarstrid, i npm run strid 17 per brottning. Stilla 83–94 % mot 94–99 %, längst stilla 100–210 s mot 216–566 s. Det vänder fram och tillbaka 1–16 gånger per strid.
- **15.1.69** (nej): Ska synas: den utan vapen kastar sten. 0 stenkast i 4 rövarstrider. 1511-25: Ulvlaug hade inget vapen och slogs med händerna i 70 s, fast det låg 2 stenar i förrådet. Hennes uppgift forsvarRovare hämtade aldrig något (items saknas) från t=198 till striden vid t=224. I 1-30 saknade Igik och Oveig vapen och 6 stenar fanns, men de gömde sig.
- **15.1.70** (nej): Ska synas: hjälparna kastar bakom raden. 0 kast av hjälpare. Den enda hjälparen (Gua) hade inget kastvapen, eftersom stenarna inte hämtas (15.1.69).
- **15.1.71** (ja): Ska synas: rövare med båge eller slunga. 1-30: båge 26 slag (6 kast). 4634-25: slunga 15 och båge 4 (5 kast). I npm run strid bar gängen 4 bågar på 14 rövare. 'vada' (en vän träffad av misstag) 3 gånger i 1-30, alltså friendly fire som avsett.
- **15.1.72** (ej mätt): Regeln för textvarianterna hör inte till striden och syns inte i byarna.
- **15.1.151** (ej mätt): Stridsvärdet syns bara genom 15.1.152 och 15.1.153, se dem.
- **15.1.152** (delvis): VÄRLDENS ANFALL: 2 gäng, chansen världen räknade med 73 % och 91 %, båda vann. Det stämmer men är för få för att ställa in BYANFALL.antalVikt. Båda vann utan strid: byarna (11 och 15 invånare) gömde sig för 4 och 10 rövare med svärd.
- **15.1.153** (ja): Gängen från rika byar var rustade: Lindholm med 3 svärd och 1 båge, Stenryd med 7 svärd och 3 bågar (rikedom 125 och 173 per person). Gängen utan by i inspelningarna bar läderrustning, och den tog 0 träffar på minst 0,2 av 60 träffar.

## Felen

### 1. Striderna har blivit för korta: modet faller för fort när fler slag går djupt (fel)
Sedan latthet sänktes från 15 till 8 (15.1.66) blir såren djupare, och modet sjunker med STRID.modSkada × det djupa såret. Därför flyr folk tidigare. Arenan, tre med spjut mot tre med yxa: 144 s (förra gången 242). Yxa mot yxa: 107 s (198). I byarna (median): björnen 52 s (175), vildsvinet 117 s (232), vargar 115 s (158). En rövarstrid (1511-25) var 145,5 s (2,4 min, ungefär 15 timmar i spelet). Målet i 15.1.66, minst 4 min (en dag i spelet), nås inte, och Björn vill att striderna inte ska vara för korta. Med modSkada 1,5 blev arenan 190 s och 177–180 s, och döda vid avsikten döda 116 i stället för 14. Med latthet 11 blev det 173 och 140 s, men andelen tunga träffar sjönk till 8,9–9,7 %.

Orsak: src/sim/strid.ts:124 (modSkada 3) och strid.ts:898 (modet faller med såret)

Lösning: Balanstal, högst tre försök: STRID.modSkada i src/sim/strid.ts sänks från 3 till 1,5. latthet behålls på 8, så att träffarna förblir tunga (11–13 % minst 0,2 i arenan). Mät med npm run strid. Målet är att arenan tre mot tre får en median på minst 240 s och att björnen, vildsvinet och vargarna i byarna har en median över 150 s, med andelen ordentliga sår bland dem som flyr (B.65) kvar på minst 4 av 5. Räcker 1,5 inte, pröva 1,2. Talet som blev skrivs i steget.

### 2. Stenarna hämtas aldrig när kämpen dras till striden före raden (fel)
I fyra rövarstrider kastades 0 stenar. 1511-25: Ulvlaug saknade vapen och hade forsvarRovare från t=198. Hennes uppgift hade inga items, de 2 stenarna låg kvar i förrådet, och hon slogs med händerna från t=224 tills hon flydde vid t=291,5. Stenarna hämtas bara i hamtaForst, som körs först när kämpen är framme (fasen go blir do). Rövarnas raden-logik flyttar varje slag tk.tx till platsen i raden eller till striden, och när striden börjar är det 'Går till striden'. Kämpen kommer alltså aldrig fram och hämtar aldrig. Om hämtningen ändå hade börjat, skulle rad 1047 skriva över tk.tx (stacken) med platsen i raden. Därför kastar hjälparna inte heller (15.1.70).

Orsak: src/sim/steg.ts:1155 (hamtaForst bara framme) och src/sim/rovare.ts:1047 (tk.tx skrivs över varje slag)

Lösning: Bygg om efter dokumentet för 15.1.69 (hämtningen hör till larmet, inte till ankomsten). (1) I rovarSkydd (rovare.ts, där forsvarRovare och hjalpaRovare väljs) och i varg.ts gomSig/forsvar anropas hämtningen direkt när uppgiften startas: hamtaForst(s, p, tk) körs när uppgiften sätts (fasen go), så att tk.site blir platsen i raden och tk.tx stacken med stenar. (2) I rad.forEach i rovare.ts (rad 1047) gäller: när tk.hamta finns och tk.site är satt flyttas tk.site till den nya platsen i stället för tk.tx, så att hämtningen inte avbryts. Undantaget är när en fiende är närmare än ROVARE.moter (då gäller striden). Inga balanstal. Scenario stenkast utökas: bybon utan vapen står 15 rutor från stenarna när larmet går, och gänget anfaller inom 30 s. Bybon ska kasta minst en sten.

### 3. Den som flytt går genom striden till sin vårdplats (fult)
1511-30: Vileif flydde norrut och var 'borta' 6,3 rutor från närmaste rövare vid t=340,5. sjalvPlats valde en plats söderut (121,8; 112,4), och vägen dit gick rakt genom striden. Vid t=346 passerade han 0,41 rutor från en rövare som slogs (gor 'sla'), och han var inom 2 rutor i cirka 4 s. sjalvPlats väger bara faran på platsen (hotKrok.plats), inte på vägen dit.

Orsak: src/sim/halsa.ts:853 (sjalvPlats)

Lösning: I sjalvPlats (halsa.ts) räknas varje plats som d = avståndet + LARMROLL.hotVikt × max(hotKrok.plats(s, p, at.x, at.y), hotKrok.vag(s, p, at.x, at.y)) i stället för bara hotKrok.plats. Faran på vägen och på platsen räknas alltså på samma ställe, och platsen där hen står (vägen 0) vinner när vägen bort går genom striden. Inga nya balanstal. Scenario flyktvard utökas: den som flytt med striden mellan sig och elden går inte närmare en rövare än STRID.hjalpAvst.

### 4. Nattens vakt fryser och går in, och ingen tar över passet (fel)
Utanför mina steg, men det ger nattanfallens upptäckt. I 1-30 var Igik den enda som valts som vakt den natten (värme 0,29). Hen värmde sig ('varma, Fryser') från t=0 till minst t=240 (ungefär ett dygn i spelet), och värmen steg bara till 0,34. I 1511-25 låg Sterndis (värme 0,05) inne 'Fryser farligt' hela tiden. Ingen annan valdes, eftersom vakterna väljs en gång per vaktdygn. Därför sågs nattgänget först efter anfallet: 1-30 sedd 251,5 s mot anfall 234 s, 1511-25 sedd 195 s mot anfall 177 s. Förra gången (feb4b3f) stod en vakt ute från t=0, och 4 av 4 nattgäng sågs före anfallet. Nu var det 2 av 4.

Orsak: src/sim/val.ts:1724–1741 (vaktVal väljer en gång per dygn) och src/sim/vakt.ts:98 (den som fryser lämnar passet, 15.1.42)

Lösning: I vaktVal (val.ts) väljs vakterna om under natten, inte bara när vaktdygnet byts. Räkna aktiva = antalet levande med guardDay === dagens som inte fryser (vaktKrok.fryser(s, q) är false). Är aktiva < n = clamp(round(vaktHot(s)), 1, ceil(vuxna/2)), välj så många till ur nyckel bland de lediga, med samma formel som i dag (mod + vaktLon + slump × vaktSlump), bland dem som inte redan har dagens guardDay. Den som går in för att värma sig behåller sin guardDay och tar passet igen när hen är varm. Inga nya balanstal. Scenario vaktvarm utökas: när vakten fryser och går in står en annan vuxen vakt inom 10 s riktig tid (en timme i spelet).


## Skeptikerns domar

- **Striderna har blivit för korta: modet faller för fort när fler slag går djupt**: håller=True, gaffatejp=False, balans=True, Björn=True. Egen arena (src/test/strid-arena.ts ARENOR 0–2, 100 strider var, med koden nu): tre spjut mot tre yxor har medianen 152 s (testaren 144, förra gången 242), yxa mot yxa 112 s (testaren 107, förra 198). Med latthet 15 blir det 266 och 191 s, så det är sänkningen av latthet till 8 (strid.ts:92) som gör såren djupare. Modet sjunker med modSkada × den del av såret som är djupare än en skråma (strid.ts:898, modSkada 3 på strid.ts:124). Mittenstriden når inte målet i 15.1.66, minst 4 min (en dag i spelet). MEN testarens lösning håller inte. modSkada 1,5 ger 203 s i trion och 187 s i duellen, och döda vid avsikten döda blir 60/200 i stället för 11/200. modSkada 1,2 ger 224 s, men bara 31 av 600 flyr (nu 254) och döda blir 84/200. Att bara sänka modSkada når alltså aldrig 240 s. Det tar i stället bort flykten (B.65) och gör duellerna till döden 5–8 gånger dödligare. latthet 11 med modSkada 2 ger 259 s och 194 s, 150 av 600 som flyr och döda 39/200, men enligt testarens mätning blir då bara 8,9–9,7 % av träffarna tunga, och målet i 15.1.66 är 10–15 %. Byarnas siffror (björnen 52 s mot 175, vildsvinet 117 mot 232, vargarna 115 mot 158) står i matt-784ab94-strid.txt och stämmer med testarens.
  Lösning: Ett balanstal för fasens Balans, inte att sänka modSkada ensamt. Pröva först tillsammans strid.latthet 8→11 och STRID.modSkada 3→2 i src/sim/strid.ts. Mät med npm run strid: arenan tre mot tre minst 240 s, andelen träffar på minst 0,2 utan skydd 10–15 %, döda vid 'yxa mot yxa, för att döda' högst ungefär 2 gånger dagens (≤ 25 av 200), och av dem som flyr ska minst 4 av 5 ha ett ordentligt sår (B.65). modSkada 1,5 eller 1,2 med latthet 8 ska inte användas: det tar bort flykten (31–81 av 600 flyr i stället för 254) och gör duellerna 5–8 gånger dödligare. Går målen inte ihop på tre försök (tunga träffar 10–15 % och strider på minst 4 min, med samma modfall per djupt sår), frågar chatten Björn vilket mål som väger tyngst.
- **Stenarna hämtas aldrig när kämpen dras till striden före raden**: håller=True, gaffatejp=False, balans=False, Björn=False. I en egen körning av stenBy (src/test/scenarier/fas15-7.ts:120, alla vapen borttagna, 40 stenar i förrådet, bybor och gänget utflyttade 15 rutor) fick bybo 1 och 2 tre stenar var med taVapen/taStenar inom räckhåll (vakt.ts:84). Bybo 3 och 4 började hämta (tk.hamta och tk.site satta i 1 slag), men fick 0 stenar, fast 34 stenar låg kvar. Hämtningen avbryts genast. rad.forEach i rovare.ts:1047 skriver tk.tx/tk.ty (och phase 'go') till platsen i raden eller i striden så fort målet ligger mer än 1,5 rutor bort. tk.site och tk.hamta ligger då kvar, så när kämpen kommer fram körs hamtat (steg.ts:1146) på platsen i raden i stället för vid stacken, och hämtningen räknas som gjord utan stenar. Hjälparnas loop strax efter (rovare.ts:1050–1056) skriver över tk.tx på samma sätt. hamtaForst körs bara när kämpen är framme (steg.ts:1155). Dokumentet (15.1.69) säger att stenarna tas ur förrådet när larmet går, så koden gör inte det dokumentet säger.
  Lösning: Bygg om efter dokumentet för 15.1.69, utan balanstal. (1) När forsvarRovare, hjalpaRovare eller forsvar sätts med ett larm (rovarSkydd i rovare.ts, forsvar och gomSig i varg.ts) anropas hamtaForst(s, p, tk) direkt efter taVapen. Saknas stenar inom räckhåll blir tk.site platsen i raden och tk.tx stacken. (2) I rad.forEach (rovare.ts:1047) och i hjälparnas loop (rovare.ts:1053–1055) gäller: när tk.hamta och tk.site finns sätts den nya platsen (at) i tk.site, och tk.tx/tk.ty, phase och path lämnas orörda. Fallet där en rövare är närmare än ROVARE.moter går som i dag direkt till slaSteg före det. Scenario stenkast utökas: en bybo utan vapen står 15 rutor från stenarna när larmet går, och gänget anfaller inom 30 s riktig tid (3 timmar i spelet). Alla bybor utan vapen ska bära minst en sten, och minst en sten ska kastas.
- **Den som flytt går genom striden till sin vårdplats**: håller=True, gaffatejp=False, balans=False, Björn=False. halsa.ts:859, sjalvPlats: d = avståndet + LARMROLL.hotVikt × hotKrok.plats(at). Bara faran på målet räknas, inte faran på vägen dit. Platsen söderut kan alltså ha låg fara på målet fast den raka vägen går förbi en rövare som slåss. Dokumentet (15.1.60) säger att faran mäts 'på samma sätt som för de gömda (15.1.58)'. De gömda vid elden väger vägen (varg.ts:325 gomdVidElden, hotKrok.vag), och vården av andra gör det också (halsa.ts:874 vagMedHot, roller.ts:20). sjalvPlats är den enda som bara ser målet. hotKrok.vag (rovare.ts:466) tar prover längs vägen, målet inräknat (i = n), men utan husets dämpning, och därför behövs max(). Jag har inte kört om fallet 1511-30. Domen bygger på koden och testarens spårning (0,41 rutor från en rövare som slog, vid t=346 s).
  Lösning: Rätta så att sjalvPlats (halsa.ts) mäter faran på samma sätt som för de gömda. Varje plats i platser får d = hypot(at − p) + LARMROLL.hotVikt × max(hotKrok.plats(s, p, at.x, at.y), hotKrok.vag(s, p, at.x, at.y)). Inga nya balanstal. farligPlats (rovare.ts:490) behålls som den är. Scenario flyktvard utökas: den som flytt med striden mellan sig och elden kommer på vägen till vårdplatsen aldrig närmare en rövare än STRID.hjalpAvst.
- **Nattens vakt fryser och går in, och ingen tar över passet**: håller=True, gaffatejp=False, balans=False, Björn=True. Egen körning, 12 riktiga minuter (tre dygn i spelet, hela tiden mörkt enligt lightLevel) från den sparade byn. 1-30: den enda vakten Igik höll inte vakt i ett enda av 360 slag om 2 s. Hen gömde sig för vargar, drack och sedan 'varma (Fryser)', och värmen stod still på 0,29–0,30. 1511-25: Sterndis (värme 0,06) låg 'Fryser farligt och går in i huset' alla 360 slag. vaktVal (val.ts:1724–1741) väljer bara när guardDay byts. Ingen väljs om när vakten lämnar passet för att hen fryser (vakt.ts:98, vaktKrok.fryser, 15.1.42), och valet utesluter inte den som redan fryser (adults filtreras bara med kanSlass, vilaHellre och ledig). Därför kunde Sterndis väljas med värmen 0,05. Vakterna i de sparade byarna valdes av den äldre versionen före sparningen (lastGuardDay och guardDay ligger i filen). Den nya koden bestämmer bara att den som fryser lämnar passet. Dokumentet säger att vakterna byts varje natt och att den som fryser värmer sig (15.1.42), men inget om att någon tar över under natten.
  Lösning: Förslag till Björn, och det byggs inte förrän han sagt ja. (a) I vaktVal (val.ts) får adults också villkoret !vaktKrok.fryser(s, q), så att den som redan fryser inte väljs. (b) vaktVal räknar varje gång det anropas under natten, inte bara när guardDay byts: aktiva = levande q med q.guardDay === guardDay && !vaktKrok.fryser(s, q). Är aktiva < n = clamp(round(vaktHot(s)), 1, ceil(adults.length/2)), väljs n − aktiva till ur nyckel (pot.mod + vaktLon + rnd × vaktSlump) bland de lediga som inte har dagens guardDay. Den som gick in för att värma sig behåller sin guardDay. Inga nya balanstal. Scenario vaktvarm utökas: när vakten fryser och går in står en annan vuxen vakt inom 10 s riktig tid (en timme i spelet). Undersök också för sig varför Igiks värme inte steg under 'varma' (0,29 till 0,30 på 12 riktiga minuter, tre dygn i spelet). Det är kylans system, inte vakten.

## Bilder
/home/user/test/granskning/workflow/rapporter/bilder-e15/strid-1511-30-1.png
/home/user/test/granskning/workflow/rapporter/bilder-e15/strid-1511-30-2.png