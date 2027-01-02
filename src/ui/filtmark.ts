// Marken runt filtarna (steg 16.3.546): var det som är större än en filt får ligga (bredvid i ui/sakbild.ts). Ingen bildmotor, så att
// scenariot helskala prövar samma mark som spelet
import { FILT_MOT, FOREST, HANDEL, bakomFilt, eldXY, eldarOf, faltAt, filtFri, groundOf, handlarDjur, karavanLagret, roofed, upptagna, W, type Filt, type State } from '../sim';
import { type Mark, type Yta, filtYta } from './sakbild';

const TS = 16; // världens punkter per ruta (TS i ui/scen.ts, som har bildmotorn)
// handlarens filt och bybornas har var sin bild (steg 4.5.2), med hörnet här i världens punkter
export const filtBild = (f: Filt) => f.handlare ? 'filt' : 'filt_by';
export const filtHorn = (f: Filt) => ({ x: f.x * TS - TS, y: f.y * TS - TS });
export const synligaFiltar = (s: State, nu: number) => (s.filtar ?? []).filter(f => f.handlare || f.slut > nu);
// en ruta där inget står eller ligger som bilden skulle täcka: ingen vägg, dörr, station, hög, åker eller eld
const ledigRuta = (s: State, ligger: () => Set<number>) => (x: number, y: number) =>
  filtFri(s, x, y) && !roofed(s, x, y) && !faltAt(s, x, y) && !ligger().has(y * W + x);
// ytan runt en plats i rutor: så många punkter åt sidorna, uppåt och nedåt
const runt = (p: { x: number; y: number }, sida: number, upp: number, ner: number): Yta => ({ x: p.x * TS - sida, y: p.y * TS - upp, w: sida * 2, h: upp + ner });
const FIGUR = [8, 16, 8] as const, DJUR = [16, 18, 8] as const, TALT = [8, 8, 5] as const; // så stora är bilderna runt sin plats
// Platserna där de som byter, kön, packdjuret, facklan och karavanens läger hör hemma är tagna också innan någon kommit dit, så att
// sakerna ligger stilla medan folk går
export function markenKring(s: State, nu: number): Mark {
  let satt: Set<number> | undefined;
  const ligger = () => {
    if (!satt) { satt = upptagna(s); for (const o of [...eldarOf(s).map(f => eldXY(s, f)), ...s.uppsatta ?? []]) satt.add(Math.floor(o.y) * W + Math.floor(o.x)); }
    return satt;
  };
  const tagna: Yta[] = [], h = s.handlare;
  for (const f of synligaFiltar(s, nu)) {
    const Y = filtYta(filtBild(f)), o = filtHorn(f);
    tagna.push({ x: o.x + Y.x, y: o.y + Y.y, w: Y.w, h: Y.h }, runt(bakomFilt(s, f), ...FIGUR));
    if (h && f.handlare === h.id) { // kunden mitt emot, och kön bakom hen
      const kund = { x: f.x, y: f.y + FILT_MOT }, q = runt(kund, ...FIGUR);
      tagna.push({ ...q, h: q.h + (1 + (h.ko?.length ?? 0) * HANDEL.koAvstand) * TS });
    }
  }
  if (h) {
    const djur = handlarDjur(s, h, nu), lager = karavanLagret(h);
    if (djur) tagna.push(runt(djur, ...DJUR));
    if (h.fackla) tagna.push({ x: h.fackla.x * TS, y: (h.fackla.y - 1) * TS, w: TS, h: TS * 2 });
    for (const t of lager?.talt ?? []) tagna.push(runt(t, ...TALT));
    for (const v of lager?.vagnar ?? []) tagna.push(runt(v, ...DJUR), runt({ x: v.x + 0.9, y: v.y }, ...DJUR)); // vagnen och djuret framför
  }
  const ledig = ledigRuta(s, ligger), { trees } = groundOf(s);
  return { fri: (x, y) => !ledig(x, y) ? 0 : trees[y * W + x]! < FOREST ? 2 : 1, tagna };
}
