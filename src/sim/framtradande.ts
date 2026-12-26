import { gen } from './ord';
import { laggFram } from './rost';
import { blocked, freeNear, roomAt } from './byggnad';
import { kanGa } from './halsa';
import { ACTS } from './handlingar';
// Framträdandena (steg 4.3.2, "Kulturen i fas 4" i designdokumentet): på kvällen när det är mörkt uppträder någon vid elden
// (eller i långhuset när det är kallt eller regnar) för de andra, högst en gång per kväll. Den enklaste formen, ett kväde,
// finns från början, så att även en liten by har framträdanden. Formerna är rader i registret FRAMTRADANDEN. Framträdandet
// ger publiken glädje (mer ju skickligare och mer karismatisk den som uppträder är) och får en kort text som beskriver det.
// Ett framträdande i taget, i s.fram; de senaste står i s.framtradanden.
//
// Ur den långa kodkartan (steg 16.1.47):
// Handlingen `upptrada` (task.tool = formen, task.ref = start): `upptradaSteg` (MEDAN) övar färdigheten och räknar
// publiken; `upptradaKlar` (KLAR) ger publiken glädje (`FRAM.gladje × kval × framKval`) och bättre tycke för den som
// uppträdde (`FRAM.op`), föreläsningen lär ut sitt ämne (`forelasLar`), och texten står i loggen. Slumpföljden `fram`.
// Räknas som `framtradanden` och `framPublik`. Scenariot `framtradande` i src/test/scenarier/kultur.ts Scenen (steg
// 4.3.2.2): stationen `scen` i `STATIONER` med en plats för varje instrument (`vid`); registret `INSTRUMENT` (kval, ord
// i texten, `sang` = man kan sjunga till det). Instrumenten är saker (saker.ts, tekniker i teknik.ts) som byn vill ha en
// av per tom plats (REDSKAPMAL i forradsmal.ts) och slits per framträdande (`FRAM.slit`). Scenario: `scen`. Påbudet
// `han` (styre.ts) förbjuder hån; `hanTillat(s)`. Räknas som `framBud_<budskap>`. Scenario: `budskap`. Räknas som
// `framBestalld`. Scenario: `bestalld`. Skaldskapen (steg 4.3.2.5): `FRAM_SKILL` = färdigheten `skaldskap` (SKILLS i
// typer.ts), som börjar av berättandet (`SKALD_START` i folk.ts, uppgradering 18 i varld.ts för sparade byar), övas när
// man uppträder och när man berättar i samtalen (`SAMTAL.skaldLar`), och räknas i `p.gjort` som `upptradt`. Scenario:
// `skaldskap`. Redogörelsen (steg 5.4.7.1): `upptradaKlar` sparar i `FramMinne` numret (`s.framNr`), publiken med tycket
// för den som uppträdde före och efter (`FramLyss`, och för ledaren efter en hyllning eller ett hån), glädjen, vilka som
// fick höra ryktet (`verkan` i `BUDSKAP` säger sant) och vilka tron övertygade; kommer ingen sparas det också (`inget`).
// `framMinne` skriver raden i loggen (`LogEntry.fram`) och notisen `fram` (Folket; `Notis.fram` ger numret för varje
// rad). Knappen `framKnapp` (ui/hjalp.ts) öppnar ui/flikar/fram.ts (`ui.framNr`, `framMinneAv`). Scenario:
// `framrapport`.
import { antal, enEtt, goraUtan, honom, och, stor, tal } from './ord';
import { ALDER, KROPP, ageOf, alive, byId, count, getRel, gjort, isSick, living, log, ova, relKey, stat } from './folk';
import { budHindrar, kyrkErbjuder, kyrkFram } from './kyrka';
import { DELA, personPart } from './behov';
import { habitShare } from './seder';
import { vardeAv } from './byte';
import { FEST, festFram, festNu } from './kultlatt';
import { tingNas } from './lager';
import { INTRYCK, Intryck, IntryckTyp, asiktOm, beratta, intryckOm, kandVikt, paminn, scenVersion, handelse } from './rykten';
import { prastOf } from './kult';
import { ledareOf, legitimitet, pabud } from './styre';
import { Ting, annansI, redskapSlitet, tingOf } from './agande';
import { tingVarde } from './varde';
import { predika, troende, troNamn, troOf } from './religion';
import type { Tro } from './religion';
import { clamp, rnd } from './slump';
import { type Fonster, hourOf } from './tid';
import { coldOf, nederbord, temperature } from './vader';
import { Station, isKlar, moblerKrok, redskapVid, sittAt, stationById, stationerOf, storlekAv, vidStation } from './stationer';
import { kvHaller } from './kvalitet';
import { SAKER } from './saker';
import { balans } from './balans';
import { notis } from './notiser';
import { DAY, HOUR, HOUR_S, MIN, Person, SKILLS, SKILL_NAMES, Skill, State, Task, W, inMap } from './typer';
import { gangKrok } from './gang';
import { fraga, svara, tackadeNej } from './kallelse';
import { TEK, TEKNIK, TEKTAL, knows, larTakt, learn } from './teknik';
import { tanke } from './tankar';
import { upplev } from './uppvaxt';

export interface FramDef {
  id: string; namn: string;
  text: string; // den korta texten: {namn} är den som uppträder, {hen} hon eller han, och {amne} vad det handlar om
  da: string; // samma i dåtid, för loggen, notisen och redogörelsen (steg 6.7.4); text i presens står i pratbubblan medan det pågår
  min?: number; // så här mycket i färdigheten (FRAM_SKILL) behövs
  instrument?: true; // behöver ett instrument (steg 4.3.2.2)
  sjungs?: true; // instrumentet måste gå att sjunga till (InstrumentDef.sang, steg 16.3.264)
  egetInstrument?: true; // varje medspelare behöver ett eget ledigt instrument; utan går det att vara med ändå
  larAmne?: true; // formen kräver ett ämne som den som uppträder kan och andra saknar (forelasAmne), och de som lyssnar lär sig det
  bud?: true; // kan bära ett budskap (steg 4.3.2.3, BUDSKAP)
  kval: number; // hur mycket glädje formen ger (steg 10.7.10): formerna som kräver mer ger mer, 1 är ett vanligt framträdande
  amne: keyof typeof AMNE; // vad det handlar om
  grupp?: number; // så här många kan stå på scenen tillsammans (steg 10.7.11); utan görs formen bara ensam
  vrid?: number; // hur mycket mer än ett samtal formen ändrar gärningen i ett minne om en person (steg 10.4.11), 1 om inget står
}
// vad ett framträdande handlar om (FramDef.amne): ger texten till {amne}
const AMNE = {
  minne: (s: State, p: Person) => minneAmne(s, p) ?? 'de första som kom till sjön',
  byn: () => 'det byn har klarat och det som väntar',
  kunskap: () => 'skogen, sjön och arbetet',
  handelse: (s: State, p: Person) => minneAmne(s, p) ?? 'när byn kom till sjön',
};
export const FRAMTRADANDEN: FramDef[] = [
  { id: 'kvade', namn: 'Kväde', text: '{namn} kväder om {amne}, och de andra lyssnar.', da: '{namn} kvad om {amne}, och de andra lyssnade.', bud: true, kval: 0.6, amne: 'minne', vrid: 2 },
  { id: 'tal', namn: 'Tal', text: '{namn} håller ett tal om {amne}.', da: '{namn} höll ett tal om {amne}.', bud: true, min: 2, kval: 0.8, amne: 'byn' },
  { id: 'forelasning', namn: 'Föreläsning', text: '{namn} lär de andra vad {hen} vet om {amne}.', da: '{namn} lärde de andra vad {hen} visste om {amne}.', min: 4, kval: 0.8, amne: 'kunskap', larAmne: true },
  { id: 'teater', namn: 'Teater', text: '{namn} spelar upp en berättelse för de andra om {amne}, med röster och rörelser.', da: '{namn} spelade upp en berättelse för de andra om {amne}, med röster och rörelser.', bud: true, min: 6, kval: 1.3, amne: 'handelse', vrid: 2.5, grupp: 4 },
  { id: 'sang', namn: 'Sång', text: '{namn} sjunger om {amne} till {inst}.', da: '{namn} sjöng om {amne} till {inst}.', instrument: true, sjungs: true, bud: true, kval: 1.2, amne: 'minne', vrid: 2, grupp: 3 },
  { id: 'musik', namn: 'Musik', text: '{namn} spelar på {inst} för de andra.', da: '{namn} spelade på {inst} för de andra.', instrument: true, egetInstrument: true, kval: 1.2, amne: 'minne', grupp: 3 },
];
// instrumenten (steg 4.3.2.2): saker (saker.ts) som ligger vid scenen. kval gånger formens, ord = i texten, sang = man kan
// sjunga till det (till flöjten kan man bara spela). Lyran är svårast att göra och ger mest glädje
export interface InstrumentDef { kval: number; ord: string; sang?: true }
export const INSTRUMENT: Record<string, InstrumentDef> = {
  trumma: { kval: 1, ord: 'trumman', sang: true },
  benflojt: { kval: 1, ord: 'benflöjten' },
  lyra: { kval: 1.4, ord: 'lyran', sang: true },
};
export const FRAM_AV: Record<string, FramDef> = Object.fromEntries(FRAMTRADANDEN.map(d => [d.id, d]));
// färdigheten som gör framträdandet bättre och som övas när man uppträder
export const FRAM_SKILL: Skill = 'skaldskap'; // steg 4.3.2.5; övas också av berättelser i samtalen (samtal.ts)

