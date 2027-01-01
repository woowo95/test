import { type Brist, type PlatsRegel, SATSER, type SatsVara, stationRader } from './stationfalt';
import type { OlyckaDef } from './halsa';
import { sittTrangsel } from './trangsel';
import { bestamd, husIMening } from './ord';
import { kronikaBer, personFalt } from './berattelser';
import { bynsMitt, omrade, utanforByn } from './omrade';
import { RECEPT, type ReceptRad } from './recept';
import { clamp, hash3 } from './slump';
import { Act, DAY, type Skill, Fire, GRANNAR4, H, HOUR, MIN, Person, SEC, State, T, Task, W, inMap, fragMinne } from './typer';
import { LAGET, fragaKoll, iFraga, medFragor } from './fraga';
import { eldPlats, eldensRutor, getMap } from './karta';
import { knows, tekStorlek } from './teknik';
import { ALDER, ageOf, alive, byId, count, andraGor, enTill, familjOf, forstaGang, gjort, living, log, minnasFor, upptagen } from './folk';
import { han, hans, sinOrd, stor } from './ord';
import { getable, isFamily, Recept, takeMaterial } from './behov';
import { byBrist, eldReserv, materialBuffert, stationBrist } from './forradsmal';
import { Ting, newTing, freeTools, nTools, redskapSlitet, tingOf, wearTool, ingenHar, forstAv, tingLedigt } from './agande';
import { BYN, kyrkaId } from './egendom';
import { troOf } from './religion';
import { troshusRum, trosMobelBrist } from './troshus';
import { stallTing, tingNas, garAttNa, agarFamilj, capacity, LAGER, Zone, LagerSort, amountOf, eldRutor, isStored, stacksOf, ingetIElden, bordanAv, flyttaLager, inZone, heltFordelat, laggPaRutan, ownsId, pilesInne, put, stallBorta, usable, use, zoneAt, zonesOf } from './lager';
import { PLATS } from './plats';
import { balans } from './balans';
import { Hus, Rum, bitAt, blocked, freeNear, gridOf, housesOf, husById, roofed, roomAt, touch } from './byggnad';
import { HUS, bedTile, fahusUtanKrubba, husFolk, krubbaKrok, fnOf, langhusRum, rumFnOf, samlingRum, sovHus, sovKvar, sovPlats } from './byggnader';
import { coldOf, nederbord, temperature } from './vader';
import { ACTS, GARVA_ACTS, redskapTal } from './handlingar';
import { rivalFlit } from './ekonomi';
import { SAKER, isTool, viktOf } from './saker';
import { kvHaller, nyKvalitet } from './kvalitet';
import { kunnaFart, kunnaVikt } from './kunna';
import { groundOf, stationPaMarken, tileOf } from './mark';
import { FOREST } from './vag';
import { harHinder, hinderAttTa, hinderTid } from './skog';
import { brasaMal, nyEld } from './brasor';
import { vidEld } from './eld';
import { rumTaggar, stationIRum } from './rum';
import { finBrist } from './forvantan';
import { rumAngar } from './stada';
import { faltAt, faltOf, faltRutor } from './odling';
import { angAt } from './slatter';
import { BIN, blommar, dragDelat, dragSok, retaBo } from './bin';
import { underMinnet } from './sjo';
import { paStrak } from './strak';

// ---------- arbetsstationer och möbler (steg 2.2.3, 2.2.5) ----------
// En station är en plats i byn där ett visst arbete görs: vid slaktbänken slaktas viltet och fisken rensas, vid slöjdbänken
// (som hette flätarbänken före v59) tvinnas rep och flätas korgar (steg 2.2.4). Möblerna står i samma register och byggs
// på samma sätt: halmbädden är den första (steg 2.2.5), och den som sover i den vilar upp sig fortare. Varje sorts
// station är en rad i registret STATIONER: vad den kräver (tekniken och materialet), hur länge den tar att bygga, vilka
// handlingar som görs där och hur många knivar som ligger kvar vid den. En ny station blir en rad här (grillställningen
// 2.8.1). Det enklaste görs med händerna var som helst; så länge byn inte har stationen görs arbetet vid elden som förut
// (spotFor i val.ts). Det som står under bara görs inte alls utan stationen: viltet slaktas och fisken rensas bara vid
// slaktbänken (2.2.6, 2.2.8), och innan byn har en äts det fällda djuret och den hela abborren som de är, med mindre kött och
// inget ben eller skinn; korgen flätas bara vid slöjdbänken. Rep tvinnas fortare vid slöjdbänken än för hand vid elden, och de enkla
// redskapen görs där lite fortare (fart i registret, fartVid).
// Byggs gör den av den som kan tekniken och har tid för handarbete (craft i val.ts), med materialet ur förrådet efter
// behovsstegen (behov.ts). Arbetet kan avbrytas: stationen står kvar halvbyggd och vem som helst som kan tekniken bygger
// klart den. Den tar en eller flera rutor (bredd och djup i registret), där inget annat får ligga eller byggas (usable i
// lager.ts), och den kan stå vriden (rot: bredd och djup byter plats), men står helst som i registret. Registret säger om
// den står ute eller inne (inne): ute står den nära elden, inne på golvet i ett färdigt hus, med golv framför sig där man
// står och arbetar, och bara där den inte tar en sovplats som någon behöver (sovKvar i byggnader.ts). En slöjdbänk som
// byggdes ute före v59 bärs in när ett hus har plats (barIn). Rivs huset försvinner det som stod inne. En möbel som sover (halmbädden) är en
// sovplats, och rutorna den tar är inga andra sovplatser (byggnader.ts). Byn kan ha flera av allt utom det som är enda (högsätet),
// och de byggs så länge projektet säger att byn saknar dem (projekt.ts, steg 16.3.159). På kartan ritas den uppifrån, med en bild lika stor som rutorna (ikoner.ts).
// Redskapsplatserna (vid i registret): en kniv hör till slaktbänken och en bensyl till slöjdbänken (Ting.vid), och de ligger kvar
// där när ingen använder dem, så att det alltid finns en kniv när någon ska slakta. Saknas redskapet vill byn ha ett till (VILL i
// redskap.ts), och det som görs läggs vid bänken. Det som kräver redskapet (kraver: kläderna kräver bensylen, steg 2.3.2) görs
// inte förrän det ligger där, och det slits för varje sak som görs (slitVid).

// ---------- balanstal (regel 8) ----------
export const STATION = balans('station', {
  bankPer: 4, // långhuset vill ha en bänk per så här många sovplatser (steg 10.2.68)
  tung: 40, // en station väger minst så här mycket (kilo, steg 16.1.158); möblerna väger sitt material (steg 16.3.522)
  forstaHinner: 60, // så många minuters arbete som väntar vid en station byn saknar ger full brist (nyBrist i forradsmal.ts, steg 16.1.157)
  hinner: 60, // så många minuter arbete som får vänta vid en arbetsstation: väntar mer vill byn ha en till (koBrist i forradsmal.ts, steg 12.1.150, 16.3.159)
  mattaFin: 0.5, mattaStorlek: 0.4, mattaTyg: 0.15, // mattans storlek (steg 10.7.6): lusten gånger 1 + mattaFin för en finare + ägarens smak (upp till mattaStorlek), mot bristen på tyg gånger mattaTyg per tyg
  mattaTygMal: 10, // tyget räknas som en brist när byn har mindre än så här mycket av det
  pyntAvtar: 0.3, // lusten efter ett pynt till är så här stor del av lusten efter det förra (steg 10.2.43)
  kvLite: 0.1, kvMer: 0.2, // hur mycket bättre det som görs vid stationen blir (steg 9.4.9, kv i STATIONER): slöjdbänken, örtköket och fångstbänken lite, snickarbänken mer
  skrivFart: 1.5, // så många gånger fortare ett blad eller en del i en bok skrivs vid skrivpulpeten (steg 10.6.11)
  // dragningen mot mitten (steg 9.4.8): hur mycket en station ute används glöms på brukatDygn dygn; att flytta den är värt det
  // gånger hur många rutor närmare dem som använder den, delat med flyttFull, och den nya platsen ligger minst flyttMinste närmare
  brukatDygn: 3, flyttFull: 60, flyttMinste: 3,
  lyftMin: 2, // minuter att lyfta en möbel, och att ställa ner den (baraStation, steg 16.1.159)
  bordHemma: 10, // man äter helst där man bor: ett bord i någon annans familjehus är så här många rutor längre bort (steg 10.11.11)
  bordUte: 20, // när det är kallt eller regnar är ett bord ute så här många rutor längre bort än ett inne (steg 7.2.8)
  uteTill: 2, // en station ute har alltid någon ruta högst så här många rutor utanför byns område, så att den hör ihop med byn (sokUte, steg 16.3.636)
  likaVikt: 0.5, likaMax: 6, // en ruta närmare en station av samma slag är värd så här mycket av en ruta närmare det arbetet hämtar; längre bort än likaMax spelar avståndet ingen roll
  slaktTill: 9, slaktAvst: 6, // slaktbänken står högst och helst så här många rutor från byn, eftersom den är smutsig (steg 2.10.16)
  kolTill: 14, kolAvst: 8, // kolmilan står högst och helst så här många rutor från byn, eftersom den kastar gnistor (steg 12.2.1)
  utkantMin: 1, // det som står i byns utkant står aldrig närmare byns område än så här (om ingen plats längre bort är ledig, t.ex. för skogen)
  knivplatser: 1, // så många knivar som ligger kvar vid slaktbänken
  repFart: 2, // rep tvinnas så här många gånger fortare vid slöjdbänken än för hand ...
  redskapFart: 1.25, // ... och de enkla redskapen görs så här många gånger fortare där (Björn, efter v90) ...
  vidBank: 1.5, // ... av den som står så här nära bänken (rutor)
  vriden: 0.5, // en station som står vriden får så här många poäng (färre är bättre), så att den helst står som i registret
  badd: 0.1, // inne: så här många poäng mindre för varje sida som står mot en vägg ...
  dorr: 1, // ... och så här många fler för varje ruta bredvid en öppning, där man går in
  gangMin: 3, gangSok: 6, // en station ute får stå i en gång mellan husen (väggar på båda sidor, högst gangSok rutor bort) bara om gången är minst gangMin bred, och då mot en vägg med husMellan fritt bredvid (steg 4.5.4.5)
  utanHus: 8, // ute: så många rutor längre bort ställs hellre en station som ska kunna få ett hus runt sig (husRunt), än där väggarna inte får plats
  uteVagg: 0.6, // ute: så här många poäng mindre för varje ruta som står mot en husvägg (Björn efter v101: stationerna står snyggt mot väggarna)
  samling: 1, // ... och så här många mindre i ett hus där ingen sover (samlingshuset), för det som inte är en bädd
  kokSamla: 1.5, // ... och så här många mindre för en av kökets stationer i ett rum som redan är ett kök (steg 10.2.92)
  fallVarme: 0.5, // den som sover under en skinnfäll kyls så här mycket mindre (av det som når in i huset)
  tackeVarme: 0.7, // ... under ett ylletäcke (steg 13.3.1)
  kuddeVila: 1.1, // den som sover på en fjäderkudde vilar så här många gånger så fort (steg 13.3.1)
  // förvaringen (steg 2.3.6): hyllan, kistan och redskapsstället
  hyllaRymmer: 3, // ... och rymmer så många högar av ett slag
  vagnRymmer: 3, // grundarnas trasiga vagn rymmer så många högar av ett slag (steg 11.6.13)
  kistaRymmer: 2, // ... och så många högar (en gammal kista i lagret). Det som ligger i den slits som under tak
  kistaVill: 2, kistaTing: 6, // den som har så många egna redskap och kläder som ingen använder vill ha en kista, och den rymmer så många (steg 2.10.18)
  stallRymmer: 4, // ... och så många redskap
  vapenRymmer: 6, // vapenstället rymmer så många vapen och sköldar (steg 15.5.3) ...
  rustningRymmer: 2, // ... och rustningsstället en rustning med hjälm
  bokhyllaRymmer: 6, // ... och bokhyllan så många blad och böcker (steg 10.6.16)
  forvarFulla: 6, // byn vill ha en hylla eller kista fullt ut när så många fulla högar ligger på golvet i lagren ...
  forvarLosa: 4, // ... och ett ställ när så många redskap ligger på golvet ...
  forvarAndel: 0.5, forvarAndelFull: 0.9, // ... och en hylla redan när golvet i förrådshusen börjar bli fullt: från så stor andel av golvet med högar, fullt ut vid den andra (steg 4.5.4.6)
  // latrinen (steg 2.7.2): en grävd grop i byns utkant
  latrinSpade: 0.1, // benspaden slits så här mycket för varje latringrop som grävs (RT.latrinMin i recept.ts) (tio gropar per spade)
  latrinRymmer: 150, // så många toabesök ryms i gropen innan den är full och fylls igen
  latrinNy: 0.85, // byn gräver en ny när den den har är så här full
  kupaTill: 12, // bikupan (steg 10.10.16) står högst så här många rutor från byn, på den lediga plats där draget är störst
  latrinTill: 10, // gropen ligger högst så här många rutor från byn (lägret och husen) ... (Björn efter v107: alltid ganska långt bort, steg 2.10.21)
  latrinAvst: 5, // ... och minst så här långt; helst ligger den latrinMal rutor från byns område (steg 4.5.4.5: lika långt som de närmaste fälten; fälten får ligga längre bort sedan steg 6.2.9) ...
  latrinMal: 8,
  latrinVatten: 8, // ... och, när byn lärt sig att smutsen når vattnet (s.hygien), helst så här många rutor från vattnet ...
  latrinVattenPoang: 1, // ... med så här många poäng (färre är bättre) för varje ruta för nära, gånger s.hygien
  // grillställningen (steg 2.8.1, matlagning.ts): grenar och rep över elden
  // torkställningen (steg 2.8.2, matlagning.ts): två A av grenar och en slå, surrade med rep
  // en lägereld till (steg 2.9.1, 4.5.6.8, brasor.ts): en ring av stenar
  brasaFran: 2.5, // lägerelden ligger helst så här många rutor från mitten av sovplatserna den är till för ...
  brasaSok: 4, // ... och högst så här många rutor därifrån
  // pyntet (steg 4.3.4, pynt.ts): möbler som bara är till för att pynta, i rummet där ägaren sover
  drejFart: 2, // så många gånger fortare lerkrukorna formas på drejskivan (steg 12.4.1)
  sangVila: 0.13, sangGlad: 0.11, // sängen (steg 12.4.3): vilan per timme (halmbädden KROPP.restBadd) och tanken Sov gott i sängen, gånger kvaliteten
  // sittplatserna vid bordet (steg 12.4.4): stubben, pallen och stolen (nivån i SATEN). Per nivå: så mycket mer vila per timme för den som
  // sitter, så mycket bättre tanken av måltiden vid bordet, och så många rutor närmare en bättre plats känns när man väljer var man sätter sig.
  // Stubben och stolen vid en bänk ger en nivå vila mer än att stå eller ligga på marken (steg 13.8.18)
  sittVila: 0.02, sittGlad: 0.25, sittVal: 2,
  vilaGang: 0.005, // vilan söker en plats (steg 13.8.18): så mycket vila per timme som varje ruta att gå dit kostar i valet av plats
  bredvidGlad: 0.03, bredvidTim: 8,
  dassTill: 6, dassAvst: 3, dassSmuts: 0.5, // utedasset (steg 12.4.9) står högst och helst så här många rutor från byn, och smutsar vattnet så här mycket mot latrinen
  vaggaVila: 0.13, vaggaGlad: 0.09,
  fyrfatKol: 3, fyrfatTim: 8, fyrfatVarme: 0.5, fyrfatRadie: 2.5, // fyrfatet (steg 12.4.11): rymmer så många kol, ett kol räcker så många timmar, värmen och hur långt (gnistorna som härden, HARD_GNISTOR i stationseld.ts)
  sjukLak: 1.2, sjukVinst: 3, sjukSmitta: 6, // sjukVinst: så många timmars läkning ska sjukbädden spara för att man lämnar sin egen bädd; sjukSmitta: vad det är värt (i timmar) att den sjuke ligger för sig (steg 12.1.235)
  // sjukbädden (steg 12.4.10): man läker så här mycket fortare i den, och den står helst inte där andra sover (så här många poäng sämre)
 // vaggan (steg 12.4.5): spädbarnet som sover i den vilar så här mycket per timme och får tanken Sov gott i vaggan
 // ett par vars sängar står intill varandra får tanken Sov bredvid sin käresta så här mycket och så här många timmar
});

