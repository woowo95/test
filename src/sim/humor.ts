import { amountOf, foodOf } from './lager';
import { personHand, satHumor } from './personlogg';
import { ALDER, ageOf, alive, count, franMitt, getRel, isParent, livet, living, log, relKey, stat } from './folk';
import { Kroppsdel, SkadaTyp, halsa, skada } from './halsa';
import type { Vapen } from './strid';
import { vapenKrok } from './vapenkrok';
import { die, leave } from './liv';
import { flyttRad, sattFlyttSkal } from './flyttskal';
import { skiljas } from './samtal';
import { upplev } from './uppvaxt';
import { blodas } from './blod';
import { chansPer, clamp, gauss, rnd } from './slump';
import { isLight } from './tid';
import { Ting, tingOf } from './agande';
import { Act } from './handlingar';
import { SAKER } from './saker';
import { DAY, H, HOUR, MIN, Person, State, Task, W } from './typer';
import { Station, isKlar, rivStation, stationDef, stationerOf, vidStation } from './stationer';
import { roomAt } from './byggnad';
import { groundOf } from './mark';
import { nasbara } from './vag';
import { formogenheter } from './varde';
import { balans } from './balans';
import { LARM, handelse, larma, skitsnack, skitsnackOm } from './rykten';

// Humöret (steg 3.2, "Humör, psykiskt mående och ondska" i designdokumentet): ett grundläge, behoven och tankarna
// (think i folk.ts), och förväntningarna (steg 3.2.1). Var och en vänjer sig långsamt vid sin rikedom, värdet av det hen
// äger plus en del av byns gemensamma. Den som blivit rikare än hen är van vid blir gladare och den som blivit fattigare
// ledsnare, och den som är van vid mycket kräver mer för att vara glad. Så blir en rik by inte glad bara av att vara rik,
// och en by som går dåligt vänjer sig.
// Utbrotten (steg 3.2.2): den som mår mycket dåligt kan brista ut. Risken varje timme växer ju lägre humöret är och ju fler
// utbrott hen haft nyss, och hur allvarligt det blir beror också på empatin och slumpen. Behoven går före (val.ts), och efter
// ett utbrott är ilskan tömd en tid (lättnaden, steg 16.3.479): man mår bättre och brister ut mer sällan, mer och längre ju
// allvarligare det var. De allvarliga (steg 3.2.3): ligga kvar i bädden, göra slut, slå, misshandla, flytta
// ut och, mycket sällan, dråp. De som ser det tycker sämre om den som slår (rykten.ts), och ett barn som blir slaget av sin förälder minns det alltid.
// Barnen (steg 3.2.4) skriker och gråter, trotsar och slår sönder något, puttas med ett syskon eller springer iväg en
// stund, mer sällan med en förälder nära och efter lek.
//
// Ur den långa kodkartan (steg 16.1.47):
// Humöret (steg 3.2): blocket `HUMOR` (system 'humor') med grundhumöret och vad behoven drar, och förväntningarna.
// `moodOf(p, now, ut)` ger humöret, och med `ut` också delarna det består av (hunger, vila, gemenskap, hälsa,
// förväntningarna, tankarna), med samma räkning; `avgMood` snittet i byn. Förväntningarna (steg 3.2.1): `stepHumor` (en
// gång i timmen i steg.ts) sätter `p.forv` = { w: rikedomen, f: förväntan }, där rikedomen är det personen äger
// (`formogenheter` i varde.ts: andelar i förrådet ur `agarVarde` i lager.ts, redskap och egna hus) plus byns gemensamma
// delat med de levande; ett barn räknar med den rikaste förälderns. f glider mot w på `HUMOR.forvDygn` dygn. Humöret får
// "Rikare/Fattigare än förut" (w mot f) och "Van vid mer/lite" (f mot `HUMOR.normal`). Scenariot `humor`. Symbolen är
// gradens (`utb1`–`utb5` i ikoner.ts, steg 3.10.13): `utbIkon(task)` ger den ur utbrottet i `task.tool` (val.ts), över
// huvudet (ui/manniskor.ts) och i personrutan. `stepHumor` låter `p.utb` (utbrotten nyss) klinga av och slår varje
// dagtimme risken för den vuxne som mår under `HUMOR.grans`; ett utbrott som kommer väntar i `p.ubr` i högst
// `HUMOR.vantar` timmar. `utbrottVal` i val.ts tar det efter `needs()` när hungern, törsten, kylan och tröttheten är
// klara (`utbrottNu`, `utbrottBorjar`: loggen, `count` och den som får ta emot det), och `utbrottKlar` (KLAR i steg.ts)
// slår sönder saken och ger "Fick ur mig det" (`lattnad`, ur radens `latt`; går det ut över någon kommer den när det
// landat, och inte alls om den andra kom undan). `lattnadNu(p, now)` är hur stor del av ilskan som är tömd, och risken är så stor del lägre. Göra slut använder `skiljas` i samtal.ts. Den som slår tar ibland sitt
// barn, som då alltid får upplevelsen 'slagen' (och 'slagenIgen' andra gången) i uppvaxt.ts. Barnens utbrott (steg
// 3.2.4): raderna med `barn` (skrika, trotsa, puttas med ett syskon, `mal` = 'syskon', och springa iväg).
// `utbrottChans(s, p)` är risken per timme: mindre med en förälder nära (`foraldNara`, `foraldRisk`) och en stund efter
// lek (`p.lekt`, satt medan barnet leker; `lekTim`, `lekRisk`). Slumpen i följden `humor`. Hämnden (steg 3.7.17):
// `utbMal(s, p, true)` tar helst den inom `malAvst` som p är arg på (relationen högst `HUMOR.argOp`), till exempel
// tjuven, annars den närmaste. Utbrottet går bara ut över den p kan gå fram till (`kanGaFram`, steg 16.3.179): inte genom
// fängelsets vägg, och dit vägsökningen når. Slaget (handlingarna med `foljer` i ACTS) landar först när den arge gått fram
// (`utbrottStart` när det börjar, `utbrottFramme` i START vid framkomsten, steg 16.3.186). Scenarierna `utbrott`, `vald`, `tomd`,
// `barnutbrott`, `ran`, `fangkruka` och `utbrottgang`

