# Viltet, fisket och sjön, andra varvet: 15 fynd som höll

Genomgångens Leta för delen naturen: 33 påståenden prövades, 15 fynd, 15 höll mot prövaren. Sorteringen (dokumentet rättas, steg sist i 16.3 eller kort på Frågor och val) skrivs in här när den är gjord.

**naturen-v2-1** (stämmer inte, märkbart)  
Kod: `src/sim/sjo.ts, vattenOf (raderna om fl och br); byggnad.ts, blocked; val.ts, bryggSpot`  
Dokumentet: Bygga, odla och äta, Byggsystemet: det som ska byggas, Bryggor (steg 7.3.9–7.3.11): "Vädret: vid torka kan bryggan stå på torr mark, och då fiskar man inte därifrån; vid översvämning står den under vatten och går inte att använda men går inte sönder"  
Fynd: vattenOf lägger först på översvämningens vatten och sätter sedan varje bryggruta till T.Lera, oavsett s.flod. Bryggan räknas därför som torr strand också när stranden runt den står under vatten: blocked släpper igenom den, strandNu godtar den för fiske och vatten, och bryggSpot väljer den utan att fråga om översvämningen.  
Prövaren: vattenOf i sjo.ts lägger bryggrutorna som T.Lera efter översvämningens vatten, utan att se på s.flod. iVattnetNu blir därför falskt på bryggan, blocked släpper igenom den, strandAv räknar den som strand och bryggSpot i val.ts frågar inte om översvämningen. Inget annat ställe stänger bryggan. Dokumentet säger uttryckligen att den inte går att använda då.

**naturen-v2-2** (delvis, märkbart)  
Kod: `src/sim/fisk.ts, stepMjardar och FALLOR (snara, bur); src/sim/djur.ts, viltFallt och fagelFlockar`  
Dokumentet: Människan, Viltet, björnen och rövarna, Beståndet (steg 15.1.169): "Varje art har ett bestånd kring byn som minskar med varje fällt djur och växer tillbaka långsamt, per tid, som hararna."  
Fynd: Haren i snaran och kultingen i buren tas inte ur beståndet: stepMjardar anropar bara takeFrom på lagret jakt och aldrig dodaDjur, så hargrupperna och vildsvinsflocken är lika stora efteråt. Bara gropen har fangad (fangaRadjur). Fåglarna har inget bestånd alls: viltFallt gör ingenting för dem, och flockens storlek är alltid den slumpade 1–3.  
Prövaren: stepMjardar anropar bara takeFrom på lagret jakt för snaran och buren. Bara gropen har fangad och når dodaDjur, som är det enda som sänker s.vilt. viltFallt gör inget för fåglarnas id, och fagelFlockar tar storleken direkt ur slumpen. Uttaget ur jaktlagret påverkar bara var hargrupper finns och hur rikt det är lokalt, inte beståndet. Dokumentet säger att varje art har ett bestånd.

**naturen-v2-3** (särfall, märkbart)  
Kod: `src/sim/fisk.ts, FALLOR.grop; src/sim/djur.ts, radjurVagNu, radjurNara och fangaRadjur`  
Dokumentet: Bygga, odla och äta, Arbetsstationer och möbler, Fångstbänken: "Den är en plats på kartan och fångar de stora djur som går där."  
Fynd: Gropen är låst till rådjuret: ger returnerar alltid 'radjur', och rik, vag och fangad är tre funktioner som bara läser rådjursflockarna. Vildsvinet (steg 10.10.4), också ett stort djur och en rad i samma register FLOCKARTER, kan aldrig falla i den och lockar inte platsvalet. Ett fält på artens rad i FLOCKARTER kunde säga vilka arter gropen tar.  
Prövaren: FALLOR.grop ger alltid radjur, och rik, vag och fangad läser bara rådjuren. Dokumentet säger att gropen grävs där rådjuren brukar gå, och steg 10.2.84 säger 'de stora djur som går där, i dag rådjuret'. Platsvalet efter rådjuren är alltså avsett. Men vildsvinet kom efter det steget som ett stort djur i samma register, och ett vildsvin vid gropen kan aldrig falla i den. Särfallet finns kvar.

