import { agareFor, arbetarAt } from './tjanst';
import { gen } from './ord';
import { KROPP, count, enTill, forstaGang, gjort, living, log, minnasFor, vuxnaOf } from './folk';
import { harSak, hantSkill, knows, tekStorlek } from './teknik';
import { NARA } from './nara';
import { kunnaVikt } from './kunna';
import { clamp, rnd } from './slump';
import { Act, HOUR, State, Person } from './typer';
import { iFraga } from './fraga';
import { ACTS, ACT_LIST, actsOf, laggRedskap, redskapTal, toolRow } from './handlingar';
import { SAKER, SAK_LIST, gruppOf, iSlag, isFood, isTool, sakNamn } from './saker';
import { NORMAL, kvOf, nyKvalitet } from './kvalitet';
import { tingNas, amountOf, gain, iBordan, iRackhall, put, timKvar, use } from './lager';
import { farHjalpaMed, farHjalpaUr, getable, Recept, saknatAv, takeMaterial, takeRecipe, tillHands } from './behov';
import { BYN, addDel } from './egendom';
import { MINNESMAL, eldReserv, fattasAv, foretagBrist, foretagSaknar, villAv, villHaAv } from './forradsmal';
import { type Ting, addTool, freeTools, halvOf, ledigaRedskap, ledigtTing, nTools, ownsFree, slitTing, take, tingOf, wearTool } from './agande';
import { RUS, hornKrok } from './rus';
import { tanke } from './tankar';
import { festNu } from './kultlatt';
import { KLADER, KLADMATERIAL, PLAGG, PLAGG_LIST, kladAv, materialTill, syddMedNal, valMaterial } from './klader';
import { ageIndex, iIstiden, kallTid } from './tid';
import { grundvarde } from './varde';
import { anseendeSym } from './rykten';
import { DORRAR, DORR_LIST } from './byggnad';
import { utanDorr } from './bygg';
import { balans } from './balans';
import { fartVid, kvVid, kanGoras, nyttVid, redskapVid, saknasVid, slitRedskap, slitVid, stationFor } from './stationer';
import { smutsa } from './smuts';
import { formasAvLera, krukaFormad } from './kruka';
import { LJUSGRUPP, LJUSSORTER } from './ljus';
import { SAK_ART, heligtBrutet } from './kultlatt';
import { nyttVarubruk } from './varubruk';

// ---------- balanstal (regel 8) ----------
// Vad byn sparar när den gör redskap (hur många den vill ha står i REDSKAPMAL i forradsmal.ts, steg 6.2.17). Hur mycket ett redskap kräver står i receptet (skaffa.av
// i saker.ts) och läses därifrån (RECEPT); hur länge det håller och vad det ger står i handlingens rad (handlingar.ts).
export const REDSKAP = balans('redskap', {
  nalFart: 3, nalKv: 1.5, // den som syr ett plagg med en järnnål syr så här många gånger fortare, och med kvaliteten nalKv som järnkniven (steg 12.5.3)
  nalPlagg: 40, // så många plagg en järnnål håller (steg 12.1.239)
  kvRedskap: 0.2, // ett redskap med kvaliteten 2 (järnkniven) gör det som görs med det lika mycket bättre som en station med kv 0,2 (steg 12.2.6)
  tak: 1.5, // projekten över bufferten (steg 10.2.74): byn vill ha upp till så här många gånger det den behöver av en grupp
  maskPerGrav: 4, // en grävning ger så här många maskar
  slaktMinDel: 2, // vilt slaktas när det finns minst 1 / Del kanin
  kottMin: 0.8, kottMax: 1.2, kottFull: 20, // slakten ger så stor del av köttet (slakt.kott i DJUR) utan jaktfärdighet, och så stor del med färdigheten Full eller mer
  slitet: 0.25, // ett redskap eller plagg som har så här lite kvar (t.c) är slitet: ett nytt görs medan det håller (underhållet, steg 6.2.12)
  bensylSlits: 0.1, // ett plagg som sys slits bensylen vid slöjdbänken så här mycket (tio plagg per bensyl, steg 2.3.2)
});
// vad ett slag kräver, ur receptet (skaffa.av i saker.ts)
const av = (k: string) => SAKER[k]!.skaffa!.av!;
const REP = av('rep');

// ---------- redskap: spjut ----------
// Ett träspjut är en pinne som täljs spetsig med något vasst, en flintsten eller en yxa. Det vassa används bara som verktyg
// och finns kvar. Ett flintspjut har en flintspets som surras fast med rep, och håller mycket längre. Alla spjut används
// både till fiske och jakt. Med spjut får man fisk mycket oftare än med händerna, men träspjutet slits fort.
// Varje spjut är ett eget ting med skick och ägare (agande.ts); den som fiskar eller jagar har det i handen.
// Vad ett redskap ger i ett arbete och hur länge det håller står i handlingens rad (handlingar.ts).
// sömnaden (steg 12.5.3, 12.1.239): plaggen som inte smids sys, och var och en har en rad för järnnålen i ACTS.redskap, som
// håller REDSKAP.nalPlagg plagg. Raden har ingen text för att ta den i valet: den som syr tar en ledig nål när arbetet börjar (taNal)
const SYDDA = new Set<string>(PLAGG_LIST.filter(g => !(PLAGG[g] as { station?: string }).station));
for (const a of SYDDA) if (a in ACTS) laggRedskap(a as Act, 'jarnnal', { haller: REDSKAP.nalPlagg });
// redskapen i ett arbete i grupper av sådana som kan ersätta varandra (alla spjut), det bästa först
export function toolGroups(act: Act) {
  const g: Record<string, string[]> = {};
  for (const k in ACTS[act].redskap ?? {}) (g[gruppOf(k)] ??= []).push(k);
  return g;
}
export const SPJUT = toolGroups('jakt').spjut; // det bästa först
export const SPJUT_FORSOK = ACTS.fiske.redskap!.fiskespjut.haller!; // så många fiskeförsök (fem minuter vardera) ett träspjut håller
export const isSpear = (k?: string) => !!k && gruppOf(k) === 'spjut';
export const spears = (s: State) => SPJUT.reduce((a, k) => a + nTools(s, k), 0);
// ett ledigt redskap av några slag: sitt eget först, annars det bästa som ingen annan arbetar med (agande.ts)
export const freeOfKinds = (s: State, p: Person, ks: string[]) => ks.find(k => ownsFree(s, p, k)) ?? ks.find(k => ledigaRedskap(s, p, k) > 0) ?? ks.find(k => freeTools(s, p, k) > 0);
export const freeSpear = (s: State, p: Person) => freeOfKinds(s, p, SPJUT);
// slitage på redskapet i handen: n av det handlingen slits per (ACTS.slits: träd, kaniner, fiskeförsök, djur eller det som
// samlas, steg 2.3.12), så att ett redskap räcker lika länge hur fort arbetet än går. Går det sönder räknas det, och första
// gången står det i loggen. Alla redskap slits så (steg 2.2.1); dessutom slits allt sakta där det ligger eller bärs (wearStore i lager.ts)
export function wearUsed(s: State, p: Person, n: number) {
  const r = toolRow(p.task), k = p.task?.tool;
  if (!r?.haller || !k) return;
  if (!wearTool(s, p, k, n / r.haller)) return;
  const tr = SAKER[k]?.trasig, forsta = tr ? forstaGang(s, tr.stat) : false;
  if (p.task) { p.task.tool = undefined; if (r.kravs) p.task.until = s.now; } // utan yxan slutar man fälla och hugga
  if (tr?.text && forsta) log(s, tr.text.replace('{namn}s', gen(p.name)).replace('{namn}', p.name), 'world', [p.id]);
}
// ---------- rep ----------
// Rep tvinnas av växtfibrer (hö) av den som kan det, vid slöjdbänken (stationer.ts) och fortare där, annars för hand vid
// elden, eller tas från senor när vilt slaktas. Det är samma rep
// oavsett material. Rep behövs till flintspjut och metspö.
export const REP_TIMME = 60 / SAKER.rep!.skaffa!.min!; // rep per timme
// receptet när repet fattas byn eller den p arbetar åt, och p kan tekniken; eldens del av höet sparas (steg 10.2.7). Fattas höet
// hämtas det genom arv (projekt.ts), som till allt annat material (steg 16.3.239)
export const receptRep = (s: State, p: Person): Recept | undefined => { const r = SAKER.rep!.skaffa!; return (!r.tek || knows(p, r.tek)) && fattasAv(s, agareFor(p), 'rep', villHaAv(s, 'rep')) > 0 ? { av: r.av!, spar: m => eldReserv(s, m) } : undefined; };
export const wantsRope = (s: State, p: Person) => { const r = receptRep(s, p); return !!r && !saknatAv(s, p, r.av, r.spar); };
export function twineRope(s: State, p: Person, hours: number, vill: number = villHaAv(s, 'rep')) { // vill: så många rep byn vill ha (fler att byta med handlaren, steg 6.2.11)
  const f = fartVid(s, p, 'tvinna'), bank = f > 1; // vid slöjdbänken
  // höet hen har till hands: det hen hämtat och det som ligger inom räckhåll (steg 11.1.74). Är det slut är arbetet klart
  const n = Math.min(hours * REP_TIMME * f, tillHands(s, p, 'torrgras') / REP.torrgras, vill - amountOf(s, 'rep'));
  if (n <= 1e-9) { if (p.task?.act === 'tvinna') p.task.until = s.now; return; }
  takeMaterial(s, p, 'torrgras', n * REP.torrgras);
  gain(s, p, 'rep', n);
  const first = !(s.stat?.rep);
  count(s, 'rep', n);
  if (first) log(s, `${p.name} började tvinna rep av hö ${bank ? 'vid slöjdbänken' : 'i byn'}.`, 'world', [p.id]);
  if (bank) count(s, 'repBank', n);
}

