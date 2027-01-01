// ---------- sällskapet och resan (steg 11.5.2–, Flera samhällen: Sällskapet, Packningen i tal, Farten i tal) ----------
// Ett sällskap är en post i världen (vl.sallskap): en ledare och medlemmar (byborna som reser, borta från byn under resan,
// ute.ts), djur och fordon, ett mål (en plats i världen) och ett skäl (en rad i registret RESMAL), ett skede (samlas, packar,
// ute, framme, hemåt, hemma), en plats på vägen, en gemensam packning i hela saker och en bok över insatserna. Talen för resan
// står i blocket RESA. Ingen person är med i två sällskap.
//
// Ur den långa kodkartan (steg 16.1.47):
// `nyttSallskap`, `foljMed`, `djurMed`, `bynsSallskap` (en väckt by har inga), `sallskapFor` (ingen är med i två), `sallskapNu` (världens). Scenariot `insatser`
// Packningsskedet (steg 11.5.5): `borjaPacka` tar maten och höet ur förrådet i hela saker (bokförda hos ägarna med
// `satsa`), `utgang` ger samlingsplatsen (där linjen från byns mitt mot målets håll lämnar byns område) och kanten;
// handlingen `resa` (`resaVal` på nivån Tillfälle i val.ts, `resaSteg` i MEDAN) går till samlingsplatsen, väntar in de
// andra (`sl.vid`), lastar djuren och går ut till kanten, där `gaBort` tar resenären; djuren får `Tamdjur.ute`
// (`tamdjurOf` hoppar över dem). Slumpföljden `resa`. `laggIn` i lager.ts lägger saker i förrådet hos en ägare.
// Scenariot `kallelse`  Sällskapet på världskartan (steg 11.5.12): `sallskapLage` (läget mellan rutan och nästa längs
// vägen, hållet och dygnen kvar i farten nu, eller hur länge det stannar framme), `sallskapRuta` (skälet, målet, skedet
// ur `SKEDEN`, medlemmarna, djuren och packningen); ui/varldskarta.ts ritar bilden `TECKEN.sallskap` (platshållare i
// ui/varldbild.ts, spegelvänd åt vänster) ovanpå kartan varje sekund och visar rutan när man trycker på sällskapets
// ruta. Scenariot `sallskapkarta`  resans dagbok (DAGBOK, dagbok) och redogörelsen vid hemkomsten (redogorelse,
// redogorelseAv; fliken Resan i ui/flikar/resa.ts)  vägens händelser (VAGHANDELSER, vagRisk, vagHandelser): vilse,
// oväder, tappad utrustning och fynd av mat  när maten tar slut på vägen (MATSLUT, matLage, matslutVal): leta, vända,
// hungra eller slakta ett packdjur; sjukdom och olycka på vägen (steg 11.5.16: raderna sjukdom och olycka i
// VAGHANDELSER, kropparPaVagen räknar halsaSteg och sjukSteg för resenärerna, vardaPaVagen vårdar med VAGVARD och
// materialet ur packningen genom vardKalla i halsa.ts, dorPaVagen); när någon blir långsam (steg 11.5.17: registret
// UTVAGAR, utvagLage och utvagVal prövar varje utväg med sallskapFart och FartOm, `sl.buren` för den som rider, åker
// eller bärs på bår, lamnaKvar, släppa utrustning lägger en gömma (gomma.ts); den som dör på vägen får `p.dodVag` och
// begravs vid leden (`vl.gravar`), och dödsfallet räknas i byn först vid beskedet i hemkomsten, eller när sällskapet
// räknas som försvunnet efter `RESA.forsvunnen` gånger den väntade tiden, steg 11.5.18; likheten med en resa prövas i
// scenariot reslikhet och i likhetstestets första by, steg 11.5.19) Vagnen på resorna (steg 12.1.10): `valjVagn` i
// packskedet väger byns vagn (i snö släden, `valjDragfordon`) med det starkaste lediga dragdjuret mot packdjuren när
// packningen inte ryms (det som ryms först, sedan tiden på vägen), `fardsatt` ger sällskapets färdsätt på världskartan
// (vagn, packdjur eller till fots) för vägen, leden och tiden, `vagnLass` och `vagnFartPa` lasset och farten på ledens
// underlag. Scenariot `resvagn`. Steg 11.6.11: `resaVaror` ger också köpen (`kop`): det byn har under sina förrådsmål
// som personen genom ett prisminne (`kannerPris` i minne.ts) tror är billigare i målbyn än hemma (`byPaslag`), för byns
// silver och den väntade försäljningen; silvret följer med bland varorna, och `radBesok` köper det med radens pris och
// tillgång.
import { fragaAndrad } from './fraga';
import { balans } from './balans';
import { TIMMINNEN } from './timminne';
import { LandmarkId } from './landmarken';
import { arHuvudby, H, HOUR, Person, State, Task, W, fragMinne, visning } from './typer';
import { type Fonster, ageIndex, iIstiden, isLight } from './tid';
import { temperature, vaderNu, vantadRegn, vantadTemp } from './vader';
import { KROPP, count, alive, ageOf, ALDER, makeName, getRel, isKin, isSick, living, REL, relKey, stat, log, ova } from './folk';
import { TORST } from './torst';
import { SAKER, arPengar } from './saker';
import { addDel, BYN, sumOf } from './egendom';
import { stallTing, tingNas, amountOf, capacity, changed, dropLoad, helaAv, iHelaForradet, iRackhall, tomBorda, laggIn, load, ownsAmount, ruttTemp, villageAmount } from './lager';
import { getable, takeMaterial } from './behov';
import { FOOD, isTool } from './saker';
import { bynsMitt, utanforByn } from './omrade';
import { blocked, freeNear } from './byggnad';
import { groundOf } from './mark';
import { findPath } from './vag';
import { gaBort, ute } from './ute';
import { Varlden, varldMark } from './varlden';
import { LANDMARKEN, byPlats, kandPlats, varldPlatserPa, varldPlatsNr, type VarldPlats } from './landmarken';
import { clamp } from './slump';
import { ryggsack } from './utrustning';
import { snoTarAv } from './gang';
import { Tamdjur, tamArt, tamdjurOf, tamEg, tamVarde } from './tamdjur';
import { FORDON, lassAv, lediga, taFordon, valjDragfordon, type FordonRad, type Underlag } from './fordon';
import { ledigaTing, ledigtTing, newTing, tingOf, tingPlats, type Ting } from './agande';
import type { Fardsatt } from './varldmark';
import { viktOf } from './saker';
import { grundvarde } from './varde';
import { GRUVSAK, SILVER, laggGruvor, silverKvar } from './gruva';
import { VARLD, VARLDMARK, MARK_IDS, VarldMark } from './varldmark';
import { billigasteVag, kostnader, malKostnad, sparadVag, vagMellan, vagRutor, VAGPROV, vattenVid as vattenVidRutor, VarldVag, VATTENKROK } from './vagval';
import { delFel, GADELAR } from './halsa';
import { snoPaMarken } from './vader';
import { ledKlass, sallskapTyngd, trampa } from './leder';
import type { Skill } from './typer';
import { kommHem } from './ute';
import { larOrt, O_BESOKT, O_KANT, radBesoker } from './ort';
import { findL } from './minne';
import { slaktRel } from './gastrel';
import { bytaTillMat, matByn, matByte, packVara, radGer, radVantan, resMatSlag, stannaTid, vantadMat, type MatVantan } from './frammemat';
import { relation } from './byrel';
import { BYSORTER, radNr, type VarldRad } from './radtal';
import { byPaslag, gruppAv, radHar, radPaslag, radPrisAndras, radTar } from './priser';
import { rnd } from './slump';
import { varldSlump, varldRakna } from './varldslag';
import { DAY } from './typer';
import { kanGa } from './halsa';
import { SEC } from './typer';
import { hemPlats, kannerOrt, O_RYKTE, ORT, ryktesLage as ryktet, taBortPlats, vetBorta } from './ort';
import { MATERIALMAL, villHaAv } from './forradsmal';
import { kannerPris, trorPris } from './minne';
import { PAB, pabud } from './styre';
import { avslutaUppdrag, kravPassar, ruinRad, saFynd, taRuin, uppdragDef, uppdragNr, uppdragVid, UPPDRAGTAL } from './uppdrag';
import { handelse, ryktbarhet, RYKTE } from './rykten';
import { DJUR } from './redskap';
import { djurDodat } from './seder';
import { handelsPris } from './handel';
import { notis } from './notiser';
import { ARMAR, BEN, FOTTER, HANDER, HALSA, VARD, halsaSteg, skada, vardGor, vardKalla, vardKan, type Kroppsdel, type SkadaTyp } from './halsa';
import { SJUKDOMAR, SJUK_DOD, insjukna, sjukPaResan, sjukSteg } from './sjukdom';
import { DODSORSAKER, die, type Dodsorsak } from './liv';
import { GRODOR, rutorAv } from './odling';
import { TORKA } from './torka';
import { BYREL, byHandelse, gavaRel } from './byrel';
import { kronikaBer } from './historik';
import { antal, han, heltOrd, hans, honom, horText, liten, och, spelTid, stor, tal } from './ord';
import { personFalt } from './berattelser';
import { tanke } from './tankar';
import { upplev } from './uppvaxt';
import { SAMTAL } from './samtal';
import { minnsRel } from './relationer';
import { resBehov as resBehovMatt, resDod, resHandelse, resSkadad, resSlut, resUt } from './resstat';
// "en sak", "tre saker"
const saker = (n: number) => n === 1 ? 'en sak' : `${tal(n)} saker`;

export const RESA = balans('resa', {
  minDygn: 0.1, // en resa tar minst så här många dygn, också till en plats på byns egen ruta i världen
  samlaSek: 3600, // så länge (sekunder i verkligheten) ledaren får samla sällskapet innan resan ställs in (en timme, ett kvarts dygn i spelet)
  // packningen (steg 11.5.3)
  margModig: 1, margMitt: 1.25, margForsiktig: 1.5, // ledarens marginal: den modiga och slarviga, mitten och den försiktiga
  utanVatten: 0.5, // en sträcka utan vatten längre än så många dygn kräver vattensäckar: så många som resenärerna dricker på den (steg 15.1.88)
  sackar: 2, // så många behållare för vatten bär en resenär (hur mycket en rymmer står i fältet klunkar på dess rad i SAKER)
  foderPerDygn: 2, // hö per djur och dygn där det inte går att beta
  hander: 20, rygg: 20, // vikt en resenär bär i händerna och i en ryggsäck
  andelVarde: 40, // en andel per så mycket i värde för varje insats (Andelarna i tal)
  packTim: 6, // timmar en resenär väntar vid samlingsplatsen innan hen väljer om (sällskapet ställs in i steg 11.5.11)
  // behoven på vägen (steg 11.5.6): orken per timme i gång och i nattens rast, och tappet en natt utan tak
  orkGang: 0.06, // så mycket ork per timme i gång på dagen (en hel dag tar 0,72)
  orkVila: 0.1, // så mycket ork per timme i nattens rast (en hel natt ger 1,2)
  koldFran: 8, // grader: under så kallt drar natten ute ork ...
  orkKold: 0.012, // ... så mycket per timme och grad under koldFran, för den som inte ryms i tälten
  orkBlot: 0.08, // så mycket per timme i det kraftigaste regnet eller snöfallet, för den som inte ryms i tälten
  talt: 4, // så många ryms i ett tält
  orkFartFran: 0.5, orkFartMin: 0.6, // under så mycket ork går sällskapet långsammare, jämnt ner till orkFartMin vid ingen ork
  // farten (steg 11.5.7)
  fartBarn: 0.75, fartGammal: 0.75, fartBen: 0.5, // barn och gamla, och den med skadade ben (ner till så här)
  lastFran: 0.5, lastMin: 0.8, // lasten bromsar över så stor del av bärförmågan, jämnt ner till lastMin vid full last
  snoFran: 0.3, snoFart: 0.8, // så mycket snö på marken, och farten i den för den som går utan snöskor (resSnoFart)
  dagTim: 12, // timmar i gång per dygn (dagsljuset, isLight)
  // besöket hos en rad (steg 11.5.8)
  besokInst: 2, // så mycket bättre blir inställningen hos byn som får besök
  matKvar: 0.5, // så stor del av sin mat säljer en by högst
  mott: 3, // så många av byns folk som huvudbyn mött minns raden
  // att samla till en resa (steg 11.5.10)
  vikt: 0.03, // poängen per väntat värde (arbetstimmar) per dygn borta och resenär, på samma skala som Förbättra (VAL.forb…)
  bud: 20, // äran av att bära byns besked, för en medelmåttigt lämplig (arbetstimmar; lämpligheten: karisma, Handel och släkt i byn, steg 11.6.23)
  budSlakt: 0.5, // så mycket mer lämplig är den som har släkt i byn (kommer därifrån)
  budGava: 40, // så mycket (i grundvärde) av det byn har över bär ett vänligt bud som gåva
  // turnén (steg 11.8.18)
  turneGava: 30, // gåvan (i grundvärde, hela saker) en grannby ger den bästa, som hela byn talar om, efter ett framträdande; mindre för den mindre kända och skickliga
  turneVan: 10, // grannbyn måste tycka så här bra om byn (hållningen, -100 till 100) för att ta emot en turné
  slaktVarde: 0.2, // det väntade värdet av att hälsa på släkt och nära vänner i en grannby, per poäng i relationen till dem (arbetstimmar; släkt har 25 från början, REL.slakt)
  seVarde: 15, // det väntade värdet av att se en plats man bara hört rykten om, för en medelmåttigt nyfiken (arbetstimmar)
  omvag: 1.5, // en väg ingen gått räknas som fågelvägen gånger så här mycket
  poangTim: 1, // så ofta (timmar i spelet) resans poäng för varje plats räknas om (steg 12.1.11)
  // kallelsen (steg 11.5.11)
  kraftPerFara: 15, // den kraft sällskapet behöver per del av ledens fara (en medelstark vuxen har kraften 1)
  foljMod: 0.4, foljTycke: 0.4, foljNyfiken: 0.3, foljSlump: 0.6, // viljan att följa med: modet, tycket om ledaren, nyfikenheten och slumpen ...
  foljVinst: 0.05, // ... och den egna delen av resans väntade värde per dygn (värdet delat med resenärerna) ...
  folj: 0.35, // ... över så mycket följer man med
  // dagboken och redogörelsen (steg 11.5.13)
  minns: 20, // så många resor som kommit hem minns byn (redogörelsen), de äldsta glöms
  // vägens händelser (steg 11.5.14)
  fardSank: 0.5, // den bästa i sällskapet med full färdighet (20) ändrar risken så här mycket (sänker den, eller höjer ett fynd)
  vilseStig: 0.02, // risken per dygn att gå vilse på stig, led och väg (på obanad mark står den i VAGHANDELSER)
  vilseTim: 4, // timmar i gång som går förlorade när sällskapet går vilse
  ovaderTim: 6, ovaderOrk: 0.2, // timmar sällskapet väntar ut ovädret, och orken det drar för den som inte ryms i tälten
  ovaderNb: 2, // risken för oväder gånger (1 + så här mycket gånger regnet eller snön just nu, 0–1)
  tappadLast: 2, // risken att tappa något gånger (1 + så här mycket gånger lasten delat med bärförmågan)
  fyndMat: 0.5, // portioner per resenär i ett fynd av mat (minst en hel)
  fyndVarm: 5, fyndKall: 0.3, // under så många grader hittar sällskapet bara så stor del så ofta
  hjulTim: 8, // timmar det tar att laga ett trasigt hjul för den som inte kan hantverk; den bästa i sällskapet kortar det (fardSank) (steg 12.1.144)
  viltMin: 0.15, // chansen att fälla viltet för ett sällskap utan jägare; den bästa jägaren höjer den upp till 1 vid full färdighet (steg 12.1.144)
  viltKott: 3, // kött i packningen när sällskapet fäller viltet (en kanins kött)
  viltTim: 2, // timmar jakten tar, fälld eller inte
  // grälet och översvämningen (steg 15.1.92)
  gralNod: 1, // risken för gräl gånger 1 + så här mycket gånger nöden: hungern, törsten och tröttheten tillsammans (0–3) ...
  gralOvan: 2, // ... och gånger 1 + så här mycket gånger hur illa de två som tycker sämst om varandra tycker (0–1, relationen under 0)
  flodRegn: 1, flodSmalt: 1, // översvämningen: risken gånger regnet eller snöfallet (0–1) och snösmältningen (snö på marken i töväder)
  flodTim: 12, // timmar i gång sällskapet väntar tills vattnet sjunkit
  // det man ser på vägen (steg 15.1.91)
  hemligSe: 2, // en hemlig plats på eller bredvid rutan ses med den här chansen per dygn gånger den bästa spårarens färdighet (jakt, 0–1)
  // när maten tar slut (steg 11.5.15)
  hungerKost: 5, // det ett dygn utan mat kostar en resenär, i värde (samma skala som resans värde)
  tidKost: 3, // det ett dygn längre resa kostar en resenär, i värde
  matEmpati: 0.5, matTycke: 0.5, // ledarens omtanke väger hungern tyngre: empatin och tycket om de andra resenärerna
  // letandet längs vägen (steg 15.1.90): det sällskapet hittar per timme det letar, och vad som ändrar det
  letaPerTim: 0.1, // portioner per timme för en som letar på skogsmark på hösten; fler hittar roten ur antalet gånger så mycket (marken längs en led har bara så mycket). En dag ger då mindre än en äter, men mer än halva: i halv fart drygar letandet ut packningen för den som är ensam eller två
  letaFart: 0.5, // den del av dagen sällskapet letar går det i så här stor del av farten
  letaTid: [0.1, 0.4, 0.7, 1], // årstiden: istid, vår, sommar, höst (mest på hösten)
  letaKall: 0.1, // under fyndVarm grader hittar det så här stor del (nästan inget i kylan)
  letaOmTim: 12, // timmar innan ledaren väger igen hur stor del av dagen sällskapet letar
  matOmTim: 12, // timmar innan ledaren väger igen, om det fortfarande inte finns mat
  orkSvalt: 0.02, // så mycket ork per timme drar hungern när mättnaden är slut
  olyckaObanad: 2, // en olycka är så här mycket vanligare på obanad mark än på stig, led och väg (steg 11.5.16)
  olyckaMin: 0.2, olyckaMax: 0.7, // hur svår skadan blir (som i OLYCKOR: de flesta lätta)
  langsam: 0.7, // en resenär under den här farten är långsam, och ledaren väger utvägarna i UTVAGAR (steg 11.5.17)
  utvagOmTim: 12, // så många timmar innan ledaren väger igen
  personVikt: 60, // en människa som åker på ett djur eller en vagn väger så här mycket (som packningen)
  barFart: 0.75, // ett sällskap som bär en bår går så här mycket långsammare
  rastTim: 24, // en rast för att vila upp sig
  lamnaKost: 150, // det kostar ledaren så mycket att lämna någon (i värde), mer för den som bryr sig och om hen tycker om personen
  lamnaEmpati: 0.5, lamnaTycke: 1,
  behovVarde: 50, // så mycket (i värde) är en portion mat, en vattensäck, ett hö eller ett tält värt när resan behöver det för dygnen som återstår (steg 12.1.145)
  gommaDygn: 20, // det som släpps ligger i en gömma så här många dygn (år i spelet)
  karavanDygn: 20, // det rövarna inte orkar bära ligger i en karavanrest så här många dygn (år i spelet, steg 15.1.75)
  hallerMax: 60, // dygn: så långt fram räknar den som packar med hur länge maten håller (steg 15.1.93)
  forsvunnen: 3, // kommer ingen hem räknas resenärerna som försvunna efter så många gånger den väntade tiden (steg 11.5.18)
});
// det en resenär äter och dricker per dygn på vägen (steg 15.1.88, Packningen i tal): kroppens tal, som i byn (kroppensMat i
// ekonomi.ts för en vuxen, ungefär två portioner). På vägen äter sällskapet en portion var när gruppens mättnad sjunkit under
// KROPP.hungrig (behovBit), så alla resenärer äter som en vuxen. Vattnet: säckarna per dygn som gruppen dricker ur en per resenär
// när vätskan sjunkit under TORST.torstig, med törsten i dagsljuset och den långsammare i nattens sömn
export const matPerResenar = () => 24 / KROPP.hungerTim / KROPP.mattar;
export const drickPerResenar = () => (RESA.dagTim + (24 - RESA.dagTim) * TORST.somn) / TORST.tim / (1 - TORST.torstig);
// vägvalet (vagval.ts, steg 15.1.217): så länge vätskan räcker utan säck i klocktid, med törsten på dagen och i nattens sömn
VATTENKROK.dygn = () => TORST.tim / (RESA.dagTim + (24 - RESA.dagTim) * TORST.somn);
// behållarna för vatten på resan (steg 16.3.140): sakerna med fältet klunkar i SAKER (en klunk släcker törsten en gång för en
// resenär). Packningen väljer bland dem som finns (har) den som rymmer flest klunkar för sin vikt; undefined när ingen finns
export const klunkarAv = (k: string) => SAKER[k]?.klunkar ?? 0;
export function vattenSak(har: (k: string) => boolean = () => true): string | undefined {
  let b: string | undefined;
  for (const k of Object.keys(SAKER)) if (klunkarAv(k) > 0 && har(k) && (!b || klunkarAv(k) / viktOf(k) > klunkarAv(b) / viktOf(b))) b = k;
  return b;
}
// den vattenbehållare en by i världen packar: bland dem den kan göra (tekniken i sakens recept; tek = byns tekniker)
// Svaret minns per array av tekniker, som utrustningen (utrMinne i radanfall.ts, steg 16.3.415)
const vattenSakMinne = new WeakMap<readonly string[], { k: string | undefined }>();
export function vattenSakFor(tek: readonly string[]): string | undefined {
  let m = vattenSakMinne.get(tek);
  if (!m) vattenSakMinne.set(tek, m = { k: vattenSak(k => { const t = SAKER[k]?.skaffa?.tek; return !t || tek.includes(t); }) });
  return m.k;
}
// behållarna för vatten som finns (har: hur många av sorten k), i hela stycken: den som rymmer flest klunkar för sin vikt först
export function resKarl(har: (k: string) => number): [string, number][] {
  return Object.keys(SAKER).filter(k => klunkarAv(k) > 0).map((k): [string, number] => [k, Math.floor(har(k) + 1e-9)]).filter(([, m]) => m >= 1)
    .sort((a, b) => klunkarAv(b[0]) / viktOf(b[0]) - klunkarAv(a[0]) / viktOf(a[0]));
}
// behållarna i pack som väger högst vikt, de som rymmer flest klunkar för sin vikt först
export const tagKarlVikt = (pack: Record<string, number>, vikt: number) => {
  const ut: Record<string, number> = {};
  let rum = vikt;
  for (const [k, n] of resKarl(k => pack[k] ?? 0)) { const m = Math.min(n, Math.floor(Math.max(0, rum) / viktOf(k) + 1e-9)); if (m > 0) { ut[k] = m; rum -= m * viktOf(k); } }
  return ut;
};
// högst max behållare ur sorterna i deras ordning (resKarl), sorten och antalet
export function tagKarl(sorter: [string, number][], max: number) {
  const pack: Record<string, number> = {};
  let m = 0;
  for (const [k, har] of sorter) { const n = Math.min(har, max - m); if (n > 0) { pack[k] = (pack[k] ?? 0) + n; m += n; } }
  return pack;
}
// vikten av behållarna i packningen (sakerna med klunkar)
export const karlVikt = (pack: Record<string, number>) => Object.entries(pack).reduce((a, [k, n]) => a + (klunkarAv(k) > 0 ? Math.floor(n ?? 0) * viktOf(k) : 0), 0);
// behållarna för vatten i packningen, i hela stycken
export const karlIPack = (pack: Record<string, number>) => Object.entries(pack).reduce((a, [k, n]) => a + (klunkarAv(k) > 0 ? Math.floor(n ?? 0) : 0), 0);
// vattensäckarna för en sträcka utan vatten på torr dygn: så många som rymmer de klunkar n resenärer dricker på den, när den är
// längre än RESA.utanVatten, och högst RESA.sackar per resenär
export const packVatten = (n: number, torr: number, per: number) => torr > RESA.utanVatten ? Math.min(n * RESA.sackar, Math.ceil(Math.ceil(n * torr * drickPerResenar() - 1e-9) / per - 1e-9)) : 0;
// klunkarna i säckarna när de fylls: alla packade säckar fulla
// hälsans läge på vägen ur mättnaden och vätskan (steg 16.1.62): svälten först, sedan törsten, och med mat och vatten nog läker
// hälsan, i samma ordning som halsaLage i steg.ts. Prognosen (vattenLangsVagen), kroppBarResan och fardKropp (fardresa.ts) frågar den
export const halsaPaVagen = (matt: number, vatska: number): 'svalt' | 'torst' | 'laker' | undefined => matt <= 0 ? 'svalt' : vatska <= 0 ? 'torst' : matt > KROPP.lakerMat && vatska > TORST.laker ? 'laker' : undefined;
export const fullaKlunkar = (pack: Record<string, number>) => { let a = 0; for (const k in pack) { const kl = klunkarAv(k); if (kl > 0) a += Math.floor(pack[k] ?? 0) * kl; } return a; };
// ---------- vattnet längs vägen i klocktid (Packningen i tal, Orken och tälten på resan) ----------
// Resan räknas timme för timme som på vägen (behovSteg och kroppBarResan): i dagsljuset går resenärerna fart gånger
// VARLD.gangPerDygn / RESA.dagTim av rutornas kostnad i timmen, och på natten står de. Vätskan sjunker som törsten (i sömnen
// långsammare), vid vatten dricker de och fyller säckarna, och på en torr sträcka dricker de en klunk var när de är törstiga.
// Utan vätska tär det på hälsan (TORST.tomTim timmar till döden) och med vätska läker den (KROPP.lakerTim), så att skadan av
// många torra sträckor räknas ihop. Vägen dit (rutor), tiden framme (stanna timmar, vid vatten om målet har det) och, med hem,
// samma väg tillbaka. Orken följer gången, natten och kölden utan tak, och hungern och törsten drar den som på vägen, och låg
// ork sänker farten (orkFart). Maten i packningen äts som på vägen, och vägens händelser tar sina väntade timmar (vagForlust) och
// vargarna sin väntade mat. Svarar med den största skadan av törst och svält (0 = ingen, 1 = döden) på hela resan och fram till målet
// (fram), timmarna utan vatten och portionerna de hittar.
// letandet på en väntad resa: den del av dagen de letar tills ledaren väger igen vid byt (a) och därefter (sedan), portionerna per timme
// i dagsljuset där marken är 1 (kraft), marken på rutorna dit och hem och det som redan är påbörjat (arb)
export interface LetaPlan { a: number; sedan: number; byt: number; kraft: number; ut: readonly number[]; hem?: readonly number[]; arb?: number }
export interface VattenResa { rutor: readonly number[]; t0: number; fart: number; n: number; klunkar: number; vatska?: number; halsa?: number; stanna?: number; hem?: boolean; fs?: Fardsatt; mat?: number; matHall?: [number, number][]; utan?: number; ork?: number; forlust?: number; matForlust?: number; stot?: { t: number; tim: number; mat: number; klunkar?: number }; perKar?: number; matt?: number; leta?: LetaPlan } // matt: mättnaden nu (utan: mätta); leta: letandet längs vägen (LetaPlan); stot: en händelse på vägen vid t, som tar tim timmar och mat portioner på en gång (fardRisk, steg 15.2.14); mat: portionerna i packningen (utan: mat nog); matHall: portionerna och dygnen från t0 de håller (hallerDygn), som ruttnar på vägen (steg 15.2.14); utan: den del som inte ryms i tälten; forlust: väntade timmar per dygn som vägens händelser tar; matForlust: väntade portioner per dygn som vargarna tar; perKar: klunkarna i en av de behållare som packats, de som försvinner när en tappas (vagSkada)
// Det som är lika för alla prov av samma resa (steg 16.3.415): vattnet på vägen dit och hem och vägen hem. Den som provar en resa
// flera gånger (karlFor, vagSkada, letaValAv) räknar det en gång (vagBas) och skickar med det
export interface VagBas { hem?: readonly number[]; vatten: boolean[]; hemVatten: boolean[]; mal: boolean }
export function vagBas(s: State, o: Pick<VattenResa, 'rutor' | 'hem' | 'fs' | 't0'>): VagBas | undefined {
  const vl = s.varld, v = varldMark(s);
  if (!vl || !v || o.rutor.length < 1) return undefined;
  // vägen hem är den vägvalet ger från målet, som resan själv tar när den vänder (satVag och vandHem), inte samma väg baklänges
  const vid = (i: number) => rutaVid(s, i).vatten, fran = o.rutor[0]!, mal = o.rutor[o.rutor.length - 1]!, hemVag = o.hem && fran !== mal ? vagMellan(vl, v, mal, fran, o.fs ?? 'fots', o.t0) : undefined;
  const hem = o.hem ? (hemVag ? vagRutor(hemVag, v.w) : [...o.rutor].reverse()) : undefined;
  return { hem, vatten: o.rutor.map(vid), hemVatten: (hem ?? []).map(vid), mal: vid(mal) };
}
// Resans timmar från t0 (steg 16.3.415): dagsljuset, istiden och det väntade tappet i ork en natt utan tak (vantadNattTapp för hela
// gruppen). De beror bara på tiden och byns kalender, och alla färder som vägs vid samma tid frågar efter samma timmar
interface ResTimmar { t0: number; kal: State['kal']; founded: number; seed: number; slut: number; t: number[]; ljus: boolean[]; frusen: boolean[]; natt: number[]; rutt: number[]; haller: Map<number, number> }
const RES_TIMMAR = 8; // så många tider sparas per by
const resTimmar = new WeakMap<State, ResTimmar[]>();
function timmarFran(s: State, t0: number, n: number): ResTimmar {
  let l = resTimmar.get(s);
  if (!l) resTimmar.set(s, l = []);
  let r = VAGPROV.utan ? undefined : l.find(x => x.t0 === t0 && x.kal === s.kal && x.founded === s.founded && x.seed === s.seed);
  if (!r) { ageIndex(s, t0); /* kalendern finns */ l.unshift(r = { t0, kal: s.kal, founded: s.founded, seed: s.seed, slut: t0, t: [], ljus: [], frusen: [], natt: [], rutt: [], haller: new Map() }); if (l.length > RES_TIMMAR) l.pop(); }
  while (r.t.length < n) {
    const t = r.slut, ljus = isLight(t);
    r.t.push(t); r.ljus.push(ljus); r.frusen.push(iIstiden(ageIndex(s, t))); r.natt.push(ljus ? 0 : vantadNattTapp(s, 1, t)); r.slut = t + HOUR;
  }
  return r;
}
// bas: vagBas för samma väg; ofarlig: sluta räkna så fort resan ger någon skada (karlFor frågar bara om den gör det)
export function vattenLangsVagen(s: State, o: VattenResa, bas = vagBas(s, o), ofarlig = false): { skada: number; fram: number; utanTim: number; tim: number; hittat: number } {
  const vl = s.varld, v = varldMark(s);
  if (!vl || !v || !bas || o.rutor.length < 1 || o.n <= 0) return { skada: 0, fram: 0, utanTim: 0, tim: 0, hittat: 0 };
  // kostnaderna på marken som den är när de går där (steg 15.2.14): tinad och frusen
  const fs = o.fs ?? 'fots', kost: (Float32Array | undefined)[] = [undefined, undefined];
  // farten är sällskapets utan orken, gånger orkFart av orken som räknas här, och de timmar vägens händelser väntas ta (stå still)
  const per = VARLD.gangPerDygn / RESA.dagTim * Math.max(0.05, o.fart) * Math.max(0.1, 1 - (o.forlust ?? 0) / RESA.dagTim);
  const n = o.n, utanTak = o.utan ?? 0, matFl = (o.matForlust ?? 0) / 24, stopp = ofarlig ? 1 - 1e-9 : 0;
  let vatska = o.vatska ?? 1, halsa = o.halsa ?? 1, minH = halsa, klunk = o.klunkar, utan = 0, ork = o.ork ?? 1, matt = o.matt ?? 1, mat = o.mat ?? Infinity, arb = o.leta?.arb ?? 0, hittat = 0, tagen = 0; // tagen: det vargarna väntas ha tagit av nästa portion
  let h0 = 0, T = timmarFran(s, o.t0, 48); // h0: timmen i resan
  // maten som ruttnar: varje slag håller sina dygn, och den som håller kortast äts först (kortastMat), som i packningen
  const hall = o.matHall?.map(([m, d]) => ({ n: m, slut: o.t0 + d * DAY })).sort((a, b) => a.slut - b.slut);
  if (hall) mat = hall.reduce((x, h) => x + h.n, 0);
  let stot = o.stot, vanta = 0, tappat = 0; // tappat: klunkarna i säckarna som tappats, som inte fylls igen
  const taMat = (m: number) => { if (!hall) { mat = Math.max(0, mat - m); return; } for (const h of hall) { const x = Math.min(h.n, m); h.n -= x; m -= x; if (m <= 1e-9) break; } mat = 0; for (const h of hall) mat += h.n; };
  // talen för en timme, uträknade en gång för hela resan
  const torrDag = 1 / TORST.tim, torrNatt = TORST.somn / TORST.tim, torstig = TORST.torstig, hunger = 1 / KROPP.hungerTim, hungrig = KROPP.hungrig, laker = 1 / KROPP.lakerTim, svalt = 1 / KROPP.svaltTim, torstar = 1 / TORST.tomTim;
  const orkGang = RESA.orkGang, orkVila = RESA.orkVila, orkSvalt = RESA.orkSvalt;
  const letar = () => !o.leta ? 0 : T.t[h0]! < o.leta.byt ? o.leta.a : o.leta.sedan; // den del av dagen de letar nu
  const timme = (vatten: boolean, gar: boolean, mark = 0) => { // mark: så mycket mat rutan de går över ger den som letar
    const dag = T.ljus[h0]!, t = T.t[h0]!;
    vatska = Math.max(0, vatska - (dag ? torrDag : torrNatt));
    if (vatten) { vatska = 1; klunk = Math.max(0, o.klunkar - tappat); }
    else if (vatska < torstig && klunk >= n) { klunk -= n; vatska = 1; }
    if (hall) { mat = 0; for (const h of hall) { if (h.slut <= t) h.n = 0; mat += h.n; } }
    if (dag && mark && o.leta) { // det de hittar läggs i packningen i hela portioner, när de hittat det (letaBit)
      arb += letar() * o.leta.kraft * mark;
      const m = Math.floor(arb + 1e-9);
      if (m > 0) { arb -= m; mat += m; hittat += m; hall?.push({ n: m, slut: Infinity }); }
    }
    matt = Math.max(0, matt - hunger);
    if (matFl && mat > 0 && (tagen += matFl) >= 1 - 1e-9) { taMat(1); tagen -= 1; } // vargarna tar hela portioner: den sista går att äta tills den är tagen
    const at = matt < hungrig ? Math.min(n, Math.floor(mat + 1e-9)) : 0; // räcker maten inte till alla delar de på den (behovSteg)
    if (at > 0) { taMat(at); matt = Math.min(1, matt + KROPP.mattar * at / n); }
    // orken som på vägen (behovSteg): gången, nattens vila och kölden utan tak, och hungern och törsten som drar
    if (dag && gar) ork -= orkGang; else if (!dag) ork += orkVila - utanTak * T.natt[h0]!;
    if (matt <= 0) ork -= orkSvalt;
    if (vatska <= 0) { ork -= orkSvalt; utan++; }
    ork = clamp(ork, 0, 1);
    const hl = halsaPaVagen(matt, vatska); // som kroppen på vägen (steg 16.1.62)
    if (hl === 'laker') halsa = Math.min(1, halsa + laker); else if (hl) halsa -= hl === 'svalt' ? svalt : torstar;
    if (halsa < minH) minH = halsa;
    if (++h0 >= T.t.length) T = timmarFran(s, o.t0, 2 * h0);
  };
  const ga = (l: readonly number[], vatten: boolean[], mark?: readonly number[]) => {
    let j = 0, gang = 0;
    const sist = l.length - 1;
    for (let h = 0; j < sist && h < RESA.hallerMax * 24 && halsa > 0 && !(minH < stopp); h++) {
      if (stot && T.t[h0]! >= stot.t) { taMat(stot.mat); vanta += stot.tim; tappat += stot.klunkar ?? 0; klunk = Math.max(0, klunk - (stot.klunkar ?? 0)); stot = undefined; }
      if (vanta > 0) vanta--; // händelsen håller dem kvar
      else if (T.ljus[h0]) {
        gang += per * orkFart(UTAN_BEHOV, ork) * letaFartAv(letar());
        const fr = T.frusen[h0]!, kk = kost[+fr] ??= kostnader(vl, v, fs, fr);
        while (j < sist) { const k = kk[l[j + 1]!]!, c = isFinite(k) ? k : 1; if (gang < c - 1e-9) break; gang -= c; j++; }
      }
      timme(vatten[j]!, true, mark?.[j]);
    }
  };
  ga(o.rutor, bas.vatten, o.leta?.ut);
  const fram = clamp(1 - minH, 0, 1); // skadan när de når vägens slut
  for (let h = 0; h < (o.stanna ?? 0) && halsa > 0 && !(minH < stopp); h++) timme(bas.mal, false);
  if (bas.hem) ga(bas.hem, bas.hemVatten, o.leta?.hem);
  return { skada: clamp(1 - minH, 0, 1), fram, utanTim: utan, tim: (T.t[h0]! - o.t0) / HOUR, hittat };
}
const UTAN_BEHOV = {};
// den väntade skadan av törst och svält med vägens händelser (fardRisk, steg 15.2.14): en händelse kommer på en gång och tar sina
// timmar och sin mat (vargarna sex portioner, inte en bråkdel varje dygn). Resan räknas utan händelser, och för varje händelse
// (VAGHANDELSER) med den som en stöt mitt på vägen, så många som väntas när den kommer (minst en). Den väntade skadan är resans
// utan händelser och det varje händelse lägger till, vägt med chansen att den kommer under resan
// En tappad sak är en vattensäck när färden bär sådana (klunkarna i den försvinner), annars inget som räknas här
export function vagSkada(s: State, o: VattenResa, fl: { per: VagStot[] }, vb = vagBas(s, o)) {
  const bas = { ...o, forlust: 0, matForlust: 0 }, r0 = vattenLangsVagen(s, bas, vb), sack = o.klunkar > 0 ? o.perKar ?? 0 : 0; // klunkarna i en av behållarna färden packat
  let skada = r0.skada;
  for (const h of fl.per) {
    const lam = h.dygn * r0.tim / 24;
    if (lam <= 1e-9) continue;
    const p = 1 - Math.exp(-lam), m = lam / p;
    if (!h.tim && !h.mat && !(h.sak && sack)) continue;
    const r1 = vattenLangsVagen(s, { ...bas, stot: { t: o.t0 + r0.tim / 2 * HOUR, tim: m * h.tim, mat: m * h.mat, klunkar: Math.min(o.klunkar, m * h.sak * sack) } }, vb);
    skada += p * Math.max(0, r1.skada - r0.skada);
  }
  return clamp(skada, 0, 1);
}
// ---------- det som fattas på resan (steg 16.3.557, Flera samhällen: Packningen) ----------
// Vad maten och vattnet i en packning som inte räcker väntas kosta en resa med n resenärer tillsammans: ett ställe för den som väljer
// resan (resMal), den som väljer att följa med (kallelse), sällskapet när det packat (redoAttGa) och färderna från byarna i världen
// (fardRisk och packaFard). Vägen räknas timme för timme (vagSkada: törsten, svälten och läkningen i samma tal som TORST, KROPP och
// svaltDod, med vägens händelser), och fattas mat räknas det letandet längs vägen väntas ge, den del av dagen ledaren skulle leta (letaValAv).
// vo: vägen, farten de väntas gå i (ledarens marginal hör till packningen, inte till det de väntar sig, som i letaVal), tiden framme och tälten; behov: portionerna resan behöver (0: maten räknas inte);
// vet: det ledaren vet om marken längs vägen och vad letandet ger där (letaVet).
// kost: för varje resenär, i resans värde: skadan gånger RESA.lamnaKost, dygnen utan mat gånger RESA.hungerKost och de dygn letandet
// gör resan längre gånger RESA.tidKost. doda: så många av dem som väntas dö: hela gruppen delar mat och vatten, och tar det slut så länge
// att den med sämst hälsa dör (vattenLangsVagen med vägens väntade förluster, som karlFor räknar behållarna med) räcker packningen inte
export interface NodLage { n: number; dygn: number; behov: number; pack: Record<string, number>; vo: Omit<VattenResa, 'klunkar' | 'mat'>; fl: { per: VagStot[] }; vb?: VagBas; vet: () => LetaVet | undefined }
export interface ResNod { skada: number; utanMat: number; kost: number; doda: number; vo: VattenResa }
export function resNod(s: State, x: NodLage): ResNod {
  const { n, pack, fl } = x, vb = x.vb ?? vagBas(s, x.vo), fart = x.vo.fart, stanna = (x.vo.stanna ?? 0) / 24, basta = resKarl(k => pack[k] ?? 0)[0];
  const mat = FOOD.filter(k => (pack[k] ?? 0) >= 1).map((k): [number, number] => [Math.floor(pack[k]!), hallerDygn(s, k, x.vo.t0)]), har = mat.reduce((a, [m]) => a + m, 0);
  const vatten = { klunkar: fullaKlunkar(pack), perKar: basta ? klunkarAv(basta[0]) : 0 }, saknas = Math.max(0, x.behov - har), gang = Math.max(0, x.dygn - stanna);
  const vet = saknas > 0 ? x.vet() : undefined, leta = vet ? letaValAv(s, { n, kvar: x.dygn, gang, vet, har, fart, vo: { ...x.vo, ...vatten } }, vb)[0] : undefined;
  const fynd = leta?.fynd ?? 0, langre = leta?.langre ?? 0;
  const vo: VattenResa = { ...x.vo, ...vatten, fart, ...x.behov > 0 ? { matHall: mat } : {}, leta: leta?.plan }, doda = vattenLangsVagen(s, vo, vb).skada >= 1 - 1e-9 ? n : 0;
  const skada = Math.max(0, vagSkada(s, vo, fl, vb) - (1 - (x.vo.halsa ?? 1))), utanMat = Math.max(0, saknas - fynd) / matPerResenar() / n;
  return { skada, utanMat, kost: RESA.lamnaKost * skada + RESA.hungerKost * utanMat + RESA.tidKost * langre, doda, vo };
}
// vägens väntade förluster längs rutorna (vagForlust, med risken där varje ruta ligger) för n resenärer, ett snitt över rutorna
export function vagForlustLangs(s: State, rutor: readonly number[], n: number) {
  if (!rutor.length) return { tim: 0, mat: 0, fara: 0, per: [] as VagStot[] };
  let tim = 0, mat = 0, fara = 0, m = 0;
  const per = new Map<string, VagStot>();
  const steg = Math.max(1, Math.floor(rutor.length / 12));
  for (let j = 0; j < rutor.length; j += steg) {
    const x = vagForlust(s, { id: -1, by: -1, ledare: -1, medl: [], djur: [], fordon: [], mal: -1, skal: 'handel', skede: 'ute', borjan: 0, t: 0, pack: {}, insatser: [], dagbok: [], fardAv: { id: -1, n }, ruta: rutor[j] });
    tim += x.tim; mat += x.mat; fara += x.fara; m++;
    for (const h of x.per) { const e = per.get(h.id); if (e) e.dygn += h.dygn; else per.set(h.id, { ...h }); }
  }
  return { tim: tim / m, mat: mat / m, fara: fara / m, per: [...per.values()].map(h => ({ ...h, dygn: h.dygn / m })) };
}
// de behållare för vatten (sakerna med klunkar) som behövs för att resan inte ska ge någon skada av törst (vattenLangsVagen):
// en i taget ur sorterna i deras ordning (resKarl: flest klunkar för vikten först, så många som finns av var), högst
// RESA.sackar per resenär sammanlagt; räcker de inte, så många som går. Svarar med sorten och antalet
export function karlFor(s: State, o: Omit<VattenResa, 'klunkar'>, sorter: [string, number][], vb = vagBas(s, o)) {
  const max = o.n * RESA.sackar, pack: Record<string, number> = {};
  if (vattenLangsVagen(s, { ...o, klunkar: 0 }, vb, true).skada <= 1e-9) return pack;
  let m = 0, kl = 0;
  for (const [k, har] of sorter) for (let j = 0; j < har && m < max; j++) {
    pack[k] = (pack[k] ?? 0) + 1; m++; kl += klunkarAv(k);
    if (vattenLangsVagen(s, { ...o, klunkar: kl }, vb, true).skada <= 1e-9) return pack;
  }
  return pack;
}
// det sällskapet behåller för vägen och inte säljer (maten säljs inte heller, och inte behållarna för vatten: fältet klunkar)
export const BEHALL = ['torrgras', 'talt', 'silver', 'packsadel', 'ridsadel', 'vagn'];
// sällskapets mål och hemby i världen (kodgenomgången, fynd 185)
const slMal = (s: State, sl: Sallskap) => s.varld && kandPlats(s.varld, sl.mal); // också en plats byn tror finns men som tagits bort (steg 12.1.146)
const slHem = (s: State, sl: Sallskap) => s.varld && byPlats(s.varld, sl.by);
// det sällskapet kan sälja eller ge bort: inte det det behåller eller maten, och bara det som har ett värde (kodgenomgången, fynd 185)
export const saljbar = (k: string) => !BEHALL.includes(k) && !klunkarAv(k) && !FOOD.includes(k) && grundvarde(k) > 0;

