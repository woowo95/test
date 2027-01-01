import { sakOrd } from './ord';
import { bynsMitt, omrade, utanforByn } from './omrade';
import { strandNu, vattenNu } from './sjo';
import { PLATS } from './plats';
import { byId, count, forstaGang, gjort, isParent, living, log, stat } from './folk';
import { delade, larFalt, loggBer } from './berattelser';
import { teach } from './teknik';
import { FANGST, FYND, type FyndId, Kind, type Lager, lagren, kvarDel, naraKvar, prospect, regrowOf, richness, sakerFor, somSaker, shoreOf, standAt, stoneDist, synsFor, synsOf, toppOf, vaxerAt } from './fynd';
import type { Act } from './handlingar';
import { getMap } from './karta';
import { groundOf, tileOf } from './mark';
import { KUNSKAPER, kn, learnK } from './kunskap';
import { clamp, clampI, pickViktat, rnd } from './slump';
import { ageIndex, lightLevel } from './tid';
import { DAY, H, HOUR, HOUR_S, Lardom, Person, Rel, State, T, Task, W, egen, tvaDelar, visning } from './typer';
import { IS, baraVidVak, isTunnhet, islagt } from './is';
import { FOREST } from './vag';
import { balans } from './balans';
import type { SamtalDef } from './samtal';
import { RELT, arBast, arMentor, lartUt } from './relationer';
import { smutsAvdrag, vattenSmuts } from './smuts';
import { bitAt } from './byggnad';
import { lognFaktor, skvaller } from './rykten';
import { delaVarsel } from './motgang';
import { prisKrok } from './klaner';
import { sakNamn } from './saker';
import { ORT, berattaOrt, describeOrt, ortBleknar } from './ort';

// ---------- balanstal (regel 8) ----------
// Lärdomar: hur många man minns, hur mycket man tror på dem, hur de sprids och hur fort de glöms. Värdet (v) mäts i det en
// rik plats ger (toppOf i fynd.ts) och säkerheten (c) går från 0 till 1. Hur nära ett område ligger lägret står i PLATS
export const MINNE = balans('minne', {
  prisNyhet: 2, // ett pris som är en nyhet väger så här mycket i samtalet (ett gammalt 1)
  max: 40, // så många lärdomar minns man högst; det minst säkra trängs undan. Så högt att glömskan styr och inte taket (steg 16.3.539)
  faraVikt: 2, // en rädsla, och minnet av högvattnet (steg 3.8.7), räknas så här många gånger så säker när det trängs undan ...
  vattenVikt: 2, // ... och vattnet, rent eller smutsigt (steg 9.9.5 och 10.2.42): man vet sällan mer än ett par ställen att dricka
  rik: 0.6, // en plats är rik (värde 1, gott om) när den ger så här stor del av det bästa som finns
  vMax: 3, // en lärdom, och det man tror att en plats ger, är värd högst så här mycket (en rädsla högst vMaxFara)
  vMaxFara: 1.6,
  felGrans: 0.4, // är platsen så här mycket sämre än man trott (mätt mot en rik plats) rättas lärdomen och blir en nyhet
  nyhetDygn: 2, // en rättelse är en nyhet så här många dygn (år i spelet)
  okantBas: 0.45, // hur mycket den som inte varit på en plats tror på det marken lovar: okantBas + nyfikenhet / okantNyfiken
  okantNyfiken: 40,
  synsMax: 1.2, // det marken lovar på en ruta får väga högst så här mycket mer än områdets ...
  synsMin: 0.05, // ... och områdets värde räknas inte lägre än så här
  radslaMax: 1.3, // rädsla för ett område väger radslaMax - mod / 20, men minst radslaMin och högst radslaMax
  radslaMin: 0.2,
  siktSkog: 5, // man ser så här många rutor i skogen ...
  siktOppet: 10, // ... och så här många annars, gånger siktMork + siktLjus * ljuset (kortare i mörker)
  siktMork: 0.4,
  siktLjus: 0.6,
  valBrus: 0.15, // slumpen när man väljer plats, mot platsens värde (för samlaren mot den bästa turen)
  radslaTur: 0.5, // samlarens rädsla för en plats kostar så här stor del av den bästa turen per rädsla (steg 12.1.203)
  sokR: 5, // väl framme letar man efter den bästa rutan inom så här många rutor ...
  sokPris: 0.01, // ... och varje ruta bort från den valda platsen kostar så här mycket
  flintaSaker: 0.25, // man går till ett område efter flinta när lärdomen är säkrare än så här
  olyckaBy: 3, // en olycka närmare byns område än så här många rutor (eller innanför) gör ingen rädd
  olyckaSyn: 10, // de som var närmare än så här många rutor såg olyckan
  radslaSett: 0.8, // de som såg den blir så här rädda för platsen (värde i lärdomen), och säkra på det med radslaSettSaker ...
  radslaSettSaker: 1,
  radslaHort: 0.6, // ... de närmaste som hörde om den så här rädda, och säkra på det med radslaHortSaker
  radslaHortSaker: 0.7,
  delaBas: 0.03, // chansen att den som talar berättar något: delaBas + (karisma + empati) / delaDiv, och mer i en berättelse eller ett djupt samtal (dela i SAMTALSSLAG, samtal.ts)
  delaDiv: 200,
  delaBerattelse: 0.35,
  delaDjupt: 0.12,
  delaFara: 1.5, // en rädsla berättas helst (vikten mot andra slag av lärdomar, som väger sitt värde) ...
  faraNyhet: 3, // ... och väger så här mycket så länge den är färsk (nyhetDygn, räknat från när det hände, steg 16.3.573). Mätt i 15 byar: 4,5 och 6 sprider inte rädslan säkert bättre
  larMin: 0.1, // den som kan en kunskap bättre lär ut den om skillnaden är över detta ...
  larChans: 0.15, // ... med så här stor chans per samtal ...
  larDel: 0.2, // ... och den som lyssnar får så här stor del av skillnaden, gånger larBas + intelligens / 20
  larBas: 0.5,
  larKant: 0.6, // en kunskap över detta räknas som lärd (loggas)
  berattaStark: 0.05, // att berätta stärker det egna minnet så här stor del av det som fattas
  troBas: 0.45, // hur mycket den som lyssnar tror på den som berättar: troBas + relationen / troDiv, mellan troMin och troMax ...
  troDiv: 160,
  troMin: 0.15,
  troMax: 0.95,
  troDel: 0.85, // ... och det som berättas får så här stor del av säkerheten
  overFara: 0.25, // man överdriver det som berättas: en rädsla med 1 + (slump - overFara) * overFaraSpann ...
  overFaraSpann: 0.5,
  over: 0.4, // ... annat med 1 + (slump - over) * overSpann
  overSpann: 0.35,
  glomBas: 3, // lärdomar bleknar med en tidskonstant på glomBas + minne / glomMinne dygn (3–13) ...
  glomMinne: 2,
  glomFara: 3, // ... en rädsla glöms så här många gånger så långsamt
  glomFlod: 3, // ... och minnet av hur högt vattnet nådde (steg 3.8.7, flod.ts) så här många gånger så långsamt
  glomGrans: 0.08, // en lärdom som blivit mindre säker än så här är glömd
  kunskapStill: 2, // en kunskap som inte använts på så här många dygn börjar blekna ...
  kunskapDygn: 30, // ... med en tidskonstant på kunskapDygn * (kunskapBas + minne / kunskapMinne) dygn
  kunskapBas: 0.5,
  kunskapMinne: 10,
  kunskapBort: 0.03, // en kunskap som bleknat under detta är glömd
  // priserna hos grannklanerna som lärdomar (steg 10.5.15): a = klanens id, sl = slaget, v = påslaget (klanens pris)
  prisPrat: 0.6, // handlarens småprat när det går bra, och främlingen som pratat med ledaren, ger ett pris så här säkert ...
  prisGranne: 0.3, // ... med den här chansen om en annan klan, och då ett led längre bort (säkerheten gånger prisPrat en gång till)
  prisFel: 0.25, // ett nytt pris som skiljer så här mycket från det man trodde är en nyhet
  prisGlom: 6, // priser glöms så här många gånger så långsamt som platser
  prisMax: 8, // så många priser minns man högst (utöver max); det minst säkra trängs undan
  prisGrupp: 0.3, // småpratet handlar så här ofta om en hel varugrupp i stället för en sak (steg 11.6.4)
  // tilliten till hörsagor (steg 16.3.308, En tom hörsaga): en plats man hört om som visar sig tom gör att man litar mindre på det man hört
  tomBerattare: 0.5, // tilliten till den som berättade blir så här stor del av vad den var ...
  tomAndra: 0.75, // ... och tilliten till alla andra hörsagor så här stor del
  tillitDygn: 2, // tilliten växer tillbaka från ingen till full på så här många dygn (år i spelet)
});

