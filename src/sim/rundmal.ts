// Turens mål (steg 13.10.7; granskaren efter 16.3): det den som samlar gick ut efter och det enda hen tar med sig. Hö och grenar
// (turMal i eld.ts), en vild ört som ett projekt eller förrådet hämtar (task.hamtar, VILDA_ORTER) eller de vilda grödornas frön
// (task.fron). Här står också de vilda örterna som plockas på samlarrundan. Rundan och plocket står i steg.ts
import { blocked } from './byggnad';
import { tandFattas, tandStalle, turMal } from './eld';
import { ACTS } from './handlingar';
import { amountOf } from './lager';
import { blommaVill } from './kruka';
import { underBuffert } from './forradsmal';
import { FYND, helaSaker, lagrenPa, richness } from './fynd';
import { vildaFro, vildaFronVaxer } from './odling';
import { HOST, SOMMAR, VAR, ageIndex } from './tid';
import { DAY, type Person, type State, type Task, W, inMap } from './typer';

const VAXTAR = [1, 2]; // vår och sommar
// de vilda växterna som plockas i förbifarten på samlarrundan, som saker på rutan där hen plockar (bredvidPa i steg.ts, steg
// 16.3.262), i tidsåldrarna ar: röllekan alltid (steg 7.6.3 och 9.7.15), ängsblommorna när byn vill ha blommor till krukorna (steg 10.7.3) och måran när byn vill ha den till färgbadet (steg 13.3.2)
export const VILDA_ORTER: { k: VildOrt; vill?: (s: State, bar: number) => boolean; ar?: number[] }[] = [
  { k: 'rolleka' },
  { k: 'blomma', vill: (s, bar) => blommaVill(s) > amountOf(s, 'blomma') + bar },
  { k: 'mara', vill: (s, bar) => underBuffert(s, 'mara', bar) },
  { k: 'bolmort', ar: [SOMMAR, HOST], vill: (s, bar) => underBuffert(s, 'bolmort', bar) }, // bolmörten nära husen (steg 15.6.2)
  { k: 'giftsvamp', ar: [VAR, SOMMAR, HOST], vill: (s, bar) => underBuffert(s, 'giftsvamp', amountOf(s, 'torrgiftsvamp') + bar) }, // giftsvampen (steg 16.3.466) växer bland svampen som samlas, och den som känner igen den tar med den när byn vill ha den (svampPlock i fynd.ts), den torkade inräknad
];
export type VildOrt = 'rolleka' | 'blomma' | 'mara' | 'giftsvamp' | 'bolmort';
export type VildOrtRad = typeof VILDA_ORTER[number];
// örten på rutan i hela saker (steg 16.3.262): rikedomen räknad i saker (fältet saker på radens lager i FYND), som bären och svampen,
// när den växer. Under en vägg ligger inget
export function ortPaRutan(s: State, v: VildOrtRad, x: number, y: number) {
  if (!(v.ar ?? VAXTAR).includes(ageIndex(s)) || !inMap(x, y)) return 0;
  const f = FYND[v.k], n = richness(s, v.k, x + 0.5, y + 0.5) / f.topp * (f.saker ?? 1);
  return n > 0 && !blocked(s, x + 0.5, y + 0.5) ? helaSaker(s, foljd(v), y * W + x, Math.floor(s.now / DAY), n) : 0;
}
const ORT_FOLJD = 100; // örternas plats i blandningen (helaSaker), skild från lagrens
// en växt som samlas på den vanliga rundan (samlas i FYND) ligger på samma rutor där (sakerPaRutan i steg.ts)
const foljd = (v: VildOrtRad) => { const h = FYND[v.k].samlas; return h ? lagrenPa(h).indexOf(v.k) : ORT_FOLJD + VILDA_ORTER.indexOf(v); };
// den vilda örten turen gäller (målen den som samlar kan gå ut efter står i fältet mal i ACTS)
export const malOrt = (tk: Pick<Task, 'act' | 'hamtar' | 'tandmat'>) => !tk.tandmat && tk.hamtar && tk.hamtar in (ACTS[tk.act].mal ?? {}) ? VILDA_ORTER.find(v => v.k === tk.hamtar) : undefined;
// turens mål (steg 13.10.7; granskaren efter 16.3): det den som samlar gick ut efter, och det enda hen tar med sig. Hö och grenar
// (turMal i eld.ts), en vild ört som ett projekt eller förrådet hämtar (hamtar, VILDA_ORTER) eller de vilda grödornas frön
// (task.fron, raden fron i val.ts). Bär och rötter plockas inte, och rundan går dit målet växer (narmastMal, malStalle)
export function rundMal(tk: Pick<Task, 'act' | 'hamtar' | 'fron' | 'tandmat'>): readonly string[] | undefined {
  const t = turMal(tk as Task);
  if (t) return t;
  if (tk.act !== 'samla') return undefined;
  const v = malOrt(tk);
  if (v) return [v.k];
  return tk.fron ? vildaFro() : undefined;
}
// finns målet på rutan för den som gått ut efter en vild ört (en sak att plocka) eller vilda frön (växer de rikt nog, vildaFronVaxer)?
export function malHar(s: State, tk: Pick<Task, 'hamtar' | 'fron' | 'items'>): ((x: number, y: number) => boolean) | undefined {
  if (tk.fron) return (x, y) => vildaFronVaxer(s, x, y, tk.items);
  const v = VILDA_ORTER.find(o => o.k === tk.hamtar);
  return v && ((x, y) => ortPaRutan(s, v, x, y) > 0);
}
// platsen där turen börjar (val.ts): närmast där målet finns, inom r rutor (för hö och grenar tandStalle i eld.ts, och för
// tändmaterialet det av det som fattas, som på rundan)
export function malStalle(s: State, p: Person, tk: Pick<Task, 'act' | 'hamtar' | 'fron' | 'tandmat'>, r = 12): { x: number; y: number } | undefined {
  const t = turMal(tk as Task);
  if (t) return tandStalle(s, p, tandFattas(s, {}, t), r);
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
