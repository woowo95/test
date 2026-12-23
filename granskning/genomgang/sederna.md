# Sederna, vanorna och omtanken: 17 fynd som höll

Genomgångens Leta för delen sederna: 29 påståenden prövades, 18 fynd, 17 höll mot prövaren. Sorteringen (dokumentet rättas, steg sist i 16.3 eller kort på Frågor och val) skrivs in här när den är gjord.

**sederna-1-1** (stämmer inte, märkbart)  
Kod: `src/sim/seder.ts, SED (rorDygn, foljdDygn), stepSeder, drar`  
Dokumentet: Människan, Vilja och seder (Byggt nu: seder): "Händelser ger en tillfällig knuff som klingar av på ca 6 dygn. Värdet glider långsamt (ca 2 dygn) mot målet."  
Fynd: Värdet glider med tidskonstanten rorDygn = 6 dygn, inte 2. Någon knuff på byns sed finns inte: händelserna drar personerna, genom upplevelser de minns (barndomens står kvar hela livet) och följder som bleknar på 15 dygn. Dokumentets text är äldre än steg 4.5.4.9, som står längre ner i samma avsnitt, så här är det troligen texten som ska rättas.  
Prövaren: stepSeder rör byns värde med tidskonstanten SED.rorDygn = 6 dygn, inte 2. Byns sed har ingen egen knuff: händelserna ligger på personerna (upp, foljd med foljdDygn 15). Steg 13.9.2 och 15.1.123 i Färdplanen säger att minnet gjordes längre, så det är meningen i Människan som är gammal.

**sederna-1-2** (saknas, märkbart)  
Kod: `src/sim/eld.ts, fireWish och eldaVal; src/sim/seder.ts, DEF.forsiktighet.effect`  
Dokumentet: Människan, Vilja och seder (tabellen över sederna, raden Dagens behov – Förutseende, kolumnen Påverkar): "Hur stora förråd byn vill ha, om elden hålls vid liv"  
Fynd: Eldens skötsel läser aldrig seden forsiktighet. Önskan om ved räknas ur kyla, trivsel, andras frysande (seden gemenskap) och plikt; Förutseende gör bara vedförrådets buffert större. Ändå säger sedens egen text i spelet (effect) "och om elden hålls vid liv".  
Prövaren: eld.ts läser aldrig seden forsiktighet. fireWish har bara köld, andras frysande (gemenskap), trivsel och första elden, och eldaVal och tandaVal lägger bara till plikt och avstånd. Seden verkar bara indirekt genom hur stort vedförrådet ska vara, fast både tabellen och sedens effect-text säger att den avgör om elden hålls vid liv.

**sederna-1-3** (delvis, märkbart)  
Kod: `src/sim/seder.ts, DEF (fältet foljder)`  
Dokumentet: Människan, Vilja och seder (Sedernas följder åt båda hållen, steg 15.1.159): "Det som händer i byn drar sederna, och varje sed har följder som drar åt båda hållen, så att en by inte fastnar i en extrem. Varje följd är en rad i sedernas register"  
Fynd: Barn, andlig och rang har inga följder alls i registret. Arbete, gemenskap, nyfikenhet, krig och prat har en enda rad och drar bara åt ett håll. Bara forsiktighet, fortjanst, fejd, natur och rus har följder åt båda hållen. Vanliga upplevelser kan dra åt andra hållet, men de är inga följdrader.  
Prövaren: DEF saknar foljder för barn, andlig och rang, och gemenskap, nyfikenhet, krig och prat har en enda rad åt ett håll. Dokumentet säger 'varje sed ... åt båda hållen'. Två förbehåll: arbete får i praktiken båda hållen, eftersom följden svalt också har arbete +1 i sedkolumnen och foljdHande tar hela kolumnen. Färdplanens steg 15.1.159 säger dessutom 'där det behövs', och dokumentets egen uppräkning ger bara Pratsamhet ett håll.

