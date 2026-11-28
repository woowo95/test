# Eftertest 15: vården, olyckorna och döden (varld 784ab940)

Testet jämförs med förra vårdtestet (`vardtest-73a4455.md`, varld 73a44558). Mätskripten ligger i `granskning/workflow/skript/e15vard-*.ts` och `e15vard-dod.py`. Kör dem som `src/test/zz_*.ts` i en kopia av koden. Hela dödsräkningen finns i `matt-784ab94-vard-dod.txt`.

Byarna i `test/facit-byar` sparades av en äldre version. Vårdprovet stegade därför varje by ett dygn med den nya koden innan något mättes. Dödsräkningen stegade byarna 1-5, 1511-5, 4634-5, 1-20, 1511-20 och 4634-20 i 20 dygn var med den nya koden: 120 byår, alltså 120 år i spelet och 20 dygn i verkligheten per by. De som dog var alltså med i den nya koden hela tiden. Såren de bar hade de fått under körningen.

**Om tiden:** I koden är blodets och vårdens timmar riktiga timmar (`HOUR_S` = 3600 riktiga sekunder, typer.ts:10). En riktig timme är ungefär 15 dygn i spelet. Förra testets avsnitt om blödningen räknade om timmarna till "speltimmar på 10 s". Det var fel: talen är desamma, men de är riktiga timmar (se fel 2).

## Sammanfattning

Tolv av tretton steg verkar. Trycket stoppar nu ett medelstort sår på 1,5 min och halverar ett stort. Förbandet minskar flödet. Ett stort sår levrar sig inte längre. Hjälpen kommer medan den skadade trycker själv. Infektionen har ett motstånd, så den mätta som vilar överlever, och den hungriga dör. Sjukdomarna dödar inte längre vuxna som är hungriga men har protein. Tärningsolyckan är borta, och `npm run vard` går att köra.

Men vården har gått från allt till inget. Ett stort sår (sårets första grad är minst 0,6) dödar nu nästan alltid, också med vård: 8 av 9 svårt skadade dog, mot 0 av 9 förra gången. Det finns fyra skäl:

- Förbandet minskar flödet men stoppar det aldrig.
- Sömnaden, det enda som stänger ett stort sår, görs aldrig. Den kräver Läkekonst 4, nålen finns sällan, och senan tar slut.
- Steg 15.1.103 lät sömnadens och avsnörningens villkor läsa sårets nuvarande grad. Ett stort sår som läkt under 0,6 blöder därför som stort, men kan varken sys eller snöras av.
- Blodet kommer inte tillbaka så länge något blöder.

Fyra av de sex som förblödde i byarna hade just ett sådant sår:

- tre som skadats av björnen;
- ett öppet benbrott efter ett slagsmål (det öppna brottet ger alltid ett stort sår).

Dessutom dubbelräknar SJUK.barnMot barnens dödlighet. Ett väl närt barn på två år dör i magsjuka i 47 % av fallen, mot 8 % i dokumentet, och i byarna dog två tvååringar i magsjuka.

Det totala antalet döda är oförändrat: 0,17 per by och år i spelet både förut och nu. Men av sårens dödsfall gör bara ett fel i koden (fel 1) och ett i balanstalet (fel 3) att döden pekar mot för många:

- Blodförlusten har gått från 1 till 6 av dödsfallen.
- By 1 halverades (10 till 5) efter ett björnanfall.

Fel 1 rättas först, och sedan prövas det i fasens Balans.

## Känslan för en spelare

Den som blir riven av björnen eller får ett djupt hugg i benet är nu dödsdömd. Den skadade trycker själv efter en halv minut. En granne springer fram, lägger mossa och en remsa, och blodet rinner långsammare. Sedan händer ingenting mer. Notisen "förblöder om …" kommer tillbaka, och en till två riktiga timmar senare (två till sex veckor i spelet) är hen död. Det gäller också när halva byn har stått bredvid.

