// Gästernas relationer (steg 4.5.7.11, "Handlaren och relationen" i designdokumentet): handlaren har en relation till varje
// bybo hen handlat med, sparad hos hen i grannklanen (KlanPerson.rel), så att den finns kvar när hen kommer igen. Hur gärna
// hen går med på ett bud räknas med samma delar som vänskapen i ett samtal (samtal.ts): kemin mellan dem, hur lika de är,
// värmen hos båda och hur charmig och vacker bybon är, och dessutom det de varit med om: bytena gör relationen lite bättre, och
// den som märkt att den andra lurat hen minns det. Ett bud som är alldeles för dåligt irriterar handlaren mot bybon, så att
// nästa bud blir svårare. Irritationen varar besöket, och en liten del finns kvar när samma handlare kommer igen. Kemin och
// handlarens egenskaper räknas ur byns frö och gästens nyckel (som livet i gastliv.ts), så att ingen slump dras.
// Bybons relationsflik visar handlarna under "Utanför byn", och handlarens sida visar byborna (ui/flikar/person.ts)
//
// Ur den långa kodkartan (steg 16.1.47):
// `gillar` räknar som vänskapen i ett samtal (kemi, likhet, värme, charm; handlarens egna egenskaper) plus relationen
// minus irritationen, och `kravRel` gör handlarens krav i `svar` (handel.ts) lägre eller högre. `nejTill` irriterar vid
// ett alldeles för dåligt bud, `affarMed` och `luradMed` ändrar relationen (lurad via `vidLura` med `markt`),
// `glomIrritation` när hen går hem. `gastRelationer` ger en bybos gäster (ui/flikar/person.ts: Utanför byn, och
// handlaren i listan märkt gäst; handlarens sida visar byborna under I byn). Balanstalen `GASTREL`. Scenariot
// `handlarrel`.
import { hp } from './gast';
import type { Person, Stat, State } from './typer';
import { balans } from './balans';
import { byId, count, isKin, REL, relKey, stat } from './folk';
import { SAMTAL } from './samtal';
import { clamp, hash3 } from './slump';
import { gastNyckel } from './gastliv';
import { Klan, KlanPerson, klanById, klanerOf, klanHemma } from './klaner';
import type { Handlare } from './handel';

export const GASTREL = balans('gastrel', {
  ut: 0.5, // hur mycket samtalsdelarna (kemi, likhet, värme, charm; ungefär −1 till 1,5) väger i hur mycket handlaren gillar bybon ...
  krav: 0.1, // ... och handlaren kräver upp till så här stor del mindre (eller mer) för det hen ger, när hen gillar bybon helt (eller inte alls)
  illa: 0.7, // ett bud som är värt mindre än så här stor del av det handlaren kräver är alldeles för dåligt (det första budet är
  // HANDEL.forstaBud av det hen ger, så det irriterar bara den som inte gillar bybon och kräver mer) ...
  irr: 0.2, // ... och irriterar hen så här mycket (irritationen dras av från hur mycket hen gillar bybon, högst 1)
  kvar: 0.25, // så stor del av irritationen finns kvar när handlaren går hem
  byteOp: 2, // ett byte gör relationen så här mycket bättre (−100 till 100, som mellan två bybor)
  luradOp: 25, // den som märkt att den andra lurat hen tycker så här mycket sämre om hen
});

// en relation mellan en gäst och en bybo: chem = kemin (−1 till 1), op = vad de tycker om varandra (−100 till 100), irr =
// handlarens irritation mot bybon (0 till 1), n = så många affärer de gjort, lurad = gånger bybon märkt att handlaren lurat hen,
// lurat = gånger handlaren märkt att bybon lurat hen
export interface GastRel { chem: number; op: number; irr: number; n: number; lurad?: number; lurat?: number }

const tal = (s: State, nyckel: number, n: number) => hash3(s.seed, nyckel, n, 0x6c8e9cf5, 23);
const LIKHET: Stat[] = ['nyfikenhet', 'flit', 'empati', 'mod'];

// personen i grannklanen som är handlaren (där relationerna sparas)
export const handlarPerson = (s: State, h: Handlare): KlanPerson | undefined => klanById(s, hp(s, h).gast!.klan)?.personer.find(q => q.roll === 'handlare' && q.namn === hp(s, h).name);
export const handlarNyckel = (s: State, h: Handlare) => gastNyckel(hp(s, h).gast!.klan, hp(s, h).name);

