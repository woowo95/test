// Djuren flyr från faror (steg 10.10.29, Djuren i detalj: Djurens egenskaper). Faran är en rad i registret DJURFAROR: var den är
// just nu och hur långt ut den skrämmer. Ett tamdjur flyr när det kommer närmare en fara än TAMFLYKT.r gånger faran gånger
// (1,5 − modet): det modiga går närmare. Det springer bort med TAMFLYKT.fart rutor i sekunden gånger sin snabbhet och stannar i
// hagen om det står i den. Ett dragdjur som flyr sliter sig från släden: kusken tappar bördan och släden blir stående med
// lasset där hen står (avbryt, lager.ts), och djuret går tillbaka till sin hage som efter en tur. Djuret som någon klipper, mjölkar
// eller ska slakta sliter sig på samma sätt, och arbetet avbryts (steg 16.3.449)
import { balans } from './balans';
import { brinnande } from './brand';
import { djurHallare, hageById, leds } from './hage';
import { inneIHage } from './hagruta';
import { blocked } from './byggnad';
import { avbryt } from './lager';
import { spand, tingOf } from './agande';
import { count, living, log } from './folk';
import { tamArt, tamEg, tamdjurOf, Tamdjur } from './tamdjur';
import { BIN } from './bin';
import { tornadoAndel, tornadoPos, zonerOf } from './tornado';
import { State, W, inMap } from './typer';
import { SAKER } from './saker';
import { bestamd } from './ord';

export const TAMFLYKT = balans('tamflykt', {
  r: 4, // ett djur med modet 0,5 flyr när det är så här många gånger farans storlek från den
  fart: 1, // rutor i sekunden för ett djur med snabbheten 1
});
interface Fara { x: number; y: number; r: number }
// faran: namnet och var den finns just nu, med sin storlek i rutor (det djuret håller avstånd till)
export const DJURFAROR: { namn: string; var: (s: State) => Fara[] }[] = [
  { namn: 'uppretade bin', var: s => (s.retade ?? []).map(b => ({ x: b.x, y: b.y, r: BIN.retadR / 2 })) },
  { namn: 'elden', var: s => brinnande(s).map(r => ({ x: r[0] % W + 0.5, y: Math.floor(r[0] / W) + 0.5, r: 1 })) },
  { namn: 'vargarna', var: s => (s.vargar ?? []).filter(f => f.vargar.length > 0).map(f => ({ x: f.x, y: f.y, r: 1.5 })) },
  // kärnan och området nära den (zonen där djur dör, svep i tornado.ts), där tornadon är just nu (steg 16.3.192)
  { namn: 'tornadon', var: s => s.tornado ? [{ ...tornadoPos(s.tornado, tornadoAndel(s.tornado, s.now)), r: zonerOf(s.tornado)[1] + 0.5 }] : [] },
];
// faran närmast djuret, mätt i farans storlek, eller ingen
function narmast(farar: Fara[], d: Tamdjur) {
  let b: { f: Fara; l: number; k: number } | undefined;
  for (const f of farar) { const l = Math.hypot(d.x - f.x, d.y - f.y), k = l / f.r; if (!b || k < b.k) b = { f, l, k }; }
  return b;
}
// faran som skrämmer djuret just nu, eller ingen
function skrams(farar: Fara[], d: Tamdjur) {
  const n = narmast(farar, d);
  return n && n.k < TAMFLYKT.r * (1.5 - tamEg(d).mod) ? n : undefined;
}
const fararna = (s: State) => DJURFAROR.flatMap(r => r.var(s));
// djuret går att hålla för den som ska arbeta med det (steg 16.3.449): ingen leder det, det drar inget och är inte skrämt
export const kanHallas = (s: State, d: Tamdjur) => !leds(s, d) && !spand(s, d.id) && (d.fahus !== undefined || !skrams(fararna(s), d));
export function tamFaraSteg(s: State, dt: number) {
  const farar = fararna(s);
  if (!farar.length) return;
  for (const d of tamdjurOf(s)) {
    if (d.fahus !== undefined) continue;
    const e = tamEg(d), n = skrams(farar, d);
    if (!n) continue;
    // och från den som håller det: arbetet avbryts (steg 16.3.449)
    for (const p of djurHallare(s, d)) {
      avbryt(s, p); count(s, 'djurSlitSig');
      log(s, `${tamArt(d.art).ord[3][0].toUpperCase()}${tamArt(d.art).ord[3].slice(1)} blev rädd och slet sig från ${p.name}.`, 'world', [p.id]);
    }
    // det förspända djuret sliter sig från släden
    const g = tingOf(s).find(q => q.djur === d.id && q.lass !== undefined);
    if (g) {
      const p = living(s).find(q => q.id === g.lass);
      if (p) avbryt(s, p);
      g.djur = undefined; count(s, 'djurSlitSig');
      log(s, `${tamArt(d.art).ord[3][0].toUpperCase()}${tamArt(d.art).ord[3].slice(1)} blev rädd och slet sig från ${bestamd(SAKER[g.k]?.namn ?? 'släde')[0].toLowerCase()}.`, 'world');
    }
    const dx = d.x - n.f.x, dy = d.y - n.f.y, v = n.l > 0.1 ? [dx / n.l, dy / n.l] : [Math.cos(d.id), Math.sin(d.id)];
    const st = Math.min(TAMFLYKT.r * (1.5 - e.mod) * n.f.r - n.l, TAMFLYKT.fart * e.snabbhet * dt);
    if (st <= 0) continue;
    let nx = d.x + v[0] * st, ny = d.y + v[1] * st;
    const h = hageById(s, d.hage);
    if (h && inneIHage(h, d.x, d.y)) { nx = Math.min(h.x + h.w - 0.5, Math.max(h.x + 0.5, nx)); ny = Math.min(h.y + h.h - 0.5, Math.max(h.y + 0.5, ny)); }
    if (inMap(Math.floor(nx), Math.floor(ny)) && !blocked(s, nx, ny)) { d.x = nx; d.y = ny; count(s, 'djurFlyr'); }
  }
}
