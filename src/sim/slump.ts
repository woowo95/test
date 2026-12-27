import { Person, State } from './typer';

// ---------- slump ----------
// Slumpen kommer i egna följder: en per system, och för det en person gör en egen följd per person och system. Då
// ändrar en ändring i ett system (ett slumptal mer eller mindre) inte slumpen i allt annat, och testerna visar verkliga
// effekter i stället för brus. Varje följd börjar ur byns frö och följdens namn, och var den är sparas i byn
// (s.rngs) eller hos personen (p.rngs).
// Det levande läget och snabbläget räknar likadant (steg.ts), så ingen följd hör till bara det ena. Det som bara syns
// i bilden (hur man rör sig på platsen) tar sin slump i gränssnittet och rör aldrig byns följder.
export const STROMMAR = {
  strid: 'fröet till en strid (striden har sedan sin egen följd)',
  val: 'vad man väljer att göra och var',
  arbete: 'vad arbetet ger: fynd, fångst, fiske, svamp, rep',
  mat: 'matlagningen: vilka bitar och portioner som bränns (steg 9.6.4)',
  halsa: 'sjukdom, olyckor, död, graviditet och förlossning',
  folk: 'nya människor: kön, namn, anlag, färdigheter',
  anlag: 'anlagen som kom senare (smidighet och aggression, steg 3.7.6), så att följden folk blev som förut',
  flytt: 'in- och utflyttning',
  samtal: 'samtal och relationer',
  minne: 'lärdomar: vad man ser, berättar och överdriver',
  kunskap: 'tekniker som lärs ut',
  dela: 'gåvor, byten och mat ur andras förråd',
  eld: 'eld, tändning och kol',
  kvalitet: 'hur bra det blir som någon gör',
  uppvaxt: 'vad som fastnar hos ett barn och vad det gör (steg 3.1.2)',
  humor: 'utbrotten: när, hur allvarliga och mot vem (steg 3.2.2)',
  rykte: 'rykten: vad som berättas, överdrifter, skitsnack och smak (steg 3.3)',
  varg: 'vargarna: när en flock kommer, hur stor den är, vad den gör och vargjakten (steg 3.7.1)',
  bjorn: 'björnen: om den anfaller den som kommer för nära (steg 6.6.5)',
  tro: 'religionen: andligheten, den första tron, hur den sprids, namnen och gudarna (steg 4.1, religion.ts)',
  vakt: 'vaktens runda runt byn: var vakten börjar och hur länge den stannar (steg 3.7.4)',
  sport: 'sporten: vilken sport som spelas, var spelarna står och vem som vinner (steg 4.3.1, sport.ts)',
  handel: 'handlarna: när de kommer, vem de är, vad de har med sig och var de slår upp filten (steg 4.4.1, handel.ts)',
  klan: 'grannklanerna: deras namn, folk, hur de växer och vilken klan en handlare kommer ifrån (steg 4.4.3, klaner.ts)',
  pris: 'grannklanernas priser: hur de flyttas varje dygn (steg 10.5.14, klaner.ts)',
  rovare: 'rövarflocken: när den kommer, vilka rövarna är, vad de bär och vad vakten gissar (steg 4.4.5, rovare.ts)',
  tamdjur: 'de tama djuren: när de dör av ålder, valpen och hunden, får och getter (fas 9.8, tamdjur.ts)',
  fram: 'framträdandena: vem som uppträder, vilken form och hur länge (steg 4.3.2, framtradande.ts)',
  bin: 'bina: svärmarna som flyttar in i kuporna (steg 10.10.17, bin.ts)',
  gift: 'giftermål med grannbyarna: vem som gifter sig, med vilken by och vem som flyttar (steg 11.3.6, giftermal.ts)',
  skuld: 'skulden: när man ber om förlåtelse och svaret (steg 10.8.2, skuld.ts)',
  resa: 'resorna: vilka sällskapet möter och vad som händer på vägen (fas 11.5, resa.ts)',
  drom: 'drömmarna: om den som sover drömmer, och vad (steg 12.1.132, drommar.ts)',
  foljd: 'följderna: om en följd som drar sederna tillbaka fastnar hos var och en (steg 15.1.123, seder.ts)',
  lott: 'lotten om vem som lägger fram en fråga på kvällen (steg 15.4.10, lagar.ts)',
  vackt: 'den väckta byn: allt som byggs ur radens tal, folket, deras åldrar och släkt (fas 11.13, vackt.ts)',
} as const;
export type Strom = keyof typeof STROMMAR;

