// Arbetet åt en annan (steg 16.3.239, Ekonomi och handel: Företagen, i fliken Människan). Den som är anställd i ett företag gör
// verksamheternas arbeten (raderna i arbeten, VERKSAMHETER i foretag.ts) åt ägaren: materialet tas av det ägaren äger (getable
// och takeMaterial i behov.ts), och det hen gör eller bär hem blir ägarens (agareFor, som gain, storeLoad och addTool frågar).
// Uppgiften minns vem arbetet görs åt (task.at). I valet, innan uppgiften finns, prövas raderna inne i iTjanst (vinnare i val.ts).
// Filen importerar bara typer, så att lager.ts och behov.ts kan läsa den
import type { Person, State } from './typer';

// det valet behöver veta: ägaren, företaget, dess hus och namn, och raderna i ARBETEN som hör till företaget
export interface Tjanst { ag: number; f: number; hus?: number; namn: string; arbeten: readonly string[] }
// den anställning p har som är ett arbete i en verksamhet (dagsarbete.ts sätter kroken ur DAGSVERK)
export const tjanstKrok: { av: (s: State, p: Person) => Tjanst | undefined } = { av: () => undefined };

// det som prövas just nu för p: arbetet åt en annan (t), eller hens eget (utan t)
let prov: { p: Person; t?: Tjanst } | undefined;
export function iTjanst<T>(p: Person, t: Tjanst | undefined, f: () => T): T { const p0 = prov; prov = { p, t }; try { return f(); } finally { prov = p0; } }
export const tjanstNu = (p: Person) => prov?.p === p ? prov.t : undefined;
// den p arbetar åt, eller undefined när arbetet är hens eget
export const arbetarAt = (p: Person) => prov?.p === p ? prov.t?.ag : p.task?.at;
// den som äger det p gör
export const agareFor = (p: Person) => arbetarAt(p) ?? p.id;
// f prövad som p:s eget arbete, och som arbetet på raden åt företaget när raden är ett av dess arbeten: det största
export const mestITjanst = (s: State, p: Person, rad: string, f: () => number) => { const t = tjanstKrok.av(s, p); return Math.max(f(), t?.arbeten.includes(rad) ? iTjanst(p, t, f) : 0); };
