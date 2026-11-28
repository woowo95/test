# Eftertest 15: affar (varld 784ab940)

## Sammanfattning

Jag har mätt affären, silvret och företagen på varld 784ab940. Underlaget är tre sparade testbyar (1-40, 1511-45 och 4634-45), stegade 8 dygn framåt, alltså 8 år i spelet och drygt en vecka i verkligheten. Byarna sparades av en äldre version: företagen i 1511 och 4634 startade före rättningarna (d1,6 och d29,6) och har därför fyra verksamheter och nattlogipris 0,4. Dessutom körde jag 12 byar från grundandet (seedAv 0–11, samma byar som förra gången): sex i 20 dygn och sex i 35 dygn. Till sist gjorde jag en egen bokföring av silvret dygn för dygn i by 1001, en kontroll av marknaden i 1511 och en skärmbild.

Nästan allt är bättre än i fas 14:
- Företagen säljer. 4634 sålde 21 gånger på 8 dygn och 72272 44 gånger på 35 dygn. Resultatet är plus (+1,9 och +1,76) i stället för −3,24 överallt.
- Gästerna köper och betalar med varor.
- Företagen anställer: 1–10 personer i stället för 0.
- Ägaren fastnar inte längre vid varubordet.
- Gruvorna töms och läggs ut på nytt.
- Grannbyarna bryter silver och bär hem det.
- Silver når huvudbyn i 4 av 12 byar, och den som har silver betalar helst med det: 12 av 21 köp i 72272.

Tre fel kvarstår:
1. Marknaden ger aldrig ett enda byte: 10 marknader i 9 byar, 0 byten.
2. Silver försvinner ur världen när bybor flyttar. 44 av 300 silver (15 %) i by 1001 försvann när Ikel utvandrade.
3. Silvret når bara en del av världen. I 7 av 12 världar bröts inget silver alls på 20–35 dygn, och huvudbyn själv bryter aldrig.

Serveringen öppnar fortfarande aldrig. Inget av stegen 15.1.10–29 och 154–157 är bockat i Färdplanen, men alla har commits på grenen varld (t.ex. 7978df68, 6521bc5c, 39a70693, f4c2af52, 91a72b56 och 5f3011ae). Jag har därför prövat dem som byggda. Utskrifterna ligger i /home/user/test/granskning/workflow/rapporter/matt-e15-affar.txt och bilderna i /home/user/test/granskning/workflow/rapporter/bilder-e15/. Mina zz-skript är borttagna.

## Känslan

Nu känns affären som en plats där något händer. I Ralvunnstad (4634) står Madleif i kö vid disken medan Ashild betjänar. På varubordet ligger grillad fisk och rötter, och nedre raden visar "Väntar vid disken" och "Betjänar". Gäster från grannbyarna sover i nattlogin och betalar med det de har burit med sig. De går inte längre hem missnöjda. Silvret känns däremot slumpmässigt. I hälften av världarna finns det inte alls, och då är ordet "silver" i priserna bara en räkneenhet. I en annan by (72272) dyker silvret upp på några dygn och samlas nästan helt i huvudbyn. Marknaden ser levande ut, eftersom någon kallar till marknad och loggen säger det, men nästan ingen kommer och ingen byter. Det ser ut som en tom torgdag. Företagen startar nu sent (efter 16–26 dygn) och färre. Det känns rimligare än förra gången, då en affär öppnades i en by med fem personer, men en spelare kan vänta länge på det första företaget, och serveringen öppnar fortfarande aldrig.

## Bättre eller sämre

