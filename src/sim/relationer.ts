import { honom } from './ord';
import { personHand, personNara } from './personlogg';
import { upplev } from './uppvaxt';
import { ALDER, REL, ageOf, count, getRel, isKin, isParent, living, log, personLikhet, relKey } from './folk';
import { Act, DAY, HOUR, Person, Rel, SKILLS, SamtalPost, Skill, State, fragMinne } from './typer';
import { balans } from './balans';
import { clamp } from './slump';
import { ACTS } from './handlingar';
import { notis } from './notiser';
import { kronikaBer, loggBer } from './berattelser';
import { FEST, festKvall, nyRitual } from './kultlatt';
import { dampning } from './rykten';
import { tanke } from './tankar';
import { SED_LIST, drar, vana } from './seder';
import { sedOppen } from './styre';
import { TIMMINNEN } from './timminne';

// ---------- balanstal (regel 8) ----------
// Relationstyperna (steg 3.1.1, "Relationstyper" i designdokumentet). Relationen (op) går från -100 till 100; vän, nära vän,
// ovän och par står i REL (folk.ts). Typerna räknas om en gång i timmen ur relationerna, så att de blir lika i alla lägen
//
// Ur den långa kodkartan (steg 16.1.47):
// Relationstyperna (steg 3.1.1): registret `RELATIONER` (gift, par, bästa vän, nära vän, vän, mentor, lärling, rival,
// ovän, ärkefiende: namn, symbol i ikoner.ts, `har` och `varfor`), `relTyper(s, p, q)` för personrutans relationsflik
// och blocket `RELT` (system 'relationer'). `stepRelationer` (en gång i timmen i steg.ts, utan slump) räknar om `p.bast`
// (ömsesidigt), `p.arke`, äktenskapet (`r.gift`, efter `r.par` som sätts i `pair`), `p.rivaler`/`p.rivalom` och
// `p.mentor`/`p.mentorSk` (efter `r.lart`, som `lartUt` räknar i minne.ts och teknik.ts), skriver det nya i loggen och
// räknar det (`gift`, `skilsmassa`, `bastaVan`, `arkefiende`, `rival`, `mentor`). Det typerna gör läses av de andra
// systemen: samtalspartnern, grälen och skilsmässans gräns (`skiljGrans`) i samtal.ts, att berätta och lära ut i
// minne.ts och teknik.ts, att dela som familj och aldrig ge till ärkefienden i behov.ts (`isFamily`, `willing`,
// `victimOf`), sorgen i liv.ts, arbetet bredvid (`bredvidVikt` i bestWork) och platsen vid elden (`sittPlatser`) i
// val.ts, rivalens flit i `workRate` (ekonomi.ts) och övningen bredvid mentorn i workStep (steg.ts). Scenariot
// `relationer`
export const RELT = balans('relationer', {
  tranaNara: 5, tranaOp: 0.5, edOp: 3, // de som tränar inom tranaNara rutor från varandra när ett pass är klart, och de som svurit samma hersir trohet, kommer varandra så mycket närmare (steg 16.1.132)
  brollopOp: 10, // efter ett bröllop står brudens och brudgummens familjer (föräldrar och syskon) varandra så mycket närmare, var och en i den ena familjen med var och en i den andra
  bastaVan: 80, // bästa vän: den man står närmast utom partnern, om relationen är över detta och den andra har en tillbaka ...
  bastaSlut: 65, // ... och vänskapen håller så länge den är över detta
  arke: -80, // ärkefiende: den man hatar mest, om relationen är under detta ...
  arkeSlut: -60, // ... tills den blir bättre än detta
  giftDygn: 14, // ett par som varit tillsammans så här många dygn och fortfarande är goda vänner (REL.van) gifter sig
  skiljGift: -45, // ett gift par skiljer sig först under detta (ett par som inte är gift går isär under REL.gral)
  skiljTanke: 2, // en skilsmässa tar så här mycket hårdare och längre än när ett par går isär (SAMTAL.skiltTanke)
  giftSorj: 1.4, // den som var gift sörjer så här mycket mer och längre (LIV.sorjPartner)
  bastSorj: -0.22, bastSorjDygn: 1.5, // den som miste sin bästa vän sörjer så här mycket i så här många dygn
  naraSorj: 1.3, // en nära vän (REL.naraVan) saknar så här mycket mer och längre än en vän (LIV.saknar)
  rivalRom: 30, // två som båda har romans över detta med samma person är rivaler
  rivalFlit: 0.06, // den som har en rival med samma yrke arbetar så här mycket mer (andel) i yrkets arbete
  rivalGral: 0.1, // två rivaler grälar med så här mycket större chans
  rivalGe: 0.5, // och ger varandra så här mycket av det de annars skulle ge
  arkeGral: 0.8, // med sin ärkefiende grälar man nästan varje gång
  arkeStjal: 3, // och tar hellre av hen (vikten när man tar ur andras förråd)
  mentorAlder: 20, // mentorn är minst så här gammal och den unga yngre (ALDER.fullvuxen)
  mentorSkill: 4, // mentorn är så här mycket bättre i en färdighet (0–20) ...
  mentorLart: 6, // ... och har lärt den unga något så här många gånger
  mentorKlar: 1, // mentorskapet slutar när den unga är så här nära mentorn i färdigheten, eller relationen är under REL.vanOrd
  mentorLar: 2, // mentorn lär ut med så här mycket större chans
  mentorOvning: 1.3, // den unga lär sig så här mycket fortare i arbetet bredvid sin mentor
  mentorNara: 6, // "bredvid": så här nära (rutor)
  // vem man pratar med: tillägg till vikten (SAMTAL.valOp och valPartner)
  valBast: 1.2, valMentor: 0.5,
  bastBerattar: 1.5, // man berättar så här mycket mer för sin bästa vän
  // arbete och plats: arbetet som den bästa vännen eller mentorn gör väger så här mycket mer, och det en ovän gör mindre
  bastArbete: 1.15, mentorArbete: 1.2, ovanArbete: 0.85,
  bastSitt: 0.6, // vid elden sätter man sig bredvid sin bästa vän med den här chansen
  ovanAvstand: 1.5, // och inte närmare en ovän än så här (rutor)
  // likheten (similarity, steg 16.3.346): vikterna för personligheten, värderingarna och intressena i snittet
  likPerson: 0.5, likVarde: 0.3, likIntresse: 0.2,
  likTro: 0.5, // tron är så stor del av värderingarna, sederna resten
  likYrke: 0.5, // yrket är så stor del av intressena, fritidens vanor resten
  likFritid: 1, // den som har minst så här många timmar av vanor på fritiden har intressen att jämföra
});