// ---------- nävern (steg 16.3.54) ----------
// Nävern täljs ur en ved med kniven eller yxan (RECEPT.naver: verktyget och hur många näver en ved ger) när byns projekt saknar
// den (facklan, näveraskan; projektet naver i projekt.ts). Verktyget är det första i receptet som p har ledigt
// Nävern räknas som till hands nära byn (NARA, naraByn i fynd.ts, steg 16.3.55) när den kan täljas: materialet i receptet finns
// i byn (veden) och någon har ett av verktygen (kniven eller yxan), som virket ur en fälld stam (skog.ts). Så kommer man på det
// som görs av näver (facklan) också när ingen näver ligger i förrådet
NARA.naver = s => (r => Object.keys(r.av ?? {}).every(k => harSak(s, k)) && Object.keys(r.verktyg ?? {}).some(k => harSak(s, k)))(SAKER.naver!.skaffa!);
export const naverVerktyg = (s: State, p: Person) => Object.keys(SAKER.naver!.skaffa!.verktyg ?? {}).find(k => freeTools(s, p, k) > 0);
// arbetet är klart: veden tas, nävern läggs i förrådet och verktyget i handen slits
export function taljaKlar(s: State, p: Person) {
  const r = SAKER.naver!.skaffa!, av = r.av ?? {};
  if (saknatAv(s, p, av, () => 0)) return;
  for (const [q, n] of Object.entries(av)) takeMaterial(s, p, q, n);
  const n = r.ger ?? 1;
  gain(s, p, 'naver', n); count(s, 'naver', n); count(s, 'naverTaljd', n); // det som täljts i arbetet, utan nävern vid tändningen (eld.ts)
  wearUsed(s, p, 1);
  if (forstaGang(s, 'naverTalja')) log(s, `${p.name} täljde näver ur en ved till byns förråd.`, 'world', [p.id]);
}

// ---------- redskap: metspö ----------
// Ett metspö görs av en gren, ett rep och en krok av ben. Mask grävs fram före fisket och sätts på kroken; varje napp
// tar en mask. Med metspö nappar fisken oftare och sitter kvar bättre än på spjutet.

// ---------- redskap: korg ----------
// En korg flätas av hö av den som kan det. Med korg bär man hem mer från varje tur och spiller mindre bär.
// Korgen slits för varje sak som samlas i den (haller i handlingar.ts).

