import { ByteMinne, ByteVara, HOUR, LogEntry, MIN, SEC, Person, State } from './typer';
import { fargKrok } from './fargkrok';
import { SAKER, isTool } from './saker';
import { antal, och } from './ord';
import { Ting } from './agande';
import { ALDER, REL, ageOf, getRel, isKin } from './folk';
import { kronikaBer, loggBer } from './berattelser';
import { ownMove, zoneAt } from './lager';
import { bitAt, blocked } from './byggnad';
import { stationAt } from './stationer';
import { W, H, inMap } from './typer';
import { grundvarde, kartVarde, vardeKrok } from './varde';
import type { Skrift } from './skrift';
import { kvVarde } from './kvalitet';
import { kronika } from './historik';
import { balans } from './balans';
import { notis } from './notiser';
import { BYN } from './egendom';

// ---------- ett bytessystem för alla byten (steg 4.4.1.1) ----------
// Ett byte mellan två bybor och ett byte med handlaren (handel.ts) är samma byte: två parter (Part), samma värdering (var och
// en efter sitt eget behov, `varde`), samma gång i bytet (byte i behov.ts) och samma rader i loggen och krönikan. En part är en
// bybo, byn (det gemensamma förrådet) eller handlaren; parten säger själv vad den behöver, vad den kan byta bort och hur en
// sak lämnar och kommer till den. Ett stort byte (ett redskap, flera saker åt gången eller mycket värt, BYTE.stort) görs på
// en filt: båda lägger fram bara det som förhandlas om. När bytet är godkänt syns ett handslag över båda (BYTE.handslagSek),
// sakerna går från den ena filten till den andra (BYTE.flyttSek) och filtarna plockas ihop strax efter (BYTE.packaMin).
// Små vardagsbyten och gåvor är snabba överlämningar: saken syns gå från hand till hand (s.overl). Loggen tar alla byten;
// krönikan bara de som är värda BYTE.stort eller mer, med kvaliteten (B.41), och de gåvor som betyder något (ett redskap till ett barn, mat till den som höll på att dö).
//
// Ur den långa kodkartan (steg 16.1.47):
// Själva bytet är `bytaMed` i behov.ts (byte mellan bybor går dit via `byte`), samma värdering och gång för alla parter;
// `flytta` flyttar en sak mellan två parter. `byteKlart` skriver samma rad i loggen för alla byten och i krönikan för de
// stora (`stortByte`: ett redskap, minst `BYTE.stortSlag` slag eller minst `BYTE.stort` i värde), och lägger två filtar
// mitt emot varandra (steg 4.5.4.13: var parts egen filt med det hen ger, `vem` och samma `par`, `FILT_MOT` rutor isär,
// `filtMot` hittar den andra), som plockas ihop strax efter bytet (`BYTE.packaMin`, steg 4.5.4.17); bytet minns
// (`ByteMinne` i typer.ts: vem, vad var och en gav och priset i silver styck, `BYTESPRIS` för handlarens priser, var
// filtarna låg) hos byborna som var med (`p.byten`, `BYTE.minnas`; ett avbrutet trängs ut före ett riktigt), hos
// handlaren (`h.bytt[].m`) och med raden i loggen: `loggaByte` sätter `LogEntry.bnr` (bytets nummer) när någon minns det
// och annars hela `LogEntry.byte`, och `radByte(s, l)` hittar bytet för en rad (steg 5.5.6, mindre sparfil).
// ui/handel.ts ritar handslaget över båda (`BYTE.handslagSek`) och sakerna som går mellan filtarna (`BYTE.flyttSek`);
// handslaget vid raden i loggen och bland en persons byten (`byteKnapp` i ui/hjalp.ts) öppnar hela bytet i filtfliken
// (`ui.byteNr`, ui/flikar/filt.ts). Scenariot `handslag`; ett litet byte och en gåva (`gavaKlar`) är överlämningar
// (`s.overl`) där saken syns gå från hand till hand. `stadaByten` (varje timme) tar bort det som inte syns längre, och
// `s.bytt` minns i `BYTE.tillbakaTim` vad som bytts bort, så att ingen köper tillbaka det (`nyssBytt`). Ritas i
// ui/handel.ts. Scenario: bytessystem.
export const BYTE = balans('byte', {
  stort: 15, // ett byte värt så mycket (grundvärdet av det som byts, ungefär arbetstimmar) eller mer är ett stort byte: det görs på filtar och står i krönikan (B.41) ...
  viktVarde: 0.025, // ett stort bytes vikt i sammanfattningen: 1 + så här mycket per värde (B.41)
  stortSlag: 4, // ... på filtar görs också ett byte med så många slag av saker eller fler, och ett byte med ett redskap
  handslagSek: 3, // så många sekunder syns handslaget över båda när ett byte är godkänt (steg 4.5.4.17) ...
  flyttSek: 3, // ... sedan går sakerna från den ena filten till den andra på så många sekunder ...
  packaMin: 1, // ... och filtarna plockas ihop så här många minuter efter det
  minnas: 10, // så många byten minns en bybo (p.byten)
  overlSek: 40, // så många sekunder (spelets tid) tar det för saken att gå från hand till hand
  tillbakaTim: 1, // så många timmar efter ett byte behöver den som fick ett slag av saker det mer ...
  nyssFatt: 2, // ... så här mycket mer (gånger 1 + detta), när den som gav det vill ha det tillbaka (steg 10.2.43)
  // två filtar mitt emot varandra ligger så långt isär (rutor, mitt till mitt): filten är drygt en ruta djup, så det blir ungefär
  // en ruta fritt mellan dem (steg 4.5.7.1), och var och en står bakom sin egen filt, BYTE.bakom rutor från filtens mitt
  filtMot: 2.4,
  bakom: 1,
});

