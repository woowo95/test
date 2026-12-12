import { husById } from './byggnad';
import { type Byggnad, type Fn, BYGGNADER, HUS, bedTile, rumNyckel, sjukKrok, sovRutorFor, sovplatser, verkstadPlats } from './byggnader';
import { type Bit, Hus, MATERIAL, Rum, dorrDef, gridOf } from './byggnad';
import { balans } from './balans';
import { brasorOf } from './brasor';
import { eldPlats } from './karta';
import { SMUTS, flackNu, flackarOf } from './smuts';
import { blodNu, blodOf } from './blod';
import { STATIONER, type StationDef, isKlar, krukaHemma, sovrum, stationDef, stationerOf, storlekAv } from './stationer';
import { FIN, PERFEKT, kvOf } from './kvalitet';
import { krukaPyntQ } from './kruka';
import { PYNT } from './pynt';
import { living } from './folk';
import { HOUR, Person, State, W } from './typer';
import { ljusAt } from './ljus';
import { isLight } from './tid';
import { knows } from './teknik';
import { maladNu } from './malnlatt';

// ---------- rummen och deras taggar (steg 7.2.1) ----------
// Ett rum är det som är inneslutet av väggar och dörrar (gridOf i byggnad.ts räknar fram det när en vägg ändras). Funktionen,
// som säger vem som sover där och vad som får stå där, sitter på rummet (rumFnId i byggnader.ts). Taggarna säger vad rummet
// är av det som står i det: varje rad i RUMSTYPER är en tagg, och ett rum får alla taggar vars krav det uppfyller. Flyttas
// möblerna ändras taggarna. En kombinationstagg visas i stället för sina delar, men delarnas effekter gäller.
// En ny rumstyp blir en rad. Hövdingens sal, hovet och smedjan kommer med det de kräver.
//
// Ur den långa kodkartan (steg 16.1.47):
// Registret `RUMSTYPER`: en rad per tagg med kravet på det som står i rummet (`RumInfo`), grund-, egenskaps- och
// kombinationstaggar; en kombination visas i stället för sina delar (`rumVisas`). Funktionen sitter på rummet:
// `rumFnId`/`rumFnOf` i byggnader.ts ger rummets egen funktion (`Hus.rumFn`, nyckel = rummets minsta ruta) eller husets
// `RUM_PLUS` (steg 12.1.143) säger vilka taggar som passar bra ihop: Varmt och ljust och Fint pyntat ger en god tanke
// (raden rumPlus i TANKAR) hos den som sover eller äter där, och Eget rum vilar man bättre i.
export const RUM = balans('rum', {
  kallGolv: 0.1, // den som sover direkt på ett kallt golv (ligga < 0, stengolvet, steg 16.3.13) vilar så här mycket sämre
  vilaSjuk: 0.1, // en frisk som sover i en sjukstuga vilar så här mycket sämre (steg 12.4.10 och 13.1.14)
  sovrumMax: 2, // ett rum med så här många sovplatser eller färre (och minst en) är ett sovrum; fler är en sovsal
  forradMin: 3, // så många hyllor, kistor, ställ eller lagerrutor innan rummet är ett förråd
  pryttMin: 3, // så många saker som pryder innan rummet är prytt
  smutsMin: 0.2, // en fläck på golvet räknas som smuts när den är så här tydlig
  hyddaMax: 12, // rutor: ett rum med sovplatser och kök räknas som en hydda upp till den här ytan
  salPlatser: 8, // så många sittplatser (bord gånger bordPlatser) en samlingssal har
  bordPlatser: 4, // ungefär så många sitter vid ett bord
  vilaKok: 0.12, // så mycket sämre man vilar i ett kök (rök)
  vilaVerkstad: 0.08, // så mycket sämre man vilar i en verkstad (oljud och spån)
  vilaScen: 0.05, // så mycket sämre man vilar bredvid en scen (oljud på kvällen)
  // rummens plus (steg 12.1.143)
  ljusMin: 0.5, // ljuset inne som räknas som ljust när det är mörkt ute
  plusLjust: 0.04, // tanken för den som sover eller äter i ett varmt och ljust rum
  plusEget: 0.06, // så mycket bättre man vilar i ett eget rum
  plusLast: 0.03, // tanken för den som sover i ett rum med en låst dörr (steg 15.3.4)
  // rummens storlek (steg 16.3.81, Rumstyperna): ett rum som delas med något annat behöver så här mycket av summan av funktionernas
  // storlek, eftersom de delar golv ...
  delat: 0.8,
  delatRutor: 2, // ... och köket och förrådet räknas där som så här många rutor var (raden delad i RUMSTYPER)
});

