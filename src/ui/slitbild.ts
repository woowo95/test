// Ytor som används blir smutsigare (steg 5.1.7.3, "Bildstil" under Gränssnitt i designdokumentet): golven i husen och
// stationerna (bänkarna, borden, bäddarna) får fler mörka korn ju längre de varit i bruk, i tre steg. Smutsen är korn och inte
// fläckar (riktlinjen i Bildstil: smuts 1, inga mörka prickar): två punkter bredvid varandra ett steg mörkare i samma ramp.
// Stigarnas smuts räknas i mark.ts (mitten av stigen, där man går mest). Bara utseende: simuleringen läser inget härifrån.
//
// Ur den långa kodkartan (steg 16.1.47):
// Ytor som används blir smutsigare (steg 5.1.7.3): `smutsGrad` (0–3 efter hur länge huset eller stationen varit
// färdigt), `smutsigFarg` (golven i husbild.ts) och `smutsIkon` (en smutsigare variant av stationens bild, i
// foremal.ts).
import { DAY } from '../sim';
import { FARGER, farg, tonSteg } from '../palett';
import { platsHash as hash } from './pixel';
import { PAL, PIX, hasIcon } from '../ikoner';

export const SLIT = {
  dygn: 8, // ett steg smutsigare för vart åttonde dygn (år i spelet) i bruk ...
  steg: 3, // ... högst så här många steg
  korn: 0.045, // så stor del av ytan blir ett korn per steg
};
// hur smutsigt (0 till SLIT.steg) det som blev färdigt vid klar är nu; utan tid (en äldre sparfil) ett steg
export const smutsGrad = (now: number, klar: number | undefined) => klar === undefined ? 1 : Math.max(0, Math.min(SLIT.steg, Math.floor((now - klar) / DAY / SLIT.dygn)));

const INDEX = new Map(FARGER.map((h, i) => [h, i]));
// färgen i punkten (x, y) med smuts av graden g (och lite mer med extra, 0–1): ett korn är två punkter i rad, ett steg mörkare
export function smutsigFarg(hex: string, x: number, y: number, g: number, s = 0, extra = 0) {
  if (g <= 0) return hex;
  const i = INDEX.get(hex.toLowerCase());
  if (i === undefined || hash(x >> 1, y, 931 + s) >= SLIT.korn * (g + extra)) return hex;
  return FARGER[tonSteg(i, -1)];
}
// ett steg mörkare trä: rampens mörkaste ton går vidare till jordens, så att ingen punkt blir ljusare (steg 16.3.638), och
// årsringarna i stockändarna syns kvar. Jordens egen mörkaste ton är mörkast
const JORD = INDEX.get(farg('jord', 0).toLowerCase())!;
const morkare = (i: number) => FARGER[(i & 3) > 0 ? i - 1 : i === JORD ? i : JORD + 2]!;
// det tjärade träet (steg 13.5.1) är ett steg mörkare i sin ramp så länge skyddet håller
export function tjaradFarg(hex: string) { const i = INDEX.get(hex.toLowerCase()); return i === undefined ? hex : morkare(i); }
// husen åldras (steg 16.3.22, Byggsystemet: Väggarna): timret mörknar i tre steg, efter ALDER.dygn dygn. Först mörknar det
// ljusaste på stocken, sedan också sidorna och sist skuggorna: tonen i rampen avgör, aldrig platsen, så att stocken mörknar lika
// i hela sin längd (steg 16.3.638)
export const ALDER = { dygn: [7, 21, 56] };
export const alderSteg = (now: number, t: number | undefined) => t === undefined ? 0 : ALDER.dygn.filter(d => now - t >= d * DAY).length;
export function aldradFarg(hex: string, steg: number) {
  const i = INDEX.get(hex.toLowerCase());
  return i === undefined || (i & 3) + steg < (steg < ALDER.dygn.length ? ALDER.dygn.length + 1 : 0) ? hex : morkare(i);
}
// stationens bild med smuts av graden g, som en egen bild (PIX och PAL), gjord en gång
const TECKEN = Array.from({ length: 32 }, (_, i) => String.fromCharCode(0xc0 + i)).join(''); // tecken som inga bilder använder
export function smutsIkon(k: string, g: number) {
  if (g <= 0 || !hasIcon(k)) return k;
  const id = `${k}_smuts${g}`;
  if (PIX[id]) return id;
  const pal = PAL[k] ?? {}, ny: Record<string, string> = {};
  PIX[id] = PIX[k]!.map((rad, y) => [...rad].map((ch, x) => {
    const f = pal[ch];
    if (ch === '.' || !f || !INDEX.has(f.toLowerCase())) { if (f) ny[ch] = f; return ch; }
    const c = TECKEN[INDEX.get(smutsigFarg(f, x, y, g).toLowerCase())!]!;
    ny[c] = FARGER[TECKEN.indexOf(c)]!;
    return c;
  }).join(''));
  PAL[id] = ny;
  return id;
}
// bilden k ett par steg mörkare i varje färgs ramp (steg 12.1.223): den halvbyggda stationsdelen, så att varje punkt är en
// färg ur paletten (en halvgenomskinlig ruta över bilden blandar färgerna). Gjord en gång
export function morkIkon(k: string, steg = 2) {
  if (!hasIcon(k)) return k;
  const id = `${k}_mork${steg}`;
  if (PIX[id]) return id;
  const pal = PAL[k] ?? {}, ny: Record<string, string> = {};
  for (const ch in pal) { const i = INDEX.get(pal[ch]!.toLowerCase()); ny[ch] = i === undefined ? pal[ch]! : FARGER[i - (i & 3) + Math.max(0, (i & 3) - steg)]!; } // mörkare i rampen, aldrig ljusare
  PIX[id] = PIX[k]!; PAL[id] = ny;
  return id;
}
