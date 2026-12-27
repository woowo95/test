// Striden på kartan (system 10.1, "Striden på kartan" i designdokumentet). En strid sker på kartans rutor, i samma värld som
// allt annat: den som slåss är personen själv, på sin ruta, med sin egen hälsa. Reglerna för själva slaget är stridens
// (strid.ts: träff och miss, parering, skador, ork, stridsmod och hot); här finns det som kopplar dem till världen.
//   - Varje strid som pågår ligger i s.kartStrider och stegas framåt med byn (kartStridSteg), ett stridssteg i taget. Den räknas
//     aldrig om från början och aldrig färdigt i förväg.
//   - Platsen är kartan: kämpens x och y är personens, före och efter varje stridssteg, och väggar och vatten är världens.
//   - Såret sätts på personen när slaget träffar, blodet är personens blod, och den som dör är död i samma ögonblick
//     (världen som striden frågar, StridVarld i strid.ts). Inget förs tillbaka efteråt.
//   - Medan en strid pågår går hela byn i korta steg (STRID.kortSteg, nastaSteg), så att alla väljer om hela tiden.
//   - Den som står nära ser striden och väljer i valet av aktivitet (raden slagsmal i ARBETEN, val.ts): gå emellan, gå undan
//     eller fortsätta med sitt. Valet är en poäng ur empatin, modet, banden till dem som slåss och blodtörsten (narStridVal).
// Steg 10.1.4 flyttar slagsmålet efter ett gräl hit; leken, brottningen, rånen och ledarstriden kommer i 10.1.7 och rövarna
// och djuren i stegen efter.
//
// Ur den långa kodkartan (steg 16.1.47):
// `kartStridBorja(s, avsikt, sidor, orsak, efter, djur)` börjar en strid där folk och djur står och lägger den i
// `s.kartStrider`; `kartStridMed` låter en till ge sig in (med `hjalp` som hjälpare, och `hjalparnaMed` för in byns
// hjälpare vid ett larm i en strid mot samma hot inom `KARTSTRID.hjalpMed`, steg 12.1.87: i striden lyfter hjälparen upp
// den fallne och bär hen till väntplatsen, `barSteg` och `Kampe.bar` i strid.ts, och bilden ritar den som bärs över
// bärarens axlar); `kartStridSteg` stegar den med byn (ett stridssteg om `STRID.tick` i taget, aldrig omräknad och
// aldrig i förväg), flyttar personerna och sätter såren på dem när slaget träffar (dödsorsaken och sårets text ur
// `STRIDSLAG` i efterstrid.ts för rövare, vargar och björn). När den är slut skrivs raden, rapporten sparas
// (`s.stridRapporter`) och `EFTER[typ]` gör det som den som började striden väntar på. `stridBild` är slagen till
// bilden, `stridProv.slut` kroken för `npm run strid`, `djurIKartStrid` djurets strid.
import { loggNamn, gasterNu } from './gast';
import { balans } from './balans';
import { ACTS, larmAvbryter, vaken } from './handlingar';
import { KLOCKA, SLAGHINDER, nasTid } from './klocka';
import { GANG } from './gang';
import { blocked, freeNear, isWall } from './byggnad';
import { ALDER, REL, ageOf, alive, byId, count, gjort, isParent, living, log, relKey, stat, paKartan } from './folk';
import { tanke } from './tankar';
import { HALSA, KROPPSDELAR, blodning, forlora, kanGa, kanVarda, skada, tryckPa, utanVard, vardBehov, vardas } from './halsa';
import { tryckKrok } from './tryckkrok';
import { blodas } from './blod';
import { blodtorst, kanGaFram } from './humor';
import { isFamily, ranEfter, setRanStrid } from './behov';
import { EFTER, Efter, FAROR, MED, STRIDSLAG, gastKrok } from './efterstrid';
import { ova } from './folk';
import { eldPlats } from './karta';
import { avbryt } from './lager';
import { die, DODSORSAKER } from './liv';
import { lista, och } from './ord';
import { LARM, handelse, larma, vittnen } from './rykten';
import { isLight } from './tid';
import { kampeSort } from './kampar';
import { clamp, rnd } from './slump';
import { halsaOf } from './djur';
import { groundOf, tileOf } from './mark';
import { FOREST } from './vag';
import { AVSIKTER, Avsikt, Kampe, SLAGSMAL, SPELTAL, STRID, VAGNING, type Spel, laggTill, Strid, StridVarld, Uppstallning, efterStrid, foljet, iStrid, iVarlden, nas, nyStrid, personKampe, skilj, slagen, harSlagits, kampeUtanfor, kastLandar, slitKastat, starKvar, stridRad, stridSteg, vadretIStriden, vagarSlass, vagningMed } from './strid';
import { ledareOf, pabudBrott, pabudPoang } from './styre';
import { FARLIGA, LARMHOT, ROLLACT, larmRollNu, nyttILarmet, rollVid, taRoll, vardModKrok } from './roller';
import { Act, H, HOUR, Person, SEC, State, W } from './typer';
import { upplev } from './uppvaxt';
import { husPlats, kanterna } from './varg';
import { budHindrar } from './kyrka';
import { skottIHanden } from './vakt';

export const KARTSTRID = balans('kartstrid', {
  ser: 12, // den som är vaken och står så här nära en strid ser den (rutor)
  // valet för den som ser ett slagsmål (narStridVal): poängen för att gå emellan ...
  skiljaBas: -0.5, skiljaEmpati: 0.6, skiljaMod: 0.5, skiljaBand: 0.8, skiljaLedare: 0.7, // ... grunden, och per tio steg empati och mod över 10, bandet till den hen står närmast (0–1) och om hen är byns ledare
  // ... och för att gå undan
  undanBas: -0.4, undanMod: 0.8, undanBarn: 1.2, undanTorst: 0.6, // grunden, per tio steg mod under 10, ett barn, och gånger de slåendes blodtörst
  brus: 0.3, // slumpen i valet (0–brus på varje poäng)
  undanR: 10, // den som går undan går så här långt från striden
  skiljNara: 1.6, // den som går emellan måste komma så här nära
  skiljChans: 0.12, // chansen per sekund att de slutar när någon står emellan, gånger 1 + (karisma + styrka − 20) / 20 ...
  skiljLedare: 2, // ... gånger detta för byns ledare ...
  skiljTorst: 3, // ... delat med 1 + detta gånger den blodtörstigastes blodtörst
  hjalpMed: 15, // en hjälpare vid ett larm går in i striden mot hotet när en bybo slåss så här nära (rutor, steg 12.1.87)
});

// en strid som pågår på kartan. val = vad de som sett striden valt (personens id: skilja, undan eller kvar), fri = de som lämnat den
export interface KartStrid {
  id: number; st: Strid; orsak: string; t0: number; rest: number; // rest = sekunder som inte räckt till ett helt stridssteg än
  svimmade?: number[]; /* de som svimmat i striden (steg B.12) */ val?: Record<number, 'skilja' | 'undan' | 'kvar'>; fri?: number[]; skild?: number; // skild = den som gick emellan
  efter?: Efter; // det som ska ske när striden är slut (registret EFTER i efterstrid.ts, steg 10.1.7)
  djur?: { k: number; art: string; id: number }[]; // djuren i striden (steg 10.1.17): kämpens id, arten och djurets id
}
// ett djur som ska vara med i en strid: kämpen (ur KAMPAR, på kartans rutor) och blodet det har kvar
export interface DjurMed { art: string; id: number; k: Uppstallning['kampar'][number]; blod?: number }
// pågår en strid av det slaget (ett rån, en holmgång, striden om ledarskapet …)?
export const stridPagar = (s: State, typ: string, om?: (e: Efter) => boolean) => kartStrider(s).some(g => g.efter?.typ === typ && (!om || om(g.efter)));
export const kartStrider = (s: State): KartStrid[] => s.kartStrider ?? [];
// striden personen är med i (som kämpe som inte lämnat den)
// den som ligger vaken i striden trycker på sina sår (steg 15.1.101): liggande och inte svimmad
tryckKrok.ligger = (s, p) => !p.svimmat && !!kartStridAv(s, p)?.st.kampar.some(k => k.pid === p.id && k.lage === 'nere');
export function kartStridAv(s: State, p: Person) { return kartStrider(s).find(g => !g.fri?.includes(p.id) && g.st.kampar.some(k => k.pid === p.id)); }
// striden är ett arbete (jakten): handlingen den som är med håller i, som är hens egen och inte stridens (STRIDSLAG.arbete, steg 16.3.401)
export const stridsArbete = (g: KartStrid): Act | undefined => g.efter && STRIDSLAG[g.efter.typ]?.arbete;
const personAv = (s: State, k: Kampe) => k.pid === undefined ? undefined : byId(s, k.pid);
const lekAv = (a: Avsikt) => !!(AVSIKTER[a] as { lek?: true }).lek;
const sportAv = (a: Avsikt) => !!(AVSIKTER[a] as { sport?: true }).sport;

