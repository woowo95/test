import { skrivVanor } from './vanor';
import { KLOCKA, SLAGHINDER } from './klocka';
// Gästerna är personer (steg 9.2.111, "Ekonomi och handel: Gästerna är personer" i designdokumentet): handlaren, rövarna,
// främlingarna och de andra som kommer till byn är människor av samma slag som byborna. En gäst ligger bland folket
// (s.people) med en gästrad (gast: sorten, klanen och hemmet) och ett negativt id, så att hen aldrig tar en bybos id och
// är samma part i ett byte som förut (byte.ts). Det som bara gäller byn (invånare, befolkning, seder, styre, omröstningar,
// arbetsordning, förråd) räknar bara byborna: alive() och living() i folk.ts släpper inte in gäster. Gästens egen kropp,
// egenskaper och färdigheter räknas ur byns frö och gästens nyckel med hash3, aldrig ur spelets slumpföljder, så att byn
// utvecklas likadant vare sig en gäst kommer eller inte. Ett nytt slag av gäst är en rad i GASTSORTER
//
// Ur den långa kodkartan (steg 16.1.47):
// Gästerna är personer (steg 9.2.111): registret `GASTSORTER`, gästraden `GastRad` (sort, klan, hem; för rövarna vapnet,
// bytet, vägen och spåret för bilden) på `Person.gast`, `nyttGastId` (−1e9 − `s.gastNr`, handlaren har −handlarNr),
// `nyGast` som skapar en gäst som en bybo ur byns frö och gästens nyckel (hash3, ingen slump ur byns följder),
// `gastLever`, `gasterNu`, `gastAv`, `hp` (handlaren som person) och `gastGar`. En gäst har ett negativt id, samma som
// hens id i bytena. Det gästen bär är ting som byns (`Ting` i `agande.ts`) men i en egen lista, `s.gastTing`, så att
// byns räkningar inte ser dem; frågor om vad en viss person har på sig eller i handen (`paSig`, `heldBy`, `ownedBy`,
// `personKampe`) läser båda listorna (`allaTing`). `gastVapen` och `gastTingOf` ger det en gäst bär, och `gastTingBort`
// låter den döde tappa det hen höll i.
import type { Person, State, Stat, Skill, Task } from './typer';
import { HANT_SKILLS, STATS, SKILLS, inMap } from './typer';
import { hash3 } from './slump';
import { klanTatKrok } from './tatkrok';
import { EGENSKAP, count, nyPerson, relKey, relKopia } from './folk';
import { SAKER, isTool } from './saker';
import { tingNas, carryOff, dropLoad, laggIn, ownedAll, releaseOwner } from './lager';
import { newTing, type Ting } from './agande';
import type { HVara } from './handel';
import { BYN } from './egendom';
import type { KlanPerson } from './klaner';
const klanById = (s: State, id: number | undefined) => id === undefined ? undefined : s.varld?.rader?.find(r => r.syn?.id === id)?.syn; // som i klaner.ts, utan att importera den (cirkeln gastliv–klaner)

// efter: det som händer när gästen pratat klart med ledaren (framlingSteg i liv.ts): byn avgör om främlingen får stanna
// (beslut), och sändebudets besked verkar (besked, steg 11.6.23)
export interface GastSortDef { namn: string; ber?: true /* sorten har egen mat med sig, och saknar hen mat byter hen till sig eller ber byborna om den (steg 16.3.558, frammemat.ts) */; fard?: true /* sorten kom med en färd vars packning är maten hem, och blir vid sin filt eller i lägret */; efter?: 'beslut' | 'besked'; prat?: 'pratadeFramling' /* tanken (TANKAR) den som tar emot gästen får när samtalet börjar; beskedets tanke kommer när det är slut (beskedVerkar i liv.ts, steg 16.3.247) */; titel?: string /* före namnet i loggen, så att det syns vem hen är (steg B.3) */; anfaller?: true /* sorten kommer för att anfalla byn: namnet på kartan har anfallarens färg (SIDOR i ui/namnskyltar.ts, steg 16.3.62), och en stängd dörr är ett hinder tills den är sönderhuggen (gaMot i rovare.ts, steg 16.3.377) */;
  // hur sorten ser ut på kartan och i porträttet (steg 16.3.395, skapad i ui/utseende.ts). Utan fältet: personens egna drag och det hen bär,
  // som en bybo. Med fältet slumpas utseendet ur namnet och byns frö: 'bart' visar då bara det hen bär, 'kladd' också kläderna ur slumpen
  utseende?: 'bart' | 'kladd' }