// ---------- redskap: kniv och slakt ----------
// En flintkniv är en vass flintskärva med ett skaft. Utan kniv och slaktbänk äter byn direkt av det fällda djuret. Med kniv
// slaktas det vid slaktbänken till mer kött, två ben och ett skinn. Ett djur med senor ger dessutom ibland ett rep, men bara om den som
// slaktar kan tekniken Rep (fisk har inga senor). Köttet och skinnet är eget för varje art (kaninkött, vargkött, kaninskinn,
// vargskinn; steg 3.7.14), men benen är samma sak. Talgen, djurfettet, är också samma sak för alla arter: kaninen ger 1, vargen 3
// (rådjuret 2 och björnen 6 när de kommer; steg 6.3.5).
// Jaktfärdigheten avgör hur mycket kött man får ut av djuret (kottFaktor, steg 2.2.3).
// Kniven kräver en flinta utöver den som sparas att tända eld med. Fisken rensas med händerna till fiskkött.
// Viltet slaktas och fisken rensas bara vid slaktbänken (bara i STATIONER, stationer.ts; Björn, steg 2.2.6 och 2.2.8); innan
// byn har en äts de som de är. Den som slaktar måste ha en kniv: bänkens, som ligger kvar där, eller sin egen.
// DJUR: varje art som fångas. sak = saken den ligger i förrådet som, mat = hur mycket av saken ett djur är (uppätet som
// det är), slakt = det ett djur ger slaktat eller rensat, rep = chansen per djur att senorna blir ett rep, timme = djur per
// timme, maxTim = arbetet varar högst så här många timmar, act = arbetet där det görs (vid slaktbänken), kniv = det kräver en kniv (och att man kan tekniken), minDel = det görs när
// det finns minst 1 / minDel djur, stat = räknas (i djur), forsta = loggen första gången. En ny art blir en rad här (fler
// fiskar: steg 7.4.3). kott = köttet, som blir mer med jaktfärdigheten (kottAv). Flera arter kan ha samma arbete (kaninen och
// vargen slaktas): arbetet tar den art som ruttnar först i förrådet (forstRuttnar, steg 13.8.13). Allt är hela saker (steg 3.6.13). Kött, ben och skinn har inget recept i saker.ts och är värda
// golvet för sin nivå (varde.ts); där receptet finns (skaffa.av, som fisken av en abborre) kontrollerar scenariot "djur" att
// det stämmer med raden här.
export interface Djurart { sak: string; kott?: string; mat: number; slakt: Record<string, number>; rep: number; timme: number; maxTim: number; act: Act; kniv?: true; minDel: number; stat: string; forsta: string; del?: string; skinn?: Record<string, number>; art?: string; vinter?: Record<string, string> } // del = styckdelen när djuret är för tungt att bära och skinn = det som dras av när det styckas (styckning.ts, steg 6.6.1); strid = hur djuret slåss (strid.ts, steg 3.7.5)
// ett djur som slaktas med kniven vid slaktbänken: arbetet slakta i högst två timmar, ett djur i taget, om inget annat sägs
const slaktas = <T extends Omit<Djurart, 'act' | 'maxTim' | 'minDel'> & Partial<Djurart>>(d: T) => ({ act: 'slakta' as Act, kniv: true as const, maxTim: 2, minDel: 1, ...d });
export const DJUR = {
  kanin: slaktas({ art: 'kanin', sak: 'vilt', kott: 'kott', mat: 2, // en kanin är två fällt vilt (4 kg styck sedan steg 4.5.5.1)
    slakt: { kott: 3, ben: 2, skinn: 1, talg: 1 }, vinter: { skinn: 'vitskinn' }, // två ben, så att benspaden kommer tidigare (steg 12.1.151)
    rep: 0.15, timme: 15, minDel: REDSKAP.slaktMinDel, stat: 'slaktat', forsta: '{namn} slaktade byns första vilt med en flintkniv. Det gav mer kött, ben och ett skinn.' }),
  abborre: { sak: 'abborre', mat: 1, slakt: { fisk: 1 }, rep: 0, timme: 30, maxTim: 1, act: 'rensa', minDel: 1, stat: 'rensat', forsta: '{namn} rensade byns första abborre. Den blev fiskkött.' },
  gadda: { sak: 'gadda', mat: 1, slakt: { gaddkott: 2 }, rep: 0, timme: 20, maxTim: 1, act: 'rensa', minDel: 1, stat: 'rensatGadda', forsta: '{namn} rensade byns första gädda. Den gav två bitar kött.' },
  braxen: { sak: 'braxen', mat: 1, slakt: { braxkott: 2 }, rep: 0, timme: 20, maxTim: 1, act: 'rensa', minDel: 1, stat: 'rensatBraxen', forsta: '{namn} rensade byns första braxen.' }, // steg 9.6.17
  sik: { sak: 'sik', mat: 1, slakt: { sikkott: 1 }, rep: 0, timme: 30, maxTim: 1, act: 'rensa', minDel: 1, stat: 'rensatSik', forsta: '{namn} rensade byns första sik.' },
  mort: { sak: 'mort', mat: 2, slakt: { mortkott: 1 }, rep: 0, timme: 40, maxTim: 1, act: 'rensa', minDel: 2, stat: 'rensatMort', forsta: '{namn} rensade byns första mörtar.' },
  varg: slaktas({ art: 'varg', sak: 'varg', kott: 'vargkott', mat: 1, slakt: { vargkott: 12, ben: 3, vargskinn: 1, talg: 3, vargtand: 4 }, del: 'vargdel', skinn: { vargskinn: 1 }, rep: 0.6, timme: 2, stat: 'slaktatVarg', forsta: '{namn} slaktade byns första varg. Den gav mycket kött, ben och ett tjockt vargskinn.' }), // snabb och svår att träffa, duckar men parerar inte och biter hårt (steg 3.7.1)
  // rådjuret (steg 6.6.2, djur.ts): skyggt och snabbt, fälls med spjut och styckas av den som inte orkar bära det helt
  radjur: slaktas({ art: 'radjur', sak: 'radjur', kott: 'radjurkott', mat: 1, slakt: { radjurkott: 8, ben: 2, radjursskinn: 1, talg: 2 }, del: 'radjurdel', skinn: { radjursskinn: 1 }, rep: 0.4, timme: 2, stat: 'slaktatRadjur', forsta: '{namn} slaktade byns första rådjur. Det gav kött, ben, talg och ett mjukt skinn.' }),
  // fåret och geten (steg 9.8.7, boskap.ts): ett tamdjur som avlivats slaktas vid slaktbänken som viltet
  far: slaktas({ art: 'far', sak: 'slaktfar', kott: 'farkott', mat: 1, slakt: { farkott: 7, ben: 2, farskinn: 2, talg: 2, djurhorn: 2 }, rep: 0.4, timme: 2, stat: 'slaktatFar', forsta: '{namn} slaktade byns första får. Det gav kött, ben, talg, skinn och horn.' }),
  get: slaktas({ art: 'get', sak: 'slaktget', kott: 'getkott', mat: 1, slakt: { getkott: 6, ben: 2, getskinn: 2, talg: 1, djurhorn: 2 }, rep: 0.4, timme: 2, stat: 'slaktatGet', forsta: '{namn} slaktade byns första get. Den gav kött, ben, talg, skinn och horn.' }),
  gris: slaktas({ art: 'gris', sak: 'slaktgris', kott: 'svinkott', mat: 1, slakt: { svinkott: 10, ben: 2, svinskinn: 1, talg: 5 }, rep: 0.4, timme: 2, stat: 'slaktatGris', forsta: '{namn} slaktade byns första gris. Den gav fläsk, ben, mycket talg och ett skinn.' }), // steg 10.10.13
  ko: slaktas({ art: 'ko', sak: 'slaktko', kott: 'kokott', mat: 1, slakt: { kokott: 20, ben: 5, kohud: 4, talg: 5, djurhorn: 2 }, rep: 0.4, timme: 2, stat: 'slaktatKo', forsta: '{namn} slaktade byns första ko. Den gav kött, ben, talg, skinn och horn.' }),
  // fågeln (steg 6.6.3, djur.ts): en art med tre utseenden, liten och svår att träffa med spjutet; styckas inte och ger lite kött och fjädrar
  fagel: slaktas({ art: 'fagel', sak: 'fagel', kott: 'fagelkott', mat: 1, slakt: { fagelkott: 1, fjadrar: 1 }, rep: 0, timme: 12, maxTim: 1, stat: 'slaktatFagel', forsta: '{namn} plockade och slaktade byns första fågel. Den gav lite kött och fjädrar.' }),
  // björnen (steg 6.6.6, bjorn.ts): stark och uthållig, jagas bara av en stor grupp med spjut, och styckas alltid där den föll.
  // Den ger mycket kött, sex talg och ett björnskinn
  bjorn: slaktas({ art: 'bjorn', sak: 'bjorn', kott: 'bjornkott', mat: 1, slakt: { bjornkott: 30, ben: 6, bjornskinn: 1, talg: 6 }, del: 'bjorndel', skinn: { bjornskinn: 1 }, rep: 1, timme: 1, maxTim: 3, stat: 'slaktatBjorn', forsta: '{namn} slaktade byns första björn. Den gav mer kött än något annat djur, mycket talg och ett tjockt björnskinn.' }), // tung och långsam men slår hårt (steg 6.6.5)
  bjorndel: slaktas({ art: 'bjorn', sak: 'bjorndel', kott: 'bjornkott', mat: 1, slakt: { bjornkott: 5, ben: 1, talg: 1 }, rep: 0.2, timme: 4, stat: 'slaktatBjorndel', forsta: '{namn} slaktade byns första björnstycke. Det gav mycket kött, ben och talg.' }),
  // vildsvinet (steg 10.10.4, djur.ts): styckas i tre stycken där det föll, och skinnet dras av då
  vildsvin: slaktas({ art: 'vildsvin', sak: 'vildsvin', kott: 'svinkott', mat: 1, slakt: { svinkott: 12, ben: 3, svinskinn: 2, talg: 4 }, del: 'vildsvindel', skinn: { svinskinn: 2 }, rep: 0.5, timme: 2, stat: 'slaktatVildsvin', forsta: '{namn} slaktade byns första vildsvin. Det gav fläsk, ben, mycket talg och två borstiga skinn.' }),
  vildsvindel: slaktas({ art: 'vildsvin', sak: 'vildsvindel', kott: 'svinkott', mat: 1, slakt: { svinkott: 4, ben: 1, talg: 1 }, rep: 0.2, timme: 4, stat: 'slaktatVildsvindel', forsta: '{namn} slaktade byns första vildsvinsstycke. Det gav fläsk, ben och talg.' }),
  radjurdel: slaktas({ art: 'radjur', sak: 'radjurdel', kott: 'radjurkott', mat: 1, slakt: { radjurkott: 4, ben: 1, talg: 1 }, rep: 0.2, timme: 4, stat: 'slaktatRadjurdel', forsta: '{namn} slaktade byns första rådjursstycke. Det gav kött och ben.' }),
  // en styckad varg (steg 6.6.1, styckning.ts): två delar som slaktas var för sig; skinnet drogs av när den styckades
  vargdel: slaktas({ art: 'varg', sak: 'vargdel', kott: 'vargkott', mat: 1, slakt: { vargkott: 6, ben: 2, talg: 1 }, rep: 0.3, timme: 4, stat: 'slaktatVargdel', forsta: '{namn} slaktade byns första vargstycke. Det gav mycket kött och ben.' }),
} satisfies Record<string, Djurart>;
export const DJURARTER: readonly Djurart[] = Object.values(DJUR);
// av arterna som kan slaktas eller rensas tas den som ruttnar först i förrådet, som när man äter (steg 13.8.13): den vars första
// stack är förstörd soonest, med det som sliter på den just nu (timKvar i lager.ts). Med p räknas bara stackarna där p får arbeta
// med något (farHjalpaUr, steg 16.3.570)
export function forstRuttnar(s: State, arter: Djurart[], p?: Person): Djurart | undefined {
  if (arter.length < 2) return arter[0];
  let bast: Djurart | undefined, bt = Infinity;
  const far = p && farHjalpaUr(s, p);
  for (const a of arter) { const t = timKvar(s, q => q.k === a.sak && (!far || far(q))); if (!bast || t < bt) { bast = a; bt = t; } }
  return bast;
}
// det råa köttet och skinnet som bara arten ger (steg 10.3.15): kultlatt.ts frågar om det är heligt
for (const d of DJURARTER as Djurart[]) if (d.art) for (const k of [...Object.keys(d.slakt), ...Object.values(d.vinter ?? {})]) if (k === d.kott || k in (d.skinn ?? {}) || /skinn$/.test(k)) SAK_ART[k] = d.art;
// det ett djur av arten ger utöver maten när det slaktas: skinnet, benen, talgen och repet av senorna (chansen per djur, när någon
// kan tekniken Rep). Under istiden den sort som vintern ger (vinter)
export function slaktBitar(s: State, dj: Djurart, ai: number): Record<string, number> {
  const ut: Record<string, number> = {}, vinter = iIstiden(ai);
  for (const [k, v] of Object.entries(dj.slakt)) if (!isFood(k)) { const kk = vinter ? dj.vinter?.[k] ?? k : k; ut[kk] = (ut[kk] ?? 0) + v; }
  if (dj.rep > 0 && living(s).some(p => knows(p, 'rep'))) ut.rep = (ut.rep ?? 0) + dj.rep;
  return ut;
}
// så mycket av materialet m en enhet av saken sak (ett fällt vilt) ger när den slaktas (steg 16.3.58): det djuret ger delat med
// hur många enheter av saken djuret är (mat; en hare är två fällt vilt och ger ett skinn och två ben). En sak som inte är ett djur är sig själv
export function slaktPerSak(s: State, sak: string, m: string): number {
  const dj = DJURARTER.find(d => d.sak === sak);
  return dj ? (slaktBitar(s, dj, ageIndex(s))[m] ?? 0) / dj.mat : sak === m ? 1 : 0;
}
// det en portion av saken sak (det arbetet ger, jaktens 'vilt') ger utöver maten när den slaktas (steg 16.2.8), per portion kött.
// Inget när byn inte kan slakta (stationen eller kniven saknas): då äts viltet som det är
export function bitarPerPortion(s: State, sak: string, ai: number): Record<string, number> {
  const dj = DJURARTER.find(d => d.sak === sak), ut: Record<string, number> = {};
  if (!dj || !kanGoras(s, dj.act) || dj.kniv && nTools(s, 'kniv') < 1) return ut;
  const F = Object.entries(dj.slakt).reduce((n, [k, v]) => n + (isFood(k) ? v : 0), 0);
  if (F <= 0) return ut;
  const b = slaktBitar(s, dj, ai);
  for (const k in b) ut[k] = b[k] / F;
  return ut;
}
// så många av saken sak ett helt djur är: en hare är två fällt vilt. Det som inte är ett djur tas ett i taget
const HELT_DJUR = new Map(DJURARTER.filter(d => d.art).map(d => [d.sak, d.mat]));
export const heltDjur = (sak: string) => HELT_DJUR.get(sak) ?? 1;
export const KANIN = DJUR.kanin.mat; // så mycket mat en kanin är, uppäten som den är: två fällt vilt (saker.ts)
export const SLAKT = DJUR.kanin.slakt; // det en kanin ger slaktad
const knives = (s: State) => nTools(s, 'kniv');
// så många djur av arten som finns i förrådet, eller som p får slakta eller rensa, vems de än är utom kyrkans (farHjalpaMed, steg 16.3.570): valet,
// passets längd, hämtningen (HAMTAS) och arbetet frågar samma sak. I arbetet åt
// ett företag ägarens, när hen saknar en vara djuret ger (steg 16.3.239)
export const slaktVaror = (art: Djurart) => [...Object.keys(art.slakt), ...Object.values(art.vinter ?? {})];
export const djurKvar = (s: State, art: Djurart, p?: Person) => { const at = p && arbetarAt(p); return at !== undefined && !(foretagBrist(s, at, slaktVaror(art)) > 0) ? 0 : (p ? farHjalpaMed(s, p, art.sak) : amountOf(s, art.sak)) / art.mat; };
// de av dem som ligger inom räckhåll, och det hen bär
export const djurTillHands = (s: State, p: Person, art: Djurart) => iRackhall(p.x, p.y, () => farHjalpaMed(s, p, art.sak)) / art.mat;
// p kan slakta eller rensa arten så när som på redskapet: byn har stationen om det bara görs där (viltet och fisken vid slaktbänken),
// det finns tillräckligt som p får arbeta med, hen kan kniven eller äger en köpt (om det behövs, steg 4.5.4.16), och ingen annan gör det redan
export const kanBearbeta = (s: State, p: Person, art: Djurart) => kanGoras(s, art.act, p) && (!art.kniv || knows(p, 'kniv') || tingOf(s).some(t => t.agare === p.id && iSlag(t.k, 'kniv'))) && djurKvar(s, art, p) >= 1 / art.minDel && (ACTS[art.act]?.plats === 'station' ? !!stationFor(s, art.act, p) : enTill(s, art.act, p)); // en bänk rymmer sin arbetare (steg 10.2.5)
// ... och kan göra det nu: det finns en kniv som ingen annan slaktar med, om det behövs. Utan den görs den först (bearbetbart i val.ts, steg 16.3.604)
export const canProcess = (s: State, p: Person, art: Djurart) => kanBearbeta(s, p, art) && (!art.kniv || freeTools(s, p, 'kniv') >= 1);
// slakta eller rensa i hours timmar. Köttet, benet, skinnet och senorna är deras som ägde djuren, inte den som gör det
export function bearbeta(s: State, p: Person, art: Djurart, hours: number) {
  const n = Math.min(hours * art.timme * redskapTal(art.act, p.task?.tool).fart, djurTillHands(s, p, art)); // det hen har till hands (steg 11.1.74); järnkniven tre gånger så fort (steg 12.2.6)
  if (n <= 0 || art.kniv && knives(s) < 1 || !kanGoras(s, art.act)) { if (p.task) p.task.until = s.now; return; }
  const vems = stycka(s, p, art, n);
  heligtBrutet(s, p, art.art); // det heliga djuret slaktas bara i nöd (steg 10.3.15)
  // senorna blir med liten chans ett helt rep, som tillhör den som ägde mest av djuren
  if (art.rep > 0 && knows(p, 'rep') && amountOf(s, 'rep') < villHaAv(s, 'rep') && rnd(s, 'arbete', p) < n * art.rep) {
    const agare = Object.keys(vems).sort((a, b) => vems[b] - vems[a])[0];
    put(s, 'rep', 1, agare !== undefined ? { [agare]: 1 } : undefined);
    count(s, 'repAvSenor');
  }
  if (art.kniv) wearUsed(s, p, n); // kniven håller för ungefär 250 kaniner
  const first = !(s.stat?.[art.stat]);
  count(s, art.stat, n);
  smutsa(s, art.act, n); // slaktbänken blir blodig (smuts.ts)
  if (first) log(s, art.forsta.replace('{namn}', p.name), 'world', [p.id]);
}
// så stor del av köttet p får ut av djuret: mer ju bättre hen är på jakt. Köttet per djur blir ett helt tal (kottAv)
export const kottAv = (p: Person, m0: number) => Math.max(1, Math.round(m0 * kottFaktor(p)));
export const kottFaktor = (p: Person) => REDSKAP.kottMin + (REDSKAP.kottMax - REDSKAP.kottMin) * clamp(p.skill.jakt / REDSKAP.kottFull, 0, 1);
// det som fångats delas upp: köttet och resten är deras som ägde fångsten
function stycka(s: State, p: Person, art: Djurart, n: number) {
  const vems = use(s, p, art.sak, n * art.mat, false, arbetarAt(p));
  const vinter = art.vinter && iIstiden(ageIndex(s)) ? art.vinter : undefined; // haren är vit under istiden (steg 10.7.22)
  for (const [k, m0] of Object.entries(art.slakt)) { const m = k === art.kott ? kottAv(p, m0) : m0; put(s, vinter?.[k] ?? k, n * m, addDel({}, vems, m / art.mat)); }
  put(s, art.act === 'rensa' ? 'fiskrens' : 'slaktrens', n, addDel({}, vems, 1 / art.mat)); // slaktrensen (steg 9.7.5); fiskrensen blir agn (steg 9.8.7)
  return vems;
}