// ---------- slagen till bilden (steg 10.1.5, "Ett slag är en händelse") ----------
// När spelet visas (stridBild.pa, som spar i steg.ts) läggs varje anfall här i samma ögonblick som det sker: när (spelets tid),
// hur länge (vapnets takt), vem som anföll och vem det gällde (personernas id), var hen stod och vart slaget gick (till den det gällde, eller dit det kastade kom), vapnet och hur det gick. Bilden
// (ui/stridbild.ts) tar emot dem och spelar just de slagen. Det här läses aldrig av simuleringen
export interface SlagBild { strid: number; t: number; l: number; fran?: number; mot?: number; fx: number; fy: number; mx: number; my: number; v?: string; kast?: 1; utfall: string }
// djuren i striderna, stridssteg för stridssteg: var de är och om de står, flyr eller har fallit (steg 16.3.401)
export interface DjurBild { id: number; art: string; t: number; x: number; y: number; lage: Kampe['lage'] }
export const stridBild = { pa: false, slag: [] as SlagBild[], djur: [] as DjurBild[] };
// vägen den som slåss rör sig sparas för bilden som annan gång (spar i steg.ts sätter kroken, så att filerna inte importerar varandra i cirkel)
export const bildKrok: { spara?: (s: State, p: Person, t?: number) => void } = {};
function tillBilden(g: KartStrid, n0: number) {
  const st = g.st, alla = [...st.kampar, ...(st.utanfor ?? [])];
  if (stridBild.djur.length > 2000) stridBild.djur.splice(0, 1000);
  for (const d of g.djur ?? []) { const k = st.kampar.find(q => q.id === d.k)!; stridBild.djur.push({ id: d.id, art: d.art, t: g.t0 + st.t * SEC, x: k.x, y: k.y, lage: k.lage }); }
  for (const h of slagen(st, n0)) {
    const a = st.kampar.find(k => k.id === h.fran), b = alla.find(k => k.id === h.mot);
    if (!a || !b) continue;
    if (stridBild.slag.length > 400) stridBild.slag.shift(); // ingen tar emot dem (ikappräkningen): de äldsta faller bort
    stridBild.slag.push({ strid: g.id, t: g.t0 + h.t * SEC, l: h.l * SEC, fran: a.pid, mot: b.pid, fx: a.x, fy: a.y, mx: h.nx ?? b.x, my: h.ny ?? b.y, v: h.v ?? a.vapen, kast: h.kast, utfall: h.utfall });
  }
}

// ---------- korta steg när faran är nära ----------
// faran är nära så länge en strid som inte är ett arbete (jakten) pågår på kartan (fler faror kommer med rövarna och djuren)
export const faraNara = (s: State) => kartStrider(s).some(g => !stridsArbete(g)) || FAROR.some(f => f(s));
// längden på byns nästa slag (sekunder): korta steg medan faran är nära, annars ett helt slag (slagLangd). Spelet och
// ikappräkningen frågar samma sak, och step delar aldrig ett slag, så att slagen blir desamma
export function nastaSteg(s: State) { return faraNara(s) ? STRID.kortSteg : slagLangd(s); }
const sover = (p: Person) => p.task?.act === 'sova' && p.task.phase === 'do';
// slagets längd (steg 10.2.14): KLOCKA.slag, men längre när ingen kan nå någon annan under slaget: två vakna (eller en vaken
// och en som sover) som går mot varandra kommer inte inom synhåll (KLOCKA.sikt), ingen som sover vaknar, och inget i
// SLAGHINDER (rövarna, djuren, gästerna, branden) håller det kort. Alltid ett helt antal vanliga slag, högst KLOCKA.langst
export function slagLangd(s: State) {
  const bas = KLOCKA.slag;
  let L = KLOCKA.langst;
  if (L <= bas) return bas;
  for (const h of SLAGHINDER) { const v = h(s); if (v !== undefined && v < L) { L = v; if (L <= bas) return bas; } }
  const ppl = living(s), v = GANG.fart;
  for (let i = 0; i < ppl.length; i++) {
    const p = ppl[i], sp = sover(p);
    if (sp) L = Math.min(L, (p.task!.until - s.now) / SEC);
    for (let j = i + 1; j < ppl.length; j++) {
      const q = ppl[j], vv = (sp ? 0 : v) + (sover(q) ? 0 : v);
      if (vv > 0) L = Math.min(L, nasTid(Math.hypot(p.x - q.x, p.y - q.y), vv));
    }
    if (L <= bas) return bas;
  }
  return Math.max(bas, Math.floor(L / bas) * bas);
}

