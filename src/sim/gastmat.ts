// ---------- gästen utan mat i en by som lever (steg 16.3.558, Flera samhällen: Packningen) ----------
// Gästerna från andra byar hos oss och våra resenärer i en väckt by når det som finns i byn, som resenären hos en by i världen
// (frammemat.ts): den som saknar mat för nu eller för vägen hem äter av det hen bär, byter till sig mat eller ber någon i närheten, och
// kan stanna tills det räcker. Bara den som saknar mat drar slump, så byn är oförändrad av de andra gästerna.
import type { Person, State } from './typer';
import { DAY, HOUR, SEC, useMap } from './typer';
import { DELA, ansvarar, gastBerAv, gastBerVilja } from './behov';
import type { Part } from './byte';
import { byHandelse, byLage, relation } from './byrel';
import { ALDER, KROPP, REL, ageOf, count, living } from './folk';
import { matFragor, stannaTid, type MatVantan } from './frammemat';
import { FOOD, isFood } from './saker';
import { GASTSORTER, gastMatKrok, type GastSortDef } from './gast';
import { handlarPart } from './handel';
import { klanById } from './klaner';
import { vaken } from './handlingar';
import { harBud } from './kyrka';
import { iHelaForradet } from './lager';
import { torgPart } from './marknadsgast';
import { gastHemRad } from './ort';
import { MATSLUT, RESA, matPerResenar, svaltDod, type MatLage } from './resa';
import { gaMot } from './rovare';
import { chance } from './slump';
import { pabudBrott, pabudPoang } from './styre';

