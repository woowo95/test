import { iVattnetNu } from './sjo';
import { NARA } from './nara';
import { tingOf } from './agande';
import { straken } from './strak';
import { bynsMitt, utanforByn } from './omrade';
import { freeTools, ledigtTing } from './agande';
import { BEDRIFT, budTillfalle, count, forstaGang, gjort, living, log, minnasFor } from './folk';
import { wearUsed } from './redskap';
import { garAttNa, tingNas, allows, amountOf, capacity, laggPaRutan, lagerFulltFor, overflow, type Zone } from './lager';
import { arbetsRuta, groundOf, isForest, stationensRutor, tileOf } from './mark';
import { FOREST, Ground } from './vag';
import { stadium, stadiumAv } from './trad';
import { pickNarmaste } from './slump';
import { Act, DAY, H, HOUR, HOUR_S, Person, SEC, State, Stock, Task, W, inMap } from './typer';
import { iFraga } from './fraga';
import { bitAt, bitsOf, housesOf, iHusRek, type Rek } from './byggnad';
import { ACTS, SNABBARE, redskapTal } from './handlingar';
import { workRate } from './ekonomi';
import { kroppFart } from './gang';
import { kunnaFart } from './kunna';
import { balans } from './balans';
import { ODLING, faltBrist, faltOf, faltRuta } from './odling';
import { stubbeOn, stubbRutor } from './stubbar';
import { arBuske, tabortBuske } from './buskar';
import { husArbete, stubbDel } from './husarbete';
import { heligRuta } from './kultlatt';
import { LAG_SKOG, lagGaller } from './lagar';
import { tradFallt, varnaVikt } from './seder';
import { isKlar, storlekAv, type Station } from './stationer';
export { stubbeOn, stubbRutor };

// ---------- skog: fälla träd, hugga ved, flinta och yxa ----------
// Utan yxa kan invånarna bara samla grenar på marken. Med en flintyxa kan de fälla träd.
// Ett fällt träd blir en liggande stam som sedan huggs till ved, och då blir det grenar också.
// Balanstal (regel 8): vad ett träd ger, hur lång tid det tar att fälla, och vilket träd man väljer. Hur många yxor byn vill
// ha och hur många som får bygga står i REDSKAP (redskap.ts)
export const SKOG = balans('skog', {
  stamVed: 6, // ett vuxet träd ger så här mycket trä ...
  stamGrenar: 5, // ... och så här många grenar
  virkeVed: 2, // ett virke (steg 4.5.5.2) tar så här mycket av stammens trä
  fallTim: 0.1, // så många timmar tar det att fälla ett träd, delat med SNABBARE: fyra minuter (steg 2.3.8; 48 minuter förut)
  fallMin: 0.5, // ett litet träd fälls fortare, men aldrig på mindre än så här stor del av tiden
  stubbeDygn: 8, // en stubbe ruttnar bort efter så här många dygn (år i spelet)
  stubbeMin: 15, // minuter att gräva bort en stubbe för hand (steg 6.5.7) ...
  stubbeSpade: 2 / 15, // ... och så här stor del av tiden med benspaden: två minuter
  stubbeStor: 0.75, // en stubbe efter ett träd som gav minst så här stor del av ett fullvuxet träds trä ger 2 trä, annars 1
  tradMin: 0.95, // ett träd att fälla är minst så här stort (0 till 1) ...
  sokR: 22, // ... och står högst så här många rutor från lägret, i en cirkel (steg 9.2.82), så att det kala växer ut som en ring
  urval: 5, // man väljer slumpat bland de så här många närmaste träden
  forstaTanke: 0.1, // den som fäller byns första träd mår så här mycket bättre i forstaTankeTim timmar
  forstaTankeTim: 12,
});
// rutan ligger inom radien där träd fälls (steg 9.2.82): en cirkel kring lägret
export const iFallRadien = (f: { x: number; y: number }, x: number, y: number) => (x - f.x) ** 2 + (y - f.y) ** 2 <= SKOG.sokR ** 2;
export const stocks = (s: State) => (s.stockar ??= []);
const FALL_TID = SKOG.fallTim * HOUR / SNABBARE; // så lång tid det tar att fälla ett träd
// hur lång tid det tar att fälla trädet på ruta i: ett litet träd fälls fortare
export const fallTid = (s: State, i: number) => FALL_TID * Math.max(SKOG.fallMin, groundOf(s).trees[i]);