// det som står i rummet, räknat en gång per rum
export interface RumInfo {
  rutor: number; sov: number; folk: number; bord: number; eld: number; arbete: number; forvar: number; scen: number;
  tork: number; pynt: number; smuts: number; slakt: number; krubba: number; kok: number; bara: Set<string>; vara?: number; smedja?: number; ovning?: number; /* träningsdockor och bågmål (steg 15.5.1) */ vapen?: number; /* vapenställ och rustningsställ (steg 15.5.3) */ skap?: number; badd?: number; sjukTek?: boolean;
}
export type RumSlag = 'grund' | 'egenskap' | 'kombination';
export interface RumsTyp {
  namn: string; ikon: string; om: string; slag: RumSlag;
  krav: (i: RumInfo, t: Set<string>) => boolean;
  delar?: string[]; // kombinationen visas i stället för de här taggarna
  fn?: Fn; // rummets funktion när de som sover flyttar ut (Nytt rum, steg 16.3.9): köket blir ett kök, verkstaden en verkstad
  // storleken (steg 16.3.81): minsta storlek i rutor när folk sover i rummet (saknas: ingen utöver minsta sidan), minsta sida i
  // rutor, storleken i ett rum som delas med något annat (saknas: som annars) och de funktioner raden brukar dela rum med. Listan
  // förbjuder inget: ett delat rum ger minus som annars (RUM_MINUS)
  rutor?: (folk: number) => number; sida?: () => number; delad?: () => number; delarMed?: string[];
}
export const RUMSTYPER = {
  sovrum: { namn: 'Sovrum', ikon: '🛏️', slag: 'grund', om: 'En eller två sover här', krav: i => i.sov >= 1 && i.sov <= RUM.sovrumMax, rutor: n => sovRutorFor(n), sida: () => HUS.minSida, delarMed: ['kok', 'forrad'] },
  sovsal: { namn: 'Sovsal', ikon: '🛏️', slag: 'grund', om: 'Tre eller fler kan sova här', krav: i => i.sov > RUM.sovrumMax, rutor: n => sovRutorFor(n), sida: () => HUS.minSida, delarMed: ['kok', 'forrad', 'matsal'] },
  matsal: { namn: 'Matsal', ikon: 'bord', slag: 'grund', om: 'Här står ett bord, så att man kan äta under tak', krav: i => i.bord >= 1, rutor: () => HUS.salMin, sida: () => HUS.minSida, delarMed: ['kok', 'sovsal'] },
  kok: { namn: 'Kök', ikon: 'lagereld', slag: 'grund', om: 'Här finns en härd, ett örtkök, en bakugn eller en kvarnsten', krav: i => i.eld >= 1 || i.kok >= 1, fn: 'kok', rutor: () => HUS.kokRutor, sida: () => HUS.minSida, delad: () => RUM.delatRutor, delarMed: ['matsal', 'sovrum', 'sovsal', 'forrad'] }, // steg 10.2.92
  forrad: { namn: 'Förråd', ikon: '📦', slag: 'grund', om: 'Hyllor, kistor, ställ eller lagerrutor', krav: i => i.forvar >= RUM.forradMin, rutor: () => HUS.forradPlats, sida: () => HUS.minSida, delad: () => RUM.delatRutor, delarMed: ['kok', 'sovrum', 'sovsal', 'verkstad'] },
  verkstad: { namn: 'Verkstad', ikon: 'verkstad', slag: 'grund', om: 'Här står en arbetsbänk', krav: i => i.arbete >= 1, fn: 'verkstad', rutor: () => verkstadMin(), sida: () => HUS.minSida, delarMed: ['forrad'] },
  affar: { namn: 'Affär', ikon: 'varubord', slag: 'grund', om: 'Här står ett varubord med det som är till salu', krav: i => !!i.vara, sida: () => HUS.minSida },
  scensal: { namn: 'Scensal', ikon: 'scen', slag: 'grund', om: 'Här står en scen', krav: i => i.scen >= 1, sida: () => HUS.minSida },
  vedbod: { namn: 'Vedbod', ikon: 'ved', slag: 'grund', om: 'Bara ved på golvet', krav: i => i.bara.size === 1 && i.bara.has('ved') && i.sov === 0, sida: () => HUS.minSida },
  slakteri: { namn: 'Slakteri', ikon: 'slaktbank', slag: 'grund', om: 'Här står en slaktbänk', krav: i => i.slakt >= 1, sida: () => HUS.minSida },
  fahus: { namn: 'Fähus', ikon: 'krubba', slag: 'grund', om: 'Här står en krubba med hö, och här står djuren i istiden', krav: i => i.krubba >= 1, sida: () => HUS.minSida }, // steg 10.2.88
  torkhus: { namn: 'Torkhus', ikon: 'tork', slag: 'grund', om: 'En torkställning under tak', krav: i => i.tork >= 1, sida: () => HUS.minSida },
  smedja: { namn: 'Smedja', ikon: 'smedja', slag: 'grund', om: 'Här står en ässja och ett städ', krav: i => (i.smedja ?? 0) >= 1, sida: () => HUS.minSida }, // steg 12.2.4 (smedja.ts)
  ovningssal: { namn: 'Övningssal', ikon: 'docka', slag: 'grund', om: 'Här står en träningsdocka, där man tränar under tak', krav: i => (i.ovning ?? 0) >= 1, sida: () => HUS.minSida }, // steg 15.5.3
  varmt: { namn: 'Varmt', ikon: 'lagereld', slag: 'egenskap', om: 'Härden värmer rummet', krav: i => i.eld >= 1 },
  prytt: { namn: 'Prytt', ikon: 'kruka', slag: 'egenskap', om: 'Minst tre saker pryder rummet', krav: i => i.pynt >= RUM.pryttMin },
  trangt: { namn: 'Trångt', ikon: '👥', slag: 'egenskap', om: 'Fler sover här än ytan räcker till', krav: i => i.folk > i.sov },
  smutsigt: { namn: 'Smutsigt', ikon: '😣', slag: 'egenskap', om: 'Smuts på golvet', krav: i => i.smuts >= 1 },
  hydda: { namn: 'Hydda', ikon: '🏠', slag: 'kombination', om: 'Man sover och lagar mat i samma lilla rum', krav: (i, t) => (t.has('sovrum') || t.has('sovsal')) && t.has('kok') && i.rutor <= RUM.hyddaMax, delar: ['sovrum', 'sovsal', 'kok'] },
  langhus: { namn: 'Långhus', ikon: '🏠', slag: 'kombination', om: 'Sovsal, kök och matsal i ett', krav: (i, t) => t.has('sovsal') && t.has('kok') && t.has('matsal') && i.sov >= HUS.langhus, delar: ['sovsal', 'kok', 'matsal'] },
  storstuga: { namn: 'Storstuga', ikon: '🏠', slag: 'kombination', om: 'Kök och matsal, och ingen sover här', krav: (i, t) => t.has('kok') && t.has('matsal') && i.sov === 0, delar: ['kok', 'matsal'] },
  samlingssal: { namn: 'Samlingssal', ikon: '🪑', slag: 'kombination', om: 'Bord i ett varmt rum med många sittplatser, och ingen sover här', krav: (i, t) => t.has('matsal') && t.has('varmt') && i.bord * RUM.bordPlatser >= RUM.salPlatser && i.sov === 0, delar: ['matsal', 'varmt'] },
  // sjukstugan (steg 13.1.14, mobler.ts): bäddar i ett varmt rum med en hylla eller kista för salvan, förbanden och teet, när byn
  // kan tekniken. Kravet frågar bara det som står i rummet (inte vem som sover där), så att valet av sovplats kan fråga det
  sjukstuga: { namn: 'Sjukstuga', ikon: 'sjukbadd', slag: 'kombination', om: 'Bäddar i ett varmt rum med en hylla eller kista för salvan och förbanden. Här vilar de sjuka och skadade och läker fortare', krav: i => sjukstugaKrav(i), delar: ['sovrum', 'sovsal', 'varmt'] },
  // hirdhuset (steg 15.5.3, Striden i detalj: Hären): en träningsdocka och ett vapenställ i ett rum där ingen sover
  hirdhus: { namn: 'Hirdhus', ikon: 'docka', slag: 'kombination', om: 'En träningsdocka och ett vapenställ, och ingen sover här. Här tränar hirden och här står byns vapen', krav: (i, t) => t.has('ovningssal') && (i.vapen ?? 0) >= 1 && i.sov === 0, delar: ['ovningssal', 'forrad'] },
  gillesal: { namn: 'Gillesal', ikon: 'scen', slag: 'kombination', om: 'En samlingssal med en scen', krav: (_i, t) => t.has('samlingssal') && t.has('scensal'), delar: ['samlingssal', 'scensal'] },
} satisfies Record<string, RumsTyp>;
export type RumTagg = keyof typeof RUMSTYPER;
const TYPER = RUMSTYPER as Record<string, RumsTyp>;
export const RUMSTYP_LIST = Object.keys(RUMSTYPER) as RumTagg[];

