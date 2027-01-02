import { agareFor, arbetarAt, egenDel, tjanstNu } from './tjanst';
import { PAB, pabudGanger } from './styre';
import { arVapen } from './lagervapen';
import { bestamd, han } from './ord';
import { ELDARBETEN } from './eldarbeten';
import { barsHem, eldForst, letas, narmasteEld, woodDays } from './eld';
import { STATIONSELD, eldKan, eldLockar } from './stationseld';
import { brandEllerPaVag, formasAvLera, krukaBrannBrist, krukaBrannUppgift, krukaBrannaVal } from './kruka';
import { LERA, leraBrist, leraPlats, leraTur } from './lera';
import { BYGGSTEN, bergPlats } from './byggsten';
import { Act, DAY, HOUR, Person, SEC, State, Stock, W, fragMinne } from './typer';
import { LAGET, medFragor } from './fraga';
import { kunnaFart } from './kunna';
import { familjOf } from './folk';
import { omtanke } from './omtanke';
import { clamp } from './slump';
import { tingNas, garAttNa, amountOf, capacity, ownsAmount, ownsId } from './lager';
import { REDSKAPMAL, arMaterial, fattasAv, foretagBrist, foretagSaknar, foretagVaror, hotNu, koKrok, kravs, materialBuffert, materialPaVag, stationBrist, tillverkVill, villAv, villHaAv, type Materialslag } from './forradsmal';
import { SAKER, gruppOf, isFood, isTool } from './saker';
import { iBorda } from './utrustning';
import { KLADER, NAKEN_PLATS, PLAGG, PLAGG_LIST, plaggVarmer } from './klader';
import { coldOf, temperature } from './vader';
import { ARBETE, grundvarde, varuVarde } from './varde';
import { MALNING, malaPlats } from './malning';
import { PRYDNAD, prydPlats } from './prydnad';
import { balans } from './balans';
import { nyttVarubruk } from './varubruk';
import { DJURARTER, GORS, REDSKAP, REP_TIMME, djurKvar, utbytbara, freeOfKinds, harAv, osliten, makeTask, minOf, naverVerktyg, receptRep, receptTill, tasTill, slagBristNu, slaktPerSak, takAv, wantsRope, wantsTool } from './redskap';
import { bynsFart, foretagBord, moblerKrok, STATIONER, STATION_LIST, StationDef, StationSlag, TILLBEHOR, TILLBEHOR_LIST, TillbehorDef, TillbehorSlag, kanBygga, harStation, stationKvar, stationVantar, kanGoraTillbehor, receptStation, receptTillbehor, stationSpot, villKista, mattaVal, mattaEgen, mattaLust, egnaUtanTillbehor, tillbehorSpot, tillbehorStationer, utanTillbehor, halvbyggd, type Station } from './stationer';
import { DORRAR, DORR_LIST, DorrDef, DorrSlag, freeNear } from './byggnad';
import { dorrOppningar, dorrSpot, kanHangaDorr, receptDorr, utanDorr } from './bygg';
import { GRODOR, ODLING, STAKET, faltBrist, faltUppgift } from './odling';
import { hageBrist, hageUppgift } from './hage';
import { VINTER, angBrist, angUppgift, hoFattas } from './slatter';
import { hoSpel } from './vattenho';
import { varnaVikt, vana } from './seder';
import { harHinder, hinderAttTa, stamTill, fallTid, fellingTiles, finnsAttTa, finnsKlyvStam, finnsTrad, stockOverHus, egenStock, rojSpot, rojBrist, rojKvar, slySpot, type PlatsKvar, stamEllerTrad, stubbKvar, stubbeSpot, stubbeUppgift, buskBrist } from './skog';
import { freeTools, harReceptVatten, tingOf, ledigaRedskap } from './agande';
import { ACTS, actsOf, redskapTal } from './handlingar';
import { redskapGer, turUtsikt } from './mattimme';
import { tileOf } from './mark';
import { Recept, arbetsKrok, bynsDel, getable, saknatAv } from './behov';
import { BUDGET, budgetAndel, budgetNu } from './budget';
import { FALLOR, MJARDE, fallPlats, fallorHemma, fallorUte, mjardarVill } from './fisk';
import { KO } from './stationfalt';
import { TILLVERKA, TILLVERKA_LIST, tillverkAv, type TillverkDef } from './tillverka';
import { RECEPT, ettAv, type Eller } from './recept';
import { forsokSaknar, knows } from './teknik';
import { foodDays, rivalFlit } from './ekonomi';
import { STATION, fartVid, redskapVidAct, kanGoras, stationSomFattas, stationDef, flyttBrist, flyttJobb, flyttStorst, FLYTTSKAL, stationFor, verktygVid, vidStation } from './stationer';
import { bedTile, soverIBadd } from './byggnader';
import { LJUS, LJUSSORTER, UPPSATT, friFackla, friLjus, ljusPlatser, morkStalle, tommaLampor } from './ljus';
import { ALDER, ageOf, enTill, living } from './folk';
import { SKOGSVARD, kanPlantera, planteraUppgift, skogsvardBrist } from './skogsvard';
import { KARARBETEN, type KarArbete, VATSKEMAL, VATSKOR, ar_vatska, karSomBlirLedig, ledigFor, slagFor, vatskaAv, type VatskaId } from './vatskor';

// ---------- byns projekt: vad den bygger och gör (steg 2.2.7) ----------
// Allt byn kan bygga eller göra av handarbete är en rad i registret PROJEKT: redskapen (en rad per grupp i GORS,
// redskap.ts), stationerna (en rad per sort i STATIONER, stationer.ts), tillbehören (TILLBEHOR, stationer.ts) och repet. Raden säger
// hur mycket den väger (vikt, i balansblocket nedan), hur mycket byn saknar (brist, 0 till 1), vad den kostar
// (kostnad: arbetstimmar och materialets värde, varde.ts) och om p kan göra den nu (kan). Värdet är vikt × brist / kostnad,
// och listan sorteras på det: det byn saknar mest per arbete och material först. (Fliken Projekt togs bort i steg 2.10.5.)
// Den som har tid för handarbete (craft i val.ts) gör det mest värda hen kan, och på dagen tävlar det mest värda med
// arbetet om maten och veden, när ingen fara (kyla, svält) går före. Husen väljs för sig (BYGGNADER och buildJob i bygg.ts).
// Ett nytt redskap, en ny station eller möbel blir en rad här av sig själv; något annat som byggs blir en egen rad.

// en fälld stam vars krona ligger över ett färdigt hus huggs före nästa fällning (steg 9.2.86, skog.ts)
// och den som fällt ett träd hugger helst stammen själv innan hen fäller nästa (steg 9.2.87)
// klyvs till virke eller huggs till ved efter vad byn behöver (stamTill, steg 13.10.26)
const overHusUppgift = (s: State, p?: Person): Uppgift | undefined => {
  const o = stockOverHus(s), e = o ?? (p && egenStock(s, p));
  if (!e) return undefined;
  return stamUppgift(s, e, o ? 'en fälld stam som ligger över ett hus' : `stammen ${han(p!)} fällde`);
};
// stammen e tas till vara: den klyvs till virke eller huggs till ved (stamTill)
const stamUppgift = (s: State, e: Stock, vad: string): Uppgift => {
  const act = stamTill(s, e);
  return { act, text: `${act === 'klyva' ? 'Klyver virke ur' : 'Hugger'} ${vad}.`, tool: 'yxa', spot: { x: e.x + 0.3, y: e.y + 0.2 }, ref: e.id };
};
// träden och stammarna på platsen för en påbörjad station ute (steg 16.3.647, stationHinder i skog.ts): de tas bort som en del av
// bygget, trädet före stammen och den egna stammen före nästa träd, som i röjningen och i husbygget
const hinderUppgift = (s: State, p: Person, t: Station): Uppgift | undefined => {
  const h = hinderAttTa(s, p, t), d: StationDef = STATIONER[t.k as StationSlag];
  if (!h) return undefined;
  const o = overHusUppgift(s, p); if (o) return o;
  const plats = `där ${bestamd(d.namn, d.ett)[1]} ska stå`;
  if ('stam' in h) return stamUppgift(s, h.stam, `stammen som ligger ${plats}`);
  return { act: 'falla', text: `Fäller ett träd ${plats}.`, min: fallTid(s, h.trad) / 60000, tool: 'yxa', spot: { x: h.trad % W + 0.5, y: Math.floor(h.trad / W) + 0.5 } };
};

export const PROJEKT_TAL = balans('projekt', {
  overBuffert: 0.3, // ett redskap, vapen eller plagg över det byn behöver väger så här mycket när det är långt till taket (steg 10.2.74)
  bensyl: 1, rock: 1, balte: 0.6, // rock: plaggen som värmer väger som rocken gånger sin värme mot rockens (plaggVikt)
  axelrem: 0.4, ryggsack: 0.5, barsele: 0.4, bagborr: 0.6, kalke: 0.6, slade: 0.6, vagn: 0.6, plog: 0.6, fackla: 0.4, talgljus: 0.3, boll: 0.3, slagtra: 0.3, mal: 0.3, trumma: 0.3, benflojt: 0.3, lyra: 0.3, bok: 0.3, // hur mycket varje sak väger när byn saknar alla den vill ha. Redskapen i ett arbete (ACTS.redskap) väger den tid de sparar (redskapVikt, steg 16.3.314), utom de som har en rad här för att de mest är något annat: facklan ger ljus
  varubord: 0.6, // ... varubordet när affärens rum saknar ett (steg 14.1.8)
  disk: 3, // ... disken när ett företags rum saknar en (steg 14.1.6): utan den säljer företaget ingenting
  slaktbank: 1, flatarbank: 0.6, scen: 0.3, // ... varje station när byn saknar den
  vapenstall: 0.4, rustningsstall: 0.3, // ... vapenstället och rustningsstället i hirdhuset (steg 15.5.3)
  docka: 0.6, bagmal: 0.4, // ... träningsdockan och bågmålet, gånger byns lust att träna (steg 15.5.1, trana.ts)
  grill: 0.8, // ... grillställningen (steg 2.8.1)
  tork: 0.6, // ... torkställningen (steg 2.8.2)
  brasa: 1, // ... en brasa när fyra eller fler sover långt från elden (steg 2.9.1, brasor.ts)
  latrin: 0.4, // ... latrinen när byn inte har en som inte är nästan full (steg 2.7.2; 0,8 före fasens Balans 12.6: den gick före det mesta)
  halmbadd: 1.5, // ... halmbäddarna när alla saknar en, under tak eller ute (steg 10.2.48: sängarna kommer fort)
  skinnfall: 0.5, // ... skinnfällarna när alla halmbäddar saknar en
  ylletacke: 0.5, kudde: 0.3, // ... ylletäckena och kuddarna när alla bäddar saknar en (steg 13.3.1)
  bord: 0.5, bord2: 0.5, bord3: 0.5, // ... borden när ingen har en plats vid ett bord (steg 2.2.15)
  hylla: 0.4, kista: 0.3, stall: 0.3, bokhylla: 0.3, // ... förvaringen när golvet i lagren är fullt av högar och redskap (steg 2.3.6)
  lerkruka: 0.3, naverask: 0.3, nal: 0.4, krycka: 0.6, traben: 0.6, krok: 0.5, ogonlapp: 0.2, matta: 0.2, // ... pyntet när alla vuxna som sover inne saknar ett (steg 4.3.4, pynt.ts)
  skinndorr: 0.6, // ... skinndörrarna när alla hus där man bor eller umgås har en öppen dörröppning (steg 2.2.16)
  tradorr: 0.6, // ... trädörrarna när alla sådana hus saknar en (steg 3.7.21)
  tillverka: 0.35, // ... det som görs vid stationerna, när byn vill ha mer av det (tillverka.ts)
  stenhuggarplats: 0.4, klyvplats: 0.4, ortkok: 0.3, snickarbank: 0.4, garvning: 0.3, vavstol: 0.3, harden: 0.5, snara: 0.5, bur: 0.4, grop: 0.4,
  mjarde: 0.7, fangstbank: 0.5, // ... mjärdarna och fångstbänken (steg 7.4.1 och 7.4.2)
  rep: 0.5, // ... repet när förrådet är tomt
  naver: 0.5, // ... nävern när projekten saknar den, som repet (steg 16.3.54)
  virke: 0.8, // ... virket när förrådet saknar det byn vill bygga av (steg 4.5.5.2)
  stubbe: 1, // ... att gräva bort stubbarna där något ska byggas och i gångstråken (steg 6.5.7 och 16.3.278, skog.ts)
  plantera: 0.6, // ... att flytta plantor när de närmaste träden att fälla står långt bort (steg 6.5.2, skogsvard.ts)
  dorrpost: 0.3, gavel: 0.3, // snideriet (steg 16.3.19)
  pryda: 0.3, // prydnaderna på huset (steg 16.3.20, prydnad.ts)
  mala: 0.3, // målade väggar där rummet är enklare än man väntat sig (steg 16.3.18, malning.ts)
  byggsten: 0.5, // ... byggstenen när Byggplanen planerat något av sten (steg 10.10.5, byggsten.ts)
  lera: 0.5, // ... leran när förrådet saknar den byn gör av med (steg 9.4.10, lera.ts)
  stationFlytt: 0.4, // ... att flytta en station ute närmare dem som använder den (steg 9.4.8, stationer.ts)
  rojning: 1, // ... att fälla träden på en lagerplats eller ett fält i skogen (steg 3.6.9)
  ljus: 0.4, // ... att ställa fram ett talgljus på ett bord eller en hylla inne (steg 6.3.8, ljus.ts)
  uppsatt: 0.4, // ... att sätta upp en fackla där folk ofta är vakna i mörker (steg 6.3.7, ljus.ts)
  kubbe: 0.4, // ... att hugga en kubbe där folk ofta står vid elden utan sittplats (steg 16.1.139, ljus.ts)
  hage: 1, ang: 1, // ... hagen och ängen åt betesdjuren (steg 10.2.36)
  falt: 1, // ... arbetet på fälten när ett fält har arbete att göra, eller någon som kan odla har frön men inget fält (steg 2.10.3)
  minKostnad: 0.25, // kostnaden räknas aldrig under så här många arbetstimmar
  spel: 0.05, // det som står på spel (spel i ProjektDef, steg 15.1.165) väger så här mycket per silver
  vapenHot: 20, // det som står på spel med ett vapen vid fullt hot, i silver (vapenSpel, steg 16.3.419): gånger spel väger det då som en rustning
  tidVarde: 0.4, // ett redskap väger så här mycket per arbetstimme om dygnet som det sparar (redskapVikt, steg 16.3.314)
  startTim: 2, // timmarna om dygnet i ett arbete innan byn mätt några alls: då räknas det slitna redskapets nytta med dem (underhallVarde, steg 16.3.650)
});
// värdet av ett arbete (steg 16.3.650): nyttan det ger delat med det det kostar i arbete och material. Projekten, underhållet, husen
// som byggs ut och påfyllningen av förråden räknas alla med det, så att talen går att jämföra
export const vardePerKostnad = (nytta: number, kostnad: number) => nytta / Math.max(PROJEKT_TAL.minKostnad, kostnad);
// det kostar att tömma en plats (steg 16.3.686): tiden för alla träd, buskar eller stubbar som står kvar där. minKostnad gäller vart och
// ett av dem, så att tio träd kostar tio gånger så mycket som ett, hur fort ett än går
const platsKostnad = (q: PlatsKvar) => Math.max(1, q.n) * Math.max(PROJEKT_TAL.minKostnad, q.tim * ARBETE);
// vikten för projektet k i PROJEKT_TAL, eller annars om det inte har en egen rad
const viktAv = (k: string, annars: number) => (PROJEKT_TAL as Record<string, number>)[k] ?? annars;
// det ett recept kostar: materialets värde och arbetstiden (varde.ts). Ett av eller räknas med det första, som värdet (ettAv, steg 16.3.163)
export const receptKostnad = (d: { av?: Record<string, number>; eller?: Eller; min: number }) => varuVarde(ettAv(d), d.min / 60 * ARBETE);

