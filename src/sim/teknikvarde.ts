// En teknik är värd det byn skulle kunna göra med den (steg 16.3.552, Förbättra är aldrig tom i fliken Människan). Arbetet där en teknik
// kan komma (raden tekArbete i val.ts) väger det bästa byn saknar som den öppnar, på samma skala som projekten: vikten × bristen, delat
// med kostnaden. Projektet går inte att göra förrän någon kan tekniken, så timmarna dit hör till det det kostar: p:s egna timmar som är
// kvar till tekniken hen arbetar mot (timmarKvar i teknik.ts), så som ett projekt räknas i ens egna timmar, och timmarna till de andra
// teknikerna på vägen. Registret TEKBRUK har en rad per system som tekniker öppnar något i, och varje system svarar för sitt: projekten
// med stationerna, husen, hagen och skyddet av fälten. En teknik öppnar något när ingen vuxen kan den och det går att göra med den, och
// de andra tekniker det väntar på, men inte utan den. Den som inte öppnar något byn saknar står inte i svaret och väger som att pröva sig fram (VAL.forbForsok). Det
// teknikerna öppnar räknas en gång i timmen med byns behov (arbetsTimme i val.ts)
import { MATERIAL, delaRutnat } from './byggnad';
import { husTeknikVarde } from './byggplan';
import { ALDER, ageOf, living } from './folk';
import { garAttGora, type GarAttGora, type Om } from './gargora';
import { koKrok } from './forradsmal';
import { delaUttag } from './fynd';
import { hageFattas } from './hage';
import { delaMark } from './mark';
import { faltOf, harSkramma, harStaket, skadeVantas, staketRutor, type Falt } from './odling';
import { delaKartor } from './nabar';
import { PROJEKT, PROJEKT_LIST, PROJEKT_TAL, bristAlla, receptKostnad, sammaVikter, vardeDel } from './projekt';
import { RECEPT } from './recept';
import { SAKER } from './saker';
import type { StationSlag } from './stationer';
import { dygnKvar, stationsSummor } from './stationsvarde';
import { TEK, TEKNIK, canThink, hasMaterial, oppen, tidSatt, timmarKvar, type Tek } from './teknik';
import type { Person, State } from './typer';
import { ARBETE } from './varde';

// en sak som tekniker öppnar: vikten × bristen, och det den kostar när någon kan teknikerna
export type Oppnar = [varde: number, kostnad: number];
const vardet = ([v, k]: Oppnar, timmar: number) => v / Math.max(PROJEKT_TAL.minKostnad, k + timmar * ARBETE);
// ... och teknikerna den väntar på som ingen kan: ger = de som den inte går att göra utan, tek = alla som behövs för att den ska vara värd
// så mycket (en station är värd det som görs vid den, och det kan kräva fler)
interface Vantar { ger: readonly string[]; tek: readonly string[]; o: Oppnar }
// ett system per rad: det som byn saknar och kan göra när någon kan tekniker som ingen kan i dag. vag = teknikerna i kedjan av krav till
// t som ingen kan, med t sist, eller inget när någon kan t eller byn inte kan komma på den än
type Vag = (t: string) => readonly string[] | undefined;
// teknikerna någon i byn kan komma på nu. Bara det de öppnar räknas
type Nara = ReadonlySet<string>;
export const TEKBRUK: Record<string, (s: State, vag: Vag, G: GarAttGora, brist: Record<string, number>, nara: Nara) => Vantar[]> = {
  projekt: projektenVantar,
  hus: (s, vag, _G, _brist, nara) => [...new Set(Object.values(MATERIAL).flatMap(M => [M.tek, M.klina]))].flatMap(t => avTek(nara, t && vag(t), () => husTeknikVarde(s, t!))),
  hage: (s, vag, _G, _brist, nara) => avTek(nara, vag(RECEPT.staket.tek), () => [vardeDel(s, PROJEKT.hage, hageFattas(s))]),
  staket: (s, vag, _G, _brist, nara) => avTek(nara, vag(RECEPT.staket.tek), () => faltOf(s).map(f => staketDel(s, f))),
  fagelskramma: (s, vag, _G, _brist, nara) => avTek(nara, vag(RECEPT.fagelskramma.tek), () => faltOf(s).map(f => skrammaDel(s, f))),
};
const avTek = (nara: Nara, tek: readonly string[] | '' | undefined, f: () => Oppnar[]): Vantar[] => tek && tek.some(t => nara.has(t)) ? f().map(o => ({ ger: tek, tek, o })) : [];

