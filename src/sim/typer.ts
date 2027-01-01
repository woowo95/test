// Ur den långa kodkartan (steg 16.1.47):
// Alla typer (State, Person, Task …) och konstanter: tid (`SEC`, `MIN`, `HOUR`, `DAY`, `WEEK` i millisekunder; `HOUR_S`
// = en timme i sekunder, så `dtSec / HOUR_S` är timmar), kartans storlek (`W`/`H` gäller byn som körs; `useMap(s)`
// sätter dem efter byns egen storlek, och cacher för kartan har nyckeln `mapKey(seed)`, som `perKarta` i karta.ts gör åt
// en; `inMap(x, y)` säger om en punkt eller ruta ligger på kartan), egenskaper, färdigheter, eldstäder, och `visning`,
// `tvaDelar`, `egen` och `simulera` för cacher som gränssnittet också läser (regel 4) `STAT_GOR`/`SKILL_GOR`: vad varje
// egenskap och färdighet påverkar, i ord (personrutan visar dem); uppdatera dem när simuleringen läser en egenskap på
// ett nytt ställe. `AGES` och `AGES_BORJAR` (loggraden när tidsåldern börjar) står i samma ordning `GRANNAR4`: de fyra
// grannrutorna (inte de snett), i en fast ordning; alla som går igenom grannar frågar den (kodgenomgången 3.10.25).
import type { Act } from './handlingar';
export type { Act } from './handlingar';

// Samhällssimulatorn – simuleringskärna (ingen grafik här)
// Tidsmodell: 1 verkligt dygn = 1 levnadsår. En tidsålder = 1 vecka. Ljus tid 07–19 lokal tid.

export const SEC = 1000; // millisekunder på en sekund: tider i spelet är i ms
export const MIN = 60 * SEC;
export const HOUR = 3600 * SEC;
export const HOUR_S = 3600; // en timme i sekunder (dtSec / HOUR_S = timmar)
export const DAY = 24 * HOUR; // = ett levnadsår
export const WEEK = 7 * DAY; // = en tidsålder

// kartans storlek: varje by har sin egen (nya KARTA.bredd × KARTA.hojd, balanstalen i kartflytt.ts, steg 9.1.9). useMap(s) väljer byns karta och anropas när en by skapas,
// räknas fram eller visas. En äldre by (64×40 eller 80×50) får den stora kartan när den laddas (steg 2.10.9, kartflytt.ts):
// den gamla kartan ligger kvar i mitten med sitt hörn i (OX, OY) och sin storlek W0×H0, och allt som kommer ur kartans brus
// räknas från det hörnet, så att det gamla ser ut som förut. Utanför den fortsätter samma brus. En ny by har OX = OY = 0
export let W = 64;
export let H = 40;
export let OX = 0, OY = 0, W0 = 64, H0 = 40;
export interface Kart { x: number; y: number; w: number; h: number } // den gamla kartans hörn och storlek
let KARTA = '64x40';
let MARK: string | undefined;
export const markNu = () => MARK; // världsrutans marksort för en väckt by (steg 11.13.2); huvudbyn har ingen
let RECEPT: string | undefined;
export const receptNu = () => RECEPT; // kartreceptet för en liten karta (steg 11.13.25); en by har inget (receptet by)
type KartAgare = { W?: number; H?: number; kart?: Kart; varldmark?: string; recept?: string };
let KART_AV: KartAgare = {};
export const kartAv = () => KART_AV; // byn vars karta gäller nu (useMap), så att den kan väljas igen efteråt
// huvudbyn, och inte en väckt by eller en väckt plats, som går i samma värld (s.varld) men räknar varken världen eller huvudbyns sällskap
export const arHuvudby = (s: State) => s.vackt === undefined && s.vacktPlats === undefined;
// byns egen rad i världen (steg 12.1.64): huvudbyns, eller den väckta byns egen. Alla som frågar efter hemmet eller skriver det byn
// gjort i världen (steg 16.3.538) frågar här
export const hemRad = (s: State): number | undefined => s.vackt ?? s.varld?.huvud;
export function useMap(s: KartAgare) {
  KART_AV = s;
  W = s.W ?? 64; H = s.H ?? 40; MARK = s.varldmark; RECEPT = s.recept;
  OX = s.kart?.x ?? 0; OY = s.kart?.y ?? 0; W0 = s.kart?.w ?? W; H0 = s.kart?.h ?? H;
  KARTA = (s.kart ? `${W}x${H}+${OX},${OY},${W0}x${H0}` : `${W}x${H}`) + (MARK ? `:${MARK}` : '') + (RECEPT ? `#${RECEPT}` : '');
}
export const kartNamn = () => KARTA; // kartans storlek och den gamla kartans plats: samma namn = samma karta för samma frö
export const mapKey = (seed: number) => `${seed}:${KARTA}`;
export const inMap = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H; // punkten eller rutan ligger på kartan
export const GRANNAR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const; // rutorna bredvid, utan de snett

// Den som frågar om byn ändrar den inte (steg 16.3.492). Bara klockan räknar byn: step, createState, migrate och överlämningen går
// genom `simulera`, och där är visning.pa falsk. Alla andra (gränssnittet, mätskripten, scenarierna) frågar, och då är den sann.
// En cache vars svar beror på när det räknas och inte bara på nyckeln (timmen, dygnet, ögonblicket) har två delar (`tvaDelar`):
// sim fylls bara av klockan, och den som frågar läser den när nyckeln stämmer men räknar annars i bild. `fragMinne` är samma sak
// som en WeakMap: klockan har sin del och frågorna sin. Så utvecklas byn likadant vad man än frågar (regel 4 i ARKITEKTUR.md,
// scenarierna ui-ren och fraganlaser)
export const visning = { pa: true };
export interface TvaDelar<V> { sim: WeakMap<State, V>; bild: WeakMap<State, V> }
export const tvaDelar = <V>(): TvaDelar<V> => ({ sim: new WeakMap(), bild: new WeakMap() });
export const egen = <V>(c: TvaDelar<V>) => (visning.pa ? c.bild : c.sim); // delen som den som räknar nu fyller
export function fragMinne<V, K extends object = State>() {
  const sim = new WeakMap<K, V>(), bild = new WeakMap<K, V>(), del = () => (visning.pa ? bild : sim);
  return { get: (k: K) => del().get(k), set: (k: K, v: V) => { del().set(k, v); }, delete: (k: K) => { sim.delete(k); bild.delete(k); } }; // det som glöms är fel för alla
}
export function simulera<T>(fn: () => T): T {
  const v = visning.pa;
  visning.pa = false;
  try { return fn(); } finally { visning.pa = v; }
}

export enum T { Vatten, Sand, Gras, Skog, Sten, Lera } // Lera: torr sjöbotten under en torka (steg 3.8.2, torka.ts)

export const STATS = ['styrka', 'uthallighet', 'intelligens', 'nyfikenhet', 'karisma', 'skonhet', 'flit', 'empati', 'mod', 'minne', 'smidighet', 'aggression'] as const; // smidighet och aggression: steg 3.7.6
export type Stat = typeof STATS[number];
export const STAT_NAMES: Record<Stat, string> = {
  styrka: 'Styrka', uthallighet: 'Uthållighet', intelligens: 'Intelligens', nyfikenhet: 'Nyfikenhet',
  karisma: 'Karisma', skonhet: 'Skönhet', flit: 'Flit', empati: 'Empati', mod: 'Mod', minne: 'Minne', smidighet: 'Smidighet', aggression: 'Temperament', // namnet i gränssnittet (steg 11.1.47)
};
// vad varje egenskap påverkar utöver arbetena som har den som egenskap (ACTS), med orden personrutan visar.
// Skriv till en rad när simuleringen börjar fråga efter egenskapen på ett nytt ställe
export const STAT_GOR: Record<Stat, string[]> = {
  styrka: ['Hur mycket man orkar bära'],
  uthallighet: ['Att fisken sitter kvar när den nappat'],
  intelligens: ['Hur fort man lär sig färdigheter, lärdomar och tekniker', 'Att tända elden', 'Att känna igen svamp', 'Att väljas till byggare'],
  nyfikenhet: ['Att komma på nya tekniker', 'Hur långt bort man går på promenad', 'Att lita på platser man inte känner', 'Att tända byns allra första eld'],
  karisma: ['Att dela med sig av lärdomar i samtal', 'Hur lätt man får vänner i samtal, och lite hur lätt andra blir förälskade', 'Hur mycket rösten väger när byns seder ändras'],
  skonhet: ['Hur lätt andra blir förälskade i samtal, och lite hur lätt man får vänner'],
  flit: ['Pliktkänslan', 'Lusten att göra hantverk, också på kvällen', 'Att fylla på elden i rätt tid'],
  empati: ['Att trösta och ge gåvor', 'Att aldrig ta något utan lov, när den är hög', 'Att vilja ha eld när andra fryser', 'Hur ofta man pratar med andra', 'Pliktkänslan'],
  mod: ['Att väljas till nattvakt', 'Hur långt bort man vågar gå', 'Att inte låta rädslor styra'],
  minne: ['Hur länge man minns platser och lärdomar'],
  smidighet: ['Att inte råka ut för olyckor i arbetet', 'Att fånga harar', 'Att fisken sitter kvar när den nappat', 'Hur fort man tar sig fram i skog och snår', 'Hur fint det blir som man tillverkar', 'Hur snabb man är och hur bra man duckar i en strid'],
  aggression: ['Att slå i stället för att gråta när man mår dåligt', 'Att gräla', 'Hur hårt man straffar som ledare', 'Blodtörsten: att vilja döda, med låg empati och dåligt humör', 'Att inte ge sig i en strid'],
};
export const SKILLS = ['samla', 'jakt', 'fiske', 'ved', 'hantverk', 'berattande', 'matlagning', 'narstrid', 'traff', 'skaldskap', 'handel', 'lakekonst', 'odling', 'skotsel', 'smide', 'krukmakeri', 'vavning', 'somnad'] as const; // skotsel: steg 9.8.1 (djuren, tamdjur.ts); // odling: steg 9.7.7 (fälten, odling.ts); // lakekonst: steg 9.5.7 (vården, halsa.ts); // handel: steg 4.4.1.4 (byten, behov.ts); skaldskap: steg 4.3.2.5 (framtradande.ts); matlagning: steg 2.8.1 (matlagning.ts); narstrid, traff: steg 3.7.2 (strid.ts). Eldkonsten togs bort i steg 3.10.8
export type Skill = typeof SKILLS[number];
// hantverkets egna färdigheter (steg 13.9.7): de börjar på det värde personen har i hantverket, utan egna dragningar ur slumpen
export const HANT_SKILLS = ['smide', 'krukmakeri', 'vavning', 'somnad'] as const satisfies readonly Skill[];
// upplevelserna som gör en färdighet lättare att lära och hur mycket (steg 13.1.7): uppvaxt.ts fyller det ur UPPLEVELSER, ovning i folk.ts läser det
export const UPP_LAR: { k: Record<string, Skill>; fart: number } = { k: {}, fart: 1 };
export const SKILL_NAMES: Record<Skill, string> = {
  samla: 'Samling', jakt: 'Jakt', fiske: 'Fiske', ved: 'Trähuggning', hantverk: 'Hantverk', berattande: 'Berättande', matlagning: 'Matlagning', narstrid: 'Närstrid', traff: 'Träffsäkerhet', skaldskap: 'Skaldskap', handel: 'Handel', lakekonst: 'Läkekonst', odling: 'Odling', skotsel: 'Djurskötsel', smide: 'Smide', krukmakeri: 'Krukmakeri', vavning: 'Vävning', somnad: 'Sömnad'
};
// vad varje färdighet påverkar utöver arbetena som övar den (ACTS arbete), och hur den växer
export const SKILL_GOR: Record<Skill, string[]> = {
  samla: ['Att känna igen svamp'],
  jakt: [],
  fiske: ['Att fisken sitter kvar när den nappat'],
  ved: [],
  hantverk: ['Hur fort man tillverkar och bygger', 'Att väljas till byggare', 'Lusten att göra hantverk', 'Att tända elden', 'Att väljas till att tända och flytta elden'],
  berattande: ['Lusten att berätta på kvällen'],
  matlagning: ['Att inte bränna maten vid grillen'],
  narstrid: ['Att träffa, parera och slå hårt i en strid', 'Växer av slagsmål och brottning på lek'],
  traff: ['Att träffa med ett kast eller skott', 'Växer av kastlek och jakt'],
  skaldskap: ['Hur bra framträdandena blir och vilka former man kan', 'Att vilja uppträda på kvällen', 'Växer när man berättar, sjunger, spelar eller talar'],
  lakekonst: ['Hur länge ett rengjort sår håller sig rent', 'Växer när man vårdar en skadad'], // steg 9.5.7
  odling: ['Hur fort man arbetar på fältet', 'Hur stor skörden blir', 'Växer av arbetet på fältet'], // steg 9.7.7
  skotsel: ['Hur väl man sköter byns djur', 'Växer när man matar, mjölkar, klipper och vallar'], // steg 9.8.1
  handel: ['Hur stor del av vinsten i ett byte man får', 'Att lura en ovan, och att märka när man själv blir lurad', 'Att väljas att handla för byn', 'Växer av varje byte'],
  // hantverkets egna färdigheter (steg 13.9.7): varje handling i ACTS säger vilken den övar (fardighet), och kvaliteten,
  // teknikerna, lärlingen, mästaren och olyckorna läser den. De börjar på hantverkets värde
  smide: ['Hur bra det smidda blir', 'Växer vid kolmilan, blästerugnen och i smedjan'],
  krukmakeri: ['Hur bra krukorna och lamporna blir', 'Växer när man bygger upp lerkärl'],
  vavning: ['Hur bra tråden och tyget blir', 'Växer när man spinner och väver'],
  somnad: ['Hur bra lädret, plaggen och det sydda blir', 'Växer när man garvar och syr'],
};

