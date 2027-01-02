// Vägsökning och mark: invånarna går runt vatten och följer gärna stigar.
// Jordrutor (gräs och skog på kartan) har två lager: träd (0 = inga, 1 = vuxen skog) och marktäcke under dem
// (1 = högt gräs, mitten = kort gräs, under BAR = bar jord; en stig är bar jord i en linje).
import { clampI } from './slump';
import { T, W, H } from './typer';
import { balans } from './balans';
import { GANG } from './gang';
import { myrFart } from './myr';

// Balanstal (regel 8): hur gärna man följer en stig och hur marken nöts. Hur fort man går på olika mark står med resten av
// gångfarten i GANG (gang.ts, steg 3.10.10), och hur fort marken växer tillbaka och när den är skog i MARK (mark.ts)
export const VAG = balans('vag', {
  ungskog: 0.15, // träd från detta värde är en ungskog (under det är det plantor som ännu inte räknas)
  stigBas: 0.45, // kostnaden att gå in på en jordruta är stigBas + stigTacke * marktäcket: orörd mark kostar mer än en stig
  stigTacke: 0.55,
  trampHog: 0.75, // högt gräs trampas ner direkt till så här högt ...
  trampPlanta: 4, // ... och en liten planta (under skog) trampas ihjäl så här många gånger fortare än gräset nöts
  brandNara: 3, // en ruta bredvid elden kostar så här mycket mer att gå på, så att man håller avstånd när det går (steg 9.2.136)
  runt: 8, // en ruta som den som går vill gå runt (rutnätet runt: byns område för gänget på väg till rastplatsen) kostar så här mycket mer (steg B.16)
  ang: 3, // en ruta på slåtterängen kostar så här mycket mer att gå på, så att den som går en enstaka tur går runt och inte trampar ner gräset (steg 10.10.28)
  sokVikt: 0.52, // sökningen räknar så mycket per ruta som är kvar till målet: mer än den billigaste rutan (stigBas), så att den går fort och hellre tar den raka vägen
});

// solid = väggar, built = byggda eller planerade rutor, hinder = hyllor, kistor och ställ (går inte att gå igenom, stationer.ts),
// lost = rutor med lösa saker på golvet (långsamma, lager.ts). Steg 2.3.6
export interface Ground { tiles: Uint8Array; cover: Float32Array; trees: Float32Array; alder?: Float32Array; art?: Uint8Array; buske?: Uint8Array; solid?: Uint8Array; built?: Uint8Array; hinder?: Uint8Array; lost?: Uint8Array; ang?: Uint8Array; brand?: Uint8Array; myr?: Uint8Array; myrVatten?: true; vag?: Uint8Array } // brand: 1 = rutan brinner, 2 = bredvid elden (brand.ts, steg 9.2.136)
export const HIGH = 0.9, BAR = 0.3; // högt gräs över HIGH, bar jord under BAR
export const FOREST = 0.5; // träd från detta värde räknas som skog
export const BUSKE = 250; // g.buske från detta värde: en buske står på rutan (buskar.ts, steg 6.5.3)
export const isSoil = (t: number) => t === T.Gras || t === T.Skog;
const SQ2 = Math.SQRT2;

// fart på en ruta (raderna för marken i gångfartens register, gang.ts): skog långsammast, högt gräs medel, kort gräs och
// stig snabbast. Över saker på golvet långsammare
export const speedAt = (g: Ground, i: number) => markFart(g, i) * (g.lost?.[i] ? GANG.fartSaker : 1);
export function markFart(g: Ground, i: number) {
  const t = g.tiles[i];
  if (!isSoil(t)) return GANG.fartMark[t];
  const tr = g.trees[i];
  if (tr >= FOREST) return GANG.fartSkog;
  if (tr >= VAG.ungskog || (g.buske?.[i] ?? 0) >= BUSKE) return GANG.fartUng; // en buske är lika tung att gå igenom som ungskog
  const f = g.cover[i] >= HIGH ? GANG.fartHog : 1;
  return g.myr?.[i] && !g.vag?.[i] ? Math.min(f, myrFart(g)) : f; // myren (steg 12.1.1, myr.ts): inga träd, men långsam, och långsammast under vatten; på en färdig stockväg går man som på vanlig mark (steg 12.1.7)
}
// myrens broms på rutan i (steg 16.3.24): den del av farten myren tar, som en färdig väg tar bort (1 utanför myren)
export function myrBroms(g: Ground, i: number) {
  if (!g.myr?.[i] || !isSoil(g.tiles[i]) || g.trees[i] >= VAG.ungskog || (g.buske?.[i] ?? 0) >= BUSKE) return 1;
  return Math.min(1, myrFart(g) / (g.cover[i] >= HIGH ? GANG.fartHog : 1));
}
// kostnad att gå in på en ruta: man följer hellre en upptrampad stig än går över orörd mark
// stigens kostnad att gå in på en ruta med marken t och marktäcket cover: på jord stigBas + stigTacke * marktäcket (en
// upptrampad stig är billigare än orörd mark), annan mark 1. Vägsökningen (stepCost) och gångstråken (sokData i strak.ts)
export const stigKost = (t: number, cover: number) => (isSoil(t) ? VAG.stigBas + VAG.stigTacke * cover : 1);
const stepCost = (g: Ground, i: number) => stigKost(g.tiles[i], g.cover[i]) / speedAt(g, i) * (g.ang?.[i] ? VAG.ang : 1);