Bättre på nästan allt.
- Sålt vid disken: 0 i alla byar förut. Nu 21 köp på 8 dygn i 4634-45 (2,6 per dygn), 44 på 35 dygn i 72272 och 4 i 64353.
- Gästernas köp: 0 av 32 förut. Nu 5 av 23 i 4634 och 23 av 54 i 72272, betalda med varor.
- Resultat: −3,24 och −2,71 överallt förut. Nu +1,9 (4634) och +1,76 och +0,98 (72272); övriga −1,1 till −3,3.
- Anställningar åt företag: 0 förut, nu 4, 10 och 1.
- Ägaren som fastnade och ställde fram varor: 119 av 180 bilder förut. Nu fastnar ingen; 63 ställningar ger 16 köp.
- Bybor med silver: 0 i alla byar förut. Nu silver hos byborna i 4 av 12 byar (18–98 silver hos byborna; 242 i hela 72272).
- Grannbyarnas silver: 0 i 18 av 18 rader förut. Nu 1–7 rader med 22–300 silver i 7 av 14 världar.
- Första företaget: förut startade 9 av 12 byar inom 35 dygn, tidigast dygn 0,6 och i mitten 21,6. Nu startar 4 av 6 inom 35 dygn och 2 av 6 inom 20, tidigast dygn 16,6. Det är senare och färre, i linje med 15.1.12.
- Ägarbyten: räknas nu rätt (foretagSaltHelt), men i 1511 sker de fortfarande två gånger på 8 dygn utan att något sålts.
- Prisfaktorerna: 0,4–0,52 förut. Nu 0,4–1,15.
- Lika: servering öppen i 0 byar.
- Marknader: 8 av 12 byar förut, nu 9 av 12. Byten mättes inte förra gången; nu är de 0.

## Siffrorna

FACIT-BYAR STEGADE 8 DYGN
- 4634-45: 2,0 köp per dygn av bybor (16 köp i affären, alla med varor) och 0,63 per dygn av gäster (5 nätter). 23 gäster kom. koLamnat 4, koUtan 3, stalltFram 63. Timmar: stallaFram 12,8 h och betjana 0,5 h. 4 anställda åt företaget. Byns affär från d38,6 har fortfarande inget hus vid d53.
- 1511-45: 0 köp. 2 hela ägarbyten (foretagSaltHelt), 1 gäst och 1 marknad. Byns servering från d45,6 har inget hus vid d53.
- 1-40: inget företag på 8 dygn.

SILVER
- Ingen by och ingen rad har silver vid grundandet (5 världar prövade).
- Bruten mängd: 258 (1511) och 368 (4634) på 8 dygn, 300 i 1001 (gruvan tömdes dygn 13) och 300 i 48515, 72272 och 40596. 134 i 24758.
- I 7 av 12 världar sedan grundandet bröts inget (8920, 16839, 32677, 56434, 64353, 80191, 88110). Huvudbyns egen hämtning är 0 i alla.
- Silver hos byborna: 1001 31 (d20), 24758 44 (d20), 40596 18 (d20), 72272 98 (d35; 242 i hela byn och 22 kvar i raderna).
- 48515: 300 silver ligger orört i 5 rader från dygn 20 till 35 och når aldrig byn.
- Bokföring 1001: bruten mängd = rader + färder + byn exakt till dygn 16,41, då 44 försvann vid utvandringen.

FÖRETAG FRÅN GRUNDANDET
- Starter: 32677 d19,6, 40596 d18,6 och 19,6, 56434 d20,6, 21,6 och 32,6, 64353 d16,6 och 25,6, 72272 d19,6 och 26,6, 88110 d26,6.
- Ingen start i 1001, 8920, 16839, 24758 (till d20) eller i 48515 och 80191 (till d35).
- Öppna verksamheter: servering 0 av 7 som har den.

ÖVRIGT
- Marknader: 10 i 9 byar, marknadByte 0 och marknadBesok 0. I 1511 var som mest 1 person på plats samtidigt. Paren i en kopia: 304 inget byte och 2 gåvor.
- Löner: lonAvrundad 4–16 per by. lonStruket 6 i 4634 och 32677, 2 i 72272, annars 0.
- kopMissat 0 överallt (förut 18–43).

## Stegen

