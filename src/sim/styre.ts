import type { GruppVikter } from './grupper';
import { FANG, fangelseDygn, fangelseLedigt, satHardStraff, satt } from './fangelse';
import { han, heltOrd, honom, slaktOrd } from './ord';
import { ALDER, REL, ageOf, alive, byId, count, franMitt, isKin, isParent, living, log, relKey, stat, vuxnaOf } from './folk';
import { LAGAR, efterlevs, lagForBrott, straffNu, straffSteg, tasUppKvall } from './lagar';
import type { Lag } from './lagar';
import { ROST, FRAGOR, ickeKrigare, rostaOm, missnojd, missnojeLatt, missnojeNoll, missnojeStrafft, missnojeTimme, oppnaSed, rostKvall, seOverMinistrar, vikter } from './rost';
import type { Fraga, Fraktion, Omrostning, Rost } from './rost';
import { kartStridBorja, stridPagar } from './kartstrid';
import { EFTER } from './efterstrid';
import { KYRKA, kyrkaKvall, overstePrast, budHindrar } from './kyrka';
import { dopKvall } from './bynamn';
import { ARSTIDER, Fyllning, berattelse, fyll, kronikaBer, och, personFalt, valjVariant } from './berattelser';
import { skada } from './halsa';
import { SJUKDOMAR, isSick } from './sjukdom';
import { die, leave } from './liv';
import { moodOf } from './humor';
import { clamp } from './slump';
import { DAY, HOUR, Person, State } from './typer';
import { balans } from './balans';
import { BYN } from './egendom';
import { grundvarde } from './varde';
import { sakNamn } from './saker';
import { ownMove, ownsAmount } from './lager';
import { rnd } from './slump';
import { UPPV, upplev, barnTill } from './uppvaxt';
import { foodOf } from './lager';
import { radKrok } from './radtal';
import { ambeteKrok, sattFlyttSkal } from './flyttskal';
import { kronika } from './historik';
import { Sed, drarSed, duty, influence } from './seder';
import { knows } from './teknik';
import { Bevis, HANDELSER, HandelseTyp, INTRYCK, allmant, anseende, asiktOm, handelse, ryktbarhet, styrka, vittnen } from './rykten';
import { ISTID, ageIndex, dygnKvarAvIstid, dygnTillIstid, hourOf, isLight, kallTid } from './tid';
import { foodDays } from './ekonomi';
import { temperature, vaderNu } from './vader';
import { notis } from './notiser';
import { homeless } from './byggnader';
import { bitsOf, housesOf } from './byggnad';
import { harStation } from './stationer';
import { tecken, troOf } from './religion';
import { lagGaller } from './lagar';
import { planKlar } from './troshus';
import { dagNr } from './tid';
import { prastOf, prastSort } from './kult';
import { tanke } from './tankar';
import { onskatDygn } from './forradsmal';
import { vaktAntalKrok } from './dagsarbete';
import { hanTillat } from './framtradande';

// Styret (steg 3.5, "Ledarskap och makt" i designdokumentet).
// Ledarskap är en teknik som man kommer på och lär ut i samtal (teknik.ts). Bara den som kan den kan bli ledare: när byn har
// minst LED.vuxna vuxna väljs den mest omtyckta med hög karisma av dem som kan tekniken och inte har dåligt anseende. Dör ledaren
// väljs nästa på samma sätt; kan ingen vuxen tekniken har byn ingen ledare, och påbuden upphör (en by kan glömma ledarskapet).
// Den första ledaren låser upp den första vågskålen, seden Allmogen – Envälde (seder.ts). Ledaren drar sederna med ungefär
// en tredjedel av byns vikt, mer vid Envälde och hög legitimitet. Legitimiteten räknas ur folkets stöd, framgångarna (vunna
// strider och fler invånare) och vintrarna byn klarat, och sjunker av orättvisa straff; den sparas inte. Påbuden (matlager, vedlager, torkat) kommer ur ledarens
// personlighet och ses över en gång per årstid; straffen delas ut på kvällen för det ledaren sett eller hört som rykte.
//
// Ur den långa kodkartan (steg 16.1.47):
// `ledarVikt` (ledarens vikt i sederna). Titlarna i registret `TITLAR` (steg 3.10.18; Kung eller Drottning, Jarl,
// Järnhanden, Krigshövding, Hövding, Storjägare, Den vise, Byfader eller Bymoder, Äldste, Ålderman, ett namn för män och
// ett för kvinnor) och styrelseformerna i `FORMER` (Hövdingadöme, Folkting): den första raden som passar. Fliken är
// ui/flikar/styre.ts. Balanstalen i `LED`, `PAB` och `STR`.

// ---------- balanstal (regel 8) ----------
export const LED = balans('ledare', {
  wSatt: 0.1, wFram: 0.1, // hur ledaren tillsattes och framgångarna i legitimiteten (steg 8.3.9)
  svag: 0.35, // under den här legitimiteten säger beskrivningen att allt fler är missnöjda med ledaren (steg 15.1.115)
  vunna: 3, vaxt: 12, // så många vunna strider, och så många fler invånare, ger full framgång
  egenRost: 40, // så mycket man tycker om sig själv i valet
  vuxna: 6, // en ledare väljs först när byn har minst så här många vuxna ...
  anseende: 0, // ... bland dem som kan ledarskap och inte har ett anseende under detta (rykten.ts)
  karisma: 2, // valet: stödet (relationen till de andra vuxna, -100 till 100) plus karisman gånger så här mycket
  // titlarna (steg 3.10.18): Kung eller Drottning och Jarl från så här många invånare och så här mycket Envälde
  kungFolk: 60, kungRang: 0.85, jarlFolk: 30, jarlRang: 0.6,
  jarnHard: 1.6, jarnLeg: 0.3, // Järnhanden: hårdheten utan humöret (straff) minst så här, och legitimiteten under så här
  krig: 3, // Krigshövding: vargjakter och strider med vargar under ledarens tid, minst så här många
  vis: 14, // Den vise: intelligens minst så här
  faderStod: 0.75, faderEmp: 14, // Byfader eller Bymoder: stödet (legitimiteten) och empatin minst så här
  hovding: 0.35, // styrelseformen är ett hövdingadöme från så här mycket Envälde
  // ledarens vikt i sederna: byns vikt gånger sedVikt × (1 + sedRang × Envälde) × (sedLegBas + legitimiteten)
  sedVikt: 0.5, sedRang: 1, sedLegBas: 0.5,
  // legitimiteten (0 till 1): stödet (0,5 + snittrelationen / 200) gånger wStod och vintrarna (högst vintrar) gånger wVint,
  // plus hur ledaren tillsattes och framgångarna, minus orättvisan
  wStod: 0.6, wVint: 0.2, vintrar: 2,
  slitVintrar: 6, // efter LED.vintrar vintrar nöts makten: vintrarnas del gånger exp(-(vintrar - vintrar) / slitVintrar) (steg 15.1.128)
  missStod: 0.5, // stödet sjunker med så här mycket gånger byns missnöje, vägt med inflytandet (steg 15.1.128)
  orattDygn: 3, // orättvisan bleknar med en tidskonstant på så här många dygn
  wMiss: 0.5, // byns missnöje (snittet efter inflytandet) drar så här mycket av legitimiteten (steg 15.1.161)
  tanke: 0.04, // ledaren mår så här mycket bättre (tanken Leder byn)
});
export const PAB = balans('pabud', {
  andel: 0.5, // ledarens del av påbuden: andel × (legBas + legitimiteten) × (1 + rang × Envälde), högst max
  legBas: 0.5, rang: 1, max: 0.8,
  hanEmp: 10, hanDiv: 4, // hånet: ledarens åsikt är (empatin - hanEmp) / hanDiv, från -1 (förbjudet) till 1 (fritt)
  plan: 0.4, // inför och under istiden lägger en intelligent ledare (intelligens över 10) till så här mycket per steg (6) på lagren
  // arbetsordningen (steg 6.1.19): Bygg före allt. Ledarens åsikt = byggUtan × andelen utan sovplats under tak − 1 (från -1 till 1);
  // påbudet över 0 är chansen att bygget (raden Tak) går före Försörjningen
  byggUtan: 2,
  // Samla för vintern: påbudet över 0 ger maten och veden så här många fler arbetare per steg (påbudet 1 = ×(1 + hander))
  hander: 1,
  // påbudet om tystnad (steg 10.4.10): ledarens åsikt = −det hen tycker om personen / 100 × tystOp + (tystEmp − empatin) / tystDiv,
  // från 0 till 1, om den hen tycker sämst om bland de tystTopp som byn talar mest om. Påbudet gånger tystMax är hur mycket mer
  // sällan minnen om personen berättas, mindre ju mer den som berättar tyckte om hen
  tystOp: 1, tystEmp: 10, tystDiv: 10, tystTopp: 3, tystMax: 0.9,
  // Utfärder (steg 11.8.15, resa.ts): ledarens åsikt = ((nyfikenheten + modet) / 2 − 10) / utfarDiv, från -1 till 1; påbudet
  // gånger utfarMax flyttar vikten för resor (1 + påbudet × utfarMax)
  utfarDiv: 5, utfarMax: 0.5,
  hallning: 1 / 3, // en åsikt längre än så här från noll blir en hållning åt det hållet (utfärderna, steg 12.1.27)
  // påbudens lägen (steg 15.4.1): talet ändras i steg om så här mycket. Åsikten om ett påbud som svarar på ett läge är bristVikt × bristen
  // plus forsVikt × försiktigheten (−1 till 1); ett påbud utan eget allvar har allvaret allvar (prioriteten = stegets längd × allvaret)
  steg: 0.25, bristVikt: 0.7, forsVikt: 0.3, allvar: 0.5,
  // hersirens påbud (steg 15.4.2): Vapenandelen gör vapnens värde i projekten 1 + vapen × påbudet gånger så stort, och Mönstring
  // poängen för att öva vid träningsdockan och bågmålet 1 + monstring × påbudet gånger så stor (15.5.1)
  vapen: 0.6, monstring: 0.6,
  // Påbud som säger inte (steg 15.4.3): poängen för det förbjudna blir 1 − lyder × styrkan × lydnaden gånger så stor. Lydnaden är
  // pliktkänslan gånger hur väl byn lyder, som utan lagen om påbuden är legitimiteten gånger lydLeg
  lyder: 0.85, lydLeg: 0.6,
  // förvaltarens påbud (steg 15.4.3): Ransonering flyttar gränsen för att äta till 1 − ranson × påbudet av den vanliga; Handel över noll
  // gör poängen för att handla 1 + handel × påbudet gånger så stor. Bristen för Ransonering är full i istiden och noll ransonFore dygn före
  ranson: 0.4, handel: 0.5, ransonFore: 2,
  // översteprästens påbud (steg 15.4.4): på helgdagen blir arbetets poäng 1 − helgArbete × påbudet och fritidens 1 + påbudet gånger så stor
  // (fullt för de troende, gånger lydnaden för de andra); på fastedagen säger påbudet inte om att äta innan mättnaden sjunkit till
  // 1 − fasta av den vanliga gränsen. helgDagar och fastaDagar: dagarna i veckan (efter trons dag) för den första och den andra dagen
  helgArbete: 0.5, fasta: 0.5,
  lakeBrist: 4, karMin: 2, karAndel: 0.15, // den läkekunniges påbud (steg 15.4.6): bristen för Läkemedlen och Karantän
  karNara: 6, // så nära (rutor) en som syns vara sjuk i en smittsam sjukdom gäller Karantänen (steg 16.1.74)
  byggSort: 0.5, rivTid: 0.5, // byggmästarens påbud (steg 15.4.7): Byggordningen och Riv det förfallna (tiden innan ett tomt hus rivs 1 − rivTid × påbudet)
  gasterIn: 0.4, // Gäster och främlingar (steg 15.4.8)
  holmFran: 0.5, // Förbud mot fejd: från Tillåten till så här säger påbudet inte om slagsmålen, och därifrån till Förbjuden sjunker holmgångens vikt till noll (steg 15.4.5)
});
export const FORM = balans('form', {
  starkt: 0.7, lut: 0.25, mitt: 0.1, // gränserna mellan styrelseformerna, i sederna (steg 8.3.7)
});
export const TRON = balans('tron', {
  minister: 40, // vid Envälde väger en minister så här mycket mer än relationen när ledaren utser sin efterträdare
  prast: 0.4, // så här mycket Andlig ger att översteprästen utser (steg 8.6.16)
  arv: 0.3, // så här mycket Härkomst ger arv (steg 8.3.6)
  utse: 0.4, // ... så här mycket Envälde att ledaren utser sin efterträdare
  strid: 0.4, // ... så här mycket Fejd en strid om makten
  duglig: 0.8, // den som når så stor del av den dugligastes förstånd och karisma duger att leda (följderna, steg 15.1.159)
  kris: 0.15, // två sätt väger ungefär lika mycket: mindre än så här skiljer, och olika kandidater ger en tronföljdskris
  sattTom: 0.2, // ... och när sättet sederna vill ha inte gav någon och byns röst fick avgöra, så här mycket mer
  sattFel: 0.3, // en ledare som kom till makten på ett sätt sederna inte godtar börjar med så här mycket av den delen av legitimiteten
  krisMiss: 0.15, // tronföljdskrisen gör byn så här missnöjd
});
export const STR = balans('straff', {
  holmgang: 0.5, // vid så här mycket Fejd avgörs tvister med holmgång (steg 8.4.7)
  tingRost: 0, // vid så här lite Envälde avgör byn skulden i en omröstning
  vardDygn: 5, // straffet Ingen vård (steg 9.5.30) varar så här många dygn (år i spelet)
  tjanstDygn: 2, // samhällstjänsten varar så här många dygn (år i spelet)
  bot: 5, // så många saker betalas i böter när den dömde inte äger något redskap
  dygn: 2, // ledaren dömer för det som hänt de senaste så här många dygnen
  timme: 20, // på kvällen vid den här timmen
  rang: 1, // hårdheten: 1 + rang × Envälde + empati × (10 - empatin) / 10 + humor × (0,5 - humöret), mellan min och max
  empati: 0.3, humor: 0.4, min: 0.3, max: 2.5,
  agg: 0.3, // ... plus agg × (aggressionen − 10) / 10 (steg 3.7.6)
  nara: 0.7, // sina nära (partner, släkt, goda vänner) straffar ledaren så här mycket mildare
  skam: 0.3, slag: 0.6, utvis: 0.9, // straffet: från så här mycket (händelsens vikt gånger hårdheten) skam, slag och utvisning
  slagRang: 0.2, utvisRang: 0.4, // ... slag bara från så här mycket Envälde, och utvisning bara för dråp och från så här mycket
  skamDygn: 1, // skammen: inte äta vid bordet eller sitta vid elden med de andra så här länge
  tanke: 0.06, tankeDygn: 1, // den straffade mår så här mycket sämre per steg i straffet
  slagG: 0.15, // slaget ger ett blåmärke med så här stor svårighet
  familjOp: 12, // ett orättvist straff: den straffades familj tycker så här mycket sämre om ledaren ...
  straffadOp: 8, // ... och den straffade så här mycket sämre
  oratt: 0.08, // ... och legitimiteten sjunker så här mycket (bleknar, LED.orattDygn)
  hord: 0.5, // de som ser straffet hör om brottet med så här stor del av händelsens vikt
  sparas: 30, // så här många rättegångar sparas (steg 3.10.17), de äldsta glöms
});