// det personrutan visar när man trycker på en färdighet (steg 3.10.6): nycklarna i p.gjort (gjort i folk.ts), det senaste
// dygnet och totalt. av = nyckeln det är en del av, så att andelen visas (hur stor del av försöken som gav fisk)
export const SKILL_STAT: Record<Skill, { k: string; namn: string; av?: string }[]> = {
  samla: [{ k: 'samlat', namn: 'Bär och rötter samlade' }],
  jakt: [{ k: 'jaktForsok', namn: 'Försök' }, { k: 'kanin', namn: 'Harar fångade', av: 'jaktForsok' }, { k: 'fagel', namn: 'Fåglar fällda' }, { k: 'radjur', namn: 'Rådjur fällda' }, { k: 'vildsvin', namn: 'Vildsvin fällda' }],
  fiske: [{ k: 'fiskeForsok', namn: 'Försök' }, { k: 'fisk', namn: 'Gav fisk', av: 'fiskeForsok' }],
  ved: [{ k: 'trad', namn: 'Träd fällda' }],
  hantverk: [{ k: 'gjort', namn: 'Saker gjorda' }, { k: 'mobel', namn: 'Möbler och stationer byggda' }, { k: 'tandForsok', namn: 'Försök att tända elden' }, { k: 'tande', namn: 'Tände elden', av: 'tandForsok' }], // tändningen räknas ur hantverket (steg 3.10.8)
  berattande: [{ k: 'berattat', namn: 'Lärdomar berättade' }],
  matlagning: [{ k: 'grillat', namn: 'Grillat' }],
  narstrid: [{ k: 'slagsmal', namn: 'Slagsmål' }, { k: 'vann', namn: 'Vann', av: 'slagsmal' }],
  traff: [{ k: 'kast', namn: 'Kast' }, { k: 'kastTraff', namn: 'Träffade', av: 'kast' }],
  skaldskap: [{ k: 'upptradt', namn: 'Framträdanden' }],
  lakekonst: [{ k: 'vardat', namn: 'Vårdtillfällen' }],
  odling: [{ k: 'odlat', namn: 'Rutor skötta' }],
  skotsel: [{ k: 'matat', namn: 'Matade djur' }, { k: 'vallat', namn: 'Vallade djur' }, { k: 'klippt', namn: 'Klippta får' }, { k: 'mjolkat', namn: 'Mjölkade getter' }, { k: 'skattat', namn: 'Skattade bikupor' }, { k: 'avlivat', namn: 'Avlivade djur' }, { k: 'slagit', namn: 'Slagna ängsrutor' }, { k: 'hamlat', namn: 'Hamlade björkar' }],
  handel: [{ k: 'bytt', namn: 'Byten' }, { k: 'lurade', namn: 'Lurade någon', av: 'bytt' }, { k: 'lurad', namn: 'Märkte att någon lurade', av: 'bytt' }],
  smide: [], krukmakeri: [], vavning: [], somnad: [], // steg 13.9.7: det gjorda räknas under hantverket
};

export const AGES = ['Istid', 'Vårtid', 'Sommartid', 'Hösttid'];
// det som står i händelseloggen när tidsåldern börjar (steg.ts), i samma ordning
export const AGES_BORJAR = ['Istiden har börjat. Sjön fryser och maten blir knapp.', 'Vårtiden har kommit. Isen släpper och marken tinar.', 'Sommartiden är här. Bär och fisk finns i överflöd.', 'Hösttiden har börjat. Nu gäller det att samla inför istiden.'];

export const GREN = 0.4; // en gren ger lika mycket bränsle som 0,4 ved: grenar brinner fort

