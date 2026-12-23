// ---------- det ägaren kan sälja (steg 15.1.96, Ekonomi och handel: Företagen, Att starta, i fliken Människan) ----------
// Varorna är det ägaren har över eller kan göra själv: recept hen kan där materialet finns, rätterna hen kan laga och dryckerna hen
// kan brygga (steg 16.3.234), och det hen samlar, jagar eller fiskar. Kunnandet för en vara är medlet av handeln och färdigheten i
// arbetet som ger varan, och kostnaden är ägarens tid för att göra den gånger det hens tid är värd, och materialet. Så bygger ett
// företag på ägarens styrkor utan någon regel för det.
import { sakOrd } from './ord';
import { SKILLS, type Act, type Person, type Skill, type State } from './typer';
import { ACTS } from './handlingar';
import { SAKER, gruppOf } from './saker';
import { RECEPT, ettAv } from './recept';
import { TILLVERKA } from './tillverka';
import { DJUR, GORS, canMake } from './redskap';
import { knows } from './teknik';
import { kunnaFart } from './kunna';
import { amountOf, iHelaForradet } from './lager';
import { iTjanst, type Tjanst } from './tjanst';
import { ARBETE, grundvarde, varuVarde } from './varde';
import { egetVarde } from './dagsarbete';
import { getable, vatskaMaterial } from './behov';
import type { LagaSatt } from './matlagning';
import type { BryggSatt } from './brygg';
import type { Djurskord } from './boskap';

// maten, drycken och det djuren och kuporna ger har sina sätt i systemens egna filer (rattSatten i matlagning.ts, bryggSatt i brygg.ts
// och DJURSKORD i boskap.ts), satta i steg.ts
export const attGoraKrok: { laga: (s: State, p: Person) => LagaSatt[]; brygg: () => BryggSatt[]; skord: () => Djurskord[] } = { laga: () => [], brygg: () => [], skord: () => [] };

