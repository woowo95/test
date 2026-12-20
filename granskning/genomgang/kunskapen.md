# Kunskapen och teknikerna: 18 fynd som höll

Genomgångens Leta för delen kunskapen: 45 påståenden prövades, 19 fynd, 18 höll mot prövaren. Sorteringen står sist i filen.

**kunskapen-1** (stämmer inte, märkbart)  
Kod: `src/sim/teknik.ts, registret TEKNIK`  
Dokumentet: Fliken Samhället, Teknologi och kunskap, Teknikernas passiva sätt (tabellen): t.ex. "grop | Fångstgrop | 4 | antal radjurFangst: fällt {n} rådjur | 5", "bur | Bur | 5 | antal vildsvinFangst … | 4", "tork | Torkställning | 4 | tid i slakta och rensa | 10 tim", "ost | … antal mjolkat … | 20".  
Fynd: 16 av 53 rader i tabellen har andra tal än i koden. Fel nivå: bur (5 i dokumentet, 4 i koden). Fel antal: grop 5→2, bur 4→1, ost 20→2, vagn 30→15, plog 15→8, ridning 20→9, lyra 8→4, oljelampa 20→2, fyrfat 2→1, brunn 40→15, sjukstuga 20→4, talt 2→1. Fel tid: rokeri 8→4, tork 10→2, hylla 6→2 och skinnfall 6→1 tim. Talen sänktes troligen vid inmätningen i 16.2.11–16.2.13, men tabellen skrevs aldrig om.  
Prövaren: Tabellen i Samhället (Teknikernas passiva sätt) har grop 5, bur nivå 5/antal 4, ost 20, vagn 30, plog 15, ridning 20, lyra 8, oljelampa 20, fyrfat 2, brunn 40, sjukstuga 20, talt 2, rokeri 8 tim, tork 10 tim, hylla 6 tim och skinnfall 6 tim. TEKNIK i src/sim/teknik.ts har grop 2, bur niva 4/antal 1, ost 2, vagn 15, plog 8, ridning 9, lyra 4, oljelampa 2, fyrfat 1, brunn 15, sjukstuga 4, talt 1, och tid 4/2/2/1 för rokeri/tork/hylla/skinnfall. Ingen faktor skalar talen: antalSteg ger framsteg d/u.antal och framat dtSec/t.tid. Burens nivå 4 följer regeln (ett mer än kraven fangstbank och snara), så det är tabellen som är fel. Att talen sänktes vid inmätningen är en gissning, men skillnaden finns.

**kunskapen-2** (delvis, märkbart)  
Kod: `src/sim/framtradande.ts, forelasLar (jämfört med teach i src/sim/teknik.ts)`  
Dokumentet: Fliken Samhället, Teknologi och kunskap, Föreläsningen (10.6.9): "Alla åhörare som är gamla nog att lära sig kommer framåt i ämnet utan slump, lika mycket som 4 lyckade samtal per timme föreläsning (FRAM.lar), gånger framträdandets kvalitet."  
Fynd: I ett lyckat samtal kommer lyssnaren TEKTAL.larFramsteg × (larBas + intelligens/20) framåt i en teknik. Det blir 0,2 för den som har 10 i intelligens. Föreläsningen ger bara larFramsteg × larBas = 0,1 per samtal den motsvarar, och intelligensen räknas inte. En vanlig åhörare får alltså hälften av fyra lyckade samtal, och den kloka får ännu mindre i förhållande till samtalen.  
Prövaren: forelasLar (framtradande.ts:159) lägger till n × TEKTAL.larFramsteg × TEKTAL.larBas, med n = FRAM.lar(4) × h × q. Det blir 0,1 per samtal den motsvarar. teach (teknik.ts) ger larFramsteg × (larBas + intelligens/20), alltså 0,2 för den som har 10 i intelligens. Föreläsningen ger alltså hälften av det dokumentet säger, '4 lyckade samtal', och räknar inte intelligensen.

