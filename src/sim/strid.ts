// Striden (fas 3, system 3.7). Grunden byggdes med testarenan (steg 3.7.5): en strid är två sidor av kämpar (Kampe) på en
//
// Ur den långa kodkartan (steg 16.1.47):
// Striden går `STRID.tempo` gånger långsammare än den räknas (steg 3.7.18): klockan `Strid.t` går `STRID.tick` per steg,
// medan allt i striden (slagen, stegen, blodet, orken) räknas med `STRID.tick / STRID.tempo`, så att en strid tar
// dubbelt så lång tid men slutar likadant. Kämparna: `personKampe` (en person i byn: anlagen, vapnet och kläderna hen
// har), `djurKampe` (en art med `strid` i DJUR i redskap.ts). `gralBlirSlagsmal` (ett gräl i samtal.ts, efter
// blodtörsten) och `lekSteg` (MEDAN för leka: kastlek övar Träffsäkerhet, och brottning med ett barn nära). Den som
// blivit ifatt utan vapen tar sedan alltid reservvapen (`reservAlltid`). Dimman (steg 3.7.11): `Strid.dimma` (från
// vädret, vader.ts) gör kast sämre som blåsten. Larmet ligger i rykten.ts (`LARM`, `larma`, `larmNu`): ett rop hörs inom
// `LARM.hor` rutor (längre på natten), förs vidare led för led och förvrängs på vägen; slagsmål i byn larmar, och ett
// utbrott kan ge falskt larm (humor.ts). Det kastade (steg 3.7.3): `kastat` sliter en slumpad del av hållbarheten för
// varje kast och kan få det att försvinna (oftare i högt gräs, skog, snö, vatten och på långa kast; blocket `KAST`), i
// jakten och i striden i byn. Krönikan (steg 3.7.16): `svartSkadad` (föll, eller en skada som är svår i personrutan);
// den som skadas svårt i ett slagsmål eller en lek skrivs i krönikan (`kronika` i historik.ts), döden skriver `die`.
// Balanstalen i blocken `STRID`, `SLAGSMAL` och `KAST`. Scenarierna `stridkronika`, `langsam`, `strid`, `slagsmal`,
// `avstand`, `knuff`, `hot`, `vapentycke`, `larm` och `ledarstrid` Steg 3.7.19: den som inte kan gå (`kanGaK`, benen och
// fötterna till HALSA.krypFel; djuren haltar bara) och träffas fälls med raden `kryper`, reser sig aldrig och `krypa`
// mot den närmaste vännen som står (stannar STRID.krypNara därifrån) eller mot sin kant, med GANG.krypFart;
// `Kampe.kryper` är rutorna och blir släpspåret i byn (STRID.krypBlod). Scenario `kryper`. `ga` flyttar aldrig någon
// närmare än STRID.kropp till en fiende som står (den hen går mot undantagen) eller in i en vägg (`Strid.hinder`,
// `Hinder` i rutor, från `Uppstallning.hinder`); är den raka vägen stängd prövas steg åt sidan (`VRID`), och bakom en
// vägg går man mot nästa synliga punkt på en väg som `vagRunt` letar fram (rutor om en halv ruta, med fienderna som står
// om det finns en väg förbi dem, annars fram till dem). Scenario `blockera`. En strid som pågår (`StridGang`, steg
// 6.6.10): uppställningen, fröet, blodet vid starten och de som kom till efter hand (`in`, med tiden); `spelaUpp` räknar
// den från början till en tid och `stegIGang` tar ett tidssteg med dem som kommer till (`laggTill`, händelsen `kommer`).
// `StridMinne` är en `StridGang`, så arenan visar också dessa strider likadant.
import { freeNear } from './byggnad';
import { gastVapenKrok, loggNamn } from './gast';
import { och, skada as skadaOrd, stor, tal } from './ord';
import { kronikaBer, loggBer, personFalt } from './berattelser';
// liten plats, med en avsikt (AVSIKTER) som avgör när den slutar. Den räknas i fasta tidssteg om STRID.tick sekunder
// (stridSteg), så att den blir likadan i levande läge och i snabbläget. Var och en väljer mål, går fram och slår när målet
// är inom räckhåll; ett slag träffar eller missar, och en träff hamnar på en kroppsdel (KROPPSDELAR i halsa.ts) och blir en
// skada (SKADOR i halsa.ts) efter vapnets slag (VAPEN: hugg, stick, slag eller bett), minus det kläderna tar (SKYDD).
// Smärtan och blodet fäller den skadade, och stridsmodet sjunker av skador tills man ger upp eller flyr. Allt som händer
// står i stridens egen logg (Strid.logg, raderna i STRIDHANDELSER), som sparas med striden och inte i händelseloggen, och
// stridRapport sammanfattar den. Slumpen är stridens egen följd (Strid.r): striden är en ren funktion av uppställningen och
// fröet, så att arenan kan köra om samma strid. När striden kommer in i byn (steg 3.7.2) tas fröet ur byns följd 'strid'.
// Smidigheten (steg 3.7.6) gör en kämpe snabbare och svårare att träffa, och blodtörsten (aggressionen, låg empati och dåligt
// humör, humor.ts) gör att man ger sig senare. Försvaret (steg 3.7.2): den som har den som slår som mål kan parera (med vapen
// bättre än med händerna) eller ducka (smidigheten); den som slåss med någon annan är inringad och försvarar sig inte, och
// den som är rädd backar undan medan en vän håller striden. Ett djupt stick blir ett sticksår och ett hårt slag mot
// huvudet en hjärnskakning. Byns slagsmål och lek finns längst ner (stridIByn, steg 3.7.2). Avståndet (steg 3.7.7): ett vapen
// som kan kastas (VAPEN.kast) kastas på avstånd med färdigheten Träffsäkerhet (sikte), sämre ju längre bort och ju hårdare
// det blåser (Strid.vind). Skytten håller avståndet, backar undan om hen är snabbare än den som kommer, byter annars till
// reservvapnet i bältet (Kampe.reserv) eller slår med det hen har. Står målet i närstrid med en vän väntar en god och lugn
// skytt eller byter mål; den ovana chansar, och en miss kan träffa vännen (vådaskott). Ett kastat spjut kan fastna i såret:
// det blöder mindre så länge det sitter, och den som står kvar drar ut det (mer blod), annars sitter det kvar till vården.
// Knuffen och fallet (steg 3.7.8): i stället för att slå kan man knuffa. Knuffen gör ingen skada men kan fälla, lättare
// den som är skadad, bär tungt eller står på hal mark (Strid.halt: lera och snö); den som springer på hal mark kan
// halka. Den som ligger kan inte parera eller ducka och är lätt att träffa tills hen rest sig; i ett slagsmål låter den
// som inte är blodtörstig hen resa sig, de andra rusar fram. Ett vapen kan tappas av en träff i armen eller handen och när
// man faller: det blir en sak på marken (Strid.marken) som ägaren eller en motståndare utan vapen hämtar, och den som böjer
// sig ner är lätt att träffa. Sluttningar får betydelse när kartan får höjder.
// Hotet (steg 3.7.9): hela tiden jämför varje sida sin styrka (hur många som står, deras styrka, vapen och smärta) med
// motståndarnas, och de främstas mod drar med de andra. Det läggs till var och ens stridsmod (modNu): den som är svagare
// eller vars främsta tvekar ger upp eller flyr tidigare, i början, mitten eller slutet. Före första slaget väger var och en
// striden (vagning, steg 16.3.184): den tydligt svagare drar sig undan, ropar på vänner och blir hjälpare. Den som är rädd drar sig bakom vännerna medan de håller striden: hen väljer en plats och
// går dit, och väljer om först när hen är framme eller något nytt syns (backaPlats, steg 16.3.187). Leken
// följer inte hotet. Ropen räknas med när larmen kommer (3.7.11), och behovet (hunger, att försvara hemmet) med rovdjuren
// (3.7.1) och räderna (11.2.5).
import { balans } from './balans';
import { GANG } from './gang';
import { blodFaktor, GADELAR, HALSA, KROPPSDELAR, Kroppsdel, SKADOR, SkadaTyp, syn } from './halsa';
import { djurStrid, kampeSort, naturligtVapen } from './kampar';
export type { DjurStrid } from './kampar';
import { KLAD_SLAG, SAKER, sakNamn } from './saker';
import { kladSkyddStrid, kladTung, type Slag } from './klader';
import { clamp, rnd } from './slump';
import { REL, byId, count, getRel, living, log, ova, relKey, stat } from './folk';
import { minnsRel } from './relationer';
import { ledareOf } from './styre';
import { drarSed } from './seder';
import { blodtorst } from './humor';
import { vapenKrok } from './vapenkrok';
import { handelse, smaka, smakAv, vittnen } from './rykten';
import { upplev } from './uppvaxt';
import { GRANNAR4, HOUR, T } from './typer';
import { ACTS, utbyteKrok } from './handlingar';
import { UTRUSTNING, handerMed, harBalte, paSig, paSigVikt } from './utrustning';
import { PLAGG, kladAv } from './klader';
import { tingNas, laggPaRutan } from './lager';
import { getable } from './behov';
import { BYN } from './egendom';
import { capacity, enPerRuta, handKraft, handOrkar, ingetIElden } from './lager';
import { snoPaMarken, vaderNu } from './vader';
import { viktOf } from './saker';
import { type Ting, allaTing, ownedBy, toolsOf, wearTool } from './agande';
import { getMap } from './karta';
import { groundOf, markslag, tileOf } from './mark';
import type { Act, Person, State, Task } from './typer';
import { notis } from './notiser';

// ---------- balanstal (regel 8) ----------
export const STRID = balans('strid', {
  // vapnen vid larm (steg 15.5.2): vapnet hämtas där det ligger, och valet väger skadan mot vägen: varje ruta dit drar av vapenGang i
  // skada. Vid en överraskning, och den som går in i en strid, hinner bara ta det som ligger inom overraskning rutor
  vapenGang: 0.02, overraskning: 4,
  // blödningen under striden (steg 9.5.18): den fallne trycker själv så att det blöder tryckSjalv så mycket; en kämpe med minst
  // raddaEmp i empati går till en vän som ligger och blöder när tiden kvar är kortare än det som är kvar av striden och ingen fiende
  // är närmare vännen än vardNara
  tryckSjalv: 0.5, raddaEmp: 10, vardNara: 3,
  // den gömde som ser en vän ligga och blöda utan hjälp vill hjälpa så här mycket mer, gånger empatin (0–1) och bandet till den
  // fallne (0–1) (steg 16.3.371, vardMod i kartstrid.ts)
  vardMod: 0.5,
  hjalpBakom: 3, hjalpNara: 2, // hjälparen står så här långt bakom vännen som slåss, och den som slåss går bara på en hjälpare som är så här nära (steg B.14): annars jagas ingen som inte slåss
  backaAvst: 6, // den som backar undan stannar så här långt från fienden (steg B.14)
  backaFramme: 0.5, // den som backar är framme vid sin plats så här nära, och väljer då en ny (steg 16.3.187)
  hjalpFlytt: 1, // vännen har dragit vidare när hen är så här mycket längre bort från hjälparen än platsen bakom hen ligger
  hjalpAvst: 4, hjalpMarg: 1, draUndan: 1.5, // hjälparna (steg 9.5.20) och den som väntar på att få vårda (steg 16.3.485) håller sig minst så här långt från fienderna, och minst hjalpMarg rutor utanför avståndet där faran anfaller (hallAvst); och hjälparen drar den fallne så här långt bort
  barFart: 0.5, // den som bär en fallen går så här mycket långsammare, som med en tung börda (steg 12.1.87)
  // olyckshugget (steg 9.5.22): vid varje träff är risken hugg × skärpan × graden² × (1 − plaggens skydd på delen mot slaget); en arm,
  // ett ben, en hand eller en fot huggs av, och huvudet eller bålen dödar direkt
  hugg: 0.12, huggMin: 0.5, // bara en träff av minst huggMin kan hugga av
  smitta: 0.03, // så mycket de andras mod sjunker när någon ger upp (steg 8.8.8)
  pilSonder: 0.25, // chansen att en skjuten pil går sönder; de andra landar på marken (steg 13.4.5)
  jarnPil: 1.25, // järnpilen skadar så här många gånger mer än flintpilen (steg 13.4.2)
  ringad: 0.1, // så mycket lättare det är att träffa den som redan slåss med en annan, per extra motståndare (steg 8.7.7)
  bakomTrad: 0.5, // en pil mot någon bakom ett träd träffar trädet så här ofta
  iVagen: 0.5, vagenR: 0.35, // den som står i kastets väg utan att vara med i striden, så här nära linjen (rutor), träffas så här ofta (steg 16.3.401)
  forbi: 1, // ett kast som missar landar så här många rutor bortom den det kastades mot
  skoldSlag: 0.3, skoldPil: 0.6, // skölden blockerar 3 av 10 slag och 6 av 10 pilar och kast (steg 8.7.3)
  jarnSkoldSlag: 0.5, jarnSkoldPil: 0.8, // järnskölden 5 av 10 slag och 8 av 10 pilar (steg 12.2.8)
  kvSkada: [0.6, 0.8, 1, 1.2, 1.4, 1.8], // vapnets skada gånger detta efter kvaliteten (usel, slarvig, normal, fin, mästerverk, perfekt)
  tick: 0.25, // sekunder i spelet per tidssteg i striden (samma i båda lägena)
  kortSteg: 0.5, // sekunder per steg för hela byn när faran är nära (steg 10.1.1 och 10.2.13, mätt med npm run kortsteg). Byns vanliga slag är KLOCKA.slag (klocka.ts)
  // striden tar tid (steg B.7 och B.10): striden går i klockans takt, och den blir lång för att kroppen tål många slag och slagen kommer
  // glest, lika för alla som slåss, människor och djur
  glesare: 3, // tiden mellan försöken gånger detta: med händerna knappt tre sekunder
  // slaget mot den som står och slåss tar sällan rent: hen vrider sig undan och tar emot det. Slagets tyngd (så stor del av vapnets skada det
  // gör) är latt + (1 − latt) × slumpen upphöjd till latthet: nästan alltid lätt, någon gång fullt, så att ett enda slag ännu kan döda
  // eller ge ett sår man förblöder av. Den som ligger, böjer sig ner eller flyr tar slaget fullt, och kast och skott väjer man inte för så
  latt: 0.02, latthet: 8, // (15 före steg 15.1.66: nästan allt blev skråmor)
  maxTid: 1200, // en strid slutar senast efter så här många sekunder på klockan (oavgjort)
  efterTid: 20, // när ena sidan inte har någon kvar som slåss slutar striden senast så här många sekunder senare, också om någon ännu flyr eller ligger (den som inte kommer undan blir kvar på platsen)
  krypNara: 1, // den som kryper stannar så här många rutor från vännen hen kryper mot (steg 3.7.19) ...
  krypBlod: 0.5, // ... och lämnar så här mycket släpspår per ruta i byn
  framVinkel: 60, // det som kommer inom så här många grader från det håll kämpen är vänd kan pareras, duckas och tas av skölden (steg 15.5.9)
  kropp: 0.8, // man kommer inte närmare än så här (rutor) till en fiende som står: man går runt hen (steg 3.7.20)
  van: 1.3, // ... och inte närmare än så här till en på samma sida, i striden och på flykten (steg 9.2.78)
  isarSlack: 0.1, isarFart: 0.5, // den som ändå står närmare (den kom till där en annan redan stod) kliver isär, så här mycket närmare får man stå innan, med den här delen av farten (steg B.19)
  runtUt: 8, // på kartan söks vägen runt en vägg så här många rutor utanför de två (steg 10.1.4)
  jagad: 10, // den som hämnas väljer den hen söker som om hen stod så här många rutor närmare (steg 16.3.376)
  flyBort: 6, // den som flyr mot en plats (Kampe.fly) har lämnat striden så här många rutor från närmaste fiende som står (steg 9.2.76)
  overraskSek: 3, // den som inte sett sin anfallare komma märker det efter så här många sekunder, eller av det första slaget, som hen inte värjer sig mot (steg B.30)
  flyHall: 1.6, // den som flyr väljer helst en väg som håller så här många rutor till fienderna, annars så nära som man går förbi dem (kropp) (steg B.31)
  flyTrang: 0.5, // finns ingen sådan väg tränger hen sig förbi dem på så här nära (steg B.45)
  flySek: 0.5, // ... och väljer vägen på nytt så ofta
  // spurten (steg 16.3.556): den som flyr och den som springer efter tröttnar lika. Man springer för fullt i spurt sekunder gånger
  // uthålligheten / 10, och under lika lång tid till sjunker farten till spurtKvar av den fulla; den som inte springer hämtar sig lika fort
  spurt: 20, spurtKvar: 0.6,
  fart: 1.6, // rutor i sekunden för en frisk vuxen som springer i strid (gånger djurets fart)
  traffBas: 0.6, // chansen att träffa någon som är lika skicklig
  traffPer: 0.03, // ... och så här mycket mer per poäng skicklighet över motståndarens
  smidUndan: 0.015, // ... och så här mycket mindre per poäng smidighet hos motståndaren över 10 (steg 3.7.6)
  smidFart: 0.02, // farten gånger 1 + smidFart × (smidigheten − 10)
  torst: 0.3, // stridsmodet i början plus så här mycket gånger blodtörsten (0–1)
  traffMin: 0.1, traffMax: 0.95, // chansen att träffa är aldrig lägre eller högre än så här
  // kroppen i striden (steg B.22): striden har ingen egen ork. Smärtan (som andel av den som fäller, nere) och den skadade armen med
  // vapnet gör att man träffar sämre, värjer sig sämre och slår svagare; benen avgör hur väl man kommer undan (rörligheten)
  ontTraff: 0.4, armTraff: 0.4, // den som har så ont att hen nästan faller, och den vars vapenarm är helt skadad, träffar så här mycket sämre ...
  ontVarj: 0.5, armVarj: 0.6, // ... parerar så här mycket mer sällan (smärtan också duckar) ...
  ontSkada: 0.4, armSkada: 0.5, // ... och slår så här mycket svagare
  styrka: 0.05, // skadan gånger 1 + (styrka − 10) × detta
  slump: 0.6, // skadan gånger ett tal mellan 1 − slump/2 och 1 + slump/2
  ingen: 0.001, // en träff som blir mindre än så här efter kläderna gör ingen skada
  blodSlag: 0.25, // ett öppet sår tar så här mycket blod direkt (gånger skadans blod och grad) ...
  blodSek: 0.002, // ... och sedan så här mycket per sekund av slagens takt (stridTakt) medan det blöder, i striden utanför kartan; på kartan blöder kroppen i hälsan (HALSA.stridBlod)
  nere: 1.5, // den som har så här ont faller och kan inte slåss längre
  // tåligheten (steg 16.3.168, Så går ett slag till): uthålligheten gör att man tål mer smärta. Smärtan delas med
  // max(talighetGolv, 1 + talighet × (uthållighet − 10) / 10), för människor och djur, så att den uthållige faller senare och tappar
  // mindre träff, parering och kraft av samma sår
  talighet: 0.3, talighetGolv: 0.5,
  modStart: 0.4, // stridsmodet när striden börjar: modStart + mod / 20 × modMod
  modMod: 0.6,
  modSkada: 3, // stridsmodet sjunker så här mycket gånger den del av ett sår som är djupare än en skråma (HALSA.skrama, steg B.65) ...
  modFeg: 0.5, // ... gånger 1 + modFeg × (10 − modet) / 10, högst modFeg åt vardera hållet (steg 9.2.116)
  modVan: 0.05, // ... och så här mycket när en vän faller eller flyr (steg B.23)
  lek: 0.2, // i lek slutar striden vid första skada av den här graden
  brottning: 0.3, // i brottningen (steg 9.2.92) är slagen så här starka mot i ett slagsmål med händerna, men ingen dör och slag under STRID.lek blir inga sår och den som känner smärta ger sig
  utsatt: 1.5, // chansen att träffa den som ligger eller flyr, gånger detta
  takt: 0.3, // tiden mellan slagen gånger 1 − (uthållighet − 10) / 20 × detta
  // försvaret (steg 3.7.2): bara den som står och har den som slår som mål kan parera eller ducka
  parera: 0.3, // chansen att parera ett slag som skulle ha träffat, med vapen och lika skicklig som den som slår ...
  pareraHand: 0.12, // ... och med händerna
  pareraPer: 0.03, // ... och så här mycket mer per poäng skicklighet över den som slår
  duck: 0.15, // chansen att ducka ett slag som inte parerades, för den med smidighet 10 och utan skador ...
  duckSmid: 0.06, // ... gånger 1 + duckSmid × (smidigheten − 10)
  duckTung: 0.15, // ... och så här mycket mindre i ett tungt plagg (rocken, PLAGG i klader.ts: tungt att röra sig i)
  ringa: -1, // ett mål vars uppmärksamhet är på någon annan väljs som om det stod så här många rutor närmare (negativt: den som redan slåss med någon lockar mindre, steg B.6)
  vanNod: 7, nodMod: 0.3, // ... och den som slåss mot en vän i nöd (som blöder, eller har mindre mod kvar än nodMod) som om hen stod så här många rutor närmare, gånger hur stor nöden är (steg B.50)
  malKvar: 1.5, // den man redan går mot väljs som om den stod så här många rutor närmare, så att målet inte byts fram och tillbaka (steg B.20)
  platsNara: 4, // från så här många rutor räknar man platserna kring målet (steg B.34) ...
  utanPlats: 4, // ... och ett mål utan plats väljs som om det stod så här många rutor längre bort ...
  bakom: 1.3, // ... och den som ändå går mot det står kvar så här långt utanför räckhåll
  trangsel: 1.5, // ... och som om det stod så här många rutor längre bort för varje vän som redan går mot det, så att var och en helst väljer en som inte har många mot sig (steg B.6)
  hjarna: 0.2, // ett slag mot huvudet av minst den här graden ger hjärnskakning
  // avståndet (steg 3.7.7)
  langt: 0.5, // ett kast träffar så här mycket sämre vid kastets längsta räckvidd (mindre närmare) ...
  vind: 0.6, // ... och så här mycket sämre i den hårdaste blåsten vid längsta räckvidden ...
  dimma: 0.5, // ... och i den tätaste dimman (steg 3.7.11)
  nara: 2.2, // en fiende som har skytten som mål och är så här nära har nått skytten
  hall: 4, // skytten backar undan från den som kommer närmare än så här, om hen är snabbare
  byta: 0.7, // sekunder det tar att byta till reservvapnet i bältet
  kastMin: 2.5, // ett spjut kastas bara mot den som är minst så här långt bort
  vanta: 0.55, // skyttens tålamod (sikte / 20 × 0.6 + stridsmodet × 0.4) från vilket hen väntar på fritt läge ...
  vadaNara: 1.4, // ... när en vän står så här nära målet
  vada: 0.35, // en miss mot den som slåss med en vän träffar vännen med den här chansen
  fastna: 0.6, // chansen att ett kastat spjut som sticker minst fastnaGrad fastnar i såret
  fastnaGrad: 0.25,
  fastBlod: 0.5, // såret blöder så här mycket medan spjutet sitter kvar ...
  draUt: 0.4, // ... den som står kvar drar ut det med den här chansen i sekunden ...
  draBlod: 1, // ... och det tar så här mycket blod till (gånger skadans blod, grad och blodSlag)
  // knuff, fall och tappade vapen (steg 3.7.8)
  knuff: 0.12, // chansen att man knuffar i stället för att slå, med vapen ...
  knuffHand: 0.3, // ... och med händerna
  fallBas: 0.22, // chansen att en knuff fäller någon lika stark, utvilad och frisk på torr mark ...
  fallStyrka: 0.06, // ... gånger 1 + (styrkan − den knuffades styrka) × detta ...
  fallSkadad: 1.5, fallTung: 1, fallHalt: 1.5, // ... och gånger 1 + detta × skadorna (1 − rörligheten), bördan och halkan (0–1)
  knuffBak: 1, // en knuff som inte fäller trycker den knuffade så här många rutor bort (gånger styrkan som i fallet, steg 15.1.68) ...
  vackla: 0.5, vacklaBak: 0.8, // ... och ett slag med minst den här tyngden får den som står att backa vacklaBak × tyngden rutor
  ligga: 1.5, // sekunder den som fallit ligger innan hen är uppe (dubbelt så länge för den som har så ont att hen nästan faller)
  halka: 0.05, // chansen i sekunden att halka omkull när man springer, gånger halkan
  leraFran: 0.6, // marken blir hal av fukten över så här mycket (vader.ts) ...
  snoHalt: 0.5, // ... och av snön på marken, gånger detta
  tappa: 0.4, // chansen att tappa vapnet av en träff i armen eller handen av minst tappaGrad ...
  tappaGrad: 0.25,
  tappaFall: 0.3, // ... och när man faller
  hamta: 4, // ett vapen på marken hämtas av den som saknar vapen och är så här nära
  plocka: 0.6, // sekunder det tar att böja sig ner och ta upp det
  ruser: 0.35, // den som har så här mycket blodtörst rusar fram mot den som ligger i ett slagsmål (de andra låter hen resa sig)
  // hotet (steg 3.7.9)
  hot: 0.2, // stridsmodet ändras så här mycket gånger (den egna sidans andel av styrkan nära en själv − ½) × 2: −hot ensam mot en övermakt ...
  hotNara: 6, // ... räknat bland dem som står inom så här många rutor (steg B.23: underläget nära en själv)
  framst: 0.3, // ... och så här mycket gånger (de främstas stridsmod − ½), de två som står närmast fienden
  tyckeSkick: 2, // tycket för vapnet (steg 3.7.10, -1 till 1) ger så här mycket skicklighet med det ...
  tyckeVal: 0.3, // ... och drar så här mycket i valet av vapen inför striden (skadan gånger 1 + tyckeVal × tycket)
  tyckeVann: 0.15, // den som vann med vapnet får så här mycket tycke för det ...
  tyckeLek: 0.02, // ... den som lekte (övade) med det så här mycket ...
  tyckeForlust: 0.25, // ... och den som förlorade svårt (låg nere eller blev svårt skadad) så här mycket ogillande
  tyckeSvar: 0.3, // en svår förlust: skadornas grad sammanlagt minst så här mycket
  backaMod: 0.15, // den som har så lite stridsmod med hotet drar sig bakom vännerna om en vän står kvar i striden ...
  backaModTill: 0.3, // ... tills hen har så här mycket igen
  // ledaren i strid (steg 3.7.12)
  ledVal: 0.5, // ledaren går först när (mod − 10) / 10 + aggression × ledAggr + seden Förlikning – Fejd × ledSed är över ledVal × ledarens egen dragning mot Förutseende ...
  ledAggr: 0.5, ledSed: 1,
  ledFram: 0.15, // ... och då har hela sidan så här mycket mer stridsmod, och ledaren står längst fram ...
  ledBak: 0.05, // ... annars står ledaren bakom vännerna och leder, och sidan har så här mycket mer
  flockHalv: 0.5, // djuren i en flock flyr på så här stor del av tiden när hälften av dem inte står kvar (steg B.25, KAMPAR.fly)
  ledFaller: 0.35, // stridsmodet sjunker så här mycket för hela sidan när ledaren faller eller dör (utöver modVan)
  skyddVan: 60, // ledarens närmaste vänner (partner, bästa vän och den som tycker om ledaren minst så här mycket) skyddar hen ...
  skyddVakt: 5, skyddMal: 2.5, // ... den som anfaller ledaren inom så här många rutor från ledaren väljs som om den stod skyddMal rutor närmare ...
  skydd: 0.4, // ... och kliver emellan och tar slaget med den här chansen, när de står så här nära ledaren:
  skyddNara: 1.6,
});

// ---------- vapnen (registret) ----------
// skada = grad av en full träff från en normalstark vuxen, takt = sekunder mellan slagen, rack = räckvidd i rutor (längre än STRID.kropp,
// annars når vapnet aldrig en fiende som står),
// slag = vad det gör med kroppen (SLAGEN), ord = verbet i loggen, skarpa = hur lätt det hugger av en del (olyckshugget, steg 9.5.22). Ett vapen är en sak i saker.ts (samma id), utom
// händerna och djurens bett. kast = vapnet kan kastas (steg 3.7.7): räckvidden, skadan, hur många kast man har (skott) och om
// det fastnar i såret; ett vapen som bara kastas när man har ett reservvapen (spjutet) har reserv. Pilbågen kommer i 9.4.1
interface KastDef { ammo?: string; // ammunitionen; för pilarna är slagen raderna i PILSLAG (steg 13.4.2)
  sjalv?: true; // vapnet är självt det som kastas, och man har flera med sig (stenarna, steg 16.3.366)
  pil?: true; rack: number; skada: number; skott: number; fastnar?: true; reserv?: true; slag?: Slag; mark?: true } // mark: det som kastas plockas från marken där man står, om man inget har med sig (stenen, jakt.ts). slag: vad kastet gör med kroppen, om det är ett annat än vapnets (pilen sticker, steg 12.1.58)
interface VapenDef { hud?: number; /* hur mycket av slagets grad som spräcker huden: sårets blödning och storleken i blödningen gånger detta, 1 om inget står (steg 16.3.182) */ skarpa: number; namn: string; skada: number; takt: number; rack: number; slag: Slag; ord: string; tecken: string; kast?: KastDef; liten?: true; krok?: true } // krok = vapnet har ett skägg som griper skölden (krokhugget, steg 15.5.6): järn går att smida så, flinta inte
export const VAPEN = {
  hand: { hud: 0.2, skarpa: 0, namn: 'Knytnävarna', skada: 0.14, takt: 0.9, rack: 0.9, slag: 'slag', ord: 'slår', tecken: '👊' },
  kniv: { skarpa: 0.6, namn: 'Flintkniven', skada: 0.32, takt: 0.9, rack: 0.9, slag: 'hugg', ord: 'skär', tecken: '🔪', liten: true }, // liten = ryms i bältet som reserv
  yxa: { skarpa: 0.9, namn: 'Flintyxan', skada: 0.5, takt: 1.5, rack: 1.1, slag: 'hugg', ord: 'hugger', tecken: '🪓', liten: true },
  fiskespjut: { skarpa: 0.3, namn: 'Träspjutet', skada: 0.32, takt: 1.3, rack: 1.8, slag: 'stick', ord: 'sticker', tecken: '🔱', kast: { rack: 6, skada: 0.3, skott: 1, fastnar: true, reserv: true } },
  // järnvapnen (steg 12.2.8): järnspjutet, och järnyxan och järnkniven (steg 12.2.6); skärpan får vara över 1
  jarnspjut: { skarpa: 0.8, namn: 'Järnspjutet', skada: 0.55, takt: 1.3, rack: 1.8, slag: 'stick', ord: 'sticker', tecken: '🔱', kast: { rack: 6, skada: 0.5, skott: 1, fastnar: true, reserv: true } },
  svard: { skarpa: 1.3, namn: 'Svärdet', skada: 0.7, takt: 1.1, rack: 1.3, slag: 'hugg', ord: 'hugger', tecken: '🗡️' }, // vapensmidet (steg 12.2.9)
  jarnyxa: { skarpa: 1.2, namn: 'Järnyxan', skada: 0.6, takt: 1.5, rack: 1.1, slag: 'hugg', ord: 'hugger', tecken: '🪓', liten: true, krok: true },
  jarnkniv: { skarpa: 0.8, namn: 'Järnkniven', skada: 0.38, takt: 0.9, rack: 0.9, slag: 'hugg', ord: 'skär', tecken: '🔪', liten: true },
  flintspjut: { skarpa: 0.5, namn: 'Flintspjutet', skada: 0.45, takt: 1.3, rack: 1.8, slag: 'stick', ord: 'sticker', tecken: '🔱', kast: { rack: 6, skada: 0.42, skott: 1, fastnar: true, reserv: true } },
  bage: { skarpa: 0.1, namn: 'Pilbågen', skada: 0.1, takt: 1.2, rack: 0.9, slag: 'slag', ord: 'slår', tecken: '🔱', kast: { rack: 12, skada: 0.4, skott: 12, ammo: 'pilar', pil: true, fastnar: true, slag: 'stick' } }, // steg 8.7.6; pilen sitter kvar i såret (steg 9.5.21)
  slunga: { skarpa: 0, namn: 'Slungan', skada: 0.08, takt: 1.1, rack: 0.9, slag: 'slag', ord: 'slår', tecken: '🪨', kast: { rack: 10, skada: 0.3, skott: 12, ammo: 'sten' }, liten: true },
  benspade: { skarpa: 0.15, namn: 'Benspaden', skada: 0.28, takt: 1.4, rack: 1.3, slag: 'slag', ord: 'slår', tecken: '{sym_benspade}' },
  sten: { skarpa: 0, namn: 'Stenen', skada: 0.25, takt: 1.1, rack: 0.9, slag: 'slag', ord: 'slår', tecken: '🪨', kast: { rack: 8, skada: 0.22, skott: 3, mark: true, sjalv: true } }, // tre stenar att kasta, sedan slår man med den sista
  bett: { skarpa: 0.2, namn: 'Tänderna', skada: 0.1, takt: 0.8, rack: 0.9, slag: 'bett', ord: 'biter', tecken: '🦷' }, // de små djurens bett når en fiende som står, som vargens (steg 16.3.437)
  vargbett: { skarpa: 0.4, namn: 'Vargens käftar', skada: 0.28, takt: 1.4, rack: 0.9, slag: 'bett', ord: 'biter', tecken: '🐺' }, // vargen biter hårt (steg 3.7.1)
  betar: { skarpa: 0.5, namn: 'Vildsvinets betar', skada: 0.3, takt: 1.3, rack: 0.9, slag: 'stick', ord: 'river upp', tecken: '🦷' }, // vildsvinet (steg 10.10.4)
  bjornram: { skarpa: 0.5, namn: 'Björnens ramar', skada: 0.4, takt: 1.6, rack: 1.1, slag: 'riv', ord: 'river', tecken: '🐾' }, // björnen river med klorna och slår hårt (steg 6.6.5) ...
  bjornkaftar: { skarpa: 0.4, namn: 'Björnens käftar', skada: 0.4, takt: 1.6, rack: 1.1, slag: 'bett', ord: 'biter', tecken: '🦷' }, // ... och biter ibland (steg 9.5.13), lika hårt men med käftar som hugger av mindre lätt, som vargens (steg 9.5.22); hur ofta står i KAMPAR (steg 16.3.370)
} satisfies Record<string, VapenDef>;
export type Vapen = keyof typeof VAPEN;
const VAP: Record<string, VapenDef> = VAPEN;
export const vapenHud = (v: Vapen) => VAP[v].hud ?? 1; // hur mycket av slagets grad som spräcker huden (steg 16.3.182)
vapenKrok.hud = v => vapenHud(v as Vapen); // utbrottens slag (humor.ts)
export const VAPEN_LIST = Object.keys(VAPEN) as Vapen[];
// vapnen en människa kan ha i arenan (händerna och sakerna som finns)
export const MANNISKOVAPEN = VAPEN_LIST.filter(v => v === 'hand' || SAKER[v]);