// ---------- registren ----------
// titlarna (bara text, steg 3.10.18), i den ordning de prövas: den första som passar vinner. namn = [mannens, kvinnans].
// Titeln väljs när ledaren väljs och ses över varje årstid när påbuden sätts. Präst och schaman hör till religionen
interface TitelLage { vuxna: Person[]; folk: number; rang: number; leg: number; stod: number; hard: number; krig: number }
// kort och om (steg 10.2.59): några ord om rollen, och mer när man trycker på den. Titeln säger hur ledaren fick sin plats och vad
// folket kallar hen; vem som bestämmer står bara i styrets form (FORMER), så att texterna inte säger emot varandra (steg 11.1.27)
const TITLAR: { namn: [string, string]; kort: string; om: string; passar: (s: State, p: Person, x: TitelLage) => boolean }[] = [
  { namn: ['Kung', 'Drottning'], kort: 'leder ett stort folk', om: 'Fick sin plats genom sin höga rang i en stor by, och folket kallar ledaren så.', passar: (_s, _p, x) => x.folk >= LED.kungFolk && x.rang >= LED.kungRang },
  { namn: ['Jarl', 'Jarl'], kort: 'leder ett växande folk', om: 'Fick sin plats genom sin höga rang i en by som växer, och folket kallar ledaren så.', passar: (_s, _p, x) => x.folk >= LED.jarlFolk && x.rang >= LED.jarlRang },
  { namn: ['Järnhanden', 'Järnhanden'], kort: 'ett öknamn för den som straffar hårt', om: 'Ett öknamn som folket ger den som straffar hårt fast byn inte godtar ledaren.', passar: (_s, _p, x) => x.hard >= LED.jarnHard && x.leg < LED.jarnLeg }, // ett öknamn som folket använder
  { namn: ['Krigshövding', 'Krigshövding'], kort: 'den främsta krigaren', om: 'Fick sin plats i en by som stridit mycket, där folket följer den främsta krigaren.', passar: (_s, _p, x) => x.krig >= LED.krig }, // och seden Fejd när den finns (9.2.3)
  { namn: ['Hövding', 'Hövding'], kort: 'byns ansedda ledare', om: 'Fick sin plats genom sin höga rang, och folket kallar ledaren så.', passar: (_s, _p, x) => x.rang >= LED.hovding },
  { namn: ['Storjägare', 'Storjägare'], kort: 'den bästa jägaren', om: 'Folket följer den som skaffar mest vilt.', passar: (_s, p) => p.tag === 'Jägare' },
  { namn: ['Den vise', 'Den visa'], kort: 'den klokaste', om: 'Folket följer den klokaste.', passar: (_s, p) => p.pot.intelligens >= LED.vis },
  { namn: ['Byfader', 'Bymoder'], kort: 'tar hand om alla', om: 'Har stort stöd och är omtänksam, och folket ser ledaren som en förälder.', passar: (s, p, x) => x.stod >= LED.faderStod && stat(p, 'empati', s.now) >= LED.faderEmp },
  { namn: ['Äldste', 'Äldsta'], kort: 'den äldsta', om: 'Folket följer den som levt längst.', passar: (s, p, x) => ageOf(p, s.now) >= ALDER.aldre && x.vuxna.every(q => ageOf(q, s.now) <= ageOf(p, s.now)) },
  { namn: ['Ålderman', 'Ålderkvinna'], kort: 'vald av byn', om: 'Byn har valt ledaren, som för ordet vid tinget.', passar: () => true }, // vald av byn (Ålderkvinna för en kvinna, steg 4.5.3.2)
];
const TITELNAMN = new Set(TITLAR.flatMap(t => t.namn));
// några ord om titeln, och mer (steg 10.2.59)
export const titelOm = (namn?: string) => TITLAR.find(t => namn !== undefined && t.namn.includes(namn));
const hon = (p: Person) => p.sex === 'k' ? 'hon' : 'han', hennes = (p: Person) => p.sex === 'k' ? 'hennes' : 'hans';
const stor = (t: string) => t[0].toUpperCase() + t.slice(1);
// styrelseformerna: namnet och texten byggs ur sederna. Texten står överst i fliken Styre och är skriven som en lagtext (steg 9.2.72):
// kort, i tredje person och presens, utan vardagsord. (fler former när de finns, 9.2), den första som passar
const fort = (s: State) => s.seder.v.fortjanst ?? 0, fejdNu = (s: State) => s.seder.v.fejd ?? 0, rangNu = (s: State) => s.seder.v.rang ?? 0;
const FORMER: { namn: string; passar: (s: State) => boolean; text: (l: Person, titel: string) => string }[] = [
  { namn: 'Godevälde', passar: s => (s.seder.v.andlig ?? 0) >= FORM.starkt && rangNu(s) >= FORM.lut, // den främsta prästen leder (steg 8.6.1)
    text: (l, t) => `${l.name}, ${t.toLowerCase()}, styr byn i gudarnas namn. De starka buden äger laga kraft.` },
  { namn: 'Envälde', passar: s => rangNu(s) >= FORM.starkt && fejdNu(s) >= FORM.lut && fort(s) <= 0,
    text: (l, t) => `${l.name}, ${t.toLowerCase()}, har tagit makten och styr allena. ${stor(hennes(l))} ord är lag, och ingen må tala emot.` },
  { namn: 'Krigarvälde', passar: s => rangNu(s) >= LED.hovding && fejdNu(s) >= FORM.lut,
    text: (l, t) => `Krigarna kring ${l.name}, ${t.toLowerCase()}, råder över byn. Den som bär vapen väger tyngst.` },
  { namn: 'Kungadöme', passar: s => rangNu(s) >= LED.hovding && fort(s) >= FORM.lut,
    text: (l, t) => `${l.name}, ${t.toLowerCase()}, styr byn. Makten går i arv inom ätten.` },
  { namn: 'Hövdingadöme', passar: s => rangNu(s) >= LED.hovding,
    text: (l, t) => `${l.name}, ${t.toLowerCase()}, råder över byn med tinget vid sin sida. ${stor(hon(l))} dömer, och byn lyder.` },
  { namn: 'Ätternas råd', passar: s => rangNu(s) >= FORM.mitt && fort(s) >= FORM.lut,
    text: (l, t) => `De gamla ätterna råder över byn, och ${l.name}, ${t.toLowerCase()}, för deras talan.` },
  { namn: 'Folkting', passar: () => true,
    text: (l, t) => `Byn råder över sig själv vid tinget. ${l.name}, ${t.toLowerCase()}, för ordet, men beslutet är folkets. Faller ${hon(l)}, väljer byn en ny bland dem som kan leda.` },
];
// vågskålarna: sederna som låses upp av styret, i den ordning de visas. steg = när en låst vågskål byggs
export const VAGSKALAR: { id: string; sed?: Sed; namn: string; steg?: string }[] = [
  { id: 'rang', sed: 'rang', namn: 'Folkstyre – Envälde' },
  { id: 'fortjanst', sed: 'fortjanst', namn: 'Förtjänst – Härkomst' },
  { id: 'fejd', sed: 'fejd', namn: 'Förlikning – Fejd' },
  { id: 'andlig', sed: 'andlig', namn: 'Världslig – Andlig' },
];
// påbuden (steg 12.1.27, Ledarskap: Påbuden görs om): ett påbud är något styret bestämmer om hur byn arbetar. Registret PDEF har
// ett tal per rad: vad ledaren tycker (åt vilket håll från byns egen sed, som en sed från -1 till 1). sed = byns egen sed som talet
// blandas med (saknas: 0). grupp = talen som är ett påbud tillsammans (PAB_GRUPPER, Förråden med fyra tal): en fråga i röstningen
// och ett kort i fliken. noll = talet står i sitt nollage och gör ingen skillnad (fliken visar det inte). Hur talet används står i
// val.ts, forradsmal.ts och resa.ts
// vem = påbudet pekar ut en person (tystnaden, steg 10.4.10): vem ledaren vill att det gäller; asikt får då personen som om
// Steg 15.4.1 (Påbudens lägen och verkan, När ministern vill lägga fram): min = 0 för ett påbud som bara kan vara mer eller mindre (annars
// −1 till 1), lagen = namnen på delarna av skalan (två till fem), verkan = talet i systemet som påbudet ändrar (hall −1: talet sjunker när
// påbudet stiger), kostnad = vad påbudet kostar för alla när det flyttas åt det håll som kostar (kostar −1: nedåt), allvar = hur viktigt
// ett steg är (PAB.allvar om det saknas), brist = läget påbudet svarar på (0 till 1; hall −1: bristen drar påbudet nedåt), fram = vem som
// får lägga fram det (Framlaggare; ledaren om det saknas) och hav = texten när påbudet hävs. asikt behövs bara när bristen saknas
export type Framlaggare = 'alla' | readonly string[]; // 'alla' i styret, eller 'ledaren' och posterna i MINISTRAR (rost.ts)
export interface PabudVerkan { text: string; tal(s: State): number; hall?: -1; ivardet?: true } // ivardet: värdet i ord säger redan talet, så förklaringen skriver inte verkan (steg 16.1.35)
export interface PabudDef { namn: string; text: string; sed?: Sed; grupp?: string; asikt?: (s: State, l: Person, om?: number) => number; vem?: (s: State, l: Person) => number | undefined;
  min?: 0; kan?: (s: State) => boolean; lagen?: readonly string[]; verkan?: PabudVerkan; kostnad?: number; kostar?: -1; allvar?: number; brist?: (s: State) => number; hall?: -1; fram?: Framlaggare; hav?: string; sym?: string;
  grupper?: GruppVikter; // det egna intresset (steg 15.4.16): grupperna (ROSTGRUPPER i grupper.ts) som vinner (vikt över noll) och förlorar (under noll) när talet stiger
  poang?: { rader: readonly string[]; faktor: number }; // över noll: poängen för raderna i valet (ARBETEN) blir 1 + faktor × påbudet gånger så stor
  forbjuder?: { rader: readonly string[]; styrka?: (v: number) => number; grans?: true; om?: (s: State, p: Person) => boolean }; // om = påbudet säger inte bara i det läget (Karantänen: en smittsam sjuk nära, steg 16.1.74)
  radFaktor?: (s: State, p: Person, r: PabudRad) => number } // ett påbud som verkar på alla rader av ett slag (helgdagen på arbetet och fritiden, steg 15.4.4)
