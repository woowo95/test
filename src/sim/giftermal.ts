// ---------- giftermål med grannarna (steg 11.3.6, Flera samhällen: Hur byarna påverkar varandra) ----------
// Den som inte finner någon i byn att bli ett par med (en vuxen utan partner, och ingen i byn av det andra könet utan partner,
// i en ålder man kan flirta med och som inte är släkt) kan gifta sig med någon i en vänlig grannby: en chans per dygn (GIFT.chans),
// med grannbyarna som är vänliga mot byn (relationen minst GIFT.minRel), oftare den som ligger nära (narhet). En av de två
// flyttar, den som har minst som håller kvar (HALLER: eget hus, barn, släkt och vänner) och vars nya by har plats för paret (steg
// 16.3.665): bybon lämnar byn med sina små barn och läggs till grannbyns folk, eller den nya kommer till byn med sina små barn och
// blir hens partner, och grannbyn har lika många färre. Varje giftermål är ett släktband mellan byarna (byrel.ts), som
// höjer grundläget för relationen.
//
// Ur den långa kodkartan (steg 16.1.47):
// Giftermål med grannarna (steg 11.3.6, raden 'giftermålen' i TAKTER, en gång i timmen): `utanNagon(s)` är de vuxna utan
// partner som inte finner någon i byn (av det andra könet, utan partner, i flirtålder och inte släkt); de kan med
// chansen `GIFT.chans` per dygn gifta sig in i en grannby i `giftBar(s)` (relationen minst `GIFT.minRel`, vald efter
// `narhet`). `giftermal(s, p, k)`: den andra parten dras ur
// radens tal (`drarPart`), `vilja` räknar hur gärna var och en flyttar, och bybon flyttar dit med sina barn (`leave`, radens folk
// ökar) eller den nya kommer till byn som hens partner (`newPerson`, `pair`; radens folk minskar). Slumpföljden `gift`. Balanstalen i blocket
// `GIFT`. Scenarierna `giftermal` och `giftflytt`.
import { balans } from './balans';
import { nyttSlaktband } from './byrel';
import { ALDER, ageOf, count, isKin, isParent, living, log, newPerson, startSkills } from './folk';
import { BAND, LAMNA, medBarn } from './flyttskal';
import { platsHos } from './byggnader';
import { narhet } from './klaner';
import { bynsGrannar, type Grannby } from './grannbyar';
import { minnsHembyn } from './ort';
import { flyttLast, leave } from './liv';
import { notis } from './notiser';
import { kronikaBer } from './historik';
import { startSmak } from './rykten';
import { chance, pickViktat, rnd } from './slump';
import { barkraft } from './rad';
import { BYSORTER, type VarldRad } from './radtal';
import { VACKTRESTER } from './vacktrester';
import { varldMark } from './varlden';
import { pair } from './varld';
import { DAY, hemRad, Person, State } from './typer';

export const GIFT = balans('gift', {
  chans: 0.15, // chansen per dygn (ett år i spelet) att den som inte finner någon i byn gifter sig med någon i en grannby
  minRel: 15, // grannbyn är vänlig mot byn (relationen minst så mycket)
  alder: 6, // den andra är högst så många år yngre eller äldre
  slakt: 0.8, // faktorn för varje nära släkting i byn (föräldrar och syskon); de andra banden väger som när någon lämnar byn (LAMNA)
  utanPlats: 0.5, // faktorn för den som skulle flytta till en by utan plats för paret
  // den andra parten är ingen person än, så det hen har i sin by dras ur radens tal
  barn: 0.05, // chansen för varje år i barnafödande ålder att hen har fått ett barn
  slaktMax: 5, slaktHar: 0.2, // så många nära släktingar som mest, och chansen att var och en av dem finns och bor i byn
  vanMax: 20, van: 0.25, // så många hen känner väl som mest, och chansen att var och en av dem är en vän
});

