import { finhetPris } from './forvantan';
import { FORRADSRUM, forradRum, forradSparat, husetsHogar, husetsSaker } from './forradsrum';
import { type RumInfo, type RumPlan, type RumTagg, fnTaggar, grundTaggar, husFinhet, nyttRumVila, rumInfo, rumRymmer, sidaAv, taggFn, taggarAv } from './rum';
import { skuldFaktor } from './skatt';
import { troOf } from './religion';
import { helig } from './kult';
import { planDel } from './troshus';
import { husNytt } from './byggnad';
import { faltAt } from './odling';
import { angAt } from './slatter';
import { bynsMitt, omrade, tillHoljet } from './omrade';
import { ALDER, EGENSKAP, OVNING, ageOf, byId, count, familjOf, forstaGang, getRel, living, log, stat } from './folk';
import { type Bit, Hus, delaRutnat, KLINA, MATERIAL, arBrygga, klarDirekt, nyBit, type Material, type Rek, type Rum, bitAt, roomAt, bitsOf, gridOf, housesOf, husById, husInne, iHusRek, rekNara, touch, vagBort } from './byggnad';
import { bergPlats, medTanktLass, stenFrakt, stenFraktKostnad } from './byggsten';
import { eldPlats, getMap } from './karta';
import { delaMark, groundOf } from './mark';
import { delaUttag } from './fynd';
import { PLATS, rektAvstand } from './plats';
import { STATIONER, husetFarPlats, forvarAt, halvbyggd, isKlar, stationRum, hyllPlatser, type Station, delarAv, nyPlatsDel, rivDel, stangerIn, stationDef, stationRutor, stationerOf, framfor, uteStation, flyttUrVagen, harSats, nagonArbetar } from './stationer';
import { heltOrd, stor, tal, husIMening, bojd } from './ord';
import { harSak, knows } from './teknik';
import { LAGER, isStored, stacksOf, matUtanPlats, utanForlustNu, utanPlatsSkadas, amountOf, changed, flyttaLager, inZone, lagerNy, overlaps, lagerStorre, ownedAll, usable, zonesOf, lagerUteKostnad, lagerVaxRutor } from './lager';
import { tingOf } from './agande';
import { BAR, findPath } from './vag';
import { nyttaRutor } from './vagnytta';
import { paMyr } from './myr';
import { hogar, Akut, BYGGNADER, Byggnad, FN, Fn, HUS, antalLika, arHem, bytFn, fnId, husAnvand, husetsLager, rivTomt, rumNyckel, rumGolv, fnOf, husIText, husNamn, harArbete, husSovPersoner, rumFnId, rumFnKvar, rumFnOf, satKanKopa, sovHus, sovPersoner, sovRutorFor, sovplatser } from './byggnader';
import { kronikaBer } from './historik';
import { clamp } from './slump';
import { ledareOf, pabud, rivTid } from './styre';
import { PROJEKT_TAL, receptKostnad, vardePerKostnad } from './projekt';
import { ARBETE, formogenheter, grundvarde, husVarde, rikedom, varuVarde } from './varde';
import { BYGG, BYTS, VAGGVAL, baraPlan, forbKvar, slappForb, tillbaka, tramat, utanPlan } from './bygg';
import { DAY, GRANNAR4, H, HOUR, Person, State, T, W, inMap } from './typer';
import { iFraga } from './fraga';
import { underMinnet } from './sjo';
import { balans } from './balans';
import { betalVaror, bynPart, genomfor, personPart } from './behov';
import { flytta, kanTaHus } from './byte';
import { ELDFLYTT, eldFlyttKostnad, nyEldplats } from './eldflytt';
import { paStrak, strakHindrar, strakI, straken } from './strak';
import { strandNu } from './sjo';

// ---------- balanstal (regel 8) ----------
// Byggplanen (Byggsystemet: det som ska byggas). Husreglerna står i HUS (byggnader.ts) och BYGG (bygg.ts)
//
// Ur den långa kodkartan (steg 16.1.47):
// En familj som inte har råd att bygga nytt men kan köpa (`kanKopa`, satt i byggnader.ts med `satKanKopa`) får behovet
// familjehus med `kop`, och då föreslås bara köp. Scenariot `husmarknad`; `npm run hus` mäter köpen
export const PLAN = balans('byggplan', {
  rumMatt: 2, // så många minsta inre mått prövas för varje rum när husets former görs (husFormer, steg 16.3.7)
  formMax: 12, // så många av de billigaste formerna behålls efter varje rum (husFormer, steg 16.3.7)
  heligNara: 0.4, // trons hus (steg 10.3.19): en plats räknas så här många rutor längre bort per ruta från trons heliga plats
  avlang: 3, // ... och för ett avlångt trons hus så många rutor per steg från formen två gånger så lång som bred
  markRuta: 0.3, // en ruta mark till en lagerplats ute kostar så här mycket i byggplanen (lagerStorreA och lagerNyA, steg 16.1.173)
  sistaLager: 2, // en vedbod som tar byns sista vanliga lagerplats kostar så här mycket mer (steg 10.2.42)
  behovTim: 2, // ett behov måste finnas så här många timmar innan det byggs för (en fara väntar inte)
  varTim: 3, // planen görs var tredje timme i spelet
  perBehov: 6, // högst så många förslag per åtgärd och behov
  stegPaslag: 0.15, // varje steg längre ner i ordningen (använda huset bättre, bygga ut, köpa, flytta) kostar så här mycket mer
  infartFran: 30, // så många rutor väg i byn innan en väg dras ut ur den
  broMax: 8, // en väg kan gå över högst så här brett vatten, med en bro (steg 7.3.12)
  forbInfart: 0.3, // hur mycket infartsvägen är värd
  torgFolk: 15, // så många invånare innan byn vill ha ett torg (steg 7.3.13)
  torgSida: 10, // så stort är torget från början
  torgSok: 15, // så långt från byns mitt söks platsen
  torgPerRad: 4, // så många invånare till innan torget växer en rad
  vagVirke: 6, // en brygga föreslås först när byn har så mycket virke
  vagSaknas: 1, // det virke en väg behöver som inte ligger i förrådet kostar så här många gånger sitt grundvärde till (steg 16.3.25)
  vagBatch: 8, // så många rutor väg åt gången
  forbVag: 0.35, forbBrygga: 0.4, // hur mycket vägen och bryggan är värda
  forbStenVagg: 0.3, // en timmervägg som byts till sten är så här mycket värd per ruta
  klinVarme: 12, // klinade väggar (steg 16.3.12): värdet per person som sover i rummet och per steg rummet håller värmen bättre
  bryggaRutor: 4, bryggaFolk: 10, // en brygga (så här många rutor) för varje så här många invånare
  bryggaMax: 4, // en brygga är högst så här lång
  omkringMax: 8, // torkhuset och vedboden byggs runt det som står inom så här många rutor åt varje håll (steg 9.2.137)
  utEld: 4, // ett hus byggs inte ut närmare elden än så här många rutor
  forbRik: 0.4, // hur mycket förbättringen är värd (0 till 1)
  nyttRum: 2, // Nytt rum (steg 16.3.9): värdet är vilan som vinns gånger det här (rök där fyra sover ger 0,96), högst 1
  hemRik: 2, // hemmen blir finare (steg 10.2.69): överskottet är 1 när familjen äger så här många gånger byns median per person (0 vid medianen)
  barUtTim: 24, // så länge väntar ett hus på att det som låg i en lagerplats ska bäras ut (timmar i spelet)
  forStort: 2, // ett hus är för stort när det har så här många gånger fler sovplatser än familjen
  husVanta: 2, husMote: 8, // ett husbyte väntar så här många dygn (år i spelet) på att köparen och säljaren står så här många rutor från varandra
  rasLage: 2, // ett skadat hus (steg 9.4.6): läget väger så här mycket mer när allt rasat (andelen som rasat gånger det)
  lagePerRuta: 0.015, lageMax: 0.4, // läget (steg 9.2.109): ett hus mitt i byn är värt så här mycket mer per ruta i byns radie, högst så här mycket mer
  salj: 0.8, bynSalj: 0.6, // säljarens lägsta pris för ett hus hen inte behöver: så här många gånger husets värde (byn säljer billigast; att riva ger hälften)
  kopMax: 0.9, // köparens högsta pris är så här stor del av vad det kostar att bygga nytt
  prisRel: 0.3, // en vän betalar mindre ...
  prisSkill: 0.3, // ... och den som är bättre på handel
  rivDygn: 2, // ett tomt eget hus som ingen velat köpa på så här många dygn (år i spelet) rivs (steg 10.11.15)
  tatSed: 0.7, tatLedare: 0.3, // hur mycket seden Sammanhållning och ledarens empati gör att husen står tätt
  glestFran: -0.5, // under det här (byplanens täthet) står husen en ruta glesare
  raderFran: 0.5, // över det här (seden Förnyelse och ledarens nyfikenhet) byggs husen i rader längs stråken
  jordFran: -0.5, // under det här (seden Dagens behov) lägger man jordgolv
  ringVikt: 0.2, // planen i en ring: så mycket mer än vanligt väger avståndet till mitten
  raderVikt: 1.5, // planen i rader: så många poäng mindre för ett hus nära ett gångstråk
  sedMarg: 0.5, // först när seden Dagens behov är starkare än så här bygger byn mindre
  sedStorlek: 0.1, // seden Förutseende bygger så här mycket större, Dagens behov så här mycket mindre
  langRik: 0.5, langRikPer: 100, // långhuset (steg 10.2.68) blir upp till så här mycket större när byns rikedom per invånare är dubbelt så stor som så här ...
  langSed: 0.3, // ... och så här mycket större när seden Sammanhållning är som starkast
  rivStation: 3, // varje station, möbel eller eld ute där ett hus ska stå kostar så här mycket i platsens poäng; den rivs först (steg 10.2.77)
  rikExtra: 2, // den rika bygger så här många rutor större ...
  rikKvartil: 0.75, // den rika familjen jämförs med förmögenheten på den här platsen i byns ordning (0,75 = den övre kvartilen)
  rikGang: 1.5, // ... och är rik när familjen äger så här många gånger den övre kvartilen i byn
  // att byta funktion och att riva (steg 16.3.82): det huset används till, eller behovet det fyller, går förlorat och kostar så här många gånger ett nytt hus
  // med lika många golvrutor (det försvinner nu och måste fås igen)
  forlust: 2,
  nyDygn: 2, // det som byggts eller byggts om rivs inte inom så här många dygn (år i spelet)
  rivArbete: 0.25, // att riva tar så stor del av arbetet det tog att bygga
  bytFlytt: 0.5, // en station som inte får stå kvar när huset byter funktion kostar så stor del av vad den kostar att göra (den bärs eller plockas isär)
  forbRiv: 0.3, // hur mycket rivningen är värd när materialet som kommer tillbaka är värt dubbelt så mycket som rivningen kostar (0 till 1)
});
// väggens material (steg 16.3.83): poängen för varje vägg byn kan bygga, mätt mot den kallaste och mest slitna av dem (vaggPoang)
export const VAGGPOANG = balans('vaggpoang', {
  grund: 1, // värmen (isoleringen över den kallaste väggens) plus hållbarheten (den andel av slitaget som sparas) väger så här mycket
  sed: 1, // seden Förutseende väger hållbarheten så här mycket mer (Dagens behov så här mycket mindre)
  brand: 4, // en vägg som inte brinner är värd så här mycket per vägg som brunnit per dygn (år i spelet) sedan byn grundades
  frakt: 0.15, // varje byggsten i väggen drar av så här mycket per steg frakt (stenens vikt gånger avståndet till berget delat med lasset)
});

// ---------- planering: byn bestämmer vad som byggs ----------
// utomElden = huset får stå där elden står: elden flyttas då först (steg 2.10.4, eldflytt.ts)
const tileOk = (s: State, x: number, y: number, utomElden: boolean) => {
  if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return false;
  if (!usable(s, x, y, utomElden, true, true)) return false; // ett hus byggs på en vägruta (steg 10.10.6) // en station ute rivs för huset (steg 10.2.77): en kostnad i platsens poäng // inte vatten, sten, inpå elden (utom när elden kan flyttas) eller på ett annat bygge (träden spelar ingen roll: de fälls innan bygget börjar)
  if (underMinnet(s, y * W + x)) return false; // byn minns att vattnet nådde hit (steg 3.8.7, flod.ts)
  // en lagerplats påverkar inte var huset står (steg 8.1.15): det som ligger i den räknas inte, utan bärs ut när bygget börjar
  const iLager = zonesOf(s).some(z => inZone(z, x, y));
  if (!iLager && ((s.stackar ?? []).some(a => a.x === x && a.y === y) || tingOf(s).some(k => k.x === x && k.y === y && k.hos === undefined && k.lass === undefined)) || (s.stockar ?? []).some(k => Math.floor(k.x) === x && Math.floor(k.y) === y) || (s.stubbar ?? []).some(k => k.x === x && k.y === y)) return false;
  return true;
};
// ligger ett annat hus (dess rektanglar, också planerade hus) närmare än m rutor från rektangeln?
const husNara = (s: State, x: number, y: number, w: number, h: number, m: number, utom?: Hus) =>
  housesOf(s).some(q => q !== utom && rekNara(q, x, y, w, h, m));
// en plats för ett hus med formen form (husets rektanglar räknade från platsen, steg 16.3.7) inom byområdet, PLATS.husMellan rutor
// från andra hus och PLATS.uteFri från stationer som står ute, helst en bit från elden, och inte så att väggarna stänger in mark.
// Varje rektangel prövas för sig (rutor i formens andra rektanglar räknas inte till marginalen). Träden där huset ska stå fälls först
function siteFor(s: State, form: Rek[], okAt: (i: number) => boolean, nara?: { x: number; y: number }) {
  const { w, h } = yttreAv(form);
  const f = eldPlats(s), R = BYGG.radieBas + living(s).length * BYGG.radiePerPerson, M = Math.max(PLATS.husMellan + ((s.byplan?.tat ?? 0) < PLAN.glestFran ? 1 : 0), PLATS.uteFri);
  const platser: { x: number; y: number; sc: number }[] = [], o = omrade(s), r = Math.ceil(R) + w + h;
  for (let y = Math.max(1, o.y0 - r); y + h < H && y <= o.y1 + r; y++) for (let x = Math.max(1, o.x0 - r); x + w < W && x <= o.x1 + r; x++) {
    const cx = x + w / 2, cy = y + h / 2;
    const ut = tillHoljet(s, cx, cy); // byns område (steg 6.2.4): inget räknas från elden eller byns mitt
    if (ut > R) continue;
    const reks = formVid(form, x, y), iForm = (xx: number, yy: number) => reks.some(q => xx >= q.x && xx < q.x + q.w && yy >= q.y && yy < q.y + q.h);
    if (reks.some(q => husNara(s, q.x, q.y, q.w, q.h, PLATS.husMellan))) continue; // också ett planerat hus
    let ok = true;
    for (const q of reks) for (let yy = q.y - M; yy < q.y + q.h + M && ok; yy++) for (let xx = q.x - M; xx < q.x + q.w + M && ok; xx++) {
      const inside = xx >= q.x && xx < q.x + q.w && yy >= q.y && yy < q.y + q.h;
      if (inside) { ok = okAt(yy * W + xx); continue; }
      if (!inMap(xx, yy) || iForm(xx, yy)) continue;
      const d = Math.max(q.x - xx, xx - (q.x + q.w - 1), q.y - yy, yy - (q.y + q.h - 1)); // så många rutor från huset
      if (gridOf(s).at.has(yy * W + xx) && !MATERIAL[gridOf(s).at.get(yy * W + xx)!.m].vag || d <= PLATS.uteFri && uteStation(s, xx, yy)) ok = false; // plats för en stig mellan husen och runt stationerna ute (steg 2.10.8)
    }
    if (!ok) continue;
    const near = Math.min(...reks.map(q => rektAvstand(f.x, f.y, q.x, q.y, q.w, q.h))), m = o.mitt;
    const eld = rektAvstand(f.x, f.y, x - 1, y - 1, w + 2, h + 2) === 0 ? ELDFLYTT.husStraff : 0; // där elden står bara om ingen annan plats finns: elden flyttas först
    const form0 = s.byplan?.form ?? 'ring', rad = form0 === 'rader' && reks.some(q => strakNara(s, q.x, q.y, q.w, q.h)) ? PLAN.raderVikt : 0;
    const riv = rivKostnad(s, reks); // det som står ute där huset ska stå rivs (steg 10.2.77)
    const sc = (nara ? PLAN.heligNara * Math.hypot(cx - nara.x, cy - nara.y) : 0) + riv + Math.max(0, BYGG.husAvst - near) + BYGG.utomVikt * Math.max(0, ut - Math.min(w, h) / 2) + (BYGG.mittVikt + (form0 === 'ring' ? PLAN.ringVikt : 0)) * Math.hypot(cx - m.x - 0.5, cy - m.y - 0.5) + eld - rad; // träden spelar ingen roll: de fälls som en del av bygget (steg 8.1.14)
    platser.push({ x, y, sc });
  }
  // den bästa platsen som inte stänger in någon mark (stationer.ts); lika bra platser i samma ordning som de söktes
  // gångstråken viker bara om de kan dras om (steg 6.2.5). Byns statistik räknar när den bästa platsen inte fick användas för
  // ett stråk (strakSamre) och när ett stråk drogs om runt platsen (strakOm)
  platser.sort((a, b) => a.sc - b.sc);
  let samre = false;
  for (const q of platser) {
    const reks = formVid(form, q.x, q.y);
    if (stangerIn(s, q.x, q.y, w, h, reks)) continue;
    if (strakHindrar(s, q.x, q.y, w, h, reks)) { samre = true; continue; }
    if (samre) count(s, 'strakSamre');
    if (reks.some(r => strakI(s, r.x, r.y, r.w, r.h))) count(s, 'strakOm');
    return { x: q.x, y: q.y };
  }
  if (platser.length) count(s, 'strakIngen');
  return undefined;
}
// formens rektanglar flyttade till platsen (x, y)
const formVid = (form: Rek[], x: number, y: number): Rek[] => form.map(r => ({ x: r.x + x, y: r.y + y, w: r.w, h: r.h }));
// kan man gå från rutan (ux, uy) utanför dörren till elden f, med huset på platsen at (yttermåtten w×h) i vägen?
function kanGaUt(s: State, at: { x: number; y: number }, w: number, h: number, ux: number, uy: number, f: { x: number; y: number }, reks?: Rek[]) {
  if (!inMap(ux, uy) || getMap(s.seed).tiles[uy * W + ux] === T.Vatten || gridOf(s).at.has(uy * W + ux)) return false;
  const g = groundOf(s), solid = g.solid ? g.solid.slice() : new Uint8Array(W * H);
  for (const r of reks ?? [{ x: at.x, y: at.y, w, h }]) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) solid[y * W + x] = 1; // hela formen (steg 16.3.7)
  return findPath({ ...g, solid }, ux + 0.5, uy + 0.5, f.x + 0.5, f.y + 0.5) !== null;
}
const canBuildWalls = (p: Person, s: State) => ageOf(p, s.now) >= ALDER.vuxen && knows(p, 'timmervagg');

// ---------- behoven (steg 7.2.2) ----------
// Ett system som behöver plats bygger aldrig själv utan anmäler ett byggbehov: en rad i BYGGNADER (byggnader.ts) som säger hur
// akut det är och hur mycket plats det behöver. Sedan när varje behov funnits minns byn (s.byggBehov), så att inget byggs för ett
// behov som bara fanns en stund (Robusthet i designdokumentet). Ett behov som försvinner glöms.
export interface ByggBehov { fn: Fn | 'forbattra'; a: Akut; sc: number }
export function byggbehov(s: State): ByggBehov[] {
  const ut: ByggBehov[] = [];
  for (const fn of FN) {
    const r: Byggnad = BYGGNADER[fn];
    if (!r.akut) continue;
    const a = r.akut(s);
    if (a.v > 1e-9) ut.push({ fn, a, sc: (r.fara ? HUS.faraBonus : 0) + r.vikt * a.v });
  }
  return ut.sort((x, y) => y.sc - x.sc);
}
const behovNyckel = (b: ByggBehov) => `${b.fn}:${b.a.ag ?? ''}:${b.a.hus ?? ''}${b.a.tro !== undefined ? `:t${b.a.tro}` : ''}`;
// en gång i timmen: minns när behoven kom
export function stepBehov(s: State) {
  const fore = s.byggBehov ?? {}, nu: Record<string, number> = {};
  for (const b of byggbehov(s)) { const k = behovNyckel(b); nu[k] = fore[k] ?? s.now; }
  s.byggBehov = Object.keys(nu).length ? nu : undefined;
}
// behovet har funnits länge nog; en fara väntar inte, och ett behov ingen minns ännu (ingen timme har gått) räknas
const moget = (s: State, b: ByggBehov) => (BYGGNADER as Record<string, Byggnad>)[b.fn]?.fara || s.now - (s.byggBehov?.[behovNyckel(b)] ?? -Infinity) >= PLAN.behovTim * HOUR;

const strakNara = (s: State, x: number, y: number, w: number, h: number) => strakI(s, x - 2, y - 2, w + 4, h + 4);