// skälen att resa: namnet, vilka sorters platser som är ett mål, och hur länge (dygn) sällskapet stannar framme
export interface ResmalDef { namn: string; resa: string; kort?: string; syfte?: string; mal: readonly LandmarkId[]; stannar: number } // kort och syfte: färden och syftet var för sig i krönikan (steg 15.1.117) // resa: färden i en mening ("kom hem från en handelsresa")
export const RESMAL = {
  handel: { namn: 'Handel', resa: 'en handelsresa', mal: ['by', 'handelslager'], stannar: 1 },
  uppdrag: { namn: 'Uppdrag', resa: 'ett uppdrag', mal: ['by', 'ruin', 'helig', 'gravhog', 'runsten', 'fyndplats', 'utpost', 'rovarlager', 'gomma', 'karavanrest'], stannar: 1 },
  turne: { namn: 'Turné', resa: 'en turné', mal: ['by'], stannar: 1 },
  slakt: { namn: 'Besök hos släkt', resa: 'en släktresa', kort: 'en färd', syfte: ' för att hälsa på släkt och vänner', mal: ['by'], stannar: 2 },
  se: { namn: 'Se en plats', resa: 'en färd för att se platsen', kort: 'en färd', syfte: ' för att se platsen', mal: ['ruin', 'helig', 'gravhog', 'runsten', 'fyndplats', 'karavanrest', 'rastplats', 'by', 'handelslager', 'utpost'], stannar: 0.25 },
  sandebud: { namn: 'Sändebud', resa: 'en färd som sändebud', kort: 'en färd', syfte: ' som sändebud', mal: ['by'], stannar: 1 },
  budbarare: { namn: 'Budbärare', resa: 'en färd med ett bud', kort: 'en färd', syfte: ' med ett bud', mal: ['by'], stannar: 0.25 }, // den som utlyst ett uppdrag skickar det till en grannby (steg 11.8.13, utlysa.ts)
  hamta: { namn: 'Hämta', resa: 'en färd till gruvan', kort: 'en färd', mal: ['silvergruva', 'jarngruva'], stannar: 1 }, // och malmen i järngruvan (steg 12.2.13) // det en plats ger: silvret i gruvan; tiden nere väljs i packskedet (steg 11.10.1)
} as const satisfies Record<string, ResmalDef>;
export type ResmalId = keyof typeof RESMAL;
// dygnen sällskapet stannar framme: tiden nere i gruvan när den är vald, annars skälets
export const stannarFor = (sl: { skal: ResmalId; nere?: number; hjalp?: 1 }) => sl.nere ?? (sl.hjalp ? UPPDRAGTAL.hjalpDygn : RESMAL[sl.skal].stannar); // hjälpen tar några dygn (steg 11.13.23)

export type Skede = 'samlas' | 'packar' | 'gar' | 'ute' | 'framme' | 'hemat' | 'hemma' | 'forsvunnet'; // forsvunnet: ingen kom hem (steg 11.5.18) // gar: på väg ut ur byn
// en insats i boken: vem som äger den, saken (eller djuret) och hur många, i hela saker, och värdet när resan började
export interface Insats { agare: number | 'by'; sak: string; n: number; varde: number; djur?: number; ting?: number } // ting: vagnen eller släden (steg 12.1.10)
export interface Sallskap {
  id: number; by: number; // sällskapets nummer och raden det kommer från
  ledare: number; medl: number[]; djur: number[]; fordon: string[]; rider?: [number, number][]; // rider: ryttaren och hästen (steg 11.11.4) // personernas och djurens id (ledaren är en av medlemmarna)
  mal: number; skal: ResmalId; skede: Skede; // målets plats i världen, skälet och skedet
  borjan: number; t: number; // när ledaren började samla, och tiden sällskapet räknats till
  ruta?: number; vag?: { fran: number; till: number; steg: string }; pos?: number; // rutan sällskapet är på, vägen och hur långt längs den (rutor)
  pack: Record<string, number>; // den gemensamma packningen, hela saker
  forlust?: [number | 'by', number, number][]; // det rövarna tog: ägaren, värdet och lägrets rad, för utlysningen hemma (steg 11.8.11, utlysa.ts)
  hjalp?: 1; hjalpTim?: number; // uppdraget är att hjälpa en by, och timmarna sällskapet arbetat i den väckta byn (steg 11.13.23)
  insatser: Insats[];
  borta?: 1; // framme fanns platsen inte längre (steg 12.1.146)
  dagbok: [number, string, DagbokId?][]; // resans dagbok: tiden, texten och händelsens slag (steg 11.5.13)
  att?: Record<string, number>; // det ledaren bestämt att packa, som resenärerna hämtar ur förrådet och bär till samlingsplatsen (steg 12.1.8)
  ut?: Utgang; vid?: number[]; packar?: number; // samlingsplatsen och kanten, de som är framme vid samlingsplatsen och när packningen började (steg 11.5.5)
  behov?: ResBehov; // mättnaden, vätskan och orken på vägen, för hela gruppen (steg 11.5.6)
  skick?: Record<string, [number, number]>; // matens skick i packningen och hur många det gällde (steg 15.1.93, ruttna)
  gang?: number; framme?: number; // gången mot nästa ruta (i rutans kostnad) och när sällskapet kom fram (steg 11.5.7)
  delning?: Andelar; // hur det delades hemma (steg 11.5.9)
  uppdrag?: number; // uppdraget sällskapet reser för (steg 11.8.4)
  vilse?: 1; // sällskapet är saknat och vägt för en vilsegång (steg 11.8.6, vilsegang.ts)
  utfall?: UppdragUtfall; // hur det gick på platsen (steg 11.8.7)
  turne?: number; // turnén är gjord: silvret grannbyn gav (steg 11.8.18)
  varor?: [string, number][]; // det ledaren tänkt sälja, som tas i packningen (steg 11.5.10)
  kop?: [string, number][]; // det ledaren tänkt köpa hem, det byn har brist på (steg 11.6.11)
  krav?: number; // kraften sällskapet behöver mot ledens fara (steg 11.5.11)
  redskap?: Ting[]; // redskapen i packningen (behållarna för vatten), som ting med sitt slitage (hamtaRedskap, steg 16.3.557)
  redoNasta?: number; // när sällskapet som väntar på mat eller vatten nästa gång ser om packningen räcker (redoAttGa, steg 16.3.557)
  berattad?: number; // när resan berättades hemma (steg 11.5.13)
  ton?: import('./byhandling').BeskedTon; av?: 'staten' | 'kyrkan'; // sändebudets besked och vem som sände det (steg 11.6.23)
  varde?: number; matNasta?: number; // resans väntade värde (resaPlan), och när ledaren väger nästa gång om maten tar slut (steg 11.5.15)
  forlorat?: number; // timmar i gång som går förlorade: vilse eller ett oväder som väntas ut (steg 11.5.14)
  spar?: number[]; mott?: string[]; // rutorna sällskapet gått sedan förra timmen, och de sällskap det mött (steg 11.6.12)
  buren?: [number, BurenSatt][]; utvagNasta?: number; // de som bärs och hur, och när ledaren väger nästa gång om någon är långsam (steg 11.5.17)
  leta?: number; letaNasta?: number; letaArb?: number; letaHel?: number; // letandet (steg 15.1.90): den del av dagen sällskapet letar, när ledaren väger igen, arbetet mot nästa portion och till när det letar hela dagen (när maten tagit slut)
  nere?: number; silverArb?: number; // dygnen nere i gruvan, valda i packskedet, och arbetet mot nästa silver (steg 11.10.1)
  drag?: { g: number; d: number; p: number; ting?: Ting }; // vagnen eller släden (steg 12.1.10): tinget, dragdjuret och den som kör; tinget självt medan det är ute ur byn
  matt?: import('./resstat').ResMatt; // det npm run resor mäter: när sällskapet gav sig av, timmarna utan mat och vatten och de som skadats (steg 15.1.84)
  fardAv?: { id: number; n: number; rn?: number }; // världens färd som går som ett sällskap genom vägens händelser, och hur många som går (steg 15.1.87, fardSom i fardresa.ts)
  vantaMat?: number; bytNasta?: number; matKopt?: number; matFick?: number; // framme utan mat för vägen hem (steg 16.3.558): hur länge sällskapet stannar innan ledaren väger igen, när det byter varor mot mat nästa gång, och portionerna det bytt till sig och fått i byn
  gaster?: [number, number][]; vacktMat?: [string, number][]; // resenärerna som gäster i den väckta byn (personens id och gästens), och maten de tog med sig dit (steg 11.13.10, vacktgast.ts)
}
export type BurenSatt = 'vagn' | 'djur' | 'bar';
// sällskapets tre tal på vägen (0–1), de fyllda vattensäckarna och fodret djuren ätit sedan sist (arbetet mot nästa hela hö)
export interface ResBehov { matt: number; vatska: number; ork: number; fulla: number; foder: number } // fulla: klunkarna kvar i vattensäckarna (en sparning från före klunkarna har en per säck, som då)

// ett nytt sällskap med ledaren som första medlem; det samlas tills det packar
export function nyttSallskap(s: State, ledare: Person, mal: number, skal: ResmalId): Sallskap | undefined {
  const vl = s.varld;
  if (!vl || vl.huvud === undefined || !bynsSallskap(s) || sallskapFor(s, ledare.id)) return undefined;
  const sl: Sallskap = { id: vl.nastaSallskap = (vl.nastaSallskap ?? 0) + 1, by: vl.huvud, ledare: ledare.id, medl: [ledare.id], djur: [], fordon: [], mal, skal, skede: 'samlas', borjan: s.now, t: s.now, pack: {}, insatser: [], dagbok: [] };
  (vl.sallskap ??= []).push(sl);
  varldRakna(vl, 'resmal:' + skal);
  return sl;
}
const pagar = (x: Sallskap) => x.skede !== 'hemma' && x.skede !== 'forsvunnet';
// byns sällskap (steg 16.3.535). Sällskapen i världen är huvudbyns resor, och personernas nummer börjar om i varje by. En väckt by eller
// plats går i samma värld men har inga sällskap och samlar inte till några (undefined): dess resor är färderna i vl.farder. Allt som
// frågar om byns eller en persons sällskap går hit; det som frågar om världens alla sällskap frågar sallskapNu
export const bynsSallskap = (s: State): readonly Sallskap[] | undefined => s.varld && arHuvudby(s) ? s.varld.sallskap ?? [] : undefined;
// sällskapet en person i byn är med i (inte de som kommit hem)
export const sallskapFor = (s: State, id: number) => bynsSallskap(s)?.find(x => pagar(x) && x.medl.includes(id));
// en till följer med medan sällskapet samlas
export function foljMed(s: State, sl: Sallskap, p: Person) {
  if (sl.skede !== 'samlas' || !bynsSallskap(s) || sallskapFor(s, p.id)) return false;
  sl.medl.push(p.id);
  return true;
}
// ett djur följer med (ett packdjur, en häst)
export function djurMed(sl: Sallskap, djurId: number) { if (!sl.djur.includes(djurId)) sl.djur.push(djurId); }
// världens sällskap som är på väg, framme eller packar (inte de som kommit hem)
export const sallskapNu = (vl: Varlden | undefined) => (vl?.sallskap ?? []).filter(pagar);

// ---------- packningen (steg 11.5.3, Packningen i tal) ----------
// ledarens marginal: 1,25 i mitten, mot 1,0 för den modiga och slarviga (högt mod, låg flit) och 1,5 för den försiktiga
export const marginal = (p: Person) => margAv(p.pot.flit, p.pot.mod);
// marginalen ur flit och mod (1–20), också för en ledare i världen (steg 15.1.86)
export function margAv(flit: number, mod: number) {
  const x = clamp(((flit - 10) - (mod - 10)) / 18, -1, 1);
  return x >= 0 ? RESA.margMitt + x * (RESA.margForsiktig - RESA.margMitt) : RESA.margMitt + x * (RESA.margMitt - RESA.margModig);
}
// finns det vatten på eller bredvid rutan (en flod, en sjö, en myr; havet är salt)
// vatten vid rutan i: en ruta vid en flod, en sjö eller en myr (havet är salt), samma som i vägvalet (vattenVid i vagval.ts,
// Flera samhällen: Packningen, där vatten finns vid sjöar och floder)
const vattenVid = (v: VarldMark, i: number) => vattenVidRutor(v)[i] === 1;
// vägen dit räknad i dygn: hela sträckan, den längsta sträckan utan vatten och dygnen där djuren inte kan beta (i en frisk
// vuxens gångfart; farten kommer i steg 11.5.7)
export interface VagDygn { rutor: readonly number[]; dygn: number; torr: number; utanBete: number; slut: number } // slut: sträckan utan vatten fram till målet (0 när det finns vatten där), steg 15.1.88
// kostnaderna på rutorna som de är vid t: den frusna marken i istiden och den tinade efter (steg 15.2.14). En resa som ger sig av
// på isen och kommer fram när den gått räknar varje ruta med marken som den är när den väntas gå där, som gången gör (gaLangs)
export const kostnaderVid = (s: State, vl: Varlden, v: VarldMark, fs: Fardsatt, t: number) => kostnader(vl, v, fs, iIstiden(ageIndex(s, t)));
// dygnen är gångens kostnad längs rutorna (snett √2, som vägvalet) från t0 (s.now om inget anges), med varje ruta som den är
// när den väntas gås (kostnaderVid) och målrutan som ett mål (malKostnad, steg 16.3.46)
export function vagDygn(s: State, fran: number, till: number, fs: Fardsatt = 'fots', t0 = s.now): VagDygn | undefined {
  const vl = s.varld, v = varldMark(s);
  if (!vl || !v) return undefined;
  const vag = vagMellan(vl, v, fran, till, fs, t0);
  if (!vag) return undefined;
  const rutor = vagRutor(vag, v.w);
  let torr = 0, hit = 0, utanBete = 0, dygn = 0;
  const sist = rutor.length - 1; // den sista rutan är målet och kostar som ett mål (malKostnad, steg 16.1.118), som i gången (gaLangs)
  for (let n = 1; n < rutor.length; n++) {
    const i = rutor[n], j = rutor[n - 1], snett = i % v.w !== j % v.w && Math.floor(i / v.w) !== Math.floor(j / v.w); // snett √2, som gångens kostnad i vägvalet
    const tn = t0 + dygn * DAY, k = n === sist ? malKostnad(vl, v, i, fs, iIstiden(ageIndex(s, tn))) : kostnaderVid(s, vl, v, fs, tn)[i]!, d = (isFinite(k) ? k : 1) * (snett ? Math.SQRT2 : 1) / VARLD.gangPerDygn, by = varldPlatserPa(vl, i % v.w, Math.floor(i / v.w)).some(p => p.k === 'by');
    dygn += d;
    hit = vattenVid(v, i) || by ? 0 : hit + d; torr = Math.max(torr, hit); // i en by finns vatten, som på vägen (rutaNu, steg 15.1.88)
    if (!VARLDMARK[MARK_IDS[v.mark[i]]].bete && !by) utanBete += d;
  }
  return { rutor, dygn, torr, utanBete, slut: hit };
}
// vad en resenär bär och vad ett djur bär
export const barResenar = (s: State, p: Person) => RESA.hander + (ryggsack(s, p) ? RESA.rygg : 0);
// ett djur bär med packsadel (FORDON.packsadel, steg 11.11.3); utan sadel bär det inget
export const barDjur = (s: State, id: number) => { const d = (s.tamdjur ?? []).find(q => q.id === id && q.dog === undefined); return d ? lassAv(FORDON.packsadel!, d) : 0; };
// djuren i sällskapet bär: lika många som det finns packsadlar i packningen, de starkaste först
// hästen personen rider på i sällskapet, om den lever och följer med (steg 11.11.4)
export function ridHast(s: State, sl: Sallskap, pid: number) {
  const r = sl.rider?.find(x => x[0] === pid);
  return r && sl.djur.includes(r[1]) ? (s.tamdjur ?? []).find(d => d.id === r[1] && d.dog === undefined) : undefined;
}
const ridna = (sl: Sallskap) => new Set([...(sl.rider ?? []).map(x => x[1]), ...sl.drag ? [sl.drag.d] : []]); // ryttarnas hästar och dragdjuret bär ingen packsadel
// en ryttares fart: ridsadelns gånger hästens snabbhet
export const ryttarFart = (d: Tamdjur) => FORDON.ridsadel!.fart.terrang * tamEg(d).snabbhet;
export function barDjurAlla(s: State, sl: Sallskap, pack = sl.pack) {
  const rid = ridna(sl);
  const lass = sl.djur.filter(id => !rid.has(id)).map(id => barDjur(s, id)).sort((a, b) => b - a);
  const sadlar = Math.max(pack.packsadel ?? 0, pack === sl.pack ? sl.att?.packsadel ?? 0 : 0); // medan sällskapet packar: de sadlar ledaren bestämt (steg 12.1.8)
  return lass.slice(0, Math.floor(sadlar + 1e-9)).reduce((a, n) => a + n, 0);
}

// ---------- vagnen eller släden på resan (steg 12.1.10, Flera samhällen: Packningen i tal och Farten i tal) ----------
// Färdsättet på världskartan: med vagn eller släde vagnens (runt myr, berg och tät skog), med djur packdjurens, annars till fots
export const fardsatt = (sl: Sallskap): Fardsatt => sl.fordon.length ? FORDON[sl.fordon[0]!]?.fardsatt ?? 'vagn' : sl.djur.length ? 'packdjur' : 'fots';
// dragdjuret som drar vagnen, om det lever och följer med
const dragdjur = (s: State, sl: Sallskap) => sl.drag && sl.djur.includes(sl.drag.d) ? (s.tamdjur ?? []).find(d => d.id === sl.drag!.d && d.dog === undefined) : undefined;
const vagnRad = (sl: Sallskap) => sl.fordon.length ? FORDON[sl.fordon[0]!] : undefined;
// vagnens lass: dragdjurets styrka gånger fordonets lass per styrka (FORDON)
export const vagnLass = (s: State, sl: Sallskap) => { const f = vagnRad(sl), d = f && dragdjur(s, sl); return f && d ? lassAv(f, d) : 0; };
// underlaget på världsrutan i för ett fordon: en väg, en stig eller led, annars terrängen
const ledUnderlag = (vl: Varlden, i: number): Underlag => { const k = ledKlass(vl, i); return k === 'vag' ? 'vag' : k === 'obanad' ? 'terrang' : 'stig'; };
// fordonets fart på världsrutan i med dragdjuret d, som i byn (fordonFart): underlagets och snöns, gånger djurets snabbhet
export function vagnFartPa(s: State, f: FordonRad, d: Pick<Tamdjur, 'art'> & { id?: number }, i: number) {
  const sno = Math.min(1, snoPaMarken(s)), u = ledUnderlag(s.varld!, i);
  return (f.fart[u] * (1 - sno) + f.fart.sno * sno) * tamEg(d).snabbhet;
}

// har en resa som börjar t0 och tar dygn dygn en natt (klockan 19–7, som isLight)? En resa på tolv timmar eller mer har alltid det
export function harNatt(t0: number, dygn: number) {
  if (dygn * DAY >= 12 * HOUR) return true;
  for (let t = t0; t <= t0 + dygn * DAY; t += 15 * 60 * SEC) if (!isLight(t)) return true;
  return !isLight(t0 + dygn * DAY);
}
// packningens behov för en resa: maten, vattensäckarna och fodret i hela saker, dygnen och bärförmågan. Går inte allt in tas
// maten före fodret, och vattnet först (utan vatten kommer ingen fram)
export interface Packbehov { dygn: number; mat: number; vatten: number; vattenPack: Record<string, number>; /* behållarna vattnet packas i, sorten och antalet (karlFor, steg 16.3.140); vatten är dem alla */ foder: number; talt: number; taltBehov: number; bar: number; vikt: number; behov: number; ryms: boolean } // talt: tälten som packas (de sällskapet kan få), taltBehov: de som behövs (steg 11.11.1)
// det sällskapet kan få av varje slag ur förrådet (Flera samhällen, Packningen: den fylls ur det resenärerna har tillgång till):
// samma fråga som hämtningen (getable, steg 16.3.497), det var och en kan få, och tillsammans byns och allas eget. Redskapen (behållarna
// för vatten) är hela ting med sitt slitage: de lediga som någon av dem får ta (ledigaTing, som hamtaRedskap)
export function sallskapFar(s: State, sl: Sallskap): (k: string) => number {
  const folk = resenarer(s, sl);
  return k => isTool(k) ? new Set(folk.flatMap(p => ledigaTing(s, p, k))).size : Math.max(villageAmount(s, k) + folk.reduce((n, p) => n + ownsAmount(s, p, k), 0), ...folk.map(p => getable(s, p, k)));
}
// vägen dit för den som bara väger resan (resVag): inget sparas i världen av en fråga; vb är vattnet på den (vagBas)
export interface NodVag { rutor: readonly number[]; dygn: number; utanBete: number; vb?: VagBas }
// far: det sällskapet har att packa av (steg 16.3.557: medan det packar det i förrådet och det som redan är packat)
export function packbehov(s: State, sl: Sallskap, far = sallskapFar(s, sl), vag?: NodVag): Packbehov | undefined {
  const vl = s.varld, v = varldMark(s), hem = slHem(s, sl), mal = slMal(s, sl);
  if (!vl || !v || !hem || !mal) return undefined;
  const vd: NodVag | undefined = vag ?? vagDygn(s, hem.y * v.w + hem.x, mal.y * v.w + mal.x, fardsatt(sl));
  if (!vd) return undefined;
  const folk = sl.medl.map(id => s.people.find(p => p.id === id)).filter((p): p is Person => !!p), led = folk.find(p => p.id === sl.ledare) ?? folk[0];
  // dygnen är avståndet delat med sällskapets fart (den långsammaste, snön och orken; lasten är inte packad än), fram och tillbaka,
  // plus tiden framme
  const fart = Math.max(0.05, sallskapFart(s, sl)), n = folk.length, dygn = 2 * vd.dygn / fart + stannarFor(sl);
  const bar = folk.reduce((a, p) => a + barResenar(s, p), 0) + barDjurAlla(s, sl) + vagnLass(s, sl);
  // vattensäckarna (steg 15.1.86): så många att vägen dit, tiden framme och vägen hem inte ger någon skada av törst, räknat i
  // klocktid med nätterna (vattenLangsVagen), i sällskapets fart delad med ledarens marginal
  const marg = led ? marginal(led) : RESA.margMitt, matPlan = Math.ceil(n * matPerResenar() * dygn * marg - 1e-9), fl = vagForlustLangs(s, vd.rutor, n);
  const tak = harNatt(s.now, dygn) ? Math.min(Math.ceil(n / RESA.talt), Math.floor(far('talt') + 1e-9)) : 0;
  // behållarna för vattnet (steg 16.3.140): ur alla sakerna med klunkar som sällskapet kan få, den som rymmer flest klunkar för sin vikt
  // först; det som fattas därutöver räknas i den bästa av dem (eller bland alla när det inte finns någon), det behovet väger och byn saknar
  const har = resKarl(far), fattas = har[0]?.[0] ?? vattenSak();
  let vattenPack = karlFor(s, { rutor: vd.rutor, t0: s.now, fart: fart / orkFart(sl) / marg, n, stanna: stannarFor(sl) * 24, hem: true, fs: fardsatt(sl), mat: matPlan, utan: n ? Math.max(0, n - RESA.talt * tak) / n : 0, forlust: fl.tim, matForlust: fl.mat }, fattas ? [...har, [fattas, Infinity]] : har, vd.vb);
  let mat = Math.ceil(n * matPerResenar() * dygn * (led ? marginal(led) : RESA.margMitt) - 1e-9);
  let foder = Math.ceil(sl.djur.length * RESA.foderPerDygn * 2 * vd.utanBete - 1e-9);
  // tälten (steg 11.11.1): ett per RESA.talt resenärer när resan har en natt på vägen, så många som sällskapet kan få
  const taltBehov = harNatt(s.now, dygn) ? Math.ceil(n / RESA.talt) : 0;
  let talt = Math.min(taltBehov, Math.floor(far('talt') + 1e-9));
  // maten väger det packaMat väljer ur förrådet, i kilo (viktOf, steg 16.3.295), som när den packas (borjaPacka)
  const maten = (kg = Infinity) => packaMat(s, n, mat, far, s.now, kg);
  const vFoder = viktOf('torrgras'), vTalt = viktOf('talt');
  let matKg = maten().kg;
  const behov = matKg + karlVikt(vattenPack) + foder * vFoder + talt * vTalt, ryms = behov <= bar;
  if (!ryms) { // vattnet först, sedan maten, tälten och fodret
    // inte mer vatten än sällskapet bär (steg 15.1.88): behållarna med flest klunkar för sin vikt först
    let rum = bar;
    vattenPack = tagKarlVikt(vattenPack, rum); rum -= karlVikt(vattenPack);
    const pm = maten(Math.max(0, rum)); // maten som ryms: det som saknas i förrådet väger inget, det som inte ryms packas inte
    if (pm.fullt) mat = mat - pm.saknas;
    matKg = pm.kg; rum -= matKg;
    talt = Math.max(0, Math.min(talt, Math.floor(rum / vTalt))); rum -= talt * vTalt;
    foder = Math.max(0, Math.min(foder, Math.floor(rum / vFoder)));
  }
  const vatten = karlIPack(vattenPack);
  return { dygn: Math.round(dygn * 100) / 100, mat, vatten, vattenPack, foder, talt, taltBehov, bar, behov, vikt: matKg + karlVikt(vattenPack) + foder * vFoder + talt * vTalt, ryms };
}

// det som fattas för sällskapets resa (resNod, steg 16.3.557), räknat för alla resenärer tillsammans: med det i packningen (packat), eller
// det som skulle packas av det de tillsammans kan få, så att samma säck och samma portion räknas en gång
export const sallskapNod = (s: State, sl: Sallskap, packat?: Record<string, number>): ResNod | undefined => sallskapLager(s, sl, packat)?.nod;
// och det som fattas: portionerna mat som inte finns, och behållarna resan behöver (karl) av dem som finns
function sallskapLager(s: State, sl: Sallskap, packat?: Record<string, number>, far = sallskapFar(s, sl), vag?: NodVag) {
  const vl = s.varld, v = varldMark(s), hem = slHem(s, sl), mal = slMal(s, sl);
  if (!vl || !v || !hem || !mal) return undefined;
  const ruta = hem.y * v.w + hem.x, fs = fardsatt(sl), vd: NodVag | undefined = vag ?? vagDygn(s, ruta, mal.y * v.w + mal.x, fs), folk = resenarer(s, sl), n = folk.length;
  if (!vd || !n) return undefined;
  const led = folk.find(p => p.id === sl.ledare) ?? folk[0]!, marg = marginal(led), fart = Math.max(0.05, sallskapFart(s, sl)), dygn = 2 * vd.dygn / fart + stannarFor(sl);
  const behov = Math.ceil(n * matPerResenar() * dygn * marg - 1e-9), fl = vagForlustLangs(s, vd.rutor, n);
  let pack = packat, karl: Record<string, number> = {}, matSaknas = 0;
  if (!pack) {
    const pb = packbehov(s, sl, far, vag);
    if (!pb) return undefined;
    karl = pb.vattenPack;
    const med = karlSomFinns(karl, far), pm = packaMat(s, n, behov, far, s.now, Math.max(0, pb.bar - karlVikt(med)));
    pack = { ...pm.tar, ...med, ...pb.talt ? { talt: pb.talt } : {} }; matSaknas = pm.fullt ? 0 : pm.saknas;
  }
  const vo = { rutor: vd.rutor, t0: s.now, fart, n, stanna: stannarFor(sl) * 24, hem: true, fs, halsa: Math.min(1, ...folk.map(p => p.health)), utan: Math.max(0, n - RESA.talt * Math.floor(pack.talt ?? 0)) / n, forlust: fl.tim, matForlust: fl.mat };
  const nod = resNod(s, { n, dygn, behov, pack, vo, fl, vb: vag?.vb, vet: () => letaVet(s, { rutor: vd.rutor, sedda: [ruta], kanda: kandaTrakter(s, led), n, samla: basta(s, sl, 'samla'), t: s.now }) });
  // behållarna är värda att ha när resan går att överleva med dem, vare sig de redan finns eller fattas
  const karlHjalper = () => karlIPack(karl) > 0 && vattenLangsVagen(s, { ...vo, mat: behov, klunkar: fullaKlunkar(karl) }, vag?.vb).skada < 1 - 1e-9;
  return { nod, n, matSaknas, karl, karlHjalper };
}
// av behållarna resan behöver (karlFor), de som finns
const karlSomFinns = (karl: Record<string, number>, har: (k: string) => number) => Object.fromEntries(Object.entries(karl).map(([k, m]) => [k, Math.min(m, Math.floor(har(k) + 1e-9))]).filter(([, m]) => (m as number) > 0)) as Record<string, number>;
// behållarna en resa behöver är byns behov, som tälten (taltBehov): så många av den bästa sorten byn skulle ha det senaste dygnet
// (karlVill i forradsmal.ts). Finns de redan är behovet de resan tar med, så att byn vill ha dem kvar så länge någon vill resa. Fattas det
// några är det de byn har och de som fattas. varde: det resan är värd, i grundvärde: de vill ha alla som fattas när den bär dem, och färre
// när den är värd mindre. perDygn: det resan ger per dygn, som saken väger när byn väljer vad den gör (karlVantar); inget när den inte väntar
function karlBehovs(s: State, karl: Record<string, number>, har: (k: string) => number, perDygn: number, varde = Infinity) {
  for (const k in karl) {
    const fattas = karl[k]! - Math.floor(har(k) + 1e-9);
    if (varde <= 0) continue;
    const m = fattas <= 0 ? karl[k]! : (isTool(k) ? tingOf(s).filter(g => g.k === k).length : Math.floor(amountOf(s, k) + 1e-9)) + fattas * Math.min(1, varde / Math.max(1e-9, fattas * grundvarde(k))), w = fattas > 0 ? perDygn : 0;
    const b = s.karlBehov = (s.karlBehov ?? []).filter(([t]) => t > s.now - DAY), sist = b.find(x => x[2] === k && x[0] > s.now - HOUR);
    if (sist && sist[1] >= m && sist[3] >= w) continue;
    if (sist) { sist[1] = Math.max(sist[1], m); sist[3] = Math.max(sist[3], w); } else b.push([s.now, m, k, w]); // en rad i timmen: det största
    fragaAndrad(s); // byn vill ha fler: valet som pågår frågar om
  }
}

