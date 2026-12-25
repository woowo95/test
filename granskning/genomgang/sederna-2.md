# Sederna, vanorna och omtanken, andra varvet: 12 fynd som höll

Genomgångens Leta för delen sederna: 33 påståenden prövades, 13 fynd, 12 höll mot prövaren. Sorteringen (dokumentet rättas, steg sist i 16.3 eller kort på Frågor och val) skrivs in här när den är gjord.

**sederna-v2-1** (delvis, märkbart)  
Kod: `src/sim/seder.ts, drar, drarSed och sedDrag; src/sim/uppvaxt.ts, blekna`  
Dokumentet: Det man varit med om i barndomen drar hela livet, det man varit med om som vuxen bleknar och glöms, och följderna av det byn gör bleknar på ungefär 15 dygn (15 år i spelet, drygt två veckor i verkligheten). (Människan, Vilja och seder, Byggt nu: seder)  
Fynd: Dragningen i sederna bleknar inte. drar och drarSed lägger till hela sedkolumnen gånger uppSteg så länge upplevelsen finns i p.upp, och blekna minskar bara egenskaperna (u.e) och andligheten (u.n). En upplevelse med andlighet (8, minus 4 per steg) drar därför med full styrka i 30 dygn, en tung i 60, och sedan inte alls. Bara följderna och minnena av de döda bleknar gradvis.  
Prövaren: Meningen står i stycket om sederna och gäller alltså det som drar i seden. drar, drarSed och sedDrag lägger till hela sedkolumnen gånger uppSteg för varje rad i p.upp och läser aldrig u.b, och blekna minskar bara u.e och u.n. Bara följderna (foljdNu) och minnena (intryckStyrka) avtar gradvis. Att upplevelsen till slut glöms stämmer, så delvis är rätt. Samma sak som sederna-v2-2-2.

**sederna-v2-2** (delvis, litet)  
Kod: `src/sim/uppvaxt.ts, registret UPPLEVELSER (fältet sed)`  
Dokumentet: Sederna formas av personerna: varje upplevelse (registret UPPLEVELSER) drar personen åt en sed med styrka 1 till 3, och byns sed är snittet av personernas hållning vägt efter inflytande och ledarens vikt. (steg 4.5.4.9) (Människan, Vilja och seder, Från de byggda stegen)  
Fynd: Åtta rader har ingen sedkolumn och drar inte i någon sed: tjuv, bastaVan, slagen, slagenIgen, oknamn, hedersnamn, foralderSop och prastBrot. Ingen rad har styrka 3, den högsta är 2, och flera rader drar i två seder på en gång.  
Prövaren: Registret UPPLEVELSER har åtta rader utan sed (tjuv, bastaVan, slagen, slagenIgen, oknamn, hedersnamn, foralderSop, prastBrot). Den högsta styrkan är 2, och många rader drar i två seder. Meningen säger varje upplevelse, en sed och styrka 1 till 3. Skillnaden är liten och troligen gammal text.

**sederna-v2-3** (stämmer inte, litet)  
Kod: `src/sim/val.ts, spotFor (platsen 'avsides', VAL.narAvstAng 5 och VAL.langtAvsides 9) och toaVal; src/sim/omrade.ts, utanforByn`  
Dokumentet: Man går avsides 5–9 rutor från elden på gräs, i skog eller på sand. (Människan, Vilja och seder, Byggt nu: toa)  
Fynd: Avståndet räknas med utanforByn, alltså 5–9 rutor utanför kanten på byns område, inte från elden. I en stor by blir det mycket längre från elden. Finns en latrin eller ett utedass som inte är fullt går man dit i stället (toaVal, latrinFor), vilket stycket inte säger. Troligen är det texten som är gammal.  
Prövaren: spotFor räknar avsides med utanforByn (5 till 9 rutor utanför byns område), inte från elden, och toaVal skickar personen till närmaste latrin som inte är full. Texten är gammal.