// ---------- balanstal (regel 8) ----------
export const HUMOR = balans('humor', {
  leksakRisk: 0.7, // så stor del av risken för utbrott har ett barn när byn har en leksak (steg 7.5.4)
  bas: 0.55, // grundhumöret
  mjuk: 0.3, // botten på humöret (steg 16.1.177): under så här mycket närmar sig humöret 0 mjukt, mjuk · exp((råhumöret − mjuk) / mjuk)
  samma: 0.5, // tankar av samma slag (steg 16.1.176): den andra i en grupp drar humöret så här stor del av den första, den tredje samma² ...
  hungerLag: 0.2, hungerMinus: 0.2, // hungern under 0,2 drar ner humöret med 0,2 ...
  hungerHog: 0.6, hungerPlus: 0.05, // ... och över 0,6 upp 0,05
  viloLag: 0.2, viloMinus: 0.12,
  socialLag: 0.2, socialMinus: 0.1,
  socialHog: 0.7, socialPlus: 0.05,
  halsaLag: 0.6, halsaMinus: 0.12,
  morkMinus: 0.04, morkTim: 1, // vaken i mörkret (steg 6.3.4, ljus.ts): humöret så här mycket lägre så många timmar efteråt
  // förväntningarna (steg 3.2.1)
  forvDygn: 5, // förväntningen glider mot rikedomen; efter så här många dygn har en ändring nästan två tredjedelar slagit igenom
  forvC: 30, // läggs till både rikedom och förväntan, så att den som äger nästan inget inte svänger av småsaker
  rikare: 0.06, rikareMax: 0.1, // rikare eller fattigare än man är van vid: rikare * ln((rikedom + forvC) / (förväntan + forvC)), högst ± rikareMax
  normal: 150, // en vanlig förväntan (ungefär vad en vuxen äger i en by som klarar sig), som inte ger något
  van: 0.04, vanMax: 0.1, // van vid mer eller mindre än normal: −van * ln((förväntan + forvC) / (normal + forvC)), högst ± vanMax
  visa: 0.01, // mindre än så här räknas inte
  // utbrotten (steg 3.2.2)
  grans: 0.35, // under detta humör finns en risk för utbrott
  risk: 0.03, // risken i timmen (på dagen) vid humöret 0; vid gränsen 0, rakt emellan
  bottenRisk: 1, bottenAllv: 0.8, // nära botten (steg 16.1.179): risken får bottenRisk · f⁴ och allvaret bottenAllv · f⁴ till, f = (grans − humöret) / grans
  eskal: 0.5, // varje utbrott nyss ökar risken med så stor del
  utbDygn: 3, // utbrotten nyss klingar av: efter så här många dygn är ett nästan två tredjedelar glömt
  vantar: 6, // timmar ett utbrott väntar på att behoven är klara (annars blir det inget)
  grad2: 0.75, // allvaret (hur långt under gränsen, delat med gränsen, plus det nedan) från vilket det blir grad 2
  allvUtb: 0.15, // allvaret ökar så mycket per utbrott nyss
  allvEmp: 0.3, // ... och med (10 − empatin) / 10 gånger så mycket
  allvSlump: 0.25, // ... och med slumpen (gauss) gånger så mycket
  allvAgg: 0.2, // ... och med (aggressionen − 10) / 10 gånger så mycket (steg 3.7.6)
  aggVal: 1, // bland utbrotten med samma grad väger de våldsamma (hard) 1 + aggVal × (aggressionen − 10) / 10, minst aggMin
  aggMin: 0.2,
  // blodtörsten (steg 3.7.6, 0–1): aggressionen, låg empati och dåligt humör, så här mycket var
  torstAgg: 0.5, torstEmp: 0.3, torstHumor: 0.4,
  lattnad: 0.3, // "Fick ur mig det" (steg 16.3.479): så mycket bättre humör när all ilska är tömd; radens latt i UTBROTT säger hur stor del och hur länge
  elakHumor: 0.08, elakTim: 12, // den som någon var elak mot: så mycket sämre humör i så många timmar
  elakOp: 6, // ... och relationen sjunker så mycket
  malAvst: 15, // den man är elak mot är den närmaste inom så många rutor ...
  argOp: -25, // ... eller den inom malAvst man tycker minst om, om relationen är högst så här (hämnd, steg 3.7.17)
  naAvst: 2, // den arge går fram till den hen slår, och slaget landar bara om den andra står inom så många rutor när hen är framme (steg 16.3.186)
  // de allvarliga utbrotten (steg 3.2.3)
  grad3: 1, grad4: 1.25, grad5: 1.5, // allvaret från vilket det blir grad 3 (bädden, göra slut, slå), 4 (misshandel, flytta ut) och 5 (dråp)
  drapEmp: 3, drapHumor: 0.1, drapUtb: 3, // dråp bara för den som har högst så här mycket empati, högst så här bra humör och minst så här många utbrott nyss, allt på en gång (annars misshandel)
  barnSla: 0.25, // den som slår och har ett barn nära slår barnet med den här chansen
  brytOp: 50, // den som bryter en vänskap: relationen sjunker så mycket ...
  brytTanke: 0.15, brytDygn: 3, // ... och den andra mår så mycket sämre i så många dygn
  flyttaVuxna: 2, // man flyttar ut bara om minst så här många andra vuxna blir kvar (annars flyr man ut i skogen)
  // barnens utbrott (steg 3.2.4), från ALDER.smabarn
  foraldNara: 6, foraldRisk: 0.5, // med en förälder inom så många rutor är risken så stor del
  lekTim: 6, lekRisk: 0.5, // inom så många timmar efter lek är risken så stor del
  puttHumor: 0.05, puttTim: 4, puttOp: 3, // det syskon som blir puttat: så mycket sämre humör i så många timmar, och relationen
});