Det känns orättvist, och det beror inte på vem som vårdade, hur skicklig hen var eller vad byn hade i förrådet. Utan vård från andra gick det nästan exakt likadant (90–169 min med vård, 90–163 min utan).

Ett medelstort sår känns däremot rätt: det trycks, levrar sig och är glömt efter några minuter. En infektion känns nu som en kamp. Den som vilar och äter blir frisk, och den hungriga får kallbrand.

Döden "av ålderdom" vid 43 och 49 år ser konstig ut. Det gör också att björnens offer bara dör "av blodförlust", utan att det står vad som hände.

## Bättre eller sämre (siffror före och efter)

| Mått | Förra (73a4455) | Nu (784ab94) | |
|---|---|---|---|
| Sår 0,3 utan vård, blodförlust (från blod 1) | 0,101 (räknades som litet) | 0,274 | rätt enligt dokumentet (gränsen 0,15) |
| Sår 0,4 utan vård | levrat efter 2,84 h, förlust 0,371 | levrat efter 4,05 h, förlust 0,422 | lika |
| Skärsår 0,6 utan vård | dör efter 2,40 h | dör efter 1,77 h | bättre (levrar sig inte) |
| Sticksår 0,6 i bålen utan vård | dör efter 1,31 h | dör efter 1,13 h | lika |
| Hoppet i förlust | vid 0,3 (0,29 ger 0,096, 0,4 ger 0,371) | vid 0,15 (0,14 ger 0,037, 0,15 ger 0,098) | bättre |
| Trycket i byn | varje sår från 0,15 stoppas för gott efter 0,09 h | medelstora stoppas efter 1,5 min, stora blöder | bättre |
| Tre svårt skadade vid blod 0,68 (tre byar) | 9 av 9 lever | 1 av 9 lever, 8 dör efter 56–169 min | **sämre** (fel 1) |
| Samma utan vård från andra | 3 av 3 lever | 0 av 3 lever, samma förlopp som med vård | vården gör ingen skillnad (fel 1) |
| Vid blod 0,47 | 9 av 9 dör efter 5,7–10,2 min | 9 av 9 dör efter 6–36,5 min | lika |
| Första hjälparen framme | 2,8–4,0 min, först när den skadade svimmat | 0,5–5,5 min, också medan hen trycker själv | bättre |
| Förbandet ligger | 5,3–6,7 min | 3,5–6 min | bättre |
| Ovårdat bett 0,5: infekterat, och döda av de infekterade | 50 %, 100 % | 54 %, 82 % (vilar mätt: 0 %, hungrig: 100 %) | bättre |
| Sticksår 0,5 / skärsår 0,3 / skärsår 0,6 infekterade | 44 / 11 / 22 % | 39 / 18 / 59 % | rimligt (storleken räknas) |
| Infektioner i byarna (andel botade) | 73, alla botade av sköljning, 69 från vargbettets tärning | 15, alla botade; 7 bett, 4 klös, 4 skärsår | bättre |
| Lunginflammation, vuxen, god näring / hungrig med protein | 2 % / 76 % (mättnad 0,5) | 0 % / 0 % (näringMot 1) | bättre |
| Samma utan protein (näringMot 0,4) | – | 88 % | ny (avsiktlig) |
| Barn 2 år, god näring: svamp/lunginfl./mässling/magsjuka | 40/21/11/8 % | 83/45/54/47 % | **sämre** (fel 3) |
| Döda per by och år i spelet | 22/130 = 0,17 | 20/120 = 0,17 | lika |
| Döda av blodförlust | 1 av 22 | 6 av 20 | sämre för Björns mål (fel 1) |
| Döda "i en olycka" utan sår | 3 | 0 | bättre |
| Olyckor i arbetet | 9 på 130 byår (0,07 per år) | 10 på 120 byår (0,08 per år) | ingen stor skillnad |
| Sytt / amputerat / kallbrand | 0 / 0 / 0 | 0 / 0 / 0 | lika |
| npm run vard | kraschar | går (exit 0) | bättre |

