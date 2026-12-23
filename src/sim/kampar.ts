// Kämparna (steg 10.1.2, "Striden på kartan: Kämpar ur ett register" i designdokumentet): varje sort som kan slåss är en
// rad i registret KAMPAR. Människor, vargar, björnar och allt som kommer senare (en drake, hundra gnomer, väsen) är kämpar
// av samma slag, och striden (strid.ts) frågar raden i stället för att ha egna fall per djur. Raden säger kroppen (talen
// som en människa har som egenskaper), de naturliga vapnen (tänder, käftar, ramar; rader i VAPEN i strid.ts), skyddet
// (päls och hud: så stor del av varje träff det tar), farten och modet, och hur sorten bär sig åt i striden. En ny fiende
// är en ny rad här och nya vapen i VAPEN, inte ny kod i striden. Människans kropp står inte här: den kommer ur personen
// (personKampe i strid.ts).
//
// Ur den långa kodkartan (steg 16.1.47):
// `djurStrid(sort)` ger artens tal för djuren som individer (`djur.ts`).
import type { Vapen } from './strid';

// de naturliga vapnen: varje vapen (en rad i VAPEN) och dess andel av slagen. { bjornram: 2, bjornkaftar: 1 } = ramarna två gånger av tre.
// Ett vapen som ska nå den som står räcker längre än kroppen (STRID.kropp)
export type NaturVapen = Partial<Record<Vapen, number>>;
export interface KampeSort {
  namn: string; art: string; // "Vargen" och "Varg"
  alder?: number; // den längsta åldern i år (steg 3.7.13)
  kropp?: { styrka: number; uthallighet: number; mod: number; smidighet: number; skicklighet: number }; // saknas för människan
  fart: number; // gånger STRID.fart
  vapen: NaturVapen; // de naturliga vapnen och hur ofta vart och ett används, det vanliga först (steg 16.3.370)
  skydd: number; // päls och hud tar så här stor del av varje träff (0–1)
  naturligt: boolean; // vapnet är en del av kroppen: det tappas aldrig, tas inte ifrån den där vapen inte får användas, och den tar inte upp något från marken
  parerar: boolean; // kan parera ett slag (duckar gör alla efter smidigheten)
  kryper: boolean; // kan bli liggande med skadade ben och krypa undan; de andra går så länge de lever
  raddar: boolean; // går till en vän som ligger och blöder
  avstar: boolean; // kan dra sig undan före första slaget när modet inte räcker
  leder: boolean; // kan vara ledare som går först
  gerTill: boolean; // det går att ge upp till den (steg B.24): till en människa, men inte till ett djur
  // djuren i striden (steg B.25, Striden på kartan: Djuren i striden): djuren har inget stridsmod. Raden säger tiden tills sorten flyr när
  // den är hel och när den är svårt skadad (sekunder på klockan; däremellan efter smärtan, 0 = direkt, Infinity = aldrig), hur många
  // rutor den följer efter den som flyr (räknat från där hen vände; ungar = när honan har ungar med sig) och hur länge den i snitt
  // fortsätter att slå den som ligger (0 = aldrig). Tiderna är snitt: chanser per tid. Människan har ingen rad: hon har modet och avsikten
  fly?: { hel: number; skadad: number; folj: number; ungar?: number; nere: number };
  flock: boolean; // en flock: när hälften av dem som var med inte står kvar flyr de andra på halva tiden (STRID.flockHalv)
  vander?: true; // vänder sig mot den som senast skadade den (vildsvinet)
}
const manniska: KampeSort = { namn: 'Människan', art: 'Människa', fart: 1, vapen: { hand: 1 }, skydd: 0, naturligt: false, parerar: true, kryper: true, raddar: true, avstar: true, leder: true, gerTill: true, flock: false };
// ett djur: slåss med kroppen, parerar inte, kryper inte, räddar ingen och drar sig inte undan i förväg
const djur = (namn: string, art: string, alder: number, kropp: NonNullable<KampeSort['kropp']>, fart: number, vapen: Vapen | NaturVapen, fly: NonNullable<KampeSort['fly']>, o: Partial<KampeSort> = {}): KampeSort =>
  ({ namn, art, alder, kropp, fart, vapen: typeof vapen === 'string' ? { [vapen]: 1 } : vapen, skydd: 0, naturligt: true, parerar: false, kryper: false, raddar: false, avstar: false, leder: false, gerTill: false, flock: false, fly, ...o });
