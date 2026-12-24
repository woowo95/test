import { LAG, efterlevs, lagGaller } from './lagar';
import { personHand } from './personlogg';

import { HOUR, fragMinne } from './typer';
import { ALDER, ageOf, count, living, log } from './folk';
import { clamp, rnd } from './slump';
import { type Act, DAY, Person, Seder, State } from './typer';
import { balans } from './balans';
import { ACTS, ACT_LIST, harYrke } from './handlingar';
import { sedOppen } from './styre';
import { vikter } from './rost';
import { andlighet } from './religion';
import { UpplevelseTyp, uppKvar, upplevelseSed } from './uppvaxt';
import { INTRYCK, intryckStyrka } from './rykten';
import { byId } from './folk';
import { notis } from './notiser';
import { kronikaBer, personFalt } from './berattelser';
import { ganger, stor } from './ord';
import { DJURARTER } from './redskap';
import { kampeSort } from './kampar';
import { viktOf } from './saker';

// ---------- balanstal (regel 8) ----------
// Sederna (arbete, gemenskap, barn, nyfikenhet, försiktighet, rang, från -1 till 1) rör sig långsamt mot det invånarna drar åt:
// var och en efter sin personlighet och de upplevelser hen minns (steg 4.5.4.9). Åldrarna för rösten i sederna och för yrkestaggarna står i ALDER (folk.ts)
export const SED = balans('seder', {
  fortInt: 0.5, fortBarn: 0.15, fortBarnlos: 0.05, // Förtjänst: intelligensen drar åt Förtjänst, barn åt Härkomst och barnlöshet åt Förtjänst
  krigAggr: 0.7, krigMod: 0.3, krigEmp: 0.5, // Krig: aggressionen och modet drar åt Krig, empatin åt Fred
  naturFlit: 0.5, naturEmp: 0.5, // Bruka: fliten drar åt Bruka, empatin åt Värna
  rusFlit: 0.5, rusNyfiken: 0.5, // Droger och rus (steg 15.6.5): fliten drar åt Sträng, nyfikenheten åt Fri
  pratDra: 0.5, pratEmp: 0.5, // Pratsamhet: nyfikenheten och karisman drar åt Pratsamhet, empatin åt Förtegenhet
  varnaFran: -0.2, varnaTanke: 0.05, // den som drar mer åt Värna än så här blir ledsen av ett fällt träd, så här mycket per steg
  varnaDjur: 0.08, varnaHalv: 20, // ... och av ett dödat djur högst så här mycket per steg: hälften när djuret väger varnaHalv kg, mindre ju lättare det är (steg 16.3.322)
  varnaAldrig: -1, // den som drar så här långt åt Värna fäller aldrig träd, och den som inte drar åt Värna gör det som förut (steg 16.3.323)
  mitt: 10, // en vanlig människas egenskap (egenskaper går från 1 till 20) ...
  spann: 6, // ... och så mycket över eller under är ett helt steg åt ena hållet
  // åt vilket håll personen drar sederna, efter sin personlighet
  barnEmpati: 0.8, // barn: empatin gånger så här mycket ...
  barnForalder: 0.1, // ... och så mycket mer för den som själv är förälder
  forsMod: 0.7, // försiktighet: modet (omvänt) gånger så här mycket ...
  forsInt: 0.3, // ... och intelligensen gånger så här mycket
  rangDra: 0.5, // rangordning: modet minus empatin gånger så här mycket
  // inflytandet: hur mycket varje persons röst väger (efter ålder, ALDER), gånger 0,5 + karisma / rostKarisma
  rostUng: 0.5, // under ALDER.fullvuxen
  rostAldre: 1.5, // över ALDER.aldre
  rostBas: 0.5,
  rostKarisma: 20,
  minneSteg: 0.1, minneMax: 0.5, // minnet av en död drar så här mycket per steg i INTRYCK:s sedkolumn gånger minnets styrka, och alla minnen tillsammans högst minneMax per sed (steg 10.4.9)
  // följderna minns (steg 15.1.123): varje följd drar personen upplevelsens sedkolumn gånger uppSteg, det bleknar med en
  // tidskonstant på foljdDygn dygn, och tillsammans högst foljdMax åt varje håll
  foljdDygn: 15, foljdMax: 0.8,
  uppSteg: 0.1, // en upplevelse drar personens hållning så här mycket per steg i sedkolumnen (UPPLEVELSER i uppvaxt.ts, steg 4.5.4.9), och den som vuxen varit med om mindre ju mer den bleknat (uppKvar, steg 16.3.527)
  snittVikt: 1.1, // målet för en sed är byns snitt gånger så här mycket, från -1 till 1
  rorDygn: 6, // sederna rör sig mot målet med en tidskonstant på så här många dygn: byns minne, så att seden inte bara speglar vilka som bor där just nu
  // byns sed i var och en (steg 13.9.2): det man tagit av byns sed drar med så här stor vikt, och tas med en tidskonstant
  // på arvBarn dygn under uppväxten (yngre än ALDER.vuxen) och arvVuxen dygn som vuxen
  arvVikt: 0.35, arvBarn: 3, arvVuxen: 40,
  // avvikaren (steg 13.9.4, 15.1.122): den som skiljer sig minst avvikFran från byns sed och har minst avvikKarisma i karisma talar
  // för sin sida i samtalen; den som tycker om hen (minst avvikGillar) drar avvikSteg mer åt samma håll, högst avvikMax, och det bleknar
  // med en tidskonstant på avvikDygn dygn, som ett rykte
  avvikFran: 0.8, avvikKarisma: 14, avvikGillar: 20, avvikSteg: 0.04, avvikMax: 0.5, avvikDygn: 6,
  // avvikaren i krönikan (steg 15.2.4, 16.1.64): den som talat för sin sida minst avvikRadN gånger får en rad i krönikan när byns
  // sed rört sig minst avvikRad åt hens håll sedan hen började och gått över till hens sida, om den inte redan var där. avvikRad
  // ligger under det hen kan flytta byn innan hen slutar tala (skillnaden avvikFran)
  avvikRadN: 10, avvikRad: 0.2,
  // pliktkänslan (0 till 1): bas + (flit - mitt) * pliktFlit + (empati - mitt) * pliktEmpati + arbetsseden * pliktSed
  pliktBas: 0.6,
  pliktFlit: 0.035,
  pliktEmpati: 0.015,
  pliktSed: 0.08,
  pliktMin: 0.05,
  pliktMax: 0.98,
  vanaDygn: 4, // vanorna bleknar med en tidskonstant på så här många dygn (tiden räknas mot yrkestaggar)
  // yrkestaggar (bara namn, påverkar inte vad man gör): den som har en tagg behåller den lättare
  taggMinTim: 6, // minst så här många timmar av vanor för att få en tagg
  taggBehallMin: 0.8, // den som har taggen klarar så här stor del av taggens minsta andel ...
  taggKvot: 1.5, // ... och måste göra så här många gånger mer än snittet, annars taggKvotBehall
  taggKvotBehall: 1.2,
  taggMangaNy: 0.3, // ju fler som har samma tagg, desto svårare: 1 + taggMangaNy för varje annan (taggMangaBehall för den som har den)
  taggMangaBehall: 0.12,
  taggPoangBehall: 1.3, // den som har taggen får så här många gånger högre poäng
});

