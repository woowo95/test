// ---------- vad en timme ger (steg 15.1.212, Försörjning i fliken Människan) ----------
// Matens rader i valet av arbete (bestWork i val.ts) vägs efter vad en timme i arbetet ger: portionerna som byns folk faktiskt
// burit hem per timme i arbetet, med vägen dit och hem för varje börda räknad, för varje arbete och redskap för sig. Innan byn
// har sett något väger startvärdet (portionerna med händerna, gånger redskapets ger) som MATTIMME.tim timmars arbete, och det
// byn sett bleknar med arbetstimmarna, så att en ny plats eller ett nytt redskap syns. Raden är arbetets timme delad med
// samlandets med händerna. Samlandet, fisket och jakten räknas på samma sätt. Medlet minns också vilken mat portionerna var, så
// att den som saknar något i kroppen väger arbetet efter all mat det ger (matFangst, onskan i naring.ts, steg 16.3.403)
import { type Act, HOUR, MIN, SEC, type Person, type State, type Task } from './typer';
import { balans } from './balans';
import { byId, living, paKartan, vuxnaOf } from './folk';
import { ACTS } from './handlingar';
import { SAKER, isFood } from './saker';
import { DJUR, DJURARTER, type Djurart, djurKvar } from './redskap';
import { FANGST } from './fynd';