// ---------- maten som ruttnar i packningen (steg 15.1.93, Flera samhällen: Maten som ruttnar) ----------
// Varje mat i packningen har sitt skick (1 = färsk), som sjunker per timme som i lagret utan tak: 1 / (hållbarheten i timmar)
// gånger ruttTemp (fortare i värmen, nästan inte i frost). Det som kommer till packningen (letat, fällt, fått) är färskt och
// drar upp skicket för sin sort efter hur många det är. När skicket är slut har sorten ruttnat och kastas.
export const ruttPerTim = (k: string, temp: number) => { const h = SAKER[k]?.haller; return h === undefined ? 0 : ruttTemp(temp) / (h * 24); };
const MATNR = new Map(FOOD.map((k, i) => [k, i]));
// temperaturen vid t, räknad en gång för alla färder som går samma tio minuter (steg 16.3.415)
const tempMinne = new WeakMap<State, { t: number; kal: State['kal']; founded: number; seed: number; temp: number }>();
function tempVid(s: State, t: number) {
  const m = tempMinne.get(s);
  if (m && !VAGPROV.utan && m.t === t && m.kal === s.kal && m.founded === s.founded && m.seed === s.seed) return m.temp;
  const temp = temperature(s, t);
  tempMinne.set(s, { t, kal: s.kal, founded: s.founded, seed: s.seed, temp });
  return temp;
}
function ruttna(s: State, h: BehovHall, t: number, tim: number) {
  const har: string[] = []; // maten i packningen, i FOOD:s ordning
  for (const k in h.pack) if (h.pack[k]! >= 1 && MATNR.has(k)) har.push(k);
  for (const k in h.skick) if (!((h.pack[k] ?? 0) >= 1)) delete h.skick[k];
  if (!har.length) { if (h.skick) delete h.skick; return; }
  if (har.length > 1) har.sort((a, b) => MATNR.get(a)! - MATNR.get(b)!);
  const temp = tempVid(s, t), sk = h.skick ??= {};
  for (const k of har) {
    const n = Math.floor(h.pack[k]!);
    let [q, m] = sk[k] ?? [1, n];
    if (n > m) q = (q * m + (n - m)) / n; // det som kommit till är färskt
    q -= tim * ruttPerTim(k, temp);
    if (q <= 0) { tappa(h, k, n); delete sk[k]; count(s, 'resa maten ruttnade', n); continue; }
    sk[k] = [q, n];
  }
  if (!Object.keys(sk).length) delete h.skick;
}
// dygnen maten k håller från t (med skicket q), med den väntade temperaturen på vägen efter årstiden; högst RESA.hallerMax
export function hallerDygn(s: State, k: string, t = s.now, q = 1) {
  const h = SAKER[k]?.haller;
  if (h === undefined) return RESA.hallerMax;
  // hur fort mat ruttnar var sjätte timme från t (ruttTemp av den väntade temperaturen) är lika för all mat, och färsk mat som
  // håller lika länge ger samma svar (steg 16.3.415)
  const T = timmarFran(s, t, 0), fardig = q === 1 ? T.haller.get(h) : undefined;
  if (fardig !== undefined) return fardig;
  let d = 0, kvar = q;
  for (let i = 0; kvar > 0 && d < RESA.hallerMax; d += 0.25, i++) kvar -= 6 * ((T.rutt[i] ??= ruttTemp(vantadTemp(s, t + d * DAY))) / (h * 24));
  if (q === 1) T.haller.set(h, d);
  return d;
}
// maten n resenärer kan packa för mat portioner: varje portion (den i:te äts på dygn i / (n · det en resenär äter per dygn))
// räknas bara om den håller till dess, och av den mat som håller väljs den som är värd minst för byn (resans värde är
// RESA.behovVarde så länge maten håller, och inget efter det: poängen är behovVarde minus grundvärdet). Det som inte håller
// packas inte, och det som saknas är dagar utan mat i resans poäng (resMal). Maten väger sina kilo (viktOf, steg 16.3.295):
// kg är bärförmågan maten får ta, och en portion som inte ryms där packas inte (fullt). vikt[i] = kilona för de i första
// portionerna, så att den som planerar ser vad en del av maten väger (silverPlan); kg = det som packas
export interface MatPack { tar: Record<string, number>; saknas: number; kg: number; vikt: number[]; fullt: boolean }
export function packaMat(s: State, n: number, mat: number, har: (k: string) => number, t = s.now, kg = Infinity): MatPack {
  const fore = FOOD.map(k => ({ k, kvar: Math.floor(har(k) + 1e-9), d: 0, v: grundvarde(k) })).filter(x => x.kvar > 0);
  for (const x of fore) x.d = hallerDygn(s, x.k, t);
  const tar: Record<string, number> = {}, per = Math.max(1e-9, n * matPerResenar()), vikt = [0];
  let i = 0, fullt = false;
  for (; i < mat; i++) {
    const dag = i / per;
    let bast: (typeof fore)[number] | undefined;
    for (const x of fore) if (x.kvar > 0 && x.d > dag && (!bast || RESA.behovVarde - x.v > RESA.behovVarde - bast.v + 1e-9 || Math.abs(x.v - bast.v) < 1e-9 && x.d < bast.d)) bast = x;
    if (!bast) break;
    const w = vikt[i]! + viktOf(bast.k);
    if (w > kg + 1e-9) { fullt = true; break; }
    bast.kvar--; tar[bast.k] = (tar[bast.k] ?? 0) + 1; vikt.push(w);
  }
  return { tar, saknas: mat - i, kg: vikt[i]!, vikt, fullt };
}
// kilona för m portioner ur en packning med vikt (packaMat): det som inte finns packas inte och väger inget
export const matKgAv = (vikt: number[]) => (m: number) => vikt[Math.max(0, Math.min(Math.floor(m), vikt.length - 1))]!;

// ---------- boken över insatserna (steg 11.5.4, Andelarna i tal) ----------
// Vem som satsat vad i sällskapet: egna saker, något ur byns förråd ('by') eller ett djur (en annans häst), i hela saker med
// värdet när resan började. Den som äger en insats behöver inte följa med, och risken är ägarens.
export function satsa(sl: Sallskap, agare: number | 'by', sak: string, n: number): Insats | undefined {
  n = Math.floor(n);
  if (n <= 0) return undefined;
  const e = sl.insatser.find(x => x.agare === agare && x.sak === sak && x.djur === undefined);
  sl.pack[sak] = (sl.pack[sak] ?? 0) + n;
  if (e) { e.n += n; e.varde = Math.round(e.n * grundvarde(sak)); return e; }
  const ny: Insats = { agare, sak, n, varde: Math.round(n * grundvarde(sak)) };
  sl.insatser.push(ny);
  return ny;
}
// ett djur som insats: ägaren är djurets ägare (eller byn), och värdet är artens
export function satsaDjur(s: State, sl: Sallskap, djurId: number): Insats | undefined {
  const d = tamdjurOf(s).find(q => q.id === djurId);
  if (!d || sl.insatser.some(x => x.djur === djurId)) return undefined;
  djurMed(sl, djurId);
  const ny: Insats = { agare: d.agare ?? 'by', sak: d.art, n: 1, varde: tamVarde(d.art), djur: djurId };
  sl.insatser.push(ny);
  return ny;
}
// värdet var och en satsat, per ägare
export function insatsPer(sl: Sallskap): Map<number | 'by', number> {
  const m = new Map<number | 'by', number>();
  for (const x of sl.insatser) m.set(x.agare, (m.get(x.agare) ?? 0) + x.varde);
  return m;
}

// ---------- packningsskedet i byn (steg 11.5.5, Packningen i tal) ----------
// Ledaren bestämmer att sällskapet packar: maten och fodret tas ur förrådet i hela saker (bokförda som insatser hos dem som
// ägde dem, det som var byns som byns), och samlingsplatsen är där linjen från byns mitt mot rätt kant (målets håll i världen)
// lämnar byns område. Varje resenär går dit med sitt (handlingen resa); när alla är framme lastas djuren och sällskapet går
// ut ur kartan längs samma linje. Den som når kanten är borta (gaBort), och när alla gått är sällskapet ute på vägen.
export interface Utgang { samla: { x: number; y: number }; kant: { x: number; y: number } }
export function utgang(s: State, sl: Sallskap): Utgang | undefined {
  const hem = slHem(s, sl), mal = slMal(s, sl);
  if (!hem || !mal) return undefined;
  const c = bynsMitt(s), dx = mal.x - hem.x, dy = mal.y - hem.y;
  const [sx, sy] = Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dy) || 1];
  const d = sx > 0 ? W - 1 - c.x : sx < 0 ? c.x : sy > 0 ? H - 1 - c.y : c.y;
  // samlingsplatsen är den första platsen utanför byn på linjen som går att gå till från byns mitt, inte en udde på andra
  // sidan en sjö som ingen når. En sträcka land på linjen som inte går att nå prövas en gång
  // vägen räknas från en fri ruta vid byns mitt: står ett hus eller en station mitt i byn går ingen väg därifrån
  const g = groundOf(s), fran = freeNear(s, c.x, c.y);
  let samla: { x: number; y: number } | undefined, onad = false;
  for (let n = 0; n <= d && !samla; n++) {
    const x = c.x + sx * n, y = c.y + sy * n;
    if (blocked(s, x, y)) { onad = false; continue; }
    if (onad || utanforByn(s, x, y) < 1) continue;
    if (findPath(g, fran.x, fran.y, x, y)) samla = { x, y }; else onad = true;
  }
  return { samla: samla ?? freeNear(s, c.x + sx * d, c.y + sy * d), kant: freeNear(s, c.x + sx * d, c.y + sy * d) };
}
// maten och fodret till packningen: den mat det finns mest av först, i hela saker. Inget svävar (steg 11.1.74 och 12.1.8):
// ledaren bestämmer vad som packas, och resenärerna hämtar det ur förrådet och bär det till samlingsplatsen (resaHamtas), där
// det läggs i packningen bokfört hos ägarna (iPackningen)
function taIPackning(_s: State, sl: Sallskap, k: string, n: number, _led?: Person) {
  n = Math.floor(n + 1e-9);
  if (n > 0) (sl.att ??= {})[k] = (sl.att[k] ?? 0) + n;
}
// håller q på med sällskapets resa (packar, väntar eller går ut)?
const iResan = (sl: Sallskap, q: Person | undefined) => q?.task?.act === 'resa' && q.task.ref === sl.id;
// det resenären p ska hämta till packningen: det som inte packats och som ingen annan i sällskapet redan bär eller går efter, så mycket hen
// orkar och kan få (getable, steg 16.3.497); det bara en annan resenär kan få, som hens eget, hämtar den
export function resaHamtas(s: State, p: Person, tk: Task): Record<string, number> | undefined {
  const sl = bynsSallskap(s)?.find(x => x.id === tk.ref);
  if (sl?.skede !== 'packar' || !sl.att || !sl.medl.includes(p.id)) return undefined;
  const bars: Record<string, number> = {};
  // det de andra bär, och det de är på väg till förrådet efter (annars hämtar två samma sista sak)
  for (const id of sl.medl) {
    const q = s.people.find(x => x.id === id), tq = q?.task;
    if (!q || !tq || q === p || !iResan(sl, q)) continue;
    for (const k of new Set([...Object.keys(tq.items ?? {}), ...Object.keys(tq.site ? tq.hamta ?? {} : {})])) bars[k] = (bars[k] ?? 0) + Math.max(tq.items?.[k] ?? 0, tq.site ? tq.hamta?.[k] ?? 0 : 0);
  }
  let rum = capacity(s, p) - load(tk, s);
  const ut: Record<string, number> = {};
  for (const k in sl.att) {
    if (isTool(k)) continue; // redskapen är ting och hämtas ett i taget (hamtaRedskap)
    const n = Math.min(Math.floor(sl.att[k]! - (sl.pack[k] ?? 0) - (bars[k] ?? 0) + 1e-9), Math.floor(iHelaForradet(() => getable(s, p, k), p) + 1e-9), Math.floor(rum / Math.max(1e-9, viktOf(k)) + 1e-9));
    if (n >= 1) { ut[k] = n; rum -= n * viktOf(k); }
  }
  return Object.keys(ut).length ? ut : undefined;
}
// framme vid samlingsplatsen: det resenären bär läggs i packningen, bokfört hos ägarna (också mellan vändorna, HAMTAS.resa)
export function iPackningen(s: State, tk: Task) {
  const sl = bynsSallskap(s)?.find(x => x.id === tk.ref);
  if (!sl) return;
  for (const k in tk.items ?? {}) {
    const ag = tk.ag?.[k] ?? {};
    for (const o in ag) { const m = Math.floor(ag[o]! + 1e-9); if (m > 0) satsa(sl, +o === BYN ? 'by' : +o, k, m); }
  }
  tomBorda(tk);
}
// det till packningen som redan ligger vid samlingsplatsen (inom räckhåll) packas där det ligger, en börda i taget
function packaDetSomLigger(s: State, p: Person, tk: Task) {
  for (;;) {
    const av = resaHamtas(s, p, tk);
    let fick = 0;
    iRackhall(p.x, p.y, () => { for (const k in av) { const m = Math.min(av[k]!, Math.floor(getable(s, p, k) + 1e-9)), d = m > 0 ? helaAv(s, k, takeMaterial(s, p, k, m, true)) : {}, n = sumOf(d); if (n > 1e-9) { (tk.items ??= {})[k] = n; addDel((tk.ag ??= {})[k] ??= {}, d); fick += n; } } });
    if (fick <= 0) return;
    iPackningen(s, tk);
  }
}
// vikten av det ledaren tänkt sälja som sällskapet kan få och som inte lyfts med båda händerna (det bärs i händerna)
const varorVikt = (s: State, sl: Sallskap, far = sallskapFar(s, sl)) => (sl.varor ?? []).reduce((a, [k, n]) => a + (SAKER[k]?.lyft ? 0 : Math.min(n, Math.floor(far(k) + 1e-9)) * viktOf(k)), 0);
// packdjuren (steg 11.11.3): de lediga hästarna och oxarna resenärerna får ta (egna, familjens och byns), mest lass per tid
// först, tas med en packsadel var så länge packningen och varorna väger mer än sällskapet bär. Djuret och sadeln skrivs
// som insatser. De djur som skulle behövts men inte fick någon sadel räknas i det byn vill ha (sadelVill)
const packdjurFram = (s: State, sl: Sallskap) => { const v = varldMark(s), hem = slHem(s, sl), mal = slMal(s, sl); return !!(v && hem && mal && vagDygn(s, hem.y * v.w + hem.x, mal.y * v.w + mal.x, 'packdjur')); };
function valjPackdjur(s: State, sl: Sallskap, led?: Person) {
  const upptagna = new Set((bynsSallskap(s) ?? []).filter(pagar).flatMap(x => x.djur)), sedda = new Set<number>();
  const kand: Tamdjur[] = [];
  for (const id of sl.medl) {
    const p = s.people.find(q => q.id === id);
    if (p) for (const d of lediga(s, p)) if (!upptagna.has(d.id) && !sedda.has(d.id)) { sedda.add(d.id); kand.push(d); }
  }
  if (kand.length && !packdjurFram(s, sl)) kand.length = 0; // packdjuren kommer inte fram (myren): sällskapet går till fots
  const varde = (d: Tamdjur) => lassAv(FORDON.packsadel!, d) * tamEg(d).snabbhet;
  kand.sort((a, b) => varde(b) - varde(a) || a.id - b.id);
  const far = sallskapFar(s, sl);
  let sadlar = Math.floor(far('packsadel') + 1e-9), utan = 0, behov = 0;
  // ridningen (steg 11.11.4): varje delning av hästarna prövas, från ingen ryttare till så många som det finns ridsadlar, och
  // den där packningen ryms och resan går fortast tas. De långsammaste resenärerna sitter upp först
  const pb0 = packbehov(s, sl), folk = sl.medl.map(id => s.people.find(q => q.id === id)).filter((p): p is Person => !!p && alive(p)).sort((a, b) => personFart(s, a) - personFart(s, b) || a.id - b.id);
  const hastar = kand.filter(d => tamArt(d.art).rids).sort((a, b) => tamEg(b).snabbhet - tamEg(a).snabbhet || a.id - b.id);
  const maxR = Math.min(hastar.length, folk.length, Math.floor(far('ridsadel') + 1e-9));
  if (pb0 && maxR > 0) {
    const need = pb0.behov + varorVikt(s, sl);
    let bast: { r: number; ryms: boolean; bar: number; fart: number } | undefined;
    for (let r = 0; r <= maxR; r++) {
      const rid = hastar.slice(0, r), farter = [...rid.map(ryttarFart), ...folk.slice(r).map(p => Math.min(1, personFart(s, p)))];
      let bar = folk.reduce((a, p) => a + barResenar(s, p), 0), sd = sadlar;
      for (const d of kand) { if (bar >= need - 1e-9 || sd <= 0) break; if (rid.includes(d)) continue; bar += lassAv(FORDON.packsadel!, d); sd--; farter.push(tamEg(d).snabbhet); }
      const x = { r, ryms: bar >= need - 1e-9, bar, fart: Math.min(...farter) };
      // packningen som ryms går först, sedan farten; ryms den i ingen delning, den som bär mest
      if (!bast || (x.ryms && !bast.ryms) || (x.ryms && bast.ryms && x.fart > bast.fart + 1e-9) || (!x.ryms && !bast.ryms && x.bar > bast.bar + 1e-9)) bast = x;
    }
    for (let i = 0; i < bast!.r; i++) {
      const h = hastar[i]!;
      satsaDjur(s, sl, h.id); taIPackning(s, sl, 'ridsadel', 1, led); (sl.rider ??= []).push([folk[i]!.id, h.id]);
    }
  }
  valjVagn(s, sl, led, kand, sadlar);
  for (const d of kand) {
    if (sl.djur.includes(d.id)) continue; // hästen rids, eller drar vagnen
    const pb = packbehov(s, sl);
    if (!pb || pb.behov + varorVikt(s, sl) <= pb.bar + utan + 1e-9) break;
    behov++;
    if (sadlar > 0) { satsaDjur(s, sl, d.id); taIPackning(s, sl, 'packsadel', 1, led); sadlar--; }
    else utan += lassAv(FORDON.packsadel!, d);
  }
  if (behov > 0 && sl.by === s.varld?.huvud) (s.sadelBehov = (s.sadelBehov ?? []).filter(([t]) => t > s.now - DAY)).push([s.now, behov]);
}
// vagnen eller släden (steg 12.1.10): räcker inte det sällskapet bär, väger ledaren byns vagn (i snö släden, valjDragfordon) med
// det starkaste lediga dragdjuret mot packdjuren. Det som får plats går först, sedan den kortaste tiden på vägen: vagnens väg går
// runt myr, berg och tät skog, och dess fart följer ledens underlag (vagnFartPa). Djuret och vagnen skrivs som insatser
function valjVagn(s: State, sl: Sallskap, led: Person | undefined, kand: Tamdjur[], sadlar: number) {
  const vl = s.varld, v = varldMark(s), hem = slHem(s, sl), mal = slMal(s, sl), pb = packbehov(s, sl);
  if (!led || !vl || !v || !hem || !mal || !pb) return;
  const need = pb.behov + varorVikt(s, sl);
  if (need <= pb.bar + 1e-9) return; // det ryms utan
  const har = ['vagn', 'slade'].filter(k => ledigtTing(s, led, k));
  if (!har.length) return;
  const k = valjDragfordon(har, snoPaMarken(s) >= RESA.snoFran ? 'sno' : 'stig'), f = FORDON[k]!, g = ledigtTing(s, led, k)!;
  const fria = kand.filter(d => !sl.djur.includes(d.id));
  const d = [...fria].sort((a, b) => lassAv(f, b) * tamEg(b).snabbhet - lassAv(f, a) * tamEg(a).snabbhet || a.id - b.id)[0];
  if (!d) return;
  const a = hem.y * v.w + hem.x, b = mal.y * v.w + mal.x;
  const gang = Math.min(1, ...resenarer(s, sl).map(p => { const h = ridHast(s, sl, p.id); return h ? ryttarFart(h) : Math.min(1, personFart(s, p)); }));
  // tiden på vägen i dygn: varje rutas kostnad delat med den långsammaste farten där
  const tid = (fs: Fardsatt, fart: (i: number) => number) => {
    const vd = vagDygn(s, a, b, fs);
    if (!vd) return undefined;
    const kk = kostnader(vl, v, fs);
    let x = 0;
    for (let n = 1; n < vd.rutor.length; n++) x += kk[vd.rutor[n]!]! / Math.max(0.05, fart(vd.rutor[n]!));
    return x / VARLD.gangPerDygn;
  };
  // packdjuren: en packsadel var, de som bär mest först, tills det ryms
  let barA = pb.bar, fartA = gang, nA = 0;
  for (const x of [...fria].sort((p, q) => lassAv(FORDON.packsadel!, q) - lassAv(FORDON.packsadel!, p) || p.id - q.id)) {
    if (barA >= need - 1e-9 || nA >= sadlar) break;
    barA += lassAv(FORDON.packsadel!, x); fartA = Math.min(fartA, tamEg(x).snabbhet); nA++;
  }
  const tidA = tid(nA || sl.djur.length ? 'packdjur' : 'fots', () => fartA);
  const barB = pb.bar + lassAv(f, d), tidB = tid(f.fardsatt ?? 'vagn', i => Math.min(gang, vagnFartPa(s, f, d, i)));
  if (tidB === undefined) return; // vagnen kommer inte fram
  const rymsA = barA >= need - 1e-9 && tidA !== undefined, rymsB = barB >= need - 1e-9;
  if (rymsA && !rymsB) return;
  if (rymsA === rymsB && (rymsA ? tidB >= tidA! - 1e-9 : barB <= barA + 1e-9)) return;
  satsaDjur(s, sl, d.id);
  sl.fordon = [k]; sl.drag = { g: g.id, d: d.id, p: led.id };
  sl.insatser.push({ agare: g.agare === BYN ? 'by' : g.agare, sak: k, n: 1, varde: Math.round(grundvarde(k)), ting: g.id });
  count(s, 'resa med vagn');
}
export function borjaPacka(s: State, sl: Sallskap): boolean {
  const ut0 = sl.skede === 'samlas' ? utgang(s, sl) : undefined;
  if (!ut0) return false;
  const led = s.people.find(p => p.id === sl.ledare);
  valjPackdjur(s, sl, led);
  if (sl.skal === 'hamta') sl.nere = gruvPlanFor(s, sl)?.nere ?? RESMAL.hamta.stannar; // tiden nere (steg 11.10.1)
  const pb = packbehov(s, sl), ut = ut0, far = sallskapFar(s, sl), lager = sallskapLager(s, sl, undefined, far);
  if (!pb) return false;
  // maten som håller till dagen den äts, den som är värd minst för byn först (steg 15.1.93)
  for (const [k, n] of Object.entries(packaMat(s, sl.medl.length, pb.mat, far).tar).sort((a, b) => a[0] < b[0] ? -1 : 1)) taIPackning(s, sl, k, n, led);
  // vattnet (steg 15.1.88): behållarna i packbehovet, av varje sort så många som sällskapet kan få (steg 16.3.140)
  for (const [k, n] of Object.entries(karlSomFinns(pb.vattenPack, far))) taIPackning(s, sl, k, n, led);
  if (lager?.karlHjalper()) karlBehovs(s, lager.karl, far, (sl.varde ?? 0) / Math.max(RESA.minDygn, pb.dygn)); // byns behov av dem, som när resan vägs (steg 16.3.557)
  const ho = Math.min(pb.foder, Math.floor(far('torrgras') + 1e-9));
  if (ho > 0) taIPackning(s, sl, 'torrgras', ho, led);
  if (pb.talt > 0) taIPackning(s, sl, 'talt', pb.talt, led); // tälten (steg 11.11.1)
  if (pb.taltBehov > 0 && sl.by === s.varld?.huvud) (s.taltBehov = (s.taltBehov ?? []).filter(([t]) => t > s.now - DAY)).push([s.now, pb.taltBehov]); // det byn vill ha
  // varorna att sälja i den bärförmåga som blir över (steg 11.5.10)
  // det som lyfts med båda händerna bärs bara i händerna, aldrig på en packsadel (steg 11.11.3)
  const allt = { ...sl.pack }; for (const k in sl.att ?? {}) allt[k] = (allt[k] ?? 0) + sl.att![k]!; // det som packas räknas med
  let rum = pb.bar - packVikt(sl, allt), hander = sl.medl.length * RESA.hander;
  for (const [k, n] of sl.varor ?? []) {
    const lyft = !!SAKER[k]?.lyft, m = Math.min(n, Math.floor(far(k) + 1e-9), Math.floor(Math.min(rum, lyft ? hander : Infinity) / Math.max(1e-9, viktOf(k))));
    if (m > 0) { taIPackning(s, sl, k, m, led); rum -= m * viktOf(k); if (lyft) hander -= m * viktOf(k); }
  }
  sl.skede = 'packar'; sl.ut = ut; sl.vid = []; sl.packar = s.now;
  return true;
}
// räcker maten och vattnet i packningen för resan (steg 16.3.557, Packningen: resan stannar om sällskapet tillsammans inte får ihop det
// som behövs)? Alla är vid samlingsplatsen med det de hämtat. Väntas någon dö på vägen väntar sällskapet, högst så länge som det väntar
// på folk (RESA.samlaSek), och hämtar det som kommit till förrådet under tiden; finns det inte då ställs resan in. Frågan ställs igen
// var tionde minut, som behoven på vägen räknas
function redoAttGa(s: State, sl: Sallskap, p: Person, tk: Task): boolean {
  if (s.now < (sl.redoNasta ?? 0)) return false;
  if (!sallskapNod(s, sl, sl.pack)?.doda) return true;
  if (s.now - (sl.packar ?? sl.borjan) >= RESA.samlaSek * SEC) { count(s, 'resa inställd utan mat och vatten'); stallIn(s, sl); return false; }
  sl.redoNasta = s.now + 600 * SEC;
  iHelaForradet(() => packaMer(s, sl));
  if (resaHamtas(s, p, tk)) { tk.hamtad = undefined; sl.vid = sl.vid!.filter(id => id !== p.id); }
  return false;
}
// det som fattas i packningen och nu finns i förrådet läggs till det som hämtas
function packaMer(s: State, sl: Sallskap) {
  const far = sallskapFar(s, sl), har = (k: string) => far(k) + (sl.pack[k] ?? 0), pb = packbehov(s, sl, har), att = sl.att ??= {};
  if (!pb) return;
  let mat = pb.mat - FOOD.reduce((a, k) => a + Math.floor(sl.pack[k] ?? 0), 0);
  for (const [k, n] of Object.entries(packaMat(s, sl.medl.length, pb.mat, har).tar)) { const m = Math.min(mat, n - (sl.pack[k] ?? 0)); if (m > 0) { att[k] = (sl.pack[k] ?? 0) + m; mat -= m; } }
  for (const [k, n] of Object.entries(karlSomFinns(pb.vattenPack, har))) if (n > (sl.pack[k] ?? 0)) att[k] = n;
}
// nivån Tillfälle (val.ts): resenären i ett sällskap som packar går till samlingsplatsen, och när sällskapet går, till kanten
// resan som Tillfälle (steg 16.3.86): resan är redan bestämd, så på spel står att följa med (1). Fönstret är skedets väntan:
// ledaren samlar, packar och går med dem som kommit när RESA.samlaSek gått (samlasSteg, utanDeSomInteKom)
export function resaFonster(s: State, p: Person): Fonster | undefined {
  const sl = sallskapFor(s, p.id);
  if (!sl?.ut || (sl.skede !== 'samlas' && sl.skede !== 'packar' && sl.skede !== 'gar') || ute(p)) return undefined;
  const fran = sl.skede === 'samlas' ? sl.borjan : sl.skede === 'packar' ? sl.packar ?? sl.borjan : sl.t;
  return { spel: 1, fran, till: fran + RESA.samlaSek * SEC };
}
export function resaVal(s: State, p: Person): { spot: { x: number; y: number }; dur: number; why: string; ref: number } | undefined {
  const sl = sallskapFor(s, p.id);
  if (!sl?.ut || (sl.skede !== 'samlas' && sl.skede !== 'packar' && sl.skede !== 'gar') || ute(p)) return undefined;
  const namn = slMal(s, sl)?.namn ?? '';
  if (sl.skede === 'samlas') {
    const led = sl.ledare === p.id ? undefined : s.people.find(q => q.id === sl.ledare);
    return { spot: sl.ut.samla, dur: RESA.packTim * HOUR, why: led ? `Följer ${led.name} på en resa till ${namn}` : `Samlar till en resa till ${namn}`, ref: sl.id };
  }
  return sl.skede === 'packar'
    ? { spot: sl.ut.samla, dur: RESA.packTim * HOUR, why: `Packar för resan till ${namn}`, ref: sl.id }
    : { spot: sl.ut.kant, dur: RESA.packTim * HOUR, why: `Går ut på resan till ${namn}`, ref: sl.id };
}
// resenären är framme (MEDAN i steg.ts): vid samlingsplatsen väntar hen in de andra, vid kanten lämnar hen byn
export function resaSteg(s: State, p: Person, tk: Task) {
  const sl = bynsSallskap(s)?.find(x => x.id === tk.ref);
  if (!sl?.ut || !sl.medl.includes(p.id)) { tk.until = s.now; return; }
  if (sl.skede === 'samlas') { samlasSteg(s, sl, p); return; }
  if (sl.skede === 'packar') {
    if (hamtaVagn(s, sl, p, tk) || hamtaRedskap(s, sl, p, tk)) return;
    // det hen bar läggs i packningen, och finns mer att hämta går hen en vända till (MEDAN.resa i steg.ts hämtar först)
    const bar = !!tk.items;
    if (bar) iPackningen(s, tk);
    packaDetSomLigger(s, p, tk);
    if (bar) { if (resaHamtas(s, p, tk)) { tk.hamtad = undefined; sl.vid = sl.vid!.filter(id => id !== p.id); return; } }
    if (!sl.vid!.includes(p.id)) sl.vid!.push(p.id);
    // framme är den som står vid samlingsplatsen: den som gått därifrån efter mer till packningen (hamtaForst) är inte framme
    const framme = (id: number) => { const q = s.people.find(x => x.id === id); return sl.vid!.includes(id) && !(iResan(sl, q) && q!.task!.site); };
    const kvar = sl.medl.filter(id => { const q = s.people.find(x => x.id === id); return q && alive(q) && !ute(q) && !framme(id); });
    if (kvar.length && !utanDeSomInteKom(s, sl, p, framme, sl.packar ?? sl.borjan)) return;
    if (!redoAttGa(s, sl, p, tk)) return; // maten och vattnet räcker inte (steg 16.3.557)
    sl.skede = 'gar'; sl.t = s.now; sl.att = undefined; sl.redoNasta = undefined; // alla är framme: djuren lastas och sällskapet går
    for (const d of tamdjurOf(s)) if (sl.djur.includes(d.id)) { d.x = sl.ut.samla.x; d.y = sl.ut.samla.y; }
    for (const id of sl.medl) { const q = s.people.find(x => x.id === id); if (q?.task?.act === 'resa') { q.task.tx = sl.ut.kant.x; q.task.ty = sl.ut.kant.y; q.task.phase = 'go'; } }
    return;
  }
  if (sl.skede !== 'gar' || Math.hypot(p.x - sl.ut.kant.x, p.y - sl.ut.kant.y) > 1.5) return;
  vagnUt(s, sl, p, tk);
  gaBort(s, p);
  const utanfor = (id: number) => { const q = s.people.find(x => x.id === id); return !q || !alive(q) || ute(q); };
  if (sl.medl.every(utanfor) || utanDeSomInteKom(s, sl, p, id => { const q = s.people.find(x => x.id === id); return !!q && alive(q) && ute(q); }, sl.t)) {
    if (sl.drag && !sl.drag.ting) utanVagn(s, sl); // vagnen kom aldrig med ut
    for (const d of s.tamdjur ?? []) if (sl.djur.includes(d.id) && d.dog === undefined) d.ute = s.now; // djuren följer med ut
    const hem = slHem(s, sl), v = varldMark(s);
    sl.skede = 'ute'; sl.t = s.now; sl.ruta = hem && v ? hem.y * v.w + hem.x : undefined; sl.pos = 0; sl.gang = 0; resUt(sl, s.now);
    satVag(s, sl, true);
    dagbok(s, sl, 'ut', 'Gav sig av.');
    const mal = slMal(s, sl), vd = hem && v && mal ? vagDygn(s, hem.y * v.w + hem.x, mal.y * v.w + mal.x, fardsatt(sl)) : undefined;
    if (mal?.k === 'by' && mal.by !== undefined && vd) vackKrok.borja?.(s, mal.by, s.now, vd.dygn / Math.max(0.05, sallskapFart(s, sl))); // byn dit börjar väckas (vackt.ts, steg 11.13.8)
  }
}

// den som kör (steg 12.1.10) går först till vagnen, spänner för dragdjuret (taFordon, som i byn) och kör den till samlingsplatsen.
// Svarar true när hen är på väg. Finns vagnen eller djuret inte längre går resan utan vagn
function hamtaVagn(s: State, sl: Sallskap, p: Person, tk: Task) {
  const dr = sl.drag;
  if (!dr || dr.p !== p.id || tk.ting?.includes(dr.g)) return false;
  const g = tingOf(s).find(q => q.id === dr.g), d = tamdjurOf(s).find(q => q.id === dr.d);
  if (!g || !d || g.lass !== undefined || g.hos !== undefined || g.x === undefined || g.y === undefined || !tingNas(s, g)) { utanVagn(s, sl); return false; }
  if (Math.hypot(p.x - g.x, p.y - g.y) > 1.5) { tk.tx = g.x; tk.ty = g.y; tk.phase = 'go'; sl.vid = sl.vid?.filter(id => id !== p.id); return true; }
  taFordon(s, p, tk, g.id, d.id);
  tk.tx = sl.ut!.samla.x; tk.ty = sl.ut!.samla.y; tk.phase = 'go';
  return true;
}
// redskapen i packningen (behållarna för vatten, steg 16.3.557) är ting med ägare och slitage och ligger inte i förrådets stackar: hen går
// till det hen helst tar (ledigaTing), bär det till samlingsplatsen i bördan, och där läggs det i packningen, bokfört hos ägaren. Svarar
// true när hen är på väg
function hamtaRedskap(s: State, sl: Sallskap, p: Person, tk: Task): boolean {
  const u = sl.ut!.samla, till = (x: number, y: number) => { tk.tx = x; tk.ty = y; tk.phase = 'go'; sl.vid = sl.vid?.filter(id => id !== p.id); return true; };
  const vid = Math.hypot(p.x - u.x, p.y - u.y) <= 1.5, slag = Object.keys(sl.att ?? {}).filter(isTool);
  const buret = (q: Person | undefined) => (q?.task?.ting ?? []).map(id => tingOf(s).find(g => g.id === id)).filter((g): g is Ting => !!g && slag.includes(g.k));
  if (vid) for (const g of buret(p)) {
    tk.ting = tk.ting!.filter(id => id !== g.id); s.ting = tingOf(s).filter(q => q !== g); g.lass = undefined;
    satsa(sl, g.agare === BYN ? 'by' : g.agare, g.k, 1); (sl.redskap ??= []).push(g);
  }
  const andra = sl.medl.map(id => id === p.id ? undefined : s.people.find(q => q.id === id)).filter(q => iResan(sl, q));
  const pa = new Set(andra.map(q => q!.task!.hamtaTing));
  for (const k of slag) {
    const paVag = [p, ...andra].reduce((n, q) => n + buret(q).filter(g => g.k === k).length, 0) + tingOf(s).filter(g => g.k === k && pa.has(g.id)).length;
    if (sl.att![k]! - (sl.pack[k] ?? 0) - paVag < 1 || capacity(s, p) - load(tk, s) < viktOf(k)) continue;
    const g = ledigaTing(s, p, k).find(x => !pa.has(x.id) && tingPlats(s, x)), dit = g && tingPlats(s, g);
    if (!g || !dit) continue;
    if (Math.hypot(p.x - dit.x, p.y - dit.y) > 1.5) { tk.hamtaTing = g.id; return till(dit.x, dit.y); }
    g.hos = g.krok = g.x = g.y = tk.hamtaTing = undefined; g.lass = p.id; (tk.ting ??= []).push(g.id); changed(s);
    return hamtaRedskap(s, sl, p, tk);
  }
  tk.hamtaTing = undefined;
  return !vid && till(u.x, u.y);
}
// n av saken ur packningen tillbaka till ägaren (undefined = byn): redskapen är desamma som togs med, med sitt slitage. plats: där de
// läggs, annars i förrådet
function urPackningen(s: State, sl: Sallskap, k: string, n: number, agare: number | undefined, plats?: { x: number; y: number }) {
  for (let i = isTool(k) ? n : 0; i > 0; i--) {
    const g = sl.redskap?.find(x => x.k === k && x.agare === (agare ?? BYN)) ?? sl.redskap?.find(x => x.k === k) ?? newTing(s, k, 1, BYN);
    sl.redskap = sl.redskap?.filter(x => x !== g);
    g.agare = agare ?? BYN; if (plats) stallTing(s, g, plats.x, plats.y); else g.x = g.y = undefined;
    if (!tingOf(s).includes(g)) tingOf(s).push(g);
  }
  if (!isTool(k)) { if (plats) dropLoad(s, { act: 'resa', items: { [k]: n }, ag: { [k]: { [agare ?? BYN]: n } } } as unknown as Task, plats.x, plats.y, agare ?? BYN); else laggIn(s, k, n, agare); }
  changed(s);
}
// vid kanten lämnar vagnen byn med den som kör: tinget följer sällskapet (sl.drag.ting) och finns inte i byn medan resan pågår
function vagnUt(s: State, sl: Sallskap, p: Person, tk: Task) {
  const dr = sl.drag;
  if (!dr || dr.p !== p.id || dr.ting || !tk.ting?.includes(dr.g)) return;
  const g = tingOf(s).find(q => q.id === dr.g);
  if (!g) return;
  tk.ting = tk.ting.filter(id => id !== g.id);
  s.ting = tingOf(s).filter(q => q !== g);
  g.lass = undefined; g.djur = undefined; g.x = g.y = undefined;
  dr.ting = g;
}
// resan går utan vagnen: djuret som skulle dra den följer med som de andra djuren, och vagnen räknas inte längre
function utanVagn(s: State, sl: Sallskap) {
  if (sl.drag?.ting && PA_VAGEN.includes(sl.skede)) count(s, 'resa vagn lämnad');
  else vagnTillbaka(s, sl); // den som skulle köra ställer den där hen står
  sl.insatser = sl.insatser.filter(x => !(x.ting !== undefined && x.ting === sl.drag?.g && !sl.drag.ting)); // den som aldrig kom med är ingen insats
  sl.drag = undefined; sl.fordon = [];
}
// hemma: vagnen ställs vid kanten där sällskapet kommer in, och bärs till förrådet som andra redskap (placeTools)
function vagnHem(s: State, sl: Sallskap, x: number, y: number) {
  const g = sl.drag?.ting;
  if (!g) return;
  stallTing(s, g, x, y);
  tingOf(s).push(g);
  sl.drag!.ting = undefined;
}