// ---------- seder ----------
const dev = (v: number) => (v - SED.mitt) / SED.spann;
// vågen (fliken Seder, steg 5.3.3.3): varje femtedel från mitten är en vikt i skålen på den sidan. vagSida är sidan vågen lutar
// åt, 0 i jämvikt (mindre än en vikt), för en sed från -1 till 1 och en av trons skalor räknad från mitten (steg 15.2.7)
export const SED_VIKTER = 5;
export const vagSida = (v: number): -1 | 0 | 1 => Math.round(Math.abs(v) * SED_VIKTER) < 1 ? 0 : v < 0 ? -1 : 1;
// En sed per rad: namnen åt båda hållen och vad den gör (fliken Seder), och åt vilket håll en person drar seden efter
// sin personlighet (q = egenskaperna). Alla börjar på 0. Ordningen sparas, så nya seder läggs sist
// foralder: det som läggs till för den som har barn och för den som inte har det, i de seder där föräldraskapet räknas.
// andlighet: personens andlighet drar seden i stället för personligheten (steg 8.6.1). Fliken Seder läser båda (steg 16.3.529)
// foljder (steg 13.9.3, 15.1.159, 16.3.318): upplevelserna (nycklar i UPPLEVELSER i uppvaxt.ts) som drar seden när de händer, minst en åt varje håll. Hur mycket och åt vilket håll
// står i upplevelsens sedkolumn; ingen dragning räknas ur hur långt ut byn är
interface SedDef { pos: string; neg: string; effect: string; dra: (q: Person['pot']) => number; foralder?: { med: number; utan: number }; andlighet?: true; foljder?: string[] }
const DEF = {
  arbete: { foljder: ['overflod', 'svalt'], pos: 'Plikt', neg: 'Vila', effect: 'Pliktkänsla: hur mycket man arbetar för byn och hur mycket man vilar.', dra: q => dev(q.flit) },
  gemenskap: { foljder: ['frosIhjal', 'bestulen'], pos: 'Sammanhållning', neg: 'Självförsörjning', effect: 'Hur mycket man bryr sig om att andra fryser och hjälper dem med elden, och hur stor del av det man skaffar som går till byn.', dra: q => dev(q.empati) },
  barn: { foljder: ['barnDod', 'barnSvalt'], pos: 'Många barn', neg: 'Få barn', effect: 'Hur gärna par skaffar barn, och om barnen får leka eller måste hjälpa till.', dra: q => dev(q.empati) * SED.barnEmpati, foralder: { med: SED.barnForalder, utan: 0 } },
  nyfikenhet: { foljder: ['grannRedskap', 'svamp'], pos: 'Förnyelse', neg: 'Tradition', effect: 'Hur snabbt invånarna lär sig nya färdigheter.', dra: q => dev((q.nyfikenhet + q.intelligens) / 2) },
  forsiktighet: { foljder: ['ruttnade', 'svalt'], pos: 'Förutseende', neg: 'Dagens behov', effect: 'Hur stora förråd byn vill ha innan man slappnar av.', dra: q => -dev(q.mod) * SED.forsMod + dev(q.intelligens) * SED.forsInt },
  // den första vågskålen (steg 3.5.1): låst (står på 0) tills byn fått sin första ledare (sedOppen i styre.ts)
  fortjanst: { foljder: ['ovardigArvinge', 'forbiSlakten'], pos: 'Härkomst', neg: 'Förtjänst', effect: 'Den duglige eller släkten: Härkomst flyttar vikt till släkternas äldste och ger arv när ledaren byts.', dra: q => -dev(q.intelligens) * SED.fortInt, foralder: { med: SED.fortBarn, utan: -SED.fortBarnlos } },
  fejd: { foljder: ['skadadSlagsmal', 'bestulenMild'], pos: 'Fejd', neg: 'Förlikning', effect: 'Om konflikter löses med ord eller med styrka: Fejd flyttar vikt till krigarna, och ledaren kan störtas i strid.', dra: q => dev(q.aggression) - dev(q.empati) },
  krig: { foljder: ['stupade', 'banerTaget'], pos: 'Krig', neg: 'Fred', effect: 'Om byn går i strid eller söker fred: Krig gör fler villiga att slåss.', dra: q => dev(q.aggression) * SED.krigAggr + dev(q.mod) * SED.krigMod - dev(q.empati) * SED.krigEmp }, // steg 8.4.11
  natur: { foljder: ['skogenSlut', 'svaltVidSkog'], pos: 'Bruka', neg: 'Värna', effect: 'Om naturen är till för att brukas: fällda träd och dödade djur ger sämre humör för dem som drar åt Värna.', dra: q => dev(q.flit) * SED.naturFlit - dev(q.empati) * SED.naturEmp }, // steg 8.4.13
  andlig: { foljder: ['bonHjalpte', 'bonInte'], pos: 'Andlig', neg: 'Världslig', effect: 'Om makten kommer från folket eller från gudarna: Andlig flyttar vikt till prästerna, och kyrkan välsignar eller fördömer ledaren.', dra: () => 0, andlighet: true }, // steg 8.6.1: andligheten räknas i laggning
  rang: { foljder: ['bestulen', 'fangelse'], pos: 'Envälde', neg: 'Folkstyre', effect: 'Hur mycket ledaren bestämmer: ledarens vikt i sederna och påbuden, och hur hårt ledaren straffar.', dra: q => (dev(q.mod) - dev(q.empati)) * SED.rangDra },
  // steg 10.8.6: låst tills byn berättat RYKTE.pratOppna dåliga rykten (rykten.ts). Den nyfikna och karismatiska drar åt Pratsamhet, den empatiska åt Förtegenhet
  prat: { foljder: ['lognOmMig', 'fester'], pos: 'Pratsamhet', neg: 'Förtegenhet', effect: 'Hur fritt man talar om andra: i en pratsam by berättas rykten oftare och skvallret väger mindre, i en förtegen by tvärtom.', dra: q => (dev(q.nyfikenhet) + dev(q.karisma)) * SED.pratDra - dev(q.empati) * SED.pratEmp },
  // Droger och rus (steg 15.6.5, syner.ts): låst tills byn tagit sitt första rusmedel (giftsvamp eller bolmört). Den som sett någon
  // bli beroende drar åt Sträng, och synerna drar åt Fri
  rus: { foljder: ['sagBeroende', 'syn'], pos: 'Sträng', neg: 'Fri', effect: 'Hur byn ser på ruset: i en fri by tar man giftsvamp och bolmört på kvällen och vid festen, i en sträng by mindre, och där läggs en lag eller ett påbud fram mot dem.', dra: q => dev(q.flit) * SED.rusFlit - dev(q.nyfikenhet) * SED.rusNyfiken },
} satisfies Record<string, SedDef>;
export type Sed = keyof typeof DEF;
export const SEDER: Record<Sed, SedDef> = DEF;
export const SED_LIST = Object.keys(DEF) as Sed[];
const nollor = () => Object.fromEntries(SED_LIST.map(k => [k, 0])) as Record<Sed, number>;