export interface Thought { text: string; v: number; until: number; k?: string } // k: raden i TANKAR (steg 12.1.234)
// Det en person håller på med (p.task, sparas med personen). Fälten utan frågetecken finns alltid
export interface Task {
  vapenTing?: number; vapenVarv?: number; // på väg till vapnet som ska hämtas först, och hur många gånger vägen gått om (vakt.ts, steg 15.5.2)
  fackla?: { ting: number; x: number; y: number }; // på väg efter facklan (ting), och sedan med den till elden där den tänds: platsen hen går till först, före (tx, ty) (steg 16.3.206, ljus.ts)
  behov?: 1; // valt på en nivå som stillar ett behov (Nöd och Grundbehov, NIVA_BEHOV i val.ts): hen får inte frågan när någon samlar till en match (sport.ts, steg 16.3.491)
  fore?: 1; // valt på en nivå före Tillfälle (Fara och Nöd): lämnas inte för en samling (kallelse.ts, steg 16.3.499)
  genast?: 1; // valt på en nivå med fast ordning (Fara, NIVA_FAST i val.ts): hen springer direkt (steg 16.3.206)
  utanFackla?: 1; // hen hämtar ingen fackla till det här: det görs där hen redan står, eller är en fara som inte väntar (facklaVal i ljus.ts)
  skolj?: 1; // varda: på väg till vattnet för att skölja händerna, före den skadade (steg 16.3.104, skoljForst i halsa.ts)
  stilla?: number; // står still på vägen till den tiden: ett moment vid en plats på vägen, som sköljningen vid vattnet (steg 16.3.104)
  hallsStill?: 1; // varda: den skadade håller stilla medan en annan trycker på hens sår (steg 16.3.613, halsa.ts)
  tryck?: 1; // varda: behandlingarna är gjorda och hen trycker vidare på såret (steg 16.3.613, halsa.ts)
  vg?: string[]; // varda: behandlingarna som gjorts under vården, en i taget (steg 15.1.104, halsa.ts)
  leder?: number[]; // valla: djuren som leds i repet till hagen och går bredvid (steg 16.3.116, ledMed i hage.ts)
  tillbaka?: true; // stallaFram: varan bärs från varubordet tillbaka till ägarens förråd (steg 15.1.99, affar.ts)
  eldFor?: Act; // tanda och elda: arbetet vid elden som elden tänds eller får ved för (ELDARBETEN i eld.ts)
  sele?: number; // barnet som modern bär i bärselen (steg 13.2.3, barsele.ts)
  paus?: true; // vilan är en paus när inget annat lockar, inte trötthet (steg 11.1.72)
  vattnar?: { n: number; kvar?: number; gjort?: number }; // vatten: på fältet med vattnet: rutorna som är kvar att vattna, arbetet kvar på den som vattnas nu (ms) och de som är klara (steg 16.3.199, odling.ts)
  fr?: number; // odla: rutan på fältet man arbetar på (steg 9.7.1, odling.ts)
  bytt?: true; // bytHos: bytet hos grannen är prövat (kopbuffert.ts, steg 15.1.20)
  del?: number; // matlagningen: delen som görs nu, 0 = den första (matDelar i ratter.ts, steg 16.3.103)
  arbTid?: number; // ett arbete som räknas från framkomsten (framme i ACTS): så lång tid tar det när man är framme (steg 9.2.130)
  borjat?: number; // när ett sådant arbete började, vid framkomsten (startWork0 i paborjat.ts, steg 16.3.228): tiden det tog är until − borjat
  mortBete?: 0 | 1; // fiske: en mört används som bete (steg 7.4.4)
  blotVed?: number; // så stor del av veden som bärs som är blöt (steg 7.3.4)
  tog?: Record<string, { n: number; ag: Record<string, number> }>; // bränslet som bärs till elden per sort och vems det var (steg 12.1.215, eld.ts)
  act: Act; // handlingen (handlingar.ts)
  brand?: 'hamta' | 'bar'; kalla?: number; // tända: på väg efter en brand till elden kalla (-1 = lägerelden), eller bär den till eldstaden (steg 10.6.12)
  phase: 'go' | 'do' | 'back'; // på väg dit, arbetar där, på väg hem med det som bärs
  tx: number; ty: number; // platsen man går till och arbetar på
  ruta?: number; // rutan arbetet gäller (trädet, slyet, stammen, stubben), när den inte går att stå på och man står på en annan (steg 16.3.550, arbetsRuta i mark.ts)
  until: number; // tiden då uppgiften är slut (ms)
  vantar?: boolean; // den som står emot rövarna väntar in de andra (true) eller möter gänget (false) (steg B.17, rovare.ts)
  carry: number; // det som bärs, i enheten som handlingens `ger` anger
  items?: Record<string, number>; // saker som bärs bredvid bördan, per slag (rötter, svamp, grenar, materialet till ett bygge)
  cond?: Record<string, number>; // skicket på det som bärs, per slag (lager.ts)
  ag?: Record<string, Record<string, number>>; // vems det som bärs är, per slag (egendom.ts)
  ting?: number[]; // redskapen i bördan (agande.ts)
  why?: string; // varför personen valde uppgiften (bara text som visas: koden läser skal)
  skal?: 'flod' | 'vatten'; // skälet som koden läser (steg 12.1.65): flod = bär undan maten från vattnet (flod.ts), vatten = släcker sig i vattnet (brand.ts)
  dark?: boolean; // påbörjad under mörk tid
  med?: number; // den man samtalar med och står bredvid (steg 4.5.6.7, samtalMed i samtal.ts)
  stracka?: number[]; // rutorna samlaren valt att gå till i tur och ordning (steg 10.2.21, nastaPaStrackan i steg.ts)
  vant?: number; // sekunder som den som står still vid arbetet väntat med att räknas (steg 10.2.21, vantar i steg.ts)
  ensam?: number; // sekunder som den som gått för att samtala inte haft någon att prata med (steg 10.2.16)
  skiljs?: 1; // samtalet är slut och man går ifrån varandra en bit (steg 4.5.6.7)
  path?: number[]; // rutorna kvar att gå längs vägen (steg.ts, walk)
  runda?: number; varv?: number; stopp?: number; vidEld?: boolean; // vaktens runda: stoppet hen är vid, antal stopp sedan elden, när stoppet är slut, om hen står vid elden (vakt.ts)
  kring?: { x: number; y: number }; // promenaden: mitten av området man går runt i (steg 6.2.8, turSteg i steg.ts)
  rikt?: number; // promenaden: riktningen man går åt (radianer, steg 9.2.84); nästa punkt väljs ungefär åt samma håll
  avvaktar?: string[]; // varda: väntar på avstånd tills faran är borta från den skadade; farorna hen väntar på, som hen minns (rader i FARLIGA, steg 16.3.485, avvakta i halsa.ts)
  vantplats?: { x: number; y: number }; // varda: väntplatsen, dit den skadade bärs innan såren läggs om (steg 16.3.485)
  ropV?: true; // vårdaren har ropat efter vatten åt den skadade under den här vården (vardVatten i torst.ts, steg 16.3.491)
  stanna?: boolean; // vårdaren hinner inte hämta förband utan går direkt och trycker (steg 9.5.16)
  hopp?: boolean; plock?: number; sett?: number[]; // rundan (steg 4.5.6.1, steg.ts): på väg till nästa ruta, sekunder kvar av stoppet, rutorna man nyss plockat på
  bredvid?: true; // samlaren har just plockat en sak av det hen letar efter och får ta med en vild ört eller en sak tändmaterial från samma ruta (steg 16.3.261, bredvidPa i steg.ts)
  pk?: string; // nyckeln som vägen gäller för: målet och byggversionen. Ändras den räknas vägen om
  station?: import('./stationer').Station; stationVikt?: number; // möbeln som bärs och vad den väger (baraStation, steg 16.1.159)
  ref?: number; // det arbetet gäller: stammen som huggs, biten som byggs eller huset som ett träd fälls för
  koll?: number; // sekunder arbetade sedan platsen senast bedömdes (fisket: är stranden utfiskad?), så att bedömningen inte följer stegens längd
  prog?: number; // fiske: sekunder arbete mot nästa försök
  torkArb?: number; // torka och röka: arbetet mot nästa hela sak som hängs upp eller tas ner, som del av den (steg 16.3.534, torka i matlagning.ts)
  styckTill?: number; // styckningen av ett fällt djur pågår till dess (styckning.ts, steg 6.6.2)
  smyg?: Smyg; // jakten: djuret hen smyger mot (jakt.ts, steg 16.3.400)
  kast?: Jaktkast; // jakten: kastet, sticket eller greppet, och det hen hämtar efteråt (jakt.ts, steg 16.3.401)
  mal?: string; // måltiden vid bordet: det som åts, som syns på bordet och i händerna (behov.ts, steg 3.10.3)
  leta?: 'grupp' | 'karta'; // jakten: hen går mot en grupp kaniner hen ser, eller letar dit kaninerna brukar vara (jakt.ts, steg 3.10.3)
  tool?: string; // redskapet som används, t.ex. fiskespjut, eller slaget av bygge eller hantverk (vagg, golv, laga, rep)
  res?: { x: number; y: number; until: number }; // var och till när arbetet fortsätter efter att bördan bärts hem
  site?: { x: number; y: number }; // bygget (eller platsen för arbetet, steg 9.2.43) man går till efter att ha hämtat material
  mx?: number; my?: number; // där man står för att arbeta på rutan (tx, ty), en grannruta (steg 9.2.47)
  stod?: { x: number; y: number }; // där hen stod vid platsen (site) när hen gick efter materialet: räckhållet räknas därifrån, och hen går tillbaka dit (steg 16.3.551, hamtning.ts)
  hamta?: Record<string, number>; // på väg till förrådet efter materialet till arbetet vid site, så här mycket av varje (steg 11.1.74, hamtning.ts)
  hamtaTing?: number; // redskapet resenären går efter till packningen (hamtaRedskap i resa.ts, steg 16.3.557)
  hamtad?: 1; // materialet är hämtat och bärs i items (ägarna i ag): arbetet tar det först (steg 11.1.74)
  vanda?: 1; // allt fick inte plats i bördan: det burna läggs vid platsen och hen går efter resten (hamtning.ts)
  mask?: number; // fiske: maskar på kroken till metspöet
  hal?: number; // fiske: sekunder kvar att hugga på hålet i isen (steg 2.11.3, is.ts); 0 = hålet är upphugget
  fran?: number; // ägaren man tar ved av till elden (stöld, behov.ts)
  kom?: Record<string, number>; // var materialet till bygget kom ifrån (bygg.ts)
  fron?: true; // plockar vilda frön (raden fron i valet, steg 13.8.7): räknas för sig, inte bland matens arbetare
  eldText?: true; // skälet sades vid elden: slocknar elden byts orden mot var hen är (steg.ts, steg 15.1.5)
  vantarPa?: number; // besok: gästen är framme och väntar på att vännen (id) ska ha tid (raden gast i val.ts, steg 16.3.499)
  poang?: number; valt?: number; // arbetets poäng när det valdes (0 = inget arbete, som en promenad) och tiden då uppgiften började: vägs mot en samling hen kallas till (kallelse.ts, steg 16.3.499)
  nod?: number; // de farliga behoven när uppgiften valdes (farligaBehov i val.ts, steg 15.1.4 och 15.1.181): bara när de ändras avbryter nöden den
  sok?: true | 'sten' | 'flinta'; // letar flinta eller stenar vid stenarna: blir platsen tom fortsätter man ändå i stället för att gå hem (steg.ts, workStep)
  pass?: number; // när ett pass med redskap som görs är slut (ms): blir ett klart före det görs ett till om byn vill ha fler (steg 2.3.8)
  plockat?: string[]; // det rundan plockat på turen (bär, rötter, svamp, honung, sten, flinta): det turen gäller, utöver turens mål (steg 15.1.44)
  fyller?: Record<string, number>; // turen valdes för att fylla förrådet (raderna mat, ved, fyllaMat, fyllaVed och fylla_ i val.ts), och så fullt räknade valet med att det blir av det de andra har på väg in, per material och resurs. Turen slutar när förrådet är fullt (turenFyllt, steg 16.3.480)
  kvarDar?: Record<string, number>; // bara: hela saker som låg kvar i högen när bördan togs (pickUp), per slag (steg 16.3.642)
  urForradet?: true; // bördan plockades upp i förrådet och flyttas bara inom det (steg 16.3.480)
  hamtar?: string; // materialet uppgiften hämtar till ett projekt eller bygge (steg 6.1.17): samlandet ger det, också när förrådet har tändmaterial nog
  lon?: string; // arbetet för byn betalas ur den här budgetdelen, och det som bärs hem blir byns (steg 10.5.9, lon.ts)
  at?: number; // ägaren arbetet görs åt: den anställdas arbete i företaget, eller ägarens eget för sina kunder. Materialet tas av hens, och det som görs eller bärs hem blir hens (steg 16.3.239, tjanst.ts)
  still?: number; // på rundan: sekunder hen stått still utan att gå eller plocka i ett svep (byns statistik, steg 12.1.38)
  hot?: 'rovare' | 'varg' | 'bjorn'; // hotet den som gömmer sig, väntar med vapen, hjälper eller springer som bud gör det mot (taskName, steg 12.1.56 och 16.3.128)
  fara?: number; // faran på platsen när den valdes (hotKrok.plats, steg 15.1.58): har den vuxit mycket väljer man om
  tandmat?: true; // samlar tändmaterial åt en släckt eld: blir platsen tom på bär fortsätter man tills tändmaterialet räcker (steg.ts, workStep)
  bransleTill?: number; // hämtar bränsle till den släckta elden med det id:t, som hen fryser utan (raden ved i VARMA, steg 16.3.682)
  bar?: number; // vården: den skadade som bärs hem (halsa.ts, steg 2.5.2)
  gava?: true; // gravbesöket: en gåva läggs på graven (steg 12.1.61, gravGava i grav.ts)
  ho?: true; // vattnet bärs till vattenhon ref (steg 10.10.31, djurtorst.ts)
  falt?: true; // vattensäcken bärs till fältet ref i stället för till en människa (torka.ts, steg 3.8.2)
  sno?: true; // vattnet är snö som bärs i händerna: isen är för tjock för det byn har och snö ligger (torst.ts, steg 12.6.8)
  vatten?: number; // vattensäcken: rutan där den fylldes, vars smuts följer med vattnet (torst.ts, steg 2.10.1)
}

// smyget mot djuret id (jakt.ts, steg 16.3.400): v = vapnet, stopp = så nära (rutor) hen tänker gå, nara = ända fram för att
// sticka eller gripa, skramd = gruppen var redan skrämd, fart = del av gångfarten nu. runt = hen går först runt till
// motvindssidan åt hållet h (r = så långt bort hen tror att djuret som mest kan märka hen utan vind ; bytt = det andra hållet gick inte). mx, my = målet för sträckan hen går, vald
// när djuret stod vid dx, dy och byn var byggd som i byggV; framme = sträckan mot djuret är slut. koll = nästa prövning av djuret
export interface Smyg {
  id: number; v: string; stopp: number; nara?: true; skramd?: true; fart: number; runt?: { r: number; h: number; bytt?: true };
  mx?: number; my?: number; dx: number; dy: number; byggV?: number; framme?: true; koll: number;
}
// jaktens kast, stick eller grepp (jakt.ts, steg 16.3.401): strid = det avgörs i striden på kartan med det numret (KartStrid.id). När den
// är slut går jägaren till det hen ska hämta, i tur och ordning: det kastade (ting = spjutets id, annars en hög av slaget k) och det
// fällda djuret (byte), där det ligger. plock = sekunder kvar att ta upp det. till = så länge står hen kvar tills djuren har lugnat
// sig, eller tills hen hittat en ny sten
export interface Jaktkast {
  strid?: number; till: number; plock?: number;
  hamta: { k: string; n: number; x: number; y: number; ting?: number; byte?: true }[];
}

export interface Person {
  smutsH?: number; // smutsiga händer sedan den tiden (steg 16.3.104): efter en handling som smutsar (smutsar i ACTS), tills hen badat eller sköljt dem (halsa.ts)
  hird?: { ed?: number; t: number }; // med i hirden (hird.ts, steg 15.5.5): hersiren hen svurit trohet och när
  vaktT?: number; // när hen senast stod på post (vaktSteg i vakt.ts, steg 16.3.329): läses bara av fliken Omvärlden
  vapenHamta?: number; // vapnet p ska hämta innan hen går till platsen (vakt.ts, steg 15.5.2)
  vana?: number; // stridsvanan, 0–1 (strid.ts, steg 15.5.4)
  tranaPass?: { h: number; r: number; sk: Skill; f: number }; // träningspasset (trana.ts, steg 15.5.1): arbetade timmar (tiden gånger fliten, rivalFlit), timmar räknade, färdigheten och hersirens fart
  te?: { till: number; q: number };
  larmRoll?: { hot: string; roll: import('./roller').LarmRoll; v: number; t: number; n?: number; vard?: number; mot?: number /* hotets kraft delat med kraften hos dem som står med hen, högst 1 (steg 16.3.531) */ }; // rollen vid larmet och när den valdes (steg 9.5.19, roller.ts); n = så många hen visste att hotet var då (steg 16.3.481); vard = den fallne hen tog mod till sig för (steg 16.3.371)
  foder?: { f: string; till: number; hjalp?: number }; // förlossningen pågår: förloppet, när barnet föds och hjälparen (steg 9.5.29, forlossning.ts)
  stod?: string; // stödet hen bär för ett sår, en rad i PROTESER med skador (kryckan till ett brutet ben, steg 9.5.28 och 16.3.111, protes.ts)
  forbandMed?: number; ropT?: number; // remsorna i bältet och när hen senast ropade på hjälp (steg 9.5.16, halsa.ts)
  rus?: number; supit?: number; fylla?: 1; bak?: number; // fylla = var full i kväll, bak = timmar bakfylla kvar (steg 9.6.15) // berusningen nu och det man supit på sistone (steg 9.6.14, rus.ts)
  ber?: Record<string, { v: number; t: number }>; abst?: 1; // beroendet per sak och abstinensen (steg 15.6.7, syner.ts)
  syn?: number; synK?: string; // synernas rus nu och rusmedlet det kom av (steg 15.6.1–15.6.3, syner.ts): giftsvampen och bolmörten
  protMinne?: string[]; // proteinet i de senaste måltiderna (steg 9.6.5, behov.ts)
  hn?: Record<string, number>; hnBlodat?: 1; // hälsans tecken förra timmen och att hen blött (steg 9.5.31, halsonotiser.ts)
  gift?: number; // bigiftet just nu, räknat mot kroppens storlek (steg 10.10.22, halsa.ts gift)
  blodNotis?: 1; // notisen om att hen snart förblöder är skickad (steg 9.5.14, halsa.ts) // örtteet hjälper motståndet till dess, med teets kvalitet (steg 9.5.8, vatskor.ts)
  bedrift?: import('./rykten').Bevis; // den senaste stora bedriften (steg 10.6.1): stoltheten ger lust att resa en runsten
  sorg?: { namn: string; vem?: number; ord: string; v: number; dygn: number; t0: number; s2?: 1; s3?: 1 }[]; // sorgen i stadier efter en död (steg 9.2.33, liv.ts)
  besked?: true; // hen har fått veta att någon hen sörjer är död och har inte vägt om det hen gör än (steg 16.3.476, beskedNar i liv.ts)
  tat?: { m: import('./tatuering').TatMotiv; p: import('./tatuering').TatPlats; stil: import('./tatuering').TatStil; t: number; av?: number }[]; tatV?: { m: import('./tatuering').TatMotiv; t: number }[]; // tatueringarna och händelserna hen vill märka (steg 10.7.5)
  gravBesok?: number; paminnd?: Record<number, number>; // när hen senast stod vid en grav, och när hen påmindes om en död (steg 10.4.8)
  pratArbete?: number; // samtalen hen haft medan hen arbetat (steg 8.1.12)
  id: number; name: string; sex: 'm' | 'k';
  uppkallad?: number; // id för den hen är uppkallad efter (steg 10.4.1)
  fastRoll?: string; // en fast person i en väckt by: rollen i raden eller förbindelsen (hovding, handlare, ledare, mott …), steg 11.13.13
  forr?: import('./vacktliv').ForrLiv; // livet före besöket hos en invånare i en väckt by: de döda föräldrarna och händelserna (steg 11.13.16, vacktliv.ts)
  ledde?: true; // har varit byns ledare (steg 10.4.2, de stora får en gravhög)
  sagFara?: Record<string, number>; // farorna hen väntat på avstånd från (rader i FARLIGA), och när senast: hen går runt dem så länge hen minns dem (steg 16.3.485, farorPaVagen i halsa.ts)
  gavSig?: number; // när hen flydde eller gav upp i en strid mot ett hot i LARMHOT (steg 10.1.14 och 16.3.372): hen vill mindre slåss igen en stund (gavSigAvdrag)
  framme?: number; // räknad fram till den här tiden: under de korta stegen tar den som inte är inblandad i faran sitt arbete en minutbit i förväg (steg 10.1.4, slag i steg.ts)
  gast?: import('./gast').GastRad; smitta?: import('./sjukdom').SjukId; // en gäst: handlaren, en rövare eller en främling (steg 9.2.111, gast.ts); id är då negativt; smitta: sjukdomen en gäst bär utan att någon ser det (steg 9.5.5)
  dodKlan?: number; // grannklanen vars folk dödade hen i en strid (rösten om fred, steg 15.4.16)
  born: number; died?: number; cause?: string; left?: number; flyttSkal?: { tanke?: string; byn?: string; text?: string }; // varför hen lämnade byn (flyttskal.ts, B.42)
 
