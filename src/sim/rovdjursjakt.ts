// ---------- jakten på rovdjuren (steg 3.10.20, 9.9.3 och 10.1.17, fynd 179 i kodgenomgången) ----------
// Det som är lika i vargjakten (varg.ts) och björnjakten (bjorn.ts): platsen där jägarna möter djuret, vem som kallar, vem som
// följer med och samlingen vid djuret. Hur stark gruppen måste vara, chansen att djuret går undan och texterna står hos djuret.
//
// Efter striden med ett rovdjur ger `rovdjurOverlevt` tecknen till dem som överlevde och dem som såg det.
//
// Ur den långa kodkartan (steg 16.1.47):
// Det efter striden som är lika för rövarna och djuren är `efterKampen` i strid.ts.
import { blocked, freeNear } from './byggnad';
import { alive, byId, count, getRel, stat } from './folk';
import { vaken } from './handlingar';
import { fraga, kommer, svara, tackadeNej } from './kallelse';
import { tecken } from './religion';
import { vittnen } from './rykten';
import { avst, rnd, type Strom } from './slump';
import { type Kampe, svartSkadad } from './strid';
import { ledareOf } from './styre';
import { HOUR, MIN, Person, State } from './typer';

// platsen på land närmast djuret, där jägarna möter det, eller ingen när det står för långt ut på isen (människor går inte på vattnet)
export function jaktPlatsVid(s: State, x: number, y: number) { const sp = freeNear(s, x, y); return blocked(s, sp.x, sp.y) ? undefined : sp; }

// jakten som samling: raden i valet av aktivitet, hur länge kallelsen gäller (minuter) och hur länge jakten kan vara (timmar)
export interface JaktRad { id: 'vargjakt' | 'bjornjakt'; namn: string; kallMin: number; tim: number }
interface Jakt { jagare?: number[]; kallare?: number; kallTill?: number; jaktTill?: number; samlas?: number }
const kalla = (s: State, j: Jakt, r: JaktRad, vill: readonly Person[], kallar?: Person) => { j.jagare = vill.map(q => q.id); j.kallare = kallar?.id; j.kallTill = s.now + r.kallMin * MIN; j.jaktTill = s.now + r.tim * HOUR; j.samlas = undefined; };
const ingenJakt = (j: Jakt) => { j.jagare = j.kallare = j.kallTill = j.jaktTill = j.samlas = undefined; };

// den som kallar till jakten: den som såg djuret om hen vågar, annars ledaren eller den modigaste som vågar. Den som kallar går
// genast, så hen väger jakten mot det hen gör som alla andra (kallelse.ts, steg 16.3.499): den som inte kan gå nu kallar inte, och
// då kallar nästa som vågar, eller ingen den här gången
export function jaktKallare(s: State, j: Jakt, r: JaktRad, kan: Person[], sag: Person | undefined, vagar: (q?: Person) => boolean) {
  const led = ledareOf(s), modiga = kan.filter(q => vagar(q)).sort((a, b) => stat(b, 'mod', s.now) - stat(a, 'mod', s.now));
  const kallar = [sag, led, ...modiga].find((q): q is Person => {
    if (!q || !vagar(q)) return false;
    kalla(s, j, r, [q]); // frågan gäller jakten som den blir om hen kallar
    const nu = fraga(s, [q], r.id)[0].svar === 'nu';
    ingenJakt(j);
    return nu;
  });
  return { kallar, led };
}
// kallelsen: de som vill följa med väger jakten mot det de gör och går genom raden under Tillfälle, nu eller när arbetet är klart.
// Räcker inte de som kommer blir det ingen jakt, och ingen avbryts. sp: platsen där de möter djuret. Svarar med de som kommer
export function jaktKalla(s: State, j: Jakt, r: JaktRad, vill: Person[], kallar: Person, sp: { x: number; y: number }, racker: (l: Person[]) => boolean) {
  kalla(s, j, r, vill, kallar);
  const svar = fraga(s, vill, r.id), nej = tackadeNej(svar), med = kommer(svar);
  if (!racker(med)) { ingenJakt(j); count(s, `${r.id}ForFa`); return undefined; }
  j.jagare = vill.filter(q => !nej.has(q.id)).map(q => q.id); // också den som sover: hen kommer om hen vaknar i tid
  svara(s, svar);
  kallar.task = { act: r.id, phase: 'go', tx: sp.x, ty: sp.y, until: j.jaktTill!, carry: 0, why: `Kallar till ${r.namn}` };
  count(s, r.id);
  return med;
}

export interface FoljTal { foljMod: number; foljTycke: number; foljNod: number; foljSlump: number; folj: number }
// de som följer med, den som vill mest först: modet, tycket för den som kallar, seden (sed, redan vägd), byns hunger (nod), gehöret
// för den som kallar och slump, tillsammans över t.folj. Den som kallar följer alltid med
export function jaktFoljer(s: State, kan: Person[], kallar: Person, t: FoljTal, sed: number, nod: number, gehor: number, strom: Strom) {
  return kan.map(q => ({ q, v: q === kallar ? Infinity : t.foljMod * (stat(q, 'mod', s.now) - 10) / 10 + t.foljTycke * getRel(s, q, kallar).op / 100 + sed + t.foljNod * nod + gehor + t.foljSlump * (rnd(s, strom, q) - 0.5) }))
    .filter(x => x.v > t.folj).sort((a, b) => b.v - a.v).map(x => x.q);
}

// samlingen vid djuret: de som kallats räknas tills kallelsen löpt ut, också de som inte hunnit ge sig av än (steg 9.9.3 och
// 12.1.59), men inte den som sover: hen väntas inte in; de som är framme är de på jakten inom samlas rutor från p. vanta: de andra är inte framme och p har inte väntat
// samlasTim timmar (j.samlas: när väntan började)
export function jaktSamlas(s: State, p: Person, j: { jagare?: number[]; kallTill?: number; samlas?: number }, act: string, samlas: number, samlasTim: number) {
  const alla = j.jagare!.map(id => byId(s, id)).filter((q): q is Person => !!q && q.health > 0 && (q.task?.act === act || vaken(q) && s.now < (j.kallTill ?? 0)));
  const med = alla.filter(q => q.task?.act === act && avst(q, p) <= samlas);
  return { alla, med, vanta: med.length < alla.length && s.now - (j.samlas ??= s.now) < samlasTim * HOUR };
}

// striden med ett rovdjur är slut (vargSlut och bjornSlut, steg 16.3.213): den av byborna som lever och blev svårt skadad
// (svartSkadad, samma mått som i krönikan) överlevde djuret, och de som såg det (vittnen: vakna och inom synhåll) är med om ett svagare tecken,
// en gång per strid. Den som själv överlevde har sitt eget tecken och får inte de andras
export function rovdjurOverlevt(s: State, kampar: readonly Kampe[]) {
  const klarade = kampar.filter(k => svartSkadad(k)).map(k => byId(s, k.pid)).filter((p): p is Person => !!p && alive(p));
  const fatt = new Set(klarade);
  for (const p of klarade) {
    tecken(s, p, 'overlevde', p.name);
    for (const q of vittnen(s, p)) if (!fatt.has(q)) { fatt.add(q); tecken(s, q, 'sagOverleva', p.name); }
  }
}
