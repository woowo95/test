import { tal } from './ord';
// ---------- giftermål med grannarna (steg 11.3.6, Flera samhällen: Hur byarna påverkar varandra) ----------
// Den som inte finner någon i byn att bli ett par med (en vuxen utan partner, och ingen i byn av det andra könet utan partner,
// i en ålder man kan flirta med och som inte är släkt) kan gifta sig med någon i en vänlig grannby: en chans per dygn (GIFT.chans),
// med grannbyarna som är vänliga mot byn (relationen minst GIFT.minRel), oftare den som ligger nära (narhet). En av de två
// flyttar (GIFT.ut att bybon flyttar dit): bybon lämnar byn med sina barn och läggs till grannbyns folk, eller den nya kommer
// till byn och blir hens partner, och grannbyn har en färre. Varje giftermål är ett släktband mellan byarna (byrel.ts), som
// höjer grundläget för relationen.
//
// Ur den långa kodkartan (steg 16.1.47):
// Giftermål med grannarna (steg 11.3.6, raden 'giftermålen' i TAKTER, en gång i timmen): `utanNagon(s)` är de vuxna utan
// partner som inte finner någon i byn (av det andra könet, utan partner, i flirtålder och inte släkt); de kan med
// chansen `GIFT.chans` per dygn gifta sig in i en grannby i `giftBar(s)` (relationen minst `GIFT.minRel`, vald efter
// `narhet`). `giftermal(s, p, k, ut)`: bybon flyttar dit med sina barn (`leave`, radens folk ökar) eller den nya kommer
// till byn som hens partner (`newPerson`, `pair`; radens folk minskar). Slumpföljden `gift`. Balanstalen i blocket
// `GIFT`. Scenariot `giftermal`.
import { balans } from './balans';
import { nyttSlaktband } from './byrel';
import { ALDER, ageOf, count, isKin, isParent, living, log, newPerson, startSkills } from './folk';
import { narhet } from './klaner';
import { bynsGrannar, type Grannby } from './grannbyar';
import { minnsHembyn } from './ort';
import { flyttLast, leave } from './liv';
import { notis } from './notiser';
import { kronikaBer } from './historik';
import { startSmak } from './rykten';
import { chance, pickViktat, rnd } from './slump';
import { pair } from './varld';
import { DAY, hemRad, Person, State } from './typer';

export const GIFT = balans('gift', {
  chans: 0.15, // chansen per dygn (ett år i spelet) att den som inte finner någon i byn gifter sig med någon i en grannby
  minRel: 15, // grannbyn är vänlig mot byn (relationen minst så mycket)
  ut: 0.5, // chansen att bybon flyttar dit; annars kommer den nya hit
  alder: 6, // den nya är högst så många år yngre eller äldre
});

const vuxen = (s: State, p: Person) => ageOf(p, s.now) >= ALDER.flirtFran;
// kan p bli ett par med någon i byn?
function harNagon(s: State, p: Person, folk: Person[]) {
  const a = ageOf(p, s.now);
  return folk.some(q => q !== p && q.sex !== p.sex && q.partner === undefined && vuxen(s, q) && !isKin(p, q) && Math.abs(ageOf(q, s.now) - a) < ALDER.flirtSkillnad);
}
// de som inte finner någon i byn
export const utanNagon = (s: State) => { const folk = living(s); return folk.filter(p => p.partner === undefined && vuxen(s, p) && !p.gast && !harNagon(s, p, folk)); };
// grannbyarna man kan gifta sig in i: vänliga, med folk, och med en rad i världen. Huvudbyns folk finns som personer, och ingen av dem
// gifter sig med någon i en väckt by utan att ha rest dit
export const giftBar = (s: State) => bynsGrannar(s).filter(k => k.rad !== s.varld?.huvud && k.inst >= GIFT.minRel && k.rad !== undefined && (s.varld?.rader?.find(r => r.nr === k.rad)?.tal.folk ?? 0) >= 2);

// p gifter sig med någon i grannbyn k
export function giftermal(s: State, p: Person, k: Grannby, ut = rnd(s, 'gift') < GIFT.ut) {
  const vl = s.varld!, r = vl.rader!.find(x => x.nr === k.rad)!;
  const sex = p.sex === 'm' ? 'k' : 'm', alder = Math.max(ALDER.flirtFran, ageOf(p, s.now) + (rnd(s, 'gift') * 2 - 1) * GIFT.alder);
  const egen = hemRad(s);
  if (egen !== undefined) nyttSlaktband(vl, egen, r.nr);
  count(s, 'giftermal');
  if (ut) { // bybon flyttar dit, med sina barn
    const med = [p, ...living(s).filter(c => isParent(p, c) && ageOf(c, s.now) < ALDER.vuxen)];
    const bar = leave(s, ...med);
    r.tal.folk += med.length;
    flyttLast(r, bar); // det de bär följer med (steg 15.1.192)
    const text = `${p.name} gifte sig med någon i ${k.namn} och flyttade dit${med.length > 1 ? ` med ${med.length === 2 ? 'ett barn' : `${tal(med.length - 1)} barn`}` : ''}.`;
    log(s, text, 'move', med.map(q => q.id)); notis(s, 'utflytt', text, med.map(q => q.id)); kronikaBer(s, 'k_giftUt', p.id, { namn: p.name, by: k.namn, barn: med.length > 1 ? ` med ${med.length === 2 ? 'ett barn' : `${tal(med.length - 1)} barn`}` : '' });
    count(s, 'giftUt', med.length);
    return undefined;
  }
  const q = newPerson(s, sex, s.now - alder * DAY);
  startSkills(s, q, alder); startSmak(s, q);
  q.fran = k.id; minnsHembyn(s, q, k.rad);
  s.people.push(q);
  r.tal.folk -= 1;
  pair(s, p, q, true);
  const text = `${q.name} från ${k.namn} gifte sig med ${p.name} och flyttade till byn.`;
  log(s, text, 'move', [p.id, q.id]); kronikaBer(s, 'k_giftIn', p.id, { ny: q.name, by: k.namn, namn: p.name });
  count(s, 'giftIn');
  return q;
}

// en gång i timmen (TAKTER i steg.ts): var och en som inte finner någon i byn kan gifta sig med någon i en vänlig grannby
export function giftSteg(s: State, dtSec: number) {
  if (!s.varld) return;
  const kan = giftBar(s);
  if (!kan.length) return;
  for (const p of utanNagon(s)) {
    if (!chance(s, GIFT.chans / 86400, dtSec, 'gift')) continue;
    const k = pickViktat(s, kan, kan.map(narhet), 'gift');
    giftermal(s, p, k);
  }
}
