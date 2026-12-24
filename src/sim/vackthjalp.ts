// ---------- hjälp på en plats i den väckta byn (steg 11.13.23 och 16.3.359, Flera samhällen: Uppdragen i tal) ----------
// Ett sällskap som kommer för att hjälpa en by stannar några dygn (UPPDRAGTAL.hjalpDygn) och arbetar i den väckta byn. Det byn
// behöver hjälp med är rader i registret HJALPARBETEN: bygget, skörden och försvaret. Varje rad säger hur stort byns behov är just
// nu (0–1), vad besökaren kan göra och hur hen gör det. Besökaren väljer det arbete där behovet är störst bland dem hen kan göra
// något i, gör det tills det är klart (inget kvar att göra, eller vaktens runda gången) och väljer sedan igen. Bygget: den
// närmaste delen av ett hus byn börjat på, med materialet ur byns förråd, byggd som av en bybo (workOn i bygg.ts). Skörden: den
// närmaste mogna rutan, skördad som av en bybo (skordaAt i odling.ts), åt fältets ägare. Försvaret: en runda runt byn som byns
// vakter (vakt.ts), och anfalls byn går vakten in i striden på byns sida (kartstrid.ts). Timmarna i alla arbetena räknas, och när
// sällskapet vänder avgör de om hjälpen är given (hjalpSlut i resa.ts). Den som sover eller är på väg till arbetet arbetar inte
import { balans } from './balans';
import { type Akut, BYGGNADER, type Byggnad, Fn } from './byggnader';
import { bitsOf, housesOf, Hus } from './byggnad';
import { bitItem, deliver, needOf, workOn } from './bygg';
import { planeraHus } from './byggplan';
import { amountOf, use } from './lager';
import { gaMot, ROVARE } from './rovare';
import { alive, byId, count, living } from './folk';
import { kanGa, vuxenKan } from './halsa';
import { kartStridAv, kartStridMed, kartStrider } from './kartstrid';
import { mogenAndel, mogenNara, skordaAt } from './odling';
import { LARM } from './rykten';
import { rnd } from './slump';
import { starKvar } from './strid';
import { isLight } from './tid';
import { punkt, VAKT } from './vakt';
import { vaktBrist } from './val';
import { type Act, HOUR_S, MIN, type Person, SEC, State } from './typer';

export const VACKTHJALP = balans('vackthjalp', {
  nara: 1.5, // så nära arbetet står den som hjälper (rutor)
  provaMin: 30, // ett arbete dit ingen väg fanns prövas igen efter så här många minuter
});

// bygget byn behöver hjälp med: ett hus som inte är färdigt, annars det byn behöver mest, som planeras nu
export function hjalpBygge(b: State): Hus | undefined {
  const ofardig = ofardiga(b)[0];
  if (ofardig) return ofardig;
  let bast: { fn: Fn; a: Akut } | undefined;
  for (const fn of Object.keys(BYGGNADER) as Fn[]) { const r: Byggnad = BYGGNADER[fn]; if (!r.akut) continue; const a = r.akut(b); if (a.v > (bast?.a.v ?? 0)) bast = { fn, a }; }
  return bast ? planeraHus(b, bast.fn, bast.a) : undefined;
}
const ofardiga = (b: State) => housesOf(b).filter(h => h.klar === undefined && bitsOf(b).some(q => q.hus === h.id && q.b < 1));

// bygget: den närmaste delen som inte är byggd och som har sitt material, eller som byns förråd har materialet till i hela saker
const fattas = (b: State, q: Bit) => { const k = bitItem(q), n = Math.ceil(needOf(q) - 1e-9); return k && n > 0 && amountOf(b, k) < n; };
type Bit = ReturnType<typeof bitsOf>[number];
function naraBit(b: State, p: Person) {
  const hus = new Set(ofardiga(b).map(h => h.id));
  let bit: Bit | undefined, bd = Infinity;
  if (hus.size) for (const q of bitsOf(b)) if (q.hus !== undefined && hus.has(q.hus) && q.b < 1) { const d = Math.hypot(q.x + 0.5 - p.x, q.y + 0.5 - p.y); if (d < bd && !fattas(b, q)) { bd = d; bit = q; } }
  return bit;
}
function bygg(b: State, p: Person, dtSec: number, t0: number): Gjort {
  const bit = naraBit(b, p);
  if (!bit) return 'klar';
  const v = dit(b, p, bit.x + 0.5, bit.y + 0.5, dtSec, t0);
  if (v) return v;
  const n = Math.ceil(needOf(bit) - 1e-9);
  if (n > 0) { use(b, undefined, bitItem(bit)!, n, true); deliver(bit, n, false); }
  if (workOn(b, p, bit, dtSec)) count(b, 'hjälpen byggde');
  return 'arbetar';
}
// skörden: den närmaste mogna rutan
function skorda(b: State, p: Person, dtSec: number, t0: number): Gjort {
  const m = mogenNara(b, p);
  if (!m) return 'klar';
  const v = dit(b, p, m.x, m.y, dtSec, t0);
  if (v) return v;
  skordaAt(b, p, dtSec, VACKTHJALP.nara);
  return 'arbetar';
}
// försvaret: striden på byns sida när någon anfaller byn, annars en runda med byns vakters stopp (punkt i vakt.ts)
function vakta(b: State, p: Person, dtSec: number, t0: number): Gjort {
  const g = p.gast!, h = iFara(b, p);
  if (h) {
    if (h.d < ROVARE.moter) kartStridMed(b, h.g, p, 0); else gaMot(b, p, h.x, h.y, dtSec, t0);
    return 'arbetar';
  }
  const nasta = (i: number, kvar: number) => { const at = punkt(b, i % VAKT.punkter); g.runda = { i: i % VAKT.punkter, kvar, x: at.x, y: at.y }; };
  if (!g.runda) nasta(Math.floor(rnd(b, 'vakt', p) * VAKT.punkter), VAKT.punkter);
  const r = g.runda!;
  if (r.till === undefined) {
    const kvar = gaMot(b, p, r.x, r.y, dtSec, t0);
    if (kvar > VACKTHJALP.nara) return 'arbetar';
    const [a, c] = VAKT.stoppMin as readonly number[];
    r.till = kvar < 0 ? b.now : b.now + (a! + rnd(b, 'vakt', p) * (c! - a!)) * MIN; // en punkt utan väg dit hoppas över
  }
  if (b.now < r.till) return 'arbetar';
  if (r.kvar > 1) { nasta(r.i + 1, r.kvar - 1); return 'arbetar'; }
  g.runda = undefined;
  return 'klar';
}
// striden mot ett hot (rövarna, vargarna …) där en bybo slåss, om p hör den: den närmaste motståndaren som står
function iFara(b: State, p: Person) {
  const hor = LARM.hor * (isLight(b.now) ? 1 : LARM.natt);
  let bast: { g: ReturnType<typeof kartStrider>[number]; x: number; y: number; d: number } | undefined;
  for (const g of kartStrider(b)) {
    if (!g.efter?.egen || g.st.slut || g.fri?.includes(p.id) || !g.st.kampar.some(k => k.sida === 0 && starKvar(k) && (q => q && alive(q))(byId(b, k.pid)))) continue;
    for (const k of g.st.kampar) if (k.sida === 1 && starKvar(k)) { const d = Math.hypot(k.x - p.x, k.y - p.y); if (d < hor && (!bast || d < bast.d)) bast = { g, x: k.x, y: k.y, d }; }
  }
  return bast;
}

