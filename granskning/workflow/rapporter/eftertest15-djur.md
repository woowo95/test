# Eftertest 15: djuren och boskapen (varld 784ab940)

Del av eftertestet efter steg 15.1. Förra testet: `djurtest-7488f1f.md` och `djurtest-7488f1f-underlag.md` (varld 7488f1f3, v542).

Inspelningar med samma skript som förra gången (`djurin.ts`, utökat med rådjur, vildsvin, fåglar, björnar, hararnas grupper n/n0, tamdjurens kön och ägare, krubbor och rikedomen där fiskarna står): `insp/e15-djur/1511-10_25d.json.gz` och `insp/e15-djur/4634-10_35d.json.gz`. **4634-15 finns inte bland de sparade byarna i 784ab940**, så by 4634 spelades in från 4634-10 i 35 dygn (35 år i spelet, fem veckor i verkligheten) i stället för från 4634-15 i 30 dygn; båda slutar vid dygn 45. 1511 är som förra gången: 1511-10 i 25 dygn (25 år i spelet, drygt 3,5 veckor i verkligheten).

De sparade byarna sparades av 572aefc6, före alla stegen 15.1.129–170. Inspelningarna stegar dem med den nya koden från början, så allt som byggs, köps och föds i inspelningarna kommer från den nya koden. Det som kommer från före rättningen: djuren och hagen som redan fanns vid start (1511-10: ett får, en get och en oxe, ingen hage; 4634-10: inga djur, ingen hage), och **grannätet**, som inte räknas om i en sparad värld (fel 6).

Skript: `skript/e15djur/` (zz_djur.ts inspelningen, ana.py sammanställningen, zz_hage.ts hagarna timme för timme, zz_varg.ts vargförsöket, zz_fisk.ts fisket, zz_hare.ts hararna och viltlagret, zz_fodd.ts födslarna, zz_stat.ts värden och grannätet, zz_ny.ts grannätet i en ny värld, zz_bild.ts skärmbilden). Utskriften av zz_hage.ts: `rapporter/e15tmp/djur-hage4634.txt`.

## Sammanfattning

Mycket har blivit bättre sedan förra testet. Ett fällt rådjur är nu värt 19 och ett vildsvin 31 (förra gången 1,35 för allt vilt), rådjuren blir färre där byn jagar (1511: medianen 6 i början och 2 i slutet efter 13 fällda), vargbetten infekteras som andra sår (6 av 137 bett mot 60 % förut), vargarna stjäl efter vikt (24 kg på 6 stölder), krubborna står i fähus (2 och 1 i stället för 54 och 14), fåren klipps (7 och 6 gånger mot 0), bybor äger egna djur (upp till 4 samtidigt mot 0) och djurskötseln övas (högst 1,17 mot 0,28). I ett eget försök tar en hungrig vargflock ett får som står ute i 9 av 24 försök (0 förut).

Men boskapen fungerar fortfarande inte som en flock. Inga ungar föds i någon av byarna. Djuren föder bara på våren, en riktig vecka av fyra, och ett köpt djur slaktas som gammalt efter 7–10 dygn, alltså före nästa vår. Varje art köps en gång, och i by 4634 ägs varje djur av en egen person och är ensamt av sin art. Hagen som räknar vattnet (15.1.144) har gett ett nytt, allvarligt fel: när vattnet i hon tar slut räknas hagen som nedbetad, en ny torr hage märks ut, djuren får inte flytta dit eftersom den saknar vatten, och så om igen. By 4634 fick 17 hagar på fyra dygn, fyra av sex djur dog av törst och byn hade inga djur alls från dygn 19 till 45. Ingen kunde fylla vattenhoarna: byn hade sålt sina krukor till handlaren innan den fick djur. Hararna blir fortfarande aldrig färre (ingen grupp hade färre harar än när den kom, i någon av 8640 bilder), fiskarna byter aldrig plats (fiskeByter 0; skeptikern fann att reservvägen i platsFor väljer den närmaste strandrutan utan att se på rikedomen) och vakthunden skyddar inte djuren i en riktig by, eftersom den följer sin ägare. Jägaren letar fortfarande inne i byn: 15.1.130 är inte byggt, och sökvändorna per försök har ökat (55 och 96 mot 39 och 86).

## Känslan för en spelare

