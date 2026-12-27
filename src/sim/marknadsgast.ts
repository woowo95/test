// ---------- grannbyarna på marknaden (steg 15.2.15, Kultur, sport och konst: Marknaden, och Flera samhällen, i fliken Samhället) ----------
// När byn håller marknad kan folk från grannbyarna komma som gäster och byta, som handlarna: med varor ur hembyns överskott och
// lite silver, och de köper det hembyn betalar mer för än grundvärdet (priserna i raden). Hur många som kommer följer vad de
// skulle vinna (det byborna saknar som de har med sig, och det byborna har över som är värt mer hemma), hur långt det är och
// vad grannbyn tycker om byn; en ovänby kommer inte. Det byborna vinner på gästerna räknas i handelslusten (marknad.ts), så
// att en by med grannar nära oftare kallar till marknad. Gästen går till marknaden, byter med dem som står där, står kvar tills
// marknaden är slut och går hem: det hen fått och har kvar kommer till hembyns rad (gastHemIgen i foretagsgast.ts)
//
// Ur den långa kodkartan (steg 16.1.47):
// Grannbyarna på marknaden (steg 15.2.15): `MGAST`. När marknaden kallas (`marknadDygn`) räknar `marknadKrok.gaster` för
// varje grannby som inte är ovän vad en gäst skulle vinna med en packning ur radens överskott (det byborna saknar som
// hen har med sig, och det de har över som hembyn betalar mer för, `radPaslag`), och `vantade` ger hur många som kommer
// efter vinsten, närheten (`narhet`) och inställningen; byborna får sin del i handelslusten. `marknadsgasterKommer`
// (TAKTER, timmen) skapar gästerna (sorten `torg`) vid kartans kant en timme före, med silver och varor ur raden;
// `marknadsgastSteg` (varje slag) låter dem gå till sin plats, och på marknaden står de i `paMarknaden`, så att byborna
// byter med dem (`marknadKrok.byt` med `torgPart`, samma `bytaMed` som allt annat). Marknaden minns vem som kallade
// (`vem`) och gästerna som kom fram (`fram`, `fran`); när den är slut (`marknadKrok.slut`, i `marknadDygn`) får den som
// kallade händelsen `marknad` i ryktena om marknaden var stor (`storMarknad`, steg 15.2.8, 16.1.67): minst `MGAST.manga` gäster och
// minst `MGAST.storMer` gånger byns glidande medel (`s.marknadGaster`), och den är ett motiv i BILDMOTIV.
// Scenarierna `grannmarknad` och `marknadssten`
import type { Person, State } from './typer';
import { DAY, MIN, SEC, W } from './typer';
import { GANG } from './gang';
import { balans } from './balans';
import { hash3 } from './slump';
import { ALDER, alive, byId, count, log, makeName } from './folk';
import { handelse } from './rykten';
import { gastLever, loggNamn, nyGast, nyttGastId, gastMatKrok } from './gast';
import { gastKommer } from './ort';
import { gastRad, kandIgen, klanById, klanerOf, KLAN, narhet, type Klan } from './klaner';
import { kantMot } from './grannbyar';
import { gaMot } from './rovare';
import { freeNear } from './byggnad';
import { radNytta, radOverskott, radPaslag, radTar } from './priser';
import { packaRad } from './byhandling';
import type { VarldRad } from './radtal';
import { grundvarde } from './varde';
import { viktOf } from './saker';
import { tingOf } from './agande';
import { ansvarar, brukAv, bytaMed, DELA, gar, payable, perOf, personPart, saknarNu } from './behov';
import { gastHemIgen } from './foretagsgast';
import { gastFritidSteg } from './gastvardag';
import type { TalkEvent } from './samtal';
import { MARKNAD, marknadKrok, marknadOppen, paMarknaden, slagVarde, type Marknad } from './marknad';
import type { Part, Vara } from './byte';

