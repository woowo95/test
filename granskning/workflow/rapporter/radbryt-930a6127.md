# Radbrytningarna (7 december 2026, kod 930a6127 på varld)

Arbetsflödet `skript/radbryt/radbryt-workflow.js` (run wf_74dc9cb1-d28, 12 agenter, drygt 6,5 timmar klocktid) letade efter texter som bryts nästan ord för ord fast det finns plats, följde dem till stilen och prövade rättningar med en skeptiker.

**26 fynd.** Rättningarna blev stegen 16.3.66–16.3.80 i Färdplanen. Två utseendefrågor står på sidan Frågor och val (rb1 Förmögenhetens kolumner, rb2 den stora vågen i Seder).

## Stegen

| Steg | Orsak | Prövning |
|---|---|---|
| 16.3.66 | `.kv dd` är alltid flex (template.html:425) | höll (orsak 0) |
| 16.3.67 | `.kv` etikettkolumn fast 100 px (:417) | höll (1, 5, 15, 20) |
| 16.3.68 | `.panel.ruta` fast 300 px (:163) | höll (5) |
| 16.3.69 | stycken i `.phead` bredvid ?-knappen | höll (2, bättre i strukturen) |
| 16.3.70 | `.tinfo .tank` två kolumner, 3–4 celler | höll (3, 9) |
| 16.3.71 | `.rels.andlista` tron i smal sista kolumn | höll (6) |
| 16.3.72 | `.thoughts` värdet krymper | höll (8) |
| 16.3.73 | samtal saknas i ENHET | höll (13, 18) |
| 16.3.74 | `.grafaxlar` utan wrap | höll (12) |
| 16.3.75 | `.skador` auto-kolumn | föll, skeptikerns bättre regel (14) |
| 16.3.76 | `.kv.smal` i smal `.ruta` | höll (16) |
| 16.3.77 | `.tip` fast 210 px | föll, skeptikerns bättre regel (11) |
| 16.3.78 | `.nyTestby` | föll, skeptikerns bättre regel (10) |
| 16.3.79 | `.pf.stor` 160 px i mobilen | 7 föll (träffade datorn), 19 höll; gränsen mäts om |
| 16.3.80 | vakten ordvis i RADBRYTVAKTER | ny, så att det inte kommer tillbaka |
| fråga rb1 | `.agtab` rubrikorden | höll, ingen CSS räcker (4) |
| fråga rb2 | `.sedvag` gräns 320 px | höll, ändrar utseendet (17) |

## Vad som täcktes

### flikar

- Seder (dator och mobil): listan, utfälld (? och ▸, en och tre i gruppen), personer (Faar, Halunn) öppnade från listan
- Styre / Styret: listan, utfälld (Legitimitet med flera), omröstningarna, Maktens seder, person (Torhild) öppnad
- Styre / Lagar och påbud: listan, utfälld, Budget
- Tro: listan, utfälld, De troende, Upplevelser, Andligheten i byn, person (Halunn) öppnad
- Teknik: trädet, teckenförklaringen, ? utfällt, fyra valda tekniker (korg, rep, orte, fyrfat) med rutan under trädet
- Krönikan: Händelser (med år och personlänkar), Skrifter, Fritid, och alla kategorier (Bara det viktiga, Liv, Styre, Strid, Tro, Bygge och uppfinningar, Motgångar, Handel och grannar, Allt) med en händelse öppnad i #ruta
- Byns tal: Graferna (ihopfällda och utfällda), Byn över tid (kartan och färgerna)
- Omvärlden: Världskartan (listan över byar i panelen), Grannarna, Handlarna, Räderna, Försvaret, Uppdragen (med världskartan stängd), och personer öppnade från Försvaret
- Skript: /home/user/wf-sar/src/test/rb-flikar.ts och /home/user/wf-sar/src/test/rb-flikar2.ts; resultat i /tmp/claude-0/-home-user-test/83305725-47ce-525c-849f-73d62fd848ce/scratchpad/radbryt/flikar.json (nycklarna dator, mobil, dator2, mobil2) och bilderna i samma mapp

Inte nått:

- Världskartans egen sidoruta (.vkSida) för en vald by, ett sällskap eller en färd: den kräver ett tryck på kartans canvas. Jag såg bara tomtexten, som i mobilen går ut över högerkanten ('… en färd på' / 'kartan').
- Teknikens tidsknappar och fler tekniker än fyra; en teknik med lärling ('lärling hos …') syntes inte i testbyn
- Byns tal: varje tidsknapp (Allt, 1 år, 4 tidsåldrar) och ett drag längs grafen
- Krönikans Skrifter med innehåll (testbyn har inga skrifter) och bläddringen mellan år
- Styre: knapparna i Lagar och påbud (rösta, ändra) och 'Alla seder'-länken som byter flik
- Underflikarna i personrutan (Kropp, Saker, Människor, Kunskap och de andra) när den öppnas från flikarna. Den räknas som vänsterpanelen och fick bara Översikten.
- Grupperna med fällbara rader i Seder, där bara en kan vara öppen åt gången: jag öppnade bara den första och den tredje i varje grupp

### person

- person 6 Torhild (ledaren, Ålderkvinna, 43 år), dator och mobil: alla åtta underflikar (Översikt, Behov, Egenskaper, Hälsa, Saker, Människor, Kunskap, Händelser) med alla delar utfällda, allt [data-hjalp] utfällt och de fyra första [data-hjalp-grupp] var för sig (kroppsdelar, tekniker, relationer)
- person 21 Frörfrid (barn, 2 år), dator och mobil: samma genomgång
- person 9 Eborg den yngre (ung vuxen, 18 år), dator: samma genomgång
- person 3 Igik (den äldsta i byn 1-20, 43 år), dator: samma genomgång
- gäst -20 Tusgaut (handlaren, 48 år, by 1-40), dator och mobil: samma genomgång, vald med window.__byn.selectPerson eftersom gäster inte har något porträtt i raden
- huvudet (namn, binamn, fakta, märken, status och skälet utfällt) i alla flikar
- rålistan över allt som mätts: /tmp/claude-0/-home-user-test/83305725-47ce-525c-849f-73d62fd848ce/scratchpad/radbryt/person.json (222 vyer, 283 mätta texter, mest samma rels-text på varje rad); bilderna i /tmp/claude-0/-home-user-test/83305725-47ce-525c-849f-73d62fd848ce/scratchpad/radbryt/person/; skriptet /home/user/wf-sar/src/test/rb-person.ts

Inte nått:

