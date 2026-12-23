// Högens ram (steg 16.1.167 och 16.3.438, Sorteringen i förrådet: Högarna): var bilderna i en hög på marken, i ett lager eller på
// en hylla ritas, och i vilken ordning högen ritas mot folket och det som står bredvid. Ren, utan bildmotorn, så att testerna kan
// pröva den. En hög tar en ruta och står med foten i den: mitt på rutan i sidled och nederkanten inom den. En bild ritas alltid
// i sin fulla storlek och får sticka ut ur rutan, som ett träd. En hög av flera bilder får bli högre än rutan men inte bredare:
// ryms inte så många bilder i bredd som stacken är full för ritas färre. foremal.ts ritar efter ramen
import { KARTBILDER } from '../kartbilder';

export const RUTA = 16, OVER = 3; // punkter per ruta (TS i scen.ts) och så högt över rutan en hög når innan den ställs på rutans nederkant
// bilden som ritas och var varje kopia ligger (övre vänstra hörnet, från rutans hörn), den bakersta först, och rutan runt dem
export interface HogRam { bild: string; pos: [number, number][]; x: number; y: number; w: number; h: number }
// en hög högre än rutan och OVER ställs med nederkanten på rutans nederkant och når uppåt över rutan bakom
function ram(bild: string, pos: [number, number][]): HogRam {
  const b = KARTBILDER[bild]!, x = Math.min(...pos.map(q => q[0])), botten = Math.max(...pos.map(q => q[1])) + b.h, upp = Math.max(0, botten - RUTA), y = Math.min(...pos.map(q => q[1])) - upp;
  return { bild, pos: pos.map(([px, py]) => [px, py - upp] as [number, number]).sort((a, c) => a[1] - c[1]), x, y, w: Math.max(...pos.map(q => q[0])) + b.w - x, h: botten - upp - y };
}
// en ensam bild får vara hur bred som helst, flera bilder håller sig inom rutans bredd
const bredd = (r: HogRam) => r.pos.length === 1 || (r.x >= 0 && r.x + r.w <= RUTA);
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
// saker med flera bilder som variationer (steg 6.6.1: styckdelen som lår och som hög; steg 16.3.411: leksaken som träfigur och
// halmdocka): högen tar en efter rutan
export const VARIANTER: Record<string, string[]> = { vargdel: ['vargdel', 'vargdel2'], bjorndel: ['bjorndel', 'bjorndel2'], leksak: ['trafigur', 'halmdocka'] };
export const hogBild = (k: string, x: number, y: number) => { const v = VARIANTER[k]; return v ? v[(x * 31 + y * 17) % v.length]! : k; };
// högen av saken k (bilden bild, en variant av k) när stacken är f full (0 till 1). ensam: en sak som ligger en och en.
// Har saken en egen bild för några eller många ritas den en gång
export function hogRam(k: string, f: number, ensam = false, bild = k): HogRam | undefined {
  if (!KARTBILDER[bild]) return undefined;
  const mangd = ensam ? '' : f > 2 / 3 ? '_manga' : f > 1 / 3 ? '_nagra' : '';
  if (mangd && KARTBILDER[k + mangd]) return gles(k + mangd, 1);
  if (!ensam) { const r = tat(bild, f > 2 / 3 ? 6 : f > 1 / 3 ? 3 : 1); if (bredd(r)) return r; }
  for (let n = ensam ? 1 : Math.min(4, Math.max(1, Math.ceil(f * 4))); n > 1; n--) { const r = gles(bild, n); if (bredd(r)) return r; }
  return gles(bild, 1);
}

// ---------- ordningen (steg 16.3.438) ----------
// Högen står i samma lager som folket, djuren och träden (figurLayer) och ritas efter foten (zIndex). Den som står i högens ruta
// eller söder om den ritas framför, den som står norr om den bakom
export const personFot = (y: number, r: number) => y * RUTA + r * 0.9; // y i rutor (rutans mitt är + 0,5), r: halva kroppen i punkter (5 för en vuxen)
export const hogFot = (y: number) => y * RUTA + 4; // framför den som står norr om rutan y, bakom den som står i den
// Allt som ritas på samma fot får sin plats som en del av ett steg: del(n) växer med n men når aldrig 1, så att ordningen håller hur många
// bilder kartan än har. Bilderna på en rad i pileLayer delar en punkt (radZ), högarna på en rad ligger från väster till öster med
// HOG_STEG per ruta (en hel rad ryms framför den som står i rutan), och i en hög ligger bilderna underst, sedan det som ritas av kod
// (vätskan, växten, glansen, framstegscirkeln) och överst märkena (skicket, skylten, markeringen)
const del = (n: number) => n / (n + 1);
export const radZ = (fot: number, n: number) => fot + del(n); // den n:te bilden på en rad
export const HOG_STEG = 1e-3;
const SKIKT = { bild: 0, kod: 1, marke: 2 } as const, SKIKTEN = Object.keys(SKIKT).length;
export class HogOrdning {
  private antal = new Map<string, number>(); // ritat i bildrutan, per ruta
  start() { this.antal.clear(); }
  // platsen för nästa sak på högen i rutan (x, y)
  ta(x: number, y: number, skikt: keyof typeof SKIKT) {
    const k = `${x},${y}`, n = (this.antal.get(k) ?? 0) + 1;
    this.antal.set(k, n);
    return hogFot(y) + (x + (SKIKT[skikt] + del(n)) / SKIKTEN) * HOG_STEG;
  }
}
// Möblerna, stationerna, dörrarna och de uppsatta facklorna ligger i pileLayer under folket, efter sin nedersta rad. framfor = bilderna där och
// raden de står på (rad: nederkanten i rutor). Den del av högen på rutan y som en sådan bild på samma rad eller längre söderut
// når upp över ligger bakom den: allt under svarets y-värde (världens punkter); Infinity när inget står framför
export interface Framfor { x: number; y: number; w: number; h: number; rad: number }
export function skymdFran(r: { x: number; y: number; w: number; h: number }, y: number, framfor: Iterable<Framfor>) {
  let fran = Infinity;
  for (const q of framfor) if (q.rad >= y + 1 && q.x < r.x + r.w && q.x + q.w > r.x && q.y < r.y + r.h && q.y + q.h > r.y) fran = Math.min(fran, q.y);
  return fran;
}
