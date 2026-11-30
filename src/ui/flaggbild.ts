// ---------- byns flagga som bild (steg 15.5.11, Striden i detalj: Byns flagga) ----------
// Flaggan ritas med 16 punkter per ruta, i paletten: en stång till vänster och duken ur formen, kanten, fältet och motivet
// (FLAGGDELAR i sim/flagga.ts). Allt här är platshållare tills Björn valt formerna och motiven i bildstilen. Bilden går att
// räkna utan webbläsaren (rader och palett), så att scenarierna kan pröva den.
import { FARGER, type Flagga } from '../sim';
import { farg } from '../palett';
import { rgb255 } from './pixel';

export const FK = 16; // punkter per ruta
// motiven (platshållare), 7 × 7 punkter, m = motivets färg
export const FLAGGMOTIV: Record<string, string[]> = {
  korp: ['..mm...', '.mmmm..', 'mmmmmmm', '..mmmm.', '..mmm..', '..m.m..', '.m...m.'],
  varg: ['m....m.', 'mm..mm.', 'mmmmmm.', '.mmmmmm', '..mmm.m', '.mm.mm.', '.m...m.'],
  bjorn: ['.m...m.', 'mmmmmmm', 'mmmmmmm', '.mmmmm.', '.mmmmm.', '.mm.mm.', '.m...m.'],
  orm: ['....mm.', '...m..m', '...m...', '..m....', '.m.....', 'm.mmm..', '.m...mm'],
  orn: ['m..m..m', 'mm.m.mm', '.mmmmm.', '..mmm..', '..mmm..', '...m...', '..m.m..'],
  hjort: ['m.m.m.m', '.mm.mm.', '..m.m..', '..mmm..', '..mmm..', '.mm.mm.', '.m...m.'],
  skepp: ['...m...', '...mm..', '...mmm.', '...m...', 'mmmmmmm', '.mmmmm.', '..mmm..'],
  yxa: ['.mmm...', 'mmmmm..', 'mmmmmm.', '.mm.m..', '....m..', '....m..', '....m..'],
  sol: ['m..m..m', '.m.m.m.', '..mmm..', 'mmmmmmm', '..mmm..', '.m.m.m.', 'm..m..m'],
  trad: ['..mmm..', '.mmmmm.', 'mmmmmmm', '.mmmmm.', '...m...', '...m...', '..mmm..'],
  runa: ['.m.....', '.mm....', '.m.m...', '.m..m..', '.m.....', '.m.....', '.m.....'],
};
// duken: punkten (dx, dy) från stångens topp, dx 0–12 och dy 0–11
const FORM: Record<string, (dx: number, dy: number) => boolean> = {
  trekant: (dx, dy) => dy <= 10 && dx <= 12 * (1 - dy / 11),
  kvarts: (dx, dy) => dy <= 11 && dx <= 12 && dx * dx + dy * dy <= 12.5 * 12.5,
  vimpel: (dx, dy) => Math.abs(dy - 2) <= 2.5 * (1 - dx / 13.5),
};
const X0 = 3, Y0 = 1; // dukens övre vänstra hörn, stången står i x 1–2
// fältet: 1 = den första färgen, 2 = den andra
const FALT: Record<string, (dx: number, dy: number, my: number) => 1 | 2> = {
  en: () => 1,
  langs: (_dx, dy, my) => dy <= my ? 1 : 2,
  tvars: dx => dx <= 5 ? 1 : 2,
  snett: (dx, dy) => dx + dy <= 8 ? 1 : 2,
};
const ljus = (f?: string) => !f || f === 'gult' || f === 'rott' || f === 'gront';
// paletten för flaggan: färgerna ur rampen, ofärgad ylle i ben
export function flaggPal(f: Flagga): Record<string, string> {
  const ramp = (x?: string) => x ? (FARGER as Record<string, { ramp: string }>)[x].ramp : 'ben';
  return {
    k: farg('kol', 0), p: farg('jord', 1), P: farg('jord', 3),
    '1': farg(ramp(f.f1) , f.f1 ? 2 : 3), '2': farg(ramp(f.f2) , f.f2 ? 2 : 1),
    m: ljus(f.f1) ? farg('kol', 1) : farg('ben', 3),
    f: farg(ramp(f.f2 ?? f.f1) , 1),
  };
}
// flaggan som 16 rader om 16 tecken (punkt = genomskinligt)
export function flaggRader(f: Flagga): string[] {
  const g = Array.from({ length: FK }, () => Array<string>(FK).fill('.'));
  const inne = FORM[f.form] ?? FORM.trekant;
  const ar = (x: number, y: number) => x >= X0 && y >= Y0 && x < FK && y < FK && inne(x - X0, y - Y0);
  // kanten: punkterna på dukens yttre kant (till höger eller nedanför finns ingen duk)
  const kant = (x: number, y: number) => ar(x, y) && (!ar(x + 1, y) || !ar(x, y + 1));
  const duk = (x: number, y: number) => ar(x, y) && !(f.kant === 'flikar' && kant(x, y) && ((x + y) >> 1) % 2 === 0);
  let sy = 0, n = 0;
  for (let y = 0; y < FK; y++) for (let x = 0; x < FK; x++) if (duk(x, y)) { sy += y; n++; }
  const my = n ? sy / n - Y0 : 3;
  const falt = FALT[f.falt] ?? FALT.en;
  for (let y = 0; y < FK; y++) for (let x = 0; x < FK; x++) if (duk(x, y)) g[y][x] = String(falt(x - X0, y - Y0, my));
  // fransarna: en punkt utanför kanten i varannan
  if (f.kant === 'fransar') for (let y = 0; y < FK; y++) for (let x = 0; x < FK; x++) if (!duk(x, y) && x > X0 && (duk(x - 1, y) || duk(x, y - 1)) && (x + y) % 2 === 0) g[y][x] = 'f';
  // konturen runt duken
  for (let y = 0; y < FK; y++) for (let x = X0; x < FK; x++) if (g[y][x] === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => duk(x + a, y + b))) g[y][x] = 'k';
  // motivet mitt på duken (bara där duken är)
  const m = FLAGGMOTIV[f.motiv];
  if (m) {
    let sx = 0;
    for (let y = 0; y < FK; y++) for (let x = 0; x < FK; x++) if (duk(x, y)) sx += x;
    const cx = Math.round(n ? sx / n : 8) - 3, cy = Math.round(my + Y0) - 3;
    for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) if (m[y][x] === 'm' && duk(cx + x, cy + y)) g[cy + y][cx + x] = 'm';
  }
  // stången med en knopp
  g[0][1] = 'k'; g[0][2] = 'k';
  for (let y = 1; y < FK; y++) { g[y][1] = 'p'; g[y][2] = 'P'; }
  return g.map(r => r.join(''));
}
// flaggan i en punktbild (världskartan): punkterna med hörnet i (px, py)
export function ritaFlagga(b: { w: number; h: number; data: Uint8ClampedArray }, f: Flagga, px: number, py: number) {
  const r = flaggRader(f), pal = flaggPal(f);
  for (let y = 0; y < FK; y++) for (let x = 0; x < FK; x++) {
    const c = r[y][x]; if (c === '.') continue;
    const X = px + x, Y = py + y; if (X < 0 || Y < 0 || X >= b.w || Y >= b.h) continue;
    const [R, G, B] = rgb255(pal[c]), i = (Y * b.w + X) * 4;
    b.data[i] = R; b.data[i + 1] = G; b.data[i + 2] = B; b.data[i + 3] = 255;
  }
}
// var flaggan står på världskartan, i punkter från byns ruta: snett ovanför till höger om byns tecken
export const FLAGG_DX = 7, FLAGG_DY = -9;