// namn och ikon (ikoner.ts; kartans bild uppifrån heter ikon_karta), w och h = rutorna den tar (bredd och djup), tek = teknikerna, och den som kan någon av dem bygger den, av = materialet, min = minuters arbete,
// gor = handlingarna som görs vid den, bara = de av dem som inte görs alls utan stationen, vid = redskapen som hör till den
// (slag och antal), kraver = handlingar som bara görs när ett av stationens redskap ligger där, bygger = texten för den som bygger,
// forsta = loggen när byn fått sin första, inne = står inne i ett hus, mobel = en möbel, sover = en sovplats
// (halmbädden), sitt = en sittplats framför den (bara utseende, steg 2.2.5), platser = ett bord med stubbar att sitta på runt
// det (steg 2.2.15), verktyg = redskapet man bygger den med (benspaden till latrinen, steg 2.7.2), utkant = står i byns utkant, högst till och helst avst rutor från byn,
// och med vatten långt från vattnet när byn lärt sig det (latrinen och slaktbänken, sokUtkant nedan), eld = står över elden, med elden i mitten, och används bara när den brinner (grillen, steg 2.8.1), forvar = förvaring som står i en lagerplats (steg 2.3.6): rymmer så många högar av ett slag (gånger en
// rutas stack) eller, för redskap, så många redskap; tak = det som ligger där slits som under tak,
// stangd = det som ligger där syns inte på kartan, bara när man trycker på möbeln (kistan, Björn efter v92), privat = bara för
// privata saker (kistan, steg 2.10.18): byggs inte i byns lager utan av var och en i rummet där hen sover (kistorna nedan)
// pynt = bara till för att pynta (steg 4.3.4, pynt.ts): var och en bygger ett åt sig själv i rummet där hen sover, som kistan
// brasa = ringen till en lägereld till medan den läggs (steg 2.9.1, 4.5.6.8, brasor.ts): står nära sovplatserna den är till för (siteBrasa), och alla vuxna kan bygga den (tek är tom: den som är gammal nog att ta ansvar, ALDER.ansvar). När den är klar blir den en lägereld (nyEld) och ingen station
interface Utkant { drag?: true; till: number; avst: number; vatten?: true; falt?: true; tradFri?: true; faltNara?: true } // faltNara: så nära ett fält som möjligt (komposten, steg 10.2.93) // tradFri: söker en plats utan träd (bara latrinen, steg 8.1.14)
interface Forvar { rymmer: number; redskap?: true; bara?: readonly string[]; tak?: true; stangd?: true; privat?: true }
// vad en station räknas som i rummet (steg 15.5.1): räknaren i RumInfo (rum.ts) som den lägger till, eller ingen
export type RumRakning = 'arbete' | 'scen' | 'tork' | 'slakt' | 'smedja' | 'ovning' | 'vapen' | 'skap'; // skap: ett skåp för salvan och förbanden i sjukstugan (steg 16.3.130)
interface StationDel { namn: string; ikon?: string; w: number; h: number; arbete?: true; av?: Record<string, number>; min?: number; eld?: true } // en del i en station med delar (steg 9.4.1); av och min = delens eget bygge, eld = stationens eld hör till delen (steg 12.1.17)
// byggNamn = uppgiftens namn när meningen bygger inte kan kortas till det (kortBygg)
// ersatter = möbeln byts mot en av den sorten genom Hemmen blir finare (sängen mot halmbädden, steg 12.4.3, mobler.ts), vila = vilan per timme och tanken för den som sover i den, i stället för halmbäddens
// vagga = spädbarnet sover i den i stället för hos föräldern (steg 12.4.5, mobler.ts); den är ingen sovplats för någon annan
// vaxerIgen = en grop som ingen använt på SMUTS.latrinGlomDygn växer igen och försvinner (den grävda latrinen, steg 12.1.244)
// dass = en latrin med väggar och tak (utedasset, steg 12.4.9): den töms och står kvar, smutsar så här stor del av vattnet runt om och
// håller den som är där torr; finare = byggs i stället för stationen av den sorten när byn har något över (Hemmen blir finare, mobler.ts)
// sjuk = en bädd för den som är sjuk eller skadad (sjukbädden, steg 12.4.10, mobler.ts): ingen sovplats för någon annan
// varmer = står inne och värmer rummet med en stationseld (fyrfatet, steg 12.4.11, mobler.ts): byn ställer det i ett rum med sovplatser långt från en eld
// ljus = ett talgljus kan stå på möbeln (ljusPlatser i ljus.ts)
export interface StationDef { husRunt?: number; /* ute: golvrutorna runt stationen i huset som byggs runt den (omkring i byggnader.ts), 0 = väggen står intill */ nara?: LagerSort[]; naraEld?: true; /* ute: lagren som arbetet hämtar ur och lämnar i, och om det hör ihop med lägerelden; stationen ställs nära det (sokUte, steg 16.3.636) */ vidEld?: true; /* står ute i ringen runt lägerelden där folk brukar stå utan sittplats (kubben, steg 16.1.139, kubbStalle i ljus.ts) */ hird?: true; /* står i hirdhuset (vapenstället och rustningsstället, steg 15.5.3) */ trana?: Skill; /* tränar färdigheten (träningsdockan och bågmålet, steg 15.5.1, trana.ts) */ kravTek?: string[]; /* tekniker som också krävs, utöver en av tek (bågmålet kräver Pilbåge) */ rum?: RumRakning[]; /* vad stationen räknas som i rummet (rumInfo i rum.ts); saknas = en arbetsbänk när något görs vid den */ foretag?: true; /* står bara i ett företags rum: utanför står den i vägen (iVagen, steg 15.1.16) */ vara?: true; disk?: true; vaxerIgen?: true; ljus?: true; varmer?: true; dass?: { smuts: number }; finare?: string; vagga?: true; ersatter?: string; vila?: { tim: number; tanke: 'sovSang' | 'sovVagga'; glad: number }; byggNamn?: string; kv?: number; delar?: StationDel[]; hard?: true; namn: string; ett?: true; ikon: string; w: number; h: number; tek: string[]; av: Record<string, number>; min: number; gor: Act[]; bara?: Act[]; vid?: Record<string, number>; verktyg?: string; utkant?: Utkant; eld?: true; kraver?: Partial<Record<Act, string>>; smutsar?: Partial<Record<Act, string>>; bygger: string; forsta: string; inne?: true; mobel?: true; fart?: Partial<Record<Act, number>>; brasa?: true; sover?: true; sitt?: true; platser?: true; forvar?: Forvar; pynt?: true; samtidigt?: number; langhus?: true; sittplats?: true; agd?: true; enda?: true; fahus?: true; kok?: true; tro?: true; golv?: true; hage?: true; rund?: true; pyntQ?: number; smak?: string; vrak?: true; vikt?: number; /* kilo: en möbel väger sitt material, en station minst STATION.tung (steg 16.1.158 och 16.3.522); på raden bara när den inte byggs av något material (vagnen) */ barbar?: true; /* en station som är lös och lätt som en möbel: den väger sitt material (skrivpulpeten) */ brist?: Brist /* byns brist på stationen i förrådsmålen (nyBrist i forradsmal.ts), satt från filen som äger mätningen; saknas: en station byn saknar (steg 16.1.157, 16.3.157) */; saknas?: Brist /* vad stationen är värd när byn inte har någon, när det inte är arbetet som väntar vid den (steg 16.1.157): kolmilan är värd kolet som saknas. Har byn en räknas kön (steg 16.3.159) */; olycka?: OlyckaDef /* risken i arbetet vid stationen för en handling utan egen rad i OLYCKOR, satt från halsa.ts (steg 16.3.164) */; plats?: PlatsRegel /* var stationen ställs (stationSite), satt från filen som äger regeln, med den allmänna platsen som argument; saknas: den allmänna platsen (steg 16.3.158) */ } // vrak = byggs aldrig, står där grundarna kom (vagnen, steg 11.6.13); hage = står i en hage (vattenhon, steg 10.10.30); golv = ligger på golvet som en matta: man går över den och annat står på den (steg 10.7.6); pyntQ = så många kvalitetssteg finare som pynt; smak = sorten i smaken (PYNT_SMAK) när den inte är stationens id // kok = en av kökets stationer: står inne och ger rummet taggen Kök (steg 10.2.91–10.2.92) // fahus = står i fähuset (krubban, steg 10.2.88); enda = byn har bara en (högsätet); allt annat kan byn ha flera av, så många som bristen säger (steg 16.3.159); langhus = står i långhuset (steg 10.2.68); sittplats = rutorna är sittplatser (bänken)
// det som hör hemma på vapenstället och rustningsstället (steg 15.5.3): människornas vapen och sköldarna, och rustningarna och hjälmarna
const REDSKAP_SOM_VAPEN = ['hand', 'sten', 'kniv', 'jarnkniv', 'yxa', 'benspade', 'fiskespjut']; // redskap som också kan slå: de hör hemma bland redskapen
let vapenBara: string[] | undefined; // räknas första gången det frågas, när registren är lästa
const vapenstallBara = () => vapenBara ??= [...(MANNISKOVAPEN as readonly string[]).filter(v => !REDSKAP_SOM_VAPEN.includes(v)), ...Object.keys(SAKER).filter(k => k === 'skold' || (SAKER as Record<string, { grupp?: string }>)[k].grupp === 'skold')];
// rustningsstället (steg 16.3.64): skydden på kroppen och huvudet, samma urval som rustningslagret (LAGERSKYDD i lagervapen.ts),
// räknat första gången det frågas. Plaggens ting heter plagget och materialet (rustning_lader, ringbrynja_jarn)
export const rustningsKrok = { skydd: (): readonly (readonly string[])[] => [] }; // satt i lagervapen.ts: LAGERSKYDD
const rustningar = () => rustningsKrok.skydd()[0] ?? [];
let rustBara: string[] | undefined;
const rustningsstallBara = () => rustBara ??= [...rustningar(), ...rustningsKrok.skydd()[1] ?? []];
// hirdhusets rum (steg 15.5.3): rummet i ett hus där en träningsdocka står
export function hirdRum(s: State): Rum | undefined {
  for (const t of stationerOf(s)) if (t.k === 'docka' && isKlar(t)) { const r = roomAt(s, t.x + 0.5, t.y + 0.5); if (r?.hus !== undefined) return r; }
  return undefined;
}
// byn vill ha vapenställ i hirdhuset efter vapnen som ligger utan ett och hotet mot byn (steg 15.5.2), och ett rustningsställ för
// varje rustning den äger (steg 15.5.3)
export const hirdHot = { f: (_s: State) => 1 }; // hotet mot byn, 0 till 1 (satt i trana.ts: hotNu i forradsmal.ts)
export function hirdBrist(s: State, k: string) {
  const r = hirdRum(s);
  if (!r) return 0;
  const har = stationerOf(s).filter(t => t.k === k && roomAt(s, t.x + 0.5, t.y + 0.5)?.id === r.id).length;
  if (k === 'rustningsstall') return Math.max(0, tingOf(s).filter(o => o.agare === BYN && rustningar().includes(o.k)).length - har); // ett ställ för varje rustning byn äger (skydden på kroppen)
  // vapnen som ligger utan ett vapenställ, gånger hotet mot byn, som förrådsmålen räknas (steg 15.5.2)
  const utan = tingOf(s).filter(o => o.agare === BYN && vapenstallBara().includes(o.k) && !(o.x !== undefined && stationDef(stationAt(s, o.x, o.y!)?.k ?? '')?.hird)).length;
  return clamp(utan / STATION.vapenRymmer - har, 0, 1) * (har ? hirdHot.f(s) : 1);
}
// de enkla redskapen: görs vid slöjdbänken om byn har en, lite fortare där (fart), annars vid elden som förut (Björn, efter v90)
const ENKLA: Act[] = ['yxa', 'kniv', 'bensyl', 'balte', 'boll', 'benflojt', 'fackla', 'talgljus', 'naverask', 'ogonlapp', 'nal'];
// träsakerna vid snickarbänken (steg 9.4.5): receptets kolumn bank säger var det görs fortare och bättre, bara att det bara görs
// där och kniv att det täljs med kniven på bänken. Handlingen som gör varje recept
const TRA_ACT: Partial<Record<keyof typeof RECEPT, Act>> = { leksak: 'gor_leksak', fiskespjut: 'spjut', flintspjut: 'spjut', metspo: 'metspo', slagtra: 'slagtra', mal: 'mal', trumma: 'trumma', slanda: 'slanda', pilar: 'gor_pilar', skold: 'skold', bage: 'bage', lyra: 'lyra', bok: 'bok', krycka: 'krycka', traben: 'traben', krok: 'krok', bagborr: 'bagborr', kalke: 'kalke', slade: 'slade', vagn: 'vagn', plog: 'plog', pall: 'sate', stol: 'sate', tunna: 'tunna', dorrposter: 'dorrpost', gavelhuvud: 'gavel' };
const traVid = (b: string, f: (r: ReceptRad) => boolean = () => true) => [...new Set((Object.keys(TRA_ACT) as (keyof typeof RECEPT)[]).filter(k => { const r: ReceptRad = RECEPT[k]; return r.bank === b && f(r); }).map(k => TRA_ACT[k]!))];
const SNICKAR = traVid('snickarbank');
// det som formas av lera på drejskivan (steg 12.4.1): lerkrukorna (handlingen lerkruka, kruka.ts) och oljelampan (steg 12.4.2)
const DREJ: Act[] = ['lerkruka', 'oljelampa'];
// plaggen som görs vid stationen st (PlaggDef.station i klader.ts: hjälmen och brynjan i smedjan, steg 12.2.9)
// det som går att göra för hand men fortare och bättre vid slöjdbänken (steg 13.1.1, Regeln för stationerna)
const FORT_VID_SLOJD: Act[] = ['slunga', 'horn', 'dryckeshorn', 'tecken', 'mask', 'rock', 'barnklader', 'skor', 'byxor', 'mossa', 'snoskor']; // skinnkläderna sys för hand var som helst (steg B.72)
const plaggVid = (st: string) => (Object.keys(PLAGG) as Act[]).filter(k => (PLAGG as Record<string, { station?: string }>)[k].station === st);
// ---------- den vävda mattan (steg 10.7.6, Pynt och smycken: Den vävda mattan) ----------
// Mattan är ett pynt som ligger på golvet i rummet där ägaren sover, av lintyg eller ylle. Storlekarna är rader i MATTOR; varje
// storlek finns i båda tygen som en station (matta_<storlek>_<tyg>), och smaken (PYNT_SMAK) är en för alla mattor
interface MattaDef { namn: string; w: number; h: number; tyg: number; min: number; pyntQ?: number; rund?: true }
export const MATTOR = {
  liten: { namn: 'Liten matta', w: 1, h: 1, tyg: 2, min: 10 },
  lang: { namn: 'Lång matta', w: 2, h: 1, tyg: 3, min: 13 },
  stor: { namn: 'Stor matta', w: 2, h: 2, tyg: 5, min: 18, pyntQ: 1 },
  rund: { namn: 'Rund matta', w: 2, h: 2, tyg: 4, min: 16, pyntQ: 1, rund: true }, // ritad rund, så att golvet syns i hörnen
} satisfies Record<string, MattaDef>;
type MattaStorlek = keyof typeof MATTOR;
const MATTA_LIST = Object.keys(MATTOR) as MattaStorlek[];
const MATTA_TYG = { lintyg: 'lin', ylle: 'ylle' } as const;
type MattaTyg = keyof typeof MATTA_TYG;
const MATTA_TYG_LIST = Object.keys(MATTA_TYG) as MattaTyg[];
type MattaSlag = `matta_${MattaStorlek}_${typeof MATTA_TYG[MattaTyg]}`;
const mattaId = (k: MattaStorlek, tyg: MattaTyg) => `matta_${k}_${MATTA_TYG[tyg]}` as MattaSlag;
const MATTA_ST = Object.fromEntries(MATTA_LIST.flatMap(k => MATTA_TYG_LIST.map(tyg => { const m: MattaDef = MATTOR[k]; return [mattaId(k, tyg), {
  namn: m.namn, ikon: mattaId(k, tyg), w: m.w, h: m.h, tek: ['matta'], av: { [tyg]: m.tyg }, min: m.min, gor: [], inne: true, mobel: true, pynt: true, golv: true, smak: 'matta', brist: pyntBrist, plats: (s, k, p) => p && siteKista(s, k, p), // där ägaren sover (siteKista)
  ...(m.pyntQ ? { pyntQ: m.pyntQ } : {}), ...(m.rund ? { rund: true } : {}),
  bygger: `Väver en ${m.namn.toLowerCase()} av ${SAKER[tyg]!.namn.toLowerCase()} och lägger den på golvet.`, // texten tar tygets namn (steg 16.3.154)
  forsta: `{namn} vävde byns första matta, av ${SAKER[tyg]!.namn.toLowerCase()}, och lade den på golvet där {han} sover. Den är bara till för att vara vacker.`,
} satisfies StationDef]; }))) as unknown as Record<MattaSlag, StationDef>;
export const STATIONER = {
  slaktbank: {
    namn: 'Slaktbänk', rum: ['slakt', 'arbete'], ikon: 'slaktbank', w: 3, h: 1, tek: ['slaktbank'], av: RECEPT.slaktbank.av, min: RECEPT.slaktbank.min, gor: ['slakta', 'rensa'], bara: ['slakta', 'rensa'], vid: { kniv: STATION.knivplatser }, smutsar: { slakta: 'blod' }, utkant: { till: STATION.slaktTill, avst: STATION.slaktAvst }, // står en bit från byn (steg 2.10.16) // blir blodig när det slaktas (blod.ts)
    bygger: 'Bygger en slaktbänk av virke.',
    forsta: '{namn} byggde byns första slaktbänk av virke. Där slaktas viltet och rensas fisken, och en kniv ligger kvar vid bänken.',
  },
  flatarbank: { // slöjdbänken: id:t är kvar från när den hette flätarbänken, så att sparade byar fungerar
    kv: STATION.kvLite, namn: 'Slöjdbänk', ikon: 'flatarbank', w: 2, h: 1, tek: ['flatarbank'], av: RECEPT.flatarbank.av, min: RECEPT.flatarbank.min, gor: ['tvinna', 'korg', 'rock', 'barnklader', 'skor', 'byxor', 'mossa', 'snoskor', 'rustning', 'hjalm', 'slunga', 'horn', 'dryckeshorn', 'prastdrakt', 'tecken', 'mask', 'mantel', 'halsband', 'tunika', 'skjorta', 'hatt', 'kappa', 'sjal', 'axelrem', 'ryggsack', 'barsele', 'benspade', 'vattensack', 'nat', 'sy_talt', 'sy_packsadel', 'sy_ridsadel', ...ENKLA], fart: { tvinna: STATION.repFart, ...Object.fromEntries([...ENKLA, ...FORT_VID_SLOJD].map(a => [a, STATION.redskapFart])) }, bara: ['korg', 'rustning', 'hjalm', 'prastdrakt', 'mantel', 'halsband', 'tunika', 'skjorta', 'hatt', 'kappa', 'sjal', 'axelrem', 'ryggsack', 'barsele', 'benspade', 'vattensack', 'nat', 'sy_talt', 'sy_packsadel', 'sy_ridsadel'], vid: { bensyl: 1, nal: 1 }, kraver: { ryggsack: 'bensyl', vattensack: 'bensyl' }, inne: true, sitt: true,
    bygger: 'Bygger en slöjdbänk av virke och grenar.',
    forsta: '{namn} byggde byns första slöjdbänk. Där tvinnas rep fortare än för hand och flätas korgar.', // och sys kläder med bensylen (steg 2.3.2)
  },
  // fångstbänken (steg 7.4.1): 3×2 rutor. Mjärdar och snaror görs bara här; fångstgropen grävs på plats i skogen (steg 10.2.84)
  // fångstbänken står inne i tre delar (steg 16.1.162, förebilden är f7_fangstbank version 1): bänken med kniven och senan, där
  // man arbetar, stubben och korgen med vidjorna. Samma material och tid som receptet, delat på delarna
  fangstbank: {
    delar: [{ namn: 'Bänken', ikon: 'fangstbank_bank', w: 1, h: 2, arbete: true, av: { virke: 1 } as Record<string, number>, min: 10 }, { namn: 'Stubben', ikon: 'fangstbank_stubbe', w: 1, h: 1, av: { virke: 1 } as Record<string, number>, min: 5 }, { namn: 'Korgen', ikon: 'fangstbank_korg', w: 1, h: 1, av: { grenar: 2 } as Record<string, number>, min: 5 }],
    kv: STATION.kvLite, namn: 'Fångstbänk', ikon: 'fangstbank', w: 3, h: 2, tek: ['fangstbank'], av: RECEPT.fangstbank.av, min: RECEPT.fangstbank.min, inne: true, gor: ['mjarde', 'snara', 'bur'], bara: ['mjarde', 'bur'], fart: { snara: STATION.redskapFart }, // snaran görs för hand var som helst, och fortare och bättre här (steg 16.2.3)
    bygger: 'Bygger en fångstbänk av virke och grenar.',
    forsta: '{namn} byggde byns första fångstbänk. Där görs mjärdar och andra fällor.',
  },
  // stationerna i nivå 2 (steg 7.5.1)
  stenhuggarplats: {
    namn: 'Stenhuggarplats', nara: ['material'], ikon: 'stenhuggarplats', w: 4, h: 3, tek: ['stenhuggarplats'], av: RECEPT.stenhuggarplats.av, min: RECEPT.stenhuggarplats.min, gor: ['hugga_sten'], bara: ['hugga_sten'],
    bygger: 'Bygger en stenhuggarplats.', forsta: '{namn} byggde byns första stenhuggarplats.',
  },
  klyvplats: {
    namn: 'Klyvplats', nara: ['material'], ikon: 'klyvplats', w: 3, h: 1, tek: ['klyvplats'], av: RECEPT.klyvplats.av, min: RECEPT.klyvplats.min, gor: ['klyva_plank'], bara: ['klyva_plank'], vid: { sag: 1 }, // sågen ligger här (steg 12.5.1)
    bygger: 'Bygger en klyvplats.', forsta: '{namn} byggde byns första klyvplats. Där klyvs virket till plankor.',
  },
  // örtköket (steg 7.6.1): en egen liten eld, och varje recept tar 1 ved som bränsle (i receptet)
  // örtköket i tre delar (steg 9.4.3, förebilden är örtkökets version 2 i bildstilen): härden med krukan över elden, torkstället
  // med örterna och bänken med morteln, där man arbetar. Det går att arbeta vid först när alla delar står i samma rum
  ortkok: {
    delar: [{ namn: 'Härden', ikon: 'ortkok_hard', w: 1, h: 2, av: { sten: 4 } as Record<string, number>, min: 8, eld: true as const }, { namn: 'Torkstället', ikon: 'ortkok_tork', w: 1, h: 2, av: { virke: 1 } as Record<string, number>, min: 6 }, { namn: 'Bänken', ikon: 'ortkok_bank', w: 1, h: 2, arbete: true, av: { virke: 1 } as Record<string, number>, min: 6 }], // varje del är ett eget bygge (steg 12.1.17)
    kv: STATION.kvLite, namn: 'Örtkök', ikon: 'ortkok', w: 3, h: 2, tek: ['ortkok'], av: RECEPT.ortkok.av, min: RECEPT.ortkok.min, inne: true, kok: true, gor: ['farga', 'blanda_farg', 'koka_vatten', 'koka_te', 'koka_salva', 'koka_tjara', 'koka_lim', 'koka_tval', 'koka_rokelse', 'koka_olja', 'koka_bolmort'], fart: { koka_te: STATION.redskapFart, koka_vatten: STATION.redskapFart }, bara: ['farga', 'blanda_farg', 'koka_salva', 'koka_tjara', 'koka_lim', 'koka_tval', 'koka_rokelse', 'koka_olja', 'koka_bolmort'],
    bygger: 'Bygger ett örtkök.', forsta: '{namn} byggde byns första örtkök. Där kokas och blandas örter, talg och annat.',
  },
  // snickarbänken (steg 9.4.4): står inne som slöjdbänken och har en sittplats. Snickaren arbetar där (seder.ts)
  snickarbank: {
    kv: STATION.kvMer, namn: 'Snickarbänk', ikon: 'snickarbank', w: 2, h: 1, tek: ['snickarbank'], av: RECEPT.snickarbank.av, min: RECEPT.snickarbank.min, gor: SNICKAR, fart: Object.fromEntries(SNICKAR.map(a => [a, STATION.redskapFart])), bara: traVid('snickarbank', r => !!r.bara), vid: { kniv: 1 }, kraver: Object.fromEntries(traVid('snickarbank', r => !!r.kniv).map(a => [a, 'kniv'])), inne: true, sitt: true, // bilden ur bildstilen (steg 11.14.1); stående är den slöjdbänkens
    bygger: 'Bygger en snickarbänk av virke och plankor.', forsta: '{namn} byggde byns första snickarbänk. Där görs träsakerna fortare och bättre.',
  },
  // disken (steg 14.1.6, kassa.ts): i ett företags rum, där den som betjänar tar emot kunderna
  disk: {
    namn: 'Disk', ikon: 'disk', w: 2, h: 1, tek: [], av: RECEPT.disk.av, min: RECEPT.disk.min, gor: ['betjana'], inne: true, disk: true, foretag: true,
    bygger: 'Bygger en disk av virke.', forsta: '{namn} byggde byns första disk. Där tar företaget emot sina kunder.',
  },
  // varubordet (steg 14.1.8, affar.ts): i en affärs rum, där ägaren ställer det som är till salu
  varubord: {
    namn: 'Varubord', ett: true, ikon: 'varubord', w: 2, h: 1, tek: [], av: RECEPT.varubord.av, min: RECEPT.varubord.min, gor: [], inne: true, vara: true, foretag: true, mobel: true,
    bygger: 'Bygger ett varubord av virke.', forsta: '{namn} byggde byns första varubord. Där ligger det som affären säljer.',
  },
  // skrivpulpeten (steg 10.6.11): står inne med en sittplats. Där skrivs bladen fortare och bättre; utan den skrivs de för hand vid elden
  skrivpulpet: {
    kv: STATION.kvMer, namn: 'Skrivpulpet', ikon: 'skrivpulpet', w: 1, h: 1, tek: ['skrivpulpet'], av: RECEPT.skrivpulpet.av, min: RECEPT.skrivpulpet.min, gor: ['skriva'], fart: { skriva: STATION.skrivFart }, vid: { penna: 1 }, inne: true, sitt: true, barbar: true, // pennan ligger vid pulpeten (steg 12.4.14)
    bygger: 'Bygger en skrivpulpet av plankor.', forsta: '{namn} byggde byns första skrivpulpet. Där skrivs bladen fortare och bättre.',
  },
  garvning: {
    namn: 'Garvningsställning', nara: ['material'], ikon: 'garvning', w: 2, h: 2, tek: ['garvning'], av: RECEPT.garvning.av, min: RECEPT.garvning.min, gor: [...GARVA_ACTS, 'gora_pergament'], bara: [...GARVA_ACTS, 'gora_pergament'],
    bygger: 'Sätter upp en garvningsställning.', forsta: '{namn} satte upp byns första garvningsställning. Där blir skinn till läder.',
  },
  vavstol: {
    namn: 'Vävstol', nara: ['material'], ikon: 'vavstol', w: 2, h: 1, tek: ['vavstol'], av: RECEPT.vavstol.av, min: RECEPT.vavstol.min, gor: ['vava', 'spinna', 'vava_ull', 'spinna_ull', 'baner'], bara: ['vava', 'vava_ull', 'baner'], vid: { slanda: 1 }, fart: { spinna: 2, spinna_ull: 2 }, // sländan läggs i vävstolen, och där spinns tråden fortare (steg 7.7.9)
    bygger: 'Bygger en vävstol.', forsta: '{namn} byggde byns första vävstol.',
  },
  // härden (steg 7.5.3): en eldstad inne i ett hus; när den är byggd blir den en eld som värmer huset (nyHard i brasor.ts)
  harden: {
    namn: 'Härd', ikon: 'harden', w: 2, h: 2, tek: ['harden'], av: RECEPT.harden.av, min: RECEPT.harden.min, gor: [], inne: true, hard: true, kok: true,
    bygger: 'Lägger en härd av huggna stenar på golvet.', forsta: '{namn} lade byns första härd. Den värmer hela huset.',
  },
  halmbadd: {
    namn: 'Halmbädd', ikon: 'halmbadd', w: 2, h: 1, tek: ['halmbadd'], av: RECEPT.halmbadd.av, min: RECEPT.halmbadd.min, gor: [], inne: true, mobel: true, sover: true,
    bygger: 'Bäddar en halmbädd av hö och grenar.',
    forsta: '{namn} gjorde byns första halmbädd. Den som sover i den vilar upp sig fortare.',
  },
  // borden (steg 2.2.15): tre storlekar av samma möbel och teknik. Byn bygger den storlek som räcker åt dem som saknar en plats
  bord: { ljus: true, // ett talgljus kan stå här (ljusPlatser i ljus.ts, steg 12.1.107)
    namn: 'Litet bord', nara: ['mat'], naraEld: true, ett: true, ikon: 'bord', w: 2, h: 1, tek: ['bord'], av: RECEPT.bord.av, min: RECEPT.bord.min, gor: [], mobel: true, platser: true, brist: bordBrist, plats: (s, k, p, allman) => iRummet(s, k, bordVal(s, k, p)?.r) || allman(), // där folk saknar en plats vid bordet (bordVal)
    byggNamn: 'Bygger ett litet bord', bygger: 'Bygger ett bord med stubbar att sitta på.',
    forsta: '{namn} byggde byns första bord, med stubbar att sitta på. Där äter man tillsammans och samtalar.',
  },
  bord2: { ljus: true, // ett talgljus kan stå här (ljusPlatser i ljus.ts, steg 12.1.107)
    namn: 'Bord', nara: ['mat'], naraEld: true, ett: true, ikon: 'bord2', w: 2, h: 2, tek: ['bord'], av: RECEPT.bord2.av, min: RECEPT.bord2.min, gor: [], mobel: true, platser: true, brist: bordBrist, plats: (s, k, p, allman) => iRummet(s, k, bordVal(s, k, p)?.r) || allman(), // där folk saknar en plats vid bordet (bordVal)
    bygger: 'Bygger ett bord med åtta stubbar runt.',
    forsta: '{namn} byggde byns första fyrkantiga bord, med plats för åtta.',
  },
  bord3: { ljus: true, // ett talgljus kan stå här (ljusPlatser i ljus.ts, steg 12.1.107)
    namn: 'Långbord', nara: ['mat'], naraEld: true, ett: true, ikon: 'bord3', w: 3, h: 2, tek: ['bord'], av: RECEPT.bord3.av, min: RECEPT.bord3.min, gor: [], mobel: true, platser: true, brist: bordBrist, plats: (s, k, p, allman) => iRummet(s, k, bordVal(s, k, p)?.r) || allman(), // där folk saknar en plats vid bordet (bordVal)
    bygger: 'Bygger ett långbord med tio stubbar runt.',
    forsta: '{namn} byggde byns första långbord, med plats för tio.',
  },
  // förvaringen (steg 2.3.6): står i en lagerplats, på en ruta där något redan ligger, och går inte att gå igenom
  hylla: { ljus: true, // ett talgljus kan stå här (ljusPlatser i ljus.ts, steg 12.1.107)
    namn: 'Hylla', ikon: 'hylla', w: 1, h: 1, tek: ['hylla'], av: RECEPT.hylla.av, min: RECEPT.hylla.min, gor: [], mobel: true, rum: ['skap'], forvar: { rymmer: STATION.hyllaRymmer }, brist: (s, k, u) => forvarBrist(s, k, u), plats: (s, k) => siteForvar(s, k), // i lagret
    bygger: 'Bygger en hylla av virke och rep i lagret.',
    forsta: '{namn} byggde byns första hylla. På den ryms flera högar på samma plats, så att lagret tar mindre plats.',
  },
  kista: {
    namn: 'Kista', ikon: 'kista', w: 1, h: 1, tek: ['hylla'], av: RECEPT.kista.av, min: RECEPT.kista.min, gor: [], mobel: true, rum: ['skap'], forvar: { rymmer: STATION.kistaRymmer, tak: true, stangd: true, privat: true }, brist: (s, k, u) => forvarBrist(s, k, u), plats: (s, k, p) => p && siteKista(s, k, p), // där ägaren sover
    bygger: 'Bygger en kista åt sig själv, i rummet där man sover.',
    forsta: '{namn} byggde byns första kista, i rummet där {han} sover. Där ligger {hans} redskap och kläder när {han} inte använder dem, och de slits som under tak.',
  },
  // grundarnas trasiga vagn (steg 11.6.13): byns grundare kom som ett resande sällskap långt bortifrån, och vagnen står på
  // startplatsen i lagret med de första sakerna i. Ingen kan bygga en (ingen teknik), och den slits som annat i lagret
  vagn: {
    namn: 'Trasig vagn', ikon: 'vagnsvrak', w: 1, h: 1, tek: [], av: {}, min: 10, gor: [], mobel: true, vrak: true, vikt: STATION.tung /* en hel vagn: byn byggde den inte av något material */, forvar: { rymmer: STATION.vagnRymmer }, brist: (s, k, u) => forvarBrist(s, k, u), plats: (s, k) => siteForvar(s, k), // i lagret
    bygger: 'Ingen bygger en trasig vagn.',
    forsta: 'Grundarnas vagn gick sönder här, och här slog de sig ner.',
  },
  stall: {
    namn: 'Redskapsställ', ett: true, ikon: 'stall', w: 1, h: 1, tek: ['hylla'], av: RECEPT.stall.av, min: RECEPT.stall.min, gor: [], mobel: true, forvar: { rymmer: STATION.stallRymmer, redskap: true }, brist: (s, k, u) => forvarBrist(s, k, u), plats: (s, k) => siteForvar(s, k), // i lagret
    byggNamn: 'Bygger ett redskapsställ', bygger: 'Bygger ett ställ för redskap och vapen i lagret.',
    forsta: '{namn} byggde byns första ställ för redskap och vapen. Där står flera redskap på samma plats.',
  },
  // bokhyllan (steg 10.6.16): ett ställ bara för blad och böcker, och dit ställs de före andra lager (zoneSpot i lager.ts)
  bokhylla: {
    namn: 'Bokhylla', ikon: 'bokhylla', w: 1, h: 1, tek: ['hylla'], av: RECEPT.bokhylla.av, min: RECEPT.bokhylla.min, gor: [], mobel: true, forvar: { rymmer: STATION.bokhyllaRymmer, redskap: true, bara: ['bok', 'blad'] }, brist: (s, k, u) => forvarBrist(s, k, u), plats: (s, k) => siteForvar(s, k), // i lagret
    bygger: 'Bygger en bokhylla av plankor i lagret.',
    forsta: '{namn} byggde byns första bokhylla. Där står böckerna och bladen.',
  },
  // latrinen (steg 2.7.2, smuts.ts): en grop som grävs med benspaden i byns utkant. Där går man på toa, och när den är full fylls den igen
  kompost: { // steg 9.7.6 (rester.ts): sophögen blir en kompost, där resterna och latrinens innehåll mognar till färdig kompost
    namn: 'Kompost', ikon: 'kompost', w: 1, h: 1, tek: ['kompost'], av: RECEPT.kompost.av, min: RECEPT.kompost.min, gor: [], utkant: { till: STATION.latrinTill, avst: STATION.latrinAvst, vatten: true, falt: true, faltNara: true },
    bygger: 'Slår upp en kompost av lite trä vid sophögen.',
    forsta: '{namn} gjorde byns första kompost. Där blir resterna jord som gör fälten bördigare.',
  },
  // vattenhon (steg 10.10.30, vattenho.ts): en ho som huggs ur en stock och ställs i en hage som inte når vattnet
  vattenho: {
    namn: 'Vattenho', ikon: 'vattenho', w: 1, h: 1, tek: ['staket'], av: RECEPT.vattenho.av, min: RECEPT.vattenho.min, gor: [], hage: true,
    bygger: 'Hugger ur en vattenho av en stock med yxan.',
    forsta: '{namn} högg ur byns första vattenho och ställde den i hagen. Där dricker djuren.',
  },
  // bikupan (steg 10.10.16, bin.ts): en halmkupa i utkanten där draget är störst. Den som bygger den äger den, och den ärvs
  bikupa: {
    namn: 'Bikupa', ikon: 'bikupa', w: 1, h: 1, tek: ['bikupa'], av: RECEPT.bikupa.av, min: RECEPT.bikupa.min, gor: [], agd: true, utkant: { drag: true, till: STATION.kupaTill, avst: 0 }, brist: kupBrist,
    bygger: 'Flätar en bikupa av hö på några grenar.',
    forsta: '{namn} flätade byns första bikupa och satte den där det blommar. Den står tom tills en svärm flyttar in.',
  },
  latrin: {
    namn: 'Latrin', ikon: 'latrin', w: 1, h: 1, tek: ['latrin'], av: RECEPT.latrin.av, min: RECEPT.latrin.min, gor: ['toa'], vaxerIgen: true, verktyg: 'benspade', utkant: { tradFri: true, till: STATION.latrinTill, avst: STATION.latrinAvst, vatten: true, falt: true },
    bygger: 'Gräver en latrin med benspaden.',
    forsta: '{namn} grävde byns första latrin. Där går man på toa, så att smutsen hamnar på ett ställe.',
  },
  // utedasset (steg 12.4.9, mobler.ts): en bättre latrin med väggar och tak, som töms till komposten och står kvar. Det luktar och
  // smutsar mindre, så det står närmare husen och vattnet än latrinen, och byn bygger det i stället för latrinen när den har något över
  utedass: {
    namn: 'Utedass', ikon: 'utedass', w: 1, h: 1, tek: ['utedass'], av: RECEPT.utedass.av, min: RECEPT.utedass.min, gor: ['toa'], verktyg: 'benspade', utkant: { till: STATION.dassTill, avst: STATION.dassAvst },
    dass: { smuts: STATION.dassSmuts }, finare: 'latrin',
    bygger: 'Gräver en grop och bygger ett utedass av plankor över den.',
    forsta: '{namn} byggde byns första utedass. Där sitter man i lä och för sig själv, och det töms och står kvar.',
  },
  // grillställningen (steg 2.8.1, matlagning.ts): två klykor och ett spett med vev, tre rutor bred med elden i mitten
  grill: {
    namn: 'Grillställning', ikon: 'grill', w: 3, h: 1, tek: ['grill'], av: RECEPT.grill.av, min: RECEPT.grill.min, gor: ['grilla'], bara: ['grilla'], eld: true, plats: s => siteEld(s), // över elden
    bygger: 'Sätter upp en grillställning av grenar och rep över elden.',
    forsta: '{namn} satte upp byns första grillställning över elden. Där grillas köttet och fisken, och den grillade maten håller längre.',
  },
  // torkställningen (steg 2.8.2, matlagning.ts): en fiskhäck med A-ramar, två rutor bred, som sticker upp över raden ovanför
  bakugn: { // steg 9.6.23 (matlagning.ts): degen jäser och gräddas till bröd, med en egen eld av ved
    namn: 'Bakugn', ikon: 'bakugn', w: 2, h: 2, tek: ['bakugn'], av: RECEPT.bakugn.av, min: RECEPT.bakugn.min, gor: ['baka'], bara: ['baka'], inne: true, kok: true,
    bygger: 'Bygger en bakugn av sten och lera.',
    forsta: '{namn} byggde byns första bakugn. Där blir mjölet bröd, som håller länge.',
  },
  kvarnsten: { // steg 9.6.22: kornet mals till mjöl (tillverka.ts)
    namn: 'Kvarnsten', ikon: 'kvarnsten', w: 1, h: 1, tek: ['kvarnsten'], av: RECEPT.kvarnsten.av, min: RECEPT.kvarnsten.min, gor: ['mala_korn'], bara: ['mala_korn'], inne: true, kok: true,
    byggNamn: 'Lägger en kvarnsten', bygger: 'Lägger två huggna stenar till en kvarnsten.',
    forsta: '{namn} lade byns första kvarnsten. Där mals kornet till mjöl som går att spara.',
  },
  bryggkar: { // steg 9.6.12 (brygg.ts): ett urholkat stockkar med lock, där vinet och ölet jäser
    namn: 'Bryggkar', ett: true, ikon: 'bryggkar', w: 3, h: 1, inne: true, tek: ['bryggkar'], av: RECEPT.bryggkar.av, min: RECEPT.bryggkar.min, gor: ['brygga', 'tappa', 'branna'], bara: ['brygga', 'tappa', 'branna'], // inne: alltid inne, så att satsen jäser också i kylan (steg 16.1.161)
    bygger: 'Hugger ur ett bryggkar av virke med yxan.',
    forsta: '{namn} högg ur byns första bryggkar. Där jäser bären till vin.',
  },
  kokgrop: { // steg 10.7.28 (matlagning.ts): en grop med heta stenar ute, där festmåltiden bakas inför en högtid eller ett bröllop
    namn: 'Kokgrop', nara: ['mat'], naraEld: true, ikon: 'kokgrop', w: 1, h: 1, tek: ['kokgrop'], av: RECEPT.kokgrop.av, min: RECEPT.kokgrop.min, gor: ['gropa'], bara: ['gropa'],
    bygger: 'Gräver en kokgrop och lägger den full med sten.',
    forsta: '{namn} grävde byns första kokgrop. Där bakas festmåltiden bland heta stenar.',
  },
  rokeri: { // steg 9.6.8 (matlagning.ts): som torkställningen, men på ett dygn och i alla väder
    namn: 'Rökeri', nara: ['mat', 'bransle'], ikon: 'rokeri', w: 2, h: 2, tek: ['rokeri'], av: RECEPT.rokeri.av, min: RECEPT.rokeri.min, gor: ['roka'], bara: ['roka'],
    bygger: 'Bygger ett rökeri av sten, grenar och lera.',
    forsta: '{namn} byggde byns första rökeri. Där röks köttet och fisken fortare än på torkställningen, också när det regnar.',
  },
  tork: {
    namn: 'Torkställning', nara: ['mat'], naraEld: true, rum: ['tork'], ikon: 'tork', w: 2, h: 1, tek: ['tork'], av: RECEPT.tork.av, min: RECEPT.tork.min, gor: ['torka', 'malta'], bara: ['torka', 'malta'],
    bygger: 'Sätter upp en torkställning av grenar och rep.',
    forsta: '{namn} satte upp byns första torkställning. Där torkar köttet och fisken som byn inte hinner äta, och det torkade håller länge.',
  },
  // en lägereld till (steg 2.9.1, 4.5.6.8, brasor.ts): ringen av stenar medan den läggs, nära hyddorna som ligger långt från
  // lägerelden. Klar är den en lägereld som den första (eld.ts) och ingen station
  brasa: {
    namn: 'Lägereld', ikon: 'lagereld', w: 1, h: 1, tek: [], av: RECEPT.brasa.av, min: RECEPT.brasa.min, gor: [], brasa: true, plats: s => siteBrasa(s), // nära sovplatserna
    byggNamn: 'Lägger en ring till en lägereld', bygger: 'Lägger en ring av stenar till en lägereld nära sovplatserna.',
    forsta: '{namn} lade en ring av stenar till ännu en lägereld, långt från den första och nära sovplatserna.',
  },
  // scenen (steg 4.3.2.2, framtradande.ts): ett golv av kluvna stockar ute i byn. Där uppträder man på kvällen när det
  // inte är kallt eller regnar, och där ligger byns instrument (vid), en plats för varje sort
  // träningen (steg 15.5.1, trana.ts): inga saker görs vid dem, så inga recept ändras. Dockan räknas som en övningsplats i rummet
  docka: {
    namn: 'Träningsdocka', husRunt: 1, nara: ['redskap'], ikon: 'docka', w: 1, h: 1, tek: ['docka'], av: RECEPT.docka.av, min: RECEPT.docka.min, gor: ['trana'], trana: 'narstrid', rum: ['ovning'],
    byggNamn: 'Bygger en träningsdocka', bygger: 'Klär en stolpe med en tvärslå i hö och skinn.',
    forsta: '{namn} byggde byns första träningsdocka. Där slår man med sitt vapen tills slagen sitter, och dockan slår inte tillbaka.',
  },
  bagmal: {
    namn: 'Bågmål', ett: true, ikon: 'bagmal', w: 1, h: 1, tek: ['docka'], kravTek: ['bage'], av: RECEPT.bagmal.av, min: RECEPT.bagmal.min, gor: ['trana'], trana: 'traff', rum: ['ovning'],
    utkant: { till: STATION.slaktTill, avst: STATION.slaktAvst }, // i byns utkant, som slaktbänken, så att pilar som missar inte flyger in bland husen
    byggNamn: 'Sätter upp ett bågmål', bygger: 'Binder en kärve hö på en ställning av grenar.',
    forsta: '{namn} satte upp byns första bågmål i utkanten av byn. Där skjuter den som har en båge, och pilarna som missar går förlorade.',
  },
  // hirdhusets förvaring (steg 15.5.3, Striden i detalj: Hären): vapenstället för byns vapen och sköldar och rustningsstället för en
  // rustning med hjälm. De står i hirdhuset (hird), och vad som läggs där och när byn vill ha fler står i steg 15.5.2
  vapenstall: {
    namn: 'Vapenställ', ikon: 'vapenstall', w: 1, h: 1, tek: ['docka'], av: RECEPT.vapenstall.av, min: RECEPT.vapenstall.min, gor: [], inne: true, mobel: true, hird: true, rum: ['vapen'], vid: { baner: 2 }, // byns baner hänger i hirdhuset vid vapenstället (steg 15.5.12)
    forvar: { rymmer: STATION.vapenRymmer, redskap: true, get bara() { return vapenstallBara(); }, tak: true }, brist: hirdBrist, plats: (s, k) => iRummet(s, k, hirdRum(s)) || siteForvar(s, k), // i hirdhuset, annars i lagret
    byggNamn: 'Bygger ett vapenställ', bygger: 'Bygger ett ställ för vapen och sköldar i hirdhuset.',
    forsta: '{namn} byggde byns första vapenställ. Där står byns vapen och sköldar, redo när larmet går.',
  },
  rustningsstall: {
    namn: 'Rustningsställ', ikon: 'rustningsstall', w: 1, h: 1, tek: ['docka'], av: RECEPT.rustningsstall.av, min: RECEPT.rustningsstall.min, gor: [], inne: true, mobel: true, hird: true, rum: ['vapen'],
    forvar: { rymmer: STATION.rustningRymmer, redskap: true, get bara() { return rustningsstallBara(); }, tak: true }, brist: hirdBrist, plats: (s, k) => iRummet(s, k, hirdRum(s)) || siteForvar(s, k), // i hirdhuset, annars i lagret
    byggNamn: 'Bygger ett rustningsställ', bygger: 'Bygger ett ställ att hänga en rustning och en hjälm på i hirdhuset.',
    forsta: '{namn} byggde byns första rustningsställ. Där hänger en rustning med sin hjälm.',
  },
  scen: {
    namn: 'Scen', naraEld: true, rum: ['scen'], ikon: 'scen', w: 3, h: 2, tek: ['scen'], av: RECEPT.scen.av, min: RECEPT.scen.min, gor: [], vid: { trumma: 1, benflojt: 1, lyra: 1 }, plats: (s, k, _p, allman) => iRummet(s, k, samlingRum(s)) || allman(), // hellre i samlingssalen (steg 7.2.8)
    byggNamn: 'Bygger en scen', bygger: 'Lägger kluvna stockar till en scen.',
    forsta: '{namn} byggde byns första scen. Där uppträder man på kvällen, och där ligger instrumenten.',
  },
  // pyntet (steg 4.3.4, pynt.ts): var och en bygger ett åt sig själv, i rummet där hen sover, och alla tycker om pynt
  // (steg 16.3.1). Ägaren trivs där, och de som ser det tycker bättre om hen, mer ju finare det är

  // långhusets möbler (steg 10.2.68): högsätet, ett i byn, och bänkarna längs väggarna, en per fyra sovplatser
  hogsate: {
    namn: 'Högsäte', ett: true, enda: true, ikon: 'hogsate', w: 1, h: 1, tek: ['bord'], av: RECEPT.hogsate.av, min: RECEPT.hogsate.min, gor: [], inne: true, mobel: true, langhus: true, sittplats: true, vid: { baner: 2 }, plats: (s, k, _p, allman) => iRummet(s, k, langhusRum(s)) || allman(), // byns baner hänger vid högsätet (steg 15.5.12), och ett baner byn tagit i strid (steg 15.5.14)
    bygger: 'Snickrar ett högsäte till långhuset.',
    forsta: '{namn} snickrade byns högsäte och ställde det i långhuset, där den som leder byn sitter vid gillena.',
  },
  bank: {
    namn: 'Bänk', ikon: 'bank', w: 2, h: 1, tek: ['bord'], av: RECEPT.bank.av, min: RECEPT.bank.min, gor: [], inne: true, mobel: true, langhus: true, sittplats: true, plats: (s, k, _p, allman) => iRummet(s, k, langhusRum(s)) || allman(), // i långhuset (steg 10.2.68)
    bygger: 'Snickrar en bänk till långhuset.',
    forsta: '{namn} snickrade byns första bänk och ställde den längs väggen i långhuset. Där sitter man på kvällarna.',
  },
  // kubben (steg 16.1.139): en kort stock att sitta på, ute i ringen runt lägerelden där folk brukar stå utan sittplats (kubbStalle
  // och staPlats i ljus.ts). Den som samtalar, berättar och lyssnar vid elden sätter sig där och vilar som på stubben vid bordet
  kubbe: {
    namn: 'Kubbe', ikon: 'kubbe', w: 1, h: 1, tek: [], av: RECEPT.kubbe.av, min: RECEPT.kubbe.min, gor: [], verktyg: 'yxa', mobel: true, sittplats: true, vidEld: true,
    bygger: 'Hugger en kubbe ur en stock att sitta på vid elden.',
    forsta: '{namn} högg byns första kubbe ur en stock och ställde den vid elden. Där sitter man när man samtalar, berättar och lyssnar.',
  },
  // trons hus möbler (steg 10.3.19, troshus.ts): de står i trons hus, byggs av de troende av det kyrkan äger, och planen säger
  // vilka och hur många (trosVill). Ingen teknik behövs: den som kan bygga trons hus kan ställa ett altare i det
  altare: {
    namn: 'Altare', ikon: 'altare', w: 2, h: 1, tek: [], av: { virke: 2, sten: 1 }, min: 15, gor: [], inne: true, mobel: true, tro: true, plats: (s, k, p) => siteTro(s, k, p), // i trons hus (siteTro)
    bygger: 'Reser ett altare i trons hus.',
    forsta: '{namn} reste byns första altare i trons hus. Där hålls högtiden och den ledda bönen.',
  },
  gudabild: {
    namn: 'Gudabild', ikon: 'gudabild', w: 1, h: 1, tek: [], av: { virke: 1 }, min: 20, gor: [], inne: true, mobel: true, tro: true, plats: (s, k, p) => siteTro(s, k, p), // i trons hus (siteTro)
    bygger: 'Täljer en gudabild till trons hus.',
    forsta: '{namn} täljde byns första gudabild och ställde den i trons hus.',
  },
  trosbank: {
    namn: 'Bänk', ikon: 'bank', w: 2, h: 1, tek: [], av: RECEPT.bank.av, min: RECEPT.bank.min, gor: [], inne: true, mobel: true, tro: true, sittplats: true, plats: (s, k, p) => siteTro(s, k, p),
    bygger: 'Snickrar en bänk till trons hus.',
    forsta: '{namn} snickrade en bänk till trons hus. Där sitter de troende när prästen talar.',
  },
  // krubban (steg 10.2.88): en foderhäck av virke där höet läggs. Den står i fähuset och ger rummet taggen Fähus, och där står
  // djuren i istiden (slatter.ts)
  krubba: {
    namn: 'Krubba', ikon: 'krubba', w: 2, h: 1, tek: ['snickarbank'], av: RECEPT.krubba.av, min: RECEPT.krubba.min, gor: [], inne: true, mobel: true, fahus: true, plats: (s, k) => siteKrubba(s, k), // i ett stall eller fähus (siteKrubba)
    bygger: 'Snickrar en krubba till fähuset.',
    forsta: '{namn} snickrade byns första krubba och ställde den i fähuset. Där läggs höet åt djuren, och där står de i istiden.',
  },
  ...MATTA_ST,
  // kolmilan (steg 12.2.1, brann.ts): en kolbotten som grävs med spaden, utan material, en bit från byn
  kolmila: {
    namn: 'Kolmila', ikon: 'kolmila', w: 2, h: 2, tek: ['kolmila'], av: RECEPT.kolmila.av, min: RECEPT.kolmila.min, gor: ['kola'], bara: ['kola'], verktyg: 'benspade', utkant: { till: STATION.kolTill, avst: STATION.kolAvst },
    saknas: s => { const b = materialBuffert(s, 'kol'); return b > 0 ? clamp(1 - amountOf(s, 'kol') / b, 0, 1) : 0; }, // utan kolmila: kolet som saknas mot bufferten (steg 16.1.157); med en räknas kön, kolet som saknas gånger kolningens minuter (KO i brann.ts, steg 16.3.159)
    bygger: 'Gräver en kolbotten med benspaden.',
    forsta: '{namn} grävde byns första kolbotten. Där reses veden till en mila som brinner till kol.',
  },
  // blästerugnen (steg 12.2.3, brann.ts): ett schakt av lera och sten med en bälg av skinn, en bit från byn
  blasterugn: {
    namn: 'Blästerugn', ikon: 'blasterugn', w: 2, h: 2, tek: ['blasterugn'], av: RECEPT.blasterugn.av, min: RECEPT.blasterugn.min, gor: ['blasa'], bara: ['blasa'], utkant: { till: STATION.kolTill, avst: STATION.kolAvst },
    bygger: 'Bygger en blästerugn av lera och sten, med en bälg av skinn.',
    forsta: '{namn} byggde byns första blästerugn. Där blir malm och kol till järn.',
  },
  // smedjan (steg 12.2.4, smedja.ts): inne, med ässjan som brinner på kol och städet där man arbetar. Allt smide görs bara här
  smedja: {
    delar: [{ namn: 'Ässjan', ikon: 'smedja_assja', w: 2, h: 2 }, { namn: 'Städet', ikon: 'smedja_stad', w: 1, h: 2, arbete: true }],
    kv: STATION.kvMer, namn: 'Smedja', rum: ['smedja', 'arbete'], ikon: 'smedja', w: 3, h: 2, tek: ['smedja'], av: RECEPT.smedja.av, min: RECEPT.smedja.min, inne: true, gor: ['smida', 'smida_pilar', ...plaggVid('smedja')], bara: ['smida', 'smida_pilar', ...plaggVid('smedja')], fart: Object.fromEntries(plaggVid('smedja').map(a => [a, STATION.redskapFart])),
    bygger: 'Bygger en smedja med ässja och städ.',
    forsta: '{namn} byggde byns första smedja. Järnet i den blev hammaren och tången, och vid städet smids järnet.',
  },
  // sängen (steg 12.4.3, mobler.ts): en bättre bädd, som byts mot halmbädden när familjen har råd (Hemmen blir finare). Skinnfällen passar i den
  sang: {
    namn: 'Säng', ikon: 'sang', w: 2, h: 1, tek: ['sang'], av: RECEPT.sang.av, min: RECEPT.sang.min, gor: [], inne: true, mobel: true, sover: true, ersatter: 'halmbadd',
    vila: { tim: STATION.sangVila, tanke: 'sovSang', glad: STATION.sangGlad },
    bygger: 'Bygger en säng av plankor med ett bolster av ull.', forsta: '{namn} byggde byns första säng. I den sover man bättre än i halmen.',
  },
  // vaggan (steg 12.4.5, mobler.ts): i rummet där familjen med ett spädbarn sover. Barnet sover i den i stället för hos föräldern
  vagga: {
    namn: 'Vagga', ikon: 'vagga', w: 1, h: 1, tek: ['sang'], av: RECEPT.vagga.av, min: RECEPT.vagga.min, gor: [], inne: true, mobel: true, vagga: true,
    vila: { tim: STATION.vaggaVila, tanke: 'sovVagga', glad: STATION.vaggaGlad },
    bygger: 'Bygger en vagga av plankor med en bädd av ull.', forsta: '{namn} byggde byns första vagga. Där sover spädbarnet gott.',
  },
  // fyrfatet (steg 12.4.11, mobler.ts): ett fat av lera med glödande kol, som värmer ett litet rum utan härd. Elden är en rad i
  // ELDSTATIONER med bränslet kol, och den som lägger kol i det (handlingen fyrfat) fyller det. Det går inte att laga mat på
  fyrfat: {
    namn: 'Fyrfat', ett: true, ikon: 'fyrfat', w: 1, h: 1, tek: ['fyrfat'], av: RECEPT.fyrfat.av, min: RECEPT.fyrfat.min, gor: ['fyrfat'], inne: true, mobel: true, varmer: true,
    bygger: 'Formar ett fyrfat av lera.', forsta: '{namn} formade byns första fyrfat. Med glödande kol i värmer det ett rum utan härd.',
  },
  // brunnen (steg 12.4.8, torst.ts): en stensatt brunn i byn, där man dricker och hämtar vatten som inte fryser och inte sinar
  brunn: {
    namn: 'Brunn', nara: ['mat'], naraEld: true, ikon: 'brunn', w: 1, h: 1, tek: ['brunn'], av: RECEPT.brunn.av, min: RECEPT.brunn.min, gor: [], verktyg: 'benspade',
    bygger: 'Gräver en brunn och sätter den med huggen sten.', forsta: '{namn} grävde byns första brunn. Vattnet där fryser inte och sinar inte.',
  },
  // drejskivan (steg 12.4.1): inne, med en sittplats. Lerkrukorna formas dubbelt så fort här och blir oftare bra; för hand går de fortfarande
  drejskiva: {
    kv: STATION.kvMer, namn: 'Drejskiva', ikon: 'drejskiva', w: 1, h: 1, tek: ['drejskiva'], av: RECEPT.drejskiva.av, min: RECEPT.drejskiva.min, inne: true, sitt: true, gor: DREJ, fart: Object.fromEntries(DREJ.map(a => [a, STATION.drejFart])),
    bygger: 'Bygger en drejskiva av virke och sten.', forsta: '{namn} byggde byns första drejskiva. På den formas krukorna fortare och jämnare.',
  },
} satisfies Record<string, StationDef>;
export type StationSlag = keyof typeof STATIONER;
stationRader(STATIONER as Record<string, StationDef>); // fälten brist och plats, satta från filen som äger regeln (stationfalt.ts, steg 16.3.157 och 16.3.158)
export const STATION_LIST = Object.keys(STATIONER) as StationSlag[];
export const stationDef = (k: string): StationDef | undefined => (STATIONER as Record<string, StationDef>)[k];
// uppgiftens namn ur meningen om bygget: det som står före materialet eller platsen (Bygger en slaktbänk av virke → Bygger en
// slaktbänk), eller byggNamn när meningen inte kan kortas så (steg 12.1.65). Tillbehören likadant ur sin mening
export const kortBygg = (t: string) => t.replace(/\.$/, '').split(/ av | med |, | och | i | till | på | över | vid | åt /)[0];
for (const [k, d] of Object.entries(STATIONER as Record<string, StationDef>)) if (!d.vrak) ACTS.station.verktyg![k] = d.byggNamn ?? kortBygg(d.bygger);
// vikten i kilo (steg 16.1.158 och 16.3.522): möblerna väger sitt material (av gånger viktOf, med en decimal), och en station som är
// byggd för att bäras som en möbel (barbar) likaså. De andra stationerna väger sitt material men minst STATION.tung, så att
// ingen orkar bära dem. En rad utan material har sin egen vikt (vikt)
const materialVikt = (av: Record<string, number>) => Math.round(10 * Object.entries(av).reduce((n, [m, a]) => n + a * viktOf(m), 0)) / 10;
for (const d of Object.values(STATIONER as Record<string, StationDef>)) d.vikt ??= Math.max(d.mobel || d.barbar ? 0 : STATION.tung, materialVikt(d.av));
// stationens vikt i kilo
export const viktAv = (t: { k: string }) => (STATIONER as Record<string, StationDef>)[t.k]?.vikt ?? STATION.tung;

