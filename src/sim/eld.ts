// Ur den långa kodkartan (steg 16.1.47):
// Elden: bränsle, att tända, glöd, värme, eldstäder och tändsätt. Balanstalen (eldens styrka och värme, vad var och en
// vill ha på den, att tända och fylla på, insamlingens takt) står i blocket `ELD` överst i filen. `eldarOf(s)` ger alla
// (den första först), `eldById(s, id)` (ingen id = den första), `eldXY(s, f)` platsen och `brinnerNara(s, x, y, r)`
// (vargarna, varg.ts). Funktionerna som rör en eld tar den som sista argument med den första som standard (`canLight`,
// `tryLight`, `addFuel`, `takeCoal`, `fireHeat`, `heatRadius`, `emberOn`, `eldFaktor`). Att flytta elden är raden
// `flyttaeld` (`flyttaEldVal` i eldflytt.ts).
import { iTjanst } from './tjanst';
import { antal, gen, spelTid } from './ord';
import { stationsVarme } from './stationseld';
import { han } from './ord';
import { tal } from './ord';
import { allaBarn } from './uppvaxt';
import { kronikaBer, personFalt } from './berattelser';
import { avFamiljen, addTo, amountOf, type Uttag, avbryt, fetchSpot, iBordan, iHelaForradet, ownsAmount, takeLimit, use, put, villageAmount } from './lager';
import { type Materialslag, type TandRoll, agarensAv, foretagKo, foretagSaknar, materialBuffert, tandBuffert, tandRad, tandRoll, tandSlag } from './forradsmal';
import { utanforKretsen, Behov, getable, takeMaterial } from './behov';
import { Del, addDel } from './egendom';
import { coldOf, hardVinter, temperature, vaderNu, VADER } from './vader';
import { MOTGANG } from './motgang';
import { blocked, isWall, roomAt } from './byggnad';
import { garTill } from './nabar';
import { ligger } from './sjukdom';
import { ALDER, BEDRIFT, KROPP, ageOf, alive, count, forstaGang, gjort, living, log, minnasFor, stat, upptagen } from './folk';
import { allaTing, nTools, wearTool } from './agande';
import { kroppFart } from './gang';
import { SAKER, bransleOf, bransleSlag, branslePer } from './saker';
import { halsa } from './halsa';
import { eldPlats } from './karta';
import { MARK, groundOf, tileOf } from './mark';
import { BAR, VAG, isSoil } from './vag';
import { hageAt } from './hage';
import { angAt } from './slatter';
import { arBuske, grenFaktor } from './buskar';
import { moodOf } from './humor';
import { duty } from './seder';
import { clamp, rnd } from './slump';
import { BLOTVED, torrVed } from './blotved';
import { ARSTID, ageIndex, iIstiden, isLight } from './tid';
import { ACTS, type Act } from './handlingar';
import { ovaArbete } from './kunna';
import { ELDARBETEN } from './eldarbeten';
const ACT_NAMN = (a: Act) => ACTS[a].namn;
import { DAY, Fire, FireLog, HEARTHS, HOUR, HOUR_S, IGNITERS, Person, SEC, State, T, Task, W, H } from './typer';
import { balans } from './balans';
import { vedPerEld, BRASA, brasaStenMal, stenOver } from './brasor';
import { iVattnetNu } from './sjo';
import { byggVantar } from './bygg';
import type { LetaKo } from './projekt';

// ---------- balanstal (regel 8) ----------
// Elden: hur stark den är, vad var och en vill ha på den, hur den tänds och fylls på, och hur tändmaterial, stenar och flinta
// samlas. Mängder är i förrådets enheter (ved), tider i timmar och dygn (år i spelet). Hur mycket hö och grenar byn vill ha
// i förrådet står i TROSKEL (forradsmal.ts), eldstädernas bränsle och tänddonens chans i HEARTHS och IGNITERS (typer.ts)
export const ELD = balans('eld', {
  // styrkan och värmen
  styrkaFaktor: 1.4, styrkaMin: 0.15, // styrkan är bränslet delat med eldstadens max gånger Faktor, minst Min (1 = full eld)
  radieMin: 0.5, radieStyrka: 0.5, // värmen når Min + Styrka gånger styrkan av eldstadens radie
  glodTim: 12, // glöden lever så här länge efter att elden slocknat (timmar, steg 6.3.2)
  kolMin: 1, kolSpann: 4, // glöden lämnar efter sig Min till Min + Spann - 1 kol ...
  kolDygn: 3, // ... som ligger så här länge (dygn)
  // vad var och en vill ha på elden (fireWish): det högsta av
  onskaFryser: 1.2, onskaKyla: 2.4, // egen köld: (1 - värmen) gånger Fryser plus kylan ute gånger Kyla
  onskaEmpati: 10, onskaGemBas: 0.6, onskaGem: 0.4, // att andra fryser: byns frysande gånger empatin delad med Empati gånger (Bas + Sammanhållning gånger seden)
  trivsDag: 0.12, trivsNatt: 0.55, trivsMood: 1.5, trivsMin: 0.4, // en trivsam eld, mest i mörkret och för den som mår dåligt
  vidR: 4, // den som är så här många rutor från elden, eller på väg dit, sitter vid den (den trivsamma elden räknas bara från dem, steg 6.3.1)
  forstaEld: 0.3, forstaBas: 0.6, forstaNyfiken: 25, // byn har aldrig haft eld: den nyfikna vill ha en
  fryserAndel: 0.25, // kylan är en fara när fler än så här stor andel fryser (kallt)
  byFryser: 0.6, // en invånare vars värme är under detta räknas som frysande när byns köld räknas
  // fylla på
  hamtaMin: 0.5, // minst så mycket ved måste finnas (i byn och hos den som hämtar) för att någon ska hämta
  hamtaTim: 1, // den som hämtar ved har en timme på sig
  fyllMarg: 2, fyllPlus: 0.2, // någon hämtar ved när hens önskan är över bränslet gånger Marg plus Plus
  valjPlikt: 0.4, valjAvstand: 25, // poängen att hämta (eldaVal): önskan över bränslet gånger (Plikt + pliktkänslan), minus avståndet delat med Avstand
  // tända
  ring: 6, // stenar i ringen runt eldplatsen
  tandBransle: 2, // bränsle som läggs i när elden tänds
  hamtaForsok: 3, // till så många försök bär den som tänder tändmaterialet från förrådet (steg 11.1.75)
  tandVedMin: 1, // minst så mycket bränsle krävs för att tända
  tandVill: 0.1, tandKandidat: 0.05, // någon tänder när byns önskan är över Vill gånger eldstadens max; den som tänder har själv över Kandidat
  tandTim: 3, // den som ska tända har tre timmar på sig
  arbeteMarg: 0.5, // arbetet vid elden lägger på ved först när bränslet är under så stor del av det arbetet behöver (ELDARBETEN)
  tandBas: 0.5, tandSkill: 20, tandInt: 40, // chansen att lyckas: tänddonets gånger (Bas + hantverket / Skill + intelligensen / Int) ...
  tandKol: 1.5, // ... gånger Kol på en gammal kolhög och gånger tidsåldern; ett misslyckat försök gör inte nästa lättare (steg 16.3.139)
  naverChans: 1.5, // en näver i stället för höet gör chansen att lyckas så många gånger större (steg 6.3.3)
  flintSprack: 0.004, // chansen att det som slår eller slås mot (IGNITERS.slar) spricker vid ett misslyckat försök
  tandGlad: 0.15, tandGladDygn: 0.5, // glädjen över att tända elden och hur länge den varar (dygn)
  stenNara: 1, stenNaraDel: 3, // ... gånger Nara dit stenarna ligger inom så många rutor ...
  stenMedel: 3, stenMedelDel: 1.5, // ... Del inom så många ...
  stenAnnars: 0.4, // ... och annars
  flintaStenar: 2, flintaSand: 1, // över Stenar är det vid stenarna (och platsen läggs på minnet), över Sand i sanden vid stranden
});

// ---------- eldarna (steg 4.5.6.8) ----------
// Lägereldarna är ett register: den första (s.fire) och de som byggts till (s.eldar, brasor.ts). Alla är samma sak: samma
// stenring, bild, värme, tändning, påfyllning, glöd, kolhög och flik. Det enda som skiljer är att byns mitt (eldPlats i
// karta.ts: lägret, byns gräns, fälten) räknas från den första, och att den första kan flyttas (eldflytt.ts).
// Funktionerna här tar en eld f, och den första när ingen anges. En lägereld till har sitt nummer i id (task.ref för den som
// eldar, tänder eller hämtar kol vid den); den första har inget.
export function newFire(): Fire {
  return { hearth: 'lagereld', fuel: 0, lit: false, burned: 0, totalBurned: 0, litSec: 0, lightings: 0, outs: 0, tries: 0, tryTotal: 0, tryProg: 0, fills: {}, log: [] };
}
// alla lägereldar, den första först. Utan fler eldar en lista med bara den första, sparad per by (regel 4: två byar delar
// aldrig samma lista)
const ensam = new WeakMap<State, Fire[]>();
export const eldarOf = (s: State): Fire[] => { if (s.eldar?.length) return [s.fire, ...s.eldar]; let e = ensam.get(s); if (!e) ensam.set(s, e = [s.fire]); e[0] = s.fire; e.length = 1; return e; };
// lägerelden med numret id (den första när id saknas); undefined om den tagits isär
export const eldById = (s: State, id?: number) => id === undefined ? s.fire : s.eldar?.find(f => f.id === id);
// var elden står (rutan)
export const eldXY = (s: State, f: Fire) => f === s.fire ? eldPlats(s) : f.at!;
// elden i en mening: den första är "elden", de andra "en lägereld"
const eldOrd = (s: State, f: Fire, bestamd = 'elden') => f === s.fire ? bestamd : 'en lägereld';
// en lägereld brinner inom r rutor från (x, y) (vargarna håller sig undan, varg.ts)
export const brinnerNara = (s: State, x: number, y: number, r: number) => eldarOf(s).some(f => { const e = eldXY(s, f); return f.lit && Math.hypot(x - e.x - 0.5, y - e.y - 0.5) < r; });