## Siffrorna (så att nästa test kan jämföra)

**Blod utan vård** (e15vard-blod.ts, by 1511-20, halsaSteg i steg om 10 s, från blod 1,0, riktiga timmar):

| Sår | Flöde (blod/h) | Utfall | Förlust |
|---|---|---|---|
| Skärsår 0,02 | 0,012 | levrat efter 0,51 h | 0,002 |
| Skärsår 0,1 | 0,06 | levrat efter 0,90 h | 0,024 |
| Skärsår 0,14 | | levrat efter 0,96 h | 0,037 |
| Skärsår 0,15 | | levrat efter 2,92 h | 0,098 |
| Skärsår 0,2 | | levrat efter 3,15 h | 0,150 |
| Skärsår 0,3 | | levrat efter 3,60 h | 0,274 |
| Skärsår 0,4 | | levrat efter 4,05 h | 0,422 |
| Skärsår 0,5 | | levrat efter 4,50 h | 0,596 (blod 0,404) |
| Skärsår 0,59 | | dör efter 2,42 h | |
| Skärsår 0,6 | | dör efter 1,77 h | |
| Skärsår 0,8 | | dör efter 1,29 h | |
| Sticksår 0,6 i bålen (hamnar i hjärtat) | | dör efter 1,13 h | |
| Sticksår 0,3 i bålen | | levrat efter 3,60 h | 0,448 |
| Bett 0,5 i benet | | levrat efter 4,50 h | 0,498 |

- Från blod 0,7: skärsår 0,6 dör efter 0,86 h, 0,45 dör efter 1,41 h och 0,3 levrar sig med förlust 0,274.
- Skråmor 0,02 på samma arm: 5 ger förlust 0,024, 10 ger 0,150, 20 ger 0,422, och 40 dödar efter 1,29 h. 20 skråmor på olika delar ger 0,067.

**Vården i byn** (e15vard-vard.ts). Sticksår 0,8 i bålen, skärsår 0,85 i vänster ben och skärsår 0,7 i höger arm, på tre friska vuxna under 50 år. Steg om 30 s i högst 3 h riktig tid.

| By | Blod | Utfall (bål / ben / arm) | Vårdare och förband |
|---|---|---|---|
| 1511-30 | 0,68 | dör 137,5 / 84 min, lever på blod 0,50 | förband f3 efter 5,5–6 min; en vårdare (Läk 2,0) efter 76 min |
| 1-30 | 0,68 | dör 56,5 / 87 / 107,5 min | f1; Eborg (Läk 1,2) framme efter 4,5 min |
| 4634-25 | 0,68 | dör 91 / 138,5 / 168,5 min | f2 efter 3,5 min; vårdare (Läk 0–0,6) framme efter 0,5–2 min |
| 4634-25 utan vård från andra | 0,68 | dör 90,5 / 138,5 / 163 min | |
| 1511-30 | 0,47 | dör 6 / 8,5 / 10,5 min | |
| 1-30 | 0,47 | dör 6 / 17 / 19 min | |
| 4634-25 | 0,47 | dör 18 / 29 / 36,5 min | |

- Medelstora sår (0,4–0,55) vid blod 0,68 i 4634-25 var stoppade efter 1,5 min, och alla tre levde.
- Avsnörning: i 1511-30 snördes två sår av, och båda avsnörningarna lossades när förbandet låg. En avsnörning misslyckades (vardFel_avsnora 1).
- 4634-25 är med eftersom 4634-30 inte finns bland de sparade byarna.

**Läkekonsten och sömnaden** (e15vard-lak.ts):

| By | Bästa Läkekonst | Nål | Sytt |
|---|---|---|---|
| 1-40 | 3,1 | 1,21 | 0 |
| 1511-45 | 2,8 | 0 | 0 |
| 4634-45 | 2,5 | 0,84 | 0 |

Sömnaden kräver Läkekonst 4.

**Infektion utan vård** (e15vard-inf.ts, 300 fall per rad, blodet hålls uppe, i 240 h):