export const GASTSORTER = {
  handlare: { namn: 'Handlare', ber: true, fard: true, titel: 'Handlaren', utseende: 'kladd' },
  rovare: { namn: 'Rövare', titel: 'Rövaren', anfaller: true, utseende: 'bart' },
  framling: { namn: 'Främling', ber: true, efter: 'beslut', prat: 'pratadeFramling', titel: 'Främlingen' },
  sandebud: { namn: 'Sändebud', ber: true, efter: 'besked', titel: 'Sändebudet' },
  fange: { namn: 'Fånge', titel: 'Fången', utseende: 'bart' }, // en motståndare som gett upp eller låg kvar när byn kuvade (steg 11.12.6, fangeSteg i rovare.ts)
  folje: { namn: 'Följe', ber: true, fard: true }, // karavanens följe, som sitter i lägret utanför byn (steg 11.11.6, handel.ts)
  kund: { namn: 'Gäst', ber: true, titel: 'Gästen' }, // den som kommer till ett företag (steg 14.1.11, foretagsgast.ts)
  besok: { namn: 'Besökare', ber: true }, // resenärer i en by som lever: huvudbyns i en väckt by, med hela sin person (steg 11.13.10, vacktgast.ts), och andra byars färdfolk hos oss (steg 16.3.558)
  torg: { namn: 'Marknadsgäst', ber: true, titel: 'Marknadsgästen' }, // grannbyns folk som kommer till marknaden (steg 15.2.15, marknadsgast.ts)
} as const satisfies Record<string, GastSortDef>;
export type GastSort = keyof typeof GASTSORTER;
// namnet i loggen: gästen med sin sort före (Rövaren Ulf), byborna med bara namnet
export const loggNamn = (p: { name: string; gast?: { sort: GastSort } }) => { const t = p.gast && (GASTSORTER[p.gast.sort] as GastSortDef).titel; return t ? `${t} ${p.name}` : p.name; };
// mat är portionerna kvar i packningen och sover att gästen sover (steg 9.2.113, gastvardag.ts).
// drakt är det som bara syns (rövarnas luva, duk och mörka skinnrock, steg 10.1.8); vapnet och kläderna är ting hen bär (s.gastTing).
// bar, spar, pk och anhorig gäller rövarna (steg 9.2.112, rovare.ts): bytet hen bär, vägen för bilden
// (tid och plats efter varandra), rutorna kvar på vägen och rutan hen hittat vägen till och vems anhörig hen är när flocken hämnas
export interface GastRad { linje?: [ruta: number, egen: 0 | 1] /* vägens nästa punkt, och om hen går dit på sin egen linje (gaMot i rovare.ts) */; fard?: number /* numret på färden hen kom med, som väntar på hen (steg 16.3.558, folkIn i byhandling.ts) */; hemma?: number; syn?: number; fick?: Record<string, number>; vantaMat?: number; hemNu?: 1; /* maten (steg 16.3.558): när resenären i en väckt by väntas vara hemma och byns syn på hembyn, portionerna hen fått här, hur länge hen väntar på mer innan hen väger igen, och att hen vägt klart och går hem */ igen?: 1; /* gästen har varit här förut (gastTillbaka, steg 16.3.241) */ arbete?: import('./vackthjalp').HjalpId; akt?: import('./typer').Act; runda?: { i: number; kvar: number; x: number; y: number; till?: number }; ejVag?: { id: import('./vackthjalp').HjalpId; till: number }; /* besökaren som hjälper byn (steg 16.3.359, vackthjalp.ts): arbetet hen valt, handlingen just nu, vaktens runda och arbetet dit ingen väg fanns */ leta?: number; /* platsen hen letar igenom i en hämnd: husets id eller BYMITT (steg 16.3.376) */ fel?: string[]; /* varorna vars köp föll under besöket (steg 15.1.56) */ taVid?: { x: number; y: number; mx: number; my: number; hog?: 1 }; /* rövarens plats vid förrådet eller dörren (steg B.49), eller nästa hög hen går till (hog, steg 15.1.65) */ hog?: { x: number; y: number }; dorr?: number; /* högen hen valt som ligger bakom en stängd dörr, och dörren (byggbitens id) hen valt på vägen till målet (steg 16.3.377) */ tander?: { bit: number; x: number; y: number; kvar?: number }; /* husväggen (byggbitens id) rövaren tänder, var hen står och hur länge till det tar (ms, steg 16.3.378) */ tandEj?: number; /* när hen sist inte kom fram till väggen */ eldar?: { n: number; tog: number; nu: { i: number; t: number; intill: number }[] }; /* rövarens försök att tända hus under anfallet: hur många, hur många som spridit sig, och de som ännu brinner utan att ha spritt sig (rutan, brandens tid och hur många rutor intill som brann eller brunnit från början, steg 16.3.532) */ plats?: { x: number; y: number }; /* platsen rövaren valt att plundra, tills den är tom */ utanVag?: number; /* när rövaren började stå utan väg till målet */ utT?: number; /* när hen sist prövade alla kanter (steg B.43) */ still?: { x: number; y: number; t: number }; /* var rövaren står och sedan när (steg B.44) */ fil?: number; /* rövarens fil bredvid de andra i gänget (steg 10.2.25) */ sort: GastSort; ut?: { x: number; y: number }; /* där rövaren lämnar kartan: vald en gång när hen ger sig av */ klan?: number; hem?: string; drakt?: { bonad?: 'luva' | 'duk'; rovarskinn?: true }; gor?: string; gorTill?: number; brus?: Record<string, number>; /* rövarens slumptal i valet, dragna en gång per val (steg 12.1.108) */ sag?: number; /* den hen såg när slumptalen drogs */ foljt?: Record<number, number>; /* dem hen följt efter på vägen, och sedan när (steg B.14) */ vx?: number; vy?: number; nojd?: boolean; flytt?: boolean; hemvag?: true; /* rövaren var på väg hem när striden kom emellan (steg 16.3.405) */ grep?: 1; /* den flyende har gripit sin sak i farten (steg 16.3.379) */ varStrid?: boolean; /* rövarens val (steg 10.1.9, rovare.ts): det hen gör, till när, dit hen går på rastplatsen, om hen flyr och om hen varit i striden */ bar?: Record<string, number>; spar?: number[]; path?: number[]; pk?: number; ingen?: number; ingenT?: number; /* målet som inte gick att nå, och när (gaMot i rovare.ts) */ anhorig?: string; mat?: number; vatten?: number; /* klunkarna i vattensäcken (steg 10.2.35, gastvardag.ts) */ sover?: 1; blir?: number; prat?: number; /* bybon som talat med främlingen och avgör (steg 16.1.77) */ fri?: { k: string; x: number; y: number; till: number; med?: number; fas?: string }; /* marknadsgästens fritid: raden i GASTFRITID, platsen, till när och den hen samtalar med (steg 16.1.165) */ fas?: 'kommer' | 'vantar' | 'pratar' | 'gar'; /* vantar: marknadsgästen är framme innan marknaden öppnat (steg 16.1.164) */ till?: number; tek?: string; ja?: boolean; hemRad?: number; tagen?: number; /* när fången togs till fängelset (steg 11.12.6) */ dodat?: number; /* bybor gästen dödat i strid */ utan?: string[]; losen?: { t: number; bud?: number; till: number }; losenFor?: number; rang?: import('./foretagsgast').RangId; mal?: number; riddjur?: 1; /* kom med ett riddjur som inte fått foder än (verksamheter.ts) */ rodd?: 1; /* riddjuret har fått foder och bär gästen hem (steg 15.1.170) */ sovit?: 1; varor?: Record<string, number>; /* gästens varor ur hembyns överskott (steg 15.1.11) och silvret bland dem (steg 16.3.121) */ kop?: Record<string, number>; haft?: Record<string, number>; gjort?: number; bemott?: { v: number; n: number }; /* företagets gäst (steg 14.1.11, foretagsgast.ts): vem hen är, företaget, det hen köpt, hur ofta av varje sort, antalet köp och hur hen blivit bemött */ vald?: 1; /* raderna som inte gick, budet med lösen och sändebudet som bär lösen för fången (steg 11.12.7, fangeval.ts) */ besked?: import('./byhandling').BeskedTon; hjalp?: 1; hjalpTim?: number; /* besökaren hjälper byn och timmarna hen arbetat (steg 11.13.23, vackthjalp.ts) */ } // blir, fas, till, tek, ja: främlingen; hemRad: byn i världen hen flyttade ifrån (steg 11.3.5) (steg 9.2.115, framling i liv.ts)

