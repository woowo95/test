import { honom } from './ord';
import { doljISno } from './utrustning';
import { farorNu } from './kult';
import { heligtAvstar } from './kultlatt';
import { djurDodat } from './seder';
import { grundvarde } from './varde';
import { utanforByn } from './omrade';
import { balans } from './balans';
import { blodas } from './blod';
import { blocked, freeNear } from './byggnad';
import { Djur, bestandNu, FAGEL, FAGEL_UT, FLOCKARTER, KANINER, KANIN_UT, arFagel, dodaDjur, faglarFlygerBort, faglarOf, djurOf, dragOf, flockArtAv, flockOf, flockUt, gruppFlyr, halsaOf, kroppAv, satDjurHalsa, skrammande } from './djur';
import { lamnaFallt, rymsDjuret, styckaFallt } from './styckning';
import { KartStrid, djurSpel, kartStridBorja, kartStrider, stridRaknas } from './kartstrid';
import { tingNas, garAttNa, carryKind, changed, minska, stacksOf } from './lager';
import { EFTER, Efter, STRIDSLAG } from './efterstrid';
import { alive, byId, count, forstaGang, gjort, log, ova, stat } from './folk';
import { skada } from './halsa';
import { groundOf, markslag, tileOf } from './mark';
import { vattenNu } from './sjo';
import { DJUR } from './redskap';
import { avst, clamp, rnd } from './slump';
import { KAST, SLAGSMAL, STRID, VAPEN, Vapen, StridRad, Uppstallning, ammoHar, bastaBurna, harUtbyte, chansMot, djurKampe, efterKampen, nyStrid, personKampe, vadretIStriden, vapnetsAmmo } from './strid';
import { isLight } from './tid';
import { H, HOUR, Jaktkast, Person, Smyg, SEC, State, T, Task, W, inMap } from './typer';
import { getMap, hash } from './karta';
import { KAMPAR, type KampeSortId } from './kampar';
import { lookAround, plockad, trorOm } from './minne';
import { kroppFart } from './gang';
import { snoPaMarken, vaderNu } from './vader';
import { fragaKoll } from './fraga';
import { tingOf, toolsOf, wearTool } from './agande';
import { tecken } from './religion';
import { kn, learnK, useK } from './kunskap';

