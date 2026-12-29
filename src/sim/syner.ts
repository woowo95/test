// Rus och syner (steg 15.6.1–15.6.7, Mat, matlagning och dryck: Rus och syner). Utöver alkoholen (rus.ts) finns två starkare
// rusmedel ur naturen, en rad var i registret RUSMEDEL: giftsvampen, som växer bland svampen i skogen (lagret giftsvamp i FYND) och
// torkas på torkställningen, och bolmörten. Den som tar ett rusmedel får synernas rus (p.syn), ett tillstånd i hälsosystemet som
// sänker förmågorna (rusFaktor i rus.ts) och går över med tiden (raden syner i TAKTER). Rå är giftsvampen giftig; torkad blir den
// mindre giftig. Hur man gör den ofarlig är en lärdom (kunskapen giftsvamp), som den förgiftade lär sig och som sprids i samtalen,
// och den som inte kan det eller tar för mycket blir förgiftad (svampförgiftningen i sjukdom.ts).
//
// Ur den långa kodkartan (steg 16.1.47):
// Humöret blir starkt åt ena eller andra hållet när det tas (tankarna synGlad och synRadd). Synriten (steg 15.6.4):
// budet Rusmedlet är heligt (`synrit` i BUD, kyrka.ts, i gruppen rus med Inget rus) håller ritualen synrit (RITUALER i
// kult.ts) var `SYN.ritDygn` dygn, och när den är slut tar prästen, eller den mest andliga, rusmedlet ur byns förråd
// (`synritSlut`) och kan ana en motgång som kommer (`synVarsel` i motgang.ts). Seden Droger och rus, lagen och påbudet
// (steg 15.6.5): seden `rus` i SEDER (Fri – Sträng, låst tills byn tagit sitt första rusmedel, styre.ts; följderna
// sagBeroende och syn), lagen `rusforbud` i LAGAR (brottet är händelsen rus i HANDELSER, som riten inte ger; ett brott
// är det BROTT säger eller det en gällande lag säger, `arBrott` i styre.ts), påbudet `rus` i PABUD (säger inte om raden
// rusmedel i FRITID, `synPabud`), lusten i `rusLust` (RUS.lustRus) och festdagen i `rusmedelVikt` (SYN.fest).
// Bärsärkagången (steg 15.6.6): den som har synernas rus i striden är modigare (`rusMod` i kämpens mod, strid.ts) och
// känner mindre smärta (`rusDov`, kämpens `dov` i `smartaAv`) men slår sämre (`rusTraff`, `rusSmid`), och den som
// träffade får händelsen barsarkagang med intrycket bärsärk (efterStrid). Beroendet och abstinensen (steg 15.6.7):
// registret `BEROENDE` (alkoholen, bolmörten och giftsvampen: hur lätt en dos ger beroende), blocket `BER`, `dos` (varje
// dos, också alkoholen i `drickAlkohol`), `p.ber` och `p.abst`, och raden beroendet i TAKTER (`beroendeSteg`: beroendet
// går över, och den beroende utan får abstinens: tanken, `rusFaktor` och hälsan). Den beroende längtar mer (`rusLust` i
// rus.ts). På kvällen tar den som vill ett rusmedel (raden rusmedel i FRITID, val.ts, och handlingen rusa:
// `rusmedelVal`, `rusmedelVikt` och `rusmedelPlats`, vid stacken eller krukan). Giftsvampen är ett lager i FYND, och
// den som känner igen den på samlarrundan tar med den när byn vill ha den (steg 16.3.466, `svampPlock` i fynd.ts, VILDA_ORTER i
// rundmal.ts) och torkar den på torkställningen (RAVAROR i matlagning.ts). Bolmörten
// (steg 15.6.2) är ett lager i FYND nära byn (`FANGST.bolmortR` från området), plockas på samlarrundan på sommaren och hösten,
// odlas i krukan (GRODOR), kokas i örtköket till bolmörtsdryck (TILLVERKA koka_bolmort, VATSKOR) och bryggs i ölet
// (BRYGD bolmortsol, VATSKOR med `syn`, som `drickAlkohol` i rus.ts lägger till synerna). Scenarierna i fas15-48.ts.
import { balans } from './balans';
import { ALDER, ageOf, count, forstaGang, living, log } from './folk';
import { chance, clamp, rnd } from './slump';
import { DAY, HOUR, HOUR_S, Person, State } from './typer';
import { kn, learnK, useK } from './kunskap';
import { farTaSjalv, garAttNa, amountOf, iHelaForradet, stackarAv, use } from './lager';
import { forbrukat } from './forradsmal';
import { insjukna, SJUKDOMAR } from './sjukdom';
import { tanke } from './tankar';
import { FANGST } from './fynd';
import { isLight } from './tid';
import { moodOf } from './humor';
import { upplev } from './uppvaxt';
import { tecken, type TeckenTyp } from './religion';
import { ingetRus, rusLust } from './rus';
type VatskaId = import('./vatskor').VatskaId;
import type { SjukId } from './sjukdom';