export const MGAST = balans('marknadsgast', {
  antal: 3, // så många kommer från en grannby nära som är neutral, när de vinner mycket på marknaden
  halv: 12, // det en gäst vinner (i silver) som får hälften så många att komma
  inst: 0.5, // en vänby skickar så mycket fler (och en som tycker illa om byn så mycket färre)
  kg: 10, // så mycket en gäst kan bära
  varor: 0.7, // så stor del av det packas med varor ur hembyns överskott
  silver: 0.3, minst: 2, // så stor del av silvret per person hemma hen tar med, och minst så mycket (om hembyn har det)
  vantMin: 5, // gästerna ger sig av från kartans kant så att de är framme så många minuter innan marknaden öppnar (steg 16.1.164)
  omvag: 1.3, // vägen dit är den raka sträckan gånger så här mycket
  nara: 0.6, // så nära sin plats (rutor) är gästen framme
  vag: 0.4, // ett dygns väg tar så mycket av vilan
  manga: 3, // minst så många gäster från grannbyarna gör marknaden till en bedrift för den som kallade (steg 15.2.8)
  storMer: 2, // och minst så många gånger byns vanliga marknader (glidande medlet s.marknadGaster, steg 16.1.67)
  minne: 0.25, // så stor del av medlet en ny marknad flyttar
});

// ---------- vad en gäst har med sig ----------
type Pack = Record<string, number>;
// det en gäst från raden r packar (rand: gästens slumptal), utan att ta något ur raden när ta är falskt
function packa(r: VarldRad, rand: () => number, ta: boolean): Pack {
  const l = packaRad(ta ? r : structuredClone(r), rand, g => radOverskott(r, g), 'vandrande', undefined, false, { kg: MGAST.kg * MGAST.varor, utanSilver: true }), ut: Pack = {};
  for (const w of l.varor) ut[w.k] = (ut[w.k] ?? 0) + w.n;
  return ut;
}
const silverAv = (r: VarldRad) => Math.min(Math.floor(r.tal.silver), Math.max(MGAST.minst, Math.floor(r.tal.silver / Math.max(1, r.tal.folk) * MGAST.silver)));
// den sak i packningen som fyller det p saknar (k: en sak eller ett behov i BRUK), av mat bara den p äter (steg 16.3.618)
function iPacken(s: State, p: Person, k: string, har: (q: string) => number): string | undefined {
  const b = brukAv(k).behov?.();
  if (!b) return har(k) >= 1 ? k : undefined;
  let bast: string | undefined;
  for (const q of b.slag) if (har(q) >= 1 && (!bast || grundvarde(q) > grundvarde(bast)) && gar(s, p, b, q)) bast = q;
  return bast;
}

// ---------- hur många som kommer (marknadDygn, en gång om dygnet) ----------
// det n gäster från raden r med packningen pack var skulle vinna, och det var och en i byn vinner på dem: hälften var, som i
// handelslusten. Ett byte som går att göra (steg 16.1.63): det som delas ut till en bybo tas ur en kopia av de n packningarna,
// och det byborna har över köps bara så långt gästernas silver och varor räcker. over = det var och en i byn har över (payable),
// räknat en gång för alla grannbyar
export function gastVinst(s: State, r: VarldRad, folk: Person[], over: Map<number, Vara[]>, pack: Pack, n = 1) {
  let gast = 0;
  const by = new Map<number, number>(), kvar: Pack = {};
  for (const k in pack) kvar[k] = pack[k] * n;
  const lagg = (p: Person, v: number) => { gast += v / 2; by.set(p.id, (by.get(p.id) ?? 0) + v / 2); };
  const bytare = folk.filter(p => ansvarar(s, p)); // ett barn byter inte (steg 15.1.40)
  for (const p of bytare) for (const k of saknarNu(s, p)) {
    const q = iPacken(s, p, k, x => (kvar[x] ?? 0) > 1e-9 ? 1 : 0);
    if (!q) continue;
    const del = Math.min(1, kvar[q]!); kvar[q]! -= del;
    lagg(p, slagVarde(k) * (DELA.saknar - DELA.over) * del);
  }
  // det hembyn betalar mer för, så långt gästerna kan betala med silvret och varorna som är kvar
  let betala = n * silverAv(r) + Object.entries(kvar).reduce((a, [k, m]) => a + m * grundvarde(k), 0);
  for (const p of bytare) for (const w of over.get(p.id) ?? []) {
    const pr = radPaslag(s, r, w.k), v = grundvarde(w.k);
    if (pr <= 1 || betala <= 1e-9) continue;
    const del = Math.min(1, betala / v); betala -= v * del;
    lagg(p, v * (pr - DELA.over) * del);
  }
  return { gast: gast / Math.max(1e-9, n), by };
}
// hur många som väntas från k när en gäst vinner v
export const vantade = (k: Klan, v: number) => k.inst <= KLAN.handelMin ? 0 : MGAST.antal * narhet(k) * Math.max(0, 1 + MGAST.inst * k.inst / 100) * v / (v + MGAST.halv);
marknadKrok.gaster = (s, folk, ut) => {
  const gaster: Record<number, number> = {}, over = new Map<number, Vara[]>(), dag = Math.floor(s.now / DAY);
  const kan = klanerOf(s).filter(k => k.rad !== undefined && k.inst > KLAN.handelMin && kantMot(s, k.id));
  if (!kan.length) return gaster;
  for (const p of folk) if (ansvarar(s, p)) over.set(p.id, payable(s, p, ['silver']));
  for (const k of kan) {
    const r = s.varld?.rader?.find(q => q.nr === k.rad);
    if (!r) continue;
    let i = 0;
    const pack = packa(r, () => hash3(s.seed, dag, k.id, 0x6d61 + i++), false), n = vantade(k, gastVinst(s, r, folk, over, pack).gast);
    if (n <= 1e-6) continue;
    gaster[k.id] = n;
    for (const [id, v] of gastVinst(s, r, folk, over, pack, n).by) ut.set(id, (ut.get(id) ?? 0) + v); // n packningar att dela på (steg 16.1.63)
  }
  return gaster;
};

