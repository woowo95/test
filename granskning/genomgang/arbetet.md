# Arbetet och gången: 13 fynd som höll

Genomgångens Leta för delen arbetet: 36 påståenden prövades, 18 fynd, 13 höll mot prövaren. Sorteringen (dokumentet rättas, steg sist i 16.3 eller kort på Frågor och val) skrivs in här när den är gjord.

**arbetet-1** (stämmer inte, märkbart)  
Kod: `src/sim/steg.ts: strackaFran och nastaPaStrackan (anropas med RUNDA.syn), nastaMal (ringen(RUNDA.syn, R))`  
Dokumentet: Människan, Behov och arbete, Samlandet, en gång för alla: Synvidden: "Hen ser saker inom synvidden (MINNE), kortare i mörker och tät skog. När hen inte ser något är platsen färdig; i mörkret betyder det att draget hem tar över."  
Fynd: Vilka rutor med saker samlaren ser, och när platsen räknas som färdig, avgörs av den fasta radien RUNDA.syn = 4 rutor, oavsett ljus och skog. sightOf i minne.ts (MINNE.siktSkog 5 och siktOppet 10, gånger ljuset) används bara i nastaMal för att skilja sett från trott bortom de fyra rutorna. I mörker ser samlaren alltså fortfarande 4 rutor bort, och i öppen terräng på dagen aldrig längre än 4.  
Prövaren: Koden visar att fyndet stämmer. strackaFran och nastaPaStrackan anropas med den fasta radien RUNDA.syn = 4 och frågar aldrig sightOf. I nastaMal används sightOf bara i ringen utanför RUNDA.syn. sightOf (minne.ts: siktSkog 5, siktOppet 10, gånger ljuset) avgör alltså inte vilka rutor med saker samlaren går till eller när platsen är färdig. Dokumentet säger att synvidden är MINNE:s och kortare i mörker och tät skog.

**arbetet-2** (saknas, märkbart)  
Kod: `src/sim/steg.ts: rundaRutaIn (grenen tk.hopp) och walk`  
Dokumentet: Människan, Samlandet, en gång för alla: Målet: "Ser hen på vägen en ruta med saker inom synvidden går hen dit, plockar den tom och fortsätter mot målet." och Avstickare bara nära: "På vägen mot målet viker hen av bara för saker inom några rutor från vägen (RUNDA.avstick), annars går hen förbi, så att vägen inte blir ett sicksack."  
Fynd: Medan samlaren går mot ett mål (tk.hopp) anropas bara walk, som går rutt för rutt fram till målet utan att titta efter saker. Hen stannar först vid målet. Något RUNDA.avstick finns inte, och ingen kod viker av mot rutor med saker på vägen.  
Prövaren: I grenen tk.hopp i rundaRutaIn anropas bara walk (steg.ts:1127), och walk tittar inte efter saker. Först när samlaren är framme väljs en sträcka med strackaFran. RUNDA.avstick och ord som 'avstick' finns ingenstans i src/sim. Det 9.2.54 och avsnittet Målet/Avstickare säger saknas alltså.

**arbetet-3** (saknas, märkbart)  
Kod: `src/sim/steg.ts: nastaMal och platsTom; src/sim/minne.ts: trorOm`  
Dokumentet: Människan, Samlandet, en gång för alla: En hörsaga per tur: "Kommer hen till en plats hen hört om och den är tom rättas lärdomen och sprids som i dag, men hen går inte till nästa avlägsna plats hen hört om: resten av turen letar hen vidare i samma riktning bort från byn."  
Fynd: När en plats är tom anropar rundaRutaIn platsTom och sedan nastaMal igen, och nastaMal väger varje gång in alla lärdomar genom trorOm(…, 'osedda'), också sådana hen hört av andra. Inget på uppgiften räknar hörsagor eller låser riktningen efter en tom hörsaga. Steg 9.2.54 är ändå avbockat (v513).  
Prövaren: Efter platsTom anropar rundaRutaIn nastaMal igen, och den väger trorOm(…, 'osedda') för alla lärdomar varje gång. Ingenting på uppgiften räknar hörsagor eller låser riktningen (sökning på hörsag/hort ger inget). Kedjan av hopp, upp till malR = 12 rutor vart, kan därför gå från rykte till rykte. 9.2.54 är avbockat (v513) men kräver en hörsaga per tur.