// projektet k som uppgift, om p kan göra det nu (steg 6.2.17): ett redskap görs bara så, i arbetet som behöver det
// (withTools i val.ts), på Förbättra eller som pyssel på fritiden. undefined annars
export function projektNu(s: State, p: Person, k: string, f: ProjektFara): Uppgift | undefined {
  const d = PROJEKT[k];
  return d?.kan(s, p, f) ? d.uppgift(s, p) : undefined;
}
// det p gör: handlingen, texten, hur många minuter (annars valets vanliga), slaget (task.tool) och platsen
export interface Uppgift { act: Act; text: string; min?: number; tool?: string; spot?: { x: number; y: number }; sok?: true; ref?: number } // sok: letar vid stenarna, ref: fältet (odling.ts)
// det som gör att något inte görs just nu: kyla = kylan är en fara, gras = hö som sparas till värmen (dangers i val.ts)
export interface ProjektFara { kyla: boolean; gras: number }
export interface ProjektDef {
  namn: string; vikt: number;
  skal?: string; // skälet när namnet är en handling eller inte passar efter "Byn saknar" (steg 12.1.50): "Stubbar står i vägen för ett bygge"
  vapen?: true; // ett vapen, en sköld eller en rustning (Vapenandelen, steg 15.4.2)
  arver?: string; // det projektet gör (tyget, plankorna): vikten är den största av vikt och vikten hos projekten som saknar det (projektSaknar, steg 16.3.314)
  sparar?: readonly string[]; // redskapen projektet gör, som används i ett arbete (ACTS.redskap): vikten är den tid det bästa av dem sparar (redskapVikt, steg 16.3.314), i stället för vikt
  station?: true; // en station eller möbel (Byggordningen, steg 15.4.7)
  motKyla?: true; // skyddar mot kylan (plaggen som värmer, steg 10.2.71): väger mer ju kallare det är, och kylan som fara stoppar det inte
  brist(s: State): number; kostnad(s: State): number;
  kvar?(s: State, p?: Person): { av: Record<string, number>; min: number } | undefined; // det som är kvar av ett påbörjat projekt (steg 15.1.218): bara det kostar
  egen?(s: State, fam: readonly Person[], p?: Person): number; // hur mycket p och familjen saknar det (0 till 1, steg 6.1.16)
  kan(s: State, p: Person, f: ProjektFara): boolean;
  recept?(s: State, p: Person, f: ProjektFara): Recept | undefined; // receptet när bara materialet eller redskapet fattas (steg 6.2.19)
  material?: (k: string) => boolean; // sakerna som går åt i arbetet när projektet inte har något recept (fröna på fältet): de är värda det arbetet är värt (sakensVarde)
  // materialet som går åt när p börjar nu, för de projekt med egen vars recept säger något annat (steg 16.3.452): redskapen görs också
  // över byns buffert, och det som redan lagts ner i en påbörjad sak tas inte igen. Annars receptets material
  tar?(s: State, p: Person): Record<string, number> | undefined;
  uppgift(s: State, p: Person): Uppgift | undefined;
  // det som görs vid en station (steg 12.1.212): handlingen som gör det, minuterna för en omgång och hur många omgångar som
  // saknas; slöjdbänkens kö (koKrok.vid) räknar omgångarna gånger minuterna
  ko?: { act: Act; min: number; saknas(s: State): number };
  // arbetet i projektet (steg 13.9.8): handlingen, saken och minuterna. Den skicklige ser mer värde per egen timme (personVarde)
  arbete?: { act: Act; k?: string; min: number };
  // det som står på spel (steg 15.1.165): värdet i silver av det som hänger på projektet (djuren som törstar, höet som fattas till
  // vintern). Projektet ärver det som vikt, gånger PROJEKT_TAL.spel, på samma väg som det ärver värde och brist av materialet
  spel?(s: State): number;
  antal?: number; // så många av saken projektets kostnad ger (en utan fältet)
  // det sista ledet (steg 16.3.496): det projektet redan gjort som väntar på ett led till innan det är färdigt (den torra krukan som
  // ska brännas). Det har projektets vikt som en ny, men bristen (och det egna) räknar de färdiga och de som någon redan gör det sista ledet på, och det kostar bara tiden som är kvar (sistaVarde)
  sista?(s: State, p: Person, fam: readonly Person[]): { u: Uppgift; brist: number; egen: number } | undefined;
  kar?(s: State): KarArbete | undefined; // den behållare som fattas (slaget, och vätskan när också andra slag duger) när allt annat till projektet finns och ingen är ledig (steg 16.3.209): projektet saknar den i projektSaknar
  vantar?(s: State): Record<string, number>; // det de påbörjade väntar på, vem som än bygger vidare (steg 16.3.92): projektets brist i projektSaknar, ingen buffert
  // det projektet ger till ett material med en buffert (steg 16.3.160): materialet k, handlingarna som ger det, hur mycket var och en
  // som gör det bär hem när hen är klar (en om per saknas) och det som ligger på väg utanför förrådet (ligger: de fällda stammarna,
  // utom dem som tas). Det de andra redan är på väg att skaffa räknas bort från bristen (paVagDel), för alla sådana projekt lika
  ger?: { k: Materialslag; acts: readonly Act[]; per?(s: State, q: Person): number; ligger?(s: State, tas: ReadonlySet<number>): number };
}
// den del av bristen (0 till 1) som de andra (inte p) som redan skaffar projektets material fyller när de är klara (steg 12.1.53,
// 16.3.160): det de bär hem och det som ligger på väg, mot materialets buffert. Räknas varje gång, inte en gång i timmen som bristen
export function paVagDel(s: State, d: ProjektDef, p?: Person) {
  const g = d.ger, n = g ? materialBuffert(s, g.k) : 0;
  if (!g || !(n > 0)) return 0;
  let v = 0; const tas = new Set<number>();
  for (const q of living(s)) if (q !== p && q.task && g.acts.includes(q.task.act)) { v += g.per ? g.per(s, q) : 1; if (q.task.ref !== undefined) tas.add(q.task.ref); }
  return (v + (g.ligger?.(s, tas) ?? 0)) / n;
}

