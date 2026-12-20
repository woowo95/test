# Stickprovet: de 48 fynd som höll

Fynden ur stickprovet av koden mot dokumentet (hela rapporten: granskning/stickprov.md på grenen stickprov). Rättningarna är stegen 16.3.81–16.3.119; några fynd rättades i dokumentet och två blev kort (sp1, sp2). Återkollen prövar bara de här.

**1F1** (enklare variant, läsaren: litet; prövaren: håller, litet)  
Kod: `val.ts ARBETEN nivå 3 (vargjakt, bjornjakt, resa, sport, ritual, bonNod, handla, lyssna)`  
Dokumentet: Raden har ett tidsfönster och vägs med poäng mot de andra raderna på nivån, efter det som står på spel och hur nära tiden är  
Fynd: De flesta tillfällen har en fast poäng (VAL.tillJakt 2, tillResa 1,8 …) som inte beror på vad som står på spel eller hur nära tidsfönstret stänger. Bara passa och djurkop väger läget.  

**1F2** (enklare variant, läsaren: litet; prövaren: håller, litet)  
Kod: `val.ts ARBETEN nivå 5 och radda()`  
Dokumentet: 5 Rädda: det som blir dåligt först räddas först / väljs efter hur snart det blir dåligt  
Fynd: Rädda-raderna har ingen poäng. De prövas i fast registerordning (bära, fält, slakta, rensa, torka, röka …), var och en med en chans ur sin egen timKvar. Fisk som ruttnar om en timme kan därför förbigås av vilt som håller längre, så länge viltets chans slår in först.  

**1F3** (avvikelse, läsaren: litet; prövaren: håller, litet)  
Kod: `val.ts ARBETEN nivå 8 (kolmila, ortSatta, krukaHem, sopor, baka, slatterForb)`  
Dokumentet: Sedan vägs raderna med poäng mot varandra, utan fast ordning … Bryggningen, ullen, hamlingen, hagen, staketen, fröet som sätts i örtkrukan och fågelskrämman ligger också på Förbättra  
Fynd: Sex rader på Förbättra prövas i fast ordning före de vägda FORBATTRA-raderna, t.ex. att sätta ett frö i krukan, sopturen och bakningen. När de har något att göra går de alltid före bryggning, staket, lärande och påfyllning, i stället för att vägas mot dem.  

**1F4** (avvikelse, läsaren: litet; prövaren: håller, litet)  
Kod: `val.ts ARBETEN rad klippa (niva 6)`  
Dokumentet: Bryggningen, ullen, hamlingen, … ligger också på Förbättra  
Fynd: Klippningen av ullen ligger på nivå 6 Försörjning (mognaVikt × behovet av ull), inte på Förbättra. Det kan vara dokumentet som inte skrivits om efter steg 15.1.146.  

**1F5** (avvikelse, läsaren: litet; prövaren: håller, litet)  
Kod: `val.ts ARBETEN rad leka (niva 9) och valjTask/forsok`  
Dokumentet: Valet går igenom registret ARBETEN uppifrån, nivå för nivå  
Fynd: forsok följer arrayens ordning, inte fältet niva. Raden leka (niva 9) står mellan nivå 4 och 5, så små barn leker på dagen före allt på nivå 5–8. Det gäller också rader utan åldersgräns, som att bära in (bara), fylla vattenhon och mata djuren. Nivåns nummer styr alltså inte ordningen för den raden.  

**1F6** (särfall, läsaren: litet; prövaren: håller, litet)  
Kod: `val.ts RENSAS och rensaArt`  
Dokumentet: Register och ett ställe per sak (CLAUDE.md); det som blir dåligt först räddas först  
Fynd: RENSAS = [DJUR.abborre, DJUR.gadda, DJUR.mort, DJUR.braxen, DJUR.sik] är en handskriven lista över fiskarter. Registret DJUR i redskap.ts har redan act: 'rensa' på varje art, så en ny fiskart rensas inte förrän någon lägger till den här. rensaArt tar dessutom den första arten i listan i stället för den som ruttnar först, till skillnad från slaktbart (forstRuttnar).  

