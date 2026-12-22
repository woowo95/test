import { honom } from './ord';
import { doljISno } from './utrustning';
import { farorNu } from './kult';
import { heligtAvstar } from './kultlatt';
import { djurDodat } from './seder';
import { stridBild } from './kartstrid';
import { grundvarde } from './varde';
import { utanforByn } from './omrade';
import { balans } from './balans';
import { blodas } from './blod';
import { blocked, freeNear } from './byggnad';
import { FAGEL, FAGEL_UT, FLOCKARTER, KANINER, KANIN_UT, arFagel, dodaDjur, faglarFlygerBort, faglarOf, djurOf, dragOf, flockArtAv, flockOf, flockUt, gruppFlyr, halsaOf, satDjurHalsa } from './djur';
import { lamnaFallt, styckaFallt } from './styckning';
import { KartStrid, djurSpel, kartStridBorja } from './kartstrid';
import { EFTER, Efter, STRIDSLAG } from './efterstrid';
import { alive, byId, count, forstaGang, gjort, log, ova, stat } from './folk';
import { skada, syn } from './halsa';
import { groundOf, markslag, tileOf } from './mark';
import { DJUR, KANIN } from './redskap';
import { avst, clamp, rnd } from './slump';
import { KAST, SLAGSMAL, STRID, VAPEN, Vapen, Uppstallning, ammoHar, chansMot, djurKampe, kastat, efterKampen, nyStrid, skottLandar, slump, traffa } from './strid';
import { isLight } from './tid';
import { H, HOUR, Jaktforsok, Person, SEC, State, T, Task, W, inMap } from './typer';
import { getMap, hash } from './karta';
import { KAMPAR, type KampeSortId } from './kampar';
import { lookAround, plockad, trorOm } from './minne';
import { kroppFart } from './gang';
import { snoPaMarken, vaderNu } from './vader';
import { wearTool } from './agande';
import { tecken } from './religion';
import { kn, learnK, useK } from './kunskap';