**kunskapen-3** (delvis, litet)  
Kod: `src/sim/teknik.ts, upptack (anropas från brygg.ts och rester.ts) jämfört med learn`  
Dokumentet: Fliken Samhället, Teknologi och kunskap, Upptäckterna i livet och försöken: "Det episka ögonblicket: varje teknik på nivå 4–5 har en kort text som skrivs i krönikan när någon kommer på den"  
Fynd: Öl, mjöd och gödsel (kompost) är på nivå 5 och har ett episk-fält i TEKNIK. De kommer ändå via upptack(), som ger tekniken till alla som kan kraven på en gång och bara skriver en loggrad. Den episka texten skrivs aldrig i krönikan, och ingen blir den första mästaren. Regeln från 13.10.9 (att förstå av det som hänt gör ingen till uppfinnare) står bara i Färdplanen och inte i avsnittet, och episk-fälten på de tre raderna används aldrig.  
Prövaren: Öl, mjöd och kompost har niva 5 och ett episk-fält, men de kommer bara genom upptack() (brygg.ts:106 och 136, rester.ts:115). upptack anropar kunna() och log(), aldrig learn(), och det är bara learn som skriver t.episk i krönikan. Raderna har inget tid-sätt, inget antal-sätt och inget försök (kanForsoka utesluter tillfalle), så episk-texten används aldrig. Att ingen blir uppfinnare är meningen enligt 13.10.9 (v537), men regeln står bara i Färdplanen. Avsnittet säger fortfarande att varje teknik på nivå 4–5 får sin text i krönikan. Fälten finns troligen kvar för att scenariot episk kräver dem för alla på nivå 4 och uppåt.

**kunskapen-4** (särfall, litet)  
Kod: `src/sim/kunna.ts, FORE_KUNNA, utanFardighet och harFardighet`  
Dokumentet: Fliken Människan, Arbetsdelningen, Skickligheten ger fart och kvalitet (steg 13.9.8): "Allt som görs går fortare och blir bättre ju skickligare den som gör det är. … Det gäller allt som byggs: varje ny sak som görs har sin färdighet för fart och kvalitet. Vakten för skickligheten (13.9.10) larmar i testerna när något saknar den"  
Fynd: FORE_KUNNA räknar upp 15 handlingar vid namn: grop, vittja, skramma, ortPlocka, ortSatta, krukaHem, tatuera, hage, ang, staket, rojaSly, sopor, tomma_latrin, penna och passa. Deras tid påverkas inte av skickligheten, och vakten hoppar över dem, så den larmar inte för dem. Det är en namnlista som undantag från regeln, utan någon rad i ett register.  
Prövaren: FORE_KUNNA i kunna.ts är en fast namnlista med 15 handlingar. utanFardighet hoppar över dem (fore.has(a)), och harFardighet ger false, så START i paborjat.ts:61 sätter tiden utan kunnaFart. hage.ts sätter också min: STAKET.min utan skicklighet. Kommentaren i koden säger själv att 'de äldre arbetena nedan har ännu inte skickligheten i sin tid'. Avsnittet säger att det gäller allt som görs och att vakten larmar när något saknar färdigheten. Undantaget nämns inte där, och det är ingen rad i ett register.

**kunskapen-5** (delvis, litet)  
Kod: `src/sim/teknik.ts, antalSteg`  
Dokumentet: Fliken Samhället, Teknologi och kunskap, Teknikernas passiva sätt: "Ett antal: … Alla vuxna som kan kraven kommer lika långt, gånger nyfikenheten och intelligensen, så den nyfiknaste och klokaste kommer på den först."  
Fynd: Framsteget ges till alla levande som inte är gäster och har fyllt ALDER.uppfinner (12 år). Vuxen är man från ALDER.vuxen (14 år). Barn på 12–13 år kommer alltså lika långt som de vuxna och kan komma på tekniken.  
Prövaren: antalSteg ger framsteg till alla som inte är gäster och har ageOf >= ALDER.uppfinner (12). ALDER.vuxen är 14. Dokumentet säger 'Alla vuxna som kan kraven'. Gränsen är samma som för de andra passiva sätten (thinkWhileWorking, tankePa, försöken), så det är troligen dokumentets ord som är löst. Skillnaden är liten men finns.

