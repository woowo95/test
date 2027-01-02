// Ur den långa kodkartan (steg 16.1.47):
// `HANDEL.kvall` (`s.filtar` med `handlare` = hens id) och går hem kl. Egen slumpföljd `handel`. Ritas i ui/handel.ts.
// Scenarier: handlare, silver. Färdigheten Handel (steg 4.4.1.4): `Part.handel` är förhandlarens skicklighet; i
// `bytaMed` (behov.ts) får den skickligare en större del av vinsten (`andelAv`, blocket `HANDLA`), den som är mycket
// skickligare kan lura (`lura`, slumpföljden `handel`) och den lurade märker det ibland (`lurad`: tanken, relationen).
// Byn förhandlar genom ledaren, annars den skickligaste (`forByn`); en nykomling börjar med `handelStart` (folk.ts).
// `handlarNu` säger vem som har pratbubblor (ui/manniskor.ts); handlaren väljs som en bybo och visas på personsidan
// (ui/gaster.ts, steg 4.5.4.12). Tryck på en filt: ui/flikar/filt.ts (`valdFilt`, `filtAt` i ui/interaktion.ts) visar
// ett par som en ruta med båda sidorna och priserna i silver, en filt ensam som en lista. Scenariot `filtar` Överflödet
// (steg 4.5.4.14): den som har något över (`payable` i behov.ts) värt minst `HANDEL.salja` silver för handlaren ställer
// sig i kön också utan att vilja köpa (`salja`), och säljer det i `egenHandel` för silver som hen äger. `h.affar`
// (`Affar`) är den enda affären som pågår, med faserna fraga (kunden frågar, `handlarNu` ger bubblorna), hamta (kunden
// hämtar budet från sina högar, och för byn från förrådet: `hamtaVid`), bud (`HANDEL.budSek`), plocka och hem. `slut`
// avslutar, `glomAffar` släpper en affär som ingen kommit tillbaka till. Redogörelsen (steg 5.4.6.1): `svar` sparar
// varje bud (`Affar.forsok`, `ByteForsok` i typer.ts: det kunden ville ha, budet, värdet och kravet i hela silver, ja
// eller nej) och relationen före (`rel0`, `gillar` i gastrel.ts); bytet får dem (`ByteMinne.forsok`/`rel`), och en affär
// som inte blev av får en rad i loggen och ett minne hos bybon (`avbrutenAffar`, `avbruten`). ui/flikar/filt.ts visar
// dem under Förhandlingen. Scenariot `forhandling` Den som handlar pratar inte (steg 4.5.7.5): `handla` är inte social i
// ACTS, kön är handlingen `koa` (social, `handlaVal` ger `act`), och `pratMedHandlare` småpratar inte medan en affär
// pågår. `handlarVara` i val.ts (nivån Förbättra, efter teknikerna och före att gå i lära) väljer att tvinna rep
// (`twineRope` med `vill`) eller göra ett redskap av slaget (`handelTask` i redskap.ts; `Task.handel`, så att
// `borjaTool` gör just det slaget). Scenariot `handelsvaror`
import { bestamd, han, heltOrd, honom, stor, tal } from './ord';
import { hemPlats, gastKommer, horOmGast, kannerOrt, kartaBorta, O_KANT, ORT, radBesoker, radHor } from './ort';
import { SKRIFT } from './skriftTal';
import { NORMAL } from './kvalitet';
import { byPlats } from './landmarken';
import { sallskapTyngd, trampaFard } from './leder';
import { bynsMitt, utanforByn } from './omrade';
import { ByteForsok, ByteMinne, DAY, H, hemRad, HOUR, MIN, Person, SEC, State, T, Task, W, inMap } from './typer';
import { balans } from './balans';
import { ALDER, ageOf, alive, byId, count, forstaGang, living, log, makeName, stat, paKartan } from './folk';
import { SAMTAL, SAMTALSSLAG, TalkEvent, horHar, isSocial } from './samtal';
import { kronikaBer } from './historik';
import { eldPlats, getMap, vaderstreck } from './karta';
import { bitAt, blocked, freeNear } from './byggnad';
import { ledig } from './stationer';
import { clamp, pick, rnd } from './slump';
import { type Fonster, iIstiden, ageIndex, hourOf, lightLevel } from './tid';
import { morkFartVid } from './ljus';
import { rivalFlit } from './ekonomi';
import { grundvarde, VARDE } from './varde';
import { SAKER, arPengar, pengarSlag, isFood, isTool, viktOf } from './saker';
import { GORS, canMake } from './redskap';
import { tingNas, garAttNa, amountOf } from './lager';
import { arMaterial, villHaAv } from './forradsmal';
import { ARBETE } from './varde';
import { type Behov, DELA, bynKopAntal, kopValt, forByn, villGrupp, projektFattas, bynBehov, behovAv, nyttaAv, betalVaror, betalaAv, bynPart, genomfor, luraI, personPart } from './behov';
import { BYTE, BYTESPRIS, FILT_MOT, Part, Vara, filtFri, filtMot, filtNara, loggaByte, nyttPar, satPersonFlytt, vardeAv, vardeOf, gerVarde, gerEn, farVarde, farFor, type StyckVarde, vidByte, vidLura, varorText } from './byte';
import type { Skrift } from './skrift';
import { newTing, tingOf, type Ting } from './agande';
import { FARG_LIST } from './farg';
import type { VatskaId } from './vatskor';
import { allaBarn } from './uppvaxt';
import { knows } from './teknik';
import { dropLoad, dropSpot, put, stacksOf, use } from './lager';
import { sumOf } from './egendom';
import { kanterna } from './varg';
import { bynsGrannar, kantMot } from './grannbyar';
import { larPris, MINNE, trorPris } from './minne';
import { KLAN, dodHemma, gastRad, handlarKlan, klanHandlare, klanById, klanPris, klanerOf, prisAndras, prisKrok } from './klaner';
const gruppAvKrok = (k: string) => prisKrok.grupp(k);
import { BYREL, klanHandelse } from './byrel';
import { pabud } from './styre';
import { handelse } from './rykten';
import { radNr } from './radtal';
import { gastPredika } from './religion';
import { foddNar, gastNyckel } from './gastliv';
import { affarMed, affarRel, gastRel, gillar, glomIrritation, kravMax, kravRel, luradMed, nejTill } from './gastrel';
import { handelsArg } from './handelsber';
import { notis } from './notiser';
import { barSmitta } from './sjukdom';
import { gastAv, gastGar, hp, loggNamn, nyGast, nyttGastId, gastMatKrok } from './gast';
import { valkomnaHandlare, valkomnas } from './kyrka';
import { FORDON, lassAv } from './fordon';
import { tamArt, type TamArtId } from './tamdjur';
import { tanke } from './tankar';
import { berattelse } from './berattelser';

// ---------- handlarna (steg 4.4.1) ----------
// En handlare kommer när en by i världen skickat hen (byhandling.ts, steg 11.6.8): hen går över världskartan, väntar vid
// kartans kant tills ingen annan handlare är i byn och går in, men aldrig under istiden. Hen slår upp en
// filt nära elden (byte.ts) och lägger ut sina varor, stannar några timmar och går sedan tillbaka samma väg. Handlaren är
// ingen bybo: hen har ett namn, ett hem långt borta, sina varor och sitt silver, och sin egen utrustning, som inte väntar på
// byns tekniker (HANDLAR_UTR): sorten följer hembyn (steg 11.6.10, HANDLARSORTER). Hen bär aldrig mer än utrustningen rymmer. Handeln själv är steg 4.4.1.3, färdigheten Handel 4.4.1.4.
export const HANDEL = balans('handel', {
  // kvällsmarknaden (steg 4.5.4.11): filten läggs ut på kvällen, efter arbetet, och handlaren går på morgonen (klockslag). Den
  // som kommer fram efter sentKvall, på natten eller på dagen väntar vid filtens plats till nästa kväll
  kvall: 19, sentKvall: 23, morgon: 7,
  fart: 1.2, // rutor i sekunden när handlaren går (en bybo går 1,6 utan börda)
  avstand: 1, // filten ligger så här många rutor utanför byns område (utanforByn) ...
  letaLangre: 8, // ... eller upp till så många rutor längre bort, om det inte finns fri mark där (steg 4.5.7.3)
  vardeVaror: [25, 45], // grundvärdet av varorna hen har med sig (ungefär arbetstimmar)
  silver: [10, 30], // silvret hen har med sig (används i handeln, steg 4.4.1.3)
  karta: 0.25, // chansen per besök att hen bär en karta över det hens by känner (steg 11.7.5)
  gastKg: 10, // så mycket en gäst från en grannby kan bära när hen byter med byborna (gastBytPart)
  fylla: 0.7, // packningen fylls till så här stor del av det utrustningen rymmer, så att hen kan köpa något
  handel: [6, 14], // handlarens färdighet i Handel (0–20, steg 4.4.1.4)
  vinst: 0.25, // handlaren värderar sina egna varor så mycket över grundvärdet, och det byn har gott om så mycket under (steg 4.4.1.3)
  mycket: 0.25, // fyller ett slag så stor del av det packningen rymmer har handlaren mycket av det: det hen redan bär värderar hen
  // lägre i proportion till det, upp till (1 - vinst) vid så här mycket (Knapphet, steg 16.3.113)
  ensamTim: 2, // har den som handlar för byn inte kommit på så många timmar, går en annan vuxen
  egnaMax: 3, // en bybo vill köpa högst så många slag av saker i en affär (steg 4.4.1.5)
  egnaAvVarje: 2, // ... och högst så många av varje slag
  // förhandlingen (steg 4.5.7.4): så många sekunder (spelets tid) tar det att fråga vad handlaren har, att plocka upp en sak
  // man hämtar, att argumentera för ett bud (mellan de två talen), att plocka upp det köpta och att lägga det man köpt hemma
  fragaSek: 10, hamtaSek: 20, budSek: [5, 10], plockaSek: 15, hemSek: 20,
  forstaBud: 0.7, // bybon bjuder först så här mycket av vad det hen vill ha är värt för handlaren ...
  // ... och höjer i lika steg efter varje nej, så att det sista budet är det mesta handlaren kan kräva (kravMax i gastrel.ts) ...
  nejMax: 3, // ... och ger upp efter så många nej i rad
  krav: 0.03, // handlaren går med på ett bud som är värt så här mycket mindre för hen per poäng bybon är skickligare i Handel ...
  kravMin: 0.7, // ... men aldrig under den här delen av det hen ger
  glomMin: 60, // har den som handlar inte varit vid affären på så många minuter är affären över
  koMin: 10, // den som står i kö tittar efter så här många minuter om det är hens tur
  koAvstand: 0.7, // rutor mellan dem som står i kön
  nytta: 1, // en bybo vill köpa det hen värderar så här högt (behovAv: 1 = har nytta av, DELA.saknar = saknar) eller mer
  // småpratet med handlaren (steg 4.5.4.15): den som hör hen (horHar) och gör något socialt eller handlar pratar med hen
  // ungefär en gång per pratSek sekunder. Det går bra (samma uträkning som för ett samtal med en bybo, med hens Handel som
  // charm) och ger en glad tanke på pratTanke i pratTim timmar, eller går dåligt och ger en lika ledsen. Inget annat
  pratSek: 1200,
  pratTanke: 0.04,
  pratTim: 3,
  tomTanke: -0.05, // den som gick tomhänt från handlaren ...
  tomTim: 6, // ... i så många timmar
  minnas: 20, // så många byten minns handlarens inforuta
  redskapHopp: 0.1, // ett köpt redskap byn inte kan göra tar ägaren så långt mot tekniken, en gång per teknik (steg 4.5.4.16)
});

// handlarens utrustning: det hen bär varorna i, i vikt (saker.ts). Den vandrande bär som en resenär: 20 i händerna och 20 i
// ryggsäcken (steg 11.6.10). Packdjuret bär sitt lass med packsadel ovanpå (hästen 60, steg 11.11.3), och vagnen sitt lass
export const HANDLAR_UTR: Record<string, { namn: string; vikt: number; fordon?: string }> = {
  ryggsack: { namn: 'Ryggsäck', vikt: 40 },
  packdjur: { namn: 'Packdjur', vikt: 100, fordon: 'packsadel' }, // vikt: utan känd art (äldre sparade byar); annars ryggsäcken plus djurets lass med packsadel (steg 11.11.5)
  vagn: { namn: 'Vagn', vikt: 300, fordon: 'vagn' }, // vikt: utan känd art; annars ryggsäcken plus vagnarnas lass (steg 11.11.6)
};
// karavanen (steg 11.11.6, Ekonomi och handel: Karavaner): handlaren med vagn tar så många vagnar som lasten kräver och byn
// kan avvara folk till. Ledaren handlar; de andra är följet, som slår läger strax utanför byns område
export const KARAVAN = balans('karavan', {
  folkPerVagn: 2, // så många går med varje vagn, ledaren inräknad
  maxVagnar: 4, // högst så många vagnar i en karavan
  folkAndel: 0.1, // byn kan avvara så stor del av sitt folk till karavanen
  taltPer: 4, // ett tält per så många i karavanen
  lager: 3, // lägret ligger så många rutor utanför byns område
});

