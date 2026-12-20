# Kroppen, kläderna och livet: 15 fynd som höll

Genomgångens Leta för delen kroppen: 38 påståenden prövades, 16 fynd, 15 höll mot prövaren. Sorteringen (dokumentet rättas, steg sist i 16.3 eller kort på Frågor och val) skrivs in här när den är gjord.

**kroppen-1** (stämmer inte, märkbart)  
Kod: `src/sim/forlossning.ts, registret FORLOPP och borjaForlossning`  
Dokumentet: Människan, Hälsosystemet i detalj, Förlossningen (steg 9.5.29): "En vanlig förlossning tar ungefär 2 minuter (12 timmar i spelet), en lång upp till 5 minuter (30 timmar i spelet)."  
Fynd: `tim` räknas i timmar (till = s.now + tim × HOUR, och HOUR är en verklig timme). En vanlig förlossning tar därför 2 timmar (ungefär en månad i spelet), en lång 6 timmar och när barnet ligger fel 8 timmar. Det är 60 gånger längre än dokumentet säger, och modern ligger i sängen hela tiden med en hjälpare bredvid sig.  
Prövaren: Stämmer. I typer.ts är HOUR = 3600 × SEC, alltså en verklig timme (DAY = 24 × HOUR = ett år i spelet). borjaForlossning sätter till = s.now + FORLOPP[f].tim × HOUR, och i steg.ts:999 föds barnet först när now >= p.foder.till. En vanlig förlossning (tim 2) tar alltså 2 verkliga timmar (ungefär en månad i spelet), en lång 6 och när barnet ligger fel 8. Dokumentet säger 2 minuter (12 timmar i spelet) och högst 5 minuter för en lång. Modern ligger kvar (handlingen foder) och hjälparen står hos henne (forlossa, until = q.foder.till) hela tiden. Också 13.10.29 i Färdplanen skriver om felet som "8 timmar i spelet", så felet är troligen att enheten blev HOUR i stället för MIN.

**kroppen-2** (stämmer inte, märkbart)  
Kod: `src/sim/forlossning.ts forlossRisk, och src/sim/liv.ts birth`  
Dokumentet: Människan, Förlossningen, Förloppen: "Ett register FORLOPP med en rad per förlopp och dess chans: … tvillingar (två barn, längre och svårare) och dödfött."  
Fynd: För raden dodfott är barnets risk 1, men forlossRisk gånger den med vårdens minskning (1 − 0,6 × kvaliteten). Med god vård föds barnet levande i upp till 60 % av fallen. birth lägger då ändå radens text till födelseraden och notisen, eftersom namnet inte är 'Vanlig', så att ett levande barn får texten "Barnet var dött när det föddes."  
Prövaren: Stämmer. forlossRisk ger barn = f.barn × minska, där minska = 1 − 0,6 × q. För dodfott (barn 1) blir risken 0,4 med full vårdkvalitet. I liv.ts birth avgör rnd < risk.barn om barnet dör; annars föds det levande, och loggraden och notisen får ändå risk.f.text eftersom namnet 'Dödfött' inte är 'Vanlig'. Ett levande barn får alltså texten "Barnet var dött när det föddes." Ett dödfött barn ska inte kunna räddas av vården.

**kroppen-3** (saknas, märkbart)  
Kod: `src/sim/halsa.ts vardKlar (VARD.forlossa), och src/sim/handlingar.ts forlossa`  
Dokumentet: Människan, Förlossningen, Vården: "Utan hjälp är riskerna högst, med god vård mycket lägre. Hjälparen får Läkekonst av det."  
Fynd: I vardKlar görs forlossa, och sedan återvänder funktionen direkt (return), innan ova(s, p, 'lakekonst', …), gjort och livet. Handlingen forlossa har ingen färdighet och ingen KLAR-funktion i steg.ts. Hjälparen övar alltså aldrig Läkekonst vid en förlossning.  
Prövaren: Stämmer. I halsa.ts vardKlar (rad 1066) görs VARD.forlossa.gor, uppgiften blir forlossa med until = q.foder.till, och sedan kommer return före ova(s, p, 'lakekonst', …), gjort och livet. Handlingen forlossa i handlingar.ts:233 har ingen färdighet, och KLAR i steg.ts har ingen rad för den. Ingen annan kod övar Läkekonst vid födseln (birth gör det inte heller). Hjälparen får alltså aldrig Läkekonst av förlossningen, fast dokumentet säger det.

