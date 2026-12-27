import { allaBarn, upplev } from './uppvaxt';
import { personHand } from './personlogg';
import { TROSKEL } from './forradsmal';
import { BERATT, delade, fyll, kronikaBer, larFalt, loggBer, personFalt } from './berattelser';
import { kronika } from './historik';
import { ALDER, BEDRIFT, ageOf, alive, byId, count, forstaGang, living, log, minnasFor, stat, paKartan } from './folk';
import { rnd } from './slump';
import { tingNas, amountOf, iHelaForradet } from './lager';
import { getable, getable1, getableHar, takeMaterial } from './behov';
import { SAKER, isTool, type SakDef } from './saker';
import { STATIONER, TILLBEHOR, framFri, garFortareVidStation, isKlar, stationerOf, vidStation } from './stationer';
import { DORRAR, KLINA, MATERIAL } from './byggnad';
import { RECEPT, type ReceptRad } from './recept';
import { tingOf } from './agande';
import { materialSak } from './klader';
import { Act, HOUR, HOUR_S, MIN, Person, Skill, State, Task, inMap } from './typer';
import { balans } from './balans';
import { naraByn } from './fynd';
import { GRODOR, froAttSa } from './odling';
import { nyttVarubruk } from './varubruk';
import { ACTS, forsokVad, type ActDef } from './handlingar';
import type { SamtalDef } from './samtal';
import { lartUt } from './relationer';
import { rivalFlit } from './ekonomi';
import { gudHandelse } from './religion';
import { notis } from './notiser';
import { TEKNAMN, gora, goraUtan, lista, och } from './ord';
import { handelse } from './rykten';
import { tanke } from './tankar';
import { vinKrok } from './ratter';