// ---------- gästen som part i bytet ----------
// det gästen g bär av varje slag: det hen kom med och det hen fått
const bar = (g: NonNullable<Person['gast']>) => { const m = new Map<string, number>(); for (const l of [g.varor, g.kop]) for (const k in l) m.set(k, (m.get(k) ?? 0) + l[k]); return m; };
const buret = (p: Person) => { const g = p.gast!; let kg = 0; for (const k in g.varor) kg += g.varor[k] * viktOf(k); for (const k in g.kop) kg += g.kop[k] * viktOf(k); return kg; };
export function torgPart(s: State, p: Person): Part {
  const g = p.gast!, r = gastRad(s, p);
  return {
    id: p.id, namn: loggNamn(p), x: p.x, y: p.y, handel: p.skill.handel ?? 0,
    varde: k => radNytta(s, r, k).en(0), nytta: k => radNytta(s, r, k), // hemma är saken värd det byn betalar för den; pengarna sitt grundvärde
    // allt hen bär: det hen kom med, silvret bland det, och det hen fått (steg 16.3.121). Det hen ger tas ur det hen kom med först
    over: utom => [...bar(g)].filter(([k, n]) => n >= 1 && !utom.includes(k)).map(([k, n]) => ({ k, n })),
    lamna: w => { let n = w.n; for (const l of [g.varor, g.kop]) if (l && n > 0) { const d = Math.min(n, l[w.k] ?? 0); l[w.k] = (l[w.k] ?? 0) - d; n -= d; } return w; },
    ta: w => {
      if (w.t) s.ting = tingOf(s).filter(t => t !== w.t); // tinget följer med hem
      const kop = g.kop ??= {}; kop[w.k] = (kop[w.k] ?? 0) + (w.t ? 1 : w.n);
    },
    rymmer: () => Math.max(0, MGAST.kg - buret(p)),
  };
}
marknadKrok.part = (s, g) => g.gast?.sort === 'torg' ? torgPart(s, g) : undefined; // köpvalet handlar med gästen (steg 16.3.304)
// bybon p och gästen g byter: först det p saknar som g har med sig, sedan det p har över som g:s hemby betalar mer för.
// Ett byte i taget, efter samma regler som allt annat (bytaMed)
marknadKrok.byt = (s, p, g) => {
  if (!ansvarar(s, p) || !g.gast) return undefined;
  const G = torgPart(s, g), P = personPart(s, p), varor = g.gast.varor ?? {};
  for (const k of saknarNu(s, p)) {
    const sak = iPacken(s, p, k, q => varor[q] ?? 0);
    if (!sak) continue;
    const r = brukAv(k), b = r.behov?.(), n = Math.min(Math.floor(varor[sak]), Math.max(1, Math.ceil(r.saknar(s, p, k) / (b ? perOf(b, sak) : 1) - 1e-9)));
    if (n >= 1 && bytaMed(s, P, G, [{ k: sak, n }], { minst: 1, fara: 0, typ: 'marknad', utom: b ? b.slag : [sak] }) > 0) { count(s, 'marknadGastSalt'); return 'byte'; }
  }
  const hem = gastRad(s, g);
  if (!hem) return undefined;
  for (const w of payable(s, p, ['silver'])) {
    if (radPaslag(s, hem, w.k) <= 1) continue;
    if (bytaMed(s, G, P, [{ k: w.k, n: 1, ...w.t ? { t: w.t } : {} }], { minst: 1, fara: 0, typ: 'marknad', utom: [w.k], delad: true }) > 0) { count(s, 'marknadGastKopt'); return 'byte'; }
  }
  return undefined;
};

