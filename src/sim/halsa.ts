import { rivalFlit } from './ekonomi'; // bara inne i funktioner: ekonomi.ts läser den här filen
import { PROTESER, protesFor, protesPa, stodFel, protesAv } from './protes'; // bara inne i funktioner: protes.ts läser den här filen
import { gasterNu, gastLever, loggNamn } from './gast';
import { han, honom, spelTid } from './ord';
import { personHand } from './personlogg';
import { utanforByn } from './omrade';
import { UPPV, upplev } from './uppvaxt';
import { gen } from './ord';
import { nyKvarleva } from './kvarlevor';
import { gebinamn } from './berattelser';
// Kroppen (steg 2.5.1). Kroppen har tio delar (KROPPSDELAR): huvud, bål, två armar, två händer, två ben och två fötter (Björn, efter
// v55). Olyckor i farliga arbeten (OLYCKOR) ger skador (SKADOR) i en del: ett sår blöder tills det levrat sig, gör ont och
// gör delen sämre tills det läkt. Den som skadat benen eller fötterna går långsammare (rorlighet), den som skadat armarna eller
// händerna arbetar långsammare (handighet). Blodet (p.blod) kommer tillbaka när man inte blöder och är mätt och otörstig; under
// HALSA.blodDod förblöder man. Mycket svåra skador i huvudet eller bålen dödar direkt, men det är sällsynt. Hälsan i
// gränssnittet och valet (halsa) är en sammanfattning: den gamla hälsan (svält, kyla, törst, sjukdom), blodet och smärtan.
// Vården (steg 2.5.2): ett öppet sår kan bli infekterat (mindre risk med ett förband), och en infektion som inte rengörs växer
// till kallbrand och döden. Vården är en egen handling (varda): man trycker på ett sår som blöder, lägger ett förband av mossa
// (saker.ts; den hittas när man letar i naturen och ibland på ett fällt träd) och rengör ett infekterat sår, på sig själv eller
// på någon annan. Den som inte kan gå kravlar hem, långsamt, eller bärs hem av den som vårdar hen. Man läker fortare när man
// vilar eller sover, och fortare inne. Smuts och hygien kommer med hygienen (2.7). Fliken Hälsa (steg 2.5.3) läser skadeLista,
// delSkada och förmågorna (FORMAGOR)
//
// Ur den långa kodkartan (steg 16.1.47):
// Vården är handlingen `varda` (needs i val.ts, `vardVal`, `vardMal`, `vardKlar` i KLAR): trycka på ett sår som blöder,
// lägga ett förband av mossa (saken `mossa`: `mossaFynd` när man samlar, `mossaPaStam` på ett fällt träd) och rengöra,
// på sig själv eller en annan. Den som inte kan gå (`kanGa`) kravlar med `GANG.krypFart` (gang.ts), kravlar hem till
// lägret (`hemma`) eller bärs hem: bäraren får `t.bar`, den skadade handlingen `buren` (`burenSteg`, `barMed`,
// `lamnaAv`). Statistik: `infektioner`, `infektioner botade`, `kallbrand`, `vard`, `vard av andra`, `sar tryckta`,
// `forband`, `sar rengjorda`, `buren hem`. Steg 2.5.3, det som syns: `skadeLista(p, now)` (varje skada som en rad:
// symbolen `tecken` i SKADOR, var, grad, blöder, vad som är gjort, hur det går), `skadeText` (personrutans text ur samma
// rader), `delSkada` (färgen på en del i figuren) och registret FORMAGOR (rörlighet, händighet, blod, smärta: värdet,
// det som sänker det och vad det påverkar). Scenarierna `kropp`, `vard` och `halsoflik` Steg 3.7.19: `GANG.krypFart`
// 0,12 (en ruta på fem sekunder, i byn och i striden), `GADELAR` (benen och fötterna) och den som kravlar mot ett mål
// lämnar släpspåret `kryp` (blod.ts) i stället för droppar.
import { ACTS, larmAvbryter, vaken } from './handlingar';
import { STATION_LIST, stationDef, stationVid } from './stationer'; // bara inne i funktioner
import { satOlycka } from './stationfalt';
import { ALDER, KROPP, ageOf, alive, byId, count, forstaGang, franMitt, gjort, isParent, livet, living, log, ova, raddAkt, paKartan, upptagen } from './folk';
import { avbryt, fetchSpot } from './lager';
import { fearPlace } from './minne';
import { SJUK, SJUKDOMAR, foljd, isSick, ligger, naringMot } from './sjukdom';
// febern av en sjukdom: medvetandet utan klockan (sjukdomen vet när tecknen kommit, st)
const sjukFeber = (p: Person) => p.sjuk?.st !== undefined ? foljd(p, p.sjuk.tecken, 'feber') : 0;
import { TORST, drickPlats, vardarHamtar } from './torst';
import { getable, takeMaterial } from './behov';
import { bedFor } from './bygg';
import { blocked, freeNear, roomAt } from './byggnad';
import { tileOf } from './mark';
import { fordonI } from './fordon';
import { IS, isCm, naVattnet } from './is';
import { iVattnetNu } from './sjo';
import { tamArt, tamdjurOf } from './tamdjur';
import { eldPlats } from './karta';
import { antalPa, chance, clamp, pick, rnd } from './slump';
import { BIN, kupor, retaBo } from './bin';
import { kladVarme } from './utrustning';
import { Act, DAY, HOUR, HOUR_S, MIN, Person, Skill, State, Task, W, H, inMap } from './typer';
import { balans } from './balans';
import { GANG } from './gang';
import { blodDroppar, blodas } from './blod';
import { lakFaktor, styrkaFaktor, yrselFaktor } from './naring';
import { DODSORSAKER, type Dodsorsak } from './liv'; // bara inne i funktioner: liv.ts läser den här filen
import { ambete, ledareOf, vardGrupp } from './styre';
import { lonVarde } from './dagsarbete'; // bara inne i funktioner: dagsarbete.ts läser den här filen
import { notis } from './notiser';
import { tingOf } from './agande';
import { SAKER } from './saker';
import { forlossBradska } from './forlossning';
import { STRID, hallAvst, luftTill } from './strid'; // bara inne i funktioner: strid.ts läser den här filen
import { GA_TID } from './paborjat';
import { LARMROLL, farligaFor, type Farlig, hotKrok, nyttILarmet, tryggast, vagMedHot } from './roller';
import { smutsigPlats } from './smuts';
import { kn, learnK } from './kunskap';
import { fangeMal } from './rovare'; // fången bärs till fängelset (steg 11.12.6)

// ---------- balanstal (regel 8) ----------
export const HALSA = balans('halsa', {
  botDygn: 3, // den som vårdats för högst så här många dygn sedan och blir frisk (eller dör) räknas till vårdaren (steg 12.1.134)
  blodTim: 0.6, // ett öppet sår av grad 1 (och blod 1 i SKADOR) tar så här mycket blod i timmen (1 = allt blod) ...
  forbandStor: [1, 0.4, 0.25, 0.15], // ett stort, osytt sår utan avsnörning blöder så här mycket under förbandet: inget, mossa, remsa, mossa under remsa (steg 15.1.102)
  tryck: 0.5, // ett stort sår blöder så här mycket medan någon trycker på det (steg 15.1.101); ett som inte är stort stoppas
  levrar: 1.5, // ... och har levrat sig efter levrar × (0,5 + graden) timmar
  // blödningens tre storlekar (steg 9.5.14): ett litet sår (grad under vardFel) levrar sig fort, ett medelstort (under storSar)
  // långsamt (medelLevrar gånger längre), och ett stort inte alls; när tiden kvar till förblödning är under kortTim syns den
  skrama: 0.2, // en skada under den här graden, där det redan finns ett likadant sår utan förband, gör det såret värre i stället för att bli ett nytt (steg B.10)
  storSar: 0.6, // ett litet sår är ett under HALSA.vardFel (steg 15.1.103 och 16.3.182)
  fodselBlod: 2, // blödningen efter födseln tar så här mycket blod i timmen vid grad 1, gånger blodTim (blod i SKADOR.fodselblod, steg 16.3.503)
  medelLevrar: 3, kortTim: 1, blodsTim: 24, // blodsTim: den som förblöder inom så många timmar blöder så att det syns i notiserna (steg 9.5.31)
  blodDod: 0.4, // under så här mycket blod förblöder man
  // blodförlusten i steg (steg 9.5.17): över blek inget; under blek blek och yr (arbetet och träffen gånger blekFaktor); under
  // slass kan man inte slåss; under kryp kan man bara krypa; under svim svimmar man och kan inte trycka på sitt sår
  blek: 0.85, slass: 0.7, kryp: 0.55, svim: 0.45, blekFaktor: 0.85,
  blodTillbaka: 48, // timmar för blodet att komma tillbaka helt för den som inte blöder och är mätt och otörstig
  dodGrad: 0.95, // en skada i huvudet eller bålen av minst den här graden dödar direkt (sällsynt)
  radd: 0.5, // en skada av minst den här graden gör de som såg den rädda för platsen
  avbryt: 0.3, // från den här graden slutar man arbeta
  logg: 0.4, // skador från den här graden står i loggen
  lakSamre: 1 / 3, // den som är hungrig eller törstig läker så här mycket långsammare
  smarta: 0.6, // hälsan som visas är högst 1 − smarta × smärtan ...
  smartaHumor: 0.2, // ... och smärtan sänker humöret så här mycket (gånger smärtan) ...
  ontGrans: 0.2, // ... från den här smärtan (tanken "Har ont", och texten i personrutan)
  minst: 0.2, // händigheten går aldrig under detta (rörligheten aldrig under GANG.rorGolv, gang.ts)
  skicklig: 25, // risken för en olycka gånger 1 − färdigheten / skicklig ...
  smidig: 0.3, // ... och gånger 1 − smidig × (smidigheten − 10) / 10 (steg 3.7.6)
  // vården (steg 2.5.2)
  infRisk: 0.07, // chansen i timmen att ett öppet sår blir infekterat medan det är öppet (steg 9.5.26 och 15.1.105: ett ovårdat bett av grad 0,5 infekteras i ungefär hälften av fallen), gånger 0,5 + graden ...
  vilaRisk: 0.5, // ... gånger detta för den som vilar (steg 15.1.105) ...
  blodigt: 2, // ... och gånger detta när vapnet eller käften var blodig: rövarnas och djurens (STRIDSLAG.blodigt, steg 15.1.105)
  fastInf: 4, // ... gånger detta medan ett spjut sitter kvar i såret (steg 3.7.7)
  // vapnet i såret (steg 9.5.21): medan pilen eller spjutet sitter kvar pluggar det såret (blödningen gånger fastPlugg) och hindrar
  // delen (fastFel); när det dras ut blöder såret draBlod gånger mer i draTim timmar
  fastPlugg: 0.5, fastFel: 0.3, draBlod: 2, draTim: 0.25,
  forband: 0.25, // ... gånger detta med ett förband av mossa ...
  remsa: 0.1, // ... och med en remsa av skinn eller lin (steg 9.5.15) ...
  mossaRemsa: 0.05, // ... och med mossa under en remsa, det bästa förbandet (steg 12.1.6) ...
  mossaRemsaTim: 24, // ... som blir gammalt efter så här många timmar i stället för bytaTim
  avsnoraTim: 2, // en avsnörning som sitter längre än så här många timmar skadar delen för alltid (steg 9.5.15)
  infTim: 72, // timmar för en infektion som inte rengörs att växa från ingenting till döden: ungefär tre dygn (steg 9.5.24)
  // infektionens risk och stadier (steg 9.5.24): ett sår som fåtts eller vårdats på en smutsig plats (smutsigPlats i smuts.ts) har
  // infSmuts gånger risken, och ett som vårdats med smutsiga händer smutsHand gånger (steg 16.3.104); ett rengjort sår har risken
  // infRen; stadierna är rodnad (under feber), feber och kallbrand (från kallbrand)
  infSmuts: 2, smutsHand: 2, infRen: 0.3, feber: 0.25,
  // vården mot infektion (steg 9.5.25): ett förband äldre än bytaTim timmar ger gammaltForband gånger risken; den som kan Rena händer
  // ger renaHander gånger risken på de sår hen vårdat; sköljt med kokt vatten håller såret sig rent kokt gånger längre och med vanligt
  // vatten vatten gånger, med sprit sprit gånger (steg 10.7.27), utan vatten torrt gånger; vila i värme gör att infektionen växer vilaInf så fort; amputationen ger en
  // stump av graden ampYxa med yxan, ampKniv med kniven, ampJarnkniv med järnkniven och ampSag med sågen (VARD.amputera.stump, steg 12.5.1)
  bytaTim: 12, gammaltForband: 2, renaHander: 0.5, tval: 0.3, tvalSmitta: 0.5, tvalTim: 24, // tvålen mot smittan (steg 13.5.3): den som tvättat sig smittar och smittas så här mycket i så många timmar
  kokt: 2, vatten: 1, sprit: 3, torrt: 0.5, vilaInf: 0.7, ampYxa: 0.7, ampKniv: 0.5, ampJarnkniv: 0.45, ampSag: 0.35, renaLar: 0.4,
  infLak: 8, // timmar för en rengjord infektion att gå tillbaka från ingenting (bromsen minskar mot kallbranden, steg 15.1.106) ...
  infMotTim: 60, // timmar för motståndet mot en infektion att växa till 1 för en mätt som inte vilar (steg 15.1.106)
  renTim: 6, // ... och så länge ett rengjort sår håller sig rent
  lakeRen: 0.05, lakeOvning: 0.3, // läkekonsten (steg 9.5.7): rent så här mycket längre per poäng, och så mycket övning per vårdtillfälle
  kallbrand: 0.6, // från här är infektionen kallbrand, och att rengöra hjälper inte längre
  infSmarta: 0.5, // infektionen gör så här ont (gånger infektionen)
  vardFel: 0.15, // man trycker på och lägger förband på sår av minst den här graden
  vardSist: 1, // minuter för det som görs sist i vården, när behandlingarna är gjorda: sköljningen och att lyfta upp den som ska bäras (steg 15.1.104)
  tryckPass: 10, // den som trycker på ett sår fortsätter så länge (minuter) innan hen väger om vad hen ska göra, och den skadade håller stilla lika länge (steg 16.3.613)
  vardR: 30, // man går för att vårda den som är högst så här många rutor bort ...
  vardBort: 10, // den som vårdar sig själv när rövarna är nära prövar också platserna så här många rutor bort åt alla håll (steg 15.1.60)
  vantaMin: 5, // den som väntar på att faran ska gå från den skadade prövar så här ofta (minuter) om hen ännu väljer att vårda just den (steg 16.3.485)
  minnsFara: 2, // den som väntat minns faran så här många timmar och går runt den dit hen ska sedan (farorPaVagen)
  vantaRum: 0.5, // ... och står kvar där hen är när hen är så här många rutor utanför väntavståndet
  ropR: 45, ropTim: 1, // ... och den som ropat på hjälp den senaste timmen hörs så här långt (steg 9.5.16)
  skoljMin: 0.5, // minuter det tar att skölja händerna vid vattnet på vägen till den skadade (steg 16.3.104)
  hamtaMarg: 1.5, hotTim: 3, /* hotet på vägen till lagret (0–1) väger så många timmars omväg (steg B.48) */ // vårdaren hämtar förband på vägen bara om tiden kvar räcker till vägen gånger detta (steg 9.5.16)
  ontGang: 0.3, // full smärta gör gången så här mycket långsammare (steg 9.5.12)
  vardHand: 0.5, // den som vårdar någon annan har minst så här bra händer
  hemma: 3, // så nära byns område är man hemma (rutor, 0 innanför): längre bort kravlar den som inte kan gå, eller bärs
  krypFel: 0.6, // den som har ett ben eller en fot som är så här skadad kan inte gå, utan kravlar (med GANG.krypFart, gang.ts)
  buren: 6, // timmar som den skadade som mest väntar på att bäras hem
  vila: 1.5, // man läker så här mycket fortare när man sover eller vilar ...
  inne: 1.25, // ... och så här mycket fortare till inne i ett hus
  vilaOnt: 0.5, // den som har så här ont, eller ett infekterat sår, vilar hellre än arbetar
  finChans: 0.25, // chansen att en skada på en del hamnar på en av de finare delarna under den (steg 8.2.1)
  forloraGrad: 0.9, // ett skärsår eller bett av minst den här graden på en del som sticker ut ...
  forloraChans: 0.15, // ... tar delen med den här chansen (steg 8.2.3); utanför strid (i strid avgör olyckshugget, steg 12.1.82)
  forfrysVarm: 0.15, // under den här värmen kan fingrar och tår frysa ...
  forfrysRisk: 0.15, // ... med den här risken i timmen ...
  forfrysGrad: 0.5, // ... en förfrysning av den här graden; förlorad vid forloraGrad (steg 8.2.3)
  arrGrad: 0.35, // en skada av minst den här graden kan ge ett ärr när den läker ...
  arrChans: 0.5, // ... med den här chansen (steg 8.2.4)
  arrFulare: 0.7, // ... de flesta blir fulare av det ...
  arrSkonhet: 1.2, // ... så här mycket skönhet upp eller ner, av 20
  arrBinamn: 0.25, // ... och ett ärr i ansiktet ger så här ofta ett binamn
  // benbrottet (steg 9.5.27): ett brott är öppet med chansen oppetBrott (ett stort sår dessutom); ett brott som inte satts inom
  // sattTim timmar läker snett: dubbelt så länge och med menen snettMen. Åldern gäller alla sår (alderLak, steg 16.3.108): barn läker
  // barnLak gånger fortare, och den som är över ALDER.lakGammal läker gammalLak gånger så fort och får men gammalMen gånger så ofta
  oppetBrott: 0.25, sattTim: 6, snettMen: 0.6, barnLak: 1.5, gammalLak: 0.6, gammalMen: 1.5,
  // att sätta benet (steg 9.5.28): det går fel (läker snett) med chansen sattaFel för den som inte kan Läkekonst (vardGor), och det
  // gör ont; den spjälade armen halverar händigheten, och kryckan gör att ett brutet ben fattas krycka så mycket
  sattaFel: 0.4, spalaHand: 0.5, krycka: 0.5,
  lakeRisk: 10, // vården går fel med radens risk gånger 1 − Läkekonsten / lakeRisk (steg 15.1.110)
  syLak: 1.5, // så mycket Läkekonst krävs för att sy ett sår (VARD.sy, steg 16.3.105): en fjärdedel av ROST.lakeSkill
  ampFel: 0.2, // den misslyckade amputationen ger stumpen så här mycket mer i grad spalaHand: 0.5, krycka: 0.5,
  // spjälan (steg B.36): den håller det satta benet på plats, så att det läker utan men, och smärtan blir spalaOnt gånger så
  // stor. Ett satt brott utan spjäla glider när delen används, med chansen glider i timmen, och läker sedan som ett osatt
  spalaOnt: 0.5, glider: 0.05,
  menGrad: 0.6, // en skada av minst den här graden kan läka fel ...
  menChans: 0.3, // ... med den här chansen
  menFel: 0.25, // ... och delen blir så här mycket sämre för alltid
  menOnt: 0.15, // ... eller så här mycket kronisk smärta
  menLust: 0.4, // den kroniska smärtan dämpar lusten mildare än ett öppet sår: lusten blir 1 − menLust × smärtan av menen (steg 12.1.219), aldrig noll
  medSmarta: 0.35, medBlod: 0.6, medInf: 0.3, medTrott: 0.12, medTorst: 0.25, medSvalt: 0.25, medHuvud: 0.5, // så mycket medvetandet sjunker av var sak (steg 8.2.5)
  medLag: 0.7, // under det här medvetandet går arbetet långsammare ...
  medArbete: 0.5, // ... ned till så här fort när medvetandet är noll
  svimma: 0.2, // under det här medvetandet svimmar man (steg 8.2.6) ...
  vakna: 0.3, // ... och man vaknar över det här
});