export const FRAM = balans('framtradande', {
  scenBra: 0.75, scenDalig: 0.3, // framträdandets kvalitet från vilken publiken minns det som bra, och till vilken som dåligt (steg 12.1.134)
  fran: 18, till: 23, // ett framträdande börjar på kvällen mellan dessa timmar, när det är mörkt
  // kallelsen (steg 10.7.9 och 13.8.8): lusten att uppträda är vikten för raden framtradande i kvällens dragning i FRITID,
  // vilja gånger kvaliteten (färdigheten och karisman)
  vilja: 0.05,
  vanta: 15, // minuter: den som kallat väntar så här länge vid scenen eller elden innan framträdandet börjar
  med: 0.8, medTycke: 0.5, // vid kallelsen vill var och en lyssna med chansen med × (1 + medTycke × tycket om den som uppträder / 100)
  // gruppen (steg 10.7.11): bland de vuxna som vill lyssna vill var och en stå på scenen med chansen gruppVilja gånger sin egen
  // kvalitet, och kvaliteten är den högsta i gruppen plus gruppDel gånger summan av de andras, gånger det bästa instrumentet
  gruppVilja: 0.5, gruppDel: 0.25,
  ingen: 0.05, // den som skulle uppträda och som ingen kom och lyssnade på blir så här ledsen, i gladjeTim timmar
  sent: 10, // minuter: så här nära slutet går ingen ny dit för att lyssna
  minuter: 30, spann: 30, // ett framträdande varar så här många minuter från att det börjar, plus upp till spann
  gladje: 0.06, gladjeTim: 10, // publikens glädje: gladje × formens kval × kvaliteten, i så här många timmar
  egen: 0.05, // den som uppträder blir så här glad när någon kom och lyssnade (annars ingen)
  op: 3, // publiken tycker så här mycket bättre om den som uppträder, gånger (kvaliteten − mottagning)
  mottagning: 0.5, // under den här kvaliteten var framträdandet dåligt: publiken tycker sämre om dem på scenen, och berättelsen säger det (framber.ts)
  ovning: 0.3, // övning i färdigheten per timme man uppträder
  sparas: 20, // så här många framträdanden sparas i s.framtradanden
  slit: 0.03, // instrumentet slits så här mycket per framträdande (steg 4.3.2.2)
  // budskapen (steg 4.3.2.3): hur gärna den som uppträder väljer vart och ett: om en person efter det starkaste intrycket
  // (styrkan gånger budPerson), om ledaren efter relationen (|op| / 100 gånger budStyre) och om tron efter tron (styrkan / 100 gånger budTro)
  budPerson: 1, budStyre: 1.5, budTro: 1,
  rykte: 0.8, // ... om en person: var och en som lyssnar hör ryktet med chansen rykte × kvaliteten (rykten.ts)
  styre: 4, // ... om ledaren: publiken tycker så här mycket bättre (hyllning) eller sämre (hån) om ledaren, gånger kvaliteten
  hanOp: 10, // den som hånar ledaren: ledaren tycker så här mycket sämre om hen
  // beställda framträdanden (steg 4.3.2.4): ledaren betalar den som ska uppträda med en hel sak ur sin egen egendom för att
  // framträdandet hyllar hen. Chansen är bestall × (1 − legitimiteten); den som uppträder tackar ja om hen tycker minst
  // bestallOp om ledaren, och tycker sedan bestallTack bättre om hen
  bestall: 0.5, bestallOp: -20, bestallTack: 3,
  hanTro: 8, // ... hånar gudarna (steg 10.3.22): en troende som hör får så här mycket svagare tro, gånger kvaliteten, och tycker styre gånger kvaliteten sämre om den som hånar
  tro: 40, // ... om tron: framträdandet övertygar som så här många samtal, gånger kvaliteten (predika i religion.ts)
  // föreläsningens ämne (steg 10.6.9): en teknik på nivå 1 eller 2 eller en färdighet där åhöraren ligger minst kunskapGap under
  // föreläsaren. Åhörarna kommer framåt utan slump som lar lyckade samtal per timme, gånger kvaliteten: i tekniken
  // TEKTAL.larFramsteg × larTakt (larBas + intelligens / 20) per samtal, lika mycket som i teach (teknik.ts), i färdigheten larSkill per samtal, aldrig förbi föreläsaren minus kunskapGap
  lar: 4, kunskapGap: 2, larSkill: 0.25,
});
// ---------- föreläsningens ämne (steg 10.6.9) ----------
export type FramLar = { tek: string } | { skill: Skill };
const kanLara = (s: State, q: Person) => !q.gast && alive(q) && ageOf(q, s.now) >= ALDER.lar;
// kan q lära sig ämnet x av p
export function larAv(p: Person, q: Person, x: FramLar) {
  if ('tek' in x) { const t = TEK[x.tek]; return !knows(q, t.id) && t.krav.every(k => knows(q, k)); }
  return q.skill[x.skill] < p.skill[x.skill] - FRAM.kunskapGap;
}
// ämnet: det som flest i byn saknar och kan lära sig av p, en teknik före en färdighet när de är lika många; inget om ingen kan lära sig något
export function forelasAmne(s: State, p: Person): FramLar | undefined {
  const folk = s.people.filter(q => q !== p && kanLara(s, q));
  let bast: FramLar | undefined, n = 0;
  const prova = (x: FramLar) => { const m = folk.filter(q => larAv(p, q, x)).length; if (m > n) { n = m; bast = x; } };
  for (const t of TEKNIK) if (t.niva <= TEKTAL.larNiva && knows(p, t.id)) prova({ tek: t.id });
  for (const k of SKILLS) if (k !== 'narstrid' && k !== 'traff') prova({ skill: k });
  return bast;
}
const larText = (x: FramLar) => 'tek' in x ? `hur man kan ${goraUtan(TEK[x.tek])}` : SKILL_NAMES[x.skill].toLowerCase();
// en åhörare b kommer framåt i ämnet: h timmar föreläsning med kvaliteten q. Sant när b lärde sig tekniken klart
function forelasLar(s: State, p: Person, b: Person, x: FramLar, h: number, q: number) {
  if (!kanLara(s, b) || !larAv(p, b, x)) return false;
  const n = FRAM.lar * h * q; // lika många lyckade samtal
  if ('skill' in x) { ova(s, b, x.skill, n * FRAM.larSkill, p.skill[x.skill] - FRAM.kunskapGap); count(s, 'forelasSkill'); return false; } // genom ova, så att den som når mästarens nivå blir mästare (steg 16.3.38)
  const t = TEK[x.tek];
  b.tek ??= {}; b.tek[t.id] = Math.min(1, (b.tek[t.id] ?? 0) + n * TEKTAL.larFramsteg * larTakt(s, b)); count(s, 'forelasTek');
  if (b.tek[t.id]! < 1) return false;
  learn(s, b, t, p, 'forelasning'); return true;
}