// Kunskap och lärdomar.
// Kunskap är det en person kan, till exempel att skilja kantarellen från giftsvampen. Den är alltid rätt och glöms
// bara långsamt om den inte används. Lärdomar är det en person tror om världen: var det finns mat och flinta och
// var det är farligt. De kan vara inaktuella, överdrivna eller helt fel, och de bleknar fort om ingen berättar om dem.
// Båda sprids i samtal, och den som berättar stärker sitt eget minne. Egenskapen Minne avgör hur fort det glöms.

// ---------- områden ----------
export const AREA = 8; // ett lärdomsområde är AREA × AREA rutor
const aw = () => Math.ceil(W / AREA), ah = () => Math.ceil(H / AREA);
export const areaOf = (x: number, y: number) => Math.floor(clamp(y, 0, H - 1) / AREA) * aw() + Math.floor(clamp(x, 0, W - 1) / AREA);
export const areaCenter = (a: number) => ({ x: Math.min(W, (a % aw()) * AREA + AREA / 2), y: Math.min(H, Math.floor(a / aw()) * AREA + AREA / 2) });

// hur mycket ett område ger, så som man ser det när man går runt där: snittet av de fem bästa rutorna.
// 'nu' är det som finns kvar, 'vaxer' var det växer (buskar och spår syns även när det är plockat) och 'syns'
// vad marken ser ut att kunna ge för den som inte varit där. Sparas en timme i taget (av gränssnittet i en egen del, typer.ts).
// lärdomarnas slag (registret): vad = ordet i lärdomens text (describe), inga = texten när inget växer där längre, namn = ordet
// i listor (sammanställningen efter ikappräkningen). fynd = ett fynd som växer och plockas (Kind i fynd.ts): det ses runt den som
// arbetar (serOmFinns: bara där det finns något), växer tillbaka i minnet och kan visa sig sämre än man trott.
// Flinta, rädslor (fara), vattnet och högvattnet (flod) har egna regler nedan. Vattnets värde är hur smutsigt det är (0 = rent, 1 = mycket
// smutsigt, smutsOf i sjo.ts): man lär sig det där man dricker (steg 2.4.1, torst.ts). Ordningen är den i cachen nedan
// ikon/tecken: symbolen för slaget av lärdom i personrutan (steg 3.3.6)
// kat 'tro': rädslor och föreställningar, som personrutan visar under Tro i stället för bland lärdomarna (steg 4.1.2.4)
// tak: slaget har ett eget tak för hur många man minns, utöver max (priserna och platserna i världen)
// Talen per slag (fynd 201), som funktioner så att balanstalen läses när de används; det som saknas har det vanliga värdet:
// vikt: hur mycket lärdomen väger när minnet är fullt (1); dela: hur gärna den berättas, före säkerheten (rika platser och nyheter).
// Slaget väger i samtalet som sin tyngsta lärdom (share), hur många de än är;
// glom: hur många gånger så långsamt den glöms (1); max: det högsta värdet (MINNE.vMax); over: hur mycket den överdrivs när den
// berättas, mitten och spannet (MINNE.over och overSpann); ordagrant: berättas utan att överdrivas; utanVarde: inget värde i området
export interface LardomDef { vad: string; namn: string; inga?: string; fynd?: true; serOmFinns?: true; ikon: string; tecken: string; kat?: 'tro'; tak?: () => number;
  vikt?: () => number; dela?: (s: State, l: Lardom) => number; glom?: () => number; max?: () => number; over?: () => [number, number]; ordagrant?: true; utanVarde?: true }
// uppdragen som lärdomar (steg 11.8.3): uppdrag.ts fyller i talen och funktionerna, så att minne.ts inte importerar den
export const UPPDRAGKROK: { beratta?: (s: State, a: Person, b: Person, l: Lardom, r: Rel) => void; describe?: (s: State, l: Lardom) => ReturnType<typeof describeOrt> } = {};
const LDEF = {
  samla: { vad: 'bär och rötter', namn: 'bär och rötter', inga: 'Inga bär och rötter', fynd: true, ikon: 'bar', tecken: '🫐' },
  jakt: { vad: 'harar', namn: 'vilt', inga: 'Inga harar', fynd: true, ikon: 'kanin', tecken: '🐇' },
  fiske: { vad: 'fisk i vattnet', namn: 'abborre', inga: 'Ingen fisk', fynd: true, serOmFinns: true, ikon: 'abborre', tecken: '🐟' },
  flinta: { vad: 'flinta', namn: 'flinta', ikon: 'flinta', tecken: '🪨', dela: () => 1 },
  fara: { vad: '', namn: 'farliga platser', ikon: 'l_fara', tecken: '⚠️', kat: 'tro', vikt: () => MINNE.faraVikt, dela: (s, l) => farsk(s, l.t) ? MINNE.faraNyhet : MINNE.delaFara, glom: () => MINNE.glomFara, max: () => MINNE.vMaxFara, over: () => [MINNE.overFara, MINNE.overFaraSpann], utanVarde: true },
  vatten: { vad: 'vatten', namn: 'rent och smutsigt vatten', ikon: 'a_vatten', tecken: '💧', vikt: () => MINNE.vattenVikt, dela: () => 1, max: () => 1 },
  flod: { vad: 'högvattnet', namn: 'högvattnet', ikon: 'm_oversvamning', tecken: '🌊', vikt: () => MINNE.faraVikt, dela: () => 1, glom: () => MINNE.glomFlod, ordagrant: true, utanVarde: true }, // hur högt en översvämning nådde (steg 3.8.7, flod.ts): v = rutor upp på land
  pris: { vad: 'priser', namn: 'priser hos grannklanerna', ikon: 'silver', tecken: '💰', tak: () => MINNE.prisMax, dela: (s, l) => nyhet(s, l) ? MINNE.prisNyhet : 1, glom: () => MINNE.prisGlom, max: () => Infinity, ordagrant: true, utanVarde: true }, // vad en grannklan betalar (steg 10.5.15): a = klanens id, sl = slaget, v = påslaget på grundvärdet
  ort: { vad: 'platser i världen', namn: 'platser i världen', ikon: 'karta', tecken: '📍', tak: () => ORT.max, dela: (s, l) => ORT.dela * (nyhet(s, l) ? ORT.nyVikt : 1), utanVarde: true }, // en plats i världen (steg 11.4.1, ort.ts): a = platsens nummer, v = nivån (ORTNIVA)
  uppdrag: { vad: 'uppdrag', namn: 'uppdrag', ikon: 'karta', tecken: '📜', tak: () => 0, dela: () => 0, utanVarde: true }, // uppdrag.ts sätter tak, dela och glom ur sina balanstal // ett utlyst uppdrag (steg 11.8.3, uppdrag.ts): a = uppdragets nummer, t = när det utlystes
} satisfies Record<string, LardomDef>;
export type LKind = keyof typeof LDEF;
export const LARDOMAR: Record<LKind, LardomDef> = LDEF;
// det högsta värdet en lärdom av slaget k kan ha (fynd 201)
export const lardomMax = (k: LKind) => LARDOMAR[k].max?.() ?? MINNE.vMax;
const LKINDS = Object.keys(LDEF) as LKind[];
const arFynd = (k: LKind): k is Kind => !!LARDOMAR[k].fynd;
const MODES = ['nu', 'vaxer', 'syns'] as const;
type Mode = typeof MODES[number];
const LK_I = Object.fromEntries(LKINDS.map((k, i) => [k, i])) as Record<LKind, number>;
const MODE_I = Object.fromEntries(MODES.map((m, i) => [m, i])) as Record<Mode, number>;
const areaCache = tvaDelar<{ hr: number; v: Float64Array }>();
function areaValue(s: State, k: LKind, a: number, mode: Mode = 'nu') {
  const hr = Math.floor(s.now / HOUR), n = aw() * ah(), key = (LK_I[k] * n + a) * MODES.length + MODE_I[mode];
  if (visning.pa) { const f = areaCache.sim.get(s); if (f?.hr === hr && !Number.isNaN(f.v[key])) return f.v[key]; }
  const m = egen(areaCache);
  let c = m.get(s);
  if (!c || c.hr !== hr) { c = { hr, v: new Float64Array(LKINDS.length * n * MODES.length).fill(NaN) }; m.set(s, c); }
  let v = c.v[key];
  if (Number.isNaN(v)) c.v[key] = v = areaCalc(s, k, a, mode);
  return v;
}
// de fem största värdena i ett område, störst först (en arbetsbuffert, tom mellan anropen)
const TOPP = PLATS.toppArea, topp = new Float64Array(TOPP);
let nTopp = 0;
function iTopp(v: number) {
  let j = nTopp;
  if (j === TOPP) { if (!(v > topp[TOPP - 1])) return; j = TOPP - 1; } else nTopp++;
  while (j > 0 && topp[j - 1] < v) { topp[j] = topp[j - 1]; j--; }
  topp[j] = v;
}
function areaCalc(s: State, k: LKind, a: number, mode: Mode) {
  const x0 = (a % aw()) * AREA, y0 = Math.floor(a / aw()) * AREA, x1 = Math.min(W, x0 + AREA), y1 = Math.min(H, y0 + AREA);
  if (k === 'flinta') { const sd = stoneDist(s.seed); let v = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (sd[y * W + x] <= FANGST.stenNara) v = 1; return v; }
  if (LARDOMAR[k].utanVarde) return 0;
  if (k === 'vatten') { const sh = shoreOf(s.seed); let v = 0, n = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (sh[y * W + x]) { v += vattenSmuts(s, y * W + x); n++; } return n ? v / n : 0; } // snittet längs stranden, med toa-smutsen (steg 2.7.2)
  if (!arFynd(k)) return 0; // (det som är kvar är fynden, som har ett värde i rutorna)
  const fn = mode === 'nu' ? undefined : mode === 'vaxer' ? (i: number) => vaxerAt(s, k, i) : (i: number) => synsOf(s, k, i);
  nTopp = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) iTopp(fn ? standAt(s, k, x, y, fn) : richness(s, k, x + 0.5, y + 0.5));
  let sum = 0;
  for (let j = 0; j < nTopp; j++) sum += topp[j];
  return sum / TOPP;
}

