// Träningen (steg 15.5.1, Striden i detalj: Träningen). Träningsdockan och bågmålet är stationer under tekniken Träna strid
// (STATIONER i stationer.ts). Vid dockan tränar man Närstrid, vid bågmålet Träffsäkerhet. Att träna är ett arbete i ARBETEN
// (raden trana i val.ts), med poäng av hotet mot byn, seden Fejd och påbudet Mönstring. Ett pass gör inget färdigt: det är en
// stund, 30 minuter och upp till 30 till, eller tills man är trött. Träningen tröttar 1,5 gånger så mycket som annat tungt arbete (trott på raden trana i ACTS). Passet räknas när det är slut eller avbryts, med tiden sedan
// det började (raden träningen i TAKTER), och kommer eller går hersiren räknas passet fram till dess. Inom TRANA.hersirR rutor
// från en hersir som är skickligare än en själv växer färdigheten fortare. Vapnet och bågen slits per timme, och pilarna som
// missar går förlorade som slitage tills det blir en hel pil
import { balans } from './balans';
import { slitTing, tingOf } from './agande';
import { alive, byId, count, gjort, living } from './folk';
import { tingNas, amountOf, use } from './lager';
import { hotNu } from './forradsmal';
import { PAB, pabudGanger } from './styre';
import { hirdKrok } from './byggnader';
import { harStation, hirdHot, isKlar, stationById, stationDef, stationerOf, vidStation, type Station } from './stationer';
import { satBrist } from './stationfalt';
import { roomAt } from './byggnad';
import { coldOf, temperature, vaderNu } from './vader';
import { bynsMitt } from './omrade';
import { rnd } from './slump';
import { MANNISKOVAPEN, VAPEN, laraSlag, vanaAvTraning } from './strid';
import { rumTaggar } from './rum';
import { HOUR_S, MIN, Person, State, Task, type Skill } from './typer';
import { ova } from './folk';
import { RELT, narmare } from './relationer';
import { rivalFlit } from './ekonomi';

export const TRANA = balans('trana', {
  tim: 0.25, // så mycket färdighet en timme träning ger vid färdigheten 0 (mindre ju skickligare man är, ovning i folk.ts)
  passMin: 30, passMer: 30, // ett pass är så många minuter och upp till så många till
  trott: 0.25, // passet slutar när vilan är så här låg
  hersirR: 5, // inom så många rutor från en skickligare hersir växer färdigheten fortare ...
  hersirMer: 0.5, hersirDiv: 20, // ... 1 + hersirMer × skillnaden i färdighet / hersirDiv gånger så fort
  platser: 2, // så många tränar samtidigt vid en docka eller ett bågmål
  bana: 6, // skjutbanan: skytten står så här många rutor från bågmålet
  pilTim: 0.4, // så många pilar per timme går förlorade vid bågmålet (slitage tills det blir en hel pil)
  slitTim: 1 / 80, // vapnet och bågen slits så här mycket per timme (som på jakten: 80 timmar)
  // poängen för raden trana i ARBETEN: vikten gånger lusten, och lusten är bas i fred, och mer med hotet och Fejd (gånger Mönstring)
  vikt: 1, bas: 0.05, hot: 0.6, fejd: 0.3,
  uteKallt: 8, // när det regnar eller är kallt är en station ute så här många rutor längre bort i valet av station
  gang: 0.02, // så mycket mindre värd är en station för varje ruta dit
});

// hersiren (steg 15.4.2): ministern hersir, när hen lever
export const hersirNu = (s: State): Person | undefined => { const id = s.styre?.ministrar?.hersir; const p = id === undefined ? undefined : byId(s, id); return p && alive(p) ? p : undefined; };
// byns lust att träna, 0 till 1: lite i fred, mer med hotet och seden Fejd, och hersirens påbud Mönstring gör den större
export const tranaLust = (s: State) => Math.min(1, (TRANA.bas + TRANA.hot * hotNu(s) + TRANA.fejd * Math.max(0, s.seder.v.fejd ?? 0)) * pabudGanger(s, 'monstring', PAB.monstring));
// hirdhuset är så många gånger så akut med hersirens påbud Bygg hirdhus (byggnader.ts, steg 15.5.3)
hirdKrok.ganger = s => pabudGanger(s, 'hirdhus', 1);
// träningsdockan och bågmålet efter byns lust att träna, när byn inte har en (steg 15.5.1, 16.3.157)
satBrist({ docka: (s, k) => harStation(s, k) ? 0 : tranaLust(s), bagmal: (s, k) => harStation(s, k) ? 0 : tranaLust(s) });
hirdHot.f = s => hotNu(s); // fler vapenställ när hotet är stort (stationer.ts, steg 15.5.2) // byn vill ha en docka och ett bågmål efter lusten (forradsmal.ts)