// ---------- kroppsdelarna (registret) ----------
// livsviktig = en mycket svår skada där dödar direkt; rorlighet och handighet = hur mycket delen betyder för gången och
// händerna (summan över alla delar är 1). utanBen = delen har inget ben som kan brytas (ögat, örat och det inre i bålen, steg 15.2.13)
interface DelDef { namn: string; i: string; utanBen?: true; livsviktig?: true; rorlighet?: number; handighet?: number; syn?: number; horsel?: number; tal?: number; under?: string; ute?: true }
export const KROPPSDELAR = {
  huvud: { namn: 'Huvud', i: 'huvudet', livsviktig: true },
  bal: { namn: 'Bål', i: 'bålen', livsviktig: true },
  armV: { namn: 'Vänster arm', i: 'vänstra armen', handighet: 0.2, ute: true },
  armH: { namn: 'Höger arm', i: 'högra armen', handighet: 0.2, ute: true },
  handV: { namn: 'Vänster hand', i: 'vänstra handen', handighet: 0.2, ute: true },
  handH: { namn: 'Höger hand', i: 'högra handen', handighet: 0.2, ute: true },
  benV: { namn: 'Vänster ben', i: 'vänstra benet', rorlighet: 0.6, ute: true }, // benet och foten drar ner gången tydligt (steg 9.5.12)
  benH: { namn: 'Höger ben', i: 'högra benet', rorlighet: 0.6, ute: true },
  fotV: { namn: 'Vänster fot', i: 'vänstra foten', rorlighet: 0.45, ute: true }, // med tårna 0,5
  fotH: { namn: 'Höger fot', i: 'högra foten', rorlighet: 0.45, ute: true },
  // de finare delarna (steg 8.2.1): en skada på delen under kan hamna här (finDel)
  ogaV: { utanBen: true, namn: 'Vänster öga', i: 'vänstra ögat', under: 'huvud', syn: 0.5 },
  ogaH: { utanBen: true, namn: 'Höger öga', i: 'högra ögat', under: 'huvud', syn: 0.5 },
  oraV: { utanBen: true, namn: 'Vänster öra', i: 'vänstra örat', under: 'huvud', horsel: 0.5, ute: true },
  oraH: { utanBen: true, namn: 'Höger öra', i: 'högra örat', under: 'huvud', horsel: 0.5, ute: true },
  kake: { namn: 'Käke', i: 'käken', under: 'huvud', tal: 1 },
  fingrarV: { namn: 'Fingrar på vänster hand', i: 'fingrarna på vänster hand', under: 'handV', handighet: 0.1, ute: true },
  fingrarH: { namn: 'Fingrar på höger hand', i: 'fingrarna på höger hand', under: 'handH', handighet: 0.1, ute: true },
  tarV: { namn: 'Tår på vänster fot', i: 'tårna på vänster fot', under: 'fotV', rorlighet: 0.05, ute: true },
  tarH: { namn: 'Tår på höger fot', i: 'tårna på höger fot', under: 'fotH', rorlighet: 0.05, ute: true },
  hjarta: { utanBen: true, namn: 'Hjärta', i: 'hjärtat', under: 'bal', livsviktig: true },
  lungor: { utanBen: true, namn: 'Lungor', i: 'lungorna', under: 'bal', livsviktig: true },
  lever: { utanBen: true, namn: 'Lever', i: 'levern', under: 'bal', livsviktig: true },
  mage: { utanBen: true, namn: 'Mage', i: 'magen', under: 'bal' },
} satisfies Record<string, DelDef>;
export type Kroppsdel = keyof typeof KROPPSDELAR;
const DEL: Record<Kroppsdel, DelDef> = KROPPSDELAR;
export const ARMAR: Kroppsdel[] = ['armV', 'armH'], HANDER: Kroppsdel[] = ['handV', 'handH'], BEN: Kroppsdel[] = ['benV', 'benH'], FOTTER: Kroppsdel[] = ['fotV', 'fotH'];

// ---------- skadorna (registret) ----------
// blod = hur mycket såret blöder vid grad 1, smarta = hur ont det gör, fel = hur mycket sämre delen blir, lakTim = timmar
// för en skada av grad 1 att läka för den som är mätt och otörstig, tecken = symbolen i fliken Hälsa (platshållare)
// Sårets egenskaper (steg 16.3.111, Benbrottet i detalj): iBen = skadan hamnar bara på en del med ben; oppnas = med chansen
// HALSA.oppetBrott går den genom huden och är ett stort sår av det slaget dessutom (öppet brott); satts = den ska sättas inom
// HALSA.sattTim timmar (sårets tid t0), annars läker den snett, och den slås inte ihop med en ny skråma; spjalas = den satta
// skadan kan spjälas, och utan spjäla glider den när delen används
// inre = blodet kommer inifrån kroppen och inte ur ett sår i huden (steg 16.3.503): det går att trycka på, också
// själv, och att förbinda, men förbandet når bara en annan att lägga. Det går inte att sy eller smörja, infekteras inte och lämnar inget ärr eller men
interface SkadaDef { namn: string; ett: string; tecken: string; blod: number; smarta: number; fel: number; lakTim: number; inf?: number; inre?: true; iBen?: true; oppnas?: string; satts?: true; spjalas?: true } // inf = hur lätt såret infekteras (steg 9.5.24)
export const SKADOR = {
  skarsar: { namn: 'Skärsår', ett: 'ett skärsår', tecken: '{sym_skarsar}', blod: 1, smarta: 0.5, fel: 0.4, lakTim: 24, inf: 1 },
  bett: { namn: 'Bett', ett: 'ett bett', tecken: '🦷', blod: 0.8, smarta: 0.6, fel: 0.5, lakTim: 36, inf: 2.5 },
  klos: { namn: 'Klösmärken', ett: 'klösmärken', tecken: '🐾', blod: 0.6, smarta: 0.4, fel: 0.3, lakTim: 24, inf: 1.8 },
  benbrott: { namn: 'Benbrott', ett: 'ett benbrott', tecken: '🦴', blod: 0, smarta: 1, fel: 1, lakTim: 120, iBen: true, oppnas: 'skarsar', satts: true, spjalas: true }, // steg 9.5.27, 9.5.28 och B.36
  krossar: { namn: 'Krossår', ett: 'ett krossår', tecken: '{sym_krossar}', blod: 0.4, smarta: 0.7, fel: 0.7, lakTim: 48, inf: 1 },
  blamarke: { namn: 'Blåmärke', ett: 'ett blåmärke', tecken: '🟣', blod: 0, smarta: 0.4, fel: 0.2, lakTim: 24 }, // efter ett slag (steg 3.2.3)
  sticksar: { namn: 'Sticksår', ett: 'ett sticksår', tecken: '🗡️', blod: 1.5, smarta: 0.7, fel: 0.5, lakTim: 48, inf: 1.5 }, // ett djupt stick (steg 3.7.2, strid.ts)
  hjarnskakning: { namn: 'Hjärnskakning', ett: 'en hjärnskakning', tecken: '💫', blod: 0, smarta: 0.6, fel: 0.3, lakTim: 48 }, // ett hårt slag mot huvudet
  forfrysning: { namn: 'Förfrysning', ett: 'en förfrysning', tecken: '🥶', blod: 0, smarta: 0.5, fel: 0.6, lakTim: 72 }, // av kylan (steg 8.2.3)
  bistick: { namn: 'Bistick', ett: 'ett bistick', tecken: '📍', blod: 0, get smarta() { return BIN.smarta; }, fel: 0.02, lakTim: 12 }, // per kroppsdel med ett antal (n), svullnar och läker på 12 timmar (steg 10.10.22, bin.ts); tecknet är en platshållare
  kalltvatten: { namn: 'Kallt vatten', ett: 'kallt vatten', tecken: '💧', blod: 0, smarta: 0.6, fel: 0.8, lakTim: 24 }, // i lungorna, av att gå genom isen (steg 12.1.141); tecknet är en platshållare
  fodselblod: { namn: 'Blödning efter födseln', ett: 'en blödning efter födseln', tecken: '{sym_blod}', get blod() { return HALSA.fodselBlod; }, smarta: 0.4, fel: 0, lakTim: 10, inre: true }, // förloppet blodning i FORLOPP (steg 16.3.503, forlossning.ts)
  brannskada: { namn: 'Brännskada', ett: 'en brännskada', tecken: '🔥', blod: 0, smarta: 0.8, fel: 0.4, lakTim: 72, inf: 1.5 }, // av elden i en eldsvåda (steg 3.8.5, brand.ts)
} satisfies Record<string, SkadaDef>;
export type SkadaTyp = keyof typeof SKADOR;
const SKADA: Record<SkadaTyp, SkadaDef> = SKADOR;
// en skada: del, typ, grad (0–1, sjunker när den läker) och blödningen kvar (1 = som nyss, 0 = levrad).
// f = ett förband av mossa ligger på, inf = infektionen (0–1; vid 1 dör man), ren = rengjord till den tiden (steg 2.5.2)
export interface Men { d: Kroppsdel; fel: number; ont: number }
export interface Skada { hud?: number; /* så mycket av graden som spräckte huden (steg 16.3.182) */ pl?: 1; /* såret fick man eller vårdades på en smutsig plats (steg 16.3.104) */ sh?: 1; /* vårdat med smutsiga händer (steg 16.3.104) */ fg?: 1; /* förbandet är gammalt och håller inte längre (steg 15.1.102, satt av halsaSteg) */ tr?: number; /* den som trycker på såret (steg 15.1.101) */ n?: number; /* bisticken: antalet stick på delen (steg 10.10.22) */ fT?: number; rh?: 1 | 2; /* rena händer, 2 = tvättade med tvål (steg 12.4.12) */ vardare?: number; d: Kroppsdel; k: SkadaTyp; g: number; b: number; g0?: number; f?: 1 | 2 | 3; inf?: number; ren?: number; fast?: 1; salva?: number; av?: number; sydd?: 1; drog?: number; infNotis?: number; oppet?: 1; satt?: 1; snett?: 1; t0?: number; spala?: 1; gled?: 1 /* benet gled utan spjäla (steg B.36) */; smuts?: 1 /* vapnet eller käften var blodig (steg 15.1.105) */; mot?: number; r?: number /* motståndet mot infektionen och infektionens takt (steg 15.1.106) */; o?: Dodsorsak /* dödsorsaken: det som gav såret (steg 15.1.108) */; a?: Act; ar?: number /* olyckan: det hen gjorde när den hände och uppgiftens ref (steg 15.2.3) */; l?: string /* olyckan kom av läget, en rad i OLYCKOR_LAGE (steg 16.1.65) */ } // benbrottet: öppet, satt (9.5.28) eller snett läkt (steg 9.5.27) // drog = vapnet drogs ut och såret blöder mer till den tiden (steg 9.5.21) // f: 1 mossa, 2 en remsa (steg 9.5.15); av = avsnört sedan den tiden, sydd = såret är sytt // salva = läkesalvan på såret, med salvans kvalitet (steg 9.5.10) // fast = ett spjut sitter kvar i såret (steg 3.7.7)
const oppet = (w: Skada) => SKADA[w.k].blod > 0; // ett öppet sår (inte ett benbrott)
const iHuden = (w: Skada) => oppet(w) && !SKADA[w.k].inre; // ett öppet sår i huden, som kan sys, smörjas och infekteras (steg 16.3.503)
export const harOppnaSar = (p: Person) => (p.skador ?? []).some(oppet); // näringen går åt till läkningen (steg 15.1.209)

// ---------- olyckorna (registret) ----------
// per handling, medan den görs: risk per timme (mindre för den skicklige), skadorna och delarna som kan drabbas, gradens
// spann (de flesta skador är lätta: min + slump² × (max − min)), dödsorsaken om den dödar direkt och när det hände
// fardighet = färdigheten som sänker risken (annars arbetets), lugnar = redskapen som lugnar och hur stor del av risken som blir kvar
// med dem (steg 10.10.22), riskAv = hur risken växer med det man arbetar vid, bistick = skadan är bistick, ett antal per kroppsdel
export interface OlyckaDef { risk: number; typer: SkadaTyp[]; delar: Kroppsdel[]; delarAv?: Partial<Record<SkadaTyp, Kroppsdel[]>>; min: number; max: number; dod: Dodsorsak; nar: string; fardighet?: Skill; lugnar?: Record<string, number>; riskAv?: (s: State, p: Person) => number; bistick?: true; lage?: (s: State, p: Person) => number }
let skattaRisk: number | undefined; // ett prov kan sätta risken (BIN.stick annars)
// djuret man sköter sparkar: hur mycket efter arten (spark i TAMDJUR, tamdjur.ts), djurskötseln sänker risken
const SPARK: OlyckaDef = { risk: 0.02, typer: ['blamarke', 'krossar', 'benbrott'], delar: [...BEN, ...ARMAR, 'bal', 'huvud'], min: 0.05, max: 0.9, dod: 'olycka', nar: 'när ett djur sparkade hen', fardighet: 'skotsel', riskAv: (s, p) => { const d = tamdjurOf(s).find(q => q.id === p.task?.ref); return d ? tamArt(d.art).spark ?? 0 : 0; } };
// milan och myren (steg 16.1.149): den som kolar eller passar milan bränner händer och armar; den som gräver torv eller malm eller
// plockar mossa sjunker i gungflyet: kallt vatten i lungorna (och ibland drunknar man) eller ett ben som bryts (delarAv)
const MILA: OlyckaDef = { risk: 0.02, typer: ['brannskada'], delar: [...HANDER, ...ARMAR], min: 0.05, max: 0.7, dod: 'olycka', nar: 'vid milan' };
const MYR: OlyckaDef = { risk: 0.01, typer: ['kalltvatten', 'benbrott'], delar: ['lungor', ...BEN], delarAv: { kalltvatten: ['lungor'], benbrott: [...BEN] }, min: 0.2, max: 1, dod: 'gungfly', nar: 'i myren' };
const SMEDJA: OlyckaDef = { risk: 0.02, typer: ['brannskada'], delar: [...HANDER, ...ARMAR], min: 0.05, max: 0.7, dod: 'olycka', nar: 'vid smedjan', fardighet: 'smide' }; // smidet (steg 13.9.7)
// olyckan står på stationen (fältet olycka i STATIONER, steg 16.3.164): allt arbete vid smedjan och blästerugnen som saknar en
// egen rad i OLYCKOR kan ge brännskador
satOlycka({ smedja: SMEDJA, blasterugn: SMEDJA });
// olyckorna som hör till läget och inte till handlingen (steg 12.1.141): lage ger hur mycket av risken som gäller just nu (0 = ingen)
export const OLYCKOR_LAGE: Record<string, OlyckaDef> = {
  // den som kör eller åker en vagn eller släde och är på väg faller av; djurskötseln sänker risken
  vagn: { risk: 0.005, typer: ['blamarke', 'benbrott', 'krossar'], delar: [...ARMAR, ...BEN, 'bal', 'huvud'], min: 0.05, max: 0.9, dod: 'olycka', nar: 'när hen föll från vagnen', fardighet: 'skotsel', lage: (s, p) => { const t = p.task, f = t && t.phase !== 'do' && t.ting?.length ? fordonI(s, t)?.f : undefined; return f && (f.sak === 'vagn' || f.sak === 'slade') ? 1 : 0; } },
  // den som går eller fiskar på sjöns is när den är tunn går igenom den: kallt vatten i lungorna, och ibland drunknar man
  genomIsen: { risk: 0.3, typer: ['kalltvatten'], delar: ['lungor'], min: 0.3, max: 1, dod: 'drunkning', nar: 'när isen brast', lage: (s, p) => { const cm = isCm(s); return cm > 0 && cm < IS.tunn && iVattnetNu(s, tileOf(p.x, p.y)) ? 1 - cm / IS.tunn : 0; } },
};
export const OLYCKOR: Partial<Record<Act, OlyckaDef>> = {
  jakt: { risk: 0.02, typer: ['bett', 'klos', 'benbrott'], delar: [...ARMAR, ...HANDER, ...BEN, ...FOTTER, 'bal'], min: 0.1, max: 1, dod: 'jakt', nar: 'under en jakt' },
  falla: { risk: 0.06, typer: ['krossar', 'benbrott'], delar: [...BEN, ...FOTTER, ...ARMAR, 'huvud'], min: 0.15, max: 1, dod: 'olycka', nar: 'när ett träd föll' },
  hugga: { risk: 0.01, typer: ['skarsar'], delar: [...FOTTER, ...BEN], min: 0.1, max: 0.9, dod: 'olycka', nar: 'med yxan' },
  slakta: { risk: 0.02, typer: ['skarsar'], delar: HANDER, min: 0.05, max: 0.8, dod: 'olycka', nar: 'när hen slaktade' },
  rensa: { risk: 0.01, typer: ['skarsar'], delar: HANDER, min: 0.05, max: 0.6, dod: 'olycka', nar: 'när hen rensade fisk' },
  kniv: { risk: 0.02, typer: ['skarsar'], delar: HANDER, min: 0.05, max: 0.7, dod: 'olycka', nar: 'när hen slog flinta' },
  // bisticken vid kupan (steg 10.10.22): BIN.stick stick i timmen för den ovana vid ett fullt bo, gånger honungen i kupan
  // fler olyckor (steg 12.1.141): sparken av ett stort tamdjur (djurets spark i TAMDJUR); brännskadan vid smedjan står på stationen
  mjolka: SPARK, klippa: SPARK, valla: SPARK, mata: SPARK,
  kola: MILA, passa: MILA, torv: MYR, malm: MYR, plockaMossa: MYR, // milan och myren (steg 16.1.149)
  skatta: { get risk() { return skattaRisk ?? BIN.stick; }, set risk(v: number) { skattaRisk = v; }, typer: ['bistick'], delar: [...HANDER, ...ARMAR, 'huvud'], min: 1, max: 1, dod: 'bistick', nar: 'vid bikupan', fardighet: 'skotsel', get lugnar() { return { fackla: BIN.rok }; }, riskAv: (s, p) => { const t = kupor(s).find(q => q.id === p.task?.ref); return t?.bi ? t.bi / BIN.rymmer : 0; }, bistick: true },
};
// bina sticker den som arbetar vid ett bo (steg 10.10.22): risken per timme (rad = olyckans rad, storlek = boets storlek gånger det
// som gör det argare, som vildbinas BIN.vildStick), sänkt av färdigheten, redskapet som lugnar och tjocka kläder. Antalet stick på
// stunden dras så att det blir lika många med korta som med långa slag, och varje stick hamnar på en av radens kroppsdelar
export function binStick(s: State, p: Person, dtSec: number, storlek: number, rad: OlyckaDef = OLYCKOR.skatta!) {
  const t = p.task, sk = rad.fardighet;
  const lugn = Math.max(0, 1 - (sk ? p.skill[sk] : 0) / HALSA.skicklig) * (t?.tool && rad.lugnar?.[t.tool] !== undefined ? rad.lugnar[t.tool] : 1);
  const r = rad.risk * storlek * lugn * (1 - BIN.kladSkydd * Math.max(0, kladVarme(s, p))); // de svala plaggen skyddar inte mer än inget
  const n = antalPa(s, r * dtSec / HOUR_S, 'halsa', p);
  for (let i = 0; i < n; i++) stick(s, p, pick(s, rad.delar, 'halsa', p));
  // arbetet kan reta upp boet (steg 10.10.27): RETAR.arbete per tid, gånger boets storlek, sänkt av färdigheten och röken som sticken
  const k = kupor(s).find(q => q.id === t?.ref && t?.act === 'skatta');
  if (k) retaBo(s, 'arbete', k.x + 0.5, k.y + 0.5, dtSec * storlek * lugn, k.id);
  else if (t) retaBo(s, 'arbete', Math.floor(t.tx) + 0.5, Math.floor(t.ty) + 0.5, dtSec * storlek * lugn);
  return n;
}
// det uppretade boet sticker p (steg 10.10.27): perTim stick i timmen (redan gånger boets storlek), sänkt av kläderna, på
// vilken kroppsdel som helst. Antalet dras per tid, så att det blir lika många med korta som med långa slag
export function retadStick(s: State, p: Person, dtSec: number, perTim: number) {
  const r = perTim * (1 - BIN.kladSkydd * Math.max(0, kladVarme(s, p))), delar = (Object.keys(KROPPSDELAR) as Kroppsdel[]).filter(d => !p.saknas?.includes(d));
  const n = antalPa(s, r * dtSec / HOUR_S, 'halsa', p);
  for (let i = 0; i < n; i++) stick(s, p, pick(s, delar, 'halsa', p));
  return n;
}
// ett stick till på delen d: antalet som inte läkt (n × g) och ett till, och svullnaden börjar om
function stick(s: State, p: Person, d: Kroppsdel) {
  if (p.saknas?.includes(d)) return;
  const w = p.skador?.find(q => q.k === 'bistick' && q.d === d);
  if (w) { w.n = (w.n ?? 1) * w.g + 1; w.g = 1; } else (p.skador ??= []).push({ d, k: 'bistick', g: 1, b: 0, g0: 1, n: 1 });
  count(s, 'bistick');
}
// giftet: de stick som inte läkt, räknat mot kroppens storlek (ett barn tål hälften)
export function gift(s: State, p: Person) {
  let v = 0;
  for (const w of p.skador ?? []) if (w.k === 'bistick') v += (w.n ?? 1) * w.g;
  return v / (ageOf(p, s.now) < ALDER.vuxen ? BIN.barnTal : 1);
}

