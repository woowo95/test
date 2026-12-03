import { eldaForst } from './stationseld';
import { marknadByt } from './marknad';
import { Act, DAY, HOUR, MIN, Person, SEC, State, Task } from './typer';
import { LJUS, UPPSATT } from './ljus';
import { halvOf, newTing, tingOf } from './agande';
import { takeRecipe } from './behov';
import { BYN } from './egendom';
import { alive, byId, count, living } from './folk';
import { put } from './lager';
import { isForest, tileOf } from './mark';
import { GORS, borjaTool, minOf, nalFart, slitNal, taNal, toolDone } from './redskap';
import { fallTid } from './skog';
import { fartVid, startStation, tillbehorDef } from './stationer';
import { kunnaFart } from './kunna';
import { dorrDef } from './byggnad';
import { DRICKA_ACTS, TORST, drickMin, startSmalta } from './torst';
import { halGjort, halMin, halVakt } from './is';
import { ACTS, redskapTal } from './handlingar';
import { balans } from './balans';
import { vardTid } from './halsa';
import { startOdla } from './odling';

// ---------- påbörjat arbete (steg 1.5.14) ----------
// Ett redskap görs i ett enda arbete, men arbetet kan avbrytas (natten, toan, kylan). Det som inte blev klart blir en sak,
// ett påbörjat redskap (ett ting av slaget `paborjat` med `halv`, agande.ts): materialet tas när arbetet börjar, och det
// som är kvar av arbetet sparas. Bara den som började kan arbeta vidare på det. Det ägs och går i arv som andra saker och är
// värt vad materialet är värt. Medan ingen arbetar med det slits det fort (HALV_TID) och blir till sist sitt material igen,
// som tillhör den som äger det: ingenting går förlorat.
// Ett träd som någon har börjat fälla står kvar halvfällt (s.halvfallt), och vem som helst med yxa kan fälla det färdigt.
// Arbetstiden räknas från att man kommit fram, så att vägen dit inte äter av den. Handlingarna där ett redskap görs och vad
// de kan ge står i GORS (redskap.ts), som läser det ur saker.ts.
//
// Ur den långa kodkartan (steg 16.1.47):
// Det ägs, går i arv och är värt sitt material (`tingVarde` i varde.ts). Handlingarna där ett redskap görs är grupperna
// i `GORS` (redskap.ts, `GOR_ACTS`); ett nytt redskap blir en rad med `gors` i saker.ts. Arbetstiden räknas från att man
// kommit fram (`startWork`, `startsOnArrival`). Ett pass med redskap delas inte upp (steg 2.3.8): uppgiften har passets
// slut (`task.pass`), och när ett redskap är klart före det börjar man på ett till om byn vill ha fler (`nastaRedskap` i
// val.ts)
const PABORJAT = balans('paborjat', {
  halvDygn: 2, // så många dygn (år i spelet) håller ett påbörjat redskap när ingen arbetar med det
  gaTim: 1, // så många timmar går man högst till arbetet innan man väljer något annat
});
export const HALV_TID = PABORJAT.halvDygn * DAY;
export const GA_TID = PABORJAT.gaTim * HOUR;
export const GOR_ACTS = Object.keys(GORS) as Act[];
// handlingar där arbetstiden räknas från att man kommit fram: att göra ett redskap, de med framme i ACTS och att dricka (torst.ts)
export const startsOnArrival = (act: Act) => !!GORS[act] || !!ACTS[act]?.framme || DRICKA_ACTS.has(act);
const halvById = (s: State, id?: number) => id === undefined ? undefined : tingOf(s).find(t => t.id === id && t.halv);