// ---------- handelsvarorna (steg 10.5.13, "Ekonomi och handel (Handelsvarorna)" i designdokumentet) ----------
// Byn gör varor att byta med handlaren i tiden som blir över, sist på Förbättra (raden handelVara i FORBATTRA, val.ts), och
// bara så många som nästa handlare kan betala och bära: tillsammans värda högst silvret en handlare av den sort som kommer har
// med sig (mitten av spannet på sortens rad i HANDLARSORTER) och aldrig tyngre än det lediga i hens packning. Det byn redan har
// över bufferten av handelsvarorna, alla ägare räknade och också det någon håller på att göra, dras av. Av det någon vuxen kan
// göra och som har material över bufferten väljs det slag som ger mest silver per arbetstimme. Målet räknas en gång i timmen
// (TAKTER). Det som görs är tillverkarens och säljs i hens tur som annat överflöd (saljaAv); saken har ingen märkning
export const HANDELSVAROR: readonly string[] = ['rep', 'kniv', 'yxa', 'spjut', 'metspo', 'korg']; // ett material eller en grupp av redskap (GORS)
const slagAv = (g: string) => GORS[g] ?? [g];
// priset hos den grannklan som betalar bäst bland dem som skickar handlare, gånger grundvärdet (steg 10.5.14), så som den som
// handlar för byn tror att det är (trorPris, steg 10.5.15)
export const handelsPris = (s: State, k: string) => { const p = forByn(s); let b = 0, n = 0; for (const kl of bynsGrannar(s)) if (kl.inst > KLAN.handelMin) { b = Math.max(b, trorPris(p, kl.rad, k)); n++; } return n ? b : 1; };
// slagen ett pris i samtal kan handla om: byns handelsvaror och det handlaren har med sig
let prisSlagen: string[] | undefined;
const handelsSlag = () => prisSlagen ??= HANDELSVAROR.flatMap(slagAv).filter(k => grundvarde(k) > 0);
// gästen g från en grannklan berättar för p vad ett slag kostar hos sin klan, eller med chansen MINNE.prisGranne hos en annan
// klan och då ett led längre bort (steg 10.5.15)
export function prisIPrat(s: State, p: Person, g: Person, extra: string[] = []) {
  const hem = g.gast?.klan, kl = klanerOf(s);
  if (hem === undefined || !kl.length || p.gast) return;
  const slag = [...new Set([...handelsSlag(), ...extra.filter(k => !arPengar(k) && grundvarde(k) > 0)])];
  const sl = pick(s, slag, 'handel'), annan = kl.length > 1 && rnd(s, 'handel', p) < MINNE.prisGranne;
  const k = annan ? pick(s, kl.filter(x => x.id !== hem), 'handel') : klanById(s, hem);
  const gr = rnd(s, 'handel', p) < MINNE.prisGrupp ? gruppAvKrok(sl) : undefined; // ibland hela gruppen: "maten är dyr hos oss" (steg 11.6.4)
  if (k?.rad !== undefined) larPris(s, p, k.rad, gr ? 'grupp:' + gr : sl, annan ? MINNE.prisPrat * MINNE.prisPrat : MINNE.prisPrat, g.id);
}
// arbetstimmarna för saken och dess material (materialet räknat i sitt grundvärde, som är arbetstimmar)
const timmarFor = (k: string) => { let t = (SAKER[k]?.skaffa?.min ?? 60) / 60; for (const [m, n] of Object.entries(SAKER[k]?.skaffa?.av ?? {})) t += n * grundvarde(m) / ARBETE; return t; };
export const silverPerTimme = (s: State, k: string) => grundvarde(k) * handelsPris(s, k) / Math.max(1e-9, timmarFor(k));
// det som finns av gruppen eller materialet g över bufferten, alla ägare räknade: slagen, finast först
function overBufferten(s: State, g: string): string[] {
  if (!GORS[g]) return Array(Math.max(0, Math.floor(amountOf(s, g) - (arMaterial(g) ? villHaAv(s, g) : 0) + 1e-9))).fill(g);
  const ks = tingOf(s).filter(t => tingNas(s, t)).map(t => t.halv ? t.halv.gor : t.k).filter(k => GORS[g].includes(k)).sort((a, b) => silverVarde(s, b) - silverVarde(s, a));
  return ks.slice(0, Math.max(0, ks.length - villGrupp(s, g)));
}
const silverVarde = (s: State, k: string) => grundvarde(k) * handelsPris(s, k);
// materialet till ett av slaget k finns över bufferten
const materialOver = (s: State, k: string) => Object.entries(SAKER[k]?.skaffa?.av ?? {}).every(([m, n]) => amountOf(s, m) - (arMaterial(m) ? villHaAv(s, m) : 0) >= n - 1e-9);
export interface HandelsMal { k: string; n: number; till: number; kvar: number } // slaget, så många till, så många över bufferten byn vill ha av det och den del av silvret som är kvar att fylla
export function handelsMalRakna(s: State) {
  s.handelsMal = undefined;
  const sorter = handlarKrok.sorter(s); // de sorter grannbyarna skulle skicka (byhandling.ts)
  if (!sorter.length) return; // ingen grannby kan skicka en handlare: inga varor att göra för den (steg 12.1.64)
  const medel = (f: (x: typeof HANDLARSORTER[string]) => number) => sorter.reduce((a, x) => a + f(HANDLARSORTER[x]), 0) / sorter.length;
  const silver = medel(x => (x.silver[0] + x.silver[1]) / 2), pack = medel(x => HANDLAR_UTR[x.utr].vikt * (1 - HANDEL.fylla));
  let varde = 0, vikt = 0;
  const over = new Map<string, number>();
  for (const g of HANDELSVAROR) { const ks = overBufferten(s, g); for (const k of ks) { varde += silverVarde(s, k); vikt += viktOf(k); over.set(k, (over.get(k) ?? 0) + 1); } }
  const vuxna = living(s).filter(p => !p.gast && ageOf(p, s.now) >= ALDER.vuxen);
  let bast: string | undefined, bv = 0;
  for (const g of HANDELSVAROR) for (const k of slagAv(g)) {
    if (!SAKER[k]?.skaffa || !materialOver(s, k) || !vuxna.some(p => canMake(s, p, k))) continue;
    const v = silverPerTimme(s, k);
    if (v > bv + 1e-9) { bast = k; bv = v; }
  }
  if (!bast) return;
  const n = Math.floor(Math.min((silver - varde) / silverVarde(s, bast), (pack - vikt) / viktOf(bast)) + 1e-9);
  if (n < 1) return;
  s.handelsMal = { k: bast, n, till: (over.get(bast) ?? 0) + n, kvar: clamp((silver - varde) / silver, 0, 1) };
}
// så många av materialet k över bufferten som byn vill ha för handeln (repet tvinnas till bufferten plus det)
export const handelsTill = (s: State, k: string) => s.handelsMal?.k === k ? s.handelsMal.till : 0;

// sorterna av handlare (steg 4.5.4.16 och 11.6.10): sorten följer hembyn, inte huvudbyn. En by skickar den sista sorten i
// registret som den har råd med och kan utrusta (radHandlarSort i byhandling.ts): rik är husen och varorna per person som andel av
// RAD.rikPer, djur att byns mark ger bete åt dragdjur (radDjur), och tek tekniken byn behöver (packsadeln görs med samma
// teknik som ryggsäcken; vagnen kommer med 11.11.2). Sorten bestämmer utrustningen (HANDLAR_UTR) och silvret; varorna
// i HANDLARVAROR är desamma för alla sorter
export interface HandlarSortDef { namn: string; utr: string; rik: number; djur?: true; tek?: string; silver: readonly [number, number] }
export const HANDLARSORTER: Record<string, HandlarSortDef> = {
  vandrande: { namn: 'Vandrande handlare', utr: 'ryggsack', rik: 0, get silver() { return HANDEL.silver as unknown as readonly [number, number]; } }, // silver: det hen har med sig (balanstalet)
  packdjur: { namn: 'Handlare med packdjur', utr: 'packdjur', rik: 1, djur: true, tek: 'ryggsack', silver: [20, 50] },
  vagn: { namn: 'Handlare med vagn', utr: 'vagn', rik: 1.5, djur: true, tek: 'vagn', silver: [40, 90] },
};
// varorna handlarna har med sig: slaget, hur många åt gången, hur ofta (vikt). Hela saker
// farg: plagget är färgat i en färg ur FARGER; inne: behållaren är full av vätskan; tek: tekniken byn behöver för att skicka
// varan, när den inte är sakens egen (steg 15.3.11)
export interface HandlarVaraDef { k: string; n: [number, number]; vikt: number; farg?: true; inne?: VatskaId; tek?: string }
export const HANDLARVAROR: HandlarVaraDef[] = [
  { k: 'flinta', n: [1, 3], vikt: 3 },
  { k: 'rep', n: [2, 5], vikt: 3 },
  { k: 'skinn', n: [1, 3], vikt: 2 },
  { k: 'vargskinn', n: [1, 2], vikt: 1 },
  { k: 'torrkott', n: [2, 5], vikt: 2 },
  { k: 'torrfisk', n: [2, 5], vikt: 2 },
  { k: 'ben', n: [2, 4], vikt: 1 },
  { k: 'rovfron', n: [2, 5], vikt: 1 },
  { k: 'linfron', n: [2, 4], vikt: 1 }, // steg 7.7.7
  { k: 'vejdefron', n: [2, 4], vikt: 1 }, { k: 'krapp', n: [1, 3], vikt: 1 }, // färgväxterna (steg 13.3.2)
  { k: 'korn', n: [3, 6], vikt: 1 },
  { k: 'salt', n: [2, 5], vikt: 1 },
  { k: 'kalfron', n: [2, 5], vikt: 1 }, { k: 'bonor', n: [2, 5], vikt: 1 }, // steg 9.7.8
  { k: 'jordgubbsplanta', n: [2, 4], vikt: 1 }, // steg 9.7.9
  { k: 'appelplanta', n: [1, 2], vikt: 1 }, // steg 9.7.13 // saltet (steg 9.6.19): kommer från byarna vid havet // säden (steg 9.6.11): byn får sitt första korn av handlarna
  { k: 'artfron', n: [2, 5], vikt: 1 },
  { k: 'levfar', n: [1, 2], vikt: 1 }, { k: 'levget', n: [1, 2], vikt: 1 }, { k: 'levko', n: [1, 1], vikt: 1 }, { k: 'levoxe', n: [1, 1], vikt: 1 }, { k: 'levhast', n: [1, 1], vikt: 1 }, // steg 10.10.1 och 10.10.3: kon och dragdjuren
  { k: 'levhons', n: [3, 5], vikt: 1 }, // steg 9.8.5 och 9.8.10: får och getter som går med handlaren
  { k: 'kniv', n: [1, 1], vikt: 2 },
  { k: 'yxa', n: [1, 1], vikt: 1 },
  { k: 'jarnyxa', n: [1, 1], vikt: 1 }, { k: 'jarnkniv', n: [1, 1], vikt: 1 }, { k: 'lie', n: [1, 1], vikt: 1 }, // järnsakerna (steg 13.1.12): från en by som kan smida, med priset ur sakens värde
  { k: 'benflojt', n: [1, 1], vikt: 1 },
  { k: 'honung', n: [2, 4], vikt: 1 }, { k: 'bivax', n: [1, 3], vikt: 1 }, // steg 10.10.26: honung till mjödet och vax till ljus åt en by utan bin
  // fas 13:s saker (steg 15.3.11): läder och stövlar, färgade plagg, cider i en stor kruka och surkål
  { k: 'lader', n: [1, 3], vikt: 1 }, { k: 'stovlar_lader', n: [1, 1], vikt: 1 },
  { k: 'skjorta_lintyg', n: [1, 1], vikt: 1, farg: true, tek: 'fargning' }, { k: 'tunika_lintyg', n: [1, 1], vikt: 1, farg: true, tek: 'fargning' }, { k: 'sjal_ylle', n: [1, 1], vikt: 1, farg: true, tek: 'fargning' },
  { k: 'lerkruka_stor', n: [1, 1], vikt: 1, inne: 'cider', tek: 'bryggkar' }, // tekniken som brygger cidern (BRYGD i brygg.ts)
  { k: 'surkal', n: [2, 5], vikt: 1 },
];
// en vara ur raden rad (ett redskap, en i taget): färgen dras med rand ur färgerna, och behållaren är full
export const handlarVaraAv = (rad: HandlarVaraDef, rand: () => number): HVara => ({ k: rad.k, n: 1, q: 2,
  ...rad.farg ? { farg: FARG_LIST[Math.floor(rand() * FARG_LIST.length)] } : {},
  ...rad.inne ? { inne: { v: rad.inne, n: varaKrok.rymmer(rad.k) } } : {} });
// så mycket en behållare rymmer (karRymmer i vatskor.ts, som sätts i steg.ts: vatskor.ts läses efter den här filen)
export const varaKrok = { rymmer: (_k: string) => 1 };
// det i varan som sitter på tinget: kartan, färgen och vätskan (steg 15.3.11)
export const varaExtra = (w: { skrift?: Skrift; farg?: string; inne?: Ting['inne'] }) => ({ ...w.skrift ? { skrift: w.skrift } : {}, ...w.farg ? { farg: w.farg } : {}, ...w.inne ? { inne: { ...w.inne } } : {} });
const sammaExtra = (a: HVara, b: Vara) => a.skrift === b.skrift && a.farg === b.farg && a.inne?.v === b.inne?.v;

