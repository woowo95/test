import { agareFor, arbetarAt, egenDel, iEget, iTjanst, type Tjanst, tjanstKrok, tjanstNu } from './tjanst';
import { HIRD, hirdMatKrok } from './hird';
import { orkarTrana, TRANA, tranaFull, tranaLust, tranaPass, tranaStationer, tranaVal } from './trana';
import { FANG, besokVal, fangar, fangeVal, fangvaktFull, fangvaktPlats, fangvaktPoang, matTillFange, stoppaVal } from './fangelse';
import { kunnaFart } from './kunna';
import { taVapen, vaktKrok, vapenForst } from './vakt';
import { heligtAvstar } from './kultlatt';
import { hoVal } from './djurtorst';
import { TATUERINGAR, tatVal } from './tatuering';
import { FARG, FARGER, fargTool, fargVal } from './farg';
import { han, hans, rackerTid } from './ord';
import { flintaKrok, kolKrok, kravs } from './forradsmal';
import { ELDSTATIONER, eldLockar } from './stationseld';
import { isKlar, krukaHemma, pyntLust, pyntOf, stationerOf, villPynt } from './stationer';
import { flintaTillVerktyg } from './redskap';
import { VATSKOR, type VatskaDef, type VatskaId, ar_vatska, arBehallare, ledigFor, passarI, taVatska, vatskaAv, vatskaKrok, } from './vatskor';
import { budHindrar } from './kyrka';
import { RUS, kvallsDryck, kvallsVikt, rusAv, rusPrat } from './rus';
import { RUSMEDEL, SYN, rusmedelPlats, rusmedelVal, rusmedelVikt, synPabud, type RusmedelId } from './syner';
import { forbrukat, lagerPabud } from './forradsmal';
import { ARBETE, grundvarde } from './varde';
import { narStridVal } from './kartstrid';
import { facklaOmvag, facklaVal, kanLysa, ljusAt } from './ljus';
import { OMRADE, bynsAvstand, bynsMitt, iByn, omrade, platsIByn, utanforByn } from './omrade';
import { lasVal, lasVarde, skrivPlats, skrivVal } from './skrift';
import { GANG, annanRuta, gangKrok, kroppFart } from './gang';
import { iVattnetNu, sjoNamn, sjoVid, strandNu, vattenNu } from './sjo';
import { freeTools, take, tingOf } from './agande';
import { PLATS } from './plats';
import { skyddMot, vargLarm, vargSkydd, vargjaktFonster, vargjaktVal } from './varg';
import { LARMHOT, ROLLACT } from './roller';
import { bjornjaktFonster, bjornjaktVal } from './bjorn';
import { RESA, resaFonster, resaPlan, resaVal, samlaResa } from './resa';
import { tornadoSkydd } from './tornado';
import { brandHetta, brandKrok, brandNara, brandUndan, brandVal, hjalpaVal, slackaSigVal } from './brand';
import { foodDays, rivalFlit } from './ekonomi';
import { iNaturen, ACTS, WORK, redskapTal, sammaMal, usesTool, vaken, type ActDef } from './handlingar';
import { flyttaEldVal } from './eldflytt';
import { arTand, tandStalle, eldFor, eldForst, eldXY, nagonGlod, eldarOf, onskanPa, emberOn, vidEld, type LetaSak, letaMest, letas, letaSkal, letaVid, letarNu, VED, woodDays, brinnerNara } from './eld';
import { ALDER, KROPP, REL, ageOf, count, enTill, enTillDar, familjOf, isSick, living, relKey, stat, upptagen, paKartan, byId } from './folk';
import { RELT, bredvidVikt, fritidKrok } from './relationer';
import { onskan } from './naring';
import { VARDRATT, skoljForst, forbandHot, halsa, hemma, kanGa, kanSlass, kroppLust, vardBehov, vardVal, vilaHellre, vilaSkal } from './halsa';
import { kopval, type Kopval } from './kopbuffert';
import { matAv, matFangst, matKvot, matTur, perTimme, redskapGer, turUtsikt } from './mattimme';
import { DELA, MAT, direktAtgang, brukKrok, ovrigtKrok, bynsMatAndel, getable, harMat, kanStjalaMat, takeMaterial, vatskaMaterial, farHjalpaUr } from './behov';
import { type FyndId, Kind, SAMLADE_FYND, flintSpot, richnessFor } from './fynd';
import { coldOf, forVarm, nederbord, snoPaMarken, temperature, vaderNu } from './vader';
// barnen leker i snön när den ligger, som de vuxna har snöbollskrig (steg 4.3.1.3, sport.ts)
//
// Ur den långa kodkartan (steg 16.1.47):
// Inga spärrar: förrådet under bufferten öppnar bara raden. Kvällen (natt, `night`) är en rad. Villkoren på raden (steg
// 6.1.12, 12.1.89): `forb` (bara den som arbetar i dag, och bara när förbättringarna dras i dag,
// `forbNu`), `minAlder` och `vader` (`torrt`: inget i regn, som att torka och bada; `lugnt`: inte i storm, som fisket i
// bestWork), som `vaderTillater` prövar. Det som ligger i förrådet (dygn mat och ved, `foodDays`/`woodDays`) läses vid varje val (steg 16.3.480), och målen räknas en gång i timmen av
// `arbetsTimme` (steg.ts, timblocket) in i `s.arbBehov`, som valen läser (`arbBehov`); `setAmount` (lager.ts, när byn
// skapas och i testerna) nollar det så att det räknas om. Arbetarna (steg 6.1.13): `arbetsTimme` räknar också hur många
// som får göra varje rad (`ArbRad`: mat, ved, bygga, tand, leta, kol; minst en) i `s.arbBehov.arb`: maten och veden
// efter det som fattas (`VAL.matPass`, `vedPass`), tändmaterialet och letandet per invånare (`tandPer`, `letaPer`),
// bygget efter platserna (`BYGG.perHus` per hus med något att göra) och kolet efter de utbrunna eldarna. Det ersätter de
// fasta gränserna för byggare, tre som hämtar tändmaterial och en i taget som letar flinta eller hämtar kol. Scenariot
// `arbetare`. Scenariot `tillfalle`. Påbudet om torkat (`torkAndel`) gångrar chansen att torka. Scenariot `radda`.
// Scenariot `ibyn`. Matarbetet (steg 3.10.9): vikten för mat sjunker till `VAL.matMin` när förrådet räcker så länge byn
// vill (`matOnskat`: `matDygn`, påbudet om matlager och de klokas varsel) och vidare ner till `matMinMatt` när det
// räcker `matMatt` gånger så länge; skälet "Byn behöver mat" står bara när förrådet räcker kortare än byn vill, annars
// "Mer mat till förrådet". Scenariot `matdygn`.
const lekText = (s: State) => snoPaMarken(s) > 0 ? 'Är barn och leker i snön' : 'Är barn och leker';
import { samlingKrok } from './kallelse';
import { varselSamla } from './motgang';
import { varuBrist, foretagBrist, FORRAD, FORRADSMAL, TROSKEL, buffert, paVagDygn, lyxtak, platsNu, jagRum, vemsTur, resursAv, materialTimme, eldReserv, villHaAv } from './forradsmal';
import { stallaVal, stallaTid } from './affar';
import { behovAv, saknarNu } from './behov';
import { anstVilja, betjanVal, erbjudandet, stallIKo, KASSA, type Erbjudande } from './kassa';
import { stadaUppgift, stadaVal } from './stada';
import { tjaraUppgift, tjaraVal } from './tjara';
import { ammoFinns } from './strid';
import { DJURARTER, Djurart, GORS, bitarPerPortion, canProcess, djurKvar, kanBearbeta, slaktVaror, forstRuttnar, freeOfKinds, handelTask, toolGroups, underhallGrupp } from './redskap';
import { PROJEKT, PROJEKT_LIST, Uppgift, arv, bastaProjekt, bristAlla, hamtas, paVagAv, projektAkut, projektNu, tingV, underhallVarde, vardePerKostnad } from './projekt';
import { omtanke } from './omtanke';
import { anstByn, vaktAntalKrok } from './dagsarbete';
import { GRODOR, type GrodaSlag, beredRedskap, faltById, faltGroda, faltPerTimme, skordAndel, faltNu, matRuta, mogenKvar, faltTillUppgift, faltTillVarde, vildBrist, vildFronPlats, froBrist } from './odling';
import { type Tur, areaOf, bestKnown, flintArea, kvarFor, pickSpot, platsVarde, prospectFor, turKrok } from './minne';
import { eldPlats, getMap } from './karta';
import { bordaAv, bordPlats, ersattAv, fullTur, kladFor, kladPlatser, plaggPoang, rustaVal, ryms } from './utrustning';
import { KLADER } from './klader';
import { taFordon, valjFordon } from './fordon';
// p orkar bära en av saken k (virket lyfts med båda händerna, steg 10.2.89)
const kanLyfta = (s: State, p: Person, k: string) => !SAKER[k]?.lyft || ryms(s, p)({ [k]: viktOf(k) });
// hur många av saken k p bär i händerna på en tur (det tunga: så många som ryms, steg 10.10.2)
const iHandenAv = (s: State, p: Person, k: string) => { const r = ryms(s, p), w = viktOf(k); let n = 0; while (n < 20 && r({ [k]: (n + 1) * w })) n++; return n; };
const stackPa = (s: State, x: number, y: number, k: string) => Math.floor((s.stackar ?? []).filter(q => q.x === Math.floor(x) && q.y === Math.floor(y) && q.k === k).reduce((a, q) => a + q.n, 0) + 1e-9);
import { ataKan, garAttNa, lagerVersion, allows, amountOf, avbryt, carryKind, helt, iHelaForradet, iRackhall, narmasteMed, fetchSpot, flodUndan, haulJob, isStored, stacksOf, platsHemma, timKvar, zoneAt, zonesOf, farTaUr, type Stack, loadOf, attBaraIn, kastHamtar } from './lager';
import { LIV, dodVal } from './liv';
import { BYGG, avail, bedFor, bitItem, bitKostnad, buildJob, forbKvar, fotas, klinas, lacks, siteOf } from './bygg';
import { FALLOR, type Mjarde, kanVittja, timTillFull, trasig } from './fisk';
import { arBrygga, bitAt, bitsOf, blocked, freeNear, friUteNear, husById, roomAt } from './byggnad';
import { FOR_SIG, arHem, fnOf, forSig, homeless, husIText, samlingRum, varmareInne } from './byggnader';
import { groundOf, isForest, punktIRuta, tileOf } from './mark';
import { axeTask, egenStock, fallTid, fellingTiles, stamHar, stamTill, stockOverHus, vedTimmar } from './skog';
import { GA_TID, startWork, startsOnArrival } from './paborjat';
import { hamtaDirekt, hamtaForst, kanHamtas } from './hamtning';
import { duty, habitShare, habitTotal, varnaVikt, vana } from './seder';
import { favoritKrok } from './vanor';
import { clamp, pick, pickNarmaste, pickViktat, r3, rnd } from './slump';
import { SAMTAL, kanPrata, samtalMed, valVikt } from './samtal';
import { vilPlats } from './mobler';
import { type Fonster, ageIndex, fonsterVikt, hourOf, isLight, kroppsklocka } from './tid';
import { Act, Fire, H, HOUR, MIN, Person, Skill, State, T, Task, W, inMap, SEC, fragMinne } from './typer';
import { fragaAndrad, fragaKoll, iFraga, medFragor } from './fraga';
import { FOOD, SAKER, isFood, sakNamn, tingNamn, viktOf } from './saker';
import { RECEPT, alltAv } from './recept';
import { TILLVERKA, TILLVERKA_LIST } from './tillverka';
import { MATERIAL_LIST, Materialslag, arMaterial, materialBuffert, materialJag, materialTak, tandBuffert, tandSlag, underBuffert, type Forradsmal, type Resurs } from './forradsmal';
import { balans } from './balans';
import { kanGaTill, nabarNara } from './nabar';
import { TRANGSEL, glesPlats } from './trangsel';
export { TRANGSEL, glesPlats } from './trangsel';
import { SvalkaGor, VarmeGor, svalkaKrok, svalkaSatt, varmeSatt } from './varme';
import { baraVidVak, islagt, naSjon, pimpelSkal } from './is';
import { seleVal } from './barsele';
import { sarForst } from './dodtid';
import { TORST, drickVal, narDoden, tarPa, torstig, tortarFarligt, vardarHamtar, vattenVal } from './torst';
import { latrinFor } from './smuts';
import { flyttArv, stationBrukad, bordenOf, ledigPlats, moblerKrok, sittAt, stationAt, stationDef, stationFor, storlekAv, vidStation } from './stationer';
import { RATTER, TORKAS, TORK_RAD, type TorkSlag, grillTid, kanGrilla, kanTorka, torkArv, torkTid, torktKlart } from './matlagning';
import { TEK, TEKTAL, forsokChans, forsokVal, knows, laraVal, provaLust, tekArbete } from './teknik';
import { sportFonster, sportListaVal, sportVal, sportVikt, tittaVal, tittaVikt } from './sport';
import { handlaFonster, handlaVal } from './handel';
import { INSTRUMENT, framVal, framVikt, lyssnaFonster, lyssnaVal, spelarPa } from './framtradande';
import { utbrottBorjar, utbrottNu, utbrottStart } from './humor';
import { smakDrag } from './rykten';
import { PAB, byHotKrok, pabud, pabudBrott, pabudPoang, skams, torkAndelKrok } from './styre';
import { efterAnfall } from './rovare';
import { BONER, biktPlats, bonFonster, bonFritid, bonNod, bonVikt, ritualFonster, ritualVal, satFaror } from './kult';
import { GRAV, avrustaVal, begravaVal, gravGava, gravbesokVal, gravvardVal } from './grav';
import { budBrutet, budForbjuder, viltBikta, vilodagNu } from './kyrka';
import { LAG, lagGaller } from './lagar';
import { raddFor } from './radsla';
import { ligger } from './sjukdom';

// ---------- val av aktivitet ----------
// Balanstalen (regel 8): vikter, chanser, avstånd och hur länge ett pass varar. Kroppens gränser (KROPP) och åldrarna (ALDER)
// står i folk.ts, halv dags gång (PLATS) i plats.ts, reserverna och trösklarna (TROSKEL) i forradsmal.ts och tidsålderns faktorer (ARSTID) i tid.ts.
// Längder är i minuter om inget annat sägs; ett val varar minst X och upp till X + Spann
export const VAL = balans('val', {
  // alla pass
  pass: 0.5, // dagens pass är så stor del av vad de var före steg 1.5.11 (arbete, bygge och fritid kortas lika mycket)
  eldNara: 4, // så nära (rutor) brinner en eld när texten säger "vid elden" (steg 15.1.5)
  vilaMin: 20, vilaSpann: 40, // ett val som inte säger annat (nöd och grundbehov)
  toaMin: 4, toaSpann: 4, // ett toabesök
  // var man arbetar (spotFor)
  provar: 260, // så många slumpade rutor prövas runt lägret
  sokForst: 8, // nearestWanted söker först så många rutor runt byns område, sedan dubbelt så många (steg 6.2.21)
  narAvst: 4, // arbetsplatser ligger minst så många rutor från lägret ...
  narAvstAng: 5, // ... på ängen och avsides minst så många
  narAvstStrand: 0, // ... och vid stranden: man kan fiska vid stranden inne i byn (steg 15.1.199)
  langtAvsides: 9, // ... och avsides högst så långt
  vildmark: 12, // vildmarken (den som flyr, steg 16.1.29) ligger minst så många rutor utanför byns område
  narmaste: 6, // utan särskild resurs väljs bland så många av de närmaste platserna
  gangMin: 0.7, gangSpann: 0.3, // en promenad går så här stor del av sträckan
  strandNara: 15, // stranden som räknas ligger närmare lägret än så här många rutor
  // faror
  fryserAndel: 0.25, // kylan är en fara när fler än så här stor andel fryser (kallt)
  // matens dygn räknas sedan steg 2.12.4 av vad byn äter (foodDays): ungefär 0,45 av de gamla dygnen, och talen i dygn skalades lika mycket
  svaltDygn: 0.25, // hungern är en fara när maten räcker mindre än så här många dygn
  // dagen: byns behov mot egen lust
  baraTim: 3, // hur länge man bär in det som ligger ute (timmar)
  // Rädda (steg 16.3.87): varje rad på nivå 5 har poängen raddaTim delat med timmarna tills dess sak blir dålig, och poängen är
  // också chansen att raden blir av (alltid när det blir dåligt inom raddaTim)
  raddaTim: 24, // (golvet raddaMin är borta, steg 10.2.6: det som inte ruttnar bärs in efter sitt värde, baraVarde)
  baraVarde: 40, // det som ligger ute bärs in med chansen värdet (grundvärdet gånger antalet) delat med så här mycket ...
  baraKyla: 0.3, // ... gånger detta när byn svälter och det som ligger närmast inte är mat
  byggKyla: 0.3, // bygget väger så här mycket när hungern är en fara (steg 10.2.6); kylan dämpar inget (steg B.74)
  // nöden (steg 13.8.9): raderna på nivå 2 vägs efter hur nära döden de för. Raden för något som dödar har sin vikt gånger
  // (1 + hur långt under gränsen man är, 0 till 1), så att en svag törst inte går före en svår hunger; det som dödar fortast väger mest
  nodHot: 4, /* ett gäng man vet om, gånger hotet (steg B.29) */ nodStrid: 3, nodKyla: 1.5, nodVarme: 1.2, nodSar: 1.3, nodTorst: 1.2, nodToa: 1.1, nodSvalt: 1, nodVarmeSpann: 0.3,
  nodVila: 0.6, nodVarda: 0.5, nodVatten: 0.45, nodBarmat: 0.4, // det som inte dödar en själv: sova som sjuk, svag eller litet barn, vårda andra, vatten åt den som inte kan gå, mat till fången
  // Tillfälle (nivå 3, steg 13.8.10, 16.3.86): skalan för varje rad. Poängen är skalan gånger det som står på spel (vargarna
  // nära byn, det handlaren har som byn behöver, festens storlek; radens fönster i systemets fil, t.ex. handlaFonster) gånger
  // hur nära tidsfönstret stänger (fonsterVikt i tid.ts: 1 när det öppnar, 2 när det stänger). Tillsynen vid milan och ugnen
  // väger på samma sätt efter det som går förlorat (BRANNINGAR.miss) gånger tillPassa (passaVikt i brann.ts)
  tillJakt: 2, tillResa: 1.8, tillBon: 1.5, tillRitual: 1.2, tillHandla: 1, tillBetjana: 1, /* betjäna per kund i kön, vägt mot försörjningen (steg 15.1.100) */ tillAffar: 0.6, /* affären när köpet är värt ett silver mer än det kostar */ tillSport: 0.8, tillLyssna: 0.7, tillPassa: 0.5,
  // Grundbehov (nivå 4, steg 13.8.10): vikten gånger hur långt under gränsen man är (nodUnder). Gränsen är högre för den lata
  // (latToa, latVarme, TORST.lat, latVila), så den lata tar grundbehoven tidigare och väljer dem före de andra
  grundKyla: 1.4, grundTorst: 1.3, grundKravla: 1.2, grundToa: 1.1, grundMat: 1, grundSkadad: 0.9, grundVila: 0.8, grundUtbrott: 0.5,
  // bordet (steg 13.8.10): den hungriga väljer en ledig plats vid ett bord före maten där den ligger om platsen är närmare än
  // bordNara rutor; ju närmare, desto mer (upp till bordLust mer). Bordet gör inte att man äter tidigare
  bordLust: 0.3, bordNara: 25,
  projFara: 0.05, // ett projekt, en rad på Förbättra och att pröva sig fram tas med den här chansen när hungern är en fara (steg 10.11.20)
  extraMin: 5, // slakt och rensning varar 5 minuter över vad det tar (och högst maxTim i DJUR, redskap.ts)
  letaVikt: 1.5, // flintan och stenarna till elden: poängen när förrådet är tomt, bland maten och veden (steg 10.11.13)
  // arbetarna (steg 6.1.13): hur många som får göra en rad, räknat en gång i timmen. Taket är mjukt: när raden har sina
  // arbetare väger den fullRad gånger så mycket (en chans blir så mycket mindre) i stället för att spärras
  fullRad: 1 / 3,
  matPass: 2, // maten: det som fattas (dygn × invånare) delat med så här många person-dygn mat, vad en person hinner på ett pass
  vedPass: 1, // veden: det som fattas (dygn) delat med så här många dygns ved, vad en person hinner på ett pass
  fronVikt: 0.5, // de vilda fröna: poängen under Försörjning när allt utsäde fattas, gånger den del som fattas (steg 13.8.7)
  letaPer: 10, // att leta flinta och stenar: en per så här många invånare
  akut: 3, // arbetet är helt akut när det mest behövda väger så här mycket
  akutProjekt: 0.3, // så stor del av ett tomt förråd (FORRAD.behovTomt) som det mest behövda projektet, flintan, fröna och kolet väger i hur akut byn behöver arbete (steg 16.2.1)
  vittjaTim: 24, // mjärden töms på Rädda när den blir full inom så många timmar och fisken annars inte kommer in (steg 13.8.3)
  mognaVikt: 0.5, // det som är moget att ta (örten i krukan, honungen, mjölken, ullen) väger så här mycket gånger behovet av det raden ger: matens behov för maten, behovet i BRUK för sakerna (steg 13.8.2, 16.3.165)
  kolVikt: 0.5, kolMin: 10, // kol hämtas ur den släckta elden som inte ska tändas (TROSKEL.kolEld): poängen när förrådet saknar allt kol som behövs (steg 13.8.6), i så många minuter
  lekBas: 0.45, lekSed: 0.2, lekUng: 0.5, // barnets lust att leka (plus seden Barn gånger Sed), och så mycket mer för det yngsta (steg 10.2.43) ...
  nattTrott: 0.5, // på natten är handarbetet så här mycket mindre för den som är helt trött (steg 10.2.49)
  barnHjalp: 0.5, // ... mot lusten att hjälpa till: åldern delat med vuxen gånger detta plus hur akut byn behöver arbete
  flitigBas: 0.88, flitigAkut: 0.12, // chansen att arbeta för den flitige: Bas + Akut gånger hur akut arbetet är
  latBas: 0.6, latAkut: 0.4, // ... och för den lata (gånger hur väl de egna behoven är fyllda)
  arbeteMin: 60, arbeteSpann: 120, // ett arbetspass
  byggMin: 60, byggSpann: 90, // ett pass med bygge
  // lusten att arbeta och vikten av byns behov
  lustBas: 4, lustEgenskap: 3, lustVana: 2, // lusten = (Bas + färdigheten + egenskapen / Egenskap) gånger (1 + Vana gånger andelen vana)
  brusMin: 0.6, brusSpann: 0.8, // slumpbrus på poängen: mellan Min och Min + Spann
  // raderna på Förbättra (steg 10.2.3): värdet av att pröva sig fram (gånger nyfikenheten och sedvanan), arbetet där en teknik
  // kan komma, varor till handlaren, underhållet, att gå i lära och att fylla grenar och hö mot taket (gånger det som fattas).
  // Projekten, underhållet, huset som byggs ut och påfyllningen av förråden räknas på samma skala (steg 16.3.650): nyttan delad med det
  // arbetet kostar i arbete och material (vardePerKostnad i projekt.ts). Maten och veden över bufferten har sitt behov (FORRAD) som nytta
  turGang: 0.5, // så stor del av en full tur går åt till vägen: en tur som bara får plats med en liten börda är värd mindre, eftersom vägen är lika lång (turVikt, steg 16.3.585)
  forbFritid: 0.04, // ... och fritiden, som vinner när förråden är nära eller över taket (det mjuka taket, steg 10.2.4)
  forbProjekt: 1, // projektet: gånger dess värde ur bastaProjekt, på samma skala som underhållet, husen och förråden (steg 16.3.448 och 16.3.650)
  forbForsok: 0.1, forbTek: 1, forbHandel: 0.4, forbLara: 0.35, forbFylla: 0.2, /* nyttan av en full tur grenar när förrådet är tomt */ forbTatu: 0.3, forbFarg: 0.3, forbTjara: 0.3, forbStada: 1, forbBrygga: 0.4, forbDjur: 0.4, forbFalt: 0.45, forbKol: 0.45, forbOrt: 0.3, forbPynt: 0.3, forbSopor: 0.3, forbBaka: 0.45, forbHo: 0.3, /* nyttan av en full tur hö, som forbFylla */ // det som förut prövades före de vägda raderna (steg 16.3.88): gånger det de ger (kolet, örten, pyntet, smutsen, brödet, höet; forbKol väger också lerkrukan som bärs till elden, steg 16.3.294) // forbBrygga, forbDjur (hamlingen; ullen är ett moget arbete, steg 15.1.146) och forbFalt (staketet, fågelskrämman): steg 13.8.7; forbFarg: färgbadet (steg 13.3.2), forbTjara: tjäran (steg 13.5.1)
  // handarbetet på fritiden (craft, steg 10.2.3): viltet och fisken som ruttnar, torka, grilla, gå i lära, pröva sig fram (gånger
  // nyfikenheten och sedvanan) och pyssla med ett eget projekt
  hantSlakt: 1, hantRensa: 0.9, hantTorka: 0.6, hantGrilla: 0.5, hantLara: 0.4, hantForsok: 0.5, hantProjekt: 0.3,
  torkPabud: 0.6, // ledarens påbud om torkat ändrar chansen att torka så mycket (-1 till 1, steg 3.5.2, styre.ts)
  prospektMin: 0.05, prospektMax: 1.3, // hur mycket platserna ger just nu räknas mellan dessa; det minsta bara när inget matarbete ger något just nu (steg 16.3.581)
  // fritid (leisure): vikter (ju större desto oftare), u = hur akut byn behöver arbete
  vilaVikt: 2, vilaLat: 0.6, // vila: per saknad vila, plus för den lata ...
  vilaDag: 0.7, // ... och på dagen växer lusten lite i taget när vilan är under detta (steg 13.8.11): vikten är VilaVikt gånger (1 − vilan / VilaDag),
  // mindre än på kvällen (nattVilaVikt), så att den trötta vilar en stund på dagen innan hen är utmattad
  nattVila: 0.6, nattVilaVikt: 6, // på natten vill den vars vila eller sömnbehov är under Vila sova ut: vikten är VilaVikt gånger (1 − det minsta av dem / Vila) (steg 2.3.10, 12.1.189, 16.1.140)
  hantSkill: 10, hantFlit: 20, // handarbete: färdigheten delad med Skill plus flit-anlaget delat med Flit
  hantLugn: 0.25, hantLugnVikt: 1.5, hantAkutVikt: 0.6, // ... gånger Lugn när u är under Lugn (byn har det gott ställt), annars Akut
  umgasVikt: 2, // umgänge: per saknat umgänge
  laraFritid: 2, laraNyfiken: 10, // att gå i lära på fritiden (steg 10.11.12): Fritid gånger nyfikenheten delad med Nyfiken, bredvid vilan och umgänget
  lugn: 0.5, lugnAkut: 0.3, // promenad, bad och strand: vikt gånger 1 när u är under Lugn, annars gånger Akut
  promBas: 0.3, promNyfiken: 15, // promenad: Bas plus nyfikenheten delad med Nyfiken
  badTemp: 15, badNoll: 14, badSpann: 8, badMax: 1.2, // bad: vattnet minst Temp grader, vikten (temp - Noll) / Spann, högst Max
  badVarm: 3, // den som är för varm (steg 2.3.4) lockas mer till bad: så här mycket gånger värmen över idealet
  strandBas: 0.2, strandDiv: 60, // strand: Bas plus (20 - empatin) / Div
  promNar: 4, promBort: 14, // en promenad går 4 rutor plus upp till 14 för den nyfikna och modiga
  promMin: 60, promSpann: 90, // en promenad
  badPassMin: 30, badPassSpann: 30, // ett bad
  strandMin: 30, strandSpann: 60, // en stund vid stranden
  // natten
  vaktByte: 7, // nattens vaktpass varar till morgonen klockan 7 (timmar)
  vaktLon: 8, // den som byn anställt som vakt väger vakten så här mycket mer, i mod (1–20, steg 16.3.317)
  vaktPer: 10, vaktVarg: 1, vaktRovare: 2, vaktVarsel: 0.6, vaktPabud: 0.4, // antalet vakter (steg 10.1.20, 13.8.14): en per vaktPer som sover, och det som läggs till när vargar setts, strax efter ett rövaranfall, vid ett varsel och efter påbudet (−1 till 1)
  berattaAlder: 50, berattaBonus: 6, berattaDiv: 40, // berättande: (färdigheten + Bonus över Alder) / Div
  nattHantDiv: 70, // handarbete: (hantverk + flit) / Div
  nattNar: 2, nattLangt: 8, nattBara: 0.5, nattBaraTim: 2, // de modiga går upp till Nar + Langt rutor för att bära in, med vikten Bara, i så många timmar
  nattVilaBarn: 1.5, // barnets sömnbehov, större än en full vila: på natten vill barnet sova med vikten nattVilaVikt gånger (1 − vilan / detta), och sover så länge vilan räcker upp till det (steg 15.1.46)
  nattBesok: 0.3, // vikten för att gå hem till en vän som är vaken i sitt hus, gånger vännens valVikt (steg 16.1.141)
  nattSamtal: 0.4, nattPaus: 0.1, // vikten för att umgås vid elden och för att bara vila där
  nattSomn: 1, // den vuxne som är trött på natten går och lägger sig och sover tills vilan och sömnbehovet når detta (steg 16.1.140)
  nattProm: 0.5, // promenaden på natten väger så här mycket av dagens (steg 16.1.3)
  nattLek: 0.4, // vikten för barnets lek vid elden på natten (steg 16.1.2)
  // borden (steg 2.2.15)
  maltidMin: 20, maltidSpann: 10, // en måltid vid bordet
  ataMin: 3, // den som går till förrådet och äter stannar där så länge (steg 11.1.77)
  bryggaSitt: 0.6, // finns en brygga sitter man eller badar där med denna chans (steg 7.3.11)
  vittjaMin: 5, // så många minuter det tar att vittja en mjärde
  salMote: 0.7, // året runt är samlingssalen mötesplatsen med denna chans, när byn har en (steg 7.2.7)
  bordSamtal: 0.5, // den som samtalar eller berättar sätter sig vid ett bord med denna chans, när det inte är kallt
  ovanNara: 3, // ... och så här mycket om en ovän sitter nära (RELT.ovanAvstand), vid elden
  isarVidga: 0.12, // ... och ringen blir så här mycket bredare för varje försök efter det fjärde, när det är trångt
  nattPrat: 10, nattPratSpann: 15, // på natten samtalar man så här många minuter, plus upp till spann, och går sedan till en ny plats (steg 3.6.8)
  eldRadie: 1.3, eldRadieSpann: 0.9, // vid elden sätter man sig så här många rutor från den, plus upp till spann (handlingens radie går före)
  sovRadie: 1.8, sovRadieSpann: 1.2, // ... och den som sover ute lägger sig så här långt bort
  // skuggan (steg 2.3.13)
  skuggaRadie: 10, // så många rutor bort letar den som är för varm efter skugga
  skuggaBland: 3, // en av så många av de närmaste skuggrutorna
  svalkaMin: 30, svalkaSpann: 30, // så länge man svalkar sig i skuggan innan man väljer igen
  // handarbete utan bänk (steg 2.10.6)
  bynTak: 0.5, // med denna chans under tak i samlingshuset, när det finns
});
// skugga (steg 2.3.13): i ett hus eller under ett träd, där solen inte värmer (varmeDelar i steg.ts)
export const iSkugga = (s: State, x: number, y: number) => !!roomAt(s, x, y) || groundOf(s).trees[tileOf(x, y)] > KROPP.skugga;
// för varm och i solen, så att solen värmer mer: då vilar man och gör handarbete i skuggan
const forVarmISol = (s: State, p: Person, over = KROPP.forVarm) => p.warm > over && isLight(s.now) && temperature(s) > KROPP.solFran;
// skuggan som finns kvar de närmaste timmarna (steg 2.3.13: det som kyler mest de närmaste timmarna): under ett träd som någon
// håller på att fälla (fellingTiles) blir det snart sol, i ett hus inte
const skuggaKvar = (s: State, x: number, y: number, fall: Set<number>) => iSkugga(s, x, y) && (!!roomAt(s, x, y) || !fall.has(tileOf(x, y)));
// en skuggig plats nära (x, y): en av de närmaste rutorna under ett träd eller i ett hus, inte i en vägg eller på en möbel
function skuggaNara(s: State, p: Person, x0: number, y0: number, fall = fellingTiles(s, p)): { x: number; y: number } | undefined {
  const R = VAL.skuggaRadie, cx = Math.floor(x0), cy = Math.floor(y0), c: { x: number; y: number; d: number }[] = [];
  for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) {
    const d = Math.hypot(x - cx, y - cy);
    if (d > R || !inMap(x, y) || blocked(s, x + 0.5, y + 0.5) || bitAt(s, x, y) && !roomAt(s, x + 0.5, y + 0.5) || stationAt(s, x + 0.5, y + 0.5) || sittAt(s, x + 0.5, y + 0.5) || !skuggaKvar(s, x + 0.5, y + 0.5, fall)) continue;
    c.push({ x, y, d });
  }
  if (!c.length) return undefined;
  c.sort((a, b) => a.d - b.d || a.y - b.y || a.x - b.x);
  const t = c[Math.floor(rnd(s, 'val', p) * Math.min(VAL.skuggaBland, c.length))];
  return { x: t.x + 0.3 + rnd(s, 'val', p) * 0.4, y: t.y + 0.3 + rnd(s, 'val', p) * 0.4 };
}
// där p står om det är skugga, annars en skuggig plats nära
const skuggaHar = (s: State, p: Person) => { const fall = fellingTiles(s, p); return skuggaKvar(s, p.x, p.y, fall) ? { x: p.x, y: p.y } : skuggaNara(s, p, p.x, p.y, fall); };
// handarbete utan bänk (steg 2.10.6): någonstans inne i byns område (omrade.ts, steg 6.2.4), eller under tak i samlingshuset,
// så att arbetet inte hänger på var elden ligger. Inte i en vägg, i vattnet, i en station eller på en stubbe vid bordet.
// Den som är för varm i solen söker skugga nära platsen (steg 2.3.13).
function hantverkIByn(s: State, p: Person): { x: number; y: number } {
  const sal = samlingRum(s);
  if (sal && rnd(s, 'val', p) < VAL.bynTak) return isarIRum(s, p, sal.tiles);
  const o = omrade(s), cx = o.mitt.x + 0.5, cy = o.mitt.y + 0.5;
  if (forVarmISol(s, p)) { const sk = skuggaNara(s, p, cx, cy); if (sk) return sk; }
  return glesPlats(s, p, () => {
    const x = o.x0 + rnd(s, 'val', p) * (o.x1 - o.x0 + 1), y = o.y0 + rnd(s, 'val', p) * (o.y1 - o.y0 + 1);
    return iByn(s, x, y) && !blocked(s, x, y) && !sittAt(s, x, y) && !stationAt(s, x, y) ? { x, y } : undefined;
  }) ?? freeNear(s, cx, cy);
}
// hur stor del av dem vid elden som lyssnar: L/(L+B), där L är de vakna som kan prata inom SAMTAL.sokR från elden p hör till och
// inte själva berättar, och B de som berättar där plus p (raden beratta)
function lyssnarDel(s: State, p: Person) {
  const eb = eldFor(s, p), f = eb ? eldXY(s, eb) : eldPlats(s); let l = 0, b = 1;
  for (const q of living(s)) if (q !== p && kanPrata(s, q) && Math.hypot(q.x - f.x, q.y - f.y) < SAMTAL.sokR) { if (q.task!.act === 'beratta') b++; else l++; }
  return l / (l + b);
}
// var den bästa vännen och ovännerna ska sitta eller sitter vid elden f (steg 3.1.1)
function sittPlatser(s: State, p: Person, f: { x: number; y: number }) {
  let bast: { x: number; y: number } | undefined; const ovan: { x: number; y: number }[] = [];
  for (const q of living(s)) {
    const t = q.task; if (q === p || !t || ACTS[t.act].plats !== 'elden' || Math.hypot(t.tx - f.x, t.ty - f.y) > VAL.eldRadie + VAL.eldRadieSpann + 1) continue;
    if (p.bast === q.id) bast = { x: t.tx, y: t.ty };
    else if (p.arke === q.id || (s.rels[relKey(p.id, q.id)]?.op ?? 0) < REL.ovan) ovan.push({ x: t.tx, y: t.ty });
  }
  return { bast, ovan };
}
// en plats i rummet minst en ruta från de andra som är eller ska dit (steg 3.6.8), annars den sista som prövades
// rummets rutor där man kan sitta utan att stå framför en station eller vid ett bord (där den som arbetar där står)
const friaRutor = (s: State, tiles: number[]) => { const f = tiles.filter(i => { const x = i % W + 0.5, y = Math.floor(i / W) + 0.5; return !sittAt(s, x, y) && !stationAt(s, x, y); }); return f.length ? f : tiles; };
function isarIRum(s: State, p: Person, rum: number[]) {
  const tiles = friaRutor(s, rum);
  return glesPlats(s, p, () => punktIRuta(s, pick(s, tiles, 'val', p), p))!;
}
// var en handling görs, efter platsen i handlingar.ts
// platsen för act; under en översvämning aldrig i vattnet: ett rum eller en säng kan stå under vatten (vaktlarmet i by 42
// efter v271: en som lyssnade på musik i regnet satt i samlingshuset, där golvet stod under vatten), så då den närmaste torra rutan
// en plats är tömd för p när den ger mindre än tomtGrans, eller mindre än PLATS.lamna av den bästa plats hen känner till
// (steg 15.1.132): då går hen därifrån. Gränsen räknas bara när platsen ger mindre än den högsta gränsen kan bli
export const LAMNA_MAX = Math.max(PLATS.tomtGrans, PLATS.lamna * VAL.prospektMax);
export const tomtFor = (s: State, p: Person, k: Kind, rik: number) =>
  rik < PLATS.tomtGrans || (rik < LAMNA_MAX && rik < PLATS.lamna * Math.min(VAL.prospektMax, bestKnown(s, p, k)));
export function spotFor(s: State, act: Act, p: Person): { x: number; y: number } {
  const u0 = platsFor(s, act, p), u = ACTS[act].ute ? friUteNear(s, u0.x, u0.y) : u0; // det som görs utomhus (steg 15.1.61)
  return s.flod && inMap(u.x, u.y) && iVattnetNu(s, tileOf(u.x, u.y)) ? freeNear(s, u.x, u.y) : u;
}
// bryggan är en plats att vara på (steg 7.3.11): man sitter där och ser ut över vattnet, och man badar från den,
// när den inte står under vatten (steg 16.3.513)
function bryggSpot(s: State, p: Person) {
  const br = bitsOf(s).filter(b => arBrygga(b) && b.b >= 1 && !iVattnetNu(s, tileOf(b.x, b.y)));
  if (!br.length || rnd(s, 'val', p) >= VAL.bryggaSitt) return undefined;
  const b = pick(s, br, 'val', p);
  return { x: b.x + 0.5, y: b.y + 0.5 };
}
// en plats i ringen runt elden f (eldens ruta): bredvid den bästa vännen om hen sitter vid samma eld, och inte nära en ovän (steg 3.1.1)
function ringVid(s: State, p: Person, radie: number | undefined, f: { x: number; y: number }): { x: number; y: number } {
  const nara = sittPlatser(s, p, f), van = nara.bast && rnd(s, 'val', p) < RELT.bastSitt ? Math.atan2(nara.bast.y - f.y - 0.5, nara.bast.x - f.x - 0.5) : undefined;
  return glesPlats(s, p, k => { // runt elden, men inte i en husvägg eller i en station (Björn efter v89: någon stod i slaktbänken)
    // bredvid vännen: minst en ruta bort längs ringen (vinkeln efter radien)
    const r = (radie ?? VAL.eldRadie + rnd(s, 'val', p) * VAL.eldRadieSpann) + VAL.isarVidga * Math.max(0, k - 4), ang = van !== undefined && k < 4 ? van + (k % 2 ? -1 : 1) * (TRANGSEL.isar + 0.3 * Math.floor(k / 2)) / r : rnd(s, 'val', p) * Math.PI * 2, x = f.x + 0.5 + Math.cos(ang) * r, y = f.y + 0.5 + Math.sin(ang) * r;
    return !blocked(s, x, y) && !sittAt(s, x, y) && !stationAt(s, x, y) && kanGaTill(s, p, x, y) ? { x, y } : undefined; // inte på en stubbe vid bordet, och bara dit det finns en väg (steg 16.3.530)
  }, at => nara.ovan.some(o => Math.hypot(o.x - at.x, o.y - at.y) < RELT.ovanAvstand) ? -VAL.ovanNara : 0) ?? nabarNara(s, p, f.x + 0.5, f.y + 1.5);
}
// bädden som p kommer fram till (steg 16.3.494): stänger vattnet dörren till huset ligger man där den utan bädd ligger, tills vägen är fri
const baddNar = (s: State, p: Person, act: Act) => { const b = bedFor(s, p); return b && gangKrok.nar(s, p, { act }, b) ? b : undefined; };
function platsFor(s: State, act: Act, p: Person): { x: number; y: number } {
  const m = getMap(s.seed), d = ACTS[act], plats = d.plats ?? 'skog';
  // det som görs vid elden men fortare vid en station (lerkrukan på drejskivan, steg 12.4.1; sländan i vävstolen): vid stationen när byn har en
  if (plats === 'elden' && d.hantverk) { const st = stationFor(s, act, p); if (st && stationDef(st.k)?.fart?.[act]) { const at = vidStation(st); return { x: at.x + (rnd(s, 'val', p) - 0.5) * 0.6 * storlekAv(st).w, y: at.y }; } }
  const eb = plats === 'elden' ? eldFor(s, p) : undefined, f = eb ? eldXY(s, eb) : eldPlats(s); // vid elden: vid den brinnande lägereld man hör till, annars den närmaste som brinner (steg 6.3.1)
  // det som görs utan bänk görs inne i byn och inte vid elden (steg 2.10.6), också när det är kallt: den som fryser går till elden genom värmen (varme.ts)
  const iByn = d.slag === 'hantverk' && (plats === 'elden' || plats === 'station' && !stationFor(s, act, p));
  if (iByn && nederbord(s)) { const sal = samlingRum(s); if (sal) return isarIRum(s, p, sal.tiles); } // i regnet under tak (steg 2.11.1)
  if (iByn) return hantverkIByn(s, p);
  if (plats === 'skugga') return skuggaHar(s, p) ?? { x: p.x, y: p.y };
  // den som är för varm i solen vilar och gör handarbete i skuggan nära elden i stället (steg 2.3.13)
  if ((plats === 'elden' && d.hantverk || plats === 'sang' && act === 'vila') && forVarmISol(s, p)) {
    const bed = plats === 'sang' ? baddNar(s, p, act) : undefined;
    if (bed && roomAt(s, bed.x, bed.y)) return bed;
    const sk = skuggaNara(s, p, f.x + 0.5, f.y + 0.5); if (sk) return sk;
  }
  if (plats === 'station') { const st = stationFor(s, act, p); if (st) { const at = vidStation(st); return { x: at.x + (rnd(s, 'val', p) - 0.5) * 0.6 * storlekAv(st).w, y: at.y }; } } // vid stationen, längs hela dess bredd, annars i byn (eller vid elden när det är kallt)
  if (plats === 'bord') { const at = ledigPlats(s, p); if (at) return at; } // vid ett bord, annars vid elden
  if (plats === 'hard') { // vid den närmaste brinnande härden med tillbehöret (stekhällen, steg 10.2.87)
    let b: Fire | undefined, bd = Infinity;
    for (const f of s.eldar ?? []) if (f.hearth === 'hard' && f.lit && (!d.med || f.med?.includes(d.med))) { const e = eldXY(s, f), dd = Math.hypot(e.x - p.x, e.y - p.y); if (dd < bd) { bd = dd; b = f; } }
    if (b) return vidEld(s, b, (rnd(s, 'val', p) - 0.5) * 0.8, 1.3);
  }
  if (plats === 'elden' || plats === 'station' || plats === 'bord') {
    // när det är kallt samtalar och berättar man i samlingshuset, om det är varmare där än vid elden (byggnader.ts)
    const sal = d.social ? samlingRum(s) : undefined, c = sal ? coldOf(temperature(s)) : 0;
    // ... när det regnar (steg 2.11.1), och året runt är samlingssalen byns mötesplats (steg 7.2.7)
    // den som gör det sittande sätter sig på en ledig plats nära där hen annars skulle stå (vilPlats i mobler.ts, steg 13.8.18)
    const sitt = (u: { x: number; y: number }) => d.sitta && !sittAt(s, u.x, u.y) ? moblerKrok.vilPlats(s, p, u) ?? u : u;
    if (sal && !d.ute && (c > 0 && varmareInne(s, sal, c, f) || nederbord(s) || c === 0 && rnd(s, 'val', p) < VAL.salMote)) return sitt(isarIRum(s, p, sal.tiles));
    // annars sätter man sig ofta vid ett bord för att samtala och berätta, när det inte är kallt
    if (d.slag === 'prata' && bordenOf(s).length && coldOf(temperature(s)) === 0 && rnd(s, 'val', p) < VAL.bordSamtal) { const at = ledigPlats(s, p); if (at) return at; }
    return sitt(ringVid(s, p, d.radie, f));
  }
  if (plats === 'kol') return { x: f.x + 0.5 + (rnd(s, 'val', p) - 0.5) * 0.6, y: f.y + 1.1 };
  if (plats === 'sang') { // i huset om det finns plats under tak, annars på marken en bit från elden
    // i huset om det är varmare där än vid elden
    const bed = baddNar(s, p, act), c = coldOf(temperature(s)), rum = bed && roomAt(s, bed.x, bed.y);
    const badd = bed && rum && (varmareInne(s, rum, c, f) || c === 0 || nederbord(s)) ? bed : undefined; // när det inte är kallt räcker värmen överallt; i regnet under tak
    // vilan (steg 10.2.76 och 13.8.18): den som vilar lägger sig i bädden eller sätter sig på en ledig stubbe, stol eller bänk, efter
    // vilan platsen ger mot vägen dit (vilPlats i mobler.ts), och lägger sig annars på marken
    if (act === 'vila' && badd && forSig(s, p)) return badd; // den sjuke som ligger för sig (steg 13.10.19)
    if (act === 'vila') { const at = moblerKrok.vilPlats(s, p, p, badd); if (at) return at; }
    else if (badd) return badd;
    return glesPlats(s, p, k => {
      const ang = (p.id * 2.399 + rnd(s, 'val', p) * (0.5 + k * 0.25)) % (Math.PI * 2), r = VAL.sovRadie + rnd(s, 'val', p) * VAL.sovRadieSpann, x = f.x + 0.5 + Math.cos(ang) * r, y = f.y + 0.5 + Math.sin(ang) * r;
      return inMap(x, y) && !blocked(s, x, y) && !stationAt(s, x, y) ? { x, y } : undefined;
    }) ?? freeNear(s, f.x + 0.5, f.y + 2);
  }
  if (plats === 'lek') return platsIByn(s, p, 'val'); // barnen leker var som helst i byn (omrade.ts); byn har ingen lekplats
  // ute på marken: vid stranden, på ängen och i skogen, eller avsides (toa)
  const strand = plats === 'strand' ? strandNu(s) : undefined; // under en torka flyttar stranden ut (steg 3.8.2)
  const paIsen = d.resurs === 'fiske' && islagt(s), vt = paIsen ? vattenNu(s) : undefined, vak = paIsen ? baraVidVak(s, p) : undefined; // fiskaren pimplar också ute på isen (steg 12.1.209), och bara vid vakarna när isen är för tjock (steg 16.3.649)
  const want = (t: number, x: number, y: number) => {
    if (bitAt(s, x, y)) return false; // inte i husen
    if (strand) return (strand[y * W + x] === 1 || !!vt && vt[y * W + x] === T.Vatten) && (!vak || vak(x, y));
    if (plats === 'ang') return t === T.Gras || t === T.Skog;
    if (plats === 'avsides') return (t === T.Gras || t === T.Skog || t === T.Sand) && !vidBanken(s, x, y); // aldrig bredvid ett bord eller en bänk (steg 3.10.3)
    return isForest(s, y * W + x); // grenar och vilt finns i skogen
  };
  // arbetsplatser räknas från byns läger (eld och lagerplatser), inte bara från elden
  const cands: { x: number; y: number; d: number; ruta?: FyndId }[] = [], mid = bynsMitt(s);
  const min = plats === 'vildmark' ? VAL.vildmark : plats === 'ang' || plats === 'avsides' ? VAL.narAvstAng : plats === 'strand' ? VAL.narAvstStrand : VAL.narAvst, max = plats === 'avsides' ? VAL.langtAvsides : Infinity;
  for (let i = 0; i < VAL.provar; i++) {
    const x = Math.floor(mid.x + (rnd(s, 'val', p) - 0.5) * (2 * PLATS.dagX)), y = Math.floor(mid.y + (rnd(s, 'val', p) - 0.5) * (2 * PLATS.dagY));
    if (!inMap(x, y)) continue;
    const d = utanforByn(s, x, y);
    if (d < min || d > max) continue;
    if (want(m.tiles[y * W + x], x, y)) cands.push({ x, y, d });
  }
  // fynden som ligger samlade på en enda ruta (vildboet, steg 12.1.263) syns på håll: samlaren väger varje sådan ruta inom en
  // halv dags gång, så som de slumpade rutorna
  if (d.resurs === 'samla') for (const j of SAMLADE_FYND) {
    const rik = richnessFor(s, [j]);
    for (let y = Math.max(0, Math.floor(mid.y - PLATS.dagY)); y <= Math.min(H - 1, Math.floor(mid.y + PLATS.dagY)); y++) for (let x = Math.max(0, Math.floor(mid.x - PLATS.dagX)); x <= Math.min(W - 1, Math.floor(mid.x + PLATS.dagX)); x++) {
      if (!(rik(0, y * W + x) > 0) || bitAt(s, x, y)) continue;
      const dd = utanforByn(s, x, y);
      if (dd >= min && dd <= max) cands.push({ x, y, d: dd, ruta: j });
    }
  }
  cands.sort((a, b) => a.d - b.d);
  // mat: gå dit det finns mest att hämta, inte för långt bort; annars en av de närmaste platserna
  // avsides (toa): en plats var som helst mellan narAvstAng och langtAvsides, så att högarna inte bildar en ring (steg 3.6.7);
  // vildmarken: en plats var som helst i skogen minst VAL.vildmark rutor utanför byn (steg 16.1.29)
  // inga platser bland de slumpade: rutorna som nearestWanted hittar, och den som söker en resurs väljer bland dem efter
  // rikedomen som annars (steg 15.1.199)
  const nara: { x: number; y: number; d: number }[] = [], tur = d.resurs === 'samla' ? turFor(s, p) : undefined;
  const c = (d.resurs ? pickSpot(s, p, d.resurs, cands, tur) : (plats === 'avsides' || plats === 'vildmark') && cands.length ? cands[Math.floor(rnd(s, 'val', p) * cands.length)] : pickNarmaste(s, cands, VAL.narmaste, 'val', p))
    ?? (d.resurs ? nearestWanted(s, want, 0, nara) && pickSpot(s, p, d.resurs, nara, tur) : undefined)
    ?? nearestWanted(s, want, plats === 'avsides' || plats === 'vildmark' ? min : 0) ?? { x: mid.x, y: mid.y };
  return { x: c.x + 0.5, y: c.y + 0.5 };
}
// samlarens tur (steg 12.1.187, turPerTimme i minne.ts): så många saker hen bär hem och hur fort hen går
const turFor = (s: State, p: Person): Tur => ({ borda: Math.max(1, bordaAv(s, p, carryKind('samla'))), fart: kroppFart(p, s.now) });
// en station eller en plats vid ett bord på rutan eller bredvid den
function vidBanken(s: State, x: number, y: number) {
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (stationAt(s, x + dx, y + dy) || sittAt(s, x + dx, y + dy)) return true;
  return false;
}

// ingen plats hittades i närheten: den närmaste rutan som passar, var den än ligger
// Sökningen börjar runt byns område och växer tills det bästa svaret ligger närmare än allt utanför rutan (steg 6.2.21):
// en ruta r rutor utanför områdets rektangel ligger minst r − kant från byn. Samma svar som en sökning över hela kartan
// alla = fylls med de rutor som passar i det sökta området (högst VAL.provar, de närmaste), så att den som söker en resurs kan
// välja bland dem (steg 15.1.199)
function nearestWanted(s: State, want: (t: number, x: number, y: number) => boolean, min = 0, alla?: { x: number; y: number; d: number }[]) {
  const m = getMap(s.seed), lager = bynsAvstand(s), o = omrade(s);
  for (let r = VAL.sokForst; ; r *= 2) {
    const x0 = Math.max(0, o.x0 - r), y0 = Math.max(0, o.y0 - r), x1 = Math.min(W - 1, o.x1 + r), y1 = Math.min(H - 1, o.y1 + r);
    let best: { x: number; y: number } | undefined, bd = Infinity;
    if (alla) alla.length = 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * W + x, d = lager.at(i);
      if (d < min || (!alla && d >= bd) || !want(m.tiles[i], x, y)) continue; // inte närmare lägret än min (toa: inte mitt i byn, steg 3.10.3)
      alla?.push({ x, y, d });
      if (d < bd) { bd = d; best = { x, y }; }
    }
    if (alla && alla.length > VAL.provar) { alla.sort((a, b) => a.d - b.d || a.y - b.y || a.x - b.x); alla.length = VAL.provar; }
    const hela = x0 === 0 && y0 === 0 && x1 === W - 1 && y1 === H - 1;
    if (hela || best && bd < r - OMRADE.kant) return best;
  }
}
// en plats på land en bit bort åt ett slumpat håll (p:s egen slumpföljd)
function walkSpot(s: State, p: Person, far: number) {
  const f = bynsMitt(s);
  for (let k = 0; k < 20; k++) {
    const ang = rnd(s, 'val', p) * Math.PI * 2, r = far * (VAL.gangMin + rnd(s, 'val', p) * VAL.gangSpann);
    const x = clamp(f.x + 0.5 + Math.cos(ang) * r, 0.5, W - 0.5), y = clamp(f.y + 0.5 + Math.sin(ang) * r, 0.5, H - 0.5);
    if (!blocked(s, x, y)) return { x, y };
  }
  return freeNear(s, f.x + 0.5, f.y + 3);
}
// stranden nära byns läger: rutorna på land vid vattnet, närmare lägret än strandNara och utan hus (ok), och badplatsen, den
// närmaste av dem. Sparas tills lägret ändras, något byggs (ett nytt hus kan stå på stranden) eller vattnet flyttar sig
const strandCache = new WeakMap<State, { key: string; ok: number[]; bad?: { x: number; y: number } }>();
function strandOf(s: State) {
  const key = `${omrade(s).key},${s.byggV ?? 0},${s.sjoTorr ? s.sjoTorr.v : -1},${s.flod?.niva ?? 0},${s.bryggV ?? 0}`; // och vattnet: torkan, översvämningen och bryggorna (som strandNu, steg 12.1.56)
  let c = strandCache.get(s);
  if (c?.key !== key) {
    const sh = strandNu(s), ok: number[] = [], lager = bynsAvstand(s);
    let bad: { x: number; y: number } | undefined, bd = VAL.strandNara;
    for (let i = 0; i < W * H; i++) {
      if (!sh[i]) continue;
      const x = i % W, y = Math.floor(i / W);
      if (bitAt(s, x, y)) continue;
      const d = lager.at(i);
      if (d < VAL.strandNara) ok.push(i);
      if (d < bd) { bd = d; bad = { x: x + 0.5, y: y + 0.5 }; }
    }
    strandCache.set(s, c = { key, ok, bad });
  }
  return c;
}
const bathSpot = (s: State) => strandOf(s).bad;
// en plats på land vid vattnet, inte för långt från byns läger (p:s egen slumpföljd)
function strandSpot(s: State, p: Person) {
  const { ok } = strandOf(s); // inte tom: leisure väljer stranden bara när det finns en badplats, och den är en av rutorna
  const i = pick(s, ok, 'val', p);
  return { x: i % W + 0.5, y: Math.floor(i / W) + 0.5 };
}
// Faror går före förbättringar. En korg eller ett spjut gör maten lättare att få tag i, men när kylan är en fara väntar
// sådant: tid och hö går då först till värmen, och inget byggs. Inför och under istiden sparar man hö till det. När byn
// fryser bär ingen in det som ligger ute, och när den svälter bara maten (day(), steg 2.12.3)
export function dangers(s: State) {
  const ppl = living(s), freezing = ppl.filter(q => q.warm < KROPP.kallt).length / (ppl.length || 1);
  const cold = coldOf(temperature(s)) > 0 || freezing > VAL.fryserAndel;
  // kylan är en fara efter hur många som fryser, också när elden glöder, och när det är kallt utan någon eld som glöder (steg 10.2.9);
  // en släckt eld är ingen fara när ingen fryser (steg 13.8.1)
  return { kyla: freezing > VAL.fryserAndel || cold && freezing > 0 && !nagonGlod(s), svalt: foodDays(s) < VAL.svaltDygn, gras: eldReserv(s, 'torrgras') }; // höet till elden (eldReserv): ett recept med hö tar inte elden del, och kylan höjer höets buffert (steg 13.8.6)
}
satFaror(dangers);
// förrådsmålen för dryckerna (steg 10.2.12): krokarna sätts här, där alla filer redan är lästa
vatskaKrok.tagen = (s, v, n) => forbrukat(s, v, n);
vatskaMaterial.ar = ar_vatska; vatskaMaterial.har = (s, k) => vatskaAv(s, k as VatskaId); vatskaMaterial.ta = (s, k, n) => taVatska(s, k as VatskaId, n); // limmet i recepten (steg 13.5.2)
lagerPabud(); // påbudet Förråden får ett tal per material (steg 13.8.15)
flintaKrok.verktyg = flintaTillVerktyg; // flintan till redskapen i förrådsmålet (steg 10.2.12)
// bruket (steg 13.9.9, behov.ts): plaggen man skulle ta på sig, och recepten i projekten vars arbete man gör (habitShare över DELA.yrke)
Object.assign(brukKrok, {
  kladFor, kladPlatser, plaggVill: (s: State, p: Person, k: string) => plaggPoang(s, p, k, undefined) > KLADER.valByte,
  recept: (s: State, p: Person) => { // en gång per person och stund: det frågas för varje sak i varje val
    const c = receptMinne.get(p);
    if (c && c.now === s.now) return c.ut;
    const tot = habitTotal(p), ut: Record<string, number>[] = [];
    for (const k of PROJEKT_LIST) { const a = PROJEKT[k].arbete, av = a && ((RECEPT as Record<string, { av?: Record<string, number> }>)[a.k ?? k]?.av ?? (TILLVERKA[k] && alltAv(TILLVERKA[k]))); if (av && habitShare(p, [a.act], tot) > DELA.yrke) ut.push(av); }
    receptMinne.set(p, { now: s.now, ut });
    return ut;
  },
  ravara: (k: string) => (ravaror ??= new Set([...Object.values(RECEPT as Record<string, { av?: Record<string, number> }>), ...Object.values(TILLVERKA), ...Object.values(SAKER).map(d => d!.skaffa ?? {})].flatMap(r => Object.keys(alltAv(r as { av?: Record<string, number> }))))).has(k),
});
// det övriga efter vad det används till (steg 16.3.96, behov.ts): pyntet ur villPynt och pyntOf (alla vuxna som sover inne tycker
// om pynt, och krukan är pynt), instrumenten ur framträdandena, skrifterna ur läsningen (lasVarde) och behållarna ur vätskorna man gör i sitt arbete (TILLVERKA)
const egenKruka = (s: State, p: Person) => tingOf(s).find(t => t.agare === p.id && !!krukaAv(t.k) && t.ler === undefined);
let vatskaGors: typeof TILLVERKA[string][] | undefined; // raderna i TILLVERKA som gör en vätska, räknade första gången
const vatskaRader = () => vatskaGors ??= TILLVERKA_LIST.map(a => TILLVERKA[a]).filter(d => ar_vatska(d.ger));
Object.assign(ovrigtKrok, {
  pynt: (k: string) => !!krukaAv(k),
  pyntHar: (s: State, p: Person) => krukaHemma(s, p) ?? (pyntOf(s, p) || !villPynt(s, p, 'kruka') ? undefined : egenKruka(s, p)),
  pyntVill: (s: State, p: Person) => villPynt(s, p, 'kruka') && !pyntOf(s, p) && !egenKruka(s, p),
  instrument: (k: string) => k in INSTRUMENT,
  spelar: spelarPa,
  behallare: arBehallare,
  vatskorAv: (_s: State, p: Person) => { const tot = habitTotal(p); return vatskaRader().filter(d => habitShare(p, [d.act], tot) > DELA.yrke).map(d => d.ger); },
  rymmer: (v: string, k: string) => ar_vatska(v) && passarI(v).includes(k),
  ledig: (s: State, v: string, p: Person) => !!ledigFor(s, v as VatskaId, p),
  lasVarde,
});
const receptMinne = fragMinne<{ now: number; ut: Record<string, number>[] }, Person>();
let ravaror: Set<string> | undefined; // det som går åt i något recept, räknat när det frågas första gången
// kolet som eldarna med kol som bränsle (ässjan, fyrfaten) rymmer: det byn vill ha i förrådet av kol (steg 13.8.6)
kolKrok.eldar = s => { let n = 0; for (const t of stationerOf(s)) { const e = ELDSTATIONER[t.k]; if (e?.bransle === 'kol' && isKlar(t)) n += e.max; } return Math.ceil(n); };
// det de byggda bränningsstationerna (blästerugnen) tar av kolet i en bränning, som det ässjan bränner (steg 13.8.6)
kolKrok.branning = s => { let n = 0; for (const t of branningsStationer(s)) for (const d of Object.values(BRANNINGAR)) if (d.station === t.k) n += d.in.kol ?? 0; return Math.ceil(n); };
type Faror = ReturnType<typeof dangers>;
// det som väljs: handlingen, varför, hur länge, och var om det inte följer av handlingen
const BALTE_FORBAND = new Set<Act>(['jakt', 'vargjakt', 'bjornjakt', 'forsvar', 'strid']);
// den som ska i strid eller på jakt tar en remsa i bältet (steg 9.5.16), när det ligger en där hen står (steg 11.1.77)
export function balteForband(s: State, p: Person, act: Act) { if (BALTE_FORBAND.has(act) && !p.forbandMed) iRackhall(p.x, p.y, () => { if (getable(s, p, 'remsa') >= 1) { takeMaterial(s, p, 'remsa', 1); p.forbandMed = 1; } }); }
export interface Val { poang?: number; /* det valda arbetets poäng, när raden väger flera saker själv (barnets hjälp, handarbetet på fritiden) */ fyller?: true; mal?: { x: number; y: number }; /* platsen, när raden inte sagt någon och omvägen till facklan vägdes (omvagVikt) */ fron?: true; viloPlats?: true; eldFor?: Act; skal?: Task['skal']; paus?: true; /* vilan är en paus när inget annat lockar, inte trötthet (steg 11.1.72) */ fordon?: number; dragdjur?: number; stanna?: boolean; hallsStill?: 1; act: Act; why: string; dur: number; arbete?: true; /* dur är arbetets tid, inte ett pass: den flitige blir klar fortare (rivalFlit, steg 16.3.320) */ pass?: number; spot?: { x: number; y: number }; ref?: number; tool?: string; site?: { x: number; y: number }; sok?: true | 'sten' | 'flinta'; hot?: 'rovare' | 'varg' | 'bjorn'; tandmat?: true; falt?: true; sno?: true; ho?: true; gava?: true; hamtar?: string; lon?: string; at?: number; brand?: Task['brand']; kalla?: number }
const set = (v: Val, act: Act, why: string) => { v.act = act; v.why = why; v.paus = undefined; v.skal = undefined; return true; };
const koa = (s: State, p: Person, v: Val, e: Erbjudande) => { const k = stallIKo(s, p, e); set(v, 'koaDisk', k.why); v.spot = k.spot; v.dur = k.dur; v.ref = k.ref; return true; }; // kunden går till disken (kassa.ts)
const kopa = (c: Ctx, k = c.kop) => { // affären eller grannen (kopbuffert.ts)
  if (!k) return false;
  if (k.kund) return koa(c.s, c.p, c.v, k.kund);
  set(c.v, 'bytHos', `Köper ${sakNamn(k.k!).toLowerCase()} av en granne`); c.v.spot = k.spot; c.v.dur = k.dur; c.v.ref = k.granne; c.v.tool = k.k; return true;
};
// skälet för nattens vila får platsen på slutet när den är vald: i huset eller vid elden (steg 13.10.22)
const viloSkal = (v: Val) => (v.viloPlats = true);
const paus = (v: Val, why: string) => { set(v, 'vila', why); v.paus = true; return true; }; // vilan när inget annat lockar (steg 11.1.72)
// den som hört om gänget och varnat; skyddet mot det som hotar (den som hjälper vårdar den som blöder först)
const varnatGang = (s: State, p: Person) => !!p.larm?.rovare?.varnat && vargLarm(s, p)?.vad === 'rovare';
// Faran går före allt annat, men inte före det som redan dödar (steg 16.3.531): den som törsten eller hungern tär på väger hotet, eller branden, mot
// den på Nöd, som den som blöder lite (torstVarre)
// Ger hotets rad i LARMHOT när det vägs på Nöd: gänget sedan hen varnat (steg B.29), och de andra hoten för den som det tär på
const hotVags = (s: State, p: Person) => { if (varnatGang(s, p)) return LARMHOT[vargLarm(s, p)!.vad]; const r = tarPa(p) ? LARMHOT[skyddMot(s, p) ?? ''] : undefined; return r?.varnar ? undefined : r; };
function slackaRad({ s, p, v }: Ctx) { const br = brandVal(s, p); if (!br) return false; set(v, br.act, br.why); v.spot = br.spot; v.dur = br.dur; v.tool = br.tool; v.ref = br.ref; return true; }
function skyddVal(s: State, p: Person, v: Val, sk: ReturnType<typeof vargSkydd> | ReturnType<typeof tornadoSkydd>) {
  if (!sk) return false;
  if (sk.act === ROLLACT.hjalpare) { const d = vardVal(s, p, false), q = d && living(s).find(x => x.id === d.ref); if (q && vardBehov(s, q, p)?.blod && varda(s, p, v, false)) return true; }
  set(v, sk.act, sk.why); v.spot = sk.spot; v.dur = sk.dur; v.hot = 'hot' in sk ? sk.hot : undefined; return true;
}

// Registret ARBETEN (steg 6.1.11, "Arbetsordningen" i designdokumentet): en rad per uppgift, i den ordning valet prövar dem.
// Valet går igenom registret uppifrån och tar den första rad som gäller nu (nar: dag, natt eller båda) och väljer något.
// Raderna står i nivåordning (se Niva; steg 16.3.89, vakten nivaFel), så att nivån styr var en rad prövas. Dagens pass (VAL.pass): på dagen kortas valets tid första gången en rad efter grundbehoven (över nivå 4) prövas. Nivå 6–9 på dagen är egna rader (steg 6.2.18): en rad per resurs under
// Försörjning, som vägs mot varandra med poäng, bygget under Tak, projekten och raderna på Förbättra, och Fritid sist.
// Man går sedan dit (steg.ts)
// villkoren för vädret (steg 6.1.12): ingen torkning eller bad i regn, inget fiske i storm
export type Vaderkrav = 'torrt' | 'lugnt';
function vaderTillater(s: State, krav?: Vaderkrav) {
  if (!krav) return true;
  const v = vaderNu(s);
  return krav === 'torrt' ? v.nb <= 0 : v.lage !== 'blast' && v.lage !== 'aska';
}
// byns behov räknas en gång i timmen, på jämna klockslag i spelet (timblocket i steg.ts), så att alla lägen väljer likadant
// (steg 6.1.12): hur många dygn maten och veden räcker, med tre decimaler som i sparfilen
// tändmaterialet (steg 12.1.39): så många som behövs för att bära hem det som fattas till elden, efter hur mycket en bybo
// bär i de fria händerna (bordPlats), som de andra materialen i förrådsmålen. Fattas en famn går en
function tandArbetare(s: State) {
  const fattas = tandSlag().reduce((a, k) => a + Math.max(0, tandBuffert(s, k) - amountOf(s, k)) * viktOf(k), 0);
  if (fattas <= 0) return 1;
  const folk = living(s), bar = folk.reduce((a, q) => a + bordPlats(s, q), 0) / Math.max(1, folk.length);
  return Math.max(1, Math.ceil(fattas / Math.max(1e-9, bar) - 1e-9));
}
export function arbetsTimme(s: State) {
  const mat = r3(foodDays(s)), ved = r3(woodDays(s)), n = living(s).length || 1;
  // arbetarna för varje rad (steg 6.1.13), minst en: efter arbetet (det som fattas ÷ vad en person hinner på ett pass), per
  // invånare eller efter platserna (bygget: en per BYGG.rutorPerByggare rutor som går att bygga; kolet: varje utbrunnen eld)
  // det som är på väg in i förrådet räknas med (steg 16.3.136): veden i stammarna som ligger i byn, så att färre går till veden när den bara ska huggas
  const matFattas = Math.max(0, buffert(s, 'mat') - mat - paVagDygn(s, 'mat')) * n, vedFattas = Math.max(0, buffert(s, 'ved') - ved - paVagDygn(s, 'ved')); // bufferten med ledarens påbud, som raderna frågar (aningen om en hård vinter är personens egen, i dag())
  // platserna på bygget följer husets storlek (steg B.74): en per BYGG.rutorPerByggare rutor som är kvar att bygga eller laga och
  // har sitt material framme eller kan få det ur förrådet; ett hus som byggs upp på en ny plats lagas inte (steg 9.4.6)
  const rutor = new Map<number, number>();
  for (const b of bitsOf(s)) {
    if (b.hus === undefined || !(b.b < 1 || b.c < BYGG.laga || klinas(b)) || husById(s, b.hus)?.flyttas !== undefined) continue;
    const item = bitItem(b);
    if (lacks(b) && item && amountOf(s, item) < 1) continue;
    rutor.set(b.hus, (rutor.get(b.hus) ?? 0) + 1);
  }
  let platser = 0;
  for (const n of rutor.values()) platser += Math.ceil(n / BYGG.rutorPerByggare);
  const kol = eldarOf(s).filter(e => (e.ash ?? 0) >= 1 && !e.lit && !emberOn(s, e)).length;
  const fler = 1 + PAB.hander * Math.max(0, pabud(s, 'vinter')); // påbudet Samla för vintern ger fler händer (steg 6.1.19)
  const arb: Record<ArbRad, number> = {
    mat: Math.max(1, Math.ceil(matFattas / VAL.matPass * fler)), ved: Math.max(1, Math.ceil(vedFattas / VAL.vedPass * fler)),
    bygga: Math.max(1, platser * (lagGaller(s, 'dagsverke') ? LAG.dagsverke : 1)), tand: tandArbetare(s), leta: Math.max(1, Math.ceil(n / VAL.letaPer)), kol: Math.max(1, kol),
    fron: Math.max(1, Math.ceil(vildBrist(s) * n / VAL.letaPer)), // de vilda fröna: efter hur mycket av det utsäde som växer vilt som fattas (steg 13.8.7)
  };
  // och materialens buffert och tak (forradsmal.ts, steg 6.2.14) och byns del av projektens värde (steg 6.2.21: hur mycket
  // byn saknar av varje projekt, frågat en gång i timmen i stället för av varje person i varje val)
  const mal = materialTimme(s), brist = bristAlla(s);
  // hur akut byn behöver arbete utöver maten och veden (steg 16.2.1): det mest behövda projektet, flintan och stenarna, fröna
  // och kolet (VAL.akutProjekt av ett tomt förråd), eller det mest akuta huset med väggar kvar att bygga eller laga
  const kb = materialBuffert(s, 'kol', mal.kol), kolB = kol > 0 && kb > 0 ? clamp(1 - amountOf(s, 'kol') / kb, 0, 1) : 0;
  let bygg = 0;
  for (const id of rutor.keys()) { const h = husById(s, id); if (h) bygg = Math.max(bygg, clamp(fnOf(h).akut?.(s).v ?? 0, 0, 1)); }
  const vantar = r3(FORRAD.behovTomt * Math.max(VAL.akutProjekt * Math.max(projektAkut(s, brist), letaMest(s)?.brist ?? 0, froBrist(s), kolB), bygg));
  // och vad de tekniker byn kan komma på i arbetet öppnar (steg 16.3.552)
  s.arbBehov = { arb, mal, brist, bv: s.byggV ?? 0, tv: tingV(s), vantar, tek: teknikVarden(s, brist) };
}
// raderna som har arbetare (steg 6.1.13). Maten är flera arbeten (samla, jaga, fiska, fältet) som delar på samma arbetare
type ArbRad = 'mat' | 'ved' | 'bygga' | 'tand' | 'leta' | 'kol' | 'fron';
const radOf = (t: Task): ArbRad | undefined => t.tandmat ? 'tand' : t.act === 'samla' && arTand(t.hamtar) ? undefined /* hö och grenar till ett bygge, ett projekt eller förrådet */ : t.fron ? 'fron' : t.sok ? 'leta' : t.act === 'bygga' ? 'bygga' : t.act === 'kol' ? 'kol' : ACTS[t.act]?.behov;
// räkneverket: hur många andra som gör raden just nu
function arbetarNu(s: State, p: Person, rad: ArbRad) {
  let n = 0;
  for (const q of living(s)) if (q !== p && q.task && radOf(q.task) === rad) n++;
  return n;
}
// har raden sina arbetare? Då väger den VAL.fullRad
const radFull = (s: State, p: Person, rad: ArbRad) => arbetarNu(s, p, rad) >= arbBehov(s).arb[rad];
const fullVikt = (s: State, p: Person, rad: ArbRad) => radFull(s, p, rad) ? VAL.fullRad : 1;
// en rad som väljs utan poäng (en chans eller en nödsak) tas med chansen fullRad när den har sina arbetare
const mjuk = (s: State, p: Person, rad: ArbRad) => !radFull(s, p, rad) || rnd(s, 'val', p) < VAL.fullRad;
const arbBehov = (s: State) => s.arbBehov!; // räknat av klockan (raden arbetsTimme i TAKTER) före valen; chooseTask och forbattraKandidater ser till att det finns
// nivåerna: 1 Fara, 2 Nöd och vård, 3 Tillfälle, 4 Grundbehov, 5 Rädda, 6 Försörjning, 7 Tak, 8 Förbättra, 9 Fritid
type Niva = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
// det valet vet om personen; farorna räknas första gången en rad frågar och gäller hela valet
interface Ctx { tj?: Tjanst | null; /* p:s arbete i ett företag (tjanst.ts), en gång per val */ tjc?: Ctx; /* det valet räknar för raderna åt företaget */ stall?: ReturnType<typeof stallaVal>; betj?: ReturnType<typeof betjanVal>; kop?: Kopval; kopV?: Kopval; kunder?: Record<string, Erbjudande | undefined>; s: State; p: Person; v: Val; a: number; lazy: number; light: boolean; f?: Faror; d?: Dag; forb?: boolean; fb?: Record<string, { sc: number; gor: () => void } | undefined>; rd?: Record<string, unknown>; bord?: { x: number; y: number } | null }
const faror = (c: Ctx) => c.f ??= dangers(c.s);
// Förbättra dämpas mjukt (steg 10.11.20): när hungern är en fara tas raderna på Förbättra och projekten med chansen VAL.projFara
// (en dragning per val), som bygget dämpas (byggDampning). Kylan dämpar inget (steg B.74): den som fryser värmer sig först genom
// prioriteringen, och de andra arbetar som vanligt
const slatterMin = (s: State, p: Person) => VINTER.slaMin / (freeTools(s, p, 'lie') > 0 ? LIE_FART : 1) / kunnaFart(s, p, 'slatter'); // lien slår tre gånger så fort (steg 12.2.6)
const slatterRad = ({ s, p, v }: Ctx, i = slaVal(s, p)) => { if (i === undefined) return false; const lie = freeTools(s, p, 'lie') > 0; projektVal(v, { act: 'slatter', text: lie ? 'Slår det höga gräset på ängen med lien.' : 'Slår det höga gräset på ängen med skäran.', min: slatterMin(s, p), tool: 'skara', spot: { x: i % W + 0.5, y: Math.floor(i / W) + 0.5 }, ref: i }, 'Gräset på slåtterängen står högt'); return true; };
// den som är skadad eller sjuk tar Förbättra mer sällan, efter hur svårt (kroppLust, steg 12.1.46): vilan väger tyngre än förbättringarna
const forbNu = (c: Ctx) => { const f = faror(c), ch = (f.svalt ? VAL.projFara : 1) * kroppLust(c.p, c.s.now); return ch >= 1 || (c.forb ??= rnd(c.s, 'val', c.p) < ch); };
// lat: hur mycket tidigare den lata tar grundbehoven
// fryser p (lazy = hur lat hen är)? Också vakten som fryser på sitt pass (vakt.ts, steg 15.1.42)
const kylGrans = (lazy: number) => KROPP.kallt + KROPP.latVarme * lazy;
const fryserLat = (p: Person, lazy: number) => p.warm < kylGrans(lazy);
const fryser = (c: Ctx) => fryserLat(c.p, c.lazy);
// trött p (lazy = hur lat hen är)? Under gränsen tar sömnen över (raden trott); också vakten vars ork inte räcker (steg 16.3.317)
const trottGrans = (lazy: number, light: boolean) => (light ? KROPP.trottDag : KROPP.trottNatt) + KROPP.latVila * lazy;
// hur utsövd kroppen är på natten (steg 16.1.140): det som är minst av orken (vilan) och sömnbehovet. Sömnen i FRITID och vakten frågar den
const utsovd = (p: Person) => Math.min(p.rest, p.somn);
// hur utsövd kroppen känner sig nu (steg 16.1.140): det minsta av orken och sömnbehovet. Kroppen har en klocka: sömnbehovet känns
// inte på kvällen och starkast sent på natten (kroppsklocka i tid.ts), så den utslitna somnar tidigt och den som bara varit
// vaken länge när natten är djup
const kannsUtsovd = (p: Person, now: number) => Math.min(p.rest, p.somn / Math.max(1e-9, kroppsklocka(now)));
// den vuxnes vikt för att gå och lägga sig: hur långt under VAL.nattVila det är
const sovVikt = (p: Person, now: number) => VAL.nattVilaVikt * Math.max(0, 1 - kannsUtsovd(p, now) / VAL.nattVila);
// den som vilar för kroppens skull (sjuk, skadad eller slut) sover på natten när hen är sömnig, och vilar annars
const vilaUt = ({ s, p, v, light }: Ctx, why: string) => !light && sovVikt(p, s.now) > 0 ? sovNatt(v, p, VAL.nattSomn, why) : set(v, 'vila', why);
const trottLat = (p: Person, lazy: number, light: boolean) => p.rest < trottGrans(lazy, light);
// den del av vägen från gränsen g upp till fullt som x ligger över (0 vid gränsen, där passet tar slut, och 1 när hen är full)
const overGrans = (x: number, g: number) => clamp((x - g) / Math.max(1e-9, 1 - g), 0, 1);
// räcker vaktens ork och värme för passet (vakt.ts, steg 15.1.42 och 16.3.317)? Lika lat som i valet (chooseTask)
vaktKrok.orkar = (s, p) => { const lazy = 1 - duty(s, p); return !fryserLat(p, lazy) && utsovd(p) >= trottGrans(lazy, isLight(s.now)); };
// ett grundbehov i poäng (steg 13.8.10): vikten gånger hur långt under gränsen man är, noll över gränsen
const grund = (vikt: number, x: number, grans: number) => x < grans ? vikt * nodUnder(x, grans) : 0;
// hungern i poäng: den som behöver äta (MAT.behover) och har mat att ta
const matPoang = (c: Ctx) => MAT.behover(c.s, c.p) && harMat(c.s, c.p) ? VAL.grundMat * nodUnder(c.p.hunger, KROPP.hungrig) : 0;
// den lediga platsen vid ett bord (ledigPlats), en gång per val, och hur mycket mer den väger än maten där den ligger
const bordNu = (c: Ctx) => c.bord === undefined ? (c.bord = ledigPlats(c.s, c.p) ?? null) ?? undefined : c.bord ?? undefined;
const bordVikt = (c: Ctx) => { const b = bordNu(c); if (!b) return 0; const d = Math.hypot(b.x - c.p.x, b.y - c.p.y); return d < VAL.bordNara ? 1 + VAL.bordLust * (1 - d / VAL.bordNara) : 0; };
// handlingen ur dagens rad för tändmaterialet (de med fältet tand i ACTS); ingen när det som fattas inte finns i närheten (steg 16.3.498)
const tandTur = (c: Ctx) => { const act = dag(c).rad.tand.act; return malStalle(c.s, c.p, { act, tandmat: true }) && act; };
// värmen (varme.ts): den som fryser tar det sätt att bli varm (registret VARMA) som gör hen varmast de närmaste timmarna, med
// vägen dit. Det som hämtas har sina arbetare (mjuk); går ett sätt inte prövas nästa
const varmeRad = (c: Ctx, why: string) => {
  const { s, p, v } = c;
  const h: VarmeGor = {
    v, why, satt: (act, w) => set(v, act, w), vidEld: f => ringVid(s, p, ACTS.varma.radie, eldXY(s, f)), iRum: rum => isarIRum(s, p, rum.tiles),
    mjuk: rad => mjuk(s, p, rad), tand: () => tandTur(c), arbeta: (act, w, leta) => arbeta(c, act, w, { leta }),
  };
  return varmeSatt(s, p).satt.some(x => x.gor(h));
};
// svalkan (varme.ts): den som är extremt varm tar det sätt att svalka sig (registret SVALKA) som gör hen minst varm de närmaste
// timmarna, med vägen dit
const svalkaRad = (c: Ctx, why: string) => {
  const { s, p, v } = c;
  const h: SvalkaGor = {
    v, why, satt: (act, w) => set(v, act, w), iRum: rum => isarIRum(s, p, rum.tiles), vila: (VAL.svalkaMin + rnd(s, 'val', p) * VAL.svalkaSpann) * MIN,
    bad: () => { const b = bathSpot(s); return b ? { spot: bryggSpot(s, p) ?? b, dur: (VAL.badPassMin + rnd(s, 'val', p) * VAL.badPassSpann) * MIN * VAL.pass } : undefined; },
  };
  return svalkaSatt(s, p).some(x => x.gor(h));
};
svalkaKrok.skugga = (s, p) => isLight(s.now) ? skuggaHar(s, p) : undefined;
svalkaKrok.bad = (s, _p) => isLight(s.now) && vaderTillater(s, 'torrt') ? bathSpot(s) : undefined;
svalkaKrok.badKyla = KROPP.badSvalka;
export interface Arbete {
  id: string; niva: Niva;
  nar?: 'dag' | 'natt'; // utan nar: både dag och natt
  ute?: true; // platsen ligger utanför byns område: raden gäller bara på dagen (steg 16.1.4)
  mat?: true | ((c: Ctx) => boolean); // raden ger något att äta (eller gör det nu): den som svälter utan mat att gå till väljer bland dem på Nöd (skaffaMat, steg 16.3.531)
  inne?: true; // arbetet görs inne i byn: på natten bara där platsen är ljus, ljusAt > 0 (steg 16.1.4)
  vader?: Vaderkrav; // torrt: inte i regn eller snöfall; lugnt: inte i blåst eller åska
  vila?: true; // vinner raden görs inget på nivån, och valet går vidare till nästa (fritidHellre)
  vager?: true; // raden väger själv omvägen till facklan i det den väljer mellan (leisure, steg 16.3.206)
  forb?: true; // Förbättra (steg 10.11.20): den som arbetar i dag, och dämpas när kylan eller hungern är en fara (forbNu)
  minAlder?: number; // bara den som är så här gammal; utan den gäller nivåns ålder (NIVA_ALDER)
  prova: (c: Ctx) => boolean | undefined; // true = raden valde något (v är ifyllt)
  // en rad med poäng (steg 6.2.18): raderna på samma nivå med poäng vägs mot varandra och den med högst poäng prövas.
  // 0 = raden gäller inte nu. full: raden har sina arbetare, och poängen blir VAL.fullRad gånger så stor; har alla rader
  // som gäller sina arbetare går man till nästa nivå
  poang?: (c: Ctx) => number; full?: (c: Ctx) => boolean;
  // poängen är också chansen att raden blir av (Rädda, steg 16.3.87): raderna prövas i poängens ordning, var och en med chansen
  // min(1, poängen), så att det som håller längre tas mer sällan
  chans?: true;
  // ett pass (vaktpasset): den som har börjat göra handlingen pass håller på med den tills raden inte längre väljer den,
  // och bara Fara och Nöd (nivå 1–2) går före (fliken Människan, Nattvakten)
  pass?: Act;
  // handlingen raden väljer, när den är en: en station vars eld redan brinner gör raden mer lockande (eldLockar, steg 16.3.132)
  act?: Act;
  // en samling p kallats till: skalan och fönstret, som poängen räknas ur (samling nedan) och som den som är mitt i ett arbete väger det mot (kallelse.ts, steg 16.3.499)
  samling?: { skala: () => number; fonster: (s: State, p: Person) => Fonster | undefined };
}
// ett Tillfälle i poäng (steg 16.3.86): radens fasta tal (VAL.tillJakt och de andra) är skalan, gånger det som står på spel
// och hur nära tidsfönstret stänger (fonsterVikt i tid.ts, som tillsynen vid milan). Inget fönster för p: raden gäller inte
const tillPoang = (c: Ctx, skala: number, fonster: (s: State, p: Person) => Fonster | undefined) => { const f = fonster(c.s, c.p); return f ? skala * fonsterVikt(c.s.now, f) : 0; };
const samling = (skala: () => number, fonster: (s: State, p: Person) => Fonster | undefined): Pick<Arbete, 'poang' | 'samling'> => ({ samling: { skala, fonster }, poang: c => tillPoang(c, skala(), fonster) });
// gästen som är framme hos p och väntar på att hen ska ha tid; fönstret är besöket
const gastSomVantar = (s: State, p: Person) => living(s).find(g => g.task?.vantarPa === p.id && g.task.until > s.now);
const gastFonster = (s: State, p: Person): Fonster | undefined => { const t = gastSomVantar(s, p)?.task; return t && { spel: 1, fran: t.valt ?? s.now, till: t.until }; };
// raderna på Förbättra med poäng (steg 10.2.3). Varje rad säger vad den skulle göra (kandidat: poängen och det som görs) eller
// inget. Kandidaten räknas en gång per val (Ctx.fb), så att poängen och valet blir samma sak. act: handlingen kandidaten gör,
// när raden vet den; en station vars eld redan brinner gör den mer lockande (eldLockar i stationseld.ts, steg 16.3.132)
type ForbKand = { sc: number; gor: () => void; act?: Act };
// inne och ute som på raderna i ARBETEN; natt: raden gäller också på natten (det som görs inne i byn, i ljuset)
interface ForbRad { id: string; fylla?: true; vila?: true; inne?: true; ute?: true; natt?: true; kand: (c: Ctx, d: Dag) => ForbKand | undefined }
const brus = (c: { s: State; p: Person }) => VAL.brusMin + rnd(c.s, 'val', c.p) * VAL.brusSpann;
export const FORBATTRA: readonly ForbRad[] = [
  // att pröva sig fram till en teknik: värdet växer med sedvanan och personens nyfikenhet (forsokChans), när byn har ett överskott
  { id: 'forsok', kand: (c, d) => {
    const ch = forsokChans(c.s, c.p, d.fd, d.wd); if (!(ch > 0)) return undefined;
    const fv = forsokVal(c.s, c.p); if (!fv) return undefined;
    return { sc: VAL.forbForsok * ch / TEKTAL.forsokChans * brus(c), gor: () => { set(c.v, 'forsok', `Byn har det den behöver. Prövar sig fram till ${TEK[fv.id].namn.toLowerCase()}.`); c.v.tool = fv.id; c.v.dur = fv.min * MIN; if (fv.spot) c.v.spot = fv.spot; } };
  } },
  // arbetet där en teknik kan komma: värt det tekniken ger byn, på samma skala som projekten och med p:s egna timmar dit i kostnaden
  // (teknikVarde, steg 16.3.552), och minst som att pröva sig fram (provaLust)
  { id: 'tekArbete', kand: c => {
    const { s, p } = c; // också när förråden är fulla: byn arbetar vidare mot nästa teknik (steg 10.2.4)
    const finns = (a: Act) => { const r = ACTS[a].resurs; return r ? kvarFor(s, p, r as Kind) : 1; }; // hur mycket av det arbetet hämtar hen tror ligger kvar (steg 16.3.539)
    const prova = VAL.forbForsok * provaLust(s, p);
    const ta = tekArbete(s, p, a => WORK.includes(a) && (ACTS[a].vid !== 'vatten' || vaderTillater(s, 'lugnt')), t => Math.max(prova, teknikVarde(s, p, t)));
    if (!ta) return undefined;
    // gånger hur mycket byn vill ha mer av materialet arbetet ger (steg 16.1.101, 16.3.483): ingen bär hem grenar långt över taket för
    // teknikens skull, men samlandet, jakten och fisket har hela värdet av det man kan lära sig, också när maten räcker länge
    // och gånger hur mycket som finns kvar att hämta: bland tömda snår finns lite att lära
    const g = ACTS[ta.act].ger, kvar = varansKvar(s, p, ta.act, g ? pavagMaterial(s, p, g).in : 0) * finns(ta.act);
    return { sc: VAL.forbTek * ta.v * kvar * brus(c), gor: () => arbeta(c, ta.act, `Byn har det den behöver. Kanske kommer ${han(p)} på ${ta.t.namn.toLowerCase()}`) };
  } },
  // varor att byta med handlaren (steg 10.5.13)
  { id: 'handelVara', kand: c => { const h = handlarVaraVal(c.s, c.p); if (!h) return undefined; return { sc: VAL.forbHandel * c.s.handelsMal!.kvar * brus(c), gor: () => h(c.v) }; } }, // vägd efter den del av silvret som är kvar att fylla
  // underhållet (steg 6.2.12): ett nytt i stället för ett slitet, samma projekt som när byn saknar redskapet (steg 6.2.17)
  { id: 'underhall', kand: c => {
    const ug = underhallGrupp(c.s, c.p), uu = ug && PROJEKT[ug].uppgift(c.s, c.p);
    if (!uu) return undefined;
    return { sc: VAL.forbProjekt * underhallVarde(c.s, ug, c.p, omtanke(c.s, c.p)) * brus(c), gor: () => projektVal(c.v, uu, 'Byn har det den behöver. Ett av byns redskap är slitet och ett nytt görs i tid') };
  } },
  // vården på en grav (steg 10.4.2): den som minns den döda, mest den som stod hen nära
  { id: 'gravvard', kand: c => { const g = gravvardVal(c.s, c.p); if (!g) return undefined; return { sc: GRAV.vard * g.w * brus(c), gor: () => projektVal(c.v, g.uppgift, 'Byn har det den behöver') }; } },
  // att samla till en resa (steg 11.5.10, resa.ts): resans väntade värde per dygn och resenär, lusten och ledens fara
  { id: 'samlaResa', kand: (c, d) => {
    if (c.a < ALDER.vuxen || !kanGa(c.p)) return undefined;
    const r = resaPlan(c.s, c.p, d.fd, d.wd); if (!r) return undefined;
    return { sc: r.sc * brus(c), gor: () => { const sl = samlaResa(c.s, c.p, r); set(c.v, 'resa', `Samlar till en resa till ${r.namn}`); if (sl?.ut) { c.v.spot = sl.ut.samla; c.v.dur = RESA.packTim * HOUR; c.v.ref = sl.id; } else c.v.dur = 0; } };
  } },
  // tatueringen (steg 10.7.5): lusten hos den som vill ha märket gånger hantverket hos den som gör det (tatVal)
  { id: 'tatuera', kand: c => { const d = tatVal(c.s, c.p); if (!d) return undefined; return { sc: VAL.forbTatu * d.sc * brus(c), gor: () => { projektVal(c.v, { act: 'tatuera', text: `Gör ett märke i huden på ${d.q.name} med bennålen.`, min: d.dur / MIN, tool: 'nal', spot: { x: d.q.x, y: d.q.y }, ref: d.q.id }, `${d.q.name} vill minnas att ${han(d.q)} ${TATUERINGAR[d.m].text}`); } }; } },
  // färgbadet (steg 13.3.2, farg.ts): smaken, anseendet och värdet färgen ger plagget, minus maten i växterna (fargVal)
  // tjäran (steg 13.5.1, tjara.ts): det sparade värdet mot tjärans
  { id: 'tjara', kand: c => { const d = tjaraVal(c.s, c.p); if (!d) return undefined; return { sc: VAL.forbTjara * d.sc * brus(c), gor: () => projektVal(c.v, tjaraUppgift(d), 'Byn har det den behöver') }; } },
  // städningen (steg 14.1.2, stada.ts): finheten smutsen tar och äcklet, efter hur mycket rummet angår en
  { id: 'stada', kand: c => { const d = stadaVal(c.s, c.p); if (!d) return undefined; return { sc: VAL.forbStada * d.sc * brus(c), gor: () => projektVal(c.v, stadaUppgift(d, c.s, c.p), 'Golvet är smutsigt') }; } },
  { id: 'farga', kand: c => { const d = fargVal(c.s, c.p); if (!d) return undefined; return { act: 'farga', sc: VAL.forbFarg * d.sc * brus(c), gor: () => { projektVal(c.v, { act: 'farga', text: `Badar ${d.t.t ? tingNamn(d.t.t).toLowerCase() : d.t.baner ? 'byns baner' : 'mattan'} i ${FARGER[d.bad].namn.toLowerCase()} färg vid örtköket.`, min: FARG.min, tool: fargTool(d.bad, !!d.t.matta, !!d.t.baner), ref: d.t.id }, 'Byn har det den behöver'); } }; } },
  // bryggningen, ullen, hamlingen, staketet och fågelskrämman (steg 13.8.7) vägs med poäng mot de andra raderna på Förbättra
  { id: 'brygga', inne: true, natt: true, kand: c => { if (c.a < ALDER.vuxen) return undefined; const { s, p, v } = c; const b = bryggVal(s, p); if (!b) return undefined; return { act: b.act, sc: VAL.forbBrygga * bryggBrist(s, b, p) * brus(c), gor: () => { if (b.at !== undefined) v.at = b.at; projektVal(v, { act: b.act, text: b.act === 'tappa' ? (b.v === 'sprit' ? 'Häller upp spriten ur brännpannan i en lerkruka.' : 'Silar satsen och häller upp den i lerkrukor.') : b.act === 'branna' ? 'Häller vin eller öl i brännpannan och eldar under den.' : b.act === 'malta' ? 'Blöter korn och hänger upp det på torkställningen till malt.' : BRYGD[b.v].gor, min: b.act === 'tappa' ? BRYGG.tappMin : b.act === 'branna' ? BRYGG.brannMin : b.act === 'malta' ? BRYGG.maltMin : BRYGG.prepMin, spot: vidStation(b.kar), ref: b.kar.id }, b.act === 'tappa' ? 'Satsen i bryggkaret har jäst klart' : b.at !== undefined ? 'Kunderna vill ha mer att dricka' : 'Byn vill ha mer att dricka'); } }; } }, // steg 9.6.12–9.6.13
  { id: 'hamla', kand: c => { const { s, p, v } = c; const i = hamlaVal(s, p); if (i === undefined) return undefined; const ny = !hamlatPa(s, i); return { sc: VAL.forbDjur * brus(c), gor: () => { projektVal(v, { act: 'hamla', text: ny ? 'Kapar grenarna på en björk, så att den skjuter nya skott med löv åt djuren.' : 'Skär skotten med lövet på den hamlade björken till lövkärvar.', min: VINTER.hamlaMin / kunnaFart(s, p, 'hamla'), spot: { x: i % W + 0.5, y: Math.floor(i / W) + 1.2 }, ref: i }, ny ? 'Höet räcker inte åt djuren' : 'Den hamlade björken har nya skott'); } }; } }, // lövtäkten (steg 9.8.16)
  { id: 'staket', kand: c => { if (c.a < ALDER.vuxen) return undefined; const { s, p, v } = c; const st = staketVal(s, p, f => staketVarde(s, f)); if (!st || !enTillDar(s, 'staket', p, t => t.ref === st.i, st.i)) return undefined; /* två kan hjälpas åt (steg 10.11.8) */ return { sc: VAL.forbProjekt * st.v * brus(c), gor: () => { projektVal(v, { act: 'staket', text: 'Sätter staket runt fältet, så att hararna inte kommer åt grödan.', min: STAKET.min / kunnaFart(s, p, 'staket'), spot: { x: st.i % W + 0.5, y: Math.floor(st.i / W) + 0.5 }, ref: st.i }, 'Fältet saknar staket'); } }; } }, // steg 9.7.10
  { id: 'skramma', kand: c => { if (c.a < ALDER.vuxen) return undefined; const { s, p, v } = c; const f = skrammaVal(s, p); if (!f || !enTill(s, 'skramma', p)) return undefined; return { sc: VAL.forbFalt * brus(c), gor: () => { projektVal(v, { act: 'skramma', text: 'Sätter upp en fågelskrämma av grenar och hö på fältet.', min: RECEPT.fagelskramma.min / kunnaFart(s, p, 'skramma'), spot: { x: f.x + 0.5, y: f.y + 0.5 }, ref: f.id }, 'Fåglarna tar fröna på fältet'); } }; } }, // steg 9.7.11
  { id: 'lara', kand: c => { const lv = laraVal(c.s, c.p); if (!lv) return undefined; return { sc: VAL.forbLara * brus(c), gor: () => { set(c.v, 'lara', `Byn har det den behöver. Går i lära hos ${lv.m.name}.`); c.v.spot = lv.spot; c.v.dur = lv.min * MIN; } }; } },
  // det som förut prövades före de vägda raderna (steg 16.3.88, Förbättra är aldrig tom): var och en väger det den ger
  // kolmilan och de andra bränningarna som brunnit klart töms: det de ger, efter vad byn vill ha mer av det (materialKvar)
  { id: 'kolmila', ute: true, kand: c => {
    const { s, v } = c; if (c.a < ALDER.vuxen) return undefined;
    // det den ger, eller värdet av att få bort stationen när den står i vägen för något (flyttArv, steg 16.3.450)
    let t: ReturnType<typeof attTomma>, ger = 0;
    for (const x of attTommas(s)) { const g = Object.keys(tommaGer(x)).reduce((m, k) => Math.max(m, arMaterial(k) ? materialKvar(s, c.p, k) : 1), flyttArv(x)); if (!t || g > ger) { t = x; ger = g; } }
    if (!t) return undefined;
    return { sc: VAL.forbKol * ger * brus(c), gor: () => projektVal(v, branningUppgift(s, t), 'Kolmilan har brunnit klart') };
  } },
  // en växt i en ledig kruka (steg 10.10.11): örten efter byns brist på den, blomman efter lusten till pynt (krukPoang)
  { id: 'ortSatta', ute: true, kand: c => { const { s, p, v } = c; const o = ortSattaVal(s, p); if (!o) return undefined; return { sc: VAL.forbOrt * krukPoang(s, p, o.g) * brus(c), gor: () => projektVal(v, { act: 'ortSatta', text: 'Sätter en växt i sin lediga lerkruka.', min: ORTKRUKA.sattMin / kunnaFart(s, p, 'ortSatta'), spot: { x: o.t.x! + 0.5, y: o.t.y! + 0.5 }, ref: o.t.id }, 'En kruka står tom') }; } },
  // krukan bärs hem som pynt (steg 10.11.17): lusten till pynt i rummet där man sover (pyntLust)
  { id: 'krukaHem', inne: true, natt: true, kand: c => { const { s, p, v } = c; const k = krukaHemVal(s, p); if (!k) return undefined; return { sc: VAL.forbPynt * pyntLust(s, p) * brus(c), gor: () => projektVal(v, { act: 'krukaHem', text: 'Bär sin lerkruka till rummet där hen sover.', min: KRUKA.upp, spot: k.at, ref: k.t.id }, 'Krukan står inte hemma') }; } },
  // den torra lerkrukan bärs till elden och bränns där (steg 16.3.294), när den inte är sista ledet i ett projekt byn saknar (sista i projekt.ts, steg 16.3.496): hur mycket byn saknar av sakens grupp, eller av slaget när ett arbete väntar på det (krukaBrannBrist)
  { id: 'krukaBranna', kand: c => { const { s, p, v } = c; const k = krukaBrannaVal(s, p); if (!k) return undefined; return { sc: VAL.forbKol * krukaBrannBrist(s, k.t, p) * brus(c), gor: () => projektVal(v, krukaBrannUppgift(k.t), 'Krukan är torr och ska brännas') }; } },
  // resterna bärs till sophögen (steg 9.7.5): poängen ur smutsen, hur mycket som ligger i byn mot REST.full
  { id: 'sopor', inne: true, natt: true, kand: c => {
    const { s, p, v } = c; if (c.a < ALDER.vuxen) return undefined;
    const n = resterOver(s); if (n < REST.min || resterFor(s, p) < 1 || !enTill(s, 'sopor', p)) return undefined;
    const ko = komposten(s), h = ko ? { x: ko.x, y: ko.y } : sophog(s);
    return { sc: VAL.forbSopor * Math.min(1, n / REST.full) * brus(c), gor: () => projektVal(v, { act: 'sopor', text: ko ? 'Bär resterna från slakten och skörden till komposten.' : 'Bär resterna från slakten och skörden till sophögen.', min: REST.tur, spot: { x: h.x + 0.5, y: h.y + 0.5 } }, 'Resterna ligger och skräpar i byn') };
  } },
  // brödet (steg 9.6.23): hur mycket som fattas av bröden byn vill ha (brodBrist)
  { id: 'baka', inne: true, natt: true, kand: c => { const { s, p, v } = c; if (!(c.a >= ALDER.grillar && kanBaka(s, p))) return undefined; const t = SIM_bakugn(s)!; return { act: 'baka', sc: VAL.forbBaka * brodBrist(s) * brus(c), gor: () => projektVal(v, { act: 'baka', text: forstaDel('baka').text, min: forstaDel('baka').min, spot: vidStation(t), ref: t.id }, 'Byn behöver bröd') }; } },
  // slåttern när inget går förlorat än (steg 10.11.21): höet efter vad byn vill ha mer av det, och en slagen ruta efter hur mycket hö den ger (turVarde)
  { id: 'slatterForb', ute: true, kand: c => { const i = slaVal(c.s, c.p); if (i === undefined) return undefined; return { sc: turVarde(VAL.forbHo * materialKvar(c.s, c.p, 'torrgras'), { ger: VINTER.ho, kostar: platsTid(slatterMin(c.s, c.p) / 60) }, helTur(c, { act: 'samla', hamtar: 'torrgras' })) * brus(c), gor: () => { slatterRad(c, i); } }; } },
  // förråden mot taket: behovet över bufferten (dag: wBy och wWood sjunker mot taket) delat med det en full tur kostar (turKostnad);
  // maten kan komma av olika arbeten, och där gäller behovet en full samlartur (turVarde, steg 16.3.679)
  { id: 'fyllaMat', fylla: true, kand: (c, d) => {
    const act = ACTS[d.best].behov === 'mat' ? d.best : d.rad.mat.act, M = FORRADSMAL.mat;
    // mot taket räknas också maten som inte håller (foodDaysAll), per jag (jagRum): så räknar taket, medan bufferten bara räknar det som håller
    const b = buffert(c.s, 'mat'), tak = lyxtak(c.s, 'mat'), alla = tak - jagRum(c.s, 'mat', vemsTur(c.s, c.p)) + pavagDygn(c.s, c.p, 'mat'), w = alla > b ? Math.min(d.wFood, mjuktTak(alla, b, tak, M.min, M.minMatt)) : d.wFood; // matens vikt (steg 15.1.211)
    return { sc: turVarde(w, helTur(c, { act }), helTur(c, { act: 'samla' })) * turVikt(c, { act }) * brus(c), gor: () => arbeta(c, act, `Mer mat till förrådet, som räcker ${rackerTid(d.fd)}`, { fyller: true }) };
  } },
  { id: 'fyllaVed', fylla: true, kand: (c, d) => {
    const act = ACTS[d.best].behov === 'ved' ? d.best : d.rad.ved.act;
    // en fälld stam som ligger kvar är ett påbörjat arbete: fällningen är gjord, så veden kostar mindre (vedTimmar i skog.ts)
    return { sc: vardePerKostnad(d.wWood, turKostnad(c, { act })) * turVikt(c, { act }) * brus(c), gor: () => arbeta(c, act, `Mer ved till förrådet, som räcker ${rackerTid(d.wd)}`, { fyller: true }) };
  } },
  // fritiden (steg 10.2.4): vinner den gör man inget av detta, utan valet går vidare till fritiden
  { id: 'fritidHellre', vila: true, kand: c => ({ sc: VAL.forbFritid * brus(c), gor: () => undefined }) },
  // tändmaterialet (raderna med fältet tand, steg 16.3.124: grenarna och höet, i förrådsmålens ordning) mot sitt tak; det andra
  // har på väg in räknas med, så att inte flera fyller över taket samtidigt (pavagMaterial)
  ...MATERIAL_LIST.filter(k => arTand(k)).map(k => ({ id: 'fylla_' + k, fylla: true as const, kand: (c: Ctx): ForbKand | undefined => {
    const { s, p } = c, pavag = pavagMaterial(s, p, k).in;
    // samma kurva som maten och veden (steg 13.8.4): fullt upp till bufferten, sedan ner mot vedens MinMatt vid taket och vidare mot noll
    // det som också är en resurs (grenarna brinner) vägs över sin egen buffert också efter resursens mjuka tak
    const r = ocksaResurs(s, p, k), j = r && jagVikt(s, p, r, FORRADSMAL[r].nu(s), 0);
    const kvar = materialKvar(s, p, k, pavag) * (j ? resursKvar(r!, j.harBy, j.malBy, j.takBy) : 1);
    if (!tandStalle(s, p, [k])) return undefined; // inget att hämta i närheten
    return { sc: vardePerKostnad(VAL.forbFylla * kvar, turKostnad(c, { act: 'samla', hamtar: k })) * turVikt(c, { act: 'samla', hamtar: k }) * brus(c), gor: () => arbeta(c, 'samla', `Mer ${sakNamn(k).toLowerCase()} till förrådet`, { hamtar: k, fyller: true }) };
  } })),
];
// raderna på Förbättra för en person, med poängen och det som görs (för scenarierna; valet går genom ARBETEN)
// En fråga: är timmens behov inte räknade än, räknas de för svaret och sparas inte i byn (steg 16.3.492)
export function forbattraKandidater(s: State, p: Person): { id: string; sc: number; gor: () => Val }[] {
  if (!s.arbBehov) { arbetsTimme(s); try { return forbattraKandidater(s, p); } finally { s.arbBehov = undefined; } }
  const v: Val = { act: 'vila', why: '', dur: 0 }, c: Ctx = { s, p, v, a: ageOf(p, s.now), lazy: 0, light: isLight(s.now) };
  return FORBATTRA.flatMap(f => { const k = forbKandidat(c, f); return k ? [{ id: f.id, sc: k.sc, gor: () => { k.gor(); return v; } }] : []; });
}
function forbKandidat(c: Ctx, f: ForbRad) {
  const m = c.fb ??= {};
  if (!(f.id in m)) { const k = f.kand(c, dag(c)); m[f.id] = k?.act ? { ...k, sc: k.sc * eldLockar(c.s, k.act) } : k; }
  return m[f.id];
}
// törsten som nöd: från TORST.farligt för alla. Den som ligger sjuk, är svag eller är ett litet barn sover annars förbi sitt
// grundbehov (nivå 4), så för dem börjar den redan där man blir törstig, som hungern, och lusten växer med törsten (steg 13.10.13)
const torstNod = ({ s, p, a, lazy }: Ctx) => tortarFarligt(p) ? VAL.nodTorst * nodUnder(p.torst, TORST.farligt) * narDoden(p, p.torst)
  : torstig(p, lazy) && (a < ALDER.smabarn || ligger(p, s.now) || halsa(p) < KROPP.svag) ? VAL.nodTorst * (TORST.torstig + TORST.lat * lazy - p.torst) / (TORST.torstig + TORST.lat * lazy - TORST.farligt) : 0;
const nodUnder = (x: number, grans: number) => 1 + clamp(1 - x / grans, 0, 1); // 1 vid gränsen, 2 vid noll (steg 13.8.9)
// hungern som nöd, för den som är mycket hungrig (raden hungrig)
const hungerNod = (p: Person) => VAL.nodSvalt * nodUnder(p.hunger, KROPP.hungrig * VARDRATT.snal) * narDoden(p, p.hunger);
// den som hungern tär på och som inte har någon mat att gå till skaffar den på samma rad (steg 16.3.531), så att den vägs mot hotet som maten i förrådet:
// raderna som ger mat (fältet mat i ARBETEN, också maten som ligger ute, den mogna grödan och honungen, steg 16.3.653) med sina egna villkor, det som kan räddas hemma först och sedan det som är värt mest. En rad utan poäng (den late, dag.works) prövas sist, och
// Försörjningen är de vuxnas, som där (raden barn)
function skaffaMat(c: Ctx) {
  const { s, p, v, a, light } = c, nar = light ? 'dag' : 'natt';
  if (p.hunger > 0) return false;
  const rader = ARBETEN.filter(r => (typeof r.mat === 'function' ? r.mat(c) : r.mat) && radGaller(s, r, a, nar) && (r.niva < 6 || a >= ALDER.vuxen)).map(r => ({ r, sc: r.poang?.(c) ?? 0 })).sort((x, y) => x.r.niva - y.r.niva || y.sc - x.sc);
  for (const { r } of rader) { const v0 = { ...v }; if (r.prova(c) && !gorsInte(c, r)) return true; aterVal(s, v, v0); }
  return false;
}
// ett farligt behov (steg 15.1.4): törsten, hungern eller kylan vid de gränser där nödraderna tar över. Det avbryter ett långt
// arbete eller ett vaktpass som toan gör (taskStep i steg.ts), och den som valde sin uppgift med behovet redan farligt har
// räknat med det i poängen och avbryts inte igen. Toan är ett av dem (steg 15.1.181): uppgiften minns vilka behov som var
// farliga när den valdes (Task.nod), och bara ett nytt farligt behov, eller ett som gått över, avbryter den
// var man är, i ord: i huset, vid elden när en eld brinner nära, annars i mörkret eller ute (steg 15.1.5)
export const platsOrd = (s: State, x: number, y: number) => roomAt(s, x, y) ? 'i huset' : brinnerNara(s, x, y, VAL.eldNara) ? 'vid elden' : isLight(s.now) ? 'ute' : 'i mörkret';
export const eldOrd = (s: State, why: string, x: number, y: number) => why.replace(' vid elden', ' ' + platsOrd(s, x, y));
// de farliga behoven som bitar (steg 15.1.181): törsten 1, hungern 2, kylan 4 och toan 8, när nöden avbryter det man gör
export const farligaBehov = (p: Person) => (tortarFarligt(p) ? 1 : 0) | (p.hunger < KROPP.hungrig * VARDRATT.snal ? 2 : 0) | (p.warm < KROPP.farligt ? 4 : 0) | (p.toa < KROPP.toaAvbryt ? 8 : 0);
export const farligtBehov = (p: Person) => (farligaBehov(p) & 7) !== 0;
// det som är moget att ta (örten, honungen, mjölken, ullen) vägs på ett sätt (steg 16.3.165): VAL.mognaVikt gånger behovet av
// det raden ger, för maten matens behov (dag(c).wFood, som Försörjningens mat) och för sakerna behovet i BRUK (behovAv). Mat är
// det som har en rad i matens register eller är en vätska som mättar (fältet mat i VATSKOR). I arbetet åt ett företag är det värt det
// som fattas ägaren av allt handlingen ger (ks), som något man själv saknar (DELA.saknar, steg 16.3.447)
const arNaring = (k: string) => isFood(k) || ar_vatska(k) && !!(VATSKOR[k] as VatskaDef).dryck?.mat;
const mogen = (c: Ctx, k: string, ks: readonly string[] = [k]) => { const at = arbetarAt(c.p); return VAL.mognaVikt * (at !== undefined ? DELA.saknar * foretagBrist(c.s, at, ks) : arNaring(k) ? dag(c).wFood : behovAv(c.s, c.p, k)); };
// det p tar av djuren och kuporna på raden skord (DJURSKORD i boskap.ts, steg 16.3.447) och vad det är värt: vad = det val väljer, och
// k = det hen själv behöver av det raden ger. Den som har en egen affär väger också det som fattas där (iEget), och är det mer värt tar
// hen av sina egna djur, eftersom byns ger ull åt byn
function skordNu<T>(c: Ctx, skord: Djurskord, k: string, val: (s: State, p: Person) => T | undefined): { vad?: T; sc: number } {
  const ks = Object.keys(skord.ger()), vag = () => { const vad = val(c.s, c.p); return { vad, sc: vad ? mogen(c, k, ks) : 0 }; }, nu = vag();
  if (arbetarAt(c.p) !== undefined || !c.s.foretag?.length) return nu;
  const affar = iEget(c.p, vag);
  return affar.sc > nu.sc ? affar : nu;
}
// fångsten i fällan (fisken, haren i snaran) är mat som redan finns: VAL.mognaVikt och dessutom som maten (steg 15.1.183)
const mognaMat = (c: Ctx) => { const d = dag(c); return VAL.mognaVikt + d.wFood * d.rad.mat.sc; };
// ---------- arbetet i ett företag (steg 16.3.239, tjanst.ts) ----------
// den anställning i ett företag som har raden id bland sina arbeten (arbeten i VERKSAMHETER)
const tjanstFor = (c: Ctx, id: string) => { if (c.tj === undefined) c.tj = tjanstKrok.av(c.s, c.p) ?? null; return c.tj?.arbeten.includes(id) ? c.tj : undefined; };
// raderna åt företaget räknar sitt för sig (disken, varorna och Förbättra), med samma dag och faror
// (hens eget: bygget och behoven räknas med det hen själv får ta, inte med ägarens material)
const tjanstCtx = (c: Ctx) => c.tjc ??= (iTjanst(c.p, undefined, () => dag(c)), { ...c, stall: undefined, betj: undefined, fb: undefined, rd: undefined });
// uppgiften görs åt ägaren: materialet är hens, och det som görs eller bärs hem blir hens
const atAgaren = (v: Val, tj: Tjanst) => { v.at = tj.ag; if (!v.why.includes(tj.namn)) v.why = `Arbetar i ${tj.namn}. ${v.why}`; return true; };
// vikten för det som fattas av ägarens varor i behovet B (maten eller veden), som bufferten i jagVikt: FORRAD.behovTomt när allt fattas
const varuVikt = (s: State, ag: number, B: typeof MAT) => { if (!s.foretag?.length) return 0; const b = varuBrist(s, ag, B.slag, q => B.per?.[q] ?? 1), m = FORRADSMAL[B.id as Resurs].min; return b > 0 ? m + b * (FORRAD.behovTomt - m) : 0; };
// vikten på raderna egenMat och egenVed: det egna behovet eller det som fattas av varorna, det största (samma sak fyller båda), gånger
// den del som blir ens egen. I arbetet åt ett företag bara varorna (steg 16.3.440)
const egetBehov = (c: Ctx, B: typeof MAT, eget: number) => { const salj = varuVikt(c.s, agareFor(c.p), B), e = tjanstNu(c.p) ? 0 : eget; return { vikt: Math.max(salj, e) * egenDel(c.s, c.p), salj: salj > e }; };
// skyddar p sig redan mot det hot som valet tar före branden (raden skydd)? Då avbryter elden inte (soker i brand.ts): hen hade valt samma
// sak igen, om och om igen. Den som sover eller arbetar avbryts som annars och väljer sedan. Detsamma gäller den som törsten eller hungern tär på och
// som redan gör det som väger mer än branden på Nöd (raden brandNod)
brandKrok.skyddForst = (s, p) => { const t = p.task; return !!t && (!!t.hot && !hotVags(s, p) && skyddMot(s, p) === t.hot || tarPa(p) && !!t.fore && (t.poang ?? 0) >= VAL.nodHot * brandNara(s, p) && brandNara(s, p) > 0); };
export const ARBETEN: readonly Arbete[] = [
  // 1 Fara: vargar är nära (steg 3.7.15), en tornado kommer (steg 3.8.4), det brinner (steg 3.8.5) eller vattnet stiger (steg 3.8.7)
  // den som brinner släcker sig själv först, och de som står nära hjälper hen före allt annat (steg 6.4.16)
  { id: 'brinner', niva: 1, prova: ({ s, p, v }) => { const m = slackaSigVal(s, p); if (!m) return false; set(v, m.act, m.why); v.skal = m.skal; v.spot = m.spot; v.dur = m.dur; v.ref = m.ref; return true; } },
  // sedan den som blir anfallen (steg 13.8.9): striden tar hand om den som slåss, och från ett uppretat bo flyr den som kan gå (steg 10.10.27, bin.ts)
  { id: 'binFly', niva: 1, prova: ({ s, p, v }) => { const b = retatNara(s, p.x, p.y); if (!b || !kanGa(p)) return false; set(v, 'flyBin', 'Bina sticker, springer undan'); v.spot = flyFranBin(s, p, b); v.dur = MIN; return true; } },
  // sedan den som blöder: hen trycker på sitt sår före alla andra faror, eftersom ett sår som blöder dödar fort (steg 13.8.9; Själv eller andra).
  // Dödar något annat hen lider av före såret (LIVSFARA i dodtid.ts) vägs såret mot det på nivå 2, i raden vardaSig (steg 16.3.549)
  { id: 'blodar', niva: 1, prova: ({ s, p, v }) => !p.svimmat && !!vardBehov(s, p, p)?.blod && sarForst(s, p) && varda(s, p, v, true) },
  // larmet rymning (steg 11.12.5, fangelse.ts): den som hört det och är modig nog går till fängelsets dörr
  { id: 'hjalpBrinnande', niva: 1, prova: ({ s, p, v }) => { const m = hjalpaVal(s, p); if (!m) return false; set(v, m.act, m.why); v.spot = m.spot; v.dur = m.dur; v.ref = m.ref; return true; } },
  // den som blöder trycker på sitt sår också när faran pågår (utom när något annat dödar hen före såret, steg 16.3.549), och hjälparna bakom kämparna vårdar den som blöder (steg 9.9.4):
  // förut stod alla kvar i försvaret medan de sårade förblödde på en halvtimme
  { id: 'stoppa', niva: 1, prova: ({ s, p, v, a }) => { if (a < ALDER.vuxen) return false; const d = stoppaVal(s, p); if (!d) return false; set(v, 'stoppa', d.why); v.spot = d.spot; v.ref = d.ref; v.dur = FANG.stoppMin * MIN; return true; } },
  { id: 'rusta', niva: 1, prova: ({ s, p, v }) => { const r = rustaVal(s, p); if (!r) return false; v.spot = r.spot; v.ref = r.ref; v.dur = 2 * MIN; return set(v, 'rusta', r.why); } }, // byta om inför strid (steg 8.7.8): hör till Försvara byn under Fara (steg 13.8.2)
  // den som vet om ett gäng varnar först, och gör sig sedan redo under Nöden (steg B.29, raden redo)
  { id: 'skydd', niva: 1, prova: ({ s, p, v }) => hotVags(s, p) ? skyddVal(s, p, v, tornadoSkydd(s, p)) : skyddVal(s, p, v, vargSkydd(s, p) ?? tornadoSkydd(s, p)) },
  { id: 'brand', niva: 1, prova: c => !tarPa(c.p) && slackaRad(c) },
  // de vuxna som orkar bär undan maten från lagerplatserna vattnet kan nå, också på natten (flod.ts)
  { id: 'flod', niva: 1, prova: ({ s, p, v, a }) => {
    const fl = !s.flodHot || a < ALDER.vuxen || isSick(p, s.now) || !kanGa(p) ? undefined : flodUndan(s);
    if (!fl) return false;
    set(v, 'bara', fl.why); v.skal = 'flod'; v.spot = fl; v.dur = VAL.baraTim * HOUR; count(s, 'flod undan'); return true;
  } },
  // 2 Nöd och vård (sjuk, svag, fryser farligt, måste på toa genast)
  // den som vet om ett gäng gör sig redo (steg B.29): hotet väger efter hur nära gänget är och hur starkt
  // det är mot dem som står med hen (fara i LARMHOT), så att bara det som är värre går före. Vargen och björnen vägs här för den som törsten eller hungern tär på (hotVags)
  { id: 'redo', niva: 2, poang: ({ s, p }) => VAL.nodHot * (hotVags(s, p)?.fara(s, p) ?? 0), prova: ({ s, p, v }) => skyddVal(s, p, v, vargSkydd(s, p)) },
  { id: 'brandNod', niva: 2, poang: ({ s, p }) => tarPa(p) ? VAL.nodHot * brandNara(s, p) : 0, prova: slackaRad }, // branden för den som törsten eller hungern tär på (steg 16.3.531)
  // den som ser ett slagsmål går emellan eller går undan (steg 10.1.4, narStridVal i kartstrid.ts)
  { id: 'slagsmal', niva: 2, poang: ({ s, p }) => narStridVal(s, p) ? VAL.nodStrid : 0, prova: ({ s, p, v }) => { const d = narStridVal(s, p); if (!d) return false; set(v, d.act, d.why); v.spot = d.spot; v.dur = d.dur; v.ref = d.ref; return true; } },
  // den som är mycket hungrig (under det man äter av även när maten ska räcka, VARDRATT.snal) går till maten före vilan, och
  // det lilla barnet och den som ligger sjuk eller svag går dit så fort hen är hungrig och kan gå (steg 11.1.77)
  // den som är extremt kall värmer sig (varmeRad, varme.ts), också det lilla barnet, den sjuka och den svaga
  { id: 'fryserFarligt', niva: 2, poang: ({ p }) => p.warm < KROPP.farligt ? VAL.nodKyla * nodUnder(p.warm, KROPP.farligt) : 0, prova: c => c.p.warm < KROPP.farligt && varmeRad(c, 'Fryser farligt') },
  // den som är extremt varm svalkar sig (svalkaRad, SVALKA i varme.ts): i skuggan, i ett hus, i vattnet eller genom att ta av
  // sig ett varmt plagg, det som hjälper mest med vägen dit. Den som bara är för varm arbetar som vanligt (steg 2.10.20)
  { id: 'svalka', niva: 2, poang: ({ p }) => p.warm >= KROPP.extremVarm ? VAL.nodVarme * (1 + clamp((p.warm - KROPP.extremVarm) / VAL.nodVarmeSpann, 0, 1)) : 0, prova: c => {
    const { s, p, v } = c;
    // extremt varm av branden: bort från den, inte in under träd som kan brinna (steg 9.2.135)
    if (p.warm >= KROPP.extremVarm && brandHetta(s, p.x, p.y) > 0) { const bu = brandUndan(s, p); if (bu) { v.spot = bu.spot; v.dur = bu.dur; return set(v, bu.act, 'Är för varm av branden och går undan'); } }
    return p.warm >= KROPP.extremVarm && svalkaRad(c, 'Är för varm');
  } },
  { id: 'vardaSig', niva: 2, poang: ({ s, p }) => VAL.nodSar * (1 - forbandHot(s, p)), prova: ({ s, p, v }) => varda(s, p, v, true) }, // sina egna sår: trycka på, lägga förband och rengöra (steg 2.5.2)
  { id: 'toaGenast', niva: 2, minAlder: ALDER.smabarn, poang: ({ p }) => p.toa < KROPP.toaGenast ? VAL.nodToa * nodUnder(p.toa, KROPP.toaGenast) : 0, prova: ({ s, p, v }) => p.toa < KROPP.toaGenast && toaVal(s, p, v, 'Måste gå på toa genast') },
  { id: 'torstFarligt', niva: 2, poang: c => torstNod(c), prova: c => torstNod(c) > 0 && kanGa(c.p) && dricka(c.s, c.p, c.v) },
  { id: 'hungrig', niva: 2, poang: ({ p }) => hungerNod(p), prova: c => { const { s, p, v, a } = c; return (p.hunger < KROPP.hungrig * VARDRATT.snal || a < ALDER.smabarn || ligger(p, s.now) || halsa(p) < KROPP.svag) && kanGa(p) && (ataVal(s, p, v) || skaffaMat(c)); } },
  { id: 'smabarn', niva: 2, poang: ({ a }) => a < ALDER.smabarn ? VAL.nodVila : 0, prova: ({ v, a }) => a < ALDER.smabarn && set(v, 'sova', 'Är ett litet barn') },
  { id: 'sjuk', niva: 2, poang: ({ s, p }) => ligger(p, s.now) ? VAL.nodVila : 0, prova: ({ s, p, v }) => ligger(p, s.now) && set(v, 'sova', forSig(s, p) ? FOR_SIG : 'Är sjuk') }, // med feber eller svårt sjuk lägger man sig (steg 9.5.1)
  { id: 'svag', niva: 2, poang: ({ p }) => halsa(p) < KROPP.svag ? VAL.nodVila : 0, prova: ({ p, v }) => halsa(p) < KROPP.svag && set(v, 'sova', 'Är för svag för att orka något') }, // också av blodförlust och smärta (halsa.ts)
  { id: 'varda', niva: 2, poang: () => VAL.nodVarda, prova: ({ s, p, v }) => varda(s, p, v, false) }, // en skadad är en fara: vården går före förbättringarna (steg 2.5.2)
  { id: 'vatten', niva: 2, poang: () => VAL.nodVatten, prova: ({ s, p, v }) => hamtaVatten(s, p, v) }, // vatten i säcken åt den som inte kan hämta själv (steg 2.10.1 och 16.3.468)
  { id: 'barmat', niva: 2, poang: () => VAL.nodBarmat, prova: ({ s, p, v }) => { const d = matTillFange(s, p); if (!d) return false; v.spot = d.spot; v.ref = d.ref; v.dur = MIN; if (d.ved) v.tool = 'ved'; return set(v, 'barmat', d.why); } }, // mat till fången och till den som inte kan gå (steg 11.12.2, fangelse.ts)
  // 3 Tillfälle (steg 6.1.14): det som går förlorat om ingen tar det nu. Den som ska följa med på vargjakten (varg.ts) går
  { id: 'vargjakt', niva: 3, ...samling(() => VAL.tillJakt, vargjaktFonster), prova: ({ s, p, v }) => {
    const j = vargjaktVal(s, p);
    if (!j) return false;
    set(v, 'vargjakt', j.why); v.spot = j.spot; v.dur = j.dur; return true;
  } },
  // ... och den som ska följa med på björnjakten (bjorn.ts, steg 6.6.6)
  { id: 'bjornjakt', niva: 3, ...samling(() => VAL.tillJakt, bjornjaktFonster), prova: ({ s, p, v }) => {
    const j = bjornjaktVal(s, p);
    if (!j) return false;
    set(v, 'bjornjakt', j.why); v.spot = j.spot; v.dur = j.dur; return true;
  } },
  // ... och resenären i ett sällskap som packar eller går ut ur byn (resa.ts, steg 11.5.5)
  { id: 'resa', niva: 3, ...samling(() => VAL.tillResa, resaFonster), prova: ({ s, p, v }) => {
    const r = resaVal(s, p);
    if (!r) return false;
    set(v, 'resa', r.why); v.spot = r.spot; v.dur = r.dur; v.ref = r.ref; return true;
  } },
  // ... och den som ville vara med när någon samlade till en match (sport.ts, steg 10.7.12)
  { id: 'sport', niva: 3, ...samling(() => VAL.tillSport, sportFonster), prova: ({ s, p, v }) => {
    const sp = sportListaVal(s, p);
    if (!sp) return false;
    set(v, 'sport', sp.why); v.spot = sp.spot; v.dur = sp.dur; v.ref = sp.ref; v.tool = sp.tool; return true;
  } },
  // handlaren är här och byn har inte handlat (steg 4.4.1.3, handel.ts); på kvällen ligger filten ute (steg 4.5.4.11).
  // Som de andra tillfällena prövas raden på sin plats, före grundbehoven; den som står i kön eller handlar fortsätter
  { id: 'ritual', niva: 3, ...samling(() => VAL.tillRitual, ritualFonster), prova: ({ s, p, v }) => { const r = ritualVal(s, p); if (!r) return false; v.spot = r.spot; v.dur = r.dur; return set(v, 'ritual', r.why); } }, // ritualerna (steg 8.5.6)
  { id: 'bonNod', niva: 3, poang: c => tillPoang(c, VAL.tillBon, bonFonster), prova: ({ s, p, v }) => { const b = bonNod(s, p); if (!b) return false; v.tool = b.id; v.ref = b.vem; v.spot = { x: p.x, y: p.y }; v.dur = BONER[b.id].min * MIN; return set(v, 'be', BONER[b.id].text(s, p, b.o)); } }, // bönen i nöd (steg 8.5.3)
  // Den som skäms får handla, också på kvällen (steg 13.8.10): handeln är ingen gemenskap (kön är skamfri i ACTS)
  { id: 'handla', niva: 3, poang: c => tillPoang(c, VAL.tillHandla, handlaFonster), prova: ({ s, p, v }) => {
    const hv = handlaVal(s, p);
    if (!hv) return false;
    set(v, hv.act, hv.why); v.spot = hv.spot; v.dur = hv.dur; v.ref = hv.ref; return true;
  } },
  { id: 'djurkop', niva: 3, nar: 'dag', poang: c => { if (c.a < ALDER.vuxen || !c.s.foretag?.some(f => f.verk.includes('djurhandel'))) return 0; const e = ((c.kunder ??= {}).djurkop = erbjudandet(c.s, c.p, 'djurhandel')); return e ? VAL.tillAffar * Math.min(1, e.net) : 0; }, prova: ({ s, p, v, kunder }) => { const e = kunder?.djurkop; return !!e && koa(s, p, v, e); } }, // ett djur (steg 14.1.12, verksamheter.ts)
  // ett framträdande (steg 10.7.9, framtradande.ts): den som ville lyssna vid kallelsen går dit, men inte den som skäms
  { id: 'lyssna', niva: 3, ...samling(() => VAL.tillLyssna, lyssnaFonster), prova: ({ s, p, v }) => {
    const l = skams(p, s.now) ? undefined : lyssnaVal(s, p, q => spotFor(s, 'beratta', q));
    if (!l) return false;
    set(v, l.act, l.why); v.spot = l.spot; v.dur = l.dur; v.ref = l.ref; v.tool = l.tool; return true;
  } },
  // vännen som hälsar på och väntar (steg 16.1.141 och 16.3.499, besokFramme i steg.ts): den som gjort klart det hen höll på med samtalar med gästen
  { id: 'gast', niva: 3, ...samling(() => VAL.nattBesok, gastFonster), prova: ({ s, p, v }) => { const g = gastSomVantar(s, p); if (!g) return false; v.spot = { x: p.x, y: p.y }; v.dur = g.task!.until - s.now; return set(v, 'samtal', `${g.name} hälsar på`); } },
  // tillsynen vid en kolmila (steg 12.2.2, brann.ts): ett Tillfälle när tiden för tillsynen är inne
  { id: 'passa', niva: 3, poang: ({ s, p }) => { const b = passaVal(s, p); return b ? VAL.tillPassa * passaVikt(s, b.b, b.n) : 0; }, prova: ({ s, p, v }) => { const b = passaVal(s, p); if (!b) return false; projektVal(v, passaUppgift(s, p, b), 'Det är dags att se till kolmilan'); return true; } },
  // 4 Grundbehov (toa, värme, vatten, vila, mat), vägda med poäng (steg 13.8.10). En lat person tillgodoser dem tidigare än en flitig
  { id: 'toa', niva: 4, minAlder: ALDER.smabarn, poang: ({ p, lazy }) => grund(VAL.grundToa, p.toa, KROPP.toaBehov + KROPP.latToa * lazy), prova: ({ s, p, v, lazy }) => p.toa < KROPP.toaBehov + KROPP.latToa * lazy && toaVal(s, p, v, 'Behöver gå på toa') },
  { id: 'fryser', niva: 4, poang: ({ p, lazy }) => grund(VAL.grundKyla, p.warm, KROPP.kallt + KROPP.latVarme * lazy), prova: c => fryser(c) && varmeRad(c, 'Fryser') }, // den som fryser värmer sig (varmeRad)
  { id: 'torstig', niva: 4, poang: ({ p, lazy }) => grund(VAL.grundTorst, p.torst, TORST.torstig + TORST.lat * lazy), prova: ({ s, p, v, lazy }) => torstig(p, lazy) && dricka(s, p, v) },
  // den som inte kan gå kravlar hem, och den som har mycket ont eller ett infekterat sår vilar (steg 2.5.2)
  // ... men bara korta sträckor: längre bort än GANG.kravlaMax rutor väntar hen där hen är på att bäras (steg 6.2.7)
  { id: 'kravla', niva: 4, poang: ({ s, p }) => kanGa(p) || hemma(s, p) ? 0 : VAL.grundKravla, prova: ({ s, p, v }) => {
    if (kanGa(p) || hemma(s, p)) return false;
    if (utanforByn(s, Math.floor(p.x), Math.floor(p.y)) <= GANG.kravlaMax) return set(v, 'vila', 'Är skadad och kravlar hem');
    set(v, 'vila', 'Kan inte gå och väntar på att bäras hem'); v.spot = { x: p.x, y: p.y }; return true;
  } },
  { id: 'vilaSkadad', niva: 4, poang: ({ p }) => vilaHellre(p) ? VAL.grundSkadad : 0, prova: c => vilaHellre(c.p) && vilaUt(c, forSig(c.s, c.p) ? FOR_SIG : vilaSkal(c.p, c.s.now)) }, // sjuk eller skadad (steg 12.1.46)
  { id: 'trott', niva: 4, poang: ({ p, lazy, light }) => grund(VAL.grundVila, p.rest, (light ? KROPP.trottDag : KROPP.trottNatt) + KROPP.latVila * lazy), prova: c => trottLat(c.p, c.lazy, c.light) && vilaUt(c, 'Är trött') },
  // hungrig och det finns en ledig plats vid ett bord nära nog: man går dit och äter tillsammans med de andra (steg 2.2.15).
  // Bordet gör inte att man äter tidigare; det väger mer än maten där den ligger ju närmare det är (bordVikt, steg 13.8.10)
  { id: 'maltid', niva: 4, poang: c => matPoang(c) * bordVikt(c), prova: c => {
    const { s, p, v } = c, bord = matPoang(c) ? bordNu(c) : undefined;
    if (!bord) return false;
    v.spot = bord; v.dur = (VAL.maltidMin + rnd(s, 'val', p) * VAL.maltidSpann) * MIN; return set(v, 'maltid', 'Är hungrig och äter vid bordet');
  } },
  // serveringen (steg 14.1.6, kassa.ts): den hungrige köper sin måltid när den är mer värd än den kostar
  { id: 'servering', niva: 4, poang: c => { if (!c.s.foretag?.length || c.a < ALDER.hjalper || !MAT.behover(c.s, c.p)) return 0; const e = ((c.kunder ??= {}).servering = erbjudandet(c.s, c.p, 'servering')); return e ? VAL.grundMat * nodUnder(c.p.hunger, KROPP.hungrig) * (1 + KASSA.lust * Math.min(1, e.net)) : 0; }, prova: ({ s, p, v, kunder }) => { const e = kunder?.servering; return !!e && koa(s, p, v, e); } },
  // hungrig, och maten ligger inte där hen står: hen går till den närmaste stacken med mat hen får ta och äter där (steg 11.1.77)
  { id: 'ata', niva: 4, poang: matPoang, prova: ({ s, p, v }) => ataVal(s, p, v) },
  // den som mist någon nära går till den döda och stannar där en stund (steg 16.3.476, dodVal i liv.ts): lusten vägs mot kroppens behov, och är också chansen
  { id: 'hosDod', niva: 4, inne: true, chans: true, poang: ({ s, p }) => kanGa(p) ? dodVal(s, p)?.w ?? 0 : 0, prova: ({ s, p, v }) => { const d = dodVal(s, p); if (!d) return false; v.spot = d.spot; v.ref = d.ref; v.dur = LIV.hosDodMin * MIN; return set(v, 'hosDod', d.why); } },
  { id: 'utbrott', niva: 4, nar: 'dag', poang: () => VAL.grundUtbrott, prova: ({ s, p, v }) => utbrottVal(s, p, v) },
  // 5 Rädda (steg 16.3.87): varje rad har en poäng ur hur snart dess sak blir dålig (raddaPoang nedan), och raderna vägs mot
  // varandra med samma mått, så att det som blir dåligt först räddas först. Poängen är också chansen att raden blir av (chans):
  // det som blir dåligt inom raddaTim räddas alltid, och det som håller längre mer sällan
  { id: 'avrusta', niva: 5, nar: 'dag', chans: true, poang: ({ s, p, a }) => a >= ALDER.vuxen && kanGa(p) && avrustaVal(s, p) ? raddaPoang() : 0, prova: ({ s, p, v, a }) => { if (a < ALDER.vuxen || !kanGa(p)) return false; const g = avrustaVal(s, p); if (!g) return false; v.spot = g.spot; v.ref = g.ref; v.dur = g.min * MIN; return set(v, 'avrusta', g.why); } }, // steg 8.7.5
  { id: 'begrava', niva: 5, nar: 'dag', chans: true, poang: ({ s, p, a }) => a >= ALDER.vuxen && kanGa(p) && begravaVal(s, p) ? raddaPoang() : 0, prova: ({ s, p, v, a }) => { if (a < ALDER.vuxen || !kanGa(p)) return false; const g = begravaVal(s, p); if (!g) return false; v.spot = g.spot; v.ref = g.ref; v.dur = 2 * MIN; return set(v, 'begrava', g.why); } }, // kroppen och graven (steg 8.5.1)
  // att bära in det som ligger ute (baraRad nedan); när byn svälter bärs maten först, så att den inte blir liggande ute (steg 2.12.3)
  { id: 'bara', niva: 5, mat: c => !!baraRad(c)?.mat, nar: 'dag', chans: true, poang: c => baraRad(c)?.sc ?? 0, prova: c => {
    const b = baraRad(c); if (!b) return false;
    const { v } = c, { gt, fo } = b;
    set(v, 'bara', gt.why); v.spot = gt; v.dur = VAL.baraTim * HOUR; v.fordon = fo?.g.id; v.dragdjur = fo?.d?.id; return true;
  } },
  // fältet (steg 2.10.3): den mogna grödan skördas innan den blir övermogen (mogenKvar i odling.ts) eller fryser
  // av fältarbetet hör bara skörden av det mogna till Rädda; att så, rensa och vattna är Försörjning (steg 13.8.3)
  { id: 'falt', niva: 5, ute: true, chans: true, poang: c => { const sk = faltRadda(c), f = sk && faltById(c.s, sk.ref); return f ? raddaPoang(mogenKvar(c.s, f)) : 0; }, prova: c => {
    const sk = faltRadda(c);
    if (!sk) return false;
    projektVal(c.v, { act: 'odla', text: sk.text, min: sk.min, tool: sk.tool, spot: sk.spot, ref: sk.ref }, sk.tool === 'mogen' ? 'Grödan på fältet är mogen' : 'Arbetar vidare på sitt fält'); return true;
  } },
  // viltet och fisken: arten som ruttnar först (bearbetbart nedan), med timmarna tills den i lagret blir dålig
  { id: 'slakta', niva: 5, mat: true, inne: true, chans: true, poang: c => bearbetPoang(c, slaktRad(c)), prova: c => { const vilt = slaktRad(c); return !!vilt && bearbetaRad(c, vilt, 'Det finns vilt att slakta innan det blir dåligt'); } },
  { id: 'rensa', niva: 5, mat: true, inne: true, chans: true, poang: c => bearbetPoang(c, rensaRad(c)), prova: c => { const fisk = rensaRad(c); return !!fisk && bearbetaRad(c, fisk, 'Det finns fisk att rensa innan den blir dålig'); } },
  { id: 'torka', niva: 5, inne: true, vader: 'torrt', chans: true, poang: ({ s, p, a }) => a >= ALDER.grillar && kanTorka(s, p) ? raddaPoang(timKvar(s, lagratFar(s, p, k => TORKAS.some(r => r.ra === k))), torkAndel(pabud(s, 'torkat')), torkArv(s)) : 0, prova: ({ s, p, v, a }) => a >= ALDER.grillar && kanTorka(s, p) && (torkVal(s, p, v, 'Det finns kött och fisk att torka'), true) },
  { id: 'roka', act: 'roka', niva: 5, inne: true, chans: true, poang: ({ s, p, a }) => a >= ALDER.grillar && kanTorka(s, p, 'rokeri') ? raddaPoang(timKvar(s, lagratFar(s, p, k => ROKAS.some(r => r.ra === k))), 1, torkArv(s, 'rokeri')) : 0, prova: ({ s, p, v, a }) => a >= ALDER.grillar && kanTorka(s, p, 'rokeri') && satsVal(v, 'roka', 'Det finns kött och fisk att röka', torkTid(s, p, 'rokeri')) }, // rökeriet, också i regn (steg 9.6.8)
  { id: 'valla', niva: 5, ute: true, chans: true, poang: ({ s, p }) => vallaVal(s, p) ? raddaPoang() : 0, prova: ({ s, p, v }) => { const d = vallaVal(s, p); if (!d) return false; projektVal(v, { act: 'valla', text: d.hage !== undefined ? 'Flyttar djuren till en hage med mer bete.' : `Leder ${tamArt(d.art).ord[3]} in i hagen med ett rep.`, min: HAGE.vallaMin / kunnaFart(s, p, 'valla') / tamEg(d).tamhet, spot: { x: d.x, y: d.y }, ref: d.id }, d.hage !== undefined ? 'Djuren har betat ner hagen' : 'Ett djur går utanför hagen'); return true; } }, // steg 9.8.4, 9.8.6
  { id: 'avliva', niva: 5, mat: true, nar: 'dag', chans: true, poang: ({ s, p }) => avlivaVal(s, p) ? raddaPoang() : 0, prova: ({ s, p, v }) => { const d = avlivaVal(s, p); if (!d) return false; projektVal(v, { act: 'avliva', text: `Avlivar ${tamArt(d.art).ord[3]} och bär ${tamArt(d.art).ord[0] === 'ett' ? 'det' : 'den'} till slaktbänken.`, min: SLAKTDJUR.min / kunnaFart(s, p, 'avliva'), tool: 'kniv', spot: { x: d.x, y: d.y }, ref: d.id }, { gammal: 'Djuret är gammalt', svalt: 'Byn behöver mat', host: 'Höet räcker inte över istiden', stold: 'Hungern driver till stöld' }[slaktOrsak(s, d, p)!] ?? 'Flocken är för stor'); return true; } }, // steg 9.8.7
  // slåttern räddar gräset som annars går förlorat när istiden kommer (steg 10.11.21): på Rädda med timmarna kvar av
  // slåttertiden, annars på Förbättra
  { id: 'slatter', niva: 5, ute: true, chans: true, poang: c => slaVal(c.s, c.p) !== undefined ? raddaPoang(slatterKvar(c.s)) : 0, prova: c => slatterRad(c) }, // steg 9.8.9
  { id: 'fyllaHo', niva: 5, chans: true, poang: ({ s, p }) => { const d = hoVal(s, p); return d ? raddaPoang(d.tim) : 0; }, prova: ({ s, p, v }) => { const d = hoVal(s, p); if (!d) return false; v.spot = d.spot; v.ref = d.ref; v.tool = d.karl; v.dur = 0; v.ho = true; set(v, 'vatten', 'Hämtar vatten till vattenhon'); return true; } }, // steg 10.10.31
  { id: 'mata', niva: 5, chans: true, poang: ({ s, p }) => { const d = mataVal(s, p); return d ? raddaPoang(svaltKvar(d)) : 0; }, prova: ({ s, p, v }) => { const d = mataVal(s, p); if (!d) return false; projektVal(v, { act: 'mata', text: `Ger ${tamArt(d.art).ord[3]} mat.`, min: TAM.mataMin / kunnaFart(s, p, 'mata'), spot: { x: d.x, y: d.y }, ref: d.id }, 'Djuren är hungriga'); return true; } }, // steg 9.8.1
  { id: 'steka', niva: 5, mat: true, inne: true, chans: true, poang: ({ s, p, a }) => a >= ALDER.grillar && kanSteka(s, p) ? raddaPoang(timKvar(s, lagrat(s, k => !!SAKER[k]?.ra))) : 0, prova: ({ s, p, v, a }) => a >= ALDER.grillar && kanSteka(s, p) && (projektVal(v, { act: 'steka', text: forstaDel('steka').text, min: forstaDel('steka').min }, 'Det finns mat att steka'), true) }, // steg 9.6.21
  // kokgropen: festen inom GROP.fore dygn får ingen måltid om gropen inte läggs i tid, så den hör till Rädda (steg 10.11.21), med
  // timmarna tills den måste vara lagd (gropKvar, steg 16.3.87)
  { id: 'gropa', niva: 5, inne: true, chans: true, poang: ({ s, p, a }) => a >= ALDER.grillar && kanGropa(s, p) ? raddaPoang(gropKvar(s)) : 0, prova: ({ s, p, v, a }) => { if (!(a >= ALDER.grillar && kanGropa(s, p))) return false; const t = tomGrop(s, p)!; projektVal(v, { act: 'gropa', text: forstaDel('grop').text, min: forstaDel('grop').min, spot: vidStation(t), ref: t.id }, 'En fest väntar'); return true; } }, // steg 10.7.28
  { id: 'koka_mat', niva: 5, mat: true, inne: true, chans: true, poang: ({ s, p, a }) => a >= ALDER.grillar && kanKoka(s, p) ? raddaPoang(timKvar(s, lagrat(s, k => !!INGREDIENSER[k] && SAKER[k]?.haller !== undefined)), 1, kundBrist(s, p)) : 0, prova: ({ s, p, v, a }) => {
    if (!(a >= ALDER.grillar && kanKoka(s, p))) return false;
    const kunder = lagarAtKunder(s, p); if (kunder) v.at = p.id; // av det ägaren själv äger (steg 16.3.440)
    projektVal(v, { act: 'koka_mat', text: forstaDel('koka').text, min: forstaDel('koka').min }, kunder ? 'Serveringen har för lite mat till kunderna' : 'Det finns mat att laga');
    return true;
  } }, // steg 9.6.3
  { id: 'grilla', niva: 5, mat: true, inne: true, chans: true, poang: ({ s, p, a }) => a >= ALDER.grillar && kanGrilla(s, p) ? raddaPoang(timKvar(s, lagratFar(s, p, k => RATTER.some(r => r.ra === k)))) : 0, prova: ({ s, p, v, a }) => a >= ALDER.grillar && kanGrilla(s, p) && (grillVal(s, p, v, 'Det finns rått kött och rå fisk att grilla'), true) },
  // att vittja en mjärde med fisk i (steg 7.4.2; på Rädda som designdokumentet säger, steg 12.1.56), med timmarna tills den är full
  { id: 'vittja', niva: 5, mat: true, ute: true, chans: true, poang: c => { const m = vittjaRad(c); return m ? raddaPoang(timTillFull(c.s, m)) : 0; }, prova: c => {
    const m = vittjaRad(c), { s, p, v } = c;
    if (!m) return false;
    set(v, 'vittja', trasig(m) ? `${fallNamn(m)} är utsliten och ska tömmas.` : `${fallNamn(m)} är snart full.`); v.ref = m.id; v.spot = { x: m.x + 0.5, y: m.y + 0.5 }; v.dur = VAL.vittjaMin * MIN / kunnaFart(s, p, 'vittja');
    return true;
  } },
  // vakten på natten hör till Försörjning, efter Rädda (steg 13.8.2), och är ett jobb som andra (steg 16.3.317): poängen är byns
  // behov av fler vakter gånger modet, orken och värmen (vaktPoang), och den är chansen att hen tar passet i stället för att sova
  { id: 'vakt', niva: 6, nar: 'natt', pass: 'vakt', chans: true, minAlder: ALDER.vaktFran, poang: ({ s, p }) => vaktPoang(s, p), prova: ({ s, p, v }) => vaktVal(s, p, v) },
  // 6 Försörjning (steg 6.2.18): barnen leker eller hjälper till, påbudet Bygg före allt flyttar bygget hit (steg 6.1.19),
  // och sist kolet, flintan och en rad per resurs
  // under sin buffert (FORRADSMAL, forradsmal.ts), som väljs med poäng: behovet gånger lusten (dagen nedan). Om p arbetar alls
  // avgörs av flit och plikt (dag.works); annars blir det fritid (nivå 9)
  { id: 'barn', niva: 6, nar: 'dag', prova: c => {
    const { s, p, v, a } = c;
    if (a >= ALDER.vuxen) return false;
    v.poang = 0; // leken och vilan är inget arbete
    const d = dag(c);
    // leken och hjälpen ur poängen (steg 10.2.43): leken efter seden Barn och mer för de yngre, hjälpen efter åldern och hur akut
    // byn behöver arbete; barnet leker med chansen lek / (lek + hjälp)
    // det skadade eller sjuka barnet leker och hjälper mindre och vilar i stället, efter hur svårt (kroppLust, steg 12.1.46):
    // lusten är en faktor på både leken och hjälpen (steg 12.1.216), och det de förlorar blir vilan
    const kl = kroppLust(p, s.now), lek = (VAL.lekBas + VAL.lekSed * s.seder.v.barn) * (1 + VAL.lekUng * (1 - a / ALDER.vuxen)), hjalp = a / ALDER.vuxen * (VAL.barnHjalp + d.u);
    const r = rnd(s, 'val', p) * (lek + hjalp), vila = (lek + hjalp) * (1 - kl);
    if (r < vila) return set(v, 'vila', forSig(s, p) ? FOR_SIG : vilaSkal(p, s.now));
    if (r < vila + lek * kl) return set(v, 'leka', lekText(s));
    // hjälpen väljs med samma poäng som de vuxnas rader på nivån (steg 12.1.45): den går till det som fattas, och skälet är
    // radens eget. Barnet som hjälper arbetar i dag; fattas inget (ingen rad har poäng eller alla har sina arbetare) leker det
    const cb: Ctx = { ...c, d: { ...d, works: true } };
    const w = vinnare(cb, POANGRADER[6].filter(r => radGaller(s, r, a, 'dag'))).find(u => u.r.prova(cb));
    if (!w) return set(v, 'leka', lekText(s));
    v.why = `Hjälper till. ${v.why}`; v.poang = w.sc;
    return true;
  } },
  { id: 'byggPabud', niva: 6, nar: 'dag', prova: c => {
    const d = dag(c), pb = pabud(c.s, 'bygg');
    return d.works && !!d.job && pb > 0 && rnd(c.s, 'val', c.p) < pb * byggDampning(faror(c)) && bygg(c); // svält och kyla dämpar påbudet som bygget
  } },
  // 6 Försörjning: mjölken är mat som geten ger varje dag (steg 9.8.6; flyttad från Rädda i steg 10.2.1). Mjölken, örten och
  // honungen vägs med poäng som de andra raderna (steg 13.8.2): det som är moget väger VAL.mognaVikt gånger behovet av det raden
  // ger (mogen, steg 16.3.165): mjölken och honungen väger mer ju mer byn behöver mat, och örten plockas efter hur mycket byn behöver den
  { id: 'ortPlocka', niva: 6, ute: true, poang: c => { const t = dag(c).works ? ortPlockaVal(c.s, c.p) : undefined; return t?.vaxt ? mogen(c, GRODOR[t.vaxt.g as GrodaSlag].sak) : 0; }, prova: c => { const { s, p, v } = c; const t = ortPlockaVal(s, p); if (!t) return false; projektVal(v, { act: 'ortPlocka', text: 'Plockar den mogna örten i sin lerkruka.', min: ORTKRUKA.plockMin / kunnaFart(s, p, 'ortPlocka'), spot: { x: t.x! + 0.5, y: t.y! + 0.5 }, ref: t.id }, 'Örten i krukan är mogen'); return true; } }, // steg 10.10.11
  // det som torkat eller rökts klart är också moget att ta (steg 16.3.496): torkningens sista led är värt det som hänger där, också
  // när inget rått finns kvar att rädda (raderna torka och roka). Annars hängde det rökta kvar tills något rått kom, och det torkade
  // tills någon hade en ledig stund (hantverket torka)
  ...(Object.keys(TORK_RAD) as TorkSlag[]).map((k): Arbete => ({ id: 'taNer_' + k, niva: 6, mat: c => torktKlart(c.s, c.p, k).some(isFood), inne: true, vader: TORK_RAD[k].regn ? undefined : 'torrt', minAlder: ALDER.grillar,
    poang: c => dag(c).works ? torktKlart(c.s, c.p, k).reduce((m, x) => Math.max(m, mogen(c, x)), 0) : 0,
    prova: c => torktKlart(c.s, c.p, k).length > 0 && satsVal(c.v, TORK_RAD[k].act, 'Det finns något klart att ta ner', torkTid(c.s, c.p, k)) })),
  { id: 'skatta', niva: 6, mat: () => Object.keys(DJURSKORD.skatta.ger()).some(isFood), nar: 'dag', poang: c => dag(c).works ? skordNu(c, DJURSKORD.skatta, 'honung', skattaVal).sc : 0, prova: c => { const { s, p, v } = c; const t = skordNu(c, DJURSKORD.skatta, 'honung', skattaVal).vad; if (!t) return false; projektVal(v, { act: 'skatta', text: 'Skär honungskakor ur bikupan.', min: BIN.skattaMin / kunnaFart(s, p, 'skatta'), spot: { x: t.x + 0.5, y: t.y + 0.5 }, ref: t.id }, 'Kupan har honung över'); const fk = freeOfKinds(s, p, ['fackla']); if (fk) { v.tool = fk; v.why = v.why.replace(/\.$/, '') + '. ' + ACTS.skatta.redskap!.fackla.tar; } return true; } }, // steg 10.10.20
  // ullen är något moget som går förlorat när det väntar, som mjölken (steg 15.1.146): värt det byn eller personen behöver av ullen (mogen)
  { id: 'klippa', niva: 6, ute: true, poang: c => dag(c).works ? skordNu(c, DJURSKORD.klippa, 'ull', klippVal).sc : 0, prova: c => { const { s, p, v } = c; const d = skordNu(c, DJURSKORD.klippa, 'ull', klippVal).vad; if (!d) return false; const sax = freeOfKinds(s, p, ['ullsax']); projektVal(v, { act: 'klippa', text: sax ? 'Klipper ullen av fåret med saxen.' : 'Klipper ullen av fåret med kniven.', min: BOSKAP.klippMin / kunnaFart(s, p, 'klippa') / tamEg(d).tamhet / redskapTal('klippa', sax).fart, tool: sax ?? 'kniv', spot: { x: d.x, y: d.y }, ref: d.id }, 'Fårets ull har vuxit ut'); return true; } }, // steg 9.8.5; med ullsaxen på en tredjedel av tiden (steg 12.5.2)
  { id: 'mjolka', niva: 6, mat: true, ute: true, poang: c => dag(c).works && mjolkaVal(c.s, c.p) ? mogen(c, 'mjolk') : 0, prova: c => { const { s, p, v } = c; const d = mjolkaVal(s, p); if (!d) return false; projektVal(v, { act: 'mjolka', text: `Mjölkar ${tamArt(d.art).ord[3]} i en lerkruka.`, min: BOSKAP.mjolkMin / kunnaFart(s, p, 'mjolka') / tamEg(d).tamhet, spot: { x: d.x, y: d.y }, ref: d.id }, 'Geten har mjölk'); return true; } }, // steg 9.8.8
  // fältarbetet, vattnet till fältet och örtköket och fisken i mjärden vägs med poäng under Försörjning (steg 13.8.3)
  // fältarbetet är en av matens rader (steg 15.1.213): matens vikt gånger vad en timme på fältet ger mot samlandets (mattimme.ts)
  { id: 'faltArbete', niva: 6, mat: c => !!faltRad(c)?.mat, ute: true, poang: c => { if (c.a < ALDER.vuxen || !dag(c).works) return 0; const u = faltRad(c); if (!u) return 0; const f = faltById(c.s, u.ref), g = faltGroda(c.s, c.p, f); return g ? dag(c).wFood * faltPerTimme(c.s, c.p, g, u.tool === 'mogen' && f ? Math.max(skordAndel(c.s, f), 1e-3) : 1) / perTimme(c.s, 'samla') : 0; },
    prova: c => { const sk = faltRad(c); if (!sk) return false; projektVal(c.v, { act: 'odla', text: sk.text, min: sk.min, tool: sk.tool, spot: sk.spot, ref: sk.ref }, 'Arbetar vidare på sitt fält'); return true; } },
  // ett fält till (steg 13.9.13, odling.ts): vägs som fältarbetet, gånger det fältet är värt för familjen och farten på fältet
  { id: 'faltTill', niva: 6, ute: true, poang: c => c.a >= ALDER.vuxen && dag(c).works && faltTillUppgift(c.s, c.p) ? dag(c).wFood * faltTillVarde(c.s, c.p) / perTimme(c.s, 'samla') : 0,
    prova: c => { const sk = faltTillUppgift(c.s, c.p); if (!sk) return false; projektVal(c.v, { act: 'odla', text: sk.text, min: sk.min, tool: sk.tool, spot: sk.spot }, 'Familjen behöver mer mat'); return true; } },
  { id: 'vattna', niva: 6, ute: true, poang: c => { if (!dag(c).works) return 0; const d = vattenVal(c.s, c.p, 'odla'); return d ? d.sc : 0; },
    prova: ({ s, p, v }) => hamtaVatten(s, p, v, 'odla') },
  { id: 'vittjaMat', niva: 6, mat: true, ute: true, poang: c => { return c.a < ALDER.vuxen || !dag(c).works || !mjardeAttTa(c.s, c.p) ? 0 : mognaMat(c); },
    prova: ({ s, p, v }) => { const m = mjardeAttTa(s, p); if (!m) return false; set(v, 'vittja', `${fallNamn(m)} har fångat något.`); v.ref = m.id; v.spot = { x: m.x + 0.5, y: m.y + 0.5 }; v.dur = VAL.vittjaMin * MIN / kunnaFart(s, p, 'vittja'); return true; } },
  // kolet i en utbrunnen lägereld och flintan och stenarna till elden är rader med poäng bland maten och veden (steg 10.11.13):
  // kolet efter hur lite elden behöver tändas, flintan efter bristen i förrådsmålet
  { id: 'kol', niva: 6, ute: true, poang: c => { const e = kolEld(c), b = materialBuffert(c.s, 'kol'); return e && b > 0 ? VAL.kolVikt * clamp(1 - amountOf(c.s, 'kol') / b, 0, 1) : 0; }, // efter det som fattas (steg 13.8.6)
    full: c => radFull(c.s, c.p, 'kol'),
    prova: c => {
      const { s, v } = c, e = kolEld(c)!;
      set(v, 'kol', 'Det ligger kol kvar i den slocknade elden');
      v.dur = VAL.kolMin * MIN;
      if (e !== s.fire) { v.ref = e.id; v.spot = vidEld(s, e, 0, 1.1); }
      return true;
    } },
  // de vilda fröna (steg 2.10.11, 13.8.6): efter hur mycket av utsädet som växer vilt fälten och familjernas fält saknar (vildBrist i odling.ts),
  // vägt som flintan (VAL.fronVikt gånger bristen) och med platser efter bristen (steg 13.8.7). Där plockar man frön och kommer på odlingen
  { id: 'fron', niva: 6, ute: true, poang: c => { const b = dag(c).works ? vildBrist(c.s) : 0; return b > 0 && vildFronPlats(c.s) ? VAL.fronVikt * b : 0; },
    prova: c => { const vf = vildFronPlats(c.s); if (!vf) return false; arbeta(c, 'samla', 'Byn vill ha frön att så'); c.v.spot = vf; c.v.fron = true; c.v.why = `${c.v.why.replace(/\.$/, '')}. Plockar vilda frön.`; return true; },
    full: c => radFull(c.s, c.p, 'fron') },
  { id: 'leta', niva: 6, ute: true, minAlder: ALDER.ansvar, poang: c => dag(c).works ? VAL.letaVikt * (letaMest(c.s, byggDampning(faror(c)))?.brist ?? 0) : 0, // stenarna till bygget dämpas av svälten som bygget
    full: c => radFull(c.s, c.p, 'leta'),
    prova: c => { const l = letaMest(c.s, byggDampning(faror(c))); return !!l && arbeta(c, 'samla', letaSkal(c.s, l.k), { leta: l.k }); } },
  { id: 'mat', niva: 6, ute: true, poang: c => { const d = dag(c); return d.works && d.fdHar < d.malBy ? (d.wFood * d.rad.mat.sc + (d.rad.mat.ex ?? 0)) * turVikt(c, d.rad.mat) : 0; }, // matens vikt (steg 15.1.211), det arbetet ger utöver maten (steg 16.2.8) och hur mycket av en börda som fattas (steg 16.3.585)
    full: c => radFull(c.s, c.p, 'mat') && !faror(c).svalt,
    prova: c => { const d = dag(c); forByn(c); arbeta(c, d.rad.mat.act, `Byn behöver mat, byns mat räcker ${rackerTid(d.fdBy)}${d.fd - d.fdBy >= 0.5 ? ', resten är familjernas' : ''}`, { fyller: true }); return true; } }, // raden har poäng bara när byns egen mat är under målet, och skälet säger det talet (steg 15.1.1)
  // den egna maten är en rad för personen och familjen (Förråden, bufferten per jag), ingen spärr: den har inga arbetare att fylla
  // raden väger efter den del av fångsten som går till familjen: wEgen gånger det byn inte delar (s.delning.andel)
  // för försäljningen (steg 16.3.239 och 16.3.440): det som fattas av ägarens varor, med samma kurva som bufferten (egetBehov). Den egna maten
  // vägs efter hur mycket av en börda som får plats hemma (steg 16.3.593), men inte det som ska säljas
  { id: 'egenMat', niva: 6, mat: true, nar: 'dag', poang: c => { const d = dag(c); if (!d.works) return 0; const e = egetBehov(c, MAT, d.wEgen); return e.vikt * d.rad.mat.sc * (e.salj ? 1 : turVikt(c, d.rad.mat)); },
    prova: c => { const d = dag(c), salj = egetBehov(c, MAT, d.wEgen).salj; arbeta(c, d.rad.mat.act, salj ? 'Skaffar mat att sälja' : `Behöver egen mat, har för ${rackerTid(d.egen)}`, salj ? undefined : { fyller: true }); return true; } },
  // skaffar genom byte (steg 14.1.15, kopbuffert.ts): samma behov som samlandet, gånger vad en timme köpande ger mot en timme samlande
  // affärsarbetet och kundens köp vägs mot det andra arbetet under Försörjning (steg 15.1.100): kroppens behov går före, och kön och väntetiden ger poängen
  // disken (steg 14.1.6, kassa.ts): att betjäna väger mer ju fler som väntar och ju längre de väntat
  { id: 'betjana', niva: 6, poang: c => { if (!c.s.foretag?.length) return 0; const d = (c.betj = betjanVal(c.s, c.p)); return d ? VAL.tillBetjana * d.sc : 0; }, prova: ({ v, betj: d }) => { if (!d) return false; v.spot = d.spot; v.dur = d.dur; v.ref = d.f.id; return set(v, 'betjana', `Betjänar: ${d.f.namn}`); } },
  // affären (steg 14.1.8, affar.ts): den som saknar något köper det när det är mer värt än det kostar, och ägaren ställer fram.
  // Varje rad har sitt erbjudande i c.kunder, eftersom raderna på samma nivå räknas innan vinnaren provas
  { id: 'affar', niva: 6, inne: true, poang: c => { if (!c.s.foretag?.length || c.a < ALDER.hjalper || !saknarNu(c.s, c.p).length) return 0; const e = ((c.kunder ??= {}).affar = erbjudandet(c.s, c.p, 'affar')); return e ? VAL.tillAffar * Math.min(1, e.net) : 0; }, prova: ({ s, p, v, kunder }) => { const e = kunder?.affar; return !!e && koa(s, p, v, e); } },
  { id: 'stallaFram', niva: 6, inne: true, poang: c => { if (!c.s.foretag?.length || c.a < ALDER.vuxen) return 0; const d = (c.stall = stallaVal(c.s, c.p)); return d ? d.sc : 0; } /* vägs som annat arbete, utan tak (steg 15.1.155) */, prova: ({ v, stall: d, s, p }) => { if (!d) return false; v.spot = { x: d.h.x + 0.5, y: d.h.y + 0.5 }; v.dur = stallaTid(s, p); /* den skickliga fortare (steg 15.1.23) */ v.ref = d.f.id; v.tool = d.h.k; return set(v, 'stallaFram', d.h.tillbaka ? `Bär tillbaka varor som inte säljer: ${d.f.namn}` : `Ställer fram varor: ${d.f.namn}`); } }, // eller tillbaka till förrådet (steg 15.1.99)
  { id: 'kopaMat', niva: 6, mat: true, nar: 'dag', poang: c => { const d = dag(c); if (!d.works || d.wEgen <= 0) return 0; const k = (c.kop = kopval(c.s, c.p, 'mat')); return k ? d.wFood * d.rad.mat.sc * k.faktor : 0; }, prova: c => kopa(c) },
  { id: 'kopaVed', niva: 6, nar: 'dag', poang: c => { const d = dag(c); if (!d.works || d.wVedEgen <= 0) return 0; const k = (c.kopV = kopval(c.s, c.p, 'ved')); return k ? d.wWood * d.rad.ved.sc * k.faktor : 0; }, prova: c => kopa(c, c.kopV) },
  // byns ved under byns del av bufferten (bufferten per jag, steg 16.3.91), som maten: skälet säger hur länge byns egen ved räcker
  { id: 'ved', niva: 6, ute: true, poang: c => { const d = dag(c); return d.works && d.wdHar < d.vedMalBy ? d.wWood * d.rad.ved.sc * turVikt(c, d.rad.ved) : 0; },
    full: c => radFull(c.s, c.p, 'ved') && !faror(c).kyla,
    prova: c => { const d = dag(c); forByn(c); arbeta(c, d.rad.ved.act, `Byn behöver ved, byns ved räcker ${rackerTid(d.wdBy)}${d.wd - d.wdBy >= 0.5 ? ', resten är familjernas' : ''}`, { fyller: true }); return true; } },
  // den egna veden, som den egna maten: familjens ved under familjens del av bufferten, gånger det byn inte delar
  { id: 'egenVed', niva: 6, ute: true, poang: c => { const d = dag(c); return d.works ? egetBehov(c, VED, d.wVedEgen).vikt * d.rad.ved.sc : 0; },
    prova: c => { const d = dag(c); arbeta(c, d.rad.ved.act, egetBehov(c, VED, d.wVedEgen).salj ? 'Skaffar ved att sälja' : `Behöver egen ved, har för ${rackerTid(d.vedEgen)}`); return true; } },
  { id: 'tand', niva: 6, ute: true, poang: c => { const d = dag(c); return d.works ? d.wTand * d.rad.tand.sc : 0; }, // efter det som fattas (steg 13.8.5)
    full: c => radFull(c.s, c.p, 'tand'),
    prova: c => { const act = tandTur(c); if (!act) return false; forByn(c); arbeta(c, act, 'Byn behöver tändmaterial till elden', { tandmat: true }); return true; } },
  // vakten vid fängelset (steg 11.12.5, fangelse.ts): dag och natt, med poäng bland maten och veden, mer ju farligare fången är
  { id: 'fangvakt', niva: 6, poang: c => c.a >= ALDER.vuxen && kanGa(c.p) && !isSick(c.p, c.s.now) && (!c.light || dag(c).works) ? fangvaktPoang(c.s, c.p) : 0,
    full: c => fangvaktFull(c.s, c.p),
    prova: c => { const at = fangvaktPlats(c.s); if (!at) return false; set(c.v, 'fangvakt', 'Vaktar fängelset'); c.v.spot = at; c.v.dur = FANG.vaktPass * MIN; taVapen(c.s, c.p); return true; } },
  // träningen (steg 15.5.1, trana.ts): vid träningsdockan eller bågmålet, med poäng av hotet, seden Fejd och påbudet Mönstring.
  // Hur många som tränar följer platserna vid stationerna (full), med samma mjuka tak som annat arbete
  { id: 'trana', niva: 6, ute: true, minAlder: ALDER.vuxen, poang: c => dag(c).works && kanGa(c.p) && orkarTrana(c.p) && tranaStationer(c.s).length ? TRANA.vikt * tranaLust(c.s) * (c.p.hird ? 1 + HIRD.plikt : 1) : 0, // hirdmannens plikt (steg 15.5.5)
    full: c => tranaFull(c.s, c.p),
    prova: c => { const t = tranaVal(c.s, c.p); if (!t) return false; set(c.v, 'trana', t.sk === 'traff' ? 'Tränar träffsäkerhet vid bågmålet' : 'Tränar närstrid vid dockan'); c.v.spot = t.spot; c.v.dur = tranaPass(c.s, c.p); c.v.ref = t.t.id; if (t.sk === 'traff') c.v.tool = 'bage'; else taVapen(c.s, c.p); return true; } },
  // 7 Tak: att bygga åt den som saknar sovplats och laga det som är slitet. När bygget har sina arbetare går man vidare
  { id: 'flyttaeld', niva: 7, nar: 'dag', prova: ({ s, p, v, a }) => { const d = flyttaEldVal(s, p, a); if (!d) return false; v.spot = d.spot; v.dur = d.dur; return set(v, 'flyttaeld', d.why); } }, // elden flyttas (steg 2.10.4, eldflytt.ts)
  { id: 'bygga', niva: 7, inne: true, prova: c => { const d = dag(c), dmp = byggDampning(faror(c)); return d.works && (!!d.job || !!c.s.hyllPlan) && !radFull(c.s, c.p, 'bygga') && (dmp >= 1 || rnd(c.s, 'val', c.p) < dmp) && (byggHylla(c) || !!d.job && bygg(c)); } },
  { id: 'tomma_latrin', niva: 7, nar: 'dag', prova: ({ s, p, v, a }) => { if (a < ALDER.vuxen) return false; const l = latrinAttTomma(s); if (!l || !enTill(s, 'tomma_latrin', p)) return false; projektVal(v, { act: 'tomma_latrin', text: 'Tömmer latrinen i komposten, så att ingen ny grop behöver grävas.', min: tomLatrinMin(s, p), ref: l.id, spot: { x: l.x + 0.5, y: l.y + 0.5 } }, 'Latrinen är nästan full'); return true; } }, // steg 9.7.6: när byn har en kompost
  // 8 Förbättra: alla rader vägs mot varandra med poäng, också projekten och husen (steg 16.3.448), och mer sällan när hungern är
  // en fara (forbNu, steg 10.11.20). Projektet är det mest värda byn eller p saknar, och poängen är dess värde (bastaProjekt).
  // Arbetet åt ett företag (varorna som fattas) vägs av vinnare, som för de andra raderna
  { id: 'projekt', niva: 8, inne: true, minAlder: ALDER.vuxen,
    poang: c => dag(c).works && forbNu(c) ? VAL.forbProjekt * (projektRad(c)?.varde ?? 0) * brus(c) : 0, prova: c => projektGor(c, projektRad(c)) },
  // det Byggplanen föreslagit när inget behov är akut (steg 7.2.10). Saknas materialet hämtar bygget det självt, som de andra byggena
  // (steg 13.8.12)
  { id: 'forbHus', niva: 8, inne: true,
    poang: c => dag(c).works && forbNu(c) && !radFull(c.s, c.p, 'bygga') && forbHusRad(c) ? VAL.forbProjekt * forbHusVarde(c) * brus(c) : 0, prova: c => { const j = forbHusRad(c); return !!j && bygg(c, j); } },
  // de andra raderna (steg 10.2.3): att pröva sig fram, arbetet där en teknik kan komma, varor till handlaren, underhållet,
  // att gå i lära och att fylla förråden mot taket är rader som vägs mot varandra. Ingen står först och tar allt: varje rad har
  // sitt värde (VAL.forb…) med personens brus, och förråden sitt behov över bufferten, som sjunker mot taket
  ...FORBATTRA.map(f => ({ id: f.id, niva: 8 as const, nar: f.natt ? undefined : 'dag' as const, vila: f.vila, inne: f.inne, ute: f.ute,
    poang: (c: Ctx) => { if (!dag(c).works || !forbNu(c)) return 0; const k = forbKandidat(c, f); return k ? k.sc : 0; },
    prova: (c: Ctx) => { const k = forbKandidat(c, f); if (!k) return false; count(c.s, f.fylla ? 'fylla' : 'forbattra'); k.gor(); return true; } })),
  // allt på Förbättra är gjort och förråden har nått sina tak: tiden blir fritid (steg 6.2.15)
  { id: 'fullaForrad', niva: 8, inne: true, prova: c => { const d = dag(c), fr = faror(c); if (d.works && !fr.kyla && !fr.svalt) count(c.s, 'fullaForrad'); return false; } },
  // 9 Fritid: vila, hantverk, umgänge, promenad, bad eller att sitta vid stranden
  // de små barnen leker (steg 16.3.89): raden står bland Fritid, och det de inte gör följer av åldersgränserna på raderna ovanför
  { id: 'leka', niva: 9, nar: 'dag', prova: ({ s, v, a }) => a < ALDER.hjalper && set(v, 'leka', lekText(s)) },
  { id: 'fritid', niva: 9, nar: 'dag', prova: c => { leisure(c.s, c.p, c.v, c.a, false, dag(c).u, c.lazy); return true; } },
  // på natten håller man sig vid elden och berättar, gör handarbete, umgås eller sover
  { id: 'kvall', niva: 9, nar: 'natt', vager: true, prova: ({ s, p, v, a }) => { leisure(s, p, v, a, true); return true; } },
];

samlingKrok.arbTid = (s, t) => t.phase === 'go' && startsOnArrival(t.act) ? t.arbTid ?? Math.max(0, t.until - GA_TID - (t.valt ?? s.now)) : undefined;
// samlingen på raden id för p, med platsen raden skulle välja (kallelse.ts, steg 16.3.499)
samlingKrok.av = (s, p, id) => {
  const r = ARBETEN.find(q => q.id === id), f = r?.samling?.fonster(s, p), v: Val = { act: 'vila', why: '', dur: 0 };
  if (!r?.samling || !f) return undefined;
  const foljder = { ...p.rngs }, gar = r.prova({ s, p, v, a: ageOf(p, s.now), lazy: 1 - duty(s, p), light: isLight(s.now) });
  p.rngs = foljder; // frågan drar ingen slump: platsen är den raden väljer när hen går dit
  if (!gar) return undefined;
  const at = v.spot ?? p;
  return { skala: r.samling.skala(), fonster: f, spot: freeNear(s, at.x, at.y) };
};
// vakten för nivåordningen (steg 16.3.89): valet prövar raderna i registrets ordning, så att ingen rad får stå före en rad med
// lägre nivå. En rad per rad som står fel; tom när ordningen stämmer (larmar i npm test, kor.ts)
export const nivaFel = (rader: readonly Arbete[] = ARBETEN) => rader.flatMap((r, i) => i > 0 && r.niva < rader[i - 1].niva ? [`${r.id} (nivå ${r.niva}) står efter ${rader[i - 1].id} (nivå ${rader[i - 1].niva})`] : []);
// raderna med poäng per nivå (steg 6.2.18)
const PASS = new Set(ARBETEN.flatMap(r => r.pass ? [r.pass] : [])); // handlingarna som är pass
// villkoren på raden, på ett ställe: tiden på dygnet, vädret och minsta åldern (steg 13.10.8)
// Åldern på raden (steg 16.3.89): utan minAlder gäller nivåns ålder (NIVA_ALDER), så att arbetet på nivå 5–8 börjar när man
// hjälper till (ALDER.hjalper) och de yngre går vidare till Fritid och leker
const NIVA_ALDER: Record<Niva, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: ALDER.hjalper, 6: ALDER.hjalper, 7: ALDER.hjalper, 8: ALDER.hjalper, 9: 0 };
// nivåerna där raderna går i fast ordning efter hur fort det kan döda (Fara, Nivåerna i fast ordning): det som gäller tas alltid,
// och hen springer direkt (Task.genast)
const NIVA_FAST: Partial<Record<Niva, true>> = { 1: true };
// samlingarnas nivå: det som valts på nivåerna före den lämnas inte för en samling (Task.fore, steg 16.3.499)
const NIVA_TILLFALLE: Niva = 3;
// nivåerna där det man väljer stillar ett behov: Nöd och Grundbehov. Uppgiften minns det (Task.behov, steg 16.3.491)
const NIVA_BEHOV: Partial<Record<Niva, true>> = { 2: true, 4: true };
const radGaller = (s: State, r: Arbete, a: number, nar: 'dag' | 'natt') => (!r.nar || r.nar === nar) && !(r.ute && nar === 'natt') && vaderTillater(s, r.vader) && a >= (r.minAlder ?? NIVA_ALDER[r.niva]);
const POANGRADER = Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => [n, ARBETEN.filter(r => r.niva === n && r.poang)])) as Record<Niva, Arbete[]>;
// den rad som har högst poäng; en rad som har sina arbetare väger VAL.fullRad. Har alla rader som gäller sina arbetare finns
// ingen vinnare, och man går till nästa nivå. Lika poäng: registrets ordning
// raderna med poäng, bäst först (steg 13.8.9): blir den bästa inte av (det den kräver saknas) prövas nästa
// En rad som är ett av arbetena i företaget p är anställd i prövas också åt ägaren (steg 16.3.239), med den vilja lönen ger
// (arbetarI i kassa.ts); är den mer värd så görs den åt hen (tj)
// slag = det raden med en chans dragit, v = det raden valde, när den vägts om för omvägen till facklan (steg 16.3.206)
interface Vagd { r: Arbete; x: number; sc: number; tj?: Tjanst; slag?: number; v?: Val }
function vinnare(c: Ctx, rader: Arbete[]): Vagd[] { return medFragor(c.s, () => vinnareNu(c, rader)); } // poängen ändrar inget i byn, så det flera rader frågar efter räknas en gång
function vinnareNu(c: Ctx, rader: Arbete[]): Vagd[] {
  const ut: Vagd[] = [];
  let ledig = false;
  for (const r of rader) {
    const eget = r.poang!(c), tj = tjanstFor(c, r.id), at = tj ? iTjanst(c.p, tj, () => r.poang!(tjanstCtx(c))) * anstVilja(c.s, c.p, tj.f) : 0, avTj = at > 0 && at >= eget - 1e-9 ? tj : undefined;
    const sc = (avTj ? at : eget) * pabudPoang(c.s, c.p, r.id, r) * (r.act ? eldLockar(c.s, r.act) : 1); // påbuden (steg 15.4.3) och en stationseld som brinner (steg 16.3.132)
    if (!(sc > 0)) continue;
    const full = r.full?.(c) ?? false;
    if (!full) ledig = true;
    ut.push({ r, x: full ? sc * VAL.fullRad : sc, sc: full ? sc * VAL.fullRad : sc, tj: avTj });
  }
  return ledig ? ut.sort((a, b) => b.x - a.x) : [];
}

const fallNamn = (m: Mjarde) => FALLOR[m.k ?? 'mjarde'].namnDen;
// fällan blir full inom VAL.vittjaTim timmar med den fångst vattnet ger (steg 13.8.3)
const snartFull = (s: State, m: Mjarde) => timTillFull(s, m) < VAL.vittjaTim;
// den närmaste fällan med fångst som ingen annan är på väg till
const mjardeAttTa = (s: State, p: Person, ok: (q: Mjarde) => boolean = () => true) => kanVittja(s).filter(q => ok(q) && !upptagen(s, p, 'vittja', q.id)).sort((x, y) => Math.hypot(x.x - p.x, x.y - p.y) - Math.hypot(y.x - p.x, y.y - p.y))[0];
// till latrinen om byn har en (steg 2.7.2, smuts.ts), annars avsides
function toaVal(s: State, p: Person, v: Val, why: string) {
  set(v, 'toa', why); v.dur = (VAL.toaMin + rnd(s, 'val', p) * VAL.toaSpann) * MIN;
  const l = latrinFor(s, p);
  if (l) { v.spot = { x: l.x + 0.5, y: l.y + 0.5 }; v.ref = l.id; v.why += '. Går till latrinen'; }
  return true;
}
// valet tillbaka till det det var före en rad som inte blev av
function aterVal(s: State, v: Val, v0: Val) { fragaAndrad(s); /* raden kan ha ändrat något på vägen, så nästa rad frågar byn på nytt */ for (const k in v) delete (v as unknown as Record<string, unknown>)[k]; Object.assign(v, v0); }
// omvägen till facklan och elden i valet på natten (steg 16.3.206): ett arbete ger lika mycket men tar längre tid, så poängen
// gångras med tiden utan omvägen (vägen dit och arbetet) delad med tiden med den. 1 utan omväg (på dagen, i ljuset, med en tänd fackla)
function omvagVikt({ s, p, v }: { s: State; p: Person; v: Val }) {
  if (isLight(s.now) || ACTS[v.act].vila || !kanLysa(s, p)) return 1;
  const at = v.spot ?? (v.mal = rundMal(v) && malStalle(s, p, v) || spotFor(s, v.act, p)), om = facklaOmvag(s, p, at);
  if (om <= 0) return 1;
  const tid = Math.hypot(at.x - p.x, at.y - p.y) / kroppFart(p, s.now) + Math.max(v.dur, MIN) / SEC; // minst en minut: det som räknas från framkomsten har ingen tid än
  return tid / (tid + om);
}
// kan p arbeta på platsen på natten? Den ligger i byn (steg 16.1.4), i ljuset eller utomhus med en fackla (steg 16.1.3); facklan
// tänds aldrig i ett rum, så där krävs en härd eller ett ljus (steg 16.3.35)
const nattPlats = (s: State, p: Person, at: { x: number; y: number }) => iByn(s, at.x, at.y) && (ljusAt(s, at.x, at.y) > 0 || kanLysa(s, p) && !roomAt(s, at.x, at.y));
// varför det raden valde inte går att göra nu (räknarens namn), eller undefined: samma frågor till varje rad
function gorsInte({ s, p, v, light }: Ctx, r: Arbete, tj?: Tjanst) {
  // blir det något av rundan (ACTS.runda) från platsen (steg 16.3.657)? Drar det hem genast och ligger inget där väljs nästa rad. Den som
  // letar har redan frågat det (letaPlats), och turen med ett mål går dit målet finns (rundMal, malStalle)
  if (ACTS[v.act].runda && !v.sok && !rundMal(v)) {
    v.spot ??= spotFor(s, v.act, p);
    if (!turKrok.gar(s, p, v, freeNear(s, v.spot.x, v.spot.y))) return 'turenGarInte';
  }
  // finns ingen väg till platsen raden valde är valet ogjort (steg 16.3.494): gången hade avbrutit det genast (gangKrok i gang.ts)
  if (v.spot && !gangKrok.nar(s, p, v, freeNear(s, v.spot.x, v.spot.y))) return 'ingenVagDit';
  // och får hen ta det arbetet ska hämta (steg 16.3.571)? Vilken handling det än är; åt ett företag är det ägarens
  if (!iTjanst(p, tj, () => kanHamtas(s, p, { ...v, phase: 'go', tx: p.x, ty: p.y, until: s.now + v.dur, carry: 0 } as unknown as Task))) return 'valUtanMaterial';
  // arbetet inne i byn görs på natten bara där det är ljust
  if (light || !r.inne) return undefined;
  const sp = v.spot ?? spotFor(s, v.act, p);
  if (iNaturen(v.act) || !nattPlats(s, p, sp)) return 'nattMorkt';
  v.spot = sp; return undefined;
}
// den som väljer om medan hen bär en möbel (nöden, svimningen) ställer ner den först, som när hen avbryts (steg 16.1.159)
export function chooseTask(s: State, p: Person) { // valet ser hela förrådet (steg 11.1.74)
  const fore = p.task;
  if (p.task?.station) avbryt(s, p);
  iTjanst(p, undefined, () => iHelaForradet(() => {
    if (!s.arbBehov) arbetsTimme(s); // ett val före timmens första räkning (bara i proven: spelets klocka har räknat den före valen, steg 16.3.492)
    valjTask(s, p);
  }));
  valVakt.lyss?.(s, p, fore);
}
// vakten i testerna för den som väljer samma sak om och om igen (src/test/valvakt.ts). fore = uppgiften hen hade innan
export const valVakt: { lyss?: (s: State, p: Person, fore: Task | undefined) => void } = {};
function valjTask(s: State, p: Person) {
  if (fangeVal(s, p)) return; // den som sitter i fängelset (steg 11.12.1, fangelse.ts)
  if (p.svimmat) { p.task = { act: 'medvetslos', phase: 'do', tx: p.x, ty: p.y, until: s.now + 30 * MIN, carry: 0, dark: false, why: 'Har svimmat' }; return; } // kan inte göra något (steg 8.2.6)
  const a = ageOf(p, s.now), light = isLight(s.now), lazy = 1 - duty(s, p);
  const v: Val = { act: 'vila', why: '', dur: (VAL.vilaMin + rnd(s, 'val', p) * VAL.vilaSpann) * MIN, paus: true }; // 20–60 min; en paus tills något annat väljs
  const c: Ctx = { s, p, v, a, lazy, light }, nar = light ? 'dag' : 'natt';
  // radens poäng följer med uppgiften (Task.poang, steg 16.3.499): en rad på Rädda till Förbättra utan poäng tas alltid och väger 1, som chansen i Rädda
  let poang = 0;
  let rad: Arbete | undefined, kortat = false, vagd = 0;
  const galler = (r: Arbete) => radGaller(s, r, a, nar); // villkoren på raden (steg 6.1.12)
  // arbetet inne i byn på natten (steg 16.1.4): raden gäller bara när platsen den valde ligger i byn och är ljus; annars är valet
  // ogjort. Skenet når ut i skogsbrynet, men ingen jagar eller hämtar ute på natten (Natten i byn, steg 16.1.140)
  // en rad som inte blev av kan ha ändrat något på vägen (tagit ett vapen, börjat en match), så de nästa frågar byn på nytt
  const prova = (r: Arbete, tj?: Tjanst) => { const blev = provaRad(r, tj); if (!blev) fragaAndrad(s); return blev; };
  const provaRad = (r: Arbete, tj?: Tjanst) => {
    const gor = () => tj ? iTjanst(p, tj, () => r.prova(tjanstCtx(c))) && atAgaren(v, tj) : r.prova(c);
    const v0 = { ...v };
    if (!gor()) return false;
    const nej = gorsInte(c, r, tj);
    if (!nej) return true;
    aterVal(s, v, v0); count(s, nej); if (nej === 'valUtanMaterial') count(s, `valUtanMaterial_${r.id}`);
    return false;
  };
  const forsok = (rader: readonly Arbete[]) => {
    for (const r of rader) {
      if (!galler(r)) continue;
      if (r.niva > 4 && light && !kortat) { v.dur *= VAL.pass; kortat = true; }
      if (r.poang) { // raderna med poäng på nivån vägs mot varandra en gång (steg 6.2.18)
        if (vagd === r.niva) continue;
        vagd = r.niva;
        const ko: Vagd[] = vinnare(c, POANGRADER[r.niva].filter(galler));
        while (ko.length) {
          const k = ko.shift()!, w = k.r, v0 = { ...v };
          if (w.vila) break;
          const slag = w.chans && !(pass && w.pass === pass) ? k.slag ??= rnd(s, 'val', p) : -1;
          if (!(slag < k.sc)) continue;
          if (k.v) aterVal(s, v, k.v); else if (!prova(w, k.tj)) continue;
          const f = k.v ? 1 : omvagVikt(c); // omvägen till facklan (steg 16.3.206)
          if (f < 1) { // raden vägs om bland dem som är kvar
            k.x *= f; k.sc *= f; k.v = { ...v };
            if (!(slag < k.sc) || ko.length && ko[0]!.x > k.x) { aterVal(s, v, v0); const i = ko.findIndex(q => q.x <= k.x); ko.splice(i < 0 ? ko.length : i, 0, k); continue; }
          }
          rad = w; poang = k.sc; return true;
        } // vinner fritiden görs inget sämre på nivån; en rad med chans tas med chansen poängen (Rädda), utom ett pass som pågår (steg 16.3.317)
        continue;
      }
      if (r.forb && !(dag(c).works && forbNu(c))) continue; // villkoren i den ordning raderna prövade dem
      const v0 = { ...v };
      if (!prova(r)) continue;
      // en rad utan poäng tas alltid, och med omvägen till facklan med chansen omvagVikt; på en nivå med fast ordning (NIVA_FAST)
      // vägs den inte mot något annat, och fritiden har vägt sina rader själv
      const f = r.vager || NIVA_FAST[r.niva] ? 1 : omvagVikt(c);
      if (f < 1 && rnd(s, 'val', p) >= f) { aterVal(s, v, v0); continue; }
      rad = r; poang = r.niva >= 5 && r.niva <= 8 ? 1 : 0; return true;
    }
    return false;
  };
  // den som håller på med ett pass (vaktpasset) fortsätter med det, och bara Fara och Nöd går före; är passet slut väljs som vanligt
  const pass = p.task && PASS.has(p.task.act) ? p.task.act : undefined;
  // hela valet är en enda fråga (fraga.ts): raderna frågar byn, och uppgiften sätts först när valet är gjort
  medFragor(s, () => { if (!pass || !forsok(ARBETEN.filter(r => r.niva <= 2 || r.pass === pass))) forsok(pass ? ARBETEN.filter(r => r.niva > 2) : ARBETEN); });
  poang = v.poang ?? poang;
  if (rad) pabudBrott(s, p, rad.id); // det ett påbud säger inte om (steg 15.4.3)
  // buden (steg 8.6.8): den troende låter bli det som är förbjudet och vilar på vilodagen. Svält och kyla går före, men kostar
  if (rad && rad.niva > 2) {
    const id = budForbjuder(s, p, v.act), tabu = id ? undefined : raddFor(s, p, v.act); // och låter bli det hen är rädd nog för (steg 8.4.10)
    if (id || tabu || (vilodagNu(s, p) && ACTS[v.act].arbete)) {
      const f = faror(c);
      if (f.svalt || f.kyla) { if (id) budBrutet(s, p, id); }
      else { const dur = v.dur; for (const k in v) delete (v as unknown as Record<string, unknown>)[k]; v.dur = dur; set(v, 'vila', id ? 'Tron förbjuder det' : tabu ? `Vill inte ${tabu}` : 'Det är vilodag'); if (tabu) count(s, 'raddUndvek'); poang = 0; } // ett tomt val: inga märken från arbetet (steg 12.1.56)
    }
  }
  // straffet skam (steg 3.5.3, styre.ts): inte det faran väljer (vargarna, tornadon, branden, vattnet) och inte det som skyddar (skamfri i ACTS)
  if (rad?.niva !== 1 && ACTS[v.act].social && !ACTS[v.act].skamfri && skams(p, s.now)) { v.act = 'skams'; v.why = 'Skäms och håller sig undan de andra'; v.spot = undefined; }
  // arbetet som behöver elden tänder den eller lägger på ved först, så att den brinner arbetet ut (ELDARBETEN, eld.ts)
  const ef = eldForst(s, p, v.act).gor;
  if (ef) { const arb = v.act; for (const k in v) delete (v as unknown as Record<string, unknown>)[k]; Object.assign(v, ef, { eldFor: arb }); count(s, ef.act === 'tanda' ? 'tandForArbete' : 'eldaForArbete'); }
  if (!v.spot && rundMal(v)) v.spot = malStalle(s, p, v); // turen går dit målet finns, närmast (steg 12.1.39)
  const sp0 = v.spot ?? v.mal ?? spotFor(s, v.act, p); let sp = freeNear(s, sp0.x, sp0.y); // aldrig i en husvägg
  if (v.viloPlats && v.act === 'vila') v.why += ' vid elden';
  // texten säger "vid elden" bara när en eld brinner nära platsen (steg 15.1.5); slocknar den byts texten (taskStep i steg.ts)
  const vidE = v.why.includes(' vid elden');
  if (vidE) v.why = eldOrd(s, v.why, sp.x, sp.y);
  if (ACTS[v.act].resurs === 'fiske') v.why = pimpelSkal(s, p, v.why, sp.x, sp.y); // hugger hen upp ett hål där, eller är det öppet (steg 16.3.649)
  const tid = v.arbete ? v.dur / rivalFlit(p, v.act) : v.dur; // arbetets tid för den flitige (steg 16.3.320)
  const ruta = annanRuta(v.act, sp0, sp); // trädet står där man inte kan stå: arbetet gäller det, från rutan bredvid (steg 16.3.550)
  p.task = { act: v.act, phase: 'go', tx: sp.x, ty: sp.y, ...(ruta !== undefined ? { ruta } : {}), until: s.now + tid + (startsOnArrival(v.act) ? GA_TID : 0), nod: farligaBehov(p), poang, valt: s.now, ...(rad && rad.niva < NIVA_TILLFALLE ? { fore: 1 as const } : {}), ...(rad && NIVA_FAST[rad.niva] ? { genast: 1 as const } : {}), ...(rad && NIVA_BEHOV[rad.niva] ? { behov: 1 as const } : {}), ...(vidE ? { eldText: true as const } : {}), ...(ACTS[v.act].framme ? { arbTid: tid } : {}), carry: 0, why: v.why, ...(v.paus && v.act === 'vila' ? { paus: true as const } : {}), dark: !light, ref: v.ref, tool: v.tool, site: v.site, sok: v.sok, tandmat: v.tandmat, fron: v.fron, hot: v.hot, falt: v.falt, sno: v.sno, ho: v.ho, gava: v.gava, skal: v.skal, hamtar: v.hamtar, fyller: v.fyller && raknarMed(s, p, v), lon: v.lon, at: v.at, brand: v.brand, kalla: v.kalla, stanna: v.stanna, hallsStill: v.hallsStill, eldFor: v.eldFor, pass: v.pass !== undefined ? s.now + v.pass : undefined };
  balteForband(s, p, p.task.act);
  vapenForst(s, p, p.task); // vapnet hämtas där det ligger, före platsen (steg 15.5.2)
  skoljForst(s, p, p.task); // den som ska vårda sköljer händerna vid vattnet på vägen, när det hinns (steg 16.3.104)
  hamtaDirekt(s, p, p.task); // stenarna och pilarna vid larmet hämtas genast (steg 15.1.189)
  if (ACTS[v.act].plats === 'station') { const st = stationFor(s, v.act, p); if (st && Math.hypot(sp.x - vidStation(st).x, sp.y - vidStation(st).y) < 2) stationBrukad(s, st); } // hur mycket stationen används (steg 9.4.8)
  if (v.act === 'samtal' && !v.spot) samtalMed(s, p); // fram till den man vill prata med (steg 4.5.6.7)
  const k = usesTool(p.task);
  const tg = k ? take(s, p, k) : undefined;
  if (k && !tg) p.task.tool = undefined; // redskapet tas i handen: det egna först (agande.ts)
  else if (tg && tg.k !== k && ACTS[v.act].redskap?.[tg.k]) p.task.tool = tg.k; // det bästa i gruppen (järnyxan före flintyxan, steg 12.2.6): arbetet följer dess rad
  // den som hämtar något tungt (virket som klyvs) tar händerna eller kälken efter vad turen ger per tid (steg 10.10.2, fordon.ts)
  const ger = ACTS[v.act].ger;
  if (v.fordon === undefined && ger && SAKER[ger]?.lyft) { const fo = valjFordon(s, p, ger, sp.x, sp.y, iHandenAv(s, p, ger)); v.fordon = fo?.g.id; v.dragdjur = fo?.d?.id; }
  if (v.fordon === undefined && v.act === 'odla' && v.tool === 'bereda') { const r = beredRedskap(s, p); if (r?.djur !== undefined) { v.fordon = r.ting; v.dragdjur = r.djur; } } // plogen och djuret, när de går fortast (steg 13.7.2)
  if (v.fordon !== undefined) taFordon(s, p, p.task, v.fordon, v.dragdjur); // kälken följer med i bördan
  seleVal(s, p); // barnet i bärselen följer med till arbetet (steg 13.2.3, barsele.ts)
  facklaVal(s, p); // den som går ut i mörkret går först och tänder en fackla vid elden, och den som inte behöver sin släcker den (ljus.ts)
}

// ett utbrott som väntar (steg 3.2.2, humor.ts), när grundbehoven är klara: den som är hungrig, törstig, fryser eller är
// trött letar mat, vatten, värme eller vila först (needs och arbetet). Den som flyr går ut i skogen, den som är elak går
// till den andra och den som slår sönder något gör det där hen står. Den som slår (handlingen har foljer i ACTS) går fram till
// den andra, och slaget landar först där (utbrottFramme i START, steg 16.3.186)
function utbrottVal(s: State, p: Person, v: Val) {
  if (!p.ubr || p.hunger < KROPP.hungrig || torstig(p, 0) || p.warm < KROPP.kallt || p.rest < KROPP.trottDag) return false;
  const u = utbrottNu(s, p);
  if (!u) return false;
  if (u.mal && ACTS[u.rad.act].foljer) utbrottStart(s, p, u.k);
  else utbrottBorjar(s, p, u.k, u.mal, u.ting, u.stn);
  set(v, u.rad.act, 'Mår mycket dåligt');
  v.dur = u.dur; v.tool = u.k; // utbrottet: symbolen över huvudet (utbIkon) och namnet (verktyg)
  if (u.mal) { v.spot = { x: u.mal.x, y: u.mal.y }; v.ref = u.mal.id; }
  else if (u.ting) { v.spot = { x: p.x, y: p.y }; v.ref = u.ting.id; }
  else if (u.stn) { v.spot = vidStation(u.stn); v.ref = u.stn.id; } // stationen eller möbeln (steg 16.1.179)
  return true;
}

// vården (steg 2.5.2, halsa.ts): platsen är den skadade, och tiden räknas från framkomsten (startsOnArrival)
function varda(s: State, p: Person, v: Val, sjalv: boolean) {
  const d = vardVal(s, p, sjalv);
  if (!d) return false;
  if (!sjalv && vardarHamtar(s, p, byId(s, d.ref)!)) { count(s, 'vardaren hamtar vatten'); return false; } // törsten är farligare än såret: raden vatten (steg 16.3.491)
  v.spot = d.spot; v.ref = d.ref; v.dur = 0; v.stanna = d.stanna || undefined; v.hallsStill = d.still ? 1 : undefined;
  return set(v, 'varda', d.why);
}

// vattensäcken (steg 2.10.1, torst.ts): till vattnet, och tiden att fylla den räknas från framkomsten (startsOnArrival)
function hamtaVatten(s: State, p: Person, v: Val, slag: 'torst' | 'odla' = 'torst') {
  const d = vattenVal(s, p, slag);
  if (!d) return false;
  v.spot = d.spot; v.ref = d.ref; v.tool = d.karl; v.dur = 0; v.falt = d.falt; v.sno = d.sno; // säcken eller en mellanstor lerkruka (steg 9.4.12)
  return set(v, 'vatten', d.why);
}

// törst (steg 2.4.1): vid vattnet, eller snö som smälts vid elden i istiden (torst.ts). false = inget vatten att nå
function ataVal(s: State, p: Person, v: Val) {
  if (!MAT.behover(s, p)) return false;
  // till den närmaste stacken där hen får ta mat, och den som inte når någon men svälter så att hen stjäl till den närmaste hen kan stjäla ur (steg 16.3.579)
  for (const [mat, why] of [[harMat, 'Är hungrig och går till maten'], [kanStjalaMat, 'Håller på att svälta ihjäl och går till andras mat']] as const) {
    if (!mat(s, p)) continue;
    if (iRackhall(p.x, p.y, () => mat(s, p))) return false;
    const dit = narmasteMed(s, p, FOOD, undefined, (x, y) => iRackhall(x, y, () => mat(s, p)));
    if (dit) { v.spot = dit; v.dur = VAL.ataMin * MIN; return set(v, 'ata', why); }
  }
  return false;
}
function dricka(s: State, p: Person, v: Val) {
  const d = drickVal(s, p);
  if (!d) return false;
  if (d.spot) v.spot = d.spot;
  if ('ref' in d) v.ref = d.ref; // krukan snön smälts i (steg 16.3.211)
  v.dur = 0; // tiden räknas från framkomsten (startsOnArrival)
  return set(v, d.act, d.why);
}

// dagen (nivå 6–9, steg 6.2.18): byns behov från timmens början (steg 6.1.12), poängen för varje arbete, bygget och om p
// arbetar alls (flit och plikt mot hur akut byn behöver arbete). Räknas första gången en rad på nivå 6–9 frågar
type Job = NonNullable<ReturnType<typeof buildJob>>;
interface Dag { fd: number; fdBy: number; fdHar: number /* med det som är på väg in */; malBy: number; wd: number; tot: number; matBuf: number; best: Act; wBy: number; wEgen: number; wFood: number; egen: number; wWood: number; wdBy: number; wdHar: number; vedMalBy: number; wVedEgen: number; vedEgen: number; wTand: number; rad: Record<'mat' | 'ved' | 'tand', { act: Act; sc: number; ex?: number }>; job?: Job; u: number; works: boolean }
// bygget väger mindre när hungern är en fara (steg 10.2.6), men inte i kylan (steg B.74); dämpningen utan yxa är borta sedan timret blev virke (steg 13.8.7)
const byggDampning = (f: Faror) => f.svalt ? VAL.byggKyla : 1;
function dag(c: Ctx): Dag {
  if (c.d) return c.d;
  const { s, p, lazy } = c, fara = faror(c), beh = arbBehov(s); // målen och arbetarna, en gång i timmen, före det som frågar lyxtaket
  const fd = r3(foodDays(s)), wd = r3(woodDays(s)), /* det som ligger i förrådet nu (steg 16.3.480) */ ai = ageIndex(s), tot = habitTotal(p);
  const w = medFragor(s, () => bestWork(s, p, fd, wd, ai, tot, fara)); // vägningen ändrar inget i byn
  // bygget (raden bygga på nivå 7) dämpas när hungern är en fara (byggDampning);
  // hur akut byn behöver arbete kommer ur maten och veden (steg 12.1.74)
  const job = buildJob(s, p);
  const u = clamp(Math.max(w.burg, (beh.vantar ?? 0) * omtanke(s, p)) / VAL.akut, 0, 1); // hur akut byn behöver arbete: maten och veden, eller allt annat som väntar (steg 16.2.1)
  const sat = Math.min(p.hunger, p.rest, p.social); // hur väl de egna behoven är fyllda
  const works = rnd(s, 'val', p) < (1 - lazy) * (VAL.flitigBas + VAL.flitigAkut * u) + lazy * sat * (VAL.latBas + VAL.latAkut * u);
  // bufferten (forradsmal.ts), med p:s aning om en hård vinter
  return c.d = { fd, fdBy: w.fdBy, fdHar: w.fdHar, malBy: w.malBy, wd, tot, matBuf: buffert(s, 'mat', p.varsel ? varselSamla(s, p) : 0), best: w.best, wBy: w.wBy, wEgen: w.wEgen, wFood: w.wFood, egen: w.egen, wWood: w.wWood, wdBy: w.wdBy, wdHar: w.wdHar, vedMalBy: w.vedMalBy, wVedEgen: w.wVedEgen, vedEgen: w.vedEgen, wTand: w.wTand, rad: w.rad, job, u, works };
}
// ett arbete under Försörjning, Tak eller Förbättra: skälet, passet, redskapen (withTools) och det som hämtas
// arbete för byns förråd: betalas ur förrådets del när lönelagen gäller, och det som bärs hem blir byns (steg 10.5.9, lon.ts)
const forByn = (c: Ctx) => { if (anstByn(c.p, 'forradet')) c.v.lon = 'forradet'; };
vaktAntalKrok.f = s => vaktHot(s);
function arbeta(c: Ctx, act0: Act, what: string, o: { tandmat?: boolean; hamtar?: string; fyller?: true; leta?: LetaSak; job?: Job } = {}) {
  const { s, p, v, lazy } = c, fl = o.leta && minns(c, `leta_${o.leta}`, () => letaPlats(s, p, o.leta!));
  if (o.leta && !fl) return false;
  const tot = dag(c).tot, act = arTand(o.hamtar) ? 'samla' : act0; // hö och grenar plockas från marken (turens mål, steg 13.10.7)
  set(v, act, what + (lazy < 0.2 ? '. Plikttrogen.' : habitShare(p, sammaMal(act), tot) > 0.25 ? '. Brukar göra det.' : p.skill[act as Skill] > 10 ? '. Skicklig på det.' : '.'));
  v.dur = (VAL.arbeteMin + rnd(s, 'val', p) * VAL.arbeteSpann) * MIN * VAL.pass;
  if (o.tandmat) v.tandmat = true;
  v.fyller = o.fyller; // turen fyller förrådet och slutar när det är fullt (turenFyllt, steg 16.3.480)
  if ((v.act === 'samla' || v.act === 'jakt') && !o.leta) v.hamtar = o.hamtar; // det jägaren hämtar (skinnet) syns för de andra (arv i projekt.ts)
  withTools(s, p, v, act, what, faror(c), o.leta && fl ? { k: o.leta, ...fl } : undefined, o.hamtar);
  if (o.job && v.act === 'falla') { v.ref = o.job.bit.hus; v.why = `${v.why} Stocken ska bli en vägg.`; } // trädet fälls för bygget
  return true;
}
// platsen vid stenarna där p letar efter k, helst i området där hen vet att det finns flinta (vet). Valet frågar det rundan frågar när hen
// är framme (rundaGar i steg.ts, steg 16.3.494): drar det hem genast, eller syns inget att gå till därifrån, går hen inte dit
function letaPlats(s: State, p: Person, k: LetaSak): { spot: { x: number; y: number }; vet: boolean } | undefined {
  const fa = flintArea(p), a = fa !== undefined ? flintSpot(s, p, (x, y) => areaOf(x, y) === fa) : undefined, spot = a ?? flintSpot(s, p);
  return spot && turKrok.gar(s, p, { act: 'samla', sok: k }, spot) ? { spot, vet: !!a || fa !== undefined } : undefined;
}
// bygget (Tak): saknas material hämtas det först
// i kylan bärs det som ruttnar in som vanligt och det andra mer sällan (steg 13.8.13); vid svält det som inte är mat mer sällan
export const baraFara = (f: { kyla: boolean; svalt: boolean }, k: string) => f.svalt && !isFood(k);
// hyllan byggplanen valt (steg B.37) är ett bygge som husen: den byggs av dem som bygger, och en åt gången
function byggHylla(c: Ctx) {
  const u = c.s.hyllPlan && !upptagen(c.s, c.p, 'bygga', t => t.tool === 'hylla') ? projektNu(c.s, c.p, 'hylla', faror(c)) : undefined;
  if (u) projektVal(c.v, u, 'Förrådet är fullt');
  return !!u;
}
function bygg(c: Ctx, job = dag(c).job!) {
  if (!job.missing) return building(c.s, c.p, c.v, job);
  const it = job.item;
  // timret är virke (steg 10.2.70): det klyvs ur en fälld stam, eller ett träd fälls först (virkets uppgift i projekt.ts)
  if (it === 'virke') {
    // går inget virke att få (ingen stam och inget träd) väntar bygget, också för den som saknar yxa (steg 13.10.6)
    const u = PROJEKT.virke!.uppgift(c.s, c.p);
    if (!u) return false;
    if (freeTools(c.s, c.p, 'yxa') > 0) { if (!villTa(c.s, c.p, u.act)) return false; projektVal(c.v, u, 'Bygget behöver virke'); return true; }
    // utan en ledig yxa görs en yxa (som i withTools), annars väntar bygget, som det som görs vid en station (steg 12.1.56)
    const f = faror(c), uy = projektNu(c.s, c.p, 'yxa', f);
    if (uy) { projektVal(c.v, uy, 'Bygget behöver virke och en yxa att klyva det med'); return true; }
    return false; // ingen yxa finns eller kan göras: bygget väntar, och p gör något annat som behövs (steg 13.8.12)
  }
  if (!it) return false;
  // det bygget saknar väljs genom registren (steg 16.3.149): en sak som görs vid en station i TILLVERKA (plankorna till trägolvet,
  // steg 10.2.90) görs där, och saknas stationen görs den först och saknas något till den går man ett steg till (arv, steg 12.1.56);
  // går det inte nu väntar bygget (förut föll det tillbaka på att samla grenar, och veden ur stammarna fyllde förrådet, steg 10.2.102)
  const skal = `Bygget behöver ${sakNamn(it).toLowerCase()}`;
  const pk = TILLVERKA_LIST.find(k => TILLVERKA[k].ger === it);
  if (pk) {
    const u = PROJEKT[pk] ? arv(c.s, c.p, pk, faror(c))?.u : undefined;
    if (!u) return false;
    projektVal(c.v, u, skal);
    return true;
  }
  // annars genom arbetet som skaffar den. Ett material som är ett eget projekt (byggstenen och leran, steg 13.8.12): bygget hämtar
  // det själv, och saknas något till det går man ett steg till (arv). Det som redan ligger i högarna vid berget körs hem (raden
  // bara) i stället för att fler bryts
  if (PROJEKT[it]) {
    const hog = (c.s.stackar ?? []).filter(q => q.k === it && garAttNa(c.s, q.x, q.y)).reduce((a, q) => a + q.n, 0);
    if (hog >= job.need) return false;
    const u = arv(c.s, c.p, it, faror(c))?.u;
    if (!u) return false;
    projektVal(c.v, u, skal);
    return true;
  }
  // det andra hämtas med arbetet i sakens rad i SAKER (skaffa.act, hamtas i projekt.ts), som det ett projekt saknar: hö och grenar
  // samlas, ved huggs, en vild ört plockas. Fattas redskapet till arbetet görs det först, och går det inte väntar bygget (arv, steg 16.3.612)
  const a = arv(c.s, c.p, it, faror(c));
  if (a?.u) { projektVal(c.v, a.u, skal); return true; }
  return !!a && hamtaSak(c, it, skal, ' till bygget', job);
}
// det som hämtas med arbetet som skaffar det (hamtas i projekt.ts), till ett projekt eller ett bygge: det sällsynta (flintan) letas
// bara av dem som raden leta ger plats åt, och finns inget att hämta i närheten väntar det, och p går vidare på nivån
function hamtaSak(c: Ctx, sak: string, skal: string, till: string, job?: Job) {
  const hamta = hamtas(sak);
  if (!hamta) return false;
  if (hamta.leta) {
    // fattas saken inte när det som bärs hem räknas med (letarNu, byns eller ägarens), går hen inte: framme hade hen vänt genast (steg 16.3.646)
    if (letarNu(c.s, { sok: sak, at: tjanstNu(c.p)?.ag } as Task) !== sak) return false;
    if (radFull(c.s, c.p, 'leta')) return false; // så många som raden leta ger plats åt, efter värdet (steg 13.8.6)
    return arbeta(c, 'samla', letaSkal(c.s, sak as LetaSak, till), { leta: sak as LetaSak });
  }
  if (rundMal({ act: 'samla', hamtar: sak }) && !malStalle(c.s, c.p, { act: 'samla', hamtar: sak })) return false; // inget att hämta i närheten
  // arbetet som kräver ett redskap (veden, arv i projekt.ts) tar av skogen som virket till bygget: den som drar åt Värna gör det mer sällan
  const yx = kravs(SAKER[sak]?.skaffa?.act) ? axeTask(c.s, c.p) : undefined;
  if (yx && !villTa(c.s, c.p, yx.act)) return false;
  arbeta(c, hamta.act, skal, { hamtar: sak, job });
  return true;
}
// projektet (Förbättra, steg 6.1.17): det mest värda projekt byn eller p saknar (projekt.ts). Fattas ett material som går att
// hämta (hamtas i projekt.ts) hämtar man det; flintan letas bara av dem som raden leta ger plats åt, de andra går vidare på nivån
// Projektet räknas en gång per val, så att poängen (dess värde) och valet blir samma sak (steg 16.3.448)
// På natten är det mest värda projektet ett som går att göra då: ett träd som ska fällas i skogen väntar till dagen och står inte
// i vägen för krukan som formas vid elden (Natten i byn, steg 16.3.445)
const projektRad = (c: Ctx) => minns(c, 'projekt', () => bastaProjekt(c.s, c.p, faror(c), false, c.light ? undefined : (act, spot) => { const at = spot ?? spotFor(c.s, act, c.p); return !iNaturen(act) && nattPlats(c.s, c.p, at) ? at : undefined; }));
// biten av Byggplanens förbättring p kan bygga på nu, en gång per val
// förbättringens värde (steg 16.3.650): nyttan Byggplanen räknade (s.forbVarde) gånger omtanken om byn, delat med det som är kvar att göra
// och hämta. En by från före steget har ingen nytta sparad och får den högsta, 1, tills nästa förbättring planeras
const forbHusVarde = (c: Ctx) => minns(c, 'forbHusVarde', () => vardePerKostnad((c.s.forbVarde ?? 1) * omtanke(c.s, c.p), bitsOf(c.s).reduce((a, b) => a + (forbKvar(b) ? bitKostnad(b) : 0), 0)));
const forbHusRad = (c: Ctx) => minns(c, 'forbHus', () => { const j = buildJob(c.s, c.p, true); return j?.bit.forb ? j : undefined; });
// skal: projektet görs för försäljningen, åt ägaren eller av ägaren själv (salj, steg 16.3.440)
function projektGor(c: Ctx, pr: ReturnType<typeof bastaProjekt>) {
  const { p, v } = c, skal = pr?.salj && 'Varorna i affären tar slut';
  if (pr?.u) { projektVal(v, pr.u, skal ?? PROJEKT[pr.k].skal ?? `Byn saknar ${PROJEKT[pr.k].namn.toLowerCase()}`); if (!skal && anstByn(p, 'byggen')) v.lon = 'byggen'; return true; }
  if (!pr?.sak) return false;
  // det som letas bland stenarna till försäljningen letas utöver byns (raden leta) och så länge det fattas ägaren (letarNu i eld.ts), vare
  // sig det är varan själv eller materialet till den
  if (skal && letas(pr.sak)) {
    if (!flintSpot(c.s, p)) return false;
    arbeta(c, 'samla', skal, { leta: pr.sak }); v.at = agareFor(p);
    return true;
  }
  if (skal && pr.k === pr.sak) return hamtaSak(c, pr.sak, skal, ''); // varan själv hämtas
  const namn = PROJEKT[pr.k].namn;
  return hamtaSak(c, pr.sak, `${namn} behöver ${sakNamn(pr.sak).toLowerCase()}`, ` till ${namn.toLowerCase()}`);
}

// Sist på Förbättra (steg 6.2.15): förråden fylls mellan bufferten och taket i FORRADSMAL. Först det arbete p helst gör om dess
// förråd är under taket, sedan maten, veden och materialen som plockas (grenar och hö). Är alla vid taket finns inget kvar
// att göra, och tiden blir fritid (undefined)
// maten har nått taket när den räcker så länge, eller när all mat, också den som ruttnar först, skulle räcka så länge: då ger
// mer mat bara mer som ruttnar
// varor att byta med handlaren (steg 10.5.13): handelsmålet (handelsMalRakna i handel.ts) säger slaget och hur många; p gör
// det om hen kan. Repet tvinnas till bufferten plus målet, redskapet görs som andra redskap (handelTask i redskap.ts). Svarar
// det som sätter valet, eller inget
export function handlarVaraVal(s: State, p: Person): ((v: Val) => void) | undefined {
  const m = s.handelsMal;
  if (!m) return undefined;
  if (m.k === 'rep') {
    if (!knows(p, 'rep') || amountOf(s, 'rep') >= villHaAv(s, 'rep') + m.till || getable(s, p, 'torrgras') < SAKER.rep!.skaffa!.av!.torrgras! + eldReserv(s, 'torrgras') || !enTill(s, 'tvinna', p)) return undefined;
    return v => set(v, 'tvinna', 'Byn har det den behöver. Tvinnar rep att byta med handlaren.');
  }
  const u = handelTask(s, p, m.k);
  if (!u) return undefined;
  return v => projektVal(v, u, `Byn har det den behöver. Gör ${sakNamn(m.k).toLowerCase()} att byta med handlaren`);
}
// egen lust till arbetet w: färdigheten och egenskapen som hjälper, gånger vanan, som räknas över alla sätt att nå arbetets
// mål (steg 16.3.528, sammaMal i handlingar.ts): den som brukar hugga ved har vana vid ved
export const arbetsLust = (s: State, p: Person, w: Act, tot = habitTotal(p)) => (VAL.lustBas + p.skill[w as Skill] + stat(p, ACTS[w].egenskap!, s.now) / VAL.lustEgenskap) * (1 + VAL.lustVana * habitShare(p, sammaMal(w), tot)) * smakDrag(p, [w]); // och smaken (steg 3.3.5)
// så mycket ledarens påbud om torkat ändrar chansen att torka (1 = som utan påbud; styre.ts visar det i procent)
export const torkAndel = (v: number) => 1 + VAL.torkPabud * v;
torkAndelKrok.f = torkAndel; // påbudets verkan (steg 15.4.1)
// Rädda (steg 16.3.87): radens poäng ur timmarna tim tills dess sak blir dålig, raddaTim / tim, gånger gang; det som ligger
// ute också efter vad det är värt (varde 0–1, steg 10.2.6). Poängen är chansen att raden blir av (Arbete.chans). Det som inte
// har en egen tid (kroppen, fiendens saker, djuret som går utanför hagen och djuret som ska avlivas) räknas som det som blir
// dåligt inom raddaTim: det tas alltid, efter det som blir dåligt fortare. Festen (gropKvar), det hungriga djuret (svaltKvar)
// och vattenhon (hoKvar) har sina egna timmar
const raddaPoang = (tim = VAL.raddaTim, gang = 1, varde = 0) => gang * Math.max(varde, VAL.raddaTim / tim);
// det en rad på Rädda, projektet eller husen räknat fram räknas en gång per val, så att poängen och valet blir samma sak (som Ctx.fb
// på Förbättra)
const minns = <T,>(c: Ctx, id: string, f: () => T): T => { const m = (c.rd ??= {}); return (id in m ? m[id] : (m[id] = f())) as T; };
// det som ligger ute bärs in efter hur snart det blir dåligt och vad det är värt (steg 10.2.6); vid svält bärs maten först
// (det andra väger som om det låg längre bort, haulJob), och det andra är mindre värt så länge byn svälter (VAL.baraKyla).
// Virket bär bara den som orkar lyfta det (steg 10.2.89); det tunga körs på kälken när turen ger mer per tid så (steg 10.10.2,
// fordon.ts), och det ingen orkar bära bara på den. Den som svälter tar först maten som ligger ute och som hen får äta av (mat, skaffaMat)
const baraRad = (c: Ctx) => minns(c, 'bara', () => {
  const { s, p } = c, f = faror(c);
  const tar = farTaUr(s, p), mat = p.hunger <= 0 && s.stackar?.length ? haulJob(s, undefined, true, a => !!a.ute && isFood(a.k) && ataKan(s, p, a.k) && stacksOf(s).some(q => q.x === a.x && q.y === a.y && q.k === a.k && tar(q))) : undefined;
  const gt = mat ?? (s.stackar?.length ? haulJob(s, undefined, f.svalt) : undefined);
  if (!gt) return undefined;
  const iHand = iHandenAv(s, p, gt.k), fo = valjFordon(s, p, gt.k, gt.x, gt.y, iHand, stackPa(s, gt.x, gt.y, gt.k));
  if (!iHand && !fo) return undefined;
  return { gt, fo, mat: !!mat, sc: raddaPoang(timKvar(s, a => !isStored(s, a.x, a.y)), baraFara(f, gt.k) ? VAL.baraKyla : 1, (vardeUte(s) + vardeIFel(s, gt)) / VAL.baraVarde) };
});
// arbetet på familjens fält: den som svälter skördar först den mogna grödan som är mat (mat, skaffaMat)
const faltRad = (c: Ctx) => minns(c, 'faltArbete', () => { const mat = c.p.hunger <= 0 ? faltNu(c.s, c.p, false, matRuta) : undefined, u = mat ?? faltNu(c.s, c.p, false); return u && { ...u, mat: !!mat }; });
const faltRadda = (c: Ctx) => minns(c, 'falt', () => c.a >= ALDER.vuxen ? faltNu(c.s, c.p, true) : undefined);
const slaktRad = (c: Ctx) => minns(c, 'slakta', () => c.a >= ALDER.vuxen ? bearbetbart(c.s, c.p, 'slakta', faror(c)) : undefined); // barnen slaktar inte
const rensaRad = (c: Ctx) => minns(c, 'rensa', () => c.a >= ALDER.rensar ? bearbetbart(c.s, c.p, 'rensa', faror(c)) : undefined);
const vittjaRad = (c: Ctx) => minns(c, 'vittja', () => c.a >= ALDER.vuxen ? mjardeAttTa(c.s, c.p, q => snartFull(c.s, q)) : undefined);
// arten som slaktas eller rensas: timmarna tills den i lagret blir dålig. Görs redskapet först (steg 16.3.604) räknas den tiden med: poängen
// gånger den del av tiden som är själva arbetet. Åt ett företag räknas också hur mycket som fattas av varorna djuret ger, som koka_mat
const bearbetPoang = (c: Ctx, b: Bearbetas | undefined) => {
  if (!b) return 0;
  const tid = bearbetTid(c.s, c.p, b.art), forst = (b.sak ? VAL.arbeteMin + VAL.arbeteSpann / 2 : b.forst?.min ?? 0) * MIN, tj = tjanstNu(c.p);
  return raddaPoang(timKvar(c.s, lagratFar(c.s, c.p, k => k === b.art.sak, farHjalpaUr(c.s, c.p))), tid / (tid + forst), tj ? foretagBrist(c.s, tj.ag, slaktVaror(b.art)) : 0);
};
// arbetet, eller turen efter det som fattas till dess redskap: ute och i dagsljus, som annat som hämtas (projektRad)
const bearbetaRad = (c: Ctx, b: Bearbetas, why: string) => { if (b.sak) return c.light && hamtaSak(c, b.sak, why, ` till ${b.till}`); processTask(c.s, c.p, c.v, b, why); return true; };
// värdet av det som ligger ute, går att nå och inte är i lagret (steg 10.2.6): det som inte ruttnar bärs in efter vad det är värt
function vardeUte(s: State) { let v = 0; for (const a of s.stackar ?? []) if (a.n > 0 && !isStored(s, a.x, a.y) && garAttNa(s, a.x, a.y)) v += grundvarde(a.k) * a.n; return v; }
// det jobbet sorterar (maten bland materialet) är också värt att bära, fast det ligger i ett lager: värdet av stacken på rutan.
// Det som ligger bredvid lagret eller bara kan flyttas närmare elden räknas som lagrat
function vardeIFel(s: State, gt: { x: number; y: number; k: string }) {
  const x = Math.floor(gt.x), y = Math.floor(gt.y), zi = zoneAt(s, x, y);
  if (zi < 0 || allows(zonesOf(s)[zi], gt.k)) return 0;
  let v = 0; for (const a of s.stackar ?? []) if (a.x === x && a.y === y && a.k === gt.k) v += grundvarde(a.k) * a.n;
  return v;
}
// det som ligger i lagret och är av en sort som k godtar
const lagrat = (s: State, k: (k: string) => boolean) => (a: { k: string; x: number; y: number }) => k(a.k) && isStored(s, a.x, a.y);
// ... och det av det som p får ta (farTaUr i lager.ts): det arbetet kan rädda (steg 16.3.497)
const lagratFar = (s: State, p: Person, k: (k: string) => boolean, far = farTaUr(s, p)) => { const l = lagrat(s, k); return (a: Stack) => l(a) && far(a); };
// det arbete byn behöver mest just nu, vägt mot egen lust och vana. burg = hur mycket det mest behövda behövs
// det mjuka taket (steg 10.2.4): från bufferten (b) sjunker behovet från min till minMatt vid taket (tak), och därefter vidare
// som (tak / x)², aldrig tvärt till noll. Fritiden (VAL.forbFritid på Förbättra) väger mot det
const mjuktTak = (x: number, b: number, tak: number, min: number, minMatt: number) => x <= tak ? min - (min - minMatt) * (x - b) / Math.max(1e-9, tak - b) : minMatt * (tak / x) ** 2;
// hur mycket p vill ha mer av materialet k (steg 13.8.4, 15.1.45): fullt upp till bufferten, sedan ner mot vedens minMatt vid
// taket och vidare mot noll, som det mjuka taket. Det andra redan bär hem (pavag) räknas med. Samma fråga för varje arbete som ger
// ett material, så att ingen skaffar det över taket (grenarna som bränsle också, MATERIALMAL.grenar).
// Bufferten per jag (steg 16.3.91), som maten: byns del mot det byn äger, gånger omtanken om byn, och familjens del mot det
// familjen äger (fullt under den, sedan inget), vägda efter hur stor del av det som hämtas som går till byn (andelen a)
export function materialKvar(s: State, p: Person, k: Materialslag, pavag = 0) {
  const j = materialJag(s, p, k), V = FORRADSMAL.ved, har = j.by + pavag;
  const by = har <= j.bBy ? 1 : mjuktTak(har, j.bBy, j.takBy, 1, V.minMatt / V.min);
  return by * omtanke(s, p) * j.a + (j.fam < j.bFam || j.jag < j.bJag ? 1 : 0) * (1 - j.a);
}
// hur mycket p vill ha k, det som ett matarbete ger utöver maten (steg 16.2.8): efter det som fattas av förrådets buffert per jag
// (byns del gånger omtanken om byn och familjens del, som materialKvar), eller det projekten saknar när de som redan hämtar det
// (ute) inte räcker. Max och inte summa: repets buffert är redan det projekten saknar
export function materialVikt(s: State, p: Person, k: string, ute: number) {
  const om = omtanke(s, p), brist = (har: number, b: number) => b > 0 ? clamp(1 - har / b, 0, 1) : 0;
  const j = arMaterial(k) ? materialJag(s, p, k) : undefined, forrad = j ? brist(j.by, j.bBy) * om * j.a + Math.max(brist(j.fam, j.bFam), brist(j.jag, j.bJag)) * (1 - j.a) : 0;
  const ps = s.projektSaknar?.[k], projekt = ps && ps.n - ute >= 1 ? ps.b : 0;
  return FORRAD.behovTomt * Math.max(forrad, om * VAL.akutProjekt * projekt);
}
// hur mycket byn vill ha mer av maten eller veden: fullt upp till bufferten, sedan det mjuka taket mot lyxtaket och vidare mot
// noll (jagVikt, gånger radens min). Taket är byns del av lyxtaket, aldrig större än lagret rymmer (steg 16.3.90)
const resursKvar = (k: Resurs, by: number, malBy: number, takBy: number) => { const M = FORRADSMAL[k]; return malBy <= 0 ? M.minMatt / M.min : by <= malBy ? 1 : mjuktTak(by, malBy, takBy, 1, M.minMatt / M.min); };
// hur mycket byn vill ha mer av materialet arbetet act ger (steg 16.1.101): efter sitt tak (materialKvar), för de material som har ett
// (raderna i MATERIALMAL). Det andra redan bär hem (pavag) räknas med. Annat arbete, också det som ger mat, är fullt värt det man kan
// lära sig av det (steg 16.3.483). Ett ställe för alla arbeten som väljs för något annat än varan (tekniken)
export function varansKvar(s: State, p: Person, act: Act, pavag = 0) {
  const k = ACTS[act].ger;
  return k && arMaterial(k) ? materialKvar(s, p, k, pavag) : 1;
}
// det som är på väg in av k (fylla_, tekniken, maten och veden)
const pavagAv = (s: State, p: Person, k: string, barBara = false) => pavagIn(s, p, h => h[k] ?? 0, barBara);
// det av materialet k som valet räknar som på väg in (steg 16.3.645), samma gräns som jagVikt har för maten och veden: är byn under sin buffert
// också med det de andra redan bär (och bar, det p själv bär) räknas bara det, annars också det de är ute efter
function pavagMaterial(s: State, p: Person, k: string, bar = 0) {
  const bars = pavagAv(s, p, k, true), under = arMaterial(k) && underBuffert(s, k, bars + bar);
  return { in: under ? bars : pavagAv(s, p, k), under };
}
// allt på väg in i förrådet, räknat med tal: det de andra bär eller är ute efter, och det som ligger utanför lagret och ska bäras in (steg
// 16.3.578). Den som ska hämta en sådan hög bär den inte än, så den räknas en gång
function pavagIn(s: State, p: Person, tal: (h: Record<string, number>) => number, barBara: boolean) {
  const ute: Record<string, number> = {}, hog = attBaraIn(s); for (const k in hog) somMat(ute, k, hog[k]!);
  return living(s).reduce((n, q) => n + (q !== p && q.task ? tal(pavagHos(s, q, barBara)) : 0), tal(ute));
}
// n av slaget k läggs till ut; ett djur räknas som maten det blir. Svarar hur mycket mat det är
function somMat(ut: Record<string, number>, k: string, n: number) {
  const av = matAv(k), sl = Object.keys(av); let mat = 0;
  for (const j of sl) { ut[j] = (ut[j] ?? 0) + n * av[j]!; mat += n * av[j]!; }
  if (!sl.length) ut[k] = (ut[k] ?? 0) + n;
  return mat;
}
// det q har på väg in i förrådet (steg 16.3.480): det hen redan bär, eller det hen är ute efter om det är mer, aldrig båda. Hen kan
// komma hem med mindre, så det är högst en börda: så mycket hen kan bära av det turen gäller (och högst det stammen har kvar), eller
// maten som arbetet med redskapet brukar ge på den tid som är kvar av passet (perTimme). Ett djur räknas som maten det blir.
// Det som hämtats ur förrådet till ett arbete är inte på väg in. Den som flyttar högar (fältet flyttar) har det hen bär på väg in: det som
// lyftes i förrådet räknas som det räknades där, så att förrådet inte ser mindre ut medan högen flyttas (steg 16.3.578)
const INGET: Record<string, number> = {};
const barIn = (t: Task) => { const d = ACTS[t.act]; return !!d && !!(d.behov || d.arbete && d.ger || d.flyttar) && !(t.hamta || t.hamtad || t.site); }; // turen bär in något i förrådet
function pavagHos(s: State, q: Person, barBara = false): Record<string, number> { return iFraga(s, `pavag${q.id}${barBara ? 'b' : ''}`, () => pavagHosNu(s, q, barBara)); }
function pavagHosNu(s: State, q: Person, barBara: boolean): Record<string, number> {
  const t = q.task, d = t && ACTS[t.act];
  if (!t || !d || !barIn(t)) return INGET;
  const bar = loadOf(t); if (t.urForradet) return bar;
  const ut: Record<string, number> = {}, mat = matTur(t); let burenMat = 0;
  for (const k in bar) burenMat += somMat(ut, k, bar[k]!);
  for (const h of kastHamtar(t)) burenMat += somMat(ut, h.k, h.n); // det fällda djuret som ligger kvar är hens
  if (barBara || t.phase === 'back') return ut; // på väg hem: det hen bär
  if (mat) {
    const n = perTimme(s, t.act, t.tool) * Math.max(0, t.until - s.now) / HOUR; if (n <= burenMat) return ut;
    const fangst = matFangst(s, t.act, t.tool);
    for (const k in ut) if (isFood(k)) delete ut[k];
    for (const k in fangst) ut[k] = n * fangst[k]!;
  } else if ((d.runda || d.takt) && !t.tandmat && !t.sok && !t.fron) {
    const k = t.hamtar ?? d.ger!; ut[k] = Math.max(ut[k] ?? 0, Math.min(bordaAv(s, q, k), stamHar(s, t) ?? Infinity));
  }
  return ut;
}
// bördorna som läggs i förrådet före p:s (pavagIn), var och en så stor som den är när den läggs och varje slag för sig (platsHemma, steg 16.3.645): det en
// person har på väg in, delat i fulla bördor när passet ger mer än så, och högarna som ska bäras in i de bördor p skulle bära dem
interface Last { k: string; n: number }
function lasterIn(s: State, p: Person, barBara: boolean): Last[] {
  return iFraga(s, `laster${p.id}${barBara ? 'b' : ''}`, () => {
    const ut = living(s).flatMap(q => q !== p && q.task ? lasterHos(s, q, barBara) : []), hog = attBaraIn(s);
    for (const k in hog) for (let kvar = hog[k]!, en = Math.max(1, bordaAv(s, p, k)); kvar > 1e-9; kvar -= en) ut.push(...laster(k, Math.min(kvar, en)));
    return ut;
  });
}
const laster = (k: string, n: number): Last[] => { const h: Record<string, number> = {}; somMat(h, k, n); return Object.keys(h).map(j => ({ k: j, n: h[j]! })); };
function lasterHos(s: State, q: Person, barBara: boolean): Last[] {
  return iFraga(s, `lasterHos${q.id}${barBara ? 'b' : ''}`, () => {
    const h = pavagHos(s, q, barBara), t = q.task!, bar = pavagHos(s, q, true); let en = Infinity;
    if (h !== bar && matTur(t)) { const f = fullTur(s, q, t); en = Math.max(1, somMat({}, f.k, f.n)); }
    return Object.keys(h).flatMap(k => { const ut: Last[] = [], hel = Math.max(en, bar[k] ?? 0); for (let kvar = h[k]!; kvar > 1e-9; kvar -= hel) ut.push({ k, n: Math.min(kvar, hel) }); return ut; });
  });
}
// p:s aning om en hård vinter: så mycket större buffert vill hen ha (bestWork, turenFyllt)
const anar = (s: State, p: Person) => p.varsel ? varselSamla(s, p) : 0;
// byn har mindre av resursen k än sin buffert, också med det som bärs dit (bar, i dygn): samma gräns som jagVikt frågar när någon väljer
const underByns = (s: State, p: Person, k: Resurs, bar = 0) => { const R = FORRADSMAL[k], a = s.delning?.andel ?? 1; return r3(R.haller(s)) * R.bynsAndel(s) + bar * a < buffert(s, k, anar(s, p)) * a; };
// det som är på väg in av resursen k (pavagIn), i dygn som det räcker (radens behov säger slagen och vad ett av dem fyller); barBara =
// bara det de redan bär (turenFyllt)
function pavagDygn(s: State, p: Person, k: Resurs, barBara = false) { return iFraga(s, `pavagDygn${p.id} ${k}${barBara ? ' b' : ''}`, () => pavagDygnNu(s, p, k, barBara)); }
function pavagDygnNu(s: State, p: Person, k: Resurs, barBara: boolean) {
  return pavagIn(s, p, h => iResurs(k, h), barBara) / Math.max(1e-9, FORRADSMAL[k].perDygn(s));
}
const iResurs = (k: Resurs, h: Record<string, number>) => { const { slag, per } = FORRADSMAL[k].behov(); let n = 0; for (const j in h) if (slag.includes(j)) n += h[j]! * (per?.[j] ?? 1); return n; };
// resursen materialet k också är (grenarna är bränsle): över sin egen buffert tar det av samma plats och har samma lyxtak
const ocksaResurs = (s: State, p: Person, k: string, bar = 0) => arMaterial(k) && pavagMaterial(s, p, k, bar).under ? undefined : resursAv(k);
// det turen t fyller förrådet mot (steg 16.3.480): materialet den hämtar, i saker, och maten eller veden, i dygn. har = det som ligger i
// förrådet och det de andra har på väg in (barBara, och för materialet under sin buffert: bara det de redan bär, steg 16.3.645), alla = det som ligger
// där och allt de andra har på väg in, bar = det p själv bär, en = en sak till, tak = det förrådet vill ha och rymmer. Under bufferten är taket
// bara det som får plats hemma, och det som fattas för den närmaste tiden räknas mot det som redan bärs hem. Ett material under sin buffert har
// två rader: det förrådet vill ha, mot det som bärs, och platsen hemma (rum), mot allt på väg in
interface Fyllmatt { id: string; har: number; alla: number; bar: number; en: number; tak: number; at?: number; rum?: true }
// så mycket av p:s börda (borda) av slaget k som får plats hemma när bördorna som är på väg in har lagts, i saker (platsHemma). iK = så många av slaget k som något på väg in, eller det
// som läggs ut vid ett byte, motsvarar: byts mat mot mat ryms bara skillnaden
function rumFor(s: State, p: Person, k: string, borda: number, barBara: boolean, iK: (h: Record<string, number>) => number) {
  const v = vemsTur(s, p), fore = lasterIn(s, p, barBara).map(l => iK({ [l.k]: l.n })).filter(n => n > 1e-9), h = platsHemma(s, k, borda, v.by ? [] : familjOf(s, p.id), v, iK, fore);
  return h.inne + h.bredvid;
}
// det av resursen r som ligger utanför förrådet och går att nå, i resursens enhet: ett djur räknas som maten det blir (somMat)
const uteUtanPlats = (s: State, r: Resurs) => iResurs(r, stacksOf(s).reduce<Record<string, number>>((h, a) => { if (!isStored(s, a.x, a.y) && garAttNa(s, a.x, a.y)) somMat(h, a.k, a.n); return h; }, {}));
// full = en full börda av det turen ger (turBorda): platsen frågas för den, eller för det p bär och en sak till om det är mer
function fyllmatt(s: State, p: Person, t: Pick<Task, 'act' | 'hamtar'>, bar: Record<string, number>, barBara: boolean, full: Record<string, number> = {}): Fyllmatt[] {
  const k = t.hamtar, ut: Fyllmatt[] = [];
  if (k && arMaterial(k)) {
    const n = amountOf(s, k), v = pavagMaterial(s, p, k, bar[k]), allt = pavagAv(s, p, k, barBara), matt = { id: k, har: n + (barBara ? allt : v.in), alla: n + allt, bar: bar[k] ?? 0, en: 1, tak: Math.ceil(materialTak(s, k)) };
    ut.push(matt);
    // platsen räknas som matens och vedens under bufferten: med allt de andra har på väg in, så att två inte fyller samma plats (steg 16.3.645)
    if (v.under) ut.push({ ...matt, har: n + allt, tak: n + allt + rumFor(s, p, k, Math.max(full[k] ?? 0, matt.bar + 1), barBara, h => h[k] ?? 0), rum: true });
  }
  const ger = k ?? ACTS[t.act].ger, r = (k ? undefined : ACTS[t.act].behov) ?? (ger ? ocksaResurs(s, p, ger, bar[ger]) : undefined);
  if (!r) return ut;
  const dygnNu = iFraga(s, `nu ${r}`, () => FORRADSMAL[r].nu(s));
  const per = Math.max(1e-9, iFraga(s, `per ${r}`, () => FORRADSMAL[r].perDygn(s))), burna = iResurs(r, bar) / per;
  // samma gräns som jagVikt frågar: är byn under sin buffert också med det som redan bärs hem fattas det (under), hur många andra som än är ute efter
  // mer (steg 16.3.645). Platsen hemma räknas med allt de andra har på väg in, så att två inte fyller samma plats
  const bars = pavagDygn(s, p, r, true), under = underByns(s, p, r, bars + burna), allt = barBara ? bars : pavagDygn(s, p, r);
  const nu = dygnNu, har = nu + allt, en = ger ? iResurs(r, { [ger]: 1 }) / per : 0, matt = { id: r, har, alla: har, bar: burna, en };
  // under byns buffert, och för den som saknar egen mat eller ved, är taket det som får plats hemma av det turen ger, och det p äter direkt (steg 16.3.593).
  // Det som fattas för den närmaste tiden (radens snart, steg 16.3.641) fattas byn också när lagret är fullt: det som då läggs utanför får lagret att växa, och äts när det burits in.
  // Platsen frågas för det slag turen ger (ger): vittjan vet inte vad som sitter i snaran och ryssjan, och räknar med alla platserna
  const egen = !k && (s.delning?.andel ?? 1) < 1 && jagVikt(s, p, r, nu, 0).wEgen > 0;
  if (under || egen) {
    const at = direktAtgang(s, p, FORRADSMAL[r].behov()) / per;
    // Det räknas mot det som redan ligger ute utan plats, så att ingen går ut när högen där räcker så länge
    const snart = (FORRADSMAL[r] as Forradsmal).snart ?? 0, snartTak = nu + bars < snart ? snart - uteUtanPlats(s, r) / per + allt - bars : 0;
    // byns brist gäller upp till bufferten, också när lagret är fullare än så av annat, och över den bara det platserna rymmer, som i grenen nedan
    const plats = egen ? Infinity : Math.max(buffert(s, r, anar(s, p)), iFraga(s, `platsNu ${r}`, () => platsNu(s, r)));
    if (en > 0 && !k) {
      const iGer = (h: Record<string, number>) => iResurs(r, h) / per / en, rum = en * rumFor(s, p, ger!, Math.max(iGer(full), burna / en + 1), barBara, iGer);
      ut.push({ ...matt, at, tak: Math.max(Math.max(har, Math.min(plats, har + rum)) + at, snartTak) });
    } else ut.push({ ...matt, tak: Math.max(plats, snartTak) });
    return ut;
  }
  ut.push({ ...matt, tak: Math.min(nu + jagRum(s, r, vemsTur(s, p), anar(s, p)), iFraga(s, `platsNu ${r}`, () => platsNu(s, r))) }); // upp till taket per jag (jagRum)
  return ut;
}
// så fullt räknar den som väljer turen med att förrådet blir, med det de andra har på väg in (fyller i uppgiften). Avrundat uppåt, för
// den sparade byn har tre decimaler
const raknarMed = (s: State, p: Person, t: Pick<Task, 'act' | 'hamtar'>) => Object.fromEntries(fyllmatt(s, p, t, INGET, false).map(m => [m.id, Math.ceil(m.alla * 1000) / 1000]));
// fylld (steg 16.3.480, 16.3.578): det som ligger i förrådet nu, det som är på väg in (det de andra redan bär och det som ska bäras in från
// marken), det p själv bär och en sak till går över taket. Då går p hem med det hen har, i stället för att fylla händerna. Den som inget har
// än räknar med det valet redan visste (fyller): valdes turen fast förrådet var fullt, eller skulle bli det av det de andra är ute efter, får
// hen ta en sak, så att ingen går hem tom för det. Bara turen som valts för att fylla förrådet frågar: den som är ute för något annat (en
// teknik, ett bygge, tändmaterialet) går sitt pass ut
// Svaret sparas på uppgiften över slagen (steg 16.3.652) och räknas om när det byn räknar med ändras: förrådet, bygget, bördorna (fyllNyckel) och, för
// matens hållbarhet, förbrukningen och hungern, som ändras långsamt med tiden, varje ny minut. Samlaren frågar för varje ruta hen prövar
const fyllda = new WeakMap<Task, { by: State; nyckel: string; v: boolean }>();
export function turenFyllt(s: State, p: Person, t: Task) {
  if (!t.fyller) return false;
  const nyckel = fyllNyckel(s, p, t), c = fyllda.get(t); if (FYLLKOLL.pa) FYLLKOLL.fragor++;
  if (c && c.by === s && c.nyckel === nyckel) return fragaKoll(`turenFyllt för ${p.name}`, c.v, () => turenFylltNu(s, p, t));
  const v = turenFylltNu(s, p, t); if (FYLLKOLL.pa) FYLLKOLL.n++;
  fyllda.set(t, { by: s, nyckel, v });
  return v;
}
export const FYLLKOLL = { pa: false, fragor: 0, n: 0 }; // så många gånger det frågats och svaret räknats från början när pa är på (scenariot fyllminne)
const bordan = (t: Task) => { let n = `${t.act}`; for (const k in t.items) n += ` ${k}${t.items[k]}`; n += ` ${t.carry || 0}`; for (const h of kastHamtar(t)) n += ` ${h.k}${h.n}`; return n; };
const attNr = new WeakMap<object, number>(); let attN = 0; // svaret om högarna är samma objekt så länge det gäller (attBaraIn): numret säger vilket
function fyllNyckel(s: State, p: Person, t: Task) {
  const hog = attBaraIn(s); let h = attNr.get(hog); if (!h) attNr.set(hog, h = ++attN);
  let n = `${lagerVersion()} ${s.byggV ?? 0} ${s.delning?.andel ?? 1} ${p.varsel ? 1 : 0} ${t.hamtar ?? ''} ${Math.floor(s.now / MIN)} ${h} ${living(s).length} ${bordan(t)}`;
  for (const q of living(s)) if (q !== p && q.task && barIn(q.task)) n += `|${bordan(q.task)}${q.task.urForradet ? 'u' : ''}`; // bara det de andra bär in räknas (pavagHos)
  return n;
}
function turenFylltNu(s: State, p: Person, t: Task) {
  const f = t.fyller!;
  return medFragor(s, () => fyllmatt(s, p, t, pavagHos(s, p, true), true, turBorda(s, p, t))).some(m => {
    const harEn = m.bar > 0 && m.bar >= m.en - 1e-9;
    return m.har + m.bar + m.en > (harEn ? m.tak : Math.max(m.tak, (f[m.id] ?? 0) + m.en)) + 1e-9;
  });
}
// en full börda av det turen t ger (fullTur); ett djur räknas som maten det blir
function turBorda(s: State, p: Person, t: Pick<Task, 'act' | 'hamtar' | 'ting'>) { const { k, n } = fullTur(s, p, t), full: Record<string, number> = {}; somMat(full, k, n); return full; }
// så stor del av en full börda av det turen t ger (turBorda) som fattas i förrådet upp till taket, när det andra har på väg in är
// borträknat (steg 16.3.585; det som fattas under byns buffert räknas mot det de redan bär, steg 16.3.645): 1 när en full börda ryms, och för den som är hungrig och inget har, för det hen äter genast är hela hens behov (at, steg 16.3.593). Är turen till två mått (grenarna är också bränsle) gäller det
// som är fullast
export function turDel(s: State, p: Person, t: Pick<Task, 'act' | 'hamtar' | 'ting'>) {
  const full = turBorda(s, p, t), matt = fyllmatt(s, p, t, INGET, false, full).filter(m => m.rum || !arMaterial(m.id) || m.har >= materialBuffert(s, m.id));
  if (!matt.length) return 1;
  const iMatt = (id: string) => arMaterial(id) ? full[id] ?? 0 : iResurs(id as Resurs, full) / Math.max(1e-9, FORRADSMAL[id as Resurs].perDygn(s));
  return clamp(Math.min(...matt.map(m => m.at ? 1 : (m.tak - m.har) / Math.max(1e-9, iMatt(m.id)))), 0, 1);
}
// ryms ingen full börda till av det turen fyller förrådet med? Då är passet slut när hen lämnat sin börda, och hen väljer om (passetKlart i steg.ts)
export const turenKlar = (s: State, p: Person, t: Task) => !!t.fyller && turDel(s, p, t) < 1;
// turens värde mot en full turs (steg 16.3.585): vägen är lika lång hur lite man än bär, så den som bara får plats med en del av en börda får
// ut mindre av sin tid. Raderna som fyller förrådet gångrar sin poäng med det
const turVikt = (c: Ctx, t: Pick<Task, 'act' | 'hamtar'>) => minns(c, `tur_${t.act}_${t.hamtar ?? ''}`, () => {
  return turGang(turDel(c.s, c.p, { act: t.act, hamtar: t.hamtar }));
});
// arbetstimmarna en full tur tar p, för varje behov byn mäter för sig (steg 16.3.650): maten efter byns mätta portioner i timmen
// (perTimme), veden efter stammen eller trädet p skulle ta (vedTimmar). undefined: turen räknas som annat, efter sakens grundvärde
const TURTIMMAR: Record<Resurs, (c: Ctx, t: Pick<Task, 'act' | 'hamtar'>, r: Resurs) => number | undefined> = {
  mat: (c, t, r) => { if (t.hamtar) return undefined; const { s, p } = c, tool = redskapFor(s, p, t.act, faror(c)).tool; return iResurs(r, turBorda(s, p, t)) / perTimme(s, t.act, tool) / kunnaFart(s, p, t.act, tool); },
  ved: ({ s, p }) => { const v = vedTimmar(s, p); return v === undefined ? undefined : v * fullTur(s, p, { act: 'hugga' }).n; },
};
// arbetet på platsen med vägen dit och hem (turGang)
const platsTid = (tim: number) => tim / (1 - VAL.turGang);
// det en full tur kostar p i arbetstimmar, med samma mått som projektens kostnad. Det som inte har en rad i TURTIMMAR räknas efter
// sakens grundvärde, som räknar arbetet på platsen och inte vägen dit (turGang). Den skicklige gör turen på kortare tid
const turKostnad = (c: Ctx, t: Pick<Task, 'act' | 'hamtar'>) => minns(c, `kostar_${t.act}_${t.hamtar ?? ''}`, () => {
  const { s, p } = c, b = ACTS[t.act].behov, tim = b && TURTIMMAR[b](c, t, b);
  if (tim !== undefined) return tim * ARBETE;
  const { k, n } = fullTur(s, p, t);
  return platsTid(n * grundvarde(k)) / kunnaFart(s, p, t.act);
});
// en tur mätt i det den ger (portionerna av ett behov, annars sakerna) och det den kostar i arbetstimmar: helTur är en full börda
interface Turmatt { ger: number; kostar: number }
const helTur = (c: Ctx, t: Pick<Task, 'act' | 'hamtar'>): Turmatt => {
  const b = t.hamtar ? undefined : ACTS[t.act].behov;
  return { ger: minns(c, `ger_${t.act}_${t.hamtar ?? ''}`, () => b ? iResurs(b, turBorda(c.s, c.p, t)) : fullTur(c.s, c.p, t).n), kostar: turKostnad(c, t) };
};
// värdet av turen t när nyttan gäller en full tur av matt med samma händer (steg 16.3.679): turen ger så stor del av nyttan som den bär hem
// av den fulla turens mängd, och kostar sin egen tid. Delen räknas i kostnaden, så att två turer som ger lika mycket i timmen väger
// lika hur små de än är (minKostnad gäller då kostnaden för lika mycket)
const turVarde = (nytta: number, t: Turmatt, matt: Turmatt) => t.ger > 0 ? vardePerKostnad(nytta, t.kostar * matt.ger / t.ger) : 0;
const turGang = (del: number) => del / (VAL.turGang + (1 - VAL.turGang) * del);
// byns egna mattal: maten byn äger i dygn, och bufferten byn vill ha av den, så stor del av hela bufferten som byn delar (mer: ett varsel),
// och lyxtaket på samma skala (takBy, aldrig större än matlagret rymmer, steg 16.3.90)
hirdMatKrok.tal = s => matTal(s, foodDays(s)); // hirdens överskott (hird.ts, steg 15.5.5)
export const matTal = (s: State, fd: number, mer = 0) => { const a = s.delning?.andel ?? 1; return { fdBy: fd * bynsMatAndel(s), malBy: buffert(s, 'mat', mer) * a, takBy: lyxtak(s, 'mat', mer) * a }; };
// bufferten per jag för resursen k (steg 6.2.20, 16.3.91, "Förråden"), samma för maten och veden: byn har sin buffert för det byn
// äger (radens bynsAndel av förrådets dygn), så stor del av hela bufferten som byn delar (delas, delning.ts), och vikten wBy växer
// under den och sjunker över den mjukt mot byns del av lyxtaket (resursKvar), gånger omtanken om byn (steg 10.5.2). Familjen har
// sin för det den äger (radens famDygn), resten gånger radens egenFull, wFam växer
// under den och är noll över den. dygn = förrådets dygn, mer = p:s aning om en hård vinter
export function jagVikt(s: State, p: Person, k: Resurs, dygn: number, mer: number) { return iFraga(s, `jag${p.id} ${k} ${dygn} ${mer}`, () => jagViktNu(s, p, k, dygn, mer)); }
function jagViktNu(s: State, p: Person, k: Resurs, dygn: number, mer: number) {
  const R: Forradsmal = FORRADSMAL[k], delas = s.delning?.andel ?? 1, b = buffert(s, k, mer);
  const by = dygn * R.bynsAndel(s), malBy = b * delas, takBy = lyxtak(s, k, mer) * delas;
  // det de andra har på väg in (steg 16.3.480). Fyller det de redan bär bufferten behövs ingen fler, och då räknas också det de är ute efter,
  // så att två inte fyller samma plats. Annars går så många som behövs för det som fattas (arbetsTimme, steg 6.1.13), och hur stort
  // behovet är (under) kommer ur det som ligger i förrådet: det som är på väg mättar och värmer ingen än
  const bars = by + pavagDygn(s, p, k, true) * delas, harBy = bars < malBy ? bars : by + pavagDygn(s, p, k) * delas;
  const under = (x: number, mal: number) => clamp(FORRAD.behovTomt - x / mal * (FORRAD.behovTomt - R.min), R.min, FORRAD.behovMax);
  const wBy = (malBy > 0 && harBy < malBy ? under(by, malBy) : R.min * resursKvar(k, harBy, malBy, takBy)) * omtanke(s, p);
  // gränsen i hela saker (steg 16.3.408): per är familjens del av det byn gör av med på ett dygn. Delar byn nästan allt är gränsen
  // mindre än en hel sak, och då har familjen inget eget förråd att fylla: det man skaffar är byns, och byns rad väger det
  const f = familjOf(s, p.id), per = R.perDygn(s) * f.length / Math.max(1, living(s).length);
  const fam = R.famDygn(s, f), malFam = per > 0 ? helt(b * (1 - delas) * (R.egenFull ?? 1) * per) / per : 0;
  // personen sin för det egna (spärren, steg 13.9.6): den som själv har resursen (sin egen, byns och familjens, radens jagDygn) för
  // kortare tid än egenFull gånger bufferten arbetar för den, hur fullt byns förråd än är (steg 3.10.26, 13.8.6)
  const nod = b * (R.egenFull ?? 1), jag = R.jagDygn(s, p), wJag = jag < nod ? FORRAD.behovTomt - jag / nod * (FORRAD.behovTomt - R.min) : 0;
  const wFam = fam < malFam ? under(fam, malFam) : 0;
  // den egna vikten: personens eller familjens, den största, och dygnen den räknas med
  // och hur tomt förrådet är, byns och det egna: 1 när inget finns kvar, 0 vid bufferten
  const tomt = (x: number, mal: number) => x < mal ? clamp(1 - x / mal, 0, 1) : 0;
  return { delas, by, harBy, malBy, takBy, wBy, tomBy: tomt(by, malBy), fam, wFam, jag, wJag, wEgen: Math.max(wJag, wFam), egen: wJag >= wFam ? jag : fam, tomEgen: wJag >= wFam ? tomt(jag, nod) : tomt(fam, malFam) };
}
// hur mycket mer maten väger när en timme ger lite (steg 16.3.581): ger = det en timme i det bästa matarbetet ger mot en rik trakt (1), tom =
// hur tomt förrådet är. Vid bufferten räknas hela skillnaden: ger en timme lite kan maten vänta. Den som inget har måste äta ändå, så ju
// tommare förrådet är, desto mindre spelar det in, och vid ett tomt förråd väger maten hela behovet, som veden gör. Vilket matarbete det
// blir avgörs som förut av vad vart och ett ger. Finns ingen mat att skaffa just nu (ger 0) ändras inget
export const nodVikt = (ger: number, tom: number) => ger > 0 && ger < 1 ? Math.pow(ger, -tom) : 1;
// hur stor del av det arbetet w annars ger som går att få just nu: årstiden, inget genom isen utan hål (is.ts), och undefined när vädret
// stoppar arbetet (inget fiske i storm, steg 6.1.12)
function delNu(s: State, p: Person, w: Act, ai: number): number | undefined {
  const d = ACTS[w], vatten = d.vid === 'vatten';
  return vatten && !vaderTillater(s, 'lugnt') ? undefined : d.sasong![ai] * (vatten && !naSjon(s, p) ? 0 : 1);
}
function bestWork(s: State, p: Person, fd: number, wd: number, ai: number, tot: number, fara: Faror) {
  // en försiktig by vill ha större förråd, och ledarens påbud drar åt sitt håll (steg 3.5.2, styre.ts)
  // den som anar en hård vinter vill ha ännu större förråd, mer i en förutseende by (steg 3.8.1, motgang.ts)
  const mer = anar(s, p);
  // bufferten och lyxtaket ur FORRADSMAL (forradsmal.ts, steg 6.2.13): under bufferten är maten ett behov, över den ett tillskott
  // (steg 3.10.9) som dämpas mot taket
  const V = FORRADSMAL.ved;
  // bufferten per jag (steg 6.2.20, "Förråden", jagVikt): byn har sin buffert för den mat byn äger, så stor del av hela bufferten som
  // byn delar (delning.ts), och familjen sin för det den äger, resten. Byns väger gånger omtanken om byn, som projekten (projekt.ts, steg 10.5.2)
  // spärren för den egna maten (steg 13.9.6): raden för egen mat är full när familjen har sin gräns, egenFull gånger
  // familjens buffert, och personen själv har lika stor del av bufferten (jagVikt). Över gränsen går hen vidare till bygget och projekten
  const mj = jagVikt(s, p, 'mat', fd, mer), delas = mj.delas, fdBy = mj.by, malBy = mj.malBy, wBy = mj.wBy, wEgen = mj.wEgen;
  // matens vikt (steg 15.1.211): fångsten går till byn i den del byn delar (andelen) och resten till den egna maten, så vikten är
  // byns och den egnas vägda efter den delen
  const wFood = wBy * delas + wEgen * (1 - delas);
  // veden per jag på samma sätt (steg 16.3.91): byns ved mot byns del av bufferten, som sjunker mjukt mot taket och vidare (steg 10.2.4),
  // utan undantag för den som saknar yxa eller grenar vid taket, och familjens ved mot familjens del. Bufferten i dygn (steg 13.8.4) är
  // större inför och under istiden (steg 13.8.6), och taket är lyxtaket, aldrig större än lagret rymmer (steg 16.3.90)
  const vj = jagVikt(s, p, 'ved', wd, mer), wVedEgen = vj.wEgen;
  const wWood = vj.wBy * vj.delas + wVedEgen * (1 - vj.delas);
  const om = omtanke(s, p);
  const vikt = { mat: wFood, ved: wWood };
  // tändmaterialet (steg 13.8.5): behovet efter hur mycket som fattas av raden i FORRADSMAL, samma kurva som veden under bufferten
  const wTand = tandSlag().reduce((m, k) => { const b = tandBuffert(s, k); return b > 0 && amountOf(s, k) < b ? Math.max(m, FORRAD.behovTomt - amountOf(s, k) / b * (FORRAD.behovTomt - V.min)) : m; }, 0) * om;
  let best: Act = 'samla', bs = -1, burg = 0;
  // det bästa arbetet för varje rad under Försörjning (steg 6.2.18) och dess poäng utan behovet: lusten, nyttan och bruset
  const rad: Dag['rad'] = { mat: { act: 'samla', sc: 0 }, ved: { act: 'ved', sc: 0 }, tand: { act: 'samla', sc: 0 } };
  // matens rad väljer det matarbete som ger mest med det det ger utöver maten (ex, steg 16.2.8), så stor del av en börda som får plats hemma
  // (ryms, steg 16.3.593), och den som själv inte behöver någon mat (men arbetar åt en affär som säljer den) det som ger mest mat
  let ryms = 0; // för raden som är bäst hittills
  const radBast = (k: keyof Dag['rad'], act: Act, sc: number, ex = 0) => {
    const r = rad[k], ny = ex ? { act, sc, ex } : { act, sc };
    if (k !== 'mat') { if (sc > r.sc) rad[k] = ny; return; }
    const v = wFood * sc + ex, gam = wFood * r.sc + (r.ex ?? 0), del = turGang(turDel(s, p, { act })), a = v * del, b = gam * ryms; // får inget plats är det som ger mest kvar, och raden är värd noll (turVikt)
    if (a !== b ? a > b : v !== gam ? v > gam && !b : sc > r.sc) { rad[k] = ny; ryms = del; }
  };
  const samlaV = grundvarde(ACTS.samla.ger!);
  const ppl = living(s);
  // det hen tror att platserna ger, och den delen av det som går att få just nu (delNu). Golvet (prospektMin) gäller bara när inget
  // matarbete ger något just nu: då letar hen. Annars gick hen till ett snår hen vet är tomt i stället för att jaga eller fiska (steg 16.3.581)
  const tror: Partial<Record<Act, number>> = {}, nu: Partial<Record<Act, number>> = {}, ger: Partial<Record<Act, number>> = {};
  for (const w of WORK) { nu[w] = delNu(s, p, w, ai); if (ACTS[w].resurs) tror[w] = prospectFor(s, p, ACTS[w].resurs as Kind); }
  const ingenMat = !WORK.some(w => ACTS[w].behov === 'mat' && (nu[w] ?? 0) > 0 && (tror[w] ?? 1) > 0);
  for (const w of WORK) {
    // behovet, tändmaterialet och vattnet står i handlingens rad (ACTS i handlingar.ts, steg 2.12.3)
    const d = ACTS[w], need = vikt[d.behov!], season = nu[w];
    if (season === undefined) continue; // vädret stoppar det
    const tinder = !!d.tand && wTand > 0;
    // nytta för byn; det platserna har kvar väger också in hur mycket de ger just nu, och att fiske med händerna ger lite
    // den som redan arbetar med raden väger den med platsen där hen står, inte med den bästa hen känner till (steg 15.1.132); en
    // tömd plats (tomtFor) lämnar hen, så då väger raden med den bästa plats hen känner till, som för den som inte arbetar med den
    const rik = p.task?.act === w && p.task.phase === 'do' && d.resurs ? platsVarde(s, p, d.resurs as Kind)(p.task.tx, p.task.ty) : undefined;
    const har = rik !== undefined && !tomtFor(s, p, d.resurs as Kind, rik) ? rik : undefined;
    // matens rader vägs efter vad en timme ger med gången (steg 15.1.212, mattimme.ts): det byn burit hem per timme i arbetet med
    // redskapet hen tar, mot samlandet med händerna; andra arbeten efter redskapets ger
    const rt = d.behov === 'mat' && d.resurs ? redskapFor(s, p, w, fara) : undefined;
    // och kan man komma hem tomhänt väger det hur ofta turerna nyss gett byte och hur många djur som redan väntar (turUtsikt, steg 16.3.640)
    const yieldR = !d.resurs ? 1 : clamp(har ?? tror[w]!, ingenMat ? VAL.prospektMin : 0, VAL.prospektMax) * (rt ? matKvot(s, p, w, rt.tool, rt.andel) : toolGain(s, p, w, fara)) * turUtsikt(s, w);
    const yieldF = tinder ? 1 : yieldR;
    // maten som har det p eller någon p pratat med saknar är mer värd att hämta, efter hur stor bristen är (onskan, steg 2.6.2, 16.3.403)
    // och efter all mat arbetet ger med redskapet hen tar (matFangst i mattimme.ts)
    const onsk = rt ? onskan(p, matFangst(s, w, rt.tool), s.now) : 1;
    // tändmaterialet vägs efter det som fattas av det (wTand, steg 13.8.5), och arbetet efter det mest behövda av det och dess eget behov
    // det arbetet ger är maten eller veden själv (grenarna är bränsle), och behovet har redan sitt mjuka tak mot det (jagVikt, steg 16.3.480)
    const colEget = need * (!d.resurs ? 1 : season * yieldF * onsk) * fullVikt(s, p, d.behov!); // raden som har sina arbetare väger en tredjedel (steg 6.1.13)
    // det matarbetet ger utöver maten (steg 16.2.8): skinnet, benen, talgen och repet, var och en efter vad byn saknar av det,
    // mätt i samlandets portioner som yieldR mäter maten. Det andra redan hämtar räknas med (paVagAv)
    let ext = 0;
    const bit = d.behov === 'mat' && d.ger ? bitarPerPortion(s, d.ger, ai) : undefined;
    if (bit && Object.keys(bit).length) { for (const k in bit) ext += materialVikt(s, p, k, paVagAv(s, p, w, d.ger!, k)) * bit[k] * grundvarde(k) / samlaV; ext *= season * yieldR; }
    const col = (tinder ? Math.max(colEget, wTand * fullVikt(s, p, 'tand')) : colEget) + ext * fullVikt(s, p, 'mat');
    const like = arbetsLust(s, p, w, tot) * (VAL.brusMin + rnd(s, 'val', p) * VAL.brusSpann) * bredvidVikt(s, p, w, ppl); // egen lust och vana, och vad vänner och ovänner gör (steg 3.1.1)
    const sc = col * like;
    burg = Math.max(burg, col);
    if (sc > bs) { bs = sc; best = w; }
    if (tinder) radBast('tand', w, like);
    ger[w] = !d.resurs ? 1 : season * yieldR * onsk;
    radBast(d.behov!, w, ger[w]! * like, ext * like);
  }
  // matens vikt för alla raderna som ger mat, när förrådet är tomt (nodVikt), och i hur akut byn behöver arbete (burg). Den som bara kan
  // leta (golvet) har ingen mat att skaffa, och då är vikten som förut
  const matGer = ingenMat ? 0 : ger[rad.mat.act] ?? 0, nodBy = nodVikt(matGer, mj.tomBy), nodEgen = nodVikt(matGer, mj.tomEgen), wMat = wBy * nodBy * delas + wEgen * nodEgen * (1 - delas);
  burg = Math.max(burg, wMat * matGer * fullVikt(s, p, 'mat'));
  return { best, burg, wBy, wEgen: wEgen * nodEgen, wFood: wMat, egen: mj.egen, fdBy, fdHar: mj.harBy, malBy, wWood, wdBy: vj.by, wdHar: vj.harBy, vedMalBy: vj.malBy, wVedEgen, vedEgen: vj.egen, wTand, rad };
}

// bygget väljs utan poäng: en handling som tar av skogen tas med chansen varnaVikt, som bygget dämpas (steg 16.3.323)
const villTa = (s: State, p: Person, act: Act) => { const w = varnaVikt(s, p, act); return w >= 1 || rnd(s, 'val', p) < w; };
// att bygga eller laga en del av ett hus. Saknas material hämtar man det först. false: p vill inte fälla trädet som står i vägen
function building(s: State, p: Person, v: Val, job: NonNullable<ReturnType<typeof buildJob>>) {
  const b = job.bit, hh = s.hus?.find(h => h.id === b.hus), hus = (hh && husIText(hh)) ?? 'huset';
  const over = job.fell ? stockOverHus(s) ?? egenStock(s, p) : undefined; // en stam över ett färdigt hus, eller den p själv fällt, huggs före nästa fällning (steg 9.2.86, 9.2.87)
  if (over) {
    // behöver byn virke (till timmerväggarna, steg 10.2.70) klyvs det ur stammen i stället för att den huggs till ved (steg 10.2.102)
    const act = stamTill(s, over);
    set(v, act, stockOverHus(s) === over ? `${act === 'klyva' ? 'Klyver virke ur' : 'Hugger'} en fälld stam som ligger över ett hus.` : `${act === 'klyva' ? 'Klyver virke ur' : 'Hugger'} stammen ${han(p)} fällde.`);
    v.ref = over.id; v.tool = 'yxa'; v.spot = { x: over.x + 0.3, y: over.y + 0.2 };
    return true;
  }
  if (job.fell) { // först fälls träden där huset ska stå
    if (!villTa(s, p, 'falla')) return false;
    set(v, 'falla', `Fäller ett träd där ${hus} ska stå.`);
    v.dur = fallTid(s, b.y * W + b.x); v.spot = { x: b.x + 0.5, y: b.y + 0.5 }; // ett litet träd fälls fortare
    v.tool = 'yxa';
    return true;
  }
  if (job.hugg !== undefined) { // sedan huggs de fällda träden inne i huset, så att veden kan bäras ut (steg 8.1.13)
    const k = s.stockar?.find(q => q.id === job.hugg);
    const act = k ? stamTill(s, k) : 'hugga'; // saknar bygget virke klyvs det ur stammen på tomten (steg 13.10.26)
    set(v, act, act === 'klyva' ? `Klyver virke ur ett fällt träd inne i ${hus}.` : `Hugger ett fällt träd inne i ${hus}.`);
    v.ref = job.hugg; v.tool = 'yxa'; v.spot = k ? { x: k.x + 0.3, y: k.y + 0.2 } : { x: b.x + 0.5, y: b.y + 0.5 };
    return true;
  }
  if (klinas(b)) { // leran läggs på insidan av en timmervägg (steg 16.3.11)
    set(v, 'bygga', `Klinar en vägg i ${hus} med lera.`); v.tool = 'klina'; v.ref = b.id;
    v.dur = (VAL.byggMin + rnd(s, 'val', p) * VAL.byggSpann) * MIN * VAL.pass;
    const site = siteOf(s, b); v.spot = job.need > 0 ? fetchSpot(s, 'lera', p, () => avail(s, 'lera', p, b.hus, b)) : site; if (job.need > 0) v.site = site;
    return true;
  }
  set(v, 'bygga', fotas(b) ? `Lägger en stenfot under en vägg i ${hus}.` : job.repair ? (b.k === 'golv' ? `Golvet i ${hus} är slitet och behöver lagas.` : `En vägg i ${hus} är sliten och behöver lagas.`) : `${b.k === 'golv' ? 'Lägger golv i' : 'Bygger på'} ${hus}. ${homeless(s) > 0 && hh && arHem(hh) ? 'Alla har inte en sovplats under tak.' : ''}`.trim());
  v.tool = job.repair ? (b.k === 'golv' ? 'lagaGolv' : 'laga') : b.k === 'golv' ? 'golv' : 'vagg'; v.ref = b.id;
  v.dur = (VAL.byggMin + rnd(s, 'val', p) * VAL.byggSpann) * MIN * VAL.pass;
  const site = siteOf(s, b); v.spot = job.need > 0 ? fetchSpot(s, job.item!, p, () => avail(s, job.item!, p, b.hus, b)) : site; if (job.need > 0) v.site = site;
  return true;
}

// Flinta och stenar till elden letas när byn saknar dem: raden leta väger mot maten, som väger mer ju hungrigare byn är (steg 2.12.3)
// flintan under sin buffert i FORRADSMAL (minst TROSKEL.flintaMinsta), stenarna under sin eller till eldringen (steg 6.2.14)
// den utbrunna lägereld där kolet kan hämtas (den första först, steg 4.5.6.8), för den som är gammal nog
const kolEld = (c: Ctx) => c.a >= ALDER.ansvar ? eldarOf(c.s).find(e => (e.ash ?? 0) >= 1 && !e.lit && !emberOn(c.s, e) && onskanPa(c.s, c.p, e).v < TROSKEL.kolEld) : undefined;
// arbetet med redskap: flinta letas vid stenarna, yxan fäller träd, korgen och spjutet görs först om de saknas.
// fara: farorna från day(), leta: letar det vid stenarna hela passet (raden leta, värmen eller ett projekt som saknar flinta, steg 6.1.17)
function withTools(s: State, p: Person, v: Val, best: Act, what: string, fara: Faror, leta?: { k: LetaSak; spot: { x: number; y: number }; vet: boolean }, sak?: string) {
  if (best === 'samla' && leta) { // byn saknar flinta eller stenar till eldringen (raden leta) eller ett projekt saknar flinta. Stenarna ligger långt bort, så där letar man ett helt pass. Det vanliga samlandet går inte dit (steg 12.1.39)
    v.spot = leta.spot; v.dur /= VAL.pass; v.sok = leta.k; v.why = `${v.why} ${letaVid(s, leta.k, leta.vet ? ` där ${han(p)} vet att det finns flinta` : '')}`;
  }
  // med yxa fälls träd och huggs ved. Den som drar åt Värna väger trädet mot grenarna (steg 16.3.323): bränslet per minut som torven
  // vägs med (TORV), trädets gånger varnaVikt, och bruset som i de andra poängen. Med vikten 1 vinner trädet alltid
  const yx = best === 'ved' ? axeTask(s, p) : undefined, vx = yx ? varnaVikt(s, p, yx.act) : 1;
  // Den som ska ha en viss sak (sak, hamtaSak) har redan valt trädet, och tar varken grenar eller torv i stället (steg 16.3.612)
  const ax = sak || vx >= 1 || TORV.vedFall * vx * brus({ s, p }) >= TORV.vedGrenar * brus({ s, p }) ? yx : undefined;
  if (yx && !ax) v.why = `${v.why} Fäller ogärna träd.`;
  const tv = best === 'ved' && !sak ? torvHellre(s, p, !!ax) : undefined; // torven, när en tur ger mer bränsle per minut (steg 12.1.3, torv.ts)
  if (tv) {
    set(v, 'torv', `${what}. Gräver torv i myren.`);
    v.spot = tv.spot; v.tool = tv.tool; v.dur = TORV.min * MIN;
  } else if (ax) {
    set(v, ax.act, `${what}. ${ax.why}.`);
    if (ax.dur) v.dur = ax.dur;
    v.spot = { x: ax.x, y: ax.y }; v.tool = 'yxa'; v.ref = ax.ref;
  } else if (best === 'ved' && freeTools(s, p, 'yxa') < 1) { // utan yxa görs en, som projekt (steg 6.2.17)
    const u = projektNu(s, p, 'yxa', fara);
    if (u) projektVal(v, u, what);
  }
  // med det bästa redskapet som är ledigt; finns inget gör den som kan ett först
  const rader = v.sok ? undefined : ACTS[v.act].redskap; // den som letar efter stenar eller flinta letar (steg 13.10.25)
  if (rader) for (const [g, ks] of Object.entries(toolGroups(v.act))) {
    if (!rader[ks[0]].tar) continue; // yxan väljs med arbetet (axeTask)
    if (ersattAv(s, p, g)) continue; // den som har ett plagg på sig som ersätter redskapet tar inget: med ryggsäcken ingen korg (steg 7.1.3, 16.3.150)
    if (!ammoFinns(s, p, ks[0])) continue; // bågen utan pilar och slungan utan stenar (steg 15.1.133)
    const k = freeOfKinds(s, p, ks);
    if (k) { v.tool = k; v.why = v.why.replace(/\.$/, '') + '. ' + rader[k].tar; return; }
    const u = GORS[g] ? projektNu(s, p, g, fara) : undefined; // redskapet görs som projekt (steg 6.2.17), vid sin egen plats: inget ärvs från flintletandet eller tändmaterialet
    if (u) { v.spot = undefined; v.sok = undefined; v.tandmat = undefined; projektVal(v, u, what); return; }
  }
}
// hur mycket mer arbetet ger med det redskap som finns ledigt eller kan göras (det bästa först). Ett redskap räknas som
// möjligt att göra som withTools skulle göra det: med höet som sparas till värmen
// redskapet p tar till arbetet act, som toolGain väljer det, och hur säkert hen får det (andel); händerna när inget finns
export function redskapFor(s: State, p: Person, act: Act, fara: Faror): { tool?: string; andel: number } {
  for (const [g, ks] of Object.entries(toolGroups(act))) {
    if (ersattAv(s, p, g)) return { tool: ks[0], andel: 1 }; // plagget som ersätter redskapet (steg 16.3.150)
    if (!ammoFinns(s, p, ks[0])) continue;
    if (freeOfKinds(s, p, ks)) return { tool: ks[0], andel: 1 };
    if (GORS[g] && PROJEKT[g].kan(s, p, fara)) return { tool: ks[0], andel: 1 };
  }
  return { andel: 1 };
}
export function toolGain(s: State, p: Person, act: Act, fara: Faror) {
  for (const [g, ks] of Object.entries(toolGroups(act))) {
    if (ersattAv(s, p, g)) return redskapGer(act, ks[0]); // plagget ger det redskapet det ersätter ger: ryggsäcken det korgen ger (steg 7.1.3, 16.3.150)
    const ger = redskapGer(act, ks[0]); // fiskeredskapen ur napp och fäste (v548a)
    if (!ammoFinns(s, p, ks[0])) continue; // bågen utan pilar och slungan utan stenar (steg 15.1.133)
    if (freeOfKinds(s, p, ks)) return ger;
    if (GORS[g] && PROJEKT[g].kan(s, p, fara)) return ger;
  }
  return 1;
}
// slakta det fällda viltet eller rensa fisken vid slaktbänken (DJUR i redskap.ts), så länge det tar, med kniven om det behövs
// det djur p kan slakta eller rensa (act ur DJUR): av arterna med det arbetet den som ruttnar först (steg 13.8.13). Det heliga
// djuret slaktas inte, utom i svält (steg 10.3.15). En ny art i DJUR tas med av sin act (steg 16.3.87)
// Saknas bara redskapet arbetet kräver görs det först (forst, steg 16.3.604), som jägaren gör sitt spjut i withTools. Fattas något till det i
// sin tur ärver det arbetets värde, som i projekten (arv i projekt.ts, steg 16.3.632): sak = det som hämtas först (flintan till kniven), till = redskapet
interface Bearbetas { art: Djurart; forst?: Uppgift; sak?: string; till?: string }
function bearbetbart(s: State, p: Person, act: Act, fara: Faror = dangers(s)): Bearbetas | undefined {
  const arter = DJURARTER.filter(art => art.act === act && kanBearbeta(s, p, art) && !heligtAvstar(s, p, art.art, fara.svalt));
  if (!arter.length) return undefined;
  const nu = forstRuttnar(s, arter.filter(art => canProcess(s, p, art)), p);
  if (nu) return { art: nu };
  const g = kravtRedskap(s, p, act), a = g ? arv(s, p, g, fara) : undefined;
  return a && { art: forstRuttnar(s, arter, p)!, ...(a.u ? { forst: a.u } : { sak: a.sak!, till: PROJEKT[g!].namn.toLowerCase() }) };
}
// gruppen redskap som arbetet act kräver (kravs i ACTS) när p inte har något ledigt i den, om den görs som projekt (steg 6.2.17)
function kravtRedskap(s: State, p: Person, act: Act) {
  const g = Object.entries(toolGroups(act)).find(([, ks]) => ACTS[act].redskap![ks[0]!]!.kravs && !freeOfKinds(s, p, ks))?.[0];
  return g && GORS[g] && PROJEKT[g] ? g : undefined;
}
// så länge tar det att slakta eller rensa det som finns av arten, högst ett pass
const bearbetTid = (s: State, p: Person, art: Djurart) => Math.min(art.maxTim * HOUR, (djurKvar(s, art, p) / art.timme) * HOUR + VAL.extraMin * MIN);
// handarbetet går inte ut efter något till redskapet: det gör raderna på Rädda
const utanTur = (b: Bearbetas | undefined) => b?.sak ? undefined : b;
const slaktbart = (s: State, p: Person) => utanTur(bearbetbart(s, p, 'slakta'));
const rensaArt = (s: State, p: Person) => utanTur(bearbetbart(s, p, 'rensa'));
// why är skälet, och gor det hen gör när redskapet redan finns
function processTask(s: State, p: Person, v: Val, { art, forst }: Bearbetas, why: string, gor = '') {
  if (forst) { projektVal(v, forst, why); v.pass = undefined; return; } // ett redskap, inte ett helt pass: sedan väntar arbetet det gjordes till
  if (art.kniv) v.tool = 'kniv';
  satsVal(v, art.act, gor ? `${why}. ${gor}` : why, bearbetTid(s, p, art));
}
// ett pass med en sats mat (slakten, rensningen, grillen, torkningen och rökningen): så länge satsen tar, räknat från att man
// kommit fram till stationen (framme i ACTS, startWork i paborjat.ts; steg 13.10.12)
function satsVal(v: Val, act: Act, why: string, tid: number) { v.dur = tid; return set(v, act, why); }
// grilla det råa på grillställningen över elden (matlagning.ts), så länge det tar
function grillVal(s: State, p: Person, v: Val, why: string) { satsVal(v, 'grilla', why, grillTid(s, p)); }
// hänga upp kött och fisk på torkställningen och ta ner det som torkat (matlagning.ts), så länge det tar
function torkVal(s: State, p: Person, v: Val, why: string) { satsVal(v, 'torka', why, torkTid(s, p)); }
// ett pass med redskap delas inte upp (steg 2.3.8): när ett är klart och passet inte är slut gör man ett till i samma grupp,
// om byn vill ha fler och ingen fara går före. Annars väljer man något annat (steg.ts)
export function nastaRedskap(s: State, p: Person, tk: Task) {
  if (tk.pass === undefined || s.now >= tk.pass) return;
  const f = dangers(s);
  const m = projektNu(s, p, tk.act, f); // samma projekt (steg 6.2.17)
  if (!m) return;
  tk.tool = m.tool; tk.ref = undefined;
  if (!tk.items) tk.hamtad = undefined; // materialet till nästa hämtas (steg 11.1.74, hamtning.ts)
  if (hamtaForst(s, p, tk)) { tk.until = Math.max(tk.until, tk.pass); return; }
  startWork(s, p, tk);
  if (tk.until > s.now) count(s, 'iSammaPass'); // byns statistik: redskap som gjordes efter ett annat i samma pass
}
// projektets uppgift blir valet (projekt.ts)
function projektVal(v: Val, u: Uppgift, why: string) {
  set(v, u.act, `${why}. ${u.text}`);
  if (GORS[u.act]) v.pass = v.dur; // ett redskap görs i ett helt pass (steg 2.3.8)
  if (u.min) { v.dur = u.min * MIN; v.arbete = true; }
  if (u.tool) v.tool = u.tool;
  if (u.spot) v.spot = u.spot;
  if (u.sok) v.sok = u.sok;
  if (u.ref !== undefined) v.ref = u.ref;
}

// ---------- fritiden (steg 12.1.140 och 12.1.189): registret FRITID ----------
// Allt man gör på fritiden, på dagen och på kvällen, är rader här, med en vikt var: läran, besöken, bönen, skriften, vilan,
// handarbetet (en rad per sak: slakta, rensa, torka, grilla, pröva sig fram och pyssla), umgänget, berättandet, att bära in i
// mörkret, promenaden, badet, stranden, sporten och matchen. Valet är en enda dragning över vikterna för de rader som gäller nu
// (nar: dag, natt eller båda). Blir den dragna inte av (ingen mästare, inget vilt, ingen följer med) dras igen bland de andra.
// Vikten är lusten; det raden kräver prövas när den dras. En ny fritidssak är en ny rad med en vikt.
// besöket hos en vän på natten (steg 16.1.141): den som vill umgås kan gå hem till en vän som är vaken i sitt eget hus, i rummet
// där vännens bädd står, i stället för till elden. Vännen väljs som samtalet (valVikt) bland dem som är vakna hemma i ett annat
// rum än ens eget. Vaken är den som inte sover (vaken i handlingar.ts, steg 16.3.125): den som vilar eller hälsar på är vaken
export const vakenHemma = (s: State, q: Person) => {
  const t = q.task;
  if (!t || t.phase !== 'do' || !vaken(q) || !iByn(s, q.x, q.y)) return undefined;
  const b = bedFor(s, q), r = b && roomAt(s, b.x, b.y);
  return r && roomAt(s, q.x, q.y) === r ? r : undefined;
};
export function vanBesok(s: State, p: Person) {
  const b = bedFor(s, p), mitt = b && roomAt(s, b.x, b.y);
  const kand = living(s).filter(q => q !== p && ageOf(q, s.now) >= ALDER.vuxen && q.task?.med === undefined && vakenHemma(s, q) && vakenHemma(s, q) !== mitt);
  if (!kand.length) return undefined;
  const q = pickViktat(s, kand, kand.map(o => valVikt(s, p, o)), 'samtal', p);
  return { q, w: valVikt(s, p, q) };
}
// platsen hos vännen: en ledig sittplats i rummet nära hen (vilPlats), annars en fri ruta bredvid hen i rummet
export function besokPlats(s: State, p: Person, q: Person) {
  const r = vakenHemma(s, q);
  if (!r) return undefined;
  const sp = vilPlats(s, p, q);
  if (sp && roomAt(s, sp.x, sp.y) === r && iByn(s, sp.x, sp.y)) return sp;
  for (let k = 0; k < 8; k++) {
    const ang = k * Math.PI / 4, x = q.x + Math.cos(ang) * SAMTAL.isar, y = q.y + Math.sin(ang) * SAMTAL.isar;
    if (!blocked(s, x, y) && !stationAt(s, x, y) && !sittAt(s, x, y) && roomAt(s, x, y) === r) return { x, y };
  }
  return undefined;
}
export interface FritidC {
  s: State; p: Person; v: Val; a: number; natt: boolean;
  u: number; lazy: number; calm: number; temp: number; shore: { x: number; y: number } | undefined;
  hant: number; // lusten till handarbete just nu (på dagen färdigheten och fliten, på kvällen också ljuset och tröttheten)
  why: string; // skälet till handarbetet
  at: { x: number; y: number }; // där hen skulle skriva
  fara: ReturnType<typeof dangers>;
  dr?: ReturnType<typeof kvallsDryck>; rm?: RusmedelId; kund?: Erbjudande; fb?: ReturnType<typeof besokVal>; gb?: ReturnType<typeof gravbesokVal>; bv?: ReturnType<typeof vanBesok>; sk?: ReturnType<typeof skrivVal>; la?: ReturnType<typeof lasVal>;
}
export interface FritidRad {
  id: string;
  verk?: true; // ett arbete som blir något: vikten är arbetets poäng när en samling kallar (Task.poang, steg 16.3.499)
  nar?: 'dag' | 'natt'; // när raden gäller; utan nar både dag och kväll
  kraver: string; // vad saken kräver
  ger: string; // vad den ger
  drar: string; // vilka egenskaper eller lägen som drar dit
  helst?: string; // det man gör för att man tycker om det, efter "vill helst" i personens beskrivning (favoritFritid, steg 16.3.284); saknas på sömnen, sysslorna och pliktbesöken
  akt: readonly Act[]; // handlingarna raden kan välja
  vikt: (c: FritidC) => number;
  gor: (c: FritidC) => boolean; // false: det raden kräver finns inte, och dragningen görs om bland de andra
}
const vuxen = (c: FritidC) => c.a >= ALDER.hjalper; // på kvällen sover barnen eller sitter med de vuxna
// på natten bara där det är ljust: vid elden, ett talgljus eller en fackla (steg 10.2.49)
const ljust = (c: FritidC, sp?: { x: number; y: number }) => isLight(c.s.now) || !sp || ljusAt(c.s, sp.x, sp.y) > 0;
// sömnen på natten (steg 15.1.46 och 16.1.140): man går och lägger sig i sin bädd (platsFor) och sover tills både vilan och
// sömnbehovet når mal
const sovNatt = (v: Val, p: Person, mal: number, why: string) => { set(v, 'sova', why); v.dur = Math.max(0, mal - utsovd(p)) / KROPP.restVila * HOUR; return true; };
const harSkrift = (s: State) => !!s.ting?.some(t => t.k === 'blad' || t.k === 'bok' || t.inne?.v === 'black'); // också böckerna läses (lasVal, steg 12.1.56)
// en rad för handarbetet: vikten är lusten till handarbete gånger sakens eget värde (VAL.hant…)
const hantRad = (id: string, vard: number, akt: readonly Act[], ger: string, gor: (c: FritidC) => boolean, kraver: string): FritidRad =>
  ({ id, verk: true, kraver, ger, drar: 'hantverket och fliten', akt, vikt: c => c.natt && !vuxen(c) ? 0 : c.hant * vard, gor });
export const FRITID: readonly FritidRad[] = [
  { id: 'lara', verk: true, kraver: 'en mästare som arbetar med tekniken', ger: 'färdighet', drar: 'nyfikenheten och hantverket', helst: 'gå i lära', akt: ['lara'],
    // lärlingen går i lära efter sin nyfikenhet på dagen (steg 10.11.12), och som handarbete
    vikt: c => (c.natt ? 0 : VAL.laraFritid * stat(c.p, 'nyfikenhet', c.s.now) / VAL.laraNyfiken) + (c.natt && !vuxen(c) ? 0 : c.hant * VAL.hantLara),
    gor: c => {
      const lv = laraVal(c.s, c.p);
      if (!lv || !ljust(c, lv.spot)) return false;
      set(c.v, 'lara', `Har tid över. Går i lära hos ${lv.m.name}.`); c.v.spot = lv.spot; c.v.dur = lv.min * MIN; return true;
    } },
  { id: 'besokFange', nar: 'dag', kraver: 'familj eller en vän i fängelset', ger: 'sällskap', drar: 'närheten till fången', akt: ['besokFange'],
    // besöket vid fängelsets dörr (steg 11.12.4): familj och vänner går dit och pratar
    vikt: c => (c.fb = besokVal(c.s, c.p))?.w ?? 0,
    gor: c => { const fb = c.fb!; set(c.v, 'besokFange', fb.why); c.v.spot = fb.spot; c.v.ref = fb.ref; c.v.dur = FANG.besokMin * MIN; return true; } },
  { id: 'gravbesok', kraver: 'en grav eller en sänkt död man stod nära', ger: 'humör', drar: 'bandet till den döda', helst: 'besöka graven hos någon som dött', akt: ['gravbesok'],
    // besöket vid graven (steg 10.4.8): lusten är bandet till den döda
    vikt: c => (c.gb = gravbesokVal(c.s, c.p))?.w ?? 0,
    gor: c => { const gb = c.gb!, v = c.v; if (!ljust(c, gb.spot)) return false; set(v, 'gravbesok', gb.why); v.spot = gb.spot; v.ref = gb.vem; v.tool = gb.laga ? 'laga' : undefined; v.gava = gravGava(c.s, c.p, gb.b) || undefined; v.dur = gb.min * MIN; return true; } },
  { id: 'be', kraver: 'en tro', ger: 'humör och tro', drar: 'andligheten', helst: 'be', akt: ['be'],
    // bönen (steg 8.5.2): lusten följer andligheten
    vikt: c => bonVikt(c.s, c.p),
    gor: c => {
      const { s, p, v } = c;
      if (viltBikta(s, p)) { // bikten (steg 8.6.9) hos prästen eller där bönen bes, i byn och i ljuset (steg 16.3.34)
        const sp = biktPlats(s, p);
        if (!sp || !ljust(c, sp)) return false;
        set(v, 'be', BONER.bikt.text()); v.tool = 'bikt'; v.spot = sp; v.dur = BONER.bikt.min * MIN; return true;
      }
      const b = bonFritid(s, p);
      if (!b || !ljust(c, b.spot ?? p)) return false; // på natten där det är ljust (steg 16.1.2)
      set(v, 'be', BONER[b.id].text(s, p, b.o)); v.tool = b.id; v.spot = b.spot ?? { x: p.x, y: p.y }; v.dur = BONER[b.id].min * MIN; return true;
    } },
  // att skriva och att läsa (steg 10.6.5, skrift.ts): där det finns blad, bläck och ljus; på kvällen i ljuset vid elden
  { id: 'skriva', verk: true, kraver: 'blad, bläck och ljus', ger: 'skrift', drar: 'skrivlusten', helst: 'skriva', akt: ['skriva'],
    vikt: c => c.natt && !vuxen(c) || !harSkrift(c.s) ? 0 : (c.sk = skrivVal(c.s, c.p, c.at))?.w ?? 0,
    gor: c => { const sk = c.sk!, pl = skrivPlats(c.s, c.p, c.at, sk.min); set(c.v, 'skriva', sk.why); c.v.spot = pl.spot; c.v.dur = pl.dur; c.v.arbete = true; return true; } }, // vid en ledig skrivpulpet, annars för hand där hen är (steg 10.6.11)
  { id: 'lasa', kraver: 'ett blad eller en bok och ljus', ger: 'kunskap', drar: 'läslusten', helst: 'läsa', akt: ['lasa'],
    vikt: c => c.natt && !vuxen(c) || !harSkrift(c.s) ? 0 : (c.la = lasVal(c.s, c.p))?.w ?? 0,
    gor: c => { const la = c.la!; set(c.v, 'lasa', la.why); c.v.spot = la.spot; c.v.ref = la.ref; c.v.dur = la.dur; return true; } },
  { id: 'vila', kraver: 'inget', ger: 'vila', drar: 'tröttheten och latheten', helst: 'vila och ta det lugnt', akt: ['vila', 'sova'],
    // på kvällen vill den trötta vila ut (steg 2.3.10); den skadade och sjuka vilar hellre (steg 12.1.46)
    vikt: c => c.natt ? (vuxen(c) ? sovVikt(c.p, c.s.now) : 0)
      : Math.max(0, 1 - c.p.rest / VAL.vilaDag) * VAL.vilaVikt + c.lazy * VAL.vilaLat + (1 - kroppLust(c.p, c.s.now)) * VAL.vilaVikt,
    gor: c => c.natt ? sovNatt(c.v, c.p, VAL.nattSomn, 'Trött, går och lägger sig') : paus(c.v, c.lazy > 0.5 ? 'Har det bra och tar det lugnt' : 'Tar en paus') },
  { id: 'paus', nar: 'natt', kraver: 'inget', ger: 'vila', drar: 'inget annat lockar', akt: ['vila'],
    vikt: c => vuxen(c) ? VAL.nattPaus : 0,
    gor: c => viloSkal(c.v) && paus(c.v, 'Mörkt, vilar') },
  // barnets sömn ur kroppen som de vuxnas (steg 15.1.46): vilan eller sömnbehovet mot barnets större sömnbehov
  { id: 'sova', nar: 'natt', kraver: 'att vara barn', ger: 'sömn', drar: 'tröttheten och barnets sömnbehov', akt: ['sova'],
    vikt: c => !vuxen(c) && utsovd(c.p) < VAL.nattVilaBarn ? VAL.nattVilaVikt * (1 - utsovd(c.p) / VAL.nattVilaBarn) : 0,
    gor: c => sovNatt(c.v, c.p, VAL.nattVilaBarn, 'Barn sover på natten') }, // tills vilan och sömnbehovet räcker upp till barnets mål
  { id: 'bara', verk: true, nar: 'natt', kraver: 'något som ligger ute nära lägret', ger: 'saker i förrådet', drar: 'modet: de modiga går längre ut i mörkret', akt: ['bara'],
    vikt: c => c.a >= ALDER.ansvar && c.s.stackar?.length ? VAL.nattBara : 0,
    gor: c => {
      const { s, p, v } = c, near = VAL.nattNar + stat(p, 'mod', s.now) / 20 * VAL.nattLangt, gt = haulJob(s, near);
      if (!gt || !kanLyfta(s, p, gt.k)) return false;
      set(v, 'bara', `Mörkt, ${near > 6 ? 'men är modig och ' : ''}${gt.why[0].toLowerCase()}${gt.why.slice(1)}`); v.spot = gt; v.dur = VAL.nattBaraTim * HOUR; return true;
    } },
  // att berätta är att berätta för någon: vikten gångras med L/(L+B), där L är de vakna som kan prata inom SAMTAL.sokR från elden
  // och inte själva berättar, och B de som redan berättar där plus en (granskaren efter 16.3)
  { id: 'beratta', nar: 'natt', kraver: 'andra vid elden', ger: 'sällskap och berättelser', drar: 'berättandet, åldern och dem som lyssnar', helst: 'berätta för de andra', akt: ['beratta'],
    vikt: c => vuxen(c) ? (c.p.skill.berattande + (c.a > VAL.berattaAlder ? VAL.berattaBonus : 0)) / VAL.berattaDiv * lyssnarDel(c.s, c.p) : 0,
    gor: c => set(c.v, 'beratta', 'Mörkt, berättar för de andra vid elden') },
  // handarbetet (steg 2.2.4 och 10.2.3): viltet och fisken som ruttnar väger mest; att pröva sig fram efter nyfikenheten och sedvanan
  // när byn har ett överskott, mycket mindre när kylan eller hungern är en fara (steg 10.11.20)
  hantRad('slakta', VAL.hantSlakt, ['slakta'], 'kött, skinn och ben', c => { const vilt = slaktbart(c.s, c.p); if (!vilt) return false; processTask(c.s, c.p, c.v, vilt, c.why, 'Slaktar viltet med kniven.'); return true; }, 'vilt och en kniv'),
  hantRad('rensa', VAL.hantRensa, ['rensa'], 'fisk att äta', c => { const ra = rensaArt(c.s, c.p); if (!ra) return false; processTask(c.s, c.p, c.v, ra, c.why, 'Rensar fisken.'); return true; }, 'fisk och en kniv'),
  hantRad('torka', VAL.hantTorka, ['torka'], 'mat som håller', c => { if (c.a < ALDER.grillar || !kanTorka(c.s, c.p)) return false; torkVal(c.s, c.p, c.v, `${c.why}. Torkar kött och fisk.`); return true; }, 'kött eller fisk och en torkställning'),
  hantRad('grilla', VAL.hantGrilla, ['grilla'], 'lagad mat', c => { if (c.a < ALDER.grillar || !kanGrilla(c.s, c.p)) return false; grillVal(c.s, c.p, c.v, `${c.why}. Grillar maten.`); return true; }, 'rått kött eller rå fisk och en grill'),
  { ...hantRad('forsok', VAL.hantForsok, ['forsok'], 'tekniker', c => {
    const fv = forsokVal(c.s, c.p);
    if (!fv || !ljust(c, fv.spot)) return false;
    set(c.v, 'forsok', `${c.why}. Prövar sig fram till ${TEK[fv.id].namn.toLowerCase()}.`); c.v.tool = fv.id; c.v.dur = fv.min * MIN; if (fv.spot) c.v.spot = fv.spot; return true;
  }, 'ett överskott och en teknik att pröva'), drar: 'nyfikenheten, sedvanan och hantverket', helst: 'pröva sig fram till något nytt',
  vikt: c => c.natt && !vuxen(c) ? 0 : c.hant * VAL.hantForsok * forsokChans(c.s, c.p, foodDays(c.s), woodDays(c.s)) * (c.fara.svalt ? VAL.projFara : 1) / TEKTAL.forsokChans },
  hantRad('projekt', VAL.hantProjekt, ['bygga', 'hantverk'], 'saker byn saknar', c => {
    const pr = bastaProjekt(c.s, c.p, c.fara, true); // pyssel för ens egen skull: byns projekt görs under Förbättra på dagen (steg 6.1.17)
    if (!pr?.u || !ljust(c, pr.u.spot)) return false;
    projektVal(c.v, pr.u, c.why); return true;
  }, 'material och ett projekt'),
  // leken på natten (steg 16.1.2): barnet leker vid elden i byn, där det är ljust, inte på lekplatsen ute
  { id: 'leka', nar: 'natt', kraver: 'att vara barn och ljus vid elden', ger: 'lek och humör', drar: 'barnets lust att leka', helst: 'leka', akt: ['leka'],
    vikt: c => vuxen(c) ? 0 : VAL.nattLek,
    gor: c => { const { s, p, v } = c; let sp: { x: number; y: number } | undefined; for (let k = 0; k < 8 && !sp; k++) { const u = spotFor(s, 'beratta', p); if (iByn(s, u.x, u.y) && ljust(c, u)) sp = u; } if (!sp) return false; set(v, 'leka', lekText(s)); v.spot = sp; v.dur = (VAL.nattPrat + rnd(s, 'val', p) * VAL.nattPratSpann) * MIN; return true; } },
  // besöket hos en vän på natten (steg 16.1.141): natten sprids över byns hus och inte bara elden
  { id: 'besok', nar: 'natt', kraver: 'en vän som är vaken i sitt hus', ger: 'umgänge', drar: 'vänskapen', helst: 'hälsa på vänner', akt: ['besok'],
    vikt: c => vuxen(c) && (c.bv = vanBesok(c.s, c.p)) ? VAL.nattBesok * c.bv.w : 0,
    gor: c => {
      const { s, p, v } = c, q = c.bv!.q, sp = besokPlats(s, p, q);
      if (!sp || !ljust(c, sp)) return false;
      set(v, 'besok', `Mörkt, hälsar på ${q.name} i ${hans(q)} hus`); v.spot = sp; v.ref = q.id; v.dur = (VAL.nattPrat + rnd(s, 'val', p) * VAL.nattPratSpann) * MIN; return true;
    } },
  { id: 'samtal', kraver: 'sällskap', ger: 'umgänge', drar: 'det saknade umgänget', helst: 'sitta och prata', akt: ['samtal'],
    // på natten sitter man med de andra vid elden; barnet dessutom mer ju mer umgänge det saknar, som på dagen (steg 15.1.46)
    // Karantänen säger inte om samtalet nära den som smittar (steg 16.1.74): lusten efter lydnaden, och den som ändå gör det bryter mot den
    // Den berusade umgås hellre (rusPrat, steg 16.3.510)
    vikt: c => (c.natt ? VAL.nattSamtal + (vuxen(c) ? 0 : (1 - c.p.social) * VAL.umgasVikt) : (1 - c.p.social) * VAL.umgasVikt) * rusPrat(c.p) * pabudPoang(c.s, c.p, 'samtal'),
    gor: c => {
      pabudBrott(c.s, c.p, 'samtal');
      if (!c.natt) return set(c.v, 'samtal', 'Vill umgås');
      set(c.v, 'samtal', vuxen(c) ? 'Mörkt, umgås vid elden' : 'Mörkt, sitter med de vuxna vid elden'); c.v.dur = (VAL.nattPrat + rnd(c.s, 'val', c.p) * VAL.nattPratSpann) * MIN; return true; // en stund, sedan går man en bit till nästa samtal
    } },
  { id: 'promenad', kraver: 'inget; på natten ljus inne i byn eller en fackla', ger: 'humör', drar: 'nyfikenheten; nyfikna och modiga går längre', helst: 'ta en promenad', akt: ['promenad'],
    vikt: c => (VAL.promBas + stat(c.p, 'nyfikenhet', c.s.now) / VAL.promNyfiken) * c.calm * (c.natt ? VAL.nattProm : 1),
    gor: c => {
      if (c.natt) { // kvällspromenaden (steg 16.1.3): mellan husen och elden inne i byn, där det är ljust eller med en fackla
        const { s, p, v } = c, sp = platsIByn(s, p, 'val');
        if (!ljust(c, sp) && !kanLysa(s, p)) return false;
        set(v, 'promenad', 'Mörkt, tar en sväng mellan husen'); v.spot = sp; v.dur = (VAL.promMin + rnd(s, 'val', p) * VAL.promSpann) * MIN * VAL.pass; return true;
      }
      const { s, p, v } = c, far = VAL.promNar + (stat(p, 'nyfikenhet', s.now) + stat(p, 'mod', s.now)) / 40 * VAL.promBort;
      set(v, 'promenad', far > 12 ? 'Är nyfiken och vill se vad som finns längre bort' : 'Vill sträcka på benen');
      v.spot = walkSpot(s, p, far); v.dur = (VAL.promMin + rnd(s, 'val', p) * VAL.promSpann) * MIN * VAL.pass; return true;
    } },
  { id: 'bada', nar: 'dag', kraver: 'varmt vatten, en badplats och torrt väder', ger: 'svalka och humör', drar: 'värmen', helst: 'bada', akt: ['bada'],
    // lusten att bada följer kroppens värme (för varm, steg 12.1.19)
    vikt: c => {
      const varm = forVarm(c.s, c.p) ? VAL.badVarm * (c.p.warm - 1) : 0;
      return c.temp >= VAL.badTemp && c.shore && vaderTillater(c.s, 'torrt') ? (clamp((c.temp - VAL.badNoll) / VAL.badSpann, 0, VAL.badMax) + varm) * c.calm : 0;
    },
    gor: c => { const { s, p, v } = c; set(v, 'bada', `Det är varmt (${Math.round(c.temp)} grader) och skönt att bada`); v.spot = bryggSpot(s, p) ?? c.shore; v.dur = (VAL.badPassMin + rnd(s, 'val', p) * VAL.badPassSpann) * MIN * VAL.pass; return true; } },
  { id: 'strand', nar: 'dag', kraver: 'en strand', ger: 'lugn', drar: 'den som inte är så sällskaplig', helst: 'sitta vid stranden', akt: ['strand'],
    // sitta vid stranden och se ut över vattnet: lugnt, året om, mest för den som inte är så sällskaplig
    vikt: c => c.shore ? (VAL.strandBas + (20 - stat(c.p, 'empati', c.s.now)) / VAL.strandDiv) * c.calm : 0,
    gor: c => {
      // ser ut över sjön eller tjärnen hen sitter vid, och över isen när den ligger (steg 9.2.131); skälet bär namnet till kortet (taskName)
      const { s, p, v } = c;
      v.spot = bryggSpot(s, p) ?? strandSpot(s, p);
      const n = v.spot ? sjoVid(s, v.spot.x, v.spot.y) : -1, namn = n >= 0 ? sjoNamn(s, n) : 'Sjön';
      set(v, 'strand', islagt(s) ? `Ser ut över isen på ${namn.charAt(0).toLowerCase() + namn.slice(1)}` : `Ser ut över ${namn.charAt(0).toLowerCase() + namn.slice(1)}`);
      v.dur = (VAL.strandMin + rnd(s, 'val', p) * VAL.strandSpann) * MIN * VAL.pass; return true;
    } },
  { id: 'sport', nar: 'dag', kraver: 'ett överskott, sportens redskap och andra som vill spela', ger: 'humör och sällskap', drar: 'styrkan och smidigheten', helst: 'spela och tävla', akt: ['sport'],
    vikt: c => sportVikt(c.s, c.p, c.calm), // sporten när byn har ett överskott (steg 4.3.1, sport.ts)
    gor: c => { const sp = sportVal(c.s, c.p); if (!sp) return false; const v = c.v; set(v, 'sport', sp.why); v.spot = sp.spot; v.dur = sp.dur; v.ref = sp.ref; v.tool = sp.tool; return true; } },
  // en dryck med alkohol på kvällen (steg 9.6.14, 10.7.23 och 13.8.8): den vuxne som är hemma när byn har en, efter lusten till rus
  { id: 'dryck', nar: 'natt', kraver: 'en dryck med alkohol och att vara hemma', ger: 'rus och humör', drar: 'lusten till rus: humöret, vanan och sederna', helst: 'ta något starkt att dricka', akt: ['dryck'],
    vikt: c => (c.dr = kvallsDryck(c.s, c.p, hemma(c.s, c.p))) ? kvallsVikt(c.s, c.p) : 0,
    gor: c => { const d = c.dr!, v = c.v; v.spot = { x: c.p.x, y: c.p.y }; v.dur = 0; v.tool = d; return set(v, 'dryck', `Dricker ${VATSKOR[d].namn.toLowerCase()} vid elden`); } },
  // ett rusmedel på kvällen (steg 15.6.3, syner.ts): giftsvampen eller bolmörtsdrycken, för den vuxne som är hemma när byn har något, efter lusten till rus
  { id: 'rusmedel', nar: 'natt', kraver: 'ett rusmedel (giftsvamp eller bolmört) och att vara hemma', ger: 'syner och ett starkt humör', drar: 'lusten till rus: humöret, vanan och sederna', helst: 'ta ett rusmedel', akt: ['rusa'],
    vikt: c => (c.rm = rusmedelVal(c.s, c.p, hemma(c.s, c.p))) ? rusmedelVikt(c.s, c.p) : 0,
    gor: c => { const v = c.v, sp = rusmedelPlats(c.s, c.p, c.rm!); if (!sp) return false; v.spot = sp; v.dur = SYN.taMin * MIN; v.tool = c.rm!; return set(v, 'rusa', `Tar ${RUSMEDEL[c.rm!].bf} när det är mörkt`); } },
  // en dryck hos den som säljer (steg 14.1.6, kassa.ts): lusten till rus och det kunden vinner på köpet
  { id: 'krog', nar: 'natt', kraver: 'ett företag som säljer dryck, och att kunna betala', ger: 'rus, humör och sällskap', drar: 'lusten till rus och priset', akt: ['koaDisk'],
    vikt: c => { if (!c.s.foretag?.length || c.a < ALDER.vuxen || rusAv(c.p) >= RUS.mest || budHindrar(c.s, c.p, 'ingetRus')) return 0; c.kund = erbjudandet(c.s, c.p, 'dryck'); return c.kund ? kvallsVikt(c.s, c.p) * (1 + c.kund.net) : 0; },
    gor: c => !!c.kund && koa(c.s, c.p, c.v, c.kund) },
  // ett framträdande vid scenen eller elden (steg 4.3.2, 10.7.9 och 13.8.8, framtradande.ts): den som vill uppträda kallar
  { id: 'framtradande', nar: 'natt', kraver: 'en kväll utan framträdande, och att inte skämmas', ger: 'humör åt publiken och färdighet', drar: 'skaldskapet och karisman', helst: 'uppträda för de andra', akt: ['upptrada'],
    vikt: c => skams(c.p, c.s.now) ? 0 : framVikt(c.s, c.p),
    gor: c => { const fr = framVal(c.s, c.p); if (!fr) return false; const v = c.v; set(v, fr.act, fr.why); v.spot = fr.spot ?? spotFor(c.s, 'beratta', c.p); v.dur = fr.dur; v.ref = fr.ref; v.tool = fr.tool; return true; } },
  { id: 'titta', nar: 'dag', kraver: 'en match som pågår', ger: 'humör', drar: 'lugnet', helst: 'titta på matcherna', akt: ['titta'],
    vikt: c => tittaVikt(c.s, c.p, c.calm), // att titta på matchen (steg 10.7.16)
    gor: c => { const ti = tittaVal(c.s, c.p); if (!ti) return false; const v = c.v; set(v, 'titta', ti.why); v.spot = ti.spot; v.dur = ti.dur; v.ref = ti.ref; v.tool = ti.tool; return true; } },
];
fritidKrok.akt = () => FRITID.flatMap(f => f.akt); // fritidens vanor i likheten (steg 16.3.346, relationer.ts)
// det p helst gör på fritiden, ur vanornas timmar (vanor.ts): raden med ordet helst som hen lagt flest timmar på, timmarna, hur
// stor del det är av timmarna på alla sådana rader, raden som kommer näst och en annans timmar på samma rad (timmar). Sömnen räknas inte (steg 16.3.284)
const sover = (a: Act) => !!(ACTS[a] as ActDef).sover;
const fritidTim = (p: Person, r: FritidRad) => r.akt.reduce((n, a) => n + (sover(a) ? 0 : vana(p, a)), 0);
export function favoritFritid(p: Person) {
  const l = FRITID.filter(r => r.helst).map(r => ({ r, helst: r.helst!, tim: fritidTim(p, r) })).filter(x => x.tim > 0).sort((a, b) => b.tim - a.tim);
  if (!l.length) return undefined;
  const [{ r, helst, tim }, andra] = l;
  return { helst, akt: r.akt, tim, del: tim / l.reduce((n, x) => n + x.tim, 0), andra: andra as { helst: string; tim: number } | undefined, timmar: (q: Person) => fritidTim(q, r) };
}
favoritKrok.f = favoritFritid;
const FRITID_DAG = FRITID.filter(f => f.nar !== 'natt'), FRITID_NATT = FRITID.filter(f => f.nar !== 'dag');
// fritiden på dagen (raden fritid i ARBETEN, u = hur akut byn behöver arbete) och på kvällen (raden kväll): en dragning över
// vikterna för raderna som gäller; blir den dragna inte av dras igen bland de andra, och blir ingen av vilar man
function leisure(s: State, p: Person, v: Val, a: number, natt: boolean, u = 0, lazy = 0) {
  const now = s.now, e = eldPlats(s);
  const hant = natt
    // handarbetet på kvällen följer ljuset vid elden och tröttheten (steg 10.2.49): i mörker och trött gör man inget
    ? (p.skill.hantverk + stat(p, 'flit', now)) / VAL.nattHantDiv * (1 - VAL.nattTrott * (1 - clamp(p.rest, 0, 1))) * clamp(ljusAt(s, e.x + 0.5, e.y + 0.5), 0, 1)
    : (p.skill.hantverk / VAL.hantSkill + p.pot.flit / VAL.hantFlit) * (u < VAL.hantLugn ? VAL.hantLugnVikt : VAL.hantAkutVikt);
  const c: FritidC = {
    s, p, v, a, natt, u, lazy, calm: u < VAL.lugn ? 1 : VAL.lugnAkut, temp: temperature(s), shore: natt ? undefined : bathSpot(s), hant, fara: dangers(s),
    why: natt ? 'Mörkt, gör handarbete vid elden' : u < VAL.hantLugn ? 'Byn har det gott ställt, det finns tid för hantverk' : 'Tycker om att göra handarbete',
    at: natt ? { x: e.x + 0.5, y: e.y + 0.5 } : platsIByn(s, p, 'val'),
  };
  const rader = natt ? FRITID_NATT : FRITID_DAG, w = rader.map(f => f.vikt(c));
  for (;;) {
    let tot = 0;
    for (const x of w) tot += x;
    if (!(tot > 0)) break;
    let r = rnd(s, 'val', p) * tot, i = 0;
    for (; i < w.length - 1; i++) { r -= w[i]!; if (r < 0) break; }
    while (!(w[i]! > 0)) i--; // flyttalens rest: den sista raden med vikt
    const v0 = { ...v };
    if (rader[i]!.gor(c)) {
      // på natten med omvägen till facklan (steg 16.3.206): raden behålls med chansen omvagVikt och dras annars om bland alla, så
      // att vikten i dragningen blir vikten gånger den
      const f = omvagVikt(c);
      if (f >= 1 || rnd(s, 'val', p) < f) { if (rader[i]!.verk) v.poang = w[i]; return; }
      aterVal(s, v, v0); continue;
    }
    w[i] = 0;
  }
  if (natt) viloSkal(v);
  paus(v, natt ? 'Mörkt, vilar' : 'Tar en paus');
}

// nattens vakter (steg 10.1.20, 13.8.14): en per VAL.vaktPer som sover (alla som lever), och fler efter hotet byn känner i natt:
// vargar som någon sett, rövare som nyss varit här (klingar av som deras vila), ett varsel om en motgång och påbudet om nattvakten.
// Så många behöver byn (vaktBehov: avrundat, minst en)
export function vaktHot(s: State) {
  return living(s).length / VAL.vaktPer + vaktFara(s) + VAL.vaktPabud * pabud(s, 'vakt');
}
// så många vakter byn behöver i natt: hotet i hela personer, minst en (som byns bud på vakter, dagsarbete.ts)
export const vaktBehov = (s: State) => Math.max(1, Math.round(vaktHot(s)));
// så många vakter som fattas: behovet minus dem som redan vaktar utom p, också besökarna som hjälper byn (steg 16.3.359, vackthjalp.ts)
export function vaktBrist(s: State, p: Person) {
  let vaktar = 0;
  for (const q of s.people) if (q !== p && (q.gast ? q.died === undefined && q.gast.akt : paKartan(q) && q.task?.act) === 'vakt') vaktar++;
  return vaktBehov(s) - vaktar;
}
// hotet byn känner i natt, i vakter (steg 15.4.2): vargarna, rövarna, varslet och fångarna, utan folket och påbudet
export function vaktFara(s: State) {
  const varg = (s.vargar ?? []).some(f => f.sedd !== undefined && f.vargar.length > 0) ? 1 : 0;
  return VAL.vaktVarg * varg + VAL.vaktRovare * (1 - efterAnfall(s)) + VAL.vaktVarsel * (living(s).some(q => q.varsel) ? 1 : 0) + FANG.nattVakt * fangar(s).length; // fångarna (steg 11.12.5)
}
byHotKrok.f = s => clamp(vaktFara(s) / VAL.vaktRovare, 0, 1); // hotet som bristen för hersirens påbud (steg 15.4.2): fullt strax efter ett rövaranfall
// nattvakten är ett jobb (steg 16.3.317, Vakten i fliken Människan): byns behov av vakter (vaktHot) minus de som redan vaktar,
// gånger personens värde av att vakta och hur utvilad och varm hen är: den del av orken (eller sömnbehovet, det minsta) och värmen som ligger över gränserna där
// sömnen och värmen tar över och passet tar slut (raderna trott och fryser), så att den utmattade sover. Värdet är modet, och lönen för den som byn anställt och
// hirdmannens plikt (steg 15.5.5) i samma skala (1–20). Den sjuka, svaga eller skadade, den som slåss och den som skäms vaktar inte.
// Behovet faller när fler vaktar, och den som går in för att värma sig eller sova lämnar ett behov som någon annan tar
export function vaktPoang(s: State, p: Person) {
  if (!kanSlass(s, p) || vilaHellre(p) || p.task?.act === 'strid' || skams(p, s.now)) return 0;
  const behov = vaktBrist(s, p);
  if (behov <= 0) return 0;
  const varde = (stat(p, 'mod', s.now) + (anstByn(p, 'vakt') ? VAL.vaktLon : 0) + (p.hird ? HIRD.vakt : 0)) / 20;
  const lazy = 1 - duty(s, p);
  return behov * varde * overGrans(utsovd(p), trottGrans(lazy, false)) * overGrans(p.warm, kylGrans(lazy));
}
// passet är en sträcka (steg 16.3.317): till morgonen (VAL.vaktByte), eller tills orken eller värmen inte räcker (vaktSteg i vakt.ts)
function vaktVal(s: State, p: Person, v: Val) {
  const dur = ((VAL.vaktByte - hourOf(s.now)) % 24 + 24) % 24 * HOUR;
  if (dur <= 0) return false;
  avbryt(s, p); // det vakten bar läggs ner där hen står
  set(v, 'vakt', 'Håller vakt i natt'); v.dur = dur;
  return true;
}
import { ROKAS, bakugnen as SIM_bakugn, brodBrist, gropKvar, kanBaka, kanGropa, kanKoka, kanSteka, kundBrist, lagarAtKunder, tomGrop } from './matlagning';
import { INGREDIENSER, forstaDel } from './ratter';
import { BRYGD, BRYGG, bryggBrist, bryggVal } from './brygg';
import { REST, tomLatrinMin, komposten, latrinAttTomma, resterFor, resterOver, sophog } from './rester';
import { STAKET, skrammaVal, staketVal } from './odling';
import { staketVarde, teknikVarde, teknikVarden } from './teknikvarde';
import { TAM, mataVal, svaltKvar, tamArt, tamEg } from './tamdjur';
import { HAGE, vallaVal } from './hage';
import { VINTER, hamlaVal, hamlatPa, slaVal, slatterKvar } from './slatter';
import { KRUKA, ORTKRUKA, krukPoang, krukaAv, krukaBrannBrist, krukaBrannUppgift, krukaBrannaVal, krukaHemVal, ortPlockaVal, ortSattaVal } from './kruka';
import { BIN, flyFranBin, retatNara, skattaVal } from './bin';
import { BOSKAP, DJURSKORD, type Djurskord, SLAKTDJUR, avlivaVal, klippVal, mjolkaVal, slaktOrsak } from './boskap';
import { TORV, torvHellre } from './torv';
import { BRANNINGAR, attTomma, attTommas, tommaGer, branningUppgift, branningsStationer, passaUppgift, passaVal, passaVikt } from './brann';
import { LIE_FART } from './jarnsaker';
import { malStalle, rundMal } from './rundmal';
synPabud.f = (s, p) => pabudPoang(s, p, 'rusmedel'); // påbudet Rusmedel säger inte om raden rusmedel i FRITID (steg 15.6.5)
