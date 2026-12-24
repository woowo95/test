import { type Vader, vaderNu } from '../sim';
import { s } from './lage';
import { sinHash3 } from './pixel';
import { morkerPa } from './natt';

// regnet och snön i bilden (steg 2.11.4 och 16.3.393): var varje droppe och flinga är just nu och hur mörk den är, och hur mycket
// mörkare vädret gör skymningen och natten. ui/vaderbild.ts ritar dem. Här finns inget PIXI, så att testerna kan fråga samma tal
export const NEDERBORD = {
  molnMork: 0.5, // så mycket mörkare blir det (steg i paletten, ett steg = skymningen) när himlen är helt mulen ...
  nbMork: 0.3, // ... och så mycket mörkare i det kraftigaste regnet
  dimmaMork: 0.5, // dimman (steg 3.7.11) tonar ner bilden så många steg när den är som tätast; den ritas inte som ett raster över skärmen
  droppar: 420, // regndroppar på en skärm på 1280 × 800 punkter i det kraftigaste regnet ...
  flingor: 320, // ... och snöflingor i det tätaste snöfallet
  minst: 0.3, // även det lättaste regnet har så här stor del av dropparna, så att det syns
  regnFart: 0.9, snoFart: 0.06, // hur fort de faller, punkter per millisekund
  punkt: 3, // en punkt i regnet och snön är så här många skärmpunkter, som bildstilens pixlar
  vindSnett: 0.6, // så snett faller regnet i den hårdaste blåsten (sidled per fall), åt det håll vinden blåser (steg 6.4.6) ...
  vindNer: 0.4, // ... och så mycket fortare (eller långsammare) det faller nedåt på skärmen när vinden blåser mot söder (eller norr)
};
// hur mycket mörkare molnen, regnet och dimman gör bilden, i steg i paletten (ui/terrang.ts lägger det till nattens mörker)
export function vaderMork(t: number) { const v = vaderNu(s, t); return v.moln * NEDERBORD.molnMork + v.nb * NEDERBORD.nbMork + v.dimma * NEDERBORD.dimmaMork; }

// hur snett regnet faller i den vind som blåser nu, sidled per fall
export const snettNu = (v: Vader) => Math.cos(v.rikt) * v.vind * NEDERBORD.vindSnett;
// en fast slumpsiffra 0–1 för droppe i (samma droppe på samma ställe varje bildruta)
const fast = (i: number, salt: number) => sinHash3(i, salt);
// dropparna eller flingorna just nu (ms = datorns tid), på en skärm w × h punkter: platsen i skärmens punkter, och steget mörker som
// kartan har där den faller (steg 16.3.393). kartan: var kartan ligger på skärmen och hur stor en av dess punkter är
export function fallNu(v: Vader, ms: number, w: number, h: number, kartan: { x: number; y: number; skala: number }) {
  const N = NEDERBORD, ut: { x: number; y: number; steg: number }[] = [];
  if (v.nb <= 0.01) return ut;
  // de faller med vinden (steg 6.4.6): sidled efter vindens riktning, och fortare när den blåser nedåt på skärmen
  const snett = snettNu(v), ner = Math.max(0.5, 1 + Math.sin(v.rikt) * v.vind * N.vindNer);
  const n = Math.round((N.minst + (1 - N.minst) * v.nb) * (v.sno ? N.flingor : N.droppar) * w * h / (1280 * 800));
  for (let i = 0; i < n; i++) {
    const fart = v.sno ? N.snoFart * (0.6 + fast(i, 2) * 0.8) : N.regnFart * (0.8 + fast(i, 2) * 0.4);
    const fy = (fast(i, 1) * h + ms * ner * fart) % h, vaj = v.sno ? Math.sin(ms / 900 + i) * 6 : 0; // flingan vajar
    const fx = ((fast(i, 3) * w + vaj + fy * snett) % w + w) % w;
    const x = Math.round(fx / N.punkt) * N.punkt, y = Math.round(fy / N.punkt) * N.punkt;
    ut.push({ x, y, steg: morkerPa((x - kartan.x) / kartan.skala, (y - kartan.y) / kartan.skala) });
  }
  return ut;
}