// det skyddet runt eller på fältet är värt, på samma skala som projekten: det av skörden som djuren annars väntas ta (skadeVantas i
// odling.ts) är det som står på spel (PROJEKT_TAL.spel per silver), och kostnaden är det som är kvar att göra. Ett tomt fält har inget att skydda
const faltSkydd = (s: State, f: Falt, fron: boolean) => { let v = 0; for (let k = 0; k < f.n; k++) v += skadeVantas(s, f, k, fron); return PROJEKT_TAL.spel * v; };
// staketet håller hararna ute
function staketDel(s: State, f: Falt): Oppnar {
  const kvar = staketRutor(s, f).filter(i => !harStaket(s, i)).length;
  return kvar ? [faltSkydd(s, f, false), kvar * receptKostnad(RECEPT.staket)] : [0, 0];
}
export const staketVarde = (s: State, f: Falt) => vardet(staketDel(s, f), 0);
// fågelskrämman håller fåglarna borta
const skrammaDel = (s: State, f: Falt): Oppnar => harSkramma(s, f) ? [0, 0] : [faltSkydd(s, f, true), receptKostnad(RECEPT.fagelskramma)];

// projekten och stationerna. Det som inte går att göra nu men skulle gå om någon kunde fler tekniker: receptet, materialen, redskapen och
// stationen frågas genom hela kedjan (projektGar i gargora.ts), så att tyget väntar på linet, sländan, vävstolen och torkställningen där
// linet rötas. En station är värd det som bara går att göra vid den (stationsvarde.ts). Det byn inte saknar i dag frågas i byn som den
// vore om en av de vuxna kunde teknikerna, för en del vill byn ha först då (tygets plagg när någon kan väva). Den byn är en kopia med
// egna minnen, så inget av det syns i den riktiga. Det som inte har något recept men skaffas med ett arbete (virket) frågas som material
function projektenVantar(s: State, vag: Vag, G: GarAttGora, brist: Record<string, number>, nara: Nara): Vantar[] {
  const gar = (k: string, om?: Om) => G.satten(k).length ? G.projektGar(k, om) : !!SAKER[k] && G.kan(k, Infinity, om);
  const alla = TEKNIK.map(t => t.id).filter(t => vag(t)?.length), kanda: Om = { id: 'kan', tek: alla };
  // de tekniker projektet k väntar på: de som användes när alla var kända, utan dem det går lika bra utan
  const behovs = (k: string) => {
    const om: Om = { ...kanda, id: `kan alla ${k}`, anv: new Set() };
    if (!gar(k, om)) return undefined;
    let tek = [...new Set([...om.anv!].flatMap(t => vag(t)!))].sort();
    for (const t of [...tek]) {
      const utan = tek.filter(x => !vag(x)!.includes(t));
      if (utan.length < tek.length && gar(k, { id: `kan ${utan.join()}`, tek: utan })) tek = utan;
    }
    return tek;
  };
  const per = new Map<string, { tek: string[]; ks: string[] }>(), st: { k: string; tek: string[] }[] = [];
  for (const k of PROJEKT_LIST) {
    if (gar(k) || !gar(k, kanda)) continue;
    const tek = behovs(k);
    if (!tek?.length) continue;
    const id = tek.join(), r = per.get(id) ?? { tek, ks: [] };
    per.set(id, r); r.ks.push(k);
    if (PROJEKT[k].station) st.push({ k, tek });
  }
  const vem = living(s).find(p => !p.gast && ageOf(p, s.now) >= ALDER.vuxen), ut: Vantar[] = [], dygn = dygnKvar(s);
  for (const { tek, ks } of per.values()) {
    if (!tek.some(t => nara.has(t))) continue;
    const stationer = st.filter(q => q.tek.every(t => tek.includes(t)));
    const s2: State = { ...s, people: s.people.map(p => p === vem ? { ...p, tek: { ...p.tek, ...Object.fromEntries(tek.map(x => [x, 1])) } } : p) };
    delaRutnat(s, s2); delaMark(s, s2); delaUttag(s, s2); delaKartor(s, s2); sammaVikter(s, s2); // samma hus och vikter, och marken och det plockade som det är nu
    if (stationer.length) s2.stationsVikt = { ...s2.stationsVikt, ...stationsSummor(s2, G, { st: stationer.map(q => q.k), tek, dygn }) };
    const lagg = (k: string, ger: readonly string[], b: number) => { if (b > 0) ut.push({ ger, tek, o: vardeDel(s2, PROJEKT[k], b) }); };
    for (const k of ks) if (!PROJEKT[k].station) lagg(k, tek, brist[k] || PROJEKT[k].brist(s2));
    for (const q of stationer) lagg(q.k, q.tek, Math.max(brist[q.k] ?? 0, koKrok.vantar(s2, q.k as StationSlag)) || PROJEKT[q.k].brist(s2)); // bristen i dag, eller det som väntar på stationen om det är mer
  }
  return ut;
}

