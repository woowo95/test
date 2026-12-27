import { horsel } from './halsa';
import { tingNas } from './lager';
import { upplev } from './uppvaxt';
import { personHand } from './personlogg';
import { KLADMATERIAL, kladAv } from './klader';
import { han, honom } from './ord';
import { lista, tal } from './ord';
import { delade, loggBer } from './berattelser';
import { ALDER, REL, ageOf, alive, budTillfalle, byId, count, forstaGang, getRel, gjortDygn, isKin, isParent, living, log, relKey, stat } from './folk';
import { clamp, pickViktat, rnd } from './slump';
import { klenod } from './kvalitet';
import { DAY, HOUR, Person, Rel, Skill, State } from './typer';
import { balans } from './balans';
import { tystFaktor } from './styre';
import { lognOmLedaren, oppnaSed } from './rost';
import type { Sed } from './seder';
import { vanaSumma } from './vanor';
import { ACTS, Act, vaken } from './handlingar';
import { isLight } from './tid';
import { vaderNu } from './vader';
import { fargKrok } from './fargkrok';
import { intryckKrok } from './kultlatt';

// Rykten (steg 3.3–3.4, "Rykten, anseende och minnet efter döden" i designdokumentet).
// Det någon gör (en händelse: stöld, slag, gåva, mästerverk …) blir ett intryck hos den som ser det (våldsam, tjuv, generös,
// skicklig …). Intrycket har en styrka (v) och en säkerhet (c), och de några viktigaste händelserna sparas som bevis. Intrycken
// sprids i samtal med den starkaste händelsen som exempel: den som hör det är mindre säker, ryktet blir svagare för varje led, och
// man överdriver det dåliga om den man ogillar och det goda om den man gillar. Den som får veta hur det var märker det och tror
// mindre på berättaren; den som ofta ertappas blir känd som lögnare. Man tiger om det dåliga för att skydda en vän eller släkting,
// och man berättar aldrig om sig själv. Intrycken ändrar bara relationen, inget annat beteende (9.6.2).
// Ryktbarheten (hur mycket man pratas om) och anseendet (gott eller ont) räknas ur intrycken och sparas inte.
// När någon dör lever intrycken av hen kvar med de viktigaste händelserna, och bleknar långsammare ju starkare de var (steg 3.4).
// Tycke och smak (steg 3.3.5): få har någon smak från början; den växer ur det man varit med om och ger lite glädje och lite drag i valen.
//
// Ur den långa kodkartan (steg 16.1.47):
// Rykten och intryck (steg 3.3, 3.4): registren `INTRYCK` (våldsam, tjuv, elak, lögnare, klåpare, lat, fattig, generös,
// hjälpsam, skicklig, flitig, rik, rättvis, orättvis, stark, feg, vargdödare: namn, tecken ±, vad det gör med relationen
// `op`, symbol `i_<slag>` i ikoner.ts; varje intryck har en pixelsymbol sedan steg 3.10.8, scenariot `ikoner`
// kontrollerar det) och `HANDELSER` (vilket intryck, vikt, text med {om}/{sak}, `prestation`, `bedrift`), blocket `RYKTE` (system
// 'rykten') och slumpföljden `rykte`. `handelse(s, p, h, offer?, sak?)` ger vittnena (vakna inom `syn`, och den det
// gällde) intrycket och ändrar deras relation till p; den det gällde har redan fått sin ändring. Krokar: stöld och gåvor
// (behov.ts), elakhet, slag, misshandel och dråp (humor.ts), mästerverk och usla saker (kvalitet.ts). Spridning:
// `skvaller` i `share` (minne.ts) berättar ett intryck (inte det dåliga om partner, släkt eller vän, `skyddar`);
// `beratta` gör b mindre säker (`troPa`, `lognFaktor`) och överdriver efter vad a tycker (aldrig mer än bevisen väger ×
// (1 + `over`)); den som vet bättre ertappar (`ertappad`: intrycket lögnare). Skitsnack (`skitsnack`, utbrottet i
// humor.ts) hittar på ett bevis (`falsk`). `glomRykten` låter intrycken blekna. Döden (`rykteDod` i liv.ts): bevisen
// kortas till `dodBev`, byn minns hen i loggen och `p.fame` får legend/ökänd (`dodSymbol` ★/☠); berättelser och legender
// efter led (`berattelseLed`, `legendLed`). Smak (steg 3.3.5): `p.smak` med 'a:'+handling och 'm:'+mat, `startSmak`,
// `stepSmak`, `smakMat` (behov.ts), `smakGift` (fynd.ts) och `smakDrag` i val.ts. Personrutan: delen Rykten, anseendet
// vid namnet (`anseendeSym`), sammanfattningen `anseendeText` ("Dåligt anseende: byn tycker att hen är …", av `som`
// eller `namn` och `betyder` i INTRYCK, steg 3.10.5) och lärdomarna som symboler (`LARDOMAR[k].ikon`, steg 3.3.6) i
// person.ts; klenoden (`klenod` i kvalitet.ts) i sak.ts. Räknas som `rykte_<slag>`. Scenariot `rykten`

// ---------- balanstal (regel 8) ----------
export const RYKTE = balans('rykte', {
  max: 14, // så många intryck om andra minns man högst; det svagaste trängs undan
  // de nya intrycken (steg 15.3.16)
  seglivSjuk: 0.8, // seglivad: sjukdomen hade kommit så här långt (grad, 1 = döden) när hen blev frisk ...
  seglivBlod: 0.55, // ... eller blodet var nere under så här mycket (döden vid HALSA.blodDod) innan såren läkte
  jamnar: 3, // gammal: de jämnåriga är födda högst så här många år (dygn) från hen
  yrkeMin: 3, // yrkesnamnen: den som är bäst i byn på en färdighet och har minst så här mycket i den ...
  yrkeForsprang: 2, // ... och så här mycket mer än den näst bästa är tydligt bäst
  bevMax: 3, // så många händelser sparas som bevis för ett intryck ...
  detalj: 0.4, // minnet av en död (steg 10.6.15): en händelse per så här mycket av intryckets styrka (styrka × säkerhet), minst 1 och högst bevMax; när minnet bleknar faller den minst viktiga först
  paminn: 0.2, // en påminnelse om en död höjer minnets säkerhet med så här stor del av det som fattas upp till full säkerhet, gånger tiden sedan förra påminnelsen delat med paminnDygn (högst 1)
  vMax: 1.5, // ett intryck är som starkast så här
  arv: 0.25, // så stor del av förälderns anseende räknas i barnets, gånger 1 + seden Härkomst och Förtjänst (steg 10.8.5)
  dampMin: 0.1, // så mycket blir som minst kvar av ett val som ett intryck dämpar (steg 10.8.4)
  pratOfta: 0.5, // i en pratsam by berättas rykten upp till så här mycket oftare, i en förtegen så här mycket mer sällan (steg 10.8.6)
  pratOppna: 20, // seden Pratsamhet och Förtegenhet låses upp när så här många dåliga rykten berättats i byn
  syn: 10, // de som var närmare än så här många rutor (och vakna) såg det som hände ...
  synDimma: 0.6, // ... och så här mycket kortare i den tätaste dimman (steg 3.7.11)
  sedVikt: 0.5, sedMin: 0.5, sedMax: 1.5, // gärningen väger gånger 1 + sedVikt × hur väl den stämmer med byns seder (−1 till 1), inom sedMin och sedMax (sedFaktor)
  sjalvSaker: 1, // den som såg det själv är så här säker ...
  offerSaker: 1, // ... och den som det hände
  delaBas: 0.06, // chansen att man berättar om ett intryck i ett samtal: delaBas + karisma / delaDiv, och mer i en berättelse
  delaDiv: 250,
  delaBerattelse: 0.25,
  delaNeg: 1.5, // det dåliga berättas hellre (vikten mot det goda)
  led: 0.7, // den som hör det blir så här säker, gånger säkerheten och tron på berättaren
  troBas: 0.5, troDiv: 150, troMin: 0.15, troMax: 0.95, // tron på berättaren: troBas + relationen / troDiv
  over: 0.4, // överdriften: 1 + tecknet × åsikten / 100 × over, plus brus
  brus: 0.2,
  ertappa: 0.6, // den som själv såg det (och är säker, minst ertappaSaker) märker överdriften eller underdriften när det
  ertappaSaker: 0.7, // berättade skiljer sig så här mycket från det hen vet ...
  ertappaOp: 8, // ... och relationen med berättaren sjunker så mycket
  lognV: 0.35, overdrevV: 0.2, // ett ertappat påhitt (en överdrift) ger intrycket lögnare med så här stor styrka
  lognTro: 0.8, // tron på en lögnare sjunker med lognTro × lögnarintryckets styrka (minne.ts och här)
  glomDygn: 6, // intrycken bleknar med en tidskonstant på glomDygn + minne / glomMinne dygn ...
  glomMinne: 2,
  glomTung: 3, // ... en allvarlig händelse (vikt minst tungVikt) glöms så här många gånger långsammare
  tungVikt: 0.5,
  bedriftDygn: 3, // en mindre bedrift tar efter så här många dygn platsen efter en större (p.bedrift, steg 10.6.1)
  glomGrans: 0.06, // ett intryck som blivit svagare än så här (styrka × säkerhet) är glömt
  paminnGlom: 3, paminnDygn: 2, // efter en påminnelse (besöket vid graven, steg 10.4.8) bleknar minnet av en död så här många gånger långsammare i så många dygn
  dodGlom: 2, // minnet av en död bleknar så här många gånger långsammare, och mer ju ryktbarare hen var: + ryktbarhet / dodRykte
  dodRykte: 3,
  dodSlakt: 2, // släkten minns sina egna så här många gånger längre
  barnGlom: 2, // det man hört som barn (Intryck.barn) bleknar så här många gånger långsammare, hela livet
  konstGlom: 3, // en död som en sak i byn visar (ristningar eller en målning, steg 4.3.3) minns så här många gånger längre
  avundEmp: 6, // den som har högst så här mycket empati, eller är rival, blir avundsjuk på en prestation i stället för imponerad
  avundTanke: 0.05, avundTim: 8,
  vardagTakt: 0.03, // flitig, lat, välbärgad, rik och fattig: intrycket närmar sig det man ser så här mycket per timme
  flitig: 1.4, lat: 0.6, // flitig när arbetstimmarna är så här många gånger snittet, lat under lat gånger snittet
  // välbärgad, rik och fattig på samma sätt, mätt i förmögenheten (förväntningarna, humor.ts) mot den mittersta i byn:
  // välbärgad över valbargad gånger den, rik över rik gånger och fattig bara under fattig gånger (steg 4.5.4.7)
  valbargad: 1.5, rik: 2.5, fattig: 0.3,
  rikMin: 2, // ... och bara när snittet är så här stort (den mittersta räknas som minst så här mycket)
  fattigVikt: 0.1, // fattigdom väger så här mycket i anseendet och ryktbarheten mot andra intryck (steg 4.5.3.7)
  berattelseLed: 3, legendLed: 6, // ett minne av en död som berättats i så här många led är en berättelse och till sist en legend
  kand: 1, kandMax: 2, // den som byn minns väljs oftare som ämne (steg 10.6.14): vikten 1 + kand × ryktbarheten / legend, högst kandMax
  legend: 2, // en död med så här stor ryktbarhet är en legend (stjärna) med gott anseende eller ökänd (dödskalle) med ont
  dodLog: 1.5, // när någon med så här stor ryktbarhet dör står det i loggen hur byn minns hen
  smakStart: 0.3, // chansen att en ny människa har en smak från början ...
  smakStartV: 0.4, // ... och hur stark den är
  smakBarn: 0.004, // per timme: ett barn som är nära en förälder som arbetar får tycke för arbetet
  smakArbete: 0.003, // per timme: den som är glad (eller ledsen) när hen arbetar får tycke (eller avsmak) för arbetet
  smakGlad: 0.65, smakLedsen: 0.3,
  smakMat: 0.05, // ett barn som äter med en förälder nära får så här mycket tycke för maten
  smakGift: 0.6, // den som blev förgiftad av svamp får så här mycket avsmak för svampen
  smakDrag: 0.15, // smaken drar så här mycket i valet av arbete (lusten gånger 1 + smakDrag × smaken)
  smakFin: 0.35, // en fin måltid ger så här mycket tycke för huvudingrediensen (steg 9.6.6) ...
  smakForgiftad: 0.6, // ... och matförgiftning så här mycket avsmak för det man åt
  smakFavorit: 0.5, // starkare än så här är smaken en favorit eller en avsky (personrutan)
  smakBlekna: 0.006, // per timme bleknar smaken för mat så mycket mot noll, om den inte förnyas (ungefär hälften på fem dygn)
  smakSprid: 0.08, // i ett samtal får den andra så mycket av en favorit eller avsky, om de står varandra nära
  smakTanke: 0.03, // glädjen (eller olusten) av att äta det man tycker om (eller inte) ...
  smakKanns: 0.2, smakTankeTim: 3, // ... när smaken är starkare än så här, i så här många timmar
  // talen som stod lösa (kodgenomgången 3.10.25), med samma värden
  falskVikt: 0.8, // ett påhittat bevis väger så här mycket som ett riktigt
  vTak: 1.5, // ett intryck växer långsammare ju närmare det är vMax × vTak
  lognMax: 0.9, // tron på den man tror är en lögnare sjunker som mest så här mycket
  scenNed: 0.5, // en nedtonad version från en scen drar den som bara hört minnet så här stor del av vägen ner (steg 10.4.11)
  dodBer: 0.5, // det man berättar om en död för man vidare med så här stor del av styrkan
  lognTanke: -0.05, lognTankeTim: 12, // den som hör att någon ljuger om hen blir så här ledsen i så här många timmar
  skitsnack: 1.5, // ett påhittat rykte är så här starkt gånger händelsens vikt
  smakTycke: 0.7, // chansen att en smak från början är tycke (annars avsmak)
  berestDygn: 5, // den som kommer hem efter så här många dygn (år i spelet) borta är vittberest (steg 12.1.134)
  gudlosTro: 0.5, // gudlös (steg 12.1.173): när minst så stor del av de vuxna tror ...
  gudlosMin: 1, // ... och de troende varit med på minst så här många böner och ritualer det senaste dygnet i snitt ...
  gudlosAndel: 0.1, // ... får den som varit med på högst så stor del av snittet intrycket gudlös hos dem som ser hen
  braPris: 0.25, // den som ger minst så här mycket mer än hen får i ett byte ger ett bra pris (steg 12.1.134)
});