// taggar som passar dåligt ihop ger ett minus i stället för att vara förbjudna. a och b = taggarna, vila = så mycket sämre man vilar
export interface RumMinus { namn: string; a: RumTagg[]; b: RumTagg[]; vila?: number; vem?: (s: State, p: Person) => boolean } // vem: bara den som vilan gäller (annars alla)
export const sjukstugaKrav = (i: RumInfo) => (i.badd ?? 0) >= 1 && i.eld >= 1 && (i.skap ?? 0) >= 1 && !!i.sjukTek;
export const RUM_MINUS: RumMinus[] = [
  { namn: 'Rök där man sover', a: ['kok'], b: ['sovrum', 'sovsal'], vila: RUM.vilaKok },
  { namn: 'Oljud och spån där man sover', a: ['verkstad'], b: ['sovrum', 'sovsal'], vila: RUM.vilaVerkstad },
  { namn: 'Oljud på kvällen', a: ['scensal'], b: ['sovrum', 'sovsal'], vila: RUM.vilaScen },
  { namn: 'Blod och smuts vid maten', a: ['slakteri'], b: ['kok', 'matsal'] },
  { namn: 'Råttor vid sovplatserna', a: ['forrad'], b: ['sovrum', 'sovsal'] },
  { namn: 'Trångt och smutsigt', a: ['trangt'], b: ['smutsigt'] },
  { namn: 'Frisk bland de sjuka', a: ['sjukstuga'], b: ['sjukstuga'], vila: RUM.vilaSjuk, vem: (s, p) => !sjukKrok.vill(s, p) }, // steg 13.1.14: bara den friska vilar sämre i sjukstugan
];

