// Grupperna (steg 15.4.16, Eget intresse): registret ROSTGRUPPER har en rad per sorts människa som ett påbud eller en fråga kan gynna eller
// drabba. Raden säger hur mycket en person hör till gruppen (0 till 1) och har en text som visas som skäl i rösten. Påbuden (PABUD i
// styre.ts) och frågorna (FRAGOR i rost.ts och lagar.ts) säger vilka grupper som vinner (vikt över noll) och förlorar (under noll) när
// talet stiger; rösten får ROST.intresse gånger summan (raden intresse i ROSTDELAR)
import type { Person, State } from './typer';
import { ALDER, OVNING, ageOf, alive, byId, isKin, isParent, living } from './folk';
import { arKrigare } from './rost';
import { ledareOf } from './styre';
import { andlighet } from './religion';
import { KYRKA } from './kyrka';
import { straffadNu, drabbadAv } from './lagar';
import { housesOf } from './byggnad';
import { arHem, bedTile } from './byggnader';
import { clamp } from './slump';
import { arBeroende } from './syner';

export type GruppId = 'krigare' | 'troende' | 'utanTro' | 'andlig' | 'handlar' | 'djur' | 'tomtHus' | 'utanTak' | 'smabarn' | 'sjuk' | 'skadad' | 'gammal'
  | 'straffad' | 'straffadSlakt' | 'drabbad' | 'ensam' | 'ledarSlakt' | 'familj' | 'beroende' | 'hird';
export interface GruppDef { text: string; del(s: State, p: Person): number }
export type GruppVikter = Partial<Record<GruppId, number>>;

const slakt = (p: Person, q: Person) => p !== q && (isKin(p, q) || p.partner === q.id || q.partner === p.id);
// det man drabbats av som Drabbad: bestulen, slagen eller rånad (ur minnet, som i erfarenheten, lagar.ts)
const DRABBAD = ['stold', 'stoldLindrig', 'ran', 'sla', 'misshandel'] as const;

export const ROSTGRUPPER: Record<GruppId, GruppDef> = {
  krigare: { text: 'Är krigare', del: (s, p) => arKrigare(s, p) ? 1 : 0 }, // räknas som krigare i styret (VIKT.krigare)
  troende: { text: 'Är troende', del: (_s, p) => p.tro !== undefined ? clamp((p.troStyrka ?? 0) / 100, 0, 1) : 0 },
  utanTro: { text: 'Har ingen tro', del: (_s, p) => p.tro === undefined ? 1 : 0 },
  andlig: { text: 'Är andlig', del: (s, p) => andlighet(s, p) >= KYRKA.offerAnde ? 1 : 0 }, // lika andlig som den som ger gåvor till kyrkan
  handlar: { text: 'Handlar själv', del: (_s, p) => clamp((p.skill.handel ?? 0) / OVNING.tak, 0, 1) }, // den som nått färdighetens tak hör till gruppen helt (steg 16.1.73)
  djur: { text: 'Äger djur', del: (s, p) => (s.tamdjur ?? []).some(d => d.agare === p.id) ? 1 : 0 },
  tomtHus: { text: 'Äger ett tomt hus', del: (s, p) => housesOf(s).some(h => h.ag === p.id && arHem(h) && h.tom !== undefined) ? 1 : 0 },
  utanTak: { text: 'Sover inte under tak', del: (s, p) => bedTile(s, p) === undefined ? 1 : 0 },
  // ett litet barn (yngre än de som hjälper till) ger 0,5 och två eller fler 1
  smabarn: { text: 'Har små barn', del: (s, p) => Math.min(1, 0.5 * living(s).filter(q => isParent(p, q) && ageOf(q, s.now) < ALDER.hjalper).length) },
  sjuk: { text: 'Är sjuk', del: (_s, p) => p.sjuk ? 1 : 0 },
  skadad: { text: 'Har ett sår', del: (_s, p) => p.skador?.length ? 1 : 0 },
  gammal: { text: 'Är gammal', del: (s, p) => ageOf(p, s.now) >= ALDER.gammal ? 1 : 0 },
  straffad: { text: 'Är själv straffad', del: (s, p) => straffadNu(s, p) ? 1 : 0 },
  straffadSlakt: { text: 'Har släkt som är straffad', del: (s, p) => living(s).some(q => slakt(p, q) && straffadNu(s, q)) ? 1 : 0 },
  drabbad: { text: 'Har själv blivit bestulen eller slagen', del: (s, p) => drabbadAv(s, p, DRABBAD) ? 1 : 0 },
  ensam: { text: 'Är ensam', del: (s, p) => { const q = byId(s, p.partner); return ageOf(p, s.now) >= ALDER.vuxen && !(q && alive(q)) ? 1 : 0; } }, // vuxen utan partner
  // Vårdordningens grupper: ledaren och hens släkt, och den som har familj i byn
  ledarSlakt: { text: 'Hör till ledarens släkt', del: (s, p) => { const l = ledareOf(s); return l && (l === p || slakt(p, l)) ? 1 : 0; } },
  familj: { text: 'Har familj i byn', del: (s, p) => living(s).some(q => slakt(p, q)) ? 1 : 0 },
  // den beroende och hirdmannen (steg 16.1.134)
  beroende: { text: 'Är beroende', del: (_s, p) => arBeroende(p) ? 1 : 0 },
  hird: { text: 'Är med i hirden', del: (_s, p) => p.hird ? 1 : 0 },
};

// p:s intresse av vikterna w (grupp → vikt gånger hur långt talet flyttas): summan av gruppens del gånger vikten, och skälet är texten för
// den grupp som vägde tyngst åt det håll summan pekar
export function gruppIntresse(s: State, p: Person, w: GruppVikter): { v: number; why: string } | undefined {
  let v = 0, bast: { x: number; g: GruppId } | undefined;
  const bidrag: { x: number; g: GruppId }[] = [];
  for (const g of Object.keys(w) as GruppId[]) {
    const x = w[g] ? w[g]! * ROSTGRUPPER[g].del(s, p) : 0;
    if (!x) continue;
    v += x; bidrag.push({ x, g });
  }
  if (!v) return undefined;
  for (const b of bidrag) if (Math.sign(b.x) === Math.sign(v) && (!bast || Math.abs(b.x) > Math.abs(bast.x))) bast = b;
  return { v, why: ROSTGRUPPER[bast!.g].text };
}
// vikterna ihop, gånger f (ett påbuds grupper gånger hur långt talet flyttas)
export function laggTillGrupper(w: GruppVikter, g: GruppVikter | undefined, f: number) {
  if (g && f) for (const k of Object.keys(g) as GruppId[]) w[k] = (w[k] ?? 0) + (g[k] ?? 0) * f;
  return w;
}
