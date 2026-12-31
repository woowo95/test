// ---------- relationen mellan två byar (steg 11.3.4, Flera samhällen: Relationen och läget mellan två byar) ----------
// Relationen är ett helt tal från −100 till 100 åt varje håll: hur byn a ser på byn b. Den sparas bara för par som mött
// varandra (vl.rel, nyckeln "a>b"). Huvudbyns förbindelse med en by bär redan byns syn på huvudbyn (Klan.inst, klaner.ts), så
// det talet är relationen från den byn till huvudbyn. Grundläget räknas ur tron (samma tro drar ihop, en annan tro eller ingen
// stöter bort efter hur krigisk den egna tron är) och släktbanden (moderbyn och giftermålen, vl.slakt), och talet glöms mot grundläget med
// BYREL.glom per dygn, minst ett steg (raden 'relationerna glöms' i PERIODRADER, rad.ts). Det som ändrar talet är raderna i
// registret BYHANDELSER: den som tar emot handlingen ändrar sin syn på den som gjorde den.
//
// Ur den långa kodkartan (steg 16.1.47):
// `grundlage(vl, a, b)` ur tron (`BYREL.samTro`, en annan tro eller ingen `BYREL.annanTro` gånger hur krigisk den egna är) och
// släktbanden (`slaktband`: `vl.slakt` och moderbyn, `nyttSlaktband`). Registret `BYHANDELSER` (handel, gåva, turné,
// besked, främlingar, lurad, rån, plundring, dödade, skändad, bruten överenskommelse) med verkan i blocket `BYREL`;
// `byHandelse(vl, id, gor, mot, mangd)` ändrar mottagarens syn. Huvudbyns handlingar går genom `klanHandelse(s, k, id)`
// (handel.ts, liv.ts, rovare.ts, kvarlevor.ts). Scenariot `byrelation`.
import { balans } from './balans';
import { Klan, andraInst } from './klaner';
import { clamp } from './slump';
import { Varlden } from './varlden';
import { radNr, type VarldRad } from './radtal';
import { hemRad, type State } from './typer';

export const BYREL = balans('byrel', {
  glom: 0.03, // så stor del av avståndet till grundläget glöms per dygn (ett år i spelet), minst ett steg
  samTro: 15, // grundläget mellan två byar med samma tro
  annanTro: 20, // ... och mot en by med en annan tro eller ingen, gånger hur krigisk den egna tron är (0–1), bort
  slakt: 5, // grundläget för varje släktband (en flytt eller ett giftermål mellan byarna) ...
  slaktTak: 30, // ... högst så mycket
  moderby: 3, // en by och dess moderby har så många släktband från början
  // verkan av handlingarna i BYHANDELSER
  handel: 2, gava: 1, turne: 5, besked: 3, ovanligt: 6, mottagen: 3, bortvisad: 6, bemott: 2, illaBemott: 3,
  lurad: 10, ingenAffar: 10, fredslut: 30, ran: 10, plundring: 20, dodade: 15, skandad: 5, bruten: 25, slappt: 6, avrattad: 20, banerTaget: 15,
  dodGlom: 0.1, // minnet av dem en annan by dödat bleknar så mycket per dygn (hämnden, steg 16.3.271) ...
  dodGlomt: 0.1, // ... och när det är mindre än så är det glömt
  turneMinns: 6, // en by minns den från huvudbyn som uppträtt där så många dygn (år i spelet), och dess handlare talar om hen så länge (steg 11.8.18)
});
type Tal = keyof typeof BYREL;
export interface ByHandelse { namn: string; tal: Tal; tecken: 1 | -1 }
// det som ändrar relationen: mottagarens syn på den som gjorde det, BYREL[tal] gånger mängden (gåvan: värdet i tiotal)
export const BYHANDELSER = {
  handel: { namn: 'genomförd handel', tal: 'handel', tecken: 1 },
  gava: { namn: 'gåva', tal: 'gava', tecken: 1 },
  turne: { namn: 'turné', tal: 'turne', tecken: 1 },
  besked: { namn: 'vänligt besked', tal: 'besked', tecken: 1 },
  ovanligt: { namn: 'ovänligt besked', tal: 'ovanligt', tecken: -1 },
  mottagen: { namn: 'mottagen främling', tal: 'mottagen', tecken: 1 },
  bortvisad: { namn: 'bortvisad främling', tal: 'bortvisad', tecken: -1 },
  bemott: { namn: 'väl bemött gäst', tal: 'bemott', tecken: 1 }, // företagens gäster (steg 14.1.11, foretagsgast.ts)
  illaBemott: { namn: 'illa bemött gäst', tal: 'illaBemott', tecken: -1 },
  lurad: { namn: 'lurad i handeln', tal: 'lurad', tecken: -1 },
  ingenAffar: { namn: 'besök utan affär', tal: 'ingenAffar', tecken: -1 },
  fredslut: { namn: 'fred med grannen', tal: 'fredslut', tecken: 1 }, // talsmannens fråga Fred med en granne (steg 15.4.8, lagar.ts) // handeln stängd (steg 15.4.3, handel.ts)
  ran: { namn: 'rån', tal: 'ran', tecken: -1 },
  plundring: { namn: 'plundring', tal: 'plundring', tecken: -1 },
  dodade: { namn: 'dödade', tal: 'dodade', tecken: -1 },
  skandad: { namn: 'skändad död', tal: 'skandad', tecken: -1 },
  bruten: { namn: 'bruten överenskommelse', tal: 'bruten', tecken: -1 },
  slappt: { namn: 'släppt fånge', tal: 'slappt', tecken: 1 }, // steg 11.12.7 (fangeval.ts)
  avrattad: { namn: 'dödad fånge', tal: 'avrattad', tecken: -1 },
  banerTaget: { namn: 'taget baner', tal: 'banerTaget', tecken: -1 }, // steg 15.5.14 (baner.ts)
} as const satisfies Record<string, ByHandelse>;
export type ByHandelseId = keyof typeof BYHANDELSER;

