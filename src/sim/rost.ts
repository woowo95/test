import { gement, gen, han, honom, liten } from './ord';
// Omröstningarna och maktens delar (system 8.3). Allt byn avgör är en fråga i registret FRAGOR: vem som får lägga fram den, vilka som
// röstar (kretsen) och vad ett ja gör. Frågan avgörs genom handuppräckning vid elden klockan 20 (rostKvall, från stepStyre). Alla vuxna
// röstar efter egna åsikter och eget intresse, och summan av vikterna avgör (`vikter`, samma tal som i sederna). Här finns också
// ministrarna (registret MINISTRAR), missnöjet och fraktionen. Vad frågan handlar om är en rad i FRAGOR; lagarna (8.4) och kyrkans
// frågor (8.6) lägger till sina rader.
import { DAY, Person, State, fragMinne } from './typer';
import { balans } from './balans';
import { clamp, rnd } from './slump';
import { ALDER, ageOf, alive, byId, count, isKin, living, log, relKey, stat, paKartan } from './folk';
import { kronikaBer } from './historik';
import { allmant, ljugOm } from './rykten';
import { SED_LIST, drar, drarSed, influence } from './seder';
import type { Sed } from './seder';
import { PABUD, type PabudDef, pabudLage, pabudMin, fortroende, pabudAsikt, pabudFraga, pabudFran, ledareOf, ledarVikt, legitimitet, slutarStyre, styreAv, utvisa } from './styre';
import { HUMOR, moodOf } from './humor';
import { notis } from './notiser';
import { kartStridBorja, stridPagar } from './kartstrid';
import { upplev } from './uppvaxt';
import { EFTER } from './efterstrid';
import { rikedom } from './varde';
import { rivScenen } from './stationer';
import { overstePrast } from './kyrka';
import { lagGaller, utanRost } from './lagar';
import { Tro, skalaV, troOf, troende } from './religion';
import { tanke } from './tankar';
import { bynsGrannar } from './grannbyar';
import { gruppIntresse, laggTillGrupper, type GruppVikter } from './grupper';

export const ROST = balans('rost', {
  krigStrider: 6, krigKrigare: 3, // krigshövdingen väljs efter så många strider, när byn har så många krigare
  domareLagar: 2, // domaren väljs när byn har så många lagar
  forvaltareRik: 800, // förvaltaren väljs när byn är så här rik
  byggHus: 4, // byggmästaren väljs när byn har så här många hus (steg 15.4.7)
  provTycke: 0.3, provKvar: 0.05, // när posten prövas (steg 15.4.9): vad man tycker om de två väger så här mycket, och man vill hellre att ministern sitter kvar
  lakeSkill: 6, // den läkekunnige väljs när någon har minst så här i läkekonsten (steg 15.4.6)
  frakSatt: 0.7, // så stort stöd har den fraktionen satt på platsen, när den tog makten
  sparas: 14, // så många omröstningar sparas
  kvall: 1, // så många frågor tas upp varje kväll
  erfarenhet: 0.4, // så mycket mer för en lag (och emot att den tas bort) röstar den som själv drabbats av det lagen kom ur (steg 15.4.12)
  missnojd: 0.4, fraktion: 0.3, lojal: 0.2, // när ledaren lägger fram: emot gånger missnöjet, och mer emot i fraktionen; den lojala för (steg 15.4.13)
  gillar: 0.1, // så mycket det betyder att man gillar den som lägger fram frågan, högst (steg 15.4.11)
  intresse: 0.4, // det egna intresset (steg 15.4.16): gruppens del gånger vikten gånger hur långt talet flyttas, gånger detta (ROSTGRUPPER i grupper.ts)
  humor: 0.1, // humöret jämfört med grundhumöret, gånger frågans kostnad: den som mår dåligt röstar emot det som kostar (steg 15.4.14)
  skillnad: 0.2, // en åsikt om ett påbud ska skilja så här mycket från det som gäller för att det ska läggas fram
  miss: 0.06, // den som röstade emot och förlorade blir så här missnöjd ...
  missEnvalde: 0.12, // ... och så här mycket till när ledaren vägde tungt
});
export const VIKT = balans('vikt', {
  envalde: 0.95, // så stor del av hela byns vikt har ledaren vid fullt Envälde
  harkomst: 0.5, // ... släkternas äldste vid full Härkomst
  fejd: 0.5, // ... krigarna vid full Fejd
  minister: 0.9, // ... ministrarna vid full Sammanhållning
  prast: 0.7, // ... prästerna vid full Andlig
  krigare: 8, // den som har minst så här i närstrid räknas som krigare
});
export const MISS = balans('missnoje', {
  svaltUnder: 0.1, kylaUnder: 0.3, // missnöjet växer hos den som är hungrigare eller kallare än så här (MISS.svalt, MISS.kyla)
  stortUt: 0.4, // chansen att den störtade ledaren drivs ut ur byn
  hardFejd: 0.5, // hur hårt ledaren svarar fraktionen: 1 + Envälde + Fejd × detta
  utvisadMiss: 0.1, // så mycket missnöjet växer hos dem i fraktionen när ledaren driver ut den som ledde den
  gavEfter: 0.5, // missnöjet i fraktionen gånger detta, när ledaren ger efter
  svalt: 0.012, kyla: 0.008, // så mycket missnöjet växer i timmen den som svälter och fryser
  seder: 0.002, // ... långsamt när sederna ligger långt från ens egna åsikter (mer än sederAvst), i ett eget minne (sedAgg, steg 15.1.128)
  aggDygn: 20, // missnöjet över sederna bleknar med den här tidskonstanten (dygn) ...
  aggVikt: 0.5, // ... och väger så här mycket bredvid det andra missnöjet när fraktionen prövas
  sederAvst: 0.6,
  orattvist: 0.2, // ... när man själv straffas orättvist (familjen hälften)
  // det som gått dåligt medan ledaren styrt (steg 15.1.161): ledaren bär missnöjet
  dod: 0.06, dodNara: 0.15, // när någon i byn dör av svält, kyla, vargar, rövare eller en farsot (sorg i DODSORSAKER): hos de vuxna, och hos de nära
  forlust: 0.1, // när byn förlorar en strid mot rövarna: hos de vuxna
  bleknarDygn: 5, // missnöjet bleknar med den här tidskonstanten ...
  vintern: 0.3, // ... och sjunker så här mycket efter en klarad vinter eller en vunnen strid
  grans: 0.45, // över den här gränsen vill man byta ledare (fraktionen)
  sprid: 0.25, // chansen i ett samtal att hemligheten sprids till den man litar på ...
  litar: 25, // ... den man tycker så här bra om
  ta: 0.2, // ... som tar emot den om hen är minst så här missnöjd
  lojal: 40, // den som gillar ledaren så här mycket är lojal, och ...
  avslojar: 0.15, // ... avslöjar den med den här chansen om hen får höra
  lugnDygn: 2, // efter ett skifte bildas ingen ny fraktion på så här många dygn (år i spelet)
  uppror: 0.5, // är fraktionen minst den här delen av de vuxna blir det ett uppror vid Fejd
  fejd: 0.2, // vid mer än så här Fejd blir det strid i stället för en fredlig avsättning
  hard: 1.4, // så hård ska ledaren vara för att straffa fraktionens ledare när den avslöjas
  fulspel: 0.3, // fulspel (steg 10.8.7): chansen i ett samtal med någon utanför fraktionen, gånger (10 − empatin) / 10
});