// ---------- registren ----------
// intrycken: ordet, om det är gott (+1) eller ont (-1), hur mycket relationen ändras per styrka (op) och symbolen (platshållare).
// Det som visas (steg 3.10.5): som = ordet i en mening när det är ett substantiv ("en tjuv"), och betyder = vad intrycket betyder
// vikt = hur mycket intrycket väger i anseendet och ryktbarheten (steg 4.5.3.7), 1 om inget står
// sed = vilken sed minnet av en död drar mot (steg 10.4.9), med upplevelsernas skala: 1 lite, 2 tydligt, minus är sedens andra sida
// bryter = den sida av en sed gärningen går emot (steg 16.3.422), för det dåliga som bryter mot en annan sida än den minnet drar
// mot: där byn håller på den sidan väger gärningen tyngst (sedFaktor). Står inget är det samma sida som sed (våldet mot Fred)
// dampar = de val intrycket dämpar och hur mycket (steg 10.8.4): talet gånger intryckets styrka, och beteende = vad det betyder
interface IntryckDef { yrke?: Skill; namn: string; tecken: 1 | -1; op: number; sym: string; som?: string; betyder: string; vikt?: number; vardag?: Vardag; sed?: Partial<Record<Sed, number>>; bryter?: Partial<Record<Sed, number>>; dampar?: Partial<Record<Dampval, number>>; beteende?: string; fortroende?: 1 | -1; trosfrander?: true }
// yrke = yrkesnamnet (steg 15.3.16): den som länge är tydligt bäst i byn på färdigheten och som de andra ser öva den (stepRykten); fortroende: intrycket räknas i förtroendet för en minister, åt det hållet (steg 15.4.9)
// trosfrander = bara den som har samma tro bryr sig (steg 16.3.223): för andra blir det inget intryck, varken sett eller hört (angar)
// vardag = ett vardagsintryck som man ser hos den man är nära (vardagIntryck), i gruppen arbetet, ägandet eller tiggeriet: det
// närmar sig det man ser och glöms när personen dör (steg 12.1.65)
type Vardag = 'arbete' | 'agande' | 'tigger';
// valen som ett intryck kan dämpa: viljan att ge, valet av mentor, förälskelsen och barnens val av vem de pratar med
export type Dampval = 'ge' | 'mentor' | 'karlek' | 'barnSamtal';
const IDEF = {
  valdsam: { namn: 'våldsam', tecken: -1, op: -40, sym: '👊', sed: { fejd: -1, krig: -1 }, betyder: 'Har slagit, misshandlat eller dödat någon, eller gått på någon för att ta något.', dampar: { karlek: 0.6, barnSamtal: 0.8 }, beteende: 'Man blir ogärna förälskad i den som är våldsam, och barnen pratar ogärna med hen.' },
  tjuv: { namn: 'tjuv', tecken: -1, op: -30, sym: '🦝', som: 'en tjuv', betyder: 'Har tagit saker som var någon annans, i smyg eller med våld.', dampar: { ge: 0.6 }, beteende: 'Man ger ogärna till en tjuv.' },
  elak: { namn: 'elak', tecken: -1, op: -20, sym: '😠', betyder: 'Har varit elak mot någon.' },
  logn: { namn: 'lögnare', tecken: -1, op: -20, sym: '🤥', som: 'en lögnare', betyder: 'Har ljugit eller överdrivit om någon. Man tror mindre på det lögnaren berättar.', dampar: { mentor: 0.6, karlek: 0.4 }, beteende: 'Man väljer ogärna en lögnare till mentor, och blir ogärna förälskad i en.' },
  klapare: { namn: 'klåpare', tecken: -1, op: -6, sym: '🤡', som: 'en klåpare', betyder: 'Har gjort en usel sak, eller träffat någon av misstag i en strid.' },
  lat: { namn: 'lat', tecken: -1, op: -8, vardag: 'arbete', sym: '💤', betyder: 'Arbetar mycket mindre än de andra i byn.' },
  fattig: { namn: 'fattig', tecken: -1, op: 0, vardag: 'agande', vikt: RYKTE.fattigVikt, sym: '🪶', betyder: 'Äger mycket mindre än de andra i byn.' },
  tigger: { namn: 'tiggare', tecken: -1, op: 0, vardag: 'tigger', vikt: RYKTE.fattigVikt, sym: '🤲', som: 'en tiggare', betyder: 'Har fått mat av någon utanför familjen det senaste året, för att hen inte hade någon.' }, // steg 10.5.11
  generos: { namn: 'generös', tecken: 1, op: 15, sym: '🎁', sed: { gemenskap: 1 }, betyder: 'Ger bort saker till andra.' },
  hjalpsam: { namn: 'hjälpsam', tecken: 1, op: 25, sym: '🤝', sed: { gemenskap: 2 }, betyder: 'Har gett något till någon som höll på att dö.' },
  skicklig: { namn: 'skicklig', tecken: 1, op: 12, sym: '⭐', sed: { arbete: 1 }, betyder: 'Har gjort ett mästerverk.' },
  flitig: { namn: 'flitig', tecken: 1, op: 8, vardag: 'arbete', sym: '{sym_flitig}', betyder: 'Arbetar mycket mer än de andra i byn.' },
  valbargad: { namn: 'välbärgad', tecken: 1, op: 0, vardag: 'agande', sym: '👛', betyder: 'Äger mer än de flesta i byn.' }, // steg 4.5.4.7
  rik: { namn: 'rik', tecken: 1, op: 0, vardag: 'agande', sym: '💰', betyder: 'Äger mycket mer än de andra i byn.' },
  hirdman: { namn: 'hirdman', tecken: 1, op: 5, sym: '⚔️', som: 'en hirdman', sed: { fejd: 1 }, betyder: 'Har svurit hersiren trohet och är med i hirden.' }, // steg 15.5.5 (hird.ts)
  edsbrytare: { namn: 'edsbrytare', tecken: -1, op: -25, sym: '💔', som: 'en edsbrytare', betyder: 'Gick emot hersiren hen svurit trohet.' }, // steg 15.5.5
  rattvis: { namn: 'rättvis', tecken: 1, op: 10, sym: '⚖️', betyder: 'Har dömt rättvist som ledare.' }, // ledarens straff (steg 3.5.3, styre.ts)
  orattvis: { namn: 'orättvis', tecken: -1, op: -15, sym: '🙅', betyder: 'Har dömt orättvist som ledare.' },
  arrig: { namn: 'ärrig', tecken: -1, op: 0, sym: '😣', som: 'ärrig', betyder: 'Har ett ärr i ansiktet.' }, // steg 8.2.4
  stark: { namn: 'stark', tecken: 1, op: 4, sym: '🥊', sed: { fejd: 1 }, betyder: 'Har vunnit ett slagsmål.' }, // vann ett slagsmål (steg 3.7.2, strid.ts)
  feg: { namn: 'feg', tecken: -1, op: -5, sym: '🐔', betyder: 'Har backat från en strid.' }, // backade från en strid (steg 3.7.9, strid.ts)
  smakfull: { namn: 'smakfull', tecken: 1, op: 5, sym: '🏺', betyder: 'Har ett vackert pynt där den sover.' }, // pyntet (steg 4.3.4, pynt.ts)
  vargdodare: { namn: 'vargdödare', tecken: 1, op: 5, sym: '🐺', sed: { krig: 1 }, som: 'en vargdödare', betyder: 'Har dödat en varg.' }, // dödade en varg (steg 3.7.1, varg.ts)
  bjorndodare: { namn: 'björndödare', tecken: 1, op: 10, sym: '🐾', sed: { fejd: 1, krig: 1 }, som: 'en björndödare', betyder: 'Har dödat en björn.' }, // dödade en björn (steg 6.6.6, bjorn.ts)
  pahittig: { namn: 'påhittig', tecken: 1, op: 8, sym: '{sym_hjarna}', sed: { nyfikenhet: 2 }, betyder: 'Har kommit på något nytt.' }, // steg 10.4.9 (symbolen är en platshållare)
  skvaller: { namn: 'skvallerbytta', tecken: -1, op: -6, sym: '🗣️', som: 'en skvallerbytta', betyder: 'Berättar dåliga rykten om andra.' }, // steg 10.8.6 (symbolen är en platshållare)
  aventyrare: { namn: 'äventyrare', tecken: 1, op: 8, sym: '📜', sed: { nyfikenhet: 1 }, som: 'en äventyrare', betyder: 'Har klarat ett uppdrag ute i världen.' }, // steg 11.8.17 (symbolen är en platshållare)
  // intrycken från de nya systemen (steg 12.1.134; symbolerna är platshållare)
  forsvarare: { namn: 'försvarare', tecken: 1, op: 10, sym: '🛡️', sed: { krig: 1 }, som: 'en försvarare', betyder: 'Stod kvar och slogs när rövarna kom.' },
  botare: { namn: 'botare', tecken: 1, op: 12, sym: '🌿', sed: { gemenskap: 1 }, som: 'en botare', betyder: 'Har botat en sjuk eller skadad.' },
  daligLakare: { namn: 'dålig läkare', tecken: -1, op: -8, sym: '🩸', som: 'en dålig läkare', betyder: 'Hade en sjuk eller skadad i sin vård som dog.' },
  scenBra: { namn: 'bra på scenen', tecken: 1, op: 6, sym: '🎭', betyder: 'Publiken tog väl emot framträdandet.' },
  scenDalig: { namn: 'dålig på scenen', tecken: -1, op: -3, sym: '🥱', betyder: 'Publiken tog illa emot framträdandet.' },
  skrivkunnig: { namn: 'skrivkunnig', tecken: 1, op: 5, sym: '🪶', sed: { nyfikenhet: 1 }, betyder: 'Har skrivit ett blad, en bok eller ristat en sten.' },
  from: { namn: 'from', tecken: 1, op: 4, sym: '🕯️', sed: { andlig: 1 }, betyder: 'Ber och offrar mycket.' },
  hycklare: { namn: 'hycklare', tecken: -1, op: -15, sym: '{sym_daligt_rykte}', som: 'en hycklare', sed: { andlig: -1 }, bryter: { andlig: 1 }, betyder: 'Har som präst brutit mot ett av trons bud.' }, // steg 15.1.127 (kyrka.ts; symbolen är en platshållare tills bildstilens hycklare är vald)
  budbrytare: { namn: 'budbrytare', tecken: -1, op: -12, trosfrander: true, sym: '{sym_daligt_rykte}', som: 'en budbrytare', betyder: 'Har brutit mot ett av trons bud. Bara de som har samma tro bryr sig om det.' }, // steg 16.3.223 (symbolen är en platshållare)
  gudlos: { namn: 'gudlös', tecken: -1, op: -6, sym: '⛓️', sed: { andlig: -1 }, bryter: { andlig: 1 }, betyder: 'Har vanhelgat det heliga, stötts ut ur tron eller håller sig borta från tron när de andra tror.' },
  suput: { namn: 'suput', tecken: -1, op: -6, sym: '🍺', som: 'en suput', betyder: 'Är ofta full.' },
  lurendrejare: { namn: 'lurendrejare', tecken: -1, op: -20, sym: '🦊', som: 'en lurendrejare', betyder: 'Har lurat någon i ett byte.', dampar: { ge: 0.3 }, beteende: 'Man ger ogärna till en lurendrejare.' },
  hederlig: { namn: 'hederlig handlare', tecken: 1, op: 8, sym: '⚖️', som: 'en hederlig handlare', betyder: 'Ger bra pris i bytena.' },
  vittberest: { namn: 'vittberest', tecken: 1, op: 5, sym: '🧭', sed: { nyfikenhet: 1 }, betyder: 'Har rest långt och varit borta länge.' },
  brandslackare: { namn: 'brandsläckare', tecken: 1, op: 10, sym: '💧', sed: { gemenskap: 1 }, som: 'en brandsläckare', betyder: 'Var med och släckte en brand.' },
  djurvan: { namn: 'bra med djur', tecken: 1, op: 4, sym: '🐾', betyder: 'Sköter djuren väl.' },
  fangelsekund: { namn: 'fängelsekund', tecken: -1, op: -10, sym: '🔒', som: 'en fängelsekund', betyder: 'Har suttit i fängelse.' },
  forutseende: { namn: 'förutseende', tecken: 1, op: 8, sym: '{sym_oga}', sed: { forsiktighet: 2 }, betyder: 'Har som ledare tagit byn väl genom vintern.' }, // steg 10.4.9 (symbolen är en platshållare)
  // de nya intrycken ur fas 11–16 (steg 15.3.16; symbolerna är platshållare)
  seglivad: { namn: 'seglivad', tecken: 1, op: 4, sym: '💪', betyder: 'Överlevde ett sår eller en sjukdom som nästan dräpte hen.' },
  smed: { namn: 'smed', tecken: 1, op: 8, sym: '🛡️', sed: { arbete: 1 }, som: 'en smed', betyder: 'Har smitt många fina järnsaker.' },
  gammal: { namn: 'gammal', tecken: 1, op: 4, sym: '🦴', som: 'den äldsta av sin ålder', betyder: 'Har överlevt alla som föddes samtidigt.' },
  // yrkesnamnen (steg 15.3.16): en rad per färdighet; Skicklig gäller den som gjort ett mästerverk
  yrkeSamla: { yrke: 'samla', namn: 'byns bästa samlare', tecken: 1, op: 4, sym: '🫐', sed: { arbete: 1 }, som: 'byns bästa samlare', betyder: 'Är länge tydligt bäst i byn på att samla, och de andra ser hen göra det.' },
  yrkeJakt: { yrke: 'jakt', namn: 'byns bästa jägare', tecken: 1, op: 4, sym: '🏹', sed: { arbete: 1 }, som: 'byns bästa jägare', betyder: 'Är länge tydligt bäst i byn på att jaga, och de andra ser hen göra det.' },
  yrkeFiske: { yrke: 'fiske', namn: 'byns bästa fiskare', tecken: 1, op: 4, sym: '🐟', sed: { arbete: 1 }, som: 'byns bästa fiskare', betyder: 'Är länge tydligt bäst i byn på att fiska, och de andra ser hen göra det.' },
  yrkeVed: { yrke: 'ved', namn: 'byns bästa vedhuggare', tecken: 1, op: 4, sym: '🪓', sed: { arbete: 1 }, som: 'byns bästa vedhuggare', betyder: 'Är länge tydligt bäst i byn på att hugga ved, och de andra ser hen göra det.' },
  yrkeHantverk: { yrke: 'hantverk', namn: 'byns bästa hantverkare', tecken: 1, op: 4, sym: '⭐', sed: { arbete: 1 }, som: 'byns bästa hantverkare', betyder: 'Är länge tydligt bäst i byn på hantverk, och de andra ser hen göra det.' },
  yrkeBerattande: { yrke: 'berattande', namn: 'byns bästa berättare', tecken: 1, op: 4, sym: '📜', sed: { arbete: 1 }, som: 'byns bästa berättare', betyder: 'Är länge tydligt bäst i byn på att berätta, och de andra ser hen göra det.' },
  yrkeMatlagning: { yrke: 'matlagning', namn: 'byns bästa kock', tecken: 1, op: 4, sym: '🍖', sed: { arbete: 1 }, som: 'byns bästa kock', betyder: 'Är länge tydligt bäst i byn på att laga mat, och de andra ser hen göra det.' },
  yrkeNarstrid: { yrke: 'narstrid', namn: 'byns bästa kämpe', tecken: 1, op: 4, sym: '⚔️', sed: { arbete: 1 }, som: 'byns bästa kämpe', betyder: 'Är länge tydligt bäst i byn på närstrid, och de andra ser hen göra det.' },
  yrkeTraff: { yrke: 'traff', namn: 'byns bästa skytt', tecken: 1, op: 4, sym: '🎯', sed: { arbete: 1 }, som: 'byns bästa skytt', betyder: 'Är länge tydligt bäst i byn på att träffa med det man kastar och skjuter, och de andra ser hen göra det.' },
  yrkeSkaldskap: { yrke: 'skaldskap', namn: 'byns bästa skald', tecken: 1, op: 4, sym: '🎭', sed: { arbete: 1 }, som: 'byns bästa skald', betyder: 'Är länge tydligt bäst i byn på skaldskap, och de andra ser hen göra det.' },
  yrkeHandel: { yrke: 'handel', namn: 'byns bästa handlare', tecken: 1, op: 4, sym: '💰', sed: { arbete: 1 }, som: 'byns bästa handlare', betyder: 'Är länge tydligt bäst i byn på handel, och de andra ser hen göra det.' },
  yrkeLakekonst: { yrke: 'lakekonst', namn: 'byns bästa läkare', tecken: 1, op: 4, sym: '🌿', sed: { arbete: 1 }, som: 'byns bästa läkare', betyder: 'Är länge tydligt bäst i byn på läkekonsten, och de andra ser hen göra det.' },
  yrkeOdling: { yrke: 'odling', namn: 'byns bästa odlare', tecken: 1, op: 4, sym: '🌳', sed: { arbete: 1 }, som: 'byns bästa odlare', betyder: 'Är länge tydligt bäst i byn på att odla, och de andra ser hen göra det.' },
  yrkeSkotsel: { yrke: 'skotsel', namn: 'byns bästa herde', tecken: 1, op: 4, sym: '🐾', sed: { arbete: 1 }, som: 'byns bästa herde', betyder: 'Är länge tydligt bäst i byn på att sköta djur, och de andra ser hen göra det.' },
  barsark: { namn: 'bärsärk', tecken: -1, op: -10, sym: '🪓', sed: { krig: 1 }, bryter: { krig: -1 }, som: 'en bärsärk', betyder: 'Slogs vidare på den som redan låg eller flydde, eller gick bärsärkagång med ett rusmedel i sig.' },
  // förtroendet i ämbetet (steg 15.4.9, styre.ts): det som går bra och dåligt i en ministers fält (symbolerna är platshållare bland bildstilens tecken)
  duglig: { namn: 'duglig', tecken: 1, op: 5, sym: '🏅', fortroende: 1, betyder: 'Har skött sitt ämbete väl.' },
  oduglig: { namn: 'oduglig', tecken: -1, op: -8, sym: '🤡', fortroende: -1, betyder: 'Har skött sitt ämbete illa.' },
  // följden för den som lägger fram (steg 15.4.15): räknas i förtroendet för en minister
  olydig: { namn: 'olydig', tecken: -1, op: -4, sym: '😤', betyder: 'Har brutit mot ett påbud.' }, // Påbud som säger inte (steg 15.4.17; symbolen är en platshållare)
  medByn: { namn: 'får med sig byn', som: 'en som får med sig byn', tecken: 1, op: 3, sym: '👥', fortroende: 1, betyder: 'Har fått byn med sig i en omröstning, fast några var emot.' },
  utanByn: { namn: 'får inte med sig byn', som: 'en som inte får med sig byn', tecken: -1, op: -3, sym: '🙅', fortroende: -1, betyder: 'Har lagt fram något som byn röstade ned.' },
  siare: { namn: 'siare', tecken: 1, op: 6, sym: '👁️', sed: { andlig: 1 }, som: 'en siare', betyder: 'Såg en motgång komma i en syn, och den kom.' }, // steg 16.1.127 (symbolen är en platshållare)
  marknadsvard: { namn: 'god värd', tecken: 1, op: 6, sym: '🤝', sed: { gemenskap: 1 }, som: 'en god värd', betyder: 'Har kallat till en marknad som drog folk från grannbyarna.' }, // steg 15.2.8 (symbolen är en platshållare)
} satisfies Record<string, IntryckDef>;
export type IntryckTyp = keyof typeof IDEF;
export const INTRYCK: Record<IntryckTyp, IntryckDef> = IDEF;
// vardagsintrycken per grupp, i registrets ordning
const VARDAG = (['arbete', 'agande', 'tigger'] as Vardag[]).map(v => [v, (Object.keys(INTRYCK) as IntryckTyp[]).filter(k => INTRYCK[k].vardag === v)] as const);
// hur mycket ett intryck väger i det samlade (anseendet, ryktbarheten och det byn tycker)
const vikt = (e: Intryck) => styrka(e) * (INTRYCK[e.k].vikt ?? 1);
const DAMP_K = (Object.keys(IDEF) as IntryckTyp[]).filter(k => INTRYCK[k].dampar);
// yrkesnamnen per färdighet (steg 15.3.16)
const YRKE_K = (Object.keys(IDEF) as IntryckTyp[]).filter(k => INTRYCK[k].yrke).map(k => [k, INTRYCK[k].yrke!] as const);
// hur mycket det p tror om om dämpar valet (steg 10.8.4): 1 − talet × intryckets styrka och säkerhet för varje intryck som
// dämpar valet, som mest ner till RYKTE.dampMin. Barnets val räknar också föräldrarnas intryck, som om de vore barnets egna
export function dampning(s: State, p: Person, om: number, val: Dampval) {
  if (!p.intryck?.length && val !== 'barnSamtal') return 1;
  const vem = val === 'barnSamtal' ? [p, byId(s, p.mother ?? -1), byId(s, p.father ?? -1)] : [p];
  let f = 1;
  for (const k of DAMP_K) {
    const d = INTRYCK[k].dampar?.[val]; if (!d) continue;
    let st = 0;
    for (const x of vem) { const e = x && intryckOm(x, om, k); if (e) st = Math.max(st, styrka(e)); }
    if (st > 0) f *= 1 - Math.min(1, d * st);
  }
  return Math.max(RYKTE.dampMin, f);
}