// ---------- slagen: vad ett vapen gör med kroppen ----------
// skada = skadan i SKADOR efter graden (den första vars gräns graden når, från slutet)
// skyddSom = slaget kläderna tar emot som (klorna skyddas som ett hugg, steg 15.1.177)
const SLAGEN: Record<Slag, { namn: string; skada: [number, SkadaTyp][]; skyddSom?: Slag }> = {
  hugg: { namn: 'Hugg', skada: [[0, 'skarsar']] },
  stick: { namn: 'Stick', skada: [[0, 'skarsar'], [0.35, 'sticksar']] }, // ett djupt stick blöder mer (steg 3.7.2)
  slag: { namn: 'Slag', skada: [[0, 'blamarke'], [0.3, 'krossar'], [0.65, 'benbrott']] },
  bett: { namn: 'Bett', skada: [[0, 'bett']] },
  riv: { namn: 'Riv', skada: [[0, 'klos']], skyddSom: 'hugg' }, // klorna river (björnen, steg 9.5.13; hunden och katten senare)
};
// ett hårt slag mot huvudet blir hjärnskakning (steg 3.7.2)
const skadaAv = (sl: Slag, g: number, d: Kroppsdel): SkadaTyp => {
  if (sl === 'slag' && d === 'huvud' && g >= STRID.hjarna) return 'hjarnskakning';
  const r = SLAGEN[sl].skada; for (let i = r.length - 1; i > 0; i--) if (g >= r[i][0]) return r[i][1]; return r[0][1];
};

// ---------- var slagen träffar ----------
// hur ofta en träff hamnar på varje del (huvudet sällan)
const TRAFFDEL: Partial<Record<Kroppsdel, number>> = { huvud: 0.07, bal: 0.33, armV: 0.11, armH: 0.11, handV: 0.05, handH: 0.05, benV: 0.1, benH: 0.1, fotV: 0.04, fotH: 0.04 };
const DELAR = Object.keys(TRAFFDEL) as Kroppsdel[];

// ---------- det kläderna tar ----------
// per klädesplagg i saker.ts: delarna det täcker och hur stor del av skadan det tar per slag, plaggets skydd gånger
// materialets (PLAGG och KLADMATERIAL i klader.ts, steg 3.10.12). Rustningen kommer i 9.4.1
export const SKYDD: Record<string, { delar: Kroppsdel[]; tar: Partial<Record<Slag, number>> }> = Object.fromEntries(KLAD_SLAG.flatMap(k => { const sk = kladSkyddStrid(k); return sk ? [[k, sk]] : []; }));

// ---------- stridsvärdet (steg 15.1.151, Striden i detalj: Stridsvärdet) ----------
// Ett tal för hur stark en person är i strid: kraften som hotet räknar (kraft nedan) för en frisk och utvilad person, gånger kroppen
// (skickligheten, smidigheten, uthålligheten och modet, var och en med sin vikt) och delat med det skyddet inte släpper igenom.
// Hotet och modet hos rövarna, vandrarens vapen och världens anfall räknar med samma tal, så att det finns ett mått på styrka
export const STRIDSVARDE = balans('stridsvarde', {
  skala: 10, // ett tal i hela steg: en vuxen med mittersta kropp och händerna är ungefär 6
  skicklighet: 0.3, smidighet: 0.2, uthallighet: 0.2, mod: 0.2, // så mycket mer för varje 10 över 10 (mindre under) ...
  golv: 0.3, // ... men aldrig under så stor del
  skydd: 1, // skyddet: värdet delas med 1 − skydd × andelen av en träff som kläderna och skölden tar ...
  skyddTak: 0.75, // ... högst så stor andel
});
// den mittersta kroppen: det en vuxen har när inget drar upp eller ned (världens byar, steg 15.1.152)
export const MITTKROPP: KampeStats = { styrka: 10, uthallighet: 10, mod: 10, smidighet: 10, skicklighet: 7.5 };
const SV_KROPP = ['skicklighet', 'smidighet', 'uthallighet', 'mod'] as const;
// andelen av en träff som kläderna tar, vägd efter var träffarna hamnar och medel över hugg, stick och slag
const skyddMinne = new Map<string, number>();
function skyddAndel(klader: readonly string[]) {
  const nyckel = klader.join(',');
  let v = skyddMinne.get(nyckel);
  if (v !== undefined) return v;
  v = 0;
  for (const d of DELAR) {
    let tar = 0;
    for (const c of klader) { const sk = SKYDD[c]; if (sk?.delar.includes(d)) tar = Math.max(tar, ((sk.tar.hugg ?? 0) + (sk.tar.stick ?? 0) + (sk.tar.slag ?? 0)) / 3); }
    v += (TRAFFDEL[d] ?? 0) * tar;
  }
  skyddMinne.set(nyckel, v);
  return v;
}
// kraften i hotet för en frisk och utvilad person med ett vapen som skadar så mycket
const kraftFrisk = (st: KampeStats, skada: number) => (st.styrka / 10) * (0.5 + skada);
// vapnets skada för stridsvärdet: det bästa av slaget och kastet
const vapenVarde = (v: Vapen, kv = 1) => Math.max(VAP[v].skada, VAP[v].kast?.skada ?? 0) * kv;
export type SvKampe = Pick<Kampe, 'st' | 'vapen' | 'klader' | 'skold' | 'skoldJarn' | 'kv'>;
export function stridsvardeAv(k: SvKampe): number {
  const kr = kraftFrisk(k.st, vapenVarde(k.vapen, k.kv?.[k.vapen] ?? 1)); // kraften (hotet nedan) för en frisk och utvilad
  let kropp = 1;
  for (const id of SV_KROPP) kropp *= Math.max(STRIDSVARDE.golv, 1 + STRIDSVARDE[id] * (k.st[id] - 10) / 10);
  kropp *= talighet(k.st); // den uthållige tål mer smärta innan hen faller (steg 16.3.168)
  const kl = skyddAndel(k.klader), sk = k.skold ? (k.skoldJarn ? STRID.jarnSkoldSlag : STRID.skoldSlag) : 0;
  const skydd = Math.min(STRIDSVARDE.skyddTak, STRIDSVARDE.skydd * (kl + (1 - kl) * sk));
  return STRIDSVARDE.skala * kr * kropp / (1 - skydd);
}
// personens stridsvärde med det hen bär; vapen = med det vapnet i stället (det hen kan ta)
export function stridsvarde(s: State, p: Person, vapen?: Vapen): number {
  const k = personKampe(s, p, 0, 0, 0, 0);
  return stridsvardeAv(vapen ? { ...k, vapen, kv: undefined, ...(skoldMed(k, vapen) ? {} : UTAN_SKOLD) } : k);
}

// ---------- avsikten (registret) ----------
// vapen = man slåss med vapen (annars med händerna), nere = man slår den som ligger, modSlut = vad den som möter den som har avsikten
// gör när modet tar slut (steg B.24): 'ge' att man ger upp, 'fly' att man flyr. Mot den som vill döda går det inte att ge upp, för det
// hjälper inte, och mot den som vill kuva ger man upp. Avsikten ligger per kämpe (Kampe.avsikt; utan den stridens), så att rövarnas
// skäl ger dem sin avsikt (SKAL i rader.ts) och ett nytt skäl är en ny rad där
// gor = hur man slåss, början på skälet under striden (steg 15.1.39)
// stridsvanan (steg 15.5.4, Striden i detalj: Stridsvanan): ett tal per person från 0 till 1 som lärs av fara. Varje strid ger vana efter
// hur farlig den är (kolumnen vana i AVSIKTER), gånger det som återstår upp till 1. Träningen ger vana upp mot traningTak (trana.ts),
// och vanan bleknar mot noll (raden stridsvanan i TAKTER). Den vane börjar striden med mer mod och tappar mindre
export const VANA = balans('vana', {
  doda: 0.12, skada: 0.08, slagsmal: 0.04, lek: 0.005, // det en strid ger, efter avsikten
  traning: 0.02, traningTak: 0.4, // träningen ger så mycket per timme gånger det som återstår upp till taket
  dygn: 40, // vanan bleknar med den här tidskonstanten (dygn, år i spelet): efter 40 dygn utan strid är ungefär en tredjedel kvar
  mod: 0.2, // vanan gånger detta läggs till stridsmodet i början av striden ...
  fall: 0.4, // ... och varje modfall (skador, vänner som faller och de som ger upp) blir 1 − fall × vanan gånger så stort
});
// vad som står på spel (steg B.23, Modet hos människor): den som försvarar sina barn, sitt hem och sin mat står kvar längre än den
// som kommit för ett byte, så rövare flyr oftare av sig själva. Varje modfall (sår, vänner som faller eller flyr, de som ger upp) blir
// fall gånger så stort; den som inte har någon rad har 1. Stridens slag sätter raden för var och en (STRIDSLAG.kampe i efterstrid.ts)
// vag = så mycket raden lägger till i vägningen före första slaget (VAGNING, steg 16.3.184)
export const SPELTAL = balans('spel', {
  barn: 0.6, // den som försvarar sina barn tappar så här stor del av modet ...
  hem: 0.7, // den som försvarar sitt hem
  byte: 1, // den som kommit för ett byte
  barnVag: 0.35, // den som försvarar sina barn väger striden så här mycket högre (steg 16.3.184) ...
  barnR: 20, // ... när ett eget barn är så här nära (rutor)
  hemVag: 0.2, // den som försvarar sitt hem och sin mat väger striden så här mycket högre ...
  byteVag: 0, // ... och den som kommit för ett byte så här mycket
  forrad: 0.7, // den som försvarar sitt förråd mot den som vill ta det (rånet, steg 3.7.17) tappar så här stor del av modet ...
  forradVag: 0.2, // ... och väger striden så här mycket högre (steg 16.3.184)
});
export const STRIDSPEL = {
  barn: { namn: 'Försvarar sina barn', fall: () => SPELTAL.barn, vag: () => SPELTAL.barnVag },
  hem: { namn: 'Försvarar sitt hem', fall: () => SPELTAL.hem, vag: () => SPELTAL.hemVag },
  byte: { namn: 'Har kommit för ett byte', fall: () => SPELTAL.byte, vag: () => SPELTAL.byteVag },
  forrad: { namn: 'Försvarar sitt förråd', fall: () => SPELTAL.forrad, vag: () => SPELTAL.forradVag },
} satisfies Record<string, { namn: string; fall: () => number; vag: () => number }>;
export type Spel = keyof typeof STRIDSPEL;
interface AvsiktDef { namn: string; text: string; gor: string; vapen: boolean; nere: boolean; modSlut: 'ge' | 'fly'; vana: number; /* stridsvanan striden ger (steg 15.5.4) */ lek?: true; sport?: true; byte?: true } // byte = jakten (steg 16.3.401): man vill fälla ett djur som flyr, så man kastar efter det men springer inte efter, och man har redan vägt faran när man valde det (bytet i jakt.ts). sport = brottningen (steg 9.2.92): svaga slag, ingen dör, och man är kvar i matchen
export const AVSIKTER = {
  lek: { get vana() { return VANA.lek; }, gor: 'Brottas på lek', namn: 'Lek', text: 'Man brottas och slår på skoj och slutar vid första riktiga smärta.', vapen: false, nere: false, modSlut: 'ge', lek: true },
  brottning: { get vana() { return VANA.lek; }, gor: 'Brottas', namn: 'Brottning', text: 'Två brottas för sportens skull utan vapen. Slagen är svaga och den som känner smärta ger sig; en skada är ovanlig.', vapen: false, nere: false, modSlut: 'ge', lek: true, sport: true },
  slagsmal: { get vana() { return VANA.slagsmal; }, gor: 'Slåss', namn: 'Slagsmål', text: 'Med händerna tills den ena ger upp eller ligger.', vapen: false, nere: false, modSlut: 'ge' },
  skada: { get vana() { return VANA.skada; }, gor: 'Slåss', namn: 'Skada', text: 'Med vapen tills den andra ligger, flyr eller ger upp.', vapen: true, nere: false, modSlut: 'fly' },
  kuva: { get vana() { return VANA.skada; }, gor: 'Slåss', namn: 'Kuva', text: 'Med vapen för att ta fångar eller få den andra att ge sig. Den som möter den som kuvar ger upp när modet tar slut i stället för att fly.', vapen: true, nere: false, modSlut: 'ge' }, // steg 11.12.6
  doda: { get vana() { return VANA.doda; }, gor: 'Slåss', namn: 'Döda', text: 'Med vapen, och den som ligger slås ihjäl. Den som möter den kan inte ge upp, bara fly eller slåss tills hen faller.', vapen: true, nere: true, modSlut: 'fly' },
  jaga: { get vana() { return 0; }, gor: 'Jagar', namn: 'Jaga', text: 'Jägaren kastar, skjuter, sticker eller griper, och djuret flyr när det märker hen.', vapen: true, nere: false, modSlut: 'fly', byte: true }, // steg 16.3.401 (jakt.ts)
} satisfies Record<string, AvsiktDef>;
export type Avsikt = keyof typeof AVSIKTER;
const AVS: Record<Avsikt, AvsiktDef> = AVSIKTER;
// hur striden börjar, som en mening (steg 6.7.1): "Striden börjar: man slåss för att skada."
const BORJAR: Record<Avsikt, string> = { lek: 'man brottas på lek', brottning: 'man brottas i en match', slagsmal: 'man slåss med händerna', skada: 'man slåss för att skada', kuva: 'man slåss för att ta fångar', doda: 'man slåss för att döda', jaga: 'jägaren är framme vid djuret' };

// ---------- händelserna i loggen (registret) ----------
// tecken = symbolen först i loggen (platshållare tills bildstilen har dem), ord = hur meningen börjar
export const STRIDHANDELSER = {
  borjar: { tecken: '⚔️', namn: 'Striden börjar' },
  raddar: { tecken: '🩹', namn: 'Drar undan en vän' }, // steg 9.5.18
  lyfter: { tecken: '🤲', namn: 'Lyfter upp en fallen' }, // hjälparen bär hen bort (steg 12.1.87)
  hugg: { tecken: '🪓', namn: 'Olyckshugget' }, // steg 9.5.22
  traff: { tecken: '💥', namn: 'Träff' },
  tog: { tecken: '🛡️', namn: 'Kläderna tog slaget' },
  miss: { tecken: '{sym_miss}', namn: 'Miss' },
  grepp: { tecken: '🤲', namn: 'Griper' }, // ett litet djur med händerna (steg 16.3.401)
  vander: { tecken: '↩️', namn: 'Vänder sig mot jägaren' }, // bytet som inte flyr (steg 16.3.401)
  parera: { tecken: '⚔️', namn: 'Parerar' }, // steg 3.7.2
  duck: { tecken: '🌀', namn: 'Duckar' },
  backar: { tecken: '↩️', namn: 'Backar' },
  trycks: { tecken: '💨', namn: 'Trycks bakåt' }, // knuffen och det tunga slaget (steg 15.1.68)
  avstand: { tecken: '🏹', namn: 'Håller avståndet' }, // steg 3.7.7
  byter: { tecken: '🔁', namn: 'Byter vapen' },
  vantar: { tecken: '✋', namn: 'Väntar på fritt läge' },
  vada: { tecken: '😬', namn: 'Vådaträff' },
  fastnar: { tecken: '📍', namn: 'Fastnar i såret' },
  drar: { tecken: '🩸', namn: 'Drar ut' },
  knuff: { tecken: '🤚', namn: 'Knuffar' }, // steg 3.7.8
  krok: { tecken: '🪝', namn: 'Krokhugg' }, // skölden dras ner (steg 15.5.6)
  avvapna: { tecken: '👐', namn: 'Avväpnar' }, // slår mot vapnet (steg 15.5.7)
  finte: { tecken: '🎭', namn: 'Fintar' }, // steg 15.5.8
  stot: { tecken: '🛡️', namn: 'Sköldstöt' }, // knuffen med skölden (steg 15.5.7)
  omkull: { tecken: '⬇️', namn: 'Faller omkull' },
  halkar: { tecken: '💫', namn: 'Halkar' },
  upp: { tecken: '⬆️', namn: 'Reser sig' },
  later: { tecken: '🖐️', namn: 'Låter den andra resa sig' },
  tappar: { tecken: '👐', namn: 'Tappar vapnet' },
  plockar: { tecken: '🤲', namn: 'Tar upp' },
  nere: { tecken: '⤵️', namn: 'Faller' },
  kryper: { tecken: '🐛', namn: 'Kryper undan' }, // steg 3.7.19
  ger: { tecken: '🏳️', namn: 'Ger upp' },
  flykt: { tecken: '🏃', namn: 'Flyr' },
  borta: { tecken: '🚪', namn: 'Har flytt' },
  avstar: { tecken: '🙅', namn: 'Drar sig undan och ropar' }, // steg 3.7.9 och 16.3.184
  skild: { tecken: '🤝', namn: 'Skildes åt' }, // någon gick emellan (steg 10.1.4, kartstrid.ts)
  leder: { tecken: '👑', namn: 'Går först' }, // steg 3.7.12
  skyddar: { tecken: '🛡', namn: 'Kliver emellan' },
  ledareFaller: { tecken: '😱', namn: 'Ledaren föll' },
  hersirFaller: { tecken: '😱', namn: 'Hersiren föll' }, // steg 15.5.10
  banerFaller: { tecken: '😱', namn: 'Banret föll' }, // merkesmannen (steg 15.5.13)
  banerUpp: { tecken: '🤲', namn: 'Tar upp banret' },
  banerTas: { tecken: '🤲', namn: 'Tar fiendens baner' },
  kommer: { tecken: '🏃', namn: 'Kommer till' }, // steg 6.6.10
  dod: { tecken: '💀', namn: 'Död' },
  slut: { tecken: '🏁', namn: 'Striden är slut' },
} as const;
export type Handelse = keyof typeof STRIDHANDELSER;

// ---------- en strid ----------
// torst = blodtörsten 0–1 (steg 3.7.6), sikte = skickligheten med kast (Träffsäkerhet, steg 3.7.7; annars skicklighet)
export interface KampeStats { styrka: number; uthallighet: number; mod: number; smidighet: number; skicklighet: number; torst?: number; sikte?: number; vana?: number /* stridsvanan, 0–1 (steg 15.5.4) */ }
export type KampeLage = 'strid' | 'nere' | 'ger' | 'flykt' | 'borta' | 'dod';
// ett djur som är ett byte (jakten, steg 16.3.401, jakt.ts): traff = hur lätt det är att träffa mot en hare, osedd och flyr = gånger
// detta när det inte har märkt jägaren och när det har det, dod = det dör av sår av den här graden sammanlagt, skygg = chansen
// att det flyr när det märker jägaren (annars vänder det sig mot hen och är inget byte längre), latt och latthet = träffens tyngd,
// som STRID.latt och latthet mot den som slåss: från en träff som bara snuddar till en full
export interface Byte { traff: number; osedd: number; flyr: number; dod: number; skygg: number; latt: number; latthet: number }
export interface Kampe {
  byte?: Byte;
  anfall?: number; // så nära (rutor) den anfaller den som inte är med i striden, ur farans egna tal (björnen, rövarna); utan det STRID.hjalpNara (steg 16.3.485)
  fara?: number; // hur stor faran ser ut för hen när hen väger striden (fiendernas styrka och modfallen), 1 = som den är: den berusade ser den mindre (rusFara, steg 16.3.185)
  emp?: number; raddar?: number; // empatin, och den blödande vän hen är på väg till (steg 9.5.18)
  hjalp?: true; // en hjälpare: slåss inte, väntar på avstånd och drar undan den som fallit (steg 9.5.20)
  hjVan?: number; // vännen hjälparen står bakom (v548d): den närmaste när hen valdes, kvar tills vännen inte längre står i striden
  hjP?: { x: number; y: number; ser: string; sida?: 1 | -1 }; // platsen hjälparen går till och väntar på, åt vilken sida hen går runt dem som slåss, och vilka som stod i striden när hen valde den (hjalpPlats, steg 16.3.407)
  backaP?: { x: number; y: number; ser: string }; // platsen den som backar går till, och vilka som stod i striden när hen valde den (backaPlats, steg 16.3.187)
  bar?: number; // hjälparen bär den fallne med detta id till väntplatsen: går långsammare och kan inte värja sig (steg 12.1.87)
  jagar?: number; // hämnden riktar sig mot just den personen: helst hen (STRID.jagad), och hen kan inte dra sig undan från den som jagar (steg 8.8.5 och 16.3.376)
  hand?: number; // så många kilo en hand orkar (handOrkar): om vapnet lämnar den andra handen fri för skölden (skoldMed, steg 16.3.369)
  skold?: boolean; // håller en sköld (steg 8.7.3)
  skoldJarn?: true; // ... och den är av järn (steg 12.2.8)
  skoldNere?: number; // sekunder kvar som skölden är nerdragen av ett krokhugg och inte tar något (steg 15.5.6)
  finte?: { mot: number; t: number }; // finten mot motståndaren med id mot verkar så många sekunder till (steg 15.5.8)
  balans?: number; // sekunder kvar som hen har tappat balansen efter en sköldstöt och inte kan parera eller ducka (steg 15.5.7)
  kan?: Record<string, number>; // de svåra slagen hen kan (ANFALL med svar), 0–1 (steg 15.5.6)
  pil?: string; // pilarna hen skjuter, de bästa byn har (PILSLAG, steg 13.4.2)
  ungar?: true; slappt?: number[]; vand?: number; flyFran?: { x: number; y: number }; // djuren (steg B.25): honan har ungar med sig, de som ligger djuret slutat slå, den som senast skadade det (KAMPAR.vander), och där hen vände och flydde
  avsikt?: Avsikt; // kämpens egen avsikt, om den är en annan än stridens (steg B.24: rövarnas skäl ger den)
  spel?: Spel; // det som står på spel för hen (STRIDSPEL, steg B.23)
  dov?: number; // bärsärkagången (steg 15.6.6, syner.ts): smärtan gånger detta, för den som tagit ett rusmedel
  kv?: Record<string, number>; // vapnens kvalitet som gånger skadan (STRID.kvSkada): en fin kniv skadar mycket mer än en usel (steg 12.2.6)
  id: number; namn: string; sida: 0 | 1; pid?: number; djur?: string; // pid = personen i byn, djur = sorten i KAMPAR (kampar.ts); utan den en människa
  st: KampeStats; vapen: Vapen; klader: string[]; fart: number; // fart = gånger STRID.fart
  x: number; y: number; // rutor (med decimaler)
  skador: { d: Kroppsdel; k: SkadaTyp; g: number; ny: number; fast?: 1; av?: 1; ont?: number; hud?: number }[]; // hud = så mycket av graden som spräckte huden (VAPEN, steg 16.3.182) // ont = slagets grad i brottningen, där det gör ont utan att bli ett sår (steg B.63). av = delen höggs av (olyckshugget, steg 9.5.22) // ny = öppet sår som blöder (1) eller levrat (0), fast = ett spjut sitter kvar
  blod: number; modNu: number; lage: KampeLage;
  fastnat?: true; // på väg till sin plats vid målet men kom inte ett steg fram, eller väntar på en plats: en vän som väntar på hen väntar förgäves (steg 16.3.477)
  tillP?: { x: number; y: number; px: number; py: number }; /* det hen är på väg till på marken och platsen hen når det från (steg 16.3.477) */ runtP?: { x: number; y: number; tx: number; ty: number /* dit hen är på väg: vägen gäller tills det flyttat sig mer än en kropp (steg 16.3.495) */; mal?: number; till?: true /* vägen till det i tillP */; hela?: true /* en omväg utanför STRID.runtUt: hen släpper den när målet syns (steg 16.3.477) */; om?: true /* en omväg till platsen vid målet: den gås punkt för punkt tills den raka vägen dit är fri (steg 16.3.477) */; rest?: [number, number][] /* resten av den, från platsen räknat: den söks inte om så länge den är fri (steg 16.3.495) */ }; /* punkten på vägen runt dem som står i vägen */ overraskad?: number; /* den som inte sett sin anfallare komma (steg B.30): så många sekunder till innan hen märker det, om ingen slår henne eller honom först */ vant: number; platsV?: { m: number; i: number; x: number; y: number }; /* platsen vid målet m som hen går till (steg B.34), och var målet stod när hen valde den (steg 16.3.289) */ runtSida?: 1 | -1; /* åt det håll hen går runt någon (steg B.20) ... */ runtMot?: { x: number; y: number; mal?: number }; /* ... och dit hen var på väg när hen valde sidan (steg 16.3.289) */ oppning?: number; kastVant?: number; mal?: number; backar?: true; // sekunder till nästa slag, sedan väntan på en öppning hos den som står och slåss (STRID.glesare) och för nästa kast in i en närstrid, målet, och om hen backar undan för att hämta andan
  slag: number; traffar: number; gjort: number; // för rapporten: slag, träffar och summan av skadornas grad
  reserv?: Vapen; skott?: number; // steg 3.7.7: reservvapnet i bältet och kasten som är kvar
  ammo?: Record<string, number>; // det hen har kvar att skjuta och kasta: pilarna (av slaget pil) och stenarna (steg 15.1.69 och 16.3.366). Kämpen i arenan utan person har inget tal: då gäller vapnets antal (skottTill)
  haller?: true; vantar?: true; ifatt?: true; vada?: number; // håller avståndet, väntar på fritt läge, blev ifattsprungen utan reserv, vådaträffar
  tung?: number; // steg 3.7.8: bördan (det hen bär genom vad hen orkar, 0–1) ...
  ligger?: number; bocker?: number; later?: number; // ... sekunder kvar på marken och kvar av att böja sig ner, den hen låter resa sig
  vek?: true; /* hen gav upp eller flydde (stodKvar, steg 16.3.225) */ fallT?: number; /* stridens tid när hen föll eller började fly */ gast?: 1; /* en gäst (rövare, handlare, främling), inte en bybo */ ledare?: 'fram' | 'bak'; hersir?: true; /* byns hersir (steg 15.5.10, MODGIVARE) */ baner?: 0 | 1; /* bär banret för sidan 0 eller 1 (merkesmannen, steg 15.5.13) */ skyddar?: number; // steg 3.7.12: byns ledare (går först eller står bakom), och ledaren (kämpens id) som vännen skyddar
  kryper?: number; // steg 3.7.19: hen kan inte gå och kryper undan; rutorna hen krupit
  hugger?: number; sprungit?: number; // sekunder kvar av det egna slaget (hen står medan hen hugger), och sekunder i spurten på flykten eller efter den som flyr (steg 16.3.556)
  fly?: { x: number; y: number }; // steg 9.2.76: dit hen flyr (rutor på platsen), i stället för mot närmaste kanten
  flyAndra?: { x: number; y: number }[]; flyVag?: { t: number; x: number; y: number; v?: number /* hållet när ingen tillflykt går att nå (steg B.61) */; m?: { x: number; y: number; i?: number /* kanten den jagade springer mot */ } }; // andra tillflykter när vägen dit är stängd, och vägen hen valt just nu: dit hen går och tillflykten (steg B.31)
}
// en rad i loggen: tiden (sekunder), vem (a) och mot vem (b), del, skada och grad, och det kläderna tog
// Varje rad är en händelse (steg 10.1.3, "Ett slag är en händelse"): tiden, vad som hände, vem och mot vem. Ett anfall (ett slag,
// ett kast eller en knuff) är raden med sl: hur det gick (träff, kläderna tog det, miss, parerat, duckat, vådaträff, knuff, omkull),
// och l är hur länge det tar på klockan (vapnets takt: tiden till samma kämpes nästa anfall). Bilden, loggen, krönikan och
// rapporten läser de här raderna (slagen nedan), så att ett slag i koden är ett slag i bilden
export interface StridRad { t: number; h: Handelse; a?: number; b?: number; d?: Kroppsdel; k?: SkadaTyp; g?: number; v?: Vapen; kl?: string; kast?: 1; sl?: 1; l?: number; nx?: number; ny?: number; ner?: 1 | 'borta' | 'trasig' } // nx, ny = dit det kastade kom (bilden ritar det dit), och ner = det har landat i världen där (landar i StridVarld), och om det försvann eller gick sönder
export interface Strid {
  avsikt: Avsikt; t: number; w: number; h: number; r: number; vind: number; dimma: number; // vind = blåsten 0–1 och dimma = dimman 0–1 (vädret)
  halt: number; marken: { v: Vapen; x: number; y: number; av: number; kast?: number }[]; // halkan 0–1 och vapnen som tappats (steg 3.7.8), med kasten de har kvar (steg 16.3.366)
  banret?: { x: number; y: number; sida: 0 | 1 }[]; // banren som ligger på marken och vems de är (merkesmannen, steg 15.5.13)
  hinder?: Hinder[]; // väggarna på platsen (steg 3.7.20)
  kampar: Kampe[]; logg: StridRad[];
  utanfor?: Kampe[]; // de som träffats av ett kast utan att vara med i striden: de stod i vägen (steg 16.3.401)
  karta?: true; // striden sker på kartans rutor (steg 10.1.4, kartstrid.ts): x och y är kartans, och väggarna och vattnet är världens
  slut?: { t: number; vinnare: 0 | 1 | -1 };
  avgjord?: number; // när ena sidan inte längre hade någon som slåss (STRID.efterTid)
}
// en vägg på platsen: rektangeln x, y, b(redd), h(öjd) i rutor (steg 3.7.20)
export interface Hinder { x: number; y: number; b: number; h: number }
// uppställningen som en strid börjar ur (arenan och, senare, byn)
export interface Uppstallning { karta?: true; avsikt: Avsikt; w: number; h: number; vind?: number; dimma?: number; halt?: number; hinder?: Hinder[]; kampar: (Omit<Kampe, 'skador' | 'blod' | 'modNu' | 'lage' | 'vant' | 'mal' | 'backar' | 'slag' | 'traffar' | 'gjort' | 'skott' | 'haller' | 'vantar' | 'ifatt' | 'vada' | 'ligger' | 'bocker' | 'later' | 'kryper'> & { blod0?: number })[] } // blod0: blodet när striden börjar (1 om inget sägs)