**naturen-v2-4** (stämmer inte, märkbart)  
Kod: `src/sim/saker.ts, SAKER (radjur, vildsvin, bjorn, fagel och raderna ...del); src/sim/styckning.ts`  
Dokumentet: Människan, Viltet, björnen och rövarna, Rådjur: "De fälls med spjut och väger 15, så en vanlig vuxen bär hem ett rådjur och en svag styckar det." Styckning: "En styckdel är en sak med djurets art och väger 10, så djuret blir vikten delat med 10 delar, avrundat uppåt." Vildsvinet: "Det fällda djuret väger 25". Björnen: "En fälld björn väger 60 och blir 6 styckdelar". Fåglar: "En fågel väger 8"  
Fynd: Vikterna är kilo sedan steg 16.3.295: rådjuret 25, vildsvinet 80, björnen 250 och fågeln 1. Styckdelarna har egna vikter (rådjur 13, varg 18, vildsvin 27, björn 42), och antalet delar är djurets vikt delat med delens, inte med 10. Antalet delar för vildsvinet (3) och björnen (6) stämmer. Avsnittet har kvar talen från före bytet till kilo och säger emot stycket Vikt i samma flik.  
Prövaren: SAKER har rådjur 25, vildsvin 80, björn 250, fågel 1 och delarna 13, 18, 27 och 42. styckning.ts delar med delens vikt. Dokumentets avsnitt har kvar 15, 25, 60, 8 och 10 från tiden före steg 16.3.295 (vikten i kilo). Antalet delar stämmer. Det är dokumentet som är gammalt.

**naturen-v2-5** (stämmer inte, litet)  
Kod: `src/sim/djur.ts, VILT.tak, viltSteg, kaninStorlek och flockStorlek`  
Dokumentet: Världen, Värmekartor (Harar: kartan och grupperna, Gränser): "Varje grupp har 2–6 harar när beståndet är fullt, och färre när det är lägre". Människan, Viltet, björnen och rövarna: "Rådjur lever i små grupper (2–5)" och "Vildsvinen lever i en flock om 3 till 6 i skogen"  
Fynd: Beståndet är 1 när byn grundas men växer till VILT.tak = 1,5 där ingen jagar, och gruppens slumpade storlek gångras med beståndet (högst 8). Vid fullt bestånd har en hargrupp 3–8 harar, en rådjursgrupp 3–8 (5 × 1,5 avrundat) och vildsvinsflocken 4–8. Talen i dokumentet gäller bara beståndet vid grundandet.  
Prövaren: viltSteg låter beståndet växa mot VILT.tak = 1,5, och kaninStorlek och flockStorlek gångrar den slumpade storleken med beståndet, högst 8. Grupperna blir därför större än dokumentets 2–6, 2–5 och 3–6 där ingen jagar. Dokumentet säger 2–6 'när beståndet är fullt', men i koden gäller det vid 1, som inte är taket. Skillnaden är liten.

**naturen-v2-6** (stämmer inte, märkbart)  
Kod: `src/sim/fynd.ts, FYND; src/sim/redskap.ts, Djurart och DJUR; src/sim/djur.ts, FLOCKARTER, fagelPlatser och bjornStrand`  
Dokumentet: Människan, Viltet, björnen och rövarna, Arterna: "Raden säger vad det fällda djuret väger, om det går att stycka, vad slakten ger (också talg) och var arten trivs (skog, skogskant, buskar, öppen mark, vatten). Varje art har ett eget lager i fyndkartan."  
Fynd: FYND har bara två djurlager: jakt (Harar) och fiske. Rådjuret, vildsvinet, fågeln, björnen och vargen har inget lager, så djurfiltret visar inte var de finns. Raden i DJUR säger varken vikt (den står i SAKER) eller var arten trivs: platsen är fältet plats i FLOCKARTER för rådjuret och vildsvinet och egna funktioner för fåglarna och björnen.  
Prövaren: FYND har bara jakt (Harar) och fiske i gruppen djur. Djurart i redskap.ts har varken vikt eller var arten trivs: vikten står i SAKER och platsen i FLOCKARTER eller i egna funktioner. Dokumentet säger att raden säger båda och att varje art har ett eget lager. Inget annat avsnitt jag hittade tar tillbaka det.

