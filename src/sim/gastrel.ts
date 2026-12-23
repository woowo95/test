// Gästernas relationer (steg 4.5.7.11 och 16.3.339, "Relationer med folk utanför byn" och "Handlaren och relationen" i
// designdokumentet): en gäst har samma relation till en bybo som två bybor har (Rel i s.rels), så att samtalen och affärerna
// ändrar samma tal. När gästen går hem sparas den hos hen i grannklanen (KlanPerson.rels, gastHem i gast.ts). Handlaren har
// dessutom sin irritation, antalet affärer och luringarna (GastRel i KlanPerson.rel). Hur gärna hen går med på ett bud räknas
// med samma delar som vänskapen i ett samtal (samtal.ts): kemin mellan dem, hur lika de är, värmen hos båda och hur charmig
// och vacker bybon är, och dessutom det de varit med om: bytena gör relationen lite bättre, och den som märkt att den andra
// lurat hen minns det. Ett bud som är alldeles för dåligt irriterar handlaren mot bybon, så att nästa bud blir svårare.
// Irritationen varar besöket, och en liten del finns kvar när samma handlare kommer igen. Kemin i en relation som börjar i en
// affär räknas ur byns frö och gästens nyckel (som livet i gastliv.ts), så att ingen slump dras.
// Bybons relationsflik visar gästerna under "Utanför byn", och handlarens sida visar byborna (ui/flikar/person.ts)
//
// Ur den långa kodkartan (steg 16.1.47):
// `gillar` räknar som vänskapen i ett samtal (kemi, likhet, värme, charm; handlarens egna egenskaper) plus relationen
// minus irritationen, och `kravRel` gör handlarens krav i `svar` (handel.ts) lägre eller högre. `nejTill` irriterar vid
// ett alldeles för dåligt bud, `affarMed` och `luradMed` ändrar relationen (lurad via `vidLura` med `markt`),
// `glomIrritation` när hen går hem. `gastRelationer` ger en bybos gäster (ui/flikar/person.ts: Utanför byn, och
// de som är i byn i listan märkta gäst; handlarens sida visar byborna under I byn). Balanstalen `GASTREL`. Scenarierna
// `handlarrel` och `gastminne`.
import { gasterNu, hemPerson, hp } from './gast';
import type { Person, Rel, State } from './typer';
import { balans } from './balans';
import { count, relKey, relKopia, stat, byId, isKin, REL } from './folk';
import { SAMTAL, vanCharm } from './samtal';
import { likhetNu } from './relationer';
import { clamp, hash3 } from './slump';
import { gastNyckel } from './gastliv';
import { Klan, KlanPerson, klanById, klanerOf, kandaHemma } from './klaner';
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

// det en handlare har med en bybo utöver relationen: irr = handlarens irritation mot bybon (0 till 1), n = så många affärer de
// gjort, lurad = gånger bybon märkt att handlaren lurat hen, lurat = gånger handlaren märkt att bybon lurat hen
export interface GastRel { irr: number; n: number; lurad?: number; lurat?: number }

const tal = (s: State, nyckel: number, n: number) => hash3(s.seed, nyckel, n, 0x6c8e9cf5, 23);

// personen i grannklanen som är handlaren (där affärerna sparas)
export const handlarPerson = (s: State, h: Handlare): KlanPerson | undefined => hemPerson(s, hp(s, h));
export const handlarNyckel = (s: State, h: Handlare) => gastNyckel(hp(s, h).gast!.klan, hp(s, h).name);