- En riktigt gammal person: ingen i testbyarna 1-20 och 1-40 är över cirka 48 år
- En död eller utflyttad person ("Hen har lämnat byn", Dog …)
- Rövare som gäst; den andra gästen (-1000000198 Steborg) prövades inte
- Barnen 19 (Kolfast) och person 9 i mobilen; i mobilen bara 6, 21 och gästen
- [data-hjalp-grupp] efter de fyra första i varje flik (övriga kroppsdelar, tekniker och relationer)
- Rutan när musen hålls över ett porträtt i raden (#portTip): den hör till porträttraden, inte till personens ruta
- Tooltip och bubblor (title och bubbla.ts) som visas vid musen eller ett tryck
- Mobilens panel uppdragen till full höjd: panelen mättes i sin vanliga höjd (55vh) och rullades i stället

### rutor

- sidhuvudet: bubblan för året, tidsstaven och temperaturen (dator och mobil), för folket (mobil), och notisrutan som öppnas (dator)
- bubblan efter en bubbla vid högerkanten (blir den kvar smal? nej)
- förrådet till vänster (dator) och sakens ruta för 7 saker (Ärter, Lök, Ved, Sten, Liten lerkruka, Benflöjt, Hatt av halm)
- förrådets flik i mobilen: sakens ruta för 4 saker (Ärter, Rötter, Flinta, Rep)
- porträttraden: rutan när musen är över kortet för 4 personer på datorn och 6 i mobilen
- kartan på datorn: rutan i hörnet med musen över 113 sorters platser, varav 28 mätta (mark, högar, förrådshus, stationer, möbler, golv och väggar, folk)
- kartan, klick eller tryck: rutorna för förrådshus, På marken, Slöjdbänk och Halmbädd (dator), och för Hyddan, Igiks hus, Sjön, Björk och Gran (mobil)
- symbolerna i panelerna: bubblan för upp till 6 förklaringar per flik i Seder, Styre, Tro, Teknik och Grannar, på dator och mobil

Inte nått:

- Datorns egna förklaringar (title) när musen hålls över symboler i sidhuvudet, i förrådet och i panelerna: webbläsaren ritar dem själv, så de går inte att mäta eller fotografera. Bubblan, som visar samma text vid ett tryck, är mätt
- Bubblan för rikedomen, folket (bara dator) och notiserna: knapparna öppnar en flik i stället för att visa en bubbla
- Rutan i hörnet i mobilen (hoverBox.tryckt) efter ett tryck på kartan: trycket öppnade rutan för saken, och hörnrutan syntes inte i mätningen
- Porträtt 0 och 1 på datorn: rutan syntes inte när musen flyttades dit (de står under förrådet och notisrutan)
- Rutan i hörnet för en del platser på datorn: en ruta som öppnats tidigare täckte platsen
- Djur på kartan: inget djur träffades i rutnätet runt byn (natt i testbyn)
- Ingen bubbla från sakernas symboler ([data-sak]) i flikarna Krönikan, Byns tal och Omvärlden, och ingen sakruta öppnades därifrån
- Personens panel som öppnas när man klickar på en människa på kartan: det är ett annat område, så den mättes inte här

### ovrigt

- huvudvyn hela sidan: sidhuvudet, porträttraden, förrådet till vänster, knapparna nere till höger, runstenarna (dator, mobil, smal, bred)
- sidhuvudet (alla fyra)
- förrådet till vänster #owned (dator, smal)
- porträttraden #ports (alla fyra). Statusraden under porträttet bryts i mobilen ("Går / avsides" i kortet på 78 px), men det är en smal ruta och räknas som rätt.
- filtren 0–2 och förklaringen #legend (alla fyra)
- kugghjulet #installningar, frågan Ny by? och testläget på med hastigheter och testknappar (alla fyra)
- notiserna #notisRuta, frågan ta bort alla och en notis öppnad (alla fyra)
- krönikan: Händelser och kategorierna 1 och 3 (alla fyra)
- Omvärlden: grannar, handlare, räder, försvar och uppdrag (alla fyra)
- världskartan: helskärm, krönikan (details öppen), by 2 med alla sex flikarna (översikt, folket, styre, kunskap, historia, förbindelser), by 4 och 8 i översikt, två färder (handlare), tipsrutan utan val (alla fyra)
- förrådets flik via #calRik (alla fyra)
- Bynstal via #calFolk (alla fyra)

Inte nått:

- förrådet till vänster i mobilen (390 och 430): #owned visas inte där. Förrådet nås som flik via #calRik, och den är täckt.
- krönikan, en skrift öppnad: den sparade byn har ingen [data-kskrift] i fliken
- rapporten Det här är konstigt (förstoringsglaset med textfält): knappen [data-konstig] fanns inte i krönikan i den sparade byn, troligen bara i testläget eller i andra flikar
- rutan Välkommen tillbaka och ikappräkningen (#overlay): går inte att få fram med den sparade byn utan att spola den verkliga tiden
- knappen Följ (#followChip): syntes inte efter tryck på ett porträtt, så knapparna nere till höger mättes bara i huvudvyn
- världskartan, sällskap: det enda sällskapet (id 1) är hemma och ger ingen ruta. Två färder mättes i stället.
- Mätningen tog först med innehållet i världskartans stängda krönika (details.vkKronika, li 32 px breda). Det var falsklarm, eftersom innehållet inte syns när den är stängd. Skriptet döljer nu innehållet i stängda details innan det mäter, och den öppna krönikan bryts rätt.

## Orsakerna och skeptikernas domar

### 0. .kv dd är alltid display:flex, så text och symboler blir egna flexbitar

- Källa: src/template.html:425 `.kv dd { display: flex; align-items: center; gap: 8px }`. Texten från src/ui/skaffas.ts:99 (`Görs av ${ikon…}${verktyg}${tek}`) blir tre anonyma flexbitar: texten före ikonen, ikonen och texten efter. De delar på ddns 140 px, och varje bit bryts för sig (40–70 px). Flex behövs bara när dd har en stapel (.bar från hjalp.ts:46, eller .sbar från mittStapel i hjalp.ts:127), som ska växa med flex:1 (rad 426). Att regeln gäller alla dd har redan gett lappar för särfall: .kv.fam dd {display:block} (rad 427), .kv dd.rader (262) och .kv dd.helrad (261).
- Orsak: Flex på en ruta med löptext gör varje textbit och varje inline-symbol till en egen kolumn, så texten flyter inte runt symbolen.
- Rättning: Byt regeln på rad 425 mot en generell regel: dd är vanligt block och flex bara när den har en stapel:
.kv dd { margin: 0; font-variant-numeric: tabular-nums; }
.kv dd:has(> .bar, > .sbar) { display: flex; align-items: center; gap: 8px; }
.kv dd > img, .kv dd .sakval img { vertical-align: middle; }
Därefter behövs inte .kv.fam dd {display:block} (427) och display:block i .kv dd.rader och .kv dd.helrad. Prövat med pg.addStyleTag (`.kv dd:not(:has(> .bar, > .sbar)) { display: block }`) i src/test/rb-ratt0-alla.ts.
- Före: Benflöjt 1 fynd (ordvis + plats_bredvid, 7 rader), Halmhatt 1 fynd ('Görs av · Korg' på 2 rader); likadant på dator och mobil. Bara den här rättningen: båda 0.
- Efter: Benflöjt 0, Halmhatt 0 på dator och mobil. Skaffas-raden tar 3 rader i stället för 7 ('Görs av [ikon] med / kniven eller en flinta · / Benflöjt'). På bilderna ser värdet med vågen, ägaren och skicket med stapeln likadana ut som förut. 'Görs av · Lerkruka' och 'Slaktar vilt med kniven' bryts fortfarande, men det är rätt: med ikonen är de bredare än ddns 155 px.
- Håller: True. Orsaken stämmer med koden. template.html:425 gör alla .kv dd till flex, och skaffas.ts:99 blandar text och en ikon i samma dd. Alla staplar i dd ligger som direkta barn: condBar och bar() ger .bar, hallBar och mittStapel ger .sbar. Därför fångar :has(> .bar, > .sbar) alla fall som behöver flex. Spelet använder redan :has (rad 395). Jag lade in rättningen i ett eget skript (src/test/rb-skeptik.ts) och mätte, med bilder, flikarna seder, styre, religion, teknik och grannar, personens om, egen, hälsa, saker och relationer, och rutorna eld, lager, hus och station, i mobilen och på datorn. Inga nya fynd, ingen ny rullning i sidled och ingen text utanför rutan (de varningar som finns fanns också före). Elden gick från 5 till 1 fynd på datorn: 'Förbrukning 0,6 ved i timmen (den blöta veden)' står nu på två rader i stället för fyra smala bitar. Benflöjten och Halmhatten blir rätt. Det enda som syns: mellanrummet mellan ikon och text, som var flexens gap på 8 px, blir textens mellanslag (t.ex. vid vågen före värdet), och källan har mellanslag där. Det är en generell regel som ersätter tre lappar, inte ett särfall.
- Bättre: Som föreslaget. Ta bort lapparna i samma commit: .kv.fam dd {display:block} (427), display:block i .kv dd.rader (262) och i .kv dd.helrad (261). Behåll grid-column i helrad. Kontrollera dd med bara hallCirkel (.kv.stk i lagret): på bilderna står cirkeln rätt med vertical-align:middle från .agtab .hall/inline-flex.

### 1. .kv har en fast första kolumn på 100 px

- Källa: src/template.html:417 `.kv { grid-template-columns: 100px minmax(0, 1fr) }`. Korta dt-ord ('Ålder', 'Yrke', 'Isen', 'Barn', 35–55 px) lämnar 45–65 px tomt på varje rad, och långa ('Temperament', 'Träffsäkerhet') får för lite plats. Det finns redan varianter för särfall: .kv.smal (260) och .kv.enrad (428) med max-content.
- Orsak: Den fasta bredden passar ingen av listorna: den är för bred för korta etiketter och för smal för långa.
- Rättning: Rad 417: `.kv { grid-template-columns: fit-content(40%) minmax(0, 1fr); }`. Första kolumnen blir lika bred som den längsta dt-texten i listan, högst 40 %. Raderna i samma dl står kvar i linje, eftersom kolumnen är gemensam. .kv.smal och .kv.enrad blir då nästan överflödiga och kan prövas bort.
- Före: Sjön 4 fynd (dator och mobil), stationen (Halmbädd) 1 fynd. I personens Översikt och Egenskaper ger mätningen 0 fynd på de här byarna, men bilden visar 45–60 px tomt i dt-kolumnen.
- Efter: Bara den här rättningen: sjön 3, stationen 0 ('Fjäderkudde, saknas' på en rad). I Översikt flyttar dd 30 px åt vänster, och 'Gör nu' och 'Hälsa' får plats. Ålderraden behöver 330 px och bryts fortfarande, men i två rader. I Egenskaper ryms 'Temperament' framför stapeln, och staplarna står kvar i linje. Det som är kvar i sjön ('233 (5 % av försöken)', 'Fångade fiskar') kommer av att den listan har en lång dt; 40 % är taket.
- Håller: True. Orsaken stämmer: rad 417 ger 100px. Varianterna .lang, .smal, .enrad, .stk och .ensam har högre specificitet och påverkas inte. På styrefliken (.kv.smal) var det 6 fynd före och 6 efter. På bilderna blir Översikten klart bättre i mobilen: Ålder får två rader i stället för tre, och Yrke och Gör nu ryms. Stationen blir 0 och elden bättre. Inga nya fynd, inget utanför rutan och ingen rullning i sidled i någon av de 14 vyerna, varken i mobilen eller på datorn. En sak blir sämre: varje dl får nu sin egen kolumnbredd, så två listor under varandra i samma ruta står inte längre i linje. I sjön börjar värdena under 'Just nu' vid cirka 103 px och under 'Sedan byn grundades' vid cirka 135 px (dator-05-alla-0.png). Det är smak, inte ett fel, och värt att säga till Björn.
- Bättre: Samma regel. Vill man att listorna i samma ruta står i linje kan de gemensamma listorna (sjön, elden) läggas i en enda dl med kvRubrik-raderna som helrad. Det behövs inte för den här rättningen.

### 2. .phead: hjälpknappen står i en egen flexkolumn i hela huvudets höjd

- Källa: src/template.html:392 `.phead { display: flex }` och 412 `.phead > .hjalp { margin-left: auto; flex: none }`. I hus.ts:84, station.ts:124 och sjöns ruta ligger rubriken och alla p i samma `<div>` bredvid knappen (hjalpKnapp). Knappen är 24 px plus gap 10 px, och när ikonen står först i sjön tar ikonen ytterligare 42 px. Kolumnen gäller alla rader, fast knappen bara står på rubrikens rad.
- Orsak: Flex lägger textblocket och knappen bredvid varandra i hela huvudets höjd, så alla rader under rubriken blir 35–75 px smalare än rutan.
- Rättning: En generell regel för huvuden med en knapp: rubriken och knappen står på första raden, resten under i hela bredden.
.phead:has(> .hjalp) { display: grid; grid-template-columns: auto minmax(0,1fr) auto; gap: 0; align-items: start; }
.phead:has(> .hjalp) > div { display: contents; }
.phead:has(> .hjalp) > div > * { grid-column: 1 / -1; }
.phead:has(> .hjalp) > div > :first-child { grid-column: 2; grid-row: 1; }
.phead:has(> .hjalp) > :first-child:not(div) { grid-column: 1; grid-row: 1; margin-right: 10px; }
.phead:has(> .hjalp) > .hjalp { grid-column: 3; grid-row: 1; margin-left: 10px; }
radavståndet måste vara 0 (gap: 0), annars ärvs 10 px mellan styckena från .phead.
- Före: Mätningen ger 0 fynd i huset och 4 i sjön (de 4 är .kv). Raderna är för korta för att räknas som 'plats_bredvid', men på bilden bryts beskrivningen i sjön på 3 rader och statusen i huset på 2.
- Efter: Sjön: beskrivningen på 2 rader i hela rutans bredd (dator och mobil). Huset: '11 sovplatser, håller värmen 64 %.' på en rad. Ikonen, rubriken och knappen står på samma rad som förut. I Halmbäddens status bryts 'Står inne.' fortfarande, eftersom texten är en aning för lång och text-wrap: pretty flyttar det sista ordparet. Det är rätt.
- Håller: True. Orsaken stämmer. hus.ts:84, station.ts:124, sjo.ts:38 och falt.ts:23 (faltOm ger knappen) lägger alla p i samma div bredvid hjälpknappen, och då blir texten 35–75 px smalare i hela huvudets höjd. På mina bilder står '11 sovplatser, håller värmen 64 %.' på en rad i stället för två (dator-07-alla-ruta-0.png). Halmbädden och elden ser rätt ut: ikonen, rubriken och ? står på första raden. Grannar (en tom div plus knappen) och lagret (bara h2) går också bra, och inget nytt fel syntes. Villkoret :has(> .hjalp) är inget särfall i praktiken. Jag hittade ingen phead utan knapp som har stycken i diven bredvid en ikon: tornadon har ikonen inne i h2, och sakerna har bara h2. Personens huvud (porträtt plus .phuvud) har ingen .hjalp och lämnas orört, vilket är rätt. Tricket med display:contents och raderna för första barnet är ändå skört: nästa ruta som lägger något först i diven, eller en ikon som är en div, får fel plats.
- Bättre: Hellre i strukturen än med display:contents: i hus.ts, station.ts, sjo.ts och falt.ts står bara ikonen, rubriken och knappen i .phead, och styckena flyttas efter .phead (som i lager.ts och eld.ts, där den redan bara håller rubriken). Då behövs ingen ny CSS, och flex-raden förblir som den är.

### 3. .tinfo .tank: ett rutnät med två kolumner men tre eller fyra barn per person

- Källa: src/template.html:324 `.tinfo .tank { display: grid; grid-template-columns: auto 1fr }`. src/ui/flikar/teknik.ts:92 ger per person pLink, bar(), <small>%</small> och ibland <small class="muted">lärling hos …/halvminne</small>, alltså 3–4 celler i ett rutnät med 2 kolumner.
- Orsak: Antalet celler per person stämmer inte med antalet kolumner, så varje person förskjuts en halv rad och kolumnerna står halvtomma.
- Rättning: Rad 324: `.tinfo .tank { grid-template-columns: auto minmax(40px, 1fr) auto; … } .tinfo .tank > small.muted { grid-column: 2 / -1; } .tinfo .tank > .plink { justify-self: start; }`. Namn, stapel och procent på en rad, och lärlingstexten under stapeln. Annars kan teknik.ts:92 lägga varje person i en egen `<div>` med display: contents, så att antalet celler inte spelar roll.
- Före: Mätningen ger 0 fynd, eftersom namnen är korta och varje cell har bara ett ord. Bilden visar 5 personer på cirka 9 halvtomma rader, med procenten under fel namn.
- Efter: 5 personer på 5 rader: namnet till vänster, stapeln i mitten och procenten högerställd (dator och mobil). Inget står utanför rutan.
- Håller: True. Orsaken stämmer. teknik.ts:92 ger 3–4 celler per person (pLink, .bar, small %, ibland small.muted) i ett rutnät med två kolumner (rad 324), så personerna förskjuts. Med tre kolumner och small.muted på grid-column 2 / -1 ställer auto-placeringen nästa namn på en ny rad i kolumn 1. Mobilbilden (mobil-07-alla-1.png) visar fem personer på fem rader med procenten högerställd. Teknikfliken hade samma tre eller fyra varningar för text utanför rutan före och efter, så rättningen gav inga nya. Den rättar det som faktiskt är fel och är ingen lapp.
- Bättre: Ännu robustare: lägg varje person i teknik.ts:92 i en egen <div style="display:contents"> eller gör raden till subgrid, så att antalet celler per person aldrig kan förskjuta rutnätet. CSS-rättningen räcker dock.

### 4. .agtab: rubrikerna Antal, Kvalitet och Skick bestämmer kolumnernas bredd

- Källa: src/ui/flikar/person.ts:240 ger rubrikerna 'Antal', 'Kvalitet' och 'Skick' som text. I src/template.html:329 har td:nth-child(2) width:100%, men tabellen räknar med rubrikernas minsta bredd: Antal 37 px, Kvalitet 58 px (cellerna är oftast tomma, ibland 'Slarvig') och Skick 36 px (cellen är en cirkel på 12 px). Namnspalten blir 145–154 px på datorn och 124 px i mobilen.
- Orsak: Rubrikorden är bredare än det som står i spalterna, och Kvalitet tar plats också när den är tom i alla rader.
- Rättning: Inte löst med CSS. Prövat: rubrikerna som symboler (× och ★) med CSS. Det gav namnspalten 124→135 px i mobilen men inte nog, eftersom 'Slarvig' i cellerna håller Kvalitet bred. Att sätta width: 1px på rubrikerna delade 'Skick' i två rader, så det är sämre. Förslag i TypeScript (person.ts:240): rubrikerna som symboler med title (symboler först), en spalt som är tom i alla rader visas inte, och kvaliteten som en symbol (kvMark finns redan) i stället för ordet. Det ändrar utseendet, så Björn bör avgöra det.
- Före: Dator: 1 fynd per person (namnspalten 145–154 px, 'Mellanstor lerkruka' behöver 148 + 8 px). Mobil: 1 fynd (124 px).
- Efter: Med symbolerna i rubrikerna: dator 1 och mobil 1, men namnspalten blir 135 px i mobilen och 162 px på datorn. Med width: 1px (första försöket): 2 fynd, eftersom 'Skick' delas. Ingen CSS-rättning är bra nog här.
- Håller: True. Mätningen stämmer: Sak 124 px i mobilen och 154 px på datorn, Antal 37, Kvalitet 58, Skick 36. Det är rubrikorden som håller kolumnerna breda. Jag prövade också att dölja kolumnen Kvalitet när den är tom, men för person 6 är den ifylld i 2 rader ('Slarvig'), så det gav inget, och 'Mellanstor lerkruka' bröts fortfarande på två rader i båda storlekarna. Slutsatsen håller: ingen CSS räcker, och symbolerna i rubrikerna är en utseendefråga som Björn avgör. Att ett namn på två ord bryts i en tabellcell på 124 px i mobilen är dessutom nästan försvarbart.
- Bättre: Det som ger mest plats är kvaliteten som symbol (kvMark finns redan) i cellerna, inte bara i rubriken. Då krymper kolumnen från 58 px till cirka 16 px, och de cirka 40 px som blir över räcker för 'Mellanstor lerkruka' både på datorn (154+40) och i mobilen (124+40). Rubrikerna blir symboler med title enligt principen 'symboler först'. Detta läggs fram för Björn.

### 5. Rutan (#ruta) är fast 300 px och etikettkolumnen i .kv är fast 100 px

- Källa: src/template.html:163 (.panel.ruta { width: 300px }) och src/template.html:417 (.kv { grid-template-columns: 100px minmax(0, 1fr) })
- Orsak: Rutan har samma bredd på datorn som i mobilen, och dt-kolumnen tar alltid 100 px fast de flesta etiketterna (Vikt, Värde, Ägare) är kortare. Värdekolumnen blir då 140 px, och långa värden ('Bygger stenhuggarplats, …') bryts på 6 rader med 1–2 ord per rad.
- Rättning: .panel.ruta { width: 360px; } (i mobilen tar max-width på rad 604 över, så där ändras inget) och .kv { grid-template-columns: fit-content(100px) minmax(0, 1fr); }: etikettkolumnen blir aldrig bredare än den längsta etiketten och högst 100 px. Båda reglerna gäller alla rutor och alla .kv; varianterna (.kv.smal, .lang, .enrad, .stk) har egna kolumner och påverkas inte. Prövat med src/test/rb-ratt1-alla.ts (vyn ruta).
- Före: dator: 2 fynd ('Bygger …' 6 rader i 140 px, 'Hittas när man samlar …' 4 rader). mobil: 1 fynd ('Odlas på fältet · Odling' 2 rader i 140 px)
- Efter: dator: 0 fynd ('Bygger …' på 4 rader i ca 230 px, 'Skaffas' på 2 rader, 'Slits inte: 8 st, 100 %' på en rad). mobil: 0 fynd. Inget hamnar utanför rutan och ingen rullning i sidled. Etiketterna står fortfarande i linje inom varje dl.
- Håller: True. Orsaken stämmer med koden: template.html:163 sätter .panel.ruta till 300 px, och rad 417 ger .kv en fast etikettkolumn på 100 px. Rutan placeras med offsetWidth (panel.ts:134), så 360 px hålls inom fönstret. Med rättningen inlagd mätte jag alla flikar, personens delar och rutorna för eld, lager, hus och station (rb-skeptik1.ts), på datorn och i mobilen. Det blev inget nytt utanför rutan och ingen rullning i sidled. Rutan för elden: på datorn gick fynden från 4 till 2, och de två som är kvar har fått mycket mer plats (211 px mot 140 px). Rutan för stationen: från 1 fynd till 0. I personens Översikt får '43 år · kvinna …' mer plats (skeptik1/dator-06-alla-vPanel-0.png). En liten bieffekt: etikettkolumnerna står inte längre i linje mellan olika dl i samma panel, till exempel 'Just nu' och 'Sedan byn grundades' i rutan för elden. Inom varje dl står de i linje. Regeln är generell och inget särfall.

### 6. Andligheten i byn: tron delar sista kolumnen med alla rader, så den blir smal

- Källa: src/template.html:251 (.rels.andlista { grid-template-columns: minmax(min-content, max-content) max-content minmax(0, 1fr) }). Listan byggs i src/ui/flikar/religion.ts:91 (li med display: contents, rad 470)
- Orsak: Namnkolumnen är lika bred som det längsta namnet ('Eborg den yngre') på alla rader. Stapeln tar sin max-content, och kvar till tron blir 90 px i mobilen. De flesta rader har bara '–' där, och de få som har en tro får inte plats.
- Rättning: Samma mönster som ledarlistan (rad 473): @container (max-width: 420px) { .rels.andlista li > span:last-child:not(:has(> .muted:only-child)) { grid-column: 1 / -1; margin-top: -4px; padding-left: 1em; } }. I en smal panel står en riktig tro på en egen, indragen rad under namnet och stapeln, och raderna med '–' ser ut som förut. Varianten grid-column: 2 / -1 prövades också; texten fick då 166 px och bröts fortfarande på 2 rader. Varianten med fr-kolumner (1fr max-content 2fr) gjorde det sämre: namnen bröts på datorn, 4 fynd. Prövat med src/test/rb-ratt1-andl.ts.
- Före: mobil: 1 fynd (4 rader, 90 px). dator: 2 fynd (2 rader, 120 px)
- Efter: mobil med 1 / -1: 0 fynd, 'De drömmande seendes folk' på en rad under Arde. Med 2 / -1 var det 1 fynd i mobilen (2 rader, 166 px) och 2 på datorn (2 rader, 196 px). Ingen rullning i sidled.
- Håller: True. Orsaken stämmer: template.html:251 och religion.ts:91, där tron ligger i ett span som sista barn och '–' ligger i ett span.muted. Regeln följer samma mönster som ledarlistan på rad 473 och är därför ingen ny sorts regel. Mätt med alla rättningar inlagda: i fliken Tron gick fyndet bort både på datorn (120 px, 2 rader) och i mobilen (90 px, 4 rader). Inga nya fynd och inget nytt utanför rutan. Panelkroppen är under 420 px också på datorn (358 px), så regeln gäller där också. Det syns i bilden och fungerar. Påståendet att 'raderna med – ser ut som förut' stämmer.

### 7. Porträttet överst i personens panel är 160 px också i mobilen

- Källa: src/template.html:231 (.pf.stor { width: 160px; height: 160px }), src/template.html:392 (.phead flex) och src/template.html:400 (.phuvud { flex: 1 })
- Orsak: I mobilen är panelen ca 330 px. Porträttet tar 160 px plus 10 px mellanrum, och kvar till namnet, rollen och sysslan blir ca 130 px.
- Rättning: @container (max-width: 360px) { .pf.stor { width: 112px; height: 112px; } }. .panelkropp är redan en container (rad 334), så regeln gäller alla paneler där det stora porträttet står i en smal ruta. Prövat med src/test/rb-ratt1-alla.ts (vyn phuvud).
- Före: mobil: 'Bär avsides: / på väg' på 2 rader, p.pskal 1 fynd (130 px). Mätningen räknade 0 fynd i själva .phead, men bilden visar brytningen. dator: 0 fynd
- Efter: mobil: 'Bär avsides: på väg' och 'Ålderkvinna' på en rad, och textkolumnen blir ca 180 px. Porträttet är fortfarande tydligt. dator: oförändrat, 0 fynd
- Håller: False. Påståendet 'dator: oförändrat' stämmer inte. Personens panel är bara 358 px bred också på datorn (uppmätt: #vPanel .panelkropp är 358 px på datorn och 328 px i mobilen), så @container (max-width: 360px) slår till på båda. Det stora porträttet krymper då till 112 px också på datorn, där inget bröts. Se skeptik1/dator-06-fore-vPanel-0.png och dator-06-alla-vPanel-0.png. Panelerna är nästan lika breda, så gränsen 360 px skiljer inte mobilen från datorn. Det stora porträttet är dessutom ett avsiktligt val (steg 6.9.7 och 9.2.1, 'större'), och att göra det mindre överallt är en designfråga för Björn, inte en rättning av en radbrytning. I mobilen är det bara 'Bär avsides: på väg' som bryts en gång.
- Bättre: Låt porträttet vara kvar och bryt i stället statusraden i .phead, eller sätt gränsen under panelens bredd i mobilen, t.ex. @container (max-width: 340px) så att bara mobilen (328 px) träffas. Datorns panel (358 px) behåller då 160 px. Fråga Björn om porträttets storlek i mobilen.

### 8. I .thoughts krymper både texten och värdet, eftersom värdet får krympa i flexboxen

- Källa: src/template.html:431 (.thoughts li { display: flex; justify-content: space-between; gap: 8px }). Raden byggs i src/ui/flikar/person.ts:254 (texten som textnod, värdet i <span>)
- Orsak: Båda flexbarnen har flex: 0 1 auto, och de krymper i proportion till sin bredd. Värdet (111 px) krymper därför till 87–90 px och bryts, fast texten till vänster ändå måste brytas och kunde ta hela krympningen.
- Rättning: .thoughts li > span { flex: none; max-width: 60%; text-align: right; }. Värdet behåller sin bredd (högst 60 % av raden, så ett ovanligt långt värde kan fortfarande brytas), och texten tar det som är kvar. Regeln gäller alla .thoughts-listor: humöret, behoven och förklaringarna. Prövat med src/test/rb-ratt1-andl.ts. Raden har rätt text men sitter i en fristående dd.forkl på 340 px, eftersom panelen ritas om och personen inte var törstig i testbyn.
- Före: dator: 1 fynd ('−4 % per timme' 2 rader, 90 px). mobil: 1 fynd (samma)
- Efter: dator: 0 fynd. mobil: 0 fynd. 'Törsten växer, långsammare / i sömnen' bryts en gång, och '−4 % per timme' står på en rad längst till höger. Humörlistan i personens panel ser likadan ut som förut (0 fynd på dator).
- Håller: True. Orsaken stämmer: template.html:431 är en flexbox med flex: 0 1 auto på båda barnen, och person.ts:254 lägger texten som en textnod och värdet i ett span. Regeln flex: none; max-width: 60% är generell för alla .thoughts. Med rättningen inlagd i personens delar Om, Egen och Hälsa, på datorn och i mobilen, blev det inga nya fynd och inget utanför rutan. Bilden dator-th2-efter.png visar värdet på en rad till höger och texten som bryts en gång. Provet gjordes på en ifylld text i en förklaringsrad, men mekanismen är densamma för alla rader.

### 9. Teknikens lärande (.tank) har två spalter men tre eller fyra barn per person

- Källa: src/template.html:324 (.tinfo .tank { grid-template-columns: auto 1fr }). Raden byggs i src/ui/flikar/teknik.ts:92 (pLink, bar, <small>procent</small> och ibland <small class="muted">lärling hos …/halvminne</small>)
- Orsak: Varje person ger tre barn i griden (fyra med lärling eller halvminne), men griden har bara två spalter. Därför glider allt en spalt för varje person: procenten står ensam under namnet, och nästa namn hamnar i stapelns spalt. Det är ett fel i rutnätet, inte en brytning, och mätningen ser det inte.
- Rättning: .tinfo .tank { grid-template-columns: auto auto minmax(0, 1fr); } .tinfo .tank > small.muted { grid-column: 2 / -1; } .tinfo .tank > .plink { justify-self: start; }. Tre spalter (namn, stapel, procent), och den fjärde raden (lärling/halvminne) står under stapeln. Prövat på datorn med auto minmax(40px, 1fr) auto: en rad per person, procenten längst till höger. Det är en rättning av rutnätet i den här listan.
- Före: dator och mobil: 0 fynd i mätningen, men bilden visar raderna i fel ordning
- Efter: dator: Faar, Eborg den yngre, Gunvald, Eborg och Argaut står på var sin rad med stapel och procent. mobil: samma, en rad per person. Namnen var centrerade i mobilbilden, och procenten stod långt till höger; det är därför justify-self: start och auto auto 1fr föreslås. Ingen ny rullning i sidled: 5 element med overflow fanns både före och efter och kommer från något annat i panelen.
- Håller: True. Felet är verkligt: teknik.ts:92 ger 3–4 barn per person i ett rutnät med två spalter (template.html:324), så att raderna glider isär (dator-tank-fore.png). Jag körde exakt den föreslagna regeln (auto auto minmax(0, 1fr) med justify-self: start) i skeptik1/r/dator-tank-efter.png och mobil-tank-efter.png. Där står en rad per person: namnet till vänster, stapeln och procenten direkt efter. Antalet element som sticker ut i sidled var 5 både före och efter. Platsen för lärling och halvminne (grid-column: 2 / -1) fungerar med auto-placeringen: nästa namn hamnar på raden efter. Det finns ingen lärling i testbyn, så den raden syns inte i provet. Rättningen gäller rutnätet i en lista och är inget särfall.

### 10. Raden 'By ur testerna': fälten är fasta 64 px, och bara knappen får krympa

- Källa: src/template.html:554–555 (.nyTestby { display: flex } och .nyTestby input { width: 64px }). Raden byggs i src/ui/byar.ts:90
- Orsak: Fälten Frö och År har en fast bredd som inte kan krympa. Knappen är det enda i flexraden som får krympa, och den bryter sin text och blir dubbelt så hög som fälten bredvid.
- Rättning: .nyTestby input { width: auto; flex: 1 1 0; min-width: 3.5em; } .nyTestby button { flex: none; white-space: nowrap; }. Fälten delar på den plats som är kvar, och knapparna behåller sin bredd. Prövat med src/test/rb-ratt1-alla.ts (vyn testby).
- Före: dator: 1 fynd (2 rader, 116 px). mobil: 1 fynd (2 rader, 99 px)
- Efter: dator: 0 fynd. mobil: 0 fynd. '+ By ur testerna', ⤓ och ⤒ står på en rad med fälten, och fälten är fortfarande stora nog för ett frö och ett år ('Frö' och 'År' syns). Ingen rullning i sidled.
- Håller: False. Rättningen gör det sämre i mobilen. Med min-width: 3.5em på båda fälten och nowrap på alla knappar blir raden 315 px i en ruta som har 284 px. Uppmätt med rb-skeptik1b.ts går raden till x=348 när panelen slutar vid 324, och knappen ⤒ hamnar utanför panelen och syns inte (skeptik1/mobil-testby-efter.png; även agentens egen ratt1/mobil-testby-efter.png saknar ⤒). På datorn sticker raden också ut drygt 4 px (1219,5 mot 1215). Mätningen missade det, eftersom raden inte räknas som rullning i sidled. Påståendet '⤒ står på en rad' stämmer inte för mobilen.
- Bättre: .nyTestby { flex-wrap: wrap; } .nyTestby input { width: auto; flex: 1 1 0; min-width: 2.5em; } .nyTestby button { flex: none; white-space: nowrap; } Prövat med rb-skeptik1c.ts: 0 fynd på datorn och i mobilen. I mobilen står Frö, År, '+ By ur testerna', ⤓ och ⤒ på en rad inom panelen (skeptik1/r/mobil-testby-efter.png). Blir det trångare bryts raden i stället för att knappen hamnar utanför.

### 11. .tip har fast bredd 210 px (rutan över porträttraden)

- Källa: src/template.html:93 `.tip { position: absolute; width: 210px; ... }`. I .tiphead (template.html:232, display:flex) delar h4 raden med porträttet (.pf.big 64 px) och figuren, så namnet får ~100 px. Rutan placeras i src/ui/portratt.ts:62–64 (showTip) med offsetWidth, så en bredare ruta hålls ändå inom kartan.
- Orsak: Rutan står fritt ovanför porträttraden men har en fast bredd. Namnet trycks ihop av porträtt och figur i en flexrad, och styckena bryts med ett eller två ord på sista raden fast det finns plats på kartan.
- Rättning: .tip { width: max-content; min-width: 210px; max-width: min(290px, calc(100vw - 16px)); } (max-content, inte auto: med left satt skulle auto krympa efter förra positionen). showTip räknar positionen efter innerHTML, så rutan hålls inom kartan. Prövas i /home/user/wf-sar/src/test/rb-ratt2-alla.ts (vy 'tip'), men körningen blev inte klar: en annan agents webbläsare (rb-ratt3-alla) körde samtidigt, och jag fick vänta.
- Före: 2 fynd (från genomgången): h4 2 rader, p.op 2 rader med ett ord sist
- Efter: ej mätt: körningen hann inte gå klart
- Håller: False. Orsaken stämmer (template.html:93 fast 210 px, .tiphead flex), och mätningen blir grön (dator och mobil: 1 fynd före, 0 efter). Bilderna visar ändå en försämring. max-content blir i praktiken alltid 290 px, eftersom sista stycket ('Tryck för att välja. Ögat i rutan följer.') är längre än så. showTip (portratt.ts:63–64) håller rutan inom porträttradens förälder, och den rutan går in under knappkolumnen till höger (Krönika, Byns tal, Omvärlden), som ritas ovanpå .tip. När porträttet står längst till höger hamnar figuren (kortfigur) och slutet av sista raden under knapparna. Före syntes figuren bredvid namnet; efter är den helt dold, både på datorn och i mobilen (ratt2/dator-tip-efter.png, mobil-tip-efter.png). Mätningen missar det, eftersom texten bara ligger under en annan ruta.
- Bättre: Bredda rutan (width: max-content; min-width: 210px; max-width: 290px), men låt showTip hålla den inom den del av kartan som knappkolumnen inte täcker: räkna högerkanten som knappkolumnens vänsterkant i stället för wrap.width. Pröva sedan med porträttet längst till höger och se att figuren syns.

### 12. .grafaxlar: tre flexspann som alla krymper i en smal rad

- Källa: src/template.html:177 `.grafaxlar { display: flex; justify-content: space-between; gap: 6px }` och :180 `.grafram .grafaxlar { grid-column: 2 }`. Innehållet kommer från src/ui/graf.ts:143 (datum, tipset 'tryck eller dra för värdet', 'nu').
- Orsak: Texterna behöver tillsammans ~343 px men raden har 236 px i mobilen. Flex utan wrap låter alla spann krympa, så att både datumet och tipset bryts inne i sig. Tipset tar plats från datumet.
- Rättning: .grafaxlar { flex-wrap: wrap; row-gap: 0 } .grafaxlar > span { white-space: nowrap } — delarna bryts inte inne i sig, och raden går på två rader när de inte får plats bredvid varandra (datumet på första raden, tipset och 'nu' på nästa). Det längsta spannet (197 px) ryms i 236 px, så inget hamnar utanför. På datorn ryms allt på en rad som förut. Regeln är prövad i rb-ratt2-alla.ts (vy 'graf') men inte uppmätt.
- Före: 2 fynd i mobilen (2 spann med 2 rader var)
- Efter: ej mätt
- Håller: True. Orsaken stämmer (template.html:177, flex utan wrap; graf.ts:143). Mobil före: datumet och tipset bryts båda inne i sig (2 fynd). Efter: 'År 14, sommartid' på en rad, och tipset och 'nu' på raden under (0 fynd, inget i sidled; bilderna ratt2/mobil-graf-fore.png och -efter.png). På datorn står allt på en rad som förut. Regeln är generell för tidsraden och ingen regel för ett särfall. En liten nackdel: 'nu' står på andra raden, men fortfarande till höger under grafens slut.

### 13. .rels: 'N samtal' bryts, eftersom sista spalten bara får det som blir kvar

- Källa: src/template.html:469 `.rels { grid-template-columns: minmax(0, max-content) max-content max-content 1fr }`. Raden byggs i src/ui/flikar/person.ts:450 (`<span class="muted">${r.talks} samtal</span>`). src/ui/radbryt.ts:6 ENHET håller ihop tal och enhet (%, dygn, år …) men inte 'samtal'.
- Orsak: Namnspalten tar det längsta namnets fulla bredd på alla rader, och 1fr-spalten får resten. Talet och ordet kan brytas isär, så spaltens minsta bredd är bara ordet. Därför bryts varje rad i stället för att det längsta namnet bryts en gång.
- Rättning: Lägg till samtal i registret ENHET i src/ui/radbryt.ts (`…|kg|grader|°|samtal`). Då hålls 'N samtal' ihop med ett hårt mellanslag i alla paneler, 1fr-spaltens minsta bredd blir textens (72 px), och namnspalten (minmax(0, max-content)) krymper i stället. Prövas i rb-ratt2-alla.ts (vy 'rels') genom att byta mellanslaget mot   i DOM:en. Den CSS som ligger närmast (nowrap på sista spalten i .rels) gäller 11 listor med annat innehåll och valdes inte.
- Före: ett fynd per relationsrad (alla rader i listan)
- Efter: ej mätt
- Håller: True. Orsaken stämmer (template.html:469, där namnspalten minmax(0, max-content) tar sin fulla bredd innan 1fr får något, och person.ts:450). Före: alla relationsrader bryter 'N samtal' på två rader (9 fynd i mobilen, 10 på datorn). Efter: 1 fynd, där bara det längsta namnet 'Eborg den yngre' bryts (3 rader i mobilen, 2 på datorn). Raderna blir mycket lägre och läsbarare (ratt2/mobil-rels-*.png). Rättningen är en rad i registret ENHET och ingen egen regel. En invändning: kommentaren i radbryt.ts säger att 'talet och sakens namn (26 plankor) får brytas', och 'samtal' är egentligen ett räknat ord. Det bör stå i commiten att samtal räknas som ett mått här. Den hårda blanksteget slår också på 'N samtal under arbetet' (person.ts:666), vilket bara är bra. Prövat som simulering i DOM:en, inte i radbryt.ts.

### 14. .skador li: auto-spalten tar sin fulla bredd och trycker ihop mitten

- Källa: src/template.html:448 `.skador li { grid-template-columns: 22px minmax(0, 1fr) auto }`. Listan byggs i src/ui/flikar/person.ts:341 (span.gar sist).
- Orsak: En auto-spalt växer till sin max-content ('äter helst något fett') innan fr-spalten får något, så den lilla texten i mitten bryts. gar-spalten står bredvid två rader (namnet och small), så den skulle kunna brytas utan att raden blir högre.
- Rättning: .skador li { grid-template-columns: 22px minmax(0, 1fr) fit-content(40%) } — spalten till höger tar högst 40 % av raden och bryts inom sig. Prövas i rb-ratt2-alla.ts (vy 'skador').
- Före: 1 fynd i mobilen
- Efter: ej mätt
- Håller: False. Mobilen blir bättre: 'brist på fett, 100 %' står på en rad och 'äter helst något fett' går inte längre utanför panelen. På datorn blir det däremot sämre. Före: 0 fynd, och 'äter helst något fett' stod på en rad. Efter: 1 fynd, för fit-content(40%) kapar spalten vid 40 % fast det finns plats, så att texten bryts i onödan (ratt2/dator-skador-fore.png mot -efter.png). Det är just det Björn klagar på.
- Bättre: .skador li { grid-template-columns: 22px minmax(min-content, max-content) minmax(min-content, 1fr); } .skador .gar { justify-self: end; text-align: right; } — mitten får sin fulla bredd och spalten till höger tar resten. Prövat i src/test/rb-skeptik2-skador.ts: datorn ger 0 fynd, och 'gar' står på en rad längst till höger som förut (skeptik2/dator-skador-efter.png). Mobilen ger small på en rad och 'äter helst / något fett' högerställt på två rader bredvid de två raderna i mitten, så att raden inte blir högre (skeptik2/mobil-skador-efter.png). Mätningen räknar det som 1 fynd, men det är en rättmätig brytning. Risk: är mitten mycket lång, krymper spalten till höger till sitt längsta ord.

### 15. .kv: etikettspalten är fast 100 px fast dt bara har en symbol

- Källa: src/template.html:417 `.kv { grid-template-columns: 100px minmax(0, 1fr) }`. Raderna byggs i src/ui/flikar/station.ts:23 (gorRad: dt = bara symbolen) och :127. Rutan är ~312 px bred.
- Orsak: Etikettspalten har en fast bredd som passar textetiketter. När etiketten bara är en symbol står ~85 px tomma, och texten bryts.
- Rättning: .kv { grid-template-columns: fit-content(100px) minmax(0, 1fr) } — spalten är högst 100 px som förut men inte bredare än det som står i den. Den gäller alla .kv-listor, så ett särfall i station.ts behövs inte. Samma regel prövades redan i rb-ratt1-alla.ts (vy 'ruta', ihop med .panel.ruta { width: 360px }) och här ensam i rb-ratt2-alla.ts (vy 'kv').
- Före: 2 fynd på datorn
- Efter: ej mätt i den här omgången
- Håller: True. Orsaken stämmer (template.html:417 fast 100 px, station.ts gorRad med bara en symbol i dt). I Här görs gick det från 8 fynd till 0, både i mobilen och på datorn (ratt2/mobil-kv-*.png: 'Garvar ett harskinn' på en rad). Prövat med alla rättningarna ihop i andra vyer (rb-skeptik2-kryss.ts). Halmbädden: 1 fynd blir 0, både på datorn och i mobilen. Personens Egenskaper: före gick 'Temperament' och 'Träffsäkerhet' in i stapeln (ett överlapp som syns i skeptik2/dator-egen-fore-1.png), och efter växer spalten så att de får plats. Översikt, Kunskap, Behov och Saker blir oförändrade, utan nya fynd och utan rullning i sidled. Regeln är generell. En liten nackdel: varje .kv får sin egen etikettbredd, så staplarna i Egenskaper och Färdigheter står ~12 px förskjutna mot varandra (skeptik2/dator-egen-efter-1.png). .kv.smal, .enrad, .lang och .stk har egna spalter och berörs inte.

### 16. Etikettspalten i .kv.smal är max-content också i en smal ruta (Styret, Legitimitet utfälld)

- Källa: src/template.html:260 (.kv.smal { grid-template-columns: max-content minmax(0, 1fr) }) tillsammans med :254 (.rutor repeat(auto-fill, minmax(150px, 1fr))); listan skrivs i src/ui/flikar/styre.ts:26 inne i rutan Legitimitet
- Orsak: I datorn står Legitimitet och Lyssnar bredvid varandra, så rutan är bara 139 px. Etikettspalten är max-content och 'Hur ledaren tillsattes' tar 129 px. Värdespalten (minmax(0,1fr)) får nästan ingenting, och texten bryts ord för ord och rinner ut över grannrutan. I mobilen ligger rutorna under varandra och har plats, så där syns inget fel.
- Rättning: En generell regel för .kv.smal i en smal behållare: rutan i .rutor blir en container, och under 240 px står etiketten ovanför värdet. CSS: .rutor > .ruta { container-type: inline-size; } @container (max-width: 240px) { .kv.smal { grid-template-columns: minmax(0, 1fr); row-gap: 0; } .kv.smal > dd { margin-bottom: 4px; } }. Jag prövade också fit-content(50%) för etiketten (variant b). Den tog bort värdenas brytning men bröt i stället etiketterna 'Folkets stöd' och 'Vintrar byn klarat' (2 nya fynd), så den är sämre.
- Före: dator: 4 fynd ('80 % · väger 60 %', '100 % · väger 10 %', '67 % · väger 10 %', '0 % · väger 20 %', alla på 3 rader och 36–38 px breda); mobil: 0 fynd
- Efter: dator: 0 fynd. Etiketten står på en rad och stapeln med talen på raden under, allt inne i rutan, och Lyssnar påverkas inte. Mobil: 0 fynd, ingen ändring eftersom rutan där är bredare än 240 px. Ingen text hamnar utanför panelen.
- Håller: True. Orsaken stämmer med template.html:254/260: .rutor ger 139 px breda rutor på datorn, etikettspalten är max-content och värdet får 36–38 px. Bilderna före och efter visar att etiketten hamnar ovanför stapeln med talen och att allt står inne i rutan. Regeln är generell, eftersom den gäller varje .kv.smal i en smal .ruta, också grannklanernas rutor i grannar.ts:30 och budgeten. Jag lade in alla fyra css-rättningarna samtidigt och mätte alla flikar (seder, styre, religion, teknik, krönika, tal, grannar) och personens alla delar på dator och mobil. Styre gick från 2 fynd till 0, och ingen vy fick nya fynd eller ny text utanför sin ruta. Det som sticker ut (IMG, .ttrad i teknik) stack ut redan före. Skriptet ligger i /home/user/wf-sar/src/test/rb-skeptik3.ts.

### 17. Den stora vågen tar 120–130 px i en panel som är 330 px (Seder och Maktens seder på datorn)

- Källa: src/template.html:334 (@container (max-width: 320px) visar .vagliten först under 320 px), :332 (.sedvag grid minmax(min-content,1fr) auto minmax(min-content,1fr)); src/ui/flikar/seder.ts:30
- Orsak: Panelkroppen på datorn är 330 px (360 minus ram och 2×14 px utfyllnad) och ligger alltså precis över gränsen på 320 px. Den stora vågen visas därför. Med vågen, två mellanrum och pilen blir det cirka 168 px kvar till de två orden, och 'Dagens behov' + 'Förutseende' behöver cirka 195 px. Spalterna går inte att fördela om så att det räcker: jag prövade att låta sidorna växa var för sig (variant a, minmax(min-content, auto) och vågen centrerad i sin cell). Ingen radbrytning försvann, och vågen hamnade på olika ställen på olika rader, vilket ser sämre ut. Mobilens panelkropp är 300 px och har redan den lilla vågen.
- Rättning: Flytta gränsen för den lilla vågen från 320 till 360 px, i samma regel som finns i dag (inget nytt särfall): @container (max-width: 360px) { .sedvag .vagstor { display: none; } .sedvag .vagliten { display: block; } }.
- Före: dator: 3 fynd ('Själv försörjning', 'Samman hållning' och 'Dagens behov' på 2 rader); mobil: 2 fynd ('Själv-/försörjning' och 'Samman-/hållning', de avsedda delningarna med &shy;)
- Efter: dator: 1 fynd. 'Dagens behov', 'Sammanhållning', 'Förutseende' och 'Pratsamhet' står på en rad. Bara 'Själv-/försörjning' delas, vid den avsedda delningen. Vågarna står i linje mitt i panelen. Mobil: oförändrat 2 fynd, eftersom mobilen redan har den lilla vågen och delningarna där är avsedda.
- Håller: True. Orsaken stämmer: panelkroppen är 330 px, och gränsen ligger på 320 px i template.html:334. Ändringen flyttar bara gränsen i regeln som redan finns, så det blir inget särfall. Bilden efter visar att Dagens behov, Sammanhållning och Förutseende står på en rad var. Min mätning ger 2 fynd före och 1 efter på datorn (Själv-/försörjning, som är den avsedda delningen), och 0 före och 0 efter på mobilen. Björn bör få veta en sak: panelen på datorn är alltid 330 px, så den stora vågen syns i praktiken aldrig mer där. Det är en synlig ändring av utseendet, inte bara av radbrytningen.
- Bättre: Behåll ändringen, men säg till Björn att den stora vågen försvinner ur datorns panel. Vill han ha den kvar får den ritas mindre, i stället för att gränsen flyttas.

### 18. Talet och 'samtal' kan brytas isär, och namnspalten i .rels får inte mer plats än den har

- Källa: src/ui/radbryt.ts:6 (ENHET saknar ordet samtal, så hallIhopText lägger inget hårt mellanslag mellan talet och samtal); src/template.html:469 (.rels minmax(0, max-content) max-content max-content 1fr) och :491 (li.falla som subgrid); texten skrivs i src/ui/flikar/person.ts:452
- Orsak: Det som bryts i nästan alla rader är '1037 / samtal'. Ordet samtal finns inte bland enheterna i ENHET, så talet och ordet får brytas isär. Namnet 'Eborg den yngre' bryts däremot för att raden är för smal, inte för att yta står oanvänd. Jag mätte spalterna i mobilen: 60 + 34 + 68 + 88 px och 3×12 px mellanrum fyller exakt de 286 px som finns. Namnet behöver 119 px, och hela raden skulle behöva 345 px. Den lediga ytan på 190 px som mätningen angav finns alltså inte. Jag prövade fyra andra spaltmallar (minmax(min-content, max-content), auto, fit-content och minmax(max-content, 1fr) sist). De gav exakt samma spaltbredder, eftersom inget utrymme blir över.
- Rättning: Lägg till samtal i ENHET i src/ui/radbryt.ts:6 (…|grader|°|samtal), så att talet och ordet hålls ihop med ett hårt mellanslag. Det är registret som redan finns för enheter, och regeln gäller all text som går genom hallIhopText. Spaltmallen för .rels ändras inte: provet visar att den inte är orsaken.
- Före: dator: 10 fynd (alla '… samtal' på 2 rader); mobil: 9 fynd (7 samtalstal och 'Eborg den yngre' på 2 rader)
- Efter: dator: 1 fynd ('Eborg den / yngre' på 2 rader, alla '… samtal' på en rad, högerställda och i linje). Mobil: 1 fynd ('Eborg den yngre' på 3 rader, 60 px brett, i stället för 2 rader). Ingen text utanför sin ruta och ingen överlappning med ordet till vänster. Mitt första försök med minmax(0,1fr) sist gav överlappning och förkastades.
- Håller: True. Orsaken stämmer: ENHET i radbryt.ts:6 saknar ordet samtal, och hallIhop körs på hela panelen (panel.ts:152). En ny rad i registret är rätt väg. Agentens bild efter på datorn är dock variant c, där spaltmallen också ändrades till auto. Det är alltså inte den rättning som föreslås (bara ENHET), så bilden visar inte förslaget som det står. Både på datorn och i mobilen flyttas en brytning till namnet: på datorn bryts 'Eborg den / yngre', som stod på en rad före, och i mobilen blir det 'Eborg / den / yngre' på tre rader, ett ord per rad. Det är ändå ett nettolyft, från 10 till 1 fynd på datorn och från 9 till 1 i mobilen, och mätningen av spaltbredderna visar att mobilen inte har plats för allt. Kontrollera bilden med bara ENHET-ändringen innan den byggs in.
- Bättre: Lägg till samtal i ENHET. Gör sedan en ny mätning och en bild med bara den ändringen och utan ändrad spaltmall, alltså variant b, som inte fotograferades.

### 19. Det stora porträttet är 160 px också i mobilens smala panel

- Källa: src/template.html:231 (.pf.stor { width: 160px; height: 160px }); .phuvud { flex: 1 } (:400) inne i .phead (flex, :392); bilden är 64×64 (src/ui/folkbild.ts:102)
- Orsak: Mobilens panelkropp är 300 px. Porträttet tar 160 px plus 10 px mellanrum, så huvudet till höger får cirka 130 px, och status och skälet bryts efter två till tre ord. På datorn är panelkroppen 330 px, och där får texten plats.
- Rättning: I en smal panel blir porträttet 128 px, alltså exakt två gånger bilden, så att pixlarna fortfarande blir skarpa. Samma gräns som vågen (panelkroppen är en container): @container (max-width: 320px) { .pf.stor { width: 128px; height: 128px; } }. Jag prövade också 96 px (variant b). Den gav också 0 fynd men gör porträttet onödigt litet. 128 räcker.
- Före: mobil: 1 fynd ('Måste gå på toa genast' på 2 rader, 130 px), och dessutom status 'Går avsides: / på väg' på 2 rader; dator: 0 fynd
- Efter: mobil: 0 fynd. 'Går avsides: på väg' och 'Måste gå på toa genast' står på var sin rad, och porträttet är fortfarande stort och skarpt. Dator: 0 fynd och oförändrat, eftersom 330 px ligger över gränsen.
- Håller: True. Orsaken stämmer: .pf.stor är 160 px (template.html:231), och .phuvud får bara cirka 130 px i mobilens panel på 300 px. Ändringen använder container-gränsen som redan finns för panelkroppen, och 128 px är två gånger bilden, så pixlarna förblir skarpa. Bilden efter visar att 'Går avsides: på väg' och 'Måste gå på toa genast' står på en rad var. .pf.stor används bara i personens huvud. Datorn (330 px) berörs inte, och min mätning av personens alla delar i mobilen gav inga nya fynd.

### 20. .kv har en fast etikettspalt på 100 px, också när etiketten bara är en symbol

- Källa: src/template.html:417 (.kv { grid-template-columns: 100px minmax(0, 1fr) }); listan skrivs i src/ui/flikar/station.ts:91 (dt med bara iconImg) och :133
- Orsak: Etikettspalten är alltid 100 px, fast dt bara har en symbol på 16 px. I rutan på 300 px blir värdet 140 px, och 'Fjäderkudde, saknas' bryts. Samma orsak gäller varje .kv vars etiketter är kortare än 100 px.
- Rättning: Spalten blir högst 100 px men inte bredare än den bredaste etiketten i listan. Samma regel som rättningsomgång 2 föreslog: .kv { grid-template-columns: fit-content(100px) minmax(0, 1fr); }. Den gäller alla .kv-listor och behöver inget särfall för tillbehören.
- Före: dator: 1 fynd ('Fjäderkudde, saknas' på 2 rader, 140 px); mobil: 1 fynd (samma)
- Efter: dator: 0 fynd; mobil: 0 fynd. Symbolerna står i en smal spalt med namnen direkt bredvid. Allt är i linje och står inne i rutan.
- Håller: True. Orsaken stämmer: .kv har en fast etikettspalt på 100 px (template.html:417), också när etiketten bara är en symbol. fit-content(100px) är en generell regel för alla 46 .kv-listor, och etiketter som behöver 100 px får fortfarande 100. Bilderna visar att symbolerna står i en smal spalt med namnen direkt bredvid och att 'Fjäderkudde, saknas' står på en rad. Ingen flik på dator eller mobil fick nya fynd eller text utanför sin ruta. En liten bieffekt: värdena i två .kv-listor under varandra med olika långa etiketter står inte längre i linje med varandra. Det syntes inte som ett fel i de vyer jag prövade.

## Alla fynd

- [flikar/dator] Styre / Styret, Legitimitet utfälld (?): "80 % · väger 60 % (likadant 100 % · väger 10 %, 67 % · väger 10 %, 0 % · väger 2" — 6 ord på 3 rader: '80 % ·' / 'väger' / '60 %'. dd:n är bara 1,5 px bred eftersom dl.kv.smal har grid-template-columns: max-content minmax(0,1fr) och dt 'Hur ledaren tillsattes' tar 129 av 139 px. Texten rinner ut över grannrutan Lyssnar, som står nästan tom bredvid. (dl.kv.smal i .rutor .ruta (styre.ts))
- [flikar/bada] Teknik, en vald teknik (t.ex. Korg): listan över de som funderar: "Faar ▮▮▮ 94 % · Eborg den yngre ▮▮▮ 70 % · Gunvald 15 % · Eborg 11 % · Argaut 5 " — .tinfo .tank har grid-template-columns: auto 1fr, men varje person ger 3 till 4 barn (namnlänk, stapel, <small>%</small> och ibland 'lärling hos …'). Raderna glider därför isär. Procenten hamnar i första kolumnen på nästa rad, och nästa namn ('Eborg den yngre', 'Eborg') hamnar i högerkolumnen. Varje person tar två till tre rader i stället för en, och kolumnerna står halvtomma. (.tinfo .tank)
- [flikar/mobil] Tro: Andligheten i byn (också utfälld): "De drömmande seendes folk" — 4 ord på 4 rader, ett ord per rad: 'De' / 'drömmande' / 'seendes' / 'folk'. Tredje kolumnen blir bara 90 px. Namnkolumnen är minmax(min-content, max-content), alltså lika bred som 'Eborg den yngre' på alla rader, och stapeln har max-content. På datorn bryts det i 2 rader (120 px). (.rels.andlista (grid-template-columns))
- [flikar/mobil] Byns tal / Graferna (både ihopfällda och utfällda): "År 14, sommartid · tryck eller dra för värdet · nu" — 'År 14, sommartid' bryts i 2 rader ('År 14,' / 'sommartid') och 'tryck eller dra för värdet' i 2 rader ('tryck eller dra för' / 'värdet'). .grafaxlar är en flex med space-between och tre spann som alla krymper. Tipset i mitten tar plats från datumet. På datorn ryms allt på en rad. (.grafaxlar (graf.ts))
- [flikar/bada] Seder (och Maktens seder i Styre): orden vid vågen: "Självförsörjning / Sammanhållning / Dagens behov" — 2 rader: 'Själv-' / 'försörjning', 'Samman-' / 'hållning' och 'Dagens' / 'behov'. .sedvag har grid-template-columns: minmax(min-content,1fr) auto minmax(min-content,1fr), alltså lika breda sidor, och vågen ligger fast i mitten. Därför bryts 'Dagens behov' till vänster medan högersidan ('Förutseende') har plats över. 'Pratsamhet' går dessutom ända ut i panelkanten på datorn. (.sedvag .sedord)
- [flikar/dator] Personrutan (vPanel), öppnad genom att trycka på ett namn i Seder, Styre, Tro, Krönikan eller Försvaret: Översikt: "29 år · man · född 10 år före grundandet · från Silverlösa / Bär in saker till l" — dd bryts i 2 rader, eftersom .kv har grid-template-columns: 100px minmax(0,1fr) och dt-orden är korta ('Ålder', 'Yrke', 'Humör', 'Gör nu' är 35 till 55 px). (.kv (grid 100px första kolumn))
- [flikar/mobil] Personrutan (vPanel) i mobilen, öppnad från en lista i flikarna: huvudet bredvid porträttet: "Väktare · med Halunn / Bär in saker till lagret: bär…" — 'Väktare · med' / 'Halunn' och 'Bär in saker' / 'till lagret: bär…' bryts i 2 rader. Namnet FAAR står ensamt på sin rad. Textkolumnen bredvid porträttet är bara cirka 130 px av 300, eftersom porträttet är cirka 160 px i mobilen. (.phuvud bredvid porträttet (mobil))
- [person/bada] person / Människor (Relationer): ""64 samtal", "1394 samtal" … (antalet samtal sist på varje relationsrad)" — Två ord på två rader på VARJE rad i listan: talet på en rad och "samtal" på nästa. Spalten blir 56 px på datorn (52 i mobilen), och texten behöver 72 px. Varje relation tar därför dubbel höjd. (.rels (sista spalten 1fr, span.muted samtal))
- [person/mobil] person / Människor (Relationer), mobil: "Eborg den yngre (namnlänken i relationslistan)" — "Eborg den / yngre" på två rader i mobilen (96 px bred, behöver 119). Samtidigt bryts "321 / samtal" i sista spalten. (.rels (namnspalten minmax(0,max-content)))
- [person/bada] person / Saker / Förmögenhet: "Mellanstor lerkruka; Rock av harskinn; Skor av harskinn; Mössa av harskinn" — Namnet bryts på två rader: "Mellanstor / lerkruka" och, i mobilen, "Rock av / harskinn", "Mössa av / harskinn". Cellen är 154 px på datorn och 124–130 px i mobilen. Texten behöver 124–148 px plus 4 px stoppning, så på datorn fattas bara några punkter. (.agtab (td:nth-child(2) width:100%, spalterna Antal/Kvalitet))
- [person/bada] person / Behov / Behov utfällt (varje behov: Vätska, Mättnad …): ""−4 % per timme" bredvid "Törsten växer, långsammare i sömnen"" — Värdet bryts "−4 % per / timme" (4 ord på 2 rader), och samtidigt bryts texten till vänster ("Törsten växer, långsammare / i sömnen"). Båda krymper eftersom li är en flexbox utan nowrap. Värdet blir 87 px på datorn (79 i mobilen) men behöver 111. (.thoughts li (flex, värdets span saknar nowrap))
- [person/mobil] person / Hälsa / Det som är fel: ""brist på fett, 100 %" under "Fryser lätt"" — "brist på / fett, 100 %" på två rader (103 px bred, behöver 148). På datorn får det plats på en rad. (.skador li (grid 22px 1fr auto))
- [person/mobil] person / huvudet (alla flikar), skälet utfällt och status: ""Måste gå på toa genast" (skälet, tryck på status) och status "Går avsides: på v" — Skälet bryts "Måste gå på / toa genast" (130 px bred, behöver 182), och status bryts "Går avsides: / på väg". Hela huvudet till höger om porträttet blir en smal spalt med två till tre ord per rad. (.phead .pf.stor (160px porträtt i mobilen) / .phuvud)
- [person/bada] person / Översikt (Ålder, Barn) och Egenskaper (namnen på egenskaperna): ""43 år · kvinna · född 24 år före grundandet · från Silverlösa"; gästens "Barn: " — Raden om ålder tar två rader på datorn och tre i mobilen ("43 år · kvinna · född 24 år / före grundandet · från / Silverlösa"). Gästens barn tar två och tre rader (dd 220 px, behöver 328). I Egenskaper står "Temperament" och "Träffsäkerhet" ut över stapeln, eftersom spalten är för smal för dem. (.kv (grid-template-columns: 100px minmax(0,1fr)))
- [person/bada] person / Kunskap / en teknik utfälld (Korg): de som håller på att lära sig: ""Faar [stapel]", "94 %", "Eborg den yngre", "70 %", "Gunvald" …" — Namnen, staplarna och procenten hamnar huller om buller: "94 %" står ensam på en rad under Faar, "Eborg den yngre" i högra spalten bredvid procenten, och nästa stapel står ensam. Varje person har tre barn i griden (namn, stapel, procent, ibland en fjärde rad om lärling), men griden har bara två spalter (auto 1fr). Därför glider allt ett steg för varje person. Mätningen ser det inte, eftersom ingen enskild text bryts. (.tinfo .tank (grid auto 1fr, tre barn per person))
- [rutor/dator] förrådet, tryck på en sak (Benflöjt) → sakens ruta, raden Skaffas: "Görs av [ikon] med kniven eller en flinta · Benflöjt" — 7 rader med 9 ord: 'Görs / av' och 'med / kniven / eller en / flinta · / Benflöjt' står i två smala kolumner bredvid varandra. dd är display:flex (.kv dd), så texten 'Görs av', ikonen och resten blir tre flexbitar som delar på 140 px. Texten är 310 px bred och skulle få plats på 2–3 rader (.kv dd (display:flex) med text + ikon i skaffas.ts)
- [rutor/dator] förrådet, tryck på en sak (Sten) → sakens ruta, Används till och Skaffas: "Bygger stenhuggarplats, örtkök, vävstol, kokgrop, lägereld, altare och blästerug" — 'Bygger …' bryts på 6 rader med 1–2 ord per rad (615 px text i en 140 px kolumn). 'Hittas när man samlar …' tar 4 rader, 'Slits inte: 8 st, 100 %' 2 rader (.kv (dt 100px) i .panel.ruta (width 300px))
- [rutor/bada] förrådet, tryck på en sak (Ärter, Liten lerkruka, Hatt av halm) → sakens ruta, Skaffas: "Odlas på fältet · Odling / Görs av · Lerkruka / Görs av · Korg" — 2 rader för 4–5 ord som är 99–164 px breda. 'Görs av · Korg' (99 px) bryts ändå, eftersom dd är flex och texten och ikonen blir egna bitar (.kv dd (display:flex) med text + ikon i skaffas.ts)
- [rutor/dator] kartan, klick på en station (Slöjdbänk) → stationens ruta, Här görs: "Flätar en korg av hö bara här / Syr en läderrustning" — 2 rader ('Syr en / läderrustning', 'Flätar en korg av / hö bara här'). dt innehåller bara en 16 px stor symbol men kolumnen är 100 px, så texten börjar mitt i rutan (.kv (dt 100px) med bara en symbol i dt (station.ts Här görs))
- [rutor/dator] kartan, klick på en möbel (Halmbädd) → möbelns ruta, Tillbehör: "Fjäderkudde, saknas / Skinnfäll, saknas / Ylletäcke, saknas" — 'Fjäderkudde, / saknas' på 2 rader; de andra står längst till höger. dt har bara en symbol men är 100 px bred (.kv (dt 100px) med bara en symbol i dt)
- [rutor/mobil] kartan, tryck på sjön → sjöns ruta, Just nu och Sedan byn grundades: "Bra efter årstiden / 70 % av en rik sjö / 233 (5 % av försöken) / 57 (24 % av na" — Varje värde bryts på 2 rader i en 140 px kolumn, och etiketten 'Fångade / fiskar' bryts i dt-kolumnen på 100 px. Etiketterna Luften, Isen och Napp tar bara 40–60 px (.kv (dt 100px) i .panel.ruta (width 300px))
- [rutor/bada] porträttraden, musen över kortet (Igik den yngre): "Igik den yngre" — Namnet på 2 rader ('IGIK DEN / YNGRE'). .tip har fast width 210px, och i .tiphead (flex) delar namnet raden med porträttet (~64 px) och figuren, så h4 får bara ~100 px (.tip (width 210px) .tiphead h4)
- [rutor/bada] porträttraden, musen över kortet (Igik, Halunn och flera): "Är törstig och går och dricker vid vattnet / Tryck för att välja. Ögat i rutan f" — 2 rader där sista raden har ett eller två ord ('vid vattnet', 'följer.'). Rutan är fast 210 px, och etikettkolumnen i dl är 70 px (.tip (width 210px) .tiphead h4)
- [rutor/bada] kartan, klick på hus, station, möbel eller sjö → rutans huvud: "Klar År 17, sommartid. Normal. Står inne. / 2 sovplatser, håller värmen 57 %. / " — Raderna bryts vid ~200 px ('2 sovplatser, håller / värmen 57 %.', 'Klar År 17, sommartid. / Normal. Står inne.'). Hjälpknappen ? och förstoringsglaset står i en egen kolumn till höger i .phead (flex), så hela textkolumnen blir smalare, fast knapparna bara behövs på rubrikraden (.phead > div bredvid .hjalp (flex))
- [ovrigt/bada] kugghjulet, testläget på (raden Frö / År / + By ur testerna / ⤓ / ⤒): "+ By ur testerna" — 2 rader: "+ By ur" / "testerna" (4 ord). Knappen är 116 px bred (99 px i mobilen 390) och texten behöver 126 px på en rad. Samma på alla fyra skärmarna: dator 1300, smal dator 1000, mobil 390 och bred mobil 430. (.nyTestby button#tbLagg (flex-rad med .nyTestby input width:64px))
- [ovrigt/mobil] Bynstal (folket i sidhuvudet), graferna, Invånare: axeltexten under grafen: "År 14, sommartid / tryck eller dra för värdet / nu" — "År 14," / "sommartid" (3 ord på 2 rader, 82 px bred, behöver 126 px) och "tryck eller dra för" / "värdet" (5 ord på 2 rader, 129 px, behöver 197 px). Raden .grafaxlar är en flex med tre spann i 236 px. Det syns bara i mobilen, inte på datorn. (.grafaxlar (flex-spann under .grafram))
