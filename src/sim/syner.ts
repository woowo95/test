// Rus och syner (steg 15.6.1–15.6.7, Mat, matlagning och dryck: Rus och syner). Utöver alkoholen (rus.ts) finns två starkare
// rusmedel ur naturen, en rad var i registret RUSMEDEL: flugsvampen, som växer i skogen på hösten (lagret flugsvamp i FYND) och
// torkas på torkställningen, och bolmörten. Den som tar ett rusmedel får synernas rus (p.syn), ett tillstånd i hälsosystemet som
// sänker förmågorna (rusFaktor i rus.ts) och går över med tiden (raden syner i TAKTER). Rå är flugsvampen giftig; torkad blir den
// mindre giftig. Hur man gör den ofarlig är en lärdom (kunskapen flugsvamp), som den förgiftade lär sig och som sprids i samtalen,
// och den som inte kan det eller tar för mycket blir förgiftad (svampförgiftningen i sjukdom.ts).
import { balans } from './balans';
import { count, forstaGang, living, log } from './folk';
import { clamp, rnd } from './slump';
import { DAY, HOUR, HOUR_S, Person, State } from './typer';
import { kn, learnK, useK } from './kunskap';
import { mayTake, use } from './lager';
import { forbrukat } from './forradsmal';
import { insjukna } from './sjukdom';
import { tanke } from './tankar';
import { FANGST } from './fynd';
type VatskaId = import('./vatskor').VatskaId;
import type { SjukId } from './sjukdom';

export const SYN = balans('syner', {
  sjunker: 0.2, // så mycket av synernas rus går över i timmen
  fart: 0.5, // gången och händigheten sjunker så här mycket per helt rus (rusFaktor i rus.ts) ...
  smid: 8, traff: 6, // ... och smidigheten och träffsäkerheten i striden så här många poäng
  max: 2, // ruset blir aldrig större än så här
  // giftet (steg 15.6.1): chansen att bli förgiftad av en dos
  raGift: 0.8, // den råa flugsvampen
  torrGift: 0.3, // den torkade, för den som inte kan göra den ofarlig (kunskapen 0) ...
  kanGift: 0.02, // ... och för den som kan (kunskapen 1); däremellan efter kunskapen
  forMycket: 0.9, // den som redan har så här mycket rus tar för mycket ...
  forMycketGift: 0.5, // ... och förgiftas med så här mycket större chans
  lar: 0.35, // den förgiftade lär sig så här mycket om rusmedlet (kunskapen)
  kand: 0.6, // med så här mycket kunskap tar man aldrig den råa svampen
  giftHalsa: 0.15, // förgiftningen tar så här mycket hälsa (som svampen i förrådet, FANGST)
});

// ---------- registret över rusmedlen ----------
// saker = det som tas, det bästa först (den torkade svampen före den råa); vatska = vätskan det tas ur (bolmörtsdrycken, en del i
// taget); ra = saken som är giftig rå (den tas bara av den som inte vet bättre); syn = så mycket rus en dos ger; kunskap = lärdomen
// som gör den ofarlig (SYN.torrGift och kanGift); gift = chansen att en dos förgiftar, för det utan kunskap; sjuk = förgiftningen;
// mal = förrådsmålet som följer förbrukningen
export interface Rusmedel { namn: string; bf: string; saker?: readonly string[]; vatska?: VatskaId; ra?: string; syn: number; kunskap?: string; gift?: number; sjuk: SjukId; mal: string }
export const RUSMEDEL = {
  flugsvamp: { namn: 'Flugsvamp', bf: 'flugsvamp', saker: ['torrflugsvamp', 'flugsvamp'], ra: 'flugsvamp', syn: 0.6, kunskap: 'flugsvamp', sjuk: 'svampforgiftning', mal: 'flugsvamp' },
  // bolmörten (steg 15.6.2): kraftiga syner, och farlig i för stor mängd (SYN.forMycket)
  bolmort: { namn: 'Bolmörtsdryck', bf: 'bolmört', vatska: 'bolmortsdryck', syn: 0.9, gift: 0.03, sjuk: 'bolmortforgiftning', mal: 'bolmortsdryck' },
} satisfies Record<string, Rusmedel>;
export type RusmedelId = keyof typeof RUSMEDEL;
export const RUSMEDEL_IDS = Object.keys(RUSMEDEL) as RusmedelId[];
const rad = (id: RusmedelId): Rusmedel => RUSMEDEL[id];
// vätskorna i krukorna (vatskor.ts sätter kroken, så att den här filen inte laddar vatskor.ts i en ring, som alkoholKrok i rus.ts)
export const synVatska = { av: (_s: State, _v: VatskaId) => 0, ta: (_s: State, _v: VatskaId) => {} };