// ---------- teknik ----------
// Ingen föds med kunskapen om hur man gör en yxa. Den som arbetar med något kommer så småningom på hur det kan göras
// bättre: ju nyfiknare, desto oftare funderar hen på det, och ju intelligentare, desto fortare går det. Det som kommits
// på kan var och en bara själv, tills hen lärt någon annan i samtal. Dör den som kan något utan att ha lärt ut det är
// kunskapen borta.
//
// Ur den långa kodkartan (steg 16.1.47):
// Varje rad har en nivå (`niva`: 1 utan krav, annars ett mer än det högsta den kräver), och `TEKTAL.nivaDygn` är målet i
// dygn från att tekniken blivit öppen; `tid` mäts fram mot det med `npm run teknik`, som läser byns statistik `tekTim_`
// (timmarna medan tekniken är öppen, steg 2.12.9). Den kommer man inte på i det vanliga arbetet (`thinkWhileWorking`
// hoppar över den), bara i handlingen `forsok` (handlingar.ts): `forsokVal(s, p)` (från craft i val.ts, med chansen
// `TEKTAL.forsokChans` när ingen fara går före) väljer den teknik hen kommit längst mot som hen kan kraven till, har
// materialet till och är skicklig nog för (`TEKTAL.forsokSkill`), och platsen vid stationen; `forsokSteg` (MEDAN i
// steg.ts) för hen framåt som `framat`, och `forsokKlar` (KLAR) tar en hel sak av receptets material (`recept`, inte
// verktygen). Räknas som `forsok`, `forsok_<id>` och `forsokTim`. Det episka ögonblicket (steg 4.2.1.3): fältet `episk`
// i raden (med {namn} och {hen}) skrivs i krönikan med slaget `episk` när den första i byn kommer på tekniken (`learn`),
// i stället för mallen `k_uppfann`. Mästaren (steg 4.2.2.3–4.2.2.4): handlingen `forsok` har yrket `Mästare` (YRKEN i
// seder.ts), som växer fram ur vanorna. Teknikträdet (steg 4.2.2.2, flikar/teknik.ts) visar bara det som saknar krav
// eller där någon levande kan ett krav eller kommit en bit på väg; resten räknas som "+N okända". Spridningen efter nivå
// (steg 4.2.3): `teach` (samtal) lär bara ut upp till `TEKTAL.larNiva`; `arbetaBredvid` (efter thinkWhileWorking i
// steg.ts) ger nivå 3 till den som arbetar med samma sak nära någon som kan (`bredvidAvst`, `bredvidTim`), och nivå 4–5
// bara till lärlingen (`p.lar = { av, tek }`) i hens arbete med det tekniken hör till medan mästaren lever
// (`larlingTim`). `kunskapDod` (die i liv.ts) gör lärlingens framsteg till ett halvminne (`p.halvminne`) och skriver i
// krönikan (slaget `forlust`) det som ingen annan kan och ingen handbok i byn rymmer. Teknikträdet visar en röd siffra och en varning när bara en kan
// något. Scenarierna i src/test/scenarier/mastare.ts: `forsok`, `forsoklust`, `episk`, `doltrad`, `mastartitel`,
// `nivaprat`, `bredvid`, `larling`, `forlust`
// antal (steg 16.2.10): när byns statistik stat vuxit med antal medan tekniken är öppen kommer en medelmåttig på den; text är det
// byn gjort, med {n} för antalet
export type Upptack = { slag: 'tid'; omr?: Act[] } | { slag: 'tillfalle'; nar: string; av?: readonly string[]; nu?: (s: State) => boolean } /* av = sakerna tillfället väntar på, nu = det andra som måste ha hänt (steg 16.3.459) */ | { slag: 'antal'; stat: string; antal: number; text: string };
export interface Tek {
  id: string; namn: string; text: string; effekt: string;
  omr: Act[]; // arbete där man kommer på den
  krav: string[]; // teknik man måste kunna först
  niva: number; // 1 för grundnivån (inga krav), annars ett mer än det högsta den kräver (steg 2.12.9)
  // arbetstimmar för en person med medelmåttig nyfikenhet och intelligens. Mätt med npm run teknik, så att en by som gör
  // arbetet som vanligt kommer på tekniken inom TEKTAL.nivaDygn för nivån, räknat från när den blev öppen
  tid: number;
  // ju mer byn har gjort av något (statistiken stat), desto fortare kommer man på det: tiden delas med 1 + stat / per, högst
  // TEKTAL.okarMax gånger fortare (odlingen, steg 2.10.2)
  okar?: { stat: string; per: number };
  // sätten att komma på den (steg 16.2.9, Teknikernas passiva sätt): tid i ett arbete (arbetstimmarna i handlingarna omr, annars
  // radens omr; radens tid och okar gäller) eller ett tillfälle (systemet som har det anropar tankePa; odlingen kommer man bara
  // på när man plockar vilda frön, steg 2.10.11; texten visas i teknikträdet). Tom: bara genom försöket
  upptack: Upptack[];
  utan?: string; // skälet när en teknik på nivå 4 och uppåt inte har något sätt utom försöket
  // försöksplatsen (steg 4.2.1.1): nivå 4–5 kommer man bara på genom att pröva sig fram vid en station som redan finns
  // tidigare i kedjan (stationernas sorter i STATIONER; tom lista = elden). Den som prövar kan kraven och är skicklig i
  // färdigheten skill. Varje försök tar en hel sak av materialet och ger ingenting
  forsok?: { vid: string[]; skill: Skill; vad: string };
  skill?: Skill; // färdigheten tekniken hör till, när den inte har en försöksplats som säger det (lärlingen övar den)
  haft?: readonly string[]; // stängd tills byn har haft de här sakerna, varifrån de än kom: gjorda, köpta eller fått (steg 12.1.4, haftSteg)
  // vad: det den som prövar sig fram försöker komma på, efter "Försöker komma på" (steg 9.2.106)
  // det episka ögonblicket (steg 4.2.1.3): raden i krönikan när den första i byn kommer på den, med {namn} och {hen}. Den slutar
  // när försöket lyckades: det första riktiga exemplaret får sin egen rad när det görs (forsta, steg 16.3.471)
  episk?: string;
  // vad tekniken betyder för en by i världen (steg 11.3.1, rad.ts): andelen mer bärkraft, förvaring, styrka och rikedom
  rad?: Partial<Record<'barkraft' | 'forvaring' | 'styrka' | 'rikedom' | 'varme', number>>; // varme: skyddet mot kylan i istiden (steg 15.1.77)
}
// trädet på bredden (steg 2.12.7, Björn efter v115): grillen efter slaktbänken, torkställningen efter grillen, hyllor och
// kistor efter bordet, metspöet efter träspjutet, skinndörren och skinnfällen efter skinnkläderna
export const TEKNIK: Tek[] = [
  { id: 'korg', rad: {forvaring:0.1,barkraft:0.05}, namn: 'Korg', text: 'En korg flätad av hö.', effekt: 'Man bär hem mer från varje tur och spiller mindre bär.',
    omr: ['samla', 'hantverk'], krav: ['flatarbank'], niva: 3, tid: 8, upptack: [{ slag: 'tid' }] }, // korgen flätas bara vid slöjdbänken
  { id: 'yxa', rad: {rikedom:0.2}, namn: 'Flintyxa', text: 'En vass flintsten bunden vid en pinne.', effekt: 'Med yxa kan man fälla träd och hugga trä.',
    omr: ['samla', 'ved', 'hantverk'], krav: [], niva: 1, tid: 5, upptack: [{ slag: 'tid' }] },
  { id: 'fiskespjut', rad: {barkraft:0.1,styrka:0.05}, namn: 'Träspjut', text: 'En pinne som täljts spetsig med en flintsten eller en yxa.', effekt: 'Fiskespjutet ger mycket mer fisk än händerna och hjälper på jakten, men det slits fort.',
    omr: ['fiske', 'ved'], krav: [], niva: 1, tid: 1, upptack: [{ slag: 'tid' }] },
  { id: 'rep', namn: 'Rep', text: 'Växtfibrer som tvinnas till rep på kvällen vid elden. Senor från slaktat vilt blir också rep.', effekt: 'Rep behövs till många redskap, kläder och byggen.',
    omr: ['hantverk', 'samla'], krav: [], niva: 1, tid: 4, upptack: [{ slag: 'tid' }] },
  { id: 'flintspjut', rad: {barkraft:0.1,styrka:0.15}, namn: 'Flintspjut', text: 'En flintspets som surras fast med rep vid en pinne.', effekt: 'Håller fyra gånger så länge som ett träspjut.',
    omr: ['fiske', 'jakt', 'hantverk'], krav: ['fiskespjut', 'rep'], niva: 2, tid: 16, upptack: [{ slag: 'tid' }] },
  { id: 'stenhuggarplats', namn: 'Stenhuggarplats', text: 'En plats där stenen huggs till.', effekt: 'Vid stenhuggarplatsen görs huggen sten.', omr: ['hantverk'], krav: ['yxa'], niva: 2, tid: 2, upptack: [{ slag: 'tid' }] },
  { id: 'klyvplats', namn: 'Klyvplats', text: 'En plats där virket klyvs till plankor.', effekt: 'På klyvplatsen görs plankor.', omr: ['hantverk', 'bygga'], krav: ['yxa'], niva: 2, tid: 4, upptack: [{ slag: 'tid' }] },
  { id: 'lakesalva', namn: 'Läkesalva', text: 'Rölleka och talg som kokas till en salva i örtköket.', effekt: 'Salvan på såret skyddar mot infektion, dämpar en som börjat och hjälper brännskador att läka.', omr: ['hantverk'], krav: ['orte', 'ortkok'], niva: 5, tid: 8, upptack: [{ slag: 'tid', omr: ['koka_te', 'varda', 'samla'] }], forsok: { vid: ['ortkok'], skill: 'hantverk', vad: 'hur rölleka och talg blir en läkesalva' }, episk: '{namn} kokade rölleka och talg om och om igen, tills det blev en salva som inte skar sig.' }, // steg 9.5.10
  { id: 'orte', namn: 'Örtte', text: 'Rölleka som kokas i vatten i en liten lerkruka vid elden.', effekt: 'Teet släcker törst, värmer den som fryser och hjälper den sjuke att stå emot.', omr: ['hantverk'], krav: ['kruka'], niva: 4, tid: 6, upptack: [{ slag: 'antal', stat: 'samlat_rolleka', antal: 15, text: 'plockat {n} rölleka' }], forsok: { vid: ['ortkok', 'flatarbank'], skill: 'hantverk', vad: 'hur man kokar ett te av rölleka' }, episk: '{namn} kokade rölleka för länge och för kort, tills teet smakade som det skulle.' }, // steg 9.5.8
  { id: 'slade', namn: 'Släde', text: 'Två medar av virke under ett flak, bundna med rep, som dras över marken.', effekt: 'Byn gör kälkar och slädar och drar det tunga hem på dem: virket tre i taget, och på snö tre gånger så fort som att bära.', omr: ['hantverk'], krav: ['snickarbank', 'rep'], niva: 4, tid: 6, upptack: [{ slag: 'antal', stat: 'virkeBuret', antal: 40, text: 'burit hem {n} virken' }], forsok: { vid: ['snickarbank'], skill: 'hantverk', vad: 'hur man drar tunga saker' }, episk: '{namn} drog flaket över marken, och det fastnade överallt. Men med två medar under gled det lätt.' }, // steg 10.10.2: upptäcks av den som ofta bär virke
  { id: 'ridning', namn: 'Ridning', text: 'En sadel av skinn med remmar av rep på hästens rygg, och någon som vågar sitta upp.', effekt: 'Den som reser ut från byn med häst och ridsadel rider, en och en halv gång så fort som att gå, men ingen rider inne i byn.', omr: ['mata', 'valla', 'bara'], krav: ['slade'], niva: 5, tid: 6, upptack: [{ slag: 'antal', stat: 'korningarHast', antal: 9, text: 'kört med häst {n} gånger' }], forsok: { vid: ['flatarbank'], skill: 'hantverk', vad: 'hur man sitter kvar på en häst' }, episk: '{namn} föll av hästen gång på gång. Men till sist satt {hen} kvar i sadeln.' }, // steg 11.11.4: öppnas efter tio körningar med häst
  { id: 'vagn', namn: 'Vagn', text: 'Ett flak av virke på två hjul, med skaklar för ett dragdjur.', effekt: 'Oxen eller hästen drar dubbelt så mycket på vagnen som på släden, fort på vägar och stigar men långsamt i terrängen och nästan inte alls i snö.', omr: ['hantverk'], krav: ['slade'], niva: 5, tid: 6, upptack: [{ slag: 'antal', stat: 'fordonTur', antal: 15, text: 'dragit hem en kälke eller släde {n} gånger' }], forsok: { vid: ['snickarbank'], skill: 'hantverk', vad: 'hur ett hjul rullar' }, episk: '{namn} täljde om hjulen gång på gång, tills de rullade rakt under flaket.' }, // steg 11.11.2
  { id: 'plog', namn: 'Plog', text: 'En årder av virke med ett rep till ett dragdjur, som rispar upp jorden på fältet.', effekt: 'Oxen eller hästen drar plogen över fältet, och jorden går upp många gånger fortare än med spaden.', omr: ['hantverk', 'odla'], krav: ['slade', 'odling'], niva: 5, tid: 6, upptack: [{ slag: 'antal', stat: 'dragdjurTur', antal: 8, text: 'låtit ett dragdjur dra hem {n} gånger' }], forsok: { vid: ['snickarbank'], skill: 'hantverk', vad: 'hur ett djur kan dra upp jorden' }, episk: '{namn} prövade vinkel efter vinkel, tills träet skar en rak fåra i jorden.' }, // steg 13.7.2
  { id: 'bagborr', namn: 'Bågborr', text: 'En båge av gren och rep som snurrar en pinne mot en träskiva tills det glöder.', effekt: 'Elden tänds på ett par försök i stället för många med flintan, och byn behöver ingen flinta så länge borren håller.', omr: ['hantverk'], krav: ['snickarbank', 'rep'], niva: 4, tid: 2, upptack: [{ slag: 'tid', omr: ['tanda', 'koka_vatten', 'smalta'] }], forsok: { vid: ['snickarbank'], skill: 'hantverk', vad: 'hur man gör eld med en båge' }, episk: '{namn} snurrade en pinne med en båge tills det rök ur skivan, och till sist föll en glöd ut.' }, // steg 10.6.13
  { id: 'protes', namn: 'Proteser', text: 'Kryckor, träben och krokar som täljs vid snickarbänken.', effekt: 'Den som förlorat ett ben går igen, och den som förlorat en hand får tillbaka en del av greppet.', omr: ['hantverk'], krav: ['snickarbank'], niva: 4, tid: 6, upptack: [{ slag: 'antal', stat: 'delar förlorade', antal: 1, text: 'sett någon mista en arm, ett ben eller en hand' }], forsok: { vid: ['snickarbank'], skill: 'hantverk', vad: 'hur man täljer ett träben' }, episk: 'Träbenet vek sig i remmarna gång på gång. Men {namn} täljde om det, tills det bar en vuxens tyngd.' }, // steg 9.5.11
  { id: 'naverask', rad: {forvaring:0.1}, namn: 'Näverask', text: 'En liten ask av näver som viks och sys ihop med rep.', effekt: 'I asken håller sig salvan och benlimmet.', omr: ['hantverk'], krav: ['rep'], niva: 2, tid: 2, upptack: [{ slag: 'tid' }] }, // steg 9.4.13
  { id: 'snickarbank', rad: {rikedom:0.15}, namn: 'Snickarbänk', text: 'En stadig bänk av virke och plankor där trä sågas, borras och täljs.', effekt: 'Vid snickarbänken görs träsakerna fortare och bättre, och där görs bågen, lyran, skölden, kryckan och träbenet.', omr: ['hantverk'], krav: ['klyvplats'], niva: 3, tid: 3, upptack: [{ slag: 'tid' }] }, // steg 9.4.4
  { id: 'harden', namn: 'Härd', text: 'En fyrkant av huggna stenar på golvet, med ett rökhål i taket.', effekt: 'Härden värmer hela huset och drar mindre ved än lägerelden.', omr: ['bygga'], krav: ['stenhuggarplats', 'timmervagg'], niva: 3, tid: 6, upptack: [{ slag: 'tid' }] },
  { id: 'fargning', namn: 'Färgning', text: 'Ett plagg av lin eller ylle som badas med växter och vatten i en lerkruka vid örtköket.', effekt: 'Färgade kläder ger anseende, och var och en kan bära den färg som passar en själv. Rölleka ger gult, måra eller krapp rött, näver brunt, näver och myrmalm svart, vejde blått och bär lila; blått över gult blir grönt. Växterna och talg blir också målarfärg till väggarna.', omr: ['hantverk'], krav: ['ortkok', 'vavstol'], niva: 5, tid: 8, upptack: [{ slag: 'tid', omr: ['vava', 'vava_ull'] }], forsok: { vid: ['ortkok'], skill: 'hantverk', vad: 'hur växter färgar tyg' }, episk: '{namn} kokade växt efter växt, tills färgen satt kvar i tyget.' }, // steg 13.3.2 (farg.ts)
  { id: 'ortkok', namn: 'Örtkök', text: 'En liten eld där man kokar och blandar örter, talg och annat.', effekt: 'Vid örtköket görs salva, tjära, benlim, tvål, brännolja och rökelse.', omr: ['hantverk'], krav: ['flatarbank'], niva: 3, tid: 3, upptack: [{ slag: 'tid' }] },
  { id: 'leksak', namn: 'Leksak', text: 'En träfigur, en boll av skinn eller en docka av halm.', effekt: 'Ett barn som har en leksak får färre utbrott.', omr: ['hantverk'], krav: ['kniv'], niva: 2, tid: 2, upptack: [{ slag: 'tid' }] },
  { id: 'snara', rad: {barkraft:0.1}, namn: 'Snara', text: 'En böjd gren, ett rep och en spärr av ben.', effekt: 'Snaran fångar harar och fåglar medan ingen är där.', omr: ['jakt'], krav: ['rep'], niva: 2, tid: 2, upptack: [{ slag: 'tid' }], episk: '{namn} knöt öglan om och om igen, tills den drogs åt av sig själv.' },
  { id: 'grop', rad: {barkraft:0.1}, namn: 'Fångstgrop', text: 'En täckt grop där större vilt faller ner.', effekt: 'Gropen fångar de stora djur som går där, medan ingen är där.', omr: ['jakt'], krav: ['fangstbank', 'benspade'], niva: 4, tid: 6, upptack: [{ slag: 'antal', stat: 'radjurFangst', antal: 2, text: 'fällt {n} rådjur' }], forsok: { vid: ['fangstbank'], skill: 'jakt', vad: 'hur man gräver en fångstgrop' }, episk: '{namn} grävde och täckte över, tills gropen inte syntes förrän marken gav vika.' },
  { id: 'bikupa', rad: {barkraft:0.05}, namn: 'Bikupa', text: 'En kupa flätad av hö runt några grenar, med ett litet hål där bina flyger ut och in.', effekt: 'Byn sätter kupor i utkanten där det blommar mest, och en svärm kan flytta in.', omr: ['hantverk'], krav: ['korg'], niva: 4, tid: 8, upptack: [{ slag: 'antal', stat: 'honungVild', antal: 6, text: 'tagit {n} honung ur vilda bon' }], forsok: { vid: ['flatarbank'], skill: 'hantverk', vad: 'hur man flätar en kupa som bin vill bo i' }, episk: '{namn} flätade ring på ring av hö, tills kupan blev tät och höll formen.' }, // steg 10.10.16: när byn tagit 3 honungskakor ur vildbon
  { id: 'bur', namn: 'Bur', text: 'En bur av grenar, bunden med rep, med en lucka som faller igen.', effekt: 'Buren fångar vildsvinens kultingar levande, och de blir byns grisar.', omr: ['jakt'], krav: ['fangstbank', 'snara'], niva: 4, tid: 6, upptack: [{ slag: 'antal', stat: 'vildsvinFangst', antal: 1, text: 'fällt {n} vildsvin' }], forsok: { vid: ['fangstbank'], skill: 'jakt', vad: 'hur man bygger en bur som fångar levande' }, episk: '{namn} band om buren gång på gång, tills luckan föll igen av sig själv.' },
  { id: 'garvning', rad: {rikedom:0.1}, namn: 'Garvning', text: 'Skinnet hängs upp, skrapas och mjukas upp med talg.', effekt: 'Vid ställningen blir skinn och talg till läder.', omr: ['jakt', 'hantverk'], krav: ['kniv', 'skinnklader'], niva: 3, tid: 6, upptack: [{ slag: 'tid' }], episk: '{namn} kom på hur skinnet blir till läder.' },
  { id: 'bok', namn: 'Böcker', text: 'Bladen binds mellan två plankor och fylls del för del.', effekt: 'Vid snickarbänken blir åtta blad pergament och två plankor en bok, där det man vet står kvar, också hur en konst görs.', omr: ['hantverk'], krav: ['pergament', 'snickarbank', 'ortkok'], niva: 5, tid: 3, upptack: [{ slag: 'tid', omr: ['skriva', 'gora_pergament'] }], forsok: { vid: ['snickarbank'], skill: 'hantverk', vad: 'hur bladen binds till en bok' }, episk: '{namn} band ihop bladen på det ena sättet efter det andra, tills ryggen höll när {hen} bläddrade.' }, // steg 10.6.6; tid i att skriva och göra pergament (16.3.315)
  { id: 'skrivpulpet', namn: 'Skrivpulpet', text: 'En lutande skiva av plankor att skriva vid, med en pall framför.', effekt: 'Vid pulpeten skrivs ett blad eller en del i en bok fortare och bättre än för hand vid elden.', omr: ['hantverk'], krav: ['pergament', 'snickarbank'], niva: 5, tid: 3, upptack: [{ slag: 'tid', omr: ['skriva', 'gora_pergament'] }], forsok: { vid: ['snickarbank'], skill: 'hantverk', vad: 'hur en skrivpulpet fogas' }, episk: '{namn} fogade skivan om och om igen, tills den lutade lagom att skriva mot.' }, // steg 10.6.11; tid i att skriva och göra pergament (16.3.315)
  { id: 'pergament', namn: 'Pergament och bläck', text: 'Skinnet skrapas tunt och spänns; sot av kol gnids med vatten.', effekt: 'Vid garvningsställningen blir ett skinn till fyra blad pergament, och kol och vatten blir bläck i en liten lerkruka.', omr: ['hantverk'], krav: ['garvning', 'stenhuggarplats'], niva: 4, tid: 6, upptack: [{ slag: 'tid', omr: ['garva', 'slakta'] }], forsok: { vid: ['garvning'], skill: 'hantverk', vad: 'hur skinn blir till pergament' }, episk: '{namn} kom på hur skinnet blir till blad att skriva på.' }, // steg 10.6.4
  { id: 'bryggkar', namn: 'Vin', text: 'Krossade bär med vatten som får stå och jäsa i ett kar, tills det blivit vin.', effekt: 'Byn bygger ett bryggkar och gör vin, som står i stora lerkrukor och blir bättre med tiden.', omr: ['koka_mat', 'grilla'], krav: ['kruka'], niva: 4, tid: 6, upptack: [{ slag: 'tid', omr: ['krossa_saft', 'samla'] }], forsok: { vid: ['grill'], skill: 'matlagning', vad: 'hur bär blir vin' }, episk: 'Bären i krukan hade börjat bubbla. {namn} smakade och förstod att det blivit något nytt.' }, // steg 9.6.12
  { id: 'ol', namn: 'Öl', text: 'Korn som blöts, gror och torkas till malt, och jäser med vatten och rölleka i bryggkaret.', effekt: 'Byn gör öl, som står i stora lerkrukor.', omr: ['brygga'], krav: ['bryggkar', 'sadesodling'], niva: 5, tid: 1000, upptack: [{ slag: 'tillfalle', nar: 'När byn har korn och har gjort vin', av: ['korn'], nu: s => vinKrok.nog(s, 'olVin') }], episk: 'Kornet hade grott, torkat och jäst. {namn} smakade och förstod att det blivit öl.' }, // steg 9.6.13
  { id: 'sprit', namn: 'Sprit', text: 'Vin eller öl som kokas i en panna med lock, så att det starka stiger upp och samlas i röret.', effekt: 'Byn bygger en brännpanna på bryggkaret och bränner sprit av vin och öl, den starkaste drycken.', omr: ['brygga'], krav: ['ol'], niva: 6, tid: 12, upptack: [{ slag: 'antal', stat: 'brygt_ol', antal: 12, text: 'bryggt öl {n} gånger' }], forsok: { vid: ['bryggkar'], skill: 'matlagning', vad: 'hur vinet blir starkare' }, episk: 'Det droppade ur röret, klart som vatten. {namn} smakade och kände det bränna.' }, // steg 10.7.26
  { id: 'mjod', namn: 'Mjöd', text: 'Honungskakor som löses i vatten och får jäsa i bryggkaret, tills det blivit mjöd.', effekt: 'Byn gör mjöd av honung, som står i stora lerkrukor och håller länge.', omr: ['brygga'], krav: ['bryggkar'], niva: 5, tid: 1000, upptack: [{ slag: 'tillfalle', nar: 'När byn har honung och har gjort vin två gånger', av: ['honung'], nu: s => vinKrok.nog(s, 'mjodVin') }], episk: 'Honungen hade jäst i karet. {namn} smakade och förstod att det blivit mjöd.' }, // steg 10.7.25
  { id: 'sadesodling', rad: {barkraft:0.3}, namn: 'Sädesodling', text: 'Korn från handlarna som sås på fältet, och en del av skörden sparas till nästa sådd.', effekt: 'Byn kan odla korn.', omr: ['odla'], krav: ['odling'], niva: 2, tid: 1000, upptack: [{ slag: 'tillfalle', nar: 'När byn får sitt första korn av handlarna', av: ['korn'] }] }, // steg 9.6.11
  { id: 'lin', namn: 'Lin', text: 'Linfrön som sås på fälten, och skörden rötas innan den kan spinnas.', effekt: 'Byn kan odla lin.', omr: ['odla'], krav: ['odling'], niva: 2, tid: 6, upptack: [{ slag: 'tid', omr: ['odla', 'samla'] }] },
  { id: 'slanda', namn: 'Slända', text: 'En pinne med en tyngd som snurrar linet till tråd.', effekt: 'Med sländan spinner man lintråd var som helst.', omr: ['hantverk'], krav: ['lin'], niva: 3, tid: 6, upptack: [{ slag: 'tid' }] },
  { id: 'vavstol', rad: {rikedom:0.15,varme:0.1}, namn: 'Vävstol', text: 'En ram med vävtyngder av sten.', effekt: 'Vid vävstolen vävs tråden till lintyg.', omr: ['hantverk'], krav: ['slanda'], niva: 4, tid: 6, upptack: [{ slag: 'tid', omr: ['spinna', 'spinna_ull'] }], forsok: { vid: ['flatarbank'], skill: 'hantverk', vad: 'hur man väver tyg' }, episk: '{namn} band ihop en ram med tyngder av sten och trasslade in sig i trådarna. Men till sist blev de ett tyg.' },
  { id: 'fangstbank', namn: 'Fångstbänk', text: 'En bänk för fällor och burar.', effekt: 'Byn kan bygga en fångstbänk, där mjärdar och fällor görs.',
    omr: ['fiske', 'jakt'], krav: ['flatarbank', 'rep'], niva: 3, tid: 6, upptack: [{ slag: 'tid' }] },
  { id: 'mjarde', rad: {barkraft:0.1}, namn: 'Mjärde', text: 'En flätad korg som fisken simmar in i men inte ut ur.', effekt: 'Mjärden sätts ut i vattnet och fångar fisk medan ingen är där.',
    omr: ['fiske'], krav: ['fangstbank'], niva: 4, tid: 10, upptack: [{ slag: 'tid', omr: ['fiske', 'jakt'] }], forsok: { vid: ['fangstbank'], skill: 'fiske', vad: 'hur man flätar en mjärde' }, episk: '{namn} flätade om ingången gång på gång, tills öppningen släppte in men inte ut.' },
  { id: 'stockvag', namn: 'Stockväg', text: 'Stockar som läggs tätt tvärs över färdriktningen, som kavelbroarna över blöt mark.', effekt: 'Byn kan lägga en väg av virke på gångstråken. Den går inte fortare för folk, men vagnar kan gå på den.',
    omr: ['bygga'], krav: ['timmervagg'], niva: 3, tid: 6, upptack: [{ slag: 'tid' }] },
  { id: 'byggsten', rad: {rikedom:0.2}, namn: 'Byggsten', text: 'Sten som bryts ur berget med kilar och huggs till i block, så tunga att de bara går att köra på en kälke eller släde.', effekt: 'Byn kan bryta byggsten vid berget och bygga vägar och väggar av sten.',
    omr: ['hugga_sten', 'bygga'], krav: ['stenhuggarplats', 'stockvag'], niva: 4, tid: 6, upptack: [{ slag: 'tid', omr: ['hugga_sten', 'bygga'] }], forsok: { vid: ['stenhuggarplats'], skill: 'hantverk', vad: 'hur man bryter block ur berget med kilar' }, episk: '{namn} slog kil efter kil i berget, tills ett block lossnade i ett enda stycke.' }, // steg 10.10.5 (byggsten.ts)
  { id: 'brygga', namn: 'Brygga', text: 'Stockar på pålar ut i vattnet, där man kan stå och nå längre ut.', effekt: 'Byn kan bygga en brygga. Därifrån når man fisken längre ut, och vattnet är rent.',
    omr: ['bygga', 'fiske'], krav: ['stockvag'], niva: 4, tid: 10, upptack: [{ slag: 'tid', omr: ['fiske', 'bygga'] }], forsok: { vid: ['flatarbank'], skill: 'hantverk', vad: 'hur man bygger en brygga' }, episk: '{namn} slog ner pålar som lutade och sjönk. Men till sist låg en stock stadigt ovanför vattnet.' },
  { id: 'nat', rad: {barkraft:0.15}, namn: 'Nät', text: 'Lintråd knuten i maskor till ett nät, med stenar som sänken, som läggs ut från stranden.', effekt: 'Fisken fastnar i nätet: fiskaren får mer, och braxen och sik nästan bara så.', omr: ['fiske'], krav: ['slanda', 'metspo', 'flatarbank'], niva: 4, tid: 10, upptack: [{ slag: 'antal', stat: 'metFisk', antal: 80, text: 'fått {n} fiskar på metspö' }], forsok: { vid: ['flatarbank'], skill: 'hantverk', vad: 'hur man knyter ett nät' }, episk: 'Maska för maska knöt {namn} lintråden, tills knutarna slutade glida.' }, // steg 9.6.16
  { id: 'metspo', rad: {barkraft:0.1}, namn: 'Metspö', text: 'Ett spö med ett rep och en krok av ben från slaktat vilt. Mask grävs fram och sätts på kroken.', effekt: 'Fisken nappar oftare och sitter kvar bättre än på spjutet.',
    omr: ['fiske'], krav: ['rep', 'fiskespjut'], niva: 2, tid: 4, upptack: [{ slag: 'tid', omr: ['fiske', 'strand'] }] },
  { id: 'kniv', rad: {styrka:0.05,rikedom:0.1}, namn: 'Flintkniv', text: 'En vass flintskärva med ett skaft av trä.', effekt: 'Med kniv slaktas vilt till mer kött, ben, skinn och senor.',
    omr: ['jakt', 'slakta', 'hantverk'], krav: [], niva: 1, tid: 1, upptack: [{ slag: 'tid' }] },
  { id: 'timmervagg', rad: {rikedom:0.3,varme:0.35}, namn: 'Timmerhus', text: 'Stockar som huggs till och läggs på varandra till en vägg, och trä som läggs som golv.', effekt: 'Byn kan bygga hus att sova i, med väggar och golv av trä.',
    omr: ['ved', 'falla', 'hugga', 'hantverk'], krav: ['yxa'], niva: 2, tid: 2, upptack: [{ slag: 'tid' }] },
  { id: 'lerklining', rad: {varme:0.05}, namn: 'Lerklining', text: 'Lera som kletas på insidan av timmerväggen och fyller springorna.', effekt: 'Den klinade väggen håller värmen bättre och tar inte eld lika lätt inifrån.',
    omr: ['lera', 'bygga'], krav: ['timmervagg'], niva: 3, tid: 6, upptack: [{ slag: 'tid' }] }, // steg 16.3.11
  // stationerna och möblerna är tekniker som byn måste komma på innan de kan byggas (steg 2.2.11); tekniken har samma id
  // som stationen i STATIONER (stationer.ts) och receptet är stationens material
  { id: 'slaktbank', namn: 'Slaktbänk', text: 'En kluven stock på ben, där viltet slaktas och fisken rensas.', effekt: 'Viltet slaktas och fisken rensas bara vid slaktbänken, och en kniv ligger kvar vid den.',
    omr: ['jakt', 'hantverk'], krav: ['kniv'], niva: 2, tid: 5, upptack: [{ slag: 'tid' }] },
  { id: 'flatarbank', namn: 'Slöjdbänk', text: 'Två plankor på ben, med två stolpar och ett rep spänt emellan.', effekt: 'Vid bänken tvinnas rep dubbelt så fort, enkla redskap görs lite fortare, och korgar flätas bara där.',
    omr: ['hantverk'], krav: ['rep'], niva: 2, tid: 1, upptack: [{ slag: 'tid' }] },
  { id: 'halmbadd', rad: {varme:0.1}, namn: 'Halmbädd', text: 'Hö som bäddas på en ram av grenar på golvet i huset.', effekt: 'Den som sover i en halmbädd vilar upp sig fortare.',
    omr: ['hantverk', 'bygga'], krav: ['timmervagg'], niva: 3, tid: 4, upptack: [{ slag: 'tid' }] },
  // borden (steg 2.2.15): en teknik för alla tre storlekarna, med samma id som det minsta (bord i STATIONER)
  { id: 'bord', namn: 'Bord', text: 'Kluvna stockar på ben, med stubbar att sitta på runt omkring.', effekt: 'Vid bordet äter man tillsammans, blir glad av det och samtalar.',
    omr: ['hantverk', 'bygga'], krav: ['timmervagg', 'klyvplats'], niva: 3, tid: 4, upptack: [{ slag: 'tid' }] },
  // förvaringen (steg 2.3.6): en teknik för hyllan, kistan och redskapsstället, med samma id som hyllan
  { id: 'hylla', rad: {forvaring:0.25}, namn: 'Hyllor och kistor', text: 'Hyllor och ställ av trä och rep i förrådshuset, och kistor i sovrummet för egna redskap och kläder.', effekt: 'På hyllan ryms fler högar. I kistan slits det som under tak.',
    omr: ['hantverk'], krav: ['rep', 'bord'], niva: 4, tid: 2, upptack: [{ slag: 'tid', omr: ['station'] }], forsok: { vid: ['bord', 'bord2', 'bord3', 'flatarbank'], skill: 'hantverk', vad: 'hur man bygger hyllor och kistor' }, episk: '{Namn} byggde och rev om och om igen vid bordet. Men till sist stod hyllan rakt, och den höll.' },
  // tillbehören till möblerna (TILLBEHOR i stationer.ts, steg 2.2.14) har också samma id som raden där
  { id: 'skinnfall', rad: {varme:0.1}, namn: 'Skinnfäll', text: 'Skinn som sys ihop till ett täcke och läggs i halmbädden.', effekt: 'Den som sover under en skinnfäll fryser mindre.',
    omr: ['hantverk', 'jakt'], krav: ['halmbadd', 'skinnklader'], niva: 4, tid: 1, upptack: [{ slag: 'tid', omr: ['rock', 'byxor', 'skor'] }], forsok: { vid: ['halmbadd', 'flatarbank'], skill: 'somnad', vad: 'hur man syr en skinnfäll' }, episk: 'Natt efter natt sydde {namn} skinn mot skinn, tills sömmarna höll och ingen kyla tog sig igenom.' },
  // dörrarna (DORRAR i byggnad.ts, steg 2.2.16) har också samma id som raden där
  { id: 'skinndorr', rad: {varme:0.1}, namn: 'Skinndörr', text: 'En hud som hängs i dörröppningen.', effekt: 'Huset släpper ut mindre värme genom dörren.',
    omr: ['bygga', 'hantverk'], krav: ['timmervagg', 'skinnklader'], niva: 3, tid: 6.7, upptack: [{ slag: 'tid' }], episk: '{Namn} hängde hud efter hud framför öppningen, innan {hen} fick den att sluta tätt.' },
  { id: 'tradorr', rad: {varme:0.05}, namn: 'Trädörr', text: 'Kluvna bräder som surras ihop med rep och hängs i dörröppningen.', effekt: 'Huset håller värmen bättre, och dörren stängs när någon gömmer sig för vargarna.',
    omr: ['bygga', 'hantverk'], krav: ['timmervagg', 'rep', 'klyvplats'], niva: 3, tid: 4, upptack: [{ slag: 'tid' }] },
  // kläderna (steg 2.3.2): bensylen slipas av ett ben och läggs vid slöjdbänken, och med den sys kläderna där
  { id: 'bensyl', namn: 'Bensyl', text: 'Ett vasst ben som slipas mot en sten eller en flinta.', effekt: 'Med bensylen vid slöjdbänken sys ryggsäcken och vattensäcken.',
    omr: ['hantverk'], krav: ['flatarbank', 'kniv'], niva: 3, tid: 2.5, upptack: [{ slag: 'tid' }] },
  { id: 'skinnklader', rad: {varme:0.3}, namn: 'Skinnkläder', text: 'Skinn som sys ihop med rep av senor till en rock och ett par skor.', effekt: 'Den som har kläderna på sig fryser mindre.',
    omr: ['slakta', 'jakt', 'hantverk'], krav: ['kniv'], niva: 2, skill: 'somnad', tid: 2, upptack: [{ slag: 'tid' }], episk: 'Söm efter söm gick upp. Men till sist fick {namn} skinnen att hålla ihop till en rock.' }, // bara kniven (nivå 2); ingen kan den från början, men den kommer fort (steg B.77)
  // vattensäcken (steg 2.10.1): sys av skinn som kläderna. Man kommer på den när man ger vatten åt den som inte kan gå
  { id: 'fackla', namn: 'Fackla', text: 'En gren som klyvs i toppen, med näver i klykan.', effekt: 'Den som går ut i mörkret tänder en fackla vid elden och ser vart den går.',
    omr: ['jakt', 'hantverk'], krav: [], niva: 1, tid: 4, upptack: [{ slag: 'tid' }] }, // lätt och snabb att göra (steg 16.1.11)
  { id: 'talt', rad: {varme:0.1}, namn: 'Tält', text: 'Fyra skinn sydda ihop och spända över grenar, bundna med rep.', effekt: 'På resorna sover fyra under tältet en natt i regn, snö och köld och tappar ingen ork.',
    omr: ['hantverk'], krav: ['skinnklader', 'ryggsack'], niva: 5, tid: 6, upptack: [{ slag: 'antal', stat: 'resa hemma', antal: 1, text: 'kommit hem från {n} resor' }], forsok: { vid: ['flatarbank'], skill: 'somnad', vad: 'hur man syr ett tält som håller vinden ute' }, episk: 'Vinden slet tältet av grenarna gång på gång. Men {namn} sydde och spände om det, tills det stod kvar.' }, // steg 11.11.1
  { id: 'vattensack', namn: 'Vattensäck', text: 'Ett skinn som sys ihop till en säck och knyts med rep.', effekt: 'Man kan bära vatten till den som inte kan gå till vattnet.',
    omr: ['hantverk', 'dricka', 'varda'], krav: ['skinnklader'], niva: 3, skill: 'somnad', tid: 1.5, upptack: [{ slag: 'tid' }], episk: 'Vattnet rann ut genom varje söm {namn} sydde. Men till sist höll säcken tätt.' },
  // bältet (steg 2.3.3): kommer man på när man bär hem både redskap och börda, ganska tidigt
  { id: 'balte', namn: 'Bälte', text: 'Ett rep som flätas till ett bälte runt midjan.', effekt: 'Redskapet hänger i bältet när man bär hem, så båda händerna är fria och man bär mer.',
    omr: ['ved', 'samla', 'fiske', 'hantverk'], krav: ['rep'], niva: 2, tid: 4, upptack: [{ slag: 'tid' }] },
  { id: 'axelrem', namn: 'Axelrem', text: 'En rem av skinn och rep som hängs över axeln.', effekt: 'Spjutet, metspöt, pilbågen och vattensäcken hänger på axeln när man bär hem, så båda händerna är fria.', // steg 7.1.2
    omr: ['jakt', 'fiske', 'hantverk'], krav: ['skinnklader', 'balte'], niva: 3, skill: 'somnad', tid: 5.4, upptack: [{ slag: 'tid' }],
    episk: 'Remmen gled av axeln varje gång {namn} böjde sig. Men till sist satt den.' },
  // ryggsäcken (steg 7.1.3): kommer man på när man ofta går hem med en full korg
  { id: 'ryggsack', namn: 'Ryggsäck', text: 'En säck av skinn med remmar av rep som bärs på ryggen.', effekt: 'Den som samlar plockar rakt ner i den, har båda händerna fria och bär dubbelt så mycket hem.',
    omr: ['samla', 'hantverk'], krav: ['korg', 'skinnklader'], niva: 4, tid: 5.4, upptack: [{ slag: 'antal', stat: 'turer', antal: 150, text: 'gått hem med full börda {n} gånger' }], forsok: { vid: ['flatarbank'], skill: 'somnad', vad: 'hur man syr en ryggsäck' },
    episk: 'Säcken sprack i sömmarna gång på gång. Men {namn} sydde om den, tills den höll.' },
  // sportens föremål (steg 4.3.1.2, sport.ts): man kommer på dem när man spelar
  { id: 'mal', namn: 'Mål', text: 'En ring av grenar som binds med rep och ställs upp i byn.', effekt: 'Man tävlar i att kasta mot målet.',
    omr: ['sport', 'hantverk'], krav: ['rep'], niva: 2, tid: 4, upptack: [{ slag: 'tid' }] },
  { id: 'boll', namn: 'Boll', text: 'Ett skinn som sys ihop runt en näve hö.', effekt: 'Med bollen och ett slagträ spelar man bollspel.',
    omr: ['sport', 'hantverk'], krav: ['kniv'], niva: 2, tid: 4, upptack: [{ slag: 'tid' }] },
  { id: 'slagtra', namn: 'Slagträ', text: 'Ett stycke trä som täljs till ett grepp och en bred ände.', effekt: 'Med slagträet och en boll spelar man bollspel.',
    omr: ['sport', 'hantverk'], krav: ['kniv'], niva: 2, tid: 3, upptack: [{ slag: 'tid' }] },
  // scenen och instrumenten (steg 4.3.2.2, framtradande.ts): man kommer på dem när man uppträder
  { id: 'scen', namn: 'Scen', text: 'Ett golv av kluvna stockar en bit från elden, där den som uppträder syns för alla.', effekt: 'Vid scenen ligger byns instrument, och där blir det sång och musik.',
    omr: ['upptrada'], krav: ['rep', 'klyvplats'], niva: 3, tid: 1, upptack: [{ slag: 'tid' }] },
  { id: 'trumma', namn: 'Trumma', text: 'Ett skinn som spänns över en ring av trä.', effekt: 'Med trumman vid scenen kan man sjunga och spela.',
    omr: ['upptrada', 'hantverk'], krav: ['kniv'], niva: 2, tid: 3, upptack: [{ slag: 'tid' }] },
  { id: 'benflojt', namn: 'Benflöjt', text: 'Ett ihåligt ben med hål att blåsa och sätta fingrarna på.', effekt: 'Med benflöjten vid scenen kan man spela.',
    omr: ['upptrada', 'hantverk'], krav: ['kniv'], niva: 2, tid: 3, upptack: [{ slag: 'tid' }] },
  { id: 'lyra', namn: 'Lyra', text: 'En ram av trä med strängar av rep som man knäpper på.', effekt: 'Sången och musiken till lyran gör publiken gladare än med andra instrument.',
    omr: ['upptrada', 'hantverk'], krav: ['scen', 'rep', 'snickarbank'], niva: 4, tid: 6, upptack: [{ slag: 'antal', stat: 'framtradanden', antal: 4, text: 'haft {n} framträdanden' }], forsok: { vid: ['snickarbank'], skill: 'hantverk', vad: 'hur man täljer en lyra' }, episk: '{namn} täljde ramen och spände strängarna om och om igen, tills tonerna lät som {hen} ville.' },
  // pyntet (steg 4.3.4, pynt.ts): lerkrukan i rummet där man sover; varje möbel är sin egen teknik
  { id: 'kruka', rad: {forvaring:0.25}, namn: 'Lerkruka', text: 'En kruka av lera från stranden med sand i, uppbyggd för hand, torkad och bränd i elden.', effekt: 'Den som tycker om krukor ställer en där den sover, trivs där, och de som ser den tycker bättre om ägaren.',
    omr: ['hantverk', 'bygga'], krav: ['timmervagg'], niva: 3, tid: 4, upptack: [{ slag: 'tid' }] },
  // mattan (steg 10.7.6, 16.3.3): vävs av lintyg eller ylle och läggs på golvet i rummet som saknar finhet mest (MATTOR i stationer.ts)
  { id: 'matta', namn: 'Matta', text: 'Tyg som vävs tätt till en matta och läggs på golvet.', effekt: 'Mattor läggs på golvet i rum som är enklare än de som bor där väntat sig. Den stora och den runda är finare.',
    omr: ['hantverk', 'bygga'], krav: ['vavstol'], niva: 5, tid: 8, upptack: [{ slag: 'tid', omr: ['vava', 'vava_ull'] }], forsok: { vid: ['vavstol'], skill: 'vavning', vad: 'hur man väver en matta' }, episk: '{namn} vävde och repade upp, tills väven blev så tät och tjock att den gick att gå på.' },
  // latrinen och benspaden (steg 2.7.2): spaden görs av ben, rep och en gren vid slöjdbänken, och med den grävs latrinen
  // (LATRIN i STATIONER, samma id) och rötterna fortare
  { id: 'benspade', namn: 'Benspade', text: 'Tre ben bredvid varandra som ett blad, surrade med rep vid en gren som skaft.', effekt: 'Med spaden gräver man fram rötter fortare, och gropar.',
    omr: ['hantverk', 'samla'], krav: ['slaktbank', 'rep'], niva: 3, tid: 5, upptack: [{ slag: 'tid' }] },
  { id: 'staket', rad: {barkraft:0.1}, namn: 'Staket', text: 'Pinnar i marken med slanor emellan, runt fältet.', effekt: 'Djuren går inte över staketet, så hararna kommer inte åt grödan.', omr: ['odla'], krav: ['odling'], niva: 2, tid: 1, upptack: [{ slag: 'tid' }] }, // steg 9.7.10
  { id: 'fagelskramma', namn: 'Fågelskrämma', text: 'En figur av grenar och hö som står på fältet.', effekt: 'Fåglarna tar inte fröna på fältet, och de vänjer sig inte vid den.', omr: ['odla'], krav: ['odling'], niva: 2, tid: 1, upptack: [{ slag: 'tid' }] }, // steg 9.7.11
  { id: 'kompost', rad: {barkraft:0.1}, namn: 'Gödsel', text: 'Resterna från slakten och skörden, och latrinens innehåll, får ligga och mogna till jord som gödslar fälten.', effekt: 'Sophögen blir en kompost, latrinen töms där i stället för att en ny grävs, och den färdiga komposten gör fältets rutor bördigare.', omr: ['odla', 'sopor'], krav: ['odling', 'latrin'], niva: 5, tid: 1000, upptack: [{ slag: 'tillfalle', nar: 'När någon märker att det växer bättre där resterna på sophögen har legat' }], episk: '{namn} såg att det växte bäst där resterna legat, och förstod varför.' }, // steg 9.7.6
  { id: 'latrin', namn: 'Latrin', text: 'En grop i byns utkant, grävd med benspaden.', effekt: 'Man uträttar sina behov på ett ställe, närmare än förut, och lämnar ingen smuts efter sig. Gropen fylls och måste grävas på nytt.',
    omr: ['toa', 'hantverk', 'bygga'], krav: ['benspade'], niva: 4, tid: 2, upptack: [{ slag: 'tid', omr: ['toa'] }], forsok: { vid: ['flatarbank'], skill: 'hantverk', vad: 'hur man gräver en latrin' }, episk: '{Namn} grävde och fyllde igen, grop efter grop, innan {hen} visste var och hur djupt.' },
  // grillställningen (steg 2.8.1, matlagning.ts; grill i STATIONER, samma id)
  { id: 'bakugn', namn: 'Bakugn', text: 'Ett valv av sten tätat med lera, som eldas varmt innan degen skjuts in.', effekt: 'Mjöl och vatten blir deg som jäser och gräddas till bröd, som håller längre än annan lagad mat.', omr: ['mala_korn', 'koka_mat'], krav: ['kvarnsten', 'kruka'], niva: 4, tid: 10, upptack: [{ slag: 'tid', omr: ['mala_korn', 'koka_mat', 'grilla'] }], forsok: { vid: ['kvarnsten'], skill: 'matlagning', vad: 'hur mjöl blir bröd' }, episk: 'Brödet brändes utanpå och var rått inuti. Men till sist fick {namn} det att bli gräddat rakt igenom.' }, // steg 9.6.23
  { id: 'kvarnsten', rad: {barkraft:0.05}, namn: 'Kvarnsten', text: 'Två flata stenar där kornet mals till mjöl mellan den undre och den övre.', effekt: 'Kornet blir mjöl, som går att spara och baka bröd av.', omr: ['odla', 'hugga_sten'], krav: ['sadesodling', 'stenhuggarplats'], niva: 3, tid: 2, upptack: [{ slag: 'tid' }] }, // steg 9.6.22
  { id: 'kokgrop', namn: 'Kokgrop', text: 'En grop full med stenar som hettas i elden, där maten bakas i lager under jord och löv.', effekt: 'Byn gräver en kokgrop och lagar en stor festmåltid inför högtiderna och bröllopen.', omr: ['koka_mat'], krav: ['kruka'], niva: 4, tid: 10, upptack: [{ slag: 'tid', omr: ['koka_mat', 'grilla'] }], forsok: { vid: [], skill: 'matlagning', vad: 'hur heta stenar lagar mat' }, episk: '{namn} skrapade bort jorden, och ångan steg ur gropen.' }, // steg 10.7.28
  { id: 'stekhall', namn: 'Stekhäll', text: 'En flat sten på härden, där köttet och fisken steks i talg.', effekt: 'Steken smakar bättre än det grillade.', omr: ['grilla'], krav: ['grill', 'harden'], niva: 4, tid: 10, upptack: [{ slag: 'tid', omr: ['grilla'] }], forsok: { vid: ['grill'], skill: 'matlagning', vad: 'hur man steker på en het sten' }, episk: '{namn} lade köttet i talg på den heta stenen, och det fräste.' }, // steg 9.6.21
  { id: 'grill', namn: 'Grillställning', text: 'Två grenar med en klyka var på var sin sida om elden, och ett spett med vev som vilar i klykorna, surrat med rep.', effekt: 'Kött och fisk grillas över elden. Den grillade maten håller längre, och den som äter den blir inte sjuk av rått kött.',
    omr: ['hantverk', 'slakta', 'rensa', 'fiske'], krav: ['rep', 'slaktbank'], niva: 3, tid: 5.4, upptack: [{ slag: 'tid' }] },
  // torkställningen (steg 2.8.2, matlagning.ts; tork i STATIONER, samma id)
  { id: 'rokeri', rad: {forvaring:0.5}, namn: 'Rökeri', text: 'En låg stenkista med ett tak av grenar tätat med lera. Under ryker en pyrande eld av grön ved.', effekt: 'Kött och fisk röks mycket fortare än det torkar på torkställningen, också i regn och på vintern, och det rökta håller som det torkade och smakar lite bättre.', omr: ['hantverk', 'slakta', 'rensa'], krav: ['tork', 'kruka', 'stenhuggarplats'], niva: 5, tid: 4, upptack: [{ slag: 'tid', omr: ['torka'] }], forsok: { vid: ['tork'], skill: 'matlagning', vad: 'hur man röker kött och fisk' }, episk: 'Röken från den gröna veden låg tät. När {namn} till sist tog ut fisken var den torr och gyllene.' }, // steg 9.6.8
  { id: 'tork', rad: {forvaring:0.5}, namn: 'Torkställning', text: 'Två A av korsade grenar som bär en lång slå, surrade med rep. På slån hänger köttet i remsor och fisken i stjärten.', effekt: 'Det kött och den fisk som byn inte hinner äta torkar på ställningen och håller sedan länge i lagret.',
    omr: ['hantverk', 'slakta', 'rensa', 'fiske'], krav: ['rep', 'grill'], niva: 4, tid: 2, upptack: [{ slag: 'tid', omr: ['slakta', 'rensa'] }], forsok: { vid: ['grill'], skill: 'matlagning', vad: 'hur man torkar kött och fisk' }, episk: 'Gång på gång brann köttet eller ruttnade vid grillen. Men till sist torkade remsorna på {namn}s slå innan de blev dåliga.' },
  // odlingen (steg 2.10.2, odling.ts): kommer man bara på när man plockar vilda frön (froFynd), fortare ju fler vilda frön
  // byn plockat; det krävs inte så många (Björn efter v107, steg 2.10.11)
  { id: 'odling', rad: {barkraft:0.3}, namn: 'Odling', text: 'Frön som sätts i jorden blir nya grödor.', effekt: 'Man kan så frön på ett fält och skörda grödorna.',
    omr: ['samla'], krav: [], niva: 1, tid: 0.15, upptack: [{ slag: 'tillfalle', nar: 'plockar vilda frön' }], okar: { stat: 'vildgrodor', per: 5 } },
  // skogsvården (steg 6.5.2, skogsvard.ts): kommer man på när man fäller träd långt från byn
  { id: 'skogsvard', rad: {barkraft:0.05}, namn: 'Skogsvård', text: 'Att gräva upp en planta som står i skuggan och sätta den där skogen behövs.', effekt: 'Man kan flytta plantor närmare byn, så att skogen växer tillbaka där den fällts.',
    omr: [], krav: ['yxa'], niva: 2, tid: 0.5, upptack: [{ slag: 'tillfalle', nar: 'fäller träd långt från byn' }] },
  // ledarskapet kommer man på i samtal (steg 3.5.1, styre.ts): bara den som kan det kan bli byns ledare
  { id: 'ledarskap', rad: {rikedom:0.1}, namn: 'Ledarskap', text: 'Att förstå vad som krävs för att byn ska lyssna på en: att höra alla, döma rättvist och tänka på hela byn.', effekt: 'Bara den som kan ledarskap kan bli byns ledare.',
    omr: [], krav: [], niva: 1, tid: 12, upptack: [{ slag: 'tillfalle', nar: 'i samtal' }] },
  // vapnen och rustningen (system 8.7): kommer man på vid slöjdbänken
  { id: 'rustning', rad: {styrka:0.2}, namn: 'Läderrustning', text: 'Tjockt läder som tar emot det vassa.', effekt: 'Rustningen och hjälmen skyddar i striden.', omr: ['hantverk'], krav: ['skinnklader'], niva: 3, tid: 3, upptack: [{ slag: 'tid' }], episk: '{Namn} sydde läder på läder, tills kniven inte gick igenom.' },
  { id: 'skold', rad: {styrka:0.2}, namn: 'Sköld', text: 'En rund sköld av trä, bunden med rep, att hålla framför sig.', effekt: 'Skölden tar emot slag och pilar.', omr: ['hantverk'], krav: ['yxa', 'snickarbank', 'ortkok'], niva: 4, tid: 10, upptack: [{ slag: 'antal', stat: 'strider', antal: 4, text: 'haft {n} strider' }], forsok: { vid: ['snickarbank'], skill: 'hantverk', vad: 'hur man gör en sköld' }, episk: '{namn} fogade och band om skölden, tills den tog emot ett slag utan att spricka.' },
  { id: 'bage', rad: {barkraft:0.1,styrka:0.15}, namn: 'Pilbåge', text: 'En böjd stav och ett spänt rep, och pilar av ved och flinta.', effekt: 'Bågen når långt.', omr: ['hantverk', 'jakt'], krav: ['kniv', 'snickarbank', 'ortkok'], niva: 4, tid: 10, upptack: [{ slag: 'tid', omr: ['jakt'] }], forsok: { vid: ['snickarbank'], skill: 'hantverk', vad: 'hur man täljer en pilbåge' }, episk: '{namn} täljde bågen tunnare och tunnare, tills den gick att spänna utan att brista.' },
  { id: 'docka', rad: {styrka:0.15}, namn: 'Träna strid', text: 'En stolpe klädd i hö och skinn att slå på, och en kärve hö att skjuta mot.', effekt: 'Byn bygger en träningsdocka, där man tränar närstrid, och ett bågmål, där den som har en båge tränar träffsäkerhet.', omr: ['hantverk'], krav: ['skold'], niva: 5, tid: 8, upptack: [{ slag: 'antal', stat: 'strider', antal: 8, text: 'haft {n} strider' }], forsok: { vid: ['snickarbank'], skill: 'narstrid', vad: 'hur man övar strid utan att någon skadas' }, episk: '{namn} band hö och skinn om en stolpe som föll isär vid varje slag. Men till sist höll den.' }, // steg 15.5.1 (trana.ts)
  { id: 'slunga', rad: {styrka:0.1}, namn: 'Slunga', text: 'En läderrem som kastar stenar långt.', effekt: 'Slungan kastar stenar långt.', omr: ['hantverk', 'jakt'], krav: ['skinnklader'], niva: 3, tid: 3, upptack: [{ slag: 'tid' }], episk: '{Namn} snurrade läderremmen och släppte för tidigt och för sent. Men till sist flög stenen dit {hen} ville.' },
  { id: 'horn', namn: 'Horn', text: 'Ett urholkat djurhorn som ljuder långt, och ett horn att dricka ur.', effekt: 'Hornet hörs i hela trakten, och trumman längre än ett rop. Ur dryckeshornet dricks öl, mjöd och vin.', omr: ['hantverk'], krav: ['kniv'], niva: 2, tid: 8, upptack: [{ slag: 'tid' }] },
  // lagarna (steg 8.4.1): samma mönster som Ledarskap. Bara den som kan den kan stifta en lag, så en by kan glömma sina lagar
  { id: 'lag', namn: 'Lag', text: 'Att bestämma i förväg vad som är fel och vad det kostar, så att det blir likadant varje gång.', effekt: 'Den som kan lag kan lägga fram en lag.', omr: [], krav: ['ledarskap'], niva: 2, tid: 14, upptack: [{ slag: 'tillfalle', nar: 'i samtal' }] },
  // lönen (steg 10.5.9, lon.ts): kommer man på i samtal när byn tagit in nog i skatt
  { id: 'lon', namn: 'Lön', text: 'Att byn betalar den som arbetar för den, ur det skatten gett.', effekt: 'Den som förstår sig på lön kan lägga fram en lag om lön.', omr: [], krav: ['lag'], niva: 3, tid: 14, upptack: [{ slag: 'tillfalle', nar: 'i samtal' }] },
  { id: 'kolmila', namn: 'Kolning', text: 'Ved som reses till en mila, täcks med torv och jord och får brinna långsamt utan luft.', effekt: 'Byn gräver en kolbotten, där tjugo torr ved blir tio kol medan milan brinner långsamt.', omr: ['hantverk'], krav: ['ortkok'], niva: 4, tid: 4, upptack: [{ slag: 'tid', omr: ['elda', 'hugga'] }], forsok: { vid: ['ortkok'], skill: 'hantverk', vad: 'hur ved blir kol utan att brinna upp' }, episk: '{namn} täckte veden med jord och lät den pyra, och fick bara aska. Men till sist kom det kol ur högen.' }, // steg 12.2.1 (brann.ts)
  { id: 'blasterugn', namn: 'Blästerugn', text: 'Ett schakt av lera och sten där malm och kol brinner med luft från en bälg av skinn.', effekt: 'Byn bygger en blästerugn, där åtta malm och tio kol blir sex järn i en blåsning.', omr: ['hantverk'], krav: ['kolmila', 'kruka'], niva: 5, tid: 8, upptack: [{ slag: 'antal', stat: 'malmGravd', antal: 16, text: 'grävt {n} malm' }], haft: ['malm'], forsok: { vid: ['kolmila', 'bakugn'], skill: 'hantverk', vad: 'hur malmen blir järn' }, episk: '{namn} trampade bälgen tills ugnen glödde vit, och till sist låg en klump järn kvar i slaggen.' }, // steg 12.2.3 (brann.ts): öppnas när byn har haft malm
  { id: 'smedja', namn: 'Smide', text: 'Järn som glöds i ässjan och slås på städet till redskap och vapen.', effekt: 'Byn bygger en smedja, där allt järn smids.', omr: ['hantverk'], krav: ['kolmila', 'stenhuggarplats'], niva: 5, tid: 8, upptack: [{ slag: 'antal', stat: 'branningKlar_blasterugn', antal: 2, text: 'blåst järn {n} gånger' }, { slag: 'antal', stat: 'jarnIn', antal: 12, text: 'köpt eller fått {n} järn' }], haft: ['jarn'], forsok: { vid: ['blasterugn', 'harden'], skill: 'hantverk', vad: 'hur järnet formas med hammaren' }, episk: '{namn} glödde järnet och slog det, och till sist böjde det sig som {hen} ville.' }, // steg 12.2.4 (smedja.ts): öppnas när byn har haft järn
  { id: 'las', namn: 'Lås', text: 'En regel av järn med en nyckel, som håller dörren stängd också när ingen är hemma.', effekt: 'Smedjan gör lås, och dörren med lås är stängd när huset är tomt.', omr: ['hantverk', 'bygga'], krav: ['smedja', 'tradorr'], niva: 6, tid: 10, upptack: [{ slag: 'tid', omr: ['smida'] }], forsok: { vid: ['smedja'], skill: 'hantverk', vad: 'hur ett lås smids' }, episk: '{namn} filade och passade in, tills regeln bara gick att dra undan med nyckeln.' }, // steg 12.5.6 (jarnsaker.ts)
  { id: 'vapensmide', namn: 'Vapensmide', text: 'Järn som smids till svärd, hjälmar och ringar som flätas till en brynja.', effekt: 'Smedjan gör svärdet, järnhjälmen och ringbrynjan.', omr: ['hantverk'], krav: ['smedja', 'rustning'], niva: 6, tid: 10, upptack: [{ slag: 'tid', omr: ['smida'] }], forsok: { vid: ['smedja'], skill: 'hantverk', vad: 'hur ett svärd smids' }, episk: '{namn} smidde blad som sprack och böjde sig. Men till sist höll ett både eggen och formen.' }, // steg 12.2.9 (jarnsaker.ts)
  { id: 'drejskiva', namn: 'Drejskiva', text: 'En skiva av trä som snurrar på en axel, med en sten under som håller farten uppe.', effekt: 'Byn bygger en drejskiva, där lerkrukorna formas dubbelt så fort och oftare blir bra.', omr: ['hantverk'], krav: ['kruka', 'stenhuggarplats'], niva: 4, tid: 6, upptack: [{ slag: 'antal', stat: 'krukorGjorda', antal: 15, text: 'format {n} lerkrukor' }], forsok: { vid: ['flatarbank'], skill: 'hantverk', vad: 'hur leran formas på en skiva som snurrar' }, episk: 'Leran vinglade och föll ihop när {namn} lät den snurra. Men till sist växte en jämn kruka mellan händerna.' }, // steg 12.4.1
  { id: 'oljelampa', namn: 'Oljelampa', text: 'En liten skål av bränd lera med en pip för veken, som brinner på brännolja.', effekt: 'Lampan står på bord och hyllor som talgljuset och brinner sex månader på en brännolja, och den blir kvar och fylls på igen.', omr: ['hantverk'], krav: ['kruka', 'ortkok'], niva: 4, tid: 6, upptack: [{ slag: 'antal', stat: 'ljusBrunna', antal: 2, text: 'bränt ner {n} talgljus' }], forsok: { vid: ['ortkok'], skill: 'hantverk', vad: 'hur oljan brinner i en skål av lera' }, episk: '{namn} hällde olja i en skål av lera och tände veken, och den slocknade. Men till sist brann den stadigt.' }, // steg 12.4.2
  { id: 'sang', namn: 'Säng', text: 'En ram av plankor på korta ben, med ett bolster av ull.', effekt: 'Den som sover i en säng vilar bättre än i halmbädden, och familjer som har det gott byter halmbädden mot en säng. Spädbarnet sover i en vagga.', omr: ['hantverk', 'bygga'], krav: ['halmbadd', 'snickarbank'], niva: 4, tid: 6, upptack: [{ slag: 'tid', omr: ['station', 'bygga'] }], forsok: { vid: ['snickarbank'], skill: 'hantverk', vad: 'hur en säng fogas' }, episk: '{namn} fogade plankorna om och om igen, tills ramen inte gav efter när {hen} lade sig.' }, // steg 12.4.3 (mobler.ts)
  { id: 'stol', namn: 'Stol', text: 'En pall med ryggstöd av plankor och en dyna av skinn stoppad med ull.', effekt: 'Vid snickarbänken görs stolar, som är skönast att sitta på vid bordet och på fritiden.', omr: ['hantverk'], krav: ['snickarbank'], niva: 4, tid: 6, upptack: [{ slag: 'tid', omr: ['station', 'bygga'] }], forsok: { vid: ['snickarbank'], skill: 'hantverk', vad: 'hur ett ryggstöd fogas' }, episk: 'Ryggstödet lossnade varje gång {namn} lutade sig bakåt. Men till sist höll det.' }, // steg 12.4.4 (mobler.ts)
  { id: 'laggkar', namn: 'Laggkärl', text: 'Plankor som ställs i en ring och binds ihop med rep till ett tätt kärl.', effekt: 'Vid snickarbänken görs tunnor, som rymmer tjugo delar, där vinet blir bättre än i krukan och mjödet mognar, och som regnet fyller när de står ute.', omr: ['hantverk'], krav: ['snickarbank', 'bryggkar'], niva: 5, tid: 8, upptack: [{ slag: 'antal', stat: 'brygt_vin', antal: 10, text: 'bryggt vin {n} gånger' }], forsok: { vid: ['snickarbank'], skill: 'hantverk', vad: 'hur plankorna fogas så att kärlet håller tätt' }, episk: '{namn} ställde plankorna i en ring och band dem med rep, och vattnet rann ut. Men till sist höll kärlet tätt.' }, // steg 12.4.6 (tunna.ts)
  { id: 'syrning', namn: 'Syrning', text: 'Kål eller fisk som packas med salt i en stor lerkruka och syras i sin egen saft.', effekt: 'Kålen och fisken som annars skulle ruttna blir surkål och surfisk, som håller lika länge som det torkade. Surkålen ger vitaminer genom istiden.', omr: ['hantverk', 'koka_mat'], krav: ['kruka'], niva: 4, tid: 10, upptack: [{ slag: 'tid', omr: ['salta_fisk', 'koka_mat', 'grilla'] }], haft: ['salt'], forsok: { vid: [], skill: 'matlagning', vad: 'hur kål och fisk syras med salt' }, episk: '{namn} lyfte locket på krukan och luktade. Kålen hade blivit sur men inte dålig.' }, // steg 13.6.2: öppnas när byn har haft salt
  { id: 'ost', namn: 'Ost', text: 'Mjölk som värms i en kruka vid elden tills den skär sig, och ostmassan pressas ihop.', effekt: 'Mjölken som annars skulle surna blir ost, som håller lika länge som det torkade och mättar som torkat kött.', omr: ['hantverk', 'koka_mat'], krav: ['kruka'], niva: 4, tid: 6, upptack: [{ slag: 'antal', stat: 'mjolkat', antal: 2, text: 'mjölkat {n} gånger' }], haft: ['mjolk'], forsok: { vid: [], skill: 'matlagning', vad: 'hur mjölken blir ost' }, episk: '{namn} värmde mjölken tills den skar sig och pressade ostmassan, och till sist blev den fast.' }, // steg 12.4.7: öppnas när byn har haft mjölk
  { id: 'brunn', namn: 'Brunn', text: 'Ett hål som grävs ner till grundvattnet och sätts med huggen sten, med ett vindspel av virke och rep.', effekt: 'Byn gräver en brunn, där man dricker och hämtar vatten som inte fryser och inte sinar i torkan.', omr: ['hantverk', 'bygga'], krav: ['benspade', 'stenhuggarplats'], niva: 4, tid: 8, upptack: [{ slag: 'antal', stat: 'smalt sno', antal: 15, text: 'smält snö att dricka {n} gånger' }], forsok: { vid: ['stenhuggarplats'], skill: 'hantverk', vad: 'hur man gräver ner till vattnet' }, episk: '{namn} grävde, och sidorna rasade in. Men till sist höll stenarna emot jorden, och vattnet sipprade fram.' }, // steg 12.4.8 (torst.ts)
  { id: 'utedass', namn: 'Utedass', text: 'En grop med väggar och tak av plankor, där man sitter i lä och för sig själv.', effekt: 'Utedasset töms till komposten och står kvar, smutsar mindre och får stå närmare husen än latrinen.', omr: ['toa', 'bygga'], krav: ['latrin', 'klyvplats'], niva: 5, tid: 8, upptack: [{ slag: 'antal', stat: 'latrinbesok', antal: 150, text: 'gått på latrinen {n} gånger' }], forsok: { vid: ['klyvplats'], skill: 'hantverk', vad: 'hur man bygger väggar kring latrinen' }, episk: '{namn} prövade väggar och tak kring gropen, tills regnet och blåsten stannade utanför.' }, // steg 12.4.9 (mobler.ts)
  { id: 'sjukstuga', namn: 'Sjukstuga', text: 'Ett rum för den som är sjuk eller skadad: bäddar, värme och en hylla för salvan och förbanden.', effekt: 'Den sjuke och den skadade går före de friska till bäddarna i sjukstugan och läker lite fortare där, och i ett rum för sig smittas färre.', omr: ['varda', 'hantverk'], krav: ['halmbadd', 'orte'], niva: 5, tid: 8, upptack: [{ slag: 'antal', stat: 'vard', antal: 4, text: 'vårdat sjuka och skadade {n} gånger' }], forsok: { vid: ['halmbadd'], skill: 'lakekonst', vad: 'hur den sjuke ska vila' }, episk: '{namn} bäddade om och om igen, innan {hen} visste hur den som är sjuk vilar bäst.' }, // steg 12.4.10 (mobler.ts)
  { id: 'fyrfat', rad: {varme:0.05}, namn: 'Fyrfat', text: 'Ett grunt fat av bränd lera, fyllt med glödande kol.', effekt: 'Ett fyrfat med kol värmer ett litet rum utan härd i ett år, och det gnistrar nästan inte.', omr: ['hantverk'], krav: ['kruka'], niva: 4, tid: 6, upptack: [{ slag: 'antal', stat: 'branningKlar_kolmila', antal: 1, text: 'tagit ut kol ur milan {n} gånger' }], forsok: { vid: [], skill: 'hantverk', vad: 'hur glöden kan värma ett rum' }, episk: '{namn} lade glödande kol i fat av lera, och de sprack. Men till sist höll ett för hettan.' }, // steg 12.4.11 (mobler.ts)
];
for (const t of TEKNIK) TEKNAMN[t.namn.toLowerCase()] = t.id; // ordlagret hittar verbet efter namnet (ord.ts)
export const TEK = Object.fromEntries(TEKNIK.map(t => [t.id, t])) as Record<string, Tek>;
for (const t of TEKNIK) if (t.forsok) forsokVad[t.id] = t.forsok.vad;

