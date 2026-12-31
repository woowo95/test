import { arbetarAt } from './tjanst';
import { skuldFaktor } from './skatt';
import { SAK_ART, heligtBrutet, matBrutet } from './kultlatt';
import { utsadeKrok } from './ratter';
import { varubruk } from './varubruk';
import { SKRIFT } from './skriftTal';
import { hans, honom } from './ord';
import { upplev } from './uppvaxt';
import { loggBer } from './berattelser';
import { State, Person, Task, HOUR, DAY, MIN, fragMinne } from './typer';
import { iFraga } from './fraga';
import { ERSATT, FOOD, REDSKAP_SLAG, SAKER, SAK_LIST, arPengar, basta, pengarSlag, gruppOf, isTool, maltidsNiva, viktOf } from './saker';
import { ACTS, actsOf } from './handlingar';
import { atBrott, ledareOf, ransonGrans } from './styre';
import { ALDER, KROPP, REL, ageOf, alive, byId, count, getRel, gjort, isKin, isParent, familjOf, livet, living, log, ova, relKey, stat } from './folk';
import { forsorjAlder } from './skatt';
import { VARDRATT, kanGa, mindreMat } from './halsa';
import { chance, clamp, pickViktat, rnd } from './slump';
import { Ting, nTools, newTing, tingOf } from './agande';
import { kvEffekt } from './kvalitet';
import { bordVid, moblerKrok } from './stationer';
import { BYN, Del, addDel, arFamilj, arKyrka, sumOf } from './egendom';
import { ataKan, farTaSjalv, tingNas, agarna, amountOf, carryOff, familjens, farTa, fromByn, helt, iBordan, kyrkornas, slagSomFinns, iRackhall, iHelaForradet, lastensAgare, loadOf, urBordan, urHanderna, matdelar, mayTake, narmasteMed, ownMove, ownedSum, ownsAmount, ownsId, put, takeFood, type Uttag, use, villageAmount, farTaUr, type Stack } from './lager';
import { eatPoison } from './fynd';
import { ata } from './naring';
import { ratt } from './matlagning';
import { habitShare, habitTotal } from './seder';
import { ARBETE, grundvarde } from './varde';
import { kroppensMat, matPerDygn } from './ekonomi';
import { FORRADSMAL, REDSKAPMAL, arMaterial, buffert, eldReserv, villHaAv } from './forradsmal';
import { balans } from './balans';
import { RELT, arBast, arRivaler, minnsGava } from './relationer';
import { forsorjKrok, gavaKrok as egendomKrok } from './egendom';
import { dampning, handelse, smakMat, RYKTE } from './rykten';
import { VED, vedPerDygn } from './eld';
import { BYTE, Part, Vara, vidLura, byteKlart, nyssBytt, flytta, gavaKlar, varorText, vardeOf, vardeAv, kartOf, gerVarde, gerEn, farFor, likaManga, mestFor, type StyckVarde } from './byte';
import { bynKanner, kannerOrt } from './ort';
import { SJUK, insjukna } from './sjukdom';
import { smutsigtAtit } from './smuts';
import { budHindrar } from './kyrka';
import { VATTENKARL, bynsKarl, karlBehov } from './vattenho';
import { blottOm, torrVed, torrtOm } from './blotved';

// ---------- behovsstegen ----------
// När någon behöver något går hen stegen i ordning: först sitt eget, sedan ett byte med någon i närheten (byten nedan),
// sedan byns förråd, sedan ber hen om det som gåva i samtal (den som har över ger, familjen ger lättast: willing nedan).
// All stöld följer en regel (stjal nedan, steg 16.3.543), vad det än är som tas: man stjäl när behovet, från 0 till 1, är större än
// empatin delad med DELA.stjalAldrig. För svält och kyla är behovet hur nära döden man är, och för material hur mycket arbetet
// är värt på projektens skala, högst DELA.materialNod av svälten. Man stjäl helst av den man inte tycker om (valjOffer), och det
// man tar av sin egen familj är aldrig stöld. Den bestulne märker det nästa gång hen äter (maten:
// needLadder anropar noticeTheft varje gång hen ätit, också när bara byns mat ätits), lägger sin egen ved på elden (steg.ts)
// eller tar av sitt eget till ett arbete (takeMaterial), och relationen blir sämre efter vad saken betydde för hen (stoldBetydde).
// Varje behov är en post i BEHOV (mat, och ved till elden: VED i eld.ts). Material till ett arbete och redskap går samma steg, längre ner.
//
// Ur den långa kodkartan (steg 16.1.47):
// Viljan att ge är `willing` (sedan v42): relation, empati och släktskap, gånger hur mycket givaren har över sitt eget
// behov (`DELA.overflodBas`/`overflodSteg`, mellan `overflodMin` 0,7 när hen har precis det hen behöver, 1,3 vid tre
// gånger så mycket), Gemenskap (`DELA.gemenskapGe`) och byns rikedom (i en rik by ger man mindre, ner till `DELA.rikGe`
// (0,7), men inte till barn och partner); en förälder delar också sitt sista med sitt barn, partner och släkt behåller
// en portion, andra `kvar`. `VED` (sedan v41, i eld.ts sedan v51): den som fryser när elden brinner svagt fyller på med
// byns ved, sin egen och familjens, ber om ved som gåva och tar i yttersta nöd någon annans (`fetchFuel` med `fran`). Material till
// ett arbete (tillverka, bygga, tända): `getable` (hur mycket p kan få) och `takeMaterial` (sitt eget och byns, en gåva
// av den i närheten, sist en stöld efter samma regel som maten). `stole`/`noticeTheft` är samma för allt. Byten under `DELA.byteMinst` blir inte av. Räknas i
// `byten` och `byte_mat`, `byte_ved`, `byte_material`, `byte_redskap`, och kvällens byten i `kvallsbyten`. Räknas i
// `ran` och `ranVann`. Scenariot `ran`.
export interface Behov {
  id: string;
  namn: string; // i loggen: "gav mat till", "stal mat av"
  slag: readonly string[]; // vilka saker i förrådet som fyller behovet
  vanligt: string; // det vanliga slaget, som en enhet av behovet värderas efter (stoldBetydde)
  per?: Record<string, number>; // hur mycket ett av slaget fyller (ved: en gren är 0,4 ved); annars 1
  gar?: (s: State, p: Person, k: string) => boolean; // p använder slaget (maten tron inte förbjuder); annars alla
  minst: number; // minsta mängd som hjälper
  mangd: (p: Person, now: number) => number; // hur mycket man tar eller ber om på en gång
  kvar: (s: State, p: Person) => number; // så mycket av sitt eget behåller p när hen ger till någon utanför familjen
  behover: (s: State, p: Person) => boolean; // p behöver det nu
  fara: (s: State, p: Person) => number; // hur nära döden bristen har fört p: 0 = ingen fara, 1 = död
  anvand: (s: State, p: Person, fran?: number) => number; // p tar och använder det (fran = stjäl av den ägaren); ger mängden
  genast?: true; // p tar det själv på en gång (äter), så ett byte prövas varje gång före byns förråd; annars när p frågar runt
}

// Balanstalen (regel 8) för att fråga, stjäla, ge och byta
export const DELA = balans('dela', {
  stjalAldrig: 17, // empati från vilken man aldrig stjäl: man stjäl när behovet (0 till 1) är större än empatin delad med det här
  materialNod: 0.2, // behovet av material till det mest värda arbetet, mot svältens 1 (steg 16.3.543)
  yrke: 0.1, // det arbete man gör så här stor del av sin tid är ens eget: dess material saknar man och behåller (bruket, steg 13.9.9)
  stoldOp: 15, // så mycket sämre blir relationen när stölden upptäcks, för det som betydde mest (stoldBetydde)
  ranAgg: 13, // rån (steg 3.7.17): den som är desperat nog att stjäla och har minst så här mycket aggression tar hellre med våld ...
  ranTakt: 1 / 3600, // ... så ofta (per sekund) hen försöker ...
  ranNara: 6, // ... av någon inom så många rutor
  stoldVarde: 3, // ... och så mycket är det som betyder mest värt för den bestulne (grundvarde gånger bristen): en näve hö märks knappt (steg 2.12.6)
  stoldTanke: 0.25, // den bestulne tänker på stölden, och berättar om den, först när den betydde minst så här mycket
  fragaR: 8, // så nära (rutor) måste man vara för att be någon om något
  fragaFamilj: 30, // ... familjen (isFamily) så nära: den vet när någon av de egna saknar något (steg 3.10.26)
  fragaTakt: 1 / (30 * 60), // så ofta (per sekund) den som saknar något ber någon i närheten
  // viljan att ge (willing)
  overflodBas: 0.4, // viljan gånger overflodBas + overflodSteg * överflödet, mellan overflodMin och overflodMax
  overflodSteg: 0.3,
  overflodMin: 0.7,
  overflodMax: 1.3,
  gemenskapGe: 0.25, // så mycket givmildare (eller snålare) seden gör folk, vid Sammanhållning fullt ut
  rikGe: 0.7, // så mycket av viljan att ge till andra än barn och partner som finns kvar i en rik by
  geFrammande: 0.15, // golvet för viljan att ge mat och ved till en främling som ber av nöd (steg 10.5.11), gånger empatin, seden och överflödet; noll för ovänner
  geBarn: 0.95, // viljan att ge till sitt barn ...
  gePartner: 0.8, // ... till sin partner ...
  geFamilj: 0.6, // ... till släkten ...
  geVanOp: 80, // ... och till andra: relationen delat med geVanOp, högst geVanMax
  geVanMax: 0.6,
  geEmpati: 0.5, // viljan gånger geEmpati + empatin / 20
  // byten
  saknar: 2, // det man saknar och behöver nu är värt så många gånger grundvärdet (dubbelt så mycket nära döden)
  over: 0.5, // ... det man har över: mer mat och ved än man själv behöver, material, redskap man inte arbetar med
  ojamn: 0.2, // så mycket mindre än man ger går man med på att få, med vem som helst
  byteMinst: 0.3, // ett byte om mindre än så (grundvärde, ungefär arbetstimmar) är inte värt att tala om
  nara: 0.3, // så stor vilja att ge (willing) har man till den man står nära: familjen och goda vänner
});

// ---------- mat ----------
// talen i ätandet (steg 12.1.107)
export const ATA = balans('ata', {
  fastaHunger: 0.2, // fastan (steg 8.5.14) bryts när hungern är över så här mycket ...
  fastaVarm: 0.3, // ... eller värmen under så här mycket: kyla och svält går före
  halvSkick: 0.5, // maten under så här mycket av sitt skick mättar sämre
  skamd: 0.25, // under så här mycket kan man bli magsjuk av den ...
  skamdChans: 0.35, // ... med högst den här chansen per måltid (för den helt skämda maten), gånger SJUK.skamd
});
const portionOf = (p: Person, now: number) => ageOf(p, now) < ALDER.matBarn ? KROPP.portionBarn : 1;
// en hel portion, eller det som finns kvar. Maten under halva skicket mättar sämre, under en fjärdedel kan man bli sjuk
function eat(s: State, p: Person, fran?: number) {
  if ((p.fasta ?? 0) > s.now && p.hunger > ATA.fastaHunger && p.warm > ATA.fastaVarm) return 0; // fastan (steg 8.5.14): kyla och svält går före
  const now = s.now, full = portionOf(p, now);
  const { n: portion, c: q, per } = takeFood(s, full, p, fran), f = KROPP.mattar / full * (q >= ATA.halvSkick ? 1 : ATA.halvSkick + q);
  if (portion > 0) atBrott(s, p, KROPP.hungrig); // åt före den gräns Ransoneringen säger (steg 15.4.3)
  // maten fyller näringsvärdena, och mättnaden är en sammanfattning av dem (steg 2.6.1, naring.ts)
  ratt(s, p, per, full); // rått kött och rå fisk (matlagning.ts, steg 2.8.1), av det som åts innan det skalas till mättnad
  for (const k in per) per[k] *= f;
  for (const k in per) { heligtBrutet(s, p, SAK_ART[k]); matBrutet(s, p, k); } // den svältande åt det heliga djurets kött (steg 10.3.15)
  let v = 0; for (const k in per) { const r = rattInfo(k); v = Math.max(v, (r && (KATEGORIER[r.kat] as { varm?: number }).varm) || 0); }
  ata(p, per); varm(p, v); smakMat(s, p, per); maltidTanke(s, p, per); eatPoison(s, p); count(s, 'atit', portion); // portioner som ätits (foodDays i ekonomi.ts mäts mot det)
  if (q < ATA.halvSkick) tanke(p, 'daligMat', now);
  if (portion > 0 && vidBordet(p)) {
    tanke(p, 'vidBordet', now, { v: KROPP.bordGlad * kvEffekt(bordVid(s, p)) * moblerKrok.sittGlad(s, p), tid: KROPP.bordGladTim * HOUR }); count(s, 'bordMal'); // och bättre på en stol (steg 12.4.4)
    let mest = 0; for (const k in per) if (per[k] > mest) { mest = per[k]; p.task!.mal = k; } // maten på bordet och i händerna (steg 3.10.3, bara utseende)
  }
  const smutsig = smutsigtAtit(s, per); // maten som plockats där det var toa-smuts (steg 10.11.14)
  if (smutsig > 0 && rnd(s, 'halsa', p) < smutsig * SJUK.smutsig) {
    insjukna(s, p, 'magsjuka', 'av smutsig mat'); p.sickWhy = 'Magsjuk av mat som plockats vid toa-smuts';
    tanke(p, 'smutsigMat', now); count(s, 'smutsigMat');
  }
  else if (q < ATA.skamd && rnd(s, 'halsa', p) < (ATA.skamd - q) / ATA.skamd * ATA.skamdChans * SJUK.skamd) {
    insjukna(s, p, 'magsjuka', 'av skämd mat'); p.sickWhy = 'Magsjuk av skämd mat'; // steg 9.5.1
    tanke(p, 'skamdMat', now); count(s, 'skamdMat');
    loggBer(s, 'l_magsjuk', p.id, { namn: p.name, hen: p.sex === 'm' ? 'han' : 'hon' }, 'world', [p.id]);
  }
  return portion;
}
// p äter en portion av k som en vanlig måltid (festmåltiden, steg 10.7.28): näringen, smaken, nivåns tanke och kockens hand
export function ataPortion(s: State, p: Person, k: string) {
  const per = { [k]: KROPP.mattar };
  ata(p, per); smakMat(s, p, per); maltidTanke(s, p, per); count(s, 'atit', 1);
}
// maten som smakar lite extra gott, i den ordning tankarna kommer: steken (steg 9.6.21), jordgubbarna (steg 9.7.9) och det
// rökta, det som rökeriet gör (ROKAS i matlagning.ts, steg 9.6.8). glad läses när någon äter: balanstalen står i matlagning.ts
const GOTT: { tanke: string; ar: (k: string) => boolean; glad: () => number }[] = [
  { tanke: 'Åt en stek', ar: k => rattInfo(k)?.kat === 'stek', glad: () => STEK.glad },
  { tanke: 'Åt jordgubbar', ar: k => k === 'jordgubbar', glad: () => ROK.glad * 3 },
  { tanke: 'Åt rökt mat', ar: k => ROKAS.some(r => r.blir === k), glad: () => ROK.glad },
];
// måltidens nivå (steg 9.6.2, ratter.ts): en lagad eller fin måltid ger en tanke som höjer humöret
function maltidTanke(s: State, p: Person, per: Record<string, number>) {
  const niva = basta(per), n = MALTIDSNIVA[niva];
  if (n.humor > 0) { tanke(p, 'maltid', s.now, { text: n.tanke, v: n.humor, tid: RATT.tankeTim * HOUR }); count(s, 'maltid_' + niva); }
  if (niva === 'fin') { const k = Object.keys(per).find(x => MALTIDSNIVA[maltidsNiva(x)] === MALTIDSNIVA.fin); if (k) smakFinMaltid(p, smakSak(k)); } // en favorit (steg 9.6.6)
  // variationen (steg 9.6.5): den som ätit samma protein för många gånger tröttnar på det
  let mest = '', mn = 0; for (const k in per) { const pr = proteinAv(k, x => SAKER[x]?.namn ?? x); if (pr && per[k] > mn) { mest = pr; mn = per[k]; } }
  if (mest) {
    const m = (p.protMinne ??= []); m.push(mest); if (m.length > VARIATION.minns) m.shift();
    if (m.filter(x => x === mest).length >= VARIATION.trott) { tanke(p, 'trottPa', s.now, { mat: mest, v: VARIATION.tanke, tid: VARIATION.tankeTim * HOUR }); count(s, 'trott_pa_mat'); }
  }
  for (const g of GOTT) if (Object.keys(per).some(x => per[x] > 0 && g.ar(x))) tanke(p, 'gott', s.now, { text: g.tanke, v: g.glad(), tid: RATT.tankeTim * HOUR });
  const k = kockGlad(s, per); if (k > 0.005) tanke(p, 'vallagad', s.now, { v: k, tid: RATT.tankeTim * HOUR }); // kockens hand (steg 9.6.4)
  specialTanke(s, p, per); // byns egen rätt som blivit en tradition (steg 10.7.29)
}
// p sitter vid bordet och äter (handlingen maltid, framme: val.ts och stationer.ts, steg 2.2.15)
const vidBordet = (p: Person) => p.task?.act === 'maltid' && p.task.phase === 'do';
export const MAT: Behov = {
  id: 'mat', namn: 'mat', slag: FOOD, get vanligt() { return ACTS.samla.ger!; }, minst: 0.3, mangd: portionOf,
  // det man själv äter på ett dygn, efter kroppen (kroppensMat i ekonomi.ts)
  kvar: (s, p) => kroppensMat(p, s.now),
  // i en hård by med knapp mat äter den som inte kan arbeta först när hen är hungrigare (steg 9.5.30)
  // Ransoneringen (steg 15.4.3) flyttar gränsen efter hur mycket man lyder; den som är hungrig nog äter ändå
  behover: (s, p) => p.hunger < KROPP.hungrig * ransonGrans(s, p) && (p.hunger < KROPP.hungrig * VARDRATT.snal || !mindreMat(s, p, () => foodDays(s))), genast: true, // bordet gör inte att man äter tidigare (steg 13.8.10)
  fara: (_s, p) => p.hunger <= 0 ? 1 - p.health : 0, // man svälter när hungern är slut, och hälsan sjunker
  gar: (s, p, k) => ataKan(s, p, k), // av det hen får ta räknas det hen äter, som takeFood tar
  anvand: eat,
};