**arbetet-4** (stämmer inte, märkbart)  
Kod: `src/sim/steg.ts: sokLasare, plockaEn och RUNDA (stenSaker, ater)`  
Dokumentet: Människan, Samlandet, en gång för alla: Allt räknas i saker: "… flintan ligger i hela bitar vid stenarna och i sanden och växer tillbaka långsamt, stenarna är oändliga på bergrutorna, och tändmaterialet ligger överallt i gräs och skog med många saker per ruta."  
Fynd: En ruta vid stenarna har floor(värde × RUNDA.stenSaker) = högst 3 stenar, minus det som plockats där (s.plockat). Plockade stenar växer tillbaka med RUNDA.ater = 1 sten per dygn (ett år i spelet). En ruta kan alltså tömmas, och stenarna tar slut.  
Prövaren: sokLasare ger floor(w × RUNDA.stenSaker) = 3 stenar där w = 1 (stoneDist ≤ 1, också på själva T.Sten-rutan). Längre bort blir det 1 eller 0. Det plockade dras av (plockatKvar med RUNDA.ater = 1 per dygn). Rutorna går alltså att tömma, och stenarna på bergrutorna är inte oändliga som dokumentet säger.

**arbetet-6** (delvis, litet)  
Kod: `src/sim/steg.ts: RUNDA (grenSaker, grenTat, stenSaker, flintTat, ater) och grenarPa/sokLasare; src/sim/eld.ts: tandPaRutan och hoPaRutan (ELD.kvistSaker, ELD.tandAter, MARK.hoTacke)`  
Dokumentet: Människan, Samlandet, en gång för alla: Mängden: "Balansen sitter i mängden på kartan: hur många saker en full ruta har och hur många som växer tillbaka per dygn, ett tal per lager i FYND (bär, rötter, svamp, grenar, hö, flinta)."  
Fynd: Bara bär, rötter och svamp har ett saker-tal i FYND. Grenarnas, stenarnas och flintans antal och återväxt står i RUNDA, där kommentaren säger "de som inte står i FYND". Kvistarna står i ELD (kvistSaker, tandAter), och höet räknas ur gräsets täcke med MARK.hoTacke. Talen ligger alltså utspridda i fyra register i stället för ett.  
Prövaren: Antalet saker finns i FYND bara för bär, rötter och svamp (fältet saker). Grenarna och flintan räknas med RUNDA.grenSaker/grenTat/flintTat/ater, kvistarna med ELD.kvistSaker/tandAter och höet med MARK.hoTacke (hoPaRutan). Dokumentet säger ett tal per lager i FYND, också för grenar, hö och flinta. Skillnaden är bara var talen står och märks inte i spelet.

