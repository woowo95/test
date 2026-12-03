// tal i text, ett ställe för spelet och bilden: decimalkomma. Det som går in i loggen (eld.ts, seder.ts, behov.ts) skrivs
// med samma hjälpare, så att texten blir densamma överallt
//
// Ur den långa kodkartan (steg 16.1.47):
// Text i loggen skrivs med dem, så ändra dem inte utan att räkna med att loggen ändras
export const num = (v: number, d = 1) => v.toFixed(d).replace('.', ',');
// hela tal från 10 och uppåt, annars en decimal
export const kortTal = (v: number) => Math.round(v * 10) / 10 >= 10 ? String(Math.round(v)) : num(v); // 9,96 blir 10, inte 10,0