// ---------- vikten (steg 8.3.2) ----------
const aldste = (s: State) => {
  const m = new Map<string, Person>();
  for (const p of living(s)) { if (ageOf(p, s.now) < ALDER.vuxen) continue; const k = String(rot(s, p)), q = m.get(k); if (!q || p.born < q.born) m.set(k, p); }
  return [...m.values()];
};
function rot(s: State, p: Person): number { let q = p; for (let i = 0; i < 6; i++) { const f = byId(s, q.mother ?? q.father); if (!f || !alive(f)) break; q = f; } return q.id; }
export const arKrigare = (s: State, p: Person) => ageOf(p, s.now) >= ALDER.vuxen && p.skill.narstrid >= VIKT.krigare; // räknas som krigare i styret
const krigare = (s: State) => living(s).filter(p => arKrigare(s, p));
// andelen vuxna som inte är krigare (bristen för hersirens påbud, steg 15.4.2)
export const ickeKrigare = (s: State) => { const v = living(s).filter(p => ageOf(p, s.now) >= ALDER.vuxen && !p.gast).length; return v ? Math.max(0, v - krigare(s).length) / v : 0; };
export const ministrarNu = (s: State) => Object.values(s.styre?.ministrar ?? {}).map(id => byId(s, id)).filter((p): p is Person => !!p && alive(p));
// varje persons vikt, och andelen av hela byns vikt. Grunden är inflytandet. Sederna flyttar sedan vikt till grupper: Allmogen – Envälde till
// ledaren, Härkomst till släkternas äldste, Fejd till krigarna och Sammanhållning till ministrarna. En rad i GRUPPER per sed som flyttar vikt
const GRUPPER: { andel: (s: State) => number; vem: (s: State) => Person[] }[] = [
  { andel: s => { const l = ledarVikt(s); if (!l) return 0; const a = Math.max(l.w / (1 + l.w), VIKT.envalde * Math.max(0, s.seder.v.rang ?? 0) ** 2); return lagGaller(s, 'ledarBunden') ? Math.min(a, 0.5) : a; }, vem: s => { const l = ledareOf(s); return l ? [l] : []; } },
  { andel: s => VIKT.harkomst * Math.max(0, s.seder.v.fortjanst ?? 0), vem: aldste },
  { andel: s => VIKT.fejd * Math.max(0, s.seder.v.fejd ?? 0), vem: krigare },
  { andel: s => VIKT.minister * Math.max(0, s.seder.v.gemenskap ?? 0), vem: ministrarNu },
  { andel: s => VIKT.prast * Math.max(0, s.seder.v.andlig ?? 0), vem: s => (s.tron ?? []).flatMap(t => { const p = byId(s, t.prast); return p && alive(p) ? [p] : []; }) }, // Andlig flyttar vikt till prästerna (steg 8.6.1)
];
// en gång per timme och läge: frågas av sederna, lagarna och rösterna (regel 4)
const vikterCache = fragMinne<{ key: string; v: Viktad[] }>();
type Viktad = { p: Person; w: number; andel: number };
// hirden i en strid om makten (hird.ts sätter kroken, steg 15.5.5)
export const hirdStridKrok = { hersir: (_s: State): Person | undefined => undefined, med: (_s: State, _p: Person, _h: Person, _l: Person) => true, bryt: (_s: State, _p: Person, _h: Person) => {} };
export function vikter(s: State): Viktad[] {
  const sv = s.seder.v, st = s.styre, key = `${Math.floor(s.now / 3600000)}:${st?.ledare}:${st?.oppna.length}:${Object.keys(st?.ministrar ?? {}).length}:${sv.rang}:${sv.fortjanst}:${sv.fejd}:${sv.gemenskap}:${sv.andlig}:${s.people.length}:${st?.lagar?.length}:${s.tron?.length}`; // de döda och de som flyttat sållas bort nedan
  const c = vikterCache.get(s);
  if (c?.key === key && c.v.every(x => paKartan(x.p))) return c.v; // också den som gått bort ur byn (steg 11.2.4)
  const v = raknaVikter(s);
  vikterCache.set(s, { key, v });
  return v;
}
function raknaVikter(s: State): Viktad[] {
  const ppl = living(s).map(p => ({ p, w: influence(s, p), andel: 0 })).filter(x => x.w);
  const tw = ppl.reduce((a, x) => a + x.w, 0);
  if (!tw) return ppl;
  const grupper = GRUPPER.map(g => ({ a: g.andel(s), v: g.vem(s) })).filter(g => g.a > 0 && g.v.length);
  const sum = grupper.reduce((a, g) => a + g.a, 0), f = sum > 0.98 ? 0.98 / sum : 1;
  for (const x of ppl) x.andel = x.w / tw * (1 - sum * f);
  for (const g of grupper) {
    const m = ppl.filter(x => g.v.includes(x.p)), mw = m.reduce((a, x) => a + x.w, 0);
    for (const x of m) x.andel += g.a * f * x.w / mw;
  }
  return ppl;
}

