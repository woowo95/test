# Arbetsflödena: bygg och genomgang

Den här filen säger hur de två arbetsflödena går till. Den läses av chatten som startar dem, och av den som vill veta varför en kedja gick vidare eller stannade. Reglerna som gäller vid varje prompt står i `CLAUDE.md`.

## Arbetsgången: bygg, granska, bocka av

Björn säger t.ex. "gör 2.5.1", "gör 2.5" eller "gör till och med 2.6.2". Chatten som får det bygger inte själv: den kör workflowet `bygg` (`.claude/workflows/bygg.js`, `args: { steg: ["2.5.1", …] }`), som tar ett steg i taget och stannar efter det sista. Kedjan stannar inte för ett steg som behöver Björn: steget får ett kort på Frågor och val och väntar, och kedjan går vidare med nästa.

- **En ny byggare per steg** läser reglerna, steget och avsnitten färskt, bygger bara det steget, kör typkontrollen och stegets scenario och committar.
- **En granskare som inte sett byggarens resonemang** läser steget, avsnitten och ändringen och svarar ja eller nej: gör koden det dokumentet säger, går det nya genom registren och systemen som finns, är koden fri från särfall för en viss sak, art eller handling, och prövar scenariot det dokumentet säger. Vid nej går punkterna till en ny byggare, högst tre varv; sedan skrivs det som är kvar i steget, Björn får ett kort med punkterna, och kedjan går vidare.
- **Undantagen räknas** (`npm run undantag`): talet får bara gå ner. Ett nytt undantag stoppar steget, inte kedjan, tills Björn sagt ja på ett frågekort.
- **Så skrivs ett kort.** Kortet är kort: frågan i en mening om vad som händer i spelet, högst två korta meningar bakgrund och en mening per svar. Inga mätserier, stegnummer, granskningsvarv eller berättelser om hur provet är byggt; siffror bara när svaret hänger på dem, och då en. Kostar svaret något (ett krav blir mildare, något blir sämre) sägs det. Sök först i designdokumentet: står svaret redan där, eller har Björn svarat förut, läggs inget kort.
- **Frågor blir kort.** Måste Björn avgöra något, säger dokumentet emot sig självt eller saknas något, lägger byggaren frågan som ett kort på Frågor och val, med sin rekommendation först. Alla frågor till Björn, från bygget, genomgången och chatten, står i en enda lista på sidan (systemet med id "bygg", "Väntar på ditt svar"); ett nytt system görs aldrig för en fråga. Ett kort tas bort när svaret är inskrivet i Färdplanen. En liten fråga som är lätt att ändra senare (ett tal, ett namn, var något visas) byggs efter rekommendationen, och kortet säger det; väljer Björn något annat blir det ett nytt steg sist i rättningssystemet. En fråga som ändrar hur spelet fungerar väntar: steget säger "Väntar på kortet …" och hoppas över. Ett steg som inte blev klart, eller som granskaren sagt nej till tre gånger, väntar på samma sätt; är typkontrollen eller scenariot rött tas stegets ändring tillbaka först. Ett steg som bygger på ett steg som väntar hoppas över.
- **Björns svar tas in först.** Varje körning av `bygg` börjar med att läsa Björns svar på byggets kort: steget som väntat skrivs om efter svaret och byggs i samma körning, och kortet tas bort från sidan.
- **Kedjan stannar bara** när typkontrollen är röd och inte går att få grön genom att ta tillbaka ett steg, eller när en agent avbryts.
- **Byggaren bockar aldrig av sitt eget steg.** Det bockas av efter granskarens ja, med committen efter, och Björn får en rad per steg: granskarens svar och talet för undantag.
- Ett rött test eller ett typfel rättar chatten själv. Allt som ändrar hur spelet fungerar går genom `bygg`.

## Genomgången: koden mot dokumentet, del för del

Björn säger "kör genomgången". Chatten som programmerar kör då workflowet `genomgang` (`.claude/workflows/genomgang.js`, inga args) och startar det igen när det slutar med "starta den igen". Läget står i `granskning/genomgang.json`: delarna i tur och ordning (den viktigaste först), vilka som är klara och vilka steg och kort som hör till varje del. Fynden för en del står i `granskning/genomgang/<del>.md`.

Ett varv:
- **Björns svar:** korten genomgången ställt på Frågor och val läses. Ett besvarat kort genomförs i dokumentet, stegen som väntat på det skrivs om, och kortet tas bort från sidan.
- **Rätta:** för varje del med steg kör genomgången `bygg` på stegen som inte är avbockade. `bygg` tar in Björns svar, hoppar över det som väntar och lägger nya frågor som kort.
- **Testa:** när alla en dels steg är byggda testas delen som ett system, som reglerna under Tester säger (i molnet skrivs testerna in i `vantande-tester.md`). När testerna är gröna publiceras allt som är byggt (Bygga och publicera).
- **Återkoll:** bara fynden som var fel prövas igen på den nya koden, med en prövare som försöker visa att de inte är rättade. Det som inte är rättat blir nya steg.
- **Leta:** nästa del. Två läsare tar var sin halva av delens avsnitt och prövar ungefär tolv påståenden var mot koden; en prövare försöker fälla fynden. Var tredje varv tas i stället ett nytt stickprov av en del som redan är klar.
- **Sortera:** först prövas om rättningen är rimlig: märker spelaren skillnaden, är dokumentets lösning bättre än spelets eller bara annorlunda, och är vinsten värd koden och datortiden? Rena fel rättas alltid. Är spelets lösning minst lika bra skrivs dokumentet om efter spelet; har båda något för sig blir det ett kort. Är dokumentet gammalt (dokumentet självt visar det) rättas texten. Är koden fel blir det ett steg sist i rättningssystemet (`rattsystem` i läget, nu 16.3). Är det oklart blir det ett kort på Frågor och val, och ett steg som behövs oavsett svaret väntar på kortet.

Genomgången stannar bara när inget mer går att göra utan Björn: `bygg` stannar (typkontrollen röd), testerna är röda efter tre försök, allt som är kvar väntar på hans kort, eller alla delar är klara. En fråga eller ett nej från granskaren stoppar bara sitt steg. Chatten säger då till Björn vad som gjordes och varför det stannade, och skickar en notis enligt reglerna överst. Kort som väntar stoppar inte resten: genomgången går vidare med nästa del.