// ---------- förslagen och valet (steg 7.2.3) ----------
// För varje behov gör Byggplanen några få förslag ur registret BYGGATGARDER (en rad per åtgärd) och tar det som ger mest värde
// per kostnad, med samma formel som projekten (vikt × brist / kostnad). Ritningen är en lista med rutändringar, och den prövas
// av kontrollen (ritningOk) innan den godtas. En ny åtgärd blir en rad.
interface Andring { x: number; y: number; m: string } // m = det rutan ska bli (en rad i MATERIAL)
// rum = rummen ritningen gör och vad de ska vara (steg 16.3.81): kontrollen prövar att vart och ett har den storlek dess funktioner kräver
interface Forslag { at: Atgard; hus?: Hus; x: number; y: number; w: number; h: number; rek?: Rek[]; rumNy?: Record<string, string>; rum?: RumPlan[]; ritning: Andring[]; oppnas: Andring[]; kostnad: number; varde: number; plats: number; ny?: { x: number; y: number } }
interface AtgardDef {
  namn: string;
  steg: number; // viktad ordning (Vägarna till mer plats): varje steg längre ner kostar PLAN.stegPaslag mer
  foresla: (s: State, b: ByggBehov, okAt: (i: number) => boolean) => Forslag[];
  // görs utan ritning, direkt när förslaget valts (steg 16.3.82): ingen ruta ändras, och kontrollen av ritningen behövs inte
  gor?: (s: State, f: Forslag, u: ByggBehov) => void;
  sten?: true; // en förbättring som kan föreslå byggsten, och som inte ändrar något när den föreslår: räknas i stenensVarde (steg 16.3.457)
  tek?: true; // en förbättring som kan lägga ett material som en teknik ger, och som inte ändrar något när den föreslår: räknas i husTeknikVarde (steg 16.3.552)
  hus?: true; // ger ett nytt hus, eller ett som byggs ut, för behovet: det en väckt by kan få färdigt (planeraHus, steg 16.3.360)
}
// vad ritningen kostar: materialet och arbetet (varde.ts)
export function ritningKostnad(ritning: Andring[]) {
  let k = 0;
  for (const a of ritning) { const M = MATERIAL[a.m]; k += (M.item ? M.n * grundvarde(M.item) : 0) + M.tim * ARBETE; }
  return k;
}
// sover man i det som byggs? Då är platsen personer, och ett sovrum har tre rutor per person (steg 9.2.36, sovRutorFor)
const sover = (b: ByggBehov) => !!(BYGGNADER as Record<string, Byggnad>)[b.fn]?.sover;
const rutorFor = (b: ByggBehov, plats: number) => sover(b) ? sovRutorFor(plats) : plats;
const platsAv = (b: ByggBehov, rutor: number) => sover(b) ? sovPersoner(rutor) : rutor;
// ett nytt rum med byggnadens funktion fn och de inre måtten iw×ih, som kontrollen prövar (steg 16.3.81): där man sover så många som ryms
const nyttRumPlan = (fn: string, iw: number, ih: number): RumPlan => { const folk = (BYGGNADER as Record<string, Byggnad>)[fn]?.sover ? sovPersoner(iw * ih) : 0; return { t: fnTaggar(fn, folk), folk, rutor: iw * ih, sida: Math.min(iw, ih) }; };
// ett hus som står, som ett rum med byggnadens funktion fn där folk sover: alla golvrutor innanför väggarna och den kortaste inre
// sidan (Byta funktion och Köpa ett hus, steg 16.3.81)
const husRumPlan = (h: Hus, fn: string, folk: number): RumPlan => ({ t: fnTaggar(fn, folk), folk, rutor: husInne(h), sida: Math.min(...h.rek.map(r => Math.min(r.w, r.h) - 2)) });
// önskad storlek (steg 7.2.6): efter behovet nu, lite större med seden Förutseende, mindre med Dagens behov, större för den rika
export function onskadPlats(s: State, b: ByggBehov) {
  if (b.a.tro !== undefined) return Math.min(BYGG.maxInne, Math.max(1, b.a.plats)); // trons hus: det planen säger (steg 10.3.19)
  const sed = s.seder?.v?.forsiktighet ?? 0, rik = b.a.ag !== undefined && rikOf(s, b.a.ag) ? PLAN.rikExtra : 0;
  // Dagens behov tar bort marginalen när seden är tydlig, men bygger aldrig för få
  const f = sed > 0 ? 1 + PLAN.sedStorlek * sed : 1 + PLAN.sedStorlek * Math.min(0, sed + PLAN.sedMarg);
  // långhuset, byns stora hus och stolthet (steg 10.2.68): byns sovsal blir större med byns rikedom per invånare och seden Sammanhållning
  const n = living(s).length, lang = b.fn === 'sovsal' && b.a.ag === undefined && n ? 1 + PLAN.langRik * Math.min(1, Math.max(0, rikedom(s) / n / PLAN.langRikPer - 1)) + PLAN.langSed * Math.max(0, s.seder?.v?.gemenskap ?? 0) : 1;
  return Math.min(sover(b) ? sovPersoner(BYGG.maxInne) : BYGG.maxInne, Math.max(1, Math.round(b.a.plats * f * lang) + rik));
}
export const rikOf = (s: State, ag: number) => { if (!byId(s, ag)) return false; const f = formogenheter(s).egen, v = f.get(ag) ?? 0, alla = [...f.values()].sort((x, y) => x - y); return alla.length > 1 && v >= alla[Math.floor(alla.length * PLAN.rikKvartil)] * PLAN.rikGang; };