**kroppen-4** (saknas, märkbart)  
Kod: `src/sim/liv.ts birth, och src/sim/forlossning.ts FORLOPP`  
Dokumentet: Människan, Förlossningen, Efteråt: "Modern vilar några dygn i sängen och är svag efter en svår förlossning; barnet kan vara svagt." Och Förloppen: "lång (modern blir utmattad) … för tidigt fött (ett svagt barn som behöver värme och mat de första dygnen)"  
Fynd: birth sätter task.until = nu och tar bort foder. Modern blir inte liggande någon tid, och hennes hälsa och ork ändras inte. Ett förlopp påverkar bara chansen att modern eller barnet dör vid födseln: för tidigt fött ger ingen svaghet hos barnet och inget behov av värme, och en lång förlossning gör inte modern utmattad.  
Prövaren: Stämmer. birth sätter mother.foder = undefined och task.until = s.now, och moderns hälsa, ork och vila ändras inte. lastBirth används bara för amningen (näringen) och tiden mellan födslarna. FORLOPP har bara mor- och barnrisk; 'lang' och 'tidigt' påverkar inget efter födseln (ingen utmattning hos modern, inget svagt barn som behöver värme). Dokumentets Efteråt och Förloppen beskriver detta. Steg 9.5.29 i Färdplanen räknar inte upp efterförloppet, men det står i avsnittet och är inte byggt någon annanstans.

**kroppen-5** (delvis, litet)  
Kod: `src/sim/liv.ts birth och src/sim/uppvaxt.ts uppvaxtFodd`  
Dokumentet: Människan, Förlossningen, Efteråt: "Familjen, hjälparen och modern minns förlossningen som en upplevelse (en lycklig, en svår eller sorgen efter ett dödfött barn), och gudarna får en händelse som i dag."  
Fynd: Bara föräldrarna får upplevelsen barnFott, och bara när barnet lever. Hjälparen får ingen upplevelse. Det finns ingen upplevelse för en svår förlossning. Ett dödfött barn ger modern bara tanken forloradeBarnet och ingen upplevelse i UPPLEVELSER.  
Prövaren: Stämmer. uppvaxt.ts:286 ger barnFott bara till mor och far, och bara när barnet föds levande (uppvaxtFodd anropas efter grenen för dödfött). Den grenen ger bara tanken forloradeBarnet och notisen. I UPPLEVELSER finns ingen rad för hjälparen, för en svår förlossning eller för sorgen efter ett dödfött barn.

**kroppen-6** (delvis, litet)  
Kod: `src/sim/forlossning.ts vardKvalitet och FORL`  
Dokumentet: Människan, Förlossningen, Vården: "Vårdkvaliteten är summan av det som redan finns i vården: Läkekonst och egna födslar hos den som hjälper, rena händer …, värme (inne vid elden), kokt vatten, remsor till blödningen och örtte till modern efteråt."  
Fynd: Summan tar med Läkekonst, egna barn, Rena händer, ett rum, kokt vatten i byn och remsor. Örtte finns varken som en term i vardKvalitet eller som ett balanstal i FORL. Värmen är att modern ligger i ett rum (roomAt); om det finns en eld räknas inte.  
Prövaren: Stämmer. vardKvalitet summerar lake, egna (högst 3), rena, varm (roomAt(s, m.x, m.y), alltså bara att modern ligger i ett rum, utan någon eld), kokt (kokt vatten i något ting i byn) och remsa. Örtte finns varken som term eller i FORL, fast dokumentet räknar upp "örtte till modern efteråt" i summan. Skillnaden är liten.

**kroppen-7** (särfall, litet)  
Kod: `src/sim/forlossning.ts forlossRisk`  
Dokumentet: Människan, Förlossningen, Förloppen: "Raden säger vad som händer, hur länge, vad som kan gå fel och vad vården kan göra åt det."  
Fynd: barn: f.barn × minska × (FORL.morRisk > 1 ? 0 : 1). När balanstalet morRisk, som enligt kommentaren finns "för scenarierna", höjs över 1 sätts barnets risk till noll. Villkoret finns i simuleringen för att få fram ett testresultat. Det beskriver inte hur världen är.  
Prövaren: Stämmer. forlossRisk har barn: f.barn × minska × (FORL.morRisk > 1 ? 0 : 1). Det enda stället som höjer morRisk är scenariot i src/test/scenarier/folk.ts:198 (BALANS forlossning.morRisk=10000). Villkoret kopplar ett balanstal för moderns risk till barnets risk bara för att få fram ett testläge. Det är en testkrok i simuleringen och beskriver inte hur världen är. I spelet (morRisk 1) märks det inte, men det är gaffatejp enligt Kärnan.