// Balanstal (regel 8): hur fort man kommer på något står i raden för tekniken (`tid`, arbetstimmar), och här vad det ger och hur man lär ut
// det. Åldrarna för att komma på och lära sig tekniker står i ALDER (folk.ts)
export const TEKTAL = balans('teknik', {
  materialMin: 1, // materialet till en teknik räknas finnas i byn när det är minst så här mycket (ett redskap räknas om det finns)
  kommaPa: 0.15, // den som kommer på något mår så här mycket bättre ...
  kommaPaTim: 12, // ... i så här många timmar
  larChansBra: 0.5, // chansen att den som kan något lär ut det i ett samtal: i en berättelse eller ett djupt samtal (lar i SAMTALSSLAG, samtal.ts) ...
  larChans: 0.2, // ... och i andra samtal
  larFramsteg: 0.2, // den som lyssnar kommer så här långt (av 1) mot tekniken i ett samtal, gånger larBas + intelligens / 20
  larBas: 0.5,
  okarMax: 3, // en teknik med `okar` kommer man på högst så här många gånger fortare
  // dygn (år i spelet) från att en teknik blivit öppen (kraven kan man och materialet finns) tills en by som gör arbetet som
  // vanligt kommer på den, för nivå 1, 2, 3 …: grundnivån inom ett par dygn och senare nivåer några dygn till (Björn efter
  // v115, steg 2.12.9). Tiderna (tid i raderna) mäts fram mot dem med npm run teknik
  nivaDygn: [2, 3, 4, 5, 6, 7, 8],
  // experimenten (steg 4.2.1.1): den som prövar sig fram har minst så här mycket i färdigheten (forsok i raden) ...
  forsokSkill: 4,
  forsokFart: 3, // en timme försök för tekniken så här många gånger så långt som en timme på det passiva sättet (steg 16.2.14)
  forsokMin: 15, // ... ett försök tar så här många minuter (som arbetet vid en station, 10–20, steg 15.1.6) och tar en hel sak av materialet
  forsokChans: 0.3, // chansen att den skicklige prövar sig fram i stället för annat handarbete, för en medelmåttigt nyfiken i en by utan sed åt något håll ...
  forsokSed: 0.5, // ... gånger 1 + seden Förnyelse – Tradition (-1 till 1) gånger så här mycket, och gånger nyfikenheten / 10 (steg 4.2.1.2)
  // spridningen efter nivå (steg 4.2.3): i samtal lärs bara det upp till den här nivån ...
  larNiva: 2,
  bredvidAvst: 3, // ... nivå 3 lär man sig av den som arbetar med samma sak inom så här många rutor ...
  bredvidTim: 8, // ... efter så här många timmar bredvid (gånger larBas + intelligens / 20, som i samtal) ...
  laraMin: 15, // lärlingen går till mästaren när hen arbetar med tekniken och har minst så här många minuter kvar ...
  laraMax: 120, // ... och stannar högst så här många minuter
  laraSida: 0.6, // ... och sitter så här många rutor vid sidan av hen
  // ... och nivå 4–5 bara som lärling: lärlingen kan det efter så här många timmar av sitt eget arbete med det tekniken hör till,
  // medan mästaren lever i byn (gånger larBas + intelligens / 20). Ungefär 4 dygn (förslag 3–5 dygn, mäts och balanseras i 4.5)
  larlingTim: 10,
});