// Behoven, i den ordning de prövas: maten här och veden till elden (VED i eld.ts). Listan görs första gången den används,
// eftersom eld.ts och den här filen laddar varandra och eld.ts kan laddas först (steg 3.10.10)
let behovLista: Behov[] | undefined;
const BEHOV = () => behovLista ??= [MAT, VED];

// det p själv har och får ta för behovet (farTaSjalv i lager.ts: samma fråga som hämtningen, ätandet och elden ställer), och det i budgetens matdelar som hen får äta ur
// (Maten genom budgeten, steg 16.3.579)
export const perOf = (b: Behov, k: string) => b.per?.[k] ?? 1;
// p använder slaget k för behovet (Behov.gar): samma fråga om det p har, det p ber om, byter till sig, får (steg 16.3.615) och köper (steg 16.3.618)
export const gar = (s: State, p: Person, b: Behov, k: string) => !b.gar || b.gar(s, p, k);
// Slagen som inte finns i förrådet (eller inom räckhåll) ger 0 och hoppas över; det som bärs räknas ändå (steg 12.1.184)
// utan familjens: det p har innan hen tar av familjen
function hasFor(s: State, p: Person, b: Behov, utan?: 'familjen') {
  let n = 0, i = 0, delar: number[] | undefined; const finns = slagSomFinns(s, b.slag);
  for (const k of b.slag) {
    let m = iBordan(p, k); // med det hen bär (steg 11.1.77)
    if (finns[i] === k) { i++; m += farTaSjalv(s, p, k, utan); for (const o of delar ??= matdelar(s, p)) m += ownsId(s, o, k); }
    if (m > 0 && gar(s, p, b, k)) n += m * perOf(b, k);
  }
  return n;
}
// allt p äger för behovet, eller (at) bara det av det som at använder
export function ownFor(s: State, p: Person, b: Behov, at?: Person) { let n = 0; for (const k of slagSomFinns(s, b.slag)) { const m = ownsAmount(s, p, k); if (m > 0 && (!at || gar(s, at, b, k))) n += m * perOf(b, k); } return n; }
// sitt eget och familjens: den som har det byter inte till sig mer (Behovsstegen: eget, familjens som gåva, sedan ett byte)
function egetFor(s: State, p: Person, b: Behov) { let n = 0; for (const k of slagSomFinns(s, b.slag)) { const m = farTaSjalv(s, p, k, 'byn'); if (m > 0 && gar(s, p, b, k)) n += m * perOf(b, k); } return n; }
// p behöver det och har inget att ta: varken eget, familjens, byns eller en matdels (Behovsstegen). utan familjens: för det hen bär, som
// är hens eget och äts före familjens
const lacksFor = (s: State, p: Person, b: Behov, utan?: 'familjen') => b.behover(s, p) && hasFor(s, p, b, utan) < b.minst;
// den närmaste stacken utom räckhåll där p får ta det hen behöver (steg 11.1.77)
const egetAt = (s: State, p: Person, b: Behov) => iHelaForradet(() => hasFor(s, p, b)) < b.minst ? undefined : narmasteMed(s, p, [...b.slag], undefined, (x, y) => iRackhall(x, y, () => hasFor(s, p, b)) >= b.minst);
// p har mat att äta, sin egen, familjens, byns eller en matdels (för måltiden vid bordet, val.ts)
export const harMat = (s: State, p: Person) => hasFor(s, p, MAT) >= MAT.minst;
// det p använder på en gång när hen kommer hem med det (steg 16.3.593): en portion för den som är hungrig och inte har någon mat att ta i
// förrådet. Det behöver ingen plats i lagret, för hen äter av det hen bär innan resten läggs in (hemMedLast i steg.ts)
export const direktAtgang = (s: State, p: Person, b: Behov) => b.genast && lacksFor(s, p, b, 'familjen') ? b.mangd(p, s.now) : 0;
export function atAvBordan(s: State, p: Person, t: Task, owner = p.id) {
  const last = loadOf(t);
  if (!MAT.slag.some(k => (last[k] ?? 0) > 0) || !direktAtgang(s, p, MAT)) return;
  const { ag, hamtad } = t, hens = lastensAgare(t, owner); // det i bördan som ingen står som ägare till är hens, eller byns, som när det läggs in (storeLoad)
  t.items = last; t.carry = 0; t.hamtad = 1; // bördan räknas som det hen har i händerna (iBordan) medan hen äter
  t.ag = Object.fromEntries(Object.entries(last).map(([k, n]) => { const d = { ...ag?.[k] }, fri = n - Object.values(d).reduce((a, v) => a + v, 0); if (fri > 1e-9) d[hens] = (d[hens] ?? 0) + fri; return [k, d]; }));
  urHanderna(p, () => MAT.anvand(s, p)); // bara av bördan, inget ur förrådet: varken familjens långt bort eller det hen står vid
  // resten är dens som förut: ägarna minus det som åts, det som ingen stod som ägare till först
  const kvar = t.ag;
  t.ag = ag && Object.fromEntries(Object.entries(ag).filter(([k]) => t.items?.[k]).map(([k, d]) => [k, Object.fromEntries(Object.entries(d).map(([o, v]) => [o, Math.min(v, kvar?.[k]?.[+o] ?? 0)]))]));
  t.hamtad = hamtad;
}
// hur många dygn p har mat (steg 3.10.26): sin egen, byns och det familjen äger (familjen ger, isFamily). I en rik by delas
// inget (delning.ts) och den som inte äger något arbetar då för sin egen mat, också när byns förråd ser fullt ut (val.ts)
// bufferten per jag (steg 6.2.20): hur stor del av maten i förrådet som är byns (resten äger invånarna; en tom by räknas som byns)
export function bynsMatAndel(s: State) {
  let all = 0, by = 0;
  for (const k of slagSomFinns(s, MAT.slag)) { const a = amountOf(s, k), per = perOf(MAT, k); all += a * per; by += Math.max(0, a - ownedSum(s, k)) * per; }
  return all > 0 ? by / all : 1;
}
// ... hur många dygn maten som familjen fam äger räcker för den (den som saknar familj är sin egen familj)
export function familjMatDygn(s: State, fam: readonly Person[]) {
  let n = 0;
  for (const q of fam) n += ownFor(s, q, MAT);
  const d = fam.reduce((a, q) => a + MAT.kvar(s, q), 0);
  return d > 0 ? n / d : 0;
}
export function egnaMatDygn(s: State, p: Person) {
  return (hasFor(s, p, MAT) + utanforKretsen(s, p, q => ownFor(s, q, MAT))) / MAT.kvar(s, p);
}
// det de i familjen har som p inte får ta själv men får av dem (isFamily utan arFamilj): den egna familjens räknas redan i det p får ta
export const utanforKretsen = (s: State, p: Person, har: (q: Person) => number) => living(s).reduce((n, q) => q !== p && isFamily(q, p) && !arFamilj(s, q, p) ? n + har(q) : n, 0);

// varje steg: den som behöver något tar av sitt eget och byns. Finns inget ber hen någon i närheten om det, och i
// yttersta nöd stjäl hen
export function needLadder(s: State, p: Person, dtSec: number) {
  for (const b of BEHOV()) {
    if (!b.behover(s, p)) continue;
    // det man tar själv på en gång (maten) tas ur förrådet man står vid eller det man bär (steg 11.1.77); den som är hungrig
    // långt från maten går dit (raden ata i val.ts)
    if ((b.genast ? iRackhall(p.x, p.y, () => behovSteg(s, p, b, dtSec)) : behovSteg(s, p, b, dtSec)) === 'ran') return;
  }
}
function behovSteg(s: State, p: Person, b: Behov, dtSec: number) {
  // det p har räknas om bara när ett byte eller en gåva gått igenom: annars är det detsamma (steg 12.1.184)
  // Bytet och gåvan flyttar ägandet och ser hela förrådet, var p än står: den som har mat i förrådet ber ingen om den, och det
  // den andra ger behöver inte ligga där p står. Bara det p tar och äter tas inom räckhåll (har)
  let har = hasFor(s, p, b);
  const byns = har >= b.minst, fraga = !byns && chance(s, DELA.fragaTakt, dtSec, 'dela', p) && iHelaForradet(() => hasFor(s, p, b)) < b.minst;
  if ((fraga || (byns && b.genast)) && iHelaForradet(() => egetFor(s, p, b) < b.minst && tradeAround(s, p, b))) har = hasFor(s, p, b); // ett byte, före byns förråd
  if (fraga && har < b.minst && iHelaForradet(() => askAround(s, p, b))) har = hasFor(s, p, b);
  if (har >= b.minst) { if (b.anvand(s, p) > 0) noticeTheft(s, p, b.id); return; }
  if (!desperat(s, p, b) || kanGa(p) && egetAt(s, p, b)) return; // stölden är sist: den som har något att ta på en annan plats går dit (ataVal i val.ts)
  if (ran(s, p, b, dtSec)) return 'ran';
  const v = victimOf(s, p, b);
  if (v) stulet(s, p, v.id, b.id, b.anvand(s, p, v.id));
}
// rån (steg 3.7.17): den som är desperat nog att stjäla och aggressiv (DELA.ranAgg) tar hellre med våld av någon i närheten
// än ur förrådet, helst av den hen tycker minst om. Det blir ett slagsmål (strid.ts); vinner hen tar hen saken. De som såg
// det tycker att hen är våldsam, och en tjuv
function ran(s: State, p: Person, b: Behov, dtSec: number) {
  if (stat(p, 'aggression', s.now) < DELA.ranAgg || ageOf(p, s.now) < ALDER.vaktFran || p.task?.act === 'strid' || !kanGa(p)) return false;
  if (!chance(s, DELA.ranTakt, dtSec, 'dela', p) || budHindrar(s, p, 'ingenStrid')) return false; // ingen strid på den heliga dagen (steg 10.3.22)
  const op = (q: Person) => s.rels[relKey(p.id, q.id)]?.op ?? 0;
  const offer = living(s).filter(q => q !== p && q.task?.act !== 'sova' && q.task?.act !== 'strid' && !isFamily(p, q) && ageOf(q, s.now) >= ALDER.smabarn
    && Math.hypot(q.x - p.x, q.y - p.y) <= DELA.ranNara && ownFor(s, q, b) >= b.minst).sort((a, c) => op(a) - op(c) || a.id - c.id)[0];
  if (!offer) return false;
  count(s, 'ran');
  handelse(s, p, 'ranVald', offer, b.namn); // de som står nära ser våldet när det börjar
  ranStrid!(s, p, offer, `${p.name} ville ta ${b.namn} av ${offer.name}`, b.id); // slagsmålet sker på kartan och tar tid (steg 10.1.7): resten i ranEfter
  return true;
}
// när slagsmålet i rånet är slut: de som såg det minns det, och rånaren tar saken om hen vann
export function ranEfter(s: State, pid: number, offerId: number, behov: string, vann: boolean) {
  const p = byId(s, pid), offer = byId(s, offerId), b = BEHOV().find(x => x.id === behov);
  if (!p || !offer || !b || !alive(p)) return;
  handelse(s, p, vann ? 'ran' : 'ranForsok', offer, b.namn);
  if (!vann || !alive(offer) || ownFor(s, offer, b) < b.minst) return; // det fanns kvar att ta
  count(s, 'ranVann'); livet(s, p, 'ran');
  // saken blir rånarens (steg 3.7.17): ägandet går över i förrådet som vid ett byte eller en gåva (ownMove), och hen hämtar och
  // använder den sedan som allt annat hen äger, där den ligger. Så mycket som hen tar på en gång (b.mangd), i hela saker
  let kvar = b.mangd(p, s.now);
  for (const k of b.slag) {
    if (kvar < b.minst - 1e-9) break;
    const n = Math.min(Math.floor(ownsAmount(s, offer, k) + 1e-9), Math.ceil(kvar / perOf(b, k) - 1e-9));
    if (n >= 1) kvar -= ownMove(s, k, n, offer.id, p.id) * perOf(b, k);
  }
  log(s, `${p.name} tog ${b.namn} av ${offer.name} med våld.`, 'rel', [p.id, offer.id]);
  upplev(s, offer, 'ranad', p.name); // steg 4.1.1.2: ett rån formar mer än en stöld
}
// slagsmålet i rånet: kartstrid.ts lägger in det (behov.ts laddas före striden) och börjar striden på kartan
let ranStrid: ((s: State, p: Person, offer: Person, orsak: string, behov: string) => void) | undefined;
export const setRanStrid = (f: typeof ranStrid) => { ranStrid = f; };
// ---------- stölden: en regel för allt (steg 16.3.543) ----------
// stjäl p när behovet av saken är så här stort (0 till 1)? Från empatin DELA.stjalAldrig aldrig
const stjal = (s: State, p: Person, behov: number) => { const emp = stat(p, 'empati', s.now); return emp < DELA.stjalAldrig && behov > emp / DELA.stjalAldrig; };
// p är så nära döden av bristen att hen stjäl
const desperat = (s: State, p: Person, b: Behov) => stjal(s, p, b.fara(s, p));
// så mycket är arbetet som behöver saken k värt, på projektens skala från 0 till 1 (sakensVarde i projekt.ts sätter kroken)
export const arbetsKrok = { varde: (_s: State, _k: string) => 0 };
// stjäl p saken k (material till ett arbete, eller ett redskap)? Behovet är arbetets värde gånger DELA.materialNod. Den som svälter eller
// fryser behöver maten och bränslet lika mycket när det först ska lagas eller tändas
export function stjalSak(s: State, p: Person, k: string) {
  if (aldrigStjal(s, p)) return false;
  for (const b of BEHOV()) { const f = b.fara(s, p); if (f > 0 && b.slag.includes(k) && stjal(s, p, f)) return true; }
  return stjal(s, p, DELA.materialNod) && stjal(s, p, DELA.materialNod * clamp(arbetsKrok.varde(s, k), 0, 1)); // det andra räknas bara för den som kan stjäla material alls
}
// ägarna som p kan stjäla av: hur mycket var och en har (n), och personen om ägaren är en levande person. En ägare av ett annat
// slag är en rad utan q, som tycket inte räknas för (budgetens delar, budget.ts)
interface Offer { id: number; n: number; q?: Person }
const medPerson = (s: State, o: Offer): Offer => { const q = o.id > BYN ? byId(s, o.id) : undefined; return q && alive(q) ? { ...o, q } : o; };
// alla ägare av det som fyller behovet b där frågan ställs, utom p själv och kyrkorna: invånarna och budgetens delar (steg 16.3.579)
function agareFor(s: State, p: Person, b: Behov): Offer[] {
  const n = new Map<number, number>();
  for (const k of slagSomFinns(s, b.slag)) for (const o of agarna(s, k)) if (o.id !== p.id && !arKyrka(o.id)) n.set(o.id, (n.get(o.id) ?? 0) + o.n * perOf(b, k));
  return [...n].filter(([, m]) => m >= b.minst).sort(([a], [c]) => a - c).map(([id, m]) => medPerson(s, { id, n: m }));
}
// vem p stjäl av: helst av den hen inte tycker om, allra helst av sin ärkefiende, och oftare av den som har mycket
function valjOffer(s: State, p: Person, o: Offer[]): Offer | undefined {
  if (!o.length) return;
  return pickViktat(s, o, o.map(({ n, q }) => n * (q ? clamp(1 - getRel(s, p, q).op / 50, 0.2, 3) * (p.arke === q.id ? RELT.arkeStjal : 1) : 1)), 'dela', p, true);
}
// så hungrig att p stjäl mat (boskapsstölden, steg 9.8.12: den svältande slaktar någon annans djur)
export const desperatMat = (s: State, p: Person) => desperat(s, p, MAT);
// ... och det finns mat att stjäla där frågan ställs: hen går dit, som till sin egen mat (ataVal i val.ts, steg 16.3.579)
export const kanStjalaMat = (s: State, p: Person) => desperatMat(s, p) && agareFor(s, p, MAT).length > 0;
// det p äter eller eldar med av familjens i förrådet är en gåva från g (steg 15.1.228 och 16.3.614), som materialet som ges (takeMaterial1)
egendomKrok.f = (s, g, p, k, n) => { const r = getRel(s, p, g); r.op = clamp(r.op + 1, -100, 100); minnsGava(s, g, p); count(s, 'gava_familje' + (behovMed(k)?.id ?? k), n); };
export const isFamily = (g: Person, m: Person) => isParent(g, m) || g.partner === m.id || isKin(g, m) || arBast(g, m); // den bästa vännen delar man med som med släkt (steg 3.1.1)
// g är vaken (familjen kan man väcka) och så nära m att m kan be g om något (familjen längre bort)
const narvarande = (g: Person, m: Person) => { const fam = isFamily(g, m); return (g.task?.act !== 'sova' || fam) && Math.hypot(g.x - m.x, g.y - m.y) <= (fam ? DELA.fragaFamilj : DELA.fragaR); };
// föräldrarna försörjer barnen (steg 10.5.10, "Ägande", Familjen) tills de når åldern i skattelagen (forsorjAlder i skatt.ts);
// den som har egen partner försörjs inte. Efter åldern är barnet släkt som annan släkt
const forsorjs = (s: State, m: Person) => !m.partner && ageOf(m, s.now) < forsorjAlder(s);
export const forsorjer = (s: State, g: Person, m: Person) => isParent(g, m) && forsorjs(s, m);
forsorjKrok.f = forsorjs; // ett föräldralöst barn i den åldern äter av syskonens (arFamilj i egendom.ts)
// det g har över att ge m. En förälder delar med sitt barn som hen försörjer också det sista, partner och släkt behåller en portion
// åt sig själva, andra så mycket de själva behöver (b.kvar). Bara det m använder räknas: maten m äter (steg 16.3.615)
export const overOf = (s: State, g: Person, b: Behov, m: Person) =>
  overUtover(s, g, b, m, forsorjer(s, g, m) ? 0 : isFamily(g, m) ? b.mangd(g, s.now) : b.kvar(s, g));