// ---------- utbrotten (steg 3.2.2–3.2.3) ----------
// slagen av utbrott: graden (1 lindrigast, 5 dråp), handlingen (handlingar.ts), hur länge (minuter: min plus upp till spann) och
// vad som hände (loggen). `mal` säger vem det går ut över (den närmaste, partnern eller bästa vännen, eller ärkefienden) och
// `ting` att det behövs en sak att slå sönder; finns ingen blir det `annars` (eller tjura). `vald` är slagen: skadornas grad
// (från, till), hur många, vilka och var, hur mycket relationen med den slagne sjunker och den slagnes tanke (hur mycket, dygn).
// De som såg det får intrycket att den som slog är våldsam (rykten.ts, steg 3.3.1). `hard` = våldsamt: den aggressiva väljer det hellre (steg 3.7.6). `skvaller` = den närmaste att snacka skit
// med, om det finns någon man ogillar. `latt` = lättnaden efteråt (steg 16.3.479): hur stor del av ilskan utbrottet tömmer (0–1) och i
// hur många dygn; mer och längre ju högre grad. Att flytta ut händer direkt (utbrottRisk)
type Mal = 'nast' | 'nara' | 'arke' | 'syskon' | 'skvaller';
interface Vald { vapen?: Vapen; /* det man slår med (VAPEN i strid.ts): knytnäven spräcker huden lite (steg 16.3.182) */ g: [number, number]; n: number; typer: SkadaTyp[]; delar: Kroppsdel[]; op: number; tanke: number; dygn: number }
interface UtbDef { latt: [number, number]; skuld?: number; angrar?: string; grad: number; act: Act; min: number; spann: number; text: string; mal?: Mal; ting?: true; annars?: string; vald?: Vald; barn?: true; hard?: true; stn?: true }
export const UTBROTT = {
  grata: { grad: 1, latt: [0.2, 0.25], act: 'grata', min: 20, spann: 20, text: 'brister i gråt' },
  tjura: { grad: 1, latt: [0.2, 0.25], act: 'tjura', min: 60, spann: 60, text: 'går undan och tjurar' },
  supa: { grad: 2, latt: [0.4, 0.5], act: 'supa', min: 60, spann: 60, text: 'super sig full' }, // när byn har vin eller öl (steg 9.6.15, rus.ts)
  elak: { skuld: 0.2, angrar: 'var elak mot', grad: 2, latt: [0.4, 0.5], act: 'elak', min: 10, spann: 10, text: 'är elak mot', mal: 'nast', hard: true },
  skitsnack: { grad: 2, latt: [0.4, 0.5], act: 'skvallra', min: 10, spann: 10, text: 'talar illa om andra med', mal: 'skvaller', annars: 'elak' }, // steg 3.3.3 (rykten.ts)
  krossa: { grad: 2, latt: [0.4, 0.5], act: 'krossa', min: 10, spann: 10, text: 'slår sönder', ting: true, hard: true },
  fly: { grad: 2, latt: [0.4, 0.5], act: 'fly', min: 90, spann: 90, text: 'flyr ut i skogen' },
  badd: { grad: 3, latt: [0.7, 1.5], act: 'badd', min: 240, spann: 240, text: 'lägger sig och orkar inte gå upp' },
  slut: { skuld: 0.4, angrar: 'gjorde slut med', grad: 3, latt: [0.7, 1.5], act: 'slut', min: 10, spann: 10, text: 'gör slut med', mal: 'nara', annars: 'elak' },
  sla: { skuld: 0.4, angrar: 'slog', grad: 3, latt: [0.7, 1.5], act: 'sla', min: 5, spann: 5, text: 'slår', mal: 'nast', hard: true, vald: { vapen: 'hand', g: [0.1, 0.3], n: 1, typer: ['blamarke'], delar: ['huvud', 'bal', 'armV', 'armH'], op: 15, tanke: 0.15, dygn: 2 } },
  misshandel: { skuld: 0.7, angrar: 'misshandlade', grad: 4, latt: [1, 3], act: 'sla', min: 10, spann: 10, text: 'misshandlar', mal: 'nast', hard: true, vald: { vapen: 'hand', g: [0.3, 0.7], n: 2, typer: ['blamarke', 'krossar', 'benbrott'], delar: ['huvud', 'bal', 'armV', 'armH', 'benV', 'benH'], op: 35, tanke: 0.3, dygn: 5 } },
  flytta: { grad: 4, latt: [1, 3], act: 'fly', min: 0, spann: 0, text: 'står inte ut längre och lämnar byn', annars: 'fly' },
  rasera: { grad: 4, latt: [1, 3], act: 'krossa', min: 10, spann: 0, text: 'slår sönder', stn: true, hard: true, annars: 'misshandel' }, // en station eller möbel utan eld (steg 16.1.179)
  drap: { skuld: 1, angrar: 'dräpte', grad: 5, latt: [1, 5], act: 'sla', min: 10, spann: 10, text: 'slår ihjäl', mal: 'arke', annars: 'misshandel', vald: { g: [1, 1], n: 0, typer: [], delar: [], op: 0, tanke: 0, dygn: 0 } },
  // barnens (steg 3.2.4): bara de, och de har bara dessa
  skrika: { grad: 1, latt: [0.2, 0.25], act: 'skrika', min: 10, spann: 20, text: 'skriker och gråter', barn: true },
  trotsa: { grad: 2, latt: [0.4, 0.5], act: 'krossa', min: 5, spann: 5, text: 'trotsar och slår sönder', ting: true, hard: true, annars: 'puttas', barn: true },
  puttas: { grad: 2, latt: [0.4, 0.5], act: 'elak', min: 5, spann: 5, text: 'puttas med', mal: 'syskon', hard: true, annars: 'skrika', barn: true },
  rymma: { grad: 2, latt: [0.4, 0.5], act: 'fly', min: 30, spann: 30, text: 'springer iväg en stund', barn: true },
} satisfies Record<string, UtbDef>;
export type Utbrott = keyof typeof UTBROTT;
const UTB: Record<Utbrott, UtbDef> = UTBROTT;
const UTB_LISTA = Object.keys(UTBROTT) as Utbrott[], VUXNAS = UTB_LISTA.filter(k => !UTB[k].barn), BARNENS = UTB_LISTA.filter(k => UTB[k].barn);
export const UTBROTT_ACTS = [...new Set(UTB_LISTA.filter(k => k !== 'flytta').map(k => UTB[k].act))] as Act[];

