import { FYND, harmarkKarta, setNarvaro, setViltPlats, shoreOf, skyggOf, viltStart } from './fynd';
import { getMap, hash, perKarta } from './karta';
import { groundOf } from './mark';
import { bynsAvstand } from './omrade';
import { FOREST, isSoil } from './vag';
import { avst, clamp } from './slump';
import { count, living, paKartan } from './folk';
import { motgangNu } from './motgang';
import { DAY, H, HOUR, MIN, SEC, State, T, Task, W, egen, inMap, mapKey, tvaDelar, visning } from './typer';
import { vattenNu } from './sjo';
import { balans } from './balans';
import { busksort } from './buskar';
import { DjurStrid, djurStrid } from './kampar';
import { ISTID, ageIndex, dygnStart, lightLevel, yearNo } from './tid';

// ---------- djur: kaniner i grupper ----------
// Viltlagret (fynd.ts) är kartan över var förhållandena är bra för kaniner. Själva kaninerna finns i några få små grupper
// som dyker upp där kartan är hög, håller ihop och rör sig mot en bättre plats i närheten. En grupp lever en tid (LIV) och
// dyker sedan upp på en ny plats. Den krymper när den jagas (där lagret är tömt), och en grupp som jagats slut kommer
// tillbaka först när dess tid är slut, på en ny plats. Allt räknas fram ur kartan och klockan, så att kaninerna är
// desamma i spelet och vid ikappräkning och inget behöver sparas.
// Fångsten beror på hur nära en grupp jaktplatsen är (narvaro, som fynd.ts väger in i richness).
// En kanin sitter still en stund och skuttar sedan en bit. Den som kommer nära får den att hoppa undan en bit och sitta
// still där. De enskilda kaninerna ritas bara; jakten ger mest nära en grupp (`narvaroAt`, via richness). Fler arter
// (rådjur, fågel) blir egna lager och grupper senare.
//
// Ur den långa kodkartan (steg 16.1.47):
// Kaniner i grupper (i spelet heter djuret hare sedan steg 3.10.24, med harkött, harskinn och harar i alla texter; i
// koden heter det fortfarande `kanin`, `KANINER`, `kott` och `skinn`, så att sparade byar fungerar som förut): högst
// `kaningrupper(s)` grupper (efter kartans harmark, högst `KANINER.grupperMax`) med `KANINER.storlek` 2–6 kaniner, som dyker upp där viltkartan är hög, håller ihop och
// glider mot en bättre plats i närheten. Startplatsen är en ren funktion av kartan och gruppens tid (`viltStart` i
// fynd.ts: marken som när byn grundades, mönstret och årstiden när tiden börjar, och skygghet för elden och den första
// lagerplatsen), så att grupperna inte flyttar sig när en cache töms eller spelet läses in. `grupperOf`, `djurOf`
// (kaninerna, som hoppar undan den som kommer nära och sitter still där) och `narvaroAt` (hur mycket jakten ger nära
// grupperna, via `setNarvaro` i fynd.ts). Jägaren fångar hela djur (`KANIN`) . Balanstalen (antal, storlek, tid, flykt,
// hur mycket jakten ger nära en grupp) står i blocket `KANINER` (system 'djur') överst i filen. Ritas i `ui/vaxter.ts`
// (`drawAnimals`). En dödad kanin hoppas över i `djurOf`, och nästa i gruppen syns. Balanstalen i blocket `INDIVID`.
// Inforutan är ui/flikar/djur.ts (tryck på djuret, `djurAt` i ui/interaktion.ts). `KANIN_UT` är hur långt från gruppens
// mitt en kanin kan sitta, och `bara` (en fråga om gruppens mitt) i `grupperOf` och `djurOf` räknar bara fram de grupper
// som kan vara inom räckhåll (jakten i jakt.ts).
export interface Djur { id: number; art: 'kanin' | 'varg' | 'radjur' | 'vildsvin' | 'fagel' | 'bjorn' | 'bjornunge'; x: number; y: number; grupp: number; u?: number; flyr?: true } // u: fågelns utseende (steg 6.6.3), flyr: djuret är där det är för att det flytt från någon (steg 16.3.635) // grupp = kaningruppen eller vargflocken
export interface Kaningrupp { id: number; x: number; y: number; n: number } // n: så många kaniner gruppen har just nu (steg 15.1.129)
// Balanstal (regel 8): kaninernas grupper (antal, storlek, hur länge de stannar och hur långt de rör sig), hur de flyr
// från folk och hur mycket jakten ger nära dem. Jaktens ursprungliga värde finns i viltlagret (FYND.jakt i fynd.ts)
// de som djuren hoppar undan för när de kommer nära: alla människor på kartan, byborna och gästerna (handlare, rövare,
// främlingar, steg 16.3.635), utom jägaren som smyger, som djuret märker efter sina egna sinnen
// (seddPa i jakt.ts, steg 16.3.400)
export const smyger = (t?: Task) => !!(t?.smyg || t?.kast);
export const skrammande = (s: State) => s.people.filter(p => (paKartan(p) || gastPaKartan(p)) && !smyger(p.task));
export const KANINER = balans('djur', {
  // hur många grupper kartan har följer harmarken (steg 16.2.4): en grupp per ytaPerGrupp rutor där en grupp får börja
  // (viltkartan över startMin), minst en och högst grupperMax (för datortiden)
  ytaPerGrupp: 450,
  // beståndet växer tillbaka (steg 16.2.5, viltSteg): haren får många ungar flera gånger om året, så beståndet växer mycket
  // fortare än rådjurets, och en by som jagar måttligt tömmer inte kartan
  vaxer: 1, invandrar: 0.1,
  grupperMax: 8,
  storlek: [2, 6], // kaniner i en grupp som inte jagats (minst, högst)
  livTim: 12, // så många timmar håller en grupp till i samma trakt innan den dyker upp någon annanstans
  vandra: 5, // så långt (rutor) gruppen kan röra sig mot en bättre plats under sin tid ...
  glid: 1.5, // ... och den är framme efter 1 / glid av sin tid
  startMin: 0.3, // en grupp dyker bara upp där viltkartan är över så här stor del av toppen ...
  startAvst: 8, // ... och minst så här många rutor från en annan grupp
  malBas: 0.8, // platsen den rör sig mot väljs efter kartan gånger malBas + malSpann * slump
  malSpann: 0.4,
  spridd: 1.4, // så långt (rutor) från gruppens mitt kaninerna sitter
  skuttSek: 9, // så ofta (sekunder) skuttar en kanin, ungefär
  radd: 2.2, // så nära (rutor) en människa kommer innan kaninen hoppar undan ...
  hopp: 3, // ... så långt (rutor) hoppar den ...
  hoppMax: 2, // ... och högst så här många hopp i rad
  narvR: 5, // så långt (rutor) från gruppen jakten ger något
  narvK: 1.6, // så mycket mer det ger mitt i en full grupp
  folkR: 4, // en grupp flyttar bort när någon kommer så här nära gruppens mitt (steg 6.6.8) ...
  folkFly: 5, // ... så här långt (rutor) ...
  folkSek: 2, // ... på så här många sekunder
  serSek: 300, // kaninerna ser efter folk så här ofta på klockan (inte i varje steg, så att det blir lika hur korta byns steg än är)
});
const LIVSTID = KANINER.livTim * HOUR; // så länge en grupp håller till i samma trakt
const SKUTT = KANINER.skuttSek * SEC; // så ofta en kanin skuttar, ungefär