// det av g:s som m använder, så långt g har kvar mängden kvar av allt sitt
const overUtover = (s: State, g: Person, b: Behov, m: Person, kvar: number) => { const n = ownFor(s, g, b) - kvar; return n > 0 && b.gar ? Math.min(n, ownFor(s, g, b, m)) : n; };
// kretsen m frågar: de i närheten som har det m behöver (har), de som helst ger (w) först. Familjen kan man väcka. En gåva
// ger bara den som vill ge (w > 0), ett byte gör man med alla man inte är osams med
export const osams = (s: State, g: Person, m: Person) => getRel(s, g, m).op < REL.osams;
function kretsen(s: State, m: Person, har: (g: Person) => boolean, w: (g: Person) => number, byte = false) {
  return living(s).filter(g => g !== m && narvarande(g, m) && har(g) && !osams(s, g, m))
    .map(g => ({ g, w: w(g) })).filter(x => byte || x.w > 0).sort((a, b) => b.w - a.w || a.g.id - b.g.id).map(x => x.g);
}
const vilja = (s: State, m: Person, b: Behov) => (g: Person) => willing(s, g, m, ownFor(s, g, b) / b.kvar(s, g), true);
// m ber den i närheten som har över och helst ger (familjen först)
function askAround(s: State, m: Person, b: Behov) {
  const g = kretsen(s, m, g => overOf(s, g, b, m) >= b.minst, vilja(s, m, b))[0];
  return g ? gift(s, m, g, b) : false; // true när gåvan gick igenom
}
// m byter till sig det m saknar för behovet av någon i närheten, familj och vänner först
function tradeAround(s: State, m: Person, b: Behov) {
  // den som nyss sagt nej frågas inte igen på en stund (HANDLA.nejMin)
  if (m.byteNej) { for (const id in m.byteNej) if (m.byteNej[id] <= s.now) delete m.byteNej[id]; if (!Object.keys(m.byteNej).length) m.byteNej = undefined; }
  for (const g of kretsen(s, m, g => !(m.byteNej?.[g.id]) && overOf(s, g, b, m) >= b.minst, vilja(s, m, b), true)) {
    if (tradeFor(s, m, g, b)) return true;
    (m.byteNej ??= {})[g.id] = s.now + HANDLA.nejMin * MIN;
  }
  return false;
}
// m byter till sig en portion (b.mangd) av det g har över för behovet
function tradeFor(s: State, m: Person, g: Person, b: Behov) {
  const rest = Math.min(overOf(s, g, b, m), b.mangd(m, s.now));
  if (rest < b.minst) return false;
  return byte(s, m, g, delAv(s, g, b, rest, m), { minst: b.minst, fara: b.fara(s, m), typ: b.id, utom: b.slag }) > 0;
}
// delar upp en portion (rest, i behovets enheter) mellan slagen som g äger och m använder: det m byter till sig av g
function delAv(s: State, g: Person, b: Behov, rest: number, m: Person) {
  const vill: Vara[] = [];
  for (const k of b.slag) {
    if (rest <= 1e-9) break;
    if (!gar(s, m, b, k)) continue;
    const n = Math.min(ownsAmount(s, g, k), rest / perOf(b, k));
    if (n > 1e-9) { vill.push({ k, n }); rest -= n * perOf(b, k); }
  }
  return vill;
}
// m ber g om det m saknar. Ger g? (Hur gärna man ger: agande.ts)
function gift(s: State, m: Person, g: Person, n: Behov) {
  const over = overOf(s, g, n, m);
  if (over < n.minst || rnd(s, 'dela', g) >= willing(s, g, m, ownFor(s, g, n) / n.kvar(s, g), true)) return false;
  gerGavan(s, m, g, n, over);
  return true;
}
// gåvan görs: g ger m av det g äger och m använder, så mycket m tar på en gång och högst over
function gerGavan(s: State, m: Person, g: Person, n: Behov, over: number): Vara[] {
  let rest = Math.min(over, n.mangd(m, s.now));
  const want = rest;
  const gavs: Vara[] = [];
  for (const k of n.slag) { if (rest <= 1e-9) break; if (!gar(s, m, n, k)) continue; const v = ownMove(s, k, rest / perOf(n, k), g.id, m.id); if (v > 0) gavs.push({ k, n: v }); rest -= v * perOf(n, k); }
  const r = getRel(s, m, g);
  r.op = clamp(r.op + 3, -100, 100);
  tanke(m, 'fickGava', s.now, { sak: n.namn, namn: g.name });
  tanke(g, 'gavGava', s.now, { sak: n.namn, namn: m.name }); minnsGava(s, g, m);
  gavaKlar(s, personPart(s, g), personPart(s, m), gavs, n.fara(s, m) > 0); // samma överlämning och rad som ett byte (steg 4.4.1.1)
  handelse(s, g, n.fara(s, m) > 0 ? 'hjalp' : 'gava', m, n.namn); // de som ser det tycker bättre om den som ger (steg 3.3.1)
  count(s, 'gava_' + n.id, want - rest);
  if (n.id === 'mat' && !isFamily(g, m)) { if (m.tiggde === undefined || s.now - m.tiggde >= DAY) count(s, 'tiggare'); m.tiggde = s.now; } // fick mat av en som inte är familj: en tiggare (steg 10.5.11)
  return gavs;
}
// ---------- gästen som ber byborna om mat (steg 16.3.558, frammemat.ts) ----------
// Den bybo som frågas ger av sin egen mat utöver det hen själv äter på ett dygn, eller av byns, när byn har mer än alla äter på ett dygn:
// i en by som delar allt äger ingen maten själv. Överflödet är det hen har med sin del av byns. lyder väger viljan (willing, med nöd)
// med påbudet och budet om främlingar. vilja: hur gärna var och en ger, och over: portionerna byborna tillsammans kan ge
export function gastBerVilja(s: State, m: Person, lyder: (g: Person, w: number) => number) {
  const { har, behover } = bynNod(s, MAT), byns = MAT.slag.reduce((a, k) => a + bynsDel(s, k), 0), ater = MAT.slag.reduce((a, k) => a + (gar(s, m, MAT, k) ? bynsDel(s, k) : 0), 0), bynOver = Math.min(ater, Math.floor(har - behover)), perVar = byns / Math.max(1, living(s).length);
  const kan = (g: Person) => ansvarar(s, g) && (overOf(s, g, MAT, m) >= 1 || bynOver >= 1);
  const vilja = (g: Person) => osams(s, g, m) || !kan(g) ? 0 : lyder(g, willing(s, g, m, (ownFor(s, g, MAT) + perVar) / MAT.kvar(s, g), true));
  return { kan, vilja, over: Math.max(0, bynOver) + living(s).reduce((a, g) => a + (ansvarar(s, g) ? Math.max(0, Math.floor(overOf(s, g, MAT, m))) : 0), 0) };
}
// det m kan byta till sig med det hen bär (M): så stor del av byborna som går med på det, för egen del eller för byn, och portionerna det
// hen har räcker till, värderade som i bytet (bytaMed): en hel sak eller mer för varje portion
export function gastByter(s: State, m: Person, M: Part): { andel: number; byte: number } {
  const bor = living(s).filter(g => ansvarar(s, g)), kan = bor.filter(g => !osams(s, g, m)), fara = MAT.fara(s, m) > 0;
  const av = (G: Part) => {
    const mat = G.over([]).filter(w => MAT.slag.includes(w.k) && !w.t && w.n >= 1 && gar(s, m, MAT, w.k)).map(w => ({ k: w.k, n: Math.floor(w.n) })), varor = betalVaror(M, G, MAT.slag);
    const en = mat[0] && betalaAv(varor, G, gerVarde(mat[0], G, 1));
    if (!en?.betal.length || !fara && grundvarde(mat[0]!.k) * DELA.saknar < (1 - DELA.ojamn) * en.kost) return 0;
    return Math.min(enheter(mestFor(mat, G, varor.reduce((a, w) => a + w.n * w.ut, 0), () => 1)), varor.reduce((a, w) => a + Math.floor(w.n + 1e-9), 0));
  };
  if (!kan.length || !M.over(MAT.slag).length) return { andel: 0, byte: 0 };
  const byn = av(bynPart(s, kan[0]!.x, kan[0]!.y, kan[0])), egna = byn > 0 ? [] : kan.map(g => av(personPart(s, g))).filter(n => n > 0);
  return { andel: (byn > 0 ? kan.length : egna.length) / bor.length, byte: Math.max(byn, ...egna) };
}
// m frågar en gång: först ett byte, om hen har något att byta med (M), med dem i närheten och med byn, annars en gåva av den som helst
// ger. Ger portionen hen fått och vem hen fick den av; gåvan är ute ur förrådet, och det hen bytt till sig har M tagit emot
export function gastBerAv(s: State, m: Person, lyder: (g: Person, w: number) => number, M?: Part): { k: string; n: number; av: Person; bytt?: true } | undefined {
  const { kan, vilja } = gastBerVilja(s, m, lyder);
  if (M?.over(MAT.slag).length) for (const g of kretsen(s, m, g => ansvarar(s, g), vilja, true)) for (const G of [personPart(s, g), bynPart(s, g.x, g.y, g)]) {
    const mat = G.over([]).find(w => MAT.slag.includes(w.k) && !w.t && w.n >= 1 && gar(s, m, MAT, w.k));
    const n = mat ? bytaMed(s, M, G, [{ k: mat.k, n: 1 }], { behov: DELA.saknar, minst: 1, fara: MAT.fara(s, m), typ: MAT.id, utom: MAT.slag }) : 0;
    if (n > 0) return { k: mat!.k, n, av: g, bytt: true };
  }
  const g = kretsen(s, m, kan, vilja)[0];
  if (!g || rnd(s, 'dela', g) >= vilja(g)) return undefined;
  if (overOf(s, g, MAT, m) < 1) { const k = MAT.slag.filter(q => gar(s, m, MAT, q)).reduce((a, q) => bynsDel(s, q) > bynsDel(s, a) ? q : a); if (!fromByn(s, k, 1, g.id)) return undefined; } // hen tar av byns mat och ger den
  const w = gerGavan(s, m, g, MAT, 1)[0];
  if (!w) return undefined;
  carryOff(s, m.id, w.k, w.n);
  return { k: w.k, n: w.n, av: g };
}
// den som handlar för byn: ledaren, annars den vuxna som är skickligast i Handel (steg 4.4.1.4)
export function forByn(s: State): Person | undefined {
  const l = ledareOf(s);
  if (l) return l;
  let b: Person | undefined;
  for (const q of living(s)) if (ageOf(q, s.now) >= ALDER.vuxen && (!b || q.skill.handel > b.skill.handel)) b = q;
  return b;
}
// den som handlar för byn byter till sig det byns projekt saknar av en bybo som har det över (steg 10.5.18), sist i
// samtalens kedja: byn betalar med det den kan avvara och silver, och båda ska tjäna på bytet (delad)
function bynByte(s: State, a: Person, b: Person) {
  const L = s.projektSaknar, f = L && forByn(s);
  if (!L || !f || (a !== f && b !== f)) return false;
  const g = a === f ? b : a;
  if (g.gast || osams(s, g, f) || !ansvarar(s, g)) return false; // barnen byter inte (steg 15.1.40)
  for (const w of payable(s, g, pengarSlag())) {
    const n0 = projektFattas(s, w.k);
    if (w.t || n0 < 1) continue;
    const n = bytaMed(s, bynPart(s, f.x, f.y, f), personPart(s, g), [{ k: w.k, n: Math.min(w.n, n0) }], { minst: 1, fara: 0, typ: 'byn', utom: [w.k], delad: true });
    if (n > 0) { L[w.k].n = Math.max(0, L[w.k].n - n); count(s, 'bynByte'); return true; }
  }
  return false;
}
// a och b talar. Saknar någon av dem något som den andra har över? Då byter de, eller så ger den andra det. Ger true om
// något bytte ägare
// bytena och gåvorna i samtalen (steg 15.1.40): den som är gammal nog att ansvara för sig byter och ger. Ett barn
// försörjs av familjen: det kan få en gåva men köper inget och ger inget bort, inte heller det det nyss fått
export const ansvarar = (s: State, p: Person) => ageOf(p, s.now) >= ALDER.ansvar;
export function askForGift(s: State, a: Person, b: Person) {
  return !!brukByte(s, a, b, BRUK) || eveningTrade(s, a, b) || bynByte(s, a, b) || bynBruk(s, a, b);
}
// a och b talar, och ingen av dem saknar något just nu (steg 1.4.3). Har den ena mindre mat eller ved än hen vill ha kvar
// (b.kvar) och den andra mer, byter de när båda tjänar på det: vinsten delas (delad i byte). Samtalen hålls mest vid
// elden på kvällar och nätter (val.ts), så det är då de flesta sådana byten blir av
function eveningTrade(s: State, a: Person, b: Person) {
  if (!ansvarar(s, a) || !ansvarar(s, b)) return false; // barnen byter inte (steg 15.1.40)
  for (const n of BEHOV()) for (const [m, g] of [[a, b], [b, a]]) {
    const rest = Math.min(behalls(s, m, n) - ownFor(s, m, n), overUtover(s, g, n, m, n.kvar(s, g))); // maten upp till den egna gränsen (steg 13.9.6)
    if (rest < n.minst) continue;
    if (byte(s, m, g, delAv(s, g, n, rest, m), { minst: n.minst, fara: 0, typ: n.id, utom: n.slag, delad: true })) return true;
  }
  return false;
}

// vem p stjäl av när nöden är så stor (desperat)
const victimOf = (s: State, p: Person, b: Behov) => valjOffer(s, p, agareFor(s, p, b));
// key = behovet (mat, ved) eller slaget (material). Det som tas av den egna familjen är ingen stöld
export function stole(s: State, tjuv: Person, offer: Person, key: string, n: number) {
  if (n <= 1e-9 || arFamilj(s, offer, tjuv)) return;
  const st = (offer.stulet ??= []), f = st.find(x => x.av === tjuv.id && x.k === key);
  if (f) f.n += n; else st.push({ av: tjuv.id, k: key, n });
  count(s, 'stold_' + key, n); // hur mycket som stals, inte hur många gånger: lika mycket hur ofta det tas (steg 10.2.15)
}
// p stal n av ägaren id för behovet key. Är det en person märker hen det senare (stole). Annars, som när maten är budgetens, är ingen
// enskild bestulen: de som ser det får intrycket tjuv, och lagen mot stöld gäller (steg 16.3.579)
export function stulet(s: State, p: Person, id: number, key: string, n: number) {
  const { q } = medPerson(s, { id, n });
  if (q) { stole(s, p, q, key, n); return; }
  if (n <= 1e-9) return;
  count(s, 'stold_' + key, n);
  handelse(s, p, 'stold', undefined, namnOf(key));
}
// hur mycket n av det stulna betydde för p, 0 till 1: värdet (grundvarde, för ett behov det vanliga slaget som fyller det) gånger bristen, mot
// DELA.stoldVarde. Bristen är som i bytet: DELA.over när p har så mycket hen vill behålla, annars 1 och upp till DELA.saknar mer ju
// mindre som är kvar
export function stoldBetydde(s: State, p: Person, key: string, n: number) {
  const b = BEHOV().find(x => x.id === key), r = brukAv(key), har = iHelaForradet(() => b ? ownFor(s, p, b) : ownsAmount(s, p, key));
  const vill = iHelaForradet(() => b ? behalls(s, p, b) : Math.max(r.behall(s, p, key), har + r.saknar(s, p, key)));
  const brist = har >= vill - 1e-9 ? DELA.over : 1 + DELA.saknar * (1 - har / vill);
  return clamp(n * grundvarde(b ? b.vanligt : key) * brist / DELA.stoldVarde, 0, 1);
}
const namnOf = (key: string) => BEHOV().find(b => b.id === key)?.namn ?? (SAKER[key]?.namn ?? key).toLowerCase();
// p har tagit av sitt eget för behovet eller slaget key och märker om någon stulit av det
export function noticeTheft(s: State, p: Person, key: string) {
  if (!p.stulet) return;
  const id = behovMed(key)?.id ?? key, av1 = p.stulet.filter(x => x.k === key || x.k === id); // också mat som tas till ett arbete
  if (!av1.length) return;
  for (const { av, k: key, n } of av1) {
    const t = byId(s, av);
    if (!t) continue;
    const r = getRel(s, p, t), w = stoldBetydde(s, p, key, n); // relationen, tanken och ryktet vägs efter vad saken betydde
    r.op = clamp(r.op - DELA.stoldOp * w, -100, 100);
    if (w < DELA.stoldTanke) continue;
    tanke(p, 'togSparat', s.now, { namn: t.name, sak: namnOf(key).toLowerCase(), v: -0.1 * w });
    if (alive(t)) tanke(t, 'vetAttJagTog', s.now, { namn: p.name });
    handelse(s, t, 'stold', p, namnOf(key), p, w); // bara den bestulne vet, och kan berätta det (steg 3.3.1)
    livet(s, t, 'stal'); log(s, `${p.name} märkte att ${t.name} hade stulit ${hans(p)} ${namnOf(key)}.`, 'rel', [p.id, t.id]); upplev(s, p, 'bestulen', t.name); upplev(s, t, 'tjuv', p.name);
  }
  p.stulet = p.stulet.filter(x => !av1.includes(x));
  if (!p.stulet.length) p.stulet = undefined;
}