// ---------- marknaden är slut (steg 15.2.8, Kultur, sport och konst: Bildstenens motiv) ----------
// En marknad som drog fler från grannbyarna än byns vanliga är en bedrift för den som kallade: händelsen marknad i ryktena, som
// blir ett motiv på bildstenen (BILDMOTIV i bildsten.ts), så att hen kan resa en sten om den. Byn minns gästerna per marknad som
// ett glidande medel (steg 16.1.67), så att en stor marknad är sällsynt i varje by, stor som liten
export function storMarknad(s: State, fram: number) {
  const medel = s.marknadGaster ?? 0, stor = fram >= MGAST.manga && fram >= MGAST.storMer * medel;
  s.marknadGaster = medel + (fram - medel) * MGAST.minne;
  return stor;
}
marknadKrok.slut = (s, m) => {
  const vem = m.vem === undefined ? undefined : byId(s, m.vem);
  if (!storMarknad(s, m.fram ?? 0) || !vem || !alive(vem)) return;
  const namn = (m.fran ?? []).map(id => klanById(s, id)?.namn).filter((x): x is string => !!x), sak = namn.length > 1 ? `${namn.slice(0, -1).join(', ')} och ${namn[namn.length - 1]}` : namn[0] ?? 'grannbyarna';
  handelse(s, vem, 'marknad', undefined, sak);
  count(s, 'marknadBedrift');
};

// ---------- de kommer (TAKTER, i minutens takt) ----------
// varje grannby ger sig av så att dess gäster är framme MGAST.vantMin minuter innan marknaden öppnar: vägen från kanten (kantMot)
// till marknaden, den raka sträckan gånger MGAST.omvag, i gångfarten som gaMot använder (steg 16.1.164)
export function marknadAvfard(s: State, m: Marknad, k: Klan) {
  const ut = kantMot(s, k.id);
  if (!ut) return undefined;
  return m.t - Math.hypot(m.x - ut.x, m.y - ut.y) * MGAST.omvag / GANG.fart * SEC - MGAST.vantMin * MIN;
}
export function marknadsgasterKommer(s: State) {
  const m = s.marknad;
  if (!m?.gaster || m.kom === 1 || s.now >= m.slut) return; // kom = 1: en sparad by där alla redan skickat sina
  for (const k of klanerOf(s)) {
    const v = m.gaster[k.id], t = v ? marknadAvfard(s, m, k) : undefined;
    if (!v || t === undefined || s.now < t || (m.kom ?? []).includes(k.id)) continue;
    m.kom = [...(m.kom ?? []), k.id];
    const n = Math.floor(v + hash3(s.seed, Math.round(m.t / 1000), k.id, 0x6d62));
    for (let i = 0; i < n; i++) nyMarknadsgast(s, k, m);
  }
}
export function nyMarknadsgast(s: State, k: Klan, m: Marknad): Person | undefined {
  const r = s.varld?.rader?.find(q => q.nr === k.rad), ut = kantMot(s, k.id);
  if (!r || !ut) return undefined;
  const nr = (s.gastNr ?? 0) * 7919 + k.id, u = (i: number) => hash3(s.seed, nr, i, 0x6d63);
  const kp = kandIgen(s, k, q => q.roll === 'torg', u(0)); // grannbyn har inte fler personer än sitt folk (steg 14.2.6)
  if (kp === null) return undefined; // alla därifrån är redan här (steg 16.3.246)
  const sex = kp?.sex ?? (u(1) < 0.5 ? 'm' as const : 'k' as const);
  const p = nyGast(s, { id: nyttGastId(s), namn: kp?.namn ?? makeName(s, sex, 'klan'), sex, fodd: kp?.fodd ?? s.now - (ALDER.vuxen + 2 + u(2) * 30) * DAY, rad: { sort: 'torg', klan: k.id, hem: k.hem, hemRad: k.rad, fas: 'kommer' }, x: ut.x, y: ut.y, nyckel: nr });
  gastKommer(s, p);
  p.rest = Math.min(1, Math.max(0.1, p.rest - MGAST.vag * (k.dygn ?? 0))); // trött av vägen
  const g = p.gast!, sil = silverAv(r);
  let i = 0;
  const pack = packa(r, () => u(20 + i++), true);
  if (sil > 0) { pack.silver = (pack.silver ?? 0) + sil; radTar(r, 'silver', -sil); } // silvret ligger bland varorna (steg 16.3.121)
  if (Object.keys(pack).length) g.varor = pack;
  // sin plats kring marknadens mitt, som byborna (marknadVal)
  const a = Math.abs(p.id) * 2.4 % 6.28, rr = 1.5 + Math.abs(p.id) % 3, q = freeNear(s, m.x + Math.cos(a) * rr, m.y + Math.sin(a) * rr);
  g.vx = q.x; g.vy = q.y;
  ute.set(s, uteNu(s) + 1);
  count(s, 'marknadsgast');
  log(s, `${p.name} från ${k.namn} kommer till marknaden.`, 'move', [p.id]);
  return p;
}