export interface Vara { k: string; n: number; t?: Ting; djur?: number; nr?: number; q?: number; hus?: number; varde?: number; skrift?: Skrift; farg?: string; inne?: Ting['inne'] } // farg och inne = plaggets färg och vätskan i behållaren hos handlaren, som inte är ett ting i byn än (steg 15.3.11) // nr = redskapets ordningstal i gruppen när byn bjuder ut flera (1 = det första som lämnar byn, steg 12.1.201) // skrift = kartan på handlarens blad (steg 11.7.5) // hus = huset som byts (k = 'hus', en symbol på filten, steg 7.2.12), varde = vad det är värt i bytet
// // q = kvaliteten på handlarens redskap, som inte är ett ting i byn än
// vad en till av ett slag är värd för en part (steg 16.3.459), gånger grundvärdet, när parten har n fler av slaget än nu (n under
// noll: färre) och andra enheter av samma behov: så många som behövs är värda bristen, de följande mindre och resten som överflöd.
// Den i:te parten får är en(i - 1), och den i:te den ger är en(-i): samma värde åt båda hållen, så ingen vill ha tillbaka det den
// nyss betalat med. id = behovet saken fyller (maten, redskapsgruppen eller saken själv), per = hur mycket en sak fyller av det
export interface StyckVarde { id: string; per: number; en(n: number, andra?: number): number }
// en part i ett byte. id = personens id, BYN för byn och ett negativt tal för handlaren. p = personen (bybon eller ingen)
export interface Part {
  id: number;
  namn: string;
  p?: Person;
  x: number; y: number;
  varde(k: string): number; // hur mycket parten behöver en till av slaget k, gånger grundvärdet (behovAv i behov.ts)
  nytta?(k: string): StyckVarde; // samma värde, en sak i taget: av det parten får (farVarde) och räknat bakåt av det den ger (gerVarde, steg 16.3.459); saknas = varde(k) för varje
  kvar?(k: string, i: number): number; // vad den i:te av slaget k som parten ger bort är värd, gånger grundvärdet, när det inte är nyttan räknad bakåt (handlarens vinst)
  kanner?(nr: number): number | undefined; // det parten vet om platsen nr i världen, som en karta värderas efter (steg 11.7.5)
  over(utom: readonly string[]): Vara[]; // det parten kan byta bort, utom slagen i utom
  lamna?(w: Vara): Vara; // saken lämnar parten (handlarens packning, byns förråd): ger det som lämnade
  ta?(w: Vara, fran: Part): void; // saken kommer till parten
  handel?: number; // färdigheten Handel hos den som förhandlar (steg 4.4.1.4; bybon, den som handlar för byn, handlaren)
  rymmer?(): number; // så många kg till kan parten ta emot (handlarens packning); saknas = hur mycket som helst
}
// färgen på plagget och vätskan i behållaren räknas med, som i tingets värde (tingVarde), för ett ting i byn och för handlarens vara (steg 15.3.11)
const tillagg = (v: Vara) => { const f = v.t?.farg ?? v.farg, i = v.t?.inne ?? v.inne, c = v.t?.c ?? 1; return (f ? vardeKrok.farg({ farg: f, c } as Ting) : 0) + (i ? i.n * grundvarde(i.v) + vardeKrok.inne({ k: v.k, c, inne: i } as Ting) : 0); };
export const vardeOf = (v: Vara) => { const k = kartOf(v); return v.varde ?? (k ? kartVarde(k) * (v.t?.c ?? 1) : grundvarde(v.k) * (v.t ? v.t.c * kvVarde(v.t) : 1) + tillagg(v)); };
// kartan i en vara (steg 11.7.5): ett blad med platser, i byn eller i handlarens packning
export const kartOf = (v: Vara) => v.skrift?.platser ? v.skrift : v.t?.skrift?.platser ? v.t.skrift : undefined;
// vad varan är värd för parten P: grundvärdet gånger behovet, och en karta platserna. Köparen (kop) räknar bara de platser hen
// inte känner; den som ger bort kartan räknar alla
export function vardeAv(w: Vara, P: Part, kop: boolean) {
  const k = kartOf(w);
  return k ? kartVarde(k, kop ? P.kanner : undefined) * (w.t?.c ?? 1) : vardeOf(w) * P.varde(w.k);
}
// hur många av de n första som är värda lika mycket som den första. Värdet ändras bara åt ett håll, så det letas med dubblade steg
export function likaManga(n: number, f: (i: number) => number) {
  const x = f(1);
  let lo = 1, hi = 1;
  for (let steg = 1; hi < n; steg *= 2) { hi = Math.min(n, lo + steg); if (f(hi) !== x) break; lo = hi; }
  if (lo === hi) return n;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (f(m) === x) lo = m; else hi = m; }
  return lo;
}
function summa(n: number, f: (i: number) => number) {
  let v = 0;
  for (let i = 0; i < n - 1e-9;) { const m = Math.min(likaManga(Math.ceil(n - i - 1e-9), j => f(i + j)), n - i); v += m * f(i + 1); i += m; }
  return v;
}
// en karta, ett hus och det som har ett eget värde är en enda sak och värderas som den är
const enSak = (w: Vara) => !!kartOf(w) || w.hus !== undefined || w.varde !== undefined;
// vad den i:te av w är värd för P när P ger bort den, gånger grundvärdet. Ett redskap som byn bjuder ut har sitt ordningstal i gruppen (nr)
export function gerEn(w: Vara, P: Part): (i: number) => number {
  const nyt = P.kvar || enSak(w) ? undefined : P.nytta?.(w.k), f = P.kvar ? (i: number) => P.kvar!(w.k, i) : nyt ? (i: number) => nyt.en(-i) : undefined;
  if (!f || enSak(w)) { const v = vardeAv(w, P, false) / Math.max(1e-9, vardeOf(w)); return () => v; }
  return w.t ? () => f(w.nr ?? 1) : f;
}
// vad de n första av w (n = alla om inget anges) är värda för P när P ger bort dem, en efter en med det som blir kvar (steg 12.1.188)
export const gerVarde = (w: Vara, P: Part, n = w.n) => enSak(w) ? n * vardeAv(w, P, false) : summa(n, gerEn(w, P)) * vardeOf(w);
// de flesta hela sakerna ur v som P kan ge bort för mal (vad betalningen är värd för P), räknade en i taget: den som är värd minst för
// P härnäst först (steg 16.3.459). gang = hur mycket mer P vill ha för ett slag än det är värt
export function mestFor(v: readonly Vara[], P: Part, mal: number, gang: (w: Vara) => number): Vara[] {
  const rader = v.map(w => { const en = gerEn(w, P), per = vardeOf(w) * gang(w); return { w, n: 0, pris: (i: number) => en(i) * per }; });
  for (let kvar = mal + 1e-9; ;) {
    let b: (typeof rader)[number] | undefined, bp = Infinity;
    for (const r of rader) if (r.n + 1 <= r.w.n + 1e-9) { const x = r.pris(r.n + 1); if (x <= kvar && x < bp) { b = r; bp = x; } }
    if (!b) break;
    const r = b, lika = likaManga(Math.floor(r.w.n - r.n + 1e-9), i => r.pris(r.n + i)), n = bp > 1e-9 ? Math.min(lika, Math.floor(kvar / bp)) : lika;
    r.n += n; kvar -= n * bp;
  }
  return rader.filter(r => r.n > 0).map(r => ({ ...r.w, n: r.n }));
}
// vad n av w är värda för P när P får dem, en efter en (steg 16.3.459). har = så många av slaget P redan fått i samma byte, och
// andra = det P fått av annat som fyller samma behov
export function farVarde(w: Vara, P: Part, n = w.n, har = 0, andra = 0) {
  const nyt = enSak(w) ? undefined : P.nytta?.(w.k);
  return nyt ? summa(n, i => nyt.en(har + i - 1, andra)) * vardeOf(w) : n * vardeAv(w, P, true);
}
// vad varorna v är värda för P som får dem alla: två slag som fyller samma behov delar på bristen
export function farFor(v: readonly Vara[], P: Part) {
  const slag = new Map<string, number>(), fyllt = new Map<string, number>();
  let x = 0;
  for (const w of v) {
    const nyt = enSak(w) ? undefined : P.nytta?.(w.k), har = slag.get(w.k) ?? 0;
    x += farVarde(w, P, w.n, har, nyt ? (fyllt.get(nyt.id) ?? 0) - har * nyt.per : 0);
    slag.set(w.k, har + w.n); if (nyt) fyllt.set(nyt.id, (fyllt.get(nyt.id) ?? 0) + w.n * nyt.per);
  }
  return x;
}
// varorna i en mening (ordlagret, steg 6.7.1): "ett träspjut", "tre rötter och en flintkniv"
// Lika saker räknas ihop på sakens id i den första förekomstens ordning, så att tio bälten blir "tio bälten av rep" (steg 16.1.18);
// hus och djur står för sig som förut
export function varorText(v: Vara[]) {
  const poster: { k: string; n: number }[] = [], hos = new Map<string, { k: string; n: number }>();
  for (const x of v) {
    const n = x.t ? 1 : x.n;
    if (x.hus !== undefined || x.djur !== undefined) { poster.push({ k: x.k, n }); continue; }
    const p = hos.get(x.k);
    if (p) p.n += n; else { const q = { k: x.k, n }; hos.set(x.k, q); poster.push(q); }
  }
  return och(poster.map(p => antal(p.n, p.k)));
}