// ---------- behoven på vägen (steg 11.5.6, Packningen i tal och Orken och tälten på resan) ----------
// Ute på vägen räknas sällskapet var tionde minut (en rad i TAKTER) med tre tal för hela gruppen. Mättnaden sjunker som en
// bybos, och när gruppen är hungrig äter den en portion per resenär ur packningen, den mat som håller kortast först. Vätskan
// sjunker som törsten; vid vatten dricker gruppen och fyller säckarna, och på en torr sträcka dricker den ur säckarna, en per
// resenär. Djuren äter hö där det inte går att beta, i hela saker. Orken sjunker i gång på dagen och stiger i nattens rast, och
// en natt utan tak drar ork efter kölden och regnet eller snön för den del av gruppen som inte ryms i tälten. Framme tär
// vädret inte. Låg ork sänker farten (orkFart, steg 11.5.7).
export const PA_VAGEN: readonly Skede[] = ['ute', 'framme', 'hemat'];
// väckningen av byn dit (vackt.ts sätter den, så att resa.ts inte importerar vackt.ts)
export const vackKrok: { borja?: (s: State, nr: number, t0: number, dygn: number) => unknown; framme?: (s: State, sl: Sallskap) => void; vander?: (s: State, sl: Sallskap, t: number) => void; mat?: (s: State, sl: Sallskap) => { mat: number; hungriga: boolean; vantan: MatVantan } | undefined; delaMat?: (s: State, sl: Sallskap, hemma: number, syn: number | undefined) => void } = {}; // framme och vander: resenärerna kliver in i och ut ur den väckta byn (vacktgast.ts, steg 11.13.10)
const behovOf = (sl: Sallskap) => sl.behov ??= { matt: 1, vatska: 1, ork: 1, fulla: fullaKlunkar(sl.pack), foder: 0 };
// rutan sällskapet är på (i världen), och om det går att beta och finns vatten där
export function rutaVid(s: State, i: number | undefined) {
  const v = varldMark(s);
  if (!v || i === undefined) return { vatten: false, bete: true };
  let by = false;
  for (const p of varldPlatserPa(s.varld!, i % v.w, Math.floor(i / v.w))) if (p.k === 'by') by = true;
  return { vatten: vattenVid(v, i) || by, bete: by || !!VARLDMARK[MARK_IDS[v.mark[i]]].bete };
}
// den mat i packningen som håller kortast
const kortastMat = (sl: { pack: Record<string, number> }) => {
  let b: string | undefined, bh = Infinity;
  for (const k of FOOD) if ((sl.pack[k] ?? 0) >= 1) { const h = SAKER[k]!.haller ?? 99; if (h < bh) { b = k; bh = h; } }
  return b;
};
export function tappa(sl: { pack: Record<string, number> }, k: string, n: number) { sl.pack[k] = (sl.pack[k] ?? 0) - n; if (sl.pack[k]! <= 0) delete sl.pack[k]; }
// sällskapets fart efter orken (en faktor i Farten i tal)
export const orkFart = (sl: { behov?: ResBehov }, ork?: number) => {
  const o = ork ?? sl.behov?.ork ?? 1;
  return o >= RESA.orkFartFran ? 1 : RESA.orkFartMin + (1 - RESA.orkFartMin) * Math.max(0, o) / RESA.orkFartFran;
};
// den väntade farten efter orken (Alla resor i ett system): orken räknas fram timme för timme som på vägen (behovSteg), med den
// väntade temperaturen och utan tak för den del (utan) som inte ryms i tälten, och farten är snittet av orkFart under dagens
// timmar i gång. En långsammare resa tar längre tid, så det räknas två gånger, med den första farten
export function vantadOrkFart(s: State, t0: number, dygn: number, utan: number) {
  let fart = 1;
  for (let varv = 0; varv < 2; varv++) {
    let ork = 1, sum = 0, n = 0;
    const tim = Math.ceil(Math.min(RESA.hallerMax, dygn / fart) * 24);
    const T = timmarFran(s, t0, tim);
    for (let h = 0; h < tim; h++) {
      const dag = T.ljus[h]!;
      ork = clamp(ork + (dag ? -RESA.orkGang : RESA.orkVila - utan * T.natt[h]!), 0, 1);
      if (dag) { sum += orkFart(UTAN_BEHOV, ork); n++; }
    }
    fart = n ? sum / n : 1;
  }
  return fart;
}
// tappet i ork per timme en natt utan tak, för hela gruppen (tälten skyddar fyra var)
export const nattTapp = (s: State, sl: Sallskap, t = s.now) => nattTappFor(s, resenarer(s, sl).length, sl.pack, t);
// det beräkningen väntar sig av samma natt (vantadOrkFart och vattenLangsVagen, steg 15.2.14): den väntade temperaturen med nattens
// kyla och den väntade nederbörden, för den del (utan) som inte ryms i tälten
export const vantadNattTapp = (s: State, utan: number, t: number) => utan * (Math.max(0, RESA.koldFran - vantadTemp(s, t)) * RESA.orkKold + vantadRegn(s, t) * RESA.orkBlot);
export function nattTappFor(s: State, n: number, pack: Record<string, number>, t = s.now) {
  const talt = Math.floor(pack.talt ?? 0), utan = n ? Math.max(0, n - RESA.talt * talt) / n : 0;
  const v = vaderNu(s, t);
  return utan * (Math.max(0, RESA.koldFran - tempVid(s, t)) * RESA.orkKold + v.nb * RESA.orkBlot);
}
// en bit av tiden (dt millisekunder, högst tio minuter) för ett sällskap på vägen
function behovBit(s: State, sl: Sallskap, t: number, dt: number) {
  if (sl.drag?.ting && !dragdjur(s, sl)) { dagbok(s, sl, 'tappad', `${SAKER[sl.fordon[0] ?? '']?.namn ?? 'Vagnen'} fick lämnas kvar vid leden när djuret som drog den inte längre fanns.`, t); utanVagn(s, sl); } // (steg 12.1.10)
  if (sl.skede !== 'framme' && t >= (sl.letaNasta ?? 0)) letaVag(s, sl, t); // hur stor del av dagen sällskapet letar mat (steg 15.1.90)
  if (sl.skede !== 'framme' && isLight(t)) ga(s, sl, t, dt);
  else if (sl.skede === 'framme') {
    frammeMat(s, sl, t, dt); // räcker maten inte hem byter de och ber om mat (steg 16.3.558)
    if (sl.skede === 'framme' && t - (sl.framme ?? t) >= stannarFor(sl) * 24 * HOUR && !stannarForMat(s, sl, t)) franFramme(s, sl, t);
  }
  if (!PA_VAGEN.includes(sl.skede)) return;
  letaBit(s, sl, t, dt);
  if (sl.skede !== 'framme') vagHandelser(s, sl, t, dt);
  if (!PA_VAGEN.includes(sl.skede)) return;
  if (sl.skede === 'framme' && sl.gaster) return; // i den väckta byn räknar byn kropparna och behoven (steg 11.13.10)
  kropparPaVagen(s, sl, t, dt);
  if (!PA_VAGEN.includes(sl.skede)) return;
  if (sl.skede === 'framme' && sl.skal === 'hamta') gruvBit(s, sl, t, dt);
  if (!PA_VAGEN.includes(sl.skede)) return;
  if (sl.skede !== 'framme') langsamma(s, sl, t);
  if (!PA_VAGEN.includes(sl.skede)) return;
  const b = behovOf(sl), n = resenarer(s, sl).length; // de levande äter och dricker (steg 12.1.64)
  behovSteg(s, sl, { n, ruta: sl.ruta, framme: sl.skede === 'framme', djur: sl.djur.length, matslut: () => matSlut(s, sl, t) }, t, dt);
  resBehovMatt(sl, t, dt / HOUR, b.matt, b.vatska); // timmarna utan mat och vatten (steg 15.1.84)
  kroppBarResan(s, sl, b, t, dt);
}
// sällskapet lämnar platsen det varit på och går hemåt
function franFramme(s: State, sl: Sallskap, t: number) {
  if (sl.skal === 'hamta') { const k = gruvSakFor(s, sl); dagbok(s, sl, 'fram', `Kom upp ur gruvan med ${antal(sl.pack[k] ?? 0, k)}.`, t); }
  vackKrok.vander?.(s, sl, t); // ut ur den väckta byn, med det som ändrats (steg 11.13.10)
  if (sl.hjalp) hjalpSlut(s, sl, t);
  delete sl.vantaMat;
  sl.skede = 'hemat'; satVag(s, sl, false); dagbok(s, sl, 'ut', 'Vänder hem.', t);
}
// ---------- framme utan mat (steg 16.3.558, frammemat.ts, Flera samhällen: Packningen och Farten i tal) ----------
// Sällskapet som är framme i en by och inte har mat för tiden där och vägen hem byter varor ur packningen mot mat var RESA.matOmTim:e
// timme och ber om mat av nöd. I en väckt by är resenärerna gäster och ber själva (gastMatSteg); byn deras raden bär tar emot bytet,
// som allt sällskapet köper och säljer där. Räcker det ändå inte när tiden framme är slut väger ledaren att stanna (MATSLUT).
const matiPack = (sl: Sallskap) => FOOD.reduce((a, k) => a + Math.floor(sl.pack[k] ?? 0), 0);
// byn de är i, dygnen de har kvar där, vägen hem i sällskapets fart, maten de har och portionerna som saknas
export function frammeLage(s: State, sl: Sallskap, t: number) {
  const r = matByn(s.varld, sl.mal), v = varldMark(s), hem = slHem(s, sl), n = resenarer(s, sl).length;
  const vag = v && hem ? hemVag(s, sl.ruta, hem.y * v.w + hem.x, fardsatt(sl)) : undefined;
  const dygn = (vag?.kostnad ?? 0) / VARLD.gangPerDygn / Math.max(0.05, sallskapFart(s, sl)), stay = Math.max(0, stannarFor(sl) - (t - (sl.framme ?? t)) / DAY);
  const inne = sl.gaster && vackKrok.mat?.(s, sl), har = matiPack(sl) + (inne?.mat ?? 0);
  return { r, n, rutor: vag?.rutor ?? [], dygn, stay, har, inne, saknas: Math.max(0, Math.ceil(n * matPerResenar() * (stay + dygn) - har - 1e-9)) };
}
// det byn väntas ge dem per dygn, och det de kan byta till sig nu
const frammeVantan = (s: State, sl: Sallskap, l: ReturnType<typeof frammeLage>): MatVantan | undefined => l.r && (l.inne?.vantan ?? radVantan(s, s.varld!, l.r, sl.by, l.n));
const betalSaker = (s: State, sl: Sallskap, r: VarldRad) => Object.keys(sl.pack).sort().filter(k => arPengar(k) || saljbar(k)).map(k => packVara(s, r, k, sl.pack[k]!, n => tappa(sl, k, n)));
// högst saknas portioner byts mot varorna i packningen, och maten läggs i den
function bytTillSigMat(s: State, sl: Sallskap, r: VarldRad, saknas: number, t: number) {
  const { m, betal } = bytaTillMat(s, r, betalSaker(s, sl, r), saknas, sl.matKopt ?? 0), k = resMatSlag();
  if (m <= 0) return;
  sl.pack[k] = (sl.pack[k] ?? 0) + m; sl.matKopt = (sl.matKopt ?? 0) + m;
  dagbok(s, sl, 'handel', betal.every(([v]) => arPengar(v.k)) ? `Köpte ${antal(m, k)} för ${antal(betal[0]![1], betal[0]![0].k)} till vägen hem.` : `Bytte till sig ${antal(m, k)} mot ${och(betal.map(([v, n]) => antal(n, v.k)))} till vägen hem.`, t);
  count(s, 'resa köpte', m);
}
function frammeMat(s: State, sl: Sallskap, t: number, dt: number) {
  const r = matByn(s.varld, sl.mal);
  if (!r) return;
  const l = frammeLage(s, sl, t);
  if (sl.gaster && !l.inne) return; // byn har somnat runt dem
  let saknas = l.saknas;
  if (saknas > 0 && t >= (sl.bytNasta ?? 0)) {
    sl.bytNasta = t + RESA.matOmTim * HOUR;
    const fore = matiPack(sl);
    bytTillSigMat(s, sl, r, saknas, t);
    saknas = Math.max(0, saknas - (matiPack(sl) - fore));
  }
  if (sl.gaster) { // de är gäster i den väckta byn: maten i packningen delas ut, och de vet när de är hemma
    vackKrok.delaMat?.(s, sl, t + (Math.max(l.stay, ((sl.vantaMat ?? t) - t) / DAY) + l.dygn) * DAY, relation(s.varld!, r.nr, sl.by));
    if (l.inne?.hungriga && t >= (sl.matNasta ?? 0)) { sl.matNasta = t + RESA.matOmTim * HOUR; matSlut(s, sl, t); }
    return;
  }
  if (saknas <= 0 || !isLight(t)) return;
  const m = radGer(s, s.varld!, r, sl.by, l.n, saknas, dt, () => resRnd(s, sl)), k = resMatSlag();
  if (!m) return;
  sl.pack[k] = (sl.pack[k] ?? 0) + m;
  sl.matFick = (sl.matFick ?? 0) + m;
  if (sl.matFick === m) dagbok(s, sl, 'mat', `Bad om mat i ${r.namn} och fick.`, t);
  count(s, 'resa fick mat', m);
}
// tiden framme är slut: räcker maten hem går de, annars väger ledaren att stanna, igen var RESA.matOmTim:e timme
function stannarForMat(s: State, sl: Sallskap, t: number): boolean {
  if (!matByn(s.varld, sl.mal)) return false;
  if (sl.gaster && !vackKrok.mat?.(s, sl)) vackKrok.vander?.(s, sl, t); // byn har somnat runt dem: de är hos raden igen
  if (frammeLage(s, sl, t).saknas <= 0) return false;
  if (t < (sl.vantaMat ?? 0)) return true;
  const { l, val } = matslutVal(s, sl, t), bast = val[0] && MATSLUT[val[0].id];
  if (!bast?.vantar) return false;
  bast.gor(s, sl, l, t);
  return true;
}
// ---------- behoven på vägen för alla resor (steg 11.5.6 och 15.1.86, Flera samhällen: Packningen i tal, Orken och tälten) ----------
// Mättnaden, vätskan och orken för hela gruppen, lika för huvudbyns sällskap och världens byars färder: n resenärer på rutan
// ruta, framme eller på väg, med djur som äter hö där de inte kan beta; matslut körs när maten är slut (ledaren väger MATSLUT)
export interface BehovHall { pack: Record<string, number>; behov?: ResBehov; matNasta?: number; skick?: Record<string, [number, number]> }
export interface BehovOm { n: number; ruta?: number; framme: boolean; djur: number; matslut: () => void }
export function behovSteg(s: State, h: BehovHall, o: BehovOm, t: number, dt: number) {
  const b = h.behov ??= { matt: 1, vatska: 1, ork: 1, fulla: fullaKlunkar(h.pack), foder: 0 }, tim = dt / HOUR, dag = isLight(t), framme = o.framme, r = rutaVid(s, o.ruta), n = o.n;
  b.matt = clamp(b.matt - tim / KROPP.hungerTim, 0, 1);
  b.vatska = clamp(b.vatska - tim / TORST.tim * (dag ? 1 : TORST.somn), 0, 1);
  if (dag && !framme) b.ork -= tim * RESA.orkGang;
  else if (!dag) b.ork += tim * RESA.orkVila - (framme ? 0 : tim * nattTappFor(s, n, h.pack, t));
  if (b.matt <= 0) b.ork -= tim * RESA.orkSvalt; // den som inte ätit orkar mindre (steg 11.5.15)
  if (b.vatska <= 0) b.ork -= tim * RESA.orkSvalt; // och den som inte druckit, på samma sätt (steg 15.1.89)
  b.ork = clamp(b.ork, 0, 1);
  ruttna(s, h, t, tim); // maten i packningen ruttnar (steg 15.1.93)
  // äta: en portion per resenär, den mat som håller kortast först
  while (b.matt < KROPP.hungrig) {
    let at = 0;
    for (let k = kortastMat(h); k && at < n; k = kortastMat(h)) { const m = Math.min(n - at, Math.floor(h.pack[k]!)); tappa(h, k, m); at += m; }
    if (!at) { count(s, 'resa utan mat'); if (t >= (h.matNasta ?? 0)) { h.matNasta = t + RESA.matOmTim * HOUR; o.matslut(); if (kortastMat(h)) continue; } break; }
    b.matt = clamp(b.matt + KROPP.mattar * at / n, 0, 1);
    count(s, 'resa måltid');
  }
  // dricka: vid vatten fylls säckarna, annars dricker gruppen ur dem, en klunk per resenär; en säck som tappats tar sitt vatten med sig
  if (r.vatten) { b.vatska = 1; b.fulla = fullaKlunkar(h.pack); }
  else if (b.vatska < TORST.torstig) {
    b.fulla = Math.min(b.fulla, fullaKlunkar(h.pack));
    if (b.fulla >= n) { b.fulla -= n; b.vatska = 1; count(s, 'resa dricker ur säcken'); } else count(s, 'resa utan vatten');
  }
  // djuren äter hö där det inte går att beta
  if (!r.bete && o.djur) {
    b.foder += o.djur * RESA.foderPerDygn * tim / 24;
    while (b.foder >= 1 - 1e-9) { if ((h.pack.torrgras ?? 0) < 1) { count(s, 'resa djur utan foder'); b.foder = 0; break; } tappa(h, 'torrgras', 1); b.foder = Math.max(0, b.foder - 1); }
  }
}
// kroppen bär resan (steg 15.1.89, Orken och tälten på resan): utan mat eller vatten tär det på hälsan som i byn (halsaLage i
// steg.ts: svälten på KROPP.svaltTim timmar, törsten på TORST.tomTim), till sist döden; med mat och vatten nog läker hälsan som där
function kroppBarResan(s: State, sl: Sallskap, b: ResBehov, t: number, dt: number) {
  const h = dt / HOUR, lage = halsaPaVagen(b.matt, b.vatska);
  if (!lage) return;
  for (const p of resenarer(s, sl)) {
    if (lage === 'laker') { if (!p.sjuk) p.health = clamp(p.health + h / KROPP.lakerTim, 0, 1); continue; }
    p.health -= h / (lage === 'svalt' ? KROPP.svaltTim : TORST.tomTim);
    if (p.health <= 0) { p.health = 0; count(s, lage === 'svalt' ? 'resa svalt ihjäl' : 'resa törstade ihjäl'); dorPaVagen(s, sl, p, lage, t); }
  }
}
// ---------- silvergruvan (steg 11.10.1, Flera samhällen: Silvergruvan i tal) ----------
// Hur länge sällskapet stannar nere väljs i packskedet: den tid (i hela timmar, högst SILVER.maxDygn dygn) som ger mest silver
// per dygn borta. Takten faller ju längre de är nere (kroppen tröttnar, silverMellan i gruva.ts), så en lång väg dit gör en
// längre tid nere värd det, där resan dit och hem räknas med och maten för hela tiden tar plats som silvret annars fått. n resenärer,
// rum = bärförmågan som blir över när vattnet och fodret är packade, vag = dygnen dit, marg = ledarens marginal. Saknar gruvan
// vatten (slut = dygnen från det sista vattnet dit) räcker tiden nere bara så länge som klunkarna i säckarna (vatten): sträckan
// dit och tillbaka och tiden nere dricks ur dem, som på resan (packbehov), utom den tid kroppen klarar utan att dricka (steg 16.1.110:
// vätskan räcker VATTENKROK.dygn, samma tal ur törsten som vägen och vagSkada räknar med). Maten väger sina kilo: matKg(m) =
// vad m portioner väger av den mat som packas (packaMat och matKgAv, steg 16.3.295)
export function silverPlan(n: number, rum: number, vag: number, marg: number, matKg: (m: number) => number, gruva = 'silvergruva', slut = 0, vatten = Infinity): { nere: number; silver: number } | undefined {
  const g = GRUVSAK[gruva] ?? GRUVSAK.silvergruva, vs = viktOf(g.sak); // järngruvan ger malm (steg 12.2.13)
  let bast: { nere: number; silver: number; v: number } | undefined;
  for (let h = 1; h <= SILVER.maxDygn * 24; h++) {
    if (slut > 0 && n * Math.max(0, 2 * slut + h / 24 - VATTENKROK.dygn!()) * drickPerResenar() > vatten + 1e-9) break; // vattnet räcker inte längre nere
    const dygn = 2 * vag + h / 24, mat = Math.ceil(n * matPerResenar() * (h / 24 + vag) * marg - 1e-9); // maten för vägen dit är uppäten framme
    const silver = Math.min(Math.floor(n * g.mellan(0, h) + 1e-9), Math.floor((rum - matKg(mat)) / vs + 1e-9));
    if (silver <= 0) continue;
    const v = silver / dygn;
    if (!bast || v > bast.v + 1e-9) bast = { nere: h / 24, silver, v };
  }
  return bast && { nere: bast.nere, silver: bast.silver };
}
// kilona för maten till gruvan (silverPlan): den mat n resenärer packar ur har för den längsta tiden nere och vägen dit
export const silverMatKg = (s: State, n: number, vag: number, marg: number, har: (k: string) => number, t = s.now) =>
  matKgAv(packaMat(s, n, Math.ceil(n * matPerResenar() * (SILVER.maxDygn + vag) * marg - 1e-9), har, t).vikt);
// planen för ett sällskap som samlats: dess resenärer, bärförmåga och väg
export function gruvPlanFor(s: State, sl: Sallskap) {
  const nere = sl.nere;
  sl.nere = 0;
  const pb = packbehov(s, sl);
  sl.nere = nere;
  if (!pb) return undefined;
  const led = s.people.find(p => p.id === sl.ledare), vag = pb.dygn / 2, n = sl.medl.length;
  const v = varldMark(s)!, hem = slHem(s, sl)!, mal = slMal(s, sl)!, vd = vagDygn(s, hem.y * v.w + hem.x, mal.y * v.w + mal.x, fardsatt(sl));
  const far = sallskapFar(s, sl), kar = tagKarl(resKarl(far), n * RESA.sackar); // behållarna för vatten sällskapet kan få, högst RESA.sackar var, flest klunkar för vikten först
  const marg = led ? marginal(led) : RESA.margMitt;
  return silverPlan(n, pb.bar - karlVikt(kar) - pb.foder * viktOf('torrgras') - pb.talt * viktOf('talt'), vag, marg, silverMatKg(s, n, vag, marg, far), gruvaFor(s, sl), vd?.slut ?? 0, fullaKlunkar(kar));
}
// sällskapets bärförmåga nu: resenärerna och djuren
const barNu = (s: State, sl: Sallskap) => resenarer(s, sl).reduce((a, p) => a + barResenar(s, p), 0) + barDjurAlla(s, sl);
// en bit nere i gruvan: varje resenär bryter silver i takten efter timmarna nere (silverMellan), och silvret läggs i packningen i hela saker så länge
// det ryms; när sällskapet bär fullt är tiden nere slut. Arbetet har en risk för olycka per person och timme (SILVER.olycka)
// en olycka (i gruvan eller på vägen, kodgenomgången fynd 185): en skada av en av tre sorter på en av kroppsdelarna, oftast lätt
function olycka(s: State, sl: Sallskap, p: Person, t: number, delar: Kroppsdel[], var_: string, stat: string, text: string) {
  const typer: SkadaTyp[] = ['krossar', 'benbrott', 'skarsar'];
  const k = typer[Math.floor(rnd(s, 'resa') * typer.length)]!, d = delar[Math.floor(rnd(s, 'resa') * delar.length)]!, u = rnd(s, 'resa');
  const dod = skada(s, p, d, k, RESA.olyckaMin + u * u * (RESA.olyckaMax - RESA.olyckaMin), 'olycka', var_);
  resSkadad(sl, p, t);
  count(s, stat);
  dagbok(s, sl, 'skada', text, t);
  if (dod) dorPaVagen(s, sl, p, dod, t);
}
function gruvBit(s: State, sl: Sallskap, t: number, dt: number) {
  const folk = resenarer(s, sl), tim = dt / HOUR;
  for (const p of folk) {
    if (rnd(s, 'resa') >= 1 - Math.exp(-SILVER.olycka * tim)) continue;
    olycka(s, sl, p, t, [...BEN, ...FOTTER, ...ARMAR, ...HANDER, 'huvud'], 'i gruvan', 'gruva olycka', `${p.name} skadade sig i gruvan.`);
  }
  const n = resenarer(s, sl).length;
  if (!n) return;
  const h1 = (t - (sl.framme ?? t)) / HOUR;
  const gs = GRUVSAK[gruvaFor(s, sl)] ?? GRUVSAK.silvergruva; // silvret, eller malmen i järngruvan (steg 12.2.13)
  sl.silverArb = (sl.silverArb ?? 0) + n * gs.mellan(Math.max(0, h1 - tim), h1);
  // silvergruvan har sitt innehåll (steg 15.1.10): det sista bryts bara så långt det räcker
  const q = slMal(s, sl), finns = q ? Math.floor(silverKvar(q) + 1e-9) : Infinity;
  const m = Math.floor(sl.silverArb + 1e-9), rum = Math.floor((barNu(s, sl) - packVikt(sl)) / viktOf(gs.sak) + 1e-9), fick = Math.max(0, Math.min(m, rum, finns));
  if (fick > 0) { sl.pack[gs.sak] = (sl.pack[gs.sak] ?? 0) + fick; sl.silverArb -= fick; if (q && finns < Infinity) (q.inne ??= {}).silver = finns - fick; }
  if (m > rum) { sl.silverArb = 0; sl.nere = Math.min(stannarFor(sl), (t - (sl.framme ?? t)) / DAY); } // fullt: tiden nere är slut
  else if (q && finns - fick <= 0) { sl.silverArb = 0; sl.nere = Math.min(stannarFor(sl), (t - (sl.framme ?? t)) / DAY); gruvanTom(s, sl, q, folk); } // tom: sällskapet vänder hem
}
// gruvan är tom (steg 15.1.10): den tas bort ur världen, sällskapet vet att den är borta (byn får höra det när de kommer hem),
// och en ny gruva läggs på ett berg där ingen gruva tömts, så att världen åter har SILVER.gruvor gruvor
// gruvan q är tom: den tas bort ur världen och en ny läggs (också när en grannbys gruvfärd tömmer den, steg 15.1.28)
export function tomGruva(s: State, q: VarldPlats): boolean {
  const vl = s.varld, v = varldMark(s);
  if (!vl || !vl.platser?.includes(q)) return false;
  if (v) (vl.tommaGruvor ??= []).push(q.y * v.w + q.x);
  taBortPlats(s, vl, q);
  if (v) laggGruvor(vl, v, s.now);
  return true;
}
function gruvanTom(s: State, sl: Sallskap, q: VarldPlats, folk: Person[]) {
  if (!tomGruva(s, q)) return;
  vetBorta(s, folk, q.nr);
  dagbok(s, sl, 'fram', `Gruvan är tom. Det sista silvret är brutet.`); count(s, 'gruvaTom');
}
// på väg ut ur byn sitter ryttaren på hästen: hästen följer hen till kanten (steg 11.11.4)
export function ridBredvid(s: State, p: Person) {
  const sl = sallskapFor(s, p.id);
  if (sl?.skede !== 'gar') return;
  const h = ridHast(s, sl, p.id);
  if (h) { h.x = p.x; h.y = p.y; }
}
// var tionde minut (TAKTER): sällskapen på vägen, i bitar om högst tio minuter (dt i millisekunder, som s.now)
// sällskapet som ingen längre går till (steg 12.1.8): alla har dött, sitter fångna eller ligger sjuka, och ingen har kommit
// till samlingsplatsen eller kanten på lika lång tid som ledaren väntar. Resan ställs in, och packningen går tillbaka
function inteIvag(s: State, sl: Sallskap) {
  const sedan = sl.skede === 'samlas' ? sl.borjan : sl.skede === 'packar' ? sl.packar ?? sl.borjan : sl.t;
  if (s.now - sedan < RESA.samlaSek * SEC) return;
  const paVag = (id: number) => { const q = s.people.find(x => x.id === id); return !!q && alive(q) && !q.fange && (ute(q) || !!sl.vid?.includes(id) || q.task?.act === 'resa' && q.task.ref === sl.id); };
  if (!sl.medl.some(paVag)) stallIn(s, sl);
}
export function resaBehov(s: State, dt: number) {
  const vl = s.varld, egna = bynsSallskap(s);
  if (!vl || !egna) return; // en väckt by räknar inte huvudbyns sällskap en gång till
  if (vl.gommor) delete vl.gommor; // (en äldre sparning: gömmorna är platser i världen sedan steg 12.1.9)
  for (const sl of egna.filter(pagar)) {
    if (!PA_VAGEN.includes(sl.skede)) { inteIvag(s, sl); continue; }
    SAKNADKROK.koll?.(s, sl); // den som inte kommit hem i tid blir saknad (steg 11.8.6, vilsegang.ts)
    if (!resenarer(s, sl).length) { forsvunnet(s, sl); continue; } // alla är döda: sällskapet står, och efter en tid räknas det som försvunnet (steg 11.5.18)
    for (let gjort = 0; gjort < dt - 1e-9;) { const d = Math.min(600 * SEC, dt - gjort); behovBit(s, sl, s.now - dt + gjort + d, d); gjort += d; }
  }
}