// ---------- jakten som strid (steg 3.7.3) ----------
// Jägaren letar upp en kanin nära jaktplatsen och smyger sig fram. Kaninen ser hen på ett avstånd som beror på kaninens
// skygghet, ljuset, terrängen där den sitter, snön och om gruppen nyss skrämts; den smidiga och vana jägaren syns senare.
// Jägaren gissar var hen blir sedd (bättre med vana): tror hen att hen kommer ända fram smyger hen hela vägen och sticker
// (eller griper med händerna), annars stannar hen och kastar spjutet eller en sten därifrån. Den kanin som inte sett
// jägaren varken duckar eller hoppar undan; den som ser jägaren först flyr, och då hinner jägaren bara kasta efter den.
// Kaninen slår aldrig tillbaka, men den som griper en levande kanin kan bli biten. Hela försöket räknas när det börjar
// med stridens regler och en egen slumpföljd (fröet ur jägarens följd), så att det blir likadant i båda lägena. Gruppen
// skräms av varje försök och är svårare att smyga på en stund. Stenen träffar sämre och tappas oftast bort
//
// Ur den långa kodkartan (steg 16.1.47):
// Kaninjakten som strid (steg 3.7.3). UTFALL.jakt i steg.ts samlar tiden och gör ett försök (`jaktForsok`) var
// `JAKT.smygSek` sekund tills jägaren bär en kanin. Försöket tar den närmaste kaninen nära jaktplatsen (finns ingen går
// jägaren i vanlig fart till den närmaste gruppen inom `JAKT.letaR` rutor, och ser hen ingen letar hen: `letaPlats`
// väljer en ruta `JAKT.letaMin`–`letaMax` bort, högst `letaHem` från byn, där viltkartan är hög, med lite slump ur
// följden `arbete`, steg 3.10.3; `tk.leta` säger vilket, och `workStep` i steg.ts låter den som gått vidare fortsätta
// fast platsen är tom) och räknas på en gång med stridens regler (strid.ts: `nyStrid`, `chansMot`, `traffa`) och en egen
// slumpföljd ur jägarens följd `arbete`, så att det blir likadant i båda lägena. En svag träff skadar kaninen
// (`satDjurHalsa`), som springer. Räknas i statistiken (`jaktForsok`, `jaktSmyg`, `jaktKast`, `jaktSedd`, `jaktFangst`,
// `jaktSkadad`, `jaktBett`, `jaktLetar`, `jaktSoker`). Försöket planeras när det börjar och sparas i `tk.jf`
// (`Jaktforsok`: kaninen, var jägaren stannar, om kaninen ser hen, vad som kastas och hur det går); det som händer i
// världen (fångsten, slitaget, det kastade spjutet, den skadade kaninen) görs när tiden är slut (`jaktKlar`), så att
// bilden kan visa försöket medan det pågår (ui/jakt.ts, Björn efter v159). Balanstalen i blocket `JAKT`. Scenarierna
// `kaninjakt` och `arbete`
export const JAKT = balans('jakt', {
  smygSek: 120, // ett försök: så många sekunder att leta upp en kanin och smyga sig fram
  letaR: 30, // finns ingen kanin nära jaktplatsen går jägaren till den närmaste gruppen inom så här många rutor ...
  letaMin: 8, letaMax: 16, // ... och ser hen ingen letar hen vidare: till en ruta så här långt bort där viltkartan är hög (steg 3.10.3) ...
  letaSlump: 0.5, // ... med så här mycket slump i valet, så att jägarna inte går till samma ruta
  upptack: 3, // så långt (rutor) en kanin med medelskygghet ser den som smyger på öppen mark i dagsljus ...
  skygg: 0.6, // ... gånger 1 − skygg/2 + skygg × kaninens skygghet (0–1) ...
  natt: 0.6, hog: 0.7, ung: 0.6, skog: 0.5, bar: 1.15, // ... i mörkret och i terrängen där kaninen sitter ...
  sno: 0.3, // ... och så mycket längre på snö (1 + sno × snön) ...
  skramd: 1.3, skramdTim: 2, // ... och i en grupp som skrämts de senaste timmarna
  smid: 0.04, // den som smyger syns så här mycket senare per poäng smidighet över 10 ...
  vana: 0.03, // ... och per poäng jaktfärdighet
  gissa: 0.5, // jägaren gissar avståndet där hen blir sedd med ett fel på upp till så här stor del (ingen gissning vid jakt 20) ...
  oviss: 0.3, // ... och vet att gissningen kan slå fel med minst så här stor del; avståndet hen stannar på väljs efter
  // träffchansen där mot risken att bli sedd innan dess (steg 15.2.11, valjAvstand): det längre vapnet har råd med marginal
  valSteg: 0.1, // jägaren väger avstånden med så här många rutor emellan
  smyg: 1.2, // chansen att träffa en kanin som inte sett en, gånger detta
  flyr: 0.4, // ett kast efter en kanin som just såg en och sprang, gånger detta
  sten: 0.6, // stenen träffar sämre än spjutet ...
  stenBorta: 0.6, stenSek: 120, // ... och tappas oftast bort, och då tar det så här länge att hitta en ny
  hamtaSek: 40, // att hämta det kastade spjutet
  dod: 0.2, // en kanin dör av träffar (och gamla sår) av den här graden sammanlagt; en svagare träff och den springer skadad
  bett: 0.15, bettGrad: 0.06, // den som griper en kanin med händerna blir biten med den här chansen och graden
  bytesNara: 4, // bytets värde i valet delas med 1 + avståndet (rutor) delat med detta (steg 10.2.37)
  fly: 6, // så långt (rutor) flyr gruppen bort från jägaren när den skräms (steg 4.5.4.1), och då får jägaren smyga sig nära igen
  fara: 3, // bytets värde minskar med så här mycket gånger faran: chansen att det vänder sig mot jägaren gånger (djurets styrka / jägarens)² (steg 15.1.223)
});
// motvinden (steg 6.6.7): djuren känner lukten av jägaren när vinden blåser från hen mot dem och ser hen då på längre håll,
// i motvind på kortare; ju hårdare det blåser, desto större skillnad. Den som kan det (kunskapen motvind) går runt och
// närmar sig i motvind, och det tar lite längre tid; den som inte kan det går rakt fram. Kunskapen lärs efter många jakter
// där djuret känt lukten och flytt, och av en annan jägare (minne.ts)
export const MOTVIND = balans('motvind', {
  lukt: 0.4, // med vinden rakt från jägaren mot djuret ser djuret hen så här mycket längre bort (gånger blåsten), i motvind kortare
  bas: 0.25, // ... och blåsten räknas som minst så här mycket (en svag bris bär också lukten)
  runtSek: 40, // att gå runt till motvindssidan tar så här många sekunder extra (när vinden kommer rakt bakifrån)
  lar: 0.03, // så mycket lär sig jägaren varje gång ett djur kände lukten och flydde
  kand: 0.6, // en kunskap över detta räknas som lärd (loggas)
});
// hur vinden står: 1 när den blåser rakt från jägaren mot djuret, −1 i motvind
export function vindMot(rikt: number, fx: number, fy: number, tx: number, ty: number) {
  const d = Math.hypot(tx - fx, ty - fy);
  return d < 1e-6 ? 0 : (Math.cos(rikt) * (tx - fx) + Math.sin(rikt) * (ty - fy)) / d;
}
// ---------- försöket som det syns (steg 4.5.4.1) ----------
// Försöket är lika långt som förut (smygSek och det kastade som hämtas), men det mesta av tiden letar jägaren efter
// hararna. Sedan smyger hen jämnt fram i JAKTSYN.smyg sekunder, siktar 3–5 sekunder (kort efter en hare som redan flyr),
// kastar (eller sticker eller griper), hämtar det kastade och går tillbaka. Tiderna räknas här, så att flocken flyr i
// simuleringen när den flyr i bilden (gränssnittet visar det, ui/jakt.ts). Talen är bara hur det ser ut
export const JAKTSYN = { smyg: 60, smygRutor: 5, sikta: 3, siktaSpann: 2, siktaSett: 1, kastFart: 8, ga: 1.6, flyS: 1.6, plocka: 3 };
type P = { x: number; y: number };
const mot = (a: P, b: P, k: number) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
// hur försöket går, i sekunder från början: tS jägaren börjar smyga från Q, tA hen är framme vid P, tK hen kastar,
// tI det slår till, tF haren flyr (och flocken med den, tFlock), tG jägaren har hämtat det som kastades i G, E slutet
export function jaktForlopp(f: Jaktforsok) {
  const fl = flockArtAv(f.id), FLY = fl ? fl.tal.flyJakt : arFagel(f.id) ? FAGEL.bort : JAKT.fly; // rådjuret flyr längre (steg 6.6.2), fågeln flyger bort (steg 6.6.3)
  const E = JAKT.smygSek + f.extra, R = { x: f.x, y: f.y }, S = { x: f.sx, y: f.sy }, d0 = avst(R, S);
  const P = d0 > f.stopp ? mot(R, S, f.stopp / d0) : S; // där jägaren stannar, på vägen mellan hen och haren
  const dPS = avst(P, S), Q = dPS > JAKTSYN.smygRutor ? mot(P, S, JAKTSYN.smygRutor / dPS) : S; // där hen börjar smyga
  const kast = f.kast > 0, sikta = kast ? (f.sett ? JAKTSYN.siktaSett : JAKTSYN.sikta + JAKTSYN.siktaSpann * hash(f.t % 100003, f.id, 41)) : 0.5;
  const flyg = kast ? Math.max(0.6, f.kast / JAKTSYN.kastFart) : 0.5;
  const dP = avst(R, P), ut = dP > 0.01 ? { x: (R.x - P.x) / dP, y: (R.y - P.y) / dP } : d0 > 0.01 ? { x: (R.x - S.x) / d0, y: (R.y - S.y) / d0 } : { x: 1, y: 0 }; // bort från jägaren
  const tid = { tS: 0, tA: 0, tK: 0, tI: 0 };
  const kanin = (u: number) => u < tF ? R : mot(R, { x: R.x + ut.x * FLY, y: R.y + ut.y * FLY }, Math.min(1, (u - tF) / JAKTSYN.flyS));
  // det jägaren hämtar: det som kastades (en bit bortom haren om det missade) eller den fångade haren
  const Gav = (traffad: P) => kast ? (f.ut === 'miss' || f.ut === 'flydde' ? { x: traffad.x + ut.x, y: traffad.y + ut.y } : traffad) : f.ut === 'fangad' ? traffad : undefined;
  // bakifrån: hämtningen och vägen tillbaka slutar när försöket slutar
  const ungefar = Gav(R), efter = (ungefar ? avst(P, ungefar) + avst(ungefar, S) : dPS) / JAKTSYN.ga + (ungefar ? JAKTSYN.plocka : 0) + 1;
  tid.tI = Math.max(JAKTSYN.smyg + sikta + flyg + avst(S, Q) / JAKTSYN.ga, E - efter);
  tid.tK = tid.tI - flyg; tid.tA = tid.tK - sikta; tid.tS = tid.tA - JAKTSYN.smyg;
  const tF = f.sett ? tid.tA : f.ut === 'fangad' ? Infinity : tid.tI; // när haren flyr
  const tFlock = Math.min(tF, tid.tI); // flocken flyr med haren, eller när den fångade griper eller sticks
  const traffad = kanin(tid.tI), G = Gav(traffad);
  const tG = G ? tid.tI + avst(P, G) / JAKTSYN.ga + JAKTSYN.plocka : tid.tI;
  return { ...tid, tF, tFlock, tG, E, R, S, P, Q, G, ut, kast, kanin, fly: FLY };
}
// gruppen skräms (s.djurSkramd: gruppens id och när)
const skramd = (s: State, g: number) => !!s.djurSkramd?.some(x => x.g === g && s.now - x.t < JAKT.skramdTim * HOUR);
function skram(s: State, g: number) {
  s.djurSkramd = [...(s.djurSkramd ?? []).filter(x => x.g !== g && s.now - x.t < JAKT.skramdTim * HOUR), { g, t: s.now }];
}
const TERR = { hog: JAKT.hog, ung: JAKT.ung, buske: JAKT.ung, skog: JAKT.skog, kort: 1, bar: JAKT.bar };