Skogen känns mer levande än förut: rådjuren tunnas ut där byn jagar, vargarna bär iväg kött i stället för en hel ko, och de flesta bett läker. Men boskapen ser fortfarande ut som en samling. I by 4634 kommer ett djur av varje sort, var och en med sin egen ägare, och de trängs i en hage på 4 × 4 rutor bredvid sjön (bild 1). Sedan tar vattnet i hon slut, och byn börjar sätta staket: på fyra dygn står 17 hagar runt byn, alla tomma, medan oxen och fåret dör av törst i den lilla hagen. Efter dygn 19 har byn inga djur alls men 17 hagar och 12 vattenhoar. Ingen unge föds någonsin, så det blir aldrig någon herde; djurarbetet är 0,24 % och 0,09 % av byns tid. Hararna sitter kvar i samma antal hur mycket man än jagar, och fiskarna står kvar vid samma tomma strand.

## Bättre eller sämre

Förra gången (7488f1f) mot nu (784ab940). 1511 är samma inspelning (1511-10 i 25 dygn); 4634 var förra gången 4634-15 i 30 dygn och nu 4634-10 i 35 dygn (fel by att starta från fanns inte), så 4634 jämförs per timme eller som andel.

| Mått | Förut | Nu | |
|---|---|---|---|
| Hararnas grupper med färre harar än när de kom | andel kvar ≥ 0,994 | 0 av 3600 och 0 av 5040 bilder | lika (inte rättat) |
| Synliga harar, median | 16 | 15 (1511), 16 (4634) | lika |
| Sökvändor per jaktförsök (jaktSoker / jaktForsok) | 39 (1511), 86 (4634) | 55, 96 | sämre (15.1.130 inte byggt) |
| Jakttimmar / fällda harar (1511) | 65,8 h / 65 | 141,4 h / 61 | sämre per timme |
| Fällda rådjur, vildsvin, fåglar (1511) | 2, 0, – | 13, 3, 6 | bättre |
| Värde fällt rådjur / vildsvin / fågel / vilt | 1,35 / 1,35 / 1,35 / 1,35 | 19,4 / 31,1 / 2,9 / 5,1 | bättre |
| Rådjur på kartan, början mot slutet (1511) | – | median 6 → 2 | bättre (15.1.169 verkar) |
| Rikedom där de fiskar, median | 0,08 (4634-40) | 0,12 (4634-40, 4 dygn), 0,18 (1511), 0,14 (4634) | lite bättre, långt från målet 0,5 |
| Napp per försök | 0,9 % (1511), 1,2 % (4634) | 1,5 %, 1,4 % | lite bättre, under målet 5–15 % |
| Fisk per timme | 0,49 (1511), 0,65 (4634) | 0,83, 0,79 | bättre |
| fiskeByter | – | 0 och 0 | nej (målet > 0) |
| Tamdjur köpta (1511) | 4 | 6 | – |
| Födda ungar | 0 | 0 och 0 | lika |
| Klippt | 0 | 7 och 6 | bättre |
| Djur ägda av en bybo | 0 | upp till 4 samtidigt (alla i 4634) | bättre |
| Djurarbete av byns tid | 0,072 % (1511), 0,1 % (4634) | 0,24 %, 0,09 % | bättre i 1511 |
| Högsta skötsel | 0,28, 0,27 | 1,17, 0,50 | bättre |
| Krubbor | 54 (1511 dygn 45), 14 (4634 dygn 40) | 2 (1511 dygn 35), 1 (4634 dygn 45) | bättre |
| Hagar (4634) | – | 17 (från dygn 12) | mycket sämre |
| Tamdjur döda av törst | 1 (4634) | 0 (1511), 4 av 6 (4634) | sämre |
| vargTogTam i inspelningarna | 0 | 0 och 0 | lika |
| Får ute som en hungrig flock tar (eget försök) | 0 av 17 besök | 9 av 24 (1 av 6 och 4 av 6 utan hund) | bättre |
| Får tagna med en lojal hund bredvid | – | 6 av 12 (utan hund 5 av 12) | nej, hunden skyddar inte |
| Infekterade vargbett | 60 % | 6 av 137 bett (4 %) i 1511 | bättre |
| Varg stal | 1 slaktko (40 kg) + 5 kött | 6 stölder, 24 kg (4 kg per gång) | bättre |
| Björnmöten som blev strid | 10–72 % (eget försök) | 5 av 15 och 4 av 12 (33 %) i inspelningarna | ej jämförbart |
| Björnen dödad | 0 av 66 strider | 0 av 9 strider | lika |
| Handlare (1511) | – | 18 besök på 25 dygn | – |
| Huvudbyn hos sina grannar (by 1, sparad värld) | 0 | 0 (ny värld: 8 av 8) | lika i sparade, bättre i nya |

## Siffrorna

Alla siffror är ur inspelningarna om inget annat står. Tid i riktig tid; en riktig timme är ungefär 15 dagar i spelet.