// rutorna med vuxna träd som ska fällas för att något ska ligga där: lagerplatserna som lagts i skogen och fälten som
// röjs, de rutor som inte är röjda än (steg 3.6.9)
// träden vars krona når in över huset h (steg 9.2.49): kronan reser sig uppåt från stammen, en rad för ett vuxet träd, två för
// ett gammalt och tre för ett jätteträd, så ett träd under huset kan skugga in över det fast stammen står utanför väggen.
// Kronan räknas över husets rektanglar (steg 16.3.32): ett träd under en rektangel vars krona når in i den, också i ett L:s tomma
// hörn, men inte ett träd vars krona bara når in i det tomma hörnet
const KRONA: Record<string, number> = { vuxet: 1, gammalt: 2, jatte: 3, torraka: 1 };
export function kronaOver(s: State, h: { x: number; y: number; w: number; h: number; rek?: Rek[] }) {
  const g = groundOf(s), ut: number[] = [], rek = h.rek?.length ? h.rek : [h];
  const inne = (x: number, y: number) => rek.some(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
  for (const r of rek) for (let y = r.y + r.h; y <= r.y + r.h + 3; y++) for (let x = r.x; x < r.x + r.w; x++) {
    if (!inMap(x, y) || inne(x, y)) continue; // (en stam i huset finns inte: den står i en annan rektangel)
    const i = y * W + x, st = g.trees[i] >= FOREST ? stadium(g, i) : null;
    if (st && y - (KRONA[st] ?? 0) < r.y + r.h && !ut.includes(i)) ut.push(i);
  }
  return ut;
}
// där vattnet står i en översvämning går inget att fälla, röja eller gräva förrän det sjunkit undan, som bygget (buildJob i bygg.ts)
const underVatten = (s: State, i: number) => !!s.flod && iVattnetNu(s, i);
// där träd ska fällas: lagerplatser och fält som röjs, stationer ute, runt husen och gångstråken. Platserna (en lista med rutor
// per lagerplats, fält, station, hus och stråk) är alla rutor som ska vara fria från träd, med eller utan träd
function rojPlatser(s: State) {
  const pl: number[][] = [], ram = (x0: number, y0: number, x1: number, y1: number) => { const r: number[] = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inMap(x, y)) r.push(y * W + x); return r; };
  for (const z of s.lagren ?? []) if (z.rojs && z.hus === undefined) pl.push(ram(z.x, z.y, z.x + z.w - 1, z.y + z.h - 1));
  for (const f of faltOf(s)) { const r: number[] = []; for (let k = 0; k < f.n; k++) if (rutorAv(f)[k].st === 'roja') r.push(faltRuta(f, k)); if (r.length) pl.push(r); } // rutorna som ska röjas (steg 9.7.1)
  // rutan runt en station ute (steg 9.2.49), och dess egna rutor om den flyttats till en plats med träd. Medan den byggs fälls träden på
  // dess egna rutor av den som bygger (stationHinder, steg 16.3.647)
  for (const t of s.stationer ?? []) if (!t.inne) {
    const { w, h } = storlekAv(t), r = ram(t.x - 1, t.y - 1, t.x + w, t.y + h), egna = isKlar(t) ? undefined : new Set(stationensRutor(t));
    pl.push(egna ? r.filter(i => !egna.has(i)) : r);
  }
  // träden runt husen (steg 9.2.49): en ruta fri från träd runt varje byggnad, och de träd vars krona når in över ett hus (kronaOver)
  // Varje ruta räknas en gång per plats (steg 12.1.222): ett träd på raden under huset finns både i ramen och under kronorna
  for (const h of housesOf(s)) pl.push([...new Set([...h.rek.flatMap(r => ram(r.x - 1, r.y - 1, r.x + r.w, r.y + r.h)), ...kronaOver(s, h)])]); // (en ram runt varje rektangel, steg 16.3.4)
  // ett träd som står i ett gångstråk fälls (steg 9.2.35, strak.ts)
  for (const v of straken(s).vagar) pl.push(v.rutor);
  return pl;
}
// det som står i vägen på rutorna för en station ute som byggs (steg 16.3.647): de vuxna träden, och stammarna som ligger där. Den som
// bygger fäller och hugger dem först, som när ett hus byggs (buildJob i bygg.ts)
export function stationHinder(s: State, t: Station): { trad: number[]; stammar: Stock[] } {
  if (t.inne || isKlar(t)) return { trad: [], stammar: [] };
  const g = groundOf(s), r = stationensRutor(t);
  return { trad: r.filter(i => g.trees[i] >= FOREST), stammar: stocks(s).filter(k => k.ved > 0 && r.includes(tileOf(k.x, k.y)) && stamNas(s, k)) };
}
export const harHinder = (s: State, t: Station) => { const h = stationHinder(s, t); return h.trad.length + h.stammar.length > 0; };
// det av hindren p kan ta bort nu, med en ledig yxa: det närmaste trädet som ingen annan fäller, sedan en stam som ingen annan tar hand om
export function hinderAttTa(s: State, p: Person, t: Station): { trad: number } | { stam: Stock } | undefined {
  const h = stationHinder(s, t);
  if (h.trad.length + h.stammar.length === 0 || freeTools(s, p, 'yxa') <= 0) return undefined;
  const tagna = fellingTiles(s, p), avst = (i: number) => Math.hypot(i % W + 0.5 - p.x, Math.floor(i / W) + 0.5 - p.y);
  const fria = varnaVikt(s, p, 'falla') > 0 ? h.trad.filter(i => !tagna.has(i) && !underVatten(s, i)) : []; // (den som aldrig fäller lämnar trädet, steg 16.3.323)
  if (fria.length) return { trad: fria.reduce((a, b) => avst(b) < avst(a) ? b : a) };
  const tas = new Set(living(s).filter(q => q !== p && q.task && q.task.act in STAM_GER).map(q => q.task!.ref));
  const stam = h.stammar.find(k => !tas.has(k.id));
  return stam && { stam };
}
// arbetet i ms som är kvar med träden på en stations rutor, som husArbete räknar dem i ett hus
export const hinderTid = (s: State, t: Station) => stationHinder(s, t).trad.reduce((n, i) => n + Math.max(0, fallTid(s, i) - (s.halvfallt?.[i] ?? 0)), 0);
// rutorna under de stationer ute som byggs: träden och stammarna där ska bort ändå, som där ett hus ska stå
const stationsBygget = (s: State) => new Set((s.stationer ?? []).filter(t => !t.inne && !isKlar(t)).flatMap(stationensRutor));
export function skaRojas(s: State) {
  const g = groundOf(s), sett = new Set<number>(), ut: number[] = [];
  for (const r of rojPlatser(s)) for (const i of r) if (g.trees[i] >= FOREST && !sett.has(i)) { sett.add(i); ut.push(i); }
  return ut;
}
// bristen i projektet rojning (steg 12.1.174): hur stor del av en plats som har träd kvar, den plats där mest är kvar
export const rojBrist = (s: State) => tradKvar(s).b;
// det som står kvar på en plats (steg 16.3.686): bristen b det ger, hur många träd, buskar eller stubbar det är (n) och hur många
// timmar vart och ett tar (tim). Projekten rojning och stubbe räknar bristen och kostnaden på samma plats: den med störst brist, och
// bland lika den med minst kvar
export interface PlatsKvar { b: number; n: number; tim: number }
const mest = (pl: PlatsKvar[]) => pl.reduce((a, q) => q.b > a.b || q.b === a.b && q.b > 0 && q.n * q.tim < a.n * a.tim ? q : a, { b: 0, n: 0, tim: 0 });
function tradKvar(s: State) {
  const g = groundOf(s);
  return mest(rojPlatser(s).filter(r => r.length).map(r => { const n = r.filter(i => g.trees[i] >= FOREST).length; return { b: n / r.length, n, tim: SKOG.fallTim }; }));
}
// det som ska röjas på platsen där mest är kvar: träden, slyet i stråken eller buskarna
export const rojKvar = (s: State): PlatsKvar => iFraga(s, 'rojKvar', () => mest([tradKvar(s), slyKvar(s), buskKvar(s)]));
// rutan i gångstråken tas i tur och ordning (steg 9.2.35 och 16.3.278): rutan framför en dörr först, sedan resten av stråken
const STRAK_FORE = 1000; // så många rutors väg går en ruta i turen före nästa: längre än kartan är bred
// trädet att fälla först av dem som ska röjas: framför dörrarna, sedan i resten av stråken, där folk går varje dag, sedan de andra,
// och bland lika det närmast byn. taken = rutorna där någon annan redan fäller
function rojTrad(s: State, taken: Set<number>) {
  const strak = straken(s).ruta; let best = -1, bd = Infinity; // ruta: 2 framför en dörr, 1 i resten av stråket, 0 utanför
  for (const i of skaRojas(s)) { const d = utanforByn(s, i % W, Math.floor(i / W)) - strak[i] * STRAK_FORE; if (!taken.has(i) && d < bd && !underVatten(s, i)) { bd = d; best = i; } }
  return best;
}
// trädet att fälla på en plats som röjs, som ingen annan fäller (projektet rojning i projekt.ts)
export function rojSpot(s: State, p: Person) {
  const best = rojTrad(s, fellingTiles(s, p));
  return best < 0 ? undefined : { x: (best % W) + 0.5, y: Math.floor(best / W) + 0.5, i: best };
}
// slyet i gångstråken (steg 13.8.16): en buske, en planta eller ett ungträd som står i ett stråk röjs av projektet Röjning som träden
// där (9.2.35), utan yxa och på lika lång tid som en fältruta. Först framför dörrarna, sedan närmast byn
export const arSly = (g: Ground, i: number) => (g.trees[i] > 0 && g.trees[i] < FOREST) || arBuske(g, i);
// buskarna där något ska stå (steg 16.3.202): på en husplats (eller en annan ruta som byggs) väger busken som bygget den står i
// vägen för, som stubben (stubbHinder), och i en lagerplats som träden där (rojBrist), efter hur stor del av platsen som har buskar.
// Under en station tar den som ställer dit den bort busken (stationPaMarken i mark.ts), och på ett fält röjs den med fältet
function buskPlatser(s: State) {
  const g = groundOf(s), ut: { b: number; rutor: number[] }[] = [], bygge = new Map<number, number[]>();
  for (const q of bitsOf(s)) if (q.b < 1) { // en färdig del hindras inte, och under en vägg går busken inte att nå
    const i = q.y * W + q.x; if (!arBuske(g, i)) continue;
    const r = q.hus === undefined ? undefined : bygge.get(q.hus);
    if (r) { r.push(i); continue; }
    const rutor = [i]; ut.push({ b: 1, rutor }); if (q.hus !== undefined) bygge.set(q.hus, rutor); // huset är en plats, och en bit utan hus är sin egen
  }
  for (const z of s.lagren ?? []) {
    const rutor: number[] = [];
    for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) if (inMap(x, y) && arBuske(g, y * W + x)) rutor.push(y * W + x);
    if (rutor.length) ut.push({ b: rutor.length / (z.w * z.h), rutor });
  }
  return ut;
}
export function buskHinder(s: State): Map<number, number> {
  const ut = new Map<number, number>();
  for (const { b, rutor } of buskPlatser(s)) for (const i of rutor) ut.set(i, Math.max(ut.get(i) ?? 0, b));
  return ut;
}
const buskKvar = (s: State) => mest(buskPlatser(s).map(q => ({ b: q.b, n: q.rutor.length, tim: ODLING.rojaMin / 60 })));
export const buskBrist = (s: State) => buskKvar(s).b;
// slyet att röja: en buske där något ska stå när den bristen är störst (den med kortast väg per brist), annars slyet i stråken
export function slySpot(s: State, p: Person): { x: number; y: number; i: number; hinder?: true } | undefined {
  const buskar = buskHinder(s), strak = () => strakSly(s, p);
  if (!buskar.size) return strak();
  const taken = rojs(s, p); let best = -1, bd = Infinity, bb = 0;
  for (const [i, b] of buskar) { bb = Math.max(bb, b); if (taken.has(i) || underVatten(s, i)) continue; const d = utanforByn(s, i % W, Math.floor(i / W)) / b; if (d < bd) { bd = d; best = i; } }
  const hinder = best < 0 ? undefined : { x: (best % W) + 0.5, y: Math.floor(best / W) + 0.5, i: best, hinder: true as const };
  return bb >= slyBrist(s) ? hinder ?? strak() : strak() ?? hinder;
}
// rutorna där någon annan än utom håller på att röja sly
const rojs = (s: State, utom: Person) => new Set(living(s).filter(q => q !== utom && q.task?.act === 'rojaSly').map(q => arbetsRuta(q.task!)));
function strakSly(s: State, p: Person) {
  const g = groundOf(s), st = straken(s), taken = rojs(s, p);
  let best = -1, bd = Infinity;
  for (const v of st.vagar) for (const i of v.rutor) {
    if (!arSly(g, i) || taken.has(i) || underVatten(s, i)) continue;
    const d = utanforByn(s, i % W, Math.floor(i / W)) - (st.ruta[i] === 2 ? STRAK_FORE : 0);
    if (d < bd) { bd = d; best = i; }
  }
  return best < 0 ? undefined : { x: (best % W) + 0.5, y: Math.floor(best / W) + 0.5, i: best };
}
// hur stor del av stråkens rutor som har något i vägen (bristen i projekten rojning och stubbe, som rojBrist), och hur många de är
function strakBrist(s: State, iVagen: (i: number) => boolean) {
  const r = straken(s).ruta; let n = 0, v = 0;
  for (let i = 0; i < r.length; i++) if (r[i]) { n++; if (iVagen(i)) v++; }
  return { b: n ? v / n : 0, n: v };
}
const slyKvar = (s: State): PlatsKvar => { const g = groundOf(s); return { ...strakBrist(s, i => arSly(g, i)), tim: ODLING.rojaMin / 60 }; };
export const slyBrist = (s: State) => slyKvar(s).b;
// slyet är röjt: plantan, ungträdet och busken är borta
export function slyRojt(s: State, x: number, y: number) {
  const g = groundOf(s), i = tileOf(x, y);
  if (g.trees[i] < FOREST) g.trees[i] = 0;
  tabortBuske(g, i);
  count(s, 'slyRojt');
}
// rutorna där någon annan än utom håller på att fälla ett träd
export const fellingTiles = (s: State, utom: Person) => new Set(living(s).filter(q => q !== utom && q.task?.act === 'falla').map(q => arbetsRuta(q.task!)));
// närmaste vuxna träd att fälla, helst i skogskanten nära byn (p väljer med sin egen slumpföljd)
const LUND_R = 4; // så många rutor runt en helig plats är den heliga lunden (budet, steg 8.6.6)
export function treeSpot(s: State, taken: Set<number>, p: Person): { x: number; y: number } | undefined {
  const c = tradVal(s, taken, p);
  if (!c.length) return undefined;
  const i = c.length > 1 || !c[0]!.forst ? pickNarmaste(s, c, SKOG.urval, 'val', p).i : c[0]!.i;
  return { x: (i % W) + 0.5, y: Math.floor(i / W) + 0.5 };
}
// finns det ett träd p kan fälla (utan att välja det, så ingen slump dras)
export const finnsTrad = (s: State, taken: Set<number>, p: Person) => tradVal(s, taken, p).length > 0;
// träden p kan fälla, det närmaste först. Ett träd som går före de andra (forst) står ensamt
function tradVal(s: State, taken: Set<number>, p: Person): { i: number; d: number; forst?: true }[] {
  const g = groundOf(s), f = bynsMitt(s);
  // först träden där ett hus ska stå: de måste bort ändå, och stockarna blir husets väggar. Sedan träden på en lagerplats
  // och ett fält som röjs (steg 3.6.9): där fälls de först, och de blir trä
  let site = -1, sd = Infinity;
  const prova = (i: number) => { if (g.trees[i] >= FOREST && !taken.has(i) && !underVatten(s, i)) { const d = utanforByn(s, i % W, Math.floor(i / W)); if (d < sd) { sd = d; site = i; } } };
  if (g.built) for (let i = 0; i < W * H; i++) if (g.built[i]) prova(i);
  for (const i of stationsBygget(s)) prova(i); // och där en station ute byggs (steg 16.3.647)
  if (site < 0) site = rojTrad(s, taken); // i samma ordning som röjningen (steg 16.3.278)
  if (site >= 0) return [{ i: site, d: sd, forst: true }];
  // sedan ett träd som någon har börjat fälla (paborjat.ts): det närmaste
  let half = -1, hd = Infinity;
  for (const k in s.halvfallt ?? {}) { const i = +k, d = utanforByn(s, i % W, Math.floor(i / W)); if (isForest(s, i) && !taken.has(i) && d < hd && !underVatten(s, i)) { hd = d; half = i; } }
  if (half >= 0) return [{ i: half, d: hd, forst: true }];
  const c: { i: number; d: number }[] = [], skogsfred = lagGaller(s, 'skogsfred'), lund = !!s.heliga?.length && budTillfalle(s, 'falla', p);
  for (let y = Math.max(0, f.y - SKOG.sokR); y < Math.min(H, f.y + SKOG.sokR + 1); y++) for (let x = Math.max(0, f.x - SKOG.sokR); x < Math.min(W, f.x + SKOG.sokR + 1); x++) {
    if (!iFallRadien(f, x, y)) continue;
    const i = y * W + x;
    if (g.trees[i] < SKOG.tradMin || taken.has(i) || underVatten(s, i) || s.hamlade?.some(h => h.i === i)) continue; // det hamlade trädet fälls inte (steg 9.8.16)
    if (skogsfred && utanforByn(s, x, y) <= LAG_SKOG) continue; // lagen om skogen (steg 8.4.1)
    if (s.heliga?.length && (heligRuta(s, x, y) || lund && s.heliga.some(h => h.tro === p.tro && !h.skandad && Math.hypot(h.x - x, h.y - y) <= LUND_R))) continue; // den heliga platsen fälls inte (steg 8.5.5), och inte lunden runt den om budet säger så (steg 8.6.6)
    c.push({ i, d: utanforByn(s, x, y) });
  }
  return c.sort((a, b) => a.d - b.d);
}
// stammen som ett träd på ruta i blir när det fälls: trä och grenar efter hur stort trädet är och dess stadium (steg 5.1.4.4)
export function stamAv(g: Ground, i: number) {
  const st = stadium(g, i), d = st ? stadiumAv(st) : { stam: 1, grenar: 1 }, size = g.trees[i];
  return { ved: Math.round(SKOG.stamVed * size * d.stam), grenar: Math.round(SKOG.stamGrenar * size * d.grenar) };
}
// stockens längd i bilden (0–2, efter träet), som kartan ritar den (ui/foremal.ts), och rutorna bilden täcker: foten på
// stockens ruta och kronan åt höger, 1–3 rutor lång och upp i raden ovanför (steg 9.2.86)
export const stockLangd = (ved: number) => ved <= 3 ? 0 : ved <= 7 ? 1 : 2;
export function stockRutor(k: Stock) {
  const x0 = Math.floor(k.x), y0 = Math.floor(k.y), r: number[] = [];
  for (let y = y0 - 1; y <= y0; y++) for (let x = x0; x <= x0 + stockLangd(k.ved) + 1; x++) if (inMap(x, y)) r.push(y * W + x);
  return r;
}
// ligger stockens krona över ett färdigt hus? Den huggs då före alla andra stockar och före nästa fällning
export function overHus(s: State, k: Stock) {
  const hus = housesOf(s).filter(h => h.klar);
  return hus.length > 0 && stockRutor(k).some(i => { const x = i % W, y = Math.floor(i / W); return hus.some(h => iHusRek(h, x, y)); });
}
// stammarna som går att ta hand om: inte de som ligger där ingen når dem, i en översvämning eller ett stängt rum (garAttNa i lager.ts). Det som är på väg in
// (stockLager), det som väljs och det som huggs frågar alla här. En stam som ligger på en ruta ingen kan stå på, som en vägg, tas från rutan
// bredvid (steg 16.3.550)
const stamNas = (s: State, k: Stock) => garAttNa(s, k.x, k.y) || GRANNAR.some(([dx, dy]) => inMap(k.x + dx, k.y + dy) && garAttNa(s, k.x + dx, k.y + dy));
const GRANNAR = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]] as const;
export const stockarNas = (s: State) => stocks(s).filter(k => stamNas(s, k));
export const stockOverHus = (s: State) => stockarNas(s).find(k => k.ved > 0 && overHus(s, k));
// stammen p själv fällt och som inte är huggen än (steg 9.2.87): hela trädet tas om hand innan nästa fälls
// den fällda stammen blir virke när byn saknar det och stammen räcker, annars ved: valet för alla som tar hand om en stam (steg 13.10.26)
export const stamTill = (s: State, k: Stock): 'klyva' | 'hugga' => k.ved >= SKOG.virkeVed && amountOf(s, 'virke') < virkeKrok.mal(s) ? 'klyva' : 'hugga';
export const virkeKrok: { mal: (s: State) => number } = { mal: () => 0 }; // bufferten (sätts av forradsmal.ts)
export const egenStock = (s: State, p: Person) => stockarNas(s).find(k => k.ved > 0 && k.av === p.id);
// det som ligger i de fällda stammarna i byn, i hela saker (steg 16.3.136): veden och virket som kan klyvas ur dem. Det räknas som
// lager på väg i förrådsmålen (paVag i forradsmal.ts), så att värdet av att fälla ett nytt träd sjunker av sig självt genom bristen
// medan stammarna ligger. Samma trä räknas i båda: stammen blir det byn saknar (stamTill). utom: stammar någon redan tar hand om
export function stockLager(s: State, utom?: (k: Stock) => boolean): Record<string, number> {
  let ved = 0, virke = 0;
  for (const k of stockarNas(s)) {
    if (!(k.ved > 0) || utanforByn(s, k.x, k.y) > 0 || utom?.(k)) continue;
    ved += Math.floor(k.ved + 1e-9); virke += Math.floor(k.ved / SKOG.virkeVed + 1e-9);
  }
  return { ved, virke };
}
// Stock och träd väger lika (steg 16.3.293): vad en stam ger per timme i hela saker (ved när den huggs, virke när den klyvs) för p,
// med gången dit, alla turerna hem med det p orkar bära, klyvningen eller huggandet och, för ett träd som står, fällningen.
// ved och grenar = det som finns i stammen, fall = fällningens tid i ms (0 för en stam som redan ligger). Bördan på en tur är
// saken och grenarna som följer med den (grenarMed i steg.ts). Hem är byns mitt, dit veden bärs
export const grenarKrok: { med: (s: State) => number } = { med: () => 1 }; // den del av grenarna som följer med (sätts av steg.ts)
// Det en stam ger: en rad per handling, med hur mycket av stammens trä en sak tar (tra) och om bara hela saker räknas (hel: virket
// kluvs bara ur en stam som räcker till ett, finnsKlyvStam). Saken är det handlingen ger (ger i ACTS)
export type StamAct = 'hugga' | 'klyva';
const STAM_GER: Record<StamAct, { tra: number; hel?: true }> = { hugga: { tra: 1 }, klyva: { tra: SKOG.virkeVed, hel: true } };
const stamSaker = (act: StamAct, ved: number) => { const r = STAM_GER[act]; return r.hel ? Math.floor(ved / r.tra + 1e-9) : ved / r.tra; };
// så många saker stammen turen t arbetar med har kvar att ge; undefined för ett arbete utan stam
export function stamHar(s: State, t: Task) { return t.act in STAM_GER ? stamSaker(t.act as StamAct, stocks(s).find(k => k.id === t.ref)?.ved ?? 0) : undefined; }
export function stamTakt(s: State, p: Person, act: StamAct, ved: number, grenar: number, x: number, y: number, fall = 0) {
  const n = stamSaker(act, ved);
  if (n <= 0) return 0;
  const yxa = ledigtTing(s, p, 'yxa')?.k, rad = yxa ? ACTS[act].redskap?.[yxa] : undefined;
  const takt = workRate(s, p, act) * (rad?.ger ?? 1) * (ACTS[act].takt ?? 1); // saker i sekunden (arbetsTakt i steg.ts)
  const sak = ACTS[act].ger!, gren = grenarKrok.med(s) * (grenar / ved) * STAM_GER[act].tra; // grenarna per sak
  const bar = Math.max(1, Math.floor(iBorda(sak, capacity(s, p), 0, viktOf(sak) + gren * viktOf('grenar')) + 1e-9)), turer = Math.ceil(n / bar - 1e-9);
  const hem = bynsMitt(s), v = kroppFart(p, s.now);
  const gang = (Math.hypot(x - p.x, y - p.y) + (2 * turer - 1) * Math.hypot(x - hem.x - 0.5, y - hem.y - 0.5)) / v; // sekunder
  const tid = gang + n / Math.max(1e-9, takt) + (fall > 0 ? fall / SEC / redskapTal('falla', yxa).fart / kunnaFart(s, p, 'falla', yxa) : 0);
  return n / tid * HOUR_S;
}
// den liggande stam p helst tar hand om: den över ett färdigt hus och den p själv fällt först (steg 9.2.86, 9.2.87), sedan de där
// ett hus ska stå, och annars den som ger mest per timme (stamTakt)
const nearestStock = (s: State, p?: Person, act: StamAct = 'hugga') => {
  const over = stockOverHus(s) ?? (p && egenStock(s, p));
  if (over) return over;
  const b = groundOf(s).built, bygge = stationsBygget(s), kvar = stockarNas(s).filter(k => stamSaker(act, k.ved) > 0);
  const site = kvar.filter(k => b?.[tileOf(k.x, k.y)] || bygge.has(tileOf(k.x, k.y))); // stammarna där huset eller stationen ska stå först
  if (site.length || !p) return (site.length ? site : kvar).sort((a, c) => utanforByn(s, a.x, a.y) - utanforByn(s, c.x, c.y))[0];
  let best: Stock | undefined, bv = -1;
  for (const k of kvar) { const t = stamTakt(s, p, act, k.ved, k.grenar, k.x, k.y); if (t > bv) { bv = t; best = k; } }
  return best;
};
// stammen att ta hand om eller trädet att fälla (steg 16.3.293): det som ger mest ved eller virke per timme vinner, och ingen av dem
// går först. Trädets poäng gångras med hur gärna p fäller (varnaVikt, steg 16.3.323). Stammen över ett färdigt hus och den p själv fällt tas om hand före nästa fällning (steg 9.2.86, 9.2.87)
export function stamEllerTrad(s: State, p: Person, act: StamAct): { stam: Stock } | { trad: { x: number; y: number } } | undefined {
  const k = nearestStock(s, p, act);
  if (k && (k === stockOverHus(s) || k === egenStock(s, p))) return { stam: k };
  const w = varnaVikt(s, p, 'falla'), t = w > 0 ? treeSpot(s, fellingTiles(s, p), p) : undefined;
  if (!t) return k && { stam: k };
  if (!k) return { trad: t };
  const i = tileOf(t.x, t.y), st = stamAv(groundOf(s), i), tradT = w * stamTakt(s, p, act, st.ved, st.grenar, t.x, t.y, fallTid(s, i));
  return stamTakt(s, p, act, k.ved, k.grenar, k.x, k.y) >= tradT ? { stam: k } : { trad: t };
}

