import { agareFor, arbetarAt } from './tjanst';
import { iHagen, iHageRuta } from './hagruta';
import { foljdKrok } from './foljdkrok';
import { bestamd, bojd, husIMening, stor } from './ord';
import { TIMMINNEN, binIn, binUt } from './timminne';
import { stubbeOn } from './stubbar';
import { OMRADE, omrade, utanforByn } from './omrade';
import { groundOf } from './mark';
import { FOREST, findPath } from './vag';
import { Ting, halvKlar, nTools, newTing, redskapSlitet, tingOf, ingenHar } from './agande';
import { kvHaller } from './kvalitet';
import { baraForvar, delarAv, forvarAt, framfor, isKlar, nastaAv, sittAt, stationAt, stationDef, stationRutor, stationerOf, tillbakaVid, vidRutaAr, vidStation } from './stationer';
import { eldDef } from './stationseld';
import { faltAt } from './odling';
import { ruttSmuts } from './smuts';
import { ALDER, KROPP, alive, byId, count, isSick, living, stat, ageOf, log } from './folk';
import { bristVarde } from './naring';
import { ATA, isFamily } from './behov';
import { bedTile } from './byggnader';
import { matHem } from './mattimme';
import { eldPlats, eldensRutor, getMap } from './karta';
import { Act, DAY, H, HOUR, HOUR_S, MIN, Person, State, T, Task, W, inMap, fragMinne } from './typer';
import { FRAGEKOLL, LAGET, fragaAndrad, fragaKoll, fragaNr, iFraga, laget, medFragor } from './fraga';
import { MATERIAL, bitAt, bitsOf, blocked, isWall, lagretsMitt, roofed, gridOf } from './byggnad';
import { ACTS, toolRow, usesTool } from './handlingar';
import { temperature, vaderSlit } from './vader';
import { BYN, Del, addDel, arFamilj, arKyrka, kyrkaId, gavaKrok, sumOf, takeOrder } from './egendom';
import { arvKrok } from './arvkrok';
import { FOOD, SAKER, SAK_LIST, isFood, isTool, rutaOf, sakNamn, viktOf, iSlag } from './saker';
import { balans } from './balans';
import { flodHotad, iVattnetNu, narmasteLand, underMinnet, vattenNu } from './sjo';
import { FLOD } from './flod';
import { FORRAD, actForbrukat, forbrukat, vemsAv, vemsTur, rumInnanTaket, villHaIn, BYNS, type Vems } from './forradsmal';
import { strakI } from './strak';
import { slappPlanta } from './skogsvard';
import { KRUKA, branns, eldSlitTim, iElden, slappKruka } from './kruka';
import { SAK_ART, farorNu, heligRuta, heligtFor, matAvstar } from './kultlatt';

// ---------- balanstal (regel 8) ----------
// Förrådet: hur lagerplatserna växer, hur fort saker slits och ruttnar, hur mycket en person bär och vad som bärs in först.
// Avstånd är i rutor, om inget annat sägs. Hur fort varje sak slits och hur länge maten håller står i saker.ts, och
// temperaturen som maten ruttnar efter i vader.ts
//
// Ur den långa kodkartan (steg 16.1.47):
// Prov och nya byar ställer in förrådet med `setAmount`/`setStock`. Inga resurser i decimaler (steg 3.6.13): inget
// recept, bygge, lagning (`lagKostnad` i bygg.ts, minst en), byte eller utfall är mindre än en hel sak; slaktat kött per
// djur är ett helt tal (`kottAv` i redskap.ts), och kött, ben och skinn har inget recept utan är värda golvet för sin
// nivå (varde.ts). Scenariot `heltal` går igenom registren. Fördelning i hela tal: `heltFordelat` (största resten
// först). Gåvor och byten flyttar hela saker (`ownMove` avrundar uppåt; byte i behov.ts räknar priset i hela saker). Arv
// och flytt (arv.ts): `ownedAll` (allt en person äger), `passOn` (ger en persons delar vidare i andelar) och `carryOff`
// (tar en persons del ur förrådet). Inget ligger i elden (steg 12.1.153): `eldRutor` (lägereldarna och de färdiga
// stationerna med eld, i örtköket bara härden) är med i `occupancy`, så `roomIn` lägger inget där; `laggBredvid`
// (dropLoad) och tornadon (`landar`) hoppar över dem, och `ingetIElden` flyttar det som låg där när en eld blir till
// (`nyEld`, `finishStation`, `flyttaElden`).
export const LAGER = balans('lager', {
  utanDygn: 1, // det som legat på marken utan plats räknas som ett medel över så här många dygn (steg 12.1.18)
  uteDygn: 10, // byggplanen räknar slitaget på det som saknar plats över så här många dygn: mot vad en utbyggnad kostar (steg 16.3.123) och lagret ute mot hyllan och huset (steg 16.1.173)
  tomBort: 1, // en lagerplats ute som stått helt tom så här många dygn tas bort, utom byns sista (steg 16.1.173)
  // lagerplatserna (zoner)
  forradFran: 4, // med så här många vanliga lagerplatser är ett förrådshus värt mer än en lagerplats till (inget tak på lagerplatserna, steg 7.2.18)
  startBredd: 2, startHojd: 2, // byns första lagerplats, vid kartans lagerplats
  zonBredd: 6, zonHojd: 5, // en lagerplats växer till högst så här många rutor på bredden och på höjden
  fullt: 3, // förrådet är fullt när lagerplatserna inte kan bli fler och så här många saker ligger bredvid dem
  vaxSteg: 4, // högst så här många förstoringar av lagerplatserna per timme
  mellan: 1, // lagerplatser ligger minst så här långt ifrån varandra
  mittVikt: 0.5, // en ny lagerplats räknas så här många rutor längre bort per ruta från byns mitt (steg 9.4.7, som husen)
  rackvidd: 2, // den som tar något ur förrådet når stackarna inom så här många rutor (steg 11.1.74)
  skogKost: 2, // en ny lagerplats i skogen räknas så här många rutor längre bort per vuxet träd som ska fällas (steg 3.6.9)
  bredvid: 2, // det som ligger så här nära en lagerplats räknas till förrådet, och läggs ut i ringen runt den
  nyBredd: 3, nyHojd: 2, // en ny lagerplats
  nyEldMin: 3, nyLagerMax: 6, // ... ligger minst så här långt från elden och högst så här långt utanför byns område
  krympMin: 4, // en lagerplats på så här många rutor eller färre krymper inte ...
  krympDel: 2, // ... annars när mer än 1 / Del av rutorna står tomma (2 = hälften) ...
  krympTim: 6, // ... och har stått så i så här många timmar (en kvarts år i spelet, steg 2.12.4) ...
  minSida: 2, // ... till en lagerplats vars sidor är minst så här långa
  // slitage och ruttning (per timme)
  ute: 1.5, // saker utanför lagret slits så här många gånger fortare (3 före balansen av fas 2, steg 2.12.1) ...
  inne: 0.4, // ... och under tak så här många
  // maten håller så många dygn som saker.ts säger (haller) vid rumstemperaturen och utan tak (steg 2.2.9) ...
  rumstemp: 20,
  ruttTio: 2, // ... och ruttnar så här många gånger fortare för var tionde grad varmare (hälften så fort tio grader kallare) ...
  frost: 0.05, // ... och i frost (0 grader och kallare) bara så här mycket av det
  maxDygn: 20, // det som slits eller ruttnar håller inte längre än så här många dygn när det ligger, inte ens under tak (i rumstemperatur);
  // utan tak håller det så mycket kortare som ute och inne säger
  blirSkick: 0.5, // skicket på grenarna som veden faller sönder till
  // bära
  handBas: 5, handStyrka: 2, // en hand orkar Bas + styrkan / Styrka kilo (steg 6.1.8 och 16.3.295; vikten i kilo står i saker.ts)
  barBarn: 10, barBarnDel: 0.5, // ... en under Barn år orkar så här stor del av det ...
  barUng: 15, barUngDel: 0.75, // ... en under Ung år så här stor del ...
  barGammal: 0.75, barSjuk: 0.6, // ... en gammal (över ALDER.gammal) och en sjuk så här stor del
  // vad som bärs in först (haulJob): poängen är avståndet från lägret, plus detta för det som inte ligger på marken; lägst poäng först
  barBredvid: 50, // saker bredvid lagret när det nu finns plats i det
  svaltOmvag: 30, // vid svält väger det som inte är mat som om det låg så här många rutor längre bort (steg 10.2.6)
  barFullt: 8, // när förrådet är fullt bärs bara det som kommer så här många rutor närmare lägret där det hamnar (utanför ringen, besideSpot; steg 12.1.190) ...
  barVarde: 1, barVardeMin: 1, barVardeMax: 4, // ... gånger sakens grundvärde delat med barVarde, mellan min och max (steg 10.2.44): det värdefulla bärs från närmare
  utMin: 8, // utlagret (steg 16.1.175) ligger minst så här många rutor från byns mitt
  flyttMarg: 0.3, // en hög flyttas till ett annat lager bara när det lagrets värde (zonVarde) är så mycket bättre, så att ingen bär samma sak fram och tillbaka
  ordSlag: 2, ordMapp: 1, ordMitt: 0.2, ordRum: 0.5, // ordningen i lagret (steg 16.1.169): en ny hög bredvid samma slag och samma mapp, och det som hämtas ofta nära byns mitt
  sortMin: 3, // en ny lagerplats eller ett förrådshus får en sort när minst så här många högar av den saknar plats (steg 16.1.168)
  sortTom: 1, // dygn: en lagerplats som stått tom på sin sort så länge byter till sorten med störst brist
  barSortera: 40, // saker i fel lagerplats (maten bland materialet): före det som ligger bredvid lagret, som redan räknas som lagrat
  barHem: 100, // en hög i byns lager som en familj äger helt bärs hem till familjens kista (steg 16.1.174), minus vägen som sparas
  barNarmare: 150, // saker som kan flyttas till en lagerplats närmare elden
});

// ---------- lager och stackar ----------
// Byns saker ligger i stackar. En ruta rymmer en stack av ett slag. Tunga och skrymmande saker har mindre stackar.
// En full stack är vad en normalstark vuxen bär utan hjälpmedel.
// Stackarna är det enda som sparas om förrådet. Varje stack har ett slag, en mängd, ett skick (1 = nytt, 0 = förstört),
// en plats och vems den är (ag: hur mycket varje person äger; resten är byns, egendom.ts). Hur mycket byn har av ett
// slag, och vem som äger hur mycket, räknas fram ur stackarna i förrådet (i en lagerplats eller precis bredvid). Det som
// ligger längre bort räknas inte förrän någon burit in det.
// Lagerplatserna (zoner) görs större, mindre och nya av invånarna själva. Två eller fler sorteras: maten för sig och
// material för sig, och den viktigaste ligger närmast elden. Vilka saker som finns, och hur stora stackarna är, står i saker.ts.
// hus = lagerplatsen är golvet i ett förrådshus (byggnader.ts): den växer och krymper inte och räknas inte bland de vanliga
// ---------- lagrens sorter (steg 16.1.168, Sorteringen i förrådet: Sorterna) ----------
// Varje lagerplats och förrådshus tar emot en sort av saker, ur mapparna i SAKER. En lagerplats utan sort tar emot allt.
// Namnen står i obestämd form (steg 16.3.473), och lagerIMening ger formen som visas: "vedlagret", "det andra vedlagret"
export const LAGERSORT = {
  mat: { namn: 'Matförråd', ikon: '🍖', mappar: ['Mat'], om: 'Här läggs maten.' },
  bransle: { namn: 'Vedlager', ikon: '🔥', mappar: ['Bränsle'], om: 'Här läggs veden och det andra som brinner.' },
  material: { namn: 'Materiallager', ikon: '🪨', mappar: ['Material', 'Sten'], om: 'Här läggs materialet och stenen.' },
  redskap: { namn: 'Redskapsförråd', ikon: '🪓', mappar: ['Redskap', 'Silver'], om: 'Här läggs redskapen och silvret.' },
  utlager: { namn: 'Utlager', ikon: '📦', mappar: [], om: 'Här läggs det som hämtas sällan.' }, // tar emot allt (steg 16.1.175): det som hämtas sällan hamnar här, långt från mitten
} as const;
export type LagerSort = keyof typeof LAGERSORT;
// lagerplatsens namn som det visas mitt i en mening: sortens namn i bestämd form (vedlagret), annars som husets (det andra förrådshuset)
export const lagerIMening = (z: Zone) => { const sort = z.slag && LAGERSORT[z.slag].namn, namn = z.namn ?? sort ?? 'Lagret'; return namn === sort ? bestamd(namn)[0] : husIMening(namn); };
export const LAGERSORT_LIST = Object.keys(LAGERSORT) as LagerSort[];
// sakens sort, räknad en gång ur mappen (en sak utan mapp: maten eller materialet)
const SORT_AV = new Map<string, LagerSort>(SAK_LIST.map(k => { const m = SAKER[k]!.mapp; return [k, LAGERSORT_LIST.find(q => (LAGERSORT[q].mappar as readonly string[]).includes(m ?? '')) ?? (isFood(k) ? 'mat' : 'material')]; }));
export const lagerSortAv = (k: string): LagerSort => SORT_AV.get(k) ?? (isFood(k) ? 'mat' : 'material');
// skylten (steg 16.1.170, Sorteringen i förrådet: Skylten): en lagerplats eller ett förrådshus med en sort får en skylt med sortens
// symbol, i hörnet närmast byns mitt eller, i ett förrådshus, på rutan innanför dörren. Den ritas av gränssnittet och tar ingen plats
export function lagerSkylt(s: State, z: Zone): { ikon: string; x: number; y: number; text: string } | undefined {
  if (z.rum) { // förrådsrummet (steg 16.3.26): husets symbol på rutan närmast rummets öppning
    const o = bitsOf(s).filter(b => b.hus === z.hus && b.k === 'oppning' && b.x >= z.x - 1 && b.x <= z.x + z.w && b.y >= z.y - 1 && b.y <= z.y + z.h)[0], mal = o ?? { x: z.x, y: z.y };
    const r = Array.from({ length: z.w * z.h }, (_, i) => ({ x: z.x + i % z.w, y: z.y + Math.floor(i / z.w) })).reduce((a, b) => Math.hypot(b.x - mal.x, b.y - mal.y) < Math.hypot(a.x - mal.x, a.y - mal.y) ? b : a);
    return { ikon: z.ikon ?? '📦', x: r.x, y: r.y, text: `${z.namn ? stor(lagerIMening(z)) : 'Förrådet'}: det som hör till huset` };
  }
  if (!z.slag) return undefined;
  const d = LAGERSORT[z.slag], dorr = z.hus !== undefined ? bitsOf(s).find(b => b.hus === z.hus && b.k === 'oppning') : undefined;
  const mal = dorr ?? omrade(s).mitt;
  const hor = dorr ? Array.from({ length: z.w * z.h }, (_, i) => ({ x: z.x + i % z.w, y: z.y + Math.floor(i / z.w) })) : [{ x: z.x, y: z.y }, { x: z.x + z.w - 1, y: z.y }, { x: z.x, y: z.y + z.h - 1 }, { x: z.x + z.w - 1, y: z.y + z.h - 1 }];
  const r = hor.reduce((a, b) => Math.hypot(b.x - mal.x, b.y - mal.y) < Math.hypot(a.x - mal.x, a.y - mal.y) ? b : a);
  return { ikon: d.ikon, x: r.x, y: r.y, text: `${stor(lagerIMening(z))}: ${d.om}` };
}
export interface Zone { x: number; y: number; w: number; h: number; namn?: string; slag?: LagerSort; sortTom?: number; prio?: number; hus?: number; tom?: number; rojs?: boolean; bara?: string[]; stn?: number; helTom?: number; rum?: 1; ag?: number; ikon?: string; mobel?: string } // mobel: möbeln (sorten i STATIONER) som lagerplatsen vill ha, verkstadens hylla (steg 16.3.175) // rum: förrådsrummet i ett hus (forradsrum.ts, steg 16.3.26), ag: familjens förrådsrum (bara familjens saker, hemSpot), ikon: husets symbol på skylten // helTom: sedan när lagerplatsen ute stått helt tom (steg 16.1.173) // tom: sedan när lagerplatsen stått halvtom (tidyStore); rojs: lagd i skogen, träden fälls (steg 3.6.9)
// dold: det som ligger gömt i stacken (giftig svamp bland svampen, saker.ts: i)
export interface Stack { k: string; n: number; c: number; x: number; y: number; blot?: 1; vat?: number; tork?: number; ag?: Del; dold?: number; gor?: string; klar?: number; id?: number; q?: number } // gor = vad ett påbörjat redskap ska bli (paborjat.ts), klar = hur mycket av det som är gjort, id = tinget när stacken är ett redskap, q = dess kvalitet
// en stack som den visas: out = utanför lagerplatserna, stored = hör till byns förråd (i lagret eller precis bredvid)
export interface Pile extends Stack { max: number; out: boolean; stored: boolean; zone: number }
const DOLD = SAK_LIST.filter(k => SAKER[k]!.i); // slag som ligger gömda i andra stackar
const DOLD_I: Record<string, string> = Object.fromEntries(DOLD.map(k => [SAKER[k]!.i!, k])); // värdslaget → det gömda

// skick (ett redskap som ligger på en ruta är en stack med n lika med c, `asStack`)
export const condOf = (a: Stack) => a.c;
export const inZone = (z: Zone, x: number, y: number) => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h;
export const nearZone = (z: Zone, x: number, y: number, d: number) => x >= z.x - d && x < z.x + z.w + d && y >= z.y - d && y < z.y + z.h + d;
export const allows = (z: Zone, k: string) => z.bara ? z.bara.includes(k) : !z.slag || z.slag === 'utlager' || lagerSortAv(k) === z.slag; // bara: stationens hylla (steg 16.1.171)
// lagerplatsen hör till ett hus eller en station (förrådshuset, stationens hylla och lagerrutan ute): den växer, krymper och byter inte sort
export const fastZon = (z: Zone) => z.hus !== undefined || z.stn !== undefined;

export function zonesOf(s: State): Zone[] {
  if (!s.lagren) {
    const st = s.lager ?? { ...getMap(s.seed).stock, w: LAGER.startBredd, h: LAGER.startHojd };
    s.lagren = [{ x: st.x, y: st.y, w: st.w, h: st.h, namn: 'Lagret', prio: 1 }];
    delete s.lager;
    changed(s);
  }
  return s.lagren;
}
export const zoneOf = (s: State) => zonesOf(s)[0];
// lagerplatsen rutan ligger i (-1 = ingen), och om den hör till förrådet (i en lagerplats eller precis bredvid).
// Frågas för varje stack, så slingor utan closure
export function zoneAt(s: State, x: number, y: number) {
  const zs = zonesOf(s);
  for (let i = 0; i < zs.length; i++) if (inZone(zs[i], x, y)) return i;
  return -1;
}
// Rutorna står i ett rutnät (lagerRutor, steg 12.1.186) som räknas om när en lagerplats eller ett fält ändrats
export function isStored(s: State, x: number, y: number) {
  return (x | 0) === x && (y | 0) === y && inMap(x, y) ? lagerRutor(s)[y * W + x] === 1 : isStoredNu(s, x, y);
}
// isStored med rutnätet g hämtat en gång (lagerRutor), för slingor över många stackar
const lagradI = (s: State, g: Uint8Array, x: number, y: number) => (x | 0) === x && (y | 0) === y && inMap(x, y) ? g[y * W + x] === 1 : isStoredNu(s, x, y);
function isStoredNu(s: State, x: number, y: number) {
  const zs = zonesOf(s);
  // en ruta på ett fält hör aldrig till förrådet, också när en lagerplats flyttats eller vuxit intill fältet: det som ligger där
  // ligger utanför lagret och bärs in som annat utanför
  for (let i = 0; i < zs.length; i++) if (nearZone(zs[i], x, y, LAGER.bredvid)) return !faltAt(s, x, y) && !iHagen(s, x, y); // inte heller inne i en hage (steg 15.1.148)
  return varuRutor(s).includes(Math.floor(y) * W + Math.floor(x));
}
// ---------- förrådets rutor i ett rutnät (steg 12.1.186) ----------
// affärernas varubord (steg 14.1.8) och hirdhusets vapenställ och rustningsställ (steg 15.5.2): rutorna hör till förrådet, men inte till någon lagerplats
// en färdig kista med ägare (steg 16.1.174) hör också till förrådet: det ägaren och hens familj äger ligger där (hemSpot)
const varuRutor = (s: State) => { const ut: number[] = []; for (const t of s.stationer ?? []) if (stationDef(t.k)?.hird || hemForvarRuta(t)) ut.push(t.y * W + t.x); else if (stationDef(t.k)?.vara) for (let y = t.y; y < t.y + (t.rot ? 2 : 1); y++) for (let x = t.x; x < t.x + (t.rot ? 1 : 2); x++) ut.push(y * W + x); return ut; };
// affärens krokar (affar.ts): dit det man bär ska, och de rutor där det en ägare lagt får ligga
export const besokLager: { till: Partial<Record<Act, (s: State, t: Task) => { x: number; y: number } | undefined>>; framme: (s: State) => Map<number, number> } = { till: {}, framme: () => new Map() };
// så mycket av högen a som är ag:s
export const arAgd = (a: Stack, ag: number) => ag === BYN ? a.n - sumOf(a.ag) : a.ag?.[ag] ?? 0;
// n av ag:s del av högen a läggs i bördan
export function taUrStack(s: State, a: Stack, n: number, ag: number, t: Task) {
  (t.items ??= {})[a.k] = (t.items[a.k] ?? 0) + n; (t.cond ??= {})[a.k] = a.c;
  if (ag !== BYN) { ((t.ag ??= {})[a.k] ??= {})[ag] = (t.ag[a.k]?.[ag] ?? 0) + n; a.ag![ag] -= n; }
  a.n -= n;
  cleanDel(s, a);
}
export const rymdPa = (s: State, x: number, y: number, k: string) => rymd(s, x, y, k);
// bördan ställs på rutan (x, y), om den är ledig eller en hög av samma slag där har plats för den (som högarna i förrådet, rymd):
// den läggs då i högen, med kvaliteten vägd och varje ägares del (addToStack, som när den läggs i förrådet eller på marken)
// En ruta rymmer en sak: bär hen flera saker, eller står ett ting där (också ett som hör till en station), ställs inget och
// bördan bärs till förrådet som vanligt
export function stallPaRutan(s: State, t: Task, x: number, y: number) {
  const all = loadOf(t), slag = Object.keys(all).filter(k => all[k] > 1e-9), pa = things(s).filter(a => a.x === x && a.y === y && a.n > 1e-6);
  if (slag.length + (t.ting?.length ?? 0) > 1 || tingOf(s).some(g => paRutan(g) && g.x === x && g.y === y)) return false;
  const hog = pa.length === 1 && slag.length === 1 && pa[0].k === slag[0] ? stacksOf(s).find(a => a === pa[0]) : undefined;
  if (pa.length && !(hog && hog.n + all[slag[0]] <= rymd(s, x, y, hog.k) + 1e-9)) return false;
  for (const id of t.ting ?? []) { const g = tingOf(s).find(q => q.id === id); if (g) { g.lass = undefined; g.x = x; g.y = y; } }
  t.ting = undefined;
  const arv = arvKrok.delare(s);
  for (const k of slag) {
    const c = t.cond?.[k] ?? 1, a: Stack = hog ?? { k, n: 0, c, x, y };
    if (!hog) stacksOf(s).push(a);
    addToStack(s, a, all[k], c, arv(k, t.ag?.[k]));
  }
  tomBorda(t); changed(s);
  return true;
}
// 1 = rutan hör till förrådet. Rutnätet räknas om när något det beror på ändrats: kartans storlek, lagerplatserna (deras
// rutor) och fälten (samma nyckel som faltAt i odling.ts: byggV, antalet fält och nästa fälts nummer)
interface Rutor { zs: Zone[]; k: number[]; g: Uint8Array; satta: number[] }
const rutor = new WeakMap<State, Rutor>();
function rutorGiltiga(r: Rutor, s: State, zs: Zone[]) {
  const k = r.k;
  if (r.zs !== zs || k[0] !== W || k[1] !== H || k[2] !== (s.byggV ?? 0) || k[3] !== (s.falt?.length ?? 0) || k[4] !== (s.nextFalt ?? 0) || k[5] !== zs.length || k[6] !== (s.stationer?.length ?? 0)) return false;
  for (let i = 0, j = 7; i < zs.length; i++, j += 4) { const z = zs[i]; if (k[j] !== z.x || k[j + 1] !== z.y || k[j + 2] !== z.w || k[j + 3] !== z.h) return false; }
  return true;
}
export function lagerRutor(s: State) {
  const zs = zonesOf(s);
  let r = rutor.get(s);
  if (r && rutorGiltiga(r, s, zs)) return r.g;
  if (!r || r.g.length !== W * H) { r = { zs, k: [], g: new Uint8Array(W * H), satta: [] }; rutor.set(s, r); }
  for (const i of r.satta) r.g[i] = 0;
  r.satta = [];
  const d = LAGER.bredvid;
  for (const z of zs) for (let y = Math.max(0, z.y - d); y < Math.min(H, z.y + z.h + d); y++) for (let x = Math.max(0, z.x - d); x < Math.min(W, z.x + z.w + d); x++) {
    const i = y * W + x;
    if (r.g[i]) continue;
    if (!faltAt(s, x, y) && !iHagen(s, x, y)) { r.g[i] = 1; r.satta.push(i); } // inte i en hage (steg 15.1.148; hagen ändrar byggV)
  }
  r.zs = zs; r.k = [W, H, s.byggV ?? 0, s.falt?.length ?? 0, s.nextFalt ?? 0, zs.length, s.stationer?.length ?? 0];
  for (const i of varuRutor(s)) if (!r.g[i]) { r.g[i] = 1; r.satta.push(i); }
  for (const z of zs) r.k.push(z.x, z.y, z.w, z.h);
  return r.g;
}
export function stacksOf(s: State): Stack[] {
  return s.stackar ??= [];
}
const harNagot = (a: Stack) => a.n > 1e-6 || (a.dold ?? 0) > 1e-6; // i stacken ligger något, om så bara det som är gömt i den (den giftiga svampen)
export const tidy = (s: State) => { s.stackar = stacksOf(s).filter(harNagot); changed(s); };