**2F1** (avvikelse, läsaren: märkbart; prövaren: håller, märkbart)  
Kod: `forradsmal.ts: lyxtak; val.ts: fyllaMat, bestWork (mjuktTak för mat och ved)`  
Dokumentet: Taket ligger över bufferten … och aldrig mer än lagerplatserna rymmer. / lyxtaken i FORRADSMAL är aldrig större än platsen i lagret, så att byn aldrig samlar mer än den kan lägga någonstans.  
Fynd: Lyxtaket för mat och ved är FORRADSMAL[k].matt * buffert utan någon jämförelse med rymmer(). Bara materialen (takOch) begränsas av platsen. Byn kan därför fylla mat och ved mot ett tak som lagret inte rymmer, och det som inte får plats ligger utanför och slits fortare.  

**2F2** (enklare variant, läsaren: litet; prövaren: håller, litet)  
Kod: `val.ts: bestWork, materialKvar; forradsmal.ts: materialBuffert`  
Dokumentet: Bufferten räknas per jag: byn har sin för det byn äger, familjen sin för det familjen äger och personen sin för det egna  
Fynd: Bara maten har buffert per jag (delning.andel, egenFull). Veden och alla material räknas mot hela byns förråd (amountOf), och ingen familje- eller personbuffert finns för dem.  

**2F6** (avvikelse, läsaren: litet; prövaren: håller, litet)  
Kod: `forradsmal.ts: materialBuffert (byggenVantar)`  
Dokumentet: Det ett projekt eller ett bygge saknar räknas inte in i bufferten utan hämtas på projektets nivå  
Fynd: materialBuffert tar max av min, förbrukningsbufferten, påbudet och byggenVantar: det de påbörjade stationerna väntar på räknas in i bufferten för alla material, också de som har en buffert ur förbrukningen.  

**3F1** (avvikelse, läsaren: märkbart; prövaren: håller, litet)  
Kod: `delning.ts DELNING.rik och kodkartans kommentar i filens huvud`  
Dokumentet: Andelen som ges är 1 − rikedom/250, så en ny by (rikedom omkring 55) ger fyra femtedelar och en by med rikedomen 250 eller mer inget. Taket (DELNING.rik) är så högt att andelen till byn märks ända tills skatten införs  
Fynd: Taket är 3000, kommentaren i samma fil säger 600 och dokumentet 250. Hur mycket som blir byns, ett av de tal som mest styr ekonomin, har alltså tre olika värden. Koden följer andra halvan av dokumentets mening (märks tills skatten införs), men talet och exemplet i dokumentet är fel, och kommentaren i koden också.  

**3F2** (enklare variant, läsaren: märkbart; prövaren: håller, litet)  
Kod: `tamdjur.ts TAMARTER (varde), saker.ts levfar/levko/levhast/levhons (varde), arv.ts inherit, varde.ts formogenheter`  
Dokumentet: Ett djur är värt summan av det som slaktas ur det. / En bybo vill ha ett eget djur som hen vill ha en sak, efter värdet av det djuret ger  
Fynd: Tamdjur och levande varor har fasta tal (får 25, ko 60, häst 80, hund 30, höna 4). De räknas inte ur slakten eller ur det djuret ger. Arvet, förmögenheten, skatten och rikedomen räknar med de fasta talen, så ett djurs värde följer inte resten av värdesystemet.  

**3F3** (egen väg, läsaren: litet; prövaren: håller, litet)  
Kod: `saker.ts ull (varde 3), bivax (varde 2)`  
Dokumentet: Ett fast värde får bara det som inte kommer ur byn, som silvret och det handlarna säljer.  
Fynd: Ull från byns får och bivax från byns kupor har fasta värden i SAKER. De får alltså inget värde ur arbetet och djuret, som allt annat som görs i byn.  

**3F7** (avvikelse, läsaren: litet; prövaren: håller, litet)  
Kod: `varde.ts grundvarde/rikedom; byggnader.ts BYGG.tomDygn`  
Dokumentet: ved 0,7, bär 1,5, flinta 12, yxa 18 ... en ny by (rikedom omkring 55) / blir en tom sovsal det efter 4 timmar  
Fynd: Koden ger ved 0,22, bär 1,10, flinta 5,33, yxa 6,78 och en ny by på ungefär 95. En tom sovsal väntar 1 dygn och blir det byn behöver mest. Koden verkar vara den nyare, och det är dokumentets exempel som är gamla. Det är ändå en skillnad.  