// händelserna: intrycket de ger och hur mycket (vikt), och texten i beviset ({om} = den det gällde, {sak} = saken).
// `prestation` = man blir imponerad, eller avundsjuk (3.3.2). `bedrift` = en egen bedrift (p.bedrift) och något bildstenen kan
// berätta om (bildsten.ts, steg 16.3.44): bärsärkagången är en bedrift men ingen prestation man avundas
// `sarar` = den det gällde får veta det när ryktet når hen, och relationen till den som gjorde det minns det som något ont (steg 16.3.351)
// `igen` = texten när någon i byn gjort eller kunnat samma sak förut (Bevis.igen, steg 16.3.471)
// `utan` = texten när ingen enskild drabbades (Bevis utan motNamn): maten i budgetens delar är ingens egen (steg 16.3.579)
interface HandelseDef { i: IntryckTyp; vikt: number; text: string; igen?: string; utan?: string; prestation?: true; bedrift?: true; sarar?: true }
const HDEF = {
  budbrott: { i: 'valdsam', vikt: 0.2, text: 'bröt mot ett bud som är lag' }, // steg 8.6.12
  rymning: { i: 'valdsam', vikt: 0.3, text: 'slog sönder dörren och rymde ur fängelset' }, // steg 11.12.1
  stold: { i: 'tjuv', vikt: 0.5, text: 'stal {sak} av {om}', utan: 'stal {sak} ur byns förråd' },
  stoldLindrig: { i: 'tjuv', vikt: 0.2, text: 'tog {sak} av {om}' }, // händer inte längre (steg 16.3.543): raden finns för minnena och runstenarna i en gammal sparad by
  boskapsstold: { i: 'tjuv', vikt: 0.6, text: 'slaktade {sak} som {om} ägde' }, // steg 9.8.12
  ranVald: { i: 'valdsam', vikt: 0.3, text: 'gick på {om} för att ta {sak}' }, // rånet (steg 3.7.17)
  ran: { i: 'tjuv', vikt: 0.6, text: 'tog {sak} av {om} med våld' },
  gravstold: { i: 'tjuv', vikt: 1, text: 'stal {sak}' }, // ur en grav: ett värre brott än en stöld, dubbelt så starkt (steg 13.1.4)
  gravran: { i: 'tjuv', vikt: 0.6, text: 'tog gravgåvorna ur högen vid {sak}' }, // steg 11.13.28
  ranForsok: { i: 'tjuv', vikt: 0.3, text: 'försökte ta {sak} av {om} med våld' },
  svorEd: { i: 'hirdman', vikt: 0.4, text: 'svor {om} trohet och gick med i hirden' }, // steg 15.5.5 (hird.ts)
  brotEd: { i: 'edsbrytare', vikt: 0.8, text: 'gick emot {om}, som hen svurit trohet' }, // steg 15.5.5
  elak: { i: 'elak', vikt: 0.25, text: 'var elak mot {om}' },
  sla: { i: 'valdsam', vikt: 0.2, text: 'slog {om}' },
  misshandel: { i: 'valdsam', vikt: 0.5, text: 'misshandlade {om}' },
  drap: { i: 'valdsam', vikt: 1, text: 'slog ihjäl {om}' },
  gava: { i: 'generos', vikt: 0.04, text: 'gav {sak} till {om}' },
  pratadeIlla: { i: 'skvaller', vikt: 0.08, text: 'pratade illa om {om}', sarar: true }, // steg 10.8.6
  hjalp: { i: 'hjalpsam', vikt: 0.5, text: 'gav {sak} till {om}, som höll på att dö' },
  tavling: { i: 'skicklig', vikt: 0.3, text: 'vann tävlingen i {sak}', prestation: true, bedrift: true }, // steg 10.7.20
  masterverk: { i: 'skicklig', vikt: 0.4, text: 'gjorde ett mästerverk: {sak}', prestation: true, bedrift: true },
  perfekt: { i: 'skicklig', vikt: 0.8, text: 'gjorde ett perfekt mästerverk: {sak}', prestation: true, bedrift: true },
  usel: { i: 'klapare', vikt: 0.3, text: 'gjorde {sak}' }, // {sak} med artikel och adjektiv i rätt genus (steg 4.5.1.2)
  logn: { i: 'logn', vikt: RYKTE.lognV, text: 'ljög om {om}' },
  overdrev: { i: 'logn', vikt: RYKTE.overdrevV, text: 'överdrev om {om}' },
  dom: { i: 'rattvis', vikt: 0.15, text: 'dömde {om} rättvist' },
  orattvisDom: { i: 'orattvis', vikt: 0.3, text: 'dömde {om} orättvist' },
  vadaskott: { i: 'klapare', vikt: 0.25, text: 'träffade {om} av misstag i en strid' }, // steg 3.7.7
  vannSlagsmal: { i: 'stark', vikt: 0.3, text: 'vann ett slagsmål mot {om}', prestation: true, bedrift: true },
  backade: { i: 'feg', vikt: 0.2, text: 'backade från en strid med {om}' }, // steg 3.7.9
  vargdodare: { i: 'vargdodare', vikt: 0.5, text: 'dödade en varg', prestation: true, bedrift: true }, // steg 3.7.1
  pahittig: { i: 'pahittig', vikt: 0.5, text: 'kom på {sak}', igen: 'kom på egen hand på {sak}', prestation: true, bedrift: true }, // steg 10.4.9
  forutseende: { i: 'forutseende', vikt: 0.5, text: 'tog byn väl genom vintern' }, // steg 10.4.9
  bjorndodare: { i: 'bjorndodare', vikt: 1, text: 'dödade en björn', prestation: true, bedrift: true }, // steg 6.6.6
  turne: { i: 'skicklig', vikt: 0.4, text: 'uppträdde i {sak}', prestation: true, bedrift: true }, // steg 11.8.18: turnén, berättad när hen kommer hem eller av handlare därifrån
  uppdrag: { i: 'aventyrare', vikt: 0.5, text: 'klarade uppdraget {sak}', prestation: true, bedrift: true }, // steg 11.8.17: berättas när sällskapet kommer hem
  pynt: { i: 'smakfull', vikt: 1, text: 'har pyntat sin sovplats med {sak}' }, // steg 4.3.4: vikten gånger pyntets (PYNT.syn i pynt.ts)
  // händelserna från de nya systemen (steg 12.1.134)
  forsvarade: { i: 'forsvarare', vikt: 0.4, text: 'stod kvar och slogs när rövarna kom', prestation: true, bedrift: true },
  banerUpp: { i: 'forsvarare', vikt: 0.4, text: 'tog upp banret när bäraren föll', prestation: true, bedrift: true }, // merkesmannen (steg 15.5.13, baner.ts)
  sprang: { i: 'feg', vikt: 0.3, text: 'sprang när rövarna kom' },
  botade: { i: 'botare', vikt: 0.4, text: 'botade {om}', prestation: true, bedrift: true },
  vardDog: { i: 'daligLakare', vikt: 0.3, text: 'vårdade {om}, som dog ändå' },
  scenBra: { i: 'scenBra', vikt: 0.25, text: 'fick publiken med sig', prestation: true, bedrift: true }, // 'i föreläsning' är ingen svenska (steg 15.1.117)
  scenDalig: { i: 'scenDalig', vikt: 0.2, text: 'tråkade ut publiken med {sak}' },
  skrev: { i: 'skrivkunnig', vikt: 0.3, text: 'skrev {sak}', prestation: true, bedrift: true },
  bad: { i: 'from', vikt: 0.05, text: 'bad och offrade till gudarna' },
  skandade: { i: 'gudlos', vikt: 0.5, text: 'skändade {sak}' },
  prastBrot: { i: 'hycklare', vikt: 0.4, text: 'bröt som präst mot budet {sak}' }, // steg 15.1.127
  brotBud: { i: 'budbrytare', vikt: 0.25, text: 'bröt mot budet {sak}' }, // steg 16.3.223 (budBrutet i kyrka.ts)
  utstott: { i: 'gudlos', vikt: 0.4, text: 'stöttes ut ur tron' },
  utanTro: { i: 'gudlos', vikt: 0.1, text: 'höll sig borta från tron' }, // steg 12.1.173
  full: { i: 'suput', vikt: 0.15, text: 'var full igen' },
  rus: { i: 'suput', vikt: 0.1, text: 'tog {sak}' }, // giftsvampen eller bolmörten (steg 15.6.5, syner.ts): ett brott där lagen förbjuder det
  lurade: { i: 'lurendrejare', vikt: 0.5, text: 'lurade {om} i ett byte' },
  braPris: { i: 'hederlig', vikt: 0.1, text: 'gav {om} ett bra pris' },
  reste: { i: 'vittberest', vikt: 0.4, text: 'kom hem efter en lång resa', prestation: true, bedrift: true },
  slackte: { i: 'brandslackare', vikt: 0.4, text: 'var med och släckte branden', prestation: true, bedrift: true },
  skotteDjur: { i: 'djurvan', vikt: 0.03, text: 'skötte {sak} väl' },
  satt: { i: 'fangelsekund', vikt: 0.6, text: 'satt i fängelset' },
  overlevde: { i: 'seglivad', vikt: 0.6, text: 'överlevde {sak}', prestation: true, bedrift: true }, // steg 15.3.16 (sjukdom.ts, halsa.ts)
  smidde: { i: 'smed', vikt: 0.12, text: 'smidde {sak}', prestation: true, bedrift: true }, // en fin järnsak eller bättre (steg 15.3.16, jarnsaker.ts)
  sistaAvAlder: { i: 'gammal', vikt: 1, text: 'har överlevt alla som föddes samtidigt' }, // steg 15.3.16 (rykteDod)
  barsarkagang: { i: 'barsark', vikt: 0.4, text: 'gick bärsärkagång mot {om}', bedrift: true }, // en bedrift, som kan bli en bildsten om strid (steg 16.1.125), men ingen prestation att avundas (steg 16.3.44) // steg 15.6.6 (efterStrid i strid.ts): slogs med ett rusmedel i sig
  slogNere: { i: 'barsark', vikt: 0.4, text: 'slog vidare på {om}, som redan låg' }, // steg 15.3.16 (efterStrid i strid.ts)
  // ämbetena (steg 15.4.9, ambete i styre.ts): fältet står i beviset
  seger: { i: 'duglig', vikt: 0.3, text: 'ledde byn till seger', prestation: true, bedrift: true }, // en bedrift, som kan bli en bildsten om strid (steg 16.1.125)
  nederlag: { i: 'oduglig', vikt: 0.5, text: 'ledde byn till nederlag' },
  svalt: { i: 'oduglig', vikt: 0.6, text: 'lät {om} dö av svält' },
  utanSvalt: { i: 'duglig', vikt: 0.3, text: 'tog byn genom istiden utan att någon svalt' },
  vardFrisk: { i: 'duglig', vikt: 0.1, text: 'vårdade {om} till hälsa' },
  vardDodde: { i: 'oduglig', vikt: 0.3, text: 'vårdade {om}, som dog' },
  domRatt: { i: 'duglig', vikt: 0.15, text: 'dömde {om} rättvist' },
  domFel: { i: 'oduglig', vikt: 0.3, text: 'dömde {om} orättvist' },
  husKlart: { i: 'duglig', vikt: 0.1, text: 'fick {sak} klart' },
  husRasade: { i: 'oduglig', vikt: 0.3, text: 'lät {sak} rasa' },
  gastStal: { i: 'oduglig', vikt: 0.3, text: 'släppte in {om}, som stal' },
  pabudbrott: { i: 'olydig', vikt: 0.3, text: 'bröt mot påbudet om {sak}' }, // steg 15.4.17: ett lagbrott när byn har lagen Påbuden ska lydas
  fickMed: { i: 'medByn', vikt: 0.2, text: 'fick byn med sig om {sak}' }, // steg 15.4.15 (rost.ts)
  fickInteMed: { i: 'utanByn', vikt: 0.2, text: 'fick inte med sig byn om {sak}' },
  varnadeSyn: { i: 'siare', vikt: 0.6, text: 'såg {sak} komma i en syn' }, // steg 16.1.127 (motgang.ts)
  marknad: { i: 'marknadsvard', vikt: 0.4, text: 'kallade till en marknad som drog folk från {sak}', prestation: true, bedrift: true }, // steg 15.2.8 (marknadsgast.ts)
} satisfies Record<string, HandelseDef>;
export type HandelseTyp = keyof typeof HDEF;
export const HANDELSER: Record<HandelseTyp, HandelseDef> = HDEF;

