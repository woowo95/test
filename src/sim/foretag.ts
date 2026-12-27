// ---------- företagen (steg 14.1.5, Ekonomi och handel: Företagen, i fliken Människan) ----------
// Ett företag är en rad i s.foretag: ägaren (en person, byn eller en kyrka), huset och verksamheterna (rader i VERKSAMHETER).
// Det har ingen egen kassa: det som säljs är ägarens, och det som betalas blir ägarens. Att starta ett är ett projekt med en
// poäng: vad byborna och gästerna skulle köpa som ingen säljer, gånger vad den som startar kan, minus varorna, arbetet och
// huset, gånger hens läggning. Huset byggs med byggsystemet (naringshus i BYGGNADER), och borden ställs dit som andra bord.
//
// Ur den långa kodkartan (steg 16.1.47):
// Företagen (steg 14.1.5): registret `VERKSAMHETER` (servering, dryck, affär; `verksamheter.ts`: nattlogi, stall,
// djurhandel), `starta`, efterfrågan och läggningen, och de anställda (raden `foretag` i DAGSVERK).
import { Person, State } from './typer';
import { balans } from './balans';
import { clamp } from './slump';
import { ALDER, EGENSKAP, ageOf, alive, byId, count, familjOf, forstaGang, living, log, stat } from './folk';
import { gridOf, housesOf, husById, type Hus, type Rum } from './byggnad';
import { type Akut, foretagKrok, husKostnad, utanBadd } from './byggnader';
import { BYN, kyrkaId } from './egendom';
import { kronikaBer } from './historik';
import { ledareOf } from './styre';
import { prastOf } from './kult';
import { behovAv, betalVarde, DELA, personPart, saknarNu } from './behov';
import { grundvarde, formogenheter } from './varde';
import { kroppensMat } from './ekonomi';
import { farTaSjalv, amountOf, ownsId } from './lager';
import { rusLust } from './rus';
import { FOOD, maltidsNiva } from './saker';
import { MALTIDSNIVA } from './ratter';
import { ar_vatska, DRYCKER, dryckAv, karlAv, vatskaAv } from './vatskor';
import { DAGSVERK, egetVarde, formaga, type LonArbete } from './dagsarbete';
import { paVagAt, type Tjanst } from './tjanst';
import { rumTaggar } from './rum';
import { foretagBord, iRummet, isKlar, stationerOf, stationRum, storlek } from './stationer';
import { satPlats } from './stationfalt';
import { RECEPT } from './recept';
import { foretagMal, foretagSaknar, saljKrok } from './forradsmal';
import { fardighetFor, gorKostnad, kanSkaffaVaror, varuVerk } from './foretagsvaror';
import { varuOrd } from './ord';

export const FORETAG = balans('foretag', {
  humor: 20, // en hel punkt bättre humör under en tanke är värd så många silver för kunden
  dryck: 0.6, // så många silver är en kvällsdryck värd mer än drycken själv, gånger hur gärna den tas
  dryckVarde: 0.5, // så många silver är själva drycken värd
  andel: 0.5, // så stor del av måltiderna och dryckerna räknar man med att kunderna köper
  del: 0.5, // så stor del av kundens vinst räknar man med att kunna ta betalt för
  saknarDygn: 0.2, // så ofta per dygn (år i spelet) köper man var sak man saknar
  timKund: 0.04, // så många timmar arbete tar en kund
  ar: 30, // huset ska vara betalt på så många dygn (år i spelet)
  pung: 15, // det kunden kan betala med räcker så många dygn
  samtidigt: 0.15, // så stor del av dygnets kunder kommer samtidigt
  akut: 0.6, // hur akut ett företags hus är att bygga (familjens hus är HUS.familjAkut)
  minne: 0.5, // så mycket av det företaget säljer på ett dygn glöms till nästa
});
// dag = dagens köp och de som ville men avstod, gap = hur mycket finare rum dagens kunder väntat sig, enkelt = medlet (konkurrens.ts)
// resultat = medlet av vinsten mot vad ägaren kunde tjäna på annat, bok = det som var kvar sedan förra dygnet, salu = till salu sedan (stangning.ts)
// byar = ryktet i grannbyarna, efter radens nummer (foretagsrykte.ts)
// det företaget sålt: n = kunder och v = värdet, per dygn (glöms med FORETAG.minne)
export interface Foretag { bra?: number; /* sedan när det gått med vinst i följd, -1 när ägaren formats av det (steg 15.3.2, stangning.ts) */ id: number; ag: number; hus?: number; verk: string[]; namn: string; t: number; salt?: Record<string, number>; saltVara?: Record<string, number>; /* det sålda per vara, halveras varje dygn (steg 15.1.13) */ vantat?: Record<string, number>; /* kunderna per dygn det väntade sig när verksamheten togs upp, per verksamhet och vara (steg 15.1.13) */ vinst?: number; pris?: Record<string, number>; ko?: import('./kassa').KoRad[]; lamnat?: number; kallad?: number; dag?: Record<string, { salt?: number; nej?: number[]; gatt?: number }>; gap?: { n: number; v: number; vem: number[] }; enkelt?: number; byar?: Record<number, { v: number }>; bok?: { vinst: number; kunder: number }; resultat?: number; oppnat?: number; salu?: number; verkT?: Record<string, number>; /* när verksamheten togs upp, utöver de första (steg 16.3.303) */ verkBok?: Record<string, number>; /* det sålda per verksamhet som var kvar sedan förra dygnet */ verkRes?: Record<string, number>; /* medlet av resultatet per verksamhet */ verkForlust?: Record<string, number> /* sedan när verksamheten gått med förlust (stangning.ts) */ }
export const foretagOf = (s: State): Foretag[] => s.foretag ?? [];
export const foretagAvHus = (s: State, hus?: number) => hus === undefined ? undefined : foretagOf(s).find(f => f.hus === hus);