// ---------- likheten (steg 16.3.346) ----------
// Hur lika två är, ett vägt snitt av tre delar på samma skala, från LIK_OLIKA (skiljer sig i allt) till 1 (lika): personligheten
// (folk.ts), värderingarna (hur nära deras egen dragning ligger i sederna byn har öppna, och om de har samma tro) och
// intressena (yrket och vad fritiden går till). Det en av dem saknar, som ett barns yrke eller tro, räknas inte in
const LIK_OLIKA = -0.9;
const lik = (del: number) => LIK_OLIKA + (1 - LIK_OLIKA) * del; // del: 0 = helt olika, 1 = lika
// snittet av delarna som finns
function snitt(delar: readonly (readonly [vikt: number, v: number | undefined])[]) {
  let v = 0, tot = 0;
  for (const [w, x] of delar) if (x !== undefined) { v += w * x; tot += w; }
  return tot > 0 ? v / tot : undefined;
}
function sedLikhet(s: State, a: Person, b: Person) {
  const da = drar(s, a), db = drar(s, b);
  let d = 0, n = 0;
  for (const k of SED_LIST) if (sedOppen(s, k)) { d += Math.abs(clamp(da[k], -1, 1) - clamp(db[k], -1, 1)); n++; }
  return n ? lik(1 - d / (2 * n)) : undefined;
}
// det man gör på fritiden: handlingarna i raderna i FRITID, utom sömnen. val.ts fyller i raderna, för att filerna inte ska vänta på varandra när de läses in
export const fritidKrok = { akt: (): readonly Act[] => [] };
let fritidActs: Act[] | undefined;
const fritidVanor = () => fritidActs ??= [...new Set(fritidKrok.akt())].filter(k => !ACTS[k].sover);
// så stor del av fritiden de lägger på samma vanor
function fritidLikhet(a: Person, b: Person) {
  const va = fritidVanor().map(k => vana(a, k)), vb = fritidVanor().map(k => vana(b, k));
  const ta = va.reduce((x, y) => x + y, 0), tb = vb.reduce((x, y) => x + y, 0);
  if (ta < RELT.likFritid || tb < RELT.likFritid) return undefined;
  return lik(va.reduce((x, v, i) => x + Math.min(v / ta, vb[i] / tb), 0));
}
const samma = (x: string | number | undefined, y: string | number | undefined) => x === undefined || y === undefined ? undefined : lik(x === y ? 1 : 0);
export function likhetNu(s: State, a: Person, b: Person) {
  return snitt([
    [RELT.likPerson, personLikhet(a, b)],
    [RELT.likVarde, snitt([[1 - RELT.likTro, sedLikhet(s, a, b)], [RELT.likTro, samma(a.tro, b.tro)]])],
    [RELT.likIntresse, snitt([[RELT.likYrke, samma(a.tag, b.tag)], [1 - RELT.likYrke, fritidLikhet(a, b)]])],
  ])!;
}
// likheten i samtalen, räknad högst en gång per timme och par. Bara simuleringen frågar här: gränssnittet frågar likhetNu, så att
// det spelaren tittar på aldrig avgör när talet räknas
const likMinne = fragMinne<{ h: number; m: Map<string, number> }>();
TIMMINNEN.likhet = { ut: s => { const c = likMinne.get(s); return c && { h: c.h, m: [...c.m] }; }, in: (s, v) => { const o = v as { h: number; m: [string, number][] }; likMinne.set(s, { h: o.h, m: new Map(o.m) }); } };
export function similarity(s: State, a: Person, b: Person) {
  const h = Math.floor(s.now / HOUR), k = relKey(a.id, b.id);
  let c = likMinne.get(s);
  if (c?.h !== h) likMinne.set(s, c = { h, m: new Map() });
  let v = c.m.get(k);
  if (v === undefined) c.m.set(k, v = likhetNu(s, a, b));
  return v;
}