**naturen-v2-7** (saknas, litet)  
Kod: `src/sim/djur.ts, flockOf och flockGrupper (RADJUR.betaSek)`  
Dokumentet: Människan, Viltet, björnen och rövarna, Rådjur: "Rådjur lever i små grupper (2–5) i skogskanten och gläntorna och betar i skymningen."  
Fynd: Rådjuren betar likadant dygnet runt: varje djur står ungefär betaSek (40 s) på en plats och går sedan till nästa, utan att klockan eller ljuset påverkar betet, platsen eller hur många som syns. Ingen dygnsrytm finns för något vilt.  
Prövaren: flockOf räknar betet bara ur tiden delad med betaSek, och flockGrupper bara ur livTim. Varken ljus eller klockslag används. isLight i jakt.ts ändrar bara hur långt bort djuret märker jägaren, inte betet. Skymningen i dokumentet saknas alltså, men betyder lite.

**naturen-v2-2-1** (stämmer inte, märkbart)  
Kod: `src/sim/fisk.ts, stepMjardar och FALLOR.snara/bur (jämför FALLOR.grop med fangad: fangaRadjur)`  
Dokumentet: Fliken Människan, Viltet, björnen och rövarna, Beståndet (steg 15.1.169): "Varje art har ett bestånd kring byn som minskar med varje fällt djur och växer tillbaka långsamt, per tid, som hararna." Och fliken Världen, Värmekartor (Harar): "Jakten tar inget ur kartan. Hararna ligger i ett bestånd för hela kartan, som flockarterna (steg 15.1.200): en fälld hare är borta ur sin grupp, beståndet blir ett djur mindre och växer tillbaka med tiden över hela kartan."  
Fynd: Bara fångstgropen har fangad och tar bort ett djur (dodaDjur). Snaran och buren anropar i stället takeFrom ur viltlagret 'jakt', så ingen hare försvinner ur gruppen och s.vilt.kanin sjunker inte. En snara kan alltså fånga harar hur länge som helst utan att beståndet minskar. En fågel kommer med 30 procents chans ur hararnas lager, också där ingen fågelflock är nära. Lagret från steg 15.1.129 blev kvar för fällorna när 15.1.200 flyttade hararna till beståndet.  
Prövaren: Samma fel som naturen-v2-2: snaran och buren tar ur lagret jakt och aldrig ur beståndet, fast Världen säger att jakten inte tar något ur kartan och att en fälld hare är borta ur sin grupp. Fågeln kommer med 30 procents chans ur hararnas lager, utan att någon fågelflock behöver vara nära. En reservation: uttaget gör platsen lokalt fattigare tills lagret växt tillbaka, men beståndet rörs inte.

**naturen-v2-2-2** (stämmer inte, märkbart)  
Kod: `src/sim/saker.ts, SAKER (radjur, vildsvin, bjorn, fagel, radjurdel, vildsvindel, bjorndel, vargdel); src/sim/styckning.ts`  
Dokumentet: Fliken Människan, Viltet, björnen och rövarna: "En styckdel är en sak med djurets art och väger 10, så djuret blir vikten delat med 10 delar, avrundat uppåt." "De fälls med spjut och väger 15, så en vanlig vuxen bär hem ett rådjur och en svag styckar det." "Det fällda djuret väger 25 och styckas i tre stycken" "En fälld björn väger 60 och blir 6 styckdelar" "En fågel väger 8, styckas inte och ger 1 kött och fjädrar"  
Fynd: Vikterna är i kilo sedan steg 16.3.295: rådjur 25, vildsvin 80, björn 250 och fågel 1. Styckdelarna väger olika: rådjur 13, vargstycke 18, vildsvin 27 och björn 42. Antalet delar är djurets vikt delad med artens egen styckdel, inte med 10. Antalen tre (vildsvin) och sex (björn) stämmer. Alla fem viktuppgifter i avsnittet är från den gamla skalan.  
Prövaren: Samma som naturen-v2-4. SAKER och styckning.ts har kilo och egna delvikter per art, och avsnittets fem viktuppgifter är från den gamla skalan.

