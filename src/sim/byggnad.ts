import { eldPlats, getMap } from './karta';
import { fragaAndrad } from './fraga';
import { RECEPT } from './recept';
import { groundOf, nyttVatten, tileOf } from './mark';
import { H, State, T, W, inMap } from './typer';
import { balans } from './balans';
import { iVattnetNu } from './sjo';

// Balanstal (regel 8): hur väl ett rum skyddar mot kylan
//
// Ur den långa kodkartan (steg 16.1.47):
// Vad som står byggt: väggar, golv, öppningar, rum under tak, skydd mot kyla, sovplatser. Husen och bitarna slås upp med
// `husById`/`bitById`. Dörren hänger i öppningens bit (`Bit.dorr`). Den hängs i handlingen `dorr` (task.tool = sorten) i
// ett färdigt hus där man bor eller umgås (`dorrOppningar`, `utanDorr`, `kanHangaDorr`, `dorrSpot` och `finishDorr` i
// bygg.ts, projektet i projekt.ts med behovet `varme`). En ny sorts dörr blir en rad i `DORRAR`, en rad i `TEKNIK`, ett
// namn i `verktyg` för handlingen `dorr` och tre bilder i ikoner.ts (`ikon`, `ikon_karta` och `ikon_karta_v`, den
// stående bilden i en vägg som går uppåt, steg 3.10.7) Trädörren (steg 3.7.21): raden `tradorr` i `DORRAR` har `stanger`
// (den stängs mot vargarna); raderna står från sämst till bäst, och `dorrRang` säger vilken som är bättre.
export const BYGGNAD = balans('byggnad', {
  oppningLacker: 0.12, // så mycket sämre ett rum håller värmen för varje öppning
  kroppsvarme: 0.04, // varje människa i rummet värmer så här mycket (hur många som är där räknas, shelterOf)
  skyddMax: 0.9, // mer än så här skyddar inget rum mot kylan
  skinndorrTat: 0.6, // en skinndörr släpper ut så här mycket mindre värme än en öppen dörröppning (steg 2.2.16) ...
  tradorrTat: 0.85, // en trädörr släpper ut så här mycket mindre värme än en öppen dörröppning (steg 3.7.21) ...
});