  ute?: number; // borta från byn sedan den här tiden (steg 11.2.3, ute.ts): fortfarande bybo och äger sitt, men inte på bykartan
  dodVag?: { orsak: string; t: number }; // dog på resan, men byn vet det inte förrän beskedet kommer (steg 11.5.18, resa.ts)
  fran?: number; // grannklanen hen kom ifrån (en främling, steg 4.4.4.2)
  grundare?: true | 'ny'; // grundade byn, eller grundade den på nytt (steg 3.9.7)
  mother?: number; father?: number; partner?: number;
  rngs?: Record<string, number>; // var i sina egna slumpföljder personen är (slump.ts)
  pot: Record<Stat, number>; skill: Record<Skill, number>;
  delar?: Record<string, number>; // arbetet mot nästa hela sak, per slag (steg 2.10.7, lager.ts)
  hunger: number; rest: number; social: number; health: number;
  somn: number; // sömnbehovet: 1 = utsövd, 0 = helt slut. Sjunker så länge man är vaken och stiger bara i sömnen (steg 16.1.140, needsStep i steg.ts)
  ovade?: Skill[]; // färdigheterna hen övat sedan rykten räknades senast (yrkesnamnen, steg 15.3.16, rykten.ts)
  naraDod?: 1; // blodet har varit nära döden sedan hen fick sina sår (seglivad, steg 15.3.16, halsa.ts)
  blot?: number; // hur blöt personen är av regnet, 0 till 1 (steg 2.11.1, vader.ts)
  warm: number; // kroppsvärme 0–1
  toa: number; // 1 = inget behov, 0 = olycka
  torst: number; // 1 = släckt, 0 = uttorkad (steg 2.4.1, torst.ts)
  brinner?: number; // när hen började brinna, tills elden släckts (steg 6.4.16, brand.ts)
  blod: number; // 1 = allt blod, under HALSA.blodDod förblöder man (steg 2.5.1, halsa.ts)
  skador?: import('./halsa').Skada[]; // skadorna som inte läkt än (halsa.ts)
  saknas?: import('./halsa').Kroppsdel[]; // förlorade kroppsdelar (steg 8.2.3)
  protes?: Partial<Record<import('./halsa').Kroppsdel, string>>; // protesen på en förlorad del: träbenet, kryckan, kroken eller ögonlappen (steg 9.5.11, protes.ts)
  men?: import('./halsa').Men[]; // det som läkt fel (steg 8.2.4)
  arr?: { d: import('./halsa').Kroppsdel; n: number }[]; // ärren (steg 8.2.4)
  sinnen?: number; // karisman gånger detta, när synen, hörseln eller talet är sämre (steg 8.2.2)
  svimmat?: boolean; // ligger medvetslös (steg 8.2.6)
  omt?: number; // omtanken om byn, räknad en gång i timmen (projekt.ts, steg 10.5.2)
  tiggde?: number; // senast hen fick mat av någon utanför familjen (steg 10.5.11, behov.ts): intrycket tiggare
  anst?: { av: number; arb: string; mal?: number; w: number }; verk?: Record<string, number>; // årets anställning (vem man arbetar åt, arbetet, lönen per timme mot en arbetstimmes värde) och det man hinner på ett år i varje arbete (steg 14.1.4, dagsarbete.ts)
  lonFick?: number; lonObetald?: number; // den del av lönen man fått de senaste åren, och den del man inte fick i fjol
  bonD?: number; bonNodD?: number; bonVan?: { t: number; o: string; vem?: number; x?: number; y?: number }; tack?: string; tvivel?: number; offrade?: number; /* när personen sist offrade (steg 15.1.125) */ profet?: boolean; sedDod?: number[]; sedSkand?: number[]; fasta?: number; skuld?: number; // bönen och tron (system 8.5)
  drag?: { namn: string; v: number; t: number }; // anfallarnas tro som en dragning efter att ha svurit trohet (steg 8.8.6)
  missnoje?: number; // missnöjet med styret, 0–1 (steg 8.3.10, rost.ts)
  skatteskuld?: number; // skatten som inte kunde betalas, i grundvärde (steg 10.5.5, skatt.ts)
  pabudBrott?: { k: string; t: number }; // det senaste påbud hen bröt mot (steg 15.4.17)
  straffad?: boolean; utanRost?: boolean; utanVard?: number; tjanst?: number; brottsling?: boolean; // straffen (steg 8.4.8): straffad, förlorad röst, utan vård till (steg 9.5.30), samhällstjänsten till, avrättad
  naring?: Record<import('./naring').Naring, number>; // näringsvärdena 0–1; mättnaden (hunger) är en sammanfattning av dem (steg 2.6.1, naring.ts)
  bruk?: { t: number; k: [number, string][]; las?: Record<number, number> }; // det personen saknar (raden i BRUK och saken), räknat timmen t (steg 13.9.9, behov.ts); las = hur mycket hen vill behålla sina skrifter, efter tingets id (steg 16.3.441)
  byteNej?: Record<number, number>; // den som sagt nej till ett byte, och till när man inte frågar hen igen (steg 10.2.102)
  langtan?: Partial<Record<import('./naring').Naring, { t: number; g: number }>>; // vad andra berättat att de längtar efter: till när man minns det (t) och hur stor bristen var, 0–1 (g) (steg 2.6.2, 16.3.403)
  habit: Record<string, number>; // timmar per aktivitet, bleknar med tiden (ger yrkestaggar)
  fange?: { hus: number; t: number; varfor: string; till?: number; av?: number }; // sitter i fängelset (steg 11.12.1, fangelse.ts): huset, sedan när, varför, när hen släpps och vem som dömde (steg 11.12.4)
  paus?: number; // timmarna av vilan som var pauser när inget annat lockade, bleknar som vanorna (steg 11.1.72; resten av vilan är trötthet)
  sjuk?: import('./sjukdom').Sjuk; immun?: Record<string, 1>; // sjukdomen hen har och de hen är immun mot (steg 9.5.1, sjukdom.ts)
  sickWhy?: string; poisonUntil?: number; forgiftadT?: number; stulet?: { av: number; k: string; n: number; l?: boolean /* läses inte: märket på den gamla lindriga stölden, i en gammal sparad by (steg 16.3.543) */ }[]; pregnantSince?: number; pregnantBy?: number; lastBirth?: number; // pregnantBy: barnets far; forgiftadT: när raden om en förgiftning senast skrevs (steg 12.1.107)
  fiske?: { f: number; n: number; k: number }; // fiske med händerna: försök, napp och fångade fiskar
  gjort?: { h: number; n: Record<string, number>; t: Record<string, number[]> }; // det hen gjort, totalt (n) och per timme det senaste dygnet (t), h = timmen då något räknades sist (gjort i folk.ts, steg 3.10.6)
  tek?: Record<string, number>; // teknik: hur nära personen är att komma på något, 1 = kan det
  byten?: ByteMinne[]; // de senaste bytena hen var med i (BYTE.minnas, steg 4.5.4.17)
  hopp?: string[]; // teknikerna hen kommit närmare genom ett köpt redskap (steg 4.5.4.16), en gång per teknik
  lar?: { av: number; tek: string }; // lärling hos mästaren av i tekniken tek (nivå 4–5, steg 4.2.3.3)
  halvminne?: string[]; // tekniker hen var lärling i när mästaren dog: det hen hunnit lära sig finns kvar i tek (steg 4.2.3.4)
  kunskap?: Record<string, { v: number; t: number }>; // det personen kan (alltid rätt), 0–1, och när det senast användes
  lardomar?: Lardom[]; // det personen tror om platser (kan vara fel, överdrivet eller inaktuellt)
  horTillit?: { alla: number; av?: Record<number, number> }; // tilliten till hörsagor efter en tom hörsaga (steg 16.3.308, litarPa i minne.ts): alla = till alla, av = till den som berättade
  ortBorta?: Record<number, number>; // platserna personen vet är borta, med tiden för uppgiften: äldre uppgifter om dem lärs inte (steg 12.1.245, ort.ts)
  raddAkt?: Record<string, number>; // rädslan för en handling efter en olycka, per rad i RADD_AKT (steg 8.4.10)
  thoughts: Thought[];
  drom?: { k: import('./drommar').DromId; namn?: string };
  tval?: number; smittNara?: number; // tvålen mot smittan (steg 13.5.3, halsa.ts): tiden då tvätten slutar skydda, och senast hen var nära en som smittar
  vardadAv?: { id: number; t: number }; // den som vårdade hen senast och när (steg 12.1.134, halsa.ts) // drömmen som blir en tanke när hen vaknar (steg 12.1.132, drommar.ts)
  x: number; y: number; task?: Task;
  fame: string[];
  fameTal?: Record<string, number>; // hur stor varje bedrift i fame är (minnasFor i folk.ts, steg 16.3.472); en utan tal räknas som BEDRIFT.utan
  hand?: import('./personlogg').PersonRad[]; // personens händelser, de senaste (steg 9.2.107, personlogg.ts)
  sportVinst?: Record<string, number>; // matcher personen vunnit i varje sport (steg 4.3.1.2, sport.ts)
  kallad?: string[]; // yrkestaggar personen redan fått, så att det bara står i loggen första gången
  hue: number;
  tag?: string; // yrkestagg efter vad personen ägnar mest tid åt
  // relationstyperna (steg 3.1.1, relationer.ts), räknade en gång i timmen: bästa vän, ärkefiende, rivaler (och yrket man tävlar
  // i, om någon rival har samma), och för den unga mentorn och färdigheten mentorn lär ut
  bast?: number; arke?: number; rivaler?: number[]; rivalom?: string; mentor?: number; mentorSk?: Skill;
  // uppväxten (steg 3.1.2, uppvaxt.ts): det hen var med om som barn, och anlagen (det hen föddes med, som barnen ärver).
  // p.pot är anlagen plus upplevelserna; anlag saknas så länge hen inte har någon upplevelse
  upp?: Upplevelse[]; anlag?: Record<Stat, number>;
  andlig?: number; // andligheten, 0–100: hur viktigt det heliga är för hen (steg 4.1.1.1, religion.ts)
  tro?: number; troStyrka?: number; // tron hen har (id i s.tron) och hur stark den är, 0–100 (steg 4.1.2, religion.ts)
  svartSjuk?: 1; // är svårt sjuk just nu: när hen blir frisk är det ett tecken för föräldrarna (steg 4.1.2.1)
  prat?: import('./berattelser').Prat; // det senaste samtalet: med vem och om vad (steg 3.9.5, berattelser.ts)
  binamn?: import('./berattelser').Binamn; // öknamnet eller hedersnamnet byn gav (steg 3.9.1, berattelser.ts)
  varsel?: { k: import('./motgang').MotgangId; t: number; c: number; src?: number; syn?: 1 }; // syn: varslet kom ur en syn (steg 16.1.127) // en motgång som personen anar eller hört om: när den börjar och hur säker (steg 3.8.1, motgang.ts)
  forv?: { f: number; w: number }; // förväntan och rikedom (humor.ts, steg 3.2.1)
  omd?: Record<number, { v: number; n: number }>; // vad hen tycker om företagen, efter id (foretagsrykte.ts, steg 14.1.10)
  finForv?: number; // finheten hen förväntar sig av rummet (forvantan.ts, steg 14.1.3)
  // utbrotten (steg 3.2.2, humor.ts): hur många nyss (klingar av), och det som väntar på att brista ut (slaget och när)
  utb?: number; ubr?: { k: string; t: number };
  angr?: Anger[]; // skulden efter ett utbrott som gick ut över någon (steg 10.8.1, humor.ts)
  lekt?: number; // när ett barn senast lekte (färre utbrott efteråt, steg 3.2.4)
  morkT?: number; // när hen senast var vaken i mörkret (lite sämre humör en stund, steg 6.3.4, ljus.ts)
  larm?: Partial<Record<string, import('./rykten').Larm>>; // larmen man hört, det senaste av varje sort (steg 3.7.11 och 12.1.211, rykten.ts)
  avvik?: Partial<Record<keyof Seder['v'], { d: 1 | -1; n: number; v0: number; rad?: 1 }>>; // per sed avvikaren talat för: åt vilket håll, hur många gånger, byns sed när hen började och om krönikan skrivit att byn kom dit (steg 15.2.4, 16.1.64, seder.ts)
  sedTal?: { v: Partial<Record<keyof Seder['v'], number>>; t: number }; // det avvikarna fått personen att dra sederna åt, och när det sist ändrades (steg 13.9.4, seder.ts)
  foljd?: { v: Partial<Record<keyof Seder['v'], number>>; t: number }; // följderna personen varit med om, som drar sederna tillbaka och bleknar, och när de sist ändrades (steg 15.1.123, seder.ts)
  sedAgg?: number; // missnöjet över sederna (0–1), som bleknar långsamt och inte nollas när ledaren byts (steg 15.1.128, rost.ts)
  motT?: Record<string, number>; // när varje slags motgång senast började för hen (band i UPPLEVELSER, steg 16.3.343)
  uppNu?: string[]; // de tillstånd i UPPLEVELSER som pågår just nu (nära döden, överflöd): troUpplev och följden räknas bara när de börjar (steg 15.1.123–15.1.124, uppvaxt.ts)
  sedArv?: Partial<Record<keyof Seder['v'], number>>; // byns sed som personen tagit till sig, mest under uppväxten (steg 13.9.2, seder.ts)
  intryck?: import('./rykten').Intryck[]; // det personen tycker att andra är, och varför (steg 3.3, rykten.ts)
  smak?: Record<string, number>; // tycke och smak: 'a:' + arbete, 'm:' + mat eller 'v:' + vapen (steg 3.7.10), -1 till 1 (steg 3.3.5, rykten.ts)
  ammo?: Record<string, { n: number; ag: Record<number, number> }>; // det hen har i handen att kasta och skjuta, per slag (stenarna, pilarna), med ägarna: hämtat ur förrådet när larmet gick (steg 15.1.69, vakt.ts)
  reservAlltid?: true; // blev ifattsprungen utan reservvapen: tar alltid med ett i strid (steg 3.7.7, strid.ts)
  liv?: Record<string, number>; // det hen varit med om och gjort, i tal: vargar hen dödat, folk hen vårdat, hus, svält hen överlevt … och 't:' + slaget = när det senast räknades (steg 3.9.8, folk.ts livet)
  skam?: number; // straffad med skam av ledaren: håller sig undan elden och samtalen till dess (steg 3.5.3, styre.ts)
}
// en upplevelse i barndomen eller vuxenlivet: slaget (UPPLEVELSER i uppvaxt.ts), åldern (år), vad den gjorde med egenskaperna och vem
// eller vad den gällde
// v = från vuxenlivet och t = när (steg 4.1.1.2), n = hur mycket den flyttade andligheten (steg 4.1.1.3), b = hur många steg den bleknat (steg 4.1.1.4)
export interface Upplevelse { rus?: number; /* plus eller minus på lusten till rus (steg 12.1.175, rusLust i rus.ts) */ k: import('./uppvaxt').UpplevelseTyp; a: number; e: Partial<Record<Stat, number>>; om?: string; v?: 1; t?: number; n?: number; b?: number }

