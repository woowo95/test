import * as PIXI from 'pixi.js';
import { eldSkuggor } from './eldskugga';
import { HIGH, angarOf, angRutor, myrOf, MORKER, eldRackvidd, sakerPaMarken, BJORK, BRAND, busksort, DAY, H, HOUR, STADIER, T, VAG, W, tradArt, valjArt, ageIndex, stadium, fireHeat, eldXY, eldarOf, groundOf, isCm, kalender, snoPaMarken, leraPaMarken, LJUSKALLOR, type Ljuspunkt, living, byId, rovarPlats, faltOf, faltRuta, rutorAv, type FaltSteg } from '../sim';
import { s, ui } from './lage';
import { posOf } from './manniskor';
import { gaster } from './gaster';
import { TS, app, figurLayer, husLayer, mork, pileLayer, terrainG, world } from './scen';
import { ritaSkuggor, skuggLangd } from './skugga';
import { morkerSteg, stallNatt } from './natt';
import { MAX_FOLK, ljusIVyn } from './ljusvy';
import { vaderMork } from './nederbord';
import { DJUPNATT } from '../palett';
import { animMark, FALT_GRAVD, FALT_ORJD, FALT_ROJD, markytaLayer, ritaMark, stallMark } from './mark';
import { animBild } from './animation';
import { fortsattTrad, type Lov, stallTrad, tradBild, tradSkuggor } from './trad';
import { buskBild } from './buske';
import { ritaMyr } from './myrbild';