// ---------- data ----------
// ett bevis: händelsen, när, vem den gällde (mot, och namnet ifall hen glömts), saken, om man såg det själv (sett) och om det är påhittat
export interface Bevis { h: HandelseTyp; t: number; mot?: number; motNamn?: string; sak?: string; sett?: true; falsk?: true; falt?: string; igen?: true } // falt: ministerns post (steg 15.4.9); igen: hen var inte först i byn (steg 16.3.471)
// ett intryck om en annan: om = vem (och namnet, som finns kvar när hen glömts), k = intrycket, v = styrka, c = säkerhet,
// t = senast stärkt, src = av vem man hörde det (saknas = såg det själv), led = led från den som såg det, bev = bevisen,
// barn = man hörde det som barn (intryck), och då bleknar det långsammare (glomRykten)
export interface Intryck { om: number; namn: string; k: IntryckTyp; v: number; c: number; t: number; src?: number; led?: number; bev?: Bevis[]; barn?: true }

export const styrka = (e: Intryck) => e.v * e.c;
const bevVikt = (b: Bevis) => HANDELSER[b.h].vikt * (b.falsk ? RYKTE.falskVikt : 1);
export const intryckOm = (p: Person, om: number, k?: IntryckTyp) => p.intryck?.find(e => e.om === om && (k === undefined || e.k === k));

// relationen ändras när intrycket blir starkare (eller svagare). utanOp: den det hände har redan fått sin ändring
function relEffekt(s: State, p: Person, om: number, k: IntryckTyp, d: number, prestation = false) {
  const q = byId(s, om);
  if (!q || !alive(q) || !alive(p) || Math.abs(d) < 1e-9) return;
  let op = INTRYCK[k].op * d;
  // en prestation gör de flesta imponerade, men rivalen och den med låg empati avundsjuka (steg 3.3.2)
  if (prestation && d > 0 && (p.rivaler?.includes(om) || stat(p, 'empati', s.now) <= RYKTE.avundEmp)) {
    op = -op;
    tanke(p, 'avundsjuk', s.now, { namn: q.name, v: -RYKTE.avundTanke, tid: RYKTE.avundTim * HOUR });
    count(s, 'rykte_avund');
  }
  const r = getRel(s, p, q);
  r.op = clamp(r.op + op, -100, 100);
}

function trim(s: State, p: Person) {
  const L = p.intryck!;
  if (L.length <= RYKTE.max) return;
  L.sort((a, b) => styrka(b) - styrka(a));
  count(s, 'rykte_glomt', L.length - RYKTE.max);
  L.length = RYKTE.max;
}
function addBevis(e: Intryck, b: Bevis, max = RYKTE.bevMax) {
  const L = (e.bev ??= []);
  if (L.some(x => x.h === b.h && x.t === b.t && x.mot === b.mot)) return;
  L.push(b);
  L.sort((x, y) => bevVikt(y) - bevVikt(x) || y.t - x.t);
  if (L.length > max) L.length = max;
}

// angår intrycket k om personen om den som är p? Det som bara trosfränder bryr sig om kräver samma tro (steg 16.3.223)
const angar = (s: State, p: Person, om: number, k: IntryckTyp) => !INTRYCK[k].trosfrander || (p.tro !== undefined && byId(s, om)?.tro === p.tro);