// En lärdom om en plats: k = vad, a = område (8×8 rutor), v = hur mycket (eller hur rädd), c = hur säker (0–1),
// t = när platsen sågs (den som hör det får samma tid; återväxten räknas därifrån), src = vem den hördes av (saknas = egen upplevelse), led = hur många led från den som var där, om = vad som hände.
// Slagen står i registret LARDOMAR i minne.ts
// ny: när någon kom dit och såg att platsen var sämre än man trott (växterna har flyttat eller den är tömd).
// Det är en nyhet som gärna berättas vidare i ett par dygn.
export interface Lardom { k: import('./minne').LKind; a: number; sl?: string; v: number; g?: number; c: number; t: number; src?: number; led?: number; om?: string; ny?: number }

// flags: 1 = nära vänner loggat, 2 = ovänner loggat, 4 = rivaler loggat, 8 = bästa vänner loggat (relationer.ts).
// par: när de blev ett par, gift: när de gifte sig, lart: hur många gånger den äldre lärt den yngre något (steg 3.1.1)
export interface Rel { chem: number; op: number; rom: number; talks: number; flags: number; par?: number; gift?: number; lart?: number; minns?: RelMinne; gralT?: number; delatT?: Record<string, number>; logg?: SamtalPost[] } // logg: samtalen som formade relationen (steg 16.3.344, minnsSamtal i relationer.ts); gralT: när de senast grälade (steg 16.1.178); delatT: när de senast gick igenom varje slags motgång ihop (steg 16.3.343, uppvaxt.ts)
// ett samtal relationen minns (steg 16.3.344): när, slaget, ämnet (k), vad det gällde (o), symbolen (i, när den inte är ämnets
// vanliga) och hur mycket samtalet ändrade tycket (d). Bara för den som läser personrutan; inget i spelet läser den
export interface SamtalPost { t: number; slag: import('./samtal').Samtalsslag; k: import('./berattelser').AmneId; o?: string; i?: string; d: number }
// det två har varit med om tillsammans (steg 3.9.6): gräl, slagsmål, lekslagsmål, strider sida vid sida och gåvor åt båda
// hållen (gav[0] är gåvorna från den med lägst id)
export interface RelMinne { gral?: number; slag?: number; lek?: number; sida?: number; gav?: [number, number]; illa?: number; fortal?: [number[], number[]]; tranat?: number; ed?: number; forson?: number; delat?: number; brollop?: number } // tranat och ed: tränat ihop och svurit samma hersir trohet (steg 16.1.132); brollop: bröllop mellan deras familjer // illa = gånger den ena gjort den andra illa i ett utbrott (steg 10.8.1), eller talat illa om eller ljugit om den andra så att hen fått veta det (steg 16.3.351). fortal = tiderna för det prat som räknats (fortal[0] är det som den med lägst id sagt)
// skulden (steg 10.8.1): vem det gällde, allvaret, när, relationen innan, texten ("slog") och styrkan nu (räknas om varje timme)
export interface Anger { om: number; namn: string; allv: number; t: number; op0: number; text: string; v: number; bad?: number } // bad = när hen senast bad om förlåtelse (steg 10.8.2)

export interface LogEntry { t: number; text: string; kind: 'birth' | 'death' | 'rel' | 'skill' | 'world' | 'move'; ids: number[]; byte?: ByteMinne; bnr?: number; fram?: number; match?: number; resa?: number; sam?: { slag: 'lar' | 'byte'; k: number; n: string; d: string[] }; m?: string } // byte = bytet raden handlar om (steg 4.5.4.17), bnr = bara dess nummer när en bybo minns bytet (p.byten), så att det inte sparas två gånger (steg 5.5.6), fram = framträdandets nummer (steg 5.4.7.1), match = matchens (steg 5.4.8.1), sam = raden samlar flera händelser av samma slag (SAMLA i folk.ts, steg 6.7.5), m = mallen raden skrevs ur (loggBer i berattelser.ts, steg 6.7.7)
// ett byte som det minns (steg 4.5.4.17): med raden i loggen, hos bybor som var med (p.byten) och hos handlaren. a köpte (m i
// byteKlart) och gav ag, b gav bg; p = priset i silver styck när bytet gjordes. fa/fb = var a:s och b:s filt låg (där sakerna
// syns gå från den ena filten till den andra), saknas när bytet gjordes från hand till hand
export interface ByteVara { k: string; n: number; p: number }
// forsok = buden i en affär med handlaren (steg 5.4.6.1), avbruten = de blev inte överens (ag och bg är då tomma), rel =
// hur mycket handlaren gillade bybon före och efter affären (−100 till 100)
export interface ByteMinne { nr: number; t: number; a: number; an: string; b: number; bn: string; ag: ByteVara[]; bg: ByteVara[]; fa?: { x: number; y: number }; fb?: { x: number; y: number }; forsok?: ByteForsok[]; avbruten?: true; rel?: [number, number]; arg?: string[] } // arg = argumenten i berättelsen (steg 5.4.6.2, handelsber.ts)
// ett bud i förhandlingen (steg 5.4.6.1): det kunden ville ha, det hen bjöd, vad handlaren krävde och vad budet var värt för
// hen (i silver), och om hen sa ja
export interface ByteForsok { vill: { k: string; n: number }[]; bud: { k: string; n: number }[]; krav: number; bjod: number; tro?: number; ja?: true } // tro = vad kunden trodde budet var värt för handlaren (steg 10.5.16)