function kretsVikter(s: State, tr: Tro) {
  const folk = troende(s, tr).filter(p => vuxenRost(s, p)), pr = byId(s, tr.prast), a = (skalaV(tr, 'prast') ?? 0) / 100;
  return folk.map(p => ({ p, w: 1, andel: (1 - (pr && folk.includes(pr) ? a : 0)) / folk.length + (p === pr ? a : 0) }));
}
// ---------- registret ----------
export interface Rost { id: number; namn: string; w: number; ja: boolean; why: string; pa?: number; } // pa: kandidaten rösten gick till i ett ledarval (steg B.40)
export interface Omrostning { t: number; f: string; namn: string; fram: number; framNamn: string; roster: Rost[]; ja: number; nej: number; gick: boolean; andelar?: { id: number; namn: string; a: number }[] /* kandidaterna i ett ledarval och deras andel av de vägda rösterna, den som vann först (steg B.40) */; varfor?: string; om?: string; andr?: RostAndring } // om: vad lagen eller påbudet gör (steg 10.2.58)
export interface Fraga { f: string; d: FragaData; fram: number; prio?: number }
// vad en omröstning ändrar, från vad och till vad (steg 11.1.28): k = 'pabud:<påbud>' eller 'lagtal:<lag>:<tal>', så att fliken skriver talen
export interface RostAndring { k: string; fran: number; till: number; del?: RostAndring[] } // del: alla talen när ett påbud har flera (steg 12.1.27)
// talen ett förslag om ett påbud sätter
const pabudTal = (d: FragaData) => (pabudFraga(d.k as string)?.tal ?? []).filter(k => typeof d[k] === 'number');
export type FragaData = Record<string, string | number | undefined>;
export interface FragaDef {
  namn(s: State, d: FragaData): string;
  om?(s: State, d: FragaData): string; // vad lagen eller påbudet gör, som fliken Lagar visar när man trycker på omröstningen (steg 10.2.58)
  andr?(s: State, d: FragaData): RostAndring | undefined; // vad som ändras, från vad och till vad (steg 11.1.28)
  egna?(s: State, d: FragaData): string[]; // egennamnen i namn som inte står i d, så att de behåller sin stora bokstav mitt i en mening (steg 16.3.663)
  krets: 'byn' | 'tro'; // vilka som röstar: byn, eller en tros troende (8.6.7)
  rost(s: State, p: Person, d: FragaData): { v: number; why: string }; // −1 till 1: åsikten och intresset
  erfarenhet?(s: State, p: Person, d: FragaData): { v: number; why: string } | undefined; // egen erfarenhet av det frågan kom ur (steg 15.4.12)
  intresse?(s: State, p: Person, d: FragaData): { v: number; why: string } | undefined; // det egna intresset: grupperna frågan gynnar och drabbar (ROSTGRUPPER, steg 15.4.16), före ROST.intresse
  kostnad?(s: State, d: FragaData): number; // hur mycket ett ja kostar var och en (arbete, mat, plikt), som budens storlek; under noll lättar ett ja bördan (steg 15.4.14)
  gor(s: State, d: FragaData, fram: Person | undefined): void; // vad ett ja gör
  nej?(s: State, d: FragaData): void;
  missnoje?(s: State): boolean; // om rösterna ger missnöje med styret (byns namn bara i en by som haft en ledare, steg 10.9.3)
  utanStyre?: true; // frågan kan tas upp utan styre (byns namn), och omröstningen sparas då inte
}
export const FRAGOR: Record<string, FragaDef> = {
  // påbuden som finns blir de första frågorna (steg 8.3.1)
  // d.k är påbudet (PABUD_FRAGOR, steg 12.1.27) och d[tal] talen förslaget sätter
  pabud: {
    namn: (s, d) => { const f = pabudFraga(d.k as string), tal = pabudTal(d), hav = tal.length > 0 && tal.every(k => d[k] === 0 && pabudFran(s, k, d.om as number | undefined) !== 0); // ett förslag om noll häver påbudet (steg 15.4.1)
      return hav ? PABUD[tal[0]!].hav ?? `Häv påbudet: ${(f?.tal.length ?? 0) > 1 ? PABUD[tal[0]!].namn : f?.namn ?? d.k}${d.namn ? ` om ${d.namn}` : ''}` : `${f?.namn ?? d.k}${(f?.tal.length ?? 0) > 1 && tal.length === 1 ? ` (${PABUD[tal[0]!].namn.toLowerCase()})` : ''}${d.namn ? ` om ${d.namn}` : ''}: ändra påbudet`; }, om: (_s, d) => pabudFraga(d.k as string)?.text ?? '', krets: 'byn',
    andr: (s, d) => {
      const om = d.om as number | undefined, del = pabudTal(d).map(k => ({ k: `pabud:${k}`, fran: pabudFran(s, k, om), till: d[k] as number })).filter(a => a.fran !== a.till);
      return del.length ? { ...del[0]!, del: del.length > 1 ? del : undefined } : undefined;
    },
    rost: (s, p, d) => {
      const om = d.om as number | undefined, f = pabudFraga(d.k as string);
      let v = 0;
      for (const k of pabudTal(d)) { const egen = pabudAsikt(s, p, k, om), gamla = pabudFran(s, k, om); v += Math.abs(egen - gamla) - Math.abs(egen - (d[k] as number)); }
      return { v, why: v > 0 ? `Vill ha det så (${(f?.namn ?? '').toLowerCase()})` : 'Tycker att det är bra som det är' };
    },
    // kostnaden: påbudets kostnad (PABUD) gånger hur långt det flyttas åt det håll som kostar
    // det egna intresset (steg 15.4.16): påbudets grupper (PABUD) gånger hur långt talet flyttas
    intresse: (s, p, d) => gruppIntresse(s, p, pabudTal(d).reduce((w, k) => laggTillGrupper(w, PABUD[k].grupper, (d[k] as number) - pabudFran(s, k, d.om as number | undefined)), {} as GruppVikter)),
    kostnad: (s, d) => pabudTal(d).reduce((a, k) => a + (PABUD[k].kostnad ?? 0) * (PABUD[k].kostar ?? 1) * ((d[k] as number) - pabudFran(s, k, d.om as number | undefined)), 0),
    gor: (s, d, fram) => {
      const st = styreAv(s), ny = { ...st.pabud };
      // påbudet som ändras står i krönikan under Styre och som en notis, som en ny lag (steg 16.1.130)
      for (const k of pabudTal(d)) {
        const fran = pabudFran(s, k, d.om as number | undefined), till = d[k] as number, p = PABUD[k] as PabudDef;
        if (fran === till) continue;
        const lage = pabudLage(p, till), havt = till === 0 && pabudMin(p) === 0 ? p.hav?.replace(/^Häv /, '') : undefined, t = havt ? `Byn häver ${havt}.` : `Byn ändrade påbudet ${p.namn}${lage ? ` till ${lage}` : ''}.`;
        if (havt) kronikaBer(s, 'k_pabudHavt', fram?.id ?? 0, { pabud: havt, fram: fram?.name });
        else kronikaBer(s, 'k_pabudAndrat', fram?.id ?? 0, { pabud: liten(p.namn), till: lage ? ` till ${liten(lage)}` : '', lage: lage && liten(lage), fore: liten(pabudLage(p, fran) ?? ''), fram: fram?.name });
        notis(s, 'pabud', t);
      }
      for (const k of pabudTal(d)) ny[k] = d[k] as number;
      st.pabud = ny;
      if (d.om !== undefined) st.tystnad = { id: d.om as number, namn: d.namn as string };
      if (fram) log(s, `Byn gick på ${gen(fram.name)} förslag om ${(pabudFraga(d.k as string)?.namn ?? '').toLowerCase()}.`, 'world', [fram.id]);
    },
  },
  minister: {
    namn: (_s, d) => `${MINISTRAR[d.post as string].namn}: ${d.namn}`, krets: 'byn',
    rost: (s, p, d) => { const q = byId(s, d.id as number), op = q ? (s.rels[relKey(p.id, q.id)]?.op ?? 0) / 100 : 0; return { v: op + 0.1, why: op < 0 ? `Tycker inte om ${d.namn}` : `Litar på ${d.namn}` }; },
    gor: (s, d) => { const q = byId(s, d.id as number); if (q && alive(q)) nyMinister(s, d.post as string, q, `${d.namn} blev byns ${MINISTRAR[d.post as string].namn.toLowerCase()}.`, {}); },
  },
  // förtroendet i ämbetet (steg 15.4.9): posten prövas. Var och en röstar efter sitt förtroende för den som sitter och lite efter vad
  // hen tycker om de två; ett ja ger kandidaten posten
  provning: {
    namn: (_s, d) => `Pröva posten: ${MINISTRAR[d.post as string]?.namn ?? d.post} (${d.namn} mot ${d.kandNamn})`, om: () => 'Byn avgör om ministern ska sitta kvar', krets: 'byn',
    rost: (s, p, d) => {
      const m = byId(s, d.id as number), k = byId(s, d.kand as number);
      if (!m || !k) return { v: -1, why: 'Tycker att det är bra som det är' };
      if (p === m) return { v: -1, why: 'Vill behålla sin post' };
      const f = fortroende(s, p, m), op = ((s.rels[relKey(p.id, k.id)]?.op ?? 0) - (s.rels[relKey(p.id, m.id)]?.op ?? 0)) / 100;
      const v = -f + ROST.provTycke * op - ROST.provKvar;
      return { v, why: f < 0 ? `Litar inte på ${d.namn} i ämbetet` : v > 0 ? `Tycker bättre om ${d.kandNamn}` : `Litar på ${d.namn}` };
    },
    gor: (s, d) => {
      const m = byId(s, d.id as number), k = byId(s, d.kand as number);
      if (!k || !alive(k)) return;
      count(s, 'provning_byte');
      if (m && alive(m)) tanke(m, 'forloradePost', s.now);
      nyMinister(s, d.post as string, k, `Byn gav posten som ${MINISTRAR[d.post as string].namn.toLowerCase()} till ${k.name} i stället för ${d.namn}.`, { forra: d.namn as string }, m ? [m.id] : []);
    },
  },
  // förbudet mot hån (steg 8.3.13)
  hanforbud: {
    namn: () => 'Förbud mot framträdanden som hånar styret', krets: 'byn',
    rost: (s, p, d) => { const l = byId(s, d.led as number), op = l ? (s.rels[relKey(p.id, l.id)]?.op ?? 0) / 100 : 0; return { v: op - (s.seder.v.nyfikenhet ?? 0) * 0.3 - 0.05, why: op > 0 ? 'Håller på ledaren' : 'Vill kunna skratta åt ledaren' }; },
    gor: (s, d) => { styreAv(s).hanForbud = true; hanForbudet(s, d); },
  },
};
export const hanForbudet = (s: State, d: FragaData) => { const l = byId(s, d.led as number); log(s, `Byn förbjöd framträdanden som hånar ${l?.name ?? 'ledaren'}.`, 'world'); rivScenen(s, 'Scenen revs efter förbudet mot hån.'); };