// p får (eller stärker) intrycket k om personen om, med styrkan v och säkerheten c
function intryck(s: State, p: Person, om: Person | { id: number; name: string }, k: IntryckTyp, v: number, c: number, b?: Bevis, src?: number, led = 0, utanOp = false, prestation = false) {
  if (p.id === om.id || !angar(s, p, om.id, k)) return;
  let e = intryckOm(p, om.id, k);
  const fore = e ? styrka(e) : 0;
  if (e) {
    // det man såg själv väger tyngre än det man hört
    // samma rykte en gång till gör det inte värre: det man hört blir som det starkaste man hört
    const ny = led ? Math.max(e.v, Math.min(v, RYKTE.vMax)) : clamp(e.v + v * (1 - e.v / (RYKTE.vMax * RYKTE.vTak)), 0, RYKTE.vMax);
    e.v = ny; e.c = Math.max(e.c, c); e.t = s.now;
    if (led < (e.led ?? 0)) { e.led = led; if (src === undefined) delete e.src; else e.src = src; }
  } else {
    e = { om: om.id, namn: om.name, k, v: Math.min(v, RYKTE.vMax), c, t: s.now, ...(src !== undefined ? { src } : {}), ...(led ? { led } : {}) };
    (p.intryck ??= []).push(e);
    count(s, 'rykte_intryck');
    intryckKrok[k]?.(s, p, om.id); // det man fått veta om någon, sett eller hört, kan göra mer än relationen (steg 15.1.127)
  }
  if (led && ageOf(p, s.now) < ALDER.vuxen) e.barn = true; // det man hört som barn sitter kvar längre, också när man hör det igen som vuxen (steg 16.3.349)
  if (b) addBevis(e, b);
  if (!utanOp) relEffekt(s, p, om.id, k, styrka(e) - fore, prestation);
  trim(s, p);
}

// ---------- händelser ----------
// de som ser det som p gör: levande och vakna inom RYKTE.syn rutor (inte p), och den det gäller (offer)
export function vittnen(s: State, p: Person, offer?: Person) {
  const syn = RYKTE.syn * (1 - RYKTE.synDimma * vaderNu(s).dimma);
  return living(s).filter(q => q !== p && (q === offer || (vaken(q) && Math.hypot(q.x - p.x, q.y - p.y) < syn)));
}
// hur stor en gärning är efter byns seder (steg 16.3.350): riktningen i varje sed i intryckets rad (tecknet) gånger byns
// värde i seden, som ett snitt över sederna i raden. Riktningen är kolumnen sed, och för det dåliga som har den kolumnen bryter:
// det väger tyngst i en by som håller på det gärningen bryter mot (steg 16.3.422). Ett intryck utan sed väger alltid lika mycket
export function sedFaktor(s: State, k: IntryckTyp) {
  const d = INTRYCK[k].bryter ?? INTRYCK[k].sed, L = d ? Object.keys(d) as Sed[] : [];
  if (!L.length) return 1;
  const stammer = L.reduce((a, x) => a + Math.sign(d![x]!) * (s.seder.v[x] ?? 0), 0) / L.length;
  return clamp(1 + RYKTE.sedVikt * stammer, RYKTE.sedMin, RYKTE.sedMax);
}
// p gjorde händelsen h mot offer (eller med saken sak): de som såg det får intrycket. Den det gällde har redan fått sin ändring
// i relationen (utanOp), och en rival eller den med låg empati blir avundsjuk på en prestation. ganger = vikten gånger så mycket
// kroken för ämbetena (steg 15.4.9, styre.ts): det som händer kan också gälla en ministers fält
export const handelseKrok: { f?: (s: State, p: Person, h: HandelseTyp, offer?: Person) => void } = {};
export function handelse(s: State, p: Person, h: HandelseTyp, offer?: Person, sak?: string, bara?: Person, ganger = 1, igen = false) {
  const d = HANDELSER[h];
  handelseKrok.f?.(s, p, h, offer);
  if (offer && !bara) fargKrok.handelse(s, p, h, offer); // offret minns färgen den våldsamme bar (steg 13.3.5)
  const b: Bevis = { h, t: s.now, ...(offer ? { mot: offer.id, motNamn: offer.name } : {}), ...(sak ? { sak } : {}), ...(igen ? { igen } : {}), sett: true };
  count(s, 'rykte_' + h);
  // den senaste dåliga gärningen av varje slag: lagen som kommer ur den minns den, också när intrycken har bleknat (steg 16.3.326, lagar.ts)
  if (INTRYCK[d.i].tecken < 0 && (s.senasteBrott?.[h]?.t ?? -Infinity) <= s.now) (s.senasteBrott ??= {})[h] = { t: s.now, text: bevisText(b, p.name), ids: [p.id, ...(offer ? [offer.id] : [])] };
  // en egen bedrift (steg 10.6.1): den största av de senaste blir kvar, och stoltheten över den ger lust att resa en runsten (skrift.ts)
  if (d.bedrift && (!p.bedrift || d.vikt >= HANDELSER[p.bedrift.h].vikt || s.now - p.bedrift.t > RYKTE.bedriftDygn * DAY)) p.bedrift = { h, t: s.now, ...(offer ? { mot: offer.id, motNamn: offer.name } : {}), ...(sak ? { sak } : {}), ...(igen ? { igen } : {}) };
  const v = d.vikt * ganger * sedFaktor(s, d.i);
  for (const q of bara ? [bara] : vittnen(s, p, offer)) intryck(s, q, p, d.i, v, q === offer ? RYKTE.offerSaker : RYKTE.sjalvSaker, { ...b }, undefined, 0, q === offer, !!d.prestation);
  if (offer && d.i === 'valdsam') budTillfalle(s, 'skadad', offer, p); // hämnd är en plikt (budet, steg 8.6.6)
}

// en gång om dygnet (steg 12.1.173): den som håller sig borta från tron medan de andra i byn tror får intrycket gudlös hos dem
// som ser hen. Hur ofta var och en varit med på byns böner och ritualer det senaste dygnet räknas med gjort(…, 'tro')
export function gudlosDygn(s: State) {
  const vuxna = living(s).filter(p => !p.gast && ageOf(p, s.now) >= ALDER.vuxen), troende = vuxna.filter(p => p.tro !== undefined);
  if (!troende.length || troende.length < vuxna.length * RYKTE.gudlosTro) return;
  const snitt = troende.reduce((a, p) => a + gjortDygn(s, p, 'tro'), 0) / troende.length;
  if (snitt < RYKTE.gudlosMin) return;
  for (const p of vuxna) if (gjortDygn(s, p, 'tro') <= snitt * RYKTE.gudlosAndel) handelse(s, p, 'utanTro');
}
// det som p gjort (beviset b) blir känt för alla i till (när ledaren straffar p, styre.ts): de hör det med del av vikten
export function allmant(s: State, p: Person, b: Bevis, del: number, till: Person[]) {
  const d = HANDELSER[b.h];
  for (const q of till) if (q !== p) intryck(s, q, p, d.i, d.vikt * del, RYKTE.sjalvSaker, { ...b, sett: undefined } as Bevis, undefined, 1);
}

// ---------- samtal ----------
// hur mycket b tror på det a berättar: relationen, och mindre om b tror att a är en lögnare (minne.ts använder samma)
export function troPa(s: State, b: Person, a: Person, r: Rel = getRel(s, a, b)) {
  return clamp(RYKTE.troBas + r.op / RYKTE.troDiv, RYKTE.troMin, RYKTE.troMax) * lognFaktor(b, a);
}
export const lognFaktor = (b: Person, a: Person) => { const l = intryckOm(b, a.id, 'logn'); return l ? 1 - Math.min(RYKTE.lognMax, RYKTE.lognTro * styrka(l)) : 1; };
// vad a tycker om personen om: relationen om hen lever, annars det a har för intryck av hen (de döda, steg 3.4.2)
export const asiktOm = (s: State, a: Person, om: number) => asikt(s, a, om);
function asikt(s: State, a: Person, om: number) {
  const q = byId(s, om);
  if (q && alive(q)) return s.rels[relKey(a.id, om)]?.op ?? 0;
  let v = 0;
  for (const e of a.intryck ?? []) if (e.om === om) v += INTRYCK[e.k].tecken * vikt(e) * 50;
  return clamp(v, -100, 100);
}
// hemligheter (steg 3.3.4): man berättar inte det dåliga om en vän, sin partner eller sin släkt
function skyddar(s: State, a: Person, om: number) {
  const q = byId(s, om);
  if (!q || !alive(q)) return false;
  return a.partner === om || isKin(a, q) || (s.rels[relKey(a.id, om)]?.op ?? 0) > REL.van;
}
// a berättar ibland för b om ett intryck hen har av någon annan (aldrig för den det gäller)
// de döda talar man inte illa om, om tron har det budet (steg 8.6.6)
const dodTiger = (s: State, a: Person, om: number) => { const q = byId(s, om); return !!q && !alive(q) && budTillfalle(s, 'talaIlla', a); };
export function skvaller(s: State, a: Person, b: Person, r: Rel, berattelse: boolean) {
  if (!a.intryck?.length) return;
  const chans = (RYKTE.delaBas + stat(a, 'karisma', s.now) / RYKTE.delaDiv + (berattelse ? RYKTE.delaBerattelse : 0)) * (1 + RYKTE.pratOfta * (s.seder.v.prat ?? 0)); // Pratsamhet och Förtegenhet (steg 10.8.6)
  if (rnd(s, 'rykte', a) >= chans) return;
  const val = a.intryck.filter(e => e.om !== b.id && angar(s, b, e.om, e.k) && !(INTRYCK[e.k].tecken < 0 && (skyddar(s, a, e.om) || dodTiger(s, a, e.om))));
  if (!val.length) return;
  const e = pickViktat(s, val, val.map(x => styrka(x) * (INTRYCK[x.k].tecken < 0 ? RYKTE.delaNeg : 1) * tystFaktor(s, a, x.om) * kandVikt(s, x.om)), 'rykte', a); // påbudet om tystnad (steg 10.4.10)
  berattaMinne(s, a, b, e, r);
}
// a berättar om e för b, i ett samtal eller som präst (prastMinns): handlar det om en död påminns den som redan minns hen,
// med de händelser a själv bär (steg 16.3.347 och 16.3.423). Den som inte mindes får bara berättelsen
function berattaMinne(s: State, a: Person, b: Person, e: Intryck, r: Rel) {
  const mindes = !!intryckOm(b, e.om);
  beratta(s, a, b, e, r);
  if (mindes) paminn(s, b, e.om, e.bev);
}
// a berättar om intrycket e för b: b blir mindre säker, och a överdriver efter vad hen tycker om personen
// gärningen som a berättar den: överdriften efter vad a tycker om personen, plus slumpen, båda gånger g (formens tal på en scen,
// steg 10.4.11; 1 i ett samtal). Överdriften växer inte för varje led: högst så mycket över det bevisen väger
// b = den som beställde framträdandet (steg 10.7.30): hens åsikt läggs till den uppträdandes
export function scenVersion(s: State, a: Person, e: Intryck, g = 1, b?: Person) {
  const over = 1 + (INTRYCK[e.k].tecken * (asikt(s, a, e.om) + (b ? asikt(s, b, e.om) : 0)) / 100 * RYKTE.over + (rnd(s, 'rykte', a) - 0.5) * RYKTE.brus) * g;
  const tak = e.bev?.length ? e.bev.reduce((t, x) => t + bevVikt(x), 0) * (1 + RYKTE.over) : RYKTE.vMax;
  return clamp(Math.min(e.v * over, Math.max(e.v, tak)), 0, RYKTE.vMax);
}
// vFast = versionen från en scen (steg 10.4.11), samma för alla som lyssnar: en mindre version drar den som bara hört minnet
// förut scenNed av vägen ner
export function beratta(s: State, a: Person, b: Person, e: Intryck, r: Rel, vFast?: number) {
  if (!angar(s, b, e.om, e.k)) return; // det säger b inget
  const d = INTRYCK[e.k], ex = e.bev?.[0];
  const v = vFast ?? scenVersion(s, a, e), c = e.c * troPa(s, b, a, r) * RYKTE.led;
  count(s, 'rykte_berattat');
  delade('rykte', 'i_' + e.k, e.namn); // samtalets ämne (steg 3.9.5)
  if (d.tecken < 0 && vFast === undefined) pratadeIlla(s, a, b, e); // skvallerbyttan (steg 10.8.6); inte det som framförs på en scen
  // b får höra vad någon sagt om hen själv (steg 16.3.351), också när hen redan har sett hurdan den personen är
  const den = byId(s, e.om);
  if (den && alive(den)) for (const x of e.bev ?? []) if (HANDELSER[x.h].sarar && x.mot === b.id && !x.falsk) minnsFortal(s, den, b, x.t);
  // påhittat om b själv, eller om något b var med om: b vet bättre (steg 3.3.3)
  if (ex?.falsk && ex.mot === b.id) { ertappad(s, b, a, e, 'logn'); lognOmLedaren(s, b, a, e.om); if (e.om === b.id) upplev(s, b, 'lognOmMig', a.name); return; } // fulspelet (steg 10.8.7); en lögn om en själv drar mot Förtegenhet (steg 15.1.159)
  const egen = intryckOm(b, e.om, e.k);
  if (egen && !egen.led && egen.src === undefined && egen.c >= RYKTE.ertappaSaker && v - egen.v > RYKTE.ertappa && v > egen.v * (1 + RYKTE.ertappa)) { ertappad(s, b, a, e, 'overdrev'); return; }
  if (egen && !egen.src && !egen.led) return; // det man såg själv väger tyngre
  const q = byId(s, e.om), om = q ?? { id: e.om, name: e.namn }; // den döda kan vara borta ur folket (compact i steg.ts)
  const led = (e.led ?? 0) + 1;
  // minnet av en död blir mer likt berättarens eget (steg 3.4.2)
  const vb = v * (q && alive(q) ? 1 : RYKTE.dodBer);
  intryck(s, b, om, e.k, vb, c, ex ? { ...ex, sett: undefined } as Bevis : undefined, a.id, led);
  const ny = intryckOm(b, e.om, e.k);
  if (vFast !== undefined && ny && ny.v > vb) ny.v -= (ny.v - vb) * RYKTE.scenNed; // scenens mindre version drar ner
  if (ny && ex) for (const x of e.bev!.slice(1)) addBevis(ny, { ...x, sett: undefined } as Bevis);
  if (forstaGang(s, 'rykte:' + e.om + ':' + e.k) && q) loggBer(s, 'l_rykte', e.om * 31 + e.k.length, { namn: q.name, hen: q.sex === 'm' ? 'han' : 'hon', rykte: d.som ?? d.namn, heder: d.tecken > 0,
    fran: a.name, till: b.name, bevis: ex ? handelseText(ex) : undefined, falsk: !!ex?.falsk, scen: vFast !== undefined, dod: !alive(q) }, 'rel', [e.om]); // vem som berättade, vad det byggde på och om det var en scen (steg 15.1.117)
}
// Skvallerbyttor (steg 10.8.6): den som berättar ett dåligt rykte om en annan, sant eller påhittat, får lite av intrycket
// skvallerbytta hos den som lyssnar. Det väger mindre i en pratsam by (inget vid full Pratsamhet) och upp till dubbelt i en
// förtegen. Seden Pratsamhet och Förtegenhet låses upp när RYKTE.pratOppna dåliga rykten berättats i byn
function pratadeIlla(s: State, a: Person, b: Person, e: Intryck) {
  count(s, 'rykte_daligt');
  if ((s.stat?.rykte_daligt ?? 0) >= RYKTE.pratOppna) oppnaSed(s, 'prat');
  const v = HANDELSER.pratadeIlla.vikt * (1 - (s.seder.v.prat ?? 0));
  if (v > 0) intryck(s, b, a, 'skvaller', v, 1, { h: 'pratadeIlla', t: s.now, mot: e.om, motNamn: e.namn, sett: true });
}
// Elakt prat och lögner gör försoningen svårare när den drabbade får veta det (steg 16.3.351): relationen räknar det som något ont
// (minns.illa, som samtal.ts drar av för). Samma prat, av samma person vid samma tid, räknas en gång, vem som än berättar det
function minnsFortal(s: State, av: Person, drabbad: Person, t: number) {
  const m = (getRel(s, av, drabbad).minns ??= {}), hort = (m.fortal ??= [[], []])[av.id < drabbad.id ? 0 : 1];
  if (hort.includes(t)) return;
  hort.push(t);
  m.illa = (m.illa ?? 0) + 1;
}
// b märker att a ljög eller överdrev om personen i e
function ertappad(s: State, b: Person, a: Person, e: Intryck, h: 'logn' | 'overdrev') {
  const r = getRel(s, a, b);
  r.op = clamp(r.op - RYKTE.ertappaOp, -100, 100);
  intryck(s, b, a, 'logn', HANDELSER[h].vikt, 1, { h, t: s.now, mot: e.om, motNamn: e.namn, sett: true }, undefined, 0, true);
  count(s, 'rykte_' + h);
  if (h === 'logn') {
    tanke(b, 'ljugerOm', s.now, { namn: a.name, v: RYKTE.lognTanke, tid: RYKTE.lognTankeTim * HOUR });
    minnsFortal(s, a, b, e.bev![0].t); // steg 16.3.351
  }
}