// väggens material (steg 10.10.7, 16.3.16 och 16.3.83): en poäng för varje vägg i MATERIAL som byn kan bygga, och den högsta
// väljs. Poängen är en grund för värmen och hållbarheten, plus seden Förutseende (som väger hållbarheten), plus väggarna som
// brunnit per dygn sedan byn grundades (för en vägg som inte brinner), minus frakten av byggstenarna i väggen. Allt mäts mot den
// kallaste, mest slitna och mest brännbara väggen byn kan bygga, så den får 0 och en annan vägg väljs när dess poäng är över noll.
// Utan berg inom räckhåll eller något att köra stenen på kan byn inte bygga en vägg med byggsten. Stenfotens stenar plockas från
// marken nära byn (steg 16.3.404) och har ingen frakt
const vaggStenar = (M: Material) => [{ item: M.item, n: M.n }, M.fot].reduce((a, d) => a + (d?.item === 'byggsten' ? d.n : 0), 0); // byggstenarna i väggen och foten
const vaggarByn = (s: State) => {
  const alla = Object.keys(MATERIAL).filter(m => MATERIAL[m].k === 'vagg' && !MATERIAL[m].gammal);
  const kan = alla.filter(m => { const M = MATERIAL[m]; return (!M.tek || kanTek(s, M.tek)) && (!vaggStenar(M) || stenFrakt(s) < Infinity); });
  return kan.length ? kan : alla.slice(0, 1);
};
export function vaggPoang(s: State, m: string, valbara = vaggarByn(s)): number {
  const Ms = valbara.map(v => MATERIAL[v]), M = MATERIAL[m];
  const isolMin = Math.min(...Ms.map(v => v.isol ?? 0)), slitMax = Math.max(...Ms.map(v => v.slit)), brinnerMax = Math.max(...Ms.map(v => v.brinner ?? 0));
  const varme = (M.isol ?? 0) - isolMin, hall = 1 - M.slit / slitMax, eldfast = brinnerMax ? 1 - (M.brinner ?? 0) / brinnerMax : 0;
  const brannPerDygn = (s.stat?.['brand vagg'] ?? 0) / Math.max(1, (s.now - s.founded) / DAY), sten = vaggStenar(M);
  return VAGGPOANG.grund * (varme + hall) + VAGGPOANG.sed * (s.seder?.v?.forsiktighet ?? 0) * hall + VAGGPOANG.brand * brannPerDygn * eldfast
    - (sten ? VAGGPOANG.frakt * sten * stenFrakt(s) : 0);
}
export function vaggVal(s: State): string {
  const valbara = vaggarByn(s);
  return valbara.reduce((a, m) => vaggPoang(s, m, valbara) > vaggPoang(s, a, valbara) ? m : a);
}
const vaggKostnad = (s: State, m: string) => { const M = MATERIAL[m], f = M.fot, sten = vaggStenar(M); return ritningKostnad([{ x: 0, y: 0, m }]) + (sten ? sten * stenFraktKostnad(s) : 0) + (f ? f.n * grundvarde(f.item) + f.min / 60 * ARBETE : 0); };
// husets väggar: trons hus efter planen (steg 10.3.21), annars byns val
export const vaggFor = (s: State, h?: { tro?: number }) => { const tr = h?.tro !== undefined ? troOf(s, h.tro) : undefined; return (tr && planDel(s, tr, 'vagg')) || vaggVal(s); };
VAGGVAL.f = vaggFor;
// en timmervägg byts till sten en ruta i taget (steg 10.10.7), den mest slitna först, när väggen i huset ska vara av sten och
// ingen annan vägg i huset står öppen
const stenVaggA: AtgardDef = {
  namn: 'Stenvägg', steg: 0, sten: true, tek: true,
  foresla: (s, b) => {
    if (b.fn !== 'forbattra') return [];
    const ut: Forslag[] = [];
    for (const h of housesOf(s)) {
      if (!h.klar || h.ut || vaggFor(s, h) !== 'sten') continue;
      const vaggar = bitsOf(s).filter(q => q.hus === h.id && q.k === 'vagg');
      if (vaggar.some(q => q.b < 1)) continue;
      const q = vaggar.filter(v => v.m !== 'sten').sort((a, c) => a.c - c.c || a.id - c.id)[0];
      if (!q) continue;
      ut.push({ at: 'stenVaggA', hus: h, x: h.x, y: h.y, w: h.w, h: h.h, ritning: [{ x: q.x, y: q.y, m: 'sten' }], oppnas: [], kostnad: vaggKostnad(s, 'sten'), varde: PLAN.forbStenVagg, plats: 0 });
    }
    return ut;
  },
};
// en hylla i ett förrådshus som finns (steg B.37): en full hög på golvet ställs på en hylla, och på hyllan ryms två högar till av
// samma slag. Så många högar får plats som det finns till av slaget i förrådet
const hyllaA: AtgardDef = {
  namn: 'En hylla', steg: 0,
  foresla: (s, b) => {
    if (b.fn !== 'forrad' || !kanTek(s, 'hylla')) return []; // materialet behöver inte finnas: projektet ger det sin brist (steg 16.1.172)
    const rymmer = STATIONER.hylla.forvar!.rymmer, want = onskadPlats(s, b), alla: Record<string, number> = {};
    for (const a of stacksOf(s)) if (a.n > 0 && isStored(s, a.x, a.y) && !forvarAt(s, a.x, a.y)) alla[a.k] = (alla[a.k] ?? 0) + hogar(a);
    return hyllPlatser(s).flatMap(q => {
      const k = stacksOf(s).find(a => a.x === q.x && a.y === q.y && a.n > 0)?.k, plats = k ? Math.min(rymmer - 1, alla[k] - 1) : 0;
      return plats > 0 ? [{ at: 'hyllaA' as const, x: q.x, y: q.y, w: 0, h: 0, ritning: [], oppnas: [], kostnad: receptKostnad(STATIONER.hylla), varde: Math.min(1, plats / Math.max(1, want)), plats }] : [];
    });
  },
};
// lagret ute (steg 16.1.173): en större eller en ny lagerplats ute är förslag för förrådsbehovet som de andra. Kostnaden är slitaget
// på det som saknar plats när det ligger ute i stället för inne (lagerUteKostnad) och marken, värdet platsen den ger
const lagerForslag = (s: State, b: ByggBehov, at: 'lagerStorreA' | 'lagerNyA', rutor: number) => {
  if (b.fn !== 'forrad' || rutor <= 0 || !lagerBehov(s)) return [];
  return [{ at, x: 0, y: 0, w: 0, h: 0, ritning: [], oppnas: [], kostnad: lagerUteKostnad(s) + rutor * PLAN.markRuta, varde: Math.min(1, rutor / Math.max(1, onskadPlats(s, b))), plats: rutor }];
};
const lagerStorreA: AtgardDef = { namn: 'En större lagerplats', steg: 0, foresla: (s, b) => lagerForslag(s, b, 'lagerStorreA', lagerVaxRutor(s)) };
const lagerNyA: AtgardDef = { namn: 'En ny lagerplats', steg: 0, foresla: (s, b) => lagerForslag(s, b, 'lagerNyA', LAGER.nyBredd * LAGER.nyHojd) };
// det som legat ute utan plats tar skada (steg 12.1.18 och 16.3.123): förlusten per timme (ett medel, utanForlustNu) över
// LAGER.uteDygn dygn, i grundvärde, är minst vad den minsta utbyggnaden av lagret kostar i mark. Det som inte tar skada ute (sten)
// ger inget behov, och byns förrådsmål frågas inte
const lagerBehov = (s: State) => {
  if (!utanPlatsSkadas(s).length) return false;
  const rutor = lagerVaxRutor(s) || LAGER.nyBredd * LAGER.nyHojd;
  return utanForlustNu(s) * 24 * LAGER.uteDygn >= rutor * PLAN.markRuta;
};
// hyllan byggplanen valt är på väg: den byggs som ett projekt (forvarBrist i stationer.ts). Den glöms när den står där, när högen
// är borta eller när ingen hunnit bygga den på PLAN.husVanta dygn
function hyllPlanNu(s: State) {
  const h = s.hyllPlan;
  if (h && (stationerOf(s).some(t => t.x === h.x && t.y === h.y) || !hyllPlatser(s).some(q => q.x === h.x && q.y === h.y) || s.now - h.t > PLAN.husVanta * DAY)) s.hyllPlan = undefined;
}
const hyllaPaVag = (s: State) => !!s.hyllPlan || !!halvbyggd(s, 'hylla');
const nyttHus: AtgardDef = {
  namn: 'Nytt hus', steg: 3, hus: true,
  foresla: (s, b, okAt) => {
    if (b.a.hus !== undefined || b.a.kop || b.fn === 'forbattra' || (BYGGNADER as Record<string, Byggnad>)[b.fn]?.omkring) return []; // kop: familjen har bara råd att köpa
    // storleken efter behovet; så nära kvadratiskt som möjligt
    const sizes: { w: number; h: number }[] = [];
    // både bredare än djupt och djupare än brett (steg 9.2.133), så att en smal men djup lucka i en trång by går att bygga i
    for (let h = HUS.minSida; h <= HUS.maxSida; h++) for (let w = h; w <= HUS.langSida * h; w++) { sizes.push({ w, h }); if (w !== h) sizes.push({ w: h, h: w }); }
    const want = onskadPlats(s, b), wantR = rutorFor(b, want);
    // trons hus (steg 10.3.19): formen och väggarna efter planen, och helst nära trons heliga plats
    const tr = b.a.tro !== undefined ? troOf(s, b.a.tro) : undefined, avlang = !!tr && tr.plan?.form === 'avlang';
    const vagg = vaggFor(s, b.a), hp = tr && helig(s, tr), nara = hp ? { x: hp.x, y: hp.y } : undefined;
    const formAv = (a: { w: number; h: number }) => avlang ? PLAN.avlang * Math.abs(Math.max(a.w, a.h) / Math.min(a.w, a.h) - 2) : 0;
    const rumAv = (BYGGNADER as Record<string, Byggnad>)[b.fn]?.rum;
    if (rumAv && !tr) return radHus(s, b, okAt, want, rumAv, vagg); // ett hus av rum (steg 16.3.6 och 16.3.7)
    sizes.sort((a, c) => (a.w * a.h < wantR ? 1000 - a.w * a.h : 0) - (c.w * c.h < wantR ? 1000 - c.w * c.h : 0) || a.w * a.h + formAv(a) - c.w * c.h - formAv(c) || Math.abs(a.w - a.h) - Math.abs(c.w - c.h) || +(a.h > a.w) - +(c.h > c.w)); // liggande före stående i samma form (steg 9.2.133)
    for (const { w, h } of sizes) {
      const at = siteFor(s, [{ x: 0, y: 0, w: w + 2, h: h + 2 }], okAt, nara);
      if (!at) continue;
      // står huset där elden står, flyttas elden till närmaste lediga plats, och dörren vetter mot den nya platsen
      const e = eldPlats(s), paElden = rektAvstand(e.x, e.y, at.x - 1, at.y - 1, w + 4, h + 4) === 0;
      const ny = paElden ? nyEldplats(s, e.x, e.y, { x: at.x, y: at.y, w: w + 2, h: h + 2 }) : undefined;
      if (paElden && !ny) continue;
      const f = ny ?? e, dorr = dorrPlats(s, at.x, at.y, w + 2, h + 2, f);
      if (!dorr) continue;
      const ritning = husRitning(at.x, at.y, w + 2, h + 2, dorr, vagg, golvNu(s));
      if (!rumRymmer(nyttRumPlan(b.fn, w, h))) continue; // (kontrollen prövar det också: här söks nästa storlek)
      return [{ at: 'nyttHus', x: at.x, y: at.y, w: w + 2, h: h + 2, rum: [nyttRumPlan(b.fn, w, h)], ritning, oppnas: [], kostnad: ritningKostnad(ritning), varde: Math.min(1, platsAv(b, w * h) / Math.max(1, want)), plats: platsAv(b, w * h), ny }];
    }
    return [];
  },
};
// öppningen mitt på den sida som vetter mot elden, om man kan gå därifrån till elden när huset står där (inte ut i vattnet
// eller en ficka mellan vattnet och väggarna); annars den sida närmast elden där det går
function dorrPlats(s: State, x0: number, y0: number, W2: number, H2: number, f: { x: number; y: number }, reks?: Rek[]) {
  const at = { x: x0, y: y0 }, cx = x0 + (W2 - 1) / 2, cy = y0 + (H2 - 1) / 2;
  const mot = Math.abs(f.x + 0.5 - cx) > Math.abs(f.y + 0.5 - cy) ? (f.x < cx ? 'v' : 'o') : (f.y < cy ? 'n' : 's');
  // mitten av varje rums yttersidor (steg 16.3.6): rutan innanför är golv, så aldrig där en mellanvägg möter ytterväggen.
  // En yttersida är en sida där rutan utanför mitten inte ligger i någon av husets rektanglar (steg 16.3.7: också i ett L:s hörn)
  const iRek = (xx: number, yy: number) => (reks ?? []).some(q => xx >= q.x && xx < q.x + q.w && yy >= q.y && yy < q.y + q.h);
  const ute = (r: Rek, side: 'v' | 'o' | 'n' | 's') => {
    if (!reks) return true;
    const mx = r.x + 1 + Math.floor((r.w - 2) / 2), my = r.y + 1 + Math.floor((r.h - 2) / 2);
    return !(side === 'v' ? iRek(r.x - 1, my) : side === 'o' ? iRek(r.x + r.w, my) : side === 'n' ? iRek(mx, r.y - 1) : iRek(mx, r.y + r.h));
  };
  const sidor = (reks ?? [{ x: x0, y: y0, w: W2, h: H2 }]).flatMap(r => (['v', 'o', 'n', 's'] as const).filter(side => ute(r, side)).map(side => {
    const w = r.w - 2, h = r.h - 2;
    const ox = side === 'v' ? r.x : side === 'o' ? r.x + w + 1 : r.x + 1 + Math.floor(w / 2);
    const oy = side === 'n' ? r.y : side === 's' ? r.y + h + 1 : r.y + 1 + Math.floor(h / 2);
    const ux = ox + (side === 'v' ? -1 : side === 'o' ? 1 : 0), uy = oy + (side === 'n' ? -1 : side === 's' ? 1 : 0);
    return { side, ox, oy, ux, uy, d: Math.hypot(ux - f.x, uy - f.y) };
  })).sort((a, b) => (a.side === mot ? -1 : 0) - (b.side === mot ? -1 : 0) || a.d - b.d);
  const d = sidor.find(o => kanGaUt(s, at, W2, H2, o.ux, o.uy, f, reks));
  return d ? { x: d.ox, y: d.oy } : undefined;
}
// ett hus av rum (steg 16.3.6 och 16.3.7): varje rum är en rektangel i Hus.rek, med en öppning mitt på väggen mot grannen. Formerna
// (husFormer) prövas billigaste först, och den första som får en plats blir ritningen. Får ingen plats prövas barnens rum med en
// sovplats mindre, en i taget
function radHus(s: State, b: ByggBehov, okAt: (i: number) => boolean, want: number, rumAv: NonNullable<Byggnad['rum']>, vagg: string): Forslag[] {
  const golv = golvNu(s);
  for (let n = want; n >= Math.min(want, 2); n--) {
    const rum = rumAv(s, b.a, n);
    for (const { form, kostnad } of husFormer(rum, vagg, golv)) {
      const { w: W2, h: H2 } = yttreAv(form);
      const at = siteFor(s, form, okAt);
      if (!at) continue;
      // står huset där elden står, flyttas elden till närmaste lediga plats, och dörren vetter mot den nya platsen
      const e = eldPlats(s), paElden = rektAvstand(e.x, e.y, at.x - 1, at.y - 1, W2 + 2, H2 + 2) === 0;
      const ny = paElden ? nyEldplats(s, e.x, e.y, { x: at.x, y: at.y, w: W2, h: H2 }) : undefined;
      if (paElden && !ny) continue;
      const reks = formVid(form, at.x, at.y), dorr = dorrPlats(s, at.x, at.y, W2, H2, ny ?? e, reks);
      if (!dorr) continue;
      const ritning = formRitning(reks, dorr, vagg, golv), rumNy: Record<string, string> = {};
      // rummen med en annan funktion än husets får den när huset är klart (Hus.rumNy, steg 16.3.5): nyckeln är rummets översta vänstra golvruta
      rum.forEach((r, i) => { if (r.fn !== b.fn) rumNy[String((reks[i].y + 1) * W + reks[i].x + 1)] = r.fn; });
      const plats = rum.reduce((a, r, i) => a + ((BYGGNADER as Record<string, Byggnad>)[r.fn]?.sover ? sovPersoner((reks[i].w - 2) * (reks[i].h - 2)) : 0), 0);
      return [{ at: 'nyttHus', x: at.x, y: at.y, w: W2, h: H2, rek: reks, ...(Object.keys(rumNy).length ? { rumNy } : {}), rum: rum.map((r, i) => nyttRumPlan(r.fn, reks[i].w - 2, reks[i].h - 2)), ritning, oppnas: [], kostnad, varde: Math.min(1, plats / Math.max(1, want)), plats, ny }];
    }
  }
  return [];
}
// de inre mått (bredd, höjd) som rymmer rutor inom husreglerna, de PLAN.rumMatt minsta, i båda riktningarna (steg 16.3.7)
function rumMatt(rutor: number): { w: number; h: number }[] {
  const alt: { a: number; b: number }[] = [];
  for (let a = HUS.minSida; a <= HUS.maxSida; a++) {
    const b = Math.max(a, HUS.minSida, Math.ceil(rutor / a));
    if (b <= HUS.langSida * a && a * b <= BYGG.maxInne) alt.push({ a, b });
  }
  alt.sort((x, y) => x.a * x.b - y.a * y.b || (y.a - x.a));
  return alt.slice(0, PLAN.rumMatt).flatMap(({ a, b }) => a === b ? [{ w: a, h: b }] : [{ w: b, h: a }, { w: a, h: b }]);
}
// husets former av rummen (steg 16.3.7): det största rummet läggs först, och varje nytt rum mot en yttervägg på ett rum som redan
// ligger där, i början, mitten eller slutet av väggen. Rektanglarna (med väggarna) delar en rad väggrutor, ingen golvruta i den ena
// ligger i den andra, och minst en ruta av den gemensamma väggen har golv på båda sidor. Efter varje rum behålls de PLAN.formMax
// billigaste formerna efter ritningKostnad, utan dubbletter, och raden (radRek) är alltid med. Rektanglarna står i rummens ordning
export function husFormer(rum: { rutor: number }[], vagg: string, golv: string): { form: Rek[]; kostnad: number }[] {
  const ord = rum.map((_, i) => i).sort((a, b) => rum[b].rutor - rum[a].rutor || a - b);
  const kost = (f: (Rek | undefined)[]) => ritningKostnad(formRitning(f.filter((r): r is Rek => !!r), undefined, vagg, golv));
  const nyckel = (f: (Rek | undefined)[]) => { const y = yttreAv(f.filter((r): r is Rek => !!r)); return f.map(r => r ? `${r.x - y.x},${r.y - y.y},${r.w},${r.h}` : '-').join('|'); };
  const inne = (r: Rek, x: number, y: number) => x > r.x && y > r.y && x < r.x + r.w - 1 && y < r.y + r.h - 1;
  const krockar = (a: Rek, c: Rek) => { // en golvruta i den ena ligger i den andra
    for (let y = Math.max(a.y, c.y); y < Math.min(a.y + a.h, c.y + c.h); y++) for (let x = Math.max(a.x, c.x); x < Math.min(a.x + a.w, c.x + c.w); x++) if (inne(a, x, y) || inne(c, x, y)) return true;
    return false;
  };
  let former: { f: (Rek | undefined)[]; k: number }[] = rumMatt(rum[ord[0]].rutor).map(m => { const f: (Rek | undefined)[] = rum.map(() => undefined); f[ord[0]] = { x: 0, y: 0, w: m.w + 2, h: m.h + 2 }; return { f, k: 0 }; });
  for (const i of ord.slice(1)) {
    const nya = new Map<string, { f: (Rek | undefined)[]; k: number }>();
    for (const { f } of former) for (const q of f) if (q) for (const m of rumMatt(rum[i].rutor)) {
      const w = m.w + 2, h = m.h + 2, lagen: Rek[] = [];
      for (const t of [0, 0.5, 1]) {
        const py = q.y + Math.floor((q.h - h) * t), px = q.x + Math.floor((q.w - w) * t);
        lagen.push({ x: q.x + q.w - 1, y: py, w, h }, { x: q.x - w + 1, y: py, w, h }, { x: px, y: q.y + q.h - 1, w, h }, { x: px, y: q.y - h + 1, w, h });
      }
      for (const r of lagen) {
        const delar = r.x === q.x + q.w - 1 || r.x + r.w - 1 === q.x ? Math.min(r.y + r.h - 1, q.y + q.h - 1) - Math.max(r.y + 1, q.y + 1) : Math.min(r.x + r.w - 1, q.x + q.w - 1) - Math.max(r.x + 1, q.x + 1);
        if (delar < 1 || f.some(o => o && krockar(o, r))) continue;
        const nf = f.slice(); nf[i] = r;
        if (nf.reduce((a, o) => a + (o ? (o.w - 2) * (o.h - 2) : 0), 0) > BYGG.maxInne) continue;
        const k = nyckel(nf);
        if (!nya.has(k)) nya.set(k, { f: nf, k: kost(nf) });
      }
    }
    former = [...nya.values()].sort((a, b) => a.k - b.k).slice(0, PLAN.formMax);
  }
  const ut = former.map(({ f }) => f as Rek[]);
  // raden (steg 16.3.6) är alltid en av formerna
  for (let d = HUS.minSida; d <= HUS.maxSida; d++) {
    const L = rum.map(r => Math.max(HUS.minSida, Math.ceil(r.rutor / d)));
    if (L.some(l => Math.min(l, d) > HUS.maxSida || Math.max(l, d) > HUS.langSida * Math.min(l, d)) || L.reduce((a, l) => a + l * d, 0) > BYGG.maxInne) continue;
    for (const lodrat of [false, true]) ut.push(radRek(0, 0, lodrat, d, L));
  }
  const sedda = new Set<string>();
  return ut.map(form => { const y = yttreAv(form); return form.map(r => ({ x: r.x - y.x, y: r.y - y.y, w: r.w, h: r.h })); })
    .filter(form => { const k = nyckel(form); if (sedda.has(k)) return false; sedda.add(k); return true; })
    .map(form => ({ form, kostnad: ritningKostnad(formRitning(form, undefined, vagg, golv)) }))
    .sort((a, b) => a.kostnad - b.kostnad || yttreAv(a.form).h - yttreAv(b.form).h); // liggande före stående (steg 9.2.133)
}
// rummens rektanglar i raden från (x0, y0): inre djup d och längderna L, med en gemensam vägg mellan grannarna
function radRek(x0: number, y0: number, lodrat: boolean, d: number, L: number[]): Rek[] {
  let o = 0;
  return L.map(l => { const r = lodrat ? { x: x0, y: y0 + o, w: d + 2, h: l + 2 } : { x: x0 + o, y: y0, w: l + 2, h: d + 2 }; o += l + 1; return r; });
}
// ritningen till husets rektanglar: golv inne, väggar runt, en öppning mitt på den del av varje gemensam vägg som har golv på båda
// sidor, och ytterdörren (steg 16.3.7)
export function formRitning(reks: Rek[], dorr: { x: number; y: number } | undefined, vagg: string, golv: string): Andring[] {
  const inne = (xx: number, yy: number) => reks.some(r => xx > r.x && yy > r.y && xx < r.x + r.w - 1 && yy < r.y + r.h - 1);
  const oppen = new Set<number>();
  for (let i = 0; i < reks.length; i++) for (let j = i + 1; j < reks.length; j++) {
    const a = reks[i], c = reks[j];
    const lodVagg = a.x + a.w - 1 === c.x ? c.x : c.x + c.w - 1 === a.x ? a.x : undefined;
    const vagVagg = a.y + a.h - 1 === c.y ? c.y : c.y + c.h - 1 === a.y ? a.y : undefined;
    if (lodVagg !== undefined) {
      const y0 = Math.max(a.y, c.y) + 1, y1 = Math.min(a.y + a.h, c.y + c.h) - 2;
      if (y1 >= y0) oppen.add((y0 + Math.floor((y1 - y0) / 2)) * W + lodVagg);
    } else if (vagVagg !== undefined) {
      const x0 = Math.max(a.x, c.x) + 1, x1 = Math.min(a.x + a.w, c.x + c.w) - 2;
      if (x1 >= x0) oppen.add(vagVagg * W + x0 + Math.floor((x1 - x0) / 2));
    }
  }
  const ut: Andring[] = [], sedda = new Set<number>();
  for (const r of reks) for (let yy = r.y; yy < r.y + r.h; yy++) for (let xx = r.x; xx < r.x + r.w; xx++) {
    const i = yy * W + xx;
    if (sedda.has(i)) continue;
    sedda.add(i);
    ut.push({ x: xx, y: yy, m: dorr && dorr.x === xx && dorr.y === yy || oppen.has(i) ? 'oppning' : inne(xx, yy) ? golv : vagg });
  }
  return ut;
}
const yttreAv = (reks: Rek[]) => { const x = Math.min(...reks.map(r => r.x)), y = Math.min(...reks.map(r => r.y)); return { x, y, w: Math.max(...reks.map(r => r.x + r.w)) - x, h: Math.max(...reks.map(r => r.y + r.h)) - y }; };
// bygga ut (steg 7.2.5): huset blir större åt ett håll och är fortfarande en rektangel. Den nya delen byggs klar först, och den
// gamla väggen blir golv sist. Ligger dörren på den väggen flyttas den ut till den nya väggen
const byggaUt: AtgardDef = {
  namn: 'Bygga ut', steg: 1, hus: true,
  foresla: (s, b, okAt) => {
    const hs = housesOf(s).filter(h => h.klar && !h.ut && !fnOf(h).omkring && (b.a.hus !== undefined ? h.id === b.a.hus : b.a.tro !== undefined ? h.tro === b.a.tro && fnId(h) === b.fn : b.a.ag !== undefined ? h.ag === b.a.ag && fnId(h) === b.fn : h.ag === undefined && h.tro === undefined && fnId(h) === b.fn && (!fnOf(h).lager || husInne(h) < HUS.forradMax))); // ett förrådshus byggs ut till sin största storlek (steg 12.1.18)
    const ut: Forslag[] = [], want = onskadPlats(s, b);
    for (const h of hs) for (const r of h.rek) for (const side of ['v', 'o', 'n', 's'] as const) { // varje rektangel av huset kan förlängas (steg 16.3.4)
      const lodrat = side === 'n' || side === 's', iw = r.w - 2, ih = r.h - 2, ovr = husInne(h) - iw * ih;
      for (let k = 1; k <= HUS.maxSida; k++) {
        const nw = iw + (lodrat ? 0 : k), nh = ih + (lodrat ? k : 0);
        if (Math.min(nw, nh) > HUS.maxSida || Math.max(nw, nh) > HUS.langSida * Math.min(nw, nh) || ovr + nw * nh > BYGG.maxInne || fnOf(h).lager && ovr + nw * nh > HUS.forradMax) break;
        const f = utbyggnad(s, h, r, side, k, b, okAt);
        if (!f) break;
        ut.push({ ...f, varde: Math.min(1, f.plats / Math.max(1, want)) });
        if (f.plats >= want) break;
      }
    }
    // en flygel mot en del av en yttervägg (steg 16.3.8): ett rum till med husets funktion. Ett förrådshus får ingen, eftersom dess
    // lagerplats är en rektangel
    for (const h of hs) if (!fnOf(h).lager) for (const r of h.rek) for (const side of ['v', 'o', 'n', 's'] as const) for (const t of [0, 0.5, 1]) {
      const matt: { iw: number; ih: number }[] = [];
      for (let a = HUS.minSida; a <= HUS.maxSida; a++) for (let c = HUS.minSida; c <= HUS.maxSida; c++) if (Math.max(a, c) <= HUS.langSida * Math.min(a, c) && husInne(h) + a * c <= BYGG.maxInne) matt.push({ iw: a, ih: c });
      matt.sort((p, q) => p.iw * p.ih - q.iw * q.ih || Math.abs(p.iw - p.ih) - Math.abs(q.iw - q.ih));
      for (const { iw, ih } of matt) {
        const rum = nyttRumPlan(fnId(h), iw, ih);
        if (!rumRymmer(rum)) continue; // (kontrollen prövar det också: här söks nästa storlek)
        const f = flygel(s, h, r, side, t, iw, ih, okAt);
        if (!f) continue;
        const plats = platsAv(b, iw * ih);
        ut.push({ ...f, rum: [rum], plats, varde: Math.min(1, plats / Math.max(1, want)) });
        if (plats >= want) break;
      }
    }
    return ut;
  },
};
// en flygel (steg 16.3.8): en ny rektangel med de inre måtten iw×ih mot sidan side av husets rektangel r, i början (t = 0), mitten
// (0,5) eller slutet (1) av väggen. Den delar en rad väggrutor med r, ingen golvruta i den ena ligger i någon av husets rektanglar,
// och minst en ruta av den gemensamma väggen har fritt golv på båda sidor: den av dem som är närmast mitten blir en öppning (oppnas). Ritningen är
// flygelns rutor utanför huset. Marken prövas som för en förlängning
function flygel(s: State, h: Hus, r: Rek, side: 'v' | 'o' | 'n' | 's', t: number, iw: number, ih: number, okAt: (i: number) => boolean): Forslag | undefined {
  const w = iw + 2, hh = ih + 2, py = r.y + Math.floor((r.h - hh) * t), px = r.x + Math.floor((r.w - w) * t);
  const R: Rek = side === 'o' ? { x: r.x + r.w - 1, y: py, w, h: hh } : side === 'v' ? { x: r.x - w + 1, y: py, w, h: hh } : side === 's' ? { x: px, y: r.y + r.h - 1, w, h: hh } : { x: px, y: r.y - hh + 1, w, h: hh };
  const inne = (q: Rek, x: number, y: number) => x > q.x && y > q.y && x < q.x + q.w - 1 && y < q.y + q.h - 1;
  for (const q of h.rek) for (let y = Math.max(q.y, R.y); y < Math.min(q.y + q.h, R.y + R.h); y++) for (let x = Math.max(q.x, R.x); x < Math.min(q.x + q.w, R.x + R.w); x++) if (inne(q, x, y) || inne(R, x, y)) return undefined;
  // den gemensamma väggen: rutorna med golv på båda sidor, och öppningen mitt på dem
  const lod = side === 'v' || side === 'o', vx = side === 'o' ? r.x + r.w - 1 : r.x, vy = side === 's' ? r.y + r.h - 1 : r.y;
  const a0 = lod ? Math.max(r.y, R.y) + 1 : Math.max(r.x, R.x) + 1, a1 = lod ? Math.min(r.y + r.h, R.y + R.h) - 2 : Math.min(r.x + r.w, R.x + R.w) - 2;
  if (a1 < a0) return undefined;
  // rutan i r bakom väggen måste vara fritt golv: i ett delat rum kan mellanväggen stå där, och på golvet en station, som i rakaLinjer
  const mitt = a0 + Math.floor((a1 - a0) / 2), vagg = (k: number) => lod ? { x: vx, y: k } : { x: k, y: vy }, st = stationRutor(s).at;
  const fritt = (k: number) => { const q = vagg(k), x = q.x + (side === 'v' ? 1 : side === 'o' ? -1 : 0), y = q.y + (side === 'n' ? 1 : side === 's' ? -1 : 0); return bitAt(s, x, y)?.k !== 'vagg' && !st.has(y * W + x); };
  const k = Array.from({ length: a1 - a0 + 1 }, (_, i) => a0 + i).sort((p, q) => Math.abs(p - mitt) - Math.abs(q - mitt)).find(fritt);
  if (k === undefined) return undefined;
  const op = vagg(k);
  const g = gridOf(s), M = PLATS.husMellan, ritning: Andring[] = [];
  // husets dörr får inte hamna inne i flygeln
  if (bitsOf(s).some(b => b.hus === h.id && b.k === 'oppning' && b.x >= R.x && b.x < R.x + R.w && b.y >= R.y && b.y < R.y + R.h)) return undefined;
  for (let yy = R.y - M; yy < R.y + R.h + M; yy++) for (let xx = R.x - M; xx < R.x + R.w + M; xx++) {
    const iR = xx >= R.x && xx < R.x + R.w && yy >= R.y && yy < R.y + R.h;
    if (!iR) { if (inMap(xx, yy) && g.at.has(yy * W + xx) && g.at.get(yy * W + xx)!.hus !== h.id) return undefined; continue; }
    if (iHusRek(h, xx, yy)) continue;
    if (!inMap(xx, yy) || !okAt(yy * W + xx)) return undefined;
    ritning.push({ x: xx, y: yy, m: inne(R, xx, yy) ? golvNu(s) : vaggFor(s, h) });
  }
  if (husNara(s, R.x, R.y, R.w, R.h, M, h)) return undefined;
  if (stangerIn(s, R.x, R.y, R.w, R.h)) return undefined;
  const e0 = eldPlats(s);
  if (rektAvstand(e0.x, e0.y, R.x, R.y, R.w, R.h) < PLAN.utEld) return undefined;
  const oppnas: Andring[] = [{ x: op.x, y: op.y, m: 'oppning' }];
  return { at: 'byggaUt', hus: h, x: R.x, y: R.y, w: R.w, h: R.h, rek: [...h.rek, R], ritning, oppnas, kostnad: ritningKostnad(ritning), varde: 0, plats: 0 };
}
// så många fler får plats när rummet r i huset h får nya golvrutor till (personer i ett sovrum, steg 9.2.36): rummet som växer räknas,
// och ett rum där ingen sover ger inga sovplatser hur stort det än blir (steg 16.3.582)
function merPlats(s: State, b: ByggBehov, h: Hus, r: Rum | undefined, nya: number) {
  if (r && sover(b) && !rumFnOf(s, r).sover) return 0;
  const nu = r ? rumGolv(r).length : husInne(h);
  return platsAv(b, nu + nya) - platsAv(b, nu);
}
// rektangeln r av huset h förlängs k rutor åt sidan side, för behovet u (plats: så många fler får plats)
function utbyggnad(s: State, h: Hus, r: Rek, side: 'v' | 'o' | 'n' | 's', k: number, u: ByggBehov, okAt: (i: number) => boolean): Forslag | undefined {
  const x = side === 'v' ? r.x - k : r.x, y = side === 'n' ? r.y - k : r.y, w = r.w + (side === 'v' || side === 'o' ? k : 0), hh = r.h + (side === 'n' || side === 's' ? k : 0);
  const g = gridOf(s), M = PLATS.husMellan, ritning: Andring[] = [], oppnas: Andring[] = [];
  const nyRuta = (xx: number, yy: number) => !iHusRek(h, xx, yy);
  // marken: fria rutor, och plats för en stig till grannarna (2.10.8)
  for (let yy = y - M; yy < y + hh + M; yy++) for (let xx = x - M; xx < x + w + M; xx++) {
    const inne = xx >= x && xx < x + w && yy >= y && yy < y + hh;
    if (!inne) { if (inMap(xx, yy) && g.at.has(yy * W + xx) && g.at.get(yy * W + xx)!.hus !== h.id) return undefined; continue; }
    if (nyRuta(xx, yy) && !okAt(yy * W + xx)) return undefined;
  }
  if (husNara(s, x, y, w, hh, M, h)) return undefined; // också ett planerat hus, som rutnätet inte ser än
  const kant = (xx: number, yy: number) => xx === x || yy === y || xx === x + w - 1 || yy === y + hh - 1;
  // den gamla väggen mot den nya delen, och dörren om den ligger där
  const gammal = (xx: number, yy: number) => side === 'v' ? xx === r.x && yy > r.y && yy < r.y + r.h - 1 : side === 'o' ? xx === r.x + r.w - 1 && yy > r.y && yy < r.y + r.h - 1 : side === 'n' ? yy === r.y && xx > r.x && xx < r.x + r.w - 1 : yy === r.y + r.h - 1 && xx > r.x && xx < r.x + r.w - 1;
  let dorrFlyttas: { x: number; y: number } | undefined;
  // väggen som öppnas gränsar till ett enda rum: två rum (med olika funktion) slås aldrig ihop (steg 16.3.5)
  const ix = side === 'v' ? 1 : side === 'o' ? -1 : 0, iy = side === 'n' ? 1 : side === 's' ? -1 : 0, rumBakom = new Set<Rum>();
  for (const b of bitsOf(s)) if (b.hus === h.id && gammal(b.x, b.y)) { const q = roomAt(s, b.x + ix, b.y + iy); if (q) rumBakom.add(q); }
  if (rumBakom.size > 1) return undefined;
  for (const b of bitsOf(s)) if (b.hus === h.id && gammal(b.x, b.y)) { oppnas.push({ x: b.x, y: b.y, m: golvNu(s) }); if (b.k === 'oppning') dorrFlyttas = { x: b.x, y: b.y }; }
  const dorr = dorrFlyttas ? { x: side === 'v' ? x : side === 'o' ? x + w - 1 : dorrFlyttas.x, y: side === 'n' ? y : side === 's' ? y + hh - 1 : dorrFlyttas.y } : undefined;
  const vagg = vaggFor(s, h); // trons hus byggs ut med planens vägg (steg 10.3.21), de andra med byns (steg 10.10.7)
  for (let yy = y; yy < y + hh; yy++) for (let xx = x; xx < x + w; xx++) {
    if (!nyRuta(xx, yy)) continue;
    ritning.push({ x: xx, y: yy, m: dorr && dorr.x === xx && dorr.y === yy ? 'oppning' : kant(xx, yy) ? vagg : golvNu(s) });
  }
  if (dorr) {
    const e = eldPlats(s), ux = dorr.x + (side === 'v' ? -1 : side === 'o' ? 1 : 0), uy = dorr.y + (side === 'n' ? -1 : side === 's' ? 1 : 0);
    if (!kanGaUt(s, { x, y }, w, hh, ux, uy, e)) return undefined;
  }
  if (stangerIn(s, x, y, w, hh)) return undefined;
  const e0 = eldPlats(s);
  if (rektAvstand(e0.x, e0.y, x, y, w, hh) < PLAN.utEld) return undefined; // inte närmare elden än så, för röken och gnistorna
  return { at: 'byggaUt', hus: h, x, y, w, h: hh, rek: h.rek.map(q => q === r ? { x, y, w, h: hh } : q), ritning, oppnas, kostnad: ritningKostnad(ritning) + ritningKostnad(oppnas), varde: 0, plats: merPlats(s, u, h, [...rumBakom][0], k * (ix ? r.h - 2 : r.w - 2)) };
}
// ---------- förbättringarna (steg 7.2.10) ----------
// Byn stannar aldrig: när inget behov är akut föreslår Byggplanen ett bättre golv, ett eget rum åt en växande familj och en
// utbyggnad åt den rika. Bitarna märks forb och byggs på nivån Förbättra i Arbetsordningen (val.ts)
// golvet väljs efter rummet (steg 16.3.14 och 16.3.84, Byggsystemet: Golven): varje del av golvets nytta är en rad i GOLVDELAR med en vikt
// i GOLV, vad materialet ger (del) och i vilka rum delen gäller (galler, ur rumInfo). Ett nytt hus får golvet ur byplanen (golvNu)
export const GOLV = balans('golv', { fin: 0.3, ligga: 0.15, eld: 0.3, smuts: 0.2 });
export const GOLVDELAR: { id: keyof typeof GOLV; del: (M: Material) => number; galler: (i: RumInfo) => boolean }[] = [
  { id: 'fin', del: M => M.fin ?? 0, galler: i => i.sov + i.bord + i.kok + i.eld + i.arbete + (i.smedja ?? 0) >= 1 }, // rum där folk är
  { id: 'ligga', del: M => M.ligga ?? 0, galler: i => i.sov >= 1 },
  { id: 'eld', del: M => -(M.brinner ?? 0), galler: i => i.eld + (i.smedja ?? 0) >= 1 },
  { id: 'smuts', del: M => (M.suger ?? 1) - 1, galler: i => i.forvar + i.tork + i.krubba + i.slakt >= 1 }, // där saker ligger, djur står eller man slaktar
];
export const golvPoang = (M: Material, i: RumInfo) => GOLVDELAR.reduce((n, d) => n + (d.galler(i) ? GOLV[d.id] * d.del(M) : 0), 0);
// golven byn kan lägga: raderna i MATERIAL med k golv, item och tek (inte vägarna), när någon kan tekniken och materialet finns att få
const golvByn = (s: State) => Object.keys(MATERIAL).filter(m => {
  const M = MATERIAL[m];
  if (M.k !== 'golv' || !M.item || !M.tek || M.vag || !kanTek(s, M.tek)) return false;
  if (M.item === 'lera') return harSak(s, 'lera');
  if (M.item === 'byggsten') return stenFrakt(s) < Infinity;
  return true;
});
const battreGolv: AtgardDef = {
  namn: 'Byta material', steg: 0, sten: true, tek: true,
  foresla: (s, b) => {
    if (b.fn !== 'forbattra') return [];
    const golv = golvByn(s);
    if (!golv.length) return [];
    const g = gridOf(s), ut: Forslag[] = [];
    for (const r of g.rooms) {
      const h = r.hus === undefined ? undefined : husById(s, r.hus);
      if (!h?.klar || h.ut || !r.tiles.length) continue;
      const i = rumInfo(s, r);
      const rutor = r.tiles.map(t => g.at.get(t)).filter((q): q is Bit => q?.k === 'golv' && q.b >= 1).sort((a, c) => a.id - c.id);
      if (!rutor.length) continue;
      // golvet byts när ett annat material gör mer nytta i rummet per kostnad (steg 16.3.84): för varje ruta det material
      // vars ökning av poängen mot rutans golv är störst per kostnad, och rummet föreslår den ruta som ger mest. Poängen är hela
      // rummets nytta, så den enda ruta som byts är värd sin del av den (steg 16.3.595, Vad byn bygger och gör)
      const P = new Map(golv.map(m => [m, golvPoang(MATERIAL[m], i)])), K = new Map(golv.map(m => [m, Math.max(PROJEKT_TAL.minKostnad, vaggKostnad(s, m))]));
      let bast: { j: Bit; m: string; varde: number } | undefined, bastSc = 0;
      for (const j of rutor) {
        const nu = golvPoang(MATERIAL[j.m], i);
        for (const m of golv) {
          const varde = P.get(m)! - nu, sc = varde / K.get(m)!;
          if (varde > 1e-9 && sc > bastSc + 1e-12) { bast = { j, m, varde }; bastSc = sc; }
        }
      }
      if (!bast) continue;
      const { j, m, varde } = bast;
      ut.push({ at: 'battreGolv', hus: h, x: h.x, y: h.y, w: h.w, h: h.h, ritning: [{ x: j.x, y: j.y, m }], oppnas: [], kostnad: vaggKostnad(s, m), varde: varde / r.tiles.length, plats: 0 });
    }
    return ut;
  },
};
// väggarna klinas med lera där folk sover (steg 16.3.12): ett förslag per rum i ett färdigt hus, med värdet ur hur mycket bättre
// rummet håller värmen gånger de som sover där. Väggarna klinas sedan på nivån Förbättra (forbHusVarde i val.ts)
const klinaA: AtgardDef = {
  namn: 'Klina', steg: 0, tek: true,
  foresla: (s, b) => {
    if (b.fn !== 'forbattra' || !kanTek(s, 'lerklining') || !harSak(s, 'lera')) return [];
    const g = gridOf(s), ut: Forslag[] = [];
    for (const r of g.rooms) {
      const h = r.hus === undefined ? undefined : husById(s, r.hus);
      if (!h?.klar || h.ut || !r.tiles.length) continue;
      const folk = rumInfo(s, r).folk;
      if (folk < 1) continue;
      const vaggar = r.walls.map(i => g.at.get(i)!).filter(q => q?.k === 'vagg');
      const ritning: Andring[] = [];
      let stiger = 0;
      for (const q of vaggar) {
        if (q.b < 1 || !MATERIAL[q.m].klina || q.kl !== undefined) continue;
        ritning.push({ x: q.x, y: q.y, m: q.m });
        stiger += (KLINA.isol - (MATERIAL[q.m].isol ?? 0)) * (0.5 + 0.5 * q.c);
      }
      if (!ritning.length) continue;
      const kostnad = ritning.length * (KLINA.lera * grundvarde('lera') + KLINA.min / 60 * ARBETE);
      ut.push({ at: 'klinaA', hus: h, x: h.x, y: h.y, w: h.w, h: h.h, ritning, oppnas: [], kostnad, varde: PLAN.klinVarme * folk * stiger / vaggar.length, plats: 0 });
    }
    return ut;
  },
};
// Nytt rum (steg 16.3.9): där något som passar dåligt ihop med att sova står i ett rum där folk sover, eller fler sover där än ett
// eget sovrum rymmer, bygger byn en mellanvägg, i alla hus (också långhuset). Varje rak linje tvärs över rummet, från vägg till
// vägg, prövas: alla rutor golv i rummet, ingen station, ingen ruta bredvid en öppning och minst HUS.minSida rutor på varje sida.
// En sida utan bäddar med en tagg som har en funktion (köket, verkstaden) blir det rummet (rumNy); de andra är sovsidor, och alla
// som sover i rummet ska rymmas där. Värdet är vilan som vinns (nyttRumVila i rum.ts) gånger PLAN.nyttRum
const nyttRum: AtgardDef = {
  namn: 'Nytt rum', steg: 0,
  foresla: (s, b, okAt) => {
    if (b.fn !== 'forbattra') return [];
    const g = gridOf(s), st = stationRutor(s), ut: Forslag[] = [];
    const bast = (fs: Forslag[]) => fs.reduce<Forslag | undefined>((m, f) => !m || f.varde / f.kostnad > m.varde / m.kostnad ? f : m, undefined);
    for (const r of g.rooms) {
      const h = husById(s, r.hus);
      if (!h?.klar || h.ut || !r.tiles.length || !rumFnOf(s, r).sover) continue;
      // mellanväggen och flygeln (steg 16.3.10) jämförs i valj efter värdet per kostnad
      const m = bast(mellanvaggar(s, h, r, st)), f = bast(nyFlygel(s, h, r, okAt));
      if (m) ut.push(m);
      if (f) ut.push(f);
    }
    return ut;
  },
};
// Nytt rum med en flygel (steg 16.3.10): de som sover i rummet r får en flygel, och rummet får funktionen av sin tagg (kök,
// verkstad). Bara ett rum med en sådan tagg, och inte i ett förrådshus. Flygeln har inre yta minst sovRutorFor(folk) och läggs mot
// rummets rektangel med öppningen in i rummet; vilan räknas som för mellanväggen, med flygeln som enda sovsida
function nyFlygel(s: State, h: Hus, r: Rum, okAt: (i: number) => boolean): Forslag[] {
  const ut: Forslag[] = [];
  if (fnOf(h).lager) return ut;
  const info = rumInfo(s, r), fn = taggFn(taggarAv(info));
  if (!fn || info.folk < 1) return ut;
  const rutor = new Set(r.tiles), behov = sovRutorFor(info.folk);
  const matt: { iw: number; ih: number }[] = [];
  for (let a = HUS.minSida; a <= HUS.maxSida; a++) for (let c = HUS.minSida; c <= HUS.maxSida; c++) if (a * c >= behov && Math.max(a, c) <= HUS.langSida * Math.min(a, c) && husInne(h) + a * c <= BYGG.maxInne) matt.push({ iw: a, ih: c });
  matt.sort((p, q) => p.iw * p.ih - q.iw * q.ih || Math.abs(p.iw - p.ih) - Math.abs(q.iw - q.ih));
  for (const rek of h.rek) {
    if (!r.tiles.some(i => iHusRek({ ...h, rek: [rek] }, i % W, Math.floor(i / W)))) continue; // rummets rektangel
    for (const side of ['v', 'o', 'n', 's'] as const) for (const t of [0, 0.5, 1]) for (const { iw, ih } of matt) {
      const f = flygel(s, h, rek, side, t, iw, ih, okAt);
      if (!f) continue;
      // öppningen leder in i rummet
      const o = f.oppnas[0], inat = side === 'o' ? -1 : side === 'v' ? 1 : 0, ned = side === 's' ? -1 : side === 'n' ? 1 : 0;
      if (!o || !rutor.has((o.y + ned) * W + o.x + inat)) continue;
      const sov = sovPersoner(iw * ih), t2 = taggarAv({ rutor: iw * ih, sov, folk: info.folk, bord: 0, eld: 0, arbete: 0, forvar: 0, scen: 0, tork: 0, pynt: 0, smuts: 0, slakt: 0, krubba: 0, kok: 0, bara: new Set() });
      const vila = nyttRumVila(s, r, [{ t: t2, folk: info.folk }]);
      if (vila <= 1e-9) break;
      // flygeln där de sover, och det gamla rummet med funktionerna av det som står där (steg 16.3.81)
      const rum: RumPlan[] = [{ t: t2, folk: info.folk, rutor: iw * ih, sida: Math.min(iw, ih) }, { t: grundTaggar({ ...info, sov: 0, folk: 0 }), folk: 0, rutor: r.tiles.length, sida: sidaAv(r.tiles) }];
      ut.push({ ...f, at: 'nyttRum', rumNy: { [rumNyckel(r)]: fn }, rum, varde: Math.min(1, PLAN.nyttRum * vila), plats: 0 });
      break; // den minsta flygeln som ryms på den här platsen
    }
  }
  return ut;
}
// de raka linjerna tvärs över rummet r där en mellanvägg kan stå, som förslag med värde
// de raka linjerna tvärs över rummet r där en mellanvägg kan stå (Nytt rum, steg 16.3.9, och förrådsrummet, steg 16.3.26): alla
// rutor golv i rummet i ett stycke från vägg till vägg, ingen station, ingen ruta bredvid en öppning och minst HUS.minSida rutor
// på varje sida. ritning: väggen med öppningen på den ruta närmast mitten som har fritt golv på båda sidor. nyckel: varje sidas
// nyckel som rum efter delningen, den minsta av alla sidans golvrutor, också de som läggs om (rumNyckel, steg 16.3.176)
function rakaLinjer(s: State, h: Hus, r: Rum, st: ReturnType<typeof stationRutor>) {
  const rutor = new Set(r.tiles), ut: { sidor: number[][]; info: { t: number[]; i: RumInfo; nyckel: string }[]; ritning: Andring[] }[] = [];
  const oppningVid = (i: number) => GRANNAR4.some(([dx, dy]) => bitAt(s, i % W + dx, Math.floor(i / W) + dy)?.k === 'oppning');
  const xs = r.tiles.map(i => i % W), ys = r.tiles.map(i => Math.floor(i / W));
  for (const lodratt of [true, false]) {
    const [a0, a1] = lodratt ? [Math.min(...xs), Math.max(...xs)] : [Math.min(...ys), Math.max(...ys)];
    for (let a = a0 + HUS.minSida; a <= a1 - HUS.minSida; a++) {
      // linjen: rummets rutor i kolumnen (raden) a, i ett stycke från vägg till vägg
      const linje = r.tiles.filter(i => (lodratt ? i % W : Math.floor(i / W)) === a).sort((p, q) => p - q);
      const steg = lodratt ? W : 1;
      if (!linje.length || linje.some((i, k) => k > 0 && i - linje[k - 1] !== steg)) continue;
      if (linje.some(i => st.at.has(i) || oppningVid(i))) continue;
      const sidor = [r.tiles.filter(i => (lodratt ? i % W : Math.floor(i / W)) < a), r.tiles.filter(i => (lodratt ? i % W : Math.floor(i / W)) > a)];
      const bredd = (t: number[]) => new Set(t.map(i => lodratt ? i % W : Math.floor(i / W))).size;
      if (sidor.some(t => bredd(t) < HUS.minSida)) continue;
      const fritt = (i: number) => rutor.has(i) && !st.at.has(i);
      const mitt = (linje.length - 1) / 2, dorr = [...linje.keys()].sort((p, q) => Math.abs(p - mitt) - Math.abs(q - mitt)).find(k => fritt(linje[k] - (lodratt ? 1 : W)) && fritt(linje[k] + (lodratt ? 1 : W)));
      if (dorr === undefined) continue;
      const ritning: Andring[] = linje.map((i, k) => ({ x: i % W, y: Math.floor(i / W), m: k === dorr ? 'oppning' : 'timmer' }));
      const pa = (i: number) => lodratt ? i % W : Math.floor(i / W), golv = [rumGolv(r).filter(i => pa(i) < a), rumGolv(r).filter(i => pa(i) > a)];
      ut.push({ sidor, info: sidor.map((t, j) => ({ t, i: rumInfo(s, { id: -1, tiles: t, walls: [], open: 0, hus: h.id }), nyckel: String(Math.min(...golv[j])) })), ritning });
    }
  }
  return ut;
}
function mellanvaggar(s: State, h: Hus, r: Rum, st: ReturnType<typeof stationRutor>): Forslag[] {
  const folk = rumInfo(s, r).folk, ut: Forslag[] = [];
  if (folk < 1) return ut;
  for (const { info, ritning } of rakaLinjer(s, h, r, st)) {
    // en sida utan bäddar med en tagg som har en funktion blir det rummet; de andra är sovsidor
    const rumNy: Record<string, string> = {}, sov: { t: Set<RumTagg>; plats: number; folk: number; rum: RumPlan }[] = [], rum: RumPlan[] = [];
    for (const q of info) {
      const fn = !q.i.badd ? taggFn(taggarAv({ ...q.i, sov: 0, folk: 0 })) : undefined, nyckel = q.nyckel;
      // sidan som rum (steg 16.3.81): funktionerna av det som står där, och på en sovsida de som sover där (fördelas nedan)
      const plan: RumPlan = { t: grundTaggar(fn ? { ...q.i, sov: 0, folk: 0 } : q.i), folk: 0, rutor: q.t.length, sida: sidaAv(q.t) };
      rum.push(plan);
      if (fn) rumNy[nyckel] = fn;
      else { sov.push({ t: taggarAv(q.i), plats: q.i.sov, folk: 0, rum: plan }); if (rumFnId(s, r) !== fnId(h)) rumNy[nyckel] = rumFnId(s, r); } // en sovsida behåller rummets funktion
    }
    if (!sov.length || sov.reduce((n, q) => n + q.plats, 0) < folk) continue; // alla som sover i rummet ska rymmas på sovsidorna
    // de som sover fördelas på sovsidorna, först där de får ett eget rum
    let kvar = folk;
    for (const q of [...sov].sort((p, o) => (o.t.has('sovrum') ? 1 : 0) - (p.t.has('sovrum') ? 1 : 0))) { q.folk = Math.min(kvar, q.plats); kvar -= q.folk; q.rum.folk = q.folk; }
    const vila = nyttRumVila(s, r, sov);
    if (vila <= 1e-9) continue; // ett rum utan något att vinna får ingen ritning
    ut.push({ at: 'nyttRum', hus: h, x: h.x, y: h.y, w: h.w, h: h.h, ...(Object.keys(rumNy).length ? { rumNy } : {}), rum, ritning, oppnas: [], kostnad: ritningKostnad(ritning), varde: Math.min(1, PLAN.nyttRum * vila), plats: 0 });
  }
  return ut;
}
// hemmen blir finare (steg 10.2.69): hur mycket familjen har över (det den äger mot byns median per person och PLAN.hemRik, 0 till 2) och hur många rum huset har
export const hemOverskott = (s: State, ag: number) => iFraga(s, `hemOverskott${ag}`, () => {
  const f = formogenheter(s).egen, fam = familjOf(s, ag), alla = [...f.values()].sort((x, y) => x - y), med = alla.length ? alla[Math.floor(alla.length / 2)]! : 0;
  const hus = housesOf(s).reduce((n, h) => n + (h.ag !== undefined && fam.some(q => q.id === h.ag) ? husVarde(s, h) : 0), 0); // huset de har räknas inte som överskott
  const per = (fam.reduce((n, q) => n + (f.get(q.id) ?? 0), 0) - hus) / Math.max(1, fam.length);
  return med > 0 ? Math.min(2, Math.max(0, (per / med - 1) / (PLAN.hemRik - 1))) : 0;
});
const rikUt: AtgardDef = {
  namn: 'Bygga ut åt den rika', steg: 1,
  foresla: (s, b, okAt) => {
    if (b.fn !== 'forbattra') return [];
    for (const h of housesOf(s)) {
      // den rika bygger större (steg 10.2.69); egna rum kommer med mellanväggen (Nytt rum, steg 16.3.9)
      if (!arHem(h) || h.ag === undefined || !h.klar || h.ut || !rikOf(s, h.ag)) continue;
      const fs = byggaUt.foresla(s, { fn: fnId(h), a: { v: 1, plats: PLAN.rikExtra, ag: h.ag, hus: h.id }, sc: 0 }, okAt);
      if (fs.length) return fs.map(f => ({ ...f, varde: PLAN.forbRik * Math.max(1, hemOverskott(s, h.ag!)) }));
    }
    return [];
  },
};
// Förrådsrummet (steg 16.3.26, forradsrum.ts): en affär, ett familjehus eller en verkstad får ett eget förrådsrum i samma hus,
// bakom en mellanvägg (sidan utan bäddar och stationer, och de som sover i rummet ryms på den andra sidan) eller som en flygel med
// öppningen in i huset. Rummet rymmer minst högarna i byns lager som hör till huset (husetsHogar); värdet är vägen rummet sparar
// (forradSparat) mot kostnaden, som vägens (steg 16.3.25), och ett förslag ges bara när det sparar mer än det kostar
const forradRumA: AtgardDef = {
  namn: 'Förrådsrum', steg: 0,
  foresla: (s, b, okAt) => {
    if (b.fn !== 'forbattra') return [];
    const ut: Forslag[] = [], st = stationRutor(s);
    for (const h of housesOf(s)) {
      if (!h.klar || h.ut || forradRum(s, h).length) continue;
      const l = husetsSaker(s, h), n = husetsHogar(s, h, l).length;
      if (!n) continue;
      const sparat = forradSparat(s, h, l), fs: Forslag[] = [];
      for (const r of gridOf(s).rooms) {
        if (r.hus !== h.id || !r.tiles.length) continue;
        const folk = rumInfo(s, r).folk;
        for (const { info, ritning } of rakaLinjer(s, h, r, st)) for (let j = 0; j < 2; j++) {
          const f = info[j], a = info[1 - j];
          if (f.i.badd || f.t.length < n || f.t.some(i => st.at.has(i)) || folk > a.i.sov) continue;
          const rumNy: Record<string, string> = { [f.nyckel]: 'forrad' };
          if (rumFnId(s, r) !== fnId(h)) rumNy[a.nyckel] = rumFnId(s, r); // den andra sidan behåller rummets funktion
          const rum: RumPlan[] = [{ t: ['forrad'], folk: 0, rutor: f.t.length, sida: sidaAv(f.t) }, { t: grundTaggar(a.i), folk, rutor: a.t.length, sida: sidaAv(a.t) }]; // förrådet och den andra sidan (steg 16.3.81)
          fs.push({ at: 'forradRumA', hus: h, x: h.x, y: h.y, w: h.w, h: h.h, rumNy, rum, ritning, oppnas: [], kostnad: ritningKostnad(ritning), varde: 0, plats: 0 });
        }
      }
      // som en flygel: den minsta som rymmer högarna, på varje plats
      const matt: { iw: number; ih: number }[] = [];
      for (let a = HUS.minSida; a <= HUS.maxSida; a++) for (let c = HUS.minSida; c <= HUS.maxSida; c++) if (a * c >= n && Math.max(a, c) <= HUS.langSida * Math.min(a, c) && husInne(h) + a * c <= BYGG.maxInne) matt.push({ iw: a, ih: c });
      matt.sort((p, q) => p.iw * p.ih - q.iw * q.ih || Math.abs(p.iw - p.ih) - Math.abs(q.iw - q.ih));
      for (const rek of h.rek) for (const side of ['v', 'o', 'n', 's'] as const) for (const t of [0, 0.5, 1]) for (const { iw, ih } of matt) {
        const f = flygel(s, h, rek, side, t, iw, ih, okAt);
        if (!f) continue;
        fs.push({ ...f, at: 'forradRumA', rumNy: { [String((f.y + 1) * W + f.x + 1)]: 'forrad' }, rum: [nyttRumPlan('forrad', iw, ih)] }); // flygelns rum: dess översta vänstra golvruta
        break;
      }
      for (const f of fs) if (sparat > f.kostnad) ut.push({ ...f, varde: FORRADSRUM.varde * Math.min(1, (sparat - f.kostnad) / f.kostnad) });
    }
    return ut;
  },
};
// ---------- att köpa ett hus (steg 7.2.14 och 7.2.16) ----------
// Tre tal: husets värde (materialet och arbetet minus slitaget); vad det är värt för säljaren (värdet gånger hur väl det fyller
// familjens behov); vad det är värt för köparen (vad det skulle kosta att få samma rum på ett annat sätt, aldrig mer än familjen
// har råd med). Affären blir av när köparens högsta pris är minst säljarens lägsta, och priset hamnar däremellan efter
// relationen och handelsfärdigheten
const salesPlats = (s: State, h: Hus) => gridOf(s).rooms.filter(r => r.hus === h.id).reduce((n, r) => n + sovplatser(s, r), 0);
// Alla hus där man bor eller umgås går att köpa (steg 9.2.109), men priset följer hur mycket säljaren behöver huset. Förrådshus,
// verkstäder (en station står där), torkhus och vedbodar är inga bostäder och säljs inte
export function kopbart(s: State, h: Hus): boolean {
  return husStar(h) && KOPBARA.has(fnId(h)) && !harArbete(s, h);
}
// huset står färdigt (steg 16.3.561): alla väggar är byggda, ingen har rasat och det byggs inte ut. Det gäller alla hus som säljs, också
// ett företags (foretagMarknad i stangning.ts), där det däremot får stå en station man arbetar vid
export const husStar = (h: Hus) => !!h.klar && !h.ut;
const KOPBARA = new Set<Fn>(['sovsal', 'familjehus', 'samling']);
// behöver säljaren huset? 0 = nej: familjen är borta eller huset är för stort för den, eller byns sovsal står tom; 1 = ja
export function saljBehov(s: State, h: Hus): number {
  if (h.ag === undefined) return fnId(h) === 'sovsal' && h.tom !== undefined ? 0 : 1;
  const folk = familjOf(s, h.ag).length;
  return !folk || folk * PLAN.forStort <= salesPlats(s, h) ? 0 : 1;
}
// läget: ett hus nära byns mitt är värt mer, och mer ju större byn är. Byns radie räknas ur områdets yta (en cirkel med lika
// många rutor); huset mitt i byn får PLAN.lagePerRuta mer per ruta i radien, i kanten av området inget
export function lage(s: State, h: { x: number; y: number; w: number; h: number }): number {
  const o = omrade(s), m = bynsMitt(s), r = Math.sqrt(o.n / Math.PI);
  if (r < 1) return 1;
  const d = Math.hypot(h.x + h.w / 2 - (m.x + 0.5), h.y + h.h / 2 - (m.y + 0.5)), nara = clamp(1 - d / r, 0, 1);
  return 1 + Math.min(PLAN.lageMax, PLAN.lagePerRuta * r) * nara;
}
// säljarens lägsta pris: värdet (byn säljer billigt), och behöver säljaren huset också vad det kostar att bygga ett nytt lika stort.
// Därför säljs ett hus där familjen bor nästan aldrig: köparen betalar aldrig mer än det kostar att bygga nytt (PLAN.kopMax)
// En säljare med skatteskuld nöjer sig med mindre, efter hur mycket mer silvret är värt för hen (steg 10.5.5)
// behov = hur mycket säljaren behöver huset att bo i (ett företags hus bor ingen i, stangning.ts)
export const husPris = (s: State, h: Hus, behov = 0) => (husVarde(s, h) * (h.ag === undefined ? PLAN.bynSalj : PLAN.salj) + behov * husKostnadAv(husInne(h))) * lage(s, h) * finhetPris(husFinhet(s, h.id)) / saljSkuld(s, h);
export const saljPris = (s: State, h: Hus) => husPris(s, h, saljBehov(s, h));
const saljSkuld = (s: State, h: Hus) => { const q = h.ag !== undefined ? byId(s, h.ag) : undefined; return q?.skatteskuld ? skuldFaktor(s, q) : 1; };
// vad köparen jämför med: ett nytt lika stort hus, på samma läge (köparen betalar också för läget och för finheten, steg 14.1.3)
const nyttLika = (s: State, h: Hus) => husKostnadAv(husInne(h)) * lage(s, h) * finhetPris(husFinhet(s, h.id));
// finns det ett hus till salu som familjen (ägaren ag) får plats i och har råd med? (familjer som inte har råd att bygga nytt, byggnader.ts)
export function kanKopa(s: State, ag: number, folk: number): boolean {
  const fam = new Set(familjOf(s, ag).map(q => q.id));
  return housesOf(s).some(h => (h.ag === undefined || !fam.has(h.ag)) && kopbart(s, h) && husSovPersoner(s, h) >= folk && kopPris(s, ag, nyttLika(s, h), h.ag) >= saljPris(s, h));
}
satKanKopa(kanKopa);
// köparens högsta pris: aldrig mer än det kostar att bygga nytt, och aldrig mer än hela familjen äger tillsammans (steg 9.2.110)
// salj = säljarens id: det säljaren äger betalar inte köpet, också när hen hör till köparens familj (ingen gemensam familjekassa)
export function kopPris(s: State, ag: number, nybygge: number, salj?: number) {
  const q = byId(s, ag);
  return q ? Math.min(nybygge * PLAN.kopMax, familjen(s, q, salj).reduce((v, m) => varuVarde(ownedAll(s, m.id), v), 0)) : 0;
}
// köparen och familjen (de levande), utom säljaren: de lägger ihop till huset (steg 9.2.110)
const familjen = (s: State, q: Person, salj?: number) => { const f = familjOf(s, q.id).filter(m => living(s).includes(m) && m.id !== salj); return f.includes(q) ? f : [q, ...f]; };
const kopaHus: AtgardDef = {
  namn: 'Köpa ett hus', steg: 2,
  foresla: (s, b) => {
    if (b.a.ag === undefined || b.a.hus !== undefined || b.fn !== 'familjehus' || s.husAffar) return [];
    const ut: Forslag[] = [], want = onskadPlats(s, b);
    for (const h of housesOf(s)) {
      if (h.ag === b.a.ag || !kopbart(s, h)) continue;
      const plats = husSovPersoner(s, h), salj = saljPris(s, h), kop = kopPris(s, b.a.ag, nyttLika(s, h), h.ag); // köparens högsta: ett nytt lika stort hus på samma läge (som i kopHus)
      if (plats < b.a.plats || kop < salj) continue;
      ut.push({ at: 'kopaHus', hus: h, x: h.x, y: h.y, w: h.w, h: h.h, rum: [husRumPlan(h, b.fn, b.a.plats)], ritning: [], oppnas: [], kostnad: (salj + kop) / 2, varde: Math.min(1, plats / Math.max(1, want)), plats });
    }
    return ut;
  },
};
export const husKostnadAv = (n: number) => { const w = Math.max(HUS.minSida, Math.ceil(Math.sqrt(n))), h = Math.max(HUS.minSida, Math.ceil(n / w)); return ((2 * (w + 2) + 2 * h - 1) * (MATERIAL.timmer.n * grundvarde(MATERIAL.timmer.item!) + MATERIAL.timmer.tim * ARBETE)) + w * h * (MATERIAL.tra.n * grundvarde(MATERIAL.tra.item!) + MATERIAL.tra.tim * ARBETE); }; // väggarna av virke och golvet av plankor (steg 10.2.70 och 10.2.90)
// husbytet (steg 7.2.12) är ett vanligt stort byte (genomfor i behov.ts): två filtar, huset som en symbol på den enas och betalningen på
// den andras, handslag, en rad i loggen och krönikan, relationen och Handel som i alla byten. Priset hamnar mellan säljarens lägsta och
// köparens högsta: vän eller släkt betalar mindre, och den skickligare får det bättre. Köparen betalar med det som hen behöver minst, i
// hela saker, efter grundvärdet. Går det inte att betala blir det inget. Bara en bybo kan köpa (kanTaHus i byte.ts), aldrig en handlare
// priset mellan säljarens lägsta och köparens högsta: relationen och skillnaden i handel, räknad mot färdighetens tak (OVNING.tak, steg 16.3.43)
export function husAffarPris(s: State, kopare: Person, saljare: Person | undefined, bud: Person | undefined, salj: number, hog: number) {
  const rel = saljare ? getRel(s, saljare, kopare).op / 100 : 0, skill = clamp(((kopare.skill.handel ?? 0) - ((saljare ?? bud)?.skill.handel ?? 0)) / OVNING.tak, -1, 1);
  return Math.ceil(salj + (hog - salj) * clamp(0.5 - rel * PLAN.prisRel - skill * PLAN.prisSkill, 0, 1));
}
// affar = priserna, funktionen och namnet när det är ett företag som säljs (stangning.ts)
export function kopHus(s: State, h: Hus, ag: number, bud?: Person, affar?: { salj: number; hog: number; fn: Fn; namn: string }) {
  const kopare = byId(s, ag), saljare = h.ag !== undefined ? byId(s, h.ag) : undefined;
  if (!kopare || h.ag === ag) return false;
  const salj = affar?.salj ?? saljPris(s, h), hog = affar?.hog ?? kopPris(s, ag, nyttLika(s, h), h.ag);
  const pris = husAffarPris(s, kopare, saljare, bud, salj, hog);
  const M = personPart(s, kopare), G0 = saljare ? personPart(s, saljare) : bynPart(s, kopare.x, kopare.y, bud);
  if (!kanTaHus(M)) return false;
  const G = { ...G0, varde: () => 1, nytta: undefined }; // betalningen räknas i grundvärdet
  // hela familjen lägger ihop (steg 9.2.110): det var och en kan avvara, i samma ordning som i ett vanligt byte (betalaAv i behov.ts)
  const varor = familjen(s, kopare, h.ag).flatMap(m => betalVaror(personPart(s, m), G, ['hus']).map(w => ({ ...w, m })))
    .sort((a, b) => b.ut / b.in - a.ut / a.in || +!!a.t - +!!b.t);
  const val: (typeof varor)[number][] = [];
  let fick = 0;
  for (const w of varor) {
    if (fick >= pris - 1e-9) break;
    const n = w.t ? 1 : Math.min(w.n, Math.ceil((pris - fick) / w.ut - 1e-6));
    if (n <= 0) continue;
    val.push({ ...w, n }); fick += n * w.ut;
  }
  if (fick < pris - 1e-9) return false;
  // det familjen lägger till går först till köparen, som sedan betalar
  for (const w of val) if (w.m !== kopare) flytta(s, { k: w.k, n: w.n, t: w.t }, personPart(s, w.m), M);
  const betal = val.map(w => ({ k: w.k, n: w.n, t: w.t }));
  genomfor(s, M, G, [{ k: 'hus', n: 1, hus: h.id, varde: pris }], betal, 'hus');
  if (saljare?.skatteskuld) { const tx = `${saljare.name} sålde sitt hus för att betala skatten.`; log(s, tx, 'world', [saljare.id, kopare.id]); kronikaBer(s, 'k_husSkuld', saljare.id, { namn: saljare.name, kopare: kopare.name }); count(s, 'husSkuld'); } // steg 10.5.5
  h.ag = ag; h.fn = affar?.fn ?? 'familjehus'; h.tom = undefined; h.rumFn = rumFnKvar(h); h.namn = affar?.namn ?? husNamn(kopare.name); husNytt(s, h, 'ag', `Nyss köpt av ${kopare.name}.`); husetsLager(s, h); touch(s); count(s, 'husKopt');
  return true;
}
// ett hus byter ägare när köparen och säljaren möts (som i alla stora byten): varje timme tills de gör det, högst PLAN.husVanta dygn.
// När det är byn som säljer görs bytet med en vuxen som står nära köparen, helst ledaren
function husAffar(s: State) {
  const a = s.husAffar;
  if (!a) return;
  const h = husById(s, a.hus), k = byId(s, a.ag);
  if (!h || !k || !living(s).includes(k) || h.ag === a.ag || !kopbart(s, h) || s.now - a.t > PLAN.husVanta * DAY) { delete s.husAffar; return; }
  if (k.task?.act === 'sova') return;
  const naraK = (q: Person) => q !== k && q.task?.act !== 'sova' && Math.hypot(q.x - k.x, q.y - k.y) <= PLAN.husMote;
  const saljare = h.ag !== undefined ? byId(s, h.ag) : undefined;
  if (h.ag !== undefined && (!saljare || !naraK(saljare))) return;
  const led = ledareOf(s), bud = h.ag !== undefined ? undefined : led && naraK(led) ? led : living(s).find(q => naraK(q) && ageOf(q, s.now) >= ALDER.vuxen);
  if (h.ag === undefined && !bud) return;
  delete s.husAffar;
  if (kopPris(s, a.ag, nyttLika(s, h), h.ag) < saljPris(s, h)) return; // sedan planen har köparen blivit fattigare eller huset dyrare: ingen säljer under sitt lägsta pris (steg 16.3.561)
  kopHus(s, h, a.ag, bud);
}
// ---------- dragningen mot mitten: det skadade huset (steg 9.4.6, Byggplanen: Dragningen mot mitten) ----------
// Ett hus där väggar rasat i en brand eller en storm byggs upp där det står (det som rasat byggs igen, buildJob i bygg.ts) eller
// på en ny plats, efter vilket som är mest värt per kostnad, som andra förslag i byggplanen: värdet är läget gånger det huset ger
// (samma funktion och storlek, så samma), och kostnaden materialet och arbetet. Det som står kvar gör det billigare att stanna, och
// rivs huset kommer HUS.rivTillbaka av träet tillbaka. Ju mer som rasat, desto mer väger läget (PLAN.rasLage)
interface SkadatVal { hus: Hus; rasat: number; stanna: number; flytta: number; ny?: Forslag }
export function skadatVal(s: State, h: Hus, okAt: (i: number) => boolean): SkadatVal | undefined {
  if (h.klar || h.varKlar === undefined || h.ut || h.flyttas !== undefined || h.flyttFran !== undefined) return undefined;
  const bits = bitsOf(s).filter(b => b.hus === h.id), ras = bits.filter(b => b.b < 1 && b.k === 'vagg');
  if (!ras.length) return undefined;
  const r = ras.length / Math.max(1, bits.filter(b => b.k === 'vagg').length), vikt = 1 + PLAN.rasLage * r, varde = (L: number) => 1 + (L - 1) * vikt;
  const stannaK = ritningKostnad(ras.map(b => ({ x: b.x, y: b.y, m: b.m })));
  const ut: SkadatVal = { hus: h, rasat: r, stanna: varde(lage(s, h)) / Math.max(PROJEKT_TAL.minKostnad, stannaK) / (1 + Math.max(0, pabud(s, 'riv'))), flytta: 0 }; // Riv det förfallna: lusten att riva det rasade växer (steg 15.4.7)
  const form = (h.rek ?? [{ x: h.x, y: h.y, w: h.w, h: h.h }]).map(r => ({ x: r.x - h.x, y: r.y - h.y, w: r.w, h: r.h })); // husets rektanglar (steg 16.3.7)
  const at = siteFor(s, form, okAt), e = eldPlats(s);
  if (!at) return ut;
  const paElden = rektAvstand(e.x, e.y, at.x - 1, at.y - 1, h.w + 2, h.h + 2) === 0; // där elden står kostar det att flytta elden (steg 10.2.8)
  const reks = formVid(form, at.x, at.y), dorr = dorrPlats(s, at.x, at.y, h.w, h.h, e, form.length > 1 ? reks : undefined);
  if (!dorr) return ut;
  const ritning = formRitning(reks, dorr, vaggFor(s, h), bits.find(b => b.k === 'golv')?.m ?? golvNu(s));
  const tillbaka = Object.entries(tramat(bits)).reduce((n, [k, v]) => n + Math.floor(v * HUS.rivTillbaka + 1e-9) * grundvarde(k), 0); // virket och veden (steg 10.2.70)
  const flyttaK = Math.max(0, ritningKostnad(ritning) - tillbaka) + (paElden ? eldFlyttKostnad() : 0), ny: Forslag = { at: 'nyttHus', x: at.x, y: at.y, w: h.w, h: h.h, ritning, oppnas: [], kostnad: flyttaK, varde: 1, plats: 0, ...(form.length > 1 ? { rek: reks } : {}) };
  return { ...ut, ny, flytta: varde(lage(s, ny)) / Math.max(PROJEKT_TAL.minKostnad, flyttaK) };
}
function planSkadat(s: State, okAt: (i: number) => boolean, byggare: Person[]) {
  for (const h of housesOf(s)) {
    const v = skadatVal(s, h, okAt);
    if (!v?.ny || v.flytta <= v.stanna) continue;
    const by = byggare.find(p => h.ag !== undefined && familjOf(s, h.ag).includes(p)) ?? byggare[0];
    const u: ByggBehov = { fn: fnId(h), a: { v: 1, plats: 0, ag: h.ag }, sc: 0 };
    const fore = new Set(housesOf(s));
    bygg(s, v.ny, u, by);
    const nytt = housesOf(s).find(q => !fore.has(q));
    if (!nytt) continue;
    nytt.flyttFran = h.id; h.flyttas = nytt.id;
    count(s, 'skadatFlyttas');
    log(s, `${by.name} vill bygga upp ${husFor(by, h)} närmare byns mitt i stället för där det rasade.`, 'world', [by.id]);
    return; // ett i taget
  }
}
// vill någon köpa huset h? En familj (ett par, räknat från den med lägst id, som i familjUtanHus i byggnader.ts) utan eget hus,
// som får plats i det och vars högsta pris når säljarens lägsta (steg 10.11.15)
export function villKopa(s: State, h: Hus): boolean {
  if (!kopbart(s, h)) return false;
  const hs = housesOf(s), plats = husSovPersoner(s, h), salj = saljPris(s, h);
  for (const o of living(s)) {
    const pa = byId(s, o.partner);
    if (!pa || !living(s).includes(pa) || pa.id < o.id || o.id === h.ag || pa.id === h.ag) continue;
    const folk = familjOf(s, o.id);
    if (folk.length < HUS.familjMin || folk.length > plats || hs.some(q => arHem(q) && (q.ag === o.id || q.ag === pa.id))) continue;
    if (kopPris(s, o.id, nyttLika(s, h), h.ag) >= salj) return true;
  }
  return false;
}
// ett tomt eget hus står till salu på husmarknaden (steg 10.11.15): så länge någon vill köpa det står det kvar. Har ingen velat köpa
// det på PLAN.rivDygn dygn river familjen det (steg 7.2.15): hälften av materialet går till ägaren
export function rivOmTomt(s: State) {
  for (const h of housesOf(s)) {
    if (h.ag === undefined || !arHem(h) || !h.klar || h.ut) continue;
    const folk = familjOf(s, h.ag);
    if (folk.length && folk.some(q => sovHus(s, q) === h.id)) { h.tom = undefined; continue; }
    if (h.tom === undefined || villKopa(s, h)) { h.tom = s.now; continue; } // till salu: tiden räknas från då ingen längre ville köpa
    if (s.now - h.tom < PLAN.rivDygn * rivTid(s) * DAY) continue; // Riv det förfallna (steg 15.4.7)
    const mat = tramat(bitsOf(s).filter(b => b.hus === h.id)), namn = stor(husIMening(h.namn));
    s.byggen = bitsOf(s).filter(b => b.hus !== h.id); s.hus = housesOf(s).filter(q => q !== h);
    const ved = tillbaka(s, h, mat); // till ägaren: virket och veden (steg 10.2.70)
    touch(s); changed(s); count(s, 'rivet');
    log(s, `${namn} stod ${bojd('tom', namn)} och revs. ${stor(heltOrd(ved))} trä gick till ägaren.`, 'world'); kronikaBer(s, 'k_rivet', h.id, { hus: husIMening(namn), eget: true });
    return;
  }
}
// ---------- infartsvägen och bron (steg 7.3.8 och 7.3.12) ----------
// Byn drar med tiden en väg rakt ut till kartans närmaste kant, åt det håll handlarna kommer ifrån. Når den kanten kan handlaren med
// kärra komma också på vintern. Är det vatten i vägen, högst PLAN.broMax rutor brett, byggs en brygga i vägens bredd: en bro.
function infartLinje(s: State) {
  const c = bynsMitt(s), val = [{ d: c.x, dx: -1, dy: 0 }, { d: W - 1 - c.x, dx: 1, dy: 0 }, { d: c.y, dx: 0, dy: -1 }, { d: H - 1 - c.y, dx: 0, dy: 1 }].sort((a, q) => a.d - q.d)[0];
  const ut: { x: number; y: number }[] = [];
  for (let n = 0; n <= val.d; n++) ut.push({ x: c.x + val.dx * n, y: c.y + val.dy * n });
  return { ut, dx: val.dx, dy: val.dy };
}
const infartA: AtgardDef = {
  namn: 'Infartsväg', steg: 0,
  foresla: (s, b) => {
    if (b.fn !== 'forbattra' || s.infart?.klar || s.infart?.stopp) return [];
    const v = bastaVag(s); // infartsvägen väljer material som vägarna i byn (steg 10.10.6), bara när en förbättring prövas
    if (!v) return [];
    if (bitsOf(s).filter(q => MATERIAL[q.m]?.vag && !MATERIAL[q.m].brygga).length < PLAN.infartFran) return [];
    const { ut, dx, dy } = infartLinje(s), m = getMap(s.seed).tiles, ritning: Andring[] = [];
    let vatten = 0;
    for (const q of ut) {
      const t = m[q.y * W + q.x];
      vatten = t === T.Vatten ? vatten + 1 : 0;
      if (t === T.Sten || vatten > PLAN.broMax) { s.infart = { ...s.infart, stopp: 1 }; return []; }
      if (ritning.length >= PLAN.vagBatch) break;
      const bit = bitAt(s, q.x, q.y);
      if (bit) continue; // ett hus står i vägen eller vägen finns redan: den fortsätter på andra sidan
      const mat = t === T.Vatten ? 'brygga' : v.m, px = q.x + dy, py = q.y + dx;
      ritning.push({ x: q.x, y: q.y, m: mat });
      if (inMap(px, py) && !gridOf(s).at.has(py * W + px) && (m[py * W + px] === T.Vatten) === (t === T.Vatten) && m[py * W + px] !== T.Sten) ritning.push({ x: px, y: py, m: mat });
    }
    if (!ritning.length) { s.infart = { ...s.infart, klar: 1 }; log(s, 'Infartsvägen når ända ut. Nu kan handlaren med kärra komma också på vintern.', 'world'); return []; }
    return [{ at: 'infartA', x: 0, y: 0, w: 0, h: 0, ritning, oppnas: [], kostnad: vagKostnad(s, v, ritning.filter(a => a.m === v.m)) + vagSaknas(s, v, ritning) + ritningKostnad(ritning.filter(a => a.m !== v.m)), varde: PLAN.forbInfart, plats: 0 }];
  },
};
// ---------- torget (steg 7.3.13) ----------
// Byns centrum flyttar från lägerelden till ett torg: inget byggs eller ställs där, och dit leder gångstråken. Det växer med byn, och vägen läggs över det
function torgNu(s: State) {
  const n = living(s).length;
  if (!s.torg) {
    if (n < PLAN.torgFolk) return;
    const o = omrade(s), S = PLAN.torgSida;
    let bast: { x: number; y: number } | undefined, bd = Infinity;
    for (let y = Math.max(1, o.mitt.y - PLAN.torgSok); y + S < H && y <= o.mitt.y + PLAN.torgSok; y++) for (let x = Math.max(1, o.mitt.x - PLAN.torgSok); x + S < W && x <= o.mitt.x + PLAN.torgSok; x++) {
      const d = Math.hypot(x + S / 2 - o.mitt.x, y + S / 2 - o.mitt.y);
      if (d < bd && torgFritt(s, x, y, S, S)) { bd = d; bast = { x, y }; }
    }
    if (bast) { s.torg = { ...bast, w: S, h: S }; touch(s); count(s, 'torg'); log(s, 'Byn märker ut ett torg mitt i byn. Dit leder stigarna från och med nu.', 'world'); kronikaBer(s, 'k_torg', S, {}); }
    return;
  }
  // torget växer med byn, en rad åt gången
  if (n < PLAN.torgFolk + (s.torg.w - PLAN.torgSida) * PLAN.torgPerRad) return;
  const t = s.torg;
  if (torgFritt(s, t.x, t.y, t.w + 1, t.h + 1)) { t.w++; t.h++; touch(s); count(s, 'torgVaxt'); }
}
function torgFritt(s: State, x: number, y: number, w: number, h: number) {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
    const i = yy * W + xx, b = gridOf(s).at.get(i), t = getMap(s.seed).tiles[i];
    if (t === T.Vatten || t === T.Sten || b && !MATERIAL[b.m].vag || stationRutor(s).at.has(i) || zonesOf(s).some(z => xx >= z.x && xx < z.x + z.w && yy >= z.y && yy < z.y + z.h) || (s.stackar ?? []).some(a => a.x === xx && a.y === yy)) return false;
  }
  const e = eldPlats(s);
  return rektAvstand(e.x, e.y, x, y, w, h) > 1;
}
// ---------- torkhuset och vedboden (steg 7.3.5, 7.3.6 och 9.2.137) ----------
// Ett vanligt hus med timmerväggar, en dörr och jordgolv runt det som redan står ute: torkställningarna eller lagerplatsen med
// veden. Väggarna står en ruta utanför det som ska under tak, och dörren vetter mot elden (dorrPlats). Lagerplatsen inne i huset
// blir husets (bygg nedan), så att veden ligger kvar
const omkringA: AtgardDef = {
  namn: 'Hus runt', steg: 1, hus: true,
  foresla: (s, b) => {
    const r: Byggnad | undefined = (BYGGNADER as Record<string, Byggnad>)[b.fn];
    if (!r?.omkring) return [];
    const under = r.omkring(s); // det raden byggs runt (torkställningarna, vedens lagerplatser, dockan)
    if (!under.length) return [];
    // vedboden tar lagerplatsen den byggs runt: tar den byns sista vanliga lagerplats kostar den mer, för allt annat måste få en
    // ny (steg 9.9.3 och 10.2.42)
    const sista = b.fn === 'vedbod' && zonesOf(s).filter(z => z.hus === undefined).length <= under.length;
    // så många som får plats inom PLAN.omkringMax, räknat från det första
    const x0 = under[0].x, y0 = under[0].y, med = under.filter(q => q.x + q.w - x0 <= PLAN.omkringMax && q.y + q.h - y0 <= PLAN.omkringMax && q.x >= x0 - PLAN.omkringMax && q.y >= y0 - PLAN.omkringMax);
    const x = Math.min(...med.map(q => q.x)) - 1, y = Math.min(...med.map(q => q.y)) - 1, w = Math.max(...med.map(q => q.x + q.w)) + 1 - x, h = Math.max(...med.map(q => q.y + q.h)) + 1 - y;
    const kant = (xx: number, yy: number) => xx === x || yy === y || xx === x + w - 1 || yy === y + h - 1;
    if (!husetFarPlats(s, x, y, w, h)) return [];
    const dorr = dorrPlats(s, x, y, w, h, eldPlats(s));
    if (!dorr) return [];
    const ritning: Andring[] = [];
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) ritning.push({ x: xx, y: yy, m: xx === dorr.x && yy === dorr.y ? 'oppning' : kant(xx, yy) ? 'timmer' : 'jord' });
    return [{ at: 'omkringA', x, y, w, h, ritning, oppnas: [], kostnad: ritningKostnad(ritning) * (sista ? 1 + PLAN.sistaLager : 1), varde: Math.min(1, med.length / Math.max(1, under.length)), plats: 0 }];
  },
};
// ---------- vägarna och bryggorna (steg 7.3.7 och 7.3.9) ----------
// Byn lägger en väg av virke på gångstråken, 2 rutor bred mellan hus som står tätt och annars 3, på nivån Förbättra: de mest
// trampade rutorna först. Bryggan byggs från en strandruta nära byn rakt ut i vattnet, 2 rutor lång, och byggs ut till 4
const paTorg = (s: State, i: number) => { const t = s.torg, x = i % W, y = (i / W) | 0; return !!t && x >= t.x && y >= t.y && x < t.x + t.w && y < t.y + t.h; };
let tanktTek: string | undefined; // tekniken Byggplanen tänker sig att byn kan medan husTeknikVarde frågar
const kanTek = (s: State, t: string) => t === tanktTek || living(s).some(p => knows(p, t));
// vägmaterialen (steg 7.3.7 och 10.10.6): om byn kan lägga den nu och frakten per ruta. Alla vägar sparar lika mycket gångtid
// (vägnyttans minne, steg 16.3.25); att stenen håller längre syns i vagKostnad.
// Stenen behöver inte ligga i förrådet: den bryts för planen (byggsten.ts). Ordningen är från sämst till bäst: en sliten väg kan få
// ett bättre material i stället för att lagas. myr = får läggas på myren (steg 12.1.7): stockarna flyter på den blöta marken, stenen sjunker
const VAGAR: { m: string; kan: (s: State) => boolean; frakt: (s: State) => number; myr?: true }[] = [
  { m: 'stockvag', kan: s => kanTek(s, 'stockvag'), frakt: () => 0, myr: true },
  { m: 'stenvag', kan: s => kanTek(s, 'byggsten') && stenFrakt(s) < Infinity, frakt: s => MATERIAL.stenvag.n * stenFraktKostnad(s) },
];
const vagRang = (m: string) => VAGAR.findIndex(v => v.m === m);
// en ruta på myren som folk trampat upp till en stig (steg 12.1.7)
const myrStig = (s: State, g: ReturnType<typeof groundOf>, i: number) => paMyr(s, i) && g.cover[i] < BAR;
// kostnaden för ritningen med frakten, per tid vägen håller (räknat i stockvägens livslängd): en väg som slits långsammare
// behöver läggas om mer sällan
const vagKostnad = (s: State, v: typeof VAGAR[number], ritning: Andring[]) => (ritningKostnad(ritning) + v.frakt(s) * ritning.length) * MATERIAL[v.m].slit / MATERIAL.stockvag.slit;
// det material en väg utan frakt behöver och som inte ligger i förrådet (virket till stockvägen), gånger grundvärdet och PLAN.vagSaknas (steg 16.3.25)
const vagSaknas = (s: State, v: typeof VAGAR[number], ritning: Andring[]) => { const M = MATERIAL[v.m]; if (!M.item || v.frakt(s) > 0) return 0; const n = ritning.filter(a => a.m === v.m).length * M.n; return Math.max(0, n - amountOf(s, M.item)) * grundvarde(M.item) * PLAN.vagSaknas; };
// tiden en väg sparar på ritningens rutor under stockvägens livslängd (steg 16.3.25): vägnyttans minne (sekunder per dygn,
// vagnytta.ts) i timmar, gånger ARBETE, gånger livslängden i dygn, som kostnaden räknas på
const vagSparat = (ritning: Andring[], nytta: Map<number, number>) => ritning.reduce((n, a) => n + (nytta.get(a.y * W + a.x) ?? 0), 0) / 3600 * ARBETE / (MATERIAL.stockvag.slit * 24);
// kan vägmaterialet m läggas på rutan i: ingen bit där, eller en väg av ett sämre material som är sliten nog att lagas (virket i den är förlorat)
function vagLedig(s: State, i: number, m: string) {
  if (faltAt(s, i % W, Math.floor(i / W)) || angAt(s, i % W, Math.floor(i / W))) return false; // ingen väg över ett fält eller en slåtteräng
  const b = gridOf(s).at.get(i);
  return !b || !!MATERIAL[b.m]?.vag && !MATERIAL[b.m].brygga && b.b >= 1 && b.c < BYGG.laga && vagRang(b.m) >= 0 && vagRang(b.m) < vagRang(m);
}
// det bästa vägmaterialet för en ruta: lägst kostnad per ruta (de sparar lika mycket tid)
const bastaVag = (s: State) => VAGAR.filter(v => v.kan(s)).map(v => ({ v, k: vagKostnad(s, v, [{ x: 0, y: 0, m: v.m }]) })).sort((a, c) => a.k - c.k)[0]?.v;
const stockvagA: AtgardDef = {
  namn: 'Väg', steg: 0, sten: true, tek: true,
  // ett förslag för varje vägmaterial byn kan lägga: på stråken och torget, där vägen sparar mest gångtid först (vägnyttans
  // minne, steg 16.3.25), och när de är belagda på den fria marken i byns område utom fälten; bara rutor där vägen gör nytta. På myren (steg 12.1.7) läggs stockvägen där folk trampat upp en stig, en ruta bred,
  // så att en by som ofta går till myren får en väg dit; inget annat byggs där
  foresla: (s, b) => {
    if (b.fn !== 'forbattra') return [];
    const g = groundOf(s), st = straken(s), m = getMap(s.seed).tiles, ut: Forslag[] = [], nytta = nyttaRutor(s);
    for (const v of VAGAR) {
      if (!v.kan(s)) continue;
      const fri = (x: number, y: number) => inMap(x, y) && vagLedig(s, y * W + x, v.m) && (v.myr || !paMyr(s, y * W + x)) && st.ruta[y * W + x] >= 0 && m[y * W + x] !== T.Vatten && m[y * W + x] !== T.Sten && !stationRutor(s).at.has(y * W + x);
      let lista: number[] = [], yta = false;
      for (let i = 0; i < W * H; i++) if (nytta.has(i) && (st.ruta[i] > 0 || paTorg(s, i) || v.myr && myrStig(s, g, i)) && vagLedig(s, i, v.m) && (v.myr || !paMyr(s, i))) lista.push(i);
      if (!lista.length && !(st.ruta.some((r, i) => r > 0 && !gridOf(s).at.has(i)))) { // stråken och torget är belagda: den fria marken i byns område
        const o = omrade(s);
        for (let i = 0; i < W * H; i++) if (nytta.has(i) && o.inne[i] && vagLedig(s, i, v.m) && m[i] !== T.Vatten && m[i] !== T.Sten && !stationRutor(s).at.has(i) && !faltAt(s, i % W, Math.floor(i / W)) && !angAt(s, i % W, Math.floor(i / W)) && !zonesOf(s).some(z => inZone(z, i % W, Math.floor(i / W))) && !(s.stackar ?? []).some(a => a.x === i % W && a.y === Math.floor(i / W))) lista.push(i);
        yta = true;
      }
      if (!lista.length) continue;
      lista.sort((a, c) => nytta.get(c)! - nytta.get(a)! || a - c);
      const ritning: Andring[] = [], med = new Set<number>();
      for (const i of lista) {
        if (ritning.length >= PLAN.vagBatch) break;
        const x = i % W, y = Math.floor(i / W), vag = st.ruta[i - 1] > 0 || st.ruta[i + 1] > 0, [dx, dy] = vag ? [0, 1] : [1, 0];
        // tre rutor bred om det inte står något två rutor bort, annars två (på den fria marken en ruta i taget)
        const lagg = yta || st.ruta[i] <= 0 && paMyr(s, i) ? [[x, y]] : [[x, y], [x + dx, y + dy], ...(fri(x - dx, y - dy) && !gridOf(s).at.has((y + 2 * dy) * W + x + 2 * dx) ? [[x - dx, y - dy]] : [])];
        for (const [qx, qy] of lagg) if ((yta || fri(qx, qy)) && !med.has(qy * W + qx)) { med.add(qy * W + qx); ritning.push({ x: qx, y: qy, m: v.m }); }
      }
      // värdet (steg 16.3.25): den sparade tiden mot kostnaden, med det virke som saknas i förrådet; bara när vägen sparar mer än den kostar
      const kostnad = vagKostnad(s, v, ritning) + vagSaknas(s, v, ritning), sparat = vagSparat(ritning, nytta);
      if (ritning.length && sparat > kostnad) ut.push({ at: 'stockvagA', x: 0, y: 0, w: 0, h: 0, ritning, oppnas: [], kostnad, varde: PLAN.forbVag * Math.min(1, (sparat - kostnad) / kostnad), plats: 0 });
    }
    return ut.sort((a, c) => c.varde / c.kostnad - a.varde / a.kostnad);
  },
};
const antalBryggor = (s: State) => bitsOf(s).filter(q => arBrygga(q)).length;
const bryggaA: AtgardDef = {
  namn: 'Brygga', steg: 0, tek: true,
  foresla: (s, b) => {
    if (b.fn !== 'forbattra' || !kanTek(s, 'brygga') || amountOf(s, 'virke') < PLAN.vagVirke) return [];
    if (antalBryggor(s) >= PLAN.bryggaRutor * Math.ceil(living(s).length / PLAN.bryggaFolk)) return [];
    const m = getMap(s.seed).tiles, o = omrade(s), sh = strandNu(s);
    // byggs ut: en brygga som är kortare än högst
    for (const q of bitsOf(s)) if (arBrygga(q) && q.b >= 1) for (const [dx, dy] of GRANNAR4) {
      const x = q.x + dx, y = q.y + dy, bak = bitAt(s, q.x - dx, q.y - dy);
      if (!inMap(x, y) || m[y * W + x] !== T.Vatten || gridOf(s).at.has(y * W + x) || !arBrygga(bak)) continue;
      let n = 1, kx = q.x - dx, ky = q.y - dy;
      while (arBrygga(bitAt(s, kx, ky))) { n++; kx -= dx; ky -= dy; }
      if (n < PLAN.bryggaMax) { const ritning = [{ x, y, m: 'brygga' }]; return [{ at: 'bryggaA', x: 0, y: 0, w: 0, h: 0, ritning, oppnas: [], kostnad: ritningKostnad(ritning), varde: PLAN.forbBrygga, plats: 0 }]; }
    }
    let bast: Andring[] | undefined, bd = Infinity;
    for (let i = 0; i < W * H; i++) {
      if (!sh[i] || m[i] === T.Vatten || gridOf(s).at.has(i)) continue;
      const x = i % W, y = Math.floor(i / W), d = Math.hypot(x - o.mitt.x, y - o.mitt.y);
      if (d >= bd) continue;
      for (const [dx, dy] of GRANNAR4) {
        if (!inMap(x + 2 * dx, y + 2 * dy) || m[(y + dy) * W + x + dx] !== T.Vatten || m[(y + 2 * dy) * W + x + 2 * dx] !== T.Vatten || gridOf(s).at.has((y + dy) * W + x + dx) || gridOf(s).at.has((y + 2 * dy) * W + x + 2 * dx)) continue;
        bd = d; bast = [{ x: x + dx, y: y + dy, m: 'brygga' }, { x: x + 2 * dx, y: y + 2 * dy, m: 'brygga' }];
        break;
      }
    }
    return bast ? [{ at: 'bryggaA', x: 0, y: 0, w: 0, h: 0, ritning: bast, oppnas: [], kostnad: ritningKostnad(bast), varde: PLAN.forbBrygga, plats: 0 }] : [];
  },
};
// ---------- att byta funktion och att riva (steg 16.3.82) ----------
// Ett tomt hus byter funktion eller rivs (Byggplanen i designdokumentet) som åtgärder i registret, vägda med värde och kostnad som
// de andra.
// stationerna i huset som inte får stå kvar med funktionen fn (rumPassar i stationer.ts: en bädd bara där man sover, inget annat än
// förvaringen i ett lager); utan fn (huset rivs) ingen av dem. De bärs eller plockas isär (steg 16.1.160)
function stationerUt(s: State, h: Hus, fn?: Fn): Station[] {
  const ny: Byggnad | undefined = fn && BYGGNADER[fn];
  return stationerOf(s).filter(t => {
    const d = stationDef(t.k), r = t.inne && isKlar(t) ? stationRum(s, t) : undefined;
    if (!d || d.forvar || !r || r.hus !== h.id) return false;
    const kvar = h.rumFn?.[rumNyckel(r)] && !(BYGGNADER as Record<string, Byggnad>)[h.rumFn[rumNyckel(r)]]?.sover; // rummet har en egen funktion som blir kvar (rumFnKvar)
    return !(ny && (kvar || (d.sover ? !!ny.sover : !ny.lager)));
  });
}
const flyttKostnad = (s: State, h: Hus, fn?: Fn) => stationerUt(s, h, fn).reduce((k, t) => k + receptKostnad(stationDef(t.k)!) * PLAN.bytFlytt, 0);
// golvrutorna behovet huset fyller skulle sakna utan huset (steg 16.3.469): husets rad i BYGGNADER (akut) tillfrågas om byn som den
// blir när huset har funktionen fn, eller är rivet (utan fn). Platsen som då saknas räknas gånger hur akut det är. Frågan gäller
// husets ägare (hus i akut), så att en annans större behov inte skymmer, och ett behov som gäller en annan ägare eller ett annat hus
// fyller inte huset. Stationerna som inte får stå kvar bärs ut eller plockas isär (steg 16.1.160), och behovet kan komma av att de
// finns (byn vill ha en sal till dem) eller av att de saknas (byn vill ha plats inne för en ny). Raden tillfrågas därför om båda
// lägena, och det största gäller. Frågan ställs om en kopia av byn med samma mark och egna cacher, så att byn själv inte ändras
export function behovUtanHus(s: State, h: Hus, fn?: Fn): number {
  const akut = fnOf(h).akut;
  if (!akut) return 0;
  const ut = new Set(stationerUt(s, h, fn)), kvar = stationerOf(s).filter(t => !ut.has(t)), alla = stationerOf(s).map(t => ut.has(t) ? { ...t, inne: undefined } : t);
  const hus: Partial<State> = fn
    ? { hus: housesOf(s).map(q => q === h ? { ...h, fn, rumFn: rumFnKvar(h) } : q) }
    : { hus: housesOf(s).filter(q => q !== h), byggen: bitsOf(s).filter(q => q.hus !== h.id), lagren: zonesOf(s).filter(z => z.hus !== h.id) };
  gridOf(s);
  return Math.max(...(ut.size ? [kvar, alla] : [kvar]).map(stationer => {
    const utan: State = { ...s, ...hus, stationer };
    if (fn) delaRutnat(s, utan); // samma väggar när huset står kvar
    delaMark(s, utan); delaUttag(s, utan);
    const a = akut(utan, h);
    if (a.v <= 0 || a.hus !== undefined || (a.ag === undefined ? h.ag !== undefined : !familjOf(s, h.ag).some(q => q.id === a.ag))) return 0;
    return rutorFor({ fn: fnId(h), a, sc: 0 }, a.plats) * a.v;
  }));
}
// det som går förlorat när huset byter funktion till fn, eller rivs (utan fn): det största av golvrutorna huset används till nu
// (husAnvand i byggnader.ts) och golvrutorna behovet det fyller då skulle sakna, högst husets golv (steg 16.3.469). Så kostar det
// lika mycket att ta ett hus byn behöver också när det nyss fått sin funktion och står tomt. Räknat som ett nytt hus med så många
// golvrutor gånger PLAN.forlust
function forlorat(s: State, h: Hus, fn?: Fn) {
  const inne = husInne(h), anvand = husAnvand(s, h), n = anvand >= inne ? inne : Math.min(inne, Math.max(anvand, behovUtanHus(s, h, fn)));
  return n > 0 ? husKostnadAv(n) * PLAN.forlust : 0;
}
// husen byggplanen får ändra: byns eller familjens (ag), färdiga och inte under ombyggnad, inte trons
const andringsbart = (h: Hus, ag?: number) => !!h.klar && !h.ut && h.tro === undefined && h.flyttas === undefined && h.flyttFran === undefined && h.ag === ag;
// ett hus som står får behovets funktion: värdet är platsen det ger behovet (som ett nytt hus), kostnaden att bära ut det som inte
// får stå kvar och det som går förlorat. Ett hus där man sover ger ingen ny plats åt ett behov där man sover
const bytaFn: AtgardDef = {
  namn: 'Byta funktion', steg: 0,
  foresla: (s, b) => {
    if (b.fn === 'forbattra' || b.a.hus !== undefined || b.a.kop || b.a.tro !== undefined) return [];
    const ny: Byggnad = BYGGNADER[b.fn];
    if (ny.omkring) return []; // det byggs runt det som står ute
    const want = onskadPlats(s, b), ut: Forslag[] = [];
    for (const h of housesOf(s)) {
      if (!andringsbart(h, b.a.ag) || fnId(h) === b.fn || ny.sover && fnOf(h).sover) continue;
      const plats = platsAv(b, husInne(h));
      if (plats <= 0) continue;
      ut.push({ at: 'bytaFn', hus: h, x: h.x, y: h.y, w: h.w, h: h.h, rum: [husRumPlan(h, b.fn, sover(b) ? plats : 0)], ritning: [], oppnas: [], kostnad: flyttKostnad(s, h, b.fn) + forlorat(s, h, b.fn), varde: Math.min(1, plats / Math.max(1, want)), plats });
    }
    return ut;
  },
  gor: (s, f, u) => { bytFn(s, f.hus!, u.fn as Fn); count(s, 'planerat_byte'); },
};
// byns hus rivs när materialet som kommer tillbaka (HUS.rivTillbaka av träet) är värt mer än arbetet att riva och det som går förlorat,
// som en förbättring. Det som byggts eller byggts om rivs inte inom PLAN.nyDygn dygn, och ett hus som används rivs inte förrän det stått
// oanvänt i PLAN.behovTim timmar (Robusthet: Inget fram och tillbaka)
const riva: AtgardDef = {
  namn: 'Riva', steg: 0,
  foresla: (s, b) => {
    if (b.fn !== 'forbattra') return [];
    const ut: Forslag[] = [];
    for (const h of housesOf(s)) {
      if (!andringsbart(h) || s.now - Math.max(h.klar!, h.om ?? -Infinity) < PLAN.nyDygn * DAY || h.tom === undefined || s.now - h.tom < PLAN.behovTim * HOUR) continue;
      const bits = bitsOf(s).filter(q => q.hus === h.id);
      const tillbakaV = Object.entries(tramat(bits)).reduce((n, [k, v]) => n + Math.floor(v * HUS.rivTillbaka + 1e-9) * grundvarde(k), 0);
      const kostnad = bits.reduce((n, q) => n + MATERIAL[q.m].tim, 0) * ARBETE * PLAN.rivArbete + flyttKostnad(s, h) + forlorat(s, h);
      if (tillbakaV <= kostnad) continue;
      ut.push({ at: 'riva', hus: h, x: h.x, y: h.y, w: h.w, h: h.h, ritning: [], oppnas: [], kostnad, varde: PLAN.forbRiv * Math.min(1, (tillbakaV - kostnad) / Math.max(PROJEKT_TAL.minKostnad, kostnad)), plats: 0 });
    }
    return ut;
  },
  gor: (s, f) => rivTomt(s, f.hus!),
};
export const BYGGATGARDER = { hyllaA, lagerStorreA, lagerNyA, stockvagA, infartA, bryggaA, omkringA, nyttHus, byggaUt, battreGolv, stenVaggA, klinaA, nyttRum, forradRumA, rikUt, kopaHus, bytaFn, riva } satisfies Record<string, AtgardDef>;
type Atgard = keyof typeof BYGGATGARDER;
const ATGARDER = BYGGATGARDER as Record<string, AtgardDef>;