**3F8** (enklare variant, läsaren: litet; prövaren: håller, litet)  
Kod: `behov.ts BRUK_OVRIGT`  
Dokumentet: Hur mycket en person saknar, vill behålla och har över ... räknas ... och det övriga efter vad det används till.  
Fynd: Raden för det övriga har saknar = 0, behall = 0 och inga kandidater. Ingen saknar eller behåller något som inte är mat, ved, utsäde, redskap, plagg, djur eller material, så den sortens saker byts bara bort och efterfrågas aldrig.  

**4F1** (avvikelse, läsaren: märkbart; prövaren: håller, märkbart)  
Kod: `ratter.ts rattId/rattInfo; ui/flikar/sak.ts`  
Dokumentet: Vilka ingredienser rätten innehåller syns när man håller musen över den.  
Fynd: En rätt sparar inte sina ingredienser (id r_<huvud>_<kat>_<nivå>_h<n>), så rutan kan inte visa dem. Bara en namngiven specialrätt visar råvarorna från första gången den lagades (specialText).  

**4F2** (avvikelse, läsaren: märkbart; prövaren: håller, märkbart)  
Kod: `matlagning.ts stekRecept`  
Dokumentet: den troende kocken lagar inte med något tron förbjuder (steg 10.3.16; gäller i kokRecept, festRecept och grillVara)  
Fynd: stekRecept anropar aldrig matAvstar, varken för köttet/fisken eller smaken, så en troende kock steker det tron förbjuder, fast krukan, gropen och grillen prövar det.  

**4F5** (särfall, läsaren: litet; prövaren: håller, litet)  
Kod: `matlagning.ts iKrukan, RATT_SMAK`  
Dokumentet: Smak \| Lök (vildlök), rölleka, vitlök ... salt (gruppen i INGREDIENSER)  
Fynd: Smaken i krukan, steken och gropen är en fast lista ['lok','salt','rolleka'] i stället för gruppen smak i INGREDIENSER. iKrukan utesluter 'vilt' och 'fagel' vid namn (undantag.json räknar vilt 2, fagel 1). En ny smakråvara i registret kommer alltså inte med i maten.  

**4F6** (avvikelse, läsaren: litet; prövaren: håller, litet)  
Kod: `matlagning.ts stepKok`  
Dokumentet: Under tiden kan kocken göra annat, men elden måste brinna.  
Fynd: Krukan kokar när nagonEld(s) är sann, alltså när vilken eld som helst i byn brinner, inte elden krukan står i (ELDARBETEN.koka_mat väljer narmasteEld).  

**4F7** (enklare variant, läsaren: litet; prövaren: håller, litet)  
Kod: `matlagning.ts kokaKlar, KOK.prepMin`  
Dokumentet: Matlagningen är en följd av delar ... förberedelsen (hacka, skära, krossa, rensa) och tillagningen (sätta på spettet och vända det, lägga i krukan, steka, forma degen).  
Fynd: Varje tillagning är en enda arbetsdel (3 min, gropen 4) följd av passiv tid. Förberedelse och tillagning är inga skilda delar.  

**4F8** (enklare variant, läsaren: litet; prövaren: håller, litet)  
Kod: `matlagning.ts kokaKlar`  
Dokumentet: gryta i krukan med lite vätska, soppa i krukan med mycket vatten  
Fynd: Kokningen tar inget vatten ur någon behållare (bakningen och buljongen gör det). Soppa och gryta skiljer sig bara på om den andra råvaran är stärkelse.  

**4F10** (avvikelse, läsaren: litet; prövaren: håller, litet)  
Kod: `ratter.ts maltidsNiva; saker.ts grillgadda`  
Dokumentet: "Grillad gädda · Enkel" ... Båda håller 20 dygn och äts som enkel mat (surkålen och surfisken)  
Fynd: Nivån för icke-rätter avgörs av ett regex på id-prefixet (grill\|torr\|rok\|salt\|brod). Surkål och surfisk blir därför 'ratt', inte enkel (ingen humörskillnad eftersom båda ger 0). De grillade sakerna visar inte nivån i namnet.  