// relationen mellan handlaren och bybon p, samma som i samtalen (skapas första gången, med kemin ur fröet)
export function gastRel(s: State, h: Handlare, p: Person): Rel {
  const nyckel = handlarNyckel(s, h);
  return s.rels[relKey(h.id, p.id)] ??= { chem: clamp((tal(s, nyckel, 1000 + p.id) + tal(s, nyckel, 2000 + p.id) + tal(s, nyckel, 3000 + p.id) - 1.5) * 1.2, -1, 1), op: 0, rom: 0, talks: 0, flags: 0 };
}
// irritationen, affärerna och luringarna mellan handlaren och bybon p
export function affarRel(s: State, h: Handlare, p: Person): GastRel | undefined {
  const kp = handlarPerson(s, h);
  return kp && ((kp.rel ??= {})[p.id] ??= { irr: 0, n: 0 });
}
// hur mycket handlaren gillar bybon, −1 till 1: samtalsdelarna (som vänskapen i ett samtal), relationen och irritationen
export function gillar(s: State, h: Handlare, p: Person) {
  const r = gastRel(s, h, p);
  const now = s.now, g = hp(s, h); // handlarens egna egenskaper, de som står i personrutan (steg 12.1.83)
  const ut = r.chem * SAMTAL.utKemi + likhetNu(s, g, p) * SAMTAL.utLikhet + (stat(g, 'empati', now) + stat(p, 'empati', now)) / SAMTAL.utEmpati - SAMTAL.utAvdrag + (vanCharm(p, now) - 8) / SAMTAL.charmDiv;
  return clamp(ut * GASTREL.ut + r.op / 100 - (handlarPerson(s, h)?.rel?.[p.id]?.irr ?? 0), -1, 1);
}
// det handlaren kräver gånger det här: mindre för den hen gillar, mer för den hen inte gillar
export const kravRel = (s: State, h: Handlare, p: Person | undefined) => p ? 1 - GASTREL.krav * gillar(s, h, p) : 1;
// det mesta handlaren kräver (av den hen inte gillar alls), och så långt höjer kunden sitt bud
export const kravMax = () => 1 + GASTREL.krav;
// handlaren sa nej: var budet alldeles för dåligt (del = budets värde delat med det hen kräver) blir hen irriterad på bybon
export function nejTill(s: State, h: Handlare, p: Person, del: number) {
  const r = affarRel(s, h, p);
  if (!r || del >= GASTREL.illa) return;
  r.irr = Math.min(1, r.irr + GASTREL.irr);
  count(s, 'handlarIrriterad');
}
// de gjorde en affär
export function affarMed(s: State, h: Handlare, p: Person) {
  const r = gastRel(s, h, p), a = affarRel(s, h, p);
  if (a) a.n++;
  r.op = clamp(r.op + GASTREL.byteOp, -100, 100);
}
// den ena märkte att den andra lurat hen (handlaren = handlaren märkte det)
export function luradMed(s: State, h: Handlare, p: Person, handlaren: boolean) {
  const r = gastRel(s, h, p), a = affarRel(s, h, p);
  if (a) { if (handlaren) a.lurat = (a.lurat ?? 0) + 1; else a.lurad = (a.lurad ?? 0) + 1; }
  r.op = clamp(r.op - GASTREL.luradOp, -100, 100);
}
// handlaren går hem: det mesta av irritationen går över
export function glomIrritation(s: State, h: Handlare) {
  const rel = handlarPerson(s, h)?.rel;
  if (rel) for (const r of Object.values(rel)) r.irr = r.irr * GASTREL.kvar < 0.01 ? 0 : r.irr * GASTREL.kvar;
}
// de som flyttar ut tillsammans och grundar en egen by (utbrytning, grannbyar.ts) tar med sig det de och de som bor kvar tycker
// om varandra (steg 16.3.268)
export function relMed(s: State, p: Person): KlanPerson['rels'] {
  const ut: Record<number, Rel> = {};
  for (const q of s.people) { const r = q !== p && q.died === undefined && q.left === undefined && s.rels[relKey(p.id, q.id)]; if (r) ut[q.id] = relKopia(r, p.id > q.id); } // som en gästs relationer hemma: hens id räknas som det lägsta (gastHem i gast.ts)
  return Object.keys(ut).length ? ut : undefined;
}
// hur mycket p tycker om släkten och de nära vännerna i grannbyn (steg 16.3.268, summan av relationerna): dem hen känner bland
// byns namngivna personer (sparade före steget: relationen i byn), och släkten i byn hen själv kom ifrån, som inte har några namn
export function slaktRel(s: State, p: Person, k: Klan) {
  let v = p.fran === k.id ? REL.slakt : 0;
  for (const kp of kandaHemma(s, k)) {
    const q = byId(s, kp.id), slakt = !!q && isKin(p, q);
    const op = kp.rels?.[p.id]?.op ?? (q && s.rels[relKey(p.id, q.id)]?.op) ?? (slakt ? REL.slakt : 0);
    if (slakt || op > REL.naraVan) v += op;
  }
  return Math.max(0, v);
}
// alla relationer en bybo har med folk utanför byn (bybons relationsflik), den starkaste först: gästen, klanens namn, relationen
// och affärerna. gast = personen, för den som är i byn nu; de andra är hemma, med relationen sparad
export function gastRelationer(s: State, p: Person): { namn: string; klan?: string; r: Rel; a?: GastRel; gast?: Person }[] {
  const har = gasterNu(s).flatMap(g => { const r = s.rels[relKey(g.id, p.id)]; return r ? [{ namn: g.name, klan: klanById(s, g.gast!.klan)?.namn, r, a: hemPerson(s, g)?.rel?.[p.id], gast: g }] : []; });
  const hemma = klanerOf(s).flatMap(k => k.personer.flatMap(q => q.rels?.[p.id] ? [{ namn: q.namn, klan: k.namn, r: q.rels[p.id], a: q.rel?.[p.id] }] : []));
  return [...har, ...hemma].sort((x, y) => Math.abs(y.r.op) - Math.abs(x.r.op));
}
