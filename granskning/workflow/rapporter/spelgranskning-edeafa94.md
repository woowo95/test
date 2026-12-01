# Spelgranskning i webbläsaren, varld edeafa94 (opublicerad), Björns by Randhildtorp

Fem spelare (kartan på dagen, natten, runstenarnas paneler, personrutan, mobilen och ikappräkningen) och en skeptiker per del som prövade felen av slaget fel och fult. Bilderna i urval i bilder-spel/.

## Kartan

**Känsla.** Byn känns rik och levande på avstånd. Den är tät, bruna stigar slingrar mellan timmerhusen, förråden är fulla av krukor och redskap, slaktbänken har en blodpöl och fälten ligger i kanten. Det ser ut som en by som funnits i 39 år, och det är kul att zooma in och upptäcka saker. Men när jag zoomar in för att se vad folket gör blir det svårt att förstå. Nästan alla som syns har samma vita "T" över huvudet: de som grillar, slaktar och går i lära och den som syr en hatt. Jag kan inte se skillnad på arbetena utan att klicka. Den sjuke David och Sterfrid, som tar en paus, står raka som pinnar med Zzz över sig i ett hus fullt av tomma bäddar. Det ser ut som en bugg, som om de sover stående. Erinnja "flyr ut i skogen" men står och trampar vid en husvägg mitt i byn. Förrådsgården är så tät av saker och små staplar att ögat inte vet var det ska vila; det är mer ett lagerprogram än en by. Vid standardzoomen syns bara tio–tolv av 26 invånare, eftersom resten är ute och jagar eller samlar. Kartan känns därför lite tom på folk, och det som syns rör sig lite under några sekunder. Det är lugnt och vackert, men jag hade velat se mer av vad människorna gör, med blicken och utan att klicka.

**Bra.**

- Husen är lätta att läsa snett uppifrån: timmerväggar, hörnstolpar, dörröppningar, bäddar av halm och kistor syns tydligt i zoom 6–20 (kartdag-3-z6.png, kartdag-10-vilar.png).
- Den som sover i en säng ligger i bädden med täcket, som Nystve i huset söder om elden (kartdag-5-nara-grill.png).
- Slaktplatsen har blodpöl och slaktbänk, och de två som slaktar står vända mot bänken (kartdag-5-nara-norr.png).
- Grillställningen med två som grillar sida vid sida och elden under ser rätt ut (kartdag-3-z6.png).
- Klick på ett hus öppnar husets ruta med värmen, rummen, dörren och varifrån materialet kom; rutan i hörnet visar vad som finns under musen ('Timmervägg i förrådshuset · skick 85 %') (kartdag-9-klick-1.png).
- Klick på en kolonist som står still (Yve) väljer henne direkt och öppnar personens panel med vad hon gör och varför (kartdag-12-vald.png).
- Inga JS-fel på sidan under hela körningen.
- Namnen under fötterna göms när kartan är utzoomad, så översikten blir ren (kartdag-1-start.png).
- Folket står vid husen och går inte genom väggar i någon av bilderna; den som syr hatt står vid bordet inne i huset (kartdag-5-nara-norr.png).

**Fel.**

- **Den som vilar utan sittplats ritas stående i stället för liggande** (fel, 16.1.26). Skeptikern: håller. Orsak: src/ui/stalle.ts:14 'if (l.gor === 'vila') return 'ligga'; // vilan utan sittplats: man ligger på marken, aldrig stående (steg 10.2.76)'. Men src/ui/manniskor.ts:420 sätter 'ligger = sleeping || !kanGa(p) || !!kk?.ligger', och bilden använder bara den: rad 456 'figurTex(ut.q, { rikt, ben, arm, ligga: ligger, … })' och rad 464 'else if (ligger) sp.position.set(…)'. Ställningen st === 'ligga' från stalle() (rad 428) används aldrig. ben blir 'sta' på rad 446 ('const ben: Ben = sitter ? 'sitta' : … : 'sta'').
- **Hantverkets symbol är ett 'T' och sitter över grillning, slakt, lärande och hattmakeri** (fult, fråga wf40). Skeptikern: håller. Orsak: src/ikoner.ts:2324 'a_hantverk: [ '.wwwww..', '.wwwww..', '...w....', '...w....', …' är ett vitt T. src/sim/handlingar.ts:32 'slagIkon = (k: Slag) => … 'a_' + k' och :34 actIkon ger slagets symbol när handlingen saknar egen ikon. src/sim/handlingar.ts:329 'grilla: { namn: 'Grillar mat över elden', slag: 'hantverk', … ovar: 'matlagning' }' har ingen ikon och får därför hantverkets T.
- **'Flyr ut i skogen' hamnar inne i byn vid en husvägg** (smasak, ej prövat (småsak), inget steg). Orsak: src/sim/val.ts:1194 'else if (u.rad.act === 'fly') v.spot = walkSpot(s, p, VAL.promNar + VAL.promBort * rnd(s, 'val', p));' och src/sim/val.ts:449–457 walkSpot väljer en punkt 4–18 rutor från bynsMitt(s) som bara ska vara fri ('if (!blocked(s, x, y)) return { x, y };'). Ingen hänsyn tas till skogen. Randhildtorp är så stor att punkten hamnar bland husen. Kommentaren på val.ts:1183 säger 'Den som flyr går ut i skogen', och texten i UTBROTT (src/sim/humor.ts:101) säger 'flyr ut i skogen'. Designdokumentet (Människan, Det som är byggt v138–v141) säger bara 'fly'.
- **Skickstapeln under varje hög gör förrådsgården till ett rutnät av streck** (fult, fråga wf41). Skeptikern: håller. Orsak: src/ui/foremal.ts:64–65 '// liten stapel för skicket längst ner i rutan' och 'g.beginFill(0x24201d).drawRect(x0 + 2, y0 + 13.5, 12, 2).endFill().beginFill(condCol(c)).drawRect(x0 + 2, y0 + 13.5, 12 * clamp(c, 0, 1), 2).endFill();' ritas för varje hög utan villkor.
- **En persons namn täcker symbolen över grannens huvud** (smasak, ej prövat (småsak), inget steg). Orsak: src/ui/manniskor.ts:575–586: de små namnen under fötterna placeras med 'synligaSkyltar(skyltar, world.scale.x, upptaget, skyltPlats)', och 'upptaget' innehåller bara de stora namnen ('upptaget.push({ x: q.x * TS - tx.width / 2, … })', rad 562). Symbolerna över huvudet som ritas på rad 548–552 ('bubbleG…drawRoundedRect(x - 5, top - 5 + bob, 10, 10, 3)') läggs aldrig in i upptaget, så namnen undviker dem inte.