// ---------- farten och gången längs leden (steg 11.5.7, Farten i tal) ----------
// Sällskapets fart är den långsammaste medlemmens (en frisk vuxen 1, barn och gamla 0,75, skadade ben ner till 0,5, ett djur
// sin egen) gånger lastens, årstidens (snön) och orkens. Ledens fart ligger i rutans kostnad (vagval.ts), så en stig går
// fortare än obanad mark. Lasten bromsar bara på resan, inte i byn. Sällskapet går i dagsljuset, ruta för ruta längs vägen,
// och trampar leden (leder.ts) där det går; framme stannar det så många dygn som skälet säger och går sedan hem.
export const resenarer = (s: State, sl: Sallskap) => sl.medl.map(id => s.people.find(p => p.id === id)).filter((p): p is Person => !!p && alive(p) && !p.dodVag); // den som dött på vägen är inte med (steg 11.5.18)
export function personFart(s: State, p: Person) {
  const a = ageOf(p, s.now), ben = Math.max(0, ...GADELAR.map(d => clamp(delFel(p, d), 0, 1)));
  return Math.min(a < ALDER.vuxen ? RESA.fartBarn : a >= ALDER.gammal ? RESA.fartGammal : 1, 1 - (1 - RESA.fartBen) * ben);
}
// vad en sak väger i packningen: sakens vikt i kilo på raden i SAKER, för maten som för allt annat (steg 12.1.250 och 16.3.295)
export const packViktAv = (k: string) => viktOf(k);
// packningens vikt
export const packVikt = (sl: Sallskap, pack = sl.pack) => Object.entries(pack).reduce((a, [k, n]) => a + n * packViktAv(k), 0);
// en utväg som prövas (UTVAGAR, steg 11.5.17): de som bärs, den som lämnas, packningen och orken som de blir om den väljs
export interface FartOm { buren?: [number, BurenSatt][]; utan?: number; pack?: Record<string, number>; ork?: number }
// bärförmågan och lasten med det som prövas: packsadlarna i den prövade packningen avgör hur många djur som bär (steg 12.1.250)
export function lastLage(s: State, sl: Sallskap, om: FartOm = {}) {
  const buren = om.buren ?? sl.buren ?? [], bars = new Set(buren.map(b => b[0])), bar_ = buren.filter(b => b[1] === 'bar').length;
  const folk = resenarer(s, sl).filter(p => p.id !== om.utan && !bars.has(p.id));
  // den som bärs bär inget; en bår tar två bärares händer, och den som åker på djuret eller vagnen väger som packning
  const bar = folk.reduce((a, p) => a + barResenar(s, p), 0) - 2 * RESA.hander * bar_ + barDjurAlla(s, sl, om.pack ?? sl.pack) + vagnLass(s, sl);
  const vikt = packVikt(sl, om.pack ?? sl.pack) + RESA.personVikt * (buren.length - bar_);
  return { bar, vikt };
}
export function lastFart(s: State, sl: Sallskap, om: FartOm = {}) {
  const { bar, vikt } = lastLage(s, sl, om);
  return lastFartAv(bar, vikt);
}
// lastens fart ur bärförmågan och vikten (Farten i tal), för huvudbyns sällskap och världens färder (steg 16.3.310)
export function lastFartAv(bar: number, vikt: number) {
  const x = bar > 0 ? vikt / bar : 1;
  return x <= RESA.lastFran ? 1 : Math.max(RESA.lastMin, 1 - (1 - RESA.lastMin) * (x - RESA.lastFran) / (1 - RESA.lastFran));
}
// snöns fart på resan (Farten i tal, steg 16.3.272): snön bromsar till RESA.snoFart för dem som går utan snöskor, och snöskorna
// tar bort samma del av bromsen som i byn (snoTar i klader.ts). tar = den del av bromsen som är borta för varje resenär;
// sällskapets broms är snittet av dem, efter hur många som bär snöskor
export function resSnoFart(s: State, tar: () => number[]) {
  if (snoPaMarken(s) < RESA.snoFran) return 1;
  const l = tar();
  return 1 - (1 - RESA.snoFart) * (1 - (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0));
}
// en resas fart (Farten i tal, steg 16.3.310): den långsammaste av farterna (en frisk vuxen 1) gånger båren (bar), lastens,
// snöns (sno, resSnoFart) och orkens fart; ett ställe för huvudbyns sällskap (sallskapFart) och världens färder (fardFart i fardresa.ts)
export function resFart(farter: number[], bar: number, last: number, sno: number, sl: { behov?: ResBehov }, ork?: number) {
  const lang = farter.length ? Math.min(...farter) : 1;
  return lang * bar * last * sno * orkFart(sl, ork);
}
export function sallskapFart(s: State, sl: Sallskap, om: FartOm = {}) {
  const buren = om.buren ?? sl.buren ?? [], bars = new Set(buren.map(b => b[0]));
  const rid = ridna(sl), folk = resenarer(s, sl).filter(p => p.id !== om.utan && !bars.has(p.id)), djur = (s.tamdjur ?? []).filter(d => sl.djur.includes(d.id) && d.dog === undefined && !rid.has(d.id));
  // den långsammaste: den som går (högst gångfarten), ryttaren i hästens fart (steg 11.11.4) och packdjuret i sin egen snabbhet (steg 11.11.3)
  const farter = [...folk.map(p => { const h = ridHast(s, sl, p.id); return h ? ryttarFart(h) : Math.min(1, personFart(s, p)); }), ...djur.map(d => tamEg(d).snabbhet)];
  const dd = dragdjur(s, sl), f = vagnRad(sl);
  if (dd && f && sl.ruta !== undefined) farter.push(vagnFartPa(s, f, dd, sl.ruta)); // vagnen i sin fart på rutans underlag (steg 12.1.10)
  // snöskorna hjälper den som går; under ryttaren går hästen i snön
  const sno = resSnoFart(s, () => folk.map(p => ridHast(s, sl, p.id) ? 0 : snoTarAv(s, p)));
  return resFart(farter, buren.some(b => b[1] === 'bar') ? RESA.barFart : 1, lastFart(s, sl, om), sno, sl, om.ork);
}
// vägen bort till målet, eller hem igen från rutan där sällskapet står: målet kan vara borta och glömt (steg 12.1.246)
function satVag(s: State, sl: Sallskap, bort: boolean) {
  const vl = s.varld, v = varldMark(s), hem = slHem(s, sl), mal = slMal(s, sl);
  if (!vl || !v || !hem) return;
  const a = hem.y * v.w + hem.x, b = bort ? (mal ? mal.y * v.w + mal.x : undefined) : sl.ruta ?? (mal ? mal.y * v.w + mal.x : undefined);
  if (b === undefined) return;
  const vag = vagMellan(vl, v, bort ? a : b, bort ? b : a, fardsatt(sl), s.now);
  sl.vag = vag ? { fran: vag.fran, till: vag.till, steg: vag.steg } : undefined; sl.pos = 0; sl.gang = 0; sl.ruta = bort ? a : b;
}
export const vagenRutor = (s: State, sl: Sallskap) => { const v = varldMark(s); return v && sl.vag ? vagRutor(sl.vag as VarldVag, v.w) : []; };
// en bit av dagen i gång (dt millisekunder): framåt längs vägen i rutornas kostnad
// ---------- gången längs vägen för alla resor (steg 15.1.85, Flera samhällen: Alla resor i ett system) ----------
// Huvudbyns sällskap och världens byars färder går med samma gång: i dagsljuset ruta för ruta längs vägen i rutornas kostnad,
// i sin fart (en frisk vuxen 1), med de förlorade timmarna först, och de trampar leden. Gången är framme när den når vägens
// sista ruta, och svarar då true
export interface Gang { ruta?: number; vag?: { fran: number; till: number; steg: string }; pos?: number; gang?: number; forlorat?: number; spar?: number[] }
export function gaLangs(s: State, g: Gang, fs: Fardsatt, fart: number, tyngd: number, t: number, dt: number): boolean {
  const vl = s.varld, v = varldMark(s);
  let rutor = v && g.vag ? vagRutor(g.vag as VarldVag, v.w) : [];
  if (!vl || !v || !rutor.length) return false;
  if (g.forlorat && g.forlorat > 0) { const d = Math.min(dt, g.forlorat * HOUR); g.forlorat = Math.max(0, g.forlorat - d / HOUR); dt -= d; if (dt <= 0) return false; } // vilse eller väntar ut ett oväder (steg 11.5.14)
  const k = kostnader(vl, v, fs);
  g.gang = (g.gang ?? 0) + VARLD.gangPerDygn / RESA.dagTim * fart * dt / HOUR;
  let pos = g.pos ?? 0;
  // isen har gått (steg 11.11.8): den som står på land och har vatten framför sig tar en ny väg därifrån; den som är ute på isen
  // har hunnit över och går vidare som på slätt
  if (pos < rutor.length - 1 && !isFinite(k[rutor[pos + 1]]) && isFinite(k[rutor[pos]])) {
    const vag = vagMellan(vl, v, rutor[pos], rutor[rutor.length - 1], fs, t);
    const r2 = vag && vagRutor(vag, v.w);
    if (vag && r2!.length > 1 && isFinite(k[r2![1]])) { g.vag = { fran: vag.fran, till: vag.till, steg: vag.steg }; g.pos = pos = 0; rutor = r2!; count(s, 'resa isen gick'); }
  }
  const sist = rutor.length - 1, km = malKostnad(vl, v, rutor[sist], fs); // den sista rutan är målet (steg 16.1.118)
  const kost = (n: number) => { const c = n === sist ? km : k[rutor[n]]; return isFinite(c) ? c : 1; };
  while (pos < rutor.length - 1 && g.gang >= kost(pos + 1) - 1e-9) {
    g.gang -= kost(pos + 1);
    trampa(vl, [rutor[pos], rutor[pos + 1]], tyngd, t);
    pos++; g.ruta = rutor[pos]; (g.spar ??= []).push(g.ruta); // rutorna sedan sist, för mötena (steg 11.6.12)
  }
  g.pos = pos;
  if (pos < rutor.length - 1) return false;
  g.gang = 0;
  return true;
}
// en bit av dagen i gång (dt millisekunder) för huvudbyns sällskap: den del av dagen som går till letande går i halv fart (steg 15.1.90)
function ga(s: State, sl: Sallskap, t: number, dt: number) {
  const tyngd = sallskapTyngd(resenarer(s, sl).length, sl.djur.length - (sl.drag ? 1 : 0), sl.drag ? 1 : 0), pos0 = sl.pos ?? 0, vag0 = sl.vag;
  const framme = gaLangs(s, sl, fardsatt(sl), sallskapFart(s, sl) * letaFartAv(letaNu(sl, t)), tyngd, t, dt);
  seLangs(s, sl, sl.vag === vag0 ? pos0 + 1 : 0, t, dt); // landmärkena längs vägen (steg 15.1.91)
  if (!framme) return;
  if (sl.skede === 'ute') { sl.skede = 'framme'; sl.framme = t; count(s, 'resa framme'); radBesok(s, sl, t); vackKrok.framme?.(s, sl); }
  else if (sl.skede === 'hemat') hemkomst(s, sl, t);
}
// ---------- det man ser på vägen (steg 15.1.91, Flera samhällen: Det man ser och möter på vägen) ----------
// Resenärerna ser landmärkena på och bredvid rutorna de går över och vet sedan var de ligger (en lärdom av slaget ort, O_KANT);
// hemma berättar de om dem, och platsen blir ett rykte i byn som andra lärdomar (ort.ts). En hemlig plats på eller bredvid rutan
// ses bara med en chans per tid efter den bästa spårarens färdighet (jakt). fran: den första rutan längs vägen som är ny
function seLangs(s: State, sl: Sallskap, fran: number, t: number, dt: number) {
  const vl = s.varld, v = varldMark(s), rutor = vagenRutor(s, sl), folk = resenarer(s, sl), pos = sl.pos ?? 0;
  if (!vl || !v || !rutor.length || !folk.length) return;
  const runt = (i: number, f: (p: VarldPlats) => void) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = i % v.w + dx, y = Math.floor(i / v.w) + dy; if (x >= 0 && y >= 0 && x < v.w && y < v.h) for (const p of varldPlatserPa(vl, x, y)) f(p); } };
  const sett = new Set<VarldPlats>();
  for (let j = Math.max(0, fran); j <= Math.min(pos, rutor.length - 1); j++) runt(rutor[j]!, p => { if (!(LANDMARKEN[p.k] as { hemlig?: true } | undefined)?.hemlig && p.k !== 'by') sett.add(p); });
  for (const p of sett) { for (const q of folk) larOrt(s, q, p.nr, O_KANT, 1, { t }); count(s, 'resa såg landmärke'); }
  // det hemliga: en chans per tid (inte per ruta), där sällskapet står
  const i = sl.ruta ?? rutor[pos];
  if (i === undefined) return;
  const chans = 1 - Math.exp(-RESA.hemligSe * basta(s, sl, 'jakt') / 20 * dt / DAY);
  runt(i, p => {
    if (!(LANDMARKEN[p.k] as { hemlig?: true } | undefined)?.hemlig || folk.every(q => (findL(q, 'ort', p.nr)?.v ?? -1) >= O_KANT) || rnd(s, 'resa') >= chans) return;
    for (const q of folk) { larOrt(s, q, p.nr, O_KANT, 1, { t }); if (p.k === 'gomma') FYNDSETT.gomma?.(s, q, p.nr, t); }
    dagbok(s, sl, 'fynd', `Fick syn på ${p.namn}, som inte syns för den som inte vet var den ligger.`, t); count(s, 'resa såg hemligt');
  });
}
// sällskapet är hemma: resenärerna kommer in vid kanten de gick ut från, och djuren med dem
export function hemkomst(s: State, sl: Sallskap, t: number) {
  const in_ = sl.ut?.kant ?? bynsMitt(s), b = sl.behov;
  // var och en tar med sig sällskapets mättnad, vätska och ork (steg 15.1.89). Orken på resan kommer av nattens sömn, så den är också sömnbehovet (steg 16.1.140)
  if (b) for (const p of resenarer(s, sl)) if (ute(p)) { p.hunger = b.matt; p.torst = b.vatska; p.rest = p.somn = b.ork; }
  for (const p of resenarer(s, sl)) if (ute(p)) { const borta = t - (p.ute ?? t); kommHem(s, p, in_.x, in_.y); tanke(p, 'komHem', t); upplev(s, p, 'resaBarn'); if (borta >= RYKTE.berestDygn * DAY) handelse(s, p, 'reste'); } // (steg 12.1.131)
  for (const d of s.tamdjur ?? []) if (sl.djur.includes(d.id) && d.ute !== undefined) { delete d.ute; d.x = in_.x; d.y = in_.y; }
  vagnHem(s, sl, in_.x, in_.y);
  delaHemma(s, sl);
  beskedet(s, sl); // den som dog på vägen: arvet delas nu (steg 11.5.18)
  if (sl.borta) vetBorta(s, living(s).filter(p => !p.gast), sl.mal); // nyheten att platsen är borta når byn (steg 12.1.146)
  sl.skede = 'hemma'; sl.t = t;
  count(s, 'resa hemma'); resSlut(s, sl, t, FOOD.reduce((a, k) => a + Math.floor(sl.pack[k] ?? 0), 0));
  redogorelse(s, sl, t);
  HEMKROK.f?.(s, sl, t); // den som förlorat något på vägen utlyser (steg 11.8.11, utlysa.ts)
}
export const HEMKROK: { f?: (s: State, sl: Sallskap, t: number) => void } = {};
// budbäraren (steg 11.8.13, utlysa.ts): vilket uppdrag p vill bära till byn rad och värdet, och vad som sker framme
export const BUDBARKROK: { f?: (s: State, p: Person, rad: number) => { id: number; varde: number } | undefined; fram?: (s: State, sl: Sallskap, r: VarldRad, t: number) => void } = {};

// sändebudet framme (steg 11.6.23): beskedet verkar hos byn, och ett vänligt bud lämnar det det bär (utom det som behövs för
// vägen och maten) som gåva, i hela saker i byns förråd; byns syn går upp efter gåvans värde
function budFram(s: State, sl: Sallskap, r: import('./radtal').VarldRad, t: number) {
  const vl = s.varld!;
  if (!sl.ton || vl.huvud === undefined) return;
  byHandelse(vl, sl.ton, vl.huvud, r.nr);
  let varde = 0;
  const gav: string[] = [];
  for (const sak of sl.ton === 'besked' ? Object.keys(sl.pack).sort() : []) {
    if (!saljbar(sak)) continue;
    const n = Math.floor(sl.pack[sak]!);
    if (n <= 0) continue;
    tappa(sl, sak, n); radTar(r, sak, n); varde += n * grundvarde(sak); gav.push(antal(n, sak));
  }
  if (varde > 0) byHandelse(vl, 'gava', vl.huvud, r.nr, gavaRel(varde) / BYREL.gava);
  const fran = sl.av === 'kyrkan' ? 'kyrkans' : 'byns';
  const text = `Bar ${fran} ${sl.ton === 'besked' ? 'vänliga' : 'ovänliga'} besked till ${r.namn}${gav.length ? ` och gav ${och(gav)}` : ''}.`;
  dagbok(s, sl, 'besked', text, t);
  kronikaBer(s, 'k_sandebudUt', sl.id, { fran, ton: sl.ton === 'besked' ? 'vänliga' : 'ovänliga', by: r.namn, gava: gav.length ? ` och gav ${och(gav)}` : '' });
  count(s, sl.ton === 'besked' ? 'sandebud ut vänligt' : 'sandebud ut ovänligt');
  sl.ton = undefined; // beskedet är framfört
}
// turnén framme (steg 11.8.18): ledaren uppträder eller tävlar, grannbyn tycker bättre om byn (BYHANDELSER.turne), minns hen en
// tid (VarldRad.turne) och ger en gåva i hela silver ur det den har, så mycket hen är värd (turneKraft)
function turneFram(s: State, sl: Sallskap, r: import('./radtal').VarldRad, t: number) {
  const vl = s.varld!, led = resenarer(s, sl).find(p => p.id === sl.ledare);
  if (!led || vl.huvud === undefined) return;
  byHandelse(vl, 'turne', vl.huvud, r.nr);
  r.turne = { id: led.id, namn: led.name, t };
  const n = Math.max(0, Math.min(Math.floor(r.tal.silver), Math.floor(RESA.turneGava * turneKraft(s, led) / Math.max(1e-9, grundvarde('silver')) + 1e-9)));
  if (n > 0) { radTar(r, 'silver', -n); sl.pack.silver = (sl.pack.silver ?? 0) + n; }
  const vad = led.skill.skaldskap / 20 >= (led.bedrift?.h === 'tavling' ? 1 : 0) ? 'uppträdde' : 'tävlade';
  const text = `${led.name} ${vad} i ${r.namn}${n > 0 ? ` och fick ${antal(n, 'silver')} i gåva` : ''}.`;
  dagbok(s, sl, 'turne', text, t);
  sl.turne = n;
  count(s, 'turne framme');
}
// ---------- besöket hos en rad (steg 11.5.8, Besöket hos en rad) ----------
// Sällskapet som kommer fram: platsen blir besökt för huvudbyns rad och för var och en av resenärerna. Är platsen en by med
// folk säljer sällskapet det det har med sig att byta (allt utom maten och det som behövs för vägen) mot byns silver, efter
// byns pris, och köper mat för vägen hem för silvret, aldrig mer än byns överskott. Byns tal ändras i hela saker: silvret,
// maten och rikedomen. Resenärerna möter byns folk, och byn minns dem som mött huvudbyn (de fasta personerna, rollen mott).
export function radBesok(s: State, sl: Sallskap, t: number) {
  const vl = s.varld, plats = slMal(s, sl);
  if (!vl || !plats) return;
  const folk = resenarer(s, sl);
  if (!varldPlatsNr(vl, sl.mal)) { // platsen är borta (steg 12.1.146): de ser det, glömmer den och berättar det hemma
    vetBorta(s, folk, sl.mal, t); sl.borta = 1;
    dagbok(s, sl, 'fram', `Kom fram till platsen där ${plats.namn} låg, men där fanns ingen längre.`, t);
    return;
  }
  for (const p of folk) larOrt(s, p, sl.mal, O_BESOKT, 1, { t });
  const r = plats.by !== undefined ? radNr(vl, plats.by) : undefined;
  dagbok(s, sl, 'fram', `Kom fram till ${plats.namn}.`, t);
  if (plats.by === undefined) for (const p of folk) tanke(p, 'sagStort', t); // ett landmärke (steg 12.1.131)
  if (sl.skal === 'uppdrag') uppdragFram(s, sl, t);
  if (sl.skal === 'hamta') dagbok(s, sl, 'fram', `Gick ner i gruvan och stannade där i ${spelTid(stannarFor(sl) * DAY)}.`, t);
  const ruin = ruinRad(vl, sl.mal);
  if (ruin) for (const p of folk) saFynd(s, vl, p, ruin, sl.mal, t); // de som sett ruinen minns det som finns kvar (steg 11.8.8)
  if (plats.k === 'gravhog') for (const p of folk) FYNDSETT.grav?.(s, p, sl.mal, t); // och gravgåvorna i högen (steg 11.13.28)
  if (plats.k === 'gomma') for (const p of folk) FYNDSETT.gomma?.(s, p, sl.mal, t); // och det som ligger i gömman (steg 12.1.9)
  if (plats.k === 'karavanrest') for (const p of folk) FYNDSETT.karavanrest?.(s, p, sl.mal, t); // och det rövarna lämnade (steg 15.1.75)
  if (!r || !BYSORTER[r.sort].folk || r.tal.folk <= 0) return;
  const k = r.syn;
  if (sl.skal === 'sandebud') budFram(s, sl, r, t);
  if (sl.skal === 'turne') turneFram(s, sl, r, t);
  if (sl.skal === 'budbarare') BUDBARKROK.fram?.(s, sl, r, t);
  // sälja: varorna mot byns silver
  let fick = 0, salda = 0;
  for (const sak of Object.keys(sl.pack).sort()) {
    if (!saljbar(sak)) continue;
    const per = grundvarde(sak) * radPaslag(s, r, sak);
    const m = Math.min(Math.floor(sl.pack[sak]!), Math.floor(r.tal.silver / per));
    if (m <= 0) continue;
    const pay = Math.floor(m * per);
    fick += pay; salda += m; tappa(sl, sak, m);
    radTar(r, sak, m); radTar(r, 'silver', -pay);
    radPrisAndras(s, r, sak, pay, -1);
  }
  if (fick) { sl.pack.silver = (sl.pack.silver ?? 0) + fick; dagbok(s, sl, 'handel', `Sålde ${saker(salda)} i ${r.namn} för ${antal(fick, 'silver')}.`, t); count(s, 'resa sålde', salda); }
  // köpa: det byn har brist på, om det fortfarande är billigare här än hemma, så mycket byn har och silvret räcker till (steg 11.6.11)
  let kopta = 0, gav = 0;
  for (const [sak, n] of sl.kop ?? []) {
    const g = gruppAv(sak), per = grundvarde(sak) * radPaslag(s, r, sak);
    if (!g || g === 'mat' || radPaslag(s, r, sak) >= byPaslag(s, sak)) continue;
    let m = Math.min(n, Math.floor(radHar(r, g) * RESA.matKvar / grundvarde(sak) + 1e-9), Math.floor((sl.pack.silver ?? 0) / per + 1e-9));
    while (m > 0 && Math.ceil(m * per - 1e-9) > (sl.pack.silver ?? 0)) m--;
    if (m <= 0) continue;
    const pay = Math.ceil(m * per - 1e-9);
    tappa(sl, 'silver', pay); sl.pack[sak] = (sl.pack[sak] ?? 0) + m;
    radTar(r, sak, -m); radTar(r, 'silver', pay);
    radPrisAndras(s, r, sak, pay, 1);
    kopta += m; gav += pay;
  }
  if (kopta) { dagbok(s, sl, 'handel', `Köpte ${saker(kopta)} i ${r.namn} för ${antal(gav, 'silver')} att ta hem.`, t); count(s, 'resa köpte hem', kopta); }
  // mat för vägen hem, mot silver och varor (steg 16.3.558)
  const v = varldMark(s), hem = slHem(s, sl), vd = v && hem ? vagDygn(s, plats.y * v.w + plats.x, hem.y * v.w + hem.x, fardsatt(sl)) : undefined;
  const led = folk.find(p => p.id === sl.ledare) ?? folk[0];
  const behov = vd ? Math.ceil(folk.length * matPerResenar() * (vd.dygn + stannarFor(sl)) * (led ? marginal(led) : RESA.margMitt) - 1e-9) : 0;
  sl.matKopt = undefined; sl.matFick = undefined; sl.bytNasta = t + RESA.matOmTim * HOUR; delete sl.vantaMat;
  bytTillSigMat(s, sl, r, behov - matiPack(sl), t);
  // mötet: byn minns resenärerna som mött huvudbyn, och inställningen blir lite bättre
  // (i en väckt by som är byggd blir de som besökarna verkligen pratat med fasta när byn somnar: nyaFasta i vacktfasta.ts, steg 16.3.357)
  const mott = r.fasta.filter(f => f.roll === 'mott').length;
  if (mott < RESA.mott && !s.vackta?.some(b => b.vackt === r.nr && b.vackI === undefined)) {
    const kon = rnd(s, 'resa') < 0.5 ? 'm' : 'k';
    r.fasta.push({ namn: makeName(s, kon, 'resa'), kon, fodd: Math.round(t - (18 + rnd(s, 'resa') * 30) * DAY), roll: 'mott' });
  }
  if (k) k.inst = Math.min(100, k.inst + RESA.besokInst);
  for (const g of motkrok) g(s, r.nr, folk);
  dagbok(s, sl, 'mote', `Mötte folket i ${r.namn}.`, t); count(s, 'resa besök');
}

// det som händer när resenärerna möter folket i grannbyn (foretagsrykte.ts)
export const motkrok: ((s: State, nr: number, folk: Person[]) => void)[] = [];

// ---------- hemkomsten och andelarna (steg 11.5.9, Andelarna i tal) ----------
// Hemma går det som finns kvar av insatserna tillbaka till sina ägare (av en sak som flera satsat delat efter hur mycket var och
// en satsade, i hela saker), och ett djur som lever går tillbaka; ett djur som dött ersätts inte. Varje delägare får en fordran:
// värdet av det hen satsade som gått åt, plus hens del av vinsten (bytets värde minus det som gått åt). Andelarna är en per
// resenär och en per RESA.andelVarde i värde för varje insats. Bytet (det som är kvar i packningen) delas i hela saker, den mest
// värda först till den som har störst fordran kvar.
export type Agare = number | 'by';
export interface Andelar { tillbaka: [Agare, string, number][]; byte: [Agare, string, number][]; gatt: number; varde: number; vinst: number; fordran: [Agare, number][]; andelar: [Agare, number][] }
export function delaAndelar(insatser: Insats[], resenarer: number[], kvar: Record<string, number>, djurLever: (id: number) => boolean, varde: (k: string) => number = grundvarde, tingKvar: (id: number) => boolean = () => true): Andelar {
  const pack: Record<string, number> = {};
  for (const k in kvar) { const n = Math.floor(kvar[k]! + 1e-9); if (n > 0) pack[k] = n; }
  const tillbaka: [Agare, string, number][] = [], gattPer = new Map<Agare, number>(), andel = new Map<Agare, number>();
  const lagg = <K>(m: Map<K, number>, k: K, v: number) => m.set(k, (m.get(k) ?? 0) + v);
  for (const id of resenarer) lagg(andel, id as Agare, 1);
  for (const x of insatser) { const a = Math.floor(x.varde / RESA.andelVarde); if (a > 0) lagg(andel, x.agare, a); }
  // djuren: det levande går tillbaka, det döda ersätts inte
  for (const x of insatser) if (x.djur !== undefined && djurLever(x.djur)) tillbaka.push([x.agare, x.sak, 1]);
  // vagnen (steg 12.1.10): den som kom hem står i byn igen, och den som blev kvar på vägen har gått åt
  for (const x of insatser) if (x.ting !== undefined && !tingKvar(x.ting)) lagg(gattPer, x.agare, x.varde);
  // sakerna: det som är kvar av varje sak delas efter insatserna, i hela saker (störst rest först)
  const saker = [...new Set(insatser.filter(x => x.djur === undefined && x.ting === undefined).map(x => x.sak))].sort();
  for (const sak of saker) {
    const ins = insatser.filter(x => x.djur === undefined && x.ting === undefined && x.sak === sak), N = ins.reduce((a, x) => a + x.n, 0), har = Math.min(pack[sak] ?? 0, N);
    const del = ins.map(x => ({ x, n: Math.floor(har * x.n / N), rest: har * x.n / N - Math.floor(har * x.n / N) }));
    let over = har - del.reduce((a, d) => a + d.n, 0);
    for (const d of [...del].sort((a, b) => b.rest - a.rest)) { if (over <= 0) break; d.n++; over--; }
    for (const d of del) {
      if (d.n > 0) tillbaka.push([d.x.agare, sak, d.n]);
      lagg(gattPer, d.x.agare, (d.x.n - d.n) * d.x.varde / d.x.n);
    }
    pack[sak] = (pack[sak] ?? 0) - har; if (pack[sak]! <= 0) delete pack[sak];
  }
  const gatt = [...gattPer.values()].reduce((a, v) => a + v, 0);
  const vardeByte = Object.entries(pack).reduce((a, [k, n]) => a + n * varde(k), 0), vinst = vardeByte - gatt;
  const summa = [...andel.values()].reduce((a, v) => a + v, 0);
  const fordran = new Map<Agare, number>();
  for (const a of new Set<Agare>([...gattPer.keys(), ...andel.keys()])) fordran.set(a, (gattPer.get(a) ?? 0) + (summa ? vinst * (andel.get(a) ?? 0) / summa : 0));
  // bytet: den mest värda saken först till den som har störst fordran kvar
  const kvarF = new Map(fordran), byte = new Map<string, number>();
  const ordning = [...fordran.keys()];
  for (const k of Object.keys(pack).sort((a, b) => varde(b) - varde(a) || (a < b ? -1 : 1))) {
    for (let n = 0; n < pack[k]!; n++) {
      let bast = ordning[0]!;
      for (const a of ordning) if ((kvarF.get(a) ?? 0) > (kvarF.get(bast) ?? 0) + 1e-9) bast = a;
      if (bast === undefined) break;
      kvarF.set(bast, (kvarF.get(bast) ?? 0) - varde(k));
      const nyckel = JSON.stringify([bast, k]); byte.set(nyckel, (byte.get(nyckel) ?? 0) + 1);
    }
  }
  const r2 = (x: number) => Math.round(x * 100) / 100;
  return {
    tillbaka, byte: [...byte].map(([k, n]) => { const [a, sak] = JSON.parse(k) as [Agare, string]; return [a, sak, n] as [Agare, string, number]; }),
    gatt: r2(gatt), varde: r2(vardeByte), vinst: r2(vinst), fordran: [...fordran].map(([a, v]) => [a, r2(v)] as [Agare, number]), andelar: [...andel],
  };
}
// hemma: insatserna tillbaka och bytet delat, i förrådet hos ägarna (byns det som är byns, och den döda ägarens går till byn)
function delaHemma(s: State, sl: Sallskap) {
  const lever = (id: number) => (s.tamdjur ?? []).some(d => d.id === id && d.dog === undefined);
  const a = delaAndelar(sl.insatser, sl.medl, sl.pack, lever, grundvarde, id => tingOf(s).some(g => g.id === id));
  const agareI = (x: Agare) => { if (x === 'by') return undefined; const p = s.people.find(q => q.id === x); return p && alive(p) ? x : undefined; };
  const djurArt = new Set(sl.insatser.filter(x => x.djur !== undefined).map(x => x.sak)); // djuret går själv hem (hemkomst)
  for (const [ag, sak, n] of a.tillbaka) if (!djurArt.has(sak)) urPackningen(s, sl, sak, n, agareI(ag));
  for (const [ag, sak, n] of a.byte) urPackningen(s, sl, sak, n, agareI(ag));
  sl.pack = {}; sl.redskap = undefined; sl.delning = a;
  count(s, 'resa bytets värde', Math.round(a.varde));
  if (sl.skal === 'hamta') count(s, 'silver hämtat', a.byte.reduce((x, [, sak, n]) => x + (sak === 'silver' ? n : 0), 0)); // silvret ur gruvan (steg 11.10.1)
  const iSilver = (v: number) => v / grundvarde('silver') < 0.5 ? 'nästan inget silver' : antal(v / grundvarde('silver'), 'silver');
  dagbok(s, sl, 'hem', `Väl hemma räknade sällskapet efter: bytet var värt ${iSilver(a.varde)}, och det som gått åt var värt ${iSilver(a.gatt)}.`); // en berättande mening, inte ett formulär (steg 15.1.119)
}