// ---------- det kroppen ger ----------
// hur mycket sämre en del är just nu (0 = hel, 1 = går inte att använda)
export function delFel(p: Person, d: Kroppsdel) {
  if (p.saknas?.includes(d)) return PROTESER[p.protes?.[d] ?? '']?.fel ?? 1; // en förlorad del kommer inte tillbaka (steg 8.2.3), men en protes ger tillbaka en del (steg 9.5.11)
  let f = 0;
  for (const w of p.skador ?? []) if (w.d === d) f += SKADA[w.k].fel * w.g * (w.n ?? 1) * stodFel(p, w) + (w.fast ? HALSA.fastFel : 0); // vapnet i såret hindrar delen (steg 9.5.21); kryckan låter den med ett brutet ben gå (steg 9.5.28)
  for (const m of p.men ?? []) if (m.d === d) f += m.fel; // det som läkte fel (steg 8.2.4)
  return Math.min(1, f);
}
const harFel = (p: Person) => !!(p.skador?.length || p.saknas?.length || p.men?.length);
type Vikt = 'rorlighet' | 'handighet' | 'syn' | 'horsel' | 'tal';
function forlust(p: Person, vikt: Vikt) {
  if (!harFel(p)) return 1;
  let v = 0;
  for (const d of Object.keys(DEL) as Kroppsdel[]) v += (DEL[d][vikt] ?? 0) * delFel(p, d);
  return Math.max(vikt === 'rorlighet' ? GANG.rorGolv : vikt === 'handighet' ? HALSA.minst : 0, 1 - v);
}
// synen, hörseln och talet (steg 8.2.2), 0–1, räknade ur ögonen, öronen och käken
export const syn = (p: Person) => forlust(p, 'syn');
export const horsel = (p: Person) => forlust(p, 'horsel');
export const tal = (p: Person) => forlust(p, 'tal');
// karisman och skaldskapet gånger detta: blicken, att höra och att tala (steg 8.2.2). Räknas när kroppen ändras (folk.ts läser det)
export const uppdateraSinnen = (p: Person) => { const v = (syn(p) + horsel(p) + tal(p)) / 3; if (v < 1) p.sinnen = v; else p.sinnen = undefined; };
// skadade ben och fötter: gången gånger detta, aldrig under GANG.rorGolv (steg 3.10.10)
export const rorlighetSkador = (p: Person) => forlust(p, 'rorlighet');
// gången gånger detta (steg.ts): skadorna och yrseln av brist på mineraler (steg 2.6.2)
export const rorlighet = (p: Person) => forlust(p, 'rorlighet') * yrselFaktor(p) * (1 - HALSA.ontGang * smarta(p)) * rusFaktor(p); // och ruset (steg 9.6.14) // smärtan drar också ner gången (steg 9.5.12)
// den som har ett ben eller en fot som är för skadad kan inte gå, utan kravlar (steg 2.5.2)
export const GADELAR: readonly Kroppsdel[] = [...BEN, ...FOTTER]; // delarna man går med
// ett förlorat ben eller en fot: man går ändå, sämre, så länge högst en gådel saknas utan protes (träbenet eller kryckan räknas som
// delen, steg 16.3.501) och de andra håller. Den som svimmat går inte
export const kanGa = (p: Person) => !p.svimmat && blodSteg(p) < 3 && (!harFel(p) || !GADELAR.some(d => !p.saknas?.includes(d) && delFel(p, d) >= HALSA.krypFel)) && (p.saknas?.filter(d => GADELAR.includes(d) && !p.protes?.[d]).length ?? 0) < 2;
// vem som kan slåss (steg 15.1.180): i åldern för vakten, frisk nog och kan gå. vuxenKan räknar inte sjukdomen (den sjuka kan slåss
// mot rövarna men vill mindre, ROVARE.sjuk i rovarVilja), kanSlass gör det
// (funktioner, inte konstanter: rovare.ts läser vuxenKan när filerna läses, i importringen)
export function vuxenKan(s: State, p: Person) { const a = ageOf(p, s.now); return a >= ALDER.vaktFran && a < ALDER.vaktTill && halsa(p) >= KROPP.svag && kanGa(p); }
export function kanSlass(s: State, p: Person) { return vuxenKan(s, p) && !isSick(p, s.now); }
export const hemma = (s: State, p: Person) => utanforByn(s, Math.floor(p.x), Math.floor(p.y)) <= HALSA.hemma;
const infektion = (p: Person) => { let v = 0; for (const w of p.skador ?? []) v = Math.max(v, w.inf ?? 0); return v; };
// arbetet gånger detta (workRate i ekonomi.ts): skadorna och styrkan, som sjunker av brist på protein och mineraler (steg 2.6.2)
export const handighet = (p: Person) => forlust(p, 'handighet') * styrkaFaktor(p) * medArbete(p) * blodFaktor(p) * rusFaktor(p) * ((p.skador ?? []).some(w => w.spala && (ARMAR.includes(w.d) || HANDER.includes(w.d))) ? HALSA.spalaHand : 1); // den spjälade armen halverar händigheten (steg 9.5.28) // den som är blek och yr arbetar sämre (steg 9.5.17)
// medvetandet (steg 8.2.5), 0–1: smärtan, blodet, febern av en infektion, tröttheten, törsten, svälten och skador i huvudet
export const medDelar = (p: Person) => {
  const blod = 1 - (p.blod ?? 1), ut: { namn: string; v: number }[] = [];
  const lagg = (namn: string, v: number) => { if (v > 0.005) ut.push({ namn, v: -v }); };
  lagg('Smärta', HALSA.medSmarta * smarta(p));
  lagg('Blodförlust', HALSA.medBlod * clamp(blod / (1 - HALSA.blodDod), 0, 1));
  lagg('Feber av en infektion', HALSA.medInf * infektion(p));
  lagg('Feber av en sjukdom', HALSA.medInf * sjukFeber(p)); // steg 9.5.4
  lagg('Trötthet', HALSA.medTrott * (1 - p.rest));
  lagg('Törst', HALSA.medTorst * clamp(1 - p.torst / TORST.laker, 0, 1));
  lagg('Svält', HALSA.medSvalt * clamp(1 - p.hunger / KROPP.lakerMat, 0, 1));
  lagg('Skador i huvudet', HALSA.medHuvud * delFel(p, 'huvud'));
  if (p.gift) lagg('Bigift', clamp((p.gift - BIN.giftYr) / (BIN.giftDod - BIN.giftYr), 0, 1)); // som i medvetande (steg 12.1.57)
  return ut;
};
// medvetandet som tal: samma räkning utan listan, eftersom det frågas i varje arbetsbit
export function medvetande(p: Person) {
  let v = 1 - HALSA.medTrott * (1 - p.rest) - HALSA.medTorst * clamp(1 - p.torst / TORST.laker, 0, 1) - HALSA.medSvalt * clamp(1 - p.hunger / KROPP.lakerMat, 0, 1);
  if (p.blod !== undefined && p.blod < 1) v -= HALSA.medBlod * clamp((1 - p.blod) / (1 - HALSA.blodDod), 0, 1);
  if (p.gift) v -= clamp((p.gift - BIN.giftYr) / (BIN.giftDod - BIN.giftYr), 0, 1); // bigiftet (steg 10.10.22)
  if (p.skador?.length || p.men?.length || p.saknas?.length) v -= HALSA.medSmarta * smarta(p) + HALSA.medInf * infektion(p) + HALSA.medHuvud * delFel(p, 'huvud');
  if (p.sjuk) v -= HALSA.medInf * sjukFeber(p); // febern av en sjukdom (steg 9.5.4)
  return clamp(v, 0, 1);
}
const medArbete = (p: Person) => { const m = medvetande(p); return m >= HALSA.medLag ? 1 : HALSA.medArbete + (1 - HALSA.medArbete) * m / HALSA.medLag; };
// smärtan av de öppna skadorna och av menen (kronisk smärta, steg 8.2.4) var för sig: vilan och lusten läser dem (steg 12.1.219)
// hur ont ett sår gör: typen, graden, infektionen och spjälan (steg B.36)
export const sarSmarta = (w: Skada) => SKADA[w.k].smarta * w.g * (w.n ?? 1) * (w.spala ? HALSA.spalaOnt : 1) + HALSA.infSmarta * (w.inf ?? 0);
export function smartaSar(p: Person) { let v = 0; for (const w of p.skador ?? []) v += sarSmarta(w); return Math.min(1, v); }
export function smartaMen(p: Person) { let v = 0; for (const m of p.men ?? []) v += m.ont; return Math.min(1, v); }
export function smarta(p: Person) {
  let v = 0;
  for (const w of p.skador ?? []) v += sarSmarta(w);
  for (const m of p.men ?? []) v += m.ont; // kronisk smärta (steg 8.2.4)
  return Math.min(1, v);
}
// blodförlustens steg (steg 9.5.17): 0 inget, 1 blek och yr, 2 kan inte slåss, 3 kan bara krypa, 4 svimmar
export const BLODSTEG = ['', 'Blek och yr', 'Orkar inte slåss', 'Kan bara krypa', 'Svimmar'] as const;
export function blodSteg(p: Person) { const b = p.blod ?? 1; return b >= HALSA.blek ? 0 : b >= HALSA.slass ? 1 : b >= HALSA.kryp ? 2 : b >= HALSA.svim ? 3 : 4; }
export const blodFaktor = (p: Person) => blodSteg(p) >= 1 ? HALSA.blekFaktor : 1;
// sårets storlek i blödningen (steg 9.5.14): litet, medelstort eller stort
// ett stort sår efter graden när det kom (steg 15.1.101): trycket stoppar det inte
// blödningens grad (steg 16.3.182): sårets grad när det kom gånger hur mycket av den som spräckte huden (hud, VAPEN.hud i strid.ts);
// knytnävens krossår är därför ett litet sår som levrar sig, fast det gör ont som ett stort
export const hudAv = (w: Skada) => w.hud ?? 1;
const blodGrad = (w: Skada) => (w.g0 ?? w.g) * hudAv(w);
export const arStort = (w: Skada) => blodGrad(w) >= HALSA.storSar;
// att trycka på ett sår gör samma sak vem som än trycker (steg 16.1.53): ett stort sår blöder hälften så mycket så länge id trycker
// (w.tr), ett som inte är stort slutar blöda
export function tryckPa(w: Skada, id: number) { if (arStort(w)) w.tr = id; else w.b = 0; }
// trycker den med id fortfarande på p:s sår: den skadade själv medan hen vårdar sig eller ligger vaken i striden (tryckKrok), en
// annan medan hen vårdar p inom 2 rutor
import { tryckKrok } from './tryckkrok';
// vårdar g just nu q (sig själv, om g är q)?
export const vardarNu = (g: Person, q: Person) => g.task?.act === 'varda' && g.task.ref === q.id;
export function trycker(s: State, p: Person, id: number) {
  if (id === p.id) return vardarNu(p, p) && !p.task!.hallsStill || tryckKrok.ligger(s, p);
  const g = byId(s, id);
  return !!g && alive(g) && vardarNu(g, p) && Math.hypot(g.x - p.x, g.y - p.y) <= 2;
}
// trycker en annan än p på ett sår p har (steg 16.3.613)? Då har p släppt och håller stilla så länge den andra är kvar
export const annanTrycker = (s: State, p: Person) => (p.skador ?? []).some(w => stor(w) && w.b > 0 && w.tr !== undefined && w.tr !== p.id && trycker(s, p, w.tr));
// kan p trycka på sitt sår själv när den andra släpper? Den som är vaken och vid medvetande, och inte gör det som inte ens ett rop avbryter
export const tryckerSjalvSen = (p: Person) => !p.svimmat && (!p.task || !!p.task.hallsStill || vaken(p) && larmAvbryter(p.task, 'rop'));
// den som hålls kvar på sin plats av sitt sår (steg 16.3.468): det blöder så att någon behöver trycka på det, och hen själv eller en
// annan gör det. När blodet stannat går hen själv
export const hallsAvSar = (s: State, p: Person) => (p.skador ?? []).some(w => stor(w) && w.b > 0 && (trycker(s, p, p.id) || w.tr !== undefined && trycker(s, p, w.tr)));
// den som inte kan hämta själv och får vatten och mat buret till sig (vattenVal i torst.ts, matTillFange i fangelse.ts): den som inte
// kan gå, föder eller är för svag för att orka något (forSvag, steg 16.3.577), när hen är hemma (annars bärs hen hem), och den som
// hålls kvar av sitt sår, där hen är. Den svaga som får ta av maten i förrådet går ändå dit när hungern driver (raden hungrig i val.ts)
export const kanInteHamta = (s: State, p: Person) => (!kanGa(p) || !!p.foder || forSvag(p)) && hemma(s, p) || hallsAvSar(s, p);
// efter graden när såret kom (g0, steg 15.1.103): ett stort sår som läker blir inte medelstort och levrar sig inte
export const sarStorlek = (w: Skada) => (g => g < HALSA.vardFel ? 'litet' : g < HALSA.storSar ? 'medelstort' : 'stort')(blodGrad(w));
// timmar tills hen förblöder med den blödning hen har nu (Infinity när ingen blöder). Räknas varje slag (kortet och notisen)
// tryckt = false: som om ingen tryckte, för den som väger att lämna såret (torstVarre i torst.ts, steg 16.3.468)
export function tidKvar(p: Person, tryckt = true) { const b = blodning(p, tryckt); return b > 0 ? Math.max(0, ((p.blod ?? 1) - HALSA.blodDod) / b) : Infinity; }
// blodet som syns på personen (steg B.67): 0 = inget, 1 = en strimma när ett sår blöder, 2 = på ansiktet och kläderna hos den som
// är blek, 3 = genomblodig när hen inte orkar slåss
export const blodSyns = (p: Person) => blodSteg(p) >= 1 ? Math.min(3, blodSteg(p) + 1) : blodning(p) > 0 ? 1 : 0;
// blodet personen förlorar i timmen just nu
// orsaken till döden av ett sår (steg 15.1.108, Döden): vid blödningen det sår som blöder mest (annars det största), vid
// kallbranden det mest infekterade. die (liv.ts) skriver orsaken efter sättet ("av blodförlust efter rövarnas anfall")
const sarBlod = (w: Skada) => SKADA[w.k].blod * w.g * hudAv(w) * w.b * (w.fast ? HALSA.fastPlugg : 1) * (w.drog !== undefined ? HALSA.draBlod : 1);
export function sarOrsak(p: Person, satt: Dodsorsak): Dodsorsak | undefined { return satt === 'blod' || satt === 'kallbrand' ? sarDod(p, satt)?.o : undefined; }
// såret som tog livet av p (sättet satt är blodförlust eller kallbrand, eller olyckan som dödade direkt), eller inget
export function sarDod(p: Person, satt: Dodsorsak, direkt = false): Skada | undefined {
  if (direkt) { const sar = (p.skador ?? []).filter(w => w.o === satt && DEL[w.d].livsviktig); return sar.length ? sar.reduce((a, w) => w.g > a.g ? w : a) : undefined; } // olyckan som dödade direkt (steg 16.1.65)
  const sar = p.skador ?? [];
  if (!sar.length || (satt !== 'blod' && satt !== 'kallbrand')) return undefined;
  const mest = (f: (w: Skada) => number) => sar.reduce((a, w) => f(w) > f(a) ? w : a);
  return satt === 'kallbrand' ? mest(x => x.inf ?? -1) : sar.some(x => sarBlod(x) > 0) ? mest(sarBlod) : mest(x => x.g);
}
export function blodning(p: Person, tryckt = true) {
  let v = 0;
  for (const w of p.skador ?? []) v += (tryckt && w.tr !== undefined ? HALSA.tryck : 1) * (arStort(w) && !w.sydd && w.av === undefined && !w.fg ? HALSA.forbandStor[w.f ?? 0]! : 1) * HALSA.blodTim * sarBlod(w); // pluggat av vapnet, mer när det dragits ut (steg 9.5.21); trycket och förbandet minskar flödet ur ett stort sår (steg 15.1.101–15.1.102)
  return v;
}
// hälsan som visas och som valet läser: den gamla hälsan (svält, kyla, törst, sjukdom), blodet och smärtan
export function halsa(p: Person) {
  const b = p.blod ?? 1;
  if (b >= 1 && !p.skador?.length && !p.men?.length) return p.health;
  return Math.max(0, Math.min(p.health, (b - HALSA.blodDod) / (1 - HALSA.blodDod), 1 - HALSA.smarta * smarta(p), 1 - infektion(p)));
}
// för svag för att orka något: hen lägger sig (raden svag i val.ts)
export const forSvag = (p: Person) => halsa(p) < KROPP.svag;
// mätt och inte törstig: såren läker fullt, blodet kommer tillbaka och hälsan stiger (halsaLage i steg.ts)
export const lakerFullt = (p: Person) => p.hunger > KROPP.lakerMat && p.torst > TORST.laker;
// ---------- det som syns (personrutan och fliken Hälsa, steg 2.5.3) ----------
// varje skada som en rad: symbolen, vad och var, hur svår, om den blöder, vad som är gjort och hur det går. Personrutan och
// fliken Hälsa läser bara den, så att de aldrig räknar på olika sätt. Timmarna kvar räknar inte med vilan (vilaLak)
// ikon och vard är pixelbildernas nycklar i ikoner.ts (skadan, och förbandet och rengjort)
export interface SkadeRad { d: Kroppsdel; tecken: string; ikon: string; namn: string; grad: string; bloder: boolean; gjort: string[]; vard: string[]; gar: string; battre: boolean }
export function skadeLista(p: Person, now: number): SkadeRad[] {
  const lak = (lakerFullt(p) ? 1 : HALSA.lakSamre) * lakFaktor(p) * alderLak(now, p);
  const fast = (d: Kroppsdel, namn: string, tecken: string, gar: string): SkadeRad => ({ d, tecken, ikon: 's_' + tecken, namn, grad: 'bestående', bloder: false, gjort: [], vard: [], gar, battre: false });
  return [...(p.saknas ?? []).map(d => fast(d, `Saknar ${DEL[d].i}`, '🦴', 'kommer inte tillbaka')), ...(p.men ?? []).map(m => fast(m.d, `${MEN_NAMN(m)} (${DEL[m.d].i})`, '🩹', 'läkte fel, blir inte bättre')), ...(p.skador ?? []).map(w => {
    const sk = SKADA[w.k], ren = (w.ren ?? 0) > now, kall = (w.inf ?? 0) >= HALSA.kallbrand;
    const gar = w.inf === undefined ? `läker, ungefär ${spelTid(w.g * sk.lakTim / lak * HOUR)} kvar` : kall ? 'kallbrand, blir sämre' : ren ? `${INFSTADIER[infStadium(w)].toLowerCase()}, rengjort, blir bättre` : `${INFSTADIER[infStadium(w)].toLowerCase()}, blir sämre`; // infektionens stadium (steg 9.5.24)
    return {
      d: w.d, tecken: w.inf === undefined ? sk.tecken : kall ? '☠️' : '🦠', ikon: 's_' + (w.inf === undefined ? w.k : kall ? 'kall' : 'inf'), namn: w.k === 'bistick' ? `${Math.max(1, Math.round((w.n ?? 1) * w.g))} bistick i ${DEL[w.d].i}` : sk.inre ? sk.namn : `${sk.namn} i ${DEL[w.d].i}`,
      grad: w.g >= HALSA.radd ? 'mycket svårt' : w.g >= HALSA.avbryt ? 'svårt' : 'lätt', bloder: w.b > 0 && oppet(w),
      gjort: [...w.f ? [FORBAND_NAMN[w.f]!] : [], ...ren ? ['rengjort'] : [], ...w.satt ? ['satt'] : [], ...w.snett ? ['läker snett'] : [], ...w.spala ? ['spjälat'] : []], vard: [...w.f ? ['s_forb'] : [], ...ren ? ['s_ren'] : [], ...w.spala ? ['s_spala'] : []], gar, battre: w.inf === undefined || (ren && !kall),
    };
  })];
}
const MEN_NAMN = (m: Men) => m.ont ? 'Kronisk smärta' : GADELAR.includes(m.d) ? 'Haltar' : DEL[m.d].syn ? 'Sämre öga' : 'Stel';
export const skadeText = (p: Person, now: number) => skadeLista(p, now).map(r => `${r.namn}${r.grad === 'lätt' ? '' : ', ' + r.grad}${r.bloder ? ', blöder' : ''}${r.gjort.map(g => ', ' + g).join('')}, ${r.gar}`);
// hur skadad en del ser ut i bilden (0 = hel, 1 = förstörd): det sämsta av hur mycket sämre den är och infektionen där
export function delSkada(p: Person, d: Kroppsdel) {
  let v = delFel(p, d);
  for (const w of p.skador ?? []) if (w.d === d) v = Math.max(v, w.inf ?? 0);
  for (const k of Object.keys(DEL) as Kroppsdel[]) if (DEL[k].under === d) v = Math.max(v, delSkada(p, k) * 0.5); // de finare delarna syns på delen de sitter på
  return Math.min(1, v);
}