| Sår | Infekterade | Kallbrand | Döda | Döda av de infekterade |
|---|---|---|---|---|
| Bett 0,5 | 54 % | 44 % | 44 % | 82 % |
| Bett 0,5, vilar, mätt | 32 % | 0 % | 0 % | 0 % |
| Bett 0,5, hungrig (näringMot 0,55) | 56 % | | 56 % | 100 % |
| Bett 0,5, blodig käft | 81 % | | 66 % | |
| Sticksår 0,5 | 39 % | | 32 % | |
| Skärsår 0,3 | 18 % | | 16 % | |
| Skärsår 0,6 | 59 % | | 51 % | |

En infektion börjar 1,6–2 h efter skadan, 5,4 h för skärsåret 0,6.

**Sjukdomarna** (e15vard-sjuk2.ts, 500 fall per rad, sover en tredjedel av tiden, arbetar inte):

| Sjukdom | God näring: barn 2 år | Vuxen 30 | Gammal 60 | Utan protein (näringMot 0,4): barn | Vuxen | Dokumentet (barn/vuxen/gammal) |
|---|---|---|---|---|---|---|
| Magsjuka | 47 % | 0 % | 0 % | 87 % | 34 % | 8/0/5 |
| Svamp | 83 % | 0 % | 17 % | 100 % | 93 % | 40/15/30 |
| Lunginflammation | 45 % | 0 % | 32 % | 99 % | 88 % | 20/2/33 |
| Mässling | 54 % | 0 % | 0 % | 100 % | 88 % | 10/2/4 |
| Koppor | 55 % | 33 % | 33 % | 100 % | 100 % | 33/33/33 |

NäringMot i byarna: median 1,0 och lägst 0,40. Alla personer har egen näring. Tre av 13 i 1511-40 har brist på protein.

**Döden** (e15vard-dod.ts, sex byar × 20 dygn = 120 byår; folket 62 → 60, 26 födda, 20 döda):

| Orsak | Antal | Vilka |
|---|---|---|
| Av ålderdom | 5 | 43, 49, 52, 53 och 56 år |
| Av blodförlust | 5 | björn 3 (Frörhild 49, Ranunn 18, Sterndis 45), jakt mot vildsvin 2 (Elaug 14 och Alstig 12) |
| Av blodförlust efter ett slagsmål | 1 | öppet benbrott, skärsår med g0 0,62 |
| Av törst | 2 | på en resa |
| Av svampförgiftning | 2 | varav ett barn på 1 år |
| Av magsjuka | 2 | båda 2 år |
| Under en jakt | 1 | Elaug 11, i en annan körning av by 1 än den där hon dog som 14-åring |
| I barnsäng | 1 | |
| Av svält | 1 | |

- Per by: 1-20 10→5 (4 döda), 1-5 7→10, 1511-20 12→10, 1511-5 12→14, 4634-20 13→10 och 4634-5 8→11.
- Fyra av de sex som förblödde hade ett stort sår (g0 minst 0,6) som läkt till g 0,24–0,55 och fortfarande blödde med b = 1. De två andra (Elaug 14 och Alstig 12) hade många medelstora och små sår från vildsvinet.
- Olyckor 10 (1, 1, 4, 1, 1, 2), på 377 farliga arbetstimmar (fasen do; hugga 118, jakt 125, fälla 51, slakta 35, mata 29).
- Vården: tryckta sår 101, förband 56, vård av andra 59, benet satt 3 och satt fel 7 (vardFel_satta), sytt 0, avsnört 1, infektioner 15 och botade 15, kallbrand 0, amputerat 0, bistick 514.

## Stegen