// vägen till tekniken t: de tekniker i kedjan av krav som ingen kan, med t sist
function tekVag(t: Tek, kan: (id: string) => boolean, vag: Tek[] = []): Tek[] {
  if (kan(t.id) || vag.includes(t)) return vag;
  for (const k of t.krav) vag = tekVag(TEK[k], kan, vag);
  return [...vag, t];
}

// det som var och en av teknikerna byn kan komma på i arbetet just nu öppnar, med tre decimaler: bara det som kan vara värt mest för
// någon (inget annat väger lika mycket och kostar mindre). Linet är vägen till sländan och vävstolen: varje led är värt det vägens slut
// ger, och kostnaden har timmarna till de andra teknikerna på vägen, för den i byn som kommit längst
export function teknikVarden(s: State, brist = bristAlla(s)): Record<string, Oppnar[]> {
  const byar = living(s).filter(p => !p.gast && ageOf(p, s.now) >= ALDER.uppfinner), G = garAttGora(s), kan = (id: string) => G.kanTeknik(id), ut: Record<string, Oppnar[]> = {};
  const nara = new Set(TEKNIK.filter(t => tidSatt(t) && !kan(t.id) && byar.some(p => canThink(p, t)) && oppen(s, t) && hasMaterial(s, t)).map(t => t.id));
  if (!nara.size) return ut;
  const vagar = new Map(TEKNIK.map(t => { const v = tekVag(t, kan); return [t.id, v.length && v.every(x => oppen(s, x)) ? v.map(x => x.id) : undefined] as const; }));
  const kvar = new Map(TEKNIK.map(t => [t.id, t.tid * (1 - Math.max(...byar.map(p => p.tek?.[t.id] ?? 0)))]));
  for (const { ger, tek, o: [v, k] } of Object.values(TEKBRUK).flatMap(f => f(s, t => vagar.get(t), G, brist, nara))) for (const t of ger) {
    if (!(v > 0) || !nara.has(t)) continue;
    const andra = tek.reduce((n, x) => n + (x === t ? 0 : kvar.get(x)!), 0) * ARBETE;
    (ut[t] ??= []).push([Math.round(v * 1000) / 1000, Math.round((k + andra) * 1000) / 1000]);
  }
  for (const id in ut) ut[id] = ut[id].sort((a, b) => a[1] - b[1] || b[0] - a[0]).filter((q, i, l) => q[0] > 0 && l.slice(0, i).every(r => r[0] < q[0]));
  return ut;
}
// vad det är värt att p arbetar mot tekniken t: det bästa av det den öppnar, med p:s egna timmar dit
export const teknikVarde = (s: State, p: Person, t: Tek) => {
  const timmar = timmarKvar(s, p, t);
  return (s.arbBehov?.tek?.[t.id] ?? []).reduce((m, q) => Math.max(m, vardet(q, timmar)), 0);
};
