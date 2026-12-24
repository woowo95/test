// En teknik är värd det byn skulle kunna göra med den (steg 16.3.552, Förbättra är aldrig tom i fliken Människan). Arbetet där en teknik
// kan komma (raden tekArbete i val.ts) väger det bästa byn saknar som den öppnar, på samma skala som projekten: vikten × bristen, delat
// med kostnaden (vardeMed i projekt.ts). Projektet går inte att göra förrän någon kan tekniken, så arbetstimmarna som är kvar till den
// (radens tid, för den som kommit längst) hör till det det kostar. Registret TEKBRUK har en rad per system som tekniker öppnar något i, och varje system svarar
// för sitt: projekten med stationerna, husen, hagen och skyddet av fälten. En teknik öppnar något när ingen vuxen kan den och det går
// att göra med den men inte utan den. Den som inte öppnar något byn saknar står inte i svaret och väger som att pröva sig fram
// (VAL.forbForsok). Räknas en gång i timmen med byns behov (arbetsTimme i val.ts)
import { husTeknikVarde } from './byggplan';
import { ALDER, ageOf, living } from './folk';
import { garAttGora, type GarAttGora, type Om } from './gargora';
import { hageFattas } from './hage';
import { faltOf, harSkramma, harStaket, skadeVantas, staketRutor, type Falt } from './odling';
import { PROJEKT, PROJEKT_LIST, PROJEKT_TAL, bristAlla, receptKostnad, vardeMed } from './projekt';
import { RECEPT } from './recept';
import { SAKER } from './saker';
import { TEKNIK, canThink, hasMaterial, oppen, tidSatt } from './teknik';
import type { State } from './typer';
import { ARBETE } from './varde';

// ett system per rad: vad det bästa vore värt av det som bara tekniken t öppnar, 0 när den inte öppnar något byn saknar
export const TEKBRUK: Record<string, (s: State, G: GarAttGora, brist: Record<string, number>) => (t: string, till: number) => number> = {
  projekt: projektenOppnas,
  hus: s => (t, till) => husTeknikVarde(s, t, till),
  hage: s => avTeknik(RECEPT.staket.tek, till => vardeMed(s, PROJEKT.hage, hageFattas(s), till)),
  staket: s => avTeknik(RECEPT.staket.tek, till => bastaFalt(s, staketVarde, till)),
  fagelskramma: s => avTeknik(RECEPT.fagelskramma.tek, till => bastaFalt(s, skrammaVarde, till)),
};
const avTeknik = (tek: string, v: (till: number) => number) => (t: string, till: number) => t === tek ? v(till) : 0;
const bastaFalt = (s: State, v: (s: State, f: Falt, till: number) => number, till: number) => faltOf(s).reduce((m, f) => Math.max(m, v(s, f, till)), 0);

// det skyddet runt eller på fältet är värt, på samma skala som projekten: det av skörden som djuren annars väntas ta (skadeVantas i
// odling.ts) är det som står på spel (PROJEKT_TAL.spel per silver), delat med det som är kvar att göra. Ett tomt fält har inget att skydda
const faltSkydd = (s: State, f: Falt, slag: 'fagel' | 'hare', kostnad: number) => { let v = 0; for (let k = 0; k < f.n; k++) v += skadeVantas(s, f, k, slag); return PROJEKT_TAL.spel * v / Math.max(PROJEKT_TAL.minKostnad, kostnad); };
// staketet håller hararna ute
export function staketVarde(s: State, f: Falt, till = 0) {
  const kvar = staketRutor(s, f).filter(i => !harStaket(s, i)).length;
  return kvar ? faltSkydd(s, f, 'hare', kvar * receptKostnad(RECEPT.staket) + till * ARBETE) : 0;
}
// fågelskrämman håller fåglarna borta
export const skrammaVarde = (s: State, f: Falt, till = 0) => harSkramma(s, f) ? 0 : faltSkydd(s, f, 'fagel', receptKostnad(RECEPT.fagelskramma) + till * ARBETE);

// projekten och stationerna: det mest värda av det byn saknar som går att göra om någon kunde t. Ett projekt som bara görs vid en
// station tekniken ger räknas också (projektGar i gargora.ts). Det som inte har något recept men skaffas med ett arbete (virket) frågas som material
function projektenOppnas(s: State, G: GarAttGora, brist: Record<string, number>) {
  const gar = (k: string, om?: Om) => G.satten(k).length ? G.projektGar(k, om) : !!SAKER[k] && G.kan(k, Infinity, om);
  const stangda = PROJEKT_LIST.filter(k => brist[k] > 0 && !gar(k));
  return (t: string, till: number) => stangda.map(k => ({ k, v: vardeMed(s, PROJEKT[k], brist[k], till) })).filter(r => r.v > 0).sort((a, b) => b.v - a.v).find(r => gar(r.k, { id: `tek ${t}`, tek: t }))?.v ?? 0;
}

// vad var och en av teknikerna byn kan komma på i arbetet just nu är värd, med tre decimaler som bristen (brist = projektens, bristAlla)
export function teknikVarden(s: State, brist = bristAlla(s)): Record<string, number> {
  const byar = living(s).filter(p => !p.gast && ageOf(p, s.now) >= ALDER.uppfinner), G = garAttGora(s), ut: Record<string, number> = {};
  const nara = TEKNIK.filter(t => tidSatt(t) && !G.kanTeknik(t.id) && byar.some(p => canThink(p, t)) && oppen(s, t) && hasMaterial(s, t));
  if (!nara.length) return ut;
  const bruk = Object.values(TEKBRUK).map(f => f(s, G, brist));
  for (const t of nara) { const till = t.tid * (1 - Math.max(...byar.filter(p => canThink(p, t)).map(p => p.tek?.[t.id] ?? 0))), v = Math.round(Math.max(...bruk.map(f => f(t.id, till))) * 1000) / 1000; if (v > 0) ut[t.id] = v; }
  return ut;
}