export const knows = (p: Person, id: string) => (p.tek?.[id] ?? 0) >= 1;
// finns saken i byn: ett redskap räknas om det finns, hur slitet det än är; annat räknas i mängd
// det som finns nära byn räknas också som till hands (naraByn i fynd.ts, steg 10.2.40): höet och kvistarna på marken, leran att
// gräva och virket ur en fälld stam plockas eller görs först när någon behöver dem, så annars kom ingen på repet eller lerkrukan
// i hela byns förråd, också när frågan ställs inom räckhåll medan någon arbetar (försöket och tankarna i arbetet, steg 15.1.216)
export const harSak = (s: State, k: string) => isTool(k) ? tingOf(s).some(q => q.k === k && tingNas(s, q)) : iHelaForradet(() => amountOf(s, k)) >= TEKTAL.materialMin || naraByn(s, k);
// det som måste finnas i byn för att man ska komma på tekniken: en av sakerna i varje grupp. Det räknas ur receptet
// (steg 2.12.5): det som har samma id som tekniken (en sak, station, ett tillbehör eller en dörr), annars det första
// redskapet eller väggmaterialet som tekniken ger. Varje sak i receptet är en grupp, och verktygen (ett av dem räcker) en
// Görs redskapet av olika material (bältet av rep eller läder), räcker ett av dem
// de redskap som är olika varianter av det första redskapet tekniken ger (bältet av rep och av läder)
const varianter = (id: string) => (l => l.filter(d => d === l[0] || (!!d.grupp && d.grupp === l[0].grupp)))(Object.values(SAKER).filter((d): d is SakDef => !!d?.redskap && d.skaffa?.tek === id));
export const recept = (id: string): { av: Record<string, number>; verktyg: string[] } | undefined => {
  const ur = (sak?: SakDef['skaffa']) => sak?.av ? { av: sak.av, verktyg: Object.keys(sak.verktyg ?? {}) } : undefined;
  const egen = ur(SAKER[id]?.skaffa);
  if (egen) return egen;
  const st = (STATIONER as Record<string, { av: Record<string, number>; verktyg?: string }>)[id] ?? (TILLBEHOR as Record<string, { av: Record<string, number> }>)[id] ?? (DORRAR as Record<string, { av: Record<string, number> }>)[id];
  if (st) return { av: st.av, verktyg: 'verktyg' in st && st.verktyg ? [st.verktyg] : [] };
  const forst = ur(varianter(id)[0]?.skaffa);
  if (forst) return forst;
  if (Object.values(MATERIAL).some(d => d.klina === id)) return { av: { lera: KLINA.lera }, verktyg: [] }; // klinan på väggen (steg 16.3.11)
  const m = Object.values(MATERIAL).find(d => d.tek === id && d.item);
  if (m?.item) return { av: { [m.item]: m.n }, verktyg: [] };
  return ur((RECEPT as Record<string, ReceptRad>)[id]); // det tekniken gör har en egen rad i RECEPT och inget annat register (staketet och fågelskrämman, steg 16.3.313)
};
// det som behövs för att komma igång med saken k i receptet till tekniken id (steg 16.3.169, Kunskapsträdet): en sak som
// skaffas med tekniken själv (skaffa.tek) finns inte i byn innan någon kommit på den, så i stället räknas det den görs av
// (skaffa.av), och för det som skördas det grödan sås med (fro i GRODOR), tills det är något som går att skaffa utan tekniken.
// Det som bara är ett arbete i naturen (skaffa.act: byggstenen bryts ur berget, steg 16.3.404) kräver inget material i byn.
// Linet görs av rått lin, som skördas av linet, som sås med linfrön: tekniken lin kräver linfröna
export function igang(k: string, id: string, sett = new Set<string>()): string[] {
  const sk = SAKER[k]?.skaffa;
  if (sk?.tek !== id || sett.has(k)) return [k];
  sett.add(k);
  const fran = sk.av ? Object.keys(sk.av) : Object.values(GRODOR as Record<string, { sak: string; fro: string }>).filter(g => g.sak === k).map(g => g.fro);
  return fran.length ? [...new Set(fran.flatMap(m => igang(m, id, sett)))] : sk.act ? [] : [k];
}
const MAT: Record<string, string[][]> = {};
export const materialOf = (t: Tek) => MAT[t.id] ??= (r => {
  if (!r) return [];
  const alla = (r.av === varianter(t.id)[0]?.skaffa?.av ? varianter(t.id).map(d => Object.keys(d.skaffa?.av ?? {})) : [Object.keys(r.av)]).map(l => [...new Set(l.flatMap(k => igang(k, t.id)))]);
  const gemensamt = alla[0].filter(k => alla.every(l => l.includes(k))), eller = [...new Set(alla.flat())].filter(k => !gemensamt.includes(k));
  return [...gemensamt.map(k => [k]), ...(eller.length ? [eller] : []), ...(r.verktyg.length ? [r.verktyg] : [])];
})(recept(t.id));
// det man bär är material man känner (steg 16.3.189, De enkla kläderna): ett plagg på någon i byn (Ting.bar) räknas som det
// material plagget är gjort av (materialSak, KLADMATERIAL i klader.ts), så grundarnas skinnkläder betyder att skinn finns
export function barsMaterial(s: State) { const m = new Set<string>(); for (const t of tingOf(s)) if (t.bar !== undefined) { const k = materialSak(t.k); if (k) m.add(k); } return m; }
export function hasMaterial(s: State, t: Tek) {
  let bar: Set<string> | undefined; // räknas bara när något i förrådet saknas, och då en gång
  return materialOf(t).every(g => g.some(k => harSak(s, k)) || g.some(k => (bar ??= barsMaterial(s)).has(k)));
}
export const canThink = (p: Person, t: Tek) => !knows(p, t.id) && t.krav.every(k => knows(p, k));
// teknikträdet växer med de nya resurserna (steg 12.1.4, Teknologi och kunskap): en teknik med haft är stängd tills byn har
// haft sakerna. Att byn haft en sak räknas en gång, när den först finns i förrådet (haftSteg, raden bränningarna i TAKTER),
// i statistiken som <sak>Haft; sakerna att hålla ögonen på kommer ur teknikernas haft
export const harHaft = (s: State, k: string) => (s.stat?.[k + 'Haft'] ?? 0) > 0;
export const oppen = (s: State, t: Tek) => !t.haft || t.haft.every(k => harHaft(s, k));
let HAFT: string[] | undefined;
export function haftSteg(s: State) {
  for (const k of HAFT ??= [...new Set(TEKNIK.flatMap(t => t.haft ?? []))]) if (!harHaft(s, k) && amountOf(s, k) > 0) count(s, k + 'Haft');
}