- **15.1.10** (ja): Tom gruva försvinner och en ny läggs ut: 4634 gruva 1029 → ny 1184 (tomma 1), 1001 1303 tömd dygn 13 → ny 1350, 48515 1264 → 1313, 72272 632 → 651. Inte bockad i Färdplanen; commit 7978df68.
- **15.1.11** (ja): Gästerna betalar med varor: 5 av 23 gäster köpte nattlogi i 4634 och 23 av 54 i 72272, alla med 0 silver. Förut köpte 0 av 32. Ingen gäst hade silver med sig (0 av 31 köp), inte heller i 72272 där raderna hade silver.
- **15.1.12** (ja): Ingen start i små byar tidigt: första start dygn 16,6–26,6 i stället för 0,6–1,6, i byar med 9–12 invånare. 1-40 (7 invånare) startade inget på 8 dygn.
- **15.1.13** (delvis): Nattlogi startas och säljer (72272: 16 nätter, 4634: 5). Två affärer med olika varor i samma by såg jag bara i 64353 (arter mot grillkött), och där sålde båda nästan inget (1 köp). Konkurrensen per vara har jag inte prövat.
- **15.1.14** (ja): stalltFram 63 i 4634 och 62 i 72272. Ingen ägare står fast: stallaFram 1,2–12,8 h per by mot förra 2 h för en enda person utan resultat.
- **15.1.15** (delvis): Huset rymmer disk och fler stationer: affär och nattlogi är öppna samtidigt i 4634, 64353, 88110 och 72272. Men servering är öppen i 0 av 7 företag som har den (64353, 88110, 72272, 56434, 1511), som förut.
- **15.1.16** (ja): Varje klart företagshus har 1 disk i rummet, utom 56434 #3 (startat d32,6, disk 0 vid d35). Inga diskar utanför.
- **15.1.17** (ja): 72272: 12 silverköp kostade 20 silver, alltså ungefär 1,7 per köp, vilket stämmer med prisfaktorerna 0,5–1,15 och golvet 1. Prisfaktorerna ligger på 0,4–1,15 och inte längre vid golvet 0,4.
- **15.1.18** (ja): Byns företag (ag 0) i 4634 och 72272 säljer affärsvaror och nätter: 72272 26 affärsköp, 2 stall och 16 nätter. Ingen "maten kom aldrig fram" mätt.
- **15.1.19** (ej mätt): Köp hos grannar (kopGranne) 3–31 per by; valet köpa mot samla har jag inte mätt.
- **15.1.20** (ja): kopMissat 0 i alla 15 körningar mot 18–43 förut, kopGranne 3–31.
- **15.1.21** (delvis): 1511-45: hela företaget såldes 2 gånger på 8 dygn utan ett enda köp vid disken (ägare 12 → 6 → 22). 64353 hade 2 ägarbyten. Lärdomen glöms med STANG.lart 0,1 per dygn, så efter 5 dygns prövotid återstår bara 41 % av lärdomen.
- **15.1.22** (nej): 10 marknader i 9 byar, marknadByte 0 och marknadBesok 0 i alla. I 1511 var som mest 1 person på plats samtidigt (snitt 0,23), och alla par i en kopia gav 304 inget byte och 2 gåvor.
- **15.1.23** (ej mätt): Färdigheten har inte mätts i byarna.
- **15.1.24** (ja): Disken byggs i alla klara företagshus (7 av 8), före varubordet.
- **15.1.25** (delvis): Byten med handlaren (handelByten) 3–23 också i byar utan silver: 16839 3 och 80191 20. Vem som betalade med varor har jag inte skilt ut.
- **15.1.26** (ej mätt): Ingen lösen (fange_losen 0) i någon körning.
- **15.1.27** (ja): Anställda åt företag: 4634 4, 72272 10 och 64353 1, mot 0 förut, och utan silver hos ägaren.
- **15.1.28** (delvis): Där en rad känner en gruva bryts den (radgruva_ut 8–17, 134–368 silver), och silvret kommer hem till raderna. Men i 7 av 12 världar bröts inget silver på 20–35 dygn, och huvudbyn hämtar aldrig själv (silver hämtat 0).
- **15.1.29** (ja): 72272: 12 av 21 köp av bybor betalades med silver (20 silver). I byar utan silver betalas allt med varor.
- **15.1.154** (ej mätt): Ingen by fick en andra disk. Som mest lämnade 13 kön på 35 dygn (72272), alltså ingen lång kö att pröva mot.
- **15.1.155** (ej mätt): Varubordet i 64353 har 6 olika varor. Inget företag hade fler än 3 varubord att pröva, och ingen rik gäst köpte flera gånger.
- **15.1.156** (delvis): Marknader hålls i byar med 4–12 invånare (9 av 12 byar), men utan något byte (se 15.1.22).
- **15.1.157** (ja): lonAvrundad 4–16 per by och lonBetald lika många. lonStruket 0 i de flesta byar, men 6 i 4634 och 32677.

