// Kör en by utan grafik och samlar nyckeltalen (registret NYCKELTAL i nyckeltal.ts säger vad de heter och betyder).
// Vakterna larmar om något blir omöjligt (NaN, negativa förråd, folk i vattnet).
//
// Ur den långa kodkartan (steg 16.1.47):
// Här finns också det som testerna delar: `START` (testbyarna grundas 08:00 svensk tid, 06:00 i UTC där testerna körs),
// `STEG_TIM` och `STEG_DYGN` (slag per timme och dygn), `DOK_KB` (vad ett dokument i molnet rymmer) och `markStat`
// (marken räknad med `markslag` som i simuleringen) Vakten `rum utan öppning` (steg 3.7.21). Vakterna `djurets plats`
// och `kanin i vattnet` (kaniner och vargar på kartan) och `humör` (ändligt), sedan kodgenomgången 3.10.25.
import '../sim'; // först: hela simuleringen i samma ordning som spelet, så att registren finns när systemen sätter sina rader
import { trangtVidStation as SIM_TRANGT } from '../sim/stationer';
import { forLangtArbete, personTakt } from '../sim/tider';
import { utanFardighet } from '../sim/kunna';
import { utanBruk } from '../sim/behov';
import { forLangaInstruktioner } from './instruktioner';
import { nivaFel, valVakt } from '../sim/val';
import { ihaligt } from './ihaligt';
import { MALL, utanForm } from '../sim/folk';
import { halMin, halVakt, islagt } from '../sim/is';
import { kyrkaId } from '../sim/egendom';
import { budgetAgare } from '../sim/budget';
import { husFel, createState, step, living, DAY, groundOf, isSoil, markslag, Markslag, ageIndex, moodOf, serialize, serializeParts, sparStorlek, vattenNu, fuelStock, ACT_NAMES, T, State, inMap, isWall, tileOf, foodOf, amountOf, sumOf, okandaBalans, alive, isCarrying, BYN, isStored, housesOf, bitsOf, Person, HOUR, W, KROPP, forvarAt, isTool, faltOf, faltRutor, faltAt, stationById, gridOf, getMap, djurOf, vargarOf, MATERIAL, uttagVakt, svavar, eldRutor } from '../sim';
import { NYCKELTAL, Nyckeltal, tal } from './nyckeltal';
import { lyssnaPaTexter } from '../sim/berattelser';
import { gastLever } from '../sim/gast';
import { radVakt } from '../sim/rad';
import { vacktLarm } from '../sim/vackt';
import { LAGERKOLL, lagerVakt } from '../sim/lager';
import { FRAGEKOLL } from '../sim/fraga';
import { kronikaKat } from '../sim/historik';
import { DODSORSAKER } from '../sim/liv';
import { gangLangsam, gangVakt } from '../sim/gang';
import { valRaknare } from './valvakt';
import { kollaText, konI, titta } from './textkoll';
export const BEAT = 300; // fem minuter i spelet per anrop av step i testerna; simuleringen tar så många slag (KLOCKA.slag) som ryms

// testbyarna grundas 08:00 svensk tid. Testerna körs i datorns tidszon (här UTC), så där är klockan 06:00 när byn grundas
export const START = Date.parse('2026-10-20T08:00:00+02:00');
// steg per timme och per dygn: simuleringen går alltid i steg om BEAT sekunder (300 s, fem minuter)
export const STEG_TIM = 3600 / BEAT, STEG_DYGN = 86400 / BEAT;
// ett dokument i artefaktens databas rymmer högst så här många KB (sparfilens delar, DELAR i steg.ts)
export const DOK_KB = 256;

// ack: det som räknas under körningen och inte står i byn, så att flera körningar efter varandra kan läggas ihop (delby.ts, steg 9.2.17)
export interface Ack { hunger: number; humor: number; humorN: number; lit: number; steg: number; vintermat: number; vinterved: number }
export interface Resultat { seed: number; n: Nyckeltal; vakter: string[]; kanda: string[]; s: State; ack: Ack } // kanda: slingorna i OMVAL_KANDA, som skrivs ut men inte larmar