// ---------- striden börjar ----------
// dit den som flyr springer: sitt hus, annars elden (en gäst mot kartans kanter, den närmaste först). Är vägen dit stängd väljer hen en annan av dem (steg B.31)
function flyMal(s: State, p: Person) {
  const eld = () => { const e = eldPlats(s); return freeNear(s, e.x + 0.5, e.y + 1.5); }, h = p.gast ? undefined : husPlats(s, p);
  const [fly, ...andra] = (p.gast ? kanterna(p.x, p.y) : h ? [h, eld()] : [eld()]).map(m => ({ x: m.x, y: m.y }));
  return { fly, ...(andra.length ? { flyAndra: andra } : {}) };
}
// ref = striden (KartStrid.id): uppgiften är stridens, också när byns val ger samma handling av ett annat skäl (larmets hjälpare)
const stridsUppgift = (s: State, p: Person, g: KartStrid, why: string, act: Act) => { p.task = { act, phase: 'do', tx: p.x, ty: p.y, until: s.now + (STRID.maxTid + 60) * SEC, carry: 0, why, ref: g.id, dark: !isLight(s.now) }; }; // dark: hjälparens handling och vilan följer dygnet (dygn i ACTS), och utan den valde hen om i varje slag på natten
// handlingen kämpen håller i striden: den som slåss slåss ('strid'), och hjälparen (Kampe.hjalp) har rollen hjälpare som vid ett
// larm (ROLLACT.hjalpare i roller.ts, steg 16.3.184): hen står bakom vännerna och går inte själv fram
const stridsAct = (g: KartStrid, k: Kampe): Act => k.hjalp ? ROLLACT.hjalpare : stridsArbete(g) ?? 'strid';
const iStridsUppgift = (p: Person, g: KartStrid, k: Kampe) => p.task?.act === stridsAct(g, k) && p.task.ref === g.id;
// skälet: den som slåss slåss med någon (stridSkal), den som drog sig undan ropar och står bakom vännerna, och hjälparen vid ett larm hjälper de fallna
export const ropade = (g: KartStrid, k: Kampe) => g.st.logg.some(r => r.h === 'avstar' && r.a === k.id);
const stridsWhy = (g: KartStrid, p: Person, k: Kampe) => !k.hjalp ? stridSkal(g, p) : ropade(g, k) ? `Ropar på sina vänner och står bakom dem (${g.orsak})` : `Hjälper de fallna (${g.orsak})`;
// den som slåss lämnar det hen gjorde och får stridens uppgift: när striden börjar, när hen går in i den, när hen ropar på vänner och när
// jakten blir en strid (steg 16.3.436). Skotten i bördan tas i handen (skottIHanden), eftersom kämpen räknar med dem, och resten släpps
function tarStriden(s: State, p: Person, g: KartStrid, k: Kampe, act = stridsAct(g, k)) {
  skottIHanden(p); avbryt(s, p);
  stridsUppgift(s, p, g, stridsWhy(g, p, k), act);
}
// larmet striden själv ropar (de som slåss ropar, steg 3.7.11), och som rollen hjälpare gäller när striden inte är mot ett hot med en rad i LARMHOT
const STRIDLARM = 'slagsmål';
// skälet under striden är en hel mening ur hur man slåss (GOR i AVSIKTER), motståndarna och stridens orsak (steg 15.1.39):
// "Slåss med Ufast efter ett gräl". Orsaken är loggens bit: en bit som börjar med ett förhållningsord läggs efter namnen, en
// strid ("en holmgång") får "i" före, och en hel mening ("Anfölls av en björn") står kvar som den är
const EFTER_NAMN = /^(efter|vid|i|på|när|nära|utanför|under|om|för|mot) /;
export function stridSkal(g: KartStrid, p: Person): string {
  const min = g.st.kampar.find(k => k.pid === p.id), o = g.orsak, gor = AVSIKTER[g.st.avsikt].gor;
  const mot = g.st.kampar.filter(k => min && k.sida !== min.sida && !k.hjalp && k.pid !== undefined).map(k => k.namn);
  const vem = mot.length > 2 ? `${mot[0]} och ${mot.length - 1} till` : och(mot);
  if (!mot.length) return /^\p{Lu}/u.test(o) ? o : `${gor} mot ${o}`;
  if (/^\p{Lu}/u.test(o)) return `${gor} med ${vem} (${o})`;
  return EFTER_NAMN.test(o) ? `${gor} med ${vem} ${o}` : /^(en|ett|striden|matchen) /.test(o) ? `${gor} med ${vem} i ${o}` : `${gor} med ${vem}: ${o}`;
}
// Överraskningen (steg B.30, "Mötet" i fliken Människan): den som blir anfallen mitt i något annat (arbetet, maten, samtalet), eller som
// inte visste om gänget förrän nu, har inte sett sin anfallare komma. Den som håller ögonen öppna (vaksam i ACTS) och den som
// själv går in i striden har det (steg B.52). Lika för alla: en rövare på rastplatsen eller vid bytet kan också överraskas (upptagen i ROVARHANDLINGAR)
function overraskad(s: State, p: Person, efter: Efter | undefined): { overraskad?: number } {
  if (!efter?.egen) return {};
  const tk = p.task, l = p.larm?.rovare;
  const ja = p.gast ? !!gastKrok.upptagen?.(p) : !(tk && ACTS[tk.act].vaksam) && (tk?.phase === 'do' || efter.typ === 'rovare' && (!l || s.now - l.t < STRID.overraskSek * SEC));
  if (ja) count(s, 'overraskad');
  return ja ? { overraskad: STRID.overraskSek } : {};
}
// en strid (inte ett arbete) börjar, eller jakten blev en strid när djuret vände sig mot jägaren (jakt.ts)
export function stridRaknas(s: State, g: KartStrid) { count(s, 'strid_' + g.st.avsikt); count(s, 'kartStrid'); }
// en strid börjar mellan två sidor av folk, där de står. Den stegas sedan med byn (kartStridSteg)
// det som händer med ting och personer när striden börjar, när en rad kommer i loggen och när den är slut, en rad per system som
// har något eget (banret och merkesmannen, steg 15.5.13, baner.ts): STRIDSTART före uppställningen, STRIDLOGG per händelse, STRIDSLUT
export const STRIDSTART: ((s: State, avsikt: Avsikt, sidor: [Person[], Person[]], efter?: Efter) => void)[] = [];
export const STRIDLOGG: Partial<Record<string, (s: State, g: KartStrid, r: Strid['logg'][number]) => void>> = {};
export const STRIDSLUT: ((s: State, g: KartStrid) => void)[] = [];
// det stridens slag ger var och en som slåss (STRIDSLAG.kampe): vad som står på spel (steg B.23) och avsikten (steg B.24)
const slagGer = (s: State, p: Person, efter?: Efter) => (efter && STRIDSLAG[efter.typ]?.kampe?.(s, p, efter)) ?? {};
export function kartStridBorja(s: State, avsikt: Avsikt, sidor: [Person[], Person[]], orsak: string, efter?: Efter, djur: DjurMed[] = []): KartStrid {
  for (const f of STRIDSTART) f(s, avsikt, sidor, efter);
  const lek = lekAv(avsikt), sport = sportAv(avsikt);
  const kampar: Uppstallning['kampar'] = sidor.flatMap((sida, sd) => sida.map(p => ({ ...personKampe(s, p, 0, sd as 0 | 1, p.x, p.y), ...flyMal(s, p), ...overraskad(s, p, efter), ...slagGer(s, p, efter) })));
  for (const d of djur) { const [fly, ...andra] = kanterna(d.k.x, d.k.y); kampar.push({ ...d.k, fly: d.k.fly ?? fly, flyAndra: d.k.fly ? undefined : andra }); } // djuren (steg 10.1.17): de flyr mot kartans kant
  kampar.forEach((k, i) => { k.id = i + 1; });
  foljet(s, kampar);
  const st = nyStrid({ avsikt, w: W, h: H, ...vadretIStriden(s), kampar }, Math.floor(rnd(s, 'strid') * 2147483647));
  st.karta = true;
  for (const k of st.kampar) ligger(s, st, k);
  const g: KartStrid = { id: s.kartStridNr = (s.kartStridNr ?? 0) + 1, st, orsak, t0: s.now, rest: 0, ...(efter ? { efter } : {}) };
  if (djur.length) { const n0 = kampar.length - djur.length; g.djur = djur.map((d, j) => ({ k: n0 + j + 1, art: d.art, id: d.id })); djur.forEach((d, j) => { if (d.blod !== undefined) st.kampar[n0 + j].blod = d.blod; }); }
  (s.kartStrider ??= []).push(g);
  if (stridsArbete(g)) { for (const { task } of sidor.flat()) if (task && task.act === stridsArbete(g)) task.ref = g.id; return g; } // jägaren är kvar i sitt arbete (steg 16.3.401)
  stridRaknas(s, g);
  if (!sport) for (const p of [...sidor[0], ...sidor[1]]) tarStriden(s, p, g, st.kampar.find(k => k.pid === p.id)!); // brottaren är kvar i matchen (steg 9.2.92)
  if (!lek && !djur.length) larma(s, STRIDLARM, kampar.length, [...sidor[0], ...sidor[1]].filter(p => p.task?.act !== 'sova' && !p.gast)); // de som slåss ropar (steg 3.7.11): byns larm är bybornas, gästerna ropar det inte (steg B.3)
  return g;
}

// den som är avsvimmad när striden når hen ligger från början (steg 16.3.376)
function ligger(s: State, st: Strid, k: Kampe) { if (personAv(s, k)?.svimmat) { k.lage = 'nere'; k.fallT = st.t; } }

