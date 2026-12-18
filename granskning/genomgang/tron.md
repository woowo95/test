# Tron och kyrkan: 22 fynd som höll

Genomgångens Leta för delen tron: 48 påståenden prövades, 24 fynd, 22 höll mot prövaren. Sorteringen står sist i filen.

**tron-1** (stämmer inte, märkbart)  
Kod: `src/sim/religion.ts, TRO.grunda och tecken()`  
Dokumentet: Samhället, Religion > Den första tron: "Chansen att tolka: den som är med om tecknet får en upplevelse, och är hen vuxen med andlighet 70 eller mer är chansen att hen tolkar det till en egen tro ett balanstal per rad i TECKEN (registret TECKENTAL, npm run talen -- tecken), i stället för det gemensamma TRO.grundaChans: 0,3 för de vanliga, 0,6 för de starka och 0,15 för de svaga."  
Fynd: Gränsen är TRO.grunda = 60, inte 70: tecken() släpper igenom alla vuxna med andlighet 60 eller mer.  
Prövaren: religion.ts: TRO.grunda = 60, och tecken() släpper igenom alla med andlighet(s,p) >= TRO.grunda. Avsnittet Den första tron säger 'andlighet 70 eller mer', och inget annat ställe i dokumentet (Samhället eller Färdplanen) ändrar gränsen till 60.

**tron-2** (stämmer inte, märkbart)  
Kod: `src/sim/religion.ts, registret TECKENTAL`  
Dokumentet: Samhället, Religion > Den första tron: "Fler tecken ur det som redan händer i spelet (8.5.18): tornadon som gick förbi byn (0,3); branden som stannade vid byns kant (0,3); den som själv överlevde vargen eller björnen (0,6; de som såg 0,3); ett barn som föddes under åskvädret (föräldrarna, 0,3); en vinter där ingen dog (alla, 0,15); den första skörden på ett fält (de som skördar, 0,3); ett fält som gav dubbelt mot de andra (odlaren, 0,3); ett fynd på en märklig plats (fyndet, 1.7; 0,3); svampen som gav syner (svampförgiftningen som man överlevde, 0,6); en död som sågs i en dröm inom 10 dygn efter dödsfallet (10 år i spelet; 0,6); sjön som frös helt (de som ser vattnet, 0,15); bönen som fick svar (8.5.4; 0,6)."  
Fynd: Nästan alla talen är lägre i koden: tornado 0,25, brandStopp 0,2, overlevde 0,2, barnAska 0,2, ingenDog 0,1, skord 0,1, dubbelt 0,15, fynd 0,1, svampsyn 0,25, dodDrom 0,15, frosjo 0,1 och bonSvar 0,2. Indelningen i 0,3, 0,6 och 0,15 finns inte. Bara de första tecknen (0,3), tvillingarna (0,2) och björnen som vände om (0,1) stämmer.  
Prövaren: TECKENTAL i religion.ts har tornado 0.25, brandStopp 0.2, overlevde 0.2, barnAska 0.2, ingenDog 0.1, skord 0.1, dubbelt 0.15, fynd 0.1, svampsyn 0.25, dodDrom 0.15, frosjo 0.1 och bonSvar 0.2. Dokumentet säger 0,3, 0,6 eller 0,15 för varje rad. Stegen 8.5.18 och 10.3.7 i Färdplanen ger inga andra tal. Bara de första tecknen (0.3), tvillingar (0.2) och bjornVande (0.1) stämmer.

**tron-4** (delvis, litet)  
Kod: `src/sim/religion.ts, ANDE.dromDygn och dromTecken()`  
Dokumentet: Samhället, Religion > Den första tron: "en död som sågs i en dröm inom 10 dygn efter dödsfallet (10 år i spelet; 0,6)"  
Fynd: Fönstret är ANDE.dromDygn = 7 dygn, inte 10. Dessutom gäller det bara den som saknar partner (p.partner === undefined, "sover ensam"), och relationen till den döda måste vara över 50. Inget av villkoren står i dokumentet.  
Prövaren: dromTecken() i religion.ts: ANDE.dromDygn = 7 (dokumentet säger 10). Bara den som saknar partner kan få dodDrom (p.partner === undefined), och relationen ska vara över ANDE.dromOp = 50. Dokumentet nämner inget av villkoren.