// det som plockas som hela saker (somSaker i fynd.ts) är värt det som växer gånger den del av dygnets saker som ligger kvar i trakten
// (steg 16.3.539): området och de åtta runt det, för i ett enda område ligger ofta ingen sak alls, och bara rutorna man ser från (x, y),
// sikt rutor bort: snår hen inte ser vet hen inget om. Undefined när ingen sak låg där i dag: då säger trakten inget om vad som är kvar,
// och platsen är värd sin rikedom. Djuren och fisken har sitt bestånd i rikedomen
// bara: området det frågas om, när det är ett enda: då räknas bara det och de åtta runt det (steg 16.3.652)
function sakerSedda(s: State, k: Kind, x: number, y: number, sikt: number, bara?: number): (a: number) => number | undefined {
  const js = lagren(k), nu = sakerFor(s, k, js), ororda = sakerFor(s, k, js, true), bredd = aw(), r2 = sikt * sikt;
  const omr: number[] = [], nus: number[] = [], ors: number[] = []; // områdena i den ordning de syns, och sakerna i vart och ett
  let x0 = Math.max(0, Math.floor(x - sikt)), x1 = Math.min(W - 1, x + sikt), y0 = Math.max(0, Math.floor(y - sikt)), y1 = Math.min(H - 1, y + sikt);
  if (bara !== undefined) {
    const ax = bara % bredd, ay = Math.floor(bara / bredd);
    x0 = Math.max(x0, (ax - 1) * AREA); x1 = Math.min(x1, (ax + 2) * AREA - 1); y0 = Math.max(y0, (ay - 1) * AREA); y1 = Math.min(y1, (ay + 2) * AREA - 1);
  }
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const dx = tx + 0.5 - x, dy = ty + 0.5 - y, d2 = dx * dx + dy * dy;
    if (d2 > r2 * (1 + 1e-9) || (d2 > r2 * (1 - 1e-9) && Math.hypot(dx, dy) > sikt)) continue; // roten räknas bara på gränsen
    const i = ty * W + tx, o = ororda(i);
    if (!(o > 0)) continue;
    const a = Math.floor(ty / AREA) * bredd + Math.floor(tx / AREA);
    let q = omr.indexOf(a);
    if (q < 0) { q = omr.length; omr.push(a); nus.push(0); ors.push(0); }
    ors[q] += o; nus[q] += nu(i);
  }
  return a => {
    const ax = a % bredd, ay = Math.floor(a / bredd);
    let n = 0, o = 0;
    for (let q = 0; q < omr.length; q++) if (Math.abs(omr[q] % bredd - ax) <= 1 && Math.abs(Math.floor(omr[q] / bredd) - ay) <= 1) { n += nus[q]; o += ors[q]; }
    return kvarDel(n, o);
  };
}
// vad området är värt som det är nu för den som står på (x, y)
function areaNu(s: State, k: LKind, a: number, x: number, y: number) {
  const kvar = arFynd(k) && somSaker(k) ? sakerSedda(s, k, x, y, siktVid(s, x, y), a)(a) : undefined;
  return kvar === undefined ? areaValue(s, k, a) : areaValue(s, k, a, 'vaxer') * kvar;
}
// vad en ruta p ser är värd som den är nu, för den som frågar om många rutor utan att något ändras emellan
export function platsVarde(s: State, p: Person, k: Kind): (x: number, y: number) => number {
  if (!somSaker(k)) return (x, y) => richness(s, k, x, y);
  const per = new Map<number, number | undefined>();
  let sedda: ReturnType<typeof sakerSedda> | undefined;
  return (x, y) => {
    const v = richness(s, k, x, y), a = areaOf(x, y);
    if (!per.has(a)) per.set(a, (sedda ??= sakerSedda(s, k, p.x, p.y, sightOf(s, p)))(a));
    const kvar = per.get(a);
    return kvar === undefined ? v : vaxerAt(s, k, tileOf(x, y)) * kvar;
  };
}

