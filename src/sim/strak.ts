// Gångstråken (steg 6.2.5, "Byns område (Gångstråken)" i designdokumentet): ett lager i byns område. Från rutan utanför
// varje dörr går den kortaste vägen (en ruta bred) till elden, lagerplatserna, vattnet och torget
// (inte till latrinen, steg 9.2.99). På ett stråk ställs
// ingenting: inga hus, väggar, stationer, möbler, fält, lagerplatser eller stackar (ledig i stationer.ts, lagerplatserna i
// lager.ts och husen i bygg.ts frågar paStrak). Vägarna går runt det som redan står, så att inget som står blir fel.
// Stråken viker för husen: ett planerat stråk hindrar inte ett hus om vägen kan dras om runt huset med högst
// STRAK.omvag rutors omväg (strakHindrar). Rutan framför en dörr står fast, liksom ett stråk som inte går att dra om.
// Stråken räknas om när något byggs, flyttas eller rivs (samma nyckel som området, och fälten), och sparas per by.
// Stråken läggs där folk redan går (steg 16.3.312): sökningen är den billigaste vägen, inte den med minst rutor, och en
// ruta kostar som i vägsökningen (VAG.stigBas + VAG.stigTacke * marktäcket, vag.ts), så att trampad mark är billigare än
// orörd (stigKost i vag.ts, samma funktion som vägsökningens stepCost). I mellanrummen mellan husen (en ruta intill ett hus) kostar marken som bar jord: där får inget annat plats, och
// där går man redan. Det blir inte fler stråk, bara bättre placerade.
//
// Ur den långa kodkartan (steg 16.1.47):
// `straken(s)` (sparad per by med områdets nyckel och fälten) ger `ruta` (1 = stråk, 2 = rutan framför en dörr) och
// `vagar`: från rutan utanför varje dörr (en öppning i ett hus) den billigaste vägen (steg 16.3.312, fyra grannar, inom
// `STRAK.sok` rutor från området) till det närmaste av varje mål: elden (rutorna runt eldens ruta, som är så bred som
// stationen som står på elden, steg 16.3.178), en lagerplats (dess första
// ruta), latrinen och vattnet. Det som redan står i vägen (träd, stubbar, sly) tas bort av
// projekten, först framför dörrarna (skog.ts, steg 9.2.35, 13.8.16 och 16.3.278). I testläget ritas stråken
// som en tunn linje (ui/omradebild.ts, platshållare tills Björn valt `f6_strak` i bildstilen). `siteFor` räknar i byns
// statistik `strakSamre` (den bästa platsen hindrades av ett stråk), `strakOm` (ett stråk drogs om runt huset) och
// `strakIngen` (ingen plats alls). Scenariot `strak` i src/test/scenarier/byggnader.ts.
import { balans } from './balans';
import { MATERIAL, bitsOf, gridOf } from './byggnad';
import { eldPlats, getMap } from './karta';
import { flyttaLager, zonesOf } from './lager';
import { groundOf } from './mark';
import { faltAt } from './odling';
import { omrade } from './omrade';
import { STATIONER, StationDef, stationAt } from './stationer';
import { H, State, T, W, egen, inMap, tvaDelar, visning } from './typer';
import { fragaKoll, fragaNr } from './fraga';
import { count } from './folk';
import { Heap, stigKost } from './vag';

export const STRAK = balans('strak', {
  omvag: 3, // ett stråk dras om runt ett nytt hus om omvägen blir högst så här många rutor; annars får huset inte stå där
  sok: 30, // så många rutor runt byns område som vägarna söks i (vattnet längre bort får inget stråk)
});

// målen: varje dörr får en väg till det närmaste av varje slag
const MAL = ['eld', 'lager', 'vatten', 'torg'] as const; // torget när det finns (steg 7.3.13); inte latrinen (steg 9.2.99)
type Mal = typeof MAL[number];

interface Vag { dorr: number; mal: Mal; len: number; rutor: number[] }
export interface Straken {
  key: string;
  ruta: Uint8Array; // 0 = inget stråk, 1 = stråk, 2 = rutan framför en dörr (index y * W + x)
  vagar: Vag[];
  sok?: Sok; // sökdatat stråken räknades med, som omvag prövar husplatserna med
  x0: number; y0: number; x1: number; y1: number; // sökrutan
}