// den andra parten i ett giftermål: åldern, barnens åldrar och hur många hen har av varje band till sin by
type Haller = 'hus' | 'barn' | 'slakt' | 'van';
interface Part { alder: number; barn: number[]; band: Record<Haller, number> }
const antalAv = (s: State, n: number, chans: number) => { let k = 0; for (let i = 0; i < n; i++) if (rnd(s, 'gift') < chans) k++; return k; };
// det som håller kvar var och en i sin by. Ett nytt band är en rad: faktorn för vart och ett, hur många bybon har och hur många den
// andra har enligt sin rad i världen (folk = de andra i byn)
const HALLER: Record<Haller, { faktor: () => number; har: (s: State, p: Person, folk: Person[]) => number; dra: (s: State, r: VarldRad, folk: number, barn: number) => number }> = {
  hus: { faktor: () => LAMNA.hus, har: BAND.hus, dra: (s, r) => antalAv(s, 1, (r.hus ?? 0) / VACKTRESTER.husVarde / r.tal.folk) }, // så stor del av folket som äger ett hus
  barn: { faktor: () => LAMNA.barn, har: BAND.barn, dra: (_s, _r, _folk, barn) => barn },
  slakt: { faktor: () => GIFT.slakt, har: (_s, p, folk) => folk.filter(q => q !== p && isKin(p, q) && !isParent(p, q)).length, dra: (s, _r, folk) => antalAv(s, Math.min(GIFT.slaktMax, folk), GIFT.slaktHar) },
  van: { faktor: () => LAMNA.van, har: BAND.van, dra: (s, _r, folk) => antalAv(s, Math.min(GIFT.vanMax, folk), GIFT.van) },
};
const BANDEN = Object.keys(HALLER) as Haller[];
function drarPart(s: State, r: VarldRad, alder: number): Part {
  const barn: number[] = [];
  // barnen: ett år i taget sedan hen blev vuxen nog, i en by där det finns barn, och aldrig fler än radens folk räcker till (en blir kvar)
  if (BYSORTER[r.sort].barn) for (let a = ALDER.gravFran; a < Math.min(alder, ALDER.gravTill) && barn.length < r.tal.folk - 2; a++) if (rnd(s, 'gift') < GIFT.barn) barn.push(alder - a);
  const band = {} as Record<Haller, number>;
  for (const b of BANDEN) band[b] = HALLER[b].dra(s, r, r.tal.folk - 1, barn.length);
  return { alder, barn, band };
}
// hur gärna någon lämnar sin by för den andras: mindre för varje band, och mindre om det inte finns plats för paret där
const vilja = (har: (b: Haller) => number, plats: boolean) => BANDEN.reduce((v, b) => v * HALLER[b].faktor() ** har(b), plats ? 1 : GIFT.utanPlats);
const smaBarn = (s: State, p: Person) => living(s).filter(c => isParent(p, c) && ageOf(c, s.now) < ALDER.vuxen);
// flyttar bybon p till raden r, eller kommer den andra hit? Den som har minst som håller kvar flyttar; håller lika mycket kvar dem båda
// är det lika troligt att det blir den ena som den andra
export function bybonFlyttar(s: State, p: Person, r: VarldRad, q: Part) {
  const folk = living(s), hit = q.barn.filter(a => a < ALDER.vuxen && a >= ALDER.smabarn).length + 1; // ett litet barn sover hos sin förälder (egenSovplats)
  const vp = vilja(b => HALLER[b].har(s, p, folk), r.tal.folk + 1 + smaBarn(s, p).length <= barkraft(varldMark(s), r));
  const vq = vilja(b => q.band[b], platsHos(s, p, hit));
  return vp === vq ? rnd(s, 'gift') < 0.5 : vp > vq;
}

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

// p gifter sig med någon i grannbyn k. ut = vem som flyttar är redan bestämt (i scenarierna), och då har den andra inga barn
export function giftermal(s: State, p: Person, k: Grannby, ut?: boolean) {
  const vl = s.varld!, r = vl.rader!.find(x => x.nr === k.rad)!;
  const sex = p.sex === 'm' ? 'k' : 'm', alder = Math.max(ALDER.flirtFran, ageOf(p, s.now) + (rnd(s, 'gift') * 2 - 1) * GIFT.alder);
  const part = ut === undefined ? drarPart(s, r, alder) : undefined;
  const egen = hemRad(s);
  if (egen !== undefined) nyttSlaktband(vl, egen, r.nr);
  count(s, 'giftermal');
  if (part ? bybonFlyttar(s, p, r, part) : ut) { // bybon flyttar dit, med sina barn
    const med = [p, ...smaBarn(s, p)], barn = medBarn(med.length - 1);
    const bar = leave(s, ...med);
    r.tal.folk += med.length;
    flyttLast(r, bar); // det de bär följer med (steg 15.1.192)
    const text = `${p.name} gifte sig med någon i ${k.namn} och flyttade dit${barn}.`;
    log(s, text, 'move', med.map(q => q.id)); notis(s, 'utflytt', text, med.map(q => q.id)); kronikaBer(s, 'k_giftUt', p.id, { namn: p.name, by: k.namn, barn });
    count(s, 'giftUt', med.length);
    return undefined;
  }
  // den andra kommer hit, med sina barn som inte är vuxna (steg 16.3.665)
  const kommer = (kon: 'm' | 'k', ar: number, mor?: Person, far?: Person) => {
    const n = newPerson(s, kon, s.now - ar * DAY, mor, far);
    startSkills(s, n, ar); startSmak(s, n);
    n.fran = k.id; minnsHembyn(s, n, k.rad);
    s.people.push(n);
    r.tal.folk -= 1;
    return n;
  };
  const q = kommer(sex, alder);
  const med = (part?.barn ?? []).filter(a => a < ALDER.vuxen).map(a => kommer(rnd(s, 'gift') < 0.5 ? 'm' : 'k', a, sex === 'k' ? q : undefined, sex === 'm' ? q : undefined));
  pair(s, p, q, true);
  const barn = medBarn(med.length), text = `${q.name} från ${k.namn} gifte sig med ${p.name} och flyttade till byn${barn}.`;
  log(s, text, 'move', [p.id, q.id, ...med.map(c => c.id)]); kronikaBer(s, 'k_giftIn', p.id, { ny: q.name, by: k.namn, namn: p.name, barn });
  count(s, 'giftIn', 1 + med.length);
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