**naturen-v2-2-3** (stämmer inte, märkbart)  
Kod: `src/sim/fynd.ts, DEF/FYND; src/sim/redskap.ts, DJUR; src/sim/djur.ts, FLOCKARTER, fagelPlatser och bjornVag`  
Dokumentet: Fliken Människan, Viltet, björnen och rövarna, Arterna: "Raden säger vad det fällda djuret väger, om det går att stycka, vad slakten ger (också talg) och var arten trivs (skog, skogskant, buskar, öppen mark, vatten). Varje art har ett eget lager i fyndkartan."  
Fynd: FYND har bara två djurlager: jakt (hararna) och fiske. Rådjur, vildsvin, fågel, varg och björn har inget lager. Deras platser räknas ur startkartan i djur.ts (flockarterna genom plats 'kant' eller 'skog' i FLOCKARTER). DJUR-raden har varken vikt (den står i SAKER) eller var arten trivs.  
Prövaren: Samma som naturen-v2-6. FYND har bara jakt och fiske som djurlager, och DJUR-raden saknar vikt och var arten trivs. De andra arternas platser räknas i djur.ts.

**naturen-v2-2-4** (delvis, märkbart)  
Kod: `src/sim/djur.ts, markRutor, platserAv, flockStart och fagelPlatser/fagStart (hararna använder skyggOf i start)`  
Dokumentet: Fliken Världen, Värmekartor: "Viltet undviker ett ganska stort område runt lägret och platser där många människor rör sig." Och fliken Människan, Vildsvinet (steg 10.10.4): "Vildsvinen lever i en flock om 3 till 6 i skogen, minst 20 rutor från byn."  
Fynd: Bara hararna väljer plats efter byns område och nött mark (skyggOf). Rådjuren, vildsvinen och fåglarna får sina platser ur marken som den var när byn grundades (startGround) och med avståndet från den första elden (hemAvst 18, 20 och 8 rutor). Växer byn, flyttar den eller hugger den ner skogen kan flockarna ändå dyka upp intill husen, på stigar och där ingen skog finns kvar. Djuren springer bara undan från den som kommer nära.  
Prövaren: skyggOf används bara för hararna och jaktlagret. markRutor räknar platserna för rådjur, vildsvin och fåglar en gång per karta ur startGround och avståndet till den första elden, och slumpStart prövar varken byns område, stigar eller nuvarande skog. Dokumentets 'Viltet undviker' står bland hararnas regler och kan läsas som bara hararna, men vildsvinets 'minst 20 rutor från byn' gäller uttryckligen och hålls inte när byn vuxit eller flyttat.

**naturen-v2-2-5** (särfall, märkbart)  
Kod: `src/sim/fisk.ts, FALLOR.grop; src/sim/djur.ts, radjurVagNu, radjurNara och fangaRadjur (RADJUR.vagR)`  
Dokumentet: Fliken Bygga, odla och äta, Arbetsstationer och möbler (Fångstbänken): "Den är en plats på kartan och fångar de stora djur som går där."  
Fynd: Gropen är bunden till en enda art vid namn: ger returnerar alltid 'radjur', och platsen, chansen och det fångade djuret räknas med funktioner bara för rådjur. Vildsvinet, som också är ett stort skogsdjur och en rad i FLOCKARTER, kan aldrig falla i gropen, och gropen grävs aldrig där vildsvinen går. Registret FLOCKARTER kunde säga vilka arter som fångas.  
Prövaren: Samma som naturen-v2-3: FALLOR.grop är bunden till radjur i ger, rik, vag och fangad, och vildsvinet i FLOCKARTER kan aldrig fångas. Dokumentet nämner rådjurens stråk för platsen, men säger att gropen fångar de stora djur som går där.

**naturen-v2-2-6** (delvis, märkbart)  
Kod: `src/sim/djur.ts, dragOf; src/sim/kampar.ts, KAMPAR (kropp.mod)`  
Dokumentet: Fliken Bygga, odla och äta, Djuren i detalj, Djurens egenskaper (steg 10.10.29): "Arten har ett värde för varje på sin rad, och individen får sitt eget kring artens (INDIVID.spann, en fjärdedel åt båda håll), som de vilda djuren redan har för styrka och snabbhet."  
Fynd: För de vilda djuren stämmer det bara för styrkan och snabbheten. Tåligheten är 1 plus eller minus en fjärdedel för alla arter, utan något värde på artens rad, så björnen och fågeln är i snitt lika tåliga. Modet slumpas jämnt mellan 0 och 1 för varje individ oavsett art: en hare kan få mod 1 och en björn mod 0. Artens mod i KAMPAR (hare 2, varg 10, björn 14) används inte i dragOf. Det byggda steget 10.10.29 säger samma sak som avsnittet. Tamdjuren har egna tal per art.  
Prövaren: dragOf ger tåligheten v(6), alltså 1 plus eller minus en fjärdedel, och modet som en jämn slump 0–1 oavsett art. KAMPAR.kropp.mod läses inte där. Modet används i jaktens upptäckt och i vargflockens mod, så det märks. Dokumentet säger att arten har ett värde för varje egenskap och att individen ligger en fjärdedel kring det, så som tamdjurens tamEg gör.

