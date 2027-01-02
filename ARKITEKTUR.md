# Kodkarta

Den här filen finns för att den som ändrar koden ska hitta rätt fil direkt: de två halvorna, de viktigaste filerna, reglerna som håller ihop koden och hur man lägger till något. Hur ett system fungerar står i designdokumentet och i kommentaren överst i varje fil (`head -5 src/sim/*.ts` visar dem). Filen hålls under 3 000 ord: en ny fil får sitt namn i listan sist, och inget annat läggs till som historik.

## Två halvor

- **`src/sim/`: simuleringen.** Byn, människorna, naturen och allt som händer, utan grafik. Den körs likadant i spelet och i testerna. `src/sim.ts` samlar allt, så att resten kan skriva `import { … } from './sim'`.
- **`src/ui/`: gränssnittet.** Ritar kartan med PixiJS och panelerna med HTML. Det läser byns tillstånd och ändrar det aldrig, utom genom `step()`, sparningen och testläget.
- **`src/main.ts`** binder ihop dem: klockan, knapparna, huvudloopen och uppstarten. **`src/template.html`** har sidans HTML och CSS. **`src/ikoner*.ts`** och de andra `*bilder.ts` är pixelbilderna.
- **`src/test/`**: testerna och scenarierna (se `TESTER.md`).

Simuleringen importerar aldrig från `ui/`. Gränssnittet importerar bara från `../sim` och bildfilerna. Testerna får importera enskilda filer i `sim/`.

## De viktigaste filerna i simuleringen

| Fil | Vad den gör |
|---|---|
| `typer.ts` | Alla typer (State, Person, Task) och konstanterna för tid (`SEC`, `MIN`, `HOUR`, `DAY`) och kartans storlek. |
| `steg.ts` | Motorn: `step()`, slagen, registret `TAKTER` (hur ofta varje system räknas), `taskStep`, `START` (fylls här, frågas av `startWork` i `paborjat.ts`), `MEDAN`, `KLAR`, `UTFALL`, `RUTFYND` (det som plockas på rundan), `LAMNA` och sparningens delar (`serializeParts`, `joinParts`, `cloneState`). |
| `val.ts` | Vad en person väljer att göra: `ARBETEN` (nivåerna), `bestWork`, `FRITID`, natten. |
| `dodtid.ts` | Registret `LIVSFARA`: hur många timmar man har kvar av törst, hunger och kyla; valet frågar om ett blödande sår dödar först (`sarForst`). |
| `handlingar.ts` | Registret `ACTS` över allt en person kan göra. |
| `saker.ts` | Registret `SAKER` över allt byn kan äga. |
| `recept.ts` | Registret `RECEPT`: material och arbetsminuter för allt som görs. |
| `stationer.ts` | Arbetsstationer, möbler och pynt (`STATIONER`, `MATTOR`). |
| `byggnad.ts`, `bygg.ts` | Väggar, golv, rum under tak (`MATERIAL`, `DORRAR`) och att bygga. Huset är sina rektanglar (`Hus.rek`; `setRek`, `iHusRek`, `husInne`); ett rum får sin funktion när huset är klart (`Hus.rumNy`, `rumNyKlar`). |
| `byggnader.ts`, `byggplan.ts` | Byggnadernas register (`BYGGNADER`, `HUS`) och byggplanen (`BYGGATGARDER`). Ett hus av rum ritas ur sina former (`husFormer`, `formRitning`) och växer med en längre rektangel eller en flygel (`flygel`). |
| `rum.ts` | Rummens taggar (`RUMSTYPER`), deras storlek (`rumKrav`, `rumRymmer`, som byggplanens `ritningOk` prövar) och finhet. |
| `projekt.ts`, `forradsmal.ts` | Byns projekt (värde och brist) och förrådsmålen. |
| `lager.ts`, `agande.ts`, `behov.ts` | Stackar och lagerplatser (ett ting ställs på en ruta med `laggTing`, som lägger det gamla intill; `ledigRuta` bara tittar; det som släpps där någon står går genom `stallTing`), ting och ägare, behovsstegen. |
| `forradsrum.ts` | Förrådsrummet i ett hus: det som hör till huset (`husetsSaker`), rummets lagerplats varje timme (`forradsRummen`) och vägen det sparar (`forradSparat`), som byggplanens `forradRumA` väger. |
| `varde.ts` | Grundvärdet och rikedomen. |
| `byte.ts`, `behov.ts`, `varubruk.ts` | Bytet: parterna (`Part`), vad en sak till är värd för en part, i båda riktningar (`StyckVarde`: `farVarde`, `gerVarde`), och hur många av en vara ett system har bruk för (`varubruk`). |
| `folk.ts` | Personerna, ålder, `log`, `count` och byns statistik. |
| `halsa.ts` | Kroppen, skadorna och vården (`KROPPSDELAR`, `SKADOR`, `VARD`). |
| `sjukdom.ts` | Sjukdomarna (`SJUKDOMAR`): orsak, smitta, förlopp, följder, det den lämnar hos den som överlever (`efter`) och vad raden gör på resan (`resa`) och som gift (`gift`). |
| `teknik.ts` | Teknikerna (`TEKNIK`), att komma på dem, försöken och spridningen. |
| `fynd.ts` | Värmekartorna (`FYND`): var bär, vilt, fisk och flinta finns. |
| `rundmal.ts` | Turens mål (`rundMal`, `malStalle`): det samlaren gick ut efter och det enda hen tar med sig (hö, grenar, en vild ört i `VILDA_ORTER`, vilda frön). |
| `djur.ts`, `jakt.ts` | Viltet och hararna, och jakten som strid. |
| `strid.ts` | Striden på kartan och vapnen (`VAPEN`). |
| `karta.ts`, `vag.ts` | Kartan ur fröet och vägsökningen. |
| `varld.ts` | Ny by (`createState`) och `migrate()` med `UPPGRADERINGAR`. |
| `balans.ts` | `balans('system', { … })`: de namngivna balanstalen. |
| `slump.ts` | Slumpen (`rnd`, `STROMMAR`). |
| `historik.ts`, `berattelser.ts`, `ord.ts` | Byns historik och krönika, berättelsernas mallar och orden. |
| `rykten.ts`, `seder.ts`, `styre.ts`, `religion.ts` | Rykten och intryck, sederna, styret och tron. |
| `rad.ts`, `varldslag.ts`, `resa.ts` | Världens byar (radens regler), världens slag och resorna. |

