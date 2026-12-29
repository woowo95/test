// ---------- affären (steg 14.1.8, Ekonomi och handel: Kassan och affären, i fliken Människan) ----------
// Affären säljer det som ligger på varubordet i sitt rum: det ägaren har över bärs dit av ägaren eller en anställd, det som flest
// i byn saknar först. Varubordets rutor hör till förrådet (lager.ts), men det som ligger där är ägarens och bärs inte därifrån av
// andra. Kunden betalar vid disken (kassa.ts) och får saken: ett ting byter ägare, och en hög bärs hem till förrådet som kundens.
import { tjanstNu } from './tjanst';
import { kunnaFart } from './kunna';
import { MIN, W, type Person, type State, type Task } from './typer';
import { iFraga } from './fraga';
import { balans } from './balans';
import { count, familjOf, hushall, living } from './folk';
import { type Behov, brukAv, gar, MAT, ownFor, saknarNu } from './behov';
import { VED } from './eld';
import { FORETAG, foretagare, foretagOf, foretagRum, type Foretag } from './foretag';
import { tingNas, garAttNa, arAgd, taUrStack, lying, rymdPa, stacksOf, changed, tidy, dropSpot, besokLager, stallPaRutan, iHelaForradet } from './lager';
import { betjanar, diskarAv, prisAv, saljPart } from './kassa';
import { foretagBord, isKlar, type Station, stationDef, stationerOf, stationRum } from './stationer';
import { satBrist } from './stationfalt';
import { grundvarde } from './varde';
import { arPengar, isTool, viktOf } from './saker';
import { ryms } from './utrustning';
import { tingOf, type Ting } from './agande';
import type { Part } from './byte';