// ---------- förmågorna (registret, steg 2.5.3) ----------
// staplarna i fliken Hälsa: värdet (1 = fullt, för smärtan 1 = så ont det kan göra), det som sänker det just nu och vad
// det påverkar. Syn, hörsel, tal och medvetande kommer med de finare kroppsdelarna (ögon, öron, käke)
interface FormagaDef { namn: string; tecken: string; ont?: true; varde(p: Person): number; delar(p: Person): { namn: string; v: number }[]; gor: string }
// skadade delar, och sist bristen (steg 2.6.2), så att 1 + summan blir värdet
const delarAv = (p: Person, vikt: Vikt) => {
  const r = (Object.keys(DEL) as Kroppsdel[]).filter(d => (DEL[d][vikt] ?? 0) * delFel(p, d) > 0).map(d => ({ namn: DEL[d].namn, v: -(DEL[d][vikt] ?? 0) * delFel(p, d) }));
  if (vikt !== 'rorlighet' && vikt !== 'handighet') return r;
  const f = forlust(p, vikt), b = vikt === 'rorlighet' ? yrselFaktor(p) : styrkaFaktor(p), ont = vikt === 'rorlighet' ? HALSA.ontGang * smarta(p) : 0;
  const ut = b < 1 ? [...r, { namn: vikt === 'rorlighet' ? 'Yrsel (brist på mineraler)' : 'Brist på protein eller mineraler', v: -f * (1 - b) }] : r;
  if (ont > 0) ut.push({ namn: 'Smärtan', v: -f * b * ont }); // smärtan drar ner gången (steg 9.5.12)
  // resten av faktorerna i värdet, var och en som det den drar av från det som är kvar (steg 12.1.57)
  let kvar = f * b * (1 - ont);
  const spjalad = (p.skador ?? []).some(w => w.spala && (ARMAR.includes(w.d) || HANDER.includes(w.d)));
  const fler: [string, number][] = vikt === 'rorlighet' ? [['Berusad', rusFaktor(p)]]
    : [['Lågt medvetande', medArbete(p)], ['Blek och yr', blodFaktor(p)], ['Berusad', rusFaktor(p)], ['Spjälad arm', spjalad ? HALSA.spalaHand : 1]];
  for (const [namn, x] of fler) if (x < 1) { ut.push({ namn, v: -kvar * (1 - x) }); kvar *= x; }
  return ut;
};
export const FORMAGOR = {
  rorlighet: { namn: 'Rörlighet', tecken: '🦵', varde: rorlighet, delar: p => delarAv(p, 'rorlighet'), gor: 'Gångfarten. Den som har ett ben eller en fot som är mycket skadad kan inte gå, utan kravlar hem eller bärs.' },
  handighet: { namn: 'Händighet', tecken: '✋', varde: handighet, delar: p => delarAv(p, 'handighet'), gor: 'Hur fort arbetet går, och om man kan vårda en annan.' },
  syn: { namn: 'Syn', tecken: '👁️', varde: syn, delar: p => delarAv(p, 'syn'), gor: 'Jakten, fisket och samlandet, träffsäkerheten med spjut, båge och slunga, och karisman.' },
  horsel: { namn: 'Hörsel', tecken: '👂', varde: horsel, delar: p => delarAv(p, 'horsel'), gor: 'Samtalen, att höra fara, skaldskapet och karisman.' },
  tal: { namn: 'Tal', tecken: '💬', varde: tal, delar: p => delarAv(p, 'tal'), gor: 'Samtalen, att berätta och att övertyga, skaldskapet och karisman.' },
  medvetande: { namn: 'Medvetande', tecken: '🧠', varde: medvetande, delar: medDelar, gor: `Är det lågt går arbetet långsammare och sämre. Under ${Math.round(HALSA.svimma * 100)} % svimmar man, faller ihop där man är och måste bäras hem.` },
  blod: { namn: 'Blod', tecken: '🩸', varde: p => p.blod ?? 1, delar: p => blodning(p) > 0 ? [{ namn: 'Blöder i timmen', v: -blodning(p) }] : [], get gor() { return `Hälsan. Under ${Math.round(HALSA.blodDod * 100)} % förblöder man. Blodet kommer tillbaka på ${spelTid(HALSA.blodTillbaka * HOUR)} för den som inte blöder och är mätt och otörstig.`; } },
  smarta: { namn: 'Smärta', tecken: '😣', ont: true, varde: smarta, delar: p => [...(p.skador ?? []).map(w => ({ namn: `${SKADA[w.k].namn}${(w.n ?? 1) > 1 ? ` (${w.n})` : ''} i ${DEL[w.d].i}`, v: -sarSmarta(w) })), ...(p.men ?? []).filter(m => m.ont > 0).map(m => ({ namn: `Läkt fel i ${DEL[m.d].i}`, v: -m.ont }))], gor: 'Hälsan och humöret. Den som har mycket ont vilar hellre än arbetar.' }, // bistickens antal och den kroniska smärtan (steg 12.1.57)
} satisfies Record<string, FormagaDef>;

// ---------- varje steg ----------
// en ny skada: loggen, byns räknare, rädsla för platsen och att arbetet avbryts. Returnerar dödsorsaken om den dödar direkt
// hen i texten om när det hände: efter ett verb som slog eller straffade är den skadade föremålet (honom), annars subjektet (han)
export const narOm = (nar: string, p: Person) => nar.replace(/(slog|straffade|sparkade) hen\b/, (_m, v: string) => `${v} ${honom(p)}`).replace(/\bhen\b/g, han(p));
// riktning: hållet slaget gick, dit blodet stänker (steg B.67)
// iStrid: såret kom i en strid, där striden själv avgör om delen huggs av (olyckshugget i strid.ts, steg 12.1.82)
// varifrån olyckan kom, sparat på såret (steg 15.2.3, 16.1.65): handlingen hen gjorde (kalla = true, en rad i OLYCKOR) eller läget
// (kalla = radens namn i OLYCKOR_LAGE). Krönikan säger det om hen dör av såret
type Kalla = true | string | undefined;
const olyckaAkt = (p: Person, kalla: Kalla) => kalla === true ? (p.task ? { a: p.task.act, ...(p.task.ref !== undefined ? { ar: p.task.ref } : {}) } : {}) : kalla ? { l: kalla } : {};
// hud: så mycket av graden som spräckte huden (VAPEN.hud i strid.ts, steg 16.3.182), 1 för allt utom knytnäven
export function skada(s: State, p: Person, d: Kroppsdel, k: SkadaTyp, g: number, dod: Dodsorsak, nar: string, iStrid = false, riktning?: number, kalla?: Kalla, hud = 1): Dodsorsak | undefined {
  d = finDel(s, p, d, k);
  if (p.saknas?.includes(d)) d = (DEL[d].under as Kroppsdel | undefined) ?? 'bal'; // delen finns inte längre
  // en skråma där det redan finns ett likadant öppet sår gör det såret värre, och det blöder igen (steg B.10)
  p.skador ??= [];
  const smutsig = p.ute === undefined && smutsigPlats(s, p.x, p.y); // platsen som den är när såret fås (steg 16.3.104)
  const n0 = p.skador.length;
  const gammalt = g < HALSA.skrama && !SKADA[k].satts && k !== 'bistick' ? p.skador.find(w => w.d === d && w.k === k && !w.f && w.inf === undefined && !w.fast && w.av === undefined) : undefined;
  if (gammalt) { const var0 = arStort(gammalt); gammalt.g = Math.min(1, gammalt.g + g); gammalt.g0 = Math.max(gammalt.g0 ?? 0, gammalt.g); gammalt.o = dod; delete gammalt.a; delete gammalt.ar; delete gammalt.l; Object.assign(gammalt, olyckaAkt(p, kalla)); if (SKADA[k].blod > 0) gammalt.b = 1; if (hud > hudAv(gammalt)) gammalt.hud = hud < 1 ? hud : undefined; if (!var0 && arStort(gammalt)) count(s, 'storaSar'); } // såret som blev värre får den nya orsaken (steg 15.1.108)
  else { p.skador.push({ d, k, g, b: SKADA[k].blod > 0 ? 1 : 0, g0: g, o: dod, ...(SKADA[k].satts ? { t0: s.now } : {}), ...(hud < 1 ? { hud } : {}), ...olyckaAkt(p, kalla) }); if (g * hud >= HALSA.storSar && SKADA[k].blod > 0) count(s, 'storaSar'); } // byn minns att den haft ett stort sår: nålens förrådsmål (steg 15.1.195)
  // ett öppet benbrott är ett stort sår dessutom (steg 9.5.27): oppnas i SKADOR säger vilket
  const oppnas = SKADA[k].oppnas as SkadaTyp | undefined;
  if (oppnas && !HALSA_PROV.grov && rnd(s, 'halsa', p) < HALSA.oppetBrott) { p.skador[p.skador.length - 1].oppet = 1; p.skador.push({ d, k: oppnas, g: Math.max(HALSA.storSar, g), b: 1, g0: Math.max(HALSA.storSar, g), o: dod, ...olyckaAkt(p, kalla) }); count(s, 'storaSar'); } // såret är stort också efter steg 15.1.195, som läser g0
  if (smutsig) for (const w of gammalt ? [gammalt] : p.skador.slice(n0)) w.pl = 1;
  uppdateraSinnen(p);
  if (SKADA[k].blod > 0 && g * hud >= HALSA.vardFel) { ropaPaHjalp(s, p); nyttILarmet(s); } // den skadade ropar på hjälp (steg 9.5.16), och rollerna vid larmet väljs om (steg 9.5.19)
  if (!iStrid && (k === 'skarsar' || k === 'bett') && DEL[d].ute && g >= HALSA.forloraGrad && !HALSA_PROV.grov && rnd(s, 'halsa', p) < HALSA.forloraChans) forlora(s, p, d, k === 'bett' ? 'bets av' : 'höggs av');
  if (SKADA[k].blod > 0 && p.ute === undefined) blodas(s, p.x, p.y, 'skada', g * hud * SKADA[k].blod, riktning); // den som är på resa blöder inte på byns karta
  count(s, 'skador'); count(s, 'skada ' + SKADA[k].namn.toLowerCase());
  if (g >= UPPV.skadaGrad) livet(s, p, 'skadad', true); // det hen överlevt (steg 3.9.8)
  nar = narOm(nar, p); // "när hen slaktade" blir "när han slaktade", "när Ask slog hen" "när Ask slog henne" (ordlagret, steg 6.7.2)
  if (g >= UPPV.skadaGrad) upplev(s, p, 'skadad', `${SKADA[k].ett} ${nar}`); // ett barn minns det (steg 3.1.2)
  if (DEL[d].livsviktig && g >= HALSA.dodGrad) return dod;
  if (g >= HALSA.logg) log(s, `${loggNamn(p)} fick ${SKADA[k].ett} i ${DEL[d].i} ${nar}.`, 'world', [p.id]);
  if (g >= UPPV.skadaGrad) personHand(s, p, 'skada', `Fick ${SKADA[k].ett} i ${DEL[d].i} ${nar}.`); // personens händelser (steg 9.2.107)
  if (g >= HALSA.radd) { fearPlace(s, p, '', `${p.name} skadades svårt där`); raddAkt(s, p, p.task?.act); }
  if (g >= HALSA.avbryt) avbryt(s, p);
  return undefined;
}
// en blödning inifrån kroppen (inre i SKADOR, steg 16.3.503): ingen olycka, så ingen blir rädd för platsen, men den blöder, ropas ut och
// vårdas som ett sår. o = dödsorsaken om hen dör av den
export function borjaBloda(s: State, p: Person, d: Kroppsdel, k: SkadaTyp, g: number, o: Dodsorsak) {
  (p.skador ??= []).push({ d, k, g, b: 1, g0: g, o });
  if (p.ute === undefined) blodas(s, p.x, p.y, 'skada', g);
  count(s, 'skador'); count(s, 'skada ' + SKADA[k].namn.toLowerCase());
  ropaPaHjalp(s, p); nyttILarmet(s);
}
// skadan kan hamna på en av de finare delarna under den (steg 8.2.1). Scenarierna som prövar en skada på just en viss del stänger av det
export const HALSA_PROV = { grov: false };
// Ett benbrott hamnar bara på en del med ben (steg 15.2.13): revbenen i bålen, inte hjärtat
export const harBen = (d: Kroppsdel) => !DEL[d].utanBen;
function finDel(s: State, p: Person, d: Kroppsdel, k?: SkadaTyp): Kroppsdel {
  const fina = k && SKADA[k].iBen ? FINA[d]?.filter(harBen) : FINA[d];
  if (!fina?.length) return d;
  if (!fina || HALSA_PROV.grov || rnd(s, 'halsa', p) >= HALSA.finChans) return d;
  return fina[Math.floor(rnd(s, 'halsa', p) * fina.length)];
}
const STUMP: Partial<Record<Kroppsdel, Kroppsdel>> = { handV: 'armV', handH: 'armH', fotV: 'benV', fotH: 'benH' };
// de finare delarna direkt under en del (fingrarna under handen), dit en träff kan hamna (finDel)
const FINA = {} as Partial<Record<Kroppsdel, Kroppsdel[]>>;
for (const k of Object.keys(DEL) as Kroppsdel[]) { const u = DEL[k].under as Kroppsdel | undefined; if (u) (FINA[u] ??= []).push(k); }
// det som sitter på en del, i alla led, och försvinner med den (forlora): fingrarna på handen och handen på armen (STUMP)
export const PA_DELEN = {} as Partial<Record<Kroppsdel, Kroppsdel[]>>;
const forelder = (k: Kroppsdel) => (DEL[k].under as Kroppsdel | undefined) ?? STUMP[k];
for (const k of Object.keys(DEL) as Kroppsdel[]) for (let u = forelder(k); u; u = forelder(u)) (PA_DELEN[u] ??= []).push(k);
// en del går förlorad (steg 8.2.3): avbiten, avhuggen, förfrusen eller amputerad. Det som sitter på den försvinner med den, och utom när
// den fryser av blir den en sak på marken med ägarens namn och delen, som ruttnar som maten
export function forlora(s: State, p: Person, d: Kroppsdel, hur: string) {
  if (p.saknas?.includes(d)) return;
  const delar = [d, ...PA_DELEN[d] ?? []];
  for (const q of delar) if (!p.saknas?.includes(q)) (p.saknas ??= []).push(q);
  protesAv(s, p, delar); // protesen på en del som satt på den
  p.skador = p.skador?.filter(w => !delar.includes(w.d));
  p.men = p.men?.filter(m => !delar.includes(m.d));
  // stumpen blöder och gör ont på delen ovanför
  (p.skador ??= []).push({ d: (DEL[d].under as Kroppsdel | undefined) ?? STUMP[d] ?? 'bal', k: 'skarsar', g: 0.5, b: 1, g0: 0.5 });
  uppdateraSinnen(p);
  if (p.ute === undefined) nyKvarleva(s, 'del', p, `${gen(p.name)} ${/^(vänstra|högra) /.test(DEL[d].i) ? DEL[d].i.replace(/(en|et|t)$/, '') : DEL[d].i}`).del = d; // "Häggs vänstra hand"
  count(s, 'delar förlorade');
  const text = `${gen(p.name)} ${DEL[d].i} ${hur}.`;
  log(s, text, 'world', [p.id]); p.fame.push(`Förlorade ${DEL[d].i}`);
  tanke(p, 'forloradeDel', s.now, { del: DEL[d].i });
}
// den som nyss vårdats och blivit frisk: vårdaren får intrycket botare hos dem som ser det (steg 12.1.134)
export function botad(s: State, p: Person) {
  const v = p.vardadAv && s.now - p.vardadAv.t <= HALSA.botDygn * DAY ? byId(s, p.vardadAv.id) : undefined;
  p.vardadAv = undefined;
  if (v && alive(v)) { handelse(s, v, 'botade', p); if (s.styre?.ministrar?.lakekunnig === v.id) ambete(s, 'lakekunnig', 'vardFrisk', vittnen(s, v, p), p); } // den läkekunniges ämbete (steg 15.4.9)
}
// om kroppsdelen används nu (steg B.36): benen och fötterna när hen går, och armarna och händerna i ett arbete och i striden
const delAnvands = (p: Person, d: Kroppsdel) => { const t = p.task; return !!t && (GADELAR.includes(d) ? t.phase !== 'do' || t.act === 'strid' : t.phase === 'do' && (t.act === 'strid' || ACTS[t.act].arbete !== undefined)); };
// en skada som läkt (steg 8.2.4): den kan läka fel och ge ett bestående men, och lämna ett ärr som ändrar utseendet
function laktSkada(s: State, p: Person, w: Skada) {
  if (w.k === 'bistick') return; // ett stick lämnar inget efter sig
  const g0 = w.g0 ?? 0;
  if (g0 >= HALSA.avbryt) { tanke(p, 'friskIgen', s.now); botad(s, p); } // en svår skada som läkt (steg 12.1.131)
  if (SKADA[w.k].inre) return; // inget ärr och inget som läkt fel (steg 16.3.503)
  if (g0 >= HALSA.menGrad && rnd(s, 'halsa', p) < (w.snett ? HALSA.snettMen : w.satt && w.spala ? 0 : HALSA.menChans) * alderMen(s.now, p)) { // ett snett läkt brott ger oftare ett bestående men (steg 9.5.27), och den gamla kroppen får oftare men (steg 16.3.108)
    const ont = !GADELAR.includes(w.d) && !DEL[w.d].syn;
    (p.men ??= []).push({ d: w.d, fel: ont ? 0 : HALSA.menFel, ont: ont ? HALSA.menOnt : 0 });
    uppdateraSinnen(p); count(s, 'men');
    log(s, `${gen(p.name)} ${SKADA[w.k].namn.toLowerCase()} läkte fel.`, 'world', [p.id]);
  }
  if (g0 >= HALSA.arrGrad && w.k !== 'blamarke' && rnd(s, 'halsa', p) < HALSA.arrChans) {
    const fulare = rnd(s, 'halsa', p) < HALSA.arrFulare, ansikte = w.d === 'huvud' || DEL[w.d].under === 'huvud';
    (p.arr ??= []).push({ d: w.d, n: Math.floor(rnd(s, 'halsa', p) * 10) + 1 }); count(s, 'arr');
    if (ansikte) p.pot.skonhet = clamp(p.pot.skonhet + (fulare ? -1 : 0.5) * HALSA.arrSkonhet, 0, 20); // oftast fulare, ibland snyggare
    p.fame.push(`Fick ett ärr i ${DEL[w.d].i}`);
    if (ansikte && !p.binamn && rnd(s, 'halsa', p) < HALSA.arrBinamn) gebinamn(s, p, 'arrig', 1);
  }
}
// handlingarna som görs vid en station med en olycka (fältet olycka i STATIONER): räknas första gången det frågas, när raderna är satta
let vidOlycka: Set<Act> | undefined;
const stationerMedOlycka = () => vidOlycka ??= new Set(STATION_LIST.flatMap(k => stationDef(k)?.olycka ? stationDef(k)!.gor : []));
// olyckan i arbetet p gör (steg 16.3.164): handlingens egen rad i OLYCKOR, annars olyckan på stationen hen står och arbetar vid
export function arbetsOlycka(s: State, p: Person, act: Act): OlyckaDef | undefined {
  const o = OLYCKOR[act];
  if (o || !stationerMedOlycka().has(act)) return o;
  const st = stationVid(s, p, act);
  return st ? stationDef(st.k)?.olycka : undefined;
}
// olyckor i det farliga arbete man gör just nu (OLYCKOR och stationens olycka) och i läget man är i (OLYCKOR_LAGE, steg 12.1.141)
function olyckaSteg(s: State, p: Person, dtSec: number): Dodsorsak | undefined {
  const t = p.task, o = t && t.phase === 'do' ? arbetsOlycka(s, p, t.act) : undefined;
  if (o?.bistick) { binStick(s, p, dtSec, o.riskAv ? o.riskAv(s, p) : 1, o); return undefined; } // bisticken (steg 10.10.22)
  if (o) {
    const pd = ACTS[t!.act], dod = olycka(s, p, dtSec, o, o.fardighet ?? pd.arbete ?? pd.fardighet ?? (pd.hantverk ? 'hantverk' : undefined), o.riskAv ? o.riskAv(s, p) : 1, true);
    if (dod) return dod;
  }
  for (const k in OLYCKOR_LAGE) {
    const l = OLYCKOR_LAGE[k]!, av = l.lage!(s, p);
    if (av <= 0) continue;
    const dod = olycka(s, p, dtSec, l, l.fardighet, av, k);
    if (dod) return dod;
  }
  return undefined;
}
// risken per tid för en rad, sänkt av färdigheten sk, smidigheten och redskapen som lugnar, gånger av; kalla = varifrån olyckan kom
function olycka(s: State, p: Person, dtSec: number, o: OlyckaDef, sk: Skill | undefined, av: number, kalla: Kalla): Dodsorsak | undefined {
  const t = p.task, lugn = t?.tool && o.lugnar?.[t.tool] !== undefined ? o.lugnar[t.tool] : 1;
  if (!chance(s, o.risk * (1 - (sk ? p.skill[sk] : 0) / HALSA.skicklig) * (1 - HALSA.smidig * franMitt(p, 'smidighet', s.now)) * lugn * av / HOUR_S, dtSec, 'halsa', p)) return undefined;
  const k = pick(s, o.typer, 'halsa', p), d = pick(s, o.delarAv?.[k] ?? o.delar, 'halsa', p), u = rnd(s, 'halsa', p);
  count(s, 'olyckor'); // skadorna i arbetet (de i slagsmål och straff räknas inte här)
  return skada(s, p, d, k, o.min + u * u * (o.max - o.min), o.dod, o.nar, false, undefined, kalla);
}
// kroppen varje steg (healthStep i steg.ts): olyckor, blödningen, läkningen och blodet som kommer tillbaka.
// Returnerar dödsorsaken om personen dog
export function halsaSteg(s: State, p: Person, dtSec: number): Dodsorsak | undefined {
  const dod = olyckaSteg(s, p, dtSec);
  if (dod) return dod;
  forfrysning(s, p, dtSec);
  svimmaSteg(s, p);
  if (!p.skador?.length) { if ((p.blod ?? 1) < 1 && lakerFullt(p)) p.blod = Math.min(1, p.blod! + dtSec / (HALSA.blodTillbaka * HOUR_S)); return undefined; }
  let slappt = false; // en annan tryckte på ett sår som ännu blöder och har gått därifrån
  for (const w of p.skador) { if (w.tr !== undefined && !trycker(s, p, w.tr)) { slappt ||= w.tr !== p.id && w.b > 0; w.tr = undefined; } /* den som tryckte har släppt (steg 15.1.101) */ w.fg = forbandGammalt(s, w) ? 1 : undefined; } // ett gammalt förband blöder igenom (steg 15.1.102)
  if (slappt && p.task && tryckerSjalvSen(p)) avbryt(s, p); // den skadade märker det på en gång och väljer om: hen kan trycka själv igen (steg 16.3.613)
  const h = dtSec / HOUR_S, blod = blodning(p), mat = lakerFullt(p), lak = (mat ? 1 : HALSA.lakSamre) * vilaLak(s, p) * lakFaktor(p) * alderLak(s.now, p); // åldern gäller alla sår (steg 16.3.108)
  p.blod = clamp((p.blod ?? 1) - blod * h, 0, 1);
  const kryper = !kanGa(p) && p.task !== undefined && p.task.phase !== 'do'; // den som kravlar lämnar ett släpspår (steg 3.7.19)
  if (p.ute === undefined) blodDroppar(s, p, blod, dtSec, kryper ? 'kryp' : 'blodning', kryper ? Math.atan2(p.task!.ty - p.y, p.task!.tx - p.x) : undefined);
  for (const w of p.skador) {
    if (w.drog !== undefined && s.now >= w.drog) w.drog = undefined; // det utdragna såret blöder som vanligt igen (steg 9.5.21)
    if (w.av !== undefined) { w.b = 0; if (!arStort(w) && !vantarPaFore(s, p, w)) w.av = undefined; else if (s.now - w.av > HALSA.avsnoraTim * HOUR) { (p.men ??= []).push({ d: w.d, fel: HALSA.menFel, ont: 0 }); w.av = undefined; w.b = arStort(w) ? 1 : 0; count(s, 'avsnorningSkadade'); log(s, `${gen(p.name)} ${DEL[w.d].i} skadades av att vara avsnört för länge.`, 'world', [p.id]); } } // avsnörningen (steg 9.5.15)
    const g0 = blodGrad(w); // levringen räknas ur sårets första grad (steg 15.1.103) och det som spräckte huden (steg 16.3.182)
    if (w.b > 0 && g0 < HALSA.storSar) w.b = Math.max(0, w.b - h / (HALSA.levrar * (0.5 + g0) * (g0 < HALSA.vardFel ? 1 : HALSA.medelLevrar))); // ett stort sår levrar sig inte (steg 9.5.14)
    infSteg(s, p, w, h, dtSec);
    if (SKADA[w.k].satts && !w.satt && !w.snett && !BARA_VILA.has(w.d) && w.t0 !== undefined && s.now - w.t0 > HALSA.sattTim * HOUR) w.snett = 1; // inte satt i tid: läker snett (steg 9.5.27)
    if (SKADA[w.k].spjalas && w.satt && !w.spala && delAnvands(p, w.d) && rnd(s, 'halsa', p) < 1 - Math.exp(-HALSA.glider * h)) { w.satt = undefined; w.snett = 1; w.gled = 1; count(s, 'benGled'); } // utan spjäla glider det satta benet (steg B.36)
    if (w.inf === undefined) w.g -= h * lak / SKADA[w.k].lakTim * (w.k === 'brannskada' ? 1 + SALVA.bransk * salvaVerkan(w) : 1) * (w.snett ? 0.5 : 1); // ett infekterat sår läker inte; salvan hjälper brännskadan (steg 9.5.10)
  }
  if (p.skador.some(w => (w.inf ?? 0) >= 1)) return 'kallbrand';
  const gf = gift(s, p); p.gift = gf > 0 ? gf : undefined;
  if (gf >= BIN.giftDod) return 'bistick';
  if (p.blod < RYKTE.seglivBlod) p.naraDod = 1; // nära att förblöda (seglivad, steg 15.3.16)
  for (const w of p.skador) if (w.g <= 0) laktSkada(s, p, w);
  p.skador = p.skador.filter(w => w.g > 0);
  uppdateraSinnen(p);
  if (!p.skador.length) { p.skador = undefined; if (p.naraDod) { p.naraDod = undefined; handelse(s, p, 'overlevde', undefined, 'såren som nästan tog livet av ' + honom(p)); } } // seglivad (steg 15.3.16)
  else if (blod === 0 && mat) p.blod = Math.min(1, p.blod + h / HALSA.blodTillbaka);
  if (p.blod < HALSA.blodDod) { if (p.ute === undefined) blodas(s, p.x, p.y, 'forblodning', 1); return 'blod'; }
  // tiden kvar (steg 9.5.14): när den blir kort blir det en notis, en gång per gång hen börjar blöda illa
  const kvar = tidKvar(p);
  if (kvar < HALSA.kortTim && !p.blodNotis) { p.blodNotis = 1; notis(s, 'blodning', `${p.name} förblöder om ${spelTid(kvar * HOUR)} om ingen hjälper.`, [p.id], p.ute === undefined ? { x: Math.floor(p.x), y: Math.floor(p.y) } : undefined); }
  else if (kvar >= HALSA.kortTim) p.blodNotis = undefined;
  const ont = smarta(p);
  if (ont > HALSA.ontGrans) tanke(p, 'harOnt', s.now, { v: -HALSA.smartaHumor * ont });
  return undefined;
}