// lerkrukorna byn behövde när ett arbete inte hittade någon ledig (steg 16.3.209, krukSaknas i vatskor.ts): tiden, hur många byn
// behövde i allt, slaget som fattades och hur många av det slaget byn behövde
export type KrukBehov = [number, number, string, number];
export interface State {
  pilSlit?: number; // pilarna som missat vid bågmålet, som slitage tills det blir en hel pil (trana.ts, steg 15.5.1)
  v: number; // numret på den senaste uppgraderingen av sparfilen (UPPGRADERINGAR i varld.ts)
  seed: number; founded: number; now: number;
  rngs?: Record<string, number>; // var i sin slumpföljd varje system är (slump.ts)
  varld?: import('./varlden').Varlden; // världen byn ligger i (steg 11.2.7, varlden.ts); testbyarna har ingen
  vackta?: State[]; // de väckta byarna, som går i samma slag som huvudbyn mot samma värld (steg 11.13.1, steg.ts)
  vackt?: number; // i en väckt by: radens nummer i världen; världens perioder räknas bara av huvudbyn
  besokare?: Record<number, number>; // en väckt by: besökarnas id i byn och deras id i huvudbyn, så att de de mött kan bli fasta (steg 11.13.14)
  vackFore?: import('./radtal').RadLast; // en väckt by: talen, teknikerna, tron och ledaren när den var byggd, så att det byn ändrat sedan kan läggas till raden när den somnar (steg 11.13.12)
  vackI?: number; vackRad?: import('./radtal').VarldRad; // en by som väcks: nästa byggare i BYGGARE (byn går inte förrän den är byggd) och radens tal som de var när väckningen började (steg 11.13.8)
  rester?: import('./vacktrester').PlatsRest[]; // resterna på en liten karta: rasade murar och trasiga vagnar (steg 11.13.26)
  vacktPlats?: number; recept?: string; // en liten karta för platsen nr i världen, efter kartreceptet (steg 11.13.25, vacktplats.ts)
  vackFran?: number; // en väckt by: när den började gå i slagen (steg 11.13.24, gränsen VACKT.vakenMax)
  vackHall?: 1; // väckt med testknappen: somnar inte förrän knappen trycks igen
  hist?: Historik; // byns historik: nyckeltal och krönika (historik.ts)
  bynVet?: import('./ort').BynVet; // det byn vet om platserna i världen (steg 11.4.6, ort.ts)
  textminne?: Record<string, string[]>; // textminnet (steg 6.7.3, 15.1.120): under '*' början på de sex senaste raderna i krönikan, oavsett mall, utan historiken
  notiser?: import('./notiser').Notiser; // notiserna som spelaren inte tagit bort (notiser.ts, steg 5.4.3)
  W?: number; H?: number; // kartans storlek (saknas i de äldsta byarna: 64×40)
  varldmark?: import('./varldmark').MarkId; // en väckt by: världsrutans marksort, som flyttar kartans trösklar (steg 11.13.2, kartrecept.ts)
  kart?: Kart; // var den gamla kartan ligger i en äldre by som fått den stora kartan (steg 2.10.9, kartflytt.ts)
  people: Person[]; rels: Record<string, Rel>; nextId: number;
  log: LogEntry[];
  lastAgeIdx: number;
  arbBehov?: { arb: Record<'mat' | 'ved' | 'bygga' | 'tand' | 'leta' | 'kol' | 'fron', number>; mal?: Record<string, { b: number; t: number }>; brist?: Record<string, number>; bv?: number; tv?: number; vantar?: number; tek?: Record<string, [number, number][]> }; // tv: tingen när bristen räknades (tingV i projekt.ts); tek: det teknikerna byn kan komma på i arbetet öppnar, vikten × bristen och kostnaden (teknikvarde.ts, steg 16.3.552); vantar: hur akut allt annat arbete som väntar är (steg 16.2.1); byns behov för arbetsordningen och arbetarna för varje rad, räknat en gång i timmen (val.ts steg 6.1.12–6.1.13; materialens buffert och lagrets plats, forradsmal.ts steg 6.2.14)
  resMatBehov?: [number, number][]; // portionerna mat som håller som resorna saknade när de vägdes, vägt efter resans värde (steg 15.1.94, resMatVill i matlagning.ts)
  krukBehov?: KrukBehov[]; // lerkrukorna byn behövde när ett arbete inte hittade någon ledig (steg 16.3.209, krukSaknas i vatskor.ts)
  karlBehov?: [number, number, string, number][]; // behållarna för vatten resorna behövde: tiden, så många byn skulle ha, sorten och det resan som väntar på dem är värd per dygn (steg 16.3.557, karlVill och karlVantar i forradsmal.ts)
  taltBehov?: [number, number][]; sadelBehov?: [number, number][]; facklaBehov?: [number, number][]; // facklaBehov: hur många som samtidigt behövde en fackla när någon inte fick någon (steg 16.3.57, facklaSaknas i ljus.ts); // tälten resorna med en natt på vägen behövde när de packades: tiden och antalet (steg 11.11.1, taltVill i forradsmal.ts)
  actForbruk?: Record<string, Record<string, number>>; // det varje handling tagit ur förrådet, glidande som forbruk (stationensHyllor, steg 16.1.171)
  forbruk?: Record<string, number>; // materialen som tagits ur förrådet, ett glidande medel över FORRAD.forbrukDygn (forradsmal.ts, steg 6.2.14)
  fire: Fire;
  seder: Seder;
  tron?: import('./religion').Tro[]; // trosriktningarna i byn (steg 4.1.2, religion.ts)
  troSkalor?: import('./religion').SkalaId[]; // skalorna som låsts upp efter de två första (steg 4.1.4, religion.ts)
  foretag?: import('./foretag').Foretag[]; nextForetag?: number; // företagen (steg 14.1.5, foretag.ts)
  anst?: import('./dagsarbete').Anst[]; // årets anställningar (steg 14.1.4, dagsarbete.ts)
  budget?: import('./budget').Budget; // styrets budget (steg 10.5.7, budget.ts)
  delning?: import('./delning').Delning; // byns rikedom och hur mycket av det nya som ges till byn (delning.ts)
  mark?: string; // markens grästäcke per ruta (stigar), packat
  skog?: string; // trädens tillväxt per ruta, packat
  tradSort?: string; // trädens sort per ruta (gran eller björk), packat (trad.ts, steg 5.1.6)
  buskar?: string; // buskarna och hur länge gräset stått orört per ruta, packat (buskar.ts, steg 6.5.3)
  barbuskar?: number; // 1 = bärbuskarna är utsådda (steg 6.5.4, buskar.ts)
  tradAlder?: string; // trädens ålder efter att de vuxit klart, dygn per ruta, packat (trad.ts, steg 5.1.4.2)
  stockar?: Stock[]; // fällda träd som ligger och väntar på att huggas
  stridRapporter?: { t: number; orsak: string; vinnare?: number; n: number; lek?: 1 }[]; // de äldre striderna (steg 8.8.10); lek: en lek eller brottning, som inget hot
  bynamn?: import('./bynamn').Bynamn; // byns namn (steg 10.9.1, bynamn.ts); saknas = Nybygget
  bynamnNej?: Record<string, number>; // namn som röstats ned och när de får tas upp igen (steg 10.9.3)
  kanda?: Record<number, number>; // byns samlade minne (ryktbarheten) av varje person som någon minns, räknat var fjärde timme (steg 10.6.14, rykten.ts)
  runstenar?: import('./skrift').Runsten[]; // runstenarna (steg 10.6.1, skrift.ts)
  skriftSedda?: [string, string][]; // stenarna och böckerna vid förra timmen, id och titel, så att krönikan säger när en är borta (steg 10.6.8)
  gravar?: import('./kvarlevor').Grav[]; gravplatser?: Record<string, { x: number; y: number }>; heliga?: import('./kult').HeligPlats[]; ritual?: import('./kult').Ritual; ritualKo?: import('./kult').Ritual[]; // graven, de heliga platserna och ritualerna (system 8.5)
  kvarlevor?: import('./kvarlevor').Kvarleva[]; nextKvar?: number; // det som blir kvar av en människa (steg 8.2.3, kvarlevor.ts)
  lager?: { x: number; y: number; w: number; h: number }; // lagerplatsen, rutor
  lagren?: import('./lager').Zone[]; // lagerplatserna
  gastTing?: import('./agande').Ting[]; gastTingNr?: number; // det gästerna bär (steg 10.1.8, gast.ts): samma slags ting som byns, men i en egen lista, så att byns räkningar inte ser dem
  ting?: import('./agande').Ting[]; nextTing?: number; // varje redskap för sig, det enda som sparas om redskapen: skick, ägare (0 = byn), vem som har det i handen eller bördan, rutan det ligger på stationen det hör till, vem som gjorde det och när, kvaliteten (agande.ts, kvalitet.ts)
  stackar?: { k: string; n: number; c: number; x: number; y: number; ag?: Record<string, number>; dold?: number }[]; // alla stackar med plats och skick (c: 1 = nytt), det enda som sparas om förrådet. ag = vems stacken är (lager.ts)
  delar?: Record<string, Record<string, number>>; forlust?: Record<string, number>; andelRest?: Record<string, number>; // det påbörjade per ägare och slag (under 1), det som försvunnit i delar, tills det blir hela saker, och det som blivit över av var och ens del när byn får en andel (steg 2.10.7, lager.ts)
  uppsatta?: Uppsatt[]; // de uppsatta facklorna (ljus.ts, steg 6.3.7)
  ljus?: TalgLjus[]; // talgljusen på borden och hyllorna inne (ljus.ts, steg 6.3.8)
  morkPlats?: Record<number, number>; // ruta -> hur många timmar någon varit vaken i mörker där, som avtar (ljus.ts)
  staPlats?: Record<number, number>; // ruta -> hur många timmar någon med en sittande handling stått där vid en brinnande lägereld utan sittplats, som avtar (kubbarna, ljus.ts, steg 16.1.139)
  kolnad?: number[]; // de kolnade stammarna efter en brand (steg 9.2.26, brand.ts): rutorna, torrakor tills de faller eller huggs
  stubbar?: { x: number; y: number; t: number; v?: number; kol?: 1 }[]; // stubbar efter fällda träd, t = när trädet fälldes, v = träet den ger när den grävs bort (steg 6.5.7)
  nextStock?: number; fallda?: number; satta?: number; /* plantorna byn satt som inte räknat av ett fällt träd än (steg 16.3.322, tradFallt i seder.ts) */ skogLangt?: 0 | 1; // skogen att fälla står långt från byn (steg 15.1.159, skogsvard.ts)
  matSnitt?: number; // maten i förrådet i dygn för alla, glidande snitt över ungefär ett år (liv.ts)
  halvfallt?: Record<number, number>; // träd som någon har börjat fälla: ruta -> hur länge (ms) man har arbetat med det (paborjat.ts)
  fynd?: string; // hur mycket som tagits ur varje plats (bär, vilt, fisk), packat
  byggen?: import('./byggnad').Bit[]; hus?: import('./byggnad').Hus[]; byggV?: number; nextBit?: number; byggSok?: Record<string, number>; /* spärren per byggbehov och ägare (byggplan.ts, steg 15.1.47) */ byggBehov?: Record<string, number>; hyllPlan?: { x: number; y: number; t: number }; /* hyllan byggplanen valt (steg B.37) */ mjardar?: import('./fisk').Mjarde[]; torg?: { x: number; y: number; w: number; h: number }; infart?: { klar?: 1; stopp?: 1 }; bryggV?: number; byplan?: import('./byggplan').Byplan; // väggar, golv och öppningar, husen byn planerat, ändringsräknare
  kal?: { t0: number; a0: number; b0: number }; // kalendern: tidsåldern a0 började t0 och slutar måndagen b0 (dagens nummer), se tid.ts
  forbVarde?: number; // nyttan av förbättringen byn bygger på, som Byggplanen räknade den (byggplan.ts, steg 16.3.650)
  ruttet?: number; // mat som ruttnat bort på sistone (glöms med tiden, byggnader.ts)
  skramma?: number[]; // fälten som har en fågelskrämma (steg 9.7.11, odling.ts)
  tamdjur?: import('./tamdjur').Tamdjur[]; nextTam?: number; // de tama djuren (fas 9.8, tamdjur.ts) och nästa lediga nummer
  angar?: import('./slatter').Ang[]; // slåtterängarna (steg 9.8.9, slatter.ts)
  hamlade?: import('./slatter').Hamlat[]; // de hamlade björkarna (steg 9.8.16, slatter.ts)
  godsel?: number; // gödseln från fähuset som ännu inte blivit en hel rest i komposten (steg 9.8.9)
  hagar?: import('./hage').Hage[]; // hagarna (steg 9.8.4, tamdjur.ts)
  tjarat?: Record<number, number>; // staketets rutor som tjärats, och till när (steg 13.5.1, tjara.ts)
  staket?: number[]; // rutorna med staket (steg 9.7.10, odling.ts)
  sophog?: { x: number; y: number; n: number }; // sophögen och resterna på den (steg 9.7.5, rester.ts)
  bord?: Record<number, number>; // bördigheten på de rutor där den inte är full (steg 9.7.2, odling.ts)
  special?: import('./special').Special[]; // byns egna rätter och drycker (steg 10.7.29, special.ts)
  kockHand?: Record<string, number>; // hur skicklig kocken var, per slag av lagad mat i förrådet (0–1, steg 9.6.4, matlagning.ts)
  rattAv?: Record<string, Record<string, number>>; // vad varje slag av rätt i förrådet är lagad av: råvaran → andelen av portionerna (steg 16.3.101, matlagning.ts)
  atTakt?: number; atSist?: number; // det byn äter per person och dygn (glidande snitt) och räknaren atit förra timmen (ekonomi.ts, atSteg)
  stat?: Record<string, number>; // räknare: svamp, fiskeförsök, napp, fångst med mera
  tekAntal?: Record<string, number>; // statistiken som teknikernas antal-sätt läser, som den var förra timmen (antalSteg i teknik.ts, steg 16.2.10)
  sjoar?: Record<number, import('./sjo').SjoStat>; // fiske och bad per sjö (sjo.ts)
  stationer?: import('./stationer').Station[]; nextStation?: number; // arbetsstationerna, som slaktbänken (stationer.ts)
  varldFro?: number; varldNr?: number; // världens frö när byn fått en ny värld i testläget, och hur många gånger (steg 12.3.1, nyvarld.ts)
  branningar?: import('./brann').Branning[]; // kolmilorna och blästerugnarna som brinner (brann.ts, steg 12.2.1)
  falt?: import('./odling').Falt[]; nextFalt?: number; // fälten (steg 2.10.3, odling.ts)
  vader?: import('./vader').VaderMinne; // fukten och snön på marken (steg 2.11.1, vader.ts)
  is?: import('./is').IsMinne; // vattnets temperatur och isens tjocklek (steg 2.11.3, is.ts)
  brasa?: { vill: number; x: number; y: number }; // byn vill ha en lägereld till (0 till 1) nära mitten av sovplatserna x, y (brasor.ts, räknas varje timme)
  fangEld?: Record<number, number>; // den lilla elden i fängelset (steg 11.12.4, fangelse.ts): huset → när den brunnit ut
  eldar?: Fire[]; // lägereldarna efter den första (s.fire), med plats (at) och nummer (id), steg 4.5.6.8 (eld.ts, brasor.ts)
  flackar?: import('./smuts').Flack[]; // fläckar på marken som bleknar: toa-smutsen (smuts.ts)
  smutsMat?: Record<string, number>; // så mycket av förrådets mat (saken → mängd, vägd efter smutsen) som plockats där det var toa-smuts (steg 10.11.14)
  blod?: import('./blod').Blodflack[]; // blodet på marken (blod.ts): utseendet, maten som ruttnar och såren som smutsas (smuts.ts)
  hygien?: number; // hur mycket byn vet om att toa-smutsen gör vattnet sjukt (0–1, smuts.ts, steg 2.7.2)
  sankta?: { vem: number; namn: string; x: number; y: number; t: number; sjo: number; med?: string[]; gavor?: number; saker?: import('./kvarlevor').GravSak[] }[]; // de döda som sänkts i sjön (steg 10.4.5), och gåvorna vid stranden (steg 10.4.8)
  fangTagen?: number[]; // när byn tog fångar i strider de senaste FANG.domDygn dygnen (fangelsePlatser, steg 16.1.154)
  senasteBrott?: Partial<Record<import('./rykten').HandelseTyp, import('./lagar').LagHandelse>>; // det senaste av varje slag av dålig gärning, som lagen som kommer ur det minns (steg 16.3.326, rykten.ts)
  styre?: import('./styre').Styre; // ledaren, påbuden, straffen och vågskålarna (steg 3.5, styre.ts)
  djurHalsa?: import('./djur').DjurHalsa[]; djurDoda?: { id: number; t: number }[]; // skadade och dödade djur (steg 3.7.13, djur.ts)
  vilt?: Record<string, { b: number; n?: Record<number, number> }>; // viltets bestånd kring byn per art (VILDARTER) (1 = som när byn grundades) och storleken på de flockar som syns nu, efter flockens id (steg 15.1.169, djur.ts)
  bjornMott?: { ar: number; ids: number[] }; // de som mött björnen i år (steg 6.6.5, bjorn.ts): var och en en gång per år
  bjornNara?: { t: number; nu?: 1 }; // när björnen senast var så nära husen eller djuren att den är ett hot (BJORNMOTE.hotNara), och om den är det nu (steg 16.3.191, bjorn.ts)
  bjornHundT?: number; // när vakthunden sist lyssnade efter björnen (steg 15.1.137, bjorn.ts): en gång per minut i spelet
  // björnjakten (steg 6.6.6, bjorn.ts): när och av vem björnen senast sågs, jägarna och den som kallade, och året björnen fälldes
  bjornJakt?: { ar: number; sedd: number; sag: number; x?: number; y?: number; jagare?: number[]; kallare?: number; kallTill?: number; jaktTill?: number; samlas?: number };
  bjornFalld?: number;
  banerForlust?: { t: number; av?: number }; // när fienden senast tog byns baner, och byn som tog det (steg 15.5.14, baner.ts)
  flagga?: import('./flagga').Flagga; // byns flagga som den vävdes på det senaste banret (steg 15.5.11–15.5.12, flagga.ts)
  flod?: { niva: number; hogst?: number; mindes?: 1 }; // översvämningen (steg 3.8.3, flod.ts): så många rutor upp på land som vattnet står, det högsta det nått och om byn redan minns det (steg 3.8.7)
  foretagLart?: Record<string, number>; // så stor del av de väntade kunderna ett stängt företag fick (stangning.ts)
  hemburet?: Record<string, number>; // värdet (grundvärde) som burits hem i varje arbete sedan förra timmen (kopbuffert.ts, steg 15.1.19)
  samlaGer?: Record<string, { v: number; h: number }>; // det glidande medlet av värdet som burits hem och timmarna i arbetena, för maten och veden (kopbuffert.ts)
  turer?: Record<number, { act: Act; mat?: string; fran: number; valt?: number; tim?: number }>; // turerna efter mat och ved som pågår, per person, och tiden som redan är räknad (mattimme.ts, steg 16.3.586); valt = när uppgiften valdes; tim = timmarna utan byte, för arbetena med tomhant i ACTS (steg 16.3.640)
  turUtfall?: Record<string, { byte: number; h: number; t: number }>; // timmarna ute som nyligen gav ett byte (byte) och alla (h), bleknade till tiden t, per arbete med tomhant i ACTS (turUtsikt i mattimme.ts, steg 16.3.640)
  turTid?: { redskap: Record<string, number>; arbete: Record<string, number> }; // timmarna i turerna sedan förra timmen: turerna efter mat per arbete och redskap (mattimme.ts), och alla per arbete (kopbuffert.ts)
  matHem?: Record<string, Record<string, number>>; // portionerna av varje matslag som burits hem i turerna efter mat sedan förra timmen, per arbete och redskap (mattimme.ts, steg 15.1.212)
  matTimmar?: Record<string, { n: number; h: number; av?: Record<string, number> }>; // det glidande medlet av portionerna (av: per matslag, steg 16.3.403) och timmarna i turerna efter mat, per arbete och redskap (mattimme.ts)
  arbTim?: Record<string, number>; // byns arbetstimmar per dygn i varje handling som har redskap eller går fortare vid en station, glidande (steg 16.3.314 och 16.3.548, redskapVikt och stationsTid i projekt.ts)
  arbTimNy?: Record<string, number>; // arbetstimmarna i varje sådan handling sedan förra timmen (thinkWhileWorking i teknik.ts)
  husAffar?: { hus: number; ag: number; t: number }; // ett hus som ska byta ägare när köparen och säljaren möts (steg 7.2.12, byggplan.ts)
  flodHot?: number; flodBlot?: number; flodMinne?: number; // medan vattnet stiger: så många rutor upp på land som byn bär undan maten från; så många som är blöta (vattnet står där nu eller stod där nyss, ingen sover där); och så högt som byn minns att vattnet nått (inget byggs där). Räknas varje timme (steg 3.8.7, flod.ts, flodHotad i sjo.ts)
  tornadoStig?: number[]; // rutorna där tornadon slet upp gräset till en jordstig, bara för bilden (steg 6.4.13): de syns tills gräset vuxit tillbaka
  tornado?: import('./tornado').Tornado; // tornadon som drar fram (steg 3.8.4, tornado.ts): banan, hur långt den kommit och vad den gjort
  kartStrider?: import('./kartstrid').KartStrid[]; kartStridNr?: number; // striderna som pågår på kartan (steg 10.1.4, kartstrid.ts)
  stegRest?: number; // (äldre sparning: det som var kvar av ett delat slag; tas bort)
  skuld?: number; // sekunder som ska räknas men inte räcker till ett helt slag (step i steg.ts, steg 10.2.14)
  vagnytta?: Record<number, [number, number]>; // vägnyttans minne (vagnytta.ts, steg 16.3.24): rutans index till sekunderna en väg sparar där och när de senast ändrades
  rumBrist?: Record<string, number>; // rummets brist på finhet (forvantan.ts, steg 16.3.2): skillnaden mot förväntan gånger timmarna, för var och en som sover eller äter där; glöms på FORVANTAN.bristTim
  finhet?: Record<string, number>; // rummens finhet 0–1 per rum (nyckeln är rummets minsta ruta), räknad vid timmens början (rum.ts, steg 14.1.1)
  rumPlus?: Record<string, string[]>; // rummens plus per rum (nyckeln är rummets minsta ruta), räknade vid timmens början (rum.ts, steg 12.1.210)
  takter?: Record<string, number>; // när varje rad i TAKTER räknades sist (steg 10.2.14, steg.ts)
  bjornUndan?: { fran: number; till: number; x0: number; y0: number; x1: number; y1: number }; // björnen går bort efter en strid (steg 9.2.30)
  larmV?: number; // ökar när något händer i ett larm (någon skadas, faller eller dör), så att rollerna väljs om (steg 9.5.19, roller.ts)
  utanPlats?: { v: number; f?: number; t: number }; // det som legat på marken utan plats i lagret och tar skada där, ett medel över de senaste dygnen: v högar och f grundvärde förlorat per timme (steg 12.1.18 och 16.3.123, lager.ts)
  plockat?: Record<string, { n: number; t: number }>; // det som plockats av grenar och stenar på en ruta och när (steg 9.2.53, steg.ts); det växer tillbaka
  testTorr?: 1; // testläget: marken är torkad helt (steg 9.2.24, brand.ts); bara i kopian av byn
  nedslag?: { x: number; y: number; t: number }[]; // blixtens senaste nedslag (steg 9.2.21, brand.ts): gränssnittet ritar blixten där
  retade?: import('./bin').Retat[]; // de uppretade bina (steg 10.10.27, bin.ts)
  forlustFore?: Partial<Record<import('./tankelage').Olycka, { t: number; v: Record<number, number> }>>; // förmögenheten när en olycka började (steg 12.1.131, tankelage.ts)
  brand?: import('./brand').Brand; // eldsvådan som brinner (steg 3.8.5, brand.ts): rutorna som brinner och det den gjort
  aska?: [number, number][]; // rutorna som brann nyss och när (steg 3.8.5, brand.ts): marken är svart en tid
  sjoTorr?: { niva: number; tomma: number[]; v: number; t: number; pa?: true; regn?: number }; // torkan (steg 3.8.2, torka.ts): så många rutor vid kanten som är torr sjöbotten, sjöarna som torkat ut, ändringsräknaren, när det senast ändrades, om torkan pågår och regnet sedan vattnet steg senast
  motgang?: { varslad?: number; klok?: number; pagar?: { k: import('./motgang').MotgangId; t: number; dog: number } }; // motgången som byn varslats om (när den börjar), den som den klokaste anat (steg 3.8.6) och den som pågår (steg 3.8.1, motgang.ts)
  vinterDog?: number; // under istiden: hur många som svultit och frusit ihjäl i byn när den började (vinterSlut i religion.ts, steg 16.3.214)
  vargar?: Vargflock[]; vargNr?: number; // vargflockarna på kartan och hur många som kommit (steg 3.7.1, varg.ts)
  djurSkramd?: { g: number; t: number }[]; // kaningrupper som skrämts av en jägare, och när (steg 3.7.3, jakt.ts)
  djurKast?: import('./djur').DjurKast[]; // vilda djur som tornadon kastat, tills de gått tillbaka till sin flock (steg 16.3.194, djur.ts)
  djurFlykt?: { g: number; t: number; dx: number; dy: number; sek?: number }[]; // kaningrupper som flytt från en jägare: från tiden t så här långt (steg 4.5.4.1, djur.ts)
  kaninStart?: Record<string, { x0: number; y0: number; x1: number; y1: number; n0: number } | null>; // där kaningrupperna dök upp och vart de glider, per grupp och tid (steg 6.6.8, djur.ts)
  flockStart?: Partial<Record<import('./djur').VildArt, Record<string, import('./djur').Flockstart | null>>>; // där flockarna och fåglarna dök upp, per art, flock och tid; null: ingen ruta passade (steg 16.3.519, djur.ts)
  bjornVag?: { t0: number; v: { x: number; y: number; fram: number; gar: number; bar: boolean }[] | null }; // björnens väg i dag, räknad när dygnet började och sparad i byn, så att den är densamma efter inläsning (steg 6.6.4, djur.ts)
  faglarBorta?: { x: number; y: number; t: number }[]; // platser där fåglarna flugit bort från kartan, och när (steg 6.6.3, djur.ts)
  sportBast?: Record<string, number>; // den bästa i varje sport (personens id, steg 4.3.1.2)
  fram?: import('./framtradande').Fram; framKvall?: number; framNr?: number; // framträdandet som pågår och kvällen då det senaste hölls (steg 4.3.2.1)
  framtradanden?: import('./framtradande').FramMinne[]; // de senaste framträdandena
  matcher?: import('./sport').MatchMinne[]; matchNr?: number; // de senaste matcherna (steg 5.4.8.1)
  overl?: import('./byte').Overl[]; filtar?: import('./byte').Filt[]; filtNr?: number; byteNr?: number; bytt?: import('./byte').Bytt[];
  rovareFler?: import('./rovare').Rovarflock[]; // flockar som väntar på att få gå (steg 8.7.18)
  rovare?: import('./rovare').Rovarflock; rovarNr?: number; rovarVila?: number; // rövarflocken på kartan, hur många som kommit och när nästa tidigast kommer (steg 4.4.5, rovare.ts)
  klaner?: import('./klaner').Klan[]; klanNr?: number; // klaner = grannklanerna i en sparad by från före v531, som blir världens byar (steg 11.2.15, grannbyar.ts); klanNr = nästa nummer för en grannbys förbindelse
  stationsVikt?: Record<string, number>; // det som väntar på varje station byn saknar, vikten × bristen, försöken och tiden den sparar, räknat en gång i timmen (steg 16.3.456, 16.3.486 och 16.3.548, stationsvarde.ts)
  fordonsVarde?: Record<string, number>; // vad stenen byn inte kan köra är värd, på fordonet som kan köra den, räknat en gång i timmen (steg 16.3.457, stationsvarde.ts)
  projektSaknar?: Record<string, import('./projekt').ProjektSaknar>; // det byns projekt saknar, per material, räknat en gång i timmen (steg 10.5.17, projekt.ts)
  handelsMal?: import('./handel').HandelsMal; // varorna byn gör att byta med handlaren, räknat en gång i timmen (steg 10.5.13, handel.ts)
  epidemi?: { k: import('./sjukdom').SjukId; ids: number[]; skriven?: 1 }; // utbrottet som pågår (steg 9.5.5, sjukdom.ts)
  handlare?: import('./handel').Handlare; handlarVantar?: number[]; handlarNr?: number; // handlarVantar: byarna (radernas nummer) vars handlare kommit fram till kartans kant och väntar på att få gå in (steg 11.6.8)
  gastNr?: number; // handlaren som är på besök, när nästa kommer och hur många som kommit (steg 4.4.1.2, handel.ts) // det som syns gå från hand till hand och filtarna med det som byts (bara för bilden), och det som nyss bytts bort (steg 4.4.1.1, byte.ts)
  fest?: import('./kultlatt').Fest; // festen vid högtiden (steg 10.7.19, kult.ts)
  sport?: import('./sport').Match; // matchen som pågår eller väntar på spelare (steg 4.3.1, sport.ts)
  borta?: Borta; // sammanfattningen efter bortavaron som spelaren inte stängt än (steg 3.10.22, ui/spara.ts); simuleringen rör den inte
}
// sammanfattningen efter bortavaron (steg 3.10.22): när den började, hur många som fötts och dött då, och vad var och en
// kunde (kunskapen, 0–1) och trodde (lärdomarna som 'slag:plats') då. Sparas med byn tills spelaren stänger den
export interface Borta { fran: number; fodda: number; doda: number; folk?: number; kan?: Record<number, { k: Record<string, number>; l: string[] }> } // kan: bara i äldre sparfiler (före steg 5.4.3.4)
// en vargflock (steg 3.7.1, varg.ts): vargarnas id (den första leder flocken), var den är och vart den går (mx, my), när den
// drar vidare, hungern (0–1), vad den gör, personen den anfaller, när den senast sågs och av vem (sag, steg 3.10.20) och jägarna efter den.
// dorr = öppningen (rutan) där den väntar utanför en stängd dörr, och vantar = sedan när (steg 3.7.21)
export interface Vargflock { sx?: number; sy?: number; id: number; vargar: number[]; x: number; y: number; mx: number; my: number; gar: number; hunger: number; gor: 'stryker' | 'smyger' | 'anfaller' | 'vantar' | 'ater' | 'flyr'; kropp?: number; /* kvarlevan flocken äter av (steg B.11) */ byte?: number; sedd?: number; sag?: number; jagare?: number[]; kallare?: number; kallTill?: number; jaktTill?: number; samlas?: number; dorr?: { x: number; y: number }; vantar?: number; trottnat?: true; valp?: true; tam?: number; vag?: { m: number; t: number[]; ingen?: true }; vagT?: number } // vag: rutorna runt det som står i vägen, mot målet m (ga i varg.ts). valp: en vargvalp går med flocken (steg 9.8.2, tamdjur.ts)
// ett fällt träd: ved och grenar som finns kvar att hugga ut
export interface Stock { id: number; x: number; y: number; ved: number; grenar: number; mossa?: number; av?: number } // mossa = bara i äldre sparfiler (före steg 12.1.6), den som fällde (steg 9.2.87)