**tron-5** (delvis, märkbart)  
Kod: `src/sim/varg.ts, stridens slut (rad ca 695: tecken(s, p, 'overlevde', p.name)); src/sim/bjorn.ts`  
Dokumentet: Samhället, Religion > Den första tron: "den som själv överlevde vargen eller björnen (0,6; de som såg 0,3)"  
Fynd: Bara den som blivit biten av en varg (w.g >= 0.5) får tecknet overlevde. Den som överlever björnen får det inte (bjorn.ts ger bara bjornVande), och de som såg det får inget. TECKENTAL har ett enda tal för raden (0,2).  
Prövaren: 'overlevde' anropas bara i varg.ts:695, och bara för den som blivit biten (w.g >= 0.5). bjorn.ts ger bara 'bjornVande', och ingen fil ger tecknet till dem som såg striden. TECKENTAL har ett enda tal, overlevde 0.2, mot dokumentets 0,6 och 0,3.

**tron-6** (delvis, märkbart)  
Kod: `src/sim/styre.ts, stepStyre()`  
Dokumentet: Samhället, Religion > Den första tron: "en vinter där ingen dog (alla, 0,15)"  
Fynd: Tecknet ingenDog räknas bara inne i grenen där byn har en ledare (st.ledare !== undefined), som en del av ledarens vinter. En by utan ledare får aldrig tecknet, fast vintern är en naturhändelse som inte har med styret att göra.  
Prövaren: Tecknet ingenDog finns bara i styre.ts:1025, inne i if (st?.ledare !== undefined) och vid ledarens vinter. En by utan ledare eller utan styre får det aldrig. Dokumentet säger 'en vinter där ingen dog (alla, 0,15)' och nämner inget krav på ledare.

**tron-7** (saknas, märkbart)  
Kod: `src/sim/kvarlevor.ts, KVARLEVOR och kvarTimme()`  
Dokumentet: Samhället, Religion > Kroppen och graven: "Kroppen blir dålig som maten (2.8): efter 1 dygn (1 år i spelet) ruttnar den, rutan blir smutsig (2.7) och djur kan ta den. En ruttnande kropp är värre att se, dubbelt mot en död, så byn vill få den i jorden före dess."  
Fynd: Kroppen har inget ruttnande läge. Den ligger kvar med samma tanke tills den försvinner efter haller = 8 dygn. Ingen ruta blir smutsig (smuts.ts känner inte till kvarlevor), och synen blir inte värre med tiden. Djur tar kroppen bara efter en vargstrid som vargarna vunnit (varg.ts).  
Prövaren: KVARLEVOR i kvarlevor.ts har bara haller (8 dygn för en kropp), och efter det tas kroppen bort. Kroppen har inget ruttnande läge efter 1 dygn. Synen ger samma tanke (se −0.1) hela tiden och blir inte dubbelt så svår. smuts.ts nämner inte kvarlevor.

**tron-8** (delvis, litet)  
Kod: `src/sim/kvarlevor.ts, KVAR.nara och kvarTimme()`  
Dokumentet: Samhället, Religion > Kroppen och graven: "den som ser kroppen på kartan får \"såg en död\" en gång per död, med humöret −0,05 för en främling, −0,1 för en bybo och −0,2 för någon hen hade en relation till (över REL.saknar), och barn dubbelt."  
Fynd: Främlingen ger −0,05 och bybon −0,1, men för den som stod den döda nära multipliceras det med KVAR.nara = 2,5, alltså −0,25 i stället för −0,2. Ingenting gör det dubbelt för barn.  
Prövaren: kvarTimme(): kropp −0.1, framling −0.05, och för den som stod den döda nära (nara(): partner, förälder, barn eller op > 40) multipliceras det med KVAR.nara 2.5, alltså −0.25 i stället för −0.2. Varken tanke() eller think() gör det dubbelt för barn. Skillnaden är liten.