export interface HVara { k: string; n: number; q?: number; skrift?: Skrift; farg?: string; inne?: Ting['inne'] } // farg och inne: plaggets färg och vätskan i behållaren (steg 15.3.11) // skrift = kartan på bladet (steg 11.7.5)
export interface Handlare {
  id: number; // negativt, så att det aldrig är en bybos id (en part i ett byte, byte.ts); handlaren är personen med samma id i folket (steg 9.2.111, gast.ts): namnet, hemmet, klanen, kroppen, färdigheten Handel och var hen står
  mx: number; my: number; // vart hen går
  fackla?: { x: number; y: number }; // rutan där facklan står uppsatt vid lägret när det är mörkt (steg 12.1.152)
  fran: { x: number; y: number; t: number }; framme: number; // varifrån och när hen började gå, och när hen är framme (bilden ritar hen på vägen)
  fas: 'kommer' | 'vantar' | 'handlar' | 'gar'; // vantar: framme, väntar på kvällen (steg 4.5.4.11)
  valkomst?: { x: number; y: number }; valkommen?: true; // välkomnandet (steg 10.3.23): maten hen går till först, och att hen fått den
  kvall?: number; // när hen lägger ut filten (vantar)
  kom: number; // när hen kom fram till filten
  gar: number; // när hen går hem igen
  ut: { x: number; y: number }; // där hen kom in på kartan och går ut igen
  utr: string; // utrustningen (HANDLAR_UTR)
  sort: string; // vilken sorts handlare (HANDLARSORTER)
  djur?: TamArtId; // packdjurets art, häst eller oxe som hembyn har (steg 11.11.5); djuret är hens utrustning och inget djur i byn
  fordon?: string; // släden i snö (steg 11.11.8)
  vagnar?: number; folj?: number[]; lager?: { x: number; y: number }; // karavanen (steg 11.11.6): vagnarna, följets id och lägret
  varor: HVara[]; // packningen: varorna och silvret bland dem (steg 16.3.121)
  bynKlar?: true; // byn har handlat med hen på det här besöket
  affar?: Affar; // affären som pågår (steg 4.5.7.4): en kund i taget
  ko?: number[]; // byborna som står i kö vid filten, först till kvarn (steg 4.4.1.5), utan den som handlar nu
  handlat?: number[]; // de som handlat med hen på det här besöket
  bytt?: { vem: string; fick: string; gav: string; m?: ByteMinne }[]; // bytena under besöket, för inforutan (m = hela bytet, steg 4.5.4.17)
}
// en affär med handlaren (steg 4.5.7.4): vem som handlar (en bybo, eller den som handlar för byn), hur långt den kommit,
// det hen vill få av handlaren (kop, som handlaren lägger på sin filt; silver när hen säljer), det hen bjuder (bud, på bybons
// filt), platserna hen hämtar budet från (hamta) och det hen redan lagt fram (framme), hur många nej det blivit, hur mycket
// av värdet hen bjuder nu (f), när någon senast var vid affären (t), hur länge budet tar (dur), när de blev överens (byt) och
// vart hen bär det köpta (hem)
export interface Affar {
  vem: number; namn: string; byn?: true;
  fas: 'fraga' | 'hamta' | 'bud' | 'plocka' | 'hem';
  kop: HVara[]; bud: Vara[]; salj?: true; andra?: true; // andra: byns andra affär under besöket, försäljningen efter köpet (steg 10.5.17)
  hamta: { x: number; y: number; k: string[] }[]; framme: string[];
  nej: number; f: number; t: number; dur?: number; byt?: number; hem?: { x: number; y: number };
  forsok?: ByteForsok[]; rel0?: number; arg?: string[]; bad?: number; /* silvret säljaren bad om senast (budNu) */ // buden, relationen före affären och argumenten (steg 5.4.6.1–5.4.6.2), för redogörelsen
}
// vad handlaren gör just nu (inforutan, steg 4.5.7.4)
export function handlarFas(h: Handlare) {
  if (h.fas !== 'handlar') return h.fas === 'kommer' ? 'På väg till byn' : h.fas === 'vantar' ? 'Väntar på kvällen' : 'På väg hem';
  const a = h.affar;
  return !a || a.fas === 'hem' ? 'Väntar på kunder' : a.fas === 'fraga' ? 'Lägger fram varor' : a.fas === 'hamta' ? `Väntar medan ${a.namn} hämtar varor` : a.fas === 'bud' ? `Förhandlar med ${a.namn}` : 'Packar ner';
}
const mellan = (s: State, [a, b]: readonly [number, number] | number[]) => a + rnd(s, 'handel') * (b - a);
const heltMellan = (s: State, [a, b]: readonly [number, number] | number[]) => a + Math.floor(rnd(s, 'handel') * (b - a + 1));
export const kgOf = (v: HVara[]) => v.reduce((a, w) => a + w.n * viktOf(w.k), 0);
// det utrustningen rymmer: med ett djur (steg 11.11.5) ryggsäcken plus djurets lass med fordonet (FORDON i fordon.ts)
export function utrVikt(utr: string, djur?: TamArtId, vagnar = 1, fordon?: string) {
  const u = HANDLAR_UTR[utr], f = (fordon ?? u?.fordon) && FORDON[fordon ?? u!.fordon!]; // fordon: släden i stället för vagnen i snö (steg 11.11.8)
  return f && djur ? HANDLAR_UTR.ryggsack.vikt + vagnar * lassAv(f, { art: djur }) : u?.vikt ?? 0;
}
export const rymmer = (h: Handlare) => utrVikt(h.utr, h.djur, h.vagnar, h.fordon);
// handlarens fart: med packdjur djurets (artens snabbhet), så oxen kommer senare fram (steg 11.11.5)
export const handlarFart = (h: Pick<Handlare, 'djur'>) => HANDEL.fart * (h.djur ? tamArt(h.djur).snabb ?? 1 : 1);
// var packdjuret står (steg 11.11.5): en ruta från filten medan hen väntar och handlar, annars bakom hen på vägen
export function handlarDjur(s: State, h: Handlare, t: number): { x: number; y: number; art: TamArtId; full: boolean } | undefined {
  if (!h.djur) return undefined;
  const p = handlarPlats(s, h, t), full = kgOf(h.varor) > HANDLAR_UTR.ryggsack.vikt;
  if (h.fas === 'handlar' || h.fas === 'vantar') return h.vagnar ? undefined : { x: p.x + 1, y: p.y, art: h.djur, full }; // karavanens djur står i lägret (steg 11.11.6)
  const dx = h.mx - h.fran.x, dy = h.my - h.fran.y, d = Math.hypot(dx, dy) || 1;
  return { x: p.x - dx / d * 0.8, y: p.y - dy / d * 0.8, art: h.djur, full };
}


// sorten när ingen by gett hen en last (testläget): den vandrande
const sortFor = (_s: State) => 'vandrande';
// varorna en handlare har med sig: dragna ur HANDLARVAROR tills de är värda nog eller packningen är full
export function packa(s: State, kg: number): HVara[] {
  const mal = mellan(s, HANDEL.vardeVaror), ut: HVara[] = [], rader = HANDLARVAROR;
  let varde = 0;
  for (let i = 0; i < 30 && varde < mal; i++) {
    const tot = rader.reduce((a, v) => a + v.vikt, 0);
    let x = rnd(s, 'handel') * tot, rad = rader[0];
    for (const v of rader) { x -= v.vikt; if (x < 0) { rad = v; break; } }
    if (!SAKER[rad.k]) continue;
    const n = heltMellan(s, rad.n);
    if (kgOf(ut) + n * viktOf(rad.k) > kg * HANDEL.fylla) continue;
    const f = ut.find(w => w.k === rad.k && !SAKER[rad.k]!.redskap);
    if (f) f.n += n; else if (SAKER[rad.k]!.redskap) for (let j = 0; j < n; j++) ut.push(handlarVaraAv(rad, () => rnd(s, 'handel'))); else ut.push({ k: rad.k, n });
    varde += n * vardeOf(ut[ut.length - 1]);
  }
  return ut;
}

// lasten ur byns rad (steg 11.6.9): packas i byhandling.ts (packaRad), och det hen har kvar och har köpt går hem till raden
export interface HandlarLast { varor: HVara[]; silver: number; sort: string; djur?: TamArtId; vagnar?: number; folk?: number; fordon?: string } // djur: packdjurets art (steg 11.11.5); vagnar och folk: karavanen (steg 11.11.6)
// det handlaren bär hem till raden: packningen, silvret bland varorna (fardHem i byhandling.ts tar dem i raden med radTar)
export const handlarHemLast = (h: Handlare): HandlarLast => ({ varor: h.varor.map(w => ({ ...w })), silver: 0, sort: h.sort ?? 'vandrande', ...h.djur ? { djur: h.djur } : {}, ...h.vagnar ? { vagnar: h.vagnar, folk: 1 + (h.folj?.length ?? 0) } : {} });

// platsen för handeln (steg 4.5.7.3): där handlaren står, med hens filt framför sig, bybons filt mitt emot och den som handlar
// bakom den (BYTE.bakom, FILT_MOT). Allt det ska ligga på fri mark: ingen byggnad, station, möbel, lagerplats, hög, fält, stock
// eller annan filt (ledig i stationer.ts), och ingen husvägg alldeles intill, så att stigen till en dörr är fri. Platsen ligger
// HANDEL.avstand rutor från elden, och finns ingen fri plats där letar den längre bort
const FILT_BRED = 1; // filten räcker så här många rutor åt var sida om mitten
export function handelFri(s: State, x: number, y: number) {
  const X = Math.floor(x), Y = Math.floor(y), djup = Math.ceil(BYTE.bakom * 2 + FILT_MOT);
  for (let dy = -1; dy <= djup + 1; dy++) for (let dx = -FILT_BRED - 1; dx <= FILT_BRED + 1; dx++) {
    const tx = X + dx, ty = Y + dy, kant = dy < 0 || dy > djup || Math.abs(dx) > FILT_BRED;
    if (!inMap(tx, ty)) return false;
    if (kant ? !!bitAt(s, tx, ty) : !ledig(s, tx, ty) || !filtFri(s, tx, ty)) return false; // (steg 9.2.44)
  }
  return !(s.filtar ?? []).some(f => f.x > X - FILT_BRED - 2 && f.x < X + FILT_BRED + 3 && f.y > Y - 2 && f.y < Y + djup + 3);
}
function filtPlats(s: State) {
  const e = eldPlats(s), m = bynsMitt(s);
  for (let r = 1; r <= W / 2; r++) for (let i = 0; i < 24; i++) {
    const v = rnd(s, 'handel') * Math.PI * 2, x = Math.round(m.x + Math.cos(v) * r), y = Math.round(m.y + Math.sin(v) * r);
    if (x < 2 || y < 2 || x >= W - 2 || y >= H - 6) continue;
    const ut = utanforByn(s, x, y);
    if (ut < HANDEL.avstand || ut > HANDEL.avstand + HANDEL.letaLangre || !handelFri(s, x, y)) continue;
    return { x: x + 0.5, y: y + 0.5 };
  }
  const f = freeNear(s, e.x + 0.5, e.y + 2.5), n = filtNara(s, f.x, f.y + BYTE.bakom, 0); // filten ligger fritt (steg 9.2.44)
  return { x: n.x, y: n.y - BYTE.bakom };
}

// en handlare kommer in från kanten som pekar mot grannbyn hen kommer från (kantMot, steg 11.2.22); har grannbyn ingen plats
// i världen från kanten närmast byn (en av de två närmaste, slumpat), på land
function kommer(s: State, tvinga?: boolean, rad?: number) {
  const fran = rad === undefined ? undefined : klanerOf(s).find(k => k.rad === rad);
  const gick = s.varld?.farder?.find(x => x.handlare && x.fran === rad && x.t2 === undefined)?.folk?.[0]; // den som gav sig av på färden (steg B.39)
  const gp = fran && gick !== undefined ? fran.personer.find(q => q.namn === gick && q.roll === 'handlare') : undefined;
  const kh = fran ? gp ? { klan: fran, person: gp } : klanHandlare(s, fran) : rad === undefined ? handlarKlan(s, tvinga) : undefined; // byn som skickade hen, eller (testläget) vilken som helst
  if (!kh) return false;
  const e = eldPlats(s), m = getMap(s.seed), mal = filtPlats(s);
  const k = () => kanterna(e.x, e.y).filter(p => m.tiles[Math.floor(p.y) * W + Math.floor(p.x)] !== T.Vatten);
  const ut = kantMot(s, kh.klan.id) ?? (k().length ? k()[Math.floor(rnd(s, 'handel') * Math.min(2, k().length))] : { x: 0.5, y: e.y + 0.5 });
  const fard = rad === undefined ? undefined : s.varld?.farder?.find(x => x.handlare && x.fran === rad && x.t2 === undefined), last = fard?.last; // lasten byn gav hen (steg 11.6.9)
  const sex = kh.person.sex, sort = last?.sort ?? sortFor(s), utr = HANDLARSORTER[sort].utr;
  const nr = s.handlarNr = (s.handlarNr ?? 0) + 1;
  const h: Handlare = {
    id: -nr, mx: mal.x, my: mal.y, fran: { x: ut.x, y: ut.y, t: s.now }, framme: 0,
    fas: 'kommer', kom: 0, gar: 0, ut: { x: ut.x, y: ut.y }, utr, sort, varor: [],
    ...last?.djur && HANDLAR_UTR[utr]?.fordon ? { djur: last.djur } : {}, // packdjuret hembyn gav hen (steg 11.11.5)
    ...last?.vagnar && last.djur ? { vagnar: last.vagnar } : {}, // karavanens vagnar (steg 11.11.6)
    ...last?.fordon ? { fordon: last.fordon } : {}, // släden i snö (steg 11.11.8)
  };
  h.framme = s.now + Math.hypot(mal.x - ut.x, mal.y - ut.y) / handlarFart(h) * SEC;
  const nyckel = gastNyckel(kh.klan.id, kh.person.namn), fodd = kh.person.fodd ??= foddNar(s.seed, nyckel, 'handlare', s.now); // samma person varje gång, drar ingen slump
  // handlaren är en person bland folket (steg 9.2.111, gast.ts), med samma id som i bytena
  const hpers = nyGast(s, { id: h.id, namn: kh.person.namn, sex, fodd, rad: { sort: 'handlare', klan: kh.klan.id, hem: kh.klan.hem }, x: ut.x, y: ut.y, nyckel, skill: { handel: heltMellan(s, HANDEL.handel) } });
  { const egen = hemRad(s); if (s.varld && egen !== undefined) { const hb = byPlats(s.varld, egen); if (hb) radBesoker(s.varld, kh.klan.rad, hb.nr); { const hr = radNr(s.varld, kh.klan.rad), hv = radNr(s.varld, egen); if (hr && hv) radHor(s.varld, hr, hv); } trampaFard(s, kh.klan.rad, egen, sallskapTyngd(last?.folk ?? 1)); } } // handlarens by har besökt huvudbyn (steg 11.4.10), och hen trampade vägen (steg 11.5.1)
  gastKommer(s, hpers); // samma person som förra gången, om hen varit här (steg 9.2.114), med det hens by känner, också från färden hit
  if (h.vagnar) karavanFolje(s, h, kh.klan.id, kh.klan.hem, (last?.folk ?? 1) - 1, mal, ut, i => fard && handlarKrok.person(s, fard, i + 1)); // följet och lägret (steg 11.11.6)
  sattAntal(h.varor, 'silver', last ? last.silver : heltMellan(s, HANDLARSORTER[sort].silver)); // silvret ligger bland varorna i packningen (steg 16.3.121)
  h.varor.push(...last ? last.varor : packa(s, ledigt(h)));
  handlarKarta(s, h); // ibland en karta över det hens by känner (steg 11.7.5)
  turnePrat(s, kh.klan.rad, hpers); // hen talar om den som uppträdde i hens by (steg 11.8.18)
  if (fard) delete fard.last; // lasten bärs nu av hen
  if (fard?.pack) for (const g of [hpers, ...s.people.filter(q => h.folj?.includes(q.id))]) g.gast!.mat = 0; // de äter ur färdens packning (gastMatKrok, steg 16.3.590)
  const smitta = barSmitta(s); if (smitta) hpers.smitta = smitta; // ibland bär hen en sjukdom utifrån (steg 9.5.5)
  s.handlare = h;
  count(s, 'handlare');
  log(s, `En handlare, ${hpers.name} från ${kh.klan.namn} vid ${hpers.gast!.hem!}, kommer gående mot byn.`, 'world');
  return true;
}

