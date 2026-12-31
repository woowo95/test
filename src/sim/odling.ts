import { alltAv, RECEPT } from './recept';
import { iHageRuta } from './hagruta';
import { notis } from './notiser';
import { stubbeOn } from './stubbar';
import { arBuske, tabortBuske } from './buskar';
import { OMRADE_DELAR, bynsAvstand, bynsMitt, iByn, omrade, utanforByn } from './omrade';
import { ALDER, ageOf, alive, count, familjOf, forstaGang, gjort, living, log, ova, stat, vuxnaOf, byId, isParent, BEDRIFT, minnasFor } from './folk';
import { FYND, richness, takeFrom, rikNu } from './fynd';
import { kunnighet, rivalFlit } from './ekonomi';
import { DAY, H, HOUR, HOUR_S, MIN, Person, SEC, State, T, Task, W, inMap, fragMinne } from './typer';
import { balans } from './balans';
import { chansTid, clamp, rnd } from './slump';
import { getMap, hash } from './karta';
import { groundOf } from './mark';
import { FOREST, VAG } from './vag';
import { knows, tankePa, teknikBruk } from './teknik';
import { bynsDel, egnaMatDygn, familjMatDygn, getable, payable, takeMaterial } from './behov';
import { utsadeKrok } from './ratter';
import { nyttVarubruk } from './varubruk';
import { ledigaRedskap, ledigtTing, nTools, slitTing, tingOf, wearTool } from './agande';
import { FORDON, FORDON_TAL, fordonI, lediga } from './fordon';
import { tamEg } from './tamdjur';
import { SAKER, isFood } from './saker';
import { PLATS } from './plats';
import { ledig, stationerOf, storlekAv, upptagna } from './stationer';
import { amountOf, enPerRuta, gain, iHelaForradet, ownsAmount } from './lager';
import { temperature, vaxtFaktor } from './vader';
import { TORKA } from './torka';
import { TILLVERKA } from './tillverka';
import { iVattnetNu } from './sjo';
import { dygnTillIstid, isLight } from './tid';
import { tecken, troOf } from './religion';
import { forstaSkorden } from './kyrka';
import { BIN, pollinerad } from './bin';

// ---------- odling (steg 2.10.2–) ----------
// Vilda grödor växer på kartan som andra växter: vild rova på ängarna och vilda ärter i skogsbrynet (registret VILDA, lager i
// FYND i fynd.ts). Den som samlar där de växer plockar frön till grödan (rovfrön och ärtfrön i saker.ts, steg 3.10.23.8) och tar
// med sig dem tills byn har så många den vill ha, och får lite mat på köpet (små rötter och ärtor). Fröna kan inte ätas. Bara
// den som plockar vilda frön kommer på tekniken Odling (raden odling i teknik.ts, `nar`),
// och fortare ju fler byn plockat (statistiken vildgrodor, `okar`); det räknas också när byn redan har nog (steg 2.10.11).
//
// Fälten (steg 2.10.3, 2.10.13, 3.10.23): den som kan odla och har frön till ett minsta fält röjer ett fält på jord utanför
// byn, där inga stora träd står: gräs, buskar och ungskog tas bort. Fältet har ingen fast storlek: ägaren gör det så stort
// som familjen behöver (ODLING.rutorPerMun per person) och hen har frön till, i rader från lägret och utåt. Bredden slås fram
// för varje fält (bredder), så att fälten får olika form med sidorna sidaMin–sidaMax rutor. Sedan
// grävs jorden upp, fortare med benspaden, och fröna sås. Man röjer, gräver, sår och skördar en ruta i taget, men gör klart
// hela fältet i ett steg innan nästa börjar; varje ruta tar kort tid, så att en stor by kan ha stora fält. Grödan (GRODOR)
// växer när det är varmt nog, och frost dödar den: mest tål rovorna. Istiden har ingen egen regel (steg 16.3.198). Den mogna grödan skördas av den
// som äger fältet, och det går före förbättringar i valet (val.ts), för den blir övermogen och ruttnar om den står för länge.
// Skörden är mat och nya frön; sedan växer fältet om ägaren behöver och har frön till fler rutor, och jorden grävs upp igen.
// Bara en person sköter ett fält och äger både fältet och skörden (ägandet, beslut), och en familj har ett fält; dör hen
// eller flyttar tar en annan som kan odla över det. Ett fält där ingen arbetat på länge och där inget växer blir gräs igen.
// Arbetet är projektet 'falt' (projekt.ts), handlingen 'odla' med steget som task.tool.
// Under torkan vissnar grödan om ägaren inte vattnar den med vattensäcken (steg 3.8.2, torst.ts). Bördighet och fukt kommer i steg 8.3.1, kompost och fler grödor i 8.3.2.
//
// Ur den långa kodkartan (steg 16.1.47):
// Balanstalen i blocket `ODLING`. Jordens bördighet (`s.bord`, JORD) och fukten per ruta (steg 9.7.2–9.7.4,
// `borjaVattna` från torst.ts, `vattnaSteg`), färdigheten Odling (9.7.7), grödornas krav (`kravFaktor`), de fleråriga (jordgubbar,
// äppelträd, hassel), staketet (`s.staket`, STAKET), skadedjuren och fågelskrämman (`s.skramma`, SKADEDJUR) och
// växtsjukdomen (VAXTSJUK) står här; örterna i krukor i kruka.ts (`stepOrtKrukor`). Scenarierna `rutan`, `jord`, `fukt`,
// `vattning`, `odlare`, `grodor`, `flerarig`, `staket`, `skadedjur`, `vaxtsjuk`, `trad`, `rollekavild`, `ortkruka`. De
// vilda grödorna är lagren `vildrova` (vild rova, fläckar på ängarna, i högt och kort gräs; hette `vildkorn` före steg 3.10.23.8, lagren
// sparas efter plats i `UTTAG_IDS`) och `arter` (vilda ärter i skogsbrynet: gräs eller ungskog intill skog,
// `intillSkog`) i FYND i fynd.ts. Registret `VILDA` säger vilken gröda i `GRODOR` var och en ger frön till (`rovfron`
// eller `artfron`, `GRODOR[g].fro`) och maten man får (`rotter` och `arter`); inget i istiden. Statistiken `vildgrodor`
// (allt som samlats av dem) gör att tekniken `odling` (omr samla, material frön) kommer fortare: fältet `okar` i en rad
// i TEKNIK (teknik.ts) delar tiden med stat / per, högst `TEKTAL.okarMax`. Scenariot `odling`. Fälten ligger utanför byn
// (steg 3.10.14, 6.2.4): `byGrans(s)` (cachad per område) ger `nara`, rutorna närmare än `faltStig` + 1 från byns delar
// och alla stationer (också utkantens). `rutaFri` kräver att en ny eller växande ruta ligger utanför (`utanfor`: inte i
// `nara` och inte i byns område), och fältets mitt högst `faltTill` (25) rutor utanför byns område; bäst är platsen
// närmast området, där varje vuxet träd räknas som `skogKost` (8) rutor längre bort, så att en glänta eller äng en bit
// bort väljs före skog nära byn (steg 6.2.9; scenariot `faltglanta`), och varje buske
// som `buskKost` (0,3; scenariot `faltbuske`). Latrinen ligger helst `STATION.latrinMal` rutor
// från byns område. Handlingen `odla` (handlingar.ts, `startsOnArrival`): `startOdla` (paborjat.ts) skapar fältet eller
// tar fröna, `workOdla`/`finishOdla` (MEDAN/KLAR i steg.ts). `faltNu` (val.ts, day): skörden går före förbättringar, och
// den som börjat på sitt fält arbetar vidare när ingen fara går före. Fröna (saker.ts) har `haller` som maten, så att de
// nästan inte förstörs i kylan och klarar istiden. `stepOdling` (varje timme): växer över `vaxGrad` grader, frost
// (`frost` i GRODOR) och röta (`overDygn` + `ruttDygn`) gör att fältet ska sås igen, och ett fält som
// ingen rört på `grasDygn` blir gräs. `usable` i lager.ts lägger inget lager på ett fält. Scenariot `falt`, vakten i
// kor.ts
export const ODLING = balans('odling', {
  villPer: 6, // byn vill ha så mycket av en gröda per invånare; mindre gör grödan mer värd att så (grodorNu)
  projektVikt: 1, // en gröda vars skörd projekten saknar (också längre fram i kedjan: rått lin, lin, tråd, lintyg) är värd 1 + så här mycket gånger den bristen att så (steg 12.1.20)
  froPlock: 0.75, // chansen per plock att hitta ett frö på en mycket rik plats, gånger kunnigheten (steg 16.3.262)
  froTank: 200, // så många sekunders tankar på odling ger varje plock där vilda grödor växer (steg 2.10.11)
  froUttag: 0.1, // varje frö tar så här mycket ur platsen
  froLeta: 0.3, // man går till en ruta och plockar vilda frön där (raden fron i val.ts) när en gröda vars frön fattas växer minst så här rikt, räknat mot den rikaste orörda rutan i den här årstiden (steg 2.10.11, 16.3.262)
  vildMat: 0.25, // chansen att lite mat följer med ett plockat frö (VILDA mat, steg 3.10.23.8), bara när fröna tas med: mindre än bären
  // fälten (steg 2.10.3, 2.10.13, 3.10.23)
  rutorPerMun: 5, // (äldre) rutor per person; sedan steg 9.7.1 räknas fältets storlek ur förrådsmålen (faltBehov)
  faltForrad: 3.5, // fältet ska ge så här många gånger familjens förrådsmål för mat per skörd (steg 9.7.1) ...
  rutaMat: 3, // ... med så här mycket mat per ruta
  flerAter: 0.4, // en flerårig gröda börjar växa igen härifrån efter skörden (steg 9.7.9)
  skillFart: 20, // färdigheten Odling gör arbetet 1 + odling / skillFart gånger så snabbt (steg 9.7.7) ...
  skillSkord: 40, // ... och skörden 1 + odling / skillSkord gånger så stor ...
  skillOvning: 0.15, // ... och växer så här mycket per arbetad timme på fältet
  pMogen: 5, pRoja: 2, pBereda: 2, pSa: 3, pAvst: 0.05, // poängen för arbetet på en ruta (steg 9.7.1), minus så mycket per ruta bort
  faltMin: 16, faltMax: 64, // ... men minst och högst så här många (2 och 200 före steg 3.10.23); ett nytt fält läggs först när ägaren har frön till faltMin rutor
  sidaMin: 3, sidaMax: 12, // fältets bredd och antalet rader när det har alla rutor det ska ha (steg 3.10.23.2; högst 10 brett före)
  faltStig: 3, // fältet ligger utanför byns område och så många rutor från allt som står, med plats för en stig (steg 3.10.14) ...
  faltTill: 25, // ... och dess första rad högst så här många rutor utanför byns område (omrade.ts, steg 6.2.4; 8 före steg 6.2.9)
  skogKost: 8, // ett vuxet träd på platsen räknas som så många rutor längre bort: det fälls först (steg 3.6.9). Så väljer byn en glänta eller äng en bit bort före skog nära byn (steg 6.2.9; 2 före)
  buskKost: 0.3, // en buske på platsen räknas som så många rutor längre bort, ungefär som en ruta ungskog: den är borta för gott när rutan röjs, och byn mister bären och grenarna den ger (steg 16.3.279)
  // arbetet per ruta är kort, så att fälten kan bli stora (Björn efter v107, steg 2.10.13; kortare i steg 3.10.23.4)
  rojaMin: 3, // minuters arbete per ruta att röja gräs, buskar och ungskog (5 före steg 3.10.23)
  beredaMin: 4, // minuters arbete per ruta att gräva upp jorden för hand (8 före steg 3.10.23) ...
  beredaSpade: 4 / 1.5, // ... så här många gånger fortare med benspaden: 1,5 minuter (3,2 före steg 3.10.23) ...
  spadeSlit: 0.0125, // ... som slits så här mycket per ruta
  rojaSkara: 1.5, // röjningen av gräs och buskar går så här många gånger fortare med skäran (steg 13.9.13) ...
  rojaLie: 4.5, // ... och med lien från smedjan, som slår tre gånger så fort som skäran ...
  rojaSlit: 0.01, // ... och redskapet slits så här mycket per ruta
  beredaHacka: 6, // med järnhackan från smedjan så här många gånger fortare: 0,67 minuter per ruta (steg 13.7.1) ...
  hackaSlit: 0.5, // ... och den slits så här stor del av spadens slitage per ruta
  saMin: 1, // minuters arbete per ruta att så (2 före steg 3.10.23)
  froPerRuta: 1, // frön som sås per ruta (2 före steg 3.10.23.3)
  skordaMin: 2, // minuters arbete per ruta att skörda (3 före steg 3.10.23)
  vattnaMin: 1.5, // minuters arbete per ruta att vattna, när vattnet är framme vid fältet (steg 16.3.199)
  godslaMin: 1.5, // minuters arbete per ruta att lägga på komposten, utöver att gräva upp jorden (steg 16.3.199)
  pass: 90, // man arbetar på fältet högst så här många minuter åt gången
  vaxGrad: 4, // grödan växer bara när det är varmare än så här många grader
  overDygn: 1, // en mogen gröda står så här många dygn innan den börjar bli övermogen ...
  ruttDygn: 1.5, // ... och har sedan ruttnat helt efter så här många dygn till (skörden minskar under tiden)
  grasDygn: 3, // ett fält där ingen arbetat på så här många dygn och där inget växer blir gräs igen
  // på hösten blir nätterna kalla, och grödan hinner inte mogna innan frosten tar den (steg 2.12.2):
  // en gröda sås bara om den hinner mogna med några dygn tillgodo före istiden, fler ju mindre frost den tål (steg 10.2.44):
  // margBas dygn för den som tål margRef grader, och margFrost dygn till för varje grad mindre, minst margMin
  margBas: 3, margRef: -6, margFrost: 1, margMin: 1,
  // talen som stod lösa (kodgenomgången 3.10.25), med samma värden
  vildAvst: 8, // platsen för vilda frön är värd hälften så här många rutor från byn
});