// ---------- summorna ----------
// Summorna räknas om när en stack ändrats. Allt som ändrar en stack anropar changed (bygg.ts när ett hus flyttar en stack),
// som glömmer summorna
export const changed = (s: State) => { summor.delete(s); lagerV++; byLagerV.set(s, lagerVersion(s) + 1); fragaAndrad(s); };
let lagerV = 0; // ökar varje gång en stack ändrats (slagen inom räckhåll, slagFinns)
// talet som ökar varje gång en stack ändrats, för den som sparar något ur stackarna (rövarens platser, steg 15.1.176)
const byLagerV = new WeakMap<State, number>(); // per by: en grannby som vaknat eller den tänkta byn (teknikvarde.ts) ändrar inte svaren här
export const lagerVersion = (s: State) => byLagerV.get(s) ?? 0;
// testläget (steg 4.5.7.8): lagerplatsen tas bort. Det som låg där blir liggande som högar på marken, och byn bär det till
// de andra lagerplatserna. Den sista lagerplatsen tas inte bort (lagerHinder). false = den togs inte bort
export const lagerHinder = (s: State) => zonesOf(s).length <= 1 ? 'Byn har bara den här lagerplatsen' : undefined;
export function taBortLager(s: State, z: Zone) {
  if (lagerHinder(s) || !zonesOf(s).includes(z)) return false;
  s.lagren = zonesOf(s).filter(q => q !== z);
  changed(s);
  log(s, `${z.namn ? stor(lagerIMening(z)) : 'En lagerplats'} togs bort i testläget.`, 'world');
  return true;
}
// ag: ägarnas delar per slag, räknade först när någon frågar efter slaget (undefined = ingen stack med ägare)
// finns: slagen som har en stack någonstans, i förrådet eller utanför (och det gömda i sin värdstack), steg 12.1.184
// lagrade och ute: stackarna i förrådet och de utanför det (steg 16.3.578)
// per: alla stackar per slag, i och utanför förrådet, i stackarnas ordning (steg 12.1.186): frågorna om ett slag går bara igenom dess stackar
interface Summa { st: Stack[]; n: Record<string, number>; w: Record<string, number>; ag: Map<string, Del | undefined>; agKlar?: true; lagrade: Stack[]; ute: Stack[]; finns: Set<string>; finnsI?: Map<readonly string[], readonly string[]>; per: Map<string, Stack[]> }
const summor = new WeakMap<State, Summa>();
function summa(s: State) {
  const st = stacksOf(s), c = summor.get(s);
  if (c && c.st === st) return c;
  const n: Record<string, number> = {}, w: Record<string, number> = {}, lagrade: Stack[] = [], ute: Stack[] = [], finns = new Set<string>(), per = new Map<string, Stack[]>();
  const g = lagerRutor(s);
  for (const a of st) {
    finns.add(a.k); if (a.dold) finns.add(DOLD_I[a.k]);
    const l = per.get(a.k); if (l) l.push(a); else per.set(a.k, [a]);
    if (!lagradI(s, g, a.x, a.y)) { ute.push(a); continue; }
    lagrade.push(a);
    n[a.k] = (n[a.k] ?? 0) + a.n; w[a.k] = (w[a.k] ?? 0) + a.n * a.c;
    if (a.dold) { const d = DOLD_I[a.k]; n[d] = (n[d] ?? 0) + a.dold; }
  }
  const ny: Summa = { st, n, w, ag: new Map(), lagrade, ute, finns, per };
  summor.set(s, ny);
  return ny;
}
// ägarnas delar av slaget k i förrådet: stackarna i sin ordning, så att talen blir desamma som när alla slag räknades
// på en gång. Allt som ändrar en stack anropar changed innan någon frågar igen, så delarna hinner inte bli gamla
// Varje slag räknas när någon frågar efter det, över de stackar som ligger i förrådet (summa sparar dem, så att platsen inte
// prövas igen för varje slag; steg 10.2.102)
const INGA: readonly Stack[] = [];
// stackarna av slaget k, i och utanför förrådet, i stackarnas ordning (steg 12.1.186)
export function stackarAv(s: State, k: string): readonly Stack[] {
  const l = summa(s).per.get(k) ?? INGA;
  if (LAGERKOLL.pa && ++LAGERKOLL.n % 64 === 0) { const ny = stacksOf(s).filter(a => a.k === k); if (ny.length !== l.length || ny.some((a, i) => a !== l[i])) LAGERKOLL.fel.push(`stackarna av ${k}: ${l.length} i minnet, ${ny.length} nyräknade`); }
  return l;
}
// vakten i testerna (steg 12.1.186): pa = var 64:e fråga om ett slags stackar jämförs med en nyräknad lista; felen samlas i fel
export const LAGERKOLL = { pa: false, n: 0, fel: [] as string[] };
// rutnätet, stackarna per slag och summorna jämförda med nyräknade (kor.ts, en gång i timmen). Ger felen i ord
export function lagerVakt(s: State) {
  const fel: string[] = [], c = summa(s), st = stacksOf(s), zs = zonesOf(s), d = LAGER.bredvid;
  for (const z of zs) for (let y = z.y - d; y < z.y + z.h + d; y++) for (let x = z.x - d; x < z.x + z.w + d; x++) if (isStored(s, x, y) !== isStoredNu(s, x, y)) fel.push(`rutan ${x},${y} i rutnätet`);
  for (const a of st) if (isStored(s, a.x, a.y) !== isStoredNu(s, a.x, a.y)) fel.push(`rutan ${a.x},${a.y} med ${a.k} i rutnätet`);
  const per = new Map<string, Stack[]>(), n: Record<string, number> = {};
  for (const a of st) {
    const l = per.get(a.k); if (l) l.push(a); else per.set(a.k, [a]);
    if (isStoredNu(s, a.x, a.y)) { n[a.k] = (n[a.k] ?? 0) + a.n; if (a.dold) { const h = DOLD_I[a.k]; n[h] = (n[h] ?? 0) + a.dold; } }
  }
  for (const [k, l] of per) { const m = c.per.get(k) ?? INGA; if (m.length !== l.length || l.some((a, i) => a !== m[i])) fel.push(`stackarna av ${k}: ${m.length} i minnet, ${l.length} nyräknade`); }
  for (const [k, m] of c.per) if (!per.has(k) && m.length) fel.push(`stackarna av ${k}: ${m.length} i minnet, inga nyräknade`);
  for (const k of new Set([...Object.keys(n), ...Object.keys(c.n)])) if (Math.abs((n[k] ?? 0) - (c.n[k] ?? 0)) > 1e-9) fel.push(`summan av ${k}: ${c.n[k] ?? 0} i minnet, ${n[k] ?? 0} nyräknad`);
  return fel.concat(LAGERKOLL.fel.splice(0));
}
// ---------- det som går att nå (steg 16.3.537, 16.3.602 och 16.3.607, Lagerplatser och Översvämningen i designdokumentet) ----------
// går det som ligger på rutan att komma åt från lägrets mitt? Inte det i sjön, i en vägg eller i en ficka utan väg dit, och inte det i
// en översvämning eller bakom den, ens i ett förrådshus där vattnet står innanför dörren. Räkningen av vad man kan ta (amountOf, agOf,
// stored, slagFinns), hämtningen, bärandet och platsen där något läggs frågar alla här. Kartan räknas om när vattnet, isen, väggarna,
// stationerna eller lägrets mitt ändras (vattnet ändrar byggV, touch i byggnad.ts)
const narKartor = new WeakMap<State, { vt: Uint8Array; b: number; r: number; x: number; y: number; is: boolean; nas: Uint8Array; solid: Uint8Array; v: Uint8Array }>();
let narFraga = 0, narSvar: Uint8Array | undefined; // kartan medan samma fråga pågår (fraga.ts)
function narKarta(s: State): Uint8Array {
  const nr = fragaNr(s);
  if (nr && nr === narFraga) return fragaKoll('det som går att nå', narSvar!, () => narKartaNu(s));
  const v = narKartaNu(s);
  if (nr) { narFraga = nr; narSvar = v; }
  return v;
}
function narKartaNu(s: State): Uint8Array {
  const f = lagretsMitt(s), r = stationRutor(s).n, b = s.byggV ?? 0, vt = vattenNu(s), is = isKost(s) !== undefined;
  let c = narKartor.get(s);
  if (!c || c.vt !== vt || c.b !== b || c.r !== r || c.x !== f.x || c.y !== f.y || c.is !== is) {
    // samma karta som för arbetsplatserna (nabar.ts), men inget hämtas ur en vägg, i sjön eller på dess is, bara på bryggan
    const nas = nasVid(s, f.x, f.y);
    const g = gridOf(s), lika = (a: ArrayLike<number>, b: ArrayLike<number>) => a === b || Array.prototype.every.call(a, (q: number, i: number) => q === b[i]);
    let v = c && c.nas === nas && c.vt === vt && lika(c.solid, g.solid) ? c.v : undefined; // inget har stängts eller öppnats, och väggarna är desamma
    if (!v) { v = nas.slice(); for (let i = 0; i < v.length; i++) if (g.solid[i] === 1 || vt[i] === T.Vatten && !(g.brygga[i] && !s.flod)) v[i] = 0; }
    narKartor.set(s, c = { vt, b, r, x: f.x, y: f.y, is, nas, solid: g.solid, v });
  }
  return c.v;
}
export function garAttNa(s: State, x: number, y: number) { return narKarta(s)[key(Math.floor(x), Math.floor(y))] > 0; }
// ett ting (redskap, plagg, kärl, skrift): det någon har med sig går alltid att nå, det som ligger på en ruta som det andra. Allt som väljer,
// räknar eller tar ett löst ting frågar här, också rövarna; det som bara räknar vad någon äger eller vad det är värt gör det inte
export const tingNas = (s: State, t: Ting) => aven || t.x === undefined || t.y === undefined || garAttNa(s, t.x, t.y);
// Vattnet ändrar inte vad någon äger eller vad det är värt: frågor om det (värdet, rikedomen, det en person äger, statistiken)
// räknar också det som inte går att nå just nu
let aven = false;
export function avenUnderVattnet<T>(f: () => T): T { const f0 = aven; aven = true; try { return f(); } finally { aven = f0; } }
// allt av slaget k i förrådet, också det vattnet står på (amountOf räknar det som går att ta)
export const alltIByn = (s: State, k: string) => avenUnderVattnet(() => amountOf(s, k));
const na = (s: State, a: { x: number; y: number }) => aven || garAttNa(s, a.x, a.y);
// summorna över de stackar som går att nå, räknade en gång per ändring av kartan och lagret; går allt att nå är de förrådets egna
const narSummor = new WeakMap<State, { av: Summa; v: Uint8Array; ny: Summa }>();
let summaFraga = 0, summaSvar: Summa | undefined; // summorna medan samma fråga pågår (fraga.ts): inget i förrådet eller på kartan har ändrats
function narSumma(s: State): Summa {
  if (aven) return summa(s);
  const nr = fragaNr(s);
  if (nr && nr === summaFraga) return fragaKoll('summorna över det som går att nå', summaSvar!, () => narSummaNu(s));
  const v = narSummaNu(s);
  if (nr) { summaFraga = nr; summaSvar = v; }
  return v;
}
function narSummaNu(s: State): Summa {
  const av = summa(s), v = narKarta(s);
  const c = narSummor.get(s);
  if (c && c.av === av && c.v === v) return c.ny;
  const na = (_s: State, a: Stack) => v[key(Math.floor(a.x), Math.floor(a.y))]! > 0; // kartan är redan hämtad
  let alla = true;
  for (const a of av.st) if (!na(s, a)) { alla = false; break; }
  if (alla) { narSummor.set(s, { av, v, ny: av }); return av; } // allt går att nå, som nästan alltid
  const ny: Summa = { st: av.st, n: {}, w: {}, ag: new Map(), lagrade: av.lagrade.filter(a => na(s, a)), ute: av.ute.filter(a => na(s, a)), finns: new Set(), per: new Map() };
  for (const [k, l] of av.per) { const m = l.filter(a => na(s, a)); if (!m.length) continue; ny.per.set(k, m); ny.finns.add(k); if (m.some(a => a.dold)) ny.finns.add(DOLD_I[k]); }
  for (const a of ny.lagrade) {
    ny.n[a.k] = (ny.n[a.k] ?? 0) + a.n; ny.w[a.k] = (ny.w[a.k] ?? 0) + a.n * a.c;
    if (a.dold) { const d = DOLD_I[a.k]; ny.n[d] = (ny.n[d] ?? 0) + a.dold; }
  }
  narSummor.set(s, { av, v, ny });
  return ny;
}
function agOf(s: State, k: string) {
  if (nara) { let d: Del | undefined; for (const a of stackarAv(s, k)) if (a.ag && nas(s, a)) addDel(d ??= {}, a.ag); return d; } // i räckhåll (delarna är hela saker per ägare: ordningen spelar ingen roll)
  const c = narSumma(s);
  if (!c.per.has(k)) return undefined; // ingen stack av slaget, varken i lagret eller vid arbetet: ingen äger något av det
  // första frågan efter att summorna räknats om går igenom stackarna en gång för alla slag (förut en gång per slag som frågades);
  // varje slag läggs ihop i stackarnas ordning som förut
  if (!c.agKlar) {
    for (const a of c.lagrade) if (a.ag) { let d = c.ag.get(a.k); if (!d) c.ag.set(a.k, d = {}); addDel(d, a.ag); }
    c.agKlar = true;
  }
  // det som ligger vid arbetet räknas i mängden (amountOf), och då med sina ägare: annars såg en annans kött intill grillen ut som byns
  return vidPlats ? vidArbetetsAgare(s, k, c.ag.get(k)) : c.ag.get(k);
}
// hur mycket byn har att ta av ett slag: inte det som ingen når (garAttNa; allt: alltIByn). Redskapen
// räknas på tingen (agande.ts)
export function amountOf(s: State, k: string) {
  if (isTool(k)) { let n = 0; for (const t of tingOf(s)) if (iSlag(t.k, k) && tingNas(s, t)) n += t.c; return n; } // en grupp: alla i den (steg 12.2.5)
  if (nara) { const h = SAKER[k]?.i, kk = h ?? k; let n = 0; for (const a of stackarAv(s, kk)) if (nas(s, a)) n += h ? a.dold ?? 0 : a.n; return n; } // i räckhåll (en summa: utan sorteringen)
  return (narSumma(s).n[k] ?? 0) + (vidPlats ? vidArbetet(s, k) : 0);
}
// mängden gånger skicket (för värdet, varde.ts), också det som ligger under vatten
export const wornOf = (s: State, k: string) => isTool(k) ? alltIByn(s, k) : summa(s).w[k] ?? 0;
export function foodOf(s: State) { const n = narSumma(s).n; let f = 0; for (const k of FOOD) f += n[k] ?? 0; return f; }

// ---------- vems det är (egendom.ts) ----------
// byns del är det ingen annan äger (stackarna sparar bara de andra ägarna, steg 15.1.18)
export const ownsId = (s: State, id: number, k: string) => id === BYN ? villageAmount(s, k) : agOf(s, k)?.[id] ?? 0;
export const ownsAmount = (s: State, p: Person, k: string) => ownsId(s, p.id, k);
// alla som äger något av slaget k, utom byn: invånare, gäster, tron och budgetens delar (id under BYN)
export const agarna = (s: State, k: string) => Object.entries(agOf(s, k) ?? {}).map(([id, n]) => ({ id: +id, n }));
// hur mycket av slaget k invånarna äger tillsammans (resten är byns)
export const ownedSum = (s: State, k: string) => sumOf(agOf(s, k));
// det av slaget k som är byns: det som inte ägs av någon, levande, död, gäst, handlare eller kyrka (steg 15.1.18)
export const villageAmount = (s: State, k: string) => Math.max(0, amountOf(s, k) - ownedSum(s, k));
// det av slaget k som p får ta: sitt eget och byns
export const mayTake = (s: State, p: Person, k: string) => ownsAmount(s, p, k) + villageAmount(s, k);
// det av slaget k som någon tro äger (steg 10.3.17)
export const kyrkornas = (s: State, k: string) => { const d = agOf(s, k); let n = 0; if (d) for (const o in d) if (+o < BYN) n += d[o]; return n; };
// det av slaget k som får tas till ett behov (maten och veden till elden, steg 16.3.614): ägarens (fran, stöld), annars det p får ta till
// sig själv (farTaSjalv), annars allt
export const takeLimit = (s: State, k: string, p?: Person, fran?: number) => fran !== undefined ? ownsId(s, fran, k) : p ? farTaSjalv(s, p, k) : amountOf(s, k) - kyrkornas(s, k);
// allt p äger i förrådet, per slag (i den ordning slagen först har ägare bland stackarna, som förut)
// hela förrådet också när frågan ställs inom räckhåll (iRackhall): agOf räknar då bara stackarna där, och ett slag som
// bara ligger utom räckhåll gav inga ägare (kraschen i lagens röst, steg 12.1.229). Också det som ligger under vatten är hens
export function ownedStock(s: State, p: Person | number) { return avenUnderVattnet(() => iHelaForradet(() => ownedStockHela(s, p))); }
function ownedStockHela(s: State, p: Person | number) {
  const id = typeof p === 'number' ? p : p.id, out: Record<string, number> = {}, sett = new Set<string>();
  for (const a of summa(s).st) {
    if (!a.ag || sett.has(a.k) || !isStored(s, a.x, a.y)) continue;
    sett.add(a.k);
    const v = agOf(s, a.k)![id]; if (v > 0) out[a.k] = v;
  }
  return out;
}
// var och ens andelar i förrådet i värde (steg 3.2.1): ägarens id till summan av andelen gånger v(slaget)
export function agarVarde(s: State, v: (k: string) => number) {
  const m = new Map<number, number>();
  for (const a of stacksOf(s)) if (a.ag) for (const id in a.ag) m.set(+id, (m.get(+id) ?? 0) + a.ag[id] * v(a.k));
  return m;
}
// n av slaget k byter ägare (gåva, byte), utan att flyttas. Bara hela saker: en del av en sak blir en hel (steg 2.10.7).
// Ger hur mycket som bytte ägare. Det som går att ta byter ägare först, och sedan det som ligger under vatten
export function ownMove(s: State, k: string, n: number, from: number, to: number) {
  if (from === BYN) return 0;
  let v = 0;
  n = Math.ceil(n - HEL);
  for (const a of narForst(s, k)) {
    const m = Math.min(n - v, a.ag?.[from] ?? 0);
    if (m <= 1e-12) continue;
    a.ag![from] -= m; v += m;
    if (to !== BYN) a.ag![to] = (a.ag![to] ?? 0) + m;
    cleanDel(s, a);
    if (n - v <= 1e-12) break;
  }
  changed(s);
  return v;
}
// n hela av slaget k som är byns (ingen äger dem) får ägaren to, utan att flyttas (budgeten, steg 10.5.7). Ger hur många
export function fromByn(s: State, k: string, n: number, to: number) {
  let v = 0;
  n = Math.floor(n + HEL);
  for (const a of narForst(s, k)) {
    if (n - v < 1) break;
    const m = Math.min(n - v, Math.floor(a.n - sumOf(a.ag) + HEL));
    if (m < 1) continue;
    (a.ag ??= {})[to] = (a.ag[to] ?? 0) + m; v += m;
  }
  if (v) changed(s);
  return v;
}
// den som dött eller flyttat äger inget längre: delen blir byns
export function releaseOwner(s: State, id: number) {
  if (s.delar) delete s.delar[id]; // det påbörjade försvinner med hen
  if (s.andelRest) delete s.andelRest[id];
  for (const a of stacksOf(s)) if (a.ag?.[id] !== undefined) { delete a.ag[id]; cleanDel(s, a); }
  // redskapen och plaggen som blev kvar blir byns, och ingen bär eller håller dem längre (placeTools lägger dem i förrådet)
  for (const t of tingOf(s)) {
    if (t.agare === id) t.agare = BYN;
    if (t.inne?.ag === id) t.inne.ag = BYN; // det hen hade i en annans kruka (steg 16.3.443)
    if (t.hos === id) t.hos = undefined;
    if (t.lass === id) t.lass = undefined;
    if (t.krok === id) t.krok = undefined;
    if (t.bar === id) t.bar = undefined;
  }
  changed(s);
}
// allt id äger i alla stackar, också de utanför förrådet, per slag (arv.ts)
export function ownedAll(s: State, id: number) {
  const o: Record<string, number> = {};
  for (const a of stacksOf(s)) { const v = a.ag?.[id]; if (v) o[a.k] = (o[a.k] ?? 0) + v; }
  return o;
}
// det av det egna som id kan ta med sig: inte det som ligger under vatten eller bakom det (den som flyttar, arv.ts)
export function ownedNar(s: State, id: number) {
  const o: Record<string, number> = {};
  for (const a of stacksOf(s)) { const v = a.ag?.[id]; if (v && na(s, a)) o[a.k] = (o[a.k] ?? 0) + v; }
  return o;
}
// id:s delar går över till andra (arv): f säger hur stor del av varje stack var och en får (summan 1)
// i hela saker: den med störst rest får det som blir över (steg 2.10.7). Det påbörjade försvinner med den döda
export function passOn(s: State, id: number, f: Record<number, number>) {
  const vem = Object.keys(f).map(Number).filter(o => f[o] > 0);
  for (const a of stacksOf(s)) {
    const v = a.ag?.[id];
    if (v === undefined) continue;
    delete a.ag![id];
    heltFordelat(vem.map(o => f[o]), v).forEach((m, i) => { if (m > 0) a.ag![vem[i]] = (a.ag![vem[i]] ?? 0) + m; });
    cleanDel(s, a);
  }
  if (s.delar) delete s.delar[id];
  changed(s);
}
// id bär bort n av slaget k av sitt eget (den som flyttar): det försvinner ur stackarna
export function carryOff(s: State, id: number, k: string, n: number) {
  n = helt(n); // bara hela saker
  for (const a of stacksOf(s)) {
    if (a.k !== k || !na(s, a)) continue;
    const m = Math.min(n, a.ag?.[id] ?? 0, a.n);
    if (m <= 1e-12) continue;
    a.n -= m; a.ag![id] -= m; n -= m;
    cleanDel(s, a);
    if (n <= 1e-12) break;
  }
  tidy(s);
}
// stackens ägare: bara levande personer med något kvar, och aldrig mer än stacken
function cleanDel(s: State, a: Stack) {
  const d = a.ag;
  if (!d) return;
  let sum = 0;
  for (const o in d) {
    // en tro (kyrkaId, id under noll) äger tills den dör ut (releaseOwner, steg 10.3.17); det någon bar åt en tro som dött ut
    // blir byns när det läggs ner, som det en död utan arvingar ägde (arvKrok). Budgetens delar (id från BUDGET_BAS och neråt) äger så länge budgeten finns
    const q = +o <= BYN ? undefined : byId(s, +o), tro = arKyrka(+o) ? s.tron?.find(t => kyrkaId(t.id) === +o) : undefined;
    const borta = +o >= BYN ? !q || !alive(q) : arKyrka(+o) && (!tro || tro.slut !== undefined);
    if (borta || !(d[o] > 1e-9)) delete d[o]; else sum += d[o];
  }
  if (sum > a.n + HEL) { const ks = Object.keys(d); heltFordelat(ks.map(o => d[o]), a.n).forEach((m, i) => { d[ks[i]] = m; if (!(m > 0)) delete d[ks[i]]; }); }
  if (!Object.keys(d).length) delete a.ag;
}

// ---------- hela saker (steg 2.10.7) ----------
// Stackarna, det gömda i dem och ägarnas delar är alltid hela tal. Det som kommer till i delar (byns andel av en skörd, det
// som blir av en halv portion när den lagas) räknas hos ägaren i s.delar (ägare → slag → under 1) tills det blivit en hel
// sak, och när någon tar en del av en sak tas en hel, och resten blir påbörjad hos ägaren. Det påbörjade tas först. Det
// som försvinner i delar (sorteras bort, gömt som förfaller) räknas i s.forlust tills en hel sak försvunnit. Arbetet räknas
// hos den som arbetar (p.delar, steg.ts), så att bördan bara får hela saker
const HEL = 1e-6;
export const helt = (n: number) => Math.floor(n + HEL);
// v (helt) fördelat på delar i förhållande till hur stora de är; det som blir över går till den med störst rest, vid lika den
// första. Ingen får mer än sin del när v inte är större än summan och delarna är hela
export function heltFordelat(delar: number[], v: number): number[] {
  const sum = delar.reduce((x, y) => x + y, 0);
  if (!(sum > 0) || v <= 0) return delar.map(() => 0);
  const x = delar.map(d => d * v / sum), ut = x.map(q => helt(q));
  let kvar = v - ut.reduce((a, b) => a + b, 0);
  for (const i of x.map((_, i) => i).sort((a, b) => (x[b] - ut[b]) - (x[a] - ut[a]) || a - b)) { if (kvar <= 0) break; ut[i]++; kvar--; }
  return ut;
}
function pabörjat(s: State, o: number, k: string) { return s.delar?.[o]?.[k] ?? 0; }
function setPabörjat(s: State, o: number, k: string, v: number) {
  const d = (s.delar ??= {}), m = (d[o] ??= {});
  if (v > HEL) m[k] = v; else delete m[k];
  if (!Object.keys(m).length) delete d[o];
}
// n av slaget k kommer till; ag = ägarnas delar (resten är byns). Varje ägares del läggs till hens påbörjade, och det som
// blivit hela saker ger det som läggs i stacken
function hela(s: State, k: string, n: number, ag?: Del) {
  const d: Del = {};
  let tot = 0, egna = 0;
  const lagg = (o: number, v: number) => {
    const t = pabörjat(s, o, k) + v, w = helt(t);
    setPabörjat(s, o, k, t - w);
    if (w > 0) { tot += w; if (o !== BYN) d[o] = (d[o] ?? 0) + w; }
  };
  for (const o in ag) if (+o !== BYN && ag[o] > HEL) { lagg(+o, ag[o]); egna += ag[o]; }
  lagg(BYN, Math.max(0, n - egna));
  return { n: tot, ag: Object.keys(d).length ? d : undefined };
}
// det som tagits (ägarnas delar i d) i hela saker per ägare: en bruten del går tillbaka till ägarens påbörjade, där den kom
// ifrån, så att det som bärs är hela saker (steg 11.1.74)
export function helaAv(s: State, k: string, d: Del): Del {
  const h = hela(s, k, sumOf(d), d), ut: Del = { ...h.ag }, byn = h.n - sumOf(h.ag);
  if (byn > 1e-9) ut[BYN] = byn;
  return ut;
}
// n av slaget k försvinner i delar: det som blivit hela saker
function forlorat(s: State, k: string, n: number) {
  const f = (s.forlust ??= {}), t = (f[k] ?? 0) + n, w = helt(t);
  if (t - w > HEL) f[k] = t - w; else delete f[k];
  return w;
}
// ta v hela ur stacken a: av byns del och ägarnas i förhållande till hur stora de är
// med: bara ur de ägarnas delar (villDel)
export function minska(s: State, a: Stack, v: number, med: (o: number) => boolean = () => true) {
  const ks = Object.keys(a.ag ?? {}), m = heltFordelat([med(BYN) ? a.n - sumOf(a.ag) : 0, ...ks.map(o => med(+o) ? a.ag![o] : 0)], v);
  ks.forEach((o, i) => { a.ag![o] -= m[i + 1]; });
  a.n -= v;
  cleanDel(s, a);
  return Object.fromEntries(ks.map((o, i) => [o, m[i + 1]]));
}
// vems n av något är, när ag säger vems det var (jämkat om det minskat) och resten är owner. Med s ger owner byns
// andel av resten till byn: mer ju fattigare byn är (delning.ts)
// I hela saker (steg 2.10.7): det som blir över av ägarens del räknas hos hen (s.andelRest) till nästa gång
function shareOf(ag: Del | undefined, n: number, owner = BYN, s?: State, k?: string): Del {
  const sum = sumOf(ag), f = sum > n ? n / sum : 1, d: Del = {};
  addDel(d, ag, f);
  const r = n - sum * f;
  if (s && owner !== BYN && r > HEL) {
    const fo = 1 - (s.delning?.andel ?? 0), ar = (s.andelRest ??= {}), t = r * fo + (ar[owner] ?? 0), w = Math.min(helt(r), helt(t));
    if (t - w > HEL) ar[owner] = Math.min(t - w, 1 - HEL); else delete ar[owner];
    if (w > 0) d[owner] = (d[owner] ?? 0) + w;
    if (k && helt(r) > w) count(s, 'delningVarde', (helt(r) - w) * grundvarde(k)); // det som gick till byn (steg 10.5.3)
    if (r - helt(r) > HEL) d[owner] = (d[owner] ?? 0) + (r - helt(r)) * fo; // en del av en sak: påbörjad hos ägaren (hela)
  } else if (owner !== BYN && r > 1e-12) d[owner] = (d[owner] ?? 0) + r;
  delete d[BYN];
  return d;
}

// ---------- platser ----------
// kan något ligga eller byggas på rutan? Inte på vatten, sten, inpå elden, i ett hus eller där en station står (stationer.ts),
// utom förvaringen. utomElden = bortse från elden (ett hus som får byggas där elden står, när elden flyttas, eldflytt.ts)
// utomStation: en station, möbel eller eld som står ute hindrar inte (den rivs innan huset byggs, steg 10.2.77)
// rutan ligger i en hage eller på dess staket (samma test som rutaFri i odling.ts, skrivet här för att undvika ett importvarv, steg 15.1.148)
export { iHageRuta }; // (hagruta.ts, steg 16.1.54)
// utomHage: det som står i hagen (vattenhon) får stå där
export function usable(s: State, x: number, y: number, utomElden = false, utomStation = false, utomVag = false, utomHage = false) {
  const m = getMap(s.seed), f = eldPlats(s);
  if (!inMap(x, y)) return false;
  const t = m.tiles[y * W + x];
  if (s.torg && x >= s.torg.x && y >= s.torg.y && x < s.torg.x + s.torg.w && y < s.torg.y + s.torg.h) return false; // på torget byggs och ställs inget (steg 7.3.13)
  if (t === T.Vatten || s.flod && iVattnetNu(s, y * W + x) || t === T.Sten || !utomElden && Math.max(Math.abs(x - f.x), Math.abs(y - f.y)) <= 1 || bitAt(s, x, y) && !(utomVag && MATERIAL[bitAt(s, x, y)!.m]?.vag && !MATERIAL[bitAt(s, x, y)!.m].brygga) || sittAt(s, x, y) && !utomStation || faltAt(s, x, y) || angAt(s, x, y)) return false; // inte heller på ett fält (odling.ts) eller en slåtteräng (slatter.ts, steg 10.11.5)
  if (!utomHage && iHageRuta(s, x, y)) return false; // inget läggs eller byggs i en hage eller på dess staket (steg 15.1.148)
  if (s.heliga?.length && heligRuta(s, x, y)) return false;
  if (s.runstenar?.some(r => r.x === x && r.y === y)) return false; // runstenen står kvar (steg 10.6.1) // på en helig plats byggs inget (steg 8.5.5)
  const st = stationAt(s, x, y);
  return !st || !!stationDef(st.k)?.forvar || utomElden && !!stationDef(st.k)?.eld || utomStation && !st.inne; // i en hylla, kista eller ett ställ ligger saker (steg 2.3.6); grillen flyttas med elden
}
// vuxna träd i lagerplatsen z: de fälls först (steg 3.6.9), så i skogen bara när byn har en yxa (Infinity annars).
// rojt: byn som väcks har redan röjt där (gorPlats i vackt.ts, steg 16.3.564)
function skogI(s: State, z: Zone, rojt = false) {
  const g = groundOf(s); let n = 0;
  for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) if (inMap(x, y) && g.trees[y * W + x] >= FOREST) n++;
  return n && !rojt && !nTools(s, 'yxa') ? Infinity : n;
}
export const allUsable = (s: State, z: Zone) => { for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) if (!usable(s, x, y) || underMinnet(s, key(x, y))) return false; return true; }; // inte där byn minns att vattnet nått (steg 3.8.7, flod.ts)
export const overlaps = (a: Pick<Zone, 'x' | 'y' | 'w' | 'h'>, b: Pick<Zone, 'x' | 'y' | 'w' | 'h'>, gap: number) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
// rutorna runt en lagerplats, närmast först (från fran till och med till rutor ut). En i taget, så att den som letar efter
// den första lediga inte går igenom hela kartan
// Bara kanten av varje ring gås igenom, rad för rad som förut (övre raden, sidorna, nedre raden). fore = en snabb kontroll
// som görs före usable (samma rutor och samma ordning, bara färre dyra kontroller). Ringarna slutar vid kartans kant
function* ringTiles(s: State, z: Zone, fran = 1, till = LAGER.bredvid, fore?: (x: number, y: number) => boolean) {
  const ok = (x: number, y: number) => (!fore || fore(x, y)) && usable(s, x, y);
  for (let d = fran; d <= till; d++) {
    const x0 = z.x - d, x1 = z.x + z.w - 1 + d, y0 = z.y - d, y1 = z.y + z.h - 1 + d;
    if (x0 < 0 && y0 < 0 && x1 >= W && y1 >= H) return; // ringen ligger helt utanför kartan, och alla efter den också
    for (let x = x0; x <= x1; x++) if (ok(x, y0)) yield { x, y: y0 };
    for (let y = y0 + 1; y < y1; y++) { if (ok(x0, y)) yield { x: x0, y }; if (ok(x1, y)) yield { x: x1, y }; }
    for (let x = x0; x <= x1; x++) if (ok(x, y1)) yield { x, y: y1 };
  }
}
const key = (x: number, y: number) => y * W + x;
// redskapen som ligger på en ruta (inte i någons hand eller börda). En kniv vid slaktbänken (vid, stationer.ts) ligger kvar
// där och räknas inte till det som ligger i förrådet eller på marken
const ligger = (t: Ting) => t.x !== undefined && t.hos === undefined && t.lass === undefined && t.vid === undefined && t.bar === undefined && t.krok === undefined;
export const lying = (s: State) => tingOf(s).filter(ligger);
// står redskapet på en ruta, också ett som hör till en station (lyran vid scenen): då lägger ingen något annat där. Ett hus
// som blir förrådshus gör rutan till förråd, med det som redan står där (steg 9.1)
const paRutan = (t: Ting) => t.x !== undefined && ingenHar(t) && t.krok === undefined;
// ---------- inget ligger i elden (steg 12.1.153, Förvaring: Lagerplatserna) ----------
// rutorna där det brinner eller kan brinna: lägereldarna (den första och brasorna, s.eldar), och i en färdig station med eld
// (ELDSTATIONER, stationseld.ts) delen med elden (örtkökets härd) eller hela stationen. Där läggs inga högar
export function eldRutor(s: State): Set<number> {
  const ut = new Set<number>();
  for (const q of eldensRutor(s.fire, eldPlats(s))) if (inMap(q.x, q.y)) ut.add(key(q.x, q.y));
  for (const e of s.eldar ?? []) for (const q of eldensRutor(e)) if (inMap(q.x, q.y)) ut.add(key(q.x, q.y));
  for (const t of stationerOf(s)) {
    if (!isKlar(t) || !eldDef(t)) continue;
    const r = delarAv(t), med = r.filter(q => q.del?.eld);
    for (const q of med.length ? med : r) for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) if (inMap(x, y)) ut.add(key(x, y));
  }
  return ut;
}
// det som ligger på en eldruta (en eld som tänts eller en härd som byggts där en hög låg) flyttas till närmaste fria ruta: i
// förrådet till en annan plats där, annars bredvid som när någon lägger ner sin börda. Redskapen får en ny plats av placeTools
export function ingetIElden(s: State) {
  const eld = eldRutor(s), st = stacksOf(s), flytt = st.filter(a => eld.has(key(a.x, a.y)));
  for (const t of lying(s)) if (eld.has(key(t.x!, t.y!))) { t.x = undefined; t.y = undefined; }
  if (!flytt.length) return;
  s.stackar = st.filter(a => !flytt.includes(a));
  // högen bär med sig sitt tillstånd (steg 12.1.208): blöt ved är blöt, vätan och torkningen följer med till en ny hög, och det
  // gömda hamnar i högen där den lades, på samma väg som en börda som läggs ner
  for (const a of flytt) {
    flyttas = a; laggsBlot = !!a.blot;
    try {
      if (isStored(s, a.x, a.y)) { place(s, a.k, a.n, a.c, a.ag, undefined, 0, { x: a.x, y: a.y }); if (a.dold) hide(s, a.k, a.dold); continue; }
      const g = laggBredvid(s, s.stackar, eld, a.k, a.n, a.c, a.ag, a.x, a.y);
      if (a.dold) hide(s, a.k, a.dold, g);
    } finally { flyttas = undefined; laggsBlot = false; }
  }
  changed(s);
}

