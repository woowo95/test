import * as PIXI from 'pixi.js';
import { Bit, State } from '../sim';
import { TS, husLayer } from './scen';
import { takYtor, vaggSkuggor } from './skugga';
import { VAGGBILD, ruinGrannar, ruinPunkter, rutBild } from './timmerbild';

// ---------- husets utseende: timmerväggen och golven som pixelbilder (steg 2.2.13, 16 punkter per ruta i steg 5.1.2.4) ----------
// Varje ruta är 16 × 16 punkter (en världspixel per punkt). Bilderna är bildstilens godkända (5.2.4.4, kartbilder.ts): timmerväggen
// (timmervagg, ett rum på 4 × 4 rutor med hörn, väggar och en dörröppning) och golven (golv_tra, golv_jord, golv_lera, mönster
// som upprepas). Stocken ligger tolv punkter tjock mitt på väggrutan, med stockändarna i hörnen som i en knuttimrad stuga och
// rakt avsågade stockar mot dörröppningen. Där stockarna inte täcker väggrutan syns marken utanför och golvet innanför, och
// golvet går ut i dörröppningen till väggens yttersida. Punkterna räknas utan grafik i timmerbild.ts (rutBild). Bilden för en
// ruta beror på grannarna och görs en gång (en cache); risväggarna och det som inte är påbörjat ritas som förut (foremal.ts).
//
// Ur den långa kodkartan (steg 16.1.47):
// Timmerväggar och trägolv som pixelbilder, 8×8 punkter per ruta beroende på grannarna (steg 2.2.13), i lagret
// `husLayer`. `ritaHus` säger vilka rutor den ritat; resten (ris, jord, det som inte är påbörjat) ritas i foremal.ts

// husens bitar, och över dem lagerplatsernas yta (steg 16.3.639, foremal.ts), så att skuggorna faller på båda (ui/skugga.ts)
const husBitar = new PIXI.Container();
export const lagerLayer = new PIXI.Container();
husLayer.addChild(husBitar, lagerLayer);
const cache = new Map<string, HTMLCanvasElement>(), formCache = new Map<string, HTMLCanvasElement | null>();
const tex = new Map<string, PIXI.Texture>(), formTex = new Map<string, PIXI.Texture>();
// bilden för rutan b, gjord en gång: c = punkterna, m = väggens form (stockarna), som kastar skugga på marken och golvet (steg 5.1.8,
// ui/skugga.ts)
function bild(s: State, b: Bit) {
  const r = rutBild(s, b);
  if (!r) return undefined;
  const { key } = r;
  let c = cache.get(key);
  if (c) return { key, c, m: formCache.get(key) ?? null };
  c = document.createElement('canvas'); c.width = 16; c.height = 16;
  const g = c.getContext('2d')!;
  let m: HTMLCanvasElement | null = null, gm: CanvasRenderingContext2D | null = null;
  r.punkter().forEach(({ col, vagg }, i) => {
    if (vagg) {
      if (!gm) { m = document.createElement('canvas'); m.width = 16; m.height = 16; gm = m.getContext('2d')!; gm.fillStyle = '#fff'; }
      gm.fillRect(i % 16, i >> 4, 1, 1);
    }
    if (col) { g.fillStyle = col; g.fillRect(i % 16, i >> 4, 1, 1); }
  });
  if (cache.size > 4000) { cache.clear(); formCache.clear(); for (const t of tex.values()) t.destroy(true); tex.clear(); for (const t of formTex.values()) t.destroy(true); formTex.clear(); }
  cache.set(key, c); formCache.set(key, m);
  return { key, c, m };
}
// bilden per husbit sparas så länge byns tid är densamma (kodgenomgången 417): husen, grannarna och smutsen ändras bara när ett
// slag räknats, och då ändras s.now. Annars räknas nyckeln (åtta grannar, golvet hos dem, huset) för varje bit varje bildruta
let bitMinne: { s?: State; now: number; r: Map<number, ReturnType<typeof bild>> } = { now: NaN, r: new Map() };
function bildNu(s: State, b: Bit) {
  if (bitMinne.s !== s || bitMinne.now !== s.now) bitMinne = { s, now: s.now, r: new Map() };
  if (bitMinne.r.has(b.id)) return bitMinne.r.get(b.id);
  const r = bild(s, b); bitMinne.r.set(b.id, r);
  return r;
}