**1511-10 i 25 dygn** (3600 bilder, en var tionde minut): folk 14–19. Harar synliga median 15 (0–23); hararnas grupper n = n0 i alla bilder. Rådjur median 6 (dygn 0–5) och 2 (dygn 20–25), vildsvin 4 och 4, fåglar 6–12, björnar 0–3. Jakt 141,4 h: jaktForsok 604, jaktSoker 33123 (55 per försök), jaktLetar 266, jaktFangst 83 (61 harar, 13 rådjur, 3 vildsvin, 6 fåglar), 13,7 % av försöken. Fiske 34,8 h: fiskeForsok 3371, fiskeNapp 49 (1,5 %), fiskeByter 0, 29 fiskar (0,83 i timmen); rikedom där de fiskar median 0,18, p10 0,10, p90 0,49 (414 prov). Samling 145,5 h, 5225 saker (36 i timmen). Tamdjur: boskapKopt 6 (ko 4, oxe 1, får 1; dessutom honsKopt 14, honsAgg 106), födda 0, slaktade som gamla 8, klippt 7, mjolkat 18, vallat 12, hoFylld 73, angSlagen 75, tamRymde 6, tamFryser 0, en hage från dygn 7,5, krubbor 2, bilder med ett svältande djur 265 av 3600. Ett par kor (hona och hane) dygn 7,4–15 utan kalv. Oxen köptes som hona (dygn 2,6). Djurarbete 23,8 h av 9962 (0,24 %): mata 13,0, slatter 6,4, valla 1,4, mjolka 1,4, klippa 0,9, avliva 0,8; mest Halar 6,5 h; högsta skötsel 1,17. Vargar: 6 flockar (398 bilder med vargar, högst 5), vargStal 6 (24 kg), vargSkydd 102, vargTogTam 0, vargSmygerTam 0, vargjakt 4, vargstrid 4, en bybo dödad av vargar, 6 vargar dödade; bett 137, infektioner_bett 6. Björn: 15 möten, 5 anfall, 5 strider, 0 döda björnar, bjornTogGris 0 (inga grisar), bjornHundLarm 0 (ingen hund). riddjurUtanFoder 16. Handlare 18.

**4634-10 i 35 dygn** (5040 bilder): folk 8–13. Harar synliga median 16; n = n0 i alla bilder. Rådjur 4–11 (sista bilden 3), vildsvin 3–8, fåglar 7–14, björnar 0–3. Jakt 195,2 h: jaktForsok 624, jaktSoker 59682 (96 per försök), jaktFangst 47 (29 harar, 11 rådjur, 4 vildsvin, 3 fåglar), 7,5 %. Fiske 266,7 h: fiskeForsok 24424, fiskeNapp 348 (1,4 %), fiskeByter 0, 211 fiskar (0,79 i timmen); rikedom median 0,14, p10 0,08, p90 0,56 (3178 prov). Samling 149 h, 48511 saker. Tamdjur: boskapKopt 6 (oxe, får 2, ko, häst, get), alla ägda av en bybo, aldrig två av samma art samtidigt; födda 0; döda: törst 4, kyla 1, slaktad gammal 1; inga tamdjur från dygn 19,3 till 45. Hagar 0 → 1 (dygn 1) → 9 (dygn 10) → 17 (dygn 12); hageKlar 37, hageStaket 560; vattenhoar byggda 12, hoFylld 0, hoRegn 252. klippt 6, mjolkat 0, vallat 6, angSlagen 32, krubbor 1, honsKopt 4. Djurarbete 8,0 h av 9012 (0,09 %); högsta skötsel 0,50. Vargar: 3 flockar, vargStal 0, vargSkydd 14, vargTogTam 0, vargKanin 6. Björn: 12 möten, 4 anfall, 4 strider, 0 döda björnar. Handlare 20.