// vatten, väggar och hyllor går man inte genom
const stopIs = (g: Ground, i: number, is?: number) => g.tiles[i] === T.Vatten && is === undefined || g.solid?.[i] === 1 || g.hinder?.[i] === 1; // på isen går man förbi vattnets hörn

// heapen ligger i typade fält som växer vid behov (kodgenomgången 3.10.25); jämförelserna är desamma som förut. Stråkens
// sökning (strak.ts, steg 16.3.312) använder samma heap
export class Heap {
  private ids = new Int32Array(1024); private keys = new Float64Array(1024); private n = 0;
  get size() { return this.n; }
  clear() { this.n = 0; }
  push(id: number, k: number) {
    if (this.n === this.ids.length) {
      const a = new Int32Array(this.n * 2), b = new Float64Array(this.n * 2);
      a.set(this.ids); b.set(this.keys); this.ids = a; this.keys = b;
    }
    const a = this.ids, b = this.keys;
    let i = this.n++;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (b[p] <= k) break;
      a[i] = a[p]; b[i] = b[p]; i = p;
    }
    a[i] = id; b[i] = k;
  }
  pop() {
    const a = this.ids, b = this.keys, top = a[0], n = --this.n, id = a[n], k = b[n];
    if (n) {
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i, mk = k;
        if (l < n && b[l] < mk) { m = l; mk = b[l]; }
        if (r < n && b[r] < mk) { m = r; mk = b[r]; }
        if (m === i) break;
        a[i] = a[m]; b[i] = b[m]; i = m;
      }
      a[i] = id; b[i] = k;
    }
    return top;
  }
}