// en station i byn: rutan längst upp till vänster av dem den står på, hur länge (ms) arbetet med att bygga den har kvar (0 = klar), vilka som byggt på
// den och när den blev klar (det visas när man trycker på den, flikar/station.ts)
// rot = vriden (bredd och djup byter plats), inne = byggd inne i ett hus (den försvinner om huset rivs)
// med = tillbehören som ligger i den (TILLBEHOR, t.ex. skinnfällen i bädden), fyllt = hur full latrinen är (0–1, smuts.ts)
// tork = det som hänger på torkställningen (matlagning.ts): råvaran, hur mycket, när det hängdes upp och vems det är
// ag = ägaren till en kista i sovrummet (steg 2.10.18)
// matt = måtten den byggdes med (som i registret, ovriden) när sorten har vuxit sedan dess och den inte fick plats att växa där den står
// (vaxStationer, steg 16.3.467): den står kvar på sina rutor tills den burits undan eller plockats isär
export interface Station { matt?: { w: number; h: number }; flytt?: { x: number; y: number; rot?: 1; inne?: 1; skal: FlyttSkal; vinst?: number }; isar?: FlyttSkal; isarVinst?: number; /* målen: bäras dit eller plockas isär, och varför (FLYTTSKAL, steg 16.1.159) */ utanMat?: 1; /* påbörjad när hämtningen började: materialet tas när det är framme (steg 15.1.43) */ farg?: string; /* den färgade mattans färg (steg 13.3.3, farg.ts) */ sate?: string[]; /* det som står på bordets platser, i bordPlatser-ordning (pallen och stolen, steg 12.4.4) */ vatten?: number; regn?: number; /* vattnet i vattenhon och regnet mot nästa hela vatten (steg 10.10.30) */ bi?: number; /* bisamhället i kupan: honungen i kakor (steg 10.10.17) */ skattat?: number; /* skattade kakor mot nästa bivax (steg 10.10.20) */ skattare?: number; /* den som skattade sist (steg 10.10.21) */ grop?: { r: string; n: number; kvar: number; ag: Record<string, number>; h?: number; av?: string[] /* råvarorna (steg 16.3.101) */ }; /* festmåltiden i kokgropen (steg 10.7.28) */ tro?: number; kompost?: { rest: number; mogna: number }; deg?: { n: number; kvar: number; ag: Record<string, number> }; sats?: { v: import('./vatskor').VatskaId; n: number; ag?: number; /* vems satsen är: den som bryggde eller den hen arbetade åt (steg 16.3.239 och 16.3.443); utan ag byns (en äldre sparad by) */ kund?: 1; /* bryggd i arbetet åt ett företag, till kunderna: det ges inte till kyrkan, vem som än häller upp */ jas: number; dygn: number; klar?: 1; sur?: 1 }; bran?: { n: number; kvar: number; ag?: number /* vems spriten blir, som satsens */ }; /* bran = det som bränns i brännpannan: så mycket sprit och tiden kvar (steg 10.7.26) */ brygt?: number; brukat?: number; brukatT?: number; delar?: { x: number; y: number; rot?: 1; kvar?: number; mat?: 1 }[]; id: number; k: string; x: number; y: number; kvar: number; vem?: number[]; klar?: number; rot?: 1; inne?: 1; med?: string[]; fyllt?: number; anv?: number; /* anv = senaste besöket i latrinen (steg 11.1.71) */ q?: number; ber?: import('./berattelser').SakMinne; tork?: { k: string; n: number; t: number; ag?: Record<string, number>; rok?: number }[]; ag?: number; eld?: { ved: number; lit?: 1; glod?: number } } // rok: ms det rökts (steg 10.2.85); eld: stationens egen eld (stationseld.ts)
const NONE: Station[] = [];
export const stationerOf = (s: State) => s.stationer ?? NONE;
// finns det en möbel bara för slaget k (bokhyllan för blad och böcker, steg 10.6.16)?
let BARA_FV: Set<string> | undefined;
export const baraForvar = (k: string) => (BARA_FV ??= new Set(Object.values(STATIONER as Record<string, StationDef>).flatMap(d => d.forvar?.bara ?? []))).has(k);
export const stationById = (s: State, id?: number) => id === undefined ? undefined : stationerOf(s).find(t => t.id === id);
export const isKlar = (t: Station) => t.kvar <= 0;
// ---------- delarna byggs var för sig (steg 12.1.17, "Stationer i flera delar") ----------
// En del som inte är klar har arbetet kvar (kvar, millisekunder) och mat när dess material är taget. Stationens kvar är summan, så
// stationen är klar när alla delar är det. Delarna byggs i tur och ordning; varje del tar sitt eget material när den börjar
export const delSomByggs = (t: Station) => t.delar?.findIndex(q => (q.kvar ?? 0) > 0) ?? -1;
const summaKvar = (t: Station) => { if (t.delar?.length && stationDef(t.k)?.delar) t.kvar = t.delar.reduce((n, q) => n + (q.kvar ?? 0), 0); };
// materialet till det som byggs härnäst av stationen t (en ny station av sorten k när t saknas): delens, eller hela stationens
export function nastaAv(k: string, t?: Station): Record<string, number> {
  const d = stationDef(k), dl = d?.delar;
  if (!t) return dl?.[0]?.av ?? d?.av ?? {};
  if (!dl || !t.delar?.length) return t.utanMat ? d?.av ?? {} : {};
  const i = delSomByggs(t);
  return i < 0 || t.delar[i].mat ? {} : dl[i]?.av ?? {};
}
// delen i av stationen t rivs (steg 12.1.17): den blir obyggd på sin plats, och en del av materialet kommer tillbaka. Hör
// stationens eld till delen släcks den
export function rivDel(s: State, t: Station, i: number) {
  const dl = stationDef(t.k)?.delar?.[i], q = t.delar?.[i];
  if (!dl || !q || (q.kvar ?? 0) > 0) return false;
  q.kvar = delMin(stationDef(t.k)!, i) * MIN; delete q.mat;
  for (const [k, n] of Object.entries(dl.av ?? {})) { const m = Math.floor(n * HUS.rivTillbaka); if (m > 0) put(s, k, m); }
  if (dl.eld) delete t.eld;
  summaKvar(t);
  s.byggV = (s.byggV ?? 0) + 1;
  count(s, 'del riven');
  return true;
}
// delen i av stationen t ställs på en ny plats nära de andra, utanför rutan (x, y, w, h) där ett hus ska stå: den första
// lediga platsen där stationen blir hel igen. false = det fanns ingen
export function nyPlatsDel(s: State, t: Station, i: number, x: number, y: number, w: number, h: number) {
  const a = arbetsDel(t), forr = t.delar![i];
  for (let r = 1; r <= 4; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const nx = a.x + dx, ny = a.y + dy, q = delarAv(t)[i];
    if (nx < x + w && nx + q.w > x && ny < y + h && ny + q.h > y) continue;
    if (flyttaDel(s, t, i, nx, ny, false, false)) { if (helStation(s, t)) return true; t.delar![i] = forr; horn(t); }
  }
  return false;
}
// minuterna att bygga del i (steg 12.1.230): delens egen tid, annars dess andel av det som är kvar av stationens tid när
// delarna med egen tid är dragna. Bygget, rivningen och framstegscirkeln frågar den
export function delMin(d: StationDef, i: number) {
  const dl = d.delar?.[i];
  if (!dl) return d.min;
  if (dl.min !== undefined) return dl.min;
  const egna = d.delar!.reduce((a, q) => a + (q.min ?? 0), 0), utan = d.delar!.filter(q => q.min === undefined).length;
  return Math.max(1, (d.min - egna) / utan);
}
// hela stationens tid: delarnas tider tillsammans, eller stationens
export const stationMin = (d: StationDef) => d.delar ? d.delar.reduce((a, _q, i) => a + delMin(d, i), 0) : d.min;
// hur stor del av bygget som är gjort (0 till 1), för framstegscirkeln på kartan
export const stationKlar = (t: Station) => { const d = stationDef(t.k); return Math.min(1, Math.max(0, 1 - t.kvar / ((d ? stationMin(d) : 1) * MIN))); };
// rutorna stationen tar (bredd och djup i registret, bytta när den står vriden; en okänd sort tar en ruta)
// En station med delar (steg 9.4.1) tar så mycket som delarna i en rad, bredvid varandra, när den byggs; står delarna sedan
// var för sig är storleken rutan runt dem alla (storlekAv), och t.x, t.y dess hörn uppe till vänster
const vand = (m: { w: number; h: number }, rot?: unknown) => rot ? { w: m.h, h: m.w } : { w: m.w, h: m.h };
export const storlek = (k: string, rot?: unknown) => {
  const d = stationDef(k);
  if (d?.delar) { const w = d.delar.reduce((n, q) => n + q.w, 0), h = Math.max(...d.delar.map(q => q.h)); return rot ? { w: h, h: w } : { w, h }; }
  return vand({ w: d?.w ?? 1, h: d?.h ?? 1 }, rot);
};
export const storlekAv = (t: { k: string; rot?: unknown; delar?: Station['delar']; matt?: Station['matt'] }) => {
  if (!t.delar?.length) return t.matt ? vand(t.matt, t.rot) : storlek(t.k, t.rot);
  const r = delarAv(t as Station);
  return { w: Math.max(...r.map(q => q.x + q.w)) - Math.min(...r.map(q => q.x)), h: Math.max(...r.map(q => q.y + q.h)) - Math.min(...r.map(q => q.y)) };
};
// ---------- stationer i flera delar (steg 9.4.1–9.4.2, "Stationer i flera delar" i designdokumentet) ----------
// Delarna står var för sig och var och en kan vridas; stationen byggs, flyttas och tas bort som en helhet. En station utan
// delar har en enda del: hela stationen. Delen med arbete är där man står och arbetar (annars den första)
interface DelRuta { i: number; x: number; y: number; w: number; h: number; rot?: 1; del?: StationDel }
export function delarAv(t: Station): DelRuta[] {
  const d = stationDef(t.k);
  if (!d?.delar || !t.delar?.length) { const { w, h } = storlekAv({ k: t.k, rot: t.rot, matt: t.matt }); return [{ i: 0, x: t.x, y: t.y, w, h, rot: t.rot }]; }
  return d.delar.map((del, i) => { const at = t.delar![i] ?? { x: t.x, y: t.y }, w = at.rot ? del.h : del.w, h = at.rot ? del.w : del.h; return { i, x: at.x, y: at.y, w, h, rot: at.rot, del }; });
}
// delarna i en rad från (x, y), som stationen byggs (åt höger, eller nedåt när den står vriden: då är delens bredd dess djup)
export function delarIRad(k: string, x: number, y: number, rot?: unknown): Station['delar'] {
  const d = stationDef(k);
  if (!d?.delar) return undefined;
  let o = 0;
  return d.delar.map(del => { const at = rot ? { x, y: y + o, rot: 1 as const } : { x: x + o, y }; o += del.w; return at; });
}
// delarna fristående i rummet (steg 16.1.166): den första där stationSite valt, varje följande på den närmaste lediga platsen
// i samma rum (eller ute, om stationen står ute) med minst en ruta golv mot de andra delarna. Delen man arbetar vid har en
// ledig ruta framför sig. Finns ingen sådan plats står delarna kant i kant (delarIRad)
export function delarIRum(s: State, k: string, at: { x: number; y: number; rot?: unknown }): Station['delar'] {
  const d = stationDef(k), rad = delarIRad(k, at.x, at.y, at.rot);
  if (!d?.delar || !rad) return rad;
  const r = roomAt(s, at.x, at.y), rum = r ? new Set(r.tiles) : undefined, stR = stationRutor(s);
  const ok = (x: number, y: number) => rum ? golvFri(s, rum, x, y) : inMap(x, y) && flyttRutaOk(s, x, y) && !stR.at.has(y * W + x) && !stR.sitt.has(y * W + x) && !(s.stackar ?? []).some(a => a.x === x && a.y === y);
  const arb = Math.max(0, d.delar.findIndex(q => q.arbete)), rot = at.rot ? 1 as const : undefined;
  const mal = (i: number) => { const q = d.delar![i]; return rot ? { w: q.h, h: q.w } : { w: q.w, h: q.h }; };
  const tagna: { x: number; y: number; w: number; h: number }[] = [], fram: number[] = [];
  const ut: NonNullable<Station['delar']> = [];
  const krockar = (x: number, y: number, w: number, h: number, luft: number) => tagna.some(o => x - luft < o.x + o.w && o.x < x + w + luft && y - luft < o.y + o.h && o.y < y + h + luft);
  const passar = (i: number, x: number, y: number) => {
    const { w, h } = mal(i);
    if (krockar(x, y, w, h, i === 0 ? 0 : 1) || rutorAv(x, y, w, h).some(q => !ok(q.x, q.y) || fram.includes(q.y * W + q.x))) return false;
    if (rum && iIngang(s, x, y, w, h)) return false;
    if (i === arb) for (let j = 0; j < w; j++) { const fx = x + j, fy = y + h; if (!ok(fx, fy) || krockar(fx, fy, 1, 1, 0)) return false; }
    return true;
  };
  for (let i = 0; i < d.delar.length; i++) {
    const { w, h } = mal(i);
    let hit: { x: number; y: number } | undefined;
    if (i === 0) hit = passar(0, at.x, at.y) ? { x: at.x, y: at.y } : undefined;
    else for (let rr = 1; rr <= DELAR.radie && !hit; rr++) for (let dy = -rr; dy <= rr && !hit; dy++) for (let dx = -rr; dx <= rr && !hit; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== rr) continue;
      if (passar(i, at.x + dx, at.y + dy)) hit = { x: at.x + dx, y: at.y + dy };
    }
    if (!hit) return rad;
    tagna.push({ ...hit, w, h });
    if (i === arb) for (let j = 0; j < w; j++) fram.push((hit.y + h) * W + hit.x + j);
    ut.push(rot ? { ...hit, rot } : { ...hit });
  }
  if (r && !golvNas(s, r, tagna.flatMap(q => rutorAv(q.x, q.y, q.w, q.h).map(o => o.y * W + o.x)))) return rad; // golvet nås från dörren (steg 12.1.36)
  return ut;
}
// hur långt från den första delen de andra får stå (rutor)
const DELAR = { radie: 4 };
// hörnet uppe till vänster av rutan runt delarna
export function horn(t: Station) { if (t.delar?.length) { const r = delarAv(t); t.x = Math.min(...r.map(q => q.x)); t.y = Math.min(...r.map(q => q.y)); } }
// delen man arbetar vid
export const arbetsDel = (t: Station) => { const r = delarAv(t); return r.find(q => q.del?.arbete) ?? r[0]; };
// är stationen hel: alla delar i samma rum (eller alla ute). Bara en hel station går att arbeta vid
export function helStation(s: State, t: Station) {
  if (!t.delar?.length) return true;
  const rum = delarAv(t).map(q => roomAt(s, q.x, q.y)?.id ?? -1);
  return rum.every(r => r === rum[0]);
}
// rutorna (index i kartan) som stationerna tar, och sovplatserna i de färdiga möbler man sover i (rutan uppe till vänster).
// Räknas om när något byggs (s.byggV)
// och borden: platserna runt dem (sitt, där inget annat får stå), och rutan framför en arbetsstation, där man står eller
// sitter när man arbetar (steg 3.6.6)
// och förvaringen (steg 2.3.6): rutorna som inte går att gå igenom (hinder, i vägsökningen i vag.ts), också medan den byggs
interface Rutor { bara: Set<number>; v: number; n: number; at: Map<number, Station>; golv: Map<number, Station>; sov: Set<number>; sitt: Set<number>; hinder: Uint8Array }
const rutorCache = new WeakMap<State, Rutor>();
export function stationRutor(s: State): Rutor {
  const st = stationerOf(s), v = s.byggV ?? 0;
  let r = rutorCache.get(s);
  if (!r || r.v !== v || r.n !== st.length) {
    const at = new Map<number, Station>(), golv = new Map<number, Station>(), sov = new Set<number>(), bara = new Set<number>(), sitt = new Set<number>(), hinder = new Uint8Array(W * H);
    for (const t of st) {
      const d = stationDef(t.k);
      if (d?.golv) { for (const q of delarAv(t)) for (let j = 0; j < q.h; j++) for (let i = 0; i < q.w; i++) golv.set((q.y + j) * W + q.x + i, t); continue; } // mattan ligger som ett golv: den tar ingen ruta (steg 10.7.6)
      for (const q of delarAv(t)) for (let j = 0; j < q.h; j++) for (let i = 0; i < q.w; i++) { at.set((q.y + j) * W + q.x + i, t); if (d?.forvar && t.ag === undefined) hinder[(q.y + j) * W + q.x + i] = 1; } // varje del för sig (steg 9.4.1)
      if (isKlar(t) && d?.sover) sov.add(t.y * W + t.x);
      if (isKlar(t) && d?.vagga) bara.add(t.y * W + t.x); // vaggan är en bädd för spädbarnet (steg 12.4.5), ingen sovplats för andra
      for (const q of bordPlatser(t)) sitt.add(q.y * W + q.x);
      for (const q of framfor(t)) sitt.add(q.y * W + q.x);
      if (isKlar(t) && d?.sittplats) for (const q of delarAv(t)) for (let j = 0; j < q.h; j++) for (let i = 0; i < q.w; i++) sitt.add((q.y + j) * W + q.x + i); // bänken och högsätet (steg 10.2.68)
    }
    r = { v, n: st.length, at, golv, sov, bara, sitt, hinder };
    rutorCache.set(s, r);
  }
  groundOf(s).hinder = r.hinder; // vägsökningen frågar marken
  return r;
}
// står det en station (klar eller halvbyggd) på rutan?
export function stationAt(s: State, x: number, y: number) {
  if (!s.stationer?.length || x < 0 || y < 0) return undefined;
  return x < W ? stationRutor(s).at.get(Math.floor(y) * W + Math.floor(x)) : undefined;
}
// ligger det en matta (klar eller halvvävd) på rutan? Den räknas inte som en station som står där (steg 10.7.6)
export function mattaAt(s: State, x: number, y: number) {
  if (!s.stationer?.length || x < 0 || y < 0 || x >= W) return undefined;
  return stationRutor(s).golv.get(Math.floor(y) * W + Math.floor(x));
}
// är rutan en plats vid ett bord (en stubbe)?
export const sittAt = (s: State, x: number, y: number) => !!s.stationer?.length && x >= 0 && y >= 0 && x < W && stationRutor(s).sitt.has(Math.floor(y) * W + Math.floor(x));
// den färdiga station där handlingen görs, om byn har en. Med p: bara en station där det finns plats åt p (steg 4.5.3.6) och som går att nå från lägret (garAttNa i lager.ts, steg 16.3.574): den som själv är avskuren går rakt över
// Finns flera går hen till den där satsen väntar på att elden tänds igen, och sist till en som ska bort (steg 16.3.450)
export function stationFor(s: State, act: Act, p?: Person) {
  const kan = (t: Station) => isKlar(t) && helStation(s, t) && !!stationDef(t.k)?.gor.includes(act) && framFri(s, t) && (!p || !stationFull(s, t, p) && garAttNa(s, vidStation(t).x, vidStation(t).y)); // bara en hel station (steg 9.4.2)
  let b: Station | undefined, br = Infinity;
  for (const t of stationerOf(s)) {
    if (!stationDef(t.k)?.gor.includes(act)) continue;
    const r = !t.eld?.lit && satsEld(s, t) > 0 ? 0 : skaBort(t) ? 2 : 1;
    if (r < br && kan(t)) { b = t; br = r; if (!r) break; }
  }
  return b;
}
// hur många som kan arbeta vid stationen samtidigt (steg 4.5.3.6): registrets `samtidigt`, annars en vid en arbetsstation
// (arbetsbänkarna) och hur många som helst vid de andra
const samtidigt = (d?: StationDef) => d?.samtidigt ?? (arbetar(d) ? 1 : Infinity);
// arbetar q vid stationen t, eller är på väg dit för att arbeta där?
// platsen uppgiften går till: också för den som först hämtar något till den (k.site, steg 9.2.43)
export const ditTask = (k: Task) => k.hamta && k.site ? k.site : { x: k.tx, y: k.ty };
function arbetarVid(t: Station, q: Person) {
  const k = q.task;
  if (!k || k.phase === 'back' || !stationDef(t.k)?.gor.includes(k.act)) return false;
  // platsen spotFor ger vid stationen (val.ts), också för den som först hämtar materialet till arbetet
  const at = vidStation(t), { x, y } = ditTask(k);
  return Math.abs(y - at.y) < 0.3 && Math.abs(x - at.x) <= 0.3 * storlekAv(t).w + 0.05;
}
// är stationen full för p: arbetar så många andra där som får plats?
// fler som arbetar vid en station än det finns plats (steg 9.2.52, vakten i testerna): stationen och hur många, eller undefined
export function trangtVidStation(s: State): string | undefined {
  for (const t of stationerOf(s)) {
    const d = stationDef(t.k), n = living(s).filter(q => q.task?.phase === 'do' && arbetarVid(t, q)).length;
    if (n > samtidigt(d)) return `${d?.namn ?? t.k} vid ${t.x},${t.y}: ${n} arbetar, plats för ${samtidigt(d)}`;
  }
  return undefined;
}
// arbetar någon annan än p vid stationen t, eller är på väg dit för att arbeta? (dar: bara den som står där och arbetar)
export const nagonArbetar = (s: State, t: Station, p?: Person, dar = false) => living(s).some(q => q !== p && (!dar || q.task?.phase === 'do') && arbetarVid(t, q));
// ---------- det som ligger i stationen (steg 16.3.450, registret SATSER i stationfalt.ts) ----------
const SATSRADER = () => Object.values(SATSER);
export const harSats = (s: State, t: Station) => SATSRADER().some(r => r.i(s, t));
// så många timmar till stationens egen eld behöver brinna för det som ligger i den (degen, spriten, det som röks)
export const satsEld = (s: State, t: Station) => SATSRADER().reduce((m, r) => r.eldTim && r.i(s, t) ? Math.max(m, r.eldTim(s, t)) : m, 0);
// stationen t ska bäras undan eller plockas isär: då läggs ingen ny sats i den, så att väntan på den som ligger där tar slut
export const skaBort = (t: Station) => !!t.flytt || !!t.isar;
// stationen t finns inte längre: det som låg i den hamnar på marken där man stod och arbetade vid den, i hela saker. Brann
// stationen upp (brann) är bara det kvar som inte brinner
function satsUt(s: State, t: Station, brann = false) {
  const ut: SatsVara[] = [];
  for (const r of SATSRADER()) if (r.i(s, t)) { ut.push(...r.ut?.(s, t) ?? []); r.bort(s, t); count(s, 'satsUt'); }
  const at = vidStation(t);
  for (const v of ut) {
    if (brann && !SAKER[v.k]?.brinnerInte) continue;
    const n = Math.floor(v.n + 1e-9), ags = Object.keys(v.ag ?? {}).filter(o => { const q = byId(s, Number(o)); return !!q && alive(q); }), tot = Object.values(v.ag ?? {}).reduce((a, b) => a + b, 0) || 1;
    const del = heltFordelat([...ags.map(o => v.ag![o]!), Math.max(0, tot - ags.reduce((a, o) => a + v.ag![o]!, 0))], n); // den sista delen är byns
    const ag: Record<string, number> = {}; ags.forEach((o, i) => { if (del[i]! > 0) ag[o] = del[i]!; });
    laggPaRutan(s, v.k, n, at.x, at.y, ag);
  }
}
export const stationFull = (s: State, t: Station, p?: Person) => living(s).filter(q => q !== p && arbetarVid(t, q)).length >= samtidigt(stationDef(t.k));
// rutorna framför en arbetsstation (steg 3.6.6): där står den som arbetar, och där får inget annat stå än sittplatsen.
// Inte förvaringen, sängarna, borden (stubbarna runt), grillen över elden eller en lägereld som läggs
const arbetar = (d?: StationDef) => !!d && d.gor.length > 0 && !d.forvar && !d.sover && !d.platser && !d.eld && !d.brasa;
export function framfor(t: Station) {
  if (!arbetar(stationDef(t.k))) return [];
  const q = arbetsDel(t); // framför delen man arbetar vid (steg 16.1.166); en station utan delar är en enda del
  return Array.from({ length: q.w }, (_, i) => ({ x: q.x + i, y: q.y + q.h }));
}
// står något framför stationen (en hög, ett redskap på marken eller en annan station)? Då kan den inte användas
export const framFri = (s: State, t: Station) => framfor(t).every(q => !(s.stackar ?? []).some(a => a.x === q.x && a.y === q.y)
  && !tingOf(s).some(k => k.x === q.x && k.y === q.y && ingenHar(k) && k.vid === undefined) && !stationAt(s, q.x, q.y)
  && inMap(q.x, q.y) && !blocked(s, q.x + 0.5, q.y + 0.5)); // inte i vattnet (eller översvämningen): då står man bredvid stationen (steg 4.5.4.3)