// ---------- byggen ----------
// Varje ruta kan ha en vägg, ett golv eller en öppning. Väggar stänger vägen; en öppning är en lucka i väggen som man går
// igenom. Golv som är helt omgivet av väggar och öppningar är ett rum under tak (inget tak ritas).
// Vilka väggar och golv man kan bygga är teknik. Vilket hus man bygger bestämmer byn själv efter behov: när någon kan
// bygga väggar planerar den skickligaste byggaren ett hus för det mest akuta behovet (byggnader.ts).
type BitK = 'vagg' | 'golv' | 'oppning';
// en byggd eller planerad ruta. b = hur långt bygget kommit (1 = klart), mat = material som lagts på bygget,
// c = skick (1 = nytt), lp/lm = lagning: hur långt den kommit och material som lagts på den, dorr = dörren som hänger i en
// öppning (en rad i DORRAR), lera = när ett jordgolv som legat under vatten har torkat och blir jordgolv igen (steg 3.8.7, flod.ts)
export interface Bit { id: number; x: number; y: number; k: BitK; m: string; b: number; mat: number; c: number; hus?: number; lp?: number; lm?: number; dorr?: string; lera?: number; forb?: 1; fore?: Partial<Bit>; tj?: number; kl?: number; klp?: number; klm?: number; q?: number; fot?: number; fm?: number; mal?: { f: string; t: number }; pryd?: { k: string; q: number; mal?: { f: string; t: number } }; ny?: number } // ny = när väggen byggdes färdigt eller lagades senast (steg 16.3.22, bara bilden: husen åldras) // pryd.mal = den målade prydnaden (steg 16.3.21) // pryd = prydnaden på biten, en rad i PRYDNADER och kvaliteten (steg 16.3.20) // mal = färgen och när väggen målades (steg 16.3.18) // fot = stenfoten under väggen (steg 16.3.16): arbetet med den, 1 när den är lagd; fm = stenen som lagts i foten // q = golvets kvalitet, index i KVALITET (steg 16.3.15; saknas = normal) // forb = en förbättring (steg 7.2.10): byggs på nivån Förbättra, inte Tak; fore = biten som den var innan förbättringen planerades (slappForb i bygg.ts, steg 16.3.595);
// byggare = de som byggt en bit medan huset byggs första gången (steg 4.5.4.9), kom = var materialet kom ifrån (bygg.ts), fn = husets funktion (en rad i BYGGNADER, byggnader.ts; saknas = sovsal), ag = ägaren (ett familjehus)
// det som nyss hänt med huset (steg 9.2.94): utbyggt, bytt funktion eller bytt ägare, som husets panel visar en stund
export const NYSS_HUS = 12 * 3600 * 1000; // 12 timmar (ett halvt år i spelet, en halv dag i verkligheten)
export function husNytt(s: State, h: Hus, k: 'ut' | 'fn' | 'ag', text: string) { h.nytt = { k, t: s.now, text }; }
// en rektangel av ett hus, räknad med väggarna (steg 16.3.4)
export interface Rek { x: number; y: number; w: number; h: number }
// rek = husets rektanglar (steg 16.3.4); x, y, w, h = den yttre rektangeln som rymmer dem alla (setRek håller dem lika)
export interface Hus { tro?: number; flyttas?: number; flyttFran?: number; id: number; namn: string; rek: Rek[]; x: number; y: number; w: number; h: number; barUt?: number; klar?: number; varKlar?: number; kom?: Record<string, number>; fn?: string; ag?: number; tom?: number; om?: number; byggare?: number[]; rumFn?: Record<string, string>; rumNy?: Record<string, string>; nytt?: { k: 'ut' | 'fn' | 'ag'; t: number; text: string }; ut?: { x: number; y: number; w: number; h: number; rek: Rek[]; oppnas: [number, number, string][] } } // flyttas = det skadade huset byggs upp på en ny plats (huset med det id:t), flyttFran = det nya huset ersätter det skadade (steg 9.4.6); ut = utbyggnaden som pågår (steg 7.2.5): husets nya mått och väggen som öppnas sist; // rumFn = funktionen per rum när den skiljer sig från husets (steg 7.2.1, rumFnId i byggnader.ts), med rummets minsta ruta som nyckel; rumNy = rummens funktion när huset är klart (steg 16.3.5, rumNyKlar i bygg.ts); tom = sedan när byns hus inte används (husAnvand i byggnader.ts); om = när huset senast byggdes om (bytte funktion eller byggdes ut), så att det inte rivs strax efter (steg 16.3.82); varKlar = när huset först blev färdigt, sparat när en vägg rasar (klar nollas då)
// per material: vad som går åt per ruta, timmar för en ovan byggare (riktlinjen, steg 2.12.8: 20 minuter per vägg, 5 per ruta
// jordgolv och 10 trägolv; slaget är k, se TIDSLAG i tider.ts), slitage per timme, hur bra väggen håller värmen.
// storm = hur illa tornadon river väggen (tornado.ts; 1 om inget sägs).
// farg och ikon är bara bilden: färgen på kartan och symbolen i rutan under musen (simuleringen läser dem aldrig)
export interface Material { fin?: number; /* hur fint materialet är i ett rum, 0–1 (rummets finhet, steg 14.1.1) */ namn: string; k: BitK; item?: string; n: number; tim: number; slit: number; isol?: number; storm?: number; brinner?: number; tek?: string; nyaHus?: true; /* väggen husen byggs med när byn inte har en bättre: utan den byggs inga hus (steg 16.3.552) */ farg: number; ikon?: string; vag?: true; brygga?: true; gammal?: true; tjaras?: true; klina?: string; ligga?: number; suger?: number; monster?: true; fot?: { item: string; n: number; min: number } } // fot = det som läggs under väggen innan den byggs (steg 16.3.16) // monster = ett fint golv av materialet ligger i ett mönster (steg 16.3.15)
// ligga = hur det är att ligga på golvet (1 bättre, -1 kallt, saknas 0); suger = golvet suger upp smutsen, så att fläckarna bleknar så här många gånger så fort (saknas 1) // vag = väg eller brygga: ingen del av något hus, och när den förstörs blir rutan som förut // brinner = hur lätt väggen eller golvet tar eld (eldsvådorna, brand.ts); ett golv som brunnit blir jordgolv
export const MATERIAL: Record<string, Material> = {
  timmer: { fin: 0.5, namn: 'Timmervägg', k: 'vagg', item: 'virke', n: 2, /* av virke, de kluvna stockarna (steg 10.2.70): 2 virke är 10 ved */ tim: 20 / 60, slit: 0.0005, isol: 0.7, storm: 0.6, brinner: 1, tek: 'timmervagg', nyaHus: true, farg: 0x8a5e34, ikon: 'timmervagg', tjaras: true, klina: 'lerklining' }, // klina: tekniken som lägger lera på insidan (steg 16.3.11)
  // timmer på en fot av sten (steg 16.3.16, Byggsystemet: Väggarna): foten läggs först, och den håller timret från den blöta
  // marken, så att väggen slits tre tiondelar så fort som timret (v548b). Foten är vanliga stenar från marken, som inte huggs, så den
  // kräver bara det timmerväggen kräver och ingen frakt från berget (steg 16.3.404)
  stenfot: { fin: 0.6, namn: 'Timmer på stenfot', k: 'vagg', item: 'virke', n: 2, tim: 20 / 60, slit: 0.00015, isol: 0.7, storm: 0.6, brinner: 1, tek: 'timmervagg', farg: 0x8a5e34, ikon: 'stenfot', tjaras: true, klina: 'lerklining', fot: { item: 'sten', n: 3, min: 5 } },
  sten: { fin: 1, namn: 'Stenvägg', k: 'vagg', item: 'byggsten', n: 2, tim: 20 / 60, slit: 0.0001, isol: 0.85, storm: 0.3, tek: 'byggsten', farg: 0x61767a, ikon: 'stenvagg' }, // väggar av staplad sten (steg 10.10.7): varmare än timmer, brinner inte och slits en femtedel så fort
  stockvag: { namn: 'Stockväg', k: 'golv', item: 'virke', n: 1, tim: 10 / 60, slit: 1 / (50 * 24), brinner: 1, tek: 'stockvag', vag: true, farg: 0x8a6a3a, ikon: 'stockvag', tjaras: true }, // en väg (steg 7.3.7): utslitet efter ungefär 50 dygn (50 år i spelet)
  stenvag: { fin: 0.9, namn: 'Stenlagd väg', k: 'golv', item: 'byggsten', n: 1, tim: 10 / 60, slit: 1 / (250 * 24), tek: 'byggsten', vag: true, farg: 0x8a9c9e, ikon: 'stenvag' }, // stenbron (steg 10.10.6): brinner inte, och slits fem gånger långsammare än stockvägen (utslitet efter ungefär 250 dygn, 250 år i spelet)
  brygga: { namn: 'Brygga', k: 'golv', item: 'virke', n: 1, tim: 10 / 60, slit: 1 / (50 * 24), brinner: 1, tek: 'brygga', vag: true, brygga: true, farg: 0x8a6a3a, ikon: 'brygga', tjaras: true }, // över vatten (steg 7.3.9): man kan gå och stå på den
  ris: { fin: 0.2, namn: 'Risvägg', k: 'vagg', item: 'grenar', n: 5, tim: 20 / 60, slit: 0.002, isol: 0.55, storm: 1.5, brinner: 1.5, farg: 0x6b4a2a, ikon: 'risvagg', gammal: true }, // äldre sparfiler: risväggar byggs inte längre men kan lagas
  jord: { fin: 0.1, namn: 'Jordgolv', k: 'golv', n: 0, tim: 5 / 60, slit: 0, farg: 0x7a5a3a },
  tra: { fin: 0.8, namn: 'Trägolv', k: 'golv', item: 'plankor', n: 1, tim: 10 / 60, slit: 0.0002, brinner: 1, tek: 'klyvplats', /* en planka per ruta (steg 10.2.90) */ farg: 0xa07446, ikon: 'tragolv', ligga: 1, monster: true },
  ho: { fin: 0.2, namn: 'Golv av hö', k: 'golv', item: 'torrgras', n: 1, tim: 5 / 60, slit: 0.002, brinner: 2, farg: 0xd2b866, ikon: 'hogolv', ligga: 1 }, // äldre sparfiler: hö-golv läggs inte längre, slits till jordgolv
  // lergolvet och stengolvet (steg 16.3.13, Byggsystemet: Golven): lergolvet suger upp smutsen, stengolvet slits nästan inte och är kallt att ligga på
  lergolv: { fin: 0.3, namn: 'Lergolv', k: 'golv', item: 'lera', n: 1, tim: 5 / 60, slit: 0.0005, tek: 'lerklining', suger: 2, farg: 0xb8956a, ikon: 'lergolv' },
  stengolv: { fin: 0.9, namn: 'Stengolv', k: 'golv', item: 'byggsten', n: 1, tim: 10 / 60, slit: 0.00002, tek: 'byggsten', ligga: -1, monster: true, farg: 0xa0947d, ikon: 'stengolv' },
  lera: { fin: 0, namn: 'Lera', k: 'golv', n: 0, tim: 5 / 60, slit: 0, farg: 0x5c4630 }, // ett jordgolv som legat under vatten (steg 3.8.7, flod.ts): ingen sover där, och det blir jordgolv igen när det torkat
  oppning: { namn: 'Öppning', k: 'oppning', n: 0, tim: 0, slit: 0, farg: 0x7a5a3a },
};// den klinade väggen (steg 16.3.11, Byggsystemet: Väggarna): lera på insidan av en timmervägg, som klinas, slits och lagas för sig.
// lera per väggruta, minuter arbete, hur väl den klinade väggen håller värmen och slitaget per timme (halvsliten efter ungefär 42 dygn)
export const KLINA = balans('klina', { lera: 1, min: 5, isol: 0.8, slit: 0.0005 });