**naturen-v2-2-7** (stämmer inte, litet)  
Kod: `src/sim/redskap.ts, DJUR.varg och DJUR.kanin (slakt)`  
Dokumentet: Fliken Människan, Kött och fisk för sig: "Vid slakten ger djuren också talg (7.6.2): vargen 1, och kaninen ibland 1, med en chans per djur som repet."  
Fynd: Vargen ger 3 talg och haren ger alltid 1, utan någon chans. Bara repet har en chans (rep). Koden stämmer med fliken Bygga, odla och äta ("kanin 1, rådjur 2, varg 3 och björn 6"), så meningen i Människan är gammal och säger emot den.  
Prövaren: DJUR.varg.slakt har talg 3 och DJUR.kanin.slakt talg 1 utan chans. Bara rep har en chans. Världen säger också att haren ger 1 talg, så meningen i Människan är gammal.

**naturen-v2-2-8** (saknas, litet)  
Kod: `src/sim/djur.ts, flockOf (betaSek) och flockGrupper`  
Dokumentet: Fliken Människan, Viltet, björnen och rövarna, Rådjur: "Rådjur lever i små grupper (2–5) i skogskanten och gläntorna och betar i skymningen."  
Fynd: Rådjuren betar likadant dygnet runt: varje djur står ungefär 40 sekunder på en plats och går sedan till nästa, oavsett ljus och klockslag. Ingen kod i djur.ts låter betet eller flockens plats bero på skymningen. Gruppstorleken 2–5 och skogskanten stämmer.  
Prövaren: Samma som naturen-v2-7: flockOf och flockGrupper bryr sig inte om ljus eller klockslag, så rådjuren betar likadant hela dygnet.

## Sorteringen

- **naturen-v2-1**: Steg 16.3.513
- **naturen-v2-2,naturen-v2-2-1**: Steg 16.3.514
- **naturen-v2-2**: Steg 16.3.515
- **naturen-v2-3,naturen-v2-2-5**: Steg 16.3.516
- **naturen-v2-4,naturen-v2-2-2**: Dokumentet rättat. Steg 16.3.295 (byggt) satte vikten i kilo, och stycket Vikt är redan omskrivet. Rättat i fliken Människan, Viltet, björnen och rövarna: Styckning (delarna väger 13, 18, 27 och 42 kilo och blir två, två, tre och sex; vildsvinet står med bland dem som styckas), Rådjur (25 kilo, de flesta styckar det), Vildsvinet (80 kilo), Björnen (250 kilo) och Fåglar (1 kilo).
- **naturen-v2-5**: Dokumentet rättat. Steg 15.1.169 (byggt) säger att flockarna blir större där ingen jagar, och 15.1.200 gav hararna samma bestånd. Rättat i fliken Världen, Värmekartor (Harar: kartan och grupperna, Gränser): 2–6 harar med beståndet från grundandet och upp till 8 där ingen jagar. Rättat i fliken Människan, Viltet: Beståndet (1 när byn grundas, högst 1,5, högst 8 djur i en flock), Rådjur och Vildsvinet.
- **naturen-v2-6,naturen-v2-2-3**: Steg 16.3.517
- **naturen-v2-7,naturen-v2-2-8**: Steg 16.3.518
- **naturen-v2-2-4**: Steg 16.3.519
- **naturen-v2-2-6**: Steg 16.3.520
- **naturen-v2-2-7**: Dokumentet rättat. Talg i fliken Bygga, odla och äta säger redan kanin 1, rådjur 2, varg 3 och björn 6, och steg 12.1.151 satte harens talg till 1 (står också i fliken Världen). Rättat i fliken Människan, Kött och fisk för sig: haren 1, rådjuret 2, vargen 3, vildsvinet 4 och björnen 6.