## Gränssnittet

`ui/panel.ts` har flikregistret `FLIKAR` och panelerna, `ui/flikar/` en fil per flik, `ui/scen.ts` lagren som ritas (ordningen är ritordningen), `ui/foremal.ts` det som står på marken, `ui/manniskor.ts` människorna, `ui/interaktion.ts` det musen visar, `ui/spara.ts` och `ui/lagring.ts` sparningen och ikappräkningen.

## Regler som håller ihop allt

1. **Slumpen** kommer bara från `rnd(s, följd, person?)` och dess släktingar i `slump.ts`. Varje system har en följd i `STROMMAR`, och en person har en egen följd per system, så att ett slumptal mer i ett system inte ändrar resten av byn. Aldrig `Math.random()` i `sim/`. Det som bara syns i bilden tar sin slump i gränssnittet.
2. **Spelet och ikappräkningen ger exakt samma by.** Simuleringen går i slag (`step(s, BEAT)`), allt räknas per tid, och inget görs bara i ikappräkningen. Simuleringen läser aldrig det som bara finns för bilden (`spar`) och tar aldrig emot något från gränssnittet. Kontrollera med `npm run likhet`.
3. **Byn sparas som JSON, och varje sak sparas på ett ställe.** Nya fält i `State` eller `Person` är valfria eller får ett värde i en ny rad sist i `UPPGRADERINGAR` (`varld.ts`). Det som kan räknas fram sparas inte. En sparad och inläst by avrundas och fortsätter därför inte exakt som den obrutna.
4. **Cacher hör till byn:** det som sparas mellan steg ligger i en `WeakMap<State, …>` med en nyckel som säger när det ska räknas om, aldrig i en variabel för hela modulen. En kopia av byn görs med `cloneState(s)`. Den som frågar om byn ändrar den inte: bara klockan (`step`, genom `simulera`) räknar och sparar, och ett minne vars svar beror på när det räknas (timmen, dygnet, ögonblicket) är ett `fragMinne` (`typer.ts`), där klockan har sin del och frågorna sin (scenarierna `fraganlaser` och `ui-ren`). Undantaget är det som bara beror på fröet, kartans storlek eller registren.
5. **Register i stället för listor.** Det det kan finnas fler av står på ett ställe, och koden frågar registret (`ACTS[a].vila`, `SAKER[k].stack`) i stället för att räkna upp namn.
6. **Räkna aldrig ur händelseloggen.** `s.log` rymmer bara 400 rader. Det som ska räknas räknas när det händer, med `count(s, 'namn')` och `forstaGang` i `folk.ts`.
7. **Gränssnittet visar symboler först.** Förklaringen kommer när man håller musen över eller trycker.
8. **Balanstalen har namn och står överst i systemets fil** i ett block `const X = balans('system', { namn: tal })`, och koden läser `X.namn`. `npm run talen` visar dem, och `BALANS="system.namn=tal"` prövar ett annat värde utan att koden ändras. Samma tal står aldrig på två ställen.

## Hur man lägger till något