export const SYN = balans('syner', {
  sjunker: 0.2, // så mycket av synernas rus går över i timmen
  fart: 0.5, // gången och händigheten sjunker så här mycket per helt rus (rusFaktor i rus.ts) ...
  smid: 6, traff: 4, // ... och smidigheten och skickligheten i striden så här många poäng per helt rus, som alkoholen (en dos ger mer rus än en dryck; bärsärken slår sämre, steg 15.6.6)
  fara: 0.8, // ... och fiendernas styrka och modfallen ser så här mycket mindre ut per helt rus när hen väger striden, som alkoholen (rusFara i rus.ts, steg 16.3.185)
  prat: 0.3, // ... och samtalen och lusten att umgås 1 + detta × ruset gånger större, mindre än av alkoholen (rusPrat i rus.ts, steg 16.3.510)
  max: 2, // ruset blir aldrig större än så här
  // giftet (steg 15.6.1): chansen att bli förgiftad av en dos
  torrGift: 0.3, // den torkade, för den som inte kan göra den ofarlig (kunskapen 0) ...
  kanGift: 0.02, // ... och för den som kan (kunskapen 1); däremellan efter kunskapen
  forMycket: 0.9, // den som redan har så här mycket rus tar för mycket ...
  forMycketGift: 0.5, // ... och förgiftas med så här mycket större chans
  valSmak: 0.5, // vilket rusmedel man tar (steg 16.1.92): värdet är radens syn + detta × smaken för det ...
  valBer: 1, // ... + detta × beroendet av just det; det högsta vinner (rusmedelVarde)
  valKvall: 0.6, // ... och lusten för kvällen lägger till upp till så här mycket (basta)
  smakSyn: 0.2, // ett glatt rus ger så här mycket tycke för rusmedlet, och ett skrämmande rus så här mycket avsmak
  mattRus: 4, // lusten till en dos till är 1 / (1 + detta × ruset man redan har) så stor (steg 16.1.88)
  lar: 0.35, // den förgiftade lär sig så här mycket om rusmedlet (kunskapen)
  giftHalsa: 0.15, // förgiftningen tar så här mycket hälsa (som svampen i förrådet, FANGST)
  // synerna (steg 15.6.3)
  synTim: 0.8, // chansen per timme att se en syn, gånger ruset (1 = helt rus)
  teckenAndel: 0.4, // så stor del av synerna är ett tecken (religion.ts), som kan väcka en tro eller stärka den som finns
  humor: 0.35, humorTim: 8, // humöret blir starkt åt ena eller andra hållet: tanken och hur länge den varar (timmar)
  gladBas: 0.6, gladHumor: 0.8, // chansen att det blir åt det glada hållet: Bas plus Humor gånger (humöret − 0,5)
  // kvällen (steg 15.6.3): vikten för raden rusmedel i FRITID (val.ts), gånger lusten till rus (rusLust i rus.ts)
  kvall: 0.04,
  taMin: 10, // så många minuter sitter man vid elden när man tar det
  fest: 3, // på festdagen tar man det så här många gånger oftare i en helt fri by (steg 15.6.5)
  // bärsärkagången (steg 15.6.6): den som har synernas rus i striden
  barsarkMod: 6, // är så här mycket modigare per helt rus (modet 1–20, rusMod) ...
  barsarkDov: 0.5, // ... och känner smärtan så här mycket mindre per helt rus (rusDov) ...
  dovMin: 0.3, // ... aldrig mindre än så här av den; och slår sämre (rusTraff och rusSmid i rus.ts)
  // synriten (steg 15.6.4): budet Rusmedlet är heligt
  ritDygn: 3, // synriten hålls så här många dygn isär
  ritSer: 4, // den som tar rusmedlet i riten ser en motgång som kommer inom så här många dygn ...
  ritSaker: 0.85, // ... så här säker
});
// beroendet och abstinensen (steg 15.6.7): balanstalen, och hur lätt varje rusmedel ger ett beroende står i BEROENDE
export const BER = balans('beroende', {
  glom: 0.002, // så mycket av beroendet går över i timmen
  grans: 0.35, // över så här mycket är man beroende
  abstTim: 12, // den beroende får abstinens när det gått så här många timmar sedan sist
  abst: -0.25, // tanken under abstinensen (förnyas i takten)
  abstFaktor: 0.85, // gången och händigheten gånger detta under abstinensen (rusFaktor i rus.ts)
  abstHalsa: 0.002, // och hälsan sjunker så här mycket i timmen
  ser: 8, // de inom så här många rutor ser någon bli beroende (upplevelsen sagBeroende, steg 15.6.5)
  lust: 1.5, // lusten till rus (rusLust i rus.ts) växer med så här mycket gånger det starkaste beroendet, för den som är beroende
});
// en rad per sak man kan bli beroende av: latt = så mycket beroendet växer per hel dos (en dos alkohol räknas efter hur stark
// drycken är, ett rusmedel efter ruset den ger)
export const BEROENDE = {
  alkohol: { namn: 'alkohol', latt: 0.25 },
  bolmort: { namn: 'bolmört', latt: 0.25 },
  giftsvamp: { namn: 'giftsvamp', latt: 0.01 },
} satisfies Record<string, { namn: string; latt: number }>;
export type BeroendeId = keyof typeof BEROENDE;