// det som ligger i förrådet, per ruta: stackarna och sedan redskapen ts (det sista på en ruta gäller, som i things), och hur
// många redskap som ligger på varje ruta (i ett ställ står flera, steg 2.3.6)
type Occ = Map<number, Stack> & { redskap: Map<number, number>; eld: Set<number>; fram: Set<number> };
function occupancy(s: State, ts = tingOf(s)) {
  const m = new Map<number, Stack>() as Occ;
  m.redskap = new Map();
  m.eld = eldRutor(s); // i elden läggs inget (steg 12.1.153)
  m.fram = new Set(stationerOf(s).filter(isKlar).flatMap(t => framfor(t)).filter(q => inMap(q.x, q.y)).map(q => key(q.x, q.y))); // där man står och arbetar vid en station läggs inget (framFri)
  const g = lagerRutor(s);
  for (const a of stacksOf(s)) if (lagradI(s, g, a.x, a.y)) { const i = key(a.x, a.y); if (!harNagot(a) && m.has(i)) continue; /* en tom stack tar inte platsen från det som ligger där */ m.set(i, a); if (isTool(a.k)) m.redskap.set(i, (m.redskap.get(i) ?? 0) + a.n); } // redskapen i ett ställ tar var sin plats
  // redskapen i en kista (vid) ligger bredvid högarna i den och tar inte deras plats (steg 16.1.174)
  for (const t of ts) if (paRutan(t) && lagradI(s, g, t.x!, t.y!) && !(t.vid !== undefined && forvarAt(s, t.x!, t.y!)?.privat)) { const i = key(t.x!, t.y!); m.set(i, asStack(t)); m.redskap.set(i, (m.redskap.get(i) ?? 0) + 1); }
  return m;
}
// samma bild av lagret för den som bara läser den, en gång per fråga
const lagret = (s: State) => iFraga(s, 'lagret', () => occupancy(s));
const egenBild = (o: Occ): Occ => Object.assign(new Map(o), { redskap: new Map(o.redskap), eld: o.eld, fram: o.fram }); // för den som lyfter högar i bilden (lyft): den delade ändras aldrig
const asStack = (t: Ting): Stack => ({ k: t.k, n: t.c, c: t.c, x: t.x!, y: t.y!, ag: t.agare !== BYN ? { [t.agare]: t.c } : undefined, gor: t.halv?.gor, klar: t.halv && halvKlar(t.halv), id: t.id, q: t.q });
// slaget som ligger på varje ruta i lagerplatserna (en hög eller ett redskap), för platsen i lagret (forradsmal.ts): en ruta där
// något annat ligger rymmer inget av slaget
export function slagPaRutan(s: State) { const o = lagret(s); return (x: number, y: number): string | undefined => o.get(key(x, y))?.k; }
// allt som ligger på marken och i förrådet: stackarna och redskapen
const things = (s: State): Stack[] => [...stacksOf(s), ...lying(s).map(asStack)];
// ligger något på rutan (x, y), en stack eller ett redskap? (tornadon sprider saker bara till tomma rutor)
export const nagotPa = (s: State, x: number, y: number) => things(s).some(a => a.x === x && a.y === y) || tingOf(s).some(t => paRutan(t) && t.x === x && t.y === y); // också det som hör till en station (bensylen vid bänken)
// redskap som ingen har och som inte har någon ruta (nygjorda, tillbakalagda) läggs i förrådet, ett på varje ruta
// (inte facklan som bärs, tänd eller på väg till elden, steg 16.3.206)
const utanRuta = (t: Ting) => t.tand === undefined && t.bokad === undefined && t.hos === undefined && t.lass === undefined && t.x === undefined && t.bar === undefined && t.krok === undefined;
// var slaget k läggs: rutan at om den hör till förrådet och har plats, annars bästa platsen i en lagerplats, annars bredvid
function platsFor(s: State, k: string, occ: Occ, at?: { x: number; y: number }, ag?: Del, n = 0, vems?: Vems, kvar = 0, nara?: { x: number; y: number }) { // kvar: se flyttTill. nara: där den som bär saken står (naraPlats)
  // en lagerplats i ett hus ligger på golv, som inte är usable: där gäller det som zoneSpot frågar, slaget och vems lagerplatsen är
  const z = at && zonesOf(s)[zoneAt(s, at.x, at.y)], far = !!z && allows(z, k) && (z.ag === undefined || !!agarFamilj(s, ag, n)?.some(p => p.id === z.ag));
  return at && isStored(s, at.x, at.y) && (far || usable(s, at.x, at.y)) && roomIn(s, occ, at.x, at.y, k) ? at : zoneSpot(s, k, -Infinity, occ, ag, n) ?? bytPlats(s, k, n + kvar, occ) ?? besideSpot(s, k, occ, undefined, vems ?? vemsAv(n, ag), nara ?? at);
}
// ---------- lagerplatsen går till det som behöver den mest (steg 16.3.642, Förvaring: Förråden växer) ----------
// värdet som n av slaget k förlorar på ett dygn av att ligga ute i stället för under tak, som slitaget räknar det (wearAt). Räknat i
// rumstemperatur, så att ordningen mellan sakerna är densamma hela året och ingen byter tillbaka när vädret slår om. Ett redskaps n är
// dess skick (asStack), och slitaget tar lika mycket av skicket hur slitet det än är: det räknas som en hel sak
export const forlustUte = (k: string, n: number) => grundvarde(k) * (isTool(k) ? Math.max(1, n) : n) * 24 * (wearAt(k, LAGER.ute, true, LAGER.rumstemp) - wearAt(k, LAGER.inne, true, LAGER.rumstemp));
// vad det som ligger på rutan (x, y) i en av byns lagerplatser, så mycket som ligger där nu, förlorar på att läggas ut så att slaget k får
// rutan (v), och vad som då läggs ut (ut), eller ingenting när rutan inte får bytas. Det som ligger i en kista, i ett ställ eller framme på varubordet ligger på sin plats
function bytbar(s: State, k: string, occ: Occ) {
  const pa = new Map<number, { v: number; ut: Record<string, number> }>();
  for (const a of [...stacksOf(s), ...tingOf(s).filter(paRutan).map(asStack)]) { const i = key(a.x, a.y), q = pa.get(i) ?? { v: 0, ut: {} }; q.v += forlustUte(a.k, a.n); q.ut[a.k] = (q.ut[a.k] ?? 0) + a.n; pa.set(i, q); }
  const framme = besokLager.framme(s);
  return (x: number, y: number) => {
    const i = key(x, y), a = occ.get(i), q = pa.get(i), f = forvarAt(s, x, y);
    if (!a || q === undefined || framme.has(i) || f && (f.privat || f.redskap || f.bara && !f.bara.includes(k))) return undefined;
    return lyft(occ, a, () => roomIn(s, occ, x, y, k)) ? q : undefined;
  };
}
// rutorna i byns lagerplatser som slaget k får byta till sig: vad det som ligger där förlorar på att läggas ut (v), och hur mycket av k rutan
// rymmer (r), och det som då läggs ut (ut). Lagerplatserna (z) i samma ordning som för en ledig ruta: den med högst värde för slaget först (byLager)
type BytRuta = { x: number; y: number; v: number; ut: Record<string, number>; r: number; z: number };
function bytRutor(s: State, k: string, occ: Occ): BytRuta[] {
  const ut: BytRuta[] = [];
  if (forlustUte(k, 1) <= 0) return ut; // det som inte förlorar något på att ligga ute behöver ingen lagerplats
  const v = bytbar(s, k, occ);
  byLager(s, k).forEach((z, i) => { for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) {
    const f = v(x, y);
    if (f) ut.push({ x, y, ...f, r: rymd(s, x, y, k), z: i });
  } });
  return ut;
}
// rutan n av slaget k byter till sig: i den bästa lagerplatsen där det finns något att byta med, den där det vinner mest på bytet. Det av k
// som får plats på rutan måste förlora mer på att ligga ute än det som ligger där
function bastByte(rutor: BytRuta[], k: string, n: number): BytRuta | undefined {
  let bast: BytRuta | undefined, vinst = 1e-9;
  for (const q of rutor) { if (bast && q.z !== bast.z) break; const d = forlustUte(k, Math.min(n, q.r)) - q.v; if (d > vinst) { bast = q; vinst = d; } }
  return bast;
}
// rutan som n av slaget k får byta till sig när lagerplatserna är fulla
function bytPlats(s: State, k: string, n: number, occ: Occ): { x: number; y: number; byt: true } | undefined {
  const b = n > 0 ? bastByte(bytRutor(s, k, occ), k, n) : undefined;
  return b && { x: b.x, y: b.y, byt: true };
}
// den som bär hem saken lägger det som låg på rutan på marken intill: på den närmaste lediga rutan i ringen runt lagerplatserna, som
// räknas till förrådet, annars längre ut. Högen flyttas som den är, med ägare, skick, väta och det gömda
function laggIntill(s: State, x: number, y: number, occ: Occ) {
  const st = stacksOf(s), hogar = st.filter(a => a.x === x && a.y === y), ting = tingOf(s).filter(t => paRutan(t) && t.x === x && t.y === y);
  occ.delete(key(x, y)); occ.redskap.delete(key(x, y));
  const plats = (k: string) => {
    let bast: { x: number; y: number } | undefined, bd = Infinity;
    for (const z of zonesOf(s)) if (!fastZon(z)) for (const r of ringTiles(s, z, 1, LAGER.bredvid, (rx, ry) => !occ.has(key(rx, ry)) && Math.hypot(rx - x, ry - y) < bd)) {
      if (zoneAt(s, r.x, r.y) < 0 && roomIn(s, occ, r.x, r.y, k)) { bast = r; bd = Math.hypot(r.x - x, r.y - y); }
    }
    if (!bast) iForradet(() => { bast = besideSpot(s, k, occ, undefined, undefined, { x, y }); });
    return bast!;
  };
  for (const a of hogar) {
    if (!harNagot(a)) { st.splice(st.indexOf(a), 1); continue; }
    for (;;) { // en hylla rymmer mer än marken: då blir det flera högar
      const r = plats(a.k), v = helt(rymd(s, r.x, r.y, a.k)), i = key(r.x, r.y);
      if (a.n <= v) { a.x = r.x; a.y = r.y; occ.set(i, a); break; }
      const ny: Stack = { ...a, n: v, ag: delAv(a.ag, v, a.n), dold: undefined, x: r.x, y: r.y };
      a.ag = minus(a.ag, ny.ag); a.n -= v; st.push(ny); occ.set(i, ny); changed(s);
    }
    changed(s);
  }
  for (const t of ting) { const r = plats(t.k), i = key(r.x, r.y); t.x = r.x; t.y = r.y; occ.set(i, asStack(t)); occ.redskap.set(i, (occ.redskap.get(i) ?? 0) + 1); }
  changed(s);
}
// rutan där tinget t ligger, eller, när det inte har någon ruta än, den i förrådet där det läggs. Den som frågar tittar bara: rutan kan vara
// en som tinget får byta till sig, och det ställs dit med laggTing
export function ledigRuta(s: State, t: Ting) {
  if (t.x !== undefined && t.y !== undefined) return { x: t.x, y: t.y };
  const q = platsFor(s, t.k, occupancy(s), undefined, undefined, 1);
  return { x: q.x, y: q.y };
}
// tinget t läggs i förrådet, på rutan at om den tar emot det, annars på den bästa. Det som låg på rutan läggs intill, så att ingen ruta har
// två högar. Det som redan har en ruta ligger kvar
export function laggTing(s: State, t: Ting, at?: { x: number; y: number }, ts = tingOf(s), nara = at) {
  if (t.x !== undefined && t.y !== undefined) return;
  const occ = occupancy(s, ts), sp = platsFor(s, t.k, occ, at, undefined, 1, undefined, 0, nara);
  if ('byt' in sp) laggIntill(s, sp.x, sp.y, occ);
  t.x = sp.x; t.y = sp.y;
}
function placeOn(s: State, ts: Ting[]) {
  for (const t of ts) {
    if (!utanRuta(t) || tillbakaVid(s, t)) continue; // stationens kniv läggs tillbaka vid stationen
    laggTing(s, t, undefined, ts);
  }
}
// ett redskap som ingen har i handen eller bär, och som inte ligger någonstans (den som höll det släppte det eller dog),
// läggs i förrådet. Görs sist i varje steg (steg.ts), så att alla redskap har en plats när gränssnittet ritar
export const placeTools = (s: State) => placeOn(s, tingOf(s));
// ett redskapsställ på rutan (x, y) finns inte längre (huset revs, lagret flyttades): redskapen som stod i det får en ny
// plats var, av placeTools i slutet av steget
export function stallBorta(s: State, x: number, y: number) { for (const t of lying(s)) if (t.x === x && t.y === y) { t.x = undefined; t.y = undefined; } }
// hur mycket av slaget k som ryms på rutan: en stack, och i en hylla eller kista så många stackar som den rymmer (steg 2.3.6)
export const rymd = (s: State, x: number, y: number, k: string) => { const f = forvarAt(s, x, y); return rutaOf(k) * (f && !f.redskap && !isTool(k) ? f.rymmer : 1); };
// rutan där stationen har sitt redskap (kniven på slaktbänken) är stationens: i lagret läggs inget annat där, varken av den som
// bär in något (rymsPa) eller av den som lägger ner något där hen står (laggBredvid)
const redskapsruta = (s: State, x: number, y: number, st = stationAt(s, x, y)) => !!st && vidRutaAr(st, x, y);
// ryms mer av slaget k på rutan? En stack av samma slag som inte är full, eller ingenting. I ett ställ bara redskap, så
// många som det rymmer. Medan det byggs ryms ett redskap där, annars ligger något annat i stället när det blir klart
// ... och någon når det där: annars lade den som bar dit ner bördan, om och om igen (steg 16.3.602). Frågan kostar mest och ställs sist
const roomIn = (s: State, occ: Occ, x: number, y: number, k: string) => rymsPa(s, occ, x, y, k) && garAttNa(s, x, y);
function rymsPa(s: State, occ: Occ, x: number, y: number, k: string) {
  if (s.flodHot && isFood(k) && flodHotad(s, key(x, y)) && !forvarAt(s, x, y)) return false; // vattnet stiger hit: maten bärs undan (steg 3.8.7)
  if (groundOf(s).trees[key(x, y)] >= FOREST && zonesOf(s).some(z => z.rojs && inZone(z, x, y))) return false; // ett träd i lagret i skogen fälls först (steg 3.6.9)
  if (arBuske(groundOf(s), key(x, y)) && zoneAt(s, x, y) >= 0) return false; // en buske i lagret röjs först (steg 16.3.202)
  if (stubbeOn(s, x, y)) return false; // på en stubbe läggs inget: den grävs bort först (skog.ts, steg 6.5.7)
  if (occ.eld.has(key(x, y))) return false; // i en eld, brasa eller härd läggs inget (steg 12.1.153)
  if (occ.fram.has(key(x, y))) return false; // framför en station står den som arbetar där
  const a = occ.get(key(x, y)), f = forvarAt(s, x, y), st = stationAt(s, x, y);
  if (f?.redskap) return isTool(k) && (!f.bara || f.bara.includes(k)) && (!a || isTool(a.k)) && (occ.redskap.get(key(x, y)) ?? 0) < f.rymmer;
  if (st && stationDef(st.k)?.forvar?.redskap) return isTool(k) && !a && !!stationDef(st.k)!.forvar!.bara?.includes(k) === !!stationDef(st.k)!.forvar!.bara; // ett ställ som byggs: ett redskap, som på marken
  if (redskapsruta(s, x, y, st)) return false;
  return !a || (a.k === k && !isTool(k) && a.n < rymd(s, x, y, k) - 1e-9);
}
// en snabb kontroll före roomIn: stacken a på rutan gör att inget mer av slaget k ryms där (roomIn hade sagt nej). Ett annat
// slag (utom redskap bredvid redskap i ett ställ) eller en full stack av samma slag. Bara för fart: samma svar som förut
const stangd = (s: State, a: Stack | undefined, x: number, y: number, k: string) => !!a && (a.k !== k ? !(isTool(k) && isTool(a.k)) : !isTool(k) && a.n >= rymd(s, x, y, k) - 1e-9);
// lagrets värde för slaget k (steg 16.1.175, Sorteringen i förrådet: Utlagret): prioriteten, och avståndet till byns mitt gånger
// hur ofta slaget hämtas (oftaHamtas): det som hämtas ofta vill nära mitten, det som hämtas sällan längre ut, så att platsen nära
// mitten står kvar åt det som används varje dag. Lika värde: det närmare
export const zonVarde = (s: State, z: Zone, k: string) => { const d = mittAvst(s, z); return (z.prio ?? 0) - d * LAGER.ordMitt * oftaHamtas(s, k) - d * 1e-3; };
// hur ofta slaget k hämtas. Det som används varje dag (minst en hel sak per dygn ur förrådet) får 0 till 1: 1 för det vars högar går åt
// fortast (förbrukningen delad med högens storlek). Det som används mer sällan får −1 till 0: −1 för det som aldrig hämtas. Så är maten
// och veden vardagliga också när något annat går åt ännu fortare. Förbrukningen räknas över FORRAD.forbrukDygn dygn, eller över byns
// ålder när den är yngre; en by som inte är ett dygn gammal vet inte än vad som hämtas sällan (0)
export function oftaHamtas(s: State, k: string) {
  const f = s.forbruk ?? {}, alder = (s.now - s.founded) / DAY, perDygn = (f[k] ?? 0) / Math.min(FORRAD.forbrukDygn, Math.max(1, alder));
  if (perDygn < 1) return alder < 1 ? 0 : perDygn - 1;
  let mx = 0;
  for (const q in f) mx = Math.max(mx, f[q] / rutaOf(q));
  return f[k] / rutaOf(k) / mx;
}
// byns lagerplatser som tar emot slaget k, den med högst värde först: där det läggs (zoneSpot) och där det byter plats (bytRutor).
// Familjens förrådsrum tar bara familjens saker (hemSpot)
const byLager = (s: State, k: string, minPrio = -Infinity) => zonesOf(s).filter(z => z.ag === undefined && allows(z, k)).map(z => ({ z, v: zonVarde(s, z, k) })).filter(q => q.v > minPrio).sort((a, b) => b.v - a.v).map(q => q.z);
// bästa plats i en lagerplats för ett slag: lagerplatserna i värdets ordning (zonVarde; minPrio: bara de med högre värde än så), först en stack av samma slag som inte
// är full, sedan en tom ruta. minPrio: bara lagerplatser med högre prioritet än så
function zoneSpot(s: State, k: string, minPrio = -Infinity, occ = occupancy(s), ag?: Del, n = 0) {
  // det en familj äger helt läggs helst i familjens kista (steg 16.1.174), före byns lager
  const hem = ag ? hemSpot(s, k, ag, n, occ) : undefined;
  if (hem) return hem;
  // en möbel bara för slaget (bokhyllan för blad och böcker, steg 10.6.16) går före alla lager
  // (vapenstället och rustningsstället i hirdhuset tar emot byns vapen och rustningar utan att stå i en lagerplats, steg 15.5.2)
  if (baraForvar(k)) for (const t of stationerOf(s)) {
    const z = zonesOf(s)[zoneAt(s, t.x, t.y)], hird = !z && !!stationDef(t.k)?.hird && isKlar(t);
    if ((z || hird) && forvarAt(s, t.x, t.y)?.bara?.includes(k) && (hird || allows(z!, k)) && roomIn(s, occ, t.x, t.y, k)) return { x: t.x, y: t.y };
  }
  for (const z of byLager(s, k, minPrio)) {
    let empty: { x: number; y: number } | undefined, bast = -Infinity;
    const poang = ordning(s, z, k, occ);
    for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) {
      const a = occ.get(key(x, y));
      if (a && stangd(s, a, x, y, k)) continue; // roomIn behöver inte frågas
      if (!a) { const p = poang(x, y); if (p <= bast) continue; const rum = roomIn(s, occ, x, y, k); if (rum) { empty = { x, y }; bast = p; } continue; }
      if (roomIn(s, occ, x, y, k)) return { x, y };
    }
    if (empty) return empty;
  }
  return undefined;
}
// ---------- ägarens saker hos ägaren (steg 16.1.174, Sorteringen i förrådet: Ägarens saker) ----------
// en färdig kista med ägare: dit läggs det ägaren och hens familj äger
const hemForvarRuta = (t: { k: string; ag?: number }) => t.ag !== undefined && !!stationDef(t.k)?.forvar?.privat && isKlar(t as Parameters<typeof isKlar>[0]);
// familjen som äger allt av de n med ägarna ag: en person och hens familj (isFamily). Det byn eller flera familjer äger har ingen
export function agarFamilj(s: State, ag: Del | undefined, n: number): Person[] | undefined {
  if (!ag) return undefined;
  const ids = Object.keys(ag).map(Number).filter(o => ag[o] > 1e-9);
  if (!ids.length || sumOf(ag) < n - 1e-6) return undefined;
  const f = byId(s, ids[0]);
  if (!f || !alive(f)) return undefined;
  const fam = living(s).filter(p => p === f || isFamily(f, p));
  return ids.every(o => fam.some(p => p.id === o)) ? fam : undefined;
}
// familjens kistor
export const hemForvar = (s: State, fam: Person[]) => stationerOf(s).filter(t => hemForvarRuta(t) && fam.some(p => p.id === t.ag));
// en ruta i familjens kista där n av slaget k med ägarna ag får plats, om allt ägs av en familj
function hemSpot(s: State, k: string, ag: Del, n: number, occ: Occ) {
  const fam = agarFamilj(s, ag, n);
  if (!fam) return undefined;
  for (const t of hemForvar(s, fam)) if (roomIn(s, occ, t.x, t.y, k)) return { x: t.x, y: t.y };
  // familjens förrådsrum (steg 16.3.26): först en hög av samma slag med plats, sedan en tom ruta
  for (const z of zonesOf(s)) {
    if (z.ag === undefined || !fam.some(p => p.id === z.ag) || !allows(z, k)) continue;
    let tom: { x: number; y: number } | undefined;
    for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) {
      const a = occ.get(key(x, y));
      if (a && stangd(s, a, x, y, k)) continue;
      if (!roomIn(s, occ, x, y, k)) continue;
      if (a) return { x, y };
      tom ??= { x, y };
    }
    if (tom) return tom;
  }
  return undefined;
}
// ligger det redan hemma hos familjen på rutan (x, y): i en av familjens kistor eller i familjens förrådsrum? Då bärs det inte hem igen
// (steg 16.3.552: två fulla högar i samma förrådsrum bytte annars plats med den tomma rutan om och om igen)
const arHemma = (s: State, k: string, fam: Person[], x: number, y: number) =>
  hemForvar(s, fam).some(t => t.x === x && t.y === y) || zonesOf(s).some(z => z.ag !== undefined && fam.some(p => p.id === z.ag) && x >= z.x && y >= z.y && x < z.x + z.w && y < z.y + z.h && allows(z, k));