// ---------- att samla till en resa (steg 11.5.10, Flera samhällen: Sällskapet) ----------
// Raden samla till resa i ARBETEN (Förbättra, val.ts) väger resan mot byns andra arbeten. Personen väljer det mål hen tror mest
// om: en by med folk där de varor byn har över sina förrådsmål tros betala bättre än hemma (handel), eller en plats hen bara
// hört rykten om (se). Värdet är vinsten byn tror på (det trodda priset hos byns klan minus handelspriset hemma, ett okänt pris
// räknas som 1) eller nyfikenheten, delat med dygnen borta och resenärerna, gånger lusten (nyfikenhet och mod, färdigheten
// Handel på en handelsresa), gånger hur väl förråden hemma räcker resan ut (bristen hemma), och ledens fara drar ner det för
// den försiktiga. Dygnen och faran är den sparade vägens, annars fågelvägens (dygnen gånger omvag).
// Det som fattas av mat och vatten dras av (personNod, steg 16.3.557): det räknas längs den väg resan skulle gå.
const ingenDod = (s: State, a: number | 'by') => { if (a === 'by') return undefined; const p = s.people.find(q => q.id === a); return p && alive(p) ? a : undefined; }; // den dödes del går till byn
// resan ställs in: den som kör ställer vagnen där hen står (eller vid kanten, om den redan var ute), och den bärs till förrådet
function vagnTillbaka(s: State, sl: Sallskap) {
  const dr = sl.drag, kor = dr && s.people.find(q => q.id === dr.p);
  if (dr?.ting && sl.ut) vagnHem(s, sl, sl.ut.kant.x, sl.ut.kant.y);
  else if (dr && kor?.task?.ting?.includes(dr.g)) {
    kor.task.ting = kor.task.ting.filter(id => id !== dr.g);
    const g = tingOf(s).find(q => q.id === dr.g);
    if (g) { g.lass = undefined; g.djur = undefined; stallTing(s, g, kor.x, kor.y); }
  }
}
export function stallIn(s: State, sl: Sallskap) {
  const vl = s.varld;
  // det som packats går tillbaka till ägarna (steg 12.1.8): ingen resa ställs in med packningen kvar på samlingsplatsen
  // (det läggs på samlingsplatsen, där det bärs in som annat som ligger på marken)
  vagnTillbaka(s, sl);
  for (const x of sl.insatser) if (x.djur === undefined && x.ting === undefined && (sl.pack[x.sak] ?? 0) >= 1) {
    const n = Math.min(x.n, Math.floor(sl.pack[x.sak]! + 1e-9)), o = ingenDod(s, x.agare);
    urPackningen(s, sl, x.sak, n, o, sl.ut?.samla);
    tappa(sl, x.sak, n);
  }
  if (vl?.sallskap) vl.sallskap = vl.sallskap.filter(x => x !== sl);
  for (const id of sl.medl) { const q = s.people.find(x => x.id === id); if (q?.task?.act === 'resa' && q.task.ref === sl.id) q.task.until = s.now; }
  count(s, 'resa inställd');
}
// det byn har över sitt förrådsmål och personen kan få att ta med på en resa (getable, steg 16.3.497)
const overFor = (s: State, p: Person, k: keyof typeof MATERIALMAL) => Math.min(amountOf(s, k) - villHaAv(s, k), getable(s, p, k));
// varorna byn har över sina förrådsmål (overFor) som tros betala bättre i klanens by, så mycket en resenär bär, mest vinst per vikt först
// (sälja), och det byn har brist på som personen tror är billigare där än hemma, efter ett prisminne (köpa, steg 11.6.11): för silvret byn har och det
// försäljningen tros ge, så mycket sällskapet bär hem, mest vinst per vikt först. Silvret till köpen tas med bland varorna.
export function resaVaror(s: State, p: Person, klan: number | undefined): { varor: [string, number][]; vinst: number; kop: [string, number][] } {
  const bar = barResenar(s, p), varor: [string, number][] = [];
  let vikt = 0, vinst = 0;
  const rad = (Object.keys(MATERIALMAL) as (keyof typeof MATERIALMAL)[]).filter(saljbar)
    .map(k => ({ k, d: grundvarde(k) * ((klan === undefined ? 1 : trorPris(p, klan, k)) - handelsPris(s, k)), n: Math.floor(overFor(s, p, k) + 1e-9) }))
    .filter(x => x.d > 1e-9 && x.n > 0).sort((a, b) => b.d / viktOf(b.k) - a.d / viktOf(a.k) || (a.k < b.k ? -1 : 1));
  for (const x of rad) {
    const m = Math.min(x.n, Math.floor((bar - vikt) / Math.max(1e-9, viktOf(x.k)) + 1e-9));
    if (m <= 0) continue;
    varor.push([x.k, m]); vikt += m * viktOf(x.k); vinst += m * x.d;
  }
  // köpa: det byn har under sina förrådsmål, där klanens pris tros vara lägre än byns eget
  const kop: [string, number][] = [];
  if (klan === undefined) return { varor, vinst, kop };
  const harSilver = Math.floor(getable(s, p, 'silver') + 1e-9);
  let budget = harSilver + varor.reduce((a, [k, n]) => a + Math.floor(n * grundvarde(k) * trorPris(p, klan, k)), 0), hemVikt = 0, kostar = 0;
  const brist = (Object.keys(MATERIALMAL) as (keyof typeof MATERIALMAL)[]).filter(saljbar)
    .map(k => ({ k, per: grundvarde(k) * trorPris(p, klan, k), d: grundvarde(k) * (byPaslag(s, k) - trorPris(p, klan, k)), n: Math.ceil(villHaAv(s, k) - amountOf(s, k) - 1e-9) }))
    .filter(x => x.d > 1e-9 && x.n > 0 && kannerPris(p, klan, x.k)).sort((a, b) => b.d / viktOf(b.k) - a.d / viktOf(a.k) || (a.k < b.k ? -1 : 1));
  for (const x of brist) {
    const m = Math.min(x.n, Math.floor(budget / Math.max(1e-9, x.per) + 1e-9), Math.floor((bar - hemVikt) / Math.max(1e-9, viktOf(x.k)) + 1e-9));
    if (m <= 0) continue;
    kop.push([x.k, m]); hemVikt += m * viktOf(x.k); vinst += m * x.d;
    const pay = Math.ceil(m * x.per - 1e-9); budget -= pay; kostar += pay;
  }
  const silver = Math.min(harSilver, kostar);
  if (silver > 0) varor.push(['silver', silver]);
  return { varor, vinst, kop };
}
// dygnen dit som personen räknar dem: den sparade vägens, annars fågelvägen
function dygnDit(s: State, fran: { x: number; y: number }, till: { x: number; y: number }) {
  const vl = s.varld!, v = varldMark(s)!, a = fran.y * v.w + fran.x, b = till.y * v.w + till.x;
  const sparad = sparadVag(vl, 'fots', a, b);
  return (sparad ? sparad.kostnad : Math.hypot(till.x - fran.x, till.y - fran.y) * RESA.omvag) / VARLD.gangPerDygn;
}
// rutorna dit som personen räknar dem: den sparade vägens, annars fågelvägens
function rutorDit(s: State, fran: { x: number; y: number }, till: { x: number; y: number }) {
  const vl = s.varld!, v = varldMark(s)!, sparad = sparadVag(vl, 'fots', fran.y * v.w + fran.x, till.y * v.w + till.x);
  if (sparad) return vagRutor(sparad, v.w);
  const dx = till.x - fran.x, dy = till.y - fran.y, n = Math.max(1, Math.abs(dx), Math.abs(dy));
  return Array.from({ length: n + 1 }, (_, j) => Math.round(fran.y + dy * j / n) * v.w + Math.round(fran.x + dx * j / n));
}
// ledens fara per dygn på vägen från hemmet till en plats (steg 16.3.266, Lederna i tal): risken för vägens händelser som kan skada
// en resenär (skadar i VAGHANDELSER), räknad på vägens rutor (vagForlustLangs): högre på obanad mark och nära ett rövarläger.
// Den räknas en gång i timmen per plats och är densamma för alla som väger resan
const ledFaraMinne = fragMinne<{ h: number; m: Map<number, number> }>();
TIMMINNEN.ledFara = { ut: s => { const e = ledFaraMinne.get(s); return e && { h: e.h, m: [...e.m] }; }, in: (s, v) => { const o = v as { h: number; m: [number, number][] }; ledFaraMinne.set(s, { h: o.h, m: new Map(o.m) }); } };
function ledFara(s: State, hem: VarldPlats, mal: VarldPlats) {
  const h = Math.floor(s.now / (RESA.poangTim * HOUR));
  let e = ledFaraMinne.get(s);
  if (e?.h !== h) ledFaraMinne.set(s, e = { h, m: new Map() });
  let f = e.m.get(mal.nr);
  if (f === undefined) e.m.set(mal.nr, f = vagForlustLangs(s, rutorDit(s, hem, mal), 1).fara);
  return f;
}
// vägen dit som resan skulle gå (steg 16.3.557), rutorna och kostnaden: den sparade, annars den vägvalet ger, som inte sparas i världen
// (bara den som går sparas). Vattnet och maten för vägen räknas längs den, eftersom vägvalet följer vattnet där fågelvägen går torrskodd
const resVag = (s: State, hem: VarldPlats, mal: VarldPlats) => { const v = varldMark(s)!; return vagFraga(s, hem.y * v.w + hem.x, mal.y * v.w + mal.x, 'fots'); };
function vagFraga(s: State, a: number, b: number, fs: Fardsatt): { rutor: readonly number[]; kostnad: number } | undefined {
  const vl = s.varld!, v = varldMark(s)!, sparad = sparadVag(vl, fs, a, b);
  return sparad ? { rutor: vagRutor(sparad, v.w), kostnad: sparad.kostnad } : billigasteVag(vl, v, a, b, fs);
}
export interface ResPlan { mal: number; namn: string; skal: ResmalId; uppdrag?: number; varde: number; dygn: number; fara: number; sc: number; varor: [string, number][]; kop?: [string, number][] }
// resans poäng för varje plats räknas en gång per RESA.poangTim timmar och person (steg 12.1.11): målen med poängen utan byns
// förråd, som bara är en faktor. En resenär väljer alltså på poäng som kan vara en timme gammal (sex minuter i verkligheten)
interface ResMal extends Omit<ResPlan, 'sc'> { bas: number; d: number } // d: dygnen utan avrundning
const resMalMinne = fragMinne<Map<number, { h: number; l: ResMal[] }>>();
TIMMINNEN.resMal = { ut: s => { const m = resMalMinne.get(s); return m?.size ? [...m] : undefined; }, in: (s, v) => { resMalMinne.set(s, new Map(v as [number, { h: number; l: ResMal[] }][])); } }; // (steg 12.1.248)
// den resa personen helst skulle samla till och dess poäng (utan bruset); fd och wd är dygnen byns mat och ved räcker
export function resaPlan(s: State, p: Person, fd: number, wd: number): ResPlan | undefined {
  const vl = s.varld, v = varldMark(s), hem = vl?.huvud !== undefined ? byPlats(vl, vl.huvud) : undefined;
  if (!vl || !v || !hem || p.gast || ute(p) || !bynsSallskap(s) || sallskapFor(s, p.id)) return undefined;
  let m = resMalMinne.get(s);
  if (!m) resMalMinne.set(s, m = new Map());
  const h = Math.floor(s.now / (RESA.poangTim * HOUR));
  let e = m.get(p.id);
  if (e?.h !== h) m.set(p.id, e = { h, l: resMal(s, p, vl, hem) });
  let bast: ResPlan | undefined;
  for (const x of e.l) {
    if (x.skal === 'sandebud' && !vl.bud) continue; // budet har redan gått med någon annan under timmen
    const sc = x.bas * clamp(Math.min(fd, wd) / x.d, 0, 1);
    if (sc > 0 && (!bast || sc > bast.sc)) { const { bas: _b, d: _d, ...r } = x; bast = { ...r, sc }; }
  }
  return bast;
}
// det som fattas av mat och vatten för en resa som p väger (sallskapLager, steg 16.3.557): p och de som troligen följer med
// (troligaFolj) räknas som sällskapet de skulle bli, med maten, vattnet, kärlen och bärförmågan de har tillsammans, längs den väg de
// skulle gå (resVag). Minnet gäller medan p väger sina mål: vilka som vill, och det varje sällskap kan få
interface PersonNod { vill?: { q: Person; v: number }[]; far: Map<string, (k: string) => number> }
function personNod(s: State, p: Person, pn: PersonNod, hem: VarldPlats, mal: VarldPlats, r: { skal: ResmalId; nere?: number; hjalp?: 1; uppdrag?: number; varde: number; dygn: number; krav: number }) {
  const vag = resVag(s, hem, mal);
  if (!vag) return undefined; // ingen väg dit
  const { rutor } = vag, vatten = rutor.map(i => rutaVid(s, i).vatten);
  const vb: VagBas = { hem: [...rutor].reverse(), vatten, hemVatten: [...vatten].reverse(), mal: vatten[vatten.length - 1]! };
  const vill = r.uppdrag === undefined ? pn.vill ??= foljVilja(s, p) : foljVilja(s, p, r.uppdrag), medl = [p.id, ...troligaFolj(s, p, vill, r)];
  const sl: Sallskap = { id: -1, by: hem.by!, ledare: p.id, medl, djur: [], fordon: [], mal: mal.nr, skal: r.skal, nere: r.nere, hjalp: r.hjalp, skede: 'samlas', borjan: s.now, t: s.now, pack: {}, insatser: [], dagbok: [] };
  const nyckel = medl.join();
  let far = pn.far.get(nyckel);
  if (!far) { const f = sallskapFar(s, sl), m = new Map<string, number>(); pn.far.set(nyckel, far = k => { let n = m.get(k); if (n === undefined) m.set(k, n = f(k)); return n; }); }
  const lager = sallskapLager(s, sl, undefined, far, { rutor, dygn: vag.kostnad / VARLD.gangPerDygn, utanBete: 0, vb });
  return lager && { ...lager, far };
}
function resMal(s: State, p: Person, vl: Varlden, hem: VarldPlats): ResMal[] {
  const ut: ResMal[] = [];
  const pn: PersonNod = { far: new Map() };
  const ny = stat(p, 'nyfikenhet', s.now), mod = stat(p, 'mod', s.now), utfar = Math.max(0, 1 + pabud(s, 'utfarder') * PAB.utfarMax); // påbudet Utfärder (steg 11.8.15)
  for (const q of [...vl.platser ?? [], ...vl.minnesplatser ?? []]) { // och platserna byn tror finns (steg 12.1.146)
    if (q.nr === hem.nr) continue;
    const niva = kannerOrt(s, p, q.nr);
    if (niva === undefined) continue;
    const r = q.by !== undefined ? radNr(vl, q.by) : undefined;
    let skal: ResmalId | undefined, varde = 0, varor: [string, number][] = [], kop: [string, number][] = [];
    if (q.k === 'by' && r && vl.bud?.mot === r.nr && BYSORTER[r.sort].folk && r.tal.folk > 0) { // sändebudet (steg 11.6.23): äran gånger lämpligheten
      skal = 'sandebud'; varde = RESA.bud * budLamplig(s, p, r.syn?.id); varor = vl.bud.ton === 'besked' ? budGava(s, p) : [];
    }
    if (!skal && q.k === 'by' && r && BYSORTER[r.sort].folk && r.tal.folk > 0) {
      const h = resaVaror(s, p, r.nr);
      if (h.vinst > 0) { skal = 'handel'; varde = h.vinst * (1 + p.skill.handel / 20); varor = h.varor; kop = h.kop; }
    }
    // turnén (steg 11.8.18): till en grannby som tycker om byn, för den som är skicklig och känd; gåvan väger som handelns vinst
    if (skal !== 'sandebud' && q.k === 'by' && r && BYSORTER[r.sort].folk && r.tal.folk > 0 && (r.syn?.inst ?? -100) >= RESA.turneVan) {
      const g = RESA.turneGava * turneKraft(s, p);
      if (g > varde) { skal = 'turne'; varde = g; varor = []; kop = []; }
    }
    // besöket hos släkten och de nära vännerna (steg 16.3.268): relationen till dem som bor där
    if (skal !== 'sandebud' && q.k === 'by' && r?.syn && BYSORTER[r.sort].folk && r.tal.folk > 0) {
      const g = RESA.slaktVarde * slaktRel(s, p, r.syn);
      if (g > varde) { skal = 'slakt'; varde = g; varor = []; kop = []; }
    }
    // ett uppdrag personen tror på (steg 11.8.4): den trodda belöningen gånger tilltron, mot samma kostnad och risk som annat
    let uid: number | undefined;
    // budbäraren (steg 11.8.13): ett uppdrag som p:s hushåll eller styre utlyst, till en grannby som inte vet om det
    const bud = skal !== 'sandebud' && q.k === 'by' && r && BYSORTER[r.sort].folk && r.tal.folk > 0 ? BUDBARKROK.f?.(s, p, r.nr) : undefined;
    if (bud && (!skal || bud.varde > varde)) { skal = 'budbarare'; varde = bud.varde; uid = bud.id; varor = []; kop = []; }
    const upp = skal !== 'sandebud' && ((RESMAL.uppdrag.mal as readonly string[]).includes(q.k) || vilseVid(p, q.nr)) ? uppdragVid(s, p, q.nr) : undefined; // en vilsegång längs vägen till vilket mål som helst (steg 11.8.6)
    if (upp && (!skal || upp.varde > varde)) { skal = 'uppdrag'; varde = upp.varde; uid = upp.id; varor = []; kop = []; }
    // silvergruvan (steg 11.10.1): silvret personen väntar sig bära hem efter den bästa tiden nere, mindre för ett rykte
    let nere: number | undefined;
    if (!skal && (RESMAL.hamta.mal as readonly string[]).includes(q.k)) {
      const g = silverPlan(1, barResenar(s, p), dygnDit(s, hem, q), marginal(p), silverMatKg(s, 1, dygnDit(s, hem, q), marginal(p), k => getable(s, p, k)), q.k);
      if (g) { skal = 'hamta'; nere = g.nere; varde = g.silver * grundvarde(GRUVSAK[q.k]?.sak ?? 'silver') * (niva === O_RYKTE ? SILVER.rykte : 1); }
    }
    if (!skal && niva === O_RYKTE && (RESMAL.se.mal as readonly string[]).includes(q.k)) { skal = 'se'; varde = RESA.seVarde * ny / 10; }
    if (!skal) continue;
    const vagen = 2 * dygnDit(s, hem, q), dygn = Math.max(RESA.minDygn, vagen + (nere ?? RESMAL[skal].stannar));
    // faran gäller dygnen på vägen: framme händer inget av vägens händelser
    const fara = 1 - Math.exp(-ledFara(s, hem, q) * vagen), forsiktig = clamp((20 - mod) / 10, 0, 2);
    const lust = (ny + mod) / 20, dygnR = Math.round(dygn * 100) / 100;
    const netto = varde - hemmaForlust(s, p, dygn);
    if (netto <= 0) continue;
    // det som fattas av mat och vatten är en kostnad, med risken att dö, som när maten tar slut och när letandet vägs (steg 15.1.93 och
    // 16.3.557)
    const hjalp = uid !== undefined && skal === 'uppdrag' ? uppdragNr(vl, uid) : undefined;
    const fattas = personNod(s, p, pn, hem, q, { skal, nere, ...hjalp && uppdragDef(hjalp.k).gor === 'hjalpa' ? { hjalp: 1 as const } : {}, uppdrag: uid, varde, dygn, krav: RESA.kraftPerFara * fara });
    if (!fattas) continue;
    const { nod, n, matSaknas, karl, karlHjalper, far } = fattas;
    const bas = RESA.vikt * utfar * (netto - nod.kost) / dygn * lust * Math.max(0, 1 - fara * forsiktig);
    // det som saknas är byns behov av mat som håller (steg 15.1.94), vägt efter vad resan är värd: helt när resan bär maten den
    // saknar, inget när den ändå inte skulle bli av. Bara den som väljer väger resan: en fråga om den ger byn inget behov (visning i typer.ts)
    if (!visning.pa && matSaknas > 0) {
      const b = s.resMatBehov = (s.resMatBehov ?? []).filter(([t]) => t > s.now - DAY), m = matSaknas * Math.min(1, netto / Math.max(1e-9, matSaknas / matPerResenar() / n * RESA.hungerKost)), sist = b[b.length - 1];
      const samma = !!sist && sist[0] > s.now - HOUR;
      if (!samma || sist[1] < m) { if (samma) sist[1] = m; else b.push([s.now, m]); fragaAndrad(s); } // en rad i timmen: det största, och valet som pågår frågar om
    }
    if (!visning.pa && karlHjalper()) karlBehovs(s, karl, far, netto / dygn, netto); // och av behållare för vattnet (steg 16.3.557)
    if (bas > 0) ut.push({ mal: q.nr, namn: q.namn, skal, varde: Math.round(varde * 10) / 10, dygn: dygnR, fara: Math.round(fara * 1000) / 1000, varor, kop, ...(uid !== undefined ? { uppdrag: uid } : {}), bas, d: dygn });
  }
  return ut;
}
// hur lämplig p är att bära byns besked (1 för en medelmåttig): karismen, Handel och släkt i byn (den hen kommer ifrån)
export const budLamplig = (s: State, p: Person, klan: number | undefined) => stat(p, 'karisma', s.now) / 10 * (1 + p.skill.handel / 20) * (klan !== undefined && p.fran === klan ? 1 + RESA.budSlakt : 1);
// turnén (steg 11.8.18): hur skicklig p är som skald eller i sporten (skaldskapen, eller den senaste bedriften en vunnen tävling)
// gånger hur mycket byn talar om hen (ryktbarheten per bybo), 0 till 1. Gåvan grannbyn ger är RESA.turneGava gånger det
export function turneKraft(s: State, p: Person) {
  const konst = Math.max(p.skill.skaldskap / 20, p.bedrift?.h === 'tavling' ? 1 : 0), folk = living(s).length;
  return clamp(konst, 0, 1) * clamp(ryktbarhet(s, p.id).r / Math.max(1, folk), 0, 1);
}
// gåvan med ett vänligt bud: det byn har mest över (över förrådsmålen) och budbäraren kan få, störst värde först, tills den är värd RESA.budGava
export function budGava(s: State, p: Person): [string, number][] {
  const over = (Object.keys(MATERIALMAL) as (keyof typeof MATERIALMAL)[]).filter(saljbar)
    .map(k => ({ k, n: Math.floor(overFor(s, p, k) + 1e-9) })).filter(x => x.n > 0).sort((a, b) => b.n * grundvarde(b.k) - a.n * grundvarde(a.k) || (a.k < b.k ? -1 : 1));
  const ut: [string, number][] = [];
  let v = 0;
  for (const x of over) {
    const n = Math.min(x.n, Math.floor((RESA.budGava - v) / grundvarde(x.k) + 1e-9));
    if (n > 0) { ut.push([x.k, n]); v += n * grundvarde(x.k); }
  }
  return ut;
}
// det p förlorar hemma medan hen är borta: de egna grödorna som vissnar under torkan innan hen är tillbaka och kan vattna (steg
// 3.8.2), i värdet av skörden. Det vägs mot resans värde, för ledaren och för den som väljer att följa med
export function hemmaForlust(s: State, p: Person, dygn: number) {
  if (!s.sjoTorr?.pa) return 0;
  let v = 0;
  for (const f of s.falt ?? []) {
    if (f.agare !== p.id) continue;
    for (const x of rutorAv(f)) if (x.st === 'vaxer' && x.g && (x.fu ?? 1) * TORKA.fuktTim * HOUR < dygn * DAY) v += GRODOR[x.g].perRuta * grundvarde(GRODOR[x.g].sak); // rutan torkar ut innan hen är tillbaka (steg 12.1.79)
  }
  return v;
}
// ledaren samlar: ett nytt sällskap med målet, varorna och samlingsplatsen
export function samlaResa(s: State, p: Person, r: ResPlan): Sallskap | undefined {
  const sl = nyttSallskap(s, p, r.mal, r.skal);
  if (!sl) return undefined;
  sl.varor = r.varor.map(([k, n]) => [k, n]); sl.varde = r.varde;
  const vl = s.varld!;
  if (r.skal === 'sandebud' && vl.bud) { sl.ton = vl.bud.ton; sl.av = vl.bud.av; vl.bud = undefined; } // budet är sänt
  if (r.kop?.length) sl.kop = r.kop.map(([k, n]) => [k, n]);
  if (r.uppdrag !== undefined) { sl.uppdrag = r.uppdrag; const u = uppdragNr(vl, r.uppdrag); if (u && uppdragDef(u.k).gor === 'hjalpa') sl.hjalp = 1; }
  sl.ut = utgang(s, sl);
  if (!sl.ut) { stallIn(s, sl); return undefined; }
  dagbok(s, sl, 'samlas', `${p.name} samlar till en resa till ${r.namn}.`);
  count(s, 'resa samlas');
  kallelse(s, sl, r);
  return sl;
}

// ---------- kallelsen (steg 11.5.11, Flera samhällen: Sällskapet) ----------
// När ledaren samlar kallar hen, som vid björnjakten: varje vuxen som kan gå väger att följa med efter modet, tycket om ledaren,
// nyfikenheten och sin egen del av resans väntade värde, som späds för varje ny resenär, minus det som fattas av mat och vatten för dem
// alla när hen är med (sallskapNod). Ledaren tar de villigaste tills
// kraften räcker mot ledens fara (RESA.kraftPerFara gånger faran) och bärförmågan räcker till packningen; fler än så späder bara
// andelarna. Resenärerna går till samlingsplatsen. När alla är där packar sällskapet; har det inte kommit ihop inom en timme
// (RESA.samlaSek) går ledaren med dem som kommit, om kraften räcker, och annars ställs resan in.
export const resKraft = (s: State, p: Person) => (stat(p, 'styrka', s.now) + stat(p, 'mod', s.now)) / 20;
export const sallskapKraft = (s: State, sl: Sallskap) => resenarer(s, sl).reduce((a, p) => a + resKraft(s, p), 0);
// de som ledaren kan kalla och hur gärna de vill följa med, utan slumpen, den villigaste först (kravPassar: det uppdraget kräver)
// (den som håller vakt i natt är upptagen tills morgonen, som vid larmet, rovare.ts)
// (tycket läses utan att en ny relation skapas: den som bara väger resan ändrar inget i byn)
const tycker = (s: State, a: Person, b: Person) => s.rels[relKey(a.id, b.id)]?.op ?? (isKin(a, b) ? REL.slakt : 0);
type Villig = { q: Person; v: number };
const villigast = (a: Villig, b: Villig) => b.v - a.v || a.q.id - b.q.id;
const foljVilja = (s: State, led: Person, uppdrag?: number): Villig[] => living(s).filter(q => q !== led && !q.gast && ageOf(q, s.now) >= ALDER.vuxen && kanGa(q) && !isSick(q, s.now) && !ute(q) && !sallskapFor(s, q.id) && q.task?.act !== 'vakt')
  .map(q => ({ q, v: RESA.foljMod * (stat(q, 'mod', s.now) - 10) / 10 + RESA.foljTycke * tycker(s, q, led) / 100 + RESA.foljNyfiken * (stat(q, 'nyfikenhet', s.now) - 10) / 10 + (uppdrag !== undefined ? kravPassar(s, led, uppdrag, q) : 0) })).sort(villigast);
// vill hen följa med som en till i ett sällskap på n, när det som fattas kostar var och en kost?
const foljer = (s: State, x: Villig, r: { varde: number; dygn: number }, n: number, kost = 0) => x.v + RESA.foljVinst * (r.varde / (n + 1) - kost - hemmaForlust(s, x.q, r.dygn)) / r.dygn > RESA.folj;
// de som troligen följer med led på en resa: de villigaste, tills kraften räcker mot ledens fara (krav), som i kallelsen
function troligaFolj(s: State, led: Person, vill: Villig[], r: { varde: number; dygn: number; krav: number }) {
  const med: number[] = [];
  let kraft = resKraft(s, led);
  for (const x of vill) { if (kraft >= r.krav) break; if (foljer(s, x, r, med.length + 1)) { med.push(x.q.id); kraft += resKraft(s, x.q); } }
  return med;
}
export function kallelse(s: State, sl: Sallskap, r: ResPlan) {
  const led = s.people.find(p => p.id === sl.ledare);
  if (!led) return;
  sl.krav = Math.round(RESA.kraftPerFara * r.fara * 100) / 100;
  const vilja = foljVilja(s, led, sl.uppdrag).sort((a, b) => a.q.id - b.q.id).map(x => ({ ...x, v: x.v + RESA.foljSlump * (rnd(s, 'resa', x.q) - 0.5) })).sort(villigast);
  for (const x of vilja) {
    const pb = packbehov(s, sl);
    if (sallskapKraft(s, sl) >= sl.krav && (!pb || pb.ryms)) break; // sällskapet räcker: fler späder bara andelarna
    if (!foljer(s, x, r, sl.medl.length)) continue;
    const nod = sallskapNod(s, { ...sl, medl: [...sl.medl, x.q.id] }); // det som fattas när hen följer med (steg 16.3.557)
    if (nod && !foljer(s, x, r, sl.medl.length, nod.kost)) continue;
    if (foljMed(s, sl, x.q)) count(s, 'resa följer med');
  }
  if (sl.medl.length > 1) dagbok(s, sl, 'samlas', `${stor(tal(sl.medl.length - 1))} följer med.`);
}
// den som är vid samlingsplatsen medan sällskapet samlas: ledaren väntar in de andra
// (steg 12.1.8): har ledaren inte kommit när väntetiden gått, för att hen dött, är borta eller inte kan gå dit, tar den som
// kom först över efter lika lång väntan
function samlasSteg(s: State, sl: Sallskap, p: Person) {
  const vid = sl.vid ??= [];
  if (!vid.includes(p.id)) vid.push(p.id);
  const vantat = s.now - sl.borjan >= RESA.samlaSek * SEC;
  if (sl.ledare !== p.id && !(vantat && !vid.includes(sl.ledare) && vid.find(id => sl.medl.includes(id)) === p.id)) return;
  const alla = sl.medl.every(id => { const q = s.people.find(x => x.id === id); return !q || !alive(q) || vid.includes(id); });
  if (!alla && !vantat) return;
  if (!alla) sl.medl = sl.medl.filter(id => vid.includes(id)); // de som inte kom är inte med
  if (sl.ledare !== p.id) { sl.ledare = p.id; dagbok(s, sl, 'samlas', `${p.name} leder resan i stället.`); count(s, 'resa ny ledare'); }
  if (sallskapKraft(s, sl) < (sl.krav ?? 0) - 1e-9 || !iHelaForradet(() => borjaPacka(s, sl))) stallIn(s, sl); // ledaren planerar på hela förrådet
}
// den som inte kommit fram till samlingsplatsen (när sällskapet packar) eller till kanten (när det går) efter lika lång väntan
// som vid samlingen är inte med längre: hen sitter fången, ligger sjuk eller har dött (steg 12.1.8). Är ledaren en av dem
// leder den som är kvar
function utanDeSomInteKom(s: State, sl: Sallskap, p: Person, framme: (id: number) => boolean, sedan: number) {
  if (s.now - sedan < RESA.samlaSek * SEC) return false;
  const borta = sl.medl.filter(id => !framme(id));
  if (!borta.length) return false;
  sl.medl = sl.medl.filter(framme);
  if (!sl.medl.includes(sl.ledare)) { sl.ledare = p.id; dagbok(s, sl, 'samlas', `${p.name} leder resan i stället.`); count(s, 'resa ny ledare'); }
  return true;
}

// ---------- sällskapet på världskartan (steg 11.5.12, Flera samhällen: Vad spelaren ser och vad byn vet) ----------
// Spelaren ser sällskapet som det är: en bild som rör sig längs vägen, mellan rutan det är på och nästa (gången mot nästa ruta i
// rutans kostnad), vänd åt sitt håll, och en ruta med skälet, målet, skedet, medlemmarna, djuren, packningen och hur långt det
// är kvar i dygn (i sällskapets fart nu), eller hur länge det stannar framme.
export const SKEDEN: Record<Skede, string> = { samlas: 'Samlas', packar: 'Packar', gar: 'Går ut ur byn', ute: 'På väg dit', framme: 'Framme', hemat: 'På väg hem', hemma: 'Hemma', forsvunnet: 'Försvunnet' };
export interface SallskapLage { x: number; y: number; dx: number; dy: number; kvar: number }
export function sallskapLage(s: State, sl: Sallskap): SallskapLage | undefined {
  const vl = s.varld, v = varldMark(s);
  if (!vl || !v || !PA_VAGEN.includes(sl.skede)) return undefined;
  const rutor = vagenRutor(s, sl), pos = sl.pos ?? 0;
  if (sl.skede === 'framme' || !rutor.length) {
    const i = sl.skede === 'framme' && rutor.length ? rutor[rutor.length - 1] : sl.ruta;
    if (i === undefined) return undefined;
    const kvar = sl.skede === 'framme' ? Math.max(0, stannarFor(sl) - (s.now - (sl.framme ?? s.now)) / DAY) : 0;
    return { x: i % v.w, y: Math.floor(i / v.w), dx: 0, dy: 0, kvar: Math.round(kvar * 100) / 100 };
  }
  const k = kostnader(vl, v, fardsatt(sl)), a = rutor[pos], b = rutor[Math.min(pos + 1, rutor.length - 1)];
  const f = a === b ? 0 : clamp((sl.gang ?? 0) / k[b], 0, 1), ax = a % v.w, ay = Math.floor(a / v.w), bx = b % v.w, by = Math.floor(b / v.w);
  let kvar = -(sl.gang ?? 0);
  for (let n = pos + 1; n < rutor.length; n++) kvar += k[rutor[n]];
  kvar = Math.max(0, kvar) / (VARLD.gangPerDygn * Math.max(1e-9, sallskapFart(s, sl)));
  return { x: ax + (bx - ax) * f, y: ay + (by - ay) * f, dx: Math.sign(bx - ax), dy: Math.sign(by - ay), kvar: Math.round(kvar * 100) / 100 };
}
export interface SallskapRuta { titel: string; mal: string; varfor: string; skede: string; ledare: string; medl: string[]; vem: { id: number; namn: string }[]; djur: string[]; pack: [string, number][]; kvar?: number; stannar?: number } // mal, varfor och vem (ledaren först): rutan på världskartan (steg 12.1.31)
export function sallskapRuta(s: State, sl: Sallskap): SallskapRuta {
  const mal = s.varld?.platser?.find(p => p.nr === sl.mal)?.namn ?? '', lage = sallskapLage(s, sl);
  const namn = (id: number) => s.people.find(p => p.id === id)?.name ?? '';
  const djur = [...sl.djur.map(id => s.tamdjur?.find(d => d.id === id)).filter(d => !!d).map(d => tamArt(d!.art).namn), ...sl.fordon.map(k => SAKER[k]?.namn ?? k)]; // och vagnen (steg 12.1.10)
  return {
    titel: `${RESMAL[sl.skal].namn}: ${mal}`, mal, varfor: sl.hjalp ? 'Hjälpa byn' : RESMAL[sl.skal].namn, skede: SKEDEN[sl.skede], ledare: namn(sl.ledare), medl: sl.medl.filter(id => id !== sl.ledare).map(namn).filter(Boolean),
    vem: [sl.ledare, ...sl.medl.filter(id => id !== sl.ledare)].map(id => ({ id, namn: namn(id) })).filter(x => x.namn),
    djur, pack: Object.entries(sl.pack).filter(([, n]) => n >= 1).map(([k, n]) => [SAKER[k]?.namn ?? k, Math.floor(n)] as [string, number]).sort((a, b) => b[1] - a[1]),
    ...(lage && sl.skede !== 'framme' ? { kvar: lage.kvar } : {}), ...(lage && sl.skede === 'framme' ? { stannar: lage.kvar } : {}),
  };
}

// ---------- resans dagbok och redogörelsen (steg 11.5.13, Flera samhällen: Resor, Besöket hos en rad) ----------
// Spelaren följer resan medan den pågår: varje händelse skrivs i sällskapets dagbok i samma stund som den sker, med sitt slag
// (en rad i registret DAGBOK), och det stora ger också en notis. Byn hemma vet inget om resan förrän någon kommit hem: först
// då blir målet besökt för byns rad, och resan berättas som en redogörelse, en rad i byns händelser och en notis med knappen
// till hela resan (dagboken och hur bytet delades). Byn minns de senaste RESA.minns resorna som kommit hem.
export interface DagbokDef { namn: string; sym: string; stor?: true }
export const DAGBOK = {
  samlas: { namn: 'Samlas', sym: '🎒' },
  ut: { namn: 'På väg', sym: '🚶' },
  fram: { namn: 'Framme', sym: '📍' },
  handel: { namn: 'Handel', sym: '⚖️' },
  mote: { namn: 'Möte', sym: '🤝' },
  vagmote: { namn: 'Möte på vägen', sym: '🤝', stor: true }, // steg 11.6.12
  fynd: { namn: 'Fynd', sym: '🎁', stor: true },
  vilse: { namn: 'Vilse', sym: '❔' },
  ovader: { namn: 'Oväder', sym: '🌧️' },
  tappad: { namn: 'Tappat', sym: '👐' },
  mat: { namn: 'Mat', sym: '🫐' },
  hjul: { namn: 'Trasigt hjul', sym: '🛞' }, // steg 12.1.144
  gral: { namn: 'Gräl', sym: '😠' }, // steg 15.1.92
  flod: { namn: 'Översvämning', sym: '🌊' }, // steg 15.1.92
  vilt: { namn: 'Vilt', sym: '🦌' },
  ran: { namn: 'Rån', sym: '🗡️', stor: true },
  strid: { namn: 'Strid', sym: '⚔️', stor: true },
  skada: { namn: 'Skada', sym: '🩹', stor: true },
  dod: { namn: 'Död', sym: '✝️', stor: true },
  besked: { namn: 'Beskedet', sym: '📜', stor: true }, // sändebudets besked (steg 11.6.23)
  uppdrag: { namn: 'Uppdraget', sym: '📜', stor: true }, // det som sker på uppdragets plats (steg 11.8.7)
  turne: { namn: 'Turnén', sym: '⭐', stor: true }, // framträdandet i grannbyn (steg 11.8.18)
  hem: { namn: 'Hemma', sym: '🏠' },
} as const satisfies Record<string, DagbokDef>;
export type DagbokId = keyof typeof DAGBOK;
export function dagbok(s: State, sl: Sallskap, slag: DagbokId, text: string, t = s.now) {
  horText('dagbok', text);
  sl.dagbok.push([t, text, slag]);
  if (sl.fardAv) return; // en färd från en annan by: ingen notis hemma (döden och rånet står i världens krönika, steg 15.1.87)
  if ((DAGBOK[slag] as DagbokDef).stor) notis(s, 'resa', `${[RESMAL[sl.skal].namn, malNamn(s, sl)].filter(Boolean).join(', ')}: ${text}`, sl.medl, undefined, { resa: sl.id });
}
const malNamn = (s: State, sl: Sallskap) => s.varld?.platser?.find(p => p.nr === sl.mal)?.namn ?? '';
// ---------- uppdraget på platsen (steg 11.8.7, Flera samhällen: Uppdragen i tal) ----------
// Framme gör sällskapet det uppdraget säger: i en ruin tar det det som finns kvar så långt bärförmågan räcker, en hjälp ges
// under dagen det stannar och en leverans lämnas om saken finns i packningen. Ett utlyst uppdrag som någon redan tagit eller
// vars tid är ute finns inte längre, och platsen är tom. Belöningen läggs i packningen och delas hemma som allt annat (Andelar).
// Det som sker står i dagboken, och utfallet berättas i redogörelsen hemma.
const UTAN_NAMN = 'Uppdraget'; // ett uppdrag som inte finns längre har inget eget namn att berätta
export interface UppdragUtfall { namn: string; hur: 'klart' | 'tomt' | 'misslyckat'; fick: Record<string, number> }
// fynden med egna filer: det vaktade föremålet i ett rövarläger (steg 11.13.27, vaktat.ts) och gravgåvorna (steg 11.13.28, gravfynd.ts)
type FramKrok = (s: State, sl: Sallskap, t: number) => (UppdragUtfall & { text: string }) | undefined;
export const UPPDRAGFRAM: { vaktat?: FramKrok; grav?: FramKrok; gomma?: FramKrok; karavanrest?: FramKrok } = {};
// den som kommer till en plats ser fyndet där (steg 11.13.28): gravfynd.ts sätter kroken
export const FYNDSETT: { grav?: (s: State, p: Person, nr: number, t: number) => void; gomma?: (s: State, p: Person, nr: number, t: number) => void; karavanrest?: (s: State, p: Person, nr: number, t: number) => void } = {};
// gömman längs leden (steg 12.1.9): gomma.ts sätter kroken
export const GOMMAKROK: { lagg?: (s: State, sl: Sallskap, saker: Record<string, number>, t: number, k?: 'gomma' | 'karavanrest') => unknown } = {};
// p känner till en vilsegång på vägen till platsen nr (steg 11.8.6)
const vilseVid = (p: Person, nr: number) => !!p.lardomar?.some(l => l.k === 'uppdrag' && l.om === 'vilsegang' && l.g === nr);
export function uppdragFram(s: State, sl: Sallskap, t: number) {
  const vl = s.varld!, u = sl.uppdrag !== undefined ? uppdragNr(vl, sl.uppdrag) : undefined, ruin = ruinRad(vl, sl.mal);
  const vk = !u || u.mal !== sl.mal || u.k === 'vaktat' ? UPPDRAGFRAM.vaktat?.(s, sl, t) ?? UPPDRAGFRAM.grav?.(s, sl, t) ?? UPPDRAGFRAM.gomma?.(s, sl, t) ?? UPPDRAGFRAM.karavanrest?.(s, sl, t) : undefined; // det vaktade också när någon utlyst en belöning för det (steg 11.8.11)
  if (vk) { uppdragUtfall(s, sl, vk.namn, vk.hur, vk.fick, vk.text, t); return; }
  const fick: Record<string, number> = {};
  let namn = u ? uppdragDef(u.k).namn : ruin ? 'Ruinskatten' : UTAN_NAMN, hur: UppdragUtfall['hur'] = 'tomt', text: string;
  if (ruin && (!u || u.mal !== sl.mal)) {
    const bar = barNu(s, sl);
    Object.assign(fick, taRuin(s, vl, ruin, t, Math.max(0, bar - packVikt(sl)), viktOf));
    hur = Object.keys(fick).length ? 'klart' : 'tomt'; namn = 'Ruinskatten';
    text = hur === 'klart' ? `Tog det som fanns kvar i ruinen: ${sakLista(fick)}.` : 'Ruinen var tom: någon hade hunnit före, eller allt hade vittrat.';
  } else if (!u || u.mal !== sl.mal) {
    text = 'Uppdraget fanns inte längre: någon hade hunnit före, eller tiden var ute.';
  } else {
    const gor = uppdragDef(u.k).gor;
    if (gor === 'hjalpa') { dagbok(s, sl, 'uppdrag', `Började hjälpa ${malNamn(s, sl)}.`, t); return; } // avgörs när sällskapet vänder (hjalpSlut)
    if (gor === 'leverera' && u.sak && (sl.pack[u.sak[0]] ?? 0) >= u.sak[1]) { tappa(sl, u.sak[0], u.sak[1]); hur = 'klart'; }
    else hur = 'misslyckat';
    if (hur === 'klart') {
      Object.assign(fick, u.belon); u.belon = {};
      avslutaUppdrag(s, vl, u, true);
      text = `${namn}: uppdraget är utfört. Belöningen: ${sakLista(fick) || 'ingen'}.`;
    } else text = `${namn} gick inte att göra${gor === 'leverera' ? ': saken fanns inte i packningen' : ''}.`;
  }
  uppdragUtfall(s, sl, namn, hur, fick, text, t);
}
function uppdragUtfall(s: State, sl: Sallskap, namn: string, hur: UppdragUtfall['hur'], fick: Record<string, number>, text: string, t: number) {
  for (const [k, n] of Object.entries(fick)) if (n >= 1) sl.pack[k] = (sl.pack[k] ?? 0) + Math.floor(n);
  sl.utfall = { namn, hur, fick };
  dagbok(s, sl, 'uppdrag', text, t);
  count(s, `uppdrag ${hur}`);
}
// hjälpen avgörs när sällskapet vänder (steg 11.13.23): i en väckt by har resenärerna arbetat i byn (vackthjalp.ts), och har de
// arbetat UPPDRAGTAL.hjalpTim timmar var är hjälpen given. Utan en väckt by räknas dygnen de stannat som hjälpen
export function hjalpSlut(s: State, sl: Sallskap, t: number) {
  const vl = s.varld!, u = sl.uppdrag !== undefined ? uppdragNr(vl, sl.uppdrag) : undefined, folk = resenarer(s, sl).length;
  if (!u || u.mal !== sl.mal) { uppdragUtfall(s, sl, 'Hjälp på en plats', 'tomt', {}, 'Byn behövde ingen hjälp längre: någon hade hunnit före, eller tiden var ute.', t); return; }
  const namn = uppdragDef(u.k).namn, tim = sl.hjalpTim, fick: Record<string, number> = {};
  if (tim !== undefined && tim < UPPDRAGTAL.hjalpTim * Math.max(1, folk)) { uppdragUtfall(s, sl, namn, 'misslyckat', fick, `Hjälpte bara till i ${spelTid(tim * HOUR)}, och byn gav ingen belöning.`, t); return; }
  Object.assign(fick, u.belon); u.belon = {};
  avslutaUppdrag(s, vl, u, true);
  uppdragUtfall(s, sl, namn, 'klart', fick, `${namn}: uppdraget är utfört${tim !== undefined ? ` efter ${spelTid(tim * HOUR)} av arbete` : ''}. Belöningen: ${sakLista(fick) || 'ingen'}.`, t);
}
export const sakLista = (x: Record<string, number>) => och(Object.entries(x).filter(([, n]) => n >= 1).map(([k, n]) => antal(Math.floor(n), k)));
// hemkomsten: byn får veta om resan
export function redogorelse(s: State, sl: Sallskap, t: number) {
  const vl = s.varld;
  if (!vl) return;
  radBesoker(vl, vl.huvud, sl.mal);
  const folk = resenarer(s, sl), led = folk.find(p => p.id === sl.ledare) ?? folk[0];
  const dygn = Math.max(1, Math.round((t - sl.borjan) / DAY));
  const text = `${led?.name ?? 'Sällskapet'}${folk.length > 1 ? ` och ${tal(folk.length - 1)} till` : ''} kom hem från ${RESMAL[sl.skal].resa}${malNamn(s, sl) ? ` till ${malNamn(s, sl)}` : ''} efter ${spelTid(dygn * DAY)}.`;
  sl.berattad = t;
  const u = sl.utfall, un = u && u.namn !== UTAN_NAMN ? ` ${liten(u.namn)}` : ''; // (steg 16.3.663)
  const upp = u ? u.hur === 'klart' ? ` Uppdraget${un} klarades${sakLista(u.fick) ? `, och de fick ${sakLista(u.fick)}` : ''}.` : u.hur === 'tomt' ? ` Platsen för uppdraget${un} var tom.` : ` Uppdraget${un} gick inte att klara.` : '';
  log(s, text + upp, 'world', folk.map(p => p.id)).resa = sl.id; // minnet hos dem som var med (personens logg)
  notis(s, 'resa', text + upp, folk.map(p => p.id), undefined, { resa: sl.id });
  if (u) { kronikaBer(s, 'k_uppdrag', sl.id, { folk: och(folk.map(p => p.name)) || 'sällskapet', resa: RESMAL[sl.skal].resa, mal: malNamn(s, sl) ? ` till ${malNamn(s, sl)}` : '', borta: spelTid(dygn * DAY), uppdrag: upp }); count(s, 'uppdrag berättat'); } // uppdragets redogörelse (steg 11.8.7)
  // en vanlig resa (utan uppdrag och turné) står i krönikan med mallen k_resa (steg 12.1.233)
  else if (sl.turne === undefined && led) kronikaBer(s, 'k_resa', sl.id, { folk: och(folk.map(p => p.name)), resa: (RESMAL[sl.skal] as ResmalDef).kort ?? RESMAL[sl.skal].resa, syfte: (RESMAL[sl.skal] as ResmalDef).syfte ?? '', ranad: !!sl.forlust?.length, tom: sl.borta === 1, red: (sl.rider?.length ?? 0) >= sl.medl.length, mal: malNamn(s, sl) || 'grannbyn', borta: spelTid(dygn * DAY), De: folk.length > 1 ? 'De' : stor(han(led)) });
  // ryktet och upplevelsen (steg 11.8.17): de som ser sällskapet komma hem med ett klarat uppdrag får intrycket äventyrare om var
  // och en som var med, och det sprids som andra rykten. Resan sitter en tid i humöret, glad eller besviken efter hur det gick
  if (sl.turne !== undefined) { // turnén (steg 11.8.18): den som uppträdde får en bedrift, och krönikan en rad
    const p = folk.find(x => x.id === sl.ledare);
    const r = slMal(s, sl);
    if (p) { handelse(s, p, 'turne', undefined, r?.namn ?? 'grannbyn'); kronikaBer(s, 'k_turne', p.id, { ...personFalt(p), by: r?.namn ?? 'grannbyn', gava: sl.turne ? ` med ${heltOrd(sl.turne, true)} silver i gåva` : '' }); }
  }
  if (u) for (const p of folk) {
    if (u.hur === 'klart') { handelse(s, p, 'uppdrag', undefined, u.namn.toLowerCase()); tanke(p, 'klaradeUppdrag', t, { namn: u.namn.toLowerCase(), v: UPPDRAGTAL.glad, tid: UPPDRAGTAL.tanke * DAY }); }
    else tanke(p, u.hur === 'tomt' ? 'tomPlats' : 'uppdragGickInte', t, { v: -UPPDRAGTAL.besviken, tid: UPPDRAGTAL.tanke * DAY });
  }
  count(s, 'resa redogörelse');
  // byn minns de senaste resorna; de äldsta som kommit hem glöms
  const hemma = (vl.sallskap ?? []).filter(x => x.skede === 'hemma' || x.skede === 'forsvunnet').sort((a, b) => (a.t ?? 0) - (b.t ?? 0) || a.id - b.id); // också de försvunna, efter när de kom hem eller försvann
  if (hemma.length > RESA.minns) { const glom = new Set(hemma.slice(0, hemma.length - RESA.minns)); vl.sallskap = vl.sallskap!.filter(x => !glom.has(x)); }
}
// resan som byn känner till: bara den som kommit hem och berättats
export const resaAv = (s: State, id: number) => bynsSallskap(s)?.find(x => x.id === id && x.berattad !== undefined);
export interface Redogorelse { titel: string; borjan: number; hem: number; ledare: number; medl: number[]; dagbok: [number, string, DagbokId?][]; delning?: Andelar }
export function redogorelseAv(s: State, id: number): Redogorelse | undefined {
  const sl = resaAv(s, id);
  if (!sl) return undefined;
  return { titel: `${RESMAL[sl.skal].namn}: ${malNamn(s, sl)}`, borjan: sl.borjan, hem: sl.berattad!, ledare: sl.ledare, medl: sl.medl, dagbok: sl.dagbok, delning: sl.delning };
}