**tron-9** (delvis, litet)  
Kod: `src/sim/kult.ts, profetSteg()`  
Dokumentet: Samhället, Religion > Det religionen kan ha: "Profeter: en person med mycket hög andlighet och karisma som får en syn (i dröm, feber eller svält)."  
Fynd: Synen kommer med chansen KULT.profetChans per timme till varje troende med andlighet 88 och karisma 13, vad hen än gör. Hen behöver inte sova, ha feber eller svälta.  
Prövaren: profetSteg() i kult.ts anropas varje timme för alla levande (kultTimme). Villkoren är bara tro, andlighet >= 88, karisma >= 13 och chansen KULT.profetChans. Det finns inget krav på sömn, feber eller svält, som dokumentets 'i dröm, feber eller svält' säger. Skillnaden är liten.

**tron-2-1** (stämmer inte, märkbart)  
Kod: `src/sim/troshus.ts, TROSHUS.storlek och troshusForslag`  
Dokumentet: Samhället, Religion, Planens delar (steg 10.3.18, startvärden): "Frågorna kräver samma tyngd som ett bud av storlek 3 och tävlar med trons andra frågor om vad som tas upp i trons krets"  
Fynd: TROSHUS.storlek är 2 (kommentaren: 'trons tyngd som behövs innan planen tas upp (som ett bud av den storleken)'), och troshusForslag frågar rymsBud(s, tr, TROSHUS.storlek). Planen tas alltså upp vid tyngden 3 i stället för 8.  
Prövaren: troshus.ts: TROSHUS.storlek = 2 och troshusForslag gör rymsBud(s, tr, TROSHUS.storlek). tyngdFor(2) = TYNGD.s2 = 3, medan dokumentet kräver storlek 3, alltså tyngden 8. Planen tas därför upp mycket tidigare.

**tron-2-2** (stämmer inte, litet)  
Kod: `src/sim/troshus.ts, TROSHUSNAMN`  
Dokumentet: Samhället, Religion, Planens delar: "Namnet: första raden som passar av Tempel (väggar av sten), Kyrka (En-sidan och Präster-sidan), Blothus (Krigisk och ett bud om offer), Helgedom (Var och en-sidan eller ett trångt hus) och Hov (annars)."  
Fynd: Registret har Tempel, Kyrka, Helgedom, Vé, Hörg och Hov. Blothus finns inte. Helgedom kommer av Natur-sidan (sida0(natur) >= 0,4), inte av Var och en-sidan. Ett trångt hus ger Vé, och Hörg (utan gudabild och bänkar) är en egen rad som dokumentet inte nämner.  
Prövaren: TROSHUSNAMN har Tempel, Kyrka, Helgedom (sida0 natur >= 0.4), Vé (trångt), Hörg (ingen gudabild och inga bänkar) och Hov. Blothus finns inte, Helgedom kommer från Natur-sidan och inte från Var och en-sidan, och Vé och Hörg nämns inte i dokumentet.

**tron-2-3** (delvis, litet)  
Kod: `src/sim/troshus.ts, TROSHUS_DELAR.storlek.passar`  
Dokumentet: Samhället, Religion, Planens delar: "Fest och Sprider sig ger rymligt, Försakelse trångt, annars lagom."  
Fynd: Bara skalan Fest – Försakelse räknas (mal = 1 + sida0(tr, 'fest')). Sprider sig – Ärvs påverkar inte valet av storlek.  
Prövaren: TROSHUS_DELAR.storlek.passar räknar bara mal = 1 + sida0(tr, 'fest'). Skalan Sprider sig – Ärvs påverkar inte storleken.

**tron-2-4** (saknas, märkbart)  
Kod: `src/sim/kult.ts, ritualTimme, festMat och valsigna; src/sim/relationer.ts (där bröllopet läggs i kön)`  
Dokumentet: Samhället, Religion, Ritualerna, Bröllopet (8.5.13 och 10.3.3): "en hel mat per närvarande ur byns förråd, 0,08 i humör för alla och 0,15 för paret, och relationen mellan familjerna går uppåt."  
Fynd: När bröllopet slutar får de närvarande humör och mat, och vid ett välsignat bröllop tro. Ingenstans höjs relationen mellan brudparets familjer.  
Prövaren: När bröllopet slutar gör ritualTimme bara tanke (humör), tro och festMat. valsigna sätter bara tr.brollop och tron. Ingen fil (kult, kultlatt, relationer, giftermal) höjer relationen mellan familjerna vid bröllopet. giftermal.ts gäller släktband mellan byar.