**kunskapen-6** (stämmer inte, litet)  
Kod: `src/ui/flikar/teknik.ts, tekHtml`  
Dokumentet: Fliken Samhället, Teknologi och kunskap, Teknikernas takt: "Teknikrädet har fem kolumner och skrollar i sidled, och de öppna tekniker byn är nära visas med hur långt man kommit (steg 4.2.2)."  
Fynd: Antalet kolumner räknas som det största kravdjupet bland de tekniker som syns, plus ett (cols). Teknikerna har sju nivåer, så trädet kan ha upp till sju kolumner. Det är aldrig fast på fem.  
Prövaren: tekHtml i src/ui/flikar/teknik.ts räknar cols = största kravdjupet bland de synliga teknikerna + 1, och bredden är cols × KOLUMN (64). Ramen .ttradram i template.html har bara overflow-x: auto och ingen fast bredd på fem kolumner. Nivåerna går till 7 (tre rader har niva 6 eller 7), så trädet kan få sju kolumner. 'Fem kolumner' stämmer inte.

**kunskapen-2-1** (stämmer inte, märkbart)  
Kod: `src/sim/teknik.ts, TEKNIK (raderna pergament och bok)`  
Dokumentet: Samhället, Teknologi och kunskap › Skriften (Så byggs skriften, Pergamentet): "Pergamentet är en teknik på nivå 6 (kraven garvning och stenhuggarplats) och boken en på nivå 7 (kraven pergament och snickarbänk)."  
Fynd: pergament har niva: 4 och bok niva: 5 (också skrivpulpet 5). Det stämmer med tabellen i Teknikernas passiva sätt (4 och 5) i samma flik, så dokumentet säger emot sig självt, och målet i TEKTAL.nivaDygn blir 5 och 6 dygn i stället för 7 och 8.  
Prövaren: I koden har pergament niva 4 (krav garvning 3 och stenhuggarplats 2), och bok och skrivpulpet niva 5 (krav pergament 4, snickarbank 3, ortkok 3). Det följer nivåregeln och tabellen i samma flik. Avsnittet Så byggs skriften säger nivå 6 och 7 och mål på 7 och 8 dygn. Dokumentet säger alltså emot sig självt, och målet i nivaDygn blir 6 och 7 dygn (index 4 och 5), inte 7 och 8.

**kunskapen-2-2** (stämmer inte, märkbart)  
Kod: `src/sim/teknik.ts, TEKNIK (fältet upptack på raderna)`  
Dokumentet: Samhället, Teknologi och kunskap › Teknikernas passiva sätt (tabellen): "grop Fångstgrop 4 antal radjurFangst: fällt {n} rådjur 5", "bur Bur 5 antal vildsvinFangst … 4", "ost Ost 4 antal mjolkat … 20", "vagn Vagn 5 antal fordonTur … 30", "plog Plog 5 antal dragdjurTur … 15", "ridning Ridning 5 antal korningarHast … 20", "lyra Lyra 4 antal framtradanden … 8", "oljelampa Oljelampa 4 antal ljusBrunna … 20", "fyrfat Fyrfat 4 antal branningKlar_kolmila … 2", "brunn Brunn 4 antal 'smalt sno' … 40", "sjukstuga Sjukstuga 5 antal vard … 20", "talt Tält 5 antal 'resa hemma' … 2"  
Fynd: Koden har mycket lägre antal: grop 2, bur 1, ost 2, vagn 15, plog 8, ridning 9, lyra 4, oljelampa 2, fyrfat 1, brunn 15, sjukstuga 4, tält 1. Smidet har dessutom ett andra antal-sätt (jarnIn 12, köpt eller fått järn) som tabellen inte nämner. Talen ser ut att ha sänkts vid inmätningen utan att tabellen skrevs om.  
Prövaren: TEKNIK har antal grop 2, bur 1, ost 2, vagn 15, plog 8, ridning 9, lyra 4, oljelampa 2, fyrfat 1, brunn 15, sjukstuga 4 och talt 1. Tabellen har 5, 4, 20, 30, 15, 20, 8, 20, 2, 40, 20 och 2. Smedjan har dessutom ett andra antal-sätt, { stat: 'jarnIn', antal: 12 }, och tabellens rad nämner bara branningKlar_blasterugn 2. Inget i antalSteg skalar talen.