// skitsnack (utbrott av grad 2, humor.ts): den som mår dåligt hittar på något om den hen ogillar mest och berättar det för
// den som är närmast. Den det sägs ha hänt (mot) är en annan i byn; när ryktet når hen märker hen att det är påhittat
export function skitsnackOm(s: State, p: Person, lyss: Person) {
  let om: Person | undefined, lagst = 0;
  for (const q of living(s)) {
    if (q === p || q === lyss || ageOf(q, s.now) < ALDER.vuxen) continue;
    const op = s.rels[relKey(p.id, q.id)]?.op ?? 0;
    if (op < lagst || q.id === p.arke) { lagst = q.id === p.arke ? -101 : op; om = q; }
  }
  return om;
}
export function skitsnack(s: State, p: Person, lyss: Person) {
  const om = skitsnackOm(s, p, lyss);
  if (!om) return;
  count(s, 'rykte_skitsnack');
  ljugOm(s, p, lyss, om);
}
// p hittar på något om om och berättar det för lyss: en stöld, något elakt eller ett slag mot en annan i byn (skitsnacket och
// fulspelet, steg 10.8.7 i rost.ts)
export function ljugOm(s: State, p: Person, lyss: Person, om: Person) {
  const slag: HandelseTyp[] = ['stold', 'elak', 'sla'], h = slag[Math.floor(rnd(s, 'rykte', p) * slag.length)];
  const andra = living(s).filter(q => q !== p && q !== om && q !== lyss);
  const mot = andra.length ? andra[Math.floor(rnd(s, 'rykte', p) * andra.length)] : p;
  const d = HANDELSER[h];
  const e: Intryck = { om: om.id, namn: om.name, k: d.i, v: d.vikt * RYKTE.skitsnack, c: 1, t: s.now, bev: [{ h, t: s.now, mot: mot.id, motNamn: mot.name, falsk: true, ...(h === 'stold' ? { sak: 'mat' } : {}) }] };
  beratta(s, p, lyss, e, getRel(s, p, lyss));
}

// ---------- vardagen (steg 3.3.2) ----------
// arbete är en handling med en färdighet eller ett slag av arbete (handlingar.ts), inte att sova, äta eller prata
const arArbete = (a: string) => { const d = ACTS[a as Act]; return !!d && !d.social && !d.vila && d.slag !== 'leka' && (d.arbete !== undefined || d.slag !== undefined); };
function arbetstimmar(p: Person) {
  return vanaSumma(p, arArbete);
}
// en gång i timmen: de som är nära varandra ser om den andra är flitig eller lat och välbärgad, rik eller fattig. Intrycket närmar sig
// det man ser; det som inte stämmer längre bleknar bort
export function stepRykten(s: State, mood: (p: Person, now: number) => number, tim = 1) { // tim: timmarna sedan sist (TAKTER)
  stepSmak(s, mood, tim); // tycke och smak, också när bara en vuxen är kvar
  const folk = living(s).filter(p => ageOf(p, s.now) >= ALDER.vuxen);
  if (folk.length < 2) { for (const p of living(s)) p.ovade = undefined; return; }
  let ht = 0, wt = 0;
  const h = folk.map(p => { const v = arbetstimmar(p); ht += v; return v; }), w = folk.map(p => { const v = p.forv?.w ?? 0; wt += v; return v; });
  const hm = ht / folk.length, wm = wt / folk.length;
  // förmögenheten jämförs med den mittersta i byn, så att en enda rik inte gör alla andra fattiga (steg 4.5.4.7)
  const ws = [...w].sort((a, b) => a - b), mitt = Math.max(RYKTE.rikMin, ws.length % 2 ? ws[ws.length >> 1] : (ws[ws.length / 2 - 1] + ws[ws.length / 2]) / 2);
  const takt = 1 - (1 - RYKTE.vardagTakt) ** tim; // intrycket närmar sig så här mycket på timmarna sedan sist
  // den som är tydligt bäst i byn på varje färdighet (yrkesnamnen, steg 15.3.16): minst RYKTE.yrkeMin och RYKTE.yrkeForsprang före den näst bästa
  const bast = new Map<Skill, Person>();
  for (const [, sk] of YRKE_K) {
    let a: Person | undefined, va = -1, vb = -1;
    for (const p of folk) { const v = p.skill[sk] ?? 0; if (v > va) { vb = va; va = v; a = p; } else if (v > vb) vb = v; }
    if (a && va >= RYKTE.yrkeMin && va - Math.max(0, vb) >= RYKTE.yrkeForsprang) bast.set(sk, a);
  }
  for (let i = 0; i < folk.length; i++) {
    const p = folk[i];
    const flit = hm > 0 ? (h[i] > hm * RYKTE.flitig ? 'flitig' : h[i] < hm * RYKTE.lat ? 'lat' : undefined) : undefined;
    const tig = p.tiggde !== undefined && s.now - p.tiggde < DAY ? 'tigger' : undefined; // fick mat av en främling det senaste året (steg 10.5.11, behov.ts)
    const rik = wm >= RYKTE.rikMin ? (w[i] > mitt * RYKTE.rik ? 'rik' : w[i] > mitt * RYKTE.valbargad ? 'valbargad' : w[i] < mitt * RYKTE.fattig ? 'fattig' : undefined) : undefined;
    const mina = YRKE_K.filter(([, sk]) => bast.get(sk) === p); // färdigheterna p är tydligt bäst på
    for (const q of folk) {
      if (q === p || Math.hypot(q.x - p.x, q.y - p.y) >= RYKTE.syn) continue;
      // yrkesnamnen (steg 15.3.16): den som är tydligt bäst i byn på en färdighet och som q ser öva den. Intrycket närmar sig
      // när q ser det och bleknar när hen inte längre är bäst
      for (const e of q.intryck ?? []) { const sk = INTRYCK[e.k].yrke; if (sk && e.om === p.id && bast.get(sk) !== p) { const f = styrka(e); e.v *= 1 - takt; relEffekt(s, q, p.id, e.k, styrka(e) - f); } }
      for (const [k, sk] of mina) if (p.ovade?.includes(sk)) intryck(s, q, p, k, takt * (1 - (intryckOm(q, p.id, k)?.v ?? 0)), 1);
      for (const [v, grupp] of VARDAG) {
        const mal = v === 'arbete' ? flit : v === 'tigger' ? tig : rik;
        for (const k of grupp) {
          const e = intryckOm(q, p.id, k);
          if (k === mal) intryck(s, q, p, k, takt * (1 - (e?.v ?? 0)), 1);
          else if (e) { const f = styrka(e); e.v *= 1 - takt; relEffekt(s, q, p.id, k, styrka(e) - f); }
        }
      }
    }
  }
  for (const p of living(s)) p.ovade = undefined; // det övade räknas från nu (yrkesnamnen)
}