export interface PabudRad { id: string; niva: number; vila?: true } // grans: påbudet flyttar en gräns (ransoneringen och fastan flyttar mättnaden man äter vid) i stället för poängen // Påbud som säger inte (steg 15.4.3): raderna påbudet säger inte om, och styrkan vid talet v (0 till 1)
const PDEF = {
  matlager: { grupp: 'forrad', kostnad: 1, namn: 'Mat', text: 'Hur många dygn mat byn ska ha i förrådet innan den slappnar av', sed: 'forsiktighet', asikt: (s, l) => lagerAsikt(s, l), allvar: 1, fram: ['ledaren', 'forvaltare'], verkan: { ivardet: true, text: 'Dygnen mat som byn vill ha i förrådet', tal: (s: State): number => onskatDygn('mat', pabud(s, 'matlager')) } },
  vedlager: { grupp: 'forrad', kostnad: 1, namn: 'Ved', text: 'Hur många dygn ved byn ska ha i förrådet', sed: 'forsiktighet', asikt: (s, l) => lagerAsikt(s, l), allvar: 1, verkan: { ivardet: true, text: 'Dygnen ved som byn vill ha i förrådet', tal: (s: State): number => onskatDygn('ved', pabud(s, 'vedlager')) } },
  torkat: { grupp: 'forrad', namn: 'Torkat', text: 'Hur mycket av köttet och fisken som torkas på torkställningen', asikt: (s, l) => lagerAsikt(s, l), allvar: 1, verkan: { text: 'Hur mycket av köttet och fisken som torkas', tal: (s: State): number => torkAndelKrok.f(pabud(s, 'torkat')) } },
  vinter: { grupp: 'forrad', namn: 'Inför vintern', text: 'Hur många fler som arbetar med maten och veden', asikt: (s, l) => lagerAsikt(s, l), allvar: 1, verkan: { text: 'Gånger så många arbetar med maten och veden', tal: (s: State): number => 1 + PAB.hander * Math.max(0, pabud(s, 'vinter')) } },
  // arbetsordningen (steg 6.1.19, val.ts): ett påbud kan flytta en rad en nivå upp
  // Byggordningen (steg 15.4.7): byggmästarens påbud med ett tal per sort. Bygg före allt är talet för tak och verkar som förut i
  // arbetsordningen; förrådet och stationerna gör poängen för sitt bygge 1 + byggSort × talet gånger så stor
  bygg: { grupp: 'byggordning', grupper: { utanTak: 1 }, namn: 'Tak', text: 'Hur ofta bygget av tak går före försörjningen med mat och ved', fram: ['byggmastare'], allvar: 0.6, lagen: ['Aldrig', 'Sällan', 'Som byn vill', 'Ofta', 'Alltid'],
    brist: (s: State): number => homeless(s) / Math.max(1, living(s).length), verkan: { text: 'Chansen att bygget går före försörjningen', tal: (s: State): number => Math.max(0, pabud(s, 'bygg')) } },
  bygg_forrad: { grupp: 'byggordning', namn: 'Förråd', text: 'Hur gärna byn bygger förråd', fram: ['byggmastare'], allvar: 0.6, lagen: ['Sist', 'Som byn vill', 'Först'], asikt: (s: State, l: Person): number => clamp(drarSed(s, l, 'forsiktighet'), -1, 1),
    verkan: { text: 'Gånger så akut är förrådshuset', tal: (s: State): number => pabudGanger(s, 'bygg_forrad', PAB.byggSort) } },
  bygg_station: { grupp: 'byggordning', namn: 'Stationer', text: 'Hur gärna byn bygger stationer och möbler', fram: ['byggmastare'], allvar: 0.6, lagen: ['Sist', 'Som byn vill', 'Först'], asikt: (s: State, l: Person): number => clamp(drarSed(s, l, 'arbete'), -1, 1),
    verkan: { text: 'Gånger så stor vikt för stationerna i projekten', tal: (s: State): number => pabudGanger(s, 'bygg_station', PAB.byggSort) } },
  // Riv det förfallna (steg 15.4.7, byggplan.ts): ett tomt hus rivs fortare, och ett hus vars väggar rasat byggs mer sällan upp igen där det står
  riv: { grupper: { tomtHus: -1 }, namn: 'Riv det förfallna', text: 'Hur fort byn river tomma och rasade hus', min: 0, lagen: ['Nej', 'Tomma hus', 'Allt som rasat'], fram: ['byggmastare'], kostnad: 1, hav: 'Häv rivningen',
    brist: (s: State): number => forfallAndel(s), verkan: { text: 'Gånger så lång tid innan ett tomt hus rivs', hall: -1, tal: (s: State): number => rivTid(s) } },
  // nattvakten (steg 10.1.20, vaktHot i val.ts): en försiktig ledare vill ha fler som vaktar
  // Vaktplikt (steg 15.4.2, Hersiren): förr Nattvakten, nu hersirens påbud med bristen ur hotet
  vakt: { grupper: { drabbad: 1, smabarn: -1 }, namn: 'Vaktplikt', text: 'Hur många som håller vakt om natten', sed: 'forsiktighet', lagen: ['Färre vakter', 'Som byn vill', 'Fler vakter'], fram: ['hersir'], allvar: 0.8, kostnad: 1, hav: 'Häv vaktplikten',
    brist: (s: State): number => byHotKrok.f(s), verkan: { text: 'Hur många som vaktar i natt', tal: (s: State): number => vaktAntalKrok.f(s) } },
  // hersirens andra påbud (steg 15.4.2): bristen är hotet gånger andelen vuxna som inte är krigare
  vapen: { grupper: { krigare: 1, drabbad: 0.5 }, namn: 'Vapenandelen', text: 'Hur mycket byn lägger på vapen, sköldar och rustning', lagen: ['Inga', 'Få', 'Som byn vill', 'Fler', 'Mest'], fram: ['hersir'], allvar: 0.6, kostnad: 1,
    brist: (s: State): number => byHotKrok.f(s) * ickeKrigare(s), verkan: { text: 'Gånger så stort värde för vapnen i projekten', tal: (s: State): number => pabudGanger(s, 'vapen', PAB.vapen) } },
  // Mönstring och Bygg hirdhus läggs fram när träningsdockan och bågmålet (15.5.1) och hirdhuset (15.5.3) finns (kan)
  monstring: { grupper: { krigare: 1, smabarn: -1, gammal: -0.5 }, namn: 'Mönstring', text: 'Hur ofta de vuxna övar vid träningsdockan och bågmålet', min: 0, lagen: ['Ingen', 'Ibland', 'Ofta'], fram: ['hersir'], allvar: 0.6, kostnad: 2, hav: 'Häv mönstringen',
    kan: (s: State): boolean => harStation(s, 'docka') || harStation(s, 'bagmal'),
    brist: (s: State): number => byHotKrok.f(s) * ickeKrigare(s), verkan: { text: 'Gånger så stor lust att öva', tal: (s: State): number => pabudGanger(s, 'monstring', PAB.monstring) } },
  hirdhus: { grupper: { krigare: 1 }, namn: 'Bygg hirdhus', text: 'Om byn ska bygga ett hirdhus', min: 0, lagen: ['Nej', 'Ja'], fram: ['hersir'],
    kan: (s: State): boolean => harStation(s, 'docka'), // hirdhuset byggs runt en träningsdocka (steg 15.5.3)
    brist: (s: State): number => byHotKrok.f(s) * ickeKrigare(s), verkan: { text: 'Gånger så akut är hirdhuset', tal: (s: State): number => pabudGanger(s, 'hirdhus', 1) } },
  // hirden (steg 15.5.5, hird.ts): hur mycket av matens överskott byn lägger på hirden. Hersiren vill ha mer när hotet är stort och med
  // seden Fejd, och mindre när maten är knapp (bristen)
  hird: { grupper: { krigare: 1 }, namn: 'Ta upp i hirden', text: 'Hur mycket av matens överskott byn lägger på hirden', min: 0, lagen: ['Ingen', 'Liten', 'Stor'], fram: ['hersir'], allvar: 0.6, kostnad: 1, hav: 'Häv hirden',
    kan: (s: State): boolean => !!s.styre?.ministrar?.hersir,
    brist: (s: State): number => clamp(byHotKrok.f(s) * (1 + Math.max(0, s.seder.v.fejd ?? 0)) - hirdKnapp.f(s), 0, 1), verkan: { text: 'Andelen av matens överskott som byn lägger på hirden', tal: (s: State): number => Math.max(0, pabud(s, 'hird')) } }, // talet som hirdAndel i hird.ts läser
  // förvaltarens påbud (steg 15.4.3): Ransonering säger inte om att äta innan gränsen (behov.ts), Handel under noll inte om handeln
  ranson: { grupper: { smabarn: -1, sjuk: -1 }, namn: 'Ransonering', text: 'Hur länge man väntar innan man äter', min: 0, lagen: ['Ingen', 'Lätt', 'Sträng'], fram: ['forvaltare'], allvar: 1, kostnad: 3, hav: 'Häv ransoneringen',
    brist: (s: State): number => ransonBrist(s), forbjuder: { rader: ['ata', 'maltid'], grans: true },
    verkan: { text: 'Mättnaden man väntar till innan man äter, av den vanliga', hall: -1, tal: (s: State): number => 1 - PAB.ranson * pabud(s, 'ranson') } },
  handel: { grupper: { handlar: 1 }, namn: 'Handel', text: 'Hur gärna byn handlar med handlarna', lagen: ['Stängd', 'Försiktig', 'Som byn vill', 'Öppen'], fram: ['forvaltare'], allvar: 0.4, kostnad: 1, kostar: -1, hall: -1,
    brist: (s: State): number => gastIntryck(s), poang: { rader: ['handla', 'handelVara'], faktor: PAB.handel }, forbjuder: { rader: ['handla', 'handelVara'] },
    verkan: { text: 'Gånger så stor lust att handla', tal: (s: State): number => { const v = pabud(s, 'handel'); return v > 0 ? 1 + PAB.handel * v : 1 - PAB.lyder * -v * (s.styre?.lyder ?? 0); } } },
  // översteprästens påbud (steg 15.4.4)
  kyrkskatt: { grupper: { troende: 1, utanTro: -1 }, namn: 'Kyrkskatten', text: 'Hur stor del byn ger kyrkan', lagen: ['Ingen', 'Mindre', 'Som lagen säger', 'Mer', 'Dubbel'], fram: ['overstePrast', 'forvaltare'], kostnad: 2,
    kan: (s: State): boolean => lagGaller(s, 'kyrkskatt') && !lagGaller(s, 'ejKyrkskatt'), asikt: (s: State, l: Person): number => clamp(drarSed(s, l, 'andlig'), -1, 1),
    verkan: { text: 'Gånger så stor del till kyrkan', tal: (s: State): number => pabudGanger(s, 'kyrkskatt', 1) } },
  helgdag: { grupper: { troende: 1, smabarn: 0.5 }, namn: 'Helgdag och fest', text: 'Hur många dagar varje tidsålder hela byn vilar', min: 0, lagen: ['Ingen', 'En dag', 'Två dagar'], fram: ['overstePrast'], allvar: 0.3, hav: 'Häv helgdagen',
    kan: (s: State): boolean => !!overstePrast(s), asikt: (s: State, l: Person): number => clamp(drarSed(s, l, 'andlig') - drarSed(s, l, 'arbete'), 0, 1),
    radFaktor: (s: State, p: Person, r: PabudRad): number => helgFaktor(s, p, r),
    verkan: { text: 'Arbetets poäng på helgdagen, för de troende', hall: -1, tal: (s: State): number => 1 - PAB.helgArbete * Math.max(0, pabud(s, 'helgdag')) } },
  offer: { grupper: { andlig: 1, djur: -1 }, namn: 'Offer', text: 'Hur ofta de andliga ger kyrkan gåvor', lagen: ['Få', 'Som byn vill', 'Många'], fram: ['overstePrast'], kostnad: 1,
    kan: (s: State): boolean => !!overstePrast(s), asikt: (s: State, l: Person): number => clamp(drarSed(s, l, 'andlig'), -1, 1),
    verkan: { text: 'Gånger så stor chans att en andlig ger en gåva', tal: (s: State): number => pabudGanger(s, 'offer', 1) } },
  fasta: { grupper: { troende: 1, smabarn: -1, sjuk: -1 }, namn: 'Fasta', text: 'Hur många dagar varje tidsålder hela byn fastar', min: 0, lagen: ['Ingen', 'En dag', 'Två dagar'], fram: ['overstePrast'], kostnad: 2, hav: 'Häv fastan',
    kan: (s: State): boolean => !!overstePrast(s), asikt: (s: State, l: Person): number => clamp(drarSed(s, l, 'andlig') - 0.3, 0, 1), forbjuder: { rader: ['ata', 'maltid'], grans: true },
    verkan: { text: 'Mättnaden man väntar till på fastedagen, av den vanliga, för de troende', hall: -1, tal: (s: State): number => 1 - (pabud(s, 'fasta') > 0 ? PAB.fasta : 0) } },
  hov: { grupper: { troende: 1 }, namn: 'Bygg hov', text: 'Om byn ska bygga trons hus', min: 0, lagen: ['Nej', 'Ja'], fram: ['overstePrast'], kostnad: 2,
    kan: (s: State): boolean => (s.tron ?? []).some(tr => tr.slut === undefined && planKlar(s, tr)), asikt: (s: State, l: Person): number => drarSed(s, l, 'andlig') > 0.3 ? 1 : 0,
    verkan: { text: 'Gånger så akut är trons hus', tal: (s: State): number => pabudGanger(s, 'hov', 1) } },
  // domarens påbud (steg 15.4.5): Straffens hårdhet flyttar straffet ett steg när en lag stiftas eller ändras (lagar.ts), och Förbud
  // mot fejd säger allt starkare inte om att ett gräl blir slagsmål upp till Bara holmgång; därifrån sjunker holmgångens vikt i tinget
  hardhet: { grupper: { drabbad: 1, straffad: -1, straffadSlakt: -1 }, namn: 'Straffens hårdhet', text: 'Hur hårda straff de nya lagarna får', lagen: ['Mildare', 'Som lagen säger', 'Hårdare'], fram: ['domare'], allvar: 0.5,
    brist: (s: State): number => bynsIntryck(s, false),
    verkan: { text: 'Steg hårdare straff i en ny lag', tal: (s: State): number => hardhetSteg(s) } },
  fejdforbud: { grupper: { drabbad: 1, krigare: -1 }, namn: 'Förbud mot fejd', text: 'Om gräl får bli slagsmål och tvister avgöras med holmgång', min: 0, lagen: ['Tillåten', 'Bara holmgång', 'Förbjuden'], fram: ['domare'], kostnad: 1, hav: 'Häv förbudet mot fejd',
    asikt: (s: State, l: Person): number => clamp(-drarSed(s, l, 'fejd'), 0, 1), forbjuder: { rader: ['gralSlagsmal'], styrka: v => clamp(v / PAB.holmFran, 0, 1) },
    verkan: { text: 'Holmgångens vikt i tinget', hall: -1, tal: (s: State): number => holmVikt(s) } },
  // den läkekunniges påbud (steg 15.4.6): Vårdordningen, ett tal per grupp i rätten till vård (vardRatt i halsa.ts)
  vard_barn: { grupper: { smabarn: 1 }, grupp: 'vardordning', namn: 'Barnen', text: 'Barnen', lagen: ['Sist', 'Som byn vill', 'Först'], fram: ['lakekunnig'], asikt: (s: State, l: Person): number => clamp(drarSed(s, l, 'barn'), -1, 1),
    verkan: { text: 'Gånger så stor rätt till vård för barnen', tal: (s: State): number => vardGrupp(s, 'vard_barn') } },
  vard_kampe: { grupper: { krigare: 1, skadad: 1 }, grupp: 'vardordning', namn: 'Kämparna', text: 'De som skadats i strid för byn', lagen: ['Sist', 'Som byn vill', 'Först'], fram: ['lakekunnig'], asikt: (s: State, l: Person): number => clamp(drarSed(s, l, 'krig'), -1, 1),
    verkan: { text: 'Gånger så stor rätt till vård för kämparna', tal: (s: State): number => vardGrupp(s, 'vard_kampe') } },
  vard_ledare: { grupper: { ledarSlakt: 1 }, grupp: 'vardordning', namn: 'Ledaren och släkten', text: 'Ledaren och hens släkt', lagen: ['Sist', 'Som byn vill', 'Först'], fram: ['lakekunnig'], asikt: (s: State, l: Person): number => clamp(drarSed(s, l, 'rang'), -1, 1),
    verkan: { text: 'Gånger så stor rätt till vård för ledaren och släkten', tal: (s: State): number => vardGrupp(s, 'vard_ledare') } },
  vard_familj: { grupper: { familj: 1 }, grupp: 'vardordning', namn: 'Den egna familjen', text: 'Den egna familjen', lagen: ['Sist', 'Som byn vill', 'Först'], fram: ['lakekunnig'], asikt: (s: State, l: Person): number => clamp(-drarSed(s, l, 'gemenskap'), -1, 1),
    verkan: { text: 'Gånger så stor rätt till vård för den egna familjen', tal: (s: State): number => vardGrupp(s, 'vard_familj') } },
  sjukgast: { grupper: { sjuk: 1, smabarn: -1 }, namn: 'Sjuka gäster', text: 'Om byn tar emot och vårdar sjuka främlingar', lagen: ['Inte in', 'Som byn vill', 'Vårdas'], fram: ['lakekunnig'], forbjuder: { rader: ['sjukFramling'] },
    asikt: (s: State, l: Person): number => clamp((stat(l, 'empati', s.now) - 10) / 6 - drarSed(s, l, 'forsiktighet') / 2, -1, 1),
    verkan: { text: 'Gånger så stor rätt till vård för en sjuk gäst', tal: (s: State): number => vardGrupp(s, 'sjukgast') } },
  karantan: { grupper: { smabarn: 1, sjuk: -1 }, namn: 'Karantän', text: 'Om de sjuka i en smittsam sjukdom hålls för sig', min: 0, lagen: ['Ingen', 'Lätt', 'Sträng'], fram: ['lakekunnig'], allvar: 1, kostnad: 1, hav: 'Häv karantänen',
    brist: (s: State): number => karantanBrist(s), poang: { rader: ['sjuk', 'vilaSkadad'], faktor: 1 }, forbjuder: { rader: ['samtal', 'maltid', 'fryser'], om: (s: State, p: Person) => smittsamNara(s, p) }, // samtal, måltid och elden nära den som smittar (steg 16.1.74)
    verkan: { text: 'Gånger så stor lust för den sjuke att vila i sitt hus', tal: (s: State): number => pabudGanger(s, 'karantan', 1) } },
  // talsmannens påbud (steg 15.4.8): Gäster och främlingar lägger till gasterIn × påbudet till viljan att ta emot en främling (liv.ts), och
  // under noll säger påbudet inte om att visa främlingen till elden (den som ändå tar emot hen bryter mot påbudet)
  gaster: { grupper: { ensam: 1, drabbad: -1 }, namn: 'Gäster och främlingar', text: 'Hur gärna byn tar emot främlingar', lagen: ['Inte in', 'Försiktigt', 'Som byn vill', 'Välkomna'], fram: ['talsman'], hall: -1,
    brist: (s: State): number => gastIntryck(s), forbjuder: { rader: ['framlingIn'] }, // gånger poängen hos den som talat med främlingen (steg 16.1.77)
    verkan: { text: 'Läggs till viljan att ta emot en främling', tal: (s: State): number => PAB.gasterIn * pabud(s, 'gaster') } },
  // rusmedlen (steg 15.6.5, syner.ts): en sträng ledare säger inte om flugsvampen och bolmörten (raden rusmedel i FRITID); synriten är fri
  rus: { namn: 'Rusmedel', text: 'Om man får ta flugsvamp och bolmört', min: 0, lagen: ['Fritt', 'Helst inte', 'Förbjudet'], fram: ['ledaren'], allvar: 0.5, kostnad: 1, hav: 'Häv förbudet mot rusmedel',
    asikt: (s, l) => clamp(drarSed(s, l, 'rus'), 0, 1), kan: (s: State): boolean => sedOppen(s, 'rus'), forbjuder: { rader: ['rusmedel'] },
    verkan: { text: 'Lusten att ta ett rusmedel för den som lyder helt, av den vanliga', hall: -1, tal: (s: State): number => 1 - PAB.lyder * pabud(s, 'rus') } },
  // hånet (steg 4.3.2.3, framtradande.ts): en ledare med låg empati förbjuder att man hånar hen när man uppträder
  han: { namn: 'Hån mot ledaren', /* steg 11.1.29 */ text: 'Om den som uppträder får håna ledaren', asikt: (s, l) => clamp((stat(l, 'empati', s.now) - PAB.hanEmp) / PAB.hanDiv, -1, 1), allvar: 1, verkan: { text: 'Chansen att den som uppträder hånar ledaren', tal: (s: State): number => hanTillat(s) } },
  // tystnaden (steg 10.4.10): en person, levande eller död, som inte ska nämnas
  tystnad: { namn: 'Tystnad', text: 'Att en viss person inte ska nämnas', vem: (s, l) => tystVem(s, l),
    asikt: (s, l, om) => om === undefined || om === l.id ? 0 : clamp(-asiktOm(s, l, om) / 100 * PAB.tystOp + (PAB.tystEmp - stat(l, 'empati', s.now)) / PAB.tystDiv, 0, 1),
    verkan: { text: 'Hur ofta personen nämns, för den som inte bryr sig om hen', hall: -1, tal: (s: State): number => 1 - Math.max(0, pabud(s, 'tystnad')) * PAB.tystMax } },
  // hållningen till utfärder (steg 11.8.15 och 12.1.27, resaPlan i resa.ts): tre lägen, håll er hemma (−1), ingen hållning (0) och
  // utfärder är viktiga (1). En nyfiken och modig ledare vill att byn reser mer, en försiktig mindre. Hållningen flyttar resans
  // vikt i valet av aktivitet och säger aldrig vart, hur många eller hur ofta
  utfarder: { namn: 'Utfärder', text: 'Styrets hållning till resor och uppdrag', asikt: (s, l) => hallning(((stat(l, 'nyfikenhet', s.now) + stat(l, 'mod', s.now)) / 2 - 10) / PAB.utfarDiv), lagen: ['Håll er hemma', 'Ingen hållning', 'Utfärder är viktiga'],
    verkan: { text: 'Gånger så stor vikt för resorna', tal: (s: State): number => Math.max(0, 1 + pabud(s, 'utfarder') * PAB.utfarMax) } },
} satisfies Record<string, PabudDef>;
// lager_<material>: ett tal per material i förrådsmålen (steg 13.8.15), som forradsmal.ts lägger till i gruppen Förråden (nyttPabud)
export type Pabud = keyof typeof PDEF | `lager_${string}`;
export const PABUD = PDEF as Record<Pabud, PabudDef>;
export const PABUD_LIST = Object.keys(PDEF) as Pabud[];
// en åsikt från -1 till 1 som en av tre hållningar
const hallning = (x: number) => x < -PAB.hallning ? -1 : x > PAB.hallning ? 1 : 0;
// påbuden som består av flera tal (steg 12.1.27): namnet och texten för hela påbudet
// forSig = varje tal läggs fram och röstas om för sig (Vårdordningen, Byggordningen och Läkemedlen, steg 15.4.1); annars är påbudet ett
// förslag med alla talen
export const PAB_GRUPPER: Record<string, { namn: string; text: string; forSig?: true }> = {
  forrad: { namn: 'Förråden', text: 'Hur försiktig byn är med sina förråd' },
  // den läkekunniges påbud med ett tal per sak (steg 15.4.6): förrådens tal för förbanden och salvan, och rätten till vård per grupp
  lakemedel: { namn: 'Läkemedlen', text: 'Hur mycket förband och salva byn har i förrådet', forSig: true },
  vardordning: { namn: 'Vårdordningen', text: 'Vilka som vårdas först', forSig: true },
  byggordning: { namn: 'Byggordningen', text: 'Vad byn bygger först', forSig: true }, // byggmästarens påbud (steg 15.4.7)
};
// påbuden som frågor och kort: ett per grupp och ett per tal utan grupp, med talen det har
export interface PabudFraga { id: string; namn: string; text: string; tal: Pabud[]; forSig?: true }
export const PABUD_FRAGOR: PabudFraga[] = [
  ...Object.entries(PAB_GRUPPER).map(([id, g]) => ({ id, ...g, tal: PABUD_LIST.filter(k => (PABUD[k] as PabudDef).grupp === id) })),
  ...PABUD_LIST.filter(k => !(PABUD[k] as PabudDef).grupp).map(k => ({ id: k, namn: PABUD[k].namn, text: PABUD[k].text, tal: [k] })),
];
export const pabudFraga = (id: string) => PABUD_FRAGOR.find(f => f.id === id);
// ett påbud till (steg 13.8.15): ett tal som ett annat system lägger till, i sin grupp eller som en egen fråga
export function nyttPabud(k: Pabud, d: PabudDef) {
  if (PABUD[k]) return;
  PABUD[k] = d; PABUD_LIST.push(k);
  const f = d.grupp ? PABUD_FRAGOR.find(q => q.id === d.grupp) : undefined;
  if (f) f.tal.push(k); else PABUD_FRAGOR.push({ id: k, namn: d.namn, text: d.text, tal: [k] });
}
// talet som gäller nu för påbudet k; ett påbud som pekar ut en annan person än den det gäller börjar från noll
export const pabudFran = (s: State, k: Pabud, om?: number) => om === undefined || s.styre?.tystnad?.id === om ? s.styre?.pabud?.[k] ?? 0 : 0;
// hotet mot byn från 0 till 1 (vaktFara i val.ts, som sätter kroken, steg 15.4.2)
export const byHotKrok: { f: (s: State) => number } = { f: () => 0 };
// hur stor del som torkas (torkAndel i val.ts, som sätter kroken; val.ts laddas efter styret)
export const torkAndelKrok: { f: (v: number) => number } = { f: v => 1 + v };
// påbudens lägen (steg 15.4.1): skalans början, steget närmast x, och namnet på läget v (lagen). Ett påbud från 0 har sitt första namn
// bara vid 0 (Ingen), och resten delar skalan över noll
export const pabudMin = (d: PabudDef) => d.min ?? -1;
export const pabudSteg = (d: PabudDef, x: number) => clamp(Math.round(x / PAB.steg) * PAB.steg, pabudMin(d), 1);
export function pabudLage(d: PabudDef, v: number) {
  const n = d.lagen;
  if (!n?.length) return undefined;
  if (pabudMin(d) === 0) return v <= 0 ? n[0] : n[Math.min(n.length - 1, 1 + Math.round(clamp(v, 0, 1) * (n.length - 2)))];
  return n[Math.round((clamp(v, -1, 1) + 1) / 2 * (n.length - 1))];
}
// vem som får lägga fram påbudet (Framläggarna): ledaren om raden inte säger något
export const pabudFram = (f: PabudFraga): Framlaggare => (PABUD[f.tal[0]!] as PabudDef).fram ?? ['ledaren'];
// vad p tycker om påbudet k (När ministern vill lägga fram): ur bristen och försiktigheten när påbudet svarar på ett läge, annars ur
// personligheten, tron och sederna (raden asikt). Ministern och var och en som röstar räknar likadant
export function pabudAsikt(s: State, p: Person, k: Pabud, om?: number) {
  const d: PabudDef = PABUD[k];
  const v = d.brist ? (d.hall ?? 1) * (PAB.bristVikt * clamp(d.brist(s), 0, 1) + PAB.forsVikt * clamp(drarSed(s, p, 'forsiktighet'), -1, 1)) : d.asikt?.(s, p, om) ?? 0;
  return clamp(v, pabudMin(d), 1);
}
// hur mycket ett påbud ändrar talet där det verkar: 1 + faktor × påbudet (Påbudens lägen och verkan)
// hur knapp maten är, 0 till 1 (hird.ts sätter kroken): hersiren vill lägga mindre på hirden då
export const hirdKnapp = { f: (_s: State) => 0 };
export const pabudGanger = (s: State, k: Pabud, faktor: number) => 1 + faktor * pabud(s, k);
// ---------- Påbud som säger inte (steg 15.4.3) ----------
// styrkan: hur långt påbudet står åt det håll som säger inte, från 0 till 1 (från 0: talet; från −1: under noll)
export const forbudStyrka = (d: PabudDef, v: number) => d.forbjuder ? clamp(d.forbjuder.styrka?.(v) ?? (pabudMin(d) === 0 ? v : -v), 0, 1) : 0;
// lydnaden: pliktkänslan gånger hur väl byn lyder (räknas med styrets takt, stepStyre)
export const lydnad = (s: State, p: Person): number => duty(s, p) * (s.styre?.lyder ?? 0);
let radFakt: { n: number; k: Pabud[] } | undefined;
const radFaktorer = () => radFakt?.n === PABUD_LIST.length ? radFakt.k : (radFakt = { n: PABUD_LIST.length, k: PABUD_LIST.filter(k => PABUD[k].radFaktor) }).k;
// raderna i valet och påbuden som nämner dem, en gång per register
let radPabud: { n: number; m: Map<string, Pabud[]> } | undefined;
function pabudForRad(id: string) {
  if (radPabud?.n !== PABUD_LIST.length) {
    const m = new Map<string, Pabud[]>();
    for (const k of PABUD_LIST) { const d: PabudDef = PABUD[k]; for (const r of new Set([...(d.poang?.rader ?? []), ...(d.forbjuder?.rader ?? [])])) m.set(r, [...(m.get(r) ?? []), k]); }
    radPabud = { n: PABUD_LIST.length, m };
  }
  return radPabud.m.get(id);
}
// hur mycket påbuden ändrar poängen för raden id i valet för p: det påbudet uppmuntrar blir större, det det säger inte om mindre
export function pabudPoang(s: State, p: Person, id: string, r?: PabudRad) {
  if (!s.styre) return 1;
  let f = 1;
  if (r) for (const k of radFaktorer()) f *= PABUD[k].radFaktor!(s, p, r);
  const ks = pabudForRad(id);
  if (!ks) return f;
  for (const k of ks) {
    const d: PabudDef = PABUD[k], v = pabud(s, k);
    if (v > 0 && d.poang?.rader.includes(id)) f *= 1 + d.poang.faktor * v;
    if (d.forbjuder?.rader.includes(id) && !d.forbjuder.grans) { const st = forbudStyrka(d, v); if (st > 0 && (!d.forbjuder.om || d.forbjuder.om(s, p))) f *= 1 - PAB.lyder * st * lydnad(s, p); }
  }
  return f;
}
// gränsen för att äta under Ransoneringen (steg 15.4.3) och Fastan (steg 15.4.4), av den vanliga, i en funktion (steg 16.1.69):
// 1 − ranson × påbudets styrka × lydnaden, och på fastedagen 1 − fasta × trons eller lydnadens vikt. lyd = 1 ger påbudets egen
// gräns, som brottet räknas mot (atBrott), så att den som lyder helt äter vid gränsen utan att bryta mot påbudet
const ransonDel = (s: State, p: Person, lyd?: number) => 1 - PAB.ranson * forbudStyrka(PABUD.ranson, pabud(s, 'ranson')) * (lyd ?? lydnad(s, p));
const fastaDel = (s: State, p: Person, lyd?: number) => pabudDagNu(s, 'fasta') ? 1 - PAB.fasta * (lyd ?? helgVikt(s, p)) : 1;
export const ransonGrans = (s: State, p: Person) => s.styre ? Math.min(ransonDel(s, p), fastaDel(s, p)) : 1;
// ---------- översteprästens påbud (steg 15.4.4) ----------
// dagen påbudet k gäller i dag (helgdagen och fastan): talet ger en eller två dagar per tidsålder, räknat från dagen i veckan för
// översteprästens tro, och dagen börjar när dygnet börjar
const PAB_DAGAR: Partial<Record<Pabud, readonly number[]>> = { helgdag: [0, 4], fasta: [3, 6] };
export function pabudDagNu(s: State, k: Pabud): boolean {
  const v = pabud(s, k), d = PAB_DAGAR[k];
  if (!s.styre || v <= 0 || !d) return false;
  const n = 1 + Math.round(clamp(v, 0, 1)), bas = troOf(s, overstePrast(s)?.tro)?.id ?? 0;
  return d.slice(0, n).includes((((dagNr(s.now) - bas) % 7) + 7) % 7);
}
// hur mycket påbudet gäller p: fullt för den som tror, och efter lydnaden för de andra
const helgVikt = (s: State, p: Person): number => p.tro !== undefined ? 1 : lydnad(s, p);
// helgdagen: arbetet blir mindre lockande och fritiden mer
function helgFaktor(s: State, p: Person, r: PabudRad): number {
  if (!pabudDagNu(s, 'helgdag')) return 1;
  const v = Math.max(0, pabud(s, 'helgdag')) * helgVikt(s, p);
  return r.vila ? 1 + v : r.niva >= 5 ? 1 - PAB.helgArbete * v : 1;
}
// de troende som fastar får tro, som när ett krav följs, en gång per fastedag (styrets takt)
function fastaTro(s: State) {
  const st = s.styre!, d = dagNr(s.now);
  if (st.fastaDag === d || !pabudDagNu(s, 'fasta')) return;
  st.fastaDag = d;
  for (const p of living(s)) if (p.tro !== undefined && ageOf(p, s.now) >= ALDER.vuxen) p.troStyrka = Math.min(100, (p.troStyrka ?? 0) + KYRKA.kravTro);
}
// ---------- domarens påbud (steg 15.4.5) ----------
// steget Straffens hårdhet flyttar straffet i en ny eller ändrad lag: −1, 0 eller 1
export const hardhetSteg = (s: State) => Math.round(clamp(pabud(s, 'hardhet'), -1, 1));
// holmgångens vikt när tinget avgör en tvist: 1 upp till Bara holmgång, sedan ner till 0 vid Förbjuden
export const holmVikt = (s: State) => 1 - clamp((pabud(s, 'fejdforbud') - PAB.holmFran) / (1 - PAB.holmFran), 0, 1);
// ---------- den läkekunniges påbud (steg 15.4.6) ----------
// rätten till vård gånger så stor för den som hör till gruppen
export const vardGrupp = (s: State, k: Pabud) => Math.max(0, pabudGanger(s, k, 1));
const sjukEllerSarad = (s: State, p: Person) => isSick(p, s.now) || !!p.skador?.length;
// bristen för Läkemedlen: andelen av byn som är sjuk eller sårad, gånger PAB.lakeBrist
export const lakeBrist = (s: State) => { const f = living(s).filter(p => !p.gast); return f.length ? clamp(f.filter(p => sjukEllerSarad(s, p)).length / f.length * PAB.lakeBrist, 0, 1) : 0; };
// Karantänen gäller nära den som syns vara sjuk i en smittsam sjukdom (steg 16.1.74)
export const smittsamNara = (s: State, p: Person) => living(s).some(q => q !== p && isSick(q, s.now) && SJUKDOMAR[q.sjuk!.k].smitta > 0 && Math.hypot(q.x - p.x, q.y - p.y) <= PAB.karNara);
// bristen för Karantän: de sjuka i en smittsam sjukdom delat med det största av karMin och karAndel av byn
export const karantanBrist = (s: State) => { const f = living(s).filter(p => !p.gast); return clamp(f.filter(p => p.sjuk && SJUKDOMAR[p.sjuk.k].smitta > 0).length / Math.max(PAB.karMin, PAB.karAndel * f.length), 0, 1); };
// ---------- byggmästarens påbud (steg 15.4.7) ----------
export const rivTid = (s: State) => 1 - PAB.rivTid * Math.max(0, pabud(s, 'riv'));
// bristen för Riv det förfallna: andelen hus som står tomma eller har rasat väggar
export const forfallAndel = (s: State) => { const h = housesOf(s); return h.length ? h.filter(x => x.tom !== undefined || bitsOf(s).some(b => b.hus === x.id && b.k === 'vagg' && b.b < 1 && x.varKlar !== undefined)).length / h.length : 0; };
// ---------- förtroendet i ämbetet (steg 15.4.9) ----------
// det som går bra eller dåligt i ministerns fält (post) blir händelsen h hos dem i till, med fältet i beviset (om: den det gällde, sak: saken)
export function ambete(s: State, post: string, h: HandelseTyp, till: readonly Person[], om?: Person, sak?: string) {
  const m = byId(s, s.styre?.ministrar?.[post]);
  if (!m || !alive(m)) return;
  const b: Bevis = { h, t: s.now, falt: post, ...(om ? { mot: om.id, motNamn: om.name } : {}), ...(sak ? { sak } : {}) };
  allmant(s, m, b, 1, till.filter(q => q !== m && !q.gast && alive(q) && ageOf(q, s.now) >= ALDER.vuxen));
  count(s, 'ambete_' + h);
}
const vuxnaIByn = (s: State) => living(s).filter(q => !q.gast && ageOf(q, s.now) >= ALDER.vuxen);
// en strid mot djur eller rövare (hersiren): de som var med och de som såg den minns utgången
export function ambeteStrid(s: State, vann: boolean, deltog: readonly Person[]) {
  const sett = new Set<Person>(deltog);
  for (const p of deltog) for (const q of vittnen(s, p)) sett.add(q);
  ambete(s, 'hersir', vann ? 'seger' : 'nederlag', [...sett]);
}
// p:s förtroende för ministern m: hens egna intryck som räknas i förtroendet, de goda minus de dåliga
export function fortroende(_s: State, p: Person, m: Person) {
  let v = 0;
  for (const e of p.intryck ?? []) if (e.om === m.id) { const f = INTRYCK[e.k].fortroende; if (f) v += f * styrka(e); }
  return v;
}
// byns förtroende för m (fliken Styre): medelvärdet av de vuxnas, och de starkaste skälen
export function bynsFortroende(s: State, m: Person) {
  const v = vuxnaIByn(s).filter(q => q !== m), skal = new Map<string, number>();
  let sum = 0;
  for (const q of v) {
    sum += fortroende(s, q, m);
    for (const e of q.intryck ?? []) if (e.om === m.id && INTRYCK[e.k].fortroende) for (const b of e.bev ?? []) { const t = HANDELSER[b.h].text.replace('{om}', b.motNamn ?? 'någon').replace('{sak}', b.sak ?? 'något'); skal.set(t, (skal.get(t) ?? 0) + styrka(e)); }
  }
  return { v: v.length ? sum / v.length : 0, skal: [...skal.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]) };
}
// en gäst eller främling stjäl eller rånar (talsmannen): rykten.ts frågar kroken vid varje händelse (satt i steg.ts)
export const gastStal = (s: State, p: Person, h: HandelseTyp, offer?: Person) => { if (p.gast && (h === 'stold' || h === 'stoldLindrig' || h === 'ran' || h === 'ranVald')) ambete(s, 'talsman', 'gastStal', vittnen(s, p, offer), p); };
// den som äter över den gräns påbudet säger bryter mot det
export const atBrott = (s: State, p: Person, hungrig: number) => { if (!s.styre) return; if (forbudStyrka(PABUD.ranson, pabud(s, 'ranson')) > 0 && p.hunger >= hungrig * ransonDel(s, p, 1)) brotPabud(s, p, 'ranson'); else if (pabudDagNu(s, 'fasta') && p.hunger >= hungrig * fastaDel(s, p, 1)) brotPabud(s, p, 'fasta'); };
// den som bryter mot påbudet k får tanken, och de som ser det kan sprida det som ett rykte (steg 15.4.17). Har byn lagen Påbuden ska
// lydas är det ett lagbrott som döms på tinget
function brotPabud(s: State, p: Person, k: Pabud) {
  tanke(p, 'brotPabud', s.now); count(s, 'pabud_brott');
  const sist = p.pabudBrott;
  if (sist?.k === k && s.now - sist.t < HOUR) return; // samma brott i samma timme är samma brott
  p.pabudBrott = { k, t: s.now };
  handelse(s, p, 'pabudbrott', undefined, PABUD[k].namn.toLowerCase());
}
// p gör det ett påbud säger inte om: tanken Bröt mot påbudet. Svarar med påbudet, eller undefined
export function pabudBrott(s: State, p: Person, id: string): Pabud | undefined {
  const ks = pabudForRad(id);
  if (!ks || !s.styre) return undefined;
  for (const k of ks) { const fb = PABUD[k].forbjuder; if (fb?.rader.includes(id) && forbudStyrka(PABUD[k], pabud(s, k)) > 0 && (!fb.om || fb.om(s, p))) { brotPabud(s, p, k); return k; } }
  return undefined;
}
// Ransonering (steg 15.4.3): hur stor del av det som är kvar av istiden förrådet inte räcker till, gånger hur nära istiden är
export function ransonBrist(s: State) {
  const fore = dygnTillIstid(s), nara = clamp(1 - fore / PAB.ransonFore, 0, 1);
  return nara > 0 ? clamp(1 - foodDays(s) / Math.max(0.5, dygnKvarAvIstid(s)), 0, 1) * nara : 0;
}
// intrycken tjuv och våldsam om gäster och handlare i byn (bristen för Handel och Gäster och främlingar): summan av de vuxnas
// intryck, delat med de vuxna
export const gastIntryck = (s: State) => bynsIntryck(s, true);
// ... om gäster och handlare (gast) eller om byns egna (bristen för Straffens hårdhet, steg 15.4.5)
export function bynsIntryck(s: State, gast: boolean) {
  let n = 0, v = 0;
  for (const p of living(s)) {
    if (p.gast || ageOf(p, s.now) < ALDER.vuxen) continue;
    n++;
    for (const e of p.intryck ?? []) if ((e.k === 'tjuv' || e.k === 'valdsam') && !!byId(s, e.om)?.gast === gast) v += e.v * (e.c ?? 1);
  }
  return n ? clamp(v / n, 0, 1) : 0;
}
// den som påbudet pekar ut (tystnaden): undefined när påbudet inte pekar ut någon, null när ledaren inte har någon att peka ut
export function pabudOm(s: State, f: PabudFraga, l: Person): { om?: number } | null {
  const vem = (PABUD[f.tal[0]!] as PabudDef).vem;
  if (!vem) return {};
  const om = vem(s, l);
  return om === undefined ? null : { om };
}
// den ledaren tycker sämst om bland de tystTopp som byn talar mest om (ryktbarheten), levande eller död
function tystVem(s: State, l: Person) {
  const ids = new Set<number>();
  for (const p of living(s)) for (const e of p.intryck ?? []) if (e.om !== l.id) ids.add(e.om);
  const topp = [...ids].map(id => ({ id, r: ryktbarhet(s, id).r })).filter(x => x.r > 0).sort((a, b) => b.r - a.r || a.id - b.id).slice(0, PAB.tystTopp);
  return topp.sort((a, b) => asiktOm(s, l, a.id) - asiktOm(s, l, b.id) || a.id - b.id)[0]?.id;
}
// hur mycket mer sällan a berättar om om (steg 10.4.10): 1 utan påbud, annars 1 − påbudet × tystMax × (1 − det a tycker om hen)
export function tystFaktor(s: State, a: Person, om: number) {
  const st = s.styre;
  if (st?.tystnad?.id !== om) return 1;
  return 1 - Math.max(0, pabud(s, 'tystnad')) * PAB.tystMax * (1 - clamp(asiktOm(s, a, om) / 100, 0, 1));
}
// en försiktig ledare vill ha större lager, och en intelligent planerar inför istiden
export function lagerAsikt(s: State, l: Person) {
  return clamp(drarSed(s, l, 'forsiktighet') + (kallTid(ageIndex(s)) ? PAB.plan * (l.pot.intelligens - 10) / 6 : 0), -1, 1);
}