// ---------- registret ----------
// en rad per relationstyp: om p och q har den (en relation kan ha flera), varför (texten när man trycker på symbolen) och
// symbolen (ikoner.ts). Raderna står i den ordning symbolerna visas. Typerna som ändras räknas och skrivs i loggen i
// stepRelationer nedan; vänskap och ovänskap loggas i samtalen (samtal.ts)
export interface RelTyp { namn: string; ikon: string; har: (s: State, p: Person, q: Person, r: Rel) => boolean; varfor: (s: State, p: Person, q: Person, r: Rel) => string }
const dygnSedan = (s: State, t: number) => Math.max(0, Math.floor((s.now - t) / DAY));
export const RELATIONER: Record<string, RelTyp> = {
  gift: { namn: 'Gifta', ikon: 'r_gift', har: (_s, p, q, r) => p.partner === q.id && r.gift !== undefined, varfor: (s, _p, _q, r) => `Gifta sedan ${dygnSedan(s, r.gift!)} år. Ett äktenskap håller mer än ett par och sörjs mer.` },
  par: { namn: 'Par', ikon: 'r_par', har: (_s, p, q, r) => p.partner === q.id && r.gift === undefined, varfor: (s, _p, _q, r) => `Tillsammans${r.par !== undefined ? ` i ${dygnSedan(s, r.par)} år` : ''}. Efter ${RELT.giftDygn} år gifter de sig om de fortfarande är goda vänner.` },
  bastaVan: { namn: 'Bästa vän', ikon: 'r_bast', har: (_s, p, q) => p.bast === q.id, varfor: (_s, p, q) => `${q.name} är den ${p.name} står närmast, och tvärtom. De arbetar och sitter gärna bredvid varandra, delar med sig som till släkt och berättar mer för varandra.` },
  naraVan: { namn: 'Nära vän', ikon: 'r_naravan', har: (_s, p, q, r) => r.op > REL.naraVan && p.bast !== q.id && p.partner !== q.id, varfor: () => 'mycket goda vänner, med djupa samtal, gåvor och lån.' },
  van: { namn: 'Vän', ikon: 'r_van', har: (_s, p, q, r) => r.op > REL.vanOrd && r.op <= REL.naraVan && p.partner !== q.id, varfor: () => 'Vänner: de pratar gärna och hjälper varandra.' },
  mentor: { namn: 'Mentor', ikon: 'r_mentor', har: (_s, p, q) => q.mentor === p.id, varfor: (_s, p, q) => `${p.name} är mentor för ${q.name} i ${skillNamn(q.mentorSk)}: lär ut mer, och ${q.name} arbetar gärna bredvid och lär sig fortare där.` },
  larling: { namn: 'Lärling', ikon: 'r_larling', har: (_s, p, q) => p.mentor === q.id, varfor: (_s, p, q) => `${q.name} är mentor för ${p.name} i ${skillNamn(p.mentorSk)}, tills ${p.name} har kommit ikapp.` },
  rival: { namn: 'Rival', ikon: 'r_rival', har: (_s, p, q) => !!p.rivaler?.includes(q.id), varfor: (_s, p, q) => p.rivalom && p.rivalom === q.tag // bara rivaler om yrket får fliten (rivalFlit)
    ? `Båda är ${p.rivalom.toLowerCase()} och tävlar i det. De arbetar lite hårdare, grälar oftare och ger varandra mindre.`
    : 'De vill ha samma person. De grälar oftare och ger varandra mindre.' },
  fiende: { namn: 'Ovän', ikon: 'r_fiende', har: (_s, p, q, r) => r.op < REL.ovan && p.arke !== q.id, varfor: () => 'Ovänner: de undviker att arbeta och sitta nära varandra och grälar när de möts.' },
  arke: { namn: 'Ärkefiende', ikon: 'r_arke', har: (_s, p, q) => p.arke === q.id, varfor: (_s, p, q) => `Den ${p.name} hatar mest. De grälar nästan varje gång de möts, ${p.name} ger ${q.name} aldrig något och tar hellre av ${honom(q)}.` },
};
export const SKILL_ORD: Record<Skill, string> = { samla: 'samlande', jakt: 'jakt', fiske: 'fiske', ved: 'vedhuggning', hantverk: 'hantverk', berattande: 'berättande', matlagning: 'matlagning', narstrid: 'närstrid', traff: 'träffsäkerhet', skaldskap: 'skaldskap', handel: 'handel', lakekonst: 'läkekonst', odling: 'odling', skotsel: 'djurskötsel', smide: 'smide', krukmakeri: 'krukmakeri', vavning: 'vävning', somnad: 'sömnad' };
const skillNamn = (k?: Skill) => k ? SKILL_ORD[k] : 'något';
// relationstyperna mellan p och q, i registrets ordning
export const relTyper = (s: State, p: Person, q: Person) => { const r = s.rels[relKey(p.id, q.id)]; return r ? Object.entries(RELATIONER).filter(([, t]) => t.har(s, p, q, r)).map(([id, t]) => ({ id, ...t })) : []; };