**5F1** (enklare variant, läsaren: märkbart; prövaren: håller, märkbart)  
Kod: `rum.ts RUMSTYPER; byggplan.ts ritningOk`  
Dokumentet: Registret RUMSTYPER har en rad per rumstyp: minsta storlek i rutor och minsta sida, yta per person eller per möbel ... vilka andra funktioner det kan dela rum med och hur mycket trivsel det ger. ... Ett delat rum behöver 80 % av summan av funktionernas minsta storlek ... varje rum har minsta storlek för sina funktioner  
Fynd: RUMSTYPER är bara ett taggregister med krav på det som står i rummet. Raderna har ingen storlek, yta per person, delbarhet eller trivsel. ritningOk prövar bara husreglerna per rektangel och en öppning. Ett kök eller en verkstad i ett rum kan därför vara hur litet som helst inom HUS.minSida, och 80 %-regeln finns inte.  

**5F2** (avvikelse, läsaren: märkbart; prövaren: håller, litet)  
Kod: `byggnader.ts funktionsbyte (HUS.tomDygn, HUS.tomTim)`  
Dokumentet: Inget fram och tillbaka: ... det som byggts rivs inte inom ett par dygn (ett par år i spelet)  
Fynd: En sovsal som ingen sover i rivs eller byter funktion efter 1 dygn, och redan efter 4 timmar när byn behöver ett förrådshus. Tiden räknas från när den blev tom. Det finns ingen kontroll av när huset blev klart, så en nybyggd sovsal kan rivas eller göras om inom ett dygn.  

**5F3** (egen väg, läsaren: märkbart; prövaren: håller, märkbart)  
Kod: `byggnader.ts funktionsbyte, tomBlir`  
Dokumentet: För varje behov i BYGGNADER prövar Byggplanen åtgärderna i registret BYGGATGARDER ... Den åtgärd som ger mest värde per kostnad byggs (Förslag och val) ... Ett tomt hus byter funktion eller rivs.  
Fynd: Att byta funktion och riva tomma hus görs utanför Byggplanen och BYGGATGARDER, med fasta regler som nämner funktionerna: ett familjehus utan ägare blir alltid sovsal, ett samlingshus blir sovsal så fort någon saknar sovplats, och en tom sovsal prövas mot verkstad, förråd och samling med en egen tröskel (HUS.tomRiv) och bara ett hus i taget. Åtgärden har ingen rad i registret och ingen kostnad, så den vägs aldrig mot de andra åtgärderna.  

**5F4** (enklare variant, läsaren: litet; prövaren: håller, litet)  
Kod: `byggplan.ts vaggVal`  
Dokumentet: Byplanen väljer väggens material med en poäng: en grund för värmen och hållbarheten, plus seden Förutseende och plus väggarna som brunnit per dygn sedan byn grundades, minus frakten av stenarna  
Fynd: Värmen (MATERIAL.isol 0,85 mot 0,7) räknas inte in i valet av vägg, bara slitaget, branden och kostnaden. Branden räknas som andelen av dagens väggar som brunnit, inte som brunna väggar per dygn sedan byn grundades. Valet är en kvot mellan tre material, ingen poäng med en tröskel.  

**5F5** (enklare variant, läsaren: litet; prövaren: håller, litet)  
Kod: `byggplan.ts battreGolv`  
Dokumentet: sedan byts golvet ruta för ruta när ett annat material gör mer nytta i rummet per kostnad  
Fynd: I varje rum väljs golvet med högst golvPoang, utan att kostnaden räknas in. Ett dyrt golv med lite högre poäng slår alltså ut ett billigt i rummet innan kostnaden vägs i valj.  

**5F6** (särfall, läsaren: litet; prövaren: håller, litet)  
Kod: `byggplan.ts stationerI`  
Dokumentet: Inga särfall för en viss sak (CLAUDE.md, Samma regler för alla saker)  
Fynd: stationerI utesluter stationen 'latrin' vid namn (t.k !== 'latrin') ur kostnaden för det som måste rivas för ett hus. Stationerna i utkanten har redan fältet utkant (latrinen och slaktbänken), men slaktbänken räknas med här medan latrinen inte gör det.  