// hur stor bedriften är att göra byns första av något (steg 16.3.472): den högsta nivån bland teknikerna det kräver, eller
// BEDRIFT.forst när det inte kräver någon
export function tekStorlek(tek?: string | readonly string[]) {
  const niva = (typeof tek === 'string' ? [tek] : tek ?? []).map(k => TEK[k]?.niva ?? 0);
  return Math.max(0, ...niva) || BEDRIFT.forst;
}
// att kunna en teknik (steg 13.10.9): det som är lika för den som kommer på den, lär sig den eller förstår den av något som hänt
function kunna(p: Person, t: Tek) {
  (p.tek ??= {})[t.id] = 1;
  if (p.lar?.tek === t.id) p.lar = undefined; // lärlingen har lärt sig klart och kan själv bli mästare
  if (p.halvminne) { p.halvminne = p.halvminne.filter(k => k !== t.id); if (!p.halvminne.length) p.halvminne = undefined; }
}
// den som kommer på eller lär sig något
export function learn(s: State, p: Person, t: Tek, from?: Person, hur?: 'samtal' | 'bredvid' | 'larling' | 'forelasning' | 'bok') { // hur: hur hen lärde sig, för loggens rad (steg 15.1.117)
  kunna(p, t);
  if (from) { personHand(s, p, 'lart', `Lärde sig ${gora(t)} av ${from.name}.`); loggBer(s, 'l_lart', p.id * 997 + from.id, { ...larFalt(s, p), av: from.name, lara: goraUtan(t), hur, yngreLarare: ageOf(from, s.now) < ageOf(p, s.now) - BERATT.yngreLarare }, 'skill', [p.id, from.id], { slag: 'lar', k: p.id, n: p.name, d: `${from.name}|${gora(t)}` }); return; }
  const first = !s.people.some(q => q !== p && knows(q, t.id)) && !(s.stat?.['tek_' + t.id]);
  count(s, 'tek_' + t.id);
  // nivå 4–5: det episka ögonblicket, en egen rad per teknik (steg 4.2.1.3); annars en berättelse ur mallen
  if (first && t.episk) kronika(s, fyll(t.episk, personFalt(p)), 'episk');
  else if (first) kronikaBer(s, 'k_uppfann', p.id, { ...personFalt(p), teknik: t.namn.toLowerCase(), lara: goraUtan(t), hantverk: t.omr.includes('hantverk'), ung: ageOf(p, s.now) < ALDER.vuxen, effekt: t.effekt, fler: p.fame.filter(x => x.startsWith('Uppfann ')).length }); // vem, vad det betydde och om hen kommit på saker förut (steg 15.1.115)
  // teknikens förklaring står bara när ingen i byn kunnat den förut (steg 16.1.108); annars en rad om att hen också kom på den
  const kunde = living(s).find(q => q !== p && knows(q, t.id));
  if (first) log(s, `${p.name} kom på hur man kan ${goraUtan(t)}. ${t.effekt}`, 'skill', [p.id]);
  else loggBer(s, 'l_kompaOcksa', p.id * 991 + (TEKNIK.indexOf(t) + 1), { ...larFalt(s, p), lara: goraUtan(t), kanNu: !!kunde, kunde: kunde?.name ?? '' }, 'skill', [p.id]);
  personHand(s, p, 'lart', `Kom på hur man kan ${goraUtan(t)}.`); // steg 9.2.107
  if (first) notis(s, 'teknik', `${p.name} kom på hur man kan ${goraUtan(t)}. ${t.effekt}`, [p.id]);
  tanke(p, 'komPa', s.now, { vad: goraUtan(t), v: TEKTAL.kommaPa, tid: TEKTAL.kommaPaTim * HOUR });
  handelse(s, p, 'pahittig', undefined, `hur man kan ${goraUtan(t)}`, undefined, 1, !first); // de som ser det minns hen som påhittig (steg 10.4.9)
  if (first) { minnasFor(p, `Uppfann ${t.namn.toLowerCase()}`, t.niva); allaBarn(s, 'uppfinning', `lärde sig ${gora(t)}`); upplev(s, p, 'egenTeknik', `hur man kan ${goraUtan(t)}`); gudHandelse(s, 'hantverk', `konsten ${gora(t)}, som ${p.name} kom på`); }
}
// en teknik som byn kommer på av sig själv när något har hänt (kornet, ölet, mjödet och komposten): så länge ingen kan den förstår
// alla som kan (kan) den, och första gången skrivs en rad för byn. Ingen har kommit på den själv, så ingen blir påhittig eller
// känd för den (steg 13.10.9). Villkoret för när det händer står hos den som anropar
export function upptack(s: State, t: Tek, kan: (p: Person) => boolean, forsta: string, text: (p: Person) => string) {
  if (living(s).some(p => knows(p, t.id))) return;
  const nya = living(s).filter(kan);
  for (const p of nya) { kunna(p, t); count(s, 'tek_' + t.id); personHand(s, p, 'lart', `Förstod hur man kan ${goraUtan(t)}.`); }
  if (nya.length && forstaGang(s, forsta)) log(s, text(nya[0]), 'world', [nya[0].id]);
}