// går det att stå framför stationen? Rutan där man arbetar får inte vara vatten (steg 4.5.4.3) och inte en vägg, färdig eller planerad (steg 16.3.640)
const framStar = (s: State, x: number, y: number, w: number, h: number) => Array.from({ length: w }, (_, i) => i).every(i => inMap(x + i, y + h) && getMap(s.seed).tiles[(y + h) * W + x + i] !== T.Vatten && bitAt(s, x + i, y + h)?.k !== 'vagg');
// handlingen görs bara vid en station (bara i registret)
const BARA = new Set<Act>(STATION_LIST.flatMap(k => (STATIONER[k] as StationDef).bara ?? []));
// handlingen kan göras: den kräver ingen station, eller byn har en färdig (och redskapet som handlingen kräver ligger där)
// (med p: och det finns plats åt p vid en av stationerna, steg 4.5.3.6)
// stationen som act bara görs vid, när byn inte har någon sådan station alls (en upptagen station fattas inte)
export const stationSomFattas = (s: State, act: Act): StationSlag | undefined => !BARA.has(act) || stationerOf(s).some(t => stationDef(t.k)?.gor.includes(act)) ? undefined : STATION_LIST.find(k => (STATIONER[k] as StationDef).bara?.includes(act));
export function kanGoras(s: State, act: Act, p?: Person): boolean { return !BARA.has(act) || iFraga(s, `kanGoras ${act}${p?.id ?? ''}`, () => kanGorasNu(s, act, p)); }
function kanGorasNu(s: State, act: Act, p?: Person) {
  const t = stationFor(s, act, p), k = t && stationDef(t.k)?.kraver?.[act];
  return !!t && (!k || redskapVid(s, t, k).length > 0);
}
// redskapet som saknas vid stationen för act (bensylen vid slöjdbänken): stationen finns men redskapet ligger inte där. Det
// blir ett projekt som det som fattas till receptet (receptTill i redskap.ts, steg 6.2.19)
export function saknasVid(s: State, act: Act, p?: Person) {
  if (!BARA.has(act)) return undefined;
  const t = stationFor(s, act, p), k = t && stationDef(t.k)?.kraver?.[act];
  return t && k && !redskapVid(s, t, k).length ? k : undefined;
}
// platsen där man står och arbetar vid stationen: mitt för den på rutan söder om den
export const vidStation = (t: Station) => { if (t.delar?.length) { const q = arbetsDel(t); return { x: q.x + q.w / 2, y: q.y + q.h + 0.1 }; } const { w, h } = storlekAv(t); return { x: t.x + w / 2, y: t.y + h + 0.1 }; }; // framför delen man arbetar vid (steg 9.4.1)
// hur många gånger fortare p gör act just där hen står: stationens fart för den som står vid den, annars 1
// hur mycket bättre det p gör blir vid den station hen står vid (steg 9.4.9): stationens tal kv, annars 0
export const kvVid = (s: State, p: { x: number; y: number }, act: Act) => {
  const st = stationVid(s, p, act);
  return st ? stationDef(st.k)?.kv ?? 0 : 0;
};
// den färdiga station där act görs som p står vid (det kan finnas flera av samma sort, steg 4.5.3.6), eller ingen
export const stationVid = (s: State, p: { x: number; y: number }, act: Act) => stationerOf(s).find(t => isKlar(t) && stationDef(t.k)?.gor.includes(act) && (at => Math.hypot(p.x - at.x, p.y - at.y) < STATION.vidBank)(vidStation(t)));
export const fartVid = (s: State, p: { x: number; y: number }, act: Act) => {
  // vid den station p står vid (det kan finnas flera av samma sort, steg 4.5.3.6)
  const st = stationerOf(s).find(t => isKlar(t) && stationDef(t.k)?.fart?.[act] && (at => Math.hypot(p.x - at.x, p.y - at.y) < STATION.vidBank)(vidStation(t)));
  return st ? stationDef(st.k)!.fart![act]! : 1;
};

// handlingarna som går fortare vid någon station än för hand (fart i STATIONER): byn mäter sina timmar i dem, som i dem som har redskap
// (thinkWhileWorking i teknik.ts, steg 16.3.548). Räknas första gången det frågas, när registren är lästa
let fortare: Set<string> | undefined;
export const garFortareVidStation = (act: Act) => (fortare ??= new Set(STATION_LIST.flatMap(k => Object.entries((STATIONER[k] as StationDef).fart ?? {}).filter(([, f]) => f! > 1).map(([a]) => a)))).has(act);
// så många gånger fortare byn kan göra act vid en färdig station den redan har, annars 1 (för hand)
export const bynsFart = (s: State, act: string) => stationerOf(s).reduce((m, t) => isKlar(t) ? Math.max(m, stationDef(t.k)?.fart?.[act as Act] ?? 1) : m, 1);

// ---------- var den står ----------
// en ruta där inget annat ligger eller står: inte på en lagerplats, ett hus, en stack, ett redskap, en stock eller en stubbe,
// och inte där byn minns att vattnet nådde (steg 3.8.7, flod.ts)
// somTomt: platsen för en station ute väljs som om lagerplatserna utanför husen inte fanns (steg 8.1.15); ligger lagret i
// vägen flyttas det när bygget börjar (startStation)
let somTomt = false;
LAGET.push(() => somTomt ? 't' : ''); // (fraga.ts)
const lagerRuta = (s: State, x: number, y: number) => zonesOf(s).some(z => (!somTomt || z.hus !== undefined) && x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h);
const iLagret = (s: State, x: number, y: number) => somTomt && zonesOf(s).some(z => z.hus === undefined && inZone(z, x, y));
function somUtanLager<T>(f: () => T): T { somTomt = true; try { return f(); } finally { somTomt = false; } }
export function ledig(s: State, x: number, y: number, upp?: Set<number>, utomHage = false) {
  if (!usable(s, x, y, false, false, false, utomHage) || underMinnet(s, y * W + x) || paStrak(s, x, y) || stationAt(s, x, y) || sittAt(s, x, y) || lagerRuta(s, x, y) || (s.eldar ?? []).some(f => f.at?.x === x && f.at?.y === y)) return false; // inte heller där en lägereld eller härd står
  if (iLagret(s, x, y)) return true; // det som ligger i lagret bärs bort med det
  if (upp) return !upp.has(y * W + x);
  return !((s.stackar ?? []).some(a => a.x === x && a.y === y) || tingOf(s).some(k => k.x === x && k.y === y) || (s.stockar ?? []).some(k => Math.floor(k.x) === x && Math.floor(k.y) === y) || (s.stubbar ?? []).some(k => k.x === x && k.y === y));
}
// rutorna där en stack, ett redskap, en stock eller en stubbe ligger, samlade en gång när en sökning prövar många rutor med
// ledig (samma svar som att gå igenom listorna för varje ruta, men utan att göra det tusentals gånger)
export function upptagna(s: State) {
  const u = new Set<number>();
  for (const a of s.stackar ?? []) u.add(a.y * W + a.x);
  for (const k of tingOf(s)) if (k.x !== undefined && k.y !== undefined) u.add(k.y * W + k.x);
  for (const k of s.stockar ?? []) u.add(Math.floor(k.y) * W + Math.floor(k.x));
  for (const k of s.stubbar ?? []) u.add(k.y * W + k.x);
  return u;
}
// ---------- avståndet ute (steg 2.10.8) ----------
// står det en station eller en stubbe ute på rutan (x, y)? Det som står inne står i ett hus, och möblerna i lagren i en lagerplats
export function uteStation(s: State, x: number, y: number) {
  if (!s.stationer?.length || !inMap(x, y)) return false;
  const r = stationRutor(s), i = y * W + x, t = r.at.get(i);
  return r.sitt.has(i) || !!t && !t.inne && !stationDef(t.k)?.forvar;
}
// står inget annat (ett hus, en lagerplats, en station eller en stubbe ute) inom PLATS.uteFri rutor från rutorna? Då finns plats
// för en stig runt det som ska stå där. motVagg: husen räknas inte, för en station får stå mot en vägg (Björn efter v101)
// minne: för en sökning som prövar många platser utan att något i byn ändras emellan (sokUte). Om något står på en ruta beror bara
// på rutan, så svaret sparas första gången rutan frågas (alltid med samma motVagg)
function friRunt(s: State, rutor: { x: number; y: number }[], motVagg = false, minne?: Map<number, boolean>) {
  const r = PLATS.uteFri, egna = new Set(rutor.map(q => q.y * W + q.x)), g = gridOf(s), zs = zonesOf(s);
  for (const q of rutor) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const x = q.x + dx, y = q.y + dy, i = y * W + x;
    if (!inMap(x, y) || egna.has(i)) continue;
    let star = minne?.get(i);
    if (star === undefined) { star = !motVagg && g.at.has(i) || uteStation(s, x, y) || zs.some(z => (!somTomt || z.hus !== undefined) && x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h); minne?.set(i, star); }
    if (star) return false;
  }
  return true;
}
// ---------- inne i byn (steg 2.10.4) ----------
export interface Rekt { x: number; y: number; w: number; h: number }
// platsen för en station av sorten k: inne i ett hus om registret säger det, annars nära elden. Samma plats varje gång (ingen slump)
// borden och scenen står hellre i samlingssalen när den har plats (steg 7.2.7 och 7.2.8)
// krubban (steg 15.1.141): stallföretagens rum utan krubba och sedan fähusen utan krubba, i tur och ordning, och det första rum där
// den får plats. Finns ingen plats byggs ingen krubba, och bristen står kvar
const siteKrubba = (s: State, k: string) => { for (const r of [...foretagBord.krubbaRum(s), ...fahusUtanKrubba(s)]) { const q = siteInne(s, k, r); if (q) return q; } return undefined; };
// en station i rummet r (en rads plats: stationen står i det rum regeln ger, och finns inget rum med plats står den inte där)
export const iRummet = (s: State, k: string, r: Rum | undefined) => r && siteInne(s, k, r);
export const stationSite = (s: State, k: string, p?: Person) => iPlatsMinne(s, `${k}|${p?.id ?? ''}`, () => sokSite(s, k, p));
// samma fråga om en plats (q) ger samma svar utan att söka igen så länge inget i byn ändras (medFragor i fraga.ts): projektvalet frågar
// om p kan göra projektet (kan) och sedan var (uppgift). Utanför söks det varje gång
export const iPlatsMinne = <T>(s: State, q: string, f: () => T): T => iFraga(s, `plats ${q}`, f);
// platsen (steg 16.3.158): sjukstugans bädd och skåp först (mobler.ts), utom för den som bygger åt sig själv (forEget), sedan fältet
// plats på stationens rad, som får den allmänna platsen som argument; utan fältet står stationen på den allmänna platsen
const sokSite = (s: State, k: string, p?: Person) => (p && forEget(s, p, k) ? undefined : moblerKrok.stugaSite(s, k)) ?? (d => d?.plats ? d.plats(s, k, p, () => allmanPlats(s, k, p)) : allmanPlats(s, k, p))(stationDef(k));
// den allmänna platsen: det som står inne i ett av byns hus som p får bygga i (ett företags hus är företagets och tar inte emot
// byns stationer, iVagen), det som står i utkanten där, och resten ute nära byn
const allmanPlats = (s: State, k: string, p?: Person) => { const d = stationDef(k); return d?.utkant ? somUtanLager(() => siteUte(s, k, sokUtkant, 'utkant:' + k)) : d?.inne ? siteInne(s, k, undefined, h => farBygga(s, h, p) && h?.fn !== 'naringshus') : somUtanLager(() => siteUte(s, k)); };
// stationen står inne efter den allmänna platsen: en rad utan fältet plats
export const allmanInne = (k: string) => { const d = stationDef(k); return !!d?.inne && !d.plats; };
// trons möbler (steg 10.3.19): i rummet i trons hus, för den troende p
function siteTro(s: State, k: string, p?: Person) {
  const tr = p && troOf(s, p.tro), r = tr && troshusRum(s, tr);
  return r ? siteInne(s, k, r) : undefined;
}
// i byns utkant (latrinen och slaktbänken), en gång i timmen och när något byggs (som siteUte): lediga rutor på gräs, sand eller i glesare skog, högst u.till rutor från byn (lägret
// och husen, utanforByn), helst u.avst och aldrig närmare än utkantMin, och för latrinen, när byn lärt sig
// det (s.hygien), långt från vattnet. Avståndet räknas från stationens närmaste ruta
// träden på platsen fälls som en del av bygget (steg 8.1.14), men utan en yxa i byn kan ingen fälla dem: då är en ruta med träd ingen plats
const kanFallas = (s: State) => nTools(s, 'yxa') > 0;
function sokUtkant(s: State, k: string) {
  const u = stationDef(k)!.utkant!, m = getMap(s.seed), g = groundOf(s), upp = upptagna(s);
  // sökområdet: byns område och u.till rutor runt
  const { x0, y0, x1, y1 } = omrade(s), R = Math.ceil(u.till) + 1;
  const falt = u.faltNara ? faltOf(s).flatMap(faltRutor) : [], faltAv = (x: number, y: number) => Math.min(...falt.map(i => Math.hypot(i % W - x, Math.floor(i / W) - y)));
  const yxa = kanFallas(s);
  let best: { x: number; y: number; rot?: 1 } | undefined, bs = Infinity;
  // varje ruta prövas en gång per sökning, inte en gång för varje plats den ingår i: avståndet från byn om marken duger, annars NaN,
  // och om den är ledig. Det som står runt om sparas på samma sätt (friRunt). Inget i byn ändras under sökningen
  const utMinne = new Map<number, number>(), ledigMinne = new Map<number, boolean>(), runtMinne = new Map<number, boolean>();
  const dragVid = u.drag ? dragSok(s, { x0: x0 - R, y0: y0 - R, x1: x1 + R, y1: y1 + R }) : undefined; // bikupan: draget på varje plats, räknat en gång för sökningen
  const ut = (x: number, y: number) => {
    const i = y * W + x;
    let v = utMinne.get(i);
    if (v === undefined) { const t = m.tiles[i]; utMinne.set(i, v = t !== T.Gras && t !== T.Sand && t !== T.Skog || (u.tradFri || !yxa) && g.trees[i] >= FOREST ? NaN : utanforByn(s, x, y)); }
    return v;
  };
  const arLedig = (x: number, y: number) => { const i = y * W + x; let v = ledigMinne.get(i); if (v === undefined) ledigMinne.set(i, v = ledig(s, x, y, upp)); return v; };
  for (const rot of (stationDef(k)!.w === stationDef(k)!.h ? [0] : [0, 1]) as (0 | 1)[]) {
    const { w, h } = storlek(k, rot);
    for (let y = Math.max(0, y0 - R); y <= Math.min(H - h, y1 + R); y++) for (let x = Math.max(0, x0 - R); x <= Math.min(W - w, x1 + R); x++) {
      let d = Infinity;
      for (let j = 0; j < w * h; j++) d = Math.min(d, ut(x + j % w, y + Math.floor(j / w))); // NaN om marken inte duger
      if (!(d >= STATION.utkantMin) || d > u.till || !falt.length && !dragVid && u.falt && d < u.avst) continue;
      // poängen, lägst bäst, före det som är dyrare att pröva: en plats som inte blir bäst behöver inte prövas
      // komposten (steg 10.2.93): så nära ett fält som möjligt, så att den som bär ut komposten går kort. Bikupan: där draget är
      // störst, och av två lika den närmare (steg 10.10.16). Latrinen: lika långt från byn som fälten (steg 4.5.4.5), räknat från byns område (steg 6.2.4)
      const grund = falt.length ? faltAv(x, y) : dragVid ? -dragVid(x, y) + d * 1e-4 : Math.abs(d - (u.falt ? Math.min(u.till, STATION.latrinMal) : u.avst));
      if (grund + rot * STATION.vriden >= bs) continue;
      const rutor = rutorAv(x, y, w, h);
      if (!rutor.every(q => arLedig(q.x, q.y)) || !friRunt(s, rutor, false, runtMinne) || arbetar(stationDef(k)) && (!framStar(s, x, y, w, h) || Array.from({ length: w }, (_, i) => g.trees[(y + h) * W + x + i] >= FOREST).some(Boolean))) continue;
      const vatten = !dragVid && u.vatten && s.hygien ? s.hygien * STATION.latrinVattenPoang * Math.max(0, STATION.latrinVatten - tillVatten(s, x, y, STATION.latrinVatten)) : 0;
      const sc = grund + vatten + rot * STATION.vriden;
      if (sc < bs) { bs = sc; best = rot ? { x, y, rot } : { x, y }; }
    }
  }
  return best;
}
// brasan (steg 2.9.1): en ledig ruta ute (inte i ett hus) nära mitten av sovplatserna den är till för (brasaMal i brasor.ts),
// helst brasaFran rutor därifrån, så att den inte står i dörren
function siteBrasa(s: State) {
  const mal = brasaMal(s);
  if (!mal) return undefined;
  const R = STATION.brasaSok, cx = Math.floor(mal.x), cy = Math.floor(mal.y);
  const eld = eldRutor(s); // inte på en ruta där en eld redan står (steg 12.1.194)
  const g = groundOf(s), yxa = kanFallas(s);
  let best: { x: number; y: number; rot?: 1 } | undefined, bs = Infinity;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const x = cx + dx, y = cy + dy, d = Math.hypot(x + 0.5 - mal.x, y + 0.5 - mal.y);
    if (d > R || x < 1 || y < 1 || x >= W - 1 || y >= H - 1 || eld.has(y * W + x) || !yxa && g.trees[y * W + x] >= FOREST || roomAt(s, x, y) || !ledig(s, x, y) || !friRunt(s, [{ x, y }])) continue;
    const sc = Math.abs(d - STATION.brasaFran);
    if (sc < bs) { bs = sc; best = { x, y }; }
  }
  return best;
}
// hur långt det är från rutan (x, y) till närmaste vatten, högst max rutor
function tillVatten(s: State, x: number, y: number, max: number) {
  const tiles = getMap(s.seed).tiles;
  let bd = max;
  for (let dy = -max; dy <= max; dy++) for (let dx = -max; dx <= max; dx++) {
    const xx = x + dx, yy = y + dy;
    if (xx >= 0 && yy >= 0 && xx < W && yy < H && tiles[yy * W + xx] === T.Vatten) bd = Math.min(bd, Math.hypot(dx, dy));
  }
  return bd;
}
// över elden (grillen): rutan till vänster om elden, så att elden står i mitten. Där ligger aldrig något (usable i lager.ts)
function siteEld(s: State) {
  const f = eldPlats(s);
  return [-1, 0, 1].some(i => stationAt(s, f.x + i, f.y)) ? undefined : { x: f.x - 1, y: f.y, rot: undefined };
}
// rutorna i rektangeln med hörnet (x, y) och måtten w×h
const rutorAv = (x: number, y: number, w: number, h: number) => Array.from({ length: w * h }, (_, i) => ({ x: x + i % w, y: y + Math.floor(i / w) }));
// väggbitarna rakt bredvid en möbel med hörnet x, y och storleken w × h (inte hörnen), i en fast ordning
function runtOm(s: State, x: number, y: number, w: number, h: number, f: (k: string | undefined) => void) {
  for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) if ((i === -1 || i === w) !== (j === -1 || j === h)) f(bitAt(s, x + i, y + j)?.k);
}