// ---------- kontrollen av ritningen (steg 7.2.4) ----------
// Varje ritning prövas av samma kontroll innan den godtas: husets regler (balanstal i HUS och BYGG), en ytterdörr, inget i vattnet,
// på elden eller där vattnet steg sist, inga väggar över en annan byggnad. Då kan en ny åtgärd i registret inte göra ett trasigt hus.
// Varje rum ritningen gör, och ett hus som står och får en ny funktion eller ägare (Byta funktion, Köpa ett hus), har den storlek
// dess funktioner kräver (steg 16.3.81, rumRymmer i rum.ts). Ett hus byggt runt något (omkringA) följer inte husreglerna (steg 16.3.30)
function ritningOk(s: State, f: Forslag, okAt: (i: number) => boolean): boolean {
  if (f.rum?.some(r => !rumRymmer(r))) return false;
  if (f.at === 'hyllaA' || f.at === 'lagerStorreA' || f.at === 'lagerNyA' || ATGARDER[f.at].gor) return true; // inga rutor ändras
  if (f.at === 'stockvagA' || f.at === 'bryggaA' || f.at === 'infartA') return f.ritning.length > 0;
  if (f.at === 'omkringA') return f.ritning.some(q => q.m === 'oppning') && f.ritning.every(q => MATERIAL[q.m]); // väggarna står runt det som redan står
  // husreglerna för varje rektangel av huset, och golvrutorna sammanlagt (steg 16.3.6), för det som ändrar husets form: ett nytt
  // hus (rektangeln förslaget ritar) och en utbyggnad eller flygel (husets nya rektanglar, f.rek). En ändring av bitar i ett färdigt
  // hus (golvet, väggarna, kliningen) ändrar inte formen, och då räcker att materialen finns (steg 16.3.30): ett hus byggt runt
  // något (omkringA) behöver inte följa husreglerna för att få ett bättre golv
  const reks = f.rek ?? (!f.hus && f.w ? [{ x: f.x, y: f.y, w: f.w, h: f.h }] : []);
  const fel = (r: Rek) => { const iw = r.w - 2, ih = r.h - 2; return Math.min(iw, ih) < HUS.minSida || Math.min(iw, ih) > HUS.maxSida || Math.max(iw, ih) > HUS.langSida * Math.min(iw, ih); };
  if (reks.some(fel) || reks.reduce((n, r) => n + (r.w - 2) * (r.h - 2), 0) > BYGG.maxInne) return false;
  if ((f.at === 'nyttRum' || f.at === 'forradRumA') && f.oppnas.length) return f.ritning.every(a => MATERIAL[a.m] && okAt(a.y * W + a.x)); // en flygel prövas som en utbyggnad (steg 16.3.10)
  if (f.at === 'nyttRum' || f.at === 'forradRumA' || f.at === 'battreGolv' || f.at === 'stenVaggA' || f.at === 'klinaA' || f.at === 'kopaHus') return f.at === 'kopaHus' || f.ritning.every(a => MATERIAL[a.m]);
  if (!f.ritning.length || f.ritning.some(a => !MATERIAL[a.m] || !okAt(a.y * W + a.x))) return false;
  const dorrar = f.ritning.filter(a => a.m === 'oppning').length + (f.hus ? bitsOf(s).filter(b => b.hus === f.hus!.id && b.k === 'oppning' && !f.oppnas.some(a => a.x === b.x && a.y === b.y)).length : 0);
  return dorrar >= 1;
}
// huset är byggt så att man inte kan nå ett rum, eller någon står i en vägg (vakten i testerna, kor.ts)
export function husFel(s: State): string | undefined {
  const g = gridOf(s);
  for (const r of g.rooms) {
    if (r.hus === undefined || !r.tiles.length || r.open > 0) continue;
    if (housesOf(s).find(h => h.id === r.hus)?.ut) continue; // en utbyggnad pågår
    if (bitsOf(s).some(b => b.hus === r.hus && (b.b < 1 && b.k === 'vagg'))) continue;
    if (housesOf(s).find(h => h.id === r.hus)?.klar) return `ett rum i hus ${r.hus} saknar öppning`;
  }
  for (const p of living(s)) if (g.solid[Math.floor(p.y) * W + Math.floor(p.x)] && !p.task) return `${p.name} står i en vägg`;
  return undefined;
}