// grödorna (steg 2.10.3): sak = det som skördas (saker.ts), fro = fröna den sås med, dygn = hur länge den växer innan den är
// mogen, perRuta = skörden per ruta, fron = frön tillbaka per ruta i snitt (rovorna äts hela, så de ger få; varje ruta ger hela
// frön, froTillbaka), frost = den dör när det blir kallare än så här
export interface GrodaDef { namn: string; sak: string; fro: string; dygn: number; perRuta: number; fron: number; frost: number; tek?: string; fukt: number; bord?: number; varm?: [number, number]; flerarig?: true; bf: string /* bestämd form, för loggen (steg 16.1.96) */; ater?: number; plats?: 'falt' | 'kruka' | 'lada'; blom?: number; drag?: number } // drag = hur mycket grödan blommar för bina (steg 10.10.14) // blom = så många dygn den blommar efter att den vuxit upp, sedan vissnar den och kommer igen; den skördas inte (steg 10.7.3) // plats = var grödan odlas (steg 9.7.16): på fältet (utan värde), i en lerkruka eller i en blomlåda vid huset // ater = hur långt den fleråriga börjar växa igen efter skörden (annars ODLING.flerAter) // flerarig = skördas flera gånger och vilar under istiden (steg 9.7.9) // fukt = den fukt grödan växer bäst i (steg 9.7.3); bord = bördigheten den behöver för att växa alls, varm = temperaturerna den växer bäst i (steg 9.7.8) // tek = tekniken som krävs utöver odlingen
export const GRODOR = {
  rovor: { namn: 'Rovor', bf: 'rovorna', sak: 'rovor', fro: 'rovfron', dygn: 3, perRuta: 3, fron: 1.5, frost: -6, fukt: 0.45 }, // snabba och härdiga; 1 eller 2 frön per ruta (steg 3.10.23.3); dygn 2 och perRuta 5 före steg 3.10.23.5; frost -3 före steg 2.12.2
  // ärterna har kornets tal och plats (steg 3.10.23.8; korn kommer tillbaka som säd från handlarna i steg 11.4.2)
  lin: { namn: 'Lin', bf: 'linet', sak: 'ratlin', fro: 'linfron', dygn: 3, perRuta: 2, fron: 1.5, frost: -3, fukt: 0.6, tek: 'lin' }, // steg 7.7.7: linfrön köps av handlaren
  arter: { namn: 'Ärter', bf: 'ärterna', sak: 'arter', fro: 'artfron', dygn: 4, perRuta: 3, fron: 2, frost: -4, fukt: 0.5 },
  lok: { namn: 'Lök', bf: 'löken', sak: 'lok', fro: 'lok', dygn: 3, perRuta: 3, fron: 1, frost: -4, fukt: 0.55 }, // löken (steg 9.6.20): lökarna är sitt eget utsäde
  kal: { namn: 'Kål', bf: 'kålen', sak: 'kal', fro: 'kalfron', dygn: 4, perRuta: 3, fron: 1, frost: -10, fukt: 0.6, bord: 0.7, varm: [2, 18] }, // steg 9.7.8: kräver gödsel men tål kyla
  bonor: { namn: 'Bönor', bf: 'bönorna', sak: 'bonor', fro: 'bonor', dygn: 4, perRuta: 3, fron: 1, frost: -2, fukt: 0.5, varm: [12, 28], drag: 1 }, // protein; vill ha värme
  jordgubbar: { namn: 'Jordgubbar', bf: 'jordgubbarna', sak: 'jordgubbar', fro: 'jordgubbsplanta', dygn: 3, perRuta: 2, fron: 0, frost: -30, fukt: 0.55, flerarig: true, drag: 1 }, // steg 9.7.9: planteras en gång och ger igen
  appeltrad: { namn: 'Äppelträd', bf: 'äppelträdet', sak: 'appel', fro: 'appelplanta', dygn: 20, perRuta: 4, fron: 0, frost: -40, fukt: 0.5, flerarig: true, ater: 0.85, drag: 2 }, // steg 9.7.13: bär först efter många år, sedan varje år i generationer
  hassel: { namn: 'Hassel', bf: 'hasseln', sak: 'notter', fro: 'notter', dygn: 15, perRuta: 3, fron: 0, frost: -40, fukt: 0.45, flerarig: true, ater: 0.85 }, // steg 9.7.14: nötterna plockas en gång om året
  rolleka: { namn: 'Rölleka', sak: 'rolleka', fro: 'rolleka', dygn: 3, perRuta: 2, fron: 0, frost: -30, fukt: 0.5, flerarig: true, plats: 'kruka', bf: 'röllekan' }, // steg 9.7.16: örterna i krukor vid husen, inte på fälten
  bolmort: { namn: 'Bolmört', sak: 'bolmort', fro: 'bolmort', dygn: 3, perRuta: 2, fron: 0, frost: -30, fukt: 0.5, flerarig: true, plats: 'kruka', bf: 'bolmörten' }, // steg 15.6.2: odlas i krukan som röllekan
  blomma: { namn: 'Blomma', bf: 'blomman', sak: 'blomma', fro: 'blomma', dygn: 3, perRuta: 1, fron: 0, frost: -30, fukt: 0.5, flerarig: true, plats: 'kruka', blom: 3 }, // steg 10.7.3: blomman i krukan är pynt och ger inget att skörda
  vejde: { namn: 'Vejde', bf: 'vejden', sak: 'vejde', fro: 'vejdefron', dygn: 3, perRuta: 2, fron: 1, frost: -8, fukt: 0.5, tek: 'fargning' }, // färgväxten för blått (steg 13.3.2): fröna köps av handlaren
  korn: { namn: 'Korn', bf: 'kornet', sak: 'korn', fro: 'korn', dygn: 4, perRuta: 3, fron: 1, frost: -4, fukt: 0.45, tek: 'sadesodling' }, // säden från handlarna (steg 9.6.11): kornet är sitt eget utsäde // håller länge; dygn 3, perRuta 4 och fron 6 före steg 3.10.23; frost -1 före steg 2.12.2
} satisfies Record<string, GrodaDef>;
export type GrodaSlag = keyof typeof GRODOR;

// fältets steg: namnet i inforutan, och det man gör (task.tool, namnet i handlingen odla). Växer har inget arbete
export const FALT_STEG = {
  roja: { namn: 'Röjs', gor: 'Röjer ett fält' },
  bereda: { namn: 'Ska grävas upp', gor: 'Gräver upp jorden' },
  sa: { namn: 'Ska sås', gor: 'Sår' },
  vaxer: { namn: 'Växer' },
  mogen: { namn: 'Mogen', gor: 'Skördar' },
} as const;
export type FaltSteg = keyof typeof FALT_STEG;
// ett fält: hörnet (x, y) av den första raden, närmast lägret, bredden w, åt vilket håll raderna växer (dir, 1 nedåt och -1
// uppåt), antalet rutor n, ägaren, steget, hur många rutor som är klara i steget och arbetet som är kvar på nästa (ms), hur
// många rutor som såddes, grödan, hur långt den vuxit (0–1), när den mognade och när någon senast arbetade där
// r = rutorna (steg 9.7.1): varje ruta är en enhet med sitt eget steg, sin gröda, hur långt den vuxit, när den mognade och
// arbetet som är kvar på den. Fältets steg, gröda, vuxit och mogen är en sammanfattning av rutorna (sammanfatta), för bilden
export interface Ruta { st: FaltSteg; g?: GrodaSlag; v?: number; m?: number; kvar?: number; fu?: number; sj?: number; god?: true } // sj = sjuk sedan den tiden (steg 9.7.12) // fu = fukten (steg 9.7.2) // god = jorden är uppgrävd och komposten läggs på: kvar är det arbetet (steg 16.3.199)
export interface Falt { offrat?: number; r?: Ruta[]; id: number; x: number; y: number; w: number; dir: number; n: number; agare: number; steg: FaltSteg; klara: number; kvar: number; sadda?: number; groda?: GrodaSlag; vuxit?: number; mogen?: number; rord: number; fore?: number[]; bered?: number[]; skott?: number[]; gav?: [number, number] } // gav: skörden på fältet hittills och antalet skördar (gavDubbelt)
// fore, bered och skott (steg 3.10.6, rutan i panelen) per ruta k: vad som växte där innan fältet (MARK_FORE), när den bereddes och
// när någon sist arbetade på den
// arbetet per ruta i steget (ms)
const minPer = (steg: FaltSteg) => (steg === 'roja' ? ODLING.rojaMin : steg === 'bereda' ? ODLING.beredaMin : steg === 'sa' ? ODLING.saMin : steg === 'mogen' ? ODLING.skordaMin : 0) * MIN;
const INGA: Falt[] = [];
export const faltOf = (s: State) => s.falt ?? INGA;
export const faltById = (s: State, id?: number) => id === undefined ? undefined : faltOf(s).find(f => f.id === id);
// ruta nummer k på fältet (x, y): raderna fylls från lägret och utåt
const rutaXY = (f: Falt, k: number) => ({ x: f.x + k % f.w, y: f.y + f.dir * Math.floor(k / f.w) });
export const faltRuta = (f: Falt, k: number) => { const r = rutaXY(f, k); return r.y * W + r.x; };
// vad som växte på rutan innan den blev fält (steg 3.10.6), efter trädet på den
export const MARK_FORE = ['Gräs', 'Ungskog', 'Skog'];
function noteraFore(s: State, f: Falt, fran: number) {
  const g = groundOf(s), fore = (f.fore ??= []);
  for (let k = fran; k < f.n; k++) { const tr = g.trees[faltRuta(f, k)]; fore[k] = tr >= FOREST ? 2 : tr >= VAG.ungskog ? 1 : 0; }
}
export const faltRutor = (f: Falt) => { const r: number[] = []; for (let k = 0; k < f.n; k++) r.push(faltRuta(f, k)); return r; };
// fältet på rutan: rutorna sparas per by tills ett fält läggs till, växer eller försvinner (byggV)
const rutCache = new WeakMap<State, { v: number; n: number; nr: number; at: Map<number, Falt> }>();
export function faltAt(s: State, x: number, y: number) {
  if (!s.falt?.length || !inMap(x, y)) return undefined;
  const v = s.byggV ?? 0, n = s.falt.length, nr = s.nextFalt ?? 0;
  let c = rutCache.get(s);
  if (!c || c.v !== v || c.n !== n || c.nr !== nr) { const at = new Map<number, Falt>(); for (const f of s.falt) for (const i of faltRutor(f)) at.set(i, f); c = { v, n, nr, at }; rutCache.set(s, c); }
  return c.at.get(y * W + x);
}
// vilken ruta i fältet (x, y) är, eller -1
export function faltIndex(f: Falt, x: number, y: number) {
  const dx = x - f.x, rad = (y - f.y) * f.dir, k = rad * f.w + dx;
  return dx >= 0 && dx < f.w && rad >= 0 && k < f.n ? k : -1;
}
// står det en gröda på ruta k: sådd, och inte redan skördad
export const grodaPa = (f: Falt, k: number) => { const r = rutorAv(f)[k]; return !!r && (r.st === 'vaxer' || r.st === 'mogen'); };
// mitten av rutan där arbetet i steget fortsätter
const rutaMitt = (f: Falt, k: number) => { const r = rutaXY(f, k); return { x: r.x + 0.5, y: r.y + 0.5 }; };
// hur långt arbetet i steget kommit (0–1), eller grödan vuxit
export function faltKlar(f: Falt) {
  if (f.steg === 'vaxer') return f.vuxit ?? 0;
  if (f.steg === 'mogen') return 1;
  const r = rutorAv(f);
  return r.length ? r.filter(x => x.st !== f.steg).length / r.length : 1;
}
// timmarna tills den mogna grödan på fältet börjar bli övermogen (Rädda, steg 16.3.87): 0 när den redan blir det
export const mogenKvar = (s: State, f: Falt) => f.mogen === undefined ? Infinity : Math.max(0, (f.mogen + ODLING.overDygn * DAY - s.now) / HOUR);
// skörden som andel av den fulla: den minskar när grödan blivit övermogen
export function skordAndel(s: State, f: Falt, k?: number) {
  const m = k === undefined ? (f.steg === 'mogen' ? f.mogen : undefined) : rutorAv(f)[k]?.st === 'mogen' ? rutorAv(f)[k].m : undefined;
  if (m === undefined) return 0;
  const over = (s.now - m) / DAY - ODLING.overDygn;
  return over <= 0 ? 1 : Math.max(0, 1 - over / ODLING.ruttDygn);
}
// rutorna (steg 9.7.1): ett fält från före steget får sina rutor ur fältets steg
export function rutorAv(f: Falt): Ruta[] {
  if (f.r && f.r.length === f.n) return f.r;
  const r: Ruta[] = f.r ?? [];
  for (let k = r.length; k < f.n; k++) {
    const st = f.steg, klar = k < f.klara, sadd = k < (f.sadda ?? 0);
    r[k] = st === 'roja' ? { st: klar ? 'bereda' : 'roja' } : st === 'bereda' ? { st: klar ? 'sa' : 'bereda' } : st === 'sa' ? (klar && f.groda ? { st: 'vaxer', g: f.groda, v: 0 } : { st: 'sa' })
      : st === 'vaxer' ? (sadd && f.groda ? { st: 'vaxer', g: f.groda, v: f.vuxit ?? 0 } : { st: 'sa' }) : sadd && !klar && f.groda ? { st: 'mogen', g: f.groda, m: f.mogen ?? 0 } : klar ? { st: 'bereda' } : { st: 'sa' };
  }
  f.r = r;
  return r;
}
// fältets steg, gröda och växt som en sammanfattning av rutorna, för bilden och de andra systemen: det mest brådskande steget
const STEG_ORDNING: FaltSteg[] = ['mogen', 'roja', 'bereda', 'sa', 'vaxer'];
export function sammanfatta(f: Falt) {
  const r = rutorAv(f);
  f.steg = STEG_ORDNING.find(st => r.some(x => x.st === st)) ?? 'bereda';
  const vx = r.filter(x => x.st === 'vaxer' || x.st === 'mogen'), n: Record<string, number> = {};
  for (const x of vx) n[x.g!] = (n[x.g!] ?? 0) + 1;
  f.groda = vx.length ? (Object.keys(n) as GrodaSlag[]).sort((a, b) => n[b] - n[a] || a.localeCompare(b))[0] : undefined;
  f.sadda = vx.length || undefined;
  const v = r.filter(x => x.st === 'vaxer');
  f.vuxit = v.length ? v.reduce((a, x) => a + (x.v ?? 0), 0) / v.length : undefined;
  const m = r.filter(x => x.st === 'mogen').map(x => x.m ?? 0);
  f.mogen = m.length ? Math.min(...m) : undefined;
  f.klara = r.filter(x => x.st !== f.steg).length;
  f.kvar = minPer(f.steg);
}