// vad stationen tränar (STATIONER.trana)
export const tranarVid = (t: Station): Skill | undefined => stationDef(t.k)?.trana;
const tranare = (s: State, t: Station, utom?: Person) => living(s).filter(q => q !== utom && q.task?.act === 'trana' && q.task.ref === t.id).length;
export const tranaStationer = (s: State) => stationerOf(s).filter(t => isKlar(t) && !!tranarVid(t));
// alla platser är tagna (raden har sina arbetare): samma mjuka tak som annat arbete
export const tranaFull = (s: State, p: Person) => { const st = tranaStationer(s); return st.reduce((n, t) => n + tranare(s, t, p), 0) >= st.length * TRANA.platser; };

// bågen p tränar med: sin egen eller byns, som inte någon annan har
const bageFor = (s: State, p: Person) => tingOf(s).find(o => o.k === 'bage' && !o.halv && (o.hos === p.id || o.hos === undefined && o.lass === undefined && tingNas(s, o)));
const pilarFinns = (s: State) => amountOf(s, 'pilar') >= 1;
const daligtVader = (s: State) => vaderNu(s).nb > 0 || coldOf(temperature(s)) > 0;
// stationen p tränar vid: den där övningen ger mest, närmast, och under tak när det regnar eller är kallt
export function tranaVal(s: State, p: Person): { t: Station; spot: { x: number; y: number }; sk: Skill } | undefined {
  let bast: { t: Station; spot: { x: number; y: number }; sk: Skill } | undefined, bv = -Infinity;
  const ute = daligtVader(s);
  for (const t of tranaStationer(s)) {
    const sk = tranarVid(t)!;
    if (sk === 'traff' && (!bageFor(s, p) || !pilarFinns(s))) continue; // utan båge och pilar går det inte att skjuta
    const n = tranare(s, t, p), spot = tranaSpot(s, t, n), d = Math.hypot(spot.x - p.x, spot.y - p.y) + (ute && !roomAt(s, spot.x, spot.y) ? TRANA.uteKallt : 0);
    const v = (1 - (p.skill[sk] ?? 0) / 21) - TRANA.gang * d - (n >= TRANA.platser ? 1 : 0);
    if (v > bv) { bv = v; bast = { t, spot, sk }; }
  }
  return bast;
}
// platsen vid stationen: framför dockan, och vid bågmålet i skjutbanans ände, mot byn
function tranaSpot(s: State, t: Station, n: number) {
  const v = vidStation(t), sida = (n % TRANA.platser) - (TRANA.platser - 1) / 2;
  if (tranarVid(t) !== 'traff') return { x: v.x + sida * 0.6, y: v.y };
  const m = bynsMitt(s), dx = m.x - t.x, dy = m.y - t.y, l = Math.hypot(dx, dy) || 1;
  return { x: t.x + 0.5 + dx / l * TRANA.bana - dy / l * sida, y: t.y + 0.5 + dy / l * TRANA.bana + dx / l * sida };
}
// p är inte för trött för att träna: passet slutar när hen är det, och valet (raden trana i val.ts) frågar samma sak
export const orkarTrana = (p: Person) => p.rest > TRANA.trott;
// passets längd: 30 minuter och upp till 30 till
export const tranaPass = (s: State, p: Person) => (TRANA.passMin + rnd(s, 'val', p) * TRANA.passMer) * MIN;