// ---------- att lägga fram och rösta (steg 8.3.1) ----------
export function laggFram(s: State, f: string, d: FragaData, fram: Person, prio = 0) {
  const st = styreAv(s), q = (st.fragor ??= []);
  if (q.some(x => x.f === f && JSON.stringify(x.d) === JSON.stringify(d))) return;
  q.push({ f, d, fram: fram.id, prio });
}
const vuxenRost = (s: State, p: Person) => ageOf(p, s.now) >= ALDER.vuxen;
// ---------- rösten (Hur man röstar) ----------
// var och en röstar efter en summa av delar, och över noll är ja. Delarna är desamma i alla frågor: en rad per del i ROSTDELAR, och raden i
// FRAGOR (och LAGAR) säger hur de räknas för just den frågan. Skälet som visas är den del som vägde tyngst åt det håll hen röstade
export interface RostDel { id: string; del(s: State, p: Person, fr: Fraga, def: FragaDef, fram: Person | undefined): { v: number; why: string } | undefined }
export const ROSTDELAR: RostDel[] = [
  // egna åsikter: sederna, tron och det frågan handlar om (raden i FRAGOR)
  { id: 'asikt', del: (s, p, fr, def) => def.rost(s, p, fr.d) },
  // egen erfarenhet (steg 15.4.12): den som själv drabbats av det en lag kom ur (raden i FRAGOR, och för lagarna raden i LAGAR)
  { id: 'erfarenhet', del: (s, p, fr, def) => def.erfarenhet?.(s, p, fr.d) },
  // det egna intresset (steg 15.4.16): de grupper man hör till som frågan gynnar eller drabbar (raden i FRAGOR, och för påbuden PABUD)
  { id: 'intresse', del: (s, p, fr, def) => { const r = def.intresse?.(s, p, fr.d); return r && r.v ? { v: ROST.intresse * r.v, why: r.why } : undefined; } },
  // lojaliteten (steg 15.4.13): när ledaren lägger fram röstar den missnöjda emot, mest den som är med i fraktionen, och den lojala (som gillar
  // ledaren minst MISS.lojal) för, vad frågan än gäller
  { id: 'lojal', del: (s, p, _fr, _def, fram) => {
    const l = ledareOf(s);
    if (!l || fram !== l || p === l) return undefined;
    const frak = !!s.styre?.frak?.med.includes(p.id), lojal = (s.rels[relKey(p.id, l.id)]?.op ?? 0) >= MISS.lojal;
    const v = (lojal ? ROST.lojal : 0) - ROST.missnojd * missnojd(p) - (frak ? ROST.fraktion : 0);
    return v ? { v, why: frak ? `Är med i fraktionen mot ${l.name}` : v < 0 ? `Är missnöjd med ${l.name}` : `Står på ${gen(l.name)} sida` } : undefined;
  } },
  // humöret (steg 15.4.14): den som mår dåligt röstar emot det som kostar något, och den som mår bra säger lättare ja. Kostnaden står i raden
  // i FRAGOR (och för lagarna och påbuden i LAGAR och PABUD)
  { id: 'humor', del: (s, p, fr, def) => {
    const k = def.kostnad?.(s, fr.d) ?? 0;
    if (!k) return undefined;
    const v = ROST.humor * k * (moodOf(p, s.now) - HUMOR.bas);
    return v ? { v, why: v > 0 ? 'Mår bra' : 'Mår dåligt och vill inte ha fler bördor' } : undefined;
  } },
  // vad man tycker om den som lägger fram (steg 15.4.11): väger högst ROST.gillar, så det avgör bara när man inte bryr sig mycket om frågan
  { id: 'gillar', del: (s, p, _fr, _def, fram) => { if (!fram) return undefined; const op = (s.rels[relKey(p.id, fram.id)]?.op ?? 0) / 100; return op ? { v: op * ROST.gillar, why: op > 0 ? `Litar på ${fram.name}` : `Tycker inte om ${fram.name}` } : undefined; } },
];
export function rostAv(s: State, p: Person, fr: Fraga, def: FragaDef = FRAGOR[fr.f], fram = byId(s, fr.fram)) {
  const delar = ROSTDELAR.flatMap(r => { const d = r.del(s, p, fr, def, fram); return d ? [{ id: r.id, ...d }] : []; });
  const v = delar.reduce((a, d) => a + d.v, 0), ja = v > 0;
  const tyngst = delar.reduce<typeof delar[number] | undefined>((b, d) => (ja ? d.v : -d.v) > (b ? (ja ? b.v : -b.v) : 0) ? d : b, undefined) ?? delar[0];
  return { v, ja, why: tyngst?.why ?? '', delar };
}
// vad frågan handlar om, mitt i en mening: egennamnen är de som står i frågans d (ett namn, en kandidat) och radens egna
export function fragaIMening(s: State, fr: Fraga) {
  const def = FRAGOR[fr.f]!, ur = Object.values(fr.d).filter((v): v is string => typeof v === 'string' && /^\p{Lu}/u.test(v));
  return gement(def.namn(s, fr.d), [...ur, ...def.egna?.(s, fr.d) ?? []]);
}
const LAGFRAGOR = new Set(['nylag', 'lagtal', 'lagstraff']); // frågorna som ger byn en lag eller ändrar den (lagar.ts)
export function rostaOm(s: State, fr: Fraga) {
  const def = FRAGOR[fr.f], fram = byId(s, fr.fram);
  // kretsen: byn, eller en tros troende (steg 8.6.7). De troende väger lika, och Var och en – Präster flyttar vikten till prästerna
  const tr = def.krets === 'tro' ? troOf(s, fr.d.tro as number) : undefined;
  const v = tr ? kretsVikter(s, tr) : vikter(s).filter(x => vuxenRost(s, x.p) && !utanRost(s, x.p));
  const roster: Rost[] = v.map(({ p, andel }) => {
    if (fram === p) return { id: p.id, namn: p.name, w: andel, ja: true, why: 'La fram frågan' };
    const r = rostAv(s, p, fr, def, fram);
    return { id: p.id, namn: p.name, w: andel, ja: r.ja, why: r.why };
  });
  const ja = roster.reduce((a, r) => a + (r.ja ? r.w : 0), 0), nej = roster.reduce((a, r) => a + (r.ja ? 0 : r.w), 0), gick = ja > nej;
  const om = def.om?.(s, fr.d), andr = def.andr?.(s, fr.d);
  // trons omröstningar sparas på tron, och trons krets skapar aldrig byns styre (steg 10.3.2)
  const lista = tr ? (tr.roster ??= []) : def.utanStyre && !s.styre ? [] : (styreAv(s).roster ??= []);
  lista.push({ t: s.now, f: fr.f, namn: def.namn(s, fr.d), fram: fr.fram, framNamn: fram?.name ?? '', roster, ja, nej, gick, ...(om ? { om } : {}), ...(andr ? { andr } : {}) });
  if (lista.length > ROST.sparas) lista.splice(0, lista.length - ROST.sparas);
  count(s, 'omrostning'); count(s, gick ? 'omrostning_ja' : 'omrostning_nej');
  const envalde = Math.max(0, s.seder.v.rang ?? 0);
  // missnöjet med styret: bara byns frågor, inte trons eller skulden på tinget
  if (def.krets === 'byn' && fr.f !== 'skuld' && (def.missnoje?.(s) ?? true)) for (const r of roster) if (r.ja !== gick) { const p = byId(s, r.id); if (p) p.missnoje = clamp((p.missnoje ?? 0) + ROST.miss + ROST.missEnvalde * envalde, 0, 1); }
  // följden för den som lade fram (steg 15.4.15): de som röstade får ett intryck av hen, som räknas i förtroendet, och hen en tanke
  if (fram && alive(fram) && def.krets === 'byn' && fr.f !== 'skuld' && (!gick || nej > 0)) {
    const voters = roster.map(r => byId(s, r.id)).filter((q): q is Person => !!q && q !== fram);
    allmant(s, fram, { h: gick ? 'fickMed' : 'fickInteMed', t: s.now, sak: fragaIMening(s, fr) }, 1, voters);
    tanke(fram, gick ? 'fickMed' : 'fickInteMed', s.now);
  }
  if (gick) def.gor(s, fr.d, fram); else def.nej?.(s, fr.d);
  if (gick && LAGFRAGOR.has(fr.f)) for (const r of roster) if (!r.ja) { const p = byId(s, r.id); if (p && alive(p)) tanke(p, 'orattvisLag', s.now); } // (steg 12.1.131)
  return gick;
}
// klockan 20: de viktigaste frågorna tas upp, en per kväll (ROST.kvall)
export function rostKvall(s: State) {
  const q = s.styre?.fragor;
  if (!q?.length) return;
  q.sort((a, b) => (b.prio ?? 0) - (a.prio ?? 0));
  for (let i = 0; i < ROST.kvall && q.length; i++) {
    const fr = q.shift()!, fram = byId(s, fr.fram);
    if (fram && alive(fram)) rostaOm(s, fr);
  }
}
// ---------- ministrarna (steg 8.3.8) ----------
export interface MinisterDef { namn: string; kort: string; om: string; nar(s: State): boolean; vem(s: State, utom?: Person): Person | undefined; sektion(s: State): number } // vem: den som blir minister, bland de andra än utom (kandidaten när posten prövas, steg 15.4.9) // vilka påbud posten lägger fram står på påbudets rad (fram, steg 15.4.1)
const basta = (s: State, f: (p: Person) => number, utom?: Person) => { let b: Person | undefined, bv = -Infinity; for (const p of living(s)) if (p !== utom && !p.gast && vuxenRost(s, p) && f(p) > bv) { bv = f(p); b = p; } return b; };
export const MINISTRAR: Record<string, MinisterDef> = {
  overstePrast: { namn: 'Överstepräst', kort: 'leder tron', om: 'Den främsta prästen i byns största tro. Talar för de troende i styret.', nar: s => !!overstePrast(s), vem: (s, utom) => utom ? undefined : overstePrast(s), sektion: s => living(s).filter(p => p.tro !== undefined).length / 3 }, // steg 8.6.16
  hersir: { namn: 'Hersir', kort: 'leder striderna', om: 'Ministern för striden, vald när byn har stridit ofta. Den skickligaste kämpen leder vargjakterna och försvaret, och lägger fram vaktplikten, vapenandelen och mönstringen.', nar: s => (s.stat?.vargjakt ?? 0) + (s.stat?.vargstrid ?? 0) + (s.stat?.rovarstrid ?? 0) >= ROST.krigStrider && krigare(s).length >= ROST.krigKrigare, vem: (s, utom) => basta(s, p => p.skill.narstrid + p.pot.mod / 4, utom), sektion: s => krigare(s).length }, // steg 15.4.2 (förr Krigshövding; titeln står kvar i TITLAR)
  domare: { namn: 'Domare', kort: 'dömer på tinget', om: 'Väljs när byn har lagar. Den klokaste avgör skuld och straff.', nar: s => (s.styre?.lagar?.length ?? 0) >= ROST.domareLagar, vem: (s, utom) => basta(s, p => p.pot.intelligens + p.pot.empati / 2, utom), sektion: () => 1 }, // steg 8.4.16
  lakekunnig: { namn: 'Läkekunnig', kort: 'sköter vården', om: 'Den skickligaste i läkekonsten, vald när någon i byn kan läkekonsten. Lägger fram läkemedlen, vårdordningen och karantänen.', nar: s => living(s).some(p => p.skill.lakekonst >= ROST.lakeSkill), vem: (s, utom) => basta(s, p => p.skill.lakekonst + p.pot.intelligens / 4, utom), sektion: s => living(s).length / 5 }, // steg 15.4.6
  byggmastare: { namn: 'Byggmästare', kort: 'leder byggena', om: 'Den skickligaste i hantverket, vald när byn har många hus. Lägger fram byggordningen och rivningen.', nar: s => (s.hus?.length ?? 0) >= ROST.byggHus, vem: (s, utom) => basta(s, p => p.skill.hantverk + p.pot.intelligens / 4, utom), sektion: s => (s.hus?.length ?? 0) / 2 }, // steg 15.4.7
  talsman: { namn: 'Talsman', kort: 'talar för byn utåt', om: 'Ministern för grannarna och främlingarna, vald när byn har grannar. Lägger fram påbudet om gäster och främlingar och freden med en granne.', nar: s => bynsGrannar(s).length > 0 || (s.stat?.framlingKommer ?? 0) > 0, vem: (s, utom) => basta(s, p => stat(p, 'karisma', s.now) + p.skill.handel / 2, utom), sektion: s => bynsGrannar(s).length }, // steg 15.4.8
  forvaltare: { namn: 'Förvaltare', kort: 'sköter förråden', om: 'Väljs när byn blivit rik. Lägger fram påbudet om förråden.', nar: s => rikedom(s) >= ROST.forvaltareRik, vem: (s, utom) => basta(s, p => p.pot.intelligens + p.skill.handel / 2, utom), sektion: s => living(s).length / 4 },
};
// posterna ses över varje årstid, som titeln. Vid Envälde utser ledaren, annars väljer byn
export function seOverMinistrar(s: State) {
  const l = ledareOf(s), st = styreAv(s);
  if (!l) return;
  for (const id of Object.keys(st.ministrar ?? {})) if (!MINISTRAR[id]) delete st.ministrar![id]; // en post som inte finns längre (krigshövdingen blev hersir, steg 15.4.2)
  for (const [id, m] of Object.entries(MINISTRAR)) {
    const nu = byId(s, st.ministrar?.[id]);
    if (nu && alive(nu)) continue;
    if (st.ministrar) delete st.ministrar[id];
    if (!m.nar(s)) continue;
    const q = m.vem(s);
    if (!q) continue;
    if ((s.seder.v.rang ?? 0) > 0.5) { nyMinister(s, id, q, `${l.name} gjorde ${q.name} till ${m.namn.toLowerCase()}.`, { ledare: l.name }, [l.id]); count(s, 'minister'); oppnaSed(s, 'fortjanst'); }
    else { laggFram(s, 'minister', { post: id, id: q.id, namn: q.name }, l); oppnaSed(s, 'fortjanst'); }
  }
}
// någon får posten (steg 16.1.129): genom omröstningen, av ledaren vid Envälde eller efter en provning. Hen blir stolt, och raden
// står i loggen, i krönikan under Styre och som en notis. f: ledaren som valde själv, eller den som hade posten förut
export function nyMinister(s: State, post: string, q: Person, text: string, f: { ledare?: string; forra?: string }, andra: number[] = []) {
  (styreAv(s).ministrar ??= {})[post] = q.id;
  tanke(q, 'fickPost', s.now, { post: MINISTRAR[post]!.namn.toLowerCase() });
  log(s, text, 'world', [q.id, ...andra]); kronikaBer(s, 'k_ambete', q.id, { namn: q.name, post: MINISTRAR[post]!.namn.toLowerCase(), ...f }); notis(s, 'ambete', text, [q.id]);
}
// en vågskål låses upp (Skalor som låses upp): den börjar där byn redan lutar, inte på noll
export function oppnaSed(s: State, k: Sed) {
  const st = styreAv(s);
  if (st.oppna.includes(k)) return;
  st.oppna.push(k);
  const ppl = vikter(s); let v = 0;
  for (const x of ppl) v += drarSed(s, x.p, k) * x.andel;
  s.seder.v[k] = clamp(v, -1, 1);
  log(s, `Byn börjar fundera på ${SED_NAMN[k] ?? k}.`, 'world');
}
const SED_NAMN: Partial<Record<Sed, string>> = { fortjanst: 'om det är dugligheten eller släkten som ska räknas', fejd: 'om konflikter ska lösas med ord eller med styrka', prat: 'om det är rätt att tala om andra' };