// w går från fran till till. Mellan två bybor byter bara ägaren i förrådet (ownMove) eller redskapet (tinget); handlaren
// och byn har egna sätt att lämna och ta emot (lamna, ta)
// ett hus byts bara mellan dem som bor i byn eller till byn: en handlare eller annan utifrån (negativt id) kan aldrig köpa ett hus
export const kanTaHus = (p: Part) => p.id >= 0;
export function flytta(s: State, w: Vara, fran: Part, till: Part) {
  if (w.hus !== undefined) { // huset står kvar; byggplan.ts sätter den nya ägaren när bytet är klart
    if (!kanTaHus(till)) throw new Error('en handlare kan inte köpa ett hus');
    return;
  }
  if (w.djur !== undefined) { djurFlytt(s, w.djur, till.id); return; } // djuret byter ägare där det står (steg 15.1.164)
  if (!fran.lamna && !till.ta) {
    if (w.t) { w.t.agare = till.id; if (w.t.hos === fran.id) w.t.hos = undefined; }
    else ownMove(s, w.k, w.n, fran.id, till.id);
    return;
  }
  const ut = fran.lamna ? fran.lamna(w) : lamnaPerson(s, fran, w);
  if (till.ta) till.ta(ut, fran);
  else taPerson(s, till, ut);
}
// en bybo lämnar w till någon utanför förrådet (handlaren): saken tas ur förrådet, redskapet ur tingen
let lamnaPerson = (_s: State, _p: Part, w: Vara): Vara => w;
let taPerson = (_s: State, _p: Part, _w: Vara) => {};
// boskap.ts sätter hur ett djur byter ägare (till = personens id eller BYN)
let djurFlytt = (_s: State, _id: number, _till: number) => {};
export function satDjurFlytt(f: typeof djurFlytt) { djurFlytt = f; }
// handel.ts sätter hur en bybo lämnar och tar emot saker från handlaren (så att byte.ts inte behöver lagret och tingen)
export function satPersonFlytt(l: typeof lamnaPerson, t: typeof taPerson) { lamnaPerson = l; taPerson = t; }