// står rutorna i en gång mellan husen (en vägg på båda sidor, högst gangSok rutor bort), så är gången minst gangMin bred,
// och de står mot den ena väggen med minst gangMin - 1 rutor fritt mot den andra, så att gången är fri (steg 4.5.4.5)
export function gangFri(s: State, rutor: { x: number; y: number }[]) {
  const g = gridOf(s), x0 = Math.min(...rutor.map(q => q.x)), x1 = Math.max(...rutor.map(q => q.x)), y0 = Math.min(...rutor.map(q => q.y)), y1 = Math.max(...rutor.map(q => q.y));
  const vagg = (x: number, y: number) => inMap(x, y) && g.at.has(y * W + x);
  // fritt från kanten (a) i riktningen d tills en vägg, eller undefined om ingen vägg finns inom gangSok
  const fritt = (ax: number, ay: number, dx: number, dy: number) => { for (let k = 0; k < STATION.gangSok; k++) if (vagg(ax + dx * (k + 1), ay + dy * (k + 1))) return k; return undefined; };
  const ok = (a?: number, b?: number) => a === undefined || b === undefined || a + b + 1 >= STATION.gangMin && Math.min(a, b) === 0 && Math.max(a, b) >= STATION.gangMin - 1;
  for (let y = y0; y <= y1; y++) if (!ok(fritt(x0, y, -1, 0), fritt(x1, y, 1, 0))) return false;
  for (let x = x0; x <= x1; x++) if (!ok(fritt(x, y0, 0, -1), fritt(x, y1, 0, 1))) return false;
  return true;
}
// ute: alla rutorna den tar är lediga, ingenting utom ett hus står inpå (friRunt), helst mot en vägg. Avståndet räknas från stationens mitt
// Platsen räknas en gång i timmen per slag (steg 6.2.21) och när något byggs eller området ändras; ligger något på den
// sedan dess (en stack, ett redskap), söks den om. Alla som undrar om stationen går att bygga (kanBygga, för varje person
// i valet) får samma svar utan att söka
const uteCache = fragMinne<{ key: string; m: Map<string, { x: number; y: number; rot?: 1 } | undefined> }>();
// (platsen i byns utkant, sokUtkant, sparas på samma sätt)
function siteUte(s: State, k: string, sok: (s: State, k: string) => { x: number; y: number; rot?: 1 } | undefined = sokUte, q = k) {
  const key = `${Math.floor(s.now / HOUR)}:${s.byggV ?? 0}:${omrade(s).key}`;
  let c = uteCache.get(s);
  if (c?.key !== key) uteCache.set(s, c = { key, m: new Map() });
  if (c.m.has(q)) {
    const at = c.m.get(q);
    if (!at) return at;
    const { w, h } = storlek(k, at.rot ?? 0);
    if (rutorAv(at.x, at.y, w, h).every(q => ledig(s, q.x, q.y))) return at;
  }
  const at = medFragor(s, () => sok(s, k)); // sökningen ändrar inget i byn
  c.m.set(q, at);
  return at;
}
// får en station av sorten k stå ute med hörnet på (x, y)? Svaret är hur många väggrutor den står mot, eller undefined om den inte får
// stå där. Platsen för en ny station (sokUte) och den som växer (vaxStationer) frågar samma funktion. upp = upptagna(s)
function staUte(s: State, k: string, upp: Set<number>) {
  // ledig för en ruta beror bara på rutan under sökningen: den sparas första gången den frågas (steg 9.1.6)
  const ledigt = new Map<number, boolean>(), lediga = (x: number, y: number) => {
    if (!inMap(x, y)) return ledig(s, x, y, upp);
    let v = ledigt.get(y * W + x);
    if (v === undefined) ledigt.set(y * W + x, v = ledig(s, x, y, upp));
    return v;
  };
  // rutorna med en hög utanför lagret, räknade en gång när de först frågas (förut gicks alla stackar igenom för varje ruta som prövades)
  const runtMinne = new Map<number, boolean>(); // det som står på rutorna runt om (friRunt)
  let hogar: Set<number> | undefined;
  const hogUte = () => {
    if (!hogar) { hogar = new Set(); for (const q of s.stackar ?? []) if (Number.isInteger(q.x) && Number.isInteger(q.y) && !iLagret(s, q.x, q.y)) hogar.add(q.y * W + q.x); }
    return hogar;
  };
  return (x: number, y: number, rot?: unknown): number | undefined => {
    const { w, h } = storlek(k, rot);
    let fri = true;
    for (let j = 0; j < h && fri; j++) for (let i = 0; i < w && fri; i++) fri = lediga(x + i, y + j);
    if (fri && stationDef(k)?.platser) fri = bordPlatser({ k, x, y, rot }).every(q => lediga(q.x, q.y)); // stubbarna runt bordet
    const rutor = fri ? [...rutorAv(x, y, w, h), ...(stationDef(k)?.platser ? bordPlatser({ k, x, y, rot }) : [])] : []; // stationens rutor och bordets platser, en gång för båda frågorna
    if (fri) fri = friRunt(s, rutor, true, runtMinne); // plats för en stig runt (steg 2.10.8)
    for (let i = 0; i < w && fri; i++) fri = !gridOf(s).at.has((y + h) * W + x + i) && !stationAt(s, x + i, y + h) && !hogUte().has((y + h) * W + x + i); // man står framför den, inte i en vägg, en annan station eller på en hög
    if (fri) fri = gangFri(s, rutor);
    if (fri && arbetar(stationDef(k))) fri = framStar(s, x, y, w, h); // och inte i vattnet (steg 4.5.4.3)
    if (!fri) return undefined;
    // helst mot en vägg, men inte vid en öppning där man går in (Björn efter v101)
    let vagg = 0;
    runtOm(s, x, y, w, h, k => { if (k === 'vagg') vagg++; else if (k === 'oppning') fri = false; });
    return fri ? vagg : undefined;
  };
}
// Platsen är den som gör mest nytta (steg 16.3.636): kortast väg till det arbetet hämtar och lämnar (nara i raden) och gärna intill en
// station av samma slag. Avståndet till byns mitt och kant räknas inte; kanten är bara gränsen för det som hör ihop med byn
function sokUte(s: State, k: string) {
  const o = omrade(s), upp = upptagna(s);
  const g = groundOf(s), yxa = kanFallas(s);
  const far = staUte(s, k, upp), d = stationDef(k), mal = (d?.nara ?? []).map(n => naraRutor(s, n));
  if (d?.naraEld) mal.push(eldRutorna(s));
  const lika = stationerOf(s).filter(t => t.k === k && !t.inne).map(t => ({ x: t.x, y: t.y, ...storlekAv(t) }));
  let best: { x: number; y: number; rot?: 1 } | undefined, bs = Infinity;
  for (const rot of [0, 1] as const) {
    const { w, h } = storlek(k, rot), R = STATION.uteTill + Math.max(w, h);
    if (rot && w === h && !stationDef(k)?.platser) continue;
    for (let y = o.y0 - R; y <= o.y1 + R; y++) for (let x = o.x0 - R; x <= o.x1 + R; x++) {
      const q = { x, y, w, h };
      let sc0 = rot * STATION.vriden;
      for (const m of mal) sc0 += Math.min(...m.map(z => tillMal(q, z))) / mal.length;
      if (lika.length) sc0 += STATION.likaVikt * Math.min(STATION.likaMax, ...lika.map(z => tillMal(q, z)));
      if (sc0 - 2 * (w + h) * STATION.uteVagg >= bs) continue;
      let mot = 0; runtOm(s, x, y, w, h, b => { if (b === 'vagg') mot++; });
      let sc = sc0 - mot * STATION.uteVagg;
      if (sc < bs && d?.husRunt !== undefined && !husetFarPlats(s, x - d.husRunt - 1, y - d.husRunt - 1, w + 2 * d.husRunt + 2, h + 2 * d.husRunt + 2, k)) sc += STATION.utanHus;
      if (sc < bs && rutorAv(x, y, w, h).some(r => inMap(r.x, r.y) && utanforByn(s, r.x, r.y) <= STATION.uteTill) && (yxa || rutorAv(x, y, w, h).every(r => !(g.trees[r.y * W + r.x] >= FOREST))) && far(x, y, rot) !== undefined) { bs = sc; best = rot ? { x, y, rot } : { x, y }; }
    }
  }
  return best;
}
// får ett hus med ytterväggarna i kanten av (x, y, w×h) plats runt det som står inuti? Marken är fri från vatten, sten, byggen, fält och
// slåtterängar, och väggarna står inte på ett stråk, en station, en lagerplats eller en hög. Frågas av den som ställer stationen (sokUte) och
// av den som bygger huset (omkringA i byggplan.ts). lika = en station av det slaget får stå i kanten: huset växer runt båda
export function husetFarPlats(s: State, x: number, y: number, w: number, h: number, lika?: string) {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
    if (!inMap(xx, yy)) return false;
    const i = yy * W + xx, t = getMap(s.seed).tiles[i];
    if (t === T.Vatten || t === T.Sten || gridOf(s).at.has(i) || faltAt(s, xx, yy) || angAt(s, xx, yy)) return false;
    if (xx !== x && yy !== y && xx !== x + w - 1 && yy !== y + h - 1) continue;
    const st = stationRutor(s).at.get(i);
    if (paStrak(s, xx, yy) || st && st.k !== lika || zonesOf(s).some(z => xx >= z.x && xx < z.x + z.w && yy >= z.y && yy < z.y + z.h) || (s.stackar ?? []).some(q => q.x === xx && q.y === yy)) return false;
  }
  return true;
}
const eldRutorna = (s: State): Rekt[] => eldensRutor(s.fire, eldPlats(s)).map(q => ({ ...q, w: 1, h: 1 }));
// det arbetet går till: byns lagerplatser av sorten, annars de utan sort (de tar emot allt), annars lägerelden. Stationernas egna hyllor
// och familjernas förrådsrum räknas inte: de är inte byns
function naraRutor(s: State, n: LagerSort): Rekt[] {
  const byns = zonesOf(s).filter(z => !z.bara && z.stn === undefined && z.ag === undefined), sort = byns.filter(z => z.slag === n);
  const z = sort.length ? sort : byns.filter(z => !z.slag);
  return z.length ? z : eldRutorna(s);
}
// så långt är det från stationens mitt till kanten av det den ska ligga nära. Står den på lagret flyttas lagret undan, så dit är det lagrets längsta sida
function tillMal(q: Rekt, z: Rekt) {
  if (q.x < z.x + z.w && z.x < q.x + q.w && q.y < z.y + z.h && z.y < q.y + q.h) return Math.max(z.w, z.h);
  const x = q.x + q.w / 2, y = q.y + q.h / 2;
  return Math.hypot(Math.max(z.x - x, 0, x - z.x - z.w), Math.max(z.y - y, 0, y - z.y - z.h));
}
// inne: en golvruta i rummet där ingen station står, inget ligger och som inte är en lagerplats
// står en eld eller en härd (två gånger två rutor) på rutan?
const eldPa = (s: State, x: number, y: number) => (s.eldar ?? []).some(f => eldensRutor(f).some(q => q.x === x && q.y === y));
// rutorna som en station är på väg att bäras till (t.flytt, steg 16.1.160): de är inte lediga för en annan. Räknas om när
// klockan går eller ett mål sätts eller tas bort (malV)
let malV = 0;
const MALRUTOR = fragMinne<{ k: string; r: Set<number> }>();
function malRutor(s: State) {
  const k = `${s.now}:${malV}`, c = MALRUTOR.get(s);
  if (c?.k === k) return c.r;
  const r = new Set<number>();
  for (const t of s.stationer ?? []) if (t.flytt) { const { w, h } = storlek(t.k, t.flytt.rot); for (const q of rutorAv(t.flytt.x, t.flytt.y, w, h)) r.add(q.y * W + q.x); }
  MALRUTOR.set(s, { k, r });
  return r;
}
function golvFri(s: State, rum: Set<number>, x: number, y: number) {
  const i = y * W + x;
  return rum.has(i) && !stationRutor(s).at.has(i) && !malRutor(s).has(i) && !stationRutor(s).sitt.has(i) && !zonesOf(s).some(z => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h)
    && !(s.stackar ?? []).some(a => a.x === x && a.y === y) && !tingOf(s).some(q => q.x === x && q.y === y && q.hos === undefined && q.lass === undefined)
    && !eldPa(s, x, y); // inte på en eld eller härd
}
// en golvruta där en möbel kan ställas (mattan stänger inte, steg 10.7.6)
export const golvLedigt = (s: State, rum: Rum, x: number, y: number) => golvFri(s, new Set(rum.tiles), x, y);
// står något på rutorna (x, y, w×h) i ett hus ingång: rutan innanför en öppning (steg 3.10.1)? Öppningen själv är inget golv
const iIngang = (s: State, x: number, y: number, w: number, h: number) => rutorAv(x, y, w, h).some(q => GRANNAR4.some(([dx, dy]) => bitAt(s, q.x + dx, q.y + dy)?.k === 'oppning'));
// fritt golv i husen (steg 12.1.36): ett hus ska gå att gå in i och röra sig i. Rutan innanför en öppning hålls fri, och allt
// fritt golv i rummet (också platserna där man står, sitter eller sover, som är golv) nås från öppningen när sakerna står där,
// och varje sak och eld i rummet har en nådd ruta rakt bredvid sig. ny = rutorna som en ny sak skulle ta. Mattan ligger som ett
// golv och tar ingen ruta. Ett rum utan öppning (ett hus vars dörr rasat) prövas inte
export function golvNas(s: State, r: Rum, ny: readonly number[] = []) {
  const at = stationRutor(s).at, eld = new Map<number, number>();
  for (const [n, f] of (s.eldar ?? []).entries()) for (const q of eldensRutor(f)) eld.set(q.y * W + q.x, -1 - n);
  // vad som står på rutan: stationens id, en eld (under noll), den nya saken (NaN) eller inget
  const pa = (i: number): number | undefined => ny.includes(i) ? NaN : at.get(i)?.id ?? eld.get(i);
  const ingang = r.tiles.filter(i => GRANNAR4.some(([dx, dy]) => bitAt(s, i % W + dx, Math.floor(i / W) + dy)?.k === 'oppning'));
  if (!ingang.length) return true;
  if (ingang.some(i => { const v = pa(i); return v !== undefined && !(v < 0); })) return false; // en eld i ingången flyttas inte här
  const fria = ingang.filter(i => pa(i) === undefined), rum = new Set(r.tiles), sedd = new Set(fria), ko = [...fria];
  for (let k = 0; k < ko.length; k++) for (const [dx, dy] of GRANNAR4) {
    const j = ko[k] + dy * W + dx;
    if (rum.has(j) && !sedd.has(j) && pa(j) === undefined && Math.abs((j % W) - (ko[k] % W)) <= 1) { sedd.add(j); ko.push(j); }
  }
  const natt = new Set<number>(), saker = new Set<number>(); // sakerna (Object.is skiljer NaN från de andra) som har en nådd ruta bredvid
  for (const i of r.tiles) {
    const v = pa(i);
    if (v === undefined) { if (!sedd.has(i)) return false; continue; }
    const id = Number.isNaN(v) ? Infinity : v;
    saker.add(id);
    if (GRANNAR4.some(([dx, dy]) => sedd.has(i + dy * W + dx))) natt.add(id);
  }
  return natt.size === saker.size;
}
// inne: i ett färdigt hus (en möbel man sover i bara där man sover, det andra inte i ett förrådshus), på lediga golvrutor med
// golv framför sig, och bara om den inte tar en sovplats som någon behöver. Helst mot en vägg och inte vid öppningen, och en
// bädd aldrig i ingången. bara = bara i det rummet, far = bara i de husen (ingen bygger i någon annans hus, steg 3.10.2)
// får en station av slaget d stå i rummet r i huset hus (steg 16.1.160)? En bädd bara där folk sover (och i nattlogiet,
// steg 14.1.12, när naring), inget annat än förvaringen i ett lagerrum, och trons möbler bara i trons hus och inget annat
// där (steg 10.3.19)
export function rumPassar(s: State, d: StationDef, r: Rum, hus: Hus, naring = false) {
  if (!hus.klar || (hus.tro !== undefined && hus.fn !== 'naringshus') !== !!d.tro) return false;
  const fn = rumFnOf(s, r);
  return d.sover ? !!fn.sover || naring && hus.fn === 'naringshus' : !fn.lager;
}
export function siteInne(s: State, k: string, bara?: Rum, far?: (h: Hus) => boolean) {
  const d = stationDef(k)!, g = gridOf(s);
  let best: { x: number; y: number; rot?: 1; inne: 1 } | undefined, bs = Infinity;
  for (const r of g.rooms) {
    const hus = husById(s, r.hus);
    if (!hus || !r.tiles.length || bara && r !== bara || far && !far(hus) || !rumPassar(s, d, r, hus, !!bara)) continue;
    const fn = rumFnOf(s, r);
    const rum = new Set(r.tiles), kvar = d.sover ? Infinity : sovKvar(s, r, d.vagga ? 1 : 0), bonus = (!d.sover && !fn.sover ? -STATION.samling : 0) - (d.kok && rumTaggar(s, r).has('kok') ? STATION.kokSamla : 0); // köket samlar sina stationer (steg 10.2.92)
    for (const rot of [0, 1] as const) {
      const { w, h } = storlek(k, rot), tar = w * h; // allt som ställs in tar golv, utom bädden, som är en sovplats (steg 16.3.643)
      if (rot && w === h) continue; // lika bred som djup: vriden ger samma rutor med sämre poäng
      if (tar > kvar) continue;
      for (const i0 of r.tiles) {
        const x = i0 % W, y = (i0 - x) / W;
        let fri = true, sc = rot * STATION.vriden + bonus;
        for (let j = 0; j < h && fri; j++) for (let i = 0; i < w && fri; i++) fri = golvFri(s, rum, x + i, y + j);
        if (arbetar(d)) for (let i = 0; i < w && fri; i++) fri = rum.has((y + h) * W + x + i) && !stationRutor(s).at.has((y + h) * W + x + i); // golvet framför, där man står och arbetar (framfor); det andra nås från golvet (golvNas)
        if (!fri || iIngang(s, x, y, w, h)) continue; // ingenting i ingången (steg 3.10.1 och 12.1.36)
        runtOm(s, x, y, w, h, k => { if (k === 'vagg') sc -= STATION.badd; else if (k === 'oppning') sc += STATION.dorr; });
        if (sc < bs && golvNas(s, r, rutorAv(x, y, w, h).map(q => q.y * W + q.x))) { bs = sc; best = rot ? { x, y, rot, inne: 1 } : { x, y, inne: 1 }; } // och golvet nås från dörren (steg 12.1.36)
      }
    }
    if (bara && !best && fn.sover && !d.sover) nekade?.push({ hus: hus.id, saknas: Math.max(1, d.w * d.h - kvar) });
  }
  return best;
}
// sovrummen som inte rymde det som skulle stå just där, och hur många golvrutor som saknas (steg 16.3.643): siteInne skriver upp
// dem medan mobelUtanPlats frågar
let nekade: { hus: number; saknas: number }[] | undefined;
// ---------- förvaringen (steg 2.3.6) ----------
// Hyllan, kistan och redskapsstället står i en lagerplats, på en ruta där något redan ligger: hyllan och kistan på en full
// hög (som då får plats för fler högar av samma slag), stället på ett redskap (som då kan stå bredvid fler). Bara inomhus,
// i en lagerplats under tak (förrådshuset, steg 2.10.18), och där i lagret med högst prioritet. Kistan är för privata saker
// och byggs inte i byns lager (privat). Möbler som redan står ute får stå kvar. De går inte att gå igenom, så de står bara där alla andra rutor i lagerplatsen och
// alla möbler i den fortfarande nås från en ruta bredvid (nas). Det byn vill ha (forvarBrist, projekt.ts) räknas på det som
// ligger på golvet i lagren: fulla högar för hyllan och kistan, redskap för stället
export const forvarAt = (s: State, x: number, y: number) => { const t = stationAt(s, x, y); return t && isKlar(t) ? stationDef(t.k)?.forvar : undefined; };
// det som ligger på golvet i en lagerplats (inte i en möbel) och som en möbel av sorten k är till för
function golvet(s: State, k: string, alla = false) {
  const f = stationDef(k)?.forvar, ut: { x: number; y: number; z: Zone; full: boolean }[] = [];
  if (!f || f.privat) return ut;
  for (const a of pilesInne(s)) {
    const z = zonesOf(s)[a.zone];
    if (!z || z.hus === undefined || stationAt(s, a.x, a.y)) continue; // bara inomhus (steg 2.10.18)
    const full = a.n >= a.max - 1e-9;
    // alla = också högar som inte är fulla (när golvet börjar bli fullt, steg 4.5.4.6)
    if (f.redskap ? isTool(a.k) && (!f.bara || f.bara.includes(a.k)) : !isTool(a.k) && (full || alla) && (!f.tak || SAKER[a.k]?.haller !== undefined || (SAKER[a.k]?.slits ?? 0) > 0)) ut.push({ x: a.x, y: a.y, z, full });
  }
  return ut;
}
// hur stor del av golvet i lagren inomhus som har högar eller möbler på sig (0 till 1, steg 4.5.4.6)
export function golvAndel(s: State) {
  const g = groundOf(s), upptagen = new Set<number>();
  for (const a of pilesInne(s)) upptagen.add(a.y * W + a.x);
  let n = 0, u = 0;
  for (const z of zonesOf(s)) {
    if (z.hus === undefined) continue;
    for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) {
      const i = y * W + x;
      if (!inZone(z, x, y) || g.solid?.[i]) continue;
      n++; if (upptagen.has(i) || stationAt(s, x, y)) u++;
    }
  }
  return n ? u / n : 0;
}
const golvFullt = (s: State) => Math.min(1, Math.max(0, (golvAndel(s) - STATION.forvarAndel) / (STATION.forvarAndelFull - STATION.forvarAndel)));
// hur mycket byn vill ha en möbel av sorten k (0 till 1)
// (kistan: 1 så länge någon vill ha en, villKista)
// (hyllan också när golvet i förrådshusen börjar bli fullt, inte först när högarna är fulla, steg 4.5.4.6)
// byggplanens hylla (steg B.37), så länge ingen hylla redan påbörjats på rutan: då är planen genomförd
const hyllPlanFri = (s: State) => s.hyllPlan && !stationAt(s, s.hyllPlan.x, s.hyllPlan.y) ? s.hyllPlan : undefined;
export const forvarBrist = (s: State, k: string, utanEgen = false) => { // utanEgen: bara byns brist, utan dem som vill ha en egen (byBrist i forradsmal.ts)
  const f = stationDef(k)?.forvar;
  if (!f) return 0;
  if (f.privat) return utanEgen ? 0 : +living(s).some(p => villKista(s, p));
  if (k === 'hylla' && hyllPlanFri(s)) return 1; // byggplanen har valt en hylla (steg B.37)
  const vill = mobelLager(s, k), utan = vill.filter(z => mobelRuta(s, z.x, z.y)).length; // utan möbel, och en kan stå där
  const fulla = Math.min(1, golvet(s, k).length / (f.redskap ? STATION.forvarLosa : STATION.forvarFulla));
  const golv = f.redskap || !golvet(s, k, true).length ? fulla : Math.max(fulla, golvFullt(s));
  return vill.length ? Math.max(golv, utan / vill.length) : golv; // lagerplatserna som vill ha möbeln (verkstadens hyllor, steg 16.3.175)
};
// lagerplatserna som vill ha en möbel av sorten k på sin ruta (Zone.mobel: verkstadens hylla, steg 16.3.175) och tar emot något
const mobelLager = (s: State, k: string) => zonesOf(s).filter(z => z.mobel === k && !!z.bara?.length);
// ---------- kistan i sovrummet (steg 2.10.18) ----------
// Den som sover inne och har minst kistaVill egna redskap och kläder som ingen använder bygger en kista åt sig själv, i
// rummet där hen sover. Där ligger det egna som ingen använder (vid, som kniven vid slaktbänken), så många som kistan rymmer,
// och dit läggs det tillbaka när det använts. Kistan står inne som de andra möblerna och går att gå förbi
// p:s kista, färdig eller halvbyggd
export const kistaOf = (s: State, p: Person) => stationerOf(s).find(t => t.ag === p.id && !!stationDef(t.k)?.forvar?.privat);
// p:s egna redskap och kläder som ingen använder: de ligger i lagret, på marken eller i kistan
// Också det någon i p:s familj (isFamily) äger, om hen inte har en egen kista (steg 16.1.174)
const egnaLediga = (s: State, p: Person, fam = false) => tingOf(s).filter(t => (t.agare === p.id || fam && famUtanKista(s, p, t.agare)) && isTool(t.k) && !t.halv && t.hos === undefined && t.krok === undefined && t.lass === undefined && t.bar === undefined);
// p vill ha en kista: hen sover inne, har ingen och har minst kistaVill egna saker som ingen använder
const famUtanKista = (s: State, p: Person, o: number) => { const q = o === p.id ? undefined : byId(s, o); return !!q && alive(q) && isFamily(p, q) && !kistaOf(s, q); };
// högarna i byns lager som p:s familj äger helt (steg 16.1.174): de vill också hem till en kista
const minFamilj = (s: State, p: Person, ag: Record<number, number>) => { for (const o in ag) { const q = +o === p.id ? p : byId(s, +o); return !!q && (q === p || isFamily(p, q)); } return false; };
const familjensHogar = (s: State, p: Person) => stacksOf(s).filter(a => a.n >= 1 && a.ag && minFamilj(s, p, a.ag) && isStored(s, a.x, a.y) && !forvarAt(s, a.x, a.y) && agarFamilj(s, a.ag, a.n)?.includes(p)).length;
export const villKista = (s: State, p: Person) => !kistaOf(s, p) && bedTile(s, p) !== undefined && (egnaLediga(s, p).length >= STATION.kistaVill || familjensHogar(s, p) >= STATION.kistaVill && !living(s).some(q => q !== p && isFamily(p, q) && kistaOf(s, q))); // familjens högar: en kista i familjen räcker
// ---------- pyntet (steg 4.3.4, pynt.ts) ----------
// p:s pynt, färdigt eller halvbyggt. Lusten efter ett pynt till avtar med varje pynt man redan har (STATION.pyntAvtar, steg 10.2.43)
export const PYNT_LIST = STATION_LIST.filter(k => (STATIONER[k] as StationDef).pynt);
// en lerkruka som står i rummet där p sover är också pynt (steg 9.4.12): pyntet räknas på tingen i rummet, inte bara på möblerna
export const krukaHemma = (s: State, p: Person) => { const rum = sovrum(s, p); return rum ? tingOf(s).find(t => t.k.startsWith('lerkruka_') && t.agare === p.id && t.ler === undefined && ingenHar(t) && t.x !== undefined && roomAt(s, t.x, t.y!) === rum) : undefined; };
export const pyntOf = (s: State, p: Person) => stationerOf(s).find(t => t.ag === p.id && !!stationDef(t.k)?.pynt) ?? krukaHemma(s, p);
// hur många pynt p har (möblerna och krukan hemma), och om ett av dem är halvbyggt
const pyntAntal = (s: State, p: Person) => stationerOf(s).filter(t => t.ag === p.id && !!stationDef(t.k)?.pynt).length + (krukaHemma(s, p) ? 1 : 0);
const halvPynt = (s: State, p: Person) => stationerOf(s).some(t => t.ag === p.id && !!stationDef(t.k)?.pynt && !isKlar(t));
// lusten efter ett pynt till: 1 för den som inget har, och STATION.pyntAvtar gånger mindre för varje pynt hen redan har
export const pyntLust = (s: State, p: Person) => STATION.pyntAvtar ** pyntAntal(s, p);
// p vill ha pyntet k: hen är vuxen, sover inne och bygger inte redan ett; pyntet är alltid fint (steg 16.3.1). En matta (steg 16.3.3):
// den vuxna väver den storlek och det tyg hen väljer till rummet som saknar den mest; mattan är rummets och ingens egen
export const villPynt = (s: State, p: Person, k: string) => ageOf(p, s.now) >= ALDER.vuxen && (stationDef(k)?.golv ? mattaVal(s, p) === k : !halvPynt(s, p) && bedTile(s, p) !== undefined);
// rummet p väver en matta till: det egna företagets, när kunderna väntat sig ett finare (steg 14.1.9, konkurrens.ts), annars det rum
// i ett färdigt hus där p får bygga (familjens och byns hus) som är mest enklare än de som är där väntat sig (finBrist, steg 16.3.2)
// gånger hur mycket det angår p (rumAngar), utan en halvvävd matta och med plats för en
const halvMattaI = (s: State, r: Rum) => { const set = new Set(r.tiles); return stationerOf(s).some(t => !isKlar(t) && !!stationDef(t.k)?.golv && stationIRum(t, set)); };
const mattaRumCache = fragMinne<{ now: number; v: number; m: Map<number, Rum | undefined> }>();
export function mattaRum(s: State, p: Person): Rum | undefined {
  const f = foretagBord.finare(s, p)?.r;
  if (f) return f;
  let c = mattaRumCache.get(s);
  if (!c || c.now !== s.now || c.v !== (s.byggV ?? 0)) { c = { now: s.now, v: s.byggV ?? 0, m: new Map() }; mattaRumCache.set(s, c); }
  if (c.m.has(p.id)) return c.m.get(p.id);
  let bast: Rum | undefined, bs = 0;
  for (const r of gridOf(s).rooms) {
    const b = finBrist(s, r);
    if (b <= 0 || !r.tiles.length) continue;
    const h = husById(s, r.hus), sc = b * rumAngar(s, p, r);
    if (sc <= bs || !h?.klar || !farBygga(s, h, p) || halvMattaI(s, r) || !MATTA_LIST.some(k => siteMatta(s, mattaId(k, 'lintyg'), r))) continue;
    bs = sc; bast = r;
  }
  c.m.set(p.id, bast);
  return bast;
}
// lusten efter en matta: kundernas, annars rummets brist på finhet
export const mattaLust = (s: State, p: Person) => { const f = foretagBord.finare(s, p)?.lust; if (f !== undefined) return f; const r = mattaRum(s, p); return r ? finBrist(s, r) : 0; };
// mattan p väver går till ett hus med ägare (familjens egen brist) eller till byns
export const mattaEgen = (s: State, p: Person) => { const r = mattaRum(s, p); return !!r && husById(s, r.hus)?.ag !== undefined; };
// mattan p vill väva (steg 10.7.6): tyget efter vad byn har (lintyg eller ylle, mest först, och annars det som finns att väva av), och
// storleken efter en poäng bland dem som får plats på golvet i rummet där p sover: lusten efter pynt gånger värdet (en stor eller rund
// matta är finare) och p:s smak, mot bristen på tyg gånger hur mycket den tar. Samma svar inom samma ögonblick
// så mycket tyget t byn har eller kan väva: tyget och det som går att väva ur det tygets recept tar (RECEPT), räknat i tyg (steg 16.3.154)
function tygHar(s: State, t: string) {
  const av = Object.entries((RECEPT as Record<string, ReceptRad>)[t]?.av ?? {});
  return amountOf(s, t) + (av.length ? Math.min(...av.map(([m, a]) => amountOf(s, m) / a)) : 0);
}
const mattaCache = fragMinne<{ now: number; v: number; m: Map<number, string | undefined> }>();
export function mattaVal(s: State, p: Person): string | undefined {
  let c = mattaCache.get(s);
  if (!c || c.now !== s.now || c.v !== (s.byggV ?? 0)) { c = { now: s.now, v: s.byggV ?? 0, m: new Map() }; mattaCache.set(s, c); }
  if (c.m.has(p.id)) return c.m.get(p.id);
  const rum = mattaRum(s, p);
  let val: string | undefined;
  if (rum) {
    const tyg = MATTA_TYG_LIST.reduce((b, t) => tygHar(s, t) > tygHar(s, b) ? t : b), lust = mattaLust(s, p);
    const brist = (t: string) => Math.max(0, 1 - amountOf(s, t) / STATION.mattaTygMal);
    let bs = -Infinity;
    MATTA_LIST.forEach((k, i) => {
      const m: MattaDef = MATTOR[k], id = mattaId(k, tyg);
      // bristen räknas ur mattans recept: vad den görs av och hur mycket (steg 16.3.154)
      const kostar = Object.entries(stationDef(id)?.av ?? {}).reduce((n, [t, a]) => n + STATION.mattaTyg * brist(t) * a, 0);
      const sc = lust * (1 + (m.pyntQ ? STATION.mattaFin : 0) + hash3(s.seed, p.id, 60 + i) * STATION.mattaStorlek) - kostar;
      if (sc > bs && siteMatta(s, id, rum)) { bs = sc; val = id; }
    });
  }
  c.m.set(p.id, val);
  return val;
}
// hur mycket de vuxna som sover inne vill ha pyntet k (projektets brist): lusten hos dem som vill ha det, delat med hur många de är
// En matta (steg 16.3.3): den största lusten bland de vuxna som vill väva den till ett rum i byns hus (familjens brist är deras egen)
export function pyntBrist(s: State, k: string) {
  if (stationDef(k)?.golv) return living(s).reduce((m, p) => ageOf(p, s.now) >= ALDER.vuxen && mattaVal(s, p) === k && !mattaEgen(s, p) ? Math.max(m, mattaLust(s, p)) : m, 0);
  const v = living(s).filter(p => ageOf(p, s.now) >= ALDER.vuxen && bedTile(s, p) !== undefined);
  return v.length ? v.reduce((a, p) => a + (villPynt(s, p, k) ? pyntLust(s, p) : 0), 0) / v.length : 0;
}
// rummet där p sover
export const sovrum = (s: State, p: Person) => { const b = bedTile(s, p); return b === undefined ? undefined : roomAt(s, b % W, Math.floor(b / W)); };
// platsen för p:s kista: en ledig golvruta i rummet där hen sover (siteInne)
function siteKista(s: State, k: string, p: Person) { const r = stationDef(k)?.golv ? mattaRum(s, p) : sovrum(s, p); return r && (stationDef(k)?.golv ? siteMatta(s, k, r) : siteInne(s, k, r)); }
// mattan (steg 10.7.6): på golvrutor i rummet där ingen annan matta ligger och ingen eld brinner. Möbler och det som ligger får
// stå på den. Helst mitt i rummet
function siteMatta(s: State, k: string, rum: Rum) {
  const hus = husById(s, rum.hus);
  if (!hus?.klar || !rum.tiles.length) return undefined;
  const set = new Set(rum.tiles), golv = stationRutor(s).golv, mx = rum.tiles.reduce((a, i) => a + i % W, 0) / rum.tiles.length, my = rum.tiles.reduce((a, i) => a + Math.floor(i / W), 0) / rum.tiles.length;
  let best: { x: number; y: number; rot?: 1; inne: 1 } | undefined, bs = Infinity;
  for (const rot of [0, 1] as const) {
    const { w, h } = storlek(k, rot);
    if (rot && w === h) continue;
    for (const i0 of rum.tiles) {
      const x = i0 % W, y = (i0 - x) / W;
      let fri = true;
      for (let j = 0; j < h && fri; j++) for (let i = 0; i < w && fri; i++) { const i1 = (y + j) * W + x + i; fri = set.has(i1) && !golv.has(i1) && !eldPa(s, x + i, y + j); }
      if (!fri) continue;
      const sc = Math.hypot(x + w / 2 - 0.5 - mx, y + h / 2 - 0.5 - my) + rot * STATION.vriden;
      if (sc < bs) { bs = sc; best = rot ? { x, y, rot, inne: 1 } : { x, y, inne: 1 }; }
    }
  }
  return best;
}
// varje timme: en kista (färdig eller halvbyggd) vars ägare är borta tas över av någon som sover i samma rum och inte har en.
// Det som inte är ägarens (hen gav bort det, eller det blev byns) tas ur kistan och läggs i lagret (placeTools), och det egna
// som ingen använder läggs i den färdiga kistan tills den är full
function kistorna(s: State) {
  for (const t of stationerOf(s)) {
    if (t.ag !== undefined && stationDef(t.k)?.pynt) { const o = byId(s, t.ag); if (!o || !alive(o)) { const rum = stationRum(s, t), q = living(s).find(q => !pyntOf(s, q) && sovrum(s, q) === rum); if (q) t.ag = q.id; } continue; } // pyntet tas över som kistan (steg 4.3.4)
    if (t.ag === undefined || !stationDef(t.k)?.forvar?.privat) continue;
    let o = byId(s, t.ag);
    if (!o || !alive(o)) { const rum = stationRum(s, t), q = living(s).find(q => !kistaOf(s, q) && sovrum(s, q) === rum); if (q) t.ag = (o = q).id; }
    for (const k of tingOf(s)) if (k.vid === t.id && k.agare !== t.ag) { k.vid = undefined; if (k.hos === undefined && k.lass === undefined) k.x = k.y = undefined; }
    if (!o || !alive(o) || !isKlar(t)) continue;
    let n = tingOf(s).filter(k => k.vid === t.id).length;
    for (const k of egnaLediga(s, o, true)) {
      if (n >= STATION.kistaTing) break;
      if (k.vid !== undefined || !tingNas(s, k)) continue;
      k.vid = t.id; k.x = t.x; k.y = t.y; n++;
    }
  }
}
// rutorna man når från elden, rakt åt sidorna, utan vatten, väggar och möbler som inte går att gå igenom; med rutan extra
// som ett hinder till och utan hindret på rutan utan. Ger de nådda rutorna och hur många de är
// Sparas tills något byggs (s.byggV) eller antalet stationer ändras, som stationRutor
const naddaCache = new WeakMap<State, { key: string; m: Map<number, { sedd: Uint8Array; n: number }> }>();
function nadda(s: State, extra = -1, utan = -1) {
  const key = `${s.byggV ?? 0}:${stationerOf(s).length}`, k = (extra + 1) * (W * H + 1) + utan + 1;
  let c = naddaCache.get(s);
  if (c?.key !== key) naddaCache.set(s, c = { key, m: new Map() });
  let r = c.m.get(k);
  if (!r) c.m.set(k, r = naddaNu(s, extra, utan));
  return r;
}
let alltIgen = false; // vakten (FRAGEKOLL) räknar från elden i stället för ur det som redan är räknat
function naddaNu(s: State, extra: number, utan: number): { sedd: Uint8Array; n: number } {
  gridOf(s); // väggarna som de är nu
  const g = groundOf(s), hinder = stationRutor(s).hinder, f = eldPlats(s);
  if (extra >= 0 && utan < 0 && !alltIgen) { const r = naddaUtom(nadda(s), extra, f); if (r) return fragaKoll('det som nås med ett hinder till', r, () => { alltIgen = true; try { return naddaNu(s, extra, utan); } finally { alltIgen = false; } }, true); }
  const sedd = new Uint8Array(W * H), ko = new Int32Array(W * H);
  let n = 0;
  const fri = (i: number) => g.tiles[i] !== T.Vatten && !g.solid?.[i] && (!hinder[i] || i === utan) && i !== extra;
  const lagg = (i: number) => { if (fri(i)) { sedd[i] = 1; ko[n++] = i; } };
  if (inMap(f.x, f.y)) lagg(f.y * W + f.x);
  for (const [dx, dy] of GRANNAR4) if (inMap(f.x + dx, f.y + dy) && !sedd[(f.y + dy) * W + f.x + dx]) lagg((f.y + dy) * W + f.x + dx);
  for (let k = 0; k < n; k++) {
    const i = ko[k]!, x = i % W;
    if (x < W - 1 && !sedd[i + 1]) lagg(i + 1); if (x > 0 && !sedd[i - 1]) lagg(i - 1); if (i < W * H - W && !sedd[i + W]) lagg(i + W); if (i >= W && !sedd[i - W]) lagg(i - W);
  }
  return { sedd, n };
}
// ett hinder på en enda ruta (steg 16.3.678): en ruta som inte nåddes ändrar inget, och hänger de nådda rutorna bredvid den
// ihop runt den (åtta grannar) faller bara rutan själv bort. Annars, och intill elden där det som nås räknas ifrån, ges inget
// svar och allt räknas om
const RUNT8 = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]] as const; // varannan är en ruta rakt bredvid
function naddaUtom(alla: { sedd: Uint8Array; n: number }, extra: number, f: { x: number; y: number }) {
  if (!alla.sedd[extra]) return alla;
  const x = extra % W, y = (extra - x) / W;
  if (Math.abs(x - f.x) + Math.abs(y - f.y) <= 1) return undefined;
  const nas = (k: number) => { const [dx, dy] = RUNT8[k & 7]!; return inMap(x + dx, y + dy) && alla.sedd[(y + dy) * W + x + dx] === 1; };
  let bredvid = 0, band = 0; // de nådda rutorna rakt bredvid, och hur många av dem som hänger ihop med nästa runt hörnet
  for (let k = 0; k < 8; k += 2) if (nas(k)) { bredvid++; if (nas(k + 1) && nas(k + 2)) band++; }
  if (bredvid - band > 1) return undefined;
  const sedd = alla.sedd.slice(); sedd[extra] = 0;
  return { sedd, n: alla.n - 1 };
}
// stänger ett hus med yttermåtten w×h på platsen (x, y) in något som nåddes från elden? En vägg vid stranden kan lämna en
// remsa mellan sig och vattnet som ingen kommer ut från: den som fiskade där när väggen blev klar gick rakt över sjön (v135).
// Allt som nåddes utanför huset ska hänga ihop runt det
let stangKvar = new Uint8Array(0), stangKo = new Int32Array(0); // arbetsytan, en och samma för alla frågor
// reks = husets rektanglar (steg 16.3.7): en vägg i ett L stänger aldrig in mark tillsammans med en annan
export function stangerIn(s: State, x: number, y: number, w: number, h: number, reks?: { x: number; y: number; w: number; h: number }[]) {
  // frågas för varje plats som prövas: husets rutor stryks ur en kopia av de nådda rutorna, och de som hänger ihop med den första
  // räknas av tills det visar sig om någon blev kvar (steg 16.3.652)
  if (stangKo.length !== W * H) { stangKvar = new Uint8Array(W * H); stangKo = new Int32Array(W * H); } // kartan kan ha vuxit
  const fore = nadda(s), kvar = stangKvar, ko = stangKo;
  kvar.set(fore.sedd);
  let mal = fore.n;
  for (const r of reks ?? [{ x, y, w, h }]) for (let yy = Math.max(0, Math.ceil(r.y)); yy < Math.min(H, r.y + r.h); yy++) for (let xx = Math.max(0, Math.ceil(r.x)); xx < Math.min(W, r.x + r.w); xx++) { const i = yy * W + xx; mal -= kvar[i]; kvar[i] = 0; }
  if (!mal) return false;
  let n = 0;
  const lagg = (i: number) => { kvar[i] = 0; ko[n++] = i; };
  lagg(kvar.indexOf(1));
  for (let k = 0; k < n && n < mal; k++) {
    const i = ko[k], xx = i % W;
    if (xx > 0 && kvar[i - 1]) lagg(i - 1);
    if (xx < W - 1 && kvar[i + 1]) lagg(i + 1);
    if (i >= W && kvar[i - W]) lagg(i - W);
    if (i < W * H - W && kvar[i + W]) lagg(i + W);
  }
  return n < mal;
}
// går det att ställa ett hinder på rutan extra i lagerplatsen z? Inget som nåddes från elden får stängas in (inte heller ett
// hus vars öppning leder ut i lagret), alla rutor i lagerplatsen nås, och varje hinder i den (möblerna) har en nådd ruta rakt
// bredvid sig. Rakt åt sidorna, så att ingen väg bara går snett förbi en hörna
function nas(s: State, z: Zone, extra: number) {
  const fore = nadda(s), efter = nadda(s, extra), g = groundOf(s), hinder = stationRutor(s).hinder;
  if (efter.n < fore.n - fore.sedd[extra]) return false;
  for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) {
    const i = y * W + x;
    if (!inZone(z, x, y) || g.tiles[i] === T.Vatten || g.solid?.[i]) continue; // en vägg (förrådshusets golv har inga)
    if (!hinder[i] && i !== extra) { if (!efter.sedd[i]) return false; continue; }
    if (!GRANNAR4.some(([dx, dy]) => efter.sedd[(y + dy) * W + x + dx])) return false;
  }
  return true;
}
// platsen för en möbel av sorten k: i en lagerplats under tak, efter lagrets prioritet och närmast lagrets hörn
// (steg 4.5.4.6: helst längs väggarna, så att gångarna i huset hålls fria, och helst på en full hög; när golvet börjar bli
// fullt också på en hög som inte är full)
// platserna för en hylla i byns förrådshus (steg B.37): varje full hög på golvet dit man kommer åt, och hyllans slag
// rutorna där en hylla kan stå i förrådshusen, de mot en vägg först (hyllan ställs mot väggen, som i siteForvar)
const motVagg = (s: State, q: { x: number; y: number }) => GRANNAR4.some(([dx, dy]) => bitAt(s, q.x + dx, q.y + dy)?.k === 'vagg') ? 0 : 1;
export const hyllPlatser = (s: State) => golvet(s, 'hylla').filter(q => housesOf(s).some(h => h.id === q.z.hus && h.fn === 'forrad' && h.klar) && !iIngang(s, q.x, q.y, 1, 1) && nas(s, q.z, q.y * W + q.x)).sort((a, b) => motVagg(s, a) - motVagg(s, b));
// en möbel som inte går att gå igenom kan stå på rutan (x, y) i ett hus: ingen station står där, den är inte innanför en dörr
// (steg 12.1.36) och allt runt den nås fortfarande (nas). Verkstadens lagerplats läggs där en hylla kan stå (steg 16.3.175)
export const mobelRuta = (s: State, x: number, y: number) => !stationAt(s, x, y) && !iIngang(s, x, y, 1, 1) && nas(s, { x, y, w: 1, h: 1 }, y * W + x);
function siteForvar(s: State, k: string) {
  const hp = k === 'hylla' ? hyllPlanFri(s) : undefined;
  if (hp) return { x: hp.x, y: hp.y, rot: undefined, inne: 1 as const };
  // en lagerplats som vill ha möbeln och inte har någon (verkstadens hylla, steg 16.3.175), dit man kommer åt
  const mz = mobelLager(s, k).find(z => mobelRuta(s, z.x, z.y));
  if (mz) return { x: mz.x, y: mz.y, rot: undefined, inne: 1 as const };
  const zs = zonesOf(s), mot = (q: { x: number; y: number }) => motVagg(s, q);
  const c = golvet(s, k, !stationDef(k)?.forvar?.redskap && golvFullt(s) > 0)
    .sort((a, b) => mot(a) - mot(b) || +b.full - +a.full || ((b.z.prio ?? 0) - (a.z.prio ?? 0)) || zs.indexOf(a.z) - zs.indexOf(b.z) || a.y - b.y || a.x - b.x);
  const at = c.find(q => !iIngang(s, q.x, q.y, 1, 1) && nas(s, q.z, q.y * W + q.x)); // aldrig innanför en dörr (steg 12.1.36)
  return at && { x: at.x, y: at.y, rot: undefined, inne: 1 as const };
}
// där man står när man bygger en möbel som inte går att gå igenom: mitt på en ruta rakt bredvid som man kan gå på
function bredvid(s: State, x: number, y: number) {
  const g = groundOf(s), hinder = stationRutor(s).hinder;
  const r = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([dx, dy]) => ({ x: x + dx, y: y + dy })).find(q => q.x >= 0 && q.y >= 0 && q.x < W && q.y < H && g.tiles[q.y * W + q.x] !== T.Vatten && !g.solid?.[q.y * W + q.x] && !hinder[q.y * W + q.x]) ?? { x, y };
  return { x: r.x + 0.5, y: r.y + 0.5 };
}
// en möbel som inte längre står i en lagerplats (lagret i ett hus som fått en annan funktion) tas isär, och likaså en som
// stänger in något (ställd där före v78, eller ett hus byggdes bredvid den) så att ingen stängs ute
function utanLager(s: State) {
  const fv = stationerOf(s).filter(t => stationDef(t.k)?.forvar && t.ag === undefined), alla = fv.length ? nadda(s) : undefined;
  // stänger möbeln in något: utan den nås mer än dess egen ruta. Det är så när möbelns ruta går att nå (den ligger vid elden eller
  // intill en nådd ruta) och en ruta bredvid den går att gå på men inte nås i dag. Samma svar som att räkna om allt som nås utan
  // möbeln (nadda med utan), utan att gå igenom kartan en gång per möbel
  const stanger = (t: Station) => {
    const g = groundOf(s), hinder = stationRutor(s).hinder, f = eldPlats(s), i = t.y * W + t.x;
    if (g.tiles[i] === T.Vatten || g.solid?.[i]) return false;
    const gr = GRANNAR4.map(([dx, dy]) => ({ x: t.x + dx, y: t.y + dy })).filter(q => q.x >= 0 && q.y >= 0 && q.x < W && q.y < H).map(q => q.y * W + q.x);
    const vidElden = Math.abs(t.x - f.x) + Math.abs(t.y - f.y) <= 1;
    if (!vidElden && !gr.some(j => alla!.sedd[j])) return false;
    return gr.some(j => !alla!.sedd[j] && g.tiles[j] !== T.Vatten && !g.solid?.[j] && !hinder[j]);
  };
  // ingen ruta rakt bredvid nås: ingen kommer åt möbeln (tre hyllor i ett hörn, eller en vägg som byggts upp igen efter en tornado)
  const utom = (t: Station) => !GRANNAR4.some(([dx, dy]) => alla!.sedd[(t.y + dy) * W + t.x + dx]);
  const fram = framRutor(s), iVag = (t: Station) => fram.has(t.y * W + t.x); // framför en arbetsstation (steg 3.10.1)
  // medan sjön svämmar över räknas inte vem som når vad: vattnet runt ett förrådshus sjunker undan (flod.ts)
  const borta = fv.filter(t => zoneAt(s, t.x, t.y) < 0 && !stationDef(t.k)?.hird /* hirdhusets ställ står utan lagerplats (steg 15.5.2) */ || (!s.flod && (stanger(t) || utom(t))) || iVag(t));
  if (!borta.length) return;
  s.stationer = stationerOf(s).filter(t => !borta.includes(t));
  tomt(s, borta);
  for (const t of borta) { const d = stationDef(t.k)!, [best, den] = bestamd(d.namn, d.ett); log(s, `${stor(best)} togs isär ${zoneAt(s, t.x, t.y) < 0 ? 'när lagret flyttades' : utom(t) ? `eftersom ingen kom åt ${den}` : iVag(t) ? `eftersom ${den} stod där man arbetar vid en bänk` : `eftersom ${den} stängde in en del av lagret`}.`, 'world'); }
}