// den som är mycket kall kan få förfrysta fingrar och tår (steg 8.2.3)
function forfrysning(s: State, p: Person, dtSec: number) {
  if (p.warm >= HALSA.forfrysVarm || !chance(s, HALSA.forfrysRisk / HOUR_S, dtSec, 'halsa', p)) return;
  const fina: Kroppsdel[] = ['fingrarV', 'fingrarH', 'tarV', 'tarH'], d = fina[Math.floor(rnd(s, 'halsa', p) * fina.length)];
  if (p.saknas?.includes(d)) return;
  const fore = (p.skador ?? []).filter(w => w.d === d && w.k === 'forfrysning').reduce((a, w) => a + w.g, 0);
  (p.skador ??= []).push({ d, k: 'forfrysning', g: HALSA.forfrysGrad, b: 0, g0: HALSA.forfrysGrad });
  count(s, 'förfrysningar');
  if (fore + HALSA.forfrysGrad >= HALSA.forloraGrad) forlora(s, p, d, 'frös bort');
}
// att svimma och vakna (steg 8.2.6). Den som svimmat ligger där hen är (ARBETEN i val.ts) och bärs hem som den som inte kan gå
function svimmaSteg(s: State, p: Person) {
  if (!p.svimmat) {
    if (medvetande(p) >= HALSA.svimma && blodSteg(p) < 4) return; // under HALSA.svim svimmar man av blodförlusten (steg 9.5.17)
    p.svimmat = true; avbryt(s, p); p.task = undefined; count(s, 'svimmat');
    ropaPaHjalp(s, p); nyttILarmet(s); // den som svimmar ropar som en skada gör, och hjälpen kommer (steg 15.1.104)
    log(s, `${loggNamn(p)} svimmade.`, 'world', [p.id]);
  } else if (medvetande(p) >= HALSA.vakna && blodSteg(p) < 4) { p.svimmat = undefined; if (p.task?.act === 'medvetslos') p.task = undefined; }
}

// ---------- infektionen och läkningen (steg 2.5.2) ----------
// man läker fortare när man sover eller vilar på sin sovplats, och fortare till inne i ett hus
function vilaLak(s: State, p: Person) {
  const t = p.task;
  if (!t || t.phase !== 'do' || ACTS[t.act].plats !== 'sang' || !ACTS[t.act].vila) return 1;
  return HALSA.vila * (roomAt(s, p.x, p.y) ? HALSA.inne : 1) * lakKrok.badd(s, p); // och fortare i sjukbädden (steg 12.4.10)
}
// läkningen i sjukbädden (steg 12.4.10), satt i mobler.ts (som läses efter den här filen)
export const lakKrok = { badd: (_s: State, _p: Person) => 1 };
// ett sår som levrat sig, sytts eller läkt kan inte längre bli infekterat (steg 15.1.105, Vården: Risken); det avsnörda blöder
// inte men är öppet
const infOppet = (w: Skada) => iHuden(w) && !w.sydd && (w.b > 0 || w.av !== undefined);
// ett öppet sår kan bli infekterat, mer ju större det är, mindre för den som vilar och mer om vapnet var blodigt (steg 15.1.105); infektionen växer tills den rengörs, och från kallbranden hjälper inte det
function infSteg(s: State, p: Person, w: Skada, h: number, dtSec: number) {
  if (w.inf === undefined) {
    if (!infOppet(w) || !chance(s, HALSA.infRisk * (SKADA[w.k].inf ?? 1) * (0.5 + w.g) * (vilaLak(s, p) > 1 ? HALSA.vilaRisk : 1) * (w.smuts ? HALSA.blodigt : 1) * (w.pl ? HALSA.infSmuts : 1) * (w.sh ? HALSA.smutsHand : 1) * ((w.ren ?? 0) > s.now ? HALSA.infRen : 1) * forbandRisk(w.f) * (forbandGammalt(s, w) ? HALSA.gammaltForband : 1) * (w.rh === 2 ? HALSA.tval : w.rh ? HALSA.renaHander : 1) * (w.fast ? HALSA.fastInf : 1) * (1 - SALVA.skydd * salvaVerkan(w)) / HOUR_S, dtSec, 'halsa', p)) return; // ett gammalt förband och rena händer (steg 9.5.25) // sårslaget, smutsen, rengöringen och förbandet (steg 9.5.24); läkesalvan sänker risken (steg 9.5.10)
    w.inf = 0; w.mot = 0; w.r = 1 - SJUK.spann + 2 * SJUK.spann * rnd(s, 'halsa', p); count(s, 'infektioner'); count(s, 'infektioner_' + w.k); // infektionens egen takt (steg 15.1.106), per sårslag (steg 15.1.135)
    const v = w.vardare !== undefined ? byId(s, w.vardare) : undefined; // den som vårdade såret förstår att händerna och redskapen inte var rena (steg 9.5.25)
    if (v && alive(v) && w.sh && kn(v, 'renahander') < 1) { learnK(v, 'renahander', HALSA.renaLar, s.now); count(s, 'renaHanderLart'); }
    if (w.g >= HALSA.logg) log(s, `${gen(p.name)} sår i ${DEL[w.d].i} blev infekterat.`, 'world', [p.id]);
    return;
  }
  // kroppen kämpar mot infektionen (steg 15.1.106, Sjukdomar: Motståndet): motståndet växer med näringen, vilan, värmen och
  // örtteet som i sjukdomarna, och när det når 1 är infektionen botad. Från kallbranden i en arm eller ett ben räddar bara amputationen
  const vilar = vilaLak(s, p) > 1, varm = p.warm >= KROPP.kallt;
  w.mot = Math.min(1, (w.mot ?? 0) + h / HALSA.infMotTim * naringMot(p) * (vilar ? SJUK.vila : 1) * (varm ? 1 : SJUK.fryser) * teKrok.faktor(s, p));
  if (w.mot >= 1 && !(w.inf >= HALSA.kallbrand && DEL[w.d].ute)) { infBotad(s, w); count(s, 'infMotVann'); return; }
  const fore = w.inf;
  infStadieNotis(s, p, w);
  // infektionen växer i sin egen takt, långsammare för den som vilar i värme (steg 9.5.25); sköljningen och salvan bromsar, mest i
  // rodnaden och inte alls i kallbranden (steg 9.5.10 och 15.1.106)
  const broms = ((w.ren ?? 0) > s.now ? 1 : 0) + (w.salva !== undefined ? SALVA.dampa * salvaVerkan(w) : 0);
  w.inf += h * ((w.r ?? 1) / HALSA.infTim * (vilar && varm ? HALSA.vilaInf : 1) - broms / HALSA.infLak * Math.max(0, 1 - w.inf / HALSA.kallbrand));
  if (w.inf <= 0) { infBotad(s, w); return; }
  if (fore < HALSA.kallbrand && w.inf >= HALSA.kallbrand) { count(s, 'kallbrand'); log(s, `${p.name} fick kallbrand i ${DEL[w.d].i}.`, 'world', [p.id]); }
}

function infBotad(s: State, w: Skada) { w.inf = w.mot = w.r = w.ren = w.infNotis = undefined; count(s, 'infektioner botade'); }