// ---------- eld ----------
export const hearthOf = (f: Fire) => HEARTHS.find(h => h.id === f.hearth) ?? HEARTHS[0];
// det bästa tänddon byn har (IGNITERS står från det sämsta till det bästa): ett redskap räknas när ett finns, även slitet, och
// tänds bara av den som kan tekniken (p; utan p: någon i byn) (steg 10.6.13)
const kanTeknik = (p: Person, id: string) => (p.tek?.[id] ?? 0) >= 1;
export const igniterOf = (s: State, p?: Person) => {
  for (let i = IGNITERS.length - 1; i >= 0; i--) {
    const ig = IGNITERS[i];
    // flintan räknas som resten av tändningen (canLight): för p det hen kan få tag på (getable, med det hen bär dit, steg 11.1.75), annars byns
    const har = (k: string) => p ? getable(s, p, k) : amountOf(s, k);
    if (!SAKER[ig.id]?.redskap) { if (har(ig.id) >= 1) return ig; continue; }
    if (ig.med && har(ig.med) < 1) continue; // eldstålet utan flinta att slå mot (steg 12.2.12)
    if (nTools(s, ig.id) >= 1 && (p ? kanTeknik(p, ig.tek ?? ig.id) : living(s).some(q => kanTeknik(q, ig.tek ?? ig.id)))) return ig;
  }
  return undefined;
};
// timmarna tills en eld behöver tändas med materialet k (steg 16.3.604): bränslet i eldarna som brinner och i förrådet delat med det de
// bränner, och glöden efter dem. 0 när ingen eld brinner eller glöder, Infinity när byn tänder med något annat
export function tandTim(s: State, k: string) {
  const ig = igniterOf(s), brinner = eldarOf(s).filter(f => f.lit);
  if (ig && ig.id !== k && ig.med !== k) return Infinity;
  if (!brinner.length) return eldarOf(s).reduce((t, f) => emberOn(s, f) ? Math.max(t, (f.emberUntil! - s.now) / HOUR) : t, 0);
  return (fuelStock(s) + brinner.reduce((n, f) => n + f.fuel, 0)) / brinner.reduce((n, f) => n + hearthOf(f).burn, 0) + ELD.glodTim;
}
// bränsle i förrådet räknat i ved: varje sak med fältet bransle i SAKER, gånger det den värmer (steg 16.3.122: ved, grenar och
// torven). n = mängden av varje slag (hela förrådet, det byn äger eller det en person äger)
const bransle = (n: (k: string) => number) => { let v = 0; for (const k of bransleSlag()) v += n(k) * bransleOf(k); return v; };
export const fuelStock = (s: State) => bransle(k => amountOf(s, k));
// bufferten per jag (steg 16.3.91, "Förråden"), som maten (bynsMatAndel och familjMatDygn i behov.ts): hur stor del av bränslet
// i förrådet som är byns (en tom by räknas som byns) ...
export function bynsVedAndel(s: State) { const all = fuelStock(s); return all > 0 ? iHelaForradet(() => bransle(k => villageAmount(s, k))) / all : 1; }
// ... och hur många dygn bränslet familjen fam äger räcker dess del av det elden bränner (familjens del av invånarna)
export function familjVedDygn(s: State, fam: readonly Person[]) {
  const per = vedPerDygn(s) * fam.length / Math.max(1, living(s).length);
  return per > 0 ? iHelaForradet(() => fam.reduce((a, q) => a + bransle(k => ownsAmount(s, q, k)), 0)) / per : 0;
}
// ... och hur många dygn p själv har bränsle (egnaMatDygn i behov.ts): det hen får elda med (fuelFor) och det de andra i familjen
// äger, mot p:s del av det elden bränner
export function egnaVedDygn(s: State, p: Person) {
  const per = vedPerDygn(s) / Math.max(1, living(s).length);
  if (per <= 0) return 0;
  return iHelaForradet(() => fuelFor(s, p) + utanforKretsen(s, p, q => bransle(k => ownsAmount(s, q, k)))) / per;
}
// Elden ägs av hela byn, men veden följer ägandet: man eldar med byns, sin egen och familjens, samma fråga som maten (takeLimit i lager.ts,
// steg 16.3.614). fran = den man stjäl av (behov.ts)
// bränslet p får elda med, räknat i ved
export const fuelFor = (s: State, p: Person, fran?: number) => bransle(k => takeLimit(s, k, p, fran) + (fran !== undefined ? 0 : iBordan(p, k))); // med det hen bär dit
// ta bränsle ur förrådet (steg 16.3.122: ordningen ur fälten i SAKER): det av tändmaterialet som är över tändningens buffert först
// (grenarna, steg 12.1.52), sedan i bränslets ordning (bransleSlag: det torra före det blöta, och det som värmer mest först), i hela
// saker utom det sista av en sliten hög; ger hur mycket som togs, räknat i ved. p = den som tar det: byns först, sedan sitt eget
// och familjens (egendom.ts), som är en gåva. ag får vems bränslet var, räknat i ved; tog får det som togs per sort i hela saker och vems det var, så att det
// som blir över går tillbaka som samma saker (steg 12.1.215). Bördans blöta del (task.blotVed) är den blöta veden (steg 7.3.4: torr
// ved tas först) och det blöta bränslet, av allt som togs
export type Tog = Record<string, { n: number; ag: Del }>;
const minns = (tog: Tog | undefined, k: string, n: number, d: Del | undefined) => { if (!tog || n <= 0) return; const r = tog[k] ??= { n: 0, ag: {} }; r.n += n; addDel(r.ag, d); };
// så mycket av bränslet k som tas först, när det är tändmaterial: det som är över tändningens buffert, högst det som behövs (n i ved)
const tandOver = (s: State, k: string, har: number, n: number) => arTand(k) ? Math.min(Math.max(0, Math.floor(har + 1e-9) - Math.ceil(tandBuffert(s, k) - 1e-9)), Math.floor(n / bransleOf(k) + 1e-9)) : 0;
export function takeFuel(s: State, n0: number, p?: Person, ag?: Del, fran?: number, tog?: Tog) {
  const har = (k: string) => takeLimit(s, k, p, fran) + (fran !== undefined ? 0 : iBordan(p, k));
  let n = n0, tot = 0, blot = 0;
  const ta = (k: string, m: number) => {
    if (m <= 1e-9) return;
    const v = bransleOf(k), ut: Uttag = { blot: 0 }, d = use(s, p, k, m, true, fran, ut);
    if (p && fran === undefined) avFamiljen(s, p, k, d);
    if (ag) addDel(ag, d, v);
    minns(tog, k, m, d);
    n -= m * v; tot += m * v; blot += (SAKER[k]!.blot ? m : ut.blot) * v; // den blöta veden räknas i uttaget (lager.ts), det blöta bränslet helt
  };
  for (const k of bransleSlag()) ta(k, tandOver(s, k, har(k), n));
  for (const k of bransleSlag()) if (n > 1e-9) ta(k, Math.min(har(k), Math.ceil(n / bransleOf(k) - 1e-9)));
  if (p?.task) p.task.blotVed = tot > 0 ? Math.min(1, blot / tot) : 0;
  return tot;
}
// det bränsle som bärs till en eld som ska tändas, för n (i ved) av det har ger: i hela saker och i bränslets ordning (bransleSlag);
// tändmaterialet över bufferten tas inte först här, för grenarna bärs redan till tändningen
function bransleAv(har: (k: string) => number, n: number) {
  const av: Record<string, number> = {};
  for (const k of bransleSlag()) if (n > 1e-9) { const m = Math.min(Math.floor(har(k) + 1e-9), Math.ceil(n / bransleOf(k) - 1e-9)); if (m > 0) { av[k] = m; n -= m * bransleOf(k); } }
  return av;
}
// bränsle som inte fick plats går tillbaka till förrådet: hela vedträn som ved och resten som de hela grenar det räcker till
// (steg 12.1.52: förut blev allt grenar, ett vedträ två och en halv gren, och grenarna växte långt över taket): det torra bränsle
// som värmer mest i hela saker, och resten i det som värmer minst (fälten i SAKER, steg 16.3.122).
// Minns bördan vad som togs (tog, steg 12.1.215), går det tillbaka som samma hela saker till samma ägare, det största först
const varde = bransleOf;
export function giveBack(s: State, n: number, tog?: Tog) {
  if (!tog) {
    const torr = bransleSlag().filter(k => !SAKER[k]!.blot), hog = torr[0], lag = torr[torr.length - 1];
    if (!hog) return;
    const v = Math.floor(n / varde(hog) + 1e-9), g = Math.floor((n - v * varde(hog)) / varde(lag) + 1e-9);
    if (v > 0) addTo(s, hog, v); if (g > 0) addTo(s, lag, g); return;
  }
  let kvar = n;
  for (const k of Object.keys(tog).sort((a, b) => varde(b) - varde(a) || (a < b ? -1 : 1))) {
    const r = tog[k], m = Math.min(Math.floor(r.n + 1e-9), Math.floor(kvar / varde(k) + 1e-9));
    if (m <= 0) continue;
    const f = m / r.n, ag: Del = {};
    for (const o in r.ag) { ag[o] = r.ag[o] * f; r.ag[o] -= ag[o]; }
    put(s, k, m, ag); r.n -= m; kvar -= m * varde(k);
  }
}
function fireLog(s: State, e: Omit<FireLog, 't'>, f = s.fire) { f.log.push({ t: s.now, ...e }); if (f.log.length > 80) f.log.splice(0, f.log.length - 80); }
export const emberOn = (s: State, f = s.fire) => !f.lit && f.emberUntil !== undefined && f.emberUntil > s.now;
// eldens styrka 0–1 efter hur mycket ved som brinner
export const eldStyrka = (fuel: number, h = HEARTHS[0]) => clamp(fuel / h.maxFuel * ELD.styrkaFaktor, ELD.styrkaMin, 1);
export function fireHeat(s: State, f = s.fire) { return f.lit ? eldStyrka(f.fuel, hearthOf(f)) : 0; }
// hur långt värmen når från elden f med styrkan I (efter dess egen eldstad: lägereld, stenring eller härd)
export const radieAv = (I: number, f: Fire) => hearthOf(f).radius * (ELD.radieMin + ELD.radieStyrka * I);
export function heatRadius(s: State, f = s.fire) { return radieAv(fireHeat(s, f), f); }
const varmeFran = (I: number, r: number, fx: number, fy: number, x: number, y: number) => { const d = Math.hypot(x - fx, y - fy); return d >= r ? 0 : I * (1 - d / r); };
// värmen på platsen: från den lägereld som värmer mest där (steg 2.9.1)
export function heatAt(s: State, x: number, y: number) {
  let v = s.stationer?.length ? stationsVarme(s, x, y) : 0; // örtkökets eld värmer lite (stationseld.ts, steg 10.2.86)
  for (const f of eldarOf(s)) { const I = fireHeat(s, f); if (I) { const e = eldXY(s, f); v = Math.max(v, varmeFran(I, radieAv(I, f), e.x + 0.5, e.y + 0.5, x, y)); } }
  return v;
}
// eldstaden för den eld som värmer mest på platsen (steg 10.2.109): härdens välbehag gäller den som sitter vid en härd.
// Värms man av något annat än en eld (örtkökets eld, en brand) räknas lägerelden
export function varmasteHard(s: State, x: number, y: number) {
  let b = HEARTHS[0], bv = 0;
  for (const f of eldarOf(s)) { const I = fireHeat(s, f); if (I) { const e = eldXY(s, f), v = varmeFran(I, radieAv(I, f), e.x + 0.5, e.y + 0.5, x, y); if (v > bv) { bv = v; b = hearthOf(f); } } }
  return b;
}
// den sparade önskan om ved på elden (stepFire: den som vill ha mest av dem som använder den). Den som ska göra något frågar onskanPa
export const fireWant = (s: State, f = s.fire) => f.want ?? 0;
export interface Wish { v: number; why: string }
// ---------- vem som använder vilken eld (steg 6.3.1) ----------
// Varje eld har sina egna: önskan om ved på en eld räknas bara från dem som använder just den. Det är de vakna som hör till den
// (har sin sovplats närmast den, Fire.folk i brasor.ts, eller närmast den här när ingen annan eld är närmare), och de som sitter
// vid den eller är på väg dit (ELD.vidR: den som värmer sig, samtalar, lagar mat över den). Den trivsamma elden räknas bara
// från dem vid elden. Alla eldar är lika, och den första är inte särskild
// elden p hör till: den vars sovplatser p ligger närmast (brasor.ts räknar folk för eldarna efter den första)
export const hemEld = (s: State, p: Person) => (s.eldar?.length && s.eldar.find(f => f.folk?.includes(p.id))) || s.fire;
// p:s uppgift gäller elden f (tillEld i handlingar.ts): hen är på väg till den också medan hen hämtar veden eller tändmaterialet
// längre bort, och använder den (steg 16.3.489)
const arendeTill = (s: State, p: Person, f: Fire) => !!p.task && !!ACTS[p.task.act].tillEld && eldById(s, p.task.ref) === f;
// p sitter vid elden f eller är på väg att sätta sig där: hens mål ligger vid elden
export function sitterVid(s: State, p: Person, f: Fire) {
  const e = eldXY(s, f), x = e.x + 0.5, y = e.y + 0.5, t = p.task;
  return Math.hypot(p.x - x, p.y - y) <= ELD.vidR || !!t && t.phase !== 'back' && Math.hypot(t.tx - x, t.ty - y) <= ELD.vidR;
}
// den brinnande eld p går till för att värma sig eller sitta vid: den hen hör till, annars den närmaste som brinner
export function eldFor(s: State, p: Person): Fire | undefined {
  const h = hemEld(s, p);
  if (h.lit) return h;
  let b: Fire | undefined, bd = Infinity;
  for (const f of eldarOf(s)) if (f.lit) { const e = eldXY(s, f), d = Math.hypot(p.x - e.x - 0.5, p.y - e.y - 0.5); if (d < bd) { bd = d; b = f; } }
  return b;
}
// någon eld brinner
export const nagonEld = (s: State) => eldarOf(s).some(f => f.lit);
// någon eld brinner eller glöder
export const nagonGlod = (s: State) => eldarOf(s).some(f => f.lit || emberOn(s, f));
// kylan är en fara efter hur många som fryser, också när elden glöder, och när det är kallt utan någon eld som glöder (steg 10.2.9);
// en släckt eld är ingen fara när ingen fryser (steg 13.8.1). Valet frågar i dangers (val.ts), letarturen i vantarPa
export function kylanFara(s: State) {
  const ppl = living(s), fryser = ppl.filter(q => q.warm < KROPP.kallt).length / (ppl.length || 1);
  return fryser > ELD.fryserAndel || fryser > 0 && coldOf(temperature(s)) > 0 && !nagonGlod(s);
}
// elden f brinner eller glöder inte, och går varken att tända med tänddonet eller med en brand från en annan eld (kanTanda) för att
// tändmaterialet, tänddonet eller stenarna till dess ring fattas
export const tinderNeeded = (s: State, f = s.fire) => !f.lit && !emberOn(s, f) && !kanTanda(s, undefined, f) && (needTinder(s) || !igniterOf(s) || ringenSaknas(s, f));
// p:s egen önskan om ved på elden f; vc = hur mycket byn fryser 0–1. vid = p sitter vid elden eller är på väg att sätta sig där
// det som är detsamma för alla (dagsljuset, kylan, sederna, har byn haft eld), räknat en gång per steg (steg 12.1.104)
const eldLage = (s: State) => ({ light: isLight(s.now), cold: coldOf(temperature(s)), aldrig: !eldarOf(s).some(e => e.lightings) });
function fireWish(s: State, p: Person, vc: number, f: Fire, vid: boolean, l = eldLage(s)): Wish {
  const { light, cold } = l, sd = s.seder.v;
  const opts: Wish[] = [
    { v: clamp((1 - p.warm) * ELD.onskaFryser + cold * ELD.onskaKyla, 0, 1), why: p.warm < 0.5 ? 'Fryser och vill ha mer värme' : `Det är kallt och ${han(p)} vill hålla värmen` },
    { v: clamp(vc * (p.pot.empati / ELD.onskaEmpati) * (ELD.onskaGemBas + ELD.onskaGem * sd.gemenskap), 0, 1), why: 'Andra i byn fryser' },
  ];
  if (vid) opts.push({ v: (light ? ELD.trivsDag : ELD.trivsNatt) * clamp(ELD.trivsMood - moodOf(p, s.now), ELD.trivsMin, 1), why: light ? 'Vill ha en trivsam eld' : 'Vill ha en trivsam eld att samlas kring i mörkret' });
  if (l.aldrig) opts.push({ v: ELD.forstaEld * (ELD.forstaBas + p.pot.nyfikenhet / ELD.forstaNyfiken), why: 'Byn har aldrig haft eld' });
  const b = opts.reduce((a, o) => (o.v > a.v ? o : a));
  return { v: b.v * hearthOf(f).maxFuel, why: b.why };
}
// hö eller kvistar räcker inte till det elden behöver (tandBuffert i forradsmal.ts), med det den som samlar redan bär (tk).
// Höet som går åt till korgar och rep räknas inte här (steg 12.1.39): det är ett vanligt material under sin buffert
export const tinderShort = (s: State, tk?: Task) => tandSlag().some(k => amountOf(s, k) + (tk?.items?.[k] ?? 0) < tandBuffert(s, k));
// den första elden läggs i en ring av stenar; ringen ligger kvar när elden slocknat. Stenar behövs också till en lägereld till (brasor.ts).
// De och stenfötterna under väggarna (steg 16.3.404) är förrådsmålet för stenen (steg 10.11.4). Stenarna som någon bär hem räknas, så att ingen samlar fler än ringen behöver
// och de som ligger på marken utanför lagret (burna till eldplatsen i flera vändor, eller från en lägereld som tagits isär)
// Det som hämtats ur förrådet till ett arbete är inte på väg hem (steg 13.10.10), utom till elden (tillEld i handlingar.ts), där stenarna blir ringen
const pavag = (s: State, k: string) => living(s).reduce((n, q) => { const t = q.task, v = t?.items?.[k]; return v && (!(t.hamta || t.hamtad || t.site) || ACTS[t.act].tillEld) ? n + v : n; }, 0);
// det den som är på väg till elden har i handen är eldens tills den brinner, och ingen bär hem det till något annat (steg 16.3.646)
const iTandning = (s: State, k: LetaSak) => living(s).reduce((n, q) => n + (q.task && ACTS[q.task.act].tillEld ? q.task.items?.[k] ?? 0 : 0), 0);
const barsNu = (s: State, k: LetaSak) => pavag(s, k) - iTandning(s, k);
const harEllerPavag = (s: State, k: LetaSak) => amountOf(s, k) + pavag(s, k) + (k === 'sten' ? stenOver(s) : 0);
export type LetaSak = 'sten' | 'flinta';
// vad byn saknar av stenarna och flintan, det man letar efter vid stenarna (steg 13.10.10): ett enda svar, som styr poängen,
// skälet och vad man letar efter. Antalet under förrådsmålet
export const letaFattas = (s: State, k: LetaSak) => Math.max(0, materialBuffert(s, k) - harEllerPavag(s, k));
export const needStones = (s: State) => letaFattas(s, 'sten') > 0;
// elden f (någon av byns eldar när ingen anges) saknar sin ring och byn har inte stenarna till den: då går den inte att tända (hur
// världen är, inte förrådsmålet)
export const ringenSaknas = (s: State, f?: Fire) => (f ? !f.ring : eldarOf(s).some(e => !e.ring)) && harEllerPavag(s, 'sten') < ELD.ring;
// det tändningen av elden f behöver av det man letar vid stenarna, i den ordning det behövs: ringens stenar, och flintan när
// inget annat tänder. Glöder någon eld finns värmen där och elden tänds ur den; bara den som ska tända elden f behöver då dess ring
// vill: så många byn behöver ha innan någon eld går att tända (steg 16.3.646), också när någon redan bär hem dem
export const TANDSOK: Record<LetaSak, { fattas: (s: State, f?: Fire) => boolean; vill: (s: State) => number; namn: string }> = {
  sten: { fattas: (s, f) => (!!f || !nagonGlod(s)) && ringenSaknas(s, f), vill: s => !nagonGlod(s) && eldarOf(s).some(e => !e.ring) ? ELD.ring : 0, namn: 'stenar till ringen' },
  flinta: { fattas: s => !nagonGlod(s) && !igniterOf(s), vill: s => !nagonGlod(s) && !igniterOf(s) ? 1 : 0, namn: 'flinta' },
};
// saknar tändningen k, och fattas det enligt samma fråga som den som letar ställer framme (letarNu)? Bär någon hem det, eller tänder med
// det nu, är det inget att leta efter (steg 16.3.565)
export const tandSaknar = (s: State, k: LetaSak, f?: Fire) => TANDSOK[k].fattas(s, f) && letaFattas(s, k) > 0;
// hämtar turen t det en släckt elds tändning eller full låga saknar (steg 16.3.682)? Den som letar: det tandSaknar säger. Den som hämtar
// bränsle till elden t.bransleTill: så länge den är släckt och bränslet, med det som bärs hem, inte fyller den. Dit ligger vägen till värmen (drag i steg.ts)
export function eldenSaknar(s: State, t: Task) {
  const k = t.sok ? letarNu(s, t) : undefined, f = t.bransleTill === undefined ? undefined : eldarOf(s).find(e => e.id === t.bransleTill);
  return !!k && tandSaknar(s, k) || !!f && !f.lit && bransle(q => amountOf(s, q) + pavag(s, q)) < hearthOf(f).maxFuel;
}
// det den som vill få eld letar efter
export const tandLeta = (s: State, f?: Fire) => (Object.keys(TANDSOK) as LetaSak[]).find(k => tandSaknar(s, k, f));
const letaDel = (s: State, k: LetaSak) => { const n = letaFattas(s, k); return n <= 0 ? 0 : k === 'sten' && ringenSaknas(s) ? 1 : clamp(n / materialBuffert(s, k), 0, 1); };
// det byn saknar mest av de två, och hur stor del av målet som fattas (0 till 1); utan stenar till ringen saknas de helt
// byggVikt: så mycket väger stenarna till bygget (mindre vid svält), så att de inte skymmer flintan till elden
export function letaMest(s: State, byggVikt = 1): { k: LetaSak; brist: number } | undefined {
  const st = letaDel(s, 'sten') * (stenTillBygget(s) ? byggVikt : 1), fl = letaDel(s, 'flinta');
  return st <= 0 && fl <= 0 ? undefined : st >= fl ? { k: 'sten', brist: st } : { k: 'flinta', brist: fl };
}
// det den som letar letar efter nu: det hen gick ut efter så länge det fattas, annars det andra om det fattas
// (i arbetet åt ett företag så länge varan, eller materialet till varorna, fattas ägaren, med det hen redan bär, steg 16.3.239)
export const letarNu = (s: State, t: Task): LetaSak | undefined => t.at !== undefined ? (t.sok && t.sok !== true && foretagSaknar(s, t.at, t.sok) > (t.items?.[t.sok] ?? 0) ? t.sok : undefined) : t.sok && t.sok !== true && letaFattas(s, t.sok) > 0 ? t.sok : letaMest(s)?.k;
// det som väntar på k hemma, det viktigaste först (steg 16.3.646): elden som inte går att tända utan det (TANDSOK), och projekten, byggena och
// försöken (ko i s.projektSaknar), eller varorna ägaren at har för lite av (foretagKo). Var och en får sitt när byn har så många
// som den och de före behöver, med det som lämnas kvar till elden: till är det antalet
interface Vantar { k?: string; v: number; till: number }
// Elden väger så mycket som någon vill ha den (0 till 1, eldVikt), och går före allt annat bara när kylan är en fara
const eldVikt = (s: State) => kylanFara(s) ? Infinity : Math.max(0, ...eldarOf(s).map(f => fireWant(s, f) / hearthOf(f).maxFuel));
function vantarPa(s: State, k: LetaSak, at?: number): Vantar[] {
  const eld = at === undefined ? Math.max(0, TANDSOK[k].vill(s) - iTandning(s, k)) : 0;
  let n = 0, kvar = eld;
  const ko: LetaKo[] = [...(at === undefined ? s.projektSaknar?.[k]?.ko ?? [] : foretagKo(s, at, k))].sort((a, b) => b.v - a.v);
  const rader: Vantar[] = ko.map(q => { n += q.n; kvar = Math.max(kvar, q.spar ?? 0); return { k: q.k, v: q.v, till: n + kvar }; });
  return eld ? [...rader, { v: eldVikt(s), till: eld }].sort((a, b) => b.v - a.v) : rader;
}
const hemma = (s: State, k: LetaSak, at?: number) => at === undefined ? harEllerPavag(s, k) - pavag(s, k) : agarensAv(s, at, k);
// hur mycket mer det väger som väntar hemma på det den som letar bär (av båda slagen), än det en till av k skulle räcka till (steg 16.3.646).
// Det andra bär hem räknas i det som fattas, och det som väntar fast stenen redan ligger hemma väntar också på hen. Bär hen inget är det 0. Högst 1
// resa: vägen hem och hit igen mätt i sträckor. Letar hen vidare väntar det hemma en sträcka till, och vänder hen väntar nästa sten hela resan,
// så långt bort väger nästa sten mer än nära byn
export function hemMedStenen(s: State, t: Task, k: LetaSak, resa = 1) {
  let vantar = 0, nasta = 0;
  for (const q of Object.keys(TANDSOK) as LetaSak[]) {
    const bar = t.items?.[q] ?? 0;
    if (bar <= 0 && q !== k) continue;
    const ko = vantarPa(s, q, t.at), har = hemma(s, q, t.at), allt = har + (t.at === undefined ? barsNu(s, q) : bar);
    if (bar > 0) vantar = Math.max(vantar, ko.find(x => x.till <= har + bar)?.v ?? 0);
    if (q === k) nasta = ko.find(x => x.till > allt)?.v ?? 0;
  }
  return vantar > nasta * resa ? Math.min(1, vantar - nasta * resa) : 0;
}
// stenen till projektet id fattas i förrådet, men någon bär hem den
export function barsHem(s: State, k: LetaSak, id: string) {
  const till = vantarPa(s, k).find(q => q.k === id)?.till, har = hemma(s, k);
  return till !== undefined && till > har && till <= har + barsNu(s, k);
}
// letas saken bland stenarna? Då har den ett mål i ACTS.samla.mal med ett skäl för den som letar
export const letas = (k: string): k is LetaSak => !!(ACTS.samla.mal as Record<string, { skal?: string } | undefined>)[k]?.skal;
// vad stenarna ska till
export const stenTillBygget = (s: State) => !ringenSaknas(s) && brasaStenMal(s) <= 0 && byggVantar(s, 'sten') > 0; // inte till en eld, utan till stenfoten (steg 16.3.404)
export const stenTill = (s: State) => ringenSaknas(s) ? ' till en eldring' : brasaStenMal(s) > 0 ? ' till en lägereld' : byggVantar(s, 'sten') > 0 ? ' till en stenfot' : '';
// skälet för den som letar efter k (steg 16.1.95): målets rad i ACTS.samla.mal och vad det ska till (till, annars stenarnas).
// Valet skriver det, och turen skriver om det när den som letar byter mål (taskStep i steg.ts)
export const letaSkal = (s: State, k: LetaSak, till?: string) => ACTS.samla.mal![k]!.skal! + (till ?? (k === 'sten' ? stenTill(s) : ''));
// ... och var: "Letar efter stenar till en eldring vid stenarna", med dar efter (där hen vet att det finns flinta)
export const letaVid = (s: State, k: LetaSak, dar = '') => { const l = ACTS.samla.mal![k]!.leta; return `${l[0]!.toUpperCase()}${l.slice(1)}${k === 'sten' ? stenTill(s) : ''} vid stenarna${dar}.`; };
// tändmaterialet till en del av tändningen (fältet tand i MATERIALMAL, steg 16.3.124): det första i listan (tandSlag) som fyller
// delen roll och räcker till n av det man har (has), annars inget ...
const tandTill = (has: (k: string) => number, roll: TandRoll, n: number) => tandSlag().find(k => tandRoll(k) === roll && has(k) >= n);
// ... och det första som fyller delen, det som tas när inget räcker
const forstaTand = (roll: TandRoll) => tandSlag().find(k => tandRoll(k) === roll)!;
// kan elden tändas (av p: med det p kan få, behov.ts)? Bränslet räknas efter att grenarna till tändningen tagits (tryLight)
export function canLight(s: State, p?: Person, f = s.fire) {
  const ig = igniterOf(s, p), has = (k: string) => p ? getable(s, p, k) : amountOf(s, k);
  if (!ig) return false;
  const gras = tandTill(has, 'grass', ig.grass), pinne = tandTill(has, 'sticks', ig.sticks); // annars ersätter kol pinnarna
  const naver = has('naver') >= 1, talja = !naver && kanTalja(s) && has('ved') >= 1; // nävern täljs ur en ved som annars hade brunnit
  // bränslet räknas som resten av tändningen, med det hen kan få (getable), som när det hämtas (tandHamtas): annars bär hen dit
  // grenar som sedan inte räknas och går efter mer, om och om igen (granskaren efter 16.3)
  return (!!f.ring || has('sten') >= ELD.ring) && (naver || talja || !!gras) && (!!pinne || has('kol') >= 1) && (p ? bransle(has) : fuelStock(s)) - (pinne ? ig.sticks * bransleOf(pinne) : 0) - (talja && !gras ? 1 : 0) >= ELD.tandVedMin;
}
// det som bärs till elden som ska tändas (HAMTAS, hamtning.ts, steg 11.1.75): tändmaterialet till ELD.hamtaForsok försök,
// bränslet som läggs i och stenarna till ringen. Med en brand från en eld som brinner bara grenen som tänds där
export function tandHamtas(s: State, p: Person, tk: Task) {
  const f = eldById(s, tk.ref);
  if (!f || f.lit) return undefined;
  // det p kan få, som när hen frågar om elden kan tändas (canLight): inte kyrkans grenar, som ingen annan får ta
  const has = (k: string) => getable(s, p, k);
  // bränslet som läggs i (bransleAv, steg 16.3.122: ved först, sedan torv och grenar)
  const k = ELD.hamtaForsok, av = bransleAv(has, ELD.tandBransle);
  // med en brand (steg 10.6.12): grenen som tänds vid elden som brinner, bränslet och ringens stenar till den nya elden
  if (tk.brand) { if (tk.brand !== 'hamta') return undefined; av.grenar = (av.grenar ?? 0) + 1; if (!f.ring) av.sten = ELD.ring; return av; }
  const ig = igniterOf(s, p);
  if (!ig) return undefined;
  const gras = tandTill(has, 'grass', ig.grass), pinne = tandTill(has, 'sticks', ig.sticks);
  if (has('naver') >= 1) av.naver = k;
  else if (gras) av[gras] = ig.grass * k;
  else if (kanTalja(s) && has('ved') >= 1) av.ved = (av.ved ?? 0) + 1;
  if (pinne) av[pinne] = ig.sticks * k + (av[pinne] ?? 0); else av.kol = k;
  if (!SAKER[ig.id]?.redskap) av[ig.id] = 1;
  if (ig.med) av[ig.med] = 1; // flintan som eldstålet slås mot (steg 12.2.12): utan den går det inte att tända framme vid elden
  if (!f.ring) av.sten = ELD.ring;
  return av;
}
// en näver (steg 6.3.3) täljs ur en ved med kniv eller yxa: med ett blad och ved behövs inget hö till tändningen
export const kanTalja = (s: State) => nTools(s, 'kniv') + nTools(s, 'yxa') > 0;
// tändmaterialet samlas efter förrådsmålet (steg 10.2.9): höet och kvistarna under det elden behöver (MATERIALMAL, där elden som
// brinner vill ha mindre än den släckta), också när en eld glöder. Flintan och stenarna till ringen är egna behov med egna skäl
// (raden leta i val.ts, steg 12.1.39)
export const needTinder = (s: State) => tinderShort(s);
const durText = (sec: number) => spelTid(sec * SEC); // spelets tid i hela ord (steg 12.1.120)
// ringen av stenar runt eldplatsen läggs av den som tänder, med stenarna hen bär eller når
function laggRing(s: State, p: Person, f: Fire) {
  if (f.ring || getable(s, p, 'sten') < ELD.ring) return;
  takeMaterial(s, p, 'sten', ELD.ring, true); f.ring = true; log(s, `${p.name} lade en ring av stenar runt eldplatsen.`, 'world', [p.id]);
}
function lightFire(s: State, p: Person, f: Fire, brand?: string) {
  const start = takeFuel(s, ELD.tandBransle, p), onCoal = (f.ash ?? 0) >= 1;
  Object.assign(f, { lit: true, fuel: start, litAt: s.now, litBy: p.id, burned: 0, emberUntil: undefined, tryProg: 0 });
  f.lightings++;
  laggRing(s, p, f);
  if (onCoal) { f.ash = 0; f.ashUntil = undefined; } // kolet i den gamla högen tar fyr och blir en del av den nya elden
  fireLog(s, { k: 'tänd', id: p.id, n: f.tries }, f);
  if (brand) log(s, `${p.name} tände ${eldOrd(s, f)} med en brand från ${brand}.`, 'world', [p.id]); // steg 10.6.12
  else log(s, `${p.name} lyckades tända ${eldOrd(s, f)}${onCoal ? ' på den gamla kolhögen' : ''}${f.tries > 1 ? ` efter ${tal(f.tries, true)} försök` : ''}.`, 'world', [p.id]);
  tanke(p, 'tandeElden', s.now, { v: ELD.tandGlad, tid: ELD.tandGladDygn * DAY });
  if (f !== s.fire) count(s, 'brasaTand'); // en lägereld till (brasor.ts)
  if (f === s.fire && f.lightings === 1) { minnasFor(p, 'Tände byns första eld', BEDRIFT.eld); allaBarn(s, 'uppfinning', 'tände sin första eld'); kronikaBer(s, 'k_forstaEld', p.id, { ...personFalt(p), forsok: tal(f.tries), forsokN: f.tries, ring: !!f.ring, antal: tal(living(s).length), antalN: living(s).length }); } // försöken, ringen och hur liten byn var (steg 15.1.115)
  f.tries = 0;
}
// chansen för ett försök med byns bästa tänddon. Eldandet är ingen egen färdighet (steg 3.10.8): chansen räknas ur hantverket.
// Ett misslyckat försök gör inte nästa lättare (steg 16.3.139): chansen är densamma vid varje försök för samma skicklighet, och
// varje försök övar hantverket som andra handlingar (ovaArbete i kunna.ts), så att den som tänder ofta blir skickligare
function tandChans(s: State, p: Person, f: Fire, naver: boolean) {
  return igniterOf(s, p)!.chance * (ELD.tandBas + p.skill.hantverk / ELD.tandSkill + stat(p, 'intelligens', s.now) / ELD.tandInt) * (iIstiden(ageIndex(s)) ? ARSTID.tandIstid : 1) * ((f.ash ?? 0) >= 1 ? ELD.tandKol : 1) * (blottBransle(s) ? BLOTVED.tand : 1) // en gammal kolhög tar lättare fyr
    * (naver ? ELD.naverChans : 1); // nävern tar lättare eld än höet
}
// ---------- eld från en eld som brinner (steg 10.6.12) ----------
// Den som når en eld som brinner tänder 1 gren där och bär branden till eldstaden, som tar fyr direkt utan försök och utan hö.
// En tänd fackla i handen tänder på samma sätt. Valet följer tiden: branden när vägen dit och tillbaka väntas gå fortare än försöken
const facklaHos = (s: State, p: Person) => allaTing(s).some(t => t.tand === p.id);
// eldstaden kan ta fyr av en brand: stenarna till ringen och bränslet finns (som för tänddonet)
const brandBar = (s: State, p: Person | undefined, f: Fire) => (!!f.ring || (p ? getable(s, p, 'sten') : amountOf(s, 'sten')) >= ELD.ring) && (p ? fuelFor(s, p) : fuelStock(s)) >= ELD.tandVedMin;
const brandKallor = (s: State, f: Fire) => eldarOf(s).filter(e => e !== f && e.lit && !eldIVatten(s, e));
// kan elden tändas, med tänddonet eller med en brand från en annan eld (eller p:s fackla)
export const kanTanda = (s: State, p: Person | undefined, f: Fire) => canLight(s, p, f) || brandBar(s, p, f) && (!!p && facklaHos(s, p) || brandKallor(s, f).length > 0 && (p ? getable(s, p, 'grenar') : amountOf(s, 'grenar')) >= 1);
// väntad tid (sekunder) för försöken med byns bästa tänddon
export function forsokTid(s: State, p: Person, f: Fire) {
  if (!canLight(s, p, f)) return Infinity;
  const naver = getable(s, p, 'naver') >= 1 || kanTalja(s) && getable(s, p, 'ved') >= 1, c0 = tandChans(s, p, f, naver);
  if (!(c0 > 0)) return Infinity;
  return igniterOf(s, p)!.minutes * 60 / Math.min(1, c0); // lika stor chans vid varje försök: i snitt 1 / chansen försök
}
// hur p tänder f: med facklan, med en brand från elden kalla, med tänddonet (ingetdera), eller inte alls (undefined). tid =
// sekunderna det väntas ta, med vägen dit
export function tandSatt(s: State, p: Person, f: Fire): { kalla?: Fire; fackla?: true; tid: number } | undefined {
  if (brandBar(s, p, f) && facklaHos(s, p)) return { fackla: true, tid: avstandTill(s, p, f) / kroppFart(p, s.now) };
  const v = kroppFart(p, s.now), at = eldXY(s, f);
  let best: Fire | undefined, bt = Infinity;
  if (brandBar(s, p, f) && getable(s, p, 'grenar') >= 1) for (const e of brandKallor(s, f)) {
    const k = eldXY(s, e), tid = (Math.hypot(p.x - k.x - 0.5, p.y - k.y - 0.5) + Math.hypot(k.x - at.x, k.y - at.y)) / v;
    if (tid < bt) { bt = tid; best = e; }
  }
  const ft = forsokTid(s, p, f);
  if (best && bt < ft) return { kalla: best, tid: bt };
  return ft < Infinity ? { tid: avstandTill(s, p, f) / v + ft } : undefined;
}
// framme med branden (eller facklan): elden tar fyr direkt
export function brandTand(s: State, p: Person, f: Fire, fran?: Fire) {
  if (f.lit || !brandBar(s, p, f)) return false;
  lightFire(s, p, f, fran ? eldOrd(s, fran, 'elden') : 'facklan');
  count(s, 'brandTand');
  return true;
}
// ett försök att tända med det bästa tänddonet i förrådet
export function tryLight(s: State, p: Person, f = s.fire) {
  const ig = igniterOf(s, p)!;
  // en näver ersätter höet (steg 6.3.3); finns ingen täljs fyra ur en ved med kniven eller yxan
  laggRing(s, p, f); // ringen läggs före det första försöket
  const has = (k: string) => getable(s, p, k), gras = tandTill(has, 'grass', ig.grass); // tändmaterialet i listans ordning (steg 16.3.124)
  if (has('naver') < 1 && !gras && kanTalja(s) && has('ved') >= 1) taljaNaver(s, p);
  const naver = has('naver') >= 1;
  if (naver) takeMaterial(s, p, 'naver', 1, true);
  else takeMaterial(s, p, gras ?? forstaTand('grass'), ig.grass, true);
  const pinne = tandTill(has, 'sticks', ig.sticks);
  if (pinne) takeMaterial(s, p, pinne, ig.sticks, true);
  else takeMaterial(s, p, 'kol', 1, true); // lite kol kan ersätta grenarna

  f.tries++; f.tryTotal++; gjort(s, p, 'tandForsok');
  const lyckas = rnd(s, 'eld', p) < tandChans(s, p, f, naver); // samma chans vid varje försök (steg 16.3.139)
  ovaArbete(s, p, 'tanda', ig.minutes); // försöket övar hantverket som andra handlingar
  if (ig.slits && wearTool(s, p, ig.id, 1 / ig.slits)) gickSonder(s, p, ig.id); // redskapet slits av varje försök (IGNITERS.slits: bågborren steg 10.6.13, eldstålet steg 12.2.12)
  if (lyckas) { gjort(s, p, 'tande'); lightFire(s, p, f); return true; }
  // det som slår eller slås mot (IGNITERS.slar: flintan, med eller utan stålet) kan spricka vid ett misslyckat försök (steg 16.3.138)
  if (ig.slar && rnd(s, 'eld', p) < ELD.flintSprack) {
    use(s, p, ig.slar, 1, true); fireLog(s, { k: 'sprack', id: p.id }, f);
    gickSonder(s, p, ig.slar);
  }
  return false;
}
// en sak som gick sönder vid tändningen räknas och skriver sin text ur sin rad i SAKER (fältet trasig, steg 16.3.138)
function gickSonder(s: State, p: Person, k: string) {
  const tr = SAKER[k]?.trasig;
  if (!tr) return;
  count(s, tr.stat);
  if (tr.text) log(s, tr.text.replace('{namn}s', gen(p.name)).replace('{namn}', p.name), 'world', [p.id]);
}
// en ved blir fyra näver (SAKER.naver.skaffa.ger), med kniven eller yxan, när elden ska tändas (steg 6.3.3)
function taljaNaver(s: State, p: Person) {
  takeMaterial(s, p, 'ved', 1, true);
  const n = SAKER.naver!.skaffa!.ger!;
  addTo(s, 'naver', n); count(s, 'naver', n);
  if (forstaGang(s, 'naverForsta')) log(s, `${p.name} täljde näver ur en ved med ${nTools(s, 'kniv') > 0 ? 'kniven' : 'yxan'}. Nävern tar lättare eld än höet.`, 'world', [p.id]);
}
export function takeCoal(s: State, p: Person, verb: string, f = s.fire) {
  const n = f.ash ?? 0;
  if (n < 1) return;
  addTo(s, 'kol', n);
  f.ash = 0; f.ashUntil = undefined;
  log(s, `${p.name} ${verb} ${antal(n, 'kol')} ur den gamla elden och lade ${n === 1 ? 'den' : 'dem'} i förrådet.`, 'world', [p.id]);
}
export function addFuel(s: State, p: Person, n: number, f = s.fire) {
  const h = hearthOf(f), tog = p.task?.tog;
  if (!f.lit && !emberOn(s, f) || eldIVatten(s, f)) { giveBack(s, n, tog); return; } // elden hann slockna eller står under vattnet: bränslet går tillbaka
  if (!f.lit) {
    f.lit = true; f.emberUntil = undefined; f.litAt = s.now; // så länge har den brunnit sedan den senast tog sig (steg 13.10.14)
    fireLog(s, { k: 'glöd', id: p.id }, f);
    log(s, `${p.name} blåste liv i glöden och ${eldOrd(s, f, 'elden').replace('en lägereld', 'lägerelden')} brinner igen.`, 'world', [p.id]);
  }
  const put = Math.min(n, h.maxFuel - f.fuel);
  const vat = p.task?.blotVed ?? 0;
  if (put > 0) f.blot = (f.fuel * (f.blot ?? 0) + put * vat) / (f.fuel + put); // så mycket av det som brinner som är blött (steg 7.3.4)
  f.fuel += put; giveBack(s, n - put, tog);
  f.fills[p.id] = (f.fills[p.id] ?? 0) + 1;
  fireLog(s, { k: 'fyll', id: p.id, n: put }, f);
}
// där p hämtar bränsle (steg 16.3.122): vid det första i bränslets ordning (bransleSlag) som p får ta ett helt av, annars det första
// hen får ta något av (steg.ts går sedan till nästa stack hen får ta ur)
const hamtaSlag = (s: State, p: Person, fran?: number) => { const l = bransleSlag(); return l.find(k => takeLimit(s, k, p, fran) >= 1) ?? l.find(k => takeLimit(s, k, p, fran) > 0) ?? l[0]; };
// är bränslet som tänds blött (steg 7.3.4 och 16.3.122)? Det första i bränslets ordning som byn har: ett blött bränsle (fältet blot),
// eller ved som bara ligger i blöta högar
const blottBransle = (s: State) => { const k = bransleSlag().find(q => amountOf(s, q) > 0); return !!k && (!!SAKER[k]!.blot || torrVed(s, k) <= 0); };
// p går till förrådet efter en famn ved och sedan till elden (steg.ts), när någon tar en annans ved (stöld, behov.ts).
// f = elden (den p hör till om ingen anges); en i taget vid varje eld
export function fetchFuel(s: State, p: Person, why: string, fran?: number, f = hemEld(s, p)) {
  if (upptagen(s, undefined, 'elda', f.id)) return;
  const k = hamtaSlag(s, p, fran), at = fetchSpot(s, k, p, () => takeLimit(s, k, p, fran));
  avbryt(s, p); // bördan läggs ner där hen står, den försvinner inte
  p.task = { act: 'elda', phase: 'go', tx: at.x, ty: at.y, until: s.now + ELD.hamtaTim * HOUR, carry: 0, why, dark: !isLight(s.now) };
  if (fran !== undefined) p.task.fran = fran;
  if (f.id !== undefined) p.task.ref = f.id;
}
// så mycket fortare än vanligt elden brinner nu, två faktorer: i regnet brinner en eld ute fortare (steg 2.11.1; en eld under
// tak gör det inte), och i en hård vinter äter elden mer (steg 3.8.1). Fliken Elden visar samma
export function eldFaktor(s: State, f = s.fire) {
  const e = eldXY(s, f);
  const regn = vaderNu(s).sno || roomAt(s, e.x + 0.5, e.y + 0.5) ? 0 : vaderNu(s).nb;
  return [1 + regn * VADER.regnEld, 1 + MOTGANG.hardVed * hardVinter(s)] as const;
}
// står elden under flodens vatten (steg 3.8.7)? Där brinner den inte, glöden dör och ingen fyller på den
export function eldIVatten(s: State, f: Fire) { if (!s.flod) return false; const e = eldXY(s, f); return iVattnetNu(s, tileOf(e.x, e.y)); }
// så mycket ved elden bränner i timmen just nu: eldstaden, regnet och den hårda vintern (eldFaktor) och den blöta veden. Fliken
// Elden visar samma tal
export function brinnTakt(s: State, f: Fire) { const [fr, fv] = eldFaktor(s, f); return hearthOf(f).burn * fr * fv * (1 + (f.blot ?? 0) * BLOTVED.brann); }
// en eld brinner, slocknar, glöder och lämnar en kolhög
function brinner(s: State, f: Fire, dtSec: number) {
  const now = s.now;
  const iVatten = eldIVatten(s, f);
  if (f !== s.fire && f.lit && iVatten) { f.fuel = 0; count(s, 'flod brasa'); } // vattnet släcker den (steg 3.8.7, flod.ts gör det för den första)
  if (f.lit) {
    const b = Math.min(f.fuel, brinnTakt(s, f) / HOUR_S * dtSec); // blöt ved brinner fortare och ger mindre värme per vedträ
    f.fuel -= b; f.burned += b; f.totalBurned += b; f.litSec += dtSec;
    if (f.fuel <= 1e-6) {
      f.fuel = 0; f.lit = false; f.emberUntil = now + ELD.glodTim * HOUR; f.outs++; f.ut = now;
      fireLog(s, { k: 'slocknade', n: f.burned }, f);
      log(s, `${f === s.fire ? 'Elden' : 'En lägereld'} slocknade efter att ha brunnit i ${durText((now - (f.litAt ?? now)) / SEC)}. Glöden lever en stund till.`, 'world');
    }
  }
  if (iVatten && !f.lit) f.emberUntil = undefined; // under vattnet dör glöden också, så att ingen blåser liv i den där
  if (f.emberUntil !== undefined && !f.lit && f.emberUntil <= now) {
    // glöden dog: kvar blir en svart hög med lite kol, som ligger några dygn
    f.emberUntil = undefined;
    // kolet blir alltid ett litet, slumpat antal; hämtar ingen det förtvinar det efter några dygn
    const coal = ELD.kolMin + Math.floor(rnd(s, 'eld') * ELD.kolSpann);
    f.ash = (f.ash ?? 0) + coal; f.ashUntil = now + ELD.kolDygn * DAY;
    log(s, `${f === s.fire ? 'Elden' : 'En lägereld'} har brunnit ut. Kvar ligger en svart hög med ${antal(coal, 'kol')}.`, 'world');
  }
  if (f.ash && (f.ashUntil ?? 0) <= now) { f.ash = 0; f.ashUntil = undefined; }
}
// där man sitter vid elden (för att tända den, hämta kolet): framför den, och står den vid vattnet eller en vägg bakom eller bredvid den
export function vidEld(s: State, f: Fire, dx: number, dy: number) {
  const e = eldXY(s, f);
  for (const [x, y] of [[e.x + 0.5 + dx, e.y + dy], [e.x + 0.5 + dx, e.y - 0.3], [e.x - 0.3, e.y + 0.5], [e.x + 1.3, e.y + 0.5]]) {
    const tx = Math.floor(x), ty = Math.floor(y);
    if (tx >= 0 && ty >= 0 && tx < W && ty < H && !iVattnetNu(s, ty * W + tx) && !isWall(s, x, y)) return { x, y };
  }
  return { x: e.x + 0.5 + dx, y: e.y + dy };
}
const tandPlats = (s: State, f: Fire, p: Person) => vidEld(s, f, (rnd(s, 'eld', p) - 0.5) * 1.2, 1.3);
// hur mycket byn fryser, 0–1 (en del av var och ens önskan om ved, fireWish)
const byFryser = (ppl: Person[]) => ppl.reduce((a, p) => a + clamp(ELD.byFryser - p.warm, 0, ELD.byFryser) / ELD.byFryser, 0) / (ppl.length || 1);
// p använder elden f: hemelden, den p sitter vid eller är på väg till, och den hens uppgift gäller
const brukar = (s: State, p: Person, f: Fire, hem = hemEld(s, p)) => f === hem || sitterVid(s, p, f) || arendeTill(s, p, f);
// de eldar p hör till
export const eldarFor = (s: State, p: Person) => { const hem = hemEld(s, p); return eldarOf(s).filter(f => brukar(s, p, f, hem)); };
// elden brinner, och den största önskan om ved på varje eld räknas (fliken Elden, tändningen i valet). Vem som lägger på ved
// och tänder väljs i valet av aktivitet som sätt att bli varm (eldaVal och tandaVal, raderna elda och tanda i VARMA, varme.ts)
export function stepFire(s: State, dtSec: number, ppl: Person[]) {
  const alla = eldarOf(s);
  for (const e of alla) brinner(s, e, dtSec);
  // vilja: varje invånare som är vaken vill ha olika mycket ved på de eldar hen använder (steg 6.3.1)
  const vc = byFryser(ppl), l = eldLage(s);
  for (const f of alla) { f.want = 0; f.wantBy = undefined; f.wantWhy = undefined; f.brukare = 0; }
  for (const p of ppl) {
    if (!alive(p) || p.task?.act === 'sova' || p.task?.act === 'gomma' || ligger(p, s.now) || halsa(p) < KROPP.svag || ageOf(p, s.now) < ALDER.hjalper) continue; // den som sover, gömmer sig eller ligger sjuk vill inget
    for (const f of eldarFor(s, p)) f.brukare = (f.brukare ?? 0) + 1;
    for (const f of alla) { const w = egenOnskan(s, p, f, vc, l); if (w.v > (f.want ?? 0)) { f.want = w.v; f.wantBy = p.id; f.wantWhy = w.why; } }
  }
}
// p:s egen önskan om ved på elden f just nu: den största av det hen vill ha på en eld hen använder (brukar, fireWish) och det
// arbetet behöver som hen gör vid elden, eller tänder den och lägger på ved för (ELDARBETEN): elden ska brinna arbetet ut
function egenOnskan(s: State, p: Person, f: Fire, vc: number, l?: ReturnType<typeof eldLage>): Wish {
  // den trivsamma elden vill den ha som sitter där eller ska sätta sig där, inte den som bara har ett ärende till den
  const w: Wish = brukar(s, p, f) ? fireWish(s, p, vc, f, sitterVid(s, p, f), l) : { v: 0, why: '' };
  const ea = p.task && (p.task.eldFor ?? p.task.act);
  if (!ea || ELDARBETEN[ea]?.eld(s, p) !== f) return w;
  const v = arbeteBransle(s, p, ea, f);
  return v > w.v ? { v, why: `Behöver elden: ${ACT_NAMN(ea).toLowerCase()}` } : w;
}
// önskan på elden f för p som ska välja eller göra något med den (steg 16.3.489): den största av den sparade (stepFire räknar den då och
// då, ur dem som var vakna då) och p:s egen just nu. Valen (eldaVal, tandaVal, kolet i val.ts, veden i nöd) och den som tar veden
// (arrive i steg.ts) frågar här, så att det valet säger går att göra också går när hen är framme
export function onskanPa(s: State, p: Person, f: Fire, vc = byFryser(living(s))): { v: number; egen: Wish } {
  const egen = egenOnskan(s, p, f, vc);
  return { v: Math.max(fireWant(s, f), egen.v), egen };
}
// de eldar byn sköter: alla, eller när bränslet tryter så många som veden räcker till i BRASA.slackDygn dygn var (steg 10.2.10),
// de mest använda först
function skots(s: State, f: Fire) {
  const alla = eldarOf(s);
  const racker = Math.max(1, Math.floor(vedPerEld(s, 0) * alla.length / BRASA.slackDygn));
  if (alla.length <= racker) return true;
  const ordning = [...alla].sort((a, b) => (b.brukare ?? 0) - (a.brukare ?? 0) || (a.id ?? -1) - (b.id ?? -1));
  return ordning.indexOf(f) < racker;
}
// sättet elda i värmen (VARMA i varme.ts): p, som fryser, lägger ved på en eld hen hör till när önskan på den (onskanPa) är klart över
// det som ligger på. Poängen är önskan över bränslet gånger plikten, minus avståndet; en i taget vid varje eld
export function eldaVal(s: State, p: Person): { spot: { x: number; y: number }; dur: number; ref?: number; why: string; mal: number } | undefined {
  if (ageOf(p, s.now) < ALDER.hjalper || fuelStock(s) < ELD.hamtaMin || fuelFor(s, p) < ELD.hamtaMin) return undefined; // bara den som har ved att ta (byns, sin egen eller familjens)
  const ppl = living(s), vc = byFryser(ppl);
  let bast: { f: Fire; why: string; mal: number } | undefined, bs = 0;
  for (const f of eldarFor(s, p)) {
    if (!(f.lit || emberOn(s, f)) || eldIVatten(s, f) || !skots(s, f) || upptagen(s, undefined, 'elda', f.id)) continue;
    const { v, egen } = onskanPa(s, p, f, vc);
    if (v < f.fuel * ELD.fyllMarg + ELD.fyllPlus) continue;
    const e = eldXY(s, f), sc = (v - f.fuel) / hearthOf(f).maxFuel * (ELD.valjPlikt + duty(s, p)) - Math.hypot(p.x - e.x - 0.5, p.y - e.y - 0.5) / ELD.valjAvstand;
    if (sc > bs) { bs = sc; bast = { f, why: egen.why, mal: v }; }
  }
  if (!bast) return undefined;
  const k = hamtaSlag(s, p);
  return { spot: fetchSpot(s, k, p, () => takeLimit(s, k, p)), dur: ELD.hamtaTim * HOUR, ref: bast.f.id, why: bast.why, mal: bast.mal };
}
// sättet tanda i värmen (VARMA i varme.ts): en släckt eld som någon som hör till den vill ha tänds av en som kan, en i taget vid varje eld.
// Med en brand går hen först till elden som brinner (steg 10.6.12), annars direkt till eldstaden
export function tandaVal(s: State, p: Person): { spot: { x: number; y: number }; dur: number; ref?: number; why: string; brand?: 'hamta' | 'bar'; kalla?: number } | undefined {
  if (ageOf(p, s.now) < ALDER.ansvar) return undefined;
  const ppl = living(s), vc = byFryser(ppl);
  for (const f of eldarFor(s, p)) {
    if (f.lit || emberOn(s, f)) continue;
    const h = hearthOf(f), { v, egen } = onskanPa(s, p, f, vc);
    if (v < h.maxFuel * ELD.tandVill || egen.v < h.maxFuel * ELD.tandKandidat || eldIVatten(s, f) || !skots(s, f) || upptagen(s, p, 'tanda', (t, q) => (t.ref ?? s.fire.id) === f.id && iHelaForradet(() => canLight(s, q, f)))) continue; // en annan tänder redan, om hen kan
    if (!kanTanda(s, p, f)) continue;
    const sa = tandSatt(s, p, f);
    if (!sa) continue;
    const at = sa.kalla ? vidEld(s, sa.kalla, (rnd(s, 'eld', p) - 0.5) * 1.2, 1.3) : tandPlats(s, f, p);
    return { spot: at, dur: ELD.tandTim * HOUR, ref: f.id, why: `Vill ha eld. ${egen.why}`, ...(sa.kalla ? { brand: 'hamta' as const, kalla: sa.kalla.id ?? -1 } : sa.fackla ? { brand: 'bar' as const } : {}) };
  }
  return undefined;
}
// arbetet som behöver en eld som brinner tänder den och lägger på ved först (registret ELDARBETEN i eldarbeten.ts)
// elden närmast p som brinner, annars den p hör till: där görs det som går vid vilken eld som helst
export const narmasteEld = (s: State, p: Person) => eldarOf(s).filter(f => f.lit && !eldIVatten(s, f)).sort((a, b) => avstandTill(s, p, a) - avstandTill(s, p, b))[0] ?? hemEld(s, p);
const avstandTill = (s: State, p: Person, f: Fire) => { const e = eldXY(s, f); return Math.hypot(p.x - e.x - 0.5, p.y - e.y - 0.5); };
// bränslet elden f behöver för arbetet act, högst det eldstaden rymmer
export const arbeteBransle = (s: State, p: Person, act: Act, f: Fire) => { const e = ELDARBETEN[act]; return e ? Math.min(hearthOf(f).maxFuel, brinnTakt(s, f) * e.tim(s, p)) : 0; };
// det p gör först för arbetet act: tänder elden eller lägger på ved så att den brinner arbetet ut. Inget när elden redan brinner
// nog, när någon annan redan tänder den eller lägger på, eller när p inte kan (ok säger då om arbetet ändå kan göras: elden brinner).
// Elden tänds och matas som ens eget arbete, också när arbetet vid den görs åt ett företag (tjanst.ts, steg 16.3.239).
// tid = så många sekunder det väntas ta: vägen, och försöken med tänddonet (steg 16.3.491)
export const eldForst = (s: State, p: Person, act: Act) => iTjanst(p, undefined, () => eldForstNu(s, p, act));
function eldForstNu(s: State, p: Person, act: Act): { ok: boolean; tid?: number; gor?: { act: 'tanda' | 'elda'; spot: { x: number; y: number }; dur: number; ref?: number; why: string; brand?: 'hamta' | 'bar'; kalla?: number } } {
  const e = ELDARBETEN[act], f = e?.eld(s, p);
  if (!e || !f) return { ok: true }; // ingen eld behövs (vid stationen har arbetet sin egen)
  if (eldIVatten(s, f)) return { ok: false };
  const andra = (a: Act) => upptagen(s, p, a, t => (t.ref ?? s.fire.id) === f.id);
  const vad = ACT_NAMN(act), why = (gor: string) => `${vad}, men först ${gor}`;
  if (!f.lit && !emberOn(s, f)) {
    if (andra('tanda') || ageOf(p, s.now) < ALDER.ansvar || !kanTanda(s, p, f)) return { ok: false };
    const sa = tandSatt(s, p, f);
    if (!sa) return { ok: false };
    const at = sa.kalla ? vidEld(s, sa.kalla, (rnd(s, 'eld', p) - 0.5) * 1.2, 1.3) : tandPlats(s, f, p);
    return { ok: true, tid: sa.tid, gor: { act: 'tanda', spot: at, dur: ELD.tandTim * HOUR, ref: f.id, why: why(`tänder ${han(p)} elden`), ...(sa.kalla ? { brand: 'hamta' as const, kalla: sa.kalla.id ?? -1 } : sa.fackla ? { brand: 'bar' as const } : {}) } };
  }
  const behov = arbeteBransle(s, p, act, f);
  if (f.fuel >= behov * ELD.arbeteMarg || andra('elda') || ageOf(p, s.now) < ALDER.hjalper || fuelStock(s) < ELD.hamtaMin || fuelFor(s, p) < ELD.hamtaMin) return { ok: f.lit };
  const k = hamtaSlag(s, p);
  const lager = fetchSpot(s, k, p, () => takeLimit(s, k, p)), at = eldXY(s, f);
  return { ok: true, tid: (Math.hypot(lager.x - p.x, lager.y - p.y) + Math.hypot(at.x + 0.5 - lager.x, at.y + 0.5 - lager.y)) / kroppFart(p, s.now), gor: { act: 'elda', spot: lager, dur: ELD.hamtaTim * HOUR, ref: f.id, why: why(`lägger ${han(p)} ved på elden`) } };
}
// turens mål (steg 13.10.7): det den som samlar gick ut efter och plockar tills händerna är fulla eller passet är slut. Hö och
// kvistar åt den som hämtar tändmaterial, annars höet eller grenarna uppgiften hämtar till ett bygge, ett projekt eller förrådet
// (tändmaterialet är raderna med fältet tand i MATERIALMAL, tandSlag i forradsmal.ts, steg 16.3.124)
export const arTand = (k?: string): k is Tand => !!k && tandRoll(k) !== undefined;
export const turMal = (t: Task): readonly Tand[] | undefined => t.tandmat ? tandSlag() : t.act === 'samla' && arTand(t.hamtar) ? [t.hamtar] : undefined;
// det av turens mål som fattas till elden (tandBuffert), med det hen redan bär; annars allt av det. Valet av plats (tandStalle) och
// rundan (steg.ts) letar efter samma sak (steg 16.3.498)
export const tandFattas = (s: State, tk: Pick<Task, 'items'>, mal: readonly Tand[]) => { const f = mal.filter(k => amountOf(s, k) + (tk.items?.[k] ?? 0) < tandBuffert(s, k)); return f.length ? f : mal; };
// den närmaste rutan från p med allt av slagen (steg 12.1.39), och annars med något av dem: dit går den som hämtar tändmaterial, hö
// eller grenar först. Hö och kvistar finns nästan överallt, så det är oftast ett par rutor bort. Bara rutor som går att nå till
// fots; finns ingen inom r finns inget att hämta i närheten, och då väljs något annat (steg 16.3.498)
export function tandStalle(s: State, p: Person, slag: readonly Tand[] = tandSlag(), r = 12): { x: number; y: number } | undefined {
  const x0 = Math.floor(p.x), y0 = Math.floor(p.y), gar = garTill(s, p);
  for (const alla of slag.length > 1 ? [true, false] : [true]) {
    let bast: { x: number; y: number } | undefined, bd = Infinity;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const d = Math.hypot(dx, dy);
      if (d > r + 0.01 || d >= bd) continue;
      const x = x0 + dx, y = y0 + dy, har = (k: Tand) => tandPaRutan(s, k, x, y) > 0; // (tandPaRutan: inget i vattnet eller under en vägg)
      if (!(alla ? slag.every(har) : slag.some(har)) || blocked(s, x + 0.5, y + 0.5) || !gar(x, y)) continue;
      bast = { x: x + 0.5, y: y + 0.5 }; bd = d;
    }
    if (bast) return bast;
  }
  return undefined;
}
// ---------- tändmaterialet på rutan (steg 9.3.4) ----------
// Var varje slag finns, hur många saker en full ruta har och hur fort de växer tillbaka står på dess rad i MATERIALMAL (Tandrad i
// forradsmal.ts, steg 16.3.204): i gräset (höet är gräset självt, hoPaRutan, steg 10.10.9) eller som kvistar på all mark, flera
// hela saker per ruta efter årstiden. Det som plockats av det på marken står i s.plockat, varje slag för sig
export type Tand = Materialslag; // ett tändmaterial (tandSlag i forradsmal.ts, steg 16.3.124)
const tandKey = (k: Tand, r: { nyckel?: string }, i: number) => `${r.nyckel ?? k}:${i}`; // det i gräset tas ur gräset och har ingen rad i s.plockat
// det som plockats på en ruta (s.plockat, nyckeln key) och inte vuxit tillbaka, när ater saker växer tillbaka per dygn. En rad
// som vuxit tillbaka helt tas bort. Kvistarna här och grenarna och stenarna i rundan (steg.ts) använder den
export function plockatKvar(s: State, key: string, ater: number) {
  const r = s.plockat?.[key];
  if (!r) return 0;
  const kvar = r.n - Math.floor((s.now - r.t) / DAY * ater);
  if (kvar <= 0) { delete s.plockat![key]; return 0; }
  return kvar;
}
export function tandPaRutan(s: State, k: Tand, x: number, y: number): number {
  const r = tandRad(k);
  if (!r || x < 0 || y < 0 || x >= W || y >= H) return 0;
  const g = groundOf(s), i = y * W + x, t = g.tiles[i];
  if (t === T.Vatten || t === T.Sten || isWall(s, x + 0.5, y + 0.5)) return 0; /* inget hö och inga kvistar under en vägg */
  if (r.finns === 'gras') return hoPaRutan(s, x, y);
  const full = Math.floor(r.saker * (iIstiden(ageIndex(s)) ? ARSTID.grenarIstid : 1) * grenFaktor(g, i) + 1e-9);
  return Math.max(0, full - plockatKvar(s, tandKey(k, r, i), r.ater));
}
// höet är gräset (steg 10.10.9): högt och kort gräs på öppen mark, inte under träd, på en buske, i hagen eller på ängen. Ett hö
// är MARK.hoTacke av gräset, ner till stubben (MARK.stubb); det växer tillbaka med gräset (growGround i mark.ts)
export function hoPaRutan(s: State, x: number, y: number) {
  const g = groundOf(s), i = y * W + x, c = g.cover[i];
  if (c < BAR || !isSoil(g.tiles[i]) || g.trees[i] >= VAG.ungskog || arBuske(g, i) || hageAt(s, x, y) || angAt(s, x, y)) return 0;
  return Math.max(0, Math.floor((Math.min(1, c) - MARK.stubb) / MARK.hoTacke + 1e-9));
}
// en sak tändmaterial tas från rutan
export function tandPlocka(s: State, k: Tand, x: number, y: number) {
  const r = tandRad(k), i = y * W + x;
  if (!r) return;
  if (r.finns === 'gras') { const g = groundOf(s); g.cover[i] = Math.max(MARK.stubb, Math.min(1, g.cover[i]) - MARK.hoTacke); return; }
  const key = tandKey(k, r, i);
  (s.plockat ??= {})[key] = { n: plockatKvar(s, key, r.ater) + 1, t: s.now };
}
// så många dygn bränslet i förrådet räcker
export function woodDays(s: State) { return fuelStock(s) / vedPerDygn(s); }
// så mycket ved elden bränner på ett dygn
export const vedPerDygn = (s: State) => hearthOf(s.fire).burn * 24;

