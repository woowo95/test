// samtalen i gränssnittet (steg 16.3.396, Tydligare gränssnitt: kartan och det runt om): vem som pratar med vem vid tiden som visas,
// ett svar för alla som pratar, både byborna och gästerna. Pratbubblan (ui/manniskor.ts), rutan i hörnet (ui/interaktion.ts) och
// personsidan (ui/flikar/person.ts) frågar samma pratNu. Ingen ritning här, så att scenariot gastprat prövar samma regler som bilden
import { PRATAR_SEK, REL, SEC, alive, byId, gastLever, horHar, kanPrata, living, relKey, soverNu, type Person, type State, type TalkEvent } from '../sim';
import { hasIcon } from '../ikoner';
import { gaster } from './gaster';
import { esc, prickar } from './hjalp';
import { gorText } from './jakt';
import { s, ui, uppgiftVid, vidNyBy } from './lage';
import { kartKampe } from './stridbild';

const NYSS_MS = 2600; // så länge syns bubblan i samtalets färg efter varje samtal, i datorns tid
// det senaste samtalet var och en hade som synts i bilden: med vem, vilket slag och hur länge samtalets färg visas
const samtal = new Map<number, { med: number; kind: string; till: number }>();
vidNyBy.push(() => samtal.clear());
// samtal som startat sedan förra bildrutan (vid tiden som visas, nu): båda får en bubbla. Samtal som hunnit bli gamla, när
// tiden spolas fram, visas inte
export function addTalks(events: TalkEvent[], now: number, nu: number) {
  let n = 0;
  for (const e of events) {
    if (e.t > nu) break;
    n++;
    if (nu - e.t < PRATAR_SEK * SEC) for (const [id, med] of [[e.a, e.b], [e.b, e.a]]) samtal.set(id, { med, kind: e.kind, till: now + NYSS_MS });
  }
  events.splice(0, n);
  for (const [id, m] of samtal) if (m.till < now - PRATAR_SEK * 1000) samtal.delete(id);
}

// pratbubblans färg efter relationen (steg 3.10.3): kär (partnern eller mycket romans), grälar, goda vänner eller annars.
// PRATORD är samma sak i ord (steg 11.1.61), för texten om den man trycker på
export const pratSort = (p: Person, q: Person | undefined, r = q ? s.rels[relKey(p.id, q.id)] : undefined) =>
  q && (p.partner === q.id || (r?.rom ?? 0) > 40) ? 'karlek' as const : (r?.op ?? 0) < REL.gral ? 'ovan' as const : (r?.op ?? 0) > REL.van ? 'van' as const : 'neutral' as const;
export const PRATORD: Record<ReturnType<typeof pratSort>, string> = { karlek: 'pratar kärleksfullt med', ovan: 'grälar med', van: 'pratar vänskapligt med', neutral: 'pratar med' };

const lever = (p: Person) => p.gast ? gastLever(p) : alive(p);
// är p kvar i samtalet med q? Två bybor så länge de gör något man pratar under (kanPrata, steg 2.3.7). Gästen talar med den hen
// valt också när bybon börjat arbeta (gastFritidSteg i sim/gastvardag.ts), så där räcker det att vara vaken
const kvarI = (s: State, p: Person, q: Person) => lever(p) && (p.gast?.sover || p.task && soverNu(p, p.task) ? false : !!(p.gast || q.gast) || kanPrata(s, p));
// ämnets symbol i 8 punkter (steg 9.2.10): en per ämne i AMNEN, vädret efter sin sort
function amneIkon(x: { k: string; i?: string }) {
  const k = x.k === 'vader' ? 'amne_vader_' + (x.i?.replace('vader_', '') ?? 'klart') : 'amne_' + x.k;
  return hasIcon(k) ? k : undefined;
}
// den p pratar med vid tiden t: samtalet hölls nyss, båda är kvar i det och hör varandra. kind = samtalets slag strax efter det
// (kanten på bubblan), sort = relationen (kanten annars, och ordet i PRATORD), ikon = ämnets symbol
export interface Prat { med: Person; kind?: string; sort: ReturnType<typeof pratSort>; ikon?: string }
export function pratNu(p: Person, t = ui.nu): Prat | undefined {
  const m = samtal.get(p.id), nyss = m && m.till >= performance.now() ? m : undefined, x = p.prat;
  // samtalet i simuleringen (prat) kan vara räknat ett slag före bilden: då gäller det förra med samma person tills det syns
  const id = nyss ? nyss.med : x && s.now - x.t < PRATAR_SEK * SEC && (x.t <= t || m?.med === x.m) ? x.m : undefined, q = byId(s, id);
  if (!q || !kvarI(s, p, q) || kartKampe(s, p)) return undefined;
  if (!nyss && !(kvarI(s, q, p) && horHar(s, p, q))) return undefined;
  return { med: q, kind: nyss?.kind, sort: pratSort(p, q), ikon: x?.m === q.id ? amneIkon(x) : undefined };
}

// raden om en person i rutan i hörnet: namnet, vad hen gör och vem hen pratar med (steg 11.1.61: vad slags samtal det är, så att
// pratbubblans färg får ett ord)
const folkText = (p: Person, gor: string, marken = '') => { const x = pratNu(p); return `${esc(p.name)}${marken} (${gor}${x ? `, ${PRATORD[x.sort]} ${esc(x.med.name)}` : ''})`; };
// alla på rutan (x, y), byborna där bilden ställer dem (var) och gästerna där de ritas; '' när ingen är där
export function folkPa(x: number, y: number, var_: (p: Person) => { x: number; y: number }) {
  const har = (o: { x: number; y: number }) => Math.floor(o.x) === x && Math.floor(o.y) === y;
  return [
    ...living(s).filter(p => har(var_(p))).map(p => { const t = uppgiftVid(p); return folkText(p, t ? gorText(p, t).toLowerCase() : 'vilar', prickar(p, true)); }),
    ...gaster().filter(har).map(g => folkText(g.p, esc(g.gor[0].toLowerCase() + g.gor.slice(1)))),
  ].join(', ');
}