**5F7** (avvikelse, läsaren: litet; prövaren: håller, litet)  
Kod: `rum.ts RUMSTYPER`  
Dokumentet: Unika taggar finns bara en av i byn, och uppfyller flera rum kraven får det största eller finaste rummet taggen: Tingssal (samlingssal + högsäte) ...  
Fynd: Det finns ingen tagg Tingssal och ingen regel om unika taggar, fast högsätet finns som station i långhuset. Dokumentet säger inte att Tingssalen är obyggd.  

**6F1** (avvikelse, läsaren: märkbart; prövaren: håller, märkbart)  
Kod: `halsa.ts: infSteg, forbandRisk; smuts.ts: toaNara`  
Dokumentet: Platsen: ... på eller bredvid en blodfläck eller en toa-hög (smuts.ts, blod.ts), eller vid en smutsig station (slaktbänken), fördubblas risken. (2) Händerna: den som slaktat, rensat fisk, grävt latrin ... har smutsiga händer (en flagga på personen ...). Handlingarna som smutsar får en kolumn `smutsar` i handlingsregistret  
Fynd: Infektionsrisken läser bara toaNara på den skadades ruta. Blodfläckar, smutsiga stationer och smutsiga händer finns inte i risken; kolumnen `smutsar` finns bara i STATIONER, inte i ACTS. Händerna räknas i stället omvänt: en vårdare som kan Rena händer sänker risken (rh). Den som slaktar eller vårdar med smutsiga händer smittar alltså inte såret mer.  

**6F2** (enklare variant, läsaren: litet; prövaren: håller, litet)  
Kod: `halsa.ts: VARD.sy`  
Dokumentet: Sömnaden: nål av ben och sena stänger ett stort sår helt och kräver färdigheten Läkekonst (9.5.7)  
Fynd: VARD.sy kräver bara nålen och 1 rep, inte Läkekonst. Läkekonsten sänker bara risken för fel. Vem som helst med en nål kan alltså sy. Fältet fardighet i VardDef används inte av någon rad.  

**6F3** (egen väg, läsaren: litet; prövaren: håller, litet)  
Kod: `halsa.ts: vardKan, AMPUTERA_MED`  
Dokumentet: Varje rad säger: ... vad som går åt (mossa, remsa, rep, vatten, salva, te, inget), redskapet (kniv, yxa, nål) ... Hur det går beror på redskapet, en kolumn i vårdregistret  
Fynd: vardKan har egna villkor för enskilda rader vid sidan av radernas fält material och redskap: v !== VARD.amputera, v !== VARD.salva, v !== VARD.byta och v !== VARD.forband, var och en med sin egen kontroll. Redskapen för amputationen står i en egen lista (AMPUTERA_MED) i stället för i en kolumn i registret.  

**6F4** (avvikelse, läsaren: litet; prövaren: håller, litet)  
Kod: `halsa.ts: VARD.amputera`  
Dokumentet: En amputation utan avsnörning görs aldrig frivilligt. ... med avsnörning före och förband efter  
Fynd: Kravet för amputationen är bara kallbrand i en del som sticker ut och att det är en annan som gör den. Den kräver ingen avsnörning. Stumpen blir ett skärsår med sårets grad efter redskapet.  

**6F5** (avvikelse, läsaren: litet; prövaren: håller, litet)  
Kod: `halsa.ts: forbandRisk, HALSA.forband/remsa/infRen/vilaInf/barnLak, stannaHos`  
Dokumentet: mossa halverar, en remsa delar på fyra, en kokt remsa på tio ... sköljts med vatten inom en timme efter skadan har halva risken ... växer hälften så fort hos den som vilar ... Barn läker på halva tiden ... mindre än hälften av tiden kvar (HALSA.hamtaDel)  
Fynd: Flera tal skiljer sig från dokumentets: mossa 0,25 och remsa 0,1 (ingen kokt remsa), ett rengjort sår 0,3 medan det är rent, vilan 0,7 och bara i värme, barnen ×1,5 och hämtningen vid 2/3 av tiden kvar. Det är troligen balansering efter dokumentets text, men dokumentet och koden säger olika.  