## Felen

### 1. Marknaden ger inga byten (fel)
Byar kallar till marknad (10 marknader i 9 av 12 byar), men marknadByte är 0 och marknadBesok 0 i alla. I 1511-45 (dygn 49,17) gav handelslust 5 personer lust, mest för Sigborgs flintspjut, båge och slunga. I en kopia av byn blev alla par 304 'inget byte' och 2 gåvor, och som mest 1 person stod på marknaden samtidigt. Lusten räknar bara att någon saknar något som en annan har över, inte att den som saknar har något att betala med. Därför kallas marknaden för byten som inte kan bli av.

Orsak: src/sim/marknad.ts:30-40 (handelslust) mot marknad.ts:73 (bytenMellan ger aldrig 'byte')

Lösning: I handelslust (marknad.ts) räknas paret p–g bara med den del p kan betala: v = slagVarde(k) × (DELA.saknar − DELA.over) × min(1, betalVarde(s, p) / slagVarde(k)), där betalVarde kommer från behov.ts:768 och räknas på det p har över för g (payable(s, p, []) värderat efter g:s behovAv). Den som inget har att byta med ger då ingen lust, och marknadDygn kallar bara när summan av det som kan bytas når MARKNAD.minst × vuxna. Scenariot marknadvinst prövar också att en by där den som saknar inget har över inte håller marknad.

### 2. Silvret försvinner när bybor flyttar ut (fel)
Bokföringen i by 1001: bruten mängd = rader + färder + byn + gäster + handlare stämmer exakt (300) fram till dygn 16,41. Då utvandrade Ulhild och Ikel med fyra barn för att grunda en egen boplats (utvandrade +6), och byns silver föll från 53 till 9. De 44 silvren kom aldrig fram i någon rad eller färd, och världen hade 256 i stället för 300 resten av körningen (15 % borta). leave() packar det de bär med packUp, som tar bort sakerna ur byn, men radKrok.utflytt/skickaFlytt skickar bara antalet personer. flyttaUt i humor.ts skriver bara text (flyttRad), så där försvinner både folk och silver.

Orsak: src/sim/liv.ts:476-481 (leave, sedan radKrok.utflytt med bara n), src/sim/byflytt.ts:247 (skickaFlytt(s, vl, h.nr, val.r.nr, n, …)), src/sim/arv.ts:100 (packUp tar bort sakerna), src/sim/humor.ts:243-246 (flyttaUt utan radKrok.utflytt)

Lösning: packUp (arv.ts) returnerar det den packat, en Record<sak, antal>, och leave samlar det för alla i med. radKrok.utflytt får det som o.bar. skickaFlytt lägger silvret i den nya RadFard som f.silver och varorna som f.hem. När färden kommer fram läggs silvret i r.tal.silver och varorna i radens förråd (radTar), på samma sätt som KOHANDELSER.fardHem gör för andra färder. Samma väg gäller nyttLager och utbrytning (det bars läggs i den nya radens tal). flyttaUt (humor.ts) anropar radKrok.utflytt som emigrate gör. Finns inget mål (byflytt.ts: if (!sum) return) läggs det packade tillbaka i byn med put(s, k, n) i stället för att försvinna. Scenario: utflyttsilver (en bybo med 40 silver flyttar, och summan av silver i världen är densamma före och efter).