// framträdandet som pågår: formen, den som uppträder, när det kallades (task.ref), började (borjar, efter väntan) och slutar,
// de som ville lyssna vid kallelsen (lista), publiken som varit där och texten
export interface Fram { lar?: FramLar; k: string; p: number; start: number; borjar?: number; igang?: true; lista?: number[]; slut: number; publik: number[]; grupp?: FramMed[]; text: string; da?: string; amne?: string; inst?: string; scen?: number; bud?: Bud; om?: number; omNamn?: string; ik?: IntryckTyp; betalt?: string; kyrka?: string; gud?: number; ver?: number; best?: number } // best = den som beställde ett minne om en annan person (steg 10.7.30) // ver = gärningens version i ett minne om en person, räknad en gång (steg 10.4.11) // betalt = saken ledaren betalade med (steg 4.3.2.4) // bud = budskapet, om = vem det handlar om (personen eller ledaren), ik = intrycket // inst = instrumentet, scen = stationen där det sker
export interface FramMinne { t: number; k: string; p: number; namn: string; text: string; n: number; q: number; inst?: string; bud?: Bud; betalt?: string; kyrka?: string; /* kyrkan som betalade (steg 10.7.18), och betalt är då vad den gav */ bestallt?: string; /* den som beställde minnet (steg 10.7.30) */ hanad?: string[]; scen?: number // scen = stationen (steg 9.2.67)
  // redogörelsen (steg 5.4.7.1), sparad när det händer: numret (raden i loggen och notisen pekar hit), publiken med vad var och
  // en tyckte om den som uppträdde före och efter (r0, r1) och om ledaren (l0, l1, efter en hyllning eller ett hån), glädjen
  // (tanken i humöret), de som fick höra ryktet, de som tron övertygade, ledaren (namnet när budskapet gällde ledaren) och
  // om ingen kom (inget)
  nr?: number; grupp?: { id: number; namn: string; inst?: string }[]; amne?: string; lart?: string[]; publik?: FramLyss[]; glad?: number; rykte?: string[]; tro?: string[]; ledare?: string; om?: string; inget?: true; vrid?: 1 | -1; vuxna?: number } // vrid: gärningen gjordes större (1) eller tonades ned (-1), steg 10.4.11; vuxna = byns vuxna då, så att texten vet hur stor del som kom (steg 15.1.116)
export interface FramMed { id: number; inst?: string } // en medspelare på scenen och instrumentet hen spelar (steg 10.7.11)
export interface FramLyss { id: number; namn: string; r0: number; r1: number; l0?: number; l1?: number }

// kvällen: tolv timmar bakåt, så att kvällen och natten efter hör till samma dygn
const kvall = (t: number) => Math.floor((t - 12 * HOUR) / DAY);
// kvaliteten: färdigheten och karisman, 0 till 2
export const framKval = (s: State, p: Person) => (p.skill[FRAM_SKILL] * (p.sinnen ?? 1) + stat(p, 'karisma', s.now)) / 20; // skaldskapet och karisman sjunker med hörseln och talet (steg 8.2.2)
// det den som uppträder minns starkast om en annan, helst en död, och hur starkt
function starkast(s: State, p: Person) {
  let bast: Intryck | undefined, b = 0;
  for (const e of p.intryck ?? []) {
    const q = s.people.find(x => x.id === e.om), dod = !q || !alive(q), v = e.v * (dod ? 2 : 1) * kandVikt(s, e.om); // den byn minns väljs oftare (steg 10.6.14)
    if (e.om === p.id || v <= b) continue;
    b = v; bast = e;
  }
  return bast && { e: bast, v: b * bast.c };
}
// texten om intrycket e: "om Åsa, som var generös"
function intryckAmne(s: State, p: Person, e: Intryck) {
  const d = INTRYCK[e.k];
  return `${e.namn}, som ${s.people.some(x => x.id !== p.id && x.name === e.namn && alive(x)) ? 'är' : 'var'} ${d.som ?? d.namn}`;
}
function minneAmne(s: State, p: Person) {
  const b = starkast(s, p);
  return b && intryckAmne(s, p, b.e);
}