// en station som står inne (inte en bädd) som byn vill bygga men inte har plats för i något hus (steg 2.2.17): någon kan
// tekniken, byn har ingen och ingen är påbörjad. Då planerar byn en verkstad åt den (BYGGNADER i byggnader.ts)
export function inneUtanPlats(s: State): StationSlag | undefined {
  return STATION_LIST.find(k => {
    const d: StationDef = STATIONER[k];
    return allmanInne(k) && !harStation(s, k) && !halvbyggd(s, k) && living(s).some(p => kanTek(p, d)) && !stationSite(s, k) && stationBrist(s, k) > 0; // ett rum bara åt en station byn saknar som följer den allmänna regeln: disken och varubordet har sin plats i företagets hus (steg 15.1.16)
  });
}
// det som ska stå i ett visst sovrum (fältet plats på raden: kistan där ägaren sover, bordet där familjen bor) men inte får plats
// där utan att ta en sovplats, och inte heller någon annanstans inne (steg 16.3.643). Det väntar, och huset anmäls som ett
// byggbehov (raden inredning i BYGGNADER). Det som följer den allmänna platsen är verkstadens behov (inneUtanPlats). Lusten är
// 1, och ett pynt till är värt mindre (pyntLust). Störst lust först, sedan det som saknar flest rutor. Ett hus som redan byggs ut
// har fått sitt
export function mobelUtanPlats(s: State): { hus: number; saknas: number; lust: number } | undefined {
  return iPlatsMinne(s, 'utan', () => {
    let bast: { hus: number; saknas: number; lust: number } | undefined;
    const fore = nekade;
    try {
      for (const k of STATION_LIST) {
        const d: StationDef = STATIONER[k];
        if (!d.plats) continue;
        const kan = living(s).filter(p => kanTek(p, d));
        for (const p of agarenBygger(d) ? kan.filter(q => egetBehov(s, q, k)) : kan.length ? [undefined] : []) {
          if (halvbyggd(s, k, p)) continue;
          nekade = [];
          const at = sokSite(s, k, p) as { inne?: 1 } | undefined;
          if (at?.inne) continue;
          const lust = d.pynt && p ? pyntLust(s, p) : 1;
          for (const n of nekade) {
            const h = husById(s, n.hus);
            if (h?.klar && !h.ut && (!bast || lust > bast.lust || lust === bast.lust && n.saknas > bast.saknas)) bast = { ...n, lust };
          }
        }
      }
    } finally { nekade = fore; }
    return bast;
  });
}
// rummet där en station som står inne står
export const stationRum = (s: State, t: Station): Rum | undefined => t.inne ? roomAt(s, t.x, t.y) : undefined;
krubbaKrok.iRum = (s, r) => stationerOf(s).some(t => stationDef(t.k)?.fahus && stationRum(s, t)?.id === r.id); // en krubba står i rummet (steg 10.2.88)

// ---------- att bygga en station ----------
// (en kista: p:s egen, steg 2.10.18)
// (ingen bygger vidare i någon annans hus, steg 3.10.2)
// ägaren är också byggaren (kistan, pyntet och det som ägs): bara hen bygger vidare. En säng som får den gamla bäddens ägare
// kan byggas av vem som helst som får bygga i huset (steg 12.1.243)
export const agarenBygger = (d: StationDef | undefined) => !!(d?.forvar?.privat || d?.pynt && !d.golv || d?.agd); // mattan är rummets (steg 16.3.3)
// ägaren följer av varför möbeln byggs (steg 16.3.130): den som bygger för sitt eget behov (en egen kista, villKista, eller ett
// eget pynt, villPynt) äger den, och den står där hen sover (siteKista). Den som bygger för byns brist (byBrist i forradsmal.ts, som
// sjukstugans skåp) bygger en möbel som är rummets, som mattan (steg 16.3.3). Det som ägs (agd, bikupan) är byggarens
const egetBehov = (s: State, p: Person, k: string) => { const d = stationDef(k); return d?.forvar?.privat ? villKista(s, p) : d?.pynt ? villPynt(s, p, k) : true; };
const forEget = (s: State, p: Person, k: string) => agarenBygger(stationDef(k)) && egetBehov(s, p, k);
export const halvbyggd = (s: State, k: string, p?: Person) => stationerOf(s).find(t => t.k === k && !isKlar(t) && (t.ag === undefined || !agarenBygger(stationDef(k)) || t.ag === p?.id) && (t.tro === undefined || !p || t.tro === p.tro) && (!p || farBygga(s, husAv(s, t), p)));
// en annan än p har tagit uppgiften att bygga en ny station av sorten k och har inte börjat på den än (steg 10.2.5)
const nyPaVag = (s: State, k: string, p?: Person) => upptagen(s, p, 'station', t => t.tool === k);
// p kan bygga (eller bygga vidare på) en station av sorten k som byn saknar (byn kan ha flera av allt utom högsätet: om projektet
// säger att byn saknar fler, projekt.ts, steg 16.3.159)
// den som bygger en station kan en av dess tekniker; en station utan tekniker (disken, varubordet) kan alla bygga, och ett vrak
// (grundarnas trasiga vagn) bygger ingen
export const kanTek = (p: Person, d: { tek: readonly string[]; vrak?: true; kravTek?: readonly string[] }) => !d.vrak && (!d.tek.length || d.tek.some(t => knows(p, t))) && (!d.kravTek || d.kravTek.every(t => knows(p, t)));
// det av materialet m som ligger vid den påbörjade stationen t, utanför förrådet: det som bars dit hör till bygget (steg 15.1.43)
function vidBygget(s: State, t: Station, m: string) {
  const v = vidStation(t); let n = 0;
  for (const a of stacksOf(s)) if (a.k === m && !isStored(s, a.x, a.y) && Math.hypot(a.x + 0.5 - v.x, a.y + 0.5 - v.y) <= LAGER.rackvidd + 0.5 && garAttNa(s, a.x, a.y)) n += a.n;
  return n;
}
// det som är kvar av en påbörjad station av sorten k som p kan bygga vidare på (steg 15.1.218): materialet som inte är taget och inte
// ligger vid bygget, och arbetet kvar i minuter. Det som redan lagts ner kostar inget mer, så projektvalet (projekt.ts) räknar bara resten
// det de påbörjade stationerna av sorten k väntar på (steg 16.3.92): nästa del, eller hela stationen som påbörjades utan material,
// utom det som redan ligger vid bygget, vem som än får bygga vidare. Det är projektets brist (projektSaknar i projekt.ts), ingen buffert
export function stationVantar(s: State, k: string): Record<string, number> {
  const av: Record<string, number> = {};
  for (const t of stationerOf(s)) {
    if (t.k !== k || isKlar(t)) continue;
    for (const [m, n] of Object.entries(nastaAv(k, t))) { const v = n - vidBygget(s, t, m); if (v > 0) av[m] = (av[m] ?? 0) + v; }
  }
  return av;
}
export function stationKvar(s: State, k: string, p?: Person): { av: Record<string, number>; min: number } | undefined {
  const t = halvbyggd(s, k, p), d = stationDef(k);
  if (!t || !d) return undefined;
  const av: Record<string, number> = {}, lagg = (r: Record<string, number> | undefined) => { for (const [m, n] of Object.entries(r ?? {})) av[m] = (av[m] ?? 0) + n; };
  if (d.delar && t.delar?.length) d.delar.forEach((q, i) => { if ((t.delar![i].kvar ?? 0) > 0 && !t.delar![i].mat) lagg(q.av); });
  else if (t.utanMat) lagg(d.av);
  for (const m in av) av[m] = Math.max(0, av[m] - vidBygget(s, t, m));
  return { av, min: (t.kvar + hinderTid(s, t)) / MIN }; // och träden på dess rutor (steg 16.3.647)
}
export function kanBygga(s: State, p: Person, k: StationSlag) {
  const d: StationDef = STATIONER[k];
  if (d.tro) return kanByggaTro(s, p, k);
  if (!enTill(s, 'station', p) || (d.brasa ? ageOf(p, s.now) < ALDER.ansvar : !kanTek(p, d)) || d.enda && harStation(s, k) || d.verktyg && !freeTools(s, p, d.verktyg)) return false;
  const h = halvbyggd(s, k, p);
  if (h && harHinder(s, h)) return !!hinderAttTa(s, p, h); // träden och stammarna på platsen först (steg 16.3.647)
  if (h) return Object.entries(nastaAv(k, h)).every(([m, n]) => getable(s, p, m) + vidBygget(s, h, m) >= n); // nästa del tar sitt material (steg 12.1.17), och det som redan bars dit räknas (steg 15.1.43)
  if (nyPaVag(s, k, p)) return false; // en annan är redan på väg att bygga en ny av sorten: det byn saknar är under arbete
  return (!d.forvar?.privat || villKista(s, p) || byBrist(s, k) > 0) && (!d.pynt || villPynt(s, p, k)) && Object.entries(nastaAv(k)).every(([m, n]) => getable(s, p, m) >= n + eldReserv(s, m)) && !!stationSite(s, k, p);
}
// trons möbler (steg 10.3.19): en vuxen troende, när trons hus saknar möbeln och kyrkan äger materialet (det hämtas aldrig)
function kanByggaTro(s: State, p: Person, k: StationSlag) {
  const d: StationDef = STATIONER[k], tr = troOf(s, p.tro);
  if (!tr || tr.slut !== undefined || !enTill(s, 'station', p) || ageOf(p, s.now) < ALDER.vuxen) return false;
  const h = halvbyggd(s, k, p);
  if (h) return !harHinder(s, h) || !!hinderAttTa(s, p, h);
  if (nyPaVag(s, k, p) || trosMobelBrist(s, tr, k) <= 0) return false;
  return Object.entries(d.av).every(([m, n]) => ownsId(s, kyrkaId(tr.id), m) >= n) && !!stationSite(s, k, p);
}
// materialet p saknar till en station av sorten k som byn saknar och p kan bygga, annars undefined (projekt.ts, steg 6.1.17).
// Brasans stenar letas för sig (brasor.ts)
export function receptStation(s: State, p: Person, k: StationSlag): Recept | undefined {
  const d: StationDef = STATIONER[k];
  if (d.tro || d.brasa || !enTill(s, 'station', p) || !kanTek(p, d) || d.enda && harStation(s, k)) return undefined;
  const h = halvbyggd(s, k, p);
  if (h && harHinder(s, h)) return { av: nastaAv(k, h), verktyg: 'yxa' }; // träden på platsen väntar på en yxa (steg 16.3.647)
  if (h) { const av = nastaAv(k, h); return Object.keys(av).length ? { av } : undefined; } // nästa del av en station i delar (steg 12.1.17)
  if (nyPaVag(s, k, p)) return undefined;
  if (d.forvar?.privat && !villKista(s, p) && !(byBrist(s, k) > 0) || d.pynt && !villPynt(s, p, k)) return undefined;
  return { av: nastaAv(k), verktyg: d.verktyg }; // ett redskap som fattas blir ett projekt på samma nivå (steg 6.2.19)
}
// bikupan (steg 10.10.16): byn vill ha en kupa till när ingen tom kupa står och draget på den bästa lediga platsen är minst
// BIN.dragNog. På hösten och i istiden är draget noll, så då byggs ingen
export function kupBrist(s: State, k: string) {
  if (!blommar(s)) return 0; // inget drag någonstans: platsen behöver inte sökas
  if (stationerOf(s).some(t => t.k === k && t.bi === undefined)) return 0; // en tom kupa står: byn väntar på en svärm
  const at = stationSite(s, k);
  return at && dragDelat(s, at.x, at.y) >= BIN.dragNog ? 1 : 0; // samhällena intill delar på draget (steg 10.10.17)
}
// byn har en färdig station av sorten k
export const harStation = (s: State, k: string) => stationerOf(s).some(t => t.k === k && isKlar(t));
// platsen dit den som ska bygga går: den halvbyggda stationen, annars rutan där den ska stå
export function stationSpot(s: State, k: string, p?: Person) {
  const t = halvbyggd(s, k, p), at = t ?? stationSite(s, k, p), f = stationDef(k)?.forvar;
  if (at && f && !f.privat) return bredvid(s, at.x, at.y);
  return at ? vidStation({ id: 0, k, kvar: 1, x: at.x, y: at.y, rot: at.rot }) : undefined;
}
// framme: bygg vidare på den halvbyggda, eller ta materialet och börja. Saknas materialet eller platsen blir det inget
// en ny station av sorten k på platsen at, byggd av p. utanMat = materialet är inte taget än: stationen påbörjas när hämtningen
// börjar, så att platsen ligger fast och det som bärs dit hör till bygget (steg 15.1.43). En station i delar väntar då på
// den första delens material, som de andra delarna
function nyStation(s: State, p: Person, k: string, at: NonNullable<ReturnType<typeof stationSite>>, tro?: number, gammal?: Station, utanMat = false): Station {
  const d = stationDef(k)!;
  const t: Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k, x: at.x, y: at.y, kvar: d.min * MIN };
  if (at.rot) t.rot = 1;
  if ('inne' in at) t.inne = 1;
  const delar = delarIRum(s, k, at); if (delar) { t.delar = delar; horn(t); } // delarna fristående i rummet (steg 16.1.166)
  if (delar && d.delar) { delar.forEach((q, i) => { q.kvar = delMin(d, i) * MIN; }); if (!utanMat) delar[0].mat = 1; summaKvar(t); } // varje del sitt bygge (steg 12.1.17)
  else if (utanMat) t.utanMat = 1;
  if (tro !== undefined) t.tro = tro;
  if (forEget(s, p, k)) t.ag = p.id; // kistan och pyntet är hens när hen bygger dem åt sig själv (steg 2.10.18, 4.3.4, 16.3.130)
  if (gammal) moblerKrok.ersatt(s, gammal, t); // halmbädden tas isär, och sängen får dess ägare och skinnfäll (mobler.ts)
  if (!t.inne && !d.forvar) { const { w, h } = storlekAv(t); if (rutorAv(t.x, t.y, w, h).some(q => paStrak(s, q.x, q.y))) count(s, 'stationPaStrak'); } // ska aldrig hända (ledig): räknas i stunden, eftersom stråket kan växla mellan två lika korta vägar
  (s.stationer ??= []).push(t); stationPaMarken(s, t);
  if (!t.inne && !d.forvar) { const { w, h } = storlekAv(t); for (const z of zonesOf(s).filter(z => z.hus === undefined && rutorAv(t.x, t.y, w, h).some(q => inZone(z, q.x, q.y)))) flyttaLager(s, z); } // lagret i vägen (steg 8.1.15)
  s.byggV = (s.byggV ?? 0) + 1; // en ny sak på kartan: vägarna och platserna räknas om
  return t;
}
// hämtningen till en ny station börjar (HAMTAS.station i hamtning.ts): stationen påbörjas på sin plats, utan material, så att
// platsen ligger fast medan materialet bärs dit (steg 15.1.43). Det som byter ut en möbel och trons möbler påbörjas när
// materialet är framme, som förut
export function stationBorja(s: State, p: Person, tk: Task) {
  const k = tk.tool ?? '', d = stationDef(k);
  if (!d || d.ersatter || d.tro || halvbyggd(s, k, p) || (d.enda && stationerOf(s).some(q => q.k === k))) return;
  const at = stationSite(s, k, p);
  if (!at) return;
  const t = nyStation(s, p, k, at, undefined, undefined, true), sp = stationSpot(s, k, p);
  tk.ref = t.id;
  if (sp) { const f = freeNear(s, sp.x, sp.y); tk.tx = f.x; tk.ty = f.y; } // materialet bärs till stationen där den påbörjades, till platsen bredvid som valet (val.ts): aldrig i en husvägg
}
export function startStation(s: State, p: Person, tk: Task) {
  const k = tk.tool ?? '', d = stationDef(k);
  let t = halvbyggd(s, k, p);
  if (d && !t && (!d.enda || !stationerOf(s).some(q => q.k === k))) {
    const at = stationSite(s, k, p);
    const tro = d.tro ? troOf(s, p.tro) : undefined, kyrka = tro && kyrkaId(tro.id); // trons möbler av det kyrkan äger (steg 10.3.19)
    const av = nastaAv(k); // en station i delar börjar med den första delen (steg 12.1.17)
    const gammal = at && d.ersatter ? stationerOf(s).find(q => q.k === d.ersatter && q.x === at.x && q.y === at.y && isKlar(q)) : undefined; // möbeln som byts ut (steg 12.4.3)
    if (at && (!d.ersatter || gammal) && (!d.tro || kyrka !== undefined) && Object.entries(av).every(([m, n]) => (kyrka !== undefined ? ownsId(s, kyrka, m) + bordanAv(p, kyrka, m) : getable(s, p, m)) >= n)) {
      for (const [m, n] of Object.entries(av)) if (kyrka !== undefined) use(s, p, m, n, true, kyrka); else takeMaterial(s, p, m, n); // det hen bär hit (steg 11.1.74)
      t = nyStation(s, p, k, at, tro?.id, gammal);
    }
  } else if (t) {
    const i = delSomByggs(t), q = i >= 0 ? t.delar![i] : undefined, av = nastaAv(k, t);
    if (q && !q.mat) { if (Object.entries(av).every(([m, n]) => getable(s, p, m) >= n)) { for (const [m, n] of Object.entries(av)) takeMaterial(s, p, m, n); q.mat = 1; count(s, 'del påbörjad'); } else t = undefined; } // nästa del tar sitt material (steg 12.1.17)
    else if (!q && t.utanMat) { if (Object.entries(av).every(([m, n]) => getable(s, p, m) >= n)) { for (const [m, n] of Object.entries(av)) takeMaterial(s, p, m, n); t.utanMat = undefined; count(s, 'station påbörjad'); } else t = undefined; } // stationen som påbörjades när hämtningen började tar sitt material (steg 15.1.43)
    if (t) count(s, 'fortsatt');
  }
  if (!t) { tk.ref = undefined; tk.until = s.now; return; }
  if (harHinder(s, t)) { tk.ref = t.id; tk.until = s.now; return; } // platsen är tagen: träden där fälls först (uppgift i projekt.ts, steg 16.3.647)
  if (!t.vem?.includes(p.id)) (t.vem ??= []).push(p.id);
  const i = delSomByggs(t);
  tk.ref = t.id; tk.until = s.now + (i >= 0 ? t.delar![i].kvar! : t.kvar) / (kunnaFart(s, p, 'station', t.k) * rivalFlit(p, 'station')); // skickligheten (steg 13.9.8)
}
// medan man bygger
export function workStation(s: State, p: Person, tk: Task, dtSec: number) {
  const t = stationById(s, tk.ref);
  if (!t) return;
  if (harHinder(s, t)) { tk.until = s.now; return; } // ett träd eller en stam på platsen (steg 16.3.647)
  const i = delSomByggs(t), q = i >= 0 ? t.delar![i] : undefined, f = kunnaFart(s, p, 'station', t.k) * rivalFlit(p, 'station'); // skickligheten (steg 13.9.8)
  if (!q && t.utanMat) { tk.until = s.now; return; } // materialet är inte framme (steg 15.1.43)
  if (q) { // delen som byggs nu (steg 12.1.17); utan material blir det inget arbete
    if (!q.mat) { tk.until = s.now; return; }
    q.kvar = Math.max(0, q.kvar! - dtSec * SEC * f); summaKvar(t);
    tk.until = Math.min(tk.until, s.now + q.kvar / f);
    return;
  }
  t.kvar = Math.max(0, t.kvar - dtSec * SEC * f);
  tk.until = Math.min(tk.until, s.now + t.kvar / f); // bygger flera på den blir den klar fortare (steg 10.2.5), och då är arbetet slut
}
// klar: första gången står det i loggen
export function finishStation(s: State, p: Person, tk: Task) {
  const t = stationById(s, tk.ref);
  if (t && harHinder(s, t)) return; // ett ungträd på platsen har vuxit upp under bygget: det fälls först (steg 16.3.647)
  if (t?.delar?.length && stationDef(t.k)?.delar) { // en del är klar (steg 12.1.17): stationen är klar när den sista är det
    const i = delSomByggs(t), q = i >= 0 ? t.delar[i] : undefined;
    if (q?.mat && q.kvar! <= MIN) { delete q.kvar; delete q.mat; summaKvar(t); s.byggV = (s.byggV ?? 0) + 1; count(s, 'del byggd'); }
    if (t.kvar > 0) return;
    if (t.klar !== undefined) { fyllPlatser(s); return; } // en riven del är byggd igen
  }
  if (!t || t.kvar > MIN || t.klar !== undefined) return; // flera kan bygga på samma (steg 10.2.5): den som blir klar sist gör inget mer
  t.kvar = 0; t.klar = s.now; gjort(s, p, 'mobel');
  s.byggV = (s.byggV ?? 0) + 1; // den färdiga räknas: bristen och platserna räknas om (bristNu i projekt.ts)
  const d = stationDef(t.k)!;
  if (d.hard) { // härden är lagd: den blir en eld inne i huset (steg 7.5.3)
    nyEld(s, t, true);
    if (forstaGang(s, 'station_' + t.k)) { log(s, forstaText(d.forsta, p), 'world', [p.id]); minnasFor(p, 'Lade byns första härd', tekStorlek(d.tek)); }
    return;
  }
  if (d.brasa) { // ringen till en lägereld till är lagd: den blir en lägereld (brasor.ts)
    nyEld(s, t);
    if (forstaGang(s, 'station_' + t.k)) { log(s, forstaText(d.forsta, p), 'world', [p.id]); minnasFor(p, 'Lade byns andra lägereld', tekStorlek(d.tek)); }
    return;
  }
  if (d.sover) { touch(s); agaBadd(s, t); } // en ny sovplats: var man sover räknas om, och den som sover där äger bädden
  if (d.mobel) nyKvalitet(s, p, t, 0, d.namn.toLowerCase(), 'hantverk', kunnaVikt('station', t.k)); // efter nivån (steg 13.9.8); möblerna har kvalitet, stationerna inte (kvalitet.ts)
  if (d.verktyg && wearTool(s, p, d.verktyg, STATION.latrinSpade)) { const tr = SAKER[d.verktyg]?.trasig; if (tr) count(s, tr.stat); } // benspaden slits för varje grop
  if (forstaGang(s, 'station_' + t.k)) { log(s, forstaText(d.forsta, p), 'world', [p.id]); minnasFor(p, `Byggde byns första ${forstaForm(d.namn)}`, tekStorlek(d.tek)); }
  if (t.k === 'smedja' && forstaGang(s, 'forstaSmedja')) kronikaBer(s, 'k_forstaSmedja', p.id, personFalt(p)); // (steg 13.1.8)
  ingetIElden(s); // en station med eld: det som låg där flyttas (steg 12.1.153)
  fyllPlatser(s);
}