**kroppen-8** (stämmer inte, litet)  
Kod: `src/sim/uppvaxt.ts UPPLEVELSER.smedjan (fältet lar)`  
Dokumentet: Människan, Individer, Upplevelser från de nya systemen: "Växte upp vid smedjan (steg 13.1.7): barnet var ofta nära när det smiddes, får lite mer flit, och Smide går fortare att lära senare; raden har ett eget fält för färdigheten som blir lättare att lära."  
Fynd: Raden smedjan har lar: 'hantverk', med kommentaren "smidet är hantverk". Färdigheten Smide finns i SKILLS, och handlingarna smida och smida_pilar övar 'smide'. Det som blir lättare att lära är därför Hantverk och inte Smide. Raden milan har däremot lar: 'smide'.  
Prövaren: Stämmer. UPPLEVELSER.smedjan har lar: 'hantverk', och UPP_LAR läses i folk.ts ovning med exakt likhet (UPP_LAR.k[u.k] === k). Smida och smida_pilar övar 'smide' (handlingar.ts:416), som sedan 13.9.7 är en egen färdighet i SKILLS/HANT_SKILLS. Smide sätts bara en gång från hantverket när personen skapas, så ett barn som lär sig hantverk fortare får inte fortare Smide. Raden milan har lar: 'smide', och dokumentet säger att Smide ska gå fortare att lära.

**kroppen-9** (delvis, litet)  
Kod: `src/sim/val.ts, raden torstFarligt (torstNod) i nivå 2`  
Dokumentet: Människan, Törst: "När knappt hälften är kvar går man och dricker, och när törsten är nästan slut dricker man genast, före allt annat utom toanöden."  
Fynd: Den farliga törsten är en rad i nivå 2, Nöd och vård, som vägs med poäng mot de andra raderna där (VAL.nodTorst 1,2 mot nodKyla 1,5, nodSar 1,3, nodToa 1,1 och nodSvalt 1, gånger hur långt under gränsen man är). Allt i nivå 1 Fara går före. Kyla och sår kan också gå före törsten, och toanöden går inte alltid före den.  
Prövaren: Stämmer mot meningen i Törst: torstFarligt är en rad på nivå 2 med poängen VAL.nodTorst 1,2 × nodUnder, som vägs mot fryserFarligt (1,5), vardaSig (1,3), toaGenast (1,1) och hungrig (1). Nivå 1 går före. Dokumentet säger dock emot sig självt: Nivåerna i fast ordning säger att det som dödar fortast väger mest inom Nöd och vård, och koden följer den texten. Rättelsen hör hemma i Törst-meningen ("före allt annat utom toanöden"), inte i koden.

**kroppen-2-1** (stämmer inte, märkbart)  
Kod: `src/sim/klader.ts, valMaterial (vikterna KLADER.vKyla 8, vHot 5, vSaknas 3, vGottOm 2, vDyrt 1.5, vFin 1, vVarde 0.5)`  
Dokumentet: Fliken Människan, Striden i detalj, "Plagg och material" (Valet av material): "Bland dem väljer den, som när den väljer aktivitet, i den här ordningen, där varje punkt väger mer än alla punkter efter den: (1) Kylan: …"  
Fynd: Punkterna läggs ihop som en viktad summa, och kommentaren säger själv att "flera senare kan tillsammans väga upp en tidigare". Kylan (8) väger mindre än punkterna efter den tillsammans (5+3+2+1,5+1+0,5 = 13), och hotet (5) mindre än punkterna 3–6 (8). Ett material som inte är varmt nog kan alltså väljas i kylan om det vinner på hot, brist och gott om.  
Prövaren: Stämmer. valMaterial summerar vikterna. Ett material som inte är varmt nog får +8 och kan få −5 för skyddet när hot är sant, och annars 0 i de andra punkterna, totalt 3. Ett material som är varmt nog kan få 0 + 3 + 2 + 1,5 + 1 + 0,5 = 8. När kylan och hotet gäller samtidigt (vinter och vargar) kan alltså ett material som inte håller värmen vinna. Utan hot blir det i värsta fall lika (8 mot 8), och då vinner det som står först. Dokumentet säger att varje punkt väger mer än alla efter den tillsammans, och kodens egen kommentar säger motsatsen.