// ---------- på marknaden (TAKTER, varje slag) ----------
// gästen som kommit fram byter med dem som redan står där, lika många byten var som en bybos besök
function framme(s: State, g: Person, m: Marknad) {
  m.fram = (m.fram ?? 0) + 1;
  if (g.gast?.klan !== undefined && !(m.fran ??= []).includes(g.gast.klan)) m.fran.push(g.gast.klan);
  for (const p of paMarknaden(s, m)) {
    if (p.gast) continue;
    let kvar = MARKNAD.byten - (p.task?.prog ?? 0);
    while (kvar > 0 && marknadKrok.byt(s, p, g) === 'byte') { kvar--; m.byten++; count(s, 'marknadByte'); if (p.task) p.task.prog = (p.task.prog ?? 0) + 1; }
  }
}
const gaHem = (p: Person) => { const g = p.gast!; g.fas = 'gar'; g.fri = undefined; g.path = undefined; g.pk = undefined; p.task = undefined; };
// hur många gäster från grannbyarna som är ute (steg 16.1.68): räknas upp när en kommer och om efter varje slag med gäster, så att
// slagen utan gäster inte kostar något. Det räknas fram ur folket första gången (en inläst by) och sparas inte
const ute = new WeakMap<State, number>();
const uteNu = (s: State) => { let n = ute.get(s); if (n === undefined) { n = s.people.filter(q => q.gast?.sort === 'torg' && gastLever(q)).length; ute.set(s, n); } return n; };
export const marknadsgasterUte = uteNu;
export function marknadsgastSteg(s: State, dtSec: number, events?: TalkEvent[]) {
  if (!uteNu(s)) return;
  const t0 = s.now - dtSec * SEC, alla = s.people.filter(q => q.gast?.sort === 'torg' && gastLever(q));
  let hem = 0;
  for (const p of alla) {
    const g = p.gast!, m = marknadOppen(s);
    if (g.fas === 'kommer') {
      if (!s.marknad || s.now >= s.marknad.slut) { gaHem(p); continue; } // marknaden är slut innan hen kom fram
      const kvar = gaMot(s, p, g.vx ?? s.marknad.x, g.vy ?? s.marknad.y, dtSec, t0);
      if (kvar < 0) gaHem(p);
      else if (kvar < MGAST.nara) { g.path = undefined; g.pk = undefined; if (m) { g.fas = 'pratar'; framme(s, p, m); } else g.fas = 'vantar'; } // framme för tidigt: hen väntar tills marknaden öppnar
    } else if (g.fas === 'vantar') {
      if (m) { g.fas = 'pratar'; framme(s, p, m); }
      else if (!s.marknad || s.now >= s.marknad.slut) gaHem(p);
      else gastFritidSteg(s, p, s.marknad, false, dtSec, t0, events); // fritid i byn tills marknaden öppnar (steg 16.1.165)
    } else if (g.fas === 'pratar') {
      if (!m) gaHem(p); // marknaden är slut
      else gastFritidSteg(s, p, m, true, dtSec, t0, events); // nära marknaden: står där, samtalar, går omkring, vilar och ser på
    } else if (!gastMatKrok.stannar(s, p)) { // räcker maten inte hem kan hen stanna (steg 16.3.558)
      const ut = kantMot(s, g.klan) ?? { x: W / 2, y: 0.5 };
      if (gaMot(s, p, ut.x, ut.y, dtSec, t0) < 0.5) { count(s, 'marknadsgastHem'); gastHemIgen(s, p); hem++; }
    }
  }
  ute.set(s, alla.length - hem);
}