// det som är ritat i en husbit, för lagerplatsen som ligger på golvet (steg 16.3.639): nyckeln och färgerna ('' = marken syns)
export const husYta = (s: State, b: Bit) => { const r = bildNu(s, b); return r && { key: r.key, farger: () => rutBild(s, b)!.punkter().map(q => q.col) }; };

// den rasade muren på en liten karta (steg 13.1.2): punkterna räknas i timmerbild.ts
const ruinCache = new Map<string, PIXI.Texture>();
function ruinTextur(murar: Set<string>, x: number, y: number) {
  const n = ruinGrannar(murar, x, y), key = `${x},${y},${n}`;
  let t = ruinCache.get(key);
  if (t) return t;
  const c = document.createElement('canvas'); c.width = 16; c.height = 16;
  const g = c.getContext('2d')!;
  ruinPunkter(n, x, y).forEach((col, i) => { if (col) { g.fillStyle = col; g.fillRect(i % 16, i >> 4, 1, 1); } });
  t = PIXI.Texture.from(c, { scaleMode: PIXI.SCALE_MODES.NEAREST });
  ruinCache.set(key, t);
  return t;
}
// genomskinligheten: det som byggs syns svagt, och en sliten vägg bleknar (som förut)
// ritar det som har en pixelbild och säger vilka rutor det var, så att foremal.ts hoppar över dem
export function ritaHus(s: State, bits: Bit[]) {
  let n = 0;
  const klara = new Set<number>(), former: { x: number; y: number; t: PIXI.Texture }[] = [], tak: { x: number; y: number; t: PIXI.Texture; form?: PIXI.Texture }[] = [];
  for (const b of bits) {
    if (b.k === 'vagg' && (!VAGGBILD[b.m] || (b.b <= 0 && b.mat <= 0))) continue;
    const r = bildNu(s, b);
    if (!r) continue;
    let t = tex.get(r.key);
    if (!t) { t = PIXI.Texture.from(r.c, { scaleMode: PIXI.SCALE_MODES.NEAREST }); tex.set(r.key, t); }
    let sp = husBitar.children[n++] as PIXI.Sprite | undefined;
    if (!sp) { sp = new PIXI.Sprite(); husBitar.addChild(sp); }
    sp.texture = t; sp.position.set(b.x * TS, b.y * TS); sp.scale.set(TS / 16); sp.alpha = 1; sp.visible = true; // hel bild, även medan den byggs och när den slits (steg 5.5.1: inga genomskinliga färger)
    klara.add(b.id);
    if (r.m && b.k === 'vagg' && b.b >= 1) { // en färdig vägg kastar skugga
      let f = formTex.get(r.key);
      if (!f) { f = PIXI.Texture.from(r.m, { scaleMode: PIXI.SCALE_MODES.NEAREST }); formTex.set(r.key, f); }
      former.push({ x: b.x * TS, y: b.y * TS, t: f });
      tak.push({ x: b.x * TS, y: b.y * TS, t, form: f }); // golvet bredvid stocken ligger under taket
    } else if (b.k !== 'vagg' && (b.k !== 'golv' || b.b >= 1)) tak.push({ x: b.x * TS, y: b.y * TS, t }); // golvet och dörröppningen
  }
  const murar = (s.rester ?? []).filter(q => q.k === 'mur'), murSet = new Set(murar.map(q => `${q.x},${q.y}`));
  for (const q of murar) { // ruinens murar (steg 13.1.2) kastar skugga som väggarna
    let sp = husBitar.children[n++] as PIXI.Sprite | undefined;
    if (!sp) { sp = new PIXI.Sprite(); husBitar.addChild(sp); }
    sp.texture = ruinTextur(murSet, q.x, q.y); sp.position.set(q.x * TS, q.y * TS); sp.scale.set(TS / 16); sp.alpha = 1; sp.visible = true;
  }
  for (let i = n; i < husBitar.children.length; i++) husBitar.children[i].visible = false;
  vaggSkuggor(former); takYtor(tak);
  return klara;
}