**Egna mätningar:**
- Fisket, 4634-40 i 4 dygn (prov var femte minut): rikedom där de fiskar median 0,12 (p10 0,066, p90 0,166); bästa kända plats (bestKnown) median 0; tomtFor sant i 170 av 546 prov; stranden inom 40 rutor median 1,07 (p90 1,81); 3753 försök, 60 napp (1,6 %), fiskeByter 0, 42 fiskar.
- Hararna, 1511-25: en grupp på 6 när takeFrom(jakt, DJUR.kanin.mat) görs vid dess mitt: 6, 6, 5, 5, 5, 5, 4, 4, 4 efter 0–8 harar. Med kollR 3: 6 → 5 efter 8; med kollR 4: 6 → 5.
- Vargarna (zz_varg.ts): ett får 30 rutor från byns mitt, fyra vargar med hunger 0,9 22 rutor längre ut, hela step i högst 180 riktiga minuter (ungefär 45 dagar i spelet), 6 försök per fall. 1511-35: utan hund 1 av 6 tagna (efter 85 min), med lojal hund 2 av 6. 4634-40: 4 av 6 (61–116 min) och 4 av 6 (62–93 min). Hunden stod 39–52 rutor från fåret när det togs i 4 av 5 fall (3 rutor i det femte, mätt efteråt). Flocken går VARG.gaFart 0,006 rutor i sekunden, 22 rutor på ungefär en riktig timme. På 30 minuter togs 0 av 24.
- Hagarna i 4634, dygn 6–14 (`e15tmp/djur-hage4634.txt`): hage 1 är 4 × 4 med ho; vid dygn 8,25 står oxen, fåret, kon och hästen där, betet räcker 3,4 dygn och hon har 7 vatten. Dygn 8,75: hon 0, hageDygn 0; nya hagar 8 × 8 utan vatten (hageDygn Infinity så länge de är tomma). Dygn 9,25 törstar oxen 12 h och fåret 11 h; dygn 9,75 24 och 23 h; dygn 10,25 är de döda. Kon och hästen står kvar i hage 1 med 0 bete till dygn 13.
- Födslarna: 1511-20 i 4 dygn: kon och geten utan hane hela tiden ("ingen hane" 96 av 96 timmar), ingen hage. 4634-25 i 4 dygn: geten utan hane; höet 48 → 0, behovet för par 35, hagens dygn 0.
- Grannätet (zz_stat.ts, zz_ny.ts): sparade 1-10, 1511-10 och 4634-10: huvudbyn hos 0, 6 och 6 grannar, 40, 40 och 56 ensidiga länkar. Ny värld (createState(1)): huvudbyn har 8 grannar och finns hos 8, 0 ensidiga.
- Värden (grundvarde): vilt 5,09, rådjur 19,38, vildsvin 31,13, fågel 2,94, abborre 1,25, ull 3,00. ACTS: mata, mjolka, klippa, valla, avliva, slatter, hamla och skatta har färdigheten skotsel. ACTS.jakt.redskap har bage (ger 2,5) och slunga (ger 2).
- bynKopAntal i sparade byar: 1 för varje levande djur som byn saknar, 0 för det den har; levhons 20 (HONS.max). djurMal 2 bara i 4634-25 (där en hage fanns).

## Stegen