// ---------- dörrarna (steg 2.2.16) ----------
// Dörrarna kommer i nivåer: först en öppning, sedan en hängd hud, sist en riktig dörr (7.2.1). Varje sort är en rad: tekniken
// (tek, samma id i TEKNIK, teknik.ts), materialet (av), minuterna (min) och hur mycket mindre värme den släpper ut än en
// öppning (tat). Den hängs i handlingen dorr (task.tool = sorten, bygg.ts) i ett färdigt hus där man bor eller umgås. En ny
// sorts dörr blir en rad här, en rad i TEKNIK, ett namn i verktyg för handlingen dorr (handlingar.ts) och två bilder i ikoner.ts.
// Raderna står i ordning från den sämsta till den bästa: en bättre dörr ersätter en sämre, aldrig tvärtom (utanDorr i bygg.ts).
// stanger = dörren stängs när någon gömmer sig i huset, och djur kommer aldrig igenom den (steg 3.7.21, varg.ts); en skinndörr
// håller bara värmen inne och stoppar ingen
export interface DorrDef { namn: string; ikon: string; tek: string[]; av: Record<string, number>; min: number; tat: number; gor: string; forsta: string; stanger?: true; last?: true } // last = låst: bommad också när huset är tomt (steg 12.5.6)
export const DORRAR = {
  skinndorr: {
    namn: 'Skinndörr', ikon: 'skinndorr', tek: ['skinndorr'], av: RECEPT.skinndorr.av, min: RECEPT.skinndorr.min, tat: BYGGNAD.skinndorrTat,
    gor: 'Hänger en hud i dörröppningen.',
    forsta: '{namn} hängde byns första skinndörr i en dörröppning. Huset håller värmen bättre.',
  },
  tradorr: {
    namn: 'Trädörr', ikon: 'tradorr', tek: ['tradorr'], av: RECEPT.tradorr.av, min: RECEPT.tradorr.min, tat: BYGGNAD.tradorrTat, stanger: true,
    gor: 'Hänger en dörr av trä i dörröppningen.',
    forsta: '{namn} hängde byns första trädörr. Den håller värmen inne och kan stängas mot vargarna.',
  },
  // den låsta dörren (steg 12.5.6, Järnet: Den låsta dörren): lika tät som trädörren, och bommad också när huset är tomt
  lasdorr: {
    namn: 'Låst dörr', ikon: 'lasdorr', tek: ['las'], av: RECEPT.lasdorr.av, min: RECEPT.lasdorr.min, tat: BYGGNAD.tradorrTat, stanger: true, last: true,
    gor: 'Hänger en dörr av trä med ett lås av järn i dörröppningen.',
    forsta: '{namn} hängde byns första låsta dörr. Den är stängd också när ingen är hemma.',
  },
} satisfies Record<string, DorrDef>;
export type DorrSlag = keyof typeof DORRAR;
export const DORR_LIST = Object.keys(DORRAR) as DorrSlag[];
export const dorrDef = (k?: string): DorrDef | undefined => k ? (DORRAR as Record<string, DorrDef>)[k] : undefined;
// dörrens plats i ordningen (−1 = ingen dörr)
export const dorrRang = (k?: string) => k ? DORR_LIST.indexOf(k as DorrSlag) : -1;