// ---------- missnöjet (steg 8.3.10) ----------
export function missnojeTimme(s: State, h = 1) { // h: timmarna sedan sist (TAKTER)
  const st = s.styre;
  if (!st?.historia.length) return;
  const f = Math.exp(-h / 24 / MISS.bleknarDygn), fa = Math.exp(-h / 24 / MISS.aggDygn);
  const sv = s.seder.v;
  for (const p of living(s)) {
    if (!vuxenRost(s, p)) continue;
    let m = (p.missnoje ?? 0) * f;
    if (p.hunger < MISS.svaltUnder) m += MISS.svalt * h;
    if (p.warm < MISS.kylaUnder) m += MISS.kyla * h;
    const d = drar(s, p); let av = 0, n = 0;
    for (const k of SED_LIST) if (sv[k]) { av += Math.abs(clamp(d[k], -1, 1) - sv[k]); n++; }
    // missnöjet över sederna är ett eget minne: ett ledarbyte ändrar inte sederna (steg 15.1.128)
    let g = (p.sedAgg ?? 0) * fa;
    if (n && av / n > MISS.sederAvst) g += MISS.seder * h;
    p.sedAgg = g < 0.001 ? undefined : clamp(g, 0, 1);
    p.missnoje = m < 0.001 ? undefined : clamp(m, 0, 1);
  }
  fraktionTimme(s);
}
// det som gått dåligt medan ledaren styrt (steg 15.1.161): de vuxna blir v mer missnöjda, de nära (nara) vNara
export function missnojeMotgang(s: State, v: number, nara: readonly Person[] = [], vNara = v) {
  const l = ledareOf(s);
  if (!l) return;
  for (const q of living(s)) if (q !== l && !q.gast && vuxenRost(s, q)) q.missnoje = clamp((q.missnoje ?? 0) + (nara.includes(q) ? vNara : v), 0, 1);
  count(s, 'missnojeMotgang');
}
// någon i byn dog av det som gått dåligt (dodKrok i folk.ts, satt i steg.ts): de nära är familjen och den bästa vännen
export const missnojeDod = (s: State, p: Person) => { if (!p.gast) missnojeMotgang(s, MISS.dod, living(s).filter(q => q.partner === p.id || isKin(q, p) || q.bast === p.id), MISS.dodNara); };
// hur missnöjd p är med styret (steg 15.1.128): missnöjet och missnöjet över sederna, som fraktionen prövas mot
export const missnojd = (p: Person) => (p.missnoje ?? 0) + (p.sedAgg ?? 0) * MISS.aggVikt;
export const missnojeStrafft = (_s: State, q: Person, familj: Person[]) => { q.missnoje = clamp((q.missnoje ?? 0) + MISS.orattvist, 0, 1); for (const f of familj) if (f !== q) f.missnoje = clamp((f.missnoje ?? 0) + MISS.orattvist / 2, 0, 1); };
export const missnojeLatt = (s: State) => { for (const p of living(s)) if (p.missnoje) p.missnoje *= 1 - MISS.vintern; };
export const missnojeNoll = (s: State) => { for (const p of living(s)) p.missnoje = undefined; const st = styreAv(s); st.frak = undefined; st.lugn = s.now + MISS.lugnDygn * DAY; };