// stråken beror på marktäcket när de räknas, inte bara på nyckeln: två delar (tvaDelar, regel 4), så att gränssnittet
// (testläget, ui/omradebild.ts) läser simuleringens stråk när nyckeln stämmer men annars räknar i en egen del
const cache = tvaDelar<Straken>();
const nyckel = (s: State) => `${omrade(s).key}:${s.byggV ?? 0}:${s.falt?.length ?? 0}:${s.nextFalt ?? 0}`;

// rutorna utanför husens dörrar: grannrutan till en öppning som inte är en del av något bygge
function dorrar(s: State) {
  const g = gridOf(s), ut: number[] = [];
  for (const b of bitsOf(s)) {
    if (b.k !== 'oppning' || b.hus === undefined) continue;
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const x = b.x + dx, y = b.y + dy;
      if (inMap(x, y) && (!g.at.has(y * W + x) || !!MATERIAL[g.at.get(y * W + x)!.m].vag) && getMap(s.seed).tiles[y * W + x] !== T.Vatten) { ut.push(y * W + x); break; } // en väg framför dörren: stråket går som förut
    }
  }
  return [...new Set(ut)];
}

// eldens ruta (steg 16.3.178): eldplatsen plus halva bredden (och höjden) hos raden i STATIONER som står på elden (eld,
// grillen med elden i mitten, siteEld i stationer.ts), också innan stationen finns, så att inget stråk slutar där den ska stå
let eldHalv: { x: number; y: number } | undefined;
function eldRuta() {
  if (eldHalv) return eldHalv;
  let x = 0, y = 0;
  for (const d of Object.values(STATIONER as Record<string, StationDef>)) if (d.eld) { x = Math.max(x, Math.floor(d.w / 2)); y = Math.max(y, Math.floor(d.h / 2)); }
  return eldHalv = { x, y };
}

// vilket mål är rutan i (-1 = inget), och kan man gå där? Målen nås men man går inte vidare genom dem
// kost = vad det kostar att gå in på rutan (steg 16.3.312): stigens kostnad som i vägsökningen (stigKost i vag.ts, orörd
// mark 1, en upptrampad stig VAG.stigBas), och intill ett hus som bar jord. Inte delat med farten: det som står i stråket röjs
interface Sok { mal: Int8Array; gang: Uint8Array; kost: Float32Array; x0: number; y0: number; x1: number; y1: number }
function sokData(s: State): Sok {
  const o = omrade(s), R = STRAK.sok, m = getMap(s.seed), g = gridOf(s), f = eldPlats(s);
  const x0 = Math.max(0, o.x0 - R), y0 = Math.max(0, o.y0 - R), x1 = Math.min(W - 1, o.x1 + R), y1 = Math.min(H - 1, o.y1 + R);
  const mal = new Int8Array(W * H).fill(-1), gang = new Uint8Array(W * H), kost = new Float32Array(W * H), cover = groundOf(s).cover;
  const zs = zonesOf(s).filter(z => z.hus === undefined), e = eldRuta(), LAGER = MAL.indexOf('lager'), TORG = MAL.indexOf('torg'), ELD = MAL.indexOf('eld'), VATTEN = MAL.indexOf('vatten');
  // mellanrummen mellan husen: en ruta intill (åtta grannar) en del av ett hus
  const intillHus = new Uint8Array(W * H);
  for (const [i, b] of g.at) if (b.hus !== undefined && !MATERIAL[b.m].vag) { const bx = i % W, by = (i / W) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && inMap(bx + dx, by + dy)) intillHus[(by + dy) * W + bx + dx] = 1; }
  const vatten = (x: number, y: number) => inMap(x, y) && m.tiles[y * W + x] === T.Vatten;
  // avståndet (i rutor, åtta grannar) från eldens ruta: 0 = i den, 1 = intill den (målet)
  const tillEld = (x: number, y: number) => Math.max(Math.max(0, Math.abs(x - f.x) - e.x), Math.max(0, Math.abs(y - f.y) - e.y));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * W + x, t = m.tiles[i];
    if (t === T.Vatten || t === T.Sten || g.at.has(i) && !MATERIAL[g.at.get(i)!.m].vag) continue; // på en väg går stråket som förut
    kost[i] = stigKost(t, intillHus[i] ? 0 : cover[i]!);
    // vägarna dras utan hänsyn till lagerplatserna (steg 9.2.15): lagret är ett mål, men stråken till de andra målen går
    // genom det, och en lagerplats som ett stråk går igenom flyttas (lagerIStraket)
    const lag = iRekt(zs, x, y);
    if (lag) mal[i] = LAGER;
    if (stationAt(s, x, y) || faltAt(s, x, y) || tillEld(x, y) === 0) continue;
    if (lag) { gang[i] = 1; continue; }
    if (s.torg && x >= s.torg.x && y >= s.torg.y && x < s.torg.x + s.torg.w && y < s.torg.y + s.torg.h) { mal[i] = TORG; continue; }
    gang[i] = 1;
    if (tillEld(x, y) === 1) mal[i] = ELD;
    else if (vatten(x, y + 1) || vatten(x, y - 1) || vatten(x + 1, y) || vatten(x - 1, y)) mal[i] = VATTEN;
  }
  return { mal, gang, kost, x0, y0, x1, y1 };
}