**kunskapen-2-3** (stämmer inte, litet)  
Kod: `src/sim/teknik.ts, TEKNIK (fältet tid på raderna rokeri, tork, hylla, skinnfall)`  
Dokumentet: Samhället, Teknologi och kunskap › Teknikernas passiva sätt (tabellen): "rokeri Rökeri 5 tid i torka 8 tim", "tork Torkställning 4 tid i slakta och rensa 10 tim", "hylla Hyllor och kistor 4 tid i station 6 tim", "skinnfall Skinnfäll 4 tid i rock, byxor och skor 6 tim"  
Fynd: Koden har tid 4 för rökeriet, 2 för torkställningen, 2 för hyllan och 1 för skinnfällen, alltså en halv till en sjättedel av tabellens timmar. Det bryter också mot startvärdena i texten ovanför (smalt arbete 6 timmar på nivå 4 och 8 på nivå 5).  
Prövaren: tid i TEKNIK: rokeri 4, tork 2, hylla 2 och skinnfall 1. Tabellen har 8, 10, 6 och 6 tim. framat delar med t.tid direkt, så det är koden som gäller i spelet. Texten ovanför kallar 6/8/10 timmar 'som start', så att talen avviker från startvärdena är inget brott i sig, men tabellens tal är fel.

**kunskapen-2-4** (stämmer inte, märkbart)  
Kod: `src/sim/skrift.ts, SKRIFTER, skrivLust och skrivKlar`  
Dokumentet: Samhället, Skriften › Kvaliteten (10.6.7): "En skrift får kvalitet som andra saker, ur skrivarens skicklighet: hantverk för stenen och skaldskap för allt annat som skrivs." Samt Kvällen vid elden (10.6.5): "Ju högre färdighet i skaldskap, desto oftare."  
Fynd: Varje slag har en egen färdighet i SKRIFTER. Bara helig och poesi har skaldskap. Minne, händelse, lärdom, berättelse, kunskap, lag, karta och byn har berattande. Både skrivvikten (l.w *= … p.skill[SKRIFTER[l.slag].skill]) och kvaliteten (nyKvalitet(…, SKRIFTER[l.slag].skill)) följer därför berättandet för de flesta skrifterna.  
Prövaren: SKRIFTER har skill 'skaldskap' bara för helig och poesi. Minne, handelse, lardom, berattelse, kunskap, lag, karta och byn har 'berattande'. skrivLust gångrar med p.skill[SKRIFTER[l.slag].skill] och skrivKlar slår kvaliteten med samma färdighet. Avsnittet Kvaliteten säger 'skaldskap för allt annat som skrivs', och Kvällen vid elden säger att man skriver oftare med högre skaldskap. Färdplanens 10.6.5 nämner 'berättande och skaldskap', men avsnitten gäller, och där stämmer koden inte.

**kunskapen-2-5** (stämmer inte, märkbart)  
Kod: `src/sim/skrift.ts, lasKlar; skriftTal.ts SKRIFT.bokLar och lasMin; teknik.ts TEKTAL.larlingTim`  
Dokumentet: Samhället, Skriften › Slagen, Kunskap (bok): "Den som uppfyller teknikens krav läser i pass om högst 10 minuter och lär sig utan lärare, långsammare än en lärling och fortare ju klokare hen är"  
Fynd: En läsning tar SKRIFT.lasMin = 2 minuter och ger bokLar × (larBas + intelligens/20) = 0,1 av tekniken för en medelmåttig. Det blir 10 läsningar, alltså 20 minuters läsning. Lärlingen behöver larlingTim = 10 timmars arbete. Räknat per tid går boken ungefär 30 gånger fortare än lärlingen.  
Prövaren: lasKlar ger d = SKRIFT.bokLar(0,1) × (larBas 0,5 + intelligens/20), alltså 0,1 per läsning för en medelmåttig, och en läsning tar SKRIFT.lasMin = 2 minuter. lasNytta har ingen spärr mellan läsningarna så länge tekniken inte är lärd. Det blir 10 läsningar, ungefär 20 minuter. Lärlingen behöver larlingTim = 10 timmars arbete. Dokumentet säger att boken är långsammare än en lärling, men den är många gånger snabbare.

