// ---------- marknaderna (steg 14.1.14, Ägande: Handel mellan kolonister, i fliken Människan) ----------
// En marknad är en plats och en dag när många möts och handlar. Var och en vet vad hen saknar som någon annan har över (raderna i
// BRUK), och vad hen har över som någon saknar. När det byborna tillsammans skulle vinna på att mötas är värt mer än en stund av
// var vuxens dag kallar den som vinner mest till marknad nästa dag på torget (byns mitt). Dit går man på fritiden efter vad man
// själv vinner (raden marknad i FRITID), och den som kommit fram handlar med dem som är där, efter samma regler som i samtal.
//
// Ur den långa kodkartan (steg 16.1.47):
// Rummens finhet (14.1.1) ligger i `rum.ts`, städningen i `stada.ts`, förväntan i `forvantan.ts`
import { HOUR, MIN, type Person, type State, type Task } from './typer';
import { balans } from './balans';
import { ageOf, ALDER, count, log, living } from './folk';
import { brukAv, bytenMellan, DELA, materialOver, overOf, personPart, saknarNu } from './behov';
import type { Part } from './byte';
import { grundvarde } from './varde';
import { hourOf } from './tid';
import { freeNear } from './byggnad';
import { bynsMitt } from './omrade';
import { iHelaForradet } from './lager';
import { notis } from './notiser';