const GRANNAR8 = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]] as const; // grannrutorna, också på snedden
// ordningen i lagret (steg 16.1.169, Sorteringen i förrådet: Ordningen): poängen för en tom ruta i lagerplatsen z åt en ny hög av
// slaget k. Lika saker står i grupper (grannrutor med samma slag och samma mapp i SAKER), och det som hämtas oftast (oftaHamtas, samma
// mått som när lagret väljs: per hög, mot alla slag) ligger närmast den ruta i lagret som är närmast byns mitt
function ordning(s: State, z: Zone, k: string, occ: ReturnType<typeof occupancy>) {
  const m = omrade(s).mitt, mapp = SAKER[k]?.mapp;
  let mx = 0, my = 0, md = Infinity;
  for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) { const d = Math.hypot(x - m.x, y - m.y); if (d < md) { md = d; mx = x; my = y; } }
  // samma ordning som när lagret väljs, men inne i ett lager jämförs slagen med varandra: det som hämtas oftare än hälften så ofta som
  // det vanligaste dras mot mitten, och resten läggs längre ut, så att platsen närmast mitten står kvar åt det som hämtas mest
  const ofta = 2 * oftaHamtas(s, k) - 1;
  let forsta = true; // slagets första hög i lagret börjar en grupp där den har plats att växa (ordRum för varje ledig grannruta)
  for (let y = z.y; y < z.y + z.h && forsta; y++) for (let x = z.x; x < z.x + z.w; x++) if (occ.get(key(x, y))?.k === k) { forsta = false; break; }
  return (x: number, y: number) => {
    const d = Math.hypot(x - mx, y - my);
    let p = -d * LAGER.ordMitt * ofta + d * 1e-6; // lika poäng: längre ut, så att platsen närmast mitten står kvar åt det som hämtas oftare
    for (const [dx, dy] of GRANNAR8) { const inne = inZone(z, x + dx, y + dy), a = inne ? occ.get(key(x + dx, y + dy)) : undefined; if (!a) { if (forsta && inne) p += LAGER.ordRum; continue; } if (a.k === k) p += LAGER.ordSlag; if (mapp && SAKER[a.k]?.mapp === mapp) p += LAGER.ordMapp; }
    return p;
  };
}
// var man lägger ner något: i en lagerplats om det finns plats, annars bredvid
// n = hur mycket som ska läggas: är lagerplatserna fulla avgör det om det får byta plats med något där (bytPlats)
export function dropSpot(s: State, k: string, vems?: Vems, n = 0, kvar = 0, nara?: { x: number; y: number }) {
  const sp = platsFor(s, k, occupancy(s), undefined, undefined, n, vems, kvar, nara);
  return { x: sp.x + 0.5, y: sp.y + 0.5 };
}
// högen a är lyft medan f frågar: rutan den låg på är tömd på den, som när den som bär frågar var den ska läggas (steg 16.3.494)
function lyft<T>(occ: Occ, a: { x: number; y: number; k: string }, f: () => T): T {
  const i = key(a.x, a.y), lag = occ.get(i), n = occ.redskap.get(i);
  // i ett ställ med flera redskap blir en plats ledig, vilket av dem som än lyfts (occ minns bara det sista på rutan)
  if (n !== undefined && n > 1 && isTool(a.k)) { occ.redskap.set(i, n - 1); try { return f(); } finally { occ.redskap.set(i, n); } }
  if (lag?.k !== a.k) return f();
  occ.delete(i); occ.redskap.delete(i);
  try { return f(); } finally { occ.set(i, lag); if (n !== undefined) occ.redskap.set(i, n); }
}
// värdet (zonVarde) som en annan lagerplats måste ha mer än för att en hög ska flyttas dit från rutan den ligger på: samma svar i
// bärlistan (barLista), när raden prövas (barProv) och när bördan läggs (flyttTill). En hög som inte ligger i en lagerplats som tar
// emot den flyttas till vilken som helst. Annars ska flytten spara minst LAGER.flyttMarg, i samma mått som zonVarde: det högen själv
// vinner, och gångtiden som sparas när en hög av ett slag som hämtas oftare, och som saknar plats här, får rutan (steg 16.1.175 och
// 16.3.673). Platsen måste alltid vara bättre för högen själv, så att den inte bärs tillbaka
interface Lagd { x: number; y: number; k: string; buren?: true }
function flyttGrans(s: State, occ: () => Occ) {
  const zs = zonesOf(s), ofta = new Map<string, number>(), saknar = new Map<string, boolean>();
  const hurOfta = (k: string) => { let v = ofta.get(k); if (v === undefined) ofta.set(k, v = oftaHamtas(s, k)); return v; };
  // högarna i byns förråd som kan vilja ha en annan ruta: i en av byns lagerplatser (z), eller i ringen runt dem. d: avståndet till mitten
  let hogar: { k: string; z?: Zone; d: number }[] | undefined;
  const samla = () => {
    const framme = besokLager.framme(s), sedda = new Map<string, { k: string; z?: Zone; d: number }>();
    for (const a of things(s)) {
      if (!isStored(s, a.x, a.y) || forvarAt(s, a.x, a.y)?.privat || framme.has(key(a.x, a.y))) continue;
      const zi = zoneAt(s, a.x, a.y), z: Zone | undefined = zs[zi], id = `${zi}|${a.k}`, d = mittAvst(s, z ?? { x: a.x, y: a.y, w: 1, h: 1 });
      if (z?.ag === undefined && d > (sedda.get(id)?.d ?? -1)) sedda.set(id, { k: a.k, z, d }); // den som ligger längst bort vinner mest
    }
    return [...sedda.values()];
  };
  // finns ingen ruta för slaget k i lagerplatsen z eller i en som är bättre för det?
  const utanPlats = (z: Zone, k: string, a: Lagd) => {
    const id = `${zs.indexOf(z)}|${k}`; let v = saknar.get(id);
    if (v === undefined) {
      const o = occ(), i = key(a.x, a.y), lag = o.get(i), n = o.redskap.get(i);
      if (a.buren) { if (!lag) o.set(i, { k: a.k, n: 1, c: 1, x: a.x, y: a.y }); if (isTool(a.k)) o.redskap.set(i, (n ?? 0) + 1); } // rutan räknas som när högen lyftes
      v = !zoneSpot(s, k, zonVarde(s, z, k) - 1e-9, o);
      if (a.buren) { if (!lag) o.delete(i); if (n === undefined) o.redskap.delete(i); else o.redskap.set(i, n); }
      saknar.set(id, v);
    }
    return v;
  };
  // gångtiden som sparas när en hög som hämtas oftare än a får rutan där a ligger, i lagerplatsen z
  const sparad = (z: Zone, a: Lagd) => {
    const dz = mittAvst(s, z), o = hurOfta(a.k); let v = 0;
    for (const h of hogar ??= samla()) {
      if (h.z === z || hurOfta(h.k) <= o || !allows(z, h.k)) continue;
      const g = (h.d - dz) * LAGER.ordMitt * hurOfta(h.k);
      if (g <= v || h.z && allows(h.z, h.k) && zonVarde(s, z, h.k) <= zonVarde(s, h.z, h.k) + LAGER.flyttMarg) continue; // den flyttas inte hit
      if (utanPlats(z, h.k, a) && lyft(occ(), a, () => roomIn(s, occ(), a.x, a.y, h.k))) v = g;
    }
    return v;
  };
  const granser = new Map<string, { har: number; grans: number; nara: boolean }>(); // en gång per lagerplats och slag
  return (a: Lagd): number => {
    const z = zs[zoneAt(s, a.x, a.y)];
    if (!z || !allows(z, a.k)) return -Infinity;
    const id = `${zs.indexOf(z)}|${a.k}`; let g = granser.get(id);
    // bara när en lagerplats är bättre men inte tydligt bättre kan den andra högens vinst avgöra (nara)
    if (!g) {
      const har = zonVarde(s, z, a.k), grans = har + LAGER.flyttMarg;
      granser.set(id, g = { har, grans, nara: z.ag === undefined && zs.some(q => { if (q.ag !== undefined || !allows(q, a.k)) return false; const v = zonVarde(s, q, a.k); return v > har && v <= grans; }) });
    }
    return g.nara ? Math.max(g.har, g.grans - sparad(z, a)) : g.grans;
  };
}
// dit högen a ska bäras, när den är lyft (steg 16.3.494): samma svar när den väljs (haulJob), när den lyfts (pickUp) och när den läggs
// (backSpot). Det en familj äger helt bärs till familjens förvaring (steg 16.1.174). Det som får ligga i sin lagerplats flyttas bara till
// en som är tydligt bättre, det som ligger bredvid eller i fel lager till en lagerplats, och det på marken dit platsFor säger, om det
// kommer tillräckligt mycket närmare lägret (LAGER.barFullt). Ingenting när den ligger bäst där den ligger
// kvar = det som ligger kvar i högen när bara en del av den lyfts: hela högen avgör om den får byta plats med något i lagret (bytPlats)
// buren: den bärs redan, och rutan den låg på är tom i occ (backSpot)
function flyttTill(s: State, a: { x: number; y: number; k: string; ag?: Del; n: number; kvar?: number; buren?: true }, occ: Occ): { x: number; y: number } | undefined {
  const { x, y, k } = a, grans = flyttGrans(s, () => occ)(a); // medan rutan är upptagen: den räknas inte som ledig för en annan hög
  const till = lyft(occ, a, () => {
    const ute = !isStored(s, x, y);
    const vill = flyttDel(s, a); // bara den del som ska flyttas lyfts (pickUp)
    if (!vill.n || vill.n < a.n && helt(vill.n) < 1) return undefined; // en del mindre än en hel sak kan ingen lyfta (ett redskaps n är dess skick)
    const hem = vill.ag && hemSpot(s, k, vill.ag, vill.n, occ);
    if (hem) return hem;
    // det som ligger bredvid lagret eller utanför får byta plats med något där (steg 16.3.642); det som redan ligger i ett lager gör det inte
    const byt = () => bytPlats(s, k, vill.n + (a.kvar ?? 0), occ);
    if (!ute) return zoneSpot(s, k, grans, occ) ?? (bredvidLagret(s, x, y) ? byt() : undefined);
    const inne = zoneSpot(s, k, -Infinity, occ) ?? byt() ?? ringSpot(s, k, occ);
    if (inne) return inne;
    const r = besideSpot(s, k, occ, a, vemsAv(vill.n, vill.ag), a);
    return (utanforByn(s, x, y) - utanforByn(s, r.x, r.y)) * clamp(grundvarde(k) / LAGER.barVarde, LAGER.barVardeMin, LAGER.barVardeMax) > LAGER.barFullt ? r : undefined;
  });
  return till && (till.x !== x || till.y !== y) ? till : undefined;
}
// ligger (x, y) på marken i ringen runt en lagerplats, och inte i en kista eller på en möbel som förvarar?
const bredvidLagret = (s: State, x: number, y: number) => zoneAt(s, x, y) < 0 && isStored(s, x, y) && !forvarAt(s, x, y);
// dit den som bär går när arbetet är klart (steg.ts, steg 12.1.49). Det som burits (bara) ska dit flyttTill säger, som när flytten
// valdes: finns ingen sådan plats längre läggs det tillbaka där det låg, om rutan tar emot det (annars dit det får ligga, steg
// 12.1.214). Den som bara bär ett redskap (det låg på marken) bär det till förrådet
export function backSpot(s: State, t: Task) {
  const till = besokLager.till[t.act]?.(s, t);
  if (till) return till;
  let k = homeKind(t);
  if (!isCarrying(t)) { const g = t.ting?.map(id => tingOf(s).find(q => q.id === id)).find(q => !!q); if (g) k = g.k; }
  const x = Math.floor(t.tx), y = Math.floor(t.ty), flytt = t.act === 'bara', z = flytt && isStored(s, x, y) ? zonesOf(s)[zoneAt(s, x, y)] : undefined;
  // tillbaka på sin ruta bara när rutan fortfarande tar emot saken: maten som räddas från vattnet bärs till en säker ruta (steg 12.1.214)
  const ag = t.ag?.[k], n = isCarrying(t) ? t.items?.[k] ?? 0 : 1; // det en familj äger helt bärs hem till familjens kista (steg 16.1.174). Ett redskap är en sak: med noll läggs det tillbaka och lyfts igen, om och om igen
  if (ag && isCarrying(t)) { const hem = hemSpot(s, k, ag, n, occupancy(s)); if (hem) return { x: hem.x + 0.5, y: hem.y + 0.5 }; }
  const kvar = t.kvarDar?.[k] ?? 0;
  if (flytt) { const sp = flyttTill(s, { x, y, k, ag, n, kvar, buren: true }, occupancy(s)); if (sp) return { x: sp.x + 0.5, y: sp.y + 0.5 }; }
  if (z && allows(z, k) && roomIn(s, occupancy(s), x, y, k)) return { x: x + 0.5, y: y + 0.5 };
  const bar = living(s).find(q => q.task === t), p = ag || flytt ? undefined : bar; // det ingen står som ägare till delas mellan byn och den som skaffat det (storeLoad)
  return dropSpot(s, k, p ? vemsTur(s, p) : vemsAv(n, ag), n, kvar, bar ? { x: Math.floor(bar.x), y: Math.floor(bar.y) } : { x, y });
}
// bär p något hem när arbetet är klart: bördan, eller redskapet som den som bär in saker tog upp (steg 12.1.49), och det som
// följde med i bördan (kälken, plogen) ställs tillbaka (steg 13.7.2). Det handlingen behåller (behaller i ACTS) bärs inte hem (steg 16.3.137)
export const barHem = (t: Task) => { const b = ACTS[t.act].behaller; return b !== 'borda' && (isCarrying(t) || !!t.ting?.length && b !== 'ting'); };
// en ruta i ringen runt lagerplatserna där slaget k får plats (inte bredvid förrådshuset: där står väggarna)
function ringSpot(s: State, k: string, occ: Occ) {
  const zs = zonesOf(s).filter(z => !fastZon(z)), base = zs.filter(z => allows(z, k));
  for (const z of base.length ? base : zs) for (const r of ringTiles(s, z, 1, LAGER.bredvid, (x, y) => !stangd(s, occ.get(key(x, y)), x, y, k))) {
    if (zoneAt(s, r.x, r.y) >= 0) continue;
    if (roomIn(s, occ, r.x, r.y, k)) return r;
  }
  return undefined;
}
// Det som är över förrådets tak (villHaIn i forradsmal.ts) läggs inte i ringen runt lagret, som räknas till förrådet, utan
// längre ut, där det inte räknas (steg 15.1.45)
// setAmount sätter förrådet: det som läggs då ligger alltid där det räknas (satter)
let satter = false;
// ... och det en väckt by minns att den hade i förrådet (minnetsForrad i vackt.ts, steg 16.3.482), och det som flyttas inom förrådet (urForradet, steg 16.3.480)
export function iForradet(f: () => void) { const f0 = satter; satter = true; try { f(); } finally { satter = f0; } }
// lyft: högen som bärs (flyttTill): rutan den låg på är inte upptagen av den
function besideSpot(s: State, k: string, occ: Occ, lyft?: { x: number; y: number; k: string }, vems = BYNS, nara?: { x: number; y: number }) {
  const r = !satter && !villHaIn(s, k, vems) ? undefined : ringSpot(s, k, occ);
  if (r) return r;
  const zs = zonesOf(s).filter(z => !fastZon(z)), base = zs.filter(z => allows(z, k));
  // nödlösning när också ringen är full: längre ut, på en ruta där inget annat ligger (aldrig ovanpå en annan sak) och
  // ingen stubbe eller eld står (där lägger roomIn inget, och då hamnade det ovanpå något annat i lagret)
  const upptagen = new Set<number>();
  for (const a of things(s)) if (!(lyft && a.x === lyft.x && a.y === lyft.y && a.k === lyft.k) && !(a.k === k && !isTool(k) && a.n < rymd(s, a.x, a.y, k) - 1e-9)) upptagen.add(key(a.x, a.y));
  const z0 = (base.length ? base : zs)[0] ?? { ...omrade(s).mitt, w: 1, h: 1 }; // utan en vanlig lagerplats läggs det runt byns mitt tills byn gjort en ny (forstaLager)
  for (const r of ringTiles(s, z0, LAGER.bredvid + 1, Math.max(W, H), (x, y) => inMap(x, y) && !upptagen.has(key(x, y)))) if (zoneAt(s, r.x, r.y) < 0 && !occ.eld.has(key(r.x, r.y)) && !stubbeOn(s, r.x, r.y) && garAttNa(s, r.x, r.y) && !(s.flodHot && isFood(k) && flodHotad(s, key(r.x, r.y)))) return r; // inte dit vattnet stiger (steg 3.8.7)
  return naraPlats(s, k, occ, nara ?? z0); // hela kartan är full
}
// när hela kartan är full läggs saken på marken närmast den som bär den (fran), eller närmast lagret när ingen bär den. Bara utanför förrådet
// får den ligga på samma ruta som något annat (Lagerplatserna): där tar marken emot den som vanligt (rymsPa), utom på en full hög av samma slag
function naraPlats(s: State, k: string, occ: Occ, fran: { x: number; y: number }) {
  const fulla = new Set<number>();
  for (const a of stacksOf(s)) if (a.k === k && a.n >= rymd(s, a.x, a.y, k) - 1e-9) fulla.add(key(a.x, a.y));
  for (const r of ringTiles(s, { x: fran.x, y: fran.y, w: 1, h: 1 }, 0, Math.max(W, H), (x, y) => inMap(x, y) && !fulla.has(key(x, y)))) if (!isStored(s, r.x, r.y) && roomIn(s, occ, r.x, r.y, k)) return r;
  return { x: fran.x, y: fran.y };
}
// var p hämtar slaget k: den närmaste stacken där p får ta en hel sak, efter samma regel som tagandet (kan, räknad med stackarna
// inom räckhåll från stacken, som när hen står där). Står hen redan vid en sådan stack tar hen därifrån. Utan p eller kan, eller
// när ingen stack duger: den första stacken av slaget i lagret
export const fetchSpot = (s: State, k: string, p?: { x: number; y: number }, kan?: () => number) => {
  if (p && kan && !isTool(k)) {
    if (iRackhall(p.x, p.y, kan) >= 1) return { x: p.x, y: p.y };
    const d = narmasteMed(s, p, [k], undefined, (x, y) => iRackhall(x, y, kan) >= 1);
    if (d) return d;
  }
  if (isTool(k)) placeTools(s);
  const all = things(s).filter(q => garAttNa(s, q.x, q.y)); // bara det som går att nå
  const a = all.find(q => q.k === k && zoneAt(s, q.x, q.y) >= 0) ?? all.find(q => q.k === k && isStored(s, q.x, q.y));
  return a ? { x: a.x + 0.5, y: a.y + 0.5 } : dropSpot(s, k);
};
// stackarna av ett slag i förrådet, sämst skick först
function stored(s: State, k: string) {
  const ut: Stack[] = [];
  const g = nara ? undefined : lagerRutor(s);
  for (const a of stackarAv(s, k)) if (g ? lagradI(s, g, a.x, a.y) && na(s, a) : nas(s, a)) ut.push(a); // inom räckhåll också det som ligger utanför lagret (vid arbetet)
  return ut.sort((a, b) => condOf(a) - condOf(b));
}
// alla stackar av slaget k i förrådet, också under vatten: de som går att nå först (det som byter ägare där det ligger)
const narForst = (s: State, k: string) => { const l = avenUnderVattnet(() => stored(s, k)); return [...l.filter(a => na(s, a)), ...l.filter(a => !na(s, a))]; };
// ---------- räckhållet (steg 11.1.74, Hämtningen i designdokumentet) ----------
// Inget svävar: den som tar något ur förrådet tar det ur en stack hen står vid. Under iRackhall är förrådet bara stackarna inom
// LAGER.rackvidd rutor från platsen: det som räknas, tas och byter ägare där. Den som hämtar material går därför till stacken
// ok: stacken går att nå därifrån (rövaren når inget bakom en stängd dörr, steg 16.3.377)
let nara: { x: number; y: number; ok?: (a: { x: number; y: number }) => boolean; slag?: Set<string>; v?: number; st?: Stack[]; aven?: boolean; lage?: string; lageAv?: { v: number; st: Stack[]; karta: Uint8Array } } | undefined;
export function iRackhall<T>(x: number, y: number, f: () => T, ok?: (a: { x: number; y: number }) => boolean): T { const f0 = nara; nara = { x, y, ok }; try { return f(); } finally { nara = f0; } }
// kan det finnas något av slaget k (steg 12.1.184)? false bara när ingen stack av slaget ligger där frågan gäller: i räckhåll
// slagen i stackarna inom räckhåll, annars i alla stackar. Redskapen räknas på tingen och ger alltid true. Det någon bär räknas
// inte här (iBordan). Ett snabbt sätt att hoppa över slag som ger 0 i summorna över mat och ved
export function slagFinns(s: State, k: string) {
  if (isTool(k)) return true;
  if (!nara) return narSumma(s).finns.has(k);
  const st = stacksOf(s);
  if (!nara.slag || nara.v !== lagerV || nara.st !== st || nara.aven !== aven) {
    const m = new Set<string>();
    for (const a of st) if (nas(s, a)) { m.add(a.k); if (a.dold) m.add(DOLD_I[a.k]); }
    nara.slag = m; nara.v = lagerV; nara.st = st; nara.aven = aven;
  }
  return nara.slag.has(k);
}
// de av slagen som finns (slagFinns), i listans ordning: räknat en gång per ändring av förrådet för varje lista (steg 16.3.652)
export function slagSomFinns(s: State, slag: readonly string[]): readonly string[] {
  if (nara) return slag.filter(k => slagFinns(s, k));
  const c = narSumma(s), m = c.finnsI ??= new Map(); let l = m.get(slag);
  if (!l) m.set(slag, l = slag.filter(k => slagFinns(s, k)));
  return l;
}
// det som väljs och planeras (valet av arbete, vad som ska hämtas och var) ser hela förrådet, också mitt i ett arbete
// (vid: platsen för arbetet, där det som burits dit i flera vändor ligger utanför lagret: det räknas med, hamtning.ts)
let vidPlats: { x: number; y: number } | undefined;
// i räckhåll är en annan fråga: den skiljs ut av vilka stackar som ligger där (fraga.ts), så att alla som inte når någon stack delar svar. Vid ett arbete, med
// det under vattnet och när räckhållet har en egen regel (ok) sparas inget
LAGET.push(s => vidPlats || aven || nara?.ok ? undefined : nara ? iRackhallNu(s, nara) : '');
function iRackhallNu(s: State, r: NonNullable<typeof nara>) {
  const st = stacksOf(s), v = narKarta(s); if (r.lage !== undefined && r.lageAv!.v === lagerV && r.lageAv!.st === st && r.lageAv!.karta === v) return r.lage;
  let n = '@'; for (let i = 0; i < st.length; i++) { const a = st[i]!; if (iRackvidd(r, a) && v[key(Math.floor(a.x), Math.floor(a.y))]! > 0) n += `${i},`; }
  r.lageAv = { v: lagerV, st, karta: v };
  return r.lage = n;
}
export function iHelaForradet<T>(f: () => T, vid?: { x: number; y: number }): T { const f0 = nara, v0 = vidPlats; nara = undefined; vidPlats = vid; try { return f(); } finally { nara = f0; vidPlats = v0; } }
const vidArbetetStackar = (s: State, k: string) => { const g = lagerRutor(s); return stackarAv(s, k).filter(a => !lagradI(s, g, a.x, a.y) && iRackvidd(vidPlats!, a) && na(s, a)); };
const vidArbetet = (s: State, k: string) => { let n = 0; for (const a of vidArbetetStackar(s, k)) n += a.n; return n; };
// ägarnas delar i lagret (ag) och vid arbetet
function vidArbetetsAgare(s: State, k: string, ag: Del | undefined) {
  let d: Del | undefined;
  for (const a of vidArbetetStackar(s, k)) if (a.ag) addDel(d ??= { ...ag }, a.ag);
  return d ?? ag;
}
const nas = (s: State, a: Stack) => (!nara || iRackvidd(nara, a) && (!nara.ok || nara.ok(a))) && na(s, a);
// den som äter ur händerna (atAvBordan i behov.ts, steg 16.3.593): ingen stack är inom räckhåll, och av det påbörjade (s.delar) bara ens eget
let handen = false;
export function urHanderna<T>(p: Person, f: () => T): T { const h0 = handen; handen = true; try { return iRackhall(p.x, p.y, f, () => false); } finally { handen = h0; } }
export const iRackvidd = (p: { x: number; y: number }, a: { x: number; y: number }) => Math.hypot(a.x + 0.5 - p.x, a.y + 0.5 - p.y) <= LAGER.rackvidd;
// det blöta av det amountOf räknar av slaget k där frågan ställs: inom räckhåll stackarna där, annars de i förrådet (och vid
// arbetet). Bara veden har blöta högar (blotved.ts, torrVed)
export function blotaHogar(s: State, k: string): Stack[] {
  const g = nara ? undefined : lagerRutor(s), ut: Stack[] = [];
  for (const a of stackarAv(s, k)) if (a.blot && (g ? (lagradI(s, g, a.x, a.y) || !!vidPlats && iRackvidd(vidPlats, a)) && na(s, a) : nas(s, a))) ut.push(a);
  return ut;
}
export const blotAv = (s: State, k: string) => blotaHogar(s, k).reduce((n, a) => n + a.n, 0);
// den närmaste stacken i förrådet utom räckhåll från p med något av slagen (det gömda i sin värdstack)
// (med ägaren fran: bara stackar där fran äger något, som kyrkans mat till högtiden; byn äger det ingen annan äger, arAgd)
// ok: stacken duger (t.ex. att p får ta något där, steg 11.1.77); frågas bara om den som är närmast hittills
// fran = den som äger det, för alla slag eller per slag (vid högtiden kyrkans mat och den egna till offret)
export function narmasteMed(s: State, p: { x: number; y: number }, slag: string[], fran?: number | Record<string, number>, ok?: (x: number, y: number) => boolean) { return iHelaForradet(() => narmaste(s, p, slag, fran, ok)); }
function narmaste(s: State, p: { x: number; y: number }, slag: string[], franAlla?: number | Record<string, number>, ok?: (x: number, y: number) => boolean) {
  let bast: { x: number; y: number } | undefined, bd = Infinity;
  for (const k of slag) {
    const h = SAKER[k]?.i, fran = typeof franAlla === 'object' ? franAlla[k] : franAlla;
    for (const a of stored(s, h ?? k)) {
      if ((h ? a.dold ?? 0 : a.n) <= 1e-9 || iRackvidd(p, a) || fran !== undefined && !(arAgd(a, fran) > 1e-9)) continue;
      const d = Math.hypot(a.x + 0.5 - p.x, a.y + 0.5 - p.y);
      if (d < bd && (!ok || ok(a.x + 0.5, a.y + 0.5))) { bd = d; bast = { x: a.x + 0.5, y: a.y + 0.5 }; }
    }
  }
  return bast;
}
// det p bär till sitt arbete när hen hämtat det (task.items med ägarna i task.ag, task.hamtad): arbetet tar det först
export const iBordan = (p: Person | undefined, k: string) => p?.task?.hamtad ? p.task.items?.[k] ?? 0 : 0;
export const bordanAv = (p: Person | undefined, id: number, k: string) => p?.task?.hamtad ? p.task.ag?.[k]?.[id] ?? 0 : 0; // det av det som är ägarens id
export const urBordan = (s: State, p: Person | undefined, k: string, n: number, common = false, ut?: Uttag) => iBordan(p, k) > 1e-9 ? takeOwn(s, k, n, p, common, undefined, true, ut).ag : {};