export function newSeder(): Seder {
  return { v: nollor() };
}
// inflytande över sederna: vuxna och äldre väger mest, karismatiska hörs mer
export function influence(s: State, p: Person) {
  const a = ageOf(p, s.now);
  return (a < ALDER.vuxen ? 0 : a < ALDER.fullvuxen ? SED.rostUng : a > ALDER.aldre ? SED.rostAldre : 1) * (SED.rostBas + p.pot.karisma / SED.rostKarisma);
}
// åt vilket håll personen drar varje sed: personligheten plus de upplevelser hen minns (steg 4.5.4.9). Byns mål och personens
// övertygelser i personrutan
// de som har barn (levande eller döda), en gång i timmen: drar frågas för varje person varje timme och vid varje fällt träd
const foraldrarCache = fragMinne<{ key: string; ids: Set<number> }>();
function foraldrar(s: State) {
  const key = `${Math.floor(s.now / HOUR)}:${s.people.length}`, c = foraldrarCache.get(s);
  if (c?.key === key) return c.ids;
  const ids = new Set<number>();
  for (const q of s.people) { if (q.mother !== undefined) ids.add(q.mother); if (q.father !== undefined) ids.add(q.father); }
  foraldrarCache.set(s, { key, ids });
  return ids;
}
// hur p lutar mot Sammanhållning (-1 till 1): budgeten, lönen och skatten läser den
export const lutning = (s: State, p: Person) => clamp(drarSed(s, p, 'gemenskap'), -1, 1);
// x avrundat till närmaste fjärdedel, mellan 0 och 1
export const fjardedel = (x: number) => clamp(Math.round(x * 4) / 4, 0, 1);
// byns sed som personen tagit till sig (steg 13.9.2): den tredje delen av det personen drar, bredvid personligheten och upplevelserna
const arv = (p: Person, k: Sed) => (p.sedArv?.[k] ?? 0) * SED.arvVikt;
// det en avvikare fått personen att dra åt (steg 13.9.4), bleknat sedan det sist ändrades
const talat = (s: State, p: Person, k: Sed) => { const t = p.sedTal; const v = t?.v[k]; return v ? v * Math.exp(-(s.now - t!.t) / (SED.avvikDygn * DAY)) : 0; };
// i ett samtal talar a emot byn i den sed där hen skiljer sig mest från byns sed, om skillnaden är stor och hen har karisma,
// och b som tycker om a drar lite åt a:s håll en tid (steg 13.9.4, 15.1.122). Så kan en enda människa vända en by
export function talaForSed(s: State, a: Person, b: Person, op: number) {
  if (op < SED.avvikGillar || a.pot.karisma < SED.avvikKarisma) return;
  const d = drar(s, a), av = (x: Sed) => clamp(d[x], -1, 1) - (s.seder.v[x] ?? 0);
  let k: Sed | undefined, ak = 0;
  for (const x of SED_LIST) { if (!sedOppen(s, x)) continue; const v = av(x); if (Math.abs(v) >= SED.avvikFran && Math.abs(v) > Math.abs(ak)) { k = x; ak = v; } }
  if (!k) return;
  const t = b.sedTal ??= { v: {}, t: s.now }, f = Math.exp(-(s.now - t.t) / (SED.avvikDygn * DAY));
  for (const x in t.v) t.v[x as Sed]! *= f;
  t.t = s.now;
  t.v[k] = clamp((t.v[k] ?? 0) + Math.sign(ak) * SED.avvikSteg, -SED.avvikMax, SED.avvikMax);
  count(s, 'sedTalad');
  // a minns vad hen talar för (steg 15.2.4): samma sed åt samma håll räknas upp, en annan börjar om
  const hall = ak > 0 ? 1 : -1;
  const m = a.avvik ??= {}, e = m[k];
  if (e?.d === hall) e.n++;
  else m[k] = { d: hall, n: 1, v0: s.seder.v[k] ?? 0 };
}
// byns sed har gått över till den sida avvikaren drog den åt (steg 15.2.4, 16.1.64): en rad i krönikan, en gång per avvikare och sed
function avvikarRad(s: State) {
  for (const p of living(s)) for (const k in p.avvik ?? {}) {
    const a = p.avvik![k as Sed]!, v = s.seder.v[k as Sed] ?? 0;
    if (a.rad || a.n < SED.avvikRadN || a.v0 * a.d > 0 || v * a.d <= 0 || (v - a.v0) * a.d < SED.avvikRad) continue;
    a.rad = 1;
    const sed = SEDER[k as Sed][a.d > 0 ? 'pos' : 'neg'];
    kronikaBer(s, 'k_avvikare', p.id, { ...personFalt(p), sed, sedLiten: sed.toLowerCase(), ggr: ganger(a.n) });
    count(s, 'avvikarRad');
  }
}
export function drar(s: State, p: Person) {
  const barn = foraldrar(s).has(p.id), d = nollor();
  // läggningen (personligheten, det man tagit av byns sed och av avvikarna) har en gräns per person, och det man varit med
  // om ligger utanför den (steg 15.1.121)
  for (const k of SED_LIST) d[k] = laggning(s, p, k, barn);
  for (const u of p.upp ?? []) {
    const e = upplevelseSed(u.k), drag = SED.uppSteg * uppKvar(u);
    if (e) for (const k in e) d[k as Sed] += e[k as Sed]! * drag;
  }
  for (const m of minnen(s, p).values()) for (const k in m.d) d[k as Sed] += m.d[k as Sed]!;
  if (p.foljd) for (const k in p.foljd.v) d[k as Sed] += foljdNu(s, p, k as Sed);
  return d;
}
// en enda seds dragning, samma tal som drar(s, p)[k] med samma tillägg i samma ordning (steg 12.1.104): för den som bara läser en sed
export function drarSed(s: State, p: Person, k: Sed) {
  let v = laggning(s, p, k, foraldrar(s).has(p.id));
  for (const u of p.upp ?? []) { const e = upplevelseSed(u.k)?.[k]; if (e !== undefined) v += e * (SED.uppSteg * uppKvar(u)); }
  for (const m of minnen(s, p).values()) { const x = m.d[k]; if (x !== undefined) v += x; }
  return v + foljdNu(s, p, k);
}
// det följderna drar personen i sed k, bleknat sedan det sist ändrades (steg 15.1.123)
export const foljdNu = (s: State, p: Person, k: Sed) => { const f = p.foljd, v = f?.v[k]; return v ? v * Math.exp(-(s.now - f!.t) / (SED.foljdDygn * DAY)) : 0; };
// upplevelserna som är följder för någon sed (foljder i SEDER)
let FOLJDER: Set<string> | undefined;
export const arFoljd = (k: string) => (FOLJDER ??= new Set(SED_LIST.flatMap(x => SEDER[x].foljder ?? []))).has(k);
// p var med om följden k (steg 15.1.123): med chansen fastnar den, en gång per händelse och utan spärren för samma
// upplevelse, och drar personen upplevelsens sedkolumn gånger uppSteg. Det gamla bleknar först
export function foljdHande(s: State, p: Person, k: UpplevelseTyp, chans: number) {
  const e = upplevelseSed(k);
  if (!e || rnd(s, 'foljd', p) >= chans) return;
  const f = p.foljd ??= { v: {}, t: s.now }, g = Math.exp(-(s.now - f.t) / (SED.foljdDygn * DAY));
  for (const x in f.v) f.v[x as Sed]! *= g;
  f.t = s.now;
  for (const x in e) f.v[x as Sed] = clamp((f.v[x as Sed] ?? 0) + e[x as Sed]! * SED.uppSteg, -SED.foljdMax, SED.foljdMax);
  count(s, 'foljd_' + k);
}
// personens läggning i en sed (steg 15.1.121): personligheten (för Världslig – Andlig byns andlighet, steg 8.6.1), det man
// tagit av byns sed och det avvikarna fått en att dra åt, inom -1 till 1
function laggning(s: State, p: Person, k: Sed, barn: boolean) {
  const d = SEDER[k], v = (d.andlighet ? (andlighet(s, p) - 50) / 50 : d.dra(p.pot)) + (d.foralder ? d.foralder[barn ? 'med' : 'utan'] : 0);
  return clamp(v + arv(p, k) + talat(s, p, k), -1, 1);
}
// minnena av de döda som drar personens hållning (steg 10.4.9): per död, INTRYCK:s sedkolumn gånger minnets styrka (styrka
// gånger säkerhet) gånger minneSteg. Tillsammans drar de högst minneMax per sed; blir det mer krymper alla lika mycket
export function minnen(s: State, p: Person) {
  const ut = new Map<number, { namn: string; k: string; v: number; d: Partial<Record<Sed, number>> }>();
  if (!p.intryck) return ut;
  const sum: Partial<Record<Sed, number>> = {};
  for (const e of p.intryck) {
    const sed = INTRYCK[e.k].sed; if (!sed) continue;
    const q = byId(s, e.om); if (q && q.died === undefined) continue; // den som flyttat eller är gäst lever
    const v = intryckStyrka(e) * SED.minneSteg;
    let m = ut.get(e.om); if (!m) ut.set(e.om, m = { namn: e.namn, k: e.k, v: 0, d: {} });
    if (v > m.v) { m.v = v; m.k = e.k; }
    for (const k in sed) { const x = sed[k as Sed]! * v; m.d[k as Sed] = (m.d[k as Sed] ?? 0) + x; sum[k as Sed] = (sum[k as Sed] ?? 0) + Math.abs(x); }
  }
  for (const k in sum) if (sum[k as Sed]! > SED.minneMax) { const f = SED.minneMax / sum[k as Sed]!; for (const m of ut.values()) if (m.d[k as Sed] !== undefined) m.d[k as Sed]! *= f; }
  return ut;
}
// rösterna i sederna: varje persons vikt (vikter i rost.ts, samma som sederTarget använder) och andelen av hela byns röst
// (Tyngsta röster i fliken Seder, steg 4.5.4.10). Störst först. En kopia sorteras: vikter är en cache som simuleringen
// går igenom i sin ordning, och fliken får inte ändra den (regel 2)
export function roster(s: State) {
  return [...vikter(s)].sort((a, b) => b.andel - a.andel).map(x => ({ ...x, w: x.andel }));
}
// det som format sederna (fliken Seder): hur mycket varje slags upplevelse drar byns mål, vägt efter inflytandet som i
// sederTarget, och hur många som minns den. Störst först
export function sedDrag(s: State) {
  const ppl = roster(s), tw = ppl.reduce((a, x) => a + x.w, 0);
  // en rad per slags upplevelse, en per död som någon minns (om: hen, med intrycket som väger mest, steg 10.4.9) och en för det
  // som nyss hänt i byn (nyss: följderna som ännu drar i var och en, steg 16.3.324)
  type Rad = { nyss?: true; k?: UpplevelseTyp; om?: { id: number; namn: string; i: string }; n: Set<number>; d: Record<Sed, number> };
  const m = new Map<string, Rad>();
  for (const { p, w } of ppl) {
    for (const u of p.upp ?? []) {
      const e = upplevelseSed(u.k); if (!e) continue;
      let r = m.get(u.k); if (!r) m.set(u.k, r = { k: u.k, n: new Set(), d: nollor() });
      r.n.add(p.id);
      for (const k in e) if (sedOppen(s, k as Sed)) r.d[k as Sed] += e[k as Sed]! * SED.uppSteg * uppKvar(u) * w / tw * SED.snittVikt;
    }
    for (const [id, mi] of minnen(s, p)) {
      let r = m.get('d' + id); if (!r) m.set('d' + id, r = { om: { id, namn: mi.namn, i: mi.k }, n: new Set(), d: nollor() });
      r.n.add(p.id);
      for (const k in mi.d) if (sedOppen(s, k as Sed)) r.d[k as Sed] += mi.d[k as Sed]! * w / tw * SED.snittVikt;
    }
    if (p.foljd) {
      let r = m.get('nyss'); if (!r) m.set('nyss', r = { nyss: true, n: new Set(), d: nollor() });
      r.n.add(p.id);
      for (const k in p.foljd.v) if (sedOppen(s, k as Sed)) r.d[k as Sed] += foljdNu(s, p, k as Sed) * w / tw * SED.snittVikt;
    }
  }
  const storst = (r: { d: Record<Sed, number> }) => Math.max(...SED_LIST.map(k => Math.abs(r.d[k])));
  return [...m.values()].map(r => ({ nyss: r.nyss, k: r.k, om: r.om, n: r.n.size, vem: [...r.n], d: r.d })).filter(r => storst(r) > 0).sort((a, b) => storst(b) - storst(a));
}
// invånarnas läggning (steg 11.1.11, bara för fliken Seder): det personligheten, föräldraskapet och andligheten drar varje sed,
// med det man tagit av byns sed och av avvikarna, vägt som i sederTarget. Tillsammans med raderna i sedDrag är det byns mål för seden (innan det hålls inom −1 till 1)
export function sedLaggning(s: State): Record<Sed, number> {
  const t = nollor(), barn = foraldrar(s);
  for (const { p, andel } of vikter(s)) {
    if (!andel) continue;
    for (const k of SED_LIST) t[k] += laggning(s, p, k, barn.has(p.id)) * andel;
  }
  for (const k of SED_LIST) t[k] = sedOppen(s, k) ? t[k] * SED.snittVikt : 0;
  return t;
}
export function sederTarget(s: State): Record<Sed, number> {
  const t = nollor();
  // varje persons vikt (steg 8.3.2, rost.ts), med ledaren och de andra som sederna flyttar vikt till
  for (const { p, andel } of vikter(s)) { if (!andel) continue; const d = drar(s, p); for (const k of SED_LIST) t[k] += d[k] * andel; }
  for (const k of SED_LIST) t[k] = sedOppen(s, k) ? clamp(t[k] * SED.snittVikt, -1, 1) : 0;
  return t;
}
// vågen i seden k har slagit över till den andra sidan (steg 15.2.7): en notis under Folket. Sidan sparas när vågen lutar,
// så att en våg som står i jämvikt en tid och sedan lutar åt samma håll igen inte ger någon notis
function sedSida(s: State, k: Sed) {
  const sida = vagSida(s.seder.v[k] ?? 0);
  if (!sida) return;
  const fore = (s.seder.sida ??= {})[k];
  s.seder.sida[k] = sida;
  if (fore && fore !== sida) {
    const d = SEDER[k], ny = sida > 0 ? d.pos : d.neg, gammal = sida > 0 ? d.neg : d.pos;
    notis(s, 'sed', `Vågen i byns seder har slagit över från ${gammal} till ${ny}.`);
  }
}
// sederna rör sig långsamt mot det invånarna drar mot
export function stepSeder(s: State) {
  const sd = s.seder, dt = s.now - (sd.at ?? s.now);
  sd.at = s.now;
  if (dt <= 0) return;
  const t = sederTarget(s), f = 1 - Math.exp(-dt / (SED.rorDygn * DAY));
  for (const k of SED_LIST) sd.v[k] = (sd.v[k] ?? 0) + (t[k] - (sd.v[k] ?? 0)) * f;
  for (const k of SED_LIST) sedSida(s, k);
  // var och en tar av byns sed: barnen mycket under uppväxten, de vuxna lite (steg 13.9.2)
  const fb = 1 - Math.exp(-dt / (SED.arvBarn * DAY)), fv = 1 - Math.exp(-dt / (SED.arvVuxen * DAY));
  for (const p of living(s)) {
    const g = ageOf(p, s.now) < ALDER.vuxen ? fb : fv, a = p.sedArv ??= {};
    for (const k of SED_LIST) { const v = a[k] ?? 0, m = sd.v[k] ?? 0; if (v !== m) a[k] = v + (m - v) * g; }
  }
  avvikarRad(s);
}