// turnén (steg 11.8.18): en handlare från en by där någon från huvudbyn nyss uppträtt har sett det och talar om det som ett rykte
export function turnePrat(s: State, rad: number | undefined, h: Person) {
  const r = rad !== undefined && s.varld ? radNr(s.varld, rad) : undefined, tu = r?.turne, p = tu ? s.people.find(x => x.id === tu.id && alive(x)) : undefined;
  if (!r || !tu || !p || s.now - tu.t > BYREL.turneMinns * DAY) return;
  handelse(s, p, 'turne', undefined, r.namn, h);
}
// handlarens karta (steg 11.7.5): med chansen HANDEL.karta per besök bär hen en karta, ritad i hens by, över platserna hen känner
// (gastKommer), högst SKRIFT.kartMax, de säkraste först, i vanlig kvalitet
function handlarKarta(s: State, h: Handlare) {
  if (!s.varld || rnd(s, 'handel') >= HANDEL.karta) return;
  const p = hp(s, h), egen = hemPlats(s)?.nr;
  const pl = (p.lardomar ?? []).filter(l => l.k === 'ort' && l.a !== egen).sort((a, b) => b.c - a.c || b.v - a.v).slice(0, SKRIFT.kartMax);
  if (!pl.length) return;
  const kid = -(s.handlarNr ?? 0) - 1e6; // ett eget nummer, så att avskrifterna av kartan hör ihop
  const titel = `Kartan från ${p.gast?.hem ?? 'en grannby'}`;
  h.varor.push({ k: 'blad', n: 1, q: NORMAL, skrift: { slag: 'karta', q: NORMAL, av: { id: p.id, namn: p.name }, t: s.now, titel, text: titel, platser: pl.map(l => ({ nr: l.a, v: Math.min(O_KANT, l.v), t: l.t })), kid } });
  count(s, 'handlarKarta');
}

// handlaren från byn rad har kommit fram till kartans kant (byhandling.ts, steg 11.6.8) och går in när det är fritt
export function handlarFram(s: State, rad: number) { (s.handlarVantar ??= []).push(rad); }
// handlaren har gått från byn: färden hem på världskartan börjar (krok, så att handel.ts inte laddar byhandling.ts)
export const handlarKrok = { person: (_s: State, _f: import('./byhandling').RadFard, _i: number): { namn: string; sex: 'm' | 'k'; fodd?: number } | undefined => undefined, hem: (_s: State, _rad: number, _last?: HandlarLast) => {}, borta: (_s: State, _rad: number) => {}, sorter: (_s: State): string[] => [] }; // borta: hen dog i byn; last: det hen bär hem; sorter: de sorter grannbyarna skulle skicka (steg 11.6.10)
const handlarHem = (s: State, rad: number, h?: Handlare) => handlarKrok.hem(s, rad, h ? handlarHemLast(h) : undefined);
const handlarBorta = (s: State, h: Handlare) => { const kl = hp(s, h).gast?.klan, rad = kl !== undefined ? klanById(s, kl)?.rad : undefined; if (rad !== undefined) handlarKrok.borta(s, rad); foljetGar(s, h); };

// testläget (steg 4.5.4.4): en handlare skickas till byn nu, från vilken grannklan som helst, och en rad i Händelser säger
// varifrån (steg 4.5.6.4). Svarar med raden, eller skälet till att ingen kan komma just nu (handlarHinder)
export const handlarHinder = (s: State) => s.handlare ? 'Det finns redan en handlare i byn' : !klanerOf(s).length ? 'Byn har inga grannar än' : undefined;
export function skickaHandlare(s: State): { ok: boolean; text: string } {
  const h = handlarHinder(s);
  if (h) return { ok: false, text: h };
  if (!kommer(s, true)) return { ok: false, text: 'Ingen handlare kunde komma' };
  const t = s.handlare!, text = `Testläget: handlaren ${hp(s, t).name} kommer från ${vaderstreck(s, hp(s, t).x, hp(s, t).y)}.`;
  log(s, text, 'world');
  return { ok: true, text };
}

// nästa gång klockan är kl (timmar), efter t
function nastaKl(t: number, kl: number) { return t + ((kl - hourOf(t) + 24) % 24 || 24) * HOUR; } // precis på klockslaget: nästa dygn
const kvallNu = (t: number) => hourOf(t) >= HANDEL.kvall && hourOf(t) < HANDEL.sentKvall;
// framme vid filtens plats: på kvällen breds filten ut, annars väntar hen på kvällen (steg 4.5.4.11)
function framme(s: State, h: Handlare) {
  // handlaren ska välkomnas (steg 10.3.23): när byn följer budet går hen först till maten närmast och äter där, sedan till filten
  const P = hp(s, h);
  if (h.valkomst) { P.x = h.valkomst.x; P.y = h.valkomst.y; valkomnaHandlare(s, h); delete h.valkomst; gaTill(s, h); return; }
  if (!h.valkommen && valkomnas(s)) {
    h.valkommen = true;
    const m = matHog(s, P.x, P.y);
    if (m) { h.valkomst = m; gaTill(s, h); return; }
  }
  P.x = h.mx; P.y = h.my;
  if (kvallNu(s.now)) { lagUt(s, h); return; }
  h.fas = 'vantar'; h.kvall = nastaKl(s.now, HANDEL.kvall);
  log(s, `${hp(s, h).name} har kommit fram och väntar på kvällen, när byn har arbetat klart.`, 'world');
}
// filten breds ut med varorna, och handlaren går på morgonen
function lagUt(s: State, h: Handlare) {
  h.fas = 'handlar'; h.kom = s.now; h.gar = nastaKl(s.now, HANDEL.morgon); h.kvall = undefined;
  (s.filtar ??= []).push({ x: hp(s, h).x, y: hp(s, h).y + BYTE.bakom, slut: h.gar, varor: [], handlare: h.id, vem: h.id, par: nyttPar(s) }); // varorna ligger kvar i packningen (steg 4.5.7.4)
  grannRedskap(s, h.varor);
  log(s, `${hp(s, h).name} har brett ut en filt strax utanför byn och väntar på kunder.`, 'world'); { const P = hp(s, h), u = bestamd(HANDLAR_UTR[h.utr].namn); notis(s, 'gast', berattelse(s, 'n_gast', h.id, { handlare: P.name, hem: P.gast!.hem!, natt: kvallNu(s.now), utr: u[0], full: u[1] === 'det' ? 'fullt' : 'full' }), [], { x: Math.floor(P.x), y: Math.floor(P.y) }); } // notisens mall (steg 15.2.13)
  if (forstaGang(s, 'handlareFramme')) { const P = hp(s, h), u = bestamd(HANDLAR_UTR[h.utr].namn); kronikaBer(s, 'k_forstaHandlare', h.id, { namn: P.name, by: P.gast!.hem!, utr: u[0], full: u[1] === 'det' ? 'fullt' : 'full' }); }
}

// ett redskap byn inte kan göra drar åt Förnyelse (steg 13.9.3): var och en ser varje sådant redskap på filten
export function grannRedskap(s: State, varor: HVara[]) {
  const folk = living(s).filter(p => !p.gast);
  for (const k of new Set(varor.map(v => v.k))) { const tek = SAKER[k]?.skaffa?.tek; if (SAKER[k]?.redskap && tek && !folk.some(p => knows(p, tek))) allaBarn(s, 'grannRedskap', (SAKER[k]!.namn ?? k).toLowerCase()); }
}
// handlaren går: filten plockas ihop och hen går tillbaka mot kanten
function gar(s: State, h: Handlare, tyst = false) {
  packaIhop(s, h);
  // handlaren som inte fick handla när handeln är stängd märker det (Påbud som säger inte, steg 15.4.3)
  if (!h.bytt?.length && pabud(s, 'handel') < 0) { const k = klanById(s, hp(s, h).gast!.klan); if (k) { klanHandelse(s, k, 'ingenAffar'); count(s, 'handel_ingenAffar'); } }
  h.fas = 'gar'; h.mx = h.ut.x; h.my = h.ut.y; h.fran = { x: hp(s, h).x, y: hp(s, h).y, t: s.now }; h.framme = s.now + Math.hypot(h.mx - hp(s, h).x, h.my - hp(s, h).y) / handlarFart(h) * SEC;
  if (!tyst) log(s, `${hp(s, h).name} plockade ihop sin filt och gick hemåt.`, 'world');
}
// affären som pågår slutar och filtarna plockas ihop
function packaIhop(s: State, h: Handlare) {
  glomIrritation(s, h);
  if (h.affar) { const p = byId(s, h.affar.vem); slut(s, h, h.affar, p && alive(p) ? p : undefined); } // en affär som pågår slutar
  h.affar = undefined;
  const par = s.filtar?.find(f => f.handlare === h.id)?.par;
  if (s.filtar) { s.filtar = s.filtar.filter(f => f.handlare !== h.id && (par === undefined || f.par !== par)); if (!s.filtar.length) delete s.filtar; }
}
// tornadon (steg 6.4.12): handlaren drabbas som en bybo. Dör hen (dod) är hen och packningen borta, och filtarna plockas
// ihop. Annars flyger hen till platsen till, en del av varje vara i packningen går sönder (del, och r avgör hur en rest
// avrundas), och hen går hem
export function handlarTornado(s: State, h: Handlare, dod: boolean, del: number, r: number, till?: { x: number; y: number }) {
  if (dod) {
    handlarBorta(s, h);
    packaIhop(s, h);
    const P = hp(s, h);
    dodHemma(s, P); // död också för sin hemby (steg 16.3.426)
    gastGar(s, h.id); // hen och packningen är borta (steg 9.2.111)
    s.handlare = undefined;
    count(s, 'handlareDogTornado'); log(s, `Handlaren ${P.name} från ${P.gast!.hem!} dog i tornadon.`, 'world');
    notis(s, 'gast', `Handlaren ${P.name} från ${P.gast!.hem!} dog i tornadon.`, [], { x: Math.floor(P.x), y: Math.floor(P.y) });
    return;
  }
  let sonder = 0;
  for (const w of h.varor) { const n = Math.min(w.n, Math.floor(w.n * del + r)); w.n -= n; sonder += n; }
  h.varor = h.varor.filter(w => w.n >= 1);
  if (till) { hp(s, h).x = till.x + 0.5; hp(s, h).y = till.y + 0.5; }
  gar(s, h, true);
  log(s, `Tornadon kastade handlaren ${hp(s, h).name} ${till ? 'en bit bort' : 'åt sidan'}${sonder ? ` och ${tal(sonder)} av varorna i packningen gick sönder` : ''}. ${stor(han(hp(s, h)))} går hem.`, 'world');
}

// handlaren dog av svält, kyla eller sjukdom (gastvardag.ts, steg 9.2.113): packningen tas ihop, besöket tar slut och nästa
// handlare kommer en annan gång. Kroppen ligger kvar bland folket
export function handlarenDog(s: State, h: Handlare) {
  handlarBorta(s, h);
  packaIhop(s, h);
  // lasten är herrelös där hen dog, och byn får ta den (steg 11.11.7); djuren och vagnarna går hem med följet
  const P = gastAv(s, h.id), items: Record<string, number> = {};
  for (const w of h.varor) if (w.n >= 1) items[w.k] = (items[w.k] ?? 0) + Math.floor(w.n);
  if (P && Object.keys(items).length) { dropLoad(s, { act: 'bara', phase: 'do', tx: P.x, ty: P.y, until: s.now, carry: 0, items } as Task, P.x, P.y); count(s, 'handlarlast_herrelos'); }
  h.varor = [];
  s.handlare = undefined;
}