// den p kan gå fram till (steg 16.3.179): genom fängelsets vägg når ingen (Person.fange: båda i samma fängelse eller ingen av
// dem), och i övrigt dit vägsökningen når (nasbara i vag.ts, räknad en gång och bara om den behövs)
export function kanGaFram(s: State, p: Person) {
  let nas: Uint8Array | undefined;
  const ruta = (v: number, n: number) => Math.min(n - 1, Math.max(0, Math.floor(v)));
  return (q: Person) => p.fange?.hus === q.fange?.hus && (nas ??= nasbara(groundOf(s), p.x, p.y))[ruta(q.y, H) * W + ruta(q.x, W)]! > 0;
}
// den närmaste p kan vara elak mot (eller slå) och gå fram till, och en sak p kan slå sönder (sin egen helst, annars byns; ingen
// som någon har i handen, på sig eller i en börda)
// arg: helst den nära som p är arg på (tjuven efter en upptäckt stöld, steg 3.7.17)
export function utbMal(s: State, p: Person, arg = false, nar = kanGaFram(s, p)) {
  let b: Person | undefined, bd = HUMOR.malAvst, a: Person | undefined, ao = HUMOR.argOp;
  for (const q of living(s)) {
    if (q === p || ageOf(q, s.now) < ALDER.smabarn) continue;
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d >= HUMOR.malAvst || !nar(q)) continue;
    if (d < bd) { bd = d; b = q; }
    const op = arg ? s.rels[relKey(p.id, q.id)]?.op : undefined;
    if (op !== undefined && op <= ao) { ao = op; a = q; }
  }
  return a ?? b;
}
export function utbTing(s: State, p: Person): Ting | undefined {
  const fria = tingOf(s).filter(t => t.hos === undefined && t.bar === undefined && t.lass === undefined && t.krok === undefined && !t.halv);
  const egna = fria.filter(t => t.agare === p.id);
  const av = egna.length ? egna : fria.filter(t => t.agare === 0);
  return av.length ? av[Math.floor(rnd(s, 'humor', p) * av.length)] : undefined;
}
// stationen eller möbeln p slår sönder (steg 16.1.179): en färdig utan eld i rummet där p är, annars den närmaste inom malAvst
export function utbStation(s: State, p: Person): Station | undefined {
  const rum = roomAt(s, Math.floor(p.x), Math.floor(p.y));
  let b: Station | undefined, bd = HUMOR.malAvst;
  for (const t of stationerOf(s)) {
    const d = stationDef(t.k);
    if (!d || !isKlar(t) || d.eld || d.brasa || t.eld || d.vrak || t.flytt || t.isar) continue;
    const at = vidStation(t), dist = Math.hypot(at.x - p.x, at.y - p.y) - (rum && roomAt(s, t.x, t.y) === rum ? 1e6 : 0);
    if (dist < bd) { bd = dist; b = t; }
  }
  return b;
}
// den det går ut över: den närmaste (den som slår tar ibland sitt eget barn, steg 3.2.3), partnern eller bästa vännen, eller
// ärkefienden om hen är nära
function malFor(s: State, p: Person, k: Utbrott, m: Mal) {
  const fram = kanGaFram(s, p), nar = (q: Person) => Math.hypot(q.x - p.x, q.y - p.y) < HUMOR.malAvst && fram(q);
  if (m === 'nara') return living(s).find(q => q.id === p.partner && fram(q)) ?? living(s).find(q => q.id === p.bast && fram(q));
  if (m === 'arke') return living(s).find(q => q.id === p.arke && nar(q));
  if (m === 'skvaller') { const l = utbMal(s, p, false, fram); return l && skitsnackOm(s, p, l) ? l : undefined; }
  if (m === 'syskon') return living(s).find(q => q !== p && ((q.mother !== undefined && q.mother === p.mother) || (q.father !== undefined && q.father === p.father)) && ageOf(q, s.now) >= ALDER.smabarn && nar(q));
  if (k === 'sla' && rnd(s, 'humor', p) < HUMOR.barnSla) {
    const barn = living(s).filter(c => isParent(p, c) && ageOf(c, s.now) >= ALDER.smabarn && ageOf(c, s.now) < ALDER.vuxen && nar(c));
    if (barn.length) return barn[Math.floor(rnd(s, 'humor', p) * barn.length)];
  }
  return utbMal(s, p, true, fram);
}
// blodtörsten (steg 3.7.6): aggressionen, låg empati och dåligt humör, 0–1
export const blodtorst = (s: State, p: Person) => clamp(HUMOR.torstAgg * franMitt(p, 'aggression', s.now) - HUMOR.torstEmp * franMitt(p, 'empati', s.now) + HUMOR.torstHumor * (0.5 - moodOf(p, s.now)) * 2, 0, 1);
// dråp kräver mycket låg empati, mycket lågt humör och många utbrott nyss, allt på en gång (och en ärkefiende nära, malFor)
const kanDrapa = (s: State, p: Person) => stat(p, 'empati', s.now) <= HUMOR.drapEmp && moodOf(p, s.now) <= HUMOR.drapHumor && (p.utb ?? 0) >= HUMOR.drapUtb;