export const bitsOf = (s: State) => (s.byggen ??= []);
// bryggan och öppningen frågas genom fälten i MATERIAL (steg 16.3.131), aldrig genom materialets namn: en bit är en brygga
// när materialet har fältet brygga, och ett material som inte kräver något arbete (tim: 0, öppningen) är klart direkt
export const arBrygga = (b?: { m: string }) => !!b && !!MATERIAL[b.m]?.brygga;
export const klarDirekt = (m: string) => MATERIAL[m]?.tim === 0;
// en ny bit av materialet m i huset hus, med det som hör till den (extra), sist i byggena; klar direkt om den inte kräver arbete
export function nyBit(s: State, x: number, y: number, m: string, hus?: number, extra?: Partial<Bit>): Bit {
  s.nextBit ??= 1;
  const b: Bit = { id: s.nextBit++, x, y, k: MATERIAL[m]?.k ?? 'vagg', m, b: klarDirekt(m) ? 1 : 0, mat: 0, c: 1, hus, ...extra };
  bitsOf(s).push(b);
  return b;
}
export const housesOf = (s: State) => (s.hus ??= []);
export const husById = (s: State, id?: number) => housesOf(s).find(h => h.id === id);
// ---------- husets rektanglar (steg 16.3.4) ----------
// den minsta rektangeln som rymmer alla rektanglarna
export const yttre = (rek: Rek[]): Rek => { const x = Math.min(...rek.map(r => r.x)), y = Math.min(...rek.map(r => r.y)); return { x, y, w: Math.max(...rek.map(r => r.x + r.w)) - x, h: Math.max(...rek.map(r => r.y + r.h)) - y }; };
// husets rektanglar sätts, och yttermåtten följer med
export function setRek(h: Hus, rek: Rek[]) { h.rek = rek.map(r => ({ x: r.x, y: r.y, w: r.w, h: r.h })); Object.assign(h, yttre(h.rek)); }
// ligger rutan (x, y) i huset, väggarna medräknade?
export const iHusRek = (h: Hus, x: number, y: number) => h.rek.some(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
// ligger rutan innanför husets väggar?
export const inneIHus = (h: Hus, x: number, y: number) => h.rek.some(r => x > r.x && y > r.y && x < r.x + r.w - 1 && y < r.y + r.h - 1);
// golvrutorna innanför väggarna i alla rektanglarna
export const husInne = (h: { rek: Rek[] }) => h.rek.reduce((a, r) => a + Math.max(0, r.w - 2) * Math.max(0, r.h - 2), 0);
// husets rutor med väggarna, varje ruta en gång
export function husRutor(h: Hus) { const ut = new Set<number>(); for (const r of h.rek) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) ut.add(y * W + x); return [...ut]; }
// ligger någon av husets rektanglar närmare än m rutor från rektangeln x, y, w, hh?
export const rekNara = (h: Hus, x: number, y: number, w: number, hh: number, m: number) => h.rek.some(r => x < r.x + r.w + m && r.x < x + w + m && y < r.y + r.h + m && r.y < y + hh + m);
export const bitById = (s: State, id?: number) => bitsOf(s).find(b => b.id === id);
// en väg eller brygga försvinner: en brand, en tornado eller slitaget (steg 7.3.7)
export function vagBort(s: State, b: Bit) {
  const brygga = MATERIAL[b.m].brygga;
  s.byggen = bitsOf(s).filter(q => q !== b);
  if (brygga) { s.bryggV = (s.bryggV ?? 0) + 1; nyttVatten(s); } // vägsökningen ser att bryggan är borta (annars går man på en brygga som inte finns och hamnar i vattnet)
  touch(s);
  // den som stod på bryggan när den försvann hamnar på närmaste lediga ruta, inte i vattnet
  if (brygga) for (const p of s.people) if (p.died === undefined && p.left === undefined && p.ute === undefined && Math.floor(p.x) === b.x && Math.floor(p.y) === b.y) { const f = freeNear(s, b.x, b.y); p.x = f.x + 0.5; p.y = f.y + 0.5; }
}
export const touch = (s: State) => { s.byggV = (s.byggV ?? 0) + 1; fragaAndrad(s); };