// ---------- registret över rusmedlen ----------
// saker = det som tas (den torkade svampen; den råa är inget rusmedel, steg 16.1.89); vatska = vätskan det tas ur (bolmörtsdrycken,
// en del i taget); syn = så mycket rus en dos ger; kunskap = lärdomen
// som gör den ofarlig (SYN.torrGift och kanGift); gift = chansen att en dos förgiftar, för det utan kunskap; sjuk = förgiftningen;
// mal = förrådsmålet som följer förbrukningen
export interface Rusmedel { tecken: TeckenTyp; /* tecknet en syn kan vara (religion.ts) */ namn: string; bf: string; saker?: readonly string[]; vatska?: VatskaId; syn: number; kunskap?: string; gift?: number; sjuk: SjukId; mal: string }
export const RUSMEDEL = {
  giftsvamp: { tecken: 'svampsyn', namn: 'Giftsvamp', bf: 'giftsvamp', saker: ['torrgiftsvamp'], syn: 0.6, kunskap: 'giftsvamp', sjuk: 'svampforgiftning', mal: 'giftsvamp' },
  // bolmörten (steg 15.6.2): kraftiga syner, och farlig i för stor mängd (SYN.forMycket)
  bolmort: { tecken: 'bolmortsyn', namn: 'Bolmörtsdryck', bf: 'bolmört', vatska: 'bolmortsdryck', syn: 0.9, gift: 0.03, sjuk: 'bolmortforgiftning', mal: 'bolmortsdryck' },
} satisfies Record<string, Rusmedel>;
export type RusmedelId = keyof typeof RUSMEDEL;
export const RUSMEDEL_IDS = Object.keys(RUSMEDEL) as RusmedelId[];
const rad = (id: RusmedelId): Rusmedel => RUSMEDEL[id];
// vätskorna i krukorna (vatskor.ts sätter kroken, så att den här filen inte laddar vatskor.ts i en ring, som alkoholKrok i rus.ts)
export const synVatska = { av: (_s: State, _v: VatskaId) => 0, ta: (_s: State, _v: VatskaId) => {}, kar: (_s: State, _v: VatskaId): { x?: number; y?: number } | undefined => undefined };