### 3. Silvret når bara världar där en gruva ligger nära en by (fel)
I 7 av 12 världar sedan grundandet (8920, 16839, 32677, 56434, 64353, 80191, 88110) bröts inget silver alls på 20–35 dygn, gruvorna står kvar med 300+300 och alla rader och bybor har 0. En rad känner en gruva bara om den ligger inom ORT.narDygn (1 dygn) från raden eller från en granne (ett led rykte). Gruvorna läggs på berg efter världens hash, oberoende av var byarna ligger. Huvudbyn bryter aldrig själv (silver hämtat 0 i alla körningar). Björns mål att silvret ska komma ur gruvorna och spridas uppfylls därför bara i hälften av världarna.

Orsak: src/sim/ort.ts:354-368 (radKanner: bara egna närområdet och grannarnas, ett led), src/sim/byhandling.ts:225 (kandaGruvor) och src/sim/gruva.ts:38-48 (laggGruvor oberoende av byarna)

Lösning: Ryktet om en gruva sprids med handeln: när en RadFard från rad A kommer fram till rad B (KOHANDELSER.fardFram i byhandling.ts) lägger B till de silvergruvor A känner (radKanner(vl, A, q.nr) !== undefined) i B:s r.besokt som rykte, nytt fält r.rykten: number[]. radKanner returnerar O_RYKTE för q.nr i r.rykten. Ryktet bleknar med tiden: varje dygn tas en gruva bort ur r.rykten med chansen BYHANDLING.ryktesGlom × dygn (nytt balanstal 0,05 per dygn), räknat per tid. Gruvfärden väger ryktet med SILVER.rykte (0,5) som huvudbyn gör. Huvudbyn får samma rykte genom handlarna (handlarens hemrads kända gruvor läggs i huvudbyns kända platser när hen går in). Kontroll: andelen världar med bruten mängd > 0 efter 20 dygn, i dag 5 av 12.

### 4. Ett företag utan försäljning säljs om och om igen (fult)
1511-45: företaget, som inte sålt något på 45 dygn, köptes 2 gånger på 8 dygn (ägare 12 → 6 → 22). 64353 hade 2 hela ägarbyten och 56434 1. Lärdomen lar() sätter s.foretagLart till 0 när inget sålts, men den glöms med STANG.lart = 0,1 per dygn. Efter prövotiden STANG.prova (5 dygn) är 41 % av den glömd, och nästa köpare räknar med nästan hela efterfrågan igen.

Orsak: src/sim/stangning.ts:25 (STANG.lart 0,1) och stangning.ts:98 (glömskan per dygn i dygnet-raden)

Lösning: Balanstalet STANG.lart från 0,1 till 0,02 per dygn. Då är halveringstiden ungefär 35 dygn i stället för 7 (35 år i spelet, fem veckor i verkligheten), så att en lärdom om ett företag utan kunder håller över flera prövotider. Mät med foretagSaltHelt per dygn i 1511-45, i dag 0,25.

### 5. Serveringen öppnar aldrig (fult)
I 7 företag som har servering (64353, 88110, 72272, 56434, 1511 och två till) är serveringen aldrig öppen; oppna() ger bara affär, nattlogi och stall. Huset rymmer nu disk och flera stationer (15.1.15), men rummet får aldrig rumstypen matsal. Det är samma utfall som i fas 14 (0 av 22).

Orsak: src/sim/foretag.ts:269-272 (oppna kräver rumTaggar matsal i företagets rum) och foretag.ts:115 (foretagPlats räknar bordet men inte att rummet är ett enda rum med bädd och disk)

