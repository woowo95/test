// Dit någon kan gå (steg 16.3.530). Den som ska stå någonstans vid ett larm får en plats som går att nå: `kanGaTill` svarar om det finns en
// väg, efter samma regler som vägsökningen (`nasbara` i vag.ts, också över sjöns is när den ligger), och `nabarNara` ger platsen närmast
// en punkt som går att nå. Frågas av raden mot rövarna (rovare.ts), de som väntar eller gömmer sig (varg.ts), vakten och vapnen som
// hämtas (vakt.ts), platsen vid elden (val.ts) och turen efter hö och grenar (tandStalle i eld.ts, narmastTand i steg.ts, steg 16.3.498)
import { H, W, inMap, type State } from './typer';
import { nasbara, stoppar } from './vag';
import { groundOf, tileOf } from './mark';
import { blocked, freeNear, gridOf } from './byggnad';
import { eldPlats } from './karta';
import { stationRutor } from './stationer';
import { isKost } from './is';

type Punkt = { x: number; y: number };
// kartan delas av alla som står på samma sammanhängande mark, och gäller tills vattnet, isen, väggarna eller möblerna ändras. Den
// räknas först när någon frågar. Det mesta som byggs (en sten i en vägg, ett golv) stänger och öppnar ingen ruta: då gäller kartan ännu
const kartor = new WeakMap<State, { tiles: Uint8Array; k: string; stop: Uint8Array; delar: Uint8Array[] }>();
const lika = (a: ArrayLike<number>, b: ArrayLike<number>) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
// kopian av byn har samma väggar, mark och vatten (den tänkta byn i teknikvarde.ts, steg 16.3.552): kartan räknas inte om
export function delaKartor(s: State, kopia: State) { const c = kartor.get(s); if (c) kartor.set(kopia, { ...c, delar: [...c.delar] }); }
export function nasFran(s: State, fran: Punkt) {
  gridOf(s); const r = stationRutor(s), g = groundOf(s), is = isKost(s), k = `${s.byggV ?? 0},${r.n},${is !== undefined}`, i = tileOf(fran.x, fran.y); // väggarna och möblerna i marken är de som gäller nu
  let c = kartor.get(s);
  if (!c || c.tiles !== g.tiles || c.k !== k) { const stop = stoppar(g, is); kartor.set(s, c = { tiles: g.tiles, k, stop, delar: c && lika(c.stop, stop) ? c.delar : [] }); }
  const har = c.delar.find(d => d[i] === 1);
  if (har) return har;
  const ny = nasbara(g, fran.x, fran.y, is, c.stop);
  if (!blocked(s, fran.x, fran.y) && !g.hinder?.[i]) c.delar.push(ny); // den som står i ett hinder (en vägg, vattnet, en hylla) kan nå mer än de bredvid: kartan är bara hens
  return ny;
}
// ... från en sak man står vid (elden): från den första fria rutan bredvid, eftersom kartan därifrån delas med de andra
export function nasVid(s: State, x: number, y: number) {
  gridOf(s); stationRutor(s); const g = groundOf(s), fri = (x: number, y: number) => inMap(x, y) && !blocked(s, x, y) && !g.hinder?.[tileOf(x, y)];
  for (const [dx, dy] of [[0, 0], [0, 1], [-1, 0], [1, 0], [0, -1], [-1, 1], [1, 1], [-1, -1], [1, -1]] as const) if (fri(x + dx, y + dy)) return nasFran(s, { x: x + dx + 0.5, y: y + dy + 0.5 });
  return nasFran(s, { x: x + 0.5, y: y + 0.5 });
}
// samma fråga för den som frågar om många rutor på en gång från samma plats: kartan hämtas en gång, när den första rutan frågas
export function garTill(s: State, fran: Punkt) { let n: Uint8Array | undefined; return (x: number, y: number) => (n ??= nasFran(s, fran))[tileOf(x, y)]! > 0; }
// kan den som står på fran gå till (x, y)?
export const kanGaTill = (s: State, fran: Punkt, x: number, y: number) => nasFran(s, fran)[tileOf(x, y)]! > 0;
// kan p gå till sitt arbete där? Den som själv är avskuren från elden går rakt över, som i gången (walk i steg.ts)
export function garTillArbete(s: State, p: Punkt, at: Punkt) { const e = eldPlats(s); return kanGaTill(s, p, at.x, at.y) || !kanGaTill(s, p, e.x, e.y); }
// den lediga platsen vid (x, y), som freeNear, när den går att nå från fran; annars den närmaste som går att nå, var den än ligger, och
// helst en som duger
export function nabarNara(s: State, fran: Punkt, x: number, y: number, duger?: (x: number, y: number) => boolean): Punkt {
  const vid = freeNear(s, x, y);
  if (kanGaTill(s, fran, vid.x, vid.y)) return vid;
  const nas = nasFran(s, fran);
  let bast: Punkt | undefined, bd = Infinity, helst: Punkt | undefined, hd = Infinity;
  for (let i = 0; i < W * H; i++) {
    if (nas[i] !== 1) continue;
    const at = { x: i % W + 0.5, y: Math.floor(i / W) + 0.5 }, d = Math.hypot(at.x - x, at.y - y);
    if (d < bd) { bd = d; bast = at; }
    if (duger && d < hd && duger(at.x, at.y)) { hd = d; helst = at; }
  }
  return helst ?? bast ?? vid;
}