// rad: arbetet i valet (ARBETEN i val.ts) som sättet görs på: projekten för det som görs och samlas, och matens och dryckens egna rader
interface Satt { act: Act; av: Record<string, number>; ger: number; min?: number; tek?: string; gor?: true; rad: string; hamtas?: true /* arbetet hämtar också materialet som fattas (projekten) */; arbete?: BryggSatt['arbete']; skord?: Djurskord /* tas av egna djur eller kupor (steg 16.3.447) */ }
// sätten att få en k: arbetet som gör saken (GORS), tillverkningen (TILLVERKA), det som samlar den, och djuret som ger den
let SATT: Map<string, Satt[]> | undefined;
function sattFor(k: string): Satt[] {
  if (!SATT) {
    const m = new Map<string, Satt[]>(), lagg = (q: string, x: Omit<Satt, 'rad'>, rad?: string) => { const l = m.get(q) ?? []; l.push(rad ? { ...x, rad } : { ...x, rad: 'projekt', hamtas: true }); m.set(q, l); };
    for (const g in GORS) for (const q of GORS[g]!) { const r = (RECEPT as Record<string, { av?: Record<string, number>; min: number; ger?: number }>)[q] ?? SAKER[q]?.skaffa; lagg(q, { act: g as Act, av: r?.av ?? {}, ger: r?.ger ?? 1, min: r?.min, tek: SAKER[q]?.skaffa?.tek, gor: true }); }
    for (const d of Object.values(TILLVERKA)) lagg(d.ger, { act: d.act, av: ettAv(d), ger: d.n, min: d.min, tek: d.tek });
    for (const q in SAKER) { const f = SAKER[q]!.skaffa; if (f?.act && !f.av && ACTS[f.act as Act]) lagg(q, { act: f.act as Act, av: {}, ger: 1, tek: f.tek }); }
    for (const art of Object.values(DJUR) as { sak: string; slakt: Record<string, number> }[]) { const f = SAKER[art.sak]?.skaffa; if (f?.act && ACTS[f.act as Act]) for (const q in art.slakt) lagg(q, { act: f.act as Act, av: {}, ger: art.slakt[q]!, tek: f.tek }); }
    for (const b of attGoraKrok.brygg()) lagg(b.ger, { act: b.act, av: b.av, ger: b.n, min: b.min, tek: b.tek, arbete: b.arbete }, 'brygga'); // dryckerna ur karet och pannan (steg 16.3.234)
    for (const d of attGoraKrok.skord()) { const ger = d.ger(); for (const q in ger) lagg(q, { act: d.act, av: {}, ger: ger[q]!, min: d.min(), skord: d }, d.rad); } // ullen, honungen och vaxet (steg 16.3.447)
    SATT = m;
  }
  return SATT.get(k) ?? [];
}
// färdigheten i arbetet act: handlingens, annars den det också övar (matlagningen vid grytan), annars arbetets, annars arbetet självt när det är en färdighet (samla, jakt, fiske)
const skillAv = (act: Act): Skill => ACTS[act]?.fardighet ?? ACTS[act]?.ovar ?? ((SKILLS as readonly string[]).includes(ACTS[act]?.arbete ?? '') ? ACTS[act]!.arbete as Skill : (SKILLS as readonly string[]).includes(act) ? act as Skill : 'hantverk');
// p kan göra eller skaffa en k nu: tekniken och materialet, och för det djuren och kuporna ger egna sådana
const kan = (s: State, p: Person, x: Satt, k: string) => x.skord ? x.skord.har(s, p.id) : x.gor ? canMake(s, p, k) : (!x.tek || knows(p, x.tek)) && Object.entries(x.av).every(([m, n]) => (vatskaMaterial.ar(m) ? vatskaMaterial.har(s, m) : amountOf(s, m)) >= n);
// det bästa sättet för p att få en k: det som kostar minst av hens tid. laga = rätterna p kan laga nu (matlagning.ts, steg 16.3.234)
// verk = timmarna av vanligt verk, innan hens skicklighet räknas in. duger = de sätt som räknas
function bastSatt(s: State, p: Person, k: string, laga: readonly LagaSatt[] = attGoraKrok.laga(s, p), duger = (x: Satt) => kan(s, p, x, k)): { x: Satt; tim: number; verk: number } | undefined {
  let b: { x: Satt; tim: number; verk: number } | undefined;
  for (const x of [...sattFor(k), ...laga.filter(r => r.ger === k).map((r): Satt => ({ act: r.act, av: r.av, ger: r.n, min: r.min, rad: r.act }))]) {
    if (!duger(x)) continue;
    const mat = varuVarde(x.av) / x.ger, verk = Math.max(0, x.min !== undefined ? x.min / 60 / x.ger : (grundvarde(k) - mat) / ARBETE), tim = verk / kunnaFart(s, p, x.act, k);
    if (!b || tim < b.tim) b = { x, tim, verk };
  }
  return b;
}
// varorna p kan göra eller skaffa själv, av dem i ks
export const kanSkaffaVaror = (s: State, p: Person, ks: Iterable<string>) => { const laga = attGoraKrok.laga(s, p); return [...ks].filter(k => !!bastSatt(s, p, k, laga)); };
// färdigheten för varan k hos p: arbetet hen skulle ge den med (annars det första som ger den, annars hantverket)
export const fardighetFor = (s: State, p: Person, k: string): Skill => { const x = bastSatt(s, p, k)?.x ?? sattFor(k)[0]; return x ? skillAv(x.act) : 'hantverk'; };
// det kostar p att göra en k: hens tid gånger det den är värd, och materialet. Undefined när hen inte kan
export function gorKostnad(s: State, p: Person, k: string): { tid: number; material: number } | undefined {
  const b = bastSatt(s, p, k);
  return b && { tid: b.tim * egetVarde(s, p), material: varuVarde(b.x.av) / b.x.ger };
}
// så många p kan göra på sättet x i arbetet åt ägaren (frågas i iTjanst): projekten hämtar materialet som fattas, och i de andra arbetena
// räcker det till så många satser som ägaren har material till, och stationen och kärlen när arbetet kräver dem (arbete). Av ägarens
// djur och kupor blir det så många k som är mogna att ta nu (skord)
const hogstNu = (s: State, p: Person, x: Satt, k: string) => x.skord ? x.skord.nu(s, p)[k] ?? 0 : x.hamtas ? Infinity : Math.floor(x.arbete ? x.arbete(s, p) : x.ger * Math.min(...Object.entries(x.av).map(([m, n]) => Math.floor(getable(s, p, m) / n + 1e-9))));
// det p kan göra av varorna ks i anställningen t, prövat som arbetet görs: i företagets arbeten och av det ägaren äger (steg 16.3.240).
// verk = timmarna av vanligt verk för en av varan, och hogst = så många som går att göra
export const varuVerk = (s: State, p: Person, t: Tjanst, ks: readonly string[]): { k: string; verk: number; hogst: number }[] => iTjanst(p, t, () => iHelaForradet(() => {
  const laga = attGoraKrok.laga(s, p), duger = (k: string) => (x: Satt) => t.arbeten.includes(x.rad) && (!x.tek || knows(p, x.tek)) && hogstNu(s, p, x, k) >= 1;
  return ks.flatMap(k => { const b = bastSatt(s, p, k, laga, duger(k)); return b && b.verk > 0 ? [{ k, verk: b.verk, hogst: hogstNu(s, p, b.x, k) }] : []; });
}));
// företagets namn efter varan (Hildulfs krukor): gruppens ord i plural, annars sista ordet i sakens namn
const FLER: Record<string, string> = { lerkruka: 'krukor', korg: 'korgar', yxa: 'yxor', kniv: 'knivar', spjut: 'spjut', remsa: 'remsor', plankor: 'plankor', huggen_sten: 'stenar', oljelampa: 'lampor', tval: 'tvål', vattensack: 'vattensäckar', benspade: 'spadar' };
// är ordet en pluralform (steg 16.1.25): ett ord i FLER eller sakernas plural, så att "Rages vattensäckar" är klara och inte färdig
let flertal: Set<string> | undefined;
export const arFlertal = (ord: string) => (flertal ??= new Set([...Object.values(FLER), ...Object.keys(SAKER).map(k => sakOrd(k)[2].split(' ').pop()!)].filter(o => o))).has(ord.toLowerCase());
export const varuOrd = (k: string) => FLER[gruppOf(k)] ?? FLER[k] ?? (SAKER[k]?.namn ?? k).split(' ').pop()!.toLowerCase();