| Steg | Verkar | Bevis |
|---|---|---|
| 15.1.129 Hararna jagas ut | nej | Ingen grupp hade n < n0 i 8640 bilder; 61 och 29 fällda harar. 8 harar tagna vid en grupps mitt gör den 6 → 4 (fel 4). |
| 15.1.130 Jägaren letar där hararna kan finnas | inte byggt | letaPlats (jakt.ts:128) använder fortfarande bara viltStart; 55 och 96 sökvändor per försök. |
| 15.1.131 Ett fällt djur är värt det slakten ger | ja | grundvarde rådjur 19,4, vildsvin 31,1, vilt 5,1, fågel 2,9; 13 rådjur och 3 vildsvin fällda i 1511 mot 2 och 0. |
| 15.1.132 Fiskaren lämnar en utfiskad plats | nej | fiskeByter 0 i båda inspelningarna och i 4 dygn i 4634-40, där tomtFor var sant i 170 av 546 prov; rikedom 0,12–0,18 mot målet 0,5, napp 1,4–1,6 % mot 5–15 % (fel 3). |
| 15.1.133 Pilbågen och slungan jagar | ej mätt | Raderna bage och slunga finns i ACTS.jakt.redskap; vem som jagade med vad spelades inte in. |
| 15.1.134 Vargflocken söker upp tamdjuren | delvis | Eget försök: 9 av 24 får tagna inom tre riktiga timmar (0 förut). I inspelningarna vargTogTam 0 (i 4634 fanns inga djur när vargarna kom). |
| 15.1.135 Vargbettet följer reglerna för alla sår | ja | 6 infekterade av 137 bett i 1511 (förut 60 %). |
| 15.1.136 Björnen slår en tärning per möte | ej mätt | 33 % av mötena blev strid i båda byarna, men nästan alla möten var med en person (bjornmoteFolk = bjornmote); gruppens verkan prövades inte. |
| 15.1.137 Vakthunden hör björnen | ej mätt | Ingen hund i byarna; bjornHundLarm 0. |
| 15.1.138 Vargarna stjäl efter vikt | ja | 6 stölder, 24 kg (4 kg per gång); förut en hel slaktko. |
| 15.1.139 Vargflocken jagar rådjur | delvis | vargKanin 1 och 6; rådjur tagna av vargar räknas inte för sig. |
| 15.1.140 Djurens texter | ja | Statistiken har tamDog_torst och tamDog_kyla (nycklar utan mellanslag). |
| 15.1.141 Krubban står bara i ett fähus | ja | 2 och 1 krubbor (förut 54 och 14). |
| 15.1.142 En väg går åt båda hållen | delvis | Ny värld: 0 ensidiga länkar. Sparade världar rättas inte: by 1 har fortfarande 40 ensidiga och huvudbyn hos 0 grannar (fel 6). 1511 fick 18 handlare. |
| 15.1.143 Levande djur byts som allt annat | nej | Varje art köps en gång; inget par i 4634, ett ko-par i 1511 utan kalv; födda 0 (fel 2). |
| 15.1.144 Hagen räknar vattnet | nej | 17 hagar på fyra dygn i 4634 och 4 törstdöda av 6 djur (fel 1). |
| 15.1.145 Djurskötseln gör arbetet fortare | ja | Färdigheten skotsel finns på alla åtta; högsta skötsel 1,17 och 0,50 (förut 0,28). |
| 15.1.146 Klippningen är ett moget arbete | ja | klippt 7 och 6 (förut 0). |
| 15.1.147 Det djuret ger är djurets ägares | ej mätt | Ullens ägare spelades inte in. |
| 15.1.148 Lagret läggs inte i hagen | ja | Bilden: materiallagret ligger direkt norr om hage 1, utanför staketet. |
| 15.1.149 Djuren betar inte i väggar | ej mätt | – |
| 15.1.150 Tamdjurens bilder | delvis | På kartan är hästen brun och oxen och kon vita, fåret egen bild; djurets ruta prövades inte. |
| 15.1.164 Djuren ägs som sakerna | delvis | Alla djur i 4634 och upp till 4 i 1511 ägs av en bybo; men det gör att ingen art får två djur (fel 2). |
| 15.1.165 Vattenhon och skäran väger det som står på spel | delvis | 12 vattenhoar i 4634 (1 i 1511), men ingen bar vatten dit (hoFylld 0) och djuren dog ändå av törst; skäran ej mätt. |
| 15.1.166 Björnen tar grisar | ej mätt | Inga grisar i byarna; bjornTogGris 0. |
| 15.1.167 Jägarna samlas före djuret | (mätning) | Bara mätningen byggd; vargjakterna i 1511 (4) slutade med att byn vann. |
| 15.1.168 Vakthunden skrämmer vargarna | nej | Med lojal hund 6 av 12 får tagna, utan 5 av 12; hunden stod 39–52 rutor bort (fel 5). |
| 15.1.169 Viltet kan jagas ut | ja | Rådjur median 6 → 2 i 1511 efter 13 fällda; i 4634 7–11 → 3. |
| 15.1.170 Riddjuret behöver foder | delvis | riddjurUtanFoder 16 i 1511, alltså märks det att riddjuret inte fått foder; köp i stallet ej mätt. |

## Felen

Skeptikern (en underagent) läste koden och mätte med egna skript på 4634-10, 4634-40 och de sparade byarna. Domarna står under varje fel.

### Fel 1. Hagarna blir fler och djuren törstar ihjäl (15.1.144)
- **Beskrivning:** I by 4634 leds fyra djur (oxe, får, ko och häst) in i hage 1 (4 × 4 rutor) vid dygn 8,25. Vattnet i hon tar slut vid dygn 8,75, och då räknas hagen som nedbetad. En ny hage utan vatten märks ut. Den får hageDygn Infinity så länge den står tom, men djuren flyttas aldrig dit, eftersom en hage utan ho har 0 vattendygn. Så märks nästa hage ut. Resultatet blev 17 hagar (hageKlar 37, 560 staketrutor) och 12 vattenhoar, men hoFylld 0. Oxen och fåret dog av törst vid dygn 10, och fyra av sex köpta djur dog av törst. Från dygn 19 till 45 hade byn inga djur.
- **Orsak:** hage.ts:90–94 (hageDygn = min(bete, vatten); vattenDygn 0 utan ho eller med tom ho, vattenho.ts:37), nedbetad hage.ts:98, nyHageBehov hage.ts:113–118 och malHage hage.ts:100 (kräver hageDygn > 2 × flyttDygn).
- **Allvar:** fel.
- **Lösning (efter skeptikern):**
  1. Kärlen: `spare` i behov.ts:549 räknar byns behov av att bära vatten, inte bara personens egen vana. Ett kärl (vattensäck, lerkruka_mellan) är inte över så länge byn har vattenhoar, eller vill ha betesdjur, och färre kärl än hoarna.
  2. Valet av ho i `hoVal` (djurtorst.ts:56): poängen = TORST.hamtaDjur × (1 − vatten / HO.rymmer) × de djur som ska dricka ur hon, alltså djuren i hagen plus de djur som malHage skulle flytta dit. I dag räknas bara drickerUr.
  3. Vattnet i `malHage` och `vallaVal`: en färdig ho räknas som HO.rymmer / förbrukningen när någon i byn har vattenKarl, annars som vattnet som finns.
  4. Om Björn säger ja: nedbetad och nyHageBehov räknar bara betesdygnen. Vattnet hör till hon.
  - Inga nya balanstal.