**sederna-1-4** (delvis, märkbart)  
Kod: `src/sim/uppvaxt.ts, stepUppvaxt, upplev och DEF.overflod (chans 0.01); src/sim/seder.ts, foljdHande`  
Dokumentet: Människan, Vilja och seder (Sedernas följder åt båda hållen): "Varje följd är en rad i sedernas register och händer en gång när det sker, med en chans." och "Arbete: överflöd drar mot vilan."  
Fynd: Chansen 0,01 är satt per timme för upplevelsen, men följden prövas bara den timme överflödet börjar. Då får en vuxen följden med 1 % chans per period av överflöd, så som följd verkar den nästan aldrig. Det som drar mot Vila är upplevelsen, som prövas varje timme och högst fastnar en gång i barndomen och en gång som vuxen.  
Prövaren: stepUppvaxt skickar borjar bara den timme överflödet börjar (borjarNu), och foljdHande prövas då med chansen 0,01. De andra följderna har 0,1 till 0,5. Talet 0,01 är satt per timme (kommentaren vid UPPV.overflodDygn), så följden mot Vila fastnar nästan aldrig, fast steg 15.1.159 ville att överflöd skulle dra starkare.

**sederna-1-6** (delvis, märkbart)  
Kod: `src/sim/seder.ts, updateTags (och kommentarerna vid YRKEN)`  
Dokumentet: Människan, Vilja och seder (Yrken från de nya systemen): "De nya är snäva yrken och prövas före de breda, så att den som mest brygger är bryggare och inte kock."  
Fynd: Ordningen i YRKEN avgör bara vid exakt lika poäng. Alla yrken prövas, och det med högst kvot mot byns snitt vinner. Den som lägger 80 % av tiden på jakt och 5 % på spjut kan därför bli Spjutmakare, om få andra gör spjut.  
Prövaren: updateTags går igenom alla TAGS och tar den högsta kvoten mot byns snitt (> br), så ordningen avgör bara vid exakt lika poäng. De snäva har alltså inget företräde, tvärtemot dokumentet och kommentaren vid YRKEN. Dokumentets exempel klaras ändå, eftersom brygga inte räknas till Kock och kvoten oftast gynnar snäva yrken. Skillnaden är därför snarare liten. Samma fynd som 2-7.

**sederna-1-7** (stämmer inte, litet)  
Kod: `src/sim/seder.ts, YRKEN; src/sim/styre.ts, yrkeNamn (prastAmbete)`  
Dokumentet: Människan, Vilja och seder (Yrken från de nya systemen): "Sex nya yrkestaggar i YRKEN, var och en med sina handlingar: Präst (leder ritualer och talar om tron)" och "Prästen räknar ritualerna och bönen"  
Fynd: Det finns ingen rad Präst i YRKEN, och handlingarna be och ritual har inget yrke. Prästen får namnet av ämbetet (steg 12.1.213), oavsett hur mycket tid hen lägger på tron. Fem av de sex taggarna finns. Koden verkar nyare än texten.  
Prövaren: YRKEN har ingen rad Präst, och be och ritual har inget yrke. yrkeNamn i styre.ts tar namnet ur ämbetet (prastAmbete), enligt det avbockade steget 12.1.213. Stycket i Människan är inte uppdaterat, så det är texten som ska rättas.

**sederna-1-8** (delvis, märkbart)  
Kod: `src/sim/ekonomi.ts rad 39 (ACTS[act].yrke === p.rivalom); src/sim/relationer.ts (p.rivalom = p.tag); src/sim/seder.ts, YRKE_AV och TAGS`  
Dokumentet: Människan, Relationer (Rivalitet): "två som är bra på samma sak (samma yrkestagg) och inte är vänner, eller två som har romans med samma person. De arbetar lite flitigare med det de tävlar om"  
Fynd: Farten jämförs bara med fältet yrke på handlingen. Många taggar får sina handlingar ur YRKE_AV och har inget sådant fält: Kock, Snickare, Slaktare, Odlare, Bryggare, Vävare, Krukmakare, Skald, Garvare med flera. Rivaler i de yrkena arbetar aldrig flitigare. Koden borde fråga TAGS.  
Prövaren: rivalFlit används bara i workRate och jämför ACTS[act].yrke med p.rivalom. Kock, Snickare, Slaktare, Odlare, Bryggare och Vävare med flera får sina handlingar ur YRKE_AV, så villkoret blir aldrig sant för dem. Dessutom anropas workRate bara från arbetsTakt (steg.ts) och skog.ts, så det räcker troligen inte att fråga TAGS för hantverken. Rivaler om samma person utan samma yrke får heller ingen flit.

