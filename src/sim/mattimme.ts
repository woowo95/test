// ---------- vad en timme ger (steg 15.1.212, Försörjning i fliken Människan) ----------
// Matens rader i valet av arbete (bestWork i val.ts) vägs efter vad en timme i arbetet ger: portionerna som byns folk faktiskt
// burit hem per timme i arbetet, med vägen dit och hem för varje börda räknad, för varje arbete och redskap för sig. Innan byn
// har sett något väger startvärdet (portionerna med händerna, gånger redskapets ger) som MATTIMME.tim timmars arbete, och det
// byn sett bleknar med arbetstimmarna, så att en ny plats eller ett nytt redskap syns. Raden är arbetets timme delad med
// samlandets med händerna. Samlandet, fisket och jakten räknas på samma sätt
import { type Act, type Person, type State, type Task } from './typer';
import { balans } from './balans';
import { living } from './folk';
import { ACTS } from './handlingar';
import { SAKER, isFood } from './saker';
import { DJUR, type Djurart } from './redskap';
import { FANGST } from './fynd';

export const MATTIMME = balans('mattimme', {
  samla: 15, // startvärdet: portioner i timmen när man samlar med händerna, gången räknad ...
  fiske: 0.5, // ... fiskar med händerna (ungefär 1,5 fiskar i timmen, med vägen hem) ...
  jakt: 2, // ... och jagar med händerna; ett redskap ger startvärdet gånger redskapGer
  tim: 6, // startvärdet väger som så här många timmars arbete
  minns: 100, // det byn sett bleknar: hälften är kvar efter så här många arbetstimmar i arbetet (räknat över hela byn)
});
// arbetet är en tur efter mat: ett arbete med matens behov och en plats, som inte letar sten, tändmaterial, frön eller material
export const matTur = (tk: Task) => ACTS[tk.act]?.behov === 'mat' && !!ACTS[tk.act]?.resurs && !tk.sok && !tk.tandmat && !tk.fron && !tk.hamtar;
// nyckeln för arbetet och redskapet: 'fiske' med händerna, 'fiske:metspo' med metspöet
const nyckel = (act: Act, tool?: string) => tool && ACTS[act]?.redskap?.[tool] ? `${act}:${tool}` : act;
// hur många portioner ett av slaget k blir: maten själv en, ett fällt djur det slakten ger av mat
let djurMap: Map<string, Djurart> | undefined;
export function portioner(k: string) {
  const dj = (djurMap ??= new Map(Object.values(DJUR as Record<string, Djurart>).map(d => [d.sak, d]))).get(k);
  if (dj) { let n = 0; for (const j in dj.slakt) if (isFood(j)) n += dj.slakt[j]; return n / dj.mat; }
  return isFood(k) && SAKER[k] ? 1 : 0;
}
// bördan t lämnas i förrådet (storeLoad i lager.ts): portionerna läggs till det arbetet burit hem sedan förra timmen
export function matHem(s: State, t: Task, all: Record<string, number>) {
  if (!matTur(t)) return;
  let n = 0; for (const k in all) n += all[k] * portioner(k);
  if (n > 0) { const k = nyckel(t.act, t.tool); (s.matHem ??= {})[k] = (s.matHem[k] ?? 0) + n; }
}
// en gång i timmen (TAKTER): portionerna och timmarna (de som är ute efter mat nu, gånger tiden sedan sist) läggs till medlet
export function matTimme(s: State, dtSec: number) {
  const h = dtSec / 3600, tim: Record<string, number> = {};
  for (const p of living(s)) if (p.task && matTur(p.task)) { const k = nyckel(p.task.act, p.task.tool); tim[k] = (tim[k] ?? 0) + h; }
  for (const k of new Set([...Object.keys(tim), ...Object.keys(s.matHem ?? {})])) {
    const m = (s.matTimmar ??= {})[k] ??= { n: 0, h: 0 }, kvar = Math.pow(0.5, (tim[k] ?? 0) / MATTIMME.minns);
    m.n = m.n * kvar + (s.matHem?.[k] ?? 0); m.h = m.h * kvar + (tim[k] ?? 0);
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
// raden i valet (yieldR, steg 15.1.212): arbetets timme med redskapet p tar (andel = hur säkert hen får det), delad med samlandets med händerna
export function matKvot(s: State, _p: Person, act: Act, tool?: string, andel = 1) {
  const hand = perTimme(s, act), v = tool ? hand + (perTimme(s, act, tool) - hand) * andel : hand;
  return v / Math.max(1e-6, perTimme(s, 'samla'));
}