- **Skeptikern:**
  - **Håller:** delvis. Kedjan stämmer: på 4634-10 i 6 dygn gick hagarna från 1 till 4, hons vatten från 1 till 0 och hageDygn från 0,2 till 0. Men orsaken är också att byn sålde bort sina kärl. 4634 har ingen vattensäck, bara fem mellanstora lerkrukor: tre gick till handlaren vid dygn 0,63–0,79, en byttes bort och en sprack. Från dygn 5,3 hade ingen ett kärl, så fyllaHo var omöjlig. `spare` (behov.ts:549) räknar krukan som över, eftersom ingen har en vana för vatten innan byn har djur.
  - Dessutom blir det en låsning: hon i en tom hage fylls aldrig (drickerUr är 0), och djuren flyttas aldrig till en hage med tom ho. I 1511 fanns kärl (hoFylld 73), därför syns felet inte där.
  - **Gaffatejp:** nej. Men min första lösning (en färdig ho räknas som full) räcker inte i 4634, där ingen kunde fylla den.
  - **Balans:** nej.
  - **Björn:** ja. Steg 15.1.144 säger hageDygn = min(bete, vatten), men inte om nedbetad och nyHageBehov ska räkna vattnet. Punkt 4 ändrar alltså det dokumentet beskriver, och Björn avgör.

### Fel 2. Inga par och inga ungar (15.1.143, 15.1.164)
- **Beskrivning:** Ingen unge föddes på 60 dygn (25 och 35 dygn, 60 år i spelet). By 1511 hade ett ko-par (en hona och en hane) från dygn 7,4 till 15, utan kalv. Där slaktades 8 djur som gamla. I 4634 köptes 6 djur av 5 arter, alla ägda av en bybo, och aldrig två av samma art samtidigt. djurMal (boskap.ts:50) blir 2 bara när en hel hage finns och höet nu räcker till paret. I 4634-25 föll höet från 48 till 0 på 4 dygn, mot behovet 35.
- **Orsak (efter skeptikern):**
  - `foda` körs bara när kalender(s).ai === VAR (boskap.ts:76). En tidsålder är en riktig vecka, så djuren föder bara en vecka av fyra.
  - Räknat från 1511-10 var dygn 0–2 vår, 3–9 sommar, 10–16 höst, 17–23 istid och 24–30 vår igen. Ko-paret fanns bara på sommaren och hösten.
  - Ett köpt djur kommer i åldern `vuxen` och slaktas som gammalt vid 80 % av livet (SLAKTDJUR.kvarLiv 0,2, boskap.ts:219). Det ger kon ungefär 10 dygn i byn, fåret 7 och geten 8,6, så paret slaktas före nästa vår.
  - Under vårdygnen 0–2 i 1511 fanns ingen hage och ingen hane, och djurMal var 1 för alla arter.
- **Allvar:** fel.
- **Lösning (efter skeptikern):** slaktvalet (slaktOrsak och behallVarde, boskap.ts:199–219) väger ett par som når nästa vår mot värdet av ungarna, i stället för den fasta gränsen 'gammal'. Konkret: `gammal` gäller när tamAlder > a.liv × (1 − kvarLiv) och det inte finns en vår kvar inom djurets liv, där en hona med en vuxen hane i byn räknar ungens värde (tamArt.varde × BOSKAP.fodd × vårens längd) i behallVarde. Bredvid det räknar djurMal höet som byn väntas ha vid istiden (hoAv plus det ängarna ger vid slåttern), i stället för höet just nu.
- **Skeptikern:**
  - **Håller:** delvis. Inga ungar stämmer, men orsaken är kalendern och slakten, inte djurMal eller höet.
  - **Gaffatejp:** nej.
  - **Balans:** delvis. SLAKTDJUR.kvarLiv (0,2 → lägre) och BOSKAP.fodd är balanstal. Ett annat sätt är att handlaren säljer djur yngre än `vuxen`.
  - **Björn:** ja. Ska djuren föda bara i vår-åldern, en riktig vecka av fyra, när köpta djur bara lever 7–10 dygn i byn? Hur länge ska ett köpt djur leva?