// en till ger sig in i en strid som pågår, där hen står (steg 10.1.14): den som kommer till när sidorna möts
// hjalp = en hjälpare: slåss inte, väntar på avstånd och bär undan de fallna (steg 12.1.87)
// anfallen = striden kommer till hen: hen kan bli överraskad som den som anfalls när striden börjar (steg 16.3.376)
export function kartStridMed(s: State, g: KartStrid, p: Person, sida: 0 | 1, hjalp?: true, anfallen?: true) {
  if (g.st.slut || g.st.kampar.some(k => k.pid === p.id && !g.fri?.includes(p.id))) return;
  if (g.fri?.includes(p.id)) return; // den som lämnat striden går inte in i den igen
  const id = Math.max(0, ...g.st.kampar.map(k => k.id)) + 1;
  laggTill(g.st, { ...personKampe(s, p, id, sida, p.x, p.y), ...flyMal(s, p), ...slagGer(s, p, g.efter), ...(hjalp ? { hjalp } : {}), ...(anfallen ? overraskad(s, p, g.efter) : {}) });
  ligger(s, g.st, g.st.kampar[g.st.kampar.length - 1]);
  if (g.efter && !hjalp) MED[g.efter.typ]?.(s, g.efter, g.st.kampar[g.st.kampar.length - 1], p); // det stridens slag ger den som kommer senare (steg 12.1.58)
  tarStriden(s, p, g, g.st.kampar[g.st.kampar.length - 1]);
  count(s, hjalp ? 'kartStridHjalp' : 'kartStridMed');
}
// Hjälparen k i striden mot ett hot, när ingen längre slåss på hens sida: hen väljer sin roll vid larmet på nytt, med dem som står upp nu (rollVid).
// Den som vågar slåss i samma strid, i stället för att börja en egen när den är slut; de andra gömmer sig eller hjälper (steg 16.3.481).
// Den som står i striden är kvar i den vad hen än hade tänkt göra (kartStridSteg), så uppgiften hen håller i just nu avgör inget
function hjalparenSlass(s: State, g: KartStrid, k: Kampe) {
  const p = personAv(s, k), hot = g.efter?.typ;
  if (!p || p.gast || k.sida !== 0 || !hot || !LARMHOT[hot]) return false;
  p.larmRoll = undefined;
  if (rollVid(s, p, hot) !== 'kampe') return false;
  stridsUppgift(s, p, g, stridSkal(g, p), stridsArbete(g) ?? 'strid'); count(s, 'kartStridHjalpSlass');
  return true;
}
// p är så nära dem som slåss för byn att hen ser striden och kan gå in i den
export const naraKampen = (g: KartStrid, p: { x: number; y: number }) => g.st.kampar.some(k => k.sida === 0 && iStrid(k) && !k.hjalp && Math.hypot(k.x - p.x, k.y - p.y) <= KARTSTRID.hjalpMed);
// byns hjälpare vid ett larm (rollen hjälpare mot samma hot, Tre roller vid larm) går in i striden mot hotet när en bybo slåss nära,
// som hjälpare (steg 12.1.87). Striden är något nytt hen ser: rollen väljs om med dem som står i den, och den som vågar går dit som kämpe.
function hjalparnaMed(s: State, g: KartStrid) {
  if (!g.efter?.egen || g.st.slut) return; // striderna mot hotet (rövarna, vargarna, björnen, vildsvinet)
  const kamp = g.st.kampar.filter(k => k.sida === 0 && k.lage === 'strid' && !k.hjalp && personAv(s, k) && !personAv(s, k)!.gast);
  if (!kamp.length) return;
  for (const p of living(s)) {
    const r = larmRollNu(s, p);
    if (p.gast || r?.roll !== 'hjalpare' || r.hot !== g.efter.typ || p.svimmat || !kanGa(p) || g.fri?.includes(p.id) || ['strid', 'sova', 'medvetslos'].includes(p.task?.act ?? '')) continue;
    if (!naraKampen(g, p)) continue;
    p.larmRoll = undefined;
    if (rollVid(s, p, r.hot) === 'hjalpare') kartStridMed(s, g, p, 0, true);
  }
}

// ---------- den gömde tar mod till sig (steg 16.3.371, Tre roller vid larm) ----------
// bandet från p till q, 0–1: familjen och den bästa vännen 1, annars efter relationen
const bandTill = (s: State, p: Person, q: Person) => isFamily(p, q) ? 1 : clamp((s.rels[relKey(p.id, q.id)]?.op ?? 0) / 100, 0, 1);
// q ligger på marken: föll i en strid, har svimmat eller kan inte gå
const liggerNere = (s: State, q: Person) => !!q.svimmat || !kanGa(q) || tryckKrok.ligger(s, q);
// någon annan än p hjälper redan q eller är på väg dit: vårdar, bär eller trycker, går till hen i striden, står där som hjälpare och
// är ledig, eller har nyss tagit mod till sig för hens skull
function farHjalp(s: State, q: Person, p: Person) {
  if (vardas(s, q, p) || q.skador?.some(w => w.tr !== undefined && w.tr !== q.id && w.tr !== p.id)) return true;
  if (living(s).some(o => o !== p && o !== q && !o.svimmat && kanGa(o) && o.larmRoll?.vard === q.id && larmRollNu(s, o))) return true;
  const g = kartStridAv(s, q), kq = g?.st.kampar.find(k => k.pid === q.id);
  return !!g && !!kq && g.st.kampar.some(k => k !== kq && k.pid !== p.id && k.sida === kq.sida && k.lage === 'strid' && (k.bar ?? k.raddar ?? (k.hjalp ? kq.id : undefined)) === kq.id);
}
// tillägget till viljan: empatin gånger bandet till den fallne (båda 0–1) gånger STRID.vardMod, för den p helst går till av dem hen ser
// ligga och blöda utan hjälp. Utan band får hen inget, hur mycket empati hen än har (det gäller en vän), och inte heller den som inte
// kan vårda. Viljan med tillägget jämförs med hjälparens gräns i rollVid (roller.ts)
export function vardMod(s: State, p: Person): { plus: number; vem?: number } {
  let bast: { plus: number; vem?: number } = { plus: 0 };
  if (p.gast || !kanVarda(s, p)) return bast;
  for (const q of living(s)) {
    if (q === p || q.gast || !q.skador?.length || !liggerNere(s, q) || blodning(q) <= 0 || utanVard(s, q) || !vardBehov(s, q, p)?.blod) continue;
    const plus = STRID.vardMod * stat(p, 'empati', s.now) / 20 * bandTill(s, p, q);
    if (plus > bast.plus && vittnen(s, q).includes(p) && !farHjalp(s, q, p)) bast = { plus, vem: q.id };
  }
  return bast;
}
vardModKrok.mod = vardMod;

// ---------- ropet på vänner (steg 16.3.184, Mod, hot och att ge upp) ----------
// Den som drog sig undan före första slaget ropar på vänner. Ropet hörs som ropet på hjälp i vården: inom HALSA.ropR rutor, av den
// som är vaken och inte gör något som går före ett rop (larmAvbryter, 'rop' i fortsatter i ACTS). Vännerna (släkt och bästa vän,
// isFamily, eller över REL.vanOrd) som hör väger striden med den som ropat och varandra på sin sida (vagningMed), och de som vågar
// går in i den; den som inte hör eller inte kan gå fram dit (kanGaFram) kommer inte. Ett litet barn slåss inte på kartan (SLAGSMAL.smaBarn)
function ropaPaVanner(s: State, g: KartStrid, k: Kampe) {
  const q = personAv(s, k);
  if (!q) return;
  // hen tar rollen hjälpare, som vid ett larm (taRoll i roller.ts): mot ett hot med en rad i LARMHOT gäller rollen det hotet, annars stridens eget larm
  tarStriden(s, q, g, k, taRoll(s, q, g.efter && LARMHOT[g.efter.typ] ? g.efter.typ : STRIDLARM, 'hjalpare'));
  const van = (p: Person) => isFamily(q, p) || (s.rels[relKey(p.id, q.id)]?.op ?? 0) > REL.vanOrd;
  const nar = kanGaFram(s, q); // den som är inlåst eller inte kan gå fram till den som ropar kommer inte (humor.ts)
  const hor = living(s).filter(p => p !== q && !g.st.kampar.some(o => o.pid === p.id) && !g.fri?.includes(p.id) && paKartan(p) && !p.svimmat && kanGa(p)
    && ageOf(p, s.now) >= SLAGSMAL.smaBarn && (!p.task || vaken(p) && larmAvbryter(p.task, 'rop')) && Math.hypot(p.x - q.x, p.y - q.y) < HALSA.ropR && van(p) && nar(p));
  count(s, 'stridRop');
  if (!hor.length) return;
  const v = vagningMed(g.st, k, hor.map(p => ({ ...personKampe(s, p, 0, k.sida, p.x, p.y), ...slagGer(s, p, g.efter) }))); // det som står på spel för var och en (STRIDSLAG.kampe)
  hor.forEach((p, i) => { if (v[i] >= VAGNING.undan) { kartStridMed(s, g, p, k.sida); count(s, 'stridRopKom'); } });
}