Lösning: Orsaken till att bordet inte gör rummet till matsal har jag inte följt hela vägen. Lösningen pekar därför på systemet: foretagPlats och byggplanen för näringshuset delar huset i ett rum per rumstyp som verksamheterna kräver (rumAv(v), t.ex. matsal och sovrum), med en innervägg och en öppning (ritningen i byggplan.ts), i stället för ett enda rum där bädden gör rummet till sovrum. Scenariot foretagshus prövar att serveringen står i oppna() när bord och disk finns.


## Skeptikerns domar

- **Marknaden ger inga byten**: håller=False, gaffatejp=False, balans=False, Björn=False. Symptomet stämmer, men orsaken som anges stämmer inte. Egen mätning på 1511-45, stegad 6 dygn (6 år i spelet, knappt en vecka i verkligheten; körtiden 8 min är datorns tid): 6 marknader, 1 marknadByte och 1 marknadBesok. Som mest 1 person på platsen samtidigt, i snitt 0,23. När marknaden kallades var lusten {26:19,1, 5:6,4, 11:6,4, 22:6,4, 20:0,03}. Den största lusten kommer från folk som kan betala: Sigborg saknar ett flintspjut (grundvärde 8,5) och har betalVarde 180 (rötter 96, ved 58, ärter 22 …), och Halar den yngre har 61. Bara de små raderna kommer från dem som inte kan betala, till exempel Torgaut den andre och Gumund med balte_rep (3,5) och betalVarde 0. I en kopia av byn gav alla par bytenMellan: 145 inget byte, 6 gåvor och 2 byten. bytenMellan kan alltså ge 'byte' (behov.ts:665-680, tingFran:685), tvärtemot påståendet om marknad.ts:73. Den verkliga orsaken är att folk inte möts. marknadByt byter bara med dem som står på platsen (marknad.ts:71, paMarknaden). Ett besök är MARKNAD.besok = 15 minuter i spelet av marknadens 5 timmar i spelet (marknad.ts:18-19). marknadKlar sätter m.lust[p.id] = 0 efter besöket, också när inget byte blev av (marknad.ts:85). Den som kommer först och står ensam tappar därför sin lust och kommer inte tillbaka. Motparten (Yborg, som har flintspjutet över) får bara v/2/andra i lust och går sällan dit.
  Lösning: Ändra inte handelslust: den som saknar kan i regel betala. Rätta mötet i marknad.ts. (1) marknadKlar: lusten minskar bara med det som faktiskt byttes, i stället för att nollas. Regeln blir m.lust[p.id] = max(0, m.lust[p.id] × (1 − gjorda/MARKNAD.byten)), där gjorda = t.prog. Den som inte fått byta något har då kvar sin lust och kan komma tillbaka medan marknaden är öppen. (2) Balanstalet MARKNAD.besok höjs från 15 till 60 minuter i spelet, så att besöken hinner överlappa under marknadens 5 timmar. Det prövas i fasens Balans med jamfor --svep marknad.besok=15/30/60/120. Mät marknadByte per marknad och hur många som står på platsen samtidigt (i dag högst 1). Lägg till ett scenario, marknadmote: två bybor kommer till marknaden med 1 timmes mellanrum i spelet, och den ena saknar det den andra har över. De byter, och den som kom först har lusten kvar tills den andra är där.