// ---------- seder ----------
// Byns gemensamma värderingar, -1..1. Registret (SEDER) står i seder.ts.
// v = sederna nu, ev = tillskott från händelser (bleknar), at = senaste omräkning
export interface Seder { v: Record<import('./seder').Sed, number>; at?: number; sida?: Partial<Record<import('./seder').Sed, -1 | 1>> /* sidan vågen senast lutade åt (steg 15.2.7) */ } // händelserna som flyttade byns seder direkt (ev, log) togs bort i steg 4.5.4.9

// ---------- eldstäder och tänddon ----------
// Eldstäderna som finns: lägerelden och härden i huset (steg 7.5.3). Välbehaget och vilan vid elden räknas ur eldstaden för den eld
// som värmer personen mest (steg 10.2.109).
// spread = relativ risk att elden tar sig ut i omgivningen (brand.ts läser den).
export interface Hearth { id: string; name: string; desc: string; indoor: boolean; maxFuel: number; burn: number; radius: number; comfort: number; spread: number }
export const HEARTHS: Hearth[] = [
  { id: 'lagereld', name: 'Lägereld', desc: 'Trä staplat på marken innanför en ring av stenar. Lätt att göra, men mycket värme går förlorad och den kan inte stå inomhus.', indoor: false, maxFuel: 6, burn: 0.5, radius: 5, comfort: 0.04, spread: 1 },
  { id: 'hard', name: 'Härd', desc: 'Stensatt härd i golvet med rökhål i taket. Den första elden som går att ha inomhus.', indoor: true, maxFuel: 10, burn: 0.4, radius: 6, comfort: 0.07, spread: 0.3 },
];
// chance = chans per försök, grass/sticks = tändmaterial per försök, minutes = tid per försök
export interface Igniter { id: string; name: string; chance: number; grass: number; sticks: number; minutes: number; tek?: string; med?: string; slits?: number; slar?: string } // tek = tekniken den som tänder ska kunna (annars id), med = det som behövs bredvid (flintan som stålet slås mot), slits = så många försök redskapet håller (steg 12.2.12), slar = saken som slår eller slås mot och kan spricka vid ett misslyckat försök (ELD.flintSprack, steg 16.3.138)
export const IGNITERS: Igniter[] = [
  { id: 'flinta', name: 'Flinta', chance: 0.035, grass: 3, sticks: 3, minutes: 2, slar: 'flinta' },
  { id: 'bagborr', name: 'Bågborr', chance: 0.13, grass: 2, sticks: 1, minutes: 2, slits: 60 }, // steg 10.6.13: ungefär tre försök där flintan tar tretton; håller 60 försök
  { id: 'eldstal', name: 'Eldstål och flinta', chance: 0.45, grass: 1, sticks: 1, minutes: 2, tek: 'smedja', med: 'flinta', slits: 400, slar: 'flinta' }, // steg 12.2.12: smids i smedjan
];