// ---------- hur bytet syns ----------
// en överlämning: saken k går från a till b (personernas id eller handlarens), med start t. Bara för bilden
export interface Overl { k: string; a: number; b: number; t: number }
// en filt med det som byts: platsen, när den plockas ihop och sakerna (vems de var, fran). Var part i ett byte lägger ut sin
// egen filt mitt emot den andras (steg 4.5.4.13): vem = vems filten är, par = samma tal på de två filtarna i ett byte,
// byn = det som ligger där är byns (den som handlar för byn)
export interface Filt { x: number; y: number; slut: number; varor: { k: string; n: number; fran: number }[]; handlare?: number; vem?: number; par?: number; byn?: true; byt?: number } // byt = när bytet på filten godkändes (steg 4.5.4.17) // handlare: handlarens id, när det är handlarens filt (ligger tills hen går)
const filtarOf = (s: State) => (s.filtar ??= []);
// filten läggs aldrig på en lagerplats, en station, i en dörröppning eller på en byggruta (steg 9.2.44): rutan (x, y) är fri för en filt
// en filt ligger på land: aldrig i vattnet eller i en vägg (sakerna på den hamnade annars i sjön, där ingen når dem)
export const filtFri = (s: State, x: number, y: number) => { const X = Math.floor(x), Y = Math.floor(y); return inMap(X, Y) && !blocked(s, X, Y) && zoneAt(s, X, Y) < 0 && !stationAt(s, X, Y) && !bitAt(s, X, Y); };
// den närmaste platsen kring (x, y) där två filtar mitt emot varandra (dy isär) båda ligger fritt
export function filtNara(s: State, x: number, y: number, dy: number) {
  for (let r = 0; r <= 6; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
    const nx = x + i, ny = y + j;
    if (nx < 1 || ny < 1 || nx >= W - 1 || ny >= H - 1) continue;
    if (filtFri(s, nx, ny - dy / 2) && filtFri(s, nx, ny + dy / 2)) return { x: nx, y: ny };
  }
  return { x, y };
}
// så långt isär (i rutor) ligger två filtar mitt emot varandra (BYTE.filtMot)
export const FILT_MOT = BYTE.filtMot;
// var den som äger filten f står: bakom sin filt, på den sida som är längst från filten mitt emot (steg 4.5.7.1). Bilden frågar
// samma sak för två bybor som byter (ui/manniskor.ts)
export function bakomFilt(s: State, f: Filt) {
  const mot = filtMot(s, f), sida = mot && mot.y < f.y ? 1 : -1;
  return { x: f.x, y: f.y + sida * BYTE.bakom };
}
export const nyttPar = (s: State) => (s.filtNr = (s.filtNr ?? 0) + 1);
// filten mitt emot f, om det finns en
export const filtMot = (s: State, f: Filt) => f.par === undefined ? undefined : s.filtar?.find(g => g !== f && g.par === f.par);
// vad som nyss bytts bort: slaget k gick från a till b vid t. Den som fick det behöver det mer en stund (BYTE.nyssFatt)
export interface Bytt { k: string; a: number; b: number; t: number }
export const nyssBytt = (s: State, k: string, a: number, b: number) => !!s.bytt?.some(x => x.k === k && x.a === a && x.b === b && s.now - x.t < BYTE.tillbakaTim * HOUR);
// ta bort det som inte syns längre (en gång i timmen, steg.ts)
export function stadaByten(s: State) {
  if (s.overl?.length) { s.overl = s.overl.filter(o => s.now - o.t < BYTE.overlSek * SEC * 4); if (!s.overl.length) delete s.overl; }
  if (s.bytt?.length) { s.bytt = s.bytt.filter(x => s.now - x.t < BYTE.tillbakaTim * HOUR); if (!s.bytt.length) delete s.bytt; }
  if (s.filtar?.length) { s.filtar = s.filtar.filter(f => f.handlare || f.slut > s.now); if (!s.filtar.length) delete s.filtar; }
}
function overlamna(s: State, varor: Vara[], a: Part, b: Part) {
  const o = (s.overl ??= []);
  for (const w of varor) o.push({ k: w.k, a: a.id, b: b.id, t: s.now });
  if (o.length > 40) o.splice(0, o.length - 40);
}