// ---------- borden (steg 2.2.15) ----------
// Ett bord har stubbar att sitta på runt sig (platser i registret): en på varje ruta längs de sidor som är minst två rutor
// långa. Det lilla bordet (2 × 1 rutor) har fyra platser på långsidorna, bordet (2 × 2) åtta, två på varje sida, och
// långbordet (3 × 2) tio. Stubbarna hör till bordet: de byggs med det och inget annat får stå där. Bordet står ute nära
// elden (siteUte). Den som är hungrig går till en ledig plats och äter där (måltiden i val.ts,
// MAT i behov.ts) och blir glad av det, och vid bordet samtalar man (spotFor i val.ts). Byn bygger bord så länge någon saknar
// en plats, i den storlek som ger mest för virket där den behövs (bordVal)
export function bordPlatser(t: { k: string; x: number; y: number; rot?: unknown }) {
  if (!stationDef(t.k)?.platser) return [];
  const { w, h } = storlekAv(t), ut: { x: number; y: number }[] = [];
  if (w >= 2) for (let i = 0; i < w; i++) ut.push({ x: t.x + i, y: t.y - 1 }, { x: t.x + i, y: t.y + h });
  if (h >= 2) for (let j = 0; j < h; j++) ut.push({ x: t.x - 1, y: t.y + j }, { x: t.x + w, y: t.y + j });
  return ut;
}
// så många platser ett bord av sorten k har
export const platserAv = (k: string) => { const d = stationDef(k); return !d?.platser ? 0 : (d.w >= 2 ? 2 * d.w : 0) + (d.h >= 2 ? 2 * d.h : 0); };
// de färdiga borden, och alla platser vid dem
export const bordenOf = (s: State) => stationerOf(s).filter(t => isKlar(t) && stationDef(t.k)?.platser);
export const allaPlatser = (s: State) => bordenOf(s).reduce((n, t) => n + platserAv(t.k), 0);
// sittplatserna vid bordet (steg 12.4.4, mobler.ts): nivån av det som står på platsen; en plats utan något är en stubbe (0)
export const SATEN: Record<string, number> = { pall: 1, stol: 2 };
// nivån på bordets plats nummer i (bordPlatser)
export const sateNiva = (t: Station, i: number) => SATEN[t.sate?.[i] ?? ''] ?? 0;
// handlingarna man gör sittande vid bordet
const VID_BORDET = new Set<Act>(['maltid', 'samtal', 'beratta']);
// den lediga plats vid ett bord som ligger närmast p (mitt på stubben): ingen annan sitter där eller är på väg dit
export function ledigPlats(s: State, p: Person) {
  const borden = bordenOf(s);
  if (!borden.length) return undefined;
  // när det är kallt eller regnar äter och pratar man under tak om det går (Matsal, steg 7.2.8)
  const inneHellre = nederbord(s) || coldOf(temperature(s)) > 0;
  const tagen = new Set<number>(), andra = [...living(s), ...s.people.filter(q => q.gast?.sort === 'kund')].filter(q => q !== p); // gästerna i företagen sitter också (steg 14.1.11)
  for (const q of andra) if (q.task && VID_BORDET.has(q.task.act)) { const d = ditTask(q.task); tagen.add(Math.floor(d.y) * W + Math.floor(d.x)); } // också den som först hämtar maten till bordet
  let best: { x: number; y: number } | undefined, bd = Infinity;
  const hemma = sovHus(s, p);
  for (const t of borden) {
    const hus = husAv(s, t), borta = hus?.ag !== undefined && hus.fn !== 'naringshus' && hus.id !== hemma ? STATION.bordHemma : 0;
    const platser = bordPlatser(t);
    for (const [i, q] of platser.entries()) {
    const d = Math.hypot(q.x + 0.5 - p.x, q.y + 0.5 - p.y) + borta + (inneHellre && !roofed(s, q.x, q.y) ? STATION.bordUte : 0) - STATION.sittVal * sateNiva(t, i)
      + STATION.sittVila / STATION.vilaGang * sittTrangsel(s, p, andra, { x: q.x + 0.5, y: q.y + 0.5 }, platser); // trängseln och vännen vid bordet (steg B.21), i rutor att gå; den bästa lediga platsen (steg 12.4.4)
    if (d < bd && !tagen.has(q.y * W + q.x) && !blocked(s, q.x + 0.5, q.y + 0.5)) { bd = d; best = { x: q.x + 0.5, y: q.y + 0.5 }; } // inte en plats där något står i vägen (då flyttade freeNear i val.ts en bit från bordet)
  }
  }
  return best;
}
// sitter p vid bordet och äter (handlingen maltid, framme)?
export const vidBordet = (p: Person) => p.task?.act === 'maltid' && p.task.phase === 'do';
// bordet som den som äter sitter vid (ett finare bord gör måltiden trevligare, kvalitet.ts)
export function bordVid(s: State, p: { x: number; y: number }) {
  for (const [dx, dy] of GRANNAR4) { const t = stationAt(s, p.x + dx, p.y + dy); if (t && stationDef(t.k)?.platser) return t; }
  return undefined;
}
// var ett bord av sorten k gör mest nytta (steg 10.11.11). Varje hus räknar dem som bor där och platserna vid husets bord,
// samlingssalen och långhuset (eller platsen ute vid elden när ingen sal finns) hela byn och alla platser. Ett bord som inte
// får plats i rummet med sina sittplatser går inte att välja där. Nyttan är platserna bordet fyller åt dem som saknar, så att
// projektets värde (nyttan delad med virket och arbetet, projekt.ts) väljer storleken. p = bara de hus p får bygga i
// rummen i företagens hus som vill ha bord, och åt hur många (foretag.ts sätter kroken)
export const foretagBord: { rum: (s: State) => { r: Rum; folk: number }[]; diskRum: (s: State) => Rum | undefined; diskEgen: (s: State, fam: readonly Person[]) => number; varuEgen: (s: State, fam: readonly Person[]) => number; varuRum: (s: State) => Rum | undefined; finare: (s: State, p: Person) => { r: Rum; lust: number } | undefined; baddRum: (s: State) => Rum | undefined; baddBrist: (s: State) => number; baddEgen: (s: State, fam: readonly Person[]) => number; krubbaRum: (s: State) => Rum[]; krubbaBrist: (s: State) => number; krubbaEgen: (s: State, fam: readonly Person[]) => number } = { baddRum: () => undefined, baddBrist: () => 0, baddEgen: () => 0, krubbaEgen: () => 0, krubbaRum: () => [], krubbaBrist: () => 0, finare: () => undefined, rum: () => [], diskRum: () => undefined, diskEgen: () => 0, varuEgen: () => 0, varuRum: () => undefined,  };
interface BordStalle { r?: Rum; folk: number; har: number }
const bordCache = fragMinne<{ key: string; m: Map<string, { r?: Rum; fyller: number } | undefined> }>();
function bordStallen(s: State): BordStalle[] {
  const n = living(s).length, alla = allaPlatser(s), ut: BordStalle[] = [];
  for (const r of new Set([samlingRum(s), langhusRum(s)])) if (r) ut.push({ r, folk: n, har: alla });
  for (const [hus, folk] of husFolk(s)) {
    const har = bordenOf(s).filter(t => stationRum(s, t)?.hus === hus).reduce((a, t) => a + platserAv(t.k), 0);
    for (const r of gridOf(s).rooms) if (r.hus === hus) ut.push({ r, folk: folk.length, har });
  }
  // företagens hus (steg 14.1.5, foretag.ts): platser åt så många kunder som väntas samtidigt
  for (const f of foretagBord.rum(s)) {
    const har = bordenOf(s).filter(t => stationRum(s, t) === f.r).reduce((a, t) => a + platserAv(t.k), 0);
    ut.push({ r: f.r, folk: f.folk, har });
  }
  ut.push({ folk: n, har: alla }); // ute nära elden, sist: ett rum går före när det fyller lika många
  return ut;
}
export function bordVal(s: State, k: string, p?: Person) {
  const key = `${s.byggV ?? 0}:${s.now}:${living(s).length}:${stationerOf(s).length}`;
  let c = bordCache.get(s);
  if (!c || c.key !== key) bordCache.set(s, c = { key, m: new Map() });
  const q = `${k}|${p ? familjHus(s, p) : ''}`;
  if (c.m.has(q) && !nekade) return c.m.get(q); // den som frågar efter de fulla rummen behöver se dem prövas
  let best: { r?: Rum; fyller: number } | undefined;
  for (const st of bordStallen(s)) {
    const fyller = Math.min(platserAv(k), st.folk - st.har);
    if (fyller <= 0 || best && fyller <= best.fyller) continue;
    if (st.r && (p && !farBygga(s, husById(s, st.r.hus), p) || !siteInne(s, k, st.r))) continue;
    best = { r: st.r, fyller };
  }
  c.m.set(q, best);
  return best;
}
// vilka familjehus p får bygga i, som nyckel i minnet ovan
const familjHus = (s: State, p: Person) => housesOf(s).filter(h => h.ag !== undefined && farBygga(s, h, p)).map(h => h.id).join(',') || '-';
// hur stor del av byn ett bord av sorten k ger en plats åt där det gör mest nytta (0 när alla har en plats)
export function bordBrist(s: State, k: string) {
  const n = living(s).length, v = n ? bordVal(s, k) : undefined;
  return v ? Math.min(1, v.fyller / n) : 0;
}

// ---------- tillbehören (steg 2.2.14) ----------
// Ett tillbehör görs till en färdig station eller möbel och ligger sedan i den (Station.med): skinnfällen är ett täcke i
// halmbädden, och den som sover under den fryser mindre. Varje sort är en rad i registret TILLBEHOR: vilken station den hör
// till (till), tekniken man måste kunna (tek, samma id som tillbehöret, teknik.ts), materialet (av) och minuterna (min), och
// vad den gör (varme: så mycket mindre kyla för den som sover i möbeln). Den görs i handlingen tillbehor (task.tool = sorten)
// av den som har tid för handarbete, när projektet säger att byn har möbler som saknar den (projekt.ts). Materialet tas
// när arbetet är klart, så att inget går förlorat om det avbryts. Rivs huset försvinner tillbehöret med möbeln.
// texten om byns första: namnet och pronomenen efter den som gjorde det (ordlagret, steg 6.7.2)
const forstaText = (t: string, p: Person) => t.replace('{namn}', p.name).replace(/{hans}/g, hans(p)).replace(/{han}/g, han(p));
export interface TillbehorDef { namn: string; ikon: string; till: string | string[]; tek: string[]; av: Record<string, number>; min: number; varme?: number; vila?: number; gor: string; forsta: string; kar?: string } // kar = en tom behållare av den sorten byggs in (brännpannans stora lerkruka)
export const TILLBEHOR = {
  stekhall: { // steg 9.6.21 (matlagning.ts): kött och fisk steks med talg på hällen, som ligger på härden inne (steg 10.2.87)
    namn: 'Stekhäll', ikon: 'stekhall', till: 'hard', tek: ['stekhall'], av: RECEPT.stekhall.av, min: RECEPT.stekhall.min,
    gor: 'Lägger en flat sten på härden.',
    forsta: '{namn} lade byns första stekhäll på härden. Där steks köttet och fisken i talg.',
  },
  skinnfall: {
    namn: 'Skinnfäll', ikon: 'skinnfall', till: ['halmbadd', 'sang'], tek: ['skinnfall'], av: RECEPT.skinnfall.av, min: RECEPT.skinnfall.min, varme: STATION.fallVarme,
    gor: 'Lägger en skinnfäll i halmbädden.',
    forsta: '{namn} lade byns första skinnfäll i en halmbädd. Den som sover under den fryser mindre.',
  },
  ylletacke: { // steg 13.3.1: ett täcke av ylletyg, varmare än fällen; bara det varmaste tillbehöret i bädden värmer (tillbehorVarme)
    namn: 'Ylletäcke', ikon: 'ylletacke', till: ['halmbadd', 'sang'], tek: ['vavstol'], av: RECEPT.ylletacke.av, min: RECEPT.ylletacke.min, varme: STATION.tackeVarme,
    gor: 'Lägger ett ylletäcke i bädden.',
    forsta: '{namn} lade byns första ylletäcke i en bädd. Det värmer mer än en fäll.',
  },
  kudde: { // steg 13.3.1: en kudde av fjädrar i lintyg; värmer inte, men den som sover på den vilar fortare (tillbehorVila)
    namn: 'Fjäderkudde', ikon: 'kudde', till: ['halmbadd', 'sang'], tek: ['vavstol'], av: RECEPT.kudde.av, min: RECEPT.kudde.min, vila: STATION.kuddeVila,
    gor: 'Lägger en fjäderkudde i bädden.',
    forsta: '{namn} lade byns första fjäderkudde i en bädd. Den som sover på den vilar fortare.',
  },
  brannpanna: { // steg 10.7.26 (brygg.ts): en liten härd av sten under en stor lerkruka med lock och rör av lera, på bryggkaret
    namn: 'Brännpanna', ikon: 'brannpanna', till: 'bryggkar', tek: ['sprit'], av: RECEPT.brannpanna.av, min: RECEPT.brannpanna.min, kar: 'lerkruka_stor',
    gor: 'Bygger en brännpanna med lock och rör på bryggkaret.',
    forsta: '{namn} byggde byns första brännpanna på bryggkaret. Där bränns vin och öl till sprit.',
  },
} satisfies Record<string, TillbehorDef>;
export type TillbehorSlag = keyof typeof TILLBEHOR;
export const TILLBEHOR_LIST = Object.keys(TILLBEHOR) as TillbehorSlag[];
for (const [k, d] of Object.entries(TILLBEHOR as Record<string, TillbehorDef>)) ACTS.tillbehor.verktyg![k] = kortBygg(d.gor);
export const tillbehorDef = (k: string): TillbehorDef | undefined => (TILLBEHOR as Record<string, TillbehorDef>)[k];
// de färdiga stationer som tillbehöret hör till, och de av dem som saknar det
// det ett tillbehör ligger i: en station eller möbel, eller en härd, som är en eld (till: 'hard', steg 10.2.87)
type Hallare = Station | Fire;
const arEld = (h: Hallare): h is Fire => 'hearth' in h;
// om tillbehöret k passar stationen eller möbeln av sorten stk (steg 12.1.261): till är en sort eller en lista (skinnfällen i
// halmbädden och sängen, steg 12.4.3). Byn, projektet och stationens ruta frågar samma funktion
export const tillbehorPassar = (k: string, stk: string) => ([] as string[]).concat(tillbehorDef(k)?.till ?? []).includes(stk);
export const tillbehorStationer = (s: State, k: TillbehorSlag): Hallare[] => TILLBEHOR[k].till === 'hard' ? (s.eldar ?? []).filter(f => f.hearth === 'hard') : stationerOf(s).filter(t => isKlar(t) && tillbehorPassar(k, t.k));
export const utanTillbehor = (s: State, k: TillbehorSlag) => tillbehorStationer(s, k).filter(t => !t.med?.includes(k));
// bäddarna där någon i familjen sover och som saknar tillbehöret (steg 16.3.552): familjens egen brist
export const egnaUtanTillbehor = (s: State, k: TillbehorSlag, fam: readonly Person[]) => {
  const bor = new Set(fam.map(q => { const i = bedTile(s, q); return i === undefined ? undefined : stationRutor(s).at.get(i); }));
  return utanTillbehor(s, k).filter(t => !arEld(t) && bor.has(t));
};
// där man står vid den: framför stationen, eller vid härden
const hallareVid = (s: State, h: Hallare) => arEld(h) ? vidEld(s, h, 0, 1.3) : vidStation(h);
// p kan göra tillbehöret: p kan tekniken, det finns fler stationer som saknar det än de som redan gör det, och p kan få tag i
// materialet
// materialet p saknar till ett tillbehör av sorten k som någon station saknar (steg 6.1.17)
export function receptTillbehor(s: State, p: Person, k: TillbehorSlag): Recept | undefined {
  const d: TillbehorDef = TILLBEHOR[k];
  if (!d.tek.some(t => knows(p, t)) || utanTillbehor(s, k).length <= andraGor(s, 'tillbehor', p)) return undefined;
  return { av: d.av };
}
export function kanGoraTillbehor(s: State, p: Person, k: TillbehorSlag) {
  const d: TillbehorDef = TILLBEHOR[k];
  if (!d.tek.some(t => knows(p, t))) return false;
  const gor = andraGor(s, 'tillbehor', p), utan = utanTillbehor(s, k).length;
  return utan > gor && Object.entries(d.av).every(([m, n]) => getable(s, p, m) >= n + eldReserv(s, m)) && (!d.kar || !!tomtKar(s, d.kar, p));
}
// en tom och ledig behållare av sorten k som ingen använder (brännpannans kruka)
const tomtKar = (s: State, k: string, p: Person) => forstAv(p, tingOf(s).filter(t => t.k === k && !t.inne && !t.kok && !t.vaxt && t.ler === undefined && t.c > 0 && tingLedigt(s, t, p)));
// platsen dit den som gör tillbehöret går: framför den första stationen som saknar det
export function tillbehorSpot(s: State, k: TillbehorSlag) {
  const t = utanTillbehor(s, k)[0];
  return t ? hallareVid(s, t) : undefined;
}
// klart: materialet tas och tillbehöret läggs i den första stationen som saknar det (har någon annan hunnit före blir det
// nästa, och saknar ingen det längre blir det inget)
export function finishTillbehor(s: State, p: Person, tk: Task) {
  const k = tk.tool as TillbehorSlag, d = tillbehorDef(k);
  if (!d) return;
  const t = utanTillbehor(s, k)[0];
  const kar = d.kar ? tomtKar(s, d.kar, p) : undefined;
  if (!t || !Object.entries(d.av).every(([m, n]) => getable(s, p, m) >= n) || (d.kar && !kar)) return;
  for (const [m, n] of Object.entries(d.av)) takeMaterial(s, p, m, n);
  if (kar) s.ting = tingOf(s).filter(q => q !== kar); // krukan blir pannan
  (t.med ??= []).push(k);
  // byns statistik räknar dem (tillbehor_ + sorten), och den första står i loggen
  if (forstaGang(s, 'tillbehor_' + k)) { log(s, d.forsta.replace('{namn}', p.name), 'world', [p.id]); minnasFor(p, `Gjorde byns första ${d.namn.toLowerCase()}`, tekStorlek(d.tek)); }
}
// så mycket mindre kyla p får av tillbehören i möbeln hen sover i (0 = ingen skillnad), rum = rummet hen är i
export function tillbehorVarme(s: State, p: Person, rum: unknown) {
  const pd = p.task && ACTS[p.task.act];
  if (!rum || !s.stationer?.length || !pd?.vila || pd.plats !== 'sang' || p.task!.phase !== 'do') return 0;
  const t = stationRutor(s).at.get(tileOf(p.x, p.y));
  let v = 0;
  for (const k of t && isKlar(t) ? t.med ?? [] : []) v = Math.max(v, tillbehorDef(k)?.varme ?? 0);
  return v;
}
// så många gånger så fort p vilar av tillbehören i bädden hen sover i (kudden, steg 13.3.1; 1 = ingen skillnad)
export function tillbehorVila(s: State, p: Person) {
  const pd = p.task && ACTS[p.task.act];
  if (!s.stationer?.length || !pd?.vila || pd.plats !== 'sang' || p.task!.phase !== 'do') return 1;
  const t = stationRutor(s).at.get(tileOf(p.x, p.y));
  let v = 1;
  for (const k of t && isKlar(t) ? t.med ?? [] : []) v = Math.max(v, tillbehorDef(k)?.vila ?? 1);
  return v;
}
// täcker något tillbehör den som sover i bädden (fällen och täcket, det som värmer)? Ritningen frågar (stalle.ts)
export const tillbehorTacker = (t: Station) => (t.med ?? []).some(k => (tillbehorDef(k)?.varme ?? 0) > 0);