// ---------- vägens händelser (steg 11.5.14, Flera samhällen: Vägens händelser i tal) ----------
// Registret VAGHANDELSER har en rad per händelse på vägen: risken per dygn, vad som höjer den (risk), färdigheten i sällskapet
// som ändrar den (den bästa resenärens, fardighet; ett fynd blir vanligare, det andra ovanligare) och utfallet (gor). Risken är
// en chans per tid: under en bit på dt sekunder sker händelsen med chansen 1 − e^(−risk·dt/dygn). Händelserna sker på vägen
// (inte framme) och skrivs i dagboken. Här finns de ofarliga raderna; sjukdom, olycka, rån och rovdjur kommer senare.
export interface VagHandelseDef { namn: string; dygn: number; fardighet?: Skill; okar?: true; risk?: (s: State, sl: Sallskap, t: number) => number; gor: (s: State, sl: Sallskap, t: number) => void; fard?: (s: State, sl: Sallskap, t: number) => void; tim?: number | (() => number); matTar?: () => number; tappar?: number; skadar?: true } // skadar: händelsen kan skada eller döda en resenär, så risken för den är ledens fara (ledFara, steg 16.3.266); tim: timmarna händelsen tar; matTar: portionerna den tar ur packningen; tappar: de saker som inte är mat den tar ur packningen, en vattensäck när färden bär sådana (vagSkada, steg 15.2.14); fard: utfallet för en färd från en by i världen, i hela personer, när det skiljer sig (steg 15.1.87)
// en färd från en by i världen som går genom vägens händelser (steg 15.1.87): fardresa.ts sätter krokarna (den importerar resa.ts)
export const FARDVAG: { dor?: (s: State, sl: Sallskap, n: number, orsak: Dodsorsak, t: number) => void; skadad?: (s: State, sl: Sallskap, n: number) => void } = {};
// så många som går: färdens folk, eller sällskapets levande resenärer
// slumpen på vägen: ett sällskap ur huvudbyn drar byns, och en färd ur världen (fardAv) världens, i ordning per färd, så att världen
// inte rör byns slump (steg 11.2.17)
let fardPlatsen = 0;
export function resRnd(s: State, sl: Sallskap) {
  const vl = s.varld, fa = sl.fardAv;
  if (!vl || !fa) return rnd(s, 'resa');
  // färden som just tagit slut på vägen finns inte längre i världen, men det som händer resten av biten drar ändå ur världens slump
  // (med en egen räkning efter färdens)
  const l = vl.farder;
  if (l && l[fardPlatsen]?.id !== fa.id) fardPlatsen = Math.max(0, l.findIndex(x => x.id === fa.id)); // samma färd frågar flera gånger i rad
  const f: { rn?: number } = l?.[fardPlatsen]?.id === fa.id ? l[fardPlatsen]! : fa;
  f.rn = (f.rn ?? (f === fa ? 1e6 : 0)) + 1;
  return varldSlump(vl, fa.id, f.rn, 0x52455341);
}
export const folkPaVagen = (s: State, sl: Sallskap) => sl.fardAv ? sl.fardAv.n : resenarer(s, sl).length;
// färdfolkets färdigheter är i mitten, som deras samlare (steg 15.1.86)
const FARD_FARDIGHET = 10;
const basta = (s: State, sl: Sallskap, k: Skill) => sl.fardAv ? FARD_FARDIGHET : Math.max(0, ...resenarer(s, sl).map(p => p.skill[k] ?? 0));
// de väntade timmarna per dygn på vägen som vägens händelser tar (chansen per dygn gånger timmarna, VagHandelseDef.tim), för
// sällskapet sl där det står, eller med rutans grundrisk; och de väntade portionerna per dygn som vargarna tar (matTar)
// fara: riskerna per dygn för de händelser som kan skada en resenär (skadar), sammanlagt (steg 16.3.266)
// per: varje händelse som tar tid eller mat, med hur många som väntas per dygn och vad en tar (vagSkada, steg 15.2.14)
export interface VagStot { id: string; dygn: number; tim: number; mat: number; sak: number }
export function vagForlust(s: State, sl?: Sallskap): { tim: number; mat: number; fara: number; per: VagStot[] } {
  let tim = 0, mat = 0, fara = 0;
  const per: VagStot[] = [];
  for (const id of vagHandelseIds()) {
    const h = VAGHANDELSER[id]!, r = sl ? vagRisk(s, sl, id) : h.dygn, ht = typeof h.tim === 'function' ? h.tim() : h.tim ?? 0, hm = h.matTar?.() ?? 0, hs = h.tappar ?? 0;
    tim += r * ht; mat += r * hm; if (h.skadar) fara += r; if ((ht > 0 || hm > 0 || hs > 0) && r > 0) per.push({ id, dygn: r, tim: ht, mat: hm, sak: hs });
  }
  return { tim, mat, fara, per };
}
export const VAGHANDELSER: Record<string, VagHandelseDef> = {
  vilse: {
    namn: 'Gå vilse', dygn: 0.06, fardighet: 'jakt', tim: () => RESA.vilseTim, // på obanad mark; på stig och bättre RESA.vilseStig
    risk: (s, sl) => { const vl = s.varld; return vl && sl.ruta !== undefined && ledKlass(vl, sl.ruta) !== 'obanad' ? RESA.vilseStig / VAGHANDELSER.vilse!.dygn : 1; },
    gor: (s, sl, t) => { sl.forlorat = (sl.forlorat ?? 0) + RESA.vilseTim; dagbok(s, sl, 'vilse', `Gick vilse och förlorade ${spelTid(RESA.vilseTim * HOUR)}.`, t); },
  },
  ovader: {
    namn: 'Oväder', dygn: 0.05, tim: () => RESA.ovaderTim,
    risk: (s, _sl, t) => 1 + RESA.ovaderNb * vaderNu(s, t).nb,
    gor: (s, sl, t) => {
      const n = folkPaVagen(s, sl), utan = n ? Math.max(0, n - RESA.talt * Math.floor(sl.pack.talt ?? 0)) / n : 0;
      sl.forlorat = (sl.forlorat ?? 0) + RESA.ovaderTim; const b = behovOf(sl); b.ork = clamp(b.ork - RESA.ovaderOrk * utan, 0, 1);
      dagbok(s, sl, 'ovader', `Ett oväder: väntade ut det i ${spelTid(RESA.ovaderTim * HOUR)}${utan > 0 ? ' utan tak' : ' i tälten'}.`, t);
    },
  },
  tappad: {
    namn: 'Tappad utrustning', dygn: 0.03, fardighet: 'hantverk', tappar: 1,
    risk: (s, sl) => { const bar = barNu(s, sl); return 1 + RESA.tappadLast * (bar > 0 ? Math.min(1, packVikt(sl) / bar) : 0); },
    gor: (s, sl, t) => {
      const saker = Object.keys(sl.pack).filter(k => !FOOD.includes(k) && (sl.pack[k] ?? 0) >= 1).sort();
      const alla = saker.reduce((a, k) => a + Math.floor(sl.pack[k]!), 0);
      if (!alla) return;
      let x = Math.floor(resRnd(s, sl) * alla), k = saker[0]!;
      for (const q of saker) { x -= Math.floor(sl.pack[q]!); if (x < 0) { k = q; break; } }
      tappa(sl, k, 1); count(s, 'resa tappade');
      dagbok(s, sl, 'tappad', `Tappade ${SAKER[k]?.namn.toLowerCase() ?? k} på vägen.`, t);
    },
  },
  // sjukdom och olycka (steg 11.5.16): en resenär får en riktig sjukdom eller skada, som vårdas med det sällskapet har med sig
  sjukdom: {
    namn: 'Sjukdom', dygn: 0.03, fardighet: 'lakekonst', skadar: true,
    gor: (s, sl, t) => {
      const folk = resenarer(s, sl).filter(p => !p.sjuk);
      if (!folk.length) return;
      const p = folk[Math.floor(resRnd(s, sl) * folk.length)]!, k = sjukPaResan(temperature(s, t) < RESA.koldFran ? 'kyla' : 'vatten', () => resRnd(s, sl));
      if (!k || !insjukna(s, p, k, 'på resan')) return;
      p.sjuk!.tecken = s.now; p.sjuk!.st = 0; // på vägen märks det genast, och byn hemma vet inget om det (ingen smitta dit)
      count(s, 'resa sjuk');
      dagbok(s, sl, 'skada', `${p.name} blev sjuk: ${SJUKDOMAR[k].resa}.`, t);
    },
    // en av färdfolket blir sjuk och dör med sjukdomens dödlighet för en vuxen (färdfolket är vuxna), i hela personer
    fard: (s, sl, t) => {
      const k = sjukPaResan(temperature(s, t) < RESA.koldFran ? 'kyla' : 'vatten', () => resRnd(s, sl));
      if (!k) return;
      count(s, 'resa sjuk');
      dagbok(s, sl, 'skada', `En av dem blev sjuk: ${SJUKDOMAR[k].resa}.`, t);
      if (resRnd(s, sl) < SJUKDOMAR[k].dod.vuxen) FARDVAG.dor?.(s, sl, 1, SJUK_DOD[k], t);
    },
  },
  olycka: {
    namn: 'Olycka', dygn: 0.02, skadar: true,
    risk: (s, sl) => { const vl = s.varld; return vl && sl.ruta !== undefined && ledKlass(vl, sl.ruta) === 'obanad' ? RESA.olyckaObanad : 1; },
    gor: (s, sl, t) => {
      const folk = resenarer(s, sl);
      if (!folk.length) return;
      const p = folk[Math.floor(resRnd(s, sl) * folk.length)]!;
      olycka(s, sl, p, t, [...BEN, ...FOTTER, ...ARMAR], 'på resan', 'resa olycka', `${p.name} föll och skadade sig.`);
    },
    // en av färdfolket skadar sig: armarna och benen, som för sällskapet, där en olycka inte dödar
    fard: (s, sl, t) => { count(s, 'resa olycka'); FARDVAG.skadad?.(s, sl, 1); dagbok(s, sl, 'skada', 'En av dem föll och skadade sig.', t); },
  },
  // trasigt hjul (steg 12.1.144): bara för sällskap med ett fordon på hjul; den som kan hantverk bäst sänker risken och lagar fortare
  hjul: {
    namn: 'Trasigt hjul', dygn: 0.04, fardighet: 'hantverk', tim: () => RESA.hjulTim,
    risk: (_s, sl) => sl.fordon.some(k => FORDON[k]?.hjul) ? 1 : 0,
    gor: (s, sl, t) => {
      const tim = Math.round(RESA.hjulTim * Math.max(0, 1 - basta(s, sl, 'hantverk') / 20 * RESA.fardSank) * 10) / 10;
      sl.forlorat = (sl.forlorat ?? 0) + tim;
      dagbok(s, sl, 'hjul', `Ett hjul på vagnen gick sönder; det tog ${spelTid(tim * HOUR)} att laga det.`, t);
    },
  },
  // vilt (steg 12.1.144): sällskapet får syn på vilt, och den bästa jägaren avgör om det blir kött i packningen
  vilt: {
    namn: 'Vilt', dygn: 0.06, tim: () => RESA.viltTim,
    gor: (s, sl, t) => {
      sl.forlorat = (sl.forlorat ?? 0) + RESA.viltTim;
      const chans = RESA.viltMin + (1 - RESA.viltMin) * basta(s, sl, 'jakt') / 20;
      if (resRnd(s, sl) < chans) {
        sl.pack.kott = (sl.pack.kott ?? 0) + RESA.viltKott; count(s, 'resa fällde vilt');
        const med = resenarer(s, sl); djurDodat(s, med, DJUR.kanin.sak, { folk: med, now: t }); // viltet är en hare (viltKott), och de som är med vet om det (steg 16.3.322)
        dagbok(s, sl, 'vilt', `Fick syn på vilt och fällde det; ${antal(RESA.viltKott, 'kott')} i packningen.`, t);
      } else dagbok(s, sl, 'vilt', 'Fick syn på vilt, men det kom undan.', t);
    },
  },
  // grälet (steg 15.1.92): två resenärer grälar, oftare när sällskapet är hungrigt, törstigt och trött och mellan dem som tycker
  // illa om varandra; relationen sjunker som efter ett gräl i byn (samtal.ts)
  gral: {
    namn: 'Gräl', dygn: 0.05,
    risk: (s, sl) => {
      const folk = resenarer(s, sl);
      if (folk.length < 2) return 0;
      const b = behovOf(sl), nod = (1 - b.matt) + (1 - b.vatska) + (1 - b.ork);
      return (1 + RESA.gralNod * nod) * (1 + RESA.gralOvan * Math.max(0, ...folkPar(folk).map(([x, y]) => ovan(s, x, y))));
    },
    gor: (s, sl, t) => {
      const par = folkPar(resenarer(s, sl)), vikt = par.map(([x, y]) => 1 + RESA.gralOvan * ovan(s, x, y)), tot = vikt.reduce((a, v) => a + v, 0);
      if (!par.length) return;
      let u = resRnd(s, sl) * tot, i = 0;
      while (i < par.length - 1 && (u -= vikt[i]!) >= 0) i++;
      const [x, y] = par[i]!, r = getRel(s, x, y);
      r.op = clamp(r.op - SAMTAL.gralOp - resRnd(s, sl) * SAMTAL.gralSpann, -100, 100);
      minnsRel(s, x, y, 'gral');
      tanke(x, 'gralade', t, { namn: y.name, v: -SAMTAL.gralTankeEgen, tid: SAMTAL.gralTim * HOUR });
      tanke(y, 'gralAndra', t, { namn: x.name, v: -SAMTAL.gralTankeAndra, tid: SAMTAL.gralTim * HOUR });
      dagbok(s, sl, 'gral', `${x.name} och ${y.name} grälade.`, t);
    },
  },
  // översvämningen (steg 15.1.92): en flod på vägen stiger efter regn och snösmältning, och ledaren väger att vänta tills
  // vattnet sjunkit eller ta en omväg runt den översvämmade rutan (floodVal)
  oversvamning: {
    namn: 'Översvämning', dygn: 0.5, tim: () => RESA.flodTim,
    risk: (s, sl, t) => floodFram(s, sl) === undefined ? 0 : RESA.flodRegn * vaderNu(s, t).nb + (snoPaMarken(s) > 0 && tempVid(s, t) > 0 ? RESA.flodSmalt : 0),
    gor: (s, sl, t) => {
      const v = flodVal(s, sl)[0];
      if (!v) return;
      sl.forlorat = (sl.forlorat ?? 0) + v.tim;
      dagbok(s, sl, 'flod', v.id === 'omvag' ? `Floden hade stigit över vägen; sällskapet gick runt, ${spelTid(v.tim * HOUR)} längre.` : `Floden hade stigit över vägen; sällskapet väntade i ${spelTid(v.tim * HOUR)} tills vattnet sjunkit.`, t);
      count(s, `resa översvämning ${v.id}`);
    },
  },
  mat: {
    namn: 'Fynd av mat', dygn: 0.08, fardighet: 'samla', okar: true,
    risk: (s, _sl, t) => tempVid(s, t) >= RESA.fyndVarm ? 1 : RESA.fyndKall,
    gor: (s, sl, t) => {
      const m = Math.max(1, Math.floor(folkPaVagen(s, sl) * RESA.fyndMat));
      sl.pack.bar = (sl.pack.bar ?? 0) + m; count(s, 'resa hittade mat', m);
      dagbok(s, sl, 'mat', `Hittade bär längs vägen, ${m === 1 ? 'en portion' : `${heltOrd(m)} portioner`}.`, t);
    },
  },
};
// alla par i sällskapet, och hur illa a och b tycker om varandra (0–1: relationen under noll)
const folkPar = (folk: Person[]) => folk.flatMap((x, i) => folk.slice(i + 1).map(y => [x, y] as [Person, Person]));
const ovan = (s: State, a: Person, b: Person) => clamp(-getRel(s, a, b).op / 100, 0, 1);
// den närmaste rutan framåt med en flod (den sällskapet står på eller de två nästa längs vägen)
function floodFram(s: State, sl: Sallskap) {
  const v = varldMark(s), r = vagenRutor(s, sl), p = sl.pos ?? 0;
  if (!v || !r.length) return undefined;
  for (let j = p; j <= Math.min(r.length - 1, p + 2); j++) if (v.flod[r[j]!]) return j;
  return undefined;
}
// översvämningens utvägar: vänta RESA.flodTim timmar i gång, eller gå runt rutan genom en grannruta utan flod som når både rutan
// före och efter (det grannrutan kostar mer än den översvämmade, i timmar i sällskapets fart); poängen är timmarna gånger resenärerna och RESA.tidKost
export function flodVal(s: State, sl: Sallskap): { id: 'vanta' | 'omvag'; tim: number; sc: number }[] {
  const vl = s.varld, v = varldMark(s), r = vagenRutor(s, sl), j = floodFram(s, sl), n = Math.max(1, resenarer(s, sl).length);
  if (!vl || !v || j === undefined) return [];
  const ut: { id: 'vanta' | 'omvag'; tim: number; sc: number }[] = [{ id: 'vanta', tim: RESA.flodTim, sc: 0 }];
  const fore = r[j - 1], efter = r[j + 1];
  if (fore !== undefined && efter !== undefined) {
    const k = kostnader(vl, v, fardsatt(sl)), i = r[j]!, nara = (a: number, b: number) => Math.max(Math.abs(a % v.w - b % v.w), Math.abs(Math.floor(a / v.w) - Math.floor(b / v.w))) <= 1;
    let bast: number | undefined;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = i % v.w + dx, y = Math.floor(i / v.w) + dy, m = y * v.w + x;
      if ((!dx && !dy) || x < 0 || y < 0 || x >= v.w || y >= v.h || v.flod[m] || !isFinite(k[m]!) || !nara(m, fore) || !nara(m, efter)) continue;
      if (bast === undefined || k[m]! < bast) bast = k[m]!;
    }
    if (bast !== undefined) ut.push({ id: 'omvag', tim: Math.max(0, bast - (isFinite(k[i]!) ? k[i]! : 0)) / (VARLD.gangPerDygn / RESA.dagTim * Math.max(0.05, sallskapFart(s, sl))), sc: 0 });
  }
  for (const u of ut) u.sc = -u.tim / 24 * n * RESA.tidKost;
  return ut.sort((a, b) => b.sc - a.sc);
}
// (raderna kan läggas till från andra filer, som vagran.ts, så listan görs första gången den behövs)
let vagIds: string[] | undefined;
export const vagHandelseIds = () => vagIds ??= Object.keys(VAGHANDELSER).sort();
// risken per dygn för en händelse just nu
export function vagRisk(s: State, sl: Sallskap, id: string, t = s.now) {
  const h = VAGHANDELSER[id]!;
  if (!h.dygn) return 0; // händer aldrig: raderna räknar sin risk mot dygn (vilse), och noll gånger oändligt blev ingen siffra alls i prognosen
  const f = h.fardighet ? basta(s, sl, h.fardighet) / 20 * RESA.fardSank : 0;
  return h.dygn * (h.risk?.(s, sl, t) ?? 1) * (h.okar ? 1 + f : Math.max(0, 1 - f));
}
export function vagHandelser(s: State, sl: Sallskap, t: number, dt: number) {
  for (const id of vagHandelseIds()) {
    const p = 1 - Math.exp(-vagRisk(s, sl, id, t) * dt / DAY);
    if (resRnd(s, sl) < p) { const h = VAGHANDELSER[id]!; (sl.fardAv && h.fard ? h.fard : h.gor)(s, sl, t); count(s, `resa ${VAGHANDELSER[id]!.namn.toLowerCase()}`); resHandelse(s, sl, id); }
  }
}

// ---------- letandet längs vägen (steg 15.1.90, Flera samhällen: Letandet längs vägen) ----------
// Sällskapet kan leta mat medan det går: plocka bär och svamp, gräva rötter och sätta snaror vid rasten. Det som hittas är
// RESA.letaPerTim per timme gånger marken på rutan (VARLDMARK.leta; vid en strand som i skogen), årstiden (RESA.letaTid), kylan
// och den bästa samlarens färdighet i Samla, och roten ur antalet som letar: marken längs en led har bara så mycket. Det läggs i
// packningen i hela portioner. Den del av dagen som går till letande går sällskapet i RESA.letaFart av farten. Ledaren väger
// hur stor del av dagen det letar med en poäng: maten hen väntar sig hitta, värd RESA.behovVarde per portion så länge maten
// behövs för dygnen som återstår, mot de dygn resan blir längre (RESA.tidKost per resenär), och väger igen var
// RESA.letaOmTim:e timme. När maten tagit slut är utvägen att leta i MATSLUT samma letande med hela dagen (sl.letaHel).
const LETA_ANDELAR = [0, 0.25, 0.5, 0.75, 1]; // hur stor del av dagen ledaren kan låta sällskapet leta
export const letaFartAv = (a: number) => 1 - a * (1 - RESA.letaFart);
// när maten tagit slut letar de hela dagen tills ledaren väger letandet igen, lika länge som letaValAv räknar med (steg 16.3.557)
export const letaHelTill = (t: number) => t + RESA.letaOmTim * HOUR;
export const letaNu = (sl: { letaHel?: number; leta?: number }, t: number) => (sl.letaHel ?? 0) > t ? 1 : sl.leta ?? 0;
const vidStrand = (v: VarldMark, i: number) => !!v.flod[i] || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const x = i % v.w + dx!, y = Math.floor(i / v.w) + dy!; return x >= 0 && y >= 0 && x < v.w && y < v.h && MARK_IDS[v.mark[y * v.w + x]] === 'sjo'; });
// portionerna per timme när hela sällskapet letar på rutan där det står
export const letaTakt = (s: State, sl: Sallskap, t = s.now) => letaTaktVid(s, sl.ruta, resenarer(s, sl).length, basta(s, sl, 'samla'), t);
// det n som letar på rutan i hittar per timme, med den bästa samlarens färdighet samla (0–20); också för världens färder (steg 15.1.86)
export function letaTaktVid(s: State, i: number | undefined, n: number, samla: number, t = s.now) {
  const v = varldMark(s);
  return !v || i === undefined || !n ? 0 : letaMark(v, i) * letaKraft(s, n, samla, t);
}
// marken på rutan (skogen 1, och vid en strand som i skogen), och det n som letar hittar där marken är 1
const letaMark = (v: VarldMark, i: number) => Math.max(VARLDMARK[MARK_IDS[v.mark[i]]].leta, vidStrand(v, i) ? VARLDMARK.skog.leta : 0);
function letaKraft(s: State, n: number, samla: number, t: number) {
  return RESA.letaPerTim * Math.sqrt(n) * RESA.letaTid[ageIndex(s, t)]! * (temperature(s, t) >= RESA.fyndVarm ? 1 : RESA.letaKall) * (1 + samla / 20 * RESA.fardSank);
}
// den längsta sträckan utan vatten som återstår, i dygn i en frisk vuxens fart: längs vägen framåt, och på väg dit också vägen
// hem (när målet saknar vatten, den sista biten dit och tillbaka), som i packbehov
export function torrKvar(s: State, sl: Sallskap) {
  const vl = s.varld, v = varldMark(s), rutor = vagenRutor(s, sl);
  if (!vl || !v) return 0;
  const k = kostnader(vl, v, fardsatt(sl));
  let hit = 0, torr = 0;
  for (let n = (sl.pos ?? 0) + 1; n < rutor.length; n++) {
    const i = rutor[n]!, by = varldPlatserPa(vl, i % v.w, Math.floor(i / v.w)).some(p => p.k === 'by');
    hit = vattenVid(v, i) || by ? 0 : hit + (isFinite(k[i]!) ? k[i]! : 1) / VARLD.gangPerDygn; torr = Math.max(torr, hit);
  }
  const hem = slHem(s, sl), mal = slMal(s, sl), vd = sl.skede === 'ute' && hem && mal ? vagDygn(s, hem.y * v.w + hem.x, mal.y * v.w + mal.x, fardsatt(sl)) : undefined;
  return vd ? Math.max(torr, vd.torr, vd.slut > 0 ? 2 * vd.slut : 0) : torr;
}
// det sällskapet väntar sig hitta per timme det letar: snittet över dagsljusets timmar det närmaste dygnet, där det står nu (ledaren
// väger också på natten, men letar på dagen)
export const letaDag = (s: State, sl: Sallskap, t = s.now) => letaDagAv(t, u => letaTakt(s, sl, u));
// snittet av takten över dagsljusets timmar det närmaste dygnet från t; också för världens färder (fardLetaVal i fardresa.ts)
export function letaDagAv(t: number, takt: (u: number) => number) {
  let sum = 0, n = 0;
  for (let h = 0; h < 24; h++) { const u = t + h * HOUR; if (isLight(u)) { sum += takt(u); n++; } }
  return n ? sum / n : 0;
}
// ---------- det ledaren vet om marken längs vägen (steg 16.3.557, Letandet längs vägen) ----------
// Det väntade fyndet räknas ur rutorna på vägen som är kvar, inte ur rutan där de står: annars vänder valet fram och tillbaka för
// varje ruta. Ledaren räknar bara med den mark hen sett (rutorna de gått över) eller hört om (kanda: trakterna hen känner). En
// ruta hen inget vet om väntas vara som marken hen vet något om längs vägen är i snitt
export interface Trakt { x: number; y: number; r: number }
export interface LetaVet { kraft: number; mark: (rutor: readonly number[]) => number[] } // kraft: portionerna per timme där marken är 1
export function letaVet(s: State, o: { rutor: readonly number[]; sedda: readonly number[]; kanda: Trakt[]; n: number; samla: number; t: number }): LetaVet | undefined {
  const v = varldMark(s), kraft = v && o.n ? letaDagAv(o.t, u => letaKraft(s, o.n, o.samla, u)) : 0;
  if (!v || !kraft) return undefined;
  const sett = new Set(o.sedda), vet = (i: number) => sett.has(i) || o.kanda.some(k => Math.hypot(i % v.w + 0.5 - k.x, Math.floor(i / v.w) + 0.5 - k.y) <= k.r);
  const kant = new Set([...sett, ...o.rutor.filter(vet)]);
  let snitt = 0;
  for (const i of kant) snitt += letaMark(v, i) / kant.size;
  return { kraft, mark: rutor => rutor.map(i => vet(i) ? letaMark(v, i) : snitt) };
}
// trakterna någon känner, i världens rutor: närområdet kring hembyn (ORT.narDygn), och marken runt de platser hen vet om, som området
// i ett rykte är stort (ORT.ryktRadie, ryktesLage). platser: numret och nivån (ORTNIVA)
export function traktLista(s: State, hem: { x: number; y: number } | undefined, platser: Iterable<[number, number | undefined]>): Trakt[] {
  const ut: Trakt[] = hem ? [{ x: hem.x + 0.5, y: hem.y + 0.5, r: ORT.narDygn * VARLD.gangPerDygn }] : [];
  for (const [nr, niva] of platser) {
    const q = niva === undefined || !s.varld ? undefined : niva === O_RYKTE ? ryktet(s, { a: nr }) : kandPlats(s.varld, nr);
    if (q) ut.push(niva === O_RYKTE ? q as Trakt : { x: q.x + 0.5, y: q.y + 0.5, r: ORT.ryktRadie * VARLD.gangPerDygn });
  }
  return ut;
}
const kandaTrakter = (s: State, p: Person) => traktLista(s, hemPlats(s), (p.lardomar ?? []).filter(l => l.k === 'ort').map((l): [number, number] => [l.a, l.v]));
// poängen för varje del av dagen: det väntade fyndet mot de dygn resan blir längre, som också äter mat. Maten som saknas för resten
// av resan väger RESA.behovVarde per portion, som när mat släpps, och dygnen RESA.tidKost per resenär. Skadan av törsten och
// svälten på resten av vägen (vattenLangsVagen, i klocktid med nätterna och läkningen, med mättnaden och vätskan de har nu och
// fyndet när det hittas) kostar resenärerna: döden kostar som att lämna en (RESA.lamnaKost). Resan är värd något bara om de når målet,
// så den del av dem som väntas dö på vägen dit tar sin del av resans värde (varde), och maten är värd något bara för dem som lever. Ledaren
// väger igen var RESA.letaOmTim:e timme, så varje del vägs med det bästa hen kan göra sedan: fortsätta så, eller gå fort resten av vägen
export const letaVal = (s: State, sl: Sallskap, t = s.now): LetaAndel[] => letaValAv(s, letaLage(s, sl, matLage(s, sl, t), t));
// framme har de inget kvar dit: tiden på platsen och sedan vägen hem, med vattnet där och längs den
export function frammeBas(s: State, hem: readonly number[]): VagBas | undefined {
  if (!hem.length) return undefined;
  const vatten = hem.map(i => rutaVid(s, i).vatten);
  return { hem, vatten: vatten.slice(0, 1), hemVatten: vatten, mal: vatten[0]! };
}
function letaLage(s: State, sl: Sallskap, l: MatLage, t: number): LetaLage {
  const har = FOOD.reduce((x, k) => x + Math.floor(sl.pack[k] ?? 0), 0), ute = sl.skede === 'ute';
  // vattnet och hungern för resten av resan i klocktid med nätterna (vattenLangsVagen): härifrån längs vägen, och på väg ut tiden
  // framme och vägen hem, med vätskan, mättnaden och klunkarna sällskapet har nu, i samma fart som maten i bristen räknas med (hungern
  // räknas lika på hela resan; ledarens marginal hör till packningen, inte till valet att leta längs vägen)
  const f = sl.skede === 'framme' ? frammeLage(s, sl, t) : undefined, vag = f ? f.rutor : vagenRutor(s, sl), pos = f ? 0 : sl.pos ?? 0, r = vag.slice(pos), b = sl.behov, folk = resenarer(s, sl), halsa = Math.min(1, ...folk.map(p => p.health));
  const fl = vagForlustLangs(s, r, l.n), utanTak = l.n ? Math.max(0, l.n - RESA.talt * Math.floor(sl.pack.talt ?? 0)) / l.n : 0, led = folk.find(p => p.id === sl.ledare) ?? folk[0];
  const vo = { rutor: f ? r.slice(0, 1) : r, t0: t, n: l.n, klunkar: b?.fulla ?? fullaKlunkar(sl.pack), vatska: b?.vatska ?? 1, matt: b?.matt, halsa, stanna: ute ? stannarFor(sl) * 24 : (f?.stay ?? 0) * 24, hem: ute || !!f, fs: fardsatt(sl), ork: b?.ork ?? 1, utan: utanTak, forlust: fl.tim, matForlust: fl.mat };
  const vet = letaVet(s, { rutor: r, sedda: seddVag(s, vag, pos, ute, slHem(s, sl), slMal(s, sl), fardsatt(sl)), kanda: led ? kandaTrakter(s, led) : [], n: folk.length, samla: basta(s, sl, 'samla'), t });
  return { n: l.n, kvar: l.kvar, varde: l.varde, gang: f ? f.dygn : Math.max(0, l.kvar - (ute ? stannarFor(sl) : 0)), vet, har: f ? f.har : har, fart: Math.max(0.05, sallskapFart(s, sl)) / orkFart(sl), vo, arb: sl.letaArb, vb: f && frammeBas(s, r) };
}
// rutorna de gått över på resan: vägen hit, och på väg hem också vägen de gick dit
export function seddVag(s: State, vag: readonly number[], pos: number, ut: boolean, hem: { x: number; y: number } | undefined, mal: { x: number; y: number } | undefined, fs: Fardsatt): readonly number[] {
  const v = varldMark(s), har = vag.slice(0, pos + 1), dit = !ut && v && hem && mal ? vagDygn(s, hem.y * v.w + hem.x, mal.y * v.w + mal.x, fs)?.rutor : undefined;
  return dit ? [...dit, ...har] : har;
}
// läget ledaren väger letandet i, för huvudbyns sällskap (letaVal) och världens färder (fardLetaVal i fardresa.ts): n resenärer, kvar
// dygn av resan och gang av dem i gång, det ledaren vet om marken (letaVet), har portioner i packningen, farten utan orken, resten av
// resan för vattenLangsVagen, det resan är värd när de når målet (varde) och det som redan är på väg att hittas (arb)
export interface LetaLage { n: number; kvar: number; varde?: number; gang: number; vet?: LetaVet; har: number; fart: number; vo: Omit<VattenResa, 'fart' | 'mat'>; arb?: number; vb?: VagBas } // vb: vägen hem för den som är framme (frammeBas)
export interface LetaAndel { a: number; sc: number; fynd: number; brist: number; skada: number; fram: number; langre: number; plan?: LetaPlan } // plan: letandet för vattenLangsVagen; brist: portionerna som saknas, skada: av törst och svält, fram: den fram till målet, langre: dygnen resan blir längre
export function letaValAv(s: State, x: LetaLage, vb = x.vb ?? vagBas(s, x.vo)): LetaAndel[] {
  const { n, kvar, gang, vet, har, fart, vo } = x;
  const per = n * matPerResenar(), ut = vet?.mark(vo.rutor) ?? [], hem = vb?.hem && vet?.mark(vb.hem), byt = RESA.letaOmTim / 24;
  const utfall = (a: number, sedan: number): LetaAndel => {
    const g1 = Math.min(byt, gang / letaFartAv(a)), g2 = Math.max(0, gang - g1 * letaFartAv(a)) / letaFartAv(sedan), langre = Math.max(0, g1 + g2 - gang); // dygnen fram till byt och därefter
    const plan = vet && (a || sedan) ? { a, sedan, byt: vo.t0 + byt * DAY, kraft: vet.kraft, ut, hem, arb: x.arb } : undefined;
    const { skada, fram, hittat: fynd } = vo.rutor.length ? vattenLangsVagen(s, { ...vo, fart, mat: har, leta: plan }, vb) : { skada: 0, fram: 0, hittat: 0 }; // av törst och svält på resten av vägen
    const behov = per * (kvar + langre), brist = Math.max(0, behov - har - fynd);
    return { a, fynd, brist, skada, fram, langre, plan, sc: -RESA.behovVarde * (behov - (1 - skada) * (behov - brist)) - n * RESA.lamnaKost * skada - (x.varde ?? 0) * fram - langre * n * RESA.tidKost };
  };
  // det som inte väntas bli en hel portion är ingen mat: då är letandet bara att gå långsamt
  const ger = (q: LetaAndel) => !q.a || q.fynd > 0;
  return LETA_ANDELAR.flatMap(a => (a ? [utfall(a, 0), utfall(a, a)] : [utfall(0, 0)]).filter(ger).sort((p, q) => q.sc - p.sc).slice(0, 1)).sort((p, q) => q.sc - p.sc || p.a - q.a);
}
// dagboken när sällskapet eller färden börjar leta
export const letaText = (a: number) => a >= 1 ? 'Letar mat längs vägen hela dagen.' : `Letar mat längs vägen ${a >= 0.75 ? 'större delen' : a >= 0.5 ? 'halva' : 'en del'} av dagen.`;
function letaVag(s: State, sl: Sallskap, t: number) {
  const a = letaVal(s, sl, t)[0]?.a ?? 0, fore = sl.leta ?? 0;
  sl.leta = a || undefined; sl.letaNasta = t + RESA.letaOmTim * HOUR;
  if (a > 0 && !fore) dagbok(s, sl, 'mat', letaText(a), t);
}
// en bit av dagen: det sällskapet letar fram läggs i packningen i hela portioner
function letaBit(s: State, sl: Sallskap, t: number, dt: number) {
  const a = letaNu(sl, t);
  if (a <= 0 || !isLight(t) || (sl.skede === 'framme' && !((sl.letaHel ?? 0) > t))) return;
  sl.letaArb = (sl.letaArb ?? 0) + a * dt / HOUR * letaTakt(s, sl, t);
  const m = Math.floor(sl.letaArb + 1e-9);
  if (m < 1) return;
  sl.letaArb -= m; sl.pack.bar = (sl.pack.bar ?? 0) + m;
  count(s, 'resa letade fram', m);
}