// ---------- karavanen (steg 11.11.6) ----------
// lägret: från filten mot kanten där karavanen kom in, den första fria rutan på land minst KARAVAN.lager rutor utanför byns
// område; finns ingen, vid kanten
export function karavanLager(s: State, mal: { x: number; y: number }, ut: { x: number; y: number }) {
  const m = getMap(s.seed), d = Math.hypot(ut.x - mal.x, ut.y - mal.y) || 1;
  for (let k = 0; k <= d; k += 0.5) {
    const x = mal.x + (ut.x - mal.x) * k / d, y = mal.y + (ut.y - mal.y) * k / d, X = Math.floor(x), Y = Math.floor(y);
    if (!inMap(X, Y) || m.tiles[Y * W + X] === T.Vatten || m.tiles[Y * W + X] === T.Sten || bitAt(s, X, Y)) continue;
    if (utanforByn(s, X, Y) >= KARAVAN.lager) return { x: X + 0.5, y: Y + 0.5 };
  }
  return { x: ut.x, y: ut.y };
}
// följet är gäster av sorten folje ur samma by som ledaren, och lägret läggs ut
function karavanFolje(s: State, h: Handlare, klan: number, hem: string, n: number, mal: { x: number; y: number }, ut: { x: number; y: number }, vem: (i: number) => { namn: string; sex: 'm' | 'k'; fodd?: number } | undefined) {
  h.lager = karavanLager(s, mal, ut); h.folj = [];
  for (let i = 0; i < n; i++) {
    const v = vem(i), sex0 = rnd(s, 'handel') < 0.5 ? 'm' as const : 'k' as const, namn0 = makeName(s, sex0, 'handel'), sex = v?.sex ?? sex0, namn = v?.namn ?? namn0, age = 18 + rnd(s, 'handel') * 30;
    const id = nyttGastId(s), p = nyGast(s, { id, namn, sex, fodd: v?.fodd ?? s.now - age * DAY, rad: { sort: 'folje', klan, hem }, x: ut.x, y: ut.y, nyckel: (s.gastNr ?? 0) * 7919 + i });
    gastKommer(s, p); h.folj.push(id);
  }
  count(s, 'karavan_kom'); count(s, 'karavan_folje', n);
}
// lägret i bilden och i striden: tälten, vagnarna med sina djur och följets platser runt lägret (i rutor)
export function karavanLagret(h: Handlare) {
  if (!h.lager || !h.vagnar) return undefined;
  const { x, y } = h.lager, folk = 1 + (h.folj?.length ?? 0), talt = Math.ceil(folk / KARAVAN.taltPer);
  return {
    talt: Array.from({ length: talt }, (_, i) => ({ x: x - 1.5 + i * 1.6, y: y - 1.2 })),
    vagnar: Array.from({ length: h.vagnar }, (_, i) => ({ x: x - 1.5 + i * 1.6, y: y + 1.4, art: h.djur })),
    platser: (h.folj ?? []).map((_, i) => { const v = i / Math.max(1, folk - 1) * Math.PI * 2; return { x: x + Math.cos(v) * 0.9, y: y + Math.sin(v) * 0.6 }; }),
  };
}
// var den i följet med id är vid tiden t: hen går in bakom ledaren till lägret, sitter där medan ledaren väntar och handlar, och går
// ut när ledaren gått förbi lägret. Bilden frågar samma sak med sin tid (ui/gaster.ts), som handlarPlats
export function foljePlats(h: Handlare, id: number, t: number) {
  const i = h.folj?.indexOf(id) ?? -1, l = i < 0 ? undefined : karavanLagret(h); if (!l) return undefined;
  const vag = (fran: { x: number; y: number }, till: { x: number; y: number }, t0: number) => { const d = Math.hypot(till.x - fran.x, till.y - fran.y) || 1, f = clamp((t - t0) / (d / handlarFart(h) * SEC), 0, 1); return { x: fran.x + (till.x - fran.x) * f, y: fran.y + (till.y - fran.y) * f }; };
  const plats = l.platser[i], bakom = (i + 1) * 0.6 * SEC / handlarFart(h) * 1.6;
  return h.fas === 'kommer' ? vag(h.ut, plats, h.fran.t + bakom)
      : h.fas === 'gar' ? vag(plats, h.ut, h.fran.t + Math.hypot(h.lager!.x - h.fran.x, h.lager!.y - h.fran.y) / handlarFart(h) * SEC + bakom)
      : plats;
}
function foljeSteg(s: State, h: Handlare) {
  for (const id of h.folj!) {
    const p = s.people.find(q => q.id === id && q.gast && q.died === undefined), q = p && foljePlats(h, id, s.now);
    if (p && q) { p.x = q.x; p.y = q.y; }
  }
}
// följet lämnar kartan: när ledaren gått ut, dött eller gått hem
function foljetGar(s: State, h: Handlare) {
  for (const id of h.folj ?? []) gastGar(s, id);
  h.folj = [];
}

// var handlaren är vid tiden t när hen går: rakt från där hen började mot målet (hen går runt det som är i vägen, men det
// syns inte i byn). Bilden frågar samma sak med sin tid
export function handlarPlats(s: State, h: Handlare, t: number) {
  if (h.fas === 'handlar' || h.fas === 'vantar') return { x: hp(s, h).x, y: hp(s, h).y };
  const f = clamp((t - h.fran.t) / Math.max(1, h.framme - h.fran.t), 0, 1), m = h.valkomst ?? { x: h.mx, y: h.my };
  return { x: h.fran.x + (m.x - h.fran.x) * f, y: h.fran.y + (m.y - h.fran.y) * f };
}
// handlaren börjar gå där hen står, mot maten (välkomnandet) eller filten
function gaTill(s: State, h: Handlare) {
  const P = hp(s, h), m = h.valkomst ?? { x: h.mx, y: h.my };
  h.fran = { x: P.x, y: P.y, t: s.now }; h.framme = s.now + Math.hypot(m.x - P.x, m.y - P.y) / handlarFart(h) * SEC;
}
// mitt på rutan med den närmaste stacken mat
function matHog(s: State, x: number, y: number) {
  let best: { x: number; y: number } | undefined, bd = Infinity;
  for (const a of stacksOf(s)) {
    if (!isFood(a.k) || a.n < 1 || !garAttNa(s, a.x, a.y)) continue;
    const d = Math.hypot(a.x + 0.5 - x, a.y + 0.5 - y);
    if (d < bd) { bd = d; best = { x: a.x + 0.5, y: a.y + 0.5 }; }
  }
  return best;
}
function gaSteg(s: State, h: Handlare) {
  const p = handlarPlats(s, h, s.now);
  hp(s, h).x = p.x; hp(s, h).y = p.y;
  return s.now >= h.framme;
}

// varje slag (steg.ts): handlaren kommer, handlar och går
// en handlare som en by skickat (steg 11.6.8) går in när ingen annan handlare är i byn, men inte under istiden (raden
// handlaren som väntar i TAKTER, en gång i timmen, steg 12.1.107)
export function handlarVantarTimme(s: State) {
  if (s.handlare || !s.handlarVantar?.length || iIstiden(ageIndex(s)) && !s.infart?.klar) return;
  const rad = s.handlarVantar.shift()!;
  if (!s.handlarVantar.length) delete s.handlarVantar;
  if (!kommer(s, false, rad)) handlarHem(s, rad); // byn finns inte längre bland grannarna, eller alla därifrån är redan här (steg 16.3.246): hen går hem
}
export function handelSteg(s: State, _dtSec: number) {
  const h = s.handlare;
  if (!h) return;
  handlarFackla(s, h);
  if (h.fas === 'kommer') { if (gaSteg(s, h)) framme(s, h); }
  else if (h.fas === 'vantar') { if (s.now >= h.kvall!) lagUt(s, h); }
  else if (h.fas === 'handlar') {
    const P = hp(s, h), gar_ = s.now >= h.gar || P.gast!.vantaMat !== undefined;
    if (gar_ && !gastMatKrok.stannar(s, P)) gar(s, h);
    else {
      if (gar_ && h.gar < P.gast!.vantaMat!) { h.gar = P.gast!.vantaMat!; for (const f of s.filtar ?? []) if (f.handlare === h.id) f.slut = h.gar; } // räcker maten inte hem stannar hen, och filten ligger kvar (steg 16.3.558)
      glomAffar(s, h); visaFiltar(s, h);
    }
  }
  else if (gaSteg(s, h)) {
    const kl = hp(s, h).gast?.klan, rad = kl !== undefined ? klanById(s, kl)?.rad : undefined;
    gastGar(s, h.id, true); // hen har lämnat kartan (steg 9.2.111) och klanen sparar hen till nästa gång (steg 9.2.114)
    foljetGar(s, h); // och följet med hen (steg 11.11.6)
    s.handlare = undefined;
    if (rad !== undefined) handlarHem(s, rad, h); // och går hem till sin by på världskartan med det hen har kvar och köpt (steg 11.6.8 och 11.6.9)
  }
  if (h.folj?.length && s.handlare === h) foljeSteg(s, h); // karavanens följe (steg 11.11.6)
}

// filtarna mitt emot varandra (steg 4.5.4.13 och 4.5.7.4): handlaren lägger det kunden vill köpa på sin filt, och kunden lägger
// det hen hämtat till sitt bud på en egen filt mitt emot. När de är överens (byt) byter sakerna filt (ui/handel.ts), och när
// affären är klar är handlarens filt tom igen och kundens plockas ihop. Bara för bilden
export function visaFiltar(s: State, h: Handlare) {
  const hf = s.filtar?.find(f => f.handlare === h.id);
  if (!hf) return;
  const a = h.affar, lagt = !!a && a.fas !== 'fraga' && a.fas !== 'hem';
  hf.varor = lagt ? a.kop.map(w => ({ k: w.k, n: w.n, fran: h.id })) : [];
  hf.byt = lagt ? a.byt : undefined;
  let mot = filtMot(s, hf);
  if (mot && (!lagt || mot.vem !== a.vem)) { s.filtar = s.filtar!.filter(f => f !== mot); mot = undefined; }
  if (!lagt) return;
  const varor = a.bud.filter(w => a.framme.includes(w.k)).map(w => ({ k: w.k, n: w.t ? 1 : w.n, fran: a.vem }));
  if (!mot) s.filtar!.push(mot = { x: hf.x, y: hf.y + FILT_MOT, slut: h.gar, varor, vem: a.vem, par: hf.par, ...a.byn ? { byn: true as const } : {} });
  mot.varor = varor; mot.byt = a.byt;
}

// småprat med handlaren (steg 4.5.4.15): medan hen är i byn kan byborna som är nära småprata med hen, som med en bybo
// (samtalen i steg.ts, bubblan ur ui/prat.ts), också de som inte handlar. Samtalet påverkar
// humöret (en tanke) och relationen, som ett småprat mellan två bybor (steg 16.3.339): kemin är med i hur det går, och relationen
// är den som affärerna ändrar (gastRel). Kunskap om världen kommer i steg 11.1.4
export function pratMedHandlare(s: State, dtSec: number, events?: TalkEvent[]) {
  const h = s.handlare;
  if (!h || (h.fas !== 'vantar' && h.fas !== 'handlar')) return;
  const H = hp(s, h); // handlaren slås upp en gång
  for (const p of s.people) {
    if (!paKartan(p) || ageOf(p, s.now) < ALDER.smabarn || !horHar(s, p, H)) continue; // nära och utan vägg emellan, som alla samtal (steg 16.3.583)
    if (!isSocial(p) || h.affar) continue; // den som handlar och handlaren pratar bara om affären (steg 4.5.7.5)
    if (rnd(s, 'handel', p) >= dtSec / HANDEL.pratSek) continue;
    const r = gastRel(s, h, p);
    const out = r.chem * SAMTAL.utKemi + (stat(p, 'empati', s.now) + H.skill.handel) / SAMTAL.utEmpati - SAMTAL.utAvdrag + (rnd(s, 'handel', p) - 0.5) * SAMTAL.utBrus + (stat(p, 'karisma', s.now) - 8) / SAMTAL.charmDiv;
    tanke(p, out > 0 ? 'smaprat' : 'smapratTrogt', s.now, { namn: H.name, v: out > 0 ? HANDEL.pratTanke : -HANDEL.pratTanke, tid: HANDEL.pratTim * HOUR });
    r.op = clamp(r.op + SAMTALSSLAG['småprat'].v * out, -100, 100); r.talks++; // charmen är redan med i out
    events?.push({ a: p.id, b: h.id, kind: 'småprat', good: out > 0, t: s.now });
    if (out > 0) { prisIPrat(s, p, H, h.varor.map(w => w.k)); horOmGast(s, p, H, ORT.prat); } // när det går bra berättar handlaren vad något kostar hemma (steg 10.5.15) och var hen bor (steg 11.4.2)
    if (out > 0) gastPredika(s, H, p, 'småprat'); // den som kommer igen kan sprida sin hembys tro (steg 15.1.160)
    count(s, 'handlarPrat');
  }
}