**6F6** (enklare variant, läsaren: litet; prövaren: håller, litet)  
Kod: `halsa.ts: laktSkada, alderLak`  
Dokumentet: den som är över 50 läker långsammare och får oftare men  
Fynd: Åldern påverkar bara hur fort benbrott läker. Chansen för men (laktSkada) läser inte åldern, och andra sår läker lika fort för gamla.  

**6F7** (enklare variant, läsaren: litet; prövaren: håller, litet)  
Kod: `sjukdom.ts: sjukSteg`  
Dokumentet: åldern (barn under fem och gamla över femtio långsammare)  
Fynd: Motståndet är långsammare bara för barn (barnMot). För de gamla ligger dödligheten i farligheten, alltså sjukdomens takt, inte i motståndet. Det ger samma dödlighet, men en gammal blir inte långsammare frisk.  

**6F8** (särfall, läsaren: litet; prövaren: håller, litet)  
Kod: `sjukdom.ts: sjukSteg`  
Dokumentet: Varje rad säger: ... följderna ... och om man blir immun efteråt  
Fynd: if (j.k === 'koppor') ger ärr i ansiktet och ibland ett förlorat öga. Det är en följd som borde vara ett fält på raden (som immun) och inte ett namn i koden. Undantagsräknaren tar inte med sjukdom.ts.  

**6F9** (särfall, läsaren: litet; prövaren: håller, litet)  
Kod: `halsa.ts: vardRatt; protes.ts: protesVill, protesFor, protesPa`  
Dokumentet: Rätt till vård ... följer av sederna och styret; Proteser: kryckor, träben, krokar, ögonlapp  
Fynd: vardRatt känner igen en kämpe på w.o === 'rovare' \|\| 'varg' \|\| 'bjorn'. Kryckan till ett brutet ben går en egen väg i protes.ts (p.krycka, k === 'krycka', brutetBen), vid sidan av PROTESER-raden och delFel (5 undantag i protes.ts). Benbrott nämns tio gånger vid namn i halsa.ts. Det är ofta sårets egenskaper (öppet brott, satt, spjäla) som kunde vara kolumner i SKADOR.  

**6F10** (scenario prövar inte verkan, läsaren: litet; prövaren: håller, litet)  
Kod: `src/test/scenarier/sjukdom.ts: SCENARIER.vardratt`  
Dokumentet: Vem som får vård först och hur mycket följer av sederna och styret.  
Fynd: Scenariot sätter sederna och läser bara av faktorn vardRatt för påhittade personer. Det prövar inte att vårdaren i valet (vardVal) faktiskt går till släktingen, ledaren eller barnet först. Scenarierna för sjukdomarna kör däremot sjukSteg och mäter dödligheten, så de prövar verkan.  

**7F4** (enklare variant, läsaren: märkbart; prövaren: håller, litet)  
Kod: `handel.ts handlarVarde`  
Dokumentet: Knapphet: det byn har mycket av blir billigt att sälja och det handlaren har lite av blir dyrt. ... Handlarens vinst och avdraget för det byn har gott om finns kvar bredvid priset.  
Fynd: Samma värdering används när handlaren säljer och när hen köper. Bär hen redan ett slag (h.varor.some(w => w.k === k)) värderar hen det till (1+HANDEL.vinst)×pris också när en bybo säljer det till hen. Handlaren betalar alltså 25 % extra för mer av det hen redan har, vilket går emot knappheten. Vinsten borde bara gälla det hen ger bort.  

**7F3** (avvikelse, läsaren: litet; prövaren: håller, litet)  
Kod: `behov.ts bynOver`  
Dokumentet: Redskap: per grupp, så många byn har fler än målet ... det i bäst skick först  
Fynd: egna = tingOf(s).filter(...) sorteras inte efter t.c innan de första `over` tas. Vilka redskap byn bjuder ut beror därför på listans ordning och inte på skicket.  