// det ett arbete blev i slaget: arbetar (tiden räknas), går dit, klart, eller ingen väg dit
type Gjort = 'arbetar' | 'gar' | 'klar' | 'ejVag';
// på väg till arbetet: undefined när hen är framme
function dit(b: State, p: Person, x: number, y: number, dtSec: number, t0: number): Gjort | undefined {
  if (Math.hypot(x - p.x, y - p.y) <= VACKTHJALP.nara) return undefined;
  const kvar = gaMot(b, p, x, y, dtSec, t0);
  return kvar < 0 ? 'ejVag' : kvar > VACKTHJALP.nara ? 'gar' : undefined;
}

// arbetena en by kan få hjälp med. behov = byns behov just nu som en del av det hela (0–1), så att raderna går att jämföra: hur akut
// bygget är (BYGGNADER.akut, för sovplatserna delen av folket som saknar en), delen av grödan som står mogen, och vakterna som
// fattas mot byns folk. kan = om p kan göra något i arbetet nu, akt = handlingen som syns
export interface HjalpArbete { namn: string; akt: Act; behov: (b: State, p: Person) => number; kan: (b: State, p: Person) => boolean; gor: (b: State, p: Person, dtSec: number, t0: number) => Gjort }
export const HJALPARBETEN = {
  bygge: { namn: 'Bygget', akt: 'bygga', behov: b => Math.max(0, ...ofardiga(b).map(h => (BYGGNADER[(h.fn ?? 'sovsal') as Fn] as Byggnad).akut?.(b).v ?? 0)), kan: (b, p) => !!naraBit(b, p), gor: bygg },
  skord: { namn: 'Skörden', akt: 'odla', behov: b => mogenAndel(b), kan: (b, p) => !!mogenNara(b, p), gor: skorda },
  forsvar: { namn: 'Försvaret', akt: 'vakt', behov: (b, p) => vaktBrist(b, p) / Math.max(1, living(b).length), kan: (b, p) => vuxenKan(b, p), gor: vakta },
} as const satisfies Record<string, HjalpArbete>;
export type HjalpId = keyof typeof HJALPARBETEN;
const RADER = Object.entries(HJALPARBETEN) as [HjalpId, HjalpArbete][];

// arbetet där byns behov är störst, bland dem p kan göra något i just nu
export function hjalpVal(b: State, p: Person): HjalpId | undefined {
  const ej = p.gast?.ejVag;
  let bast: HjalpId | undefined, bv = -Infinity;
  for (const [id, r] of RADER) {
    if (ej?.id === id && b.now < ej.till || !r.kan(b, p)) continue;
    const v = r.behov(b, p);
    if (v > bv) { bv = v; bast = id; }
  }
  return bast;
}

// besökarna som hjälper: väljer arbete och arbetar (TAKTER via besokSteg i vacktgast.ts)
export function hjalpSteg(s: State, dtSec: number) {
  const t0 = s.now - dtSec * SEC;
  for (const p of s.people) {
    const g = p.gast;
    if (!g?.hjalp || p.died !== undefined || g.fas !== 'pratar') continue;
    if (g.akt && kartStridAv(s, p)) { g.hjalpTim = (g.hjalpTim ?? 0) + dtSec / HOUR_S; continue; } // slåss för byn: striden styr hen
    g.akt = undefined;
    if (g.sover || p.svimmat || !kanGa(p)) continue;
    g.arbete ??= hjalpVal(s, p);
    if (!g.arbete) continue;
    const rad: HjalpArbete = HJALPARBETEN[g.arbete], blev = rad.gor(s, p, dtSec, t0);
    if (blev === 'ejVag') g.ejVag = { id: g.arbete, till: s.now + VACKTHJALP.provaMin * MIN };
    if (blev === 'arbetar') { g.akt = rad.akt; g.hjalpTim = (g.hjalpTim ?? 0) + dtSec / HOUR_S; } else if (blev !== 'gar') g.arbete = undefined;
  }
}