// fran: kör vidare en by som redan finns (t.ex. en inläst sparfil, scenariot sparning) i stället för en ny by med seed
// hålet i isen hör inte till arbetet att hämta vatten (steg 12.1.37): vakten drar av den tid hålet tog när arbetet började,
// inte vad halMin svarar senare i slaget (steg 12.1.159)
const halVid = new WeakMap<object, number>();
halVakt.lyss = (t, min) => { halVid.set(t, min); };
export const halTidVid = (s: State, p: Person, t: object) => halVid.get(t) ?? halMin(s, p, (t as { tx?: number }).tx ?? p.x, (t as { ty?: number }).ty ?? p.y);
const OMVAL = 100; // så många gånger får samma person välja samma handling på en timme innan vakten larmar
// slingorna som rättas i egna steg: vakten skriver ut dem, men larmar först över sitt tak. Bärandet hade som mest 6 260 val på en timme i
// v547. Steget som rättar en slinga tar bort dess rad, och utan rader är vakten helt skarp
const OMVAL_KANDA: Partial<Record<string, { steg: string; tak: number }>> = { bara: { steg: '16.3.566', tak: 7000 } };
export function korBy(seed: number, dagar: number, varjeSteg?: (s: State) => void, fran?: State): Resultat {
  const okanda = okandaBalans();
  if (okanda.length) throw new Error(`BALANS: inget balanstal heter ${okanda.join(', ')} (se npm run talen)`);
  const s = fran ?? createState(seed, START);
  const t0 = performance.now();
  const tiles = () => vattenNu(s); // vattnet som det är nu: under en torka går man på torr sjöbotten (steg 3.8.2)
  const fel = new Map<string, { n: number; forsta: string }>();
  const dag = () => ((s.now - START) / DAY).toFixed(1);
  // texten görs bara första gången ett larm går, så att vakterna inte tar tid när allt är rätt
  const larm = (typ: string, text: () => string) => { const f = fel.get(typ); if (f) f.n++; else fel.set(typ, { n: 1, forsta: `dag ${dag()}: ${text()}` }); };
  // ingen rör sig mycket långsamt med gånganimationen utan flera skäl (steg 9.2.101)
  gangVakt.lyss = (s, p, rutor, mork) => { const t = gangLangsam(s, p, rutor, mork); if (t) larm('långsam gång', () => t); };
  // inget svävar (steg 11.1.77): den som tar något ur en stack står vid den
  uttagVakt.lyss = (_s, p, k, _n, x, y) => { if (p && svavar(p, x, y)) larm('svävar', () => `${p.name} (${p.task?.act ?? 'ingen uppgift'}) tog ${k} ${Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y).toFixed(0)} rutor bort`); };
  // ingen väljer om samma sak om och om igen (by 1511 i facit före v548: någon valde att torka 2 700 gånger på en timme och fick inget
  // gjort). Per person och handling i varje timme i verkligheten; den som vårdar väljer om ungefär 60 gånger i timmen, oftast av allt
  const val0 = valVakt.lyss, valRakna = valRaknare(text => larm('valslinga', () => text)).lyss, valda = new Map<string, number>(), omvalda = new Map<string, { n: number; text: string }>(); let valTimme = -1;
  valVakt.lyss = (b, p, fore) => {
    val0?.(b, p, fore); valRakna(b, p, fore); // (valvakt.ts: samma sak på samma ruta)
    if (b !== s || !p.task) return;
    const h = Math.floor(s.now / HOUR), k = `${p.id}:${p.task.act}`;
    if (h !== valTimme) { valTimme = h; valda.clear(); }
    const n = (valda.get(k) ?? 0) + 1; valda.set(k, n);
    const act = p.task.act, kand = OMVAL_KANDA[act], tak = kand?.tak ?? OMVAL;
    if (n > tak) larm('väljer om', () => `${p.name} valde ${act} mer än ${tak} gånger på en timme`);
    else if (kand && n > OMVAL) { const m = omvalda.get(act); if (!m) omvalda.set(act, { n, text: `dag ${dag()}, ${p.name}` }); else m.n = Math.max(m.n, n); }
  };
  // den väckta byn stämmer med sin rad när den är byggd (steg 16.3.273)
  vacktLarm.lyss = (typ, text) => larm(typ, () => text);
  const lagerkoll0 = { pa: LAGERKOLL.pa, n: LAGERKOLL.n }; // ställs tillbaka sist, så att ett scenario som kör en by inte lämnar vakten på
  const fragekoll0 = { pa: FRAGEKOLL.pa, n: FRAGEKOLL.n, var: FRAGEKOLL.var };
  Object.assign(FRAGEKOLL, { pa: true, var: 256 }); FRAGEKOLL.fel.length = 0; // frågeminnets svar jämförs med nyräknade (fraga.ts)
  LAGERKOLL.pa = true; LAGERKOLL.fel.length = 0; // förrådets minne per slag och rutnätet jämförs med nyräknade (steg 12.1.186)
  const sedda = new WeakSet<object>(); // arbetena som vakten för arbetstiderna redan sett (steg 9.2.63)
  // skickligheten (steg 13.9.10): varje handling som gör något har sin färdighet för fart och kvalitet, och varje sak sin rad i BRUK
  for (const f of [...utanFardighet(), ...utanBruk()]) larm('skicklighet', () => f);
  let hunger = 0, humor = 0, humorN = 0, lit = 0, steg = 0, vintermat = Infinity, vinterved = Infinity, forraAlder = ageIndex(s);
  const ok01 = (v: number) => Number.isFinite(v) && v >= -1e-6 && v <= 1 + 1e-6;
  // instruktionerna (steg 16.1.48): CLAUDE.md, ARKITEKTUR.md och TESTER.md är under sina gränser i ord
  for (const f of forLangaInstruktioner()) larm('instruktioner', () => f);
  // nivåordningen (steg 16.3.89): ingen rad i ARBETEN står före en rad med lägre nivå
  for (const f of nivaFel()) larm('nivåordning', () => f);
  // det ihåliga (steg 16.1.49): redskap utan handling, stationer som inte gör något och tekniker som inget låser upp
  for (const f of ihaligt()) larm('ihaligt', () => f);
  // texterna som skrivs går genom kontrollerna (steg 4.5.1.2), beskrivningarna också genom stilen (steg 4.5.1.4), och en gång per dygn skrivs de som bara visas när man trycker
  const kon = konI(s);
  const settFria = new Set<string>(); // texterna utanför mallarna (loggen, krönikan, notiserna, tankarna, dagboken; steg 12.1.118) kontrolleras en gång var
  lyssnaPaTexter((mall, i, text, f) => {
    if (i === -2) { if (settFria.has(text)) return; settFria.add(text); if (settFria.size > 20000) settFria.clear(); }
    for (const k of kollaText(text, f, kon, mall === 'beskrivning', mall === 'beskrivning' || i === -2)) larm('text ' + k.id, () => `${mall}: ${k.vad} i "${text}"`);
  });
  for (let i = 0; i < dagar * STEG_DYGN; i++) {
    step(s, BEAT);
    varjeSteg?.(s);
    steg++; if (s.fire.lit) lit++;
    if (steg % 288 === 0) { const hf = husFel(s); if (hf) larm('hus', () => hf); } // en gång om dagen (steg 7.2.4)
    // personerna i en fast form (prestanda, nr 781): alla har MALL:s nycklar i dess ordning, så att ett nytt valfritt fält utanför
    // MALL eller ett kvarglömt delete på en person syns (folk.ts)
    if (steg % 288 === 0) { const uf = utanForm(living(s)); if (uf.length) larm('personens form', () => `${uf[0].name}: ${Object.keys(uf[0]).filter(k => !(k in MALL)).join(', ') || 'nycklarna i en annan ordning'}`); }
    if (steg % 12 === 0) { const tv = SIM_TRANGT(s); if (tv) larm('två vid en station', () => tv); } // en gång i timmen (steg 9.2.52)
    // arbetstiderna (steg 9.2.63): ett arbete som börjar tar inte längre tid än sitt slag för en vanlig vuxen (steg 16.3.309)
    for (const p of s.people) { const t = p.task; if (!t || t.phase !== 'do' || sedda.has(t)) continue; sedda.add(t); const f = forLangtArbete(t, s.now, t.act === 'vatten' ? halTidVid(s, p, t) : 0, personTakt(s, p, t)); if (f) larm('arbetstid', () => `${p.name}: ${f}`); }
    if (!(foodOf(s) >= 0) || !(amountOf(s, 'ved') >= 0)) larm('förråd', () => `mat ${foodOf(s)}, ved ${amountOf(s, 'ved')}`);
    for (const t of s.ting ?? []) if (!(t.c > 0 && t.c <= 1 + 1e-9) || [t.hos, t.lass, t.x].filter(v => v !== undefined).length > 1) larm('redskap', () => JSON.stringify(t));
    // saker i hela tal (steg 2.10.7): stackarna, det gömda och ägarnas delar, och det påbörjade under 1
    for (const a of s.stackar ?? []) if (decimal(a.n) || decimal(a.dold ?? 0) || Object.values(a.ag ?? {}).some(decimal)) larm('förråd med decimaler', () => `${a.k} ${a.n}${a.dold ? ` (gömt ${a.dold})` : ''} ägs ${JSON.stringify(a.ag)}`);
    for (const o in s.delar ?? {}) for (const k in s.delar![o]) if (!(s.delar![o][k] >= 0 && s.delar![o][k] < 1)) larm('påbörjat', () => `${o} ${k} ${s.delar![o][k]}`);
    for (const a of s.stackar ?? []) if (!(a.n >= 0) || !(sumOf(a.ag) <= a.n + 1e-6) || Object.values(a.ag ?? {}).some(v => !(v >= 0))) larm('stack', () => `${a.k} ${a.n} ägs ${JSON.stringify(a.ag)}`);
    for (const k of s.stockar ?? []) if (!(k.ved >= 0) || !(k.grenar >= 0)) larm('stam', () => `stam ${k.id} ved ${k.ved}, grenar ${k.grenar}`);
    const folk = living(s);
    for (const p of folk) {
      for (const k of ['hunger', 'rest', 'somn', 'social', 'health', 'toa', 'torst', 'blod'] as const) if (!ok01(p[k])) larm('behov ' + k, () => `${p.name} ${k} = ${p[k]}`);
      // bördan i hela saker (steg 3.6.13): det man bär är hela saker; arbetet mot nästa ligger i p.delar. Den som eldar bär
      // bränslet räknat i ved (hela grenar är 0,4 ved var)
      if (p.task && (p.task.act !== 'elda' && decimal(p.task.carry ?? 0) || Object.values(p.task.items ?? {}).some(decimal))) larm('börda med decimaler', () => `${p.name} (${p.task!.act}) bär ${p.task!.carry} och ${JSON.stringify(p.task!.items ?? {})}`);
      if (!ok01(p.warm / KROPP.maxVarm)) larm('behov warm', () => `${p.name} warm = ${p.warm}`); // värmen går till maxVarm (steg 2.3.4)
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !inMap(p.x, p.y)) larm('position', () => `${p.name} på ${p.x},${p.y}`);
      else if (tiles()[tileOf(p.x, p.y)] === T.Vatten && !(islagt(s) && getMap(s.seed).tiles[tileOf(p.x, p.y)] === T.Vatten)) larm('i vattnet', () => `${p.name} står i vattnet (${p.task?.act})`); // på sjöns is går man (steg 12.1.209)
      else if (isWall(s, p.x, p.y)) larm('i en vägg', () => `${p.name} står i en vägg (${p.task?.act})`);
      // den som bär material till ett bygge bär inte mer än det som togs ur förrådet
      if (p.task?.act === 'bygga' && p.task.items) for (const k in p.task.items) if (p.task.items[k] > sumOf(p.task.ag?.[k]) + 1e-6) larm('bygge utan material', () => `${p.name} bär ${p.task!.items![k]} ${k} till bygget men tog ${sumOf(p.task!.ag?.[k])}`);
      const st = p.task?.site; // byggplatsen den som hämtar material går till sedan
      if (st && isWall(s, st.x, st.y)) larm('byggplats i en vägg', () => `${p.name} ska bygga från ${Math.floor(st.x)},${Math.floor(st.y)}, som är en vägg`);
      if (p.task && !(p.task.act in ACT_NAMES)) larm('jobb', () => `${p.name} har okänt jobb ${p.task?.act}`);
    }
    vakta(s, larm, i % STEG_TIM === 0);
    if (i % STEG_DYGN === STEG_DYGN - 1) titta(s);
    if (i % STEG_TIM === 0) { // en gång i timmen
      if (folk.some(p => p.hunger < 0.15)) hunger++;
      for (const p of folk) { const m = moodOf(p, s.now); if (!Number.isFinite(m)) larm('humör', () => `${p.name} humör = ${m}`); humor += m; humorN++; }
    }
    const ai = ageIndex(s);
    if (forraAlder === 0 && ai === 1) { vintermat = Math.min(vintermat, foodOf(s)); vinterved = Math.min(vinterved, fuelStock(s)); }
    forraAlder = ai;
  }
  lyssnaPaTexter(undefined);
  valVakt.lyss = val0;
  const kanda = [...omvalda].map(([act, m]) => `${act} (${OMVAL_KANDA[act]!.steg}), som mest ${m.n} gånger på en timme, första gången ${m.text}`);
  const st = s.stat ?? {};
  const n: Nyckeltal = {
    pop: living(s).length,
    atergrundad: s.stat?.atergrundad ?? 0,
    invandrade: s.stat?.invandrade ?? 0,
    utvandrade: s.stat?.utvandrade ?? 0,
    giftUt: s.stat?.giftUt ?? 0,
    fodda: st.fodda ?? 0,
    doda: st.doda ?? 0,
    svalt: st['dog av svält'] ?? 0,
    kyla: st['dog av kyla'] ?? 0,
    blod: st['dog av blodförlust'] ?? 0, infektion: st['dog av kallbrand'] ?? 0, amputerat: s.stat?.amputerat ?? 0, // steg 9.5.23 och 9.5.26
    hunger,
    humor: humorN ? +(humor / humorN).toFixed(3) : 0,
    vintermat: Number.isFinite(vintermat) ? Math.round(vintermat) : -1,
    vinterved: Number.isFinite(vinterved) ? Math.round(vinterved) : -1,
    eld: Math.round(lit / steg * 100),
    ms: Math.round(performance.now() - t0),
    kb: Math.round(serialize(s).length / 1024),
    delKb: Math.round(Math.max(...Object.values(serializeParts(s)).map(d => new TextEncoder().encode(d).length)) / 1024),
    sparAndel: Math.round(Math.max(...sparStorlek(s).map(d => d.kb / d.grans)) * 100), // den del som ligger närmast sin gräns (steg 11.2.2)
  };
  const vakter = [...fel].map(([typ, f]) => `${typ} (${f.n} ggr), första: ${f.forsta}`);
  Object.assign(LAGERKOLL, lagerkoll0); LAGERKOLL.fel.length = 0;
  Object.assign(FRAGEKOLL, fragekoll0); FRAGEKOLL.fel.length = 0;
  return { seed, n, vakter, kanda, s, ack: { hunger, humor, humorN, lit, steg, vintermat, vinterved } };
}