// taggar som passar bra ihop ger ett plus (steg 12.1.143), på samma sätt som RUM_MINUS. krav frågar taggarna (t) och om det är ljust
// inne när det är mörkt ute (ljust); vila = så mycket bättre man vilar där, tanke = den goda tanken hos den som sover eller äter där.
// Villkoren läser RUMSTYPER (slag), inte en fast lista, så att en ny tagg räknas med av sig själv. Pyntet räknas i rummets finhet (steg 14.1.1)
// sov: tanken bara för den som sover där, inte den som äter (steg 15.3.4). i = det rummet har som inte är en tagg: en låst dörr
export interface RumPlus { id: string; namn: string; ikon: string; om: string; krav: (t: Set<string>, ljust: boolean, i?: { last: boolean }) => boolean; vila?: number; tanke?: number; sov?: true }
export const RUM_PLUS: RumPlus[] = [
  { id: 'ljust', namn: 'Varmt och ljust', ikon: 'lagereld', om: 'Ett varmt rum med ljus inne när det är mörkt ute', krav: (t, ljust) => t.has('varmt') && ljust, get tanke() { return RUM.plusLjust; } },
  // ett sovrum som inte delas med någon annan funktion: ingen annan grundtagg i RUMSTYPER
  // tryggt bakom en låst dörr (steg 15.3.4): en dörr i rummets väggar är låst (last i DORRAR)
  { id: 'last', namn: 'Låst dörr', ikon: 'lasdorr', om: 'Ett rum med en låst dörr, där man sover tryggt', krav: (_t, _l, i) => !!i?.last, get tanke() { return RUM.plusLast; }, sov: true },
  { id: 'eget', namn: 'Eget rum', ikon: '🛏️', om: 'Ett sovrum som inte delas med någon annan funktion', krav: t => t.has('sovrum') && [...t].every(k => k === 'sovrum' || TYPER[k]?.slag !== 'grund'), get vila() { return RUM.plusEget; } },
];
const PLUS_TANKE: Record<string, string> = { ljust: 'Varmt och ljust inne', eget: 'Har ett eget rum', last: 'Sov tryggt bakom en låst dörr' };
export const rumPlusTanke = (id: string) => PLUS_TANKE[id] ?? id;

