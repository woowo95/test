import * as PIXI from 'pixi.js';
import { Bit, FARGER, FIN, type FargId, MASTERVERK, MATERIAL, State, W, bitAt, housesOf, kvOf, maladNu, roomAt } from '../sim';
import { farg } from '../palett';
import { aldradFarg, alderSteg, smutsGrad, smutsigFarg, tjaradFarg } from './slitbild';
import { KARTBILDER } from '../kartbilder';
import { TS, husLayer } from './scen';
import { takYtor, vaggSkuggor } from './skugga';
import { ruinGrannar, ruinPunkter, stenvagg, vagg } from './timmerbild';

// ---------- husets utseende: timmerväggen och golven som pixelbilder (steg 2.2.13, 16 punkter per ruta i steg 5.1.2.4) ----------
// Varje ruta är 16 × 16 punkter (en världspixel per punkt). Bilderna är bildstilens godkända (5.2.4.4, kartbilder.ts): timmerväggen
// (timmervagg, ett rum på 4 × 4 rutor med hörn, väggar och en dörröppning) och golven (golv_tra, golv_jord, golv_lera, mönster
// som upprepas). Stocken ligger tolv punkter tjock mitt på väggrutan, med stockändarna i hörnen som i en knuttimrad stuga och
// rakt avsågade stockar mot dörröppningen. Där stockarna inte täcker väggrutan syns marken utanför och golvet innanför, och
// golvet går ut i dörröppningen. Bilden för en ruta beror på grannarna och görs en gång (en cache); risväggarna och det som inte
// är påbörjat ritas som förut (foremal.ts).
//
// Ur den långa kodkartan (steg 16.1.47):
// Timmerväggar och trägolv som pixelbilder, 8×8 punkter per ruta beroende på grannarna (steg 2.2.13), i lagret
// `husLayer`. `ritaHus` säger vilka rutor den ritat; resten (ris, jord, det som inte är påbörjat) ritas i foremal.ts