// ---------- material till ett arbete ----------
// Den som tillverkar, bygger eller tänder elden tar materialet i samma steg som maten: sitt eget, familjens och byns, sedan som
// gåva av den i närheten som helst ger, och sist en stöld efter samma regel som maten (stjalSak). Den som inte stjäl gör då inte
// arbetet, utan letar eget eller gör något annat.
// gravgodset (steg 13.1.4): det som tas ur gravarna, hela saker av slaget k, högst n; grav.ts sätter kroken
export const gravGods = { ta: (_s: State, _p: Person, _k: string, _n: number) => 0 };
export const aldrigStjal = (s: State, p: Person) => stat(p, 'empati', s.now) >= DELA.stjalAldrig; // vad det än gäller
// det som står i en behållare (limmet, tjäran, vätskorna: VATSKOR i vatskor.ts) tas ur behållaren när ett recept kräver det, och
// behållaren blir kvar tom (steg 13.5.2). Behållarna är byns. Kroken sätts i val.ts
export const vatskaMaterial = { ar: (_k: string) => false, har: (_s: State, _k: string) => 0, ta: (_s: State, _k: string, _n: number) => 0 };
// så mycket av slaget k som p kan få till ett arbete
// det kyrkan äger tar bara kyrkan (takeOrder i egendom.ts): det räknas inte, också för den som tar av andra i nöd
// Det som kan användas i stället (ERSATT i saker.ts, den torkade röllekan, steg 13.6.1) räknas med
export const getable = (s: State, p: Person, k: string): number => ERSATT[k] ? ERSATT[k].reduce((n, q) => n + getable1(s, p, q), getable1(s, p, k)) : getable1(s, p, k);
// den som arbetar åt ett företag tar bara av det ägaren äger (tjanst.ts, steg 16.3.239), så att det som görs av det är ägarens
export const getable1 = (s: State, p: Person, k: string) => vatskaMaterial.ar(k) ? vatskaMaterial.har(s, k) : arbetarAt(p) !== undefined ? ownsId(s, arbetarAt(p)!, k) + iBordan(p, k) : (stjalSak(s, p, k) ? amountOf(s, k) - kyrkornas(s, k) : farTa(s, p, k)) + iBordan(p, k); // med det hen bär till arbetet (steg 11.1.74)
// det p kan få i hela förrådet (när arbetet väljs mitt i ett annat, där bara det inom räckhåll räknas) och där hen står: valet
// av arbetet, dess tid och arbetet framme frågar samma sak som hämtningen (steg 16.3.497)
export const getableHela = (s: State, p: Person, k: string) => iHelaForradet(() => getable(s, p, k));
export const getableHar = (s: State, p: Person, k: string) => iRackhall(p.x, p.y, () => getable(s, p, k));
// det av slaget k som p får arbeta med åt den som äger det (steg 16.3.570, Hamtas.atAgaren): allt utom kyrkornas, och det hen bär
// till arbetet. Det är hjälp och inte att ta: saken och det den blir är fortfarande ägarens. I arbetet åt ett företag bara det ägaren
// äger (steg 16.3.239). farHjalpaUr = stackarna där p får arbeta med något
export const farHjalpaMed = (s: State, p: Person, k: string) => (arbetarAt(p) !== undefined ? ownsId(s, arbetarAt(p)!, k) : amountOf(s, k) - kyrkornas(s, k)) + iBordan(p, k);
export const farHjalpaUr = (s: State, p: Person) => arbetarAt(p) !== undefined ? farTaUr(s, p) : (a: Stack) => a.n - Object.entries(a.ag ?? {}).reduce((n, [o, m]) => +o < BYN ? n + m : n, 0) > 1e-9;
// det p har till hands till sitt arbete av slaget k (steg 11.1.74): det hen bär dit och det som ligger inom räckhåll, utom det
// som sparas (till elden)
export const tillHands = (s: State, p: Person, k: string) => iBordan(p, k) + Math.max(0, iRackhall(p.x, p.y, () => getable(s, p, k) - iBordan(p, k)) - eldReserv(s, k));
// det första material i receptet av som p inte kan få tag i (med det som sparas till elden, sparas i ekonomi.ts), annars undefined (steg 6.1.17)
// receptet till ett projekt när p kunde göra det om materialet eller redskapet fanns (steg 6.2.19): materialet, redskapet
// som behövs och hur mycket av varje som sparas (annars eldReserv() i forradsmal.ts)
// torr = materialet som ska vara torrt (veden till kolmilan, steg 16.3.559): det blöta räknas inte
export interface Recept { av: Record<string, number>; verktyg?: string; spar?: (m: string) => number; torr?: string }
export const saknatAv = (s: State, p: Person, av: Record<string, number>, extra = (_m: string) => eldReserv(s, _m), torr?: string) => Object.entries(av).find(([m, n]) => getable(s, p, m) < n + (iBordan(p, m) >= n ? 0 : extra(m)) - 1e-9 || torr === m && !harTorrt(s, p, m, n) && !torrtVantar(s, p, m, n))?.[0];
// har byn, eller p i det hen bär, n av slaget k som är torrt? Samma fråga när arbetet börjar (harIn i brann.ts) och när projektet
// säger vad det saknar (steg 16.3.559). Det hen bär ligger inte i någon hög och blir inte blött
export const harTorrt = (s: State, p: Person, k: string, n: number) => torrVed(s, k) + iBordan(p, k) >= n;
// arbetet att skaffa det torra som fattas (varde.ts) är inte mödan värt när det blöta byn har hinner torka på kortare tid, eller när det
// nya hinner bli blött i regnet innan allt är hämtat (blotved.ts): då väntar projektet
const torrtVantar = (s: State, p: Person, k: string, n: number) => { const f = n - torrVed(s, k) - iBordan(p, k), arbete = f * grundvarde(k) / ARBETE; return torrtOm(s, k, f) <= arbete || blottOm(s, k) < arbete; };
// materialet till ett redskap efter receptet (saker.ts: skaffa.av), till ens eget arbete: hur mycket av varje som togs
export function takeRecipe(s: State, p: Person, k: string) {
  const av: Record<string, number> = {};
  for (const [m, n] of Object.entries(SAKER[k]?.skaffa?.av ?? {})) av[m] = sumOf(takeMaterial(s, p, m, n));
  return av;
}
// p tar n av slaget k till ett arbete; common = till byns eld eller hus (byns först). Ger vems det var. kom = var det
// kom ifrån, nycklar som `kom` i bygg.ts skriver dem (eget, byn, familj, gava, stold)
// Finns det som kan användas i stället (ERSATT i saker.ts, steg 13.6.1) tas saken själv först (den färska röllekan, som ruttnar)
// och sedan det andra
export function takeMaterial(s: State, p: Person, k: string, n: number, common = false, kom?: Record<string, number>, ut?: Uttag): Del {
  const alt = ERSATT[k];
  if (!alt || ut?.exakt) return takeMaterial1(s, p, k, n, common, kom, ut);
  const ag: Del = {}, alla = [k, ...alt];
  // det hen får ta (det hen bär, det egna, familjens, byns) av alla slagen går före det som är andras
  for (const q of [...alla.map(k => ({ k, fri: true })), ...alla.map(k => ({ k, fri: false }))]) { if (n <= 1e-12) break; const m = Math.min(n, q.fri ? farTa(s, p, q.k) + iBordan(p, q.k) : getable1(s, p, q.k)); if (m <= 1e-12) continue; const d = takeMaterial1(s, p, q.k, m, common, kom, ut); addDel(ag, d); n -= Math.min(m, sumOf(d)); }
  // det som ändå fattas tas som slaget k: där finns också det som tas ur en grav (steg 13.1.4)
  if (n > 1e-12) addDel(ag, takeMaterial1(s, p, k, n, common, kom, ut));
  return ag;
}
function takeMaterial1(s: State, p: Person, k: string, n: number, common = false, kom?: Record<string, number>, ut?: Uttag): Del { // ut: hur mycket av veden som var blöt (steg 12.1.241)
  const ag: Del = {};
  if (n <= 1e-12) return ag;
  const not = (hur: string, d: Del) => { if (kom) for (const o in d) if (d[o] > 1e-9) { const h = +o === BYN ? 'byn' : +o === p.id ? 'eget' : hur; const key = `${h}:${h === 'byn' ? BYN : o}:${k}`; kom[key] = (kom[key] ?? 0) + d[o]; } };
  if (vatskaMaterial.ar(k)) { const d = vatskaMaterial.ta(s, k, n); if (d > 0) { ag[BYN] = d; not('byn', ag); } return ag; } // ur behållaren (steg 13.5.2)
  // det hen hämtat och bär till arbetet först (steg 11.1.74): det har redan tagits, som eget, byns, gåva eller stöld
  const bar = urBordan(s, p, k, n, common, ut);
  addDel(ag, bar); not('familj', bar); n -= sumOf(bar);
  if (n <= 1e-12) return ag;
  const at = arbetarAt(p);
  if (at !== undefined) { const d = use(s, p, k, Math.min(n, ownsId(s, at, k)), common, at, ut); addDel(ag, d); not('agare', d); return ag; } // arbetet åt ett företag: ägarens (steg 16.3.239)
  // ett byte före byns förråd, när det är till ens eget arbete
  const eget = ownsAmount(s, p, k) + familjens(s, p, k);
  if (!common && eget < n - 1e-9) tradeMaterial(s, p, k, n - eget);
  const egen = Math.min(n, farTa(s, p, k)); // sitt eget, familjens och byns
  const forst = use(s, p, k, egen, common, undefined, ut);
  addDel(ag, forst); not('familj', forst);
  if ((ag[p.id] ?? 0) > 1e-9) noticeTheft(s, p, k);
  let rest = n - sumOf(forst); // det som togs: i hela saker (Uttag.hela) kan det vara mindre än det hen fick ta
  // be den i närheten som har och helst ger (familjen kan man väcka)
  // (det man ber om räknas som minst en hel sak: ett arbete tar materialet lite i taget, och viljan att ge ska inte bero på
  // hur stor bit som tas i ett slag, steg 10.2.15)
  const bed = Math.max(1, rest);
  if (rest > 1e-9) {
    const ask = living(s).filter(g => g !== p && materialOver(s, g, k) > 1e-9 && narvarande(g, p)) // det g har över (bruket, steg 13.9.9)
      .sort((a, b) => willing(s, b, p, ownsAmount(s, b, k) / bed) - willing(s, a, p, ownsAmount(s, a, k) / bed) || a.id - b.id);
    for (const g of ask) {
      if (rest <= 1e-9) break;
      if (rnd(s, 'dela', g) >= willing(s, g, p, ownsAmount(s, g, k) / bed)) continue;
      const v = ownMove(s, k, Math.min(rest, materialOver(s, g, k)), g.id, p.id);
      const d = use(s, p, k, v, common, undefined, ut); addDel(ag, d); rest -= v;
      if (kom) { const key = `gava:${g.id}:${k}`; kom[key] = (kom[key] ?? 0) + v; }
      const r = getRel(s, p, g); r.op = clamp(r.op + 1, -100, 100); minnsGava(s, g, p); // en gåva som de andra (steg 3.9.6)
      count(s, 'gava_material', v);
    }
  }
  // sist en stöld (steg 16.3.543): av ett offer i taget, valt som för maten, och det som ändå fattas ur en grav (steg 13.1.4: hela
  // saker, som läggs i förrådet som hens)
  if (rest > 1e-9 && stjalSak(s, p, k)) {
    const b = behovMed(k), kvar: Offer[] = agarna(s, k).filter(o => o.id > BYN && o.id !== p.id && o.n > 1e-9).map(o => medPerson(s, o)); // inte ur budgetens delar: av det delen fått tar bara delens arbeten
    for (let o = valjOffer(s, p, kvar); o && rest > 1e-9; o = valjOffer(s, p, kvar)) {
      kvar.splice(kvar.indexOf(o), 1);
      const d = use(s, p, k, Math.min(rest, o.n), common, o.id, ut), v = sumOf(d);
      if (o.q) stole(s, p, o.q, b?.id ?? k, v * (b ? perOf(b, k) : 1)); // maten och bränslet minns den bestulne som mat och ved, så att hen märker det när hen äter eller eldar
      addDel(ag, d); not('stold', d); rest -= v;
    }
    const ur = rest > 1e-9 ? gravGods.ta(s, p, k, Math.ceil(rest - 1e-9)) : 0;
    if (ur > 0) { put(s, k, ur, { [p.id]: ur }); const d = use(s, p, k, Math.min(rest, ownsAmount(s, p, k)), common, undefined, ut); addDel(ag, d); not('stold', d); }
  }
  return ag;
}

// det p får ta utan att be om det (farTa i lager.ts), högst n: till ett arbete där saken förblir ägarens (Hamtas.fri i hamtning.ts,
// steg 16.3.497). Ingen ber om det, byter till sig det eller tar det av andra: den vars det är gör arbetet själv
export function takeFri(s: State, p: Person, k: string, n: number, common = false, ut?: Uttag): Del {
  const ag = use(s, p, k, Math.min(n, farTa(s, p, k)), common, arbetarAt(p), ut); // i arbetet åt ett företag ägarens (steg 16.3.239)
  if ((ag[p.id] ?? 0) > 1e-9) noticeTheft(s, p, k);
  return ag;
}

// p byter till sig n av slaget k (material till ett eget arbete) av dem i närheten
function tradeMaterial(s: State, p: Person, k: string, n: number) {
  let rest = n;
  for (const g of kretsen(s, p, g => materialOver(s, g, k) > 1e-9, g => willing(s, g, p, ownsAmount(s, g, k) / rest), true)) {
    // rest räknas i styck av k: mät det som kom (byte ger behovets enheter, för grenar 0,4 per gren)
    const fore = ownsAmount(s, p, k);
    byte(s, p, g, [{ k, n: Math.min(rest, materialOver(s, g, k)) }], { behov: DELA.saknar, minst: 1e-6, fara: 0, typ: 'material', utom: [k] });
    rest -= ownsAmount(s, p, k) - fore;
    if (rest <= 1e-9) break;
  }
}

// ---------- redskap ----------
// Redskapen är ting (agande.ts) och går samma steg: sitt eget, byns, låna av någon som inte arbetar med sitt, och få
// eller byta till sig ett i samtal. Att låna är gåvan av något som kommer tillbaka: släkt och partner lånar alltid ut, och
// den unga byn lånar ut till alla den inte är osams med. Stjäl gör man inte: att sakna ett redskap dödar ingen.
// hur gärna giver ger till mottagaren, 0–1 (samma för mat, ved, material och redskap). Empati och relationen avgör
// mest. Den som har mycket över ger lättare (overflod = vad hen har delat med vad hen själv behöver: 1 ger 0,7 gånger,
// 2 ger 1 och 3 eller mer 1,3 gånger), seden Sammanhållning gör alla givmildare och Självförsörjning snålare, och ju
// rikare byn är desto mindre ger man (delning.ts). Till sina barn och sin partner ger man lika gärna i en rik by
// nod: den som ber om mat eller ved av nöd (behovsstegen); då ger också en främling, med golvet DELA.geFrammande (steg 10.5.11)
export function willing(s: State, g: Person, m: Person, overflod = 1, nod = false) {
  const over = clamp(DELA.overflodBas + DELA.overflodSteg * overflod, DELA.overflodMin, DELA.overflodMax), sed = 1 + DELA.gemenskapGe * s.seder.v.gemenskap;
  if (forsorjer(s, g, m)) return clamp(DELA.geBarn * Math.max(1, over) * sed, 0, 1); // till sitt barn ger man också det sista, så länge man försörjer det
  const r = getRel(s, g, m);
  if (r.op < REL.osams || g.arke === m.id) return 0; // sin ärkefiende ger man aldrig något (steg 3.1.1)
  const nara = g.partner === m.id, tro = isParent(g, m) ? 1 : dampning(s, g, m.id, 'ge'); // till den man tror är en tjuv ger man ogärna, utom till sitt eget barn (steg 10.8.4)
  return viljaAv({ op: r.op, bas: nara ? DELA.gePartner : isKin(g, m) || arBast(g, m) ? DELA.geFamilj : undefined, emp: stat(g, 'empati', s.now), overflod, sed: s.seder.v.gemenskap, andel: nara ? 1 : s.delning?.andel ?? 1, nod, tro: tro * (arRivaler(g, m) ? RELT.rivalGe : 1) }); // rivaler ger varandra mindre
}
// samma vilja ur talen: relationen (op, eller bas för den som står nära), empatin (1–20), överflödet, seden Sammanhållning, byns delning
// och tilltron. En by i världen svarar en främling med dem, ur sin rad (radVilja i frammemat.ts, steg 16.3.558)
export function viljaAv(v: { op: number; bas?: number; emp: number; overflod: number; sed: number; andel: number; nod?: boolean; tro?: number }) {
  if (v.op < REL.osams) return 0;
  const base = v.bas ?? Math.max(clamp(v.op / DELA.geVanOp, 0, DELA.geVanMax), v.nod && v.op >= 0 ? DELA.geFrammande : 0);
  const over = clamp(DELA.overflodBas + DELA.overflodSteg * v.overflod, DELA.overflodMin, DELA.overflodMax), sed = 1 + DELA.gemenskapGe * v.sed;
  return clamp(base * (DELA.geEmpati + v.emp / 20) * over * sed * (DELA.rikGe + (1 - DELA.rikGe) * v.andel) * (v.tro ?? 1), 0, 1);
}
// Byten och gåvor i samtal: den som saknar ett redskap hen behöver i sitt arbete tar upp det. Den andra har ett redskap
// över (har två av slaget, eller arbetar inte med det). Har den som frågar något över som är värt nog blir det ett byte
// (byten nedan), annars kanske en gåva. Viljan är willing. Gåvan gör dem närmare.
// hur många redskap av slaget k p äger
function ownedKind(s: State, p: Person, k: string) {
  let n = 0;
  for (const t of tingOf(s)) if (t.agare === p.id && t.k === k) n++;
  return n;
}
// tot = habitTotal(p), som räknas en gång när samma person frågas om flera slag
// p saknar redskapet: hen arbetar med det och äger inget, eller byn har inget av slaget och det behövs i ett arbete som inte
// går utan det (yxan för att fälla träd, steg 4.5.4.16), så att man vill köpa det av handlaren
const needsTool = (s: State, p: Person, k: string, tot = habitTotal(p)) => ownedKind(s, p, k) === 0 && (habitShare(p, actsOf(k), tot) > 0.1 || kravs(k) && !tingOf(s).some(t => t.k === k && tingNas(s, t)));
const KRAVS: Record<string, boolean> = {}; // ur registret, en gång per slag
const kravs = (k: string) => KRAVS[k] ??= actsOf(k).some(a => ACTS[a].redskap?.[k]?.kravs);
const ensam = (s: State, k: string) => kravs(k) && tingOf(s).filter(t => t.k === k && tingNas(s, t)).length <= 1;
// ett redskap p har över: hen har fler av slaget, eller arbetar knappt med det och det är inte byns enda av ett slag som ett
// arbete inte går utan (steg 4.5.4.16). Inte det hen arbetar med just nu eller har på sig.
// Det i bäst skick, och av dem det första bland tingen
// en sak som går att lämna ifrån sig är färdig, tom och inte i någons hand (steg 16.3.418): en obränd kruka, ett halvt arbete,
// en kruka med något i och det någon bär är upptagna, och det som ligger i en översvämning kommer ingen åt (tingNas i lager.ts). Alla vägar bort från ägaren (redskapen, det övriga och byns egna) frågar den
const garAttGe = (s: State, t: Ting) => tingNas(s, t) && t.hos === undefined && t.bar === undefined && t.ler === undefined && t.inne === undefined && t.kok === undefined && t.halv === undefined && t.helig === undefined && t.lass === undefined;
function spare(s: State, p: Person, k: string, tot = habitTotal(p)) {
  if ((habitShare(p, actsOf(k), tot) >= 0.03 || ensam(s, k)) && ownedKind(s, p, k) < 2) return;
  if (VATTENKARL.includes(k) && bynsKarl(s) <= karlBehov(s)) return; // byn behöver kärlen till djurens vatten (steg 15.1.198)
  let best: Ting | undefined;
  for (const t of tingOf(s)) if (t.agare === p.id && t.k === k && garAttGe(s, t) && (!best || t.c > best.c)) best = t;
  return best;
}
function give(t: Ting, g: Person, m: Person) {
  t.agare = m.id;
  if (t.hos === g.id) t.hos = undefined;
  t.krok = undefined; // ett redskap som hängde i bältet (steg 7.1.1) läggs i förrådet
}
// a talar med b. Saknar någon av dem ett redskap som den andra har över? Returnerar vad som hände (samma väg som allt annat, brukByte)
// m köper n av k hos g, till det hen vill ha kvar
export function bytaHos(s: State, m: Person, g: Person, k: string, n: number) {
  const b = brukAv(k).behov?.(), v = b ? Math.min(n, Math.floor(overEget(s, g, b) / perOf(b, k) + 1e-9), helt(ownsAmount(s, g, k))) : 0;
  return v < 1 ? 0 : byte(s, m, g, [{ k, n: v }], { minst: 1, fara: 0, typ: 'kop', utom: b!.slag });
}
// alla raderna, som i samtalet
export const bytenMellan = (s: State, a: Person, b: Person) => brukByte(s, a, b, BRUK, true);
export const askForTool = (s: State, a: Person, b: Person) => brukByte(s, a, b, [BRUK_REDSKAP], true);