// ---------- det som står på spel (steg B.23 och 16.3.184, Mod, hot och att ge upp) ----------
// För den som försvarar sig mot ett hot: de egna barnen när något av dem är på kartan inom SPELTAL.barnR rutor, annars det hotet
// gäller (annars): hemmet när det gäller byn, förrådet när någon vill ta det hen har. Stridens slag frågar det i sin kolumn kampe
// (STRIDSLAG), och det väger i vägningen före första slaget och i modfallen
export function forsvarSpel(s: State, p: Person, annars?: Spel): { spel?: Spel } {
  if (living(s).some(q => isParent(p, q) && ageOf(q, s.now) < ALDER.vuxen && paKartan(q) && Math.hypot(q.x - p.x, q.y - p.y) <= SPELTAL.barnR)) return { spel: 'barn' };
  return annars ? { spel: annars } : {};
}
// striden med ett djur: den vars barn är nära försvarar dem
export function djurSpel(s: State, p: Person): { spel?: Spel } { return forsvarSpel(s, p); }

// ---------- världen striden frågar ----------
// en ruta man inte går på i striden: en vägg eller vattnet, men isen bär som när man går (isKost i is.ts, satt i steg.ts så att filerna inte
// importerar varandra i cirkel; steg 12.1.209 och 16.3.477)
export const isKrok: { bar?: (s: State) => boolean } = {};
const stangdRuta = (s: State, x: number, y: number) => blocked(s, x, y) && (isWall(s, x, y) || !isKrok.bar?.(s));
// når två varandra, eller står väggar och vatten i vägen åt alla håll? En strid börjar bara mellan dem som når varandra: samma prövning som
// kämparna gör när de väljer mål (nas i strid.ts, steg 16.3.477)
export const narVarandra = (s: State, a: { x: number; y: number }, b: { x: number; y: number }) => iVarlden({ vagg: (x, y) => x < 0 || y < 0 || x >= W || y >= H || stangdRuta(s, x, y) }, () => nas({ karta: true, w: W, h: H } as Strid, a, b));
function varldAv(s: State, g: KartStrid): StridVarld {
  const lek = lekAv(g.st.avsikt), sport = sportAv(g.st.avsikt);
  // väggarna och vattnet per ruta, en gång per slag: vägen runt hindren frågar samma rutor många gånger (steg 10.2.101). Inget
  // byggs eller rivs medan slaget stegar striden, så svaret är detsamma
  const minne = new Map<number, boolean>();
  const mark = groundOf(s);
  return {
    trad: (x, y) => mark.trees[tileOf(x, y)] >= FOREST,
    // den första som står i kastets väg utan att vara med i striden (steg 16.3.401): bybor och gäster, där de är just nu
    ivagen: (a, b) => {
      const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
      let vem: Person | undefined, narmast = L;
      for (const p of [...living(s), ...gasterNu(s)]) {
        const u = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (L || 1);
        if (u <= STRID.vagenR || u >= narmast || Math.abs((p.x - a.x) * dy - (p.y - a.y) * dx) / (L || 1) > STRID.vagenR || !paKartan(p) || g.st.kampar.some(k => k.pid === p.id && !g.fri?.includes(p.id))) continue;
        vem = p; narmast = u;
      }
      return vem && kampeUtanfor(personKampe(s, vem, -vem.id - 1, a.sida, vem.x, vem.y));
    },
    landar: (a, v, x, y, d) => { const p = personAv(s, a); return p && kastLandar(s, p, v, x, y, d); },
    ropar: k => ropaPaVanner(s, g, k),
    hjalparen: k => hjalparenSlass(s, g, k),
    vagg: (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return true; const i = Math.floor(y) * W + Math.floor(x); let v = minne.get(i); if (v === undefined) minne.set(i, v = stangdRuta(s, x, y)); return v; },
    // såret sitter på personen när slaget träffar
    skada: (k, w, av) => {
      const p = personAv(s, k);
      if (!p || p.died !== undefined) return false;
      if (sport && w.g < STRID.lek) return false; // brottningen: de svaga slagen gör ont men blir ingen skada (steg 9.2.92)
      const slag = g.efter && !p.gast ? STRIDSLAG[g.efter.typ] : undefined; // striden med rövare eller djur: såret och döden heter efter den
      const dog = !!skada(s, p, w.d, w.k, w.g, (slag?.orsak ?? 'drap') as Parameters<typeof skada>[5], slag?.text ?? `i ${lek ? 'ett lekslagsmål' : 'en strid'} med ${av.namn}`, true, Math.atan2(k.y - av.y, k.x - av.x), undefined, w.hud);
      if (!dog && slag?.blodigt && p.skador?.length) p.skador[p.skador.length - 1].smuts = 1; // rövarnas och djurens vapen och käftar är blodiga (steg 15.1.105)
      if (!dog) slag?.sar?.(s, p, w);
      if (w.fast && p.skador?.length) p.skador[p.skador.length - 1].fast = 1; // spjutet sitter kvar till vården (steg 3.7.7)
      if (!dog && w.av && !(KROPPSDELAR[w.d] as { livsviktig?: true }).livsviktig) forlora(s, p, w.d, 'höggs av'); // olyckshugget (steg 9.5.22)
      count(s, 'kartSar');
      return dog;
    },
    // personens sår blöder i hälsan. Den som ligger vaken trycker på alla sina öppna sår (steg 15.1.101, tryckKrok i halsa.ts)
    halsaBlod: k => { const p = personAv(s, k); if (p && k.lage === 'nere' && !p.svimmat) for (const w of p.skador ?? []) if (w.b > 0) tryckPa(w, p.id); return !!p && p.died === undefined; },
    // den som hjälper trycker: ett sår som inte är stort slutar blöda, ett stort blöder mindre medan hen trycker (steg 15.1.101)
    tryck: (k, a) => { const p = personAv(s, k), g = a && personAv(s, a); for (const w of p?.skador ?? []) if (w.b > 0) tryckPa(w, (g ?? p)!.id); },
    // den som dör i striden är död direkt
    fall: (k, h) => {
      const p = personAv(s, k);
      if (h === 'nere' && p && !p.gast) nyttILarmet(s); // en bybo som faller: rollerna vid larmet väljs om (steg 16.3.371)
      if (h !== 'dod' || !p || p.died !== undefined) return;
      const hit = [...g.st.logg].reverse().find(q => (q.h === 'traff' || q.h === 'hugg') && q.b === k.id), av = hit ? personAv(s, g.st.kampar.find(o => o.id === hit.a)!) : undefined;
      const slag = g.efter ? STRIDSLAG[g.efter.typ] : undefined, orsak = (slag?.orsak ?? 'drap') as Parameters<typeof die>[2];
      if (p.gast) { gastKrok.dod?.(s, p, av); if (p.died === undefined) gastKrok.dor?.(s, p, DODSORSAKER[orsak].text, av); return; } // rövaren i en flock: kroken i rovare.ts; de andra gästerna dör som av annat (gastDor i gastvardag.ts, steg 16.3.244)
      if (av?.gast) { av.gast.dodat = (av.gast.dodat ?? 0) + 1; if (av.gast.klan !== undefined) p.dodKlan = av.gast.klan; } // och klanen som dödade hen (rösten om fred, steg 15.4.16) // gästen som dödat en bybo (vad byn gör med fången, steg 11.12.7)
      if (slag?.orsak) { slag.dod?.(s, p); if (p.died === undefined) die(s, p, orsak); return; }
      count(s, 'drap'); die(s, p, orsak);
      for (const o of g.st.kampar) { const q = o.sida !== k.sida ? personAv(s, o) : undefined; if (q && alive(q)) upplev(s, q, 'dodade', p.name); } // den som dödade minns det (steg 4.1.1.2)
    },
  };
}

// världen för en strid på prov (testarenan och scenarierna, steg 10.1.6): kartans väggar och vatten där byn ligger, och provets
// egna väggar som rutor (rutans index). Inget sätts på någon person: de som är med i arenan påverkas inte
export function provVarld(s: State | undefined, vaggar: ReadonlySet<number>): StridVarld {
  return { vagg: (x, y) => x < 0 || y < 0 || x >= W || y >= H || vaggar.has(Math.floor(y) * W + Math.floor(x)) || (!!s && blocked(s, x, y)) };
}

// den som fallit i, flytt ur eller gett upp i en strid mot ett hot i LARMHOT vill mindre slåss igen en stund (gavSigAvdrag) och väljer
// sin roll vid larmet på nytt, vilket hotet än är (steg 12.1.82 och 16.3.372)
function lamnadeHotet(s: State, g: KartStrid, p: Person) {
  if (p.gast || !g.efter || !LARMHOT[g.efter.typ]) return;
  p.gavSig = s.now; p.larmRoll = undefined;
}

