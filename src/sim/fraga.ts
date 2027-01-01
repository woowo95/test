// Frågeminnet: medan någon frågar byn utan att ändra den (ett val av arbete, en räkning av byns brist) ger samma fråga samma svar,
// och räknas en gång. Minnet finns bara så länge frågan pågår (medFragor) och är tomt nästa gång, så inget svar kan bli gammalt.
// Ändras förrådet, ett bygge eller byns behov medan frågan pågår töms det (fragaAndrad), och när en rad i valet inte blev av.
// Det som frågas i ett annat läge (i räckhåll, vid ett arbete, åt ett företag) är en annan fråga: läget står i LAGET.
// Filen importerar bara typer, så att alla kan läsa den
import type { State } from './typer';

// läget frågan ställs i, som en del av nyckeln; undefined = i det läget sparas inget
export const LAGET: ((s: State) => string | undefined)[] = [];
// hela läget som en text, för den som sparar något över slagen med en egen nyckel; undefined = spara inget
export function laget(s: State) { let k = ''; for (const l of LAGET) { const v = l(s); if (v === undefined) return undefined; k += v; } return k; }
let by: State | undefined, svar = new Map<string, unknown>();
// numret på frågan som pågår för byn s, eller 0: samma nummer betyder att inget i byn har ändrats sedan sist. byggV = byggversionen
// svaren gäller för: den ökas på många ställen, så den jämförs vid varje fråga
let nr = 0, byggV: number | undefined;
const pagar = (s: State) => { if (by !== s) return false; if (s.byggV !== byggV) { byggV = s.byggV; fragaAndrad(s); } return true; };
export const fragaNr = (s: State) => pagar(s) ? nr : 0;
export function medFragor<T>(s: State, f: () => T): T {
  if (by === s) return f();
  const by0 = by, svar0 = svar, nr0 = nr, bygg0 = byggV;
  by = s; svar = new Map(); nr = ++senast; byggV = s.byggV;
  try { return f(); } finally { by = by0; svar = svar0; nr = nr0; byggV = bygg0; if (!by) andrade.clear(); else if (andrade.has(by)) { svar.clear(); nr = ++senast; } }
}
let senast = 0;
// något i byn s ändrades mitt i frågan (en hög, ett bygge, någons uppgift): det som sparats glöms, och frågan får ett nytt nummer
export function fragaAndrad(s: State) { if (by === s) { svar.clear(); nr = ++senast; } if (by) andrade.add(s); }
const andrade = new Set<State>(); // byarna som ändrats: en yttre fråga om samma by, med en annan by emellan (den tänkta i teknikvarde.ts), glömmer sina svar när den fortsätter
// vakten i testerna: pa = var n:te fråga som har ett svar räknas om från början och jämförs; felen samlas i fel
export const FRAGEKOLL = { pa: false, var: 16, n: 0, fel: [] as string[] };
const text = (v: unknown) => JSON.stringify(v, (_k, q) => q instanceof Map ? [...q] : q instanceof Set ? [...q] : typeof q === 'number' && !Number.isFinite(q) ? String(q) : q);
// samma vakt för en karta som bara sparas med frågans nummer (kartan över det som går att nå och stråken), eller ett svar som sparas över slagen med en egen nyckel (turenFyllt): ny räknar om den (lika: svaren jämförs till innehållet)
export function fragaKoll<T>(namn: string, v: T, ny: () => T, lika = false) { if (FRAGEKOLL.pa && ++FRAGEKOLL.n % FRAGEKOLL.var === 0) { const n = ny(); if (n !== v && !(lika && text(n) === text(v))) FRAGEKOLL.fel.push(`${namn}: ett gammalt svar i minnet${lika ? `, ${text(v)} mot ${text(n)}`.slice(0, 200) : ''}`); } return v; }
export function iFraga<T>(s: State, q: string, f: () => T): T {
  if (!pagar(s)) return f();
  const l = laget(s); if (l === undefined) return f();
  const k = q + l;
  if (!svar.has(k)) { const nr0 = nr, v = f(); if (nr === nr0 && by === s) svar.set(k, v); return v; } // ändrades något medan svaret räknades sparas det inte
  const v = svar.get(k) as T;
  if (FRAGEKOLL.pa && ++FRAGEKOLL.n % FRAGEKOLL.var === 0) { const ny = f(); if (text(ny) !== text(v)) FRAGEKOLL.fel.push(`${k}: ${text(v)} i minnet, ${text(ny)} nyräknat`.slice(0, 300)); }
  return v;
}