**sederna-1-9** (saknas, märkbart)  
Kod: `src/sim/strid.ts, ledarPlats (rad 1726)`  
Dokumentet: Människan, Striden (Ledaren, bakgrund): "Seden Förlikning – Fejd (8.3.5) drar åt samma håll som ledarens personlighet; ingen egen sed för blodlust."  
Fynd: Koden läser s.seder.v.strid, en sed som inte finns i SEDER (de heter fejd och krig), och får alltid 0. Typomvandlingen döljer felet, så STRID.ledSed har ingen verkan: bara mod, aggression och byns försiktighet avgör platsen.  
Prövaren: ledarPlats läser s.seder.v.strid genom en typomvandling. SEDER har ingen sed strid, bara fejd och krig, så värdet är alltid 0 och STRID.ledSed har ingen verkan. Dokumentet säger att Förlikning – Fejd ska dra åt samma håll.

**sederna-2-1** (delvis, märkbart)  
Kod: `src/sim/seder.ts naturTanke (anropas bara i src/sim/skog.ts rad 252); src/sim/tankar.ts tradFalldes`  
Dokumentet: Nettoskövling av skog (fällda träd minus återplanterade) och dödade djur ger sämre humör för dem som drar åt Värna, mer ju starkare de tycker. (Människan, Vilja och seder, Ny skala Värna – Bruka, steg 8.4.13, avbockat v510)  
Fynd: naturTanke tar bara emot 'tradFalldes' och anropas bara när ett träd fälls. Inget dödat djur ger någon tanke, fast sedens egen text i SEDER.natur.effect säger att det gör det.  
Prövaren: naturTanke har typen 'tradFalldes' och anropas bara i skog.ts rad 252. Inget i tankar.ts gäller ett dödat vilt djur för den som drar åt Värna (mittDjurDog gäller det egna tamdjuret). Både dokumentet, steg 8.4.13 och sedens effect-text säger att dödade djur ska räknas.

**sederna-2-2** (saknas, märkbart)  
Kod: `src/sim/seder.ts naturTanke; src/sim/skog.ts rad 252; src/sim/val.ts`  
Dokumentet: Nettoskövling av skog (fällda träd minus återplanterade) och dödade djur ger sämre humör för dem som drar åt Värna, mer ju starkare de tycker. Bara de mest extrema vägrar röra skogen alls. (Människan, Vilja och seder, Ny skala Värna – Bruka)  
Fynd: Varje fällt träd ger tanken direkt. Det som planterats (handlingen plantera i skogsvard.ts) räknas aldrig av. Personens dragning i seden natur läses inte när arbete väljs, så ingen avstår från att fälla träd för att hen drar åt Värna.  
Prövaren: Varje fällt träd ger tanken direkt, och s.fallda räknas bara upp, aldrig ner mot det som planterats. drarSed för 'natur' läses inte i val.ts eller skog.ts, så ingen vägrar fälla för sin egen dragning. Bara buden i kyrka.ts och lagen skogsfred kan stoppa fällning, och de är något annat.

**sederna-2-3** (delvis, märkbart)  
Kod: `src/sim/seder.ts sedDrag och sedLaggning; src/ui/flikar/seder.ts sedFormat`  
Dokumentet: Under symbolerna för det som drar seden står en rad som sammanfattar allt invånarna varit med om som drar vågen åt varje håll, i hundradelar, så att man ser varför den lutar som den gör. (Människan, Vilja och seder, Vågen i sederna, steg 10.2.57)  
Fynd: sedDrag räknar bara p.upp och minnena av döda. Följderna (p.foljd, foljdNu), som kan dra en person upp till 0,8 och ingår i drar och sederTarget, saknas, så raderna är inte det vågen går mot, trots att kommentarerna säger det. Någon sammanfattande rad per håll finns inte heller, bara en symbol med ett tal per upplevelse.  
Prövaren: sedDrag räknar bara p.upp och minnen(). foljdNu, som ingår i drar och sederTarget, saknas i både sedDrag och sedLaggning, så raderna summerar inte till målet när någon har en följd, tvärtemot kommentarerna. sedFormat ger en symbol med tal per upplevelse och ingen sammanfattning per håll.