// ---------- frågor från andra system ----------
export const arBast = (a: Person, b: Person) => a.bast === b.id;
export const arArke = (a: Person, b: Person) => a.arke === b.id || b.arke === a.id;
export const arRivaler = (a: Person, b: Person) => !!a.rivaler?.includes(b.id);
export const arMentor = (m: Person, ung: Person) => ung.mentor === m.id;
// gränsen där ett par går isär: ett gift par håller mer
export const skiljGrans = (r: Rel) => r.gift !== undefined ? RELT.skiljGift : REL.gral;
// det relationen minns (steg 3.9.6), som berättas när man trycker på relationen i personrutan (relationText i berattelser.ts)
// bara en relation som finns: att skapa en ny drar ur slumpen (getRel) och skulle ändra byns utveckling
export function minnsRel(s: State, a: Person, b: Person, k: 'gral' | 'slag' | 'lek' | 'sida' | 'tranat' | 'ed' | 'forson' | 'delat' | 'brollop') { const r = s.rels[relKey(a.id, b.id)]; if (!r) return; const m = r.minns ??= {}; m[k] = (m[k] ?? 0) + 1; }
// a och b har gjort något ihop som binder (tränat nära varandra, svurit samma ed, steg 16.1.132; gått igenom samma motgång, steg 16.3.343): relationen minns det och blir op bättre
export function narmare(s: State, a: Person, b: Person, k: 'tranat' | 'ed' | 'delat' | 'brollop', op: number) { const r = getRel(s, a, b); r.op = clamp(r.op + op, -100, 100); minnsRel(s, a, b, k); }
// ett samtal till i relationens logg (steg 16.3.344): är den full tränger det nya undan det som ändrade tycket minst (också sig
// själv), men det första samtalet står alltid kvar
export function minnsSamtal(r: Rel, x: SamtalPost) {
  const l = r.logg ??= [];
  l.push(x);
  if (l.length <= REL.loggMax) return;
  let minst = 1;
  for (let i = 2; i < l.length; i++) if (Math.abs(l[i].d) < Math.abs(l[minst].d)) minst = i;
  l.splice(minst, 1);
}
// bröllopet mellan a och b är slut (kult.ts): deras familjer, föräldrarna och syskonen som lever i byn, kommer varandra närmare
export function familjerNarmare(s: State, a: Person, b: Person) {
  const fam = (p: Person) => living(s).filter(q => q !== p && isKin(p, q) && !isParent(p, q));
  const fa = fam(a), fb = fam(b).filter(q => !fa.includes(q)); // den som är släkt med båda hör redan till båda familjerna
  for (const p of fa) for (const q of fb) narmare(s, p, q, 'brollop', RELT.brollopOp);
}
export function minnsGava(s: State, g: Person, m: Person) { const r = s.rels[relKey(g.id, m.id)]; if (!r) return; const x = r.minns ??= {}; (x.gav ??= [0, 0])[g.id < m.id ? 0 : 1]++; }
// den äldre lärde den yngre något i ett samtal (minne.ts och teknik.ts): räknas mot mentorskapet
export function lartUt(s: State, a: Person, b: Person) { if (ageOf(a, s.now) > ageOf(b, s.now)) { const r = getRel(s, a, b); r.lart = (r.lart ?? 0) + 1; } }
// hur mycket mer en handling väger för p när den bästa vännen, mentorn eller en ovän gör den just nu
export function bredvidVikt(s: State, p: Person, act: string, ppl: Person[]) {
  let f = 1;
  for (const q of ppl) {
    if (q === p || !q.task || (ACTS[q.task.act].arbete ?? q.task.act) !== act) continue; // samma arbete: också fälla och hugga är vedarbete (workStep i steg.ts)
    if (p.bast === q.id) f *= RELT.bastArbete;
    if (p.mentor === q.id) f *= RELT.mentorArbete;
    if (p.arke === q.id || (s.rels[relKey(p.id, q.id)]?.op ?? 0) < REL.ovan) f *= RELT.ovanArbete;
  }
  return f;
}