**tron-2-5** (stämmer inte, litet)  
Kod: `src/sim/relationer.ts (nyRitual 'brollop' med fran = s.now + FEST.brollopFore * HOUR); src/sim/kult.ts, ritualTimme`  
Dokumentet: Samhället, Religion, Ritualerna, Bröllopet: "när ett par gifter sig (3.1.1) samlas hela byn vid elden på kvällen i 2 timmar."  
Fynd: Bröllopet börjar FEST.brollopFore (2) timmar efter giftermålet, vilken tid på dygnet det än är. ritualTimme startar den första ritualen i kön vars fran har passerat och tittar inte på klockan, så bröllopet kan hållas mitt på dagen eller på natten.  
Prövaren: relationer.ts lägger bröllopet i kön med fran = s.now + FEST.brollopFore * HOUR (2 h). ritualTimme, som anropas varje timme via kultTimme (TAKTER 3600 s), tar den första i kön vars fran har passerat och tittar inte på klockan. Bröllopet kan alltså hållas när som helst på dygnet, inte 'på kvällen'.

**tron-2-6** (stämmer inte, litet)  
Kod: `src/sim/kyrka.ts, BUD.vanligBegr.om och BUD.tystBegr.om (BEGR_TAL.vakaTim)`  
Dokumentet: Samhället, Religion, Ritualerna, Begravningen (8.5.6): "I den vanliga samlas trosfränderna och familjen vid graven i 1 timme, och det ger deltagarna 0,05 i humör och tron 2."  
Fynd: Själva ritualen varar 1 timme (RITUALER.begravning.tim = 1 i kult.ts), men budens texter i fliken Religion säger att de samlas vid graven under BEGR_TAL.vakaTim, alltså vakans 4 timmar ur BEGRAVNINGAR.vaka. Spelaren läser fel längd för både den vanliga och den tysta begravningen.  
Prövaren: RITUALER.begravning.tim = 1 i kult.ts stämmer med dokumentet. Men budens texter i kyrka.ts (tystBegr.om och vanligBegr.om) skriver 'samlas vid graven under spelTid(BEGR_TAL.vakaTim)', och vakaTim kommer från BEGRAVNINGAR.vaka.tim (4). Spelaren läser alltså fel längd. Det är bara text.

**tron-2-7** (stämmer inte, litet)  
Kod: `src/sim/religion.ts, ETIKETTER`  
Dokumentet: Samhället, Religion, Tyngdens delar (startvärden): "Etiketten är den första som stämmer: Kyrka (ett hus står klart), Präst (tron har en präst), Seder (en helig plats som inte är vanhelgad), Delad tro (tron har fått sitt namn), annars Personlig tro."  
Fynd: Raden för en tro med en helig plats som inte är vanhelgad heter 'Helig plats' och inte 'Seder'. Den etiketten visas i fliken Religion (ui/flikar/religion.ts, troEtikett).  
Prövaren: ETIKETTER i religion.ts har raden namn 'Helig plats', där dokumentet säger 'Seder'. Övriga rader och deras ordning stämmer. Det är bara en etikett.

**tron-2-8** (stämmer inte, litet)  
Kod: `src/sim/farg.ts, GUDFARG och trosFarg`  
Dokumentet: Samhället, Religion, Trons färg (steg 13.3.5): "Varje rad i GUDAR har en färg ur FARGER ... Trons färg är färgen hos den gud tron föddes med, och när den guden bleknat bort färgen hos den gud som har flest som ber till den."  
Fynd: Färgerna står i en egen tabell (GUDFARG i farg.ts), inte på raderna i GUDAR. När den första guden bleknat tar trosFarg gudarOf(tr)[0], alltså den äldsta guden som finns kvar. Spelet håller inte reda på vem som ber till vilken gud.  
Prövaren: trosFarg i farg.ts tar GUDFARG[g.omr[0]], och när den första guden bleknat tar den gudarOf(tr)[0], den äldsta som finns kvar. Gud har inget fält för vem som ber till den, så 'flest som ber till den' räknas inte. Att färgen står i en egen tabell och inte på raden i GUDAR betyder lite. Skillnaden i spelet är liten.