// ---------- bruket (steg 13.9.9, Arbetsdelningen: Alla saker byts efter samma regler) ----------
// Alla saker byts efter samma regler: hur mycket en person saknar, vill behålla och har över av en sak räknas på ett ställe,
// ur sakens bruk. Varje bruk är en rad i registret BRUK, och en sak hör till den första raden som tar den (ar). Samtalens byten
// och gåvor (brukByte), handlaren och byns köp (behovAv och payable i personPart) och skulden använder samma rader. Det en
// person saknar räknas en gång i timmen (brukTimme, raden bruket i TAKTER); samtalen slår bara upp det och prövar det igen
export interface BrukRad {
  id: string; namn: string;
  ar: (k: string) => boolean; // sakerna raden gäller
  behov?: () => Behov; // mat och ved: mängden räknas i behovets enheter över alla dess slag, och nyckeln är behovets id
  ting?: true; // sakerna är ting som byts ett i taget (redskapen och plaggen)
  saknar: (s: State, p: Person, k: string) => number; // så många av k som p saknar (0: inget)
  behall: (s: State, p: Person, k: string) => number; // så många av k som p vill ha kvar innan hen ger eller byter bort något
  over?: (s: State, g: Person, k: string) => Ting | undefined; // tinget g har över (ting)
  haller?: (s: State, g: Person, k: string) => readonly Ting[]; // tingen g behåller för det här bruket (pyntet i rummet, skrifterna någon har nytta av), som inte går bort för ett annat bruk
  djur?: (s: State, g: Person, k: string) => number | undefined; // djuret g har över av den levande varan k (id i tamdjuren, steg 15.1.164)
  byn?: (s: State, k: string) => Vara | undefined; // det byn har över av k och säljer till en bybo som saknar det (bynBruk)
  varde?: (s: State, p: Person, k: string) => number; // hur mycket p behöver en till av k, gånger grundvärdet (behovAv), när raden säger det själv
  kandidater: (s: State, p: Person) => Iterable<string>; // det p kan sakna, för timmens räkning
}
const behovRad = (b: () => Behov): BrukRad => ({
  get id() { return b().id; }, get namn() { return b().namn; }, behov: b,
  ar: k => b().slag.includes(k) || k === b().id,
  saknar: (s, p) => lacksFor(s, p, b()) ? b().mangd(p, s.now) : 0,
  behall: (s, p) => behalls(s, p, b()),
  kandidater: () => [b().id],
});
// redskapen efter arbetet (needsTool och spare)
export const BRUK_REDSKAP: BrukRad = {
  id: 'redskap', namn: 'redskap', ar: k => isTool(k), ting: true,
  saknar: (s, p, k) => needsTool(s, p, k) ? 1 : 0,
  behall: (s, p, k) => { const n = ownedKind(s, p, k); return spare(s, p, k) ? n - 1 : n; },
  over: (s, g, k) => spare(s, g, k),
  // byns redskap i gruppen utöver REDSKAPMAL, utan dem som saknar ett (de är skälet till att det säljs till dem och inte till handlaren)
  byn: (s, k) => { const g = gruppOf(k); if (iGruppen(s, g).length - (REDSKAPMAL[g]?.(s) ?? 0) < 1) return; const t = [...byFria(s, g)].sort((a, b) => +(b.k === k) - +(a.k === k))[0]; return t && { k: t.k, n: 1, t }; },
  kandidater: (s, p) => {
    const tot = habitTotal(p), ager = new Set<string>();
    for (const t of tingOf(s)) if (t.agare === p.id) ager.add(t.k);
    return REDSKAP_SLAG.filter(k => !ager.has(k) && (habitShare(p, actsOf(k), tot) > 0.1 || kravs(k) && !tingOf(s).some(t => t.k === k && tingNas(s, t)))); // needsTool, med det ägda räknat en gång
  },
};
// plaggen efter det man bär: p saknar ett plagg som passar hen och som hen skulle ta på sig (plaggPoang) när hen inte äger
// något på samma platser; g har över ett plagg hen inte har på sig, när hen äger ett annat på samma platser eller det inte passar hen
// plaggen och projekten läses efter den här filen: krokarna sätts i val.ts
// de levande djuren (boskap.ts, steg 15.1.143): varan, hur många byn har av den (djuren inräknade) och hur många den vill ha;
// alla levande varor, hur många djur av varans art p äger (och varan hen äger) och det djuret ger (steg 15.1.164)
// över: djuret ägaren (en bybo eller BYN) har över av varan, och flytt: djuret får en ny ägare (BYN: byn)
export const levKrok: { ar: (k: string) => boolean; antal: (s: State, k: string) => number; mal: (s: State, k: string) => { behover: number; buf: number }; alla: () => readonly string[]; eget: (s: State, p: Person, k: string) => number; ger: (k: string) => readonly string[]; over: (s: State, ag: number, k: string) => number | undefined; flytt: (s: State, id: number, till: number) => void } =
  { ar: () => false, antal: () => 0, mal: () => ({ behover: 0, buf: 0 }), alla: () => [], eget: () => 0, ger: () => [], over: () => undefined, flytt: () => {} };