| Steg | Verkar | Bevis |
|---|---|---|
| 15.1.101 Trycket halverar | ja | Medelstora sår (0,4–0,55) stoppades efter 1,5 min i 4634-25. Ett stort sår får w.tr och halva flödet medan någon trycker (halsa.ts:402, 730). HALSA.stridBlod är borttaget. Den som ligger vaken i kartstriden trycker (kartstrid.ts:220). |
| 15.1.102 Förbandet och lossa | ja | Ett stort sår under förband blöder 0,4/0,25/0,15 av flödet. Lossa fanns i byarna (avsnorningLossad 1–2), och ingen fick men av avsnörningen. Men förbandet räddar ingen (fel 1). |
| 15.1.103 Levringen ur g0 | delvis | Ett sår på 0,6 levrar sig inte, och hoppet ligger vid 0,15. Men sy.krav, avsnora.krav och släppet av avsnörningen läser fortfarande w.g (fel 1a). |
| 15.1.104 En behandling i taget, hjälpen kommer | ja | Förbandet låg efter 3,5–6 min. Hjälpare kom 0,5–2 min efter skadan medan den skadade tryckte (4634-25). Efter svimningen kom Eborg efter 4 min (1-30). |
| 15.1.105 Infektionsrisken | ja | Ovårdat bett 0,5: 54 % infekterade (målet 40–60 %). Skärsår 0,3: 18 %, skärsår 0,6: 59 %. Vargbettets tärning är borta; i byarna fördelade sig infektionerna på bett 7, klös 4 och skärsår 4. |
| 15.1.106 Kroppen kämpar | ja | Av de infekterade dog 0 % av de vilande mätta, 82 % av dem som varken vilade eller arbetade, och 100 % av de hungriga. I byarna botades 15 av 15. |
| 15.1.107 Motståndet ur protein och vitaminer | ja | En vuxen med god näring dog i lunginflammation i 0 % av fallen (förra: 76 % vid mättnad 0,5). Utan protein: 88 %. NäringMot i byarna har medianen 1,0. |
| 15.1.108 Dödsorsaken följer såret | delvis | "Av blodförlust efter ett slagsmål" syns. Björnens och vildsvinets offer står bara "av blodförlust" (fel 4). |
| 15.1.109 npm run vard | ja | Exit 0 och 16 rader. |
| 15.1.110 Vården kan misslyckas | ja | I byarna vardFel_satta 7 av 10 sättningar och vardFel_avsnora 1. Sömnaden prövas aldrig, eftersom syLak 4 fortfarande är ett hårt krav (fel 1b). |
| 15.1.111 Ingen tärningsolycka | ja | 0 döda "i en olycka" utan sår (förra: 3). Tärningen heter nu ålderdom, också vid 43 år (fel 6). |
| 15.1.112 Barnadödligheten ur sjukdomarna | delvis | Tärningen är borta. 3 barn under 5 dog av 26 födda på 120 byår (förra: 4 av barnsjukdom på 130). Men varje sjukt barn dör 2–6 gånger oftare än dokumentet säger (fel 3). |
| 15.1.113 Olyckorna dubbelt så vanliga | delvis | 10 olyckor på 120 byår mot 9 på 130 (1,2 gånger). Underlaget är litet, och det ska mätas med `npm run balans` i fasens Balans. Raderna är fördubblade i koden (halsa.ts:233–247). |

## Felen

### 1. Ett stort sår dödar nästan alltid, också med vård (fel)

**Vad:** 8 av 9 svårt skadade vid blod 0,68 dog 56–169 min riktig tid efter skadan (14–42 dygn i spelet), fast förbandet låg efter 3,5–6 min. Utan vård från andra blev förloppet detsamma. I byarna dog fyra av sex förblödda med ett stort sår som läkt till g 0,24–0,55 och fortfarande blödde fullt under förbandet: Sterndis med klös g0 0,60 under remsa, Ralvunn med ett öppet benbrott g0 0,62 utan förband, och Frörhild och Ranunn med klös 0,70 och 0,81.

**Orsak:**

(a) VARD.sy.krav (halsa.ts:738), VARD.avsnora.krav (halsa.ts:733) och släppet av avsnörningen i halsaSteg (halsa.ts:600) läser `w.g >= HALSA.storSar`. arStort (halsa.ts:373), blodning (halsa.ts:402) och levringen (halsa.ts:601–602) läser g0. Ett sår med g0 0,62 som läkt till 0,59 blöder därför som stort för alltid, men kan varken sys eller snöras av.