// timmarna en ved tar för p med yxan, med gången, turerna hem och fällningen när trädet står (steg 16.3.650): stammen eller trädet p
// skulle ta (axeTask). undefined utan en ledig yxa eller något att hugga
export function vedTimmar(s: State, p: Person): number | undefined {
  const v = freeTools(s, p, 'yxa') > 0 ? stamEllerTrad(s, p, 'hugga') : undefined;
  if (!v) return undefined;
  const o = 'stam' in v ? v.stam : v.trad, i = tileOf(o.x, o.y), st = 'stam' in v ? v.stam : stamAv(groundOf(s), i);
  const t = stamTakt(s, p, 'hugga', st.ved, st.grenar, o.x, o.y, 'stam' in v ? 0 : fallTid(s, i));
  return t > 0 ? 1 / t : undefined;
}

// finns det något att göra arbetet act på: en stam eller ett träd till veden och virket (STAM_GER). Annat arbete svarar för sig (steg 16.3.612)
export const finnsAttTa = (s: State, p: Person, act: string) => !(act in STAM_GER) || !!stamEllerTrad(s, p, act as StamAct);

// trädet faller: det blir en liggande stam, och där det stod växer högt gräs
export function fellTree(s: State, p: Person, x: number, y: number) {
  const g = groundOf(s), i = tileOf(x, y);
  if (!isForest(s, i)) return;
  const stam = stamAv(g, i);
  if (fyndAt(s, 'honung', i) >= BIN.boSyns) retaBo(s, 'fall', Math.floor(x) + 0.5, Math.floor(y) + 0.5); // trädet med vildboet (steg 10.10.27)
  g.trees[i] = 0; g.cover[i] = 1;
  if (s.halvfallt) delete s.halvfallt[i];
  const k: Stock = { id: (s.nextStock = (s.nextStock ?? 0) + 1), x: Math.floor(x) + 0.5, y: Math.floor(y) + 0.5, ...stam, av: p.id }; // den som fällde hugger helst själv (steg 9.2.87)
  stocks(s).push(k);
  nyStubbe(s, Math.floor(x), Math.floor(y), stam.ved); // stubben blir alltid kvar, också där ett hus ska stå (steg 6.5.7)
  s.fallda = (s.fallda ?? 0) + 1; gjort(s, p, 'trad'); tradFallt(s);
  if (s.fallda === 1) {
    log(s, `${p.name} fällde byns första träd med flintyxan.`, 'world', [p.id]);
    minnasFor(p, 'Fällde byns första träd', BEDRIFT.forst);
    tanke(p, 'falldeTrad', s.now, { v: SKOG.forstaTanke, tid: SKOG.forstaTankeTim * HOUR });
  }
  return k;
}
// en stubbe står kvar efter trädet och ruttnar sakta bort. v = träet den ger när den grävs bort (1–2 efter trädets storlek)
export const STUBBE_LIV = SKOG.stubbeDygn * DAY;
export function nyStubbe(s: State, x: number, y: number, ved: number) {
  (s.stubbar ??= []).push({ x, y, t: s.now, v: ved >= SKOG.stamVed * SKOG.stubbeStor ? 2 : 1 });
}
// stubbarna där något ska stå (steg 6.5.7): på husplatserna, i lagerplatserna och på fälten som röjs, och de i gångstråken, där folk
// går (steg 16.3.278). De grävs bort först
export function skaGravas(s: State) {
  if (!s.stubbar?.length) return [];
  const g = groundOf(s), strak = straken(s).ruta, falt = new Set<number>();
  for (const f of faltOf(s)) for (let k = 0; k < f.n; k++) if (rutorAv(f)[k].st === 'roja') falt.add(faltRuta(f, k));
  const lager = (x: number, y: number) => (s.lagren ?? []).some(z => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h);
  return s.stubbar.filter(k => { const i = k.y * W + k.x; return !!g.built?.[i] || falt.has(i) || strak[i] > 0 || lager(k.x, k.y); });
}
// det stubben står i vägen för, och bristen den ärver av det (steg 16.3.171), som projekten ärver värde och brist av materialet:
// på en ruta där något ska byggas och biten inte är klar är det bygget: under ett hus den del av husets återstående arbete som
// stubben är (stubbDel i husarbete.ts, steg 16.3.540), och under en väg eller brygga 1, som det byggena saknar i
// projektSaknar (projekt.ts); på ett fält som röjs är det fältets brist (faltBrist); i en lagerplats det som ligger utanför och
// inte får plats någon annanstans men får ligga här (lagerFullt); i ett gångstråk är det den del av stråken som har stubbar
// (strakBrist, som slyet, steg 16.3.278). tur = rutor som stubben väntar efter de andra: när bara stråket gör att den ska bort går
// rutan framför en dörr före resten av stråket. En stubbe som inte står i vägen för något har ingen brist
// n = hur många stubbar bristen gäller (steg 16.3.686): alla på fälten, i lagerplatsen eller i stråken, som delar på hela platsens
// brist. Under ett hus är bristen redan stubbens egen del av huset, så den gäller bara den
interface StubbHinder { k: { x: number; y: number }; b: number; n: number; tur: number }
export function stubbHinder(s: State): readonly StubbHinder[] { return iFraga(s, 'stubbHinder', () => stubbHinderNu(s)); }
function stubbHinderNu(s: State): StubbHinder[] {
  const kvar = skaGravas(s);
  if (!kvar.length) return [];
  const g = groundOf(s), strak = straken(s).ruta, falt = new Set<number>(), lagerB = new Map<Zone, number>();
  for (const f of faltOf(s)) for (let k = 0; k < f.n; k++) if (rutorAv(f)[k].st === 'roja') falt.add(faltRuta(f, k));
  let hb: Map<number, number> | undefined, fb: number | undefined, sb: { b: number; n: number } | undefined, over: string[] | undefined; // slagen som ligger bredvid ett fullt lager, vart och ett räknat en gång och inte en gång per hög
  const lagret = (z: Zone) => {
    let b = lagerB.get(z);
    if (b === undefined) { over ??= [...new Set(overflow(s).map(a => a.k))].filter(lagerFulltFor(s)); b = over.some(k => allows(z, k)) ? 1 : 0; lagerB.set(z, b); }
    return b;
  };
  return kvar.map(k => {
    const i = k.y * W + k.x, bit = g.built?.[i] ? bitAt(s, k.x, k.y) : undefined;
    let b = !g.built?.[i] ? 0 : !bit ? 1 : bit.b < 1 ? stubbDel(bit, hb ??= husArbete(s)) : 0, n = 1;
    const stoppar = (b2: number, antal: () => number) => { if (b2 < b || b2 <= 0) return; const n2 = antal(); if (b2 > b || n2 < n) { b = b2; n = n2; } };
    const iLager = (z: Zone, q: { x: number; y: number }) => q.x >= z.x && q.x < z.x + z.w && q.y >= z.y && q.y < z.y + z.h;
    if (b < 1 && falt.has(i)) stoppar(fb ??= faltBrist(s), () => kvar.filter(q => falt.has(q.y * W + q.x)).length);
    for (const z of s.lagren ?? []) if ((b < 1 || n > 1) && iLager(z, k)) stoppar(lagret(z), () => kvar.filter(q => iLager(z, q)).length);
    const fore = b;
    if (strak[i]) { const v = sb ??= strakBrist(s, j => stubbRutor(s).has(j)); stoppar(v.b, () => v.n); }
    return { k, b, n, tur: b > fore && strak[i] < 2 ? STRAK_FORE : 0 };
  });
}
// bristen i projektet stubbe (steg 16.3.171): den största bristen en stubbe ärver av det den står i vägen för (stubbHinder), så att
// den enda stubben som är kvar under ett hus väger som det som fattas för att huset ska bli klart, och en av många lite
export const stubbKvar = (s: State): PlatsKvar => mest(stubbHinder(s).map(h => ({ b: h.b, n: h.n, tim: SKOG.stubbeMin / 60 })));
export const stubbBrist = (s: State) => stubbKvar(s).b;
// den stubbe att gräva bort som ingen annan gräver: av dem som står i vägen för något, den med kortast väg per brist.
// Vägen är rutorna från byn och stubbens egen, så att bristen avgör också mellan stubbar inne i byn (steg 16.3.278)
export function stubbeSpot(s: State, p: Person) {
  const tagen = new Set(living(s).filter(q => q !== p && q.task?.act === 'stubbe').map(q => q.task!.ref));
  let best: { x: number; y: number } | undefined, bd = Infinity;
  for (const { k, b, tur } of stubbHinder(s)) { const i = k.y * W + k.x; if (b <= 0 || tagen.has(i) || underVatten(s, i)) continue; const d = (1 + utanforByn(s, k.x, k.y) + tur) / b; if (d < bd) { bd = d; best = k; } }
  return best;
}
// benspadens fart i arbetet, som värdet av den räknar med (redskapVikt i projekt.ts, steg 16.3.314)
ACTS.stubbe.redskap!.benspade!.fart = 1 / SKOG.stubbeSpade;
// uppgiften: gräva bort stubben, fortare med benspaden
export function stubbeUppgift(s: State, p: Person) {
  const k = stubbeSpot(s, p);
  if (!k) return undefined;
  const spade = freeTools(s, p, 'benspade') > 0;
  return { act: 'stubbe' as const, text: 'Gräver bort en stubbe som står i vägen.', min: SKOG.stubbeMin * (spade ? SKOG.stubbeSpade : 1), tool: spade ? 'benspade' : undefined, spot: { x: k.x + 0.5, y: k.y + 0.5 }, ref: k.y * W + k.x };
}
// stubben är bortgrävd (KLAR i steg.ts): den ger 1–2 ved efter trädets storlek men inga grenar, som vanliga saker på marken
// där den stod, och ingen liggande stock (steg 16.3.188)
export function stubbeGravd(s: State, p: Person, t: Task) {
  const i = t.ref ?? -1, x = i % W, y = Math.floor(i / W), k = (s.stubbar ?? []).find(q => q.x === x && q.y === y);
  if (!k) return;
  s.stubbar = s.stubbar!.filter(q => q !== k);
  laggPaRutan(s, 'ved', k.v ?? 1, x, y);
  if (t.tool) wearUsed(s, p, 1);
  count(s, 'stubbarGravda');
  if (forstaGang(s, 'stubbeForsta')) log(s, `${p.name} grävde bort en stubbe som stod i vägen. Rötterna blir lite ved.`, 'world', [p.id]);
}
export function rotStumps(s: State) {
  if (s.stubbar?.length) s.stubbar = s.stubbar.filter(k => s.now - k.t < STUBBE_LIV);
}
// hugg ut ved och grenar ur en stam; ger det som blev, och tar bort stammen när den är slut. Grenarna dras bara när de tas med
// (med, steg 12.1.218); de som är kvar när veden är slut (kvar) blir en hög grenar på rutan (steg.ts)
export function chopStock(s: State, ref: number | undefined, amount: number, med = 1) { // med: den del av grenarna som följer med (steg 13.8.4)
  const k = stockarNas(s).find(q => q.id === ref); // har vattnet nått stammen medan någon hugger slutar arbetet
  if (!k) return undefined;
  const ved = Math.min(k.ved, amount), gr = med * Math.min(k.grenar, ved * SKOG.stamGrenar / SKOG.stamVed);
  k.ved -= ved; k.grenar -= gr;
  let kvar = 0;
  if (k.ved <= 1e-6) { kvar = k.grenar; k.grenar = 0; s.stockar = stocks(s).filter(q => q !== k); }
  return { ved, grenar: gr, done: k.ved <= 1e-6, kvar, x: k.x, y: k.y };
}