// utbrottet som väntar hos p (eller inget, om det väntat för länge): slaget, med vem eller vad, och hur länge
export function utbrottNu(s: State, p: Person): { k: Utbrott; rad: UtbDef; dur: number; mal?: Person; ting?: Ting; stn?: Station } | undefined {
  const u = p.ubr;
  if (!u) return;
  p.ubr = undefined;
  if (s.now - u.t > HUMOR.vantar * HOUR || !(u.k in UTBROTT)) return;
  let k = u.k as Utbrott, mal: Person | undefined, ting: Ting | undefined, stn: Station | undefined;
  for (;;) { // finns ingen att gå ut över, eller inget att slå sönder, blir det något lindrigare
    const rad = UTB[k];
    mal = rad.mal ? malFor(s, p, k, rad.mal) : undefined; ting = rad.ting ? utbTing(s, p) : undefined; stn = rad.stn ? utbStation(s, p) : undefined;
    if ((!rad.mal || mal) && (!rad.ting || ting) && (!rad.stn || stn) && (k !== 'drap' || kanDrapa(s, p))) break;
    k = (rad.annars ?? 'tjura') as Utbrott;
  }
  const rad = UTB[k];
  return { k, rad, mal, ting, stn, dur: (rad.min + rnd(s, 'humor', p) * rad.spann) * MIN };
}

// p slår q: skadorna (eller döden), relationen, den slagnes tanke och de som såg det (rykten.ts). Ett barn som blir slaget av sin förälder minns det
// alltid, och värre om det händer igen
function slar(s: State, p: Person, q: Person, k: Utbrott, v: Vald) {
  const r = getRel(s, p, q);
  r.op = clamp(r.op - v.op, -100, 100);
  handelse(s, p, k === 'drap' ? 'drap' : k === 'misshandel' ? 'misshandel' : 'sla', q);
  if (k === 'drap') { count(s, 'drap'); blodas(s, q.x, q.y, 'skada', 1); die(s, q, 'drap'); return; }
  for (let i = 0; i < v.n; i++) {
    const t = v.typer[Math.floor(rnd(s, 'humor', p) * v.typer.length)], d = v.delar[Math.floor(rnd(s, 'humor', p) * v.delar.length)];
    const dod = skada(s, q, d, t, v.g[0] + rnd(s, 'humor', p) * (v.g[1] - v.g[0]), 'drap', `när ${p.name} slog hen`, false, undefined, undefined, v.vapen ? vapenKrok.hud(v.vapen) : 1);
    if (dod) { count(s, 'drap'); die(s, q, dod); return; }
  }
  tanke(q, 'slogMig', s.now, { namn: p.name, v: -v.tanke, tid: v.dygn * DAY });
  if (isParent(p, q) && ageOf(q, s.now) < ALDER.vuxen) {
    count(s, 'utb_barn'); livet(s, p, 'slogBarn');
    upplev(s, q, q.upp?.some(u => u.k === 'slagen') ? 'slagenIgen' : 'slagen', p.name);
  }
}