// ---------- gästernas utrustning (steg 10.1.8, "Striden på kartan: Gästernas utrustning" i designdokumentet) ----------
// Varje sort gäst har en rad som säger hur ofta hen har varje vapen, plagg och ärr (vikter: det som står med högre tal är
// vanligare, och null är "inget"). Rövare har oftare vapen, ärr och rövarkläder. Vapnen och kläderna är saker personen bär:
// ting av samma slag som byns (agande.ts), i en egen lista (s.gastTing) så att byns räkningar inte ser dem. De syns i det hen
// bär, på figuren och i porträttet, och de gäller i striden (personKampe i strid.ts frågar vad personen bär). dräkten är det
// som bara finns som utseende (rövarnas luva, duk och mörka skinnrock), med chansen för var och en
type Val = [string | null, number][];
export interface GastUtrustning { vapen: Val; reserv: Val; plagg: Record<string, Val>; arr: number; drakt?: { luva: number; duk: number; rovarskinn: number } }
export const GASTUTRUSTNING: Record<GastSort, GastUtrustning> = {
  rovare: {
    vapen: [['yxa', 3], ['flintspjut', 3], ['fiskespjut', 2], ['kniv', 3], ['bage', 1.5], ['slunga', 1.5], [null, 1]], reserv: [['kniv', 1], [null, 2]], // ungefär en av sex har ett vapen för avstånd (steg 15.1.71; bågen 0,4 före)
    plagg: { rock: [['rock_vargskinn', 2], ['rock_kaninskinn', 3], ['rock_bjornskinn', 0.5], [null, 2.5]], byxor: [['byxor_kaninskinn', 2], ['byxor_lader', 1], [null, 2]], skor: [['skor_kaninskinn', 3], ['skor_vargskinn', 1], [null, 2]],
      mossa: [['mossa_kaninskinn', 1], [null, 4]], balte: [['balte_rep', 1], [null, 1]], skydd: [['rustning_lader', 0.4], ['hjalm_lader', 0.4], [null, 6]], fackla: [['fackla', 3], [null, 2]] }, // facklan bärs löst och tänds på natten (steg 10.1.10)
    arr: 0.45, drakt: { luva: 0.35, duk: 0.3, rovarskinn: 0.45 },
  },
  handlare: {
    vapen: [['kniv', 2], [null, 3]], reserv: [[null, 1]],
    plagg: { rock: [['rock_kaninskinn', 3], ['rock_vargskinn', 1], ['kappa_ylle', 1], [null, 1]], byxor: [['byxor_kaninskinn', 2], ['byxor_lader', 2], [null, 1]], skor: [['skor_kaninskinn', 4], [null, 1]], mossa: [['mossa_kaninskinn', 1], [null, 3]], balte: [['balte_rep', 3], [null, 1]], fackla: [['fackla', 1]] },
    arr: 0.08, // facklan sätts upp vid lägret när det är mörkt (steg 12.1.152, handel.ts)
  },
  sandebud: { // budet går lätt klätt, med en kniv ibland (steg 11.6.23)
    vapen: [['kniv', 1], [null, 3]], reserv: [[null, 1]],
    plagg: { rock: [['rock_kaninskinn', 2], ['kappa_ylle', 1], [null, 1]], byxor: [['byxor_kaninskinn', 1], ['byxor_lader', 1], [null, 1]], skor: [['skor_kaninskinn', 3], [null, 1]], balte: [['balte_rep', 1], [null, 1]] },
    arr: 0.1,
  },
  fange: { vapen: [[null, 1]], reserv: [[null, 1]], plagg: {}, arr: 0 }, // fången kommer inte ny: hen är en rövare som tagits (steg 11.12.6)
  besok: { // färdfolket går klätt för vägen som budet; huvudbyns resenärer har det de bär hemifrån (vacktgast.ts)
    vapen: [['kniv', 1], [null, 3]], reserv: [[null, 1]],
    plagg: { rock: [['rock_kaninskinn', 2], ['kappa_ylle', 1], [null, 1]], byxor: [['byxor_kaninskinn', 1], ['byxor_lader', 1], [null, 1]], skor: [['skor_kaninskinn', 3], [null, 1]], balte: [['balte_rep', 1], [null, 1]] },
    arr: 0.1,
  },
  folje: { // karavanens folk går klädda för vägen, med en kniv eller ett spjut mot vägens faror (steg 11.11.6)
    vapen: [['kniv', 2], ['flintspjut', 1], [null, 2]], reserv: [[null, 1]],
    plagg: { rock: [['rock_kaninskinn', 3], ['kappa_ylle', 1], [null, 1]], byxor: [['byxor_kaninskinn', 2], ['byxor_lader', 1], [null, 1]], skor: [['skor_kaninskinn', 4], [null, 1]], mossa: [['mossa_kaninskinn', 1], [null, 3]], balte: [['balte_rep', 2], [null, 1]] },
    arr: 0.1,
  },
  torg: { // grannbyns folk på väg till marknaden, klädda för en dags gång (steg 15.2.15)
    vapen: [['kniv', 1], [null, 3]], reserv: [[null, 1]],
    plagg: { rock: [['rock_kaninskinn', 3], ['kappa_ylle', 1], [null, 1]], byxor: [['byxor_kaninskinn', 2], ['byxor_lader', 1], [null, 1]], skor: [['skor_kaninskinn', 3], [null, 1]], balte: [['balte_rep', 2], [null, 1]] },
    arr: 0.1,
  },
  kund: { // klädd för att synas (steg 14.1.11)
    vapen: [['kniv', 1], [null, 4]], reserv: [[null, 1]],
    plagg: { rock: [['kappa_ylle', 2], ['rock_kaninskinn', 2], [null, 1]], byxor: [['byxor_lader', 2], ['byxor_kaninskinn', 1], [null, 1]], skor: [['skor_kaninskinn', 4], [null, 1]], balte: [['balte_rep', 2], [null, 1]] },
    arr: 0.08,
  },
  framling: {
    vapen: [['kniv', 1], ['fiskespjut', 0.5], [null, 4]], reserv: [[null, 1]],
    plagg: { rock: [['rock_kaninskinn', 2], [null, 2]], byxor: [['byxor_kaninskinn', 1], [null, 2]], skor: [['skor_kaninskinn', 2], [null, 2]], balte: [['balte_rep', 1], [null, 2]] },
    arr: 0.12,
  },
};
const ARRDELAR = ['huvud', 'huvud', 'armV', 'armH', 'bal', 'benV', 'benH'] as const; // där ärren sitter (ansiktet oftast: det är dem man ser)
const valj = (v: Val, u: number) => { const sum = v.reduce((a, x) => a + x[1], 0); let x = u * sum; for (const [k, w] of v) { x -= w; if (x < 0) return k; } return v[v.length - 1][0]; };
// det gästen bär
export const gastTingOf = (s: State, p: Person) => (s.gastTing ?? []).filter(t => t.agare === p.id);
// gästen får sin utrustning när hen skapas: räknad ur byns frö och gästens nyckel (r), aldrig ur spelets slumpföljder
function utrusta(s: State, p: Person, r: () => number) {
  const u = GASTUTRUSTNING[p.gast!.sort], lista = (s.gastTing ??= []);
  const ny = (k: string, falt: 'hos' | 'bar' | undefined) => { lista.push({ id: -(s.gastTingNr = (s.gastTingNr ?? 0) + 1), k, c: 0.5 + r() * 0.5, agare: p.id, ...(falt ? { [falt]: p.id } : {}) }); };
  const vapen = valj(u.vapen, r()); if (vapen) ny(vapen, 'hos');
  // den som har ett vapen för avstånd (bågen, slungan: kastet utan reserv, strid.ts) har alltid en kniv i bältet för när någon kommer nära (steg 15.1.71)
  const kv = vapen ? gastVapenKrok.kast(vapen) : undefined, skytt = !!kv && !kv.reserv;
  const reserv = skytt ? 'kniv' : valj(u.reserv, r()); if (reserv && reserv !== vapen) ny(reserv, undefined);
  if (skytt) p.reservAlltid = true;
  for (const v of Object.values(u.plagg)) { const k = valj(v, r()); if (k) ny(k, SAKER[k]?.klad ? 'bar' : undefined); } // plaggen på sig, det andra (facklan) löst
  for (let i = 0; i < 2; i++) if (r() < u.arr) (p.arr ??= []).push({ d: ARRDELAR[Math.floor(r() * ARRDELAR.length)], n: Math.floor(r() * 10) + 1 });
  if (p.gast!.klan !== undefined) klanTatKrok.klan(s, p, p.gast!.klan, r); // klanens märken (steg 12.1.165)
  if (u.drakt) { const b = r(), skinn = r() < u.drakt.rovarskinn, bonad = b < u.drakt.luva ? 'luva' as const : b < u.drakt.luva + u.drakt.duk ? 'duk' as const : undefined; p.gast!.drakt = { ...(bonad ? { bonad } : {}), ...(skinn || !bonad ? { rovarskinn: true as const } : {}) }; } // var och en har något av gängets dräkt: den utan luva och duk har rocken (steg B.35)
}
// ett ting är ett vapen när det är en sak (SAKER) med en rad i VAPEN (strid.ts); händerna och djurens bett är inga ting,
// och facklan och gängets baner inga vapen (steg 16.3.134)
export const arVapenTing = (k: string) => !!SAKER[k] && gastVapenKrok.ar(k);
// vapnet gästen har i handen (slaget), om något: det ting hen bär i handen som är ett vapen
export const gastVapen = (s: State, p: Person) => (s.gastTing ?? []).find(t => t.hos === p.id && arVapenTing(t.k))?.k;
// gästen får vapnet k i handen i stället för det vapen hen hade (en sparad by från före steg 10.1.8, och scenarierna); det andra hen har i handen behåller hen
export function gastVapenSatt(s: State, p: Person, k: string | undefined) {
  s.gastTing = (s.gastTing ?? []).filter(t => t.hos !== p.id || !arVapenTing(t.k));
  if (k && arVapenTing(k)) s.gastTing.push({ id: -(s.gastTingNr = (s.gastTingNr ?? 0) + 1), k, c: 1, agare: p.id, hos: p.id });
}
// det gästen bär lämnar kartan med hen. Den som dött tappar det hen höll i och bar löst: det ligger kvar på rutan som byns ting,
// så att det går att ta; kläderna följer kroppen
// det som följer tinget när det byter lista: kvaliteten, berättelsen, färgen, vätskan i och det som står på det
const tingEget = (t: Ting): Partial<Ting> => ({ ...(t.q !== undefined ? { q: t.q } : {}), ...(t.ber ? { ber: t.ber } : {}), ...(t.farg ? { farg: t.farg } : {}), ...(t.inne ? { inne: { ...t.inne } } : {}), ...(t.skrift ? { skrift: t.skrift } : {}) });
// gästens ting blir ett ting i byn, och är byns
function blirByns(s: State, t: Ting) { const n = Object.assign(newTing(s, t.k, t.c, BYN), tingEget(t)); if (n.inne) n.inne.t ??= s.now; return n; }
// ting av samma slag räknade ihop, i den ordning de bärs
const summa = (ts: readonly Ting[]): HVara[] => { const m = new Map<string, number>(); for (const t of ts) m.set(t.k, (m.get(t.k) ?? 0) + 1); return [...m].map(([k, n]) => ({ k, n })); };
// gästens ting läggs på rutan där hen står, som byns (kodgenomgången, fynd 239): redskapen och plaggen som ting, och det som
// ligger i hög (SAKER) som en hög av hela saker, så att byn bär in det som annat på marken (steg 16.3.243)
function tingPaRutan(s: State, p: Person, ts: readonly Ting[]) {
  const x = Math.floor(p.x), y = Math.floor(p.y);
  for (const t of ts) if (isTool(t.k)) Object.assign(blirByns(s, t), { x, y });
  const items = Object.fromEntries(summa(ts.filter(t => !isTool(t.k))).map(w => [w.k, w.n]));
  if (Object.keys(items).length) dropLoad(s, { act: 'bara', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, items } as Task, p.x, p.y);
}
// ---------- det gästen bär åt någon annan (steg 16.3.243) ----------
// Gåvan och lösen som sändebudet bär är hens ting i bördan (lass), ett ting per hel sak. Dör hen ligger de kvar som hens andra
// ting (gastTingBort), och när samtalet är slut läggs de i byns förråd (gastLamnar)
export function gastBar(s: State, p: Person, varor: readonly HVara[]) {
  for (const { k, n, ...w } of varor) for (let i = 0; i < Math.floor(n + 1e-9); i++) (s.gastTing ??= []).push({ id: -(s.gastTingNr = (s.gastTingNr ?? 0) + 1), k, c: 1, agare: p.id, lass: p.id, ...tingEget(w as Ting) });
}
const iBordan = (p: Person) => (t: Ting) => t.agare === p.id && t.lass === p.id;
// det gästen har i bördan, räknat per slag
export const gastBorda = (s: State, p: Person) => summa((s.gastTing ?? []).filter(iBordan(p)));
// gästen lämnar över bördan: den läggs i byns förråd och är byns. Ger vad det var
export function gastLamnar(s: State, p: Person) {
  const ts = (s.gastTing ?? []).filter(iBordan(p));
  for (const t of ts) if (isTool(t.k)) blirByns(s, t);
  for (const w of summa(ts.filter(t => !isTool(t.k)))) laggIn(s, w.k, w.n);
  tasBort(s, ts);
  return summa(ts);
}
function tasBort(s: State, ts: readonly Ting[]) {
  s.gastTing = s.gastTing?.filter(t => !ts.includes(t));
  if (!s.gastTing?.length) delete s.gastTing;
}
export function gastTingBort(s: State, p: Person, dod: boolean) {
  // det gästen fått eller köpt av byn (byns ting med hen som ägare) följer också med, eller blir kvar där det är och byns
  if (s.ting?.some(t => t.agare === p.id)) {
    if (dod) for (const t of s.ting) { if (t.agare !== p.id) continue; t.agare = BYN; if (t.hos === p.id) { t.hos = undefined; t.x = Math.floor(p.x); t.y = Math.floor(p.y); } }
    else s.ting = s.ting.filter(t => t.agare !== p.id || t.vid !== undefined || t.lass !== undefined || !tingNas(s, t)); // det som ligger under vatten blir kvar
  }
  // hens delar i byns förråd: den som går bär med sig de hela sakerna, och det som blir kvar (och allt efter den döda) blir byns
  if (!dod) for (const [k, n] of Object.entries(ownedAll(s, p.id))) carryOff(s, p.id, k, n);
  releaseOwner(s, p.id);
  const ts = gastTingOf(s, p);
  if (dod) tingPaRutan(s, p, ts.filter(t => t.bar === undefined));
  tasBort(s, ts);
}