// följdens första värde: byns frö blandat med följdens namn och personens id
function fro(seed: number, k: string, id: number) {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(id + 1, 0xc2b2ae35);
  for (let i = 0; i < k.length; i++) h = Math.imul(h ^ k.charCodeAt(i), 0x01000193);
  return h ^ (h >>> 16);
}
// testernas andra slumpföljder (npm run foljder, steg 16.3.596): alla tal som dras blir andra, också i en sparad by, där följderna redan
// börjat. I spelet alltid 0. steg är ett stort udda tal som inget prov själv flyttar slumpen med: med samma steg som provet
// (annanSlump, rngs = i * 7919) blev omgång i i en följd omgång i + 1 i en annan
export const slumpSkift = { n: 0, steg: 0x5f356495 };

export function rnd(s: State, k: Strom, p?: Person): number {
  const r = p ? (p.rngs ??= {}) : (s.rngs ??= {});
  let t = ((r[k] = ((r[k] ?? fro(s.seed, k, p ? p.id : -1)) + 0x6d2b79f5) | 0) + slumpSkift.n) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
// följden k börjar om från sitt första värde för delen del: det som dras där beror inte på hur mycket som dragits före
export function nyFoljd(s: State, k: Strom, del: string) { (s.rngs ??= {})[k] = fro(s.seed, `${k} ${del}`, -1); }
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const r3 = (v: number) => Math.round(v * 1000) / 1000; // tre decimaler
export const avst = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y); // avståndet i rutor mellan två punkter
export const clampI = (v: number, n: number) => clamp(Math.floor(v), 0, n - 1); // rutan (0 till n - 1) som punkten v ligger i, närmaste ruta utanför kartan
export function gauss(s: State, k: Strom, p?: Person) { return (rnd(s, k, p) + rnd(s, k, p) + rnd(s, k, p) - 1.5) / 1.5; }
export function pick<X>(s: State, arr: readonly X[], k: Strom, p?: Person): X { return arr[Math.floor(rnd(s, k, p) * arr.length)]; }
// slumpar ett av de n första i arr, som ska vara sorterad med det bästa först (en dragning, också när listan är tom)
export function pickNarmaste<X>(s: State, arr: X[], n: number, k: Strom, p?: Person): X { return arr[Math.floor(rnd(s, k, p) * Math.min(n, arr.length))]; }
// slumpar ett av items med chans efter vikterna (en dragning). Ger avrundningen något över efter sista elementet tas det
// första, eller det sista med sista = true
export function pickViktat<X>(s: State, items: X[], vikter: number[], k: Strom, p?: Person, sista = false): X {
  let tot = 0;
  for (const v of vikter) tot += v;
  let x = rnd(s, k, p) * tot;
  for (let i = 0; i < items.length; i++) { x -= vikter[i]; if (x <= 0) return items[i]; }
  return items[sista ? items.length - 1 : 0];
}
// antalet händelser på en stund där i snitt lam händer (Poissonfördelningen): så att det blir lika många med korta som med långa
// slag också när flera kan hända på samma slag (bisticken, steg 10.10.22). Inget dras när lam är noll
export function antalPa(s: State, lam: number, k: Strom, p?: Person) {
  if (lam <= 0) return 0;
  const L = Math.exp(-lam); let n = 0, q = rnd(s, k, p);
  while (q > L && n < 1000) { n++; q *= rnd(s, k, p); }
  return n;
}
export function chance(s: State, ratePerSec: number, dtSec: number, k: Strom, p?: Person) { return rnd(s, k, p) < 1 - Math.exp(-ratePerSec * dtSec); }
// chansen c per period om perSek sekunder, räknad för dtSec sekunder (steg 10.2.15: per tid, aldrig per slag)
export function chansPer(s: State, c: number, perSek: number, dtSec: number, k: Strom, p?: Person) { return rnd(s, k, p) < chansTid(c, perSek, dtSec); }
// samma chans som ett tal, för slumpen som slås ur en blandning (hash) i stället för en slumpföljd
export const chansTid = (c: number, perSek: number, dtSec: number) => 1 - Math.pow(1 - Math.min(1, c), dtSec / perSek);

// ett tal mellan 0 och 1 ur tre heltal, utan att dra ur någon slumpföljd: vädret, motgångarna, eldsvådan och berättelserna
// (kodgenomgången 3.10.25: fyra kopior blev en). Blandningen får inte ändras, för då får alla byar ett annat väder; k0 och
// c0 är berättelsernas egna konstanter. Inte hash i karta.ts, som är en annan blandning
export function hash3(a: number, b: number, c: number, k0 = 0x9e3779b9, c0 = 1) {
  let h = Math.imul(a ^ k0, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35) ^ Math.imul(c + c0, 0x27d4eb2f);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