// vad bytet är värt: båda sidornas varor, med kvaliteten (B.41). Det avgör om det står i krönikan och hur viktigt det är där
export const byteVarde = (varor: Vara[]) => varor.reduce((x, w) => x + w.n * vardeOf(w), 0);
// görs bytet på filtar? Ett redskap, flera slag av saker eller mycket värt
export function stortByte(varor: Vara[]) {
  if (varor.some(w => w.t || w.hus !== undefined || isTool(w.k))) return true;
  if (new Set(varor.map(w => w.k)).size >= BYTE.stortSlag) return true;
  return byteVarde(varor) >= BYTE.stort;
}

// det andra system gör när ett byte är klart (handlarens minne av bytena, handel.ts)
// när någon lurat i ett byte (behov.ts): lurare lurade lurad (grannklanerna, klaner.ts)
export const vidLura: ((s: State, lurare: Part, lurad: Part, markt: boolean) => void)[] = []; // markt = den lurade bybon märkte det
export const vidByte: ((s: State, m: Part, g: Part, fatt: Vara[], betal: Vara[], minne: ByteMinne) => void)[] = [];
// priset i silver styck för slaget k som fran ger till till (handlarens priser, handel.ts); annars grundvärdet. Hela silver, minst ett
export const BYTESPRIS: ((s: State, fran: Part, till: Part, k: string) => number | undefined)[] = [];
function prisAv(s: State, fran: Part, till: Part, k: string) {
  for (const f of BYTESPRIS) { const p = f(s, fran, till, k); if (p !== undefined) return Math.max(1, Math.round(p)); }
  return Math.max(1, Math.round(grundvarde(k)));
}
const byteVaror = (s: State, varor: Vara[], fran: Part, till: Part): ByteVara[] => varor.map(w => ({ k: w.k, n: w.t ? 1 : Math.round(w.n), p: w.varde !== undefined ? Math.max(1, Math.round(w.varde)) : prisAv(s, fran, till, w.k) }));
// bytet i loggen och i bybornas minne (steg 5.5.6): minns en bybo det (p.byten) har raden bara numret (bnr), annars hela
// bytet. Minnet rymmer BYTE.minnas byten; en affär som inte blev av tar bort den äldsta som inte heller blev av, aldrig ett
// riktigt byte
export function loggaByte(s: State, rad: LogEntry, minne: ByteMinne, folk: (Person | undefined)[]) {
  const vem = folk.filter((p): p is Person => !!p);
  for (const p of vem) {
    const b = (p.byten ??= []); b.push(minne);
    if (b.length > BYTE.minnas) { const [ut] = b.splice(minne.avbruten ? b.findIndex(x => x.avbruten) : 0, 1); if (ut) bytetGlomt(s, ut); }
  }
  if ((rad.sam?.d.length ?? 1) > 1) return; // raden samlar flera byten (steg 6.7.5) och pekar inte på något av dem
  if (vem.some(p => p.byten!.includes(minne))) rad.bnr = minne.nr; else rad.byte = minne;
}
// bytet b glöms av den som minns det: minns ingen i folket det längre, får raden i loggen som pekar på numret hela bytet
function bytetGlomt(s: State, b: ByteMinne) {
  if (s.people.some(q => q.byten?.some(x => x.nr === b.nr))) return; // efter en inläsning är minnena olika föremål med samma nummer
  for (const l of s.log) if (l.bnr === b.nr) { l.byte = b; delete l.bnr; }
}
// den döda p glömmer sina byten (steg 12.1.24, Sparningen)
export function glomByten(s: State, p: Person) {
  const b = p.byten;
  if (!b) return;
  p.byten = undefined;
  for (const x of b) bytetGlomt(s, x);
}
// bytet en rad i loggen handlar om: hela bytet på raden eller det någon minns med numret (filt.ts, gränssnittet)
export function radByte(s: State, l: LogEntry): ByteMinne | undefined {
  if (l.byte) return l.byte;
  if (l.bnr === undefined) return undefined;
  for (const p of s.people) { const b = p.byten?.find(x => x.nr === l.bnr); if (b) return b; }
  return undefined;
}
// bytet är klart: m fick fatt av g och gav betal. Samma för alla byten. desperat = m höll på att dö av bristen
export function byteKlart(s: State, m: Part, g: Part, fatt: Vara[], betal: Vara[], desperat = false) {
  const alla = [...fatt, ...betal], stort = stortByte(alla), bytt = (s.bytt ??= []);
  for (const w of fatt) bytt.push({ k: w.k, a: g.id, b: m.id, t: s.now });
  for (const w of betal) bytt.push({ k: w.k, a: m.id, b: g.id, t: s.now });
  // ett stort byte: var och en lägger det hen ger på sin egen filt, mitt emot den andras. Med handlaren ligger filtarna
  // redan ute (handel.ts)
  const minne: ByteMinne = { nr: (s.byteNr = (s.byteNr ?? 0) + 1), t: s.now, a: m.id, an: m.namn, b: g.id, bn: g.namn, ag: byteVaror(s, betal, m, g), bg: byteVaror(s, fatt, g, m) };
  const hf = s.filtar?.find(f => f.handlare !== undefined && (f.handlare === m.id || f.handlare === g.id));
  if (hf) { // sakerna går mellan handlarens filt och den som ligger mitt emot (eller den som handlar)
    const mot = filtMot(s, hf), ena = mot ?? (hf.handlare === m.id ? g : m), xy = (f: { x: number; y: number }) => ({ x: f.x, y: f.y });
    [minne.fa, minne.fb] = hf.handlare === m.id ? [xy(hf), xy(ena)] : [xy(ena), xy(hf)];
  } else if (stort) {
    // sakerna ligger på filtarna medan handslaget syns, går sedan över till den andra filten, och filtarna plockas ihop strax efter
    const { x, y } = filtNara(s, (m.x + g.x) / 2, (m.y + g.y) / 2, FILT_MOT), par = nyttPar(s), slut = s.now + (BYTE.handslagSek + BYTE.flyttSek) * SEC + BYTE.packaMin * MIN;
    filtarOf(s).push({ x, y: y - FILT_MOT / 2, slut, varor: fatt.map(w => ({ k: w.k, n: w.t ? 1 : w.n, fran: g.id })), vem: g.id, par, byt: s.now },
      { x, y: y + FILT_MOT / 2, slut, varor: betal.map(w => ({ k: w.k, n: w.t ? 1 : w.n, fran: m.id })), vem: m.id, par, byt: s.now });
    minne.fa = { x, y: y + FILT_MOT / 2 }; minne.fb = { x, y: y - FILT_MOT / 2 };
  } else { overlamna(s, fatt, g, m); overlamna(s, betal, m, g); }
  // raden ur mallen l_byte (steg 6.7.7); vardagens byten samlas (steg 6.7.5)
  const vardag = !hf && !stort && !desperat, slag = (v: Vara[]) => och([...new Set(v.map(w => SAKER[w.k]?.namn.toLowerCase() ?? w.k))]);
  const rad = loggBer(s, 'l_byte', Math.abs(m.id) * 997 + Math.abs(g.id), { namn: m.namn, med: g.namn, fatt: varorText(fatt), betal: varorText(betal), desperat, stort, handlare: hf?.handlare === g.id ? 'med' : hf?.handlare === m.id ? 'namn' : undefined }, 'rel', [m.id, g.id].filter(i => i > 0), vardag ? { slag: 'byte', k: 0, n: '', d: [fatt, betal].filter(v => v.length).map(slag).join(' mot ') } : undefined);
  const text = rad.text;
  loggaByte(s, rad, minne, [m.p, g.p]);
  const varde = byteVarde(alla);
  if (varde >= BYTE.stort) { // viktigt efter vad som byttes (B.41): en rad i krönikan, och en notis när det är handlaren
    if (hf) notis(s, 'byte', text, [m.id, g.id].filter(i => i > 0));
    // den som handlar för byn (steg 15.1.48): {afor} är namnet med "för byn" första gången, {a} och {b} namnet utan
    const bara = (x: Part) => x.id === BYN && x.p ? x.p.name : x.namn;
    kronikaBer(s, 'k_handel', Math.floor(s.now / HOUR), { afor: m.namn, a: bara(m), b: bara(g), bfor: g.namn, fick: varorText(fatt), gav: varorText(betal), handlareB: hf?.handlare === g.id, stort }, Math.round((1 + varde * BYTE.viktVarde) * 10) / 10);
  }
  for (const f of vidByte) f(s, m, g, fatt, betal, minne);
  return stort;
}
// en gåva: g ger varor till m, utan förhandling. Samma överlämning och samma rad; krönikan tar den om den betyder något:
// ett redskap till ett barn, eller till den som höll på att dö (fara)
export function gavaKlar(s: State, g: Part, m: Part, varor: Vara[], fara: boolean) {
  overlamna(s, varor, g, m);
  if (g.p && m.p) fargKrok.gava(s, g.p, m.p, varor.flatMap(w => w.t ? [w.t] : [])); // en färgad gåva (steg 13.3.5)
  const barn = !!m.p && ageOf(m.p, s.now) < ALDER.vuxen && varor.some(w => w.t || isTool(w.k));
  // raden ur mallen l_gava (steg 6.7.7); vardagens gåvor fyller inte loggen
  const f = { namn: g.namn, om: m.namn, varor: varorText(varor), fara, barn: !!m.p && ageOf(m.p, s.now) < ALDER.vuxen, honom2: m.p?.sex === 'k' ? 'henne' : 'honom',
    foralder: !!m.p && !!g.p && (m.p.mother === g.p.id || m.p.father === g.p.id), bast: !!m.p && m.p.bast === g.p?.id, inteVan: !!g.p && !!m.p && getRel(s, g.p, m.p).op <= REL.vanOrd && !isKin(g.p, m.p) }; // steg 15.1.117
  if (fara || varor.some(w => w.t || isTool(w.k))) { const rad = loggBer(s, 'l_gava', Math.abs(g.id) * 997 + Math.abs(m.id), f, 'rel', [g.id, m.id].filter(i => i > 0)); if (fara || barn) kronika(s, rad.text, 'gava'); }
}