**sederna-v2-4** (stämmer inte, litet)  
Kod: `src/sim/seder.ts, DEF.barn (pos och neg)`  
Dokumentet: Ättens bärkraft – Ättens växt (Människan, Vilja och seder, tabellen över sederna, kolumnen Skala)  
Fynd: I registret, och därmed i spelet, heter sedens sidor Få barn och Många barn. Steg 16.3.318 i Färdplanen använder också de namnen. Det gamla namnet står kvar i tabellen, i Rätt till vård ("Vid Ättens växt vårdas barnen först") och i en kommentar i halsa.ts.  
Prövaren: DEF.barn har pos Många barn och neg Få barn, och steg 16.3.318 använder samma namn. Tabellen, Rätt till vård och fliken Samhället säger Ättens bärkraft och Ättens växt, liksom kommentaren i halsa.ts rad 1060. Bara namnet skiljer.

**sederna-v2-5** (stämmer inte, litet)  
Kod: `src/sim/seder.ts, YRKEN; src/sim/handlingar.ts, fältet yrke på ved, falla, hugga och klyva`  
Dokumentet: Den som lägger klart mer tid än byns snitt på något får en tagg efter namnet: Jägare, Fiskare, Samlare, Vedhuggare, Hantverkare, Berättare, Eldvaktare, Väktare eller Dagdrivare. (Människan, Vilja och seder, Byggt nu: yrkestaggar)  
Fynd: Yrket Vedhuggare finns inte. Taggen heter Trähuggare i YRKEN och på alla fyra handlingarna, och den räknar också virket som klyvs, inte bara veden.  
Prövaren: YRKEN har Trähuggare och ingen Vedhuggare, och ved, falla, hugga och klyva har yrket Trähuggare. Dokumentets lista säger Vedhuggare. Samma sak som sederna-v2-2-8.

**sederna-v2-2-1** (stämmer inte, märkbart)  
Kod: `src/sim/val.ts, bestWork (raden like = lust(..., [w], tot)) och withTools; src/sim/steg.ts rad 1121 (addHabit med tk.act)`  
Dokumentet: Vanan gäller målet, inte metoden. Den som brukar skaffa ved fortsätter skaffa ved, men väljer sätt (samla grenar eller fälla träd med yxa) efter vad den vet om hur mycket varje sätt ger per timme. (Människan, Vilja och seder, Vana mot nya sätt att arbeta)  
Fynd: Vanan räknas per handling. Den som väljer ved men fäller, hugger eller gräver torv (withTools byter handlingen till falla, hugga eller torv) får timmarna på den handlingen, medan lusten till ved bara läser andelen för handlingen ved, alltså grenarna. Den som skaffat ved med yxan i åratal har därför ingen vana vid ved, och timmarna sänker till och med andelen för den som också samlar grenar.  
Prövaren: bestWork räknar lusten med habitShare för bara [w], alltså ved. withTools byter sedan handlingen till falla, hugga eller torv, och steg.ts för timmarna till tk.act. Yxans timmar ger därför ingen vana för ved och sänker andelen, eftersom de räknas i totalen. Färdigheten kan ändå växa, men vanan följer metoden, tvärtemot dokumentet.

**sederna-v2-2-2** (delvis, märkbart)  
Kod: `src/sim/seder.ts, drar, drarSed och sedDrag; src/sim/uppvaxt.ts, blekna`  
Dokumentet: Det man varit med om i barndomen drar hela livet, det man varit med om som vuxen bleknar och glöms, och följderna av det byn gör bleknar på ungefär 15 dygn (Människan, Vilja och seder, Byggt nu: seder)  
Fynd: blekna minskar bara upplevelsens verkan på egenskaperna och andligheten (u.e och u.n). Sederna läser hela sedkolumnen gånger uppSteg så länge upplevelsen finns i p.upp och frågar aldrig hur många steg den bleknat (u.b). Draget i seden är alltså fullt tills upplevelsen glöms och försvinner då på en gång, medan följderna och minnena av de döda bleknar jämnt.  
Prövaren: Samma fynd som sederna-v2-1: sedkolumnen läses med full styrka tills upplevelsen tas ur p.upp, och u.b används inte i seder.ts. Draget försvinner på en gång i stället för att blekna.

**sederna-v2-2-3** (stämmer inte, litet)  
Kod: `src/sim/seder.ts, DEF.barn (pos och neg)`  
Dokumentet: Ättens bärkraft – Ättens växt (Människan, Vilja och seder, tabellen över sederna; samma namn i Hälsa: "Vid Ättens växt vårdas barnen först." och i fliken Samhället)  
Fynd: Seden heter Få barn – Många barn i registret, och det är de orden som visas vid vågen i fliken Seder och i notisen när vågen slår över. Steg 16.3.318 använder också kodens namn, så dokumentet har två namn på samma sed. Antingen är texten gammal eller så ska orden bytas i spelet.  
Prövaren: Samma fynd som sederna-v2-4: registret, vågen i fliken Seder och notisen i sedSida skriver Få barn och Många barn, medan tabellen och Rätt till vård har de gamla namnen.