// var jägaren letar när hen inte ser några kaniner (steg 3.10.3): den ruta letaMin–letaMax rutor bort som ger mest per tid, efter
// det hen tror finns där (det hen sett och minns om viltet, och annars det marken lovar: trorOm i minne.ts) delat med vägen dit,
// vägen hem till byn och tiden för ett försök, med lite slump, inte i vattnet eller i husen. Så letar hen så långt det lönar sig:
// långt bort när det hen minns nära byn är tomt, och nära när det finns harar där (steg 15.1.221).
// Ser hen inget att hoppas på i ringen letar hen i en dubbelt så vid ring, och så vidare över kartan. I den första ringen prövas
// varannan ruta, i de vidare glesare (ringarna räknas en gång). Ingen ruta: hen står kvar och spanar
const LETA_RINGAR: { dx: number; dy: number; d: number }[][] = [];
const letaRing = (k: number) => LETA_RINGAR[k] ??= (() => {
  const r0 = k ? JAKT.letaMax * 2 ** (k - 1) : JAKT.letaMin, r1 = JAKT.letaMax * 2 ** k, st = 2 * 2 ** k, ut: { dx: number; dy: number; d: number }[] = [];
  for (let dy = -r1; dy <= r1; dy += st) for (let dx = -r1; dx <= r1; dx += st) { const d = Math.hypot(dx, dy); if (d >= r0 && d <= r1) ut.push({ dx, dy, d }); }
  return ut;
})();
function letaPlats(s: State, p: Person) {
  const tror = trorOm(s, p, 'jakt'), tiles = getMap(s.seed).tiles, salt = Math.floor(rnd(s, 'arbete', p) * 1e9), fart = Math.max(1e-6, kroppFart(p, s.now));
  const x0 = Math.floor(p.x), y0 = Math.floor(p.y);
  let b: { x: number; y: number } | undefined, bv = 0;
  for (let k = 0; !b && JAKT.letaMax * 2 ** (k - 1) < Math.max(W, H); k++) for (const { dx, dy, d } of letaRing(k)) {
    const x = x0 + dx, y = y0 + dy;
    if (!inMap(x, y) || tiles[y * W + x] === T.Vatten) continue;
    const v = tror(x, y);
    if (!(v > 0)) continue;
    const sc = v * (1 - JAKT.letaSlump * hash(salt, x, y)) / ((d + utanforByn(s, x, y)) / fart + JAKT.smygSek);
    if (sc > bv && !blocked(s, x + 0.5, y + 0.5)) { bv = sc; b = { x: x + 0.5, y: y + 0.5 }; }
  }
  return b;
}
// ett försök: p jagar nära jaktplatsen med redskapet i handen (ett spjut) eller stenar. Försöket planeras när det börjar
// (t, tiden då det började) och sparas i tk.jf, så att gränssnittet kan visa hur jägaren smyger, siktar och kastar och om
// kaninen ser hen (Björn efter v159). Det som händer i världen händer när det är slut (jaktKlar). Svarar 0, −2 om jägaren
// gick mot en kanin längre bort, eller −1 om ingen kanin finns inom räckhåll
// avståndet jägaren stannar på (steg 15.2.11): hen tror att kaninen ser hen kring tror, med en osäkerhet som minskar med vanan
// (JAKT.gissa, aldrig under JAKT.oviss) och mjuka kanter: ju längre utanför gissningen, desto säkrare. För varje avstånd vägs
// chansen att inte ha blivit sedd där gånger träffchansen därifrån (kast), mot chansen att bli sedd först och bara hinna kasta
// efter den som flyr. Träffen faller med avståndet mot vapnets räckvidd, så det längre vapnet har råd med marginal och den med
// spjutet smyger närmare. Att smyga ända fram (handens räckvidd nara) ger narChans när hen inte blir sedd. Svarar avståndet;
// nara eller kortare betyder ända fram
export function valjAvstand(tror: number, jakt: number, nara: number, rack: number, kast: (d: number, osedd: boolean) => number, narChans: number) {
  const e = Math.max(JAKT.oviss, JAKT.gissa * (1 - clamp(jakt / 20, 0, 1))), w = Math.max(0.05, e * tror / 2);
  const osedd = (d: number) => 1 / (1 + Math.exp(-(d - tror) / w)); // chansen att kaninen inte sett en på avståndet d
  const varde = (d: number) => { const p = osedd(d); return p * kast(d, true) + (1 - p) * kast(Math.max(d, tror) + w, false); };
  let bast = nara * 0.5, bv = osedd(nara) * narChans;
  const till = Math.min(rack, tror + 4 * w);
  for (let d = nara + JAKT.valSteg; d <= till + 1e-9; d += JAKT.valSteg) { const v = varde(d); if (v > bv + 1e-12) { bv = v; bast = d; } }
  return bast;
}
export function jaktForsok(s: State, p: Person, tk: Task, t = s.now): number {
  let m: ReturnType<typeof djurOf>[number] | undefined;
  const md = KANINER.narvR + KANINER.hopp * KANINER.hoppMax;
  // bara de grupper som kan ha en kanin inom räckhåll räknas fram (kodgenomgången 3.10.25: de andra räknades vid varje arbetsbit)
  const dj = djurOf(s, s.now, undefined, (gx, gy) => Math.hypot(gx - tk.tx, gy - tk.ty) < md + KANIN_UT || Math.hypot(gx - p.x, gy - p.y) < JAKT.letaR + KANIN_UT);
  // jägaren väljer bytet med högst värde (steg 10.2.37): det fällda djurets grundvärde, mindre ju längre bort det är. Rådjuren
  // (steg 6.6.2) fälls bara med spjutet och syns på längre håll; fåglarna (steg 6.6.3) och kaninerna inom räckhåll
  const spjut = !!tk.tool && tk.tool in VAPEN && !!(VAPEN as Record<string, { kast?: unknown }>)[tk.tool].kast && ammoHar(p, tk.tool); // också bågen och slungan med pilar och stenar (steg 15.1.133)
  let bv = 0;
  const svalt = farorNu(s).svalt;
  const prova = (d: NonNullable<typeof m>, r: number) => {
    const dd = Math.hypot(d.x - tk.tx, d.y - tk.ty);
    if (dd >= r || heligtAvstar(s, p, d.art, svalt)) return; // det heliga djuret jagas inte, utom i svält (steg 10.3.15)
    // det fällda djurets värde, ur artens rad i DJUR: en hare är DJUR.kanin.mat fällt vilt (steg 15.1.131)
    // faran (steg 15.1.223): ett djur som kan vända sig mot jägaren (anfall i FLOCKARTER) är mindre värt att jaga ju starkare det är
    // mot jägaren, i kvadrat, så att den svage (barnet, den gamle) sällan går mot vildsvinet. Ingen åldersgräns: det är kroppen
    const fl = FLOCKARTER[d.art], fara = fl?.tal.anfall ? fl.tal.anfall * (KAMPAR[d.art as KampeSortId].kropp!.styrka / Math.max(1, stat(p, 'styrka', s.now))) ** 2 : 0;
    const rad = (DJUR as Record<string, { sak: string }>)[d.art], v = grundvarde(rad?.sak ?? 'vilt') * (d.art === 'kanin' ? DJUR.kanin.mat : 1) / (1 + dd / JAKT.bytesNara) * Math.max(0, 1 - JAKT.fara * fara);
    if (v > bv) { bv = v; m = d; }
  };
  for (const d of dj) prova(d, md);
  if (spjut) {
    for (const f of Object.values(FLOCKARTER)) { // rådjuren och vildsvinen (steg 10.10.4)
      const U = flockUt(f), rd = flockOf(s, f, s.now, undefined, (gx, gy) => Math.hypot(gx - tk.tx, gy - tk.ty) < f.tal.jaktR + U || Math.hypot(gx - p.x, gy - p.y) < JAKT.letaR + U);
      for (const d of rd) prova(d, f.tal.jaktR);
      dj.push(...rd);
    }
  }
  for (const d of faglarOf(s, s.now, undefined, (gx, gy) => Math.hypot(gx - tk.tx, gy - tk.ty) < md + FAGEL_UT)) prova(d, md);
  if (!m) { // ingen kanin nära: jägaren går i vanlig fart till den närmaste gruppen hen ser ...
    let n: ReturnType<typeof djurOf>[number] | undefined, nd: number = JAKT.letaR;
    for (const d of dj) { const dd = Math.hypot(d.x - p.x, d.y - p.y); if (dd < nd) { nd = dd; n = d; } }
    // ... och ser hen ingen har hen sett sig omkring där hen står utan något byte: hen minns området som tomt tills det vuxit
    // tillbaka, som samlaren (plockad, steg 9.2.56), och letar dit hen tror att kaninerna är (steg 3.10.3, 15.1.221)
    if (!n) { lookAround(s, p, p.x, p.y); plockad(s, p, 'jakt', p.x, p.y); }
    const sp = n ? freeNear(s, n.x, n.y) : letaPlats(s, p);
    if (!sp) return -1;
    tk.tx = sp.x; tk.ty = sp.y; tk.phase = 'go'; tk.leta = n ? 'grupp' : 'karta'; count(s, n ? 'jaktLetar' : 'jaktSoker');
    return -2;
  }
  tk.leta = undefined;
  count(s, 'jaktForsok'); gjort(s, p, 'jaktForsok');
  const drag = dragOf(m.art, m.id), h = halsaOf(s, m.id), now = s.now, jakt = p.skill.jakt ?? 0;
  const v: Vapen = spjut ? tk.tool as Vapen : 'sten', rad = FLOCKARTER[m.art], fag = m.art === 'fagel';
  const vader = vaderNu(s);
  const u: Uppstallning = {
    avsikt: 'doda', w: 20, h: 20, vind: vader.vind, dimma: vader.dimma,
    kampar: [
      { id: 1, namn: p.name, sida: 0, pid: p.id, vapen: v, klader: [], fart: 1, x: 1, y: 10, st: { styrka: stat(p, 'styrka', now), uthallighet: stat(p, 'uthallighet', now), mod: stat(p, 'mod', now), smidighet: stat(p, 'smidighet', now), skicklighet: 5 + (p.skill.narstrid ?? 0) / 2, sikte: (5 + (p.skill.traff ?? 0) / 2) * syn(p) } },
      { ...djurKampe(m.art, 2, 1, 10, 10), fart: drag.snabbhet },
    ],
  };
  u.kampar[1].st.styrka = drag.styrka;
  const st = nyStrid(u, Math.floor(rnd(s, 'arbete', p) * 2147483647)), r = () => slump(st);
  const a = st.kampar[0], b = st.kampar[1];
  b.blod = h.blod;
  // vinden (steg 6.6.7): den som kan smyga i motvind går runt till motvindssidan
  const mv = kn(p, 'motvind') >= MOTVIND.kand ? 1 : 0, rak = vindMot(vader.rikt, p.x, p.y, m.x, m.y), vm = mv ? -1 : rak;
  if (mv) useK(p, 'motvind', now);
  const blast = Math.min(1, MOTVIND.bas + vader.vind);
  // var kaninen ser jägaren, och var jägaren tror att det blir
  const sedd = (1 + MOTVIND.lukt * blast * vm) * JAKT.upptack * (1 - JAKT.skygg / 2 + JAKT.skygg * (1 - drag.mod)) * (isLight(now) ? 1 : JAKT.natt)
    * (rad ? rad.tal.upptack : fag ? FAGEL.upptack : 1) * TERR[markslag(groundOf(s), tileOf(m.x, m.y))] * (1 + JAKT.sno * snoPaMarken(s) * (1 - doljISno(s, p))) * (skramd(s, m.grupp) ? JAKT.skramd : 1)
    / Math.max(0.3, 1 + JAKT.smid * (a.st.smidighet - 10) + JAKT.vana * jakt);
  // den som inte vet om vinden tror att den inte spelar någon roll (steg 6.6.7)
  const tror = sedd * (1 - MOTVIND.lukt * blast * mv) / (1 + MOTVIND.lukt * blast * vm) * (1 + (r() * 2 - 1) * JAKT.gissa * (1 - clamp(jakt / 20, 0, 1)));
  const kv = (VAPEN[v] as { kast?: { rack: number; skada: number } }).kast!, nar = v === 'sten' ? VAPEN.hand : VAPEN[v]; // med stenar i handen griper man kaninen
  // träffchansen med ett kast på avståndet d (osedd: kaninen har inte sett en), som striden räknar den
  const kastChans = (d: number, osedd: boolean) => { const l = d / kv.rack; return d > kv.rack ? 0 : chansMot(a, b, a.st.sikte!) * (1 - STRID.langt * l) * (1 - STRID.vind * st.vind * l) * (1 - STRID.dimma * st.dimma * l) * (osedd ? JAKT.smyg : JAKT.flyr) * (v === 'sten' ? JAKT.sten : 1) * (fag ? FAGEL.traff : 1); }; // fågeln är svår att träffa (steg 6.6.3)
  const stopp0 = valjAvstand(tror, jakt, nar.rack, kv.rack, kastChans, chansMot(a, b, a.st.skicklighet) * JAKT.smyg * (fag ? FAGEL.traff : 1));
  let traff = false, kastD = -1, hand = false, sett: boolean, stopp: number;
  skram(s, m.grupp);
  if (stopp0 <= nar.rack) { // smyger ända fram
    sett = sedd >= nar.rack; stopp = sett ? sedd : nar.rack * 0.5;
    if (!sett) {
      count(s, 'jaktSmyg');
      if (r() < chansMot(a, b, a.st.skicklighet) * JAKT.smyg * (fag ? FAGEL.traff : 1)) {
        traff = true; hand = v === 'sten';
        if (!hand) traffa(st, a, b, VAPEN[v].skada, VAPEN[v].slag);
      }
    } else count(s, 'jaktSedd');
  } else { // kastar därifrån hen tror att hen inte syns, eller efter kaninen som såg hen först
    const osedd = stopp0 >= sedd;
    sett = !osedd;
    kastD = osedd ? stopp0 : sedd <= kv.rack ? sedd : -1;
    stopp = osedd ? kastD : sedd;
    if (!osedd) count(s, 'jaktSedd');
    if (kastD > 0) {
      count(s, 'jaktKast'); gjort(s, p, 'kast');
      const c = kastChans(kastD, osedd);
      if (r() < c) { traff = true; gjort(s, p, 'kastTraff'); traffa(st, a, b, kv.skada, VAPEN[v].slag, true); }
    }
  }
  const g = b.skador.reduce((x, w) => x + w.g, 0);
  const dog = traff && (hand || b.lage === 'dod' || g + h.sar >= (rad ? rad.tal.dod : fag ? FAGEL.dod : JAKT.dod));
  // vildsvinet (steg 10.10.4): det som märkt jägaren eller blivit skadat vänder sig ibland mot hen i stället för att fly
  const anfall = !!rad && rad.tal.anfall > 0 && !dog && (sett || traff) && r() < rad.tal.anfall;
  // det kastade: stenen tappas oftast bort och då letar hen upp en ny, annars hämtas det som kastades
  // pilen och slungans sten hämtas inte: de ligger där de landade och bärs in som allt annat (steg 15.1.133)
  const skott = !!(VAPEN[v] as { kast?: { ammo?: string } }).kast?.ammo;
  const extra = (kastD > 0 && !skott ? (v === 'sten' && r() < JAKT.stenBorta ? JAKT.stenSek : JAKT.hamtaSek) : 0) + Math.round(MOTVIND.runtSek * mv * (1 + rak) / 2);
  // djuret kände lukten och flydde: jägaren lär sig lite om vinden (steg 6.6.7)
  if (sett && vm > 0) {
    const fore = kn(p, 'motvind'), efter = learnK(p, 'motvind', MOTVIND.lar * blast * vm, now);
    if (fore < MOTVIND.kand && efter >= MOTVIND.kand) { log(s, `${p.name} har lärt sig att smyga på djuren i motvind.`, 'skill', [p.id]); count(s, 'motvindLard'); }
  }
  tk.jf = { t, id: m.id, x: m.x, y: m.y, sx: p.x, sy: p.y, v, stopp, kast: kastD, sett, ut: dog ? 'fangad' : traff && g > 0 ? 'skadad' : kastD > 0 || !sett ? 'miss' : 'flydde', ...(hand ? { hand: true as const } : {}), extra, g, blod: b.blod, ...(anfall ? { anfall: true as const } : {}) };
  // flocken flyr bort från jägaren när haren flyr (eller fångas), och då får jägaren smyga sig nära igen (steg 4.5.4.1)
  const o = jaktForlopp(tk.jf);
  // kastet eller sticket är en händelse som slagen i striderna (steg 10.1.19): bilden får den i det ögonblick den sker (bara för att visa)
  if (stridBild.pa && (kastD > 0 || !sett)) {
    const m1 = o.kanin(o.tI);
    stridBild.slag.push({ strid: 0, t: t + (kastD > 0 ? o.tK : o.tI - 0.5) * SEC, l: (kastD > 0 ? o.tI - o.tK : 0.5) * SEC, fran: p.id, fx: o.P.x, fy: o.P.y, mx: m1.x, my: m1.y, v, ...(kastD > 0 ? { kast: 1 as const } : {}), utfall: traff ? 'traff' : 'miss' });
  }
  // fåglarna flyger bort från kartan, alla inom FAGEL.bort rutor (steg 6.6.3)
  if (fag) faglarFlygerBort(s, m.x, m.y, t + o.tFlock * SEC); else gruppFlyr(s, m.grupp, t + o.tFlock * SEC, o.ut.x * o.fly, o.ut.y * o.fly);
  return 0;
}
// jägaren bär ett fällt rådjur eller en styckdel av det: då jagar hen inte mer på den turen
export const jaktFallt = (tk: Task) => !!tk.items?.fagel || Object.values(FLOCKARTER).some(f => !!tk.items?.[f.sak] || !!tk.items?.[f.del]); // ett fällt rådjur, vildsvin eller en fågel: hen går hem med det
export const jaktBar = (tk: Task) => !!tk.carry || jaktFallt(tk);
// när försöket är slut: spjutet som kastades hämtas (eller är borta), stacket sliter spjutet, och den fångade kaninen
// bärs hem. En kanin som någon annan hann fånga under tiden är borta
export function jaktKlar(s: State, p: Person, tk: Task) {
  const f = tk.jf!, r = () => rnd(s, 'arbete', p);
  tk.jf = undefined;
  if (f.kast > 0 && skottLandar(s, p, f.v, f.kast, f.x, f.y, r)) { // en pil eller sten landar där den tog, och bågen slits (steg 15.1.133)
    if (tk.tool && wearTool(s, p, tk.tool, r() * KAST.slit)) tk.tool = undefined;
  } else if (f.kast > 0 && f.v !== 'sten') {
    const ut = kastat(s, p, f.v, f.kast, f.x, f.y, r);
    if (ut) {
      tk.tool = undefined;
      if (ut === 'borta' && forstaGang(s, 'spjutBorta')) log(s, `${p.name} kastade ${VAPEN[f.v as Vapen].namn.toLowerCase()} efter en hare och hittade det aldrig igen.`, 'world', [p.id]);
    }
  } else if (f.ut !== 'miss' && f.ut !== 'flydde' && !f.hand && tk.tool) { // stacket sliter spjutet
    if (wearTool(s, p, tk.tool, r() * KAST.slit)) tk.tool = undefined;
  }
  const h = halsaOf(s, f.id);
  if (h.dod) return;
  if (f.anfall) { vildsvinAnfaller(s, p, f); return; }
  const fl = flockArtAv(f.id);
  if (f.ut === 'fangad' && fl) { // rådjuret (steg 6.6.2) och vildsvinet (steg 10.10.4): bärs hem helt, eller styckas där det föll
    count(s, `${fl.art}Fangst`); gjort(s, p, fl.art);
    dodaDjur(s, f.id); djurDodat(s, [p], fl.sak);
    if (forstaGang(s, fl.art)) log(s, `${p.name} fällde byns första ${fl.namn} med spjutet.`, 'world', [p.id]);
    tk.items = { ...(tk.items ?? {}), [fl.sak]: (tk.items?.[fl.sak] ?? 0) + 1 };
    styckaFallt(s, p, tk, fl.sak);
    blodas(s, f.x, f.y, 'jakt', 2);
    ova(s, p, 'traff', SLAGSMAL.jakt);
  } else if (f.ut === 'fangad' && arFagel(f.id)) { // fågeln (steg 6.6.3): bärs hem
    count(s, 'fagelFangst'); gjort(s, p, 'fagel');
    dodaDjur(s, f.id); djurDodat(s, [p], DJUR.fagel.sak);
    if (forstaGang(s, 'fagel')) log(s, `${p.name} fällde byns första fågel.`, 'world', [p.id]);
    tk.items = { ...(tk.items ?? {}), fagel: (tk.items?.fagel ?? 0) + 1 };
    blodas(s, f.x, f.y, 'jakt', 1);
    ova(s, p, f.kast > 0 ? 'traff' : 'narstrid', SLAGSMAL.jakt);
  } else if (f.ut === 'fangad') {
    count(s, 'jaktFangst'); gjort(s, p, 'kanin');
    if (f.hand) tecken(s, p, 'jakt'); // en hare med bara händerna: det oförklarliga (steg 4.1.2.1)
    dodaDjur(s, f.id); djurDodat(s, [p], DJUR.kanin.sak); // haren är borta ur gruppen, och beståndet minskar (steg 15.1.200)
    if (forstaGang(s, 'kaniner')) log(s, `${p.name} fångade byns första hare och bar hem den hel.`, 'world', [p.id]);
    tk.carry += KANIN;
    blodas(s, f.x, f.y, 'jakt', 1); // där kaninen fångades
    ova(s, p, f.kast > 0 ? 'traff' : 'narstrid', SLAGSMAL.jakt); // träffsäkerheten eller närstriden (strid.ts)
    if (f.hand && r() < JAKT.bett) { count(s, 'jaktBett'); skada(s, p, r() < 0.5 ? 'handH' : 'handV', 'bett', JAKT.bettGrad, 'jakt', 'när hen grep en hare'); }
  } else if (f.ut === 'skadad') { count(s, 'jaktSkadad'); satDjurHalsa(s, f.id, Math.min(f.blod, h.blod), h.sar + f.g); }
}