// ---------- att göra ett redskap som saknas ----------
// Varje redskap med gors i saker.ts görs i ett eget arbete vid slöjdbänken, eller utan bänk inne i byn (steg 2.10.6; korgen bara vid slöjdbänken), som heter som redskapets grupp (yxa, spjut, metspo,
// kniv, korg). Receptet (skaffa.av), tekniken (skaffa.tek), verktyget (skaffa.verktyg), tiden (skaffa.min) och texterna
// (gors) står i sakens rad. Hur många byn vill ha av varje grupp står i REDSKAPMAL (forradsmal.ts). Ett nytt redskap blir en rad i saker.ts, och
// en ny grupp också en rad i REDSKAPMAL (forradsmal.ts) och en handling (handlingar.ts).
// så många minuter det tar att göra en (saker.ts)
export const minOf = (k: string) => SAKER[k]!.skaffa!.min!;
// redskapen som görs, i grupper av sådana som kan ersätta varandra, det bästa först (i den ordning handlingarna tar dem)
const ORDNING = ACT_LIST.flatMap(a => Object.keys(ACTS[a].redskap ?? {}));
const plats = (k: string) => { const i = ORDNING.indexOf(k); return i < 0 ? ORDNING.length : i; };
export const GORS: Record<string, string[]> = {};
for (const k of SAK_LIST) if (SAKER[k]!.gors) (GORS[gruppOf(k)] ??= []).push(k);
for (const ks of Object.values(GORS)) ks.sort((a, b) => plats(a) - plats(b) || (SAKER[b]!.rang ?? 0) - (SAKER[a]!.rang ?? 0)); // järnskölden före träskölden (steg 12.2.8)
// hur många byn har av gruppen g (hur många den vill ha: villAv i forradsmal.ts, steg 6.2.17)
export const harAv = (s: State, g: string) => tingOf(s).reduce((a, t) => a + (gruppOf(t.k) === g && tingNas(s, t) ? 1 : 0), 0); // alla i gruppen, också järnsakerna som smids (steg 12.2.8)
// taket för gruppen g (steg 10.2.74): över det byn behöver är ett till värt mindre ju närmare taket. Det byn minns att den saknade
// (MINNESMAL i forradsmal.ts) höjer målet men ger inga fler utöver det (steg 16.3.209)
export const takAv = (s: State, g: string) => { const v = villAv(s, g); return Math.ceil(Math.max(v, (v - (MINNESMAL[g]?.(s) ?? 0)) * REDSKAP.tak) - 1e-9); };
// ting i gruppen g som kan ersättas av ett bättre (steg 10.2.74): av ett slag som är mindre värt än det bästa någon i byn kan
// göra, eller av sämre kvalitet än normal
export function utbytbara(s: State, g: string): number { return iFraga(s, `utbytbara ${g}`, () => utbytbaraNu(s, g)); }
function utbytbaraNu(s: State, g: string) {
  const ks = GORS[g], kan = ks.filter(k => living(s).some(p => canMake(s, p, k)));
  if (!kan.length) return 0;
  const bast = Math.max(...kan.map(k => grundvarde(k)));
  return tingOf(s).reduce((n, t) => n + (ks.includes(t.k) && tingNas(s, t) && (grundvarde(t.k) < bast - 1e-9 || kvOf(t) < NORMAL) ? 1 : 0), 0);
}
// verktyget som p använder till k (det första som finns), eller undefined. Ett redskap räknas i byn, och en sliten yxa är fortfarande
// en yxa. Ett verktyg som är ett material (stenen bensylen slipas mot) hämtas som receptets material (HAMTAS i hamtning.ts): det räknas
// som där, med det p kan få (getable) utöver det receptet tar av samma slag (steg 16.3.497)
export const verktygFor = (s: State, p: Person, k: string) => Object.keys(SAKER[k]!.skaffa!.verktyg ?? {}).find(m => isTool(m) ? nTools(s, m) >= 1 : getable(s, p, m) >= 1 + (av(k)[m] ?? 0) - 1e-9);
// verktygets ord; har verktyget slitits ut eller gått åt i arbetet står det första (det vanliga) verktyget, aldrig en lucka
const ordFor = (s: State, p: Person, k: string) => { const v = SAKER[k]!.skaffa!.verktyg ?? {}, m = verktygFor(s, p, k) ?? Object.keys(v)[0]; return m ? v[m] : ''; };
// timmarna tills de första djuren som väntar på redskapet k blir dåliga (steg 16.3.604): djuren vars arbete kräver det (kravs i ACTS) när
// byn har stationen men inget redskap i raden. Infinity när inget väntar
export const vantarTim = (s: State, k: string) => actsOf(k).reduce((t, act) => {
  const rad = ACTS[act].redskap!;
  if (!rad[k]!.kravs || !kanGoras(s, act) || tingOf(s).some(q => rad[q.k])) return t;
  const saker = new Set(DJURARTER.filter(d => d.act === act && djurKvar(s, d) >= 1 / d.minDel).map(d => d.sak));
  return saker.size ? Math.min(t, timKvar(s, q => saker.has(q.k))) : t;
}, Infinity);
// det av materialet m som sparas till elden när p gör k: mindre när det som väntar på k blir dåligt innan elden behöver det
const sparasTill = (s: State, k: string, m: string) => eldReserv(s, m, () => vantarTim(s, k));
// p kan få tag i det som behövs till k: verktyget och materialet, och det elden behöver över (sparasTill).
// Materialet tas i behovsstegen (behov.ts): sitt eget, byns, en gåva, och sist en stöld efter samma regel som maten (stjalSak)
const hasRecipe = (s: State, p: Person, k: string) => (!SAKER[k]!.skaffa!.verktyg || !!verktygFor(s, p, k))
  && Object.entries(av(k)).every(([m, n]) => getable(s, p, m) >= n + (iBordan(p, m) >= n ? 0 : sparasTill(s, k, m)) - 1e-9); // 1e-9: avrundningen i förrådet; det hen hämtat till arbetet sparas inte (steg 11.1.74)
