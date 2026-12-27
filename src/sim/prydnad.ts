import { GRANNAR4, Person, State, Task } from './typer';
import { iFraga } from './fraga';
import { tingNas } from './lager';
import { balans } from './balans';
import { type Bit, type Hus, MATERIAL, bitAt, bitsOf, housesOf, husById, inneIHus, roomAt, touch, type Rum } from './byggnad';
import { tingOf, ingenHar, type Ting } from './agande';
import { count, forstaGang, log } from './folk';
import { finBrist } from './forvantan';
import { farBygga } from './stationer';
import { kvOf } from './kvalitet';

import { prydKrok } from './forradsmal';

// ---------- prydnaderna på huset (steg 16.3.20, Byggsystemet: Väggarna; Pynt och smycken) ----------
// En snidad sak (snideriet, steg 16.3.19) sätts upp på PRYDNAD.min minuter: dörrposterna i en ytterdörr och gavelhuvudet på
// gaveln, där rummets brist på finhet är störst. Prydnaden sitter på biten (b.pryd) och räknas som pynt i rummet innanför
// (finhetDelar, rum.ts); den försvinner med väggen. Sorterna är rader i PRYDNADER
export const PRYDNAD = balans('prydnad', { min: 2 });
// rutan är mark: ingen bit där, eller en väg eller brygga (MATERIAL.vag, steg 16.3.31)
const arMark = (s: State, x: number, y: number) => { const u = bitAt(s, x, y); return !u || !!MATERIAL[u.m]?.vag; };
// sidorna av en bit i husets yttervägg: rutan innanför (i huset) och rutan utanför (marken), eller undefined
function ytterSidor(s: State, h: Hus, b: Bit) {
  for (const [dx, dy] of GRANNAR4) {
    const ix = b.x + dx, iy = b.y + dy, ux = b.x - dx, uy = b.y - dy;
    if (inneIHus(h, ix, iy) && !inneIHus(h, ux, uy) && arMark(s, ux, uy)) return { inne: { x: ix, y: iy }, ute: { x: ux, y: uy } };
  }
  return undefined;
}
// rummet innanför och rutan utanför en bit med prydnad (målningen, steg 16.3.21)
export function prydSidor(s: State, b: Bit) { const h = husById(s, b.hus), sid = h && ytterSidor(s, h, b), r = sid && roomAt(s, sid.inne.x, sid.inne.y); return r ? { r, ute: sid!.ute } : undefined; }
const husBitar = (s: State, h: Hus) => bitsOf(s).filter(b => b.hus === h.id);
export interface PrydnadDef { namn: string; sak: string; platser: (s: State, h: Hus) => Bit[] }
export const PRYDNADER: Record<string, PrydnadDef> = {
  // dörrposterna: varje öppning i huset som har marken utanför huset på ena sidan
  dorrpost: { namn: 'Snidade dörrposter', sak: 'dorrposter', platser: (s, h) => husBitar(s, h).filter(b => b.k === 'oppning' && !!ytterSidor(s, h, b)) },
  // gavelhuvudet: den yttervägg (inte ett hörn) som ligger längst från husets första ytterdörr
  gavel: { namn: 'Gavelprydnad', sak: 'gavelhuvud', platser: (s, h) => {
    const bs = husBitar(s, h), dorr = bs.filter(b => b.k === 'oppning' && !!ytterSidor(s, h, b)).sort((a, b) => a.id - b.id)[0];
    const v = bs.filter(b => b.k === 'vagg' && b.b >= 1 && !!ytterSidor(s, h, b));
    if (!dorr || !v.length) return [];
    const d = (b: Bit) => Math.hypot(b.x - dorr.x, b.y - dorr.y);
    return [v.reduce((a, b) => d(b) > d(a) || d(b) === d(a) && b.id < a.id ? b : a)];
  } },
};
export interface PrydPlats { k: string; b: Bit; hus: number; r: Rum; brist: number; spot: { x: number; y: number } }
// platserna utan prydnad i färdiga hus, med rummet innanför och brist = rummets brist på finhet, när den är över 0
export function prydPlatser(s: State): readonly PrydPlats[] { return iFraga(s, 'prydPlatser', () => prydPlatserNu(s)); }
function prydPlatserNu(s: State): PrydPlats[] {
  const ut: PrydPlats[] = [];
  for (const h of housesOf(s)) {
    if (!h.klar) continue;
    for (const k in PRYDNADER) for (const b of PRYDNADER[k].platser(s, h)) {
      if (b.pryd) continue;
      const sid = ytterSidor(s, h, b), r = sid && roomAt(s, sid.inne.x, sid.inne.y);
      const brist = r ? finBrist(s, r) : 0;
      if (r && brist > 0) ut.push({ k, b, hus: h.id, r, brist, spot: { x: sid!.ute.x + 0.5, y: sid!.ute.y + 0.5 } });
    }
  }
  return ut;
}
// den bästa lediga saken av sorten k i byn (inte i någons hand, inte påbörjad)
const ledigPrydnad = (s: State, k: string): Ting | undefined => tingOf(s).filter(t => t.k === PRYDNADER[k].sak && ingenHar(t) && !t.halv && tingNas(s, t)).sort((a, b) => kvOf(b) - kvOf(a) || a.id - b.id)[0];
// platsen med störst brist bland husen där p får bygga (med egna bara hus med en ägare), där en ledig sak av sorten finns
export function prydPlats(s: State, p?: Person, egna = false) {
  let bast: PrydPlats | undefined;
  for (const m of prydPlatser(s)) {
    const h = husById(s, m.hus);
    if (!farBygga(s, h, p) || egna && h?.ag === undefined || !ledigPrydnad(s, m.k)) continue;
    if (m.brist > (bast?.brist ?? 0)) bast = m;
  }
  return bast;
}
// klart: är platsen kvar utan prydnad tas den bästa lediga saken av sorten, och biten får sorten och kvaliteten
export function prydaKlar(s: State, p: Person, tk: Task) {
  const m = prydPlatser(s).find(q => q.b.id === tk.ref);
  const t = m && ledigPrydnad(s, m.k);
  if (!m || !t) return;
  m.b.pryd = { k: m.k, q: kvOf(t) };
  s.ting = tingOf(s).filter(q => q !== t);
  touch(s); count(s, 'prydnad_' + m.k);
  if (forstaGang(s, 'prydnad_' + m.k)) log(s, `${p.name} satte upp ${m.k === 'gavel' ? 'ett snidat gavelhuvud på gaveln' : 'snidade dörrposter vid dörren'}. Rummet innanför blir finare.`, 'world', [p.id]);
}
// hur många platser av sorten k som vill ha en prydnad (REDSKAPMAL i forradsmal.ts genom prydKrok)
export const prydVill = (s: State, k: string) => prydPlatser(s).filter(m => m.k === k).length;
prydKrok.vill = prydVill;