(b) Sömnaden kräver `fardighet: HALSA.syLak` (4), ett hårt villkor i vardKan (halsa.ts:771). Den bästa Läkekonsten i byarna är 2,5–3,1, och sytt är 0 överallt. Nålen blir förrådsmål bara när någon har Läkekonst minst 2 (forradsmal.ts:290), och nålen var 0 i alla tre stegade byar.

(c) Inget annat stoppar ett stort sår:
- byta förband återställer inte b;
- trycka går bara före förbandet (halsa.ts:730);
- blodet kommer tillbaka bara när flödet är 0 (halsa.ts:615).

Det öppna brottet ger alltid ett sår på minst storSar (halsa.ts:486).

**Lösning:**

(a) I halsa.ts byts `w.g >= HALSA.storSar` mot `arStort(w)` i VARD.sy.krav och VARD.avsnora.krav. I halsaSteg (rad 600) byts `w.g < HALSA.storSar` mot `!arStort(w)`, så att avsnörningen bara släpps av lossa eller av HALSA.avsnoraTim. Det följer steg 15.1.103: ett sår har en storlek.

(b) Som steg 15.1.110 gjorde med sattaLak tas `fardighet: HALSA.syLak` bort från VARD.sy. Skickligheten verkar då genom risken `0,2 × max(0, 1 − Läk / HALSA.lakeRisk)` och sy.fel, som för alla rader. Nålens förrådsmål (forradsmal.ts:290) räknas ur behovet: byn har haft ett stort sår, eller någon vårdar. Villkoret `lakekonst >= 2` tas bort.

(c) När (a) och (b) är byggda mäts döden av blodförlust i fasens Balans. Är den fortfarande den vanligaste dödsorsaken, prövas HALSA.forbandStor (till exempel [1, 0,3, 0,15, 0,08]) med högst tre försök.

**Skeptikerns dom:**
- Håller: ja, både (a) och (b).
- Varför:
  - Armsåret 0,70 läkte till 0,59–0,61, blödde med b = 1 och kunde inte sys.
  - Med nål och rep tillagda räckte det inte att ha kvar syLak: 3 av 3 dog i 1511-20-ny. Utan syLak levde 3 av 3, sydda efter 12,5, 20,5 och 67 min med lägsta blod 0,50.
  - I 4634-20-ny dog 3 av 3 ändå, eftersom senan (rep) tog slut efter två avsnörningar. Det är ett materialfel.
  - Bästa förbandet ger cirka 0,11 blod/h, alltså döden efter cirka 2,6 h från blod 0,68. Det stämmer med mätningen.
- Gaffatejp: nej.
- Lösningen enligt skeptikern: som ovan. Att bara sänka syLak till 1 lämnar spärren kvar och räcker inte.
- Balans: nej för (a) och (b). Bara (c) hör till Balansen.
- Björn: nej för (a). För (b) ja, om sömnaden alls ska kräva en nivå av Läkekonst.

### 2. Dokumentet säger speltimmar, koden räknar riktiga timmar (fel i dokumentet)

**Vad:** Blödningen i detalj (fliken Människan) säger: "Tiderna nedan är spelets timmar (en speltimme är ungefär tio sekunder i verkligheten)". Där står också målet att ett stort sår utan vård dödar "inom några speltimmar". Koden räknar HALSA.blodTim, levrar, avsnoraTim, blodTillbaka, infTim och infMotTim i riktiga timmar. Ett skärsår 0,6 dödar efter 1,77 h riktig tid, cirka 26 dygn i spelet. Förra testet räknade fel på samma sätt.

**Orsak:** typer.ts:10 (HOUR_S = 3600). Vårdens egna tider är riktiga minuter (VARD tid 1–10, Arbetstider).