const nyckel = (a: number, b: number) => `${a}>${b}`;
const par = (a: number, b: number) => a < b ? `${a}-${b}` : `${b}-${a}`;
const rad = (vl: Varlden, nr: number) => radNr(vl, nr);
// huvudbyns förbindelse med byn a bär a:s syn på huvudbyn
const synMot = (vl: Varlden, a: number, b: number) => b === vl.huvud ? rad(vl, a)?.syn : undefined;

// släktbanden mellan två byar: moderbyn och de flyttar och giftermål som räknats (vl.slakt)
export function slaktband(vl: Varlden, a: number, b: number): number {
  const ra = rad(vl, a), rb = rad(vl, b);
  return (vl.slakt?.[par(a, b)] ?? 0) + (ra?.fran === b || rb?.fran === a ? BYREL.moderby : 0);
}
export function nyttSlaktband(vl: Varlden, a: number, b: number, n = 1) { const k = par(a, b); (vl.slakt ??= {})[k] = (vl.slakt[k] ?? 0) + n; }
// grundläget: hur a ser på b utan något som hänt, ur tron och släktbanden. En by utan tro räknas som en by med en annan tro, och
// en by som själv saknar tro stöter inte bort någon (steg 16.3.651)
export function grundlage(vl: Varlden, a: number, b: number): number {
  const ta = rad(vl, a)?.tro, tb = rad(vl, b)?.tro;
  const tro = !ta ? 0 : ta.namn === tb?.namn ? BYREL.samTro : -BYREL.annanTro * ta.krig / 100;
  return clamp(Math.round(tro + Math.min(BYREL.slaktTak, slaktband(vl, a, b) * BYREL.slakt)), -100, 100);
}
// hur a ser på b, undefined om de inte mött varandra
export function relation(vl: Varlden, a: number, b: number): number | undefined {
  return synMot(vl, a, b)?.inst ?? vl.rel?.[nyckel(a, b)];
}
// hur grannen r ser på byn s (steg 16.3.538): huvudbyn läser sin förbindelse, en väckt by relationen till sin egen rad
export const synPaByn = (s: State, r: VarldRad): number | undefined => s.vackt === undefined ? r.syn?.inst : relation(s.varld!, r.nr, s.vackt);
function satt(vl: Varlden, a: number, b: number, v: number) {
  const k = synMot(vl, a, b);
  if (k) k.inst = clamp(Math.round(v), -100, 100); else (vl.rel ??= {})[nyckel(a, b)] = clamp(Math.round(v), -100, 100);
}
// två byar möts: åt de håll som inte har ett tal börjar det i grundläget
export function mots(vl: Varlden, a: number, b: number) {
  if (relation(vl, a, b) === undefined) satt(vl, a, b, grundlage(vl, a, b));
  if (relation(vl, b, a) === undefined) satt(vl, b, a, grundlage(vl, b, a));
}
// byn gor gör något mot byn mot: mot:s syn på gor ändras
// ---------- läget mellan två byar (steg 11.6.22): registret BYLAGEN ----------
// Ett par byar har ett läge åt båda hållen: fred (inget sparat), krig eller lyder under (kungadömena, senare). Läget säger
// vad som gäller mellan dem: om de handlar med varandra och hur mycket de vill plundra varandra (fejden, byhandling.ts).
// Kriget börjar och slutar med raderna krig och fred i BYHANDLINGAR, när poängen går över noll
export interface ByLageDef { namn: string; sym: string; handel: boolean; fejd: number }
export const BYLAGEN = {
  fred: { namn: 'Fred', sym: '🤝', handel: true, fejd: 0 },
  krig: { namn: 'Krig', sym: '⚔️', handel: false, fejd: 1 }, // i krig vill båda plundra den andra fullt ut
  lyder: { namn: 'Lyder under', sym: '👑', handel: true, fejd: 0 },
} as const satisfies Record<string, ByLageDef>;
export type ByLageId = keyof typeof BYLAGEN;
const lageNyckel = (a: number, b: number) => a < b ? `${a}>${b}` : `${b}>${a}`;
export const byLage = (vl: Varlden, a: number, b: number): ByLageId => vl.lage?.[lageNyckel(a, b)]?.k ?? 'fred';
export const lageSedan = (vl: Varlden, a: number, b: number) => vl.lage?.[lageNyckel(a, b)]?.t;
export function sattLage(vl: Varlden, a: number, b: number, k: ByLageId, t: number) {
  const n = lageNyckel(a, b);
  if (k === 'fred') { if (vl.lage) delete vl.lage[n]; } else (vl.lage ??= {})[n] = { k, t };
}
export function byHandelse(vl: Varlden, id: ByHandelseId, gor: number, mot: number, mangd = 1) {
  const h: ByHandelse = BYHANDELSER[id], d = Math.round(h.tecken * BYREL[h.tal] * mangd);
  mots(vl, gor, mot);
  satt(vl, mot, gor, relation(vl, mot, gor)! + d);
}
// gåvans verkan på mottagarens syn (steg 11.6.14): värdet (i grundvärde) i tiotal gånger BYREL.gava, i hela tal och lägst 1
export const gavaRel = (varde: number) => Math.max(1, Math.round(BYREL.gava * varde / 10));
// byn s gör något mot byn bakom förbindelsen k (handeln, främlingarna, striderna): huvudbyn, eller en väckt by som sin egen rad
export function klanHandelse(s: State, k: Klan, id: ByHandelseId, mangd = 1) {
  const vl = s.varld, egen = hemRad(s);
  if (vl && egen !== undefined && k.rad !== undefined) byHandelse(vl, id, egen, k.rad, mangd);
  else { const h: ByHandelse = BYHANDELSER[id]; andraInst(k, h.tecken * BYREL[h.tal] * mangd); }
}
// ---------- de dödade (steg 16.3.271, Striden i detalj: Anfallarna) ----------
// En by minns hur många av dess folk en annan by har dödat (vl.dodade, nyckeln "a>b": a:s döda för b:s hand). Talet bleknar med
// BYREL.dodGlom per dygn (ett år i spelet), så att det säger både hur många och hur nyligen, och hämnden väljs ur det
// (byhandling.ts). De som huvudbyn dödat minns byn med namn (Klan.doda, rader.ts), och de bleknar lika fort (dodVikt)
export const dodVikt = (n: number, dygn: number) => n * (1 - BYREL.dodGlom) ** Math.max(0, dygn);
export const dodadeAv = (vl: Varlden, a: number, b: number) => vl.dodade?.[nyckel(a, b)] ?? 0;
export function minnsDodade(vl: Varlden, a: number, b: number, n: number) { if (n > 0) (vl.dodade ??= {})[nyckel(a, b)] = dodadeAv(vl, a, b) + n; }
// hämnden är tagen: byn a glömmer dem som b dödat
export function hamndTagen(vl: Varlden, a: number, b: number) { if (vl.dodade) delete vl.dodade[nyckel(a, b)]; }
// en gång om dygnet (ett år i spelet): varje relation glöms mot grundläget, minst ett steg
const glom = (v: number, mal: number) => v === mal ? v : v - Math.sign(v - mal) * Math.min(Math.abs(v - mal), Math.max(1, Math.round(Math.abs(v - mal) * BYREL.glom)));
export function relGlom(vl: Varlden) {
  for (const k of Object.keys(vl.rel ?? {})) {
    const [a, b] = k.split('>').map(Number);
    vl.rel![k] = glom(vl.rel![k], grundlage(vl, a, b));
  }
  if (vl.huvud !== undefined) for (const r of vl.rader ?? []) if (r.syn) r.syn.inst = glom(r.syn.inst, grundlage(vl, r.nr, vl.huvud));
  for (const k of Object.keys(vl.dodade ?? {})) { const v = dodVikt(vl.dodade![k], 1); if (v < BYREL.dodGlomt) delete vl.dodade![k]; else vl.dodade![k] = v; }
  // minnet av en fientlig handling (det ovänliga beskedet och anfallet, vl.ovanligt) bleknar på samma sätt, och när det nått
  // grundläget är det glömt (steg 15.1.74)
  for (const k of Object.keys(vl.ovanligt ?? {})) {
    const [a, b] = k.split('>').map(Number), g = grundlage(vl, a, b), v = glom(vl.ovanligt![k], g);
    if (v === g) delete vl.ovanligt![k]; else vl.ovanligt![k] = v;
  }
}