export const MATTIMME = balans('mattimme', {
  samla: 15, // startvärdet: portioner i timmen när man samlar med händerna, gången räknad ...
  fiske: 0.5, // ... fiskar med händerna (ungefär 1,5 fiskar i timmen, med vägen hem) ...
  jakt: 2, // ... och jagar med händerna; ett redskap ger startvärdet gånger redskapGer
  tim: 6, // startvärdet väger som så här många timmars arbete
  glomd: 0.01, // färre portioner än så av ett matslag i medlet är glömt
  minns: 100, // det byn sett bleknar: hälften är kvar efter så här många arbetstimmar i arbetet (räknat över hela byn)
});
// bytet är osäkert (tomhant i ACTS): hur mycket turens värde ändras av hur det nyss gått och av djuren som redan väntar (turUtsikt)
export const UTSIKT = balans('utsikt', {
  traff: 0.5, // så stor del av tiden i turerna leder till ett byte i en trakt där det går bra: då är värdet helt
  tim: 3, // det värdet utgår från innan byn sett något, i timmar ute (traff av dem med byte)
  halv: 6, // efter så här många timmar väger det som hänt hälften, så att en by som slutat jaga prövar igen
  vantar: 1, // väntar så här många djur per vuxen på att styckas är ett till värt hälften
});
// arbetet är en tur efter mat: ett arbete med matens behov och en plats, som inte letar sten, tändmaterial, frön eller material
export const matTur = (tk: Task) => ACTS[tk.act]?.behov === 'mat' && !!ACTS[tk.act]?.resurs && !tk.sok && !tk.tandmat && !tk.fron && !tk.hamtar;
// nyckeln för arbetet och redskapet: 'fiske' med händerna, 'fiske:metspo' med metspöet
const nyckel = (act: Act, tool?: string) => tool && ACTS[act]?.redskap?.[tool] ? `${act}:${tool}` : act;
// maten ett av slaget k blir, i portioner per matslag: maten själv en, ett fällt djur det slakten ger av mat
let djurMap: Map<string, Djurart> | undefined;
export function matAv(k: string): Record<string, number> {
  const dj = (djurMap ??= new Map(Object.values(DJUR as Record<string, Djurart>).map(d => [d.sak, d]))).get(k);
  if (dj) { const av: Record<string, number> = {}; for (const j in dj.slakt) if (isFood(j)) av[j] = dj.slakt[j] / dj.mat; return av; }
  return isFood(k) && SAKER[k] ? { [k]: 1 } : {};
}
const summa = (av: Record<string, number>) => { let n = 0; for (const k in av) n += av[k]; return n; };
export const portioner = (k: string) => summa(matAv(k));
const lagg = (till: Record<string, number>, av: Record<string, number>, ganger: number) => { for (const k in av) till[k] = (till[k] ?? 0) + av[k] * ganger; };
// bördan t lämnas i förrådet (storeLoad i lager.ts): portionerna läggs till det arbetet burit hem sedan förra timmen
export function matHem(s: State, t: Task, all: Record<string, number>) {
  if (ACTS[t.act]?.tomhant) turGav(s, t, Object.keys(all).some(k => all[k] > 0 && summa(matAv(k)) > 0));
  if (!matTur(t)) return;
  const av: Record<string, number> = {}; for (const k in all) if (all[k] > 0) lagg(av, matAv(k), all[k]);
  if (summa(av) > 0) lagg((s.matHem ??= {})[nyckel(t.act, t.tool)] ??= {}, av, 1);
}
// ---------- turernas tid (steg 16.3.586) ----------
// Tiden folk är ute efter mat och ved räknas från start till slut för varje tur, på ett ställe för både maten (här) och det köpet
// vägs mot (kopbuffert.ts). `s.turer` minns vem som är ute och sedan när. Klockan frågar `turTid` vid den tid då uppgiften kan ha
// bytts: efter varje val i taskStep, och för alla i slutet av slaget (raden turernas tid i TAKTER). Är turen slut, hur den än slutade
// (hemma, tom, avbruten, död), läggs tiden sedan starten till; en ny tur av samma slag direkt efter fortsätter utan glapp. Timmens
// rader tar med turerna som pågår fram till nu (`turTimmar`), och de räknas sedan vidare därifrån
// turer som räknas: handlingarna som fyller ett behov och arbetena som ger något, som i arbetetGav (lager.ts)
const arTur = (t: Task) => { const d = ACTS[t.act]; return !!d && (!!d.behov || !!d.arbete && !!d.ger); };
type Tur = NonNullable<State['turer']>[number];
function laggTid(s: State, o: Tur) {
  // timmens rader går före det var och en gör i slaget: slutade turen strax innan dras de sekunderna av. Har klockan ställts bakåt räknas inget
  const d = s.now - o.fran, h = (d > -MIN ? d : 0) / HOUR, till = s.turTid ??= { redskap: {}, arbete: {} };
  till.arbete[o.act] = (till.arbete[o.act] ?? 0) + h;
  if (o.mat !== undefined) till.redskap[o.mat] = (till.redskap[o.mat] ?? 0) + h;
  if (ACTS[o.act].tomhant) o.tim = (o.tim ?? 0) + h; // hela tiden sedan starten eller sedan förra bytet (turGav)
  o.fran = s.now;
}
// ---------- hur ofta turen ger ett byte (steg 16.3.640) ----------
// För arbetena där man kan komma hem tomhänt (tomhant i ACTS) minns byn hur stor del av tiden ute som nyligen ledde till ett byte.
// En tur räknas när bytet lämnas hemma (matHem) eller när den slutar utan, vad den än var till för (maten eller skinnet), och
// väger så många timmar den tog: ett avbrutet försök säger nästan inget. Det byn sett bleknar med klockan
const blekna = (s: State, t: number) => Math.pow(0.5, Math.max(0, s.now - t) / HOUR / UTSIKT.halv);
function raknaTur(s: State, o: Tur, gav: boolean) {
  const h = o.tim ?? 0; delete o.tim;
  if (!(h > 0)) return;
  const m = (s.turUtfall ??= {})[o.act] ??= { byte: 0, h: 0, t: s.now }, kvar = blekna(s, m.t);
  m.byte = m.byte * kvar + (gav ? h : 0); m.h = m.h * kvar + h; m.t = s.now;
}
// bördan lämnas hemma: turen dit räknas, och nästa börjar här
function turGav(s: State, t: Task, gav: boolean) {
  const p = gav ? living(s).find(q => q.task === t) : undefined, o = p && s.turer?.[p.id];
  if (o && o.act === t.act) { laggTid(s, o); raknaTur(s, o, true); }
}
// hur stor del av tiden ute som nyligen gett ett byte, med startvärdet
export function turTraff(s: State, act: Act) {
  const m = s.turUtfall?.[act], kvar = m ? blekna(s, m.t) : 0;
  return ((m?.byte ?? 0) * kvar + UTSIKT.traff * UTSIKT.tim) / ((m?.h ?? 0) * kvar + UTSIKT.tim);
}
// djuren som ligger och väntar på samma arbete som det turen ger (styckningen), per vuxen
export function vantarPerVuxen(s: State, act: Act) {
  const arb = DJURARTER.find(d => d.sak === ACTS[act].ger)?.act;
  return arb ? DJURARTER.reduce((n, d) => n + (d.act === arb ? djurKvar(s, d) : 0), 0) / Math.max(1, vuxnaOf(s).length) : 0;
}
// faktorn i värdet av en tur till (bestWork i val.ts och projekten som hämtar sitt material så): 1 när turerna brukar ge byte och inget
// väntar, mindre ju oftare de slutat tomhänt och ju fler djur som redan ligger. Aldrig noll: det är ett sämre värde, inget förbud
export const turUtsikt = (s: State, act: Act) => ACTS[act]?.tomhant ? Math.min(1, turTraff(s, act) / UTSIKT.traff) / (1 + vantarPerVuxen(s, act) / UTSIKT.vantar) : 1;
// vad p gör nu mot turen byn minns: en tur som slutat räknas, och en som börjat får sin starttid. Byts bara redskapet under turen (spjutet är
// kastat och hämtas sedan) läggs tiden till det hen haft, och turen fortsätter. En ny uppgift av samma slag (valt) är en ny tur
export function turTid(s: State, p: Person) {
  const o = s.turer?.[p.id], t = p.task && arTur(p.task) && paKartan(p) ? p.task : undefined;
  if (!o && !t) return;
  const mat = t && matTur(t) ? nyckel(t.act, t.tool) : undefined, samma = !!o && !!t && o.act === t.act && o.valt === t.valt;
  if (samma && o.mat === mat) return;
  if (o) { laggTid(s, o); if (!samma) { raknaTur(s, o, false); delete s.turer![p.id]; } }
  if (t) (s.turer ??= {})[p.id] = { act: t.act, fran: s.now, valt: t.valt, ...(mat !== undefined ? { mat } : {}), ...(samma && o.tim !== undefined ? { tim: o.tim } : {}) };
}
// i slutet av slaget: turerna som slutade i det, också för den som dog eller lämnade byn
export function turernaSlut(s: State) {
  for (const id in s.turer) { const p = byId(s, +id); if (p) turTid(s, p); else { laggTid(s, s.turer[id as unknown as number]); raknaTur(s, s.turer[id as unknown as number], false); delete s.turer[id as unknown as number]; } }
}
// timmarna i turerna sedan raden frågade sist, med dem som pågår: per = redskap (turerna efter mat, per arbete och redskap) eller
// arbete (alla turer, per arbete). En
// uppgift utan starttid (valt) har inte gått genom klockan: den räknas hela tiden sedan sist (dt sekunder)
export function turTimmar(s: State, per: 'redskap' | 'arbete', dtSec: number): Record<string, number> {
  for (const o of Object.values(s.turer ?? {})) laggTid(s, o);
  const tim = s.turTid?.[per] ?? {};
  if (s.turTid) s.turTid[per] = {};
  for (const p of living(s)) {
    const t = p.task; if (!t || t.valt !== undefined || !(per === 'redskap' ? matTur(t) : arTur(t))) continue;
    const k = per === 'redskap' ? nyckel(t.act, t.tool) : t.act; tim[k] = (tim[k] ?? 0) + dtSec * SEC / HOUR;
  }
  return tim;
}
// en gång i timmen (TAKTER): portionerna och timmarna i turerna efter mat läggs till medlet
export function matTimme(s: State, dtSec: number) {
  const tim = turTimmar(s, 'redskap', dtSec);
  for (const k of new Set([...Object.keys(tim), ...Object.keys(s.matHem ?? {})])) {
    const m = (s.matTimmar ??= {})[k] ??= { n: 0, h: 0 }, kvar = Math.pow(0.5, (tim[k] ?? 0) / MATTIMME.minns);
    const hem = s.matHem?.[k] ?? {}, av = m.av ??= {};
    m.n = m.n * kvar + summa(hem); m.h = Math.max(0, m.h * kvar + (tim[k] ?? 0));
    for (const j in av) if ((av[j] *= kvar) < MATTIMME.glomd) delete av[j];
    lagg(av, hem, 1);
  }
  s.matHem = undefined;
}
// hur många gånger mer redskapet ger än händerna. Ett fiskeredskap räknas ur sina egna napp och fäste (v548a), som fångsten i
// handFish (fynd.ts) räknar dem för en nybörjare med medeluthållighet (10): napp × fästet mot händernas. Spjutet blir ungefär
// fem gånger händerna och nätet ungefär 19. Andra redskap har sitt ger
export function redskapGer(act: Act, tool: string) {
  const rd = ACTS[act]?.redskap?.[tool], hand = ACTS[act]?.hand;
  if (!rd) return 1;
  if (rd.napp === undefined || !hand) return rd.ger ?? 1;
  const b = 10 / FANGST.hallUthall, f = (napp: number, hall: number) => napp * Math.min(1, hall + b);
  return f(rd.napp, rd.hall ?? hand.hall) / f(hand.napp, hand.hall);
}
// startvärdet för arbetet med redskapet: händerna, gånger redskapets ger
const start = (act: Act, tool?: string) => ((MATTIMME as Record<string, number>)[act] ?? 0) * (tool ? redskapGer(act, tool) : 1);
// portionerna i timmen i arbetet act med redskapet tool (inget = händerna), med gången: medlet och startvärdet tillsammans
export function perTimme(s: State, act: Act, tool?: string) {
  const t = tool && ACTS[act]?.redskap?.[tool] ? tool : undefined, m = s.matTimmar?.[nyckel(act, t)];
  return ((m?.n ?? 0) + start(act, t) * MATTIMME.tim) / ((m?.h ?? 0) + MATTIMME.tim);
}
// maten arbetet act ger med redskapet tool, och hur stor del av portionerna varje slag är (summan är 1): startvärdet (fangst i
// ACTS, annars det arbetet är till för) och det byn burit hem, vägda som i perTimme. Tomt för ett arbete som inte ger mat
export function matFangst(s: State, act: Act, tool?: string): Record<string, number> {
  const d = ACTS[act], forst = d.fangst ?? (d.ger && isFood(d.ger) ? { [d.ger]: 1 } : {}), t = tool && d.redskap?.[tool] ? tool : undefined;
  const ut: Record<string, number> = {}; lagg(ut, forst, start(act, t) * MATTIMME.tim); lagg(ut, s.matTimmar?.[nyckel(act, t)]?.av ?? {}, 1);
  const n = summa(ut); if (n > 0) for (const k in ut) ut[k] /= n;
  return ut;
}
// raden i valet (yieldR, steg 15.1.212): arbetets timme med redskapet p tar (andel = hur säkert hen får det), delad med samlandets med händerna
export function matKvot(s: State, _p: Person, act: Act, tool?: string, andel = 1) {
  const hand = perTimme(s, act), v = tool ? hand + (perTimme(s, act, tool) - hand) * andel : hand;
  return v / Math.max(1e-6, perTimme(s, 'samla'));
}