// ---------- lärdomar ----------
export const findL = (p: Person, k: LKind, a: number, sl?: string) => p.lardomar?.find(l => l.k === k && l.a === a && l.sl === sl);
const EGET_TAK = LKINDS.filter(k => LARDOMAR[k].tak);
export { trim as trimLardomar };
function trim(s: State, p: Person) {
  let L = p.lardomar!;
  // priserna och platserna i världen har egna tak (steg 10.5.15, 11.4.1): det minst säkra, och av lika säkra det äldsta, trängs undan
  for (const k of EGET_TAK) {
    const E = L.filter(l => l.k === k), tak = LARDOMAR[k].tak!();
    if (E.length <= tak) continue;
    const bort = new Set(E.sort((x, y) => y.c - x.c || y.t - x.t).slice(tak));
    count(s, 'glomt', bort.size);
    L = p.lardomar = L.filter(l => !bort.has(l));
  }
  const egna = (l: Lardom) => !!LARDOMAR[l.k].tak, np = L.reduce((n, l) => n + (egna(l) ? 1 : 0), 0);
  if (L.length - np <= MINNE.max) return;
  // det som är värt mest behålls (steg 10.2.42): säkerheten gånger vikten för slaget, där rädslorna, högvattnet (steg 3.8.7) och
  // vattnet väger mer, och av lika värda den nyaste
  const vikt = (l: Lardom) => l.c * (LARDOMAR[l.k].vikt?.() ?? 1);
  const P = L.filter(egna), A = L.filter(l => !egna(l)).sort((x, y) => vikt(y) - vikt(x) || y.t - x.t);
  count(s, 'glomt', A.length - MINNE.max); // det minst säkra trängs undan
  A.length = MINNE.max;
  p.lardomar = [...A, ...P];
}
// hur mycket ett värde är jämfört med en rik plats av samma slag (1 ≈ gott om)
const relOf = (k: LKind, v: number) => arFynd(k) ? v / (toppOf(k) * MINNE.rik) : v;
// egen upplevelse: personen ser hur mycket som finns i området
// Man ser också om det växer där (buskar, svampmark, spår), så att man vet om platsen är plockad eller död.
// Var platsen mycket sämre än man trott rättas lärdomen, och det blir en nyhet som gärna berättas vidare.
export function observe(s: State, p: Person, k: LKind, x: number, y: number, c = 1) {
  const a = areaOf(x, y), v = areaNu(s, k, a, x, y), g = arFynd(k) ? areaValue(s, k, a, 'vaxer') : undefined;
  const l = findL(p, k, a);
  if (l) {
    const fel = arFynd(k) && relOf(k, Math.min(MINNE.vMax, hoped(s, l))) - relOf(k, v) > MINNE.felGrans;
    if (fel) count(s, 'rattat');
    if (fel && l.src !== undefined) tomHorsaga(s, p, l.src); // en plats hen hört om var tom (steg 16.3.308)
    l.v = v; l.g = g; l.c = Math.max(c, l.src === undefined ? l.c : 0); l.t = s.now; l.src = undefined; l.led = 0;
    if (fel) l.ny = s.now; else delete l.ny;
    return;
  }
  (p.lardomar ??= []).push({ k, a, v, ...(g !== undefined ? { g } : {}), c, t: s.now, led: 0 });
  trim(s, p);
}
// platsen är plockad (Samlandet: Vidare och Lärdomarna, steg 9.2.56): samlaren har sett sig omkring där hen står och ingen ruta
// med saker syns. Hen minns området som tömt (värdet 0) tills det vuxit tillbaka (hoped), i stället för vad hela området har
// kvar på rutor hen inte ser. Annars lockar samma område om och om igen, ruta efter ruta, fast hen inget hittar där
export function plockad(s: State, p: Person, k: Kind, x: number, y: number) {
  const l = findL(p, k, areaOf(x, y));
  if (!l) return;
  l.v = 0; l.c = 1; l.t = s.now; l.src = undefined; l.led = 0;
}
// något hela byn var med om (hur högt vattnet nådde, steg 3.8.7, flod.ts): en egen upplevelse, och det högsta värdet gäller
export function bynsMinne(s: State, p: Person, k: LKind, a: number, v: number) {
  const l = findL(p, k, a);
  if (l) { l.v = Math.max(l.v, v); l.c = 1; l.t = s.now; l.src = undefined; l.led = 0; return; }
  (p.lardomar ??= []).push({ k, a, v, c: 1, t: s.now, led: 0 });
  trim(s, p);
}
// den som arbetar i ett område ser också vad mer som finns där: bär, spår av vilt och fisk i vattnet
const SER_RUNT = LKINDS.filter(arFynd);
export function lookAround(s: State, p: Person, x: number, y: number) {
  for (const k of SER_RUNT) if (LARDOMAR[k].serOmFinns ? areaValue(s, k, areaOf(x, y)) > 0 : true) observe(s, p, k, x, y);
}
// vad personen tror att man hittar på en ruta. I närområdet ser man det. Längre bort syns marken (skog, äng, strand)
// men inte hur mycket andra redan tagit där: då gäller minnet, och utan minne en gissning efter hur marken ser ut.
// Den nyfikne tror mer på det okända, och det hen själv sett säger också något om det hen inte sett (egetKvar)
const trustUnknown = (s: State, p: Person, k: Lager) => (MINNE.okantBas + stat(p, 'nyfikenhet', s.now) / MINNE.okantNyfiken) * egetKvar(s, p, k);
// hur stor del av sakerna hen tror ligger kvar där hen inte varit (steg 16.3.539): hens lärdomar av slaget, det de har kvar nu (hoped,
// som växer tillbaka i minnet) delat med vad som växer där (g), vägda med säkerheten så att det färskaste väger mest, och det hen hört
// också med tilliten till den som berättade (litarPa), tillsammans med det som syns från byn (naraKvar, om det låg saker där) och ett orört område till godo.
// Den som hittat nio tömda platser, eller själv tömt dem, tror mindre på den tionde. 1 för djuren och fisken, som inte ligger som saker
function egetKvar(s: State, p: Person, k: Lager) {
  if (!somSaker(k)) return 1;
  const nara = naraKvar(s, k as Kind);
  let kvar = 1 + (nara ?? 0), n = nara === undefined ? 1 : 2;
  for (const l of p.lardomar ?? []) if (l.k === k && l.g) { const c = l.c * litarPa(p, l.src); n += c; kvar += c * minnsKvar(s, l); }
  return kvar / n;
}
// den del av det som växer i lärdomens område som hen tror är kvar nu
const minnsKvar = (s: State, l: Lardom) => Math.min(1, hoped(s, l) / l.g!);
// En plats man minns som plockad tror man har vuxit tillbaka efter en tid; en plats där inget växer längre blir inte bättre.
export function hoped(s: State, l: Lardom) {
  if (l.g === undefined || l.g <= l.v || !arFynd(l.k)) return l.v;
  const r = regrowOf(l.k, ageIndex(s));
  return l.g - (l.g - l.v) * Math.exp(-r * (s.now - l.t) / HOUR);
}
// syns: vad rutan ser ut att kunna ge, pot: samma för hela området
// värdet av en hörsaga har tilliten till den som berättade som en faktor (litarPa, steg 16.3.308)
const believed = (s: State, p: Person, l: Lardom | undefined, syns: number, u: number, pot = syns) => l ? Math.min(MINNE.vMax, hoped(s, l)) * l.c * litarPa(p, l.src) * Math.min(MINNE.synsMax, syns / Math.max(MINNE.synsMin, pot)) + syns * u * (1 - l.c) : syns * u;
// tilliten till hörsagor (steg 16.3.308, En tom hörsaga i fliken Människan): hur mycket personen litar på det hen hört av src, 1 när
// hen inte blivit lurad. Den som berättade en tom hörsaga litar hen minst på (av), alla andra mindre (alla); det lägsta gäller
export function litarPa(p: Person, src: number | undefined) {
  const h = p.horTillit;
  return src === undefined || !h ? 1 : Math.min(h.alla, h.av?.[src] ?? 1);
}
// en plats hen hört om av src var tom: tilliten till src och till alla andra hörsagor sjunker
function tomHorsaga(s: State, p: Person, src: number) {
  const h = p.horTillit ??= { alla: 1 };
  h.alla *= MINNE.tomAndra;
  (h.av ??= {})[src] = (h.av[src] ?? 1) * MINNE.tomBerattare;
  count(s, 'tomHorsaga');
}
// tilliten växer tillbaka med tiden (raden i TAKTER), från ingen till full på MINNE.tillitDygn dygn
export function tillitVaxer(s: State, hours: number) {
  const d = hours / (24 * MINNE.tillitDygn);
  for (const p of s.people) {
    const h = p.horTillit;
    if (!h) continue;
    if (p.died !== undefined || p.left !== undefined) { p.horTillit = undefined; continue; }
    h.alla = Math.min(1, h.alla + d);
    if (h.av) { for (const k in h.av) { h.av[k] = Math.min(1, h.av[k] + d); if (h.av[k] >= 1) delete h.av[k]; } if (!Object.keys(h.av).length) delete h.av; }
    if (h.alla >= 1 && !h.av) p.horTillit = undefined;
  }
}
// sight, u (trustUnknown), syns (synsOf för k) och nu (platsVarde för k) räknas en gång när samma person frågas om många rutor
function perceive(s: State, p: Person, k: Kind, x: number, y: number, sight: number, u: number, syns: (i: number) => number, nu: (x: number, y: number) => number, utanRadsla = false) {
  const a = areaOf(x, y);
  const v = sees(s, p, x, y, sight) ? nu(x + 0.5, y + 0.5) : believed(s, p, findL(p, k, a), standAt(s, k, x, y, syns), u, areaValue(s, k, a, 'syns'));
  return utanRadsla ? v : v - fear(s, p, a);
}
// rädsla för ett område: den modige bryr sig mindre
function fear(s: State, p: Person, a: number) {
  const l = findL(p, 'fara', a);
  return l ? l.v * l.c * clamp(MINNE.radslaMax - stat(p, 'mod', s.now) / 20, MINNE.radslaMin, MINNE.radslaMax) : 0;
}
// rundan (steg 4.5.6.2): vad personen tror att rutan (x, y) ger, med rädslan för området dragen ifrån. Rutorna hen ser
// räknas som de är; längre bort gäller minnet, det hen hört och det marken lovar (den nyfikne tror mer på det okända)
export const radslaVid = (s: State, p: Person, x: number, y: number) => fear(s, p, areaOf(x, y));
// osedda: för den som frågar om många rutor hen inte ser, på en gång och utan att något i byn ändras emellan (nastaMal i steg.ts).
// Det som är detsamma för hela lärdomsområdet (lärdomen, vad den hoppas på, områdets värde och rädslan) räknas då en gång per
// område, och årstiden och mönstrens snitt en gång; svaret är exakt detsamma som utan
export function trorOm(s: State, p: Person, k: Lager, lage?: 'osedda'): (x: number, y: number) => number {
  const sight = sightOf(s, p), u = trustUnknown(s, p, k), syns = lage ? synsFor(s, k) : (i: number) => synsOf(s, k, i);
  const kind = k === 'samla' || k === 'jakt' || k === 'fiske' ? k : undefined;
  if (!kind) return (x: number, y: number) => richness(s, k, x + 0.5, y + 0.5) - fear(s, p, areaOf(x, y));
  // utan lage (jägaren som letar, letaPlats i jakt.ts): det hen ser som det är, som i perceive, och resten som osedda nedan,
  // som ger samma tal men räknar lärdomen och områdets värde en gång per område
  if (!lage) { const os = trorOm(s, p, k, 'osedda'), nu = platsVarde(s, p, kind); return (x: number, y: number) => sees(s, p, x, y, sight) ? nu(x + 0.5, y + 0.5) - fear(s, p, areaOf(x, y)) : os(x, y); }
  // per område: a = det lärdomen hoppas på gånger säkerheten, den = områdets värde (minst synsMin), b = 1 − säkerheten (utan lärdom: l falskt)
  type Omr = { l: boolean; a: number; den: number; b: number; fear: number };
  const omr = new Map<number, Omr>(), land = !FYND[lagren(kind)[0]].vatten;
  let sistA = -1, sist: Omr | undefined;
  return (x: number, y: number) => {
    const ar = areaOf(x, y), sy = land ? syns(clampI(y, H) * W + clampI(x, W)) : standAt(s, kind, x, y, syns); // på land är det rutans eget värde (standAt)
    let o = ar === sistA ? sist : omr.get(ar);
    if (!o) { // i samma ordning som perceive: lärdomen, områdets värde, och sist rädslan
      const l = findL(p, kind, ar), pot = areaValue(s, kind, ar, 'syns');
      o = { l: !!l, a: l ? Math.min(MINNE.vMax, hoped(s, l)) * l.c * litarPa(p, l.src) : 0, den: Math.max(MINNE.synsMin, pot), b: l ? 1 - l.c : 0, fear: fear(s, p, ar) }; // en hörsaga med tilliten som faktor (litarPa)
      omr.set(ar, o);
    }
    sistA = ar; sist = o;
    return (o.l ? o.a * Math.min(MINNE.synsMax, sy / o.den) + sy * u * o.b : sy * u) - o.fear;
  };
}
// det man ser: rutorna runt där man står just nu.
// Synvidden beror på var man står: kort i skogen, längre i öppen terräng, och kortare i mörker
function siktVid(s: State, x: number, y: number) {
  const base = groundOf(s).trees[tileOf(x, y)] >= FOREST ? MINNE.siktSkog : MINNE.siktOppet;
  return base * (MINNE.siktMork + MINNE.siktLjus * lightLevel(s.now));
}
export const sightOf = (s: State, p: Person) => siktVid(s, p.x, p.y);
// sight kan räknas ut i förväg när samma person frågas om många rutor
export const sees = (s: State, p: Person, x: number, y: number, sight = sightOf(s, p)) => Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y) <= sight;
// det bästa personen tror finns utanför närområdet, inom en halv dags gång
export function bestKnown(s: State, p: Person, k: Kind) {
  const o = fjarran(s), u = trustUnknown(s, p, k);
  let best = 0;
  for (let j = 0; j < o.a.length; j++) {
    const a = o.a[j];
    best = Math.max(best, believed(s, p, findL(p, k, a), areaValue(s, k, a, 'syns'), u) - o.d[j] * PLATS.avstandPris - fear(s, p, a));
  }
  return best;
}
// områdena bestKnown går igenom och deras avstånd till lägret. Det som syns från lägret räknas redan i prospect; här
// bara platser längre bort, oavsett var personen står just nu. Beror bara på lägret, och räknas om när det ändras
const fjarr = new WeakMap<State, { key: number; a: number[]; d: number[] }>();
function fjarran(s: State) {
  const key = omrade(s).key;
  let c = fjarr.get(s);
  if (!c || c.key !== key) {
    const f = bynsMitt(s), a: number[] = [], d: number[] = [];
    for (let i = 0; i < aw() * ah(); i++) {
      const m = areaCenter(i), di = utanforByn(s, m.x, m.y);
      if (di <= FANGST.syn || Math.abs(m.x - f.x) > PLATS.dagX || Math.abs(m.y - f.y) > PLATS.dagY) continue;
      a.push(i); d.push(di);
    }
    c = { key, a, d };
    fjarr.set(s, c);
  }
  return c;
}
// samlarens tur (steg 12.1.187): vad turen till en plats ger per timme, med gången dit och hem inräknad. Det hen tror finns på
// platsen (v) räknas i saker per ruta som när nästa mål väljs (nastaMal i steg.ts). Hen plockar det som finns inom synvidden
// (RUNDA.syn), högst en full börda; varje sak tar RUNDA.plock sekunder och vägen till nästa, som är längre ju glesare sakerna
// ligger. Gången dit från där hen står och hem till byn går med hens fart. Några buskar nära byn kan då löna sig mot ett rikare
// ställe långt bort, utan någon egen regel för dem
export function turPerTimme(v: number, dit: number, hem: number, t: Tur) {
  const R = turKrok.runda!, tat = Math.max(0, v) * (FYND.bar.saker ?? 1) / Math.max(1e-9, toppOf('samla')); // saker per ruta
  if (!(tat > 0)) return 0;
  const n = Math.min(t.borda, tat * Math.PI * R.syn * R.syn), sak = R.plock + 1 / Math.sqrt(tat) / t.fart;
  return n / ((dit + hem) / t.fart + n * sak) * HOUR_S;
}
// turen till ett fynd som ligger samlat på en enda ruta (steg 12.1.263): de n saker som finns där (högst en full börda) tas i
// rutans takt (tim saker i timmen), med gången dit och hem. Ett vildbo med en kaka lönar sig så när bären är slut eller långt bort
export function turRuta(n: number, dit: number, hem: number, t: Tur, tim: number) {
  const m = Math.min(t.borda, n);
  if (!(m > 0) || !(tim > 0)) return 0;
  return m / ((dit + hem) / t.fart + m / tim * HOUR_S) * HOUR_S;
}
// hur många andra som gör samma sak (act) och redan är inom synvidden (RUNDA.syn) från en ruta eller på väg dit (målet i deras uppgift):
// samma fråga när den första platsen väljs (pickSpot) och när nästa mål väljs (nastaMal i steg.ts). Avgörs av avståndet i kvadrat när
// det är klart innanför eller utanför (med en marginal långt över avrundningen), och annars av avståndet
export function andraVid(s: State, p: Person, act: Act): (x: number, y: number) => number {
  const andra = living(s).filter(q => q !== p && q.task?.act === act).map(q => ({ x: q.task!.tx, y: q.task!.ty }));
  const syn = turKrok.runda!.syn, syn2 = syn * syn, inom = syn >= 0 ? syn2 * (1 - 1e-9) : -1, utom = syn >= 0 ? syn2 * (1 + 1e-9) : Infinity;
  return (x, y) => {
    let n = 0;
    for (const q of andra) { const bx = q.x - x, by = q.y - y, b2 = bx * bx + by * by; if (b2 < inom ? true : b2 > utom ? false : Math.hypot(bx, by) < syn) n++; }
    return n;
  };
}
// rundans tal (RUNDA i steg.ts, som sätter kroken: filen läses efter minne.ts)
// gar: blir det något av rundan om p letar från platsen at (rundaGar i steg.ts, steg 16.3.494)?
export const turKrok: { runda?: { plock: number; syn: number }; gar: (s: State, p: Person, v: Pick<Task, 'act' | 'sok' | 'bransleTill'>, at: { x: number; y: number }) => boolean } = { gar: () => true };
// det som är detsamma för alla platser personen väger (turFor i val.ts): bördan i saker och farten
export interface Tur { borda: number; fart: number }
// den plats personen väljer: det hen tror ger mest och inte är för långt bort; för samlaren det turen ger per timme med gången
// (turPerTimme). Väl framme ser hen sig omkring och går till den bästa rutan i närheten.
export function pickSpot(s: State, p: Person, k: Kind, cands: { x: number; y: number; d: number; ruta?: FyndId }[], tur?: Tur) {
  let best: { x: number; y: number; d: number; ruta?: FyndId } | undefined, bs = -1e9;
  const sight = sightOf(s, p), u = trustUnknown(s, p, k), syns = (i: number) => synsOf(s, k, i), nu = platsVarde(s, p, k);
  // samlaren: en plats är mindre värd för varje bybo som redan är där eller på väg dit, som när nästa mål väljs (andraVid, steg 16.3.539),
  // både när turen vägs och när hen väljer rutan där
  const andra = tur && andraVid(s, p, k), del = (x: number, y: number) => 1 + (andra ? andra(x, y) : 0);
  if (tur) {
    // samlaren (steg 12.1.203): turen räknas på det hen tror finns, utan rädslan; rädslan dras sedan ifrån som en kostnad och
    // slumpen läggs till, båda mätta mot den bästa turen bland platserna, så en fruktad plats utan fynd får sämre poäng än en tom
    // ett fynd på en enda ruta (vildboet, steg 12.1.263) väger efter vad rutan ger per timme: boet syns, så hen vet vad som finns där
    const tpt = cands.map(c => { const dit = Math.hypot(c.x + 0.5 - p.x, c.y + 0.5 - p.y), hem = c.d + smutsAvdrag(s, c.x, c.y), f = c.ruta && FYND[c.ruta];
      return (f ? turRuta(richness(s, c.ruta!, c.x + 0.5, c.y + 0.5) / f.topp * (f.saker ?? 1), dit, hem, tur, f.ruta!()) : turPerTimme(perceive(s, p, k, c.x, c.y, sight, u, syns, nu, true), dit, hem, tur)) / del(c.x, c.y); });
    const ref = Math.max(1e-9, ...tpt);
    cands.forEach((c, i) => {
      const sc = tpt[i] - fear(s, p, areaOf(c.x, c.y)) * MINNE.radslaTur * ref + (rnd(s, 'val', p) - 0.5) * MINNE.valBrus * ref;
      if (sc > bs) { bs = sc; best = c; }
    });
  } else {
    // ute på isen väger fiskaren risken att gå igenom den (steg 12.1.209): mer ju tunnare den är
    const vt = vattenNu(s), isRisk = k === 'fiske' && islagt(s) ? IS.tunnRadsla * isTunnhet(s) : 0;
    for (const c of cands) {
    const sc = perceive(s, p, k, c.x, c.y, sight, u, syns, nu) - c.d * PLATS.avstandPris + rnd(s, 'val', p) * MINNE.valBrus - (isRisk && vt[c.y * W + c.x] === T.Vatten ? isRisk : 0);
    if (sc > bs) { bs = sc; best = c; }
    }
  }
  if (!best || best.ruta || sees(s, p, best.x, best.y, sight)) return best; // till fyndet på rutan går hen raka vägen
  // väl framme letar hen upp den bästa platsen i området, med samma krav som platserna hen valde bland (spotFor i val.ts):
  // inte i ett hus, och för samlandet räknas toa-smutsen som en längre väg (steg 10.11.14). Närmare lägret går bra: där
  // växer inget
  const x0 = Math.max(0, best.x - MINNE.sokR), y0 = Math.max(0, best.y - MINNE.sokR);
  const tiles = vattenNu(s), shore = strandNu(s); // vattnet som det är nu (torkan, steg 3.8.2)
  const paIsen = k === 'fiske' && islagt(s), isRisk = paIsen ? IS.tunnRadsla * isTunnhet(s) : 0, vak = paIsen ? baraVidVak(s, p) : undefined; // ute på isen (steg 12.1.209), vid vakarna när isen är för tjock (steg 16.3.649)
  const smuts = (x: number, y: number) => k === 'samla' ? smutsAvdrag(s, x, y) : 0; // toa-smutsen som en längre väg (steg 10.11.14)
  // det som växer syns på håll, men hur mycket andra tagit ur ett snår vet hen bara om hen ser det härifrån eller har varit där eller
  // hört om det (steg 16.3.539)
  const minns = (a: number) => { const l = findL(p, k, a); return l?.g ? 1 - l.c * litarPa(p, l.src) * (1 - minnsKvar(s, l)) : 1; };
  const ger = somSaker(k) ? (x: number, y: number) => sees(s, p, x, y, sight) ? nu(x + 0.5, y + 0.5) : vaxerAt(s, k, y * W + x) * minns(areaOf(x, y)) : (x: number, y: number) => nu(x + 0.5, y + 0.5);
  let r = best, rs = ger(best.x, best.y) / del(best.x, best.y) - smuts(best.x, best.y) * MINNE.sokPris - (paIsen && tiles[best.y * W + best.x] === T.Vatten ? isRisk : 0);
  for (let y = y0; y < Math.min(H, best.y + MINNE.sokR + 1); y++) for (let x = x0; x < Math.min(W, best.x + MINNE.sokR + 1); x++) {
    const i = y * W + x; // bara land, och för fiske bara stranden
    const is = paIsen && tiles[i] === T.Vatten;
    if (tiles[i] === T.Vatten && !is || (k === 'fiske' && !shore[i] && !is) || bitAt(s, x, y) || vak && !vak(x, y)) continue;
    const v = ger(x, y) / del(x, y) - (Math.hypot(x - best.x, y - best.y) + smuts(x, y)) * MINNE.sokPris - (is ? isRisk : 0);
    if (v > rs) { rs = v; r = { x, y, d: utanforByn(s, x, y) }; }
  }
  return r;
}
// hur mycket personen tror att arbetet ger: det hen ser i närområdet eller det bästa hen minns längre bort. Låg inga saker i synhåll från
// byn den dagen (naraKvar) syns bara att det växer där, och då vägs det med det hen själv vet, som för platser hen inte ser (egetKvar, steg 16.3.539)
export const prospectFor = (s: State, p: Person, k: Kind) => Math.max(prospect(s, k) * (naraKvar(s, k) === undefined ? egetKvar(s, p, k) : 1), bestKnown(s, p, k));
// ... och hur stor del av sakerna hen tror ligger kvar (steg 16.3.539): det man ser från byn, eller det hen tror om resten
export const kvarFor = (s: State, p: Person, k: Kind) => Math.max(naraKvar(s, k) ?? 0, egetKvar(s, p, k));
// ett område där personen tror att det finns flinta
export function flintArea(p: Person) {
  let best: Lardom | undefined;
  for (const l of p.lardomar ?? []) if (l.k === 'flinta' && l.c > MINNE.flintaSaker && (!best || l.c > best.c)) best = l;
  return best?.a;
}