// sätten (steg 16.2.9): tid-sättet och tillfället i raden, och handlingarna tid-sättet räknar (dess omr, annars radens)
export const tidSatt = (t: Tek) => t.upptack.find((u): u is Extract<Upptack, { slag: 'tid' }> => u.slag === 'tid');
export const tillfalle = (t: Tek) => t.upptack.find((u): u is Extract<Upptack, { slag: 'tillfalle' }> => u.slag === 'tillfalle');
// tillfället när det bara väntar på sakerna i av: det andra (nu) har hänt. Systemet som ger tekniken (brygg.ts) och forsokSaknar läser samma villkor
export const tillfalleNu = (s: State, t: Tek) => { const u = tillfalle(t); return u && (!u.nu || u.nu(s)) ? u : undefined; };
const tidOmr = (t: Tek) => tidSatt(t)?.omr ?? t.omr;
// antalet (steg 16.2.10, raden upptäckterna i TAKTER): varje timme läses varje stat som ett antal-sätt nämner och jämförs med
// värdet förra timmen (s.tekAntal). Första gången sparas bara värdet, så det byn gjort förut räknas inte. Är ökningen d över noll
// och tekniken öppen får varje levande som inte är gäst, är gammal nog och kan kraven framsteg d / antal, så den nyfiknaste och
// klokaste kommer på den först. Medan ingen i byn kommit på den räknas d i tekAntal_<id>
export function antalSteg(s: State) {
  const rader = TEKNIK.flatMap(t => t.upptack.filter((u): u is Extract<Upptack, { slag: 'antal' }> => u.slag === 'antal').map(u => [t, u] as const));
  if (!rader.length) return;
  const forr = s.tekAntal ??= {}, nu: Record<string, number> = {};
  for (const [, u] of rader) nu[u.stat] = s.stat?.[u.stat] ?? 0;
  for (const [t, u] of rader) {
    if (!(u.stat in forr)) continue;
    const d = nu[u.stat] - forr[u.stat];
    if (d <= 0 || !hasMaterial(s, t) || !oppen(s, t)) continue;
    if (!s.stat?.['tek_' + t.id]) count(s, 'tekAntal_' + t.id, d);
    for (const p of living(s)) if (!p.gast && ageOf(p, s.now) >= ALDER.uppfinner && canThink(p, t)) framsteg(s, p, t, d / u.antal);
  }
  for (const k in nu) forr[k] = nu[k];
}
// arbete för tankarna framåt mot det som hör till arbetet (omr). Slagen i SLAG_OMR är områden (Teknikernas passiva sätt): allt
// arbete av slaget hantverk (att tvinna rep, fläta en korg, göra ett redskap) räknas som hantverk, och allt fältarbete av slaget
// odla (staket, fågelskrämma, plantera, slåtter, hagen och djurskötseln) som odla (steg 16.3.316). Med egna räknas en handling
// som själv står i någon tekniks omr bara mot dem: att slakta och rensa ger bara idéer till de tekniker som nämner dem (grillen
// och torkställningen). Andra handlingar ger inga idéer
const OMR = new Set(TEKNIK.flatMap(t => t.omr));
const SLAG_OMR: { [k in NonNullable<ActDef['slag']>]?: { egna?: true } } = { hantverk: { egna: true }, odla: {} };
// området handlingen hör till genom sitt slag (annars handlingen själv), och det den tänker mot (egna gäller)
const omrAv = (act: Act): Act => { const sl = ACTS[act].slag; return sl && SLAG_OMR[sl] ? sl as Act : act; };
const tankOmr = (act: Act): Act => { const sl = ACTS[act].slag; return OMR.has(act) && sl && SLAG_OMR[sl]?.egna ? act : omrAv(act); };
const TANK_OMR: Record<string, Tek[]> = {};
export function thinkWhileWorking(s: State, p: Person, act0: Act, dtSec: number) {
  // byns arbetstimmar i de handlingar som har redskap (steg 16.3.314) eller går fortare vid en station (steg 16.3.548): det ett redskap
  // och en station sparar räknas ur dem (redskapVikt och stationsTid i projekt.ts)
  if (!p.gast && (ACTS[act0].redskap || garFortareVidStation(act0))) { const ny = s.arbTimNy ??= {}; ny[act0] = (ny[act0] ?? 0) + dtSec / HOUR_S; }
  const act = tankOmr(act0);
  if (ageOf(p, s.now) < ALDER.uppfinner) return;
  // raderna med ett tid-sätt vars handlingar har act0 eller act (steg 16.2.9); räknas ut en gång per handling
  const lista = TANK_OMR[act0] ??= TEKNIK.filter(q => !!tidSatt(q) && (tidOmr(q).includes(act0) || tidOmr(q).includes(act)));
  for (const t of lista) framat(s, p, t, dtSec);
}
// tillfället i nar (raden i TEKNIK): p tänker på tekniken id i dtSec sekunder
export function tankePa(s: State, p: Person, id: string, dtSec: number) {
  if (ageOf(p, s.now) >= ALDER.uppfinner) framat(s, p, TEK[id], dtSec);
}
function framat(s: State, p: Person, t: Tek, dtSec: number) {
  if (!canThink(p, t) || !hasMaterial(s, t) || !oppen(s, t)) return;
  // arbetstimmarna medan tekniken är öppen och ingen i byn kommit på den än (npm run teknik, steg 2.12.9)
  if (!s.stat?.['tek_' + t.id]) count(s, 'tekTim_' + t.id, dtSec / HOUR_S);
  framsteg(s, p, t, dtSec / HOUR_S / t.tid * okarFart(s, t));
}
const okarFart = (s: State, t: Tek) => t.okar ? Math.min(TEKTAL.okarMax, 1 + (s.stat?.[t.okar.stat] ?? 0) / t.okar.per) : 1;
// p:s egna arbetstimmar som är kvar till tekniken t (steg 16.3.552): färre för den som kommit längre och för den nyfikna och kloka
export const timmarKvar = (s: State, p: Person, t: Tek) => t.tid * (1 - (p.tek?.[t.id] ?? 0)) / (okarFart(s, t) * tankeFart(s, p));
// så fort p kommer på nytt mot en medelmåttig: nyfikenheten gånger intelligensen (10 är medel)
const tankeFart = (s: State, p: Person) => stat(p, 'nyfikenhet', s.now) / 10 * (stat(p, 'intelligens', s.now) / 10);
// p kommer andel av vägen mot t, gånger nyfikenheten och intelligensen (10 är medel), högst upp till 1, och kan den vid 1
export function framsteg(s: State, p: Person, t: Tek, andel: number) {
  p.tek ??= {};
  const d = Math.min(1 - (p.tek[t.id] ?? 0), andel * tankeFart(s, p));
  p.tek[t.id] = (p.tek[t.id] ?? 0) + d; count(s, 'tekTankt', d);
  if (p.tek[t.id] >= 1) learn(s, p, t);
}