// ---------- verksamheterna ----------
// En verksamhet: rummet den kräver (en rumstyp, rum.ts), vad den säljer, och vad kunden p vinner på en vara mot att ta den hemma.
export interface Verksamhet {
  namn: string; sym: string;
  rum: string | readonly string[]; // rumstypen (någon av dem)
  sak?: string; // stationen den kräver utöver disken (huset rymmer den, och utbyggnaden kostar den)
  arbeten: readonly string[]; // raderna i ARBETEN (val.ts) som verksamheten har: den anställda gör dem åt ägaren (steg 16.3.239)
  slag?: (k: string) => boolean; // det verksamheten serverar, när det inte är vad som helst
  varor: (s: State, ag?: number) => string[]; // det som går att sälja i byn nu (av ägaren ag, när det gäller en start)
  noje: (s: State, p: Person, k: string) => number; // det kunden vinner mot att ta det hen har hemma, i silver
  snitt: (k: string) => number; // det en vanlig kund vinner, i silver
  grund?: (k: string) => number; // varans värde när den inte är en sak i förrådet
  ats?: true; // äts och dricks i rummet
  hylla?: true; // det som ligger på varubordet i rummet (affar.ts)
  vatska?: true; // säljs ur ett kärl
  perDygn: (s: State, p: Person, k?: string) => number; // så många gånger per dygn kunden skulle kunna köpa (varan k: affären räknar per vara)
  gaster?: (s: State, pris: number) => number; // så många gäster per dygn väntas vilja ha den och kunna betala priset
  egen?: { har: (s: State, f: Foretag) => string[]; ge: (s: State, f: Foretag, p: Person, k: string) => void }; // det som inte är en sak i förrådet (verksamheter.ts)
  kunnande: (p: Person, s?: State, k?: string) => number; // hur väl den som driver den kan den (varan k: affären räknar per vara, steg 15.1.96), 1 = vanligt
}
// ---------- det ägaren har att sälja (steg 15.1.96 och 16.3.234) ----------
// så mycket ag har av varan k: en person det hen har över (som i alla byten), byn och kyrkan det de äger, och drycken i ägarens egna kärl
function harVaror(s: State, ag: number): (k: string) => number {
  const p = ag > 0 ? byId(s, ag) : undefined, over = new Map((p ? personPart(s, p).over([]) : []).map(w => [w.k, w.n]));
  return k => ar_vatska(k) ? karlAv(s, ag, k).reduce((n, t) => n + t.inne!.n, 0) : ag > 0 ? over.get(k) ?? 0 : ownsId(s, ag, k);
}
// de av varorna ks som ag kan sälja: de hen har, och de en person kan göra själv. Utan ägare de som finns i byn (steg 15.1.12)
function attSalja(s: State, ag: number | undefined, ks: string[]): string[] {
  if (ag === undefined) return ks.filter(k => (ar_vatska(k) ? vatskaAv(s, k) : amountOf(s, k)) >= 1);
  const har = harVaror(s, ag), p = ag > 0 ? byId(s, ag) : undefined, nu = ks.filter(k => har(k) >= 1);
  return p ? [...nu, ...kanSkaffaVaror(s, p, ks.filter(k => !nu.includes(k)))] : nu;
}
// den bästa maten p har hemma: sin egen och familjens
const hemmaNoje = (s: State, p: Person) => FOOD.reduce((m, k) => { const n = MALTIDSNIVA[maltidsNiva(k)].humor; return n > m && farTaSjalv(s, p, k, 'byn') >= 1 ? n : m; }, 0);
export const skick = (n: number) => clamp(0.6 + n / 25, 0.6, 1.4);
// arbetena varje verksamhet har: disken, varorna som ställs fram och rummet som hålls rent
export const ALLAS_ARBETEN: readonly string[] = ['betjana', 'stallaFram', 'stada'];
export const VERKSAMHETER: Record<string, Verksamhet> = {
  servering: {
    namn: 'Servering', sym: '🍽', rum: 'matsal', sak: 'bord', arbeten: [...ALLAS_ARBETEN, 'koka_mat'],
    slag: k => FOOD.includes(k) && MALTIDSNIVA[maltidsNiva(k)].humor > 0,
    varor: (s, ag) => attSalja(s, ag, FOOD.filter(k => MALTIDSNIVA[maltidsNiva(k)].humor > 0)),
    noje: (s, p, k) => FORETAG.humor * Math.max(0, MALTIDSNIVA[maltidsNiva(k)].humor - hemmaNoje(s, p)),
    snitt: k => FORETAG.humor * MALTIDSNIVA[maltidsNiva(k)].humor, ats: true,
    perDygn: (s, p) => kroppensMat(p, s.now),
    kunnande: p => skick((p.skill.matlagning + p.skill.handel) / 2),
  },
  dryck: {
    namn: 'Dryck', sym: '🍺', rum: 'matsal', sak: 'bord', arbeten: [...ALLAS_ARBETEN, 'brygga'],
    slag: k => !!dryckAv(k)?.alkohol,
    varor: (s, ag) => attSalja(s, ag, DRYCKER.filter(v => dryckAv(v)?.alkohol)),
    noje: (_s, p, k) => FORETAG.dryck * (dryckAv(k)?.kvall ?? 0.5) * rusLust(_s, p),
    snitt: k => FORETAG.dryck * (dryckAv(k)?.kvall ?? 0.5), grund: () => FORETAG.dryckVarde, vatska: true,
    perDygn: (s, p) => ageOf(p, s.now) >= ALDER.vuxen ? 1 : 0,
    kunnande: p => skick((p.skill.matlagning + p.skill.handel) / 2),
  },
  // affären (steg 14.1.8, affar.ts): kunden vinner så mycket mer hen behöver saken än den som har den över
  affar: {
    namn: 'Affär', sym: '👛', rum: 'affar', sak: 'varubord', hylla: true, arbeten: [...ALLAS_ARBETEN, 'projekt', 'egenMat', 'egenVed', 'slakta', 'rensa', 'klippa', 'skatta'], // varorna görs, samlas och jagas (projekt, bastaProjekt), och maten, veden och det djuren och kuporna ger på sina rader
    // det någon saknar (maten som all mat), av det ägaren kan sälja
    varor: (s, ag) => {
      const sak = new Set(living(s).flatMap(p => p.gast ? [] : saknarNu(s, p))), mat = sak.has('mat');
      return attSalja(s, ag, [...new Set([...sak, ...mat ? FOOD : []])].filter(k => grundvarde(k) > 0));
    },
    noje: (s, p, k) => grundvarde(k) * Math.max(0, behovAv(s, p, k) - DELA.over),
    snitt: k => grundvarde(k) * (DELA.saknar - DELA.over), grund: k => grundvarde(k) * DELA.over,
    perDygn: (s, p, k) => { if (p.gast) return 0; const sak = saknarNu(s, p); return k === undefined ? sak.length * FORETAG.saknarDygn : sak.includes(k) || FOOD.includes(k) && sak.includes('mat') ? FORETAG.saknarDygn : 0; }, // per vara: den som saknar just den
    // handeln och färdigheten i arbetet som ger varan, som serveringen väger matlagningen och handeln (steg 15.1.96)
    kunnande: (p, s, k) => s && k ? skick((p.skill.handel + (p.skill[fardighetFor(s, p, k)] ?? 0)) / 2) : skick(p.skill.handel),
  },
};
// ---------- huset rymmer verksamheterna (steg 15.1.15) ----------
// stationerna verksamheterna verk behöver: disken och var och ens sak, en av varje sort
export const foretagStationer = (verk: readonly string[]) => [...new Set(['disk', ...verk.flatMap(v => VERKSAMHETER[v]?.sak ? [VERKSAMHETER[v].sak!] : [])])];
// golvrutorna de behöver: varje station och golvet framför den, och rutan innanför dörren
export const foretagPlats = (verk: readonly string[]) => 1 + foretagStationer(verk).reduce((n, k) => { const { w, h } = storlek(k); return n + w * (h + 1); }, 0);
// ---------- kombinationerna (steg 16.3.236) ----------
// Ett företag med alla delarna i en rad heter som raden, som rumstypernas kombinationer (RUMSTYPER i rum.ts). En ny kombination är en ny rad.
export interface Kombination { namn: string; delar: readonly string[] }
export const KOMBINATIONER: Record<string, Kombination> = {
  taverna: { namn: 'Taverna', delar: ['servering', 'dryck'] },
};
// kombinationen verksamheterna utgör, eller undefined
export const kombinationAv = (verk: readonly string[]): Kombination | undefined => Object.values(KOMBINATIONER).find(k => k.delar.every(v => verk.includes(v)));
// företagets sorts namn: kombinationens, annars den första verksamhetens
export const sortNamn = (verk: readonly string[]) => kombinationAv(verk)?.namn ?? VERKSAMHETER[verk[0]!]?.namn ?? 'Företag';
// paren av verksamheter som ryms i samma rum: de har en rumstyp gemensam
export const delarRum = () => { const slag = Object.keys(VERKSAMHETER); return slag.flatMap((a, i) => slag.slice(i + 1).filter(b => rumAv(a).some(r => rumAv(b).includes(r))).map(b => [a, b])); };