export const synAv = (p: Person) => p.syn ?? 0;
// en dos av rusmedlet id ger synerna mangd (steg 16.1.86): synen och vilket rusmedel den kommer av, för taRusmedel och ölet med bolmört
export function synDos(p: Person, id: RusmedelId, mangd: number) { p.syn = Math.min(SYN.max, synAv(p) + mangd); p.synK = id; }
// det p skulle ta av rusmedlet id: den första saken p får ta (inte stjäla), eller vätskan
export function rusmedelFor(s: State, p: Person, id: RusmedelId): string | undefined {
  const r = rad(id);
  if (r.vatska) return synVatska.av(s, r.vatska) >= 1 ? r.vatska : undefined;
  return r.saker?.find(k => farTaSjalv(s, p, k) >= 1);
}
export const harRusmedel = (s: State, p: Person, id: RusmedelId) => !!rusmedelFor(s, p, id);
// byn har rusmedlet id i förrådet (riten och budet frågar)
export const harRusmedelBy = (s: State, id: RusmedelId) => { const r = rad(id); return r.vatska ? synVatska.av(s, r.vatska) >= 1 : !!r.saker?.some(k => amountOf(s, k) >= 1); };
// ---------- synriten (steg 15.6.4) ----------
// riten är slut: prästen (völvan i en tro utan präster), annars den mest andliga som var med, tar rusmedlet ur byns förråd och kan
// se en motgång som kommer (varslet i motgang.ts), och synen kan bli ett tecken som i synernas rus
export function synritSlut(s: State, tr: { id: number }, med: Person[], pr?: Person) {
  const ledare = pr && med.includes(pr) ? pr : [...med].filter(p => ageOf(p, s.now) >= ALDER.vuxen).sort((a, b) => andlighet(s, b) - andlighet(s, a))[0];
  const id = ledare && basta(s, ledare, RUSMEDEL_IDS.filter(k => harRusmedelBy(s, k))); // det ledaren helst vill ha (steg 16.1.92)
  if (!ledare || !id) return;
  const r = iHelaForradet(() => taRusmedel(s, ledare, id, true)); // ur byns förråd
  if (!r) return;
  count(s, 'synrit'); count(s, 'synrit_' + tr.id);
  const sag = synVarsel(s, ledare, SYN.ritSer, SYN.ritSaker);
  if (sag) count(s, 'synritVarsel');
}
// p tar en dos av rusmedlet id: svarar med det som hände, eller undefined om det inte fanns något att ta
export function taRusmedel(s: State, p: Person, id: RusmedelId, rit = false): { k: string; gift: boolean } | undefined {
  const r = rad(id), k = rusmedelFor(s, p, id);
  if (!k) return undefined;
  if (r.vatska) synVatska.ta(s, r.vatska); // vätskan räknas som förbrukad där (vatskaKrok)
  else { use(s, p, k, 1); forbrukat(s, r.mal, 1); } // förbrukningen ger förrådsmålet (forradsmal.ts)
  return { k, gift: rusDos(s, p, id, r.syn, r.syn, rit) };
}
// en dos av rusmedlet id med synerna mangd (steg 16.1.87): giftet (mer för den som redan är i ruset), humörets tanke, händelsen
// rus som lagen och påbudet ser, räkningen, beroendet och synen. Samma för en dos ur förrådet (taRusmedel) och bolmörten i ölet
// (drickAlkohol i rus.ts). styrka är dosen i beroendet. Svarar om p blev förgiftad
export function rusDos(s: State, p: Person, id: RusmedelId, mangd: number, styrka = mangd, rit = false): boolean {
  const r = rad(id), kan = r.kunskap ? kn(p, r.kunskap) : 1, forMycket = synAv(p) >= SYN.forMycket;
  const bas = r.kunskap ? SYN.torrGift + (SYN.kanGift - SYN.torrGift) * kan : r.gift ?? 0;
  const chans = clamp(bas + (forMycket ? SYN.forMycketGift : 0), 0, 1);
  synDos(p, id, mangd);
  // humöret blir starkt åt ena eller andra hållet (steg 15.6.3): oftare det glada för den som redan mår bra
  const glad = rnd(s, 'halsa', p) < clamp(SYN.gladBas + SYN.gladHumor * (moodOf(p, s.now) - 0.5), 0, 1);
  tanke(p, glad ? 'synGlad' : 'synRadd', s.now, { vad: r.bf, v: glad ? SYN.humor : -SYN.humor, tid: SYN.humorTim * HOUR });
  smaka(p, 'm:' + r.mal, glad ? SYN.smakSyn : -SYN.smakSyn); // det glada ruset ger tycke för rusmedlet och det rädda avsmak (steg 16.1.92)
  count(s, 'rus_' + id);
  if (!rit) handelse(s, p, 'rus', undefined, r.bf); // de som ser det minns det, och där lagen förbjuder det är det ett brott (steg 15.6.5); riten är fri
  if (r.kunskap) useK(p, r.kunskap, s.now);
  dos(s, p, id, styrka); // beroendet (steg 15.6.7)
  if (forstaGang(s, 'rusForsta_' + id)) log(s, `${p.name} tog byns första ${r.namn.toLowerCase()}.`, 'world', [p.id]);
  const gift = rnd(s, 'halsa', p) < chans;
  if (gift) forgiftad(s, p, r);
  return gift;
}
// p blev förgiftad av rusmedlet: förgiftningen i sjukdom.ts (svampförgiftningen med den som förr, fynd.ts), och p lär sig hur det görs ofarligt
function forgiftad(s: State, p: Person, r: Rusmedel) {
  count(s, 'rusGift'); count(s, 'rusGift_' + r.mal);
  insjukna(s, p, r.sjuk);
  if (SJUKDOMAR[r.sjuk].gift) p.poisonUntil = s.now + (FANGST.giftSjukMin + rnd(s, 'halsa', p) * FANGST.giftSjukSpann) * HOUR;
  p.sickWhy = `Förgiftad av ${r.bf}`;
  p.health = clamp(p.health - SYN.giftHalsa, 0, 1);
  tanke(p, 'rusGift', s.now, { vad: r.bf, v: FANGST.giftTanke, tid: FANGST.giftTankeDygn * DAY });
  if (r.kunskap) learnK(p, r.kunskap, SYN.lar, s.now);
  smakForgiftad(p, r.mal); // avsmak för det som förgiftade (steg 16.1.92)
  log(s, `${p.name} blev förgiftad av ${r.bf}.`, 'world', [p.id]);
}
// raden syner i TAKTER (steg.ts): ruset går över, räknat per tid
// och synerna (steg 15.6.3): chansen per tid att se en syn växer med ruset. Synen är en andeupplevelse (upplevelsen syn, som
// minns som en stor händelse) och ibland ett tecken, som kan väcka en tro eller stärka den som finns
export function synerSteg(s: State, dtSec: number) {
  const h = dtSec / HOUR_S;
  for (const p of living(s)) if (p.syn) {
    const r = RUSMEDEL[(p.synK ?? 'giftsvamp') as RusmedelId] as Rusmedel;
    if (chance(s, SYN.synTim * p.syn / HOUR_S, dtSec, 'tro', p)) {
      count(s, 'synSedd'); upplev(s, p, 'syn', r.bf);
      if (rnd(s, 'tro', p) < SYN.teckenAndel) tecken(s, p, r.tecken);
    }
    p.syn = Math.max(0, p.syn - SYN.sjunker * h); if (p.syn <= 1e-6) { p.syn = undefined; p.synK = undefined; }
  }
}
// ---------- beroendet och abstinensen (steg 15.6.7) ----------
// p.ber har en rad per sak: hur beroende p är (v, 0–1) och när p senast tog det (t). Varje dos lägger till radens latt gånger
// dosens styrka, och beroendet går över med tiden (raden beroendet i TAKTER). Den beroende som inte tagit det på BER.abstTim
// timmar har abstinens: en tanke, sämre förmågor och hälsa, och större lust till rus
export function dos(s: State, p: Person, k: BeroendeId, styrka: number) {
  const e = ((p.ber ??= {})[k] ??= { v: 0, t: s.now }), fore = e.v;
  e.v = Math.min(1, e.v + BEROENDE[k].latt * styrka); e.t = s.now;
  if (p.abst) { p.abst = undefined; count(s, 'abstinensSlut'); }
  if (fore < BER.grans && e.v >= BER.grans) {
    count(s, 'beroende'); count(s, 'beroende_' + k); log(s, `${p.name} har blivit beroende av ${BEROENDE[k].namn}.`, 'world', [p.id]);
    for (const q of living(s)) if (q !== p && Math.hypot(q.x - p.x, q.y - p.y) <= BER.ser) upplev(s, q, 'sagBeroende', p.name); // de som ser det drar åt Sträng (seden Droger och rus, steg 15.6.5)
  }
}
export const beroendeAv = (p: Person) => { let m = 0; for (const k in p.ber ?? {}) m = Math.max(m, p.ber![k]!.v); return m; };
export const arBeroende = (p: Person, k?: BeroendeId) => k ? (p.ber?.[k]?.v ?? 0) >= BER.grans : beroendeAv(p) >= BER.grans;
// raden beroendet i TAKTER: beroendet går över, och den beroende utan får abstinens
export function beroendeSteg(s: State, dtSec: number) {
  const h = dtSec / HOUR_S;
  for (const p of living(s)) {
    if (!p.ber) continue;
    let abst = false;
    for (const k in p.ber) {
      const e = p.ber[k]!;
      if (e.v >= BER.grans && s.now - e.t >= BER.abstTim * HOUR) abst = true;
      e.v = Math.max(0, e.v - BER.glom * h);
      if (e.v <= 1e-4) delete p.ber[k];
    }
    if (!Object.keys(p.ber).length) p.ber = undefined;
    if (abst) {
      if (!p.abst) { p.abst = 1; count(s, 'abstinens'); }
      tanke(p, 'abstinens', s.now, { v: BER.abst, tid: 2 * HOUR });
      p.health = Math.max(0, p.health - BER.abstHalsa * h);
    } else if (p.abst) p.abst = undefined;
  }
}
// ---------- bärsärkagången (steg 15.6.6) ----------
// den som har synernas rus i striden är modigare och känner mindre smärta (kämpen i strid.ts), men slår sämre (rusTraff och rusSmid)
export const rusMod = (p: Person) => SYN.barsarkMod * synAv(p);
export const rusDov = (p: Person) => Math.max(SYN.dovMin, 1 - SYN.barsarkDov * synAv(p));
// ---------- kvällen (steg 15.6.3) ----------
// det rusmedel p skulle ta i kväll: en vuxen som är hemma när det är mörkt och inte följer budet Inget
// rus, när byn har något av det. Vikten för raden rusmedel i FRITID är SYN.kvall gånger lusten till rus (rusLust i rus.ts)
export function rusmedelVal(s: State, p: Person, hemma: boolean): RusmedelId | undefined {
  if (!hemma || isLight(s.now) || ageOf(p, s.now) < ALDER.vuxen || ingetRus(s, p)) return undefined;
  return basta(s, p, RUSMEDEL_IDS.filter(id => harRusmedel(s, p, id)));
}
// hur gärna p tar rusmedlet id (steg 16.1.92): synerna det ger, smaken för det (som upplevelserna och förgiftningen ändrar) och
// beroendet av just det. Det högsta vinner, som i kvallsVal (vatskor.ts), med lusten för kvällen (basta)
export const rusmedelVarde = (p: Person, id: RusmedelId) => rad(id).syn + SYN.valSmak * smakAv(p, 'm:' + rad(id).mal) + SYN.valBer * (p.ber?.[id as BeroendeId]?.v ?? 0);
// med fler att välja på lägger lusten för kvällen till upp till SYN.valKvall till vart och ett, så att den som inte bryr sig byter
function basta(s: State, p: Person, ids: RusmedelId[]): RusmedelId | undefined {
  if (ids.length < 2) return ids[0];
  let b: RusmedelId | undefined, bv = -Infinity;
  for (const id of ids) { const v = rusmedelVarde(p, id) + SYN.valKvall * rnd(s, 'val', p); if (v > bv) { bv = v; b = id; } }
  return b;
}
// på festdagen tar man det oftare i en fri by (seden Droger och rus, steg 15.6.5), och ett påbud mot det gör lusten mindre för den som lyder
// ruset man redan har gör lusten mindre ju starkare det är (steg 16.1.88), och den beroende och festen kan väga upp det
export const rusmedelVikt = (s: State, p: Person) => SYN.kvall * rusLust(s, p) * (festNu(s) ? 1 + SYN.fest * Math.max(0, -(s.seder.v.rus ?? 0)) : 1) * synPabud.f(s, p) / (1 + SYN.mattRus * synAv(p));
export const synPabud = { f: (_s: State, _p: Person) => 1 }; // pabudPoang för raden rusmedel (val.ts sätter kroken)
// där p tar rusmedlet: vid den närmaste stacken av saken, eller vid krukan med vätskan
export function rusmedelPlats(s: State, p: Person, id: RusmedelId): { x: number; y: number } | undefined {
  const r = rad(id), k = rusmedelFor(s, p, id);
  if (!k) return undefined;
  if (r.vatska) { const t = synVatska.kar(s, r.vatska); return t && t.x !== undefined && t.y !== undefined ? { x: t.x + 0.5, y: t.y + 0.5 } : undefined; }
  let bast: { x: number; y: number } | undefined, bd = Infinity;
  for (const a of stackarAv(s, k)) { const d = Math.hypot(a.x + 0.5 - p.x, a.y + 0.5 - p.y); if (a.n >= 1 && d < bd && garAttNa(s, a.x, a.y)) { bd = d; bast = { x: a.x + 0.5, y: a.y + 0.5 }; } }
  return bast;
}
import { andlighet } from './religion';
import { synVarsel } from './motgang';
import { handelse, smaka, smakAv, smakForgiftad } from './rykten';
import { festNu } from './kultlatt';