// när utbrottet börjar: loggen, statistiken och den som får ta emot det
export function utbrottBorjar(s: State, p: Person, k: Utbrott, mal?: Person, ting?: Ting, stn?: Station) {
  utbrottStart(s, p, k);
  if (mal) utbrottMot(s, p, k, mal);
  else if (stn) log(s, `I vredesmod slår ${p.name} sönder ${(stationDef(stn.k)?.namn ?? stn.k).toLowerCase()}.`, 'rel', [p.id]);
  else log(s, `${p.name} mår dåligt och ${UTB[k].text}${ting ? (ting.agare === p.id ? (SAKER[ting.k]?.ett ? ' sitt eget ' : ' sin egen ') : ' byns ') + (SAKER[ting.k]?.namn ?? ting.k).toLowerCase() : ''}.`, 'rel', [p.id]);
}
// utbrottet börjar i p: statistiken, utbrotten nyss och ibland ett falskt larm
export function utbrottStart(s: State, p: Person, k: Utbrott) {
  const rad = UTB[k];
  count(s, 'utbrott'); count(s, 'utb_' + k);
  p.utb = (p.utb ?? 0) + 1;
  if (!rad.barn && rad.grad >= 2 && rnd(s, 'humor', p) < LARM.falskt) larma(s, 'fara', 1 + Math.floor(rnd(s, 'humor', p) * 5), [p], true); // ett falskt larm (steg 3.7.11)
}
// den arge är framme hos den hen går på (START i steg.ts, för utbrottens handlingar med foljer i ACTS, steg 16.3.186): slaget
// landar bara om den andra lever, står inom HUMOR.naAvst och går att gå fram till (kanGaFram, som när målet valdes); annars
// har hen kommit undan, och utbrottet slutar utan slag. Ger tiden utbrottet tar från framkomsten
export function utbrottFramme(s: State, p: Person, tk: Task) {
  const tid = tk.arbTid ?? 0, q = tk.ref === undefined ? undefined : s.people.find(x => x.id === tk.ref), k = tk.tool as Utbrott;
  tk.arbTid = undefined;
  if (!q || !alive(q) || !(k in UTBROTT) || Math.hypot(q.x - p.x, q.y - p.y) > HUMOR.naAvst || !kanGaFram(s, p)(q)) { count(s, 'utb_undan'); return 0; }
  utbrottMot(s, p, k, q);
  return tid;
}
// lättnaden (steg 16.3.479): tanken "Fick ur mig det" bär den, med styrkan HUMOR.lattnad gånger den del av ilskan som är tömd
export function lattnadNu(p: Person, now: number) {
  const t = p.thoughts.find(q => q.k === 'fickUr' && q.until > now);
  return t ? clamp(t.v / HUMOR.lattnad, 0, 1) : 0;
}
// utbrottet k tömmer ilskan. En lindrigare lättnad ersätter aldrig en större som varar än (samma tanke, think i folk.ts)
function lattnad(s: State, p: Person, k: Utbrott) {
  const [del, dygn] = UTB[k].latt;
  if (del >= lattnadNu(p, s.now)) tanke(p, 'fickUr', s.now, { v: HUMOR.lattnad * del, tid: dygn * DAY });
}
// utbrottet går ut över mal: loggen, det som händer den andra (elakheten, skvallret, slaget) och skulden
function utbrottMot(s: State, p: Person, k: Utbrott, mal: Person) {
  const rad = UTB[k];
  const van = k === 'slut' && p.partner !== mal.id;
  const op0 = getRel(s, p, mal).op; // relationen innan, till skulden
  log(s, rad.grad >= 4 ? `I vredesmod ${rad.text.split(' ')[0]} ${p.name}${rad.text.includes(' ') ? ' ' + rad.text.split(' ').slice(1).join(' ') : ''} ${mal.name}.` : `${p.name} mår dåligt och ${van ? 'bryter vänskapen med' : rad.text} ${mal.name}.`, 'rel', [p.id, mal.id]); // ett svårt dåd står för sig, utan "mår dåligt" (steg 12.1.121)
  if (van) { personHand(s, p, 'relation', `Bröt vänskapen med ${mal.name}.`, 'ont'); personHand(s, mal, 'relation', `${p.name} bröt vänskapen.`, 'ont'); } // steg 9.2.107
  if (k === 'elak') {
    tanke(mal, 'elakMot', s.now, { namn: p.name, v: -HUMOR.elakHumor, tid: HUMOR.elakTim * HOUR });
    { const r = getRel(s, p, mal); r.op = clamp(r.op - HUMOR.elakOp, -100, 100); }
    handelse(s, p, 'elak', mal);
  } else if (k === 'skitsnack') {
    skitsnack(s, p, mal);
  } else if (k === 'puttas') {
    tanke(mal, 'puttade', s.now, { namn: p.name, v: -HUMOR.puttHumor, tid: HUMOR.puttTim * HOUR });
    { const r = getRel(s, p, mal); r.op = clamp(r.op - HUMOR.puttOp, -100, 100); }
  } else if (k === 'slut') {
    const r = getRel(s, p, mal);
    if (!van) skiljas(s, p, mal, r);
    else { r.op = clamp(r.op - HUMOR.brytOp, -100, 100); tanke(mal, 'brotVanskap', s.now, { namn: p.name, v: -HUMOR.brytTanke, tid: HUMOR.brytDygn * DAY }); }
  } else if (rad.vald) slar(s, p, mal, k, rad.vald);
  if (rad.skuld) angra(s, p, mal, rad.skuld, van ? 'bröt vänskapen med' : rad.angrar ?? rad.text, op0); // efter det, så att skammen räknar dem som såg
  lattnad(s, p, k); // slaget eller orden har landat: ilskan är tömd, också om något avbryter det som är kvar av utbrottet
}

// symbolen för utbrottets grad (steg 3.10.13): utbrottet är uppgiftens task.tool (val.ts)
export const utbIkon = (t: Task) => t.tool && t.tool in UTBROTT ? 'utb' + UTB[t.tool as Utbrott].grad : undefined;

// när utbrottet är över (steg.ts): saken är sönder, och ilskan är tömd en tid, om utbrottet blev av. Går det ut över någon (mal
// på raden) kom lättnaden redan när det landade (utbrottMot), och kom den andra undan blir det ingen; är saken borta när hen är
// klar blir det ingen heller
export function utbrottKlar(s: State, p: Person, t: Task) {
  const rad = t.tool && t.tool in UTBROTT ? UTB[t.tool as Utbrott] : undefined;
  let blevAv = !rad?.mal;
  if (t.act === 'supa') supa(s, p); // supandet (steg 9.6.15)
  if (t.tool === 'rasera' && t.ref !== undefined) { // stationen eller möbeln rivs, med hälften av materialet kvar (steg 16.1.179)
    const x = stationerOf(s).find(q => q.id === t.ref);
    blevAv = !!x;
    if (x) { rivStation(s, x, `${p.name} slog sönder ${(stationDef(x.k)?.namn ?? x.k).toLowerCase()}.`); count(s, 'utb_sonder_' + x.k); }
  } else if (t.act === 'krossa' && t.ref !== undefined) {
    const x = tingOf(s).find(q => q.id === t.ref && q.hos === undefined && q.bar === undefined && q.lass === undefined);
    blevAv = !!x;
    if (x) { s.ting = tingOf(s).filter(q => q !== x); count(s, 'utb_sonder_' + x.k); }
  }
  if (rad && blevAv) lattnad(s, p, t.tool as Utbrott);
}