// nyckeltalen i tal-ordning: [tid, värde, värde, …] per timme och per dygn, och krönikans rader [tid, text]
export interface Historik { tal: string[]; tim: number[][]; dygn: number[][]; kronika: ([number, string] | [number, string, string] | [number, string, string, number])[]; kartor?: [number, string][]; rik?: RikRad[] } // kartor: en bild av kartan per dygn (kartminne.ts, steg 5.4.5.2); rik: byns rikedom per dygn (historik.ts, steg 6.9.13)
// tid, förrådets, redskapens och husens värde, varje levande persons förmögenhet (id till värde) och antalet av varje sak
export type RikRad = [number, number, number, number, Record<string, number>, Record<string, number>];
export interface FireLog { t: number; k: 'tänd' | 'fyll' | 'slocknade' | 'glöd' | 'sprack'; id?: number; n?: number }
export interface Fire {
  blot?: number; // så stor del av bränslet som är blött (steg 7.3.4)
  hearth: string; fuel: number; lit: boolean; emberUntil?: number; ring?: boolean; // ringen av stenar runt eldplatsen
  med?: string[]; // tillbehören på härden: stekhällen (steg 10.2.87)
  litAt?: number; litBy?: number; burned: number; // denna eld
  totalBurned: number; litSec: number; lightings: number; outs: number;
  tries: number; tryTotal: number; tryProg: number; // försök sedan elden senast brann, totalt, sekunder in i pågående försök
  fills: Record<string, number>; log: FireLog[];
  want?: number; wantBy?: number; wantWhy?: string; // största önskan om ved på elden just nu, och vems
  brukare?: number; // hur många som hör till elden just nu (stepFire): de mest använda sköts först när veden tryter
  ash?: number; ashUntil?: number; // kolhög efter en utbrunnen eld
  at?: { x: number; y: number }; // var elden står om den flyttats (steg 2.10.4); annars där kartan lade den (getMap(seed).fire)
  flytt?: { x: number; y: number; varfor: 'plats' | 'vuxit' }; // elden ska flyttas hit (eldflytt.ts); den som avbryts börjar om
  // en lägereld till (steg 4.5.6.8, s.eldar): numret (task.ref för den som eldar, tänder eller hämtar kol vid den), de som har
  // sin sovplats närmast den (räknas varje timme i brasor.ts), när den slocknade och när ringen lades
  id?: number; folk?: number[]; ut?: number; klar?: number;
}

// en fackla som satts upp i marken eller på en vägg (ljus.ts, steg 6.3.7): rutan, hur mycket som är kvar av den (c, 0–1),
// om den brinner och sedan när (tandT), och åt vilket håll väggen den sitter på står (vx, vy; ingen = i marken)
export interface Uppsatt { x: number; y: number; c: number; tand?: true; tandT?: number; vx?: number; vy?: number }
// ett talgljus som står på ett bord eller en hylla inne (ljus.ts, steg 6.3.8): stationen, hur mycket som är kvar (c, 0–1), om det brinner
export interface TalgLjus { st: number; c: number; tand?: true; tandT?: number; k?: string } // k: sorten i LJUSSORTER (ljus.ts, steg 10.10.23), ingen = talgljus