// ---------- handeln (steg 4.4.1.3) ----------
// Handeln är ett byte som alla andra (bytaMed i behov.ts): båda lägger fram varor, var och en värderar efter sitt eget behov,
// och silvret jämnar ut skillnaden (växeln). Handlaren går med på ojämna byten till sin fördel, aldrig till sin nackdel: hen
// tar mer än grundvärdet för det hen ger bort (HANDEL.vinst), ger mindre för det byn har gott om och det hen redan bär, och det som är sällsynt där hen
// kommer ifrån högre (klanens pris, steg 10.5.14). Silvret är värt sitt grundvärde för alla. Hen köper aldrig mer än hen kan bära: när ryggsäcken är
// full tar hen bara emot silver, och då blir det vara mot vara eller silver. Byn handlar med det gemensamma förrådet genom
// ledaren (eller den äldsta vuxna), i två affärer per besök (steg 10.5.17): först köper byn det den och projekten saknar, sedan säljer den det den kan avvara.
// Byborna handlar med sina egna saker i steg 4.4.1.5, färdigheten Handel kommer i steg 4.4.1.4
const klanAv = (s: State, h: Handlare) => klanById(s, hp(s, h).gast!.klan);
export const ledigt = (h: Handlare) => rymmer(h) - kgOf(h.varor);
// hur många av slaget k det finns i varorna v, och att sätta det till n (silvret bland handlarens varor, steg 16.3.121)
export const antalI = (v: readonly { k: string; n: number }[], k: string) => v.reduce((a, w) => a + (w.k === k ? w.n : 0), 0);
// det handlaren säljer: varorna utom pengarna, som inte köps (steg 16.3.120)
const tillSalu = (h: Handlare) => h.varor.filter(w => !arPengar(w.k));
export function sattAntal(v: HVara[], k: string, n: number) {
  for (let i = v.length - 1; i >= 0; i--) if (v[i].k === k) v.splice(i, 1);
  if (n >= 1) v.push({ k, n });
}
// hur mycket handlaren redan har av slaget k (Knapphet, steg 16.3.113): vikten hen bär av det mot HANDEL.mycket av det packningen
// rymmer, 0 när hen inte bär något och 1 när hen har mycket av det. till = så många fler
const barAndel = (h: Handlare, k: string, till = 0) => Math.min(1, (kgOf(h.varor.filter(w => w.k === k)) + till * viktOf(k)) / Math.max(1e-9, HANDEL.mycket * rymmer(h)));
// hur mycket handlaren värderar en av slaget k, gånger grundvärdet (Knapphet, steg 16.3.113). Det hen ger bort (ger, handlarGer):
// klanens pris och vinsten (HANDEL.vinst). Det hen får (handlarVarde): klanens pris, lägre (1 - HANDEL.vinst) för det byn har
// gott om, lägre ju mer hen redan bär av det (barAndel, upp till lika mycket), och inget när packningen är full; vinsten gäller bara det
// hen ger bort. Silvret är värt sitt grundvärde. tro = kunden som räknar med det hen tror om klanens pris (trorPris, steg
// 10.5.16); handlaren själv svarar efter det verkliga
const handlarPris = (s: State, h: Handlare, k: string, tro?: Person) => { const kl = klanAv(s, h); return tro && kl ? trorPris(tro, kl.rad, k) : klanPris(s, kl, k); }; // klanens pris (steg 10.5.14), både för det hen säljer och det hen köper
export const handlarGer = (s: State, h: Handlare, k: string, tro?: Person) => arPengar(k) ? 1 : (1 + HANDEL.vinst) * handlarPris(s, h, k, tro);
// det hen får, en sak i taget (steg 16.3.459, StyckVarde i byte.ts): var och en räknas som om hen redan bar dem före. Vikten hen orkar
// räknas i betalningen (rymmer). andra = det hen fått av samma slag på andra rader i bytet (redskapen är en rad var)
export function handlarNytta(s: State, h: Handlare, k: string, tro?: Person): StyckVarde {
  if (arPengar(k)) return { id: k, per: 1, en: () => 1 };
  if (ledigt(h) < viktOf(k)) return { id: k, per: 1, en: () => 0 }; // ryggsäcken är full
  const pris = handlarPris(s, h, k, tro), gott = bynBehov(s, k) <= DELA.over ? 1 - HANDEL.vinst : 1; // byn har gott om det
  return { id: k, per: 1, en: (n, andra = 0) => gott * (1 - HANDEL.vinst * barAndel(h, k, n + andra)) * pris };
}
export const handlarVarde = (s: State, h: Handlare, k: string, tro?: Person) => handlarNytta(s, h, k, tro).en(0);
function taBort(h: Handlare, w: Vara) {
  if (isTool(w.k)) { const i = h.varor.findIndex(x => x.k === w.k && (w.q === undefined || x.q === w.q) && sammaExtra(x, w)); if (i >= 0) h.varor.splice(i, 1); return; }
  const f = h.varor.find(x => x.k === w.k);
  if (f) { f.n -= w.n; if (f.n <= 0) h.varor.splice(h.varor.indexOf(f), 1); }
}
// handlaren som part i ett byte (byte.ts)
export function handlarPart(s: State, h: Handlare): Part {
  return {
    id: h.id, namn: hp(s, h).name, x: hp(s, h).x, y: hp(s, h).y, handel: hp(s, h).skill.handel,
    varde: k => handlarVarde(s, h, k), nytta: k => handlarNytta(s, h, k), kvar: k => handlarGer(s, h, k), kanner: nr => kannerOrt(s, hp(s, h), nr),
    over: utom => h.varor.filter(w => !utom.includes(w.k)).map(w => ({ k: w.k, n: w.n, q: w.q, ...varaExtra(w) })), // silvret ligger bland varorna (steg 16.3.121)
    lamna: w => { taBort(h, w); return w; },
    ta: w => {
      if (isTool(w.k)) { const q = w.t?.q ?? w.q, ex = varaExtra(w.t ?? w); if (w.t) { s.ting = tingOf(s).filter(t => t !== w.t); kartaBorta(s, w.t); } for (let i = 0; i < (w.t ? 1 : w.n); i++) h.varor.push({ k: w.k, n: 1, q, ...ex }); return; }
      const f = h.varor.find(x => x.k === w.k);
      if (f) f.n += w.n; else h.varor.push({ k: w.k, n: w.n });
    },
    rymmer: () => ledigt(h),
  };
}
// ---------- gästen från en grannby som part i ett byte ----------
// det gästen bär av varje slag: det hen kom med och det hen fått
const bar = (g: NonNullable<Person['gast']>) => { const m = new Map<string, number>(); for (const l of [g.varor, g.kop]) for (const k in l) m.set(k, (m.get(k) ?? 0) + l[k]); return m; };
export function gastBytPart(s: State, p: Person): Part {
  const g = p.gast!, r = gastRad(s, p);
  return {
    id: p.id, namn: loggNamn(p), x: p.x, y: p.y, handel: p.skill.handel ?? 0,
    varde: k => prisKrok.nytta(s, r, k).en(0), nytta: k => prisKrok.nytta(s, r, k), // hemma är saken värd det byn betalar för den; pengarna sitt grundvärde
    // allt hen bär: det hen kom med, silvret bland det, och det hen fått (steg 16.3.121). Det hen ger tas ur det hen kom med först
    over: utom => [...bar(g)].filter(([k, n]) => n >= 1 && !utom.includes(k)).map(([k, n]) => ({ k, n })),
    lamna: w => { let n = w.n; for (const l of [g.varor, g.kop]) if (l && n > 0) { const d = Math.min(n, l[w.k] ?? 0); l[w.k] = (l[w.k] ?? 0) - d; n -= d; } return w; },
    ta: w => {
      if (w.t) s.ting = tingOf(s).filter(t => t !== w.t); // tinget följer med hem
      const kop = g.kop ??= {}; kop[w.k] = (kop[w.k] ?? 0) + (w.t ? 1 : w.n);
    },
    rymmer: () => Math.max(0, HANDEL.gastKg - [...bar(g)].reduce((a, [k, n]) => a + n * viktOf(k), 0)),
  };
}
// ---------- byborna vid filten (steg 4.4.1.5) ----------
// Byn handlar först, genom den som handlar för byn. Sedan får byborna byta med sina egna saker: den som saknar något
// handlaren har och har något att betala med ställer sig i kö vid filten, och det går efter först till kvarn. Ingen tränger
// sig före (den som har nytta av något handlaren har och något över att betala med ställer sig i kön): den som står i kö tittar efter en stund om det är hens tur och flyttar fram när någon handlat klart. Det som en
// person köpt är borta för nästa, och den som går tomhänt blir lite sämre till mods. Handlaren minns bytena under besöket
// (inforutan) och krönikan skriver de stora (byteKlart i byte.ts)
// en bybo lämnar till handlaren och tar emot av hen (byte.ts frågar hit): sakerna tas ur och läggs i förrådet som hens
satPersonFlytt(
  (s, P, w) => { if (!w.t && P.p) use(s, undefined, w.k, w.n, false, P.p.id); return w; },
  (s, P, w) => {
    if (!P.p) return;
    if (w.t) { w.t.agare = P.p.id; w.t.hos = undefined; return; }
    if (isTool(w.k)) { for (let i = 0; i < w.n; i++) { const t = newTing(s, w.k, 1, P.p.id); t.kopt = s.now; if (w.q !== undefined) t.q = w.q; Object.assign(t, varaExtra(w)); if (t.inne) t.inne.t ??= s.now; } return; } // kopt: köpt (inforutan, steg 5.3.5.3)
    put(s, w.k, w.n, { [P.p.id]: w.n });
  },
);
// handlaren minns bytena under besöket
vidByte.push((s, m, g, fatt, betal, minne) => {
  const h = s.handlare;
  if (!h || (m.id !== h.id && g.id !== h.id)) return;
  const b = (h.bytt ??= []), kop = m.id === h.id; // kop = handlaren köpte
  b.push({ vem: kop ? g.namn : m.namn, fick: varorText(kop ? fatt : betal), gav: varorText(kop ? betal : fatt), m: minne });
  if (b.length > HANDEL.minnas) b.splice(0, b.length - HANDEL.minnas);
  const k = klanById(s, hp(s, h).gast!.klan); // ett byte gör klanen lite vänligare (steg 4.4.3)
  if (k) klanHandelse(s, k, 'handel');
  // den som handlade lär sig klanens pris på det som byttes (steg 10.5.15), före prisets ändring: det var det priset som gällde
  const kund = kop ? g : m, kp = kund.p ?? (h.affar?.vem !== undefined ? byId(s, h.affar.vem) : undefined);
  if (k?.rad !== undefined && kp) for (const w of [...fatt, ...betal]) if (!arPengar(w.k) && grundvarde(w.k) > 0) larPris(s, kp, k.rad, w.k, 1);
  if (kp) horOmGast(s, kp, hp(s, h), 1); // och var handlaren bor (steg 11.4.2)
  // det handlaren köpte blir billigare hos klanen och det hen sålde dyrare (steg 10.5.14)
  if (k) for (const [v, upp] of [[kop ? fatt : betal, -1], [kop ? betal : fatt, 1]] as const) for (const w of v) prisAndras(s, k, w.k, (w.t ? 1 : w.n) * vardeOf(w), upp);
});
// ett redskap köpt av handlaren som ingen i byn kan göra: ägaren kan använda det men inte göra eller laga ett, och kommer en bit
// närmare tekniken (HANDEL.redskapHopp), en gång per person och teknik (steg 4.5.4.16)
vidByte.push((s, m, g, fatt, betal) => {
  const h = s.handlare, p = !h ? undefined : g.id === h.id ? m.p : m.id === h.id ? g.p : undefined;
  if (!p) return;
  for (const w of g.id === h!.id ? fatt : betal) {
    const tek = isTool(w.k) ? SAKER[w.k]?.skaffa?.tek : undefined;
    if (!tek || knows(p, tek) || (p.hopp ??= []).includes(tek) || living(s).some(q => knows(q, tek))) continue;
    p.hopp!.push(tek);
    (p.tek ??= {})[tek] = Math.min(0.99, (p.tek[tek] ?? 0) + HANDEL.redskapHopp);
    count(s, 'redskapHopp');
  }
});
// märker handlaren att byn lurat hen, blir klanen mindre vänlig mot byn (byns anseende, steg 4.4.3)
vidLura.push((s, L, X, markt) => {
  const h = s.handlare, k = h && klanById(s, hp(s, h).gast!.klan);
  if (h && L.id === h.id && markt && X.p) luradMed(s, h, X.p, false); // bybon minns att handlaren lurade hen (steg 4.5.7.11)
  if (!h || !k || X.id !== h.id || rnd(s, 'klan') >= KLAN.marka * hp(s, h).skill.handel) return;
  if (L.p) luradMed(s, h, L.p, true); // och handlaren att bybon lurade hen
  klanHandelse(s, k, 'lurad');
  count(s, 'klanLurad');
  log(s, `${hp(s, h).name} märkte att ${L.namn} hade lurat ${honom(hp(s, h))}. ${k.namn} kommer att höra om det.`, 'world');
});
// handlaren som kunden p tror att hen är (steg 10.5.16): samma part, med värderingen efter p:s tro om klanens priser
const trodd = (s: State, h: Handlare, p: Person | undefined): Part => { const H_ = handlarPart(s, h); return p ? { ...H_, varde: k => handlarVarde(s, h, k, p), nytta: k => handlarNytta(s, h, k, p), kvar: k => handlarGer(s, h, k, p) } : H_; };
// bybon som part med handlaren: hen betalar också med sitt silver, och silvret är värt sitt grundvärde
const bybonPart = (s: State, p: Person): Part => ({ ...personPart(s, p), varde: k => arPengar(k) ? 1 : behovAv(s, p, k), nytta: k => arPengar(k) ? { id: k, per: 1, en: () => 1 } : nyttaAv(s, p, k) });
// det p har nytta av av det handlaren har, det hen saknar först
// en karta (steg 11.7.5) är värd det den visar som köparen inte känner, som en andel av en full karta med bara kända platser
const kartNytta = (w: Vara, M: Part) => w.skrift?.platser ? (vardeAv(w, M, true) - grundvarde('blad')) / (SKRIFT.kartMax * VARDE.kartKand) : 0;
const vill = (s: State, h: Handlare, p: Person) => tillSalu(h).map(w => ({ w, v: w.skrift?.platser ? kartNytta(w, bybonPart(s, p)) : behovAv(s, p, w.k) })).filter(x => x.v >= HANDEL.nytta).sort((a, b) => b.v - a.v).map(x => x.w);
// det p har mycket mer av än hen behöver och handlaren vill ha, för silver (steg 4.5.4.14): det p har över av ett slag (det hen
// inte behöver själv, payable i behov.ts) som är värt minst ett helt silver för handlaren, så mycket som hen kan bära.
// Samma för byn (det byn har gott om), när den handlar (steg 4.5.7.4)
const salja = (s: State, h: Handlare, p: Person) => saljaAv(s, h, bybonPart(s, p), p);
export function saljaAv(s: State, h: Handlare, M: Part, tro: Person) {
  const ut: Vara[] = [], fyllt = new Map<string, number>(); // fyllt = det som redan säljs av samma slag: redskapen är en rad var
  let plats = ledigt(h);
  // det som ger mest silver per vikt först (steg 10.5.17)
  const per = (k: string) => grundvarde(k) * handlarVarde(s, h, k, tro) / Math.max(1e-9, viktOf(k));
  for (const w of M.over(pengarSlag()).sort((a, b) => per(b.k) - per(a.k))) {
    const nyt = handlarNytta(s, h, w.k, tro), andra = fyllt.get(nyt.id) ?? 0, v = nyt.en(0, andra), ger = gerEn(w, M), per = vardeOf(w); // det kunden tror handlaren ger (steg 10.5.16)
    let n = Math.min(w.n, Math.floor(plats / viktOf(w.k) + 1e-9));
    // byn säljer inte det som är värt mer för den än handlaren ger: ju färre kvar, desto mer värd, och den sista mest (steg 12.1.188)
    // och handlaren ger mindre för varje till av samma slag (steg 16.3.459)
    while (n >= 1 && grundvarde(w.k) * nyt.en(n - 1, andra) < per * ger(n)) n--;
    if (v <= 0 || n < 1 || farVarde({ k: w.k, n }, { ...M, nytta: () => nyt }, n, 0, andra) < 1) continue; // det som är värt minst ett helt silver (steg 10.5.12)
    ut.push({ ...w, n }); plats -= n * viktOf(w.k); fyllt.set(nyt.id, andra + n * nyt.per);
  }
  return ut;
}
// pratar p med handlaren om affären just nu (bilden ritar pratbubblorna, ui/manniskor.ts, steg 4.5.7.4): när hen frågar vad
// handlaren har svarar handlaren med varornas symboler, och när hen bjuder visar hen sitt bud och handlaren det hen vill köpa
export function handlarNu(s: State, p: Person): { bybo: string[]; handlare: string[] } | undefined {
  const h = s.handlare, a = h?.affar, t = p.task;
  if (!h || !a || a.vem !== p.id || t?.act !== 'handla' || t.ref !== h.id || t.phase !== 'do') return undefined;
  if (a.fas === 'fraga') return { bybo: ['a_prata'], handlare: tillSalu(h).map(w => w.k) };
  if (a.fas === 'bud') return { bybo: a.bud.map(w => w.k), handlare: a.kop.map(w => w.k) };
  return undefined;
}
// var den som handlar står (steg 4.5.7.1): bakom bybons filt, som ligger mitt emot handlarens (FILT_MOT), på den sida som är
// längst från handlaren. Kön (i = platsen i kön, 1 = den första som väntar) står bakom hen, på en rad bort från filtarna
function kundPlats(s: State, h: Handlare, i = 0) {
  const hf = s.filtar?.find(f => f.handlare === h.id) ?? { x: hp(s, h).x, y: hp(s, h).y + BYTE.bakom };
  const x = hf.x, y = hf.y + FILT_MOT + BYTE.bakom + i * HANDEL.koAvstand;
  if (inMap(x, y) && !blocked(s, x, y)) return { x, y };
  // kön når kartans kant, vatten eller en vägg: närmaste lediga ruta (vaktlarmet i by 777, där kön gick utanför kartan)
  const f = freeNear(s, Math.floor(x), Math.min(H - 1, Math.floor(y)));
  return { x: f.x + 0.5, y: f.y + 0.5 };
}

