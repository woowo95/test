# Lagerplatsprogram

Loggar standardplatsen för varje aktiv Rentman-artikel på Ljus & Nöjes lager genom klick på en lagerkarta. Byggt efter dokumentet *Lagerplatsprogram – specifikation*.

Programmet körs som en Claude-artifact: https://claude.ai/artifact/TFC2rzdhv9fsJc5CHJzzfD. `index.html` är hela programmet. Publicera om samma fil för att uppdatera det.

## Databas (artifactens delade databas)

| Samling | Dokument | Innehåll |
| --- | --- | --- |
| `artiklar` | `s0`–`s11` | `items`: artiklar per Rentman-ID (namn, mapp, grupp, typ, serienr, arCase, innehall, aktiv, borttagen, forstInlast, senastSedd). Uppdelat i 12 dokument efter hash av ID. |
| `genomgang` | ett per Rentman-ID | status (`placerad` / `aterkom` / `sorteras_ej` / `kontroll` = "Finns kvar?"), osaker, text, platser, uppdelad, `enheter` per serienummer, andrad, shard |
| `kartobjekt` | ett per objekt-ID (H1, S1, G1, P1, Z1 …) | typ, namn, farg, form (`rect` med x/y/w/h eller `poly` med punkter), fack (antal per sida), framsida (`n`/`s`/`o`/`v`, enkelsidiga hyllor), riggNamn |
| `config` | `meta`, `prioritet`, `karta` | senaste import, prioriteringslistan (Rentman-ID i ordning), kartans djup och ID-räknare |
| `logg` | ett per session | varje åtgärd med tid |
| `session` | `senaste` | den pågående genomgången: läge, kategori, genomgångna nycklar, historik bakåt, artikeln på skärmen med osparade platser och text (för Fortsätt där du var) |

En plats är en hylldel: `{typ: "del", objektId, sida, fack, hojd, antal, x, y}`. `sida` är index bland hyllans sidor, `fack` räknas inom just den hyllan (0 = gaveln), och för golvplatser, skåp och rum finns bara `objektId`. Lagerkoden och läget räknas fram ur kartan, så de följer med när hyllor döps om eller flyttas; `x`, `y` är hylldelens mitt när den valdes. Ett klick på kartan väljer hela hylldelen under markören.

Äldre platser är `{typ: "punkt" | "zon", objektId, x, y | polygon, hojd, antal}`, exakta klick i kartans koordinatsystem (x 0–1000, y 0–kartans djup). Knappen "Sortera in i hylldelar" på översikten gör om dem till hylldelar. Platser på hyllor som rätades mot väggarna 2026-12-07 flyttas lika mycket först. Två klick i samma hylldel på samma höjd blir en plats. Otydliga platser (inom 10 cm från en fackgräns, mitt på en dubbelsidig hylla, vid gaveln, utanför sin hylla eller på golvet i ett rum med hyllor) får en lista `kolla` och hamnar i läget "Kontrollera platser"; den töms när artikeln sparas. Platser "via case" lagras inte. De räknas fram från casets egna platser, så de följer med när caset flyttas.

## Lagerplatskoder

Koderna följer Riktlinje för uppmärkning av lager och utrustning: rum + hyllsida : fack + höjd (`A2:1b`). En plats kan täcka flera fack i följd på samma hyllsida och flera höjder: `A2:1-3bc` (fält `fackTill` och `hojdTill`); höjderna skrivs alltid med alla bokstäverna, så en kod har högst ett bindestreck. I genomgången väljs flera fack genom att dra längs hyllan och flera höjder med två bokstäver i rad (b och sedan d = bcd). Namnet på en hylla styr koderna: "A2 | A3" är en fristående hylla (västra eller norra sidan först), "A15 Sorteringssystem" en sida. Varje sida räknas medurs runt hyllan från sin gavel (fack 0), höjdsiffran blir en bokstav (0 = a). Flera objekt med samma kod (t.ex. en hylla och en golvyta som båda heter "B1") är en hyllsida: facken räknas i en följd längs gångriktningen, en hylla ger sina fack och en golvyta ett fack utan höjd ("B1 Tross" blir B1:1). Bara den första hyllan har gavel. En zon vars namn börjar med en rumskod ("A Kunddel", "G1 Garage 1") ger koden för golvet i rummet. Koden räknas fram ur platsens koordinat, syns i listan över platser och i exporten, och exporten Skyltar listar alla rum, gavlar och fack.

## Import från Rentman

Rentmans CSV-export (Utrustning → Exportera) läses direkt: Kod är nyckeln, Path blir mapp, "Visa namn (Serienummer)" ger serienumren (inaktiva hoppas över) och "Physical combination" räknas som case. Exporten skriver citattecken i namn utan att dubbla dem, så programmet har en egen CSV-läsare som tål det.

Caseinnehållet finns inte i exporten. `data/Caseinnehall_Rentman_20261019.csv` (Case-kod;Kod;Antal) är hämtad ur Rentmans API (equipmentsetscontent, bara fysiska kombinationer) och läses in tillsammans med exporten.

## Karta från Riggplaneraren

Under Karta läses en sparfil från Riggplaneraren (`.json`) in. Zoner blir zoner, byggnader blir hyllor och tält blir skåp. Byggnader med "skåp" i namnet blir skåp. Flyttar man ett Riggplaneraren-objekt under Karta sparas flytten i meter i `config/karta.flytt` och gäller vid varje ny inläsning. Objekten får `riggId`, så en ny inläsning uppdaterar form och namn utan att placeringar tappar sitt objekt. Skala och nollpunkt (`config/karta.rigg`: `skala` enheter per meter, `x0`, `y0` i meter) räknas om vid varje inläsning så länge inget är placerat, och ligger sedan fast. Byggnader som heter Dörr, Port eller Lastport blir typen `dorr`, som syns på kartan men inte tar emot placeringar. Rutan "Räta upp" gör zonkanter som lutar högst 10° helt raka (gemensamma hörn flyttas tillsammans), lägger raka linjer inom 25 cm från varandra på samma linje och rätar byggnader som är vridna högst 6° från 90°.

## Avvikelser från specifikationen

- Platserna ligger i artikelns `genomgang`-dokument i stället för en egen samling `platser`, så att en artikel alltid sparas i en enda skrivning.
- En fjärde status, "Finns kvar?" (`kontroll`, tangent K), för saker som kanske inte finns kvar på firman. De får en egen kö och en egen CSV-export.
- Virtuella kombinationer (paket) hoppas över vid import om inte rutan för dem kryssas i.