// att flytta ut (steg 3.2.3) händer direkt, inte som en handling: bara den som inte har en partner i byn, och bara om minst
// HUMOR.flyttaVuxna andra vuxna blir kvar. Barnen som inte har den andra föräldern i byn följer med
export function flyttaUt(s: State, p: Person) {
  const folk = living(s), now = s.now;
  if (folk.some(q => q.id === p.partner) || folk.filter(q => q !== p && ageOf(q, now) >= ALDER.vuxen).length < HUMOR.flyttaVuxna) return false;
  const barn = folk.filter(c => isParent(p, c) && ageOf(c, now) < ALDER.vuxen && !folk.some(o => o !== p && isParent(o, c)));
  sattFlyttSkal(s, p); // innan utbrottet, vars tankar är följden (B.42)
  utbrottBorjar(s, p, 'flytta');
  const mat = foodOf(s), bar = leave(s, p, ...barn);
  flyttRad(s, [p, ...barn], 1, 'utan att stå ut längre', { logg: false });
  count(s, 'utvandrade', 1 + barn.length);
  radKrok.utflytt(s, 1 + barn.length, { mat: mat - foodOf(s), med: [p, ...barn], bar }); // de går till en by i världen med det de bär, som emigrate (steg 15.1.192)
  return true;
}

// risken för ett utbrott den här timmen (på dagen): större ju sämre p mår och ju fler utbrott nyss, och lägre i samma
// mån som ilskan är tömd (lättnaden, steg 16.3.479). Ett barn brister mer sällan
// med en förälder nära och efter lek
export function utbrottChans(s: State, p: Person, m = moodOf(p, s.now)) {
  if (m >= HUMOR.grans) return 0;
  const f = (HUMOR.grans - m) / HUMOR.grans;
  let risk = HUMOR.risk * f * (1 + HUMOR.eskal * (p.utb ?? 0)) + HUMOR.bottenRisk * f ** 4; // nära botten blir det nästan säkert ett utbrott (steg 16.1.179)
  risk *= 1 - lattnadNu(p, s.now);
  if (ageOf(p, s.now) < ALDER.vuxen) {
    if (amountOf(s, 'leksak') > 0) risk *= HUMOR.leksakRisk; // ett barn med en leksak får färre utbrott (steg 7.5.4)
    if (living(s).some(q => isParent(q, p) && Math.hypot(q.x - p.x, q.y - p.y) < HUMOR.foraldNara)) risk *= HUMOR.foraldRisk;
    if (p.lekt !== undefined && s.now - p.lekt < HUMOR.lekTim * HOUR) risk *= HUMOR.lekRisk;
  }
  return risk;
}

// en gång i timmen (stepHumor): utbrotten nyss klingar av, och den som mår mycket dåligt kan brista ut (barnen bara i sina slag). Graden beror på
// hur dåligt hen mår, utbrotten nyss, empatin och slumpen; slaget slumpas bland dem med den graden. dt: sekunderna sedan sist,
// och utbrottet är en chans per timme (steg 12.1.107)
export function utbrottRisk(s: State, p: Person, ljust: boolean, dt = 3600) {
  if (p.utb) { p.utb *= Math.exp(-(dt / 3600) * HOUR / (HUMOR.utbDygn * DAY)); if (p.utb < 0.01) p.utb = undefined; }
  const a = ageOf(p, s.now), barn = a < ALDER.vuxen;
  if (p.task?.act === 'leka' && p.task.phase === 'do') p.lekt = s.now; // barnen: leken (steg 3.2.4)
  if (p.ubr && s.now - p.ubr.t > HUMOR.vantar * HOUR) p.ubr = undefined; // det som väntat för länge blir inget, också på natten
  if (!ljust || p.ubr || a < ALDER.smabarn || (p.task && utbIkon(p.task))) return; // den som har ett utbrott just nu får inget till under tiden (steg 16.3.479)
  const m = moodOf(p, s.now);
  if (m >= HUMOR.grans) return;
  const djup = (HUMOR.grans - m) / HUMOR.grans, utb = p.utb ?? 0;
  if (!chansPer(s, utbrottChans(s, p, m), 3600, dt, 'humor', p)) return;
  const allv = djup + HUMOR.bottenAllv * djup ** 4 + HUMOR.allvUtb * utb + HUMOR.allvEmp * (10 - stat(p, 'empati', s.now)) / 10 + HUMOR.allvSlump * gauss(s, 'humor', p) + HUMOR.allvAgg * franMitt(p, 'aggression', s.now);
  let grad = allv >= HUMOR.grad5 ? 5 : allv >= HUMOR.grad4 ? 4 : allv >= HUMOR.grad3 ? 3 : allv >= HUMOR.grad2 ? 2 : 1;
  if (barn) grad = Math.min(grad, 2);
  const av = (barn ? BARNENS : VUXNAS).filter(k => UTB[k].grad === grad && (k !== 'supa' || kanSupa(s))); // man super bara när byn har något att dricka (steg 9.6.15)
  const ag = Math.max(HUMOR.aggMin, 1 + HUMOR.aggVal * franMitt(p, 'aggression', s.now)) * (1 + RUS.slag * rusAv(p)); // den aggressiva slår hellre (steg 3.7.6), och den berusade (steg 9.6.15)
  const w = av.map(k => UTB[k].hard ? ag : 1);
  let u = rnd(s, 'humor', p) * w.reduce((a, b) => a + b, 0), k = av[av.length - 1];
  for (let i = 0; i < av.length; i++) { u -= w[i]; if (u < 0) { k = av[i]; break; } }
  if (k === 'flytta') { if (flyttaUt(s, p)) return; k = 'fly'; }
  p.ubr = { k, t: s.now };
}


