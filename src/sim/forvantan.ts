// Förväntningarna på rummen (steg 14.1.3, Byggsystemet: Rummens finhet). Var och en förväntar sig en finhet av rummet där hen
// sover eller äter, efter sin rikedom och ställning (ämbete och kändhet). Ett rum under förväntan ger en dålig tanke, ett över
// en god. Räknas i timmen efter rummens finhet och sparas hos personen (p.finForv)
import { balans } from './balans';
import { ALDER, ageOf, alive, byId, living } from './folk';
import { prastOf } from './kult';
import { finhetAv, FINHET } from './rum';
import { rumNyckel } from './byggnader';
import type { Rum } from './byggnad';
import { ryktbarhet } from './rykten';
import { clamp } from './slump';
import { tanke } from './tankar';
import { troOf } from './religion';
import { troshusAv } from './troshus';
import type { Person, State } from './typer';

export const FORVANTAN = balans('forvantan', {
  grund: 0.2, // vad den som äger vanligt mycket och ingen känner förväntar sig
  rik: 0.08, rikNormal: 150, // varje fördubbling av rikedomen lägger till så här mycket, räknat från så här mycket silvers värde
  ledare: 0.15, prast: 0.08, // ämbetena
  kand: 0.1, kandFull: 10, // kändheten: hur starkt byn minns en (ryktbarhet), full vid så här mycket
  rang: 0.1, // seden Rang (steg 15.3.5): i en by helt åt Envälde förväntar sig var och en så här mycket mer, helt åt Folkstyre (lika värde) så mycket mindre
  min: 0.05, max: 0.8,
  tanke: 0.3, // så mycket (humör) väger en hel finhet över eller under förväntan
  minst: 0.05, // en skillnad mindre än så här märks inte
  pris: 0.5, // ett hus med finheten 1 över det vanliga är värt så här mycket mer
  // rummets brist på finhet (steg 16.3.2): skillnaden under förväntan gånger timmarna samlas per rum och glöms på så här många
  // timmar (ett dygn, ett år i spelet) ...
  bristTim: 24,
  brist: 3, // ... och lusten efter att göra rummet finare är så här mycket gånger det samlade talet / bristTim, högst 1
});
export function forvantanAv(s: State, p: Person): number {
  const tr = troOf(s, p.tro);
  const stallning = (s.styre?.ledare === p.id && alive(p) ? FORVANTAN.ledare : 0) + (tr && prastOf(s, tr) === p ? FORVANTAN.prast : 0) + FORVANTAN.kand * Math.min(1, ryktbarhet(s, p.id).r / FORVANTAN.kandFull);
  const rang = FORVANTAN.rang * clamp(s.seder.v.rang ?? 0, -1, 1); // byns sed Rang (steg 15.3.5)
  return clamp(FORVANTAN.grund + FORVANTAN.rik * Math.log2(Math.max(1, p.forv?.w ?? FORVANTAN.rikNormal) / FORVANTAN.rikNormal) + stallning + rang, FORVANTAN.min, FORVANTAN.max);
}
// var timme: vad var och en förväntar sig. Barnen har den av föräldrarna (den som förväntar sig mest)
export function forvantanTimme(s: State, dt = 3600) {
  // rummens brist glöms: varje tal gånger exp(-timmarna / bristTim), och ett tal under 0,001 tas bort
  if (s.rumBrist) { const f = Math.exp(-dt / 3600 / FORVANTAN.bristTim); for (const k in s.rumBrist) { const v = s.rumBrist[k] * f; if (v < 0.001) delete s.rumBrist[k]; else s.rumBrist[k] = v; } }
  const folk = living(s), barn: Person[] = [];
  for (const p of folk) if (ageOf(p, s.now) >= ALDER.vuxen) p.finForv = forvantanAv(s, p); else barn.push(p);
  for (const p of barn) { const f = [p.mother, p.father].map(id => byId(s, id)?.finForv).filter((x): x is number => x !== undefined); p.finForv = f.length ? Math.max(...f) : FORVANTAN.grund; }
}
// den som sover eller äter i rummet (eller ber och firar i trons hus), dtSec sekunder sedan sist
export function forvantanTanke(s: State, p: Person, r: Rum, dtSec: number) {
  const f = finhetAv(s, r);
  if (f === undefined || p.finForv === undefined) return;
  const d = f - p.finForv;
  if (Math.abs(d) >= FORVANTAN.minst) tanke(p, d > 0 ? 'rumFint' : 'rumEnkelt', s.now, { v: d * FORVANTAN.tanke });
  if (-d >= FORVANTAN.minst) { const k = rumNyckel(r), m = s.rumBrist ??= {}; m[k] = (m[k] ?? 0) - d * dtSec / 3600; } // rummets brist (steg 16.3.2)
}
// är r ett rum i ett färdigt hus för p:s tro?
export const iTroshus = (s: State, p: Person, r: Rum) => { const tr = troOf(s, p.tro); return !!tr && r.hus !== undefined && troshusAv(s, tr).some(h => h.klar && h.id === r.hus); };
// hur mycket rummet r behöver bli finare (steg 16.3.2): 0 till 1, och 0 när det inte märks
export function finBrist(s: State, r: Rum) {
  const v = s.rumBrist?.[rumNyckel(r)];
  const b = v === undefined ? 0 : Math.min(1, FORVANTAN.brist * v / FORVANTAN.bristTim);
  return b < FORVANTAN.minst ? 0 : b;
}
// finheten i husets pris (byggplan.ts): 1 för ett vanligt hus
export const finhetPris = (finhet: number | undefined) => finhet === undefined ? 1 : 1 + FORVANTAN.pris * (finhet - FINHET.vanlig);