// grödorna som kan sås nu, den bästa först: de som hinner mogna före istiden med marginal efter frosttåligheten
// Vilken gröda som sås avgörs av en poäng över alla rader i GRODOR (steg 9.6.11): skörden per ruta gånger grundvärdet och hur
// mycket byn saknar av den, för de grödor som hinner mogna före istiden (med större marginal för den som tål mindre frost) och som någon kan odla
// grödan hinner mogna före istiden, med marginal efter frosttåligheten. En flerårig gröda vilar över istiden (steg 9.7.9)
const mognar = (g: GrodaSlag, d: number) => !!(GRODOR[g] as GrodaDef).flerarig && d > 0 || d >= GRODOR[g].dygn + Math.max(ODLING.margMin, ODLING.margBas + ODLING.margFrost * (GRODOR[g].frost - ODLING.margRef));
const paFalt = (g: GrodaSlag) => ((GRODOR[g] as GrodaDef).plats ?? 'falt') === 'falt';
// grödans poäng: skörden per ruta gånger grundvärdet, hur mycket byn saknar av den och det projekten saknar av det som görs av den
export const grodaPoang = (s: State, g: GrodaSlag, folk = Math.max(1, living(s).length)) => GRODOR[g].perRuta * grundvarde(GRODOR[g].sak) * clamp(1 - amountOf(s, GRODOR[g].sak) / (folk * ODLING.villPer), 0.1, 1) * (1 + ODLING.projektVikt * projektenSaknar(s, GRODOR[g].sak));
export function grodorNu(s: State): GrodaSlag[] {
  const d = dygnTillIstid(s), folk = Math.max(1, living(s).length);
  const kan = (Object.keys(GRODOR) as GrodaSlag[]).filter(g => paFalt(g) && mognar(g, d) && (!(GRODOR[g] as GrodaDef).tek || living(s).some(p => knows(p, (GRODOR[g] as GrodaDef).tek!))));
  return kan.map(g => ({ g, p: grodaPoang(s, g, folk) })).sort((a, b) => b.p - a.p || a.g.localeCompare(b.g)).map(x => x.g);
}
// materialet till kläderna (steg 12.1.20): det projekten saknar (s.projektSaknar, en gång i timmen i projekt.ts) ger värde åt
// grödan som materialet görs av, som virket till ett hus ger värde åt fällningen. Bristen följer kedjan av recept framåt (det
// rått lin görs till, det det görs till, högst GJORS_DJUP steg) och räknas bakåt med receptens tal (3 tråd per tyg, 2 lin per
// tråd); byns del av varje led dras av, som virket till ett hus (steg 12.1.206). Svaret är den största bristen bland det som
// ännu saknas
const GJORS_DJUP = 3;
let gjorsAv: Map<string, { x: string; per: number }[]> | undefined;
// det som görs av materialet k: saker vars recept tar k, och det som tillverkas av k (TILLVERKA), med hur mycket k en sak tar
function gorsAv(k: string) {
  if (!gjorsAv) {
    gjorsAv = new Map();
    const lagg = (m: string, x: string, per: number) => { const l = gjorsAv!.get(m) ?? []; if (!l.some(e => e.x === x)) l.push({ x, per }); gjorsAv!.set(m, l); };
    for (const x in SAKER) { const sk = SAKER[x]!.skaffa, av = sk ? alltAv(sk) : {}; for (const m in av) lagg(m, x, av[m]! / (sk!.ger ?? 1)); } // alltAv: remsan görs av skinn eller lintyg (steg 16.3.163)
    for (const d of Object.values(TILLVERKA)) { const av = alltAv(d); for (const m in av) lagg(m, d.ger, av[m]! / (d.n || 1)); }
  }
  return gjorsAv.get(k) ?? [];
}
export const projektenSaknar = (s: State, k: string) => saknasLed(s, k, 0).b;
// hur mycket av k som saknas (n), det projekten själva behöver och det som behövs till det som saknas längre fram i kedjan,
// med byns del av k avdragen, och den största bristen (b) bland det som saknas
function saknasLed(s: State, k: string, djup: number): { n: number; b: number } {
  const L = s.projektSaknar;
  if (!L) return { n: 0, b: 0 };
  const e = L[k];
  let beh = e?.beh ?? 0, b = (e?.n ?? 0) > 0 ? e!.b : 0;
  if (djup < GJORS_DJUP) for (const { x, per } of gorsAv(k)) {
    const f = saknasLed(s, x, djup + 1);
    if (f.n > 0) { beh += f.n * per; b = Math.max(b, f.b); }
  }
  const n = beh > 0 ? Math.max(0, beh - bynsDel(s, k)) : 0;
  return { n, b: n > 0 ? b : 0 };
}
// kornet (steg 9.6.11): när byn fått sitt första korn av handlarna kommer de som kan odla på sädesodlingen
export function kornUpptackt(s: State) {
  if (amountOf(s, 'korn') > 0) upptack(s, TEK.sadesodling, p => knows(p, 'odling'), 'sadesodling', p => `Byn har fått korn av handlarna, och ${p.name} förstår att det kan sås på fältet.`);
}
export const grodaNu = (s: State): GrodaSlag | undefined => grodorNu(s)[0];
const kanOdla = (s: State, p: Person) => ageOf(p, s.now) >= ALDER.vuxen && knows(p, 'odling');
// p:s fält: det hen äger, annars ett som ingen levande äger (den som tar över det blir ägare när arbetet börjar)
export function egetFalt(s: State, p: Person) {
  const fs = faltOf(s);
  return fs.find(f => f.agare === p.id) ?? fs.find(f => !agareLever(s, f));
}
const agareLever = (s: State, f: Falt) => s.people.some(q => q.id === f.agare && alive(q));
// äger någon annan i p:s familj ett fält? En familj har ett fält
const familjFalt = (s: State, p: Person) => familjOf(s, p.id).some(q => q !== p && faltOf(s).some(f => f.agare === q.id));
// så många rutor p:s fält ska ha (steg 9.7.1): familjens matbehov via förrådsmålen (portionerna per dygn gånger förrådets dygn
// och taket), gånger faltForrad, delat med maten per ruta; mellan faltMin och faltMax ...
export const faltBehov = (s: State, p: Person) => clamp(Math.ceil(Math.max(kroppensMat(p, s.now), familjOf(s, p.id).reduce((a, q) => a + kroppensMat(q, s.now), 0)) * FORRADSMAL.mat.dygn * FORRADSMAL.mat.matt * ODLING.faltForrad / ODLING.rutaMat), ODLING.faltMin, ODLING.faltMax);
// ... och så många hen har frön till med grödan g, eller med den av grödorna som kan sås nu som hen har flest frön till
const froRutor = (s: State, p: Person, g: GrodaSlag) => Math.floor(getable(s, p, GRODOR[g].fro) / ODLING.froPerRuta);
const froNu = (s: State, p: Person) => { let m = 0; for (const g of grodorNu(s)) m = Math.max(m, froRutor(s, p, g)); return m; };
const storlek = (s: State, p: Person) => Math.min(faltBehov(s, p), froNu(s, p));
// bredderna ett nytt fält kan få (steg 3.10.23.2): de där fältet får sidaMin–sidaMax rader när det har alla behov rutor (en rad
// räknas när den är minst halvfull). Den som slås fram ur byns frö och fältets nummer nr kommer först (ingen slump dras, så att
// spelet och ikappräkningen blir lika) och sedan de andra, om den första inte får plats
export function bredder(s: State, nr: number, behov: number) {
  const ok: number[] = [];
  for (let w = ODLING.sidaMin; w <= ODLING.sidaMax; w++) { const r = behov / w; if (r >= ODLING.sidaMin - 0.5 && r <= ODLING.sidaMax) ok.push(w); }
  if (!ok.length) ok.push(ODLING.sidaMin);
  const i = Math.floor(hash(s.seed ^ 0x2f1d, nr, 0) * ok.length);
  return [...ok.slice(i), ...ok.slice(0, i)];
}
// ett fält med bredden w har bara hela rader, för en fåra grävs över hela bredden (steg 16.3.27): n avrundas nedåt till hela
// rader, minst en, och högst sidaMax rader
const iRader = (w: number, n: number) => w * Math.min(Math.max(1, Math.floor(n / w)), ODLING.sidaMax);
// var p:s nya fält läggs och hur brett det blir: den första bredden som får plats
function nyttFalt(s: State, p: Person) {
  const n = storlek(s, p);
  for (const w of bredder(s, (s.nextFalt ?? 0) + 1, faltBehov(s, p))) { const at = faltSite(s, w, iRader(w, n)); if (at) return { ...at, w, n: iRader(w, n) }; }
  return undefined;
}
// ett färdigt fält åt p med n rutor, där ett nytt fält skulle läggas, med rutorna ur ruta(k): marken är röjd (den väckta byn,
// steg 11.13.20, vacktfalt.ts)
export function faltFardigt(s: State, p: Person, n: number, ruta: (k: number) => Ruta): Falt | undefined {
  for (const w of bredder(s, (s.nextFalt ?? 0) + 1, n)) {
    const m = iRader(w, n), at = faltSite(s, w, m);
    if (!at) continue;
    const f: Falt = { id: s.nextFalt = (s.nextFalt ?? 0) + 1, x: at.x, y: at.y, w, dir: faltRiktning(s, at.y), n: m, agare: p.id, steg: 'bereda', klara: 0, kvar: 0, rord: s.now };
    f.r = Array.from({ length: m }, (_, k) => ruta(k));
    (s.falt ??= []).push(f);
    noteraFore(s, f, 0);
    const g = groundOf(s);
    for (const i of faltRutor(f)) { g.trees[i] = 0; g.cover[i] = 0; tabortBuske(g, i); }
    s.byggV = (s.byggV ?? 0) + 1;
    sammanfatta(f);
    return f;
  }
  return undefined;
}
// åt vilket håll raderna växer från första raden y: bort från lägret
export const faltRiktning = (s: State, y: number) => y + 0.5 >= bynsMitt(s).y ? 1 : -1;
// byns gräns för fälten (steg 3.10.14, byns område från steg 6.2.4): ett fält ligger utanför byns område (omrade.ts) och
// minst faltStig + 1 rutor från allt som står, också latrinen och slaktbänken i utkanten, som inte hör till området men inte
// får något fält inpå sig (nara). Räknas om när något byggs eller området ändras
interface Grans { key: string; nara: Uint8Array }
const gransCache = new WeakMap<State, Grans>();
export function byGrans(s: State): Grans {
  const st = stationerOf(s), key = `${omrade(s).key}:${s.byggV ?? 0}:${st.length}`;
  const c = gransCache.get(s);
  if (c && c.key === key) return c;
  const nara = new Uint8Array(W * H), M = ODLING.faltStig;
  const rekt = (x0: number, y0: number, w: number, h: number) => {
    for (let y = Math.max(0, y0 - M); y <= Math.min(H - 1, y0 + h - 1 + M); y++) for (let x = Math.max(0, x0 - M); x <= Math.min(W - 1, x0 + w - 1 + M); x++) nara[y * W + x] = 1;
  };
  for (const d of Object.values(OMRADE_DELAR)) for (const r of d.rutor(s)) rekt(r.x, r.y, r.w, r.h);
  for (const t of st) { const { w, h } = storlekAv(t); rekt(t.x, t.y, w, h); }
  const g: Grans = { key, nara };
  gransCache.set(s, g);
  return g;
}
// ligger rutan utanför byns område, med plats för en stig emellan?
const utanfor = (s: State, g: Grans, x: number, y: number) => !g.nara[y * W + x] && !iByn(s, x, y);
// kan rutan bli en del av ett fält: jord (inte sand eller sten) utan stora träd, ledig, utanför byns gräns och inte på ett annat fält
// yxa: om byn har en yxa (nTools), och upp: upptagna(s), som en sökning som prövar många rutor räknar en gång. Exporteras för
// scenariot faltrader, som prövar att resten av en rad med ett hinder är fri
export function rutaFri(s: State, g: Grans, x: number, y: number, yxa = nTools(s, 'yxa') > 0, upp?: Set<number>) {
  if (!inMap(x, y) || x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return false;
  const i = y * W + x, t = getMap(s.seed).tiles[i];
  return (t === T.Gras || t === T.Skog) && !paMyr(s, i) && (groundOf(s).trees[i] < FOREST || yxa) && utanfor(s, g, x, y) && ledig(s, x, y, upp) && !faltAt(s, x, y) && !iHageRuta(s, x, y)
    && !(s.angar ?? []).some(a => x >= a.x && x < a.x + a.w && y >= a.y && y < a.y + a.h); // inte på slåtterängen (steg 9.8.9) // inte i en hage eller på dess staket (steg 9.8.4). I skogen fälls träden först, med en yxa (steg 3.6.9)
}

// var ett nytt fält med n rutor och bredden w läggs: alla rutor fria och utanför byns gräns, första raden högst faltTill rutor
// utanför byns område och så nära det som det går (utanforByn), lite ungskog och få buskar. Samma plats varje gång (ingen slump). Sparas per by
// och timme (regel 4), ett svar för varje fråga (steg 15.1.230): fälten frågar med olika bredd och storlek, hagen med vatten och
// ängen utan stråk, så de knuffar inte ut varandra. Allt töms när timmen eller byggV ändras
const siteCache = fragMinne<{ tim: number; bv: number; m: Map<string, { x: number; y: number } | undefined> }>();
// vatten: hagens plats (steg 15.1.144), som kostar 1 + vatten × avståndet till vattnet / sidan gånger mer
// busk: vad en buske på platsen kostar. Hagen och ängen röjs inte (buskarna står kvar, och i hagen är de bete), så de frågar med 0
export function faltSite(s: State, w: number, n: number, utanStrak = false, vatten = 0, busk = ODLING.buskKost) {
  const tim = Math.floor(s.now / HOUR), bv = s.byggV ?? 0;
  let c = siteCache.get(s);
  if (!c || c.tim !== tim || c.bv !== bv) { c = { tim, bv, m: new Map() }; siteCache.set(s, c); }
  const key = `${utanStrak ? 's' : ''}${vatten ? `v${vatten}` : ''}b${busk}:${faltOf(s).length}:${s.stackar?.length ?? 0}:${s.hagar?.length ?? 0}:${s.angar?.length ?? 0}:${w}:${n}`;
  if (c.m.has(key)) return c.m.get(key);
  const at = hittaSite(s, w, n, utanStrak, vatten, busk);
  c.m.set(key, at);
  return at;
}
// avståndet till byn från mitten av ett fälts första rad med bredden b vars första ruta är i (utanforByn för punkten x + b / 2,
// y + 0.5), sparat med området, eftersom det bara beror på området och sökningarna prövar samma rutor om och om igen
const mittUt = new WeakMap<object, Map<number, Float64Array>>();
function radUt(s: State, o: ReturnType<typeof omrade>, b: number) {
  let m = mittUt.get(o); if (!m) mittUt.set(o, m = new Map());
  let a = m.get(b); if (!a) m.set(b, a = new Float64Array(W * H).fill(NaN));
  return (x: number, y: number) => { const i = y * W + x, v = a![i]; return v === v ? v : (a![i] = utanforByn(s, x + b / 2, y + 0.5)); };
}
function hittaSite(s: State, w: number, n: number, utanStrak: boolean, vatten: number, busk: number) {
  const land = vatten ? djupOf(s.seed).land : undefined;
  const o = omrade(s), gr = byGrans(s), g = groundOf(s), rader = Math.ceil(n / w), b = Math.min(w, n);
  const R = ODLING.faltTill + w + rader + 1, nara = bynsAvstand(s).at; // avståndet från rutornas mitt, färdigt räknat: radens mitt ligger högst en ruta närmare byn
  let best: { x: number; y: number } | undefined, bs = Infinity;
  // om en ruta är fri sparas första gången den prövas (0: inte prövad, 1: fri, 2: inte fri); inget i byn ändras under sökningen
  const yxa = nTools(s, 'yxa') > 0, upp = upptagna(s), fri = new Uint8Array(W * H), ut = radUt(s, o, b);
  const friRuta = (x: number, y: number) => { const i = y * W + x; return (fri[i] ||= rutaFri(s, gr, x, y, yxa, upp) ? 1 : 2) === 1; };
  for (let y = Math.max(0, o.y0 - R); y <= Math.min(H - 1, o.y1 + R); y++) for (let x = Math.max(0, o.x0 - R); x <= Math.min(W - 1, o.x1 + R); x++) {
    const minst = nara(Math.min(W - 1, x + Math.floor(b / 2)) + y * W) - (x + b / 2 < W ? 1 : Infinity); // så nära byn kan radens mitt ligga
    if (minst > ODLING.faltTill || minst >= bs) continue;
    const u0 = ut(x, y), u = u0 + JORD.vattenKost * Math.min(djupOf(s.seed).land[y * W + x], JORD.vattenMax); // ett fält nära vatten är värt mer (steg 9.7.4)
    if (u0 > ODLING.faltTill || u >= bs) continue; // längre bort än den bästa hittills: blir aldrig bättre
    const ny = { x, y, w, dir: faltRiktning(s, y), n } as Falt;
    let ok = true, unga = 0, vd = Infinity;
    for (let k = 0; k < n && ok; k++) { const r = rutaXY(ny, k); if (!inMap(r.x, r.y) || !friRuta(r.x, r.y) || utanStrak && paStrak(s, r.x, r.y)) ok = false; else { const i = r.y * W + r.x, tr = g.trees[i]; unga += (tr >= FOREST ? ODLING.skogKost : tr) + (arBuske(g, i) ? busk : 0); if (land) vd = Math.min(vd, land[r.y * W + r.x] - 1); if (u + unga >= bs) ok = false; } }
    if (!ok) continue;
    const sc = (u + unga) * (land ? 1 + vatten * Math.max(0, vd) / w : 1); // hagen: närmare vattnet är bättre (steg 15.1.144)
    if (sc < bs) { bs = sc; best = { x, y }; }
  }
  return best;
}

// uppgiften på fältet för p (projektet falt i projekt.ts, och skörden i val.ts): nästa steg på hens fält, där arbetet
// fortsätter, eller att röja ett nytt om hen inte har något och har frön. Inget i mörkret
// ett träd fälls och en stubbe grävs bort innan rutan röjs (skog.ts, steg 3.6.9 och 6.5.7)
export interface FaltUppgift { tool: FaltSteg; text: string; min: number; spot: { x: number; y: number }; ref?: number; ruta?: number }
// fälten p sköter (steg 9.7.1): ägandet avgör, så hela familjen arbetar på familjens fält; annars ett som ingen levande äger
function familjensFalt(s: State, p: Person) {
  const fam = new Set(familjOf(s, p.id).map(q => q.id)); fam.add(p.id);
  const fs = faltOf(s).filter(f => fam.has(f.agare) && agareLever(s, f));
  if (fs.length) return fs;
  const fri = faltOf(s).find(f => !agareLever(s, f));
  return fri ? [fri] : [];
}
// grödan som sås på en ruta: den med högst poäng (grodorNu, steg 9.6.11) som p har frön till. gr = grodorNu(s), som den som frågar
// för många rutor räknar en gång (steg 12.1.104)
const grodaRuta = (s: State, p: Person, i?: number, gr = grodorNu(s)) => gr.find(g => froRutor(s, p, g) >= 1 && (i === undefined || (GRODOR[g] as GrodaDef).bord === undefined || bordighet(s, i) >= (GRODOR[g] as GrodaDef).bord!)); // en krävande gröda bara på bördig jord (steg 9.7.8)
// poängen för arbetet på ruta k: den mogna först (den övermogna mer bråttom), sedan röjning, sådd och grävning
function rutPoang(s: State, p: Person, f: Falt, k: number, gr: () => GrodaSlag[]) {
  const r = rutorAv(f)[k];
  if (r.st === 'mogen') return ODLING.pMogen * (2 - skordAndel(s, f, k));
  if (r.st === 'roja') return iVagen(s, faltRuta(f, k)) ? 0 : ODLING.pRoja;
  if (r.st === 'bereda') return ODLING.pBereda;
  if (r.st === 'sa') return grodaRuta(s, p, faltRuta(f, k), gr()) ? ODLING.pSa : 0; // en gröda som trivs på just den rutan (steg 9.9.3)
  return 0;
}
// den ruta på fälten fs som ger mest poäng, minus vägen dit (ingen slump: samma i spelet och ikappräkningen)
function bastaRuta(s: State, p: Person, fs: Falt[], duger?: (r: Ruta) => boolean) {
  let best: { f: Falt; k: number } | undefined, bp = 0, lista: GrodaSlag[] | undefined;
  const gr = () => (lista ??= grodorNu(s));
  for (const f of fs) for (let k = 0; k < f.n; k++) {
    const r = rutorAv(f)[k];
    if (duger && !duger(r)) continue;
    const v = rutPoang(s, p, f, k, gr);
    if (v <= 0) continue;
    const c = rutaMitt(f, k), poang = v - ODLING.pAvst * Math.hypot(c.x - p.x, c.y - p.y);
    if (!best || poang > bp) { best = { f, k }; bp = poang; }
  }
  return best;
}
// det p gör på fältet: den ruta på familjens fält som ger mest poäng, eller att röja ett nytt fält om familjen inget har och
// hen har frön. Inget i mörkret. Ett träd fälls och en stubbe grävs bort innan rutan röjs (skog.ts, steg 3.6.9 och 6.5.7)
const iVagen = (s: State, i: number) => groundOf(s).trees[i] >= FOREST || stubbeOn(s, i % W, Math.floor(i / W));
// arbetet på den bästa rutan på familjens fält fs
function rutaUppgift(s: State, p: Person, fs: Falt[], duger?: (r: Ruta) => boolean): FaltUppgift | undefined {
  const b = bastaRuta(s, p, fs, duger);
  if (!b) return undefined;
  const st = rutorAv(b.f)[b.k].st;
  return { tool: st, text: `${(FALT_STEG[st] as { gor?: string }).gor}.`, min: ODLING.pass, spot: rutaMitt(b.f, b.k), ref: b.f.id, ruta: b.k };
}
export function faltUppgift(s: State, p: Person): FaltUppgift | undefined {
  if (!isLight(s.now) || !kanOdla(s, p)) return undefined;
  const fs = familjensFalt(s, p);
  if (fs.length) return rutaUppgift(s, p, fs);
  if (familjFalt(s, p)) return undefined; // familjen har ett fält: ett till är ett eget projekt (faltTillUppgift)
  return nyttFaltUppgift(s, p);
}
function nyttFaltUppgift(s: State, p: Person): FaltUppgift | undefined {
  if (storlek(s, p) < ODLING.faltMin) return undefined;
  const at = nyttFalt(s, p);
  return at && { tool: 'roja', text: `${FALT_STEG.roja.gor}.`, min: ODLING.pass, spot: { x: at.x + 0.5, y: at.y + 0.5 } };
}
// Ett fält till (steg 13.9.13, Arbetsdelningen: Maten åt resten): en familj som redan har ett fält röjer ett till när det är
// värt det, inte efter en regel om ett fält per familj. Det är en rad under Försörjning i valet (val.ts), som fältarbetet, och
// vägs med faltTillVarde: hur mycket mat familjen saknar mot sin egen buffert och hur många av de andra i byn som saknar mat och
// kan betala för den, gånger hur fort p röjer, gräver och sår (redskapen och skickligheten). Den som odlar bäst odlar åt resten
export function faltTillUppgift(s: State, p: Person): FaltUppgift | undefined {
  if (!isLight(s.now) || !kanOdla(s, p) || !faltOf(s).some(f => f.agare === p.id) && !familjFalt(s, p)) return undefined;
  if (faltUppgift(s, p)) return undefined; // det finns arbete på familjens fält
  return nyttFaltUppgift(s, p);
}
// de andra i byn som saknar mat och kan betala för den: hur stor del av de vuxna utanför familjen, räknat en gång i timmen
const KOPARE = fragMinne<{ t: number; ids: Set<number>; vuxna: number[] }>();
function matKopare(s: State) {
  const t = Math.floor(s.now / HOUR);
  let k = KOPARE.get(s);
  if (k?.t === t) return k;
  const vuxna = living(s).filter(q => !q.gast && ageOf(q, s.now) >= ALDER.vuxen);
  // saknar mat som familjen: den egna maten räcker kortare än den egna bufferten (egenFull gånger bufferten, som spärren i val.ts)
  const nod = buffert(s, 'mat') * (FORRADSMAL.mat.egenFull ?? 1);
  const ids = new Set(vuxna.filter(q => egnaMatDygn(s, q) < nod && payable(s, q, []).length > 0).map(q => q.id));
  KOPARE.set(s, k = { t, ids, vuxna: vuxna.map(q => q.id) });
  return k;
}
export function faltTillEgen(s: State, fam: readonly Person[], p?: Person) {
  if (!p) return 0;
  const f = fam.length ? fam : [p], mal = buffert(s, 'mat') * (1 - (s.delning?.andel ?? 1)) * (FORRADSMAL.mat.egenFull ?? 1);
  const saknar = mal > 0 ? clamp(1 - familjMatDygn(s, f) / mal, 0, 1) : 0;
  const k = matKopare(s), ids = new Set(f.map(q => q.id)), andra = k.vuxna.filter(id => !ids.has(id));
  const salja = andra.length ? andra.filter(id => k.ids.has(id)).length / andra.length : 0;
  return clamp(saknar + salja, 0, 1);
}
// det ett nytt fält är värt (steg 15.1.213): hur mycket familjen saknar ett fält, gånger vad en timme på det ger (faltPerTimme,
// som redan räknar med redskapen och skickligheten)
export const faltTillVarde = (s: State, p: Person) => { const g = faltGroda(s, p); return g ? faltTillEgen(s, familjOf(s, p.id), p) * faltPerTimme(s, p, g) : 0; };
// rutan med mogen gröda som är mat: det den som svälter går till fältet för (steg 16.3.653)
export const matRuta = (r: Ruta) => r.st === 'mogen' && !!r.g && isFood(GRODOR[r.g].sak);
// arbetet på fältet (val.ts): den mogna grödan skördas före förbättringar, och den vars familj har ett fält arbetar på det när
// ingen fara går före. Ett nytt fält är ett projekt (projekt.ts). duger = bara rutorna som duger åt den som frågar
export function faltNu(s: State, p: Person, fara: boolean, duger?: (r: Ruta) => boolean) {
  if (!isLight(s.now) || !kanOdla(s, p)) return undefined;
  const fs = familjensFalt(s, p);
  if (!fs.length) return undefined; // utan familjens fält finns inget att göra här: ett nytt fält är ett projekt (steg 15.1.182)
  const u = rutaUppgift(s, p, fs, duger);
  if (!u || u.ref === undefined) return undefined;
  if (u.tool === 'mogen') return u;
  const f = faltById(s, u.ref);
  return !fara && f && (f.agare === p.id || familjOf(s, p.id).some(q => q.id === f.agare)) ? u : undefined;
}
// hur stor del av byns fält som har arbete att göra, eller 1 om någon som kan odla har frön men inget fält (projekt.ts)
export function faltBrist(s: State) {
  if (faltOf(s).some(f => rutorAv(f).some(r => r.st !== 'vaxer'))) return 1;
  return grodorNu(s).some(g => amountOf(s, GRODOR[g].fro) >= ODLING.froPerRuta * ODLING.faltMin) && living(s).some(p => kanOdla(s, p) && !egetFalt(s, p) && !familjFalt(s, p)) ? 1 : 0;
}

// redskapen som gräver upp jorden (steg 13.7.1): hur många gånger fortare än handen och slitaget per ruta. Den som bereder tar
// det lediga redskap som går fortast, och det redskapet slits
export const BEREDA_REDSKAP = () => [
  { k: 'benspade', fart: ODLING.beredaSpade, slit: ODLING.spadeSlit },
  { k: 'jarnhacka', fart: ODLING.beredaHacka, slit: ODLING.spadeSlit * ODLING.hackaSlit },
];
// Plogen (steg 13.7.2) är ett fordon som ett dragdjur drar (FORDON.plog, fordon.ts): farten är djurets styrka gånger falt. Den
// spänns för när arbetet väljs (val.ts) och följer med i bördan; den som redan har den förspänd plöjer med den
export interface BeredRedskap { k: string; fart: number; slit: number; ting?: number; djur?: number }
function plogar(s: State, p: Person): BeredRedskap | undefined {
  const b = fordonI(s, p.task);
  if (b?.f.falt) return b.d ? { k: b.g.k, fart: b.f.falt * tamEg(b.d).styrka, slit: FORDON_TAL.plogSlit, ting: b.g.id, djur: b.d.id } : undefined;
  let bast: BeredRedskap | undefined;
  for (const f of Object.values(FORDON)) {
    if (!f.falt) continue;
    const g = ledigtTing(s, p, f.sak);
    if (g) for (const d of lediga(s, p)) { const fart = f.falt * tamEg(d).styrka; if (fart > (bast?.fart ?? 0)) bast = { k: f.sak, fart, slit: FORDON_TAL.plogSlit, ting: g.id, djur: d.id }; }
  }
  return bast;
}
export const beredRedskap = (s: State, p: Person): BeredRedskap | undefined => [...BEREDA_REDSKAP().filter(r => ledigaRedskap(s, p, r.k)), plogar(s, p)].filter(r => !!r).sort((a, b) => b!.fart - a!.fart)[0];
// redskapen som röjer gräset och buskarna (steg 13.9.13): skäran och lien, som vid slåttern. Den som röjer tar det lediga som går fortast
export const ROJA_REDSKAP = () => [
  { k: 'skara', fart: ODLING.rojaSkara, slit: ODLING.rojaSlit },
  { k: 'lie', fart: ODLING.rojaLie, slit: ODLING.rojaSlit },
];
export const rojRedskap = (s: State, p: Person): BeredRedskap | undefined => ROJA_REDSKAP().filter(r => ledigaRedskap(s, p, r.k)).sort((a, b) => b.fart - a.fart)[0];
const stegRedskap = (s: State, p: Person, st: FaltSteg) => st === 'bereda' ? beredRedskap(s, p) : st === 'roja' ? rojRedskap(s, p) : undefined;
// fart på fältet: att röja och gräva upp jorden går fortare med det snabbaste lediga redskapet, och allt fortare med färdigheten
const fart = (s: State, p: Person, st: FaltSteg) => (stegRedskap(s, p, st)?.fart ?? 1) * handFart(p);
// farten utan redskap, efter färdigheten Odling (steg 9.7.7): och rivalens flit (steg 16.3.320): så läggs komposten på och så vattnas rutorna (steg 16.3.199)
const handFart = (p: Person) => (1 + (p.skill.odling ?? 0) / ODLING.skillFart) * rivalFlit(p, 'odla');
// jorden på ruta k är så mager att en kompost gör nytta, och p når en (steg 9.7.6)
const mager = (s: State, f: Falt, k: number) => bordighet(s, faltRuta(f, k)) < 1 - REST.godsla / 2;
const kanGodsla = (s: State, p: Person, f: Falt, k: number) => mager(s, f, k) && getable(s, p, 'kompost') >= 1;
// vad en timme på fältet ger (steg 15.1.213, Försörjning): portionerna grödan g ger per ruta (andel av den fulla skörden),
// delade med arbetstimmarna per ruta för alla steg fram till och med skörden, med p:s redskap och skicklighet. En gröda som
// inte är mat räknas i bär efter värdet. Samma enhet som samlandets timme (mattimme.ts), så att raderna kan jämföras
export function faltPerTimme(s: State, p: Person, g: GrodaSlag, andel = 1) {
  const d = GRODOR[g], por = portioner(d.sak) || grundvarde(d.sak) / Math.max(1e-9, grundvarde('bar'));
  const tim = (['roja', 'bereda', 'sa', 'mogen'] as FaltSteg[]).reduce((a, st) => a + minPer(st) / fart(s, p, st), 0) / HOUR;
  return tim > 0 ? d.perRuta * andel * por / tim : 0;
}
// grödan på fältet f (den flesta rutor har), eller den som ger mest i timmen av dem som kan sås nu
export function faltGroda(s: State, p: Person, f?: Falt): GrodaSlag | undefined {
  const n = new Map<GrodaSlag, number>();
  if (f) for (const r of rutorAv(f)) if (r.g) n.set(r.g, (n.get(r.g) ?? 0) + 1);
  if (n.size) return [...n].sort((a, b) => b[1] - a[1])[0][0];
  if (f?.groda) return f.groda;
  let bast: GrodaSlag | undefined, bv = -1;
  for (const g of grodorNu(s)) { if ((GRODOR[g] as GrodaDef).plats && (GRODOR[g] as GrodaDef).plats !== 'falt') continue; const v = faltPerTimme(s, p, g); if (v > bv) { bv = v; bast = g; } }
  return bast;
}
// hur många gånger fortare än för hand p röjer, gräver och sår ett nytt fält, med redskapen och skickligheten (steg 13.9.13)
export function faltFart(s: State, p: Person) {
  const steg: FaltSteg[] = ['roja', 'bereda', 'sa'];
  const hand = steg.reduce((a, st) => a + minPer(st), 0), med = steg.reduce((a, st) => a + minPer(st) / fart(s, p, st), 0);
  return med > 0 ? hand / med : 1;
}
// tiden som är kvar på rutorna i steget st för p (ms), med komposten på de magra rutorna så långt den räcker (steg 16.3.199): på sådden bara så många rutor som det finns frön till
function kvarTid(s: State, p: Person, f: Falt, st: FaltSteg) {
  let ms = 0, n = 0, kompost = st === 'bereda' ? getable(s, p, 'kompost') : 0;
  const v = fart(s, p, st), hand = handFart(p), rutor = rutorAv(f);
  const fro = st === 'sa' ? grodorNu(s).reduce((a, g) => a + froRutor(s, p, g), 0) : Infinity;
  for (let k = 0; k < f.n; k++) {
    const r = rutor[k];
    if (r.st !== st || n >= fro) continue;
    n++;
    if (!r.god) ms += (r.kvar ?? minPer(st)) / v;
    if (kompost >= 1 && mager(s, f, k)) { kompost--; ms += (r.god && r.kvar !== undefined ? r.kvar : ODLING.godslaMin * MIN) / hand; }
    else if (r.god) ms += SEC; // komposten är slut: rutan är redan uppgrävd och blir klar när arbetet börjar (workOdla)
  }
  return ms;
}
// nästa ruta i steget st på fältet, närmast ruta k (den som arbetar står kvar och tar rutorna i ordning)
function nastaI(s: State, p: Person, f: Falt, st: FaltSteg, k: number) {
  const r = rutorAv(f);
  let lista: GrodaSlag[] | undefined;
  for (let d = 0; d < f.n; d++) for (const j of [k + d, k - d]) {
    if (j < 0 || j >= f.n || r[j].st !== st) continue;
    if (st === 'roja' && iVagen(s, faltRuta(f, j))) continue;
    if (st === 'sa' && !grodaRuta(s, p, faltRuta(f, j), (lista ??= grodorNu(s)))) continue; // ingen gröda trivs på den här rutan: nästa
    return j;
  }
  return -1;
}
// ett nytt fält röjs där uppgiften pekar, om storleken räcker
function nyttFaltHar(s: State, p: Person, tk: Task): Falt | undefined {
  if (storlek(s, p) < ODLING.faltMin) return undefined; // valet har vägt om ett nytt fält är värt det (faltUppgift och faltTillUppgift)
  const x = Math.floor(tk.tx), y = Math.floor(tk.ty), gr = byGrans(s), at = nyttFalt(s, p);
  const passar = (w: number) => {
    const ny: Falt = { id: 0, x, y, w, dir: faltRiktning(s, y), n: iRader(w, storlek(s, p)), agare: p.id, steg: 'roja', klara: 0, kvar: minPer('roja'), rord: s.now };
    for (let k = 0; k < ny.n; k++) { const r = rutaXY(ny, k); if (!rutaFri(s, gr, r.x, r.y)) return undefined; }
    ny.r = Array.from({ length: ny.n }, () => ({ st: 'roja' as FaltSteg }));
    return ny;
  };
  const ny = at && at.x === x && at.y === y ? passar(at.w) : bredder(s, (s.nextFalt ?? 0) + 1, faltBehov(s, p)).map(passar).find(q => q);
  if (!ny) return undefined;
  ny.id = s.nextFalt = (s.nextFalt ?? 0) + 1;
  (s.falt ??= []).push(ny);
  noteraFore(s, ny, 0);
  s.byggV = (s.byggV ?? 0) + 1; // en ny sak på kartan: platserna räknas om
  return ny;
}
// framme (paborjat.ts): arbeta på rutan, eller röja ett nytt fält där det ska ligga, med den bredd som platsen valdes för
// (eller den första som får plats där, om något ändrats sedan). Den som arbetar på ett fält som ingen äger blir ägare
export function startOdla(s: State, p: Person, tk: Task) {
  // ett nytt fält planeras efter fröna i hela förrådet, som valet av arbetet (steg 11.1.74): arbetet tar dem sedan inom räckhåll
  const f = faltById(s, tk.ref) ?? (tk.tool === 'roja' ? iHelaForradet(() => nyttFaltHar(s, p, tk)) : undefined);
  const fam = f && (f.agare === p.id || familjOf(s, p.id).some(q => q.id === f!.agare));
  if (!f || tk.tool === 'vaxer' || (!fam && agareLever(s, f))) { tk.ref = undefined; tk.until = s.now; return; }
  const k = nastaI(s, p, f, tk.tool as FaltSteg, tk.fr ?? 0);
  if (k < 0) { tk.ref = undefined; tk.until = s.now; return; }
  if (!agareLever(s, f)) f.agare = p.id;
  f.rord = s.now;
  tk.ref = f.id; tk.fr = k; tk.until = s.now + Math.min(ODLING.pass * MIN, kvarTid(s, p, f, tk.tool as FaltSteg));
}
// medan man arbetar: en ruta i taget i samma steg, närmast den förra. När inga rutor är kvar i steget, eller fröna tar slut, slutar arbetet
export function workOdla(s: State, p: Person, tk: Task, dtSec: number) {
  const f = faltById(s, tk.ref), st = tk.tool as FaltSteg;
  if (!f || st === 'vaxer') { tk.until = s.now; return; }
  let t = dtSec * SEC, k = nastaI(s, p, f, st, tk.fr ?? 0);
  const gor = fart(s, p, st), hand = handFart(p);
  while (t > 0 && k >= 0) {
    const r = rutorAv(f)[k], v = r.god ? hand : gor; // komposten läggs på för hand, utan spaden eller plogen (steg 16.3.199)
    if (r.god && !kanGodsla(s, p, f, k)) r.kvar = 0; // komposten är slut: rutan blir klar utan den
    r.kvar ??= minPer(st);
    if (t * v < r.kvar - 1) { r.kvar -= t * v; break; } // en millisekund kvar räknas som klar (avrundningen)
    t -= r.kvar / v; r.kvar = undefined;
    rutaKlar(s, p, f, k);
    k = nastaI(s, p, f, st, k);
  }
  f.rord = s.now;
  ova(s, p, 'odling', dtSec / HOUR_S * ODLING.skillOvning * (0.4 + stat(p, 'intelligens', s.now) / 20)); // färdigheten Odling växer (steg 9.7.7)
  if (k < 0) tk.until = s.now; else tk.fr = k;
  sammanfatta(f);
}
// det odlaren hämtar till fältet (HAMTAS, hamtning.ts): komposten till de rutor som bereds och fröna till dem som sås, så många
// som hinns i passet
export function odlaHamtas(s: State, p: Person, tk: Task) {
  const f = faltById(s, tk.ref), st = tk.tool as FaltSteg;
  if (!f || (st !== 'bereda' && st !== 'sa')) return undefined;
  const perRuta = minPer(st) / fart(s, p, st) + (st === 'bereda' ? ODLING.godslaMin * MIN / handFart(p) : 0); // en ruta som gödslas tar längre tid (steg 16.3.199)
  const hinner = Math.max(1, Math.ceil((tk.until - s.now) / perRuta - 1e-9));
  if (st === 'bereda') { const n = Math.min(hinner, rutorAv(f).filter((r, k) => r.st === 'bereda' && mager(s, f, k)).length); return n > 0 ? { kompost: n } : undefined; }
  const g = grodaRuta(s, p), n = Math.min(hinner, rutorAv(f).filter(r => r.st === 'sa').length) * ODLING.froPerRuta;
  return g && n > 0 ? { [GRODOR[g].fro]: n } : undefined;
}
// ruta k är klar i sitt steg och går till nästa (steg 9.7.1). En mager ruta som grävts upp får först komposten, som är ett eget
// arbete på samma ruta (ODLING.godslaMin, steg 16.3.199)
// at = den som skörden är åt: den som arbetar, eller fältets ägare när en besökare hjälper till (skordaAt, steg 16.3.359)
export function rutaKlar(s: State, p: Person, f: Falt, k: number, at = p) {
  const r = rutorAv(f)[k];
  if (r.st === 'bereda' && !r.god && kanGodsla(s, p, f, k)) { r.god = true; r.kvar = ODLING.godslaMin * MIN; return; }
  gjort(s, p, 'odlat', 1);
  const nu = Math.round(s.now); (f.skott ??= [])[k] = nu; if (r.st === 'bereda') (f.bered ??= [])[k] = nu;
  if (r.st === 'roja') {
    const i = faltRuta(f, k), g = groundOf(s); g.trees[i] = 0; g.cover[i] = 0; tabortBuske(g, i); // gräs, buskar och ungskog är borta
    r.st = 'bereda';
    if (forstaGang(s, 'faltForst')) { log(s, `${p.name} röjde byns första fält. Där ska frön sås.`, 'world', [p.id]); minnasFor(p, 'Röjde byns första fält', BEDRIFT.forst); }
    const rr = rojRedskap(s, p); // skäran eller lien slits (steg 13.9.13)
    if (rr && wearTool(s, p, rr.k, rr.slit)) { const tr = SAKER[rr.k]?.trasig; if (tr) count(s, tr.stat); }
  } else if (r.st === 'bereda') {
    const rd = beredRedskap(s, p), pt = rd?.ting !== undefined ? tingOf(s).find(q => q.id === rd.ting) : undefined; // det snabbaste lediga redskapet slits (steg 13.7.1), plogen i bördan (13.7.2)
    if (rd && (pt ? slitTing(s, pt, rd.slit) : wearTool(s, p, rd.k, rd.slit))) { const tr = SAKER[rd.k]?.trasig; if (tr) count(s, tr.stat); }
    if (rd?.djur !== undefined) count(s, 'plojt');
    const i = faltRuta(f, k); if (r.god && kanGodsla(s, p, f, k)) { takeMaterial(s, p, 'kompost', 1); (s.bord ??= {})[i] = Math.min(1, bordighet(s, i) + REST.godsla); if (s.bord[i] >= 1) delete s.bord[i]; count(s, 'godslat'); } // den färdiga komposten (steg 9.7.6)
    r.god = undefined; r.st = 'sa';
  } else if (r.st === 'sa') {
    const g = grodaRuta(s, p, faltRuta(f, k));
    if (!g) return;
    takeMaterial(s, p, GRODOR[g].fro, ODLING.froPerRuta); count(s, 'fronSadda', ODLING.froPerRuta); // fröna som såtts (scenariot falt)
    Object.assign(r, { st: 'vaxer', g, v: 0 }); count(s, 'sadd');
    if (forstaGang(s, 'saddForst')) log(s, `${p.name} sådde ${GRODOR[g].namn.toLowerCase()} på fältet.`, 'world', [p.id]);
  } else if (r.st === 'mogen') {
    const d = GRODOR[r.g!], a = skordAndel(s, f, k);
    const b = bordSkord(s, faltRuta(f, k)); utarma(s, faltRuta(f, k)); // bördigheten (steg 9.7.2)
    if (Math.abs((r.fu ?? d.fukt) - d.fukt) < 0.1 && kn(p, 'fukt') < 1) learnK(p, 'fukt', JORD.larFukt, s.now); // den som ser grödan trivas lär sig fukten (steg 9.7.3)
    const sk = 1 + (p.skill.odling ?? 0) / ODLING.skillSkord; // en skicklig odlare får mer (steg 9.7.7)
    const po = (d as GrodaDef).drag && pollinerad(s, faltRuta(f, k)) ? 1 + BIN.pollen : 1; // bina ger mer av det som blommar för dem (steg 10.10.25)
    // den första skörden och fältet som gav dubbelt mot de andra fälten, per ruta (steg 8.5.18, fynd 343)
    const y = d.perRuta * a * b * sk * po;
    if (forstaGang(s, 'skord_tecken')) tecken(s, at, 'skord'); else if (gavDubbelt(s, f, y)) tecken(s, at, 'dubbelt');
    f.gav = [(f.gav?.[0] ?? 0) + y, (f.gav?.[1] ?? 0) + 1];
    { const g = a * b * sk * po; if (g >= TANKELAGE.godSkord) skordTanke(s, f, p, 'godSkord'); else if (g <= TANKELAGE.daligSkord) skordTanke(s, f, p, 'missvaxt'); } // (steg 12.1.131)
    if (a > 0) { gain(s, at, d.sak, d.perRuta * a * b * sk * po); gain(s, at, d.fro, froTillbaka(s, f, k, d, r.m) * a); count(s, 'skord', d.perRuta * a * b * sk * po); if (po > 1) count(s, 'pollinerat'); forstaSkorden(s, at, f, d.sak, r.m); } // den första skörden offras (steg 10.3.23)
    if (forstaGang(s, 'skordForst')) { log(s, `${p.name} skördade byns första ${d.namn.toLowerCase()}.`, 'world', [p.id]); notis(s, 'skord', `${p.name} skördade byns första ${d.namn.toLowerCase()} på fältet.`, [p.id], rutaXY(f, k)); /* (steg 12.1.137) */ if (at === p) minnasFor(p, `Skördade byns första ${d.namn.toLowerCase()}`, BEDRIFT.forst); }
    gain(s, at, 'vaxtrest', 1); // växtresterna (steg 9.7.5)
    f.r![k] = (d as GrodaDef).flerarig ? { st: 'vaxer', g: r.g, v: (d as GrodaDef).ater ?? ODLING.flerAter, fu: r.fu } : { st: 'bereda' }; // en flerårig gröda växer igen (steg 9.7.9), annars grävs jorden upp
  }
}
// skörden som en besökare hjälper till med (steg 16.3.359, vackthjalp.ts): de mogna rutorna på fälten som har en levande ägare
const mogna = (s: State) => faltOf(s).filter(f => agareLever(s, f)).flatMap(f => rutorAv(f).flatMap((r, k) => r.st === 'mogen' ? [{ f, k, ...rutaMitt(f, k) }] : []));
// så stor del av grödan på byns fält som är mogen och väntar på att skördas (0–1)
export function mogenAndel(s: State) {
  let vaxer = 0;
  for (const f of faltOf(s)) for (const r of rutorAv(f)) if (r.st === 'vaxer') vaxer++;
  const n = mogna(s).length;
  return n ? n / (n + vaxer) : 0;
}
// den närmaste mogna rutan för p, om hen kan skörda just nu: som en bybo (ljust, vuxen och kan odla)
export function mogenNara(s: State, p: Person) {
  if (!isLight(s.now) || !kanOdla(s, p)) return undefined;
  let bast: { f: Falt; k: number; x: number; y: number; d: number } | undefined;
  for (const m of mogna(s)) { const d = Math.hypot(m.x - p.x, m.y - p.y); if (!bast || d < bast.d) bast = { ...m, d }; }
  return bast;
}
// p skördar de mogna rutorna inom nara rutor, den närmaste först, som en bybo (ODLING.skordaMin och farten), och skörden är ägarens
export function skordaAt(s: State, p: Person, dtSec: number, nara: number) {
  let t = dtSec * SEC * fart(s, p, 'mogen');
  while (t > 0) {
    const m = mogenNara(s, p);
    if (!m || m.d > nara) break;
    const r = rutorAv(m.f)[m.k];
    r.kvar ??= minPer('mogen');
    m.f.rord = s.now;
    if (t < r.kvar - 1) { r.kvar -= t; break; }
    t -= r.kvar; r.kvar = undefined;
    rutaKlar(s, p, m.f, m.k, byId(s, m.f.agare));
    sammanfatta(m.f);
  }
  ova(s, p, 'odling', dtSec / HOUR_S * ODLING.skillOvning * (0.4 + stat(p, 'intelligens', s.now) / 20));
}
// skörden på en ruta mot de andra fältens skörd per ruta hittills (f.gav): minst dubbelt så mycket som deras medel (fynd 343)
export function gavDubbelt(s: State, f: Falt, y: number) {
  const andra = faltOf(s).filter(q => q !== f && (q.gav?.[1] ?? 0) > 0);
  if (!andra.length) return false;
  return y >= 2 * andra.reduce((sum, q) => sum + q.gav![0] / q.gav![1], 0) / andra.length;
}
// frön tillbaka från ruta k (steg 3.10.23.3): fron är snittet, och rutan ger hela frön, slaget fram ur byns frö, fältet, rutan
// och när grödan mognade (ingen slump dras, så att spelet och ikappräkningen blir lika)
export const froTillbaka = (s: State, f: Falt, k: number, d: GrodaDef, mogen = f.mogen) => Math.floor(d.fron) + (hash(s.seed ^ 0x51f7 ^ Math.imul(f.id, 7919), k, Math.floor((mogen ?? 0) / HOUR)) < d.fron % 1 ? 1 : 0);
// arbetet är slut: behöver ägaren ett större fält och inget på fältet väntar, växer det
export function finishOdla(s: State, p: Person, tk: Task) {
  const f = faltById(s, tk.ref);
  if (!f) return;
  f.rord = s.now;
  if (!rutorAv(f).some(r => r.st === 'roja' || r.st === 'mogen')) storre(s, p, f);
  sammanfatta(f);
}
// behöver ägaren ett större fält och har frön till det, växer fältet utåt med en hel rad i taget, och bara när alla rutor i raden
// är fria (steg 16.3.27); rutorna röjs först. Ett äldre fält med en halv sista rad fyller först den
function storre(s: State, p: Person, f: Falt) {
  const mal = iRader(f.w, Math.min(ODLING.faltMax, storlek(s, p)));
  let n = f.n;
  const gr = byGrans(s), radFri = (fran: number, till: number) => { for (let k = fran; k < till; k++) { const r = rutaXY(f, k); if (!rutaFri(s, gr, r.x, r.y)) return false; } return true; };
  for (let till = Math.ceil((n + 1) / f.w) * f.w; till <= mal && radFri(n, till); till += f.w) n = till;
  if (n <= f.n) return;
  const fore = f.n;
  rutorAv(f);
  f.n = n; s.byggV = (s.byggV ?? 0) + 1;
  for (let k = fore; k < n; k++) f.r![k] = { st: 'roja' };
  noteraFore(s, f, fore);
}
// varför en gröda dog: ordet i raden och namnet i byns statistik
const FORLUST = {
  frost: { ord: 'Frosten', stat: 'frostdod' }, rota: { ord: 'Rötan', stat: 'ruttnat' }, torka: { ord: 'Torkan', stat: 'vissnat' },
  flod: { ord: 'Översvämningen', stat: 'drankt falt' }, eld: { ord: 'Elden', stat: 'brant falt' }, tornado: { ord: 'Tornadon', stat: 'tornado falt' },
  faglar: { ord: 'Fåglarna', stat: 'fagelAt' }, harar: { ord: 'Hararna', stat: 'hareAt' }, sjukdom: { ord: 'Sjukdomen', stat: 'vaxtsjukDod' },
} as const;
// raden i loggen: grödans bestämda form (bf), och ägarens fält (steg 16.1.96)
export const forlustRad = (orsak: keyof typeof FORLUST, d: GrodaDef, agare?: string) => `${FORLUST[orsak].ord} tog ${d.bf} på ${agare ? agare + 's' : 'ett'} fält.`;
// grödan är borta (FORLUST) på rutorna (alla med gröda, eller de i rutor): de ska sås igen
function forlorad(s: State, f: Falt, orsak: keyof typeof FORLUST, rutor?: Set<number>) {
  const r = rutorAv(f), ks: number[] = [];
  for (let k = 0; k < f.n; k++) if ((r[k].st === 'vaxer' || r[k].st === 'mogen') && (!rutor || rutor.has(faltRuta(f, k)))) ks.push(k);
  if (!ks.length) return;
  const d = GRODOR[r[ks[0]].g!], agare = s.people.find(q => q.id === f.agare);
  log(s, forlustRad(orsak, d, agare?.name), 'world', agare ? [agare.id] : undefined);
  count(s, FORLUST[orsak].stat);
  skordTanke(s, f, agare, 'missvaxt'); // (steg 12.1.131)
  for (const k of ks) r[k] = { st: 'sa' };
  f.rord = s.now; // gräset börjar ta fältet först nu, när det står utan gröda (inte från sådden)
  sammanfatta(f);
}

// odlaren och familjen som lever av fältet får tanken om skörden (steg 12.1.131), och deras tro minns den goda skörden (tr.skord)
function skordTanke(s: State, f: Falt, odlare: Person | undefined, t: 'godSkord' | 'missvaxt') {
  const ag = byId(s, f.agare), fam = living(s).filter(q => q === odlare || !!ag && (q === ag || q.id === ag.partner || isParent(ag, q)));
  for (const q of fam) {
    tanke(q, t, s.now);
    if (t === 'godSkord') { const tr = troOf(s, q.tro); if (tr) tr.skord = s.now; } // den goda skörden lyfter fram högtiden i trons förslag (steg 16.3.301)
  }
}
// grödan på fältet brann i en eldsvåda (brand.ts, steg 3.8.5)
export function faltBrann(s: State, f: Falt) { forlorad(s, f, 'eld'); }
// tornadon (steg 6.4.11) förstör grödan på rutorna den går över
export function faltTornado(s: State, rutor: Set<number>) {
  for (const f of faltOf(s)) forlorad(s, f, 'tornado', rutor);
}

// varje timme (steg.ts): grödorna växer ruta för ruta när det är varmt nog och dör i frost eller ruttnar, och ett fält där inget
// växer och som ingen sköter blir gräs igen. Inget träd växer på rutorna som röjts
// dt: sekunderna sedan sist (steg 12.1.107: tillväxten, fukten och chanserna räknas per tid)
export function stepOdling(s: State, dt = 3600) {
  const tim = dt / 3600;
  kornUpptackt(s);
  jordTimme(s, tim); // bördigheten och fukten (steg 9.7.2)
  if (!s.falt?.length) return;
  const temp = temperature(s), g = groundOf(s);
  for (const f of [...s.falt]) {
    const r = rutorAv(f);
    for (let k = 0; k < f.n; k++) if (r[k].st !== 'roja') { const i = faltRuta(f, k); g.trees[i] = 0; g.cover[i] = 0; }
    const grodor = r.some(x => x.st === 'vaxer' || x.st === 'mogen');
    if (grodor) {
      const frost = new Set<number>();
      for (let k = 0; k < f.n; k++) if ((r[k].st === 'vaxer' || r[k].st === 'mogen') && !(GRODOR[r[k].g!] as GrodaDef).flerarig && temp < GRODOR[r[k].g!].frost) frost.add(faltRuta(f, k)); // bara grödans egen frostgräns, också i istiden (steg 16.3.198); den fleråriga vilar i stället (steg 9.7.9)
      if (frost.size) forlorad(s, f, 'frost', frost);
      if (s.flod) { const fl = new Set(faltRutor(f).filter(i => iVattnetNu(s, i))); if (fl.size) forlorad(s, f, 'flod', fl); } // steg 3.8.3 (flod.ts)
      skadedjur(s, f, dt); // fåglarna och hararna (steg 9.7.11)
      vaxtsjukdom(s, f, dt); // växtsjukdomen (steg 9.7.12)
      const rutt = new Set<number>();
      for (let k = 0; k < f.n; k++) if (r[k].st === 'mogen' && skordAndel(s, f, k) <= 0) rutt.add(faltRuta(f, k));
      if (rutt.size) forlorad(s, f, 'rota', rutt);
      // en växande ruta som torkat ut vissnar (steg 3.8.2 och 12.1.79): under torkan sjunker fukten, och den som vattnar räddar rutorna (torst.ts)
      const torr = new Set<number>();
      for (let k = 0; k < f.n; k++) if (r[k].st === 'vaxer' && (r[k].fu ?? 1) <= 0) torr.add(faltRuta(f, k));
      if (torr.size) forlorad(s, f, 'torka', torr);
      if (temp > ODLING.vaxGrad) for (const x of r) if (x.st === 'vaxer' && x.sj === undefined) { /* en sjuk planta växer inte (steg 9.7.12) */ x.v = Math.min(1, (x.v ?? 0) + vaxtFaktor(s) * fuktFaktor(x.fu, GRODOR[x.g!].fukt) * kravFaktor(s, f, r.indexOf(x), x.g!, temp) * tim / (GRODOR[x.g!].dygn * 24)); if (x.v >= 1) { x.st = 'mogen'; x.m = s.now; x.v = undefined; } } // fortare i blöt mark (steg 2.11.1)
      sammanfatta(f);
      continue;
    }
    if (s.now - f.rord > ODLING.grasDygn * DAY) {
      s.falt = s.falt.filter(q => q !== f);
      enPerRuta(s); // rutorna bredvid lagret hör nu till förrådet, och det som låg på fältet får en ruta var (som när förrådet växer över marken)
      s.byggV = (s.byggV ?? 0) + 1;
      log(s, 'Ett fält som ingen skött har vuxit igen med gräs.', 'world');
      count(s, 'faltIgen');
    }
  }
}
// de vilda grödorna (lager i FYND, steg 3.10.23.8): grödan i GRODOR vars frön de ger, och maten man får när man plockar
export const VILDA = {
  vildrova: { groda: 'rovor', mat: 'rotter' }, // små rötter
  arter: { groda: 'arter', mat: 'arter' }, // ärtor
  vildlok: { groda: 'lok', mat: 'lok', mat_: true }, // löken är mat (Smak) och plockas också efter matbristen, som nötterna
  hassel: { groda: 'hassel', mat: 'notter', mat_: true }, // den vilda hasseln (steg 9.7.14): nötterna är mat och plockas när byn behöver mat (steg 10.2.43), och kan också sättas // löken (steg 9.6.20): lökarna som sparas sätts på fältet
} satisfies Record<string, { groda: GrodaSlag; mat: string; mat_?: true }>;
const VILDA_IDS = Object.keys(VILDA) as (keyof typeof VILDA)[];
// fröna grödorna sås med
export const FROSORTER = [...new Set(Object.values(GRODOR).map(g => g.fro))];

// hur många familjer byn plockar vilda frön åt (steg 3.10.23.3): de som kan odla och saknar fält. Innan någon i byn kan odla
// räknas alla familjer med en vuxen, så att plockandet ger tankar på odling. En gång i timmen (regel 4)
const famCache = fragMinne<{ key: number; n: number }>();
export function fronFamiljer(s: State) {
  const key = Math.floor(s.now / HOUR), c = famCache.get(s);
  if (c && c.key === key) return c.n;
  const vuxna = vuxnaOf(s), kan = vuxna.some(p => knows(p, 'odling')), sedda = new Set<number>();
  let n = 0;
  for (const p of vuxna) {
    if (sedda.has(p.id) || (kan && !knows(p, 'odling'))) continue;
    for (const q of familjOf(s, p.id)) sedda.add(q.id);
    if (!faltOf(s).some(f => f.agare === p.id) && !familjFalt(s, p)) n++;
  }
  famCache.set(s, { key, n });
  return n;
}
// fröna som sås på fälten (steg 15.1.210): sorterna med plats 'falt'. Krukornas och lådornas frön sparas inte till sådden
export const FALTFRO = [...new Set((Object.values(GRODOR) as GrodaDef[]).filter(g => (g.plats ?? 'falt') === 'falt').map(g => g.fro))];
const FALTFRO_SET = new Set(FALTFRO);
const VILD_GRODOR = new Set<string>(Object.values(VILDA).map(v => v.groda));
// familjens sort (steg 15.1.210): den sort i grodorNu som familjen äger flest frön av, annars den som växer vilt. En gång i timmen
// per person (regel 4)
const sortCache = fragMinne<{ key: number; gr: GrodaSlag[]; m: Map<number, string | undefined> }>();
export function familjSort(s: State, p: Person): string | undefined {
  const key = Math.floor(s.now / HOUR);
  let c = sortCache.get(s);
  if (!c || c.key !== key) sortCache.set(s, c = { key, gr: grodorNu(s), m: new Map() });
  if (c.m.has(p.id)) return c.m.get(p.id);
  const fam = familjOf(s, p.id);
  let best: string | undefined, bn = 0;
  for (const g of c.gr) { const k = GRODOR[g].fro, n = fam.reduce((a, q) => a + ownsAmount(s, q, k), 0); if (n > bn) { bn = n; best = k; } }
  if (!best) { const g = c.gr.find(q => VILD_GRODOR.has(q)); best = g ? GRODOR[g].fro : undefined; }
  c.m.set(p.id, best);
  return best;
}
// rutorna med fröet k på fälten som ägs av någon i fam
const rutorMed = (s: State, k: string, fam?: Person[]) => { let n = 0; for (const f of faltOf(s)) if (f.groda && GRODOR[f.groda].fro === k && (!fam || fam.some(q => q.id === f.agare))) n += f.n; return n; };
// det p behåller av fröet k (BRUK_UTSADE, steg 15.1.210): rutorna med k på familjens fält, och för en familj utan fält ett minsta
// fält av familjens sort, minus det de andra i familjen äger. Utsädet räknas på ett ställe: ett fältfrö är värt att behålla så länge
// någon i byn ska så det, eller en teknik väntar på det (teknikBruk, steg 16.3.552), så p behåller också sin del av byns utsäde (utsade) som det de andra har inte täcker (granskaren efter 16.3)
export function utsadeBehall(s: State, p: Person, k: string) {
  if (!FALTFRO_SET.has(k)) return 0;
  const fam = familjOf(s, p.id);
  let rutor = rutorMed(s, k, fam);
  if (!fam.some(q => faltOf(s).some(f => f.agare === q.id)) && familjSort(s, p) === k) rutor += ODLING.faltMin;
  let andra = 0;
  for (const q of fam) if (q !== p) andra += ownsAmount(s, q, k);
  const eget = ownsAmount(s, p, k), byns = Math.min(eget, Math.max(utsade(s, k), teknikBruk(s, k)) - (amountOf(s, k) - eget));
  return Math.max(0, Math.ceil(rutor * ODLING.froPerRuta - andra), Math.ceil(byns - 1e-9));
}
// familjerna utan fält per sort (som fronFamiljer), en gång i timmen
const famSortCache = fragMinne<{ key: number; m: Map<string, number> }>();
function famUtanFalt(s: State) {
  const key = Math.floor(s.now / HOUR), c = famSortCache.get(s);
  if (c && c.key === key) return c.m;
  const vuxna = vuxnaOf(s), kan = vuxna.some(p => knows(p, 'odling')), sedda = new Set<number>(), m = new Map<string, number>();
  for (const p of vuxna) {
    if (sedda.has(p.id) || (kan && !knows(p, 'odling'))) continue;
    for (const q of familjOf(s, p.id)) sedda.add(q.id);
    if (faltOf(s).some(f => f.agare === p.id) || familjFalt(s, p)) continue;
    const k = familjSort(s, p);
    if (k) m.set(k, (m.get(k) ?? 0) + 1);
  }
  famSortCache.set(s, { key, m });
  return m;
}
// utsädet (steg 10.2.32, 15.1.210): fröna av sorten k till fälten byn har och planerar. Varje fält sås om med sin gröda, och varje
// familj som saknar fält får ett minsta fält av sin sort (familjSort). Det sparas (går inte i krukan, brygden eller kvarnen) och
// plockas tills byn har det. Bara fältens frön
export function utsade(s: State, k: string) {
  if (!FALTFRO_SET.has(k)) return 0;
  return Math.ceil((rutorMed(s, k) + (famUtanFalt(s).get(k) ?? 0) * ODLING.faltMin) * ODLING.froPerRuta);
}
// hur mycket som fattas av ett frö till utsädet, 0 till 1, med dem som bärs (bar)
const froFattas = (s: State, k: string, bar?: Partial<Record<string, number>>) => { const vill = utsade(s, k); return vill > 0 ? Math.max(0, 1 - (amountOf(s, k) + (bar?.[k] ?? 0)) / vill) : 0; };
// de vilda fröna (steg 13.8.7): bristen på de frön som växer vilt, den största över sorterna. Det som inte växer vilt (kornet från
// handlarna) går inte att plocka och väger inte i plockandet
export function vildBrist(s: State, bar?: Partial<Record<string, number>>) {
  let b = 0;
  for (const k of VILDA_IDS) b = Math.max(b, froFattas(s, GRODOR[VILDA[k].groda].fro, bar));
  return b;
}
// hur mycket av utsädet som fattas, 0 till 1 (steg 13.8.6, 15.1.210): den största bristen över sorterna. Fröna har ingen buffert
// utan följer vad fälten och familjernas fält saknar
export function froBrist(s: State, bar?: Partial<Record<string, number>>) {
  let b = 0;
  for (const k of FALTFRO) { const vill = utsade(s, k); if (vill > 0) b = Math.max(b, 1 - (amountOf(s, k) + (bar?.[k] ?? 0)) / vill); }
  return Math.max(0, b);
}

// var man plockar vilda frön med flit (val.ts, steg 2.10.11): den rikaste rutan med vilda grödor inom en halv dags gång,
// och närmare är bättre. Ingen när byn har nog frön eller inget växer. Platsen räknas en gång i timmen och är samma för alla
// (regel 4), tills den är tömd: då väljs en ny (steg 16.3.262), så att nästa som går inte kommer till en tom ruta
const vildCache = fragMinne<{ key: number; at?: { x: number; y: number } }>();
export function vildFronPlats(s: State) {
  if (vildBrist(s) <= 0) return undefined;
  const key = Math.floor(s.now / HOUR), c = vildCache.get(s);
  if (c && c.key === key && (!c.at || vildaFronVaxer(s, c.at.x, c.at.y))) return c.at;
  const mid = bynsMitt(s), fattas = new Map(VILDA_IDS.map(k => [k, froFattas(s, GRODOR[VILDA[k].groda].fro)]));
  let at: { x: number; y: number } | undefined, bs = 0;
  for (let y = Math.max(0, Math.floor(mid.y - PLATS.dagY)); y < Math.min(H, mid.y + PLATS.dagY); y++) for (let x = Math.max(0, Math.floor(mid.x - PLATS.dagX)); x < Math.min(W, mid.x + PLATS.dagX); x++) {
    let r = 0;
    for (const k of VILDA_IDS) if (fattas.get(k)! > 0) r += richness(s, k, x + 0.5, y + 0.5) * fattas.get(k)!; // platsen efter bristen: de grödor vars frön fattas, mer ju mer som fattas
    if (r <= 0) continue;
    const sc = r / (1 + utanforByn(s, x, y) / ODLING.vildAvst);
    if (sc > bs && vildaFronVaxer(s, x, y)) { bs = sc; at = { x: x + 0.5, y: y + 0.5 }; }
  }
  vildCache.set(s, { key, at });
  return at;
}

// turens mål för den som plockar vilda frön (rundMal i rundmal.ts): fröna de vilda grödorna ger, och om någon av de grödor vars frön
// fattas växer rikt nog på rutan (ODLING.froLeta). Samma fråga för platsen turen går till (vildFronPlats) och för rutorna på rundan (malHar)
export const vildaFro = () => [...new Set(VILDA_IDS.map(k => GRODOR[VILDA[k].groda].fro))];
export const vildaFronVaxer = (s: State, x: number, y: number, bar?: Partial<Record<string, number>>) =>
  VILDA_IDS.some(k => rikNu(s, k, Math.floor(x) + 0.5, Math.floor(y) + 0.5) >= ODLING.froLeta && froFattas(s, GRODOR[VILDA[k].groda].fro, bar) > 0);
// ett plock medan man samlar (UTFALL samla i steg.ts, steg 16.3.262): varje vild gröda där man står ger ett frö till sin gröda med
// en chans (ODLING.froPlock gånger hur rikt den växer och kunnigheten), och ibland lite mat (ODLING.vildMat), och platsen töms lite. Den som plockar tänker på odling (steg 2.10.11). När byn har nog plockar man
// och tänker ändå, men tar inte med sig fler och lämnar platsen. Svaret är det man tar med sig: frön och mat per sak
export function froFynd(s: State, p: Person, tk: Task) {
  const ta = vildBrist(s, tk.items) > 0;
  let brist: boolean | undefined; // nötterna tas med när maten i förrådet räcker kortare än bufferten (steg 10.2.43); räknas först när det frågas
  const matBrist = () => brist ??= foodDays(s) < buffert(s, 'mat');
  const sk = kunnighet(p.skill.samla) * ODLING.froPlock, ut: Record<string, number> = {};
  let vaxer = false, n = 0;
  for (const k of VILDA_IDS) {
    const r = richness(s, k, tk.tx, tk.ty);
    if (r <= 0) continue;
    vaxer = true;
    if (rnd(s, 'arbete', p) >= sk * r / FYND[k].topp) continue; // inget frö i det här plocket
    n++;
    const v = VILDA[k], fro = GRODOR[v.groda].fro;
    // fröna tas med per sort, så länge den sorten fattas i utsädet (froFattas); de andra lämnas (granskaren efter 16.3)
    if (!(froFattas(s, fro, tk.items) > 0) && !((VILDA[k] as { mat_?: true }).mat_ && matBrist())) continue; // nötterna är mat och plockas efter matbristen
    takeFrom(s, k, tk.tx, tk.ty, ODLING.froUttag);
    ut[fro] = (ut[fro] ?? 0) + 1;
    if (rnd(s, 'arbete', p) < ODLING.vildMat) ut[v.mat] = (ut[v.mat] ?? 0) + 1;
  }
  if (!vaxer) return ut;
  if (n) count(s, 'vildgrodor', n);
  tankePa(s, p, 'odling', ODLING.froTank);
  if (ta && n && forstaGang(s, 'froForst')) log(s, `${p.name} tog med sig frön från de vilda grödorna. De går inte att äta.`, 'world', [p.id]);
  return ut;
}
import { TEK, upptack } from './teknik';
import { grundvarde } from './varde';
import { portioner } from './mattimme';
import { foodDays, kroppensMat } from './ekonomi';
import { FORRADSMAL, buffert } from './forradsmal';

// ---------- jordens värden (steg 9.7.2, Odlingen i detalj: Jorden) ----------
// Bördigheten ligger i marken (s.bord, bara de rutor där den inte är full) och finns kvar när fältet växer igen: den sjunker med
// varje skörd och kommer långsamt tillbaka där inget växer. Den drar ner skörden (bordSkord). Fukten finns per ruta på fältet:
// den stiger med regnet och närheten till vatten och sjunker i värmen, och under torkan mot noll. Båda syns när man håller musen över rutan
export const JORD = balans('jord', {
  skord: 0.08, // så mycket av bördigheten tar en skörd
  ater: 0.03, // så mycket kommer tillbaka per dygn där inget växer
  minSkord: 0.6, // på helt utarmad jord ger skörden så här stor del
  regn: 0.08, // så mycket fuktigare i timmen när det regnar
  torka: 0.01, // så mycket torrare i timmen vid 15 grader, mer i värme
  nara: 0.03, // fukten dras så här mycket i timmen mot närheten till vatten
  naraRutor: 8, // vatten närmare än så här många rutor gör jorden fuktigare ...
  torrMark: 0.35, // ... och längre bort dras fukten mot så här mycket
  fuktKans: 0.8, fuktMin: 0.4, // grödan växer 1 − fuktKans × skillnaden mot sin bästa fukt gånger så fort, minst fuktMin (steg 9.7.3)
  vattenKost: 0.25, vattenMax: 16, // ett fält räknas så här många rutor längre bort per ruta från vattnet (högst vattenMax), när platsen väljs (steg 9.7.4)
  vattnaMarg: 0.15, // man vattnar rutor som är så här mycket torrare än det man vattnar till
  karlRutor: 5, // en mellanstor lerkruka räcker till så här många rutor (säcken: TORKA.sackRutor)
  gissa: 0.8, // den som inte har lärdomen vattnar till så här blött
  larFukt: 0.1, // så mycket av lärdomen om fukten får den som skördar en ruta som växte i rätt fukt
});
export const bordighet = (s: State, i: number) => s.bord?.[i] ?? 1;
export const bordSkord = (s: State, i: number) => JORD.minSkord + (1 - JORD.minSkord) * bordighet(s, i);
export const fuktAv = (f: Falt, k: number) => rutorAv(f)[k]?.fu ?? 0.5;
// närheten till vatten (0–1): 1 vid stranden
const vattenNara = (s: State, i: number) => JORD.torrMark + (1 - JORD.torrMark) * clamp(1 - djupOf(s.seed).land[i] / JORD.naraRutor, 0, 1); // fukten jorden dras mot
function jordTimme(s: State, tim: number) {
  const temp = temperature(s), regn = vaderNu(s).nb > 0, torka = !!s.sjoTorr?.pa, odlat = new Set<number>();
  for (const f of faltOf(s)) {
    const r = rutorAv(f);
    for (let k = 0; k < f.n; k++) {
      const i = faltRuta(f, k), x = r[k], fu = x.fu ?? vattenNara(s, i) * 0.5 + 0.25;
      // under torkan regnar det inte och sjöarna sjunker: fukten sjunker så att en blöt ruta är torr på TORKA.fuktTim timmar
      x.fu = torka ? clamp(fu - tim / TORKA.fuktTim, 0, 1) : clamp(fu + ((regn ? JORD.regn : 0) - JORD.torka * Math.max(0.2, 1 + (temp - 15) / 10) + JORD.nara * (vattenNara(s, i) - fu)) * tim, 0, 1);
      if (x.st === 'vaxer' || x.st === 'mogen') odlat.add(i);
    }
  }
  for (const k in s.bord ?? {}) { const i = Number(k); if (odlat.has(i)) continue; const v = s.bord![i] + JORD.ater * tim / 24; if (v >= 1) delete s.bord![i]; else s.bord![i] = v; }
}
// skörden tar av bördigheten på rutan
function utarma(s: State, i: number) { (s.bord ??= {})[i] = Math.max(0, bordighet(s, i) - JORD.skord); }
import { djupOf } from './sjo';
import { vaderNu } from './vader';

// bästa fukten (steg 9.7.3): grödan växer långsammare ju längre fukten är från den den vill ha
export const fuktFaktor = (fu: number | undefined, ideal: number) => Math.max(JORD.fuktMin, 1 - JORD.fuktKans * Math.abs((fu ?? ideal) - ideal));
// den fukt p vattnar till (steg 9.7.4): den som har lärdomen vattnar till grödans bästa fukt, de andra gissar på blött
export const vattnaTill = (p: Person, g: GrodaSlag) => kn(p, 'fukt') >= 0.5 ? GRODOR[g].fukt : JORD.gissa;
import { kn, learnK } from './kunskap';

// vattningen (steg 9.7.4): rutorna på fältet som växer och är torrare än p vattnar till, de torraste först
export function torraRutor(f: Falt, p: Person) {
  const r = rutorAv(f), ut: number[] = [];
  for (let k = 0; k < f.n; k++) if (r[k].st === 'vaxer' && (r[k].fu ?? 0.5) < vattnaTill(p, r[k].g!) - JORD.vattnaMarg) ut.push(k);
  return ut.sort((a, b) => (r[a].fu ?? 0.5) - (r[b].fu ?? 0.5) || a - b);
}
// p är framme med vatten till högst n rutor och vattnar en i taget, den torraste först (steg 16.3.199): ODLING.vattnaMin per ruta,
// och rutan får fukten när den är klar. Den som avbryts har vattnat de rutor hen hann med
export function borjaVattna(s: State, p: Person, tk: Task, n: number) {
  const f = faltById(s, tk.ref);
  tk.vattnar = { n: f ? Math.min(n, torraRutor(f, p).length) : 0 };
  tk.phase = 'do'; vattnaTid(s, p, tk);
}
// uppgiften är slut när rutorna som är kvar är vattnade
const vattnaTid = (s: State, p: Person, tk: Task) => { const v = tk.vattnar!; tk.until = s.now + (v.n > 0 ? ((v.kvar ?? ODLING.vattnaMin * MIN) + (v.n - 1) * ODLING.vattnaMin * MIN) / handFart(p) : 0); };
export function vattnaSteg(s: State, p: Person, tk: Task, dtSec: number) {
  const v = tk.vattnar, f = faltById(s, tk.ref);
  if (!v) return;
  let t = dtSec * SEC * handFart(p);
  while (t > 0 && v.n > 0) {
    const k = f && torraRutor(f, p)[0];
    if (f === undefined || k === undefined) { v.n = 0; break; } // fältet är borta, eller regnet har vattnat resten
    v.kvar ??= ODLING.vattnaMin * MIN;
    if (t < v.kvar - 1) { v.kvar -= t; break; } // en millisekund kvar räknas som klar (avrundningen)
    t -= v.kvar; v.kvar = undefined; v.n--; v.gjort = (v.gjort ?? 0) + 1;
    const r = rutorAv(f)[k];
    r.fu = Math.max(r.fu ?? 0, vattnaTill(p, r.g!));
    (f.skott ??= [])[k] = Math.round(s.now); gjort(s, p, 'odlat', 1);
    if (forstaGang(s, 'vattnadeRutor')) log(s, `${p.name} vattnade rutorna på fältet, så att grödan fick rätt fukt.`, 'world', [p.id]); // (forstaGang räknar varje ruta)
  }
  ova(s, p, 'odling', dtSec / HOUR_S * ODLING.skillOvning * (0.4 + stat(p, 'intelligens', s.now) / 20)); // som det andra arbetet på fältet
  vattnaTid(s, p, tk);
}
import { REST } from './rester';
import { paStrak } from './strak';

// grödans krav (steg 9.7.8): en krävande gröda växer inte alls där bördigheten är för låg, och utanför sina temperaturer
// växer den hälften så fort
export function kravFaktor(s: State, f: Falt, k: number, g: GrodaSlag, temp: number) {
  const d = GRODOR[g] as GrodaDef;
  if (d.bord !== undefined && bordighet(s, faltRuta(f, k)) < d.bord) return 0;
  if (d.varm && (temp < d.varm[0] || temp > d.varm[1])) return 0.5;
  return 1;
}

// ---------- staketet (steg 9.7.10, Odlingen i detalj: Det som hotar fältet) ----------
// En byggdel som djuren inte går över: en rad av pinnar och slanor av grenar på rutorna runt fältet. Folk kliver över den.
// Den som kan tekniken Staket och har grenar sätter en ruta i taget (STAKET.min minuter) runt familjens fält, tills fältet är inhägnat
// materialet och minuterna är receptets (raden staket i RECEPT, steg 16.3.313), så att talen står på ett ställe
export const STAKET = { min: RECEPT.staket.min, grenar: RECEPT.staket.av.grenar } as const;
const staketSet = new WeakMap<State, { n: number; set: Set<number> }>();
export const harStaket = (s: State, i: number) => { const l = s.staket ?? []; let c = staketSet.get(s); if (!c || c.n !== l.length) staketSet.set(s, c = { n: l.length, set: new Set(l) }); return c.set.has(i); };
// rutorna runt fältet (utanför det, på land) som ska ha staket
export function staketRutor(s: State, f: Falt) {
  const egna = new Set(faltRutor(f)), t = getMap(s.seed).tiles, ut = new Set<number>();
  for (const i of egna) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const x = i % W + dx, y = Math.floor(i / W) + dy, j = y * W + x;
    if (!inMap(x, y) || egna.has(j) || t[j] === T.Vatten) continue;
    ut.add(j);
  }
  return [...ut].sort((a, b) => a - b);
}
export const faltInhagnat = (s: State, f: Falt) => staketRutor(s, f).every(i => harStaket(s, i));
// nästa staketruta p sätter: runt det av familjens fält där staketet är värt mest (varde: staketVarde i teknikvarde.ts), när hen kan
// tekniken och har grenar. Är fälten lika värda tas det första
export function staketVal(s: State, p: Person, varde: (f: Falt) => number = () => 0) {
  if (!knows(p, 'staket') || getable(s, p, 'grenar') < STAKET.grenar || !isLight(s.now)) return undefined;
  let bast: { f: Falt; i: number; v: number } | undefined;
  for (const f of familjensFalt(s, p)) { const i = staketRutor(s, f).find(j => !harStaket(s, j)); if (i === undefined) continue; const v = varde(f); if (!bast || v > bast.v) bast = { f, i, v }; }
  return bast;
}
export function staketKlar(s: State, p: Person, i?: number) {
  if (i === undefined || harStaket(s, i) || getable(s, p, 'grenar') < STAKET.grenar) return;
  takeMaterial(s, p, 'grenar', STAKET.grenar);
  (s.staket ??= []).push(i);
  if (forstaGang(s, 'staket')) log(s, `${p.name} satte upp byns första staket runt fältet.`, 'world', [p.id]);
}

