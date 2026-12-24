// Turens mål (steg 13.10.7; granskaren efter 16.3): det den som samlar gick ut efter och det enda hen tar med sig. Hö och grenar
// (turMal i eld.ts), en vild ört som ett projekt eller förrådet hämtar (task.hamtar, VILDA_ORTER) eller de vilda grödornas frön
// (task.fron). Här står också de vilda örterna som plockas på samlarrundan. Rundan och plocket per tid står i steg.ts
import { balans } from './balans';
import { blocked } from './byggnad';
import { tandFattas, tandStalle, turMal } from './eld';
import { amountOf } from './lager';
import { blommaVill } from './kruka';
import { underBuffert } from './forradsmal';
import { FYND, richness } from './fynd';
import { ACTS } from './handlingar';
import { vildaFro, vildFronRik } from './odling';
import { HOST, SOMMAR, ageIndex } from './tid';
import { type Person, type State, type Task, inMap } from './typer';

export const RUNDMAL = balans('rundmal', {
  rik: 0.3, // den som gått ut efter en vild ört eller vilda frön plockar på en ruta där målet växer minst så här rikt, räknat mot toppen (som ODLING.froLeta)
});
// den rikaste röllekan (eller ängsblomman, steg 10.7.3) på rutan eller bredvid den som samlar (steg 9.7.15): den plockas på
// vägen. Bara på våren och sommaren, när de växer, så att de andra tidsåldrarna inte frågar kartan i onödan
const ROLLEKA_GRANNAR = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const VAXTAR = [1, 2]; // vår och sommar
// de vilda växterna som plockas på samlarrundan när man går förbi dem (vildNara): röllekan alltid (steg 7.6.3 och 9.7.15),
// ängsblommorna när byn vill ha blommor till krukorna (steg 10.7.3) och måran när byn vill ha den till färgbadet (steg 13.3.2)
export const VILDA_ORTER: { k: VildOrt; vill?: (s: State) => boolean; stat?: string; ar?: number[] }[] = [
  { k: 'rolleka', stat: 'samlat_rolleka' },
  { k: 'blomma', vill: s => blommaVill(s) > amountOf(s, 'blomma') },
  { k: 'mara', vill: s => underBuffert(s, 'mara') },
  { k: 'bolmort', ar: [SOMMAR, HOST], vill: s => underBuffert(s, 'bolmort'), stat: 'samlat_bolmort' }, // bolmörten nära husen (steg 15.6.2)
  { k: 'flugsvamp', ar: [HOST], vill: s => underBuffert(s, 'flugsvamp', amountOf(s, 'torrflugsvamp')), stat: 'samlat_flugsvamp' }, // flugsvampen på hösten när byn vill ha den (steg 15.6.1), den torkade inräknad
];
export type VildOrt = 'rolleka' | 'blomma' | 'mara' | 'flugsvamp' | 'bolmort';
export type VildOrtRad = typeof VILDA_ORTER[number];
// turens mål (steg 13.10.7; granskaren efter 16.3): det den som samlar gick ut efter, och det enda hen tar med sig. Hö och grenar
// (turMal i eld.ts), en vild ört som ett projekt eller förrådet hämtar (hamtar, VILDA_ORTER) eller de vilda grödornas frön
// (task.fron, raden fron i val.ts). Bär och rötter plockas inte, och rundan går dit målet växer (narmastMal, malStalle)
export function rundMal(tk: Pick<Task, 'act' | 'hamtar' | 'fron' | 'tandmat'>): readonly string[] | undefined {
  const t = turMal(tk as Task);
  if (t) return t;
  if (tk.act !== 'samla') return undefined;
  if (tk.hamtar && VILDA_ORTER.some(v => v.k === tk.hamtar)) return [tk.hamtar];
  return tk.fron ? vildaFro() : undefined;
}
// växer målet för den som gått ut efter en vild ört eller vilda frön rikt nog på rutan (RUNDMAL.rik)? Örten bara när den växer
export function malHar(s: State, tk: Pick<Task, 'hamtar' | 'fron' | 'items'>): ((x: number, y: number) => boolean) | undefined {
  if (tk.fron) return (x, y) => vildFronRik(s, x, y, tk.items) >= RUNDMAL.rik;
  const v = VILDA_ORTER.find(o => o.k === tk.hamtar);
  if (!v) return undefined;
  if (!(v.ar ?? VAXTAR).includes(ageIndex(s))) return () => false;
  return (x, y) => richness(s, v.k, x + 0.5, y + 0.5) / FYND[v.k].topp >= RUNDMAL.rik;
}
// platsen där turen börjar (val.ts): närmast där målet finns, inom r rutor (för hö och grenar tandStalle i eld.ts)
export function malStalle(s: State, p: Person, tk: Pick<Task, 'act' | 'hamtar' | 'fron' | 'tandmat'>, r = 12): { x: number; y: number } | undefined {
  const t = turMal(tk as Task);
  if (t) return tandStalle(s, p, tk.tandmat ? tandFattas(s, {}, t) : t, r);
  const har = malHar(s, tk);
  if (!har) return undefined;
  const x0 = Math.floor(p.x), y0 = Math.floor(p.y);
  let bast: { x: number; y: number } | undefined, bd = Infinity;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const d = Math.hypot(dx, dy), x = x0 + dx, y = y0 + dy;
    if (d > r + 0.01 || d >= bd || !inMap(x, y) || blocked(s, x + 0.5, y + 0.5) || !har(x, y)) continue;
    bast = { x: x + 0.5, y: y + 0.5 }; bd = d;
  }
  return bast;
}
// finns det tändmaterial att hämta i närheten, för den vars handling plockar det på marken (mal.tand i ACTS)? Den som får tag i det
// på annat sätt behöver ingen plats
export const tandFinns = (s: State, p: Person, act: Task['act']) => !ACTS[act].mal?.tand || !!malStalle(s, p, { act, tandmat: true });
export function vildNara(s: State, k: VildOrt, x: number, y: number, ar = VAXTAR) {
  if (!ar.includes(ageIndex(s))) return undefined;
  let best: { x: number; y: number; v: number } | undefined;
  for (const [dx, dy] of ROLLEKA_GRANNAR) { const v = richness(s, k, x + dx, y + dy); if (v > (best?.v ?? 0)) best = { x: x + dx, y: y + dy, v }; }
  return best;
}