// framme: arbeta vidare på det man har påbörjat, eller ta materialet och börja. Saknas materialet blir det inget.
// Vid en station med egen eld (örtköket, bakugnen, rökeriet) eldar man först, och brinner den inte blir det inget (steg 10.2.85)
export function startWork(s: State, p: Person, tk: Task) {
  const e = eldaForst(s, p, tk);
  if (e === false) { tk.until = s.now; return; }
  startWork0(s, p, tk);
  if (tk.act === 'marknad') marknadByt(s, p, tk); // den som kommer fram till marknaden byter med dem som redan står där (steg 15.1.22)
  if (e > 0) tk.until += e * MIN;
}
function startWork0(s: State, p: Person, tk: Task) {
  if (tk.act === 'station') { startStation(s, p, tk); return; } // en station byggs vidare där den står (stationer.ts)
  if (tk.act === 'odla') { startOdla(s, p, tk); return; } // på fältet (odling.ts)
  if (tk.act === 'ljus') { tk.until = s.now + LJUS.min * MIN; return; } // ett talgljus på bordet (ljus.ts)
  if (tk.act === 'uppsatt') { tk.until = s.now + UPPSATT.min * MIN; return; } // en uppsatt fackla (ljus.ts)
  if (tk.act === 'dorr') { tk.until = s.now + (dorrDef(tk.tool)?.min ?? 0) * MIN / kunnaFart(s, p, tk.act, tk.tool); return; } // en dörr i en öppning (bygg.ts)
  if (DRICKA_ACTS.has(tk.act)) { tk.until = s.now + drickMin(s, p, tk.act) * MIN; if (tk.act === 'dricka') halGjort(s, p, tk.tx, tk.ty); startSmalta(s, p, tk); return; } // att dricka (torst.ts); snön i en kruka vid elden (steg 10.2.50)
  if (tk.act === 'varda') { tk.until = s.now + vardTid(s, p, tk) * MIN; return; } // vården (halsa.ts)
  if (tk.act === 'vatten') { const hm = halMin(s, p, tk.tx, tk.ty); tk.until = s.now + TORST.fyllSek * SEC + hm * MIN; halVakt.lyss?.(tk, hm); halGjort(s, p, tk.tx, tk.ty); return; } // kärlet fylls (torst.ts), med hålet i isen (is.ts)
  if (tk.act === 'tillbehor') { tk.until = s.now + (tillbehorDef(tk.tool ?? '')?.min ?? 0) * MIN / kunnaFart(s, p, tk.act, tk.tool); return; } // ett tillbehör till en möbel (stationer.ts)
  if (tk.act === 'falla') { const i = tileOf(tk.tx, tk.ty); tk.until = s.now + Math.max(0, fallTid(s, i) / redskapTal('falla', tk.tool).fart - (s.halvfallt?.[i] ?? 0)); return; } // järnyxan fäller fortare (steg 12.2.6)
  // framme: arbetet tar sin tid från framkomsten, inte det som blev över av tiden för vägen dit; den som redan stod där står inte
  // och väntar (steg 9.2.130)
  if (tk.arbTid !== undefined && ACTS[tk.act]?.framme) { tk.until = s.now + tk.arbTid; tk.arbTid = undefined; return; }
  const ger = GORS[tk.act];
  if (!ger) return;
  let t = halvOf(s, p, ger);
  if (!t) {
    const k = borjaTool(s, p, tk.act, tk.tool); // slaget hen ska göra, när arbetet säger det (handelsvarorna, steg 10.5.13)
    if (!k) { tk.ref = undefined; tk.until = s.now; return; }
    t = newTing(s, 'paborjat', 1, p.id);
    t.halv = { gor: k, av: takeRecipe(s, p, k), kvar: minOf(k) * MIN, ag: p.id };
  } else count(s, 'fortsatt'); // byns statistik: arbete som avbröts och togs upp igen
  taNal(s, p, tk.act); // järnnålen tas i handen (steg 12.1.239)
  tk.ref = t.id; tk.until = s.now + t.halv!.kvar / fartVid(s, p, tk.act) / nalFart(s, p, tk.act) / kunnaFart(s, p, tk.act, t.halv!.gor); // och skickligheten (steg 13.9.8) // vid slöjdbänken lite fortare (stationer.ts), med järnnålen tre gånger så fort (steg 12.5.3)
}
// medan man arbetar: arbetet går framåt och det påbörjade slits inte
export function workHalf(s: State, p: Person, tk: Task, dtSec: number) {
  if (tk.act === 'falla') { const i = tileOf(tk.tx, tk.ty), h = (s.halvfallt ??= {}); h[i] = (h[i] ?? 0) + dtSec * SEC; return; }
  const t = halvById(s, tk.ref);
  if (!t) return;
  const f = fartVid(s, p, tk.act) * nalFart(s, p, tk.act) * kunnaFart(s, p, tk.act, t.halv!.gor); // skickligheten (steg 13.9.8)
  t.halv!.kvar = Math.max(0, t.halv!.kvar - dtSec * SEC * f); t.c = 1;
  tk.until = s.now + t.halv!.kvar / f; // sluttiden räknas ur farten just nu (steg 12.1.239)
}
// arbetet är klart: det påbörjade blir ett redskap (true)
export function finishHalf(s: State, p: Person, tk: Task) {
  const t = halvById(s, tk.ref);
  if (!t || !GORS[tk.act] || t.halv!.kvar > MIN) return false; // (arbetet är klart när tiden är slut; annars ligger det kvar)
  s.ting = tingOf(s).filter(q => q !== t);
  toolDone(s, p, t.halv!.gor);
  slitNal(s, p, tk.act); // järnnålen slits per plagg (steg 12.1.239)
  return true;
}
// varje timme: det som ingen arbetar med slits, och det som är utslitet blir sitt material igen hos ägaren.
// Halvfällda träd som inte längre står där glöms
export function stepPaborjat(s: State) {
  const iArbete = new Set(living(s).filter(q => q.task?.phase === 'do' && GORS[q.task.act]).map(q => q.task!.ref));
  for (const t of tingOf(s)) {
    if (!t.halv || iArbete.has(t.id)) continue;
    t.c -= HOUR / HALV_TID;
    if (t.c > 1e-9) continue;
    const o = byId(s, t.agare), agare = t.agare !== BYN && o && alive(o) ? t.agare : undefined;
    for (const [k, n] of Object.entries(t.halv.av)) if (n > 1e-9) put(s, k, n, agare !== undefined ? { [agare]: n } : undefined);
    t.c = 0; count(s, 'upplost');
  }
  if (tingOf(s).some(t => t.halv && t.c <= 1e-9)) s.ting = tingOf(s).filter(t => !t.halv || t.c > 1e-9);
  for (const k in s.halvfallt ?? {}) if (!isForest(s, +k)) delete s.halvfallt![+k];
}