// ---------- data ----------
export interface Ledare { id: number; namn: string; titel: string; forr?: string[]; fran: number; till?: number; slut?: string } // forr: titlarna före den sista
export interface Styre {
  ledare?: number; sedan?: number; titel?: string; // ledaren nu, när hen valdes och titeln
  vintrar?: number; // istider byn klarat under ledaren
  folk0?: number; dog0?: number; // invånarna och de som svalt eller frusit ihjäl när ledaren valdes (steg 4.1.1.2)
  krig0?: number; // byns vargjakter och strider med vargar när ledaren valdes (titeln Krigshövding)
  ai?: number; // årstiden förra timmen
  historia: Ledare[]; // alla ledare
  oppna: string[]; // vågskålarna som låsts upp
  pabud?: Partial<Record<Pabud, number>>; pabudAi?: number; // ledarens åsikt om påbuden, och årstiden de sattes
  oratt?: number; orattT?: number; // orättvisan och när den senast ökade
  domt?: string[]; // fallen som redan dömts
  utanHolm?: string[]; // brotten där den anklagade förlorat holmgången: de döms utan ny holmgång (steg 10.1.7)
  ratt?: Rattegang[]; // rättegångarna, de senaste STR.sparas (steg 3.10.17)
  roster?: Omrostning[]; fragor?: Fraga[]; // omröstningarna och frågorna som väntar (steg 8.3.1, rost.ts)
  ministrar?: Record<string, number>; // ministrarna per post (steg 8.3.8)
  arvinge?: number; // den ledaren utsett till sin efterträdare (steg 8.3.6)
  satt?: number; vunna?: number; forlorade?: number; /* strider mot rövarna som förlorats och plundringar under ledarens tid (steg 15.1.128) */ // hur väl sättet ledaren tillsattes på passar sederna, och strider som vunnits (steg 8.3.9)
  frak?: Fraktion; frakVald?: number; frakStrid?: true; lugn?: number; // frakStrid = frakVald vann striden om ledarskapet (krönikan, steg 15.1.115) // fraktionen, dess ledare efter ett skifte och när nästa fraktion tidigast bildas (steg 8.3.11–8.3.12)
  dogVinter?: number;
  kyrka?: number; kyrkaVikt?: number; // översteprästens välsignelse (1) eller fördömelse (−1) och vad den är värd (steg 8.6.16)
  hanForbud?: boolean; // förbudet mot hån (steg 8.3.13); det gäller ledaren det handlade om och upphör när ledaren byts (fynd 491)
  tystnad?: { id: number; namn: string }; // den påbudet om tystnad gäller (steg 10.4.10)
  lyder?: number; // hur väl byn lyder påbuden (steg 15.4.3), räknat med styrets takt
  andel?: number; // hur mycket ledarens påbud väger mot byns sed (pabudAndel), räknat med styrets takt (steg 16.1.78)
  fastaDag?: number; // den fastedag de troende fått tro för (steg 15.4.4)
  lagar?: Lag[]; nedrostat?: Record<string, number>; // lagarna och det som nyss röstats ned (system 8.4, lagar.ts)
}
// en rättegång (steg 3.10.17): det som behövs för att visa den. Texten skrivs när den visas (rattegang nedan), med domens timme
export interface Rattegang {
  t: number; led: number; ledNamn: string; om: number; namn: string; // när, ledaren och den dömda
  b: Bevis; // brottet (b.sett: ledaren såg det själv, annars hörde hen det som rykte; b.falsk: det var inte sant)
  sett: number[]; hort: number[]; // de levande som själva sett brottet, och de som hört det som rykte
  hard: number; rang: number; emp: number; hum: number; agg: number; // hårdheten och vad sederna och ledaren lade till
  nara?: true; steg: number; lagom: number; // ledaren stod den dömda nära, straffet och det byn tyckte var lagom
  oratt?: true; leg?: number; van?: number; // orättvis: legitimiteten den kostade och hur många som tyckte sämre om ledaren
  publik: number; dog?: true; dygn?: number; // hur många som såg straffet, om den dömda dog av slaget, och dygnen i fängelset (steg 11.12.3)
  regn?: true; sno?: true; kallt?: true; eld?: true; natt?: true; // vädret och elden
}
export const styreAv = (s: State) => s.styre ??= { historia: [], oppna: [] };
export const ledareOf = (s: State) => { const id = s.styre?.ledare; const p = id === undefined ? undefined : byId(s, id); return p && alive(p) ? p : undefined; };
// makt-sederna (Skalor som låses upp) syns i Styre och är låsta tills det de styr finns i byn
export const MAKT_SEDER: readonly Sed[] = ['rang', 'fortjanst', 'fejd', 'andlig'];
const LASTA_SEDER: readonly Sed[] = [...MAKT_SEDER, 'krig', 'natur', 'prat', 'rus'];
export const sedOppen = (s: State, k: Sed) => !LASTA_SEDER.includes(k) || !!s.styre?.oppna.includes(k);