// ---------- vilja ----------
// pliktkänsla 0–1: hur mycket personen jobbar för byn i stället för sig själv
// lagens del: arbetsplikten och samhällstjänsten (steg 8.4.1, 8.4.8), en gång för duty och pliktDelar (fynd 251)
const pliktLag = (s: State, p: Person) => (lagGaller(s, 'arbetsplikt') ? LAG.plikt * efterlevs(s) : 0) + ((p.tjanst ?? 0) > s.now ? LAG.plikt : 0);
export function duty(s: State, p: Person) {
  const lag = pliktLag(s, p);
  return clamp(SED.pliktBas + (p.pot.flit - SED.mitt) * SED.pliktFlit + (p.pot.empati - SED.mitt) * SED.pliktEmpati + s.seder.v.arbete * SED.pliktSed + lag, SED.pliktMin, SED.pliktMax);
}
// pliktkänslans delar för gränssnittet (steg 11.1.46): samma tal som duty räknar, var för sig. Ändrar inget i byn
export function pliktDelar(s: State, p: Person) {
  const lag = pliktLag(s, p);
  return { bas: SED.pliktBas, flit: (p.pot.flit - SED.mitt) * SED.pliktFlit, empati: (p.pot.empati - SED.mitt) * SED.pliktEmpati, sed: s.seder.v.arbete * SED.pliktSed, lag };
}
export const VANA_AR = SED.vanaDygn; // vanorna bleknar på så här många dygn (år i spelet), tårtan i personens Tiden (steg 11.1.46)
// Värna – Bruka (steg 8.4.13): fällda träd och dödade djur ger sämre humör för dem som drar åt Värna, mer ju starkare de tycker.
// v = styrkan per steg åt Värna, djur = djurets ord i tanken, folk = de som får veta det (byn om inget sägs)
export function naturTanke(s: State, t: 'tradFalldes' | 'djurDodades', o: { v?: number; djur?: string; folk?: Person[]; now?: number } = {}) {
  if (!s.styre?.oppna?.includes('natur')) return;
  const { v = SED.varnaTanke, djur = 'Ett djur', now = s.now } = o;
  for (const p of o.folk ?? living(s)) { const d = drarSed(s, p, 'natur'); if (d < SED.varnaFran) { const x = { v: v * d, djur }; tanke(p, t, now, x); } }
}
// Hur gärna p gör en handling som tar av skogen (avSkog i ACTS, steg 16.3.323), 0–1, som poängen gångras med när arbete väljs: 1 för den
// som inte drar åt Värna, mindre ju mer hen gör det och 0 vid SED.varnaAldrig. Gäller först när seden är upplåst
export function varnaVikt(s: State, p: Person, act: Act) {
  if (!ACTS[act].avSkog || !sedOppen(s, 'natur')) return 1;
  return clamp(1 - drarSed(s, p, 'natur') / SED.varnaAldrig, 0, 1);
}
// ett träd fälldes: skogen räknas netto (steg 16.3.322), så varje planta byn satt räknar av ett fällt träd (s.satta, plantaSatt i skogsvard.ts)
export function tradFallt(s: State) {
  if (s.satta) { s.satta--; return; }
  naturTanke(s, 'tradFalldes');
}
// människorna av dödade ett djur (steg 16.3.322): i jakten, i en fälla, i en strid eller när ett tamdjur slaktas. sak = det djuret blir i
// förrådet, vars rad i DJUR säger arten (fisken har ingen art och det som fångas levande ingen rad) och vars vikt säger hur stort det
// är; ord = tamdjurets ord (TAMDJUR). Det bara gäster dödat (rövarna) har byn inte tagit
export function djurDodat(s: State, av: readonly Person[], sak: string | undefined, o: { ord?: readonly string[]; folk?: Person[]; now?: number } = {}) {
  const art = DJURARTER.find(d => d.sak === sak)?.art;
  if (!sak || !art || av.every(p => p.gast)) return;
  const k = kampeSort(art), kg = viktOf(sak), [en, namn] = o.ord ?? [k.namn.endsWith('t') ? 'ett' : 'en', k.art.toLowerCase()];
  naturTanke(s, 'djurDodades', { v: SED.varnaDjur * kg / (kg + SED.varnaHalv), djur: stor(`${en} ${namn}`), folk: o.folk, now: o.now });
}
// tid räknas mot yrkestaggar och bleknar, så att de senaste åren väger mest
export const HABIT_FADE = SED.vanaDygn * DAY;
// vanornas timmar (vanor.ts): listan bredvid vanobjektet, och funktionerna som läser och skriver den
import { habitShare, habitTotal } from './vanor';
import { tanke } from './tankar';
export { addHabit, habitShare, habitTotal, skrivVanor, vana, vanaSumma } from './vanor';
// yrkestaggarna, med den minsta andel av tiden som ger taggen. Yrket blir det vars andel är flest gånger större än den gränsen
// (updateTags, steg 16.3.399), och ordningen här betyder inget. Ett snävt yrke (steg 7.5.5–7.5.8) har en låg gräns: den som mest
// slaktar är slaktare och inte jägare, den som mest brygger bryggare och inte kock. Vilka handlingar som räknas till ett
// yrke står i handlingens rad (yrke i handlingar.ts). Ett nytt yrke blir en rad här och ett yrke på handlingarna
const YRKEN: Record<string, number> = {
  Mästare: 0.04, // den som prövar sig fram mycket (handlingen forsok, steg 4.2.2.3): försöken är få, så en liten andel räcker
  Slaktare: 0.1, Korgmakare: 0.06, Snickare: 0.1, Spjutmakare: 0.05, Skinnsömmare: 0.08, Garvare: 0.06, Stenhuggare: 0.08, Odlare: 0.15, Kock: 0.1, Vattenbärare: 0.06, Läkekunnig: 0.05,
  Lärare: 0.04, Vargjägare: 0.03, Soldat: 0.12, Kämpe: 0.03, Handlare: 0.05, Värd: 0.05, // Soldat: den som mest tränar och vaktar, hirdmannen (steg 15.5.5); Värd: den som mest betjänar vid disken (steg 15.3.6)
  // yrkena från de nya systemen (steg 12.1.139)
  Skald: 0.05, Skrivare: 0.04, Bryggare: 0.06, Vävare: 0.08, Krukmakare: 0.04, // trons präst heter efter ämbetet, inte efter timmarna (yrkeNamn i styre.ts, steg 12.1.213)
  Herde: 0.08, Biodlare: 0.02, // den som mest vallar, mjölkar, klipper och matar djuren, och den som sköter bina (steg 12.1.32; handlingarnas yrke i handlingar.ts)
  Kolare: 0.04, // den som kolar och ser till milan (steg 12.2.2)
  Smed: 0.04, // den som blåser järn och smider (steg 12.2.3 och 12.2.4)
  Jägare: 0.2, Fiskare: 0.2, Samlare: 0.2, Trähuggare: 0.15, Hantverkare: 0.15, Byggare: 0.12, Berättare: 0.06, Eldvaktare: 0.02, Väktare: 0.08, Dagdrivare: 0.3,
};
export const TAGS = Object.entries(YRKEN).map(([tag, min]) => ({ tag, min, acts: ACT_LIST.filter(a => harYrke(a, tag)) }));
// taggen går till den som gör något klart mer än andra i byn. Bland de yrken man gör så mycket av blir det det vars andel är flest
// gånger större än yrkets egen gräns (steg 16.3.399). Den som redan har en tagg behåller den lättare
export function updateTags(s: State) {
  const ppl = living(s).filter(p => ageOf(p, s.now) >= ALDER.vuxen);
  const tot = new Map(ppl.map(p => [p, habitTotal(p)]));
  const avg = TAGS.map(t => ppl.reduce((a, p) => a + habitShare(p, t.acts, tot.get(p)), 0) / (ppl.length || 1));
  // ju fler som redan har ett yrke, desto svårare att få samma (bara namnet, det påverkar inte vad man gör)
  const holders = new Map<string, number>();
  for (const p of ppl) if (p.tag) holders.set(p.tag, (holders.get(p.tag) ?? 0) + 1);
  for (const p of ppl) {
    let best: string | undefined, br = 0;
    if (tot.get(p)! >= SED.taggMinTim) TAGS.forEach((t, i) => {
      const sh = habitShare(p, t.acts, tot.get(p)), keep = p.tag === t.tag, r = sh / (avg[i] || 1e-9);
      const many = 1 + (keep ? SED.taggMangaBehall : SED.taggMangaNy) * ((holders.get(t.tag) ?? 0) - (keep ? 1 : 0));
      const poang = sh / t.min * (keep ? SED.taggPoangBehall : 1) / many;
      if (sh >= t.min * (keep ? SED.taggBehallMin : 1) && r >= (keep ? SED.taggKvotBehall : SED.taggKvot) * many && poang > br) { best = t.tag; br = poang; }
    });
    if (best !== p.tag) {
      if (p.tag) holders.set(p.tag, holders.get(p.tag)! - 1);
      if (best) holders.set(best, (holders.get(best) ?? 0) + 1);
      p.tag = best;
      const txt = `${p.name} kallas nu för ${best?.toLowerCase()}.`;
      if (best && best !== 'Dagdrivare' && !p.kallad?.includes(best)) { (p.kallad ??= []).push(best); log(s, txt, 'skill', [p.id]); personHand(s, p, 'yrke', `Kallas nu för ${best.toLowerCase()}.`); }
    }
  }
}