// ---------- lägga i och ta ur ----------
// lägg n av ett slag med skicket c i förrådet: på rutan at om det går, annars på bästa lediga plats. ag = vems det är
// (resten är byns). Får det inte plats läggs det på den minsta stacken av samma slag, och lagret växer nästa timme
// kvar = det som ligger kvar i högen den som bär tog av (flyttTill)
function place(s: State, k: string, n: number, c: number, ag?: Del, at?: { x: number; y: number }, kvar = 0, nara = at) { // nara: där den som bär saken står (naraPlats)
  if (n <= 1e-12) return;
  const host = SAKER[k]?.i, h = hela(s, k, n, host ? undefined : arvKrok.delare(s)(k, ag)); // bara hela saker (steg 2.10.7)
  n = h.n; ag = h.ag;
  if (n <= 0) return;
  if (host) { hide(s, host, n, at, nara); return; }
  const st = stacksOf(s); let tot = n; // ag = ägarnas hela delar av det som är kvar (tot); varje plats får sin del (delAv)
  let sist = nara; // platsen den lades på sist, för det som inte ryms någonstans
  // det som ligger byggs en gång; en ny stack hamnar alltid på en tom ruta i förrådet och läggs till efter push
  const occ = occupancy(s);
  for (let g = 0; n > 1e-9 && g < 60; g++) {
    const sp = platsFor(s, k, occ, at, ag, n, undefined, kvar, nara);
    at = undefined; sist = sp;
    if ('byt' in sp) laggIntill(s, sp.x, sp.y, occ); // det som låg där läggs på marken intill (steg 16.3.642)
    // utanför förrådet (när det är fullt) räknas inte rutan i occ: det som redan ligger där av samma slag fylls på, så att
    // det inte blir en ny stack på samma ruta varje gång
    let a = occ.get(key(sp.x, sp.y));
    if (!a && !isStored(s, sp.x, sp.y)) { a = st.find(q => q.x === sp.x && q.y === sp.y && q.k === k); if (a) occ.set(key(sp.x, sp.y), a); }
    const max = helt(rymd(s, sp.x, sp.y, k));
    // i ett redskapsställ ligger varje redskap för sig, bredvid de andra (roomIn räknar platserna); annars fylls bara en
    // riktig stack av samma slag på, aldrig ett redskap som ligger där (asStack) eller ett annat slag
    const stall = !!forvarAt(s, sp.x, sp.y)?.redskap && isTool(k), eget = a && a.k === k && a.id === undefined && !stall ? a : undefined;
    const v = !a ? Math.min(n, max) : !roomIn(s, occ, sp.x, sp.y, k) ? 0 : eget ? Math.max(0, Math.min(n, max - eget.n)) : Math.min(n, max);
    if (!v) break;
    const del = delAv(ag, v, tot); ag = minus(ag, del); tot -= v;
    if (!eget) {
      const ny: Stack = { k, n: 0, c, x: sp.x, y: sp.y }, i = key(sp.x, sp.y);
      st.push(ny); occ.set(i, ny); if (stall) occ.redskap.set(i, (occ.redskap.get(i) ?? 0) + v);
      addToStack(s, ny, v, c, del);
    } else addToStack(s, eget, v, c, del);
    n -= v;
  }
  changed(s); // förrådets minne får veta om de nya högarna innan det frågas (steg 12.1.202)
  if (n > 1e-9) { // ingen plats alls
    const a = stored(s, k).sort((a, b) => a.n - b.n)[0];
    if (a) addToStack(s, a, n, c, ag);
    else { const z = sist ?? zonesOf(s)[0] ?? omrade(s).mitt, ny: Stack = { k, n: 0, c, x: z.x, y: z.y }; st.push(ny); addToStack(s, ny, n, c, ag); }
  }
  changed(s);
}
// ägarnas hela delar av v av tot (ag är hela och summan högst tot): i förhållande till delarna, och byns del räknas med
function delAv(ag: Del | undefined, v: number, tot: number): Del | undefined {
  if (!ag) return undefined;
  if (v >= tot) return ag;
  const ks = Object.keys(ag), m = heltFordelat([tot - sumOf(ag), ...ks.map(o => ag[+o])], v), d: Del = {};
  ks.forEach((o, i) => { if (m[i + 1] > 0) d[+o] = m[i + 1]; });
  return Object.keys(d).length ? d : undefined;
}
const minus = (ag: Del | undefined, d: Del | undefined) => { if (!ag) return ag; const ut: Del = { ...ag }; for (const o in d) { ut[+o] -= d[+o]; if (!(ut[+o] > 0)) delete ut[+o]; } return Object.keys(ut).length ? ut : undefined; };
// lägg v med skicket c på stacken a (skicket blir ett viktat snitt). ag = vems det är, f gånger så mycket av varje del
// blöt ved som läggs på en hög gör högen blöt (steg 7.3.4 och 12.1.55): satt medan en börda med blöt ved läggs ner
let laggsBlot = false;
// uttaget svarar hur mycket av veden som var blöt (steg 12.1.241): den som tar ger ett Uttag, och takeOwn lägger till den blöta
// veden den tog ur stackarna (och ur det någon bär, efter hur blött det är) där (takeFuel i eld.ts, hamtat i hamtning.ts)
export interface Uttag { blot: number; hela?: boolean; torr?: boolean; exakt?: boolean } // exakt: bara slaget självt, inte det som kan användas i stället (Hamtas.exakt); hela: det som tas bärs bort i hela saker (hämtningen), så ägarnas påbörjade delar ligger kvar; torr: bara ur de torra högarna (det som ska vara torrt, Hamtas.torr i hamtning.ts)
// bördan t fick g ved till, varav b blöt: så stor del av veden hen bär som är blöt
export function vedIBordan(t: Task, had: number, g: number, b: number) { if (g > 0) t.blotVed = Math.min(1, ((t.blotVed ?? 0) * had + b) / (had + g)); }
// högen som flyttas (ingetIElden, steg 12.1.208): en ny hög får dess väta och torkning
let flyttas: Stack | undefined;
function addToStack(s: State, a: Stack, v: number, c: number, ag?: Del, f = 1) {
  if (flyttas && a.n <= 1e-12 && v > 0 && !flyttas.blot) { if (flyttas.vat !== undefined) a.vat = flyttas.vat; if (flyttas.tork !== undefined) a.tork = flyttas.tork; }
  if (laggsBlot && a.k === 'ved' && v > 0) { a.blot = 1; a.tork = flyttas && a.n <= 1e-12 ? flyttas.tork : undefined; a.vat = undefined; }
  a.c = (a.c * a.n + c * v) / (a.n + v); a.n += v;
  if (ag) { a.ag = addDel(a.ag ?? {}, ag, f); cleanDel(s, a); }
}
// det gömda slaget läggs i en stack av värdslaget (i förrådet, eller på rutan at om den ligger utanför)
function hide(s: State, host: string, n: number, at?: { x: number; y: number }, nara = at) {
  const st = stacksOf(s), ute = at && !isStored(s, at.x, at.y);
  let a = ute ? st.find(q => q.k === host && q.x === at!.x && q.y === at!.y) : stored(s, host).sort((a, b) => b.n - a.n)[0];
  if (!a) { const sp = ute ? at! : dropSpot(s, host, undefined, 0, 0, nara); a = { k: host, n: 0, c: 1, x: Math.floor(sp.x), y: Math.floor(sp.y) }; st.push(a); }
  a.dold = (a.dold ?? 0) + n;
  changed(s);
}
// ta n av slaget k ur förrådet. Vems delar som tas först säger egendom.ts (takeOrder); inom en ägares del tas det
// sämsta skicket först. Ger vems det var, hur mycket som togs och skicket på det
// I hela saker (steg 2.10.7): ägarens påbörjade först, sedan hela saker, och det som blir över av den sista blir påbörjat
// hos ägaren. Skicket är de hela sakernas
// vakten för det som svävar (steg 11.1.74): testerna lyssnar på varje uttag ur en stack, med den som tar och stackens ruta
let uttagLyss: ((s: State, p: Person | undefined, k: string, n: number, x: number, y: number) => void) | undefined;
export const lyssnaPaUttag = (f: typeof uttagLyss) => { uttagLyss = f; };
// vakten i npm test och scenarierna (steg 11.1.77): lyss hör uttagen medan spelet räknar ett slag (i > 0, step i steg.ts)
// stacken på rutan x,y ligger utom räckhåll för p (en liten marginal för avrundningen)
export const svavar = (p: { x: number; y: number }, x: number, y: number) => Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y) > LAGER.rackvidd + 0.01;
export const uttagVakt: { lyss?: typeof uttagLyss; i: number } = { i: 0 };
function takeOwn(s: State, k: string, n: number, p?: Person, common = false, fran?: number, baraBordan = false, ut?: Uttag, poang?: (a: Stack) => number) {
  const ag: Del = {};
  let got = 0, cw = 0, tagna = 0, urB = 0;
  if (n > 1e-12) {
    // det hen hämtat och bär till arbetet först, som en stack i händerna (steg 11.1.74), sedan stacken närmast den som tar,
    // veden den torraste först
    const tk = p?.task, dold = !!SAKER[k]?.i, bs: Stack | undefined = !dold && tk?.hamtad && (tk.items?.[k] ?? 0) > 1e-9 ? { k, n: tk.items![k], ag: { ...tk.ag?.[k] }, x: Math.floor(p!.x), y: Math.floor(p!.y), c: tk.cond?.[k] ?? 1 } : undefined;
    if (bs) delete bs.ag![BYN];
    const nar = (a: Stack) => p ? Math.hypot(a.x + 0.5 - p.x, a.y + 0.5 - p.y) : 0;
    const lager = baraBordan ? [] : dold ? stored(s, SAKER[k]!.i!).filter(a => a.dold).sort((a, b) => b.dold! - a.dold! || nar(a) - nar(b)) : k === 'ved' ? [...stored(s, k)].sort((a, b) => (a.blot ?? 0) - (b.blot ?? 0) || nar(a) - nar(b)) : poang ? stored(s, k).map(a => ({ a, v: poang(a) })).sort((a, b) => b.v - a.v).map(x => x.a) : p ? stored(s, k).sort((a, b) => nar(a) - nar(b)) : stored(s, k);
    const list = bs ? [bs, ...lager.filter(a => !(ut?.torr && a.blot))] : lager.filter(a => !(ut?.torr && a.blot)), shares: Del = { [BYN]: 0 };
    if (dold) for (const a of list) shares[BYN] += a.dold!; // det gömda är byns
    else for (const a of list) { shares[BYN] += a.n - sumOf(a.ag); addDel(shares, a.ag); }
    // det påbörjade som används: ur händerna bara ens eget och deras som har något i bördan, så att resten av en bruten sak aldrig ger dem mer än en hel
    const iLasten = new Set(handen && bs ? Object.keys(shares).map(Number).filter(o => shares[o] > 1e-9) : []);
    const brutet = (o: number) => !ut?.hela && (!handen || o === p?.id || iLasten.has(o));
    for (const o in s.delar ?? {}) if (brutet(+o)) { const v = pabörjat(s, +o, k); if (v > 0 && (+o === BYN || !dold)) shares[+o] = (shares[+o] ?? 0) + v; }
    for (const [o, want] of takeOrder(s, p, shares, n, common, fran)) {
      const b = pabörjat(s, o, k), u = brutet(o) ? Math.min(want, b) : 0, r = want - u;
      let w = r > HEL ? Math.ceil(r - HEL) : 0, tog = 0;
      for (const a of list) {
        if (w <= 0) break;
        const has = dold ? a.dold! : o === BYN ? a.n - sumOf(a.ag) : a.ag?.[o] ?? 0, v = Math.min(w, has);
        if (v <= 0) continue;
        if (dold) a.dold! -= v; else { a.n -= v; if (o !== BYN) { a.ag![o] -= v; if (a !== bs) cleanDel(s, a); } }
        if (k === 'ved' && ut) ut.blot += a === bs ? v * (tk?.blotVed ?? 0) : a.blot ? v : 0; // hur mycket av veden som var blöt
        if (a === bs) urB += v;
        else {
          uttagLyss?.(s, p, k, v, a.x, a.y); // vakten för det som svävar (steg 11.1.74), bara i testerna
          if (uttagVakt.i) uttagVakt.lyss?.(s, p, k, v, a.x, a.y);
        }
        w -= v; tog += v; cw += v * a.c;
      }
      tagna += tog;
      const fick = u + Math.min(tog, r);
      setPabörjat(s, o, k, b - u + Math.max(0, tog - r));
      got += fick; if (fick > 0) ag[o] = (ag[o] ?? 0) + fick;
    }
    if (bs) { // det som är kvar i händerna
      const it = tk!.items!;
      if (bs.n <= 1e-9) { delete it[k]; if (tk!.ag) delete tk!.ag[k]; } else { it[k] = bs.n; for (const o in bs.ag) if (bs.ag[o] <= 1e-9) delete bs.ag[o]; const r = bs.n - sumOf(bs.ag); if (r > 1e-9) bs.ag![BYN] = r; (tk!.ag ??= {})[k] = bs.ag!; } // byns del står med, så att den förblir byns
      if (!Object.keys(it).length) { tk!.items = undefined; tk!.ag = undefined; tk!.cond = undefined; }
    }
    // togs allt ur händerna eller ur det påbörjade har ingen stack ändrats, och svaren som sparas med stackarnas nummer gäller än (steg 16.3.674)
    if (!baraBordan) { if (tagna > urB) tidy(s); else fragaAndrad(s); }
    if (tk) actForbrukat(s, tk.act, k, got - urB); // vad arbetet tar, för stationens hyllor (steg 16.1.171)
    forbrukat(s, k, got - urB); // materialens förbrukning (forradsmal.ts, steg 6.2.14); det i händerna räknades när det hämtades
  }
  return { ag, n: got, c: tagna > 0 && !SAKER[k]?.i ? cw / tagna : 1 };
}
// ta n ur förrådet utan att någon tar det (sorteras bort, prov): i hela saker (forlorat), lika mycket ur varje stack och av
// allas delar
function takeProp(s: State, k: string, n: number) {
  const w = forlorat(s, k, n);
  if (w > 0) taBort(s, k, w);
}
// v hela av slaget k försvinner ur förrådet: ur varje stack i förhållande till hur stor den är (det gömda ur värdstackarna)
function taBort(s: State, k: string, v: number) {
  const host = SAKER[k]?.i, list = host ? stored(s, host).filter(a => a.dold) : stored(s, k);
  const m = heltFordelat(list.map(a => host ? a.dold! : a.n), v);
  list.forEach((a, i) => { if (m[i] > 0) { if (host) a.dold! -= m[i]; else minska(s, a, m[i]); } });
  tidy(s);
}
// det som kommer till utan att någon skaffat det (n > 0) är byns; n < 0 tar bort ur förrådet, allas delar lika mycket
export function addTo(s: State, k: string, n: number) { if (n > 0) place(s, k, n, 1); else if (n < 0) takeProp(s, k, -n); }
// lägg n av slaget k i förrådet; ag = vems det är (jämkat till n), resten är byns
export function put(s: State, k: string, n: number, ag?: Del, c = 1) { place(s, k, n, c, ag && shareOf(ag, n)); }
// samma sak på rutan at, om den hör till förrådet och har plats, annars där det får plats (minnesbildens högar, steg 16.3.482)
export function laggPa(s: State, k: string, n: number, c: number, at: { x: number; y: number }, ag?: Del) { place(s, k, n, c, ag && shareOf(ag, n), at); }
// p skaffade n av slaget k och lade det rakt i förrådet: det är hens eller den hens hen arbetar åt (egendom.ts, tjanst.ts), utom det hen ger byn (delning.ts)
// I hela saker (steg 2.10.7): arbetet räknas hos p tills det blivit en hel sak (arbete)
// n hela saker av slaget k läggs i förrådet, ägda av personen agare (eller byns), till exempel bytet från en resa (steg 11.5.9)
// ett redskap eller plagg är ett ting och ingen hög i förrådet (amountOf räknar tingen): det blir n hela ting, byns eller ägarens
export function laggIn(s: State, k: string, n: number, agare?: number) {
  n = Math.floor(n + 1e-9); if (n <= 0) return;
  if (isTool(k)) { for (let i = 0; i < n; i++) newTing(s, k, 1, agare ?? BYN); return; }
  place(s, k, n, 1, agare === undefined ? undefined : { [agare]: n });
}
export function gain(s: State, p: Person, k: string, n: number) { const w = n > 0 ? arbete(p, k, n) : 0; if (w > 0) place(s, k, w, 1, shareOf(undefined, w, agareFor(p), s, k)); }
// p tar n av slaget k ur förrådet; common = till byns eld eller hus, fran = av den personens först (stöld). Ger vems det var
export function use(s: State, p: Person | undefined, k: string, n: number, common = false, fran?: number, ut?: Uttag) { return takeOwn(s, k, n, p, common, fran, false, ut).ag; }
// det av slaget k som ligger i högar på marken utanför lagret (amountOf räknar lagret), utom under vattnet
export const paMarken = (s: State, k: string) => (s.stackar ?? []).reduce((n, a) => a.k === k && !isStored(s, a.x, a.y) && na(s, a) ? n + a.n : n, 0);
// för nya byar och tester: förrådet av slaget k blir n, och det som läggs till är byns och ligger där det räknas, också över taket (steg 15.1.45)
// (i hela saker, steg 2.10.7). Allt räknas, också det som ligger under vatten
export function setAmount(s: State, k: string, n: number) { avenUnderVattnet(() => sattMangd(s, k, n)); }
function sattMangd(s: State, k: string, n: number) {
  s.arbBehov = undefined; // byns behov för arbetsordningen räknas om vid nästa val (val.ts, steg 6.1.12)
  if (isTool(k)) { setTools(s, k, n); return; }
  const d = Math.round(n) - amountOf(s, k);
  if (d > 0) { satter = true; try { place(s, k, d, 1); } finally { satter = false; } } else if (d < 0) taBort(s, k, -d);
}
// redskapen: nya är byns och hela; det som tas bort tas först av det som ligger i förrådet, sämsta skicket först
function setTools(s: State, k: string, n: number) {
  let d = n - amountOf(s, k);
  while (d > 1e-6) { const c = Math.min(1, d); newTing(s, k, c, BYN); d -= c; }
  const ts = tingOf(s).filter(t => t.k === k).sort((a, b) => (a.hos === undefined ? 0 : 1) - (b.hos === undefined ? 0 : 1) || a.c - b.c);
  for (const t of ts) {
    if (d >= -1e-6) break;
    const v = Math.min(t.c, -d); t.c -= v; d += v;
  }
  s.ting = tingOf(s).filter(t => t.c > 1e-6);
}
export function setStock(s: State, m: Record<string, number>) { for (const k in m) setAmount(s, k, m[k]); }
// p tar n mat ur förrådet: sitt eget och byns, eller (fran, stöld) den ägarens. Ger hur mycket som åts, skicket och hur
// mycket av varje slag (näringen, naring.ts)
// Maten väljs med en poäng per stack (steg 15.1.207, Förvaring och färskhet): hur mycket den mättar efter skicket (samma kurva
// som eat, ATA.halvSkick), gånger det den ger av det p saknar (bristen, steg 2.6.2), gånger hur fort den ruttnar vägt efter
// hungern: den hungrige tar det som ruttnar först, så att inget slängs, och den som nyss blivit hungrig det färskaste. Hur fort
// räknas mot de andra stackarna i förrådet (v548c), så att det som ruttnar först väger lika mycket i kylan som i värmen. Mat som
// kan ge magsjuka (under ATA.skamd) drar ner poängen med MATVAL.sjukVikt gånger hur mätt hen är, och avståndet till stacken
// en liten del. Skicket för ett slag är snittet av stackarna i förrådet. Mat som blir mer när den förädlas (ett djur med en rad i
// DJUR, redskap.ts) drar av värdet av det förädlingen ger utöver maten när byn kan göra det (bitarPerPortion gånger grundvärdet,
// mätt i samlandets portioner som valet av matarbete, steg 16.3.59): den hungrige äter annan mat före ett oslaktat djur
export const MATVAL = balans('matval', {
  forst: 2, // hur mycket det som ruttnar först väger: poängen gånger e^(forst × (2h − 1) × u), h = hungern 0–1, och u = timmarna
  // den stack i förrådet som ruttnar först håller delat med timmarna den här stacken håller: 1 för den som ruttnar först, mindre för det som håller längre
  nara: 0.02, // poängen minus så här mycket per ruta till stacken
  sjukVikt: 10, // poängen minus så här mycket gånger (1 − h) för mat som kan ge magsjuka: den mätte väljer den aldrig
});
export function skickAv(s: State, k: string) { let n = 0, c = 0; for (const a of stored(s, k)) { n += a.n; c += a.n * a.c; } return n > 0 ? c / n : 1; }
// hur hungrig p är när hen äter: 0 = nyss blivit hungrig (mättnaden vid KROPP.hungrig), 1 = svälter
const hungerGrad = (p: Person) => 1 - clamp(p.hunger / KROPP.hungrig, 0, 1);
// poängen för varje stack mat när p äter (steg 15.1.207)
function matPoang(s: State, p: Person) {
  const h = hungerGrad(p), bv = bristVarde(p), temp = temperature(s), vikt = MATVAL.forst * (2 * h - 1);
  const haller = (a: Stack) => { const r = wearAt(a.k, wearMult(s, a.x, a.y), true, temp) * ruttSmuts(s, a.x, a.y); return r > 0 ? a.c / r : Infinity; };
  let forst = Infinity; // timmarna den stack som ruttnar först håller
  for (const k of FOOD) for (const a of stored(s, k)) if (a.n > 1e-9) forst = Math.min(forst, haller(a));
  const ai = ageIndex(s), samlaV = grundvarde(ACTS.samla.ger!), forlust: Record<string, number> = {};
  // värdet av det en portion av slaget k ger utöver maten när byn förädlar det, i samlandets portioner (steg 16.3.59)
  const forlorat = (k: string) => forlust[k] ??= Object.entries(bitarPerPortion(s, k, ai)).reduce((n, [m, v]) => n + v * grundvarde(m), 0) / samlaV;
  return (a: Stack) => {
    const tim = haller(a);
    const u = tim < Infinity ? Math.min(1, forst / tim) : 0, mattar = a.c >= ATA.halvSkick ? 1 : ATA.halvSkick + a.c;
    return mattar * (1 + (bv?.get(a.k) ?? 0)) * Math.exp(vikt * u) - MATVAL.nara * Math.hypot(a.x + 0.5 - p.x, a.y + 0.5 - p.y) - (a.c < ATA.skamd ? MATVAL.sjukVikt * (1 - h) : 0) - forlorat(a.k);
  };
}
// budgetens matdelar (steg 10.5.8): ägarna i förrådet som p får äta ur, utöver sitt eget och byns (budget.ts)
export const budgetMatKrok: { f?: (s: State, p: Person) => number[] } = {};
export const matdelar = (s: State, p: Person): number[] => budgetMatKrok.f?.(s, p) ?? [];
// äter p maten k? Inte det heliga djurets kött utom när byn
// svälter (steg 10.3.15, 10.11.18) och inte maten tron förbjuder, utom i svält (steg 10.3.16)
export function ataKan(s: State, p: Person, k: string) {
  if (SAK_ART[k] && heligtFor(s, p, SAK_ART[k]) && !farorNu(s).svalt) return false;
  return !matAvstar(s, p, k);
}
// familjens del av slaget k som p får ta till sig själv (steg 15.1.228): deras som arFamilj (egendom.ts) säger, samma krets som i takeOrder
export const familjens = (s: State, p: Person, k: string) => familjensDel(s, p, agOf(s, k));
function familjensDel(s: State, p: Person, d: Del | undefined) {
  let n = 0;
  if (d) for (const o in d) { const q = +o > BYN && +o !== p.id ? byId(s, +o) : undefined; if (q && alive(q) && arFamilj(s, q, p)) n += d[o]; }
  return n;
}
// den i familjen vars mat av slaget k p tar när varken hen själv eller byn har någon hel (måltiden vid bordet, HAMTAS.maltid): den som har mest
export function familjensMat(s: State, p: Person, k: string): number | undefined {
  if (mayTake(s, p, k) >= 1) return undefined;
  const d = agOf(s, k) ?? {}, av = Object.keys(d).map(Number).filter(o => d[o] >= 1 && o > BYN && o !== p.id).filter(o => { const q = byId(s, o); return !!q && alive(q) && arFamilj(s, q, p); });
  return av.length ? av.reduce((a, o) => d[o] > d[a] ? o : a) : undefined;
}
// det p får ta utan att be om det (Behovsstegen): sitt eget, familjens och byns (Eget i förrådet, steg 15.1.228). Det är maten p
// får äta, och det p får arbeta med när saken förblir ägarens (fisken som rensas, Hamtas.fri i hamtning.ts, steg 16.3.497):
// valet, tiden för arbetet och hämtningen frågar farTa, arbetet det p har till hands (farTaHand), och röttiden stackarna där p
// får ta något (farTaUr)
// I arbetet åt ett företag är det bara det ägaren äger (arbetarAt i tjanst.ts, steg 16.3.239)
export const farTa = (s: State, p: Person, k: string) => { const at = arbetarAt(p); return at !== undefined ? ownsId(s, at, k) : farTaSjalv(s, p, k); };
// det p får ta till sina egna behov: maten hen äter, utöver matdelarna, och bränslet hen lägger på elden (takeLimit, steg 16.3.614). Om hen
// har (hasFor i behov.ts), vad hen väljer (forstaMat, fuelFor) och vad hen tar (takeFood, takeFuel) är samma fråga, och för maten hoppar
// alla över det hen inte äter (ataKan). utan = räkna inte familjens, eller inte byns. Det gäller också den som arbetar åt ett företag:
// maten äter hen själv
export type Utan = 'familjen' | 'byn';
export const farTaSjalv = (s: State, p: Person, k: string, utan?: Utan) => (utan === 'byn' ? ownsAmount(s, p, k) : mayTake(s, p, k)) + (utan === 'familjen' ? 0 : familjens(s, p, k));
export const farTaHand = (s: State, p: Person, k: string) => iBordan(p, k) + iRackhall(p.x, p.y, () => farTa(s, p, k));
export const farTaUr = (s: State, p: Person) => (a: Stack) => arbetarAt(p) !== undefined ? arAgd(a, arbetarAt(p)!) > 1e-9 : a.n - sumOf(a.ag) + (a.ag?.[p.id] ?? 0) + familjensDel(s, p, a.ag) > 1e-9;
// den stack med högst poäng bland slagen p får och vill äta (ok), och dess poäng; det p bär till bordet går först
function bastaMat(s: State, p: Person, poang: (a: Stack) => number, ok: (k: string) => boolean) {
  let bast: { k: string; a?: Stack; v: number } | undefined;
  for (const k of FOOD) {
    if (!ok(k) || !ataKan(s, p, k)) continue;
    if (iBordan(p, k) > 1e-9) return { k, v: Infinity };
    for (const a of stored(s, k)) { if (a.n <= 1e-9) continue; const v = poang(a); if (!bast || v > bast.v) bast = { k, a, v }; }
  }
  return bast;
}
// den mat p tar först, med samma poäng som takeFood: det som bärs till bordet (HAMTAS.maltid, steg 12.1.56)
export function forstaMat(s: State, p: Person) { const delar = matdelar(s, p); return bastaMat(s, p, matPoang(s, p), k => farTaSjalv(s, p, k) >= 1 || delar.some(o => ownsId(s, o, k) >= 1))?.k; }
// ... och matdelen den tas ur, när p varken själv, i familjen eller av byns har något av slaget (steg 16.3.579)
export const forstaMatUr = (s: State, p: Person, k: string) => farTaSjalv(s, p, k) >= 1 ? undefined : matdelar(s, p).find(o => ownsId(s, o, k) >= 1);
// det p tagit till sitt behov ur familjens del (ag: vems det var) är en gåva från den (Behovsstegen, steg 15.1.228 och 16.3.614)
export function avFamiljen(s: State, p: Person, k: string, ag: Del) { for (const o in ag) { const g = +o > BYN && +o !== p.id ? byId(s, +o) : undefined; if (g && ag[o] > 1e-9 && arFamilj(s, g, p)) gavaKrok.f(s, g, p, k, ag[o]); } }
export function takeFood(s: State, n: number, p?: Person, fran?: number) {
  let got = 0, cw = 0, delar: number[] | undefined; const per: Record<string, number> = {}; // budgetens matdelar hämtas en gång per måltid
  const tag = (k: string, v: number, poang?: (a: Stack) => number) => {
    const r = takeOwn(s, k, v, p, false, fran, false, undefined, poang); got += r.n; cw += r.n * r.c; per[k] = (per[k] ?? 0) + r.n;
    if (p && fran === undefined) avFamiljen(s, p, k, r.ag); // familjens mat (steg 15.1.228)
    return r.n;
  };
  if (!p) { for (const k of FOOD) { if (n - got <= 1e-12) break; const v = Math.min(n - got, takeLimit(s, k, p, fran)); if (v > 1e-12) tag(k, v); } return { n: got, c: got > 0 ? cw / got : 1, per }; }
  // stack för stack efter poängen: den bästa stackens slag, högst så mycket som ligger i den (resten tas i poängens ordning)
  const poang = matPoang(s, p), slut = new Set<string>();
  for (let i = 0; i < 16 && n - got > 1e-12; i++) {
    const b = bastaMat(s, p, poang, k => !slut.has(k));
    if (!b) break;
    const k = b.k, hand = fran !== undefined ? 0 : iBordan(p, k);
    const v = Math.min(n - got, amountOf(s, k) + hand, takeLimit(s, k, p, fran) + hand, b.a ? b.a.n + hand : Infinity); // med det hen bär (steg 11.1.77)
    const fick = v > 1e-12 ? tag(k, v, poang) : 0;
    if (fran === undefined) for (const o of delar ??= matdelar(s, p)) { // sedan ur en matdel som ger p mat, också det hen bär av den till bordet
      if (n - got <= 1e-12) break;
      const m = Math.min(n - got, ownsId(s, o, k) + bordanAv(p, o, k));
      if (m <= 1e-12) continue;
      const r = takeOwn(s, k, m, p, true, o, false, undefined, poang); got += r.n; cw += r.n * r.c; per[k] = (per[k] ?? 0) + r.n;
    }
    if (fick <= 1e-12 || farTaSjalv(s, p, k) < 1e-9) slut.add(k); // inget mer att få av slaget
  }
  return { n: got, c: got > 0 ? cw / got : 1, per };
}

// alla stackar med plats och skick. Gränssnittet frågar, så byn ändras inte. Redskapen har alltid en ruta efter ett steg
// (placeTools); bara en äldre sparfil som just lästs in kan ha ett redskap utan ruta, och det visas efter första steget
export function pilesOf(s: State, bara?: (x: number, y: number) => boolean): Pile[] {
  const ts = tingOf(s);
  // en stack där bara det gömda (giftsvampen) finns kvar visas inte: den skulle avslöja det gömda som "0 st"
  // (bara = bara högarna på de rutorna: förrådshusens golv, stationer.ts, utan att räkna fram resten)
  return [...stacksOf(s).filter(a => (a.n > 1e-6 || a.gor) && (!bara || bara(a.x, a.y))), ...ts.filter(t => ligger(t) && (!bara || bara(t.x!, t.y!))).map(asStack)].map(a => { const zone = zoneAt(s, a.x, a.y); return { ...a, max: rymd(s, a.x, a.y, a.k), zone, out: zone < 0, stored: isStored(s, a.x, a.y) }; });
}
// högarna i förrådshusen (i en lagerplats under tak)
export const pilesInne = (s: State) => { const hus = zonesOf(s).filter(z => z.hus !== undefined); return hus.length ? pilesOf(s, (x, y) => hus.some(z => inZone(z, x, y))) : []; };