// ---------- legitimiteten ----------
type Leg = { v: number; stod: number; satt: number; fram: number; vint: number; oratt: number; miss?: number };
export function legitimitet(s: State): Leg {
  const st = s.styre, l = ledareOf(s);
  if (!st || !l) return { v: 0, stod: 0, satt: 0, fram: 0, vint: 0, oratt: 0 };
  let op = 0, w = 0, miss = 0;
  for (const q of living(s)) {
    if (q === l) continue;
    const wq = influence(s, q); if (!wq) continue;
    op += (s.rels[relKey(l.id, q.id)]?.op ?? 0) * wq; w += wq; miss += missnojd(q) * wq;
  }
  miss = w ? miss / w : 0; // missnöjet med det som gått dåligt medan ledaren styrt (steg 15.1.161, rost.ts) och med sederna (steg 15.1.128)
  const stod = clamp(0.5 + (w ? op / w : 0) / 200 - LED.missStod * miss, 0, 1); // de missnöjda stöder ledaren mindre (steg 15.1.128)
  // hur ledaren tillsattes och framgångarna (steg 8.3.9): de vunna minus de förlorade striderna och plundringarna (steg 15.1.128)
  const satt = st.satt ?? 1, fram = clamp(((st.vunna ?? 0) - (st.forlorade ?? 0)) / LED.vunna + (living(s).length - (st.folk0 ?? living(s).length)) / LED.vaxt, -1, 1);
  const vi = st.vintrar ?? 0, vint = Math.min(1, vi / LED.vintrar) * Math.exp(-Math.max(0, vi - LED.vintrar) / LED.slitVintrar); // makten åldras (steg 15.1.128)
  const oratt = (st.oratt ?? 0) * Math.exp(-(s.now - (st.orattT ?? s.now)) / (LED.orattDygn * DAY));
  return { v: clamp(stod * LED.wStod + satt * LED.wSatt + fram * LED.wFram + vint * LED.wVint - oratt - miss * LED.wMiss + (st.kyrka ?? 0) * (st.kyrkaVikt ?? 0), 0, 1), stod, satt, fram, vint, oratt, miss };
}
// ledarens vikt i sederna (seder.ts): en del av byns samlade vikt
export function ledarVikt(s: State): { p: Person; w: number } | undefined {
  const l = ledareOf(s);
  if (!l) return;
  return { p: l, w: LED.sedVikt * (1 + LED.sedRang * Math.max(0, s.seder.v.rang ?? 0)) * (LED.sedLegBas + legitimitet(s).v) };
}