// ---------- ved till elden ----------
// Den enkla eldstaden ägs av hela byn, men veden följer det vanliga ägandet: man eldar med byns ved, sin egen och
// familjens
// (vem som hämtar väljs längre upp i filen, bland dem som har ved att ta). Den som fryser när elden behöver mer ved och inte har
// någon ber om den som gåva, och stjäl först när kylan håller på att döda hen: hen hämtar då den andras ved till elden.
export const VED: Behov = {
  id: 'ved', namn: 'ved', get slag() { return bransleSlag(); }, get per() { return branslePer(); }, get vanligt() { return bransleSlag()[0]; }, minst: 0.5, // allt bränsle i SAKER (steg 16.3.122), med vad ett värmer
  mangd: () => 1, // en famn
  kvar: () => 3, // så mycket ved som brinner på sex timmar
  behover: (s, p) => { const f = hemEld(s, p); return p.warm < KROPP.fryser && (f.lit || emberOn(s, f)) && f.fuel < onskanPa(s, p, f).v; },
  fara: (_s, p) => p.warm < KROPP.frysdod ? 1 - p.health : 0, // man fryser ihjäl när kroppsvärmen är nästan slut, och hälsan sjunker
  // stölden: p hämtar den andras ved till elden (steg.ts räknar den när den tas). Annars hämtar den som väljs längre upp
  anvand: (s, p, fran) => { if (fran !== undefined && ageOf(p, s.now) >= ALDER.hjalper && p.task?.act !== 'sova') fetchFuel(s, p, 'Fryser och tar någon annans ved till elden', fran); return 0; },
};
import { tanke } from './tankar';
