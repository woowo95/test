// Testerna räknar i UTC på alla datorer, så att de ger samma resultat var de än körs: klockslag, dygn och vädret i en by
// beror på tidszonen. Importeras först i varje testskript, före allt annat, och barnprocesserna ärver tidszonen.
// Ett scenario med env: STOCKHOLM (hjalp.ts) körs i en egen process med TIDSZON satt. utseende.ts importerar inte den här
// filen: den räknar i svensk tid, som webbläsaren den visar byn i.
//
// Ur den långa kodkartan (steg 16.1.47):
// Sätter testernas tidszon till UTC, så att de ger samma resultat på alla datorer. Ett scenario med `env: STOCKHOLM` får
// svensk tid genom miljövariabeln `TIDSZON`.
process.env.TZ = process.env.TIDSZON ?? 'UTC';