**kroppen-2-2** (stämmer inte, litet)  
Kod: `src/sim/steg.ts, stepNaken (KLADER.naken i klader.ts)`  
Dokumentet: Fliken Människan, Fler kläder: "Naken (7.7.11): den som är naken blir missnöjd, en ny tanke i humöret som blir starkare ju fler andra i byn som bär kläder"; också i Humör ("Naken (steg 7.7.11)"): "Tanken blir starkare ju fler andra i byn som bär kläder, så att den första som syr sig kläder inte gör resten olyckliga på en gång."  
Fynd: Tanken har alltid styrkan KLADER.naken (−0,15), oavsett hur många andra som bär kläder. Koden följer i stället "Kläderna är ett behov (10.2.72)", som säger "även när ingen annan har kläder", så dokumentet säger emot sig självt. Texterna under 7.7.11 är inte omskrivna.  
Prövaren: Stämmer. stepNaken i steg.ts:1479 ger tanken naken med v = KLADER.naken (−0,15) och räknar inte hur många andra som bär kläder. Fler kläder (7.7.11) och Humör (Naken) säger att tanken blir starkare ju fler andra som bär kläder. "Kläderna är ett behov (10.2.71–72)" säger "även när ingen annan har kläder", och koden följer den. Dokumentet säger alltså emot sig självt, och texterna under 7.7.11 ska skrivas om.

**kroppen-2-3** (stämmer inte, litet)  
Kod: `src/sim/klader.ts, PLAGG_DEF.stovlar (dygn 16) och kladSaker (dygn = plaggets dygn × materialets hallbar)`  
Dokumentet: Fliken Människan, Fler kläder, "Stövlarna (13.2.2)": "De håller dubbelt så länge som skor av harskinn och värmer lite mer än dem genom skaftet …"  
Fynd: Stövlarna görs bara av läder (hallbar 1,5) och håller därför 16 × 1,5 = 24 dygn (24 år i spelet), mot 8 dygn för skor av harskinn: tre gånger så länge, inte dubbelt. Dubbelt blir det bara mot skor av läder (12 dygn).  
Prövaren: Stämmer. PLAGG.stovlar har dygn 16 och slag ['lader'] (läder har hallbar 1,5), alltså 24 dygn (24 år i spelet). Skor av harskinn har 8 × 1 = 8 dygn, och skor av läder 8 × 1,5 = 12. Mot skor av harskinn är det tre gånger så länge och inte dubbelt, som dokumentet säger. Det är litet, men talet i dokumentet stämmer bara mot skor av läder.

**kroppen-2-4** (delvis, litet)  
Kod: `src/sim/stationer.ts, Slöjdbänkens rad i STATIONER (gor, bara, kraver) och FORT_VID_SLOJD; src/sim/redskap.ts, kindFor/materialVal (stövlarna i gruppen skor)`  
Dokumentet: Fliken Människan, Fler kläder, "Stövlarna (13.2.2)": "stövlar sys av 2 läder och 1 rep vid slöjdbänken med bensylen, på 5 minuter."  
Fynd: Stövlarna har ingen egen handling. De görs under handlingen skor, som inte står i slöjdbänkens bara och därför görs för hand var som helst. Slöjdbänken ger bara fart och kvalitet, och inget av det kräver bensylen: kraver gäller bara ryggsäcken och vattensäcken. Det stämmer med den nyare texten i "De enkla kläderna (B.72)" men inte med stövelstycket.  
Prövaren: Stämmer. Stövlarna har ingen egen handling. De görs i gruppen skor (grupp: 'skor'; kindFor och materialVal väljer mellan skornas sorter). 'skor' står i slöjdbänkens gor och i FORT_VID_SLOJD men inte i bara, och kraver gäller bara ryggsack och vattensack. Stövlarna kan alltså sys för hand var som helst och utan bensylen. Det stämmer med B.72 (skinnkläderna sys för hand) men inte med stövelstycket, som säger "vid slöjdbänken med bensylen".

**kroppen-2-5** (delvis, litet)  
Kod: `src/sim/redskap.ts, materialVal (fin = egen && anseendeSym(s, p.id) === '😇'); src/sim/klader.ts, valMaterial`  
Dokumentet: Fliken Människan, "Plagg och material" (Valet av material): "(6) Smak och anseende: den som syr åt sig själv och har högt anseende, eller tycker om fina saker, tar ett finare material, men bara när det inte tar från något ovan."  
Fynd: Bara anseendet räknas. Att någon tycker om fina saker (smak eller personlighet) finns inte i valet. Alla andra drar dessutom aktivt åt det enklare och billigare materialet (finhet och värde med plustecken), vilket dokumentet inte säger.  
Prövaren: Stämmer. materialVal i redskap.ts sätter fin = egen && anseendeSym(s, p.id) === '😇'. Smak och personlighet räknas inte. I valMaterial ger l.fin = false +finhet och +värde, så att alla andra aktivt väljer det enklare och billigare materialet. Dokumentet säger bara att den ansedda, eller den som tycker om fina saker, tar det finare.