**kunskapen-2-6** (delvis, litet)  
Kod: `src/sim/skrift.ts, skrivLust (blocket bokPlats(s, 'kunskap'))`  
Dokumentet: Samhället, Skriften › Slagen, Kunskap (bok): "Den skrivs helst om det få i byn kan, mer ju äldre den kunniga är, och inte alls när en bok i byn redan rymmer tekniken." Samt När någon skriver: "Risk för glömska: en kunskap som bara en eller två kan, mer om de är gamla"  
Fynd: Lusten är SKRIFT.kunskap × (1 − andelen som kan) + kunskapBas. Åldern på dem som kan finns inte med. Dessutom får tekniker under SKRIFT.bokNiva (2), alltså nivå 1, aldrig någon handbok, vilket dokumentet inte nämner.  
Prövaren: I skrivLust är vikten SKRIFT.kunskap × (1 − andelen som kan) + kunskapBas, och åldern på dem som kan finns inte med, fast dokumentet säger 'mer ju äldre den kunniga är'. t.niva < SKRIFT.bokNiva (2) hoppar dessutom över nivå 1, vilket dokumentet inte säger. Det betyder lite, eftersom nivå 1 är det byn kan från början. Åldersdelen räcker för att fyndet håller.

**kunskapen-2-7** (delvis, märkbart)  
Kod: `src/sim/skrift.ts, skrivLust (avtar = SKRIFT.avtar ** alla.filter(k => k.av.id === p.id).length)`  
Dokumentet: Samhället, Skriften › När någon skriver: "Lusten kommer ur det som annars skulle gå förlorat och ur personen, och den halveras för varje sten hen redan rest." Samt Att skriva och att läsa: "Skrivvikten är den högsta lusten bland slagen som ryms på det hen har, gånger slagets färdighet delat med 20, gånger ljuset på natten."  
Fynd: Vikten för att skriva ett blad eller en bokdel halveras också för varje blad och varje bokdel personen redan skrivit. Efter åtta skrifter är lusten 1/256. Dokumentets formel för skrivvikten har ingen sådan faktor.  
Prövaren: skrivLust: avtar = SKRIFT.avtar(0,5) ** antalet skrifter (blad och bokdelar som finns i ting) som p skrivit, och l.w *= avtar × …. Dokumentet säger bara att lusten halveras för varje sten hen rest, och formeln för skrivvikten i Att skriva och att läsa har ingen sådan faktor. Efter några skrifter slutar personen i praktiken att skriva.

**kunskapen-2-8** (delvis, litet)  
Kod: `src/sim/teknik.ts, kunskapDod; skrift.ts, runstenTimme`  
Dokumentet: Samhället, Skriften › Slagen, Kunskap (bok): "Kunskapen kan därför överleva den sista som kunde den, och krönikan skriver då att konsten står kvar i boken."  
Fynd: kunskapDod skriver ändå "Med X dog konsten …" i krönikan (slaget forlust) och räknar tekForlorad, utan att fråga om en handbok rymmer tekniken. En timme senare skriver runstenTimme att konsten står kvar i boken. Krönikan får alltså båda raderna.  
Prövaren: kunskapDod räknar borta = tekniker som p kunde och ingen levande kan. Den frågar aldrig om en handbok rymmer tekniken, och skriver ändå 'Med X dog konsten …' (forlust) och räknar tekForlorad. runstenTimme skriver sedan 'Ingen i byn kan längre …, men konsten står kvar i … bok'. Krönikan får alltså båda raderna, fast dokumentet bara säger att konsten står kvar i boken.