// ---------- slitage ----------
// Skicket sjunker varje timme. Mat ruttnar (fisk fortast) efter temperaturen: fortare när det är varmt, nästan inte i frost.
// Ved faller till sist sönder till grenar, grenar och gräs multnar bort, redskap slits sakta även när de ligger still.
// Sten, flinta, kol och ben slits inte. Utanför lagret slits allt fortare, under tak långsammare, men det som ligger håller
// aldrig längre än LAGER.maxDygn (i rumstemperatur). Hur fort varje sak slits står i saker.ts.
// hur fort maten ruttnar vid den här temperaturen, jämfört med i rumstemperatur
export const ruttTemp = (temp: number) => temp <= 0 ? LAGER.frost : Math.max(LAGER.frost, Math.pow(LAGER.ruttTio, (temp - LAGER.rumstemp) / 10));
// det som försvinner av skicket per timme i lagret, utan tak och i rumstemperatur
export function wearRate(k: string) {
  const d = SAKER[k];
  return d?.haller !== undefined ? 1 / (d.haller * 24) : d?.slits ?? 0;
}
// ... och för det som ligger på (x, y) eller bärs (mult = 1) när det är så här varmt
function wearAt(k: string, mult: number, ligger: boolean, temp: number) {
  const r = wearRate(k);
  if (r <= 0) return 0;
  const v = (ligger ? Math.max(r, 1 / (LAGER.maxDygn * 24 * LAGER.inne)) : r) * mult; // under tak som längst maxDygn, utan tak kortare
  return SAKER[k]?.haller !== undefined ? v * ruttTemp(temp) : v;
}
// en kista skyddar som ett tak (steg 2.3.6); det som ligger ute slits mer i regnet och snön (steg 2.11.2)
// under en översvämnings vatten slits det fortare (steg 3.8.3, flod.ts), utom i en kista eller på en hylla
export const wearMult = (s: State, x: number, y: number) => {
  const fv = forvarAt(s, x, y), v = roofed(s, x, y) || fv?.tak ? LAGER.inne : (zoneAt(s, x, y) >= 0 ? 1 : LAGER.ute) * vaderSlit(s);
  return s.flod && !fv && iVattnetNu(s, y * W + x) ? v * FLOD.slit : v;
};
// vad som sliter på en sak just nu och hur mycket av skicket det tar per timme (inforutan, steg 2.3.5). Samma tal som
// wearStore och wearUsed (redskap.ts) räknar med. I handen slits redskapet dessutom per gång (steg 2.3.12): gang = så mycket av
// skicket varje träd, kanin, fiskeförsök eller djur tar, och enhet vad det är (ACTS.slits)
export type Slitage = { orsak: 'ruttnar' | 'vadret' | 'lagret' | 'tak' | 'kista' | 'pasig' | 'anvands' | 'handen' | 'bars' | 'elden' | 'inget'; per: number; gang?: number; enhet?: string; smuts?: true }; // smuts: ligger i blod eller toa-smuts (steg 3.6.10)
export function slitageNu(s: State, a: { k: string; x?: number; y?: number }, t?: Ting): Slitage {
  const temp = temperature(s), kl = t?.bar !== undefined ? SAKER[a.k]?.klad : undefined;
  const hq = kvHaller(t) / (t ? tjarFaktor(s, t.tj) : 1); // ett bättre ting håller längre (kvalitet.ts), och det tjärade (steg 13.5.1); en stack har ingen kvalitet
  if (kl) return { orsak: 'pasig', per: 1 / (kl.dygn * 24) / hq };
  const bars = t && (t.hos !== undefined || t.lass !== undefined || t.krok !== undefined);
  if (bars) {
    const q = t.hos !== undefined ? byId(s, t.hos) : undefined, tk = q?.task, r = tk && usesTool(tk) === a.k ? toolRow(tk) : undefined;
    const slits = tk ? ACTS[tk.act]?.slits : undefined, bas = wearAt(a.k, 1, false, temp) / hq;
    if (r?.haller && slits) return { orsak: 'anvands', per: bas, gang: 1 / r.haller / hq, enhet: slits.enhet };
    return { orsak: bas > 0 ? (SAKER[a.k]?.haller !== undefined ? 'ruttnar' : t.hos !== undefined ? 'handen' : 'bars') : 'inget', per: bas }; // i handen eller i en börda (steg 5.3.5.4)
  }
  const smuts = a.x !== undefined && SAKER[a.k]?.haller !== undefined ? ruttSmuts(s, a.x, a.y!) : 1;
  const per = wearAt(a.k, a.x !== undefined ? wearMult(s, a.x, a.y!) : 1, true, temp) / hq * smuts;
  if (per <= 0) return { orsak: 'inget', per: 0 };
  if (SAKER[a.k]?.haller !== undefined) return { orsak: 'ruttnar', per, ...(smuts > 1 ? { smuts: true } : {}) };
  if (t && iElden(s, t)) return { orsak: 'elden', per: per * KRUKA.eldSlits }; // lerkrukan i elden (steg 16.3.208)
  return { orsak: a.x === undefined ? 'lagret' : forvarAt(s, a.x, a.y!)?.tak ? 'kista' : roofed(s, a.x, a.y!) ? 'tak' : zoneAt(s, a.x, a.y!) >= 0 ? 'lagret' : 'vadret', per };
}
// hur mycket av maten i förrådet som hinner ätas innan den ruttnar (steg 3.10.9), när byn äter perTim portioner i timmen och
// tar det som ruttnar först först. En stack ruttnar bort när skicket är slut: den håller så många timmar som skicket räcker
// med det som sliter på den just nu (temperaturen, taket, vädret och smutsen, som i wearStore)
export function matSomHaller(s: State, perTim: number) { return atOrdning(s, perTim).atit; }
// det av maten i förrådet som ruttnar innan det hinner ätas (steg 16.3.159, kön vid grillen i matlagning.ts): samma ordning som
// matSomHaller, och för varje stack sorten, hur mycket som blir över och hur många timmar den håller
export function ruttnarForst(s: State, perTim: number) { return atOrdning(s, perTim).rest; }
function atOrdning(s: State, perTim: number) {
  const temp = temperature(s), st: { k: string; tim: number; n: number }[] = [], g = lagerRutor(s);
  for (const a of summa(s).st) {
    if (a.n <= 0 || !isFood(a.k) || !lagradI(s, g, a.x, a.y) || !na(s, a)) continue;
    const r = wearAt(a.k, wearMult(s, a.x, a.y), true, temp) * ruttSmuts(s, a.x, a.y);
    st.push({ k: a.k, tim: r > 0 ? a.c / r : Infinity, n: a.n });
  }
  st.sort((a, b) => a.tim - b.tim);
  let atit = 0; const rest: { k: string; n: number; tim: number }[] = [];
  for (const a of st) { const n = Math.max(0, Math.min(a.n, perTim * a.tim - atit)); atit += n; if (a.n - n > 1e-9 && a.tim < Infinity) rest.push({ k: a.k, n: a.n - n, tim: a.tim }); }
  return { atit, rest };
}
// hur många timmar det dröjer innan den första stacken som pass godtar är förstörd, med det som sliter på den just nu
// (temperaturen, taket, vädret och smutsen, som i wearStore); Infinity om ingen slits (steg 6.1.15, Rädda i val.ts)
export function timKvar(s: State, pass: (a: Stack) => boolean) {
  const temp = temperature(s); let min = Infinity;
  for (const a of stacksOf(s)) {
    if (a.n <= 0 || !na(s, a) || !pass(a)) continue; // det ingen når räddar ingen
    const r = wearAt(a.k, wearMult(s, a.x, a.y), true, temp) * (SAKER[a.k]?.haller !== undefined ? ruttSmuts(s, a.x, a.y) : 1);
    if (r > 0) min = Math.min(min, a.c / r);
  }
  return min;
}
// det vanliga slitaget på ett ting som ingen har på sig under h timmar, efter var det är: skicket det tar
export function tingSlit(s: State, t: Ting, h: number, temp = temperature(s)) {
  const nere = t.hos === undefined && t.lass === undefined && t.krok === undefined; // på marken, vid en station eller i förrådet (utan plats än)
  return wearAt(t.k, nere && t.x !== undefined ? wearMult(s, t.x, t.y!) : 1, nere, temp) * h / kvHaller(t) * tjarFaktor(s, t.tj); // det tjärade slits hälften så mycket (steg 13.5.1)
}
export function wearStore(s: State, dtSec: number) {
  const h = dtSec / HOUR_S, temp = temperature(s), bort: Record<string, number> = {};
  for (const a of stacksOf(s)) {
    const m = wearMult(s, a.x, a.y), r = wearAt(a.k, m, true, temp) * h * (SAKER[a.k]?.haller !== undefined ? ruttSmuts(s, a.x, a.y) : 1); // i blod och toa-smuts fortare (steg 3.6.10)
    if (a.dold && isStored(s, a.x, a.y)) { const d = DOLD_I[a.k]; bort[d] = (bort[d] ?? 0) + a.dold * (1 - Math.exp(-wearAt(d, m, true, temp) * h)); } // i hela saker nedan, ur förrådet (taBort)
    if (r <= 0) continue;
    a.c -= r;
    if (a.c > 0) continue;
    const into = SAKER[a.k]?.blir; // ved faller sönder till grenar, och ägarna äger grenarna
    a.dold = undefined;
    if (into && a.n > 0) {
      const m = Math.min(rymd(s, a.x, a.y, into.k), a.n * into.per); // så mycket som får plats där (en hylla rymmer mer)
      if (a.ag) { const ks = Object.keys(a.ag), d = heltFordelat([a.n - sumOf(a.ag), ...ks.map(o => a.ag![o])], m); ks.forEach((o, i) => { a.ag![o] = d[i + 1]; }); }
      a.n = m; a.k = into.k; a.c = LAGER.blirSkick; cleanDel(s, a);
    } else {
      if (isFood(a.k) && a.n > 1e-9) { count(s, 'ruttnat', a.n); s.ruttet = (s.ruttet ?? 0) + a.n; if (isStored(s, a.x, a.y)) foljdKrok.ruttnade(s); } // förrådshuset (byggnader.ts); maten som ruttnar i förrådet drar åt Dagens behov (steg 13.9.3)
      a.n = 0;
    }
  }
  // redskapen: i handen och i bördan som i lagret, på marken efter var de ligger. Plaggen som någon har på sig slits
  // efter hur länge de håller (klad.dygn i saker.ts, steg 2.3.2), och ett utslitet plagg räknas
  for (const t of tingOf(s)) {
    const kl = t.bar !== undefined ? SAKER[t.k]?.klad : undefined;
    if (kl) { t.c -= Math.min(t.c, h / (kl.dygn * 24) / kvHaller(t)); if (t.c <= 1e-6) count(s, 'kladerSlitna'); continue; }
    t.c -= Math.min(t.c, tingSlit(s, t, h + eldSlitTim(t), temp)); // och timmarna i elden, som krukan slits mer av (kruka.ts, steg 16.3.208)
  }
  for (const t of tingOf(s)) if (t.c <= 1e-6 && !t.halv) redskapSlitet(s, t.k); // det utslitna räknas som förbrukat (steg 10.11.9)
  s.ting = tingOf(s).filter(t => t.c > 1e-6);
  tidy(s);
  for (const k in bort) { const w = forlorat(s, k, bort[k]); if (w > 0) taBort(s, k, w); } // det gömda som förfallit
}

// ---------- saker på golvet (steg 2.3.6) ----------
// Lösa saker och högar på marken (inte i en hylla, kista eller ett ställ) går att gå över, men långsamt (GANG.fartSaker i
// gang.ts), så att folk hellre går runt. Rutorna räknas om en gång i timmen, i början av steget (steg.ts), så att alla lägen
// räknar likadant
const golvCache = fragMinne<{ h: number; g: object }>();
TIMMINNEN.golv = { ut: s => { const c = golvCache.get(s), g = groundOf(s); return c && c.g === g && g.lost ? { h: c.h, l: binUt(g.lost) } : undefined; }, in: (s, v) => { const o = v as { h: number; l: string }, g = groundOf(s); g.lost = binIn(o.l, Uint8Array); golvCache.set(s, { h: o.h, g }); } }; // (steg 12.1.248)
export function sakerPaGolvet(s: State) {
  const h = Math.floor(s.now / HOUR), g = groundOf(s), c = golvCache.get(s);
  if (c && c.h === h && c.g === g && g.lost) return;
  const lost = new Uint8Array(W * H);
  for (const a of things(s)) if ((a.n > 1e-6 || a.gor) && inMap(a.x, a.y) && !stationAt(s, a.x, a.y)) lost[a.y * W + a.x] = 1;
  g.lost = lost;
  golvCache.set(s, { h, g });
}

// ---------- lagerplatserna ----------
// en gång i timmen: större när något inte får plats, en ny lagerplats när de inte kan växa mer, mindre när de står tomma
const vanliga = (s: State) => zonesOf(s).filter(z => !fastZon(z)).length;
// det i förrådet som inte fått plats i en lagerplats utan ligger bredvid
export const overflow = (s: State) => { const v = varuRutor(s); return things(s).filter(a => zoneAt(s, a.x, a.y) < 0 && isStored(s, a.x, a.y) && !v.includes(key(a.x, a.y))); };
// förrådet är fullt: det finns många lagerplatser och det ligger saker bredvid dem (förrådshuset, byggnader.ts)
export const storeFull = (s: State) => vanliga(s) >= LAGER.forradFran && overflow(s).length >= LAGER.fullt;
// när förrådet växer över marken (eller ett förrådshus blir klart) kan det ligga flera saker på en ruta som nu hör till
// förrådet (den som högg lade grenar och ved på samma ruta). Det första ligger kvar, resten läggs på andra platser i
// förrådet och redskapen får en plats av placeTools i slutet av steget
export function enPerRuta(s: State) { iHelaForradet(() => enPerRutaI(s)); } // sorteringen gäller hela förrådet, också när den som röjer en ruta arbetar inom sitt räckhåll
function enPerRutaI(s: State) {
  const st = stacksOf(s), forst = new Set<number>(), flytt: Stack[] = [];
  for (const t of tingOf(s)) if (t.vid !== undefined && paRutan(t) && isStored(s, t.x!, t.y!)) forst.add(key(t.x!, t.y!)); // det som hör till en station (lyran och trumman vid scenen) står kvar
  for (const a of st) if (isStored(s, a.x, a.y)) { const i = key(a.x, a.y); if (forst.has(i)) flytt.push(a); else forst.add(i); }
  for (const t of lying(s)) {
    if (!isStored(s, t.x!, t.y!) || forvarAt(s, t.x!, t.y!)?.redskap) continue; // i ett ställ står flera redskap
    const i = key(t.x!, t.y!);
    if (forst.has(i)) { t.x = undefined; t.y = undefined; } else forst.add(i);
  }
  if (!flytt.length) return;
  s.stackar = st.filter(a => !flytt.includes(a)); changed(s); // förrådets minne får veta att högarna flyttas innan de läggs
  for (const a of flytt) { place(s, a.k, a.n, a.c, a.ag, undefined, 0, { x: a.x, y: a.y }); if (a.dold) hide(s, a.k, a.dold); }
  changed(s);
}
export function tidyStore(s: State) {
  if (!vanliga(s)) forstaLager(s);
  bytSort(s); // sorterna följer bristen (steg 16.1.168)
  tommaBort(s); // en tom lagerplats ute försvinner (steg 16.1.173)
  const zs = zonesOf(s);
  // större och nya lagerplatser föreslås av Byggplanen (steg 7.2.18, lagerStorre och lagerNy nedan)
  // mindre: ta bort en kant när mer än hälften har stått tom i sex timmar (krympTim) och det som ligger där får plats i resten
  for (let i = 0; i < zs.length; i++) {
    // ett träd som ska fällas eller en stubbe är ingen tom ruta (ledigaI)
    const z = zs[i], all = things(s), have = z.w * z.h, n = all.filter(a => inZone(z, a.x, a.y)).length;
    if (fastZon(z) || have <= LAGER.krympMin || ledigaI(s, z, upptagnaRutor(all)) <= have / LAGER.krympDel) { if (z.tom !== undefined) zs[i] = { ...z, tom: undefined }; continue; }
    if (z.tom === undefined) { zs[i] = { ...z, tom: s.now }; continue; }
    if (s.now - z.tom < LAGER.krympTim * HOUR) continue;
    const opts: Zone[] = [{ ...z, w: z.w - 1 }, { ...z, h: z.h - 1 }, { ...z, x: z.x + 1, w: z.w - 1 }, { ...z, y: z.y + 1, h: z.h - 1 }].filter(c => c.w >= LAGER.minSida && c.h >= LAGER.minSida);
    const cost = (c: Zone) => all.filter(a => inZone(z, a.x, a.y) && !inZone(c, a.x, a.y)).length;
    const mobel = (c: Zone) => { for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) if (!inZone(c, x, y) && stationAt(s, x, y)) return true; return false; }; // hyllorna står kvar i lagret
    const best = opts.filter(c => !mobel(c)).sort((a, b) => cost(a) - cost(b))[0];
    if (best && n + 1 <= best.w * best.h) zs[i] = best; // det som hamnar utanför bärs in igen
  }
  changed(s);
}
// ---------- förråden växer med det som tar skada ute (steg 12.1.18 och 16.3.123, Förvaring: Förråden växer) ----------
// Det som ligger utanför lagret utan någon ledig ruta att bäras till och tar skada där (ruttnar, blir blött eller multnar) är
// behovet av mer förvaring, oavsett om byn vill ha mer av saken. Det som inte tar skada ute (sten, flinta) ger inget behov
// det som saknar plats och tar skada där det ligger
export const utanPlatsSkadas = (s: State) => { const fullt = lagerFulltFor(s); return [...overflow(s), ...matUteUtanPlats(s)].filter(a => wearRate(a.k) > 0 && fullt(a.k)); };
// maten som ligger utanför förrådet (steg 16.3.593), också den över förrådsmålet (steg 16.3.644): behovet av plats räknas ur det som ligger ute,
// inte ur om byn vill ha mer av det
const matUteUtanPlats = (s: State) => summa(s).ute.filter(a => isFood(a.k) && a.n > 0 && garAttNa(s, a.x, a.y) && !blocked(s, a.x, a.y));
// vad högen a förlorar per timme där den ligger, i grundvärde: skicket den tappar (som slitaget räknar det, wearAt och wearMult)
// gånger värdet. Det som ligger utanför förrådet har byn dessutom ingen nytta av: ingen kan äta det (steg 16.3.593). Då läggs hela värdet delat på
// LAGER.uteDygn till det som ruttnar, så samma hög väger tyngre där än bredvid lagret i all väderlek
export const forlustPerTim = (s: State, a: Stack, temp = temperature(s)) => grundvarde(a.k) * a.n * (wearAt(a.k, wearMult(s, a.x, a.y), true, temp) + (isStored(s, a.x, a.y) ? 0 : 1 / (24 * LAGER.uteDygn)));
// Varje timme räknas högarna och förlusten, och medlet över de senaste dygnen (LAGER.utanDygn) är behovet: v högar (förrådshuset,
// byggnader.ts) och f grundvärde per timme (lagret, lagerBehov i byggplan.ts)
export function matUtanPlats(s: State) {
  const ute = utanPlatsSkadas(s), temp = temperature(s), u = s.utanPlats ?? { v: 0, t: s.now };
  const forlust = ute.reduce((v, a) => v + forlustPerTim(s, a, temp), 0);
  const f = Math.exp(-Math.max(0, s.now - u.t) / (LAGER.utanDygn * DAY));
  s.utanPlats = { v: u.v * f + ute.length * (1 - f), f: (u.f ?? 0) * f + forlust * (1 - f), t: s.now };
}
export const utanPlatsNu = (s: State) => s.utanPlats?.v ?? 0;
export const utanForlustNu = (s: State) => s.utanPlats?.f ?? 0;
// finns ingen ledig ruta i någon lagerplats där saken får ligga?
// en ruta där ett träd ännu står i ett lager i skogen, en buske eller en stubbe rymmer inget än (roomIn). Trädet fälls och busken
// röjs ändå (rojPlatser och buskHinder i skog.ts), så när byn frågar om lagret är fullt är rutan snart ledig: annars växte lagret in i skogen, fick fler träd och växte
// igen. Stubben grävs bara bort när den står i vägen, så den rutan är inte ledig
const sparrad = (s: State, z: Zone, x: number, y: number, tradLedigt = false) => (!tradLedigt && (z.rojs && groundOf(s).trees[key(x, y)] >= FOREST || arBuske(groundOf(s), key(x, y)))) || stubbeOn(s, x, y);
export const lagerFullt = (s: State, k: string) => lagerFulltFor(s)(k);
// samma fråga för många slag i rad medan inget flyttas: varje lagerplats räknas en gång och varje slag en gång
export function lagerFulltFor(s: State) {
  const zs = zonesOf(s), upptagen = upptagnaRutor(things(s)), ledig = new Map<Zone, boolean>(), svar = new Map<string, boolean>();
  const harLedig = (z: Zone) => { let v = ledig.get(z); if (v === undefined) ledig.set(z, v = ledigaI(s, z, upptagen, true) > 0); return v; };
  return (k: string) => { let v = svar.get(k); if (v === undefined) svar.set(k, v = !zs.some(z => allows(z, k) && harLedig(z))); return v; };
}
const upptagnaRutor = (all: Stack[]) => new Set(all.map(a => key(Math.floor(a.x), Math.floor(a.y))));
// de lediga rutorna i lagerplatsen z: ingen stack och inget som spärrar
function ledigaI(s: State, z: Zone, upptagen: Set<number>, tradLedigt = false) {
  let n = 0;
  for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) if (!upptagen.has(key(x, y)) && !sparrad(s, z, x, y, tradLedigt)) n++;
  return n;
}
// Lagret är ett byggbehov (steg 7.2.18): det som inte fått plats ligger bredvid, och Byggplanen väljer mellan att göra en
// lagerplats större, en ny lagerplats och ett förrådshus. Antalet lagerplatser har inget tak, utom marken själv
export function lagerStorre(s: State, rojt = false) {
  const zs = zonesOf(s);
  let grew = -1;
  for (let rep = 0; rep < LAGER.vaxSteg; rep++) {
    // bara det som inte har någon ledig ruta och tar skada ute: det andra väntar bara på att bäras in, eller klarar sig ute
    const o = utanPlatsSkadas(s), i = zs.findIndex((z, j) => !fastZon(z) && o.some(a => allows(z, a.k)) && growOf(s, j, rojt));
    if (i < 0) break;
    zs[i] = growOf(s, i, rojt)!; grew = i;
  }
  if (grew < 0) return false;
  const namn = lagerIMening(zs[grew]);
  log(s, `${stor(namn)} blev för ${bojd('liten', namn)}, så byn gjorde ${bojd('den', namn)} större.`, 'world');
  enPerRuta(s); changed(s);
  return true;
}
const mittAvst = (s: State, z: { x: number; y: number; w: number; h: number }) => { const m = omrade(s).mitt; return Math.hypot(z.x + z.w / 2 - m.x - 0.5, z.y + z.h / 2 - m.y - 0.5); };
// en lagerplats (utanför husen) som ligger i en hage eller på dess staket flyttas, en i timmen (lagrets rad i TAKTER, som
// lagret i ett gångstråk, steg 15.1.148)
export function lagerIHagen(s: State) {
  if (!s.hagar?.length) return;
  for (const z of zonesOf(s)) {
    if (fastZon(z)) continue;
    let i = false;
    for (let y = z.y; y < z.y + z.h && !i; y++) for (let x = z.x; x < z.x + z.w && !i; x++) i = iHageRuta(s, x, y);
    if (i) { count(s, 'lagerIHagen'); flyttaLager(s, z); return; }
  }
}
// den bästa platsen för lagerplatsen z i storleken w × h: nära där den ligger, och går att gå till från elden
function lagerLage(s: State, z: Zone, andra: Zone[], w: number, h: number, vag: boolean): Zone | undefined {
  const f = eldPlats(s), g = groundOf(s), kand: { c: Zone; d: number }[] = [], o = omrade(s), r = Math.ceil(LAGER.nyLagerMax + OMRADE.kant) + Math.max(w, h) + 1;
  for (let y = Math.max(0, o.y0 - r); y < Math.min(H - h, o.y1 + r + 1); y++) for (let x = Math.max(0, o.x0 - r); x < Math.min(W - w, o.x1 + r + 1); x++) {
    const c: Zone = { ...z, x, y, w, h, tom: undefined, rojs: undefined }, df = Math.hypot(x + w / 2 - f.x, y + h / 2 - f.y);
    if (df < LAGER.nyEldMin || utanforByn(s, x + (w - 1) / 2, y + (h - 1) / 2) > LAGER.nyLagerMax || !allUsable(s, c) || strakI(s, x, y, w, h) || vag && overlaps(c, z, 0) || andra.some(q => overlaps(c, q, LAGER.mellan))) continue; // aldrig där den låg i vägen (vag): där ska något byggas
    const skog = skogI(s, c);
    if (skog < Infinity) kand.push({ c, d: Math.hypot(x - z.x, y - z.y) + skog * LAGER.skogKost });
  }
  kand.sort((a, b) => a.d - b.d);
  return kand.find(k => findPath(g, f.x + 0.5, f.y + 0.5, k.c.x + 0.5, k.c.y + 0.5))?.c;
}
// byns enda vanliga lagerplats får en mindre plats när det inte finns någon i dess storlek (steg 16.3.601): en sida i taget ner till
// LAGER.minSida. Den växer igen som andra när något inte får plats
function lagerLageMindre(s: State, z: Zone, andra: Zone[], vag: boolean): Zone | undefined {
  for (let w = z.w, h = z.h; ; w >= h ? w-- : h--) {
    const c = lagerLage(s, z, andra, w, h, vag);
    if (c || Math.max(w, h) <= LAGER.minSida) return c;
  }
}
// en by utan vanlig lagerplats (steg 16.3.601; hyllorna och husens lagerplatser tar bara sina slag): byn gör en ny så nära sin mitt
// som det går. Den blir byns första
function forstaLager(s: State) {
  const best = lagerLageMindre(s, { ...omrade(s).mitt, w: LAGER.nyBredd, h: LAGER.nyHojd, namn: 'Lagret', prio: 1 }, zonesOf(s), false);
  if (!best) return;
  if (skogI(s, best) > 0) best.rojs = true;
  s.lagren = [best, ...zonesOf(s)];
  log(s, 'Byn hade ingen lagerplats kvar, så byn gjorde en ny.', 'world');
  enPerRuta(s); changed(s);
}
// lagerplatsen z ligger i vägen för ett hus (steg 8.1.15): den flyttas till närmaste plats där den får ligga, med samma namn och
// samma slag, och den gamla finns inte längre. Det som ligger kvar där hamnar utanför och bärs in som annat utanför lagret
export function flyttaLager(s: State, z: Zone) {
  const zs = zonesOf(s), andra = zs.filter(q => q !== z), tar = andra.some(q => !fastZon(q)); // tar: en annan vanlig lagerplats tar det (steg 16.3.601)
  const best = tar || fastZon(z) ? lagerLage(s, z, andra, z.w, z.h, true) : lagerLageMindre(s, z, andra, true);
  if (!best) { s.lagren = tar || fastZon(z) && andra.length ? andra : zs; changed(s); return; } // ingen plats: de andra lagerplatserna tar det, och byns sista ligger kvar
  if (skogI(s, best) > 0) best.rojs = true;
  zs[zs.indexOf(z)] = best;
  count(s, 'lagerFlyttat');
  log(s, `${stor(lagerIMening(z))} låg i vägen för ett bygge, så byn bär sakerna till en ny plats.`, 'world');
  enPerRuta(s); changed(s);
}
// lagret ute vägs mot hyllan och huset (steg 16.1.173): vad det kostar att låta det som saknar plats ligga ute i LAGER.uteDygn
// dygn i stället för inne, efter grundvärdet och slitaget (LAGER.ute gånger vädret mot LAGER.inne)
export function lagerUteKostnad(s: State) {
  let v = 0;
  const d = LAGER.ute * vaderSlit(s) - LAGER.inne;
  for (const a of utanPlatsSkadas(s)) v += grundvarde(a.k) * a.n * wearRate(a.k) * 24 * LAGER.uteDygn * d;
  return Math.max(0, v);
}
// så många rutor lagerStorre skulle lägga till, utan att ändra något
export function lagerVaxRutor(s: State) {
  const fore = s.lagren, kopia = zonesOf(s).map(z => ({ ...z }));
  s.lagren = kopia;
  let n = 0;
  try {
    for (let rep = 0; rep < LAGER.vaxSteg; rep++) {
      const o = utanPlatsSkadas(s), i = kopia.findIndex((z, j) => !fastZon(z) && o.some(a => allows(z, a.k)) && growOf(s, j));
      if (i < 0) break;
      const g = growOf(s, i)!; n += g.w * g.h - kopia[i].w * kopia[i].h; kopia[i] = g;
    }
  } finally { s.lagren = fore; }
  return n;
}
// en lagerplats ute som stått helt tom i LAGER.tomBort dygn tas bort, utom byns sista och den första
function tommaBort(s: State) {
  const zs = zonesOf(s), st = things(s);
  for (let i = zs.length - 1; i >= 1; i--) {
    const z = zs[i];
    if (fastZon(z)) continue;
    if (st.some(a => a.n > 1e-9 && inZone(z, a.x, a.y))) { z.helTom = undefined; continue; }
    z.helTom ??= s.now;
    if (s.now - z.helTom < LAGER.tomBort * DAY || vanliga(s) <= 1) continue;
    zs.splice(i, 1); changed(s); count(s, 'lagerBort');
    const namn = lagerIMening(z);
    log(s, `${stor(namn)} har stått ${bojd('tom', namn)} länge, så byn tar bort ${bojd('den', namn)}.`, 'world');
  }
}
export function lagerNy(s: State, rojt = false) {
  const n = zonesOf(s).length;
  newZone(s, rojt);
  if (zonesOf(s).length === n) return false;
  enPerRuta(s); changed(s);
  return true;
}
function growOf(s: State, i: number, rojt = false): Zone | undefined {
  const zs = zonesOf(s), z = zs[i], kostar = (q: Zone) => Math.abs(q.w - q.h) + (rojt ? skogI(s, q, rojt) * LAGER.skogKost : 0); // helst så kvadratisk som går, och i byn som väcks öppen mark före skog
  const n = [{ ...z, w: z.w + 1 }, { ...z, h: z.h + 1 }, { ...z, x: z.x - 1, w: z.w + 1 }, { ...z, y: z.y - 1, h: z.h + 1 }]
    .filter(n => n.w <= LAGER.zonBredd && n.h <= LAGER.zonHojd && allUsable(s, n) && !strakI(s, n.x, n.y, n.w, n.h) && skogI(s, n, rojt) < Infinity && !zs.some((o, j) => j !== i && overlaps(n, o, LAGER.mellan)))
    .sort((a, b) => kostar(a) - kostar(b))[0];
  if (n) n.tom = undefined; // den nya kanten är tom, men räkningen mot att krympa börjar om
  return n && !n.rojs && skogI(s, n, rojt) > 0 ? { ...n, rojs: true } : n;
}
// en ny lagerplats nära byns läger (eld och andra lagerplatser), men inte inpå elden. Den första uppdelningen sorterar: maten får den gamla platsen, materialet den nya.
// Platsen ska gå att gå till från elden: en ö i sjön nära lägret blir ingen lagerplats (då gick bärarna genom vattnet)
function newZone(s: State, rojt = false) {
  const zs = zonesOf(s), f = eldPlats(s), z0 = zs[0], g = groundOf(s), kand: { c: Zone; d: number }[] = [], langt: typeof kand = [];
  // det mesta av det som går förlorat ute hämtas sällan: ett utlager (steg 16.1.175) minst LAGER.utMin från mitten, utan dragningen mot mitten
  // finns ingen plats så långt ut blir det en vanlig lagerplats: det som ligger framme behöver plats var den än är
  const over = utanPlatsSkadas(s), forlust = (l: Stack[]) => l.reduce((v, a) => v + forlustUte(a.k, a.n), 0), sallan = forlust(over.filter(a => oftaHamtas(s, a.k) < 0)) * 2 > forlust(over);
  // bara runt byns område (steg 6.2.21): en plats längre ut än nyLagerMax från området blir ändå ingen lagerplats
  const o = omrade(s), r = Math.ceil(LAGER.nyLagerMax + OMRADE.kant) + Math.max(LAGER.nyBredd, LAGER.nyHojd) + 1;
  for (let y = Math.max(0, o.y0 - r); y < Math.min(H - 2, o.y1 + r + 1); y++) for (let x = Math.max(0, o.x0 - r); x < Math.min(W - 2, o.x1 + r + 1); x++) {
    const c: Zone = { x, y, w: LAGER.nyBredd, h: LAGER.nyHojd }, df = Math.hypot(x + c.w / 2 - f.x, y + c.h / 2 - f.y);
    if (df < LAGER.nyEldMin || utanforByn(s, x + (c.w - 1) / 2, y + (c.h - 1) / 2) > LAGER.nyLagerMax || !allUsable(s, c) || strakI(s, c.x, c.y, c.w, c.h) || zs.some(o => overlaps(c, o, LAGER.mellan))) continue; // inte på ett gångstråk (steg 6.2.5)
    const skog = skogI(s, c, rojt); // i skogen fälls träden först (steg 3.6.9)
    if (skog < Infinity && sallan && mittAvst(s, c) >= LAGER.utMin) langt.push({ c, d: mittAvst(s, c) + skog * LAGER.skogKost });
    if (skog < Infinity) kand.push({ c, d: Math.hypot(x - z0.x, y - z0.y) + skog * LAGER.skogKost + LAGER.mittVikt * mittAvst(s, c) }); // avståndet till mitten väger in (steg 9.4.7)
  }
  const narmast = (l: typeof kand) => l.sort((a, b) => a.d - b.d).find(k => findPath(g, f.x + 0.5, f.y + 0.5, k.c.x + 0.5, k.c.y + 0.5))?.c;
  const utlager = narmast(langt), best = utlager ?? narmast(kand), ut = !!utlager;
  if (!best) return;
  if (skogI(s, best, rojt) > 0) best.rojs = true;
  // den nya lagerplatsen får sorten som förlorar mest på att ligga ute (bristSort). Den första uppdelningen ger maten den gamla platsen närmast elden
  if (vanliga(s) === 1 && !z0.slag && !ut) Object.assign(z0, { namn: LAGERSORT.mat.namn, slag: 'mat', prio: 2 }); // (utlagret delar inte upp lagret nära mitten)
  const sort = ut ? 'utlager' : bristSort(s), z: Zone = { ...best, prio: vanliga(s) === 1 && !ut ? 1 : 0, ...(ut ? { slag: 'utlager' as const } : {}) }; // (sorten före push: utlagret räknas inte till byns område)
  zs.push(z); enPerRuta(s); // det som redan låg där blir en sak per ruta
  if (sort) satSort(s, z, sort); else z.namn = `Lagerplats ${vanliga(s)}`;
  log(s, sort ? `Lagren räckte inte till, så byn gjorde ${lagerIMening(z)} för det som saknade plats.` : 'Lagren räckte inte till, så byn gjorde en ny lagerplats.', 'world');
}
// sorten som förlorar mest på att ligga ute (steg 16.3.644): värdet högarna utan plats förlorar per dygn ute jämfört med under tak
// (forlustUte, som när två högar vill ha samma ruta), bland sorterna där minst LAGER.sortMin högar saknar plats
export function bristSort(s: State): LagerSort | undefined {
  const n = new Map<LagerSort, { f: number; hogar: number }>();
  for (const a of utanPlatsSkadas(s)) { const k = lagerSortAv(a.k), q = n.get(k) ?? { f: 0, hogar: 0 }; q.f += forlustUte(a.k, a.n); q.hogar++; n.set(k, q); }
  return [...n].filter(a => a[1].hogar >= LAGER.sortMin).sort((a, b) => b[1].f - a[1].f || LAGERSORT_LIST.indexOf(a[0]) - LAGERSORT_LIST.indexOf(b[0]))[0]?.[0];
}
// lagerplatsen z får sorten k, och en lagerplats under bar himmel namnet efter sorten (Vedlager 2 när det finns flera)
export function satSort(s: State, z: Zone, k: LagerSort) {
  z.slag = k; z.sortTom = undefined;
  if (fastZon(z)) return;
  const andra = zonesOf(s).filter(q => q !== z && !fastZon(q) && q.slag === k).length;
  z.namn = andra ? `${LAGERSORT[k].namn} ${andra + 1}` : LAGERSORT[k].namn;
}
// en lagerplats eller ett förrådshus som stått tomt på sin sort i LAGER.sortTom dygn byter till sorten med störst brist
function bytSort(s: State) {
  const brist = bristSort(s), st = things(s);
  for (const z of zonesOf(s)) {
    if (!z.slag || (z.hus !== undefined && z.w * z.h <= 1)) continue; // verkstadens hyllor har sitt material
    if (st.some(a => inZone(z, a.x, a.y) && a.n > 1e-9 && (z.slag === 'utlager' || lagerSortAv(a.k) === z.slag))) { z.sortTom = undefined; continue; } // utlagret tar emot allt
    z.sortTom ??= s.now;
    if (s.now - z.sortTom < LAGER.sortTom * DAY || !brist || brist === z.slag) continue;
    const forr = lagerIMening(z);
    satSort(s, z, brist);
    log(s, `${stor(forr)} har stått ${bojd('tom', forr)} så länge att byn lägger ${(LAGERSORT[brist].mappar[0] as string | undefined)?.toLowerCase() ?? 'det som hämtas sällan'} där i stället.`, 'world');
  }
}