const arLevande = (k: string) => levKrok.ar(k), levAntal = (s: State, k: string) => levKrok.antal(s, k), levMal = (s: State, k: string) => levKrok.mal(s, k);
export const brukKrok = {
  kladFor: (_s: State, _p: Person, _k: string) => true, kladPlatser: (_k: string): string[] => [], plaggVill: (_s: State, _p: Person, _k: string) => false,
  recept: (_s: State, _p: Person): Record<string, number>[] => [],
  ravara: (_k: string) => false, // saken går åt i något recept (RECEPT och TILLVERKA, val.ts)
};
const kladFor = (s: State, p: Person, k: string) => brukKrok.kladFor(s, p, k), kladPlatser = (k: string) => brukKrok.kladPlatser(k);
const agerPa = (s: State, p: Person, k: string, utom?: Ting) => tingOf(s).some(t => t !== utom && t.agare === p.id && SAKER[t.k]?.klad && kladPlatser(t.k).some(q => kladPlatser(k).includes(q)));
export const BRUK_PLAGG: BrukRad = {
  id: 'plagg', namn: 'plagg', ar: k => !!SAKER[k]?.klad, ting: true,
  saknar: (s, p, k) => kladFor(s, p, k) && !agerPa(s, p, k) && brukKrok.plaggVill(s, p, k) ? 1 : 0,
  behall: (s, p, k) => tingOf(s).filter(t => t.agare === p.id && t.k === k).length - (BRUK_PLAGG.over!(s, p, k) ? 1 : 0),
  over: (s, g, k) => tingOf(s).find(t => t.agare === g.id && t.k === k && t.bar !== g.id && t.hos === undefined && t.halv === undefined && t.helig === undefined && t.lass === undefined && tingNas(s, t) && (!kladFor(s, g, k) || agerPa(s, g, k, t))),
  kandidater: s => { const k = new Set<string>(); for (const t of tingOf(s)) if (SAKER[t.k]?.klad && t.agare !== undefined && t.agare !== BYN) k.add(t.k); return k; }, // plagg som någon i byn äger
};
// djuren ägs som sakerna (steg 15.1.164, Ägande: Djuren ägs som sakerna): ett levande djur är värt det det ger. En vuxen som inte
// äger något djur av arten och saknar något det ger (ullen till sitt arbete) saknar djuret, och köper det som allt annat (av
// handlaren eller djurhandeln). Det varan hen äger behåller hen: den blir hens djur (boskap.ts). Djuret en bybo har över (levKrok.over)
// byts och ges i samtalen som ett redskap (djurFran), och det byn har över säljer den som handlar för byn (bynDjur)
export const BRUK_DJUR: BrukRad = {
  id: 'djur', namn: 'djur', ar: k => arLevande(k), djur: (s, g, k) => levKrok.over(s, g.id, k),
  byn: (s, k) => { const id = levKrok.over(s, BYN, k); return id === undefined ? undefined : { k, n: 1, djur: id }; },
  saknar: (s, p, k) => ageOf(p, s.now) >= ALDER.vuxen && levKrok.eget(s, p, k) < 1 && levKrok.ger(k).some(q => brukAv(q).saknar(s, p, q) > 0) ? 1 : 0,
  behall: (s, p, k) => ownsAmount(s, p, k),
  kandidater: () => levKrok.alla(),
};
// materialet efter det ens arbete saknar: recepten i projekten vars arbete p gör (habitShare över DELA.yrke). Materialet är
// förrådsmålens material och allt annat som går åt i ett recept (skinnet, linet, järnet; vakten för skickligheten, steg 13.9.10)
const egnaRecept = (s: State, p: Person) => brukKrok.recept(s, p);
export const BRUK_MATERIAL: BrukRad = {
  id: 'material', namn: 'material', ar: k => arMaterial(k) || brukKrok.ravara(k),
  saknar: (s, p, k) => { let n = 0; for (const av of egnaRecept(s, p)) if (av[k]) n = Math.max(n, Math.ceil(av[k] - mayTake(s, p, k) - familjens(s, p, k) - 1e-9)); return n; }, // det hen får ta, utan att stjäla
  behall: (s, p, k) => { let n = 0; for (const av of egnaRecept(s, p)) n = Math.max(n, av[k] ?? 0); return n; },
  kandidater: (s, p) => { const k = new Set<string>(); for (const av of egnaRecept(s, p)) for (const m in av) if ((arMaterial(m) || brukAv(m).id === BRUK_MATERIAL.id) && mayTake(s, p, m) + familjens(s, p, m) < av[m] - 1e-9) k.add(m); return k; },
};
// utsädet (steg 15.1.210): fröna till fälten. Var och en behåller det familjens fält behöver (utsadeBehall i odling.ts), så att
// ingen betalar med utsädet. Ingen saknar det i ett byte; det som fattas plockas (froBrist). Fröna som är mat (löken, kornet)
// tas av matens rad före den här
export const BRUK_UTSADE: BrukRad = {
  id: 'utsade', namn: 'utsäde', ar: k => utsadeKrok.ar(k), saknar: () => 0,
  behall: (s, p, k) => utsadeKrok.behall(s, p, k), kandidater: () => [],
};
// det övriga efter vad det används till (steg 16.3.96, Arbetsdelningen: Alla saker byts efter samma regler): pyntet, leksakerna,
// instrumenten och behållarna, ur behoven och sederna som redan finns. Systemen som äger bruket läses efter den här filen, så
// krokarna sätts i val.ts: pyntet (villPynt och pyntOf i stationer.ts, KRUKOR i kruka.ts), framträdandena (INSTRUMENT och
// FRAMTRADANDEN i framtradande.ts) och vätskorna (VATSKOR i vatskor.ts och raderna i TILLVERKA som gör en vätska)
export const ovrigtKrok = {
  pynt: (_k: string) => false, // saken är pynt
  pyntHar: (_s: State, _p: Person): Ting | undefined => undefined, // pyntet p har i rummet eller ska ställa där: det hen behåller
  pyntVill: (_s: State, _p: Person) => false, // p vill ha pynt och har inget (vuxen, sover inne, alla tycker om pynt: steg 16.3.1)
  instrument: (_k: string) => false, // saken är ett instrument
  spelar: (_s: State, _p: Person, _k: string) => false, // p uppträder i sitt arbete med en form som kan spelas på k
  behallare: (_k: string) => false, // saken rymmer en vätska
  vatskorAv: (_s: State, _p: Person): readonly string[] => [], // vätskorna p gör i sitt arbete
  rymmer: (_v: string, _k: string) => false, // behållaren k rymmer vätskan v
  ledig: (_s: State, _v: string, _p: Person) => true, // byn har en ledig behållare för vätskan v
  lasVarde: (_s: State, _p: Person, _t: Ting) => 0, // hur mycket p vill behålla skriften t, 0–1 (skrift.ts)
};
// ett ting av slaget k som g äger och kan lämna ifrån sig: färdigt, tomt, inte i någons hand och inte det g behåller (utom)
const ledigtTing = (s: State, g: Person, k: string, utom: readonly Ting[]) => tingOf(s).filter(t => t.agare === g.id && t.k === k && !utom.includes(t) && garAttGe(s, t)).sort((a, b) => b.c - a.c)[0];
const sakerSom = (ar: (k: string) => boolean) => { let l: string[] | undefined; return () => l ??= SAK_LIST.filter(ar); };
// pyntet (pynt.ts): den vuxna som sover inne och inte har något pynt saknar ett, och behåller det hen har
const pyntSaker = sakerSom(k => ovrigtKrok.pynt(k));
export const BRUK_PYNT: BrukRad = {
  id: 'pynt', namn: 'pynt', ar: k => ovrigtKrok.pynt(k), ting: true,
  saknar: (s, p) => ovrigtKrok.pyntVill(s, p) ? 1 : 0,
  behall: (s, p, k) => ovrigtKrok.pyntHar(s, p)?.k === k ? 1 : 0,
  haller: (s, p, k) => { const t = ovrigtKrok.pyntHar(s, p); return t?.k === k ? [t] : []; },
  kandidater: (s, p) => ovrigtKrok.pyntVill(s, p) ? pyntSaker() : [],
};
// leksakerna (humor.ts, steg 7.5.4): ett barn i en by med en leksak får färre utbrott. Föräldern till ett barn saknar en när byn
// inte har någon, och behåller en
const leksaker = sakerSom(k => !!SAKER[k]?.lek);
const harBarn = (s: State, p: Person) => living(s).some(c => isParent(p, c) && ageOf(c, s.now) < ALDER.vuxen);
export const BRUK_LEKSAK: BrukRad = {
  id: 'leksak', namn: 'leksaker', ar: k => !!SAKER[k]?.lek,
  saknar: (s, p, k) => harBarn(s, p) && amountOf(s, k) < 1 ? 1 : 0,
  behall: (s, p) => harBarn(s, p) ? 1 : 0,
  kandidater: s => leksaker().filter(k => amountOf(s, k) < 1),
};
// instrumenten (framtradande.ts, steg 4.3.2.2): den som uppträder i sitt arbete med en form som spelas saknar ett instrument när
// byn inte har något hen kan spela på, och behåller ett hen äger
const instrumenten = sakerSom(k => ovrigtKrok.instrument(k));
const spelarPaNagot = (s: State, p: Person) => instrumenten().some(q => ovrigtKrok.spelar(s, p, q) && nTools(s, q) >= 1);
export const BRUK_INSTRUMENT: BrukRad = {
  id: 'instrument', namn: 'instrument', ar: k => ovrigtKrok.instrument(k), ting: true,
  saknar: (s, p, k) => ovrigtKrok.spelar(s, p, k) && !spelarPaNagot(s, p) ? 1 : 0,
  behall: (s, p, k) => ovrigtKrok.spelar(s, p, k) ? 1 : 0,
  kandidater: (s, p) => instrumenten().filter(k => ovrigtKrok.spelar(s, p, k)),
};
// behållarna (vatskor.ts): den som gör en vätska i sitt arbete saknar en behållare som rymmer den när byn inte har någon ledig,
// och behåller en
const behallarna = sakerSom(k => ovrigtKrok.behallare(k));
export const BRUK_BEHALLARE: BrukRad = {
  id: 'behallare', namn: 'behållare', ar: k => ovrigtKrok.behallare(k), ting: true,
  saknar: (s, p, k) => ovrigtKrok.vatskorAv(s, p).some(v => ovrigtKrok.rymmer(v, k) && !ovrigtKrok.ledig(s, v, p)) ? 1 : 0,
  behall: (s, p, k) => ovrigtKrok.vatskorAv(s, p).some(v => ovrigtKrok.rymmer(v, k)) ? 1 : 0,
  kandidater: (s, p) => { const v = ovrigtKrok.vatskorAv(s, p).filter(q => !ovrigtKrok.ledig(s, q, p)); return v.length ? behallarna().filter(k => v.some(q => ovrigtKrok.rymmer(q, k))) : []; },
};
// skrifterna (steg 16.3.441, skrift.ts): den som äger ett blad eller en bok behåller den så länge hen själv, familjen eller, efter
// omtanken om byn, de andra har nytta av att läsa den (lasVarde minst SKRIFT.behall). Ingen saknar en skrift i ett byte: alla i
// byn läser den var den än ligger. Talet räknas med bruket varje timme (brukTimme); den skrift hen fått sedan dess räknas direkt
const lasNu = (s: State, p: Person, t: Ting) => (brukFarskt(s, p) ? p.bruk!.las?.[t.id] : undefined) ?? ovrigtKrok.lasVarde(s, p, t);
const skrifterAv = (s: State, p: Person) => tingOf(s).filter(t => t.agare === p.id && !!SAKER[t.k]?.skrift);
export const BRUK_SKRIFT: BrukRad = {
  id: 'skrift', namn: 'skrifter', ar: k => !!SAKER[k]?.skrift, ting: true, saknar: () => 0,
  behall: (s, p, k) => BRUK_SKRIFT.haller!(s, p, k).length,
  haller: (s, p, k) => skrifterAv(s, p).filter(t => t.k === k && lasNu(s, p, t) >= SKRIFT.behall),
  kandidater: () => [],
};
// pengarna (steg 16.3.120, Stegen mot pengar): det man saknar är skatteskulden, inget behålls och allt är över. Ingen söker
// pengar i samtalen (inga kandidater), men skulden gör dem mer värda för den som har den (skuldFaktor, steg 10.5.5)
export const BRUK_SILVER: BrukRad = {
  id: 'pengar', namn: 'pengar', ar: k => arPengar(k),
  saknar: (_s, p, k) => p.skatteskuld ? Math.ceil(p.skatteskuld / Math.max(1e-9, grundvarde(k)) - 1e-9) : 0,
  behall: () => 0,
  varde: (s, p) => DELA.over * skuldFaktor(s, p),
  kandidater: () => [],
};
// det som inte har något av bruken: ingen saknar det, och ingen behöver behålla det
export const BRUK_OVRIGT: BrukRad = { id: 'ovrigt', namn: 'saker', ar: () => true, saknar: () => 0, behall: () => 0, kandidater: () => [] };
export const BRUK: BrukRad[] = [behovRad(() => MAT), behovRad(() => VED), BRUK_UTSADE, BRUK_REDSKAP, BRUK_PLAGG, BRUK_DJUR, BRUK_MATERIAL, BRUK_PYNT, BRUK_LEKSAK, BRUK_INSTRUMENT, BRUK_BEHALLARE, BRUK_SKRIFT, BRUK_SILVER, BRUK_OVRIGT];
const brukMinne = new Map<string, BrukRad>();
// sakens bruk (steg 16.3.96): en sak kan ha flera bruk (lerkrukan är redskap, pynt och behållare), och det en person saknar och
// vill behålla av den är det största av det raderna säger. Raden för sättet att byta (mat och ved efter behovet, djuren, ting
// eller mängd) är den första som tar saken; mat, ved och djur har bara den raden
export const brukAv = (k: string) => { let r = brukMinne.get(k); if (!r) brukMinne.set(k, r = brukRad(k)); return r; };
function brukRad(k: string): BrukRad {
  const forst = BRUK.find(q => q.ar(k))!;
  if (forst.behov || forst.djur) return forst;
  const rader = BRUK.filter(q => q !== BRUK_OVRIGT && !q.behov && !q.djur && q.ar(k));
  if (rader.length < 2) return forst;
  const behall = (s: State, p: Person, q: string) => Math.max(...rader.map(r => r.behall(s, p, q)));
  return {
    id: forst.id, namn: forst.namn, ar: forst.ar, ting: rader.some(r => r.ting) || undefined, byn: forst.byn, kandidater: forst.kandidater,
    saknar: (s, p, q) => Math.max(...rader.map(r => r.saknar(s, p, q))),
    behall,
    haller: (s, p, q) => rader.flatMap(r => r.haller?.(s, p, q) ?? []),
    // g har ett över när inget bruk vill behålla alla: det första ett bruk har över, eller ett annat ledigt, aldrig det ett bruk behåller
    over: (s, g, q) => {
      const n = ownedKind(s, g, q);
      if (n < 1 || behall(s, g, q) > n - 1) return;
      const utom = rader.flatMap(r => r.haller?.(s, g, q) ?? []);
      for (const r of rader) { const t = r.over?.(s, g, q); if (t && !utom.includes(t)) return t; }
      return ledigtTing(s, g, q, utom);
    },
  };
}
// vakten för skickligheten (steg 13.9.10): varje sak har sin rad i BRUK, och det som går åt i ett recept är ett material, ett
// redskap, ett plagg, mat eller ved, aldrig det övriga som ingen saknar. Larmar i npm test och npm run balans (kor.ts)
export const utanBruk = (ravara = brukKrok.ravara) => Object.keys(SAKER).filter(k => !brukAv(k) || ravara(k) && brukAv(k) === BRUK_OVRIGT).map(k => `${k}: går åt i ett recept men har ingen rad i BRUK`);
// det p saknar räknas och sparas (p.bruk) bara av klockan (steg 16.3.492): en gång i timmen (brukTimme, raden bruket i TAKTER). Den som
// frågar om någon som klockan inte räknat än (en nyinflyttad, en gäst) får svaret för läget nu utan att det sparas, som bristNu (projekt.ts)
export function brukTimme(s: State) { for (const p of living(s)) if (!p.gast) brukSpara(s, p); }
function brukRakna(s: State, p: Person) {
  const ut: [number, string][] = [];
  BRUK.forEach((r, i) => { for (const k of r.kandidater(s, p)) if (r.saknar(s, p, k) > 0) ut.push([i, k]); });
  return ut;
}
function brukSpara(s: State, p: Person) {
  const ut = brukRakna(s, p), skr = skrifterAv(s, p);
  p.bruk = { t: Math.floor(s.now / HOUR), k: ut, ...(skr.length ? { las: Object.fromEntries(skr.map(t => [t.id, ovrigtKrok.lasVarde(s, p, t)])) } : {}) };
}
export const saknarNu = (s: State, p: Person) => saknarLista(s, p).map(e => e[1]);
const brukFarskt = (s: State, p: Person) => !!p.bruk && p.bruk.t >= Math.floor(s.now / HOUR) - 1;
const saknarLista = (s: State, p: Person) => brukFarskt(s, p) ? p.bruk!.k : brukRakna(s, p);
// a och b talar. Saknar någon av dem något (raderna i rader) som den andra har över? Då byter de, eller så ger den andra det.
// Raderna prövas i registrets ordning, och för var och en den ena och sedan den andra. nu = det saknade räknas nu (askForTool)
function brukByte(s: State, a: Person, b: Person, rader: readonly BrukRad[], nu = false): 'gåva' | 'byte' | undefined {
  for (const r of rader) {
    const ri = BRUK.indexOf(r);
    for (const [m, g] of [[a, b], [b, a]]) {
      if (!ansvarar(s, g)) continue; // ett barn ger och säljer inget (steg 15.1.40)
      const kopa = ansvarar(s, m);
      const keys = nu ? [...r.kandidater(s, m)] : saknarLista(s, m).filter(e => e[0] === ri).map(e => e[1]);
      for (const k of keys) {
        if (r.saknar(s, m, k) <= 0) continue; // det kan ha ändrats sedan timmen började
        const res = r.behov ? ((kopa && !osams(s, g, m) && tradeFor(s, m, g, r.behov())) ? 'byte' : gift(s, m, g, r.behov()) ? 'gåva' : undefined)
          : r.djur ? djurFran(s, m, g, r, k, kopa) : r.ting ? tingFran(s, m, g, r, k, kopa) : mangdFran(s, m, g, r, k, kopa);
        if (res) return res;
      }
    }
  }
}
// m byter till sig eller får tinget av slaget k som g har över
function tingFran(s: State, m: Person, g: Person, r: BrukRad, k: string, kopa: boolean): 'gåva' | 'byte' | undefined {
  const t = brukAv(k).over?.(s, g, k); // det sakens alla bruk har över (steg 16.3.96), inte bara radens
  if (!t) return;
  if (kopa && !osams(s, g, m) && byte(s, m, g, [{ k, n: 1, t }], { behov: DELA.saknar, minst: 1, fara: 0, typ: r.id, utom: [k] })) return 'byte';
  if (rnd(s, 'dela', g) >= willing(s, g, m, ownedKind(s, g, k))) return;
  give(t, g, m);
  const namn = `${SAKER[k]?.ett ? 'ett' : 'en'} ${(SAKER[k]?.namn ?? k).toLowerCase()}`, rel = getRel(s, m, g); // rätt genus (ett träspjut)
  rel.op = clamp(rel.op + 4, -100, 100);
  tanke(m, 'fickGava', s.now, { sak: namn, namn: g.name });
  tanke(g, 'gavGava', s.now, { sak: namn, namn: m.name }); minnsGava(s, g, m);
  count(s, 'gavor');
  gavaKlar(s, personPart(s, g), personPart(s, m), [{ k, n: 1, t }], false);
  handelse(s, g, 'gava', m, namn);
  return 'gåva';
}
// m byter till sig eller får djuret g har över av den levande varan k (steg 15.1.164): som ett redskap, ett i taget
function djurFran(s: State, m: Person, g: Person, r: BrukRad, k: string, kopa: boolean): 'gåva' | 'byte' | undefined {
  const id = r.djur!(s, g, k);
  if (id === undefined) return;
  if (kopa && !osams(s, g, m) && byte(s, m, g, [{ k, n: 1, djur: id }], { behov: DELA.saknar, minst: 1, fara: 0, typ: r.id, utom: [k] })) { count(s, 'djurByte'); return 'byte'; }
  if (rnd(s, 'dela', g) >= willing(s, g, m, levKrok.eget(s, g, k))) return;
  levKrok.flytt(s, id, m.id);
  const namn = `${SAKER[k]?.ett ? 'ett' : 'en'} ${(SAKER[k]?.namn ?? k).toLowerCase()}`, rel = getRel(s, m, g);
  rel.op = clamp(rel.op + 4, -100, 100);
  tanke(m, 'fickGava', s.now, { sak: namn, namn: g.name });
  tanke(g, 'gavGava', s.now, { sak: namn, namn: m.name }); minnsGava(s, g, m);
  count(s, 'gavor'); count(s, 'djurGava');
  gavaKlar(s, personPart(s, g), personPart(s, m), [{ k, n: 1, djur: id }], false);
  handelse(s, g, 'gava', m, namn);
  return 'gåva';
}
// den som handlar för byn säljer ett djur eller ett redskap byn har över (raden byn i BRUK) till den som saknar ett (steg 15.1.164),
// i samtalen som bynByte: byn värderar det som blir kvar (bynKvar), och båda ska tjäna på bytet. Så går byns kniv till bybon som
// saknar en, i stället för till handlaren (granskaren efter 16.3)
function bynBruk(s: State, a: Person, b: Person) {
  const f = forByn(s);
  if (!f || (a !== f && b !== f)) return false;
  const m = a === f ? b : a;
  if (m.gast || osams(s, f, m) || !ansvarar(s, m)) return false;
  for (const [i, k] of saknarLista(s, m)) {
    const r = BRUK[i];
    if (!r.byn || r.saknar(s, m, k) <= 0) continue;
    const w = r.byn(s, k);
    if (!w) continue;
    if (bytaMed(s, personPart(s, m), bynPart(s, f.x, f.y, f), [w], { behov: DELA.saknar, minst: 1, fara: 0, typ: 'byn', utom: [w.k] }) > 0) { count(s, `${r.id}AvByn`); return true; }
  }
  return false;
}
// det g har över av materialet k: det g äger utöver det hens eget arbete behöver
export const materialOver = (s: State, g: Person, k: string) => Math.max(0, ownsAmount(s, g, k) - brukAv(k).behall(s, g, k));
// m byter till sig eller får så mycket av materialet k som m saknar och g har över, i hela saker
function mangdFran(s: State, m: Person, g: Person, r: BrukRad, k: string, kopa: boolean): 'gåva' | 'byte' | undefined {
  const n = Math.min(r.saknar(s, m, k), helt(materialOver(s, g, k)));
  if (n < 1) return;
  if (kopa && !osams(s, g, m) && byte(s, m, g, [{ k, n }], { behov: DELA.saknar, minst: 1, fara: 0, typ: r.id, utom: [k] })) return 'byte';
  if (rnd(s, 'dela', g) >= willing(s, g, m, ownsAmount(s, g, k) / n)) return;
  const v = ownMove(s, k, n, g.id, m.id);
  const rel = getRel(s, m, g); rel.op = clamp(rel.op + 1, -100, 100); minnsGava(s, g, m);
  gavaKlar(s, personPart(s, g), personPart(s, m), [{ k, n: v }], false);
  count(s, 'gava_material', v);
  return 'gåva';
}