**sederna-v2-2-4** (stämmer inte, litet)  
Kod: `src/sim/uppvaxt.ts, UPPLEVELSER (fältet sed: gemenskap); src/sim/seder.ts, DEF.gemenskap.foljder`  
Dokumentet: Självförsörjning – Sammanhållning | Empati | – (Människan, Vilja och seder, tabellen över sederna, kolumnen Händelser som påverkar)  
Fynd: Ett tjugotal upplevelser drar i den seden, till exempel att bli bestulen eller lämnad (mot Självförsörjning) och att rädda någon, sörja en förälder, bygga hus ihop eller se någon frysa ihjäl (mot Sammanhållning). Två av dem, frosIhjal och bestulen, är dessutom följder. Tabellen är äldre än registret och har bara fem av de tretton sederna, så här är det texten som ska rättas.  
Prövaren: Tabellraden för Självförsörjning – Sammanhållning har ett streck under Händelser som påverkar. I registret drar ett tjugotal upplevelser i gemenskap, och frosIhjal och bestulen är dess följder. Texten är gammal och ska rättas, inte koden.

**sederna-v2-2-5** (delvis, litet)  
Kod: `src/sim/seder.ts, laggning och sedLaggning; src/ui/flikar/seder.ts, sedLista`  
Dokumentet: Dit hör tre saker: invånarnas läggning (personligheten, och föräldraskapet där det räknas), upplevelserna de minns och minnena av de döda. (Spelaren och bilden, Tydligare gränssnitt: Seder; Vilja och seder, Vågen i sederna, hänvisar dit)  
Fynd: Läggningen innehåller också det var och en tagit av byns egen sed (sedArv gånger arvVikt 0,35) och det avvikarna fått dem att dra åt (sedTal, högst 0,5). Listan i fliken säger ändå bara "Personligheten hos dem som har inflytande, och föräldraskapet där det räknas", så den som läser kan inte se att en del av draget är byns gamla sed. Texten nämner inte heller den fjärde raden, Det som nyss hänt i byn (steg 16.3.324).  
Prövaren: laggning lägger ihop personligheten, arv (sedArv gånger 0,35) och talat (sedTal), och sedLaggning visar summan som Invånarnas läggning. Förklaringen i sedLista nämner bara personligheten och föräldraskapet. Dokumentets tre saker saknar också raden Det som nyss hänt i byn, som finns sedan 16.3.324. Skillnaden är liten.

**sederna-v2-2-7** (delvis, litet)  
Kod: `src/sim/lagar.ts, LAGAR.rostEgendom (prio)`  
Dokumentet: Självförsörjning är också det som väcker lagen om att bara de med egendom röstar. (Människan, Vilja och seder, Sammanhållning styr fördelningen, steg 10.5.1)  
Fynd: Prioriteten är Självförsörjningen gånger hur långt byn står över 0,4 mot Envälde (clamp(rang − 0,4) gånger 0,5 gånger −gemenskap). I en by som är helt självförsörjande men inte tydligt mot Envälde är den alltid 0, så lagen väcks aldrig av Självförsörjning ensam. Villkoret om Envälde står inte i avsnittet.  
Prövaren: prio för rostEgendom är clamp(rang − 0,4) gånger 0,5 gånger Självförsörjningen, så den är 0 när rang är högst 0,4. Med tröskeln 0,25 krävs rang minst 0,9 även vid full Självförsörjning. Självförsörjning ensam väcker alltså aldrig lagen, och varken avsnittet eller steg 10.5.1 nämner Envälde.

