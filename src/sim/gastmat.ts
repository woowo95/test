// ---------- gästen utan mat i en by som lever (steg 16.3.558, Flera samhällen: Packningen) ----------
// Gästerna från andra byar hos oss och våra resenärer i en väckt by når det som finns i byn, som resenären hos en by i världen
// (frammemat.ts): den som saknar mat för nu eller för vägen hem äter av det hen bär, byter till sig mat eller ber någon i närheten, och
// kan stanna tills det räcker. Bara den som saknar mat drar slump, så byn är oförändrad av de andra gästerna.
import type { Person, State } from './typer';
import { DAY, HOUR, SEC, useMap } from './typer';
import { DELA, ansvarar, gastBerAv, gastBerVilja, gastByter } from './behov';
import type { Part } from './byte';
import { byHandelse, byLage, relation } from './byrel';
import { ALDER, KROPP, REL, ageOf, count, living, log } from './folk';
import { matFragor, medByte, stannaTid, type MatVantan } from './frammemat';
import { FOOD, SAKER, isFood, pengarSlag } from './saker';
import { fardPerson } from './fardfolk';
import { fardSaknas, gastPackar, gastPackarUr, matI } from './fardresa';
import { gastMat } from './gastvardag';
import { GASTSORTER, gastGar, gastMatKrok, hemkrok, nyGast, nyttGastId, type GastSortDef } from './gast';
import { gastBytPart, handlarPart } from './handel';
import { klanById } from './klaner';
import { vaken } from './handlingar';
import { harBud } from './kyrka';
import { iHelaForradet } from './lager';
import { gastHemRad, gastKommer } from './ort';
import { radNr } from './radtal';
import { kantMot } from './grannbyar';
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
// färden gästen kom med och som väntar på hen (handlaren, budet och färdfolket): dess packning är maten för vägen hem
const fardMed = (s: State, p: Person) => { const by = gastHemRad(s, p), g = p.gast!; return g.fard !== undefined ? s.varld?.farder?.find(f => f.id === g.fard && f.pack) : (GASTSORTER[g.sort] as GastSortDef).fard ? s.varld?.farder?.find(f => f.handlare && f.fran === by && f.t2 === undefined && !f.gar && f.pack) : undefined; };
// dygnen gästen har kvar tills hen är hemma: tiden sällskapet räknat (g.hemma), annars vägen till hembyn
const gastDygn = (s: State, p: Person) => p.gast!.hemma !== undefined ? Math.max(0, (p.gast!.hemma - s.now) / DAY) : klanById(s, p.gast!.klan)?.dygn ?? 0;
// kom gästen med en färd vars packning inte räknas (testlägets handlare, en färd ur en äldre sparning)? Maten för vägen hem ligger i den,
// som på hela dess väg (fardBehov går förbi en färd utan pack), och gästen äter ur sin matsack medan hen är här
const fardUtanTal = (p: Person, f: unknown) => !f && (p.gast!.fard !== undefined || !!(GASTSORTER[p.gast!.sort] as GastSortDef).fard);
// portionerna gästen saknar: för vägen hem, och den hen behöver nu när hen är hungrig
export function gastSaknas(s: State, p: Person) {
  const g = p.gast!, f = fardMed(s, p), n = f ? Math.max(1, f.folk?.length ?? 1) : 1, har = f ? matI(f.pack!) : gastMat(p);
  const hem = fardUtanTal(p, f) ? 0 : f && g.fard !== undefined ? Math.ceil(fardSaknas(s, s.varld!, f) / n) : Math.ceil(matPerResenar() * gastDygn(s, p) - har / n - 1e-9); // färden som väntar vet sin egen väg hem
  return Math.max(hem, p.hunger < KROPP.hungrig && gastMat(p) < 1 && (!f || har < 1) ? 1 : 0);
}
// den hungriga som kom med en färd tar en portion ur dess packning, av det som håller kortast
function urFarden(s: State, p: Person) {
  const g = p.gast!, pack = p.hunger < KROPP.hungrig && gastMat(p) < 1 ? fardMed(s, p)?.pack : undefined, k = pack && FOOD.filter(q => (pack[q] ?? 0) >= 1).sort((a, b) => (SAKER[a]!.haller ?? 99) - (SAKER[b]!.haller ?? 99))[0];
  if (pack && k) { pack[k]! -= 1; g.mat = gastMat(p) + 1; }
}
// gästen får n portioner av k: i sin packning, eller i färdens
function gastFar(s: State, p: Person, k: string, n: number) {
  const g = p.gast!, f = fardMed(s, p);
  if (f) { f.pack![k] = (f.pack![k] ?? 0) + n; return; }
  g.mat = gastMat(p) + n; (g.fick ??= {})[k] = (g.fick[k] ?? 0) + n;
}
// det gästen har att byta med: varorna hen bär
const gastPart = (s: State, p: Person): Part | undefined => s.handlare?.id === p.id ? handlarPart(s, s.handlare) : p.gast!.varor || p.gast!.kop ? gastBytPart(s, p) : undefined;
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
  if (!berMat(p)) return;
  urFarden(s, p);
  if (gastSaknas(s, p) < 1) return;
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
// det gästerna väntas få per dygn i byn s: byborna de kan fråga och hur gärna de ger, och det de kan byta till sig med det de bär
export function gastVantan(s: State, folk: readonly Person[], saknas = folk.reduce((a, p) => a + gastSaknas(s, p), 0)): MatVantan {
  const p = folk[0], bor = living(s).filter(g => ageOf(g, s.now) >= ALDER.vuxen && ansvarar(s, g));
  if (!p || !bor.length) return { ger: 0, over: 0 };
  return iHelaForradet(() => {
    const { over, vilja } = gastBerVilja(s, p, gastVilja(s, p));
    let v: MatVantan = { ger: folk.length * matFragor() * bor.reduce((a, g) => a + vilja(g), 0) / bor.length, over };
    for (const q of folk) { const M = gastPart(s, q), b = M && gastByter(s, q, M); if (b) v = medByte(v, b.byte, b.andel * matFragor(), saknas); }
    return v;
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
  const fattas = saknas / matPerResenar(), t = stannaTid(saknas, 1, gastVantan(s, [p], saknas));
  l.ut = { hungra: ut(fattas, 0), ...t ? { stanna: ut(Math.max(0, fattas + t.dygn - t.mat / matPerResenar()), t.dygn) } : {} };
  const bast = Object.keys(l.ut).map(id => MATSLUT[id]!).reduce((a, b) => b.sc(l) > a.sc(l) ? b : a);
  if (!bast.vantar) return gar();
  if (g.vantaMat === undefined) count(s, 'gast stannar för mat');
  g.vantaMat = s.now + RESA.matOmTim * HOUR;
  return true;
}
// resenärerna i den väckta byn b (besokut i vacktgast.ts): maten de har och det de väntas få
export function besokMat(s: State, b: State, folk: readonly Person[]): { mat: number; hungriga: boolean; vantan: MatVantan } {
  useMap(b);
  const vantan = gastVantan(b, folk);
  useMap(s);
  return { mat: folk.reduce((a, p) => a + Math.floor(gastMat(p)), 0), hungriga: folk.some(p => p.hunger < KROPP.hungrig && gastMat(p) < 1), vantan };
}
// ---------- andra byars färdfolk hos oss (folkIn i byhandling.ts) ----------
// gästen kom med färden: hen är hungrig, törstig och hel som färden är, äter ur dess packning (urFarden) och har ingen egen mat
gastMatKrok.med = (s, p, nr) => {
  const f = s.varld?.farder?.find(x => x.id === nr);
  if (!f?.pack) return;
  p.gast!.fard = nr; p.gast!.mat = 0;
  if (f.behov) { p.hunger = f.behov.matt; p.torst = f.behov.vatska; }
  p.health = Math.min(p.health, f.halsa ?? 1);
};
// de går in från kanten mot sin by och till elden som andra besökare (besokSteg i vacktgast.ts). Den första har det färden kan byta med
gastMatKrok.folkIn = s => {
  const vl = s.varld;
  for (const { fard, i } of vl?.folkTillHuvud?.splice(0) ?? []) {
    const f = vl!.farder?.find(x => x.id === fard), vem = f && fardPerson(vl!, f, i), k = f && radNr(vl!, f.fran)?.syn, ut = k && kantMot(s, k.id);
    if (!f || !vem || !k || !ut) continue;
    const p = nyGast(s, { id: nyttGastId(s), namn: vem.namn, sex: vem.sex, fodd: vem.fodd ?? s.now - ALDER.vuxen * 2 * DAY, rad: { sort: 'besok', klan: k.id, hem: k.hem, fas: 'kommer', hemRad: f.fran }, x: ut.x, y: ut.y, nyckel: (s.gastNr ?? 0) * 7919 + f.fran });
    gastKommer(s, p);
    gastMatKrok.med(s, p, fard);
    if (!s.people.some(q => q !== p && q.gast?.fard === fard && q.gast.varor)) {
      const v = p.gast!.varor = {} as Record<string, number>;
      if (f.silver) { const n = Math.floor(f.silver); v[pengarSlag()[0]!] = n; f.silver -= n; }
      for (const w of f.hem ?? []) v[w.k] = (v[w.k] ?? 0) + w.n;
      delete f.hem;
    }
    count(s, 'färdfolk ber om mat');
    log(s, `${p.name} från ${k.namn} kommer gående mot byn för att få mat till vägen hem.`, 'move', [p.id]);
  }
};
// färdfolket stannar tills maten räcker och går sedan till färden
export function fardgastSteg(s: State, p: Person, dtSec: number) {
  const g = p.gast!;
  if (gastStannar(s, p)) return;
  const ut = kantMot(s, g.klan);
  g.fas = 'gar';
  if (!ut || gaMot(s, p, ut.x, ut.y, dtSec, s.now - dtSec * SEC) < 0.5) gastGar(s, p.id, true);
}
// gästen är hemma igen: det som är kvar av matsäcken går tillbaka till hembyn, för alla som packade där (steg 16.3.590)
hemkrok.push((s, p) => { const vl = s.varld, by = gastHemRad(s, p), r = vl && by !== undefined ? radNr(vl, by) : undefined; if (r) gastPackarUr(r, p.gast!, klanById(s, p.gast!.klan)?.dygn ?? 0); });
gastMatKrok.steg = gastMatSteg; gastMatKrok.stannar = gastStannar; gastMatKrok.packar = gastPackar;