// p kan tekniken och kan få tag i det som behövs
export const canMake = (s: State, p: Person, k: string) => { const tek = SAKER[k]!.skaffa!.tek; return (!tek || knows(p, tek)) && hasRecipe(s, p, k) && (!syddMedNal(k) || !!nalTill(s, p, k)); };
// nålen ett plagg av tyg sys med (steg 13.3.4): bennålen på slöjdbänken, som bensylen för skinnkläderna, eller järnnålen,
// som duger lika bra (den som har en ledig järnnål syr med den, och fortare: nalFart). 'jarnnal' när det är järnnålen
function nalTill(s: State, p: Person, k: string) {
  if (harJarnnal(s, p)) return 'jarnnal';
  const t = stationFor(s, gruppOf(k) as Act, p);
  return t ? redskapVid(s, t, 'nal').sort((a, b) => a.c - b.c)[0] : undefined;
}
// det slag i en grupp som byn saknar just nu, när bristen gäller ett visst slag (fängelsets stora kruka, steg 16.1.155); sätts i steg.ts
export const SLAGVILL: Record<string, (s: State) => string | undefined> = {};
// hur mycket byn saknar av slaget k i en sådan grupp (0 till 1): gruppens brist, eller slagets när ett arbete väntar på just det
// (steg 16.3.445). Projektet som gör redskapet väger den (redskap i projekt.ts); sätts i steg.ts
export const SLAGBRIST: Record<string, (s: State, k: string) => number> = {};
// bristen på det slag byn saknar i gruppen g, eller 0 när inget visst slag fattas
export const slagBristNu = (s: State, g: string) => { const k = SLAGVILL[g]?.(s); return k ? SLAGBRIST[g]?.(s, k) ?? 0 : 0; };
// slagen i gruppen g som p gör nu: i arbetet åt ett företag, eller när byn har nog, de slag som fattas i ägarens affär (steg 16.3.239), annars alla
const saljSlag = (s: State, p: Person, g: string): string[] => {
  const ks = GORS[g], salda = s.foretag?.length ? ks.filter(k => foretagSaknar(s, agareFor(p), k) > 0) : [];
  return salda.length && (arbetarAt(p) !== undefined || harAv(s, g) >= villAv(s, g)) ? salda : ks;
};
// slagen i gruppen g som p gör nu: det byn saknar när p kan tekniken till det, annars det som fattas i ägarens affär eller alla (saljSlag). Saknas materialet till det slaget hämtas
// det (receptTill), och inget annat slag, som inte hjälper, görs i stället (steg 16.3.209)
const slagNu = (s: State, p: Person, g: string) => { const v = arbetarAt(p) === undefined ? SLAGVILL[g]?.(s) : undefined, tek = v && SAKER[v]!.skaffa!.tek; return v && (!tek || knows(p, tek)) ? [v] : saljSlag(s, p, g); };
// det slag i gruppen g som p gör: det hen redan har påbörjat, annars det bästa hen kan göra (ett plagg: det material hen
// väljer, materialVal), annars det enklaste, bland slagen som behövs nu (slagNu)
export const kindFor = (s: State, p: Person, g: string) => {
  const halv = halvOf(s, p, GORS[g])?.halv!.gor;
  if (halv) return halv;
  const ks = slagNu(s, p, g);
  if (g === LJUSGRUPP) return ljusVal(ks.filter(k => canMake(s, p, k))) ?? ks.find(k => k === 'talgljus') ?? ks[ks.length - 1];
  if (!(g in PLAGG)) return ks.find(k => canMake(s, p, k)) ?? ks[ks.length - 1];
  const kan = ks.filter(k => canMake(s, p, k));
  return materialVal(s, p, g, kan) ?? ks[ks.length - 1];
};
// ljuset (steg 10.10.24): bland sorterna p kan göra, den som ger flest brinntimmar för materialets värde (LJUSSORTER, ljus.ts)
const ljusVal = (ks: string[]) => { let b: string | undefined, bv = -1; for (const k of ks) { const v = LJUSSORTER[k]!.brinnTim / Math.max(1e-9, Object.entries(av(k)).reduce((n, [m, a]) => n + grundvarde(m) * a, 0)); if (v > bv + 1e-12) { bv = v; b = k; } } return b; };
// ---------- kläderna: valet av material (steg 3.10.12, valMaterial i klader.ts) ----------
// läget när p ska sy ett plagg i gruppen g av något av slagen ks (alla går att göra nu): kylan (hösten, istiden eller någon
// som fryser), hotet (vargar sedda nära byn eller en strid i byn nyligen), vad varje material värmer och skyddar, hur mycket
// som finns kvar, det som behövs till annat (plagg som andra saknar och dörrar som saknas, när någon kan göra dem) och
// värdet. Den som syr åt sig själv (har inget plagg av slaget) och har gott anseende tar det finare (punkt 6)
function materialVal(s: State, p: Person, g: string, ks: string[]) {
  if (ks.length <= 1) return ks[0];
  const ai = ageIndex(s), folk = living(s), nara = (t?: number) => t !== undefined && s.now - t < KLADER.hotTim * HOUR;
  const kyla = kallTid(ai) || folk.some(q => q.warm < KROPP.fryser);
  const hot = (s.vargar ?? []).some(f => nara(f.sedd)) || (s.stridRapporter ?? []).some(m => !m.lek && nara(m.t));
  const lage = ks.map(k => {
    const r = kladAv(k)!, M = KLADMATERIAL[r.mat], till = materialTill(r.plagg, r.mat);
    let behovs = 0;
    for (const q of PLAGG_LIST) if (!PLAGG[q].grupp && PLAGG[q].slag.includes(M.slag)) // stövlarna räknas i skornas grupp (steg 13.2.2)
      behovs += Math.max(0, villAv(s, q) - harAv(s, q) - (q === g ? 1 : 0)) * materialTill(q, r.mat);
    for (const d of DORR_LIST) { const n = (DORRAR[d].av as Record<string, number>)[M.sak]; if (n && folk.some(q => DORRAR[d].tek.every(t => knows(q, t)))) behovs += n * utanDorr(s, d).length; }
    return { k, varme: SAKER[k]!.klad!.varme, skydd: M.skydd, kvar: amountOf(s, M.sak) - till, behovs, till, finhet: M.finhet, varde: grundvarde(k) };
  });
  const egen = !tingOf(s).some(t => (t.agare === p.id || t.bar === p.id) && gruppOf(t.k) === g);
  return valMaterial(lage, { kyla, hot, fin: egen && anseendeSym(s, p.id) === '😇' });
}
// det slag p börjar göra när hen kommer fram, om hen kan (paborjat.ts)
export const borjaTool = (s: State, p: Person, g: string, handel?: string) => { const k = handel && GORS[g].includes(handel) ? handel : kindFor(s, p, g); return canMake(s, p, k) ? k : undefined; };
// arbetet att göra ett redskap av slaget k att byta med handlaren (steg 6.2.11, varorna i val.ts): p kan göra det (eller har
// påbörjat ett av slaget), där det görs, och ingen annan gör ett i gruppen. undefined annars
export function handelTask(s: State, p: Person, k: string) {
  const g = gruppOf(k), ks = GORS[g];
  if (!ks?.includes(k) || !kanGoras(s, g as Act, p) || !enTill(s, g as Act, p)) return undefined;
  const halv = halvOf(s, p, ks)?.halv!.gor;
  if (halv ? halv !== k : !canMake(s, p, k)) return undefined;
  return { act: g as Act, text: SAKER[k]!.gors!.text.replace('{verktyg}', ordFor(s, p, k)), min: minOf(k), tool: k };
}
// p vill göra ett redskap i gruppen g: hen har påbörjat ett eller kan göra ett, byn har färre än den vill, och ingen
// annan gör ett. spar = hö som ska sparas till värmen (ett recept med hö görs bara när byn har så mycket). Det som bara
// görs vid en station (korgen vid slöjdbänken, stationer.ts) görs inte förrän byn har den
export const wantsTool = (s: State, p: Person, g: string, spar = 0) => {
  const ks = saljSlag(s, p, g);
  return kanGoras(s, g as Act, p) && (!!halvOf(s, p, GORS[g]) || slagNu(s, p, g).some(k => canMake(s, p, k) && (!av(k).torrgras || amountOf(s, 'torrgras') >= spar)))
    && (harAv(s, g) < takAv(s, g) && villAv(s, g) > 0 || foretagBrist(s, agareFor(p), ks) > 0) && enTill(s, g as Act, p); // också över bufferten, upp till taket (steg 10.2.74), och det ägarens affär säljer (steg 15.1.97)
};
// så många i gruppen g som inte är slitna
export const osliten = (s: State, g: string) => tingOf(s).reduce((n, t) => n + (GORS[g].includes(t.k) && t.c >= REDSKAP.slitet && tingNas(s, t) ? 1 : 0), 0);
// underhållet (steg 6.2.12, nivån Förbättra i val.ts): en grupp där byn har så många den vill, men några av dem är slitna
// (REDSKAP.slitet) så att de hela är färre än byn vill ha. Inget lagas: ett nytt görs medan det gamla håller, och det gamla
// används tills det går sönder. p kan göra ett (eller har påbörjat ett) och ingen annan gör ett i gruppen. undefined annars
export function underhallGrupp(s: State, p: Person) {
  for (const g in GORS) {
    const ks = GORS[g], vill = villAv(s, g);
    if (!vill || harAv(s, g) < vill) continue; // färre än byn vill: det vanliga arbetet gör dem
    if (osliten(s, g) >= vill || !kanGoras(s, g as Act, p) || !enTill(s, g as Act, p)) continue;
    if (halvOf(s, p, ks) || ks.some(k => canMake(s, p, k))) return g;
  }
  return undefined;
}
// slagen i gruppen g som p kan göra om materialet finns: tekniken och verktyget (byns) finns
const kanSlag = (s: State, p: Person, g: string) => slagNu(s, p, g).filter(k => { const tek = SAKER[k]!.skaffa!.tek; return (!tek || knows(p, tek)) && (!SAKER[k]!.skaffa!.verktyg || !!verktygFor(s, p, k)); });
// byn vill ha fler av gruppen g, eller det fattas i ägarens affär (som wantsTool), och p kan börja på ett där det görs. vid = redskapet som saknas vid stationen
function villGora(s: State, p: Person, g: string): { vid?: string } | undefined {
  // saknas bara redskapet vid stationen (bensylen vid slöjdbänken) fattas det som ett verktyg, så att det görs (fattas i projekt.ts)
  const kan = kanGoras(s, g as Act, p), vid = kan ? undefined : saknasVid(s, g as Act, p);
  return !kan && !vid || harAv(s, g) >= villAv(s, g) && foretagBrist(s, agareFor(p), saljSlag(s, p, g)) <= 0 || !enTill(s, g as Act, p) || halvOf(s, p, GORS[g]) ? undefined : { vid };
}
// materialet p saknar till ett redskap i gruppen g som byn vill ha fler av, eller som fattas i ägarens affär (som wantsTool): p kan tekniken och har verktyget till det första
// slaget hen kan göra, men inte materialet (projekt.ts, steg 6.1.17). undefined när p kan göra det, eller inte kan alls
export function receptTill(s: State, p: Person, g: string): Recept | undefined {
  const vill = villGora(s, p, g), vid = vill?.vid;
  if (!vill) return undefined;
  // det slag p kan göra, helst ett vars material finns (rocken av rådjursskinn när det finns rådjursskinn men inga kaninskinn)
  const kan = kanSlag(s, p, g), k = kan.find(k => !saknatAv(s, p, av(k), m => sparasTill(s, k, m))) ?? kan[0];
  return k ? { av: av(k), spar: m => sparasTill(s, k, m), ...(vid ? { verktyg: vid } : {}) } : undefined;
}
// det redskapen har bruk för (steg 16.3.459), räknat en gång i timmen: när byn vill ha fler av en grupp och inget av slagen som
// någon kan göra har sitt material, duger materialet till vilket som helst av dem, och byn har bruk för det till vart och ett (till ett
// redskap), utom till det slag som saknar mer än ett annat. receptTill, som projektet frågar, väljer ett av slagen
const materialCache = new WeakMap<State, { key: string; m: Map<string, number> }>();
function materialBruk(s: State, q: string) {
  const key = `${Math.floor(s.now / HOUR)}:${s.byggV ?? 0}`;
  let c = materialCache.get(s);
  if (c?.key !== key) {
    materialCache.set(s, c = { key, m: new Map() });
    const vuxna = vuxnaOf(s).filter(p => !p.gast);
    for (const g in GORS) {
      if (harAv(s, g) >= villAv(s, g)) continue;
      const slag = new Map<string, string[]>(); // det som saknas till varje slag
      for (const p of vuxna) {
        const nya = kanSlag(s, p, g).filter(k => !slag.has(k));
        if (!nya.length || !villGora(s, p, g)) continue;
        for (const k of nya) slag.set(k, Object.entries(av(k)).filter(([m, n]) => saknatAv(s, p, { [m]: n })).map(([m]) => m));
        if (slag.size === GORS[g].length || nya.some(k => !slag.get(k)!.length)) break;
      }
      // ett slag som saknar allt ett annat slag saknar och mer därtill är inget sätt byn behöver: det andra är närmare (har något slag allt behövs inget)
      const lagen = [...slag.values()], narmare = (l: string[]) => lagen.some(x => x.length < l.length && x.every(m => l.includes(m)));
      if (lagen.every(l => l.length)) for (const [k, l] of slag) if (!narmare(l)) for (const [m, n] of Object.entries(av(k))) c.m.set(m, Math.max(c.m.get(m) ?? 0, n));
    }
  }
  return c.m.get(q) ?? 0;
}
for (const q of new Set(Object.values(GORS).flat().flatMap(k => Object.keys(av(k))))) nyttVarubruk(q, s => materialBruk(s, q));
// materialet som går åt när p börjar göra ett redskap i gruppen g nu (steg 16.3.452): det slag hen gör, också över byns buffert, annars
// det slag som väntar på material. undefined för den som redan har börjat: materialet är taget
export const tasTill = (s: State, p: Person, g: string) => { if (halvOf(s, p, GORS[g])) return undefined; const k = borjaTool(s, p, g); return k ? av(k) : receptTill(s, p, g)?.av; };
// arbetet att göra ett redskap i gruppen g. tool = slaget som görs när gruppen har flera (namnet på arbetet, handlingar.ts)
export function makeTask(s: State, p: Person, g: string) {
  const k = kindFor(s, p, g);
  return { act: g as Act, text: SAKER[k]!.gors!.text.replace('{verktyg}', ordFor(s, p, k)), min: minOf(k), tool: GORS[g].length > 1 ? k : undefined };
}
// redskapet k är klart (materialet togs när arbetet började, paborjat.ts). Första gången står det i loggen. En kniv läggs
// vid slaktbänken om knivplatsen där står tom, och blir byns, och en bensyl likadant vid slöjdbänken (stationer.ts), utom det som görs åt ett företag (tjanst.ts). Ett
// plagg (och en vattensäck) sys med bänkens bensyl, och den slits för varje (REDSKAP.bensylSlits)
// det som händer med en sak när den är gjord, en rad per sak som har något eget (banret får byns flagga och blir byns, steg 15.5.12)
// halv är det påbörjade som blev klart; BORJAD är detsamma när arbetet börjar, med det påbörjade (banrets färger väljs, steg 16.3.420)
export const GJORD: Record<string, (s: State, p: Person, t: Ting, halv?: Ting) => void> = {};
export const BORJAD: Record<string, (s: State, p: Person, halv: Ting) => void> = {};
export function toolDone(s: State, p: Person, k: string, halv?: Ting) {
  const t = addTool(s, k, p); t.av = p.id; t.gjord = s.now; // vem som gjorde det och när (inforutan, steg 2.3.5)
  if (SAKER[k]!.klad?.ambete) t.agare = BYN; // ämbetets plagg görs åt byn och tillhör den (steg 16.3.512)
  GJORD[k]?.(s, p, t, halv);
  if (formasAvLera(k)) krukaFormad(t); // det som formas av lera ska torka och brännas (steg 9.4.11, kruka.ts): lerkrukan och oljelampan (steg 12.4.2)
  nyKvalitet(s, p, t, (p.task ? kvVid(s, p, p.task.act) : 0) + knivKv(s, p, k) + nalKv(s, p, k), sakNamn(k).toLowerCase(), p.task ? hantSkill(p, p.task) : undefined, p.task ? kunnaVikt(p.task.act, k) : 1); // med handlingens färdighet (steg 13.9.7), som betyder mer ju högre sakens nivå (steg 13.9.8) // hur bra det blev (kvalitet.ts), och bättre med järnkniven (steg 12.2.6)
  if (arbetarAt(p) === undefined) nyttVid(s, t); gjort(s, p, 'gjort'); // det som görs åt ett företag är ägarens och tas inte av byn (steg 16.3.239)
  slitVid(s, gruppOf(k) as Act, REDSKAP.bensylSlits); // det som kräver bänkens redskap (plaggen och vattensäcken), efter arbetet och inte saken
  if (syddMedNal(k)) { const n = nalTill(s, p, k); if (n && n !== 'jarnnal') slitRedskap(s, n, REDSKAP.bensylSlits); } // bänkens bennål slits av tyget (steg 13.3.4); järnnålen slits i slitNal
  // verktyget kan ha gått sönder under arbetet: då nämns det inte ("täljde byns första träspjut med .", steg 12.1.229)
  const g = SAKER[k]!.gors!, v = ordFor(s, p, k), text = (t: string) => t.replace('{namn}', p.name).replace(v ? '{verktyg}' : / med \{verktyg\}/, v);
  if (forstaGang(s, g.stat)) {
    log(s, text(g.forsta), 'world', [p.id]);
    if (g.fame) minnasFor(p, g.fame, tekStorlek(SAKER[k]!.skaffa?.tek));
  } else if (g.igen) log(s, text(g.igen), 'world', [p.id]);
}
// ett redskap görs på en gång (i testerna)
export function makeTool(s: State, p: Person, g: string) {
  const k = kindFor(s, p, g);
  if (hasRecipe(s, p, k)) { takeRecipe(s, p, k); toolDone(s, p, k); }
}
// flintan till de redskap byn vill ha och saknar: den räknas i flintans förrådsmål (flintaKrok, satt i val.ts), så att flinta letas till en yxa (steg 10.2.12)
const FLINTGRUPPER = Object.keys(GORS).map(g => [g, av(GORS[g][0]).flinta ?? 0] as const).filter(r => r[1]); // grupperna vars recept tar flinta, ur registret
const FLINTSLAG = new Set(FLINTGRUPPER.flatMap(([g]) => GORS[g])); // slagen i de grupperna
export const flintaTillVerktyg = (s: State) => {
  // redskapen av de slagen räknas i ett svep över byns ting (harAv går igenom tingen en gång per slag)
  const har: Record<string, number> = {};
  for (const t of tingOf(s)) if (FLINTSLAG.has(t.k) && tingNas(s, t)) har[t.k] = (har[t.k] ?? 0) + 1;
  let n = 0;
  for (const [g, f] of FLINTGRUPPER) { let h = 0; for (const k of GORS[g]) h += har[k] ?? 0; n += Math.max(0, villAv(s, g) - h) * f; }
  return n;
};
// det som täljs och skärs med kniven (receptets verktyg kniv, eller kniv: täljs med kniven på bänken) blir oftare bra med en järnkniv
// (steg 12.2.6): knivens tal kvalitet i slaktens rad (handlingar.ts) gånger REDSKAP.kvRedskap, som en bättre station
// järnnålen (steg 12.5.3): den som syr ett plagg (det som inte smids) och har en ledig järnnål syr tre gånger så fort, och
// plagget blir oftare bra, som det som täljs med järnkniven
const harJarnnal = (s: State, p: Person) => ledigaRedskap(s, p, 'jarnnal') > 0 || tingOf(s).some(t => t.k === 'jarnnal' && t.hos === p.id);
export const nalFart = (s: State, p: Person, act: string) => SYDDA.has(act) && harJarnnal(s, p) ? REDSKAP.nalFart : 1;
// den som börjar sy tar en ledig järnnål i handen (steg 12.1.239), och den slits för varje plagg som blir klart
export function taNal(s: State, p: Person, act: string) { if (SYDDA.has(act) && !tingOf(s).some(t => t.k === 'jarnnal' && t.hos === p.id) && ledigaRedskap(s, p, 'jarnnal') > 0) take(s, p, 'jarnnal'); }
export function slitNal(s: State, p: Person, act: string) { if (SYDDA.has(act) && tingOf(s).some(t => t.k === 'jarnnal' && t.hos === p.id)) wearTool(s, p, 'jarnnal', 1 / REDSKAP.nalPlagg); }
export const nalKv = (s: State, p: Person, k: string) => SYDDA.has(gruppOf(k)) && harJarnnal(s, p) ? (REDSKAP.nalKv - 1) * REDSKAP.kvRedskap : 0;
export function knivKv(s: State, p: Person, k: string) {
  const r = SAKER[k]?.skaffa as { verktyg?: Record<string, string>; kniv?: true } | undefined;
  if (!r?.kniv && !r?.verktyg?.kniv) return 0;
  const kniv = ['jarnkniv'].find(q => ledigaRedskap(s, p, q) > 0 || tingOf(s).some(t => t.k === q && t.hos === p.id));
  return kniv ? (redskapTal('slakta', kniv).kvalitet - 1) * REDSKAP.kvRedskap : 0;
}
// dryckeshornet (steg 13.4.1): den som dricker öl, mjöd eller vin tar ett ledigt horn, sitt eget först, sedan byns och sist ett lånat
// (ledigtTing), och hornet slits för varje dryck. Ur sitt eget horn får hen en liten glad tanke, större på festdagen. Utan horn dricks det ändå
hornKrok.f = (s, p) => {
  const t = ledigtTing(s, p, 'dryckeshorn');
  if (!t) return;
  const eget = t.agare === p.id;
  slitTing(s, t, RUS.hornSlits);
  count(s, eget ? 'drackEgetHorn' : 'drackHorn');
  if (eget) tanke(p, 'egetHorn', s.now, { v: RUS.hornGlad * (festNu(s) ? RUS.hornFest : 1), tid: RUS.hornTim * HOUR });
};