// benbrottet (steg 9.5.27): revbenen (bålen) och skallen (huvudet) sätts inte utan vilas bara; barn läker fortare och gamla långsammare
export const BARA_VILA = new Set<Kroppsdel>(['bal', 'huvud']);
// åldern och läkningen (steg 16.3.108): barn läker fortare, och den som är över ALDER.lakGammal läker långsammare, för alla sår
const alderLak = (now: number, p: Person) => { const a = ageOf(p, now); return a < ALDER.vuxen ? HALSA.barnLak : a > ALDER.lakGammal ? HALSA.gammalLak : 1; };
const alderMen = (now: number, p: Person) => ageOf(p, now) > ALDER.lakGammal ? HALSA.gammalMen : 1; // ... och får oftare men
// infektionens tre stadier (steg 9.5.24): rodnad, feber och kallbrand, med en notis när det blir värre (en gång per stadium och sår)
export const INFSTADIER = ['', 'Rodnad', 'Feber', 'Kallbrand'] as const;
export const infStadium = (w: Skada) => w.inf === undefined ? 0 : w.inf < HALSA.feber ? 1 : w.inf < HALSA.kallbrand ? 2 : 3;
// har p feber nu: av ett sår vars infektion gett feber, eller av en sjukdom med feber bland följderna (profetens syn, kult.ts)
export const harFeber = (p: Person) => sjukFeber(p) > 0 || !!p.skador?.some(w => infStadium(w) >= 2);
function infStadieNotis(s: State, p: Person, w: Skada) {
  const st = infStadium(w);
  if (st >= 2 && (w.infNotis ?? 0) < st) { w.infNotis = st; notis(s, 'infektion', `${gen(p.name)} sår i ${DEL[w.d].i} har ${st === 2 ? 'gett feber' : 'fått kallbrand'}${st === 2 ? ': det behöver sköljas och vila i värme' : ': delen behöver tas av'}.`, [p.id], { x: Math.floor(p.x), y: Math.floor(p.y) }); }
}
// ---------- vården (steg 2.5.2) ----------
// Vårdregistret VARD (steg 9.5.6, Hälsosystemet i detalj: Vårdregistret): varje behandling är en rad med kravet (vilka sår den
// gäller), materialet, redskapet, färdigheten i Läkekonst som krävs, tiden i minuter, risken att det går fel och brådskan (högre
// görs först). Valet och vården frågar registret, kortet visar vad som behövs härnäst och `npm run vard` skriver ut det.
export interface VardDef {
  namn: string; text: string; krav: (s: State, q: Person, w: Skada, g: Person) => boolean;
  material?: Record<string, number>; fardighet?: number;
  // det behandlingen kräver utöver materialet (steg 16.3.106): vardKan läser bara fälten.
  // redskap: ett av dem, det första som finns används (ett slitet redskap räknas under 1 men skär och syr ändå); stump: hur stort
  // såret efter en avtagen del blir med varje redskap; vatska: vätskan som tas ur en behållare (salvan); nagot: minst ett av
  // materialen (förbandet: remsa eller mossa), som den som stannar hos den skadade inte har ur förrådet (stannaHos); balte: remsan
  // i bältet räcker; riva: i nöd rivs en remsa ur ett plagg som den skadade eller den som vårdar har på sig
  redskap?: string[]; stump?: Record<string, number>; vatska?: string; nagot?: string[]; balte?: true; riva?: true;
  // det som görs före (steg 16.3.107): fore är raderna som ska vara gjorda på såret innan raden gäller, och gjord säger om radens
  // verkan sitter på såret (avsnörningen). En rad i fore gäller också när en rad som väntar på den behövs och kan göras (loopen efter vardKan); behov
  // är den väntande radens eget krav, utan det som ska göras före
  fore?: string[]; gjord?: (w: Skada) => boolean; behov?: VardDef['krav'];
  tid: number; risk: number; bradska: number; andra?: true | 'inre'; hel?: true; // hel = gäller hela människan, inte ett sår (w saknas)
  // andra = man kan inte göra den på sig själv: true aldrig, 'inre' inte på det som blöder inifrån (inre i SKADOR, steg 16.3.503)
  gor: (s: State, g: Person, q: Person, w: Skada) => void;
  fel?: (s: State, g: Person, q: Person, w: Skada) => void; // det som händer när behandlingen misslyckas, med chansen risk (vardGor, steg 15.1.110)
}
const stor = (w: Skada) => oppet(w) && w.g * hudAv(w) >= HALSA.vardFel; // ett litet sår behöver ingen vård (steg 9.5.14 och 16.3.182)
// läkesalvan (steg 9.5.10, Hälsosystemet i detalj: Resten av hälsan): görs bara i örtköket, har kvalitet och läggs på såret. Den sänker
// risken för infektion (skydd), dämpar en infektion som börjat (dampa) och hjälper brännskador att läka (bransk), mer ju bättre den är
export const SALVA = balans('salva', {
  skydd: 0.8, // så mycket mindre risk för infektion med en normal salva
  dampa: 0.5, // en infektion som börjat går tillbaka så här fort (gånger rengöringens takt)
  bransk: 1, // en brännskada läker så här mycket fortare
  verkan: [0.4, 0.7, 1, 1.15, 1.3, 1.6], // hur bra salvan verkar, per kvalitet (usel till ★)
});
export const salvaVerkan = (w: Skada) => w.salva === undefined ? 0 : Math.min(1.25, SALVA.verkan[w.salva]);
// vätskan till vården (VardDef.vatska) finns i en behållare (vatskor.ts sätter kroken): hur mycket byn har av vätskan k, och en
// tas (dess kvalitet)
export const vardVatska = { har: (_s: State, _k: string) => 0, ta: (_s: State, _k: string): number | undefined => undefined };
// var materialet till vården tas (steg 11.5.16): hemma ur byns förråd och det vårdaren bär, på resan ur sällskapets packning
// (vardKalla.pack sätts medan sällskapet vårdar, resa.ts), och rader är det som går att göra där (VAGVARD på resan; hemma allt)
export const vardKalla: { pack?: Record<string, number>; rader?: VardDef[] } = {};
const har = (s: State, g: Person, k: string) => vardKalla.pack ? Math.floor(vardKalla.pack[k] ?? 0) : getable(s, g, k);
function ta(s: State, g: Person, k: string, n: number) {
  const pk = vardKalla.pack;
  if (!pk) { takeMaterial(s, g, k, n); return; }
  pk[k] = (pk[k] ?? 0) - n; if (pk[k]! <= 0) delete pk[k];
}
export const teKrok = { vill: (_s: State, _q: Person) => false, drick: (_s: State, _q: Person) => {}, faktor: (_s: State, _q: Person) => 1 }; // faktor: teet gånger motståndet (steg 15.1.106)
export const VARD: Record<string, VardDef> = {
  dra_ut: { namn: 'Dra ut pilen', text: 'Drar ut det som sitter fast i såret', krav: (_s, _q, w) => stor(w) && !!w.fast, tid: 1, risk: 0, bradska: 4, gor: (s, _g, _q, w) => { w.fast = undefined; w.drog = s.now + HALSA.draTim * HOUR; w.b = Math.max(w.b, 1); count(s, 'spjut utdragna'); } }, // den som vårdar tar ut det som fastnat (steg 3.7.7): det blöder mer en stund (steg 9.5.21)
  // ett sår som inte är stort slutar blöda; på ett stort halverar trycket flödet så länge vårdaren trycker (steg 15.1.101), också
  // under förbandet. Ett stort sår som blöder behöver trycket så länge det blöder, också av den som redan trycker: hen trycker vidare
  // när hen väljer igen, och en behandling görs en gång per vård (t.vg i vardKlar) (steg 16.3.183)
  trycka: { namn: 'Trycka', text: 'Trycker på såret så att det slutar blöda', krav: (_s, _q, w) => stor(w) && w.b > 0, tid: 1, risk: 0, bradska: 5, gor: (s, g, _q, w) => { tryckPa(w, g.id); count(s, 'sar tryckta'); } },
  forband: { namn: 'Lägga förband', text: 'Lägger en remsa eller mossa på såret', krav: (_s, _q, w) => stor(w) && !w.f && w.inf === undefined, tid: 2, risk: 0, bradska: 3, andra: 'inre', nagot: ['remsa', 'mossa'], balte: true, riva: true, gor: (s, g, q, w) => { const av = forbandAv(s, g, VARD.forband); let remsa = false; if ((g.forbandMed ?? 0) > 0) { g.forbandMed! -= 1; if (!g.forbandMed) g.forbandMed = undefined; remsa = true; } else if (av.includes('remsa')) { ta(s, g, 'remsa', 1); remsa = true; } const mossa = av.includes('mossa'); if (mossa) ta(s, g, 'mossa', 1); if (!remsa && !mossa) { if (rivRemsa(s, q, g)) remsa = true; else return; } w.f = (remsa && mossa ? 3 : remsa ? 2 : 1) as 1 | 2 | 3; w.fT = s.now; if (!arStort(w)) w.b = 0; /* steg 15.1.102 */ vardadAv(s, w, g); count(s, 'forband'); if (w.f === 3) count(s, 'forbandMossaRemsa'); } }, // mossan under remsan när båda finns (steg 12.1.6); i nöd rivs en remsa ur ett plagg (steg 9.5.15)
  byta: { namn: 'Byta förband', text: 'Byter det gamla förbandet', krav: (s, _q, w) => forbandGammalt(s, w), tid: 2, risk: 0, bradska: 2, andra: 'inre', nagot: ['remsa', 'mossa'], gor: (s, g, _q, w) => { const av = forbandAv(s, g, VARD.byta), remsa = av.includes('remsa'), mossa = av.includes('mossa'); if (!remsa && !mossa) return; if (remsa) ta(s, g, 'remsa', 1); if (mossa) ta(s, g, 'mossa', 1); w.f = (remsa && mossa ? 3 : remsa ? 2 : 1) as 1 | 2 | 3; w.fT = s.now; w.fg = undefined; if (!arStort(w)) w.b = 0; /* steg 15.1.102 */ vardadAv(s, w, g); count(s, 'forbandBytt'); } }, // steg 9.5.25
  avsnora: { namn: 'Avsnöra', text: 'Snör av armen eller benet ovanför såret', krav: (_s, _q, w) => oppet(w) && arStort(w) && !!DEL[w.d].ute && w.b > 0 && w.av === undefined && !w.sydd && !w.f, material: { rep: 1 }, tid: 1, risk: 0.1, bradska: 6, gjord: w => w.av !== undefined, gor: (s, g, _q, w) => { ta(s, g, 'rep', 1); w.av = s.now; w.b = 0; count(s, 'avsnort'); },
    fel: (s, g, _q, w) => { ta(s, g, 'rep', 1); w.av = s.now - HALSA.avsnoraTim * HOUR / 2; w.b = 0; count(s, 'avsnort'); } }, // för hårt: delen skadas efter halva tiden (steg 15.1.110) // ett stort sår i en arm eller ett ben (steg 9.5.15)
  // avsnörningen lossas när förbandet ligger (steg 15.1.102): förbandet håller flödet, och delen skadas inte
  lossa: { namn: 'Lossa avsnörningen', text: 'Lossar repet runt armen eller benet när förbandet ligger', krav: (s, q, w) => w.av !== undefined && !!w.f && !vantarPaFore(s, q, w), tid: 1, risk: 0, bradska: 3.5, /* inte medan amputationen väntar på avsnörningen (steg 16.3.107) */ gor: (s, _g, _q, w) => { w.av = undefined; w.b = arStort(w) ? 1 : 0; count(s, 'avsnorningLossad'); } },
  skolja: { namn: 'Skölja', text: 'Sköljer det infekterade såret rent', krav: (s, _q, w) => w.inf !== undefined && w.inf < HALSA.kallbrand && !((w.ren ?? 0) > s.now), tid: 3, risk: 0, bradska: 2, gor: (s, g, _q, w) => { const f = vardKalla.pack ? undefined : vattenKrok.ta(s); w.ren = s.now + HALSA.renTim * (1 + g.skill.lakekonst * HALSA.lakeRen) * (f ?? HALSA.torrt) * HOUR; vardadAv(s, w, g); count(s, 'sar rengjorda'); } }, // läkekonsten håller såret rent längre (steg 9.5.7); det som håller såret rent längst (VATSKOR.sar, steg 9.5.25 och 10.7.27)
  sy: { namn: 'Sy', text: 'Syr ihop såret med bennålen och en sena', krav: (_s, _q, w) => iHuden(w) && arStort(w) && !w.sydd, material: { rep: 1 }, redskap: ['nal'], fardighet: HALSA.syLak, /* lite Läkekonst krävs, och den skickligare misslyckas mer sällan genom risken (steg 16.3.105) */ tid: 5, risk: 0.2, bradska: 4, andra: true, gor: (s, g, _q, w) => { ta(s, g, 'rep', 1); w.sydd = 1; w.b = 0; w.av = undefined; w.g = Math.min(w.g, HALSA.storSar - 0.01); w.g0 = Math.min(w.g0 ?? w.g, HALSA.storSar - 0.01); /* det sydda såret levrar sig (steg 15.1.103) */ count(s, 'sytt'); },
    fel: (s, g, _q, w) => { ta(s, g, 'rep', 1); w.g = Math.min(1, w.g + 0.05); } }, // sömnaden går fel: såret blir värre och syns inte ihop (steg 15.1.110) // det sydda såret är medelstort och levrar sig (steg 9.5.15)
  salva: { namn: 'Smörja med läkesalva', text: 'Lägger läkesalva på såret', krav: (_s, _q, w) => (stor(w) && iHuden(w) || w.k === 'brannskada') && w.salva === undefined && (w.inf ?? 0) < HALSA.kallbrand, tid: 2, risk: 0, bradska: 2, vatska: 'salva', gor: (s, _g, _q, w) => { const q = vardVatska.ta(s, 'salva'); if (q !== undefined) { w.salva = q; count(s, 'salvaPaSar'); } } }, // steg 9.5.10
  satta: { namn: 'Sätta benet', text: 'Drar benet rätt så att det läker rakt', krav: (s, _q, w) => !!SKADA[w.k].satts && !w.satt && !w.snett && !BARA_VILA.has(w.d) && w.t0 !== undefined && s.now - w.t0 <= HALSA.sattTim * HOUR, tid: 3, risk: HALSA.sattaFel, bradska: 3, andra: true, gor: (s, _g, q, w) => { w.satt = 1; tanke(q, 'benetDrogs', s.now); count(s, 'benSatt'); },
    fel: (s, _g, q, w) => { w.snett = 1; tanke(q, 'benetDrogs', s.now); count(s, 'benSattFel'); } }, // steg 9.5.28; det som går fel läker snett (vardGor, steg 15.1.110)
  spala: { namn: 'Spjäla', text: 'Binder en spjäla av två grenar och en remsa runt brottet', krav: (_s, _q, w) => !!SKADA[w.k].spjalas && !!w.satt && !w.spala && !BARA_VILA.has(w.d), material: { grenar: 2 }, tid: 2, risk: 0, bradska: 2, andra: true, gor: (s, g, _q, w) => { ta(s, g, 'grenar', 2); if (har(s, g, 'remsa') >= 1) ta(s, g, 'remsa', 1); else if (har(s, g, 'rep') >= 1) ta(s, g, 'rep', 1); w.spala = 1; count(s, 'spjalat'); } }, // steg 9.5.28
  protes: { namn: 'Sätta på en protes', text: 'Sätter på träbenet, kryckan, kroken eller ögonlappen och spänner remmarna', krav: (s, q) => !!protesFor(s, q), tid: 2, risk: 0, bradska: 0.5, andra: true, hel: true, gor: (s, _g, q) => protesPa(s, q) }, // steg 10.11.19: den som behöver den mest får den först (protes.ts)
  forlossa: { namn: 'Hjälpa vid förlossningen', text: 'Hjälper modern att föda och stannar hos henne tills barnet kommit', krav: (_s, q, _w, g) => !!q.foder && q.foder.hjalp === undefined && g !== q, tid: 0, risk: 0, bradska: 3, andra: true, hel: true, gor: (_s, g, q) => { q.foder!.hjalp = g.id; } }, // steg 12.1.82: hjälparen stannar (vardKlar), och vården sänker riskerna (forlossning.ts)
  // tvålen mot smittan (steg 13.5.3): den som kan Smittan tvättar sig med 1 tvål när någon i huset smittar (smittaTimme i
  // sjukdom.ts) och efter att ha vårdat en sjuk (vardatSjuk, steg 13.10.18), och smittar och smittas sedan hälften så lätt i ett dygn
  tvatta: { namn: 'Tvätta sig med tvål', text: 'Tvättar sig med tvål efter att ha varit i samma hus som en som smittar, eller vårdat hen', krav: (s, q, _w, g) => g === q && kn(q, 'smitta') >= 0.5 && (q.smittNara ?? -Infinity) > s.now - HALSA.tvalTim * HOUR && !((q.tval ?? -Infinity) > s.now), material: { tval: 1 }, tid: 1, risk: 0, bradska: 1, hel: true, gor: (s, g) => {
    ta(s, g, 'tval', 1); g.tval = s.now + HALSA.tvalTim * HOUR; g.smutsH = undefined; count(s, 'tvalSmitta'); // händerna blir rena (steg 16.3.104)
    if (forstaGang(s, 'tvalSmittaForsta')) log(s, `${g.name} tvättade sig med tvål efter att ha varit hos de sjuka, så att smittan inte skulle fastna.`, 'world', [g.id]);
  } },
  // örtteet (steg 9.5.8, 10.2.34 och 13.8.1): den som är sjuk eller har ett infekterat sår och är hemma dricker te (teKrok sätts i
  // vatskor.ts). Teets värme är ett av sätten att bli varm (VARMA i varme.ts)
  te: { namn: 'Dricka örtte', text: 'Dricker örtte av rölleka mot sjukdomen eller såret', krav: (s, q, _w, g) => g === q && teKrok.vill(s, q), tid: 1, risk: 0, bradska: 1, hel: true, gor: (s, _g, q) => teKrok.drick(s, q) },
  amputera: { namn: 'Amputera', text: 'Skär bort det som fått kallbrand, med sågen, kniven eller yxan, för att rädda livet', krav: (_s, _q, w) => (w.inf ?? 0) >= HALSA.kallbrand && !!DEL[w.d].ute, tid: 10, risk: 0.3, bradska: 1, andra: true, fore: ['avsnora'], // en annan gör den (andra), på en avsnörd del (steg 16.3.107)
    // det man amputerar med och hur stort såret blir, det minsta först (steg 12.5.1): sågen, järnkniven, kniven och yxan
    redskap: ['sag', 'jarnkniv', 'kniv', 'jarnyxa', 'yxa'], stump: { sag: HALSA.ampSag, jarnkniv: HALSA.ampJarnkniv, kniv: HALSA.ampKniv, jarnyxa: HALSA.ampYxa, yxa: HALSA.ampYxa },
    gor: (s, g, q, w) => amputera(s, g, q, w, 0), fel: (s, g, q, w) => amputera(s, g, q, w, HALSA.ampFel) }, // steg 8.2.3: med kniven går det bättre än med yxan (steg 9.5.25), och bäst med sågen (steg 12.5.1)
};
export const VARD_LIST = Object.keys(VARD);
// väntar en behandling på det som gjorts före på såret (steg 16.3.107): då sitter avsnörningen kvar också på ett sår som inte är stort
export const vantarPaFore = (s: State, q: Person, w: Skada) => VARD_LIST.some(k => !!VARD[k].behov?.(s, q, w, q));
// amputationen (steg 8.2.3): stumpen blir så stor som redskapet ger (VardDef.stump). Repet sitter kvar ovanför stumpen när den är
// en arm eller ett ben (steg 16.3.107), så att stumpen inte blöder förrän förbandet ligger och avsnörningen lossas
function amputera(s: State, g: Person, q: Person, w: Skada, fel: number) { const v = VARD.amputera, m = redskapMed(s, g, v), av = w.av; forlora(s, q, w.d, 'amputerades'); const st = q.skador?.[q.skador.length - 1]; if (st && m) st.g = Math.min(1, (v.stump?.[m] ?? 1) + fel); if (st && av !== undefined && DEL[st.d].ute) { st.av = av; st.b = 0; } count(s, 'amputerat'); if (m) count(s, 'amputerat_' + m); }
// behandlingen k på såret w (steg 15.1.110, Vårdregistret): den kan gå fel med radens risk, mindre för den med mer Läkekonst
// (HALSA.lakeRisk), och då görs radens fel i stället. Materialet går åt ändå
export function vardGor(s: State, g: Person, q: Person, w: Skada, k: string) {
  const v = VARD[k];
  if (w && !v.hel) vardSmuts(s, g, q, w);
  if (v.fel && v.risk > 0 && rnd(s, 'halsa', g) < v.risk * Math.max(0, 1 - g.skill.lakekonst / HALSA.lakeRisk)) { v.fel(s, g, q, w); count(s, 'vardFel_' + k); return; }
  v.gor(s, g, q, w);
}
// redskapet g har till behandlingen v, det första i radens lista som finns (ett slitet redskap räknas under 1, amountOf räknar
// skicket, men skär och syr ändå)
export const redskapMed = (s: State, g: Person, v: VardDef) => v.redskap?.find(k => har(s, g, k) > 0);
// det av radens nagot som g har (steg 12.1.57): den som stannar hos den skadade har inte förrådets (stannaHos)
export const forbandAv = (s: State, g: Person, v: VardDef) => g.task?.stanna ? [] : (v.nagot ?? []).filter(m => har(s, g, m) >= 1);
const plaggAtt = (s: State, q: Person, g: Person) => tingOf(s).some(k => (k.bar === q.id || k.bar === g.id) && !!SAKER[k.k]?.klad && k.c > 0.3);
// kan man göra behandlingen v på sitt eget sår w (fältet andra, Vårdregistret)? När den gäller står i krav, oavsett vem som vårdar
const kanSjalv = (v: VardDef, w?: Skada) => !v.andra || v.andra === 'inre' && !(w && SKADA[w.k].inre);
// kan g göra behandlingen v (steg 16.3.106): radens fält säger vad som krävs (händerna, redskapet, vätskan, förbandet, materialet
// och färdigheten), och platsen om vården görs utanför byn (vardKalla.rader), och inget annat prövas här. w = såret den görs på
export const vardKan = (s: State, g: Person, v: VardDef, q?: Person, w?: Skada) => (q !== g || kanSjalv(v, w)) && (!vardKalla.rader || vardKalla.rader.includes(v)) && (!v.redskap || !!redskapMed(s, g, v)) && (!v.vatska || vardVatska.har(s, v.vatska) > 0)
  && (!v.nagot || !!v.balte && (g.forbandMed ?? 0) > 0 || forbandAv(s, g, v).length > 0 || !!v.riva && !!q && plaggAtt(s, q, g))
  && Object.entries(v.material ?? {}).every(([m, n]) => har(s, g, m) >= n) && (v.fardighet === undefined || g.skill.lakekonst >= v.fardighet);