// en olycka (en död eller en svår skada, om = det man minns): de som såg den, och de närmaste, blir rädda för platsen
export function fearPlace(s: State, victim: Person, cause: string, om = `${victim.name} dog ${cause} där`) {
  if (utanforByn(s, victim.x, victim.y) < MINNE.olyckaBy) return; // inte mitt i byn
  const a = areaOf(victim.x, victim.y);
  for (const q of living(s)) {
    const saw = Math.hypot(q.x - victim.x, q.y - victim.y) < MINNE.olyckaSyn;
    const close = victim.partner === q.id || isParent(victim, q) || isParent(q, victim); // die() har redan tagit bort q.partner
    if (!saw && !close) continue;
    const l = findL(q, 'fara', a);
    const v = saw ? MINNE.radslaSett : MINNE.radslaHort, c = saw ? MINNE.radslaSettSaker : MINNE.radslaHortSaker;
    if (l) { l.v = Math.max(l.v, v); l.c = Math.max(l.c, c); l.t = s.now; l.om = om; }
    else { (q.lardomar ??= []).push({ k: 'fara', a, v, c, t: s.now, led: saw ? 0 : 1, om }); trim(s, q); }
  }
}

// ---------- samtal ----------
// hur gärna en lärdom berättas, före säkerheten: slagets eget tal (dela i LARDOMAR), annars hur mycket den säger, och en nyhet minst 1.
// Ett fynd säger (steg 16.3.569) det största av vad platsen gav när den sågs och hur mycket hen tror att den nu skiljer sig från vad den
// brukar ge (g): en tom plats som brukar vara rik säger lika mycket som en rik, och inget längre när den vuxit tillbaka (hoped)
export function berattVikt(s: State, l: Lardom) {
  const sager = arFynd(l.k) && l.g !== undefined ? Math.max(l.v, l.g - hoped(s, l)) : l.v;
  return LARDOMAR[l.k].dela?.(s, l) ?? (nyhet(s, l) ? Math.max(1, sager) : sager);
}
// den som talar berättar ibland vad hen vet; sociala personer och berättare delar mer
export function share(s: State, a: Person, b: Person, r: Rel, slag: SamtalDef) {
  const now = s.now;
  const mentor = arMentor(a, b) ? RELT.mentorLar : 1; // mentorn lär ut mer, och man berättar mer för sin bästa vän (steg 3.1.1)
  teach(s, a, b, slag, mentor);
  const talk = (MINNE.delaBas + (stat(a, 'karisma', now) + stat(a, 'empati', now)) / MINNE.delaDiv + (slag.dela ? MINNE[slag.dela] : 0)) * (arBast(a, b) ? RELT.bastBerattar : 1);
  if (a.lardomar?.length && rnd(s, 'minne', a) < talk) {
    // man berättar helst om rädslor, rika platser, tomma platser som brukar vara rika och platser som visat sig sämre än man trott.
    // Först dras slaget, som väger lika mycket som sin tyngsta lärdom, så att antalet inte spelar någon roll, och sedan en lärdom av
    // slaget (steg 16.3.573)
    const slagen = new Map<LKind, { L: Lardom[]; w: number[] }>();
    for (const l of a.lardomar) {
      let g = slagen.get(l.k); if (!g) slagen.set(l.k, g = { L: [], w: [] });
      g.L.push(l); g.w.push(berattVikt(s, l) * l.c);
    }
    const G = [...slagen.values()], g = pickViktat(s, G, G.map(g => Math.max(...g.w)), 'minne', a);
    const l = pickViktat(s, g.L, g.w, 'minne', a);
    if (l.k === 'ort') berattaOrt(s, a, b, l, r); else if (l.k === 'uppdrag') UPPDRAGKROK.beratta?.(s, a, b, l, r); else tell(s, a, b, l, r);
  }
  skvaller(s, a, b, r, slag.dela === 'delaBerattelse'); // och om vad hen tycker om andra (steg 3.3, rykten.ts)
  if (a.varsel) delaVarsel(s, a, b, r); // och om en motgång som kommer (steg 3.8.1, motgang.ts)
  // kunskap: den som kan något bättre lär ut lite
  if (a.kunskap) for (const k in a.kunskap) {
    if (KUNSKAPER[k]?.kropp) continue; // det som lärs med kroppen sprids inte i samtal (steg 15.5.6)
    const e = a.kunskap[k], d = e.v - kn(b, k);
    if (d > MINNE.larMin && rnd(s, 'minne', a) < MINNE.larChans * mentor) {
      lartUt(s, a, b);
      delade('kunskap', KUNSKAPER[k]?.ikon ?? k, KUNSKAPER[k]?.larAv ?? KUNSKAPER[k]?.namn.toLowerCase()); // samtalets ämne (steg 3.9.5)
      const before = kn(b, k), v = learnK(b, k, d * MINNE.larDel * (MINNE.larBas + stat(b, 'intelligens', now) / 20), now);
      e.t = now; // att lära ut håller kunskapen vid liv
      const larAv = KUNSKAPER[k]?.larAv;
      if (larAv && before < MINNE.larKant && v >= MINNE.larKant) loggBer(s, 'l_lart', b.id * 997 + a.id, { ...larFalt(s, b), av: a.name, lara: larAv }, 'skill', [b.id, a.id], { slag: 'lar', k: b.id, n: b.name, d: `${a.name}|att ${larAv}` });
    }
  }
}
// den som läser en lärdom på ett blad (steg 10.6.5, skrift.ts) får den med skrivarens säkerhet och skrivaren som källa, ett led
// längre bort; lärdomen står som den var när den skrevs, så den kan ha blivit gammal och osann
export function lasLardom(s: State, q: Person, l: Lardom, av: number) {
  if (findL(q, l.k, l.a, l.sl)) return;
  (q.lardomar ??= []).push({ k: l.k, a: l.a, ...(l.sl !== undefined ? { sl: l.sl } : {}), v: l.v, ...(l.g !== undefined ? { g: l.g } : {}), c: l.c, t: l.t, src: av, led: (l.led ?? 0) + 1, ...(l.om ? { om: l.om } : {}) });
  trim(s, q);
}
// hur mycket b tror på a när a berättar (mindre på en lögnare, steg 3.3.3), och att berätta eller höra något igen stärker
// minnet med säkerheten c (kodgenomgången, fynd 175)
export const tillit = (a: Person, b: Person, r: Rel) => clamp(MINNE.troBas + r.op / MINNE.troDiv, MINNE.troMin, MINNE.troMax) * lognFaktor(b, a);
export const stark = (c: number) => Math.min(1, c + MINNE.berattaStark * (1 - c));
// det som hände vid tiden t är färskt i två dygn, och en rättelse är en nyhet lika länge
const farsk = (s: State, t: number) => s.now - t < MINNE.nyhetDygn * DAY;
export const nyhet = (s: State, l: Lardom) => l.ny !== undefined && farsk(s, l.ny);
export function tell(s: State, a: Person, b: Person, l: Lardom, r: Rel) {
  // att berätta stärker det egna minnet, men platsen sågs inte nu (t, återväxten räknas därifrån)
  l.c = stark(l.c);
  if (l.k === 'pris') delade('pris', 'silver', prisOm(s, l)); // samtalets ämne (steg 3.9.5, 10.5.15)
  else delade(l.k === 'fara' || l.k === 'flod' ? 'fara' : 'plats', LARDOMAR[l.k].ikon, l.k === 'fara' ? (l.om?.endsWith(' där') ? `platsen där ${l.om.slice(0, -4)}` : 'en farlig plats') : l.k === 'flod' ? 'översvämningen' : LARDOMAR[l.k].vad); // högvattnet är en fara, inte en plats där något finns (steg 12.1.118) // samtalets ämne (steg 3.9.5)
  const trust = tillit(a, b, r);
  const c = l.c * trust * MINNE.troDel;
  // man överdriver gärna, särskilt det som är farligt
  const ld = LARDOMAR[l.k], [om, os] = ld.over?.() ?? [MINNE.over, MINNE.overSpann];
  const v = ld.ordagrant ? l.v : clamp(l.v * (1 + (rnd(s, 'minne', a) - om) * os), 0, lardomMax(l.k));
  const e = findL(b, l.k, l.a, l.sl);
  if (e && l.k === 'flod') { e.v = Math.max(e.v, v); e.c = Math.max(e.c, c); return; } // hur högt vattnet nådde: det högsta gäller
  if (e) {
    // vad en plats ger ändras (ett fynd, steg 16.3.569): det som sågs senast gäller, sett eller hört. Är det berättade äldre än det hen vet
    // ändras inget, är det nyare ersätter det, med sin säkerhet, och samma iakttagelse hörd igen stärker det hen hört. För resten väger egen
    // upplevelse tyngre, utom mot en nyhet, som ersätter. Annars vägs det ihop
    const fynd = arFynd(l.k), nyare = l.t > e.t, galler = fynd ? nyare : nyhet(s, l), egen = e.src === undefined && e.led === 0;
    if (fynd ? l.t < e.t || (egen && !nyare) : egen && !galler && e.c >= c) return;
    // tiden vägs på samma sätt som värdet, så att det nyare väger in (steg 2.12.5)
    e.t = galler || fynd ? l.t : (e.t * e.c + l.t * c) / (e.c + c);
    e.v = galler ? v : (e.v * e.c + v * c) / (e.c + c); if (l.g !== undefined) e.g = l.g; e.c = fynd && nyare ? c : Math.max(e.c, c);
    if (galler) { if (nyhet(s, l)) e.ny = l.ny; else delete e.ny; }
    if (fynd && nyare) { e.src = a.id; e.led = (l.led ?? 0) + 1; }
    else if ((e.src !== undefined || e.led) && (l.led ?? 0) + 1 < (e.led ?? 1)) { e.src = a.id; e.led = (l.led ?? 0) + 1; } // kortare väg till källan
    if (l.om && !e.om) e.om = l.om;
    return;
  }
  (b.lardomar ??= []).push({ k: l.k, a: l.a, ...(l.sl !== undefined ? { sl: l.sl } : {}), v, ...(l.g !== undefined ? { g: l.g } : {}), c, t: l.t, src: a.id, led: (l.led ?? 0) + 1, ...(l.om ? { om: l.om } : {}), ...(nyhet(s, l) ? { ny: l.ny } : {}) });
  trim(s, b);
  count(s, 'berattat'); gjort(s, a, 'berattat');
  if (l.k === 'fara' && l.om && forstaGang(s, 'rykte' + l.a + ':' + l.om)) log(s, `Berättelsen om hur ${l.om.replace(' där', '')} sprids i byn. Fler blir rädda för ${placeName(s, l.a)}.`, 'world', [a.id, b.id]);
}