// fler vakter efter varje steg: det som bara får finnas hos levande och sådant som håller ihop byn. De tunga körs en gång
// i timmen (timme), och texten görs bara när ett larm går
const decimal = (v: number) => Math.abs(v - Math.round(v)) > 1e-6;
type Larm = (typ: string, text: () => string) => void;
const fin = (v: number | undefined) => v === undefined || Number.isFinite(v);
const kronikaSedd = new WeakMap<State, number>(); // så många rader i krönikan som vakten prövat
// krönikans kategorier (steg 12.1.137): varje rad i krönikan har ett slag med en kategori i KRONIKA_KAT, så att ingen rad
// hamnar utanför filtren. Raderna läggs i tidsordning, så de sista några prövas igen varje gång (scenariot kronikakat2 prövar den)
export function kronikaVakt(s: State, larm: (typ: string, text: () => string) => void) {
  const kr = s.hist?.kronika ?? [], fr = Math.max(0, (kronikaSedd.get(s) ?? 0) - 20);
  for (let i = fr; i < kr.length; i++) if (!kronikaKat(kr[i][2])) larm('krönikerad utan kategori', () => `${kr[i][2] ?? 'inget slag'}: ${kr[i][1]}`);
  kronikaSedd.set(s, kr.length);
}
function vakta(s: State, larm: Larm, timme: boolean) {
  const lever = new Set<number>(), finns = new Map<number, Person>();
  for (const p of s.people) { finns.set(p.id, p); if (alive(p) || gastLever(p)) lever.add(p.id); } // en gäst på kartan kan äga det hen köpt eller fått
  for (const tr of s.tron ?? []) if (tr.slut === undefined) lever.add(kyrkaId(tr.id)); // en levande tro äger som en person (steg 10.3.17)
  if (s.budget) for (const id of budgetAgare()) lever.add(id); // och budgetens delar (steg 10.5.2)
  for (const p of s.people) {
    if (!alive(p)) {
      if (gastLever(p)) continue; // gästerna har egna handlingar (steg 9.2.113)
      if (p.task) larm('död med uppgift', () => `${p.name} (${p.died !== undefined ? 'död' : 'flyttad'}) har uppgiften ${p.task!.act}${isCarrying(p.task!) ? ' och bär något' : ''}`);
      continue;
    }
    // ett par pekar på varandra, och den andra lever (den som blir kvar släpper den döda eller utflyttade)
    if (p.partner !== undefined && !(lever.has(p.partner) && finns.get(p.partner)!.partner === p.id)) larm('halvt par', () => { const q = finns.get(p.partner!); return `${p.name} har partnern ${q ? `${q.name} (${alive(q) ? `partner ${q.partner}` : 'borta'})` : `${p.partner} som inte finns`}`; });
  }
  const f = s.fire;
  if (!Number.isFinite(f.fuel) || f.fuel < 0) larm('eldens bränsle', () => `fuel ${f.fuel}`);
  if (s.delning && !Number.isFinite(s.delning.andel)) larm('delning', () => JSON.stringify(s.delning));
  if (!timme) return;
  // krönikans kategorier (steg 12.1.137): varje rad i krönikan har ett slag med en kategori i KRONIKA_KAT, så att ingen rad
  // hamnar utanför filtren. Raderna läggs i tidsordning, så de sista några prövas igen varje timme
  kronikaVakt(s, larm);
  // varje orsak som står som ett sårs o har efter, så att dödsorsaken säger vad som hände (steg 15.1.197)
  for (const p of s.people) if (alive(p)) for (const w of p.skador ?? []) if (w.o && !DODSORSAKER[w.o].efter) larm('sårets orsak utan efter', () => `${p.name}: ${w.k} av ${w.o}`);
  // en gång i timmen: ägare, redskap, stackar och hus
  for (const f of FRAGEKOLL.fel.splice(0)) larm('frågeminnet', () => f); // samma fråga, samma svar (fraga.ts)
  for (const f of lagerVakt(s)) larm('förrådets minne', () => f); // stackarna per slag, rutnätet och summorna (steg 12.1.186)
  const ids = new Set<number>();
  for (const t of s.ting ?? []) {
    if (ids.has(t.id)) larm('ting-id två gånger', () => `${t.k} ${t.id}`); ids.add(t.id);
    if (t.agare !== BYN && !lever.has(t.agare)) larm('redskap utan ägare', () => `${t.k} ${t.id} ägs av ${t.agare}`);
    for (const [vad, id] of [['hos', t.hos], ['lass', t.lass]] as const) if (id !== undefined && !lever.has(id)) larm(`redskap ${vad} ingen`, () => `${t.k} ${t.id} ${vad} ${id}`);
  }
  const tiles = vattenNu(s), upptagen = new Map<number, string[]>(), eld = eldRutor(s);
  const plats = (k: string, x: number, y: number) => {
    // under en översvämning ligger tunga saker kvar på rutorna som vattnet nått (flod.ts), men aldrig i sjön
    if (tiles[y * W + x] === T.Vatten && (!s.flod || getMap(s.seed).tiles[y * W + x] === T.Vatten)) larm('sak i vattnet', () => `${k} på ${x},${y}`);
    else if (isWall(s, x + 0.5, y + 0.5)) larm('sak i en vägg', () => `${k} på ${x},${y}`);
    if (eld.has(y * W + x)) larm('sak i elden', () => `${k} på ${x},${y}`); // inget ligger i en eld, brasa eller härd (steg 12.1.153)
    if (!isStored(s, x, y)) return;
    // i ett redskapsställ står flera redskap, så många som det rymmer (steg 2.3.6)
    const forr = upptagen.get(y * W + x) ?? [], f = forvarAt(s, x, y);
    const ryms = f?.redskap ? isTool(k) && forr.every(isTool) && forr.length < f.rymmer : !forr.length;
    if (!ryms) larm('två saker på en ruta i lagret', () => `${forr.join(', ')} och ${k} på ${x},${y}`);
    upptagen.set(y * W + x, [...forr, k]);
  };
  for (const a of s.stackar ?? []) {
    plats(a.k, a.x, a.y);
    for (const id in a.ag ?? {}) if (!lever.has(+id)) larm('andel hos ingen', () => `${a.k} på ${a.x},${a.y}: ${id} äger ${a.ag![id]}`);
  }
  // det som ligger i en kista i sovrummet ligger i kistan, inte på golvet (steg 2.10.18)
  for (const t of s.ting ?? []) if (t.x !== undefined && t.hos === undefined && t.lass === undefined && stationById(s, t.vid)?.ag === undefined) plats(t.k, t.x, t.y!);
  // fälten (steg 2.10.3): inte i vattnet eller en vägg, inte på varandra och inget lager på dem
  const faltRuta = new Set<number>();
  for (const f of faltOf(s)) for (const i of faltRutor(f)) {
    const x = i % W, y = (i - x) / W;
    // en översvämning får stå över fälten (grödan dör, odling.ts), men inget fält görs i sjön
    if (tiles[i] === T.Vatten && (!s.flod || getMap(s.seed).tiles[i] === T.Vatten) || isWall(s, x + 0.5, y + 0.5)) larm('fält i vattnet eller en vägg', () => `fält ${f.id} på ${x},${y}`);
    if (faltRuta.has(i)) larm('två fält på en ruta', () => `fält ${f.id} på ${x},${y}`);
    faltRuta.add(i);
  }
  for (const a of s.stackar ?? []) if (isStored(s, a.x, a.y) && faltAt(s, a.x, a.y)) larm('lager på ett fält', () => `${a.k} på ${a.x},${a.y}`);
  const hus = new Set<number>();
  for (const h of housesOf(s)) {
    hus.add(h.id);
    // ägaren släpps i timblocket, så den som just dött eller flyttat får vara kvar en timme
    const o = h.ag === undefined ? undefined : finns.get(h.ag);
    if (h.ag !== undefined && !(o && (alive(o) || s.now - (o.died ?? o.left ?? 0) <= HOUR))) larm('hus utan ägare', () => `${h.namn} ägs av ${h.ag}`);
    if (Object.values(h.kom ?? {}).some(n => !Number.isFinite(n))) larm('hus', () => `${h.namn} kom ${JSON.stringify(h.kom)}`);
  }
  for (const b of bitsOf(s)) {
    if (![b.b, b.mat, b.c].every(v => Number.isFinite(v)) || !fin(b.lp) || !fin(b.lm) || b.c < -1e-9 || b.c > 1 + 1e-9 || b.mat < -1e-9) larm('husdel', () => JSON.stringify(b));
    if (MATERIAL[b.m]?.item && b.mat > MATERIAL[b.m].n + 1e-9) larm('husdel med för mycket material', () => `${b.m} ${b.id}: ${b.mat} av ${MATERIAL[b.m].n}`); // kodgenomgången 3.10.25
    if (b.hus !== undefined && !hus.has(b.hus)) larm('husdel utan hus', () => `${b.m} ${b.id} på ${b.x},${b.y} hör till hus ${b.hus}`);
  }
  // djuren (kodgenomgången 3.10.25): kaniner och vargar har en plats på kartan och står aldrig i vattnet
  for (const d of [...djurOf(s), ...vargarOf(s)]) {
    if (!Number.isFinite(d.x) || !Number.isFinite(d.y) || !inMap(d.x, d.y)) larm('djurets plats', () => `${d.art} ${d.id} på ${d.x},${d.y}`);
    else if (tiles[tileOf(d.x, d.y)] === T.Vatten) larm(`${d.art} i vattnet`, () => `${d.art} ${d.id} på ${d.x.toFixed(1)},${d.y.toFixed(1)}`);
  }
  // världens rader (steg 11.3.14): hela tal, ingen by som växer utan gräns och inte för många som gått under
  for (const [typ, text] of radVakt(s)) larm(typ, () => text);
  // varje rum har minst en dörr eller öppning, så att ingen behöver bryta en vägg (steg 3.7.21)
  for (const r of gridOf(s).rooms) if (r.tiles.length && !r.open && !housesOf(s).find(h => h.id === r.hus)?.ut) larm('rum utan öppning', () => `rummet vid ${r.tiles[0] % W},${Math.floor(r.tiles[0] / W)}${r.hus !== undefined ? ` (hus ${r.hus})` : ''}`);
}

// en rad per by (npm test): hur byn mår, och efter | datorns mått
export function rad(r: Pick<Resultat, 'seed' | 'n'>) {
  const del = (dator: boolean) => NYCKELTAL.filter(m => !!m.dator === dator).map(m => `${m.kort} ${tal(m, r.n[m.k])}`).join(', ');
  return `by ${String(r.seed).padEnd(5)} ${del(false)} | ${del(true)}`;
}

// jordrutorna per markslag, delade som simuleringen delar dem (markslag i mark.ts): skog, ungskog, högt gräs, kort gräs och
// bar jord. Bar jord är nött marktäcke utan ungskog, alltså stigarna
export function markStat(s: State): Record<Markslag, number> {
  const g = groundOf(s), n: Record<Markslag, number> = { skog: 0, ung: 0, buske: 0, hog: 0, kort: 0, bar: 0 };
  for (let i = 0; i < g.tiles.length; i++) if (isSoil(g.tiles[i])) n[markslag(g, i)]++;
  return n;
}