**sederna-2-4** (stämmer inte, grundläggande)  
Kod: `src/sim/seder.ts stepSeder, arv och laggning (SED.arvBarn 3, SED.arvVuxen 40, SED.arvVikt 0,35)`  
Dokumentet: Byns och föräldrarnas seder drar inte i barnen, så att en generation formas av sin egen tid och byn kan svänga mellan generationerna. (Människan, Individer, Uppväxt, steg 3.1.2)  
Fynd: Tvärtom tar barnen byns sed mest av alla: p.sedArv går mot byns sed med tidskonstanten 3 dygn under uppväxten, mot 40 dygn för vuxna, och drar sedan med vikten 0,35. Det följer steg 13.9.2, så det är troligen den äldre texten i Människan som ska skrivas om.  
Prövaren: stepSeder låter p.sedArv gå mot byns sed med arvBarn 3 dygn för barn och arvVuxen 40 för vuxna, och laggning lägger till den med vikten 0,35. Meningen i Människan säger tvärtom, men det nyare avbockade steget 13.9.2 kräver det koden gör. Det är texten som ska rättas.

**sederna-2-5** (delvis, märkbart)  
Kod: `src/sim/seder.ts registret DEF/SEDER, fältet foljder`  
Dokumentet: Det som händer i byn drar sederna, och varje sed har följder som drar åt båda hållen, så att en by inte fastnar i en extrem. (Människan, Vilja och seder, Sedernas följder åt båda hållen, steg 15.1.159)  
Fynd: Åt båda hållen finns följder bara för forsiktighet, fortjanst, fejd, natur och rus. arbete, gemenskap, nyfikenhet, krig och prat har en enda följd åt ett håll, och barn, andlig och rang har ingen.  
Prövaren: Samma fynd som 1-3, och registret visar det: barn, andlig och rang saknar foljder, och flera andra har bara ett håll. Förbehållet är att arbete också får följden svalt (+1 mot Plikt) genom sedkolumnen, och att Färdplanen säger 'där det behövs'.

**sederna-2-6** (stämmer inte, litet)  
Kod: `src/sim/seder.ts YRKEN och YRKE_AV; src/sim/styre.ts yrkeNamn`  
Dokumentet: Sex nya yrkestaggar i YRKEN, var och en med sina handlingar: Präst (leder ritualer och talar om tron), Skald (kväder och uppträder) […] Prästen räknar ritualerna och bönen (Människan, Vilja och seder, Yrken från de nya systemen)  
Fynd: YRKEN har ingen rad Präst, och ritualer och bön ger ingen tagg. Namnet kommer ur ämbetet (prastAmbete i yrkeNamn), som steg 12.1.213 säger. Stycket i dokumentet är inte uppdaterat.  
Prövaren: Samma fynd som 1-7: ingen rad Präst i YRKEN eller YRKE_AV. Namnet kommer ur ämbetet enligt steg 12.1.213, och dokumentets stycke är gammalt.

**sederna-2-7** (stämmer inte, litet)  
Kod: `src/sim/seder.ts updateTags`  
Dokumentet: De nya är snäva yrken och prövas före de breda, så att den som mest brygger är bryggare och inte kock. (Människan, Vilja och seder, Yrken från de nya systemen)  
Fynd: Alla yrken prövas, och det med störst kvot mot byns snitt (r gånger taggPoangBehall delat med många) vinner. Ordningen i YRKEN avgör bara vid exakt lika poäng, så ett brett yrke kan vinna över ett snävt som också når sin gräns.  
Prövaren: Samma fynd som 1-6: högst kvot delat med hur många som har yrket vinner, och ordningen i YRKEN spelar bara roll vid exakt lika poäng. Skillnaden är liten i spelet, eftersom taggen bara är ett namn och kvoten oftast gynnar snäva yrken.

