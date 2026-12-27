// Ur den långa kodkartan (steg 16.1.47):
// En bränning (`Branning` i `s.branningar`, en per station) får sin sluttid när den tänds; raden bränningarna i TAKTER
// (`branningSteg`) märker bara de som blivit klara. Handlingen `kola` gör båda leden vid stationen (`branningKlar`, KLAR
// i steg.ts): en tom station laddas och tänds med det som hämtats dit (HAMTAS.kola, `branningHamtas`), en klar töms och
// det som kom ut läggs i en hög där. Den klara töms av raden kolmila i FORBATTRA (val.ts, `attTomma`, vägd efter det den ger); projektet kol
// (`laggTillProjekt`) har ingen egen brist och laddar en tom mila (`laddbar`) när kol ärvs, och dess recept är
// bränningens, så att den som vill ha kol vill ha ved. Yrket Kolare (YRKEN i seder.ts). Tiderna syns i rutan under musen
// (`branningText`, ui/interaktion.ts). Blästerugnen (steg 12.2.3) är raden `blasterugn` (8 malm och 10 kol blir 6 järn,
// ett mindre per missat pass vid bälgen), stationen och tekniken `blasterugn` (öppnas när byn grävt malm) och handlingen
// `blasa` (Blåser järn, yrket Smed); projektet jarn är som kol: ingen egen brist, och receptet är bränningens.
import { antal, bestamd, och, tal } from './ord';
import { notis } from './notiser';
const stor = (t: string) => t[0].toUpperCase() + t.slice(1);
// Bränningarna (steg 12.2.1, Landskapet och järnet: Järnet: Kolmilan, Bränningarna). Kolmilan (och blästerugnen i 12.2.3) är en
// station där något läggs in, brinner en känd tid efter klockan och tas ut. Varje sort är en rad i registret BRANNINGAR: vad
// som läggs in, vad som kommer ut, hur länge det går och hur lång tid det tar att ladda och tända och att tömma. Inget räknas
// löpande: när bränningen tänds är tiden när den är klar känd (slut), och raden bränningarna i TAKTER (steg.ts) ser bara vilka
// som blivit klara. Bränningarna sparas i s.branningar, en per station.
// Kolmilan: en kolbotten som grävs med spaden på 10 minuter, utan material (tekniken Kolning). Varje bränning tar 20 torr ved,
// som reses och täcks (5 minuter) och tänds (2 minuter); sedan brinner milan 4 timmar efter klockan (ett sjättedels år i
// spelet), och till sist rivs den och töms (4 minuter): 10 kol. Blöt ved och torv går inte att kola. Ingen vill ha kol för dess
// egen skull: projektet kol har ingen egen brist, och den som vill ha något som kräver kol vill ha kol (arv i projekt.ts), och
// då ved till milan, eftersom projektets recept är bränningens (BRANNINGAR). En mila som brunnit klart töms av den som har tid
// (raden kolmila i FORBATTRA, val.ts)
import { balans } from './balans';
import { kronikaBer, personFalt } from './berattelser';
import { gudHandelse, tecken } from './religion';
import { ALDER, ageOf, alive, byId, count, forstaGang, livet, log, upptagen } from './folk';
import { fonsterVikt, hourOf, isLight } from './tid';
import { HOUR, Person, State, Task } from './typer';
import { Station, isKlar, skaBort, stationerOf, vidStation } from './stationer';
import { knows } from './teknik';
import { getable, harTorrt, takeMaterial } from './behov';
import { amountOf, dropLoad } from './lager';
import { grundvarde, vardeUr } from './varde';
import { laggTillProjekt } from './projekt';
import { arMaterial, villHaAv } from './forradsmal';
import { satKo, satSats } from './stationfalt';