// ---------- jakten som strid (steg 3.7.3) ----------
// Jägaren väljer djuret, vapnet, hur nära hen tänker gå och varifrån hen ska komma när försöket börjar (jaktForsok), och
// resten händer på kartan (steg 16.3.400): hen smyger mot djuret som en vanlig gång i smygfart (tk.smyg, raden smyger i
// GANGFART), en sträcka i taget runt träd och vatten, och går efter när djuret flyttar sig. Var JAKT.kollSek sekund prövas om
// djuret ser hen (seddPa), med platserna som de är just då. När hen är framme, eller djuret har sett hen, avgörs försöket i en
// strid på kartan (kartstrid.ts, steg 16.3.401), med stridens regler och de platser, träd och människor som finns just då
// (angrepp): jägaren siktar och kastar, sticker eller griper. Djuret är en kämpe med det som gör det till ett byte (Byte i
// strid.ts): det märker jägaren av kastet, flyr med sin flock och faller av sår av artens grad sammanlagt. Det som händer i
// världen (flocken som flyr, slitaget, det fällda och det skadade djuret) händer i samma ögonblick som raden i stridens logg
// (jaktRad), och det kastade landar där det tog (landar i kartstrid.ts). Striden är ett arbete (STRIDSLAG.jakt): jägaren har kvar
// sin jakt, och byn går inte i korta steg. När den är slut går jägaren till det kastade och det fällda djuret och tar upp dem
// (tk.kast, kastSteg), och väntar tills djuren har lugnat sig. En träff är oftast full men kan bara snudda (JAKT.latt), och då
// springer djuret skadat. Kaninen slår aldrig tillbaka, men den som griper en levande kanin
// kan bli biten. Gruppen skräms av varje avgjort försök och är svårare att smyga på en stund. Stenen plockas från marken; den
// träffar sämre och tappas oftast bort (KAST.stenBorta)
//
// UTFALL.jakt i steg.ts kör jaktSteg. När bytet är taget väljer jägaren som samlaren (jaktKrok.hem, steg 16.3.432): hem när inget mer
// ryms eller när det drar hem, och annars jagar hen vidare det som ryms bredvid bytet (rymsDjuret i styckning.ts). Finns inget byte nära går jägaren i vanlig fart till den grupp
// inom JAKT.letaR rutor som hen helst jagar (bytet, steg 16.3.431), och ser hen ingen hen vill jaga letar hen: letaPlats väljer en ruta JAKT.letaMin–letaMax bort där
// viltkartan är hög (tk.leta säger vilket). På vägen dit ser hen efter djur och är framme så fort ett är nära nog att smyga på
// (jaktFramme, FRAMME i steg.ts), så att hen inte går rakt in i flocken. Räknas i statistiken (jaktForsok, jaktSmyg, jaktKast,
// jaktSedd, jaktFangst, jaktSkadad, jaktBett, jaktLetar, jaktSoker). Balanstalen i blocket JAKT. Scenarierna smyg, jaktkast, jakthem,
// kaninjakt, motvind och arbete
export const JAKT = balans('jakt', {
  smygSek: 120, // ungefär så många sekunder räknar jägaren med att ett försök tar, när hen väger var hen ska leta (letaPlats)
  smygFran: 7, // på väg till jakten börjar hen smyga så här långt (rutor) från det första djuret hen ser
  smygR: 5, smygFart: 0.05, // de sista smygR rutorna till där hen tänker stanna smyger hen med så här stor del av sin gångfart ...
  narmaFart: 0.2, // ... och längre bort, där djuret inte ser hen, med så här stor del
  kollSek: 2, // så ofta (sekunder) prövas om djuret ser den som smyger, och om det flyttat sig ...
  foljR: 1, // ... så här långt (rutor): då väljer hen en ny väg till det
  lugnSek: 60, // när djuren har flytt står hen stilla så här länge, tills de lugnat sig
  letaR: 30, // finns inget byte nära jaktplatsen går jägaren till den grupp hen helst jagar inom så här många rutor ...
  letaMin: 8, letaMax: 16, // ... och ser hen ingen letar hen vidare: till en ruta så här långt bort där viltkartan är hög (steg 3.10.3) ...
  letaSlump: 0.5, // ... med så här mycket slump i valet, så att jägarna inte går till samma ruta
  upptack: 3, // så långt (rutor) ett djur med skyggheten 0,5 ser den som smyger på öppen mark i dagsljus ...
  skygg: 0.6, // ... gånger 1 − skygg/2 + skygg × djurets skygghet (0–1) ...
  hare: 0.806, // ... och artens tal: haren, som är skygg (0,9), ser den som smyger 3 rutor bort i medeltal (steg 16.3.520; de andra arterna har sitt upptack i djur.ts) ...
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
  flyr: 0.4, // ett kast efter en kanin som just såg en och springer, gånger detta
  marker: 12, // en kanin som inte sett jägaren sitter kvar så många sekunder medan hen siktar, och märker hen sedan
  sten: 0.7, // stenen träffar sämre än spjutet ...
  stenSek: 120, // ... och tappas oftast bort (KAST.stenBorta), och då tar det så här länge att hitta en ny
  hamtaSek: 40, // jägaren håller på minst så här länge till för att hämta det kastade och det fällda djuret
  latt: 0.1, latthet: 0.4, // träffens tyngd mot ett djur som jagas: latt + (1 − latt) × slumpen upphöjd till latthet, oftast full men ibland snuddar den bara (steg 16.3.401)
  dod: 0.14, // en kanin dör av träffar (och gamla sår) av den här graden sammanlagt; en svagare träff och den springer skadad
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
// ---------- kastet (steg 4.5.4.1 och 16.3.401) ----------
// Framme siktar jägaren sikta till sikta + siktaSpann sekunder, eller siktaSett när djuret redan har sett hen. Den som är ända
// framme sticker eller griper efter sticka sekunder. Att ta upp något tar plocka sekunder. kastFart = rutor i sekunden (i bilden)
export const JAKTSYN = { sikta: 3, siktaSpann: 2, siktaSett: 0.5, sticka: 0.5, kastFart: 8, plocka: 10 };
type P = { x: number; y: number };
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
    if (v / (d / fart + JAKT.smygSek) <= bv) continue; // slumpen och vägen hem gör bara rutan sämre: den kan inte bli den bästa (steg 16.3.652)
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
// hem: går jägaren med ett byte hem nu (steg 16.3.432)?
export const jaktKrok: { ga: (s: State, p: Person, tk: Task, left: number) => { used: number; framme: boolean }; vag: (s: State, a: P, b: P) => boolean; hem: (s: State, p: Person, tk: Task) => boolean } = { ga: (_s, _p, _tk, left) => ({ used: left, framme: false }), vag: () => true, hem: () => false };

// ---------- djuret jägaren väljer ----------
const djurRad = (art: string) => (DJUR as Record<string, { sak: string; mat: number }>)[art]; // vad det fällda djuret är i förrådet, och hur många
// kan det som jägaren håller i kastas, och finns det skott till det (steg 15.1.133: också bågen och slungan med pilar och stenar)
const harKastvapen = (p: Person, tk: Task) => !!tk.tool && tk.tool in VAPEN && !!(VAPEN as Record<string, { kast?: unknown }>)[tk.tool].kast && ammoHar(p, tk.tool);
const kaninR = KANINER.narvR + KANINER.hopp * KANINER.hoppMax; // så långt bort smyger man på en kanin eller en fågel
const jaktROf = (d: Djur) => FLOCKARTER[d.art]?.tal.jaktR ?? kaninR; // ... och på ett djur av arten
// djuren inom R rutor som går att jaga, där de är när jägaren inte skrämmer dem. Rådjuren (steg 6.6.2) och vildsvinen fälls bara
// med kastvapnet och syns på längre håll. Bara de grupper som kan ha ett djur inom räckhåll räknas fram (kodgenomgången 3.10.25)
const jagas = (s: State, id: number) => kartStrider(s).some(g => g.djur?.some(d => d.id === id)); // någon annan är redan framme vid djuret
// Jägarens syn på djuren (steg 16.3.652): de djur som syns från en plats räknas en gång per slag och delas av dem som frågar därifrån.
// Djuren viker undan för dem som skrämmer dem, utom för den som frågar: svaret gäller därför så länge klockan, platsen och räckvidden
// är desamma, alla som skrämmer djuren står där de stod, och lika många av dem är den som frågar. Det gäller också bara så länge
// inget djur dött, flytt eller kastats på, inget bygge eller fällt träd ändrat marken och beståndet är detsamma
interface JaktSyn { nr: string; ref: unknown[]; pl: number[]; dj: Djur[] }
const jaktSyner = new WeakMap<State, { t: number; syner: JaktSyn[] }>();
export const SYNKOLL = { pa: false, fragor: 0, raknade: 0 }; // hur många frågor och hur många som räknades när pa är på (scenariot fyllminne)
const likaRad = (a: readonly unknown[], b: readonly unknown[]) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
export function djurenHar(s: State, p: Person, R: number, kast: boolean): Djur[] {
  const alla = skrammande(s), pl: number[] = [];
  let egen = 0;
  for (const q of alla) { if (q === p) egen = 1; pl.push(q.x, q.y); }
  const nr = `${p.x},${p.y},${R},${kast ? 1 : 0},${egen},${s.byggV ?? 0},${s.fallda ?? 0}`;
  const ref = [s.djurDoda, s.djurDoda?.length, s.djurFlykt, s.djurFlykt?.length, s.djurKast, s.djurKast?.length, s.faglarBorta, vattenNu(s), ...bestandNu(s)];
  let m = jaktSyner.get(s);
  if (!m || m.t !== s.now) jaktSyner.set(s, m = { t: s.now, syner: [] });
  const rakna = () => {
    const folk = egen ? alla.filter(q => q !== p) : alla, inom = (ut: number) => (gx: number, gy: number) => Math.hypot(gx - p.x, gy - p.y) < R + ut;
    const dj = [...djurOf(s, s.now, folk, inom(KANIN_UT)), ...faglarOf(s, s.now, folk, inom(FAGEL_UT)).filter(d => avst(d, p) < kaninR)];
    if (kast) for (const f of Object.values(FLOCKARTER)) dj.push(...flockOf(s, f, s.now, folk, inom(flockUt(f))));
    return dj.filter(d => avst(d, p) < R);
  };
  if (SYNKOLL.pa) SYNKOLL.fragor++;
  const har = m.syner.find(c => c.nr === nr && likaRad(c.ref, ref) && likaRad(c.pl, pl));
  if (har) return fragaKoll('jägarens syn', har.dj, rakna, true);
  if (SYNKOLL.pa) SYNKOLL.raknade++;
  const dj = rakna();
  m.syner.push({ nr, ref, pl, dj });
  return dj;
}
function villebrad(s: State, p: Person, tk: Task, R: number): Djur[] {
  const dj = djurenHar(s, p, R, harKastvapen(p, tk));
  const ryms = new Map<string, boolean>(); // bara det hen har plats för bredvid det hen redan bär (steg 16.3.432)
  const plats = (art: string) => { let r = ryms.get(art); if (r === undefined) { const rad = djurRad(art); ryms.set(art, r = rymsDjuret(s, p, tk, rad.sak, rad.mat)); } return r; };
  return dj.filter(d => plats(d.art) && !jagas(s, d.id));
}
// jägaren väljer bytet med högst värde (steg 10.2.37): det fällda djurets grundvärde, mindre ju längre bort det är, av dem inom R
// rutor (och artens jaktR) som det finns en väg till. Det heliga djuret jagas inte, utom i svält (steg 10.3.15). Samma fråga
// väljer gruppen hen går till när inget byte är nära: langt = också djuren för långt bort att smyga på (steg 16.3.431)
function bytet(s: State, p: Person, dj: Djur[], R: number, langt = false): Djur | undefined {
  let svalt: boolean | undefined; const v = new Map<Djur, number>(); // svälten räknas först när ett djur är nära nog: den som är på väg frågar varje steg
  for (const d of dj) {
    const dd = avst(d, p);
    if (dd >= (langt ? R : Math.min(R, jaktROf(d))) || heligtAvstar(s, p, d.art, svalt ??= farorNu(s).svalt)) continue;
    // det fällda djurets värde, ur artens rad i DJUR: en hare är DJUR.kanin.mat fällt vilt (steg 15.1.131)
    // faran (steg 15.1.223): ett djur som kan vända sig mot jägaren (anfall i FLOCKARTER) är mindre värt att jaga ju starkare det är
    // mot jägaren, i kvadrat, så att den svage (barnet, den gamle) sällan går mot vildsvinet. Ingen åldersgräns: det är kroppen
    const fl = FLOCKARTER[d.art], fara = fl?.tal.anfall ? fl.tal.anfall * (KAMPAR[d.art as KampeSortId].kropp!.styrka / Math.max(1, stat(p, 'styrka', s.now))) ** 2 : 0;
    const rad = djurRad(d.art), w = grundvarde(rad.sak) * rad.mat / (1 + dd / JAKT.bytesNara) * Math.max(0, 1 - JAKT.fara * fara);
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
// djuret just nu, eller inget om det är dött, borta eller redan jagat av någon annan; vid = där det var sist
const djuretNu = (s: State, id: number, vid: P): Djur | undefined => jagas(s, id) ? undefined : djuretDa(s, id, vid, s.now);
// djuret vid tiden t, eller inget om det är dött eller borta
function djuretDa(s: State, id: number, vid: P, t: number): Djur | undefined {
  const fl = flockArtAv(id), nara = (ut: number) => (gx: number, gy: number) => Math.hypot(gx - vid.x, gy - vid.y) < ut + JAKT.letaR;
  const dj = fl ? flockOf(s, fl, t, undefined, nara(flockUt(fl))) : arFagel(id) ? faglarOf(s, t, undefined, nara(FAGEL_UT)) : djurOf(s, t, undefined, nara(KANIN_UT));
  return dj.find(d => d.id === id);
}

// artens tal i jakten: hur långt djuret ser jägaren och hur svårt det är att träffa mot en kanin, och hur mycket det tål
const KANINTAL = { traff: 1, upptack: JAKT.hare, dod: JAKT.dod };
const byteTal = (m: Djur): typeof KANINTAL => FLOCKARTER[m.art] ? { ...KANINTAL, ...FLOCKARTER[m.art].tal } : arFagel(m.id) ? FAGEL : KANINTAL;

// ---------- avståndet där djuret ser jägaren ----------
const blastNu = (s: State) => Math.min(1, MOTVIND.bas + vaderNu(s).vind); // så mycket lukt vinden bär
// så långt (rutor) djuret ser jägaren: djurets skygghet, ljuset, terrängen där det står, snön, skrämseln, vinden (vm: vindMot) och
// jägarens smidighet och vana
export function seddPa(s: State, p: Person, m: Djur, vm: number, skr: boolean) {
  return (1 + MOTVIND.lukt * blastNu(s) * vm) * JAKT.upptack * (1 - JAKT.skygg / 2 + JAKT.skygg * (1 - dragOf(m.art, m.id).mod)) * (isLight(s.now) ? 1 : JAKT.natt)
    * byteTal(m).upptack * TERR[markslag(groundOf(s), tileOf(m.x, m.y))] * (1 + JAKT.sno * snoPaMarken(s) * (1 - doljISno(s, p))) * (skr ? JAKT.skramd : 1)
    / Math.max(0.3, 1 + JAKT.smid * (stat(p, 'smidighet', s.now) - 10) + JAKT.vana * (p.skill.jakt ?? 0));
}
// jägaren (a) och djuret (b) som kämpar med stridens regler (strid.ts): jägaren med vapnet v (kastat, eller det hen sticker eller
// griper med), och djuret med artens tal och det som gör det till ett byte
const vapenRad = (v: Vapen) => VAPEN[v] as (typeof VAPEN)[Vapen] & { kast?: { rack: number; mark?: true } };
const iNarheten = (v: Vapen): Vapen => vapenRad(v).kast?.mark ? 'hand' : v; // med stenar från marken griper man djuret
function jagarKampe(s: State, p: Person, v: Vapen) {
  const k = personKampe(s, p, 1, 0, p.x, p.y), am = vapnetsAmmo(v), pil = am && bastaBurna(p, am);
  const kv = toolsOf(s, v).some(t => t.hos === p.id) ? k.kv : undefined; // vapnets kvalitet, när det är det hen håller i
  return { ...k, vapen: v, reserv: (k.vapen !== v ? k.vapen : k.reserv ?? 'hand') as Vapen, kv, pil: pil || undefined, ammo: vapenRad(v).kast?.mark ? { ...k.ammo, [v]: 1 } : k.ammo, skold: undefined, skoldJarn: undefined, ledare: undefined };
}
function bytesKampe(s: State, m: Djur, kast: boolean, v: Vapen): Uppstallning['kampar'][number] {
  const drag = dragOf(m.art, m.id), tal = byteTal(m), k = djurKampe(m.art, 2, 1, m.x, m.y);
  return { ...k, fart: drag.snabbhet, st: { ...k.st, ...kroppAv(m.art, m.id) }, byte: { traff: tal.traff * (kast && vapenRad(v).kast?.mark ? JAKT.sten : 1), osedd: JAKT.smyg, flyr: JAKT.flyr, dod: Math.max(0.01, tal.dod - halsaOf(s, m.id).sar), skygg: 1 - (FLOCKARTER[m.art]?.tal.anfall ?? 0), latt: JAKT.latt, latthet: JAKT.latthet } };
}
// träffchanserna jägaren räknar med när hen väljer avståndet, som striden räknar dem
function jaktChanser(s: State, p: Person, m: Djur, v: Vapen) {
  const st = nyStrid({ avsikt: 'jaga', w: W, h: H, ...vadretIStriden(s), kampar: [jagarKampe(s, p, v), bytesKampe(s, m, true, v), bytesKampe(s, m, false, v)] }, 1), [a, b, nara] = st.kampar;
  const kv = vapenRad(v).kast!, nar = VAPEN[iNarheten(v)];
  // träffchansen med ett kast på avståndet d (osedd: kaninen har inte sett en), och nära utan att vara sedd
  const kastChans = (d: number, osedd: boolean) => { const l = d / kv.rack; return d > kv.rack ? 0 : chansMot(a, { ...b, overraskad: osedd ? 1 : undefined }, a.st.sikte!) * (1 - STRID.langt * l) * (1 - STRID.vind * st.vind * l) * (1 - STRID.dimma * st.dimma * l); };
  return { kv, nar, kastChans, narChans: chansMot(a, { ...nara, overraskad: 1 }, a.st.skicklighet) };
}

// ---------- försöket ----------
// försöket börjar: jägaren väljer djuret, vapnet, hur nära hen tänker gå och varifrån (tk.smyg). Svarar 0, −2 om hen i stället går
// mot ett djur längre bort eller letar, eller −1 om det inte finns något att leta efter
export function jaktForsok(s: State, p: Person, tk: Task): number {
  const dj = villebrad(s, p, tk, JAKT.letaR), m = bytet(s, p, dj, JAKT.letaR);
  if (!m) { // inget byte nära: jägaren går i vanlig fart till den grupp hen ser och helst jagar ...
    const n = bytet(s, p, dj, JAKT.letaR, true);
    // ... och ser hen ingen hen vill jaga har hen sett sig omkring där hen står utan något byte: hen minns området som tomt tills det vuxit
    // tillbaka, som samlaren (plockad, steg 9.2.56), och letar dit hen tror att kaninerna är (steg 3.10.3, 15.1.221)
    if (!n) { lookAround(s, p, p.x, p.y); plockad(s, p, 'jakt', p.x, p.y); }
    const sp = n ? freeNear(s, n.x, n.y) : letaPlats(s, p);
    if (!sp) return -1;
    tk.tx = sp.x; tk.ty = sp.y; tk.phase = 'go'; tk.leta = n ? 'grupp' : 'karta'; count(s, n ? 'jaktLetar' : 'jaktSoker');
    return -2;
  }
  tk.leta = undefined;
  count(s, 'jaktForsok'); gjort(s, p, 'jaktForsok');
  const v: Vapen = harKastvapen(p, tk) ? tk.tool as Vapen : 'sten', jakt = p.skill.jakt ?? 0, k = jaktChanser(s, p, m, v), skr = skramd(s, m.grupp);
  // vinden (steg 6.6.7): den som kan smyga i motvind går runt till motvindssidan och räknar med den; den som inte vet om vinden
  // tror att den inte spelar någon roll
  const mv = kn(p, 'motvind') >= MOTVIND.kand, luktar = MOTVIND.lukt * blastNu(s);
  if (mv) useK(p, 'motvind', s.now);
  const tror = seddPa(s, p, m, mv ? -1 : 0, skr) * (1 + (rnd(s, 'arbete', p) * 2 - 1) * JAKT.gissa * (1 - clamp(jakt / 20, 0, 1)));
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
// oavsett hur långa slagen är: ser det hen, eller är hen framme, avgörs försöket i en strid på kartan (angrepp)
function jaktSmyg(s: State, p: Person, tk: Task, left: number): number {
  const sm = tk.smyg!;
  if (s.now >= sm.koll - 1e-3) {
    const m = djuretNu(s, sm.id, { x: sm.dx, y: sm.dy });
    if (!m) { tk.smyg = undefined; return Math.min(left, 1); } // någon annan tog det, eller så är det borta
    const d = avst(p, m), sett = d <= seddPa(s, p, m, vindMot(vaderNu(s).rikt, p.x, p.y, m.x, m.y), !!sm.skramd);
    const flyttat = avst(m, { x: sm.dx, y: sm.dy }) > JAKT.foljR;
    if (sett || !sm.runt && (d <= sm.stopp || sm.framme && !flyttat)) { angrepp(s, p, tk, sm, m, sett); return 0; }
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
// jägaren är framme, eller djuret har sett hen: kastet, sticket eller greppet avgörs i en strid på kartan, där de står
function angrepp(s: State, p: Person, tk: Task, sm: Smyg, m: Djur, sett: boolean) {
  const kastar = !sm.nara, v = kastar ? sm.v as Vapen : iNarheten(sm.v as Vapen), h = halsaOf(s, m.id);
  tk.smyg = undefined; tk.tx = p.x; tk.ty = p.y; // jaktplatsen är där hen står nu
  if (sett) count(s, 'jaktSedd');
  // djuret kände lukten: jägaren lär sig lite om vinden (steg 6.6.7)
  const vm = vindMot(vaderNu(s).rikt, p.x, p.y, m.x, m.y);
  if (sett && vm > 0) {
    const fore = kn(p, 'motvind'), efter = learnK(p, 'motvind', MOTVIND.lar * blastNu(s) * vm, s.now);
    if (fore < MOTVIND.kand && efter >= MOTVIND.kand) { log(s, `${p.name} har lärt sig att smyga på djuren i motvind.`, 'skill', [p.id]); count(s, 'motvindLard'); }
  }
  const ting = toolsOf(s, v).find(t => t.hos === p.id)?.id;
  const g = kartStridBorja(s, 'jaga', [[p], []], 'på jakt', { typ: 'jakt', egen: true, p: p.id, djur: m.id, art: m.art, grupp: m.grupp, v, sett, sar: h.sar, ...(ting !== undefined ? { ting } : {}) }, [{ art: m.art, id: m.id, k: bytesKampe(s, m, kastar, v), blod: h.blod }]);
  const [a, b] = g.st.kampar;
  a.vant = sett ? JAKTSYN.siktaSett : kastar ? JAKTSYN.sikta + JAKTSYN.siktaSpann * rnd(s, 'arbete', p) : JAKTSYN.sticka;
  if (!sett) b.overraskad = JAKT.marker;
  tk.kast = { strid: g.id, till: s.now, hamta: [] };
  tk.until = Math.max(tk.until, s.now + JAKT.marker * SEC); // hen går inte ifrån det medan hen siktar
}
// jägarens kast så länge hen är kvar i sin jakt, annars inget
const kastAv = (s: State, g: KartStrid): { p: Person; tk: Task; kast: Jaktkast } | undefined => { const p = byId(s, Number(g.efter!.p)), tk = p?.task, kast = tk?.kast; return p && tk && kast?.strid === g.id ? { p, tk, kast } : undefined; };
// så långt djuret kan springa rakt åt hållet (dx, dy): till dess något är i vägen. En sträcka på noll är platsen där det står
function springerTill(s: State, fran: P, dx: number, dy: number): P {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.25)), vid = (i: number) => ({ x: fran.x + dx * i / n, y: fran.y + dy * i / n });
  let i = 0;
  while (i < n) { const q = vid(i + 1); if (!inMap(Math.floor(q.x), Math.floor(q.y)) || blocked(s, q.x, q.y)) break; i++; }
  return i ? vid(i) : vid(n);
}
// flocken skräms och flyr bort från jägaren när kastet landar eller djuret flyr, och då får jägaren smyga sig nära igen (steg
// 4.5.4.1). Djuret självt springer till den plats det har där flocken stannar (steg 16.3.518)
function flockenFlyr(s: State, g: KartStrid, t: number) {
  const e = g.efter!, [a, b] = g.st.kampar, id = Number(e.djur), grupp = Number(e.grupp), art = FLOCKARTER[b.djur!], L = Math.hypot(b.x - a.x, b.y - a.y);
  if (e.flytt) return;
  e.flytt = true;
  const ux = L > 0.01 ? (b.x - a.x) / L : 1, uy = L > 0.01 ? (b.y - a.y) / L : 0, bort = art ? art.tal.flyJakt : arFagel(id) ? FAGEL.bort : JAKT.fly; // rådjuret flyr längre (steg 6.6.2), fågeln flyger bort (steg 6.6.3)
  b.fly = springerTill(s, b, ux * bort, uy * bort); b.flyAndra = undefined;
  skram(s, grupp);
  // fåglarna flyger bort från kartan, alla inom FAGEL.bort rutor (steg 6.6.3)
  if (arFagel(id)) faglarFlygerBort(s, b.x, b.y, t);
  else {
    gruppFlyr(s, grupp, t, ux * bort, uy * bort, undefined, a);
    const f = s.djurFlykt?.at(-1), till = f && f.g === grupp && f.t === t && djuretDa(s, id, { x: b.x + f.dx, y: b.y + f.dy }, t);
    if (till) { b.flyAndra = [springerTill(s, b, till.x - b.x, till.y - b.y)]; b.fly = { x: till.x, y: till.y }; } // runt det som är i vägen, och finns ingen väg till dess det tar stopp
  }
  const k = kastAv(s, g); if (k) k.kast.till = t + JAKT.lugnSek * SEC;
}
// det första av varje slag som fälls står i loggen, och statistiken räknar arterna var för sig
const FALLT: Record<string, { rakna: string; gjort: string; forsta: string; text: (p: Person, v: string) => string; blod: number }> = {
  kanin: { rakna: 'jaktFangst', gjort: 'kanin', forsta: 'kaniner', text: p => `${p.name} fångade byns första hare och bar hem den hel.`, blod: 1 },
  fagel: { rakna: 'fagelFangst', gjort: 'fagel', forsta: 'fagel', text: p => `${p.name} fällde byns första fågel.`, blod: 1 },
  ...Object.fromEntries(Object.values(FLOCKARTER).map(f => [f.art, { rakna: `${f.art}Fangst`, gjort: f.art, forsta: f.art, text: (p: Person, v: string) => `${p.name} fällde byns första ${f.namn} med ${v}.`, blod: 2 }])),
};
// arterna jakten fäller, som bilden visar här (ui/jakt.ts): de andra djuren i striderna, vargarna och björnen, har sin egen bild
export const arVilt = (art: string) => art in FALLT;
// en rad i stridens logg: det som händer i världen i samma ögonblick
function jaktRad(s: State, g: KartStrid, r: StridRad) {
  const e = g.efter!, [a, b] = g.st.kampar, id = Number(e.djur), p = byId(s, a.pid!), k = kastAv(s, g), t = g.t0 + r.t * SEC, kastad = !!r.kast;
  if (!p) return;
  if (r.sl) { // kastet, skottet, sticket eller greppet
    if (kastad) { count(s, 'jaktKast'); gjort(s, p, 'kast'); if (r.h === 'traff') gjort(s, p, 'kastTraff'); } else count(s, 'jaktSmyg');
    // stacket sliter spjutet, och skottet bågen och slungan; det kastade spjutet slits när det landar (kastat i strid.ts)
    if (k?.tk.tool && (kastad ? !!vapnetsAmmo(k.tk.tool) : r.h === 'traff') && wearTool(s, p, k.tk.tool, rnd(s, 'arbete', p) * KAST.slit)) k.tk.tool = undefined;
    flockenFlyr(s, g, t);
  }
  if (r.kast && r.v && k) {
    if (r.ner === 'borta' && !vapenRad(r.v).kast?.mark && forstaGang(s, 'spjutBorta')) log(s, `${p.name} kastade ${VAPEN[r.v].namn.toLowerCase()} på jakten och hittade det aldrig igen.`, 'world', [p.id]);
    if (vapenRad(r.v).kast?.mark) e.sten = r.ner === 'borta' ? 'borta' : 'ligger';
  }
  if (r.a === b.id && r.h === 'flykt') flockenFlyr(s, g, t);
  else if (r.a === b.id && r.h === 'vander') blirStrid(s, g, p, t);
  else if (r.b === b.id && r.h === 'traff' && b.lage !== 'dod') { count(s, 'jaktSkadad'); satDjurHalsa(s, id, Math.max(0.01, b.blod), Number(e.sar) + b.skador.reduce((x, w) => x + w.g, 0)); } // det springer skadat
  else if (r.a === b.id && (r.h === 'dod' || r.h === 'nere') && !halsaOf(s, id).dod) { // djuret faller där det är, och ligger där tills någon tar upp det
    const f = FALLT[b.djur!], rad = djurRad(b.djur!), hand = g.st.logg.some(q => q.h === 'grepp'), kast = g.st.logg.some(q => q.kast && q.b === b.id && q.h === 'traff');
    count(s, f.rakna); gjort(s, p, f.gjort);
    if (hand) tecken(s, p, 'jakt'); // en hare med bara händerna: det oförklarliga (steg 4.1.2.1)
    dodaDjur(s, id); // djuret är borta ur gruppen, och beståndet minskar (steg 15.1.200)
    djurDodat(s, [p], rad.sak, { now: t }); // den som drar åt Värna (steg 16.3.322)
    if (forstaGang(s, f.forsta)) log(s, f.text(p, VAPEN[String(e.v) as Vapen].namn.toLowerCase()), 'world', [p.id]);
    blodas(s, b.x, b.y, 'jakt', f.blod);
    ova(s, p, kast ? 'traff' : 'narstrid', SLAGSMAL.jakt); // träffsäkerheten eller närstriden (strid.ts)
    if (hand && rnd(s, 'arbete', p) < JAKT.bett) { count(s, 'jaktBett'); skada(s, p, rnd(s, 'arbete', p) < 0.5 ? 'handH' : 'handV', 'bett', JAKT.bettGrad, 'jakt', 'när hen grep ett djur'); }
    lamnaFallt(s, rad.sak, rad.mat, b.x, b.y);
    if (k) { const h = narmasteHog(s, rad.sak, b); k.kast.till = t; if (h) k.kast.hamta.push({ k: rad.sak, n: rad.mat, x: h.x, y: h.y, byte: true }); }
  }
}
// högen av slaget k närmast (x, y), där något just föll: det som inte får plats på rutan läggs på en intill
const narmasteHog = (s: State, k: string, at: P) => { const d = (h: P) => Math.hypot(h.x + 0.5 - at.x, h.y + 0.5 - at.y); return stacksOf(s).filter(h => h.k === k && h.n >= 1 && d(h) < 6).sort((x, y) => d(x) - d(y))[0]; };
// kastet är avgjort: jägaren går och hämtar det kastade och det fällda djuret, och tiden som gått sedan dess räknas i nästa slag
function jaktSlut(s: State, g: KartStrid) {
  const e = g.efter!, k = kastAv(s, g);
  if (!k) return;
  const { tk, kast } = k, slut = g.t0 + g.st.t * SEC, t = tingOf(s).find(q => q.id === e.ting), rad = g.st.logg.find(r => r.kast && r.nx !== undefined);
  kast.strid = undefined;
  if (e.ting !== undefined && !t) tk.tool = undefined; // spjutet är borta eller gick sönder
  else if (t && t.x !== undefined && t.hos === undefined) { tk.tool = undefined; kast.hamta.unshift({ k: t.k, n: 1, x: t.x, y: t.y!, ting: t.id }); }
  if (e.sten === 'borta') kast.till = Math.max(kast.till, slut + JAKT.stenSek * SEC); // hen letar upp en ny
  else if (e.sten && rad) { const h = narmasteHog(s, String(rad.v), { x: rad.nx!, y: rad.ny! }); if (h) kast.hamta.unshift({ k: h.k, n: 1, x: h.x, y: h.y }); }
  if (kast.hamta.length) tk.until = Math.max(tk.until, slut + JAKT.hamtaSek * SEC);
  tk.vant = (tk.vant ?? 0) + Math.max(0, s.now - slut) / SEC;
}
STRIDSLAG.jakt = {
  arbete: 'jakt', orsak: 'jakt', text: 'av ett kast på jakten', // den som stod i vägen
  kampe: (s, p, e) => { const k = jagarKampe(s, p, String(e.v) as Vapen); return { vapen: k.vapen, reserv: k.reserv, kv: k.kv, pil: k.pil, ammo: k.ammo, skold: undefined, skoldJarn: undefined, ledare: undefined }; },
  rad: (s, g, r) => jaktRad(s, g as KartStrid, r),
};
EFTER.jakt = (s, _e, _v, g) => jaktSlut(s, g as KartStrid);
// ligger det fortfarande kvar där? Någon annan kan ha burit in det
const ligger = (s: State, m: Jaktkast['hamta'][number]) => m.ting !== undefined ? tingOf(s).find(t => t.id === m.ting && t.hos === undefined && t.lass === undefined && t.x === m.x && t.y === m.y && tingNas(s, t)) : stacksOf(s).find(h => h.k === m.k && h.x === m.x && h.y === m.y && h.n >= m.n && garAttNa(s, h.x, h.y));
// jägaren tar upp det: spjutet i handen, stenen till nästa kast och djuret i bördan (det som är för tungt styckas där)
function taUpp(s: State, p: Person, tk: Task, m: Jaktkast['hamta'][number]) {
  const t = m.ting !== undefined ? tingOf(s).find(q => q.id === m.ting) : undefined;
  if (t) { t.hos = p.id; t.x = t.y = undefined; tk.tool = t.k; return; }
  minska(s, stacksOf(s).find(q => q.k === m.k && q.x === m.x && q.y === m.y)!, m.n);
  s.stackar = stacksOf(s).filter(q => q.n > 1e-6); changed(s);
  if (!m.byte) return;
  if (m.k === carryKind(tk.act)) tk.carry += m.n;
  else { tk.items = { ...(tk.items ?? {}), [m.k]: (tk.items?.[m.k] ?? 0) + m.n }; styckaFallt(s, p, tk, m.k); }
}
// det som följer på kastet, i högst left sekunder; svarar tiden det tog. Medan striden pågår räknar den tiden (kartStridSteg)
function kastSteg(s: State, p: Person, tk: Task, left: number): number {
  const kast = tk.kast!, m = kast.hamta[0];
  if (kast.strid !== undefined) { if (!kartStrider(s).some(g => g.id === kast.strid)) tk.kast = undefined; return left; }
  if (m) {
    if (!ligger(s, m)) { kast.hamta.shift(); kast.plock = undefined; return 0; }
    if (kast.plock === undefined) {
      const q = freeNear(s, m.x + 0.5, m.y + 0.5);
      if (tk.path === undefined && avst(p, q) > 0.5 && !jaktKrok.vag(s, p, q)) { kast.hamta.shift(); return 0; } // ingen väg dit: det ligger kvar
      tk.tx = q.x; tk.ty = q.y;
      const w = jaktKrok.ga(s, p, tk, left);
      if (w.framme) kast.plock = JAKTSYN.plocka;
      return Math.max(w.used, 1e-3);
    }
    const tid = Math.min(left, kast.plock);
    kast.plock -= tid;
    if (kast.plock <= 1e-6) { taUpp(s, p, tk, m); kast.hamta.shift(); kast.plock = undefined; }
    return Math.max(tid, 1e-3);
  }
  const kvar = (kast.till - s.now) / SEC;
  if (kvar > 1e-6 && !jaktKrok.hem(s, p, tk)) return Math.min(left, kvar); // står stilla och väntar, om hen inte går hem med det hen har
  tk.kast = undefined; tk.tx = p.x; tk.ty = p.y;
  return 0;
}
// jakten under dtSec sekunder fram till nu: försök efter försök tills jägaren går hem med bytet, går vidare för att leta eller inte har
// något att leta efter (den som då bär ett byte går hem). Tiden går i den ordning det händer
export function jaktSteg(s: State, p: Person, tk: Task, dtSec: number) {
  const slut = s.now;
  let left = dtSec;
  s.now = slut - left * SEC;
  if (tk.smyg && (tk.smyg.koll - s.now) / SEC < -1) tk.smyg = undefined; // jägaren gick ifrån försöket (något annat kom emellan): börja om
  while (left > 1e-6 && p.task === tk && tk.phase === 'do') {
    s.now = slut - left * SEC;
    if (tk.kast) left -= kastSteg(s, p, tk, left);
    else if (tk.smyg) left -= jaktSmyg(s, p, tk, left);
    else if (tk.styckTill && tk.styckTill > s.now) left -= Math.min(left, Math.max(1e-3, (tk.styckTill - s.now) / SEC)); // styckar bytet
    else if (jaktKrok.hem(s, p, tk)) break;
    else if (jaktForsok(s, p, tk) < 0) { if (tk.phase === 'do' && harUtbyte(tk)) tk.until = s.now; break; } // inget djur nära: hen går dit det finns djur eller letar vidare
  }
  s.now = slut;
}
// ---------- vildsvinet som vänder sig mot jägaren (steg 10.10.4) ----------
// Vildsvinet flyr oftast, men det som märkt jägaren eller blivit skadat vänder sig ibland mot hen (anfall på artens rad i
// FLOCKARTER, Byte.skygg). Då är det ingen jakt längre utan en strid som alla andra, mellan jägaren och djuret där de står, med
// djurets kropp ur KAMPAR och betarna. Ett vildsvin som fälls i striden styckas och bärs hem av jägaren som står kvar; annars
// springer det skadat sin väg
function blirStrid(s: State, g: KartStrid, p: Person, t: number) {
  const e = g.efter!, art = FLOCKARTER[String(e.art)];
  flockenFlyr(s, g, t);
  g.efter = { typ: art.art, egen: true, djur: e.djur, sar: e.sar };
  g.orsak = `Anfölls av ett ${art.namn}`; g.st.avsikt = 'doda';
  Object.assign(g.st.kampar[0], djurSpel(s, p));
  stridRaknas(s, g); count(s, `${art.art}Anfall`); count(s, 'djurStrid');
}
STRIDSLAG.vildsvin = { orsak: 'jakt', text: 'i en strid med ett vildsvin', blodigt: true, dod: s => count(s, 'dodVildsvin'), kampe: djurSpel }; // det som står på spel (steg 16.3.184)
function vildsvinSlut(s: State, efter: Efter, g: KartStrid) {
  const id = Number(efter.djur), st = g.st, vk = st.kampar.find(k => k.djur === 'vildsvin'), falld = vk?.lage === 'dod';
  const alla = st.kampar.filter(k => k.pid !== undefined).map(k => byId(s, k.pid!)).filter((q): q is Person => !!q), folk = alla.filter(alive);
  count(s, 'vildsvinStrid');
  if (falld) { dodaDjur(s, id); djurDodat(s, alla, DJUR.vildsvin.sak); count(s, 'vildsvinFangst'); count(s, 'vildsvinIStrid'); }
  else if (vk) satDjurHalsa(s, id, vk.blod, Number(efter.sar ?? 0) + vk.skador.reduce((a, w) => a + w.g, 0));
  let bar = false;
  for (const q of folk) {
    const k = st.kampar.find(o => o.pid === q.id)!;
    efterKampen(s, q, st, k, undefined, falld ? 'falldeVildsvin' : 'anfollsVildsvin', falld);
    const tid = SLAGSMAL.minst * SEC;
    if (falld && !bar && k.lage === 'strid') { // den första som står kvar styckar det och bär hem det första stycket
      gjort(s, q, 'vildsvin');
      if (forstaGang(s, 'vildsvin')) log(s, `${q.name} fällde byns första vildsvin, när det vände sig mot ${honom(q)}.`, 'world', [q.id]);
      const t: Task = { act: 'jakt', phase: 'do', tx: q.x, ty: q.y, until: s.now + tid, valt: s.now, carry: 0, items: { vildsvin: 1 }, why: 'Bär hem ett fällt vildsvin' };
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