**sederna-2-8** (särfall, litet)  
Kod: `src/sim/seder.ts YRKE_AV och TAGS; src/sim/handlingar.ts fältet yrke i ACTS`  
Dokumentet: Varje arbete som har ett yrke i registret ARBETEN har samma yrke i registret YRKEN. (Människan, Vilja och seder, Yrkena, steg 12.1.32)  
Fynd: Kopplingen mellan handling och yrke ligger på två ställen: fältet yrke på handlingens rad, och listan YRKE_AV som räknar upp handlingar vid namn (slakta, korg, station, grilla, brygga med flera). En ny snickar- eller matsak ger ingen tagg om den inte skrivs in där, trots att filens kommentar säger att yrket står i handlingens rad.  
Prövaren: TAGS slår ihop två källor: fältet yrke i ACTS och den handskrivna listan YRKE_AV i seder.ts. Kommentaren vid YRKEN säger att handlingarna står i handlingens rad. En ny handling utan yrke som inte läggs i YRKE_AV ger ingen tagg. Dokumentets mening bryts inte ordagrant, men särfallet finns och orsakar också felet i 1-8.

**sederna-2-9** (delvis, litet)  
Kod: `src/sim/strid.ts ledarPlats (rad 1723–1727)`  
Dokumentet: En modig och aggressiv ledare går först (👑, mer mod för sidan); en försiktig ledare leder bakifrån. (Människan, Striden: detaljerna, Ledaren i strid, v154)  
Fynd: Koden läser byns sed Förutseende (s.seder.v.forsiktighet), inte ledarens egen dragning. Den läser också en sed 'strid' som inte finns i SEDER, genom en typomvandling, så den delen (STRID.ledSed) är alltid 0 fast sederna Fejd och Krig nu finns.  
Prövaren: Koden läser byns s.seder.v.forsiktighet i stället för ledarens dragning, och seden 'strid' finns inte, så ledSed är alltid 0. Den första delen väger lätt: ledarens mod och aggression finns med, så en ledare med lite mod leder ändå bakifrån. Den andra delen är samma fel som 1-9.

## Sorteringen

- **sederna-1-1**: dokument. Fliken Människan, Vilja och seder, Byggt nu: seder. Knuffen på byns sed och de 2 dygnen är borta. Texten säger nu att händelserna drar i personerna (barndomen hela livet, vuxenlivet bleknar, följderna bleknar på ungefär 15 dygn) och att byns värde glider på ungefär 6 dygn. Stegen 4.5.4.9 (sedEvent borttaget), 13.9.2 (längre minne) och 15.1.123 (följderna) är byggda och ändrade saken.
- **sederna-1-2**: finns. 16.3.203 (Förutseende håller glöden vid liv, fireWish i eld.ts)
- **sederna-1-3,sederna-2-5**: steg 16.3.318.
- **sederna-1-4**: steg 16.3.319.
- **sederna-1-6,sederna-2-7**: kort gg29.
- **sederna-1-7,sederna-2-6**: dokument. Fliken Människan, Vilja och seder, Yrken från de nya systemen. Präst är borttagen ur listan, som nu är fem yrkestaggar. Texten säger att trons präst kallas så efter ämbetet, som ledaren efter sin titel. Steg 12.1.213 är byggt och tog bort raden Präst ur yrkena som räknas ur timmarna.
- **sederna-1-8,sederna-2-8**: steg 16.3.320.
- **sederna-1-9,sederna-2-9**: steg 16.3.321.
- **sederna-2-1**: steg 16.3.322.
- **sederna-2-2**: steg 16.3.323.
- **sederna-2-3**: steg 16.3.324.
- **sederna-2-4**: dokument. Fliken Människan, Individer, Uppväxt. Texten säger nu att upplevelserna både flyttar egenskaperna och drar i sederna, att barnen tar mycket av byns sed under uppväxten och de vuxna lite, och att föräldrarna bara påverkar genom anlagen. Stegen 4.5.4.9 och 13.9.2 är byggda, och Kulturen förstärker sig själv i fliken Spelaren och bilden sade redan detta.