**tron-2-9** (delvis, märkbart)  
Kod: `src/sim/kyrka.ts, KYRKUTGIFTER och utgiftNu`  
Dokumentet: Samhället, Religion, Kyrkans ekonomi (steg 10.3.17): "Ordningen styrs av trons skalor: försörja prästerna (Präster), bygga trons hus, heliga platser och gudabilder (alla, mest när tron är stark), högtider (Fest), begravningar och gravgåvor (Livet efter), gåvor till de fattiga (Öppen, Sprider sig), framträdanden som sprider tron eller minnet av en död troende (Sprider sig, steg 10.7.18) och att betala ett heligt krig (Krigisk). Utgifterna är rader i ett register"  
Fynd: Registret har tre rader: prast, fattig och fram. Gåvorna till de fattiga vägs bara efter Öppen – Sluten, inte efter Sprider sig. Högtiderna, begravningarna med gravgåvorna och det heliga kriget har inga rader. Högtidens och gravölets mat tas visserligen ur kyrkans egendom, men det sker i ritualerna och inte som utgifter som vägs efter skalorna.  
Prövaren: KYRKUTGIFTER har bara prast, fattig (vägs efter skalaV 'oppen', inte 'sprid') och fram. Högtider, begravningar och gravgåvor och heligt krig saknas som utgifter som vägs efter skalorna. Trons hus avgörs i planen (troshus), inte som utgift.

**tron-2-10** (delvis, märkbart)  
Kod: `src/sim/kyrka.ts, budBrutet`  
Dokumentet: Samhället, Religion, Hur bud antas och bryts: "Att bryta ett bud ger skuld, sämre relationer med trosfränderna och svagare tro."  
Fynd: budBrutet ger skuld (KYRKA.skuld), svagare tro (KYRKA.skuldTro) och en tanke med sämre humör. Relationen till trosfränderna rörs inte. Bara när prästen bryter ett bud blir det en händelse (prastBrot), och då får de som ser det tvivel.  
Prövaren: budBrutet() i kyrka.ts ger skuld, minskar troStyrka och ger tanken brotBud. Relationen till trosfränderna rörs inte, och p.skuld används annars bara av bikten. Bara prästens brott blir en händelse (prastBrot) som ger dem som ser det tvivel.

**tron-2-11** (delvis, litet)  
Kod: `src/sim/kyrka.ts, TROS_UPP (raden nyttBud) och kyrkaKvall`  
Dokumentet: Samhället, Religion, Hur bud antas och bryts: "Bland det tron har tyngd för och som passar skalorna går buden vars tillfälle är nu först (högtiden för tidsåldern som råder, ett bröllop eller ett barn bland de troende de senaste 2 dygnen, 2 år i spelet)."  
Fynd: Ett bud vars tillfälle är nu får bara KYRKA.nu (0,5) lagt till sin prio. Ett annat förslag som talaren väger mer än 0,5 högre går ändå före, så tillfällets bud går inte alltid först. Högtidens bud har dessutom ingen nu-funktion och lyfts inte fram alls; det begränsas bara av hogtidNu.  
Prövaren: Huvudpåståendet stämmer: TROS_UPP nyttBud lägger bara till KYRKA.nu = 0.5 till prio, som är en summa av röstdelar (budRost). kyrkaKvall tar det högsta, så ett förslag med mer än 0,5 högre röst går före. Men tilläggsdelen är fel: högtidens bud har nu: () => true (kyrka.ts:249) och lyfts alltså fram.

**tron-2-12** (delvis, litet)  
Kod: `src/sim/kult.ts, ritualTimme (ledd och troF)`  
Dokumentet: Samhället, Religion, Kläderna (steg 10.3.11): "Leder prästen en ritual i dräkten får de som är med lite starkare tro och bättre humör, som när ett krav följs. Saknas dräkten ger prästens ledning inget extra humör, och tron växer hälften så mycket av ritualen."  
Fynd: ledd och troF räknas ur att tron har en präst (prastOf) och om hen bär dräkten. Det kontrolleras inte att prästen är bland dem som är med (med). Ritualen räknas alltså som ledd av prästen också när prästen sover eller är någon annanstans, och den halverade tron slår till även fast prästen inte var där.  
Prövaren: I ritualTimme räknas pr = prastOf(s, tr), ledd och troF ur pr och barDrakt(s, pr) utan att det kontrolleras att med.includes(pr). Prästen räknas som ledare och den halverade tron slår till fast prästen inte var med. Raden nedanför (prastMinns) kontrollerar däremot med.includes(pr).