// ---------- redskapsplatserna (knivplatsen, bensylen) ----------
// redskapen av slaget k som hör till stationen, var de än är: platsen är upptagen också när vattnet står på den, och om stationen går
// att arbeta vid avgör stationFor, inte redskapet
export const redskapVid = (s: State, t: Station, k: string) => tingOf(s).filter(q => q.vid === t.id && iSlag(q.k, k)); // knivplatsen tar vilken kniv som helst (steg 12.2.5)
// ligger redskapet k i stationen där man gör act (sländan i vävstolen, steg 7.7.9)?
export const verktygVid = (s: State, act: Act, k: string) => { const t = stationFor(s, act); return !!t && redskapVid(s, t, k).length > 0; };
const platserFor = (t: Station, k: string) => stationDef(t.k)?.vid?.[k] ?? 0;
// så många platser för redskap av slaget k som står tomma i byns färdiga stationer
export function tommaPlatser(s: State, k: string) {
  let n = 0, vid: Map<number | undefined, number> | undefined; // redskapen av slaget k per station, räknade en gång och bara om någon station har en plats
  for (const t of stationerOf(s)) {
    const pl = isKlar(t) ? platserFor(t, k) : 0;
    if (pl <= 0) continue;
    if (!vid) { vid = new Map(); for (const q of tingOf(s)) if (iSlag(q.k, k)) vid.set(q.vid, (vid.get(q.vid) ?? 0) + 1); }
    n += Math.max(0, pl - (vid.get(t.id) ?? 0));
  }
  return n;
}
export const tommaKnivplatser = (s: State) => tommaPlatser(s, 'kniv');
// den första färdiga station som har en tom plats för slaget k
const tomPlats = (s: State, k: string) => stationerOf(s).find(t => isKlar(t) && redskapVid(s, t, k).length < platserFor(t, k));
// slagen som har en plats vid någon station
const VID_SLAG = [...new Set(STATION_LIST.flatMap(k => Object.keys((STATIONER[k] as StationDef).vid ?? {})))];
// ett redskap blir stationens: det är byns och ligger vid stationen när ingen använder det
function tillStation(k: Ting, t: Station) {
  k.vid = t.id; k.agare = BYN;
  if (k.hos === undefined && k.lass === undefined) Object.assign(k, vidRuta(t, k.k));
}
// rutan där redskapet av slaget k ligger vid stationen: varje slag på en egen ruta av stationens (scenens instrument, steg 4.3.2.2)
function vidRuta(t: Station, k: string) {
  const i = Math.max(0, Object.keys(stationDef(t.k)?.vid ?? {}).indexOf(k)), { w, h } = storlekAv(t);
  return { x: t.x + i % w, y: t.y + Math.min(h - 1, Math.floor(i / w)) };
}
// är (x, y) rutan där stationen t har sitt redskap? Den rutan är stationens också när redskapet är borta, så att lagret inte
// lägger något annat där (lager.ts, redskapsruta)
export const vidRutaAr = (t: Station, x: number, y: number) => Object.keys(stationDef(t.k)?.vid ?? {}).some(k => { const r = vidRuta(t, k); return r.x === x && r.y === y; });
// ett nytt redskap läggs vid stationen om en plats för det står tom (redskap.ts, toolDone). true = det lades där
export function nyttVid(s: State, k: Ting) {
  const t = tomPlats(s, k.k);
  if (!t) return false;
  tillStation(k, t);
  return true;
}
// en tom plats fylls med ett av byns redskap av det slaget som ligger i förrådet
export function fyllPlatser(s: State) {
  for (const slag of VID_SLAG) for (let t = tomPlats(s, slag); t; t = tomPlats(s, slag)) {
    const k = tingOf(s).find(q => q.k === slag && q.agare === BYN && q.vid === undefined && ingenHar(q) && tingNas(s, q));
    if (!k) break;
    tillStation(k, t);
  }
}
// ett redskap som hör till en station och som ingen har i handen läggs tillbaka där (lager.ts, placeTools). true = det ligger där.
// Finns inte stationen längre hör det inte till någon
export function tillbakaVid(s: State, k: Ting) {
  if (k.vid === undefined) return false;
  const t = stationById(s, k.vid);
  if (!t) { k.vid = undefined; return false; }
  Object.assign(k, vidRuta(t, k.k));
  return true;
}
// handlingen act är gjord en gång vid stationen: redskapet den kräver (kraver) slits så mycket. true = det gick sönder
export function slitVid(s: State, act: Act, v: number) {
  const t = stationFor(s, act), k = t && stationDef(t.k)?.kraver?.[act];
  return slitRedskap(s, k ? redskapVid(s, t, k).sort((a, b) => a.c - b.c)[0] : undefined, v);
}
// det redskap som ligger vid p:s station för act och som arbetet har en rad för (sågen vid klyvplatsen, steg 12.5.1), det som
// går fortast. Det gör arbetet så många gånger fortare som raden säger (redskapTal), och slits för varje sak som görs
export function redskapVidAct(s: State, act: Act, p?: Person) {
  const t = stationFor(s, act, p), rader = ACTS[act]?.redskap;
  if (!t || !rader) return undefined;
  const k = Object.keys(rader).filter(k => redskapVid(s, t, k).length).sort((a, b) => redskapTal(act, b).fart - redskapTal(act, a).fart)[0];
  return k ? { k, t, fart: redskapTal(act, k).fart } : undefined;
}
// n saker är gjorda vid stationen: redskapet som ligger där slits med n av så många som raden säger att det håller
export function slitRedskapVid(s: State, act: Act, n: number, p?: Person) {
  const r = redskapVidAct(s, act, p), h = r && ACTS[act].redskap![r.k].haller;
  return !!r && !!h && slitRedskap(s, redskapVid(s, r.t, r.k).sort((a, b) => a.c - b.c)[0], n / h);
}
export function slitRedskap(s: State, r: Ting | undefined, v: number) {
  if (!r) return false;
  r.c -= v / kvHaller(r); // ett bättre redskap håller längre (kvalitet.ts)
  if (r.c > 1e-9) return false;
  s.ting = tingOf(s).filter(q => q !== r);
  redskapSlitet(s, r.k); // det utslitna räknas som förbrukat (steg 10.11.9)
  const tr = SAKER[r.k]?.trasig;
  if (tr) count(s, tr.stat);
  return true;
}
// en station som bara får stå inne (inne i registret) men står ute, t.ex. en slöjdbänk byggd före v59, bärs in i ett hus
// när det finns plats och ingen arbetar vid den (Björn, efter v64). Kniven som hör till den följer med
// ---------- det som står i vägen (steg 3.10.1) ----------
// rutorna framför alla arbetsstationer, där man står och arbetar
function framRutor(s: State) {
  const fram = new Set<number>();
  for (const t of stationerOf(s)) for (const q of framfor(t)) fram.add(q.y * W + q.x);
  return fram;
}
// f räknat som om stationen t inte stod där (dess nya plats). Byggversionen räknas upp före och efter, så att inget som
// räknats utan den sparas
function utan<R>(s: State, t: Station, f: () => R): R {
  const alla = stationerOf(s);
  s.stationer = alla.filter(q => q !== t); s.byggV = (s.byggV ?? 0) + 1;
  try { return f(); } finally { s.stationer = alla; s.byggV = (s.byggV ?? 0) + 1; }
}
// stationen t står på en ny plats: redskapen som hör till den följer med
function flytta(s: State, t: Station, at: { x: number; y: number; rot?: 1; inne?: 1 }) {
  // den som sitter vid bordet och äter reser sig när bordet flyttas, och väljer en ny plats (steg 9.4.8)
  if (stationDef(t.k)?.platser) { const forr = new Set(bordPlatser(t).map(q => q.y * W + q.x)); for (const q of living(s)) if (q.task?.act === 'maltid' && forr.has(Math.floor(q.task.ty) * W + Math.floor(q.task.tx))) q.task.until = s.now; }
  if (t.delar?.length) { const dx = at.x - t.x, dy = at.y - t.y; const forr = t.delar; t.delar = (at.rot ? 1 : 0) !== (t.rot ? 1 : 0) ? delarIRad(t.k, at.x, at.y, at.rot)!.map((q, i) => ({ ...q, ...byggAv(forr[i]) })) : t.delar.map(q => ({ ...q, x: q.x + dx, y: q.y + dy })); } // delarna följer med (steg 9.4.1)
  t.x = at.x; t.y = at.y;
  if (at.rot) t.rot = 1; else delete t.rot;
  if (at.inne) t.inne = 1; else delete t.inne;
  for (const k of tingOf(s)) if (k.vid === t.id && k.hos === undefined && k.lass === undefined) Object.assign(k, vidRuta(t, k.k)); // var och en på sin ruta, inte alla på samma
  stationPaMarken(s, t);
  s.byggV = (s.byggV ?? 0) + 1; // stationen står på ett nytt ställe: vägarna och platserna räknas om
}
// stationerna som tagits bort: det som låg i dem (en kista, ett redskapsställ, stationens kniv) får en ny plats var, ett på
// varje ruta, av placeTools i slutet av steget, så att inte flera saker blir liggande på samma ruta (vakten i kor.ts). Satserna
// i dem hamnar på marken (satsUt, steg 16.3.450)
function tomt(s: State, borta: Station[], brann = false) {
  s.byggV = (s.byggV ?? 0) + 1; // rutorna där de stod är fria
  for (const t of borta) satsUt(s, t, brann);
  for (const k of tingOf(s)) if (borta.some(t => t.id === k.vid)) { k.vid = undefined; if (k.hos === undefined && k.lass === undefined) k.x = k.y = undefined; }
  for (const t of borta) if (stationDef(t.k)?.forvar?.redskap) stallBorta(s, t.x, t.y);
}
// stationen t tas bort. brann = den har brunnit upp (brand.ts), och det som låg i den också
export function taBort(s: State, t: Station, brann = false) {
  if (t.k === 'bikupa' && (t.bi ?? 0) > 0) retaBo(s, 'kupa', t.x + 0.5, t.y + 0.5, 0, undefined, Math.min(1, t.bi! / BIN.rymmer)); // kupan som välts, rivs eller blåser sönder (steg 10.10.27)
  s.stationer = stationerOf(s).filter(q => q !== t);
  tomt(s, [t], brann);
  touch(s);
}
// En möbel eller station som står framför en arbetsstation (på rutan där man står och arbetar), i ett hus ingång eller så att
// golvet i huset inte nås från dörren (steg 12.1.36), flyttas till en plats där den får stå, en i timmen och när ingen står på
// den eller arbetar vid den. Får den ingen plats tas den isär. Förvaringen flyttas bara ur ingången (den tas annars isär i
// utanLager), och grillen och brasorna står vid sin eld. Den som inte fick plats att växa där den står (matt) flyttas likadant. Det händer i byar som sparades innan rutan framför hölls fri (3.6.6)
// och golvet i husen hölls fritt
const iIngangen = (s: State, t: Station) => { const { w, h } = storlekAv(t); return t.inne && iIngang(s, t.x, t.y, w, h); };
// stänger t in en del av golvet: rummet nås inte med den men utan den
function stangerGolv(s: State, t: Station) {
  const d = stationDef(t.k), r = stationRum(s, t);
  return !!r && !d?.golv && !golvNas(s, r) && utan(s, t, () => golvNas(s, r));
}
// en av byns stationer i ett företags hus (ställd där innan företagets hus hölls åt företaget, steg 14.1.6)
const iForetag = (s: State, t: Station) => t.inne && allmanInne(t.k) && husAv(s, t)?.fn === 'naringshus';
// en station som bara står i ett företags rum (disken och varubordet) men står utanför (steg 15.1.16)
const utanforForetag = (s: State, t: Station) => !!stationDef(t.k)?.foretag && (!t.inne || husAv(s, t)?.fn !== 'naringshus');
function iVagen(s: State) {
  const fram = framRutor(s);
  const t = [...stationerOf(s)].reverse().find(t => { // den senast byggda först: när två saker tillsammans stänger in golvet står den senare fel
    const d = stationDef(t.k);
    if (!d || !isKlar(t) || t.flytt || t.isar || d.eld || d.brasa || d.forvar && !iIngangen(s, t)) return false; // ett mål som redan finns står kvar (steg 16.1.159)
    const { w, h } = storlekAv(t), rutor = rutorAv(t.x, t.y, w, h);
    if (!rutor.some(q => fram.has(q.y * W + q.x)) && !iIngangen(s, t) && !(arbetar(d) && !framStar(s, t.x, t.y, w, h)) && !(t.inne && stangerGolv(s, t)) && !iForetag(s, t) && !utanforForetag(s, t) && !t.matt) return false;
    return !nagonArbetar(s, t) && !living(s).some(p => rutor.some(q => q.x === Math.floor(p.x) && q.y === Math.floor(p.y)));
  });
  if (!t) return;
  const at = utan(s, t, () => stationSite(s, t.k, byId(s, t.ag)));
  count(s, 'station i vägen');
  // någon bär den dit den får stå, eller plockar isär den (steg 16.1.159); scenen bärs aldrig (steg 8.1.16)
  stationMal(s, t, t.k === 'scen' ? undefined : at, 'vagen');
}
// ---------- dragningen mot mitten: stationerna ute (steg 9.4.8, Byggplanen: Dragningen mot mitten) ----------
// Varje gång någon börjar arbeta vid en station räknas det (stationBrukad, val.ts) och glöms långsamt. Att flytta en station ute
// som en helhet är ett projekt (projekt.ts): värdet är hur mycket den används gånger hur mycket närmare den nya platsen ligger
// dem som använder den, räknat från tyngdpunkten av husen där folk sover och lagerplatserna, och kostnaden arbetet med flytten.
// En station som står ensam när husen omkring den försvunnit får därför ett högt värde. Räknas en gång i timmen och sparas i byn
const brukatNu = (s: State, t: Station) => (t.brukat ?? 0) * Math.exp(-(s.now - (t.brukatT ?? s.now)) / (STATION.brukatDygn * DAY));
export function stationBrukad(s: State, t: Station) { t.brukat = brukatNu(s, t) + 1; t.brukatT = s.now; }
function tyngdpunkt(s: State) {
  const pts = [...housesOf(s).filter(h => h.klar && fnOf(h).sover).map(h => ({ x: h.x + h.w / 2, y: h.y + h.h / 2 })), ...zonesOf(s).filter(z => z.hus === undefined).map(z => ({ x: z.x + z.w / 2, y: z.y + z.h / 2 }))];
  if (!pts.length) { const m = bynsMitt(s); return { x: m.x + 0.5, y: m.y + 0.5 }; }
  return { x: pts.reduce((a, q) => a + q.x, 0) / pts.length, y: pts.reduce((a, q) => a + q.y, 0) / pts.length };
}
export function stationFlyttTimme(s: State) {
  const c = tyngdpunkt(s);
  let bast: { id: number; x: number; y: number; rot?: 1; vinst: number } | undefined;
  for (const t of stationerOf(s)) {
    const d = stationDef(t.k);
    if (!d || !isKlar(t) || t.flytt || t.isar || t.inne || d.inne || d.forvar || d.eld || d.brasa || d.utkant || d.sover || d.pynt || d.mobel) continue;
    const b = brukatNu(s, t);
    if (b < 1) continue;
    // vinsten är högst b gånger avståndet nu (den nya platsen kan inte vara närmare än tyngdpunkten), så platsen söks bara
    // där den kan bli den bästa (steg 10.2.108: samma val, utan att stationSite räknas i onödan)
    const { w, h } = storlekAv(t), fore = Math.hypot(t.x + w / 2 - c.x, t.y + h / 2 - c.y);
    if (fore < STATION.flyttMinste || (bast && b * fore <= bast.vinst)) continue;
    const at = utan(s, t, () => stationSite(s, t.k, byId(s, t.ag)));
    if (!at || 'inne' in at && at.inne) continue;
    const n = storlek(t.k, at.rot), efter = Math.hypot(at.x + n.w / 2 - c.x, at.y + n.h / 2 - c.y);
    if (efter > fore - STATION.flyttMinste) continue;
    const vinst = b * (fore - efter);
    if (!bast || vinst > bast.vinst) bast = { id: t.id, x: at.x, y: at.y, ...(at.rot ? { rot: 1 as const } : {}), vinst };
  }
  // den bästa får målet att bäras närmare, eller plockas isär och byggas på nytt (steg 16.1.159)
  const t = bast && stationById(s, bast.id);
  if (t && bast) stationMal(s, t, { x: bast.x, y: bast.y, ...(bast.rot ? { rot: 1 as const } : {}) }, 'narmare', bast.vinst);
}
// ---------- en sort som vuxit (steg 16.3.467) ----------
// Sorten k har fått större mått i registret än forr, som stationerna i en sparad by byggdes med. Den som får stå i sin nya storlek runt
// rutorna den redan har (staUte ute, som en ny station; inne på ledigt golv som nås från dörren) växer där, helst med samma rutor framför
// sig, så att den som arbetar där står kvar. Den andra behåller sina gamla mått (matt) tills den flyttas som det som står i vägen (iVagen)
export function vaxStationer(s: State, k: string, forr: { w: number; h: number }) {
  const alla = stationerOf(s).filter(t => t.k === k && !t.delar?.length);
  for (const t of alla) t.matt = { ...forr };
  s.byggV = (s.byggV ?? 0) + 1;
  for (const t of alla) {
    const g = storlekAv(t), n = storlek(k, t.rot);
    const at = utan(s, t, () => {
      const egna = new Set(rutorAv(t.x, t.y, g.w, g.h).map(q => q.y * W + q.x)), upp = upptagna(s); // redskapen som hör till den ligger på dess egna rutor
      for (const i of egna) upp.delete(i);
      const ute = staUte(s, k, upp), r = t.inne ? roomAt(s, t.x, t.y) : undefined, rum = r && new Set(r.tiles);
      const inne = (x: number, y: number) => !!r && !!rum && rutorAv(x, y, n.w, n.h + 1).every(q => egna.has(q.y * W + q.x) || golvFri(s, rum, q.x, q.y)) && !iIngang(s, x, y, n.w, n.h) && golvNas(s, r, rutorAv(x, y, n.w, n.h).map(q => q.y * W + q.x));
      for (let y = t.y + g.h - n.h; y <= t.y; y++) for (let x = t.x + g.w - n.w; x <= t.x; x++) if (t.inne ? inne(x, y) : ute(x, y, t.rot) !== undefined) return { x, y };
      return undefined;
    });
    if (!at) continue;
    delete t.matt;
    flytta(s, t, { ...at, rot: t.rot, inne: t.inne });
  }
}
// ---------- flytten (steg 16.1.159) ----------
// Ingen station eller möbel flyttas av sig själv. Systemen som vill ha den någon annanstans sätter ett mål på den: t.flytt (bäras
// dit) när den starkaste levande vuxna orkar dess vikt (viktAv och capacity), annars t.isar (plockas isär). Projektet flytta
// (projekt.ts) väljs som andra projekt, med värdet ur skälets rad i FLYTTSKAL. Den som bär (baraStation) lyfter den, och den står
// då inte på kartan utan i bärarens uppgift (task.station) tills hen ställer ner den; den som plockar isär (taIsar) arbetar
// hälften av byggtiden och får hälften av materialet tillbaka
export const FLYTTSKAL = {
  vagen: { text: 'stod i vägen', varde: 1 }, // framför en bänk, i ingången, där ett hus ska byggas (iVagen, byggplan.ts)
  inne: { text: 'skulle stå inne', varde: 0.8 }, // barIn och scenIn
  agare: { text: 'skulle stå där ägaren sover', varde: 0.8 }, // bädden och kistan (inredningen)
  rum: { text: 'stod i ett rum där den inte får stå', varde: 0.8 }, // steg 16.1.160
  narmare: { text: 'stod långt från dem som använder den', varde: 0 }, // steg 9.4.8: värdet är vinsten (vinst / STATION.flyttFull)
} as const satisfies Record<string, { text: string; varde: number }>;
export type FlyttSkal = keyof typeof FLYTTSKAL;
// den starkaste levande vuxna orkar bära t
const starkast = (s: State) => living(s).reduce((m, p) => !p.gast && ageOf(p, s.now) >= ALDER.vuxen ? Math.max(m, capacity(s, p)) : m, 0);
export const kanBaras = (s: State, t: Station) => viktAv(t) <= starkast(s);
// målet: bäras till at om någon orkar, annars plockas isär. Ett mål som redan finns står kvar
export function stationMal(s: State, t: Station, at: { x: number; y: number; rot?: 1; inne?: 1 } | undefined, skal: FlyttSkal, vinst?: number) {
  if (t.flytt || t.isar) return;
  malV++;
  if (at && kanBaras(s, t)) t.flytt = { x: at.x, y: at.y, ...(at.rot ? { rot: 1 as const } : {}), ...(at.inne ? { inne: 1 as const } : {}), skal, ...(vinst ? { vinst } : {}) };
  else { t.isar = skal; if (vinst) t.isarVinst = vinst; }
  count(s, 'flyttMal_' + skal);
}
// en station som står där ett hus ska byggas (byggplan.ts): bärs till en ny plats eller plockas isär; huset väntar på rutorna
export const flyttUrVagen = (s: State, t: Station) => stationMal(s, t, utan(s, t, () => stationSite(s, t.k, byId(s, t.ag))), 'vagen');
// värdet av ett mål (0 till 1); malVarde = värdet av stationens mål, att bäras eller plockas isär
export const flyttVarde = (m: { skal: FlyttSkal; vinst?: number }) => m.skal === 'narmare' ? Math.min(1, (m.vinst ?? 0) / STATION.flyttFull) : FLYTTSKAL[m.skal].varde;
const malVarde = (t: Station) => t.flytt ? flyttVarde(t.flytt) : t.isar ? flyttVarde({ skal: t.isar, vinst: t.isarVinst }) : 0;
// den som vill ha bort stationen t vill att den töms först: tömningen ärver värdet av flytten (0 när den står kvar; steg 16.3.450)
export const flyttArv = (t: Station) => malVarde(t);
const tagen = (s: State, t: Station, p?: Person) => upptagen(s, p, ['baraStation', 'taIsar'], q => q.ref === t.id || q.station?.id === t.id);
// det p kan göra: det mål som är värt mest, som ingen annan redan tagit och som p orkar bära
export function flyttJobb(s: State, p: Person) {
  let b: { t: Station; isar: boolean; v: number } | undefined;
  const orkar = capacity(s, p);
  for (const t of stationerOf(s)) {
    if (!t.flytt && !t.isar || !isKlar(t) || tagen(s, t, p) || nagonArbetar(s, t, p)) continue;
    if (t.flytt && viktAv(t) > orkar) continue;
    if (vantar(s, t)) continue;
    const v = malVarde(t);
    if (!b || v > b.v) b = { t, isar: !t.flytt, v };
  }
  return b;
}
// en station som ska plockas isär eller bäras väntar tills det som ligger i den är klart och uttaget och elden i den har slocknat
// (SATSER, steg 16.3.450)
const vantar = (s: State, t: Station) => skaBort(t) && harSats(s, t);
// det mest värda målet som inte väntar: projektets brist och kostnad räknas på den (PROJEKT.flytta)
export const flyttStorst = (s: State) => { let b: Station | undefined, bv = 0; for (const t of stationerOf(s)) { if (vantar(s, t) || !isKlar(t)) continue; const v = malVarde(t); if (v > bv) { bv = v; b = t; } } return b; };
// byns brist: det mest värda målet
export const flyttBrist = (s: State) => { const t = flyttStorst(s); return t ? malVarde(t) : 0; };
// framme vid stationen och lyftet är klart (KLAR för baraStation): det som ligger i den läggs på rutan, och den står inte längre på
// kartan utan bärs (task.station); sedan går hen till målet. Nere igen (task.nere): den står på målet
export function baraKlar(s: State, p: Person, tk: Task) {
  if (tk.station) { stallNer(s, p, tk); return; }
  const t = stationById(s, tk.ref);
  if (!t?.flytt || !isKlar(t) || viktAv(t) > capacity(s, p) || vantar(s, t) || nagonArbetar(s, t, p, true)) { // något har lagts i den under tiden, eller någon arbetar där (steg 16.3.450)
    tk.until = s.now; return;
  }
  const kvar = tingOf(s).filter(k => k.vid === t.id && k.hos === undefined && k.lass === undefined && k.x !== undefined).map(k => [k, k.x, k.y] as const);
  taBort(s, t);
  for (const [k, x, y] of kvar) stallTing(s, k, x!, y!);
  delete t.matt; // den ställs ner i sin nya storlek (steg 16.3.467)
  tk.station = t; tk.stationVikt = viktAv(t);
  const { w, h } = storlek(t.k, t.flytt.rot);
  const mal = freeNear(s, t.flytt.x + w / 2, t.flytt.y + h + 0.3); // framför målet, eller närmaste ruta där man kan stå
  tk.phase = 'back'; tk.tx = mal.x; tk.ty = mal.y; tk.why = `Bär ${bestamd(stationDef(t.k)!.namn, stationDef(t.k)!.ett)[0]}`;
}
// framme vid målet (LAMNA för baraStation): hen ställer ner den, det tar STATION.lyftMin
export function baraFramme(s: State, p: Person, tk: Task) {
  if (!tk.station) { p.task = undefined; return; }
  tk.phase = 'do'; tk.until = s.now + STATION.lyftMin * MIN;
}
// möbeln ställs på målet, eller på närmaste lediga ruta om målet tagits (målet söks då igen av systemen som satte det)
function stallNer(s: State, p: Person, tk: Task) {
  const t = tk.station!, m = t.flytt, d = stationDef(t.k)!, fran = husById(s, roomAt(s, t.x, t.y)?.hus ?? -1);
  tk.station = undefined; tk.stationVikt = undefined;
  const { w, h } = m ? storlek(t.k, m.rot) : storlekAv(t);
  // målet inne prövas som när platsen valdes (golvFri), målet ute med ledig
  const r = m?.inne ? roomAt(s, m.x, m.y) : undefined, rum = r && new Set(r.tiles);
  const ok = !!m && rutorAv(m.x, m.y, w, h).every(q => m.inne ? !!rum && golvFri(s, rum, q.x, q.y) : ledig(s, q.x, q.y));
  malV++;
  if (m && ok) { t.flytt = undefined; (s.stationer ??= []).push(t); flytta(s, t, m); }
  else { slappStation(s, p, t); t.flytt = undefined; } // målet var taget: systemen som satte det söker ett nytt
  p.task = undefined;
  if (!ok) return;
  if (d.sover && m?.skal === 'agare') count(s, 'baddBuren');
  const till = husById(s, stationRum(s, t)?.hus ?? -1), namn = bestamd(d.namn, d.ett)[0];
  count(s, 'stationBuren'); if (m?.skal === 'narmare') count(s, 'stationFlyttadIn'); if (m?.skal === 'rum') count(s, 'stationFelRum');
  log(s, `${p.name} bar ${namn}${fran ? ` från ${husIMening(fran.namn)}` : ''}${till ? ` till ${husIMening(till.namn)}` : ''}.`, 'world', [p.id]);
}
// den som bär avbryts (en fara, döden; avbryt i lager.ts): möbeln ställs på närmaste lediga ruta och målet står kvar, så att
// någon annan bär den vidare
export function slappStation(s: State, p: Person, t: Station) {
  const { w, h } = storlekAv(t), x0 = Math.floor(p.x), y0 = Math.floor(p.y);
  let at: { x: number; y: number } | undefined;
  for (let r = 0; r < 12 && !at; r++) for (let dy = -r; dy <= r && !at; dy++) for (let dx = -r; dx <= r && !at; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const x = x0 + dx, y = y0 + dy;
    if (rutorAv(x, y, w, h).every(q => inMap(q.x, q.y) && ledig(s, q.x, q.y))) at = { x, y };
  }
  const m = t.flytt;
  t.x = at?.x ?? x0; t.y = at?.y ?? y0; delete t.inne; if (bitAt(s, t.x, t.y)?.k === 'golv') t.inne = 1;
  if (t.delar?.length) t.delar = undefined;
  (s.stationer ??= []).push(t); stationPaMarken(s, t); s.byggV = (s.byggV ?? 0) + 1;
  if (m && m.x === t.x && m.y === t.y) t.flytt = undefined;
  count(s, 'stationSlappt');
}
// isärtagningen är klar (KLAR för taIsar): som rivStation, hälften av materialet kommer tillbaka
export function isarKlar(s: State, p: Person, tk: Task) {
  const t = stationById(s, tk.ref);
  if (!t?.isar || vantar(s, t) || nagonArbetar(s, t, p, true)) return; // något har lagts i den under tiden, eller någon arbetar där (steg 16.3.450)
  const d = stationDef(t.k)!, h = husById(s, stationRum(s, t)?.hus ?? -1), skal = FLYTTSKAL[t.isar];
  // tillbehören (brännpannan på bryggkaret, steg 16.1.161) lyfts av och ställs i förrådet: krukan och materialet
  for (const k of t.med ?? []) { const td = tillbehorDef(k); if (!td) continue; if (td.kar) newTing(s, td.kar, 1, t.ag ?? 0); for (const [m, n] of Object.entries(td.av)) put(s, m, n); }
  t.med = undefined;
  if (d.forvar) { const kvar = tingOf(s).filter(k => k.vid === t.id && k.hos === undefined && k.lass === undefined && k.x !== undefined).map(k => [k, k.x, k.y] as const); rivStation(s, t, ''); for (const [k, x, y] of kvar) stallTing(s, k, x!, y!); }
  else rivStation(s, t, '');
  s.log.pop(); // rivStation loggar texten; här skrivs den med namnet
  count(s, 'stationIsar'); if (t.isar === 'rum') count(s, 'stationFelRum');
  log(s, `${p.name} plockade isär ${bestamd(d.namn, d.ett)[0]}${h ? ` i ${husIMening(h.namn)}` : ''}, eftersom ${d.ett ? 'det' : 'den'} ${skal.text}.`, 'world', [p.id]);
}
// ---------- testläget (steg 3.10.1) ----------
// spelaren tar bort en station eller möbel
export function taBortStation(s: State, t: Station) {
  // det som låg i en kista eller på en hylla blir liggande på rutan (steg 4.5.7.8)
  const kvar = tingOf(s).filter(k => k.vid === t.id && k.hos === undefined && k.lass === undefined && k.x !== undefined).map(k => [k, k.x, k.y] as const);
  taBort(s, t);
  for (const [k, x, y] of kvar) stallTing(s, k, x!, y!);
  log(s, `${stationDef(t.k)?.namn ?? 'En station'} togs bort i testläget.`, 'world');
}
// spelaren flyttar den så att hörnet uppe till vänster hamnar på rutan (x, y): på golv i ett hus eller på mark där saker
// kan ligga (lager.ts), där ingen annan station och ingen sittplats står. Byns regler gäller sedan som vanligt (det som ska
// stå inne bärs in, förvaringen utanför ett lager tas isär). false = den fick inte plats
// en ruta där en station kan stå när den flyttas i testläget: ingen annan station eller sittplats där, och golv i ett rum eller fri mark
// (utomSitt: en sittplats hindrar inte)
function flyttRutaOk(s: State, x: number, y: number, utomSitt = false) {
  if (!inMap(x, y) || stationAt(s, x, y) || !utomSitt && sittAt(s, x, y)) return false;
  const b = bitAt(s, x, y);
  return b ? b.k === 'golv' && !!roomAt(s, x, y) : usable(s, x, y, true, utomSitt);
}
// får stationen plats där den står: varje ruta ledig, och under tak om den hör till ett rum (inne). Dockan under hirdhusets
// tak står kvar som ute, och en annan stations sittplats hindrar inte: de stod så förut (minnesbilden i den väckta byn, steg 16.3.453)
export const stationRyms = (s: State, t: Station) => delarAv(t).every(q => rutorAv(q.x, q.y, q.w, q.h).every(o => flyttRutaOk(s, o.x, o.y, true) && (!t.inne || roofed(s, o.x, o.y))));
export function flyttaStation(s: State, t: Station, x: number, y: number) {
  const rutor = delarAv(t).flatMap(q => rutorAv(q.x - t.x + x, q.y - t.y + y, q.w, q.h)); // alla delar flyttas lika långt (steg 9.4.1)
  const ok = utan(s, t, () => rutor.every(q => flyttRutaOk(s, q.x, q.y)));
  if (!ok) return false;
  flytta(s, t, { x, y, rot: t.rot ? 1 : undefined, inne: bitAt(s, x, y) ? 1 : undefined });
  log(s, `${stationDef(t.k)?.namn ?? 'En station'} flyttades i testläget.`, 'world');
  return true;
}
// testläget (steg 9.4.2): en del flyttas så att dess hörn uppe till vänster hamnar på (x, y), eller vrids ett kvarts varv där den
// står, med samma regler som när hela stationen flyttas. false = den fick inte plats
export function flyttaDel(s: State, t: Station, i: number, x: number, y: number, vrid = false, logga = true) {
  const r = delarAv(t)[i];
  if (!t.delar?.length || !r?.del) return false;
  const rot = vrid ? (r.rot ? undefined : 1 as const) : r.rot, w = rot ? r.del.h : r.del.w, h = rot ? r.del.w : r.del.h;
  const ok = utan(s, t, () => rutorAv(x, y, w, h).every(q => flyttRutaOk(s, q.x, q.y)) && delarAv(t).every(o => o.i === i || o.x + o.w <= x || x + w <= o.x || o.y + o.h <= y || y + h <= o.y));
  if (!ok) return false;
  t.delar[i] = { x, y, ...(rot ? { rot } : {}), ...byggAv(t.delar[i]) };
  horn(t); stationPaMarken(s, t);
  s.byggV = (s.byggV ?? 0) + 1;
  if (logga) log(s, `${r.del.namn} ${vrid ? 'vreds' : 'flyttades'} i testläget.`, 'world');
  return true;
}
// delens bygge (steg 12.1.17): arbetet kvar och om materialet är taget följer med när delen flyttas
const byggAv = (q?: { kvar?: number; mat?: 1 }) => ({ ...(q?.kvar ? { kvar: q.kvar } : {}), ...(q?.mat ? { mat: q.mat } : {}) });
// ---------- ägandet i husen (steg 3.10.2) ----------
// En bädd och en kista har alltid en ägare och delas inte. En bädd utan ägare, eller vars ägare är borta, blir dens som
// sover i den (boende i byggnader.ts), och en kista tas över som förut (kistorna). Ingen bygger möbler i någon annans hus
// (farBygga): i ett familjehus bygger bara familjen. Det byn äger gemensamt (allt utom bäddarna och kistorna) får stå kvar
// var det står. En bädd eller kista står där ägaren får sova: i familjens hus, eller i byns hus där man sover. Gör den inte
// det (familjen har flyttat till ett eget hus, eller huset har ärvts eller blivit byns) bärs den dit; får den inte plats där
// lämnar ägaren bädden åt den som sover där, utom i någon annans hus: där tas den isär. En kista flyttas bara ut ur någon
// annans hus (dit där ägaren sover, annars tas den isär); annars står den kvar där den byggdes. Varje sak prövas en gång,
// så att inget söks om varje timme
export const farBygga = (s: State, h: Hus | undefined, p?: Person) => h?.ag === undefined || !!p && familjOf(s, h.ag).includes(p);
// huset där en station som står inne står
export const husAv = (s: State, t: Station) => husById(s, stationRum(s, t)?.hus);
// står bädden där ägaren o får sova: i familjens hus, annars i byns hus där man sover
function ratt(s: State, t: Station, h: Hus | undefined, o: Person) {
  const r = stationRum(s, t); if (r && !rumFnOf(s, r).sover) return false; // ingen sover i köket (steg 16.3.5)
  const i = sovPlats(s, o); if (h && i !== undefined && roomAt(s, i % W, Math.floor(i / W))?.hus === h.id) return true; // den som inte fick plats i familjens hus sover här (steg 13.10.21)
  const egen = sovHus(s, o);
  return egen !== undefined ? h?.id === egen : !!h && h.ag === undefined && !!fnOf(h).sover;
}
// den som sover i bädden t och inte har någon annan blir dess ägare
function agaBadd(s: State, t: Station) {
  const o = byId(s, t.ag);
  if (o && alive(o) && living(s).includes(o)) return;
  const i = t.y * W + t.x, q = living(s).find(q => sovPlats(s, q) === i);
  if (q && !baddOf(s, q)) { t.ag = q.id; touch(s); }
}
// p:s bädd
export const baddOf = (s: State, p: Person) => stationerOf(s).find(t => t.ag === p.id && !!stationDef(t.k)?.sover);
function inredningen(s: State) {
  for (const t of [...stationerOf(s)]) {
    const d = stationDef(t.k);
    if (!d || !t.inne || !isKlar(t) || t.flytt || t.isar || !d.sover && !d.forvar?.privat && !d.pynt) continue;
    const o = byId(s, t.ag);
    if (!o || !alive(o) || !living(s).includes(o)) continue;
    const h = husAv(s, t), annans = h?.ag !== undefined && !familjOf(s, h.ag).includes(o);
    if (!h || (d.sover ? ratt(s, t, h, o) : !annans)) continue; // utan rum (en vägg har rasat) väntar den tills väggen lagats
    const egen = sovHus(s, o), namn = d.namn.toLowerCase();
    const at = utan(s, t, () => d.sover ? siteInne(s, t.k, undefined, q => egen !== undefined ? q.id === egen : q.ag === undefined) : siteKista(s, t.k, o));
    count(s, 'möbel utflyttad');
    if (at) { stationMal(s, t, at, 'agare'); continue; } // någon bär den dit (steg 16.1.159)
    if (!annans) { t.ag = undefined; touch(s); count(s, 'baddLamnad'); log(s, `${o.name} lämnade ${sinOrd(d)} ${namn} i ${h ? husIMening(h.namn) : 'huset'} åt den som sover där.`, 'world', [o.id]); continue; }
    stationMal(s, t, undefined, 'agare'); // den plockas isär (steg 16.1.159)
  }
  for (const t of stationerOf(s)) if (stationDef(t.k)?.sover && isKlar(t)) agaBadd(s, t);
}
// en station i ett rum där den inte får stå (steg 16.1.160): ett hus som bytt funktion behåller det som står i det. Den bärs
// dit siteInne ger plats (en bädd med levande ägare dit ägaren sover) eller plockas isär. En bädd vars ägare inte lever blir
// utan ägare. Förvaringen har egna regler och prövas inte här. Prövas när husen ändras (s.byggV)
const FELRUM_V = new WeakMap<State, number>();
function felRum(s: State) {
  const v = s.byggV ?? 0;
  if (FELRUM_V.get(s) === v) return;
  FELRUM_V.set(s, v);
  for (const t of [...stationerOf(s)]) {
    const d = stationDef(t.k);
    if (!d || !t.inne || !isKlar(t) || d.forvar) continue; // varje färdig station inne, också de som bara ibland ställs inne (bordet i salen)
    if (d.sover && t.ag !== undefined) { const o = byId(s, t.ag); if (!o || !alive(o) || !living(s).includes(o)) t.ag = undefined; }
    if (t.flytt || t.isar) continue;
    const r = stationRum(s, t), h = r && husById(s, r.hus);
    if (!r || !h || !h.klar || rumPassar(s, d, r, h, true)) continue;
    const o = d.sover ? byId(s, t.ag) : undefined, egen = o && sovHus(s, o);
    stationMal(s, t, utan(s, t, () => siteInne(s, t.k, undefined, d.sover ? (q => egen !== undefined ? q.id === egen : q.ag === undefined) : undefined)), 'rum'); // en bädd: ägarens hus, annars ett hus utan ägare (som inredningen)
  }
}
// scenen flyttar in (steg 7.2.7 och 8.1.16): står den ute och byn har en samlingssal med plats rivs den, och en ny byggs i salen, som blir
// en gillesal. Inte medan någon uppträder på den
function scenIn(s: State) {
  const t = stationerOf(s).find(q => q.k === 'scen' && !q.inne && isKlar(q));
  if (!t || s.fram?.scen === t.id) return;
  if (!samlingRum(s)) return;
  const at = utan(s, t, () => { const sal = samlingRum(s); return sal && siteInne(s, t.k, sal); }); // rummen räknas om när scenen är borta
  if (!at) return;
  if (!t.flytt && !t.isar) stationMal(s, t, undefined, 'inne'); // scenen plockas isär och byggs upp igen i salen (steg 16.1.159)
}
// en station rivs (för ett hus, steg 10.2.77, när scenen flyttas eller förbjuds, steg 8.1.16, eller när anfallare slår sönder den):
// den tas isär, en eld i den släcks, och en del av materialet kommer tillbaka som när ett hus rivs. Projekten bygger den
// igen på en ny plats när behovet och värdet finns kvar; scenens instrument blir kvar i byn
export function rivStation(s: State, t: Station, text: string) {
  taBort(s, t);
  if (!t.utanMat) for (const [k, n] of Object.entries(stationDef(t.k)!.av)) { const m = Math.floor(n * HUS.rivTillbaka); if (m > 0) put(s, k, m); } // det påbörjade utan material ger inget tillbaka
  log(s, text, 'world');
}
export function rivScenen(s: State, text: string) { const t = stationerOf(s).find(q => q.k === 'scen'); if (t) rivStation(s, t, text); }
function barIn(s: State) {
  for (const t of s.stationer ?? []) {
    const d = stationDef(t.k);
    if (!d?.inne || t.inne || !isKlar(t) || t.flytt || t.isar || nagonArbetar(s, t)) continue;
    const at = siteInne(s, t.k);
    if (!at) continue;
    stationMal(s, t, { ...at, inne: 1 }, 'inne'); // någon bär in den, eller plockar isär den om den är för tung (steg 16.1.159)
  }
}
// stationen stod inne i ett hus som rivits: rutan har inget golv i ett hus längre. Efter en rasad vägg är rummet borta
// (roomAt) tills väggen lagats, men huset står kvar
const iRivetHus = (s: State, t: Station) => { const b = bitAt(s, t.x, t.y); return b?.k !== 'golv' || !husById(s, b.hus); };
// varje timme: tomma redskapsplatser fylls, det egna läggs i kistorna, en station som ska stå inne men står ute bärs in, en
// bädd eller kista som inte står där ägaren sover flyttas dit och bäddarna får ägare, det som står i vägen flyttas, och det
// som stod inne i ett hus som rivits försvinner
export function stepStationer(s: State) {
  if (!s.stationer?.length) return;
  fyllPlatser(s);
  kistorna(s);
  barIn(s);
  scenIn(s);
  inredningen(s);
  felRum(s);
  iVagen(s);
  utanLager(s);
  const borta = s.stationer.filter(t => t.inne && iRivetHus(s, t));
  if (!borta.length) return;
  s.stationer = s.stationer.filter(t => !borta.includes(t));
  tomt(s, borta);
  touch(s);
  for (const t of borta) log(s, `${stationDef(t.k)?.namn ?? 'En station'} försvann när huset revs.`, 'world');
}
// namnet efter 'byns första': adjektivet i bestämd form ('lilla bord'; steg 4.5.1.4)
const forstaForm = (namn: string) => namn.toLowerCase().replace(/^litet /, 'lilla ').replace(/^(\p{L}+)at /u, '$1ade ');
import { iSlag } from './saker';
import { PLAGG } from './klader';
import { MANNISKOVAPEN } from './strid';
// möblerna i hemmet (system 12.4), satta i mobler.ts (som läses efter den här filen): platsen och bytet för en möbel som ersätter en
// enklare (Hemmen blir finare, steg 12.4.3), tanken av måltiden på platsen och platsen dit en ledig pall eller stol ställs (steg 12.4.4)
export const moblerKrok = {
  vilPlats: (_s: State, _p: Person, _ref: { x: number; y: number }, _badd?: { x: number; y: number }) => undefined as { x: number; y: number } | undefined, // vilan söker en plats (mobler.ts, steg 13.8.18)
  ersatt: (_s: State, _g: Station, _n: Station) => undefined as void,
  stugaSite: (_s: State, _k: string) => undefined as ReturnType<typeof siteInne>, inne: (s: State, k: string, r: Rum) => siteInne(s, k, r),
  fyrfatKol: (_s: State) => undefined as Station | undefined,
  sittGlad: (_s: State, _p: Person) => 1, sattaPlats: (_s: State) => undefined as { t: Station; i: number; x: number; y: number } | undefined,
};