export const BRANN = balans('brann', {
  minUtfall: 0.1, // kolet och järnet som projekt: det väntade utfallet delar kostnaden, men räknas aldrig under så här mycket
  kolVed: 20, // en kolmila tar så här mycket torr ved ...
  kolUt: 10, // ... och ger så här mycket kol
  kolTim: 4, // milan brinner så här många timmar efter klockan
  kolLadda: 7, // minuter att resa och täcka veden (5) och tända (2)
  kolTomma: 4, // minuter att riva milan och ta ut kolet
  kolMiss: 2, // varje missad tillsyn vid milan ger så här mycket mindre kol (steg 12.2.2)
  tillsynMin: 2, // en tillsyn tar så här många minuter ...
  tillsynSen: 0.5, // ... och kommer ingen inom så här många timmar efter tiden är den missad
  ugnMalm: 8, ugnKol: 10, // en blåsning i blästerugnen tar så här mycket malm och kol (steg 12.2.3) ...
  ugnUt: 6, // ... och ger så här mycket järn
  ugnTim: 4, // ugnen går så här många timmar efter klockan
  ugnLadda: 7, ugnTomma: 4, // minuter att ladda och tända, och att bryta ut luppen och slå ur slaggen
  ugnMiss: 1, // varje missat pass vid bälgen ger så här mycket mindre järn
  misslyckad: 0.5, // en blåsning där minst så stor del av järnet gick förlorat för att ingen såg till ugnen står i krönikan (steg 15.2.2)
});
export interface BranningDef {
  namn: string; station: string; tek: string; act: 'kola' | 'blasa'; // handlingen vid stationen
  in: Record<string, number>; ut: Record<string, number>;
  tim: number; // så många timmar bränningen går efter klockan
  ladda: number; tomma: number; // minuter att ladda och tända, och att tömma
  torr?: string; // det som läggs in ska vara torrt (veden: torrVed i blotved.ts)
  ladda_text: string; tomma_text: string;
  tillsyn: number[]; miss: Record<string, number>; // tiderna att se till (timmar efter tändningen) och vad en missad tillsyn kostar (steg 12.2.2)
  tillsyn_text: string;
  tom: string; // verbet i loggen när den första töms: "rev byns första kolmila" (steg 12.1.118)
}
export const BRANNINGAR: Record<string, BranningDef> = {
  kolmila: {
    namn: 'Kolmila', tom: 'rev', station: 'kolmila', tek: 'kolmila', act: 'kola', in: { ved: BRANN.kolVed }, ut: { kol: BRANN.kolUt }, tim: BRANN.kolTim,
    ladda: BRANN.kolLadda, tomma: BRANN.kolTomma, torr: 'ved',
    ladda_text: 'Reser och täcker ved till en kolmila och tänder den.', tomma_text: 'River kolmilan och tar ut kolet.',
    tillsyn: [1, 2, 3], miss: { kol: BRANN.kolMiss }, tillsyn_text: 'Tätar sprickorna i kolmilan.',
  },
  // blästerugnen (steg 12.2.3): malm och kol blir järn. Malmen rostas på ugnens eld när den laddas, och luppen (järnklumpen) och
  // slaggen finns bara i texten och bilden. Vid passen trampas bälgen
  blasterugn: {
    namn: 'Blåsning', tom: 'tömde blästerugnen efter', station: 'blasterugn', tek: 'blasterugn', act: 'blasa', in: { malm: BRANN.ugnMalm, kol: BRANN.ugnKol }, ut: { jarn: BRANN.ugnUt }, tim: BRANN.ugnTim,
    ladda: BRANN.ugnLadda, tomma: BRANN.ugnTomma,
    ladda_text: 'Rostar malmen, laddar blästerugnen med malm och kol och tänder.', tomma_text: 'Bryter ut luppen ur blästerugnen och slår ur slaggen.',
    tillsyn: [1, 2, 3], miss: { jarn: BRANN.ugnMiss }, tillsyn_text: 'Trampar bälgen vid blästerugnen.',
  },
};
// det som kommer ut har värdet av det som går in och arbetet vid stationen (laddningen, tömningen och tillsynerna), delat på
// det som kommer ut (varde.ts)
for (const d of Object.values(BRANNINGAR)) for (const [k, n] of Object.entries(d.ut)) vardeUr(k, { av: d.in, min: d.ladda + d.tomma + d.tillsyn.length * BRANN.tillsynMin, ger: n, tek: d.tek });
// bränningen i en station: sorten, när den tändes och när den är klar
export interface Branning { st: number; b: string; t0: number; slut: number; klar?: 1; sedd?: number; mi?: number; miss?: number; med?: number[] } // med: de som tände och såg till bränningen (steg 15.2.1, samtalen om järnet och kolningen); sedd och mi: tillsynerna som gjorts och missats (bitar), miss: hur många som missats (steg 12.2.2)
export const branningarOf = (s: State) => s.branningar ?? [];
export const branningI = (s: State, t: Station) => branningarOf(s).find(b => b.st === t.id);
// en tom station som får en ny bränning: en som ska bort får ingen (steg 16.3.450)
const tomFor = (s: State, t: Station) => !branningI(s, t) && !skaBort(t);
const slutaBranna = (s: State, b: Branning) => { s.branningar = branningarOf(s).filter(x => x !== b); if (!s.branningar.length) delete s.branningar; };
// bränningen är en sats i sin station (steg 16.3.450). Försvinner stationen ligger det som lades in kvar, eller det som kommit ut
// när bränningen var klar
satSats('branning', {
  i: (s, t) => !!branningI(s, t), bort: (s, t) => slutaBranna(s, branningI(s, t)!),
  ut: (s, t) => { const b = branningI(s, t)!, d = BRANNINGAR[b.b]; return Object.entries(b.slut <= s.now ? utfall(d, b.miss ?? 0) : d.in).map(([k, n]) => ({ k, n })); },
});
const defFor = (t: Station) => Object.entries(BRANNINGAR).find(([, d]) => d.station === t.k);
// stationerna för bränningarna, byggda
export const branningsStationer = (s: State, b?: string) => stationerOf(s).filter(t => isKlar(t) && defFor(t) && (!b || defFor(t)![0] === b));
// har byn det som läggs in (och torrt, när det ska vara torrt)?
const harIn = (s: State, p: Person, d: BranningDef) => Object.entries(d.in).every(([k, n]) => getable(s, p, k) >= n && (d.torr !== k || harTorrt(s, p, k, n)));
// kön vid stationerna för bränningarna (KO, steg 16.3.159): de bränningar som saknas för att nå det byn vill ha av det de ger
// (villHaAv, förrådsmålen), med det som redan brinner inräknat, gånger arbetet i en (laddningen, tillsynerna och tömningen), och
// tömningen av dem som brunnit klart. Det som inte har något förrådsmål (järnet) saknar byn så mycket av som dess projekt gör när
// förrådet dragits av (projektSaknar), som vid omsmidet (steg 16.3.521)
const fattasUt = (s: State, k: string) => arMaterial(k) ? villHaAv(s, k) - amountOf(s, k) : s.projektSaknar?.[k]?.n ?? 0;
const branningMin = (d: BranningDef) => d.ladda + d.tomma + d.tillsyn.length * BRANN.tillsynMin;
satKo(Object.fromEntries(Object.entries(BRANNINGAR).map(([id, d]) => [d.act, (s: State) => {
  const egna = branningarOf(s).filter(b => b.b === id);
  let omg = 0;
  for (const [k, n] of Object.entries(d.ut)) {
    const kommer = egna.reduce((m, b) => m + (utfall(d, b.miss ?? 0)[k] ?? 0), 0);
    omg = Math.max(omg, Math.ceil((fattasUt(s, k) - kommer) / n - 1e-9));
  }
  return omg * branningMin(d) + egna.filter(b => b.slut <= s.now).length * d.tomma;
}])));
// en tom station av sorten b som p kan ladda: p kan tekniken och byn har det som läggs in
export function laddbar(s: State, p: Person, b: string) {
  const d = BRANNINGAR[b];
  if (!d || ageOf(p, s.now) < ALDER.vuxen || !knows(p, d.tek) || !harIn(s, p, d)) return undefined;
  return branningsStationer(s, b).find(t => tomFor(s, t) && !upptagen(s, p, d.act, t.id)); // (den som någon annan redan går till väljs inte)
}
// stationerna vars bränning är klar och ska tömmas
export const attTommas = (s: State) => branningsStationer(s).filter(t => { const b = branningI(s, t); return !!b && b.slut <= s.now; });
export const attTomma = (s: State): Station | undefined => attTommas(s)[0];
// det en bränning ger när stationen t töms (raden kolmila i FORBATTRA, val.ts, väger det efter vad byn saknar av det; steg 16.3.88)
export const tommaGer = (t: Station): Readonly<Record<string, number>> => defFor(t)?.[1].ut ?? {};
// uppgiften vid stationen t: ladda och tända, eller tömma
export function branningUppgift(s: State, t: Station) {
  const b = branningI(s, t), d = defFor(t)![1];
  return b ? { act: d.act, text: d.tomma_text, min: d.tomma, spot: vidStation(t), ref: t.id }
    : { act: d.act, text: d.ladda_text, min: d.ladda, spot: vidStation(t), ref: t.id };
}
// det som hämtas till stationen (HAMTAS i hamtning.ts): det som läggs in, när stationen är tom
export const branningHamtas = (s: State, tk: Task) => { const t = stationerOf(s).find(x => x.id === tk.ref), d = t && defFor(t)?.[1]; return d && tomFor(s, t!) ? { ...d.in } : undefined; };
// det av det som hämtas som ska vara torrt (fältet torr i BRANNINGAR): hämtningen räknar och tar det bara ur de torra högarna,
// som harIn räknar det (Hamtas.torr i hamtning.ts, steg 16.3.291)
export const branningTorr = (s: State, tk: Task) => { const t = stationerOf(s).find(x => x.id === tk.ref); return t && defFor(t)?.[1].torr; };
// arbetet är klart (KLAR i steg.ts): en tom station laddas och tänds, en klar töms och det som kom ut läggs i en hög där
export function branningKlar(s: State, p: Person, tk: Task) {
  const t = stationerOf(s).find(x => x.id === tk.ref), e = t && defFor(t);
  if (!t || !e) return;
  const [id, d] = e, b = branningI(s, t);
  if (!b) { // (den som kom för att tömma och fann stationen tömd laddar bara om hen kan det, som laddbar)
    if (ageOf(p, s.now) < ALDER.vuxen || !knows(p, d.tek) || skaBort(t) || !harIn(s, p, d)) return;
    for (const [k, n] of Object.entries(d.in)) takeMaterial(s, p, k, n);
    (s.branningar ??= []).push({ st: t.id, b: id, t0: s.now, slut: s.now + d.tim * HOUR, med: [p.id] });
    count(s, 'branning_' + id);
    if (forstaGang(s, 'branningForsta_' + id)) log(s, `${p.name} tände byns första ${d.namn.toLowerCase()}.`, 'world', [p.id]);
    return;
  }
  if (b.slut > s.now) return;
  slutaBranna(s, b);
  tk.items = { ...(tk.items ?? {}) };
  const ut = utfall(d, b.miss ?? 0);
  for (const [k, n] of Object.entries(ut)) if (n > 0) tk.items[k] = (tk.items[k] ?? 0) + n;
  dropLoad(s, tk, p.x, p.y);
  for (const [k, n] of Object.entries(ut)) count(s, 'brant_' + k, n);
  // notisen om det som gick förlorat när ingen såg till bränningen (steg 13.1.11)
  const borta = Object.entries(d.ut).map(([k, n]) => [k, Math.floor(n - (ut[k] ?? 0))] as const).filter(([, n]) => n >= 1);
  if (b.miss && borta.length) notis(s, 'branning', `${stor(bestamd(d.namn)[0])} gav ${och(Object.entries(ut).filter(([, n]) => n >= 1).map(([k, n]) => antal(Math.floor(n), k))) || 'ingenting'}. ${stor(och(borta.map(([k, n]) => antal(n, k))))} gick förlorat, eftersom ingen såg till ${bestamd(d.namn)[0]} ${b.miss === 1 ? 'en gång' : `${tal(b.miss)} gånger`} när det behövdes.`, [p.id], { x: t.x + 1, y: t.y + 1 });
  if (forstaGang(s, 'branningTomd_' + id)) log(s, `${p.name} ${d.tom} byns första ${d.namn.toLowerCase()} och tog ut ${och(Object.entries(ut).filter(([, n]) => n >= 1).map(([k, n]) => antal(n, k))) || 'ingenting'}.`, 'world', [p.id]);
  const jarn = id === 'blasterugn' && (ut.jarn ?? 0) >= 1;
  if (jarn) tecken(s, p, 'jarn'); // det glödande järnet är ett tecken (steg 13.1.9)
  const forsta = jarn && forstaGang(s, 'forstaJarn');
  if (forsta) { kronikaBer(s, 'k_forstaJarn', p.id, personFalt(p)); gudHandelse(s, ['hantverk', 'elden'], 'det första järnet ur ugnen'); } // (steg 13.1.8); det bekräftar hantverkets eller eldens gud (steg 15.3.7)
  // en blåsning som misslyckades för att ingen såg till ugnen (steg 15.2.2)
  if (id === 'blasterugn' && b.miss && d.ut.jarn - (ut.jarn ?? 0) >= BRANN.misslyckad * d.ut.jarn) {
    const fick = Math.floor(ut.jarn ?? 0);
    kronikaBer(s, 'k_blasningMiss', p.id, { ...personFalt(p), miss: b.miss === 1 ? 'en gång' : `${tal(b.miss)} gånger`, missN: b.miss, fick: fick ? antal(fick, 'jarn') : '', inget: fick === 0 });
  }
  // de som var med (tände, såg till eller tömde) har något att tala om: järnet eller kolningen, och den första blåsningen (steg 15.2.1)
  for (const q of new Set([...b.med ?? [], p.id])) {
    const m = q === p.id ? p : byId(s, q);
    if (!m || !alive(m)) continue;
    if (jarn) livet(s, m, 'jarn', true); else if (id === 'kolmila') livet(s, m, 'kolning', true);
    if (forsta) livet(s, m, 'forstaJarn');
  }
}
// det som kommer ut med så många missade tillsyner (aldrig under noll)
export const utfall = (d: BranningDef, miss: number) => Object.fromEntries(Object.entries(d.ut).map(([k, n]) => [k, Math.max(0, n - miss * (d.miss[k] ?? 0))]));
// ---------- tillsynen (steg 12.2.2, Järnet: Tillsynen) ----------
// En bränning ska ses till vid kända tider (tillsyn, timmar efter tändningen). Kommer ingen inom BRANN.tillsynSen timmar efter
// tiden är tillsynen missad, och varje missad tillsyn ger mindre ut (miss). Tiderna är en regel om världen; vem som går är ingen
// regel: raden passa i ARBETEN (val.ts) är ett Tillfälle som prövas när tiden för tillsynen är inne, och farorna går före som vanligt
const tidFor = (b: Branning, d: BranningDef, k: number) => b.t0 + d.tillsyn[k] * HOUR;
// tillsynen som kan göras nu vid bränningen b: den första vars tid har kommit och som varken gjorts eller missats
export function tillsynNu(s: State, b: Branning) {
  const d = BRANNINGAR[b.b];
  for (let k = 0; k < d.tillsyn.length; k++) {
    if ((b.sedd ?? 0) & (1 << k)) continue;
    const t = tidFor(b, d, k);
    if (s.now < t) return undefined;
    if (s.now <= t + BRANN.tillsynSen * HOUR) return { k, fran: t, till: t + BRANN.tillsynSen * HOUR };
  }
  return undefined;
}
// tiderna för bränningen (stationens text i gränssnittet): klockslag och om tillsynen gjorts, missats eller väntar
export function tillsynTider(s: State, b: Branning) {
  const d = BRANNINGAR[b.b];
  return d.tillsyn.map((_, k) => { const t = tidFor(b, d, k); return { t, sedd: !!((b.sedd ?? 0) & (1 << k)), missad: !((b.sedd ?? 0) & (1 << k)) && s.now > t + BRANN.tillsynSen * HOUR }; });
}
// bränningen på stationen i text (rutan under musen i gränssnittet): när den är klar och tillsynens tider, ✓ gjord, ✗ missad
const kl = (t: number) => { const h = hourOf(t), m = Math.round((h % 1) * 60); return `${(Math.floor(h) + (m === 60 ? 1 : 0)) % 24}:${String(m % 60).padStart(2, '0')}`; };
export function branningText(s: State, t: Station) {
  const b = branningI(s, t);
  if (!b) return undefined;
  const tider = tillsynTider(s, b).map(x => `${x.sedd ? '✓' : x.missad ? '✗' : '○'} ${kl(x.t)}`).join(' ');
  return `🔥 ${b.slut <= s.now ? 'klar' : 'klar ' + kl(b.slut)}${tider ? ' · tillsyn ' + tider : ''}`;
}
// en bränning som behöver ses till nu och som ingen redan går till (den första), för p
export function passaVal(s: State, p: Person) {
  if (ageOf(p, s.now) < ALDER.vuxen) return undefined;
  for (const b of branningarOf(s)) {
    const d = BRANNINGAR[b.b], n = tillsynNu(s, b), t = stationerOf(s).find(x => x.id === b.st);
    if (!n || !t || !knows(p, d.tek)) continue;
    if (upptagen(s, p, 'passa', t.id)) continue;
    return { b, t, n, d };
  }
  return undefined;
}
// det som står på spel vid tillsynen n (steg 13.8.10): det som går förlorat om den missas (miss), och mer ju närmare den
// sista stunden (dubbelt när tiden nästan är ute). Raden passa i ARBETEN väger med det
export function passaVikt(s: State, b: Branning, n: { fran: number; till: number }) {
  const miss = Object.values(BRANNINGAR[b.b].miss).reduce((x, y) => x + y, 0);
  return fonsterVikt(s.now, { spel: miss, fran: n.fran, till: n.till });
}
export const passaUppgift = (s: State, p: Person, v: NonNullable<ReturnType<typeof passaVal>>) => ({ act: 'passa' as const, text: v.d.tillsyn_text, min: BRANN.tillsynMin / kunnaFart(s, p, 'passa'), spot: vidStation(v.t), ref: v.t.id });
// tillsynen är gjord (KLAR i steg.ts): den räknas, om den inte hann bli missad medan den gjordes
export function passaKlar(s: State, p: Person, tk: Task) {
  const b = branningarOf(s).find(x => x.st === tk.ref), n = b && tillsynNu(s, b);
  if (!b || !n) return;
  b.sedd = (b.sedd ?? 0) | (1 << n.k);
  if (!b.med?.includes(p.id)) (b.med ??= []).push(p.id); // hen var med vid bränningen (steg 15.2.1)
  count(s, 'tillsyn_' + b.b);
  if (forstaGang(s, 'tillsynForsta_' + b.b)) log(s, `${p.name} såg till ${bestamd(BRANNINGAR[b.b].namn)[0]}.`, 'world', [p.id]);
}
// utfallet som väntas om bränningen tänds vid tiden t: tillsynerna som faller på dagen antas bli gjorda, de på natten
// missas (projektet kol tänder hellre när tillsynen faller på dagen)
export function vantatUtfall(d: BranningDef, t: number) {
  const natt = d.tillsyn.filter(h => !isLight(t + h * HOUR)).length, ut = utfall(d, natt), full = Object.values(d.ut).reduce((a, n) => a + n, 0);
  return full > 0 ? Object.values(ut).reduce((a, n) => a + n, 0) / full : 1;
}
// en rad i TAKTER (steg.ts): bränningarna som blivit klara sedan sist märks, en gång var, och tillsynerna vars sista stund gått
// räknas som missade (inget räknas medan de går: varje tid är känd)
export function branningSteg(s: State) {
  for (const b of branningarOf(s)) {
    const d = BRANNINGAR[b.b];
    for (let k = 0; k < d.tillsyn.length; k++) {
      const bit = 1 << k;
      if ((b.sedd ?? 0) & bit || ((b.mi ?? 0) & bit) || s.now <= tidFor(b, d, k) + BRANN.tillsynSen * HOUR) continue;
      b.mi = (b.mi ?? 0) | bit; b.miss = (b.miss ?? 0) + 1; count(s, 'tillsynMissad_' + b.b);
    }
    if (!b.klar && b.slut <= s.now) { b.klar = 1; count(s, 'branningKlar_' + b.b); }
  }
  // en bränning vars station är borta finns inte (satserna tar bort den med stationen; det här är för byar som sparats före steg 16.3.450)
  for (const b of branningarOf(s)) if (!stationerOf(s).some(t => t.id === b.st)) slutaBranna(s, b);
}
// en bränning av sorten b som brunnit klart och ska tömmas, för den vuxna p: att ta ut det som kommit ut är arbete för samma
// projekt som att ladda, och har kolets eller järnets värde
const klarI = (s: State, p: Person, b: string) => ageOf(p, s.now) >= ALDER.vuxen ? branningsStationer(s, b).find(t => { const x = branningI(s, t); return !!x && x.slut <= s.now && !upptagen(s, p, BRANNINGAR[b].act, t.id); }) : undefined;
// kolet som projekt: ingen egen brist, men den som vill ha något som kräver kol kolar, och vill då ha ved till milan (receptet)
laggTillProjekt({
  kol: {
    namn: 'Kol', vikt: 1,
    brist: () => 0,
    kostnad: s => grundvarde('kol') * BRANN.kolUt / Math.max(BRANN.minUtfall, vantatUtfall(BRANNINGAR.kolmila, s.now)), // hellre när tillsynen faller på dagen (steg 12.2.2): det väntade utfallet delar kostnaden
    kan: (s, p) => !!klarI(s, p, 'kolmila') || !!laddbar(s, p, 'kolmila'),
    recept: (s, p) => klarI(s, p, 'kolmila') ? { av: {} } : knows(p, 'kolmila') && branningsStationer(s, 'kolmila').some(t => tomFor(s, t)) ? { av: { ...BRANNINGAR.kolmila.in }, torr: BRANNINGAR.kolmila.torr } : undefined,
    uppgift: (s, p) => { const t = klarI(s, p, 'kolmila') ?? laddbar(s, p, 'kolmila'); return t && branningUppgift(s, t); },
  },
});
// järnet som projekt (steg 12.2.3): som kolet, ingen egen brist; den som vill ha järn blåser, och vill då ha malm och kol (receptet)
laggTillProjekt({
  jarn: {
    namn: 'Järn', vikt: 1,
    brist: () => 0,
    kostnad: s => grundvarde('jarn') * BRANN.ugnUt / Math.max(BRANN.minUtfall, vantatUtfall(BRANNINGAR.blasterugn, s.now)), // som kolet
    kan: (s, p) => !!klarI(s, p, 'blasterugn') || kanSmidaOm(s, p) || !!laddbar(s, p, 'blasterugn'), // järnskrotet smids om först (steg 12.2.7)
    recept: (s, p) => klarI(s, p, 'blasterugn') ? { av: {} } : knows(p, 'blasterugn') && branningsStationer(s, 'blasterugn').some(t => tomFor(s, t)) ? { av: { ...BRANNINGAR.blasterugn.in }, torr: BRANNINGAR.blasterugn.torr } : undefined,
    uppgift: (s, p) => { const k = klarI(s, p, 'blasterugn'); if (k) return branningUppgift(s, k); if (kanSmidaOm(s, p)) return omsmidUppgift(s, p); const t = laddbar(s, p, 'blasterugn'); return t && branningUppgift(s, t); },
  },
});
import { kanSmidaOm, omsmidUppgift } from './jarnsaker';
import { kunnaFart } from './kunna';