// ---------- skadedjuren och fågelskrämman (steg 9.7.11) ----------
// Fåglar äter fröna (en ruta som nyss såtts) och harar plantorna (en ruta som vuxit en bit), med en chans per ruta och timme.
// Staketet (faltInhagnat) håller hararna ute och fågelskrämman fåglarna; fåglarna vänjer sig inte vid den. Hararna är fler där
// det finns mycket vilt. Slumpen är slagen ur byns frö, fältet, rutan och timmen, så att spelet och ikappräkningen blir lika
export const SKADEDJUR = balans('skadedjur', {
  fagel: 0.004, // chansen i timmen att fåglarna tar fröna på en ruta som vuxit mindre än fro
  hare: 0.003, // chansen i timmen att hararna tar plantan på en ruta som vuxit mer, gånger viltet på platsen
  fro: 0.2, // så långt har grödan vuxit när den inte längre är frön för fåglarna
});
export const harSkramma = (s: State, f: Falt) => (s.skramma ?? []).includes(f.id);
// chansen i timmen att hararna tar plantan på kartrutan i: fler där det finns mycket vilt
const hareChans = (s: State, i: number) => SKADEDJUR.hare * (0.3 + Math.min(1.2, richness(s, 'jakt', i % W, Math.floor(i / W))));
// det skadedjuren väntas ta av skörden på ruta k innan den är mogen, i silver (steg 16.3.552): risken under de timmar som är kvar av
// tiden då de äter den (fron: fåglarna medan den är frön, annars hararna sedan) gånger det rutan ger. Bara det som växer och inte är flerårigt
export function skadeVantas(s: State, f: Falt, k: number, fron: boolean) {
  const r = rutorAv(f)[k], d = r.st === 'vaxer' ? GRODOR[r.g!] as GrodaDef : undefined;
  if (!d || d.flerarig) return 0;
  const v = r.v ?? 0, del = fron ? Math.max(0, SKADEDJUR.fro - v) : 1 - Math.max(SKADEDJUR.fro, v);
  return (1 - Math.pow(1 - (fron ? SKADEDJUR.fagel : hareChans(s, faltRuta(f, k))), del * d.dygn * 24)) * d.perRuta * grundvarde(d.sak);
}
function skadedjur(s: State, f: Falt, dt: number) {
  const r = rutorAv(f), h = Math.floor(s.now / HOUR), fagel = new Set<number>(), hare = new Set<number>(), stangt = faltInhagnat(s, f), skramma = harSkramma(s, f);
  for (let k = 0; k < f.n; k++) {
    if (r[k].st !== 'vaxer' || (GRODOR[r[k].g!] as GrodaDef).flerarig) continue;
    const i = faltRuta(f, k), u = hash(s.seed ^ 0x3a17, i, h), fro = (r[k].v ?? 0) < SKADEDJUR.fro;
    if (fro && !skramma && u < chansTid(SKADEDJUR.fagel, 3600, dt)) fagel.add(i);
    else if (!fro && !stangt && u < chansTid(hareChans(s, i), 3600, dt)) hare.add(i);
  }
  if (fagel.size) forlorad(s, f, 'faglar', fagel);
  if (hare.size) forlorad(s, f, 'harar', hare);
}
export const skrammaHar = RECEPT.fagelskramma.av; // det fågelskrämman görs av: receptet (raden fagelskramma i RECEPT, steg 16.3.313)
// fågelskrämman: den som kan tekniken sätter upp en vid familjens fält som saknar en
export function skrammaVal(s: State, p: Person) {
  if (!knows(p, 'fagelskramma') || getable(s, p, 'grenar') < skrammaHar.grenar || getable(s, p, 'torrgras') < skrammaHar.torrgras || !isLight(s.now)) return undefined;
  return familjensFalt(s, p).find(f => !harSkramma(s, f) && rutorAv(f).some(r => r.st === 'sa' || r.st === 'vaxer'));
}
export function skrammaKlar(s: State, p: Person, id?: number) {
  const f = faltById(s, id);
  if (!f || harSkramma(s, f) || getable(s, p, 'grenar') < skrammaHar.grenar || getable(s, p, 'torrgras') < skrammaHar.torrgras) return;
  takeMaterial(s, p, 'grenar', skrammaHar.grenar); takeMaterial(s, p, 'torrgras', skrammaHar.torrgras);
  (s.skramma ??= []).push(f.id);
  if (forstaGang(s, 'skramma')) log(s, `${p.name} satte upp byns första fågelskrämma vid fältet.`, 'world', [p.id]);
}

