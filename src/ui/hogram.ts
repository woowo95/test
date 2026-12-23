// Högens ram (steg 16.1.167, Sorteringen i förrådet: Högarna): var bilderna i en hög på marken, i ett lager eller på en hylla
// ritas i sin ruta. Ren, utan bildmotorn, så att testerna kan pröva den. En hög ritas aldrig ut över grannrutorna: alla
// bilder ryms inom rutan och högst OVER punkter ovanför den. Ryms inte så många bilder som stacken är full för, ritas färre,
// och ryms ingen ritas en ensam bild mitt i rutan. foremal.ts ritar efter ramen
import { KARTBILDER } from '../kartbilder';

export const RUTA = 16, OVER = 3; // punkter per ruta (TS i scen.ts) och hur högt över rutan en hög får nå
// bilden som ritas och var varje kopia ligger (övre vänstra hörnet, från rutans hörn), den bakersta först, och rutan runt dem
// vriden: bilden ligger vriden ett kvarts varv (kb_<bild>_v)
export interface HogRam { bild: string; vriden?: true; pos: [number, number][]; x: number; y: number; w: number; h: number }
function ram(bild: string, pos: [number, number][]): HogRam {
  const b = KARTBILDER[bild]!, x = Math.min(...pos.map(q => q[0])), y = Math.min(...pos.map(q => q[1]));
  return { bild, pos: pos.slice().sort((a, c) => a[1] - c[1]), x, y, w: Math.max(...pos.map(q => q[0])) + b.w - x, h: Math.max(...pos.map(q => q[1])) + b.h - y };
}
export const ryms = (r: HogRam) => r.x >= 0 && r.y >= -OVER && r.x + r.w <= RUTA && r.y + r.h <= RUTA;
// den täta högen (steg 9.2.40, Björns val i steg 9.9.1): en, tre i en triangel eller sex i en pyramid
function tat(bild: string, n: 1 | 3 | 6): HogRam {
  const { w, h } = KARTBILDER[bild]!;
  const p = (n === 1 ? [[0, 0]] : n === 3 ? [[0, 0], [w * 0.6, 0], [w * 0.3, -h * 0.5]] : [[0, 0], [w * 0.6, 0], [w * 1.2, 0], [w * 0.3, -h * 0.5], [w * 0.9, -h * 0.5], [w * 0.6, -h]]).map(([dx, dy]) => [Math.round(dx), Math.round(dy)] as [number, number]);
  const bred = Math.max(...p.map(q => q[0])) + w, hog = h - Math.min(...p.map(q => q[1]));
  const bx = (RUTA - bred) >> 1, by = ((RUTA - OVER - hog) >> 1) - Math.min(...p.map(q => q[1]));
  return ram(bild, p.map(([dx, dy]) => [bx + dx, by + dy]));
}
// den glesa högen: en till fyra bilder, lite förskjutna
function gles(bild: string, n: number): HogRam {
  const b = KARTBILDER[bild]!, hw = b.w >> 1, hh = b.h >> 1;
  const forsk = [[0, 0], [Math.max(2, hw), -1], [-1, Math.max(2, hh)], [Math.max(2, hw) - 1, Math.max(2, hh) + 1]];
  const bx = (RUTA - b.w - (n > 1 ? hw : 0)) >> 1, by = (RUTA - OVER - b.h - (n > 2 ? hh : 0)) >> 1;
  return ram(bild, forsk.slice(0, n).map(([dx, dy]) => [bx + dx, by + dy]));
}
// en ensam bild som är bredare än rutan men ryms vriden ett kvarts varv (vrid i kartbilder.ts, steg 16.3.411)
function vriden(bild: string): HogRam {
  const b = KARTBILDER[bild]!, x = (RUTA - b.h) >> 1, y = (RUTA - b.w) >> 1;
  return { bild, vriden: true, pos: [[x, y]], x, y, w: b.h, h: b.w };
}
// saker med flera bilder som variationer (steg 6.6.1: styckdelen som lår och som hög; steg 16.3.411: leksaken som träfigur och
// halmdocka): högen tar en efter rutan
export const VARIANTER: Record<string, string[]> = { vargdel: ['vargdel', 'vargdel2'], bjorndel: ['bjorndel', 'bjorndel2'], leksak: ['trafigur', 'halmdocka'] };
export const hogBild = (k: string, x: number, y: number) => { const v = VARIANTER[k]; return v ? v[(x * 31 + y * 17) % v.length]! : k; };
const mitt = (bild: string): HogRam => { const b = KARTBILDER[bild]!; return ram(bild, [[(RUTA - b.w) >> 1, (RUTA - b.h) >> 1]]); };
// högen av saken k (bilden bild, en variant av k) när stacken är f full (0 till 1). ensam: en sak som ligger en och en.
// Har saken en egen bild för några eller många, och ryms den, ritas den en gång
export function hogRam(k: string, f: number, ensam = false, bild = k): HogRam | undefined {
  if (!KARTBILDER[bild]) return undefined;
  if (KARTBILDER[bild]!.vrid) return vriden(bild);
  const mangd = ensam ? '' : f > 2 / 3 ? '_manga' : f > 1 / 3 ? '_nagra' : '';
  if (mangd && KARTBILDER[k + mangd]) { const r = gles(k + mangd, 1); if (ryms(r)) return r; }
  if (!ensam) { const r = tat(bild, f > 2 / 3 ? 6 : f > 1 / 3 ? 3 : 1); if (ryms(r)) return r; }
  for (let n = ensam ? 1 : Math.min(4, Math.max(1, Math.ceil(f * 4))); n >= 1; n--) { const r = gles(bild, n); if (ryms(r)) return r; }
  return mitt(bild);
}