const MIN = 60, ALDRIG = Infinity, DIREKT = 0;
export const KAMPAR = {
  manniska,
  kanin: djur('Haren', 'Hare', 6, { styrka: 2, uthallighet: 6, mod: 2, smidighet: 16, skicklighet: 4 }, 1.4, 'bett', { hel: DIREKT, skadad: DIREKT, folj: 0, nere: 0 }),
  varg: djur('Vargen', 'Varg', 12, { styrka: 10, uthallighet: 14, mod: 10, smidighet: 16, skicklighet: 9 }, 1.5, 'vargbett', { hel: 20 * MIN, skadad: 5 * MIN, folj: 15, nere: 60 }, { flock: true }), // snabb och svår att träffa, duckar men parerar inte och biter hårt (steg 3.7.1); vill äta och ger sig inte i första taget
  radjur: djur('Rådjuret', 'Rådjur', 10, { styrka: 4, uthallighet: 12, mod: 2, smidighet: 16, skicklighet: 4 }, 1.7, 'bett', { hel: 2, skadad: DIREKT, folj: 0, nere: 0 }),
  vildsvin: djur('Vildsvinet', 'Vildsvin', 12, { styrka: 12, uthallighet: 14, mod: 12, smidighet: 10, skicklighet: 7 }, 1.3, 'betar', { hel: 30, skadad: 2 * MIN, folj: 8, nere: 5 }, { vander: true }), // tungt och envist, flyr oftast men blir argare när det skadas och vänder sig mot den som skadade det (steg 10.10.4 och B.25)
  fagel: djur('Fågeln', 'Fågel', 5, { styrka: 1, uthallighet: 4, mod: 1, smidighet: 18, skicklighet: 2 }, 1.6, 'bett', { hel: DIREKT, skadad: DIREKT, folj: 0, nere: 0 }),
  bjorn: djur('Björnen', 'Björn', 25, { styrka: 24, uthallighet: 22, mod: 14, smidighet: 8, skicklighet: 8 }, 1.1, { bjornram: 2, bjornkaftar: 1 }, { hel: ALDRIG, skadad: 5 * MIN, folj: 6, ungar: 12, nere: 30 }), // tung och långsam men slår hårt (steg 6.6.5), river två gånger av tre och biter annars (steg 9.5.13 och 16.3.370); honan med ungar följer längre
  bjornunge: djur('Björnungen', 'Björnunge', 2, { styrka: 5, uthallighet: 6, mod: 4, smidighet: 10, skicklighet: 4 }, 1.2, 'vargbett', { hel: 5, skadad: DIREKT, folj: 0, nere: 0 }), // liten och svag, men björnen försvarar den (steg 6.6.5)
} satisfies Record<string, KampeSort>;
export type KampeSortId = keyof typeof KAMPAR;
// raden för en sort; den som inte säger något är en människa
export const kampeSort = (sort?: string): KampeSort => (KAMPAR as Record<string, KampeSort>)[sort ?? 'manniska'] ?? manniska;
// vapnet ett djur slår med härnäst, efter andelarna i raden; x = ett slumptal 0–1 (steg 16.3.370)
export function naturligtVapen(d: KampeSort, x: number): Vapen {
  const v = Object.entries(d.vapen) as [Vapen, number][];
  let kvar = x * v.reduce((a, [, n]) => a + n, 0);
  for (const [k, n] of v) if ((kvar -= n) < 0) return k;
  return v[v.length - 1][0];
}
// det artens värden var i djurregistret förut (DJUR.strid): raden med kroppens tal utlagda och det vanliga vapnet
export interface DjurStrid { namn: string; art: string; alder: number; styrka: number; uthallighet: number; mod: number; smidighet: number; skicklighet: number; fart: number; vapen: Vapen }
export const djurStrid = (sort: string): DjurStrid => { const d = kampeSort(sort); return { namn: d.namn, art: d.art, alder: d.alder ?? 0, ...d.kropp!, fart: d.fart, vapen: Object.keys(d.vapen)[0] as Vapen }; };
// djuren i registret (allt utom människan)