// det som görs före (steg 16.3.107, Vårdregistret): en rad med fore gäller först när raderna i fore är gjorda på såret, och en rad i
// fore gäller också när den väntande raden behövs och dess verkan inte sitter på såret, om samma vårdare kan göra den väntande där
// (vardKan: händerna, redskapet och platsen). Avsnörningen är ett led i amputationen och görs inte för sig själv
for (const v of Object.values(VARD)) if (v.fore) {
  const behov = v.krav, fore = v.fore;
  v.behov = behov;
  v.krav = (s, q, w, g) => behov(s, q, w, g) && fore.every(f => VARD[f].gjord!(w));
  for (const f of fore) { const d = VARD[f], eget = d.krav; d.krav = (s, q, w, g) => eget(s, q, w, g) || !d.gjord!(w) && behov(s, q, w, g) && vardKan(s, g, v, q, w); }
}
// det vårdaren bär till den skadade (HAMTAS.varda i hamtning.ts, steg 11.1.74): ett förband (en remsa, annars mossa) till
// varje sår som behöver ett, och materialet till behandlingarna. På resan tas det ur packningen
export function vardHamtas(s: State, g: Person, t: Task) {
  const q = vardKalla.pack || t.stanna ? undefined : byId(s, t.ref); // den som stannar går inte om lagret
  if (!q) return undefined;
  const av: Record<string, number> = {};
  for (const w of q.skador ?? []) for (const k of ['sy', 'forband', 'byta', 'spala']) {
    const v = VARD[k];
    if (!v.krav(s, q, w, g) || q === g && !kanSjalv(v, w)) continue; // inget hämtas till det man inte kan göra själv (steg 16.3.503)
    if (!v.nagot) { for (const [m, n] of Object.entries(v.material ?? {})) av[m] = (av[m] ?? 0) + n; continue; }
    if (v.balte && (g.forbandMed ?? 0) > 0) continue;
    for (const m of v.nagot) if (getable(s, g, m) >= (av[m] ?? 0) + 1) av[m] = (av[m] ?? 0) + 1; // mossan under remsan (steg 12.1.6)
    if (kn(g, 'renahander') >= 0.5 && !av.tval && getable(s, g, 'tval') >= 1) av.tval = 1; // tvålen till händerna (steg 12.4.12)
  }
  // materialet till det som gäller hela människan: tvålen till tvätten mot smittan (steg 13.10.18)
  for (const v of Object.values(VARD)) if (v.hel && v.material && v.krav(s, q, undefined as unknown as Skada, g)) for (const [m, n] of Object.entries(v.material)) av[m] = (av[m] ?? 0) + n;
  return Object.keys(av).length ? av : undefined;
}
// hur lång tid vården tar (startWork i paborjat.ts), en behandling i taget (steg 15.1.104): tiden för den första i vardNasta, och
// när den är gjord tiden för nästa (vardKlar)
export function vardTid(s: State, g: Person, t: Task) {
  const q = byId(s, t.ref), n = q && vardTur(s, q, g, t);
  return n ? VARD[n.k].tid : HALSA.vardSist;
}
// det som görs en behandling i taget: raderna i vardNasta utom sköljningen, som görs sist på alla infekterade sår, och det
// som redan gjorts under vården (t.vg), så att en behandling som inte gick att göra inte görs om och om igen
const vardNyckel = (q: Person, x: { k: string; w?: Skada }) => `${x.k}:${x.w ? (q.skador ?? []).indexOf(x.w) : -1}`;
function vardTur(s: State, q: Person, g: Person, t: Task) { return vardAttGora(s, q, g).find(x => x.k !== 'skolja' && !t.vg?.includes(vardNyckel(q, x))); }
// g har vårdat eller burit mat och vatten till q: smittar q och syns det, vill den som kan Smittan tvätta sig (steg 13.10.18)
export function vardatSjuk(s: State, g: Person, q: Person) { if (q !== g && q.sjuk && q.sjuk.st !== undefined && SJUKDOMAR[q.sjuk.k].smitta > 0) g.smittNara = s.now; }
// smutsen i vården (steg 9.5.24, 16.3.104): den som vårdar med smutsiga händer (Person.smutsH) smutsar såret, och vårdas det på
// en smutsig plats (smutsigPlats i smuts.ts) blir det smutsigt av platsen. Händerna sköljs vid vattnet på vägen (skoljForst)
function vardSmuts(s: State, g: Person, q: Person, w: Skada) {
  if (g.smutsH !== undefined) { w.sh = 1; count(s, 'smutsigaHanderVard'); }
  if (q.ute === undefined && smutsigPlats(s, q.x, q.y)) w.pl = 1;
}
// att skölja händerna (steg 9.5.24, 16.3.104): den som ska vårda, kan Rena händer och har smutsiga händer går om vattnet på vägen,
// ett kort moment (HALSA.skoljMin), när det hinns (hinnerGa): inte när vården brådskar (bradska: den skadade förblöder inom HALSA.kortTim, som
// notisen säger, eller modern föder), och omvägen och momentet gånger HALSA.hamtaMarg ska rymmas i tiden den skadade har kvar
// (tidKvar), som när förbandet hämtas på vägen (stannaHos). Den som stannar och trycker hinner inte.
// Vattnet är det närmaste stället att dricka på (drickPlats i torst.ts, genom isen bara med ett hål). Vägen dit är en sträcka i
// aktiviteten, som hämtningen (tk.site, hamtat i hamtning.ts), och händerna blir rena först vid vattnet (skoljtVid)
export function skoljForst(s: State, g: Person, tk: Task) {
  if (!ACTS[tk.act].skoljer || tk.stanna || tk.site || g.smutsH === undefined || kn(g, 'renahander') < 0.5) return;
  const q = byId(s, tk.ref), v = q && naVattnet(s, g) ? drickPlats(s, g) : undefined;
  if (!q || !v) return;
  const omvag = (Math.hypot(v.x - g.x, v.y - g.y) + Math.hypot(tk.tx - v.x, tk.ty - v.y) - Math.hypot(tk.tx - g.x, tk.ty - g.y)) / GANG.fart / 3600 + HALSA.skoljMin * MIN / HOUR;
  if (!hinnerGa(q, omvag)) { count(s, 'skoljHinnsInte'); return; }
  tk.site = { x: tk.tx, y: tk.ty }; tk.tx = v.x; tk.ty = v.y; tk.hamta = {}; tk.skolj = 1;
}
// framme vid vattnet (hamtat i hamtning.ts): händerna sköljs medan hen står där (Task.stilla), och sedan går hen till den skadade
export function skoljtVid(s: State, g: Person, tk: Task) {
  tk.skolj = undefined; g.smutsH = undefined; count(s, 'handerSkoljda');
  if (forstaGang(s, 'handerSkoljdaForsta')) log(s, `${g.name} sköljde händerna i vattnet innan ${han(g)} vårdade såret.`, 'world', [g.id]);
  tk.stilla = s.now + HALSA.skoljMin * MIN;
  const site = tk.site!; tk.tx = site.x; tk.ty = site.y; tk.site = undefined; tk.hamta = undefined; tk.phase = 'go';
}
// händerna efter en handling (taskStep i steg.ts, steg 16.3.104): den som slaktat, rensat fisk, tömt latrinen, gått på toa eller
// tagit i en död kropp (smutsar i ACTS) har smutsiga händer tills hen badat (tvattar) eller sköljt dem
export function handerEfter(p: Person, act: Act, now: number) {
  const d = ACTS[act];
  if (d.smutsar) p.smutsH = now;
  else if (d.tvattar) p.smutsH = undefined;
}
// vem som vårdat såret, och om hen kan Rena händer (steg 9.5.25)
// den som kan Rena händer tvättar dem med en tvål om byn har någon (steg 12.4.12): rh = 2, och såret blir mer sällan infekterat
function vardadAv(s: State, w: Skada, g: Person) {
  w.vardare = g.id;
  if (kn(g, 'renahander') < 0.5) return;
  w.rh = 1;
  if (har(s, g, 'tval') >= 1) { ta(s, g, 'tval', 1); w.rh = 2; count(s, 'tvalVard'); if (forstaGang(s, 'tvalVardForsta')) log(s, `${g.name} tvättade händerna med tvål innan ${han(g)} vårdade såret.`, 'world', [g.id]); }
}
// vattnet till sköljningen (vatskor.ts sätter kroken): kokt vatten om det finns, annars vanligt vatten i en behållare
export const vattenKrok = { ta: (_s: State): number | undefined => undefined }; // svarar med hur många gånger längre såret håller sig rent
// i nöd (steg 9.5.15): finns ingen remsa eller mossa rivs en remsa ur ett plagg den skadade eller den som vårdar har på sig, och plagget slits
function rivRemsa(s: State, q: Person, g: Person) {
  const t = tingOf(s).find(k => (k.bar === q.id || k.bar === g.id) && !!SAKER[k.k]?.klad && k.c > 0.3);
  if (!t) return false;
  t.c -= 0.3; count(s, 'remsaUrPlagg');
  return true;
}
// behandlingarna q behöver härnäst och som g kan göra, mest brådskande först
export function vardNasta(s: State, q: Person, g: Person) {
  const ut: { k: string; w?: Skada }[] = [];
  for (const k of VARD_LIST) { const v = VARD[k]; if (v.hel) { if (vardKan(s, g, v, q) && v.krav(s, q, undefined as unknown as Skada, g)) ut.push({ k }); continue; } for (const w of q.skador ?? []) if (v.krav(s, q, w, g) && vardKan(s, g, v, q, w)) ut.push({ k, w }); }
  return ut.sort((a, b) => VARD[b.k].bradska - VARD[a.k].bradska);
}
// det av dem g gör nu (steg 16.3.613): den skadade som en annan trycker på håller stilla och lämnar sina sår åt den andra. Hen gör bara
// det som gäller hela människan och som inte kräver att hen hämtar något
const vardAttGora = (s: State, q: Person, g: Person) => { const n = vardNasta(s, q, g); return g === q && annanTrycker(s, q) ? n.filter(x => VARD[x.k].hel && !VARD[x.k].material) : n; };
// det q behöver av den som vårdar (g): behandlingarna i VARD och att bäras hem. undefined = inget
export function vardBehov(s: State, q: Person, g: Person) {
  const sk = q.skador ?? [];
  const protes = g !== q && VARD.protes.krav(s, q, undefined as unknown as Skada, g), tvatt = VARD.tvatta.krav(s, q, undefined as unknown as Skada, g) && vardKan(s, g, VARD.tvatta, q);
  const te = VARD.te.krav(s, q, undefined as unknown as Skada, g);
  if (!sk.length && !protes && !tvatt && !te && !q.foder && !(g !== q && !kanGa(q) && !hemma(s, q))) return undefined; // den som svimmat bärs hem också utan sår
  const n = vardNasta(s, q, g), har = (k: string) => n.some(x => x.k === k);
  const forlossa = har('forlossa'), blod = har('trycka') || har('avsnora') || har('sy') || har('dra_ut'), forband = har('forband') || har('byta') || har('lossa') || har('salva') || har('satta') || har('spala'), rengor = har('skolja'), amputera = har('amputera');
  const fmal = q.fange ? fangeMal(s, q) : undefined; // fången bärs till fängelset (steg 11.12.6)
  const bara = g !== q && (!q.gast || !!fmal) && !kanGa(q) && (q.fange ? !!fmal : !hemma(s, q)) && q.task?.act !== 'buren';
  return blod || forband || rengor || bara || amputera || protes || forlossa || tvatt || te ? { blod, forband, rengor, bara, protes, forlossa, tvatt, te } : undefined;
}
// den med kortast tid kvar till förblödning vårdas först (steg 9.5.18): avståndet räknas så här mycket kortare
const bradska = (q: Person) => Math.min(Math.max(0.1, Math.min(1, tidKvar(q) / HALSA.kortTim)), q.foder?.hjalp === undefined && q.foder ? forlossBradska(q) : 1); // och modern som föder (steg 12.1.82)
// hinner den som vårdar q gå ett ärende som tar så många timmar (händerna vid vattnet, vattnet åt q)? Inte när q förblöder snart.
// trycks = false: ingen trycker på såret medan hen är borta
export const hinnerGa = (q: Person, tim: number, trycks = true) => bradska(q) >= 1 && tidKvar(q, trycks) >= tim * HALSA.hamtaMarg;
export const vardas = (s: State, q: Person, g: Person) => upptagen(s, g, 'varda', (t, o) => o !== q && t.ref === q.id); // den som trycker på sitt eget sår stänger inte ute hjälpen (steg 15.1.104)
// hinner eller vågar g inte gå om lagret efter ett förband åt q? Hotet på vägen dit gör omvägen längre (steg B.48)
export const forbandHot = (s: State, g: Person) => { const l = g.larm?.rovare ? fetchSpot(s, 'remsa') ?? fetchSpot(s, 'mossa') : undefined; return l ? hotKrok.vag(s, g, l.x, l.y) : 0; };
function stannaHos(s: State, g: Person, q: Person) {
  if ((g.forbandMed ?? 0) > 0) return false;
  const lager = fetchSpot(s, 'remsa') ?? fetchSpot(s, 'mossa');
  const omvag = lager ? (Math.hypot(lager.x - g.x, lager.y - g.y) + Math.hypot(q.x - lager.x, q.y - lager.y) - Math.hypot(q.x - g.x, q.y - g.y)) / GANG.fart / 3600 + HALSA.hotTim * hotKrok.vag(s, g, lager.x, lager.y) : 0;
  return tidKvar(q) < omvag * HALSA.hamtaMarg;
}
// vården som väljs (val.ts): sjalv = sina egna sår (före det mesta), annars den närmaste andra som behöver vård och som ingen
// annan redan går till. Den som vårdar någon annan är vuxen, kan gå och har händer som duger
// platsen där den som vårdar sig själv gör det (steg 15.1.60): där hen står, men vet hen om rövare den tryggaste av platsen där hen står,
// en bit bort (HALSA.vardBort rutor åt alla håll), vid elden och i sängen. Faran mäts på platsen som för de gömda (hotKrok.plats, steg
// 15.1.58) och väger som vägen dit (LARMROLL.hotVikt)
function sjalvPlats(s: State, p: Person) {
  const har = { x: p.x, y: p.y };
  if (!p.larm?.rovare) return har;
  const e = eldPlats(s), bed = bedFor(s, p), platser = [har, freeNear(s, e.x + 0.5, e.y + 1.6), ...(bed ? [bed] : [])];
  for (let i = 0; i < 8; i++) platser.push(freeNear(s, p.x + Math.cos(i * Math.PI / 4) * HALSA.vardBort, p.y + Math.sin(i * Math.PI / 4) * HALSA.vardBort));
  let bast = har, bd = Infinity;
  for (const at of platser) { const d = Math.hypot(at.x - p.x, at.y - p.y) + LARMROLL.hotVikt * Math.max(hotKrok.plats(s, p, at.x, at.y), hotKrok.vag(s, p, at.x, at.y)); if (d < bd) { bd = d; bast = at; } } // faran på platsen och på vägen dit, som för de gömda (steg 15.1.190)
  return { x: bast.x, y: bast.y };
}
// den som kan vårda någon annan: vuxen, kan gå och har händer som duger
export const kanVarda = (s: State, p: Person) => ageOf(p, s.now) >= ALDER.vuxen && kanGa(p) && handighet(p) >= HALSA.vardHand;
export function vardVal(s: State, p: Person, sjalv: boolean): { spot: { x: number; y: number }; ref: number; why: string; stanna?: boolean; still?: boolean } | undefined {
  if (sjalv) {
    if (p.svimmat) return undefined; // den som svimmat kan inte trycka på sitt sår (steg 9.5.17)
    const b = vardBehov(s, p, p);
    if (!b) return undefined;
    if (annanTrycker(s, p)) { // hen håller stilla där hen är (steg 16.3.613)
      const har = { x: p.x, y: p.y }, n = vardAttGora(s, p, p)[0];
      return n ? { spot: har, ref: p.id, stanna: true, why: VARD[n.k].text } : { spot: har, ref: p.id, stanna: true, still: true, why: 'Håller stilla medan någon trycker på såret' };
    }
    return { spot: sjalvPlats(s, p), ref: p.id, stanna: b.blod && stannaHos(s, p, p), why: b.blod ? 'Trycker på sitt sår så att det slutar blöda' : b.rengor ? 'Rengör sitt infekterade sår' : !(p.skador ?? []).length && b.tvatt ? 'Tvättar sig med tvål mot smittan' : b.te && !b.forband ? 'Dricker örtte av rölleka' : 'Lägger mossa på sitt sår' };
  }
  if (!kanVarda(s, p)) return undefined;
  // rätten till vård (steg 9.5.9): den närmaste, men sederna och styret flyttar fram somliga (vardRatt)
  let best: Person | undefined, bd = Infinity;
  for (const q of [...living(s), ...gasterNu(s).filter(g => g.gast!.sort !== 'rovare')]) { // gästerna vårdas också, utom rövarna (steg 9.2.113)
    if (q === p || !q.skador?.length && !q.svimmat && !q.saknas?.length && !q.foder) continue; // den som saknar en del kan behöva en protes (steg 10.11.19)
    const d0 = Math.hypot(q.x - p.x, q.y - p.y), d = d0 < HALSA.ropR ? vagMedHot(s, p, q) : d0; // hotet på vägen räknas som en längre väg (steg B.48)
    if (d0 >= (s.now - (q.ropT ?? -Infinity) < HALSA.ropTim * HOUR ? HALSA.ropR : HALSA.vardR) || utanVard(s, q) || d / vardRatt(s, p, q) * bradska(q) >= bd || !vardBehov(s, q, p) || vardas(s, q, p)) continue; // den som ropat hörs längre (steg 9.5.16)
    best = q; bd = d / vardRatt(s, p, q) * bradska(q);
  }
  if (!best) return undefined;
  const b = vardBehov(s, best, p)!;
  // hämta eller stanna (steg 9.5.16): har vårdaren inget förband i bältet och hinner hen inte gå om lagret innan den skadade
  // förblöder, går hen direkt och trycker (stanna); annars tar hen förband på vägen (sakerna tas ur förrådet)
  const stanna = b.blod && stannaHos(s, p, best);
  return { spot: { x: best.x, y: best.y }, ref: best.id, stanna, why: b.forlossa && !b.blod ? `Går för att hjälpa ${best.name} att föda` : b.protes && !b.blod && !b.rengor && !b.forband && !b.bara ? `Sätter en protes på ${best.name}` : b.bara && !b.blod && !b.rengor ? `Går för att bära hem ${best.name}` : stanna ? `Springer till ${best.name} och trycker på såret` : `Tar hand om ${gen(best.name)} sår` };
}
// ropet på hjälp (steg 9.5.16 och 16.3.183, Själv eller andra): den som skadas, svimmar eller börjar föda ropar, och larmet hörs
// inom HALSA.ropR rutor. Den närmaste vakna som vill gå till hen (vardVal: vuxen, kan gå, har händer som duger och ingen annan går
// redan dit, och som kan gå fram dit: kanGaFram) avbryter det hen gör och väljer om, som den som ser en strid (serStriden) eller vattnet stiga. Den som har något mer
// brådskande för sig eller själv är i fara fortsätter (larmAvbryter, 'rop' i fältet fortsatter i ACTS): den som vårdar, föder,
// slåss, bärs, släcker en eld, går undan eller gömmer sig
export function ropaPaHjalp(s: State, q: Person) {
  q.ropT = s.now;
  if (tillkalla(s, q, p => vardVal(s, p, false)?.ref === q.id)) count(s, 'ropet hördes');
}
// den närmaste vakna som hör ropet från q, kan gå fram dit och vill komma (vill) avbryter det hen gör och väljer om: den som vårdar q,
// eller den som hämtar vatten åt hen (vardVatten i torst.ts, steg 16.3.491)
export function tillkalla(s: State, q: Person, vill: (p: Person) => boolean): Person | undefined {
  const nara = (p: Person) => Math.hypot(p.x - q.x, p.y - q.y);
  const nar = kanGaFram(s, q); // den som är inlåst eller inte kan gå fram till den som ropar tar inte emot ropet: det går till nästa (humor.ts)
  const hor = living(s).filter(p => p !== q && p.task && vaken(p) && larmAvbryter(p.task, 'rop') && nara(p) < HALSA.ropR).sort((a, b) => nara(a) - nara(b));
  const p = hor.find(o => nar(o) && vill(o));
  if (p) avbryt(s, p);
  return p;
}
// rätten till vård (steg 9.5.9, "Rätt till vård" i designdokumentet): hur mycket före de andra p vårdar q, efter sederna och
// styret. Vid Sammanhållning vårdas alla lika; vid Självförsörjning vårdar släkten sina egna; vid Envälde går ledaren och hens
// släkt före; vid Ättens växt barnen. 1 = som alla andra, större = före
export const VARDRATT = balans('vardratt', {
  slakt: 2, frammande: 0.5, ledare: 2, barn: 2,
  hard: 0.5, // en hård by (Arbete eller Självförsörjning så här starkt, steg 9.5.30) ...
  knapp: 3, // ... ger den som inte kan arbeta mindre mat när maten räcker färre dygn än så ...
  snal: 0.5, // ... hen äter först när mättnaden sjunkit till den här delen av det vanliga
});
// den som straffats med Ingen vård (steg 9.5.30) får ingen vård alls så länge straffet varar
export const utanVard = (s: State, q: Person) => (q.utanVard ?? 0) > s.now;
// en hård by ger den som inte kan arbeta (vuxen och sängliggande eller kan inte gå) mindre mat när maten är knapp (steg 9.5.30)
export function mindreMat(s: State, p: Person, dagar: () => number) {
  const v = s.seder.v;
  return Math.max(v.arbete ?? 0, -(v.gemenskap ?? 0)) >= VARDRATT.hard && ageOf(p, s.now) >= ALDER.vuxen
    && (ligger(p, s.now) || !kanGa(p)) && dagar() < VARDRATT.knapp;
}
const slakt = (a: Person, b: Person) => a.partner === b.id || isParent(a, b) || isParent(b, a) || (a.mother !== undefined && a.mother === b.mother);
export function vardRatt(s: State, p: Person, q: Person) {
  if (utanVard(s, q)) return 0;
  const v = s.seder.v, g = v.gemenskap ?? 0, r = v.rang ?? 0, b = v.barn ?? 0, l = ledareOf(s);
  let x = 1;
  if (g < 0) x *= slakt(p, q) ? 1 + -g * (VARDRATT.slakt - 1) : 1 - -g * (1 - VARDRATT.frammande);
  if (r > 0 && l && (q === l || slakt(l, q))) x *= 1 + r * (VARDRATT.ledare - 1);
  if (b > 0 && ageOf(q, s.now) < ALDER.vuxen) x *= 1 + b * (VARDRATT.barn - 1);
  if (p.anst?.arb === 'vard' && p.anst.mal === q.id) x *= 1 + lonVarde(s, p); // den man är anställd att vårda (steg 14.1.4)
  // Vårdordningen och Sjuka gäster (steg 15.4.6): gruppens tal, utöver det sederna ger
  if (s.styre) {
    if (ageOf(q, s.now) < ALDER.vuxen) x *= vardGrupp(s, 'vard_barn');
    if (q.skador?.some(w => w.o && DODSORSAKER[w.o].kampe)) x *= vardGrupp(s, 'vard_kampe'); // såret kom ur en strid för byn (kampe i DODSORSAKER, steg 16.3.111)
    if (l && (q === l || slakt(l, q))) x *= vardGrupp(s, 'vard_ledare');
    if (q !== p && slakt(p, q)) x *= vardGrupp(s, 'vard_familj');
    if (q.gast) x *= vardGrupp(s, 'sjukgast');
  }
  return Math.max(0.1, x);
}
// faran vid den skadade (steg 16.3.485, Undsättningen): samma regel som för hjälparen i striden (raddaSteg och barSteg i strid.ts), för alla
// farliga djur och fiender (FARLIGA i roller.ts). Den som vet om en fara inom STRID.vardNara rutor från den skadade väntar utanför avståndet
// där faran anfaller (hallAvst i strid.ts), går fram när den är borta och bär den som ligger till väntplatsen innan såren läggs om. Den som är i samma rum som den
// skadade har väggarna mellan sig och det som är utanför
const avstTill = (l: { x: number; y: number }[], at: { x: number; y: number }) => l.reduce((d, f) => Math.min(d, Math.hypot(f.x - at.x, f.y - at.y)), Infinity);
// väntplatsen: den plats närmast p som ligger hallAvst från någon av farorna vid den skadade (vid) och minst hallAvst från var och en av farorna p vet
// om, prövad i en ring runt varje sådan fara och varje som är för nära p, och i större ringar när inget är fritt. Den som är längre bort går alltså fram till ringens kant på sin
// egen sida, och den som är för nära går rakt ut, aldrig förbi en unge eller en annan i flocken. Den som redan står där står kvar
function vantPlats(s: State, p: Person, faror: Farlig[], vid: Farlig[]) {
  const nu = luftTill(faror, p);
  if (nu.l >= 0 && nu.l < HALSA.vantaRum && vid.includes(nu.f!)) return { x: p.x, y: p.y };
  for (let ut = 0; ut <= STRID.hjalpAvst * 2; ut += 0.5) {
    let bast: { x: number; y: number } | undefined, bd = Infinity;
    for (const f of faror) {
      if (!vid.includes(f) && luftTill([f], p).l >= 0) continue;
      const r = hallAvst(f) + ut, kant = Math.atan2(p.y - f.y, p.x - f.x);
      for (let i = 0; i < 24; i++) {
        const v = kant + i * Math.PI / 12, at = { x: f.x + Math.cos(v) * (r + 1e-6), y: f.y + Math.sin(v) * (r + 1e-6) }, d = avstTill([p], at);
        if (d < bd && inMap(at.x, at.y) && !blocked(s, at.x, at.y) && luftTill(faror, at).l >= 0) { bd = d; bast = at; }
      }
    }
    if (bast) return bast;
  }
  return { x: p.x, y: p.y };
}
// ska p vänta med att gå fram till q? Sätter uppgiftens mål och skäl: väntplatsen, eller den skadade när faran är borta
function avvakta(s: State, p: Person, q: Person, t: Task) {
  if (!ACTS[t.act].avvaktar) return false;
  const rum = roomAt(s, q.x, q.y), inne = !!rum && roomAt(s, p.x, p.y) === rum;
  const faror = farligaFor(s, p, t.avvaktar).filter(f => !inne || roomAt(s, f.x, f.y) === rum), vid = faror.filter(f => avstTill([f], q) < STRID.vardNara || !!f.mot?.includes(q.id)); // den som ännu slåss eller jagas har faran hos sig, hur långt bort den än är just nu: i striden hjälps bara den som fallit
  if (!vid.length) {
    if (t.avvaktar) { const f = freeNear(s, q.x, q.y); t.avvaktar = undefined; t.tx = f.x; t.ty = f.y; t.why = `Går fram till ${q.name}, faran är borta`; count(s, 'vardFramEfterFara'); }
    return false;
  }
  if (!t.avvaktar) count(s, 'vardAvvaktar');
  for (const f of vid) (p.sagFara ??= {})[f.k] = s.now;
  if (!t.avvaktar || luftTill(faror, { x: t.tx, y: t.ty }).l < 0) { t.vantplats = vantPlats(s, p, faror, vid); t.tx = t.vantplats.x; t.ty = t.vantplats.y; }
  t.avvaktar = [...new Set(vid.map(f => f.k))]; t.why = `Väntar på avstånd tills ${vid[0].namn} är borta från ${q.name}`;
  return true;
}
// farorna p går runt på vägen (walk i steg.ts): de hen väntat på avstånd från och minns, där de är nu, alltså också när hen går därifrån
// för att den skadade dött. rutor = rutorna innanför hallAvst, som vägsökningen går runt, och nyckel = var farorna är: ändras den söks
// vägen om
export function farorPaVagen(s: State, p: Person): { nyckel: string; rutor: () => Uint8Array } | undefined {
  if (!p.sagFara) return undefined;
  const minns = Object.keys(p.sagFara).filter(k => s.now - p.sagFara![k] < HALSA.minnsFara * HOUR), faror = farligaFor(s, p, minns).filter(f => minns.includes(f.k));
  if (!faror.length) { if (!minns.length) p.sagFara = undefined; return undefined; }
  return { nyckel: faror.map(f => `${Math.round(f.x)},${Math.round(f.y)}`).join(';'), rutor: () => {
    const ut = new Uint8Array(W * H);
    for (const f of faror) {
      const r = hallAvst(f);
      for (let y = Math.max(0, Math.floor(f.y - r)); y <= Math.min(H - 1, f.y + r); y++) for (let x = Math.max(0, Math.floor(f.x - r)); x <= Math.min(W - 1, f.x + r); x++) if (Math.hypot(x + 0.5 - f.x, y + 0.5 - f.y) < r) ut[y * W + x] = 1;
    }
    return ut;
  } };
}
// medan p vårdar eller väntar (MEDAN i steg.ts): kommer en fara nära den skadade eller väntplatsen går hen undan, och går den bort går hen fram
export function vardMedan(s: State, p: Person, t: Task) {
  const q = t.ref === p.id ? undefined : byId(s, t.ref);
  if (!q) return;
  if (t.avvaktar && !paKartan(q) && !gastLever(q)) { t.avvaktar = undefined; t.why = `Hann inte fram till ${q.name}`; t.until = s.now; return; } // den hen väntar på att få vårda har dött eller lämnat byn
  const fore = !!t.avvaktar, { tx, ty } = t;
  avvakta(s, p, q, t);
  if (!!t.avvaktar !== fore || t.tx !== tx || t.ty !== ty) { t.phase = 'go'; t.until = s.now + GA_TID; }
}
// framme (START i steg.ts): vid väntplatsen väntar hen (ett farligt behov avbryter, nodAvbryter). Hos den skadade efter väntan lyfts den som inte
// kan gå upp och bärs till väntplatsen, och annars börjar vården. Svarar med vårdens tid
export function vardFramme(s: State, p: Person, t: Task) {
  if (t.avvaktar) { t.until = s.now + HALSA.vantaMin * MIN; return undefined; }
  if (t.hallsStill) return HALSA.tryckPass * MIN;
  const q = t.ref === p.id ? undefined : byId(s, t.ref);
  if (t.vantplats && q && alive(q) && !q.gast && !kanGa(q) && Math.hypot(q.x - p.x, q.y - p.y) <= 2) {
    const faror = farligaFor(s, p);
    if (luftTill(faror, t.vantplats).l < 0) t.vantplats = vantPlats(s, p, faror, faror);
    lyft(s, p, q, t, t.vantplats, `Bärs undan av ${p.name}`, `Bär undan ${q.name}`);
    count(s, 'vardBarUndan');
    return undefined;
  }
  t.vantplats = undefined;
  return vardTid(s, p, t) * MIN;
}
// på väg till personen task.ref, som kanske har flyttat sig (walk i steg.ts, foljer i ACTS). Den som gör det för sig själv
// (vårdar sig själv) går till platsen hen valt
export function vardMal(s: State, p: Person, tk: Task) {
  if (tk.ref === p.id) return;
  const q = byId(s, tk.ref);
  if (q && avvakta(s, p, q, tk)) return;
  if (q && Math.hypot(q.x - tk.tx, q.y - tk.ty) > 1.5) { const f = freeNear(s, q.x, q.y); tk.tx = f.x; tk.ty = f.y; }
}
// trycker g vidare på q:s sår (steg 16.3.613)? Ja, tills passet är slut (HALSA.tryckPass), ett larm gäller (då vägs faran varje minut) eller hen skulle välja något annat: att vårda en
// annan mer, att hämta (det som fattades finns nu) eller vatten åt den törstiga. Då väljer hen om, och valet hämtar det som behövs
function tryckerVidare(s: State, g: Person, q: Person, t: Task) {
  if (s.now - (t.valt ?? s.now) >= HALSA.tryckPass * MIN || Object.keys(g.larm ?? {}).some(k => larmNu(s, g, k)) || !vardAttGora(s, q, g).some(x => x.k === 'trycka' && x.w?.tr === g.id)) return false;
  if (vardBehov(s, q, g)?.bara) return false; // den som inte kan gå bärs hem på en gång
  const d = vardVal(s, g, g === q);
  return !!d && Math.hypot(d.spot.x - g.x, d.spot.y - g.y) <= 2 && d.ref === q.id && !d.stanna === !t.stanna && (g === q || !vardarHamtar(s, g, q));
}
// klart (KLAR i steg.ts): såren trycks på, förband läggs och infekterade sår rengörs. Den som inte kan gå bärs sedan hem
// övningen av att ha vårdat q: läkekonsten växer när man vårdar (steg 9.5.7), och den som vårdat en annan har det i sitt liv.
// Efter behandlingarna (vardKlar) och när barnet fötts, för den som hjälpte (birth i liv.ts, steg 16.3.252)
export function vardOvning(s: State, p: Person, q: Person) {
  ova(s, p, 'lakekonst', HALSA.lakeOvning); gjort(s, p, 'vardat');
  if (q !== p) livet(s, p, 'vardat');
}
export function vardKlar(s: State, p: Person, t: Task) {
  if (t.avvaktar) { if (vardVal(s, p, false)?.ref === t.ref) t.until = s.now + HALSA.vantaMin * MIN; return; } // hen väntade bara, och väntar vidare om hen ännu väljer samma skadade
  if (t.hallsStill) return; // en annan vårdar hen
  const q = byId(s, t.ref);
  if (!q || !(paKartan(q) || gastLever(q)) || Math.hypot(q.x - p.x, q.y - p.y) > 2) return;
  const b = vardBehov(s, q, p);
  if (!b) return;
  // en behandling i taget, den mest brådskande först (steg 15.1.104): den görs, och tiden sätts för nästa
  const x = vardTur(s, q, p, t);
  if (x && !t.tryck) {
    (t.vg ??= []).push(vardNyckel(q, x));
    const v = VARD[x.k];
    if (x.k === 'forlossa') { v.gor(s, p, q, undefined as unknown as Skada); Object.assign(t, { act: 'forlossa', phase: 'do', until: q.foder!.till, why: `Hjälper ${q.name} att föda` }); return; } // hjälparen stannar hos modern tills barnet kommit (steg 12.1.82), och övningen kommer då (birth i liv.ts)
    if (x.w) vardGor(s, p, q, x.w, x.k); else v.gor(s, p, q, undefined as unknown as Skada); // behandlingen kan gå fel (steg 15.1.110)
    const n = vardTur(s, q, p, t);
    if (n || (q.skador ?? []).some(w => w.inf !== undefined && w.inf < HALSA.kallbrand)) { t.until = s.now + (n ? VARD[n.k].tid : HALSA.vardSist) * MIN / rivalFlit(p, t.act); return; }
  }
  // inget mer att göra än att trycka: hen trycker vidare, tills en ny behandling går att göra (då väljer hen om och hämtar det den kräver)
  if ((!x || !t.tryck) && tryckerVidare(s, p, q, t)) { t.tryck = 1; t.until = s.now + VARD.trycka.tid * MIN; return; }
  // listan är tom: sköljningen av alla infekterade sår, också det som redan är rent (det hålls rent längre), övningen och tankarna
  for (const w of q.skador ?? []) if (w.inf !== undefined && w.inf < HALSA.kallbrand) VARD.skolja.gor(s, p, q, w);
  count(s, 'vard');
  vardOvning(s, p, q);
  if (q !== p && q.health < UPPV.naraHalsa) { upplev(s, p, 'raddade', q.name); upplev(s, q, 'raddad', p.name); } // nära döden (steg 4.1.1.2)
  vardatSjuk(s, p, q);
  if (q !== p) { count(s, 'vard av andra'); tanke(q, 'togHandOm', s.now, { namn: p.name }); q.vardadAv = { id: p.id, t: s.now }; } // den som vårdade (steg 12.1.134)
  if (b.bara) bara(s, p, q, t);
}
// att bära hem den som inte kan gå: till sovplatsen, annars vid elden, och fången till fängelset. Den skadade följer med (barMed)
function bara(s: State, p: Person, q: Person, t: Task) {
  const f = eldPlats(s), bed = bedFor(s, q), fm = q.fange ? fangeMal(s, q) : undefined, mal = fm ?? tryggast(s, p, [...(bed ? [bed] : []), ...(!bed || p.larm?.rovare ? [freeNear(s, f.x + 0.5, f.y + 1.6)] : [])])!; // när rövarna är här den av dem där hotet är minst (steg B.48)
  lyft(s, p, q, t, mal, fm ? `Bärs till fängelset av ${p.name}` : `Bärs hem av ${p.name}`, fm ? `Bär ${q.name} till fängelset` : `Bär hem ${q.name}`);
  if (forstaGang(s, 'buren hem')) log(s, `${p.name} bar hem ${q.name}, som inte kunde gå.`, 'world', [p.id, q.id]);
}
// p lyfter upp q och bär hen till mal: hem, till fängelset eller undan en fara (steg 16.3.485)
function lyft(s: State, p: Person, q: Person, t: Task, mal: { x: number; y: number }, bars: string, bar: string) {
  avbryt(s, q);
  q.task = { act: 'buren', phase: 'do', tx: q.x, ty: q.y, until: s.now + HALSA.buren * HOUR, carry: 0, ref: p.id, why: bars };
  t.phase = 'back'; t.bar = q.id; t.tx = mal.x; t.ty = mal.y; t.why = bar;
}
// den som bärs följer med den som bär. false = bäraren bär inte längre någon (den skadade dog eller slutade vänta)
export function barMed(s: State, p: Person, t: Task) {
  const q = byId(s, t.bar);
  if (!q || !alive(q) || q.task?.act !== 'buren' || q.task.ref !== p.id) { t.bar = undefined; p.task = undefined; return false; }
  q.x = p.x; q.y = p.y;
  return true;
}
// framme med den som bars: hen läggs ner där. Vid väntplatsen läggs såren sedan om (steg 16.3.485)
export function lamnaAv(s: State, p: Person, t: Task) {
  const q = byId(s, t.bar);
  if (q && q.task?.act === 'buren' && q.task.ref === p.id) { q.x = p.x; q.y = p.y; q.task = undefined; }
  t.bar = undefined;
  if (q && t.vantplats) { t.vantplats = undefined; t.phase = 'do'; t.tx = p.x; t.ty = p.y; t.until = s.now + vardTid(s, p, t) * MIN; t.why = `Tar hand om ${gen(q.name)} sår`; return; }
  p.task = undefined;
}
// den som bärs (MEDAN i steg.ts): slutar vänta om bäraren inte längre bär hen
export function burenSteg(s: State, p: Person, t: Task) {
  const g = byId(s, t.ref);
  if (!g || !alive(g) || g.task?.act !== 'varda' || g.task.bar !== p.id) p.task = undefined;
}
// den skadade vilar hellre än arbetar: när det gör mycket ont eller ett sår är infekterat
// den öppna skadan gör att man hellre vilar; menen gör det aldrig, de dämpar bara lusten (steg 12.1.219)
const skadadVilar = (p: Person) => !!p.skador?.length && (smartaSar(p) >= HALSA.vilaOnt || infektion(p) > 0);
export const vilaHellre = (p: Person) => skadadVilar(p) || !!p.sjuk && p.sjuk.grad >= SJUK.vilaFran && p.sjuk.st !== undefined; // också den sjuke med tydliga tecken (steg 9.5.4)
// varför p vilar hellre (steg 12.1.46): den som vilar för sjukdomen står som sjuk, inte skadad
// och den som vilar för sina men står som en som har värk (steg 12.1.219): samma källor som lusten
export const vilaSkal = (p: Person, now: number) => skadadVilar(p) || !!p.skador?.length && !isSick(p, now) ? 'Är skadad och vilar'
  : isSick(p, now) || !p.men?.length ? 'Är sjuk och vilar' : 'Har värk och vilar';