// ---------- förhandlingen (steg 4.5.7.4) ----------
// En kund i taget, och nästa i kön börjar först när den före är helt klar. Kunden går fram och frågar vad handlaren har
// (fraga), väljer det hen vill köpa (handlaren lägger det på sin filt) och gör ett bud som är en bra affär för hen själv. Hen
// hämtar det hen bjuder (hamta: från sina egna högar, och den som handlar för byn från förrådet) och lägger det på sin filt,
// och argumenterar för budet en kort stund (bud). Handlaren svarar bara ja eller nej. Vid ett nej lägger kunden till mer, eller
// tar bort det hen behöver minst om det skulle kosta mer än det är värt för hen, och efter HANDEL.nejMax nej i rad ger hen upp.
// Vid ett ja syns handslaget, sakerna byter filt och båda plockar upp det de fått (plocka), och kunden bär hem det köpta (hem).
// Har kunden inget att köpa men något över som handlaren vill ha, säljer hen det för silver på samma sätt
const nyAffar = (p: Person, byn: boolean, t: number): Affar => ({ vem: p.id, namn: p.name, ...byn ? { byn: true as const } : {}, fas: 'fraga', kop: [], bud: [], hamta: [], framme: [], nej: 0, f: HANDEL.forstaBud, t });
const kundPart = (s: State, a: Affar, p: Person) => a.byn ? bynPart(s, p.x, p.y, p) : bybonPart(s, p);
// vad varorna v är värda för parten P när P ger bort dem (gerVarde: handlarens vinst, byns sista mest)
const gerFor = (v: Vara[], P: Part) => v.reduce((x, w) => x + gerVarde(w, P), 0);
// så stor del av det hen ger vill handlaren få för det: mindre ju skickligare kunden är i Handel än hen
const kravAv = (s: State, h: Handlare, M: Part) => clamp(1 - HANDEL.krav * ((M.handel ?? 0) - hp(s, h).skill.handel), HANDEL.kravMin, 1);
// budet: det kunden bjuder för det hen vill ha, värt a.f av det för handlaren (det hen har över som är värt mest för handlaren
// och minst för hen först, betalaAv i behov.ts). Kostar det kunden mer än det hen får är värt för hen, tar hen bort det hen
// behöver minst. När hen säljer ber hen om silver: mer än sakerna är värda för handlaren, mindre efter varje nej
function budNu(s: State, h: Handlare, a: Affar, M: Part) {
  const H_ = trodd(s, h, byId(s, a.vem)); // kunden räknar med det hen tror om klanens priser (steg 10.5.16)
  while (a.salj && a.bud.length) {
    // handlaren betalar med samma betalaAv som kunden (steg 15.1.25): först silvret och sedan det av varorna som är värt minst för
    // hen och mest för kunden, i hela saker, tills det hen ger är värt det kunden ber om för handlaren (som silvret förut)
    // (efter ett nej minst ett helt silver mindre, också när avrundningen annars gett samma tal igen)
    const mal = a.bad = Math.max(1, Math.min(Math.round(farFor(a.bud, H_) * (2 - a.f)), a.nej && a.bad !== undefined ? a.bad - 1 : Infinity));
    const varor = betalVaror(H_, M, a.bud.map(w => w.k)).map(w => ({ ...w, ut: w.in })); // silvret först (steg 15.1.29)
    const b = betalaAv(varor, M, mal);
    // handlaren ger aldrig mer än kunden ber om: går det inte jämnt ut med hela saker ger hen mindre, som när silvret inte räcker
    let over = b.kost - mal;
    for (let i = b.betal.length - 1; i >= 0 && over > 1e-9; i--) {
      const w = b.betal[i], per = varor.find(x => x.k === w.k && x.t === w.t)!.in, n = Math.min(w.n, Math.ceil(over / per - 1e-9));
      w.n -= n; over -= n * per;
    }
    a.kop = b.betal.filter(w => w.n >= 1);
    if (!a.kop.length) return false;
    // lönar det sig för kunden? Ett pris i bara silver är avrundat till hela silver och får vara upp till ett halvt för lågt
    if (farFor(a.kop, M) >= gerFor(a.bud, M) - (a.kop.every(w => arPengar(w.k)) ? 0.5 : 1e-9)) return true;
    // silvret räcker inte, och de varor handlaren ger i stället har kunden mindre nytta av än det hen säljer: hen säljer mindre (steg 16.3.459)
    const sist = a.bud[a.bud.length - 1];
    if (!sist.t && sist.n > 1) sist.n = Math.floor(sist.n / 2); else a.bud.pop();
  }
  if (a.salj) return false;
  while (a.kop.length) {
    const ger = gerFor(a.kop, H_), far = farFor(a.kop, M);
    const b = betalaAv(betalVaror(M, H_, a.kop.map(w => w.k)), H_, ger * a.f, a.kop.reduce((x, w) => x + w.n * viktOf(w.k), 0)); // det köpta lämnar handlarens last (steg 12.1.148)
    if (b.betal.length && b.fick >= ger * a.f - 1e-9 && b.kost < far) { a.bud = b.betal; return true; }
    let i = 0;
    for (let j = 1; j < a.kop.length; j++) if (M.varde(a.kop[j].k) < M.varde(a.kop[i].k)) i = j;
    a.kop.splice(i, 1); // handlaren lägger tillbaka det i packningen
  }
  return false;
}
// kunden väljer: byn det den saknar, en bybo det hen har mest nytta av (högst HANDEL.egnaMax slag och HANDEL.egnaAvVarje av varje); annars säljer hen
function valj(s: State, h: Handlare, a: Affar, M: Part, p: Person) {
  // byn köper det den saknar och det projekten saknar (steg 10.5.17), det mest värda först, och av projektens material så många som saknas.
  // Annars så många som byn tar emot innan det blir över (bynKopAntal, steg 12.1.48), samma gräns som när byn säljer
  // Det som redan valts i köpet dras från behovets brist innan nästa slag får sitt antal (valt, steg 12.1.217)
  const valt = new Map<Behov, number>();
  const byKop = (w: Vara) => { if (w.skrift) return w.n; const n = Math.min(w.n, Math.max(Math.ceil(projektFattas(s, w.k) - 1e-9), bynKopAntal(s, w.k, valt))); kopValt(valt, w.k, n); return n; };
  const egna = (w: Vara) => { const nyt = M.nytta!(w.k); let n = 0; while (n < Math.min(w.n, HANDEL.egnaAvVarje) && nyt.en(n) >= HANDEL.nytta) n++; return n; }; // så många som bybon har nytta av (steg 16.3.459)
  a.kop = a.andra ? [] : (a.byn ? tillSalu(h).filter(w => (w.skrift?.platser ? kartNytta(w, M) >= HANDEL.nytta : M.varde(w.k) >= DELA.saknar) || projektFattas(s, w.k) >= 1).sort((x, y) => M.varde(y.k) - M.varde(x.k)) : vill(s, h, p).slice(0, HANDEL.egnaMax))
    .map(w => ({ k: w.k, n: isTool(w.k) ? 1 : a.byn ? byKop(w) : egna(w), q: w.q, ...varaExtra(w) })).filter(w => w.n >= 1);
  if (a.kop.length && budNu(s, h, a, M)) return true;
  const sal = saljaAv(s, h, M, p);
  if (!sal.length) return false;
  a.salj = true; a.bud = sal;
  return budNu(s, h, a, M);
}
// var det kunden bjuder ligger: det hen bär med sig behöver hen inte hämta, annars stacken närmast filten med det som är hens
// (och för den som handlar för byn: byns)
function hamtaVid(s: State, p: Person, byn: boolean, w: Vara, fran: { x: number; y: number }) {
  if (w.t) return w.t.hos === p.id || w.t.x === undefined || w.t.y === undefined ? undefined : { x: w.t.x + 0.5, y: w.t.y + 0.5 };
  let b: { x: number; y: number } | undefined, bd = Infinity;
  for (const a of stacksOf(s)) {
    if (a.k !== w.k || (byn ? a.n - sumOf(a.ag) : a.ag?.[p.id] ?? 0) < 0.5 || !garAttNa(s, a.x, a.y)) continue;
    const d = Math.hypot(a.x + 0.5 - fran.x, a.y + 0.5 - fran.y);
    if (d < bd) { bd = d; b = { x: a.x + 0.5, y: a.y + 0.5 }; }
  }
  return b;
}
// det kunden ska hämta till budet, plats för plats (det som redan ligger på filten hämtas inte igen)
function nastaBud(s: State, h: Handlare, a: Affar, p: Person) {
  const ut: Affar['hamta'] = [], fran = kundPlats(s, h);
  for (const w of a.bud) {
    if (a.framme.includes(w.k)) continue;
    const q = hamtaVid(s, p, !!a.byn, w, fran);
    if (!q) { a.framme.push(w.k); continue; } // hen har det med sig
    const g = ut.find(x => x.x === q.x && x.y === q.y);
    if (g) g.k.push(w.k); else ut.push({ ...q, k: [w.k] });
  }
  a.hamta = ut;
  if (ut.length) a.fas = 'hamta';
  else { a.fas = 'bud'; a.dur = mellan(s, HANDEL.budSek) * SEC; }
}
// handlarens fackla (steg 12.1.152): en rad i utrustningen (GASTUTRUSTNING i gast.ts), som hen sätter upp mellan filtarna när
// det är mörkt och tar ner när det ljusnar eller hen går. Den lyser som en uppsatt fackla (raden handlare i LJUSKALLOR, ljus.ts)
function handlarFackla(s: State, h: Handlare) {
  const p = hp(s, h), har = (s.gastTing ?? []).some(x => x.k === 'fackla' && x.agare === p.id);
  const uppe = har && (h.fas === 'vantar' || h.fas === 'handlar') && lightLevel(s.now) <= 0;
  if (!uppe) { if (h.fackla) delete h.fackla; return; }
  if (h.fackla) return;
  const hf = s.filtar?.find(f => f.handlare === h.id) ?? { x: p.x, y: p.y };
  h.fackla = { x: Math.floor(hf.x), y: Math.floor(hf.y + FILT_MOT / 2) };
  count(s, 'handlarFackla');
}
// vart kunden ska nu (handlaVal), och vad hen gör under Gör just nu. I mörkret tar det längre tid, som allt annat arbete, och i det
// svaga skenet mindre (morkFartVid i ljus.ts, steg 12.1.152 och 12.1.236)
function affarSteg(s: State, h: Handlare, a: Affar, p: Person) {
  const st = affarStegLjust(s, h, a);
  const f = morkFartVid(s, st.spot.x, st.spot.y) * rivalFlit(p, st.act); // fliten hos den som har en rival i yrket (steg 16.3.320), och mörkret och det svaga skenet som för arbetet (steg 12.1.236)
  return f !== 1 ? { ...st, dur: st.dur / f } : st;
}
function affarStegLjust(s: State, h: Handlare, a: Affar) {
  a.t = s.now;
  const spot = kundPlats(s, h), ref = h.id;
  switch (a.fas) {
    case 'fraga': return { act: HANDLA, why: `Frågar vad ${hp(s, h).name} har`, spot, dur: HANDEL.fragaSek * SEC, ref };
    case 'hamta': return { act: HANDLA, why: a.byn ? 'Hämtar byns varor att sälja' : 'Hämtar varor att sälja', spot: { x: a.hamta[0].x, y: a.hamta[0].y }, dur: HANDEL.hamtaSek * SEC, ref };
    case 'bud': return { act: HANDLA, why: `Förhandlar med ${hp(s, h).name}${a.byn ? ' för byn' : ''}`, spot, dur: a.dur ?? HANDEL.budSek[0] * SEC, ref };
    case 'plocka': return { act: HANDLA, why: 'Hämtar det köpta', spot, dur: HANDEL.plockaSek * SEC, ref };
    case 'hem': return { act: HANDLA, why: 'Bär hem det köpta', spot: a.hem ?? spot, dur: HANDEL.hemSek * SEC, ref };
  }
}
// handlaren svarar på budet: ja om det är värt nog för hen (kravAv, och relationen till bybon: kravRel i gastrel.ts, steg
// 4.5.7.11), annars nej. Ett alldeles för dåligt bud irriterar hen (nejTill)
function svar(s: State, h: Handlare, a: Affar, p: Person, M: Part) {
  const H_ = handlarPart(s, h), ger = gerFor(a.kop, H_), krav = ger * Math.max(HANDEL.kravMin, kravAv(s, h, M) * kravRel(s, h, p)), bud = farFor(a.bud, H_);
  a.rel0 ??= relTal(s, h, p);
  a.arg ??= handelsArg({ s, p, byn: !!a.byn, salj: !!a.salj, kop: a.kop, varde: M.varde, handel: M.handel ?? 0, hHandel: hp(s, h).skill.handel, rel: { chem: gastRel(s, h, p).chem, n: affarRel(s, h, p)?.n ?? 0 }, gill: gillar(s, h, p) });
  const hela = (v: Vara[]) => v.map(w => ({ k: w.k, n: Math.max(1, Math.round(w.n)) }));
  const f: ByteForsok = { vill: hela(a.kop), bud: hela(a.bud), krav: Math.max(1, Math.round(krav)), bjod: Math.max(1, Math.round(bud)), tro: Math.max(1, Math.round(farFor(a.bud, trodd(s, h, p)))) }; // tro = vad kunden trodde att budet var värt för handlaren (steg 10.5.16)
  (a.forsok ??= []).push(f);
  if (bud >= krav - 1e-9) {
    f.ja = true;
    affarMed(s, h, p);
    const fatt: Vara[] = a.kop.map(w => ({ ...w })), betal = a.bud.map(w => ({ ...w }));
    const lurare = luraI(s, M, H_, betal, a.kop.map(w => w.k), ger, fatt);
    a.byt = s.now; a.fas = 'plocka';
    visaFiltar(s, h); // filtarna ligger som de låg när de blev överens (byteKlart tar platserna härifrån)
    genomfor(s, M, H_, fatt, betal, 'handel', false, true, lurare);
    a.bud = betal;
    const m = [M.p, H_.p].flatMap(q => q?.byten ?? []).find(b => b.nr === s.byteNr); // minnet byteKlart just skrev (samma som i loggen), inte ur loggen (regel 6)
    if (m) { m.forsok = a.forsok; m.rel = [a.rel0, relTal(s, h, p)]; m.arg = a.arg; }
    return;
  }
  const irr0 = affarRel(s, h, p)?.irr ?? 0;
  nejTill(s, h, p, krav > 0 ? bud / krav : 1);
  if ((affarRel(s, h, p)?.irr ?? 0) > irr0 && !a.arg.includes('irriterad')) a.arg.push('irriterad');
  if (++a.nej >= HANDEL.nejMax || (a.f = Math.min(kravMax(), a.f + (kravMax() - HANDEL.forstaBud) / (HANDEL.nejMax - 1)), !budNu(s, h, a, M))) { slut(s, h, a, p); return; }
  nastaBud(s, h, a, p);
}
// affären är över: handlarens filt är tom igen och kundens plockas ihop. Den som inte fick något går tomhänt
function slut(s: State, h: Handlare, a: Affar, p: Person | undefined) {
  h.affar = undefined;
  visaFiltar(s, h);
  const bytt = a.byt !== undefined;
  // de blev inte överens: kunden har ändå hört handlarens priser på slagen i affären (ett byte lär ut dem i vidByte, steg 10.5.16)
  const kl = klanAv(s, h);
  if (p && kl?.rad !== undefined && !bytt) for (const k of new Set((a.forsok ?? []).flatMap(f => [...f.vill, ...f.bud].map(w => w.k)))) if (!arPengar(k) && grundvarde(k) > 0) larPris(s, p, kl.rad, k, 1);
  if (a.byn) {
    if (bytt) count(s, 'handelByten');
    // byns andra affär (steg 10.5.17): efter köpet säljer den som handlar för byn det byn kan avvara
    if (p && alive(p) && !a.salj && !a.andra && h.fas === 'handlar') {
      const b: Affar = { ...nyAffar(p, true, s.now), andra: true };
      h.affar = b;
      if (valj(s, h, b, kundPart(s, b, p), p)) { nastaBud(s, h, b, p); return; }
      h.affar = undefined;
    }
    h.bynKlar = true; count(s, 'handelBesok'); return;
  }
  if (p) (h.handlat ??= []).push(p.id);
  count(s, 'egenHandel');
  if (bytt) { count(s, 'egnaByten'); if (a.salj) count(s, 'saltOver'); }
  else { if (p) tanke(p, 'tomhant', s.now, { namn: hp(s, h).name, v: HANDEL.tomTanke, tid: HANDEL.tomTim * HOUR }); count(s, 'tomhant'); }
  if (p && !bytt && a.forsok?.length) avbrutenAffar(s, h, a, p);
}
// hur mycket handlaren gillar bybon, −100 till 100 (redogörelsen, steg 5.4.6.1)
const relTal = (s: State, h: Handlare, p: Person) => Math.round(gillar(s, h, p) * 100);
// de blev inte överens (steg 5.4.6.1): en rad i loggen och ett minne hos bybon med buden, så att redogörelsen kan visas som
// ett byte. Bara loggen och minnet; inget i simuleringen läser det
function avbrutenAffar(s: State, h: Handlare, a: Affar, p: Person) {
  const minne: ByteMinne = { nr: (s.byteNr = (s.byteNr ?? 0) + 1), t: s.now, a: p.id, an: p.name, b: h.id, bn: hp(s, h).name, ag: [], bg: [], forsok: a.forsok, arg: a.arg, avbruten: true, rel: [a.rel0 ?? relTal(s, h, p), relTal(s, h, p)] };
  loggaByte(s, log(s, `${p.name} och ${hp(s, h).name} blev inte överens efter ${a.forsok!.length === 1 ? 'ett bud' : `${heltOrd(a.forsok!.length)} bud`}.`, 'rel', [p.id]), minne, [p]);
}
// den som inte kommit tillbaka till affären på länge (somnat, blivit sjuk) har gett upp den, och den som dött är borta
function glomAffar(s: State, h: Handlare) {
  const a = h.affar, p = a && byId(s, a.vem);
  if (!a || (p && alive(p) && s.now - a.t < HANDEL.glomMin * MIN)) return;
  if (p && alive(p)) slut(s, h, a, p);
  else if (a.byn && a.byt !== undefined) slut(s, h, a, undefined); // byn hann byta innan den som handlade dog: byn har handlat
  else { h.affar = undefined; visaFiltar(s, h); }
}

