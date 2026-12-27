// Tre roller vid larm (steg 9.5.19, Hälsosystemet i detalj: Tre roller vid larm): när ett hot kommer delas byn i kämpar, hjälpare och
// gömda, ur ett värde av ålder, mod och hälsa (viljan, rovarVilja i rovare.ts) plus det hotet lägger till. Varje hot är en rad i
// LARMHOT med sina två gränser; vargarna, rövarna och björnen fyller i sina rader när allt är laddat. Rollen väljs när larmet går och väljs om
// när något händer (någon skadas, faller eller dör, s.larmV) eller efter LARMROLL.giltig timmar, och syns i kortet
import { HOUR, MIN, Person, State, type Act } from './typer';
import { balans } from './balans';
import type { Larm } from './rykten';

export type LarmRoll = 'kampe' | 'hjalpare' | 'gomd';
export const ROLLNAMN: Record<LarmRoll, string> = { kampe: 'Kämpe', hjalpare: 'Hjälpare', gomd: 'Gömmer sig' };
// handlingen för varje roll (steg 16.3.128): samma handling mot alla hot, och hotet står i uppgiftens fält hot
export const ROLLACT: Record<LarmRoll, Act> = { kampe: 'forsvar', hjalpare: 'larmhjalp', gomd: 'gomma' };
export interface LarmHot {
  namn: string; ord: string; // ord: hotet först i skälet ("Vargar är nära")
  plus: (s: State, p: Person) => number; kampe: () => number; hjalp: () => number;
  vager?: (s: State, p: Person) => { plus: number; mot?: number }; // plus och hotets kraft mot dem som står med p (fara), räknade i samma vägning (steg 16.3.531)
  vet?: (s: State, p: Person) => number; // hur många p vet att hotet är: ser hen att de är fler eller färre än hen trodde väljs rollen om (steg 16.3.481)
  nara: (s: State, p: Person, l: Larm) => boolean; // hotet i larmet finns kvar (steg B.59)
  // ett hot som ropas innan det är så nära att det ger roller (steg 16.3.191): när det senast var nära, som minuterna efter hotet räknas
  // från i stället för från ropet, och så många timmar den som hört ropet minns det, så att hen tar sin roll om hotet kommer nära senare
  senast?: (s: State) => number | undefined; minns?: () => number;
  varnar?: true; // den som vet om hotet varnar de andra innan hen gör något annat (steg 10.1.12)
  // så mycket hotet väger i valet (steg 16.3.531, Att se dem): hur nära det är (0 till 1) gånger dess kraft delat med kraften hos dem som står med
  // p, högst 1. Ett hot som är lika starkt som de egna eller starkare väger bara efter hur nära det är
  fara: (s: State, p: Person) => number;
  jagar?: (s: State, p: Person) => boolean; // p är kallad att jaga hotet nu och går dit i stället för att vänta på det (steg 16.3.191)
}
export const LARMHOT: Record<string, LarmHot> = {};
export const LARMROLL = balans("larmroll", { efter: 3 /* minuter som larmet bleknar på när hotet gått (steg B.59) */, giltig: 1, hotVikt: 60 /* hotet på en plats och på vägen dit (0–1) väger så många rutors väg (steg B.48) */ }); // en roll gäller så här många timmar innan den väljs om
// värdet (viljan att möta hotet) och vem som alls kan slåss (vuxenKan) sätts av rovare.ts, som de två hoten delar
// modet att gå fram till en vän som ligger och blöder utan hjälp (steg 16.3.371, vardMod i kartstrid.ts): hur mycket, och till vem
export const vardModKrok: { mod: (s: State, p: Person) => { plus: number; vem?: number } } = { mod: () => ({ plus: 0 }) };
// flytt: så mycket mindre vill den som nyss flytt eller gett upp i en strid, vilket hotet än är (gavSigAvdrag, steg 16.3.372)
export const viljaKrok = { vilja: (_s: State, _p: Person) => 0, kan: (_s: State, _p: Person) => true, flytt: (_s: State, _p: Person) => 0 };
// hur stort ett hot är (satt i rovare.ts): 0 = inget, mot 1 när det är alldeles intill
// nara: hur nära hotet på platsen at är p, eller byn när p är i den (steg B.29)
// vag: hotet på platsen (x, y) och på vägen dit (steg B.48); plats: bara på platsen, där ett hus dämpar faran (steg 15.1.58)
export const hotKrok = { nara: (_s: State, _p: Person, _at: { x: number; y: number }) => 0, vag: (_s: State, _p: Person, _x: number, _y: number) => 0, plats: (_s: State, _p: Person, _x: number, _y: number) => 0 };
// platsen som väljs av den som inte slåss (gömslet, väntplatsen, vården): vägen dit och hotet på den (steg B.48)
export const vagMedHot = (s: State, p: Person, at: { x: number; y: number }) => Math.hypot(at.x - p.x, at.y - p.y) + LARMROLL.hotVikt * hotKrok.vag(s, p, at.x, at.y);
export function tryggast<T extends { x: number; y: number }>(s: State, p: Person, platser: T[]): T | undefined {
  let bast: T | undefined, bd = Infinity;
  for (const at of platser) { const d = vagMedHot(s, p, at); if (d < bd) { bd = d; bast = at; } }
  return bast;
}
// de farliga på kartan (steg 16.3.485, Undsättningen): en rad per sorts fara, som systemets egen fil fyller i. Raden svarar med var de är
// som p vet om nu: hen ser dem, eller har hört larmet eller fått det berättat, eller minns att hen nyss sett dem (minns). En ny fara är
// en ny rad
export interface Farlig { x: number; y: number; namn: string /* i bestämd form, till skälet: "björnen" */; mot?: number[] /* de den slåss med eller jagar nu (id) */; anfall: number /* så nära (rutor) den anfaller någon, ur farans egna tal; 0 = den anfaller ingen som den är nu. Hur långt bort man håller sig räknas ur det (hallAvst i strid.ts) */ }
export const FARLIGA: Record<string, (s: State, p: Person, minns: boolean) => Farlig[]> = {};
export const farligaFor = (s: State, p: Person, minns: string[] = []) => Object.keys(FARLIGA).flatMap(k => FARLIGA[k](s, p, minns.includes(k)).map(f => ({ ...f, k })));
// något har hänt (någon skadades, föll eller dog): rollerna väljs om nästa gång de frågas
export const nyttILarmet = (s: State) => { s.larmV = (s.larmV ?? 0) + 1; };
export function rollVid(s: State, p: Person, hot: string): LarmRoll {
  const r = LARMHOT[hot], v = s.larmV ?? 0, l = p.larmRoll, n = r.vet?.(s, p);
  if (l && l.hot === hot && l.v === v && l.n === n && s.now - l.t < LARMROLL.giltig * HOUR) return l.roll;
  const egen = viljaKrok.vilja(s, p) - viljaKrok.flytt(s, p), w = r.vager?.(s, p) ?? { plus: r.plus(s, p), mot: undefined }, x = egen + w.plus;
  let roll: LarmRoll = x >= r.kampe() ? 'kampe' : x >= r.hjalp() ? 'hjalpare' : 'gomd', vard: number | undefined;
  // den som annars gömmer sig kan ta mod till sig när en vän ligger utan hjälp (steg 16.3.371). Tillägget räknas bara mot hjälparens gräns
  // och hen går dit för att bära undan, inte för att slåss: att sidorna är ojämna (radens plus under noll) räknas inte emot det, annars
  // skrämmer vännens fall mer än det drar, eftersom hen då också fattas i raden
  if (roll === 'gomd') { const m = vardModKrok.mod(s, p); if (m.plus > 0 && Math.max(x, egen) + m.plus >= r.hjalp()) { roll = 'hjalpare'; vard = m.vem; } }
  p.larmRoll = { hot, roll, v, t: s.now, ...(n !== undefined ? { n } : {}), ...(vard !== undefined ? { vard } : {}), ...(w.mot !== undefined ? { mot: w.mot } : {}) };
  return roll;
}
// Hur länge ett larm varar (steg B.59): så länge hotet finns (hotets rad i LARMHOT), och några minuter till. En enda regel för alla hot, så att
// ingen går tillbaka till sitt medan hotet är kvar och ingen varnar igen för samma hot
export function larmGaller(s: State, p: Person, hot: string): Larm | undefined {
  const l = p.larm?.[hot], r = LARMHOT[hot];
  return l && !l.slut && (r.nara(s, p, l) || s.now - (r.senast ? r.senast(s) ?? -Infinity : l.t) < LARMROLL.efter * MIN) ? l : undefined;
}
// hotet har gått: larmet har bleknat och gäller inte nästa flock som kommer. Den som minns ropet (minns) gör det från ropet eller från att hotet
// senast var nära
const minnsHot = (s: State, hot: string, l: Larm) => { const r = LARMHOT[hot]; return !!r.minns && s.now - Math.max(l.t, r.senast?.(s) ?? -Infinity) < r.minns() * HOUR; };
export function larmBleknar(s: State, folk: Person[], hot: string) { for (const p of folk) { const l = p.larm?.[hot]; if (l && !l.slut && !larmGaller(s, p, hot) && !minnsHot(s, hot, l)) l.slut = 1; } }
// rollen tas utan valet ur viljan (steg 16.3.184, Mod, hot och att ge upp): den som drog sig undan före första slaget och ropar på
// vänner blir hjälpare, som vid ett larm. hot = larmet rollen gäller (hotets rad i LARMHOT, eller larmet striden själv ropade).
// Svarar med handlingen för rollen
export function taRoll(s: State, p: Person, hot: string, roll: LarmRoll): Act {
  const n = LARMHOT[hot]?.vet?.(s, p);
  p.larmRoll = { hot, roll, v: s.larmV ?? 0, t: s.now, ...(n !== undefined ? { n } : {}) };
  return ROLLACT[roll];
}
// rollen p har i ett larm som pågår nu (för kortet), annars undefined
export const larmRollNu = (s: State, p: Person) => p.larmRoll && s.now - p.larmRoll.t < LARMROLL.giltig * HOUR ? p.larmRoll : undefined;