// ---------- striden stegas med byn ----------
export function kartStridSteg(s: State, dtSec: number) {
  if (!s.kartStrider?.length) return;
  for (const g of [...s.kartStrider]) {
    const st = g.st, v = varldAv(s, g), sport = sportAv(st.avsikt);
    hjalparnaMed(s, g);
    g.rest += Math.min(dtSec, (s.now - g.t0) / SEC); // en strid som började i det här slaget räknar bara tiden sedan den började: annars ligger dess klocka före byns och slagen ritas för sent
    while (g.rest >= STRID.tick - 1e-9 && !st.slut) {
      g.rest -= STRID.tick;
      // kämpen är personen: platsen och blodet är personens före stridssteget ...
      for (const k of st.kampar) {
        const p = personAv(s, k);
        if (!p) { if (k.pid !== undefined && k.lage !== 'borta' && k.lage !== 'dod') { k.lage = 'borta'; k.mal = undefined; st.logg.push({ t: st.t, h: 'borta', a: k.id }); } continue; } // den som inte längre finns i folket (en gäst som tagits ur, gastGar) är inte kvar på kartan
        if (p.died !== undefined) { if (k.lage !== 'dod') { k.lage = 'dod'; k.mal = undefined; } continue; } // dog av något annat
        if (p.left !== undefined) { if (k.lage !== 'borta') { k.lage = 'borta'; k.mal = undefined; st.logg.push({ t: st.t, h: 'borta', a: k.id }); } if (!g.fri?.includes(p.id)) (g.fri ??= []).push(p.id); continue; } // den som flyttat är inte kvar på kartan
        if (sport && p.task?.act !== 'sport' && k.lage !== 'borta') { k.lage = 'borta'; k.mal = undefined; st.logg.push({ t: st.t, h: 'borta', a: k.id }); (g.fri ??= []).push(p.id); continue; } // brottaren som lämnat matchen (den slutade, eller hen gick och åt) har lämnat kampen
        if (stridsArbete(g) && k.lage !== 'borta' && !iStridsUppgift(p, g, k)) { k.lage = 'borta'; k.mal = undefined; st.logg.push({ t: st.t, h: 'borta', a: k.id }); (g.fri ??= []).push(p.id); continue; } // jägaren som valt något annat har lämnat jakten (steg 16.3.401)
        if (!g.fri?.includes(p.id)) { k.x = p.x; k.y = p.y; }
        k.blod = p.blod ?? 1;
      }
      skiljSteg(s, g);
      const n0 = st.logg.length;
      iVarlden(v, () => stridSteg(st)); stridProv.steg?.(s, g);
      for (let i = n0; i < st.logg.length; i++) { STRIDLOGG[st.logg[i].h]?.(s, g, st.logg[i]); if (g.efter) STRIDSLAG[g.efter.typ]?.rad?.(s, g, st.logg[i]); }
      if (stridBild.pa) tillBilden(g, n0);
      // ... och efter det
      for (const k of st.kampar) {
        const p = personAv(s, k); if (!p || p.died !== undefined || g.fri?.includes(p.id)) continue;
        // (bilden får platsen vid tiden då stridssteget slutade, inte alla steg på slagets slut: annars hoppar den, steg 10.2.96)
        if (p.x !== k.x || p.y !== k.y) { p.x = k.x; p.y = k.y; const tt = s.now - g.rest * SEC; if (p.gast) gastKrok.spara?.(s, p, tt); else bildKrok.spara?.(s, p, tt); }
        p.blod = clamp(k.blod, 0, 1);
        if (sport) continue; // brottaren har matchen som uppgift
        if (k.lage === 'ger' || k.lage === 'borta') { // har lämnat striden: väljer på nytt
          (g.fri ??= []).push(p.id);
          lamnadeHotet(s, g, p);
          if (p.gast && k.lage === 'ger') gastKrok.ger?.(s, p, st.avsikt); // gästen som gett upp för den som kuvar (steg 11.12.6, rovare.ts)
          if (iStridsUppgift(p, g, k)) p.task!.until = s.now;
        } else if (k.lage === 'nere' && (p.svimmat || g.svimmade?.includes(p.id) || p.task?.act === 'buren')) { // den som svimmat ligger kvar utanför striden också när hen vaknar, och den som bärs till vården bärs vidare (steg B.12)
          if (p.svimmat) { if (!g.svimmade?.includes(p.id)) (g.svimmade ??= []).push(p.id); if (iStridsUppgift(p, g, k)) { p.task!.tx = p.x; p.task!.ty = p.y; } } // kroppen och hälsan avgör vad hen gör
          else if (p.task?.act !== 'buren' && p.task?.act !== 'vila') { avbryt(s, p); stridsUppgift(s, p, g, 'Ligger kvar, har svimmat i striden', 'vila'); }
        } else if (k.lage === 'strid' || k.lage === 'flykt' || k.lage === 'nere') { // den som står, flyr eller ligger vaken är kvar i striden, också när en skada avbrutit det hen gjorde: den som ligger går inte iväg mot vården förrän striden är slut
          if (!iStridsUppgift(p, g, k)) tarStriden(s, p, g, k); else { p.task!.tx = p.x; p.task!.ty = p.y; }
        } else if (iStridsUppgift(p, g, k)) { p.task!.tx = p.x; p.task!.ty = p.y; } // den som svimmat: kroppen och hälsan avgör vad hen gör sedan
      }
    }
    if (st.slut) kartStridSlut(s, g);
  }
  if (!s.kartStrider.length) delete s.kartStrider;
}

// den som gått emellan och står hos dem som slåss får dem ibland att sluta
function skiljSteg(s: State, g: KartStrid) {
  const star = g.st.kampar.filter(starKvar);
  if (star.length < 2 || lekAv(g.st.avsikt) || g.efter?.egen) return;
  const mx = star.reduce((a, k) => a + k.x, 0) / star.length, my = star.reduce((a, k) => a + k.y, 0) / star.length;
  const torst = Math.max(0, ...star.map(k => k.st.torst ?? 0));
  for (const p of living(s)) {
    if (p.task?.act !== 'skilja' || p.task.ref !== g.id || Math.hypot(p.x - mx, p.y - my) > KARTSTRID.skiljNara) continue;
    const kraft = Math.max(0.2, 1 + (stat(p, 'karisma', s.now) + stat(p, 'styrka', s.now) - 20) / 20) * (ledareOf(s) === p ? KARTSTRID.skiljLedare : 1);
    if (rnd(s, 'strid', p) >= KARTSTRID.skiljChans * STRID.tick * kraft / (1 + KARTSTRID.skiljTorst * torst)) continue;
    skilj(g.st); g.skild = p.id; count(s, 'skilda');
    p.task.until = s.now;
    return;
  }
}