// ---------- byten ----------
// Ett byte är ett steg i behovsstegen mellan sitt eget och byns förråd (steg 1.4.2): den som saknar något byter till sig
// det mot något hen inte behöver, med folk i närheten, familj och vänner först (samma krets som gåvorna). Var och en
// värderar en sak som grundvärdet (varde.ts) gånger sitt eget behov av den (behovAv), och bytet blir av när båda tjänar
// på det. Ojämna byten går när den ena får högst en femtedel mindre än hen ger (DELA.ojamn), när den som frågar håller på att
// dö av bristen (fara i BEHOV) eller när de står varandra nära (willing minst DELA.nara). Mat, ved, material och redskap
// byts här: i behovsstegen, när material tas till ett eget arbete, och när ett redskap saknas (i samtal).
const behovMed = (k: string) => BEHOV().find(b => b.slag.includes(k));
const enheter = (v: Vara[]) => v.reduce((x, { k, n }) => x + n * (behovMed(k)?.per?.[k] ?? 1), 0);
// hur mycket p behöver en till av slaget k, gånger grundvärdet: DELA.saknar för det p saknar för ett behov eller i sitt
// arbete, 1 för det p behöver behålla (mat och ved upp till b.kvar, redskapet hen arbetar med) och DELA.over för resten.
// Material som p saknar till ett arbete räknas där det tas (tradeMaterial)
// den egna matens gräns för p (steg 13.9.6): egenFull gånger så stor del av bufferten i FORRADSMAL som byn inte delar, gånger det
// p äter på ett dygn. Köpen av mat fyller upp till den, och den som säljer behåller lika mycket för familjen (overEget)
export const egenGrans = (s: State, p: Person) => (FORRADSMAL.mat.egenFull ?? 1) * buffert(s, 'mat') * (1 - (s.delning?.andel ?? 1)) * kroppensMat(p, s.now);
// det p vill ha kvar av behovet b innan hen ger bort eller vill köpa mer: ett dygn, och för maten upp till den egna gränsen
const behalls = (s: State, p: Person, b: Behov) => b.id === 'mat' ? Math.max(b.kvar(s, p), egenGrans(s, p)) : b.kvar(s, p);
// Det räknas en sak i taget (steg 16.3.459, StyckVarde i byte.ts): n = så många fler (eller färre) p har, och andra = det p fått av annat som
// fyller samma behov. Har p så många som hen behåller är en till överflöd
export function nyttaAv(s: State, p: Person, k: string): StyckVarde {
  const r = brukAv(k), b = r.behov?.();
  if (b) {
    if (!gar(s, p, b, k)) return { id: k, per: 1, en: () => DELA.over }; // maten p inte äter fyller inget behov: en vara som andra kan ha bruk för (steg 16.3.618)
    const own = ownFor(s, p, b, p), per = perOf(b, k), behover = b.behover(s, p), vill = behalls(s, p, b), nod = behover ? DELA.saknar * (1 + b.fara(s, p)) : 0;
    return { id: b.id, per, en: (n, andra = 0) => { const har = own + n * per + andra; return behover && har < b.minst ? nod : har < vill - 1e-9 ? 1 : DELA.over; } };
  }
  const saknar = r.saknar(s, p, k), id = isTool(k) ? `grupp:${gruppOf(k)}` : k;
  // pengarna: skatteskulden gör dem mer värda (BRUK_SILVER, steg 10.5.5), tills den är betald
  if (r.varde) { const v = r.varde(s, p, k); return { id, per: 1, en: (n, andra = 0) => saknar > 0 && n + andra >= saknar ? DELA.over : v }; }
  const har = r.ting ? ownedKind(s, p, k) : ownsAmount(s, p, k), vill = r.behall(s, p, k);
  return { id, per: 1, en: (n, andra = 0) => saknar - n - andra > 1e-9 && n >= 0 ? DELA.saknar : har + n + andra < vill - 1e-9 ? 1 : DELA.over };
}
export const behovAv = (s: State, p: Person, k: string) => nyttaAv(s, p, k).en(0);
// det p har över av behovet b: det hen själv behöver (b.kvar), och för maten det familjen behöver upp till sin gräns (steg 10.5.12,
// 13.9.6: egenGrans för var och en i familjen), mot det familjen äger
export function overEget(s: State, p: Person, b: Behov) {
  const egen = ownFor(s, p, b) - b.kvar(s, p);
  if (b.id !== 'mat') return egen;
  const fam = familjOf(s, p.id), fp = fam.length ? fam : [p];
  const har = fp.reduce((a, q) => a + ownFor(s, q, b), 0), buf = fp.reduce((a, q) => a + egenGrans(s, q), 0);
  return Math.min(egen, har - buf);
}
// det p kan byta bort: mat och ved utöver det hen och familjen behöver (overEget), material och redskap hen har över. Inte slagen i utom
export function payable(s: State, p: Person, utom: readonly string[]): Vara[] {
  // den som inte äger något redskap har inget att avvara (spare), och de flesta som betalar äger inget
  const ut: Vara[] = [], over = new Map<Behov, number>(), harTing = tingOf(s).some(t => t.agare === p.id);
  for (const k of SAK_LIST) {
    if (utom.includes(k) || !grundvarde(k)) continue;
    const r = brukAv(k);
    if (r.ting) { const t = harTing ? r.over?.(s, p, k) : undefined; if (t) ut.push({ k, n: 1, t }); continue; }
    const own = ownsAmount(s, p, k), b = r.behov?.();
    if (own <= 1e-9) continue;
    if (!b) { const n = r.behall(s, p, k) > 0 ? helt(own - r.behall(s, p, k)) : own; if (n > 1e-9) ut.push({ k, n }); continue; } // materialet utöver det ens arbete behöver

    const kvar = over.get(b) ?? overEget(s, p, b), n = Math.min(own, helt(kvar / perOf(b, k))); // hela saker (steg 2.10.7)
    if (n > 1e-9) { ut.push({ k, n }); over.set(b, kvar - n * perOf(b, k)); }
  }
  return ut;
}
// vad p kan betala med: silvret och det hen har över (payable), värderat efter grundvärdet (kunden vid disken, dagsarbetets lön)
export const betalVarde = (s: State, p: Person) => payable(s, p, []).reduce((a, w) => a + (w.t ? 0 : w.n * grundvarde(w.k)), 0);
// bybon p som part i ett byte (byte.ts). Silver går att betala med också inom byn (steg 7.2.13), värt sitt grundvärde för alla
export function personPart(s: State, p: Person): Part {
  return { id: p.id, namn: p.name, p, x: p.x, y: p.y, handel: p.skill.handel ?? 0, varde: k => behovAv(s, p, k), nytta: k => nyttaAv(s, p, k), kanner: nr => kannerOrt(s, p, nr), over: utom => payable(s, p, utom) };
}
// byn (det gemensamma förrådet) som part i ett byte med handlaren (steg 4.4.1.3). Byn värderar och bjuder efter förrådsmålen
// (steg 10.5.12): mat och ved efter bufferten i FORRADSMAL (för den mat byn äger: så stor del av bufferten som byn delar),
// material efter bufferten i MATERIALMAL och redskap per grupp efter REDSKAPMAL. Värdet har tre steg: det som saknas
// (DELA.saknar), det under bufferten (1) och det över (DELA.over). Byn bjuder bara sin egen del (inte det byborna äger) och bara
// det över bufferten, i hela saker: maten, veden, materialen, redskapen utom det som behövs i gruppen, och silvret.
// x, y = där den som handlar för byn står
// det byn behåller av materialet k när den byter: bufferten i förrådsmålen (villHaAv), utsädet (steg 10.2.32) och det ett system har
// bruk för (varubruk.ts, steg 16.3.459). Noll: inget i byn behöver det
const behalla = (s: State, k: string) => Math.max(arMaterial(k) ? villHaAv(s, k) : 0, utsadeKrok.av(s, k), varubruk(s, k));
export const bynsDel = (s: State, k: string) => iFraga(s, `bynsDel ${k}`, () => Math.max(0, helt(villageAmount(s, k)))); // allt som ägs av någon räknas bort (steg 15.1.18)
function bynNod(s: State, b: Behov) { let n = 0; for (const j of b.slag) n += amountOf(s, j) * perOf(b, j); return { har: n, behover: living(s).reduce((a, q) => a + b.kvar(s, q), 0) }; }
// det av slaget k som ägarna i ager har tillsammans, i hela saker: byn, och de delar av budgeten som räknas som byns (budget.ts)
const delarnas = (s: State, k: string, ager: readonly number[]) => ager.reduce((n, id) => n + (id === BYN ? bynsDel(s, k) : Math.max(0, helt(ownsId(s, id, k)))), 0);
const BARA_BYN: readonly number[] = [BYN];
// byns del av mat eller ved, och bufferten för den, i behovets enheter. ager = de som räknas som byn
function bynBuffert(s: State, b: Behov, ager = BARA_BYN) {
  let har = 0;
  for (const j of b.slag) har += delarnas(s, j, ager) * perOf(b, j);
  const buf = b.id === 'mat' ? buffert(s, 'mat') * (s.delning?.andel ?? 1) * matPerDygn(s) : buffert(s, 'ved') * vedPerDygn(s);
  return { har, buf };
}
// redskapen i gruppen g som byn har, och hur många den vill ha
const iGruppen = (s: State, g: string) => tingOf(s).filter(t => gruppOf(t.k) === g && t.halv === undefined && tingNas(s, t));
// byns egna redskap i gruppen som inte används eller är utlånade
const byFria = (s: State, g: string) => iFraga(s, `byFria ${g}`, () => byFriaNu(s, g));
const byFriaNu = (s: State, g: string): readonly Ting[] => tingOf(s).filter(t => gruppOf(t.k) === g && t.agare === BYN && garAttGe(s, t) && t.krok === undefined);
// de bybor som saknar ett redskap i gruppen g (BRUK_REDSKAP.saknar, ur p.bruk) och inte äger något i den, räknat en gång i timmen
// alla = också dem som saknar det för ett annat bruk (plagget, pyntet, instrumentet, behållaren, steg 16.3.459)
const saknasCache = fragMinne<{ t: number; m: Map<string, number>; alla: Map<string, number> }>();
function saknarGrupp(s: State, g: string, alla = false) {
  const t = Math.floor(s.now / HOUR); let c = saknasCache.get(s);
  if (!c || c.t !== t) {
    const m = new Map<string, number>(), al = new Map<string, number>(), ri = BRUK.indexOf(BRUK_REDSKAP);
    for (const p of living(s)) {
      if (p.gast) continue;
      const gr = new Set<string>(), ag = new Set<string>(); for (const [i, k] of saknarLista(s, p)) if (BRUK[i].ting) { ag.add(gruppOf(k)); if (i === ri) gr.add(gruppOf(k)); }
      for (const q of ag) al.set(q, (al.get(q) ?? 0) + 1);
      for (const q of gr) if (!tingOf(s).some(x => x.agare === p.id && gruppOf(x.k) === q)) m.set(q, (m.get(q) ?? 0) + 1);
    }
    saknasCache.set(s, c = { t, m, alla: al });
  }
  return (alla ? c.alla : c.m).get(g) ?? 0;
}
// en grupp utan eget mål vill byn inte ha något av: den behövs bara när någon saknar ett (steg 16.3.459)
export const villGrupp = (s: State, g: string) => iFraga(s, `villGrupp ${g}`, () => REDSKAPMAL[g]?.(s) ?? 0);
// hur många av byns lediga redskap i gruppen som är över när var och en som saknar ett fått sitt (granskaren efter 16.3): ett redskap
// som byn äger används av den som arbetar utan ett eget, så det säljs inte till handlaren medan en bybo saknar det. Målet (REDSKAPMAL)
// räknar alla redskap i byn, också bybornas egna, och därför prövas båda
const byOver = (s: State, g: string) => Math.min(iGruppen(s, g).length - villGrupp(s, g), byFria(s, g).length - saknarGrupp(s, g));
// så många av k som projekten, byggena och teknikerna saknar just nu (projektSaknar, en gång i timmen, mot det byn har nu)
export const projektFattas = (s: State, k: string) => { const ps = s.projektSaknar?.[k]; return ps ? Math.max(0, ps.beh + (ps.bud ?? 0) - bynsDel(s, k)) : 0; };
// vad en till av slaget k är värd för byn, gånger grundvärdet (steg 16.3.459), utan projekten: tre steg efter hur mycket byn har av det
// saken fyller. DELA.saknar när byn inte har något (av maten och veden: inte ett dygn åt alla, av djuren: färre än den behöver) och
// något i byn behöver det, 1 under det byn vill ha och DELA.over för det över. Det är något i byn som behöver saken: förrådsmålet,
// utsädet, ett system (varubruk.ts) eller en bybo som saknar ett sådant redskap. Saken som ingen behöver är överflöd, också när byn
// inte har någon
function bynSteg(s: State, k: string): StyckVarde {
  const steg = (saknar: boolean, vill: boolean) => saknar ? DELA.saknar : vill ? 1 : DELA.over;
  if (isTool(k)) {
    const g = gruppOf(k), har = iGruppen(s, g).length, vill = villGrupp(s, g), fria = byFria(s, g).length, saknar = saknarGrupp(s, g), behovs = vill > 0 || saknarGrupp(s, g, true) > 0;
    return { id: `grupp:${g}`, per: 1, en: (n, andra = 0) => steg(behovs && har + n + andra < 1, har + n + andra < vill || fria + n + andra < saknar) };
  }
  if (arLevande(k)) { const har = levAntal(s, k), m = levMal(s, k); return { id: k, per: 1, en: (n, andra = 0) => steg(har + n + andra < m.behover - 2e-6, har + n + andra < m.buf) }; } // djuren i byn räknas (steg 15.1.143)
  const har = amountOf(s, k), vill = behalla(s, k), en = (n: number) => steg(vill > 0 && har + n < 1 - 2e-6, har + n < vill), b = behovMed(k);
  if (!b) return { id: k, per: 1, en: (n, andra = 0) => en(n + andra) };
  const { har: nod, behover } = bynNod(s, b), { har: byns, buf } = bynBuffert(s, b), per = perOf(b, k);
  return { id: b.id, per, en: (n, andra = 0) => Math.max(en(n), steg(nod + n * per + andra < behover, byns + n * per + andra < buf)) };
}
// ... och med det byns projekt saknar (steg 10.5.17, projekt.ts): från grundvärdet upp till DELA.saknar efter projektets brist, så
// länge en hel sak fattas. Både det byn får och det den ger värderas så, en i taget (StyckVarde i byte.ts): den i:te den ger är värd det
// som blir kvar när den är borta (steg 12.1.188), så det byn nyss köpt för att den saknade det säljs inte tillbaka till samma pris
export function bynNytta(s: State, k: string): StyckVarde {
  if (arPengar(k)) return { id: k, per: 1, en: () => 1 };
  const grund = bynSteg(s, k), ps = s.projektSaknar?.[k];
  if (!ps) return grund;
  const fattas = ps.beh + (ps.bud ?? 0) - bynsDel(s, k), v = 1 + (DELA.saknar - 1) * (ps.b ?? 0);
  return { ...grund, en: (n, andra) => fattas - n >= 1 - 1e-9 ? Math.max(v, grund.en(n, andra)) : grund.en(n, andra) };
}
export const bynKvar = (s: State, k: string, i: number) => bynNytta(s, k).en(-i);
export const bynBehov = (s: State, k: string) => iFraga(s, `bynBehov ${k}`, () => bynNytta(s, k).en(0));
// så många av k som byn tar emot innan det blir över (steg 12.1.48): samma gräns som bynOver säljer från (behalla eller bufferten),
// så att det som just köpts inte är överskott. Saknar byn saken helt tas minst en. Redskapen köps ett i taget (handel.ts)
// valt = det som redan valts i samma köp, per behov (steg 12.1.217): det dras från bristen innan nästa slag får sitt antal, som när byn säljer
export function bynKopAntal(s: State, k: string, valt?: Map<Behov, number>) {
  if (isTool(k)) return 1;
  const minst = bynSteg(s, k).en(0) >= DELA.saknar ? 1 : 0, b = behovMed(k);
  if (arLevande(k)) return Math.max(minst, Math.ceil(levMal(s, k).buf - levAntal(s, k) - 1e-9));
  const egna = Math.ceil(behalla(s, k) - amountOf(s, k) - 1e-9);
  if (!b) return Math.max(minst, egna);
  const { har, buf } = bynBuffert(s, b), fore = valt?.get(b) ?? 0;
  return Math.max(fore > 0 ? 0 : minst, egna, Math.ceil((buf - har - fore) / perOf(b, k) - 1e-9));
}
// n av slaget k har valts i köpet: det räknas i behovet (steg 12.1.217)
export function kopValt(valt: Map<Behov, number>, k: string, n: number) { const b = behovMed(k); if (b && !isTool(k)) valt.set(b, (valt.get(b) ?? 0) + n * perOf(b, k)); }
// det byn har över bufferten och kan ge bort: i bytena det ingen äger (BYN), och i lönen (dagsarbete.ts) också det som ligger kvar
// av budgetens mat. ger = ägarna det får tas av, ager = ägarna vars mat och ved räknas mot bufferten
export function bynOver(s: State, utom: readonly string[], ger = BARA_BYN, ager = ger): Vara[] {
  const ut: Vara[] = [], rest = new Map<Behov, number>(), grupper = new Map<string, number>(), gruppNr = new Map<string, number>();
  for (const k of SAK_LIST) {
    if (utom.includes(k) || !grundvarde(k)) continue;
    if (isTool(k)) {
      // byns redskap av slaget, så länge gruppen har fler än målet (REDSKAPMAL); utan mål också det sista, som då är värt mest (bynKvar, steg 12.1.188)
      // det i bäst skick bjuds först (steg 16.3.114)
      const g = gruppOf(k), egna = byFria(s, g).filter(t => t.k === k).sort((a, b) => b.c - a.c);
      let over = grupper.get(g) ?? byOver(s, g), nr = gruppNr.get(g) ?? 0;
      for (const t of egna) { if (over < 1) break; ut.push({ k, n: 1, t, nr: ++nr }); over--; } // varje redskap bär sitt ordningstal i gruppen (steg 12.1.201)
      grupper.set(g, over); gruppNr.set(g, nr);
      continue;
    }
    if (amountOf(s, k) < 1 - 2e-6) continue; // inte en hel sak i förrådet: byns del blir ingen hel sak (bynsDel), och då behöver ingen räknas
    let n = delarnas(s, k, ger) - (s.projektSaknar?.[k]?.beh ?? 0) - (s.projektSaknar?.[k]?.bud ?? 0); // det projekten och byggena behöver säljs inte (steg 10.5.17)
    if (n < 1) continue;
    if (!arPengar(k)) n = Math.min(n, helt(amountOf(s, k) - behalla(s, k))); // över bufferten, också för fröna och tändmaterialet som är mat och bränsle; det inget i byn behöver är överflöd till den sista (steg 16.3.459)
    if (n < 1) continue;
    const b = behovMed(k);
    if (b) {
      const r = rest.get(b) ?? (() => { const { har, buf } = bynBuffert(s, b, ager); return har - buf; })();
      n = Math.min(n, helt(r / perOf(b, k)));
      rest.set(b, r - Math.max(0, n) * perOf(b, k));
    }
    if (n >= 1) ut.push({ k, n });
  }
  return ut;
}
// bud = den som handlar för byn: hen förhandlar med sin färdighet i Handel, och övar och minns som i ett eget byte
export function bynPart(s: State, x: number, y: number, bud?: Person): Part {
  return {
    id: BYN, namn: bud ? `${bud.name} för byn` : 'Byn', p: bud, x, y, handel: bud?.skill.handel ?? 0, varde: k => bynBehov(s, k), nytta: k => bynNytta(s, k), kvar: (k, i) => bynKvar(s, k, i), kanner: nr => bynKanner(s, nr)?.v, over: utom => bynOver(s, utom),
    lamna: w => { if (w.t) { w.t.agare = BYN; return w; } use(s, undefined, w.k, w.n, true); return w; },
    ta: w => { if (w.t) { w.t.agare = BYN; w.t.hos = undefined; } else if (isTool(w.k)) for (let i = 0; i < w.n; i++) { const t = newTing(s, w.k, 1, BYN); if (w.q !== undefined) t.q = w.q; if (w.skrift) t.skrift = w.skrift; } else put(s, w.k, w.n); },
  };
}
// färdigheten Handel i bytet (steg 4.4.1.4): den skickligare får en större del av vinsten när båda ska tjäna på bytet
// (v.delad), och den som är mycket skickligare kan lura den ovane: den ovane betalar mer, eller får mindre betalt, än bytet
// var värt. Den som blev lurad märker det ibland (mer ju skickligare och klokare hen är), blir sur och tycker sämre om den
// som lurade. Båda övar Handel i varje byte
export const HANDLA = balans('handla', {
  andel: 0.03, // så mycket större del av vinsten (av hela) per poäng i Handel man är skickligare än motparten ...
  andelMin: 0.1, andelMax: 0.9, // ... men aldrig mindre eller mer än så här av den
  nejMin: 30, // den som sagt nej till ett byte frågas inte igen förrän efter så här många minuter (steg 10.2.102: förut i varje slag)
  lura: 6, // så många poäng skickligare kan lura den andra ...
  luraChans: 0.4, // ... och gör det så här ofta ...
  luraAndel: 0.15, // ... och tar så stor del av bytets värde extra
  marka: 0.04, // chansen att märka att man blivit lurad, per poäng i Handel och halv poäng i intelligens
  byteRel: 2, // ett byte gör relationen så här mycket bättre ...
  byteTanke: 0.06, byteTim: 6, // ... och båda tänker glatt på det så här mycket i så många timmar
  ovning: 0.05, // så mycket växer Handel av ett byte (gånger 0,5 + intelligensen / 20)
  surTanke: -0.12, // tanken hos den som märkte att hen blev lurad ...
  surTim: 48, // ... och så många timmar
  surRel: 8, // så mycket sämre tycker hen om den som lurade
});
const andelAv = (M: Part, G: Part) => clamp(0.5 + HANDLA.andel * ((G.handel ?? 0) - (M.handel ?? 0)), HANDLA.andelMin, HANDLA.andelMax);
export interface Villkor { behov?: number; minst: number; fara: number; typ: string; utom: readonly string[]; delad?: true }
// m byter till sig vill (det g har över) av g, och betalar med det m har över som är värt mest för g och minst för m.
// v.behov = hur mycket m behöver det (gånger grundvärdet), när arbetet det ska till säger det; annars m:s egen värdering, en sak i taget (farVarde, steg 16.3.459), v.minst = minsta mängd som hjälper, v.fara = hur nära döden
// m är av bristen, v.typ = vad som räknas i statistiken (byte_mat …). Räcker inte det m har byter man mindre, om det
// fortfarande hjälper. v.delad = m behöver det inte nu (kvällens byten): m byter bara om hen tjänar på det, och betalar
// mer än det g ger: hälften av det hen själv vinner, så att båda tjänar på bytet. Ger hur mycket m fick, 0 om det inte blev
// något byte
function byte(s: State, m: Person, g: Person, vill: Vara[], v: Villkor): number {
  if (osams(s, g, m)) return 0;
  return bytaMed(s, personPart(s, m), personPart(s, g), vill, v);
}
// den som är mycket skickligare i Handel lurar ibland den andra: G tar mer betalt (M lägger till det som är värt mest för G),
// och har M redan lagt fram allt ger G mindre (det sista i fatt, det M får, tas bort); eller M betalar mindre (det sista M
// lägger fram tas bort). Ger den som lurade
function lura(s: State, M: Part, G: Part, betal: Vara[], varor: Betalrad[], ger: number, fatt: Vara[] = []): Part | undefined {
  const d = (G.handel ?? 0) - (M.handel ?? 0);
  if (Math.abs(d) < HANDLA.lura || rnd(s, 'handel') >= HANDLA.luraChans) return undefined;
  let mer = ger * HANDLA.luraAndel;
  if (d > 0) { // G lurar M, men tar inte mer än hen kan bära (som i betalaAv)
    let rum = (G.rymmer?.() ?? Infinity) - betal.reduce((a, b) => a + b.n * viktOf(b.k), 0);
    for (const w of varor) {
      if (mer <= 1e-9 || w.t) continue;
      const i = betal.findIndex(x => x.k === w.k && !x.t), n = Math.min(kvarAv(w, betal), Math.ceil(mer / w.ut - 1e-6), Math.floor((rum + 1e-9) / viktOf(w.k)));
      if (n < 1) continue;
      if (i >= 0) betal[i].n += n; else betal.push({ k: w.k, n });
      mer -= n * w.ut; rum -= n * viktOf(w.k);
    }
    for (let i = fatt.length - 1; i >= 0 && mer > 1e-9; i--) { // något blir kvar av varje sak: ett byte är något mot något
      const f = fatt[i], ut = vardeAv(f, G, false);
      if (f.t || ut <= 1e-9) continue;
      const n = Math.min(f.n - 1, Math.floor(mer / ut + 1e-9));
      if (n < 1) continue;
      f.n -= n; mer -= n * ut;
    }
    return mer < ger * HANDLA.luraAndel ? G : undefined;
  }
  for (let i = betal.length - 1; i >= 0 && mer > 1e-9; i--) { // M lurar G
    const b = betal[i];
    if (b.t) continue;
    for (const w of varor.filter(x => x.k === b.k && !x.t).reverse()) { // de sista först, som är värda minst för G
      const n = Math.min(b.n - Math.max(w.fore, i === 0 ? 1 : 0), Math.floor(mer / w.ut + 1e-9));
      if (n >= 1) { b.n -= n; mer -= n * w.ut; }
    }
  }
  for (let i = betal.length - 1; i >= 0; i--) if (betal[i].n <= 0) betal.splice(i, 1);
  return mer < ger * HANDLA.luraAndel ? M : undefined;
}
// den som blev lurad märker det ibland: tanken, och sämre om den som lurade
function lurad(s: State, X: Part, L: Part) {
  count(s, 'lurat');
  if (L.p) gjort(s, L.p, 'lurade');
  if (L.p && X.p) handelse(s, L.p, 'lurade', X.p); // de som ser bytet (steg 12.1.134)
  const p = X.p;
  if (!p || rnd(s, 'handel') >= HANDLA.marka * ((p.skill.handel ?? 0) + p.pot.intelligens / 2)) return false;
  count(s, 'lurad');
  gjort(s, p, 'lurad');
  tanke(p, 'lurad', s.now, { namn: L.namn, v: HANDLA.surTanke, tid: HANDLA.surTim * HOUR });
  if (L.p) { const r = getRel(s, p, L.p); r.op = clamp(r.op - HANDLA.surRel, -100, 100); }
  log(s, `${p.name} märkte att ${L.namn} hade lurat ${honom(p)} i ett byte.`, 'rel', [p.id, ...(L.p ? [L.p.id] : [])]);
  return true;
}
// växeln: G ger tillbaka så mycket pengar (fältet pengar i SAKER: silvret) som M betalat för mycket (for, för G), i hela
// saker. Betalar M med pengarna blir det mindre av dem i stället
function vaxelAv(G: Part, M: Part, for_: number, betal: Vara[]): Vara[] {
  const ut: Vara[] = [];
  for (const k of pengarSlag()) {
    const per = grundvarde(k) * G.varde(k);
    if (for_ < per || M.varde(k) <= 0) continue; // den som fått för mycket betalt ger växel i hela silver (steg 7.2.13)
    let n = Math.floor(for_ / per + 1e-9);
    const b = betal.find(w => w.k === k);
    if (b) { const m = Math.min(n, b.n - 1); b.n -= m; n -= m; if (n <= 0) continue; }
    const har = G.over([]).find(w => w.k === k)?.n ?? 0;
    n = Math.min(n, Math.floor(har));
    if (n > 0) { ut.push({ k, n }); for_ -= n * per; }
  }
  return ut;
}
// samma byte för alla parter (steg 4.4.1.1): M byter till sig vill av G. Bybor, byn och handlaren (handel.ts) går hit
export function bytaMed(s: State, M: Part, G: Part, vill: Vara[], v: Villkor): number {
  vill = vill.map(w => w.t ? w : { ...w, n: Math.ceil(w.n - 1e-6) }).filter(w => w.n > 0); // hela saker (steg 2.10.7)
  if (!vill.length) return 0;
  // det G nyss fått av M behöver G mer än annars: G vill ha mer för att ge tillbaka det (steg 10.2.43)
  const gang = (w: Vara) => nyssBytt(s, w.k, M.id, G.id) ? 1 + BYTE.nyssFatt : 1;
  const vardG = (v: Vara[]) => v.reduce((x, w) => x + gerVarde(w, G) * gang(w), 0);
  let ger = vardG(vill); // det G ger, för G (det sista mest, steg 12.1.188)
  if (ger <= 1e-9) return 0;
  const varor = betalVaror(M, G, v.utom), betala = (mal: number) => betalaAv(varor, G, mal);
  let { betal, fick, kost } = betala(ger);
  if (!betal.length) return 0;
  const desperat = v.fara > 0, nara = (a: Part, b: Part) => !!a.p && !!b.p && willing(s, a.p, b.p) >= DELA.nara;
  let hela = true; // M får allt hen vill ha
  if (fick < (1 - DELA.ojamn) * ger) {
    const mest = mestFor(vill, G, fick, gang); // M får så många hela saker som betalningen täcker, värderade en i taget av G (steg 16.3.459)
    if (mest.length && enheter(mest) >= v.minst) { vill = mest; hela = false; ger = vardG(vill); ({ betal, fick, kost } = betala(ger)); if (!betal.length) return 0; }
    else if (!desperat && !nara(G, M)) return 0;
  }
  const far = v.behov === undefined ? farFor(vill, M) : vill.reduce((x, w) => x + w.n * (kartOf(w) ? vardeAv(w, M, true) : vardeOf(w)), 0) * v.behov; // det M får, för M (en karta: platserna M inte känner)
  if (v.delad ? far <= kost : far < (1 - DELA.ojamn) * kost && !desperat && !nara(M, G)) return 0;
  // silvret jämnar ut skillnaden (steg 4.4.1.3): betalade M mer än det G gav (man betalar med hela saker), ger G tillbaka
  // silver, om G har silver att ge (handlaren och byn; bybor byter inte silver än)
  const vaxel = vaxelAv(G, M, fick - ger, betal);
  if (v.delad && hela) { // M betalar hälften av sin vinst till G, med det som är värt mest för G
    let extra = (far - kost) * andelAv(M, G); // hälften när båda är lika skickliga i Handel (steg 4.4.1.4)
    for (const w of varor) {
      if (extra <= 1e-9) break;
      const i = betal.findIndex(x => x.k === w.k && x.t === w.t), rum = kvarAv(w, betal);
      const n = w.t ? (w.in > extra ? 0 : rum) : Math.min(rum, Math.round(extra / w.in));
      if (n <= 1e-9) continue;
      if (i >= 0) betal[i].n += n; else betal.push({ k: w.k, n, t: w.t });
      extra -= n * w.in;
    }
  }
  if (vill.reduce((x, w) => x + w.n * vardeOf(w), 0) < DELA.byteMinst) return 0;
  const fatt = vill.map(w => ({ ...w, n: w.t ? 1 : w.n }));
  fatt.push(...vaxel);
  if (!fatt.length || !betal.length) return 0; // ett byte är något mot något: blev ena sidan noll hela saker blir det inget byte
  return genomfor(s, M, G, fatt, betal, v.typ, desperat, !!v.delad, lura(s, M, G, betal, varor, ger, fatt));
}
// det M kan betala G med: det som är värt mest för G och minst för M först (ut = värt för G, in = värt för M). Var sak värderas en i
// taget på båda sidor (steg 16.3.459), så ett slag blir flera rader: de G behöver, och de följande som överflöd. fore = så många av
// slaget som raderna före har
export interface Betalrad extends Vara { ut: number; in: number; fore: number }
export function betalVaror(M: Part, G: Part, utom: readonly string[]): Betalrad[] {
  interface Slag { w: Vara; per: number; tagna: number; ut: (i: number, andra: number) => number; in: (i: number) => number }
  const behov = new Map<string, Slag[]>(), sedda = new Set<string>(), ut: Betalrad[] = [];
  for (const w of M.over(utom)) {
    if (!w.t && isTool(w.k)) { if (sedda.has(w.k)) continue; sedda.add(w.k); } // handlarens redskap ligger ett och ett: ett av varje slag
    const nyt = kartOf(w) ? undefined : G.nytta?.(w.k), v = vardeOf(w), ger = gerEn(w, M), platt = nyt ? 0 : vardeAv(w, G, true);
    const x: Slag = { w, per: nyt?.per ?? 1, tagna: 0, ut: nyt ? (i, andra) => v * nyt.en(i - 1, andra) : () => platt, in: i => Math.max(1e-9, v * ger(i)) }, id = nyt?.id ?? w.k;
    const l = behov.get(id); if (l) l.push(x); else behov.set(id, [x]);
  }
  // slagen som fyller samma behov delar på bristen: det bästa först, så långt det är värt lika mycket, och sedan det näst bästa
  for (const slag of behov.values()) for (let fyllt = 0; ;) {
    let b: Slag | undefined, bu = 0, bi = 1;
    for (const x of slag) {
      if (x.tagna >= x.w.n - 1e-9) continue;
      const u = x.ut(x.tagna + 1, fyllt - x.tagna * x.per), i = x.in(x.tagna + 1);
      if (u > 1e-9 && (!b || u / i > bu / bi)) { b = x; bu = u; bi = i; }
    }
    if (!b) break;
    const x = b, t0 = x.tagna, andra = fyllt - t0 * x.per, kvar = x.w.n - t0, tal = Math.ceil(kvar - 1e-9);
    const n = Math.min(kvar, likaManga(tal, i => x.ut(t0 + i, andra)), likaManga(tal, i => x.in(t0 + i)));
    ut.push({ ...x.w, n, ut: bu, in: bi, fore: t0 });
    x.tagna += n; fyllt += n * x.per;
  }
  return ut.sort((a, b) => +arPengar(b.k) - +arPengar(a.k) || b.ut / b.in - a.ut / a.in || +!!a.t - +!!b.t); // silvret först, sedan varorna (steg 15.1.29)
}
// så många av raden w som är kvar att ge när betal redan ligger framme: raderna före av samma slag ges först
const kvarAv = (w: Betalrad, betal: readonly Vara[]) => { const n = betal.find(x => x.k === w.k && x.t === w.t)?.n ?? 0; return w.t ? (n ? 0 : 1) : n < w.fore - 1e-9 ? 0 : Math.max(0, w.fore + w.n - n); };
// det M betalar för att G ska få mal (för G), i hela saker: man betalar hellre lite för mycket (steg 2.10.7). fick = värt för G, kost = värt för M
// Kan G bara bära en viss vikt (handlaren, steg 4.4.1.3) räknas vikten först (steg 12.1.148): frigjord är vikten av det G ger
// bort i bytet, och en vara som inte ger nog värde per vikt för att nå målet i det rum som är kvar avstås från i första
// vändan, så att lasten inte fylls av tunga varor innan målet nåtts; räcker det ändå inte tas det som får plats
export function betalaAv(varor: ReturnType<typeof betalVaror>, G: Part, mal: number, frigjord = 0) {
  const ut: Vara[] = [];
  let f = 0, k = 0, rum = (G.rymmer?.() ?? Infinity) + frigjord; // det G får, för G, och det M ger, för M, och hur mycket mer G kan bära (vikt)
  const ta = (w: (typeof varor)[number], tat: boolean) => {
    const kvar = kvarAv(w, ut), vikt = viktOf(w.k);
    let n = w.t ? kvar : Math.min(kvar, Math.ceil((mal - f) / w.ut - 1e-6));
    if (tat && vikt > 0 && n * vikt > rum + 1e-9 && w.ut / vikt < (mal - f) / Math.max(1e-9, rum)) return; // för tungt för det den är värd: avstås från
    if (n * vikt > rum + 1e-9) n = w.t ? 0 : Math.floor((rum + 1e-9) / vikt); // handlaren tar inte emot mer än hen kan bära
    if (n <= 0) return;
    rum -= n * vikt;
    const x = ut.find(y => y.k === w.k && y.t === w.t);
    if (x) x.n += n; else ut.push({ k: w.k, n, t: w.t });
    f += n * w.ut; k += n * w.in;
  };
  const tat = isFinite(rum);
  for (const w of varor) { if (f >= mal - 1e-9) break; ta(w, tat); }
  if (tat) for (const w of varor) { if (f >= mal - 1e-9) break; ta(w, false); } // det som avstods från, så långt det får plats
  return { betal: ut, fick: f, kost: k };
}
// ett byte som båda gått med på genomförs: M får fatt av G och betalar betal. Sakerna flyttas, båda är nöjda och övar Handel,
// och bytet står i loggen (byteKlart). lurare = den som lurade den andra (lura). Samma för vardagens byten (bytaMed) och
// förhandlingen med handlaren (steg 4.5.7.4, handel.ts)
// flyttad: det M fick har redan bytt ägare (varan från varubordet som kunden bär hem, steg 15.1.99)
export function genomfor(s: State, M: Part, G: Part, fatt: Vara[], betal: Vara[], typ: string, desperat = false, delad = false, lurare?: Part, flyttad = false) {
  if (!flyttad) for (const w of fatt) flytta(s, w, G, M);
  for (const w of betal) flytta(s, w, M, G);
  if (M.p && G.p) { const r = getRel(s, M.p, G.p); r.op = clamp(r.op + HANDLA.byteRel, -100, 100); }
  if (M.p) tanke(M.p, 'bytte', s.now, { varor: varorText(fatt), gav: varorText(betal), namn: G.namn, v: HANDLA.byteTanke, tid: HANDLA.byteTim * HOUR });
  if (G.p) tanke(G.p, 'bytte', s.now, { varor: varorText(betal), gav: varorText(fatt), namn: M.namn, v: HANDLA.byteTanke, tid: HANDLA.byteTim * HOUR });
  for (const X of [M, G]) if (X.p) { ova(s, X.p, 'handel', HANDLA.ovning * (0.5 + X.p.pot.intelligens / 20)); gjort(s, X.p, 'bytt'); }
  if (lurare) { const X = lurare === M ? G : M, markt = lurad(s, X, lurare); for (const f of vidLura) f(s, lurare, X, markt); }
  else { const v = (l: Vara[]) => l.reduce((a, w) => a + (w.varde ?? grundvarde(w.k) * w.n), 0), vf = v(fatt), vb = v(betal); // den som gav mer än hen fick: ett bra pris (steg 12.1.134)
    if (G.p && M.p && vf >= vb * (1 + RYKTE.braPris) && vb > 0) handelse(s, G.p, 'braPris', M.p); else if (G.p && M.p && vb >= vf * (1 + RYKTE.braPris) && vf > 0) handelse(s, M.p, 'braPris', G.p); }
  // järnet som kommer till byn utifrån, köpt eller fått (jarnIn: smidets antal-sätt, steg 16.2.13)
  const iByn = (X: Part) => X.id === BYN || (!!X.p && !X.p.gast);
  for (const [l, till, fran] of [[fatt, M, G], [betal, G, M]] as const) if (iByn(till) && !iByn(fran)) for (const w of l) if (w.k === 'jarn') count(s, 'jarnIn', w.n);
  const n = enheter(fatt);
  count(s, 'byten'); count(s, 'byte_' + typ, n); if (delad) count(s, 'kvallsbyten');
  if (byteKlart(s, M, G, fatt, betal, desperat)) count(s, 'storaByten'); // samma rad i loggen och krönikan, vem motparten än är
  return n;
}
// den som är skickligare lurar ibland den andra i ett byte M och G gått med på (handlaren, steg 4.5.7.4): betal kan ändras
export const luraI = (s: State, M: Part, G: Part, betal: Vara[], utom: readonly string[], ger: number, fatt: Vara[] = []) => lura(s, M, G, betal, betalVaror(M, G, utom), ger, fatt);
import { foodDays } from './ekonomi';
import { KATEGORIER, MALTIDSNIVA, RATT, VARIATION, proteinAv, rattInfo, smakSak } from './ratter';
import { varm } from './varme';
import { ROK, ROKAS, STEK, kockGlad } from './matlagning';
import { smakFinMaltid } from './rykten';
import { specialTanke } from './special';
import { tanke } from './tankar';