// ---------- ägaren ----------
// kyrkans id är negativt (kyrkaId)
export const troAvAgare = (s: State, ag: number) => ag < 0 ? (s.tron ?? []).find(t => t.slut === undefined && kyrkaId(t.id) === ag) : undefined;
// den som står för företaget: personen själv, byns ledare eller kyrkans präst
export const foretagare = (s: State, ag: number): Person | undefined => ag === BYN ? ledareOf(s) : ag < 0 ? (t => t && prastOf(s, t))(troAvAgare(s, ag)) : (p => p && alive(p) ? p : undefined)(byId(s, ag));
// agarens namn i genitiv
const agNamn = (s: State, ag: number) => ag === BYN ? 'Byns' : ag < 0 ? 'Kyrkans' : (n => /[sxz]$/i.test(n) ? n : `${n}s`)(byId(s, ag)?.name ?? 'Någon');
// den som äger huset: en person, byn eller en kyrka
const agareAv = (h: Hus) => h.tro !== undefined ? kyrkaId(h.tro) : h.ag ?? BYN;
const husAv = (s: State, ag: number): Hus[] => housesOf(s).filter(h => h.fn === 'naringshus' && agareAv(h) === ag);
// företagets hus, så länge det finns och är ett företags hus
const foretagetsHus = (s: State, f: Foretag): Hus | undefined => { const h = husById(s, f.hus); return h?.fn === 'naringshus' ? h : undefined; };