// ---------- fraktionen (steg 8.3.11) ----------
export interface Fraktion { led: number; med: number[]; }
function fraktionTimme(s: State) {
  const st = styreAv(s), l = ledareOf(s);
  if (!l || (st.lugn ?? 0) > s.now) return;
  const f = st.frak;
  if (f) { f.med = f.med.filter((id: number) => { const p = byId(s, id); return p && alive(p) && p !== l; }); if (!f.med.length) { st.frak = undefined; return; } }
  // den som är missnöjd nog vill byta ledare; finns ingen fraktion blir hen den första
  if (!f) { const p = living(s).find(q => q !== l && vuxenRost(s, q) && missnojd(q) >= MISS.grans); if (p) { st.frak = { led: p.id, med: [p.id] }; count(s, 'fraktion'); } }
  if (!st.frak) return;
  const g = st.frak;
  let bk = -1;
  for (const id of g.med) { const p = byId(s, id)!; if (p.pot.karisma > bk) { bk = p.pot.karisma; g.led = id; } } // den mest karismatiska leder den
  // fraktionens vikt bland de andra (steg 15.1.158): ledarens egen vikt räknas inte bland dem som ska övertygas, så att också en hård
  // envåldshärskare kan störtas när de flesta är emot hen
  const v = vikter(s), vikt = v.reduce((a, x) => a + (g.med.includes(x.p.id) ? x.andel : 0), 0), andra = v.reduce((a, x) => a + (x.p === l ? 0 : x.andel), 0);
  if (andra > 0 && vikt / andra > legitimitet(s).v) stortas(s, l, g);
}
// hemligheten sprids i samtal till den man litar på, och de lojala kan avslöja den (från converse i samtal.ts)
export function fraktionSamtal(s: State, a: Person, b: Person) {
  const f = s.styre?.frak;
  if (!f || !f.med.includes(a.id) || f.med.includes(b.id) || !vuxenRost(s, b) || b.id === s.styre?.ledare) return;
  fulspel(s, a, b);
  if ((s.rels[relKey(a.id, b.id)]?.op ?? 0) < MISS.litar || rnd(s, 'samtal', a) >= MISS.sprid) return;
  const l = ledareOf(s);
  if (missnojd(b) >= MISS.ta) { f.med.push(b.id); count(s, 'fraktion_med'); return; }
  if (l && (s.rels[relKey(b.id, l.id)]?.op ?? 0) >= MISS.lojal && rnd(s, 'samtal', b) < MISS.avslojar) avslojad(s, l, f, b);
}
// Fulspel (steg 10.8.7): en medlem i fraktionen som pratar med någon utanför den hittar på något om ledaren med chansen
// MISS.fulspel × (10 − empatin) / 10, så att den med empati 10 eller mer inte gör det. Lögnen är ett påhittat rykte som
// skitsnacket (rykten.ts): den som lyssnar tycker sämre om ledaren, och stödet räknas ur relationerna
function fulspel(s: State, a: Person, b: Person) {
  const l = ledareOf(s), emp = stat(a, 'empati', s.now);
  if (!l || emp >= 10 || rnd(s, 'samtal', a) >= MISS.fulspel * (10 - emp) / 10) return;
  count(s, 'fulspel');
  ljugOm(s, a, b, l);
}
// när lögnen når den det sägs ha hänt blir berättaren ertappad som lögnare (rykten.ts). Är berättaren med i fraktionen och den
// som ertappar lojal mot ledaren avslöjas fraktionen, med en rad i krönikan och en notis
export function lognOmLedaren(s: State, ertappare: Person, berattare: Person, om: number) {
  const f = s.styre?.frak, l = ledareOf(s);
  if (!f || !l || l.id !== om || !f.med.includes(berattare.id) || ertappare === l || (s.rels[relKey(ertappare.id, l.id)]?.op ?? 0) < MISS.lojal) return;
  const t = `${berattare.name} spred lögner om ${l.name} och blev avslöjad.`;
  kronikaBer(s, 'k_fulspel', berattare.id, { namn: berattare.name, ledare: l.name, av: ertappare.name }); notis(s, 'ledare', t, [berattare.id, l.id], undefined, { ton: { [berattare.id]: 'ont', [l.id]: 'gott' } }); count(s, 'fulspel_avslojat');
  avslojad(s, l, f, ertappare);
}
function avslojad(s: State, l: Person, f: Fraktion, ang: Person) {
  const q = byId(s, f.led), st = styreAv(s);
  st.frak = undefined; count(s, 'fraktion_avslojad');
  if (!q) return;
  log(s, `${ang.name} berättade för ${l.name} att ${q.name} och några till vill byta ledare.`, 'rel', [l.id, ang.id, q.id]);
  tanke(ang, 'angav', s.now);
  const hard = 1 + (s.seder.v.rang ?? 0) + (s.seder.v.fejd ?? 0) * MISS.hardFejd;
  if (hard >= MISS.hard) { utvisa(s, q, l, `för att ${han(q)} velat störta ${honom(l)}`); for (const id of f.med) { const m = byId(s, id); if (m && m !== q) m.missnoje = clamp((m.missnoje ?? 0) + MISS.utvisadMiss, 0, 1); } }
  else { for (const id of f.med) { const m = byId(s, id); if (m) m.missnoje = (m.missnoje ?? 0) * MISS.gavEfter; } log(s, `${l.name} gav efter för missnöjet och lyssnade på ${q.name}.`, 'rel', [l.id, q.id]); }
}
// avsättning, kupp och uppror (steg 8.3.12)
function stortas(s: State, l: Person, f: Fraktion) {
  if (stridPagar(s, 'ledarstrid')) return; // striden om det pågår redan (steg 10.1.7)
  const st = styreAv(s), led = byId(s, f.led), fejd = s.seder.v.fejd ?? 0;
  const vuxna = living(s).filter(p => vuxenRost(s, p));
  if (!led) return;
  if (fejd <= MISS.fejd) {
    count(s, 'avsatt'); st.frakVald = led.id; st.satt = ROST.frakSatt;
    const t = `Byn sade ifrån vid elden, och ${l.name} fick lämna ledarskapet.`;
    log(s, t, 'world', [l.id, led.id]); notis(s, 'ledare', t, [l.id, led.id], undefined, { ton: { [l.id]: 'ont', [led.id]: 'gott' } });
    slutarStyre(s, 'avsattes'); missnojeNoll(s); upplev(s, l, 'stortad');
    return;
  }
  const stor = f.med.length >= vuxna.length * MISS.uppror;
  const med = f.med.map(id => byId(s, id)!).filter(Boolean);
  const narmaste = (p: Person, n: number, utom: Person[]) => vuxna.filter(q => q !== p && !utom.includes(q) && (isKin(p, q) || (s.rels[relKey(p.id, q.id)]?.op ?? 0) > 30)).slice(0, n);
  // vid en ledarstrid: utmanaren och en nära ur fraktionen mot ledaren och en nära som inte är med i den
  const a = stor ? med : [led, ...narmaste(led, vuxna.length, [l]).filter(q => med.includes(q)).slice(0, 1)], b = stor ? vuxna.filter(q => !med.includes(q)) : [l, ...narmaste(l, 1, med)];
  if (!b.includes(l)) b.push(l);
  // hirden väljer sida (steg 15.5.5, hird.ts): hersiren står med den hen tycker mest om, och varje hirdman med hersiren när eden
  // och det hen tycker om hersiren väger mer än det hen tycker om den som leder andra sidan. Den som går emot är en edsbrytare
  const hs = hirdStridKrok.hersir(s);
  if (hs && vuxna.includes(hs)) {
    if (!a.includes(hs) && !b.includes(hs)) ((s.rels[relKey(hs.id, l.id)]?.op ?? 0) >= (s.rels[relKey(hs.id, led.id)]?.op ?? 0) ? b : a).push(hs);
    const med = a.includes(hs) ? a : b, mot = med === a ? b : a, andra = med === a ? l : led;
    for (const p of vuxna) if (p.hird && !a.includes(p) && !b.includes(p)) { if (hirdStridKrok.med(s, p, hs, andra)) med.push(p); else { mot.push(p); hirdStridKrok.bryt(s, p, hs); } }
  }
  count(s, stor ? 'uppror' : 'ledarstrid');
  const text = stor ? `Upproret bröt ut: ${led.name} och de missnöjda gick mot ${l.name}.` : `${led.name} utmanade ${l.name} om ledarskapet.`;
  log(s, text, 'world', [l.id, led.id]); notis(s, 'strid', text, [l.id, led.id]);
  // striden sker på kartan och tar tid (steg 10.1.7): utgången avgörs när den är slut (EFTER.ledarstrid)
  kartStridBorja(s, 'skada', [a, b], stor ? 'i ett uppror' : 'om makten i byn', { typ: 'ledarstrid', led: led.id, l: l.id });
}
EFTER.ledarstrid = (s, e, vinnare) => {
  const st = styreAv(s), led = byId(s, e.led as number), l = byId(s, e.l as number);
  if (!led || !l) return;
  // makten formar dem (steg 16.3.502), innan den som förlorade drivs ut: den som ledde sidan som vann, och ledaren som störtades
  if (vinnare !== -1) upplev(s, vinnare === 0 ? led : l, 'vannMakten');
  if (vinnare === 0) {
    upplev(s, l, 'stortad');
    st.frakVald = alive(led) ? led.id : undefined; st.satt = 0.5;
    if (alive(l)) { if (rnd(s, 'strid') < MISS.stortUt) utvisa(s, l, led, `sedan ${han(l)} störtats`); else slutarStyre(s, 'störtades'); }
    if (s.styre?.ledare !== undefined) slutarStyre(s, 'störtades');
    missnojeNoll(s);
  } else {
    if (alive(led)) utvisa(s, led, l, `för att ${han(led)} försökt ta makten`);
    st.frak = undefined; st.lugn = s.now + MISS.lugnDygn * DAY;
  }
};