export const synAv = (p: Person) => p.syn ?? 0;
// det p skulle ta av rusmedlet id: den första saken p får ta (inte stjäla), eller vätskan; den råa bara för den som inte vet att den är giftig
export function rusmedelFor(s: State, p: Person, id: RusmedelId): string | undefined {
  const r = rad(id), vet = r.kunskap ? kn(p, r.kunskap) >= SYN.kand : false;
  if (r.vatska) return synVatska.av(s, r.vatska) >= 1 ? r.vatska : undefined;
  return r.saker?.find(k => (k !== r.ra || !vet) && mayTake(s, p, k) >= 1);
}
export const harRusmedel = (s: State, p: Person, id: RusmedelId) => !!rusmedelFor(s, p, id);
// p tar en dos av rusmedlet id: svarar med det som hände, eller undefined om det inte fanns något att ta
export function taRusmedel(s: State, p: Person, id: RusmedelId): { k: string; gift: boolean } | undefined {
  const r = rad(id), k = rusmedelFor(s, p, id);
  if (!k) return undefined;
  if (r.vatska) synVatska.ta(s, r.vatska); // vätskan räknas som förbrukad där (vatskaKrok)
  else { use(s, p, k, 1); forbrukat(s, r.mal, 1); } // förbrukningen ger förrådsmålet (forradsmal.ts)
  const ra = k === r.ra, kan = r.kunskap ? kn(p, r.kunskap) : 1, forMycket = synAv(p) >= SYN.forMycket;
  const bas = ra ? SYN.raGift : r.kunskap ? SYN.torrGift + (SYN.kanGift - SYN.torrGift) * kan : r.gift ?? 0;
  const chans = clamp(bas + (forMycket ? SYN.forMycketGift : 0), 0, 1);
  p.syn = Math.min(SYN.max, synAv(p) + r.syn * (ra ? 0.5 : 1));
  count(s, 'rus_' + id); if (ra) count(s, 'rus_' + id + '_ra');
  if (r.kunskap) useK(p, r.kunskap, s.now);
  if (forstaGang(s, 'rus_' + id)) log(s, `${p.name} tog byns första ${(ra ? 'råa ' : '') + r.namn.toLowerCase()}.`, 'world', [p.id]);
  const gift = rnd(s, 'halsa', p) < chans;
  if (gift) forgiftad(s, p, r, ra);
  return { k, gift };
}
// p blev förgiftad av rusmedlet: förgiftningen i sjukdom.ts (svampförgiftningen med den som förr, fynd.ts), och p lär sig hur det görs ofarligt
function forgiftad(s: State, p: Person, r: Rusmedel, ra: boolean) {
  count(s, 'rusGift'); count(s, 'rusGift_' + r.mal);
  insjukna(s, p, r.sjuk);
  if (r.sjuk === 'svampforgiftning') p.poisonUntil = s.now + (FANGST.giftSjukMin + rnd(s, 'halsa', p) * FANGST.giftSjukSpann) * HOUR;
  p.sickWhy = `Förgiftad av ${r.bf}`;
  p.health = clamp(p.health - SYN.giftHalsa, 0, 1);
  tanke(p, 'rusGift', s.now, { vad: r.bf, v: FANGST.giftTanke, tid: FANGST.giftTankeDygn * DAY });
  if (r.kunskap) learnK(p, r.kunskap, SYN.lar, s.now);
  log(s, `${p.name} blev förgiftad av ${ra ? 'rå ' : ''}${r.bf}.`, 'world', [p.id]);
}
// raden syner i TAKTER (steg.ts): ruset går över, räknat per tid
export function synerSteg(s: State, dtSec: number) {
  const h = dtSec / HOUR_S;
  for (const p of living(s)) if (p.syn) { p.syn = Math.max(0, p.syn - SYN.sjunker * h); if (p.syn <= 1e-6) p.syn = undefined; }
}
