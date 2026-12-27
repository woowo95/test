// Mossan (steg 12.1.6, Landskapet och järnet: Myrar: Mossan). Mossan växer bara i myren: en rad i FYND (fynd.ts) på myrens rutor,
// 4 i en full ruta, och en tömd ruta är full igen efter ungefär 60 dygn (60 år i spelet), utom i istiden. Den plockas för hand på
// en tur av 5 minuter vid den rikaste mossrutan nära byn, som ger upp till 10 mossa och läggs i en hög där. Mossan går till
// förbanden (halsa.ts): mossa under en remsa är det bästa förbandet. Byn vill ha en mossa per invånare när kartan har en myr
// (MATERIALMAL i forradsmal.ts); bristen är det som fattas, som för repet. En by utan myr lägger förband av remsor eller köper mossa
//
// Ur den långa kodkartan (steg 16.1.47):
// Projektet `mossplock` (handlingen `plockaMossa`; `mossa` i ACTS är att sy en mössa) plockar vid den rikaste rutan nära
// byn, och `mossaPlockad` (KLAR i steg.ts) lägger mossan i en hög där. Byns mål (MATERIALMAL i forradsmal.ts) gäller
// bara med myr.
import { amountOf, dropLoad } from './lager';
import { richness, richnessFor, takeFrom } from './fynd';
import { utanforByn } from './omrade';
import { balans } from './balans';
import { ALDER, ageOf, count, forstaGang, log } from './folk';
import { Person, State, Task, W } from './typer';
import { myrOf } from './myr';
import { clamp } from './slump';
import { grundvarde } from './varde';
import { iPlatsMinne } from './stationer';
import { laggTillProjekt } from './projekt';
import { fattasAv, villHaAv } from './forradsmal';
import { agareFor } from './tjanst';

export const MOSSA = balans('mossa', {
  perTur: 10, // högst så mycket mossa en tur ger ...
  min: 5, // ... på så här många minuter (en tur att samla, efter arbetstiderna)
  avstand: 0.01, // varje ruta utanför byns område (utanforByn) drar så mycket av platsens värde, så att den närmaste vinner vid lika rikedom
  minst: 1, // en ruta med mindre mossa än så här är inte värd att gå till
});
const LAGER = ['mossa'] as const;
// den rikaste mossrutan, och den närmast byns område vid lika (steg 16.3.382). Bara myrens rutor prövas
export const mossaPlats = (s: State) => iPlatsMinne(s, 'mossa', () => sok(s));
function sok(s: State) {
  const a = myrOf(s.seed);
  if (!a) return undefined;
  const rik = richnessFor(s, LAGER);
  let bast: { x: number; y: number } | undefined, bv = -Infinity;
  for (let i = 0; i < a.length; i++) {
    if (!a[i]) continue;
    const r = rik(0, i);
    if (r < MOSSA.minst) continue;
    const x = i % W, y = Math.floor(i / W), v = r - utanforByn(s, x, y) * MOSSA.avstand;
    if (v > bv) { bv = v; bast = { x: x + 0.5, y: y + 0.5 }; }
  }
  return bast;
}
// turen är klar: mossan tas ur rutorna runt platsen, den rikaste först, och läggs i en hög där den plockades
// det turen vid platsen t ger: rutorna runt den, den rikaste först, högst perTur. ta tar det ur rutorna (mossaPlockad); utan ta räknas
// det bara (det som är på väg, fältet ger på projektet, steg 16.3.160)
export function mossaTur(s: State, t: { tx: number; ty: number }, ta = false) {
  let n = 0;
  for (let dy = -1; dy <= 1 && n < MOSSA.perTur; dy++) for (let dx = -1; dx <= 1 && n < MOSSA.perTur; dx++) {
    const x = Math.floor(t.tx) + dx + 0.5, y = Math.floor(t.ty) + dy + 0.5, m = Math.min(MOSSA.perTur - n, Math.floor(richness(s, 'mossa', x, y) + 1e-9));
    if (m <= 0) continue;
    if (ta) takeFrom(s, 'mossa', x, y, m);
    n += m;
  }
  return n;
}
export function mossaPlockad(s: State, p: Person, t: Task) {
  const n = mossaTur(s, t, true);
  if (n <= 0) return;
  t.items = { ...(t.items ?? {}), mossa: (t.items?.mossa ?? 0) + n };
  dropLoad(s, t, p.x, p.y);
  count(s, 'mossaPlockad', n);
  if (forstaGang(s, 'mossaForsta')) log(s, `${p.name} plockade mossa i myren. Under en remsa blir den det bästa förbandet.`, 'world', [p.id]);
}
// bristen: det som fattas av det byn vill ha
const brist = (s: State) => { const v = villHaAv(s, 'mossa'); return v > 0 ? clamp(1 - amountOf(s, 'mossa') / v, 0, 1) : 0; };
laggTillProjekt({
  mossplock: {
    namn: 'Mossa', vikt: 1,
    brist,
    kostnad: () => grundvarde('mossa') * MOSSA.perTur, antal: MOSSA.perTur,
    ger: { k: 'mossa', acts: ['plockaMossa'], per: (s, q) => mossaTur(s, q.task!) }, // det turen ger (steg 16.3.160)
    kan: (s, p) => ageOf(p, s.now) >= ALDER.vuxen && fattasAv(s, agareFor(p), 'mossa', villHaAv(s, 'mossa')) > 0 && !!mossaPlats(s), // den fattas byn, eller ägaren hen arbetar åt (steg 16.3.239)
    uppgift: s => { const at = mossaPlats(s); return at && { act: 'plockaMossa', text: 'Plockar mossa i myren.', min: MOSSA.min, spot: at }; },
  },
});