// ---------- planen ----------
// en gång i timmen; själva planen (planBuild) är en egen rad i TAKTER (steg.ts) och görs var PLAN.varTim:e timme (steg 7.2.3 och 10.2.21)
export function stepByggplan(s: State) {
  stepBehov(s);
  matUtanPlats(s);
  planLager(s);
  byplanNu(s);
  torgNu(s);
  husAffar(s);
  hyllPlanNu(s);
  rivOmTomt(s);
}
// lagret (steg 7.2.18): det som inte fått plats ligger bredvid. Lagret görs större, och ett nytt läggs när det inte går. Marken
// märks bara ut, så det behövs ingen byggare, och det väntar inte på annat bygge
// det som legat utan plats (steg 12.1.18): byggplanen väger lagret ute mot hyllan och huset (steg 16.1.173). Vinner lagret ute görs
// det nu, vinner hyllan planeras den. Ett hus vägs bara in när byn har någon som kan bygga det och förrådsbehovet finns i
// byggplanen (som då bygger det); annars blir lagret ute större. Medan hyllan eller huset byggs ligger det som saknar plats bredvid.
// Byggplanen tar förrådsbehovet bara när det är moget, byn inte redan bygger ett annat hus och ingen spärr väntar (planBuild): annars
// vägs huset inte in, för då bygger ingen det, och lagret ute växer under tiden
export function planLager(s: State) {
  if (!lagerBehov(s)) return;
  const ppl = living(s), hus = ppl.some(p => canBuildWalls(p, s)) && BYGGNADER.forrad.akut(s).v > 0;
  // det som byggs tar det, men maten som ligger utanför förrådet väntar inte på det: ingen kan äta den så länge (steg 16.3.593)
  if (((hus && housesOf(s).some(h => h.fn === 'forrad' && !h.klar)) || hyllaPaVag(s)) && utanPlatsSkadas(s).every(a => isStored(s, a.x, a.y))) return;
  const sok = byggSok(s), planTar = hus && !upptagen(s, -1) && s.now >= (sok[ALLA_BYGGEN] ?? 0) && s.now >= (sok['forrad:-1'] ?? 0) && byggbehov(s).some(b => b.fn === 'forrad' && b.a.ag === undefined && b.a.tro === undefined && moget(s, b));
  const a = BYGGNADER.forrad.akut(s), u: ByggBehov = { fn: 'forrad', a: { ...a, v: Math.max(a.v, 1e-6), plats: Math.max(a.plats, 1) }, sc: 0 };
  const med = ['lagerStorreA', 'lagerNyA', ...(hyllaPaVag(s) ? [] : ['hyllaA']), ...(planTar ? ['byggaUt', 'nyttHus'] : [])];
  const f = valj(s, u, byggbart(s).okAt, Object.keys(ATGARDER).filter(k => !med.includes(k)));
  if (!f) { if (!lagerStorre(s)) lagerNy(s); return; }
  if (f.at === 'lagerStorreA' || f.at === 'lagerNyA' || f.at === 'hyllaA') utfor(s, f, u, [], ppl);
}
// vems en ändring är (steg 7.2.17): byn eller en familj. Var och en har en pågående ändring i taget
// trons hus är trons (steg 10.3.19): ett halvbyggt trons hus hindrar inte byns byggen
const TRO_AG = -1000, agareAv = (h: Hus) => h.tro !== undefined ? TRO_AG - h.tro : h.ag ?? -1;
const upptagen = (s: State, ag: number) => housesOf(s).some(h => agareAv(h) === ag && (!h.klar || h.ut));
// den som planerar (by, namnet i loggen): ett familjehus av den skickligaste byggaren i familjen, annars av familjens ägare (finns
// hen inte kvar: byns skickligaste byggare); andra hus av byns skickligaste byggare. Det måste finnas en byggare i byn, men
// planeraren behöver inte själv kunna bygga väggar. Vem som sedan bygger väljs i val.ts (buildJob)
export function byggbart(s: State) {
  const utomElden = true, okMinne = new Int8Array(W * H).fill(-1); // huset får stå där elden står (steg 10.2.8): eldens plats är en kostnad i poängen (ELDFLYTT.husStraff), elden flyttas först
  return { okMinne, okAt: (i: number) => (okMinne[i] < 0 ? okMinne[i] = tileOk(s, i % W, Math.floor(i / W), utomElden) ? 1 : 0 : okMinne[i]) === 1 };
}
// spärren för att försöka planera igen (steg 15.1.47): en tid per behov och ägare ("sovsal:-1"), så att ett behov som inte fick
// plats inte håller tillbaka de andra. ALLA_BYGGEN spärrar allt (testerna). En äldre sparning hade en enda tid
export const ALLA_BYGGEN = 'alla';
export function byggSok(s: State): Record<string, number> {
  const g = s.byggSok as Record<string, number> | number | undefined;
  return typeof g === 'object' ? g : (s.byggSok = typeof g === 'number' ? { [ALLA_BYGGEN]: g } : {});
}
export function planBuild(s: State) {
  const ppl = living(s);
  if (!ppl.length) return;
  const byggare = ppl.filter(p => canBuildWalls(p, s)).sort((a, b) => (b.skill.hantverk + stat(b, 'intelligens', s.now) / BYGG.byggareInt) - (a.skill.hantverk + stat(a, 'intelligens', s.now) / BYGG.byggareInt));
  if (!byggare.length) return;
  const sok = byggSok(s);
  if (s.now < (sok[ALLA_BYGGEN] ?? 0)) return;
  const behov = byggbehov(s).filter(b => moget(s, b));
  // går det att bygga på rutan? Räknas först när sökningen frågar, och sparas under planeringen (steg 6.2.21). Elden flyttas bara om den kan tändas igen
  const { okAt, okMinne } = byggbart(s);
  // det mest akuta behovet för varje familj (steg 7.2.17), det första som går att göra något åt. Byns behov och förbättringarna
  // vägs mot varandra med samma poäng (steg 16.3.174, Byn stannar aldrig): när byns första behov kommer i ordningen, eller efter
  // familjernas om byn inget behov har, görs det av dem som är värt mest
  planSkadat(s, okAt, byggare); // ett skadat hus som är värt mer på en ny plats (steg 9.4.6)
  const klara = new Set<number>();
  const bynsTur = () => {
    if (klara.has(-1) || upptagen(s, -1)) return;
    klara.add(-1);
    const v = bynsVal(s, behov, okAt, sok);
    if (!v) return;
    delete sok[`${v.u.fn}:-1`];
    const plan = bitsOf(s).filter(forbKvar); // en ändring åt gången per ägare: förbättringen som ingen börjat på släpps när byn hellre gör något annat (steg 16.3.595)
    if (baraPlan(s, plan)) slappForb(s, plan);
    utfor(s, v.f, v.u, byggare, ppl);
    okMinne.fill(-1);
  };
  for (const u of behov) {
    const ag = u.a.tro !== undefined ? TRO_AG - u.a.tro : u.a.ag ?? -1;
    if (ag === -1) { bynsTur(); continue; }
    const nyckel = `${u.fn}:${ag}`;
    if (klara.has(ag) || upptagen(s, ag) || s.husAffar?.ag === ag || s.now < (sok[nyckel] ?? 0)) continue; // den som väntar på att köpa ett hus bygger inget under tiden
    const bast = valj(s, u, okAt);
    if (!bast) { sok[nyckel] = s.now + BYGG.omforsok * HOUR; continue; } // ingen plats för just det här behovet nu: det försöker igen om ett tag (steg 15.1.47)
    delete sok[nyckel];
    klara.add(ag);
    utfor(s, bast, u, byggare, ppl);
    okMinne.fill(-1);
  }
  bynsTur(); // byn har inget behov: en förbättring
  for (const k in sok) if (sok[k]! <= s.now) delete sok[k]; // spärrar som gått ut
}
// en förbättring väger som ett behov med vikten 1 som är helt akut (steg 16.3.174): förslagens värde (0 till 1) säger hur mycket
// den är värd, som för behoven, och ett behov väger sin poäng i byggbehov (vikten gånger hur akut det är, och en fara HUS.faraBonus till)
const forbattring = (): ByggBehov => ({ fn: 'forbattra', a: { v: 1, plats: 0 }, sc: 1 });
// förslaget är planen som redan ligger: samma rutor med samma material (det som är klart direkt väntar inget på, forbKvar)
const sammaPlan = (kvar: Bit[], f: Forslag) => kvar.every(b => f.ritning.some(a => a.x === b.x && a.y === b.y && (a.m === b.m || b.b >= 1)))
  && f.ritning.every(a => klarDirekt(a.m) || kvar.some(b => a.x === b.x && a.y === b.y));
