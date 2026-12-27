import { balans } from './balans';
import { roofed } from './byggnad';
import { KROPP } from './folk';
import { heatAt } from './eld';
import { amountOf, blotAv, blotaHogar, dropSpot, stacksOf } from './lager';
import { HOUR_S, State } from './typer';
import { nederbord, temperature, vaderNu } from './vader';
import { stationerOf } from './stationer';
import { TORK_RAD } from './matlagning';

// ---------- blöt ved (steg 7.3.4) ----------
// Ved är antingen helt torr eller helt blöt, inga grader. En vedhög ute utan tak blir blöt efter en kort stund i regn och snö. Den
// torkar inte medan det regnar, och när regnet slutat torkar den efter en torktid, som går fortare under tak och nära elden och
// långsammare när det är kallt. Läggs blöt ved på en torr hög blir högen blöt (lager.ts). Blöt ved är svårare att tända och
// brinner fortare, och man tar torr ved först (takeFuel i eld.ts). På en torkställning ute står torkningen still medan det
// regnar eller snöar (steg 7.3.5): tiden fortsätter när det slutat
//
// Ur den långa kodkartan (steg 16.1.47):
// Den blöta veden (steg 7.3.4): regn och snö väter veden utan tak, torr ved tänds lättare, och veden torkar under tak
// (torkhuset och vedboden är vanliga hus sedan steg 9.2.137, byggplan.ts: åtgärden `omkringA` bygger huset runt
// torkställningarna eller lagerplatsen med veden).
export const BLOTVED = balans('blotved', {
  regnTim: 1, // så många timmar i regn innan en hög ute är blöt ...
  snoTim: 3, // ... och i snöfall
  torkTim: 24, // så många timmar det tar att torka ute när det inte regnar (ett dygn = ett år i spelet)
  takFart: 2, // under tak går det så här många gånger fortare ...
  eldFart: 4, // ... och nära en lägereld så här många gånger
  varmFran: 10, // grader där torkningen går i vanlig takt ...
  varmPer: 20, // ... och ändras så här många grader ger dubbelt så fort
  kallMin: 0.25, // aldrig långsammare än så här stor del
  brann: 0.5, // blöt ved brinner så här mycket fortare
  tand: 0.6, // finns bara blöt ved är chansen att tända så här stor del
});
// så stor del av torkningen en blöt hög hinner per timme när den torkar: fortare under tak och nära elden, långsammare när det är kallt
const torkVarme = (s: State) => Math.max(BLOTVED.kallMin, Math.pow(2, (temperature(s) - BLOTVED.varmFran) / BLOTVED.varmPer));
const torkTakt = (s: State, a: { x: number; y: number }, tak: boolean, varm: number) => (tak ? BLOTVED.takFart : 1) * (heatAt(s, a.x + 0.5, a.y + 0.5) > KROPP.eldNara ? BLOTVED.eldFart : 1) * varm / BLOTVED.torkTim;
// så många timmar i det regn eller den snö som faller tills en hög ute är blöt
const vatTim = (s: State) => vaderNu(s).sno ? BLOTVED.snoTim : BLOTVED.regnTim;
export function stepBlotVed(s: State, dtSec: number) {
  const h = dtSec / HOUR_S, nb = nederbord(s), vat = vatTim(s), varm = torkVarme(s);
  for (const a of stacksOf(s)) {
    if (a.k !== 'ved') continue;
    const tak = roofed(s, a.x, a.y);
    if (nb && !tak) {
      a.vat = (a.vat ?? 0) + h / vat; a.tork = undefined;
      if (a.vat >= 1) { a.blot = 1; a.vat = undefined; }
      continue;
    }
    a.vat = undefined;
    if (!a.blot) continue;
    a.tork = (a.tork ?? 0) + h * torkTakt(s, a, tak, varm);
    if (a.tork >= 1) { a.blot = undefined; a.tork = undefined; }
  }
  if (nb) for (const t of stationerOf(s)) if (t.tork?.length && !TORK_RAD[t.k]?.regn /* rökeriet arbetar i regn (TORK_RAD, matlagning.ts) */ && !roofed(s, t.x, t.y)) for (const q of t.tork) q.t += dtSec * 1000;
}
// så mycket torr ved byn har (k: det som ligger torrt av en annan sak; bara veden har blöta högar, steg 16.3.122), där frågan
// ställs: i förrådet (steg 12.1.55), eller inom räckhåll (iRackhall i lager.ts, steg 16.3.291)
export const torrVed = (s: State, k = 'ved') => Math.max(0, amountOf(s, k) - blotAv(s, k));
// så många timmar tills de blöta högarna torkat så att n till av slaget k är torrt, som vädret är nu (steg 16.3.559). Det som ligger ute
// i regn eller snö torkar inte
export function torrtOm(s: State, k: string, n: number) {
  const nb = nederbord(s), varm = torkVarme(s);
  const tid = blotaHogar(s, k).map(a => { const tak = roofed(s, a.x, a.y); return { n: a.n, t: nb && !tak ? Infinity : (1 - (a.tork ?? 0)) / torkTakt(s, a, tak, varm) }; }).sort((a, b) => a.t - b.t);
  for (const q of tid) if ((n -= q.n) <= 1e-9) return q.t;
  return Infinity;
}
// ... och så många timmar det som läggs in av slaget k nu är torrt, som vädret är: utan slut när det är uppehåll eller när det
// läggs under tak (steg 16.3.559)
export const blottOm = (s: State, k: string) => { if (!nederbord(s)) return Infinity; const q = dropSpot(s, k); return roofed(s, q.x | 0, q.y | 0) ? Infinity : vatTim(s); };