// ---------- växtsjukdomen (steg 9.7.12, Det som hotar fältet) ----------
// En chans per ruta och timme, slagen ur byns frö, rutan och timmen, som stiger med fukten, med sjuka grannrutor och med många
// rutor av samma gröda på fältet, så att blandade grödor minskar risken. En sjuk planta växer inte och dör efter VAXTSJUK.dygn
export const VAXTSJUK = balans('vaxtsjuk', {
  risk: 0.00015, // chansen i timmen för en ruta med medelfukt, utan sjuka grannar och med blandade grödor ...
  fukt: 2, // ... gånger 1 + fukt × (fukten − 0,5) ...
  granne: 1.5, // ... gånger 1 + granne för varje sjuk grannruta ...
  samma: 1.5, // ... gånger 1 + samma × andelen av fältets grödor som är samma gröda
  dygn: 1.5, // så många dygn tills en sjuk planta dör
});
function vaxtsjukdom(s: State, f: Falt, dt: number) {
  const r = rutorAv(f), h = Math.floor(s.now / HOUR), vx = r.filter(x => x.st === 'vaxer' || x.st === 'mogen'), dod = new Set<number>();
  if (!vx.length) return;
  for (let k = 0; k < f.n; k++) {
    const x = r[k];
    if (x.st !== 'vaxer' && x.st !== 'mogen') continue;
    if (x.sj !== undefined) { if (s.now - x.sj >= VAXTSJUK.dygn * DAY) dod.add(faltRuta(f, k)); continue; }
    const grannar = [k - 1, k + 1, k - f.w, k + f.w].filter(j => j >= 0 && j < f.n && r[j].sj !== undefined).length;
    const samma = vx.filter(y => y.g === x.g).length / vx.length;
    const risk = VAXTSJUK.risk * Math.max(0, 1 + VAXTSJUK.fukt * ((x.fu ?? 0.5) - 0.5)) * (1 + VAXTSJUK.granne * grannar) * (1 + VAXTSJUK.samma * samma);
    if (hash(s.seed ^ 0x5b1c, faltRuta(f, k), h) < chansTid(risk, 3600, dt)) { x.sj = s.now; if (forstaGang(s, 'vaxtsjuk')) log(s, `En sjukdom har kommit på grödan på ett fält. De sjuka plantorna vissnar.`, 'world'); }
  }
  if (dod.size) forlorad(s, f, 'sjukdom', dod);
}
// ---------- fröna som går att så nu (steg 16.3.459) ----------
// rutorna där grödan g går att så nu: de på fälten där inget växer, och ett första fält till varje familj utan fält. En krävande gröda
// bara där jorden är bördig nog. Noll när ingen kan odla eller grödan inte hinner mogna
function rutorAttSa(s: State, g: GrodaSlag) {
  if (!mognar(g, dygnTillIstid(s)) || !living(s).some(p => kanOdla(s, p))) return 0;
  const bord = (GRODOR[g] as GrodaDef).bord;
  let n = 0;
  for (const f of faltOf(s)) rutorAv(f).forEach((r, k) => { if (r.st !== 'vaxer' && r.st !== 'mogen' && (bord === undefined || bordighet(s, faltRuta(f, k)) >= bord)) n++; });
  if (bord === undefined) for (const m of famUtanFalt(s).values()) n += m * forstaFaltet();
  return n;
}
// så stort är det första fältet
const forstaFaltet = () => ODLING.faltMin;
// så många av fröet k som går att så nu, vem som än kan grödan (försöken i teknik.ts, som väntar på fröet till en ny gröda)
export function froAttSa(s: State, k: string) {
  let n = 0;
  for (const g of Object.keys(GRODOR) as GrodaSlag[]) if (GRODOR[g].fro === k && paFalt(g)) n = Math.max(n, Math.ceil(rutorAttSa(s, g) * ODLING.froPerRuta));
  return n;
}
// så många av varje frö som byn har bruk för av grödorna den kan odla, räknat en gång i timmen: rutorna sås med den bästa grödan det
// finns frön till (grodaRuta), så ett frö behövs till de rutor som fröna av bättre grödor inte räcker till
const froBrukCache = new WeakMap<State, { key: string; m: Map<string, number> }>();
function froBruk(s: State, k: string) {
  const key = `${Math.floor(s.now / HOUR)}:${s.byggV ?? 0}`;
  let c = froBrukCache.get(s);
  if (c?.key !== key) {
    c = { key, m: new Map() };
    let tackt = 0;
    for (const g of grodorNu(s)) {
      const fro = GRODOR[g].fro, n = Math.ceil(Math.max(0, rutorAttSa(s, g) - tackt) * ODLING.froPerRuta);
      if (n > (c.m.get(fro) ?? 0)) c.m.set(fro, n);
      tackt += amountOf(s, fro) / ODLING.froPerRuta;
    }
    froBrukCache.set(s, c);
  }
  return c.m.get(k) ?? 0;
}
for (const k of FALTFRO) nyttVarubruk(k, s => froBruk(s, k));
utsadeKrok.av = utsade; utsadeKrok.behall = utsadeBehall; utsadeKrok.ar = k => FALTFRO_SET.has(k);
import { paMyr } from './myr'; // inget fält på myren (steg 12.1.1)
import { TANKELAGE } from './tankelage';
import { tanke } from './tankar';