// sökningens arbetsminne (steg 9.1.8), som i vägsökningen: en ruta har ett värde i fran och dist bara om sett har sökningens
// nummer (och är klar om klar har det), så att inget fält stort som kartan skapas och fylls för varje dörr. Nytt minne när
// kartans storlek ändras
let sokNr = 0, franW = 0, franH = 0, franF = new Int32Array(0), sett = new Uint32Array(0), klar = new Uint32Array(0), dist = new Float64Array(0);
let koH: Heap | undefined; // skapas vid första sökningen (vag.ts laddas efter den här filen)
// den billigaste vägen (steg 16.3.312) från dörren till det närmaste av varje mål, med rektangeln hinder (ett nytt hus) i vägen
type Rekt = { x: number; y: number; w: number; h: number };
const iRekt = (rs: readonly Rekt[], x: number, y: number) => { for (const r of rs) if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return true; return false; };
const SOKGRANNAR = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const; // ordningen avgör vilken av två lika billiga vägar det blir
function vagarFran(d: Sok, dorr: number, hinder?: Rekt[]) {
  if (franW !== W || franH !== H) { franF = new Int32Array(W * H); sett = new Uint32Array(W * H); klar = new Uint32Array(W * H); dist = new Float64Array(W * H); franW = W; franH = H; sokNr = 0; }
  if (++sokNr === 0xffffffff) { sett.fill(0); klar.fill(0); sokNr = 1; }
  const nr = sokNr, fran = franF, hittad = new Map<Mal, number>();
  const ko = koH ??= new Heap();
  fran[dorr] = -1; sett[dorr] = nr; dist[dorr] = 0; ko.clear(); ko.push(dorr, 0);
  while (ko.size && hittad.size < MAL.length) {
    const i = ko.pop();
    if (klar[i] === nr) continue;
    klar[i] = nr;
    const mi = d.mal[i];
    if (mi >= 0 && !hittad.has(MAL[mi])) hittad.set(MAL[mi], i);
    const x = i % W, y = (i / W) | 0, di = dist[i];
    for (let k = 0; k < SOKGRANNAR.length; k++) {
      const nx = x + SOKGRANNAR[k]![0], ny = y + SOKGRANNAR[k]![1];
      if (nx < d.x0 || ny < d.y0 || nx > d.x1 || ny > d.y1) continue;
      const j = ny * W + nx;
      if (klar[j] === nr || !d.gang[j] && d.mal[j] < 0 || !!hinder && iRekt(hinder, nx, ny)) continue;
      const nd = di + d.kost[j];
      if (sett[j] === nr && dist[j] <= nd) continue;
      fran[j] = i; sett[j] = nr; dist[j] = nd; ko.push(j, nd);
    }
  }
  const ut = new Map<Mal, number[]>();
  for (const [m, slut] of hittad) {
    const rutor: number[] = [];
    for (let i = slut; i >= 0; i = fran[i]) if (m !== 'lager' || d.mal[i] !== MAL.indexOf('lager') || i === dorr) rutor.push(i); // genom ett lager på vägen till något annat räknas rutorna (steg 9.2.15)
    ut.set(m, rutor.reverse());
  }
  return ut;
}