// stridens egen slumpföljd (samma blandning som rnd i slump.ts)
export function slump(st: Strid) {
  let t = (st.r = (st.r + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// kämpens rad i registret KAMPAR (steg 10.1.2): djur = sorten, och den som inget säger är en människa
const sortAv = (k: { djur?: string }) => kampeSort(k.djur);
const kampeAv = (k: Uppstallning['kampar'][number]): Kampe => ({
  ...k, st: { ...k.st }, klader: [...k.klader], ...(k.ammo ? { ammo: { ...k.ammo } } : {}), skador: [], blod: k.blod0 ?? 1, // den som redan blöder går in i striden med det blod hen har kvar
  modNu: clamp(STRID.modStart + (k.st.mod / 20) * STRID.modMod + (k.st.torst ?? 0) * STRID.torst + (k.st.vana ?? 0) * VANA.mod /* den vane börjar med mer mod (steg 15.5.4) */, 0.05, 1), lage: 'strid', vant: 0, slag: 0, traffar: 0, gjort: 0,
});
// hur stort ett modfall blir för k (steg B.23): den vane tappar mindre (steg 15.5.4), den modiga mindre och den räddhågade mer (steg 9.2.116),
// och den som har mycket på spel mindre (STRIDSPEL), och den berusade, som ser faran som mindre, mindre (kämpens fara, steg 16.3.185).
// Samma för såren, vännerna som faller eller flyr och dem som ger upp
const modFall = (k: Kampe) => (1 - VANA.fall * (k.st.vana ?? 0)) * clamp(1 + STRID.modFeg * (10 - k.st.mod) / 10, 1 - STRID.modFeg, 1 + STRID.modFeg) * (k.spel ? STRIDSPEL[k.spel].fall() : 1) * (k.fara ?? 1);
// skotten (steg 16.3.366, Inga lagningar ovanpå): det vapnet v skjuter eller kastar, och så många skott kämpen k har till det. Skotten är de
// man har med sig (Kampe.ammo), högst så många som vapnet rymmer (kast.skott); det som kastas helt (spjutet) och kämpen utan person har
// de kast vapnet har kvar (kast, från marken). Samma för den som börjar striden, den som kommer till den och den som tar upp ett vapen
const skottAv = (v: Vapen) => VAP[v].kast?.sjalv ? v : VAP[v].kast?.ammo;
export function skottTill(k: Pick<Kampe, 'ammo'>, v: Vapen, kast?: number): number | undefined {
  const kv = VAP[v].kast, am = skottAv(v);
  if (!kv) return undefined;
  return am && k.ammo ? Math.min(kv.skott, k.ammo[am] ?? 0) : kast ?? kv.skott;
}
export function nyStrid(u: Uppstallning, fro: number): Strid {
  const kampar: Kampe[] = u.kampar.map(kampeAv);
  const st: Strid = { avsikt: u.avsikt, t: 0, w: u.w, h: u.h, r: fro | 0, vind: u.vind ?? 0, dimma: u.dimma ?? 0, halt: u.halt ?? 0, marken: [], kampar, logg: [{ t: 0, h: 'borjar' }] };
  if (u.hinder?.length) st.hinder = u.hinder.map(o => ({ ...o }));
  if (u.karta) st.karta = true; // på kartans rutor (steg 10.1.4)
  if (!AVS[u.avsikt].vapen) for (const k of kampar) if (!sortAv(k).naturligt) { k.vapen = 'hand'; k.reserv = undefined; }
  for (const k of kampar) valjNaturligt(st, k);
  for (const k of kampar) { const n = skottTill(k, k.vapen); if (n !== undefined) k.skott = n; }
  for (const k of kampar) k.vant = slump(st) * VAP[k.vapen].takt; // ingen slår exakt samtidigt (den första öppningen är när man möts)
  for (const k of kampar) if (k.ledare === 'fram' && sortAv(k).leder && !AVS[u.avsikt].lek) st.logg.push({ t: 0, h: 'leder', a: k.id });
  return st;
}

// ---------- kroppen i striden ----------
// tåligheten ur uthålligheten (steg 16.3.168): smärtan delas med den
export const talighet = (st: KampeStats) => Math.max(STRID.talighetGolv, 1 + STRID.talighet * (st.uthallighet - 10) / 10);
export const smartaAv = (k: Kampe) => k.skador.reduce((a, w) => a + SKADOR[w.k].smarta * (w.ont ?? w.g), 0) * (k.dov ?? 1) / talighet(k.st); // den som går bärsärkagång känner mindre (steg 15.6.6), och den uthållige tål mer (steg 16.3.168)
const delFel = (k: Kampe, d: Kroppsdel) => Math.min(1, k.skador.reduce((a, w) => a + (w.d === d ? SKADOR[w.k].fel * w.g : 0), 0));
// kroppen i striden (steg B.22): smärtan som andel av den som fäller (STRID.nere), och hur skadad armen med vapnet är (den högra,
// och hälften av den vänstra). Den skadade träffar sämre, värjer sig sämre och slår svagare
const ontAv = (k: Kampe) => clamp(smartaAv(k) / STRID.nere, 0, 1);
const armAv = (k: Kampe) => Math.min(1, Math.max(delFel(k, 'armH'), delFel(k, 'handH')) + 0.5 * Math.max(delFel(k, 'armV'), delFel(k, 'handV')));
export const kroppTraff = (k: Kampe) => (1 - STRID.ontTraff * ontAv(k)) * (1 - STRID.armTraff * armAv(k));
export const kroppVarj = (k: Kampe) => (1 - STRID.ontVarj * ontAv(k)) * (1 - STRID.armVarj * armAv(k));
export const kroppSkada = (k: Kampe) => (1 - STRID.ontSkada * ontAv(k)) * (1 - STRID.armSkada * armAv(k));
const smidFart = (k: Kampe) => 1 + STRID.smidFart * (k.st.smidighet - 10); // den smidiga är snabbare (steg 3.7.6)
function rorlighet(k: Kampe) {
  let v = 0;
  for (const d of DELAR) v += ((KROPPSDELAR[d] as { rorlighet?: number }).rorlighet ?? 0) * delFel(k, d);
  return Math.max(HALSA.minst, 1 - v);
}
// den som har ett ben eller en fot så skadad att hen inte kan gå (HALSA.krypFel, som kanGa i halsa.ts; djuren haltar bara)
const kanGaK = (k: Kampe) => !sortAv(k).kryper || !GADELAR.some(d => delFel(k, d) >= HALSA.krypFel);
// den som inte kan gå kryper mot tryggheten (steg 3.7.19): till den närmaste vännen som står kvar, annars bort mot sin egen
// sida av platsen. Lika långsamt som i byn (GANG.krypFart, gang.ts)
function krypa(st: Strid, k: Kampe, dt: number) {
  let van: Kampe | undefined, vd = Infinity;
  for (const o of st.kampar) if (o.sida === k.sida && o !== k && iStrid(o) && dist(k, o) < vd) { vd = dist(k, o); van = o; }
  const x0 = k.x, y0 = k.y, lang = STRID.fart * k.fart * GANG.krypFart * dt;
  if (van) { if (vd > STRID.krypNara) ga(st, k, van.x, van.y, Math.min(lang, vd - STRID.krypNara)); }
  else if (k.fly) ga(st, k, k.fly.x, k.fly.y, lang); // på kartan: mot sin plats
  else ga(st, k, k.sida === 0 ? 0 : st.w, k.y, lang);
  k.kryper! += Math.hypot(k.x - x0, k.y - y0);
}
// den som kan slåss: står kvar i striden
export const iStrid = (k: Kampe) => k.lage === 'strid';
const dist = (a: Kampe, b: Kampe) => Math.hypot(a.x - b.x, a.y - b.y);

// Platsen vid målet (steg B.34): dit k kan ställa sig inom räckhåll från m utan att stå i någon annan eller i en vägg, den som är
// närmast k. Den som redan når står bra där hen är. Finns ingen plats når k inte fram nu. Den plats hen valt behålls tills hen är
// framme eller målet flyttat sig tydligt (mer än en kropp): en plats som är upptagen en stund betyder att vänta, inte att hoppa (steg 16.3.289).
// Står en vän där som själv är framme vid målet och slåss, eller ligger en där som fallit, är platsen hens. Då blir den inte ledig av sig själv, och när k är redo att slå
// och alla före hen är framme eller själva står och väntar (fastnat) väljer hen en annan, men inte förbi ännu en som slåss (steg 16.3.477)
// Väntar hen inte på någon som flyttar sig, för det är väggen och de fallna som tar platserna här, går hen till en plats på en annan sida om m
const PLATSER = 16;
const platsAvst = (k: Kampe) => { const rack = VAP[k.vapen].rack; return Math.max(rack * 0.9, Math.min(STRID.kropp, rack)); }; // så långt från målet platserna ligger
function platsVid(st: Strid, k: Kampe, m: Kampe): { x: number; y: number } | undefined {
  const rack = VAP[k.vapen].rack, d = dist(k, m);
  const r = platsAvst(k), v = 2 * Math.PI / PLATSER, i0 = Math.round(Math.atan2(k.y - m.y, k.x - m.x) / v);
  if (d <= rack) { if (k.platsV?.m === m.id) k.platsV = { m: m.id, i: (i0 + PLATSER) % PLATSER, x: m.x, y: m.y }; return k; } // platsen hen står på är nu hens
  const ute = (x: number, y: number) => x < KANT || y < KANT || x > st.w - KANT || y > st.h - KANT || iVagg(st, x, y);
  const andra = st.kampar.filter(o => o !== k && o !== m && (iStrid(o) || liggerIVagen(k, o)) && Math.hypot(o.x - m.x, o.y - m.y) < r + STRID.van); // också vännen som ligger, för över hen går man inte (fri)
  // (en vän som inte är framme och har längre till platsen än k tar den inte: den som är närmast går först, tätt förbi, som i fri. Annars väntar två på varandra)
  const tar = (o: Kampe, x: number, y: number) => { const dp = Math.hypot(o.x - x, o.y - y); return dp < (o.sida !== k.sida || !framme(o) && dp > Math.hypot(k.x - x, k.y - y) ? STRID.kropp : STRID.van); };
  const upptagen = (x: number, y: number) => andra.some(o => tar(o, x, y)), framme = (o: Kampe) => o.sida === k.sida && (o.lage === 'nere' || o.mal === m.id && dist(o, m) <= VAP[o.vapen].rack);
  const vid = (i: number) => ({ x: m.x + Math.cos(i * v) * r, y: m.y + Math.sin(i * v) * r }), pv = k.platsV;
  // den närmaste lediga platsen som det finns en väg till förbi väggarna och alla som står eller ligger i vägen
  const runt = () => {
    for (let n = 0; n < PLATSER; n++) {
      const i = (i0 + (n % 2 ? 1 : -1) * Math.ceil(n / 2) + 2 * PLATSER) % PLATSER, { x, y } = vid(i);
      if (!ute(x, y) && !upptagen(x, y) && sikt(st, x, y, m.x, m.y) && vagRunt(st, k, x, y, ivagen(st, k, x, y), allaIVagen(st, k, x, y))) return { x, y, i };
    }
    return undefined;
  };
  const bakom = !sikt(st, k.x, k.y, m.x, m.y); // bakom en vägg: vägen runt den först, fram till m om inte en vän som ligger intill stänger den
  if (bakom && !(andra.some(o => o.lage === 'nere') && !vagRunt(st, k, m.x, m.y, ivagen(st, k, m.x, m.y), allaIVagen(st, k, m.x, m.y)))) return m;
  let ny = false; // väljer en annan plats än den hen valt
  if (pv?.m === m.id && Math.hypot(m.x - pv.x, m.y - pv.y) <= STRID.kropp) { // den valda platsen: står någon där väntar hen
    const { x, y } = vid(pv.i);
    ny = !k.runtP && d <= rack + STRID.bakom + 1e-6 && k.vant <= 0 && !k.oppning && st.kampar.every(o => o.sida !== k.sida || o.mal !== m.id || !iStrid(o) || framme(o) || o.fastnat || o.id >= k.id) && andra.some(o => framme(o) && tar(o, x, y));
    if (!ny && !ute(x, y) && !andra.some(o => o.lage === 'nere' && tar(o, x, y))) return d <= rack + STRID.bakom + 1e-6 && upptagen(x, y) ? undefined : { x, y }; // (på håll går hen dit i alla fall, för den som står där hinner flytta sig, och en plats där någon ligger blir inte ledig: då väljer hen en annan, också på håll)
  }
  const stangt = [false, false], h0 = vid(i0), at = k.runtSida && k.runtMot?.mal === m.id ? -k.runtSida : 1; // lika nära åt båda hållen: åt det håll hen redan går runt målet
  let bast: { x: number; y: number; i: number } | undefined = bakom ? runt() : undefined;
  if (bakom && !bast) return m;
  for (let n = 0; n < PLATSER && !bast; n++) { // den närmaste först, åt båda hållen, men inte förbi en vägg (ingen plats bakom den som står i en dörr)
    const h = n % 2; if (n && stangt[h]) continue;
    const i = (i0 + (h ? at : -at) * Math.ceil(n / 2) + 2 * PLATSER) % PLATSER, { x, y } = vid(i);
    if (ute(x, y)) { stangt[h] = true; if (!n) stangt[1] = true; continue; }
    if (ny && andra.some(o => framme(o) && tar(o, x, y) && !tar(o, h0.x, h0.y))) { stangt[h] = true; continue; } // och den som väntat går inte förbi ännu en som slåss: då väntar hen
    if (upptagen(x, y)) continue;
    bast = { x, y, i };
  }
  if (!bast && (andra.some(o => o.lage === 'nere') || !andra.length)) bast = runt();
  if (bast && k.mal === m.id) k.platsV = { m: m.id, i: bast.i, x: m.x, y: m.y };
  return bast;
}
// hur illa det är för vännen v i striden (steg B.50): hen blöder eller har lite mod kvar. 0 = ingen nöd, 1 = den värsta
const nodAv = (v: Kampe) => clamp((blodSek(v) > 0 ? 0.5 : 0) + (1 - v.blod) + Math.max(0, 1 - v.modNu / STRID.nodMod), 0, 1);
// målet: den närmaste fienden som går att slå (den som ligger eller flyr bara om avsikten är att döda)
// slår k den som ligger eller flyr? När avsikten är att döda, och den blodtörstiga också annars (steg 15.1.67: samma gräns som i
// slagsmålet, STRID.ruser), men aldrig i leken
export const avsiktAv = (st: Strid, k: Kampe) => AVS[k.avsikt ?? st.avsikt]; // kämpens avsikt (steg B.24)
// slår k den som ligger eller flyr, m? Människan efter avsikten (slarNere). Djuret efter sin rad (steg B.25, KAMPAR.fly): den som flyr
// följer det tills hen kommit folj rutor från där hen vände, och den som ligger slår det tills det släppt hen (Kampe.slappt)
export function foljerEfter(st: Strid, k: Kampe, m: Kampe) {
  const fl = sortAv(k).fly;
  if (!fl) return slarNere(st, k);
  if (k.slappt?.includes(m.id)) return false;
  if (m.lage === 'flykt') return Math.hypot(m.x - (m.flyFran?.x ?? m.x), m.y - (m.flyFran?.y ?? m.y)) < (k.ungar && fl.ungar !== undefined ? fl.ungar : fl.folj);
  return fl.nere > 0;
}
// hur länge djuret i snitt står kvar innan det flyr (steg B.25): tiden när det är helt och när det är svårt skadat, däremellan efter
// smärtan (som chanser per tid), och i en flock på halva tiden när hälften av dem som var med inte står kvar
export function flyTid(st: Strid, k: Kampe) {
  const fl = sortAv(k).fly!, s = ontAv(k), per = (t: number, w: number) => w <= 0 ? 0 : t <= 0 ? Infinity : w / t;
  const takt = per(fl.hel, 1 - s) + per(fl.skadad, s);
  if (!(takt > 0)) return Infinity;
  const flocken = sortAv(k).flock ? st.kampar.filter(o => o.sida === k.sida && o.djur === k.djur) : [];
  return (flocken.length > 1 && flocken.filter(o => !iStrid(o)).length * 2 >= flocken.length ? STRID.flockHalv : 1) / takt;
}
// söker någon som står på andra sidan just k (Kampe.jagar)? Då följer de med in i huset, och tillflykten är ingen: hen är undan först när hen är så
// långt bort som STRID.flyBort (steg 16.3.376)
const jagarna = (st: Strid, k: Kampe) => k.pid === undefined ? [] : st.kampar.filter(o => o.jagar === k.pid && o.sida !== k.sida && iStrid(o));
const slarNere = (st: Strid, k: Kampe) => avsiktAv(st, k).nere || (!AVS[st.avsikt].lek && !avsiktAv(st, k).byte && (k.st.torst ?? 0) >= STRID.ruser);
// kastar k efter m, som flyr? På jakten, när m är inom räckhåll för det hen har kvar att kasta (steg 16.3.401)
const kastarEfter = (st: Strid, k: Kampe, m: Kampe) => !!avsiktAv(st, k).byte && m.lage === 'flykt' && !!k.skott && dist(k, m) <= (VAP[k.vapen].kast?.rack ?? 0);
// målet är någon k når (steg 16.3.477): finns det ingen väg till det hen helst tar väljer hen på samma sätt bland de andra, och den som
// inte når någon har ingen fiende framför sig. Kan hen varken slå det målet eller komma fram till det nu, för att den enda vägen stängs av någon
// som slåss, till exempel en fiende i en dörr, väljer hen på samma sätt bland dem hen kan slå där hen står. Finns ingen sådan går hen så
// långt det går och väntar. (fastnat: förra steget dit gick inte att ta)
function valjMal(st: Strid, k: Kampe) {
  const ejNar = new Set<number>();
  for (;;) {
    const m = valjBland(st, k, ejNar);
    if (!m) return m;
    if (nas(st, k, m, k)) {
      const borta = st.kampar.filter(o => o.sida !== k.sida && !(o !== m && kanSla(st, k, o))).map(o => o.id);
      return st.kampar.some(o => o.sida !== k.sida && !borta.includes(o.id)) && !kanSla(st, k, m) && (k.fastnat && k.mal === m.id || !nas(st, k, m, k, true)) && valjBland(st, k, new Set(borta)) || m;
    }
    ejNar.add(m.id);
  }
}
// kan k slå m där hen står, eller skjuta eller kasta på hen?
const kanSla = (st: Strid, k: Kampe, m: Kampe) => { const d = dist(k, m); return d <= VAP[k.vapen].rack || d <= nuRack(k) && sikt(st, k.x, k.y, m.x, m.y); };
function valjBland(st: Strid, k: Kampe, ejNar?: ReadonlySet<number>) {
  if (k.vand !== undefined && !ejNar?.has(k.vand)) { const m = st.kampar.find(o => o.id === k.vand && iStrid(o)); if (m) return m; } // vildsvinet vänder sig mot den som skadade det (steg B.25)
  const led = k.skyddar !== undefined ? st.kampar.find(o => o.id === k.skyddar && iStrid(o)) : undefined;
  const fri = !st.kampar.some(o => o.sida !== k.sida && iStrid(o) && o.mal === k.id); // ingen slår mot hen: hen står bakom eller är en av många kring samma fiende (steg B.50)
  let bast: Kampe | undefined, bd = Infinity;
  for (const m of st.kampar) {
    if (ejNar?.has(m.id)) continue;
    const jagas = k.jagar !== undefined && m.pid === k.jagar; // den hämnden gäller, också när hen håller sig bakom, ligger eller flyr (steg 16.3.376)
    if (m.sida === k.sida || (m.hjalp && !jagas && dist(k, m) > STRID.hjalpNara) || !(iStrid(m) || ((m.lage === 'nere' || m.lage === 'flykt') && foljerEfter(st, k, m)) || kastarEfter(st, k, m))) continue; // djuren efter sin rad (KAMPAR.fly, steg B.25)
    const vanner = st.kampar.reduce((a, o) => a + (o !== k && o.sida === k.sida && iStrid(o) && o.mal === m.id ? 1 : 0), 0);
    const van = fri && iStrid(m) && m.mal !== undefined && m.mal !== k.id && !m.hjalp ? st.kampar.find(o => o.id === m.mal && o.sida === k.sida && iStrid(o)) : undefined; // vännen fienden slåss med
    const d = dist(k, m) - (van ? STRID.vanNod * nodAv(van) : 0) + (m.lage === 'nere' ? 2 : 0) - (iStrid(m) && m.mal !== undefined && m.mal !== k.id ? STRID.ringa : 0) + STRID.trangsel * vanner - (k.mal === m.id ? STRID.malKvar : 0) + (dist(k, m) < STRID.platsNara && !platsVid(st, k, m) ? STRID.utanPlats : 0) - (led && m.mal === led.id && dist(m, led) <= STRID.skyddVakt ? STRID.skyddMal : 0); // vännen går hellre mot den som anfaller ledaren (steg 3.7.12); // den som står är farligare än den som ligger, den som slåss med en annan lockar mindre, och den som redan har många mot sig väljs helst inte (steg B.6)
    const dd = d - (jagas ? STRID.jagad : 0) - (m.baner !== undefined && m.baner === m.sida && iStrid(m) ? MODTAL.banerMal : 0); // banret är värt mest att fälla (steg 15.5.13)
    if (dd < bd) { bd = dd; bast = m; }
  }
  return bast;
}

// ---------- vägen (steg 3.7.20) ----------
// man går inte igenom en fiende som står (närmare än STRID.kropp) eller en vägg, utan runt. Vänner och de som ligger går man
// igenom. Den som står i en dörröppning stänger den, så bara en kommer fram i taget
const KANT = 0.3; // så nära en vägg eller planens kant kommer man
// Världen striden sker i (steg 10.1.4, "En värld"): när striden stegas på kartan (kartstrid.ts) frågar den världen om väggar och
// vatten, och det som händer blir riktigt direkt: såret sätts på personen när slaget träffar (skada svarar om hen dog av det), och
// den som dör är död (fall). Utan värld (testarenan tills steg 10.1.6, och de äldre striderna) gäller platsens egna hinder
// blodet (steg 12.1.58): en kämpe som är en person blöder i hälsan (halsa.ts), inte i striden, och trycket på såret gäller personens sår
export interface StridVarld { ropar?(k: Kampe): void; /* den som drog sig undan ropar på vänner (steg 16.3.184) */ hjalparen?(k: Kampe): boolean; /* vågar hjälparen slåss när ingen annan på sidan gör det (steg 16.3.481)? */ vagg(x: number, y: number): boolean; skada?(k: Kampe, w: Kampe['skador'][number], av: Kampe): boolean; fall?(k: Kampe, h: KampeLage): void; halsaBlod?(k: Kampe): boolean; /* ett träd på punkten, som man går förbi men som tar ett kast, den första som står i vägen mellan a och b utan att vara med i striden, och det kastade v från a som landar på (x, y) efter d rutor (steg 16.3.401) */ trad?(x: number, y: number): boolean; ivagen?(a: Kampe, b: Kampe): Kampe | undefined; landar?(a: Kampe, v: Vapen, x: number, y: number, d: number): 'borta' | 'trasig' | undefined; tryck?(k: Kampe, av?: Kampe): void }
let varld: StridVarld | undefined;
export function iVarlden<T>(v: StridVarld, f: () => T): T { const forr = varld; varld = v; try { return f(); } finally { varld = forr; } }
const iVagg = (st: Strid, x: number, y: number) => varld ? varld.vagg(x, y) : !!st.hinder?.some(o => x > o.x - KANT && x < o.x + o.b + KANT && y > o.y - KANT && y < o.y + o.h + KANT);
// en ruta k inte kommer till. Den som redan står på en sådan ruta (vattnet steg, eller isen gick upp) kan alltid ta sig ut ur den, som i
// vägsökningen, där starten får vara vatten (findPath i vag.ts, steg 16.3.477)
const stangd = (st: Strid, k: { x: number; y: number }, x: number, y: number) => iVagg(st, x, y) && !(Math.floor(x) === Math.floor(k.x) && Math.floor(y) === Math.floor(k.y) && iVagg(st, k.x, k.y));
// en vän som fallit och ligger i vägen för k: man går inte tätt förbi hen (STRID.van), och hen flyttar sig inte, så hen är ett fast hinder som en
// vägg (steg 16.3.477). Den k är på väg till för att lyfta upp eller dra undan är inget hinder (steg 9.5.18 och 9.5.20)
const liggerIVagen = (k: Kampe, o: Kampe) => o !== k && o.sida === k.sida && o.lage === 'nere' && k.raddar !== o.id;
const fallna = (st: Strid, k: Kampe): Vaj[] => st.kampar.filter(o => liggerIVagen(k, o)).map(o => ({ o, r: STRID.van }));
const ivagenAv = (st: Strid, k: Kampe, x: number, y: number, vem: (k: Kampe, o: Kampe) => boolean) => st.kampar.some(o => { if (!vem(k, o)) return false; const d = Math.hypot(o.x - x, o.y - y); return d < STRID.van && d < dist(k, o) - 1e-9; });
// fiender som står i vägen för k (inte den hen går mot, som står vid mx, my)
const ivagen = (st: Strid, k: Kampe, mx: number, my: number) => st.kampar.filter(o => o.sida !== k.sida && iStrid(o) && Math.hypot(o.x - mx, o.y - my) > 0.01);
function fri(st: Strid, k: Kampe, x: number, y: number, fi: Kampe[], mx: number, my: number) {
  const egen = Math.hypot(mx - k.x, my - k.y), flyr = k.lage === 'flykt', kropp = flyr ? STRID.flyTrang : STRID.kropp; // den som flyr tränger sig förbi (steg B.45)
  if (stangd(st, k, x, y)) return false;
  for (const o of fi) { const d = Math.hypot(o.x - x, o.y - y); if (d < kropp && d < dist(k, o) - 1e-9) return false; } // bort från en som står för nära går alltid
  for (const o of st.kampar) { // en på samma sida som står, flyr eller ligger: man står inte i varandra (steg 9.2.78) och inte över en vän som fallit
    if (o === k || o.sida !== k.sida || !(iStrid(o) || o.lage === 'flykt' || o.lage === 'nere')) continue;
    if (o.lage === 'nere' && k.raddar === o.id) continue; // den fallne vän hen går till för att lyfta upp eller dra undan går hen inte förbi (steg 9.5.18 och 9.5.20)
    // den som är närmast dit hen ska går först, tätt förbi den andra: annars stänger två vänner en smal öppning för varandra (steg B.19)
    const d = Math.hypot(o.x - x, o.y - y); if (d < (flyr || o.lage !== 'nere' && Math.hypot(mx - o.x, my - o.y) > egen ? kropp : STRID.van) && d < dist(k, o) - 1e-9) return false; // (förbi en vän som ligger går man inte tätt, utom på flykten)
  }
  return true;
}
// syns punkten bakom väggarna (en rak linje utan vägg)? I världen är väggarna hela rutor och linjen prövas ruta för ruta, så att inget hörn
// missas: annars tror den som fastnat mot ett hörn att vägen är fri (steg 16.3.477). Platsens egna väggar i arenan prövas var fjärdedels ruta
function sikt(st: Strid, x0: number, y0: number, x1: number, y1: number) {
  const dx = x1 - x0, dy = y1 - y0;
  if (varld) {
    const sx = Math.sign(dx), sy = Math.sign(dy);
    let gx = sx > 0 ? Math.floor(x0) + 1 : Math.ceil(x0) - 1, gy = sy > 0 ? Math.floor(y0) + 1 : Math.ceil(y0) - 1; // nästa linje mellan rutorna åt vardera hållet
    for (let t = 0; t < 1;) {
      const tx = sx ? (gx - x0) / dx : Infinity, ty = sy ? (gy - y0) / dy : Infinity, n = Math.min(1, tx, ty), u = (t + n) / 2;
      if (n > t + 1e-9 && varld.vagg(x0 + dx * u, y0 + dy * u)) return false;
      if (tx <= n) gx += sx;
      if (ty <= n) gy += sy;
      t = n;
    }
    return !varld.vagg(x1, y1);
  }
  const n = Math.ceil(Math.hypot(dx, dy) / 0.25);
  for (let i = 1; i <= n; i++) if (iVagg(st, x0 + dx * i / n, y0 + dy * i / n)) return false;
  return true;
}
// det första som tar ett kast från a mot b: en vägg, vattnet eller ett träd mellan dem (inte på rutorna där de själva står)
function skyddMellan(st: Strid, a: Kampe, b: Kampe): { x: number; y: number } | undefined {
  const n = Math.ceil(dist(a, b) / 0.25), pa = (k: Kampe, x: number, y: number) => Math.floor(k.x) === Math.floor(x) && Math.floor(k.y) === Math.floor(y);
  for (let i = 1; i <= n; i++) {
    const x = a.x + (b.x - a.x) * i / n, y = a.y + (b.y - a.y) * i / n;
    if (iVagg(st, x, y) || varld?.trad?.(x, y) && !pa(a, x, y) && !pa(b, x, y)) return { x, y };
  }
  return undefined;
}
// den raka vägen går förbi hindren (på deras avstånd, eller bort från den man redan står nära)
interface Vaj { o: Kampe; r: number }
function fritt(k: Kampe, mx: number, my: number, hinder: Vaj[]) {
  const dx = mx - k.x, dy = my - k.y, L = dx * dx + dy * dy;
  return hinder.every(({ o, r }) => { const u = L ? clamp(((o.x - k.x) * dx + (o.y - k.y) * dy) / L, 0, 1) : 0, d = Math.hypot(k.x + dx * u - o.x, k.y + dy * u - o.y); return d >= Math.min(r, dist(k, o)) - 1e-6; });
}
// vägen runt väggarna (rutor om en halv ruta, bredden först): den sista punkten på vägen som syns härifrån. Fienderna som
// står i vägen räknas med om det finns en väg förbi dem; annars går man fram till dem och väntar
// (på kartan är en ruta två steg bred; platsens egna väggar i arenan står fritt och har en marginal, KANT, så där är steget hälften)
const rutAv = (st: Strid) => st.karta ? 0.5 : 0.25;
// (flykt: hindren med sina avstånd, och bara den vägen; utan en väg förbi dem svarar den undefined, steg B.31)
// På kartan söks vägen först i ett fönster kring de två (STRID.runtUt rutor åt varje håll), och finns ingen väg där men längre bort (en
// lång vägg eller en vik, nas) söks den över hela kartan (steg 16.3.477). hela = vägen är en sådan omväg
function vagRunt(st: Strid, k: Kampe, mx: number, my: number, fi: Kampe[], flykt?: Vaj[]): [number, number, true | undefined, [number, number][]] | undefined {
  const p = vagInom(st, k, mx, my, fi, STRID.runtUt, flykt);
  if (p || flykt || !st.karta || !nas(st, k, { x: mx, y: my }, k)) return p && [p[0], p[1], undefined, p[2]];
  const q = vagInom(st, k, mx, my, fi, Math.max(st.w, st.h));
  return q && [q[0], q[1], true, q[2]];
}
function vagInom(st: Strid, k: Kampe, mx: number, my: number, fi: Kampe[], ut: number, flykt?: Vaj[]): [number, number, [number, number][]] | undefined {
  const ox = st.karta ? Math.max(0, Math.floor(Math.min(k.x, mx) - ut)) : 0, oy = st.karta ? Math.max(0, Math.floor(Math.min(k.y, my) - ut)) : 0;
  const bw = st.karta ? Math.min(st.w, Math.ceil(Math.max(k.x, mx) + ut)) - ox : st.w, bh = st.karta ? Math.min(st.h, Math.ceil(Math.max(k.y, my) + ut)) - oy : st.h;
  const RUT = rutAv(st), W = Math.ceil(bw / RUT), H = Math.ceil(bh / RUT), cell = (x: number, y: number) => clamp(Math.floor((y - oy) / RUT), 0, H - 1) * W + clamp(Math.floor((x - ox) / RUT), 0, W - 1);
  const mitt = (c: number): [number, number] => [ox + (c % W + 0.5) * RUT, oy + (Math.floor(c / W) + 0.5) * RUT];
  const fran = cell(k.x, k.y), till = cell(mx, my);
  // (rutornas väggar en gång för båda varven, och utan nya listor för varje ruta: vägen kostade mest i striden, steg 10.2.101)
  let varv = 0;
  const vagg = new Int8Array(W * H), nara = new Int8Array(W * H), ko = new Int32Array(W * H), prev = new Int32Array(W * H), bak = new Int32Array(W * H), sedd = new Int8Array(W * H);
  const rad = (o: Kampe) => ({ o, r: STRID.kropp }), fasta = flykt ? [] : fallna(st, k); // de egna som fallit går hen runt, om det finns en väg
  for (const med of flykt ? [flykt] : fasta.length ? [[...fi.map(rad), ...fasta], fasta, []] : [fi.map(rad), []]) {
    varv++;
    for (const { o, r } of med) { // rutorna för nära någon märks en gång per varv. (Bort från den man redan står nära går alltid på flykten, och alltid från en vän som ligger)
      const dk = flykt || o.lage === 'nere' ? dist(k, o) : Infinity, x0 = Math.max(0, Math.floor((o.x - r - ox) / RUT)), x1 = Math.min(W - 1, Math.floor((o.x + r - ox) / RUT)), y1 = Math.min(H - 1, Math.floor((o.y + r - oy) / RUT));
      for (let cy = Math.max(0, Math.floor((o.y - r - oy) / RUT)); cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) { const d = Math.hypot(o.x - (ox + (cx + 0.5) * RUT), o.y - (oy + (cy + 0.5) * RUT)); if (d < r && d < dk) nara[cy * W + cx] = varv; }
    }
    prev.fill(-1); ko[0] = fran; let n0 = 1;
    prev[fran] = fran;
    // (från målet söks det samtidigt bakåt, bara för att märka att det är instängt så fort ytan där är genomsökt)
    const stangd1 = (n: number) => { if (!vagg[n]) vagg[n] = stangd(st, k, ox + (n % W + 0.5) * RUT, oy + (Math.floor(n / W) + 0.5) * RUT) ? 2 : 1; return vagg[n] === 2 || nara[n] === varv; };
    let b0 = 1; bak[0] = till; sedd[till] = varv;
    for (let i = 0; i < n0 && i < b0 && prev[till] < 0; i++) for (const h of [0, 1]) {
      const c = h ? bak[i] : ko[i], cx = c % W, cy = Math.floor(c / W);
      for (const [ex, ey] of GRANNAR4) {
        const nx = cx + ex, ny = cy + ey, n = ny * W + nx;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || (h ? sedd[n] === varv : prev[n] >= 0)) continue;
        if (n !== till && n !== fran && stangd1(n)) continue;
        if (h) { sedd[n] = varv; bak[b0++] = n; } else { prev[n] = c; ko[n0++] = n; }
      }
    }
    if (prev[till] < 0) continue;
    const vag: number[] = [];
    for (let c = till; c !== fran; c = prev[c]) vag.push(c);
    for (let i = 0; i < vag.length; i++) { const [px, py] = mitt(vag[i]); if (i === vag.length - 1 || sikt(st, k.x, k.y, px, py) && fritt(k, px, py, flykt ?? fasta)) return i === 0 ? [mx, my, []] : [px, py, [[mx, my], ...vag.slice(1, i).map(mitt)]]; }
  }
  return undefined;
}
// så långt k når härifrån: skottet så länge hen har något kvar att skjuta eller kasta, annars slaget
const nuRack = (k: Kampe) => Math.max(VAP[k.vapen].rack, k.skott && (!VAP[k.vapen].kast?.reserv || k.reserv) ? VAP[k.vapen].kast?.rack ?? 0 : 0);
// finns det en väg från a till b förbi väggarna och vattnet, och för en kämpe också förbi de egna som fallit (de som står i vägen räknas inte,
// för de flyttar sig)? Sökningen går från båda hållen på en gång, så att den som är instängd märks så fort den mindre ytan är genomsökt. Ligger
// någon i vägen räcker det att k kommer till en plats där hen når b (steg 16.3.477). nu = kommer k fram som det är just nu,
// också förbi de andra fienderna som står och vännerna som slåss vid sitt mål?
export function nas(st: Strid, a: { x: number; y: number }, b: { x: number; y: number }, k?: Kampe, nu?: boolean) {
  const ligger = k ? fallna(st, k) : [];
  if (k && nu) {
    const star = st.kampar.filter(o => o !== k && o !== b && iStrid(o) && (o.sida !== k.sida || slass(st, o)));
    if (!star.length) return true; // utan dem är svaret det förra
    for (const o of star) ligger.push({ o, r: o.sida === k.sida ? STRID.van : STRID.kropp });
  }
  const ser = sikt(st, a.x, a.y, b.x, b.y);
  if (ser && (!ligger.length || Math.hypot(a.x - b.x, a.y - b.y) <= nuRack(k!) || fritt(k!, b.x, b.y, ligger))) return true;
  const RUT = rutAv(st), W = Math.ceil(st.w / RUT), H = Math.ceil(st.h / RUT), cell = (p: { x: number; y: number }) => clamp(Math.floor(p.y / RUT), 0, H - 1) * W + clamp(Math.floor(p.x / RUT), 0, W - 1);
  const c0 = cell(a), c1 = cell(b);
  if (c0 === c1) return true;
  const over = (x: number, y: number) => ligger.some(({ o, r }) => { const d = Math.hypot(o.x - x, o.y - y); return d < r && d < dist(k!, o) - 1e-9; }), kant = [[c0], [c1]], i = [0, 0];
  if (ligger.length) {
    const rack = nuRack(k!), skjuter = rack > VAP[k!.vapen].rack; kant[1] = [];
    const prova = (x: number, y: number) => { if (x > 0 && y > 0 && x < st.w && y < st.h && !over(x, y) && !iVagg(st, x, y) && sikt(st, x, y, b.x, b.y)) kant[1].push(cell({ x, y })); };
    if (skjuter) { const n = Math.ceil(rack / RUT); for (let ey = -n; ey <= n; ey++) for (let ex = -n; ex <= n; ex++) if (Math.hypot(ex, ey) * RUT <= rack) prova(b.x + ex * RUT, b.y + ey * RUT); }
    else for (let i = 0; i < PLATSER; i++) prova(b.x + Math.cos(2 * Math.PI * i / PLATSER) * platsAvst(k!), b.y + Math.sin(2 * Math.PI * i / PLATSER) * platsAvst(k!)); // platserna vid målet, som i platsVid
    if (kant[1].includes(c0)) return true;
  }
  const sedd = new Int8Array(W * H);
  sedd[c0] = 1; for (const c of kant[1]) sedd[c] = 2;
  while (i[0] < kant[0].length && i[1] < kant[1].length) for (const h of [0, 1]) {
    const c = kant[h][i[h]++];
    if (c === undefined) break;
    const cx = c % W, cy = Math.floor(c / W);
    for (const [ex, ey] of GRANNAR4) {
      const nx = cx + ex, ny = cy + ey, n = ny * W + nx;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || sedd[n] === h + 1) continue;
      if (sedd[n] === 2 - h) return true;
      const x = (nx + 0.5) * RUT, y = (ny + 0.5) * RUT;
      if (sedd[n] < 0 || stangd(st, a, x, y) && stangd(st, b, x, y) || over(x, y)) { sedd[n] = -1; continue; }
      sedd[n] = h + 1; kant[h].push(n);
    }
  }
  return false;
}
// alla som står eller ligger i vägen för k på väg till mx, my, med avståndet hen håller till dem
const allaIVagen = (st: Strid, k: Kampe, mx: number, my: number): Vaj[] => st.kampar.filter(o => o !== k && (iStrid(o) || liggerIVagen(k, o)) && Math.hypot(o.x - mx, o.y - my) > 0.01).map(o => ({ o, r: o.sida === k.sida ? STRID.van : STRID.kropp }));
const VRID = [0.6, -0.6, 1.2, -1.2, 1.5, -1.5]; // åt sidan, mer och mer, när den raka vägen är stängd
const VRID1 = [0.6, 1.2, 1.5]; // till platsen vid målet bara åt ett håll (steg B.34)
const RUNT = [...VRID, 2.1, -2.1, 2.7, -2.7, Math.PI]; // den som flyr går åt alla håll, också bakåt (steg B.31)
function ga(st: Strid, k: Kampe, mx: number, my: number, langd: number, vrid = VRID) {
  let dx = mx - k.x, dy = my - k.y, d = Math.hypot(dx, dy);
  if (d < 1e-6) return;
  const fi = ivagen(st, k, mx, my), hinder = () => allaIVagen(st, k, mx, my);
  let om = false;
  if (k.runtP && k.runtP.mal === k.mal && Math.hypot(k.runtP.tx - mx, k.runtP.ty - my) <= STRID.kropp && k.lage !== 'flykt' && !(sikt(st, k.x, k.y, mx, my) && (k.runtP.hela || fritt(k, mx, my, hinder())))) { // på väg runt: till punkten på vägen innan hen går rakt på igen
    const q = k.runtP;
    // ett steg mot (x, y). En vän som själv är på väg runt flyttar sig: på en omväg till platsen väntar hen på den i stället för att söka en ny väg (steg 16.3.495)
    const gar = (o: Kampe) => o !== k && o.sida === k.sida && iStrid(o) && !!o.runtP && !o.fastnat;
    const mot = (x: number, y: number) => {
      const qd = Math.hypot(x - k.x, y - k.y), ql = Math.min(langd, qd);
      if (qd <= 0.1) return false;
      const qx = k.x + (x - k.x) / qd * ql, qy = k.y + (y - k.y) / qd * ql;
      if (!fri(st, k, qx, qy, fi, mx, my)) return !!q.om && ivagenAv(st, k, qx, qy, (_, o) => gar(o));
      k.x = qx; k.y = qy; return true;
    };
    if (mot(q.x, q.y)) return;
    if (q.rest && Math.hypot(q.x - k.x, q.y - k.y) <= 0.1) { // framme vid punkten: till nästa på samma väg, om den är fri
      const fria = hinder().filter(h => !gar(h.o)), n = q.rest.findIndex(([x, y]) => sikt(st, k.x, k.y, x, y) && fritt(k, x, y, fria));
      if (n >= 0 && mot(...q.rest[n])) { k.runtP = { ...q, x: q.rest[n][0], y: q.rest[n][1], rest: q.rest.slice(0, n) }; return; }
    }
    om = !!q.om;
  }
  k.runtP = undefined;
  if (!om) { // (omvägen till platsen är stängd eller slut: den räknas om härifrån)
    if ((st.hinder || varld) && !sikt(st, k.x, k.y, mx, my)) { // bakom en vägg: mot nästa punkt på vägen runt
      const p = vagRunt(st, k, mx, my, fi);
      if (p) { dx = p[0] - k.x; dy = p[1] - k.y; d = Math.hypot(dx, dy); if (d < 1e-6) return; if (p[2]) k.runtP = { x: p[0], y: p[1], tx: mx, ty: my, mal: k.mal, hela: true }; } // den långa omvägen gås till nästa punkt innan den söks igen
    }
    const l = Math.min(langd, d), x = clamp(k.x + dx / d * l, KANT, st.w - KANT), y = clamp(k.y + dy / d * l, KANT, st.h - KANT);
    if (fri(st, k, x, y, fi, mx, my)) { k.x = x; k.y = y; return; }
    // runt åt samma håll som förra steget, så att hen inte går fram och tillbaka (steg B.20). Sidan hen valt håller hen tills vägen
    // runt räknas om eller striden ändras (målet byts eller det hen går mot flyttar sig mer än en kropp): är den egna sidan stängd står
    // hen kvar, som den som backar utan väg bort, i stället för att vända till den andra sidan (steg 16.3.289)
    const v = Math.atan2(dy, dx), sida = k.runtSida ?? 1;
    let fast = false; // något som inte flyttar sig stänger ett av stegen åt sidan: en vägg, vattnet, en vän som fallit, någon, vän eller fiende, som står framme vid sitt mål eller en som själv står och väntar
    const haller = hallerSida(k, mx, my);
    for (const r0 of vrid) {
      if (haller && r0 < 0) continue;
      const r = r0 * sida;
      const nx = clamp(k.x + Math.cos(v + r) * l, KANT, st.w - KANT), ny = clamp(k.y + Math.sin(v + r) * l, KANT, st.h - KANT);
      if (fri(st, k, nx, ny, fi, mx, my)) { k.x = nx; k.y = ny; if (!haller) valjSida(k, r > 0 ? 1 : -1, mx, my); return; }
      fast ||= stangd(st, k, nx, ny) || ivagenAv(st, k, nx, ny, (_, o) => liggerIVagen(k, o) || o !== k && o.sida === k.sida && iStrid(o) && (!!o.fastnat || slass(st, o))) || fi.some(o => slass(st, o) && Math.hypot(o.x - nx, o.y - ny) < STRID.kropp);
    }
    // stängt åt alla håll: vägen runt dem som står i vägen, vänner som fiender (som på flykten); finns ingen står hen kvar. På väg till sin
    // plats vid målet väntar hen på vännerna som står, för de flyttar sig, men inte på en vägg, vattnet, en vän som fallit, en som slåss vid sitt mål eller en som själv väntar: då tar hen vägen runt (steg 16.3.477 och 16.3.495).
    // Finns ingen väg runt heller väljer hen håll på nytt
    if (vrid !== VRID && !fast) return;
  }
  // En vän som står tätt intill det hen är på väg till stänger bara det sista steget dit: då går hen så långt vägen räcker (steg 16.3.477)
  const p = vagRunt(st, k, mx, my, fi, hinder()) ?? vagRunt(st, k, mx, my, fi, hinder().map(({ o, r }) => ({ o, r: Math.min(r, Math.hypot(o.x - mx, o.y - my)) })));
  if (!p) return;
  const pd = Math.hypot(p[0] - k.x, p[1] - k.y), pl = Math.min(langd, pd);
  if (pd < 1e-6) return;
  const px = k.x + (p[0] - k.x) / pd * pl, py = k.y + (p[1] - k.y) / pd * pl;
  if (fri(st, k, px, py, fi, mx, my)) {
    k.x = px; k.y = py; k.runtP = { x: p[0], y: p[1], tx: mx, ty: my, mal: k.mal, rest: p[3], ...(vrid !== VRID ? { om: true } : {}) };
    const kors = dx * (p[1] - py) - dy * (p[0] - px); // vägen runt är omräknad: sidan blir den vägen går åt
    if (Math.abs(kors) > 1e-6) valjSida(k, kors > 0 ? 1 : -1, mx, my);
  }
}
// platsen varifrån k når det som ligger vid (x, y): inom r rutor därifrån, fri från väggarna och från dem som står eller ligger, och med en väg
// dit, prövad som platserna vid målet (platsVid). Den som redan når står på den, och den plats hen valt behålls. Finns ingen når hen det inte
// härifrån och gör något annat i stället för att stå och vänta på det: ett baner, ett vapen eller en vän som fallit (steg 16.3.477)
// Det hen är på väg till går hen till tills hen är framme, det är borta eller vägen stängs, också när vägen runt en vägg först leder bort
// från det: annars vänder hen vid STRID.hamta och går av och an mellan det och målet
const vagTill = (k: Kampe, o: { x: number; y: number }) => k.tillP?.x === o.x && k.tillP.y === o.y;
// (prova: bara frågan om k kommer fram, för någon annans räkning)
const NER = 0.6; // så nära står den som tar upp något från marken
function platsInom(st: Strid, k: Kampe, x: number, y: number, r: number, prova = false): { x: number; y: number } | undefined {
  const slapp = () => { if (!prova && vagTill(k, { x, y })) k.tillP = undefined; }; // framme, eller ingen väg längre: vägen dit glöms
  if (Math.hypot(k.x - x, k.y - y) <= r) { slapp(); return k; }
  const hinder = allaIVagen(st, k, x, y), fi = ivagen(st, k, x, y);
  const gar = (px: number, py: number) => px >= KANT && py >= KANT && px <= st.w - KANT && py <= st.h - KANT && !stangd(st, k, px, py)
    && hinder.every(h => Math.hypot(h.o.x - px, h.o.y - py) >= Math.min(h.r, dist(k, h.o)))
    && (sikt(st, k.x, k.y, px, py) && fritt(k, px, py, hinder) || !!vagRunt(st, k, px, py, fi, hinder));
  const q = k.tillP;
  if (q && vagTill(k, { x, y }) && gar(q.px, q.py)) return { x: q.px, y: q.py };
  const valj = (px: number, py: number) => { if (prova) return { x: px, y: py }; k.tillP = { x, y, px, py }; k.runtP = undefined; return { x: px, y: py }; };
  if (gar(x, y)) return valj(x, y);
  const v = 2 * Math.PI / PLATSER, i0 = Math.round(Math.atan2(k.y - y, k.x - x) / v);
  for (let n = 0; n < PLATSER; n++) { // runt om det, den närmaste först
    const a = (i0 + (n % 2 ? 1 : -1) * Math.ceil(n / 2)) * v, px = x + Math.cos(a) * r * 0.9, py = y + Math.sin(a) * r * 0.9;
    if (gar(px, py)) return valj(px, py);
  }
  slapp();
  return undefined;
}
// k går mot platsen p; false = det gick inte att ta ett steg dit, och då gör hen något annat
function gaTill(st: Strid, k: Kampe, p: { x: number; y: number }, dt: number) {
  const x0 = k.x, y0 = k.y;
  if (!k.runtP?.till) k.runtP = undefined; // vägen runt mot målet är en annan
  ga(st, k, p.x, p.y, Math.min(Math.hypot(p.x - x0, p.y - y0), farten(k) * dt));
  if (k.runtP) k.runtP.till = true;
  return k.x !== x0 || k.y !== y0;
}
// sidan k går runt dem som står i vägen åt, och dit hen var på väg när hen valde den (steg 16.3.289)
// står o framme vid sitt mål och slåss? Då flyttar hen sig inte ur vägen
const slass = (st: Strid, o: Kampe) => { const m = st.kampar.find(q => q.id === o.mal); return !!m && dist(o, m) <= VAP[o.vapen].rack; };
// håller k sidan hen valt? Så länge målet är detsamma och det hen är på väg till inte flyttat sig mer än en kropp
const hallerSida = (k: Kampe, mx: number, my: number) => k.runtSida !== undefined && k.runtMot?.mal === k.mal && !!k.runtMot && Math.hypot(k.runtMot.x - mx, k.runtMot.y - my) <= STRID.kropp;
function valjSida(k: Kampe, sida: 1 | -1, mx: number, my: number) { k.runtSida = sida; k.runtMot = { x: mx, y: my, mal: k.mal }; }

// hållet till en ny plats vid målet väljs när platsen väljs: står någon i vägen är det hållet som vägen förbi alla som står eller ligger där
// går åt, och det håller hen sedan (hallerSida). Annars tar hen första steget åt ena hållet och går tillbaka när vägen räknats (steg 16.3.495).
// Finns ingen väg nu går hen åt det håll platsen ligger, sett från målet (sida)
function valjHall(st: Strid, k: Kampe, x: number, y: number, sida: number) {
  const hinder = allaIVagen(st, k, x, y), p = sikt(st, k.x, k.y, x, y) && fritt(k, x, y, hinder) ? undefined : vagRunt(st, k, x, y, ivagen(st, k, x, y), hinder);
  const kors = p ? (x - k.x) * (p[1] - k.y) - (y - k.y) * (p[0] - k.x) : 0;
  if (Math.abs(kors) > 1e-6) valjSida(k, kors > 0 ? 1 : -1, x, y); else if (Math.abs(sida) > 0.2) valjSida(k, sida > 0 ? 1 : -1, x, y);
}

// avståndet den som inte slåss håller till en fara (steg 16.3.485, Undsättningen): utanför avståndet där just den anfaller (anfall), med
// marginal, och aldrig mindre än STRID.hjalpAvst. En räkning för hjälparen i striden och för den som väntar på att få vårda (halsa.ts)
export const hallAvst = (f: { anfall?: number }) => Math.max(STRID.hjalpAvst, (f.anfall ?? STRID.hjalpNara) + STRID.hjalpMarg);
// luften till farorna från (x, y): hur långt utanför hallAvst man är för den fara man är minst utanför (mindre än 0 = för nära), och den faran
export function luftTill<T extends { x: number; y: number; anfall?: number }>(faror: T[], at: { x: number; y: number }): { l: number; f?: T } {
  let l = Infinity, f: T | undefined;
  for (const o of faror) { const d = Math.hypot(o.x - at.x, o.y - at.y) - hallAvst(o); if (d < l) { l = d; f = o; } }
  return { l, f };
}

// hjälparens steg (steg 15.1.59): står en fiende för nära (hallAvst) går hen först rakt bort från den. Annars går hen mot
// platsen p, men aldrig närmare en fiende än så, och går det inte bort aldrig närmare än hen står: vägen går runt dem som slåss, åt den
// sida hen valt så länge platsen är densamma (som den som går runt i ga, steg 16.3.289). Är den sidan stängd väntar hen
function hjalpGa(st: Strid, k: Kampe, p: NonNullable<Kampe['hjP']>, langd: number, fi: Kampe[]) {
  const x0 = k.x, y0 = k.y, { l: l0, f } = luftTill(fi, k), v = Math.atan2(p.y - y0, p.x - x0), r = Math.hypot(p.x - x0, p.y - y0);
  if (f && l0 < 0) { const d = Math.max(0.01, dist(f, k)); ga(st, k, x0 + (x0 - f.x) / d * 2, y0 + (y0 - f.y) / d * 2, langd); if (luftTill(fi, k).l > l0 + 1e-6) return; k.x = x0; k.y = y0; }
  for (const a of sikt(st, x0, y0, p.x, p.y) ? [0, ...VRID, 2.1, -2.1] : [0]) { // bakom en vägg finns bara vägen runt den (ga)
    if (p.sida && a * p.sida < 0) continue;
    k.x = x0; k.y = y0;
    ga(st, k, x0 + Math.cos(v + a) * r, y0 + Math.sin(v + a) * r, langd);
    if (luftTill(fi, k).l >= Math.min(0, l0) - 1e-6 && (k.x !== x0 || k.y !== y0)) { if (a) p.sida = a > 0 ? 1 : -1; return; }
  }
  k.x = x0; k.y = y0;
}
// Flykten (steg B.31): hen väljer den närmaste tillflykten som det finns en väg till förbi fienderna, med de vänner som står och slåss
// som hinder att gå runt, och helst på avstånd från fienderna. Finns ingen väg springer hen bort från de närmaste fienderna
function flyVal(st: Strid, k: Kampe) {
  const fi = st.kampar.filter(o => o.sida !== k.sida && iStrid(o)), van = st.kampar.filter(o => o !== k && o.sida === k.sida && iStrid(o));
  const jagare = jagarna(st, k);
  // den som jagas har ingen tillflykt i byn, för de följer med in: hen springer ut mot kanten, helst en som ingen av dem står närmare än
  // hen själv, så att hen inte vänder tillbaka mot dem, och samma kant tills vägen dit är stängd (steg 16.3.556)
  const hos = (m: { x: number; y: number }) => jagare.some(o => Math.hypot(o.x - m.x, o.y - m.y) <= Math.hypot(k.x - m.x, k.y - m.y)) ? 1 : 0, bort = (m: { x: number; y: number }) => Math.hypot(m.x - k.x, m.y - k.y);
  const till: { x: number; y: number; i?: number }[] = k.fly && !jagare.length ? [k.fly, ...(k.flyAndra ?? [])] : [{ x: 0, y: k.y }, { x: st.w, y: k.y }, { x: k.x, y: 0 }, { x: k.x, y: st.h }].map((m, i) => ({ ...m, i })).sort((a, b) => hos(a) - hos(b) || (jagare.length ? Number(b.i === k.flyVag?.m?.i) - Number(a.i === k.flyVag?.m?.i) : 0) || bort(a) - bort(b));
  for (const [f, v] of [[STRID.flyHall, STRID.van], [STRID.kropp, STRID.kropp], [STRID.flyTrang, STRID.flyTrang]]) { // helst på avstånd, annars tätt förbi, och sist trängande mellan dem (steg B.45)
    const hinder = [...fi.map(o => ({ o, r: f })), ...van.map(o => ({ o, r: v }))];
    for (const m of till) {
      const mx = clamp(m.x, KANT, st.w - KANT), my = clamp(m.y, KANT, st.h - KANT);
      if (sikt(st, k.x, k.y, mx, my) && fritt(k, mx, my, hinder)) return { t: st.t, x: mx, y: my, m };
      const p = vagRunt(st, k, mx, my, fi, hinder);
      if (p) return { t: st.t, x: p[0], y: p[1], m };
    }
  }
  // bort från de närmaste fienderna: den riktning där de är längst bort (de närmaste väger mest)
  // (bara de riktningar som går att gå, samma prövning som steget, och den hen springer åt behålls tills den stängs, steg B.61)
  const gar = (v: number) => flyFri(st, k, v, farten(k) * STRID.tick, fi);
  const forr = k.flyVag?.v;
  if (forr !== undefined && gar(forr)) return { t: st.t, x: k.x, y: k.y, v: forr };
  let bast: number | undefined, bv = Infinity;
  for (let i = 0; i < 16; i++) {
    const v = i * Math.PI / 8, x = clamp(k.x + Math.cos(v) * 2, KANT, st.w - KANT), y = clamp(k.y + Math.sin(v) * 2, KANT, st.h - KANT);
    if (!gar(v)) continue;
    const h = fi.reduce((a, o) => { const dx = x - k.x, dy = y - k.y, u = clamp(((o.x - k.x) * dx + (o.y - k.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); return a + 1 / Math.max(0.1, Math.hypot(k.x + dx * u - o.x, k.y + dy * u - o.y)) ** 2 + 1 / Math.max(0.1, Math.hypot(o.x - x, o.y - y)) ** 2; }, 0);
    if (h < bv) { bv = h; bast = v; }
  }
  return { t: st.t, x: k.x, y: k.y, ...(bast !== undefined ? { v: bast } : {}) };
}
// går steget åt hållet v: fritt från väggar och andra, och inte närmare den närmaste fienden (steg B.61)
const narmastFi = (fi: Kampe[], x: number, y: number) => fi.reduce((a, o) => Math.min(a, Math.hypot(o.x - x, o.y - y)), Infinity);
function flyFri(st: Strid, k: Kampe, v: number, l: number, fi: Kampe[]) {
  const x = k.x + Math.cos(v) * l, y = k.y + Math.sin(v) * l;
  return x >= KANT && y >= KANT && x <= st.w - KANT && y <= st.h - KANT && fri(st, k, x, y, fi, x, y) && narmastFi(fi, x, y) >= narmastFi(fi, k.x, k.y) - 1e-6;
}
function flySteg(st: Strid, k: Kampe, lang: number) {
  let v = k.flyVag;
  if (!v || st.t - v.t >= STRID.flySek || v.v === undefined && Math.hypot(v.x - k.x, v.y - k.y) < 0.1) v = k.flyVag = flyVal(st, k);
  if (v.m) { ga(st, k, v.x, v.y, lang, RUNT); return; }
  // ingen tillflykt att nå: åt sitt håll tills det är stängt, sedan väljs ett nytt; går inget steg står hen kvar (steg B.61)
  const fi = st.kampar.filter(o => o.sida !== k.sida && iStrid(o));
  if (v.v !== undefined && !flyFri(st, k, v.v, lang, fi)) { k.flyVag = undefined; v = k.flyVag = flyVal(st, k); }
  if (v.v !== undefined && flyFri(st, k, v.v, lang, fi)) { k.x += Math.cos(v.v) * lang; k.y += Math.sin(v.v) * lang; }
}

// den som står i någon annan (eller för nära) kliver isär (steg B.19): dit det blir längst till den närmaste, och den som når sin
// motståndare står kvar inom räckhåll
function isar(st: Strid, k: Kampe, m: Kampe | undefined, dt: number) {
  const andra = st.kampar.filter(o => o !== k && iStrid(o) && !o.ligger);
  // två vänner får gå tätt förbi varandra när en av dem är på väg fram, vem av dem det än är: annars kliver den ena isär och går fram igen, av och an (steg 16.3.477 och 16.3.495)
  const vag = !!m && dist(k, m) > VAP[k.vapen].rack;
  const minst = (o: Kampe) => o.sida === k.sida ? (vag || m && o.mal === m.id && dist(o, m) > VAP[o.vapen].rack ? STRID.kropp : STRID.van) : Math.min(STRID.kropp, VAP[k.vapen].rack * 0.9, VAP[o.vapen].rack * 0.9);
  const luft = (x: number, y: number) => { let l = Infinity; for (const o of andra) l = Math.min(l, Math.hypot(o.x - x, o.y - y) - minst(o)); return l; };
  const nu = luft(k.x, k.y);
  if (nu >= -STRID.isarSlack) return;
  const l = farten(k) * dt * STRID.isarFart, rack = VAP[k.vapen].rack, nar = !!m && dist(k, m) <= rack;
  let bast: [number, number] | undefined, bl = nu;
  for (let i = 0; i < 8; i++) {
    const v = (i + (k.id % 2) / 2) * Math.PI / 4, x = clamp(k.x + Math.cos(v) * l, KANT, st.w - KANT), y = clamp(k.y + Math.sin(v) * l, KANT, st.h - KANT);
    if (iVagg(st, x, y) || (nar && Math.hypot(m!.x - x, m!.y - y) > rack)) continue;
    if (andra.some(o => o.sida !== k.sida && Math.hypot(o.x - x, o.y - y) < STRID.kropp && Math.hypot(o.x - x, o.y - y) < dist(k, o) - 1e-9)) continue; // aldrig närmare en fiende
    const a = luft(x, y); if (a > bl + 1e-6) { bl = a; bast = [x, y]; }
  }
  if (bast) { k.x = bast[0]; k.y = bast[1]; }
}

// blödningen under striden (steg 9.5.18): den empatiske går till en vän som ligger och blöder när tiden kvar är kortare än det som
// är kvar av striden och ingen fiende står nära vännen, drar undan hen och trycker på såret, och går sedan tillbaka in i striden
const blodSek = (k: Kampe) => k.skador.reduce((a, w) => a + (w.ny ? SKADOR[w.k].blod * w.g * (w.hud ?? 1) * STRID.blodSek * stridTakt() * (w.fast ? STRID.fastBlod : 1) : 0), 0);
function raddaSteg(st: Strid, k: Kampe, dt: number) {
  if (k.bar !== undefined) return barSteg(st, k, dt);
  if (!sortAv(k).raddar || !k.hjalp && (k.emp ?? 0) < STRID.raddaEmp) return false; // hjälparna går alltid till den som fallit (steg 9.5.20)
  let v = k.raddar !== undefined ? st.kampar.find(o => o.id === k.raddar) : undefined;
  // kommer hen fram till den fallne (som då inte är något hinder, liggerIVagen)?
  const fram = (o: Kampe) => { const f = k.raddar; k.raddar = o.id; const p = platsInom(st, k, o.x, o.y, 1); k.raddar = f; return p; };
  let p = v && fram(v);
  if (v && (v.lage !== 'nere' || !blodSek(v) || !p)) { k.raddar = undefined; v = undefined; }
  if (!v) {
    const kvar = STRID.maxTid - st.t;
    v = st.kampar.filter(o => o !== k && o.sida === k.sida && o.lage === 'nere' && blodSek(o) > 0 && (k.hjalp || (o.blod - HALSA.blodDod) / (blodSek(o) * STRID.tryckSjalv) < kvar) // hjälparen går till alla som fallit (steg 9.5.20)
      && !st.kampar.some(f => f.sida !== k.sida && iStrid(f) && dist(f, o) < STRID.vardNara)).sort((a, b) => dist(k, a) - dist(k, b)).find(o => p = fram(o));
    if (!v) return false;
    k.raddar = v.id; k.mal = undefined;
  }
  if (dist(k, v) > 1) return gaTill(st, k, p!, dt);
  // hjälparen lyfter upp hen och bär hen till väntplatsen (steg 12.1.87, barSteg)
  if (k.hjalp) { k.bar = v.id; k.raddar = undefined; k.mal = undefined; if (!iVagg(st, v.x, v.y)) { k.x = v.x; k.y = v.y; } st.logg.push({ t: st.t, h: 'lyfter', a: k.id, b: v.id }); return true; }
  // drar undan hen från fienderna och trycker på såren: de slutar blöda i striden
  const f = st.kampar.filter(o => o.sida !== k.sida && iStrid(o)).sort((a, b) => dist(a, v) - dist(b, v))[0];
  if (f) { // drar undan hen, men aldrig in i en vägg eller ut i vattnet (på kartan, steg 10.1.4)
    const d = Math.max(0.01, dist(f, v)), nx = clamp(v.x + (v.x - f.x) / d * STRID.draUndan, 0.3, st.w - 0.3), ny = clamp(v.y + (v.y - f.y) / d * STRID.draUndan, 0.3, st.h - 0.3);
    if (!iVagg(st, nx, ny)) { v.x = nx; v.y = ny; }
    if (!iVagg(st, v.x, v.y)) { k.x = v.x; k.y = v.y; }
  }
  for (const w of v.skador) w.ny = 0;
  varld?.tryck?.(v, k);
  st.logg.push({ t: st.t, h: 'raddar', a: k.id, b: v.id });
  k.raddar = undefined;
  return true;
}
// hjälparen bär den fallne bort från fienderna, långsamt, tills ingen fiende är närmare än hallAvst (väntplatsen), och
// lägger hen ner där och trycker på såren (steg 12.1.87). Den som bärs följer med
function barSteg(st: Strid, k: Kampe, dt: number) {
  const v = st.kampar.find(o => o.id === k.bar);
  if (!v || v.lage !== 'nere') { k.bar = undefined; return false; }
  const fi = st.kampar.filter(o => o.sida !== k.sida && iStrid(o)), { l, f } = luftTill(fi, k);
  if (f && l < 0) {
    const d = Math.max(0.01, dist(f, k));
    ga(st, k, clamp(k.x + (k.x - f.x) / d * 2, 0.3, st.w - 0.3), clamp(k.y + (k.y - f.y) / d * 2, 0.3, st.h - 0.3), farten(k) * STRID.barFart * dt);
    v.x = k.x; v.y = k.y;
    if (luftTill(fi, k).l < 0) return true;
  }
  for (const w of v.skador) w.ny = 0;
  varld?.tryck?.(v, k);
  st.logg.push({ t: st.t, h: 'raddar', a: k.id, b: v.id });
  k.bar = undefined;
  return true;
}
function falla(st: Strid, k: Kampe, h: 'nere' | 'dod' | 'ger' | 'flykt', rad: Handelse = h) {
  k.bar = undefined; // den som bar någon släpper hen (steg 12.1.87)
  if (h === 'nere' || h === 'flykt') k.fallT ??= st.t; // när hen föll eller vände
  if (h === 'flykt' || h === 'ger') k.vek = true;
  if (h === 'flykt') k.flyFran ??= { x: k.x, y: k.y }; // där hen vände: ett djur följer efter så många rutor därifrån (KAMPAR.fly, steg B.25)
  k.lage = h; k.mal = undefined; k.ligger = undefined; k.bocker = undefined;
  if (h === 'ger') for (const v of st.kampar) if (v.sida === k.sida && v !== k && iStrid(v)) v.modNu -= STRID.smitta * modFall(v); // varje bybo som gett upp sänker de andras mod (steg 8.8.8)
  st.logg.push({ t: st.t, h: rad, a: k.id });
  varld?.fall?.(k, h); // på kartan är den som dör död direkt (steg 10.1.4)
  // när en faller eller flyr sjunker modet hos de andra på samma sida (steg 3.7.1 och B.23)
  const mg = modRad(k); // den som gav mod (MODGIVARE, steg 15.5.10)
  if (h === 'nere' || h === 'dod' || h === 'flykt') for (const v of st.kampar) if (v.sida === k.sida && v !== k && iStrid(v)) v.modNu -= (STRID.modVan + (mg?.faller && h !== 'flykt' ? mg.faller() : 0)) * modFall(v);
  if (mg?.h && (h === 'nere' || h === 'dod') && !AVS[st.avsikt].lek) st.logg.push({ t: st.t, h: mg.h, a: k.id }); // steg 3.7.12
  if (k.baner !== undefined && h !== 'flykt') tappaBaner(st, k); // den som faller eller ger upp tappar banret; den som flyr tar det med sig (steg 15.5.13)
}
// någon går emellan (steg 10.1.4): de som står slutar slåss, och striden tar slut utan vinnare
export function skilj(st: Strid) { for (const k of st.kampar) if (iStrid(k)) { k.lage = 'ger'; k.mal = undefined; st.logg.push({ t: st.t, h: 'skild', a: k.id }); } }
export const starKvar = (k: Kampe) => iStrid(k);
// den som stod kvar och slogs: hen står än, eller föll eller dog där hen stod, utan att ha gett upp eller flytt före det (steg 16.3.225)
export const stodKvar = (k: Kampe) => !k.vek && (iStrid(k) || k.lage === 'nere' || k.lage === 'dod');

// stridens takt (steg B.7): så mycket av det som går per sekund (blödningen) som hinner gå per sekund på klockan
// slagets tyngd mot den som står och slåss (steg B.10): i snitt, och för ett slag
const tyngdSnitt = () => STRID.latt + (1 - STRID.latt) / (STRID.latthet + 1);
// bytet på jakten har egna tal (Byte, steg 16.3.401): också kastet kan bara snudda vid det
const tyngd = (st: Strid, b: Kampe) => { const t = b.byte ?? (utsatt(b) ? undefined : STRID); return t ? t.latt + (1 - t.latt) * Math.pow(slump(st), t.latthet) : 1; };
export const stridTakt = () => tyngdSnitt() / STRID.glesare;
const slar = (a: Kampe) => { a.slag++; }; // ett anfall till, för rapporten
// ---------- slaget som händelse (steg 10.1.3) ----------
// hur ett anfall kan gå: raden som säger det är anfallets händelse. I parera och duck står försvararen först (a) och den som slog sedan (b)
const UTFALL = new Set<Handelse>(['traff', 'tog', 'miss', 'parera', 'duck', 'vada', 'knuff', 'omkull', 'krok', 'avvapna', 'stot', 'finte', 'grepp']);
// anfallet som just gjordes (raderna från n0) märks som en händelse med längden vant (sekunder på klockan)
function markSlag(st: Strid, n0: number, vant: number) {
  for (let i = n0; i < st.logg.length; i++) if (UTFALL.has(st.logg[i].h)) { st.logg[i].sl = 1; st.logg[i].l = Math.round(vant * 1000) / 1000; return; }
}
// ett anfall som händelse: när, hur länge, vem som anföll (fran) och vem det gällde (mot), vapnet, om det kastades och hur det gick
export interface SlagHandelse { t: number; l: number; fran: number; mot: number; v?: Vapen; kast?: 1; nx?: number; ny?: number; utfall: Handelse; rad: number }
// fran: raderna före den hoppas över (bilden tar bara det nya efter varje stridssteg, steg 12.1.104)
// har någon slagit ett slag? En strid utan slag skrivs inte som en strid i byns logg och krönika (steg B.18, "Larmet" i fliken Människan)
export const harSlagits = (st: Strid) => st.logg.some(r => r.sl);
export function slagen(st: Strid, fran = 0): SlagHandelse[] {
  const ut: SlagHandelse[] = [];
  for (let rad = Math.max(0, fran); rad < st.logg.length; rad++) {
    const r = st.logg[rad];
    if (!r.sl) continue;
    const forsvar = r.h === 'parera' || r.h === 'duck';
    ut.push({ t: r.t, l: r.l ?? 0, fran: (forsvar ? r.b : r.a)!, mot: (forsvar ? r.a : r.b)!, v: forsvar ? undefined : r.v, kast: r.kast, nx: r.nx, ny: r.ny, utfall: r.h, rad });
  }
  return ut;
}
const utsatt = (b: Kampe) => b.lage === 'nere' || b.lage === 'flykt' || b.ligger || b.bocker;
// öppningen (steg B.7): den som står och slåss med någon nära väjer och tar emot slagen, så man väntar på en öppning (Kampe.oppning);
// den som ligger, böjer sig ner, flyr eller ännu inte är i närstrid ger en genast
const oppen = (st: Strid, m: Kampe) => utsatt(m) || !st.kampar.some(o => o.sida !== m.sida && iStrid(o) && dist(o, m) <= STRID.nara);
const klar = (st: Strid, k: Kampe, m: Kampe) => k.vant <= 0 && (!k.oppning || oppen(st, m));
const klarKast = (st: Strid, k: Kampe, m: Kampe) => klar(st, k, m) && (!k.kastVant || oppen(st, m));
export const chansMot = (a: Kampe, b: Kampe, skick: number) => clamp((STRID.traffBas + (skick - b.st.skicklighet) * STRID.traffPer - (b.st.smidighet - 10) * STRID.smidUndan) * kroppTraff(a), STRID.traffMin, STRID.traffMax) * (b.byte ? b.byte.traff * (b.overraskad ? b.byte.osedd : b.byte.flyr) : utsatt(b) ? STRID.utsatt : 1); // bytet på jakten har egna tal (Byte); den som ligger, böjer sig ner eller vänt ryggen är lätt att träffa
const duckar = (st: Strid, b: Kampe, f = 1) => !b.ligger && !b.overraskad && !b.bocker && !b.balans && b.bar === undefined && slump(st) < f * STRID.duck * Math.max(0, 1 + STRID.duckSmid * (b.st.smidighet - 10)) * rorlighet(b) * (1 - STRID.ontVarj * ontAv(b)) * (b.klader.some(kladTung) ? 1 - STRID.duckTung : 1);
// djuret med flera naturliga vapen väljer sitt nästa ur raden i KAMPAR (steg 16.3.370): när striden börjar och efter varje slag, så att det går
// så nära som just det vapnet räcker. Den som har ett enda vapen drar ingen slump
function valjNaturligt(st: Strid, k: Kampe) { const d = sortAv(k); if (d.naturligt && Object.keys(d.vapen).length > 1) k.vapen = naturligtVapen(d, slump(st)); }
// det första slaget, kastet eller knuffen mot den överraskade (steg B.30): hen värjer sig inte, och sedan är hen med
function slaEtt(st: Strid, a: Kampe, b: Kampe, f: (st: Strid, a: Kampe, b: Kampe) => void = slaEtt0) { const o = st.kampar.filter(k => k.overraskad && k.sida !== a.sida), n = st.logg.length; f(st, a, b); valjNaturligt(st, a); markt(st, o, n); }
// två mot en är farligt (steg 8.7.7): den inringade är lättare att träffa. Missar slaget skrivs det i loggen
function missar(st: Strid, a: Kampe, b: Kampe) {
  const omringad = st.kampar.filter(o => o.sida === a.sida && o !== a && iStrid(o) && o.mal === b.id).length;
  if (slump(st) < Math.min(0.95, chansMot(a, b, a.st.skicklighet) * (1 + STRID.ringad * omringad))) return false;
  st.logg.push({ t: st.t, h: 'miss', a: a.id, b: b.id, v: a.vapen }); return true;
}
const skoldUppe = (b: Kampe) => !!b.skold && !b.skoldNere;
// från sidan och bakifrån (steg 15.5.9, Striden i detalj: Ingen taktik): b är vänd mot sitt mål, och utan mål mot den närmaste
// fienden som står. Framifrån är inom STRID.framVinkel grader åt vardera sidan om den riktningen. Riktningen sparas inte utan
// räknas när slaget kommer
const FRAM_COS = () => Math.cos(STRID.framVinkel * Math.PI / 180);
function framifran(st: Strid, b: Kampe, a: Kampe) {
  let m = b.mal !== undefined ? st.kampar.find(k => k.id === b.mal && k.lage !== 'dod' && k.lage !== 'borta') : undefined;
  if (!m) { let bd = Infinity; for (const o of st.kampar) if (o.sida !== b.sida && iStrid(o) && !o.ligger) { const d = dist(o, b); if (d < bd) { bd = d; m = o; } } }
  if (!m || m === a) return true;
  const vx = m.x - b.x, vy = m.y - b.y, ax = a.x - b.x, ay = a.y - b.y, l = Math.hypot(vx, vy) * Math.hypot(ax, ay);
  return l < 1e-9 || (vx * ax + vy * ay) / l >= FRAM_COS() - 1e-9;
}
function markt(st: Strid, o: Kampe[], n: number) { for (const k of o) if (st.logg.slice(n).some(r => r.b === k.id || r.a === k.id)) k.overraskad = undefined; }
// hur slaget görs, om det inte är det vanliga: vid = det slaget gör när det träffar (avväpna, steg 15.5.7), lagt = låghugget,
// som alltid träffar ett ben eller en fot och som skölden tar mer sällan (steg 15.5.8)
interface SlagSatt { vid?: (st: Strid, a: Kampe, b: Kampe) => void; lagt?: true }
function slaEtt0(st: Strid, a: Kampe, b: Kampe, o: SlagSatt = {}) {
  const v = VAP[a.vapen];
  if (b.ledare) { // en vän som står nära ledaren kliver emellan och tar slaget (steg 3.7.12)
    const f = st.kampar.find(o => o.skyddar === b.id && iStrid(o) && !o.ligger && !o.bocker && dist(o, b) <= STRID.skyddNara);
    if (f && slump(st) < STRID.skydd) { st.logg.push({ t: st.t, h: 'skyddar', a: f.id, b: b.id }); b = f; }
  }
  slar(a);
  const fi = a.finte?.mot === b.id ? ANFALLTAL.fintePar : 1; // efter en finte pareras och duckas slaget mer sällan (steg 15.5.8)
  if (fi !== 1) a.finte = undefined;
  if (missar(st, a, b)) return;
  const fram = framifran(st, b, a); // bara det som kommer framifrån kan pareras, duckas eller tas av skölden (steg 15.5.9)
  if (fram && skoldUppe(b) && !b.ligger && !b.overraskad && b.bar === undefined && slump(st) < (b.skoldJarn ? STRID.jarnSkoldSlag : STRID.skoldSlag) * (o.lagt ? ANFALLTAL.lagSkold : 1)) { st.logg.push({ t: st.t, h: 'parera', a: b.id, b: a.id, v: b.vapen }); return; } // skölden (steg 8.7.3)
  if (iStrid(b) && fram && !b.backar && !b.ligger && !b.bocker && !b.overraskad && !b.balans) { // försvaret: bara mot det som kommer framifrån (steg 15.5.9)
    const par = !sortAv(b).parerar ? 0 : (b.vapen === 'hand' ? STRID.pareraHand : STRID.parera) + (b.st.skicklighet - a.st.skicklighet) * STRID.pareraPer;
    if (par > 0 && slump(st) < par * kroppVarj(b) * fi) { // djuren parerar inte, de duckar (steg 3.7.1)
      st.logg.push({ t: st.t, h: 'parera', a: b.id, b: a.id, v: b.vapen }); return;
    }
    if (duckar(st, b, fi)) { st.logg.push({ t: st.t, h: 'duck', a: b.id, b: a.id }); return; }
  }
  if (o.vid) return o.vid(st, a, b);
  const ty = tyngd(st, b);
  traffa(st, a, b, v.skada * ty * (o.lagt ? ANFALLTAL.lagSkada : 1), v.slag, undefined, ty, o.lagt ? BENDELAR : undefined);
}
// ---------- slagen man kan välja (steg 15.5.6, Striden i detalj: Slagen) ----------
// Varje gång kämpen slår lottas slaget med en enda dragning: varje rad utom det vanliga slaget har sin poäng mot just den
// motståndaren som chans, och slaget får det som blir kvar (blir chanserna mer än 1 delas de så att summan blir 1). En rad
// som inte går mot motståndaren har poängen 0, och när alla har 0 dras inget, så striden blir densamma som förut för den
// som inte kan något av de nya slagen. svar = ett svårt slag: en kunskap i KUNSKAPER med samma id, och poängen gånger hur
// väl kämpen kan det (Kampe.kan). vapen = finns bara när avsikten är med vapen (i lek och brottning slåss man med händerna)
export const ANFALLTAL = balans('anfall', {
  krok: 0.3, // krokhuggets poäng mot den som har skölden uppe ...
  krokSek: 2, // ... och så många sekunder skölden är nere och inte tar något
  avvapna: 0.15, avvapnaSkada: 0.5, // avväpnas poäng: avvapna gånger motståndarens vapenskada delad med avvapnaSkada (steg 15.5.7) ...
  avvapnaFall: 0.3, avvapnaPer: 0.03, // ... och träffar det faller vapnet med chansen avvapnaFall och avvapnaPer till per poäng skicklighet över motståndarens
  stot: 0.1, // sköldstötens poäng ...
  stotFall: 1.5, // ... den fäller så här många gånger så lätt som knuffen ...
  stotBalans: 1, // ... och den som står kvar kan inte parera eller ducka på så många sekunder
  lag: 0.15, lagSkoldPoang: 0.3, // låghuggets poäng, och mot den som har en sköld (steg 15.5.8) ...
  lagSkada: 0.85, // ... det skadar så mycket av ett vanligt slag ...
  lagSkold: 1 / 3, // ... och skölden tar det så här ofta som ett vanligt slag
  finte: 0.15, // fintens poäng mot den som kan parera kämpen ...
  finteSek: 2, // ... och kämpens nästa slag mot samma motståndare inom så många sekunder ...
  fintePar: 0.5, // ... pareras och duckas så här mycket så ofta
  larMin: 40, // de svåra slagen (steg 15.5.8): så många minuters träning för att komma ikapp den i hirdhuset som kan slaget bättre ...
  sjalvMin: 300, sjalvOver: 4, // ... och för den som kommer på det själv, med närstrid sjalvOver över slagets krav (fortare ju mer över)
});
const BENDELAR: Kroppsdel[] = ['benV', 'benH', 'fotV', 'fotH']; // låghugget träffar ett ben eller en fot (steg 15.5.8)
const iHanden = (k: Kampe) => k.vapen !== 'hand' && !sortAv(k).naturligt; // ett vapen i handen (djurens tänder och klor är inget)
interface AnfallDef { namn: string; h?: Handelse; /* raden i loggen när slaget görs */ svar?: true; krav?: number; /* närstriden den skicklige behöver för att komma på det svåra slaget själv */ vapen?: true; takt?: number; /* gånger vapnets takt (finten tar halva) */ poang?: (st: Strid, a: Kampe, b: Kampe) => number; gor: (st: Strid, a: Kampe, b: Kampe) => void }
export const ANFALL = {
  slag: { namn: 'Slaget', gor: (st, a, b) => slaEtt(st, a, b) }, // det vanliga slaget med vapnet eller händerna
  knuff: { namn: 'Knuffen', poang: (_st, a, b) => b.ligger || b.byte ? 0 : a.vapen === 'hand' ? STRID.knuffHand : STRID.knuff, gor: (st, a, b) => knuffa(st, a, b) }, // knuff, fall och tappade vapen (steg 3.7.8)
  krok: { namn: 'Krokhugget', h: 'krok', svar: true, krav: 8, vapen: true, poang: (_st, a, b) => VAP[a.vapen].krok && skoldUppe(b) ? ANFALLTAL.krok : 0, gor: (st, a, b) => slaEtt(st, a, b, krokhugg) },
  avvapna: { namn: 'Avväpna', h: 'avvapna', svar: true, krav: 10, vapen: true, poang: (_st, a, b) => iHanden(a) && iHanden(b) ? ANFALLTAL.avvapna * VAP[b.vapen].skada / ANFALLTAL.avvapnaSkada : 0, gor: (st, a, b) => slaEtt(st, a, b, (st, a, b) => slaEtt0(st, a, b, { vid: avvapnar })) },
  lag: { namn: 'Låghugget', vapen: true, poang: (_st, a, b) => iHanden(a) && !b.byte ? (b.skold ? ANFALLTAL.lagSkoldPoang : ANFALLTAL.lag) : 0, gor: (st, a, b) => slaEtt(st, a, b, (st, a, b) => slaEtt0(st, a, b, { lagt: true })) }, // steg 15.5.8
  finte: { namn: 'Finten', h: 'finte', svar: true, krav: 12, vapen: true, takt: 0.5, poang: (st, a, b) => iHanden(a) && !a.finte && sortAv(b).parerar && iStrid(b) && !b.ligger && framifran(st, b, a) ? ANFALLTAL.finte : 0, gor: (st, a, b) => fintar(st, a, b) }, // steg 15.5.8
  grepp: { namn: 'Greppet', h: 'grepp', poang: (_st, a, b) => b.byte && !iHanden(a) ? 1 : 0, gor: (st, a, b) => slaEtt(st, a, b, griper) }, // den som smugit ända fram utan vapen griper bytet (steg 16.3.401)
  stot: { namn: 'Sköldstöten', vapen: true, poang: (_st, a, b) => skoldUppe(a) && !b.ligger ? ANFALLTAL.stot : 0, gor: (st, a, b) => knuffa(st, a, b, ANFALLTAL.stotFall) },
} satisfies Record<string, AnfallDef>;
export type AnfallId = keyof typeof ANFALL;
const ANF: Record<string, AnfallDef> = ANFALL;
export const ANFALL_LIST = Object.keys(ANFALL) as AnfallId[];
export const SVARA_SLAG = ANFALL_LIST.filter(id => ANF[id].svar);
// slaget a väljer mot b, med en enda dragning ur stridens slumpföljd
function valjAnfall(st: Strid, a: Kampe, b: Kampe): AnfallDef {
  const med = AVS[st.avsikt].vapen;
  let sum = 0; const c: number[] = [];
  for (const id of ANFALL_LIST) {
    const r = ANF[id], kan = r.svar ? a.kan?.[id] ?? 0 : 1, p = !r.poang || (r.vapen && !med) || !kan ? 0 : r.poang(st, a, b) * kan; // ett svårt slag kämpen inte kan räknas inte alls (steg 16.1.84)
    c.push(p); sum += p;
  }
  if (sum <= 0) return ANFALL.slag;
  const x = slump(st) * Math.max(1, sum);
  let acc = 0;
  for (let i = 0; i < ANFALL_LIST.length; i++) { if (!c[i]) continue; acc += c[i]; if (x < acc) return ANF[ANFALL_LIST[i]]; }
  return ANFALL.slag;
}
// greppet (steg 16.3.401): missar som ett slag, och djuret som grips är fångat
function griper(st: Strid, a: Kampe, b: Kampe) {
  slar(a);
  if (missar(st, a, b)) return;
  a.traffar++;
  st.logg.push({ t: st.t, h: 'grepp', a: a.id, b: b.id, v: a.vapen });
  falla(st, b, 'dod');
}
// krokhugget (steg 15.5.6): kan missa som ett slag, men skölden och pareringen tar det inte, eftersom det är skölden det griper.
// Det gör ingen skada: skölden är nere i ANFALLTAL.krokSek sekunder och tar då inga slag och inga pilar
function krokhugg(st: Strid, a: Kampe, b: Kampe) {
  slar(a);
  if (missar(st, a, b)) return;
  b.skoldNere = ANFALLTAL.krokSek;
  st.logg.push({ t: st.t, h: 'krok', a: a.id, b: b.id, v: a.vapen });
}
// de svåra slagen lärs med kroppen (steg 15.5.8): när ett träningspass vid dockan i hirdhuset är klart räknas lärandet för passets
// minuter (min, riktiga minuter). Kan någon av de andra där (andra) slaget bättre närmar sig p hens kunskap, och ANFALLTAL.larMin
// minuter räcker för att komma ikapp. Kan ingen det bättre kommer den skicklige på det själv, fortare ju mer närstriden är över
// slagets krav. Att träna slaget håller det vid liv
export function laraSlag(s: State, p: Person, min: number, andra: Person[]) {
  for (const id of SVARA_SLAG) {
    const nu = kn(p, id), bast = andra.reduce((a, q) => Math.max(a, q === p ? 0 : kn(q, id)), 0);
    if (bast > nu) { learnK(p, id, Math.min(bast - nu, bast * min / ANFALLTAL.larMin), s.now); continue; }
    const over = (p.skill.narstrid ?? 0) - (ANF[id].krav ?? Infinity);
    if (over > 0) learnK(p, id, min * over / ANFALLTAL.sjalvOver / ANFALLTAL.sjalvMin, s.now);
    else if (nu > 0) useK(p, id, s.now);
  }
}
// finten (steg 15.5.8): inget slag, men kämpens nästa slag mot b inom ANFALLTAL.finteSek sekunder pareras och duckas mer sällan
function fintar(st: Strid, a: Kampe, b: Kampe) {
  a.finte = { mot: b.id, t: ANFALLTAL.finteSek };
  st.logg.push({ t: st.t, h: 'finte', a: a.id, b: b.id, v: a.vapen });
}
// avväpna (steg 15.5.7) har träffat: ingen skada, men vapnet kan falla till marken, lättare för den skickligare
function avvapnar(st: Strid, a: Kampe, b: Kampe) {
  st.logg.push({ t: st.t, h: 'avvapna', a: a.id, b: b.id, v: a.vapen });
  if (slump(st) < ANFALLTAL.avvapnaFall + ANFALLTAL.avvapnaPer * (a.st.skicklighet - b.st.skicklighet)) tappa(st, b);
}
// vännen som står i närstrid med målet m (för skytten a), om någon
const vanVid = (st: Strid, a: Kampe, m: Kampe) => st.kampar.find(f => f.sida === a.sida && f !== a && iStrid(f) && dist(f, m) <= STRID.vadaNara && (f.mal === m.id || m.mal === f.id));
// ett kast (steg 3.7.7): sämre på avstånd och i blåsten, och bara den som ser det komma (har kastaren som mål) duckar.
// Missen mot den som slåss med en vän kan träffa vännen
// Det kastade landar i världen i samma ögonblick (landar, steg 16.3.401): i trädet eller väggen som tog det, hos den som träffades,
// eller en bit bortom den det kastades mot
export function kasta(st: Strid, a: Kampe, b: Kampe) {
  const o = st.kampar.filter(k => k.overraskad && k.sida !== a.sida), n = st.logg.length, v = a.vapen, fran = { x: a.x, y: a.y }, till = kasta0(st, a, b);
  markt(st, o, n);
  const ner = varld?.landar?.(a, v, till.x, till.y, Math.hypot(till.x - fran.x, till.y - fran.y));
  for (const r of st.logg.slice(n)) if (r.kast) { r.nx = till.x; r.ny = till.y; if (varld?.landar) r.ner = ner ?? 1; }
}
// ett kast mot b; svarar var det kastade landade
function kasta0(st: Strid, a: Kampe, b: Kampe): { x: number; y: number } {
  const v = VAP[a.vapen], kv = v.kast!, langd = dist(a, b), d = langd / kv.rack, hos = { x: b.x, y: b.y };
  slar(a);
  a.skott = (a.skott ?? 1) - 1;
  const am = skottAv(a.vapen); if (am && a.ammo) a.ammo[am] = Math.max(0, (a.ammo[am] ?? 0) - 1); // skottet tas ur det hen har med sig (steg 16.3.366)
  const van = vanVid(st, a, b);
  const chans = chansMot(a, b, a.st.sikte ?? a.st.skicklighet) * (1 - STRID.langt * d) * (1 - STRID.vind * st.vind * d) * (1 - STRID.dimma * st.dimma * d);
  // skölden tar kast och pilar (steg 8.7.3), och ett träd, en vägg eller vattnet mellan dem är ett skydd: pilen träffar trädet hälften av gångerna (steg 8.7.7)
  const skydd = st.hinder?.length || varld ? skyddMellan(st, a, b) : undefined, bakom = !!skydd && slump(st) < STRID.bakomTrad; // också på kartan, där världen säger var väggarna och träden står (steg 12.1.58 och 16.3.401)
  // den som står i vägen utan att vara med i striden kan träffas (steg 16.3.401), om inte trädet framför tog kastet
  const vem = varld?.ivagen?.(a, b);
  if (vem && !(bakom && dist(a, skydd as Kampe) < dist(a, vem)) && slump(st) < STRID.iVagen) {
    (st.utanfor ??= []).push(vem);
    st.logg.push({ t: st.t, h: 'vada', a: a.id, b: vem.id, v: a.vapen, kast: 1 });
    traffa(st, a, vem, kv.skada, kv.slag ?? v.slag, true);
    if (kv.reserv || !a.skott) byt(st, a);
    return { x: vem.x, y: vem.y };
  }
  const fram = framifran(st, b, a); // kastet och pilen från sidan eller bakifrån tas inte av skölden och duckas inte (steg 15.5.9)
  const stopp = (fram && skoldUppe(b) && !b.ligger && !b.overraskad && slump(st) < (b.skoldJarn ? STRID.jarnSkoldPil : STRID.skoldPil)) || bakom;
  if (stopp) { a.skott = a.skott ?? 0; st.logg.push({ t: st.t, h: 'miss', a: a.id, b: b.id, v: a.vapen, kast: 1 }); if (kv.reserv || !a.skott) byt(st, a); return bakom ? skydd! : hos; }
  const traff = slump(st) < chans && !(iStrid(b) && fram && duckar(st, b));
  let till = hos;
  if (!traff && van && slump(st) < STRID.vada) {
    a.vada = (a.vada ?? 0) + 1;
    st.logg.push({ t: st.t, h: 'vada', a: a.id, b: van.id, v: a.vapen, kast: 1 });
    till = { x: van.x, y: van.y };
    traffa(st, a, van, kv.skada, kv.slag ?? v.slag, true);
  } else if (traff) traffa(st, a, b, kv.skada * (b.byte ? tyngd(st, b) : 1), kv.slag ?? v.slag, true);
  else {
    st.logg.push({ t: st.t, h: 'miss', a: a.id, b: b.id, v: a.vapen, kast: 1 });
    till = { x: clamp(b.x + (b.x - a.x) / (langd || 1) * STRID.forbi, 0, st.w - 0.01), y: clamp(b.y + (b.y - a.y) / (langd || 1) * STRID.forbi, 0, st.h - 0.01) };
  }
  if (kv.reserv || !a.skott) byt(st, a); // spjutet är kastat: till reservvapnet (stenarna: den sista slår man med)
  return till;
}
function byt(st: Strid, a: Kampe) {
  if (!VAP[a.vapen].kast?.reserv && a.skott === 0) return; // den sista stenen har man kvar i handen
  const ny = a.reserv ?? 'hand';
  a.reserv = undefined; a.skott = undefined; a.haller = undefined; a.vapen = ny; a.vant = Math.max(a.vant, STRID.byta);
  st.logg.push({ t: st.t, h: 'byter', a: a.id, v: ny });
}
export const TRAFFDEL_PROV: { del?: Kroppsdel } = {};
// en träff av graden skada med slaget sl: kroppsdelen, kläderna, skadan och följderna
// stridsmodet sjunker bara av den del av ett sår som är djupare än en skråma (steg B.65); i brottningen och leken räknas hela slaget (steg B.63)
const modSar = (g: number, hela?: boolean) => hela ? g : Math.max(0, g - HALSA.skrama);
// ty = slagets tyngd (steg 15.1.68): ett tungt slag får den som står att backa
// delar = träffen hamnar på någon av de här delarna (låghugget, steg 15.5.8)
export function traffa(st: Strid, a: Kampe, b: Kampe, skada0: number, sl: Slag, kast?: true, ty?: number, delar?: Kroppsdel[]) {
  skada0 *= a.kv?.[a.vapen] ?? 1; // vapnets kvalitet (steg 12.2.6)
  const kastad = kast ? VAP[a.vapen].kast : undefined;
  if (kastad?.pil && a.pil) skada0 *= PILSLAG[a.pil]?.() ?? 1; // järnpilen skadar mer (steg 13.4.2)
  // den som vill döda och står över den som ligger slår mot huvudet, och slagen läggs ihop till ett sår: räcker det till en dödlig skada dör hen,
  // också av en sten eller en klubba som inte ger blod (AVSIKTER.nere, steg 16.3.376). Djuren biter som de gör (KAMPAR.fly)
  const drap = !kast && b.lage === 'nere' && !sortAv(a).fly && avsiktAv(st, a).nere;
  if (drap) delar = ['huvud'];
  const ur = delar ?? DELAR;
  let x = slump(st) * (delar ? delar.reduce((s, q) => s + TRAFFDEL[q]!, 0) : 1);
  let d: Kroppsdel = delar ? delar[delar.length - 1] : 'bal';
  for (const del of ur) { x -= TRAFFDEL[del]!; if (x <= 0) { d = del; break; } }
  if (TRAFFDEL_PROV.del) d = TRAFFDEL_PROV.del; // scenarierna prövar en träff på en viss del
  let g = skada0 * kroppSkada(a) * (1 + (a.st.styrka - 10) * STRID.styrka) * (1 - STRID.slump / 2 + slump(st) * STRID.slump);
  let kl: string | undefined, genom = 1; // genom = så stor del som plaggen släpper igenom på delen
  for (const c of b.klader) { const sk = SKYDD[c]; if (sk?.delar.includes(d)) { const t = sk.tar[SLAGEN[sl].skyddSom ?? sl] ?? 0; g *= 1 - t; genom *= 1 - t; if (t > 0) kl = c; } } // plagget tog slaget bara om det skyddar mot det (steg 15.1.177)
  g *= 1 - sortAv(b).skydd; // päls och hud (KAMPAR)
  g = Math.min(1, g);
  // brottningen: slaget gör lika ont som annars, men såret blir litet (steg 9.2.92 och B.63)
  const sport = AVS[st.avsikt].sport, ont = g; if (sport) g *= STRID.brottning;
  a.traffar++;
  const kf = kast ? 1 as const : undefined;
  if (ont < STRID.ingen) { st.logg.push({ t: st.t, h: 'tog', a: a.id, b: b.id, d, v: a.vapen, kl, kast: kf }); return; }
  const k = skadaAv(sl, g, d);
  const hud = kast ? 1 : vapenHud(a.vapen); // knogarna spräcker huden mindre än vapnen (VAPEN.hud)
  const fast = kastad?.fastnar && sl === 'stick' && g >= STRID.fastnaGrad && slump(st) < STRID.fastna ? 1 as const : undefined;
  // olyckshugget (steg 9.5.22): vapnets skärpa, slagets kraft och plaggens skydd på delen mot slaget (steg 16.3.367)
  const av = !AVS[st.avsikt].sport && !AVS[st.avsikt].lek && g >= STRID.huggMin && VAP[a.vapen].skarpa > 0 && slump(st) < VAP[a.vapen].skarpa * g * g * STRID.hugg * genom && ((KROPPSDELAR[d] as { livsviktig?: true }).livsviktig || !!(KROPPSDELAR[d] as { ute?: true }).ute) ? 1 as const : undefined;
  const sar: Kampe['skador'][number] = { d, k, g, ny: !sport && SKADOR[k].blod > 0 ? 1 : 0, fast, ...(av ? { av } : {}), ...(sport ? { ont } : {}), ...(hud < 1 ? { hud } : {}) };
  // en skråma där det redan finns ett likadant sår gör det såret värre (som skada i halsa.ts, steg B.10)
  const gammalt = g < HALSA.skrama && !av ? b.skador.find(w => w.d === d && w.k === k && !w.fast && !w.av) : undefined;
  const forr = gammalt ? gammalt.ont ?? gammalt.g : 0, efter = Math.min(1, forr + ont); // sårets grad före och efter träffen (steg B.65)
  if (gammalt) { gammalt.g = Math.min(1, gammalt.g + g); if (sport) gammalt.ont = Math.min(1, (gammalt.ont ?? 0) + ont); gammalt.ny = sar.ny; if (hud > (gammalt.hud ?? 1)) gammalt.hud = hud < 1 ? hud : undefined; } else b.skador.push(sar);
  if (!sport) b.blod -= SKADOR[k].blod * g * hud * STRID.blodSlag;
  const dogAvSaret = !!varld?.skada?.(b, sar, a); // på kartan sitter såret på personen direkt (steg 10.1.4)
  b.modNu -= modFall(b) * STRID.modSkada * (modSar(efter, sport || AVS[st.avsikt].lek) - modSar(forr, sport || AVS[st.avsikt].lek)); // efter hur mycket djupare än en skråma såret blev (steg B.23)
  a.gjort += g;
  if (sortAv(b).vander && a.sida !== b.sida) b.vand = a.id; // vildsvinet vänder sig mot den som skadade det (steg B.25)
  st.logg.push({ t: st.t, h: 'traff', a: a.id, b: b.id, d, k, g, v: a.vapen, kl, kast: kf });
  if (fast) st.logg.push({ t: st.t, h: 'fastnar', a: b.id, d, v: a.vapen });
  if (dogAvSaret || drap && b.skador.reduce((n, w) => n + (w.d === d ? w.g : 0), 0) >= HALSA.dodGrad) return falla(st, b, 'dod');
  if (b.byte && b.skador.reduce((x, w) => x + w.g, 0) >= b.byte.dod) return falla(st, b, 'dod'); // bytet på jakten (steg 16.3.401)
  if (iStrid(b) && d !== 'huvud' && d !== 'bal' && !d.startsWith('ben') && !d.startsWith('fot') && g >= STRID.tappaGrad && slump(st) < STRID.tappa) tappa(st, b); // en träff i armen eller handen
  if (av && (KROPPSDELAR[d] as { livsviktig?: true }).livsviktig) { st.logg.push({ t: st.t, h: 'hugg', a: a.id, b: b.id, d, v: a.vapen }); return falla(st, b, 'dod'); } // ett hugg mot huvudet eller bålen dödar (steg 9.5.22)
  if (av) { st.logg.push({ t: st.t, h: 'hugg', a: a.id, b: b.id, d, v: a.vapen }); b.blod -= SKADOR[k].blod * STRID.blodSlag; if (iStrid(b)) return falla(st, b, 'nere'); } // en arm, ett ben, en hand eller en fot huggs av
  if (!AVS[st.avsikt].sport && b.blod < HALSA.blodDod) return falla(st, b, 'dod'); // i brottningen dör ingen
  if (AVS[st.avsikt].lek && g >= STRID.lek) return falla(st, b, 'ger');
  if (b.lage === 'nere') return; // den som redan ligger
  if ((iStrid(b) || b.lage === 'flykt') && !kanGaK(b)) { b.kryper = 0; return falla(st, b, 'nere', 'kryper'); } // kan inte resa sig utan kryper undan (steg 3.7.19)
  if (smartaAv(b) >= STRID.nere) return falla(st, b, sport ? 'ger' : 'nere'); // den som har för ont i brottningen ger sig
  if (ty !== undefined && ty >= STRID.vackla && iStrid(b) && !utsatt(b)) trycka(st, a, b, STRID.vacklaBak * ty); // det tunga slaget får hen att backa (steg 15.1.68)
}
// b trycks l rutor rakt bort från a (steg 15.1.68: knuffen och det tunga slaget), och stannar vid en vägg, kanten eller en annan kropp
function trycka(st: Strid, a: Kampe, b: Kampe, l: number) {
  const d = Math.max(0.01, dist(a, b)), ux = (b.x - a.x) / d, uy = (b.y - a.y) / d, mx = b.x + ux * l, my = b.y + uy * l;
  const fi = st.kampar.filter(o => o.sida !== b.sida && iStrid(o) && o !== a);
  // också en fiende som ligger är en kropp (fri räknar de egna som ligger, men bara de fiender som står)
  const liggande = st.kampar.filter(o => o !== a && o.sida !== b.sida && o.lage === 'nere');
  const iKropp = (x: number, y: number) => liggande.some(o => { const d = Math.hypot(o.x - x, o.y - y); return d < STRID.kropp && d < dist(b, o) - 1e-9; });
  let gatt = 0;
  while (gatt < l - 1e-9) {
    const steg = Math.min(0.1, l - gatt), x = b.x + ux * steg, y = b.y + uy * steg;
    if (x < KANT || y < KANT || x > st.w - KANT || y > st.h - KANT || !fri(st, b, x, y, fi, mx, my) || iKropp(x, y)) break;
    b.x = x; b.y = y; gatt += steg;
  }
  if (gatt > 0) { b.runtP = undefined; st.logg.push({ t: st.t, h: 'trycks', a: b.id, b: a.id }); }
}

// knuffen (steg 3.7.8): ingen skada, men den kan fälla. Den som ser den komma kan kliva undan
// fall = gånger chansen att fälla, och den som står kvar efter en sköldstöt (fall > 1) har tappat balansen (steg 15.5.7)
function knuffa(st: Strid, a: Kampe, b: Kampe, fall = 1) {
  slar(a);
  if (iStrid(b) && framifran(st, b, a) && duckar(st, b)) { st.logg.push({ t: st.t, h: 'duck', a: b.id, b: a.id }); return; }
  const c = STRID.fallBas * Math.max(0.2, 1 + (a.st.styrka - b.st.styrka) * STRID.fallStyrka)
    * (1 + STRID.fallSkadad * (1 - rorlighet(b)) + STRID.fallTung * (b.tung ?? 0) + STRID.fallHalt * st.halt);
  const stot = fall !== 1;
  if (slump(st) < c * fall * tyngdSnitt()) omkull(st, b, a);
  else { st.logg.push({ t: st.t, h: stot ? 'stot' : 'knuff', a: a.id, b: b.id }); if (stot) b.balans = ANFALLTAL.stotBalans; if (iStrid(b)) trycka(st, a, b, STRID.knuffBak * Math.max(0.2, 1 + (a.st.styrka - b.st.styrka) * STRID.fallStyrka)); } // knuffen trycker tillbaka den som står kvar (steg 15.1.68)
  b.overraskad = undefined;
}
// k faller omkull (knuffad av av, annars halkade hen) och kan tappa vapnet
function omkull(st: Strid, k: Kampe, av?: Kampe) {
  k.ligger = STRID.ligga * (1 + ontAv(k)); k.bocker = undefined; k.haller = undefined; k.backar = undefined; k.backaP = undefined;
  st.logg.push(av ? { t: st.t, h: 'omkull', a: av.id, b: k.id } : { t: st.t, h: 'halkar', a: k.id });
  if (slump(st) < STRID.tappaFall) tappa(st, k);
}
// vapnet hamnar på marken (händerna och betten tappar man inte)
function tappa(st: Strid, k: Kampe) {
  if (sortAv(k).naturligt || k.vapen === 'hand') return; // ett djur tappar aldrig sina tänder eller käftar
  // vapnet minns kasten det har kvar (steg 16.3.366): den tappade stenen är en sten, och de andra har hen kvar
  const sjalv = VAP[k.vapen].kast?.sjalv, kast = sjalv ? Math.min(1, k.ammo?.[k.vapen] ?? k.skott ?? 0) : k.skott;
  if (sjalv && k.ammo) k.ammo[k.vapen] = (k.ammo[k.vapen] ?? 0) - kast!;
  st.marken.push({ v: k.vapen, ...(kast !== undefined ? { kast } : {}), x: clamp(k.x + slump(st) - 0.5, 0.3, st.w - 0.3), y: clamp(k.y + slump(st) - 0.5, 0.3, st.h - 0.3), av: k.id });
  st.logg.push({ t: st.t, h: 'tappar', a: k.id, v: k.vapen });
  k.vapen = 'hand'; k.skott = undefined; k.haller = undefined;
}
// den som saknar vapen (när avsikten är vapen) tar reservvapnet eller hämtar ett vapen på marken. Returnerar true om
// kämpen gjort sitt i det här steget
function hamtaSteg(st: Strid, k: Kampe, dt: number): boolean {
  if (k.vapen !== 'hand' || k.hjalp || sortAv(k).naturligt || !AVS[st.avsikt].vapen) return false; // hjälparen slåss inte och tar inget vapen (steg 9.5.20)
  if (k.reserv) { byt(st, k); return true; }
  // det närmaste hen kommer fram till. Det någon annan står på kommer man inte åt
  const avst = (o: Strid['marken'][number]) => Math.hypot(o.x - k.x, o.y - k.y);
  for (const g of st.marken.filter(o => (avst(o) <= STRID.hamta || vagTill(k, o)) && !st.kampar.some(q => q !== k && iStrid(q) && Math.hypot(q.x - o.x, q.y - o.y) < Math.min(avst(o), STRID.kropp))).sort((a, b) => Number(vagTill(k, b)) - Number(vagTill(k, a)) || avst(a) - avst(b))) {
    if (avst(g) <= NER) { k.bocker = STRID.plocka; return true; }
    const p = platsInom(st, k, g.x, g.y, NER);
    if (p) return gaTill(st, k, p, dt);
  }
  return false;
}
// ---------- banret i striden (merkesmannen, steg 15.5.13, Striden i detalj: Merkesmannen) ----------
// Den som bär banret håller det i ena handen (ingen sköld) och ger mod genom raden baner i MODGIVARE. Faller hen eller ger upp
// blir banret en sak på marken (Strid.banret), och modet sjunker för sidan (raden banerFaller). Den som står närmast och inte
// har en fiende närmare än banret tar upp det: en på samma sida bär det vidare och ger de andra modet tillbaka, en fiende tar det
// Varje gång banret tappas (bäraren faller, dör eller ger upp) sjunker modet för hens sida lika mycket (steg 16.1.81)
function tappaBaner(st: Strid, k: Kampe) {
  (st.banret ??= []).push({ x: k.x, y: k.y, sida: k.baner! });
  if (k.baner === k.sida) for (const v of st.kampar) if (v.sida === k.sida && v !== k && iStrid(v)) v.modNu -= MODTAL.banerFaller * modFall(v);
  if (!AVS[st.avsikt].lek) st.logg.push({ t: st.t, h: 'banerFaller', a: k.id });
  k.baner = undefined;
}
function banerSteg(st: Strid, k: Kampe, dt: number): boolean {
  if (!st.banret?.length || k.baner !== undefined || k.djur || k.hjalp || k.vapen === 'hand' && AVS[st.avsikt].vapen && !sortAv(k).naturligt && k.reserv) return false;
  let g: NonNullable<Strid['banret']>[number] | undefined, gd = STRID.hamta, p: { x: number; y: number } | undefined;
  for (const b of st.banret) {
    const d = Math.hypot(b.x - k.x, b.y - k.y);
    const vag = vagTill(k, b);
    if (!vag && (d > gd || st.kampar.some(q => q !== k && iStrid(q) && !q.djur && !q.hjalp && q.baner === undefined && Math.hypot(q.x - b.x, q.y - b.y) < d - 1e-9 && platsInom(st, q, b.x, b.y, NER, true)))) continue; // den som står närmast av dem som kommer fram tar det, vän eller fiende
    const till = platsInom(st, k, b.x, b.y, NER); // kommer hen inte fram slåss hen i stället
    if (till) { gd = d; g = b; p = till; if (vag) break; }
  }
  if (!g) return false;
  if (gd > NER) return gaTill(st, k, p!, dt);
  st.banret.splice(st.banret.indexOf(g), 1);
  k.baner = g.sida; Object.assign(k, UTAN_SKOLD); // banret i ena handen
  if (g.sida === k.sida) { for (const v of st.kampar) if (v.sida === k.sida && v !== k && iStrid(v)) v.modNu += MODTAL.banerFaller; st.logg.push({ t: st.t, h: 'banerUpp', a: k.id }); }
  else st.logg.push({ t: st.t, h: 'banerTas', a: k.id });
  return true;
}
function plocka(st: Strid, k: Kampe) {
  let i = -1, bd = 0.8;
  st.marken.forEach((o, j) => { const d = Math.hypot(o.x - k.x, o.y - k.y); if (d <= bd) { bd = d; i = j; } });
  if (i < 0) return; // någon annan hann före
  const [o] = st.marken.splice(i, 1);
  if (k.ammo && VAP[o.v].kast?.sjalv) k.ammo[o.v] = (k.ammo[o.v] ?? 0) + (o.kast ?? 1); // en sten till att kasta (steg 16.3.366)
  k.vapen = o.v; k.skott = skottTill(k, o.v, o.kast);
  if (!skoldMed(k, o.v)) Object.assign(k, UTAN_SKOLD); // vapnet tar båda händerna
  st.logg.push({ t: st.t, h: 'plockar', a: k.id, b: o.av === k.id ? undefined : o.av, v: o.v });
}

// hotet (steg 3.7.9): kämpens styrka i striden, och stridsmodet med sidans styrka mot motståndarnas och de främstas mod
const kraft = (k: Kampe) => kraftFrisk(k.st, VAP[k.vapen].skada) * Math.max(0.2, 1 - smartaAv(k)) * (k.ligger ? 0.5 : 1);
function hotet(st: Strid): { kraft: [Kampe, number][]; framst: [number, number]; ger: Ger[] } {
  const kr: [Kampe, number][] = [], fr: [number, number] = [0.5, 0.5], ger: Ger[] = [];
  for (const k of st.kampar) if (iStrid(k)) for (const id of MODGIVARE_LIST) { const r = MG[id]; if (r.ar(k)) ger.push({ k, mod: r.mod(k), rack: r.rack?.(), sjalv: r.sjalv }); } // de som ger mod och står kvar (steg 15.5.10)
  for (const k of st.kampar) if (iStrid(k)) kr.push([k, kraft(k)]);
  for (const sd of [0, 1] as const) {
    const egna = st.kampar.filter(k => k.sida === sd && iStrid(k)), fi = st.kampar.filter(k => k.sida !== sd && iStrid(k));
    if (!egna.length || !fi.length) continue;
    const nara = egna.map(k => ({ k, d: Math.min(...fi.map(f => dist(k, f))) })).sort((a, b) => a.d - b.d).slice(0, 2);
    fr[sd] = nara.reduce((a, x) => a + x.k.modNu, 0) / nara.length;
  }
  return { kraft: kr, framst: fr, ger };
}
// modet från dem som ger mod (MODGIVARE): från den som ger mest av dem på k:s sida som når k; de läggs inte ihop
function modFran(k: Kampe, ger: Ger[]) {
  let b = 0;
  for (const g of ger) if (g.k.sida === k.sida && g.mod > b && (g.k === k ? g.sjalv || g.rack === undefined : g.rack === undefined || dist(g.k, k) <= g.rack)) b = g.mod;
  return b;
}
// underläget nära en själv (steg B.23): den egna sidans andel av styrkan bland dem som står inom STRID.hotNara rutor; utan fiender där ½.
// Fiendernas styrka som hen ser den: gånger kämpens fara (den berusade ser den mindre, steg 16.3.185)
const andelAv = (k: Pick<Kampe, 'fara'>, eg: number, fi: number) => fi > 0 ? eg / (eg + fi * (k.fara ?? 1)) : 0.5;
function andelNara(k: Kampe, h: ReturnType<typeof hotet>) {
  let eg = 0, fi = 0;
  for (const [o, v] of h.kraft) if (Math.hypot(o.x - k.x, o.y - k.y) <= STRID.hotNara) { if (o.sida === k.sida) eg += v; else fi += v; }
  return andelAv(k, eg, fi);
}
// Att väga striden (steg 16.3.184, Mod, hot och att ge upp i fliken Människan): före första slaget väger den som avgör om hen ska
// slåss, som valet mellan kamp, hjälp och att gömma sig vid ett larm: sin egen styrka mot motståndarnas och hur många som är med på
// varje sida (andelNara: den egna sidans andel av styrkan nära en själv, där den berusade ser fienderna mindre), sitt mod och det som
// står på spel (STRIDSPEL). Det är en vägning och ingen gräns: den som väger under VAGNING.undan drar sig undan, ropar på vänner och
// blir hjälpare. När striden väl börjat flyr man för såren (B.65), inte för vägningen
export const VAGNING = balans('vagning', {
  styrka: 1, // (den egna sidans andel av styrkan nära en själv − ½) × 2 gånger detta: −1 ensam mot en övermakt, 0 jämnt
  mod: 0.15, // (modet − 10) / 10 gånger detta
  undan: -0.28, // den som väger under detta drar sig undan före första slaget: ensam mot två lika starka (−⅓) eller ett barn mot en vuxen, inte den som bara är lite svagare
});
const vagAndel = (k: Pick<Kampe, 'st' | 'spel'>, andel: number) => VAGNING.styrka * (andel - 0.5) * 2 + VAGNING.mod * (k.st.mod - 10) / 10 + (k.spel ? STRIDSPEL[k.spel].vag() : 0);
export const vagning = (k: Kampe, h: ReturnType<typeof hotet>) => vagAndel(k, andelNara(k, h));
// Samma vägning innan striden finns (steg 16.3.429): larmets rollval mot rövarna (rovare.ts) väger med dem som står med eller når fram.
// vagningMot = kämpen k med den egna sidans och fiendernas styrka, och kraftI = styrkan u har i en strid, med vapnet i stället för sitt eget om det är bättre
export const vagningMot = (k: Pick<Kampe, 'st' | 'spel' | 'fara'>, egna: number, fiender: number) => vagAndel(k, andelAv(k, egna, fiender));
export const kraftI = (u: Uppstallning['kampar'][number], vapen?: Vapen) => { const k = kampeAv(u); return Math.max(kraft(k), vapen ? kraft({ ...k, vapen }) : 0); };
const modMed = (k: Kampe, h: ReturnType<typeof hotet>) => k.modNu + STRID.hot * (andelNara(k, h) - 0.5) * 2 + STRID.framst * (h.framst[k.sida] - 0.5) + modFran(k, h.ger);

// ---------- de som ger mod (steg 15.5.10, Striden i detalj: Hären) ----------
// En rad per slags kämpe som ger mod till dem på sin sida: ar = om kämpen är det, mod = hur mycket, rack = hur långt det når
// (rutor; utan rack hela sidan, hen själv med), sjalv = också hen själv, faller = hur mycket modet sjunker för hela sidan när
// hen faller eller dör (utöver STRID.modVan), h = raden i loggen då. Den som har flera nära får modet från den som ger mest, och
// är samma kämpe flera rader räknas den som ger mest. En ny sort (merkesmannen, banret) är en rad
export const MODTAL = balans('modgivare', {
  hersir: 0.1, // hersiren ger så här mycket mod ...
  hersirRack: 5, // ... till dem på sin sida inom så här många rutor (samma avstånd som ledarens följe skyddar ledaren inom, STRID.skyddVakt) ...
  hersirFaller: 0.2, // ... och modet sjunker så här mycket för hela sidan när hen faller
  baner: 0.1, // banret ger så här mycket mod (merkesmannen, steg 15.5.13) ...
  banerRack: 8, // ... till dem på bärarens sida inom så här många rutor ...
  banerFaller: 0.2, // ... modet sjunker så här mycket för hela sidan när bäraren faller, och kommer tillbaka när någon tar upp det
  banerMal: 1.5, // fienden går gärna mot den som bär banret: hen väljs som om hen stod så här många rutor närmare
});
interface Ger { k: Kampe; mod: number; rack?: number; sjalv?: true }
export interface ModgivareDef { namn: string; ar: (k: Kampe) => boolean; mod: (k: Kampe) => number; rack?: () => number; sjalv?: true; faller?: () => number; h?: Handelse } // utan faller och h har raden sitt fall på ett eget ställe (banret i tappaBaner, steg 16.1.81)
export const MODGIVARE: Record<string, ModgivareDef> = {
  ledare: { namn: 'Ledaren', ar: k => !!k.ledare, mod: k => k.ledare === 'fram' ? STRID.ledFram : STRID.ledBak, sjalv: true, faller: () => STRID.ledFaller, h: 'ledareFaller' }, // steg 3.7.12
  hersir: { namn: 'Hersiren', ar: k => !!k.hersir, mod: () => MODTAL.hersir, rack: () => MODTAL.hersirRack, faller: () => MODTAL.hersirFaller, h: 'hersirFaller' }, // steg 15.5.10
  baner: { namn: 'Banret', ar: k => k.baner !== undefined && k.baner === k.sida, mod: () => MODTAL.baner, rack: () => MODTAL.banerRack }, // merkesmannen (steg 15.5.13); fallet står i tappaBaner (steg 16.1.81)
};
const MG = MODGIVARE;
export const MODGIVARE_LIST = Object.keys(MODGIVARE);
// den rad k är som ger mest, om någon
const modRad = (k: Kampe) => { let b: ModgivareDef | undefined; for (const id of MODGIVARE_LIST) { const r = MG[id]; if (r.ar(k) && (!b || r.mod(k) > b.mod(k))) b = r; } return b; };

const farten = (k: Kampe) => STRID.fart * k.fart * smidFart(k) * rorlighet(k) * spurten(k);
// så stor del av farten som är kvar för den som sprungit för sitt liv, eller efter någon som gör det (steg 16.3.556)
const spurten = (k: Kampe) => clamp(1 - ((k.sprungit ?? 0) / (STRID.spurt * Math.max(1, k.st.uthallighet) / 10) - 1) * (1 - STRID.spurtKvar), STRID.spurtKvar, 1);
const springer = (st: Strid, k: Kampe) => k.lage === 'flykt' || iStrid(k) && k.mal !== undefined && st.kampar.some(o => o.id === k.mal && o.lage === 'flykt');
// vågar de slåss (steg B.53)? Samma vägning som före första slaget (steg 16.3.184): hur mycket den räddaste av dem (de med id i vem,
// annars alla) väger över VAGNING.undan, 0 = hen skulle dra sig undan, 1 = så säker hen kan vara
export function vagarSlass(u: Uppstallning, vem?: number[]): number {
  const st = nyStrid(u, 1), h = hotet(st);
  return clamp(Math.min(...st.kampar.filter(k => !vem || vem.includes(k.id)).map(k => vagning(k, h) - VAGNING.undan)) / (1 - VAGNING.undan), 0, 1);
}
// vännerna som hör k ropa väger striden med k och varandra på sin sida, där k står (steg 16.3.184): vägningen för var och en av nya
export function vagningMed(st: Strid, k: Kampe, nya: Uppstallning['kampar']): number[] {
  const n0 = st.kampar.filter(o => iStrid(o) || o === k).map(o => ({ ...o, hjalp: undefined }));
  const prov = nyStrid({ avsikt: st.avsikt, w: st.w, h: st.h, kampar: [...n0, ...nya.map(o => ({ ...o, sida: k.sida, x: k.x, y: k.y }))] }, 1), h = hotet(prov);
  return prov.kampar.slice(n0.length).map(o => vagning(o, h));
}
// Den som backar (steg B.14 och 16.3.187) väljer en plats och går dit: bakom den närmaste vännen som slåss, sett från målet m,
// annars bort från målet till STRID.backaAvst. Platsen väljs om när hen är framme (inom STRID.backaFramme) eller något nytt
// syns: någon har kommit in i striden eller lämnat den, eller en vän har slutat slåss (backaSer). Valdes platsen varje slag
// efter var vännen och målet stod just då kunde hen vända fram och tillbaka
const backaSer = (st: Strid, k: Kampe) => st.kampar.filter(o => o !== k && iStrid(o)).map(o => o.id + (o.backar || o.hjalp ? 'b' : '')).join(',');
function backaPlats(st: Strid, k: Kampe, m: Kampe, ser: string) {
  const v = st.kampar.filter(o => o !== k && o.sida === k.sida && iStrid(o) && !o.backar && !o.hjalp).sort((a, b) => dist(a, k) - dist(b, k))[0] as Kampe | undefined;
  const fran = v ?? k, l = Math.max(0.01, dist(fran, m)), r = v ? STRID.hjalpBakom : Math.max(0, STRID.backaAvst - l);
  return { x: clamp(fran.x + (fran.x - m.x) / l * r, KANT, st.w - KANT), y: clamp(fran.y + (fran.y - m.y) / l * r, KANT, st.h - KANT), ser };
}
// Hjälparen (steg 9.5.20, B.14 och 16.3.407) väljer på samma sätt en plats och går dit: bakom vännen hen följer, sett från den fiende som
// är närmast vännen, och utanför det avstånd från var och en av fienderna hen håller (hallAvst, steg 15.1.59 och 16.3.485). Platsen väljs om när någon kommit
// in i striden eller lämnat den och när hen är framme och vännen dragit vidare (STRID.hjalpFlytt), och den flyttas undan när en fiende kommit för nära. Valdes den
// varje slag efter var vännen och fienden stod just då pendlade hen
const narmast = (c: Kampe, l: Kampe[]) => l.reduce<Kampe | undefined>((b, o) => !b || dist(o, c) < dist(b, c) ? o : b, undefined);
// vännen minns hen (v548d): annars byts den närmaste vännen fram och tillbaka när två står lika nära
function hjalpVan(st: Strid, k: Kampe) {
  const vanner = st.kampar.filter(o => o.sida === k.sida && iStrid(o) && !o.hjalp && !o.backar);
  return vanner.find(o => o.id === k.hjVan) ?? narmast(k, vanner);
}
function hjalpPlats(st: Strid, k: Kampe, v: Kampe | undefined, fi: Kampe[], ser: string) {
  const c = v ?? k, e = narmast(c, fi)!, d = Math.max(0.01, dist(c, e)), bak = v ? STRID.hjalpBakom : 2;
  return { ...undanFran(st, k, fi, c.x + (c.x - e.x) / d * bak, c.y + (c.y - e.y) / d * bak), ser };
}
// platsen x, y, flyttad bort från den fiende som är mest för nära till det avstånd hjälparen väntar på (hallAvst och lite till, så att hen inte
// måste flytta sig för minsta steg): rakt bort, eller åt den närmaste riktningen där det går att stå, som kämparnas platser (platsVid)
function undanFran(st: Strid, k: Kampe, fi: Kampe[], x: number, y: number) {
  const inom = (x: number, y: number) => ({ x: clamp(x, 0.3, st.w - 0.3), y: clamp(y, 0.3, st.h - 0.3) }), p = inom(x, y);
  const f = luftTill(fi, p).f!, avst = hallAvst(f) + STRID.backaFramme, dp = Math.hypot(p.x - f.x, p.y - f.y);
  if (dp >= avst && !iVagg(st, p.x, p.y)) return p;
  const q = dp > 0.01 ? p : k, v0 = Math.atan2(q.y - f.y, q.x - f.x), r = Math.max(avst, dp);
  for (let n = 0; n < PLATSER; n++) {
    const v = v0 + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 2 * Math.PI / PLATSER, o = inom(f.x + Math.cos(v) * r, f.y + Math.sin(v) * r);
    if (!iVagg(st, o.x, o.y) && luftTill(fi, o).l >= 0) return o;
  }
  return { x: k.x, y: k.y }; // trängd: hen står kvar tills något ändras
}
// den som kan kasta (steg 3.7.7): håller avståndet och kastar. Den som nåtts av en fiende backar om hen är snabbare, byter
// annars till reservvapnet eller slår med det hen har (och minns att hen saknade en reserv). Spjutet kastas bara av den som
// har ett reservvapen och mot den som är en bit bort. Returnerar true om kämpen gjort sitt i det här steget
function avstandSteg(st: Strid, k: Kampe, m: Kampe, d: number, dt: number): boolean {
  const kv = VAP[k.vapen].kast;
  if (!kv || !k.skott || (kv.reserv && !k.reserv)) return false;
  if (avsiktAv(st, k).byte) { // jägaren står stilla och siktar, för springer hen fram märker djuret det, och hen springer inte efter det (steg 16.3.401)
    if (d <= kv.rack && (!kv.reserv || d >= STRID.kastMin)) { kastaMot(st, k, m); return true; }
    return m.lage === 'flykt';
  }
  if (kv.reserv) { // spjutet: kastas när målet är på avstånd, annars sticker man med det
    // den som väntar på fritt läge går ändå fram och sticker med spjutet, och kastar om läget blir fritt (det är avsiktligt)
    if (d < STRID.kastMin || d > kv.rack) return false;
    if (!klarKast(st, k, m)) return false;
    return kastaMot(st, k, m);
  }
  let hot: Kampe | undefined, hd = Infinity;
  for (const o of st.kampar) if (o.sida !== k.sida && iStrid(o) && o.mal === k.id && dist(o, k) < hd) { hd = dist(o, k); hot = o; }
  if (hot && hd <= STRID.nara) {
    if (farten(k) > farten(hot)) { backaFran(st, k, hot, hd, dt); kastaMot(st, k, m, true); return true; }
    if (k.reserv) { byt(st, k); return true; }
    k.ifatt = true; k.haller = undefined;
    return false; // slår med stenen hen har
  }
  if (hot && hd < STRID.hall && farten(k) > farten(hot)) backaFran(st, k, hot, hd, dt);
  else if (d > kv.rack * 0.85) ga(st, k, m.x, m.y, Math.min(d - kv.rack * 0.8, farten(k) * dt));
  if (klarKast(st, k, m) && dist(k, m) <= kv.rack) kastaMot(st, k, m);
  return true;
}
function backaFran(st: Strid, k: Kampe, o: Kampe, d: number, dt: number) {
  if (!k.haller) { k.haller = true; st.logg.push({ t: st.t, h: 'avstand', a: k.id, b: o.id }); }
  const l = d || 1, x = k.x, y = k.y; ga(st, k, k.x - (o.x - k.x) / l * 3, k.y - (o.y - k.y) / l * 3, farten(k) * dt);
  if (dist(k, o) <= d) { k.x = x; k.y = y; } // ingen väg bort: hen står kvar i stället för att gå av och an (steg B.20)
}
// kastet mot m, om läget är fritt: står målet i närstrid med en vän väntar den gode och lugne skytten eller byter mål,
// och den ovane eller rädde chansar. Returnerar true om hen kastade
function kastaMot(st: Strid, k: Kampe, m: Kampe, snabbt?: true): boolean {
  if (!klarKast(st, k, m)) return false;
  const kv = VAP[k.vapen].kast!;
  let mal: Kampe | undefined = m;
  // en vän intill målet, eller någon i kastets väg (steg 16.3.401): den som kastar i hast efter någon som flyr, eller ett byte som just
  // märkt hen, hinner inte se efter om hen inte redan väntade
  const bradska = (o: Kampe) => o.lage === 'flykt' || !!o.byte && !o.overraskad;
  const skymd = (o: Kampe) => vanVid(st, k, o) || (k.vantar || !bradska(o)) && varld?.ivagen?.(k, o);
  if (!snabbt && skymd(m) && ((k.st.sikte ?? k.st.skicklighet) / 20) * 0.6 + k.modNu * 0.4 >= STRID.vanta) {
    mal = st.kampar.find(o => o.sida !== k.sida && iStrid(o) && dist(k, o) <= kv.rack && !skymd(o));
    if (!mal) { if (!k.vantar) { k.vantar = true; st.logg.push({ t: st.t, h: 'vantar', a: k.id, b: m.id }); } k.vant = 0.4; return false; }
  }
  k.vantar = undefined; k.mal = mal.id;
  const n0 = st.logg.length;
  kasta(st, k, mal);
  if (k.vant <= 0) { // att ta fram nästa sten, och sedan en öppning: kast och skott in i en närstrid kommer lika glest som slagen som träffar, så att pilarna räcker
    k.vant = VAP[k.vapen].takt * (1 - ((k.st.uthallighet - 10) / 20) * STRID.takt) * (0.85 + slump(st) * 0.3) + (VAP[k.vapen].kast ? 0.4 : 0);
    k.oppning = k.vant * (STRID.glesare - 1);
    k.kastVant = k.vant / stridTakt();
  }
  markSlag(st, n0, k.vant);
  return true;
}

// när modet tar slut (steg B.24): ger k upp eller flyr? Efter vad motståndaren vill (AVSIKTER.modSlut): mot den som vill döda hjälper det
// inte att ge upp, och mot ett djur går det inte (KAMPAR.gerTill). Motståndaren är den som har k som mål, annars den närmaste som står
export function gerUpp(st: Strid, k: Kampe) {
  let f: Kampe | undefined, fd = Infinity;
  for (const o of st.kampar) if (o.sida !== k.sida && iStrid(o) && !o.hjalp) { const d = dist(o, k) - (o.mal === k.id ? 1e6 : 0); if (d < fd) { fd = d; f = o; } }
  if (!f) return AVS[st.avsikt].modSlut === 'ge';
  return sortAv(f).gerTill && avsiktAv(st, f).modSlut === 'ge';
}
// ett tidssteg (STRID.tick sekunder på klockan, samma i striden)
export function stridSteg(st: Strid) {
  if (st.slut) return;
  const dt = STRID.tick, avs = AVS[st.avsikt];
  st.t += STRID.tick;
  let hot = hotet(st); const slagits = st.logg.some(r => r.h === 'traff' || r.h === 'miss' || r.h === 'tog' || r.h === 'knuff' || r.h === 'omkull' || r.h === 'krok' || r.h === 'avvapna' || r.h === 'stot' || r.h === 'finte');
  let nadde = false; // någon har en motståndare hen når
  for (const k of st.kampar) {
    if (k.lage === 'borta' || k.lage === 'dod') continue;
    if (k.skoldNere && (k.skoldNere -= dt) <= 1e-9) k.skoldNere = undefined; // skölden kommer upp igen efter krokhugget (steg 15.5.6)
    if (k.balans && (k.balans -= dt) <= 1e-9) k.balans = undefined; // och balansen efter sköldstöten (steg 15.5.7)
    if (k.finte && (k.finte.t -= dt) <= 1e-9) k.finte = undefined; // finten verkar inte längre (steg 15.5.8)
    // blodet rinner ur öppna sår, också hos den som ligger
    const tryck = k.lage === 'nere' && k.blod >= HALSA.svim ? STRID.tryckSjalv : 1; // den fallne trycker liggande på såret (steg 9.5.18)
    if (!varld?.halsaBlod?.(k)) for (const w of k.skador) if (w.ny) k.blod -= SKADOR[w.k].blod * w.g * (w.hud ?? 1) * STRID.blodSek * stridTakt() * dt * (w.fast ? STRID.fastBlod : 1) * tryck;
    // den som står kvar drar ut ett spjut som fastnat: det blöder mer (steg 3.7.7)
    if (iStrid(k)) for (const w of k.skador) if (w.fast && slump(st) < STRID.draUt * dt) { w.fast = undefined; k.blod -= SKADOR[w.k].blod * w.g * STRID.blodSlag * STRID.draBlod; st.logg.push({ t: st.t, h: 'drar', a: k.id, d: w.d }); }
    if (k.blod < HALSA.blodDod) { falla(st, k, 'dod'); continue; }
    if (k.blod < HALSA.slass && iStrid(k)) { falla(st, k, 'nere'); continue; } // den som förlorat mycket blod orkar inte slåss och faller ur striden (steg 9.5.17)
    if (k.lage === 'nere' && k.kryper !== undefined) { krypa(st, k, dt); continue; }
    // den som hugger står medan slaget tar sin tid, också den som sedan springer efter någon eller själv vänder (steg 16.3.556)
    const mitt = !!k.hugger; if (k.hugger && (k.hugger -= dt) <= 1e-9) k.hugger = undefined;
    if (springer(st, k)) k.sprungit = (k.sprungit ?? 0) + dt; else if (k.sprungit) k.sprungit = Math.max(0, k.sprungit - dt) || undefined;
    if (k.lage === 'flykt') { // springer mot sin tillflykt eller kanten och är borta när hen når den
      const lang = farten(k) * dt;
      if (!mitt) flySteg(st, k, lang); // till sin plats (hus eller eld) eller bort, och har lämnat striden en bit bort från fienderna (steg 9.2.76 och B.31)
      const kant = Math.min(k.x, st.w - k.x, k.y, st.h - k.y) <= KANT + lang, /* nästa steg går över kanten */ fi = k.fly ? st.kampar.filter(o => o.sida !== k.sida && iStrid(o)) : [], nara = fi.length ? Math.min(...fi.map(o => dist(k, o))) : Infinity;
      if (kant || k.fly && (nara >= STRID.flyBort && !k.byte || !jagarna(st, k).length && [k.fly, ...(k.flyAndra ?? [])].some(m => Math.hypot(m.x - k.x, m.y - k.y) < 0.5))) { k.lage = 'borta'; st.logg.push({ t: st.t, h: 'borta', a: k.id }); }
      continue;
    }
    if (!iStrid(k)) continue;
    if (k.overraskad && (k.overraskad -= dt) > 0) continue; // har inte märkt något än (steg B.30)
    k.overraskad = undefined;
    const fl = sortAv(k).fly; // djuren har inget stridsmod: de flyr efter sin rad (steg B.25)
    const mod = fl ? 1 : avs.lek ? k.modNu : modMed(k, hot); // leken följer inte hotet
    if (k.byte) { // bytet har märkt jägaren (steg 16.3.401): det flyr, eller vänder sig mot hen och slåss sedan som ett djur i en vanlig strid
      if (slump(st) < k.byte.skygg) { falla(st, k, 'flykt'); continue; }
      k.byte = undefined; st.logg.push({ t: st.t, h: 'vander', a: k.id });
    }
    if (fl) { const tid = flyTid(st, k); if (tid <= 0 || slump(st) < dt / tid) { falla(st, k, 'flykt'); continue; } }
    else {
      const ger = gerUpp(st, k); // efter vad motståndaren vill (steg B.24)
      // före första slaget väger hen striden (steg 16.3.184): den tydligt svagare drar sig undan, ropar på vänner och blir hjälpare
      if (!avs.lek && !avs.byte && !slagits && !k.hjalp && sortAv(k).avstar && vagning(k, hot) < VAGNING.undan) { const jagad = jagarna(st, k).length > 0; if (!jagad) k.hjalp = true; k.mal = undefined; st.logg.push({ t: st.t, h: 'avstar', a: k.id }); if (varld?.ropar) { const n = st.kampar.length; varld.ropar(k); if (st.kampar.length > n) hot = hotet(st); } if (jagad) falla(st, k, 'flykt'); continue; } // de som kom på ropet räknas med i hotet. Den som jagas får inte dra sig undan i fred: hen ropar och springer (steg 16.3.376)
      if (mod <= 0) { falla(st, k, ger ? 'ger' : 'flykt'); continue; }
    }
    if (k.vant > 0) k.vant -= dt; else if (k.oppning) k.oppning = Math.max(0, k.oppning - dt);
    if (k.kastVant) k.kastVant = Math.max(0, k.kastVant - dt);
    // den som ligger reser sig, och den som böjt sig ner tar upp vapnet (steg 3.7.8)
    if (k.ligger) { k.ligger -= dt; if (k.ligger <= 0) { k.ligger = undefined; st.logg.push({ t: st.t, h: 'upp', a: k.id }); } continue; }
    if (k.bocker) { k.bocker -= dt; if (k.bocker <= 0) { k.bocker = undefined; plocka(st, k); } continue; }
    if (mitt) { if (st.kampar.some(o => o.id === k.mal && iStrid(o) && !o.hjalp)) nadde = true; continue; } // mitt i slaget
    if (banerSteg(st, k, dt)) continue; // ett baner på marken tas upp (steg 15.5.13)
    if (hamtaSteg(st, k, dt)) continue;
    if (raddaSteg(st, k, dt)) continue; // en blödande vän går före (steg 9.5.18)
    if (k.hjalp) { // hjälparen slåss inte: hen står bakom vännerna, sett från fienden (steg 9.5.20 och B.14), och går undan från den som kommer nära
      const fi = st.kampar.filter(o => o.sida !== k.sida && iStrid(o) && !o.hjalp), v = hjalpVan(st, k);
      k.hjVan = v?.id;
      if (!fi.length) continue;
      const ser = `${v?.id ?? ''}|${backaSer(st, k)}`, langd = (p: { x: number; y: number }) => Math.hypot(p.x - k.x, p.y - k.y);
      let p = k.hjP;
      if (!p || p.ser !== ser) p = k.hjP = hjalpPlats(st, k, v, fi, ser);
      else if (luftTill(fi, p).l < 0) p = k.hjP = { ...p, ...undanFran(st, k, fi, p.x, p.y) }; // en fiende har kommit för nära platsen: den närmaste utanför avståndet
      else if (v && langd(p) <= STRID.backaFramme) { const nu = hjalpPlats(st, k, v, fi, ser); if (dist(k, v) > Math.hypot(nu.x - v.x, nu.y - v.y) + STRID.hjalpFlytt) p = k.hjP = nu; }
      if (langd(p) > 0.05) hjalpGa(st, k, p, Math.min(langd(p), farten(k) * dt), fi);
      // hjälparen med ett kastvapen (sten, slunga, båge) kastar från platsen bakom raden mot den närmaste fienden inom räckhåll, efter
      // skyttens regler (kastaMot: vänta eller byta mål när en vän står i vägen, den ovana chansar), och går aldrig fram (steg 15.1.70)
      const kv = VAP[k.vapen].kast;
      if (kv && !kv.reserv && k.skott) { const m = narmast(k, fi.filter(o => dist(k, o) <= kv.rack)); if (m) kastaMot(st, k, m); }
      continue;
    }
    const m = valjMal(st, k);
    if (k.runtP?.till) k.runtP = undefined; // vägen till det hen skulle hämta är inte vägen till målet
    if (fl && m?.lage === 'nere' && slump(st) < dt / fl.nere) (k.slappt ??= []).push(m.id); // djuret slutar slå den som ligger (steg B.25)
    if (k.mal !== m?.id) k.platsV = undefined; // platsen vid målet glöms när målet byts (steg B.55)
    k.mal = m?.id;
    if (!(m && k.platsV?.m === m.id && dist(k, m) > VAP[k.vapen].rack)) isar(st, k, m, dt); // den som är på väg till sin plats vid målet, eller väntar på den, håller den och kliver inte isär förrän hen är framme (steg 16.3.289)
    if (!m || dist(k, m) <= VAP[k.vapen].rack) k.runtP = undefined; // framme, eller inget att gå till: vägen runt är slut, och ingen väntar på att hen ska gå vidare (steg 16.3.477)
    if (!m) continue;
    if (iStrid(m) && !m.hjalp) nadde = true;
    const v = VAP[k.vapen], d = dist(k, m);
    // den som är rädd backar undan medan en vän håller striden igång (steg 3.7.2; striden har ingen ork, steg B.22)
    const vanKvar = st.kampar.some(o => o.sida === k.sida && o !== k && iStrid(o) && !o.backar && !o.hjalp); // någon som håller striden igång medan hen hämtar sig
    if (k.backar && (mod >= STRID.backaModTill || !vanKvar)) { k.backar = undefined; k.backaP = undefined; }
    else if (!k.backar && !avs.lek && !fl && mod < STRID.backaMod && vanKvar) { k.backar = true; st.logg.push({ t: st.t, h: 'backar', a: k.id }); }
    if (k.backar) { // till sin plats, och en ny plats först när hen är framme eller något nytt syns (steg 16.3.187)
      const ser = backaSer(st, k);
      let p = k.backaP;
      if (!p || p.ser !== ser || Math.hypot(p.x - k.x, p.y - k.y) <= STRID.backaFramme) p = k.backaP = backaPlats(st, k, m, ser);
      const q = Math.hypot(p.x - k.x, p.y - k.y);
      if (q > STRID.backaFramme) ga(st, k, p.x, p.y, Math.min(q, farten(k) * dt * 0.6));
      continue;
    }
    if (avstandSteg(st, k, m, d, dt)) continue;
    if (k.ledare === 'bak' && !avs.lek && d > v.rack && st.kampar.some(o => o.sida === k.sida && o !== k && iStrid(o) && !o.backar)) continue; // ledaren står bakom och leder medan vännerna slåss (steg 3.7.12)
    k.fastnat = undefined;
    if (d > v.rack) {
      const x0 = k.x, y0 = k.y, p = d < STRID.platsNara || k.platsV?.m === m.id ? platsVid(st, k, m) : m; // platsen vid målet när hen är nära (steg B.34), och den hen valt tills hen är framme (steg 16.3.289)
      const sida = p && p !== m ? (m.x - k.x) * (p.y - k.y) - (m.y - k.y) * (p.x - k.x) : 0; // runt åt det håll platsen ligger
      if (p && p !== m && hallerSida(k, m.x, m.y)) valjSida(k, k.runtSida!, p.x, p.y); // hen gick redan runt någon på väg mot målet: samma håll till platsen där (steg 16.3.495)
      else if (p && p !== m && !hallerSida(k, p.x, p.y)) valjHall(st, k, p.x, p.y, sida);
      if (p) {
        ga(st, k, p.x, p.y, Math.min(p === m ? d - v.rack * 0.9 : Math.hypot(p.x - k.x, p.y - k.y), farten(k) * dt), p === m ? VRID : VRID1);
        if (p !== m && k.x === x0 && k.y === y0) k.fastnat = true;
      } else if (d > v.rack + STRID.bakom) ga(st, k, m.x, m.y, Math.min(d - v.rack - STRID.bakom, farten(k) * dt), []); else k.fastnat = true; // ingen plats: hen kommer fram till dem som slåss och står lugnt kvar bakom
      if (st.halt && slump(st) < STRID.halka * st.halt * dt) { omkull(st, k); continue; } // på hal mark
    }
    // den som ligger: i ett slagsmål låter den som inte är blodtörstig hen resa sig, de andra rusar fram (steg 3.7.8)
    if (m.ligger && !avsiktAv(st, k).nere && (avs.lek || (!avs.vapen && (k.st.torst ?? 0) < STRID.ruser))) {
      if (k.later !== m.id) { k.later = m.id; st.logg.push({ t: st.t, h: 'later', a: k.id, b: m.id }); }
      continue;
    }
    if (dist(k, m) <= v.rack && klar(st, k, m)) { // den som just kom fram slår samma ögonblick
      const n0 = st.logg.length;
      const an = valjAnfall(st, k, m); an.gor(st, k, m); // slaget, knuffen eller ett annat slag ur ANFALL (steg 15.5.6)
      // efter slaget väntar man på en öppning (glesare): den som står och slåss ger en sällan, den som ligger, böjer sig ner eller flyr genast
      k.vant = v.takt * (an.takt ?? 1) * (1 - ((k.st.uthallighet - 10) / 20) * STRID.takt) * (0.85 + slump(st) * 0.3);
      k.oppning = k.vant * (STRID.glesare - 1); k.hugger = k.vant;
      markSlag(st, n0, k.vant);
    }
  }
  // striden pågår så länge båda sidor har någon som står, tills de som flyr har kommit undan och, om avsikten är att
  // döda, tills de som ligger är döda. Den som jagas släpps inte efter STRID.efterTid (steg 16.3.376)
  const slass = [0, 1].map(sd => st.kampar.filter(k => k.sida === sd && iStrid(k) && !k.hjalp));
  // de som hjälparen stod bakom har fallit eller flytt: hen väljer om, och den som vågar slåss i samma strid (steg 16.3.481)
  for (const sd of [0, 1]) if (!slass[sd].length && slass[1 - sd].length) for (const k of st.kampar) if (k.sida === sd && k.hjalp && iStrid(k) && varld?.hjalparen?.(k)) { k.hjalp = undefined; k.bar = undefined; slass[sd].push(k); }
  const kvar = slass.map(l => l.length > 0); // hjälparna slåss inte (steg 9.5.20)
  const mots = kvar[0] && kvar[1] && (nadde || slass[0].some(a => slass[1].some(b => nas(st, a, b, a) || nas(st, b, a, b)))); // de som inte når varandra har ingen fiende framför sig (steg 16.3.477)
  const ofardig = st.kampar.some(k => k.lage === 'flykt' || (k.lage === 'nere' && st.kampar.some(o => o.sida !== k.sida && iStrid(o) && !o.hjalp && foljerEfter(st, o, k))));
  if (mots) st.avgjord = undefined; else st.avgjord ??= st.t; // när ena sidan inte längre har någon som slåss
  if (!mots && (!ofardig || st.t - (st.avgjord ?? st.t) >= STRID.efterTid && !st.kampar.some(k => (k.lage === 'flykt' || k.lage === 'nere') && jagarna(st, k).some(o => nas(st, o, k, o)))) || st.t >= STRID.maxTid) {
    const vinnare = kvar[0] && !kvar[1] ? 0 : kvar[1] && !kvar[0] ? 1 : -1;
    st.slut = { t: st.t, vinnare };
    st.logg.push({ t: st.t, h: 'slut' });
  }
}
// hela striden till slutet
export function stridTillSlut(st: Strid, v?: StridVarld) { if (v) iVarlden(v, () => { while (!st.slut) stridSteg(st); }); else while (!st.slut) stridSteg(st); return st; }

// en kämpe kommer till en strid som pågår
export const kampeUtanfor = (k: Uppstallning['kampar'][number]) => kampeAv(k); // en som inte är med i striden men står i kastets väg (ivagen i kartstrid.ts)
export function laggTill(st: Strid, k: Uppstallning['kampar'][number]) {
  const n = kampeAv(k);
  if (!AVS[st.avsikt].vapen && !sortAv(n).naturligt) { n.vapen = 'hand'; n.reserv = undefined; }
  valjNaturligt(st, n);
  const sk = skottTill(n, n.vapen); if (sk !== undefined) n.skott = sk; // bara de skott hen har med sig (steg 16.3.366)
  n.vant = slump(st) * VAP[n.vapen].takt;
  st.kampar.push(n); st.logg.push({ t: st.t, h: 'kommer', a: n.id });
}

// ---------- texten ----------
export const delNamn = (d: Kroppsdel) => KROPPSDELAR[d].i;
const namnOf = (st: Strid, id?: number) => [...st.kampar, ...(st.utanfor ?? [])].find(k => k.id === id)?.namn ?? '?';
// hela meningen för en rad i loggen (syns när man trycker på raden eller håller musen över den)
export function stridText(st: Strid, r: StridRad): string {
  const a = namnOf(st, r.a), b = namnOf(st, r.b), v = r.v ? VAP[r.v] : undefined;
  const med = v && r.v !== 'hand' && r.v !== 'bett' && r.v !== 'vargbett' ? ` med ${v.namn.toLowerCase()}` : '';
  switch (r.h) {
    case 'borjar': return `Striden börjar: ${BORJAR[st.avsikt]}. ${AVS[st.avsikt].text}`;
    case 'miss': return r.kast ? `${a} kastar ${v?.namn.toLowerCase()} mot ${b} men missar.` : `${a} ${v?.ord ?? 'slår'} efter ${b}${med} men missar.`;
    case 'avstand': return `${a} backar undan från ${b} och håller avståndet.`;
    case 'raddar': return `${a} drar undan ${b} och trycker på såret.`;
    case 'lyfter': return `${a} lyfter upp ${b} och bär hen undan.`;
    case 'hugg': return `${a} hugger av ${b}s ${KROPPSDELAR[r.d!].namn.toLowerCase()}${med}.`;
    case 'byter': return r.v === 'hand' ? `${a} har inget mer att kasta och slåss med händerna.` : `${a} tar ${v?.namn.toLowerCase()} ur bältet.`;
    case 'vantar': return `${a} väntar med kastet: någon står i vägen.`;
    case 'vada': return `${a} kastar ${v?.namn.toLowerCase()} men träffar ${st.utanfor?.some(k => k.id === r.b) ? '' : 'sin vän '}${b}.`;
    case 'grepp': return `${a} griper ${b}.`;
    case 'vander': return `${a} flyr inte utan vänder sig mot jägaren.`;
    case 'fastnar': return `${v?.namn ?? 'Spjutet'} fastnar i ${delNamn(r.d!)} på ${a}.`;
    case 'drar': return `${a} drar ut spjutet ur ${delNamn(r.d!)}, och det blöder mer.`;
    case 'parera': return `${a} parerar slaget från ${b}${med}.`;
    case 'duck': return `${a} duckar undan slaget från ${b}.`;
    case 'backar': return `${a} drar sig bakom vännerna och hämtar andan.`;
    case 'trycks': return `${a} trycks bakåt av ${b}.`;
    case 'tog': return `${a} ${r.kast ? 'träffar' : v?.ord ?? 'slår'} ${b} i ${delNamn(r.d!)}${med}, men ${sakNamn(r.kl ?? '').toLowerCase()} tar slaget.`;
    case 'traff': return `${a} ${r.kast ? 'kastar och träffar' : v?.ord ?? 'slår'} ${b} i ${delNamn(r.d!)}${med}: ${skadaOrd(SKADOR[r.k!].ett, r.g!)}${r.kl ? ` (${sakNamn(r.kl).toLowerCase()} tog en del)` : ''}.`;
    case 'knuff': return `${a} knuffar ${b}, men ${b} står kvar.`;
    case 'finte': return `${a} fintar mot ${b}${med}.`;
    case 'avvapna': return `${a} slår mot vapnet i ${b}s hand${med}.`;
    case 'stot': return `${a} stöter till ${b} med skölden, och ${b} tappar balansen.`;
    case 'krok': return `${a} griper ${b}s sköld med yxans skägg och drar ner den.`;
    case 'omkull': return `${a} knuffar omkull ${b}.`;
    case 'halkar': return `${a} halkar och faller omkull.`;
    case 'upp': return `${a} reser sig.`;
    case 'later': return `${a} låter ${b} resa sig.`;
    case 'tappar': return `${a} tappar ${v?.namn.toLowerCase()}.`;
    case 'plockar': return r.b !== undefined ? `${a} tar upp ${v?.namn.toLowerCase()} som ${b} tappade.` : `${a} tar upp ${v?.namn.toLowerCase()} igen.`;
    case 'nere': return `${a} faller och kan inte slåss längre.`;
    case 'kryper': return `${a} kan inte gå längre och kryper undan.`;
    case 'ger': return `${a} ger upp.`;
    case 'flykt': return `${a} vänder och flyr.`;
    case 'borta': return `${a} har flytt från platsen.`;
    case 'avstar': return `${a} vågar inte, drar sig undan utan strid och ropar på sina vänner.`;
    case 'skild': return `${a} slutar slåss när någon går emellan.`;
    case 'leder': { // byns ledare, eller rövarnas (steg 9.2.79)
      const k = st.kampar.find(q => q.id === r.a);
      return k?.pid !== undefined && !k.gast ? `${a} är byns ledare och går först. Det ger de andra mod.` : `${a} leder och går först. Det ger de andra mod.`; // (rövarna har ingen ledare, steg 10.2.25)
    }
    case 'kommer': return `${a} kommer springande och ger sig in i striden.`;
    case 'skyddar': return `${a} kliver emellan och tar slaget som var menat för ${b}, ledaren.`;
    case 'ledareFaller': return `Ledaren ${a} har fallit, och modet sjunker hos de andra.`;
    case 'hersirFaller': return `Hersiren ${a} har fallit, och modet sjunker hos de andra.`;
    case 'banerFaller': return `${a} föll med banret, och modet sjunker hos de andra.`;
    case 'banerUpp': return `${a} tar upp banret och bär det vidare. De andra får modet tillbaka.`;
    case 'banerTas': return `${a} tar fiendens baner.`;
    case 'dod': return `${a} dör.`;
    case 'slut': return st.slut?.vinnare === -1 ? 'Striden är slut utan att någon sida vann.' : `Striden är slut. ${sidaNamn(st, st.slut!.vinnare as 0 | 1)} vann.`;
  }
}
export const sidaNamn = (st: Strid, sd: 0 | 1) => { const n = st.kampar.filter(k => k.sida === sd).map(k => k.namn); return n.length <= 2 ? och(n) : `${n[0]} och ${tal(n.length - 1)} till`; };

// ---------- rapporten efter striden ----------
export interface StridRapport {
  vinnare: 0 | 1 | -1; tid: number;
  sidor: { sida: 0 | 1; namn: string; folk: { id: number; namn: string; lage: KampeLage; skador: string[]; slag: number; traffar: number }[] }[];
  mest?: { id: number; namn: string; varfor: string };
}
export function stridRapport(st: Strid): StridRapport {
  const antal = new Map<number, number>(); for (const h of slagen(st)) antal.set(h.fran, (antal.get(h.fran) ?? 0) + 1); // slagen räknas ur händelserna (steg 10.1.3)
  const sidor = ([0, 1] as const).map(sd => ({
    sida: sd, namn: sidaNamn(st, sd),
    folk: st.kampar.filter(k => k.sida === sd).map(k => ({
      id: k.id, namn: k.namn, lage: k.lage, slag: antal.get(k.id) ?? 0, traffar: k.traffar,
      skador: k.skador.map(w => `${stor(skadaOrd(SKADOR[w.k].ett, w.g))} i ${delNamn(w.d)}`),
    })),
  }));
  let mest: Kampe | undefined;
  for (const k of st.kampar) if (k.gjort > 0 && (!mest || k.gjort > mest.gjort)) mest = k;
  return {
    vinnare: st.slut?.vinnare ?? -1, tid: st.slut?.t ?? st.t, sidor,
    mest: mest && { id: mest.id, namn: mest.namn, varfor: `${mest.traffar} träffar av ${mest.slag} slag` },
  };
}

// ---------- samma strid många gånger (arenan) ----------
export interface ManyResultat { n: number; vann: [number, number]; oavgjort: number; tid: number; slut: Record<KampeLage, number>; per: { id: number; namn: string; vann: number; dog: number; nere: number; traffar: number }[] }
export function korManga(u: Uppstallning, fro: number, n: number, v?: StridVarld): ManyResultat { // v = världen striden sker i (kartans väggar, steg 10.1.6)
  const res: ManyResultat = { n, vann: [0, 0], oavgjort: 0, tid: 0, slut: { strid: 0, nere: 0, ger: 0, flykt: 0, borta: 0, dod: 0 }, per: u.kampar.map(k => ({ id: k.id, namn: k.namn, vann: 0, dog: 0, nere: 0, traffar: 0 })) };
  for (let i = 0; i < n; i++) {
    const st = stridTillSlut(nyStrid(u, (fro + Math.imul(i + 1, 0x9e3779b9)) | 0), v);
    const w = st.slut!.vinnare;
    if (w === -1) res.oavgjort++; else res.vann[w]++;
    res.tid += st.slut!.t / n;
    st.kampar.forEach((k, j) => {
      if (k.lage !== 'strid') res.slut[k.lage]++;
      const p = res.per[j];
      if (k.sida === w) p.vann++;
      if (k.lage === 'dod') p.dog++;
      if (k.lage === 'nere') p.nere++;
      p.traffar += k.traffar / n;
    });
  }
  return res;
}

// ---------- kämpar ur byn och påhittade ----------
// en kämpe ur en person i byn: anlagen (åldern med), det bästa vapnet hen bär och kläderna. Skickligheten är färdigheten
// Närstrid (steg 3.7.2) och siktet Träffsäkerhet (steg 3.7.7); smidigheten och blodtörsten (steg 3.7.6). Reservvapnet
// (steg 3.7.7): ett litet vapen i bältet, om hen har ett bälte på sig och orkar bära det; den som en gång blev ifattsprungen
// utan reserv tar alltid med en
// pilarnas slag (steg 13.4.2) och hur mycket mer de skadar: skytten skjuter de bästa pilarna hen har med sig
export const PILSLAG: Record<string, () => number> = { pilar: () => 1, jarnpilar: () => STRID.jarnPil };
// Det man skjuter och kastar (pilarna, slungans och handens stenar) är saker som allt annat man bär: det hen har i handen
// (Person.ammo, hämtat när larmet gick, vakt.ts) och det hen bär i bördan (pilarna på jakten, HAMTAS i hamtning.ts). Man skjuter
// bara det man har med sig, och det som skjuts tas ur det (steg 15.1.69)
export const burna = (p: Person, k: string) => (p.ammo?.[k]?.n ?? 0) + Math.floor((p.task?.items?.[k] ?? 0) + 1e-9);
// slagen som är ammunitionen am: pilarna i alla sina slag, annars slaget självt; det bästa först
const ammoSlag = (am: string) => am === 'pilar' ? Object.keys(PILSLAG) : [am];
const bastaSlag = (har: (k: string) => number, am: string) => ammoSlag(am).filter(k => har(k) >= 1).sort((a, b) => (PILSLAG[b]?.() ?? 0) - (PILSLAG[a]?.() ?? 0))[0];
export const bastaBurna = (p: Person, am: string) => bastaSlag(k => burna(p, k), am);
export const bastaIForradet = (s: State, p: Person, am: string) => bastaSlag(k => getable(s, p, k), am); // det p kan få (steg 16.3.497)
// skotten som handlingens redskap skjuter (redskap i ACTS): pilarna och slungans stenar på jakten. De är med för att användas
const SKOTT = new Map<Act, Set<string>>();
export function handlingensSkott(act: Act): Set<string> {
  let r = SKOTT.get(act);
  if (!r) SKOTT.set(act, r = new Set(Object.keys(ACTS[act].redskap ?? {}).flatMap(v => { const am = vapnetsAmmo(v); return am ? ammoSlag(am) : []; })));
  return r;
}
// bär uppgiften något som arbetet gett (bytet, det samlade)? Skotten hen tog med sig räknas inte (steg 16.3.432)
export const harUtbyte = (t: Task) => t.carry > 0 || Object.keys(t.items ?? {}).some(k => t.items![k] > 0 && !handlingensSkott(t.act).has(k));
utbyteKrok.har = harUtbyte;
export const vapnetsAmmo = (v: string) => (VAP as Record<string, { kast?: { ammo?: string } }>)[v]?.kast?.ammo;
// bågen utan pilar och slungan utan stenar skjuter inte (steg 8.7.6): har p med sig det vapnet skjuter med? En gäst har sina egna
export const ammoHar = (p: Person, v: string) => { const am = vapnetsAmmo(v); return !am || !!p.gast || !!bastaBurna(p, am); };
// ... eller finns det att hämta i förrådet (valet av redskap på jakten, steg 15.1.133)
export const ammoFinns = (s: State, p: Person, v: string) => { const am = vapnetsAmmo(v); return !am || !!p.gast || !!bastaBurna(p, am) || !!bastaIForradet(s, p, am); };
// n av slaget k tas ur det p har med sig, ur handen först och sedan ur bördan; svarar med ägarna (bördans utan ägare är byns)
export function taBurna(p: Person, k: string, n: number): Record<number, number> {
  const ut: Record<number, number> = {};
  let kvar = n;
  const h = p.ammo?.[k];
  if (h) {
    const v = taDel(h.ag, Math.min(kvar, h.n), ut); h.n -= v; kvar -= v;
    if (h.n < 1 - 1e-9) { delete p.ammo![k]; if (!Object.keys(p.ammo!).length) p.ammo = undefined; }
  }
  if (kvar > 1e-9 && p.task) taBordan(p.task, k, kvar, ut);
  return ut;
}
// högst mest av delarna del tas och läggs i ut; svarar med hur mycket det blev
function taDel(del: Record<number, number>, mest: number, ut: Record<number, number>) {
  let fick = 0;
  for (const o of Object.keys(del)) { if (fick >= mest - 1e-9) break; const v = Math.min(mest - fick, del[+o]); if (v <= 1e-9) continue; del[+o] -= v; if (del[+o] < 1e-9) delete del[+o]; ut[+o] = (ut[+o] ?? 0) + v; fick += v; }
  return fick;
}
// högst n hela av slaget k tas ur uppgiftens börda och läggs i ut med sina ägare (det utan ägare är byns)
export function taBordan(tk: Task, k: string, n: number, ut: Record<number, number> = {}): Record<number, number> {
  const i = tk.items?.[k] ?? 0, m = Math.min(n, Math.floor(i + 1e-9));
  if (m < 1 - 1e-9) return ut;
  const v = tk.ag?.[k] ? taDel(tk.ag[k]!, m, ut) : 0;
  if (m - v > 1e-9) ut[BYN] = (ut[BYN] ?? 0) + m - v;
  tk.items![k] = i - m; if (tk.items![k]! < 1e-9) delete tk.items![k];
  return ut;
}
// byns hersir (steg 15.4.2, 15.5.10): bara byns, eftersom rövarna och gästerna inte har någon
export const arHersir = (s: State, p: Person) => !p.gast && s.styre?.ministrar?.hersir === p.id;
// skölden följer händerna (steg 16.3.369): kan den som har kroppen k ha en sköld till vapnet v? Tar vapnet en hand (handerMed: vikten mot
// vad handen orkar, eller låst i SAKER som bågen) bärs skölden i den andra. Den som inte är en person har handen av sin styrka
export const skoldMed = (k: Pick<Kampe, 'st' | 'hand'>, v: Vapen) => handerMed(v, k.hand ?? handKraft(k.st.styrka)) === 1;
const UTAN_SKOLD = { skold: undefined, skoldJarn: undefined };
// kläderna skyddar bara den som har dem på sig, också rustningen och hjälmen (steg 8.7.8)
export function personKampe(s: State, p: Person, id: number, sida: 0 | 1, x: number, y: number): Uppstallning['kampar'][number] {
  // det hen bär, äger och har i handen (man tar med sina saker), men inte det hen äger som någon annan har på sig, i handen
  // eller i bördan, eller som ligger i en översvämning (tingNas i lager.ts; samma regel som taVapen i vakt.ts)
  const egen = (t: Ting) => tingNas(s, t) && (t.hos === undefined || t.hos === p.id) && (t.lass === undefined || t.lass === p.id) && (t.bar === undefined || t.bar === p.id);
  const bar = [...new Set([...paSig(s, p), ...ownedBy(s, p).filter(egen), ...allaTing(s).filter(t => t.hos === p.id)].map(t => t.k))]; // också det en gäst bär (steg 10.1.8)
  if ((p.ammo?.sten?.n ?? 0) >= 1) bar.push('sten'); // stenarna i handen är ett vapen hen bär (steg 15.1.69, vakt.ts)
  // tycket drar i valet (steg 3.7.10). Bågen och slungan räknas efter skottet, och den som också har ett litet vapen att ha i reserv
  // skjuter först och slåss med det när någon kommer nära (steg 15.1.71)
  const skjuter = (v: Vapen) => !!VAP[v].kast && !VAP[v].kast!.reserv && bar.some(o => o !== v && VAP[o as Vapen]?.liten);
  const val = (v: Vapen) => (skjuter(v) ? 1 : 0) + Math.max(VAP[v].skada, VAP[v].kast && !VAP[v].kast!.reserv ? VAP[v].kast!.skada : 0) * (1 + STRID.tyckeVal * smakAv(p, 'v:' + v));
  const vapen = MANNISKOVAPEN.filter(v => bar.includes(v) && ammoHar(p, v)).sort((a, b) => val(b) - val(a))[0] ?? 'hand';
  // det hen har med sig att skjuta och kasta, också till ett vapen hen tar upp i striden (steg 16.3.366): pilarna av det bästa slaget och
  // stenarna. En gäst har sina egna till det vapen hen kom med
  const pil = p.gast ? undefined : bastaBurna(p, 'pilar'), ammo: Record<string, number> = {};
  for (const v of MANNISKOVAPEN) { const am = skottAv(v); if (am) ammo[am] = Math.max(ammo[am] ?? 0, burna(p, bastaBurna(p, am) ?? am), p.gast && bar.includes(v) ? VAP[v].kast!.skott : 0); }
  const res = (MANNISKOVAPEN.filter(v => v !== vapen && VAP[v].liten && bar.includes(v)) as Vapen[]).sort((a, b) => VAP[a].takt - VAP[b].takt)[0]; // den snabbaste (kniven)
  const reserv = res && (p.reservAlltid || (harBalte(s, p) && paSigVikt(s, p) + viktOf(res) <= capacity(s, p) * UTRUSTNING.kropp)) ? res : undefined;
  // vapnens kvalitet (steg 12.2.6): det bästa tinget av varje vapen hen har, och skadan gånger STRID.kvSkada efter kvaliteten
  const kv: Record<string, number> = {};
  for (const t of [...ownedBy(s, p).filter(egen), ...allaTing(s).filter(t => t.hos === p.id)]) if (t.k === vapen || t.k === reserv) kv[t.k] = Math.max(kv[t.k] ?? 0, STRID.kvSkada[kvOf(t)]);
  for (const k in kv) if (kv[k] === 1) delete kv[k];
  const kan: Record<string, number> = {}; for (const id of SVARA_SLAG) if (kn(p, id) > 0) kan[id] = kn(p, id); // de svåra slagen (steg 15.5.6)
  // banret hen bär för sin sida (merkesmannen, steg 15.5.13): i ena handen, så den som bär det slåss utan sköld (skoldFri). Ett baner byn tagit är ett byte
  const banret = [...ownedBy(s, p).filter(egen), ...allaTing(s).filter(t => t.hos === p.id)].some(t => t.k === 'baner' && (t.trofe === undefined || !!p.gast && t.agare === p.id)); // gängets eget baner bär sin bys nummer (baner.ts)
  const hand = handOrkar(s, p), skoldFri = !banret && handerMed(vapen, hand) === 1; // den andra handen är fri för skölden (skoldMed)
  return {
    ...(Object.keys(kan).length ? { kan } : {}),
    ...(rusDov(p) < 1 ? { dov: rusDov(p) } : {}), // bärsärkagången (steg 15.6.6)
    ...(rusFara(p) < 1 ? { fara: rusFara(p) } : {}), // den berusade ser faran som mindre (steg 16.3.185)
    emp: stat(p, 'empati', s.now), id, namn: loggNamn(p), sida, pid: p.id, blod0: p.blod, vapen, reserv, ledare: ledareOf(s) === p ? ledarPlats(s, p) : undefined /* rövarna har ingen ledare (steg 10.2.25) */, hersir: arHersir(s, p) ? true : undefined, gast: p.gast ? 1 : undefined, kv: Object.keys(kv).length ? kv : undefined, pil, ammo, hand, skoldJarn: skoldFri && bar.includes('jarnskold') ? true : undefined, skold: skoldFri && (bar.includes('skold') || bar.includes('jarnskold')) ? true : undefined, ...(banret ? { baner: sida } : {}), klader: [...new Set(paSig(s, p).map(q => q.k))].filter(k => SKYDD[k]), fart: 1, x, y, tung: clamp(paSigVikt(s, p) / UTRUSTNING.kropp / Math.max(1, capacity(s, p)), 0, 1),
    st: { styrka: stat(p, 'styrka', s.now), uthallighet: stat(p, 'uthallighet', s.now), mod: stat(p, 'mod', s.now) + rusMod(p), smidighet: stat(p, 'smidighet', s.now) - paSig(s, p).reduce((a, q) => a + (PLAGG[kladAv(q.k)?.plagg as keyof typeof PLAGG]?.smid ?? 0), 0) - rusSmid(p), skicklighet: 5 + (p.skill.narstrid ?? 0) / 2 + STRID.tyckeSkick * smakAv(p, 'v:' + vapen) - rusTraff(p), sikte: (5 + (p.skill.traff ?? 0) / 2) * syn(p) * blodFaktor(p) - rusTraff(p), /* ruset (steg 9.6.14) */ torst: blodtorst(s, p), vana: p.vana ?? 0 },
  };
}
// ledaren i strid (steg 3.7.12): en modig och aggressiv ledare går först, en försiktig står bakom och leder. Byns sed
// Förlikning – Fejd (8.3.5) drar åt samma håll, och ledarens egen dragning mot Förutseende drar bakåt (steg 16.3.321)
export function ledarPlats(s: State, p: Person): 'fram' | 'bak' {
  const v = (stat(p, 'mod', s.now) - 10) / 10 + STRID.ledAggr * (stat(p, 'aggression', s.now) - 10) / 10
    + STRID.ledSed * (s.seder.v.fejd ?? 0) - STRID.ledVal * clamp(drarSed(s, p, 'forsiktighet'), -1, 1);
  return v > 0 ? 'fram' : 'bak';
}
// ledarens följe: de på samma sida som står ledaren närmast skyddar hen (partner, bästa vän, eller tycker om hen minst skyddVan)
// (läser bara: arenan i gränssnittet ställer upp följet, så en relation som saknas skapas inte här)
export function foljet(s: State, kampar: Uppstallning['kampar']) {
  const led = kampar.find(k => k.ledare && k.pid !== undefined), l = led && byId(s, led.pid!);
  if (!led || !l) return;
  for (const k of kampar) {
    const p = k.pid !== undefined && k !== led && k.sida === led.sida ? byId(s, k.pid) : undefined;
    if (p && (p.partner === l.id || p.bast === l.id || (s.rels[relKey(p.id, l.id)]?.op ?? 0) >= STRID.skyddVan)) k.skyddar = led.id;
  }
}
// en kämpe ur en sort i registret KAMPAR (kampar.ts): kroppen, farten och det naturliga vapnet
export function djurKampe(art: string, id: number, sida: 0 | 1, x: number, y: number): Uppstallning['kampar'][number] {
  const d = djurStrid(art);
  return { id, namn: d.namn, sida, djur: art, st: { styrka: d.styrka, uthallighet: d.uthallighet, mod: d.mod, smidighet: d.smidighet, skicklighet: d.skicklighet }, vapen: d.vapen, klader: [], fart: d.fart, x, y };
}

// ---------- det kastade (steg 3.7.3) ----------
// det som kastas (i jakten och i all strid): det slits och kan försvinna
export const KAST = balans('kast', {
  slit: 0.1, // ett kast sliter en slumpad del av hållbarheten, upp till så här mycket ...
  borta: 0.01, // ... och det kastade försvinner med den här chansen ...
  hog: 2, skog: 2.5, sno: 2, vatten: 6, // ... gånger detta i högt gräs, i snår och skog, i snön (1 + sno × snön) och i vattnet ...
  stenBorta: 0.6, // stenen man tog upp från marken och kastade hittar man sällan igen (steg 16.3.401)
  langt: 1, // ... och gånger 1 + langt × kastets längd mot räckvidden
});

// hur lätt det kastade försvinner där det landade (x, y) efter d rutor av räckvidden rack: i högt gräs, i snår och skog, i snön
// och i vattnet, och längre kast längre bort (spjuten, steg 3.7.3, och pilarna, steg 13.4.5)
function kastFaktor(s: State, x: number, y: number, d: number, rack: number) {
  const i = tileOf(x, y), ms = markslag(groundOf(s), i);
  return (ms === 'hog' ? KAST.hog : ms === 'skog' || ms === 'ung' || ms === 'buske' ? KAST.skog : 1) * (1 + KAST.sno * snoPaMarken(s))
    * (getMap(s.seed).tiles[i] === T.Vatten ? KAST.vatten : 1) * (1 + KAST.langt * d / rack);
}
// det kastade vapnet v (från p, d rutor, landade vid x, y): slitaget och risken att det försvinner. r = slumpföljden.
// Svarar 'borta' eller 'trasig' när tinget är borta
export function kastat(s: State, p: Person, v: string, d: number, x: number, y: number, r: () => number): 'borta' | 'trasig' | undefined {
  const kv = VAP[v]?.kast;
  if (!kv || !toolsOf(s, v).length) return undefined; // stenarna är inga ting
  if (r() < KAST.borta * kastFaktor(s, x, y, d, kv.rack)) { wearTool(s, p, v, Infinity); count(s, 'kastBorta'); return 'borta'; }
  if (wearTool(s, p, v, r() * KAST.slit)) return 'trasig';
  // det som kastas blir ett ting på marken där det landade (steg 8.7.4); det ligger som allt annat utanför lagret och bärs in
  // det som kastades är det hen höll i handen; annars hens eget som inte bärs på ryggen
  const t = toolsOf(s, v).find(q => q.hos === p.id && q.bar === undefined) ?? toolsOf(s, v).find(q => q.agare === p.id && q.bar === undefined && q.x === undefined && q.lass === undefined) ?? toolsOf(s, v).find(q => q.hos === undefined && q.x === undefined && q.lass === undefined); // inte det någon annan bär i sin börda
  const at = freeNear(s, Math.floor(x) + 0.5, Math.floor(y) + 0.5); // det landar där något kan ligga: inte i en vägg eller i vattnet
  if (t) { t.hos = undefined; t.lass = undefined; t.vid = undefined; t.x = Math.floor(at.x); t.y = Math.floor(at.y); count(s, 'kastLigger'); enPerRuta(s); ingetIElden(s); } // på en upptagen ruta i lagret får det en egen plats
  return undefined;
}

// det kastade v från p landar på (x, y) efter d rutor, i samma ögonblick som det kastades (steg 16.3.401): pilen och stenen som en hög,
// spjutet som ett ting. Svarar 'borta' eller 'trasig' när det inte finns kvar. Lika på jakten och i all strid
export function kastLandar(s: State, p: Person, v: Vapen, x: number, y: number, d: number): 'borta' | 'trasig' | undefined {
  if (p.gast) return undefined; // gästens vapen är hens egna och finns inte bland byns ting
  const r = () => rnd(s, 'strid'), kv = VAP[v].kast!;
  if (skottLandar(s, p, v, d, x, y, r)) return undefined;
  if (!kv.mark) return kastat(s, p, v, d, x, y, r);
  if ((p.ammo?.[v]?.n ?? 0) >= 1) return kastadLandar(s, p, v, x, y, d);
  if (r() < KAST.stenBorta) return 'borta'; // från marken: den syns sällan i gräset
  laggPaRutan(s, v, 1, x, y); count(s, 'kastLigger');
  return undefined;
}
// det kämpen k kastade i striden slits och kan ha försvunnit (steg 3.7.3). Det som landade i världen när det kastades (ner) är redan räknat. Varje kast har en rad med kast, också den som
// blev en vådaträff (vada-raden före är bara för berättelsen)
export function slitKastat(s: State, p: Person, st: Strid, k: Kampe) {
  if (k.skold) { const t = toolsOf(s, 'skold').find(q => q.agare === p.id) ; if (t) wearTool(s, p, 'skold', st.logg.filter(r => r.a === k.id && r.h === 'parera').length * 0.05); } // skölden slits (steg 8.7.3)
  let skott = 0;
  for (const r of st.logg) if (r.a === k.id && r.v && r.kast && r.h !== 'vada' && !r.ner) { const kv = VAP[r.v].kast!; if (kv.pil) { skott++; continue; } if (skottAv(r.v)) { stenLandar(s, p, st, r); continue; } kastat(s, p, r.v, VAP[r.v].kast!.rack / 2, p.x, p.y, () => rnd(s, 'strid')); }
  if (!p.gast) skjutnaPilar(s, p, k.pil ?? 'pilar', skott, VAP.bage.kast!.rack);
}
// ett skott på jakt (steg 15.1.133): en pil eller sten med vapnet v (bågen, slungan) tas ur det hen bär och landar på (x, y), d rutor
// från skytten, som pilarna i striden (skjutnaPilar): pilen kan gå sönder, och båda kan försvinna där de landade. Svarar
// false om vapnet inte skjuter något
export function skottLandar(s: State, p: Person, v: string, d: number, x: number, y: number, r: () => number) {
  const kv = (VAP as Record<string, { kast?: { ammo?: string; pil?: boolean; rack: number } }>)[v]?.kast, k = kv?.ammo && bastaBurna(p, kv.ammo);
  if (!kv?.ammo) return false;
  if (!k) return true;
  const ag = taBurna(p, k, 1);
  if (kv.pil && r() < STRID.pilSonder) count(s, 'pilSonder');
  else if (r() < KAST.borta * kastFaktor(s, x, y, d, kv.rack)) count(s, kv.pil ? 'pilBorta' : 'skottBorta');
  else { laggPaRutan(s, k, 1, x, y, ag); count(s, kv.pil ? 'pilLigger' : 'skottLigger'); }
  return true;
}
// den kastade stenen (steg 15.1.69) och den slungade (skottLandar, steg 16.3.436) landar där den som den kastades mot stod när striden
// var slut, som det kastade spjutet: den tas ur det kastaren bär och läggs på rutan med sin ägare. Den som slängs bort i snön eller vattnet kan försvinna (kastFaktor)
function stenLandar(s: State, p: Person, st: Strid, r: StridRad) {
  const b = st.kampar.find(q => q.id === r.b), x = b?.x ?? p.x, y = b?.y ?? p.y, d = Math.hypot(x - p.x, y - p.y);
  if (p.gast || skottLandar(s, p, r.v!, d, x, y, () => rnd(s, 'strid')) || (p.ammo?.[r.v!]?.n ?? 0) < 1) return; // gästens är hens egna (kastLandar)
  kastadLandar(s, p, r.v!, x, y, d);
}
// en kastad v ur kastarens hand hamnar på (x, y) med sin ägare, eller försvinner där
function kastadLandar(s: State, p: Person, v: Vapen, x: number, y: number, d: number): 'borta' | undefined {
  const ag = taBurna(p, v, 1);
  if (rnd(s, 'strid') < KAST.borta * kastFaktor(s, x, y, d, VAP[v].kast!.rack)) { count(s, 'kastBorta'); return 'borta'; }
  laggPaRutan(s, v, 1, x, y, ag); count(s, 'kastLigger');
  return undefined;
}
// pilarna landar (steg 13.4.5): de skott pilar av slaget pil (de bästa hen har, steg 13.4.2) som p sköt tas ur det hen har med sig. Var och en
// går sönder med chansen STRID.pilSonder, kan försvinna där den landade med samma chans som ett kastat spjut (kastFaktor), och
// resten blir en hög på marken där hen sköt, med sina ägare, som bärs in som allt annat som ligger utanför lagret
function skjutnaPilar(s: State, p: Person, pil: string, skott: number, rack: number) {
  const n = Math.min(skott, burna(p, pil));
  if (n < 1) return;
  let hela = 0;
  for (let i = 0; i < n; i++) {
    const d = rnd(s, 'strid') * rack; // hur långt bort pilen landade
    if (rnd(s, 'strid') < STRID.pilSonder) count(s, 'pilSonder');
    else if (rnd(s, 'strid') < KAST.borta * kastFaktor(s, p.x, p.y, d, rack)) count(s, 'pilBorta');
    else hela++;
  }
  const ag = taBurna(p, pil, n);
  if (hela) { laggPaRutan(s, pil, hela, p.x, p.y, ag); count(s, 'pilLigger', hela); }
}

// ---------- striden i byn (steg 3.7.2) ----------
// Ett gräl kan bli ett slagsmål, och barn som leker brottas ibland. Striden räknas färdigt på en gång (stridTillSlut, med
// fröet ur byns följd 'strid'), så att den blir likadan i båda lägena; sedan står de som var med och slåss (handlingen
// strid) så länge striden tog, och under tiden väntar de andra behoven (Björn efter v144): ingen går på toa, äter eller
// dricker mitt i striden. Skadorna blir riktiga skador (halsa.ts), den som dog i striden dör, och den som vann ett
// slagsmål blir ett rykte (rykten.ts). De senaste striderna sparas i byn (s.strider) så att arenan kan visa dem igen
export const SLAGSMAL = balans('slagsmal', {
  rapporter: 60, // så många äldre strider sparas som rapport (steg 8.8.10)
  gral: 0.02, // (0,04 före steg 3.10.26: intrycket stark dominerade) chansen att ett gräl mellan två som är minst småbarn blir ett slagsmål ...
  gralMod: 2, // så många gånger modet över gränsen för att dra sig undan (0–1) ger viljan att slåss, högst hela (steg B.53)
  gralTorst: 4, // ... gånger 1 + gralTorst × blodtörsten hos den som grälar (humor.ts)
  lek: 0.12, // chansen i timmen att ett barn som leker brottas med ett annat barn som leker nära ...
  lekNara: 3, // ... inom så här många rutor
  ovning: 0.006, // närstriden växer så här mycket per slag och parad i striden (ovning i folk.ts, steg B.11) ...
  ovningLek: 0.001, // ... och i en lek
  kast: 0.03, // träffsäkerheten växer så här mycket per timme lek (kastlek med stenar och pinnar)
  jakt: 0.05, // ... och så här mycket per kanin man fångar
  op: 8, // relationen sjunker så här mycket efter ett slagsmål ...
  lekOp: 2, // ... och stiger så här mycket efter en lek
  vann: 0.15, forlora: 0.2, tankeTim: 8, // tanken efter att ha vunnit eller förlorat, och hur många timmar den varar
  minst: 20, // den som slåss står kvar minst så här många sekunder (striden tar tid också när den är kort)
  storlek: 4, // (steg 12.1.47) chansen att ett gräl blir ett slagsmål gånger den mindres storlek mot den störres upphöjt till detta (storleken: åldern mot vuxen)
  smaBarn: 7, // ... och ett barn yngre än så här slåss inte på kartan utan gråter
  grat: 0.2, gratTim: 2, // tanken hos barnet som grät efter grälet, och hur många timmar den varar
});
// svårt skadad efter striden (krönikan, steg 3.7.16): föll av smärtan, eller en skada som är svår i personrutan (HALSA.avbryt)
export function svartSkadad(k: Kampe) { return k.lage === 'nere' || k.skador.some(w => w.g >= HALSA.avbryt); }
// efter en strid med rövare eller djur, för var och en i byn som var med: det kastade slits, den svårt skadade skrivs upp (svara),
// närstriden övas och hen minns hur det gick (tanke, vann)
// tankarna efter en kamp (rader i TANKAR, tankar.ts): styrkan är SLAGSMAL.vann eller -SLAGSMAL.forlora
export type KampTanke = 'falldeBjorn' | 'bjornUndan' | 'anfollsBjorn' | 'klaradeVargar' | 'anfollsVargar' | 'drevBortRovare' | 'slogsRovare' | 'falldeVildsvin' | 'anfollsVildsvin';
// närstriden övas av det hen gjorde i striden (steg B.11): varje slag hen slog (inte kasten) och varje parad, inte av att ha varit med
export const ovadeSlag = (st: Strid, k: Kampe) => slagen(st).filter(h => !h.kast && (h.fran === k.id || h.mot === k.id && h.utfall === 'parera')).length;
// det striden lär den som var med (efterKampen och efterStrid): närstriden av slagen hen slog och parerade, de svåra slagen hen
// använde hålls vid liv (steg 15.5.8), och stridsvanan av hur farlig striden var (kolumnen vana i AVSIKTER, steg 15.5.4)
const ovaNarstrid = (s: State, p: Person, st: Strid, k: Kampe, per: number) => {
  const n = ovadeSlag(st, k); if (n) ova(s, p, 'narstrid', per * n);
  if (k.kan) for (const id in k.kan) if (st.logg.some(r => r.a === k.id && r.h === ANF[id]?.h)) useK(p, id, s.now);
  vanaAvStrid(p, st.avsikt);
};
export const vanaAvStrid = (p: Person, avsikt: Avsikt) => { const v = p.vana ?? 0; p.vana = v + AVS[avsikt].vana * (1 - v); };
// träningen ger vana för passets timmar när passet är slut, upp mot VANA.traningTak (trana.ts)
export const vanaAvTraning = (p: Person, h: number) => { const v = p.vana ?? 0; if (v < VANA.traningTak) p.vana = v + (VANA.traningTak - v) * (1 - Math.exp(-VANA.traning * h)); };
// vanan bleknar mot noll med tidskonstanten VANA.dygn (raden stridsvanan i TAKTER, med tiden sedan sist)
export function vanaBleknar(s: State, dtSec: number) {
  const f = Math.exp(-dtSec / (VANA.dygn * 86400));
  for (const p of living(s)) if (p.vana) { p.vana *= f; if (p.vana < 1e-4) p.vana = undefined; }
}
export function efterKampen(s: State, p: Person, st: Strid, k: Kampe, svara: string[] | undefined, t: KampTanke, vann: boolean) {
  slitKastat(s, p, st, k);
  if (svara && svartSkadad(k)) svara.push(p.name);
  ovaNarstrid(s, p, st, k, SLAGSMAL.ovning);
  tanke(p, t, s.now, { v: vann ? SLAGSMAL.vann : -SLAGSMAL.forlora, tid: SLAGSMAL.tankeTim * HOUR });
}

// blåsten, dimman och halkan (lera och snö, steg 3.7.8) i en strid i byn just nu
export function vadretIStriden(s: State): Pick<Uppstallning, 'vind' | 'dimma' | 'halt'> {
  const halt = clamp(Math.max(((s.vader?.fukt ?? 0) - STRID.leraFran) / (1 - STRID.leraFran), snoPaMarken(s) * STRID.snoHalt), 0, 1);
  return { vind: vaderNu(s).vind, dimma: vaderNu(s).dimma, halt };
}


// raden i loggen efter en strid i byn: den säger hur striden slutade (steg 6.7.5), så att loggen inte säger emot arenan.
// Den som gav sig av utan att någon slag tagit vågade inte slåss; annars gav upp, flydde eller vann
// (s.log); när någon vann eller ingen vann skrivs raden ur mallen l_slagsmal (steg 6.7.7)
export function stridRad(s: State, st: Strid, namn: (sd: 0 | 1) => string, orsak: string, ids: number[]) {
  const v = st.slut!.vinnare;
  if (v === -1 && !harSlagits(st)) return;
  // fler än två: alla namnen i en lista ("Sia, Ymgerd och Svae"), inte "Sia och Ymgerd och Svae"
  const alla = [namn(0), namn(1)].flatMap(x => x.split(/, | och /)), forsta = alla.length > 2 ? alla.slice(0, -1).join(', ') : namn(0), sista = alla.length > 2 ? alla[alla.length - 1] : namn(1);
  const slogs = `${forsta} och ${sista} slogs (${orsak}).`;
  const mall = () => loggBer(s, 'l_slagsmal', ids[0] * 997 + (ids[1] ?? 0), { namn: forsta, mot: sista, orsak, vinnare: v === -1 ? '' : namn(v as 0 | 1), ingen: v === -1 }, 'rel', ids);
  if (v === -1) return mall();
  const f = (1 - v) as 0 | 1, fk = st.kampar.filter(k => k.sida === f), bort = (k: Kampe) => k.lage === 'flykt' || k.lage === 'borta' || k.lage === 'ger';
  if (fk.every(bort) && st.kampar.every(k => !k.skador.length)) return log(s, `${namn(f)} vågade inte slåss med ${namn(v)} och drog sig undan (${orsak}).`, 'rel', ids);
  if (fk.every(k => k.lage === 'ger')) return log(s, `${slogs} ${namn(f)} gav upp.`, 'rel', ids);
  if (fk.every(k => k.lage === 'flykt' || k.lage === 'borta')) return log(s, `${slogs} ${namn(f)} flydde.`, 'rel', ids);
  return mall();
}

// det striden lämnar hos den som var med och lever (övningen, tycket för vapnet, krönikan, relationerna och tankarna). Såren, blodet
// och döden är redan på personen. mot = motståndarna, vanner = den egna sidan, person = kämpens person
export function efterStrid(s: State, st: Strid, k: Kampe, p: Person, mot: Person[], vanner: Person[], person: (o: Kampe) => Person | undefined, lek: boolean, vinnare: 0 | 1 | -1) {
  ovaNarstrid(s, p, st, k, lek ? SLAGSMAL.ovningLek : SLAGSMAL.ovning);
  // tycket för vapnet (steg 3.7.10): den som vann eller övade med det gillar det, en svår förlust ger ogillande
  const svar = k.lage === 'nere' || k.skador.reduce((a, w) => a + w.g, 0) >= STRID.tyckeSvar;
  if (svartSkadad(k)) { notis(s, 'strid', `${p.name} skadades svårt i ${lek ? 'en lek' : 'ett slagsmål'} med ${och(mot.map(loggNamn))}.`, [p.id, ...mot.map(q => q.id)], { x: Math.floor(p.x), y: Math.floor(p.y) }); kronikaBer(s, lek ? 'k_skadadLek' : 'k_skadad', p.id, { ...personFalt(p), mot: och(mot.map(q => q.name)), flera: mot.length > 1, vann: vinnare === k.sida, del: k.skador.length ? KROPPSDELAR[[...k.skador].sort((a, b) => b.g - a.g)[0].d].i : undefined, ovan: mot.length > 0 && (s.rels[relKey(p.id, mot[0].id)]?.op ?? 0) < REL.ovan, vanner: vanner.filter(q => q !== p).length ? och(vanner.filter(q => q !== p).map(q => q.name)) : undefined }); } // vem som vann, såret, ovänskapen och den egna sidan (steg 15.1.115) // steg 3.7.16: döden skriver die
  if (lek) smaka(p, 'v:' + k.vapen, STRID.tyckeLek);
  else if (vinnare === k.sida) smaka(p, 'v:' + k.vapen, STRID.tyckeVann);
  else if (vinnare !== -1 && svar) smaka(p, 'v:' + k.vapen, -STRID.tyckeForlust);
  if (k.ifatt) p.reservAlltid = true; // ifattsprungen utan reserv: tar alltid med en sedan (steg 3.7.7)
  if (k.vada) { // vådaträffen: skytten minns det, och de som såg det tycker hen är en klåpare
    const offer = st.kampar.find(o => o.sida === k.sida && o !== k && st.logg.some(r => r.h === 'vada' && r.a === k.id && r.b === o.id));
    const q = offer && person(offer);
    if (q) { tanke(p, 'vadaskott', s.now, { namn: q.name, v: -SLAGSMAL.forlora, tid: SLAGSMAL.tankeTim * HOUR }); handelse(s, p, 'vadaskott', q); }
  }
  if (!lek && (k.lage === 'flykt' || k.lage === 'borta' || st.logg.some(r => r.h === 'avstar' && r.a === k.id)) && mot[0]) handelse(s, p, 'backade', mot[0]); // steg 3.7.9
  // bärsärkagången (steg 15.6.6, syner.ts): den som slogs med ett rusmedel i sig, och träffade, gick bärsärkagång, och de som såg det får intrycket bärsärk
  if (!lek && k.dov !== undefined && k.traffar > 0 && mot[0]) { handelse(s, p, 'barsarkagang', mot[0]); count(s, 'barsarkagang'); for (const q of vittnen(s, p, mot[0])) upplev(s, q, 'sagBarsark', p.name); } // barnen som såg det formas (steg 16.1.133)
  // bärsärken (steg 15.3.16): den som träffade någon som redan låg eller flydde, utan att striden gällde livet, slogs vidare när
  // motståndaren gett upp. De som såg det får intrycket bärsärk
  if (!lek && !avsiktAv(st, k).nere) {
    const nere = new Set<number>();
    for (const r of st.logg) if ((r.h === 'traff' || r.h === 'hugg') && r.a === k.id && r.b !== undefined && !nere.has(r.b)) {
      const o = st.kampar.find(x => x.id === r.b);
      if (o && o.sida !== k.sida && o.fallT !== undefined && r.t > o.fallT) nere.add(o.id);
    }
    for (const id of nere) { const q = person(st.kampar.find(x => x.id === id)!); if (q) handelse(s, p, 'slogNere', q); }
  }
  for (const q of mot) { const r = getRel(s, p, q); r.op = Math.max(-100, Math.min(100, r.op + (lek ? SLAGSMAL.lekOp : -SLAGSMAL.op / 2))); } // båda hållen: op/2 var
  for (const q of mot) if (p.id < q.id) minnsRel(s, p, q, lek ? 'lek' : 'slag'); // det relationen minns, en gång per par (steg 3.9.6)
  if (!lek) for (const q of vanner) if (p.id < q.id) minnsRel(s, p, q, 'sida');
  if (!lek && vinnare !== -1 && mot[0]) tanke(p, k.sida === vinnare ? 'vannSlagsmal' : 'forloradeSlagsmal', s.now, { namn: mot[0].name, v: k.sida === vinnare ? SLAGSMAL.vann : -SLAGSMAL.forlora, tid: SLAGSMAL.tankeTim * HOUR });
}

import { rusFara, rusSmid, rusTraff } from './rus';
import { rusDov, rusMod } from './syner';
import { kvOf } from './kvalitet';
import { kn, learnK, useK } from './kunskap';
import { tanke } from './tankar';
gastVapenKrok.kast = v => (VAPEN as Record<string, { kast?: { reserv?: true } }>)[v]?.kast;
gastVapenKrok.ar = k => k in VAPEN;