// finns det en stam att klyva (utan att leta upp den närmaste)
export const finnsKlyvStam = (s: State) => stockarNas(s).some(k => k.ved >= SKOG.virkeVed);
// virket räknas som till hands när det kan klyvas: en fälld stam och en yxa i byn (naraByn i fynd.ts, steg 10.2.40)
NARA.virke = s => finnsKlyvStam(s) && tingOf(s).some(q => iSlag(q.k, 'yxa') && tingNas(s, q));
export const klyvStam = (s: State) => stockarNas(s).filter(k => k.ved >= SKOG.virkeVed).sort((a, c) => utanforByn(s, a.x, a.y) - utanforByn(s, c.x, c.y))[0];
// en vuxen med en ledig yxa som ska skaffa ved: hugga en fälld stam eller fälla ett träd. Utan yxa görs en som projekt
// (withTools i val.ts, steg 6.2.17), eller samlas grenar
export function axeTask(s: State, p: Person): { act: Act; x: number; y: number; ref?: number; dur?: number; why: string } | undefined {
  if (freeTools(s, p, 'yxa') > 0) { // en yxa som ingen annan fäller eller hugger med
    const v = stamEllerTrad(s, p, 'hugga'); // det som ger mest ved per timme (steg 16.3.293)
    if (v && 'stam' in v) { const k = v.stam; return { act: 'hugga', x: k.x + 0.3, y: k.y + 0.2, ref: k.id, why: 'Hugger ved av en fälld stam' }; }
    if (v) { const t = v.trad; return { act: 'falla', x: t.x, y: t.y, dur: fallTid(s, tileOf(t.x, t.y)), why: 'Har en yxa och fäller ett träd' }; }
  }
  return undefined;
}
import { rutorAv } from './odling';
import { fyndAt } from './fynd';
import { BIN, retaBo } from './bin';
import { iSlag, viktOf } from './saker';
import { iBorda } from './utrustning';
import { tanke } from './tankar';