## Natten

**Känsla.** Första intrycket är fint. Eldens varma sken över jordgolvet, barnen som sover under täcken med små zZ, pratbubblorna som syns tydligt över mörkret och regnet som strilar genom ljuset ger stämning. Det är gritty och mysigt på samma gång.

Sedan börjar man se konstigheter. Mitt i byn står vuxna rakt upp med zZ över huvudet, på golvet i ett hus eller bredvid elden. De ser ut som sömngångare. Avald "ligger sjuk", men står upp.

Av fjorton som pratar eller berättar har bara två en bubbla åt gången. Resten står stilla i klungor, och det ser mest ut som att de väntar.

Vakterna är svåra att hitta. Två står ensamma långt ute i skogen med en fackla. Den tredje, Arlaug, syns bara som ett namn i det kolsvarta. Det finns inget tecken som säger att de vaktar.

Ljuset är det som förvirrar mest. Facklorna lyser upp större fläckar än själva lägerelden, som har lite ved. Därför är skogskanten ljusare än platsen runt elden. På några ställen är mörkret skuret i raka kanter, och facklor som rutan i hörnet säger brinner syns inte alls.

Trädens långa skuggor åt höger mitt i natten, mot elden, gör att bilden känns som skymning snarare än natt.

Det är vackert i små utsnitt men svårt att läsa som helhet. Man förstår inte vad som lyser, vem som sover och vem som vaktar.

**Bra.**

- Eldens sken med dagsfärger närmast och mjuk övergång ut i natten är varmt och vackert (natt-15-elden, natt-20).
- Barnen i sängarna ligger under täcke med zZ, tydligt och gulligt (Nystve, Evid, Ylvo i natt-15).
- Pratbubblorna ligger utanför mörkret och syns tydligt med ämnets symbol (David och Torrnger i natt-15).
- Regnet har mörka toner på natten och lyser inte upp mörkret (natt-12).
- Vakterna med en uppsatt fackla vid stoppet syns på långt håll som ljusa gläntor i skogen (natt-10, natt-11).
- Rutan i hörnet visar facklans skick ('Uppsatt fackla, brinner, 100 % kvar').
- Inga JS-fel på sidan under hela körningen.

**Fel.**