// den tagne fången (steg 11.12.6): vapnen och det hen bär löst blir byns byte där hen står; plaggen på kroppen behåller hen
export function gastAvvapna(s: State, p: Person) {
  const tas = gastTingOf(s, p).filter(t => t.bar === undefined);
  tingPaRutan(s, p, tas);
  tasBort(s, tas);
  return tas.length;
}
// lever gästen och är kvar på kartan
export const gastLever = (p: Person) => !!p.gast && p.died === undefined && p.left === undefined;
// syns gästen på kartan: hen lever, är inte ute ur kartan och står på en ruta (steg 16.3.390, ui/gaster.ts)
export const gastPaKartan = (p: Person) => gastLever(p) && p.ute === undefined && inMap(p.x, p.y);
export const gasterNu = (s: State, sort?: GastSort) => s.people.filter(p => gastLever(p) && (!sort || p.gast!.sort === sort));
export const gastAv = (s: State, id: number) => s.people.find(p => p.id === id && p.gast);
// handlaren som person: namnet, hemmet, klanen, platsen och färdigheten Handel står där
export function hp(s: State, h: { id: number }): Person {
  const p = gastAv(s, h.id);
  if (!p) throw new Error(`gästen ${h.id} finns inte bland folket`);
  return p;
}

// ett nytt id för en gäst som inte är handlaren (handlarens id är −handlarNr): långt under alla andra, och aldrig samma två gånger
export const nyttGastId = (s: State) => -1e9 - (s.gastNr = (s.gastNr ?? 0) + 1);
// rövarlägrets vapen (steg B.70): lagervapen.ts sätter dem (laddas efter)
export const LAGERKROK = { bevapna: (_s: State, _r: import('./radtal').VarldRad, _gang: Person[]) => {}, bevapnaBy: (_s: State, _r: import('./radtal').VarldRad, _gang: Person[]) => {}, lamna: (_s: State, _r: import('./radtal').VarldRad, _id: number) => {} };
// en gäst skapas som en bybo, men ur hash3 (se ovan): samma frö och nyckel ger samma person
export function nyGast(s: State, o: { id: number; namn: string; sex: 'm' | 'k'; fodd: number; rad: GastRad; x: number; y: number; nyckel: number; skill?: Partial<Record<Skill, number>>; pot?: Partial<Record<Stat, number>> }): Person {
  let i = 0;
  const r = () => hash3(s.seed, o.nyckel, i++, 0x51ed270b);
  const pot = {} as Record<Stat, number>;
  for (const k of STATS) { const u = r() * 2 - 1; pot[k] = Math.max(1, Math.min(20, Math.round((EGENSKAP.mitt + Math.sign(u) * Math.abs(u) ** EGENSKAP.utprag * EGENSKAP.vidd) * 10) / 10)); }
  Object.assign(pot, o.pot); // egenskaper som sorten bestämmer (rövarnas styrka och mod, rovare.ts)
  const skill = {} as Record<Skill, number>;
  for (const k of SKILLS) skill[k] = o.skill?.[k] ?? ((HANT_SKILLS as readonly Skill[]).includes(k) ? o.skill?.hantverk ?? 0 : 0); // hantverkets färdigheter av hantverket (steg 13.9.7)
  const p = nyPerson({
    id: o.id, name: o.namn, sex: o.sex, born: o.fodd, gast: o.rad,
    pot, skill, hunger: 0.8, rest: 0.9, somn: 1, social: 0.7, health: 1, warm: 1, toa: 0.8, torst: 1, blod: 1, habit: {}, thoughts: [],
    x: o.x, y: o.y, fame: [], hue: Math.floor(r() * 360),
  });
  if (o.rad.klan !== undefined) p.fran = o.rad.klan;
  utrusta(s, p, r); // vapnen, kläderna och ärren (GASTUTRUSTNING, steg 10.1.8)
  return p;
}
// gästen lämnar kartan: hen tas ur folket. hem = hen går hem levande, och klanen sparar hen (gastHem)
export function gastGar(s: State, id: number, hem?: boolean) {
  const g = gastAv(s, id);
  if (g) gastTingBort(s, g, g.died !== undefined); // det hen bär följer med, eller ligger kvar där hen dog (steg 10.1.8)
  if (hem && g) gastHem(s, g);
  s.people = s.people.filter(p => !(p.id === id && p.gast));
  if (g?.gast?.fard !== undefined && g.died === undefined) gastMatKrok.ut(s, g); // till färden som väntar på hen (steg 16.3.558)
}