// ---------- bära ----------
// det en uppgift ger (handlingar.ts): bär från samling, kött från jakt, fisk från fiske, grenar från vedplockning, ved från huggning
export const carryKind = (act: Act) => ACTS[act].ger ?? 'bar';
// bär uppgiften något (en börda eller saker)? Redskapen i bördan (t.ting) räknas inte
export const isCarrying = (t: Task) => t.carry > 0 || !!t.items;
// vart bördan ska: till en stack av det man mest bär
export function homeKind(t: Task) {
  if (t.carry > 0 || !t.items) return carryKind(t.act);
  return Object.keys(t.items).sort((a, b) => t.items![b] - t.items![a])[0] ?? carryKind(t.act);
}
// hur mycket en hand orkar, i kilo (steg 6.1.8 och 16.3.295): en normalstark vuxen 10 kg, barn, gamla och sjuka mindre. Hur bördan delas
// på händerna står i utrustning.ts. handKraft = samma för en frisk vuxen med så stor styrka (den som inte är en person: världens byar, arenan)
export const handKraft = (styrka: number) => LAGER.handBas + styrka / LAGER.handStyrka;
export function handOrkar(s: State, p: Person) {
  const a = ageOf(p, s.now);
  return handKraft(stat(p, 'styrka', s.now)) * (a < LAGER.barBarn ? LAGER.barBarnDel : a < LAGER.barUng ? LAGER.barUngDel : a > ALDER.gammal ? LAGER.barGammal : 1)
    * (isSick(p, s.now) ? LAGER.barSjuk : 1);
}
// hur mycket en person orkar med båda händerna, i kilo
export const capacity = (s: State, p: Person) => 2 * handOrkar(s, p);
// bördans slag och vikt (redskapen i bördan räknas för sig, se load)
export function bordSlag(t: Task): Record<string, number> {
  const r: Record<string, number> = {};
  if (t.carry > 0) r[carryKind(t.act)] = t.carry * viktOf(carryKind(t.act));
  for (const k in t.items ?? {}) if (t.items![k] > 0) r[k] = (r[k] ?? 0) + t.items![k] * viktOf(k);
  return r;
}
// hur tung bördan är, i vikt (steg 6.1.8). Redskapen i bördan väger det de väger
// möbeln som ställs ner när bäraren avbryts (slappStation i stationer.ts, satt där: stationer.ts läser den här filen)
export const stationKrok = { slapp: (_s: State, _p: Person, _t: import('./stationer').Station) => undefined as void };
export function load(t: Task, s: State) {
  let l = 0;
  const b = bordSlag(t);
  for (const k in b) l += b[k];
  for (const id of t.ting ?? []) { const g = tingOf(s).find(q => q.id === id); if (g?.djur === undefined) l += viktOf(g?.k ?? ''); } // det ett djur drar bär ingen (steg 13.7.2)
  l += t.stationVikt ?? 0; // möbeln som bärs (steg 16.1.159)
  return l;
}
// redskapen i bördan: de läggs på rutan at om den är ledig i förrådet, annars på bästa lediga plats
function storeTings(s: State, t: Task, at?: { x: number; y: number }) {
  const nara = at;
  for (const id of t.ting ?? []) {
    const g = tingOf(s).find(q => q.id === id);
    if (!g) continue;
    g.lass = undefined;
    g.x = g.y = undefined;
    laggTing(s, g, at, undefined, nara); at = undefined;
  }
  t.ting = undefined;
}
// arbetet räknas hos den som arbetar mot nästa hela sak (steg 2.10.7): det som inte blivit en hel sak än ligger hos hen
// (p.delar), och bördan får bara hela saker. 0,6 bär är inget bär än; när det blir helt läggs det i korgen
export function helaIBordan(p: Person, t: Task) {
  const jamna = (k: string, v: number) => { const hel = helt(v); return hel + arbete(p, k, v - hel); };
  if (t.carry > 0) t.carry = jamna(carryKind(t.act), t.carry);
  for (const k in t.items ?? {}) { t.items![k] = jamna(k, t.items![k]); if (!(t.items![k] > 0)) delete t.items![k]; }
  if (t.items && !Object.keys(t.items).length) t.items = undefined;
}
// v av slaget k läggs till p:s arbete mot nästa hela sak; ger hur många hela saker det blev
function arbete(p: Person, k: string, v: number) {
  const d = (p.delar ??= {}), t = (d[k] ?? 0) + v, w = helt(t);
  if (t - w > HEL) d[k] = t - w; else delete d[k];
  if (!Object.keys(d).length) p.delar = undefined;
  return w;
}
// bördan är tom (det som låg i den har lagts någonstans)
export function tomBorda(t: Task) { t.carry = 0; t.items = undefined; t.cond = undefined; t.ag = undefined; }
// rutorna där någon redan är på väg att hämta något att bära
const paVagAttBara = (s: State) => new Set(living(s).filter(p => p.task?.act === 'bara' && p.task.phase === 'go').map(p => key(Math.floor(p.task!.tx), Math.floor(p.task!.ty))));
export const loadOf = (t: Task) => { const all: Record<string, number> = { ...(t.items ?? {}) }; if (t.carry) all[carryKind(t.act)] = (all[carryKind(t.act)] ?? 0) + t.carry; return all; };
// lägg det som bärs i förrådet, helst där man står. Det är ägarnas i t.ag, resten är dens som skaffade det (owner);
// det som bärs mellan lagerplatser har alltid sina ägare med sig
// det som hämtats ur förrådet till ett arbete (hamtning.ts) och läggs ner igen är inte förbrukat: förbrukningen räknades när det
// togs ur stacken, och räknas igen när det tas till arbetet (forradsmal.ts, steg 6.2.14)
function aterlagt(s: State, t: Task) {
  if (t.hamtad) for (const k in t.items ?? {}) forbrukat(s, k, -t.items![k]);
}
// vad ett arbete gav, i grundvärde (kopbuffert.ts, steg 15.1.19 och 16.3.153): det som bärs hem, läggs där det gjordes (torven i
// myren) eller tas ur fällan. Bara handlingar som fyller ett behov eller arbeten som ger något; kopbuffert.ts väljer vilka som räknas
export function arbetetGav(s: State, act: Act, all: Record<string, number>) {
  const d = ACTS[act];
  if (!d?.behov && !(d?.arbete && d.ger)) return;
  let v = 0; for (const k in all) v += all[k] * grundvarde(k);
  if (v > 0) (s.hemburet ??= {})[act] = (s.hemburet[act] ?? 0) + v;
}
// gav: vad turen gav när hen redan ätit av bördan (hemMedLast i steg.ts); annars bördan som den är
// vems det i bördan är som ingen står som ägare till: det som bara flyttas är byns, annars är det owner som skaffat det
export const lastensAgare = (t: Task, owner: number) => t.act === 'bara' ? BYN : owner;
export function storeLoad(s: State, t: Task, x?: number, y?: number, owner = t.at ?? BYN, gav = loadOf(t)) {
  aterlagt(s, t);
  const all = loadOf(t), at = x !== undefined ? { x: Math.floor(x), y: Math.floor(y!) } : undefined;
  matHem(s, t, gav); // vad turen efter mat gav (mattimme.ts, steg 15.1.212)
  arbetetGav(s, t.act, gav);
  if ((all.virke ?? 0) > 1e-9) count(s, 'virkeBuret', all.virke); // virket som burits hem: släden prövas fram av den som ofta bär virke (steg 10.10.2)
  const fo = t.ting?.map(id => tingOf(s).find(g => g.id === id)).find(g => g && SAKER[g.k]?.fordon);
  if (fo) { count(s, `fordonTur_${fo.k}`); count(s, 'fordonTur'); if (fo.djur !== undefined) count(s, 'dragdjurTur'); count(s, 'fordonSaker', Object.values(all).reduce((n, v) => n + v, 0)); } // turerna med kälken och det den drog (steg 10.10.2)
  laggsBlot = (all.ved ?? 0) > 1e-9 && (t.blotVed ?? 0) > 1e-9; // blöt ved i bördan gör högen blöt
  // det som flyttas inom förrådet ligger kvar där det räknas, också det som inte får plats på den nya rutan (steg 16.3.480)
  const arv = arvKrok.delare(s), lagg = () => { for (const k in all) if (all[k] > 1e-9) place(s, k, all[k], t.cond?.[k] ?? 1, arv(k, shareOf(t.ag?.[k], all[k], lastensAgare(t, owner), s, k)), at, t.kvarDar?.[k]); };
  try { if (t.urForradet) iForradet(lagg); else lagg(); }
  finally { laggsBlot = false; }
  storeTings(s, t, at);
  tomBorda(t);
}
// ett färdigt golv inne (inte en väg) utan station, sittruta eller lagerplats duger för det som läggs ner (steg 12.1.221):
// det som läggs ner inne hamnar inne, inom räckhåll, och inte på andra sidan väggen
const ledigtGolv = (s: State, x: number, y: number) => { const b = bitAt(s, x, y); return !!b && b.k === 'golv' && b.b >= 1 && !MATERIAL[b.m]?.vag && !stationAt(s, x, y) && !sittAt(s, x, y); };
// n hela av slaget k läggs på marken på rutan (x, y) eller bredvid, byns (grenarna som blev kvar på stammen, steg 12.1.218)
// ag = ägarna till det som läggs (de skjutna pilarna, steg 13.4.5), jämkat till n
export function laggPaRutan(s: State, k: string, n: number, x: number, y: number, ag?: Del) { n = Math.floor(n + 1e-9); if (n < 1) return; laggBredvid(s, stacksOf(s), eldRutor(s), k, n, 1, ag && arvKrok.delare(s)(k, shareOf(ag, n)), Math.floor(x), Math.floor(y)); changed(s); }
// lägg n av slaget k ner kring rutan (tx, ty) utanför förrådet: en ruta rymmer så mycket av slaget som den rymmer (rymd), och
// det som inte får plats läggs på rutorna närmast runt omkring, där inget annat ligger. Aldrig i en eld (eld, steg 12.1.153).
// Ägarnas hela delar delas som i förrådet (delAv)
// det som läggs ner runt (tx, ty) hamnar inte på andra sidan en vägg eller i vattnet, där ingen når det: högarna och redskapen frågar
// här. Ligger platsen själv där ingen når den läggs det där hen står
const laggsNas = (s: State, tx: number, ty: number) => { const nas = garAttNa(s, tx, ty) || isWall(s, tx + 0.5, ty + 0.5); return (x: number, y: number) => !nas || garAttNa(s, x, y); };
// rutan där ett redskap ur bördan läggs (steg 12.1.242): den närmaste fria rutan som för stackarna, inte där man står eller
// sitter vid en station (rutan framför den) och inte på en hög eller i elden. I lagret rymmer rutan en sak, och bara den som lägger
// ner vid sin arbetsplats (vid, se rutorVid) lägger något där: på en ledig ruta som arbetet når
function tingRuta(s: State, st: Stack[], eld: Set<number>, tx: number, ty: number, vid?: { x: number; y: number }) {
  const nas = laggsNas(s, tx, ty);
  for (let r = 0; r <= 4; r++) for (let y = ty - r; y <= ty + r; y++) for (let x = tx - r; x <= tx + r; x++) {
    if (Math.max(Math.abs(x - tx), Math.abs(y - ty)) !== r || !inMap(x, y) || eld.has(key(x, y)) || sittAt(s, x, y)) continue;
    if (r > 0 && (!usable(s, x, y) && !ledigtGolv(s, x, y) || stubbeOn(s, x, y) || !vid && isStored(s, x, y))) continue;
    if (vid && !iRackvidd(vid, { x, y }) || r > 0 && !nas(x, y) || st.some(q => q.x === x && q.y === y && harNagot(q)) || tagenILagret(s, x, y) || redskapsruta(s, x, y)) continue; // redskapsrutan är stationens också utanför lagret
    return { x, y };
  }
  return sittAt(s, tx, ty) || tagenILagret(s, tx, ty) || redskapsruta(s, tx, ty) ? undefined : { x: tx, y: ty }; // aldrig framför en station, på dess redskapsruta eller på något annat i lagret: då ger placeTools redskapet en plats
}
// är rutan en lagerruta som inte rymmer ett ting till? Där ligger en hög eller ett annat ting än t, den är stationens eller en
// förvarings. Utanför lagret får flera saker ligga på samma ruta
const tagenILagret = (s: State, x: number, y: number, t?: Ting) => isStored(s, x, y) && (stacksOf(s).some(a => a.x === x && a.y === y && harNagot(a))
  || tingOf(s).some(q => q !== t && paRutan(q) && q.x === x && q.y === y) || redskapsruta(s, x, y) || !!forvarAt(s, x, y));