// väggens punkter efter materialet (Björns val: timmerväggen, och kallmuren i steg 16.3.410); risväggen ritas i foremal.ts
const VAGGBILD: Record<string, typeof vagg> = { timmer: vagg, stenfot: vagg, sten: stenvagg };
const GOLV: Record<string, string> = { tra: 'golv_tra', ho: 'golv_jord', lera: 'golv_lera' }; // jordgolvet är en stig inne (steg 7.3.2): marken syns, inget golv ritas
const mod = (a: number, n: number) => ((a % n) + n) % n;
// platshållare för lergolvet och stengolvet (steg 16.3.13) tills Björn valt i bildstilen: 16 punkter per ruta, 4 × 4, i palettens färger
const GOLV_PLATS: Record<string, { pal: string[]; rader: string[] }> = {
  lergolv: { pal: ['#a0947d', '#987e62', '#bdb39b'], rader: ['0010', '0200', '1002', '0020'] },
  stengolv: { pal: ['#a0947d', '#7e7362', '#bdb39b'], rader: ['0001', '2201', '1111', '0122'] },
};
// rot = plankorna ligger längs rummets långa sida, som här är höjden: bilden vänds (steg 16.3.15)
const golvPx = (m: string | undefined, gx: number, gy: number, rot = false) => {
  if (!m || m === 'jord') return '';
  if (rot) [gx, gy] = [gy, gx];
  const pl = GOLV_PLATS[m];
  if (pl) return pl.pal[+pl.rader[mod(Math.floor(gy / 2), 4)]![mod(Math.floor(gx / 2), 4)]!]!;
  const b = KARTBILDER[GOLV[m] ?? 'golv_jord']!;
  return b.pal[b.rader[mod(gy, b.h)]![mod(gx, b.w)]!] ?? '';
};
// golvet i mönster (steg 16.3.15, platshållare tills Björn valt i bildstilen): ett fint trägolv har en mörk ram längs väggarna,
// ett mästerverk fiskben, och ett fint stengolv rutor av två slags sten. Ger färgen, eller undefined för golvets vanliga punkt
function monsterPx(m: string, q: number, n8: string, lx: number, ly: number, gx: number, gy: number, rot: boolean): string | undefined {
  if (m === 'tra' && q >= MASTERVERK) {
    const [a, c] = rot ? [gy, gx] : [gx, gy], band = Math.floor(c / 4) % 2;
    return (band ? a + c : a - c + 64) % 8 === 0 ? '#5e3c24' : undefined;
  }
  if (m === 'tra') return (lx <= 1 && n8[0] === 'W') || (lx >= 14 && n8[1] === 'W') || (ly <= 1 && n8[2] === 'W') || (ly >= 14 && n8[3] === 'W') ? '#5e3c24' : undefined;
  if (m === 'stengolv') { if (gx % 8 === 0 || gy % 8 === 0) return '#7e7362'; return (Math.floor(gx / 8) + Math.floor(gy / 8)) % 2 ? '#8a9c9e' : undefined; }
  return undefined;
}
// vad som står på rutan, som en bokstav: W = vägg, G = golv, O = öppning, P = öppning med golv (golvet ligger bredvid), . = inget
const N4 = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const N8 = [...N4, [-1, -1], [1, -1], [-1, 1], [1, 1]];
// golvet på rutan q: dess eget, eller för en öppning golvet bredvid (trägolvet först)
function golvM(s: State, q?: Bit): string | undefined {
  if (!q) return undefined;
  if (q.k === 'golv') return q.m;
  if (q.k !== 'oppning') return undefined;
  let m: string | undefined;
  for (const [dx, dy] of N4) { const r = bitAt(s, q.x + dx!, q.y + dy!); if (r?.k === 'golv' && (!m || r.m === 'tra')) m = r.m; }
  return m;
}
const slag = (s: State, b?: Bit) => !b ? '.' : b.k === 'vagg' ? 'W' : b.k === 'oppning' ? (golvM(s, b) ? 'P' : 'O') : 'G';
const cache = new Map<string, HTMLCanvasElement>(), formCache = new Map<string, HTMLCanvasElement | null>();
const tex = new Map<string, PIXI.Texture>(), formTex = new Map<string, PIXI.Texture>();
// pixeln (lx, ly) ligger på väggens sida mot ett golv (rummet): där syns klinan (steg 16.3.11, platshållare)
const klinadSida = (n8: string, lx: number, ly: number) => (lx <= 5 && 'GP'.includes(n8[0])) || (lx >= 10 && 'GP'.includes(n8[1])) || (ly <= 5 && 'GP'.includes(n8[2])) || (ly >= 10 && 'GP'.includes(n8[3]));
// färgen på en målad vägg eller prydnad (steg 16.3.18 och 16.3.21): färgens ton, ljusare i tre steg när den bleknar
const malFarg = (s: State, m?: { f: string; t: number }) => { const n = m && FARGER[m.f as FargId] ? maladNu(s, m) : 0; return n > 0 ? farg(FARGER[m!.f as FargId].ramp, n > 2 / 3 ? 1 : n > 1 / 3 ? 2 : 3) : ''; };
// dörrposterna och gavelhuvudet (steg 16.3.20, platshållare): post = grannarna (0 vänster, 1 höger, 2 upp, 3 ner) som är öppningar med
// dörrposter, och posten står på väggens kant mot öppningen; gavelhuvudet är ett djurhuvud mitt på rutan
function prydPx(post: string, gavel: boolean, lx: number, ly: number, pm = '') {
  const sn = (a: number) => a % 3 === 0 ? '#3f2415' : pm || '#987e62';
  for (const c of post) { const i = +c; if ((i === 0 && lx <= 2) || (i === 1 && lx >= 13)) return lx === 0 || lx === 15 || lx === 2 || lx === 13 ? '#3f2415' : sn(ly); if ((i === 2 && ly <= 2) || (i === 3 && ly >= 13)) return ly === 0 || ly === 15 || ly === 2 || ly === 13 ? '#3f2415' : sn(lx); }
  if (gavel && ly >= 2 && ly <= 9 && lx >= 4 + Math.max(0, 5 - ly) && lx <= 11) return ly === 2 || lx === 11 || (lx === 9 && ly === 4) ? '#3f2415' : pm || '#7d5b40';
  return '';
}
// randen av färg på den målade väggens sida mot rummet (steg 16.3.18, platshållare): ett band mitt på sidan
const malSida = (n8: string, lx: number, ly: number) => ((lx <= 5 && 'GP'.includes(n8[0])) || (lx >= 10 && 'GP'.includes(n8[1]))) && ly >= 4 && ly <= 11 || ((ly <= 5 && 'GP'.includes(n8[2])) || (ly >= 10 && 'GP'.includes(n8[3]))) && lx >= 4 && lx <= 11;
// bilden för rutan b: n8 = grannarnas slag runt om (vänster, höger, upp, ner, och hörnen uppe till vänster, uppe till höger,
// nere till vänster, nere till höger), m8 = golvet hos dem
function bild(s: State, b: Bit) {
  const nb = N8.map(([dx, dy]) => bitAt(s, b.x + dx!, b.y + dy!));
  const n8 = nb.map(q => slag(s, q)).join(''), m8 = nb.map(q => golvM(s, q) ?? '-');
  const egen = slag(s, b), em = golvM(s, b);
  if (egen !== 'W' && !em) return undefined;
  // golvet blir smutsigare ju längre huset stått färdigt (steg 5.1.7.3), och öppningen, där alla går, ett steg till
  const hus = b.hus !== undefined ? housesOf(s).find(h => h.id === b.hus) : undefined;
  const klar = hus?.varKlar ?? hus?.klar, sg = klar !== undefined ? smutsGrad(s.now, klar) : 0, extra = egen === 'P' ? 1 : 0;
  // timret mörknar med åldern (steg 16.3.22): från när huset blev färdigt, eller när väggen byggdes upp igen eller lagades efter det
  const ald = egen === 'W' && MATERIAL[b.m]?.tjaras ? alderSteg(s.now, klar === undefined ? undefined : Math.max(klar, b.ny ?? -Infinity)) : 0;
  const tj = egen === 'W' && (b.tj ?? 0) > s.now; // den tjärade väggen är mörkare (steg 13.5.1)
  const kl = egen === 'W' && b.kl ? (b.kl >= 0.5 ? 2 : 1) : 0; // den klinade väggen (steg 16.3.11): hel eller sliten
  const r = egen === 'G' ? roomAt(s, b.x, b.y) : undefined;
  let rot = false;
  if (r?.tiles.length) { const xs = r.tiles.map(i => i % W), ys = r.tiles.map(i => Math.floor(i / W)); rot = Math.max(...ys) - Math.min(...ys) > Math.max(...xs) - Math.min(...xs); }
  const fot = egen === 'W' && b.m === 'stenfot' && (b.fot ?? 0) >= 1 ? (b.b > 0 || b.mat > 0 ? 2 : 1) : 0; // stenfoten: bara foten, eller foten och timret
  // den målade väggen (steg 16.3.18): färgens ton, ljusare i tre steg när den bleknar (maladNu under 2/3 och 1/3)
  const mal = egen === 'W' ? malFarg(s, b.mal) : '';
  // prydnaderna (steg 16.3.20, platshållare): dörrposterna på väggrutorna bredvid en öppning med dem, gavelhuvudet på sin ruta
  const post = egen === 'W' ? [0, 1, 2, 3].filter(i => nb[i]?.pryd?.k === 'dorrpost').join('') : '', gavel = egen === 'W' && b.pryd?.k === 'gavel';
  const pm = egen !== 'W' ? '' : gavel ? malFarg(s, b.pryd!.mal) : malFarg(s, [0, 1, 2, 3].map(i => nb[i]?.pryd?.k === 'dorrpost' ? nb[i]!.pryd!.mal : undefined).find(m => m)); // den målade prydnaden (steg 16.3.21)
  const q = egen === 'G' && MATERIAL[b.m]?.monster && kvOf(b) >= FIN ? kvOf(b) : 0; // golvet i mönster (steg 16.3.15)
  const key = `${b.x},${b.y},${egen}${egen === 'W' ? b.m : ''},${em},${n8},${m8.join('')},${sg},${tj},${kl},${rot},${q},${fot},${mal},${post},${gavel},${pm},${ald}`;
  let c = cache.get(key);
  if (c) return { key, c, m: formCache.get(key) ?? null };
  c = document.createElement('canvas'); c.width = 16; c.height = 16;
  const g = c.getContext('2d')!;
  // väggens form (stockarna), som kastar skugga på marken och golvet (steg 5.1.8, ui/skugga.ts)
  let m: HTMLCanvasElement | null = null, gm: CanvasRenderingContext2D | null = null;
  for (let ly = 0; ly < 16; ly++) for (let lx = 0; lx < 16; lx++) {
    const gx = b.x * 16 + lx, gy = b.y * 16 + ly;
    let col = egen === 'W' ? VAGGBILD[b.m]!(n8, lx, ly, gx, gy) : (q && monsterPx(em!, q, n8, lx, ly, gx, gy, rot)) || golvPx(em, gx, gy, rot), golv = egen !== 'W';
    if (col && !golv) {
      if (!gm) { m = document.createElement('canvas'); m.width = 16; m.height = 16; gm = m.getContext('2d')!; gm.fillStyle = '#fff'; }
      gm.fillRect(lx, ly, 1, 1);
    }
    if (!col) {
      golv = true;
      // där stocken inte täcker rutan: golvet om grannen åt det hållet har golv, annars syns marken (genomskinligt)
      const dx = lx <= 1 ? -1 : lx >= 14 ? 1 : 0, dy = ly <= 1 ? -1 : ly >= 14 ? 1 : 0;
      for (const [ax, ay] of [[dx, 0], [0, dy], [dx, dy]]) {
        if (!ax && !ay) continue;
        const i = N8.findIndex(([x, y]) => x === ax && y === ay);
        if (m8[i] !== '-') { col = golvPx(m8[i], gx, gy); break; }
      }
    }
    if (col && golv && sg) col = smutsigFarg(col, gx, gy, sg, 0, extra);
    if (col && !golv && fot && ly >= 12) col = (gx * 3 + Math.floor(gy / 2) * 5) % 6 === 0 ? '#3e5156' : (Math.floor((gx + (ly >= 14 ? 3 : 0)) / 5) % 2 ? '#61767a' : '#8a9c9e'); // platshållare: stenfoten är väggens nedersta del
    else if (col && !golv && fot === 1) col = ''; // bara foten är lagd
    if (col && !golv && ald && !(fot && ly >= 12)) col = aldradFarg(col, gx, gy, ald); // platshållare: stockarna mörknar
    if (col && !golv && tj) col = tjaradFarg(col);
    if (col && !golv && kl && klinadSida(n8, lx, ly) && (kl === 2 || (gx * 7 + gy * 13) % 3)) col = (gx * 5 + gy * 3) % 4 ? '#bdb39b' : '#a0947d'; // platshållare: ljus lera på sidan mot rummet
    if (!golv || !col) { const pc = prydPx(post, gavel, lx, ly, pm); if (pc) { col = pc; golv = false; } }
    if (col && !golv && mal && malSida(n8, lx, ly)) col = mal; // platshållare: en rand i färgens ton på sidan mot rummet
    if (col) { g.fillStyle = col; g.fillRect(lx, ly, 1, 1); }
  }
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
    if (b.k === 'vagg' && (!VAGGBILD[b.m] || (b.b <= 0 && b.mat <= 0 && !b.fot))) continue; // stenfoten syns när den är lagd (steg 16.3.16)
    const r = bildNu(s, b);
    if (!r) continue;
    let t = tex.get(r.key);
    if (!t) { t = PIXI.Texture.from(r.c, { scaleMode: PIXI.SCALE_MODES.NEAREST }); tex.set(r.key, t); }
    let sp = husLayer.children[n++] as PIXI.Sprite | undefined;
    if (!sp) { sp = new PIXI.Sprite(); husLayer.addChild(sp); }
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
    let sp = husLayer.children[n++] as PIXI.Sprite | undefined;
    if (!sp) { sp = new PIXI.Sprite(); husLayer.addChild(sp); }
    sp.texture = ruinTextur(murSet, q.x, q.y); sp.position.set(q.x * TS, q.y * TS); sp.scale.set(TS / 16); sp.alpha = 1; sp.visible = true;
  }
  for (let i = n; i < husLayer.children.length; i++) husLayer.children[i].visible = false;
  vaggSkuggor(former); takYtor(tak);
  return klara;
}