**arbetet-7** (stämmer inte, märkbart)  
Kod: `src/sim/steg.ts: UTFALL.samla och rundaRutaIn (tk.letat); src/sim/eld.ts: forageItems och tandTa`  
Dokumentet: Människan, Samlandet, en gång för alla: Plocka: "… varje plock lägger en hel sak i bördan när rörelsen är klar, efter en fast och kort tid per sak (RUNDA.plock …). … Inget plockas under gången, och gången är inte arbete." och inledningen: "lika för allt som samlas på marken (… grenar, hö, pinnar, flinta och stenar …)"  
Fynd: Den som hämtar tändmaterial, hö eller grenar (turMal) plockar inte med RUNDA.plock, eftersom sakerPaRutan ger [] för turens mål. Arbetet räknas i stället per tid i forageItems: ELD.hoTakt eller ELD.grenarTakt, gånger färdigheten, årstiden och grenFaktor, med arbetet mot nästa sak sparat i p.delar. Tiden tk.letat är den tid hen gått sedan förra plocket och räknas in (pa = dtSec + tk.letat), så gången ger hö och kvistar. Plocktakten är också ett balanstal, inte en fast tid.  
Prövaren: Fyndet stämmer. rundMal(tk) innefattar turMal, och sakerPaRutan ger då []. Plockgrenen med RUNDA.plock körs alltså aldrig för tändmaterial, hö och grenar. UTFALL.samla räknar pa = dtSec + tk.letat och tar sakerna med forageItems efter ELD.hoTakt/grenarTakt × färdighet × årstid × grenFaktor. Gången ger därmed hö och kvistar. Inledningen till Samlandet, en gång för alla säger att ordningen är lika för grenar och hö, och att inget plockas under gången.

**arbetet-8** (stämmer inte, märkbart)  
Kod: `src/sim/steg.ts: UTFALL.samla, ortPlock och froFynd(s, p, tk, dt); bar('agg', FAGEL.agg * dt / HOUR_S)`  
Dokumentet: Människan, Samlandet, en gång för alla: Allt räknas i saker: "Frön, mossa och rölleka hittas som i dag med en chans per plock, inte per timme."  
Fynd: Röllekan och de andra vilda örterna räknas per tid i ortPlock: rikedom × dt / timme × RUNDA.rolleka, en bråkdel som läggs i bördan. Frön (froFynd) och ägg räknas också per tid. dt innefattar gångtiden sedan förra plocket (tk.letat), så det man hittar beror på hur länge man varit ute och inte på antalet plock.  
Prövaren: ortPlock räknar r.v × dt / HOUR_S × RUNDA.rolleka, och froFynd räknar per dtSec. Äggen räknas som FAGEL.agg × dt / HOUR_S. dt innefattar tk.letat (gångtiden sedan förra stoppet). Dokumentet säger att frön, mossa och rölleka hittas med en chans per plock och inte per timme.

**arbetet-9** (delvis, litet)  
Kod: `src/sim/tider.ts: forLangtArbete och TID_MARG`  
Dokumentet: Människan, Arbetstider (riktlinje): "Därför mäter en vakt i testerna varje arbete när det börjar, också de tider som står utanför registren, och larmar när ett arbete tar längre tid än sitt slag (steg 9.2.63)."  
Fynd: Vakten larmar först när arbetet tar mer än TID_MARG = 1,5 gånger slagets längsta tid. En liten sak får alltså ta 6 minuter, en stor 7,5 och en station 30 utan larm, fast riktlinjen säger 4, 5 och 20.  
Prövaren: forLangtArbete larmar först när tiden är större än TIDSLAG[slag].max × TID_MARG (1,5). Kommentaren motiverar marginalen med den som är långsam, men dokumentet säger bara att vakten larmar när ett arbete tar längre tid än sitt slag, och marginalen nämns inte där. Det gäller bara testvakten och är litet.

**arbetet-10** (saknas, litet)  
Kod: `src/sim/tider.ts: TIDSLAG och tidSlagAv; src/sim/steg.ts: workStep (kommentaren om steg 6.1.10)`  
Dokumentet: Människan, Arbetstider (riktlinje): "En tur att samla får aldrig ta längre än turens längsta tid (6.1.5)." och listan: "En tur att samla eller hugga: en full börda med båda händerna fulla på ungefär 3–10 minuter, gången inräknad"  
Fynd: Turen har inget slag i TIDSLAG. Samlandet är en stund i tidSlagAv, så vakten prövar det aldrig, och workStep säger att "någon fast tid för en tur finns inte". Kommentaren i tider.ts är dessutom inaktuell: turerna "(en full börda på 10–20 minuter) väntar på Björns svar i steg 2.12.4", medan dokumentet säger 3–10 minuter.  
Prövaren: TIDSLAG har inget slag för en tur, och tidSlagAv ger 'stund' för samla, så vakten prövar aldrig samlandet. workStep säger att det inte finns någon fast tid för en tur (6.1.10), och ingen kod sätter en längsta tid för turen. Kommentaren i tider.ts (10–20 minuter, väntar på svar i 2.12.4) är inaktuell: 2.12.4 är avbockat och dokumentet säger 3–10 minuter. Dokumentet säger dessutom emot sig självt: 6.1.10 tar bort turens fasta tid, medan Arbetstider och Målet för en tur kräver en längsta tid.