// hur många gånger fortare p tränar nu: inom hersirR rutor från en skickligare hersir
export function hersirFakt(s: State, p: Person, sk: Skill) {
  const h = hersirNu(s);
  if (!h || h === p || Math.hypot(h.x - p.x, h.y - p.y) > TRANA.hersirR) return 1;
  return 1 + TRANA.hersirMer * Math.max(0, (h.skill[sk] ?? 0) - (p.skill[sk] ?? 0)) / TRANA.hersirDiv;
}
// medan p tränar (MEDAN i steg.ts): bara tiden räknas på passet (Person.tranaPass), och passet slutar när hen är trött.
// Passet ligger på personen, så att det som tränats räknas också när uppgiften byts mitt i (raden träningen i TAKTER)
export function tranaSteg(s: State, p: Person, t: Task, dtSec: number) {
  if (t.prog === undefined) { // ett nytt pass: ett gammalt som avbröts räknas först
    if (p.tranaPass) tranaRakna(s, p);
    const st = stationById(s, t.ref), sk = (st && tranarVid(st)) ?? 'narstrid';
    t.prog = 0; p.tranaPass = { h: 0, r: 0, sk, f: hersirFakt(s, p, sk) };
  }
  t.prog += dtSec / HOUR_S;
  if (p.tranaPass) p.tranaPass.h += dtSec / HOUR_S * rivalFlit(p, t.act); // den som har en rival i yrket hinner mer på samma tid, och sliter och skjuter bort lika mycket mer (steg 16.3.320)
  if (!orkarTrana(p)) t.until = s.now;
}
// räknar passet fram till nu: färdigheten, stridsvanan (steg 15.5.4), slitaget och pilarna
export function tranaRakna(s: State, p: Person, slut = true) {
  const pa = p.tranaPass;
  if (!pa) return;
  const h = pa.h - pa.r, sk = pa.sk;
  pa.r = pa.h;
  if (slut) p.tranaPass = undefined;
  if (h > 0) {
    ova(s, p, sk, TRANA.tim * h * pa.f);
    vanaAvTraning(p, h);
    const vapen = tingOf(s).find(o => o.hos === p.id && (sk === 'traff' ? o.k === 'bage' : (MANNISKOVAPEN as readonly string[]).includes(o.k) && !(VAPEN as Record<string, { kast?: unknown }>)[o.k]?.kast));
    if (vapen) slitTing(s, vapen, TRANA.slitTim * h);
    if (sk === 'traff') {
      s.pilSlit = (s.pilSlit ?? 0) + TRANA.pilTim * h;
      // pilarna som går sönder vid bågmålet är byns och slits som byns (s.pilSlit), inte något skytten tar ur förrådet där hen står
      // när passet räknas (det kan räknas i efterhand, när hen redan gått därifrån)
      while (s.pilSlit >= 1 && pilarFinns(s)) { use(s, undefined, 'pilar', 1, true); s.pilSlit -= 1; count(s, 'pilarTranade'); }
      if (!pilarFinns(s) && p.task?.act === 'trana') p.task.until = Math.min(p.task.until, s.now); // utan pilar går det inte att skjuta
    }
    count(s, 'tranaTim', h); count(s, sk === 'traff' ? 'tranaTraff' : 'tranaNarstrid', h);
  }
  if (!slut) pa.f = hersirFakt(s, p, sk);
}
// när passet är klart (KLAR i steg.ts)
export function tranaKlar(s: State, p: Person) {
  const h = p.tranaPass?.h ?? 0, st = stationById(s, p.task?.ref);
  tranaRakna(s, p); gjort(s, p, 'tranat');
  // de som tränar nära varandra kommer varandra lite närmare (steg 16.1.132)
  if (h > 0) for (const q of living(s)) if (q !== p && q.task?.act === 'trana' && Math.hypot(q.x - p.x, q.y - p.y) <= RELT.tranaNara) narmare(s, p, q, 'tranat', RELT.tranaOp);
  // de svåra slagen (steg 15.5.8) lärs när passet vid dockan i hirdhuset är klart, av de andra som tränar där
  const r = st && tranarVid(st) === 'narstrid' ? roomAt(s, st.x, st.y) : undefined;
  if (r && h > 0 && rumTaggar(s, r).has('hirdhus')) {
    const andra = living(s).filter(q => q !== p && q.task?.act === 'trana' && (() => { const o = stationById(s, q.task!.ref); return !!o && roomAt(s, o.x, o.y) === r; })());
    laraSlag(s, p, h * 60, andra);
  }
}
// raden träningen i TAKTER: ett pass som avbrutits räknas fram till dit det kom, och den som fått eller förlorat hersiren nära
// räknas fram till nu
export function tranaTakt(s: State) {
  for (const p of living(s)) {
    const pa = p.tranaPass;
    if (!pa) continue;
    if (p.task?.act !== 'trana' || p.task.prog === undefined) tranaRakna(s, p);
    else if (hersirFakt(s, p, pa.sk) !== pa.f) tranaRakna(s, p, false);
  }
}