let strakFraga = 0, strakSvar: Straken | undefined; // stråken medan samma fråga pågår (fraga.ts): en platssökning frågar för tusentals rutor
export function straken(s: State): Straken {
  const nr = fragaNr(s);
  if (nr && nr === strakFraga) return fragaKoll('stråken', strakSvar!, () => strakenNu(s));
  const r = strakenNu(s);
  if (nr) { strakFraga = nr; strakSvar = r; }
  return r;
}
function strakenNu(s: State): Straken {
  const key = nyckel(s);
  if (visning.pa) { const f = cache.sim.get(s); if (f?.key === key) return f; }
  const m = egen(cache), c = m.get(s);
  if (c && c.key === key) return c;
  const d = sokData(s), ruta = new Uint8Array(W * H), vagar: Vag[] = [];
  for (const dorr of dorrar(s)) {
    for (const [mal, rutor] of vagarFran(d, dorr)) { vagar.push({ dorr, mal, len: rutor.length, rutor }); for (const i of rutor) ruta[i] ||= 1; }
  }
  for (const v of vagar) ruta[v.dorr] = 2;
  const r: Straken = { key, ruta, vagar, x0: d.x0, y0: d.y0, x1: d.x1, y1: d.y1, sok: d };
  m.set(s, r);
  return r;
}

// ligger rutan på ett stråk? Då ställs inget där
export const paStrak = (s: State, x: number, y: number) => inMap(x, y) && straken(s).ruta[y * W + x] > 0;
// ligger någon ruta i rektangeln på ett stråk?
export function strakI(s: State, x: number, y: number, w: number, h: number) {
  const r = straken(s).ruta;
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (inMap(i, j) && r[j * W + i]) return true;
  return false;
}
// hindrar ett nytt hus på rektangeln (väggarna med) ett stråk? Inte om varje väg det står på kan dras om runt det med högst
// STRAK.omvag rutors omväg till samma slags mål; aldrig på rutan framför en dörr
// reks = husets rektanglar, när huset inte är en rektangel (steg 16.3.7); x, y, w, h är då den yttre
export function strakHindrar(s: State, x: number, y: number, w: number, h: number, reks?: Rekt[]) {
  if (!(reks ?? [{ x, y, w, h }]).some(r => strakI(s, r.x, r.y, r.w, r.h))) return false;
  return !omvag(s, x, y, w, h, reks);
}
// kan stråken som rektangeln står på dras om runt den (med högst STRAK.omvag rutors omväg, aldrig rutan framför en dörr)?
export function omvag(s: State, x: number, y: number, w: number, h: number, reks?: Rekt[]) {
  const rs = reks ?? [{ x, y, w, h }], st = straken(s), inne = (i: number) => iRekt(rs, i % W, (i / W) | 0);
  const traffade = st.vagar.filter(v => v.rutor.some(inne));
  if (traffade.some(v => inne(v.dorr))) return false;
  const d = st.sok ?? sokData(s), nya = new Map<number, Map<Mal, number[]>>(); // sökdatat sparat med stråken, samma nyckel (steg 12.1.104)
  for (const v of traffade) {
    let n = nya.get(v.dorr);
    if (!n) nya.set(v.dorr, n = vagarFran(d, v.dorr, rs));
    const ny = n.get(v.mal);
    if (!ny || ny.length > v.len + STRAK.omvag) return false;
  }
  return true;
}

// en lagerplats (utanför husen) som ett stråk till något annat än lagret går igenom flyttas, som när ett hus byggs på den
// (steg 9.2.15, flyttaLager i lager.ts): en i timmen, och sakerna bärs till den nya platsen
export function lagerIStraket(s: State) {
  const st = straken(s), MAL_LAGER = MAL.indexOf('lager');
  for (const z of zonesOf(s)) {
    if (z.hus !== undefined) continue;
    const inne = (i: number) => { const x = i % W, y = (i / W) | 0; return x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h; };
    if (st.vagar.some(v => v.mal !== MAL[MAL_LAGER] && v.rutor.some(inne))) { count(s, 'lagerIStraket'); flyttaLager(s, z); return; }
  }
}