// Borta och tillbaka (steg 9.2.114, "Ekonomi och handel: Gästerna är personer" i designdokumentet): en gäst som går hem sparas
// hos sin klan som hela personen (kroppen, minnena, det hen kan och tänker), utom det som hör till besöket (id, platsen,
// handlingen och gästraden). Hemma åldras hen (födelsen står kvar) och lever förenklat: skadorna läker, sjukdomen går över
// och behoven är fyllda när hen kommer igen, och tankar som hunnit blekna är borta. Samma person kommer tillbaka (gastTillbaka)
// Relationerna till byborna följer med (steg 16.3.339): medan gästen är i byn ligger de bland de andra (s.rels, under besökets
// id), och medan hen är hemma hos hen i klanen (KlanPerson.rels, en per bybo)
// gästen p i sin klan, om klanen har hen
export const hemPerson = (s: State, p: Person): KlanPerson | undefined => klanById(s, p.gast?.klan)?.personer.find(q => q.namn === p.name && q.sex === p.sex);
export const BESOKET = ['id', 'x', 'y', 'task', 'gast', 'died', 'cause', 'left'] as const;
// det som händer när gästen kommer hem (foretagsrykte.ts)
export const hemkrok: ((s: State, p: Person) => void)[] = [];
export function gastHem(s: State, p: Person) {
  const k = klanById(s, p.gast?.klan);
  if (!k || p.died !== undefined) return;
  for (const g of hemkrok) g(s, p);
  let kp = hemPerson(s, p);
  if (!kp) { if (p.gast!.sort === 'handlare') return; kp = { namn: p.name, sex: p.sex, roll: p.gast!.sort }; k.personer.push(kp); } // en rövare som flydde hem, en främling som visades bort
  skrivVanor(); // vanornas tal skrivs till vanobjektet innan personen kopieras (seder.ts)
  const kropp = JSON.parse(JSON.stringify(p)) as Record<string, unknown>;
  for (const f of BESOKET) delete kropp[f];
  kp.kropp = kropp as KlanPerson['kropp']; kp.borta = s.now; kp.fodd ??= p.born;
  for (const q of s.people) { const r = q.gast ? undefined : s.rels[relKey(p.id, q.id)]; if (r) (kp.rels ??= {})[q.id] = relKopia(r); } // gästens id är alltid lägst, här och när hen kommer igen
  count(s, 'gast hem');
}
// livet hemma, förenklat: också för den som finns i sin egen by när den väcks (byggFasta i vacktfasta.ts, steg 16.3.433)
export function hemmaLiv(p: Person, t: number) {
  Object.assign(p, { health: 1, blod: 1, hunger: Math.max(p.hunger, 0.8), rest: 0.9, somn: 1, warm: 1, torst: 1, toa: 0.8 });
  for (const f of ['blot', 'sjuk', 'skador', 'svimmat', 'brinner', 'sickWhy', 'poisonUntil', 'sorg'] as const) p[f] = undefined;
  p.thoughts = p.thoughts.filter(q => q.until > t);
}
// gästen kommer igen (handel.ts, rovare.ts): den nya gästen blir den sparade personen, med besökets id, plats och gästrad
export function gastTillbaka(s: State, p: Person) {
  const kp = hemPerson(s, p);
  if (kp?.rels) { for (const [id, r] of Object.entries(kp.rels)) s.rels[relKey(p.id, +id)] = relKopia(r); delete kp.rels; } // också den som bara träffat byborna hemma hos sig (vacktfasta.ts)
  if (!kp?.kropp) return false;
  const { id, x, y, gast, fran } = p;
  Object.assign(p, JSON.parse(JSON.stringify(kp.kropp)), { id, x, y, gast });
  if (fran !== undefined) p.fran = fran;
  hemmaLiv(p, s.now);
  delete kp.kropp; delete kp.borta;
  if (gast) gast.igen = 1;
  count(s, 'gast igen');
  return true;
}
// gästen har varit här förut: märket gastTillbaka satte på gästraden (steg 16.3.241)
export const gastIgen = (p: Person) => !!p.gast?.igen;
// slaget hålls kort medan en gäst är i byn (klocka.ts, steg 10.2.14)
SLAGHINDER.push(s => gasterNu(s).length ? KLOCKA.slag : undefined);
// vapnets kast (strid.ts, som sätter kroken): en direkt import av strid.ts ger en importcirkel
export const gastVapenKrok: { kast: (v: string) => { reserv?: true } | undefined; ar: (k: string) => boolean } = { kast: () => undefined, ar: () => false };
// maten gästen saknar (steg 16.3.558): gastmat.ts sätter krokarna, för en direkt import ger en importcirkel. steg: hen äter, byter och ber;
// stannar: hen väntar tills maten räcker hem; folkIn: färdfolket går in på kartan; med: gästen kom med sin färd; ut: hen är hos den igen
export const gastMatKrok: { steg: (s: State, p: Person, dtSec: number) => void; stannar: (s: State, p: Person) => boolean; folkIn: (s: State) => void; med: (s: State, p: Person, fard: number) => void; ut: (s: State, p: Person) => void } = { steg: () => {}, stannar: () => false, folkIn: () => {}, med: () => {}, ut: () => {} };