// ---------- påbuden ----------
// räknas med styrets takt och sparas (steg 16.1.78): valet läser det sparade talet
export function pabudAndel(s: State) {
  if (!ledareOf(s) || !s.styre?.pabud) return 0;
  return s.styre.andel ?? andelNu(s);
}
function andelNu(s: State) {
  return clamp(PAB.andel * (PAB.legBas + legitimitet(s).v) * (1 + PAB.rang * Math.max(0, s.seder.v.rang ?? 0)), 0, PAB.max);
}
// påbudet k: byns egen sed blandad med ledarens åsikt (som en sed, -1 till 1); utan ledare byns egen
export function pabud(s: State, k: Pabud): number {
  const d: PabudDef = PABUD[k], egen = d.sed ? s.seder.v[d.sed] : 0, a = pabudAndel(s);
  return a ? egen * (1 - a) + (s.styre!.pabud![k] ?? egen) * a : egen;
}
// påbuden är frågor (steg 8.3.1): varje årstid lägger ledaren eller ministern fram det hen vill ändra, och byn röstar klockan 20. Innan
// något är bestämt gäller byns egen sed
function sattPabud(s: State, l: Person, ai: number) {
  const st = styreAv(s), forr = st.pabud;
  st.pabud ??= Object.fromEntries(PABUD_LIST.map(k => { const d: PabudDef = PABUD[k]; return [k, d.sed ? s.seder.v[d.sed] : 0]; }));
  st.pabudAi = ai;
  if (!forr) log(s, `${l.name} vill bestämma hur stora förråd byn ska ha.`, 'world', [l.id]);
}

// ---------- valet ----------
// hur nästa ledare väljs (steg 8.3.6), det sätt som passar sederna bäst. Prästernas val kommer med kyrkan
export type Tronfoljd = 'arv' | 'utse' | 'strid' | 'val' | 'prast';
export function tronfoljd(s: State): Tronfoljd {
  const v = s.seder.v, c: [Tronfoljd, number][] = [['arv', (v.fortjanst ?? 0) - TRON.arv], ['utse', s.styre?.arvinge !== undefined ? (v.rang ?? 0) - TRON.utse : -1], ['strid', (v.fejd ?? 0) - TRON.strid], ['prast', overstePrast(s) ? (v.andlig ?? 0) - TRON.prast : -1]];
  const b = c.sort((a, d) => d[1] - a[1])[0];
  return b[1] >= 0 ? b[0] : 'val';
}
export const TRONFOLJD_TEXT: Record<Tronfoljd, string> = { arv: 'Ledarens barn eller närmaste släkting ärver makten', utse: 'Ledaren har utsett sin efterträdare', strid: 'De som vill slåss om makten', val: 'De vuxna väljer en ny', prast: 'Översteprästen utser den nya' };
const kanLeda = (s: State, c: Person) => knows(c, 'ledarskap') && anseende(s, c.id).a >= LED.anseende; // med arvet från föräldrarna (steg 10.8.5)
// kandidaterna enligt ett sätt
function arvinge(s: State, vuxna: Person[]) {
  const forra = byId(s, s.styre?.historia[s.styre.historia.length - 1]?.id);
  if (!forra) return undefined;
  const barn = vuxna.filter(c => isParent(forra, c) && kanLeda(s, c)).sort((a, b) => a.born - b.born)[0];
  return barn ?? vuxna.filter(c => isKin(forra, c) && kanLeda(s, c)).sort((a, b) => a.born - b.born)[0];
}
export function rostval(s: State, vuxna: Person[]) {
  // var och en röstar efter vänskap och karisma, och vikten avgör (registret FRAGOR: ledaren finns inte där, utfallet sparas som en omröstning)
  const kand = vuxna.filter(c => kanLeda(s, c));
  if (!kand.length) return undefined;
  const v = vikter(s).filter(x => vuxna.includes(x.p)), summa = new Map<number, number>(), roster: Rost[] = [];
  for (const { p, andel } of v) {
    let b = kand[0], bv = -Infinity;
    for (const c of kand) { const x = (c === p ? LED.egenRost : (s.rels[relKey(p.id, c.id)]?.op ?? 0)) + stat(c, 'karisma', s.now) * LED.karisma; if (x > bv) { bv = x; b = c; } }
    summa.set(b.id, (summa.get(b.id) ?? 0) + andel);
    roster.push({ id: p.id, namn: p.name, w: andel, ja: true, why: `Röstade på ${b.name}`, pa: b.id });
  }
  let best = kand[0], bs = -1;
  for (const c of kand) { const x = summa.get(c.id) ?? 0; if (x > bs) { bs = x; best = c; } }
  const st = styreAv(s), tot = [...summa.values()].reduce((a, x) => a + x, 0) || 1;
  const andelar = kand.map(c => ({ id: c.id, namn: c.name, a: (summa.get(c.id) ?? 0) / tot })).filter(x => x.a > 0 || x.id === best.id).sort((a, b) => Number(b.id === best.id) - Number(a.id === best.id) || b.a - a.a);
  (st.roster ??= []).push({ t: s.now, f: 'ledare', andelar, namn: 'Ny ledare', fram: best.id, framNamn: best.name, roster, ja: bs, nej: 1 - bs, gick: true });
  if (st.roster.length > ROST.sparas) st.roster.splice(0, st.roster.length - ROST.sparas);
  return best;
}
// Härkomst – Förtjänst åt båda hållen (steg 15.1.159, Sedernas följder åt båda hållen): en arvinge utan duglighet som tar över drar
// byn mot Förtjänst, och en duglig som går förbi släkten drar släkten mot Härkomst. Dugligheten är förståndet och karisman
function dugligFoljd(s: State, vuxna: Person[], best: Person) {
  const forra = byId(s, s.styre?.historia[s.styre.historia.length - 1]?.id);
  if (!forra || forra === best) return;
  const kand = vuxna.filter(c => kanLeda(s, c)), dug = (c: Person) => stat(c, 'intelligens', s.now) + stat(c, 'karisma', s.now);
  const bast = Math.max(dug(best), ...kand.map(dug)), slakt = (c: Person) => isParent(forra, c) || isKin(forra, c), duger = dug(best) >= bast * TRON.duglig;
  if (slakt(best) && !duger) { for (const q of vuxna) if (q !== best) upplev(s, q, 'ovardigArvinge', best.name); }
  else if (!slakt(best) && duger) { for (const q of vuxna) if (q !== best && slakt(q) && kanLeda(s, q)) upplev(s, q, 'forbiSlakten', best.name); }
}
function valj(s: State) {
  const vuxna = vuxnaOf(s);
  if (vuxna.length < LED.vuxna) return;
  const stn = styreAv(s), forstaVal = !stn.historia.length;
  if (!forstaVal) oppnaSed(s, 'fortjanst'); // Förtjänst – Härkomst låses upp första gången en ny ska väljas (steg 8.3.4)
  let best: Person | undefined, satt = 1, hur: string; // hur = hur ledaren kom till makten, för krönikan (steg 15.1.115)
  const fv = byId(s, stn.frakVald), frakStrid = stn.frakStrid; stn.frakVald = undefined; stn.frakStrid = undefined;
  if (fv && alive(fv) && vuxna.includes(fv)) { best = fv; satt = stn.satt ?? ROST.frakSatt; hur = frakStrid ? 'strid' : 'frak'; }
  else {
    const satet = tronfoljd(s);
    if (satet === 'arv') best = arvinge(s, vuxna);
    else if (satet === 'prast') { const o = overstePrast(s); if (o) best = vuxna.filter(c => kanLeda(s, c) && c.tro === o.tro).sort((a, b) => (s.rels[relKey(o.id, b.id)]?.op ?? 0) - (s.rels[relKey(o.id, a.id)]?.op ?? 0))[0]; }
    else if (satet === 'utse') { const u = byId(s, stn.arvinge); if (u && alive(u) && vuxna.includes(u) && kanLeda(s, u)) best = u; }
    else if (satet === 'strid') {
      const kand = vuxna.filter(c => kanLeda(s, c)).sort((a, b) => stat(b, 'mod', s.now) + b.skill.narstrid - stat(a, 'mod', s.now) - a.skill.narstrid);
      if (kand.length >= 2) {
        // striden sker på kartan och tar tid (steg 10.1.7): den som vinner blir ledare när den är slut (EFTER.tronstrid), och
        // byn väljer ingen under tiden
        if (!stridPagar(s, 'tronstrid')) { kartStridBorja(s, 'skada', [[kand[0]], [kand[1]]], 'striden om ledarskapet', { typ: 'tronstrid', a: kand[0].id, b: kand[1].id }); count(s, 'tronstrid'); }
        return;
      } else best = kand[0];
    }
    const valet = rostval(s, vuxna);
    if (best && valet && best !== valet && Math.abs((s.seder.v.fortjanst ?? 0)) < TRON.arv + TRON.kris) { // olika sätt ger olika kandidater (steg 8.3.6)
      count(s, 'tronfoljdskris'); satt = TRON.sattFel;
      const text = `Byn är oenig om vem som ska leda: ${best.name} eller ${valet.name}.`;
      log(s, text, 'world', [best.id, valet.id]); kronika(s, text, 'ledare');
      for (const p of vuxna) p.missnoje = clamp((p.missnoje ?? 0) + TRON.krisMiss, 0, 1);
    }
    const tom = !best; // sättet gav ingen kandidat (steg 12.1.60: den som både ärver och vinner omröstningen börjar inte lågt)
    best ??= valet;
    hur = tom || satet === 'val' ? 'val' : satet;
    if (tom && best && satet !== 'val') satt = TRON.sattFel + TRON.sattTom; // det passade inte sederna
    const rec = stn.roster?.[stn.roster.length - 1];
    if (rec?.f === 'ledare' && rec.t === s.now) rec.gick = best === valet; // omröstningen avgjorde bara om den valda blev ledare
  }
  if (!best) return;
  dugligFoljd(s, vuxna, best);
  const st = stn, forsta = forstaVal;
  st.hanForbud = undefined; st.ledare = best.id; best.ledde = true; st.sedan = s.now; st.vintrar = 0; st.vunna = 0; st.forlorade = 0; st.satt = satt; st.arvinge = undefined; st.pabud = undefined; st.oratt = 0; st.krig0 = krig(s); st.folk0 = living(s).length; st.dog0 = nodDod(s); st.dogVinter = nodDod(s); // vintern där ingen dog räknas från nu
  const titel = st.titel = titelFor(s, best, vuxna);
  st.historia.push({ id: best.id, namn: best.name, titel, fran: s.now });
  count(s, 'ledare_vald');
  missnojeNoll(s);
  if (forsta) { st.oppna.push('rang'); best.fame.push('Byns första ledare'); kronikaBer(s, 'k_forstaLedare', best.id, { ...personFalt(best), titel: titel.toLowerCase(), satt: hur, vuxna: heltOrd(vuxna.length) }); }
  else kronikaBer(s, 'k_ledare', best.id, { ...personFalt(best), titel: titel.toLowerCase(), satt: hur, forra: st.historia[st.historia.length - 2]?.namn });
  const forre = st.historia[st.historia.length - 2], lt = berattelse(s, 'n_ledare', best.id, { namn: best.name, titel: titel.toLowerCase(), forsta, forre: forre && forre.id !== best.id ? forre.namn : undefined }); // notisens mall (steg 15.2.13)
  log(s, lt, 'world', [best.id]); notis(s, 'ledare', lt, [best.id], undefined, { ton: 'gott' });
}
// de som svalt eller frusit ihjäl i byn
const nodDod = (s: State) => (s.stat?.['dog av svält'] ?? 0) + (s.stat?.['dog av kyla'] ?? 0);
// efter varje vinter (steg 4.1.1.2): ledde ledaren byn till framgång (byn växte och ingen svalt eller frös ihjäl) eller i fördärvet
function ledarensVinter(s: State, l: Person, st: Styre) {
  const folk = living(s).length, folk0 = st.folk0 ?? folk, dog = nodDod(s) - (st.dog0 ?? nodDod(s));
  if (folk > folk0 && dog === 0) { upplev(s, l, 'ledFramgang'); for (const q of vuxnaOf(s)) if (q !== l) handelse(s, l, 'forutseende', undefined, undefined, q); } // byns vuxna minns ledaren som förutseende (steg 10.4.9)
  else if (dog >= UPPV.fordarvDod || folk < folk0 * UPPV.fordarvKrymp) upplev(s, l, 'ledFordarv');
}
// titeln (steg 3.10.18): den första raden i TITLAR som passar
const krig = (s: State) => (s.stat?.vargjakt ?? 0) + (s.stat?.vargstrid ?? 0);
function titelFor(s: State, l: Person, vuxna: Person[]) {
  const lg = legitimitet(s), d = hardDelar(s, l);
  const x: TitelLage = { vuxna, folk: living(s).length, rang: s.seder.v.rang ?? 0, leg: lg.v, stod: lg.stod, hard: 1 + d.rang + d.emp + d.agg, krig: krig(s) - (s.styre?.krig0 ?? krig(s)) };
  return TITLAR.find(t => t.passar(s, l, x))!.namn[l.sex === 'k' ? 1 : 0];
}
export const ledarTitel = (s: State, l: Person) => titelFor(s, l, vuxnaOf(s));
// yrket som visas (steg 3.10.19): ledarens titel så länge hen leder, annars yrket. p.tag räknas som förut under tiden och syns igen
// när hen slutar leda
// den skickligaste av alla med samma yrke är mästare i det (steg 7.5.9), den som går i lära är lärling
// trons präst heter efter ämbetet på samma sätt (steg 12.1.213): Völva, Gode eller Präst efter tron, och yrket som räknas ur timmarna syns igen när hen inte längre är präst
export const yrkeNamn = (s: State, p: Person) => s.styre?.ledare === p.id && alive(p) && s.styre.titel ? s.styre.titel : prastAmbete(s, p) ?? mastarNamn(s, p);
const prastAmbete = (s: State, p: Person) => { const tr = troOf(s, p.tro); return tr && prastOf(s, tr) === p ? prastSort(tr, p.sex) : undefined; };
function mastarNamn(s: State, p: Person) {
  if (!p.tag || p.tag === 'Dagdrivare' || p.tag === 'Mästare') return p.tag;
  const lika = living(s).filter(q => q.tag === p.tag);
  if (lika.length < 2) return p.tag;
  const sum = (q: Person) => Object.values(q.skill).reduce((a, b) => a + b, 0);
  return lika.every(q => q === p || sum(q) < sum(p)) ? `Mäster${p.tag.toLowerCase()}` : p.tag;
}
// titeln ses över varje årstid, och genast om den inte finns i TITLAR (en sparad by från före steg 3.10.18)
function seOverTitel(s: State, l: Person) {
  const st = s.styre!, ny = titelFor(s, l, vuxnaOf(s)), forr = st.titel;
  seOverMinistrar(s);
  if ((s.seder.v.rang ?? 0) >= TRON.utse) { // vid Envälde utser ledaren sin efterträdare, oftast en minister eller en nära vän (steg 8.3.6)
    let b: Person | undefined, bv = -Infinity;
    for (const q of vuxnaOf(s)) { if (q === l || !knows(q, 'ledarskap')) continue; const v = (s.rels[relKey(l.id, q.id)]?.op ?? 0) + (Object.values(st.ministrar ?? {}).includes(q.id) ? TRON.minister : 0); if (v > bv) { bv = v; b = q; } }
    if (b) st.arvinge = b.id;
  }
  if (ny === forr) return;
  st.titel = ny;
  const h = st.historia[st.historia.length - 1];
  if (h?.id === l.id && h.till === undefined) { if (forr && TITELNAMN.has(forr)) (h.forr ??= []).push(forr); h.titel = ny; }
  if (forr && TITELNAMN.has(forr)) { log(s, `Byn kallar nu ${l.name} för ${ny.toLowerCase()}.`, 'world', [l.id]); kronika(s, `Byn började kalla ${l.name} för ${ny.toLowerCase()}.`, 'ledare'); }
}
// den störtade eller den som ville störta drivs ut (steg 8.3.11–8.3.12)
export function utvisa(s: State, q: Person, av: Person, varfor: string) {
  kronikaBer(s, 'k_utvisad', q.id, { ...personFalt(q), ledare: av.name, varfor }); count(s, 'utvisad'); notis(s, 'utflytt', `${q.name} blev utvisad.`, [q.id]);
  if (s.styre?.ledare === q.id) slutarStyre(s, 'drevs ut');
  drivUt(s, q);
}
// den utvisade lämnar byn och söker sig till en by eller ett rövarläger, eller slår ett eget (steg B.68)
function drivUt(s: State, q: Person) {
  sattFlyttSkal(s, q);
  const mat = foodOf(s);
  const bar = leave(s, q);
  radKrok.utflytt(s, 1, { delar: { hunger: 0, fredlos: true }, mat: mat - foodOf(s), med: [q], bar }); // med det hen bär (steg 15.1.192)
}
export function slutarStyre(s: State, varfor: string) {
  const st = s.styre!, h = st.historia[st.historia.length - 1], l = byId(s, st.ledare!);
  if (h && h.till === undefined) { h.till = s.now; h.slut = varfor; }
  const SLUT: Record<string, string> = { dog: `${l?.name} ledde byn tills ${l && han(l)} dog.`, 'lämnade byn': `${l?.name} lämnade byn och därmed också styret.`, avsattes: `${l?.name} avsattes som byns ledare.`, störtades: `${l?.name} störtades.`, 'drevs ut': `${l?.name} drevs ut ur byn och leder den inte längre.` }; // skälet i en mening, inte i en parentes (steg 15.1.118)
  if (l) kronika(s, `${SLUT[varfor] ?? `${l.name} slutade leda byn.`}${l.left !== undefined && l.flyttSkal?.text ? ` ${l.flyttSkal.text}` : ''}`, 'ledare'); // den som flyttade: samma skäl (B.42)
  st.hanForbud = undefined; st.ledare = undefined; st.sedan = undefined; st.titel = undefined; st.pabud = undefined; st.pabudAi = undefined;
  if (!vuxnaOf(s).some(p => knows(p, 'ledarskap'))) log(s, 'Ingen i byn kan leda den längre. Påbuden gäller inte mer.', 'world');
}