// ---------- striden är slut ----------
// stridens rapport sparas: när, vad den gällde, vem som vann och hur många som var med. De äldsta faller bort (SLAGSMAL.rapporter)
function rapport(s: State, g: KartStrid, vinnare: 0 | 1 | -1) {
  const l = s.stridRapporter ??= [];
  l.push({ t: s.now, orsak: g.orsak, vinnare, n: g.st.kampar.length, ...lekAv(g.st.avsikt) ? { lek: 1 as const } : {} });
  if (l.length > SLAGSMAL.rapporter) l.splice(0, l.length - SLAGSMAL.rapporter);
}
// striden är slut: rapporten, räknarna, och striden tas bort från kartan
function avslutad(s: State, g: KartStrid, vinnare: 0 | 1 | -1) {
  rapport(s, g, vinnare); count(s, 'strider'); count(s, 'kartStridSlut');
  s.kartStrider = s.kartStrider!.filter(x => x !== g);
}
// för mätningen av striderna (npm run strid): varje strid som är slut, innan följderna (läses aldrig av spelet)
export const stridProv: { slut?: (s: State, g: KartStrid) => void; steg?: (s: State, g: KartStrid) => void } = {};
function kartStridSlut(s: State, g: KartStrid) {
  stridProv.slut?.(s, g);
  for (const f of STRIDSLUT) f(s, g);
  const st = g.st, lek = lekAv(st.avsikt), vinnare = st.slut!.vinnare;
  const sidor = ([0, 1] as const).map(sd => st.kampar.filter(k => k.sida === sd).map(k => personAv(s, k)).filter((p): p is Person => !!p)) as [Person[], Person[]];
  const namn = (sd: 0 | 1) => lista(sidor[sd].map(loggNamn));
  const ids = [...sidor[0], ...sidor[1]].map(p => p.id);
  const skiljare = g.skild !== undefined ? byId(s, g.skild) : undefined;
  for (const k of st.kampar) { const p = personAv(s, k); if (k.lage !== 'strid' && p && p.died === undefined && !g.fri?.includes(p.id)) lamnadeHotet(s, g, p); } // den som ännu flyr eller ligger när striden tar slut (den som redan lämnat den har valt på nytt)
  if (g.efter?.egen) { // den som började striden tar själv hand om följderna (rövarna)
    if (stridsArbete(g)) s.kartStrider = s.kartStrider!.filter(x => x !== g); // jakten: jägaren går vidare med sitt (steg 16.3.401)
    else {
      for (const k of st.kampar) { const p = personAv(s, k); if (p && p.died === undefined && (iStridsUppgift(p, g, k) || p.task?.act === 'vila' && g.svimmade?.includes(p.id))) p.task!.until = s.now; }
      avslutad(s, g, vinnare);
    }
    EFTER[g.efter.typ]?.(s, g.efter, vinnare, g);
    return;
  }
  if (skiljare) log(s, `${lista([...sidor[0], ...sidor[1]].map(loggNamn))} slogs (${g.orsak}). ${skiljare.name} gick emellan, och de slutade.`, 'rel', [...ids, skiljare.id]);
  else if (!lek) stridRad(s, st, namn, g.orsak, ids);
  for (const k of st.kampar) {
    const p = personAv(s, k); if (!p || p.died !== undefined) continue;
    const mot = sidor[1 - k.sida];
    gjort(s, p, 'slagsmal'); if (vinnare === k.sida) gjort(s, p, 'vann');
    if (st.avsikt === 'slagsmal' && k.skador.some(w => w.g > 0) && mot[0]) upplev(s, p, 'skadadSlagsmal', mot[0].name); // den som skadas drar mot Förlikning (steg 15.1.159)
    const kast = st.logg.filter(r => r.a === k.id && r.kast && r.sl); // ett kast är en händelse, också när det träffar någon annan (vada)
    if (kast.length) { gjort(s, p, 'kast', kast.length); const tr = kast.filter(r => r.h === 'traff' || r.h === 'tog').length; if (tr > 0) gjort(s, p, 'kastTraff', tr); }
    slitKastat(s, p, st, k);
    if (k.kryper) blodas(s, p.x, p.y, 'kryp', k.kryper * STRID.krypBlod); // släpspåret efter den som kröp undan (steg 3.7.19)
    efterStrid(s, st, k, p, mot, sidor[k.sida], o => personAv(s, o), lek, vinnare);
    if (iStridsUppgift(p, g, k) || p.task?.act === 'vila' && g.svimmade?.includes(p.id)) p.task!.until = s.now; // striden är slut: hen väljer på nytt
  }
  if (g.efter) EFTER[g.efter.typ]?.(s, g.efter, vinnare, g); // det den som började striden väntade på (steg 10.1.7)
  // vinnaren blir ett rykte i byn (steg 3.3.1): de som såg det minns det
  if (!lek && vinnare !== -1 && harSlagits(st)) for (const p of sidor[vinnare]) if (p.health > 0 && alive(p) && sidor[1 - vinnare][0]) handelse(s, p, 'vannSlagsmal', sidor[1 - vinnare][0]);
  // rapporten sparas (steg 8.8.10); själva striden går inte att räkna om, för den skedde i världen
  avslutad(s, g, vinnare);
}

// ---------- den som ser en strid ----------
// vad p väljer när hen ser ett slagsmål (raden slagsmal i ARBETEN, val.ts): gå emellan, gå undan eller ingenting. Poängen
// räknas en gång per strid och person, ur empatin, modet, banden till dem som slåss och deras blodtörst
export function narStridVal(s: State, p: Person): { act: Act; why: string; spot: { x: number; y: number }; dur: number; ref: number } | undefined {
  for (const g of kartStrider(s)) {
    const st = g.st;
    if (lekAv(st.avsikt) || g.efter?.egen || st.kampar.some(k => k.pid === p.id)) continue; // rövarnas strid har sina egna roller (rovare.ts)
    const star = st.kampar.filter(starKvar);
    if (star.length < 2) continue;
    const mx = star.reduce((a, k) => a + k.x, 0) / star.length, my = star.reduce((a, k) => a + k.y, 0) / star.length;
    const d = Math.hypot(p.x - mx, p.y - my);
    let v = g.val?.[p.id];
    if (!v) {
      if (d > KARTSTRID.ser) continue;
      const a = ageOf(p, s.now), folk = st.kampar.map(k => personAv(s, k)).filter((q): q is Person => !!q && alive(q));
      const band = Math.max(0, ...folk.map(q => bandTill(s, p, q)));
      const torst = Math.max(0, ...folk.map(q => blodtorst(s, q)));
      const brus = () => rnd(s, 'strid', p) * KARTSTRID.brus;
      const skilja = a < ALDER.vuxen ? -Infinity : KARTSTRID.skiljaBas + KARTSTRID.skiljaEmpati * (stat(p, 'empati', s.now) - 10) / 10 + KARTSTRID.skiljaMod * (stat(p, 'mod', s.now) - 10) / 10
        + KARTSTRID.skiljaBand * band + (ledareOf(s) === p ? KARTSTRID.skiljaLedare : 0) + brus();
      const undan = KARTSTRID.undanBas + KARTSTRID.undanMod * (10 - stat(p, 'mod', s.now)) / 10 + (a < ALDER.vuxen ? KARTSTRID.undanBarn : 0) + KARTSTRID.undanTorst * torst + brus();
      // genom fängelsets vägg går ingen emellan och ingen behöver gå undan: samma fråga som utbrotten (kanGaFram i humor.ts, steg 16.3.179)
      v = skilja > 0 && skilja >= undan ? 'skilja' : undan > 0 ? 'undan' : 'kvar';
      if (v !== 'kvar' && !star.map(k => personAv(s, k)).filter((q): q is Person => !!q).some(kanGaFram(s, p))) v = 'kvar';
      (g.val ??= {})[p.id] = v; count(s, 'serStrid_' + v);
    }
    if (v === 'skilja') return { act: 'skilja', why: `Går emellan ${och(star.map(k => k.namn))}`, spot: { x: mx, y: my }, dur: HOUR / 12, ref: g.id };
    if (v === 'undan' && d < KARTSTRID.undanR) {
      const l = d || 1, f = freeNear(s, clamp(mx + (p.x - mx) / l * (KARTSTRID.undanR + 1), 1, W - 2), clamp(my + (p.y - my) / l * (KARTSTRID.undanR + 1), 1, H - 2));
      return { act: 'undanStrid', why: `Går undan från slagsmålet mellan ${och(star.map(k => k.namn))}`, spot: { x: f.x, y: f.y }, dur: HOUR / 30, ref: g.id };
    }
  }
  return undefined;
}
// de som ser en strid och vill något annat än det de gör avbryter det, så att de väljer på nytt (en gång per strid och person)
export function serStriden(s: State) {
  for (const g of kartStrider(s)) {
    if (lekAv(g.st.avsikt) || g.efter?.egen) continue;
    for (const p of living(s)) {
      if (g.val?.[p.id] || !p.task || p.task.act === 'sova' || p.task.act === 'strid' || p.task.act === 'medvetslos' || p.svimmat) continue;
      const d = narStridVal(s, p);
      if (d && p.task.act !== d.act) { avbryt(s, p); p.task = undefined; }
    }
  }
}