// byns syn på gästens hemby: en väckt by känner ingen värld, och där bär besökaren radens syn på huvudbyn (g.syn)
function bynsSyn(s: State, p: Person): number | undefined {
  if (p.gast!.syn !== undefined) return p.gast!.syn;
  const vl = s.varld, by = gastHemRad(s, p);
  return !vl || vl.huvud === undefined || by === undefined ? undefined : byLage(vl, vl.huvud, by) === 'krig' ? -100 : relation(vl, vl.huvud, by);
}
// viljan hos bybon g: som i alla gåvor, gånger påbudet om gäster och främlingar. Den som följer budet att främlingar ska få mat ger alltid
const gastVilja = (s: State, p: Person) => (g: Person, w: number) => (bynsSyn(s, p) ?? 0) < REL.osams ? 0 : harBud(s, g, 'framling') ? 1 : w * pabudPoang(s, g, 'framlingIn');
// färden gästen kom med och som väntar på hen (handlaren): dess packning är maten för vägen hem
const fardMed = (s: State, p: Person) => { const by = gastHemRad(s, p), g = p.gast!; return (GASTSORTER[g.sort] as GastSortDef).fard ? s.varld?.farder?.find(f => f.handlare && f.fran === by && f.t2 === undefined && !f.gar && f.pack) : undefined; };
const matI = (pack: Record<string, number>) => FOOD.reduce((a, k) => a + Math.floor(pack[k] ?? 0), 0);
// dygnen gästen har kvar tills hen är hemma: tiden sällskapet räknat (g.hemma), annars vägen till hembyn
const gastDygn = (s: State, p: Person) => p.gast!.hemma !== undefined ? Math.max(0, (p.gast!.hemma - s.now) / DAY) : klanById(s, p.gast!.klan)?.dygn ?? 0;
// portionerna gästen saknar: för vägen hem, och den hen behöver nu när hen är hungrig
export function gastSaknas(s: State, p: Person) {
  const g = p.gast!, f = fardMed(s, p), n = f ? Math.max(1, f.folk?.length ?? 1) : 1, har = f ? matI(f.pack!) / n : g.mat ?? 0;
  return Math.max(Math.ceil(matPerResenar() * gastDygn(s, p) - har - 1e-9), p.hunger < KROPP.hungrig && (g.mat ?? 0) < 1 ? 1 : 0);
}
// gästen får n portioner av k: i sin packning, eller i färdens när hen själv har nog för stunden
function gastFar(s: State, p: Person, k: string, n: number) {
  const g = p.gast!, f = (g.mat ?? 0) >= 1 ? fardMed(s, p) : undefined;
  if (f) { f.pack![k] = (f.pack![k] ?? 0) + n; return; }
  g.mat = (g.mat ?? 0) + n; (g.fick ??= {})[k] = (g.fick[k] ?? 0) + n;
}
// det gästen har att byta med: varorna hen bär
const gastPart = (s: State, p: Person): Part | undefined => s.handlare?.id === p.id ? handlarPart(s, s.handlare) : p.gast!.varor || p.gast!.kop ? torgPart(s, p) : undefined;
const berMat = (p: Person) => !!(GASTSORTER[p.gast!.sort] as GastSortDef).ber;
// den som väntar på mat går till den närmaste vakna vuxna när ingen är så nära att hen kan fråga; handlaren blir vid sin filt
function sokNagon(s: State, p: Person, dtSec: number) {
  const g = p.gast!;
  if ((GASTSORTER[g.sort] as GastSortDef).fard || !(g.vantaMat !== undefined || g.hemma !== undefined && g.fas === 'pratar')) return;
  let q: Person | undefined, d = Infinity;
  for (const x of living(s)) if (vaken(x) && ansvarar(s, x)) { const e = Math.hypot(x.x - p.x, x.y - p.y); if (e < d) { d = e; q = x; } }
  if (q && d > DELA.fragaR * 0.75) gaMot(s, p, q.x, q.y, dtSec, s.now - dtSec * SEC);
}
// ett slag för gästen (gastVardag): saknar hen mat äter hen av det hen bär, annars frågar hen någon i närheten. Hen byter om hen kan, annars ber hen
export function gastMatSteg(s: State, p: Person, dtSec: number) {
  if (!berMat(p) || gastSaknas(s, p) < 1) return;
  const M = gastPart(s, p), egen = M?.over([]).find(w => isFood(w.k) && !w.t && w.n >= 1);
  if (M && egen) { M.lamna!({ k: egen.k, n: 1 }); gastFar(s, p, egen.k, 1); return; }
  sokNagon(s, p, dtSec);
  if (!chance(s, DELA.fragaTakt, dtSec, 'dela', p)) return;
  const fick = iHelaForradet(() => gastBerAv(s, p, gastVilja(s, p), M));
  if (!fick) return;
  if (fick.bytt) M!.lamna!({ k: fick.k, n: fick.n });
  gastFar(s, p, fick.k, fick.n);
  count(s, fick.bytt ? 'gast bytte mat' : 'gast fick mat', fick.n);
  if (fick.bytt) return;
  if (pabudPoang(s, fick.av, 'framlingIn') < 1) pabudBrott(s, fick.av, 'framlingIn');
  const vl = s.varld, by = gastHemRad(s, p);
  if (vl && vl.huvud !== undefined && by !== undefined) byHandelse(vl, 'gava', vl.huvud, by, fick.n);
}
// det gästerna väntas få per dygn i byn s: byborna de kan fråga och hur gärna de ger
export function gastVantan(s: State, folk: readonly Person[]): MatVantan {
  const p = folk[0], bor = living(s).filter(g => ageOf(g, s.now) >= ALDER.vuxen && ansvarar(s, g));
  if (!p || !bor.length) return { ger: 0, over: 0 };
  return iHelaForradet(() => {
    const { over, vilja } = gastBerVilja(s, p, gastVilja(s, p));
    return { ger: folk.length * matFragor() * bor.reduce((a, g) => a + vilja(g), 0) / bor.length, over };
  });
}
// ska gästen som är på väg hem stanna tills maten räcker? Samma två rader som sällskapet väger (stanna och hungra i MATSLUT), för en person.
// Hen väger igen var RESA.matOmTim:e timme och går så fort maten räcker
export function gastStannar(s: State, p: Person): boolean {
  const g = p.gast!;
  if (g.hemNu) return false;
  const gar = () => { delete g.vantaMat; g.hemNu = 1; return false; }, saknas = berMat(p) ? gastSaknas(s, p) : 0;
  if (saknas < 1) return gar();
  if (s.now < (g.vantaMat ?? 0)) return true;
  const dygn = gastDygn(s, p), l: MatLage = { n: 1, kvar: dygn, hem: dygn, hk: RESA.hungerKost, varde: 0 }, ut = (utan: number, langre: number) => ({ utan, skada: svaltDod(utan), fram: 0, langre });
  const fattas = saknas / matPerResenar(), t = stannaTid(saknas, 1, gastVantan(s, [p]));
  l.ut = { hungra: ut(fattas, 0), ...t ? { stanna: ut(Math.max(0, fattas + t.dygn - t.mat / matPerResenar()), t.dygn) } : {} };
  if (!l.ut.stanna || MATSLUT.stanna!.sc(l) <= MATSLUT.hungra!.sc(l)) return gar();
  if (g.vantaMat === undefined) count(s, 'gast stannar för mat');
  g.vantaMat = s.now + RESA.matOmTim * HOUR;
  return true;
}
// resenärerna i den väckta byn b (besokut i vacktgast.ts): maten de har och det de väntas få
export function besokMat(s: State, b: State, folk: readonly Person[]): { mat: number; hungriga: boolean; vantan: MatVantan } {
  useMap(b);
  const vantan = gastVantan(b, folk);
  useMap(s);
  return { mat: folk.reduce((a, p) => a + Math.floor(p.gast?.mat ?? 0), 0), hungriga: folk.some(p => p.hunger < KROPP.hungrig && (p.gast?.mat ?? 0) < 1), vantan };
}
gastMatKrok.steg = gastMatSteg; gastMatKrok.stannar = gastStannar;
