// Arbetet åt en annan (steg 16.3.239, Ekonomi och handel: Företagen, i fliken Människan). Den som är anställd i ett företag gör
// verksamheternas arbeten (raderna i arbeten, VERKSAMHETER i foretag.ts) åt ägaren: materialet tas av det ägaren äger (getable
// och takeMaterial i behov.ts), och det hen gör eller bär hem blir ägarens (agareFor, som gain, storeLoad och addTool frågar).
// Uppgiften minns vem arbetet görs åt (task.at): ägaren, också när det är hen själv som arbetar för sina kunder. I valet, innan
// uppgiften finns, prövas raderna inne i iTjanst (vinnare i val.ts).
// Filen importerar bara typer, så att lager.ts och behov.ts kan läsa den
import type { Person, State } from './typer';
import { LAGET, iFraga } from './fraga';

// det valet behöver veta: ägaren, företaget, dess hus och namn, och raderna i ARBETEN som hör till företaget
export interface Tjanst { ag: number; f: number; hus?: number; namn: string; arbeten: readonly string[] }
// den anställning p har som är ett arbete i en verksamhet (dagsarbete.ts sätter kroken ur DAGSVERK)
export const tjanstKrok: { av: (s: State, p: Person) => Tjanst | undefined } = { av: () => undefined };

// det som prövas just nu för p: arbetet åt en annan (t), eller hens eget (utan t)
let prov: { p: Person; t?: Tjanst } | undefined;
LAGET.push(() => prov ? `|${prov.p.id}${prov.t ? `:${prov.t.ag}:${prov.t.f}` : ''}` : '|'); // (fraga.ts)
export function iTjanst<T>(p: Person, t: Tjanst | undefined, f: () => T): T { const p0 = prov; prov = { p, t }; try { return f(); } finally { prov = p0; } }
export const tjanstNu = (p: Person) => prov?.p === p ? prov.t : undefined;
// den p arbetar åt, eller undefined när arbetet är hens eget
export const arbetarAt = (p: Person) => prov?.p === p ? prov.t?.ag : p.task?.at;
// den som äger det p gör
export const agareFor = (p: Person) => arbetarAt(p) ?? p.id;
// så stor del av det p samlar till försäljningen som blir ägarens: allt i arbetet åt ett företag, och för ägaren själv det byn inte
// delar (delning.ts, steg 16.3.440)
export const egenDel = (s: State, p: Person) => tjanstNu(p) ? 1 : 1 - (s.delning?.andel ?? 1);
// f prövad som p:s arbete i sitt eget företag: av det hen själv äger, som den anställda (steg 16.3.440)
export const iEget = <T>(p: Person, f: () => T): T => iTjanst(p, { ag: p.id, f: -1, namn: '', arbeten: [] }, f);
// f prövad som p:s eget arbete, och som arbetet på raden åt företaget när raden är ett av dess arbeten: det största
export const mestITjanst = (s: State, p: Person, rad: string, f: () => number) => { const t = tjanstKrok.av(s, p); return Math.max(f(), t?.arbeten.includes(rad) ? iTjanst(p, t, f) : 0); };

// ---------- det som är på väg åt ägaren (steg 16.3.240) ----------
// Det som jäser, kokar, gräddas eller torkar åt någon är redan gjort och kommer av sig själv. Varje system som har något på väg lägger
// till en rad (brygg.ts och matlagning.ts): vad det blir, hur mycket, och vems det är i delar. Både valet av arbete och ägarens bud
// på en anställd räknar det som något ägaren har (servera i foretag.ts och agarensAv i forradsmal.ts)
export interface PaVag { k: string; n: number; ag: Record<number, number> }
export const PA_VAG: ((s: State) => PaVag[])[] = [];
export function paVagAt(s: State, ag: number): Readonly<Record<string, number>> { return iFraga(s, `paVagAt${ag}`, () => paVagAtNu(s, ag)); }
function paVagAtNu(s: State, ag: number): Record<string, number> {
  const ut: Record<string, number> = {};
  for (const f of PA_VAG) for (const q of f(s)) if (q.ag[ag]! > 0) ut[q.k] = (ut[q.k] ?? 0) + q.n * q.ag[ag]! / Object.values(q.ag).reduce((a, b) => a + b, 0);
  return ut;
}