- **Silvret försvinner när bybor flyttar ut**: håller=True, gaffatejp=False, balans=False, Björn=False. Koden visar felet. leave (liv.ts:453-454) anropar packUp för var och en, och packUp tar bort sakerna ur byn med carryOff och s.ting.filter (arv.ts:98-115) utan att returnera något. Sedan skickar emigrate bara antalet personer: radKrok.utflytt(s, med.length, { delar, mat, med }) (liv.ts:481). radKrok.utflytt slutar i skickaFlytt(s, vl, h.nr, val.r.nr, n, …) (byflytt.ts:247), som skapar en RadFard med n: 0 och flytt: n och inget silver (byhandling.ts:481-482). När det inte finns något mål (byflytt.ts:241, if (!sum) return) försvinner allt. flyttaUt (humor.ts:236-247) anropar leave men aldrig radKrok.utflytt. Testarens bokföring i by 1001 bekräftar det (matt-e15-affar.txt:477-487): världens summa var 300 till dygn 16, och vid dygn 16,41 föll den till 256 när Ulhild, Ikel och fyra barn utvandrade (utvandrade +6, Ikel bar 44 silver). Summan stod kvar på 256 resten av körningen. Allt silver ska komma ur gruvorna och bara byta ägare, så det är ett fel i bygget.
  Lösning: Lösningen är rätt och följer silvrets väg. packUp (arv.ts) returnerar Record<sak, antal> med det den packat. leave (liv.ts) summerar det för alla som flyttar och returnerar summan. emigrate och flyttaUt skickar summan som o.bar i radKrok.utflytt. flyttaUt anropar radKrok.utflytt(s, 1 + barn.length, { med: [p, ...barn], bar }) som emigrate gör. skickaFlytt (byhandling.ts) får en parameter bar och sätter f.silver = bar.silver och f.hem = resten. När flyttfärden kommer fram läggs silvret i r.tal.silver och varorna i radens förråd med radTar, samma väg som KOHANDELSER.fardHem. Samma sak gäller nyttLager och utbrytning (det som bärs läggs i den nya radens tal). Där det inte finns något mål (byflytt.ts:241) läggs det packade tillbaka i byn med put(s, k, n). Scenario utflyttsilver: summan av silver i världen (rader, färder, byn, gäster och handlare) är densamma före och efter att en bybo med 40 silver flyttat, både med och utan mål.
- **Silvret når bara världar där en gruva ligger nära en by**: håller=True, gaffatejp=False, balans=False, Björn=True. Mätningen stämmer: i 7 av 12 världar står gruvorna kvar med 300+300 och 0 tomma efter 20–35 dygn (20–35 år i spelet) (matt-e15-affar.txt, g-1, g-2, g-4, h-7, h-8, h-10, h-11). Men koden gör det som steg 15.1.28 säger: raden känner gruvan genom radKanner, med närområdets regel (ORT.narDygn), och en plats som en granne känner så är ett rykte (ort.ts:354-368, byhandling.ts:225). Gruvorna läggs efter hashen på berg (gruva.ts:38-48). Det är alltså inget fel i bygget. Utfallet kommer ur hur långt kunskapen om en plats når. Att ryktet om en gruva sprids med handeln är ett nytt system som designdokumentet inte beskriver.
  Lösning: Inget ska rättas som fel. Frågan till Björn är om ryktet om en gruva ska spridas med handelsfärderna. Säger han ja, gäller förslaget: när en RadFard från A kommer fram till B (KOHANDELSER.fardFram) lägger B till de silvergruvor A känner (radKanner(vl, A, q.nr) !== undefined) i r.rykten: number[], och radKanner ger O_RYKTE för dem. Varje gruva glöms med chansen 1 − exp(−BYHANDLING.ryktesGlom × dygn), där ryktesGlom är ett nytt balanstal på 0,05 per dygn, räknat ur tiden sedan sist. Handlaren för sin hembys kända gruvor till huvudbyn. Ett enklare alternativ, som är ett balanstal i fasens Balans: ORT.narDygn från 1 till 2 för en plats utan folk. Mät i båda fallen andelen världar där något silver brutits efter 20 dygn (20 år i spelet), i dag 5 av 12.