- **En handling:** en rad i `DEF` i `handlingar.ts`. Det som händer när den börjar läggs i `START`, medan den görs i `MEDAN` och när den är klar i `KLAR` (`steg.ts`), det den ger i `UTFALL`. När den väljs läggs i `val.ts` (ett behov, en rad i `ARBETEN` eller en rad i `FRITID`). Den får ett `slag` (symbolen över huvudet) och en färdighet (`ovar`).
- **Ett recept:** en rad i `DEF` i `recept.ts`, som sakens, stationens eller plaggets rad läser. Kontrollera med `npm run recept`.
- **En sak:** en rad sist i `DEF` i `saker.ts` och en pixelbild med sakens id i `ikoner.ts`. Det som skaffas läggs i förrådet med `gain` och tas med `use`; ändra aldrig en summa direkt. Ett redskap skapas som ett ting med `addTool`.
- **En byggnad:** en rad i `BYGGNADER` i `byggnader.ts`.
- **En teknik:** en rad i `TEKNIK` i `teknik.ts` med `id`, namn, text, effekt, hur man kommer på den, krav, nivå och tid (mät med `npm run teknik`), och en pixelbild med teknikens id.
- **Ett system:** börja med registret överst i en ny fil i `sim/`, exportera filen i `src/sim.ts`, ge den en rad i `TAKTER`, en följd i `STROMMAR`, ett `balans`-block och nyckeltal i `HISTORIK_TAL` om den behöver, och lägg filens namn i listan nedan. Ett scenario prövar att systemet gör det det finns till för.
- **Ett balanstal:** ett namn och en kort förklaring i systemets `balans`-block. Ersätt bara siffran, och kontrollera med `npm run samma` att spelet är oförändrat.
- **Ett lager i värmekartan:** en rad i `DEF` i `fynd.ts`; rader med `uttag` läggs sist, eftersom ordningen styr hur de sparas.
- **En flik:** en fil i `ui/flikar/` som exporterar en `Flik`, och en rad i `FLIKAR` i `ui/panel.ts`. Har fliken ett eget val utanför `ui` anmäler den det med `valNu` och `valSatt`, så att bakåtknappen (`ui/bakat.ts`) minns det.
- **Något nytt på kartan:** marken i `ui/foremal.ts`, människorna i `ui/manniskor.ts`, musen i `ui/interaktion.ts` och nya lager i `ui/scen.ts`.

## Bygga och publicera

`npm run build` ger `samhallssimulatorn.html`, källkoden som .txt i `publicera/kalla/` och fillistan `publicera/filer.json`. Publicera med Artifact-verktyget: `file_path` = `samhallssimulatorn.html`, `url` = spelets URL (CLAUDE.md), `files` = innehållet i `publicera/filer.json`. En fil som tagits bort ur koden tas bort ur artefakten med `"kalla/…": null`.

## Alla filer

Varje fil säger i kommentaren överst vad den gör.

**`src/`** (17): animbilder, arbetare, djurbilder, djurhall, guibilder, ikoner, ikonerfas12, ikonerjarn, ikonermobler, ikonervridna, kartbilder, main, palett, portrattkarna, sim, stubbilder, template.html.

**`src/sim/`** (292): affar, agande, arbetsvantan, arv, arvkrok, balans, baner, barsele, behov, berattelser, bildsten, bin, bjorn, blod, blotved, boskap, brand, brann, brasor, brygg, budget, buskar, byflytt, bygg, byggnad, byggnader, byggplan, byggsten, byhandling, bynamn, byrel, byte, dagsarbete, delning, djur, djurflykt, djurtorst, drommar, efterstrid, egendom, ekonomi, eld, eldarbeten, eldflytt, fangelse, fangeval, fardfolk, fardresa, farg, fargkrok, fisk, flagga, flod, flyttskal, foljdkrok, folk, fordon, foretag, foretagsgast, foretagsrykte, foretagsvaror, forhistoria, forlossning, format, forradsmal, forradsrum, forvantan, framber, frammemat, framtradande, fynd, gang, gargora, gast, gastliv, gastmat, gastrel, gastvardag, giftermal, gomma, grannat, grannbyar, grav, gravfynd, grupper, gruva, hage, hagruta, halsa, halsonotiser, hamtning, handel, handelsber, handlingar, hird, historik, hons, humor, husarbete, is, jakt, jarnsaker, kallelse, kampar, karta, kartflytt, kartminne, kartrecept, kartstrid, kassa, klader, klaner, klocka, konkurrens, kopbuffert, kostnad, kruka, kult, kultlatt, kunna, kunskap, kvalitet, kvarlevor, kyrka, kyrkuppdrag, lagar, lager, lagervapen, landmarken, leder, lera, liv, ljus, lon, malm, malning, malnlatt, mark, matchber, matlagning, mattimme, minne, mobler, mossa, motgang, myr, nabar, nara, naring, notiser, nyvarld, odling, omrade, omtanke, ord, ort, paborjat, personlogg, placering, plats, platsbygge, priser, projekt, protes, prydnad, pynt, rad, radanfall, rader, radperson, radsla, radtal, ratter, recept, redskap, relationer, religion, resa, resstat, rester, roller, rost, rovare, rovdjursjakt, rum, rundmal, rus, rykten, saker, samtal, sandebud, seder, sjo, sjukdom, skatt, skog, skogsvard, skrift, skriftTal, skuld, slatter, slump, smedja, smuts, special, sport, stada, stangning, stationer, stationfalt, stationseld, stationseldkrok, stationsvarde, steg, strak, strid, stubbar, styckning, styre, syner, tamdjur, tankar, tankelage, tatkrok, tatuering, teknik, teknikvarde, tid, tider, tillverka, timminne, tjanst, tjara, tjarlatt, torka, tornado, torst, torv, trad, trana, trangsel, troshus, trotext, tryckkrok, tunna, typer, uppdrag, uppvaxt, ute, utlysa, utpost, utrustning, vackt, vacktfalt, vacktfasta, vacktgast, vackthjalp, vacktkronika, vacktliv, vacktplats, vacktrel, vacktrester, vacktro, vacktskog, vacktsomna, vader, vag, vagmote, vagnytta, vagran, vagval, vakt, vaktat, val, vanor, vapenkrok, varde, varg, varld, varlden, varldkronika, varldmark, varldnamn, varldslag, varme, varubruk, vatskor, vattenho, verksamheter, vildbo, vilsegang.