interface Start { x0: number; y0: number; x1: number; y1: number; n0: number }
export interface Flockstart { x: number; y: number; n: number; u?: number } // n: storleken när beståndet är som när byn grundades, u: fågelns utseende
// var en grupp dyker upp när dess tid börjar (steg 6.6.8 för hararna och 16.3.519 för flockarterna och fåglarna): platsen väljs ur byn
// och marken som de är då, och sparas i byn, så att den är densamma efter inläsning och fast byn och skogen ändras. null: ingen ruta
// passade, och gruppen är borta tills nästa tid. las och skriv ger artens fält i byn. En tid som börjat räknas en gång av simuleringen;
// en tid som inte börjat än räknas utan att sparas, och frågorna (gränssnittet) minns sina svar för sig (starter)
const starter = new WeakMap<State, Map<string, unknown>>();
function tidensStart<P>(s: State, art: VildArt, k: number, e: number, t0: number, las: () => Record<string, P | null> | undefined, skriv: () => Record<string, P | null>, rakna: () => P | null): P | null {
  const nyckel = `${k},${e}`, sparad = las()?.[nyckel];
  if (sparad !== undefined) return sparad;
  if (visning.pa) {
    const key = `${mapKey(s.seed)},${art},${nyckel}`;
    let m = starter.get(s);
    if (!m) starter.set(s, m = new Map());
    if (m.has(key)) return m.get(key) as P | null;
    const st = rakna();
    if (m.size > 128) m.clear();
    m.set(key, st);
    return st;
  }
  const st = rakna();
  if (t0 > s.now) return st;
  const ks = skriv();
  ks[nyckel] = st;
  for (const q in ks) { const [qk, qe] = q.split(',').map(Number); if (qk === k && qe < e - 1) delete ks[q]; } // det som ligger två tider bak glöms
  return st;
}
// en slumpad ruta där vikten är över noll, minst avst rutor från de andra grupperna, eller -1. Dubbelt så stor vikt: dubbelt så stor chans
function dragRuta(vikt: (i: number) => number, salt: number, andra: readonly { x: number; y: number }[], avst: number): number {
  let bi = -1, bs = -Infinity;
  for (let i = 0; i < W * H; i++) {
    const v = vikt(i);
    if (!(v > 0)) continue;
    const x = (i % W) + 0.5, y = Math.floor(i / W) + 0.5;
    const sc = Math.log(hash(salt, i, 7) || 1e-9) / v;
    if (!(sc > bs) || andra.some(a => Math.abs(a.x - x) < avst && Math.abs(a.y - y) < avst && Math.hypot(a.x - x, a.y - y) < avst)) continue; // avståndet räknas bara för rutan som annars vore bäst
    bs = sc; bi = i;
  }
  return bi;
}
const tidAv = (k: number) => (k * LIVSTID) / KANINER.grupperMax; // grupperna byter plats en i taget
// så många hargrupper kartan har: en per ytaPerGrupp rutor bra harmark, minst en och högst grupperMax (steg 16.2.4)
const harmark = perKarta(seed => { const v = harmarkKarta(seed); let n = 0; for (let i = 0; i < v.length; i++) if (v[i] >= KANINER.startMin) n++; return n; });
export const kaningrupper = (s: State) => clamp(Math.round(harmark(s.seed) / KANINER.ytaPerGrupp), 1, KANINER.grupperMax);
export const harmarkRutor = (s: State) => harmark(s.seed);
const epokOf = (k: number, t: number) => Math.floor((t - tidAv(k)) / LIVSTID);
// var grupp k dyker upp under sin tid e: en ruta där kartan är hög (slumpad med vikt efter kartan), en bit från de andra
// grupperna (där de är när tiden börjar), och den bästa platsen i närheten som den rör sig mot. Bara ur kartan och tiden
// (viltStart i fynd.ts), så att platsen blir densamma när cachen töms och efter inläsning
// Kaninerna undviker byn (steg 6.6.8): husen, stigarna och den nötta marken just när gruppens tid börjar (skyggOf), så
// som simuleringen ser dem; platsen sparas i byn (s.kaninStart), så att den är densamma efter inläsning
function start(s: State, k: number, e: number): Start | null {
  const t0 = tidAv(k) + e * LIVSTID;
  return tidensStart<Start>(s, 'kanin', k, e, t0, () => s.kaninStart, () => s.kaninStart ??= {}, () => {
    const topp = FYND.jakt.topp, salt = s.seed * 31 + k * 977 + e * 7919;
    const andra: { x: number; y: number }[] = [];
    for (let j = 0; j < k; j++) { const g = mitt(s, j, t0); if (g) andra.push(g); }
    const vax0 = viltStart(s, t0, motgangNu(s, t0)?.id === 'torka'), folk = skyggOf(s), vax = vax0.map((v, i) => v * folk[i]);
    const bi = dragRuta(i => { const v = vax[i] / topp; return v < KANINER.startMin ? 0 : v * v; }, salt, andra, KANINER.startAvst); // större v: större chans
    if (bi < 0) return null;
    const x0 = bi % W, y0 = Math.floor(bi / W);
    let gi = bi, gs = -1;
    for (let dy = -KANINER.vandra; dy <= KANINER.vandra; dy++) for (let dx = -KANINER.vandra; dx <= KANINER.vandra; dx++) {
      const x = x0 + dx, y = y0 + dy;
      if (!inMap(x, y) || Math.hypot(dx, dy) > KANINER.vandra) continue;
      const j = y * W + x, v = vax[j] * (KANINER.malBas + KANINER.malSpann * hash(salt, j, 9));
      if (v > gs) { gs = v; gi = j; }
    }
    return { x0: x0 + 0.5, y0: y0 + 0.5, x1: (gi % W) + 0.5, y1: Math.floor(gi / W) + 0.5, n0: slumpStorlek(salt, 3, KANINER.storlek) };
  });
}
// så många djur gruppen har när beståndet är som när byn grundades
const slumpStorlek = (salt: number, n: number, storlek: readonly number[]) => storlek[0] + Math.floor(hash(salt, 1, n) * (storlek[1] - storlek[0] + 1));
// gruppens mitt vid tiden t: den glider mot den bättre platsen under första delen av sin tid
function mitt(s: State, k: number, t = s.now) {
  const e = epokOf(k, t), st = start(s, k, e);
  if (!st) return undefined;
  const f = Math.min(1, ((t - tidAv(k)) / LIVSTID - e) * KANINER.glid), g = f * f * (3 - 2 * f);
  return { x: st.x0 + (st.x1 - st.x0) * g, y: st.y0 + (st.y1 - st.y0) * g, e, st };
}
// varje steg: en grupp som får en ny tid väljer sin plats direkt, så att platsen blir densamma i båda lägena
// Den som kommer nära en grupp får hela gruppen att flytta bort en bit, inte bara en jägare (steg 6.6.8)
// Kaninerna ser efter folk var femte minut på klockan (KANINER.serSek), inte i varje steg: annars skräms de mycket oftare när byn
// går i korta steg (en strid pågår, steg 10.1.4) än annars, och jakten ger olika mycket
export function djurSteg(s: State, dtSec?: number) {
  if (s.djurKast && !s.djurKast.some(k => kastNu(k, s.now))) s.djurKast = undefined; // alla har gått tillbaka (steg 16.3.194)
  for (let k = 0, n = kaningrupper(s); k < n; k++) mitt(s, k);
  for (const f of FLOCK_LIST()) for (let k = 0; k < f.tal.grupper; k++) flockStart(s, f, k, flockEpok(f, k, s.now)); // (steg 16.3.519)
  for (let k = 0; k < FAGEL.grupper; k++) fagStart(s, k, fagEpok(k, s.now));
  if (dtSec !== undefined && Math.floor(s.now / (KANINER.serSek * SEC)) === Math.floor((s.now - dtSec * SEC) / (KANINER.serSek * SEC))) return;
  const ppl = living(s);
  for (const g of grupperOf(s)) {
    if (g.n <= 0 || (s.djurFlykt ?? []).some(f => f.g === g.id && s.now - f.t < KANINER.folkSek * SEC)) continue;
    let near: { x: number; y: number } | undefined, nd: number = KANINER.folkR;
    for (const p of ppl) { if (p.task?.act === 'jakt' && p.task.phase !== 'back') continue; const d = Math.hypot(g.x - p.x, g.y - p.y); if (d < nd) { nd = d; near = p; } } // jägaren smyger tills hen går hem (jakt.ts)
    if (!near) continue;
    const ux = nd > 1e-6 ? (g.x - near.x) / nd : 1, uy = nd > 1e-6 ? (g.y - near.y) / nd : 0;
    gruppFlyr(s, g.id, s.now, ux * KANINER.folkFly, uy * KANINER.folkFly, KANINER.folkSek, near);
    count(s, 'kaninerUndan');
  }
}
// grupperna vid tiden t (just nu om inget annat sägs). En grupp krymper där lagret är tömt (där man jagat), och är tom
// när det jagats slut. Med bara (en fråga om gruppens mitt) räknas bara de grupper som den godtar
// så långt gruppen flytt från jägare fram till tiden t (steg 4.5.4.1): hela gruppen följer med den som flyr
function flyttAv(s: State, g: number, t: number) {
  let dx = 0, dy = 0, har = false;
  for (const f of s.djurFlykt ?? []) if (f.g === g && f.t <= t) { const a = f.sek ? Math.min(1, (t - f.t) / (f.sek * SEC)) : 1; dx += f.dx * a; dy += f.dy * a; har = true; }
  return har ? { dx, dy } : undefined;
}
// gruppen g flyr från tiden t så här långt; det som är äldre än en grupps tid i trakten glöms
// Gruppen flyr åt det håll där den kommer längst från faran och från platsen där den skrämdes: rakt bort (dx, dy) när det är öppet,
// annars åt sidan, och ur ett hörn längs kanten. fara är där faran står (utan den räknas den rakt bakom gruppen). Den flyr aldrig ut i vattnet: vägen slutar på land med land omkring
export function gruppFlyr(s: State, g: number, t: number, dx: number, dy: number, sek?: number, fara?: { x: number; y: number }) {
  const fa = flockAvGrupp(g), c = (fa ? flockGrupper(s, fa, t) : grupperOf(s, t)).find(q => q.id === g), vt = vattenNu(s);
  const land = (x: number, y: number) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = Math.floor(x) + i, b = Math.floor(y) + j; if (inMap(a, b) && (vt[b * W + a] === T.Vatten || harStaket(s, b * W + a))) return false; } return true; }; // inte över staketet (steg 9.7.10)
  if (!c) return;
  // hållen rakt bort och snett bort, mer och mer åt sidan (steg 16.3.401), hela vägen eller en del av den. Båda avstånden mäts där
  // gruppen verkligen hamnar innanför kartans kant, så att en kort väg rakt mot kanten är sämre än en lång längs den (steg 16.3.520)
  const f = fara ?? { x: c.x - dx, y: c.y - dy };
  let vag: { x: number; y: number } | undefined, langst = Math.hypot(c.x - f.x, c.y - f.y);
  for (const v of [0, 0.8, -0.8, 1.4, -1.4]) for (const k of [1, 0.75, 0.5, 0.25]) {
    const x = clamp(c.x + (dx * Math.cos(v) - dy * Math.sin(v)) * k, 1, W - 1), y = clamp(c.y + (dx * Math.sin(v) + dy * Math.cos(v)) * k, 1, H - 1), bort = Math.hypot(x - f.x, y - f.y) + Math.hypot(x - c.x, y - c.y);
    if (bort > langst && land(x, y)) { langst = bort; vag = { x: x - c.x, y: y - c.y }; }
  }
  if (!vag) return;
  s.djurFlykt = [...(s.djurFlykt ?? []).filter(q => s.now - q.t < LIVSTID), { g, t, dx: vag.x, dy: vag.y, ...(sek ? { sek } : {}) }];
}
export function grupperOf(s: State, t = s.now, bara?: (x: number, y: number) => boolean): Kaningrupp[] {
  const ut: Kaningrupp[] = [];
  for (let k = 0, n = kaningrupper(s); k < n; k++) {
    const c = mitt(s, k, t);
    if (!c) continue;
    const id = c.e * KANINER.grupperMax + k, f = flyttAv(s, id, t), gx = f ? clamp(c.x + f.dx, 1, W - 1) : c.x, gy = f ? clamp(c.y + f.dy, 1, H - 1) : c.y;
    if (bara && !bara(gx, gy)) continue;
    const n = gruppStorlek(s, 'kanin', id, c.st.n0); // storleken följer beståndet, som flockarternas (steg 15.1.200)
    ut.push({ id, x: gx, y: gy, n });
  }
  return ut;
}
// hur mycket jakten ger på rutan, mot kartan: hararna lever bara i grupper, så långt från alla grupper ingenting och narvK
// mitt i en full grupp.
// Räknas om varje timme (av gränssnittet i en egen del, typer.ts)
const narv = tvaDelar<{ key: string; v: Float32Array }>();
function narvaroAt(s: State, i: number) {
  const key = `${mapKey(s.seed)},${Math.floor(s.now / HOUR)}`;
  let c = narv.sim.get(s);
  if (visning.pa && c?.key !== key) c = narv.bild.get(s);
  if (!c || c.key !== key) {
    const v = new Float32Array(W * H);
    for (const g of grupperOf(s)) {
      if (g.n <= 0) continue;
      const w = KANINER.narvK * g.n / KANINER.storlek[1];
      for (let y = Math.max(0, Math.floor(g.y - KANINER.narvR)); y <= Math.min(H - 1, Math.ceil(g.y + KANINER.narvR)); y++)
        for (let x = Math.max(0, Math.floor(g.x - KANINER.narvR)); x <= Math.min(W - 1, Math.ceil(g.x + KANINER.narvR)); x++) {
          const d = Math.hypot(x + 0.5 - g.x, y + 0.5 - g.y);
          if (d < KANINER.narvR) v[y * W + x] += w * (1 - d / KANINER.narvR);
        }
    }
    egen(narv).set(s, c = { key, v });
  }
  return c.v[i];
}
setNarvaro('jakt', narvaroAt);
// var kaninerna är vid tiden t (gränssnittet ger tiden som visas): nära gruppens mitt, ett skutt i taget, och undan
// från folk som kommer nära. Gränssnittet ger var folket syns (folk), eftersom simuleringen ligger före bilden
// så långt (rutor) en kanin kan sitta från gruppens mitt: spridningen, skuttet, hoppen undan och vägen till land (landNara)
export const KANIN_UT = KANINER.spridd + 0.6 * Math.SQRT2 + KANINER.hopp * KANINER.hoppMax + 5.5 * Math.SQRT2 + 1;
export function djurOf(s: State, t = s.now, folk?: readonly { x: number; y: number }[], bara?: (x: number, y: number) => boolean): Djur[] {
  const ppl = folk ?? skrammande(s), out: Djur[] = [], vt = vattenNu(s), torr = (q: { x: number; y: number }) => vt[Math.floor(q.y) * W + Math.floor(q.x)] !== T.Vatten;
  const doda = new Set(s.djurDoda?.map(d => d.id));
  // gruppen har den storlek den fick ur beståndet när den kom; en fälld hare är borta ur den (steg 15.1.200)
  for (const g of grupperOf(s, t, kastSok(s, t, bara))) for (let j = 0; j < g.n; j++) {
    const id = g.id * 8 + j;
    if (doda.has(id)) continue;
    const ang = hash(id, 4, 11) * Math.PI * 2, r = KANINER.spridd * Math.sqrt(hash(id, 5, 13));
    const hx = g.x + Math.cos(ang) * r, hy = g.y + Math.sin(ang) * r;
    const u = t / SKUTT + hash(id, 3, 5) * 10, k = Math.floor(u), f = u - k;
    const at = (n: number) => ({ x: hx + (hash(id, n, 1) - 0.5) * 1.2, y: hy + (hash(id, n, 2) - 0.5) * 1.2 });
    const a = at(k), b = at(k + 1), hop = f > 0.85 ? (f - 0.85) / 0.15 : 0; // sitter still, sedan ett snabbt skutt
    let x = a.x + (b.x - a.x) * hop, y = a.y + (b.y - a.y) * hop;
    // den som kommer nära får kaninen att hoppa undan en bit, rakt bort i en av åtta riktningar, och sitta still där
    for (let n = 0; n < KANINER.hoppMax; n++) {
      let near: { x: number; y: number } | undefined, nd = KANINER.radd;
      for (const p of ppl) { const d = Math.hypot(x - p.x, y - p.y); if (d < nd) { nd = d; near = p; } }
      if (!near) break;
      const v = Math.round(Math.atan2(y - near.y, x - near.x) / (Math.PI / 4)) * (Math.PI / 4);
      x += Math.cos(v) * KANINER.hopp; y += Math.sin(v) * KANINER.hopp;
    }
    // kaninen står aldrig i vattnet (kodgenomgången 3.10.25): den sitter kvar, går till sin plats i gruppen, till gruppens
    // mitt eller till närmaste land
    let q = { x: clamp(x, 0.2, W - 0.2), y: clamp(y, 0.2, H - 0.2) };
    if (!torr(q)) q = [a, { x: hx, y: hy }, g].map(c => ({ x: clamp(c.x, 0.2, W - 0.2), y: clamp(c.y, 0.2, H - 0.2) })).find(torr) ?? landNara(vt, q);
    out.push({ id, art: 'kanin', x: q.x, y: q.y, grupp: g.id });
  }
  return kastade(s, t, vt, out);
}