**Lösning:** Koden är den som går ihop: med speltimmar skulle ingen vård på 1–5 riktiga minuter hinna fram. Meningen i Blödningen i detalj skrivs om till riktiga timmar, med vad det blir i spelet ("ett stort sår utan vård dödar inom ett par riktiga timmar, två till fyra veckor i spelet").

**Skeptikerns dom:**
- Håller: ja.
- Varför: typer.ts:10, och vårdtiderna är i riktiga minuter.
- Gaffatejp: nej.
- Lösningen enligt skeptikern: dokumentet skrivs om.
- Balans: nej.
- Björn: ja. Han bekräftar att tiderna är riktiga timmar.

### 3. SJUK.barnMot dubbelräknar barnens dödlighet (fel)

**Vad:** Ett barn på två år med god näring dör i magsjuka i 47 % av fallen (dokumentet 8 %), i mässling 54 % (10 %), i lunginflammation 45 % (20 %), i svampförgiftning 83 % (40 %) och i koppor 55 % (33 %). Förra testet gav exakt dokumentets tal. I byarna dog två tvååringar i magsjuka och en ettåring i svampförgiftning.

**Orsak:** farlighet() (sjukdom.ts:126–130) ställer redan sjukdomens takt mot d.dod.barn för den som är under ALDER.smabarn (3 år). Motståndet (sjukdom.ts:246) multipliceras sedan med SJUK.barnMot 0,5 för den som är under ALDER.barnsjuk (5 år). Det blir två gånger samma sak, med två olika åldersgränser.

**Lösning:** Ett ställe för åldern. farlighet() får `a < ALDER.barnsjuk` i stället för ALDER.smabarn, och dess `vanligt` räknar med barnets motstånd: `vanligt = (1 + (SJUK.vila − 1) / 3) × (a < ALDER.barnsjuk ? SJUK.barnMot : 1)`. Då ger tabellen dokumentets dödlighet per ålder av sig själv, och barnMot gör bara sjukdomen längre för barnet. Det enklare alternativet är SJUK.barnMot 0,5 → 1. Målet i steg 15.1.112 (barnadödligheten mellan hälften och dubbelt av den före steget) mäts sedan i Balansen.

**Skeptikerns dom:**
- Håller: ja.
- Varför: med 300 fall per rad, magsjuka/svamp/lunginflammation/mässling:

  | | Barn 2 år | Barn 4 år |
  |---|---|---|
  | Koden nu | 48/85/45/54 % | 0/60/22/28 % |
  | barnMot 1 | 0/31/5/0 % | 0/0/0/0 % |

  Kalibreringen ligger alltså också lite under dokumentet utan barnMot (vuxna svamp 0 % mot 15 %).
- Gaffatejp: nej.
- Lösningen enligt skeptikern: åldern räknas på ett ställe, som ovan.
- Balans: nej.
- Björn: ja. Hur ska 3–4-åringar ha det?

### 4. Dödsorsaken säger inte vad som hände för björnen och jakten (fult)

**Vad:** Frörhild 49, Ranunn 18 och Sterndis 45 dog av björnens klor, och Elaug 14 och Alstig 12 i en strid med ett vildsvin. Alla står bara "av blodförlust". Följden, guden och räknaren blir dödens och inte björnens.

**Orsak:** liv.ts:157–159 använder efter bara när raden i DODSORSAKER har texten. Den finns för varg, rovare och drap, men inte för bjorn, jakt och olycka.

**Lösning:** Raderna bjorn, jakt och olycka i DODSORSAKER (liv.ts) får efter: "efter björnens anfall", "efter en strid med ett vildsvin" (jakt) och "efter en olycka". Gärna också en vakt i testerna som larmar när en orsak som kan stå som sårets o saknar efter.

**Skeptikerns dom:**
- Håller: ja.
- Varför: raderna har efter vid liv.ts:126, 131 och 133, men inte vid 112, 123 och 127.
- Gaffatejp: nej (registerrader).
- Lösningen enligt skeptikern: som ovan.
- Balans: nej.
- Björn: nej.