// ---------- experimenten (steg 4.2.1.1) ----------
// Det nya kommer man inte på av sig själv i det vanliga arbetet: den skicklige prövar sig fram vid en station som redan finns.
// Försöket tar en hel sak av materialet och ger ingenting, men för hen närmare tekniken (som framat, räknat i försökstimmar)
const stationForsok = (s: State, t: Tek) => stationerOf(s).find(q => t.forsok!.vid.includes(q.k) && isKlar(q) && framFri(s, q));
// det i receptet som går åt i ett försök: sakerna, inte verktygen, räknat som det som behövs för att komma igång (igang)
const forbrukas = (t: Tek) => [...new Set(Object.keys(recept(t.id)?.av ?? {}).flatMap(k => igang(k, t.id)))].filter(k => !isTool(k));
// tekniken går att komma på med försök just nu: den har en försöksplats, inget tillfälle, och är öppen
const provbar = (s: State, t: Tek): t is Tek & { forsok: NonNullable<Tek['forsok']> } => !!t.forsok && !tillfalle(t) && oppen(s, t);
// p är gammal nog, kan kraven men inte tekniken, och är skicklig nog
const duger = (s: State, p: Person, t: Tek) => ageOf(p, s.now) >= ALDER.uppfinner && canThink(p, t) && p.skill[t.forsok!.skill] >= TEKTAL.forsokSkill;
// försökets värde för byn, 0 till 1: den nyfiknaste som kunde pröva, som i valet (forsokChans)
const forsokVarde = (s: State, t: Tek, matDygn: number, vedDygn: number, kan = duger) => Math.min(1, living(s).reduce((b, p) => !p.gast && kan(s, p, t) ? Math.max(b, forsokChans(s, p, matDygn, vedDygn) / TEKTAL.forsokChans) : b, 0));
const kanForsoka = (s: State, p: Person, t: Tek) => provbar(s, t) && duger(s, p, t) && hasMaterial(s, t) && (r => !r.length || r.some(k => getable(s, p, k) >= 1))(forbrukas(t)) && (!t.forsok.vid.length || !!stationForsok(s, t));
// p kunde komma på tekniken om materialet fanns: genom ett av de andra sätten, eller genom försöket med färdigheten det kräver
const kundeKomma = (s: State, p: Person, t: Tek) => ageOf(p, s.now) >= ALDER.uppfinner && canThink(p, t) && (t.upptack.length > 0 || p.skill[t.forsok!.skill] >= TEKTAL.forsokSkill);
// det teknikerna väntar på (steg 15.1.216 och 16.3.459): tekniker som någon i byn kunde komma på men där materialet saknas
// (hasMaterial, och det tillfället väntar på). Det räknas som projektens brist (projektSaknarRakna i projekt.ts), med samma värde som
// försöken (forsokVarde). Ett försök tar en av varje sak som går åt; annars räcker det att saken finns, hur många tekniker som än
// väntar på den, och av ett frö så många som går att så nu
export function forsokSaknar(s: State, matDygn: number, vedDygn: number): { k: string; n: number; b: number }[] {
  const ut = new Map<string, { k: string; n: number; b: number; prov: number }>();
  const lagg = (k: string, n: number, prov: number, b: number) => { const r = ut.get(k) ?? { k, n: 0, b: 0, prov: 0 }; r.prov += prov; r.n = Math.max(r.n, n, r.prov); r.b = Math.max(r.b, b); ut.set(k, r); };
  for (const t of TEKNIK) {
    if (!oppen(s, t)) continue;
    const nu = tillfalleNu(s, t);
    if (!nu && tillfalle(t) && t.upptack.length < 2) continue; // tillfället är enda sättet, och det kommer inte än vad byn än skaffar
    const till = nu?.av?.filter(k => !harSak(s, k)) ?? [], utan = !hasMaterial(s, t);
    if (!utan && !till.length) continue;
    const b = forsokVarde(s, t, matDygn, vedDygn, kundeKomma);
    if (b <= 0) continue;
    if (utan && provbar(s, t) && living(s).some(p => !p.gast && duger(s, p, t))) for (const k of forbrukas(t)) lagg(k, 1, 1, b);
    else for (const k of [...utan ? forbrukas(t).filter(k => !harSak(s, k)) : [], ...till]) lagg(k, Math.max(1, froAttSa(s, k)), 0, b);
  }
  return [...ut.values()];
}
// så många av k byn har bruk för medan en teknik väntar på det (steg 16.3.552): byn behåller det som gör tekniken möjlig att komma på, som linfröna
// medan ingen kan linet, i stället för att sälja det den köpt för teknikens skull. Lika många som när det fattas (forsokSaknar)
const vantasPa = new Map<string, Tek[]>();
export function teknikBruk(s: State, k: string) {
  const teks = vantasPa.get(k);
  if (!teks || amountOf(s, k) < TEKTAL.materialMin) return 0; // det som fattas är teknikernas brist (forsokSaknar)
  const byar = living(s).filter(p => !p.gast);
  return teks.some(t => oppen(s, t) && !byar.some(p => knows(p, t.id)) && byar.some(p => kundeKomma(s, p, t))) ? Math.max(1, froAttSa(s, k)) : 0;
}
// raderna i registret, när recepten är laddade (steg.ts)
export function teknikBruken() { for (const t of TEKNIK) for (const k of forbrukas(t)) { if (!vantasPa.has(k)) { vantasPa.set(k, []); nyttVarubruk(k, s => teknikBruk(s, k)); } vantasPa.get(k)!.push(t); } }
// försöken som väntar på en plats (steg 16.3.486): tekniker som ingen i byn kan men någon kunde pröva fram om en station av en av
// sorterna vid stod där. Materialet finns eller går att skaffa (kan, samma fråga som för projekten i stationsvarde.ts). En som kan prövas utan station eller vid en station byn redan har väntar inte.
// Med ett annat sätt på raden (upptack) kan byn komma på den ändå, och den räknas till hälften
export function forsokUtanPlats(s: State, matDygn: number, vedDygn: number, kan: (m: string) => boolean): { id: string; vid: readonly string[]; b: number }[] {
  const ut: { id: string; vid: readonly string[]; b: number }[] = [], byar = living(s).filter(p => !p.gast), har = new Set(stationerOf(s).filter(isKlar).map(q => q.k as string));
  for (const t of TEKNIK) {
    if (!provbar(s, t) || !t.forsok.vid.length || t.forsok.vid.some(k => har.has(k)) || byar.some(p => knows(p, t.id))) continue;
    const b = forsokVarde(s, t, matDygn, vedDygn);
    if (b > 0 && materialOf(t).every(g => g.some(kan))) ut.push({ id: t.id, vid: t.forsok.vid, b: t.upptack.length ? b / 2 : b });
  }
  return ut;
}
// hur ofta (steg 4.2.1.2): sedvanan mot nya sätt (seden nyfikenhet, Förnyelse – Tradition) och personens nyfikenhet. Bara när
// byn har ett överskott av mat och ved (matDygn, vedDygn); farorna avgörs i valet (val.ts), där de går före
// överskottet (steg 10.2.43): 0 utan mat och ved, 1 när maten räcker TROSKEL.forsokMat dygn och veden TROSKEL.forsokVed, däremellan efter det som räcker kortast
export const overskott = (matDygn: number, vedDygn: number, mat = TROSKEL.forsokMat, ved = TROSKEL.forsokVed) => Math.max(0, Math.min(1, matDygn / mat, vedDygn / ved));
export const forsokChans = (s: State, p: Person, matDygn: number, vedDygn: number) => overskott(matDygn, vedDygn) * TEKTAL.forsokChans * provaLust(s, p);
// hur gärna p prövar något nytt: 1 för en medelmåttigt nyfiken i en by utan sed åt något håll. Arbetet mot en teknik som inte ger byn
// något den saknar väger lika (tekArbete i val.ts, steg 16.3.552), men utan överskottet
export const provaLust = (s: State, p: Person) => Math.max(0, 1 + (s.seder?.v.nyfikenhet ?? 0) * TEKTAL.forsokSed) * stat(p, 'nyfikenhet', s.now) / 10;
// vad p kan pröva sig fram till nu, och var: den teknik hen kommit längst mot (så att försöken samlas på en sak)
export function forsokVal(s: State, p: Person): { id: string; spot?: { x: number; y: number }; min: number } | undefined {
  let bast: Tek | undefined;
  for (const t of TEKNIK) if (kanForsoka(s, p, t) && (!bast || (p.tek?.[t.id] ?? 0) > (p.tek?.[bast.id] ?? 0))) bast = t;
  if (!bast) return undefined;
  const st = bast.forsok!.vid.length ? stationForsok(s, bast) : undefined;
  return { id: bast.id, spot: st && vidStation(st), min: TEKTAL.forsokMin };
}
// det som hämtas till försöket (HAMTAS, hamtning.ts): en av det som går åt, det byn har mest av
// materialet till försöket som p får ta (getable1, samma fråga som hämtningen): det byn har mest av bland dem. Finns inget sådant prövar hen med det som finns vid platsen
export const forsokHamtas = (s: State, p: Person, tk: Task) => { const t = tk.tool ? TEK[tk.tool] : undefined, k = t?.forsok ? forbrukas(t).filter(q => getable1(s, p, q) >= 1).sort((a, b) => amountOf(s, b) - amountOf(s, a))[0] : undefined; return k ? { [k]: 1 } : undefined; };
export function forsokSteg(s: State, p: Person, tk: Task, dtSec: number) {
  const t = tk.tool ? TEK[tk.tool] : undefined;
  if (!t?.forsok) return;
  if (!canThink(p, t)) { tk.until = Math.min(tk.until, s.now); return; } // hen kan det redan (någon lärde hen under tiden): försöket slutar
  count(s, 'forsokTim', dtSec / HOUR_S); // försökstimmarna räknas här och inte i tekTim_, som bara har de passiva timmarna (steg 16.2.14)
  if (!hasMaterial(s, t) || !oppen(s, t)) return;
  framsteg(s, p, t, dtSec / HOUR_S / t.tid * TEKTAL.forsokFart * rivalFlit(p, tk.act));
}
export function forsokKlar(s: State, p: Person, tk: Task) {
  const t = tk.tool ? TEK[tk.tool] : undefined;
  if (!t?.forsok) return;
  const kan = forbrukas(t).filter(k => getableHar(s, p, k) >= 1); // det hen bär dit och det hen kan få inom räckhåll (steg 11.1.74, 16.3.497)
  if (kan.length) takeMaterial(s, p, kan[Math.floor(rnd(s, 'kunskap', p) * kan.length)], 1); // materialet går åt, och inget blir kvar (latrinen tar inget: en grop som grävs igen)
  count(s, 'forsok'); count(s, 'forsok_' + t.id);
}

