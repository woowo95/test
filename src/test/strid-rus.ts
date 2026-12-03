// Kämparna med synernas rus mot de nyktra (steg 15.6.6 och 16.1.91): bybor och gäster (de med en person) i en strid, oavsett
// sida. Ruset syns på kämpen som dov (rusDov i syner.ts). Används av npm run strid (strid-en.ts) och scenariot stridrus
import type * as SIM from '../sim';

export type Rusgrupp = { n: number; slag: number; traffar: number; flykt: number; ger: number; skador: number };
export const tomRusgrupp = (): Rusgrupp => ({ n: 0, slag: 0, traffar: 0, flykt: 0, ger: 0, skador: 0 });
export function rusGrupp(st: SIM.Strid, rus: boolean): Rusgrupp {
  const k = st.kampar.filter(q => q.pid !== undefined && (q.dov !== undefined) === rus);
  return { n: k.length, slag: k.reduce((a, q) => a + (q.slag ?? 0), 0), traffar: k.reduce((a, q) => a + (q.traffar ?? 0), 0), flykt: k.filter(q => q.lage === 'flykt' || q.lage === 'borta').length, ger: k.filter(q => q.lage === 'ger').length, skador: k.reduce((a, q) => a + q.skador.length, 0) };
}
export function laggTill(a: Rusgrupp, b: Rusgrupp) { for (const k of Object.keys(a) as (keyof Rusgrupp)[]) a[k] += b[k]; return a; }
export const perSlag = (r: Rusgrupp) => r.traffar / Math.max(1, r.slag);