// marken (steg 5.1.3.1): gräs, vatten, strand, stigar, sten, lera, aska och snö ritas i pixlar i ui/mark.ts. Här bestäms
// när: hela marken när tidsåldern, isen, vattnet eller byn byts, annars bara de rutor som ändrats (stigarna, skogen, askan).
// Träden är granar i pixlar efter sitt stadium (steg 5.1.3.2 och 5.1.4.3, ui/trad.ts), ovanpå marken och sorterade söderut.
//
// Ur den långa kodkartan (steg 16.1.47):
// `drawTerrain` kollar högst en gång i sekunden (`OMRITA_MS`, också vaxter.ts) om något syns annorlunda och skickar
// kartan till ui/mark.ts; och träden till ui/trad.ts. `mix(a, b, f)` blandar två färger (foremal.ts)
mork.addChildAt(markytaLayer, mork.getChildIndex(terrainG));
// isen på sjön (steg 2.11.3, sim/is.ts): 0 = öppet vatten, 1 = tunn is (under 5 cm), 2 = tjock is
const isNiva = () => { const cm = isCm(s); return cm <= 0 ? 0 : cm < 5 ? 1 : 2; };
let drawnSig = -1, lastSigCheck = 0, lastDraw = -Infinity, drawnNyckel = '', tradNyckel = '';
// Årstiderna (steg 5.1.13): marken byter tidsålder under det första dygnet av den nya (ett år i spelet, en dag i
// verkligheten), fläck för fläck i tolv steg (OVERGANG); snön ligger efter hur mycket som ligger (vädret, i fyra steg); och
// varje björk byter löv på sin egen tid, upp till ett dygn före eller efter skiftet (räknat ur rutan)
const OVERGANG = 12, SNOSTEG = 4;
const LOVTID: Lov[] = ['kal', 'var', 'sommar', 'host'];
function markTid() {
  const k = kalender(s), dt = s.now - k.start;
  return { ny: k.ai, gammal: (k.ai + 3) % 4, frac: dt >= DAY ? 1 : Math.floor(dt / DAY * OVERGANG) / OVERGANG };
}
const snoNu = () => Math.round(snoPaMarken(s) * SNOSTEG) / SNOSTEG;
// björkens löv på rutan (x, y): tidsåldern för en tid förskjuten upp till ett dygn åt något håll, och röda höstlöv på
// ungefär var tredje björk (bildstilen)
function lovAt(x: number, y: number): Lov {
  const o = (kantHash(x + 977, y) * 2 - 1) * DAY, l = LOVTID[ageIndex(s, s.now - o)];
  return l === 'host' && kantHash(y + 313, x) < 0.3 ? 'rod' : l;
}
// marken kollas högst en gång i sekunden (datorns tid): när man snabbspolar ändras den nästan varje bildruta (steg 3.10.4)
export const OMRITA_MS = 1000;
// trädets stadium och storlek i steg: 0 = inget träd, plantan och ungträdet i fyra steg var, sedan vuxet, gammalt och torraka
const STAD = Object.fromEntries(STADIER.map((d, k) => [d.id, k]));
// bärbusken har mogna bär att plocka just nu (steg 6.5.4): då ritas bären på busken
const mognaBar = (i: number) => (sakerPaMarken(s, 'samla', i % W, Math.floor(i / W)).find(q => q.k === 'bar')?.n ?? 0) > 0; // bär som går att plocka (steg 9.2.53)
function treeLevel(g: ReturnType<typeof groundOf>, i: number) {
  const st0 = stadium(g, i), st = st0 === 'planta' && busksort(g, i) ? null : st0; // en buske med en liten planta ritas som buske (steg 10.10.8)
  return st === null ? (busksort(g, i) ? 20 + (mognaBar(i) ? 1 : 0) : 0) : st === 'planta' || st === 'ungtrad' ? 1 + STAD[st] * 4 + Math.floor(g.trees[i] * 4) : 9 + STAD[st];
}
// fältens rutor i marken (steg 16.3.28): hur rutan ser ut i varje steg av fältet
const FALT_MARK: Record<FaltSteg, number> = { roja: FALT_ORJD, bereda: FALT_ROJD, sa: FALT_GRAVD, vaxer: FALT_GRAVD, mogen: FALT_GRAVD };
function faltMark() {
  const r = new Uint8Array(W * H);
  for (const f of faltOf(s)) { const R = rutorAv(f); for (let k = 0; k < f.n; k++) r[faltRuta(f, k)] = FALT_MARK[R[k].st]; }
  return r;
}
function coverSig() {
  const g = groundOf(s); let h = 0;
  for (const f of faltOf(s)) { const R = rutorAv(f); for (let k = 0; k < f.n; k++) h = (Math.imul(h, 31) + faltRuta(f, k) * 4 + FALT_MARK[R[k].st]) | 0; } // fältens steg (steg 16.3.28)
  for (let i = 0; i < g.cover.length; i++) h = (Math.imul(h, 31) + Math.floor((1 - g.cover[i]) * 16) * 16 + treeLevel(g, i)) | 0;
  for (const a of angarOf(s)) for (const i of angRutor(a)) h = (Math.imul(h, 31) + (g.cover[i] >= HIGH ? 1 : 0)) | 0; // ängens höga gräs (steg 13.7.4)
  return h;
}
const jord = (t: number) => t === T.Gras || t === T.Skog;
// slåtterängarnas rutor (1), och en nyckel som byts när en äng märks ut eller tas bort
let angCache: { k: string; r: Uint8Array } | undefined;
function angRutorAv() {
  const k = angarOf(s).map(a => `${a.x},${a.y},${a.w},${a.h}`).join(';');
  if (angCache?.k === k) return angCache;
  const r = new Uint8Array(W * H);
  for (const a of angarOf(s)) for (const i of angRutor(a)) r[i] = 1;
  return angCache = { k, r };
}
// force: allt ställs om nu; alla: och ritas på en gång (annars det som syns först, och resten efter hand i bildrutorna)
export function drawTerrain(force = false, alla = force) {
  const ai = ageIndex(s), now = performance.now();
  const a = world.toLocal({ x: 0, y: 0 }), b = world.toLocal({ x: app.screen.width, y: app.screen.height });
  const syn = { x0: a.x, y0: a.y, x1: b.x, y1: b.y }, synR = { x0: Math.floor(a.x / 16) - 1, y0: Math.floor(a.y / 16) - 1, x1: Math.ceil(b.x / 16) + 1, y1: Math.ceil(b.y / 16) + 2 };
  let sig = drawnSig;
  if (force || now - lastSigCheck > OMRITA_MS) { lastSigCheck = now; sig = coverSig(); }
  const is = isNiva();
  const vat = (s.sjoTorr?.v ?? -1) * 4 + (s.flod?.niva ?? 0); // torkan och översvämningen: vattnet som det är nu (steg 3.8.2, 3.8.3)
  const ask = s.aska?.length ? s.aska.length * 1000 + Math.floor(s.now / (6 * HOUR)) % 1000 : 0; // det svarta efter en eldsvåda bleknar (steg 3.8.5)
  const mt = markTid(), sno = snoNu(), lera = Math.ceil(leraPaMarken(s) * 3); // den leriga stigen i tre steg (steg 16.3.23)
  const nyckel = `${s.seed}|${mt.ny}|${mt.frac}|${sno}|${is}|${vat}|${ask}|${lera}`;
  // träden ritas om när löven kan byta, var annan timme (datorns tid) inom ett dygn från ett skifte
  const k = kalender(s), nara = s.now - k.start < DAY || k.slut - s.now < DAY;
  const tNyckel = `${ai}|${sno}|${nara ? Math.floor(s.now / (2 * HOUR)) : ''}|${(s.hamlade ?? []).map(h => h.i).join(',')}`; // och när en björk hamlas (steg 9.8.16)
  if (force || (sig !== drawnSig || nyckel !== drawnNyckel || tNyckel !== tradNyckel) && now - lastDraw >= OMRITA_MS) {
    lastDraw = now; drawnSig = sig; drawnNyckel = nyckel; tradNyckel = tNyckel;
    const g = groundOf(s);
    // marken som brann nyss: mörk, och ljusare ju längre sedan (BRAND.svart dygn)
    let svart: Map<number, number> | undefined;
    for (const [i, t] of s.aska ?? []) (svart ??= new Map()).set(i, Math.max(0, 0.75 * (1 - (s.now - t) / (BRAND.svart * DAY))));
    const ang = angRutorAv(); // slåtterängen ritas tätt med högt gräs (steg 13.7.4)
    stallMark({ W, H, tiles: g.tiles, cover: g.cover, trees: g.trees, vatten: T.Vatten, sand: T.Sand, sten: T.Sten, lera: T.Lera, jord, ang: ang.r, hog: HIGH, myr: myrOf(s.seed), myrVatten: !!g.myrVatten, falt: faltMark() }, mt, sno, is, `${s.seed}|${vat}|${ang.k}|${!!g.myrVatten}`, svart, lera);
    ritaTrad(g, sno, alla ? Infinity : TRAD_MS, synR);
  } else fortsattTrad(TRAD_MS);
  ritaMark(6, alla, syn);
  ritaMyr(); // myren (steg 12.1.1, ui/myrbild.ts)
  // vågorna och stranden (steg 5.1.9.2) i den del av kartan som syns
  animMark(animBild('vagor'), a.x, a.y, b.x, b.y);
}
// träden: ett träd per ruta efter sitt stadium, och unga granar i den orörda skogskanten; högst ms millisekunder (datorns
// tid) per bildruta, det som syns (syn, i rutor) först
const TRAD_MS = 6;
function ritaTrad(g: ReturnType<typeof groundOf>, sno: number, ms: number, syn: { x0: number; y0: number; x1: number; y1: number }) {
  const tr = (i: number) => jord(g.tiles[i]) ? g.trees[i] : 0;
  const skog = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && tr(y * W + x) >= 0.5;
  const kant = (i: number) => {
    if (!jord(g.tiles[i]) || g.cover[i] < 0.85) return false;
    const x = i % W, y = (i / W) | 0;
    return skog(x - 1, y) || skog(x + 1, y) || skog(x, y - 1) || skog(x, y + 1);
  };
  const kol = new Set(s.kolnad ?? []); // de kolnade stammarna (steg 9.2.26)
  const ham = new Set((s.hamlade ?? []).map(h => h.i));
  stallTrad(figurLayer, W, H, i => {
    const x = i % W, y = (i / W) | 0, st0 = jord(g.tiles[i]) ? stadium(g, i) : null, st = st0 === 'planta' && busksort(g, i) ? null : st0; // en buske med en liten planta ritas som buske (steg 10.10.8)
    const b = st ? tradBild(st, g.trees[i], x, y, VAG.ungskog, tradArt(g, i).id === 'bjork')
      : jord(g.tiles[i]) && busksort(g, i) ? buskBild(x, y, mognaBar(i)) // busken (steg 6.5.3), en av tre former efter rutan, med bären på när de är mogna (steg 6.5.4)
      // ett ungt träd i skogskanten, med den sort som skulle slå rot där (steg 5.1.6)
      : kant(i) && kantHash(x, y) < 0.3 ? tradBild('ungtrad', VAG.ungskog + (1 - VAG.ungskog) * kantHash(y, x) * 0.7, x, y, VAG.ungskog, valjArt(s.seed, g, i, true) === BJORK) : null;
    if (b?.bjork) b.lov = lovAt(x, y);
    if (b && st === 'torraka' && kol.has(i)) b.kol = true;
    if (b && ham.has(i)) b.hamlad = true; // den hamlade björken (steg 9.8.16)
    return b;
  }, sno, ms, syn);
}
function kantHash(x: number, y: number) {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ 610;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
// mörkret och eldens sken
// (steg 5.1.1.4, 5.1.7.2): paletten ett steg mörkare i skymningen, två på natten och tre mitt i natten (morkerSteg i ui/natt.ts), och ljuset runt varje eld (ui/natt.ts)
// Molnen och regnet gör skymningen och natten mörkare på samma sätt, en del av ett steg (vaderMork i ui/nederbord.ts, steg 5.5.1); på dagen inte (steg 10.2.20)
// skenet och arbetsljuset är samma cirkel (steg 12.1.169): skenet ritas med ljusets räckvidd i simuleringen (eldRackvidd och
// LJUSKALLOR i sim/ljus.ts), tonar ut mot kanten (natt.ts) och fortsätter svagt MORKER.skenUt av räckvidden utanför den (steg
// 12.1.172), där ljuset inte räcker att arbeta i. Det man ser upplyst är det folk kan arbeta i
const FOLK_LJUS = 1.5; // ljuset kring en människa så många rutor (steg 9.2.69)
const FACKEL_FLADDER = 0.04; // alla sken fladdrar så här mycket (steg 10.2.99)
// skimret (steg 11.1.68): lugnt, med litet utslag och långsam takt, och samma för elden och facklan. Det krymper bara skenet, så
// att det aldrig når utanför räckvidden
const skimmer = (t: number, x: number, y: number) => 1 - FACKEL_FLADDER * (1 + Math.sin(t / 180 + x * 7 + y * 3) * Math.sin(t / 75 + x)) / 2;
export function drawNight(t: number) {
  // på dagen är kartan ljus överallt (steg 10.2.20): vädret gör bara skymningen och natten mörkare. Förut gjorde en mulen himmel
  // (0,5 steg, avrundat till ett helt) hela kartan till skymning mitt på dagen
  const klocka = morkerSteg(t), m = klocka > 0 ? klocka + vaderMork(t) : 0, eldar: { x: number; y: number; r: number; k: number }[] = [], facklor: { x: number; y: number }[] = [], lagereldar: { x: number; y: number }[] = [];
  if (m > 0) for (const e of eldarOf(s)) { // varje lägereld lyser (steg 4.5.6.8)
    const I = fireHeat(s, e), r = eldRackvidd(s, e); // samma räckvidd som arbetsljuset (LJUSKALLOR.eld)
    if (!r) continue;
    const f = eldXY(s, e); lagereldar.push({ x: f.x + 0.5, y: f.y + 0.5 });
    eldar.push({ x: f.x * TS + TS / 2, y: f.y * TS + TS / 2, r: TS * r * (1 + MORKER.skenUt) * (I > 0 ? skimmer(t, f.x, f.y) : 1), k: -1 }); // negativ: skenets kurva (natt.ts), samma för alla ljuskällor (steg 12.1.176)
  }
  // facklorna och de andra ljuskällorna (steg 6.3.6–6.3.8, LJUSKALLOR i sim/ljus.ts); elden har sitt sken ovan. Varje rad i
  // registret, också de som kommer senare, tonar ut med samma kurva efter sin räckvidd, utan egen kant eller eget raster (steg 12.1.176)
  // (en fackla som någon bär lyser där bäraren syns i bilden, steg 10.2.19)
  // (steg 10.2.99: facklan lyser som en liten eld, större än människans cirkel, i eldens form och fladdrande)
  if (m > 0) for (const [n, k] of Object.entries(LJUSKALLOR)) if (n !== 'eld') for (const l of k.kallor(s) as Ljuspunkt[]) { const q = l.bar !== undefined ? synsVid(l.bar) ?? l : l, fl = skimmer(t, q.x, q.y); facklor.push(q); eldar.push({ x: q.x * TS, y: q.y * TS, r: TS * l.r * (1 + MORKER.skenUt) * fl, k: -1 }); }
  // ljuset kring människorna (steg 9.2.69): bara i bilden; den som bär en fackla har facklans ljus
  // (där var och en syns i bilden, inte där hen står i slutet av slaget, steg 10.2.19)
  // alla människor på kartan, byborna och gästerna (rövarna, handlaren, främlingen; steg 10.2.99); de vars cirkel syns på skärmen skickas (ljusIVyn, steg 16.3.398)
  const folk = m > 0 ? [...living(s).map(posOf), ...gaster(t)].filter(p => !facklor.some(e => Math.hypot(e.x - p.x, e.y - p.y) < 1)).map(p => ({ x: p.x * TS, y: p.y * TS - TS * 0.4, r: TS * FOLK_LJUS })) : [];
  // eldens skuggor (steg 12.3.2, ui/eldskugga.ts): lägereldarna, som står först bland eldarna, kastar skuggor bakom väggar och stammar
  const skuggor = m > 0 && lagereldar.length ? eldSkuggor(s, lagereldar) : undefined;
  const a = world.toLocal({ x: 0, y: 0 }), b = world.toLocal({ x: app.screen.width, y: app.screen.height }); // den synliga delen (steg 16.1.13)
  const vy = { x0: a.x, y0: a.y, x1: b.x, y1: b.y };
  stallNatt(mork, world, Math.min(DJUPNATT, m), ljusIVyn(eldar, lagereldar.length, vy), ljusIVyn(folk, 0, vy, MAX_FOLK), skuggor);
}
// skuggorna på marken och golven (steg 5.1.8, ui/skugga.ts): träden, folket, djuren, stationerna, sakerna och väggarna.
// Efter att allt annat ställts på plats i bildrutan
export function drawSkuggor() {
  tradSkuggor(skuggLangd());
  ritaSkuggor(app.renderer as PIXI.Renderer, world, [pileLayer, figurLayer], [markytaLayer, husLayer], W * TS, H * TS);
}
// där personen med id syns i bilden: en bybo där bilden visar hen (posOf), en rövare eller annan gäst efter sin sparade väg
function synsVid(id: number) {
  const p = byId(s, id);
  if (!p) return undefined;
  return p.gast ? rovarPlats(p, ui.nu) : posOf(p);
}