### 5. Barn under 14 dör på jakt mot vildsvin (fel, delvis)

**Vad:** Alstig 12 dog med ett tjugotal skärsår från jakten, och Elaug 11 dog "under en jakt", båda i by 1-5. Elaug 14 i 1-20 är samma person i en annan körning, och 14 räknas som vuxen.

**Orsak:** Raden barn (val.ts:933) låter barnet hjälpa till med samma nivå 6-rader som de vuxna. Raderna mat och egenMat (val.ts:994, 998) väljer handlingen ur WORK-slingan (val.ts:1381), som inte har något åldersvillkor. Andra farliga rader har `c.a < ALDER.vuxen` (slakt val.ts:898, vittja 973, fält 966). vildsvinAnfaller (jakt.ts:312–318) startar då en strid ensam mot vildsvinet.

**Lösning:** Det farliga arbetet får ett åldersvillkor på handlingen, som de andra farliga raderna, i stället för ett särfall i jakten: `minAlder: ALDER.vuxen` på jakt i ACTS, läst av WORK-slingan. Alternativet är att faran räknas in i poängen med en ålderfaktor. Björn avgör om barn ska följa med på småvilt.

**Skeptikerns dom:**
- Håller: delvis. Bara två av de döda var barn.
- Varför: val.ts:933, 994, 998 och 1381. I åtta riktiga timmar i tre -ny-byar jagade inget barn, så det är ovanligt.
- Gaffatejp: nej, om villkoret ligger på handlingen.
- Lösningen enligt skeptikern: åldern som krav på handlingen i ACTS, eller farans pris i poängen.
- Balans: nej.
- Björn: ja. Ska barn under 14 jaga med de vuxna?

### 6. "Av ålderdom" vid 43 år (fult)

**Vad:** Tärningen för kroppen som slits ut kallas 'alderdom' för alla från 5 år. I byarna dog 43- och 49-åringar "av ålderdom". Chansen är 0,37 % per år i spelet vid 43 år och 0,69 % vid 49.

**Orsak:** steg.ts:849–850 (steg 15.1.111).

**Lösning:** Dödsorsaken väljs efter åldern: under ALDER.gammal (60) blir det en ny rad i DODSORSAKER, 'kroppen' ("när kroppen gav upp", sorg som sjukdom), och från 60 'alderdom'. Det kan också tas upp med Björn om Gompertz-termen alls ska ge dödsfall före ålderdomen.

**Skeptikerns dom:**
- Håller: ja.
- Varför: steg.ts:848–849.
- Gaffatejp: nej.
- Lösningen enligt skeptikern: texten väljs efter åldern.
- Balans: nej.
- Björn: ja.

### Småsaker

- strid.ts:120 nämner HALSA.stridBlod, som är borttaget. Kommentaren rättas.
- VARD.trycka.text (halsa.ts:730) och vardVal (halsa.ts:867) säger "så att det slutar blöda", men på ett stort sår halverar trycket bara flödet. Texten blir "Trycker på såret så att det blöder mindre".
- Att sätta benet misslyckades i 7 av 10 fall i byarna. Raden har risken 40 % × (1 − Läk/10), alltså högst 40 %. Underlaget är litet, och det följs i Balansen.

### För fasens Balans (pekar det mot att för många dör?)

Det totala antalet döda är oförändrat (0,17 per by och år i spelet), och folket höll sig (62 → 60 på 120 byår, 26 födda). Men döden av sår kommer nu nästan bara ur fel 1. Varje stort sår är dödligt, så en björn eller ett öppet benbrott dödar, och by 1 halverades (10 → 5) efter ett björnanfall. Barnens sjukdomsdöd kommer ur fel 3. Rätta fel 1 och 3 före Balansen; annars balanseras ett fel bort med balanstal.

## Bilder

Inga. Delen bad inte om skärmbilder, och det som mättes syns i siffrorna och inte på kartan.