// byns val (steg 16.3.174, Byn stannar aldrig): byns mogna behov och förbättringarna jämförs med samma poäng, värde per kostnad
// (valj) gånger behovets vikt, och det som är värt mest görs. Ett behov eller en förbättring som inget förslag har (ingen plats)
// försöker igen om ett tag (spärren i byggSok) och hindrar inget. En förbättring som någon börjat på (forbKvar i bygg.ts) byggs klar
// innan en ny föreslås, men en som bara är planerad vägs om varje gång (baraPlan, steg 16.3.595). Byns behov vägs som förut
function bynsVal(s: State, behov: ByggBehov[], okAt: (i: number) => boolean, sok: Record<string, number>) {
  let bast: { f: Forslag; u: ByggBehov; sc: number } | undefined;
  const prova = (u: ByggBehov) => {
    const nyckel = `${u.fn}:-1`;
    if (s.now < (sok[nyckel] ?? 0)) return;
    const v = valjPoang(s, u, okAt);
    if (!v) { sok[nyckel] = s.now + BYGG.omforsok * HOUR; return; }
    const sc = u.sc * v.sc;
    if (!bast || sc > bast.sc) bast = { f: v.f, u, sc };
  };
  for (const u of behov) if (u.a.ag === undefined && u.a.tro === undefined && !(u.fn === 'forrad' && hyllaPaVag(s)) && s.husAffar?.ag !== -1) prova(u);
  const kvar = bitsOf(s).filter(forbKvar);
  if (!kvar.length) prova(forbattring());
  else if (baraPlan(s, kvar)) { // planen som ingen börjat på vägs om som om den inte fanns: är den fortfarande bäst ligger den kvar
    utanPlan(s, kvar, () => prova(forbattring()));
    if (bast?.u.fn === 'forbattra' && sammaPlan(kvar, bast.f)) return undefined;
    if (sok['forbattra:-1']! > s.now) slappForb(s, kvar); // planen går inte att bygga längre, och ingen annan heller
  }
  return bast;
}
// en förbättring (steg 7.2.10): förslaget med mest värde per kostnad bland förbättringarna görs. Svarar åtgärden, eller undefined
export function planForbattra(s: State, okAt = byggbart(s).okAt, byggare = living(s).filter(p => canBuildWalls(p, s)), ppl = living(s)) {
  const u = forbattring(), f = valj(s, u, okAt);
  if (f) utfor(s, f, u, byggare, ppl);
  return f?.at;
}
// ett nytt hus för behovet fn planeras direkt, som planBuild gör det, utan att vänta på byggare (den väckta byn, steg 11.13.5);
// ger huset, eller undefined om inget nytt hus får plats
// har (för scenarierna): bara där också har(i) är sant
export function planeraHus(s: State, fn: Fn, a: Akut, har?: (i: number) => boolean): Hus | undefined {
  const ppl = living(s);
  if (!ppl.length) return undefined;
  const ok0 = byggbart(s).okAt, okAt = har ? (i: number) => har(i) && ok0(i) : ok0, u: ByggBehov = { fn, a, sc: 0 }, f = valj(s, u, okAt, ['hyllaA', ...Object.keys(ATGARDER).filter(k => ATGARDER[k].gor)]); // ett nytt hus: inte en åtgärd utan ritning (gor)
  if (!f || !ATGARDER[f.at].hus || f.ny) return undefined; // ett nytt hus, ett runt det som står ute (steg 16.3.360) eller ett hus som byggs ut (elden flyttas inte för en by som byggs)
  const n0 = housesOf(s).length;
  utfor(s, f, u, ppl.filter(p => canBuildWalls(p, s)), ppl);
  return f.at === 'byggaUt' ? f.hus : housesOf(s).length > n0 ? housesOf(s)[housesOf(s).length - 1] : undefined;
}
// platsen för ett hus med yttermåtten w×h runt något som inte ligger på ett gångstråk (den väckta byn, steg 16.3.360)
export const platsRunt = (s: State, w: number, h: number) => { const ok = byggbart(s).okAt; return siteFor(s, [{ x: 0, y: 0, w, h }], i => ok(i) && !paStrak(s, i % W, Math.floor(i / W))); };
// åtgärdens förslag för behovet u som kontrollen av ritningen godtar (för scenarierna, steg 16.3.81)
export const godkandaForslag = (s: State, at: Atgard, u: ByggBehov, okAt = byggbart(s).okAt) => ATGARDER[at].foresla(s, u, okAt).filter(f => ritningOk(s, f, okAt));
// vad det bästa stenförslaget vore värt om byn kunde köra lasset (steg 16.3.457, Hur akut byn behöver arbete): värdet (0 till 1, på
// samma skala som vikten × bristen) av förbättringen med byggsten som har mest poäng, med frakten för det lasset. Noll utan någon som
// kan bygga, utan tekniken eller berget, och när inget med sten lönar sig med den frakten, så att Byggplanen inte föreslår det (en väg
// ska spara mer än den kostar, en vägg och ett golv ska vara bättre än det som står där och än de andra materialen). Inget planeras
export function stenensVarde(s: State, lass: number): number {
  if (!bergPlats(s) || !living(s).some(p => canBuildWalls(p, s)) || !Object.values(MATERIAL).some(M => vaggStenar(M) && M.tek && kanTek(s, M.tek))) return 0;
  return medTanktLass(lass, () => {
    const u = forbattring(), { okAt } = byggbart(s), avSten = (f: Forslag) => f.ritning.some(a => vaggStenar(MATERIAL[a.m]));
    let bast: Forslag | undefined, bs = 0;
    for (const k in ATGARDER) {
      const d = ATGARDER[k];
      if (!d.sten) continue;
      for (const f of godkandaForslag(s, k as Atgard, u, okAt)) { const sc = forslagPoang(d, f); if (sc > bs && avSten(f)) { bast = f; bs = sc; } }
    }
    return bast?.varde ?? 0;
  });
}
// det byn skulle kunna bygga om någon kunde tekniken t, som ingen kan (steg 16.3.552), med Byggplanens egen poäng i sina två delar: värdet
// gånger behovets vikt (som bynsVal), och kostnaden. Ger t väggen som nya hus byggs med (nyaHus i MATERIAL) är det husen byn behöver, med
// kostnaden för ett hus av den storleken; annars förbättringarna (tek i AtgardDef) som lägger ett material av t. Inget planeras
export function husTeknikVarde(s: State, t: string): [number, number][] {
  if (Object.values(MATERIAL).some(M => M.nyaHus && M.tek === t)) return byggbehov(s).map(b => [b.sc, husKostnadAv(rutorFor(b, Math.max(1, b.a.plats)))]);
  const avTek = (m: string) => MATERIAL[m].tek === t || MATERIAL[m].klina === t;
  if (!Object.keys(MATERIAL).some(avTek) || !living(s).some(p => canBuildWalls(p, s))) return [];
  const { okAt } = byggbart(s), u = forbattring(), fore = tanktTek;
  tanktTek = t;
  try {
    return Object.keys(ATGARDER).filter(k => ATGARDER[k].tek).flatMap(k => godkandaForslag(s, k as Atgard, u, okAt).filter(f => f.ritning.some(a => avTek(a.m))).map((f): [number, number] => [u.sc * f.varde / stegPaslag(ATGARDER[k]), f.kostnad]));
  } finally { tanktTek = fore; }
}
// förslagets poäng: värdet per kostnad, där varje steg längre ner i ordningen kostar mer (Vägarna till mer plats)
const stegPaslag = (d: AtgardDef) => 1 + PLAN.stegPaslag * d.steg;
const forslagPoang = (d: AtgardDef, f: Forslag) => vardePerKostnad(f.varde, f.kostnad) / stegPaslag(d);
// förslaget med mest värde per kostnad; varje steg längre ner i ordningen kostar mer (Vägarna till mer plats)
function valj(s: State, u: ByggBehov, okAt: (i: number) => boolean, utan: string[] = []) {
  return valjPoang(s, u, okAt, utan)?.f;
}
// ... och dess poäng (värdet per kostnad), som byns val väger med behovets vikt (steg 16.3.174)
export function valjPoang(s: State, u: ByggBehov, okAt: (i: number) => boolean, utan: string[] = []) {
  let bast: Forslag | undefined, bs = -Infinity;
  for (const k of Object.keys(ATGARDER)) {
    if (utan.includes(k)) continue;
    if (u.a.tro !== undefined && k !== 'nyttHus' && k !== 'byggaUt') continue; // trons hus byggs nytt eller byggs ut (steg 10.3.19)
    const d = ATGARDER[k];
    // förslagen får poäng först, och de PLAN.perBehov bästa prövas (steg 10.11.7): förut togs de första i den ordning åtgärden gav dem
    const fs = d.foresla(s, u, okAt).map(f => ({ f, sc: forslagPoang(d, f) })).sort((a, c) => c.sc - a.sc).slice(0, PLAN.perBehov);
    for (const { f, sc } of fs) {
      if (sc <= 0 || !ritningOk(s, f, okAt)) continue; // det som inte ger behovet något är inget svar på det (steg 16.3.582)
      if (sc > bs) { bs = sc; bast = f; }
    }
  }
  return bast && { f: bast, sc: bs };
}
// ritningen till ett hus med yttermåtten w×h vid (x, y): väggar av vagg längs kanten, dörren och golv av golv innanför
function husRitning(x0: number, y0: number, w: number, h: number, dorr: { x: number; y: number }, vagg: string, golv: string): Andring[] {
  const ut: Andring[] = [];
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const kant = x === x0 || y === y0 || x === x0 + w - 1 || y === y0 + h - 1;
    ut.push({ x, y, m: x === dorr.x && y === dorr.y ? 'oppning' : kant ? vagg : golv });
  }
  return ut;
}
// biten b byter material till m och byggs om från början, hel; en öppning är klar direkt. forb = en förbättring (steg 7.2.10)
export function bytMaterial(b: Bit, m: string, forb = true) {
  if (forb) b.fore = Object.fromEntries(BYTS.map(k => [k, b[k]]).filter(([, v]) => v !== undefined)); // som den var, om planen släpps (steg 16.3.595)
  b.m = m; b.k = MATERIAL[m].k; b.b = klarDirekt(m) ? 1 : 0; b.mat = 0; b.c = 1; b.kl = b.klp = b.klm = b.q = b.fot = b.fm = b.mal = b.pryd = undefined;
  if (forb) b.forb = 1;
}
function utfor(s: State, f: Forslag, u: ByggBehov, byggare: Person[], ppl: Person[]) {
  const fam = u.a.ag !== undefined ? familjOf(s, u.a.ag) : [], by = byggare.find(p => fam.includes(p)) ?? (fam.find(p => p.id === u.a.ag) ?? byggare[0] ?? ppl[0]);
  if (u.fn === 'forbattra') s.forbVarde = f.varde / stegPaslag(ATGARDER[f.at]); // nyttan den som bygger väger mot kostnaden (forbHusVarde i val.ts)
  if (f.at === 'hyllaA') { s.hyllPlan = { x: f.x, y: f.y, t: s.now }; count(s, 'planerad_hylla'); return; }
  if (f.at === 'lagerStorreA' || f.at === 'lagerNyA') { if (!(f.at === 'lagerStorreA' && lagerStorre(s)) && !lagerNy(s)) lagerStorre(s); count(s, 'planerad_' + f.at); return; }
  if (f.at === 'kopaHus') { s.husAffar = { hus: f.hus!.id, ag: u.a.ag!, t: s.now }; return; }
  if (f.at === 'stockvagA' || f.at === 'bryggaA' || f.at === 'infartA') {
    s.nextBit ??= 1;
    for (const a of f.ritning) {
      const gammal = bitAt(s, a.x, a.y); // en sliten väg av ett sämre material får det nya (steg 10.10.6)
      if (gammal) { bytMaterial(gammal, a.m); count(s, 'vagBytt'); }
      else bitsOf(s).push({ id: s.nextBit++, x: a.x, y: a.y, k: MATERIAL[a.m].k, m: a.m, b: 0, mat: 0, c: 1, forb: 1 });
    }
    touch(s); count(s, 'planerad_' + f.at); if (f.ritning.some(a => a.m === 'stenvag')) count(s, 'planerad_sten');
    if (f.ritning.some(a => a.m === 'stenvag') && forstaGang(s, 'stenvag')) log(s, `${by.name} vill lägga en väg av sten genom byn.`, 'world', [by.id]);
    else if (forstaGang(s, f.at)) log(s, f.at === 'stockvagA' ? `${by.name} vill lägga en väg av stockar genom byn.` : f.at === 'infartA' ? `${by.name} vill dra en väg ut ur byn.` : `${by.name} vill bygga en brygga ut i vattnet.`, 'world', [by.id]);
    return;
  }
  const gor = ATGARDER[f.at].gor;
  if (gor) return gor(s, f, u);
  if (f.at === 'byggaUt') return byggUt(s, f, by, u.fn === 'forbattra');
  if (f.at === 'stenVaggA') { bytMaterial(bitAt(s, f.ritning[0].x, f.ritning[0].y)!, 'sten'); touch(s); count(s, 'stenVagg'); if (forstaGang(s, 'stenVaggByte')) log(s, `${by.name} vill byta väggarna i ${husFor(by, f.hus!, true)} till sten.`, 'world', [by.id]); return; }
  if (f.at === 'klinaA') { for (const a of f.ritning) { const q = bitAt(s, a.x, a.y); if (q) { q.kl = 0; q.forb = 1; } } touch(s); count(s, 'klinaPlan'); if (forstaGang(s, 'klinaPlan')) log(s, `${by.name} vill klina väggarna i ${husFor(by, f.hus!, true)} med lera.`, 'world', [by.id]); return; }
  if (f.at === 'battreGolv') {
    const q = bitAt(s, f.ritning[0].x, f.ritning[0].y)!, m = f.ritning[0].m;
    bytMaterial(q, m); // det gamla golvet rivs när det nya läggs (workOn i bygg.ts)
    touch(s); count(s, 'forbGolv');
    if (forstaGang(s, 'golv_' + m)) log(s, `${by.name} vill lägga ${MATERIAL[m].namn.toLowerCase()} i ${husFor(by, f.hus!, true)}.`, 'world', [by.id]);
    return;
  }
  if ((f.at === 'nyttRum' || f.at === 'forradRumA') && f.oppnas.length) { // en flygel (steg 16.3.10): rummet får sin funktion när utbyggnaden är klar
    byggUt(s, f, by, true); f.hus!.rumNy = { ...f.hus!.rumNy, ...f.rumNy }; count(s, f.at === 'forradRumA' ? 'forradRum' : 'forbRum');
    return;
  }
  if (f.at === 'nyttRum' || f.at === 'forradRumA') {
    for (const a of f.ritning) bytMaterial(bitAt(s, a.x, a.y)!, a.m);
    if (f.rumNy) f.hus!.rumNy = { ...f.hus!.rumNy, ...f.rumNy }; // rummens funktion när väggen är byggd (rumNyKlar i bygg.ts)
    touch(s); count(s, f.at === 'forradRumA' ? 'forradRum' : 'forbRum');
    log(s, `${by.name} vill bygga ${f.at === 'forradRumA' ? 'ett förrådsrum' : 'en vägg'} i ${husFor(by, f.hus!, true)}.`, 'world', [by.id]);
    return;
  }
  bygg(s, f, u, by);
}
// lagret i vägen (steg 8.1.15): en ny lagerplats, och sakerna bärs dit innan bygget börjar
// (bara inom husets rektanglar, inte i ett L:s tomma hörn, steg 16.3.7)
function lagerUrVagen(s: State, f: Forslag, hus: Hus) {
  const iVagen = zonesOf(s).filter(z => z.hus === undefined && (f.at === 'nyttHus' && f.rek ? f.rek : [f]).some(r => overlaps(z, r, 0)));
  if (iVagen.length) { for (const z of iVagen) flyttaLager(s, z); hus.barUt = s.now + PLAN.barUtTim * HOUR; }
}
// stationerna, möblerna och eldarna ute som står där ett hus med yttermåtten w×h vid (x, y) ska stå (steg 10.2.77)
// en station i delar där bara några delar står där huset ska stå (steg 12.1.17): de delarna rivs och byggs upp igen bredvid de
// andra. true = stationen står kvar. Ligger något i stationen eller arbetar någon där rivs ingen del: den får målet att flyttas
// och väntar som de andra (steg 16.3.450)
function rivUtanfor(s: State, t: Station, f: { x: number; y: number; w: number; h: number }) {
  if (!t.delar?.length || !stationDef(t.k)?.delar || harSats(s, t) || nagonArbetar(s, t)) return false;
  const i = delarAv(t).filter(q => q.x < f.x + f.w && q.x + q.w > f.x && q.y < f.y + f.h && q.y + q.h > f.y).map(q => q.i);
  if (!i.length || i.length >= t.delar.length) return false; // ingen del alls: huset tar platsen framför stationen
  const forr = t.delar.map(q => ({ ...q }));
  if (!i.every(n => nyPlatsDel(s, t, n, f.x, f.y, f.w, f.h))) { t.delar = forr; return false; }
  for (const n of i) rivDel(s, t, n);
  log(s, `${i.map(n => stationDef(t.k)!.delar![n].namn.toLowerCase()).join(' och ')} i ${stationDef(t.k)!.namn.toLowerCase()} revs och byggs upp igen bredvid.`.replace(/^./, c => c.toUpperCase()), 'world');
  return true;
}
// det som står ute (inte inne i ett hus, fältet inne) och tar någon av rektangelns rutor. Alla stationer ute räknas lika, också de i
// utkanten (latrinen och slaktbänken, utkant i STATIONER): ingen station är undantagen vid namn (steg 16.3.85).
// Rutan där man står och arbetar (framfor) räknas med: hamnar den i väggen går stationen inte att använda (steg 16.3.640)
const stationerI = (s: State, x: number, y: number, w: number, h: number) => stationerOf(s).filter(t => !t.inne && [...delarAv(t), ...framfor(t).map(q => ({ ...q, w: 1, h: 1 }))].some(q => q.x < x + w && q.x + q.w > x && q.y < y + h && q.y + q.h > y));
// vad det kostar i platsens poäng att riva det som står ute där ett hus med rektanglarna reks ska stå (steg 10.2.77): PLAN.rivStation per station
export const rivKostnad = (s: State, reks: readonly { x: number; y: number; w: number; h: number }[]) => PLAN.rivStation * new Set(reks.flatMap(q => stationerI(s, q.x, q.y, q.w, q.h))).size;
// ett nytt hus: ritningen blir bitar
function bygg(s: State, f: Forslag, u: ByggBehov, by: Person) {
  const row: Byggnad = BYGGNADER[u.fn as Fn], iw = f.w - 2, ih = f.h - 2, same = antalLika(s, u.fn as Fn, iw, ih);
  const hus: Hus = { id: (s.nextBit ??= 1), namn: row.namnFor!(s, iw, ih, same, u.a), rek: f.rek ?? [{ x: f.x, y: f.y, w: f.w, h: f.h }], x: f.x, y: f.y, w: f.w, h: f.h, fn: u.fn, ag: u.a.ag, ...(u.a.tro !== undefined ? { tro: u.a.tro } : {}), ...(f.rumNy ? { rumNy: { ...f.rumNy } } : {}) }; // rummen i raden (steg 16.3.6)
  s.nextBit++;
  for (const a of f.ritning) { const v = bitAt(s, a.x, a.y); if (v && MATERIAL[v.m]?.vag) vagBort(s, v); } // vägen under huset tas bort (steg 10.10.6)
  for (const a of f.ritning) nyBit(s, a.x, a.y, a.m, hus.id);
  housesOf(s).push(hus); touch(s);
  // (torkhuset byggs runt torkställningarna, steg 9.2.137: det som står innanför väggarna står kvar)
  const innanfor = (t: Station) => !!row.omkring && delarAv(t).every(q => q.x > f.x && q.y > f.y && q.x + q.w < f.x + f.w && q.y + q.h < f.y + f.h);
  const klara = new Set<Station>();
  for (const r of hus.rek) for (const t of stationerI(s, r.x, r.y, r.w, r.h)) if (!klara.has(t) && !innanfor(t)) { klara.add(t); rivUtanfor(s, t, r) || flyttUrVagen(s, t); } // det som stod ute där huset ska stå (steg 10.2.77), bara inom rektanglarna (steg 16.3.7)
  if (row.omkring) for (const z of zonesOf(s)) if (z.hus === undefined && z.x > f.x && z.y > f.y && z.x + z.w < f.x + f.w && z.y + z.h < f.y + f.h) z.hus = hus.id; // vedboden byggs runt lagerplatsen (steg 9.2.137)
  lagerUrVagen(s, f, hus);
  if (f.ny) s.fire.flytt = { x: f.ny.x, y: f.ny.y, varfor: 'plats' };
  log(s, planText(by, u.fn as Fn, hus, f.plats, same) + (f.ny ? ' Elden måste flyttas först.' : ''), 'world', [by.id]); count(s, 'planerat_' + u.fn); // sovplatserna i rummen där man sover (steg 16.3.6)
  if (u.fn === 'sovsal' && f.plats >= HUS.langhus) count(s, 'planerat_langhus'); // ett långhus (så ofta det händer, samhalle-192)
}
// huset i en mening om den som planerar: "sitt hus" eller "sin hydda" när hen äger det och huset heter efter hen, annars husets
// namn (steg 15.1.41). iText = som husIText ("i Ufasts hus"), annars som husIMening
function husFor(by: Person, h: Hus, iText = false) {
  const sort = h.ag === by.id ? [`${by.name}s `, `${by.name} `].find(f => h.namn.startsWith(f) && !h.namn.slice(f.length).includes(' ')) : undefined;
  if (sort) return `${bojd('sin', h.namn)} ${h.namn.slice(sort.length).toLowerCase()}`;
  return iText ? husIText(h) : husIMening(h.namn);
}
// en utbyggnad: den nya delen blir bitar i huset, och den gamla väggen öppnas när den är klar (slutUt i bygg.ts)
export function byggUt(s: State, f: Forslag, by: Person, forb: boolean) {
  const h = f.hus!, plan = bitsOf(s).filter(b => b.hus === h.id && forbKvar(b)); // förbättringen i huset som ingen börjat på släpps: huset ändras, och utbyggnaden är klar först när alla bitar är det (steg 16.3.595)
  if (baraPlan(s, plan)) slappForb(s, plan);
  s.nextBit ??= 1;
  for (const a of f.ritning) nyBit(s, a.x, a.y, a.m, h.id, forb ? { forb: 1 } : undefined);
  h.ut = { x: f.x, y: f.y, w: f.w, h: f.h, rek: f.rek ?? [{ x: f.x, y: f.y, w: f.w, h: f.h }], oppnas: f.oppnas.map(a => [a.x, a.y, a.m]) };
  // det som står ute där den nya delen ska stå rivs, som för ett nytt hus (steg 10.2.77)
  for (const t of stationerI(s, f.x, f.y, f.w, f.h)) rivUtanfor(s, t, f) || flyttUrVagen(s, t); // bärs undan eller plockas isär (steg 16.1.159)
  touch(s); lagerUrVagen(s, f, h);
  // en öppning i den gamla väggen redan nu, så att ingen blir instängd i den nya delen (den blir golv som resten sist)
  if (!f.ritning.some(a => a.m === 'oppning') && f.oppnas.length) {
    const q = f.oppnas[f.oppnas.length >> 1], b = bitAt(s, q.x, q.y);
    if (b && b.k === 'vagg') bytMaterial(b, 'oppning', false);
  }
  touch(s); count(s, 'planerat_ut');
  const nr = f.ritning.filter(a => MATERIAL[a.m].k === 'golv').length + f.oppnas.length; // den gamla väggen blir golv också (steg 12.1.50)
  log(s, `${by.name} planerar att bygga ut ${husFor(by, h)}${nr ? ` med ${nr === 1 ? 'en ruta' : `${tal(nr)} rutor`}` : ''}.`, 'world', [by.id]);
}
// ---------- byns planering (steg 7.2.11–7.2.12) ----------
// Ledaren eller rådet sätter några tal i Byggplanen: husen i en ring kring mitten eller i rader längs gångstråken, tätt eller
// glest, och vilket golv man helst lägger. Byns seder och ledarens personlighet ger startvärdena, och talen följer dem. Husen är
// alltid rektanglar. Ligger i s.byplan
export interface Byplan { form: 'ring' | 'rader'; tat: number; golv: 'tra' | 'jord' }
// trägolvet görs av plankor (steg 10.2.90): någon i byn kan tekniken, annars blir golvet av jord tills dess
const kanTragolv = (s: State) => living(s).some(p => knows(p, MATERIAL.tra.tek!));
// golvet i ett nytt hus: det byplanen säger, och jord när ingen kan göra trägolv
const golvNu = (s: State) => (s.byplan?.golv ?? 'tra') === 'tra' && kanTragolv(s) ? 'tra' : 'jord';
// ledarens egenskap drar åt sitt håll från skalans mitt (EGENSKAP.mitt), −1 till 1 (steg 12.1.110)
export function byplanNu(s: State): Byplan {
  const led = ledareOf(s), v: Partial<State['seder']['v']> = s.seder?.v ?? {}, egen = (k: 'empati' | 'nyfikenhet') => led ? (led.pot[k] - EGENSKAP.mitt) / EGENSKAP.mitt : 0;
  const tat = clamp((v.gemenskap ?? 0) * PLAN.tatSed + egen('empati') * PLAN.tatLedare, -1, 1);
  const form = (v.nyfikenhet ?? 0) + egen('nyfikenhet') > PLAN.raderFran ? 'rader' as const : 'ring' as const;
  const golv = (v.forsiktighet ?? 0) < PLAN.jordFran ? 'jord' as const : 'tra' as const;
  const ny: Byplan = { form, tat, golv };
  if (s.byplan && s.byplan.form !== form && led) { log(s, `${led.name} vill att husen byggs ${form === 'ring' ? 'i en ring kring mitten' : 'i rader längs gångstråken'}.`, 'world', [led.id]); }
  return s.byplan = ny;
}
function planText(by: Person, fn: Fn, h: Hus, n: number, same: number) {
  if (fn === 'sovsal') return `${by.name} planerar ${n >= HUS.langhus ? 'ett långhus' : 'en hydda'}${same ? ' till' : ''} med plats för ${tal(n)} att sova under tak.`;
  if (fn === 'familjehus') return `${by.name} och familjen bestämmer sig för att bygga ett eget hus, ${husIMening(h.namn)}.`;
  return `${by.name} planerar ${husIMening(h.namn)}.`;
}