// ---------- en gång i timmen ----------
// bästa vänner (ömsesidigt), ärkefiender, äktenskap, rivaler och mentorer räknas om ur relationerna. Det nya skrivs i loggen
// och räknas i byns statistik. Ingen slump, så det blir likadant i det levande läget och i ikappräkningen
export function stepRelationer(s: State) {
  const ppl = living(s), byId = new Map(ppl.map(p => [p.id, p]));
  const rel = (a: Person, b: Person) => s.rels[relKey(a.id, b.id)];
  // bästa vän: den högsta relationen utom partnern och föräldrar och barn; den man redan har håller till bastaSlut
  const topp = new Map<Person, Person | undefined>();
  for (const p of ppl) {
    let best: Person | undefined, bv = -Infinity;
    for (const q of ppl) {
      if (q === p || p.partner === q.id || isParent(p, q) || isParent(q, p)) continue;
      const r = rel(p, q); if (!r) continue;
      const v = r.op + (p.bast === q.id ? RELT.bastaVan - RELT.bastaSlut : 0);
      if (v > RELT.bastaVan && v > bv) { bv = v; best = q; }
    }
    topp.set(p, best);
  }
  for (const p of ppl) {
    const q = topp.get(p), ny = q && topp.get(q) === p ? q.id : undefined;
    if (ny !== undefined && p.bast !== ny && p.id < ny) {
      const r = rel(p, q!)!; count(s, 'bastaVan');
      if (!(r.flags & 8)) { r.flags |= 8; const g = r.minns?.gav; loggBer(s, 'l_bastaVanner', p.id * 997 + ny, { namn: p.name, med: q!.name, rival: !!(r.flags & 4), ovanForr: !!(r.flags & 2), barnBada: ageOf(p, s.now) < ALDER.vuxen && ageOf(q!, s.now) < ALDER.vuxen, partner: p.partner !== undefined, gavBada: !!g?.[0] && !!g?.[1] }, 'rel', [p.id, ny]); } // steg 15.1.117
      personHand(s, p, 'relation', `Blev bästa vän med ${q!.name}.`, 'gott'); personHand(s, q!, 'relation', `Blev bästa vän med ${p.name}.`, 'gott'); // steg 9.2.107
      upplev(s, p, 'bastaVan', q!.name); upplev(s, q!, 'bastaVan', p.name); // barn minns sin bästa vän (steg 3.1.2)
    }
    p.bast = ny;
  }
  // ärkefiende: den man hatar mest (behöver inte vara ömsesidigt)
  for (const p of ppl) {
    let worst: Person | undefined, wv = Infinity;
    for (const q of ppl) {
      if (q === p) continue;
      const r = rel(p, q); if (!r) continue;
      const v = r.op - (p.arke === q.id ? RELT.arkeSlut - RELT.arke : 0);
      if (v < RELT.arke && v < wv) { wv = v; worst = q; }
    }
    if (worst && p.arke !== worst.id) { count(s, 'arkefiende'); loggBer(s, 'l_arke', p.id * 997 + worst.id, { namn: p.name, om: worst.name, hans: p.sex === 'm' ? 'hans' : 'hennes', omsesidig: worst.arke === p.id, forr: !!((rel(p, worst)?.flags ?? 0) & 1), slag: !!rel(p, worst)?.minns?.slag, kin: isKin(p, worst) }, 'rel', [p.id, worst.id]); }
    p.arke = worst?.id;
  }
  // äktenskap: ett par som varit tillsammans giftDygn dygn och fortfarande är goda vänner
  for (const p of ppl) {
    const q = byId.get(p.partner ?? -1); if (!q || p.id > q.id) continue;
    const r = getRel(s, p, q);
    r.par ??= s.now; // par från äldre sparfiler räknas härifrån
    if (r.gift === undefined && s.now - r.par >= RELT.giftDygn * DAY && r.op > REL.van) {
      r.gift = s.now; count(s, 'gift');
      log(s, `${p.name} och ${q.name} har gift sig.`, 'rel', [p.id, q.id]); notis(s, 'par', `${p.name} och ${q.name} har gift sig.`, [p.id, q.id], undefined, { ton: 'gott' });
      personNara(s, p, `${p.name} och ${q.name} har gift sig.`, [q.id], 'gott'); personNara(s, q, `${p.name} och ${q.name} har gift sig.`, [p.id], 'gott'); // steg 9.2.107
      kronikaBer(s, 'k_gift', p.id, { a: p.name, b: q.name }); // till berättelsen om tiden borta (steg 5.4.4)
      nyRitual(s, 'brollop', { om: [p.id, q.id], namn: `Bröllopet mellan ${p.name} och ${q.name}`, fran: festKvall(s.now, FEST.brollopFore) }); // på kvällen (steg 8.5.13), utlyst i förväg (steg 10.7.28)
      tanke(p, 'gifte', s.now, { namn: q.name }); tanke(q, 'gifte', s.now, { namn: p.name });
    }
  }
  // rivaler: samma yrke (inte dagdrivare) och inte vänner, eller romans med samma person. De slutar när de blir vänner
  const romans = new Map<Person, Person[]>();
  for (const p of ppl) for (const q of ppl) { if (q !== p && (rel(p, q)?.rom ?? 0) > RELT.rivalRom) (romans.get(p) ?? romans.set(p, []).get(p)!).push(q); }
  const vuxen = (p: Person) => ageOf(p, s.now) >= ALDER.vuxen;
  for (const p of ppl) {
    const fore = p.rivaler ?? [], nu: number[] = []; let om: string | undefined;
    if (vuxen(p)) for (const q of ppl) {
      if (q === p || !vuxen(q) || p.partner === q.id) continue;
      const r = rel(p, q), op = r?.op ?? 0, yrke = !!p.tag && p.tag === q.tag && p.tag !== 'Dagdrivare';
      const karlek = !!romans.get(p)?.some(c => c !== q && romans.get(q)?.includes(c));
      if ((yrke || karlek) && op <= (fore.includes(q.id) ? REL.van : REL.vanOrd)) { nu.push(q.id); if (yrke) om = p.tag; }
    }
    for (const id of nu) if (!fore.includes(id) && p.id < id) {
      const q = byId.get(id)!, r = getRel(s, p, q); count(s, 'rival');
      if (!(r.flags & 4)) { const yrke = !!p.tag && p.tag === q.tag && p.tag !== 'Dagdrivare' ? p.tag.toLowerCase() : undefined, karlek = romans.get(p)?.find(c => c !== q && romans.get(q)?.includes(c))?.name; // vad de tävlar om, för just det paret (steg 15.1.117)
        loggBer(s, 'l_rivaler', p.id * 997 + id, { namn: p.name, med: q.name, yrke, karlek, forr: !!(r.flags & 1) }, 'rel', [p.id, id]); r.flags |= 4; }
    }
    p.rivaler = nu.length ? nu : undefined; p.rivalom = om;
  }
  // mentor: en vuxen som är mycket bättre i en färdighet än en ung, har lärt hen många gånger och är god vän med hen.
  // Slutar när den unga kommit ikapp eller relationen blir sämre. Den som lärt hen mest blir mentor
  for (const ung of ppl) {
    const m = byId.get(ung.mentor ?? -1);
    if (m && ung.mentorSk && ageOf(ung, s.now) < RELT.mentorAlder && m.skill[ung.mentorSk] - ung.skill[ung.mentorSk] > RELT.mentorKlar && (rel(m, ung)?.op ?? 0) > REL.vanOrd) continue;
    ung.mentor = undefined; ung.mentorSk = undefined;
    if (ageOf(ung, s.now) >= RELT.mentorAlder || ageOf(ung, s.now) < ALDER.lar) continue;
    let best: Person | undefined, bl = 0, bsk: Skill | undefined;
    for (const q of ppl) {
      if (q === ung || ageOf(q, s.now) < RELT.mentorAlder) continue;
      const r = rel(q, ung); if (!r || (r.lart ?? 0) < RELT.mentorLart || r.op <= REL.van) continue;
      const l = r.lart! * dampning(s, ung, q.id, 'mentor'); if (l <= bl) continue; // den man tror är en lögnare väljer man ogärna (steg 10.8.4)
      let sk: Skill | undefined, d = RELT.mentorSkill;
      for (const k of SKILLS) if (k !== 'narstrid' && k !== 'traff' && q.skill[k] - ung.skill[k] >= d) { d = q.skill[k] - ung.skill[k]; sk = k; }
      if (sk) { best = q; bl = l; bsk = sk; }
    }
    if (best && bsk) {
      ung.mentor = best.id; ung.mentorSk = bsk; count(s, 'mentor');
      log(s, `${best.name} har blivit mentor för ${ung.name} i ${skillNamn(bsk)}.`, 'rel', [best.id, ung.id]);
      upplev(s, ung, 'mentor', `${best.name} i ${skillNamn(bsk)}`);
    }
  }
}