### Fel 3. Fiskaren byter aldrig plats (15.1.132)
- **Beskrivning:** fiskeByter var 0 i båda inspelningarna och under 4 dygn i 4634-40. I 4634-40 var tomtFor sant i 170 av 546 prov, men rikedomen där de fiskade var 0,12 i median, mot 1,07 längs stranden inom 40 rutor. Napp per försök var 1,4–1,6 %. Stegets mål är rikedom över 0,5 och napp 5–15 %.
- **Orsak (efter skeptikern):**
  - Fiskarna stod på en ruta med rikedom 0,072–0,078, 23,8 rutor från byns mitt. Inom 6 rutor gav stranden upp till 1,90.
  - spotFor gav samma ruta varje gång (avstånd 0,0). Alla 80 strandrutor i dagrutan hade utanforByn under VAL.narAvst (4), eller låg i ett hus (13 st). Kandidaterna blev därför 0 (val.ts:384–391).
  - Då tog reserven nearestWanted(s, want, 0) över (val.ts:409/419). Den väljer den närmaste strandrutan och ser inte på rikedomen.
  - Kollen i steg.ts:1195–1201 sätter då tk.until = s.now, och fiskaren börjar om på samma plats.
  - bestKnown var 0, så andra halvan av tomtFor gällde aldrig.
- **Allvar:** fel.
- **Lösning:** i platsFor (val.ts) hämtas kandidaterna för plats 'strand' med det nya balanstalet VAL.narAvstStrand 0. I dag gäller VAL.narAvst 4 underförstått, och det går att fiska vid stranden också inne i byn. Reserven nearestWanted byts mot pickSpot över de strandrutor den hittar, så att rikedomen väger.
- **Skeptikern:**
  - **Håller:** ja, men orsaken är reservvägen, inte minnet.
  - **Gaffatejp:** nej.
  - **Balans:** nej.
  - **Björn:** nej.

### Fel 4. Hararna minskar inte (15.1.129)
- **Beskrivning:** Ingen grupp hade färre harar än när den kom, i 3600 bilder (1511, 61 fällda harar) och 5040 (4634, 29 fällda). Synliga harar var 15–16 i median, som förra gången (16). 8 harar tagna ur viltlagret vid en grupps mitt gör en grupp på 6 till 6, 6, 5, 5, 5, 5, 4, 4, 4.
- **Orsak:**
  - takeFrom (fynd.ts:613–619) sprider uttaget över kärnan med reach 3 och massan amount × (r + 1) / full ≈ 1,33 rutor. grupperOf (djur.ts:151–169) räknar n = round(n0 × har/kan) över ett fönster på 25 rutor (kollR 2). En fälld hare flyttar alltså n bara ungefär 0,3.
  - Var 12:e riktiga timme (KANINER.livTim, ett halvt år i spelet) dyker gruppen upp på en ny plats, med ett nytt n0 ur en hash (djur.ts:98). Inget minns hur många som fällts.
- **Allvar:** fel.
- **Lösning (efter skeptikern):** hararna läggs i beståndet som finns för flockarterna (steg 15.1.169, djur.ts:355–370, s.vilt):
  - n0 = round(storlek × viltBestand(s, 'kanin')).
  - Ett fällt djur tas bort ur gruppen (s.djurDoda) och sänker beståndet med ett djur av artens alla.
  - Beståndet växer tillbaka med VILT.vaxer och VILT.invandrar per tid, genom viltets rad i TAKTER.
  - Då gäller samma regler för alla vilda arter. Viltlagret (FYND.jakt) avgör fortfarande var grupperna dyker upp.
- **Skeptikern:**
  - **Håller:** ja, enligt koden. Mina takeFrom-siffror stämmer med räkningen.
  - **Gaffatejp:** nej. Min första lösning (en hare tar gruppens andel ur fönstret) vore en egen väg för hararna, och den nollställs ändå vid varje flytt.
  - **Balans:** nej.
  - **Björn:** nej, eftersom stegets text säger att hararna jagas ut.

### Fel 5. Vakthunden skyddar inte djuren i en riktig by (15.1.168)
- **Beskrivning:** En hungrig flock på fyra (hunger 0,9) startade 22 rutor från ett får som stod ute. Med en lojal hund (lojal 0,9) togs 6 av 12 får, utan hund 5 av 12 (byarna 1511-35 och 4634-40, högst tre riktiga timmar, ungefär 45 dagar i spelet). När fåret togs stod hunden 39–52 rutor bort i 4 av 5 fall.
- **Orsak (efter skeptikern):**
  - vaktat (tamdjur.ts:250) skyddar inom VAKTHUND.skrammer × VARG.vaken = 2 × 5 = 10 rutor.
  - Hunden håller sig inom HUND.folj (2 rutor) från ägaren. Skallet hörs inom 32 rutor men väcker bara ägaren.
  - Vargarnas mål räknas inte heller lika: nyttMal (varg.ts:207) siktar på tamdjur som bara har vakna människor inom 5 rutor och bortser från hunden. tamBytet (varg.ts:570) och kollen på varg.ts:415 räknar med hunden genom vaktat.