// ---------- humöret ----------
// snitthumöret i byn; `tom` är värdet när ingen lever
export function avgMood(s: State, tom: number) { const l = living(s); return l.length ? l.reduce((a, p) => a + moodOf(p, s.now), 0) / l.length : tom; }
// humöret och, om ut finns med, delarna det består av (personrutan visar dem). Samma räkning i båda fallen
// ut: raderna, med när de försvinner (till) för tankarna och mörkret (steg 9.2.32)
export function moodOf(p: Person, now: number, ut?: { namn: string; v: number; till?: number }[]) {
  let m = HUMOR.bas;
  const del = (namn: string, v: number, till?: number) => { m += v; ut?.push(till === undefined ? { namn, v } : { namn, v, till }); };
  if (p.hunger < HUMOR.hungerLag) del('Hungrig', -HUMOR.hungerMinus); else if (p.hunger > HUMOR.hungerHog) del('Mätt', HUMOR.hungerPlus);
  if (p.rest < HUMOR.viloLag) del('Trött', -HUMOR.viloMinus);
  if (p.social < HUMOR.socialLag) del('Ensam', -HUMOR.socialMinus); else if (p.social > HUMOR.socialHog) del('Umgåtts mycket', HUMOR.socialPlus);
  if (halsa(p) < HUMOR.halsaLag) del('Mår dåligt', -HUMOR.halsaMinus);
  if (p.morkT !== undefined && now - p.morkT <= HUMOR.morkTim * HOUR) del('Mörkt', -HUMOR.morkMinus, p.morkT + HUMOR.morkTim * HOUR);
  if (p.forv) {
    const r = forvRikare(p.forv), v = forvVan(p.forv.f);
    if (Math.abs(r) >= HUMOR.visa) del(r > 0 ? 'Rikare än förut' : 'Fattigare än förut', r);
    if (Math.abs(v) >= HUMOR.visa) del(v < 0 ? 'Van vid mer' : 'Van vid lite', v);
  }
  // tankarna i en grupp (tankeGrupp) räknas från den starkaste, med vikten samma upphöjt till platsen; glada och ledsna var för sig (steg 16.1.176)
  const grupper = new Map<string, { text: string; v: number; until: number }[]>();
  for (const t of p.thoughts) if (t.until > now) { const g = `${tankeGrupp(t)}|${t.v >= 0 ? '+' : '-'}`; let l = grupper.get(g); if (!l) grupper.set(g, l = []); l.push(t); }
  for (const l of grupper.values()) { l.sort((a, b) => Math.abs(b.v) - Math.abs(a.v)); l.forEach((t, i) => del(t.text, t.v * HUMOR.samma ** i, t.until)); }
  for (const a of p.angr ?? []) del(angerText(p, a), -a.v); // skulden (steg 10.8.1)
  // summan är ett råhumör: under mjuk närmar sig humöret 0 mjukt, så att det krävs mycket som är fel samtidigt för att hamna där (steg 16.1.177)
  return m >= HUMOR.mjuk ? Math.min(m, 1) : HUMOR.mjuk * Math.exp((m - HUMOR.mjuk) / HUMOR.mjuk);
}

// ---------- förväntningarna (steg 3.2.1) ----------
const forvRikare = (f: { f: number; w: number }) => clamp(HUMOR.rikare * Math.log((f.w + HUMOR.forvC) / (f.f + HUMOR.forvC)), -HUMOR.rikareMax, HUMOR.rikareMax);
const forvVan = (f: number) => clamp(-HUMOR.van * Math.log((f + HUMOR.forvC) / (HUMOR.normal + HUMOR.forvC)), -HUMOR.vanMax, HUMOR.vanMax);

// en gång i timmen (steg.ts): utbrotten (utbrottRisk) och var och ens rikedom (w) och förväntan (f). Ett barn räknar med föräldrarnas rikedom
// (den rikaste av dem som lever), eftersom det lever på deras. Den som är ny börjar med förväntan lika med rikedomen
export function stepHumor(s: State, dt = 3600) {
  const folk = living(s);
  if (!folk.length) return;
  const { egen, byn } = formogenheter(s), del = byn / folk.length;
  const vuxen = (p: Person) => (egen.get(p.id) ?? 0) + del;
  const ids = new Set(folk.map(p => p.id));
  const k = 1 - Math.exp(-(dt / 3600) * HOUR / (HUMOR.forvDygn * DAY)), ljust = isLight(s.now);
  for (const p of folk) {
    let w = vuxen(p);
    if (ageOf(p, s.now) < ALDER.vuxen) {
      const f = [p.mother, p.father].filter(id => id !== undefined && ids.has(id)).map(id => vuxen(folk.find(q => q.id === id)!));
      if (f.length) w = Math.max(...f);
    }
    if (!p.forv) p.forv = { f: w, w };
    else { p.forv.w = w; p.forv.f += (w - p.forv.f) * k; }
    angerTim(s, p);
    utbrottRisk(s, p, ljust, dt);
  }
}

satHumor(moodOf); // personens händelser minns humöret (steg 9.2.108)
import { RUS, kanSupa, rusAv, supa } from './rus';
import { angerText, angerTim, angra } from './skuld';
import { tanke, tankeGrupp } from './tankar';
import { radKrok } from './radtal';