// ---------- när maten tar slut (steg 11.5.15, Flera samhällen: Farten i tal) ----------
// Har sällskapet ingen mat kvar och är hungrigt väger ledaren fyra utvägar i registret MATSLUT med en poäng: värdet av det
// som återstår av resan (resans väntade värde, eller inget om sällskapet vänder) minus hungern (dygnen utan mat gånger
// resenärerna gånger RESA.hungerKost), minus svälten och törsten längs vägen (matUtfall) och det utvägen kostar. Hungern väger tyngre för en ledare med empati och som tycker
// om de andra. Att leta kostar tid och ger det väntade fyndet, att vända gör vägen kortare men resan värdelös, att slakta ett
// packdjur ger köttet (som vid slaktbänken) men kostar djuret, och att hungra kostar bara hungern. Ledaren väger igen efter
// RESA.matOmTim timmar om maten fortfarande är slut. Ett dygn helt utan mat drar ork (RESA.orkSvalt), så att farten sjunker.
export interface MatLage { n: number; kvar: number; hem: number; hk: number; varde: number; ut?: Record<string, MatUtfall>; djur?: { id: number; kott: string; m: number; varde: number }; gjort?: number; framme?: { stay: number; dygn: number; saknas: number; byte: number; vantan: MatVantan } } // gjort: så stor del av tiden på platsen som gått, för den som går därifrån i förtid; framme: läget i byn (steg 16.3.558)
// utvägens utfall för resten av resan: dygnen utan mat, den väntade skadan av svält och törst på hela resan och fram till målet (fram), och dygnen resan blir längre
export interface MatUtfall { utan: number; skada: number; fram: number; langre: number }
export interface MatslutDef { namn: string; kvar?: true /* den som är framme blir kvar efter valet; de andra utvägarna gäller vägen (steg 16.3.558) */; vantar?: true /* utvägen är att vänta på maten byn byter bort eller ger */; kan?: (l: MatLage, sl: Sallskap) => boolean; sc: (l: MatLage) => number; gor: (s: State, sl: Sallskap, l: MatLage, t: number) => void }
const matDygn = (l: MatLage, m: number) => m / Math.max(1, l.n * matPerResenar()); // dygn som m portioner räcker sällskapet
// det d dygn utan mat kostar sällskapet (steg 15.2.14): hungern per dygn, och döden när svälten varar längre än kroppen klarar. Från
// hungrig tar mättnaden slut på KROPP.hungrig av KROPP.hungerTim, och sedan tar svälten hälsan på KROPP.svaltTim timmar (som på
// vägen, kroppBarResan); den del av dem som väntas dö kostar som att lämna en (RESA.lamnaKost), som i fardRisk och letaVal
export const svaltDod = (d: number) => clamp((d * 24 - KROPP.hungrig * KROPP.hungerTim) / KROPP.svaltTim, 0, 1);
// det en utväg kostar: ut är utfallet räknat längs vägen (matUtfall), och utan det dygnen utan mat (d) för sig
const hungerKostAv = (l: MatLage, id: string, d: number) => { const u = l.ut?.[id] ?? { utan: d, skada: svaltDod(d), fram: 0, langre: 0 }; return u.utan * l.n * l.hk + l.n * RESA.lamnaKost * u.skada + u.langre * l.n * RESA.tidKost; };
// resans värde, som bara de som når målet får
const vardeFram = (l: MatLage, id: string) => l.varde * (1 - (l.ut?.[id]?.fram ?? 0));
export const MATSLUT: Record<string, MatslutDef> = {
  hungra: { namn: 'Hungra', sc: l => vardeFram(l, 'hungra') - hungerKostAv(l, 'hungra', l.kvar), gor: (s, sl, _l, t) => dagbok(s, sl, 'mat', 'Maten tog slut; sällskapet går vidare hungrigt.', t) },
  leta: {
    // samma letande som längs vägen (steg 15.1.90), med hela dagen, vägt med samma uträkning (letaValAv, steg 16.3.557)
    namn: 'Leta mat', kan: l => !!l.ut?.leta, sc: l => vardeFram(l, 'leta') - hungerKostAv(l, 'leta', l.kvar),
    gor: (s, sl, _l, t) => {
      sl.letaHel = letaHelTill(t);
      count(s, 'resa letade mat'); dagbok(s, sl, 'mat', `Maten tog slut; sällskapet letar mat hela dagen.`, t);
    },
  },
  vanda: {
    // den som är framme i en by kan gå innan tiden där är slut, och har då fått den del av resans värde som tiden gett (steg 16.3.558)
    namn: 'Vända hem', kan: (l, sl) => (sl.skede === 'ute' || !!l.framme) && (!l.ut || !!l.ut.vanda), sc: l => l.varde * (l.gjort ?? 0) - hungerKostAv(l, 'vanda', l.hem),
    gor: (s, sl, _l, t) => { if (sl.skede === 'framme') franFramme(s, sl, t); else vandHem(s, sl); count(s, 'resa vände'); dagbok(s, sl, 'ut', 'Maten tog slut; sällskapet vände hem.', t); },
  },
  stanna: {
    // framme i en by där de kan byta till sig mat eller få den (steg 16.3.558): dygnen de väntar kostar, och maten de då får räknas hem
    namn: 'Stanna', kvar: true, vantar: true, kan: l => !!l.ut?.stanna, sc: l => vardeFram(l, 'stanna') - hungerKostAv(l, 'stanna', l.kvar),
    gor: (s, sl, _l, t) => {
      if (sl.vantaMat === undefined) { count(s, 'resa stannar för mat'); dagbok(s, sl, 'mat', 'Maten räcker inte hem; sällskapet stannar och ber om mat.', t); }
      sl.vantaMat = t + RESA.matOmTim * HOUR;
    },
  },
  slakta: {
    namn: 'Slakta ett packdjur', kvar: true, kan: l => !!l.djur, sc: l => vardeFram(l, 'slakta') - hungerKostAv(l, 'slakta', Math.max(0, l.kvar - matDygn(l, l.djur!.m))) - l.djur!.varde,
    gor: (s, sl, l, t) => {
      const d = (s.tamdjur ?? []).find(x => x.id === l.djur!.id);
      if (!d) return;
      const med = resenarer(s, sl); djurDodat(s, med, tamArt(d.art).slaktas, { ord: tamArt(d.art).ord, folk: med, now: t }); // (steg 16.3.322)
      d.dog = t; sl.djur = sl.djur.filter(id => id !== d.id);
      sl.pack[l.djur!.kott] = (sl.pack[l.djur!.kott] ?? 0) + l.djur!.m;
      count(s, 'resa slaktade'); dagbok(s, sl, 'mat', `Maten tog slut; slaktade ${tamArt(d.art).ord[3]} och fick ${antal(l.djur!.m, l.djur!.kott)}.`, t);
    },
  },
};
export const MATSLUT_IDS = Object.keys(MATSLUT);
// läget när maten tagit slut: dygnen kvar av resan och hem härifrån, hungerns vikt, resans värde, väntat fynd och djuret
export function matLage(s: State, sl: Sallskap, t = s.now): MatLage {
  const folk = resenarer(s, sl), n = Math.max(1, folk.length), led = folk.find(p => p.id === sl.ledare) ?? folk[0];
  const v = varldMark(s), hem = slHem(s, sl), mal = slMal(s, sl);
  const lage = sallskapLage(s, sl), nu = v && sl.ruta !== undefined ? { x: sl.ruta % v.w, y: Math.floor(sl.ruta / v.w) } : hem;
  const tillbaka = hem && mal ? dygnDit(s, { x: mal.x, y: mal.y }, { x: hem.x, y: hem.y }) : 0;
  const harifran = hem && nu ? dygnDit(s, nu, { x: hem.x, y: hem.y }) : 0;
  const f = sl.skede === 'framme' ? frammeLage(s, sl, t) : undefined, vantan = f && frammeVantan(s, sl, f);
  const framme = f?.r && vantan ? { stay: f.stay, dygn: f.dygn, saknas: f.saknas, byte: matByte(s, f.r, betalSaker(s, sl, f.r), f.saknas, sl.matKopt ?? 0).m, vantan } : undefined;
  const kvar = f ? f.stay + f.dygn : sl.skede === 'hemat' ? (lage?.kvar ?? harifran) : (lage?.kvar ?? 0) + stannarFor(sl) + tillbaka;
  const andra = folk.filter(p => p !== led), tycke = led && andra.length ? andra.reduce((a, p) => a + getRel(s, led, p).op, 0) / andra.length : 0;
  const hk = RESA.hungerKost * (led ? Math.max(0, 1 + RESA.matEmpati * (stat(led, 'empati', s.now) - 10) / 10) : 1) * Math.max(0, 1 + RESA.matTycke * tycke / 100);
  let djur: MatLage['djur'];
  for (const d of (s.tamdjur ?? []).filter(x => sl.djur.includes(x.id) && x.dog === undefined)) {
    const e = Object.values(DJUR).find(x => 'kott' in x && x.sak === tamArt(d.art).slaktas) as { kott: string; slakt: Record<string, number> } | undefined;
    if (!e) continue; // hästen slaktas inte
    const varde = tamVarde(d.art), m = e.slakt[e.kott] ?? 0;
    if (m > 0 && (!djur || varde / m < djur.varde / djur.m)) djur = { id: d.id, kott: e.kott, m, varde }; // det billigaste köttet
  }
  return { n, kvar: Math.round(kvar * 100) / 100, hem: Math.round((f ? f.dygn : sl.skede === 'ute' ? harifran : kvar) * 100) / 100, hk, varde: sl.varde ?? RESA.seVarde, djur, ...framme ? { framme, gjort: clamp((t - (sl.framme ?? t)) / DAY / Math.max(1e-9, stannarFor(sl)), 0, 1) } : {} };
}
// vägen hem härifrån för den som väger att vända (vagFraga: inget sparas i världen)
export const hemVag = (s: State, fran: number | undefined, hem: number, fs: Fardsatt): { rutor: readonly number[]; kostnad: number } | undefined =>
  fran === undefined || !varldMark(s) ? undefined : fran === hem ? { rutor: [fran], kostnad: 0 } : vagFraga(s, fran, hem, fs);
export const hemVagen = (s: State, fran: number | undefined, hem: number, fs: Fardsatt) => hemVag(s, fran, hem, fs)?.rutor;
// utfallet av varje utväg, räknat timme för timme längs vägen med samma uträkning som letandet längs vägen (letaValAv, vattenLangsVagen):
// den längre restiden, törsten och svälten på vägen, maten som finns kvar och det letandet ger. hemVag: vägen hem härifrån
// framme: maten byn väntas ge under tiden där räknas med, den som går genast får ingen, och den som stannar får mer (stannaTid)
export function matUtfall(s: State, l: MatLage, x0: LetaLage, hemVag?: readonly number[]): Record<string, MatUtfall> {
  const fr = l.framme, x = fr ? { ...x0, har: x0.har + fr.byte + vantadMat(fr.vantan, fr.stay) } : x0;
  const per = l.n * matPerResenar(), val = letaValAv(s, x), ut: Record<string, MatUtfall> = {}, satt = (id: string, v: LetaAndel) => { ut[id] = { utan: v.brist / per, skada: v.skada, fram: v.fram, langre: v.langre }; };
  satt('hungra', val.find(q => q.a === 0)!);
  const leta = val.find(q => q.a === 1);
  if (leta) satt('leta', leta);
  if (hemVag) satt('vanda', letaValAv(s, { ...x, kvar: l.hem, gang: l.hem, varde: 0, vo: { ...x.vo, rutor: hemVag, hem: false, stanna: 0 } })[0]!);
  if (fr) {
    satt('vanda', letaValAv(s, { ...x0, kvar: l.hem, vo: { ...x0.vo, stanna: 0 } })[0]!);
    const t = stannaTid(Math.max(0, fr.saknas - fr.byte - vantadMat(fr.vantan, fr.stay)), l.n, { ger: fr.vantan.ger, over: Math.max(0, fr.vantan.over - vantadMat(fr.vantan, fr.stay)) });
    if (t && fr.saknas > 0) { const v = letaValAv(s, { ...x, har: x.har + t.mat, kvar: x.kvar + t.dygn, vo: { ...x.vo, stanna: (x.vo.stanna ?? 0) + t.dygn * 24 } })[0]!; satt('stanna', { ...v, langre: v.langre + t.dygn }); }
  }
  if (l.djur) satt('slakta', letaValAv(s, { ...x, har: x.har + l.djur.m })[0]!);
  return ut;
}
// poängen för varje utväg som går
export function matslutVal(s: State, sl: Sallskap, t = s.now) {
  const l = matLage(s, sl, t), v = varldMark(s), hem = slHem(s, sl);
  l.ut = matUtfall(s, l, letaLage(s, sl, l, t), sl.skede === 'ute' && v && hem ? hemVagen(s, sl.ruta, hem.y * v.w + hem.x, fardsatt(sl)) : undefined);
  return { l, val: MATSLUT_IDS.filter(id => MATSLUT[id]!.kan?.(l, sl) ?? true).map(id => ({ id, sc: MATSLUT[id]!.sc(l) })).sort((a, b) => b.sc - a.sc) };
}
function matSlut(s: State, sl: Sallskap, t: number) {
  const { l, val } = matslutVal(s, sl, t), bast = val[0];
  if (!bast) return;
  MATSLUT[bast.id]!.gor(s, sl, l, t);
}
// sällskapet vänder och går hem från rutan det står på
export function vandHem(s: State, sl: Sallskap) {
  const vl = s.varld, v = varldMark(s), hem = slHem(s, sl);
  sl.skede = 'hemat';
  if (!vl || !v || !hem || sl.ruta === undefined) return;
  const vag = sl.ruta !== hem.y * v.w + hem.x ? vagMellan(vl, v, sl.ruta, hem.y * v.w + hem.x, fardsatt(sl), s.now) : undefined;
  sl.vag = vag ? { fran: vag.fran, till: vag.till, steg: vag.steg } : undefined; sl.pos = 0; sl.gang = 0;
  if (!vag) hemkomst(s, sl, s.now); // redan vid byn (eller ingen väg): hemma
}

// ---------- sjukdom och olycka på vägen (steg 11.5.16, Flera samhällen: Vägens händelser i tal) ----------
// Resenärernas kroppar räknas på vägen som hemma: blödningen, läkningen, infektionen och sjukdomen (halsaSteg och sjukSteg), men
// inget hamnar på byns karta. Vården är densamma som i byn (VARD) med materialet ur sällskapets packning i stället för byns
// förråd (vardKalla): den resenär som kan läkekonsten bäst vårdar de andra, och den skadade sig själv i det som går att göra
// själv. På vägen görs det som går med händerna och packningen; det som kräver byn (salvan, nålen, amputationen) väntar.
export const VAGVARD = ['avsnora', 'dra_ut', 'trycka', 'forband', 'byta', 'lossa', 'satta', 'spala', 'skolja']; // avsnörningen lossas när förbandet ligger (steg 15.1.102)
function kropparPaVagen(s: State, sl: Sallskap, t: number, dt: number) {
  const folk = resenarer(s, sl);
  if (!folk.some(p => p.skador?.length || p.sjuk)) return;
  const sek = dt / SEC, natt = !isLight(t);
  for (const p of folk) {
    if (!p.skador?.length && !p.sjuk) continue;
    vardaPaVagen(s, sl, p, folk);
    const sjukDod = sjukSteg(s, p, sek, natt, !natt && sl.skede !== 'framme');
    if (sjukDod) { dorPaVagen(s, sl, p, SJUK_DOD[sjukDod], t); continue; }
    const dod = halsaSteg(s, p, sek);
    if (dod) dorPaVagen(s, sl, p, dod, t);
  }
}
// den som kan läkekonsten bäst vårdar q med det som finns i packningen
export function vardaPaVagen(s: State, sl: Sallskap, q: Person, folk = resenarer(s, sl)) {
  if (!q.skador?.length) return;
  const andra = folk.filter(g => g !== q && kanGa(g)), g = andra.length ? andra.reduce((a, b) => (b.skill.lakekonst ?? 0) > (a.skill.lakekonst ?? 0) ? b : a) : q;
  vardKalla.pack = sl.pack; vardKalla.rader = VAGVARD.map(k => VARD[k]!);
  let gjorde = false;
  try {
    for (const w of [...q.skador ?? []]) for (const k of VAGVARD) {
      const v = VARD[k]!;
      if (v.krav(s, q, w, g) && vardKan(s, g, v, q, w)) { vardGor(s, g, q, w, k); gjorde = true; }
    }
  } finally { vardKalla.pack = undefined; vardKalla.rader = undefined; }
  if (!gjorde) return;
  count(s, 'resa vård');
  ova(s, g, 'lakekonst', HALSA.lakeOvning);
}
// en resenär dör på vägen: hen dör som hemma (die), men kroppen ligger inte på byns karta; sällskapet går vidare utan hen
export function dorPaVagen(s: State, sl: Sallskap, p: Person, orsak: Dodsorsak, t: number) {
  if (!alive(p) || p.dodVag) return;
  p.dodVag = { orsak, t }; p.sjuk = undefined;
  if (sl.ledare === p.id) { const ny = resenarer(s, sl)[0]; if (ny) sl.ledare = ny.id; } // den som är kvar leder
  if (sl.buren) { sl.buren = sl.buren.filter(b => b[0] !== p.id); if (!sl.buren.length) delete sl.buren; }
  count(s, 'resa död'); resDod(s, sl);
  dagbok(s, sl, 'dod', `${p.name} dog ${DODSORSAKER[orsak].text} på vägen.`, t);
  // de andra begraver hen vid leden
  const vl = s.varld;
  if (vl && sl.ruta !== undefined && resenarer(s, sl).length) {
    (vl.gravar ??= []).push({ ruta: sl.ruta, vem: p.id, namn: p.name, t });
    count(s, 'resa begravd');
    dagbok(s, sl, 'dod', `${p.name} begravdes vid leden.`, t);
  }
}

// ---------- den som inte kommer hem (steg 11.5.18, Flera samhällen: Andelarna i tal) ----------
// Den som dör på vägen är död för sällskapet men inte för byn: hen begravs vid leden (en grav på världskartan), och dödsfallet
// räknas i byn (die i liv.ts: arvet, sorgen, krönikan) först när beskedet kommer, när någon från sällskapet kommer hem. Kommer
// ingen hem räknas resenärerna som försvunna när tre gånger den väntade tiden gått (RESA.forsvunnen), och sällskapet är borta.
export interface VagGrav { ruta: number; vem: number; namn: string; t: number }
function beskedet(s: State, sl: Sallskap, orsak?: Dodsorsak) {
  for (const id of sl.medl) {
    const p = s.people.find(q => q.id === id);
    if (!p || !alive(p) || (!p.dodVag && !orsak)) continue;
    const t = p.dodVag?.t ?? s.now, o = (p.dodVag?.orsak ?? orsak) as Dodsorsak;
    p.dodVag = undefined;
    die(s, p, o); p.died = Math.min(t, s.now); // hen dog när hen dog, även om byn får veta det nu
    count(s, 'resa besked');
  }
}
// den väntade tiden för resan, i dygn: dit och hem och tiden framme
export function vantadDygn(s: State, sl: Sallskap) {
  const hem = slHem(s, sl), mal = slMal(s, sl);
  return (hem && mal ? 2 * dygnDit(s, { x: hem.x, y: hem.y }, { x: mal.x, y: mal.y }) : 0) + stannarFor(sl);
}
// den saknade (steg 11.8.6, vilsegang.ts): kroken väger om någon hemma utlyser en vilsegång, och mötet säger när sällskapet hittas
export const SAKNADKROK: { koll?: (s: State, sl: Sallskap) => void; mots?: (s: State, a: Sallskap, b: Sallskap, t: number) => void; fard?: (s: State, sl: Sallskap, f: import('./byhandling').RadFard, t: number) => void } = {};
function forsvunnet(s: State, sl: Sallskap, hittad?: string) {
  if (!hittad && s.now - sl.borjan < RESA.forsvunnen * Math.max(1, vantadDygn(s, sl)) * DAY) return;
  const namn = resenarNamn(s, sl);
  beskedet(s, sl, 'forsvunnen');
  sl.skede = 'forsvunnet'; sl.t = s.now; resSlut(s, sl, s.now, 0, true);
  if (s.tamdjur && sl.djur.length) s.tamdjur = s.tamdjur.filter(d => !(sl.djur.includes(d.id) && d.ute !== undefined)); // djuren som följde med är borta med sällskapet
  count(s, 'resa försvunnet');
  const text = hittad ? `${hittad} hittade ${namn} döda vid leden till ${malNamn(s, sl)}.` : `${namn} kom aldrig hem från ${RESMAL[sl.skal].namn.toLowerCase()} till ${malNamn(s, sl)} och räknas som försvunna.`;
  log(s, text, 'world', sl.medl);
  notis(s, 'resa', text, sl.medl, undefined, { resa: sl.id });
}
// sällskapet där alla dött hittas av dem som letar (steg 11.8.6): beskedet kommer hem med dem
export const hittadDod = (s: State, sl: Sallskap, av: string) => forsvunnet(s, sl, av);
export const resenarNamn = (s: State, sl: Sallskap) => { const n = sl.medl.map(id => s.people.find(p => p.id === id)?.name).filter(Boolean) as string[]; return n.length > 1 ? `${n.slice(0, -1).join(', ')} och ${n[n.length - 1]}` : n[0] ?? 'Sällskapet'; };

// ---------- när någon blir långsam (steg 11.5.17, Flera samhällen: Farten i tal) ----------
// Sällskapet går i den långsammaste medlemmens fart. Blir någon långsam (under RESA.langsam, t.ex. med skadade ben) väger
// ledaren utvägarna i registret UTVAGAR med en poäng, som när maten tar slut: värdet av det som återstår av resan minus tiden
// det tar (dygnen gånger resenärerna gånger RESA.tidKost) minus det utvägen kostar. Varje utväg prövas med den fart den ger
// (sallskapFart med FartOm). Att lämna någon kostar efter ledarens empati och vad hen tycker om personen. Det som släpps blir
// en gömma på världskartan, som ligger kvar RESA.gommaDygn dygn. Den som bärs går själv igen när den inte längre är långsam.
export interface Gomma { ruta: number; saker: Record<string, number>; t: number; by: number }
export interface UtvagLage { n: number; varde: number; kvar: number; hem: number; f0: number; langsam: Person; led?: Person; slapp: Record<string, number>; slappVarde: number }
export interface UtvagDef { namn: string; kan?: (s: State, sl: Sallskap, l: UtvagLage) => boolean; om?: (s: State, sl: Sallskap, l: UtvagLage) => FartOm; kost?: (s: State, sl: Sallskap, l: UtvagLage) => number; gor: (s: State, sl: Sallskap, l: UtvagLage, t: number) => void }
const bara = (sl: Sallskap, l: UtvagLage, hur: BurenSatt): FartOm => ({ buren: [...(sl.buren ?? []), [l.langsam.id, hur]] });
const bars = (sl: Sallskap, id: number) => sl.buren?.some(b => b[0] === id);
// ett djur som kan bära en människa till (lasten räknas i lastFart)
const barDjurFor = (s: State, sl: Sallskap) => sl.djur.some(id => barDjur(s, id) >= RESA.personVikt);
export const UTVAGAR: Record<string, UtvagDef> = {
  fortsatta: { namn: 'Fortsätta', gor: (s, sl, l, t) => dagbok(s, sl, 'ut', `${l.langsam.name} går långsamt; sällskapet går i ${hans(l.langsam)} takt.`, t) },
  vagn: {
    namn: 'Åka på vagnen', kan: (_s, sl) => sl.fordon.length > 0, om: (_s, sl, l) => bara(sl, l, 'vagn'),
    gor: (s, sl, l, t) => { (sl.buren ??= []).push([l.langsam.id, 'vagn']); dagbok(s, sl, 'ut', `${l.langsam.name} går långsamt och får åka på vagnen.`, t); },
  },
  djur: {
    namn: 'Rida på ett djur', kan: (s, sl) => barDjurFor(s, sl), om: (_s, sl, l) => bara(sl, l, 'djur'),
    gor: (s, sl, l, t) => { (sl.buren ??= []).push([l.langsam.id, 'djur']); dagbok(s, sl, 'ut', `${l.langsam.name} går långsamt och får sitta på ett av djuren.`, t); },
  },
  bar: {
    namn: 'Bära på en bår', kan: (s, sl, l) => resenarer(s, sl).filter(p => p !== l.langsam && !bars(sl, p.id) && kanGa(p) && personFart(s, p) >= RESA.langsam).length >= 2 && !sl.buren?.some(b => b[1] === 'bar'),
    om: (_s, sl, l) => bara(sl, l, 'bar'),
    gor: (s, sl, l, t) => { (sl.buren ??= []).push([l.langsam.id, 'bar']); dagbok(s, sl, 'ut', `${l.langsam.name} går långsamt; två bär ${honom(l.langsam)} på en bår.`, t); },
  },
  slappa: {
    namn: 'Släppa utrustning', kan: (_s, _sl, l) => Object.keys(l.slapp).length > 0, om: (_s, sl, l) => { const pack = { ...sl.pack }; for (const [k, n] of Object.entries(l.slapp)) { pack[k] = (pack[k] ?? 0) - n; if (pack[k]! <= 0) delete pack[k]; } return { pack }; },
    kost: (_s, _sl, l) => l.slappVarde,
    gor: (s, sl, l, t) => {
      const vl = s.varld;
      if (!vl || sl.ruta === undefined || !Object.keys(l.slapp).length) return;
      for (const [k, n] of Object.entries(l.slapp)) tappa(sl, k, n);
      GOMMAKROK.lagg?.(s, sl, { ...l.slapp }, t); // en gömma i världen som de minns (steg 12.1.9, gomma.ts)
      dagbok(s, sl, 'ut', `Lasten var för tung; sällskapet gömde ${sakLista(l.slapp)} vid vägen.`, t);
    },
  },
  rasta: {
    namn: 'Rasta', kan: (_s, sl) => (sl.behov?.ork ?? 1) < RESA.orkFartFran, om: () => ({ ork: 1 }), kost: (_s, _sl, l) => RESA.rastTim / 24 * l.n * RESA.tidKost,
    gor: (s, sl, _l, t) => { sl.forlorat = (sl.forlorat ?? 0) + RESA.rastTim; behovOf(sl).ork = 1; dagbok(s, sl, 'ut', `Sällskapet rastade i ${spelTid(RESA.rastTim * HOUR)} för att vila upp sig.`, t); },
  },
  vanda: {
    namn: 'Vända hem', kan: (_s, sl) => sl.skede === 'ute', kost: (_s, _sl, l) => l.varde + l.hem / Math.max(1e-9, l.f0) * l.n * RESA.tidKost - l.kvar / Math.max(1e-9, l.f0) * l.n * RESA.tidKost, // resan ger inget, och vägen hem kostar i stället
    gor: (s, sl, l, t) => { vandHem(s, sl); count(s, 'resa vände'); dagbok(s, sl, 'ut', `${l.langsam.name} går för långsamt; sällskapet vände hem.`, t); },
  },
  lamna: {
    namn: 'Lämna personen', kan: (_s, sl, l) => l.langsam.id !== sl.ledare && l.n >= 2, om: (_s, _sl, l) => ({ utan: l.langsam.id }),
    kost: (s, _sl, l) => RESA.lamnaKost * (l.led ? Math.max(0, 1 + RESA.lamnaEmpati * (stat(l.led, 'empati', s.now) - 10) / 10) * Math.max(0, 1 + RESA.lamnaTycke * getRel(s, l.led, l.langsam).op / 100) : 1),
    gor: (s, sl, l, t) => lamnaKvar(s, sl, l.langsam, t),
  },
};
export const UTVAG_IDS = Object.keys(UTVAGAR);
// läget när någon är långsam: den långsammaste som går själv, dygnen kvar (i fart 1) och hem, och det som kan släppas
export function utvagLage(s: State, sl: Sallskap, t = s.now): UtvagLage | undefined {
  const folk = resenarer(s, sl).filter(p => !bars(sl, p.id)), langsam = folk.reduce<Person | undefined>((a, p) => !a || personFart(s, p) < personFart(s, a) ? p : a, undefined);
  if (!langsam) return undefined;
  const m = matLage(s, sl, t), f0 = sallskapFart(s, sl);
  const vagKvar = sl.skede === 'hemat' ? m.kvar : m.kvar - stannarFor(sl); // dygnen i gång, utan tiden framme
  // det som kan släppas: allt i packningen, en sak i taget, den som kostar minst per vunnen marginal (bärförmågan minus lasten,
  // med den prövade packningen: en packsadel som släpps tar djurets lass med sig) först, tills lasten inte bromsar (steg
  // 12.1.250). Maten, vattnet, fodret och tälten är värda mycket (RESA.behovVarde) så länge de behövs för dygnen som återstår
  // (steg 12.1.145), annars bara sitt grundvärde
  const slapp: Record<string, number> = {}; let slappVarde = 0;
  const pack = { ...sl.pack }, behov = resBehov(sl, m.kvar, resenarer(s, sl).length);
  const kostar = (k: string) => grundvarde(k) + (behovKvar(pack, behov, k) ? RESA.behovVarde : 0);
  const marg = (pk: Record<string, number>) => { const l = lastLage(s, sl, { pack: pk }); return l.bar - l.vikt; };
  while (lastFart(s, sl, { pack }) < 1) {
    let bast: string | undefined, bv = Infinity;
    const m0 = marg(pack);
    for (const k of Object.keys(pack).sort()) {
      if ((pack[k] ?? 0) < 1) continue;
      const vinst = marg({ ...pack, [k]: pack[k]! - 1 }) - m0;
      if (vinst <= 1e-9) continue;
      const v = kostar(k) / vinst;
      if (v < bv) { bv = v; bast = k; }
    }
    if (!bast) break;
    slappVarde += kostar(bast); pack[bast]! -= 1; slapp[bast] = (slapp[bast] ?? 0) + 1;
  }
  if (lastFart(s, sl, { pack }) < 1) { for (const k of Object.keys(slapp)) delete slapp[k]; slappVarde = 0; } // hjälper det inte släpps inget
  return { n: folk.length + (sl.buren?.length ?? 0), varde: m.varde, kvar: Math.max(0, vagKvar * f0), hem: m.hem * f0, f0, langsam, led: resenarer(s, sl).find(p => p.id === sl.ledare), slapp, slappVarde };
}
// det resan behöver för dygnen som återstår (steg 12.1.145): maten (portionerna i alla sorter tillsammans), en behållare för
// vatten per resenär (alla sakerna med klunkar tillsammans, steg 16.3.140), fodret till djuren och tälten
export function resBehov(sl: Sallskap, dygn: number, n: number): Record<string, number> {
  return { mat: Math.ceil(n * matPerResenar() * dygn - 1e-9), vatten: n, torrgras: Math.ceil(sl.djur.length * RESA.foderPerDygn * dygn - 1e-9), talt: Math.ceil(n / RESA.talt) };
}
// behövs den sista av sakerna k i packningen för resan, så att den inte går att släppa utan att något saknas?
function behovKvar(pack: Record<string, number>, behov: Record<string, number>, k: string) {
  if (FOOD.includes(k)) return FOOD.reduce((a, q) => a + Math.floor(pack[q] ?? 0), 0) <= (behov.mat ?? 0);
  if (klunkarAv(k) > 0) return karlIPack(pack) <= (behov.vatten ?? 0);
  return k in behov && Math.floor(pack[k] ?? 0) <= behov[k]!;
}
// poängen för varje utväg som går: resans värde minus dygnen i den fart utvägen ger minus det den kostar
export function utvagVal(s: State, sl: Sallskap, t = s.now) {
  const l = utvagLage(s, sl, t);
  if (!l) return undefined;
  const val = UTVAG_IDS.filter(id => UTVAGAR[id]!.kan?.(s, sl, l) ?? true).map(id => {
    const u = UTVAGAR[id]!, om = u.om?.(s, sl, l) ?? {}, f = sallskapFart(s, sl, om), n = om.utan !== undefined ? l.n - 1 : l.n;
    return { id, sc: l.varde - l.kvar / Math.max(1e-9, f) * n * RESA.tidKost - (u.kost?.(s, sl, l) ?? 0) };
  }).sort((a, b) => b.sc - a.sc || (a.id < b.id ? -1 : 1));
  return { l, val };
}
// varje bit: den som bärs och inte längre är långsam går själv, och är någon långsam väger ledaren utvägarna (högst var
// RESA.utvagOmTim timme)
function langsamma(s: State, sl: Sallskap, t: number) {
  if (sl.buren?.length) {
    sl.buren = sl.buren.filter(([id]) => { const p = s.people.find(q => q.id === id); return !!p && alive(p) && sl.medl.includes(id) && personFart(s, p) < RESA.langsam; });
    if (!sl.buren.length) delete sl.buren;
  }
  if (t < (sl.utvagNasta ?? 0)) return;
  const folk = resenarer(s, sl).filter(p => !bars(sl, p.id));
  if (!folk.some(p => personFart(s, p) < RESA.langsam)) return;
  sl.utvagNasta = t + RESA.utvagOmTim * HOUR;
  const v = utvagVal(s, sl, t), bast = v?.val[0];
  if (!v || !bast) return;
  count(s, `resa utväg ${UTVAGAR[bast.id]!.namn.toLowerCase()}`);
  UTVAGAR[bast.id]!.gor(s, sl, v.l, t);
}
// den långsamma lämnas: hen går hem ensam i sitt eget sällskap, med en del av maten och vattnet
function lamnaKvar(s: State, sl: Sallskap, p: Person, t: number) {
  const vl = s.varld;
  if (!vl) return;
  sl.medl = sl.medl.filter(id => id !== p.id);
  if (sl.buren) { sl.buren = sl.buren.filter(b => b[0] !== p.id); if (!sl.buren.length) delete sl.buren; }
  const ny = nyttSallskap(s, p, sl.mal, sl.skal);
  if (!ny) return;
  const b = behovOf(sl), sackar = karlIPack(sl.pack); // behållarna för vatten (sakerna med klunkar, steg 16.3.140)
  ny.skede = 'hemat'; ny.ruta = sl.ruta; ny.ut = sl.ut; ny.borjan = sl.borjan; ny.behov = { ...b, fulla: 0, foder: 0 };
  const n = resenarer(s, sl).length + 1;
  for (const k of [...FOOD, ...Object.keys(sl.pack).filter(q => klunkarAv(q) > 0)]) { const m = Math.floor((sl.pack[k] ?? 0) / n); if (m > 0) { tappa(sl, k, m); ny.pack[k] = m; } }
  const med = sackar ? Math.floor(Math.min(b.fulla, fullaKlunkar(sl.pack) + fullaKlunkar(ny.pack)) * karlIPack(ny.pack) / sackar) : 0; // vattnet i säckarna hen får
  ny.behov.fulla = med; b.fulla = Math.min(b.fulla - med, fullaKlunkar(sl.pack));
  vandHem(s, ny);
  count(s, 'resa lämnade');
  dagbok(s, sl, 'ut', `${p.name} gick för långsamt och lämnades att gå hem ensam.`, t);
  dagbok(s, ny, 'ut', `Lämnades av sällskapet och går hem ensam.`, t);
}
// gruvan sällskapet reser till (steg 12.2.13): målets sort, silvergruvan om målet inte är en järngruva
function gruvaFor(s: State, sl: Sallskap) { const q = slMal(s, sl); return q?.k === 'jarngruva' ? 'jarngruva' : 'silvergruva'; }
const gruvSakFor = (s: State, sl: Sallskap) => GRUVSAK[gruvaFor(s, sl)].sak;