**7F5** (avvikelse, läsaren: litet; prövaren: håller, litet)  
Kod: `handel.ts handlaVal (HANDEL.ensamTim)`  
Dokumentet: byns handel görs av ledaren, som ensam får ta gemensamma saker ur förrådet. (steg 4.5.7.4)  
Fynd: Efter HANDEL.ensamTim (2 timmar) kan vilken vuxen som helst starta byns affär (nyAffar(p, true)) och ta ur förrådet. Den regeln står inte i avsnittet.  

**7F1** (avvikelse, läsaren: litet; prövaren: håller, litet)  
Kod: `minne.ts describePris`  
Dokumentet: Texten säger att klanen betalar bra (från 1,25), som vanligt eller dåligt (under 0,8)  
Fynd: Gränserna i texten är 1,15 och 0,85.  

**8F1** (avvikelse, läsaren: märkbart; prövaren: håller, märkbart)  
Kod: `src/sim/slatter.ts angKlar/angUppgift; src/sim/hage.ts laggUtHage`  
Dokumentet: den gamla står kvar och betas igen senare, eller blir slåtteräng (Vintern). ... Ängen och hagen byter plats mellan åren: det som betats ner får vila som äng, och ängen som slagits betas.  
Fynd: Det finns ingen växling mellan äng och hage. Ängar och hagar läggs ut var för sig på ny mark med faltSite, och en nedbetad hage blir aldrig äng. Nya hagar tar därför ny mark i stället för att markerna roterar.  

**8F2** (enklare variant, läsaren: litet; prövaren: håller, litet)  
Kod: `src/sim/hage.ts stepBete (rymma) och loståg`  
Dokumentet: går det sönder rymmer djuren ut i skogen tills någon lagar hålet och hämtar dem  
Fynd: Ett rymt djur går två rutor ut genom hålet och strövar sedan högst HAGE.fri (12) rutor från byns mitt. Det betar kring byn och går inte ut i skogen.  

**8F3** (enklare variant, läsaren: litet; prövaren: håller, litet)  
Kod: `src/sim/djurtorst.ts DJURVATTEN raden 'stranden'`  
Dokumentet: Djur som går lösa (hunden, grisen) går till sjön som folk gör.  
Fynd: Ett löst djur som inte står i fähuset dricker direkt där det står (villkoret d.fahus === undefined). Det går ingen väg till vattnet, och törsten kostar aldrig de lösa djuren något.  

**8F4** (särfall, läsaren: litet; prövaren: håller, litet)  
Kod: `src/sim/boskap.ts mjolkUr`  
Dokumentet: Hur mycket ... mjölk och ull den ger ... är tal på artens rad i TAMDJUR, och allt som räknar betande djur ... summerar det talet. En ny art är då en rad.  
Fynd: Mjölkens värde räknas på getens mjölk (tamArt('get').mjolk) i villkoret k === 'mjolk'. Kons 4 mjölk per mjölkning räknas inte in, så mjölkens värde följer inte vilka djur byn har.  

**8F5** (egen väg, läsaren: litet; prövaren: håller, litet)  
Kod: `src/sim/boskap.ts SLAKTAD`  
Dokumentet: Hur mycket en art äter mot ett får, hur mycket mjölk och ull den ger och vad ungen heter är tal på artens rad i TAMDJUR ... En ny art är då en rad.  
Fynd: Vilken slaktsak en art ger, och att hästen inte slaktas, står i en egen tabell (SLAKTAD: far, get, ko, oxe→slaktko, gris) vid sidan av TAMDJUR. En ny art kräver då en rad på två ställen.  

**8F8** (scenario prövar inte verkan, läsaren: litet; prövaren: håller, litet)  
Kod: `src/test/scenarier/fas9.ts SCENARIER.hagflytt och SCENARIER.hage`  
Dokumentet: Är hagen för liten för sina djur äts betet upp fortare än det växer, marken blir bar jord och lera, och djuren svälter. ... den gamla står kvar och betas igen senare  
Fynd: hagflytt nollar betet själv och läser sedan av att hagen är nedbetad. Det prövar att den gamla hagen 'står kvar', men inte att den växer igen fast scenariots text lovar det. Inget scenario prövar att djuren i en för liten hage betar ner den och svälter. Själva vallningen prövas på riktigt.  