// ---------- glömska ----------
// körs en gång i timmen: lärdomar bleknar på några dygn, kunskap som inte används på flera dygn bleknar långsamt
export function forget(s: State, hours: number) {
  const now = s.now;
  for (const p of s.people) {
    if (p.died !== undefined || p.left !== undefined) { p.lardomar = undefined; continue; }
    const m = stat(p, 'minne', now);
    if (p.lardomar) {
      const tau = 24 * (MINNE.glomBas + m / MINNE.glomMinne); // 3–13 dygn
      p.lardomar = p.lardomar.filter(l => {
        if (l.k === 'ort') { if (ortBleknar(l, hours, tau)) return true; count(s, 'glomt'); return false; } // en nivå i taget (steg 11.4.3)
        l.c *= Math.exp(-hours / (tau * (LARDOMAR[l.k].glom?.() ?? 1)));
        if (l.c >= MINNE.glomGrans) return true;
        count(s, 'glomt'); return false;
      });
      if (!p.lardomar.length) p.lardomar = undefined;
    }
    if (p.kunskap) for (const k in p.kunskap) {
      const e = p.kunskap[k];
      if (now - e.t > MINNE.kunskapStill * DAY) e.v *= Math.exp(-hours / (24 * MINNE.kunskapDygn * (MINNE.kunskapBas + m / MINNE.kunskapMinne)));
      if (e.v < MINNE.kunskapBort) delete p.kunskap[k];
    }
  }
}