// ---------- efterfrågan ----------
// så många gäster per dygn väntas till byns företag (foretagsgast.ts)
export const gastFlode: ((s: State, pris: number) => number)[] = []; // de som kan betala priset (steg 15.1.13)
// vad kunden p kan betala per dygn: silvret och det hen har över, ska räcka en tid
// det kunderna skulle ge per dygn utöver varans värde om de kunde köpa verksamheten v av ag: antalet kunder och vinsten
// ett företag har öppnat: det har sitt hus och en disk i rummet (steg 15.1.13)
const harDisk = (s: State, f: Foretag) => { const rum = foretagRum(s, f); return rum.length > 0 && stationerOf(s).some(t => t.k === 'disk' && isKlar(t) && rum.includes(stationRum(s, t)!)); };
// det som är detsamma medan nya företag vägs (medan ingen ändrar något) räknas en gång: vad en kund kan betala (betalVarde), vad hen
// vinner på en vara (noje), och efterfrågan på en ägares verksamhet, som vägs både för sig och i varje par. Utan minnet räknades hela
// förrådet om för varje vara, verksamhet och tänkbar ägare (15 sekunder per dygn i en by med 44 invånare och 34 som hade råd)
type Vagt = { betal: Map<number, number>; noje: Map<string, number>; efter: Map<string, ReturnType<typeof efterfragan>> };
let vagt: Vagt | undefined;
const medVagt = <T>(f: () => T): T => { const m = vagt; vagt ??= { betal: new Map(), noje: new Map(), efter: new Map() }; try { return f(); } finally { vagt = m; } };
const minnsI = <K, V>(m: Map<K, V> | undefined, k: K, f: () => V): V => { let v = m?.get(k); if (v === undefined) { v = f(); m?.set(k, v); } return v; };
const kanBetala = (s: State, p: Person) => minnsI(vagt?.betal, p.id, () => betalVarde(s, p));
const nojeAv = (s: State, v: string, p: Person, k: string) => minnsI(vagt?.noje, `${v}|${p.id}|${k}`, () => VERKSAMHETER[v].noje(s, p, k));
// prov: ett företag som prövats (steg 15.1.194): efterfrågan är det det självt sålt, inte den tänkta
export function efterfragan(s: State, v: string, ag: number, utan?: Foretag, prov?: Foretag): { kunder: number; vinst: number; perVara: Record<string, number>; vinstVara: Record<string, number> } {
  const V = VERKSAMHETER[v], varor = V.varor(s, ag), fam = familjOf(s, ag), perVara: Record<string, number> = {}, vinstVara: Record<string, number> = {};
  if (!varor.length) return { kunder: 0, vinst: 0, perVara, vinstVara };
  // ägarens familj köper inte av hen (som i kassan, steg 15.1.12); affären räknas per vara, de andra efter den bästa
  const kund = (p: Person, k: string, nj: number) => { const pris = (V.grund?.(k) ?? grundvarde(k)) + nj * FORETAG.del, n = Math.min(V.perDygn(s, p, k) * FORETAG.andel, kanBetala(s, p) / FORETAG.pung / Math.max(0.1, pris)); perVara[k] = (perVara[k] ?? 0) + n; vinstVara[k] = (vinstVara[k] ?? 0) + n * nj * FORETAG.del; };
  for (const p of living(s)) {
    if (p.id === ag || fam.includes(p) || ageOf(p, s.now) < ALDER.hjalper) continue;
    if (V.hylla) { // per vara, och maten som en vara: den bästa maten hen saknar
      let mk = '', mn = 0;
      for (const k of varor) { const nj = nojeAv(s, v, p, k); if (nj <= 0) continue; if (!FOOD.includes(k)) kund(p, k, nj); else if (nj > mn) { mn = nj; mk = k; } }
      if (mn > 0) kund(p, mk, mn);
      continue;
    }
    let bast = 0, bk = '';
    for (const k of varor) { const nj = nojeAv(s, v, p, k); if (nj > bast) { bast = nj; bk = k; } }
    if (bast > 0) kund(p, bk, bast);
  }
  // gästerna som kan betala det en vanlig kund betalar (steg 15.1.13)
  const k0 = varor[0]!, g = V.gaster?.(s, (V.grund?.(k0) ?? grundvarde(k0)) + V.snitt(k0) * FORETAG.del) ?? 0;
  if (g > 0) { perVara[k0] = (perVara[k0] ?? 0) + g; vinstVara[k0] = (vinstVara[k0] ?? 0) + g * V.snitt(k0) * FORETAG.del; }
  const lart = s.foretagLart?.[v]; // det byn lärt sig av ett stängt företag (stangning.ts)
  if (lart !== undefined) for (const k in perVara) { perVara[k] *= lart; vinstVara[k] *= lart; }
  // det som redan säljs (steg 15.1.13): ett öppet företag med det det sålt (affären per vara), ett som inte öppnat med det det
  // väntade sig när det startade, och bara från samma vara
  for (const f of foretagOf(s)) {
    if (!f.verk.includes(v) || f === utan) continue; // utan: företaget självt, när det räknar vad det tjänar (steg 15.1.24)
    const oppet = harDisk(s, f), sald = (k: string) => V.hylla ? (oppet ? f.saltVara?.[k] ?? 0 : f.vantat?.[`${v}:${k}`] ?? 0) : 0;
    if (V.hylla) for (const k in perVara) { const d = Math.min(perVara[k]!, sald(k)); if (d > 0) { vinstVara[k] *= 1 - d / perVara[k]!; perVara[k] -= d; } }
    else {
      const tot = Object.values(perVara).reduce((a, n) => a + n, 0), d = Math.min(tot, oppet ? f.salt?.[v] ?? 0 : f.vantat?.[v] ?? 0);
      if (tot > 0 && d > 0) for (const k in perVara) { vinstVara[k] *= 1 - d / tot; perVara[k] *= 1 - d / tot; }
    }
  }
  if (prov) { // den tänkta efterfrågan gäller bara ett företag som inte prövats: det som prövats säljer det det sålt per dygn (f.salt)
    const e = Object.values(perVara).reduce((a, n) => a + n, 0), del = e > 0 ? Math.min(1, (prov.salt?.[v] ?? 0) * FORETAG.minne / e) : 0;
    for (const k in perVara) { perVara[k] *= del; vinstVara[k] *= del; }
  }
  return { kunder: Object.values(perVara).reduce((a, n) => a + n, 0), vinst: Object.values(vinstVara).reduce((a, n) => a + n, 0), perVara, vinstVara };
}
// det företaget väntar sig när verksamheterna verk tas upp (steg 15.1.13): per verksamhet, och för affären per vara
function vantas(s: State, ag: number, verk: string[]) {
  const ut: Record<string, number> = {};
  for (const v of verk) { const e = efterfragan(s, v, ag); ut[v] = e.kunder; if (VERKSAMHETER[v].hylla) for (const k in e.perVara) ut[`${v}:${k}`] = e.perVara[k]!; }
  return ut;
}
export interface Forsok { ag: number; verk: string[]; poang: number; kunder: number }
// vad det är värt för ag att starta verksamheterna verk: vinsten per dygn minus arbetet och huset
export const startPoang = (s: State, ag: number, verk: string[], kostar = husKostnad(foretagPlats(verk)), utan?: Foretag, prov?: Foretag): Forsok => medVagt(() => startPoangNu(s, ag, verk, kostar, utan, prov));
function startPoangNu(s: State, ag: number, verk: string[], kostar: number, utan?: Foretag, prov?: Foretag): Forsok {
  const p = foretagare(s, ag);
  if (!p) return { ag, verk, poang: 0, kunder: 0 };
  let kunder = 0, ut = -kostar / FORETAG.ar;
  for (const v of verk) {
    const e = utan || prov ? efterfragan(s, v, ag, utan, prov) : minnsI(vagt?.efter, `${v}|${ag}`, () => efterfragan(s, v, ag)), V = VERKSAMHETER[v], tim = FORETAG.timKund * egetVarde(s, p);
    kunder += e.kunder;
    // per vara (steg 15.1.96 och 16.3.234): kunnandet i varans arbete. Det en person inte har över gör hen själv: det kostar hens
    // tid, som tiden vid disken, och materialet när det är värt mer än varan. Byn och kyrkan säljer bara det de äger
    const har = harVaror(s, ag);
    for (const k in e.perVara) {
      const n = e.perVara[k]!, gor = ag > 0 && !V.egen ? gorKostnad(s, p, k) : undefined;
      ut += e.vinstVara[k]! * V.kunnande(p, s, k) - n * tim;
      if (gor) ut -= Math.max(0, n - har(k)) * (gor.tid + Math.max(0, gor.material - (V.grund?.(k) ?? grundvarde(k))));
    }
  }
  // läggningen: den som är driftig och modig startar hellre
  const lagg = clamp((stat(p, 'flit', s.now) + stat(p, 'mod', s.now) + stat(p, 'karisma', s.now)) / (3 * EGENSKAP.mitt), 0.3, 1.7);
  return { ag, verk, poang: ut > 0 ? ut * lagg : ut, kunder };
}
// alla som kan starta ett företag nu: vuxna som inte har något, byn och kyrkorna, om de äger så mycket att det minsta huset går att betala
export function startare(s: State): number[] {
  const f = formogenheter(s), kostar = Math.min(...Object.keys(VERKSAMHETER).map(v => husKostnad(foretagPlats([v])))), har = new Set(foretagOf(s).map(q => q.ag)), ut: number[] = [];
  if (!har.has(BYN) && f.byn >= kostar) ut.push(BYN);
  for (const t of s.tron ?? []) { const id = kyrkaId(t.id); if (t.slut === undefined && !har.has(id) && (f.egen.get(id) ?? 0) >= kostar) ut.push(id); }
  for (const p of living(s)) if (!p.gast && ageOf(p, s.now) >= ALDER.vuxen && !har.has(p.id) && (f.egen.get(p.id) ?? 0) >= kostar) ut.push(p.id);
  return ut;
}
// det bästa förslaget: varje verksamhet för sig, och varje par som delar en rumstyp (steg 16.3.236)
export const bastaStart = (s: State): Forsok | undefined => medVagt(() => bastaStartNu(s));
function bastaStartNu(s: State): Forsok | undefined {
  const forslag = [...Object.keys(VERKSAMHETER).map(v => [v]), ...delarRum()];
  let bast: Forsok | undefined;
  for (const ag of startare(s)) for (const verk of forslag) { const f = startPoang(s, ag, verk); if (f.poang > (bast?.poang ?? 0)) bast = f; }
  return bast;
}
// det bästa tillägget: ett företag som har sitt hus tar upp en verksamhet till, med samma poäng som ett nytt. Det kostar stationen
// som inte redan finns, och golvet huset behöver byggas ut med för att rymma den (steg 15.1.15)
export interface Utok extends Forsok { f: Foretag }
export const foretagGolv = (s: State, f: Foretag) => foretagRum(s, f).reduce((n, r) => n + r.tiles.length, 0);
export const utokKostnad = (s: State, f: Foretag, v: string) => {
  const har = foretagStationer(f.verk), sak = VERKSAMHETER[v].sak, golv = foretagGolv(s, f), behov = foretagPlats([...f.verk, v]);
  return (sak && !har.includes(sak) ? sakKostnad(sak) : 0) + (behov > golv ? husKostnad(behov) - husKostnad(golv) : 0);
};
const sakKostnad = (k?: string) => Object.entries((RECEPT as Record<string, { av?: Record<string, number> }>)[k ?? '']?.av ?? {}).reduce((a, [q, n]) => a + n * grundvarde(q), 0);
export const bastaUtok = (s: State): Utok | undefined => medVagt(() => bastaUtokNu(s));
function bastaUtokNu(s: State): Utok | undefined {
  let bast: Utok | undefined;
  for (const f of foretagOf(s)) if (foretagRum(s, f).length) for (const v of Object.keys(VERKSAMHETER)) if (!f.verk.includes(v)) {
    const q = startPoang(s, f.ag, [v], utokKostnad(s, f, v));
    if (q.poang > (bast?.poang ?? 0)) bast = { ...q, f };
  }
  return bast;
}
// det företaget heter efter ägarens namn: varan den väntas sälja mest av i en affär (steg 15.1.96: Hildulfs krukor), annars sortNamn
const sortEfter = (verk: readonly string[], vantat: Record<string, number> | undefined) => {
  const mest = verk.length === 1 && VERKSAMHETER[verk[0]!]?.hylla ? Object.entries(vantat ?? {}).filter(([q]) => q.startsWith(verk[0] + ':')).sort((a, b) => b[1] - a[1])[0] : undefined;
  return mest && mest[1] > 0 ? varuOrd(mest[0].slice(verk[0]!.length + 1)) : sortNamn(verk).toLowerCase();
};
// Företaget heter efter sina verksamheter (steg 16.3.236). Har de ändrats från fore så att en kombination blivit hel eller brutits,
// eller den första är en annan, får företaget och dess hus det nya namnet: Hildulfs servering blir Hildulfs taverna och tvärtom.
// Ger slutet på loggraden: ", och heter nu Hildulfs taverna", eller en tom sträng
export function namnEfterVerk(s: State, f: Foretag, fore: readonly string[]): string {
  const kom = kombinationAv(f.verk), gammal = f.namn;
  if (kom === kombinationAv(fore) && (kom || f.verk[0] === fore[0])) return '';
  f.namn = `${agNamn(s, f.ag)} ${sortEfter(f.verk, f.vantat)}`;
  const h = f.hus !== undefined ? husById(s, f.hus) : undefined;
  if (h) h.namn = f.namn;
  return f.namn === gammal ? '' : `, och heter nu ${f.ag > BYN ? f.namn : f.namn[0]!.toLowerCase() + f.namn.slice(1)}`;
}
export function utoka(s: State, f: Foretag, verk: string[]) {
  f.vantat = { ...f.vantat, ...vantas(s, f.ag, verk) };
  const fore = f.verk, gammal = f.namn;
  f.verk = [...f.verk, ...verk];
  for (const v of verk) (f.verkT ??= {})[v] = s.now; // verksamhetens provtid börjar nu (steg 16.3.303)
  count(s, 'foretagUtok'); for (const v of verk) count(s, 'foretagUtok_' + v);
  const p = foretagare(s, f.ag);
  log(s, `${gammal} tog upp något nytt: ${verk.map(v => VERKSAMHETER[v].namn.toLowerCase()).join(' och ')}${namnEfterVerk(s, f, fore)}.`, 'world', p ? [p.id] : []);
}
export function starta(s: State, ag: number, verk: string[]): Foretag {
  const vantat = vantas(s, ag, verk); // innan företaget finns: det drar inte av från sig självt
  const f: Foretag = { id: (s.nextForetag = (s.nextForetag ?? 0) + 1), ag, verk, namn: `${agNamn(s, ag)} ${sortEfter(verk, vantat)}`, t: s.now, vantat };
  (s.foretag ??= []).push(f);
  count(s, 'foretagStart'); for (const v of verk) count(s, 'foretagStart_' + v);
  const p = foretagare(s, ag);
  log(s, `${p?.name ?? 'Byn'} bestämde sig för att starta ett företag: ${f.namn}.`, 'world', p ? [p.id] : []);
  if (forstaGang(s, 'foretag')) kronikaBer(s, 'k_forstaForetag', f.id, { foretag: f.namn, agare: ag > BYN ? p?.name : undefined, byns: ag === BYN });
  return f;
}
// ---------- huset ----------
// företaget som saknar hus får ägarens lediga; annars vill byggsystemet ha ett (naringshus)
// Huset rymmer stationerna verksamheterna behöver (steg 15.1.15): ett hus som är för litet byggs ut (Akut.hus)
const vem = (s: State, f: Foretag) => (tr => tr ? { tro: tr.id } : f.ag > 0 ? { ag: f.ag } : {})(troAvAgare(s, f.ag));
// Alla företag med en företagare vägs mot varandra (steg 15.1.193): det som saknar mest plats, utan hus eller i ett för litet, kommer
// först, så att ett företag utan hus inte står i vägen för de andras utbyggnad. Ett hus som inte står klart har inget golv att mäta än
// Ett hus som revs eller fick en annan funktion är inte företagets längre. Med hus: bara företaget dess ägare har (steg 16.3.469)
foretagKrok.akut = (s, hus) => {
  let bast: { q: Foretag; plats: number; har?: number } | undefined;
  for (const q of foretagOf(s)) {
    if (!foretagare(s, q.ag) || hus && q.ag !== agareAv(hus)) continue;
    const har = foretagetsHus(s, q)?.id, golv = har === undefined ? 0 : foretagGolv(s, q);
    if (har !== undefined && golv <= 0) continue;
    const plats = foretagPlats(q.verk) - golv;
    if (plats > 0 && (!bast || plats > bast.plats)) bast = { q, plats, har };
  }
  if (!bast) return { v: 0, plats: 0 };
  const { q, plats, har } = bast;
  return { v: FORETAG.akut, plats, ...har !== undefined ? { hus: har } : {}, ...vem(s, q) };
};
foretagKrok.namn = (s, a: Akut) => foretagOf(s).find(q => a.hus !== undefined ? q.hus === a.hus : q.hus === undefined && (a.tro !== undefined ? q.ag === kyrkaId(a.tro) : q.ag === (a.ag ?? BYN)))?.namn ?? 'Företaget';
export const foretagRum = (s: State, f: Foretag): Rum[] => f.hus === undefined || !husById(s, f.hus)?.klar ? [] : gridOf(s).rooms.filter(r => r.hus === f.hus && r.tiles.length);
// så många kunder väntas samtidigt, och så många platser vid bord vill företaget ha: inget tak, rummet sätter gränsen (bordVal, steg 16.3.305)
const kunderTill = (s: State, f: Foretag, v: string) => Math.max(f.salt?.[v] ?? 0, living(s).length * FORETAG.andel);
export const vantadeKunder = (s: State, f: Foretag) => f.verk.reduce((n, v) => n + kunderTill(s, f, v), 0);
foretagBord.rum = s => foretagOf(s).flatMap(f => f.verk.some(v => rumAv(v).includes('matsal')) ? foretagRum(s, f).slice(0, 1).map(r => ({ r, folk: Math.max(2, Math.round(vantadeKunder(s, f) * FORETAG.samtidigt * 2)) })) : []);
// företagens stationer (steg 16.3.158): disken (kassa.ts) och varubordet (affar.ts) står bara i rummet hos ett företag som saknar
// en (finns inget sådant rum med plats står de ingenstans), och nattlogiets bädd (verksamheter.ts) står i logiets rum när alla
// bybor har en bädd, annars där byns bäddar står och sedan i logiet
const logiBadd = (s: State, k: string) => iRummet(s, k, foretagBord.baddRum(s));
satPlats({
  disk: (s, k) => iRummet(s, k, foretagBord.diskRum(s)),
  varubord: (s, k) => iRummet(s, k, foretagBord.varuRum(s)),
  halmbadd: (s, k, _p, allman) => (utanBadd(s) ? undefined : logiBadd(s, k)) ?? allman() ?? logiBadd(s, k),
});
const rumAv = (v: string): readonly string[] => (r => r === undefined ? [] : typeof r === 'string' ? [r] : r)(VERKSAMHETER[v]?.rum);
// verksamheterna som är öppna: rummet har sin rumstyp
export function oppna(s: State, f: Foretag): string[] {
  const rum = foretagRum(s, f);
  return f.verk.filter(v => rum.some(r => rumAv(v).some(q => rumTaggar(s, r).has(q as never))));
}
// ---------- de anställda (steg 14.1.7, dagsarbetet) ----------
// det en kund ger utöver varan, efter det som sålts
export const saltAv = (f: Foretag) => Object.values(f.salt ?? {}).reduce((a, b) => a + b, 0);
export const kundVinst = (f: Foretag) => Math.max(0, saltAv(f) >= 0.5 ? (f.vinst ?? 0) / saltAv(f) : 1);
// så mycket företaget får i silver för n av varan k i verksamheten v (prisAv i kassa.ts, satt i steg.ts)
export const varuprisKrok = { f: (_s: State, _f: Foretag, _v: string, _k: string, _n: number): number => 0 };
// varorna som fattas i ägarens förrådsmål när lönerna görs upp (steg 16.3.240): det ägarens timmar inte räckte till att göra. Det som
// serveras fyller målet tillsammans, vilken rätt eller dryck det än är, och varubordets varor fattas var för sig. ks = det som fyller
// bristen, och n = så många. En vara som ägaren säljer i flera företag räknas i det första
interface Varubrist { v: string; ks: readonly string[]; n: number }
export function varorSomFattas(s: State, f: Foretag): Varubrist[] {
  const verk = f.verk.filter(v => !VERKSAMHETER[v]?.egen), serverar = verk.filter(v => VERKSAMHETER[v]?.slag), forst = (k: string) => foretagOf(s).find(q => q.ag === f.ag && q.saltVara?.[k]) === f;
  const salda = Object.keys(f.saltVara ?? {}).filter(k => forst(k) && foretagMal(s, f.ag, k) > 0), kvar = new Set(salda), ut: Varubrist[] = [];
  for (const v of serverar) {
    const V = VERKSAMHETER[v], ks = salda.filter(V.slag!);
    for (const k of ks) kvar.delete(k);
    if (ks.length) ut.push({ v, ks: (V.vatska ? DRYCKER : FOOD).filter(V.slag!), n: ks.reduce((n, k) => n + foretagMal(s, f.ag, k), 0) - saljKrok.servera(s, f.ag, ks[0]!).har });
  }
  const hylla = verk.find(v => VERKSAMHETER[v]?.hylla);
  if (hylla) for (const k of kvar) ut.push({ v: hylla, ks: [k], n: foretagSaknar(s, f.ag, k) });
  return ut.map(b => ({ ...b, n: Math.floor(b.n + 1e-9) })).filter(b => b.n >= 1);
}
// anställningen i företaget, som valet och budet prövar arbetet i (tjanst.ts)
const tjanstI = (f: Foretag): Tjanst => ({ ag: f.ag, f: f.id, hus: f.hus, namn: f.namn, arbeten: [...new Set(f.verk.flatMap(v => VERKSAMHETER[v]?.arbeten ?? []))] });
// arbetet med varorna som fattas, för den q som kan göra dem i arbetet åt ägaren: timmen är värd priset på det som går att göra av det som
// fattas, delat med timmarna det tar
function varuArbete(s: State, f: Foretag, brist: readonly Varubrist[], q: Person): LonArbete[] {
  return brist.flatMap(({ v, ks, n }) => {
    const satt = varuVerk(s, q, tjanstI(f), ks).map(({ k, verk, hogst }) => { const m = Math.min(n, hogst); return { tim: varuprisKrok.f(s, f, v, k, m) / (m * verk), timMax: m * verk }; }).filter(a => a.tim > 0);
    return satt.length ? [satt.reduce((a, b) => b.tim > a.tim ? b : a)] : [];
  });
}
// Budet är de timmar i företagets arbeten som ägaren inte hann, för en och samma anställda. Vid disken är det kunderna som gått utan att
// bli betjänade: en timme till där är värd det de hade gett. I varorna är det de som fattas (steg 16.3.240).
// Taket är det ägaren kan betala med, silvret och det hen har över, som i resten av dagsarbetet (steg 15.1.27)
DAGSVERK.foretag = { namn: 'Företaget', sym: '💰', gor: (_s, a, _p, tk) => tk?.at === a.av, // alla företagets arbeten, som valet gett den anställda åt ägaren (steg 16.3.239)
  tjanst: (s, mal) => { const f = foretagOf(s).find(q => q.id === mal); return f && tjanstI(f); },
  bud: s => foretagOf(s).flatMap(f => {
    const g = f.lamnat ?? 0, p = foretagare(s, f.ag);
    if (!p || !foretagRum(s, f).length) return [];
    const brist = varorSomFattas(s, f);
    return g > 0 || brist.length ? [{ av: f.ag, antal: 1, tim: kundVinst(f) / FORETAG.timKund, tak: formaga(s, f.ag), timMax: g * FORETAG.timKund, mal: f.id, fler: (q: Person) => varuArbete(s, f, brist, q), kan: (q: Person) => q.id !== p.id && !familjOf(s, p.id).includes(q) }] : [];
  }) };