// hur gärna kroppen vill det som inte är brådskande: sporten, leken och förbättringarna (steg 12.1.46). 0 för den som hellre vilar,
// annars mindre ju mer ont de öppna skadorna gör och ju längre sjukdomen har kommit; 1 för den som är frisk och hel.
// Menen dämpar lusten mildare och aldrig till noll (HALSA.menLust, steg 12.1.219)
export const kroppLust = (p: Person, now: number) => vilaHellre(p) ? 0
  : (1 - clamp(smartaSar(p) / HALSA.vilaOnt, 0, 1)) * (1 - HALSA.menLust * smartaMen(p)) * (!isSick(p, now) ? 1 : p.sjuk ? 1 - clamp(p.sjuk.grad / SJUK.ligga, 0, 1) : 0);

// ---------- förbandet (steg 2.5.2, 9.5.15 och 12.1.6) ----------
// w.f: 1 = mossa, 2 = en remsa, 3 = mossa under en remsa. Mossan plockas i myren (mossa.ts)
const forbandRisk = (f?: number) => f === 3 ? HALSA.mossaRemsa : f === 2 ? HALSA.remsa : f ? HALSA.forband : 1;
export const forbandGammalt = (s: State, w: Skada) => !!w.f && w.fT !== undefined && s.now - w.fT > (w.f === 3 ? HALSA.mossaRemsaTim : HALSA.bytaTim) * HOUR;
export const FORBAND_NAMN = ['', 'förband av mossa', 'förband', 'förband av mossa och remsa'];
import { rusFaktor } from './rus';
import { tanke } from './tankar';
import { RYKTE, handelse, larmNu, vittnen } from './rykten';
import { kanGaFram } from './humor';