// ---------- straffen ----------
// straffen (steg 8.4.8), från mildast till hårdast. verb och efter: dåtiden delad, så att den dömde står mellan dem i krönikan ("dömde Omka till böter", steg 15.1.117). Numren är de som rättegångarna sparar. Kräver = det som måste finnas i byn
const STOLD = new Set<string>(['stold', 'stoldLindrig', 'gravstold', 'boskapsstold', 'ran']); // stölderna, för följden när tinget är milt (steg 15.1.159)
export const STRAFF_REG = [
  { id: 0, namn: 'Tillrättavisning', da: 'tillrättavisade', inf: 'få höra hur fel det var', nu: 'tillrättavisar' },
  { id: 1, namn: 'Skam', da: 'skämde ut', inf: 'skämmas ut inför alla', nu: 'skämmer ut' },
  { id: 2, hard: true, namn: 'Slag', da: 'slog', inf: 'få stryk', nu: 'slår' },
  { id: 3, hard: true, egenRad: true, namn: 'Utvisning', da: 'drev ut', inf: 'drivas ut ur byn', nu: 'driver ut' },
  { id: 4, namn: 'Böter', da: 'dömde till böter', verb: 'dömde', efter: ' till böter', inf: 'betala böter till den drabbade', nu: 'dömer till böter' },
  { id: 5, namn: 'Samhällstjänst', da: 'dömde till extra arbete', verb: 'dömde', efter: ' till extra arbete', inf: 'arbeta extra för byn', nu: 'dömer till extra arbete' },
  { id: 6, hard: true, egenRad: true, namn: 'Döden', da: 'dömde till döden', verb: 'dömde', efter: ' till döden', inf: 'dö', nu: 'dömer till döden' },
  { id: 7, namn: 'Förlorad rätt', da: 'tog rösten från', inf: 'förlora rösten', nu: 'tar rösten från' },
  { id: 8, namn: 'Ingen vård', da: 'tog rätten till vård från', inf: 'inte få vård', nu: 'tar rätten till vård från' }, // steg 9.5.30
  { id: 9, hard: true, namn: 'Fängelse', da: 'satte i fängelse', inf: 'sitta i fängelset', nu: 'sätter i fängelse' }, // steg 11.12.3: kräver ett fängelse med ledig plats (fangelse.ts)
] as const;
satHardStraff(steg => STRAFF_REG.some(r => r.id === steg && 'hard' in r && r.hard));
// straffet har en egen rad i krönikan och en egen notis när det verkställs (utvisningen och döden), i stället för domens (steg 12.1.253)
export const straffEgenRad = (steg: number) => STRAFF_REG.some(r => r.id === steg && 'egenRad' in r && r.egenRad);
const BROTT_GRUND = new Set<HandelseTyp>(['budbrott', 'stold', 'gravstold', 'stoldLindrig', 'ran', 'gravran', 'sla', 'misshandel', 'drap', 'logn', 'overdrev', 'rymning']); // rymningen ur fängelset (steg 11.12.1); rånen döms som stölden, och lagen mot stöld gör straffet hårdare (steg 16.1.76)
// det som bara är ett brott när en lag säger det (steg 15.4.17): ett påbud är annars ett mål utan straff
const BARA_LAG = new Set<HandelseTyp>(['pabudbrott']);
// ett brott är det som ledaren dömer av sig själv och det som en gällande lag säger bryter mot den (rånen, luranden, boskapsstölden,
// steg 15.3.8, och brotten mot påbuden med lagen Påbuden ska lydas, steg 15.4.17)
const erBrott = (s: State, h: HandelseTyp) => (BROTT_GRUND.has(h) && !BARA_LAG.has(h)) || !!lagForBrott(s, h);
// straffets steg (0 till 3, eller Fängelse 9 när byn har ett med ledig plats) för vikten v gånger hårdheten
function stegOf(v: number, h: HandelseTyp, rang: number, fang = false) {
  if (h === 'drap' && rang >= STR.utvisRang && v >= STR.utvis) return 3;
  if (fang && rang >= STR.slagRang && v >= FANG.dom) return 9;
  if (rang >= STR.slagRang && v >= STR.slag) return 2;
  return v >= STR.skam ? 1 : 0;
}
// led: den som dömer; var hen själv den drabbade står det "av henne själv" i loggen, krönikan och notisen (steg 6.7.3, 15.1.38). Rättegångens rad i fliken nämner domaren vid namn (steg 16.1.33)
const brottText = (b: Bevis, led?: string, l?: Person) => HANDELSER[b.h].text.replace('{om}', b.motNamn !== undefined && b.motNamn === led ? `${l ? honom(l) : 'ledaren'} själv` : b.motNamn ?? 'någon').replace('{sak}', b.sak ?? 'något');
// hårdhetens delar (1 + delarna, mellan STR.min och STR.max): sederna och ledarens empati, humör och aggression
function hardDelar(s: State, l: Person) {
  return { rang: STR.rang * (s.seder.v.rang ?? 0), emp: STR.empati * (10 - stat(l, 'empati', s.now)) / 10, hum: STR.humor * (0.5 - moodOf(l, s.now)), agg: STR.agg * franMitt(l, 'aggression', s.now) };
}
// ledarens hårdhet (1 är lagom, mellan STR.min och STR.max): ledaren föreslår ett annat straff i en lag efter den (lagar.ts, steg 11.12.3)
const hardAv = (d: ReturnType<typeof hardDelar>) => clamp(1 + d.rang + d.emp + d.hum + d.agg, STR.min, STR.max); // ledarens hårdhet ur delarna (fynd 237)
export const ledarHard = (s: State, l: Person) => hardAv(hardDelar(s, l));
function doma(s: State, l: Person) {
  const st = styreAv(s), now = s.now, rang = s.seder.v.rang ?? 0;
  const domt = (st.domt ??= []);
  // det värsta som var och en gjort, det ledaren sett eller hört de senaste dygnen
  const fall = new Map<number, Bevis>();
  for (const e of l.intryck ?? []) for (const b of e.bev ?? []) {
    if (!erBrott(s, b.h) || now - b.t > STR.dygn * DAY || domt.includes(`${e.om}:${b.h}:${Math.round(b.t)}`)) continue;
    const q = byId(s, e.om);
    if (!q || !alive(q) || ageOf(q, now) < ALDER.vuxen) continue; // barn straffas inte
    const f = fall.get(e.om);
    if (!f || HANDELSER[b.h].vikt > HANDELSER[f.h].vikt) fall.set(e.om, b);
  }
  if (!fall.size) return;
  const delar = hardDelar(s, l);
  const hard0 = hardAv(delar);
  const v = vaderNu(s), ratt = (st.ratt ??= []);
  for (const [id, b] of fall) {
    const q = byId(s, id);
    if (!q || !alive(q)) continue; // dog i en holmgång tidigare i kvällens ting
    for (const e of l.intryck ?? []) if (e.om === id) for (const x of e.bev ?? []) if (erBrott(s, x.h)) domt.push(`${id}:${x.h}:${Math.round(x.t)}`);
    const nara = l.partner === id || isKin(l, q) || (s.rels[relKey(l.id, id)]?.op ?? 0) > REL.van;
    // lagen (steg 8.4.2): straffet står i lagen och blir likadant varje gång. Den efterlevs inte alltid (steg 8.4.9)
    const lag = lagForBrott(s, b.h);
    if (lag && rnd(s, 'val') >= efterlevs(s)) { count(s, 'lag_ej_efterlevd'); continue; }
    // tinget (steg 8.4.7): vid Allmoge avgör byn skulden i en omröstning. Vid Fejd kan den anklagade kräva holmgång med den drabbade: den som vinner har rätt
    const drabbad = b.mot !== undefined ? byId(s, b.mot) : undefined;
    const utanHolm = st.utanHolm?.includes(`${id}:${b.h}:${Math.round(b.t)}`); // förlorade holmgången om det här
    if (lag && !utanHolm && !budHindrar(s, q, 'ingenStrid') && (s.seder.v.fejd ?? 0) * holmVikt(s) >= STR.holmgang && drabbad /* Förbud mot fejd (steg 15.4.5) */ && alive(drabbad) && drabbad !== q && ageOf(drabbad, now) >= ALDER.vuxen && q.task?.act !== 'strid' && drabbad.task?.act !== 'strid') {
      // holmgången sker på kartan och tar tid (steg 10.1.7): vinner den anklagade är saken avgjord; förlorar hen döms hen på
      // nästa ting utan ny holmgång (EFTER.holmgang)
      kartStridBorja(s, 'skada', [[q], [drabbad]], 'en holmgång', { typ: 'holmgang', q: q.id, brott: b.h, t: Math.round(b.t) });
      count(s, 'holmgang');
      log(s, `${q.name} och ${drabbad.name} gör upp i en holmgång.`, 'rel', [q.id, drabbad.id]);
      continue;
    } else if (lag && rang <= STR.tingRost && !Object.values(st.ministrar ?? {}).length && FRAGOR.skuld) {
      if (!rostaOm(s, { f: 'skuld', d: { om: id, namn: q.name }, fram: l.id })) { count(s, 'friad'); log(s, `Byn friade ${q.name} på tinget.`, 'rel', [q.id]); tanke(q, 'frikandes', s.now); kronikaBer(s, 'k_ratt', q.id, { ...personFalt(q), fri: true }); continue; }
    }
    // ett straff som kräver något (Fängelse, steg 11.12.3) döms bara när det finns; annars det närmaste mildare, och lagen behåller sitt
    const fang = !!fangelseLedigt(s), vikt = HANDELSER[b.h].vikt, steg = lag ? straffSteg(s, straffNu(s, lag.straff), LAGAR[lag.id].hardare?.[b.h] ?? 0) : stegOf(vikt * hard0 * (nara ? STR.nara : 1), b.h, rang, fang);
    // det byn tycker är lagom: vikten gånger hårdheten som sederna godtar
    const lagom = lag ? steg : stegOf(vikt * clamp(1 + STR.rang * rang, STR.min, STR.max), b.h, rang, fang);
    const orattvist = lag ? !!b.falsk : steg > lagom || (nara && steg < lagom) || !!b.falsk;
    const sett = vittnen(s, l).filter(x => x !== q);
    const r: Rattegang = { t: now, led: l.id, ledNamn: l.name, om: id, namn: q.name, b: { ...b }, ...kanner(s, l, q, b), hard: hard0, ...delar,
      ...(nara ? { nara: true } : {}), steg, lagom, publik: sett.length, ...(v.lage === 'regn' ? { regn: true } : {}), ...(v.sno ? { sno: true } : {}),
      ...(temperature(s) < 0 ? { kallt: true } : {}), ...(s.fire.lit ? { eld: true } : {}), ...(!isLight(now) ? { natt: true } : {}) };
    ratt.push(r);
    count(s, 'straff'); count(s, 'straff_' + steg);
    log(s, `${l.name} ${STRAFF_REG[steg].nu} ${q.name} för att ${hon(q)} ${brottText(b, l.name, l)}.`, 'rel', [l.id, q.id]);
    if (!straffEgenRad(steg)) { // tinget dömde (steg 12.1.135); utvisningen och döden har sina rader och notiser (steg 12.1.253)
      const sr = STRAFF_REG[steg] as { da: string; verb?: string; efter?: string }; // krönikan och notisen i dåtid, och domaren som själv var drabbad heter inte två gånger (steg 15.1.117)
      kronikaBer(s, 'k_ratt', q.id, { ...personFalt(q), ledare: l.name, brott: brottText(b, l.name, l), straff: sr.verb ?? sr.da, straffEfter: sr.efter ?? '', falsk: !!b.falsk, hard: steg > lagom, mild: nara && steg < lagom, publik: sett.length, egenSak: b.mot === l.id });
      notis(s, 'dom', `${l.name} ${sr.verb ?? sr.da} ${q.name}${sr.efter ?? ''} för att ${hon(q)} ${brottText(b, l.name, l)}.`, [l.id, q.id]);
    }
    if (steg === 6) notis(s, 'avrattning', `${q.name} avrättades. ${l.name} dömde ${q.sex === 'k' ? 'henne' : 'honom'} till döden för att ${hon(q)} ${brottText(b, l.name, l)}.`, [q.id, l.id]); // (steg 12.1.137)
    allmant(s, q, b, STR.hord, sett); // de som ser straffet får höra om brottet
    tanke(q, 'straffad', now, { namn: l.name, v: -STR.tanke * (steg + 1), tid: STR.tankeDygn * DAY });
    barnTill(s, q, undefined, 'foralderDomd', q.name); // barnen (steg 12.1.133)
    const familj = living(s).filter(f => f !== l && (f === q || f.partner === id || isKin(f, q))); // innan den utvisade har lämnat byn och partnern
    if (steg >= 2 && steg !== 4) q.straffad = true; // straffad hårt: slag, utvisning, tjänst, döden eller förlorad rätt (lagen rostStraffade)
    if (steg === 4) botes(s, q, drabbad && alive(drabbad) ? drabbad : undefined); // utan någon drabbad går böterna till byn
    if (steg === 5) q.tjanst = now + STR.tjanstDygn * DAY;
    if (steg === 7) q.utanRost = true;
    if (steg === 8) q.utanVard = now + STR.vardDygn * DAY; // ingen vårdar hen under tiden (vardRatt i halsa.ts)
    if (steg === 6) { r.dog = true; q.brottsling = true; kronika(s, `${q.name} dömdes till döden.`, 'ledare'); die(s, q, 'avrattad'); continue; }
    if (steg === 1) q.skam = now + STR.skamDygn * DAY;
    if (steg === 0 && STOLD.has(b.h) && drabbad && alive(drabbad) && drabbad !== q) upplev(s, drabbad, 'bestulenMild', q.name); // den bestulna drar mot Fejd (steg 15.1.159)
    if (steg === 9) { const h = fangelseLedigt(s); if (h) { const dygn = fangelseDygn(vikt); r.dygn = dygn; satt(s, q, h, `Dömd för att ${hon(q)} ${brottText(b, l.name, l)}`, now + dygn * DAY, true); q.fange!.av = l.id; } }
    if (steg === 2) { const dod = skada(s, q, 'bal', 'blamarke', STR.slagG, 'drap', `när ${l.name} straffade hen`); if (dod) { r.dog = true; die(s, q, dod); continue; } }
    if (steg === 3) { kronikaBer(s, 'k_utvisad', q.id, { ...personFalt(q), ledare: l.name, varfor: `för att ${hon(q)} ${brottText(b, l.name, l)}` }); count(s, 'utvisad'); notis(s, 'utflytt', `${q.name} blev utvisad ur byn av ${l.name}.`, [q.id, l.id]); drivUt(s, q); }
    if (orattvist) {
      missnojeStrafft(s, q, familj);
      count(s, 'straff_orattvist');
      handelse(s, l, 'orattvisDom', q);
      st.oratt = legitimitet(s).oratt + STR.oratt; st.orattT = now;
      r.oratt = true; r.leg = STR.oratt; r.van = 0;
      for (const f of familj) {
        const rel = s.rels[relKey(l.id, f.id)];
        if (rel) { rel.op = clamp(rel.op - (f === q ? STR.straffadOp : STR.familjOp), -100, 100); r.van++; }
      }
    } else handelse(s, l, 'dom', q);
    ambete(s, 'domare', orattvist ? 'domFel' : 'domRatt', vittnen(s, l, q), q); // tinget är domarens fält (steg 15.4.9)
  }
  if (domt.length > 200) domt.splice(0, domt.length - 200);
  if (ratt.length > STR.sparas) ratt.splice(0, ratt.length - STR.sparas);
}
// böterna går till den drabbade ur den dömdes ägodelar (steg 8.4.7): det dyraste hen äger, en hel sak. Finns ingen drabbad
// (ett bud som blivit lag) går de till byn
function botes(s: State, q: Person, d: Person | undefined) {
  const ag = (s.ting ?? []).filter(t => t.agare === q.id && t.bar === undefined && t.hos === undefined && t.lass === undefined);
  if (ag.length) { const t = ag.sort((a, b) => grundvarde(b.k) - grundvarde(a.k))[0]; t.agare = d?.id ?? BYN; count(s, 'boter'); log(s, `${q.name} gav ${sakNamn(t.k).toLowerCase()} till ${d?.name ?? 'byn'} i böter.`, 'rel', d ? [q.id, d.id] : [q.id]); return; }
  for (const k of ['grenar', 'ved', 'sten', 'flinta', 'rep']) if (ownsAmount(s, q, k) >= 1) { ownMove(s, k, Math.min(STR.bot, ownsAmount(s, q, k)), q.id, d?.id ?? BYN); count(s, 'boter'); return; }
}
// de levande (utom ledaren och den dömda) som har brottet b om q bland sina bevis: själva sett, eller hört som rykte
function kanner(s: State, l: Person, q: Person, b: Bevis) {
  const sett: number[] = [], hort: number[] = [];
  for (const x of living(s)) {
    if (x === l || x === q) continue;
    const e = x.intryck?.find(e => e.om === q.id && e.bev?.some(y => y.h === b.h && y.t === b.t && y.mot === b.mot));
    const y = e?.bev!.find(y => y.h === b.h && y.t === b.t && y.mot === b.mot);
    if (y) (y.sett ? sett : hort).push(x.id);
  }
  return { sett, hort };
}

