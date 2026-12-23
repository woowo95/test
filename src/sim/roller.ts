// Tre roller vid larm (steg 9.5.19, Hälsosystemet i detalj: Tre roller vid larm): när ett hot kommer delas byn i kämpar, hjälpare och
// gömda, ur ett värde av ålder, mod och hälsa (viljan, rovarVilja i rovare.ts) plus det hotet lägger till. Varje hot är en rad i
// LARMHOT med sina två gränser; vargarna och rövarna fyller i sina rader när allt är laddat. Rollen väljs när larmet går och väljs om
// när något händer (någon skadas eller dör, s.larmV) eller efter LARMROLL.giltig timmar, och syns i kortet
import { HOUR, MIN, Person, State, type Act } from './typer';
import { balans } from './balans';
import type { Larm } from './rykten';

export type LarmRoll = 'kampe' | 'hjalpare' | 'gomd';
export const ROLLNAMN: Record<LarmRoll, string> = { kampe: 'Kämpe', hjalpare: 'Hjälpare', gomd: 'Gömmer sig' };
// handlingen för varje roll (steg 16.3.128): samma handling mot alla hot, och hotet står i uppgiftens fält hot
export const ROLLACT: Record<LarmRoll, Act> = { kampe: 'forsvar', hjalpare: 'larmhjalp', gomd: 'gomma' };
export interface LarmHot { namn: string; plus: (s: State, p: Person) => number; kampe: () => number; hjalp: () => number; nara: (s: State, p: Person, l: Larm) => boolean /* hotet i larmet finns kvar (steg B.59) */ }
export const LARMHOT: Record<string, LarmHot> = {};
export const LARMROLL = balans("larmroll", { efter: 3 /* minuter som larmet bleknar på när hotet gått (steg B.59) */, giltig: 1, hotVikt: 60 /* hotet på en plats och på vägen dit (0–1) väger så många rutors väg (steg B.48) */ }); // en roll gäller så här många timmar innan den väljs om
// värdet (viljan att möta hotet) och vem som alls kan slåss (vuxenKan) sätts av rovare.ts, som de två hoten delar
export const viljaKrok = { vilja: (_s: State, _p: Person) => 0, kan: (_s: State, _p: Person) => true };
// hur stort hotet är från gänget p vet om (steg B.29, rovarHot i rovare.ts): 0 = inget, mot 1 när det är alldeles intill
// vag: hotet på platsen (x, y) och på vägen dit (steg B.48); plats: bara på platsen, där ett hus dämpar faran (steg 15.1.58)
export const hotKrok = { fara: (_s: State, _p: Person) => 0, vag: (_s: State, _p: Person, _x: number, _y: number) => 0, plats: (_s: State, _p: Person, _x: number, _y: number) => 0 };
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
// något har hänt (någon skadades eller dog): rollerna väljs om nästa gång de frågas
export const nyttILarmet = (s: State) => { s.larmV = (s.larmV ?? 0) + 1; };
export function rollVid(s: State, p: Person, hot: string): LarmRoll {
  const r = LARMHOT[hot], v = s.larmV ?? 0, l = p.larmRoll;
  if (l && l.hot === hot && l.v === v && s.now - l.t < LARMROLL.giltig * HOUR) return l.roll;
  const x = viljaKrok.vilja(s, p) + r.plus(s, p);
  const roll: LarmRoll = x >= r.kampe() ? 'kampe' : x >= r.hjalp() ? 'hjalpare' : 'gomd';
  p.larmRoll = { hot, roll, v, t: s.now };
  return roll;
}
// Hur länge ett larm varar (steg B.59): så länge hotet finns (hotets rad i LARMHOT), och några minuter till. En enda regel för alla hot, så att
// ingen går tillbaka till sitt medan hotet är kvar och ingen varnar igen för samma hot
export function larmGaller(s: State, p: Person, hot: string): Larm | undefined {
  const l = p.larm?.[hot];
  return l && !l.slut && (LARMHOT[hot].nara(s, p, l) || s.now - l.t < LARMROLL.efter * MIN) ? l : undefined;
}
// hotet har gått: larmet har bleknat och gäller inte nästa flock som kommer
export function larmBleknar(s: State, folk: Person[], hot: string) { for (const p of folk) { const l = p.larm?.[hot]; if (l && !l.slut && !larmGaller(s, p, hot)) l.slut = 1; } }
// rollen tas utan valet ur viljan (steg 16.3.184, Mod, hot och att ge upp): den som drog sig undan före första slaget och ropar på
// vänner blir hjälpare, som vid ett larm. hot = larmet rollen gäller (hotets rad i LARMHOT, eller larmet striden själv ropade).
// Svarar med handlingen för rollen
export function taRoll(s: State, p: Person, hot: string, roll: LarmRoll): Act {
  p.larmRoll = { hot, roll, v: s.larmV ?? 0, t: s.now };
  return ROLLACT[roll];
}
// rollen p har i ett larm som pågår nu (för kortet), annars undefined
export const larmRollNu = (s: State, p: Person) => p.larmRoll && s.now - p.larmRoll.t < LARMROLL.giltig * HOUR ? p.larmRoll : undefined;