export const AFFAR = balans('affar', {
  min: 1, // så lång tid (minuter) tar det att ta det som ska ställas fram
  buffert: 0.3, // den som saknar mat eller ved till sitt eget förråd räknas så mycket mot den som saknar det nu
  vikt: 0.5, // så mycket väger att ställa fram, per det de som saknar saken skulle betala
});
const varubord = (s: State, f: Foretag): Station[] => { const rum = foretagRum(s, f); return rum.length ? stationerOf(s).filter(t => stationDef(t.k)?.vara && isKlar(t) && rum.includes(stationRum(s, t)!)) : []; };
const rutor = (s: State, f: Foretag) => varubord(s, f).flatMap(t => { const ut = []; const w = t.rot ? 1 : 2, h = t.rot ? 2 : 1; for (let y = t.y; y < t.y + h; y++) for (let x = t.x; x < t.x + w; x++) ut.push({ x, y }); return ut; });
// bristen: rummen utan varubord, och de där alla är fulla
const affarer = (s: State) => foretagOf(s).filter(f => f.verk.includes('affar') && foretagRum(s, f).length);
// ett varubord till är bara värt något när det som står framme säljs, alltså när affären har en disk att sälja vid, och när
// ägaren har mer att ställa fram än borden rymmer
const vill = (s: State, f: Foretag) => iFraga(s, `villBord${f.id}`, () => { const rum = foretagRum(s, f), n = stationerOf(s).filter(t => stationDef(t.k)?.vara && rum.includes(stationRum(s, t)!)).length; return !n || diskarAv(s, f).length > 0 && !ledigRuta(s, f) && !!attStalla(s, f, true, undefined, true); }); // inget tak (steg 15.1.155): borden följer det ägaren har att sälja, och rummet sätter gränsen när inget bord får plats
foretagBord.varuRum = s => { const f = affarer(s).find(q => vill(s, q)); return f && foretagRum(s, f)[0]; };
foretagBord.varuEgen = (s, fam) => affarer(s).some(f => vill(s, f) && fam.some(q => q === foretagare(s, f.ag))) ? 1 : 0; // ägarens familj saknar varubordet i sin affär
satBrist({ varubord: s => Math.min(1, affarer(s).filter(f => vill(s, f)).length / Math.max(1, hushall(s))) }); // som ett hushåll som saknar det (steg 16.1.156)
// ---------- det som är till salu ----------
export interface HyllVara { k: string; n: number; x: number; y: number; t?: Ting; tillbaka?: true /* bärs från varubordet till förrådet (steg 15.1.99) */ }
export function hyllan(s: State, f: Foretag): readonly HyllVara[] { return iFraga(s, `hyllan${f.id}`, () => hyllanNu(s, f)); }
function hyllanNu(s: State, f: Foretag): HyllVara[] {
  const ut: HyllVara[] = [], r = new Set(rutor(s, f).map(q => q.y * W + q.x));
  if (!r.size) return ut;
  for (const a of stacksOf(s)) if (r.has(a.y * W + a.x) && garAttNa(s, a.x, a.y)) { const n = Math.floor(arAgd(a, f.ag) + 1e-9); if (n >= 1) ut.push({ k: a.k, n, x: a.x, y: a.y }); }
  for (const t of lying(s)) if (t.agare === f.ag && r.has(t.y! * W + t.x!) && tingNas(s, t)) ut.push({ k: t.k, n: 1, x: t.x!, y: t.y!, t });
  return ut;
}
// det p vill köpa av behovet b, utöver det hen saknar nu: upp till det hen vill ha kvar (maten till den egna gränsen, steg 14.1.15), mot
// det hen äger och använder (steg 16.3.618)
const tillSitt = (s: State, p: Person, b: Behov) => brukAv(b.id).behall(s, p, b.id) - ownFor(s, p, b, p);
// så många av k som p skulle köpa: det hen saknar till sitt arbete och sina behov, och inget av maten hen inte äter (steg 16.3.618)
export function vilMangd(s: State, p: Person, k: string): number {
  const r = brukAv(k);
  if (arPengar(k)) return 0; // pengar köps inte (steg 16.3.120)
  if (r.behov) { const b = r.behov(); return gar(s, p, b, k) ? Math.ceil(Math.max(r.saknar(s, p, b.id), tillSitt(s, p, b)) / (b.per?.[k] ?? 1) - 1e-9) : 0; }
  return Math.ceil(r.saknar(s, p, k) - 1e-9);
}
// ---------- att ställa fram ----------
// en ruta på varubordet att ställa varan k på: en ledig, eller en där ägarens hög av samma slag har plats för mer (som högarna i
// förrådet, rymd i lager.ts); högen fylls på före en ny ruta. Den ruta någon annan ska bära tillbaka från räknas som upptagen, och
// var och en som är på väg med en vara som inte fyller på en hög tar en av de lediga rutorna (i samma ordning som här)
const ledigRuta = (s: State, f: Foretag, k?: string, utom?: Task) => {
  const upp = new Set(stacksOf(s).filter(a => a.n > 1e-6).map(a => a.y * W + a.x)); for (const t of tingOf(s)) if (t.x !== undefined && t.hos === undefined) upp.add(t.y! * W + t.x);
  const andra = new Set<number>(); for (const q of living(s)) if (q.task?.act === 'stallaFram') andra.add(Math.floor(q.task.ty) * W + Math.floor(q.task.tx));
  const rs = rutor(s, f).filter(q => !andra.has(q.y * W + q.x)), pafyll = (k2: string) => rs.find(q => platsFor(s, f, q.x, q.y, k2) >= 1 && upp.has(q.y * W + q.x));
  const vag = living(s).filter(q => q.task !== utom && q.task?.act === 'stallaFram' && q.task.ref === f.id && !q.task.tillbaka && !(q.task.tool && !q.task.ting?.length && pafyll(q.task.tool))).length;
  return (k === undefined ? undefined : pafyll(k)) ?? rs.filter(q => !upp.has(q.y * W + q.x))[vag];
};
// så många till av k som ryms på rutan (x, y) av varubordet: hela rymden när den är ledig, det som är kvar när ägarens hög av k
// ligger där, och inget när något annat ligger där
const platsFor = (s: State, f: Foretag, x: number, y: number, k: string) => {
  const har = stacksOf(s).filter(a => a.x === x && a.y === y && a.n > 1e-6);
  if (tingOf(s).some(t => t.x === x && t.y === y && t.hos === undefined) || har.some(a => a.k !== k || arAgd(a, f.ag) < a.n - 1e-6)) return 0;
  return Math.floor(rymdPa(s, x, y, k) - har.reduce((n, a) => n + a.n, 0) + 1e-9);
};
// hur gärna byborna vill ha slaget: de som saknar det gånger värdet
export function efterfragat(s: State, ag: number): ReadonlyMap<string, number> { return iFraga(s, `efterfragat${ag}`, () => efterfragatNu(s, ag)); }
function efterfragatNu(s: State, ag: number): Map<string, number> {
  const m = new Map<string, number>();
  const fam = ag > 0 ? familjOf(s, ag) : [];
  for (const p of living(s)) if (!p.gast && p.id !== ag && !fam.includes(p)) for (const k of saknarNu(s, p)) if (BEHOVEN.includes(k) || vilMangd(s, p, k) > 0) m.set(k, (m.get(k) ?? 0) + 1);
  // maten och veden vill man också ha upp till det man själv vill ha kvar (steg 14.1.15)
  for (const p of living(s)) if (!p.gast && p.id !== ag && !fam.includes(p)) for (const b of [MAT, VED]) if (tillSitt(s, p, b) >= 1) m.set(b.id, (m.get(b.id) ?? 0) + AFFAR.buffert);
  return m;
}
const BEHOVEN: string[] = [MAT.id, VED.id]; // deras nyckel är behovets
const lust = (m: ReadonlyMap<string, number>, k: string) => (m.get(k) ?? (MAT.slag.includes(k) ? m.get(MAT.id) : VED.slag.includes(k) ? m.get(VED.id) : undefined) ?? 0) * grundvarde(k);
// hur mycket n av varan k väntas ge på varubordet (steg 15.1.99): kunderna per dygn, det som sålts av den och de som saknar
// den, upp till n, gånger det ägaren får över det varan är värd för hen
export function hyllVarde(s: State, f: Foretag, G: Part, m: ReadonlyMap<string, number>, k: string, n: number) { const e = hyllEn(s, f, G, m, k); return Math.min(n, e.kunder) * e.vinst; }
interface HyllEn { kunder: number; vinst: number }
function hyllEn(s: State, f: Foretag, G: Part, m: ReadonlyMap<string, number>, k: string): HyllEn {
  const gv = grundvarde(k);
  return { kunder: Math.max(0, (f.saltVara?.[k] ?? 0) * FORETAG.minne + (gv > 0 ? lust(m, k) / gv : 0)), vinst: Math.max(0, prisAv(s, f, 'affar', k, G) - gv * G.varde(k)) };
}
// hela varubordets värde: varje slag som ligger framme (n per slag, över alla rutor) med hyllVarde. Det är samma mått för en hög
// i förrådet och samma hög framme, så att det som just ställts fram inte genast är det sämsta
// (en: kunderna och förtjänsten per slag, räknade en gång för hela jämförelsen, som inte ändrar något)
const bordVarde = (s: State, f: Foretag, G: Part, m: ReadonlyMap<string, number>, N: Map<string, number>, en: Map<string, HyllEn>) => {
  let v = 0;
  for (const [k, n] of N) { let e = en.get(k); if (!e) en.set(k, e = hyllEn(s, f, G, m, k)); v += Math.min(n, e.kunder) * e.vinst; }
  return v;
};
const med = (N: Map<string, number>, k: string, n: number) => { const M = new Map(N); M.set(k, (M.get(k) ?? 0) + n); return M; };
// varje plats på varubordet till det som höjer bordets värde mest (steg 15.1.99): en hög i förrådet räknas med så mycket som
// stallaKlar flyttar (det ägaren har över och äger i högen, det som ryms på rutan och, för den som bär, i händerna), och det som
// redan ligger framme eller bärs dit räknas med i bordet. Är varubordet fullt bärs det tillbaka till förrådet (tillbaka) som,
// bytt mot det bästa som väntar, ger ett bord som är värt mer än nu. v = så mycket mer bordet väntas ge
// nagot: bara om det finns något att ställa fram, så det första som höjer bordets värde räcker
export function attStalla(s: State, f: Foretag, utanRuta = false, p?: Person, nagot = false): (HyllVara & { v: number }) | undefined {
  const G: Part | undefined = saljPart(s, f);
  if (!G) return undefined;
  const m = efterfragat(s, f.ag), fram = hyllan(s, f), r = new Set(rutor(s, f).map(q => q.y * W + q.x)), en = new Map<string, HyllEn>();
  // bordet nu: det som ligger framme och det andra är på väg att ställa fram (steg 15.1.154)
  let N = new Map<string, number>();
  for (const h of fram) N = med(N, h.k, h.n);
  // (den som ännu inte tagit sin hög räknas med högen hen går till, och den högen väntar inte på fler)
  const tas = new Set<number>();
  for (const q of living(s)) {
    const t = q.task;
    if (q === p || t?.act !== 'stallaFram' || t.ref !== f.id || t.tillbaka || r.has(Math.floor(t.ty) * W + Math.floor(t.tx))) continue;
    if (t.items && Object.keys(t.items).length) { for (const [k, n] of Object.entries(t.items)) N = med(N, k, Math.floor(n + 1e-9)); continue; }
    const a = stacksOf(s).find(q2 => q2.x === Math.floor(t.tx) && q2.y === Math.floor(t.ty) && q2.k === t.tool);
    if (a) { tas.add(a.y * W + a.x); N = med(N, a.k, Math.floor(arAgd(a, f.ag) + 1e-9)); }
  }
  const nu = bordVarde(s, f, G, m, N, en), rym = p && ryms(s, p);
  // det som väntar i förrådet, och hur mycket av det som skulle flyttas när rutan rymmer rum till (det ägaren har över och äger i
  // högen, och för den som bär det som ryms i händerna)
  const vantar: (HyllVara & { tal: (rum: number) => number })[] = [];
  for (const w of overNu(s, f, G)) {
    if (arPengar(w.k) || w.n < 1) continue;
    if (w.t) { const t = lying(s).find(q => q.k === w.k && q.agare === f.ag && tingNas(s, q) && !r.has(q.y! * W + q.x!)); if (t) vantar.push({ k: w.k, n: 1, x: t.x!, y: t.y!, t, tal: () => 1 }); continue; }
    if (isTool(w.k)) continue;
    const a = stacksOf(s).find(q => q.k === w.k && !r.has(q.y * W + q.x) && !tas.has(q.y * W + q.x) && arAgd(q, f.ag) >= 1 && garAttNa(s, q.x, q.y));
    if (!a) continue;
    const n0 = Math.min(Math.floor(w.n + 1e-9), Math.floor(arAgd(a, f.ag) + 1e-9));
    vantar.push({ k: w.k, n: n0, x: a.x, y: a.y, tal: rum => { const n = Math.min(n0, Math.floor(rum + 1e-9)); if (!rym) return n; let b = 0; while (b < n && rym({ [w.k]: (b + 1) * viktOf(w.k) })) b++; return b; } });
  }
  let bast: (HyllVara & { v: number }) | undefined;
  const battre = (h: HyllVara, N2: Map<string, number>) => { const v = bordVarde(s, f, G, m, N2, en) - nu; if (v > (bast?.v ?? 0)) bast = { ...h, v }; };
  // en plats på bordet för varan: en ledig ruta eller ägarens hög av samma slag med plats (utanRuta: som om bordet hade plats)
  for (const c of vantar) {
    const till = utanRuta ? undefined : ledigRuta(s, f, c.t ? undefined : c.k, p?.task), n = utanRuta ? c.n : till ? c.tal(c.t ? 1 : platsFor(s, f, till.x, till.y, c.k)) : 0;
    if (n >= 1) battre({ k: c.k, n, x: c.x, y: c.y, ...(c.t ? { t: c.t } : {}) }, med(N, c.k, n));
    if (nagot && bast) return bast;
  }
  if (utanRuta) return bast;
  // och högen framme som bärs tillbaka för att ge plats åt det som väntar, när bordet efter bytet är värt mer än nu
  for (const h of fram) {
    const utan = med(N, h.k, -h.n);
    for (const c of vantar) { const n = c.tal(c.t ? 1 : rymdPa(s, h.x, h.y, c.k)); if (n >= 1) battre({ ...h, tillbaka: true }, med(utan, c.k, n)); }
  }
  return bast;
}
// så många varor till som går att ställa fram: det ägaren har över som efterfrågas och inte ligger framme, högst de lediga rutorna
const overNu = (s: State, f: Foretag, G: Part) => iFraga(s, `over${f.id}`, () => G.over([])); // det ägaren har över
function kvarAttStalla(s: State, f: Foretag): number {
  const G = saljPart(s, f);
  if (!G) return 0;
  const m = efterfragat(s, f.ag), fram = new Set(hyllan(s, f).map(h => h.k));
  const varor = overNu(s, f, G).filter(w => !arPengar(w.k) && w.n >= 1 && !fram.has(w.k) && lust(m, w.k) > 0 && (!!w.t || !isTool(w.k))).length;
  const upp = new Set(stacksOf(s).filter(a => a.n > 1e-6).map(a => a.y * W + a.x));
  for (const t of tingOf(s)) if (t.x !== undefined && t.hos === undefined) upp.add(t.y! * W + t.x);
  for (const q of living(s)) if (q.task?.act === 'stallaFram') upp.add(Math.floor(q.task.ty) * W + Math.floor(q.task.tx));
  return Math.min(varor, rutor(s, f).filter(q => !upp.has(q.y * W + q.x)).length);
}
// så lång tid det tar att ställa fram varorna, delat med skickligheten (steg 15.1.23)
export const stallaTid = (s: State, p: Person) => AFFAR.min * MIN / kunnaFart(s, p, 'stallaFram');
export function stallaVal(s: State, p: Person): { f: Foretag; h: HyllVara; sc: number } | undefined {
  let bast: { f: Foretag; h: HyllVara; sc: number } | undefined;
  const tj = tjanstNu(p); // i arbetet åt ett företag bara det (steg 16.3.239)
  for (const f of s.foretag ?? []) {
    if (tj && tj.f !== f.id || !f.verk.includes('affar') || !diskarAv(s, f).length) continue; // utan disk kan inget säljas, och då är det inget värt att ställa fram (steg 15.1.14)
    const g = betjanar(s, p, f);
    if (g <= 0) continue;
    // det som återstår delat med dem som redan ställer fram (steg 15.1.154): en till hjälper när det är mycket
    const andra = living(s).filter(q => q !== p && q.task?.act === 'stallaFram' && q.task.ref === f.id).length;
    const h = attStalla(s, f, false, p), kvar = andra ? kvarAttStalla(s, f) : 1;
    if (h) { const sc = g * AFFAR.vikt * h.v * Math.min(1, kvar / (andra + 1)); if (sc > (bast?.sc ?? 0)) bast = { f, h, sc }; }
  }
  return bast;
}
// framme vid saken (KLAR): ägarens del av högen, så mycket som går att bära och ryms på varubordet, eller tinget
export function stallaKlar(s: State, p: Person, t: Task) {
  const f = foretagOf(s).find(q => q.id === t.ref), x = Math.floor(t.tx), y = Math.floor(t.ty);
  if (f && rutor(s, f).some(q => q.x === x && q.y === y)) return tillbakaKlar(s, p, t, f, x, y); // från varubordet till förrådet (steg 15.1.99)
  if (!f) return;
  const g = lying(s).find(q => q.x === x && q.y === y && q.k === t.tool && q.agare === f.ag && tingNas(s, q));
  if (g) { if (!ledigRutaFor(s, f, p)) return; g.x = g.y = undefined; g.lass = p.id; (t.ting ??= []).push(g.id); changed(s); return; }
  const a = stacksOf(s).find(q => q.x === x && q.y === y && q.k === t.tool && garAttNa(s, x, y)), till = a && ledigRutaFor(s, f, p, a.k);
  if (!a || !till) return;
  const over = iHelaForradet(() => saljPart(s, f)?.over([]).find(w => w.k === a.k && !w.t)?.n ?? 0), // på hela förrådet, som när arbetet valdes (steg 15.1.14)
    max = Math.min(Math.floor(arAgd(a, f.ag) + 1e-9), Math.floor(over + 1e-9), platsFor(s, f, till.x, till.y, a.k)), r = ryms(s, p);
  let n = 0;
  while (n < max && r({ [a.k]: (n + 1) * viktOf(a.k) })) n++;
  if (n > 0) { taUrStack(s, a, n, f.ag, t); tidy(s); }
}
// varan på varubordet tas upp och bärs till förrådet som ägarens (backSpot i lager.ts)
function tillbakaKlar(s: State, p: Person, t: Task, f: Foretag, x: number, y: number) {
  t.tillbaka = true;
  const g = lying(s).find(q => q.x === x && q.y === y && q.k === t.tool && q.agare === f.ag && tingNas(s, q));
  if (g) { g.x = g.y = undefined; g.lass = p.id; (t.ting ??= []).push(g.id); changed(s); return; }
  const a = stacksOf(s).find(q => q.x === x && q.y === y && q.k === t.tool && garAttNa(s, x, y));
  if (!a) return;
  const max = Math.floor(arAgd(a, f.ag) + 1e-9), r = ryms(s, p);
  let n = 0;
  while (n < max && r({ [a.k]: (n + 1) * viktOf(a.k) })) n++;
  if (n > 0) { taUrStack(s, a, n, f.ag, t); tidy(s); count(s, 'burenTillbaka'); }
}
const ledigRutaFor = (s: State, f: Foretag, p: Person, k?: string) => { const t = p.task; p.task = undefined; try { return ledigRuta(s, f, k); } finally { p.task = t; } };
// dit det ska (backSpot i lager.ts); är det fullt bärs det till förrådet
besokLager.till.stallaFram = (s, t) => { if (t.tillbaka) return undefined; const f = foretagOf(s).find(q => q.id === t.ref), r = f && ledigRuta(s, f, t.ting?.length ? undefined : t.tool, t); return r && { x: r.x + 0.5, y: r.y + 0.5 }; };
// framme vid varubordet (LAMNA i steg.ts)
export function stallaFramme(s: State, t: Task) {
  const f = foretagOf(s).find(q => q.id === t.ref), at = { x: Math.floor(t.tx), y: Math.floor(t.ty) };
  if (t.tillbaka) return false; // till förrådet
  if (f && rutor(s, f).some(q => q.x === at.x && q.y === at.y) && stallPaRutan(s, t, at.x, at.y)) { count(s, 'stalltFram'); return true; }
  return false;
}
// ---------- köpet ----------
// kunden får saken h (n av den) från företaget: tinget byter ägare, och högen bär hen hem
export function taVaran(s: State, f: Foretag, p: Person, h: HyllVara, n: number): number {
  if (h.t) { h.t.agare = p.id; changed(s); return 1; }
  const a = stacksOf(s).find(q => q.x === h.x && q.y === h.y && q.k === h.k);
  if (!a) return 0;
  const t: Task = { act: 'bara', phase: 'back', tx: 0, ty: 0, until: s.now, carry: 0, why: `Bär hem det hen köpt: ${f.namn}` }, v = Math.min(n, Math.floor(arAgd(a, f.ag) + 1e-9));
  if (v < 1) return 0;
  taUrStack(s, a, v, f.ag, t);
  t.ag = { [h.k]: { [p.id]: v } };
  const d = dropSpot(s, h.k);
  t.tx = d.x; t.ty = d.y; p.task = t;
  tidy(s);
  return v;
}
// bärlistan (lager.ts): det ägaren ställt på sitt varubord får stå där
besokLager.framme = s => { const m = new Map<number, number>(); for (const f of foretagOf(s)) if (f.verk.includes('affar')) for (const q of rutor(s, f)) m.set(q.y * W + q.x, f.ag); return m; };