// Vägsökningens arbetsminne återanvänds mellan sökningarna (findPath anropar aldrig sig själv). Varje sökning har
// ett eget nummer (gen): en ruta har ett värde (vägen hit, varifrån, stängd, stegkostnaden) bara om numret i den
// är sökningens, så inget behöver nollställas. Varje kartstorlek har sitt eget minne och behåller det: byn och de väckta
// platserna har olika stora kartor och söker om vartannat, så annars byggs minnet om, med alla avstånd, flera gånger i
// timmen (steg 16.3.592). gen är gemensamt. avst[dy, dx] = avståndet Math.hypot(dx, dy) till målet, för alla dx och dy på kartan
function nyttMinne() {
  const N = W * H, avst = new Float64Array((2 * W + 1) * (2 * H + 1));
  for (let dy = -H; dy <= H; dy++) for (let dx = -W; dx <= W; dx++) avst[(dy + H) * (2 * W + 1) + dx + W] = Math.hypot(dx, dy);
  return { w: W, h: H, sedd: new Uint32Array(N), stangd: new Uint32Array(N), kostad: new Uint32Array(N), gs: new Float64Array(N), kost: new Float64Array(N), came: new Int32Array(N), avst };
}
const minnen: ReturnType<typeof nyttMinne>[] = []; // ett per kartstorlek (några få)
let gen = 0;
const heap = new Heap();
function nySokning() {
  let m = minnen.find(k => k.w === W && k.h === H);
  if (!m) minnen.push(m = nyttMinne());
  if (++gen === 0xffffffff) { for (const k of minnen) { k.sedd.fill(0); k.stangd.fill(0); k.kostad.fill(0); } gen = 1; }
  heap.clear();
  return m;
}
// A* med 8 riktningar. Inte över vatten, väggar eller hyllor (målet får vara en hylla) och inte snett förbi en hörna. Start och mål får vara vatten.
// Ger rutorna mellan start och mål (utan båda), eller null om det inte finns någon väg.
// genomBrand: den som är instängd av elden går den kortaste vägen ut, genom elden (steg 9.2.136); annars går vägen aldrig genom en ruta som brinner
// is: vad en ruta på sjöns is kostar när isen ligger (isKost i is.ts, steg 12.1.209); utan den går vägen inte över vattnet
export function findPath(g: Ground, x0: number, y0: number, x1: number, y1: number, genomBrand = false, is?: number, runt?: Uint8Array): number[] | null {
  const sx = clampI(x0, W), sy = clampI(y0, H), gx = clampI(x1, W), gy = clampI(y1, H);
  const start = sy * W + sx, goal = gy * W + gx;
  if (start === goal) return [];
  const tiles = g.tiles, solid = g.solid, hinder = g.hinder, brand = genomBrand ? undefined : g.brand, aW = 2 * W + 1, sv = VAG.sokVikt;
  const { sedd, stangd, kostad, gs, kost, came, avst } = nySokning();
  sedd[start] = gen; gs[start] = 0; came[start] = -1; heap.push(start, 0);
  while (heap.size) {
    const i = heap.pop();
    if (i === goal) break;
    if (stangd[i] === gen) continue;
    stangd[i] = gen;
    const x = i % W, y = (i - x) / W, xa = x > 0 ? -1 : 0, xe = x < W - 1 ? 1 : 0, gi = gs[i];
    for (let dy = y > 0 ? -1 : 0, ye = y < H - 1 ? 1 : 0; dy <= ye; dy++) for (let dx = xa; dx <= xe; dx++) { // grannarna på kartan
      if (!dx && !dy) continue;
      const nx = x + dx, ny = y + dy, ni = ny * W + nx;
      if (stangd[ni] === gen || ((tiles[ni] === T.Vatten && is === undefined || solid?.[ni] || hinder?.[ni] || brand?.[ni] === 1) && ni !== goal)) continue;
      if (dx && dy && (stopIs(g, y * W + nx, is) || stopIs(g, ny * W + x, is))) continue;
      if (kostad[ni] !== gen) { kostad[ni] = gen; kost[ni] = (tiles[ni] === T.Vatten ? is ?? 1 : stepCost(g, ni)) + (brand?.[ni] === 2 ? VAG.brandNara : 0) + (runt?.[ni] ? VAG.runt : 0); }
      const ng = gi + (dx && dy ? SQ2 : 1) * kost[ni];
      if (ng < (sedd[ni] === gen ? gs[ni] : Infinity)) { sedd[ni] = gen; gs[ni] = ng; came[ni] = i; heap.push(ni, ng + avst[(ny - gy + H) * aW + nx - gx + W] * sv); }
    }
  }
  if (sedd[goal] !== gen) return null;
  const out: number[] = [];
  for (let i = came[goal]; i !== start && i >= 0; i = came[i]) out.push(i);
  return out.reverse();
}
// rutorna man inte kan gå genom (stopIs), hela kartan: samma rutor ger samma svar i nasbara
export function stoppar(g: Ground, is?: number) { const N = W * H, ut = new Uint8Array(N); for (let i = 0; i < N; i++) if (stopIs(g, i, is)) ut[i] = 1; return ut; }
// rutorna man kan gå till från (x0, y0), med samma regler som vägsökningen: 1 = man kan gå dit, 2 = man kan ställa sig
// bredvid (en hylla, som vägsökningen når som mål), 0 = ingen väg dit (t.ex. ett hus där vattnet står innanför dörren)
// is: som i findPath, när man också går över sjöns is
export function nasbara(g: Ground, x0: number, y0: number, is?: number, stop: Uint8Array = stoppar(g, is)) {
  const N = W * H, ut = new Uint8Array(N), st = new Int32Array(N);
  let n = 0; const s0 = clampI(y0, H) * W + clampI(x0, W);
  ut[s0] = 1; st[n++] = s0;
  const ta = (i: number) => { if (stop[i]) ut[i] = 2; else { ut[i] = 1; st[n++] = i; } }; // frågas bara för rutor som inte är märkta (nästan alla är det)
  while (n) {
    const i = st[--n]!, x = i % W, v = x > 0, h = x < W - 1, u = i >= W, d = i < N - W;
    const sv = v && stop[i - 1] === 0, sh = h && stop[i + 1] === 0, su = u && stop[i - W] === 0, sd = d && stop[i + W] === 0;
    if (v && !ut[i - 1]) ta(i - 1); if (h && !ut[i + 1]) ta(i + 1); if (u && !ut[i - W]) ta(i - W); if (d && !ut[i + W]) ta(i + W);
    // snett bara när båda rutorna bredvid är fria, som i vägsökningen
    if (sv && su && !ut[i - W - 1]) ta(i - W - 1); if (sh && su && !ut[i - W + 1]) ta(i - W + 1); if (sv && sd && !ut[i + W - 1]) ta(i + W - 1); if (sh && sd && !ut[i + W + 1]) ta(i + W + 1);
  }
  return ut;
}

// en person går över rutan: högt gräs trampas ner direkt till kort gräs, sedan nöts det långsamt till bar jord.
// Små plantor trampas ihjäl.
export function wear(g: Ground, i: number, amount: number) {
  if (i < 0 || i >= g.cover.length || !isSoil(g.tiles[i])) return;
  const c = g.cover;
  c[i] = c[i] > VAG.trampHog ? VAG.trampHog : Math.max(0, c[i] - amount);
  if (g.trees[i] > 0 && g.trees[i] < FOREST) g.trees[i] = Math.max(0, g.trees[i] - amount * VAG.trampPlanta);
}

export function encodeCover(cover: Float32Array) {
  let bin = '';
  for (let i = 0; i < cover.length; i++) bin += String.fromCharCode(Math.round(cover[i] * 255));
  return btoa(bin);
}
export function decodeCover(txt: string | undefined, fill = 1): Float32Array {
  const c = new Float32Array(W * H).fill(fill);
  if (!txt) return c;
  try { const bin = atob(txt); for (let i = 0; i < Math.min(bin.length, c.length); i++) c[i] = bin.charCodeAt(i) / 255; } catch { /* ny mark */ }
  return c;
}