// ---------- glömska och döden (steg 3.4.1) ----------
// ryktbarheten (hur starka alla intryck i byn av personen är tillsammans) och anseendet (gott minus ont)
// det man bär: ett halsband ger anseende, ett finare mer (steg 8.3.15), och ledarens mantel som ett halsband (steg 8.3.14)
export const PRYD = balans('pryd', { smycke: 0.05, finhet: 0.05, mantel: 0.1 });
function prydnadAnseende(s: State, om: number) {
  let a = 0;
  for (const t of s.ting ?? []) {
    if (t.bar !== om) continue;
    const r = kladAv(t.k);
    if (r?.plagg === 'halsband') a += PRYD.smycke + PRYD.finhet * KLADMATERIAL[r.mat].finhet;
    else if (r?.plagg === 'mantel') a += PRYD.mantel;
    if (t.farg) a += fargKrok.anseende(s, t.farg); // ett färgat plagg, mer när byn tycker om färgen (steg 13.3.2)
  }
  return a * living(s).length;
}
// det byn minns av en död (steg 16.3.472): det hen gjorde, inte vardagsintrycken av hur hen levde den sista tiden. Samma villkor
// när hen dör (rykteDod), i ryktbarheten och när minnet bleknar (glomRykten)
const borta = (s: State, om: number) => { const q = byId(s, om); return !q || !alive(q); };
const minnsOm = (k: IntryckTyp, dod: boolean) => !(dod && INTRYCK[k].vardag);
export function ryktbarhet(s: State, om: number) {
  let r = 0, a = 0;
  const dod = borta(s, om);
  for (const q of living(s)) for (const e of q.intryck ?? []) if (e.om === om && minnsOm(e.k, dod)) { r += vikt(e); a += INTRYCK[e.k].tecken * vikt(e); }
  a += prydnadAnseende(s, om);
  return { r, a };
}
// de levande som bär minnet av personen: de som har ett intryck av hen, den med starkast minne först. Samma intryck som
// ryktbarheten räknar, här per person (helgonet i fliken Tro, steg 16.3.327)
export function minnsAv(s: State, om: number) {
  const ut: { p: Person; v: number }[] = [];
  for (const p of living(s)) { const e = (p.intryck ?? []).filter(x => x.om === om); if (e.length) ut.push({ p, v: e.reduce((n, x) => n + vikt(x), 0) }); }
  return ut.sort((x, y) => y.v - x.v || x.p.id - y.p.id);
}
// arvet (steg 10.8.5): en del av det byn tycker om mor och far, de intryck av föräldern som har en händelse bakom sig (bevis),
// också när föräldern är död. Delen är RYKTE.arv × (1 + seden Härkomst och Förtjänst): hälften vid full Härkomst, inget vid
// full Förtjänst. Ett led; inget sparas, så arvet bleknar med förälderns rykte
export const arvAndel = (s: State) => clamp(RYKTE.arv * (1 + (s.seder.v.fortjanst ?? 0)), 0, 1);
export function arvAnseende(s: State, om: number) {
  const p = byId(s, om), d = arvAndel(s);
  let r = 0, a = 0;
  if (!p || d <= 0 || (p.mother === undefined && p.father === undefined)) return { r, a };
  for (const q of living(s)) if (q.id !== om) for (const e of q.intryck ?? []) if ((e.om === p.mother || e.om === p.father) && e.bev?.length) { r += vikt(e) * d; a += INTRYCK[e.k].tecken * vikt(e) * d; }
  return { r, a };
}
// anseendet med arvet: avgör vem som får leda och vem man följer i faran, och visas i rutan för anseendet
export function anseende(s: State, om: number) {
  const e = ryktbarhet(s, om), v = arvAnseende(s, om);
  return { r: e.r + v.r, a: e.a + v.a, arv: v.a };
}
// den förälder vars rykte är starkt (det samlade intrycket minst rykte), och vad byn kallar hen: till beskrivningen
export function foralderRykte(s: State, p: Person, rykte: number) {
  let bast: { q: Person; k: IntryckTyp; v: number } | undefined;
  for (const id of [p.father, p.mother]) {
    const q = id !== undefined ? byId(s, id) : undefined, top = q && samlatIntryck(s, q.id)[0];
    if (q && top && top[1] >= rykte && top[1] > (bast?.v ?? 0)) bast = { q, k: top[0], v: top[1] };
  }
  return bast;
}
// de viktigaste intrycken av personen i byn (det samlade intrycket), starkast först
export function samlatIntryck(s: State, om: number) {
  const m = new Map<IntryckTyp, number>(), dod = borta(s, om);
  for (const q of living(s)) for (const e of q.intryck ?? []) if (e.om === om && minnsOm(e.k, dod)) m.set(e.k, (m.get(e.k) ?? 0) + vikt(e));
  return [...m].sort((a, b) => b[1] - a[1]);
}
// när någon dör: de som minns hen behåller de viktigaste händelserna, och byn minns hen som det hen var känd för
export function rykteDod(s: State, p: Person) {
  const { r, a } = ryktbarhet(s, p.id);
  // den sista av sina jämnåriga (steg 15.3.16): en gammal vars jämnåriga nu alla är döda får intrycket gammal hos byns vuxna
  if (!p.gast) {
    const jamn = (x: Person, y: Person) => Math.abs(x.born - y.born) <= RYKTE.jamnar * DAY;
    for (const g of living(s)) if (!g.gast && jamn(g, p) && ageOf(g, s.now) >= ALDER.gammal && !living(s).some(q => q !== g && !q.gast && jamn(q, g)))
      for (const q of living(s)) if (q !== g && ageOf(q, s.now) >= ALDER.vuxen) handelse(s, g, 'sistaAvAlder', undefined, undefined, q);
  }
  for (const q of living(s)) for (const e of q.intryck ?? []) if (e.om === p.id) trimDetaljer(e);
  if (r >= RYKTE.dodLog) {
    const top = samlatIntryck(s, p.id)[0];
    if (top) { log(s, `Byn minns ${p.name} som ${INTRYCK[top[0]].som ?? INTRYCK[top[0]].namn}.`, 'death', [p.id]); count(s, 'rykte_minns'); }
    if (r >= RYKTE.legend) { p.fame.push(a >= 0 ? 'Blev en legend i byn' : 'Blev ökänd'); personHand(s, p, 'titel', a >= 0 ? 'Blev en legend i byn.' : 'Blev ökänd.', a >= 0 ? 'gott' : 'ont'); }
  }
}
// en gång i timmen: intrycken bleknar, de allvarliga och det man hört som barn långsammare, och minnet av en död långsammare ju ryktbarare hen var.
// De dödas egna intryck försvinner med dem
export function glomRykten(s: State, hours: number) {
  const rykt = new Map<number, number>();
  const rOf = (om: number) => { let v = rykt.get(om); if (v === undefined) { v = ryktbarhet(s, om).r; rykt.set(om, v); } return v; };
  const avbildad = new Set<number>(); // de som sakerna i byn visar (steg 4.3.3)
  for (const t of s.ting ?? []) if (t.ber?.mo) avbildad.add(t.ber.mo.om);
  for (const t of s.stationer ?? []) if (t.ber?.mo) avbildad.add(t.ber.mo.om);
  for (const r of s.runstenar ?? []) if (r.slag === 'minne') avbildad.add(r.om.id); // den som står på en runsten glöms långsammare (steg 10.6.1)
  // en klenod i byn, eller en sak gjord i sorg efter en död, gör att minnet av hen bleknar långsammare (steg 10.6.15)
  for (const t of [...(s.ting ?? []), ...(s.stationer ?? [])]) { const k = klenod(s, t); if (k) avbildad.add(k.id); if (t.ber?.l === 'sorg' && t.ber.lo !== undefined) avbildad.add(t.ber.lo); }
  for (const p of s.people) {
    if (!p.intryck) continue;
    if (!alive(p)) { p.intryck = undefined; continue; }
    const tau = 24 * (RYKTE.glomDygn + stat(p, 'minne', s.now) / RYKTE.glomMinne);
    p.intryck = p.intryck.filter(e => {
      const q = byId(s, e.om), dod = !q || !alive(q);
      if (!minnsOm(e.k, dod)) return false;
      if (INTRYCK[e.k].vardag) return e.t >= s.now - hours * HOUR || styrka(e) >= RYKTE.glomGrans; // det som ses nu glöms inte
      let t = tau * ((e.bev?.[0] && HANDELSER[e.bev[0].h].vikt >= RYKTE.tungVikt) ? RYKTE.glomTung : 1);
      if (e.barn) t *= RYKTE.barnGlom; // hört som barn (steg 16.3.349)
      if (dod) t *= RYKTE.dodGlom + rOf(e.om) / RYKTE.dodRykte;
      if (dod && q && isKin(p, q)) t *= RYKTE.dodSlakt;
      if (dod && avbildad.has(e.om)) t *= RYKTE.konstGlom;
      if (dod && (p.paminnd?.[e.om] ?? -Infinity) > s.now - RYKTE.paminnDygn * DAY) t *= RYKTE.paminnGlom;
      e.c *= Math.exp(-hours / t);
      if (dod) trimDetaljer(e);
      return styrka(e) >= RYKTE.glomGrans;
    });
    if (!p.intryck.length) p.intryck = undefined;
    if (p.paminnd) { for (const k in p.paminnd) if (p.paminnd[k] <= s.now - RYKTE.paminnDygn * DAY) delete p.paminnd[k]; if (!Object.keys(p.paminnd).length) p.paminnd = undefined; }
  }
  kandaRakna(s);
}
// kända och ökända (steg 10.6.14): byns samlade minne av varje person, levande eller död, som ryktbarheten utan prydnaderna.
// Räknas när intrycken bleknat (var fjärde timme) och väger in när någon väljer vem hen pratar, kväder, avbildar, ristar eller skriver om
export function kandaRakna(s: State) {
  const k: Record<number, number> = {};
  for (const q of living(s)) for (const e of q.intryck ?? []) k[e.om] = (k[e.om] ?? 0) + vikt(e);
  s.kanda = k;
}
export const kandVikt = (s: State, om: number) => Math.min(RYKTE.kandMax, 1 + RYKTE.kand * (s.kanda?.[om] ?? 0) / RYKTE.legend);
// när en högtid eller en ledd bön slutar (kult.ts) berättar prästen för alla som är med om en död hen själv minns, den som
// byn minns mest helst; om de ökända bara om trons bud tillåter att man talar illa om de döda
export function prastMinns(s: State, pr: Person, med: Person[]) {
  const tiger = budTillfalle(s, 'talaIlla', pr);
  const val = (pr.intryck ?? []).filter(e => { const q = byId(s, e.om); return e.om !== pr.id && (!q || !alive(q)) && !(tiger && INTRYCK[e.k].tecken < 0); });
  if (!val.length) return;
  const e = pickViktat(s, val, val.map(x => styrka(x) * (INTRYCK[x.k].tecken < 0 ? RYKTE.delaNeg : 1) * tystFaktor(s, pr, x.om) * kandVikt(s, x.om)), 'rykte', pr); // samma vikter som skvallret
  for (const q of med) if (q !== pr && q.id !== e.om) berattaMinne(s, pr, q, e, getRel(s, pr, q));
  count(s, INTRYCK[e.k].tecken < 0 ? 'prastVarnar' : 'prastMinns');
}
// en påminnelse om en död (steg 10.4.8): minnet bleknar långsammare en tid (RYKTE.paminnGlom). Gravtexten, runstenen och boken använder den med 10.6.15
// den som läser en skrift (steg 10.6.1, skrift.ts) får intrycket i andra hand: beviset b om personen om, med skrivaren som källa
export function lasIntryck(s: State, q: Person, om: { id: number; namn: string }, b: Bevis, src: number, del: number) {
  const d = HANDELSER[b.h];
  intryck(s, q, { id: om.id, name: om.namn }, d.i, d.vikt * del, RYKTE.sjalvSaker, { ...b, sett: undefined } as Bevis, src, 1, false, !!d.prestation);
}
// Minnets detaljer (steg 10.6.15): påminnelsen höjer också säkerheten med en del av det som fattas (RYKTE.paminn), mer ju längre sedan förra påminnelsen,
// och lägger tillbaka en händelse som påminnelsen själv bär (bev: runstenens, bokens, gravtextens, kvädets, samtalets, prästens) när minnet är starkt
// nog att rymma den. En händelse som p själv ska ha varit med om men vet är påhittad kommer inte tillbaka
export function paminn(s: State, p: Person, vem: number, bev?: Bevis[]) {
  const q = byId(s, vem);
  if (q && alive(q)) return;
  const forra = p.paminnd?.[vem];
  (p.paminnd ??= {})[vem] = s.now;
  const del = RYKTE.paminn * Math.min(1, forra === undefined ? 1 : (s.now - forra) / (RYKTE.paminnDygn * DAY));
  for (const e of p.intryck ?? []) {
    if (e.om !== vem) continue;
    e.c += (1 - e.c) * del;
    for (const b of bev ?? []) {
      if (HANDELSER[b.h].i !== e.k || (b.falsk && b.mot === p.id) || e.bev?.some(x => x.h === b.h && x.t === b.t) || (e.bev?.length ?? 0) >= detaljer(e)) continue;
      (e.bev ??= []).push({ ...b, sett: undefined } as Bevis);
      count(s, 'detaljTillbaka');
    }
  }
}
// hur många händelser man minns om en död: efter hur starkt minnet är, minst 1 och högst bevMax
export const detaljer = (e: Intryck) => Math.max(1, Math.min(RYKTE.bevMax, Math.ceil(styrka(e) / RYKTE.detalj - 1e-9)));
// ... och när minnet bleknar faller den minst viktiga först (den äldsta av två lika viktiga)
function trimDetaljer(e: Intryck) {
  const n = detaljer(e);
  if (!e.bev || e.bev.length <= n) return;
  e.bev = e.bev.map((b, i) => ({ b, i })).sort((x, y) => bevVikt(y.b) - bevVikt(x.b) || y.b.t - x.b.t || x.i - y.i).slice(0, n).sort((x, y) => x.i - y.i).map(x => x.b);
}
export const intryckStyrka = (e: Intryck) => styrka(e);