- **Bara åtta ljuskällor ritas: facklor brinner osynligt i mörkret** (fel, 16.1.27). Skeptikern: håller. Orsak: src/ui/natt.ts:18 'const MAX_ELDAR = 8, MAX_FOLK = 64;' och natt.ts:136–137 'eldar.slice(0, MAX_ELDAR)… u.uAntalEldar = Math.min(eldar.length, MAX_ELDAR)'. src/ui/terrang.ts:152 lägger alla källor i LJUSKALLOR i listan utan att se efter om de syns på skärmen. Kommentaren i terrang.ts:131 (steg 12.1.169) säger: 'Det man ser upplyst är det folk kan arbeta i'.
- **Den som vilar ritas stående med zZ, också den som ligger sjuk** (fel, 16.1.26). Skeptikern: håller. Orsak: src/ui/stalle.ts:14 ger 'ligga' för vilan utan sittplats: "if (l.gor === 'vila') return 'ligga'; // ... aldrig stående (steg 10.2.76)". Men src/ui/manniskor.ts använder bara 'sitta' ur svaret (rad 428 'sitter = st === \'sitta\''). Figuren ritas efter variabeln ligger från rad 420, 'ligger = sleeping || !kanGa(p) || !!kk?.ligger', i rad 456 'figurTex(..., { ..., ligga: ligger, ...})' och rad 464 'else if (ligger) sp.position.set(...)'. Vilan finns inte med där. Dokumentet (Vilan, steg 10.2.76, bockat v527): 'Annars ligger hen ner på marken. Ingen vilar stående.' Hälsosystemet: 'att en sjuk person ligger ner'.
- **Solens långa skuggor åt höger mitt i natten, också i eldens sken** (fult, fråga wf42). Skeptikern: håller. Orsak: src/main.ts:244 'sattSkuggLangd(skuggLangdAv(lightLevel(ui.nu)))' och src/ui/skugga.ts:88 'skuggLangdAv = (ljus) => 1 + Math.round((SKYMNING_LANG - 1) * (1 - …ljus…) * 4) / 4'. Vid lightLevel 0 (hela natten från 19.30) blir längden SKYMNING_LANG = 2,5, alltså den längsta. Steg 5.1.8.2 säger: 'upp till två och en halv gånger så lång när det är mörkt'. Koden gör det dokumentet säger, men dokumentet skiljer inte skymning från natt, och steg 12.3.2 ger elden egna skuggor.
- **Rutan i hörnet ligger över porträttraden på datorn** (fult, 16.1.28). Skeptikern: håller. Orsak: src/template.html:124 '.hoverBox { position: absolute; left: 10px; bottom: 72px; … }'. Porträttraden .ports (template.html:83) står vid kartans nederkant och är ungefär 117 punkter hög på datorn. I mobilen är rutan redan flyttad: template.html:572 '.hoverBox.tryckt… bottom: 118px'.
- **Vakten har inget tecken över huvudet** (smasak, ej prövat (småsak), inget steg). Orsak: src/sim/handlingar.ts:144 'vakt: { … tecken: \'👁️\', … }' har varken ikon eller slag. src/sim/handlingar.ts:34 'actIkon = (a) => ACTS[a].ikon ?? (sl ? slagIkon(sl) : undefined)' ger undefined, och src/ui/manniskor.ts:259–263 (markOf) ritar då ingenting. Ingen pixelsymbol a_vakt finns i src/*bilder.ts.
- **Porträttraden säger 'vid elden' om dem som står vid en fackla i mörkret** (smasak, ej prövat (småsak), inget steg). Orsak: src/sim/handlingar.ts:142 'beratta: { namn: \'Berättar vid elden\', … }' och rad 136 'samtal: { namn: \'Samtalar vid elden\', … }'. Namnet är fast och följer inte platsen, medan skälet (task.why ur val.ts) säger var.

## Panelerna

**Känsla.** Panelerna ser fina ut: runstenarna, banden och vågskålarna känns som järnålder, och det finns mycket att läsa. Men som spelare blir jag ofta osäker på vad jag ser.

Under sederna står rader som "→→22 ←←←17 ←3". Siffrorna betyder "så många minns det", men de ser ut som poäng, och dödskallen för "flyttade till en ny by" får mig att tro att någon dött. Styret är begripligt, men handen efter Förvaltare och Domare säger ingenting. Rättegångarna låter som nonsens ("Randhild tog rep av henne själv").

Krönikan är levande och rolig att läsa, men den svek mig. Jag läste att Rage Hittaren dog på jakt, och sedan såg jag honom jaga i porträttraden. Då litar jag inte längre på berättelsen, och berättelsen är det som bär spelet. Bytesraderna blir också långa uppräkningar ("ett bälte av rep, ett bälte av rep, ett bälte av rep …").

Byns tal har för många tomma grafer (Järn 0, Torv 0, Böcker 0, Resor 0) med axlar som "1,1". Fliken Byn över tid krånglade när jag tryckte. Humöret på 8 % står där utan att något förklarar det.

Teknikträdet är en härva av linjer, och en hel kolumn ligger gömd till höger utan att något visar att man kan rulla dit. Omvärlden är tydligast: klanernas rutor går fort att läsa, men 15496 utan enhet och ett namn utan symbol (barnen) stör lite. Kugghjulet är kort och klart.

Sammantaget en rik och vacker bok om byn, men den har för många oförklarade tecken och några rader som inte stämmer med det man ser på kartan.

**Bra.**

- Runstenarna till höger är vackra och lätta att skilja åt. Den öppna stenen lyser, och banden överst i varje panel (kedjan, vågbandet, runorna) ger varje flik sin egen karaktär.
- Sederna som köpmansvågar fungerar: man ser åt vilket håll byn lutar. Ett tryck på en sed fäller ut vad den gör och vilka som minns varje upplevelse, med namnen som länkar.
- Styret läses som en lagtext: "Byn råder över sig själv vid tinget …". Legitimitet och Lyssnar står bredvid varandra med staplar och procent.
- Lagar och påbud som kort med LAG eller PÅBUD och små staplar för förråden ger en tydlig översikt.
- Krönikans kategorirad (Liv, Styre, Strid, Tro, Bygge, Motgångar, Handel) filtrerar direkt, och bläddringen per år med Alla år fungerar.
- Skrifterna går att trycka upp, och bildstenens text är fin: "Stenen visar en man som visar byn hur man kan göra facklor, och runt kanten går en flätad slinga."
- Fritiden listar brottning, dragkamp och bollspel med vinnaren: en liten idrottskrönika.
- Byn över tid (när den väl öppnas) visar byns karta med ett reglage och färgförklaring. Det är roligt att se byn växa.
- Omvärldens klanrutor är kompakta och läsbara: folk, krigare, rikedom och hållning med en tvåfärgad stapel och namngivna personer med rollsymbol.
- Världskartan öppnas i helskärm från Omvärlden och är stämningsfull.
- Kugghjulet är kort: ljust eller mörkt läge, byarna, Ny by och Testläge. Testknapparna syns bara i testläget.
- Inga JS-fel på sidan i någon panel.

**Fel.**

- **Krönikan säger att Rage dog, men han lever (historiken sparas utanför sparningens uppsättning)** (fel, 16.1.29). Skeptikern: håller. Orsak: src/ui/spara.ts:27–52: "Historiken … ligger utanför uppsättningarna". I saveDb skrivs `historik-*` direkt med `delNamn` utan slot (`isHist(d) ? \`${d}-${i}\``) och före `docOf(db, uid, 'byn').set({ slot: ny, delar })`. En sparning som avbryts efter historiken men före 'byn', eller två flikar och enheter som sparar, lämnar folket från den förra uppsättningen och historiken från den nya. Kommentaren på rad 25 ("En sparning som avbryts halvvägs lämnar alltså den förra uppsättningen orörd") stämmer inte för historiken.
- **Byns tal skrivs om flera gånger i sekunden, och tryck på knapparna kan gå förlorade** (fel, avvisat av skeptikern). Skeptikern: håller inte. Orsak: src/ui/graf.ts:91: `nu = s.now` i spann(): grafens fönster slutar alltid vid nu, så punkternas x-koordinater ändras varje bildruta. Då blir html olika och skriv() i src/ui/panel.ts:106–107 (`if (!force && html === sd.html) return; … sd.body.innerHTML = html`) skriver om hela panelen. Skyddet `sd.musOver` (panel.ts:103,158) gäller först när pointerover har kommit.
- **Lagen Skatt blir obegriplig: "den som har mer än ingen som mest av ingen"** (fel, 16.1.33). Skeptikern: håller. Orsak: src/sim/skatt.ts:107 `ord: 'den som har mer än', … visa: v => v ? \`${v}\` : 'ingen'` och skatt.ts:111 `ord: 'som mest av', … visa: v => v ? … : 'ingen'`, sammanfogade i src/ui/flikar/styre.ts:118 lagTalHtml: `${d.ord} ${d.visa(v)}` utan skiljetecken.
- **Sederna visar en dödskalle för upplevelser som inte har med döden att göra** (fult, 16.1.34). Skeptikern: håller. Orsak: src/ui/flikar/seder.ts:43 `flyttade: 'i_okand'` och seder.ts:50 `UPP_IKON[r.k!] ?? 'i_okand'`. i_okand är symbolen ökänd, en dödskalle (src/ikoner.ts:2422). Upplevelserna i src/sim/uppvaxt.ts som saknar rad i UPP_IKON och därför får dödskallen: syn, sagBeroende, fangelse, djur, resaBarn, rovareBort, rovarePlundring, epidemi, foralderDomd, foralderSop, fester, lasaBarn, smedjan, milan, vaven, sommen, fargen, foretagBra, foretagStangt, prastBrot, frosIhjal, stupade, grannRedskap, ruttnade, skadadSlagsmal, bestulenMild, skogenSlut, svaltVidSkog, lognOmMig, ovardigArvinge, forbiSlakten, faltet.
- **Försvaret: namnen klipps utanför panelen, och kommatecknen står fritt** (fult, 16.1.35). Skeptikern: håller. Orsak: src/ui/flikar/grannar.ts:54–55 `<dd>${vakter.map(p => pLink(p)).join(', ')}</dd>` i en `dl class="kv smal"`. src/template.html:411 `.kv dd { display: flex; gap: 8px; … }` utan flex-wrap, så varje länk och varje komma blir ett eget flexelement med 8 px mellan och radbryts aldrig.
- **Rättegångarna: "Randhild tog rep av henne själv" låter som att hon stal av sig själv** (smasak, ej prövat (småsak), inget steg). Orsak: src/sim/styre.ts:851 brottText: `b.motNamn === led ? \`${l ? honom(l) : 'ledaren'} själv\``. src/ui/flikar/styre.ts:192 skriver bara `${r.namn} ${x.brott}` utan domarens namn.
- **Två troslärer heter likadant: "Tron på den gröna rösten" två gånger** (smasak, ej prövat (småsak), inget steg). Orsak: src/sim/religion.ts:407 `troNamn = tr => tr.namn ?? \`Tron på ${liten(tr.bakom)}\``. En personlig tro har inget namn förrän tre delar den (religion.ts:412), och `bakom` dras ur en kort lista (religion.ts:303: tre val för svampen), så två personliga troslärer får ofta samma namn.
- **En nyfödd står bland de troende, men inte i Andligheten i byn** (smasak, ej prövat (småsak), inget steg). Orsak: src/ui/flikar/religion.ts:76 listar `troende(s, tr)` utan åldersgräns, medan religion.ts:89 (Andligheten) filtrerar `ageOf(p) >= UPPV.fran`. Barnet har alltså fått p.tro, troligen vid födseln från en förälder.
- **Skrifter: 40+ bildstenar som inte går att skilja åt** (fult, 16.1.36). Skeptikern: håller. Orsak: src/ui/flikar/kronika.ts:59 raden visar `r.titel` från skriftLista (sim/skrift.ts). Titeln för en bildsten är ristarens namn, och motivet ("om en uppfinning", "om David") finns bara i texten. kronika.ts:55 knapparna är `tecknet(d.ikon, d.tecken, 16)` utan delnamn.
- **Krönikans byten: samma sak upprepas i stället för att räknas ihop, och böjningen blir fel** (smasak, ej prövat (småsak), inget steg). Orsak: Uppräkningen av ett bytes saker räknar inte ihop lika saker när de är saker med var sin kvalitet eller ägare (styck/och i sim/ord.ts anropas per sak). "en barnkläder" kommer från sakens namn i plural utan genus. "var färdig" kommer från mallen för k_husKlar i sim/berattelser.ts med ett företagsnamn i plural.
- **Påbudens förklaring: "Dygnen mat" fast raden säger år, och "8,0" i lager** (smasak, ej prövat (småsak), inget steg). Orsak: src/sim/styre.ts:233 `verkan: { text: 'Dygnen mat som byn vill ha i förrådet' … }` och src/sim/forradsmal.ts:228 `verkan: { text: \`${…} i lager\` … }`. src/ui/flikar/styre.ts:89 lageSym lägger till `${d.verkan.text}: ${num(d.verkan.tal(s))}`, och num ger en decimal.
- **Graferna: axlar med decimaler för saker som räknas i hela tal, och tomma grafer** (smasak, ej prövat (småsak), inget steg). Orsak: src/ui/graf.ts:95 talTxt: `v >= 10 || Number.isInteger(v) ? … : v.toFixed(1)` används för axelns topp, som är största värdet × 1,1. src/sim/historik.ts:24 `folk: { hur: 'snitt' }` ger snittet. Graferna utan värden visas ändå, eftersom GRAFER inte har något syns-villkor.
- **Krysset och bakåtpilen ligger över texten när man rullar** (fult, 16.1.37). Skeptikern: håller. Orsak: Panelens knappar (.panel > .bakat och stängknappen) står fast i panelens hörn medan #panelBody rullar under dem, utan egen bakgrund eller rad. Se positioneringen av .bakat och [data-stang] i src/template.html.
- **Teknikträdets femte kolumn är gömd utan att något visar det** (smasak, ej prövat (småsak), inget steg). Orsak: src/ui/flikar/teknik.ts:56 `style="…width:${cols * KOLUMN}px"` i `.ttradram`. src/template.html:259 `.ttradram { overflow-x: auto; }`. Rullningslisten syns inte (dold eller ritad tunt av webbläsaren).
- **Barnen i grannklanerna saknar symbol och hamnar snett** (smasak, ej prövat (småsak), inget steg). Orsak: src/ui/flikar/grannar.ts:9 ROLL_IKON saknar 'barn' (KLAN_ROLLER i src/sim/klaner.ts:45 har barn), så `iconImg(ROLL_IKON[p.roll] ?? '', 12)` ger en tom bild.
- **Siffror utan förklaring: pilarna i Seder, handen i Styret och talen i klanrutorna** (smasak, ej prövat (småsak), inget steg). Orsak: src/ui/flikar/seder.ts:65 `<b>${pil}</b><span class="muted">${r.n}</span>`. Styrets ministrar() i src/ui/flikar/styre.ts. src/ui/flikar/grannar.ts:27 `<span>${c.resurser}</span>`.
- **Byn över tid: reglaget är webbläsarens blåa standard, och en färg saknar ruta** (smasak, ej prövat (småsak), inget steg). Orsak: src/ui/kartminne.ts: `<input type="range">` utan egen stil i template.html. Färgen för bänkar i KARTFARG är troligen samma som panelens bakgrund.

## Personen

**Känsla.** Att komma tillbaka känns först som att få ett brev från byn. Rutan har en egen ton ("Två år gick. När du gick bodde tjugosju i byn …"), och sigillet med 53 nya notiser lockar. Sedan börjar man läsa och fastnar i handelns inventarielistor: "ett bälte av rep, ett bälte av rep, ett bälte av rep …" tio gånger. Berättelsen om byn drunknar i kvitton. Läser man vidare (det går bara om man råkar rulla, för inget visar att det finns mer) står det att Rage Hittaren dog under en jakt. Sedan stänger man rutan och ser Rage jaga med spjut i porträttraden. Där slutar man lita på texten. Notiserna gör samma sak. Den första och viktigaste är ett larm om Erika som förblöder, men det är över sedan länge, och de två efter är ännu äldre. Personrutan är rik och vacker: porträttet, öknamnet, sederna och livet år för år. Men den motsäger sig själv på små ställen. Översikten säger "Läker", och Hälsa säger "Inget är fel". Djurrutan blandar "% av artens bästa" med vanliga procent, och en stapel är bredare än sin ram. Förrådsspalten är lugn och snygg, men fyra likadana grötsäckar står under varandra och går inte att skilja åt utan att hålla musen över dem. I mobilen syns bara två porträtt av 26 i raden, och personrutan lägger halva skärmen på luft ovanför porträttet. Helheten är en by man vill följa. Texten är det som får den att leva, och just nu är det texten som oftast säger fel.

**Bra.**

- Rutan Välkommen tillbaka har en riktig berättarröst: inledningen om hur många som bodde i byn när man gick och nu, ett stycke per år och "Krönikan minns två saker till, men de var små." när det inte får plats.
- Notisrutan är tydlig och kompakt: sigillets färg efter slag, år, en länk till krönikan, 1 / 53 och knappar för föregående, nästa, visa platsen, ta bort och ta bort alla.
- Porträttkortet när musen är över ett porträtt: namn, ålder, yrke, vad hen gör och varför, staplarna och "Lägst just nu: olycklig", med raden om att trycka för att välja.
- Personrutans huvud står still när man byter person, och de åtta flikarna med symboler och en röd prick (Hälsa) fungerar bra.
- Utrustningsfliken: figuren med verktygen i händerna, platserna på kroppen och skillnaden mellan det hen äger och det hen bär syns direkt.
- Livet och Händelser: upplevelserna år för år med egenskapen som ändrades, och byten, matcher och framträdanden i egna listor.
- Förrådsspalten: mapparna fälls ut och ihop, summan står per mapp, och titeln säger byns del, invånarnas del och värdet.
- Stationsrutan (Slaktbänk, Slöjdbänk): vem som använder den nu med en förloppsstapel, och vad som görs "bara här" med materialen i symboler.
- Inga JS-fel på sidan i någon av körningarna.

**Fel.**

- **Krönikan säger att Rage dog, men han lever** (fel, 16.1.29). Skeptikern: håller. Orsak: Raden k_dog skrivs bara av die() i src/sim/liv.ts:186. Samma funktion skriver också notisen 'dod', loggen och count(s,'doda'), och inget av det finns i byn. Krönikan kommer alltså från en annan körning av byn än folket. Det kan hända i src/ui/spara.ts:46: "if (isHist(d) && skrivet.get(d) === txt) continue;". Historikdelarna ligger utanför a/b-uppsättningarna (kommentaren på rad 27). De hoppas över när den här webbläsaren själv redan skrivit samma text, oavsett vad som står i molnet. Om två fönster eller enheter (datorn och mobilen) räknar fram byn var för sig, skriver den ena historik-5, där Rage dog. Den andra skriver sedan sin uppsättning, där Rage lever, men skriver inte om historik-5, eftersom dess egen text inte ändrats. Orsaken är troligast men inte bevisad; programmeraren bör prova den med två flikar.
- **Det som hänt år 39 hamnar under rubriken År 38** (fel, 16.1.30). Skeptikern: håller. Orsak: src/ui/borta.ts:72-79: "for (let t = b.fran; t < st.now + 1; t += L.dela === 'ar' ? DAY : WEEK / 7) { … if (t >= st.now) break; }". Loopen går ett dygn i taget från b.fran. När b.fran + 3 dygn är större än now slutar den innan kalender(st.now) fått en grupp. Raderna läggs sedan in med "grupper.find(x => x.nyckel === nyckel) ?? grupper[grupper.length - 1]" (rad 84), så de hamnar i den sista gruppen, år 38.
- **Berättelsen i Välkommen tillbaka är gömd under en rullning som inte syns** (fult, 16.1.31). Skeptikern: håller. Orsak: src/template.html:558: ".ovBerattelse { max-height: 46vh; overflow-y: auto; margin: 10px 0; line-height: 1.5; }". Inget visar att det finns mer.
- **Samma sak upprepas i byteslistorna** (fel, 16.1.32). Skeptikern: håller. Orsak: src/sim/byte.ts:84: "export const varorText = (v: Vara[]) => och(v.map(x => antal(x.t ? 1 : x.n, x.k)));". Varje ting (redskap och plagg, x.t) blir en egen post med antalet 1, och lika ting slås aldrig ihop.
- **Notiserna börjar med en varning som inte gäller längre** (fel, fråga wf43). Skeptikern: håller. Orsak: src/sim/notiser.ts:117: "notiserNu = … sort((a, b) => NOTISER[b.id].vikt - NOTISER[a.id].vikt || b.t - a.t)". Vikten (blodning: vikt 3, rad 27) gäller för alltid, också när faran är över.
- **Rutan i hörnet ligger ovanpå det första porträttet och visas när musen är över porträttraden** (fult, 16.1.28). Skeptikern: håller. Orsak: src/template.html:124: ".hoverBox { position: absolute; left: 10px; bottom: 72px; …". Porträttraden flyttades ner till kanten (steg 12.1.25) och är 122 punkter hög (#ports top 777, bottom 900), så bottom: 72px hamnar mitt i första kortet. Pixis pointermove fortsätter dessutom över porträtten (src/ui/interaktion.ts:204-218), eftersom pointerleave på kartan inte kommer när raden ligger ovanpå.
- **Två nya notismallar blev ogrammatiska** (fult, 16.1.39). Skeptikern: håller. Orsak: src/sim/bygg.ts:412-413: "klart: /(et|hus)$/.test(namn) ? 'färdigt' : 'färdig'" känner inte igen ett namn i plural ("vattensäckar"), och n_hus i src/sim/berattelser.ts:2730 har ett fast "över det". src/sim/sjukdom.ts:155-156: symtomFras ger " och snuvig" ur stadiets text "Förkyld, snuvig" (rad 74), ett adjektiv efter "har insjuknat i … och". Det passar bara verbet "hostar".
- **Översikten säger Läker om den som är frisk** (fult, 16.1.40). Skeptikern: håller. Orsak: src/ui/flikar/person.ts:124 (halsaKort): "l === 'laker' ? 'läker' : ''". halsaLage (src/sim/steg.ts:858) ger 'laker' för alla som är mätta, inte törstiga och inte sjuka, också med full hälsa.
- **Djurrutan: två olika procentskalor och en stapel som är bredare än sin ram** (fult, 16.1.41). Skeptikern: håller. Orsak: src/ui/flikar/djur.ts:61 (egRader): "v = k === 'mod' ? e.mod : e[k] / (bas[k] * topp)". Stapeln för mod får det ojämförda värdet, och texten "${Math.round(e[k] / bas[k] * 100)} %" jämförs med arten, inte med artens bästa. Styrkans och snabbhetens text "… % av artens bästa" är för lång för dd-cellen.
- **Förrådsspalten: likadana rätter går inte att skilja åt** (smasak, ej prövat (småsak), inget steg). Orsak: src/sim/ratter.ts:131: "rattId = … `r_${h}_${k}_${n}${haller !== RATT.haller ? '_h' + haller : ''}`". Hållbarheten gör en egen sak med samma namn (rattNamn, rad 160). src/ui/panel.ts:204 visar varje nyckel som en egen rad med iconImg(r.k).
- **Snöskorna har rockens symbol** (smasak, ej prövat (småsak), inget steg). Orsak: src/ikoner.ts:4095: "for (const pl of [… 'byxor', 'mossa', 'snoskor', …]) … PIX[`${pl}_${m}`] = PIX.rock_kaninskinn;". Platshållaren för alla plagg av skinn är rocken.
- **I mobilen syns två porträtt av 26** (fult, fråga wf44). Skeptikern: håller. Orsak: src/template.html:83: ".ports { … right: calc(var(--stenar) + 8px + 132px); …". På 390 punkters bredd tar stenarnas kolumn och zoomknapparnas 132 punkter mer än halva bredden.

## Mobil

**Känsla.** På datorn i mörkt läge är byn vacker och lugn. Panelerna har bra kontrast, senapsgult mot mörkbrunt, och inget ser fel ut. I mobilen känns det som att titta genom ett nyckelhål. Porträttraden visar två och en halv person av 26, eftersom zoomknapparna tar resten. Trycker man på en person glider arket upp och täcker precis byn, så man ser personen i panelen men inte på kartan. Rullar man i panelen glider texten och porträtten in under de stora knapparna ← och ×, och det ser trasigt ut. Seder och Byns tal går bra att läsa i mobilen, men en flik kan öppnas mitt i, utan rubrik, för att man rullat i en annan flik förut. Det känns som att sidan tappat bort sig. Ikappräkningen är lugn och tydlig medan den pågår: rutan, stapeln och procenten rör sig jämnt, och sidan svarar. Snabbspolningen i mobilen är fin i tanken, men byn är liten på kartan och bilden hackar ungefär en gång per sekund. Det mest förvirrande är slutet: stapeln stannar på 91 % eller 100 % och inget händer på flera sekunder, så man undrar om spelet hängt sig. Sedan kommer sammanställningen plötsligt. Den är kort och bra skriven och lockar att läsa notiserna.

**Bra.**

- Mörkt läge på datorn: välkomstrutan, personens panel, Seder, Byns tal, Tro, Krönika och Förrådet har rätt färger (--bg #24201d, --fg #dad0bb, --accent #d8b25f), god kontrast och inga ljusa rutor kvar (mobil-morkt-03, -05, -08).
- Ingen sidled-rullning i mobilen (scrollWidth 390). Sidhuvudet med år, temperatur, rikedom, folk och notiser får plats på två rader (mobil-02-byn).
- Välkomstrutan i mobilen får plats. Berättelsen rullar inuti (max-height 46vh), och knapparna Läs notiserna och Till byn är stora (mobil-01).
- Runstenarna i mobilen är stora och lätta att träffa (56 × 73 punkter), och Seder går bra att läsa: vågen, orden och symbolerna med tal (mobil-06, -07).
- Krysset och bakåtpilen är 44 punkter i mobilen, som steg 11.1.10 säger.
- Ikappräkningen går i arbetaren. Medan den räknar svarar sidan på 3–11 ms. Förloppet rör sig jämnt i procent, och rutan är enkel och tydlig (mobil-ikapp-1h-2).
- Knappen Se byn spolas fram fungerar i mobilen. Rutan flyttas ner, kartan syns och knappen byter till Dölj byn (mobil-ikapp-6h-spola-mobil-2, -4).
- Sammanställningen efter frånvaron är kort och lättläst: tiden i verkligheten och i spelet, tre händelser, födda och döda, länken I krönikan och notiserna (mobil-ikapp-1h-klar, mobil-ikapp-6h-spola-mobil-klar).

**Fel.**

- **Förloppet stannar på 91–100 % i flera sekunder innan sammanställningen syns** (fult, 16.1.42). Skeptikern: håller. Orsak: src/ui/spara.ts:271 'else if (m.typ === 'klar') { bytTill(m.delar); resolve(true); }' uppdaterar inte förloppet. Det sista 'forlopp' kom före den sista biten och arbetarens k.delar() (src/arbetare.ts:19), så stapeln står på 91 %. Efter resolve kör catchUp (spara.ts:282–285) 'showSummary(s.borta); saveLocal(); saveDb(); drawTerrain(true, false); drawPlants(true);' i samma uppgift, så sammanställningen hinner inte ritas innan sparandet och ritningen låser sidan.
- **En flik öppnas nedrullad om man rullat i en annan flik** (fel, 16.1.38). Skeptikern: håller. Orsak: src/ui/panel.ts:113–122, skriv(): 'sd.html = html; sd.body.innerHTML = html;' byter innehåll i samma rullande ruta (#panelBody) men nollställer aldrig scrollTop när fliken byts. Ingen kod i src rör scrollTop.
- **Texten rullar in under krysset och bakåtpilen i mobilens ark** (fult, 16.1.37). Skeptikern: håller. Orsak: src/template.html:583–585 (i @media max-width 820px): '.panel > .stang, .panel > .bakat { width: 44px; height: 44px; ...}' med position absolute (rad 173/175) över .panelkropp, och '.panelkropp > :first-child { margin-right: 106px; } .panelkropp > .band:first-child { margin-top: 42px; }'. Bara det första barnet flyttas undan, så allt som rullas upp går under knapparna.
- **Porträttraden i mobilen rymmer bara två kort** (fult, fråga wf44). Skeptikern: håller. Orsak: src/template.html:83 '.ports { ... right: calc(var(--stenar) + 8px + 132px); }'. I mobilen är --stenar 60px (rad 563), så 200 av 390 punkter hålls fria för zoomknapparna (#zIn, #zOut, #zHome). Inget i @media (max-width: 820px) ändrar det (bara .port { width: 78px }).
- **Den valda personen hamnar under arket i mobilen** (smasak, ej prövat (småsak), inget steg). Orsak: src/ui/panel.ts:69 'export function selectPerson(id) { ui.selected = id; ui.tab = 'person'; ... renderPanel(true); renderPorts(); }' flyttar inte kartan. Kartan följer bara efter två tryck eller med ögat (startFollow i src/ui/portratt.ts:13).
- **Grafernas största värde står ovanpå linjen** (smasak, ej prövat (småsak), inget steg). Orsak: src/template.html:170 '.grafmax { position: absolute; left: 2px; top: 0; font-size: 10px; ... }' står inne i ritytan. src/ui/graf.ts:112 'const max = g.max ?? 1.1 * Math.max(...)' lägger den högsta punkten bara cirka 9 % under överkanten, alltså precis där talet står.
- **Snabbspolningens ruta i mobilen är halvgenomskinlig och täcker raden** (smasak, ej prövat (småsak), inget steg). Orsak: src/template.html:551 '#overlay.spolar .card { pointer-events: auto; max-width: 420px; opacity: 0.94; }'. Ingen regel för smal skärm.
- **Rutan hoppar när förloppet börjar** (smasak, ej prövat (småsak), inget steg). Orsak: src/ui/borta.ts:114 ikappHtml skriver '<p class="muted" id="progTxt"></p>' tomt. Texten fylls först av visaForlopp i src/ui/spara.ts:236 när det första meddelandet kommer.
- **Små tryckytor i personens panel i mobilen** (smasak, ej prövat (småsak), inget steg). Orsak: Knapparna får ingen större storlek i @media (max-width: 820px) i src/template.html (bara .panel > .stang och .bakat, rad 583). Vakten för knappar mindre än ett finger (FORMVAKTER, steg 12.1.43) borde larma för dem.