// ---------- budskapen (steg 4.3.2.3) ----------
// vad framträdandet vill säga, när ingen beställt något: den som uppträder väljer efter sina egna intryck och sin tro. vikt = hur
// gärna (0 = inte), amne = texten till {amne}, verkan = vad det gör med var och en som lyssnade (q = kvaliteten, med karisman)
const liten = (t: string) => t[0]!.toLowerCase() + t.slice(1);
export type Bud = 'person' | 'hylla' | 'hana' | 'tro' | 'hanaGud';
interface BudDef { namn: string; vikt: (s: State, p: Person, x: BudLage) => number; amne: (s: State, p: Person, x: BudLage) => string; verkan: (s: State, p: Person, b: Person, q: number, f: Fram) => boolean | void } // verkan: sant när ryktet spreds
interface BudLage { e?: Intryck; ev: number; l?: Person; op: number; gud?: Tro; gudOp?: number } // gud = tron p tycker sämst om (inte p:s egen), gudOp = vad p i snitt tycker om dess troende
// det tillåtna hånet: 1 = fritt, 0 = förbjudet av ledaren (påbudet Hån, styre.ts)
export const hanTillat = (s: State) => s.styre?.hanForbud ? 0 : (1 + pabud(s, 'han')) / 2; // ett förbud är ett förbud (steg 8.3.13)
// publikens relation till ledaren ändras med d
function stod(s: State, b: Person, l: Person | undefined, d: number) {
  if (!l || b === l) return;
  const r = getRel(s, b, l);
  r.op = clamp(r.op + d, -100, 100);
}
export const BUDSKAP: Record<Bud, BudDef> = {
  person: { namn: 'Om en person', vikt: (_s, _p, x) => x.e ? x.ev * FRAM.budPerson : 0, amne: (s, p, x) => intryckAmne(s, p, x.e!),
    verkan: (s, p, b, q, f) => { const e = intryckOm(p, f.om!, f.ik); if (e && e.om !== b.id && rnd(s, 'fram', b) < FRAM.rykte * q) { beratta(s, p, b, e, getRel(s, p, b), f.ver); paminn(s, b, e.om, e.bev); return true; } } },
  hylla: { namn: 'Hyllar ledaren', vikt: (_s, _p, x) => x.l && x.op > 0 ? x.op / 100 * FRAM.budStyre : 0, amne: (_s, _p, x) => `${x.l!.name}, som leder byn väl`,
    verkan: (s, _p, b, q, f) => stod(s, b, byId(s, f.om!), FRAM.styre * q) },
  hana: { namn: 'Hånar ledaren', vikt: (s, _p, x) => x.l && x.op < 0 ? -x.op / 100 * FRAM.budStyre * hanTillat(s) : 0, amne: (_s, _p, x) => `${x.l!.name}, som tror sig vara förmer än de andra`,
    verkan: (s, _p, b, q, f) => stod(s, b, byId(s, f.om!), -FRAM.styre * q) },
  tro: { namn: 'Om tron', vikt: (s, p) => troOf(s, p.tro) ? (p.troStyrka ?? 0) / 100 * FRAM.budTro : 0, amne: (s, p) => { const tr = troOf(s, p.tro)!; return `${liten(tr.bakom)}, som vill ${tr.vill}`; },
    verkan: (s, p, b, q) => predika(s, p, b, getRel(s, p, b), 'berättelse', FRAM.tro * q) },
  // hånar gudarna (steg 10.3.22): den som inte delar en tro och tycker illa om dess troende. Den som följer budet ingen hånar gudarna väljer det inte
  hanaGud: { namn: 'Hånar gudarna', vikt: (s, p, x) => x.gud && (x.gudOp ?? 0) < 0 && !budHindrar(s, p, 'ingenHan') ? -(x.gudOp ?? 0) / 100 * FRAM.budTro : 0,
    amne: (s, _p, x) => `gudarna i ${liten(troNamn(x.gud!, s))}`,
    verkan: (s, p, b, q, f) => { if (b.tro === undefined || b.tro !== f.gud) return; b.troStyrka = Math.max(0, (b.troStyrka ?? 0) - FRAM.hanTro * q); stod(s, b, p, -FRAM.styre * q); return true; } },
};
const BUD_LIST = Object.keys(BUDSKAP) as Bud[];
// budskapet p väljer till formen d, eller inget (formen bär inget, eller p har inget att säga)
function budVal(s: State, p: Person, d: FramDef) {
  if (!d.bud) return undefined;
  const b = starkast(s, p), l = ledareOf(s), x: BudLage = { e: b?.e, ev: b?.v ?? 0, l: l && l !== p ? l : undefined, op: l && l !== p ? getRel(s, p, l).op : 0 };
  for (const tr of s.tron ?? []) { // tron p tycker sämst om: snittet av vad p tycker om dess troende
    if (tr.id === p.tro) continue;
    const t = troende(s, tr).filter(q => q !== p);
    if (!t.length) continue;
    const op = t.reduce((a, q) => a + (s.rels[relKey(p.id, q.id)]?.op ?? 0), 0) / t.length;
    if (op < (x.gudOp ?? 0)) { x.gud = tr; x.gudOp = op; }
  }
  const w = BUD_LIST.map(k => Math.max(0, BUDSKAP[k].vikt(s, p, x))), sum = w.reduce((a, v) => a + v, 0);
  if (sum <= 0) return undefined;
  let r = rnd(s, 'fram', p) * sum, i = 0;
  while (i < w.length - 1 && r >= w[i]!) { r -= w[i]!; i++; }
  const k = BUD_LIST[i]!;
  return { k, amne: BUDSKAP[k].amne(s, p, x), om: k === 'person' ? x.e!.om : k === 'tro' || k === 'hanaGud' ? undefined : x.l!.id, ...(k === 'person' ? { omNamn: x.e!.namn } : {}), ik: k === 'person' ? x.e!.k : undefined, gud: k === 'hanaGud' ? x.gud!.id : undefined };
}
// ---------- beställda framträdanden (steg 4.3.2.4) ----------
// saken ledaren l kan betala med: hel, ledig (ingen har den i handen eller bär den, den står inte vid en station) och den
// minst värda av dem, så att ledaren inte ger bort det bästa
export function betalning(s: State, l: Person): Ting | undefined { // ledarens minst värda lediga sak (också tävlingens pris, steg 10.7.20)
  let best: Ting | undefined, bv = Infinity;
  for (const t of tingOf(s)) {
    if (t.agare !== l.id || t.halv || t.hos !== undefined || t.krok !== undefined || t.lass !== undefined || t.vid !== undefined || t.bar !== undefined || t.c < 1 || annansI(t) || !tingNas(s, t)) continue;
    const v = tingVarde(t);
    if (v > 0 && v < bv) { bv = v; best = t; }
  }
  return best;
}
// ---------- beställda minnen (steg 10.7.30) ----------
// beställaren b väljer det minne hos p som b själv har starkast åsikt om (inte om p eller b), och väger det mot det andra
// budskapet (alt) med budskapens vikter: minnet väger åsiktens styrka / 100 gånger hur säker p är, gånger budPerson
function bestallMinne(s: State, p: Person, b: Person, alt: number): Intryck | undefined {
  let bast: Intryck | undefined, bv = 0;
  for (const e of p.intryck ?? []) {
    if (e.om === p.id || e.om === b.id) continue;
    const v = Math.abs(asiktOm(s, b, e.om)) / 100 * e.c;
    if (v > bv) { bv = v; bast = e; }
  }
  if (!bast) return undefined;
  const w = bv * FRAM.budPerson;
  return rnd(s, 'fram', b) * (w + alt) < w ? bast : undefined;
}
const personBud = (s: State, p: Person, e: Intryck) => ({ k: 'person' as Bud, amne: intryckAmne(s, p, e), om: e.om, omNamn: e.namn, ik: e.k as IntryckTyp | undefined });
// ledarens erbjudande (steg 16.3.65): saken ledaren vill betala p med för ett framträdande (formen d bär ett budskap), utan att
// något flyttas och utan logg, tanke eller statistik. Samma regel som Tävlingen: ledarens minst värda lediga sak (betalning)
function ledarBud(s: State, p: Person, d: FramDef): { l: Person; t: Ting } | undefined {
  const l = ledareOf(s);
  if (!d.bud || !l || l === p || isSick(l, s.now) || getRel(s, p, l).op < FRAM.bestallOp) return undefined;
  if (rnd(s, 'fram', l) >= FRAM.bestall * (1 - legitimitet(s).v)) return undefined;
  const t = betalning(s, l);
  return t ? { l, t } : undefined;
}
// p har valt ledarens bud: saken flyttas, och budskapet blir en hyllning eller ett minne om en annan person som ledaren har en
// stark åsikt om (steg 10.7.30)
function bestall(s: State, p: Person, { l, t }: { l: Person; t: Ting }) {
  t.agare = p.id;
  const namn = (SAKER[t.k]?.namn ?? t.k).toLowerCase(), en = enEtt(t.k), r = getRel(s, p, l);
  r.op = clamp(r.op + FRAM.bestallTack, -100, 100);
  count(s, 'framBestalld');
  const e = bestallMinne(s, p, l, FRAM.budStyre); // ledaren tycker fullt om sig själv: hyllningen väger budStyre
  if (e) {
    count(s, 'framBestalltMinne');
    tanke(p, 'fickForBerattelse', s.now, { en, sak: namn, namn: l.name, om: e.namn });
    log(s, `${l.name} gav ${p.name} ${en} ${namn} för ett framträdande om ${e.namn}.`, 'rel', [l.id, p.id]);
    return { ...personBud(s, p, e), gud: undefined, betalt: t.k, best: l.id };
  }
  tanke(p, 'fickForHyllning', s.now, { en, sak: namn, namn: l.name, honom: honom(l) });
  log(s, `${l.name} gav ${p.name} ${en} ${namn} för ett framträdande som hyllar ${l.name}.`, 'rel', [l.id, p.id]);
  const x: BudLage = { ev: 0, l, op: r.op };
  return { k: 'hylla' as Bud, amne: BUDSKAP.hylla.amne(s, p, x), om: l.id, ik: undefined, betalt: t.k };
}
// ---------- kyrkans framträdanden (steg 10.7.18) ----------
// har den troendes kyrka lagt undan saker för ett framträdande, och formen bär ett budskap, betalar kyrkan. Budskapet sprider
// tron, eller minnet av en död troende om det var det p ville säga
type BudVal = NonNullable<ReturnType<typeof budVal>>;
function kyrkBud(s: State, p: Person, d: FramDef, b: BudVal | undefined) {
  if (!d.bud || !troOf(s, p.tro)?.framPris) return b;
  const bet = kyrkFram(s, p);
  if (!bet) return b;
  const dodTroende = b?.k === 'person' && (() => { const q = s.people.find(x => x.id === b.om); return !!q && !alive(q) && q.tro === bet.tro.id; })();
  // prästen talar för kyrkan och kan beställa minnet av någon hen har en stark åsikt om, vägt mot tron (steg 10.7.30)
  const pr = dodTroende ? undefined : prastOf(s, bet.tro), e = pr && pr !== p ? bestallMinne(s, p, pr, (pr.troStyrka ?? 0) / 100 * FRAM.budTro) : undefined;
  const bud: BudVal & { best?: number } = e ? { ...personBud(s, p, e), gud: undefined, best: pr!.id } : b && (b.k === 'tro' || dodTroende) ? b : { k: 'tro', amne: BUDSKAP.tro.amne(s, p, { ev: 0, op: 0 }), om: undefined, ik: undefined, gud: undefined };
  if (e) count(s, 'framBestalltMinne');
  const vad = antal(bet.n, bet.k), namn = troNamn(bet.tro, s);
  tanke(p, 'fickForTro', s.now, { vad, namn });
  log(s, `${namn} gav ${p.name} ${vad} för ett framträdande ${bud.k === 'tro' ? 'om tron' : `om ${bud.amne}`}.`, 'rel', [p.id]);
  return { ...bud, betalt: vad, kyrka: namn };
}
// framträdandet som pågår: den som leder lever och har det som sin uppgift. Dör hen eller avbryts, är det slut, och
// publiken och medspelarna går (fynd 347)
function framLeds(s: State) {
  const f = s.fram;
  if (!f) return undefined;
  const p = byId(s, f.p);
  if (p && alive(p) && (p.task?.act === 'upptrada' && p.task.ref === f.start || f.start === s.now)) return f; // den som just kallat har inte uppgiften än
  s.fram = undefined;
  return undefined;
}
// framträdandet som går att lyssna på
export function framOppen(s: State) {
  const f = framLeds(s); // det som är slut ligger kvar tills den som uppträdde är klar (upptradaKlar)
  return f && s.now < f.slut - FRAM.sent * MIN ? f : undefined;
}
// scenen (steg 4.3.2.2): en färdig scen, när det inte är kallt eller regnar (då är man vid elden eller inne som förut)
export function scenen(s: State) {
  // en scen inne i en sal (gillesalen, steg 7.2.7) går också när det är kallt eller regnar
  const sc = stationerOf(s).filter(t => t.k === 'scen' && isKlar(t)), inne = sc.find(t => t.inne);
  return inne ?? (nederbord(s) || coldOf(temperature(s)) > 0 ? undefined : sc[0]);
}
// instrumenten som ligger vid scenen, det som ger mest glädje först
const instrumentVid = (s: State, sc: Station) => Object.keys(INSTRUMENT).filter(k => redskapVid(s, sc, k).length).sort((a, b) => INSTRUMENT[b].kval - INSTRUMENT[a].kval);
// instrumentet till formen d: en form som sjungs behöver ett man kan sjunga till
const instrumentFor = (d: FramDef, inst: string[]) => inst.find(k => !d.sjungs || INSTRUMENT[k].sang);
// p uppträder i sitt arbete (vanan, DELA.yrke som för recepten i bruket) med en form som kan spelas på instrumentet k: instrumentets
// bruk (BRUK_INSTRUMENT i behov.ts, steg 16.3.96)
export const spelarPa = (s: State, p: Person, k: string) => ageOf(p, s.now) >= ALDER.vuxen && habitShare(p, ['upptrada']) > DELA.yrke && FRAMTRADANDEN.some(d => d.instrument && racker(p, d) && !!instrumentFor(d, [k]));
// formerna den som uppträder kan: färdigheten räcker, och ett instrument finns vid scenen när formen behöver ett
// en form som lär ut något (larAmne) bara med ett ämne (steg 10.6.9)
const racker = (p: Person, d: FramDef) => (d.min ?? 0) <= p.skill[FRAM_SKILL];
const kan = (p: Person, inst: string[], lar?: FramLar) => FRAMTRADANDEN.filter(d => racker(p, d) && (!d.instrument || !!instrumentFor(d, inst)) && (!d.larAmne || !!lar));