**arbetet-11** (delvis, litet)  
Kod: `src/sim/steg.ts: RUNDA = balans('runda', { … plock: 2 … })`  
Dokumentet: Människan, Samlandet, en gång för alla: Mängden: "Att plocka upp en sak går fort, ett par sekunder, och tiden är fast (RUNDA.plock), inte ett balanstal."  
Fynd: plock står i balans('runda', …), så det är ett balanstal. Det syns i npm run talen och kan ändras med BALANS= och jamfor --satt eller --svep, trots att kommentaren på raden säger "inte ett balanstal".  
Prövaren: plock står i balans('runda', {…}) tillsammans med de andra talen, så det är ett balanstal som syns i npm run talen och kan svepas. Kommentaren på raden och dokumentet säger att det inte är ett balanstal. Värdet är 2 och fast, så spelet påverkas inte.

**arbetet-2-2** (stämmer inte, litet)  
Kod: `src/sim/saker.ts: SAKER.bage (hanger), läses av hangerVid i src/sim/utrustning.ts`  
Dokumentet: Människan, Arbetstakten och det man bär (Krokarna i bältet): "Var ett redskap hänger är ett fält i sakregistret: i bältet hänger kniven, yxan och spaden, och på axeln spjutet, metspöt, bågen och vattensäcken (Axelremmen)." Också (Axelremmen): "Platsen Axeln rymmer ett av redskapen som sakregistret säger hänger på axeln (spjutet, metspöt, pilbågen eller vattensäcken)".  
Fynd: Pilbågen har hanger: 'balte' i sakregistret. Den hänger alltså på bältets krok och aldrig på axelremmen.  
Prövaren: SAKER.bage har hanger: 'balte', och hangerVid ger då bältets krok, aldrig axeln. Dokumentet säger två gånger att bågen hänger på axeln (Krokarna i bältet och Axelremmen).

**arbetet-2-3** (saknas, litet)  
Kod: `src/sim/saker.ts: SAKER.bage; src/sim/utrustning.ts: handerFor`  
Dokumentet: Människan, Arbetstakten och det man bär (Händerna): "Registret kan låsa en sak till två händer (pilbågen)."  
Fynd: SAKER.bage har inget fält hander. Bara fordonen (kälke, släde, plog, vagn) har hander: 2. handerFor räknar därför bågens händer ur vikten (1), så en vanlig vuxen håller den i en hand.  
Prövaren: SAKER.bage saknar fältet hander, så handerFor ger 1 hand ur vikten (1). Att strid.ts har bågen i TVA_HAND gäller bara skölden i striden, inte bärandet. Sakregistret låser alltså inte pilbågen till två händer, fast avsnittet Händerna säger det.