// ---------- vildsvinet som vänder sig mot jägaren (steg 10.10.4) ----------
// Vildsvinet flyr oftast, men det som märkt jägaren eller blivit skadat vänder sig ibland mot hen (anfall på artens rad i
// FLOCKARTER). Då blir det en strid på kartan (kartstrid.ts) mellan jägaren och vildsvinet, med vildsvinets kropp ur KAMPAR och
// betarna. Ett vildsvin som fälls i striden styckas och bärs hem av jägaren som står kvar; annars springer det skadat sin väg
function vildsvinAnfaller(s: State, p: Person, f: Jaktforsok) {
  if (f.ut === 'skadad') { const h = halsaOf(s, f.id); satDjurHalsa(s, f.id, Math.min(f.blod, h.blod), h.sar + f.g); }
  const drag = dragOf('vildsvin', f.id), bp = freeNear(s, f.x, f.y);
  const k = { ...djurKampe('vildsvin', 0, 1, bp.x, bp.y), fart: drag.snabbhet };
  k.st.styrka = drag.styrka;
  kartStridBorja(s, 'doda', [[p], []], 'Anfölls av ett vildsvin', { typ: 'vildsvin', egen: true, djur: f.id }, [{ art: 'vildsvin', id: f.id, k, blod: halsaOf(s, f.id).blod }]);
  count(s, 'vildsvinAnfall'); count(s, 'djurStrid');
}
STRIDSLAG.vildsvin = { orsak: 'jakt', text: 'i en strid med ett vildsvin', blodigt: true, dod: s => count(s, 'dodVildsvin'), kampe: djurSpel }; // det som står på spel (steg 16.3.184)
function vildsvinSlut(s: State, efter: Efter, g: KartStrid) {
  const id = Number(efter.djur), st = g.st, vk = st.kampar.find(k => k.djur === 'vildsvin'), falld = vk?.lage === 'dod';
  const alla = st.kampar.filter(k => k.pid !== undefined).map(k => byId(s, k.pid!)).filter((q): q is Person => !!q), folk = alla.filter(alive);
  count(s, 'vildsvinStrid');
  if (falld) { dodaDjur(s, id); djurDodat(s, alla, DJUR.vildsvin.sak); count(s, 'vildsvinFangst'); count(s, 'vildsvinIStrid'); }
  else if (vk) satDjurHalsa(s, id, vk.blod, halsaOf(s, id).sar + vk.skador.reduce((a, w) => a + w.g, 0));
  let bar = false;
  for (const q of folk) {
    const k = st.kampar.find(o => o.pid === q.id)!;
    efterKampen(s, q, st, k, undefined, falld ? 'falldeVildsvin' : 'anfollsVildsvin', falld);
    const tid = SLAGSMAL.minst * SEC;
    if (falld && !bar && k.lage === 'strid') { // den första som står kvar styckar det och bär hem det första stycket
      gjort(s, q, 'vildsvin');
      if (forstaGang(s, 'vildsvin')) log(s, `${q.name} fällde byns första vildsvin, när det vände sig mot ${honom(q)}.`, 'world', [q.id]);
      const t: Task = { act: 'jakt', phase: 'do', tx: q.x, ty: q.y, until: s.now + tid, carry: 0, items: { vildsvin: 1 }, why: 'Bär hem ett fällt vildsvin' };
      styckaFallt(s, q, t, 'vildsvin');
      q.task = t; bar = true;
      continue;
    }
    q.task = { act: 'strid', phase: 'do', tx: q.x, ty: q.y, until: s.now + tid, carry: 0, why: 'Anfölls av ett vildsvin' };
  }
  if (falld && !bar && vk) lamnaFallt(s, 'vildsvin', 1, vk.x, vk.y);
  if (folk[0]) log(s, `Ett vildsvin vände sig mot ${folk[0].name}. ${falld ? 'Vildsvinet dog.' : 'Vildsvinet sprang sin väg.'}`, 'world', folk.map(q => q.id));
}
EFTER.vildsvin = (s, efter, _v, g) => vildsvinSlut(s, efter, g as KartStrid);