// så många näver byns projekt saknar (projektSaknar, en gång i timmen, steg 16.3.54). Nävern täljs tills förrådet har så många, och
// minst en när ett projekt väntar på den (arv)
const naverVill = (s: State) => s.projektSaknar?.naver?.beh ?? 0;
// ett redskap i gruppen g: bristen är hur stor del av det byn vill ha som saknas
const NAMN: Record<string, string> = { kniv: 'Kniv', yxa: 'Yxa', spjut: 'Spjut', metspo: 'Metspö', korg: 'Korg', ...Object.fromEntries(PLAGG_LIST.map(pl => [pl, PLAGG[pl].namn])) };
// vikten: ett plagg som värmer väger efter hur mycket det värmer, mätt mot rocken (steg B.72): barnens dräkt, som klär både
// kroppen och benen, väger mer än mössan och snöskorna. Det andra efter sin rad i PROJEKT_TAL
const plaggVikt = (g: string) => { const pl = (PLAGG as Record<string, { varme?: number } | undefined>)[g]; return pl?.varme ? PROJEKT_TAL.rock * pl.varme / PLAGG.rock.varme : viktAv(g, 1); };
// det som står på spel med vapnet k, i silver (steg 16.3.419): värdet växer med hotet mot byn (hotNu), utöver den tid det sparar i
// ett arbete, så att en hotad by vill ha vapen också när den inte jagar. Det är byn som står på spel och inte vapnet, så värdet är
// lika för alla vapen, och det som kostar minst arbete görs först. undefined för det som inget vapen är
export const vapenSpel = (k: string) => arVapen(k) ? (s: State) => PROJEKT_TAL.vapenHot * hotNu(s) : undefined;
const redskap = (g: string): ProjektDef => {
  const k = GORS[g].reduce((a, b) => grundvarde(b) < grundvarde(a) ? b : a); // det billigaste slaget räknas i kostnaden
  return {
    // ett plagg som klär en kroppsdel som annars är naken väger också för tanken det tar bort (KLADER.humorVarde, steg 10.2.72)
    // en grupp där allt används i ett arbete (ACTS.redskap) väger den tid det sparar (steg 16.3.314); en grupp med saker som också
    // är något annat (lerkrukorna är pynt och kärl, facklan ljus) väger sin rad i PROJEKT_TAL
    sparar: !(g in PROJEKT_TAL) && GORS[g].every(j => actsOf(j).length) ? GORS[g] : undefined,
    namn: NAMN[g] ?? SAKER[GORS[g][0]]!.namn, vikt: plaggVikt(g) * (NAKEN_PLATS[(PLAGG as Record<string, { plats?: string }>)[g]?.plats ?? ''] ? 1 - KLADER.humorVarde * KLADER.nakenDel : 1), ...(plaggVarmer(g) ? { motKyla: true as const } : {}), ...(GORS[g].some(arVapen) ? { vapen: true as const, spel: vapenSpel(k) } : {}), // de svala plaggen skyddar inte mot kylan (steg 12.1.34)
    // under bufferten: hur stor del som saknas. Över den, upp till taket (steg 10.2.74): ett till är värt mindre ju närmare taket,
    // och det som kan ersättas av ett bättre är också värt något; vägs med poäng mot att fylla förråden
    // fattas ett visst slag (vinet väntar på en stor kruka) väger det slagets brist, hur många andra slag byn än har (steg 16.3.445)
    brist: s => {
      const v = villAv(s, g), har = harAv(s, g);
      if (v <= 0) return 0;
      const slag = slagBristNu(s, g);
      if (har < v) return Math.max(clamp((v - har) / v, 0, 1), slag);
      const tak = takAv(s, g); // taket gäller också det som ersätter ett sämre: det sämre finns kvar tills det slits ut
      // det som väntar på sitt sista led (den råa krukan) täcker bristen, men inget görs utöver den förrän de färdiga räcker (steg 16.3.496)
      if (har >= tak || tingOf(s).reduce((n, t) => n + (gruppOf(t.k) === g && t.ler === undefined && tingNas(s, t) ? 1 : 0), 0) < v) return slag;
      return Math.max(slag, PROJEKT_TAL.overBuffert * Math.min(1, (tak > v ? (tak - har) / (tak - v) : 0) + utbytbara(s, g) / v));
    },
    ko: { act: g as Act, get min() { return (RECEPT as Record<string, { min?: number } | undefined>)[g]?.min ?? 0; }, saknas: s => Math.max(0, Math.ceil(villAv(s, g) - harAv(s, g) - 1e-9)) },
    // ingen i familjen äger ett. Ett ämbetes plagg (ambete i PLAGG) är byns: ingen familj saknar ett eget, som med banret (steg 16.3.512)
    egen: (s, fam) => villAv(s, g) > 0 && !GORS[g].every(k => SAKER[k]?.klad?.ambete) && !tingOf(s).some(t => t.agare !== undefined && GORS[g].includes(t.k) && fam.some(q => q.id === t.agare)) ? 1 : 0,
    sista: GORS[g].some(formasAvLera) ? (s, p, fam) => {
      const v = krukaBrannaVal(s, p, g);
      return v && { u: krukaBrannUppgift(v.t), brist: krukaBrannBrist(s, v.t, p), egen: v.t.agare === p.id && villAv(s, g) > 0 && !tingOf(s).some(t => brandEllerPaVag(s, t, p) && t.agare !== undefined && GORS[g].includes(t.k) && fam.some(q => q.id === t.agare)) ? 1 : 0 };
    } : undefined,
    kostnad: () => grundvarde(k),
    arbete: { act: g as Act, k, min: minOf(k) },
    kan: (s, p, f) => wantsTool(s, p, g, f.gras),
    recept: (s, p) => receptTill(s, p, g),
    tar: (s, p) => tasTill(s, p, g),
    uppgift: (s, p) => { const m = makeTask(s, p, g); return { act: m.act, text: m.text, min: m.min, tool: m.tool }; },
  };
};
// en station av sorten k: bristen är 1 så länge byn inte har en färdig. Halmbäddarna (det byn kan ha flera av, steg 2.2.5):
// hur stor del av byn som sover under tak utan en bädd. Borden (steg 2.2.15): hur stor del av byn som saknar en plats vid ett
// bord, för den storlek som ska byggas
const station = (k: StationSlag): ProjektDef => {
  const d: StationDef = STATIONER[k];
  return {
    namn: d.namn, vikt: viktAv(k, d.smak ? viktAv(d.smak, 1) : 1), // alla mattor väger som en (steg 10.7.6)
    station: true, // Byggordningen (steg 15.4.7)
    // familjens företag saknar sin disk eller sitt varubord (steg 14.1.6, 14.1.8): det är ägarens egen förtjänst som står på spel
    // någon i familjen sover under tak utan en bädd, eller p vill ha en egen kista (steg 2.10.18): den byggs också som pyssel på fritiden
    egen: d.disk ? (s, fam) => foretagBord.diskEgen(s, fam) : d.vara ? (s, fam) => foretagBord.varuEgen(s, fam) : d.sover && !d.ersatter ? (s, fam) => Math.max(utanEgenBadd(s, fam), foretagBord.baddEgen(s, fam)) : d.fahus ? (s, fam) => foretagBord.krubbaEgen(s, fam) : d.forvar?.privat ? (s, _fam, p) => p && villKista(s, p) ? 1 : 0 : d.golv ? (s, _fam, p) => p && mattaVal(s, p) === k && mattaEgen(s, p) ? mattaLust(s, p) : 0 : undefined, // mattan till familjens hus är familjens brist (steg 16.3.3)
    brist: s => stationBrist(s, k), // bufferten står i forradsmal.ts (steg 6.2.17)
    kostnad: () => receptKostnad(d),
    kvar: (s, p) => stationKvar(s, k, p), // det som redan lagts ner i en påbörjad station kostar inget mer (steg 15.1.218)
    vantar: d.tro || d.brasa ? undefined : s => stationVantar(s, k), // trons möbler byggs av kyrkans material och brasans stenar letas för sig, som i receptStation
    arbete: { act: 'station', k, min: d.min },
    kan: (s, p) => kanBygga(s, p, k),
    recept: (s, p) => receptStation(s, p, k),
    tar: (s, p) => { const av = receptStation(s, p, k)?.av, kvar = stationKvar(s, k, p)?.av; return av && kvar ? Object.fromEntries(Object.entries(av).map(([m, n]) => [m, Math.min(n, kvar[m] ?? 0)])) : av; }, // det som redan ligger vid bygget tas inte igen
    uppgift: (s, p) => { const t = halvbyggd(s, k, p); if (t && harHinder(s, t)) return hinderUppgift(s, p, t); const sp = stationSpot(s, k, p); return sp ? { act: 'station', text: d.bygger, min: d.min, tool: k, spot: sp } : undefined; },
  };
};
// ett tillbehör av sorten k (steg 2.2.14): bristen är hur stor del av stationerna det hör till som saknar det
const tillbehor = (k: TillbehorSlag): ProjektDef => {
  const d: TillbehorDef = TILLBEHOR[k];
  return {
    namn: d.namn, vikt: viktAv(k, 1),
    brist: s => { const n = tillbehorStationer(s, k).length; return n ? utanTillbehor(s, k).length / n : 0; },
    kostnad: () => receptKostnad(d),
    kan: (s, p) => kanGoraTillbehor(s, p, k),
    recept: (s, p) => receptTillbehor(s, p, k),
    egen: (s, fam) => egnaUtanTillbehor(s, k, fam).length ? 1 : 0, // någon i familjen sover i en bädd utan det (steg 16.3.552): görs också som pyssel, som den egna bädden
    uppgift: s => { const sp = tillbehorSpot(s, k); return sp ? { act: 'tillbehor', text: d.gor, min: d.min, tool: k, spot: sp } : undefined; },
  };
};
// en dörr av sorten k (steg 2.2.16): bristen är hur stor del av öppningarna i husen där man bor eller umgås som saknar den
const dorr = (k: DorrSlag): ProjektDef => {
  const d: DorrDef = DORRAR[k];
  return {
    namn: d.namn, vikt: viktAv(k, 1),
    brist: s => { const n = dorrOppningar(s).length; return n ? utanDorr(s, k).length / n : 0; },
    kostnad: () => receptKostnad(d),
    kan: (s, p) => kanHangaDorr(s, p, k),
    recept: (s, p) => receptDorr(s, p, k),
    uppgift: s => { const sp = dorrSpot(s, k); return sp ? { act: 'dorr', text: d.gor, min: d.min, tool: k, spot: sp } : undefined; },
  };
};
// det som görs av material vid en station (TILLVERKA, tillverka.ts): bristen är hur mycket av det byn vill ha som saknas
// handlingarna i TILLVERKA som ger materialet m (steg 16.3.160)
const gerActs = (m: string): Act[] => TILLVERKA_LIST.filter(j => TILLVERKA[j].ger === m).map(j => TILLVERKA[j].act);
// så många minuter tar arbetet d för p nu: receptets tid med stationen, redskapet där (sågen vid klyvplatsen, steg 12.5.1) och
// skickligheten (steg 13.9.8)
export const tillverkMin = (s: State, p: Person, d: TillverkDef) => { const t = stationFor(s, d.act); return d.min / (t && stationDef(t.k)?.fart?.[d.act] || 1) / (redskapVidAct(s, d.act)?.fart ?? 1) / kunnaFart(s, p, d.act, d.ger); };
const tillverk = (k: string): ProjektDef => {
  const d = TILLVERKA[k];
  // tjäran, salvan och limmet räknas i sina behållare och behöver en ledig som passar (steg 9.4.14, vatskor.ts)
  // det som sjuder eller syras i krukorna räknas med (steg 13.6.2)
  const antal = (s: State) => (ar_vatska(d.ger) ? vatskaAv(s, d.ger) : amountOf(s, d.ger)) + (d.sjud || d.syr ? tingOf(s).reduce((n, t) => n + (t.kok?.r === d.ger && !t.kok.klar ? t.kok.n : 0), 0) : 0),
    ledig = (s: State, p?: Person) => !d.kruka || !!karSomBlirLedig(s, d.kruka, d.vatska?.v, d.vatska?.n, p) /* krukan till osten och det syrade (steg 12.4.7) */, kar = (s: State, p?: Person) => ledig(s, p) && (!ar_vatska(d.ger) || !!ledigFor(s, d.ger, p));
  // så många byn vill ha: det som följer förbrukningen (salvan, tjäran, limmet, tvålen; MATERIALMAL, steg 10.2.12) efter den, det andra efter raden
  const vill = (s: State) => tillverkVill(s, d);
  // det som kokas vid en eld när byn inte har stationen: elden ska brinna arbetet och sjudandet ut (ELDARBETEN i eld.ts)
  if (d.eld) ELDARBETEN[d.act] = { eld: (s, p) => stationFor(s, d.act) ? undefined : narmasteEld(s, p), tim: () => (d.min + (d.sjud ?? 0)) / 60 };
  const har = (s: State, p: Person) => knows(p, d.tek) && kanGoras(s, d.act, p) && eldForst(s, p, d.act).ok && eldKan(s, p, stationFor(s, d.act, p)) /* örtkökets eld (steg 10.2.85) */ && (!d.vatten || harReceptVatten(s)) && (!d.vatska || vatskaAv(s, d.vatska.v as VatskaId) >= d.vatska.n);
  const verktyg = (s: State, p: Person) => !d.verktyg || freeTools(s, p, d.verktyg) > 0 || !!verktygVid(s, d.act, d.verktyg);
  // materialet p kan få, eller när det inte räcker till något av det som duger (eller, farg): det första som duger, så att det hämtas (steg 16.3.239)
  const behover = (s: State, p: Person) => tillverkAv(d, q => getable(s, p, q), s) ?? tillverkAv(d, () => Infinity, s);
  // allt till arbetet finns, utom att behållaren kanske är upptagen. Utsädet sparas (steg 9.6.22)
  const utomKar = (s: State, p: Person) => { const av = har(s, p) && verktyg(s, p) && (antal(s) < vill(s) || foretagBrist(s, agareFor(p), [d.ger]) > 0) ? tillverkAv(d, q => getable(s, p, q) - utsadeKrok.av(s, q), s) : undefined; return !!av && Object.entries(av).every(([q, n]) => getable(s, p, q) - utsadeKrok.av(s, q) >= n); };
  const karSlag: KarArbete | undefined = d.kruka ? { k: d.kruka, n: 1 } : ar_vatska(d.ger) ? { k: slagFor(d.ger, d.n), n: 1, v: d.ger } : undefined;
  if (ar_vatska(d.ger)) VATSKEMAL[d.ger] = { per: d.n, vill: s => living(s).some(p => knows(p, d.tek)) ? vill(s) : 0 }; // krukorna till vätskan (steg 16.3.209)
  const { eller } = d; // när inget av materialen som duger lika bra finns har byn bruk för vart och ett (steg 16.3.459), som slagen i redskap.ts
  if (eller) for (const q of eller.av) nyttVarubruk(q, s => antal(s) < vill(s) && eller.av.every(x => amountOf(s, x) < eller.n) && living(s).some(p => har(s, p)) ? eller.n : 0);
  return {
    namn: SAKER[d.ger]?.namn ?? (ar_vatska(d.ger) ? VATSKOR[d.ger].namn : d.ger), vikt: PROJEKT_TAL.tillverka, arver: d.ger, // teet är bara en vätska (steg 9.5.8)
    brist: s => { const v = vill(s); return v > 0 ? clamp(1 - antal(s) / v, 0, 1) : 0; },
    arbete: { act: d.act, min: d.min }, antal: d.n,
    ko: { act: d.act, min: d.min, saknas: s => Math.max(0, Math.ceil((vill(s) - antal(s)) / d.n - 1e-9)) }, // omgångar om n
    // det som kokas eller skärs till ett material med en buffert (salvan, tjäran, remsorna ...): en omgång om n är på väg för var och
    // en som gör en handling i TILLVERKA som ger samma material (remsorna av skinn och av lin, steg 16.3.160)
    ger: arMaterial(d.ger) ? { k: d.ger, acts: gerActs(d.ger), per: (_s, q) => TILLVERKA_LIST.map(j => TILLVERKA[j]).find(e => e.act === q.task!.act && e.ger === d.ger)?.n ?? 0 } : undefined,
    kostnad: () => receptKostnad(d),
    kan: (s, p) => kar(s, p) && utomKar(s, p),
    // behållaren fattas när någon vuxen kan göra det nu så när som på den (steg 16.3.209)
    kar: karSlag === undefined ? undefined : s => !kar(s) && vill(s) > 0 && living(s).some(p => !p.gast && ageOf(p, s.now) >= ALDER.vuxen && utomKar(s, p)) ? karSlag : undefined,
    recept: (s, p) => { const av = har(s, p) && ledig(s, p) && (antal(s) < vill(s) || foretagBrist(s, agareFor(p), [d.ger]) > 0) ? behover(s, p) : undefined; return av ? { av, ...(verktyg(s, p) ? {} : { verktyg: d.verktyg }) } : undefined; },
    // i en station som går fortare (sländan i vävstolen, steg 7.7.9), med redskapet som ligger där
    uppgift: (s, p) => ({ act: d.act, text: d.text, min: tillverkMin(s, p, d), tool: d.verktyg && !verktygVid(s, d.act, d.verktyg) ? d.verktyg : undefined }),
  };
};
// en fälld stam, eller ett träd att fälla, som virket klyvs ur (utan att någon plats väljs, så ingen slump dras)
const virkeFinns = (s: State, p: Person) => finnsKlyvStam(s) || finnsTrad(s, fellingTiles(s, p), p);
export const PROJEKT: Record<string, ProjektDef> = {
  ...Object.fromEntries(TILLVERKA_LIST.map(k => [k, tillverk(k)])),
  ...Object.fromEntries(Object.keys(GORS).map(g => [g, redskap(g)])),
  ...Object.fromEntries(STATION_LIST.filter(k => !(STATIONER[k] as StationDef).vrak).map(k => [k, station(k)])), // ett vrak (grundarnas trasiga vagn) byggs inte, och dess namn är redskapets (vagnen, steg 13.7.3)
  ...Object.fromEntries(TILLBEHOR_LIST.map(k => [k, tillbehor(k)])),
  ...Object.fromEntries(DORR_LIST.map(k => [k, dorr(k)])),
  // fällorna (steg 7.4.2, 7.5.10 och 7.5.11): görs vid fångstbänken och sätts ut. Byn vill ha några för varje den som fångar, och
  // en ny görs bara när de som är ute och de som ligger färdiga i förrådet inte räcker (steg 16.3.195)
  ...Object.fromEntries(Object.keys(FALLOR).map(k => [k, ((): ProjektDef => {
    const r = RECEPT[k as keyof typeof RECEPT] as { av: Record<string, number>; min: number };
    // fångstgropen (steg 10.2.84) grävs med benspaden där viltet går, och den som gräver behöver en plats i skogen
    const grav = FALLOR[k].gravs, kan = (s: State, p: Person) => knows(p, k) && fallorUte(s, k) + ledigaRedskap(s, p, k) < mjardarVill(s) && kanGoras(s, k as Act, p)
      && (!grav || (freeTools(s, p, 'benspade') > 0 && !!fallPlats(s, p, k)));
    return {
      namn: SAKER[k]!.namn, vikt: viktAv(k, 0.5),
      brist: s => { const v = mjardarVill(s); return v > 0 ? clamp((v - fallorUte(s, k) - fallorHemma(s, k)) / v, 0, 1) : 0; },
      ko: { act: k as Act, min: r.min, saknas: s => Math.max(0, mjardarVill(s) - fallorUte(s, k) - fallorHemma(s, k)) }, // fällorna som saknas, vid fångstbänken (steg 16.3.159)
      kostnad: () => receptKostnad(r),
      arbete: { act: k as Act, min: r.min },
      kan: (s, p) => kan(s, p) && Object.entries(r.av).every(([q, n]) => getable(s, p, q) >= n),
      recept: (s, p) => kan(s, p) ? { av: r.av } : undefined,
      uppgift: (s, p) => {
        const min = r.min / kunnaFart(s, p, k as Act); // skickligheten (steg 16.3.227), med samma nivå som kvaliteten (KLAR i steg.ts)
        if (!grav) return { act: k as Act, text: `${ACTS[k as Act].namn}.`, min };
        const at = fallPlats(s, p, k);
        return at && { act: k as Act, text: `${ACTS[k as Act].namn} i skogen, där viltet går.`, min, tool: 'benspade', spot: { x: at.x + 0.5, y: at.y + 0.5 } };
      },
    };
  })()])),
  // en färdig fälla som ligger i förrådet (burits hem efter tornadon, köpts) sätts ut när byn vill ha fler ute (steg 16.3.195). Den
  // väger som fällan, kostar bara arbetet att sätta ut den, och tas som andra redskap: sin egen, byns, sist lånad
  ...Object.fromEntries(Object.keys(FALLOR).filter(isTool).map(k => [`ut_${k}`, ((): ProjektDef => ({
    namn: FALLOR[k].namn, vikt: viktAv(k, 0.5), skal: `${FALLOR[k].namnDen} ligger i förrådet och fångar inget`,
    brist: s => { const v = mjardarVill(s); return v > 0 ? clamp(Math.min(fallorHemma(s, k), v - fallorUte(s, k)) / v, 0, 1) : 0; },
    kostnad: () => MJARDE.sattMin / 60 * ARBETE,
    arbete: { act: 'satt_falla', min: MJARDE.sattMin },
    kan: (s, p) => knows(p, k) && fallorHemma(s, k) > 0 && fallorUte(s, k) < mjardarVill(s) && ledigaRedskap(s, p, k) > 0,
    uppgift: (s, p) => { const at = fallPlats(s, p, k); return at && { act: 'satt_falla', text: `Sätter ut ${FALLOR[k].namnDen.toLowerCase()} igen.`, min: MJARDE.sattMin, tool: k, spot: { x: at.x + 0.5, y: at.y + 0.5 } }; },
  }))()])),
  rep: {
    namn: SAKER.rep!.namn, vikt: PROJEKT_TAL.rep,
    brist: s => { const v = villHaAv(s, 'rep'); return v > 0 ? clamp(1 - amountOf(s, 'rep') / v, 0, 1) : 0; }, // det projekten saknar (steg 13.8.4)
    kostnad: () => grundvarde('rep'),
    kan: (s, p) => wantsRope(s, p),
    recept: (s, p) => receptRep(s, p), // höet när det fattas (steg 16.3.239)
    ger: { k: 'rep', acts: ['tvinna'], per: (s, q) => Math.max(0, (q.task!.until - s.now) / HOUR * REP_TIMME * fartVid(s, q, 'tvinna')) }, // det som hinner tvinnas (steg 16.3.160)
    ko: { act: 'tvinna', min: SAKER.rep!.skaffa!.min!, saknas: s => Math.max(0, Math.ceil(villHaAv(s, 'rep') - amountOf(s, 'rep') - 1e-9)) },
    uppgift: () => ({ act: 'tvinna', text: 'Tvinnar rep av hö.' }),
  },
  // nävern (steg 16.3.54): täljs ur en ved med kniven eller yxan (RECEPT.naver), som repet när projekten saknar den (projektSaknar:
  // facklan och näveraskan). Saknas nävern till ett projekt hämtas den genom arv, som annat material
  naver: {
    namn: SAKER.naver!.namn, vikt: PROJEKT_TAL.naver,
    brist: s => { const v = naverVill(s); return v > 0 ? clamp(1 - amountOf(s, 'naver') / v, 0, 1) : 0; },
    kostnad: () => grundvarde('naver'),
    arbete: { act: 'talja', k: 'naver', min: SAKER.naver!.skaffa!.min! },
    kan: (s, p) => fattasAv(s, agareFor(p), 'naver', Math.max(1, naverVill(s))) > 0 && !!naverVerktyg(s, p) && !saknatAv(s, p, SAKER.naver!.skaffa!.av!) && enTill(s, 'talja', p),
    recept: (s, p) => ({ av: SAKER.naver!.skaffa!.av!, ...(naverVerktyg(s, p) ? {} : { verktyg: Object.keys(SAKER.naver!.skaffa!.verktyg!)[0] }) }),
    uppgift: (s, p) => {
      const t = naverVerktyg(s, p);
      return t ? { act: 'talja', text: `Täljer näver ur en ved med ${SAKER.naver!.skaffa!.verktyg![t]}.`, min: SAKER.naver!.skaffa!.min! / kunnaFart(s, p, 'talja', 'naver') / redskapTal('talja', t).fart, tool: t } : undefined;
    },
  },
  // virket (steg 4.5.5.2): kluvet ur en fälld stam med yxa, när byn vill bygga en station, möbel eller dörr av virke
  virke: {
    namn: SAKER.virke!.namn, vikt: PROJEKT_TAL.virke,
    brist: s => { const n = materialBuffert(s, 'virke'); return n > 0 ? clamp(1 - amountOf(s, 'virke') / n, 0, 1) : 0; }, // bufferten i FORRADSMAL (steg 6.2.14)
    // det de som redan klyver bär hem (så mycket var och en orkar lyfta, minst ett), som en del av bufferten (steg 12.1.53), och virket
    // i de fällda stammarna som ligger i byn, lager på väg i förrådsmålet (steg 16.3.136); stammarna de andra redan klyver räknas en gång
    ger: { k: 'virke', acts: ['klyva'], per: (s, q) => Math.max(1, Math.floor(iBorda('virke', capacity(s, q)) + 1e-9)), ligger: (s, tas) => materialPaVag(s, 'virke', k => tas.has(k.id)) },
    kostnad: () => grundvarde('virke'),
    kan: (s, p) => freeTools(s, p, 'yxa') > 0 && virkeFinns(s, p),
    recept: (s, p) => virkeFinns(s, p) ? { av: {}, ...(freeTools(s, p, 'yxa') > 0 ? {} : { verktyg: 'yxa' }) } : undefined, // yxan när den fattas (steg 16.3.239)
    // finns ingen fälld stam fälls ett träd först (steg 6.2.19)
    uppgift: (s, p) => {
      const o = overHusUppgift(s, p);
      if (o) return o;
      const v = stamEllerTrad(s, p, 'klyva'); // stammen eller trädet som ger mest virke per timme (steg 16.3.293)
      if (v && 'stam' in v) { const k = v.stam; return { act: 'klyva', text: 'Klyver virke ur en fälld stam.', tool: 'yxa', spot: { x: k.x + 0.3, y: k.y + 0.2 }, ref: k.id }; }
      const t = v?.trad;
      return t && { act: 'falla', text: 'Fäller ett träd till virke.', min: fallTid(s, tileOf(t.x, t.y)) / 60000, tool: 'yxa', spot: t };
    },
  },
  // målade väggar (steg 16.3.18, malning.ts): en väggruta där rummets brist på finhet är störst, med 1 del målarfärg
  mala: {
    namn: 'Målade väggar', vikt: PROJEKT_TAL.mala, skal: 'Rummet är enklare än man väntat sig',
    brist: s => malaPlats(s)?.brist ?? 0,
    egen: (s, _fam, p) => p ? malaPlats(s, p, true)?.brist ?? 0 : 0, // familjens hus
    kostnad: () => grundvarde('malarfarg') + MALNING.min / 60 * ARBETE,
    kan: (s, p) => ageOf(p, s.now) >= ALDER.vuxen && vatskaAv(s, 'malarfarg') >= 1 && !!malaPlats(s, p) && enTill(s, 'mala', p),
    uppgift: (s, p) => { const m = malaPlats(s, p); return m && { act: 'mala', text: m.pryd ? 'Målar prydnaden på huset.' : 'Målar en vägg.', min: MALNING.min, spot: m.spot, ref: m.pryd ? -m.b.id : m.b.id }; }, // prydnaden har bitens id med minustecken (steg 16.3.21)
  },
  // prydnaderna på huset (steg 16.3.20, prydnad.ts): en snidad sak sätts upp där rummets brist på finhet är störst
  pryda: {
    namn: 'Prydnad på huset', vikt: PROJEKT_TAL.pryda, skal: 'Huset är enklare än man väntat sig',
    brist: s => prydPlats(s)?.brist ?? 0,
    egen: (s, _fam, p) => p ? prydPlats(s, p, true)?.brist ?? 0 : 0, // familjens hus
    kostnad: () => PRYDNAD.min / 60 * ARBETE,
    kan: (s, p) => ageOf(p, s.now) >= ALDER.vuxen && !!prydPlats(s, p) && enTill(s, 'pryda', p),
    uppgift: (s, p) => { const m = prydPlats(s, p); return m && { act: 'pryda', text: 'Sätter upp en snidad prydnad på huset.', min: PRYDNAD.min, spot: m.spot, ref: m.b.id }; },
  },
  // byggstenen (steg 10.10.5, byggsten.ts): bryts vid berget när Byggplanen planerat något av sten; det som ligger i högarna där räknas med
  byggsten: {
    namn: 'Byggsten', vikt: PROJEKT_TAL.byggsten,
    brist: s => { const n = materialBuffert(s, 'byggsten'); return n > 0 ? clamp(1 - (amountOf(s, 'byggsten') + (s.stackar ?? []).filter(q => q.k === 'byggsten' && garAttNa(s, q.x, q.y)).reduce((a, q) => a + q.n, 0)) / n, 0, 1) : 0; },
    kostnad: () => grundvarde('byggsten'),
    ger: { k: 'byggsten', acts: ['bryta'] }, // en sten per tur (stenBruten), steg 16.3.160
    kan: (s, p) => ageOf(p, s.now) >= ALDER.vuxen && knows(p, 'byggsten') && !!bergPlats(s),
    uppgift: (s, p) => { const at = bergPlats(s), h = freeOfKinds(s, p, ['jarnhacka']); return at && { act: 'bryta', text: h ? 'Bryter en byggsten med hackan vid berget.' : 'Bryter en byggsten vid berget.', min: BYGGSTEN.min / redskapTal('bryta', h).fart, tool: h, spot: at }; }, // med järnhackan tre gånger så fort (steg 12.5.4)
  },
  // leran (steg 9.4.10, lera.ts): en tur vid stranden när förrådet saknar den byn gör av med
  lera: {
    namn: 'Lera', vikt: PROJEKT_TAL.lera,
    brist: s => leraBrist(s),
    kostnad: () => grundvarde('lera') * LERA.perTur, antal: LERA.perTur,
    ger: { k: 'lera', acts: ['lera'], per: (s, q) => leraTur(s, q.task!, rivalFlit(q, q.task!.act)) }, // det turen ger (steg 16.3.160)
    kan: (s, p) => ageOf(p, s.now) >= ALDER.vuxen && (leraBrist(s) > 0 || foretagSaknar(s, agareFor(p), 'lera') > 0) && !!leraPlats(s),
    uppgift: (s, p) => { const at = leraPlats(s); return at && { act: 'lera', text: 'Gräver lera vid stranden.', min: LERA.max, tool: freeTools(s, p, 'benspade') > 0 ? 'benspade' : undefined, spot: at }; },
  },
  // en station eller möbel som ska stå någon annanstans bärs dit, eller plockas isär om den är för tung (steg 16.1.159, stationer.ts):
  // målen sätts av systemen som vill ha den där (FLYTTSKAL), och värdet är skälets. Kostnaden är bärandet, eller isärtagningen och
  // ett nytt bygge för en tung (steg 9.4.8)
  flytta: {
    namn: 'Flytta en station', vikt: PROJEKT_TAL.stationFlytt, skal: 'En station eller möbel står där den inte ska stå',
    brist: s => flyttBrist(s),
    kostnad: s => { const j = flyttStorst(s); const d = j && stationDef(j.k); return d && j!.isar ? (d.min / 2 + d.min) / 60 * ARBETE : 2 * STATION.lyftMin / 60 * ARBETE; },
    kan: (s, p) => ageOf(p, s.now) >= ALDER.vuxen && !p.gast && !!flyttJobb(s, p),
    uppgift: (s, p) => {
      const j = flyttJobb(s, p), d = j && stationDef(j.t.k);
      if (!j || !d) return undefined;
      const namn = bestamd(d.namn, d.ett)[1];
      return j.isar ? { act: 'taIsar', text: `Plockar isär ${namn}, eftersom ${d.ett ? 'det' : 'den'} ${FLYTTSKAL[j.t.isar!].text}.`, min: d.min / 2, spot: freeNear(s, vidStation(j.t).x, vidStation(j.t).y), ref: j.t.id }
        : { act: 'baraStation', text: `Bär ${namn}, eftersom ${d.ett ? 'det' : 'den'} ${FLYTTSKAL[j.t.flytt!.skal].text}.`, min: STATION.lyftMin, spot: freeNear(s, vidStation(j.t).x, vidStation(j.t).y), ref: j.t.id };
    },
  },

  // träden på en lagerplats eller ett fält i skogen fälls först (steg 3.6.9, skog.ts), med en yxa; de blir trä. Buskarna där ett hus
  // eller ett lager ska stå röjs med händerna (steg 16.3.202), före träden när de står mest i vägen
  rojning: {
    namn: 'Röjning', vikt: PROJEKT_TAL.rojning, skal: 'Träd eller buskar står där något ska stå',
    brist: s => rojKvar(s).b, // hur stor del som är kvar att röja (steg 12.1.174), också slyet i stråken (steg 13.8.16)
    kostnad: s => platsKostnad(rojKvar(s)),
    kan: (s, p) => freeTools(s, p, 'yxa') > 0 && !!rojSpot(s, p) || ageOf(p, s.now) >= ALDER.hjalper && !!slySpot(s, p),
    uppgift: (s, p) => {
      const o = freeTools(s, p, 'yxa') > 0 ? overHusUppgift(s, p) : undefined; if (o) return o;
      const b = slySpot(s, p), yxa = freeTools(s, p, 'yxa') > 0, t = !(b?.hinder && buskBrist(s) > rojBrist(s)) && (yxa ? varnaVikt(s, p, 'falla') > 0 : !b) ? rojSpot(s, p) : undefined; // utan yxa och utan sly väntar trädet på yxan (steg 16.3.458)
      if (t) return { act: 'falla', text: 'Fäller ett träd där byn ska ha lager, fält eller ett stråk.', min: fallTid(s, t.i) / 60000, tool: 'yxa', spot: { x: t.x, y: t.y } };
      // slyet röjs med händerna, på lika lång tid som en fältruta (steg 13.8.16)
      return b && { act: 'rojaSly', text: b.hinder ? 'Röjer en buske där något ska stå.' : 'Röjer sly som växer i ett gångstråk.', min: ODLING.rojaMin / kunnaFart(s, p, 'rojaSly'), spot: { x: b.x, y: b.y } };
    },
  },
  // stubbarna där något ska stå och i gångstråken grävs bort först (steg 6.5.7 och 16.3.278, skog.ts)
  stubbe: {
    namn: 'Gräva bort stubbar', vikt: PROJEKT_TAL.stubbe, skal: 'Stubbar står i vägen för ett bygge, ett lager, ett fält eller ett gångstråk',
    brist: s => stubbKvar(s).b, // bristen av det stubbarna står i vägen för: ett bygge, ett fält, en lagerplats (steg 16.3.171) eller ett gångstråk (steg 16.3.278)
    kostnad: s => platsKostnad(stubbKvar(s)),
    kan: (s, p) => !!stubbeSpot(s, p),
    uppgift: (s, p) => stubbeUppgift(s, p),
  },
  // skogsvården (steg 6.5.2, skogsvard.ts): en planta flyttas dit byn vill ha skog närmare
  plantera: {
    namn: 'Flytta plantor', vikt: PROJEKT_TAL.plantera, skal: 'Byn vill ha skogen närmare',
    brist: s => skogsvardBrist(s),
    kostnad: () => SKOGSVARD.gravMin / 60 * ARBETE,
    kan: (s, p) => kanPlantera(s, p),
    uppgift: (s, p) => planteraUppgift(s, p),
  },
  // en kubbe vid elden (steg 16.1.139): stationen kubbe, med bristen och platsen där folk brukar stå vid elden utan sittplats (kubbStalle i ljus.ts)
  kubbe: { ...station('kubbe'), skal: 'Folk står vid elden utan att kunna sitta' },
  // en uppsatt fackla (steg 6.3.7, ljus.ts): där folk ofta är vakna i mörker, med en av byns facklor
  uppsatt: {
    namn: 'Uppsatt fackla', vikt: PROJEKT_TAL.uppsatt, skal: 'Det är mörkt där folk är vakna',
    brist: s => morkStalle(s) ? 1 : 0,
    kostnad: () => grundvarde('fackla') + UPPSATT.min / 60 * ARBETE,
    kan: (s, p) => !!friFackla(s) && !!morkStalle(s) && enTill(s, 'uppsatt', p),
    uppgift: s => { const m = morkStalle(s); return m && { act: 'uppsatt', text: 'Sätter upp en fackla där byn ofta går i mörkret.', min: UPPSATT.min, spot: { x: m.x + 0.5, y: m.y + 0.5 } }; },
  },
  // ett talgljus på ett bord eller en hylla inne (steg 6.3.8, ljus.ts)
  ljus: {
    namn: 'Talgljus på bordet', vikt: PROJEKT_TAL.ljus, skal: 'Det är mörkt vid bordet',
    brist: s => ljusPlatser(s).length ? 1 : 0,
    kostnad: () => Math.min(...Object.keys(LJUSSORTER).map(grundvarde)) + LJUS.min / 60 * ARBETE,
    kan: (s, p) => !!friLjus(s) && ljusPlatser(s).length > 0 && enTill(s, 'ljus', p),
    uppgift: s => { const st = ljusPlatser(s)[0]; return st && { act: 'ljus', text: 'Ställer fram ett ljus inne.', min: LJUS.min, spot: { x: st.x + 0.5, y: st.y + 0.5 }, ref: st.id }; },
  },
  // en pall eller stol ställs vid bordet hemma i stället för stubben eller pallen (steg 12.4.4, mobler.ts)
  satta: {
    namn: 'Sittplats vid bordet', vikt: PROJEKT_TAL.ljus,
    brist: s => moblerKrok.sattaPlats(s) ? 1 : 0,
    kostnad: () => grundvarde('pall') + LJUS.fyllMin / 60 * ARBETE,
    kan: (s, p) => !!moblerKrok.sattaPlats(s) && enTill(s, 'satta', p),
    uppgift: s => { const v = moblerKrok.sattaPlats(s); return v && { act: 'satta', text: 'Ställer en sittplats vid bordet.', min: LJUS.fyllMin, spot: { x: v.x + 0.5, y: v.y + 0.5 }, ref: v.t.id }; },
  },
  // kol i fyrfatet när det är kallt och någon sover i rummet (steg 12.4.11, mobler.ts)
  fyrfat: {
    namn: 'Kol i fyrfatet', vikt: PROJEKT_TAL.ljus, skal: 'Det är kallt där någon sover',
    brist: s => moblerKrok.fyrfatKol(s) ? 1 : 0,
    kostnad: () => grundvarde('kol') + LJUS.fyllMin / 60 * ARBETE,
    kan: (s, p) => !!moblerKrok.fyrfatKol(s) && getable(s, p, 'kol') >= 1 && enTill(s, 'fyrfat', p),
    uppgift: s => { const t = moblerKrok.fyrfatKol(s); return t && { act: 'fyrfat', text: 'Lägger glödande kol i fyrfatet.', min: LJUS.fyllMin, spot: vidStation(t), ref: t.id }; },
  },
  // en tom oljelampa på ett bord eller en hylla fylls med brännolja (steg 12.4.2, ljus.ts)
  lampa: {
    namn: 'Olja i lampan', vikt: PROJEKT_TAL.ljus, skal: 'Lampan har ingen olja',
    brist: s => tommaLampor(s).length ? 1 : 0,
    kostnad: () => grundvarde('talg') + LJUS.fyllMin / 60 * ARBETE,
    kan: (s, p) => vatskaAv(s, 'brannolja') >= 1 && tommaLampor(s).length > 0 && enTill(s, 'fyll_lampa', p),
    uppgift: s => { const st = tommaLampor(s)[0]; return st && { act: 'fyll_lampa', text: 'Fyller oljelampan med brännolja.', min: LJUS.fyllMin, spot: { x: st.x + 0.5, y: st.y + 0.5 }, ref: st.id }; },
  },
  // fälten (steg 2.10.3, odling.ts): nästa steg på det egna fältet, eller att röja ett nytt
  falt: {
    namn: 'Fält', vikt: PROJEKT_TAL.falt,
    brist: s => faltBrist(s), material: k => utsadeKrok.ar(k),
    kostnad: () => varuVarde({ [GRODOR.rovor.fro]: ODLING.froPerRuta * ODLING.rutorPerMun }, (ODLING.beredaMin + ODLING.saMin) * ODLING.rutorPerMun / 60 * ARBETE), // ett fält för en person
    kan: (s, p) => !!faltUppgift(s, p),
    uppgift: (s, p) => { const u = faltUppgift(s, p); return u && { act: 'odla', text: u.text, min: u.min, tool: u.tool, spot: u.spot, ref: u.ref }; },
  },
  // hagen åt betesdjuren (steg 9.8.4 och 10.2.36, hage.ts): staketet runt den, eller att märka ut en ny så stor som djuren behöver
  hage: {
    namn: 'Hage', vikt: PROJEKT_TAL.hage,
    brist: s => hageBrist(s), material: k => k in RECEPT.staket.av,
    kostnad: () => varuVarde({ grenar: STAKET.grenar * 28 }, 28 * STAKET.min / 60 * ARBETE), // staketet runt en hage för några djur
    arbete: { act: 'hage', min: 28 * STAKET.min },
    kan: (s, p) => !!hageUppgift(s, p),
    uppgift: (s, p) => hageUppgift(s, p),
  },
  // slåtterängen (steg 9.8.9 och 10.2.36, slatter.ts): att märka ut den när ängarna ger för lite hö åt djuren
  ang: {
    namn: 'Slåtteräng', vikt: PROJEKT_TAL.ang,
    brist: s => angBrist(s),
    kostnad: () => VINTER.angMatMin / 60 * ARBETE + VINTER.ho * grundvarde('torrgras'),
    arbete: { act: 'ang', min: VINTER.angMatMin },
    kan: (s, p) => !!angUppgift(s, p),
    uppgift: (s, p) => angUppgift(s, p),
  },
};
// det som står på spel för projekten (steg 15.1.165, spel i ProjektDef): ett register efter projektets namn
export const SPEL: Record<string, (s: State) => number> = {
  vattenho: hoSpel, // djuren i hagarna utan vatten och ho, mer ju törstigare de är (vattenho.ts)
  skara: hoFattas, // höet som saknas till vintern när byn har en äng (slatter.ts)
};
for (const k in SPEL) if (PROJEKT[k]) PROJEKT[k].spel = SPEL[k];
// de färdiga fällorna byn behåller i förrådet: de som fattas ute, resten är över och säljs som andra redskap (steg 16.3.195)
for (const k of Object.keys(FALLOR).filter(isTool)) REDSKAPMAL[k] = s => Math.max(0, mjardarVill(s) - fallorUte(s, k));
export const PROJEKT_LIST = Object.keys(PROJEKT);
// recepten som väntar på en ledig behållare (steg 16.3.209): ett arbete per projekt
KARARBETEN.recept = s => PROJEKT_LIST.flatMap(k => { return PROJEKT[k].kar?.(s) ?? []; });
// arbetet som väntar vid stationen k (steg 12.1.150, koKrok i forradsmal.ts): för varje sak som görs där, bristen i projektet gånger
// receptets minuter. harKo: stationen har en kö när ett projekt görs där, när någon av handlingarna där har en rad i KO (stationfalt.ts)
// eller slaktar eller rensar en djurart (steg 16.3.521), alltså allt det vantarMin räknar. Utan kö finns inget mått på det som väntar
const MED_KO = new Map<string, boolean>();
koKrok.harKo = k => { let v = MED_KO.get(k); if (v === undefined) { const gor: readonly string[] = STATIONER[k].gor; MED_KO.set(k, v = PROJEKT_LIST.some(g => { const ko = PROJEKT[g].ko; return !!ko && gor.includes(ko.act); }) || gor.some(a => !!KO[a]) || DJURARTER.some(d => gor.includes(d.act))); } return v; };
// arbetet som väntar på handlingarna acts, i minuter. Stationerna frågar för det som görs där, redskapen för det de används till (arbTimmar)
// gar: bara det som går att göra (projektet, och arbetet med djuren), när frågan gäller ett redskap (koAv i arbetsvantan.ts)
export interface Gar { projekt: (k: string) => boolean; act: (act: string) => boolean }
function vantarMin(s: State, acts: readonly string[], gar?: Gar) {
  // för varje projekt som görs med handlingen (projektets ko, steg 12.1.212) de omgångar som saknas gånger minuterna, så att tjugo
  // rockar som fattas väger tjugo gånger mer än en
  let n = 0;
  for (const g of PROJEKT_LIST) {
    const ko = PROJEKT[g].ko;
    if (!ko || !acts.includes(ko.act) || !(bristNu(s, g) > 0) || gar && !gar.projekt(g)) continue; // också en brist som inte går att räkna (NaN) hoppas över
    n += ko.saknas(s) * ko.min;
  }
  // och djuren som väntar på att slaktas eller rensas där (DJUR i redskap.ts, steg 16.3.159): så många som ligger, delat med hur
  // många som hinns på en timme
  for (const art of DJURARTER) if (acts.includes(art.act) && (!gar || gar.act(art.act))) n += djurKvar(s, art) / art.timme * 60;
  // och arbetet som väntar för handlingarna där vars arbete inte är ett projekt (KO i stationfalt.ts, steg 16.3.159): kolet som
  // saknas, det som ska rökas, bröden och dryckerna
  for (const a of acts) n += KO[a]?.(s) ?? 0;
  return n;
}
koKrok.vid = (s, k) => vantarMin(s, STATIONER[k].gor);
// det byns projekt saknar (steg 10.5.17), en gång i timmen (TAKTER): per material det projekten behöver (beh: receptets
// material för varje projekt med brist, som någon vuxen kan göra nu, och det byggena i budgetens delar med procent över 0
// saknar, och det de påbörjade stationerna väntar på, steg 16.3.92), det som saknas av det när det byn har dragits av (n) och den största bristen bland projekten som behöver det (b,
// byggena 1). Byn säljer inte det projekten behöver (bynOver i behov.ts), och det som saknas är värt mer för byn hos handlaren.
// Byggenas del (bud) räknas för sig (steg 13.8.12): det husen saknar hämtas av bygget när det byggs och är ingen buffert i förrådet
// v: den största vikten bland projekten som saknar materialet (steg 16.3.314). av: projekten som saknar det, med projektets id, hur
// många det behöver och projektets värde för byn (projektVarde), till förlusten i materialForlust (steg 16.3.452); byggena och försöken har ingen rad
// ko: allt som väntar på ett material som letas bland stenarna (letas i eld.ts, steg 16.3.646), projekten med sitt id, byggena och försöken:
// hur många det behöver, hur mycket det väger (vikten gånger bristen; försökens brist och byggenas 1) och det receptet lämnar kvar till elden (spar)
export interface ProjektSaknar { beh: number; n: number; b: number; bud?: number; v?: number; av?: { k: string; n: number; v: number }[]; ko?: LetaKo[] }
export interface LetaKo { k?: string; n: number; v: number; spar?: number }
export function projektSaknarRakna(s: State) {
  const m: Record<string, ProjektSaknar> = {}, karl: Record<string, number> = {};
  const lagg = (k: string, n: number, b: number, bud = false, v = 0, pr?: { k: string; v: number }, spar = 0) => { if (k === 'silver' || n < 1 || !grundvarde(k)) return; const x = m[k] ??= { beh: 0, n: 0, b: 0 }; if (bud) x.bud = (x.bud ?? 0) + n; else x.beh += n; x.b = Math.max(x.b, b); if (v > (x.v ?? 0)) x.v = v; if (pr) (x.av ??= []).push({ k: pr.k, n, v: pr.v }); if (letas(k)) (x.ko ??= []).push({ k: pr?.k, n, v: pr ? v * b : b, ...(spar > 0 ? { spar } : {}) }); };
  const vuxna = living(s).filter(p => !p.gast && ageOf(p, s.now) >= ALDER.vuxen), f = { kyla: false, gras: 0 };
  for (const k of PROJEKT_LIST) {
    const d = PROJEKT[k], b = d.recept || d.vantar || d.kar ? d.brist(s) : 0;
    if (b <= 0) continue;
    // receptet för den första vuxna som kan göra det nu, och det de påbörjade väntar på (steg 16.3.92): det största av de två för
    // varje material, eftersom receptet för en påbörjad är det den väntar på
    const av: Record<string, number> = {};
    let spar: Recept['spar'] | undefined;
    if (d.recept) for (const p of vuxna) { const r = d.recept(s, p, f); if (r) { Object.assign(av, r.av); spar = r.spar; break; } }
    for (const [q, n] of Object.entries(d.vantar?.(s) ?? {})) av[q] = Math.max(av[q] ?? 0, n);
    const v = viktNu(s, d); // materialet ärver projektets vikt, som det ärver bristen (steg 16.3.314)
    const pr = { k, v: vardeMed(s, d, b) };
    for (const [q, n] of Object.entries(av)) lagg(q, Math.ceil(n - 1e-9), b, false, v, pr, letas(q) ? spar?.(q) : 0);
    const kar = d.kar?.(s)?.k; // behållaren som fattas (steg 16.3.209)
    if (kar) { lagg(kar, 1, b, false, v, pr); karl[kar] = (karl[kar] ?? 0) + 1; }
  }
  for (const del of budgetNu(s)) {
    const B = BUDGET[del.id];
    if (B.mat || budgetAndel(s, del.id) <= 0) continue;
    for (const [q, n] of Object.entries(B.saknar(s))) lagg(q, Math.floor(n + 1e-9), 1, true);
  }
  for (const f of forsokSaknar(s, foodDays(s), woodDays(s))) lagg(f.k, f.n, f.b); // materialet teknikerna väntar på (steg 15.1.216 och 16.3.459)
  for (const k in m) m[k].n = Math.max(0, m[k].beh + (m[k].bud ?? 0) - bynsDel(s, k), karl[k] ?? 0); // de behållare byn har är upptagna och minskar inte det som fattas
  s.projektSaknar = Object.keys(m).length ? m : undefined;
}
// rader som läggs till när allt är laddat (hovet och templet, kyrka.ts via steg.ts) kommer med i listan också
export function laggTillProjekt(rader: Record<string, ProjektDef>) { for (const k in rader) { PROJEKT[k] = rader[k]; if (!PROJEKT_LIST.includes(k)) PROJEKT_LIST.push(k); } }
// ---------- ett redskap är värt den tid det sparar (steg 16.3.314, Hur akut byn behöver arbete i fliken Människan) ----------
// Byn mäter glidande hur många timmar om dygnet den lägger på varje handling som har redskap eller går fortare vid en station (s.arbTim: v += (timmar − v) ×
// dt / DAY, ur timmarna som thinkWhileWorking i teknik.ts lagt i s.arbTimNy). Ett redskaps vikt är de timmarna gånger den andel
// av tiden det sparar mot det bästa redskap i samma rad som byn redan har, summerat över handlingarna, gånger
// PROJEKT_TAL.tidVarde. Ett redskap arbetar så många gånger fortare som raden säger (fart, redskapTal) gånger så mycket mer
// arbetet ger med det (redskapGer: ger, och i fisket nappet och fästet mot händernas): båda är tid som sparas. Byn har ett
// slag när den har så många av det och de lika snabba i samma grupp som den vill ha av gruppen (villAv, minst ett); utan
// redskap arbetar man med händerna (fart 1), eller inte alls där raden kräver ett redskap (kravs, fart 0)
const DYGN_S = DAY / SEC;
export function arbTimTimme(s: State, dtSec: number) {
  const ny = s.arbTimNy, v = s.arbTim ??= {}, kvar = Math.max(0, 1 - dtSec / DYGN_S);
  for (const a of new Set([...Object.keys(v), ...Object.keys(ny ?? {})])) {
    const x = (v[a] ?? 0) * kvar + (ny?.[a] ?? 0);
    if (x > 1e-6) v[a] = x; else delete v[a];
  }
  s.arbTimNy = undefined;
  vikterCache.delete(s);
}
const redFart = (act: Act, k: string) => redskapTal(act, k).fart * redskapGer(act, k);
// den andel av tiden i handlingen act som redskapet k sparar mot det bästa redskap i raden som byn redan har, eller med fam mot det
// bästa som någon av dem äger: familjens egen brist mäts mot familjens redskap, och kundens mot att inte ha något (tom lista)
// hela: bara redskapen som inte är slitna räknas, så att svaret är det byn mister när de slitna går sönder (underhallVarde)
function sparadAndel(s: State, act: Act, k: string, fam?: readonly number[], hela = false) {
  const rad = ACTS[act].redskap!, fk = redFart(act, k);
  if (!(fk > 0)) return 0;
  const ks = Object.keys(rad), n: Record<string, number> = {};
  for (const t of tingOf(s)) if (rad[t.k] && tingNas(s, t) && (!hela || t.c >= REDSKAP.slitet) && (!fam || t.agare !== undefined && fam.includes(t.agare))) n[t.k] = (n[t.k] ?? 0) + 1;
  let har = ks.some(j => rad[j].kravs) ? 0 : 1;
  for (const j of ks) {
    const g = gruppOf(j), f = redFart(act, j);
    if (f <= har) continue;
    const antal = ks.reduce((a, i) => a + (gruppOf(i) === g && redFart(act, i) >= f ? n[i] ?? 0 : 0), 0);
    if (antal >= Math.max(1, !fam && REDSKAPMAL[g] ? villAv(s, g) : 0)) har = f;
  }
  return Math.max(0, 1 - har / fk);
}
// familjens del av byns timmar i arbetet, efter vad var och en brukar göra (vanorna): ett eget spjut sparar bara tiden familjen själv jagar,
// inte hela byns. Innan någon har en vana är delen familjens del av folket. Kunden (en tom lista) räknas som byn
function famDel(s: State, act: Act, fam: readonly number[]) {
  if (!fam.length) return 1;
  let egna = 0, alla = 0, n = 0, m = 0;
  for (const p of living(s)) if (!p.gast) { const v = vana(p, act), min = fam.includes(p.id); alla += v; n++; if (min) { egna += v; m++; } }
  return alla > 0 ? egna / alla : m / Math.max(1, n);
}
// redskapets vikt: de mätta timmarna om dygnet i handlingarna där det används gånger den andel av tiden det sparar, gånger tidVarde.
// Familjens eget redskap (fam) väger tiden familjen själv lägger på arbetet: det som väntar är byns
export const redskapVikt = (s: State, k: string, fam?: readonly number[]) => actsOf(k).reduce((a, act) => {
  const andel = sparadAndel(s, act, k, fam), tim = andel > 0 ? fam ? (s.arbTim?.[act] ?? 0) * famDel(s, act, fam) : s.arbTim?.[act] ?? 0 : 0;
  return a + tim * andel * PROJEKT_TAL.tidVarde;
}, 0);
// kön till redskapet på samma sätt (steg 16.3.598): mätningen säger bara vad byn lade tid på, och ett arbete som kräver ett redskap byn inte
// har görs inte alls. gar: bara det som går att göra med redskapet (koAv i arbetsvantan.ts)
export const koVikt = (s: State, k: string, gar: Gar) => actsOf(k).reduce((a, act) => {
  const andel = sparadAndel(s, act, k);
  return andel > 0 ? a + vantarMin(s, [act], gar) / 60 * andel * PROJEKT_TAL.tidVarde : a;
}, 0);
// Stationen sparar tid på samma sätt (steg 16.3.548): timmarna om dygnet i varje handling som går fortare vid st (fart i STATIONER)
// gånger den andel av tiden den sparar mot den bästa station byn redan har, eller mot händerna, gånger tidVarde. Läses en gång i
// timmen av det som väntar på stationerna byn saknar (stationsVantar i stationsvarde.ts)
export const stationsTid = (s: State, st: StationSlag) => Object.entries((STATIONER[st] as StationDef).fart ?? {}).flatMap(([act, f]) => {
  const tim = s.arbTim?.[act] ?? 0, v = tim > 0 ? tim * Math.max(0, 1 - bynsFart(s, act) / f!) * PROJEKT_TAL.tidVarde : 0;
  return v > 0 ? [{ act, v }] : [];
});
// vikterna räknas en gång i timmen, när arbetstimmarna räknats (TAKTER), eller när någon frågar första gången i timmen
// Ett arbete som kräver ett redskap byn saknar får inga timmar: då väger redskapet det som väntar på arbetet, om det är mer (v; steg
// 16.3.458) eller kön i timmar (steg 16.3.598), det största (arbetsVantan i arbetsvantan.ts). tid = vikten utan det som väntar, som när
// projektets vikt räknas in i det som väntar (utanArv): kön är samma väntan och räknas inte en gång till där
export const vantanKrok: { pa: (s: State) => ReadonlyMap<string, number> } = { pa: () => new Map() };
const vikterCache = fragMinne<{ h: number; tid: Map<string, number>; v: Map<string, number> }>();
function vikterNu(s: State) {
  const h = Math.floor(s.now / HOUR), c0 = vikterCache.get(s);
  if (c0?.h === h) return c0;
  const tid = new Map(PROJEKT_LIST.flatMap(k => PROJEKT[k].sparar ?? []).map(k => [k, redskapVikt(s, k)])), c = { h, tid, v: tid };
  vikterCache.set(s, c); // först tiden, som det som väntar räknas med
  const vantar = vantanKrok.pa(s);
  c.v = new Map([...tid].map(([k, v]) => [k, Math.max(v, vantar.get(k) ?? 0)]));
  return c;
}
// kopian av byn har samma redskap och samma arbetstimmar (den tänkta byn i teknikvarde.ts, steg 16.3.552): vikterna räknas inte om
export const sammaVikter = (s: State, kopia: State) => { vikterCache.set(kopia, vikterNu(s)); };
function sparadVikt(s: State, ks: readonly string[], fam?: readonly number[], utanArv = false) { // den som frågar innan klockan räknat timmen får svaret i frågornas del (fragMinne)
  if (fam) return Math.max(0, ...ks.map(k => redskapVikt(s, k, fam))); // familjens räknas när den frågas, så att en laddad by räknar som den levande
  const c = vikterNu(s), v = utanArv ? c.tid : c.v;
  return Math.max(0, ...ks.map(k => v.get(k) ?? 0));
}
// vikterna för alla projekt med redskap, i timmens början (TAKTER), så att de räknas på samma ställe i spelet och i ikappräkningen
// Raden räknar om allt, också det en tidigare rad i samma slag redan frågat (steg 16.3.492)
export const redskapVikter = (s: State) => { vikterCache.delete(s); vikterNu(s); };
// det som görs av material (tyget, plankorna) ärver vikten av de projekt som saknar det och görs av det, så som materialet ärver
// bristen (projektSaknar, en gång i timmen): ett tyg väger som plagget eller mattan som väntar på det när förrådet inte räcker
// En station byn saknar väger minst det som väntar på den och tiden den sparar (s.stationsVikt, stationsvarde.ts, steg 16.3.456 och 16.3.548), tills en står färdig
const arvdVikt = (s: State, d: ProjektDef) => { const v = d.station && s.stationsVikt?.[d.arbete!.k!]; if (v && v > d.vikt && !harStation(s, d.arbete!.k!)) return v; const x = d.arver ? s.projektSaknar?.[d.arver] : undefined; return x && x.n > 0 ? Math.max(d.vikt, x.v ?? 0) : d.vikt; };
// Väntan räknas en gång (steg 16.3.486): summan har redan bristen i sig, så den gångras inte med stationens egen brist. Vikten gånger
// bristen blir det största av summan och stationens egen vikt gånger dess egen brist
koKrok.vantar = (s, k) => { const v = s.stationsVikt?.[k]; return v && !harStation(s, k) ? Math.min(1, v / PROJEKT[k].vikt) : 0; };
// Ett fordon byn saknar väger också det som bara det kan köra (s.fordonsVarde, stationsvarde.ts, steg 16.3.457): stenen är byns, så
// familjens egen brist (fam) räknar den inte en gång till
const fordonsTillagg = (s: State, d: ProjektDef, fam?: readonly number[]) => (!fam && d.ko && s.fordonsVarde?.[d.ko.act]) || 0;
// värdet av projektet just nu: vikten gånger bristen, delat med kostnaden
// det som skyddar mot kylan väger mer ju kallare det är (steg 10.2.71, KLADER.kylaVikt)
const kylFaktor = (s: State, d: ProjektDef) => d.motKyla ? 1 + KLADER.kylaVikt * coldOf(temperature(s)) : 1;
// vikten och det som står på spel (steg 15.1.165)
// vapnen, sköldarna och rustningen väger efter hersirens påbud Vapenandelen (steg 15.4.2), hela värdet, också det hotet lägger till
// (vapenSpel, steg 16.3.419): järnet och arbetet ärver det av sig själva
export const viktNu = (s: State, d: ProjektDef, fam?: readonly number[], utanArv = false) => viktMed(s, d, d.sparar ? sparadVikt(s, d.sparar, fam, utanArv) : utanArv ? d.vikt : arvdVikt(s, d), fam);
// bas = projektets egen vikt, innan kylan, påbuden, det som står på spel och det bara fordonet kan köra
const viktMed = (s: State, d: ProjektDef, bas: number, fam?: readonly number[]) => (bas * kylFaktor(s, d) * (d.station ? pabudGanger(s, 'bygg_station', PAB.byggSort) : 1) + (d.spel ? PROJEKT_TAL.spel * d.spel(s) : 0)) * (d.vapen ? pabudGanger(s, 'vapen', PAB.vapen) : 1) + fordonsTillagg(s, d, fam);
// hur akut byns projekt behöver arbete (steg 16.2.1): det största av vikten gånger bristen (högst 1) bland projekten i bristen
// som någon vuxen kan göra nu, som i projektSaknarRakna
export function projektAkut(s: State, brist: Record<string, number>) {
  const vuxna = living(s).filter(p => !p.gast && ageOf(p, s.now) >= ALDER.vuxen), f = { kyla: false, gras: 0 };
  let m = 0;
  for (const k in brist) {
    const d = PROJEKT[k];
    if (!d || !(brist[k] > 0)) continue;
    const v = Math.min(1, viktNu(s, d) * brist[k]);
    if (v <= m || d.recept && !vuxna.some(p => d.recept!(s, p, f))) continue;
    m = v;
  }
  return m;
}
const vardeMed = (s: State, d: ProjektDef, brist: number) => { const [w, k] = vardeDel(s, d, brist); return vardePerKostnad(w, k); };
// värdets två delar: vikten gånger bristen, och det projektet kostar. Den som först måste komma på tekniken lägger sina timmar dit till
// kostnaden (teknikvarde.ts, steg 16.3.552)
export const vardeDel = (s: State, d: ProjektDef, brist: number): [number, number] => [viktNu(s, d) * brist, kostnadFor(s, d)];
export const projektVarde = (s: State, k: string) => vardeMed(s, PROJEKT[k], PROJEKT[k].brist(s));
// ---------- det byns andra projekt förlorar när p tar byns material till ett eget projekt (steg 16.3.452) ----------
// För varje material projektet k tar: från byn är det p och familjen inte själva har, över är byns del utom det de andra projekten som
// saknar materialet behöver (projektSaknar.av, en gång i timmen), och resten tas från dem. De som är värda minst blir utan först, och
// förlusten är deras värde gånger den andel av deras behov som tas. Den största förlusten bland materialen gäller, så att ett
// projekt som mister två material räknas en gång. Projektet självt räknas aldrig bland de andra. Samma mått som projektVarde
const bynsAv = (s: State, m: string) => ar_vatska(m) ? vatskaAv(s, m) : bynsDel(s, m); // vätskorna står i byns behållare
export function materialForlust(s: State, k: string, fam: readonly Person[], p: Person) {
  const d = PROJEKT[k], L = s.projektSaknar;
  if (!L) return 0;
  const tar = d.tar ? d.tar(s, p) : d.recept?.(s, p, { kyla: false, gras: 0 })?.av;
  let storst = 0;
  for (const [m, n] of Object.entries(tar ?? {})) {
    const andra = L[m]?.av?.filter(r => r.k !== k);
    if (!andra?.length) continue;
    const franByn = Math.max(0, n - fam.reduce((a, q) => a + ownsAmount(s, q, m), 0));
    let tas = franByn - Math.max(0, bynsAv(s, m) - andra.reduce((a, r) => a + r.n, 0)), forlust = 0;
    for (const r of andra.sort((a, b) => a.v - b.v)) {
      if (tas <= 1e-9) break;
      const t = Math.min(tas, r.n);
      forlust += r.v * t / r.n; tas -= t;
    }
    storst = Math.max(storst, forlust);
  }
  return storst;
}
// ---------- det mest värda arbetet som behöver saken k (steg 16.3.543) ----------
// Från 0 till 1, på samma skala som projektAkut: vikten gånger bristen, högst 1. Ett material ärver båda av projekten som saknar det
// (s.projektSaknar, en gång i timmen; byggena har bristen 1, och försöken bara en brist), ett redskap av sitt eget projekt (tiden det
// sparar), och det som går åt i ett projekt utan recept av det projektet (material). Stölden frågar hur illa saken behövs (stjalSak i behov.ts)
const UTAN_RECEPT = new Map<string, string[]>();
let vager = false; // en brist som själv frågar vad någon kan få tag i går inte runt
LAGET.push(() => vager ? 'v' : ''); // (fraga.ts)
export function sakensVarde(s: State, k: string) {
  if (vager) return 0;
  vager = true;
  try {
    const x = s.projektSaknar?.[k];
    let v = x ? Math.max(x.v === undefined ? x.b : x.v * x.b, x.bud ? 1 : 0) : 0;
    let ks = UTAN_RECEPT.get(k);
    if (!ks) UTAN_RECEPT.set(k, ks = PROJEKT_LIST.filter(j => PROJEKT[j].material?.(k) || isTool(k) && j === gruppOf(k)));
    for (const j of ks) v = Math.max(v, viktNu(s, PROJEKT[j]) * bristNu(s, j));
    return Math.min(1, v);
  } finally { vager = false; }
}
arbetsKrok.varde = sakensVarde;
// det projektet är värt för den som har familjen fam och omtanken om byn om: byns brist gånger omtanken och det egna (vad p och familjen saknar)
// Byns brist kommer från timräkningen (arbetsTimme i val.ts, steg 6.2.21), så länge den finns
// Byns brist räknas och sparas bara av klockan (steg 16.3.492): en gång i timmen (arbetsTimme i val.ts) och i nästa slag när något
// byggts, en sten brutits eller ett redskap gjorts eller gått sönder sedan dess (bristEfterBygge, en rad i TAKTER). Den som frågar däremellan får bristen som den är nu
// utan att den sparas, så att ingen börjar ett andra bord samma timme. Slöjdbänkens brist frågar själv efter bristen i det som görs
// där (koKrok.vid): medan en brist räknas (raknas) svarar bristNu med klockans förra tal, så att frågan inte går runt
let raknas = false;
export const raknarBrist = () => raknas; // frågor som minns ett svar ur bristNu har det i sin nyckel
const bristRakna = (s: State, k: string) => {
  const fore = raknas;
  raknas = true;
  try { const b = Math.round(PROJEKT[k].brist(s) * 1000) / 1000; return b > 0 ? b : 0; } finally { raknas = fore; } // tre decimaler som i sparfilen
};
export const bristAlla = (s: State) => medFragor(s, () => { // räkningen ändrar inget i byn, så det flera projekt frågar efter räknas en gång
  const brist: Record<string, number> = {};
  for (const k of PROJEKT_LIST) { const b = bristRakna(s, k); if (b > 0) brist[k] = b; }
  return brist;
});
// så många ting som tillkommit och försvunnit: ett redskap som gjorts eller gått sönder ändrar bristen och vikten i sin grupp genast, så
// att nästa av samma sort är värt mindre redan samma timme (steg 16.3.598)
export const tingV = (s: State) => 2 * (s.nextTing ?? 0) - tingOf(s).length;
const bristGammal = (s: State) => !!s.arbBehov?.brist && (s.arbBehov.bv !== (s.byggV ?? 0) || s.arbBehov.tv !== tingV(s));
export function bristEfterBygge(s: State) { if (bristGammal(s)) { if (s.arbBehov!.tv !== tingV(s)) vikterCache.delete(s); const brist = bristAlla(s); Object.assign(s.arbBehov!, { brist, bv: s.byggV ?? 0, tv: tingV(s) }); } }
export const bristNu = (s: State, k: string) => {
  const sparad = s.arbBehov?.brist;
  if (!sparad) return PROJEKT[k].brist(s);
  return raknas || !bristGammal(s) ? sparad[k] ?? 0 : bristRakna(s, k);
};
// det projektet k gör (redskapen i gruppen, det som tillverkas, materialet det ger): det ägarens affär säljer räknas efter det (steg 15.1.97)
const projektGer = (k: string): readonly string[] => GORS[k] ?? (TILLVERKA[k] ? [TILLVERKA[k].ger] : PROJEKT[k].ger ? [PROJEKT[k].ger.k] : []);
// Försäljningen är ett eget tal, samma för ägaren och den anställda (steg 16.3.440): det som fattas av ägarens varor gånger det varan
// är värd att sälja (inte byns nytta av den, som är noll när byn har nog). I arbetet åt ett företag (tjanst.ts) räknas bara den
export function personVarde(s: State, k: string, fam: readonly Person[], om: number, p?: Person) { const d = medForlust(s, k, fam, vardeDelar(s, k, fam, om, p), p); return d.nytta + d.salj; }
// värdet i sina två delar: nyttan för byn och familjen, och försäljningen. Delarna är värdet innan det byns andra projekt förlorar
// räknats av (medForlust): det är aldrig mindre än värdet, så den som söker det mest värda räknar förlusten bara där den avgör
interface Delar { nytta: number; salj: number; byn?: number; eget?: number }
// det egna väger mindre när materialet tas från byns andra projekt (steg 16.3.452); byns del och försäljningens ändras inte
const medForlust = (s: State, k: string, fam: readonly Person[], d: Delar, p?: Person): Delar => p && d.eget! > 0 ? { nytta: d.byn! + Math.max(0, d.eget! - materialForlust(s, k, fam, p)), salj: d.salj } : d;
const INGET: Delar = { nytta: 0, salj: 0 };
function vardeDelar(s: State, k: string, fam: readonly Person[], om: number, p?: Person): Delar {
  const d = PROJEKT[k], ks = projektGer(k), brist = p && s.foretag?.length ? foretagBrist(s, agareFor(p), ks) : 0;
  const tj = !!p && tjanstNu(p);
  // det egna väger efter vad det sparar den som saknar det (steg 6.1.16 och 16.3.314): familjens brist mot det familjen äger
  const eg = !tj && d.egen ? Math.min(1, d.egen(s, fam, p)) : 0;
  // det de andra redan är på väg att göra räknas med (steg 12.1.53)
  const saknas = om && !tj ? bristNu(s, k) : 0, b = saknas > 0 ? Math.max(0, saknas - paVagDel(s, d, p)) : 0;
  if (!(brist > 0) && !eg && !(b * om)) return INGET; // det ingen saknar kostar ingen något att räkna på
  const kostnad = Math.max(PROJEKT_TAL.minKostnad, kostnadFor(s, d, p)), salj = brist > 0 ? Math.max(0, ...ks.map(grundvarde)) * (d.antal ?? 1) * brist / kostnad : 0;
  const eget = eg ? viktNu(s, d, fam.map(q => q.id)) * eg / kostnad : 0, byn = b * om ? viktNu(s, d) * b * om / kostnad : 0;
  return { nytta: byn + eget, salj, byn, eget };
}
// värdet av projektets sista led l (steg 16.3.496): samma vikt och samma omtanke som för en ny, delat med tiden som är kvar
// (i sina två delar som vardeDelar: i arbetet åt ett företag räknas bara försäljningen, steg 16.3.440)
function sistaVarde(s: State, k: string, l: { u: Uppgift; brist: number; egen: number }, fam: readonly Person[], om: number, p: Person) {
  const d = PROJEKT[k], ks = projektGer(k), kostnad = Math.max(PROJEKT_TAL.minKostnad, receptKostnad({ min: l.u.min ?? 0 })), brist = s.foretag?.length ? foretagBrist(s, agareFor(p), ks) : 0;
  const salj = brist > 0 ? Math.max(0, ...ks.map(grundvarde)) * brist / kostnad : 0;
  if (tjanstNu(p)) return { nytta: 0, salj };
  const eg = Math.min(1, l.egen);
  return { nytta: ((om && l.brist ? viktNu(s, d) * l.brist * om : 0) + (eg ? viktNu(s, d, fam.map(q => q.id)) * eg : 0)) / kostnad, salj };
}
// kostnaden för p (steg 13.9.8): arbetet räknas i p:s egna timmar, så den skicklige ser mer värde per timme i det hen är bra på
// Ett påbörjat projekt kostar bara det som är kvar (steg 15.1.218): det som redan lagts ner är gjort, som den fällda stammen
function kostnadFor(s: State, d: ProjektDef, p?: Person) {
  const r = d.kvar?.(s, p), k = r ? receptKostnad(r) : d.kostnad(s), a = d.arbete;
  if (!p || !a) return k;
  const f = kunnaFart(s, p, a.act, a.k);
  return k - (r ? r.min : a.min) / 60 * ARBETE * (1 - 1 / f);
}
// underhållet i gruppen g för p, med omtanken om byn om (steg 16.3.650): samma värde som när byn saknar redskapet, men det byn mister är
// tiden de slitna sparar. Byn har redskapet, så arbetet görs och dess timmar är mätta: inget väntar på det
export function underhallVarde(s: State, g: string, p: Person, om: number) {
  const d = PROJEKT[g], vill = villAv(s, g);
  const bas = d.sparar ? Math.max(0, ...d.sparar.map(k => slitenVikt(s, k))) : arvdVikt(s, d);
  return vardePerKostnad(viktMed(s, d, bas) * Math.max(0, 1 - osliten(s, g) / Math.max(1, vill)) * om, kostnadFor(s, d, p));
}
const slitenVikt = (s: State, k: string) => actsOf(k).reduce((a, act) => a + (s.arbTim ? s.arbTim[act] ?? 0 : PROJEKT_TAL.startTim) * sparadAndel(s, act, k, undefined, true) * PROJEKT_TAL.tidVarde, 0);
// den i familjen som sover under tak utan en bädd
function utanEgenBadd(s: State, fam: readonly Person[]) {
  return fam.some(q => bedTile(s, q) !== undefined && !soverIBadd(s, q)) ? 1 : 0; // vaggan och sjukbädden är bäddar (steg 12.1.256)
}
// allt byn saknar något av, det mest värda först (scenariot projekt)
export const projekt = (s: State) => PROJEKT_LIST.map(k => ({ k, d: PROJEKT[k], varde: projektVarde(s, k), brist: PROJEKT[k].brist(s) }))
  .filter(r => r.brist > 0).sort((a, b) => b.varde - a.varde);
