import { honom } from './ord';
import { doljISno } from './utrustning';
import { farorNu } from './kult';
import { heligtAvstar } from './kultlatt';
import { stridBild } from './kartstrid';
import { grundvarde } from './varde';
import { utanforByn } from './omrade';
import { balans } from './balans';
import { blodas } from './blod';
import { blocked, freeNear } from './byggnad';
import { Djur, FAGEL, FAGEL_UT, FLOCKARTER, KANINER, KANIN_UT, arFagel, dodaDjur, faglarFlygerBort, faglarOf, djurOf, dragOf, flockArtAv, flockOf, flockUt, gruppFlyr, halsaOf, satDjurHalsa, skrammande } from './djur';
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
import { H, HOUR, Jaktforsok, Person, Smyg, SEC, State, T, Task, W, inMap } from './typer';
import { getMap, hash } from './karta';
import { KAMPAR, type KampeSortId } from './kampar';
import { lookAround, plockad, trorOm } from './minne';
import { kroppFart } from './gang';
import { snoPaMarken, vaderNu } from './vader';
import { wearTool } from './agande';
import { tecken } from './religion';
import { kn, learnK, useK } from './kunskap';

// ---------- jakten som strid (steg 3.7.3) ----------
// Jägaren väljer djuret, vapnet, hur nära hen tänker gå och varifrån hen ska komma när försöket börjar (jaktForsok), och
// resten händer på kartan (steg 16.3.400): hen smyger mot djuret som en vanlig gång i smygfart (tk.smyg, raden smyger i
// GANGFART), en sträcka i taget runt träd och vatten, och går efter när djuret flyttar sig. Var JAKT.kollSek sekund prövas om
// djuret ser hen (seddPa), med platserna som de är just då. När hen är framme, eller djuret har sett hen, avgörs försöket med
// stridens regler (avgor), och det sparas i tk.jf medan hen siktar, kastar och hämtar det som kastades (jaktForlopp, som
// bilden visar, ui/jakt.ts). Det som händer i världen då (fångsten, slitaget, det kastade spjutet, den skadade kaninen) görs
// när den tiden är slut (jaktKlar). Kaninen slår aldrig tillbaka, men den som griper en levande kanin kan bli biten. Gruppen
// skräms av varje avgjort försök och är svårare att smyga på en stund. Stenen träffar sämre och tappas oftast bort
//
// UTFALL.jakt i steg.ts kör jaktSteg tills jägaren bär ett byte. Finns inget djur nära går jägaren i vanlig fart till den
// närmaste gruppen inom JAKT.letaR rutor, och ser hen ingen letar hen: letaPlats väljer en ruta JAKT.letaMin–letaMax bort där
// viltkartan är hög (tk.leta säger vilket). På vägen dit ser hen efter djur och är framme så fort ett är nära nog att smyga på
// (jaktFramme, FRAMME i steg.ts), så att hen inte går rakt in i flocken. Räknas i statistiken (jaktForsok, jaktSmyg, jaktKast,
// jaktSedd, jaktFangst, jaktSkadad, jaktBett, jaktLetar, jaktSoker). Balanstalen i blocket JAKT. Scenarierna smyg, kaninjakt,
// motvind och arbete
export const JAKT = balans('jakt', {
  smygSek: 120, // ungefär så många sekunder räknar jägaren med att ett försök tar, när hen väger var hen ska leta (letaPlats)
  smygFran: 7, // på väg till jakten börjar hen smyga så här långt (rutor) från det första djuret hen ser
  smygR: 5, smygFart: 0.05, // de sista smygR rutorna till där hen tänker stanna smyger hen med så här stor del av sin gångfart ...
  narmaFart: 0.2, // ... och längre bort, där djuret inte ser hen, med så här stor del
  kollSek: 2, // så ofta (sekunder) prövas om djuret ser den som smyger, och om det flyttat sig ...
  foljR: 1, // ... så här långt (rutor): då väljer hen en ny väg till det
  lugnSek: 60, // när djuren har flytt står hen stilla så här länge, tills de lugnat sig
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
  runtFart: 0.3, // hen går runt till motvindssidan med så här stor del av sin gångfart ...
  runtR: 1.1, runtExtra: 1.5, // ... så här många gånger längre bort, och så många rutor till, än det längsta hen tror att djuret kan märka hen på med vinden åt det hållet ...
  runtSteg: 0.8, // ... i sträckor om högst så här stor del av cirkeln (radianer) ...
  snett: 0.3, // ... tills vinden blåser så här nära (radianer) rakt från djuret mot hen
  lar: 0.03, // så mycket lär sig jägaren varje gång ett djur kände lukten och flydde
  kand: 0.6, // en kunskap över detta räknas som lärd (loggas)
});
// hur vinden står: 1 när den blåser rakt från jägaren mot djuret, −1 i motvind
export function vindMot(rikt: number, fx: number, fy: number, tx: number, ty: number) {
  const d = Math.hypot(tx - fx, ty - fy);
  return d < 1e-6 ? 0 : (Math.cos(rikt) * (tx - fx) + Math.sin(rikt) * (ty - fy)) / d;
}
// ---------- kastet som det syns (steg 4.5.4.1) ----------
// Smyget är en vanlig gång på kartan (steg 16.3.400). När hen är framme, eller djuret har sett hen, siktar hen 3–5 sekunder
// (kort efter en hare som redan flyr), kastar (eller sticker eller griper), hämtar det kastade och går tillbaka dit hen stod.
// Tiderna räknas här, så att flocken flyr i simuleringen när den flyr i bilden (gränssnittet visar det, ui/jakt.ts)
export const JAKTSYN = { sikta: 3, siktaSpann: 2, siktaSett: 1, kastFart: 8, ga: 1.6, flyS: 1.6, plocka: 3 };
type P = { x: number; y: number };
const mot = (a: P, b: P, k: number) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
// hur det går, i sekunder från det att försöket avgörs: tK hen kastar från P, tI det slår till, tF haren flyr från R (och flocken
// med den, tFlock), tG jägaren har hämtat det som kastades i G, E slutet
export function jaktForlopp(f: Jaktforsok) {
  const fl = flockArtAv(f.id), FLY = fl ? fl.tal.flyJakt : arFagel(f.id) ? FAGEL.bort : JAKT.fly; // rådjuret flyr längre (steg 6.6.2), fågeln flyger bort (steg 6.6.3)
  const R = { x: f.x, y: f.y }, P = { x: f.sx, y: f.sy };
  const kast = f.kast > 0, tK = kast ? (f.sett ? JAKTSYN.siktaSett : JAKTSYN.sikta + JAKTSYN.siktaSpann * hash(f.t % 100003, f.id, 41)) : 0.5;
  const flyg = kast ? Math.max(0.6, f.kast / JAKTSYN.kastFart) : 0.5, tI = tK + flyg;
  const dP = avst(R, P), ut = dP > 0.01 ? { x: (R.x - P.x) / dP, y: (R.y - P.y) / dP } : { x: 1, y: 0 }; // bort från jägaren
  const tF = f.sett ? 0 : f.ut === 'fangad' ? Infinity : tI; // när haren flyr
  const kanin = (u: number) => u < tF ? R : mot(R, { x: R.x + ut.x * FLY, y: R.y + ut.y * FLY }, Math.min(1, (u - tF) / JAKTSYN.flyS));
  const tFlock = Math.min(tF, tI); // flocken flyr med haren, eller när den fångade griper eller sticks
  // det jägaren hämtar: det som kastades (en bit bortom haren om det missade) eller den fångade haren
  const traffad = kanin(tI), G = kast ? (f.ut === 'miss' || f.ut === 'flydde' ? { x: traffad.x + ut.x, y: traffad.y + ut.y } : traffad) : f.ut === 'fangad' ? traffad : undefined;
  const tG = G ? tI + avst(P, G) / JAKTSYN.ga + JAKTSYN.plocka : tI;
  const E = Math.max(tG + (G ? avst(P, G) / JAKTSYN.ga : 0) + 1, tI + Math.max(f.extra, f.ut !== 'fangad' ? JAKT.lugnSek : 0));
  return { tK, tI, tF, tFlock, tG, E, R, P, G, ut, kast, kanin, fly: FLY };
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
// avståndet jägaren stannar på (steg 15.2.11): hen tror att kaninen ser hen kring tror, med en osäkerhet som minskar med vanan
// (JAKT.gissa, aldrig under JAKT.oviss) och mjuka kanter: ju längre utanför gissningen, desto säkrare. För varje avstånd vägs
// chansen att inte ha blivit sedd där gånger träffchansen därifrån (kast), mot chansen att bli sedd först och bara hinna kasta
// efter den som flyr. Träffen faller med avståndet mot vapnets räckvidd, så det längre vapnet har råd med marginal och den med
// spjutet smyger närmare. Att smyga ända fram (handens räckvidd nara) ger narChans när hen inte blir sedd. Svarar avståndet;
// nara eller kortare betyder ända fram
const ovisshet = (jakt: number) => Math.max(JAKT.oviss, JAKT.gissa * (1 - clamp(jakt / 20, 0, 1))); // så stor del av gissningen räknar hen med att den kan slå fel
export function valjAvstand(tror: number, jakt: number, nara: number, rack: number, kast: (d: number, osedd: boolean) => number, narChans: number) {
  const e = ovisshet(jakt), w = Math.max(0.05, e * tror / 2);
  const osedd = (d: number) => 1 / (1 + Math.exp(-(d - tror) / w)); // chansen att kaninen inte sett en på avståndet d
  const varde = (d: number) => { const p = osedd(d); return p * kast(d, true) + (1 - p) * kast(Math.max(d, tror) + w, false); };
  let bast = nara * 0.5, bv = osedd(nara) * narChans;
  const till = Math.min(rack, tror + 4 * w);
  for (let d = nara + JAKT.valSteg; d <= till + 1e-9; d += JAKT.valSteg) { const v = varde(d); if (v > bv + 1e-12) { bv = v; bast = d; } }
  return bast;
}
// jägarens väg (fylls i steg.ts): att gå mot uppgiftens mål som alla andra (walk), och om det finns en väg mellan två platser
export const jaktKrok: { ga: (s: State, p: Person, tk: Task, left: number) => { used: number; framme: boolean }; vag: (s: State, a: P, b: P) => boolean } = { ga: (_s, _p, _tk, left) => ({ used: left, framme: false }), vag: () => true };

// ---------- djuret jägaren väljer ----------
// kan det som jägaren håller i kastas, och finns det skott till det (steg 15.1.133: också bågen och slungan med pilar och stenar)
const harKastvapen = (p: Person, tk: Task) => !!tk.tool && tk.tool in VAPEN && !!(VAPEN as Record<string, { kast?: unknown }>)[tk.tool].kast && ammoHar(p, tk.tool);
const kaninR = KANINER.narvR + KANINER.hopp * KANINER.hoppMax; // så långt bort smyger man på en kanin eller en fågel
const jaktROf = (d: Djur) => FLOCKARTER[d.art]?.tal.jaktR ?? kaninR; // ... och på ett djur av arten
// djuren inom R rutor som går att jaga, där de är när jägaren inte skrämmer dem. Rådjuren (steg 6.6.2) och vildsvinen fälls bara
// med kastvapnet och syns på längre håll. Bara de grupper som kan ha ett djur inom räckhåll räknas fram (kodgenomgången 3.10.25)
function villebrad(s: State, p: Person, tk: Task, R: number): Djur[] {
  const folk = skrammande(s).filter(q => q !== p), inom = (ut: number) => (gx: number, gy: number) => Math.hypot(gx - p.x, gy - p.y) < R + ut;
  const dj = [...djurOf(s, s.now, folk, inom(KANIN_UT)), ...faglarOf(s, s.now, folk, inom(FAGEL_UT)).filter(d => avst(d, p) < kaninR)];
  if (harKastvapen(p, tk)) for (const f of Object.values(FLOCKARTER)) dj.push(...flockOf(s, f, s.now, folk, inom(flockUt(f))));
  return dj.filter(d => avst(d, p) < R);
}
// jägaren väljer bytet med högst värde (steg 10.2.37): det fällda djurets grundvärde, mindre ju längre bort det är, av dem inom R
// rutor (och artens jaktR) som det finns en väg till. Det heliga djuret jagas inte, utom i svält (steg 10.3.15)
function bytet(s: State, p: Person, dj: Djur[], R: number): Djur | undefined {
  const svalt = farorNu(s).svalt, v = new Map<Djur, number>();
  for (const d of dj) {
    const dd = avst(d, p);
    if (dd >= Math.min(R, jaktROf(d)) || heligtAvstar(s, p, d.art, svalt)) continue;
    // det fällda djurets värde, ur artens rad i DJUR: en hare är DJUR.kanin.mat fällt vilt (steg 15.1.131)
    // faran (steg 15.1.223): ett djur som kan vända sig mot jägaren (anfall i FLOCKARTER) är mindre värt att jaga ju starkare det är
    // mot jägaren, i kvadrat, så att den svage (barnet, den gamle) sällan går mot vildsvinet. Ingen åldersgräns: det är kroppen
    const fl = FLOCKARTER[d.art], fara = fl?.tal.anfall ? fl.tal.anfall * (KAMPAR[d.art as KampeSortId].kropp!.styrka / Math.max(1, stat(p, 'styrka', s.now))) ** 2 : 0;
    const rad = (DJUR as Record<string, { sak: string }>)[d.art], w = grundvarde(rad?.sak ?? 'vilt') * (d.art === 'kanin' ? DJUR.kanin.mat : 1) / (1 + dd / JAKT.bytesNara) * Math.max(0, 1 - JAKT.fara * fara);
    if (w > 0) v.set(d, w);
  }
  return forstNadd(s, p, [...v.keys()].sort((a, b) => v.get(b)! - v.get(a)!));
}
// det första djuret i ordningen som det finns en väg till; flocken står på samma sida om vattnet, så den prövas en gång
function forstNadd(s: State, p: Person, dj: Djur[]): Djur | undefined {
  const nas = new Map<number, boolean>();
  return dj.find(d => { let n = nas.get(d.grupp); if (n === undefined) nas.set(d.grupp, n = jaktKrok.vag(s, p, freeNear(s, d.x, d.y))); return n; });
}
// på väg till jakten: ser hen ett byte inom JAKT.smygFran är hen framme där hen står och börjar smyga (FRAMME i steg.ts)
export const jaktFramme = (s: State, p: Person, tk: Task) => !!bytet(s, p, villebrad(s, p, tk, JAKT.smygFran), JAKT.smygFran);
// djuret just nu, eller inget om det är dött eller borta; vid = där det var sist
function djuretNu(s: State, id: number, vid: P): Djur | undefined {
  const fl = flockArtAv(id), nara = (ut: number) => (gx: number, gy: number) => Math.hypot(gx - vid.x, gy - vid.y) < ut + JAKT.letaR;
  const dj = fl ? flockOf(s, fl, s.now, undefined, nara(flockUt(fl))) : arFagel(id) ? faglarOf(s, s.now, undefined, nara(FAGEL_UT)) : djurOf(s, s.now, undefined, nara(KANIN_UT));
  return dj.find(d => d.id === id);
}

// artens tal i jakten: hur långt djuret ser jägaren och hur svårt det är att träffa mot en kanin, och hur mycket det tål
const KANINTAL = { traff: 1, upptack: 1, dod: JAKT.dod };
const byteTal = (m: Djur): typeof KANINTAL => FLOCKARTER[m.art] ? { ...KANINTAL, ...FLOCKARTER[m.art].tal } : arFagel(m.id) ? FAGEL : KANINTAL;

// ---------- avståndet där djuret ser jägaren ----------
const blastNu = (s: State) => Math.min(1, MOTVIND.bas + vaderNu(s).vind); // så mycket lukt vinden bär
// så långt (rutor) djuret ser jägaren: djurets skygghet, ljuset, terrängen där det står, snön, skrämseln, vinden (vm: vindMot) och
// jägarens smidighet och vana
function seddPa(s: State, p: Person, m: Djur, vm: number, skr: boolean) {
  return (1 + MOTVIND.lukt * blastNu(s) * vm) * JAKT.upptack * (1 - JAKT.skygg / 2 + JAKT.skygg * (1 - dragOf(m.art, m.id).mod)) * (isLight(s.now) ? 1 : JAKT.natt)
    * byteTal(m).upptack * TERR[markslag(groundOf(s), tileOf(m.x, m.y))] * (1 + JAKT.sno * snoPaMarken(s) * (1 - doljISno(s, p))) * (skr ? JAKT.skramd : 1)
    / Math.max(0.3, 1 + JAKT.smid * (stat(p, 'smidighet', s.now) - 10) + JAKT.vana * (p.skill.jakt ?? 0));
}
// jägaren (a) och djuret (b) som kämpar med stridens regler (strid.ts), och träffchanserna med det hen har i handen
function jaktStrid(s: State, p: Person, m: Djur, v: Vapen) {
  const now = s.now, vader = vaderNu(s), drag = dragOf(m.art, m.id), h = halsaOf(s, m.id), svar = byteTal(m).traff; // fågeln är svår att träffa (steg 6.6.3)
  const u: Uppstallning = {
    avsikt: 'doda', w: 20, h: 20, vind: vader.vind, dimma: vader.dimma,
    kampar: [
      { id: 1, namn: p.name, sida: 0, pid: p.id, vapen: v, klader: [], fart: 1, x: 1, y: 10, st: { styrka: stat(p, 'styrka', now), uthallighet: stat(p, 'uthallighet', now), mod: stat(p, 'mod', now), smidighet: stat(p, 'smidighet', now), skicklighet: 5 + (p.skill.narstrid ?? 0) / 2, sikte: (5 + (p.skill.traff ?? 0) / 2) * syn(p) } },
      { ...djurKampe(m.art, 2, 1, 10, 10), fart: drag.snabbhet },
    ],
  };
  u.kampar[1].st.styrka = drag.styrka;
  const st = nyStrid(u, Math.floor(rnd(s, 'arbete', p) * 2147483647)), [a, b] = st.kampar;
  b.blod = h.blod;
  const kv = (VAPEN[v] as { kast?: { rack: number; skada: number; ammo?: string } }).kast!, nar = v === 'sten' ? VAPEN.hand : VAPEN[v]; // med stenar i handen griper man kaninen
  // träffchansen med ett kast på avståndet d (osedd: kaninen har inte sett en), som striden räknar den, och nära utan att vara sedd
  const kastChans = (d: number, osedd: boolean) => { const l = d / kv.rack; return d > kv.rack ? 0 : chansMot(a, b, a.st.sikte!) * (1 - STRID.langt * l) * (1 - STRID.vind * st.vind * l) * (1 - STRID.dimma * st.dimma * l) * (osedd ? JAKT.smyg : JAKT.flyr) * (v === 'sten' ? JAKT.sten : 1) * svar; };
  return { st, a, b, h, kv, nar, r: () => slump(st), kastChans, narChans: chansMot(a, b, a.st.skicklighet) * JAKT.smyg * svar };
}

// ---------- försöket ----------
// försöket börjar: jägaren väljer djuret, vapnet, hur nära hen tänker gå och varifrån (tk.smyg). Svarar 0, −2 om hen i stället går
// mot ett djur längre bort eller letar, eller −1 om det inte finns något att leta efter
export function jaktForsok(s: State, p: Person, tk: Task): number {
  const dj = villebrad(s, p, tk, JAKT.letaR), m = bytet(s, p, dj, JAKT.letaR);
  if (!m) { // inget djur nära: jägaren går i vanlig fart till den närmaste gruppen hen ser ...
    const n = forstNadd(s, p, [...dj].sort((a, b) => avst(a, p) - avst(b, p)));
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
  const v: Vapen = harKastvapen(p, tk) ? tk.tool as Vapen : 'sten', jakt = p.skill.jakt ?? 0, k = jaktStrid(s, p, m, v), skr = skramd(s, m.grupp);
  // vinden (steg 6.6.7): den som kan smyga i motvind går runt till motvindssidan och räknar med den; den som inte vet om vinden
  // tror att den inte spelar någon roll
  const mv = kn(p, 'motvind') >= MOTVIND.kand, luktar = MOTVIND.lukt * blastNu(s);
  if (mv) useK(p, 'motvind', s.now);
  const tror = seddPa(s, p, m, mv ? -1 : 0, skr) * (1 + (k.r() * 2 - 1) * JAKT.gissa * (1 - clamp(jakt / 20, 0, 1)));
  const stopp = valjAvstand(tror, jakt, k.nar.rack, k.kv.rack, k.kastChans, k.narChans), nara = stopp <= k.nar.rack; // smyger ända fram
  tk.smyg = { id: m.id, v, stopp: nara ? k.nar.rack : stopp, ...(nara ? { nara: true as const } : {}), ...(skr ? { skramd: true as const } : {}), ...(mv ? { runt: { r: tror * (1 + ovisshet(jakt)) / (1 - luktar), h: Math.sign(vinkel(vaderNu(s).rikt - riktTill(m, p))) || 1 } } : {}), fart: JAKT.narmaFart, koll: s.now, dx: m.x, dy: m.y };
  return 0;
}
const riktTill = (fran: P, till: P) => Math.atan2(till.y - fran.y, till.x - fran.x), vinkel = (v: number) => Math.atan2(Math.sin(v), Math.cos(v)); // −π till π
// punkten åt hållet at från djuret, på väg dit från hållet fran: på så stort avstånd att djuret inte märker jägaren med vinden åt
// något av hållen (r = så långt bort det som mest kan märka hen utan vind)
function runtPunkt(s: State, m: P, r: number, fran: number, at: number): P {
  const vag = (v: number) => vindMot(vaderNu(s).rikt, Math.cos(v), Math.sin(v), 0, 0), d = r * (1 + MOTVIND.lukt * blastNu(s) * Math.max(vag(fran), vag(at))) * MOTVIND.runtR + MOTVIND.runtExtra;
  return { x: m.x + Math.cos(at) * d, y: m.y + Math.sin(at) * d };
}
// nästa sträcka mot djuret m: på väg runt till motvindssidan en bit längs cirkeln på betryggande avstånd, annars rakt mot djuret
// (vägen dit går runt träd och vatten). Svarar false när det inte finns någon väg till det
function smygStracka(s: State, p: Person, sm: Smyg, m: Djur): boolean {
  sm.dx = m.x; sm.dy = m.y; sm.byggV = s.byggV ?? 0;
  const sok = (q: P) => { const g = freeNear(s, q.x, q.y); if (!jaktKrok.vag(s, p, g)) return false; sm.mx = g.x; sm.my = g.y; return true; };
  while (sm.runt) {
    const har = riktTill(m, p), kvar = vinkel(vaderNu(s).rikt - har), r = sm.runt; // motvinden är på den sida dit vinden blåser från djuret
    if (Math.abs(kvar) > MOTVIND.snett) {
      const at = har + r.h * Math.min(MOTVIND.runtSteg, r.h * kvar < 0 ? Infinity : Math.abs(kvar)), q = runtPunkt(s, m, r.r, har, at);
      if (inMap(Math.floor(q.x), Math.floor(q.y)) && !blocked(s, q.x, q.y) && sok(q)) return true;
      if (!r.bytt) { r.h = -r.h; r.bytt = true; continue; } // vatten eller kartans kant i vägen: åt andra hållet
    }
    sm.runt = undefined; // framme på motvindssidan, eller så går det inte att komma dit
  }
  return sok(m);
}
// jägaren smyger i högst left sekunder; svarar tiden det tog. Djuret prövas var JAKT.kollSek sekund från det att försöket började,
// oavsett hur långa slagen är: ser det hen, eller är hen framme, avgörs försöket (tk.jf)
function jaktSmyg(s: State, p: Person, tk: Task, left: number): number {
  const sm = tk.smyg!;
  if (s.now >= sm.koll - 1e-3) {
    const m = djuretNu(s, sm.id, { x: sm.dx, y: sm.dy });
    if (!m) { tk.smyg = undefined; return Math.min(left, 1); } // någon annan tog det, eller så är det borta
    const d = avst(p, m), sett = d <= seddPa(s, p, m, vindMot(vaderNu(s).rikt, p.x, p.y, m.x, m.y), !!sm.skramd);
    const flyttat = avst(m, { x: sm.dx, y: sm.dy }) > JAKT.foljR;
    if (sett || !sm.runt && (d <= sm.stopp || sm.framme && !flyttat)) { avgor(s, p, tk, sm, m, d, sett); return 0; }
    sm.framme = undefined;
    if (sm.mx === undefined || flyttat || sm.byggV !== (s.byggV ?? 0)) {
      if (!smygStracka(s, p, sm, m)) { tk.smyg = undefined; return Math.min(left, 1); }
    }
    sm.fart = sm.runt ? MOTVIND.runtFart : d - sm.stopp > JAKT.smygR ? JAKT.narmaFart : JAKT.smygFart;
    sm.koll = s.now + JAKT.kollSek * SEC;
  }
  const tid = Math.min(left, (sm.koll - s.now) / SEC);
  if (sm.mx !== undefined) { // gången är som all annan gång: målet för sträckan är uppgiftens mål medan hen går
    tk.tx = sm.mx; tk.ty = sm.my!;
    if (jaktKrok.ga(s, p, tk, tid).framme) { sm.mx = undefined; if (!sm.runt) sm.framme = true; } // sträckan är slut: vid nästa prövning väljs en ny, eller så avgörs försöket
  }
  return Math.max(tid, 1e-3);
}
// jägaren är framme, eller djuret såg hen på avståndet d: kastet, sticket eller greppet avgörs, och flocken flyr
function avgor(s: State, p: Person, tk: Task, sm: Smyg, m: Djur, d: number, sett: boolean) {
  const v = sm.v as Vapen, { st, a, b, h, kv, nar, r, kastChans, narChans } = jaktStrid(s, p, m, v), rad = FLOCKARTER[m.art], now = s.now;
  tk.smyg = undefined; tk.tx = p.x; tk.ty = p.y; // jaktplatsen är där hen står nu
  skram(s, m.grupp);
  let traff = false, kastD = -1, hand = false;
  if (sett) count(s, 'jaktSedd');
  if (sm.nara && d <= nar.rack) { // smög ända fram
    if (!sett) {
      count(s, 'jaktSmyg');
      if (r() < narChans) {
        traff = true; hand = v === 'sten';
        if (!hand) traffa(st, a, b, VAPEN[v].skada, VAPEN[v].slag);
      }
    }
  } else if (d <= kv.rack && !(sm.nara && sett)) { // kastar därifrån hen är, eller efter kaninen som såg hen först; den som ville sticka hinner inte
    kastD = d;
    count(s, 'jaktKast'); gjort(s, p, 'kast');
    if (r() < kastChans(d, !sett)) { traff = true; gjort(s, p, 'kastTraff'); traffa(st, a, b, kv.skada, VAPEN[v].slag, true); }
  }
  const g = b.skador.reduce((x, w) => x + w.g, 0);
  const dog = traff && (hand || b.lage === 'dod' || g + h.sar >= byteTal(m).dod);
  // vildsvinet (steg 10.10.4): det som märkt jägaren eller blivit skadat vänder sig ibland mot hen i stället för att fly
  const anfall = !!rad && rad.tal.anfall > 0 && !dog && (sett || traff) && r() < rad.tal.anfall;
  // det kastade: stenen tappas oftast bort och då letar hen upp en ny, annars hämtas det som kastades
  // pilen och slungans sten hämtas inte: de ligger där de landade och bärs in som allt annat (steg 15.1.133)
  const extra = kastD > 0 && !kv.ammo ? (v === 'sten' && r() < JAKT.stenBorta ? JAKT.stenSek : JAKT.hamtaSek) : 0;
  // djuret kände lukten och flydde: jägaren lär sig lite om vinden (steg 6.6.7)
  const vm = vindMot(vaderNu(s).rikt, p.x, p.y, m.x, m.y);
  if (sett && vm > 0) {
    const fore = kn(p, 'motvind'), efter = learnK(p, 'motvind', MOTVIND.lar * blastNu(s) * vm, now);
    if (fore < MOTVIND.kand && efter >= MOTVIND.kand) { log(s, `${p.name} har lärt sig att smyga på djuren i motvind.`, 'skill', [p.id]); count(s, 'motvindLard'); }
  }
  tk.jf = { t: now, id: m.id, x: m.x, y: m.y, sx: p.x, sy: p.y, v, stopp: d, kast: kastD, sett, ut: dog ? 'fangad' : traff && g > 0 ? 'skadad' : kastD > 0 || !sett ? 'miss' : 'flydde', ...(hand ? { hand: true as const } : {}), extra, g, blod: b.blod, ...(anfall ? { anfall: true as const } : {}) };
  // flocken flyr bort från jägaren när haren flyr (eller fångas), och då får jägaren smyga sig nära igen (steg 4.5.4.1)
  const o = jaktForlopp(tk.jf);
  // kastet eller sticket är en händelse som slagen i striderna (steg 10.1.19): bilden får den i det ögonblick den sker (bara för att visa)
  if (stridBild.pa && (kastD > 0 || !sett)) {
    const m1 = o.kanin(o.tI);
    stridBild.slag.push({ strid: 0, t: now + (kastD > 0 ? o.tK : o.tI - 0.5) * SEC, l: (kastD > 0 ? o.tI - o.tK : 0.5) * SEC, fran: p.id, fx: o.P.x, fy: o.P.y, mx: m1.x, my: m1.y, v, ...(kastD > 0 ? { kast: 1 as const } : {}), utfall: traff ? 'traff' : 'miss' });
  }
  // fåglarna flyger bort från kartan, alla inom FAGEL.bort rutor (steg 6.6.3)
  if (arFagel(m.id)) faglarFlygerBort(s, m.x, m.y, now + o.tFlock * SEC); else gruppFlyr(s, m.grupp, now + o.tFlock * SEC, o.ut.x * o.fly, o.ut.y * o.fly);
}
// jakten under dtSec sekunder fram till nu: försök efter försök tills jägaren bär ett byte, går vidare för att leta eller inte har
// något att leta efter. Tiden går i den ordning det händer
export function jaktSteg(s: State, p: Person, tk: Task, dtSec: number) {
  const slut = s.now, kvarAv = (t: number) => (t - s.now) / SEC;
  let left = dtSec;
  s.now = slut - left * SEC;
  // jägaren gick ifrån försöket (något annat kom emellan): börja om
  if (tk.smyg && kvarAv(tk.smyg.koll) < -1) tk.smyg = undefined;
  if (tk.jf && kvarAv(tk.jf.t) + jaktForlopp(tk.jf).E < -1) tk.jf = undefined;
  while (left > 1e-6 && p.task === tk && tk.phase === 'do' && !jaktBar(tk)) {
    s.now = slut - left * SEC;
    if (tk.jf) {
      const kvar = Math.max(0, kvarAv(tk.jf.t) + jaktForlopp(tk.jf).E);
      if (kvar > left) break;
      left -= kvar; s.now = slut - left * SEC;
      jaktKlar(s, p, tk);
    } else if (tk.smyg) left -= jaktSmyg(s, p, tk, left);
    else if (jaktForsok(s, p, tk) < 0) break; // inget djur nära: hen går dit det finns djur eller letar vidare
  }
  s.now = slut;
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
    dodaDjur(s, f.id);
    if (forstaGang(s, fl.art)) log(s, `${p.name} fällde byns första ${fl.namn} med spjutet.`, 'world', [p.id]);
    tk.items = { ...(tk.items ?? {}), [fl.sak]: (tk.items?.[fl.sak] ?? 0) + 1 };
    styckaFallt(s, p, tk, fl.sak);
    blodas(s, f.x, f.y, 'jakt', 2);
    ova(s, p, 'traff', SLAGSMAL.jakt);
  } else if (f.ut === 'fangad' && arFagel(f.id)) { // fågeln (steg 6.6.3): bärs hem
    count(s, 'fagelFangst'); gjort(s, p, 'fagel');
    dodaDjur(s, f.id);
    if (forstaGang(s, 'fagel')) log(s, `${p.name} fällde byns första fågel.`, 'world', [p.id]);
    tk.items = { ...(tk.items ?? {}), fagel: (tk.items?.fagel ?? 0) + 1 };
    blodas(s, f.x, f.y, 'jakt', 1);
    ova(s, p, f.kast > 0 ? 'traff' : 'narstrid', SLAGSMAL.jakt);
  } else if (f.ut === 'fangad') {
    count(s, 'jaktFangst'); gjort(s, p, 'kanin');
    if (f.hand) tecken(s, p, 'jakt'); // en hare med bara händerna: det oförklarliga (steg 4.1.2.1)
    dodaDjur(s, f.id); // haren är borta ur gruppen, och beståndet minskar (steg 15.1.200)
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
  const folk = st.kampar.filter(k => k.pid !== undefined).map(k => byId(s, k.pid!)).filter((q): q is Person => !!q && alive(q));
  count(s, 'vildsvinStrid');
  if (falld) { dodaDjur(s, id); count(s, 'vildsvinFangst'); count(s, 'vildsvinIStrid'); }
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