**kroppen-2-6** (delvis, litet)  
Kod: `src/sim/mobler.ts, ylleYtter (vaderKrok.ylle)`  
Dokumentet: Fliken Människan, "Ylle och väta (steg 12.4.13)": "Under ett ytterplagg av ylle (kappan eller manteln) blir bara hälften av den kylan kvar (VADER.ullBlot 0,5)."  
Fynd: Varje plagg på platsen yttre av materialslaget ull räknas, och då också tunikan av ylle (PLAGG.tunika har plats 'yttre' och slag tyg/ull). Tunikan av ylle ger alltså samma skydd mot väta som kappan och manteln.  
Prövaren: Stämmer. ylleYtter räknar varje plagg som bärs med plats 'yttre' och materialslag 'ull'. PLAGG.tunika har plats 'yttre' och slag ['tyg', 'ull'], så tunikan av ylle halverar kylan av väta som kappan och manteln. Dokumentet nämner bara kappan och manteln. Skillnaden är liten, och det går att rätta i dokumentet eller i koden.


## Sorteringen

**kroppen-1**: Steg 16.3.250.

**kroppen-2**: Steg 16.3.251.

**kroppen-3**: Steg 16.3.252.

**kroppen-4**: Kort gg23 på Frågor och val.

**kroppen-5**: Steg 16.3.253.

**kroppen-6**: Steg 16.3.254.

**kroppen-7**: Steg 16.3.255.

**kroppen-8**: Steg 16.3.256.

**kroppen-9**: Dokumentet rättat. Steg 13.8.9 är byggt (v537), och stycket Nivåerna i fast ordning är redan omskrivet. Jag rättade stycket Törst i fliken Människan: när törsten är nästan slut blir den en nöd (nivå 2, Nöd och vård). Där vägs den mot kylan, såret, toanöden och svälten efter hur nära döden var och en för. Texten "före allt annat utom toanöden" är borta.

**kroppen-2-1**: Dokumentet rättat. Steg 10.2.38 är byggt (v526) och gjorde valet till en viktad summa. Jag rättade Valet av material i stycket Plagg och material, fliken Människan. Den som syr väger ihop punkterna med var sin vikt (KLADER). De första väger mest, men flera senare kan tillsammans väga upp en tidigare. Sista meningen säger nu att kylan och striden väger mest och att smaken väger minst. "Men bara när det inte tar från något ovan" är borta.

**kroppen-2-2**: Dokumentet rättat. Steg 10.2.72 är byggt (v527), efter 7.7.11 (v507). Det säger att tanken gäller även när ingen annan har kläder. Jag rättade två ställen i fliken Människan. I Fler kläder, punkten Naken (7.7.11), gäller tanken nu även när ingen annan i byn har kläder, med en hänvisning till Kläderna är ett behov. I Humör, stycket Naken (steg 7.7.11), är tanken lika stark när ingen annan har kläder, och den som saknar plagg på en del får en svagare tanke för varje del.

**kroppen-2-3**: Dokumentet rättat. Steg 13.2.2 är byggt (v536) och säger att stövlarna håller dubbelt så länge som skor. Stövlarna görs bara av läder, och plaggets tal är dubbelt (16 mot 8). Jag rättade punkten Stövlarna (13.2.2) i Fler kläder, fliken Människan: de håller dubbelt så länge som skor av läder, 24 dygn mot 12 (24 och 12 år i spelet).

**kroppen-2-4**: Dokumentet rättat. B.72 är byggt (v546), efter 13.2.2. Där står att skorna sys för hand var som helst på 5 minuter och fortare och bättre vid slöjdbänken, och stövlarna hör till skornas grupp. Jag rättade punkten Stövlarna (13.2.2) i Fler kläder, fliken Människan: stövlarna sys av 2 läder och 1 rep, som skorna för hand var som helst på 5 minuter, och fortare och bättre vid slöjdbänken (De enkla kläderna).

**kroppen-2-5**: Kort gg24 på Frågor och val.

**kroppen-2-6**: Dokumentet rättat. Steg 12.4.13 är byggt och säger "ett ytterplagg av ylle". Tunikan sitter på samma plats som kappan och manteln, och enligt Plagg och material kan den göras av ull. Jag rättade stycket Ylle och väta (steg 12.4.13) i fliken Människan: "Under ett ytterplagg av ylle (tunikan, kappan eller manteln)".