// ---------- rättegångarna i fliken Styre (steg 3.10.17) ----------
export const STRAFF_NAMN = STRAFF_REG.map(r => r.namn);
// texten om en rättegång: berättelsen ur mallarna r_ratt och r_folk (berattelser.ts), brottet och namnen på dem som visste
export function rattegang(s: State, r: Rattegang) {
  const q = byId(s, r.om), l = byId(s, r.led), namn = (ids: number[]) => och(ids.map(id => byId(s, id)?.name ?? 'någon som glömts'));
  const f: Fyllning = { ...(q ? personFalt(q) : { namn: r.namn, hen: 'den dömde', honom: 'den dömde' }), ledare: r.ledNamn, lhen: l ? hon(l) : 'ledaren',
    brott: brottText(r.b, r.ledNamn, l), straff: STRAFF_REG[r.steg].da, straffInf: STRAFF_REG[r.steg].inf, arstid: ARSTIDER[ageIndex(s, r.t)],
    regn: !!r.regn, sno: !!r.sno, kallt: !!r.kallt, eld: !!r.eld, natt: !!r.natt, sjalv: !!r.b.sett, falsk: !!r.b.falsk,
    oratt: !!r.oratt, hard: r.steg > r.lagom, utvisad: r.steg === 3, dog: !!r.dog, manga: r.publik >= 5 };
  // två av samma kön: namnen i stället för hon och han, så att det inte blir oklart vem som menas (textminnet, steg 6.7.3)
  if (q && l && q.sex === l.sex) { f.hen = f.honom = q.name; f.lhen = l.name; }
  // samma namn två gånger i en mening utan den andra emellan: den andra gången hon eller han ("Signsfast fick svara för att han …")
  const enGang = (x: string) => !q || !l || q.sex !== l.sex ? x : x.split(/(?<=[.!?])\s+/).map(m => {
    const i = m.indexOf(q.name), j = i < 0 ? -1 : m.indexOf(q.name, i + q.name.length);
    return j > 0 && !m.slice(i, j).includes(l.name) ? m.slice(0, j) + hon(q) + m.slice(j + q.name.length) : m;
  }).join(' ');
  const t = Math.round(r.t / HOUR), nyckel = r.om * 7919 + r.led;
  const egen = q && l ? slaktOrd(l, q) : undefined; // "Igik dömde sin egen dotter." (steg 6.7.2)
  return {
    berattelse: `${enGang(fyll(valjVariant(s, 'r_ratt', nyckel, f, t), f))} ${fyll(valjVariant(s, 'r_folk', nyckel, f, t), f)}${egen ? ` ${r.ledNamn} dömde sin egen ${egen}.` : ''}`,
    brott: brottText(r.b), sett: r.sett.length ? namn(r.sett) : '', hort: r.hort.length ? namn(r.hort) : '',
  };
}

// hur väl byn lyder påbuden (steg 15.4.3): legitimiteten gånger PAB.lydLeg
export const byLyder = (s: State) => lagGaller(s, 'pabudlag') ? efterlevs(s) : legitimitet(s).v * PAB.lydLeg; // med lagen om påbuden: hur väl lagarna efterlevs (steg 15.4.17)
// ---------- kvällen (raderna kvällen före styret och styrets kväll i TAKTER, en gång per dygn kl. STR.timme) ----------
// (klockslaget frågas ändå: en rad räknas direkt när en by laddas eller klockan flyttas, och kvällen ska vara på kvällen)
const kvall = (s: State) => Math.floor(hourOf(s.now)) === STR.timme;
// trons krets och dopet väntar inte på att byn har en ledare (steg 10.3.2, 10.9.3); före styrets timme, som förut
export function kvallForeStyret(s: State) { if (kvall(s)) { kyrkaKvall(s); dopKvall(s); } }
// ledarens kväll efter styrets timme: domen, omröstningen och det som tas upp
export function styretsKvall(s: State) {
  const l = ledareOf(s);
  if (l && kvall(s)) { doma(s, l); rostKvall(s); if (!s.styre?.fragor?.length) tasUppKvall(s); }
}
ambeteKrok.har = (s, p) => prastAmbete(s, p) !== undefined; // ett band till byn (flyttskal.ts, B.42)
// ---------- en gång i timmen ----------
export function stepStyre(s: State, h = 1) { // h: timmarna sedan sist (TAKTER)
  const st = s.styre;
  if (!st && !living(s).some(p => knows(p, 'ledarskap'))) return;
  const ai = ageIndex(s);
  if (st?.ledare !== undefined) {
    const l = byId(s, st.ledare);
    if (!l || !alive(l)) slutarStyre(s, l?.left !== undefined ? 'lämnade byn' : 'dog');
    else if (st.ai === ISTID && ai !== ISTID) { st.vintrar = (st.vintrar ?? 0) + 1; ledarensVinter(s, l, st); missnojeLatt(s); if (nodDod(s) === (st.dogVinter ?? 0)) { for (const q of vuxnaOf(s)) tecken(s, q, 'ingenDog'); ambete(s, 'forvaltare', 'utanSvalt', vuxnaOf(s)); } st.dogVinter = nodDod(s); } // vintern där ingen dog (steg 8.5.18)
  }
  if (st) st.ai = ai;
  if (s.styre?.ledare === undefined) valj(s);
  const l = ledareOf(s);
  if (!l) return;
  s.styre!.ai = ai;
  tanke(l, 'lederByn', s.now, { v: LED.tanke });
  if (s.styre!.pabudAi !== ai || !TITELNAMN.has(s.styre!.titel ?? '')) seOverTitel(s, l);
  if (s.styre!.pabudAi !== ai) sattPabud(s, l, ai);
  // Förlikning – Fejd låses upp första gången en konflikt avgörs med våld (steg 8.3.5)
  if (!s.styre!.oppna.includes('fejd') && ((s.stat?.strid_skada ?? 0) + (s.stat?.strid_doda ?? 0) + (s.stat?.drap ?? 0) > 0)) oppnaSed(s, 'fejd');
  // de andra skalorna låses upp när det de styr finns i byn (steg 8.4.11–8.4.13)
  if (!s.styre!.oppna.includes('krig') && (s.stat?.rovarstrid ?? 0) + (s.stat?.vargstrid ?? 0) > 0) oppnaSed(s, 'krig');
  if (!s.styre!.oppna.includes('natur') && (s.fallda ?? 0) > 0) oppnaSed(s, 'natur');
  if (!s.styre!.oppna.includes('rus') && ((s.stat?.rus_flugsvamp ?? 0) + (s.stat?.rus_bolmort ?? 0)) > 0) oppnaSed(s, 'rus'); // det första rusmedlet (steg 15.6.5)
  s.styre!.lyder = byLyder(s); // hur väl byn lyder påbuden (Påbud som säger inte, steg 15.4.3)
  s.styre!.andel = andelNu(s); // påbudens andel (steg 16.1.78)
  fastaTro(s);
  missnojeTimme(s, h);
}
// skammen: den straffade håller sig undan bordet och elden (val.ts)
export const skams = (p: Person, now: number) => p.skam !== undefined && p.skam > now;
export const styrelseform = (s: State) => FORMER.find(f => f.passar(s))!;

// ---------- striderna som avgör (steg 10.1.7): de sker på kartan, och det här händer när de är slut ----------
// striden om ledarskapet: vinnaren blir ledare vid nästa val (som den fraktionen valt, frakVald)
EFTER.tronstrid = (s, e, vinnare) => {
  const v = byId(s, (vinnare === 1 ? e.b : e.a) as number), stn = styreAv(s);
  if (v && alive(v) && vinnare !== -1) { stn.frakVald = v.id; stn.frakStrid = true; stn.satt = 1; }
};
// holmgången: vann den anklagade är saken avgjord. Förlorade hen tas brottet upp igen på nästa ting, utan ny holmgång
EFTER.holmgang = (s, e, vinnare) => {
  const q = byId(s, e.q as number), stn = styreAv(s);
  if (vinnare === 0 || !q || !alive(q)) return;
  const nyckel = `${e.q}:${e.brott}:${e.t}`;
  if (stn.domt) stn.domt = stn.domt.filter(k => !k.startsWith(`${e.q}:`));
  (stn.utanHolm ??= []).push(nyckel);
  if (stn.utanHolm.length > 40) stn.utanHolm.shift();
};

// ledaren i en väckt by (steg 11.13.19, vacktro.ts): radens ledare har lett byn sedan sedan, med titeln som passar byn nu.
// Utan rader i loggen och notiser: det hände före besöket
export function ledareUrRad(s: State, l: Person, sedan: number) {
  const st = styreAv(s), vuxna = vuxnaOf(s);
  st.hanForbud = undefined; st.ledare = l.id; l.ledde = true; st.sedan = sedan; st.vintrar = 0; st.vunna = 0; st.forlorade = 0; st.krig0 = krig(s); st.folk0 = living(s).length; st.dog0 = nodDod(s); st.dogVinter = nodDod(s);
  const titel = st.titel = titelFor(s, l, vuxna);
  st.historia.push({ id: l.id, namn: l.name, titel, fran: sedan });
  if (!st.oppna.includes('rang')) st.oppna.push('rang');
  return titel;
}