// det som fattas till projektet k (steg 6.2.19): redskapet som behövs och inte finns ledigt, annars det första materialet
// som p inte kan få tag på
export function fattas(s: State, p: Person, k: string, f: ProjektFara) {
  // det som bara görs vid en station som byn inte har (plankorna vid klyvplatsen): stationen fattas, och den ärver värdet (steg 12.1.56)
  const tv = TILLVERKA[k], st = tv && knows(p, tv.tek) ? stationSomFattas(s, tv.act) : undefined;
  if (st && PROJEKT[st]) return st;
  const r = PROJEKT[k]?.recept?.(s, p, f);
  if (!r) return undefined;
  if (r.verktyg && !freeTools(s, p, r.verktyg)) return r.verktyg;
  return saknatAv(s, p, r.av, r.spar, r.torr);
}
// arbetet som hämtar materialet m (skaffa.act i SAKER: hö och flinta samlas, grenar och ved med arbetet ved) och om det letas
// vid stenarna (det sällsynta, flintan). Annat material (skinn, ben) kommer av andra arbeten, och då väntar projektet
// Materialet till kläderna (steg 12.1.20): skinnen som jakten ger (viltet slaktas sedan till skinn) står i KALLA, så att ett plagg
// som väntar på skinn ger jakten värde, som virket till ett hus ger fällningen värde. Skinnet kommer ur det fällda
// djuret (ur) när det slaktas: ligger ett sådant oslaktat och saknar byn stationen där det slaktas, är det stationen som fattas.
// Benet till sylen, nålen, snaran och benspaden kommer ur viltet på samma sätt (steg 12.1.158)
export const KALLA: Record<string, { act: Act; ur: string }> = { skinn: { act: 'jakt', ur: 'vilt' }, vitskinn: { act: 'jakt', ur: 'vilt' }, radjursskinn: { act: 'jakt', ur: 'radjur' }, ben: { act: 'jakt', ur: 'vilt' } }; // benet kommer ur viltet som skinnet (steg 12.1.158)
export function hamtas(m: string): { act: Act; leta?: true } | undefined {
  if (KALLA[m]) return { act: KALLA[m].act };
  const sk = SAKER[m]?.skaffa, a = sk?.act ? ACTS[sk.act as Act]?.arbete : undefined;
  return a ? { act: a as Act, leta: sk!.sallsynt ? true : undefined } : undefined;
}
// det som är på väg av materialet m från det arbetet act ger (steg 16.2.7): de andra levande som gör det just nu, vad de än hämtar,
// och det fällda djuret ur som väntar på slakt, räknat i materialets enhet (steg 16.3.58: två fällda vilt är en hare och ett skinn)
// I arbetet åt ett företag (tjanst.ts) räknas de andra som gör det åt samma ägare, och ägarens djur (steg 16.3.239)
const liggerAv = (s: State, p: Person, ur: string) => { const at = arbetarAt(p); return at === undefined ? amountOf(s, ur) : ownsId(s, at, ur); };
export const paVagAv = (s: State, p: Person, act: Act, ur: string, m: string) => living(s).reduce((n, q) => n + (q !== p && q.task?.act === act && (arbetarAt(p) === undefined || q.task.at === arbetarAt(p)) ? 1 : 0), 0) + Math.floor(liggerAv(s, p, ur) * slaktPerSak(s, ur, m) + 1e-9);
// det projektet k saknar och som någon måste ut efter: bärs stenen till det redan hem (barsHem i eld.ts) väntar projektet på den, som på
// skinnet som är på väg (KALLA i arv, steg 16.3.646). Den som arbetar åt ett företag räknar med ägarens (letarNu)
const fattasUte = (s: State, p: Person, k: string, f: ProjektFara) => { const m = fattas(s, p, k, f); return m && letas(m) && arbetarAt(p) === undefined && barsHem(s, m, k) ? undefined : m; };
// det som saknas ärver nivån och värdet (steg 6.2.19): ett redskap eller material som självt är ett projekt (yxan, kniven,
// virket, repet) görs, och saknas något till det i sin tur går man ett steg till; ett material som hämtas blir sak
export function arv(s: State, p: Person, m: string, f: ProjektFara, djup = 0): { u?: Uppgift; sak?: string } | undefined {
  // ett material som görs av ett eget projekt (lädret garvas, lintyget och yllet vävs, tråden spinns, steg 12.1.20) ärver genom det
  if (!PROJEKT[m]) for (const k of TILLVERKA_LIST) if (TILLVERKA[k].ger === m && PROJEKT[k]) { const a = arv(s, p, k, f, djup); if (a) return a; }
  if (PROJEKT[m]) {
    const u = projektNu(s, p, m, f);
    if (u) return { u };
    const n = djup < 2 ? fattasUte(s, p, m, f) : undefined;
    return n ? arv(s, p, n, f, djup + 1) : undefined;
  }
  const ka = KALLA[m];
  if (ka) { // skinnet är på väg (steg 12.1.123): det fällda djuret som ligger slaktas till skinn, och den som redan jagar efter det bär hem ett
    const ligger = Math.floor(liggerAv(s, p, ka.ur) + 1e-9), at = arbetarAt(p);
    if (ligger > 0) { // det som behövs för att slakta fattas: stationen eller kniven ärver
      const art = DJURARTER.find(d => d.sak === ka.ur), st = stationSomFattas(s, art?.act ?? 'slakta') ?? (art?.kniv && freeTools(s, p, 'kniv') < 1 ? 'kniv' : undefined);
      if (st) return PROJEKT[st] && djup < 2 ? arv(s, p, st, f, djup + 1) : undefined;
    }
    // det som är på väg räknas i antal, som virket (steg 12.1.220): det som fattas minus ett per jägare som redan är ute, vad hen än
    // jagar efter (den som jagar efter mat bär också hem skinn och ben, steg 16.2.7), och djuret som väntar på slakt
    if (Math.max(1, at === undefined ? s.projektSaknar?.[m]?.n ?? 0 : 0, foretagSaknar(s, agareFor(p), m)) - paVagAv(s, p, ka.act, ka.ur, m) < 1) return undefined;
  }
  // kräver arbetet som ger materialet ett redskap (kravs i ACTS) och finns inget ledigt, är det redskapet som fattas: det görs först och
  // ärver, som redskapet i ett recept. Går det inte att göra, eller finns inget att använda det på, väntar projektet (steg 16.3.612)
  const act = SAKER[m]?.skaffa?.act, red = kravs(act);
  if (red && !freeTools(s, p, red)) return djup < 2 ? arv(s, p, red, f, djup + 1) : undefined;
  if (red && !finnsAttTa(s, p, act!)) return undefined;
  return hamtas(m) ? { sak: m } : undefined;
}
// det mest värda projekt p kan göra nu, med uppgiften och värdet (lika värde: registrets ordning). Är det mest värda ett som p
// kunde göra om ett material som går att hämta inte fattades, kommer det i stället med materialet (sak) och utan uppgift
// (steg 6.1.17). egen: bara det p och familjen saknar räknas, pyssel för ens egen skull på fritiden (craft i val.ts). plats: var
// arbetet görs, eller inget när det inte går att göra där nu (natten i projektArbete i val.ts); då är nästa projekt det mest värda
// salj: det görs mest för försäljningen, så skälet är varorna som tar slut (projektGor i val.ts, steg 16.3.440)
export function bastaProjekt(s: State, p: Person, f: ProjektFara, egen = false, plats?: (act: Act, spot?: { x: number; y: number }) => { x: number; y: number } | undefined) {
  let best: { k: string; varde: number; u?: Uppgift; sak?: string; salj?: true } | undefined;
  const fam = familjOf(s, p.id), om = omtanke(s, p), eldTak = Math.max(1, STATIONSELD.brinner); // p, partnern och de ogifta barnen
  for (const k of PROJEKT_LIST) {
    // kylan dämpar inget (steg B.74): den som fryser värmer sig först genom prioriteringen i valet, och det som skyddar mot
    // kylan väger mer ju kallare det är (kylFaktor)
    const l = PROJEKT[k].sista?.(s, p, fam); // det påbörjade som väntar på sitt sista led vägs som projektet självt (steg 16.3.496)
    if (l) { const d = sistaVarde(s, k, l, fam, egen ? 0 : om, p), vl = (d.nytta + d.salj) * eldLockar(s, l.u.act) * varnaVikt(s, p, l.u.act); if (vl > 0 && !(best && vl <= best.varde)) best = { k, varde: vl, u: l.u, ...(d.salj > d.nytta ? { salj: true as const } : {}) }; }
    const d = PROJEKT[k], fore = vardeDelar(s, k, fam, egen ? 0 : om, p), racker = (w: number) => w > 0 && !(best && w * eldTak <= best.varde); // (en stationseld som brinner kan höja värdet efteråt, eldLockar)
    if (!racker(fore.nytta + fore.salj)) continue; // förlusten kan bara sänka värdet: den räknas bara för det som annars vore mest värt (steg 16.3.678)
    const { nytta, salj } = medForlust(s, k, fam, fore, p), v = nytta + salj, mest = salj > nytta ? { salj: true as const } : undefined;
    if (!racker(v)) continue;
    // kan och uppgift frågar ofta om samma plats (stationerna): den söks en gång (medFragor)
    const u = medFragor(s, () => d.kan(s, p, f) ? d.uppgift(s, p) ?? null : undefined);
    if (u !== undefined) {
      const vf = v * (u ? eldLockar(s, u.act) * varnaVikt(s, p, u.act) : 1); // mer arbete vid en station vars eld brinner (steg 12.2.4, 16.3.132), och ett träd fälls ogärna av den som drar åt Värna (steg 16.3.323)
      if (!u || best && vf <= best.varde) continue;
      const spot = plats ? plats(u.act, u.spot) : u.spot;
      if (!plats || spot) best = { k, varde: vf, u: spot ? { ...u, spot } : u, ...mest };
      continue;
    }
    const m = egen ? undefined : fattasUte(s, p, k, f), a = m ? arv(s, p, m, f) : undefined;
    const va = v * (a?.u ? varnaVikt(s, p, a.u.act) : a?.sak ? turUtsikt(s, hamtas(a.sak)!.act) : 1); // skinnet och benet ur jakten väger hur jakten gått, som maten (turUtsikt, steg 16.3.640)
    if (!a || best && va <= best.varde) continue;
    const act = a.u?.act ?? hamtas(a.sak!)?.act;
    if (!plats || act && plats(act, a.u?.spot)) best = { k, varde: va, ...a, ...mest };
  }
  // För försäljningen också varorna inget projekt ger (steg 16.3.239 och 16.3.440): de hämtas med arbetet i varans egen rad (arv: skaffa.act i
  // SAKER och KALLA, letandet bland stenarna). Priset är tiden att skaffa varan (varde.ts), så en timme är värd det som fattas av
  // målet. För ägaren gånger den del av det hen samlar som inte går till byn (delning.ts). Maten och bränslet skaffas på sina rader
  // under Försörjning (egenMat och egenVed i val.ts)
  const ag = agareFor(p), del = egenDel(s, p);
  if (!egen && del > 0) for (const k of foretagVaror(s, ag)) {
    if (isFood(k) || SAKER[k]?.bransle || PROJEKT_LIST.some(j => projektGer(j).includes(k))) continue;
    const full = foretagBrist(s, ag, [k]) * del;
    if (best && full <= best.varde) continue;
    const a = letas(k) ? { sak: k } : arv(s, p, k, f);
    if (!a) continue;
    const v = full * (a.sak && hamtas(a.sak) ? turUtsikt(s, hamtas(a.sak)!.act) : 1);
    if (best && v <= best.varde) continue;
    const act = ('u' in a ? a.u?.act : undefined) ?? hamtas(a.sak ?? k)?.act;
    if (!plats || act && plats(act, 'u' in a ? a.u?.spot : undefined)) best = { k, varde: v, ...a, salj: true };
  }
  return best;
}
import { utsadeKrok } from './ratter';