**arbetet-2-7** (delvis, litet)  
Kod: `src/sim/tider.ts: TIDSLAG med kommentaren ovanför`  
Dokumentet: Människan, Arbetstakten och det man bär (Målet för en tur): "En full börda, båda händerna fulla, tar 3–10 minuter med gången när det finns gott om det man samlar. ... men aldrig längre än turens längsta tid (steg 6.1.5), som ligger inom 3–10 minuter med gången"  
Fynd: TIDSLAG har inget slag för en tur, och samlandet räknas som en stund. Kommentaren säger: "Turerna när man samlar (en full börda på 10–20 minuter) väntar på Björns svar i steg 2.12.4 och står inte här än". Det strider mot 3–10 minuter och mot att 6.1.5 är byggt. Ingen fast längsta tid per tur finns; målet nås bara genom takten.  
Prövaren: Samma sak som arbetet-10. TIDSLAG saknar ett slag för en tur, samlandet är en stund, och turen har ingen längsta tid. Kommentaren om 10–20 minuter och väntan på 2.12.4 strider mot 3–10 minuter och mot att 2.12.4 och 6.1.5 är byggda. Dokumentets avsnitt Målet för en tur kräver en längsta tid, men 6.1.10 tog bort turens fasta tid.


## Sorteringen

**arbetet-1**: Steg 16.3.257.

**arbetet-2**: Steg 16.3.258.

**arbetet-3**: Kort gg25 på Frågor och val.

**arbetet-4**: Steg 16.3.259.

**arbetet-6**: Dokumentet rättat. Människan, Behov och arbete, Samlandet, en gång för alla, stycket Mängden: hö är struket ur listan över lagren i FYND, eftersom höet är gräset sedan 10.10.9 (v529). Listan lyder nu "(bär, rötter, svamp, grenar, kvistar och flinta)", med kvistarna från 9.3.4 (v521), och en mening är tillagd: "Höet är gräset och räknas ur gräsets täcke (Mark, stigar och skog: Höet är gräset)." Att talen för grenar, kvistar, stenar och flinta ligger utanför FYND är koden, och det står i steget nedan.

**arbetet-6, arbetet-11**: Steg 16.3.260.

**arbetet-7**: Steg 16.3.261.

**arbetet-8**: Dokumentet rättat. Människan, Behov och arbete, Samlandet, en gång för alla, stycket Allt räknas i saker. Röllekan blev ett lager i FYND i 9.7.15 (v522), och mossan finns bara i myren sedan 12.1.6 (5d0ef148). Därför är "Frön, mossa och rölleka hittas som i dag med en chans per plock, inte per timme" utbytt mot: "Röllekan och de andra vilda örterna växer i sina lager i FYND och plockas som saker på rutan, som svampen, och mossan plockas i myren (Myrar: Mossan). Frön hittas med en chans per plock, inte per timme." Att örterna, fröna och äggen räknas per tid i koden står i steget nedan.

**arbetet-8**: Steg 16.3.262.

**arbetet-9**: Kort gg26 på Frågor och val.

**arbetet-10, arbetet-2-7**: Dokumentet rättat. Steg 6.1.10 (v385) tog bort turens fasta tid. Dokumentet var gammalt på tre ställen i fliken Människan. (1) Arbetstider (riktlinje): "En tur att samla får aldrig ta längre än turens längsta tid (6.1.5)." är utbytt mot "Turen att samla är också en stund: den har ingen fast tid, och man går hem när händerna är fulla, när arbetet är slut eller när något går före (6.1.10, Hem när händerna är fulla). Att en full börda tar 3–10 minuter kommer ur takten och mängden på kartan." (2) Arbetstakten och det man bär, Målet för en tur: "men aldrig längre än turens längsta tid (steg 6.1.5) ...; sedan går man hem med det man har" är utbytt mot "När det är ont om något tar turen längre. Turen har ingen fast längsta tid: man går hem med det man har när händerna är fulla, när arbetet är slut eller när något går före (Hem när händerna är fulla)." (3) Hem när händerna är fulla: "Turens fasta tid (tur i handlingsregistret) tas bort." lyder nu "Turen har ingen fast tid." Kommentaren ovanför TIDSLAG i src/sim/tider.ts ("10–20 minuter, väntar på Björns svar i steg 2.12.4") är inaktuell. Den skrivs om nästa gång tider.ts ändras (se kortet för arbetet-9).

**arbetet-2-2, arbetet-2-3**: Steg 16.3.263.