// en station hör till rummet när någon av dess rutor ligger i det (rummets ruta och finheten räknar likadant)
export const stationIRum = (t: { x: number; y: number; k: string; rot?: unknown }, rutor: Set<number>) => {
  const { w, h } = storlekAv(t as Parameters<typeof storlekAv>[0]);
  for (let y = t.y; y < t.y + h; y++) for (let x = t.x; x < t.x + w; x++) if (rutor.has(y * W + x)) return true;
  return false;
};
// utanFolk: utan att räkna vem som sover där (valet av sovplats frågar om rummet är en sjukstuga, steg 13.1.14)
// utanLagret: utan förrådet och smutsen på golvet, för den som bara frågar efter stationerna och elden (sjukstugan, arStuga i mobler.ts)
export function rumInfo(s: State, r: Rum, utanFolk = false, utanLagret = false): RumInfo {
  const rutor = new Set(r.tiles), i: RumInfo = { rutor: r.tiles.length, sov: sovplatser(s, r), folk: 0, bord: 0, eld: 0, arbete: 0, forvar: 0, scen: 0, tork: 0, pynt: 0, smuts: 0, slakt: 0, krubba: 0, kok: 0, bara: new Set(), sjukTek: living(s).some(q => knows(q, 'sjukstuga')) };
  if (!utanFolk) for (const p of living(s)) { const t = bedTile(s, p); if (t !== undefined && rutor.has(t)) i.folk++; }
  for (const t of stationerOf(s)) {
    if (!isKlar(t) || !stationIRum(t, rutor)) continue;
    const d = stationDef(t.k);
    if (!d) continue;
    if (d.platser) i.bord++;
    if (d.forvar) i.forvar++;
    if (d.vara) i.vara = (i.vara ?? 0) + 1; // varubordet (steg 14.1.8)
    if (d.pynt) i.pynt++;
    // vad stationen räknas som i rummet står på dess rad i STATIONER (steg 15.5.1); en station där något görs är annars en arbetsbänk,
    // utom kökets stationer, som gör rummet till ett kök, och disken (steg 15.1.16)
    for (const rr of stationRakning(d)) i[rr] = (i[rr] ?? 0) + 1;
    if (d.sover) { i.badd = (i.badd ?? 0) + 1; if (husById(s, r.hus)?.fn === 'naringshus') i.sov++; } // nattlogiets bäddar är gästernas sovplatser (steg 14.1.12) // halmbädden och sängen
    if (t.k === 'hylla' || t.k === 'kista') i.skap = (i.skap ?? 0) + 1; // för salvan och förbanden i sjukstugan (steg 13.1.14)
    if (d.fahus) i.krubba++;
    if (d.varmer) i.eld++; // fyrfatet värmer rummet som en härd (taggen Varmt, steg 12.4.11)
    if (d.kok) i.kok++;
  }
  const e = eldPlats(s);
  if (rutor.has(e.y * W + e.x)) i.eld++;
  for (const f of brasorOf(s)) if (f.at && rutor.has(f.at.y * W + f.at.x)) i.eld++;
  if (utanLagret) return i;
  const lagret = new Set<number>();
  for (const a of s.stackar ?? []) { const t = a.y * W + a.x; if (rutor.has(t) && a.n > 0) { i.bara.add(a.k); lagret.add(t); } }
  i.forvar += lagret.size;
  for (const v of smutsRutor(s, r).values()) i.smuts += v;
  return i;
}

// smutsen på rummets golv, per ruta: en toahög väger tyngre (steg 11.1.73), en ruta med blod som syns räknas som en fläck
// (steg 14.1.2). Det som bleknat räknas inte
export function smutsRutor(s: State, r: Rum): Map<number, number> {
  const rutor = new Set(r.tiles), ut = new Map<number, number>();
  for (const f of flackarOf(s)) if (rutor.has(f.i) && flackNu(f, s.now) >= RUM.smutsMin) ut.set(f.i, (ut.get(f.i) ?? 0) + (f.k === 'toa' ? SMUTS.toaInne : 1));
  const blod = new Set<number>();
  for (const b of blodOf(s)) { const i = Math.floor(b.y) * W + Math.floor(b.x); if (rutor.has(i) && blodNu(b, s.now) >= SMUTS.blodSyns) blod.add(i); }
  for (const i of blod) ut.set(i, (ut.get(i) ?? 0) + 1);
  return ut;
}