**kunskapen-2-9** (delvis, litet)  
Kod: `src/sim/framtradande.ts, forelasLar; teknik.ts, teach`  
Dokumentet: Samhället, Teknologi och kunskap › Experten och mästarkunskapen, Föreläsningen (10.6.9): "Alla åhörare som är gamla nog att lära sig kommer framåt i ämnet utan slump, lika mycket som 4 lyckade samtal per timme föreläsning (FRAM.lar), gånger framträdandets kvalitet."  
Fynd: Ett lyckat samtal ger TEKTAL.larFramsteg × (larBas + intelligens/20), alltså 0,2 för en medelmåttig. Föreläsningen ger larFramsteg × larBas per samtal (0,1), utan intelligensen. En medelmåttig åhörare kommer därför halvt så långt som fyra samtal, och intelligensen spelar ingen roll.  
Prövaren: Samma som kunskapen-2. forelasLar ger n × larFramsteg × larBas (0,1 per samtal) utan intelligensen, och teach ger larFramsteg × (larBas + intelligens/20), alltså 0,2 för en medelmåttig. En medelmåttig åhörare kommer halvt så långt som fyra lyckade samtal.

**kunskapen-2-10** (delvis, litet)  
Kod: `src/sim/teknik.ts, antalSteg`  
Dokumentet: Samhället, Teknologi och kunskap › Teknikernas passiva sätt: "Alla vuxna som kan kraven kommer lika långt, gånger nyfikenheten och intelligensen, så den nyfiknaste och klokaste kommer på den först."  
Fynd: Gränsen är ageOf(p) >= ALDER.uppfinner (12 år). Vuxen är ALDER.vuxen (14). Barn på 12–13 år får alltså också framsteg.  
Prövaren: Samma som kunskapen-5. antalSteg använder ageOf >= ALDER.uppfinner (12), och vuxen är ALDER.vuxen (14). Barn på 12–13 år får alltså framsteg, fast texten säger 'Alla vuxna'. Det är troligen avsikten, eftersom det är samma gräns som för de andra passiva sätten, men orden stämmer inte.

**kunskapen-2-11** (delvis, litet)  
Kod: `src/sim/skrift.ts, runstenTimme (folk = living(s).filter(q => q.task?.act !== 'sova'))`  
Dokumentet: Samhället, Skriften › Så byggs skriften (Stenen): "Läsningen är raden skrifter i TAKTER, en gång i timmen: de vakna som är gamla nog och står inom 3 rutor får intrycket i andra hand."  
Fynd: Det finns ingen åldersgräns. Alla vakna inom SKRIFT.las rutor, också spädbarn, får intrycket (lasIntryck) och påminnelsen (paminn). Varken lasIntryck eller intryck i rykten.ts prövar åldern.  
Prövaren: runstenTimme läser folk = living(s).filter(q => q.task?.act !== 'sova') och prövar inte åldern. lasIntryck och intryck i rykten.ts prövar inte heller åldern, och det gör inte paminn eller tanken lasteHeliga. Alla vakna, också spädbarn, får alltså intrycket. Dokumentet säger 'de vakna som är gamla nog'.

**kunskapen-2-13** (stämmer inte, litet)  
Kod: `src/sim/saker.ts, SAKER.pergament och SAKER.blad`  
Dokumentet: Samhället, Skriften › Så byggs skriften (Pergamentet): "Bladet ligger i hög om 20, väger 0,1 och slits dubbelt så fort som skinnet i väta."  
Fynd: Pergamentet har vikt 0.05 och det skrivna bladet 0.05. Det är hälften av dokumentets vikt. Högen om 20 och slitaget (dubbelt skinnets) stämmer.  
Prövaren: SAKER.pergament och SAKER.blad har vikt 0.05 i saker.ts. Avsnittet Så byggs skriften säger att bladet väger 0,1, och att det skrivna bladet har samma vikt som pergamentet. Högen om 20 och slitaget 0.0012 stämmer. Skillnaden betyder lite i spelet, men talet stämmer inte.

## Sorteringen