// ---------- tycke och smak (steg 3.3.5) ----------
// smaken: 'a:' + arbete eller 'm:' + mat, från -1 (avsmak) till 1 (tycke)
export const smakAv = (p: Person, k: string) => p.smak?.[k] ?? 0;
export function smaka(p: Person, k: string, d: number) {
  const v = clamp(smakAv(p, k) + d, -1, 1);
  if (Math.abs(v) < 1e-3) { if (p.smak) delete p.smak[k]; return; }
  (p.smak ??= {})[k] = v;
}
// en ny människa: få har någon smak från början
const STARTSMAK = ['a:samla', 'a:jakt', 'a:fiske', 'a:ved', 'm:abborre', 'm:bar', 'm:svamp', 'm:kott'];
export function startSmak(s: State, p: Person) {
  fargKrok.fodd(s, p); // en favoritfärg (FARGSMAK i farg.ts, steg 13.3.5): räknad ur platsen i slumpen, utan att ta ur den
  if (rnd(s, 'rykte', p) >= RYKTE.smakStart) return;
  const k = STARTSMAK[Math.floor(rnd(s, 'rykte', p) * STARTSMAK.length)];
  smaka(p, k, (rnd(s, 'rykte', p) < RYKTE.smakTycke ? 1 : -1) * RYKTE.smakStartV);
}
// en gång i timmen: barnet nära en förälder som arbetar får tycke för arbetet, och den vuxne som är glad eller ledsen när hen
// arbetar får tycke eller avsmak för det
function stepSmak(s: State, mood: (p: Person, now: number) => number, h = 1) {
  const folk = living(s);
  for (const p of folk) {
    const act = p.task?.act;
    if (ageOf(p, s.now) < ALDER.vuxen) {
      const f = folk.find(q => isParent(q, p) && Math.hypot(q.x - p.x, q.y - p.y) < RYKTE.syn && q.task?.act !== undefined && arArbete(q.task.act));
      if (f) smaka(p, 'a:' + f.task!.act, RYKTE.smakBarn * h);
      continue;
    }
    // smaken för mat bleknar om den inte förnyas (steg 9.6.6), som andra minnen
    for (const k in p.smak ?? {}) if (k.startsWith('m:')) smaka(p, k, -Math.sign(p.smak![k]) * Math.min(Math.abs(p.smak![k]), (Math.abs(p.smak![k]) * RYKTE.smakBlekna + 1e-4) * h));
    if (!act || !arArbete(act)) continue;
    const m = mood(p, s.now);
    if (m > RYKTE.smakGlad) smaka(p, 'a:' + act, RYKTE.smakArbete * h);
    else if (m < RYKTE.smakLedsen) smaka(p, 'a:' + act, -RYKTE.smakArbete * h);
  }
}
// när p äter (behov.ts): ett barn med en förälder nära får tycke för maten, och den som tycker om (eller inte) det hen äter
// blir lite gladare (eller inte)
export function smakMat(s: State, p: Person, per: Record<string, number>) {
  let k: string | undefined, n = 0;
  for (const x in per) if (per[x] > n) { n = per[x]; k = smakSak(x); }
  if (!k) return;
  if (ageOf(p, s.now) < ALDER.vuxen && living(s).some(q => isParent(q, p) && Math.hypot(q.x - p.x, q.y - p.y) < RYKTE.syn)) smaka(p, 'm:' + k, RYKTE.smakMat);
  const v = smakAv(p, 'm:' + k);
  if (Math.abs(v) > RYKTE.smakKanns) tanke(p, v > 0 ? 'smakGott' : 'smakAckligt', s.now, { v: v * RYKTE.smakTanke, tid: RYKTE.smakTankeTim * HOUR });
}
// favoriter och avsky (steg 9.6.6): en fin måltid ger tycke för huvudingrediensen, en matförgiftning avsmak för det man åt
export const smakFinMaltid = (p: Person, k: string) => smaka(p, 'm:' + k, RYKTE.smakFin);
export const smakForgiftad = (p: Person, k: string) => smaka(p, 'm:' + k, -RYKTE.smakForgiftad);
export const favoriter = (p: Person) => Object.entries(p.smak ?? {}).filter(([k, v]) => k.startsWith('m:') && Math.abs(v) >= RYKTE.smakFavorit).map(([k, v]) => ({ k: k.slice(2), v }));
// i ett samtal berättar a om sin favoritmat eller det hen avskyr, och b, som står a nära, börjar tycka likadant (steg 9.6.6)
export function berattaSmak(a: Person, b: Person, op: number) {
  if (op < 20) return;
  const f = favoriter(a).sort((x, y) => Math.abs(y.v) - Math.abs(x.v))[0];
  if (f) smaka(b, 'm:' + f.k, Math.sign(f.v) * RYKTE.smakSprid);
  fargKrok.samtal(a, b, op); // och om sin favoritfärg (steg 13.3.5)
}
// den som blev förgiftad av svamp får avsmak för svamp (fynd.ts)
export const smakGift = (p: Person) => smaka(p, 'm:svamp', -RYKTE.smakGift);
// arbetet: smaken drar i valet (val.ts, lusten)
export function smakDrag(p: Person, acts: readonly string[]) {
  if (!p.smak) return 1;
  let v = 0;
  for (const a of acts) v += smakAv(p, 'a:' + a);
  return 1 + RYKTE.smakDrag * v / acts.length;
}

// ---------- att visa ----------
// utan namnet först (mot = den det gällde, när hen ska heta något annat än sitt namn)
export function handelseText(b: Bevis, mot = b.motNamn) {
  const d = HANDELSER[b.h];
  return (b.igen && d.igen || mot === undefined && d.utan || d.text).replace('{om}', mot ?? 'någon').replace('{sak}', b.sak ?? 'något');
}
export function bevisText(b: Bevis, om: string) {
  return `${om} ${handelseText(b)}`;
}
// samma bevis flera gånger står en gång med antalet i ord: "Frönvi vann ett slagsmål mot Ingrulf (tre gånger)" (steg 6.7.8)
function sammaGanger(L: string[]) {
  const n = new Map<string, number>();
  for (const t of L) n.set(t, (n.get(t) ?? 0) + 1);
  return [...n].map(([t, k]) => k > 1 ? `${t} (${tal(k)} gånger)` : t);
}
export function intryckText(s: State, e: Intryck) {
  const sure = e.c >= 0.75 ? 'säker' : e.c >= 0.4 ? 'ganska säker' : 'osäker';
  const q = byId(s, e.om), dod = !q || !alive(q);
  const varifran = e.src === undefined && !e.led ? 'såg det själv' : `hörde det av ${byId(s, e.src ?? -1)?.name ?? 'någon'}${(e.led ?? 1) > 1 ? `, ${e.led} led från den som såg det` : ''}`;
  const slag = dod && (e.led ?? 0) >= RYKTE.legendLed ? 'en legend' : dod && (e.led ?? 0) >= RYKTE.berattelseLed ? 'en berättelse' : '';
  const falsk = e.bev?.some(b => b.falsk) ? 'påhittat' : '';
  const sant = falsk || (e.led && e.bev?.length && e.v > HANDELSER[e.bev[0].h].vikt * 1.4 ? 'överdrivet' : '');
  return { namn: INTRYCK[e.k].namn, som: INTRYCK[e.k].som ?? INTRYCK[e.k].namn, sym: INTRYCK[e.k].sym, sure, varifran, slag, sant, bevis: sammaGanger((e.bev ?? []).map(b => bevisText(b, e.namn))), dod };
}
// symbolen för en död som minns: en stjärna för en legend, en dödskalle för den ökända
export function dodSymbol(s: State, om: number) {
  const { r, a } = ryktbarhet(s, om);
  return r < RYKTE.legend ? '' : a >= 0 ? '★' : '☠';
}
// anseendet som symbol (personrutan)
export function anseendeSym(s: State, om: number) {
  const { r, a } = anseende(s, om);
  return r < 0.3 ? '' : a > r * 0.3 ? '😇' : a < -r * 0.3 ? '😈' : '😐';
}
// anseendet i ord och vad byn tycker (steg 3.10.5), till exempel "Dåligt anseende: byn tycker att hen är våldsam och en
// lögnare". De intryck som är minst en fjärdedel så starka som det starkaste kommer med, högst tre
export function anseendeText(s: State, om: number) {
  const a = anseendeSym(s, om), top = samlatIntryck(s, om), q = byId(s, om);
  if (!a || !top.length) return `Byn har ingen särskild bild av ${q ? honom(q) : 'den'}.`;
  const ord = top.filter(([, v]) => v >= top[0][1] / 4).filter(([k]) => k !== 'valbargad' || !top.some(([j]) => j === 'rik')).slice(0, 3).map(([k]) => INTRYCK[k].som ?? INTRYCK[k].namn);
  const lista = ord.length > 1 ? `${ord.slice(0, -1).join(', ')} och ${ord[ord.length - 1]}` : ord[0];
  return `${a === '😇' ? 'Gott' : a === '😈' ? 'Dåligt' : 'Blandat'} anseende: byn tycker att ${q ? han(q) : 'den'} är ${lista}.`;
}

// ---------- varningar och larm (steg 3.7.11) ----------
// Bara de som ser eller hör vet om en strid. Den som slåss eller ser en fara ropar; ropet hörs runt hor rutor, längre på
// natten när det är tyst (dimman tar inte ljudet), och den som hör ropar för det mesta vidare, så att larmet sprids genom
// byn. Storleken (hur många, eller hur farligt) förvrängs lite för varje led. Den som har ett utbrott kan ropa falskt larm
// (humor.ts). Den som hört larmet minns det en stund (p.larm); vad man gör (springer dit eller flyr) kommer med rovdjuren
// (3.7.1) och räderna (11.2.5), och anfallarna som samlas i utkanten och vakten som ser dem med räderna. Horn, trumma och
// vakthund kommer senare som tekniker
export const LARM = balans('larm', {
  trumma: 2.5, // trumman hörs så många gånger längre än ett rop (steg 8.7.12)
  dov: 0.25, // under den här hörseln hör man inte rop (steg 8.2.2)
  hor: 15, // ropet hörs så här många rutor ...
  natt: 1.5, // ... gånger så här mycket på natten
  vidare: 0.8, // den som hör ropar vidare med den här chansen
  forvrang: 0.3, // storleken förvrängs upp till så här mycket (del) åt båda hållen för varje led
  falskt: 0.1, // chansen att ett utbrott (grad 2 eller mer, inte barnens) blir ett falskt larm
  tim: 6, // man minns larmet så här många timmar
  oro: 0.05, // den som hör ett larm oroar sig så här mycket ...
  oroTim: 2, // ... så här många timmar
});
export interface Larm { t: number; vad: string; storlek: number; led: number; falskt?: true; varnat?: 1; slut?: 1 /* larmet har bleknat (larmGaller, steg B.59) */; om?: number[] /* rövargängen larmet gäller (steg B.51) */ } // varnat: hen har själv varnat vidare (steg 10.1.12, rovare.ts)

// ett larm om vad (storleken: hur många eller hur farligt). ropare ropar först (de vet redan). om: rövargängen larmet gäller
// (steg 15.1.63), som läggs till dem man redan vet om; utan om gäller larmet varje gäng. Returnerar de som hörde det
// vad ett larm gällde, med ord (l_larm, steg 6.7.7); nycklarna är vad i larma()
export const LARM_VAD: Record<string, string> = { 'slagsmål': 'det slåss i byn', fara: 'det är fara på väg', varg: 'vargarna kommer', rovare: 'rövare är på väg', brand: 'det brinner', tornado: 'en storm är på väg', rymning: 'någon slår på fängelsets dörr', bjorn: 'en björn är nära byn', flod: 'vattnet stiger mot husen' }; // björnen och översvämningen (steg 12.1.142) // rymningen (steg 11.12.5)
export function larma(s: State, vad: string, storlek: number, ropare: Person[], falskt = false, om?: number[]): Person[] {
  // hornet hörs över hela kartan och trumman längre än ett rop (steg 8.7.11–8.7.12)
  const harHorn = ropare.some(p => (s.ting ?? []).some(t => t.k === 'horn' && tingNas(s, t) && (t.hos === p.id || t.agare === p.id || t.agare === undefined))), harTrumma = !harHorn && ropare.some(p => (s.ting ?? []).some(t => t.k === 'trumma' && tingNas(s, t) && (t.hos === p.id || t.agare === p.id)));
  const hor = harHorn ? 1e4 : LARM.hor * (isLight(s.now) ? 1 : LARM.natt) * (harTrumma ? LARM.trumma : 1);
  const vet = new Set<Person>(ropare), hort: Person[] = [];
  const omFor = (p: Person) => om ? { om: [...new Set([...(p.larm?.[vad]?.om ?? []), ...om])] } : {};
  for (const p of ropare) horLarm(p, { t: s.now, vad, storlek, led: 0, ...(falskt ? { falskt: true as const } : {}), ...omFor(p) });
  let ropar = [...ropare];
  for (let led = 1; ropar.length; led++) {
    const nya: Person[] = [];
    for (const q of living(s)) {
      if (vet.has(q) || q.gast || horsel(q) < LARM.dov) continue; // den som knappt hör hör inte ropet (steg 8.2.2), och byns larm sprids bland byborna (steg B.3)
      const fran = ropar.find(r => Math.hypot(r.x - q.x, r.y - q.y) <= hor);
      if (!fran) continue;
      vet.add(q); hort.push(q);
      const st = Math.max(1, Math.round((fran.larm?.[vad]?.storlek ?? storlek) * (1 + LARM.forvrang * (2 * rnd(s, 'rykte', q) - 1))));
      horLarm(q, { t: s.now, vad, storlek: st, led, ...(falskt ? { falskt: true as const } : {}), ...omFor(q) });
      tanke(q, 'hordeRop', s.now, { vad, v: -LARM.oro, tid: LARM.oroTim * HOUR });
      count(s, 'larm_hort');
      if (rnd(s, 'rykte', q) < LARM.vidare) nya.push(q);
    }
    ropar = nya;
  }
  count(s, falskt ? 'larm_falskt' : 'larm');
  // raden ur mallen l_larm (steg 6.7.7): vad ropet gällde med ord ur LARM_VAD
  if (hort.length) loggBer(s, 'l_larm', ropare[0].id, { namn: lista(ropare.map(p => p.name)), vad, vadtext: LARM_VAD[vad] ?? vad, n: tal(hort.length), ensam: hort.length === 1, falskt, horn: harHorn, trumma: harTrumma }, 'rel', ropare.map(p => p.id));
  return hort;
}
// En person minns ett larm per sort (steg 12.1.211): ett rop om björnen skriver inte över det man vet om rövarna, och varje
// system frågar efter sitt
export function horLarm(p: Person, l: Larm) { (p.larm ??= {})[l.vad] = l; }
// minns p ett larm om vad nu?
export const larmNu = (s: State, p: Person, vad: string) => { const l = p.larm?.[vad]; return l && s.now - l.t < LARM.tim * HOUR ? l : undefined; };
import { smakSak } from './ratter';
import { tanke } from './tankar';