// taggarna räknas högst en gång i timmen per rum, och om när något byggs (de frågar bara det som redan står)
const cache = new WeakMap<State, { v: string; m: Map<string, Set<RumTagg>> }>();
export function rumTaggar(s: State, r: Rum): Set<RumTagg> {
  const v = `${s.byggV ?? 0}:${Math.floor(s.now / HOUR)}:${stationerOf(s).length}`, key = r.tiles.length ? String(Math.min(...r.tiles)) : `t${r.id}`;
  let c = cache.get(s);
  if (!c || c.v !== v) { c = { v, m: new Map() }; cache.set(s, c); }
  let t = c.m.get(key);
  if (t) return t;
  t = taggarAv(rumInfo(s, r));
  c.m.set(key, t);
  return t;
}
// ---------- rummens storlek (steg 16.3.81, Rumstyperna) ----------
// vad en station räknas som i rummet: raden rum i STATIONER, annars en arbetsbänk när något görs vid den, utom kökets stationer och disken
export const stationRakning = (d: StationDef) => d.rum ?? (d.gor.length && !d.kok && !d.disk ? ['arbete' as const] : []);
// verkstadens minsta storlek: den minsta arbetsbänken som står inne, med golvet framför och det verkstaden har till (verkstadPlats i byggnader.ts)
let vMin: number | undefined;
export const verkstadMin = () => vMin ??= Math.min(...Object.entries(STATIONER as Record<string, StationDef>).filter(([, d]) => !!d.inne && (stationRakning(d) as string[]).includes('arbete')).map(([k]) => verkstadPlats(k)));
// Ett rum med funktionerna t (taggar i RUMSTYPER), där folk sover, måste ha minst rutor golvrutor och minst sida rutor på den
// kortaste sidan: summan av grundtaggarnas storlek (raden rutor), och i ett rum med flera grundtaggar RUM.delat av summan, där
// en rad med delad räknas så. Byggplanens kontroll av ritningen (ritningOk i byggplan.ts) prövar varje rum en ritning gör
export interface RumPlan { t: Iterable<string>; folk: number; rutor: number; sida: number }
export function rumKrav(t: Iterable<string>, folk: number): { rutor: number; sida: number } {
  const g = [...new Set(t)].map(k => TYPER[k]).filter(d => d?.slag === 'grund'), delat = g.length > 1;
  const sum = g.reduce((n, d) => n + (delat && d.delad ? d.delad() : d.rutor?.(folk) ?? 0), 0);
  return { rutor: Math.ceil((delat ? RUM.delat : 1) * sum - 1e-9), sida: Math.max(0, ...g.map(d => d.sida?.() ?? 0)) };
}
export const rumRymmer = (r: RumPlan) => { const k = rumKrav(r.t, r.folk); return r.rutor >= k.rutor && r.sida >= k.sida; };
// grundtaggarna i ett rum med byggnadens funktion fn (en rad i BYGGNADER) där folk sover: en sovplats om man sover där, annars
// radens rumstyp
export function fnTaggar(fn: string, folk: number): RumTagg[] {
  const b = (BYGGNADER as Record<string, Byggnad>)[fn];
  if (!b) return [];
  if (b.sover) return [folk > RUM.sovrumMax ? 'sovsal' : 'sovrum'];
  return b.rumstyp && b.rumstyp in TYPER ? [b.rumstyp as RumTagg] : [];
}
// grundtaggarna ur det som står i ett rum
export const grundTaggar = (i: RumInfo): RumTagg[] => [...taggarAv(i)].filter(k => TYPER[k].slag === 'grund');
// den kortaste sidan av rutorna (deras yttre rektangel)
export function sidaAv(tiles: number[]) {
  if (!tiles.length) return 0;
  const xs = tiles.map(i => i % W), ys = tiles.map(i => Math.floor(i / W));
  return Math.min(Math.max(...xs) - Math.min(...xs) + 1, Math.max(...ys) - Math.min(...ys) + 1);
}
// taggarna ur det som står i ett rum (också ett tänkt rum: sidorna av en mellanvägg, steg 16.3.9)
export function taggarAv(i: RumInfo): Set<RumTagg> {
  const set = new Set<string>();
  // i registrets ordning: en kombination kan fråga efter en tagg som står före den
  for (const k of RUMSTYP_LIST) if (TYPER[k].krav(i, set)) set.add(k);
  return set as Set<RumTagg>;
}
// taggen som ger rummet en egen funktion när ingen sover där (köket, verkstaden), eller undefined
export const taggFn = (t: Set<RumTagg>): Fn | undefined => [...t].map(k => TYPER[k].fn).find(f => f !== undefined);
// taggarna som visas: en kombination står i stället för sina delar
export function rumVisas(s: State, r: Rum): RumsTyp[] {
  const t = rumTaggar(s, r), bort = new Set<string>();
  for (const k of t) for (const d of TYPER[k].delar ?? []) bort.add(d);
  return [...t].filter(k => !bort.has(k)).map(k => TYPER[k]);
}
// det som passar bra ihop i rummet (steg 12.1.143). Simuleringen räknar plusen vid timmens början (raden rummens plus i TAKTER,
// steg 12.1.210) och sparar dem i byn, så att svaret inte beror på vem som frågar först; husfliken och vilan läser bara svaret.
// Ett rum som byggts sedan dess har inget plus förrän nästa timme
export function rumPlusTimme(s: State) {
  const m: Record<string, string[]> = {};
  for (const r of gridOf(s).rooms) {
    if (!r.tiles.length) continue;
    const t = rumTaggar(s, r) as Set<string>;
    let ljust = false;
    if (!isLight(s.now) && t.has('varmt')) for (const i of r.tiles) if (ljusAt(s, i % W + 0.5, Math.floor(i / W) + 0.5) >= RUM.ljusMin) { ljust = true; break; }
    const g = gridOf(s), last = r.walls.some(w => { const b = g.at.get(w); return b?.k === 'oppning' && !!dorrDef(b.dorr)?.last; });
    const l = RUM_PLUS.filter(p => p.krav(t, ljust, { last })).map(p => p.id);
    if (l.length) m[rumNyckel(r)] = l;
  }
  s.rumPlus = m;
}
export function rumPlus(s: State, r: Rum): RumPlus[] {
  const l = s.rumPlus?.[rumNyckel(r)];
  return l ? RUM_PLUS.filter(p => l.includes(p.id)) : [];
}
// ---------- rummets finhet (steg 14.1.1, Byggsystemet: Rummens finhet) ----------
// Varje rum har en finhet från 0 till 1, räknad ur det som finns i rummet. Delarna är rader i FINHET_DELAR, var och en 0–1, och
// vikterna är balanstal; smutsen drar av. Räknas vid timmens början (raden rummens finhet i TAKTER) och sparas i byn, så att
// svaret inte beror på vem som frågar först. Den används av priset på huset, tanken hos den som sover eller äter där och
// företagens omdöme
export const FINHET = balans('finhet', {
  mobel: 0.25, vagg: 0.15, golv: 0.1, yta: 0.15, pynt: 0.15, ljus: 0.1, varme: 0.1, // hur mycket varje del väger
  malat: 0.1, // en målad vägg (steg 16.3.18): medlet av färgen som är kvar på rummets väggrutor
  monster: 0.15, // ett golv i mönster (kvaliteten fin eller bättre) är så här mycket finare (steg 16.3.15)
  smuts: 0.4, // ett rum som är fullt av smuts förlorar så här mycket
  ytaFull: 8, // rutor per person som sover i rummet: så mycket är gott om plats
  pyntFull: 2, // så mycket pynt (ett normalt är 1, ett perfekt mästerverk 2,5) är fullt pyntat
  smutsFull: 3, // så många tydliga fläckar är ett rum fullt av smuts
  vanlig: 0.3, // ett vanligt rum: husets pris räknas mot det (forvantan.ts)
});
export interface FinhetDel { id: string; namn: string; vikt: () => number; del: (d: FinhetRum) => number }
interface FinhetRum { s: State; r: Rum; i: RumInfo; mobler: number[]; pynt: number; ljus: boolean }
const medel = (l: number[]) => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
// ett fint golv av ett material med mönster är finare (steg 16.3.15)
const finBit = (b: Bit) => { const M = MATERIAL[b.m], f = M?.fin ?? 0; return b.k === 'golv' && M?.monster && kvOf(b) >= FIN ? Math.min(1, f + FINHET.monster) : f; };
const fint = (d: FinhetRum, rutor: number[], k: 'vagg' | 'golv') => { const g = gridOf(d.s); return medel(rutor.flatMap(i => { const b = g.at.get(i); return b?.k === k ? [finBit(b)] : []; })); };
export const FINHET_DELAR: FinhetDel[] = [
  { id: 'mobel', namn: 'Möblerna', vikt: () => FINHET.mobel, del: d => medel(d.mobler) },
  { id: 'vagg', namn: 'Väggarna', vikt: () => FINHET.vagg, del: d => fint(d, d.r.walls, 'vagg') },
  { id: 'malat', namn: 'Målningen', vikt: () => FINHET.malat, del: d => { const g = gridOf(d.s); return medel(d.r.walls.flatMap(i => { const b = g.at.get(i); return b?.k === 'vagg' ? [maladNu(d.s, b.mal)] : []; })); } },
  { id: 'golv', namn: 'Golvet', vikt: () => FINHET.golv, del: d => fint(d, d.r.tiles, 'golv') },
  { id: 'yta', namn: 'Platsen', vikt: () => FINHET.yta, del: d => Math.min(1, d.r.tiles.length / Math.max(1, d.i.folk) / FINHET.ytaFull) },
  { id: 'pynt', namn: 'Pyntet', vikt: () => FINHET.pynt, del: d => Math.min(1, d.pynt / FINHET.pyntFull) },
  { id: 'ljus', namn: 'Ljuset', vikt: () => FINHET.ljus, del: d => d.ljus ? 1 : 0 },
  { id: 'varme', namn: 'Värmen', vikt: () => FINHET.varme, del: d => d.i.eld >= 1 ? 1 : 0 },
  { id: 'smuts', namn: 'Smutsen', vikt: () => -FINHET.smuts, del: d => Math.min(1, d.i.smuts / FINHET.smutsFull) },
];
// allt som räknas i finheten: delarna (0–1) och summan
export function finhetDelar(s: State, r: Rum): { tal: number; delar: { id: string; namn: string; v: number; vikt: number }[] } {
  const rutor = new Set(r.tiles), d: FinhetRum = { s, r, i: rumInfo(s, r), mobler: [], pynt: 0, ljus: false };
  const pynta = (q: number) => { d.pynt += q / 2; };
  for (const t of stationerOf(s)) {
    if (!isKlar(t) || !stationIRum(t, rutor)) continue;
    const def = stationDef(t.k);
    if (!def) continue;
    if (def.pynt) pynta(Math.min(PERFEKT, kvOf(t) + (def.pyntQ ?? 0) + (t.farg ? PYNT.fargSteg : 0))); // ett färgat pynt är finare för alla (steg 16.3.1)
    else if (def.mobel) d.mobler.push(kvOf(t) / PERFEKT);
  }
  { const g = gridOf(s); for (const i of r.walls) { const b = g.at.get(i); if (b?.pryd) pynta(Math.min(PERFEKT, b.pryd.q + PYNT.fargSteg * maladNu(s, b.pryd.mal))); } } // prydnaderna på huset (steg 16.3.20), en målad ett steg finare tills färgen bleknat (steg 16.3.21)
  for (const p of living(s)) { const k = krukaHemma(s, p), rum = k && sovrum(s, p); if (k && rum === r) pynta(krukaPyntQ(k)); }
  // ett ljus som är tänt eller kan tändas, en uppsatt fackla eller en härd
  d.ljus = d.i.eld >= 1 || (s.ljus ?? []).some(l => { const t = stationerOf(s).find(x => x.id === l.st); return !!t && rutor.has(t.y * W + t.x); }) || (s.uppsatta ?? []).some(u => rutor.has(u.y * W + u.x));
  const delar = FINHET_DELAR.map(x => ({ id: x.id, namn: x.namn, v: x.del(d), vikt: x.vikt() }));
  return { tal: Math.max(0, Math.min(1, delar.reduce((a, x) => a + x.v * x.vikt, 0))), delar };
}
export function finhetTimme(s: State) {
  const m: Record<string, number> = {};
  for (const r of gridOf(s).rooms) if (r.tiles.length) m[rumNyckel(r)] = finhetDelar(s, r).tal;
  s.finhet = m;
}
// rummets finhet (0–1); ett rum som byggts sedan timmens början har ingen än
export const finhetAv = (s: State, r: Rum): number | undefined => s.finhet?.[rumNyckel(r)];
// husets finhet: medlet av rummens, efter deras yta
export function husFinhet(s: State, hus: number): number | undefined {
  let n = 0, v = 0;
  for (const r of gridOf(s).rooms) if (r.hus === hus) { const f = finhetAv(s, r); if (f !== undefined) { n += r.tiles.length; v += f * r.tiles.length; } }
  return n ? v / n : undefined;
}