// ---------- att visa ----------
const DIRS = ['öster', 'sydost', 'söder', 'sydväst', 'väster', 'nordväst', 'norr', 'nordost'];
export function placeName(s: State, a: number) {
  const m = getMap(s.seed), g = groundOf(s), f = bynsMitt(s);
  const x0 = (a % aw()) * AREA, y0 = Math.floor(a / aw()) * AREA;
  let n = 0, wat = 0, sten = 0, skog = 0, sand = 0;
  for (let y = y0; y < Math.min(H, y0 + AREA); y++) for (let x = x0; x < Math.min(W, x0 + AREA); x++) {
    const i = y * W + x, t = m.tiles[i]; n++;
    if (t === T.Vatten) wat++; else if (t === T.Sten) sten++; else if (t === T.Sand) sand++; else if (g.trees[i] >= FOREST) skog++;
  }
  const terr = sten > 6 ? 'vid stenarna' : wat > n * 0.25 ? 'vid vattnet' : skog > n * 0.5 ? 'i skogen' : sand > n * 0.3 ? 'på stranden' : 'på ängen';
  const c = areaCenter(a), dx = c.x - f.x, dy = c.y - f.y;
  if (utanforByn(s, c.x, c.y) < 3) return `${terr} nära byn`;
  const dir = DIRS[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
  return `${terr} ${dir} om byn`;
}
const vattenOrd = (v: number) => v < 0.2 ? 'Rent vatten' : v < 0.5 ? 'Lite grumligt vatten' : 'Smutsigt vatten';
const amount = (v: number) => v >= 0.7 ? 'Gott om' : v >= 0.35 ? 'En del' : v >= 0.1 ? 'Lite' : 'Nästan inga';
// en lärdom i ord, med hur säker personen är, varifrån den kommer och om den stämmer. what är texten utan platsen.
export function describe(s: State, l: Lardom) {
  if (l.k === 'pris') return describePris(s, l);
  if (l.k === 'ort') return describeOrt(s, l);
  if (l.k === 'uppdrag' && UPPDRAGKROK.describe) return UPPDRAGKROK.describe(s, l);
  const place = placeName(s, l.a);
  const rel = (v: number) => relOf(l.k, v);
  const what0 = l.k === 'fara' ? `Farligt${l.om ? `: ${l.om}` : ''}` : l.k === 'flinta' ? 'Flinta finns' : l.k === 'vatten' ? vattenOrd(l.v)
    : l.k === 'flod' ? `Vattnet nådde ${l.v === 1 ? 'en ruta' : `${l.v} rutor`} upp på land`
    : l.g !== undefined && rel(l.g) < 0.1 ? `${LARDOMAR[l.k].inga} längre`
    : l.g !== undefined && rel(l.g) > rel(l.v) + 0.35 ? `${amount(rel(l.v))} ${LARDOMAR[l.k].vad}, växer tillbaka` : `${amount(rel(l.v))} ${LARDOMAR[l.k].vad}`;
  const what = what0 + (nyhet(s, l) ? ', sämre än man trott' : '');
  const text = l.k === 'fara' ? `Rädd för platsen ${place}${l.om ? ` (${l.om})` : ''}` : l.k === 'flod' ? `${what} vid byn, och där bygger man inte` : `${what} ${place}`;
  const src = l.src === undefined ? (l.led ? 'fick höra om det' : 'egen erfarenhet') : `hört av ${byId(s, l.src)?.name ?? 'någon'}${(l.led ?? 1) > 1 ? `, ${l.led} led från den som var där` : ''}`;
  const sure = l.c >= 0.75 ? 'säker' : l.c >= 0.4 ? 'ganska säker' : 'osäker';
  let wrong = '';
  if (l.k === 'flod') wrong = ''; // det man varit med om stämmer
  else if (l.k === 'fara') wrong = 'platsen är inte farligare än andra' + (l.v > 0.95 ? ', och rädslan har vuxit när den berättats' : '');
  else {
    const c = areaCenter(l.a), real = areaNu(s, l.k, l.a, c.x, c.y);
    if (l.k === 'flinta') { if (real < 0.5) wrong = 'fel, där finns ingen flinta'; }
    else if (l.k === 'vatten') { if (Math.abs(l.v - real) > 0.3) wrong = l.v > real ? 'vattnet är renare än så' : 'vattnet är smutsigare än så'; }
    else if (rel(l.v) > rel(real) + 0.25) wrong = l.src === undefined && !l.led ? 'stämmer inte längre' : 'överdrivet eller inaktuellt';
    else if (rel(real) > rel(l.v) + 0.35) wrong = 'det finns mer än så';
  }
  return { text, what, place, src, sure, wrong };
}

// ---------- priserna som lärdomar (steg 10.5.15, "Ekonomi och handel (Priser som lärdomar)" i designdokumentet) ----------
// Byn minns vad en grannklan betalar för ett slag: klanen (a) och slaget (sl) är nyckeln, påslaget på grundvärdet (v, klanens
// pris) värdet. Den som handlat med klanens handlare vet priset på det som byttes; småpratet med handlaren och främlingen som
// pratat med ledaren ger ett osäkrare pris. Priserna sprids i samtal oförändrade, glöms långsamt och har ett eget tak
// Från steg 11.6.4 är nyckeln byn i världen (a = radens nummer) och slaget en sak eller en hel varugrupp (sl = "grupp:mat",
// "maten är dyr i Granåsen"). Det man tror om en sak går före det man tror om dess grupp, och ett okänt pris räknas som 1
const byNamn = (s: State, nr: number) => s.varld?.rader?.find(r => r.nr === nr)?.namn ?? 'en by';
const GR = 'grupp:';
const slagNamn = (sl: string) => (sl.startsWith(GR) ? prisKrok.gruppNamn(sl.slice(GR.length)) : sakNamn(sl)).toLowerCase();
const prisOm = (s: State, l: Lardom) => `vad ${byNamn(s, l.a)} betalar för ${l.sl!.startsWith(GR) ? slagNamn(l.sl!) : sakOrd(l.sl!)[2]}`; // "för flintknivar", "för kor" (steg 12.1.118)
// p lär sig byns pris på slaget med säkerheten c (1 = egen affär), av src (den som berättade) eller själv
export function larPris(s: State, p: Person, by: number, sl: string, c: number, src?: number) {
  const v = prisKrok.radPris(s, by, sl), e = findL(p, 'pris', by, sl), fel = !!e && Math.abs(e.v - v) >= MINNE.prisFel - 1e-9;
  if (e) {
    if (c < e.c && !fel) { e.c = stark(e.c); return; } // det man redan tror säkrare stärks bara
    e.v = v; e.c = c; e.t = s.now; e.src = src; e.led = src === undefined ? 0 : 1;
    if (fel) { e.ny = s.now; count(s, 'prisRattat'); } else delete e.ny;
    return;
  }
  (p.lardomar ??= []).push({ k: 'pris', a: by, sl, v, c, t: s.now, ...(src !== undefined ? { src } : {}), led: src === undefined ? 0 : 1 });
  count(s, 'prisLart');
  trim(s, p);
}
// det p tror att byn betalar för saken, gånger grundvärdet: lärdomen om saken, annars om dess grupp, vägd med säkerheten, annars 1
export const trorPris = (p: Person | undefined, by: number | undefined, sl: string) => {
  if (!p || by === undefined) return 1;
  const g = prisKrok.grupp(sl), l = findL(p, 'pris', by, sl) ?? (g ? findL(p, 'pris', by, GR + g) : undefined);
  return l ? l.c * l.v + (1 - l.c) : 1;
};
// tror p något om vad byn betalar för saken eller dess grupp (köpen på en handelsresa, steg 11.6.11)
export const kannerPris = (p: Person, by: number, sl: string) => { const g = prisKrok.grupp(sl); return !!(findL(p, 'pris', by, sl) ?? (g ? findL(p, 'pris', by, GR + g) : undefined)); };
function describePris(s: State, l: Lardom) {
  const place = byNamn(s, l.a), namn = slagNamn(l.sl!);
  const what = (l.v >= 1.15 ? `Betalar bra för ${namn}` : l.v <= 0.85 ? `Betalar dåligt för ${namn}` : `Vanligt pris för ${namn}`) + ` (${Math.round(l.v * 100)} %)` + (nyhet(s, l) ? ', ett annat pris än man trott' : '');
  const src = l.src === undefined ? (l.led ? 'fick höra om det' : 'egen affär') : `hört av ${byId(s, l.src)?.name ?? 'någon'}${(l.led ?? 1) > 1 ? `, ${l.led} led från den som visste` : ''}`;
  const sure = l.c >= 0.75 ? 'säker' : l.c >= 0.4 ? 'ganska säker' : 'osäker';
  const wrong = Math.abs(prisKrok.radPris(s, l.a, l.sl!) - l.v) >= MINNE.prisFel - 1e-9 ? 'stämmer inte längre' : '';
  return { text: `${what} hos ${place}`, what, place, src, sure, wrong };
}
