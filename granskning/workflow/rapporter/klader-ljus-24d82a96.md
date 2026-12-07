# Kläderna och ljuset på natten: varld 24d82a96 mot v547 (f0c7edd3)

Granskat 6 december 2026 av workflow-chatten. Skripten ligger i `granskning/workflow/skript/klader/`.

Två mätningar, med samma byar och samma frön i båda versionerna:
- fyra nya byar (1001, 8920, 16839 och 24758) i 30 dygn (30 år i spelet);
- två sparade testbyar (1-20 och 1511-20) som fortsatte 10 dygn från samma läge.

## Kläderna: bättre, men inte bra nog

**Andel helt klädda i de sparade byarna** (överkropp, ben och fötter), i snitt över 10 dygn:

| By | v547 | Nu |
|---|---|---|
| 1-20 | 7 % | 69 % |
| 1511-20 | 12 % | 56 % |

**De nya byarna:**
- Plaggen som syddes ökade från 3–20 till 38–100 per by.
- Överkroppen var klädd hos 52–83 % (v547: 27–83 %).
- 11–28 % var helt nakna i snitt (v547: 4–31 %).
- Tekniken Skinnkläder kom efter 11–20 dygn (v547: 2–15). Raden i TEKNIK är densamma; tekniken går bara framåt medan skinn och rep ligger i förrådet.

Dokumentet säger att det ska vara mycket ovanligt att någon saknar kläder. Det är det inte än.

## Ljuset: inte bättre

**Andel av de vakna på natten som står i ljus:**

| | v547 | Nu |
|---|---|---|
| Nya byar | 21–40 % | 29–43 % |
| 1-20 | 60 % | 61 % |
| 1511-20 | 84 % | 60 % |

**Facklor i förrådet på natten, i snitt:**

| | v547 | Nu |
|---|---|---|
| Sparade byar | 1,3–1,7 | 0 |
| Nya byar | 0–1,2 | 0–2,3 |

I by 1-20 kom ingen på facklan på 10 dygn (v547: 13). De uppsatta facklorna finns nu i några byar (0,3–1,3 i snitt).

## Varför: koden

En hjälpare följde kedjorna, och jag kontrollerade de viktigaste fynden.

**Facklorna:**
- **Nävern görs inte när den behövs.** Den görs bara när någon tänder en eld och saknar både näver och hö (eld.ts:390). Tändningen tar den först (eld.ts:391–393). Receptet har ingen handling, så projektet kan inte hämta den (projekt.ts:572).
- **Tekniken Fackla väntar på näver i förrådet** (hasMaterial, teknik.ts:339).
- **Den uppsatta facklan tänds när någon vaken är nära,** också vid elden där det redan är ljust (ljus.ts:201). Den brinner ut på 5 timmar.
- **Förrådsmålet blir 1 i en liten by** (forradsmal.ts:380).

**Kläderna:**
- **Skinnet som är på väg räknas dubbelt.** paVagAv räknar ett vilt som ett skinn, men en hare är två vilt och ger ett skinn (projekt.ts:579).
- **Viltet kan ätas oslaktat.** matPoang räknar inte med att skinnet och benen går förlorade (lager.ts:1093–1104). Det här fyndet är troligt, men inte mätt.
- **Den som är osams med syaren tar inte på sig plagget,** och plagget ägs av den som sydde det (redskap.ts:358, egendom.ts:34).

## Stegen

Stegen 16.3.54–16.3.59 ligger sist i 16.3. Ingen av dem gör att facklor eller kläder går före något annat; de gör det lättare att få tag på dem.

- 16.3.54: nävern täljs som ett eget arbete.
- 16.3.55: tekniken Fackla kommer när det finns ved och en kniv eller yxa.
- 16.3.56: den uppsatta facklan tänds bara i mörker.
- 16.3.57: förrådsmålet för facklor räknas ur det som saknats.
- 16.3.58: skinnet som är på väg räknas i skinn.
- 16.3.59: mat som kan förädlas äts inte som den är (gäller allt i DJUR, inte bara viltet).

**Utanför stegen:**
- De nya byarna var små i båda versionerna (1–12 invånare efter 30 dygn). Det är fasens Balans.
- Tekniken Skinnkläder kräver skinn i förrådet. Det är den gamla frågan B.77 (b72i), som ännu inte är besvarad.


## Ändrat 7 december

- 16.3.60 (plaggen som sys för byns brist blir byns) togs bort efter Björns besked. Det var en egen regel för en sorts saker och gick emot Samma regler för alla saker.
- 16.3.59 skrevs om så att den gäller allt i DJUR och inte bara viltet.
- Fyndet om lån mellan ovänner står kvar som en iakttagelse, utan steg.