// det som passar dåligt ihop i rummet
export function rumMinus(s: State, r: Rum): RumMinus[] {
  const t = rumTaggar(s, r);
  return RUM_MINUS.filter(m => m.a.some(k => t.has(k)) && m.b.some(k => t.has(k)));
}
// så stor del av vilan man får i rummet (1 = allt): det som passar dåligt ihop med att sova, och det som passar bra ihop
export function rumVila(s: State, r: Rum | undefined, p?: Person) {
  if (!r) return 1;
  let v = 1;
  for (const m of rumMinus(s, r)) if (m.vila && (!m.vem || p && m.vem(s, p))) v *= 1 - m.vila;
  for (const m of rumPlus(s, r)) if (m.vila) v *= 1 + m.vila; // det som passar bra ihop (steg 12.1.143)
  return v;
}
// vilan som vinns med en mellanvägg (Nytt rum, steg 16.3.9): rummet r delas, och sovsidorna är de delar där folk sover efteråt
// (t = sidans taggar, folk = de som sover där). För varje sovsida: varje minus med vila (och utan vem) som rummet har nu och
// sidan inte har, gånger de som sover där, och pluset Eget rum för var och en där när rummet inte har det och fler sover i
// rummet än ett sovrum rymmer (RUM.sovrumMax)
export function nyttRumVila(s: State, r: Rum, sovsidor: { t: Set<RumTagg>; folk: number }[]): number {
  const nu = rumMinus(s, r).filter(m => m.vila && !m.vem), eget = RUM_PLUS.find(p => p.id === 'eget')!;
  // ett eget rum är värt en vägg när fler sover i rummet än ett sovrum rymmer
  const hadeEget = eget.krav(rumTaggar(s, r) as Set<string>, false) || rumInfo(s, r).folk <= RUM.sovrumMax;
  let v = 0;
  for (const sida of sovsidor) {
    for (const m of nu) if (!(m.a.some(k => sida.t.has(k)) && m.b.some(k => sida.t.has(k)))) v += m.vila! * sida.folk;
    if (!hadeEget && eget.krav(sida.t as Set<string>, false)) v += RUM.plusEget * sida.folk;
  }
  return v;
}
// ett färdigt hus där inget står (inget rum har en tagg) heter tomt hus tills något står där (steg 10.2.39)
export const husTomt = (s: State, h: Hus) => !!h.klar && gridOf(s).rooms.filter(r => r.hus === h.id && r.tiles.length).every(r => rumTaggar(s, r).size === 0);
export const husVisas = (s: State, h: Hus) => husTomt(s, h) ? 'Tomt hus' : h.namn;