**sederna-v2-2-8** (stämmer inte, litet)  
Kod: `src/sim/seder.ts, YRKEN; src/sim/handlingar.ts (yrke på ved, falla, hugga och klyva)`  
Dokumentet: Den som lägger klart mer tid än byns snitt på något får en tagg efter namnet: Jägare, Fiskare, Samlare, Vedhuggare, Hantverkare, Berättare, Eldvaktare, Väktare eller Dagdrivare. (Människan, Vilja och seder, Byggt nu: yrkestaggar)  
Fynd: Det finns inget yrke Vedhuggare. Taggen heter Trähuggare, och det är det ordet som visas i personrutan och i loggen. Ordet vedhuggare finns bara i ryktet "byns bästa vedhuggare" (INTRYCK.yrkeVed), så samma arbete har två ord i spelet.  
Prövaren: Samma fynd som sederna-v2-5: taggen är Trähuggare i YRKEN och på handlingarna. Ordet vedhuggare finns i spelets text bara i ryktet yrkeVed (byns bästa vedhuggare) i rykten.ts, så spelet har två ord för samma arbete.

## Sorteringen

- **sederna-v2-1,sederna-v2-2-2**: Steg 16.3.527
- **sederna-v2-2**: Dokumentet rättat. Fliken Människan, Vilja och seder, Från de byggda stegen: texten säger nu att en upplevelse kan dra åt en eller flera seder med styrkan 1 (lite), 2 (tydligt) eller 3 (mycket), och att en del saknar sed, som att bli slagen eller att se en förälder supa. Stöd: de byggda stegen 16.3.318 och 16.3.319 låter samma rad dra flera seder (bestulen, svalt), steg 12.1.175 gav Såg en förälder supa bara lusten till rus, och skalan 1 till 3 står i registrets kommentar.
- **sederna-v2-3**: Dokumentet rättat. Fliken Människan, Vilja och seder, Byggt nu: toa: man går till en latrin eller ett utedass som inte är fullt, vald efter avståndet och om det är ledigt, och annars avsides 5–9 rutor utanför byns område. Stöd: de byggda stegen 6.2.4 (inget räknas längre från elden), 2.7.2 och 11.1.71 (valet av latrin).
- **sederna-v2-4,sederna-v2-2-3**: Dokumentet rättat. Seden heter nu Få barn – Många barn överallt: fliken Människan (tabellen över sederna och Rätt till vård) och fliken Samhället (Fler påbud senare och listan över var sederna står). Raden Händelser som påverkar säger också följderna Ett barn som dör och ett barn som är nära att svälta. Stöd: det byggda steget 16.3.318 använder namnen. Kommentaren vid VARDRATT i src/sim/halsa.ts och kontrolltexten i scenariot i src/test/scenarier/sjukdom.ts har kvar det gamla namnet; det påverkar inte spelet.
- **sederna-v2-5,sederna-v2-2-8**: Dokumentet rättat. Fliken Människan, Vilja och seder, yrkestaggarna: Vedhuggare är nu Trähuggare, med vad taggen räknar (samla grenar, fälla, hugga ved och klyva virke), och listan står som exempel eftersom YRKEN har fler yrken. Fliken Världen, stycket om att fälla träd med yxa: yrkestaggen heter Trähuggare. Stöd: dokumentet kallar färdigheten Trähuggning (Yrkesnamnen), och yrket står i handlingens rad efter det byggda steget 16.3.320, där klyvningen är med. Inget steg säger uttryckligen att namnet byttes. Ryktet byns bästa vedhuggare är ett binamn för arbetet och får stå kvar.
- **sederna-v2-2-1**: Steg 16.3.528
- **sederna-v2-2-4**: Dokumentet rättat. Fliken Människan, Vilja och seder, tabellen över sederna: raden Självförsörjning – Sammanhållning har nu händelserna åt båda hållen (bestulen och lämnad mot Självförsörjning; se någon frysa ihjäl medan andra har ved, rädda någon, mista en förälder och bygga hus ihop mot Sammanhållning). Raden Vila – Plikt har fått svälten. Stöd: de byggda stegen 13.9.3, 15.1.159 och 16.3.318. De andra sederna står inte i tabellen utan i styckena under den och i registret SEDER.
- **sederna-v2-2-5**: Steg 16.3.529
- **sederna-v2-2-7**: Dokumentet rättat. Fliken Människan, Vilja och seder, Sammanhållning styr fördelningen: texten säger nu att Självförsörjning väcker lagen i en by som också drar tydligt åt Envälde, och att lagen läggs fram oftare ju mer av båda. Stöd: det byggda steget 10.5.1 lät Självförsörjning ta över Ägandets del, och lagens rad i LAGAR har ledarens vilja som orsak. Det är ett förtydligande: inget steg nämner villkoret om Envälde uttryckligen.