// ett av byns ting som blir liggande där det är (den som bar det släppte det, eller det som det låg i finns inte längre): på rutan
// (x, y), eller om den är en lagerruta som är tagen på en egen plats, som placeTools ger det i slutet av steget
export function stallTing(s: State, t: Ting, x: number, y: number) {
  const tx = Math.floor(x), ty = Math.floor(y), tagen = tagenILagret(s, tx, ty, t);
  t.x = tagen ? undefined : tx; t.y = tagen ? undefined : ty;
}
// rutorna runt (tx, ty) där slaget k får läggas, den närmaste först, och hur mycket var och en rymmer till (v). Nedläggningen
// (laggBredvid) och frågan om bördan ryms (rymsVid) går igenom samma rutor.
// vid: punkten där arbetet görs; då läggs det bara där arbetet når det (iRackvidd), som dropLoad säger
function* rutorVid(s: State, st: Stack[], eld: Set<number>, k: string, tx: number, ty: number, vid?: { x: number; y: number }) {
  const nas = laggsNas(s, tx, ty), { ingenPlats, upptagen } = rutLage(s, eld);
  for (let r = 0; r <= 4; r++) for (let y = ty - r; y <= ty + r; y++) for (let x = tx - r; x <= tx + r; x++) {
    if (Math.max(Math.abs(x - tx), Math.abs(y - ty)) !== r || !inMap(x, y) || ingenPlats(x, y) || vid && !iRackvidd(vid, { x, y })) continue;
    if (r === 0 && sittAt(s, x, y)) continue; // där man står eller sitter vid en station eller ett bord läggs inget, inte heller det man burit dit (steg 12.1.158)
    if (r > 0 && (!usable(s, x, y) && !ledigtGolv(s, x, y) || stubbeOn(s, x, y) || !vid && isStored(s, x, y))) continue;
    if (r > 0 && !nas(x, y)) continue;
    // där något annat redan ligger; på rutan själv bara i ett lager, där varje ruta har en sort (en hög på marken får vara blandad)
    if ((r > 0 || isStored(s, x, y)) && st.some(q => q.x === x && q.y === y && q.k !== k && harNagot(q))) continue;
    if (isStored(s, x, y) && upptagen(x, y)) continue;
    const v = Math.max(0, helt(rymd(s, x, y, k)) - (st.find(q => q.x === x && q.y === y && q.k === k)?.n ?? 0));
    if (v > 0) yield { x, y, v };
  }
}
// vad som gäller för en ruta där något ska läggas ner
function rutLage(s: State, eld: Set<number>) {
  let tingRutor: Set<number> | undefined; // en ruta i lagret rymmer en sak: en stack eller ett redskap (räknas när en lagerruta prövas)
  const sjo = getMap(s.seed).tiles; // i sjön (vattnet som är där nu, inte en översvämning) ligger inget: det som landar där läggs på stranden
  // en lagerruta där inget mer läggs: ett redskap ligger där, den är stationens, eller den hör till en förvaring
  const upptagen = (x: number, y: number) => (tingRutor ??= new Set(lying(s).map(t => key(t.x!, t.y!)))).has(key(x, y)) || redskapsruta(s, x, y) || !!forvarAt(s, x, y);
  const ingenPlats = (x: number, y: number) => eld.has(key(x, y)) || isWall(s, x + 0.5, y + 0.5) || sjo[key(x, y)] === T.Vatten && iVattnetNu(s, key(x, y)); // i en eld och i en vägg ligger inget
  return { ingenPlats, upptagen };
}
// ryms allt i sak på rutorna runt arbetsplatsen där arbetet når det? En ruta tar ett slag. Den som hämtar i flera vändor frågar
// innan bördan läggs ner (hamtning.ts)
export function rymsVid(s: State, sak: Record<string, number>, vid: { x: number; y: number }) {
  const st = stacksOf(s), eld = eldRutor(s), tagna = new Set<number>();
  return Object.entries(sak).every(([k, m]) => {
    let n = m;
    if (n > 1e-9) for (const q of rutorVid(s, st, eld, k, Math.floor(vid.x), Math.floor(vid.y), vid)) if (!tagna.has(key(q.x, q.y))) { tagna.add(key(q.x, q.y)); if ((n -= q.v) <= 1e-9) break; }
    return n <= 1e-9;
  });
}
function laggBredvid(s: State, st: Stack[], eld: Set<number>, k: string, n: number, c: number, ag: Del | undefined, tx: number, ty: number, vid?: { x: number; y: number }): { x: number; y: number } | undefined {
  let forst: { x: number; y: number } | undefined; // rutan där det första lades (det gömda i en flyttad hög läggs där, steg 12.1.208)
  if (n > 1e-9) for (const { x, y, v: ryms } of rutorVid(s, st, eld, k, tx, ty, vid)) {
    const v = Math.min(n, ryms), del = delAv(ag, v, n); ag = minus(ag, del);
    let g = st.find(q => q.x === x && q.y === y && q.k === k);
    if (!g) st.push(g = { x, y, k, n: 0, c });
    addToStack(s, g, v, c, del); n -= v; forst ??= { x, y };
    if (n <= 1e-9) return forst;
  }
  if (n <= 1e-9) return forst;
  const { ingenPlats, upptagen } = rutLage(s, eld);
  if (ingenPlats(tx, ty) || sittAt(s, tx, ty)) { place(s, k, n, c, ag, undefined, 0, { x: tx, y: ty }); return forst; } // runt elden, väggen eller platsen framför stationen är fullt: i förrådet eller bredvid det
  // i ett lager rymmer rutan en sak: ligger något annat där läggs resten i förrådet
  if (isStored(s, tx, ty) && (st.some(q => q.x === tx && q.y === ty && q.k !== k && harNagot(q)) || upptagen(tx, ty))) { place(s, k, n, c, ag, undefined, 0, { x: tx, y: ty }); return forst; }
  let g = st.find(q => q.x === tx && q.y === ty && q.k === k); if (!g) st.push(g = { x: tx, y: ty, k, n: 0, c }); addToStack(s, g, n, c, ag); // runt omkring är fullt
  return forst ?? { x: tx, y: ty };
}
// den som kallas bort lägger ner bördan där hen står; ligger den långt från lagret får någon bära in den senare. Står hen
// framför en station lägger hen den bredvid, inom räckhåll: rutan där man arbetar ska vara fri (framFri, stationer.ts)
// vid: bördan läggs vid arbetsplatsen, där arbetet når den (hamtning.ts, fler vändor), också när platsen är i ett lager:
// i lagret hade den hamnat på en ledig plats där, utom räckhåll
export function dropLoad(s: State, t: Task, x: number, y: number, owner = t.at ?? BYN, vid = false) {
  let tx = Math.floor(x), ty = Math.floor(y);
  if (getMap(s.seed).tiles[ty * W + tx] === T.Vatten && iVattnetNu(s, ty * W + tx)) { const l = narmasteLand(s, tx, ty); if (l) { tx = l.x; ty = l.y; } } // ute på isen läggs bördan på stranden (steg 12.1.209)
  if (!vid && isStored(s, tx, ty)) { storeLoad(s, t, x, y, owner); return; }
  aterlagt(s, t);
  const all = loadOf(t), st = stacksOf(s), who = t.act === 'bara' ? BYN : owner, eld = eldRutor(s), arv = arvKrok.delare(s);
  arbetetGav(s, t.act, all);
  laggsBlot = (all.ved ?? 0) > 1e-9 && (t.blotVed ?? 0) > 1e-9; // blöt ved i bördan gör högen blöt
  try { for (const k in all) {
    if (all[k] < 1e-6) continue;
    const h = hela(s, k, all[k], SAKER[k]?.i ? undefined : arv(k, shareOf(t.ag?.[k], all[k], who, s, k))); // bara hela saker (steg 2.10.7)
    if (h.n <= 0) continue;
    if (SAKER[k]?.i) { hide(s, SAKER[k]!.i!, h.n, { x: tx, y: ty }); continue; }
    laggBredvid(s, st, eld, k, h.n, t.cond?.[k] ?? 1, h.ag, tx, ty, vid ? { x, y } : undefined);
  } } finally { laggsBlot = false; }
  for (const id of t.ting ?? []) { const g = tingOf(s).find(q => q.id === id); if (g) { const at = eld.has(key(tx, ty)) ? undefined : tingRuta(s, st, eld, tx, ty, vid ? { x, y } : undefined); g.lass = undefined; g.x = at?.x; g.y = at?.y; } } // i elden läggs inget: placeTools ger redskapet en plats
  t.ting = undefined;
  tomBorda(t);
  changed(s);
}
// p slutar med det hen gör (blir vakt, dör, flyttar, når inte målet): bördan och redskapen i den läggs ner där hen står,
// med sina ägare, och sedan har hen ingen uppgift. Den som dör eller flyttar lägger ner bördan medan hen ännu räknas som
// levande, så att hens del ärvs eller packas (arv.ts)
export function avbryt(s: State, p: Person) {
  const t = p.task;
  if (t && (isCarrying(t) || t.ting?.length)) dropLoad(s, t, p.x, p.y, t.at ?? p.id);
  if (t) slappPlanta(s, t, p.x, p.y); // plantan som bärs sätts i jorden där bäraren är (steg 6.5.3)
  if (t) slappKruka(s, t, p, p.x, p.y); // lerkrukan som bärs ställs ner där bäraren är (steg 10.11.17)
  if (t?.station) { const st = t.station; t.station = undefined; t.stationVikt = undefined; stationKrok.slapp(s, p, st); } // möbeln som bärs ställs på närmaste lediga ruta (steg 16.1.159)
  for (const k of tingOf(s)) if (k.fhus !== undefined && k.hos === p.id) { k.hos = undefined; stallTing(s, k, p.x, p.y); } // fängelsets kruka också; nästa som bär mat dit bär den tillbaka (steg 16.1.155)
  p.task = undefined;
}
// delen av högen a som ska flyttas: samma svar när högen väljs och får sin plats (flyttTill) och när den lyfts (pickUp). Utanför förrådet
// deras del som vill ha in den (villDel). I en familjs kista eller förrådsrum ligger familjens del redan hemma, och på ett varubord
// står företagets del framme (framme i affar.ts): där bärs bara de andras. Det som redan är buret (buren, se flyttTill) står inte framme
function flyttDel(s: State, a: { x: number; y: number; k: string; n: number; ag?: Del; buren?: true }) {
  if (!isStored(s, a.x, a.y)) return villDel(s, a);
  const fa = a.buren ? undefined : besokLager.framme(s).get(key(a.x, a.y));
  const hemma = (o: number) => { if (o === fa) return true; const f = o === BYN ? undefined : agarFamilj(s, { [o]: 1 }, 1); return !!f && arHemma(s, a.k, f, a.x, a.y); };
  const ag: Del = {}; let n = a.n;
  for (const o in a.ag) if (a.ag[o] > 1e-9) { if (hemma(+o)) n -= a.ag[o]; else ag[+o] = a.ag[o]; }
  if (fa === BYN && a.ag && !isTool(a.k)) n = sumOf(ag); // byns del av en hög är det som ingen annan äger; ett ting har en ägare
  return { n, ag, med: (o: number) => !hemma(o) };
}
// platsen för k i förrådet: i en lagerplats eller i ringen runt (undefined = den ryms inte)
const inneSpot = (s: State, k: string, occ: Occ) => zoneSpot(s, k, -Infinity, occ) ?? ringSpot(s, k, occ);
// finns det en sådan plats alls? Samma rutor som i zoneSpot, men vilken som är bäst spelar ingen roll, så den första som går räcker (steg 16.3.652)
function rymsInne(s: State, k: string, occ: Occ) {
  if (baraForvar(k)) return !!inneSpot(s, k, occ);
  for (const z of zonesOf(s)) if (z.ag === undefined && allows(z, k)) for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) {
    if (!stangd(s, occ.get(key(x, y)), x, y, k) && roomIn(s, occ, x, y, k)) return true;
  }
  return !!ringSpot(s, k, occ);
}
// så mycket av bördan borda av slaget k får plats hemma (steg 16.3.593): inne = på rutorna i lagerplatserna (fam: och i familjens förvaring,
// när hela bördan blir dess), bredvid = i ringen runt, som räknas till förrådet så länge byn vill ha in slaget (besideSpot): tills det
// som lagts in når taket (rumInnanTaket). fore = bördorna som läggs före den, var och en för sig som när de läggs (platsFor): en ruta som ligger full av annat byts bara till
// sig av en börda som är stor nog för det, och det som blir ledigt på den fylls av nästa (steg 16.3.645).
// tar = så många av slaget k som det som läggs ut vid ett byte motsvarar för den som frågar: mat som läggs ut för annan mat ger ingen plats till mat
export function platsHemma(s: State, k: string, borda: number, fam: Person[] = [], vems = BYNS, tar?: (ut: Record<string, number>) => number, fore: readonly number[] = []) {
  const occ = lagret(s), zs = zonesOf(s), raknad = new Set<number>(), fria = zs.filter(z => !fastZon(z)), bas = fria.filter(z => allows(z, k)), kvar = rumInnanTaket(s, k, vems);
  const rum = (x: number, y: number) => { const i = key(x, y), a = occ.get(i); if (raknad.has(i) || stangd(s, a, x, y, k) || !roomIn(s, occ, x, y, k)) return 0; raknad.add(i); return rymd(s, x, y, k) - (a?.n ?? 0); };
  // de lediga rutorna en i taget, så att ingen räknar längre än bördorna räcker; led = det som är kvar på rutorna som är framtagna
  const inne = { led: 0, rutor: function* () {
    for (const t of fam.length ? hemForvar(s, fam) : []) yield rum(t.x, t.y);
    for (const z of zs) if (allows(z, k) && (z.ag === undefined || fam.some(q => q.id === z.ag))) for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) yield rum(x, y);
  }() }, ringen = { led: 0, rutor: function* () { for (const z of bas.length ? bas : fria) for (const r of ringTiles(s, z)) if (zoneAt(s, r.x, r.y) < 0) yield rum(r.x, r.y); }() };
  const lagg = (i: typeof inne, n: number) => { while (i.led < n) { const r = i.rutor.next(); if (r.done) break; i.led += r.value; } const v = Math.min(i.led, n); i.led -= v; return v; };
  let byten: BytRuta[] | undefined, lagt = 0, ut = { inne: 0, bredvid: 0 };
  for (const n of [...fore, borda]) {
    let rest = n - lagg(inne, n), bort = 0, b: BytRuta | undefined;
    // när de lediga rutorna är fulla: rutorna slaget får byta till sig, en i taget
    while (rest > 1e-9 && (b = bastByte(byten ??= bytRutor(s, k, egenBild(occ)), k, rest))) {
      const q = b; byten = byten.filter(o => o !== q); if (raknad.has(key(q.x, q.y))) continue;
      const v = Math.min(rest, q.r); rest -= v; inne.led += q.r - v; bort += tar?.(q.ut) ?? 0;
    }
    lagt += n - rest;
    const bredvid = rest > 1e-9 ? lagg(ringen, Math.min(rest, Math.max(0, kvar - lagt))) : 0;
    lagt += bredvid; ut = { inne: Math.max(0, n - rest - bort), bredvid };
  }
  return ut;
}
// delen av högen a som någon vill ha in i förrådet (villHaIn per ägare, steg 16.3.593): av en hög som byn och en rik familj äger tillsammans bärs
// byns del in, och familjens ligger kvar när den har sin del av taket. svar: ett minne per slag och ägare för den som frågar om många högar
function villDel(s: State, a: { k: string; n: number; ag?: Del }, svar = new Map<string, boolean>()) {
  const med = (o: number) => { const q = `${a.k}|${o}`; let v = svar.get(q); if (v === undefined) svar.set(q, v = villHaIn(s, a.k, o === BYN ? BYNS : { by: false, ids: [o] })); return v; };
  const ag: Del = {}; let n = 0, egna = 0;
  for (const o in a.ag) if (+o !== BYN && a.ag[o] > 1e-9) { egna += a.ag[o]; if (med(+o)) { ag[+o] = a.ag[o]; n += a.ag[o]; } }
  if (a.n - egna > 1e-9 && med(BYN)) n += a.n - egna;
  return { n, ag, med };
}
// kommer det som ligger på marken av slaget k, d rutor från lägret, närmare om någon bär in det? Byn vill ha det (förrådsmålen,
// steg 15.1.45), och det finns plats i förrådet (i en lagerplats eller ringen runt). Annars hamnar det ändå på marken utanför, på
// den plats besideSpot ger, och då bärs bara det som kommer tillräckligt mycket närmare lägret där (LAGER.barFullt), mindre ju mer
// det är värt (steg 10.2.44). Svaren räknas en gång per slag (steg 12.1.190). Bärlistan frågar när den räknas, och haulJob igen när
// saken väljs: listan gäller en timme, och har lagret fyllts sedan dess lades saken tillbaka där den låg, om och om igen
// får n av slaget k byta plats med något i lagret (bytPlats)? Rutorna letas upp en gång per slag
function bytProv(s: State, occ: () => Occ) {
  const svar = new Map<string, BytRuta[]>();
  return (k: string, n: number) => { let r = svar.get(k); if (!r) svar.set(k, r = bytRutor(s, k, occ())); return !!bastByte(r, k, n); };
}
const vemsNyckel = (k: string, v: Vems) => `${k}|${v.by ? 1 : 0}|${v.ids.join()}`;
function kommerIn(s: State, occ: () => Occ) {
  const svar = new Map<string, { vill: boolean; ryms?: boolean; vid?: number }>(), byt = bytProv(s, occ);
  return (k: string, d: number, vems: Vems, n: number) => {
    const id = vemsNyckel(k, vems); let q = svar.get(id);
    if (!q) svar.set(id, q = { vill: villHaIn(s, k, vems) });
    if (!q.vill) return false;
    if ((q.ryms ??= rymsInne(s, k, occ())) || byt(k, n)) return true;
    if (q.vid === undefined) { const r = besideSpot(s, k, occ(), undefined, vems); q.vid = utanforByn(s, r.x, r.y); }
    return (d - q.vid) * clamp(grundvarde(k) / LAGER.barVarde, LAGER.barVardeMin, LAGER.barVardeMax) > LAGER.barFullt; // inte tillbaka dit den låg: det frågar flyttTill, med rutan ledig
  };
}
// det ett pågående arbete behöver ligger kvar inom räckhåll från platsen, också i lagret och ringen (steg 16.3.551): andra slag på rutan
// får bäras. pagar fylls i hamtning.ts: arbetsplatsen och slagen arbetet behöver där, om p:s arbete pågår
export const platsKrok = { pagar: (_s: State, _p: Person): { at: { x: number; y: number }; slag: () => string[] } | undefined => undefined };
// platsen arbetet når ifrån (steg 16.3.551): där hen står när hen arbetar, och under hämtningen där hen stod när hen gick
export const arbetsplats = (p: Person, tk: Task): { x: number; y: number } => tk.phase === 'do' ? p : tk.stod ?? tk.site ?? { x: tk.tx, y: tk.ty };
function behovsVidPlats(s: State) {
  type Arbete = { at: { x: number; y: number }; slag: () => string[]; svar?: Set<string> };
  let arbeten: Arbete[] | undefined; // räknas när det frågas, och slagen bara för det som ligger nära
  return (a: { x: number; y: number; k: string }) => (arbeten ??= living(s).flatMap((p): Arbete[] => { const w = platsKrok.pagar(s, p); return w ? [w] : []; })).some(w => iRackvidd(w.at, a) && (w.svar ??= new Set(w.slag())).has(a.k));
}
// ska raden a på bärlistan flyttas nu (steg 16.3.494)? Listan gäller en timme: högen kan ha burits, platsen den skulle till ha fyllts och
// lagrens värde ha ändrats sedan dess. Frågas både när en hög väljs (haulJob) och när den lyfts (barSlag), och svaret är det som
// gäller när den läggs (flyttTill)
function barProv(s: State) {
  const behovs = behovsVidPlats(s);
  // högarna och tingen på marken, per ruta och slag, samlade första gången det frågas
  let pa: Map<string, Stack> | undefined;
  const hog = (a: Bara) => {
    if (!pa) { pa = new Map(); for (const q of [...stacksOf(s), ...tingOf(s).filter(t => ligger(t) && !iElden(s, t) && !branns(s, t) /* krukan som står i elden bärs inte bort, vare sig den kokar, smälter snö eller bränns (steg 16.3.211 och 16.3.294) */).map(asStack)]) { const i = `${q.x},${q.y},${q.k}`; if (!pa.has(i)) pa.set(i, q); } }
    return pa.get(`${a.x},${a.y},${a.k}`);
  };
  let occ: Occ | undefined;
  const plats = new Map<string, boolean>(), harPlats = (k: string, min: number) => { // en gång per slag och värde: finns ingen plats frågas inte flyttTill
    const q = `${k}|${min}`;
    if (!plats.has(q)) plats.set(q, !!zoneSpot(s, k, min, occ ??= occupancy(s)));
    return plats.get(q)!;
  };
  // platsens värde nu, räknat som när bördan läggs (backSpot): hur ofta slaget hämtas ändras under timmen, och med värdet från när
  // listan räknades lyftes samma hög och lades tillbaka om och om igen
  const grans = flyttGrans(s, () => occ ??= occupancy(s)), minNu = (a: Bara) => a.min === -Infinity ? a.min : grans(a);
  let kommer: ReturnType<typeof kommerIn> | undefined;
  const byt = bytProv(s, () => occ ??= occupancy(s));
  return (a: Bara) => {
    if (!garAttNa(s, a.x, a.y) // inte det som ingen når
      || blocked(s, a.x, a.y) // det som ligger i vattnet eller i en vägg når ingen
      || behovs(a)) return false; // ett arbete som pågår där behöver det (steg 16.3.551)
    const h = hog(a);
    if (!h) return false; // det har burits sedan listan räknades
    const egen = h.id === undefined ? h.ag : undefined; // ägarna följer med en hög i bördan (t.ag); ett redskap har sin ägare på sig
    if (a.hem ? !egen : a.ute ? !(kommer ??= kommerIn(s, () => occ ??= occupancy(s)))(a.k, a.d, vemsAv(h.n, egen), h.n) : !harPlats(a.k, minNu(a)) && !(bredvidLagret(s, a.x, a.y) && byt(a.k, h.n))) return false;
    return !!flyttTill(s, { x: a.x, y: a.y, k: a.k, ag: egen, n: h.n }, occ ??= occupancy(s));
  };
}
// slagen på rutan som ska flyttas: bara de lyfts (pickUp), och det som ligger bäst där det ligger får ligga kvar (steg 16.3.494)
export function barSlag(s: State, x: number, y: number) {
  const prov = barProv(s), slag = new Set(barLista(s).l.filter(a => a.x === x && a.y === y && prov(a)).map(a => a.k));
  if (s.flodHot && flodHotad(s, key(x, y))) for (const a of stacksOf(s)) if (a.x === x && a.y === y && isFood(a.k)) slag.add(a.k); // maten som bärs undan vattnet (flodUndan)
  return slag;
}
// stackar som någon borde bära: saker på marken långt bort, saker bredvid lagret när det finns plats i det, saker i
// fel lagerplats och saker som kan flyttas till en viktigare lagerplats. near = bara inom så många rutor från elden,
// baraMat = maten först (när byn svälter, steg 2.12.3), duger = bara det som duger åt den som frågar (maten ute åt den som svälter)
export function haulJob(s: State, near?: number, baraMat = false, duger?: (a: Bara) => boolean) {
  placeTools(s);
  const taken = paVagAttBara(s), vidArbete = tillArbete(s);
  const prov = barProv(s), ok = (a: Bara) => !(taken.has(key(a.x, a.y)) || near !== undefined && a.d > near || duger && !duger(a) || vidArbete(a)) && prov(a);
  const lista = barLista(s);
  if (!baraMat && lista.sorterad) { // listan i poängens ordning (lika poäng i listans ordning): den första som går att bära är den bästa
    for (const a of lista.sorterad) { if (!(a.sc < Infinity)) break; if (ok(a)) return { x: a.x + 0.5, y: a.y + 0.5, why: a.why, k: a.k }; }
    return undefined;
  }
  let best: { x: number; y: number; why: string; k: string } | undefined, bs = Infinity;
  for (const a of lista.l) {
    const sc = a.sc + (baraMat && !isFood(a.k) ? LAGER.svaltOmvag : 0); // vid svält bärs maten först (steg 10.2.6)
    if (sc >= bs || !ok(a)) continue;
    bs = sc; best = { x: a.x + 0.5, y: a.y + 0.5, why: a.why, k: a.k };
  }
  return best;
}
interface Hog { x: number; y: number; k: string }
const vidPunkt = (a: Hog, v: { x: number; y: number }) => Math.hypot(a.x + 0.5 - v.x, a.y + 0.5 - v.y) <= LAGER.rackvidd + 0.5;
// det som bärs till ett arbete i flera vändor läggs vid platsen (hamtning.ts, steg 11.1.77): det hör till arbetet och bärs
// inte in medan det pågår
function tillArbete(s: State) {
  const arbeten = living(s).flatMap(p => { const t = p.task; return t && (t.hamtad || t.vanda || t.site) ? [arbetsplats(p, t)] : []; });
  return (a: Hog) => arbeten.some(w => iRackvidd(w, a)) && !isStored(s, a.x, a.y);
}
// det som lagts vid ett bygge som pågår hör till bygget (steg 15.1.43): det slag den påbörjade stationen ännu väntar på bärs inte in
function tillBygge(s: State) {
  const byggen = stationerOf(s).filter(t => !isKlar(t)).map(t => ({ v: vidStation(t), av: nastaAv(t.k, t) })).filter(b => Object.keys(b.av).length);
  return (a: Hog) => byggen.length > 0 && !isStored(s, a.x, a.y) && byggen.some(b => (b.av[a.k] ?? 0) > 0 && vidPunkt(a, b.v));
}
// det som ligger utanför förrådet och ska bäras in, per slag (steg 16.3.578): det byn vill ha in (villHaIn) och har plats för (inneSpot, eller bytPlats)
// och som går att nå (garAttNa, och inte i sjön eller i en vägg), utom det som hör till ett arbete eller ett bygge och det en jägare är på väg att hämta (kastHamtar, som räknas hos hen)
// Svaret sparas över slagen (steg 16.3.652) och är samma objekt så länge det gäller: det räknas om när förrådet, det som går att nå, bygget eller arbetena
// ändras (attNyckel) och, för förrådsmålen som följer förbrukningen, varje ny minut
const attSparat = new WeakMap<State, { nyckel: string; sum: Summa; m: Map<string, Record<string, number>> }>(); // m: ett svar för varje läge frågan ställs i (laget)
export function attBaraIn(s: State): Record<string, number> {
  return iFraga(s, 'attBaraIn', () => {
    const l = laget(s); if (l === undefined) return attBaraInNu(s);
    const sum = narSumma(s), nyckel = attNyckel(s); let c = attSparat.get(s); if (!c || c.sum !== sum || c.nyckel !== nyckel) attSparat.set(s, c = { nyckel, sum, m: new Map() });
    const f = c.m.get(l); if (f) return fragaKoll('attBaraIn', f, () => attBaraInNu(s), true);
    const v = attBaraInNu(s); c.m.set(l, v);
    return v;
  });
}
const platsText = (a: { x: number; y: number }) => `${a.x},${a.y}`;
// det svaret räknas av utöver stackarna: platserna där någon arbetar och det arbetet behöver där (tillArbete, behovsVidPlats), och det en jägare ska hämta
function attNyckel(s: State) {
  const folk = living(s); let n = platsNyckel(s);
  for (const p of folk) {
    const t = p.task; if (!t) continue;
    if (platsKrok.pagar(s, p)) { n += `|${p.id} ${t.act} ${t.phase} ${platsText(arbetsplats(p, t))}`; for (const k in t.items) n += ` ${k}${t.items[k]}`; }
    else if (t.hamtad || t.vanda || t.site) n += `|${platsText(arbetsplats(p, t))}`;
    for (const h of kastHamtar(t)) n += `|${h.k}${h.n} ${platsText(h)}`;
  }
  return n;
}
// det i lagret, bygget och målen som avgör vad byn vill ha in och har plats för
const platsNyckel = (s: State) => `${lagerVersion(s)} ${s.byggV ?? 0} ${s.delning?.andel ?? 1} ${living(s).length} ${Math.floor(s.now / MIN)}`;
// vad förrådet har plats för och vill ha, per slag: samma svar vem som än arbetar var, så det räknas om bara när platsNyckel eller stackarna ändrats
interface Mottar { ryms: (k: string) => boolean; byt: (k: string, n: number) => boolean; svar: Map<string, boolean> }
const mottar = new WeakMap<State, { nyckel: string; sum: Summa; m: Map<string, Mottar> }>(); // m: som i attSparat
function mottarNu(s: State, sum: Summa): Mottar {
  const l = laget(s), nyckel = platsNyckel(s); let c = mottar.get(s); if (!c || c.sum !== sum || c.nyckel !== nyckel) mottar.set(s, c = { nyckel, sum, m: new Map() });
  const f = l === undefined ? undefined : c.m.get(l); if (f) return f;
  const vill = new Map<string, boolean>(); let occ: Occ | undefined; const lager = () => occ ??= occupancy(s);
  const m: Mottar = { svar: new Map(), byt: bytProv(s, lager), ryms: k => { let v = vill.get(k); if (v === undefined) vill.set(k, v = rymsInne(s, k, lager())); return v; } };
  if (l !== undefined && !FRAGEKOLL.pa) c.m.set(l, m); // vakten räknar om från början
  return m;
}
const attBaraInNu = (s: State) => medFragor(s, () => raknaAttBaraIn(s));
function raknaAttBaraIn(s: State): Record<string, number> {
  const ut: Record<string, number> = {}, sum = narSumma(s), ute = sum.ute; if (!ute.length) return ut;
  const vidArbete = tillArbete(s), behovs = behovsVidPlats(s), vidBygge = tillBygge(s), { ryms, byt, svar } = mottarNu(s, sum);
  const hamtas = living(s).flatMap(p => p.task ? kastHamtar(p.task) : []);
  for (const a of ute) {
    if (!garAttNa(s, a.x, a.y) || blocked(s, a.x, a.y) || vidArbete(a) || behovs(a) || vidBygge(a) || !ryms(a.k) && !byt(a.k, a.n)) continue;
    const n = Math.min(villDel(s, a, svar).n, a.n - hamtas.reduce((m, h) => h.k === a.k && h.x === a.x && h.y === a.y ? m + h.n : m, 0));
    if (n > 0) ut[a.k] = (ut[a.k] ?? 0) + n;
  }
  return ut;
}
// högarna jägaren ska hämta efter kastet: det fällda djuret och stenen (redskapen är ting och räknas inte här)
export const kastHamtar = (t: Task) => t.kast?.hamta.filter(h => h.ting === undefined) ?? [];
// bärlistan (steg 6.2.21): det som borde bäras och varför, med poängen (avståndet från byn och tillägget för slaget av
// bärande). Den räknas en gång i timmen och när något byggs, så att alla som väljer att bära (och alla lägen) frågar samma
// lista; haulJob tar bort det som någon redan är på väg till och det som burits sedan dess
interface Bara { x: number; y: number; k: string; d: number; sc: number; why: string; min?: number; ute?: true; hem?: true } // min: det flyttas till en lagerplats med högre prioritet än så (−Infinity: vilken som helst)
// sorterad: samma lista i poängens ordning (stabilt, så att lika poäng står i listans ordning), om ingen poäng är NaN
const barCache = fragMinne<{ key: string; l: Bara[]; sorterad?: Bara[] }>();
// bärlistan i överlämningen (steg 12.1.248, timminne.ts): den räknades när den först frågades i timmen, och arbetaren som börjar
// mitt i timmen ska bära efter samma lista som sidan. Poängen kan vara oändlig, som JSON inte rymmer: den skrivs som text
const talUt = (v: number) => Number.isFinite(v) ? v : String(v), talIn = (v: number | string) => typeof v === 'string' ? Number(v) : v;
TIMMINNEN.barLista = {
  ut: s => { const c = barCache.get(s); return c && { key: c.key, s: !!c.sorterad, l: c.l.map(a => ({ ...a, sc: talUt(a.sc), d: talUt(a.d), ...(a.min !== undefined ? { min: talUt(a.min) } : {}) })) }; },
  in: (s, v) => {
    const o = v as { key: string; s: boolean; l: (Omit<Bara, 'sc' | 'd' | 'min'> & { sc: number | string; d: number | string; min?: number | string })[] };
    const l: Bara[] = o.l.map(({ min, ...a }) => ({ ...a, sc: talIn(a.sc), d: talIn(a.d), ...(min !== undefined ? { min: talIn(min) } : {}) }));
    barCache.set(s, { key: o.key, l, ...(o.s ? { sorterad: [...l].sort((a, b) => a.sc - b.sc) } : {}) });
  },
};
function barLista(s: State) {
  const key = `${Math.floor(s.now / HOUR)}:${s.byggV ?? 0}:${zonesOf(s).length}`, c = barCache.get(s);
  if (c && c.key === key) return c;
  const zs = zonesOf(s), occ = occupancy(s), l: Bara[] = [];
  // zoneSpot frågas för varje stack, men svaret beror bara på slaget och prioriteten: en gång per par räcker
  const plats = new Map<string, ReturnType<typeof zoneSpot>>(), spot = (k: string, prio: number) => {
    const q = `${k}|${prio}`;
    if (!plats.has(q)) plats.set(q, zoneSpot(s, k, prio, occ));
    return plats.get(q);
  };
  const kommer = kommerIn(s, () => occ), byt = bytProv(s, () => occ), grans = flyttGrans(s, () => occ);
  const framme = besokLager.framme(s);
  const vidBygge = tillBygge(s);
  const hemma = new Map<number, number>(); for (const t of stationerOf(s)) if (hemForvarRuta(t)) hemma.set(t.y * W + t.x, t.ag!); // kistorna och ägarna
  const hemPlats = new Map<string, ReturnType<typeof hemSpot>>();
  for (const a of things(s)) {
    if (vidBygge(a)) continue;
    const fam = a.ag ? agarFamilj(s, a.ag, a.n) : undefined;
    const iKista = hemma.get(a.y * W + a.x);
    if (fam && arHemma(s, a.k, fam, a.x, a.y)) continue; // familjens saker i familjens kista eller förrådsrum ligger hemma (steg 16.1.174)
    const fa = framme.size ? framme.get(a.y * W + a.x) : undefined;
    // ägarens varor på varubordet står kvar (steg 14.1.8). Äger fler högen bärs bara de andras del (flyttDel), när den är minst en hel sak
    if (fa !== undefined && (a.id !== undefined ? (a.ag ? a.ag[fa] : fa === BYN) : helt(a.n - arAgd(a, fa)) < 1)) continue;
    // en hög i byns lager som en familj äger helt bärs hem, om vägen dit sparas. Redskapen och kläderna (a.id) tar kistan själv in
    // så länge de ryms där (kistorna i stationer.ts, STATION.kistaTing): ryms de inte ligger de kvar i lagret
    if (fam && a.id === undefined && iKista === undefined && isStored(s, a.x, a.y)) {
      const q = `${a.k}|${fam[0].id}`;
      if (!hemPlats.has(q)) hemPlats.set(q, hemSpot(s, a.k, a.ag!, a.n, occ));
      const hp = hemPlats.get(q);
      if (hp) {
        const sparad = Math.max(...fam.map(p => { const b = bedTile(s, p); return b === undefined ? 0 : Math.hypot(a.x - b % W, a.y - Math.floor(b / W)) - Math.hypot(hp.x - b % W, hp.y - Math.floor(b / W)); }));
        if (sparad > 0) { l.push({ x: a.x, y: a.y, k: a.k, d: utanforByn(s, a.x, a.y), sc: LAGER.barHem - sparad, why: `Bär hem ${sakNamn(a.k).toLowerCase()} till ägarens kista`, hem: true }); continue; }
      }
    }
    const d = utanforByn(s, a.x, a.y); // nära lägret: elden eller någon lagerplats
    const zi = zoneAt(s, a.x, a.y);
    let why: string | undefined, sc = d, min: number | undefined;
    // det som är över förrådets tak bärs inte in (steg 15.1.45): målen frågas, för alla saker, innan något bärs in
    if (!isStored(s, a.x, a.y)) { if (kommer(a.k, d, vemsAv(a.n, a.id === undefined ? a.ag : undefined), a.n)) why = 'Det ligger saker på marken som ska in i lagret'; }
    else if (zi < 0) { if (spot(a.k, -Infinity)) { why = 'Det ligger saker bredvid lagret och nu finns det plats'; sc += LAGER.barBredvid; min = -Infinity; } else if (bredvidLagret(s, a.x, a.y) && byt(a.k, a.n)) { why = `Byter plats: ${sakNamn(a.k).toLowerCase()} behöver lagerplatsen mer än det som ligger där`; sc += LAGER.barBredvid; min = -Infinity; } }
    else if (!allows(zs[zi], a.k)) { if (spot(a.k, -Infinity)) { const till = zs.find(z => allows(z, a.k)); why = `Sorterar: flyttar ${sakNamn(a.k).toLowerCase()} till ${till ? lagerIMening(till) : 'rätt lager'}`; sc += LAGER.barSortera; min = -Infinity; } }
    else { const mv = grans(a); if (spot(a.k, mv)) { why = oftaHamtas(s, a.k) < 0 ? 'Flyttar det som hämtas sällan längre ut' : 'Flyttar saker till ett lager närmare elden'; sc += LAGER.barNarmare; min = mv; } }
    if (why) l.push({ x: a.x, y: a.y, k: a.k, d, sc, why, ...(min !== undefined ? { min } : { ute: true as const }) });
  }
  const ut = { key, l, ...(l.some(a => Number.isNaN(a.sc)) ? {} : { sorterad: [...l].sort((a, b) => a.sc - b.sc) }) };
  barCache.set(s, ut);
  return ut;
}
// medan vattnet stiger (steg 3.8.7, flod.ts): maten på en lagerplats som vattnet kan nå (flodHotad i sjo.ts), närmast lägret
// först. Den bärs till en plats som vattnet inte når (roomIn). Det som ligger i en kista eller på en hylla klarar sig
export function flodUndan(s: State) {
  if (!s.flodHot) return undefined;
  const taken = paVagAttBara(s);
  let best: { x: number; y: number; why: string } | undefined, bs = Infinity;
  for (const a of things(s)) {
    const i = key(a.x, a.y);
    if (!isFood(a.k) || !flodHotad(s, i) || taken.has(i) || forvarAt(s, a.x, a.y) || !garAttNa(s, a.x, a.y)) continue; // bara det man når
    const d = utanforByn(s, a.x, a.y);
    if (d < bs) { bs = d; best = { x: a.x + 0.5, y: a.y + 0.5, why: 'Vattnet stiger: bär undan maten' }; }
  }
  return best;
}
// plocka upp så mycket som ryms i händerna (ryms, i utrustning.ts: varje hand ett slag) av stackarna på rutan.
// Ägarna följer med i bördan, lika mycket av varjes del. slag: bara de slagen (barSlag)
export function pickUp(s: State, p: Person, t: Task, ryms: (b: Record<string, number>) => boolean, slag?: Set<string>) {
  const x = Math.floor(t.tx), y = Math.floor(t.ty);
  const inne = isStored(s, x, y); if (inne) t.urForradet = true;
  for (const g of stacksOf(s)) {
    if (g.x !== x || g.y !== y || slag && !slag.has(g.k)) continue;
    const b = bordSlag(t), had0 = b[g.k] ?? 0, w = viktOf(g.k);
    // den som flyttar tar bara den del som ska flyttas (flyttDel), men all mat där vattnet stiger (flodUndan)
    const vill = slag && !(s.flodHot && isFood(g.k) && flodHotad(s, key(x, y))) ? flyttDel(s, g) : undefined, finns = helt(vill ? vill.n : g.n);
    let v = 0; // hela saker (steg 2.10.7), så många som ryms
    while (v < finns && ryms({ ...b, [g.k]: had0 + (v + 1) * w })) v++;
    if (vill && finns > v) (t.kvarDar ??= {})[g.k] = finns - v; // resten av högen avgör också om den får byta plats i lagret (flyttTill)
    const f = g.n > 0 ? v / g.n : 1;
    const had = t.items?.[g.k] ?? 0;
    if (g.dold) { const d = DOLD_I[g.k], m = f >= 1 ? g.dold : helt(g.dold * f); if (m > 0) { (t.items ??= {})[d] = (t.items[d] ?? 0) + m; g.dold -= m; } }
    if (v > 0) {
      if (g.k === 'ved') vedIBordan(t, had, v, g.blot ? v : 0); // blöt ved är blöt i bördan också (steg 12.1.55)
      (t.items ??= {})[g.k] = had + v;
      (t.cond ??= {})[g.k] = ((t.cond[g.k] ?? 1) * had + g.c * v) / (had + v);
      const m = minska(s, g, v, vill?.med);
      if (Object.keys(m).length) { const ag = (t.ag ??= {})[g.k] ??= {}; for (const o in m) if (m[o] > 0) ag[+o] = (ag[+o] ?? 0) + m[o]; }
    }
  }
  // redskapen på rutan tas med, hur full bördan än är
  for (const g of lying(s)) if (g.x === x && g.y === y && (!slag || slag.has(g.k))) { g.x = g.y = undefined; g.lass = p.id; (t.ting ??= []).push(g.id); }
  tidy(s);
}
import { clamp } from './slump';
import { grundvarde } from './varde';
import { bitarPerPortion } from './redskap';
import { ageIndex } from './tid';
import { angAt } from './slatter';
import { tjarFaktor } from './tjarlatt';
import { isKost } from './is';
import { nasVid } from './nabar';
import { arBuske } from './buskar'; // sist: fynd.ts lägger sina rader i buskar.ts när den läses in, och laddas annars före den