// valet på kvällen (night i val.ts, steg 4.5.4.11; och på dagen, day): den som handlar för byn går först. Kommer hen inte,
// går en annan vuxen efter ett tag. När byn handlat ställer sig den som vill byta med sina egna saker i kö, och den första
// i kön börjar sin affär när den före är helt klar. Den som har en affär går dit affären är (affarSteg)
const HANDLA = 'handla' as const, KOA = 'koa' as const;
// handeln som Tillfälle (steg 16.3.86): fönstret är handlarens besök, från att hen kom tills hen går (h.gar), och på spel står
// det handlaren har som den som handlar behöver: det högsta värdet (Part.varde, behovAv) bland varorna, för byn när det är
// byns affär som väntar, och minst det man har över (DELA.over), som går att sälja. Det delas med det högsta behovAv kan ge
// (det man saknar nära döden, 2 × DELA.saknar), så att det man saknar står till hälften på spel och nöden helt
export function handlaFonster(s: State, p: Person): Fonster | undefined {
  const h = s.handlare;
  if (!h || h.fas !== 'handlar' || ageOf(p, s.now) < ALDER.vuxen || h.bynKlar && h.handlat?.includes(p.id)) return undefined;
  const M = h.affar?.vem === p.id ? kundPart(s, h.affar, p) : h.bynKlar ? bybonPart(s, p) : bynPart(s, p.x, p.y, p);
  const nytta = Math.max(DELA.over, ...tillSalu(h).map(w => w.skrift?.platser ? kartNytta(w, M) : M.varde(w.k)));
  return { spel: nytta / (2 * DELA.saknar), fran: h.kom, till: h.gar }; // 1 nära döden: behovAv är högst DELA.saknar × 2
}
export function handlaVal(s: State, p: Person): { act: typeof HANDLA | typeof KOA; why: string; spot: { x: number; y: number }; dur: number; ref: number } | undefined {
  const h = s.handlare;
  if (!h || h.fas !== 'handlar' || ageOf(p, s.now) < ALDER.vuxen) return undefined;
  const a = h.affar;
  if (a?.vem === p.id) return affarSteg(s, h, a, p);
  if (!h.bynKlar) {
    if (a || (p !== forByn(s) && s.now < h.kom + HANDEL.ensamTim * HOUR)) return undefined;
    return affarSteg(s, h, h.affar = nyAffar(p, true, s.now), p);
  }
  if (h.handlat?.includes(p.id)) return undefined;
  const ko = h.ko = (h.ko ?? []).filter(id => { const q = byId(s, id); return !!q && alive(q) && (q === p || ((q.task?.act === HANDLA || q.task?.act === KOA) && q.task.ref === h.id)); });
  if (!ko.includes(p.id)) {
    // hen ställer sig i kön om det hen kan betala med räcker till en av varorna hen vill ha, för handlaren, eller om hen har
    // något att sälja (steg 4.5.4.14)
    const v = vill(s, h, p);
    const kan = v.length ? farFor(bybonPart(s, p).over([]).map(w => ({ k: w.k, n: w.n })), { nytta: k => handlarNytta(s, h, k, p) } as Part) : 0; // efter det hen tror om priserna (steg 10.5.16)
    if (!(v.length && kan >= Math.min(...v.map(w => grundvarde(w.k) * handlarGer(s, h, w.k, p)))) && !salja(s, h, p).length) return undefined;
    ko.push(p.id);
  }
  if (!a && ko[0] === p.id) { ko.shift(); return affarSteg(s, h, h.affar = nyAffar(p, false, s.now), p); }
  return { act: KOA, why: `Står i kö till ${hp(s, h).name}`, spot: kundPlats(s, h, ko.indexOf(p.id) + (a ? 1 : 0)), dur: HANDEL.koMin * MIN, ref: h.id };
}
// ett steg i affären är klart (KLAR i steg.ts). Den som bara väntade i kön gör inget
export function handlaKlar(s: State, p: Person, t: Task) {
  const h = s.handlare, a = h?.affar;
  if (!h || h.id !== t.ref || h.fas !== 'handlar' || !a || a.vem !== p.id) return;
  a.t = s.now;
  if (a.fas === 'fraga') { if (valj(s, h, a, kundPart(s, a, p), p)) nastaBud(s, h, a, p); else slut(s, h, a, p); }
  else if (a.fas === 'hamta') {
    a.framme.push(...a.hamta.shift()?.k ?? []);
    if (!a.hamta.length) { a.fas = 'bud'; a.dur = mellan(s, HANDEL.budSek) * SEC; }
  } else if (a.fas === 'bud') svar(s, h, a, p, kundPart(s, a, p));
  else if (a.fas === 'plocka') {
    const k = a.kop.find(w => !isTool(w.k))?.k; // det köpta ligger i förrådet; redskapen har hen med sig
    if (k) { a.fas = 'hem'; a.hem = dropSpot(s, k); visaFiltar(s, h); } else slut(s, h, a, p);
  } else slut(s, h, a, p);
}
// priserna i ett byte med handlaren (steg 4.5.4.17): det hen tar för sina varor och det hen ger för det en bybo säljer, som på filten
BYTESPRIS.push((s, fran, till, k) => {
  const h = s.handlare;
  if (!h || (fran.id !== h.id && till.id !== h.id) || arPengar(k)) return;
  return grundvarde(k) * (fran.id === h.id ? handlarGer(s, h, k) : handlarVarde(s, h, k));
});