- **Allvar:** fel.
- **Lösning:**
  - Hundens plats väljs av en poäng: följa ägaren (lojaliteten) mot att stanna vid obevakade djur (deras värde gånger faran, alltså vargspår och rykten inom VAKTHUND.hor).
  - nyttMal använder vaktat(s, d.x, d.y, VARG.vaken, folk) som tamBytet.
  - Att låta hunden alltid stanna hos fåret vore gaffatejp.
- **Skeptikern:**
  - **Håller:** ja.
  - **Gaffatejp:** nej, med poängen. "Hunden stannar hos fåret" vore gaffatejp.
  - **Balans:** nej.
  - **Björn:** ja. Ska en vakthund vakta flocken eller följa sin ägare?

### Fel 6. Grannätet i sparade världar rättas inte (15.1.142)
- **Beskrivning:** De sparade byarna har kvar det enkelriktade grannätet:

  | By | Huvudbyn finns hos | Ensidiga länkar |
  |---|---|---|
  | 1-10 | 0 grannar | 40 |
  | 1511-10 | 6 grannar | 40 |
  | 4634-10 | 6 grannar | 56 |

  En ny värld har 0 ensidiga länkar. Björns sparade by får alltså aldrig vägen tillbaka, och testbyarna får den först med nytt facit.
- **Orsak:** grannarBada anropas bara i laggGrannat (grannat.ts:31) och nyaGrannar (grannat.ts:50). Ingen rad i uppgraderingarna (varld.ts, migrate på rad 321) anropar den, och sparningarna har redan version 70.
- **Allvar:** fel.
- **Lösning:** en ny rad i UPPGRADERINGAR (varld.ts, omkring rad 320): `[71, 'grannätet åt båda hållen (steg 15.1.142)', s => { if (s.varld) grannarBada(s.varld); }]`.
- **Skeptikern:**
  - **Håller:** ja. Med grannarBada på de sparade byarna:

    | By | Ensidiga länkar efter | Huvudbyn finns hos |
    |---|---|---|
    | 1-10 | 0 | 6 grannar |
    | 1511-10 | 0 | – |
    | 4634-10 | 0 | 7 grannar |

  - **Gaffatejp:** nej.
  - **Balans:** nej.
  - **Björn:** nej.

### Fel 7. En köpt oxe blir hona
- **Beskrivning:** I 1511 fanns en oxe som var hona (dygn 2,6). nyttTamdjur sätter könet slumpvis (tamdjur.ts:84), och kopta ger det kön arten saknar (boskap.ts:98).
- **Allvar:** småsak. Oxen föder aldrig, men behallVarde dubblar värdet för en hona (boskap.ts:201), och texten blir fel.
- **Lösning:** fältet `kon: 'hane'` i oxens rad i TAMDJUR (tamdjur.ts:41). nyttTamdjur sätter då hona = false, och kopta hoppar över den.
- **Skeptikern:**
  - **Håller:** ja.
  - **Gaffatejp:** nej.
  - **Balans:** nej.
  - **Björn:** nej.

### Mindre, inte prövat av skeptikern
- Hage 1 i 4634 är 4 × 4 rutor för fyra djur. hageSida räknas på betesTal när hagen märks ut, alltså innan djuren kommit (bilden). Ingen ny mätning.
- Jägarens sökvändor per försök har ökat från 39 och 86 till 55 och 96. Det hör till 15.1.130, som inte är byggt, och tas därför inte med som fel.

## Bilder

- `rapporter/bilder-e15/djur-4634-hagen-nara.png`: by 4634 dygn 18 kl. 11 (sommar). Hage 1 är 4 × 4 rutor med oxen, kon, hästen och fåret trängda vid vattenhon. Materiallagret ligger direkt norr om hagen, inte i den (15.1.148). Hästen är brun och oxen och kon vita, så de syns som olika djur (15.1.150).
- `rapporter/bilder-e15/djur-4634-hagen-hagen.png`: samma ögonblick längre ut. Norr om hage 1 står en stor hage (8 × 8) utan vatten och med staketet ofärdigt; sjön ligger fem rutor öster om den lilla hagen. Det är början på de 17 hagarna i fel 1.
