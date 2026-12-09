// marken med fälten som spelet ritar den (steg 16.3.28, ui/mark.ts) till kortet f16_faltmark i bildstilen (fas16.js):
// gräs, en stig och fält i sina tre steg (oröjt, röjt och grävt), och ett fält där grävd och röjd jord möts, i spelets storlek.
// npx tsx bildstil/faltmark.ts, sedan node bildstil/bygg.cjs. Skriver faltmark.json: w, h och rader med ett tecken per
// punkt, där tecknet är palettens nummer (0–9, a–v), och ramperna i den ordning numren räknas
import { writeFileSync } from 'fs';
import { PALETT } from '../src/palett';
import { T } from '../src/sim';
import { BIT, FALT_GRAVD, FALT_ORJD, FALT_ROJD, rakna, stallMark } from '../src/ui/mark';

const g = globalThis as { document?: unknown };
g.document ??= { createElement: () => ({ getContext: () => ({ createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} }) }) };
const W = 16, H = 9, n = W * H, BP = BIT * 16;
const tiles = new Uint8Array(n).fill(T.Gras), cover = new Float32Array(n).fill(1), trees = new Float32Array(n), falt = new Uint8Array(n);
const satt = (x0: number, y0: number, x1: number, y1: number, v: number) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) falt[y * W + x] = v; };
satt(1, 1, 3, 3, FALT_ORJD); // oröjt
satt(5, 1, 7, 3, FALT_ROJD); // röjt
satt(9, 1, 11, 3, FALT_GRAVD); // grävt
satt(1, 5, 3, 7, FALT_GRAVD); satt(4, 5, 5, 7, FALT_ROJD); satt(6, 5, 6, 7, FALT_ORJD); // ett fält där stegen möts
for (let x = 0; x < W; x++) cover[4 * W + x] = 0.05; // stigen
for (let y = 5; y < H; y++) cover[y * W + 9] = 0.05; // och upp till huset
stallMark({ W, H, tiles, cover, trees, vatten: T.Vatten, sand: T.Sand, sten: T.Sten, lera: T.Lera, jord: t => t === T.Gras, falt }, { ny: 2, gammal: 2, frac: 1 }, 0, 0, 'kort', undefined);
const PW = W * 16, PH = H * 16, ut: number[] = new Array(PW * PH).fill(0), px = new Int8Array(BP * BP);
for (let by = 0; by * BIT < H; by++) for (let bx = 0; bx * BIT < W; bx++) {
  rakna(bx * BP, by * BP, px);
  for (let y = 0; y < BP; y++) for (let x = 0; x < BP; x++) { const X = bx * BP + x, Y = by * BP + y; if (X < PW && Y < PH) ut[Y * PW + X] = px[y * BP + x]; }
}
const TECKEN = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGH';
const rader: string[] = [];
for (let y = 0; y < PH; y++) { let r = ''; for (let x = 0; x < PW; x++) r += TECKEN[ut[y * PW + x]]; rader.push(r); }
writeFileSync(new URL('./faltmark.json', import.meta.url), JSON.stringify({ w: PW, h: PH, ramper: PALETT.map(r => r.id), tecken: TECKEN, rader }));