// ---------- varje timme och dygn (TAKTER) ----------
export function foretagTimme(s: State) {
  if (!s.foretag?.length) return;
  const tagna = new Set<number>();
  for (const f of s.foretag) if (f.hus !== undefined) {
    const h = foretagetsHus(s, f);
    if (!h) { f.hus = f.salu = undefined; continue; } // huset revs eller fick en annan funktion: utan hus är företaget inte till salu, och i nästa hus prövas det igen (dygnet i stangning.ts, steg 16.3.561)
    const ag = agareAv(h);
    if (ag !== f.ag) f.ag = ag; // företaget följer huset när det ärvs
    tagna.add(h.id);
  }
  for (const f of s.foretag) if (f.hus === undefined) { const h = husAv(s, f.ag).find(q => !tagna.has(q.id)); if (h) { f.hus = h.id; tagna.add(h.id); } }
  s.foretag = s.foretag.filter(f => f.hus !== undefined || f.ag === BYN || foretagare(s, f.ag) || troAvAgare(s, f.ag)); // ägaren dog innan något byggts
}
// det ägaren sålt per dygn av varje vara, ägarens förrådsmål (steg 15.1.97, forradsmal.ts): det sålda glöms med FORETAG.minne,
// så det som sålts på ett dygn är minnet gånger minne
saljKrok.salt = (s, ag) => { const ut: Record<string, number> = {}; for (const f of foretagOf(s)) if (f.ag === ag) for (const k in f.saltVara) ut[k] = (ut[k] ?? 0) + f.saltVara[k]! * FORETAG.minne; return ut; };
// det ägaren har att servera i verksamheterna som säljer k, med det som jäser och kokar åt hen (PA_VAG i tjanst.ts), och kunderna de
// väntar på ett dygn (steg 16.3.239 och 16.3.240)
saljKrok.servera = (s, ag, k) => {
  let har = 0, vill = 0;
  if (!foretagOf(s).some(f => f.ag === ag)) return { har, vill };
  const vag = paVagAt(s, ag);
  for (const f of foretagOf(s)) if (f.ag === ag) for (const v of f.verk) {
    const V = VERKSAMHETER[v];
    if (!V?.slag?.(k)) continue;
    vill += kunderTill(s, f, v);
    for (const q in vag) if (V.slag(q)) har += vag[q]!;
    har += V.vatska ? DRYCKER.filter(V.slag).reduce((n, q) => n + karlAv(s, ag, q).reduce((m, t) => m + t.inne!.n, 0), 0) : FOOD.filter(V.slag).reduce((n, q) => n + ownsId(s, ag, q), 0);
  }
  return { har, vill };
};
// det som görs per dygn före det nya företaget (konkurrens.ts)
export const dygnet: ((s: State) => void)[] = [];
// en gång per dygn (ett år i spelet): den som tjänar mest på det startar ett företag, och det som sålts glöms
export function foretagDygn(s: State) {
  for (const g of dygnet) g(s);
  for (const f of foretagOf(s)) { for (const v in f.salt) f.salt[v] *= 1 - FORETAG.minne; for (const k in f.saltVara) f.saltVara[k] *= 1 - FORETAG.minne; if (f.vinst !== undefined) f.vinst *= 1 - FORETAG.minne; if (f.lamnat !== undefined) f.lamnat *= 1 - FORETAG.minne; }
  // en vara som sålts så lite att ägaren inte längre har något mål för den glöms (steg 16.3.235)
  for (const f of foretagOf(s)) for (const k in f.saltVara) if (!foretagMal(s, f.ag, k)) delete f.saltVara[k];
  const b = bastaStart(s);
  const u = bastaUtok(s);
  if (u && u.poang > (b?.poang ?? 0)) utoka(s, u.f, u.verk);
  else if (b) starta(s, b.ag, b.verk);
}