**`src/ui/`** (82): animation, arbetsbild, ark, bakat, bildduk, blod, borta, bubbla, buske, byar, byfil, bylage, djurskala, eldskugga, filter, filtmark, flaggbild, folkbild, foremal, framsteg, gaster, graf, handel, hjalp, hogram, husbild, ibruk, ikappkarna, interaktion, jakt, kartminne, konstigt, lage, lagring, ljusvy, manniskor, mark, markerat, molnspar, myrbild, nal, namnskyltar, natt, nederbord, notiser, omradebild, panel, pergament, pergamentpryd, pixel, portratt, portrattip, prat, radbryt, raden, ram, rulla, runstenar, sakbild, scen, skaffas, skugga, slitbild, smuts, spara, stalle, stridansikte, stridbild, stridkarta, symboler, symbolplats, terrang, testborta, timmerbild, tona, trad, utseende, vacktvy, vaderbild, varldbild, varldskarta, vaxter.

**`src/ui/flikar/`** (21): djur, eld, falt, filt, forrad, fram, grannar, hus, kronika, lager, match, person, religion, resa, sak, seder, sjo, station, styre, tal, teknik.

**`src/test/`** (81): arbetarprov, balans, batteri, by, bycache, bykunskap, bymat, delby, detaljer, dynamik, dynamik-en, en, fardrisk, fattigby, fiskby, foljder, formvakter, granska, hus, hus-en, ihaligt, ikapp, instruktioner, jamfor, kartan, kedja, koll, kor, kostnad, likhet, likhet.sh, matare, natur, natur-en, nyckeltal, pool, priser-en, processgrupp, puls, pulsprov, radanfall, radbryt, radhandel, radmatt, radmatt-en, radregler, rapport, recept, resor, riktad, rimligt, rimligtkor, samma, scenario, slaglangd, snabbkoll, strid, strid-arena, strid-en, svavar, svensktid, tackning.mjs, tackvakt, takt, talen, teknik, test, texter, texter-en, textkoll, trangsel, trangsel-en, undantag, utc, utseende, vacktmatt, vard, varldbilder, varldgrans, varldgranska, varldkostnad.

**`src/test/scenarier/`** (79): agande, alla, behov, byggnader, fas10, fas11, fas12, fas13, fas14, fas15, fas15-1, fas15-10, fas15-11, fas15-11b, fas15-12, fas15-13, fas15-14, fas15-15, fas15-16, fas15-17, fas15-18, fas15-19, fas15-2, fas15-20, fas15-21, fas15-22, fas15-23, fas15-24, fas15-25, fas15-26, fas15-27, fas15-3, fas15-31, fas15-32, fas15-33, fas15-34, fas15-35, fas15-36, fas15-4, fas15-40, fas15-41, fas15-42, fas15-43, fas15-44, fas15-45, fas15-46, fas15-47, fas15-48, fas15-49, fas15-5, fas15-52, fas15-6, fas15-7, fas15-8, fas15-9, fas15-vatten, fas16-1, fas9, felsok, folk, grund, hjalp, iakttagare, kontroll, kultur, mastare, mobler, natur, paneler, projekt, redskap, religion, resor12, samlande, sjukdom, sparning, stationsdelar, storlek, tankar.
