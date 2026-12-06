# Husen (16.3) och det nya i 16.1–16.2, på varld af490b34 (inte publicerad)

Granskat 6 december 2026 av workflow-chatten. Koden ändrades inte. Allt kördes i en kopia utanför repot.

## 1. Scenarierna för husen

- 23 av 24 scenarier för 16.3 och de närmaste systemen är gröna:
  - finhet, finbrist, pynt, mattor
  - kokrum, husrum, husform, flygel
  - klining, klinplan
  - golvslag, golvval, golvmonster
  - malarfarg, malning, snideri, prydnad, malapryd
  - lerstig, vagtid, vagnytta, stenvag, myrvag
  - byggnader, familjehus
- **stenfot** är rött: byn väljer timmer, inte stenfot. Det är frågan v548b.
- **klinplan** tar 19 s processortid och borde märkas `lang: true` (steg 16.1.186).

## 2. Husen i byarna

Mätskriptet är `granskning/workflow/skript/hus16/hus16-en.ts`.

Byarna:
- tre sparade testbyar (1-45, 1511-45 och 4634-45) som fortsatte 12 dygn med den nya koden (12 år i spelet);
- fyra nya byar (1001, 8920, 16839 och 24758) i 40 dygn (40 år i spelet).

| Det som ska hända | Hände det? |
|---|---|
| Hus av flera rektanglar (16.3.4, 16.3.7, 16.3.8) | Ja, i alla fem byar som byggde nytt. Både L-hus och hus med tre till fem rektanglar. |
| Kök som eget rum (16.3.5, 16.3.6) | Ja, i fyra av sju byar. Köket ligger i familjehusen, och i två sovsalar som först var familjehus. |
| Golvets kvalitet (16.3.15) | Ja. De flesta golvrutor blev normala eller bra, och några fina eller usla. |
| Lergolv (16.3.13, 16.3.14) | Ja, i en by (16839), i förrådshusen. |
| Stengolv och stenfot | Nej. Ingen by kunde Byggsten, och stenfoten är frågan v548b. |
| Klinade väggar (16.3.11, 16.3.12) | **Nej, i ingen by**, fast 2–4 personer kunde Lerklining i fem byar. Se avsnitt 4. |
| Stockvägar (16.3.23–16.3.25) | **Nej, 0 vägar i alla sju byar**, fast 2–3 personer kunde Stockväg och vägnyttans minne hade 10 000–21 000 rutor. Se frågan wf64. |
| Mattor, målning, snideri, prydnader (16.3.3, 16.3.17–16.3.21) | Nej. Ingen by kunde Färgning eller hade en vävstol eller snickarbänk inom tiden. Det säger inget om koden, eftersom scenarierna visar att det fungerar. |

Utanför husen: de nya byarna var små efter 40 dygn (1, 3, 4 och 4 invånare), och 4634 hade 1 invånare kvar. Det är fasens Balans och inget som utreds här.

## 3. Koden i 16.3 jämförd med stegen

En agent jämförde stegen med koden, och jag kontrollerade de viktigaste fynden själv. Alla blev steg:

- 16.1.182: köket tappar sin funktion medan en golvruta byts.
- 16.1.183: ett hus byggt runt något kan aldrig få ett bättre golv eller klinade väggar.
- 16.1.184: en väg utanför dörren hindrar prydnaderna.
- 16.1.185: trädkronorna och stubbarna räknas runt den yttre rektangeln.

Agenten hittade också att vägarna nästan aldrig lönar sig utom över myren, eftersom snö och lera bromsar bara 5 %. Byarna bekräftar det. Det är en fråga till Björn (wf64).

## 4. Varför ingen klinar

Körningen gick med by 1-45 i 12 dygn (12 år i spelet). Skriptet är `granskning/workflow/skript/hus16/klinprov.ts`.

- Under 108 timmar kunde någon Lerklining och byn hade lera.
- Under alla 108 timmarna hade byn också egna byggbehov: torkhuset och en verkstad. De planerades aldrig.
- Förbättringarna görs bara när byn inget annat behov har (`stepByggplan`, byggplan.ts:1161). Därför kom kliningen aldrig i tur.
- Samma sak stoppar bättre golv, stenväggar och vägar i den byn.