export const MARKNAD = balans('marknad', {
  minst: 3, // vinsten per vuxen (i silver) som gör marknaden värd att kalla till
  oppnar: 10, timmar: 5, // när på dagen den öppnar, och så länge står den
  besok: 15, // ett besök tar så många minuter
  vikt: 0.15, // en silvers vinst är värd så mycket i fritidens val, utan tak (steg 15.1.156)
  radie: 5, // den som är så nära platsens mitt är på marknaden
  byten: 6, // så många byten hinner man med under ett besök
});
// gaster: så många väntas från varje grannby (klanens id, steg 15.2.15, marknadsgast.ts), och kom att de gett sig av
// vem: den som kallade; fram: gästerna som kommit fram, och från vilka grannbyar (steg 15.2.8)
export interface Marknad { x: number; y: number; t: number; slut: number; lust: Record<number, number>; byten: number; gaster?: Record<number, number>; kom?: 1 | number[]; vem?: number; fram?: number; fran?: number[] }
// grannbyarnas folk på marknaden (steg 15.2.15): marknadsgast.ts sätter krokarna, så att marknaden inte importerar gästerna
export const marknadKrok = {
  // vad var och en i byn (folk) vinner på gästerna som väntas, lagt till i ut, och hur många som väntas från varje grannby
  gaster: (_s: State, _folk: Person[], _ut: Map<number, number>): Record<number, number> => ({}),
  // bybon p byter med gästen g på marknaden: ett byte, eller inget
  byt: (_s: State, _p: Person, _g: Person): 'byte' | undefined => undefined,
  // marknaden m är slut (steg 15.2.8)
  slut: (_s: State, _m: Marknad) => {},
  // gästen g som part i ett byte (torgPart), så att köpvalet kan handla med hen (steg 16.3.304)
  part: (_s: State, _g: Person): Part | undefined => undefined,
};
export const marknadOppen = (s: State) => s.marknad && s.now >= s.marknad.t && s.now < s.marknad.slut ? s.marknad : undefined;
// det g har över av slaget (eller behovet) k, så att p kan få det: samma fråga som bytet (overOf, Alla saker byts efter samma regler)
export const harOver = (s: State, g: Person, p: Person, k: string) => { const r = brukAv(k), b = r.behov?.(); return b ? overOf(s, g, b, p) >= b.minst : r.ting ? !!r.over?.(s, g, k) : materialOver(s, g, k) >= 1; };
export const slagVarde = (k: string) => { const b = brukAv(k).behov?.(); return b ? Math.max(...b.slag.map(q => grundvarde(q))) : grundvarde(k); };
// vad var och en skulle vinna på att alla möttes: hälften för den som får saken, och hälften för den som har den över
export const handelslust = (s: State) => lustOchGaster(s).lust;
// gästerna från grannbyarna räknas med (steg 15.2.15): det byborna vinner på dem, och hur många som väntas
function lustOchGaster(s: State) {
  const folk = living(s).filter(p => !p.gast && ageOf(p, s.now) >= ALDER.hjalper), ut = new Map<number, number>();
  for (const p of folk) for (const k of saknarNu(s, p)) {
    const andra = folk.filter(g => g !== p && harOver(s, g, p, k));
    if (!andra.length) continue;
    const v = slagVarde(k) * (DELA.saknar - DELA.over);
    ut.set(p.id, (ut.get(p.id) ?? 0) + v / 2);
    for (const g of andra) ut.set(g.id, (ut.get(g.id) ?? 0) + v / 2 / andra.length);
  }
  const gaster = marknadKrok.gaster(s, folk, ut);
  return { lust: ut, gaster };
}
// en gång per dygn (TAKTER), på kvällen: är det värt att mötas i morgon?
export function marknadDygn(s: State) {
  if (s.marknad && s.now < s.marknad.slut) return;
  if (s.marknad) marknadKrok.slut(s, s.marknad);
  s.marknad = undefined;
  const vuxna = living(s).filter(p => !p.gast && ageOf(p, s.now) >= ALDER.vuxen), { lust: l, gaster } = lustOchGaster(s);
  const sum = [...l.values()].reduce((a, b) => a + b, 0);
  if (!vuxna.length || sum < MARKNAD.minst * vuxna.length) return; // hur många som än bor i byn (steg 15.1.156): det är vinsten per vuxen som avgör
  const vem = vuxna.reduce((a, b) => (l.get(b.id) ?? 0) > (l.get(a.id) ?? 0) ? b : a), m = bynsMitt(s);
  const t = s.now + ((MARKNAD.oppnar - hourOf(s.now) + 24) % 24 || 24) * HOUR, q = freeNear(s, m.x + 0.5, m.y + 0.5);
  s.marknad = { x: q.x, y: q.y, t, slut: t + MARKNAD.timmar * HOUR, lust: Object.fromEntries(l), byten: 0, vem: vem.id, ...Object.keys(gaster).length ? { gaster } : {} };
  count(s, 'marknad');
  const tx = `${vem.name} kallade till marknad på ${s.torg ? 'torget' : 'platsen mitt i byn'}.`;
  log(s, tx, 'world', [vem.id]); notis(s, 'marknad', tx, [vem.id], q); // (steg 15.2.7)
}
// lusten att gå dit nu (FRITID)
export const marknadVikt = (s: State, p: Person) => { const m = marknadOppen(s); return m ? (m.lust[p.id] ?? 0) * MARKNAD.vikt : 0; };
export function marknadVal(s: State, p: Person) {
  const m = marknadOppen(s);
  if (!m) return undefined;
  const a = p.id * 2.4 % 6.28, r = 1.5 + p.id % 3; // var och en har sin plats kring mitten
  return { why: 'Går till marknaden', spot: freeNear(s, m.x + Math.cos(a) * r, m.y + Math.sin(a) * r), dur: MARKNAD.besok * MIN, ref: Math.round(m.t / 1000) };
}
// byborna som handlar där, och gästerna från grannbyarna som kommit fram (steg 15.2.15)
export const paMarknaden = (s: State, m: Marknad) => [
  ...living(s).filter(q => !q.gast && q.task?.act === 'marknad' && q.task.phase === 'do' && Math.hypot(q.x - m.x, q.y - m.y) <= MARKNAD.radie),
  ...s.people.filter(q => q.gast?.sort === 'torg' && q.gast.fas === 'pratar' && q.died === undefined && q.left === undefined && Math.hypot(q.x - m.x, q.y - m.y) <= MARKNAD.radie),
];
// säljaren g på marknaden som part i ett byte: en bybo som i alla byten, en gäst med det hen bär (steg 16.3.304)
export const saljarPart = (s: State, g: Person) => g.gast ? marknadKrok.part(s, g) : personPart(s, g);
// p byter med alla som står på marknaden, med den hen vinner mest hos först i BRUK:s ordning (steg 15.1.22): när hen kommer fram och
// när besöket är slut, så att två som är där samtidigt byter vem som än kom först. Bytet gäller allt de äger, inte bara det inom
// räckhåll (som köpet hos grannen). Antalet byten under besöket räknas på uppgiften (prog)
export function marknadByt(s: State, p: Person, t?: Task) {
  const m = marknadOppen(s);
  if (!m) return;
  let kvar = MARKNAD.byten - (t?.prog ?? 0);
  iHelaForradet(() => {
    for (const g of paMarknaden(s, m)) {
      if (g === p) continue;
      // ett byte är ett byte för båda (steg 15.1.191): det räknas också på motpartens besök
      while (kvar > 0 && (g.gast ? marknadKrok.byt(s, p, g) : bytenMellan(s, p, g)) === 'byte') { kvar--; m.byten++; count(s, 'marknadByte'); if (g.task) g.task.prog = (g.task.prog ?? 0) + 1; }
    }
  });
  if (t) t.prog = MARKNAD.byten - kvar;
}
// besöket är slut (KLAR i steg.ts): de sista bytena, och ärendet är gjort
export function marknadKlar(s: State, p: Person, t?: Task) {
  const m = marknadOppen(s);
  if (!m) return;
  marknadByt(s, p, t);
  // lusten minskar med det som byttes (steg 15.1.191): den som inte fått byta har kvar sin lust och kan komma tillbaka medan marknaden står
  m.lust[p.id] = Math.max(0, (m.lust[p.id] ?? 0) * (1 - (t?.prog ?? 0) / MARKNAD.byten));
  if (t?.prog) count(s, 'marknadBesok');
}