- **Ett företag utan försäljning säljs om och om igen**: håller=True, gaffatejp=False, balans=True, Björn=False. Koden visar mekanismen. lar sätter s.foretagLart[v] = fore × salt × FORETAG.minne / e (stangning.ts:58-66), som blir 0 när f.salt är tomt. Varje dygn dras värdet tillbaka mot 1 med lart += (1 − lart) × STANG.lart, där STANG.lart = 0,1 (stangning.ts:25 och 88). efterfragan multiplicerar perVara med lart (foretag.ts:154-155). Efter prövotiden, STANG.prova = 5 dygn (5 år i spelet), har lärdomen gått tillbaka till 1 − 0,9^5 = 0,41, och efter vänte­tiden till 8 dygn till 0,57. Nästa köpare räknar alltså med 41–57 % av den tänkta efterfrågan. Testarens siffror för 1511-45: ägare 12 → 6 → 22 på 8 dygn, foretagSaltHelt 2 och sålt {}. Halveringstiden med 0,02 per dygn är ln 0,5 / ln 0,98 = 34 dygn (34 år i spelet, knappt fem veckor i verkligheten), som testaren säger. Det är ett balanstal. Det är också ett värde som återgår till ett grundvärde (varningsflaggan för det som drar mot mitten). Köparen bortser dessutom från företagets egen försäljning.
  Lösning: Ändringen av STANG.lart från 0,1 till 0,02 per dygn är ett balanstal och prövas i fasens Balans (jamfor --satt stangning.lart=0.02), med foretagSaltHelt per dygn som mått (i dag 0,25 i 1511-45). Själva systemet byggs så här: foretagHogst (stangning.ts) räknar efterfrågan för det företag som är till salu ur dess egen försäljning, f.salt per verksamhet, i stället för ur den tänkta efterfrågan. Där f.salt finns och företaget varit öppet längre än STANG.prova blir det startPoang med perVara skalat med min(1, f.salt[v] × FORETAG.minne / e). Köparen ser då vad just det här företaget sålt, och en stark glömska behövs inte.
- **Serveringen öppnar aldrig**: håller=True, gaffatejp=False, balans=False, Björn=False. Symptomet stämmer: serveringen finns aldrig i oppna() i någon mätt by (matt-e15-affar.txt). Men orsaken som anges är fel. Rumstypen matsal kräver bara i.bord >= 1 (rum.ts:56), och rumTaggar ger alla typer som en mängd (rum.ts:169), så en bädd hindrar inte matsalen. Egen mätning i 1511-45 över 2 dygn (2 år i spelet): företag #1 [affar, nattlogi, stall, servering] har ett hus på 5×5 och ett rum på 9 rutor med disk och halmbädd (efter ett dygn bara disken). foretagPlats kräver 21 rutor. Huset byggs aldrig ut, och inget bord står i rummet. Byn har 3 bord, 7 kan bygga bord, och bordBrist är 0,06–0,24. En orsak syns i foretagKrok.akut (foretag.ts:252-260). Den returnerar först det första företaget som saknar hus (find, rad 253), här #2 [servering] som inte har något hus från dygn 45,6. Då nås aldrig utbyggnaden av #1 (rad 255-258). Huset i 1511-45 byggdes på dygn 1,6, före 15.1.15 (äldre version). Jag har inte följt utbyggnaden i en by som grundats med den nya koden.
  Lösning: Bygg inte om huset till ett rum per rumstyp. Rätta foretagKrok.akut i foretag.ts så att alla företag vägs, i stället för att det första som saknar hus vinner. Byt find mot en loop över foretagOf(s) som räknar plats = (q.hus === undefined ? foretagPlats(q.verk) : foretagPlats(q.verk) − foretagGolv(s, q)) för varje företag med foretagare och plats > 0. Returnera det med störst plats, eller låt Akut bära en lista så att byggplanen tar dem i tur och ordning. Kontrollera sedan i byggplan.ts att ett Akut med hus leder till en utbyggnad av just det huset, så att bordet får plats och bordStallen ger rummet. Scenariot foretagshus prövar att ett företag vars hus är för litet byggs ut medan ett annat företag saknar hus, och att servering står i oppna() när bord och disk finns. Mät oppna() i 1511-45 och i en by som grundats med den nya koden.

## Bilder
/home/user/test/granskning/workflow/rapporter/bilder-e15/affar-4634.png
/home/user/test/granskning/workflow/rapporter/bilder-e15/affar-4634-nara.png