// närmaste land i ringar kring punkten (som freeNear i byggnad.ts), annars punkten själv
function landNara(vt: Uint8Array | number[], q: { x: number; y: number }) {
  const x0 = Math.floor(q.x), y0 = Math.floor(q.y);
  for (let r = 1; r < 40; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { // långt ut: en grupp som flytt ut på torr sjöbotten kan stå mitt i sjön när vattnet kommer tillbaka
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const x = x0 + dx, y = y0 + dy;
    if (inMap(x, y) && vt[y * W + x] !== T.Vatten) return { x: x + 0.5, y: y + 0.5 };
  }
  return q;
}

// ---------- rådjuren (steg 6.6.2) ----------
// ---------- flockarterna: rådjuret (steg 6.6.2) och vildsvinet (steg 10.10.4) ----------
// Flockarna är rader i registret FLOCKARTER: rådjuret och vildsvinet räknas likadant, och raden säger flockens storlek, var
// den håller till (plats: skogskanten eller inne i skogen, så som marken och byn är när flocken dyker upp, steg 16.3.519) och hur
// djuren beter sig. En flock håller till på samma plats en tid (livTim) och dyker sedan upp på en ny. Varje djur betar en
// stund på en plats och går sedan sakta till en ny en bit bort. En art med betar på raden (rådjuret, steg 16.3.518) gör det bara vid
// det ljus raden säger, på öppen mark, och står resten av dygnet stilla bland träden i närmaste skog. De är skygga: den som kommer inom radd rutor får dem att springa
// undan. En flock som skräms av en jägare flyr ännu längre (flyJakt, gruppFlyr). Ett fällt djur är borta ur flocken tills
// flocken dykt upp på en ny plats. Djuren räknas ur flockens plats, kartan och klockan (som kaninerna), så att de är desamma i båda
// lägena; bara platserna (s.flockStart) och de fällda (s.djurDoda) sparas. Varje art har sina id över sitt eget G, så att de aldrig blandas ihop med andras
export interface FlockTal { grupper: number; storlek: number[]; livTim: number; kant: number; hemAvst: number; startAvst: number; spridd: number; avstand: number; betaSek: number; radd: number; fly: number; flyMax: number; flyJakt: number; upptack: number; traff: number; dod: number; jaktR: number; anfall: number; vaxer: number; invandrar: number }
export const RADJUR = balans('radjur', {
  // beståndet växer tillbaka (steg 16.2.5, viltSteg): så stor del i dygnet gånger beståndet, och så mycket av sig självt (djur som
  // vandrar in), båda gånger det som är kvar till taket. Rådjuret får en eller två kid om året och växer långsamt
  vaxer: 0.1, invandrar: 0.02,
  grupper: 2, // så många grupper på kartan samtidigt
  storlek: [2, 5], // rådjur i en grupp (minst, högst)
  livTim: 24, // så många timmar håller en grupp till på samma plats
  kant: 2, // skogskanten: en öppen ruta med skog inom så här många rutor
  hemAvst: 18, // och minst så här långt från byns område
  startAvst: 15, // en grupp dyker upp minst så här långt från en annan
  spridd: 3, // så långt (rutor) från gruppens mitt rådjuren betar (3 sedan steg 9.2.50) ...
  avstand: 1.5, // ... och minst så här långt (rutor) från varandra, så att flocken betar över flera rutor (steg 9.2.50)
  betaSek: 40, // så länge ett rådjur betar på en plats innan det går till nästa (ungefär)
  radd: 5.5, // så nära (rutor) en människa kommer innan rådjuret springer undan ...
  fly: 6, // ... så långt (rutor) springer det ...
  flyMax: 2, // ... och högst så här många språng bort (flyktplats)
  flyJakt: 12, // så långt flyr gruppen när en jägare skrämt den (kaninerna: JAKT.fly)
  upptack: 1.45, // rådjuret ser jägaren så här många gånger längre bort än JAKT.upptack, före sin skygghet: 5,4 rutor i medeltal (jakt.ts, steg 16.3.520)
  traff: 1.4, // det är stort och därför så här mycket lättare att träffa än en kanin (träden i skogskanten tar många kast, steg 16.3.401)
  dod: 0.35, // ett rådjur dör av träffar av den här graden sammanlagt (kaninen: JAKT.dod)
  jaktR: 14, // en jägare med spjut går hellre mot ett rådjur än en kanin om det finns ett inom så här många rutor
  anfall: 0, // rådjuret vänder sig aldrig mot jägaren
  utLjus: 0.1, // rådjuren går ut ur skogen medan ljuset ändras så här mycket (sex minuter), och lika fort in igen (steg 16.3.518) ...
  skogR: 10, // ... och vilar bland träden inom så här många rutor från flockens mitt
});
export const VILDSVIN = balans('vildsvin', {
  vaxer: 0.12, invandrar: 0.02, // beståndet växer tillbaka (steg 16.2.5): kultingarna kommer en gång om året
  grupper: 1, // en flock på kartan
  storlek: [3, 6], // vildsvin i flocken (minst, högst)
  livTim: 24, // så många timmar håller flocken till på samma plats
  kant: 1, // (bara skogskanten använder det)
  hemAvst: 20, // inne i skogen, minst så här långt från byns område
  startAvst: 15,
  spridd: 2.5, // så långt (rutor) från flockens mitt de bökar ...
  avstand: 1.2, // ... och minst så här långt från varandra
  betaSek: 50, // så länge ett vildsvin bökar på en plats innan det går till nästa (ungefär)
  radd: 4, // så nära (rutor) en människa kommer innan vildsvinet springer undan ...
  fly: 5, // ... så långt (rutor) springer det ...
  flyMax: 2, // ... och högst så här många språng bort (flyktplats)
  flyJakt: 10, // så långt flyr flocken när en jägare skrämt den
  upptack: 1.49, // vildsvinet märker jägaren så här många gånger längre bort än JAKT.upptack, före sin skygghet: 4,2 rutor i medeltal (jakt.ts, steg 16.3.520)
  traff: 1.2, // lite lättare att träffa än en kanin: stort, men i tät skog
  dod: 0.62, // ett vildsvin dör av träffar av den här graden sammanlagt (det tål mer än rådjuret)
  jaktR: 14, // en jägare med spjut går mot ett vildsvin inom så här många rutor, som mot rådjuret
  anfall: 0.3, // det vildsvin som märkt jägaren eller blivit skadat vänder sig mot hen med den här chansen, annars flyr det
});
export interface FlockArt { art: 'radjur' | 'vildsvin'; namn: string; sak: string; del: string; G: number; tal: FlockTal; plats: 'kant' | 'skog'; salt: [number, number, number]; betar?: Betar }
// när arten betar (steg 16.3.518): ute säger ur ljuset (lightLevel, 0 på natten och 1 på dagen) om den är ute på den öppna marken och
// betar (1), vilar i skogen inom skogR rutor (0) eller är på väg däremellan. En art utan betar söker föda där den är hela dygnet
interface Betar { ute: (ljus: number) => number; skogR: number }
const RAD_G = 25_000_000; // rådjursgruppernas id börjar här, rådjurens vid RAD_G * 8
export const FLOCKARTER: Record<string, FlockArt> = {
  radjur: { art: 'radjur', namn: 'rådjur', sak: 'radjur', del: 'radjurdel', G: RAD_G, tal: RADJUR, plats: 'kant', salt: [53, 1013, 7907],
    betar: { ute: ljus => clamp(Math.min(ljus, 1 - ljus) / RADJUR.utLjus, 0, 1), skogR: RADJUR.skogR } }, // i skymningen och gryningen
  vildsvin: { art: 'vildsvin', namn: 'vildsvin', sak: 'vildsvin', del: 'vildsvindel', G: 27_000_000, tal: VILDSVIN, plats: 'skog', salt: [61, 1039, 7933] }, // steg 10.10.4
};
const FLOCK_LIST = () => Object.values(FLOCKARTER);
// arten för ett djur eller en flock (id), ur id:ts del: rådjuren först, sedan de som kom efter (G stiger), under fåglarnas
const flockAvGrupp = (g: number): FlockArt | undefined => { let b: FlockArt | undefined; if (g < FAG_G) for (const f of FLOCK_LIST()) if (g >= f.G && (!b || f.G > b.G)) b = f; return b; };
export const flockArtAv = (id: number) => flockAvGrupp(Math.floor(id / 8));
export const arRadjur = (id: number) => flockArtAv(id)?.art === 'radjur';
// ---------- var flockarna och fåglarna dyker upp (steg 16.3.519) ----------
// Platsen väljs ur dagens mark och dagens by när flockens tid börjar (tidensStart): jordrutor med rätt mark (plats: skogskanten, en öppen
// ruta med skog inom kant rutor; inne i skogen; eller båda och öppen mark), minst artens avstånd hemAvst från byns område, och mindre
// troligt nära byn och där marken är nött (skyggOf i fynd.ts, som för hararna). Finns ingen sådan ruta är flocken borta tills nästa tid
interface Trivs { plats: 'kant' | 'skog' | 'alla'; tal: { kant: number; hemAvst: number } }
const vidSkog = (trees: ArrayLike<number>, i: number, k: number) => { for (let dy = -k; dy <= k; dy++) for (let dx = -k; dx <= k; dx++) if (trees[i + dy * W + dx] >= FOREST) return true; return false; };
// hur troligt det är att en flock av arten dyker upp på varje ruta just nu, 0 till 1
function platsKarta(s: State, a: Trivs): Float32Array {
  const v = new Float32Array(W * H), trees = groundOf(s).trees, vt = vattenNu(s), sky = skyggOf(s), by = bynsAvstand(s), { kant: k, hemAvst } = a.tal;
  for (let y = k; y < H - k; y++) for (let x = k; x < W - k; x++) {
    const i = y * W + x;
    if (!(sky[i] > 0) || !isSoil(vt[i])) continue;
    const skog = trees[i] >= FOREST;
    if (a.plats === 'skog' ? !skog : a.plats === 'kant' && (skog || !vidSkog(trees, i, k))) continue;
    if (by.minst(i) < hemAvst && by.at(i) < hemAvst) continue; // minst är en snabb undre gräns
    v[i] = sky[i];
  }
  return v;
}
// samma karta som lagret i värmekartan (steg 16.3.517, FYND), räknad en gång i timmen
const platsKartor = tvaDelar<{ tim: number; v: Partial<Record<VildArt, Float32Array>> }>();
function visaPlatser(art: VildArt, a: Trivs) {
  setViltPlats(art, (s, i) => {
    const tim = Math.floor(s.now / HOUR), d = egen(platsKartor);
    let c = d.get(s);
    if (c?.tim !== tim) d.set(s, c = { tim, v: {} });
    return (c.v[art] ??= platsKarta(s, a))[i];
  });
}
for (const f of FLOCK_LIST()) visaPlatser(f.art, f);
const flockTid = (f: FlockArt, k: number) => (k * f.tal.livTim * HOUR) / f.tal.grupper;
const flockEpok = (f: FlockArt, k: number, t: number) => Math.floor((t - flockTid(f, k)) / (f.tal.livTim * HOUR));
// var flock k håller till under sin tid e, och hur många den har: en slumpad ruta på artens platser, en bit från de andra
function flockStart(s: State, f: FlockArt, k: number, e: number): Flockstart | null {
  const t0 = flockTid(f, k) + e * f.tal.livTim * HOUR;
  return tidensStart<Flockstart>(s, f.art, k, e, t0, () => s.flockStart?.[f.art], () => (s.flockStart ??= {})[f.art] ??= {}, () =>
    dragStart(s, f, s.seed * f.salt[0] + k * f.salt[1] + e * f.salt[2], k, j => flockStart(s, f, j, flockEpok(f, j, t0)), f.tal));
}
// en ny plats för flock k, en bit från flockarna före den (andra: var de är när tiden börjar), och dess storlek
function dragStart(s: State, a: Trivs, salt: number, k: number, andra: (j: number) => Flockstart | null, tal: { startAvst: number; storlek: readonly number[] }): Flockstart | null {
  const v = platsKarta(s, a), i = dragRuta(q => v[q], salt, Array.from({ length: k }, (_, j) => andra(j)).filter(q => !!q), tal.startAvst);
  return i < 0 ? null : { x: (i % W) + 0.5, y: Math.floor(i / W) + 0.5, n: slumpStorlek(salt, 5, tal.storlek) };
}
// artens flockar vid tiden t: platsen och hur långt de flytt från jägare (som kaninernas, gruppFlyr)
export function flockGrupper(s: State, f: FlockArt, t = s.now, bara?: (x: number, y: number) => boolean): Kaningrupp[] {
  const ut: Kaningrupp[] = [];
  for (let k = 0; k < f.tal.grupper; k++) {
    const e = flockEpok(f, k, t), st = flockStart(s, f, k, e);
    if (!st) continue;
    const id = f.G + e * f.tal.grupper + k, fl = flyttAv(s, id, t), x = fl ? clamp(st.x + fl.dx, 1, W - 1) : st.x, y = fl ? clamp(st.y + fl.dy, 1, H - 1) : st.y;
    if (bara && !bara(x, y)) continue;
    const n = gruppStorlek(s, f.art, id, st.n); // storleken följer beståndet (steg 15.1.169)
    if (n > 0) ut.push({ id, x, y, n });
  }
  return ut;
}
// ---------- beståndet (steg 15.1.169, Viltet: Beståndet) ----------
// Varje art i VILDARTER (flockarterna, hararna och fåglarna) har ett bestånd kring byn (s.vilt, 1 = som när byn grundades) som minskar med varje fällt djur och växer
// tillbaka per tid, mot tak: långsamt där det är litet (få djur får få ungar) och där det närmar sig taket, och lite av sig
// självt (djur som vandrar in). En flock får sin storlek ur beståndet när den dyker upp och behåller den medan den håller
// till på platsen; ett fällt djur är borta ur den (s.djurDoda), och beståndet minskar med ett djur av artens alla
export const VILT = balans('vilt', {
  tak: 1.5, // beståndet växer högst till så här många gånger det byn grundades med
}); // hur fort beståndet växer är en kolumn per art: vaxer och invandrar i KANINER, i FAGEL och i flockartens tal (steg 16.2.5)
const viltAv = (s: State, art: VildArt) => (s.vilt ??= {})[art] ??= { b: 1 };
export const viltBestand = (s: State, art: string) => s.vilt?.[art]?.b ?? 1;
export const bestandNu = (s: State): unknown[] => VILD_LIST.flatMap(a => [s.vilt?.[a]?.b, s.vilt?.[a]?.n]); // det som bestämmer gruppernas storlek, för den som minns ett svar om djuren (jakt.ts, steg 16.3.652)
// artens djur på kartan när beståndet är som när byn grundades: grupperna gånger den mittersta storleken
const mittStorlek = (storlek: readonly number[]) => (storlek[0] + storlek[1]) / 2;
// gruppens storlek ur n0 gånger beståndet, avrundad uppåt med chansen som är decimaldelen (en slump ur gruppens id), så att beståndet
// i medeltal är detsamma och ett lågt bestånd ger färre grupper med djur, inte grupper som alla är tomma (steg 16.1.102)
const avrundaGrupp = (x: number, id: number, salt: number) => Math.floor(x) + (hash(salt, id, 13) < x - Math.floor(x) ? 1 : 0);
// gruppens storlek: den som sattes när gruppen dök upp, annars dess slumpade storlek gånger beståndet nu. Lika för alla arter i
// VILDARTER: flockarterna, hararna (steg 15.1.200) och fåglarna (steg 16.3.515). Högst åtta: djurens id är gruppens gånger åtta
const gruppStorlek = (s: State, art: VildArt, id: number, n0: number) => s.vilt?.[art]?.n?.[id] ?? Math.min(8, avrundaGrupp(n0 * viltBestand(s, art), id, VILDARTER[art].salt));
export const VARG_ID = 10_000_000; // vargarnas id börjar här (varg.ts), över hararnas
export const arKanin = (id: number) => id >= 0 && id < VARG_ID; // en död varg minskar inte hararnas bestånd (steg 16.3.194)
// TAKTER (steg.ts): beståndet växer, och grupperna som finns nu får sin storlek
export function viltSteg(s: State, dt: number) {
  for (const art of VILD_LIST) {
    const v = viltAv(s, art), { tal } = VILDARTER[art], kvar = Math.max(0, 1 - v.b / VILT.tak);
    v.b = Math.min(VILT.tak, v.b + (tal.vaxer * v.b + tal.invandrar) * kvar * dt * SEC / DAY);
    satStorlek(s, art, v);
  }
}
function satStorlek(s: State, art: VildArt, v: { b: number; n?: Record<number, number> }) {
  const n: Record<number, number> = {};
  for (const g of VILDARTER[art].alla(s)) n[g.id] = g.n;
  v.n = n;
}
// ett fällt djur (dodaDjur): gruppens storlek står fast, och beståndet minskar med ett djur av artens alla
function viltFallt(s: State, id: number) {
  const art = VILD_LIST.find(a => VILDARTER[a].har(id));
  if (!art) return; // vargen och björnen har inget bestånd här
  const v = viltAv(s, art); satStorlek(s, art, v); v.b = Math.max(0, v.b - 1 / VILDARTER[art].fullt(s));
}
export const radjurGrupper = (s: State, t = s.now, bara?: (x: number, y: number) => boolean) => flockGrupper(s, FLOCKARTER.radjur, t, bara);
// så långt (rutor) ett djur kan stå från flockens mitt: betet, flykten och vägen till land
export const flockUt = (f: FlockArt) => Math.max(f.tal.spridd, f.betar ? (f.betar.skogR + 1) * Math.SQRT2 : 0) + 1 + f.tal.fly * f.tal.flyMax + 5.5 * Math.SQRT2 + 1;
// där flockens djur vilar (steg 16.3.518): varsin plats bland träden som står nu, så nära flockens mitt som möjligt och minst avstand
// från varandra, dit det går att gå över land. Färre än n när skogen inom skogR rutor inte räcker
function vilplatser(s: State, f: FlockArt, g: Kaningrupp, skogR: number, vt: Uint8Array | number[]) {
  const trees = groundOf(s).trees, ut: { x: number; y: number }[] = [], x0 = Math.floor(g.x), y0 = Math.floor(g.y);
  for (let r = 0; r <= skogR; r++) for (let k = 0, varv = Math.max(1, 8 * r), fran = Math.floor(hash(g.id, r, 17) * varv); k < varv; k++) {
    const q = r ? (fran + k) % varv : 0, sida = r ? Math.floor(q / (2 * r)) : 0, u = q - sida * 2 * r - r; // rutorna i ringen r, runt från en slumpad
    const x = x0 + (sida === 0 ? u : sida === 1 ? r : sida === 2 ? -u : -r), y = y0 + (sida === 0 ? -r : sida === 1 ? u : sida === 2 ? r : -u), i = y * W + x;
    if (!inMap(x, y) || !(trees[i] >= FOREST) || vt[i] === T.Vatten) continue;
    const p = { x: x + 0.3 + 0.4 * hash(g.id, i, 19), y: y + 0.3 + 0.4 * hash(g.id, i, 23) };
    if (ut.some(o => Math.hypot(o.x - p.x, o.y - p.y) < f.tal.avstand) || !overLand(vt, g, p)) continue;
    if (ut.push(p) >= g.n) return ut;
  }
  return ut;
}
// var artens djur håller till under dygnet (viltVag): varje djur kring flockens mitt så stor del av dygnet som arten är ute och betar,
// och resten på sin viloplats. En art utan betar är kring flockens mitt hela dygnet
const uteDelar: Record<string, number> = {};
const uteDel = (f: FlockArt) => uteDelar[f.art] ??= f.betar ? Array.from({ length: 24 * 60 }, (_, m) => f.betar!.ute(lightLevel(m * MIN))).reduce((a, b) => a + b, 0) / (24 * 60) : 1;
function flockHall(s: State, f: FlockArt): Hall[] {
  const vt = vattenNu(s), del = uteDel(f);
  return flockGrupper(s, f).flatMap(g => {
    const vila = f.betar ? vilplatser(s, f, g, f.betar.skogR, vt) : [];
    return [{ x: g.x, y: g.y, v: g.n - vila.length * (1 - del) }, ...vila.map(q => ({ ...q, v: 1 - del }))]; // utan skog nära vilar den där den är
  });
}
// dit djuret i q flyr från folket (steg 16.3.635): den första torra platsen utanför skrämselavståndet från alla, inte för nära de andra
// i flocken (nara), i hållen rakt bort från den närmaste och mer och mer åt sidan, ett språng bort eller längre. Hellre dit det kan
// springa över land; annars simmar det. Är det omringat är det platsen längst från närmaste människa, aldrig den gamla
const FLYKT_VARV = 8; // så många håll åt var sida som prövas, från rakt bort till rakt fram
function flyktplats(f: FlockArt, id: number, q: { x: number; y: number }, folk: readonly { x: number; y: number }[], nara: readonly { x: number; y: number }[], vt: Uint8Array | number[]) {
  const { radd, fly, flyMax, avstand } = f.tal, ppl = folk.filter(p => avst(p, q) < radd + fly * flyMax);
  const fran = (c: { x: number; y: number }) => ppl.reduce((m, p) => Math.min(m, avst(p, c)), Infinity);
  const near = ppl.reduce((a, p) => avst(p, q) < avst(a, q) ? p : a), rakt = avst(near, q) > 0.01 ? Math.atan2(q.y - near.y, q.x - near.x) : hash(id, 9, 7) * Math.PI * 2;
  let simmar: { x: number; y: number } | undefined, bast: { x: number; y: number } | undefined, langst = -1;
  for (let i = 0; i <= 2 * FLYKT_VARV; i++) for (let k = 2; k <= 2 * flyMax; k++) {
    const v = rakt + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / FLYKT_VARV, c = { x: q.x + Math.cos(v) * fly * k / 2, y: q.y + Math.sin(v) * fly * k / 2 };
    if (c.x < 0.2 || c.y < 0.2 || c.x > W - 0.2 || c.y > H - 0.2 || vt[Math.floor(c.y) * W + Math.floor(c.x)] === T.Vatten) continue;
    const d = fran(c), fri = d > radd;
    if (d > langst) { langst = d; bast = c; }
    if (!fri || nara.some(o => avst(o, c) < avstand)) continue;
    if (overLand(vt, q, c)) return c;
    simmar ??= c;
  }
  return simmar ?? bast ?? q;
}
// artens djur vid tiden t: vart och ett betar kring flockens mitt och springer undan från folk som kommer nära (folk: var folket
// syns, från gränssnittet). Ett fällt djur är borta
export function flockOf(s: State, f: FlockArt, t = s.now, folk?: readonly { x: number; y: number }[], bara?: (x: number, y: number) => boolean): Djur[] {
  const ppl = folk ?? skrammande(s), out: Djur[] = [], vt = vattenNu(s), torr = (q: { x: number; y: number }) => vt[Math.floor(q.y) * W + Math.floor(q.x)] !== T.Vatten;
  const doda = new Set(s.djurDoda?.map(d => d.id)), BETA = f.tal.betaSek * SEC, R = f.tal;
  const ute = f.betar ? f.betar.ute(lightLevel(t)) : 1, trees = groundOf(s).trees; // hur långt ut ur skogen flocken är (steg 16.3.518)
  const oppet = (q: { x: number; y: number }) => { const i = Math.floor(q.y) * W + Math.floor(q.x); return inMap(Math.floor(q.x), Math.floor(q.y)) && isSoil(vt[i]) && trees[i] < FOREST; };
  for (const g of flockGrupper(s, f, t, kastSok(s, t, bara))) for (let j = 0, vila = f.betar && ute < 1 ? vilplatser(s, f, g, f.betar.skogR, vt) : []; j < g.n; j++) {
    const id = g.id * 8 + j;
    if (doda.has(id)) continue;
    // betet: en plats en stund, sedan några sekunders gång till nästa. Den som har sin tid ute (betar) väljer platser på öppen mark
    const u = t / BETA + hash(id, 3, 5) * 10, k = Math.floor(u), fr = u - k;
    const at = (n: number) => {
      let q = { x: g.x, y: g.y };
      for (let v = 0; v < (f.betar ? 8 : 1); v++) {
        const a = hash(id, n, 1 + v * 2) * Math.PI * 2, r = R.spridd * Math.sqrt(hash(id, n, 2 + v * 2));
        q = { x: g.x + Math.cos(a) * r, y: g.y + Math.sin(a) * r };
        if (oppet(q)) break;
      }
      return q;
    };
    const vid = vila[j] ?? (ute < 1 ? at(0) : undefined); // platsen där den står när den inte betar: utan skog nära stannar den där den är
    let a = vid ?? { x: g.x, y: g.y }, { x, y } = a;
    if (ute > 0) {
      a = at(k);
      const b = at(k + 1), ga = fr > 0.8 ? (fr - 0.8) / 0.2 : 0;
      x = a.x + (b.x - a.x) * ga; y = a.y + (b.y - a.y) * ga;
      if (vid) { x = vid.x + (x - vid.x) * ute; y = vid.y + (y - vid.y) * ute; }
    }
    let q = { x: clamp(x, 0.2, W - 0.2), y: clamp(y, 0.2, H - 0.2) };
    if (!torr(q)) q = [a, g].map(c => ({ x: clamp(c.x, 0.2, W - 0.2), y: clamp(c.y, 0.2, H - 0.2) })).find(torr) ?? landNara(vt, q);
    // flocken sprider ut sig (steg 9.2.50): ett djur som står för nära ett annat i flocken går undan till avstand
    for (const o of out) {
      if (o.grupp !== g.id) continue;
      const dx = q.x - o.x, dy = q.y - o.y, d = Math.hypot(dx, dy);
      if (d >= R.avstand) continue;
      const v = d > 0.01 ? Math.atan2(dy, dx) : hash(id, 9, 3) * Math.PI * 2, nq = { x: clamp(o.x + Math.cos(v) * R.avstand, 0.2, W - 0.2), y: clamp(o.y + Math.sin(v) * R.avstand, 0.2, H - 0.2) };
      if (torr(nq)) q = nq;
    }
    out.push({ id, art: f.art, x: q.x, y: q.y, grupp: g.id });
  }
  // den som har någon inom skrämselavståndet flyr, efter att alla fått sin plats: de som står kvar håller den avstånd till
  const djur = kastade(s, t, vt, out), radda = (d: Djur) => ppl.some(p => avst(p, d) <= R.radd), star = djur.filter(d => !radda(d));
  return star.length === djur.length ? djur : djur.map(d => {
    if (star.includes(d)) return d;
    const n: Djur = { ...d, ...flyktplats(f, d.id, d, ppl, star.filter(o => o.grupp === d.grupp), vt), flyr: true };
    star.push(n);
    return n;
  });
}
export const radjurOf = (s: State, t = s.now, folk?: readonly { x: number; y: number }[], bara?: (x: number, y: number) => boolean) => flockOf(s, FLOCKARTER.radjur, t, folk, bara);
// alla flockarters djur
export const flockdjurOf = (s: State, t = s.now, folk?: readonly { x: number; y: number }[], bara?: (f: FlockArt, x: number, y: number) => boolean) =>
  FLOCK_LIST().flatMap(f => flockOf(s, f, t, folk, bara && ((x, y) => bara(f, x, y))));

// ---------- fåglarna (steg 6.6.3) ----------
// En enda fågel i registret med tre utseenden efter platsen: skogsduvan inne i skogen, ripan på öppen mark och orren i
// skogskanten däremellan. De är samma djur och ger samma saker. Fåglarna sitter i små flockar (1–3) på marken, i skogen och
// på öppen mark, och en flock håller till på samma plats en tid (livTim) innan den dyker upp på en ny. Den som kommer inom
// FAGEL.radd rutor får fågeln att flyga upp och landa en bit bort (fly). Missar en jägare, eller fäller en, flyger alla
// fåglar inom FAGEL.bort rutor bort från kartan, och nya kommer tillbaka efter aterTim timmar (s.faglarBorta). Spjutet
// träffar en fågel sällan (traff); snaran kommer senare (steg 7.5.10). Allt räknas ur flockens plats och klockan, som rådjuren;
// bara platserna (s.flockStart), beståndet (steg 16.3.515: en flock får sin storlek ur det när den dyker upp, som rådjurens), de fällda och platserna
// där fåglarna flugit bort sparas. Fåglarnas id ligger över FAG_G * 8
export const FAGEL = balans('fagel', {
  // beståndet växer tillbaka (steg 16.3.515, viltSteg): en kull har många ungar och nya fåglar flyger in, så det går fortare än för
  // rådjuret, men fåglarna får en kull om året och haren flera
  vaxer: 0.5, invandrar: 0.1,
  grupper: 5, // så många flockar på kartan samtidigt
  storlek: [1, 3], // fåglar i en flock (minst, högst)
  livTim: 12, // så många timmar håller en flock till på samma plats
  hemAvst: 8, // och minst så här långt från byns område
  startAvst: 10, // en flock dyker upp minst så här långt från en annan
  spridd: 1.2, // så långt (rutor) från flockens mitt fåglarna pickar
  pickSek: 25, // så länge en fågel pickar på en plats innan den tar några steg till nästa (ungefär)
  radd: 3, // så nära (rutor) en människa kommer innan fågeln flyger upp ...
  fly: 4, // ... och landar så här långt bort
  bort: 6, // en miss eller en fälld fågel: alla fåglar inom så här många rutor flyger bort från kartan ...
  aterTim: 6, // ... och nya kommer tillbaka efter så här många timmar
  traff: 0.31, // spjutet (eller stenen) träffar en fågel så här mycket sämre än en kanin
  upptack: 0.945, // fågeln ser jägaren på så här många gånger JAKT.upptack, före sin skygghet: 3,6 rutor i medeltal (jakt.ts, steg 16.3.520)
  dod: 0.05, // en fågel dör av träffar av den här graden sammanlagt
  kant: 2, // orren: en öppen ruta med skog inom så här många rutor
  agg: 0.04, // chansen per plock på våren att den som samlar hittar ett ägg (steg 16.3.262, samla i steg.ts): ett ägg ibland, några om dygnet i byn (steg 6.6.3)
});
export const FAGEL_UTSEENDE = ['orre', 'ripa', 'duva'] as const; // orren i skogskanten, ripan på öppen mark, skogsduvan i skogen
const FAG_LIV = FAGEL.livTim * HOUR, FAG_G = 30_000_000; // flockarnas id börjar här, fåglarnas vid FAG_G * 8
const BJ_G = 35_000_000, BJ_U = 36_000_000; // björnens id: BJ_G * 8 + året; ungarnas BJ_U * 8 + året * 2 + ungen
export const arFagel = (id: number) => id >= FAG_G * 8 && id < BJ_G * 8; // björnens id ligger över (steg 6.6.4)
const FAGEL_TRIVS: Trivs = { plats: 'alla', tal: FAGEL }; // jord i skogen och på öppen mark
visaPlatser('fagel', FAGEL_TRIVS);
const fagTid = (k: number) => (k * FAG_LIV) / FAGEL.grupper;
const fagEpok = (k: number, t: number) => Math.floor((t - fagTid(k)) / FAG_LIV);
export interface Fagelflock extends Kaningrupp { u: number } // u: utseendet (FAGEL_UTSEENDE)
// var fågelflock k håller till under sin tid e (som flockStart), med utseendet efter platsen (0 orre, 1 ripa, 2 skogsduva)
function fagStart(s: State, k: number, e: number): Flockstart | null {
  const t0 = fagTid(k) + e * FAG_LIV;
  return tidensStart<Flockstart>(s, 'fagel', k, e, t0, () => s.flockStart?.fagel, () => (s.flockStart ??= {}).fagel ??= {}, () => {
    const st = dragStart(s, FAGEL_TRIVS, s.seed * 59 + k * 1031 + e * 7919, k, j => fagStart(s, j, fagEpok(j, t0)), FAGEL);
    if (!st) return null;
    const i = Math.floor(st.y) * W + Math.floor(st.x), trees = groundOf(s).trees;
    return { ...st, u: trees[i] >= FOREST ? 2 : vidSkog(trees, i, FAGEL.kant) ? 0 : 1 };
  });
}
// har fåglarna vid (x, y) flugit bort från kartan vid tiden t
const borta = (s: State, x: number, y: number, t: number) => !!s.faglarBorta?.some(b => t >= b.t && t < b.t + FAGEL.aterTim * HOUR && Math.hypot(b.x - x, b.y - y) < FAGEL.bort);
// fåglarna inom FAGEL.bort rutor från (x, y) flyger bort från kartan vid tiden t; det som är äldre än återkomsten glöms
export function faglarFlygerBort(s: State, x: number, y: number, t: number) {
  s.faglarBorta = [...(s.faglarBorta ?? []).filter(b => s.now - b.t < FAGEL.aterTim * HOUR), { x, y, t }];
}
// flockarna vid tiden t: de som syns, och med alla också de som flugit bort en stund och de som är tomma. De behåller sin storlek
// tills de är tillbaka (satStorlek)
export function fagelFlockar(s: State, t = s.now, bara?: (x: number, y: number) => boolean, alla = false): Fagelflock[] {
  const ut: Fagelflock[] = [];
  for (let k = 0; k < FAGEL.grupper; k++) {
    const e = fagEpok(k, t), st = fagStart(s, k, e);
    if (!st || (bara && !bara(st.x, st.y)) || !alla && borta(s, st.x, st.y, t)) continue;
    const id = FAG_G + e * FAGEL.grupper + k, n = gruppStorlek(s, 'fagel', id, st.n); // storleken följer beståndet (steg 16.3.515)
    if (n > 0 || alla) ut.push({ id, x: st.x, y: st.y, n, u: st.u ?? 1 });
  }
  return ut;
}
export const FAGEL_UT = FAGEL.spridd + 1 + FAGEL.fly + 1; // så långt (rutor) en fågel kan sitta från flockens mitt
// fåglarna vid tiden t: var och en pickar kring flockens mitt och flyger upp och landar en bit bort när någon kommer nära
// (folk: var folket syns, från gränssnittet). En fälld fågel är borta
export function faglarOf(s: State, t = s.now, folk?: readonly { x: number; y: number }[], bara?: (x: number, y: number) => boolean): Djur[] {
  const ppl = folk ?? skrammande(s), out: Djur[] = [], vt = vattenNu(s), torr = (q: { x: number; y: number }) => vt[Math.floor(q.y) * W + Math.floor(q.x)] !== T.Vatten;
  const doda = new Set(s.djurDoda?.map(d => d.id)), PICK = FAGEL.pickSek * SEC;
  for (const g of fagelFlockar(s, t, kastSok(s, t, bara))) for (let j = 0; j < g.n; j++) {
    const id = g.id * 8 + j;
    if (doda.has(id)) continue;
    const u = t / PICK + hash(id, 3, 5) * 10, k = Math.floor(u), f = u - k;
    const at = (n: number) => { const a = hash(id, n, 1) * Math.PI * 2, r = FAGEL.spridd * Math.sqrt(hash(id, n, 2)); return { x: g.x + Math.cos(a) * r, y: g.y + Math.sin(a) * r }; };
    const a = at(k), b = at(k + 1), ga = f > 0.85 ? (f - 0.85) / 0.15 : 0;
    let x = a.x + (b.x - a.x) * ga, y = a.y + (b.y - a.y) * ga, near: { x: number; y: number } | undefined, nd = FAGEL.radd;
    for (const p of ppl) { const d = Math.hypot(x - p.x, y - p.y); if (d < nd) { nd = d; near = p; } }
    if (near) { const d = Math.max(0.01, nd); x += (x - near.x) / d * FAGEL.fly; y += (y - near.y) / d * FAGEL.fly; }
    let q = { x: clamp(x, 0.2, W - 0.2), y: clamp(y, 0.2, H - 0.2) };
    if (!torr(q)) q = [a, g].map(c => ({ x: clamp(c.x, 0.2, W - 0.2), y: clamp(c.y, 0.2, H - 0.2) })).find(torr) ?? landNara(vt, q);
    out.push({ id, art: 'fagel', x: q.x, y: q.y, grupp: g.id, u: g.u });
  }
  return kastade(s, t, vt, out);
}
// fågelns utseende ur dess id (flockens plats bestämmer det; fågeln är borta när flocken bytt plats)
export const fagelUtseende = (s: State, id: number, t = s.now) => fagelFlockar(s, t).find(g => g.id === Math.floor(id / 8))?.u ?? 1;

// ---------- viltet kring en plats (steg 16.3.514, fällorna i fisk.ts) ----------
// De vilda arter som en fälla kan ta och som har ett bestånd, var och en med sina grupper, sina djur och hur långt från gruppens mitt ett djur kan stå.
// viltVag: hur många djur som håller till inom r rutor från en ruta, räknat på platserna där de är under dygnet (hall): at för rutan,
// och mest för det högsta en ruta n rutor bort från (x, y) kan ha, i rad och kolumn. viltNara: djuren som står inom r rutor från rutan. taVilt: det närmaste djuret av arten bland dem är borta ur sin grupp
type Bara = (x: number, y: number) => boolean;
interface Hall { x: number; y: number; v: number } // en plats där djur håller till, och hur många djur det är i snitt över dygnet (v)
const kringMitten = (gs: Kaningrupp[]): Hall[] => gs.map(g => ({ x: g.x, y: g.y, v: g.n }));
export type VildArt = 'kanin' | 'fagel' | FlockArt['art'];
// Beståndet (viltSteg, viltFallt) räknas ur samma rader: tal säger hur fort det växer, fullt artens djur på kartan när byn grundades,
// alla grupperna som har en storlek nu, har om ett djur (id) är av arten, och salt är slumpen som avrundar gruppens storlek
interface Vildart { ut: () => number; hall: (s: State) => Hall[]; djur: (s: State, bara: Bara) => Djur[]; tal: { vaxer: number; invandrar: number }; fullt: (s: State) => number; alla: (s: State) => Kaningrupp[]; har: (id: number) => boolean; salt: number }
const VILDARTER: Record<VildArt, Vildart> = {
  kanin: { ut: () => KANIN_UT, hall: s => kringMitten(grupperOf(s)), djur: (s, bara) => djurOf(s, s.now, undefined, bara), tal: KANINER, fullt: s => kaningrupper(s) * mittStorlek(KANINER.storlek), alla: s => grupperOf(s), har: arKanin, salt: 0xca11 },
  fagel: { ut: () => FAGEL_UT, hall: s => kringMitten(fagelFlockar(s)), djur: (s, bara) => faglarOf(s, s.now, undefined, bara), tal: FAGEL, fullt: () => FAGEL.grupper * mittStorlek(FAGEL.storlek), alla: s => fagelFlockar(s, s.now, undefined, true), har: arFagel, salt: 0xfa61 },
  ...Object.fromEntries(FLOCK_LIST().map((f): [string, Vildart] => [f.art, { ut: () => flockUt(f), hall: s => flockHall(s, f), djur: (s, bara) => flockOf(s, f, s.now, undefined, bara), tal: f.tal, fullt: () => f.tal.grupper * mittStorlek(f.tal.storlek), alla: s => flockGrupper(s, f), har: id => flockArtAv(id) === f, salt: 0xf10c }])) as Record<FlockArt['art'], Vildart>,
};
const VILD_LIST = Object.keys(VILDARTER) as VildArt[];
const inomR = (x: number, y: number, r: number): Bara => (a, b) => Math.hypot(a - x - 0.5, b - y - 0.5) <= r;
export function viltVag(s: State, arter: readonly VildArt[], r: number) {
  const hall = arter.flatMap(a => VILDARTER[a].hall(s)), summa = (l: Hall[]) => l.reduce((n, h) => n + h.v, 0);
  return {
    at: (x: number, y: number) => { const nara = inomR(x, y, r); return summa(hall.filter(h => nara(h.x, h.y))); },
    mest: (x: number, y: number, n: number) => summa(hall.filter(h => Math.abs(Math.max(Math.abs(h.x - x - 0.5), Math.abs(h.y - y - 0.5)) - n) <= r)),
  };
}
// håller någon av arterna till inom r rutor (i rad och kolumn)? En billig fråga före letandet efter en plats (fallPlats)
export const viltInom = (s: State, arter: readonly VildArt[], x: number, y: number, r: number) => arter.some(a => VILDARTER[a].hall(s).some(h => h.v > 0 && Math.max(Math.abs(h.x - x), Math.abs(h.y - y)) <= r));
export function viltNara(s: State, arter: readonly VildArt[], x: number, y: number, r: number): Djur[] {
  const nara = inomR(x, y, r);
  return arter.flatMap(a => VILDARTER[a].djur(s, inomR(x, y, r + VILDARTER[a].ut())).filter(d => nara(d.x, d.y)));
}
export function taVilt(s: State, djur: readonly Djur[], art: Djur['art'], x: number, y: number) {
  const av = (d: Djur) => Math.hypot(d.x - x - 0.5, d.y - y - 0.5), d = djur.filter(q => q.art === art).sort((a, b) => av(a) - av(b))[0];
  if (d) dodaDjur(s, d.id);
}

// ---------- björnen (steg 6.6.4) ----------
// Björnen är sällsynt: högst en på kartan, och bara de år (dygn) då slumpen ur kartan och året säger det (chans). Den vandrar
// från våren till hösten och är borta under istiden (idet ritas inte). Den går långsamt mellan ställen där den äter: till
// bärbuskarna när bären är mogna (sommaren och hösten, oftast), annars till stranden där den fångar fisk. Vid varje ställe
// stannar den en stund (atTim) och går sedan till nästa inom vandra rutor. Den håller sig en bit från byplatsen (hemAvst).
// Vägen räknas ur kartan och klockan, så att björnen är densamma i båda lägena; inget sparas. Den tar ingenting ur
// buskarna eller sjön: maten den äter är bara det som syns. Hur den möter folk kommer i steg 6.6.5
export const BJORN = balans('bjorn', {
  chans: 0.5, // så stor del av åren (dygnen) utanför istiden som en björn vandrar på kartan
  hemAvst: 22, // den håller sig minst så här långt (rutor) från byplatsen
  vandra: 24, // och går högst så här långt (rutor) till nästa ställe där den äter
  atTim: 2, // så länge (timmar) den äter vid bärbuskarna eller fiskar vid stranden innan den går vidare
  fart: 8, // så fort den går (rutor per timme)
  bar: 0.7, // när bären är mogna går den till bärbuskarna så här ofta, annars till stranden
  ungar: 0.35, // så stor del av björnåren har den ungar med sig (steg 6.6.5), en eller två
  tvaUngar: 0.5, // av dem har den två ungar så här ofta
  ungeAvst: 1.4, // ungarna går så här nära (rutor) kring björnen
});
// artens värden i striden: djurregistret (DJUR i redskap.ts), också björnens (steg 6.6.5 och 6.6.6: hög styrka och uthållighet, långsam att vända men biter och slår hårt)
// björnungen (steg 6.6.5): liten och svag, men björnen försvarar den
export const stridOf = (art: Djur['art']): DjurStrid => djurStrid(art);
// stranden där björnen fiskar, en bit från byplatsen, så som kartan var när byn grundades
const bjornStrand = perKarta((seed): number[] => {
  const m = getMap(seed), strand = shoreOf(seed), ut: number[] = [];
  for (let i = 0; i < W * H; i++) if (strand[i] && m.tiles[i] !== T.Vatten && Math.hypot((i % W) - m.fire.x, Math.floor(i / W) - m.fire.y) >= BJORN.hemAvst) ut.push(i);
  return ut;
});
// bärbuskarna en bit från byplatsen. Buskarna växer fram med tiden (buskar.ts), så listan görs när björnens år börjar
function bjornBuskar(s: State): number[] {
  const g = groundOf(s), m = getMap(s.seed), ut: number[] = [];
  for (let i = 0; i < W * H; i++) if (busksort(g, i)?.bar && Math.hypot((i % W) - m.fire.x, Math.floor(i / W) - m.fire.y) >= BJORN.hemAvst) ut.push(i);
  return ut;
}
// ställena björnen väljer nästa mål bland vid tiden t, och hur ofta den tar vart och ett slag: bärbuskarna när bären är mogna,
// annars stranden. Under istiden finns ingen björn
const barMogna = (s: State, t: number) => (FYND.bar.arstid?.[ageIndex(s, t)] ?? 0) >= 1;
const barAndel = (s: State, t: number, buskar: readonly number[]) => barMogna(s, t) && buskar.length ? BJORN.bar : 0;
const bjornBorta = (s: State, t: number) => ageIndex(s, t) === ISTID;
// björnens lager i värmekartan (steg 16.3.517): samma ställen, vart och ett med hur ofta björnen väljer slaget. Räknas en gång i timmen
const bjornKartor = tvaDelar<{ tim: number; v: Float32Array }>();
function bjornKarta(s: State) {
  const tim = Math.floor(s.now / HOUR), d = egen(bjornKartor);
  let c = d.get(s);
  if (c?.tim === tim) return c.v;
  const v = new Float32Array(W * H);
  if (!bjornBorta(s, s.now)) {
    const buskar = bjornBuskar(s), del = barAndel(s, s.now, buskar);
    for (const i of bjornStrand(s.seed)) v[i] += 1 - del;
    for (const i of buskar) v[i] += del;
  }
  d.set(s, c = { tim, v });
  return v;
}
setViltPlats('bjorn', (s, i) => bjornKarta(s)[i]);
// går vägen från a till b över land
// (varje ruta linjen går genom, också den den bara skär ett hörn av)
function overLand(vt: Uint8Array | number[], a: { x: number; y: number }, b: { x: number; y: number }) {
  const dx = b.x - a.x, dy = b.y - a.y, sx = Math.sign(dx), sy = Math.sign(dy);
  let x = Math.floor(a.x), y = Math.floor(a.y);
  const x1 = Math.floor(b.x), y1 = Math.floor(b.y), tdx = sx ? Math.abs(1 / dx) : Infinity, tdy = sy ? Math.abs(1 / dy) : Infinity;
  let tx = sx ? (sx > 0 ? x + 1 - a.x : a.x - x) * tdx : Infinity, ty = sy ? (sy > 0 ? y + 1 - a.y : a.y - y) * tdy : Infinity;
  for (let k = 0; k < 4 * (W + H) && (x !== x1 || y !== y1); k++) {
    if (tx < ty) { x += sx; tx += tdx; } else { y += sy; ty += tdy; }
    if (vt[y * W + x] === T.Vatten) return false;
  }
  return true;
}
// björnens väg under dygnet: ställena den äter vid, med när den kommer fram och när den går. Vägen räknas en gång per dygn,
// med buskarna och vattnet som de är då, och sparas i byn (s.bjornVag), så att den är densamma efter inläsning och i
// gränssnittet. Andra dygn (testerna, gränssnittet före simuleringen) minns varje by för sig (bjornVagar). Den går bara över land
interface Bjornmal { x: number; y: number; fram: number; gar: number; bar: boolean }
const bjornVagar = tvaDelar<Map<number, Bjornmal[] | null>>();
function bjornVag(s: State, t: number): Bjornmal[] | null {
  const t0 = dygnStart(t), ar = yearNo(s, t);
  if (s.bjornVag?.t0 === t0) return s.bjornVag.v;
  const idag = !visning.pa && t0 === dygnStart(s.now);
  const d = egen(bjornVagar);
  let c = d.get(s);
  if (!c) d.set(s, c = new Map());
  if (!idag) { const v = bjornVagar.sim.get(s)?.get(t0) ?? c.get(t0); if (v !== undefined) return v; }
  if (c.size > 8) c.clear();
  const salt = s.seed * 61 + ar * 7927, fisk = bjornStrand(s.seed);
  let ut: Bjornmal[] | null = null;
  if (hash(salt, 1, 1) < BJORN.chans && fisk.length) {
    ut = [];
    const bar = bjornBuskar(s), vt = vattenNu(s), t1 = t0 + 24 * HOUR;
    let at = t0, fore: { x: number; y: number } | undefined;
    for (let k = 0; at < t1 && k < 200; k++) {
      const mogna = barMogna(s, at), lista = hash(salt, k, 2) < barAndel(s, at, bar) ? bar : fisk;
      let i = lista[Math.floor(hash(salt, k, 3) * lista.length)];
      if (fore) {
        const f0 = fore;
        i = Math.floor(f0.y) * W + Math.floor(f0.x); // hittar den inget nytt ställe stannar den där den är
        for (let f = 0; f < 32; f++) {
          const j = lista[Math.floor(hash(salt, k * 31 + f, 4) * lista.length)], q = { x: (j % W) + 0.5, y: Math.floor(j / W) + 0.5 };
          if (Math.hypot(q.x - f0.x, q.y - f0.y) <= BJORN.vandra && overLand(vt, f0, q)) { i = j; break; }
        }
      }
      const x = (i % W) + 0.5, y = Math.floor(i / W) + 0.5, fram = fore ? at + Math.hypot(x - fore.x, y - fore.y) / BJORN.fart * HOUR : at;
      ut.push({ x, y, fram, gar: fram + BJORN.atTim * HOUR, bar: bar.includes(i) && mogna });
      at = fram + BJORN.atTim * HOUR; fore = { x, y };
    }
  }
  if (idag) s.bjornVag = { t0, v: ut }; else c.set(t0, ut);
  return ut;
}
// björnen vid tiden t, om det finns en: borta under istiden och de år den inte kommer, och när den fällts (steg 6.6.6).
// ater: den äter bär eller fiskar just nu
export function bjornarOf(s: State, t = s.now, bara?: (x: number, y: number) => boolean): (Djur & { ater?: 'bar' | 'fisk' })[] {
  if (bjornBorta(s, t)) return [];
  const vag = bjornVag(s, t);
  if (!vag?.length) return [];
  const id = BJ_G * 8 + yearNo(s, t);
  if (s.bjornFalld === yearNo(s, t) || s.djurDoda?.some(d => d.id === id)) return [];
  let k = vag.findIndex(m => t < m.gar);
  if (k < 0) k = vag.length - 1;
  const m = vag[k], f = vag[k - 1];
  let x = m.x, y = m.y, ater: 'bar' | 'fisk' | undefined = m.bar ? 'bar' : 'fisk';
  if (f && t < m.fram) { const a = (t - f.gar) / (m.fram - f.gar); x = f.x + (m.x - f.x) * a; y = f.y + (m.y - f.y) * a; ater = undefined; }
  // i striden står björnen där striden har den (steg 9.2.29), och efter en strid den vunnit eller gett upp går den bort från
  // byn (steg 9.2.30): först dit, och där står den tills tiden är ute
  const sg = s.kartStrider?.find(g => g.djur?.some(d => d.art === 'bjorn' && d.id === id)), sk = sg && sg.st.kampar.find(k => k.id === sg.djur!.find(d => d.art === 'bjorn' && d.id === id)!.k);
  if (sk) { x = sk.x; y = sk.y; ater = undefined; } // (steg 10.1.18: striden på kartan)
  else if (s.bjornUndan && t >= s.bjornUndan.fran && t < s.bjornUndan.till) {
    const u = s.bjornUndan, a = Math.min(1, (t - u.fran) / ((u.till - u.fran) / 3));
    x = u.x0 + (u.x1 - u.x0) * a; y = u.y0 + (u.y1 - u.y0) * a; ater = undefined;
  }
  const ut: (Djur & { ater?: 'bar' | 'fisk' })[] = [], vt = vattenNu(s);
  // den som tornadon kastat (steg 16.3.194), men inte i striden eller när den redan gått undan därifrån den landade
  const kast = (d: (typeof ut)[number]) => d.id === id && (sk || s.bjornUndan && t >= s.bjornUndan.fran && t < s.bjornUndan.till && s.djurKast?.some(q => q.id === id && q.t < s.bjornUndan!.fran)) ? d : kastade(s, t, vt, [d])[0];
  const lagg = (d: (typeof ut)[number]) => { const q = kast(d); if (!bara || bara(q.x, q.y)) ut.push(q === d ? d : { ...q, ater: undefined }); };
  lagg({ id, art: 'bjorn', x, y, grupp: id, ater });
  // ungarna (steg 6.6.5) går tätt kring björnen, och aldrig ut i vattnet: där står de vid den
  const ar = yearNo(s, t), salt = s.seed * 61 + ar * 7927, n = hash(salt, 5, 5) < BJORN.ungar ? hash(salt, 6, 6) < BJORN.tvaUngar ? 2 : 1 : 0;
  if (n) {
    const doda = new Set(s.djurDoda?.map(d => d.id));
    for (let j = 0; j < n; j++) {
      const uid = BJ_U * 8 + ar * 2 + j, v = t / HOUR * 0.9 + j * 2.6 + hash(salt, 7, j) * 6;
      if (doda.has(uid)) continue;
      let ux = x + Math.cos(v) * BJORN.ungeAvst, uy = y + Math.sin(v) * BJORN.ungeAvst * 0.7;
      if (!inMap(ux, uy) || vt[Math.floor(uy) * W + Math.floor(ux)] === T.Vatten) { ux = x; uy = y; }
      lagg({ id: uid, art: 'bjornunge', x: ux, y: uy, grupp: id, ater });
    }
  }
  return ut;
}
// björnens ungar i år (steg 6.6.5): hur många som går med björnen just nu

// vargarna (steg 3.7.1, varg.ts): flockarna är sparade i byn, och vargarna går tätt kring flockens mitt, ledaren först.
// En varg står aldrig i vattnet (kodgenomgången 3.10.25): den går vid flockens mitt eller på närmaste land
export function vargarOf(s: State): Djur[] {
  const out: Djur[] = [], vt = vattenNu(s), torr = (q: { x: number; y: number }) => vt[Math.floor(q.y) * W + Math.floor(q.x)] !== T.Vatten;
  for (const f of s.vargar ?? []) f.vargar.forEach((id, j) => {
    const ang = hash(id, 4, 11) * Math.PI * 2 + s.now / (60 * SEC) * (hash(id, 7, 11) - 0.5), r = j ? 0.7 + 0.9 * hash(id, 5, 13) : 0;
    let q = { x: clamp(f.x + Math.cos(ang) * r, 0.2, W - 0.2), y: clamp(f.y + Math.sin(ang) * r, 0.2, H - 0.2) };
    if (!torr(q)) q = torr(f) ? { x: f.x, y: f.y } : landNara(vt, q);
    out.push({ id, art: 'varg', x: q.x, y: q.y, grupp: f.id });
  });
  return out;
}

// ---------- djuren som individer (steg 3.7.13) ----------
// Varje djur är en individ med ålder, styrka, snabbhet och skygghet (kaninen) eller mod (vargen, steg 3.7.1). Egenskaperna
// räknas ur djurets id kring artens värden i registret över kämpar (KAMPAR i kampar.ts), så att inget behöver sparas: björnen är
// modig och tålig, haren skygg och fågeln klen, och individen ligger högst INDIVID.spann från sin art (steg 16.3.520).
// Hälsan är förenklad: blod och sår som i striden, inga kroppsdelar, sjukdomar eller behov. Bara skadade och dödade djur
// sparas i byn (s.djurHalsa och s.djurDoda); blodet och såren läker med tiden, räknat ur klockan, och ett djur som läkt
// eller dött för länge sedan glöms. Allt är därför detsamma i båda lägena
export const INDIVID = balans('individ', {
  spann: 0.25, // styrka, snabbhet, tålighet och mod varierar så här mycket åt båda håll kring artens värde
  gammal: 0.7, // ett djur som levt mer än så här stor del av sin längsta ålder blir långsammare ...
  gammalFart: 0.4, // ... med upp till så här stor del av farten
  blodTim: 0.05, // så mycket blod kommer tillbaka per timme
  sarTim: 0.04, // så mycket sår (summan av skadornas grad) läker per timme
  minBlod: 0.05, // ett djur som tornadon kastat och som inte dör har minst så här mycket blod kvar (som rövarna)
  kastTim: 1, // ett djur som tornadon kastat går från där det landade tillbaka till sin flock eller sin väg på så här många timmar
  glomTim: 24, // ett dödat djur glöms efter så här många timmar (gruppen det hörde till har bytt plats då)
});
export interface DjurDrag { alder: number; styrka: number; snabbhet: number; talighet: number; mod: number; tamhet: number }
export interface DjurHalsa { id: number; blod: number; sar: number; t: number } // blod 0–1 och sår, sparat vid tiden t
// djurets egenskaper: ur id:t, kring artens värden. Ålder i år (ett dygn i verkligheten), styrka och snabbhet i artens
// mått (snabbhet gånger stridens fart), tålighet (1 = artens uthållighet är människans vanliga, 10) och mod 0–1 (artens mod av
// 20). Kaninens skygghet är 1 − mod, samma tal som vargens mod (steg 10.10.29), och ett vilt djur har tamhet 0
const UTH_VANLIG = 10, MOD_MAX = 20; // skalan för kroppens tal i KAMPAR
// artens egna värden i samma mått, som individen får sina kring
export const artDrag = (art: Djur['art']): DjurDrag => { const d = stridOf(art); return { alder: d.alder, styrka: d.styrka, snabbhet: d.fart, talighet: d.uthallighet / UTH_VANLIG, mod: d.mod / MOD_MAX, tamhet: 0 }; };
export function dragOf(art: Djur['art'], id: number): DjurDrag {
  const d = artDrag(art), v = (n: number) => 1 + (hash(id, n, 21) * 2 - 1) * INDIVID.spann;
  const alder = Math.floor(hash(id, 1, 21) * d.alder) + 1, aldr = Math.max(0, alder / d.alder - INDIVID.gammal) / (1 - INDIVID.gammal);
  return { alder, styrka: d.styrka * v(2), snabbhet: d.snabbhet * v(3) * (1 - INDIVID.gammalFart * aldr), talighet: d.talighet * v(6), mod: Math.min(1, d.mod * v(5)), tamhet: 0 };
}
// individens kropp i striden, i stället för artens: tåligheten är uthålligheten, så att artens tal bara räknas en gång
export function kroppAv(art: Djur['art'], id: number): Pick<DjurStrid, 'styrka' | 'uthallighet' | 'mod'> {
  const d = dragOf(art, id);
  return { styrka: d.styrka, uthallighet: d.talighet * UTH_VANLIG, mod: d.mod * MOD_MAX };
}
// djurets hälsa just nu: det sparade, läkt med tiden sedan dess
export function halsaOf(s: State, id: number): { blod: number; sar: number; dod: boolean } {
  if (s.djurDoda?.some(d => d.id === id)) return { blod: 0, sar: 0, dod: true };
  const h = s.djurHalsa?.find(x => x.id === id);
  if (!h) return { blod: 1, sar: 0, dod: false };
  const tim = (s.now - h.t) / HOUR;
  return { blod: Math.min(1, h.blod + INDIVID.blodTim * tim), sar: Math.max(0, h.sar - INDIVID.sarTim * tim), dod: false };
}
// efter en strid: djurets blod och sår just nu, eller att det dog. Läkta och glömda djur tas bort samtidigt
// ett djur som förlorat blod eller har sår minns byn; det som läkt helt glöms (steg 12.1.59: samma villkor på båda ställena)
const skadat = (h: { blod: number; sar: number }) => h.blod < 1 || h.sar > 0;
export function satDjurHalsa(s: State, id: number, blod: number, sar: number) {
  if (blod <= 0) { dodaDjur(s, id); return; }
  const h = (s.djurHalsa ?? []).filter(x => x.id !== id && skadat(halsaOf(s, x.id)));
  if (skadat({ blod, sar })) h.push({ id, blod, sar, t: s.now });
  s.djurHalsa = h.length ? h : undefined;
}
export function dodaDjur(s: State, id: number) {
  if (!s.djurDoda?.some(d => d.id === id)) viltFallt(s, id); // beståndet (steg 15.1.169)
  s.djurHalsa = s.djurHalsa?.filter(x => x.id !== id);
  if (!s.djurHalsa?.length) s.djurHalsa = undefined;
  s.djurDoda = [...(s.djurDoda ?? []).filter(d => s.now - d.t < INDIVID.glomTim * HOUR), { id, t: s.now }];
}

// ---------- det tornadon gör med ett vilt djur (steg 16.3.194, tornado.ts) ----------
// Djurens platser räknas ur kartan och klockan. Bara det som kastats sparas: hur långt från sin plats det landade och när.
// Därifrån går det tillbaka till sin flock (björnen till sin väg) på INDIVID.kastTim timmar, och sedan glöms det
export interface DjurKast { id: number; t: number; dx: number; dy: number }
const kastNu = (k: DjurKast, t: number) => t >= k.t && t < k.t + INDIVID.kastTim * HOUR;
// djuren där de är vid tiden t: de kastade på sin väg tillbaka från där de landade, aldrig i vattnet
function kastade<D extends Djur>(s: State, t: number, vt: Uint8Array | number[], djur: D[]): D[] {
  if (!s.djurKast) return djur;
  return djur.map(d => {
    const k = s.djurKast!.find(q => q.id === d.id && kastNu(q, t));
    if (!k) return d;
    const kvar = 1 - (t - k.t) / (INDIVID.kastTim * HOUR);
    let q = { x: clamp(d.x + k.dx * kvar, 0.2, W - 0.2), y: clamp(d.y + k.dy * kvar, 0.2, H - 0.2) };
    if (vt[Math.floor(q.y) * W + Math.floor(q.x)] === T.Vatten) q = landNara(vt, q);
    return { ...d, x: q.x, y: q.y };
  });
}
// ett kastat djur kan vara längre från sin flock än frågan om flockens mitt (bara) räknar med: då räknas alla flockar
const kastSok = (s: State, t: number, bara?: (x: number, y: number) => boolean) => s.djurKast?.some(k => kastNu(k, t)) ? undefined : bara;
export function kastaDjur(s: State, d: Djur, till: { x: number; y: number }) {
  // ett djur på väg tillbaka som kastas igen räknas från sin egen plats
  const fore = s.djurKast?.find(k => k.id === d.id && kastNu(k, s.now)), kvar = fore ? 1 - (s.now - fore.t) / (INDIVID.kastTim * HOUR) : 0;
  s.djurKast = [...(s.djurKast ?? []).filter(k => k.id !== d.id && kastNu(k, s.now)), { id: d.id, t: s.now, dx: till.x - d.x + (fore?.dx ?? 0) * kvar, dy: till.y - d.y + (fore?.dy ?? 0) * kvar }];
}
// ett djur som slagit i marken: blodet och såren efter hur svårt (grad)
export function saraDjur(s: State, id: number, grad: number) { const h = halsaOf(s, id); satDjurHalsa(s, id, Math.max(INDIVID.minBlod, h.blod - grad), h.sar + grad); }
import { harStaket } from './odling';
import { gastPaKartan } from './gast';