// Förbättra är aldrig tom (steg 6.1.18): det arbete där p kan komma på en öppen teknik (kraven kan hen, materialet finns), den som är
// värd mest för byn (varde, steg 16.3.552), och av lika värda den hen kommit längst mot. Bara arbete som ok godtar (det vanliga arbetet i val.ts); inte tekniker med ett eget tillfälle (nar)
// eller som bara kommer av försök
export function tekArbete(s: State, p: Person, ok: (a: Act) => boolean, varde: (t: Tek) => number = () => 0): { act: Act; t: Tek; v: number } | undefined {
  let bast: { act: Act; t: Tek; v: number } | undefined;
  for (const t of TEKNIK) {
    if (!tidSatt(t) || !canThink(p, t) || !hasMaterial(s, t) || !oppen(s, t)) continue;
    const act = tidOmr(t).find(ok);
    if (!act) continue;
    const v = varde(t);
    if (!bast || v > bast.v || v === bast.v && (p.tek?.[t.id] ?? 0) > (p.tek?.[bast.t.id] ?? 0)) bast = { act, t, v };
  }
  return bast;
}

// hur fort p lär sig av någon annan eller ur en bok: larBas + intelligens / 20. Samma tal i samtalet, bredvid, som lärling, på
// föreläsningen (framtradande.ts) och ur handboken (skrift.ts)
export const larTakt = (s: State, p: Person) => TEKTAL.larBas + stat(p, 'intelligens', s.now) / 20;

// i samtal lär den som kan något ut det, och den som lyssnar lär sig fortare ju intelligentare hen är
export function teach(s: State, a: Person, b: Person, slag: SamtalDef, mer = 1) { // mer: mentorn lär ut mer (relationer.ts)
  if (!a.tek || ageOf(b, s.now) < ALDER.lar) return;
  for (const t of TEKNIK) {
    if (t.niva > TEKTAL.larNiva || !knows(a, t.id) || knows(b, t.id) || !t.krav.every(k => knows(b, k))) continue; // nivå 3 och uppåt lärs inte i prat (steg 4.2.3.1)
    if (rnd(s, 'kunskap', a) > TEKTAL[slag.lar ?? 'larChans'] * mer) continue;
    lartUt(s, a, b);
    delade('teknik', t.id, goraUtan(t)); // vad man gör med tekniken: "göra flintspjut", "stifta lagar" (steg 12.1.118) // samtalets ämne (steg 3.9.5)
    b.tek ??= {};
    const d = Math.min(1 - (b.tek[t.id] ?? 0), TEKTAL.larFramsteg * larTakt(s, b));
    b.tek[t.id] = (b.tek[t.id] ?? 0) + d; count(s, 'tekLart', d);
    if (b.tek[t.id] >= 1) learn(s, b, t, a, 'samtal');
  }
}

// ---------- att arbeta bredvid och lärlingen (steg 4.2.3.2–4.2.3.4) ----------
// Nivå 3 lär man sig av den som kan och arbetar med samma sak nära en. Nivå 4–5 bara som lärling hos en mästare: den som kan
// tekniken (den som kom på den är den första) har en lärling i taget. Lärlingen lär sig i sitt arbete med det tekniken hör till
// så länge mästaren lever i byn, och går till mästaren och arbetar bredvid när hen arbetar med det (laraVal). En teknik med ett
// eget tillfälle (nar) på nivå 4–5, som öl, mjöd och gödsel, lär sig den som fått kraven senare också som lärling (fynd 277)
const BREDVID = TEKNIK.filter(t => t.niva >= 3 && (!tillfalle(t) || t.niva >= 4));
const BREDVID_OMR: Record<string, Tek[]> = {};
const arbetarMed = (q: Person, t: Tek) => q.task?.phase === 'do' && (t.omr.includes(q.task.act) || t.omr.includes(omrAv(q.task.act)));
const nara = (p: Person, q: Person) => Math.hypot(p.x - q.x, p.y - q.y) <= TEKTAL.bredvidAvst;
export function arbetaBredvid(s: State, p: Person, tk: Task, dtSec: number) {
  if (tk.phase !== 'do' || ageOf(p, s.now) < ALDER.lar) return;
  const act = tankOmr(tk.act);
  // lärlingen som sitter bredvid mästaren (lara) lär sig sin egen teknik, vilket område den än hör till (fynd 298)
  const lista = tk.act === 'lara' && p.lar && BREDVID.includes(TEK[p.lar.tek]) ? [TEK[p.lar.tek]] : BREDVID_OMR[tk.act] ??= BREDVID.filter(q => q.omr.includes(tk.act) || q.omr.includes(act));
  for (const t of lista) { // teknikerna i området, uträknade en gång per område
    if (!canThink(p, t)) continue;
    const mastare = t.niva >= 4;
    if (mastare && p.lar?.tek !== t.id) continue;
    const m = mastare ? byId(s, p.lar!.av) : undefined;
    const vid = mastare ? (m && alive(m) ? m : undefined)
      : s.people.find(q => q !== p && paKartan(q) && knows(q, t.id) && arbetarMed(q, t) && nara(p, q));
    if (!vid) continue;
    p.tek ??= {};
    const d = Math.min(1 - (p.tek[t.id] ?? 0), dtSec / HOUR_S * rivalFlit(p, tk.act) / (mastare ? TEKTAL.larlingTim : TEKTAL.bredvidTim) * larTakt(s, p));
    p.tek[t.id] = (p.tek[t.id] ?? 0) + d; count(s, mastare ? 'tekLarling' : 'tekBredvid', d);
    if (p.tek[t.id] >= 1) { learn(s, p, t, vid, mastare ? 'larling' : 'bredvid'); if (mastare) count(s, 'larlingKlar'); }
  }
}
// lärlingen går till mästaren när hen arbetar med tekniken (valet i val.ts) och arbetar bredvid så länge mästaren håller på
export function laraVal(s: State, p: Person): { m: Person; spot: { x: number; y: number }; min: number } | undefined {
  if (!p.lar) return undefined;
  const m = byId(s, p.lar.av), t = TEK[p.lar.tek];
  if (!m || !alive(m) || !m.task || !arbetarMed(m, t)) return undefined;
  const kvar = (m.task.until - s.now) / MIN;
  if (kvar < TEKTAL.laraMin) return undefined;
  const x = inMap(m.x + TEKTAL.laraSida, m.y) ? m.x + TEKTAL.laraSida : m.x - TEKTAL.laraSida; // bredvid mästaren, på andra sidan vid kartans kant
  return { m, spot: { x, y: m.y }, min: Math.min(kvar, TEKTAL.laraMax) };
}
// färdigheten en teknik hör till (steg 13.9.7): försökets, annars den första färdighet som handlingarna i omr övar
// (fardighet eller ovar i ACTS), annars hantverket
export const tekSkill = (t: Tek): Skill => t.skill ?? t.forsok?.skill ?? t.omr.map(a => ACTS[a as Act]?.fardighet ?? ACTS[a as Act]?.ovar).find(Boolean) ?? 'hantverk';
// färdigheten hantverket i uppgiften tk övar (steg 13.9.7): handlingens färdighet i ACTS; lärlingen övar mästarens färdighet
// (teknikens), och den som prövar sig fram teknikens
export function hantSkill(p: Person, tk: Task): Skill {
  if (tk.act === 'lara' && p.lar && TEK[p.lar.tek]) return tekSkill(TEK[p.lar.tek]);
  if (tk.act === 'forsok' && tk.tool && TEK[tk.tool]) return tekSkill(TEK[tk.tool]);
  return ACTS[tk.act]?.fardighet ?? 'hantverk';
}
// varje timme: en mästare utan lärling tar sig en. Hen lär ut den av sina tekniker som färst kan, till den som är skickligast
// i färdigheten och har kommit längst (kraven ska hen kunna). Den som redan är lärling hos någon väljs inte
export function stepLarlingar(s: State) {
  const ppl = living(s);
  for (const p of ppl) if (p.lar && !ppl.some(m => m.id === p.lar!.av)) halvminne(s, p); // mästaren har flyttat
  // hur många som kan varje teknik, räknat en gång per teknik (steg 12.1.104): ingen lär sig något medan lärlingarna väljs
  const kunniga = new Map<string, number>(), antal = (id: string) => { let n = kunniga.get(id); if (n === undefined) kunniga.set(id, n = ppl.filter(q => knows(q, id)).length); return n; };
  for (const m of ppl) {
    if (ageOf(m, s.now) < ALDER.uppfinner || ppl.some(q => q.lar?.av === m.id)) continue;
    const tek = TEKNIK.filter(t => t.niva >= 4 && knows(m, t.id)).sort((a, b) => antal(a.id) - antal(b.id));
    for (const t of tek) {
      const sk = tekSkill(t), poang = (q: Person) => q.skill[sk] + (q.tek?.[t.id] ?? 0) * 10 + (m.anst?.arb === 'undervisning' && m.anst.mal === q.id ? 100 : 0); // den som betalar för undervisningen går före (steg 14.1.4)
      const c = ppl.filter(q => q !== m && !q.lar && ageOf(q, s.now) >= ALDER.uppfinner && canThink(q, t)).sort((a, b) => poang(b) - poang(a) || a.id - b.id)[0];
      if (!c) continue;
      c.lar = { av: m.id, tek: t.id }; count(s, 'larling');
      log(s, `${c.name} blev lärling hos ${m.name} för att lära sig ${goraUtan(t)}.`, 'skill', [c.id, m.id]);
      break;
    }
  }
}
// lärlingen som miste sin mästare innan hen lärt sig klart: det hen hunnit lära sig blir ett halvminne, som gör det lättare att
// komma på det igen genom försök eller att lära sig klart hos en annan mästare
function halvminne(s: State, p: Person) {
  const id = p.lar!.tek; p.lar = undefined;
  if ((p.tek?.[id] ?? 0) > 0) { (p.halvminne ??= []).includes(id) || p.halvminne.push(id); count(s, 'halvminne'); }
}
// står tekniken i en handbok i byn (skrift.ts, steg 16.3.230)?
const iHandbok = (s: State, id: string) => tingOf(s).some(t => t.delar?.some(k => k.tek === id));
// när någon dör (die i liv.ts): lärlingen får ett halvminne, och det som ingen annan i byn kan nu skrivs i krönikan som förlorat.
// Det som står i en handbok är inte förlorat: om det skriver runstenTimme (skrift.ts) att konsten står kvar i boken
export function kunskapDod(s: State, p: Person) {
  const ppl = living(s);
  const larling = ppl.filter(q => q.lar?.av === p.id), borta = TEKNIK.filter(t => knows(p, t.id) && !ppl.some(q => knows(q, t.id)) && !iHandbok(s, t.id));
  const halv = larling.filter(q => borta.some(t => t.id === q.lar!.tek) && (q.tek?.[q.lar!.tek] ?? 0) > 0);
  for (const q of larling) halvminne(s, q);
  if (!ppl.length || !borta.length) return; // byn dör ut, eller någon annan eller en handbok kan det
  count(s, 'tekForlorad', borta.length);
  const konst = och(borta.map(t => gora(t))); // "att odla och att leda byn"
  kronikaBer(s, 'k_konstDog', p.id, { ...personFalt(p), ord: borta.length > 1 ? 'konsterna' : 'konsten', konst, halv: halv.length ? ` ${lista(halv.map(q => q.name))} hade inte lärt sig klart och mindes det bara till hälften.` : '' });
}