// relationen mellan handlaren och bybon p (skapas första gången, med kemin ur fröet)
export function gastRel(s: State, h: Handlare, p: Person): GastRel | undefined {
  const kp = handlarPerson(s, h);
  if (!kp) return undefined;
  const r = (kp.rel ??= {})[p.id];
  if (r) return r;
  const nyckel = handlarNyckel(s, h), g = (tal(s, nyckel, 1000 + p.id) + tal(s, nyckel, 2000 + p.id) + tal(s, nyckel, 3000 + p.id) - 1.5) * 1.2;
  return kp.rel[p.id] = { chem: clamp(g, -1, 1), op: 0, irr: 0, n: 0 };
}
// hur mycket handlaren gillar bybon, −1 till 1: samtalsdelarna (som vänskapen i ett samtal), relationen och irritationen
export function gillar(s: State, h: Handlare, p: Person) {
  const r = gastRel(s, h, p);
  if (!r) return 0;
  const now = s.now, g = hp(s, h); // handlarens egna egenskaper, de som står i personrutan (steg 12.1.83)
  let d = 0;
  for (const k of LIKHET) d += Math.abs(g.pot[k] - p.pot[k]);
  const likhet = 1 - d / 40, charm = (stat(p, 'karisma', now) + stat(p, 'skonhet', now)) / 2;
  const ut = r.chem * SAMTAL.utKemi + likhet * SAMTAL.utLikhet + (stat(g, 'empati', now) + stat(p, 'empati', now)) / SAMTAL.utEmpati - SAMTAL.utAvdrag + (charm - 8) / SAMTAL.charmDiv;
  return clamp(ut * GASTREL.ut + r.op / 100 - r.irr, -1, 1);
}
// det handlaren kräver gånger det här: mindre för den hen gillar, mer för den hen inte gillar
export const kravRel = (s: State, h: Handlare, p: Person | undefined) => p ? 1 - GASTREL.krav * gillar(s, h, p) : 1;
// det mesta handlaren kräver (av den hen inte gillar alls), och så långt höjer kunden sitt bud
export const kravMax = () => 1 + GASTREL.krav;
// handlaren sa nej: var budet alldeles för dåligt (del = budets värde delat med det hen kräver) blir hen irriterad på bybon
export function nejTill(s: State, h: Handlare, p: Person, del: number) {
  const r = gastRel(s, h, p);
  if (!r || del >= GASTREL.illa) return;
  r.irr = Math.min(1, r.irr + GASTREL.irr);
  count(s, 'handlarIrriterad');
}
// de gjorde en affär
export function affarMed(s: State, h: Handlare, p: Person) {
  const r = gastRel(s, h, p);
  if (!r) return;
  r.n++; r.op = clamp(r.op + GASTREL.byteOp, -100, 100);
}
// den ena märkte att den andra lurat hen (handlaren = handlaren märkte det)
export function luradMed(s: State, h: Handlare, p: Person, handlaren: boolean) {
  const r = gastRel(s, h, p);
  if (!r) return;
  if (handlaren) r.lurat = (r.lurat ?? 0) + 1; else r.lurad = (r.lurad ?? 0) + 1;
  r.op = clamp(r.op - GASTREL.luradOp, -100, 100);
}
// handlaren går hem: det mesta av irritationen går över
export function glomIrritation(s: State, h: Handlare) {
  const rel = handlarPerson(s, h)?.rel;
  if (rel) for (const r of Object.values(rel)) r.irr = r.irr * GASTREL.kvar < 0.01 ? 0 : r.irr * GASTREL.kvar;
}
// de som flyttar ut tillsammans och grundar en egen by (utbrytning, grannbyar.ts) tar med sig det de och de som bor kvar tycker
// om varandra (steg 16.3.268)
export function relMed(s: State, p: Person): KlanPerson['rel'] {
  const ut: Record<number, GastRel> = {};
  for (const q of s.people) { const r = q !== p && q.died === undefined && q.left === undefined && s.rels[relKey(p.id, q.id)]; if (r) ut[q.id] = { chem: r.chem, op: r.op, irr: 0, n: 0 }; } // n: affärer
  return Object.keys(ut).length ? ut : undefined;
}
// hur mycket p tycker om släkten och de nära vännerna i grannbyn (steg 16.3.268, summan av relationerna): dem hen känner bland
// byns namngivna personer (sparade före steget: relationen i byn), och släkten i byn hen själv kom ifrån, som inte har några namn
export function slaktRel(s: State, p: Person, k: Klan) {
  let v = p.fran === k.id ? REL.slakt : 0;
  for (const kp of klanHemma(s, k)) {
    const q = byId(s, kp.id), slakt = !!q && isKin(p, q);
    const op = kp.rel?.[p.id]?.op ?? (q && s.rels[relKey(p.id, q.id)]?.op) ?? (slakt ? REL.slakt : 0);
    if (slakt || op > REL.naraVan) v += op;
  }
  return Math.max(0, v);
}
// alla gästrelationer en bybo har (bybons relationsflik): personen i grannklanen, klanens namn och relationen
export function gastRelationer(s: State, p: Person) {
  return klanerOf(s).flatMap(k => k.personer.flatMap(q => q.rel?.[p.id] ? [{ q, klan: k.namn, r: q.rel[p.id] }] : []));
}
