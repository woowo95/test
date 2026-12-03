# Fängelset och fångarna i byarna (varld 2b37ebfd)

Alla nio scenarier om fängelset och fångarna är gröna. I de tre testbyarna (1, 1511, 4634) föll ingen hård dom på 45 dygn, så inget fängelse byggdes och inga fångar togs. Med uppställda fall:
- En dömd bybo satt sitt straff, fick mat 21 gånger på 50 timmar och släpptes i tid.
- Fel: rövaren som tagits till fånga kan aldrig rymma (rovare.ts:1180 före 1191) → 16.1.150.
- Fel: fångens uppgift görs om i varje mörkt slag, eftersom dark: false (fangelse.ts:124, 130) → 16.1.151.
- Fel: modern går ut ur fängelset för att föda (forlossning.ts:45–48) → 16.1.152.
- Avvikelser: vaktens poäng skiljer inte fånge från strid och dömd (16.1.153), platserna är fångarna + 1 (16.1.154).
- Farligt behov i fängelset (hunger, toa) ger en ny uppgift varje slag: redan 16.1.50; toan är fråga wf62.
- Att fängelset aldrig byggs är fråga wf63.
Skripten ligger i granskning/workflow/skript/fange/.