// ---------- rutnätet: vad som står var, och vilka rum det blir ----------
export interface Rum { id: number; tiles: number[]; walls: number[]; open: number; hus?: number; golv?: number[] } // tiles = de färdiga golvrutorna (under tak); golv = alla golvrutor i rummet, också de som läggs om (rummets nyckel, rumNyckel, steg 16.3.29)
interface Grid { v: number; at: Map<number, Bit>; solid: Uint8Array; tak: Int32Array; rooms: Rum[]; brygga: Uint8Array }
const grids = new WeakMap<State, Grid>();
let uteKo = new Int32Array(0); // arbetsytan för rutorna utomhus i gridOf
export function gridOf(s: State): Grid {
  const v = s.byggV ?? 0;
  let g = grids.get(s);
  if (g && g.v === v) return g;
  const at = new Map<number, Bit>(), solid = new Uint8Array(W * H), wall = new Uint8Array(W * H), built = new Uint8Array(W * H);
  for (const b of bitsOf(s)) {
    const i = b.y * W + b.x; at.set(i, b); built[i] = 1;
    if (b.k === 'oppning' || (b.k === 'vagg' && b.b >= 1)) wall[i] = 1;
    if (b.k === 'vagg' && b.b >= 1) solid[i] = 1;
  }
  // allt som nås från kartans kant utan att gå genom en vägg eller öppning är utomhus
  // (rutan märks när den läggs i kön, så att varje ruta ligger där en gång: rutnätet görs om för varje bit som byggs, steg 16.3.652)
  if (uteKo.length !== W * H) uteKo = new Int32Array(W * H); // kartan kan ha vuxit
  const out = new Uint8Array(W * H), q = uteKo;
  let n = 0;
  const lagg = (i: number) => { if (!out[i] && !wall[i]) { out[i] = 1; q[n++] = i; } };
  for (let x = 0; x < W; x++) { lagg(x); lagg((H - 1) * W + x); }
  for (let y = 0; y < H; y++) { lagg(y * W); lagg(y * W + W - 1); }
  while (n) {
    const i = q[--n], x = i % W;
    if (x > 0 && !out[i - 1]) lagg(i - 1); if (x < W - 1 && !out[i + 1]) lagg(i + 1); if (i >= W && !out[i - W]) lagg(i - W); if (i < W * H - W && !out[i + W]) lagg(i + W);
  }
  // det inneslutna delas upp i rum; golvrutorna i ett rum är under tak
  const tak = new Int32Array(W * H).fill(-1), seen = new Uint8Array(W * H), rooms: Rum[] = [];
  for (let i0 = 0; i0 < W * H; i0++) {
    if (out[i0] || wall[i0] || seen[i0]) continue;
    const tiles: number[] = [], walls = new Set<number>(), st = [i0];
    let open = 0; seen[i0] = 1;
    while (st.length) {
      const i = st.pop()!; tiles.push(i);
      const x = i % W, y = (i - x) / W;
      for (const n of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) {
        if (n < 0) continue;
        if (wall[n]) { if (!walls.has(n)) { walls.add(n); if (at.get(n)!.k === 'oppning') open++; } continue; }
        if (!seen[n]) { seen[n] = 1; st.push(n); }
      }
    }
    const golv = tiles.filter(i => at.get(i)?.k === 'golv');
    const r: Rum = { id: rooms.length, tiles: golv.filter(i => at.get(i)!.b >= 1), golv, walls: [...walls], open, hus: at.get(tiles[0])?.hus };
    for (const i of r.tiles) tak[i] = r.id;
    rooms.push(r);
  }
  const brygga = new Uint8Array(W * H), vag = new Uint8Array(W * H);
  for (const b of bitsOf(s)) if (b.b >= 1 && MATERIAL[b.m].brygga) brygga[b.y * W + b.x] = 1; else if (b.b >= 1 && MATERIAL[b.m].vag) vag[b.y * W + b.x] = 1;
  g = { v, at, solid, tak, rooms, brygga };
  grids.set(s, g);
  const gr = groundOf(s); gr.solid = solid; gr.built = built; gr.vag = vag; // de färdiga vägarna: på myren tar de bort bromsen (markFart i vag.ts, steg 12.1.7)
  return g;
}
// en tänkt kopia av byn med samma bitar har samma rutnät (byggplan.ts, steg 16.3.469)
export const delaRutnat = (fran: State, till: State) => { grids.set(till, gridOf(fran)); };
export const bitAt = (s: State, x: number, y: number) => gridOf(s).at.get(Math.floor(y) * W + Math.floor(x));
export const isWall = (s: State, x: number, y: number) => inMap(x, y) && gridOf(s).solid[tileOf(x, y)] === 1;
// man kan inte stå här: vatten eller en vägg
export const blocked = (s: State, x: number, y: number) => { const i = Math.floor(y) * W + Math.floor(x); return getMap(s.seed).tiles[i] === T.Vatten && !gridOf(s).brygga[i] || !!s.flod && iVattnetNu(s, i) || isWall(s, x, y); }; // och översvämningens vatten (flod.ts)
// lägrets mitt under en översvämning (steg 3.8.7): elden, eller närmaste torra ruta när vattnet står över elden. Därifrån räknas
// vad man kan gå till; från en ruta under vattnet nås nästan ingenting, och då hamnade allt i lagret på samma ruta (by 42)
export function lagretsMitt(s: State) { const f = eldPlats(s); return s.flod ? freeNear(s, f.x, f.y) : f; }
// närmaste plats som inte är vatten eller vägg
// inte = rutan själv räknas inte (där en vägg ska byggas)
export function freeNear(s: State, x: number, y: number, inte = false) {
  if (!inte && !blocked(s, x, y)) return { x, y };
  for (let r = 1; r < 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const nx = x + dx, ny = y + dy;
    if (inMap(nx, ny) && !blocked(s, nx, ny)) return { x: nx, y: ny };
  }
  return { x, y };
}
// den lediga rutan utan rum som ligger närmast (x, y): det som görs utomhus (handlingens ute i ACTS, steg 15.1.61)
export function friUteNear(s: State, x: number, y: number) {
  const ok = (nx: number, ny: number) => inMap(nx, ny) && !blocked(s, nx, ny) && !roomAt(s, nx, ny);
  if (ok(x, y)) return { x, y };
  for (let r = 1; r < 20; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    if (ok(x + dx, y + dy)) return { x: x + dx, y: y + dy };
  }
  return freeNear(s, x, y);
}
export function roomAt(s: State, x: number, y: number): Rum | undefined {
  if (!inMap(x, y)) return;
  const g = gridOf(s), r = g.tak[tileOf(x, y)];
  return r >= 0 ? g.rooms[r] : undefined;
}
export const roofed = (s: State, x: number, y: number) => !!roomAt(s, x, y);
// hur väl rummet håller värmen: väggarnas material och skick, sämre för varje öppning (mindre när en dörr hänger där)
export function insulation(s: State, r: Rum) {
  const g = gridOf(s);
  let sum = 0, n = 0, open = 0;
  for (const i of r.walls) {
    const b = g.at.get(i)!;
    if (b.k === 'oppning') { open += 1 - (dorrDef(b.dorr)?.tat ?? 0); continue; }
    if (b.k !== 'vagg') continue;
    const M = MATERIAL[b.m], iso = M.isol ?? 0;
    sum += (M.klina ? iso + (KLINA.isol - iso) * (b.kl ?? 0) : iso) * (0.5 + 0.5 * b.c); n++; // den klinade väggen håller värmen bättre (steg 16.3.11)
  }
  return Math.max(0, (n ? sum / n : 0) - BYGGNAD.oppningLacker * open);
}
// den som är inne i ett rum kyls långsammare, och ju fler som är där, desto varmare håller de varandra
export const shelterOf = (s: State, r: Rum, folk: number) => Math.min(BYGGNAD.skyddMax, insulation(s, r) + BYGGNAD.kroppsvarme * folk);