**tron-2-13** (delvis, litet)  
Kod: `src/sim/kyrka.ts, helgonDygn`  
Dokumentet: Samhället, Religion, Bybor som blir heliga (steg 4.1.5 och 8.6.5): "Det personen gjorde knyter hen till ett område: Ylva Vargdödaren till jakt och skog ... Då har berättelserna vuxit och blivit större än det som hände: myten kan säga tolv vargar där krönikan säger tre."  
Fynd: Helgonet sparas med id, namn, tid, krönika och myt, men utan något område. Myten är den första raden ur fame följd av den fasta texten 'Så berättar de, och varje gång blir det större.' Inga tal överdrivs. Bara förfadern (religion.ts, forfaderOmr) får ett område, och det kommer ur binamnet.  
Prövaren: helgonDygn sparar { id, namn, t, krönika, myt } utan område. Myten är fame[0] plus den fasta meningen 'Så berättar de, och varje gång blir det större.', och inga tal överdrivs. Ett område får bara förfadern genom forfaderOmr i religion.ts.

**tron-2-14** (stämmer inte, litet)  
Kod: `src/sim/kultlatt.ts, FEST (balans 'fest')`  
Dokumentet: Samhället, Religion, Ritualerna, Högtiden: "Hela festdagen, från morgonen till midnatt, är lusten att samla till en match och att uppträda 3 gånger större (KULT.festLust) ... och blir gladare av den (glädjen gånger KULT.festDans 1,3)."  
Fynd: Talen heter FEST.lust (3) och FEST.dans (1,3) i blocket fest. KULT har inga tal festLust eller festDans, så de namn dokumentet ger finns inte i npm run talen.  
Prövaren: Talen är FEST.lust = 3 och FEST.dans = 1.3 i balansblocket 'fest' (kultlatt.ts:22). KULT.festLust och KULT.festDans finns inte (festDans finns bara som en räknare i statistiken). Värdena stämmer, bara namnen i dokumentet är fel.

## Sorteringen

**tron-1**: Dokumentet rättat. Samhället, Religion > Den första tron (stycket Tecknen som finns): 'andlighet 70 eller mer' har ändrats till 'andlighet 60 eller mer (TRO.grunda)'. Det byggda steget 12.6.6 (v534) satte grunda till 60.

**tron-2**: Kort gg10 på Frågor och val.

**tron-4**: Kort gg11 på Frågor och val.

**tron-5**: Steg 16.3.213.

**tron-6**: Steg 16.3.214.

**tron-7**: Steg 16.3.215.

**tron-8**: Steg 16.3.216.

**tron-9**: Steg 16.3.217.

**tron-2-1**: Steg 16.3.218.

**tron-2-2**: Kort gg12 på Frågor och val.

**tron-2-3**: Steg 16.3.219.

**tron-2-4**: Steg 16.3.220.

**tron-2-5**: Steg 16.3.221.

**tron-2-6**: Steg 16.3.222.

**tron-2-7**: Kort gg13 på Frågor och val.

**tron-2-8**: Kort gg14 på Frågor och val.

**tron-2-9**: Kort gg15 på Frågor och val.

**tron-2-10**: Steg 16.3.223.

**tron-2-11**: Kort gg16 på Frågor och val.

**tron-2-12**: Steg 16.3.224.

**tron-2-13**: Steg 16.3.225.

**tron-2-14**: Dokumentet rättat. Samhället, Religion > Ritualerna, Högtiden: 'KULT.festLust' har ändrats till 'fest.lust' och 'KULT.festDans 1,3' till 'fest.dans, 1,3'. Det är namnen i balansblocket fest från det byggda steget 10.7.19 (kultlatt.ts), och talen stämmer.