// kan q avbryta det hen gör för att gå och lyssna: vaken, kan gå, och gör inget som inte ens ett larm avbryter (vakten, vården,
// förlossningen, striden)
const SOVER = new Set<string>(['sova', 'vila', 'badd']); // på kvällen och natten är den som vilar i sängen den som sover
// den som kan komma och lyssna: inte den som sover, och inte den som sitter i fängelset (steg 16.1.151)
const kanKomma = (q: Person) => alive(q) && kanGa(q) && !q.fange && !(q.task && (SOVER.has(q.task.act) || ACTS[q.task.act]?.fortsatter?.length));
// på kvällen (fritiden i val.ts, steg 10.7.9): p vill uppträda och kallar. Hen väljer form, instrument och budskap, går till
// scenen eller elden och väntar FRAM.vanta minuter. De som vill lyssna avbryter det de gör och går dit (lyssnaVal)
// lusten att uppträda nu (steg 13.8.8): vikten för raden framtradande i kvällens dragning i FRITID (val.ts). En vuxen som inte
// är sjuk, på kvällen mellan FRAM.fran och FRAM.till, en gång per kväll i byn; på festdagen oftare (steg 10.7.19)
export function framVikt(s: State, p: Person) {
  const h = hourOf(s.now);
  if (s.fram && s.now < s.fram.slut || ageOf(p, s.now) < ALDER.vuxen || h < FRAM.fran || h >= FRAM.till || s.framKvall === kvall(s.now) || isSick(p, s.now)) return 0;
  return FRAM.vilja * framKval(s, p) * (festNu(s) ? FEST.lust : 1);
}
export function framVal(s: State, p: Person): { act: 'upptrada'; why: string; dur: number; ref: number; tool: string; spot?: { x: number; y: number } } | undefined {
  if (!framVikt(s, p)) return undefined;
  const sc0 = scenen(s), sc = sc0 && gangKrok.nar(s, p, { act: 'upptrada' }, vidStation(sc0)) ? sc0 : undefined, inst = sc ? instrumentVid(s, sc) : []; // en scen hen inte når är ingen scen för hen (steg 16.3.494)
  const lar = FRAMTRADANDEN.some(d => d.larAmne && racker(p, d)) ? forelasAmne(s, p) : undefined, former = kan(p, inst, lar);
  if (!former.length) return undefined;
  const d = former[Math.floor(rnd(s, 'fram', p) * former.length)], i = d.instrument ? instrumentFor(d, inst) : undefined;
  const start = s.now, borjar = start + FRAM.vanta * MIN, slut = borjar + (FRAM.minuter + rnd(s, 'fram', p) * FRAM.spann) * MIN;
  // erbjuder både ledaren och kyrkan betalning tar p det som är värt mest för hen själv, med samma mått som ett byte (vardeAv),
  // och först då flyttas saken och följderna görs för det valda budet (steg 16.3.65)
  const lb = ledarBud(s, p, d), kb = d.bud ? kyrkErbjuder(s, p) : undefined, P = lb && kb ? personPart(s, p) : undefined;
  const ledarensVal = !!lb && (!kb || vardeAv({ k: lb.t.k, n: 1, t: lb.t }, P!, true) >= kb.n * vardeAv({ k: kb.k, n: kb.n }, P!, true));
  const bud = ledarensVal ? bestall(s, p, lb!) : kyrkBud(s, p, d, budVal(s, p, d));
  const amne = bud?.amne ?? (d.larAmne && lar ? larText(lar) : AMNE[d.amne](s, p));
  const fyll = (x: string) => x.replace('{namn}', p.name).replace('{hen}', p.sex === 'k' ? 'hon' : 'han').replace('{amne}', amne).replace('{inst}', i ? INSTRUMENT[i].ord : '');
  const text = fyll(d.text);
  // vid kallelsen avgör var och en som är gammal nog att hjälpa till, en gång, om hen vill lyssna
  let lista = living(s).filter(q => q !== p && !q.gast && ageOf(q, s.now) >= ALDER.hjalper && rnd(s, 'fram', q) < FRAM.med * (1 + FRAM.medTycke * getRel(s, q, p).op / 100) && gangKrok.nar(s, q, { act: 'lyssna' }, sc ? vidStation(sc) : p)).map(q => q.id); // och har en väg dit (steg 16.3.494)
  const grupp = gruppVal(s, d, lista, sc, i);
  if (grupp.length) lista = lista.filter(id => !grupp.some(g => g.id === id));
  s.fram = { ...(d.larAmne && lar ? { lar } : {}), k: d.id, p: p.id, start, borjar, lista, slut, publik: [], ...(grupp.length ? { grupp } : {}), text, da: fyll(d.da), amne, inst: i, scen: sc?.id, ...(bud ? { bud: bud.k, om: bud.om, ...((n => n ? { omNamn: n } : {})(('omNamn' in bud ? bud.omNamn as string | undefined : undefined) ?? (bud.om !== undefined ? byId(s, bud.om)?.name : undefined))), ik: bud.ik, ...('gud' in bud && bud.gud !== undefined ? { gud: bud.gud } : {}), ...('betalt' in bud ? { betalt: bud.betalt as string } : {}), ...('kyrka' in bud ? { kyrka: bud.kyrka as string } : {}), ...('best' in bud && bud.best !== undefined ? { best: bud.best as number } : {}) } : {}) };
  // ett minne om en person: versionen räknas en gång, så att alla som lyssnar får samma (steg 10.4.11)
  const e = bud?.k === 'person' ? intryckOm(p, bud.om!, bud.ik) : undefined;
  if (e) s.fram.ver = scenVersion(s, p, e, d.vrid ?? 1, s.fram.best !== undefined ? byId(s, s.fram.best) : undefined); // beställarens åsikt läggs till (steg 10.7.30)
  s.framKvall = kvall(start);
  count(s, 'framtradanden');
  // de som vill och kan, också medspelarna, väger framträdandet mot det de gör (kallelse.ts, steg 16.3.499) och går genom raden lyssna
  // under Tillfälle (lyssnaVal), nu eller när arbetet är klart; den som sover väcks inte
  const svar = fraga(s, [...lista, ...grupp.map(g => g.id)].map(id => byId(s, id)).filter((q): q is Person => !!q?.task && kanKomma(q)), 'lyssna'), nej = tackadeNej(svar);
  s.fram.lista = lista.filter(id => !nej.has(id));
  if (s.fram.grupp) { s.fram.grupp = grupp.filter(g => !nej.has(g.id)); if (!s.fram.grupp.length) delete s.fram.grupp; }
  svara(s, svar);
  return { act: 'upptrada', why: `${d.namn}: ${text}`, dur: borjar - start, ref: start, tool: d.id, spot: sc && vidStation(sc) }; // på scenen när byn har en
}
// gruppen (steg 10.7.11): bland de vuxna i listan som kan komma vill var och en, en gång, stå på scenen med chansen
// FRAM.gruppVilja gånger sin kvalitet. De bästa får platserna. Kräver formen egetInstrument (musiken) behöver var och en ett
// ledigt instrument vid scenen; annars (sången) spelar man ett ledigt instrument eller sjunger med
function gruppVal(s: State, d: FramDef, lista: number[], sc: Station | undefined, inst?: string): FramMed[] {
  if ((d.grupp ?? 1) < 2) return [];
  const pool = sc ? Object.keys(INSTRUMENT).flatMap(k => redskapVid(s, sc, k).map(() => k)) : [];
  if (inst) pool.splice(pool.indexOf(inst), 1);
  pool.sort((a, b) => INSTRUMENT[b].kval - INSTRUMENT[a].kval);
  const vill = lista.map(id => byId(s, id)).filter((q): q is Person => !!q && ageOf(q, s.now) >= ALDER.vuxen && !isSick(q, s.now) && kanKomma(q) && rnd(s, 'fram', q) < FRAM.gruppVilja * framKval(s, q))
    .sort((a, b) => framKval(s, b) - framKval(s, a));
  const ut: FramMed[] = [];
  for (const q of vill) {
    if (ut.length >= d.grupp! - 1) break;
    const k = d.instrument ? pool.shift() : undefined;
    if (d.egetInstrument && !k) break; // inget instrument kvar att spela på
    ut.push({ id: q.id, ...(k ? { inst: k } : {}) });
  }
  return ut;
}
// platsen för medspelare j: på rad bredvid den som leder, växelvis åt höger och vänster
function radPlats(s: State, u: { x: number; y: number }, j: number) {
  const x = u.x + (Math.floor(j / 2) + 1) * 0.9 * (j % 2 ? -1 : 1);
  return blocked(s, x, u.y) ? freeNear(s, Math.floor(x), Math.floor(u.y)) : { x, y: u.y };
}
// alla på scenen: den som leder och medspelarna som är kvar
const paScenen = (s: State, p: Person, f: Fram) => [p, ...(f.grupp ?? []).map(g => byId(s, g.id)).filter((q): q is Person => !!q && alive(q))];
const namnPa = (s: State, p: Person, f: Fram) => och(paScenen(s, p, f).map(q => q.name));
// var publiken sitter: står scenen i en sal sprids de på rummets rutor, står den ute sitter de framför den (aldrig bakom en
// vägg), och utan scen där man berättar (plats, spotFor i val.ts)
// den som lyssnar sätter sig på en ledig plats nära sin plats i publiken (vilPlats i mobler.ts, steg 13.8.18)
const publikPlats = (s: State, f: Fram, q: Person, plats: (q: Person) => { x: number; y: number }) => { const u = publikRuta(s, f, q, plats); return sittAt(s, u.x, u.y) ? u : moblerKrok.vilPlats(s, q, u) ?? u; };
function publikRuta(s: State, f: Fram, q: Person, plats: (q: Person) => { x: number; y: number }) {
  const sc = f.scen !== undefined ? stationById(s, f.scen) : undefined;
  if (!sc) { const u = plats(q); return blocked(s, u.x, u.y) ? freeNear(s, Math.floor(u.x), Math.floor(u.y)) : u; }
  const { w, h } = storlekAv(sc), rum = roomAt(s, sc.x + w / 2, sc.y + h / 2), fram = vidStation(sc);
  const ledig = (x: number, y: number) => inMap(x, y) && !blocked(s, x + 0.5, y + 0.5) && !(x >= sc.x && x < sc.x + w && y >= sc.y && y < sc.y + h) && !(x === Math.floor(fram.x) && y === Math.floor(fram.y));
  const rutor: number[] = [];
  if (rum) { for (const i of rum.tiles) if (ledig(i % W, Math.floor(i / W))) rutor.push(i); }
  else for (let y = sc.y + h + 1; y <= sc.y + h + 3; y++) for (let x = sc.x - 1; x <= sc.x + w; x++) if (ledig(x, y) && !roomAt(s, x + 0.5, y + 0.5)) rutor.push(y * W + x);
  if (!rutor.length) return freeNear(s, Math.floor(fram.x), Math.floor(fram.y) + 1);
  const i = rutor[(q.id * 7919) % rutor.length]!;
  return { x: i % W + 0.3 + (q.id * 13 % 5) / 10, y: Math.floor(i / W) + 0.5 };
}
// nivån Tillfälle (val.ts, steg 10.7.9): den som ville lyssna vid kallelsen går dit, också om hen vaknar (är utvilad) medan
// det är tillräckligt mycket kvar
// framträdandet som Tillfälle (steg 16.3.86): fönstret är från kallelsen tills ingen ny går dit (FRAM.sent före slutet), och
// på spel står festens storlek: de som ville lyssna och de som uppträder mot byn; för en medspelare står allt på spel (1), och hen
// ska stå på scenen när det börjar
export function lyssnaFonster(s: State, p: Person): Fonster | undefined {
  const f = framOppen(s);
  if (!f || p.rest < KROPP.trottNatt) return undefined;
  const med = f.grupp?.some(g => g.id === p.id);
  if (!med && !f.lista?.includes(p.id)) return undefined;
  const n = (f.lista?.length ?? 0) + (f.grupp?.length ?? 0) + 1;
  return { spel: med ? 1 : Math.min(1, n / Math.max(1, living(s).length)), fran: f.start, till: med && f.borjar !== undefined ? f.borjar : f.slut - FRAM.sent * MIN };
}
export function lyssnaVal(s: State, p: Person, plats: (q: Person) => { x: number; y: number }) {
  const f = framOppen(s);
  if (!f || p.rest < KROPP.trottNatt) return undefined; // den som är trött sover vidare
  const d = FRAM_AV[f.k]!, vem = byId(s, f.p), j = f.grupp?.findIndex(g => g.id === p.id) ?? -1;
  // en medspelare (steg 10.7.11) går till scenen och ställer sig på rad bredvid den som leder
  if (j >= 0) {
    if (p.task?.act === 'upptrada' && p.task.ref === f.start) return undefined;
    const sc = f.scen !== undefined ? stationById(s, f.scen) : undefined, spot = sc ? vidStation(sc) : vem && plats(vem);
    return { act: 'upptrada' as const, why: `${d.namn} med ${vem?.name ?? 'någon'}`, dur: f.slut - s.now, ref: f.start, tool: f.k, spot: spot ? radPlats(s, spot, j) : { x: p.x, y: p.y } };
  }
  if (!f.lista?.includes(p.id) || p.task?.act === 'lyssna' && p.task.ref === f.start) return undefined;
  return { act: 'lyssna' as const, why: `Lyssnar på ${gen(vem?.name ?? 'någon')} ${d.namn.toLowerCase()}`, dur: f.slut - s.now, ref: f.start, tool: f.k, spot: publikPlats(s, f, p, plats) };
}
// brådskan i arbetsordningen: stiger under väntan, som hos handlaren
// medan man uppträder (MEDAN i steg.ts): övning, och de som lyssnar räknas till publiken
export function upptradaSteg(s: State, p: Person, t: Task, dtSec: number) {
  const f = framLeds(s);
  if (!f || f.start !== t.ref || f.p !== p.id && !f.grupp?.some(g => g.id === p.id)) { t.until = Math.min(t.until, s.now); return; }
  if (!f.igang) return; // väntar på publiken
  const h = dtSec / HOUR_S;
  ova(s, p, FRAM_SKILL, FRAM.ovning * h);
  t.prog = (t.prog ?? 0) + h;
  if (f.p !== p.id) return; // publiken räknas av den som leder
  for (const q of s.people) if (alive(q) && q.task?.act === 'lyssna' && q.task.ref === f.start && q.task.phase === 'do' && !f.publik.includes(q.id)) f.publik.push(q.id);
}
// medan man lyssnar: slutar den som uppträder, går man därifrån
export function lyssnaSteg(s: State, _p: Person, t: Task) {
  const f = framLeds(s);
  if (!f || f.start !== t.ref) t.until = Math.min(t.until, s.now);
}
// när väntan är slut (KLAR i steg.ts): sitter någon och lyssnar börjar framträdandet, annars ställs det in. När det är slut:
// glädjen hos publiken, vad de tycker om den som uppträdde, och texten
// det minnet av ett framträdande har gemensamt, också när ingen kom (fynd 172)
const minneAv = (p: Person, f: Fram, text: string, n: number) => ({ t: f.start, k: f.k, p: p.id, namn: p.name, text, n, inst: f.inst, bud: f.bud, betalt: f.betalt, ...(f.kyrka ? { kyrka: f.kyrka } : {}), amne: f.amne, ...(f.scen !== undefined ? { scen: f.scen } : {}) });
export function upptradaKlar(s: State, p: Person, t: Task) {
  const f = s.fram;
  if (!f || f.start !== t.ref || f.p !== p.id) return;
  if (!f.igang && f.borjar !== undefined) {
    const sitter = living(s).filter(q => q.task?.act === 'lyssna' && q.task.ref === f.start && q.task.phase === 'do');
    if (sitter.length) {
      const sen = Math.max(0, s.now - f.borjar); // kom den som uppträder sent, börjar det nu och varar lika länge
      f.igang = true; f.borjar += sen; f.slut += sen; t.until = f.slut;
      // bara de medspelare som står på scenen när det börjar räknas (steg 10.7.11)
      if (f.grupp) { f.grupp = f.grupp.filter(g => { const q = byId(s, g.id); return !!q && q.task?.act === 'upptrada' && q.task.ref === f.start && q.task.phase === 'do'; }); if (!f.grupp.length) delete f.grupp; }
      for (const q of living(s)) if ((q.task?.act === 'lyssna' || q.task?.act === 'upptrada') && q.task.ref === f.start) q.task.until = f.slut;
      return;
    }
    s.fram = undefined;
    count(s, 'framInstallt');
    tanke(p, 'ingenLyssnade', s.now, { v: -FRAM.ingen, tid: FRAM.gladjeTim * HOUR });
    framMinne(s, { ...minneAv(p, f, f.da ?? f.text, 0), q: 0, nr: s.framNr = (s.framNr ?? 0) + 1, publik: [], inget: true },
      `${p.name} skulle uppträda, men ingen kom och lyssnade.`);
    return;
  }
  const d = FRAM_AV[f.k], alla = paScenen(s, p, f), med = alla.slice(1), pub = f.publik.map(id => s.people.find(x => x.id === id)).filter((x): x is Person => !!x && alive(x));
  // kvaliteten (steg 10.7.11): den bästa i gruppen plus en del av de andras, gånger det bästa instrumentet som spelas
  const kv = alla.map(x => framKval(s, x)), bast = Math.max(...kv), inst = [f.inst, ...(f.grupp ?? []).filter(g => med.some(x => x.id === g.id)).map(g => g.inst)].filter((k): k is string => !!k);
  const q = (bast + FRAM.gruppDel * (kv.reduce((a, v) => a + v, 0) - bast)) * (inst.length ? Math.max(...inst.map(k => INSTRUMENT[k].kval)) : 1);
  s.fram = undefined;
  if (inst.length) slitInstrument(s, f, inst);
  const namn = namnPa(s, p, f);
  const om = f.om !== undefined ? byId(s, f.om) : undefined, ledd = f.bud === 'hylla' || f.bud === 'hana' ? om : undefined;
  const m: FramMinne = { ...minneAv(p, f, med.length ? fyllDa(d, namn, p, f) : f.da ?? f.text, pub.length),
    ...(med.length ? { grupp: med.map(x => ({ id: x.id, namn: x.name, ...(f.grupp?.find(g => g.id === x.id)?.inst ? { inst: f.grupp.find(g => g.id === x.id)!.inst } : {}) })) } : {}), q: Math.round(q * 100) / 100,
    nr: s.framNr = (s.framNr ?? 0) + 1, publik: [], vuxna: living(s).filter(x => ageOf(x, s.now) >= ALDER.vuxen).length, ...(om || f.omNamn ? { om: om?.name ?? f.omNamn } : {}), ...(ledd || (f.bud === 'hylla' || f.bud === 'hana') && f.omNamn ? { ledare: ledd?.name ?? f.omNamn } : {}), ...(f.best !== undefined ? { bestallt: byId(s, f.best)?.name ?? '' } : {}) };
  const e0 = f.ver !== undefined ? intryckOm(p, f.om!, f.ik) : undefined; // gjordes gärningen större eller tonades den ned (steg 10.4.11)
  if (e0 && Math.abs(f.ver! - e0.v) >= 0.01) m.vrid = f.ver! > e0.v ? 1 : -1;
  if (!pub.length) { // ingen kom (steg 5.4.7.1): redogörelsen säger det
    m.inget = true;
    framMinne(s, m, `${p.name} skulle uppträda, men ingen kom och lyssnade.`);
    return;
  }
  const dans = festNu(s) && !!d.instrument; // på festdagen dansar de som hör musik eller sång (steg 10.7.19)
  if (dans) count(s, 'festDans', pub.length);
  const glad = FRAM.gladje * d.kval * q * (dans ? FEST.dans : 1);
  m.glad = Math.round(glad * 100); // i hundradelar av humöret
  for (const b of pub) {
    const gv = { v: glad, tid: FRAM.gladjeTim * HOUR };
    upplev(s, b, 'fester'); // (steg 12.1.133)
    if (dans) tanke(b, 'dansade', s.now, { till: med.length ? namn : `${gen(p.name)} ${d.namn.toLowerCase()}`, ...gv });
    else tanke(b, 'lyssnade', s.now, { pa: med.length ? `${d.namn.toLowerCase()} av ${namn}` : `${gen(p.name)} ${d.namn.toLowerCase()}`, ...gv });
    const r = getRel(s, b, p), r0 = r.op, l0 = ledd && b !== ledd ? getRel(s, b, ledd).op : undefined, tro0 = b.tro;
    for (const x of alla) if (x !== b) { const rx = getRel(s, b, x); rx.op = clamp(rx.op + FRAM.op * (q - FRAM.mottagning), -100, 100); } // alla på scenen får mottagningen
    if (f.lar && forelasLar(s, p, b, f.lar, (f.slut - (f.borjar ?? f.start)) / HOUR, q)) (m.lart ??= []).push(b.name); // föreläsningen lär ut ämnet och inget annat (steg 10.6.9)
    const spred = f.bud ? BUDSKAP[f.bud].verkan(s, p, b, q, f) : undefined;
    const lyss: FramLyss = { id: b.id, namn: b.name, r0: Math.round(r0), r1: Math.round(getRel(s, b, p).op) };
    if (l0 !== undefined) { lyss.l0 = Math.round(l0); lyss.l1 = Math.round(getRel(s, b, ledd!).op); }
    m.publik!.push(lyss);
    if (spred && f.bud === 'hanaGud') (m.hanad ??= []).push(b.name);
    else if (spred) (m.rykte ??= []).push(b.name);
    if (f.bud === 'tro' && b.tro !== tro0 && b.tro === p.tro) (m.tro ??= []).push(b.name);
  }
  if (q >= FRAM.scenBra) handelse(s, p, 'scenBra', undefined, d.namn.toLowerCase()); else if (q <= FRAM.scenDalig) handelse(s, p, 'scenDalig', undefined, d.namn.toLowerCase()); // publikens mottagning (steg 12.1.134)
  // den som hånar ledaren får sämre relation med ledaren (steg 4.3.2.3)
  if (f.bud) count(s, 'framBud_' + f.bud);
  const l = f.bud === 'hana' ? byId(s, f.om!) : undefined;
  if (l && !s.styre?.hanForbud) laggFram(s, 'hanforbud', { led: l.id }, l); // efter ett hån lägger ledaren fram ett förbud (steg 8.3.13)
  for (const x of alla) {
    if (l && alive(l) && x !== l) { const r = getRel(s, l, x); r.op = clamp(r.op - FRAM.hanOp, -100, 100); }
    tanke(x, 'uppträdde', s.now, { antal: pub.length === 1 ? 'en' : tal(pub.length), v: FRAM.egen, tid: FRAM.gladjeTim * HOUR });
    gjort(s, x, 'upptradt');
  }
  count(s, 'framPublik', pub.length);
  if (med.length) count(s, 'framGrupp');
  festFram(s, p.name);
  if (m.lart) m.text += ` ${och(m.lart)} lärde sig klart.`;
  framMinne(s, m, m.text);
}
// framträdandet sparas (de senaste FRAM.sparas), och raden i loggen och notisen får dess nummer (steg 5.4.7.1)
function framMinne(s: State, m: FramMinne, text: string) {
  log(s, text, 'world', [m.p]).fram = m.nr;
  notis(s, 'fram', text, [m.p], undefined, { fram: m.nr });
  (s.framtradanden ??= []).push(m);
  if (s.framtradanden.length > FRAM.sparas) s.framtradanden.splice(0, s.framtradanden.length - FRAM.sparas);
}
// framträdandet med numret nr, om det finns kvar
export const framMinneAv = (s: State, nr: number) => s.framtradanden?.find(m => m.nr === nr);
// varje instrument som spelades slits en gång per framträdande, och går det sönder står det i loggen
function slitInstrument(s: State, f: Fram, kinds: string[]) {
  const sc = f.scen !== undefined ? stationById(s, f.scen) : undefined;
  if (!sc) return;
  const tagna = new Set<Ting>();
  for (const k of kinds) {
    const r = redskapVid(s, sc, k).filter(x => !tagna.has(x)).sort((a, b) => a.c - b.c)[0];
    if (!r) continue;
    tagna.add(r);
    r.c -= FRAM.slit / kvHaller(r);
    if (r.c > 1e-9) continue;
    s.ting = (s.ting ?? []).filter(x => x !== r);
    redskapSlitet(s, r.k); // det utslitna räknas som förbrukat (steg 10.11.9)
    const tr = SAKER[r.k]?.trasig;
    if (tr) { count(s, tr.stat); log(s, `${stor(antal(1, r.k))} på scenen gick sönder.`, 'world'); }
  }
}
// texten i dåtid med alla på scenen som den som uppträdde
function fyllDa(d: FramDef, namn: string, p: Person, f: Fram) {
  return d.da.replace('{namn}', namn).replace('{hen}', p.sex === 'k' ? 'hon' : 'han').replace('{amne}', f.amne ?? '').replace('{inst}', f.inst ? INSTRUMENT[f.inst].ord : '');
}