Frågan wf65 på sidan Frågor och val gäller det här. Torkhuset är också steg 16.1.183 (ett hus byggt runt något avvisas).

## 5. Det nya i 16.1 och 16.2: arbetsflödet

Arbetsflödet hade sex granskare och sex skeptiker och gick igenom 194 commits. Skriptet ligger under `/root/.claude/.../workflows/scripts/fas16-nya-delar-*.js`; det är inte sparat i repot.

- Steg som bara ändrar bild, text eller test hoppades över. De står i listan nedan.
- Fynden: 21. Två motbevisades, så 19 står kvar.
- 17 av dem blev steg 16.1.187–16.1.204, utom 16.1.186, som är klinplan från 16.3.
- Frågan wf66 gäller vilan vid elden.
- 16.1.61 och den andra halvan av 16.1.83 motbevisades.

- ✓ **16.1.2** (bugg, saker), `src/sim/val.ts:1761 (raden be i FRITID), src/sim/handlingar.ts:214, src/sim/val.ts:359`: Bikten i raden be (val.ts:1761) returnerar före kravet ljust() och sätter ingen plats. Därför blir platsen spotFor(s,'be',p), alltså en skogsruta utanför byn (ACTS.be saknar plats, platsFor tar 'skog'). Steg 16.1.2 tog bort nar: 'dag' från raden. Nu går en troende med skuld i en by med präst och sträng tro (forlat < 50) ut i mörka skogen på natten för att bikta sig, mot stegets krav på ljus och på att ingen går utanför byns område.
- ✓ **16.1.4 / 16.1.5** (bugg, trolig), `src/sim/val.ts:1175 (prova i valjTask), src/sim/ljus.ts:148 (behoverLjus)`: Undantaget i 16.1.5 (val.ts:1175: kanLysa && iByn) gäller också platser inne i ett hus, eftersom iByn räknar husen till byns område. Facklan tänds dock aldrig i ett rum (behoverLjus i ljus.ts:148 ger false där), och facklaVal tänder bara talgljus som redan står i rummet. En inne-rad med plats i ett mörkt rum utan talgljus eller brinnande härd väljs alltså på natten och görs i mörker. Spärren nattMorkt kringgås.
- ✓ **16.1.4** (onodig_kod, saker), `src/sim/val.ts:1136`: Villkoret !(r.ute && nar === 'natt') i radGaller (val.ts:1136) gör ingenting, eftersom alla 21 rader med ute: true också har nar: 'dag', som steg 16.1.4 kräver. Fälten ute och nar: 'dag' säger samma sak två gånger. Spelet blir inte fel av det, men en av vägarna bör tas bort, till exempel villkoret i radGaller eller nar: 'dag' på ute-raderna.
- ✓ **16.1.57** (bugg, trolig), `src/sim/byhandling.ts:189 och 259-276 (uppdragAffar)`: uppdragAffar saknar ett avdrag för egna färder (och andra byars) som redan är på väg till samma utlysta uppdrag eller ruin, alltså en motsvarighet till gruvVantat. Sedan steg 16.1.57 kan byn därför skicka en andra färd så fort den har 4 lediga vuxna (kanSkicka med barare 2). Den kommer fram till en tömd belöning eller ruin (raduppdrag_tomt) och har då kostat bärare, mat och dygn för ingenting.
- ✓ **16.1.52** (gor_inte_som_dokumentet, trolig), `src/sim/framtradande.ts:154 (forelasLar)`: forelasLar höjer åhörarens färdighet direkt och går förbi ova och mastareKrok. Når åhöraren 16 eller mer genom en föreläsning blir hen aldrig mästare: ingen titel, ingen notis och ingen forstaMastare, inte heller vid övning senare, eftersom gränsen redan är passerad. Det går emot steg 16.1.52.
- ✗ (motbevisat) **16.1.61** (annat, trolig), `src/sim/fardresa.ts:64 (fardPlan) och 112-114 (fardRisk)`: Commiten säger att spelet inte ändras och att samma-kollen ska visa samma byar. Före steget anropade fardRisk sackarFor utan tak, med har = Infinity, och satte sedan bar = max(0, …). Nu får också prognosen taket floor(bar / vV). När en lång, torr väg kräver fler säckar än bärarna orkar ger prognosen därför färre säckar, mer törst och en annan kostnad och dödsandel. Det gör att byarnas val av färder ändras. Ändringen är rimlig, eftersom prognosen nu räknar som packningen, men facit och samma-kollen bör väntas visa en annan utveckling och inte samma byar. Skeptikern: Taket i sackarFor är min(n*RESA.sackar, floor(har)). I fardRisk finns ingen last, så har = floor(n*(RESA.hander 20 (+ rygg 20))/vikt 2) = minst 10n. RESA.sackar är 2 per resenär, så taket blir 2n och det nya taket på 10n biter aldrig. Det andra som ändrats är också lika: vagDygn har 'fots' och t0 = s.now som standard, packaMat har t = s.now som standard, och bar räknas på samma sätt. Prognosen ändras alltså inte, och commitens påstående att spelet inte ändras håller på den här punkten.
- ✓ **16.1.54** (onodig_kod, trolig), `src/sim/vacktskog.ts:64 och src/sim/vattenho.ts:33`: Steg 16.1.54 samlade testet för om en ruta ligger i en hage i hagruta.ts. Tre kopior står ändå kvar: i vacktskog.ts:64 (inline i fri, samma test som vidHage), i vattenho.ts:33 (en lokal iHagen med samma kropp som inneIHage) och i djurflykt.ts:56 (inline, samma test som inneIHage). Ändras testet i hagruta.ts räknar de olika.
- ✓ **16.1.71** (bugg, saker), `src/sim/forradsmal.ts:202`: forradsmal.ts:202 använder !!p.tek?.kniv, som är sant så fort någon har kommit en bit på väg mot kniven (tek är 0–1). Då får remsan målet en per invånare innan någon kan skära dem. Det bör vara knows(p,'kniv').
- ✓ **16.1.80 (tillsammans med 16.1.83)** (bugg, saker), `src/sim/baner.ts:130 och src/sim/baner.ts:139`: När en rövare tar banret kopieras det till ett gästting, och tillbaka till byn blir det ett nytt ting. Båda kopiorna tar med flagga och q men inte fargMal. Tar rövarna banret innan alla färgbad är gjorda, får byn tillbaka ett baner utan fargMal. banerAttFarga (farg.ts) ser det då aldrig igen, och flaggan förblir ofärgad eller halvfärgad för alltid.
- ✓ **16.1.83** (gor_inte_som_dokumentet, trolig), `src/sim/flagga.ts:95`: flaggFarger räknar bara de färgväxter som ligger i förrådet när banret vävs, inte dem byn kan skaffa, som dokumentet säger. En tillfälligt tom hög ger därför en ofärgad flagga för alltid.
- ✗ (motbevisat) **16.1.83** (hander_aldrig, osaker), `src/sim/farg.ts:130-131`: För banret är anseendet noll. Värdet delas med grundvarde('baner'), så det som återstår är främst den enskildes smak för färgen. Den som ogillar färgen får en poäng under noll och badar aldrig banret. Ett eget ofärgat plagg har dessutom anseendet (vAns 10) och vinner över banret i samma fargVal. Ingenting i poängen säger att byn vill ha sin flagga färdig. Banret blir därför troligen sällan färgat i en vanlig by. Det bör mätas med statistiken fargatBaner. Skeptikern: Poängen för banret är byggd som mattans: inget anseende, smak plus värde minus kostnad. Dokumentet säger 'färgas vid örtköket som mattan'. För den som inte har någon smak för färgen är smaken 0, och värdetermen vVarde*badVarde/grundvarde('baner') är positiv. Kostnaden är liten när växterna inte är mat. Poängen är alltså oftast över noll, och banret badas när personens egna plagg redan är färgade. Ett eget ofärgat plagg går först, men det gäller mattan likadant och är det dokumentet beskriver. Att banret 'troligen sällan' blir färgat är en gissning utan mätning, och dokumentet kräver inte att byn vill ha flaggan färdig. Fyndet är inte styrkt.
- ✓ **16.1.72 och 16.1.73 (samma skalfel kvar på ett annat ställe)** (bugg, trolig), `src/sim/byggplan.ts:759`: I husköpet delas skillnaden i handel fortfarande med 100, fast färdigheten går upp till 20. Därför betyder skickligheten bara en femtedel av det den ska för priset (PLAN.prisSkill). Felet är äldre än stegen, men det är samma fel som de rättade, och det blev kvar.
- ✓ **16.1.125** (bugg, saker), `src/sim/rykten.ts:321 (med rykten.ts:361-363)`: barsarkagang fick prestation: true i 16.1.125 för att kunna bli en bedrift som en bildsten kan resas om. Flaggan styr också avundsjukan i relEffekt. Intrycket barsark är negativt (op -10), och därför vänds det för rivaler och dem med låg empati: deras relation till bärsärken stiger med +10*d, och de får samtidigt tanken 'avundsjuk'. Det är tvärtom mot vad intrycket betyder. Med vikten 0.4 kan bärsärkagången dessutom tränga undan en tidigare bedrift med lägre vikt i p.bedrift, till exempel smidde eller seger. Avundsjukan borde bara gälla intryck med positivt tecken, eller så borde bildstenens motiv väljas utan prestation-flaggan.
- ✓ **16.1.118** (bugg, trolig), `src/sim/vagval.ts:120 (med vagval.ts:149 och grannat.ts:23)`: I narmasteMal innehåller km alla mål. sok räknar därför målets billiga kostnad, utan vadet, på varje målruta som sökningen passerar, inte bara på den ruta där vägen slutar. En by som ligger på en flodruta blir då ett gratis vadställe för vägar till andra byar. Sökningen kan välja en väg genom den byn som egentligen är dyrare, och den kan hitta andra grannar, eller grannar i en annan omfattning, än den riktiga kostnaden skulle ge. gangKostnad räknar om kostnaden med vadet på mellanrutan, och listan sorteras efter den, så den sparade kostnaden och ordningen stämmer med den sparade vägen. Men vägen och urvalet av de GRANNAT.antal närmaste kan bli fel. Det berör grannätet (grannat.ts:23).
- ✓ **16.1.118** (gor_inte_som_dokumentet, trolig), `src/sim/resa.ts:435`: vagDygn räknar fortfarande flodens vadkostnad på vägens sista ruta (målbyn), medan gaLangs och vägvalet (billigasteVag och gangKostnad) använder malKostnad där. För en målby på en flodruta, utom i istiden, räknar planen för färder och sällskap därför med upp till flodNedre/gangPerDygn = 6/8 dygn för mycket (3/8 i det övre loppet, delat med ledens fart). Det är ungefär 0,75 dygn, och ett dygn är ett år i spelet. Den tiden påverkar dygnen och utanBete, och därmed maten och vattnet som packas. Planen och gången räknar olika.
- ✓ **16.1.163** (bugg, trolig), `src/sim/hage.ts:242-246 och 257-266`: Ett löst djur (utan hage) som strövar får ett mål upp till tre rutor bort (loståg med TAM.strovR, och 3 rutor i båda leden mot byn när det är längre bort än HAGE.fri). Bara slutrutan prövas med blocked, och betesdjurSteg går sedan rakt dit utan att pröva rutorna emellan. Djuret kan därför gå genom en husvägg eller över vatten som ligger mellan. Staket prövas inte alls, varken på vägen eller vid målet, men det gjorde det inte förut heller.
- ✓ **16.1.159** (onodig_kod, saker), `src/sim/stationer.ts:79`: STATION.flyttMin (15) läses inte någonstans sedan 16.1.159 ersatte projektet flyttStation med baraStation och taIsar. Bara definitionen i stationer.ts:79 och kommentaren på raden ovan är kvar, och talet syns i npm run talen.
- ✓ **16.1.140** (gor_inte_som_dokumentet, osaker), `src/sim/handlingar.ts:179, 203, 204`: Steget ska ge lugn till samtal, berättelser (att lyssna), att äta och handarbete. Commiten ger det också till varma (Värmer sig vid elden), svalka och titta, som inget av det steget räknar upp. Den som värmer sig vid elden, svalkar sig eller tittar på matchen vilar därför med restLugn 0,05 i stället för restVila 0,19, ungefär en fjärdedel så fort. Det står varken i steget eller i commitmeddelandet.
- ✓ **16.1.163** (gor_inte_som_dokumentet, osaker), `src/sim/hage.ts:212 och src/sim/tamdjur.ts:59 (Tamdjur.mal)`: Målet saknar until. Hur länge ett mätt djur står kvar avgörs av chansen att ströva (TAM.strova per timme), och inte av en tid som sätts när djuret kommit fram, som dokumentet säger. Ett hungrigt djur får dessutom ett nytt betesmål varje timme, också när det redan är på väg. Följden för spelet är liten men går emot dokumentets d.mal = { x, y, until }.
- ✓ **16.1.154** (bugg, osaker), `src/sim/fangelse.ts:92 och 97`: fangelseAkut ger behov bara när fängelse saknas eller alla är fulla. Ett befintligt fängelse med färre platser än de hårda domarna och tagna fångarna kräver planeras därför inte i förväg, fast steget skulle rätta just det ('byggs ut först när det redan är fullt'). När det är fullt räknas plats som hela antalet (fangelsePlatser) och inte de platser som saknas. Byggplanen läser plats som det som behövs till, både i ett nytt hus och i en utbyggnad, så ett fullt fängelse utan nya domar vill ha lika många platser till som det redan har.
- ✓ **16.1.169 / 16.1.175** (annat, osaker), `src/sim/lager.ts:762-764 och src/sim/lager.ts:701-705`: Samma fråga, hur ofta ett slag hämtas, räknas på två sätt. oftaHamtas (lager.ts:701-705), som zonVarde använder när lagret väljs, räknar per hög (förbrukningen delad med rutaOf) och jämför med det vanligaste slaget bland alla slag. ordning (lager.ts:762-764), som väljer ruta inne i lagret, räknar i hela saker utan rutaOf och jämför bara med de slag som lagret tar emot. Måtten skiljer sig alltså både i enhet och i vad de jämförs med. Ett slag med små eller stora högar kan därför räknas som sällan hämtat när lagret väljs men som ofta hämtat när rutan väljs, eller tvärtom. ordning borde använda oftaHamtas, eller en gemensam funktion med en parameter för vilka slag som jämförs.

## 6. Inskrivet

- **Färdplanen:** steg 16.3.29–16.3.51, sist i 16.3 (först lagda som 16.1.182–16.1.204 och flyttade efter Björns besked).
- **Frågor och val, version 82, systemet "16.3 Husen och det nya i fas 16":**
  - wf64: vägarna;
  - wf65: förbättringarna som väntar på ett hus som inte byggs;
  - wf66: vilan vid elden.


## 7. Björns svar (6 december)

- wf64 (vägarna): vägen gör gången fortare, och all annan fart är oförändrad. Leran bromsar lagom som den gör i dag. Det blev steg 16.3.52, och avsnittet Stockvägen är omskrivet.
- wf65 (förbättringarna): ett behov som inte går att bygga nu hindrar inte förbättringarna. Det blev steg 16.3.53, och avsnittet Byn stannar aldrig är omskrivet.
- wf66 (vilan): allt man gör vaken vilar långsamt. Koden gör redan så, så det blev inget steg; texten i 16.1.140 är omskriven.

Frågorna är borttagna från sidan (version 83).

Numren i avsnitt 3 och 5 (16.1.18x–16.1.20x) motsvarar 16.3.(n − 153).