**kunskapen-1,kunskapen-2-2,kunskapen-2-3**: Dokumentet rättat. Fliken Samhället, Teknologi och kunskap, Teknikernas passiva sätt. Tabellen har nu kodens tal: grop 2, bur nivå 4 och antal 1, rökeri 4 tim, torkställning 2 tim, ost 2, hyllor 2 tim, vagn 15, plog 8, ridning 9, lyra 4, oljelampa 2, fyrfat 1, brunn 15, sjukstuga 4, skinnfäll 1 tim och tält 1. Smidet har fått sitt andra sätt (antal jarnIn: köpt eller fått {n} järn, 12). Under punkten Tid i ett arbete står nu att tabellen visar talen efter inmätningen mot målen (16.2.11–16.2.15), och att tiden eller antalet där är lägre än starten när byarna var för långsamma. Det är därför tabellen inte längre krockar med startvärdena i texten (6 tim på nivå 4, 8 på nivå 5). Talen sänktes av de byggda stegen 16.2.11–16.2.13 och 16.2.15 (inmätningen i npm run teknik, enligt commitarna). Burens nivå ändrades efter regeln i 2.12.9: nivån är ett mer än det högsta kravet. Steg 16.2.13 gav smidet jarnIn.

**kunskapen-2,kunskapen-2-9**: Steg 16.3.226.

**kunskapen-3**: Dokumentet rättat. Fliken Samhället, Teknologi och kunskap, punkten Det episka ögonblicket. En mening är tillagd: en teknik som byn förstår av det som hänt (sädesodlingen, ölet, mjödet och komposten, 13.10.9) har ingen uppfinnare. Alla som kan grunden kan den på en gång, krönikan får en vanlig rad och ingen blir den första mästaren. Det byggda steget 13.10.9 (v537) bestämde detta, men avsnittet hade inte skrivits om. Fälten episk på raderna öl, mjöd och kompost i TEKNIK läses aldrig. De är död data som kan tas bort vid nästa kodgenomgång.

**kunskapen-4**: Steg 16.3.227.

**kunskapen-5,kunskapen-2-10**: Dokumentet rättat. Fliken Samhället, Teknologi och kunskap, Teknikernas passiva sätt, punkten Ett antal. "Alla vuxna som kan kraven" lyder nu "Alla i byn som inte är gäster, är minst 12 år (ALDER.uppfinner, samma ålder som för tid i ett arbete) och kan kraven". Det byggda steget 16.2.10 säger själv att framsteget ges till den som är minst ALDER.uppfinner gammal, och scenariot antal prövar att barnet under den åldern inget får. Tid-sättet har samma gräns i thinkWhileWorking.

**kunskapen-6**: Dokumentet rättat. Fliken Samhället, Teknologi och kunskap, Teknikernas takt. "Teknikrädet har fem kolumner" lyder nu "Teknikrädet har en kolumn för varje steg av krav bland de tekniker som syns, högst sju, och skrollar i sidled". Samma stycke har redan skrivits om till sju nivåer. Kolumnerna har alltid följt kravdjupet, och fem gällde bara när det fanns fem nivåer.

**kunskapen-2-1**: Dokumentet rättat. Fliken Samhället, Skriften, Så byggs skriften (Pergamentet). Pergamentet står nu på nivå 4 och boken på nivå 5. Meningen om ett sjätte och sjunde mål är ersatt av: "Nivån är ett mer än det högsta kravet, så målen för hur länge de får dröja är 5 och 6 dygn (5 och 6 år i spelet)." Regeln i det byggda steget 2.12.9 säger att nivån är ett mer än det högsta kravet. Garvningen har nivå 3 och stenhuggarplatsen nivå 2, så pergamentet får 4. Koden byggdes om efter regeln (commit f67a401c: garvning 3, pergament 4, bok 5), och tabellen i Teknikernas passiva sätt säger redan 4 och 5.

**kunskapen-2-4**: Täcks av ett steg som finns. Steg 16.10.3 slår ihop berättandet med skaldskapet, och då följer allt som skrivs skaldskap utom stenen, som dokumentet säger.

**kunskapen-2-5**: Steg 16.3.228.

**kunskapen-2-6**: Steg 16.3.229.

**kunskapen-2-7**: Kort gg17 på Frågor och val.

**kunskapen-2-8**: Steg 16.3.230.

**kunskapen-2-11**: Steg 16.3.231.

**kunskapen-2-13**: Steg 16.3.232.