// ett djur som slåss på kartan när tornadon tar det lämnar striden, som rövarna (rovarTornado): där det landade och med blodet det har
export function djurUrStrid(s: State, id: number, till?: { x: number; y: number }) {
  for (const g of kartStrider(s)) for (const d of g.djur ?? []) {
    const k = d.id === id ? g.st.kampar.find(q => q.id === d.k) : undefined;
    if (!k) continue;
    if (iStrid(k)) k.lage = 'ger';
    if (till) { k.x = till.x; k.y = till.y; }
    k.blod = Math.min(k.blod, halsaOf(s, id).blod);
  }
}
// ett gräl (samtal.ts) kan bli ett slagsmål, oftare hos den blodtörstiga. Det börjar där de står och stegas sedan med byn
export function gralBlirSlagsmal(s: State, a: Person, b: Person) {
  if (ageOf(a, s.now) < ALDER.smabarn || ageOf(b, s.now) < ALDER.smabarn || a.task?.act === 'strid' || b.task?.act === 'strid' || !alive(a) || !alive(b)) return;
  // åldern och storleken (steg 12.1.47): den större slåss ogärna med den mindre, och en vuxen mycket ogärna med ett barn
  const vaxt = (q: Person) => clamp(ageOf(q, s.now) / ALDER.vuxen, 0, 1), va = vaxt(a), vb = vaxt(b);
  const storlek = (Math.min(va, vb) / Math.max(va, vb, 1e-9)) ** SLAGSMAL.storlek;
  const dras = rnd(s, 'strid', a), vilja = SLAGSMAL.gral * (1 + SLAGSMAL.gralTorst * blodtorst(s, a)) * storlek * pabudPoang(s, a, 'gralSlagsmal'); // Förbud mot fejd (steg 15.4.5)
  if (dras >= vilja) return;
  // vägningen (steg B.53 och 16.3.184): den som skulle dra sig undan börjar inte slåss. Den andra väger själv före första slaget
  const vagar = vagarSlass({ avsikt: 'slagsmal', w: W, h: H, kampar: [a, b].map((p, i) => ({ ...personKampe(s, p, i + 1, i as 0 | 1, p.x, p.y) })) }, [1]);
  if (dras >= vilja * Math.min(1, vagar * SLAGSMAL.gralMod)) { if (!vagar) count(s, 'gralRadd'); return; }
  if (budHindrar(s, a, 'ingenStrid')) { count(s, 'bud_ingenStrid'); return; } // den heliga dagen (steg 10.3.22)
  // ett litet barn slåss inte på kartan: det gråter i stället
  const liten = [a, b].find(q => ageOf(q, s.now) < SLAGSMAL.smaBarn);
  if (liten) { tanke(liten, 'gratGral', s.now, { v: -SLAGSMAL.grat, tid: SLAGSMAL.gratTim * HOUR }); count(s, 'gralGrat'); return; }
  pabudBrott(s, a, 'gralSlagsmal'); // trots Förbud mot fejd (steg 15.4.5)
  kartStridBorja(s, 'slagsmal', [[a], [b]], 'efter ett gräl');
  handelse(s, a, 'sla', b); // den som började slagsmålet slog först
}

// testläget: de två vakna vuxna som står närmast varandra börjar slåss, där de står (samma strid som efter ett gräl)
export function testSlagsmal(s: State): { ok: boolean; text: string } {
  const folk = living(s).filter(p => ageOf(p, s.now) >= ALDER.vuxen && p.task?.act !== 'sova' && p.task?.act !== 'strid' && !p.svimmat);
  let par: [Person, Person] | undefined, bd = Infinity;
  for (const a of folk) for (const b of folk) if (a.id < b.id) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (d < bd) { bd = d; par = [a, b]; } }
  if (!par) return { ok: false, text: 'Det finns inte två vakna vuxna som kan slåss' };
  kartStridBorja(s, 'slagsmal', [[par[0]], [par[1]]], 'i testläget');
  return { ok: true, text: `${par[0].name} och ${par[1].name} börjar slåss` };
}

// ---------- striderna mellan bybor (steg 10.1.7) ----------
// rånet (steg 3.7.17, behov.ts): slagsmålet sker på kartan, och rånaren tar saken om hen vinner (ranEfter)
setRanStrid((s, p, offer, orsak, behov) => { kartStridBorja(s, 'slagsmal', [[p], [offer]], orsak, { typ: 'ran', p: p.id, offer: offer.id, behov }); });
EFTER.ran = (s, e, vinnare) => ranEfter(s, e.p as number, e.offer as number, e.behov as string, vinnare === 0);
// det som står på spel i rånet (steg 16.3.184): offret försvarar sitt förråd (eller sina barn när de är nära), den som rånar har
// inget på spel, och den som kommit till för någon av dem försvarar sina barn. Såren och döden heter som i ett slagsmål (ingen orsak)
STRIDSLAG.ran = { kampe: (s, p, e) => p.id === e.p ? {} : forsvarSpel(s, p, p.id === e.offer ? 'forrad' : undefined) };
// medan ett barn leker: kastlek ger träffsäkerhet, och ibland brottas hen med ett annat barn som leker nära
export function lekSteg(s: State, p: Person, dtSec: number) {
  const h = dtSec / 3600;
  ova(s, p, 'traff', SLAGSMAL.kast * h);
  if (rnd(s, 'strid', p) >= SLAGSMAL.lek * h || kartStridAv(s, p)) return;
  const andra = s.people.filter(q => q !== p && q.health > 0 && paKartan(q) && q.task?.act === 'leka' && q.task.phase === 'do' && Math.hypot(q.x - p.x, q.y - p.y) <= SLAGSMAL.lekNara && !kartStridAv(s, q));
  if (!andra.length) return;
  kartStridBorja(s, 'lek', [[p], [andra[Math.floor(rnd(s, 'strid', p) * andra.length)]]], 'när de lekte'); // handlingens namn säger redan att det är på lek (steg 16.1.98)
}

// slåss p bara mot djur? Den andra sidan i striden på kartan är djur och ingen människa (steg 16.3.405)
export function slassMotDjur(s: State, p: Person) {
  const g = kartStridAv(s, p), k = g?.st.kampar.find(q => q.pid === p.id), mot = k ? g!.st.kampar.filter(q => q.sida !== k.sida) : [];
  return mot.length > 0 && mot.every(q => !!q.djur);
}
// fienderna som slåss mot byn i en strid mot ett hot (steg 16.3.485), för den som ser eller hör striden (LARM.hor, längre på natten): också
// vildsvinet, som bara är farligt där. En fiende är den som står på en sida utan bybor
FARLIGA.strid = (s, p, minns) => kartStrider(s).filter(g => g.efter?.egen && !g.st.slut).flatMap(g => {
  const bybo = (k: Kampe) => { const q = personAv(s, k); return !!q && !q.gast; };
  const hor = LARM.hor * (isLight(s.now) ? 1 : LARM.natt);
  if (!minns && !g.st.kampar.some(k => k.lage === 'strid' && Math.hypot(k.x - p.x, k.y - p.y) < hor)) return [];
  return g.st.kampar.filter(k => k.lage === 'strid' && !k.hjalp && !g.st.kampar.some(o => o.sida === k.sida && bybo(o))).map(k => ({ x: k.x, y: k.y, anfall: k.anfall ?? STRID.hjalpNara, namn: k.djur ? kampeSort(k.djur).namn.toLowerCase() : 'fienderna', mot: g.st.kampar.filter(o => o.sida !== k.sida && (o.lage === 'strid' || o.lage === 'flykt') && o.pid !== undefined).map(o => o.pid!) }));
});
// djuret i en strid på kartan (steg 10.1.17): striden och kämpen, eller inget
export function djurIKartStrid(s: State, art: string, id?: number) {
  for (const g of kartStrider(s)) { const d = g.djur?.find(q => q.art === art && (id === undefined || q.id === id)); if (d) return { g, k: g.st.kampar.find(k => k.id === d.k)! }; }
  return undefined;
}
STRIDSLAG.rovare = { orsak: 'rovare', text: 'i en strid med rövare', blodigt: true, dod: s => count(s, 'dodRovare'), kampe: (s, p, e) => p.gast ? gastKrok.kampe?.(s, p, e) ?? forsvarSpel(s, p) : forsvarSpel(s, p, 'hem') }; // byborna försvarar sina barn eller sitt hem (steg B.23 och 16.3.184), rövarnas skäl ger deras avsikt (steg B.24, rovare.ts), och en besökare som hjälper byn har inget hem att försvara här (steg 16.3.359)
