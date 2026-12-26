import { talaForSed } from './seder';
import { fraktionSamtal } from './rost';
import { personHand } from './personlogg';
import { barnTill, upplev } from './uppvaxt';
import { ALDER, REL, ageOf, alive, budTillfalle, byId, count, franMitt, getRel, isKin, living, log, stat } from './folk';
import { blocked, gridOf } from './byggnad';
import { tileOf } from './mark';
import { sittAt, stationAt } from './stationer';
import { berattaBrist } from './naring';
import { moodOf } from './humor';
import { clamp, pickViktat, rnd } from './slump';
import { DAY, HOUR, Person, Rel, SEC, State, inMap } from './typer';
import { pair } from './varld';
import { share } from './minne';
import { askForGift } from './behov';
import { ACTS } from './handlingar';
import { balans } from './balans';
import { trangselVid } from './trangsel';
import { RELT, arArke, arBast, arMentor, arRivaler, minnsRel, minnsSamtal, similarity, skiljGrans } from './relationer';
import { tankePa } from './teknik';
import { lonTankbar } from './lon';
import { AMNEN, BERATT, loggBer, samtalAmne, samtalBorjar } from './berattelser';
import { ganger } from './ord';
import { gastPredika, predika, skalaV, troOf } from './religion';
import { tystISporten } from './sport';

// ---------- balanstal (regel 8) ----------
// Samtalen: vem man pratar med, vilket slags samtal det blir, hur det går och vad det ger, och humöret. Relationen (op) går från
// -100 till 100 och humöret från 0 till 1 (gränserna för relationen, REL, står i folk.ts, åldern för flirt i ALDER)
export const samtalskrok: ((s: State, a: Person, b: Person) => void)[] = []; // det som också berättas i ett samtal
export const SAMTAL = balans('samtal', {
  lagTanke: 0.5, // lag kommer man på hälften så fort som ledarskap, när man redan kan det
  lonTanke: 0.5, // lön likaså, när byn tagit in nog i skatt
  radie: 4, // så nära (rutor) måste två vara för att prata, utan en hel vägg mellan sig (steg 10.2.16)
  ensamSek: 60, // den som har gått för att samtala och inte har någon att prata med så här länge (sekunder) slutar (steg 10.2.16)
  // den som väljer att samtala går fram till någon (steg 4.5.6.7): bland dem som gör något socialt inom sokR rutor från platsen
  // man skulle gått till, och ställer sig isar rutor från hen; när samtalet är slut går man isarGa rutor åt andra hållet och
  // står där isarTid sekunder innan man gör något annat
  sokR: 10,
  isar: 1,
  isarGa: 2,
  isarTid: 60,
  // vem man pratar med: vikten är 1 + op / valOp + kemi * valKemi + valPartner för partnern, minst valMin
  valMin: 0.1,
  valOp: 40,
  valKemi: 0.5,
  valPartner: 1.5,
  // vilket slag det blir, i den ordningen: gräl (dåligt humör eller osams), berättelse, flirt, tröst, djupt samtal, skämt, småprat
  gralHumor: 0.2, // är humöret lägre än så här grälar man ofta ...
  gralHumorChans: 0.08, // ... med så här stor chans
  // försoningen (steg 16.1.180): två osams (under REL.osams) som båda har humöret över forsonHumor och inte grälat på forsonTim timmar
  // försonas med chansen empatin / forsonEmpati. Varje slag och varje gång den ena talat illa om den andra drar forsonMinne från ut.
  // Går det bra stiger relationen vForson · (ut + like) + forsonOp och båda får tanken Blev sams med; annars blir det ett gräl
  vForson: 3, forsonHumor: 0.45, forsonTim: 2, forsonEmpati: 40, forsonMinne: 0.3, forsonOp: 10, forsonTanke: 0.06, forsonTankeTim: 6,
  forsonSed: 0.5, // chansen gånger 1 − forsonSed × seden Fejd–Förlikning (fejd, −1 till 1) (steg 16.1.181) ...
  forsonTro: 0.5, // ... och gånger 1 + forsonTro för den vars tro står över 70 på skalan förlåta
  humorGralDel: 0.4, // ett gräl som bara kom av humöret (inte av relationen, en rival eller ärkefienden) sänker relationen så här stor del (steg 16.1.178)
  gralAgg: 0.5, // chanserna att gräla gånger 1 + gralAgg × (aggressionen − 10) / 10, minst gralAggMin (steg 3.7.6)
  gralAggMin: 0.3,
  gralOsamsChans: 0.05, // är man osams (under REL.gral) grälar man med så här stor chans. Det var 0,5 före steg 2.12.6: ett gräl
  // drog ner relationen under gränsen, och sedan blev det mest gräl tills alla i byn var ovänner (-100) och inga nya par blev till
  flirtBas: 0.12, // chansen att det blir flirt: flirtBas + romans / flirtRom, och flirtKemi mer om kemin är över flirtKemiGr
  flirtRom: 250,
  flirtKemiGr: 0.3,
  flirtKemi: 0.08,
  flirtKar: 0.5, // chansen att flirta gånger 1 + flirtKar × (karisman hos den som flirtar − 10) / 10, minst flirtMin (steg 16.3.342)
  flirtMin: 0.3,
  trostHumor: 0.35, // den andra har lägre humör än så här: man tröstar med chansen empati / trostEmpati
  trostEmpati: 25,
  djuptChans: 0.3, // är man goda vänner (över REL.van) blir det ett djupt samtal med så här stor chans
  skamtChans: 0.25, // annars ett skämt med så här stor chans, annars småprat
  // hur samtalet går (ut): kemi * utKemi + likhet * utLikhet + empatin hos båda / utEmpati - utAvdrag + (slump - 0,5) * utBrus
  utKemi: 1.1,
  utLikhet: 0.7,
  utEmpati: 40,
  utAvdrag: 0.55,
  utBrus: 1.4,
  slaktUt: 0.35, // släkt går det så här mycket bättre för
  charmDiv: 15, // charmen hos den andra (vanCharm, 0 till 20) ger (charm - 8) / charmDiv till vänskapen (like)
  // karisman och skönheten påverkar både vänskapen och förälskelsen, men olika mycket (steg 16.3.338): vikterna i var och en
  // blir 1 tillsammans, så att den som har lika mycket av båda får just det talet
  vanKarisma: 0.75, vanSkonhet: 0.25, // i vänskapen (vanCharm)
  romKarisma: 0.25, romSkonhet: 0.75, // i förälskelsen (romCharm)
  // vad ett samtal ger: relationen ändras med vikten gånger (ut + like), där like är charmen. Vikten per slag (SAMTALSSLAG nedan):
  vSmaprat: 1,
  vSkamt: 1.6,
  vDjupt: 2.6,
  vTrost: 2.2,
  vBerattelse: 1.2,
  vFlirt: 1,
  skamtOvan: 1.2, // ett skämt som faller dåligt (ut under noll) gör det så här mycket värre
  gralOp: 3, // ett gräl sänker relationen med gralOp + slump * gralSpann ...
  gralSpann: 3,
  gralTankeEgen: 0.08, // ... och den som började mår så här mycket sämre i gralTim timmar, den andra gralTankeAndra
  gralTankeAndra: 0.1,
  gralTim: 6,
  trostMin: -0.3, // en tröst där ut + like (like: charmen, ovan) är över detta gör den tröstade gladare ...
  trostTanke: 0.08, // ... så här mycket i trostTim timmar
  trostTim: 4,
  skaldLar: 0.5, // ... och skaldskapen (steg 4.3.2.5) med skaldLar gånger lika mycket
  berattaLar: 0.04, // en berättelse övar berättande med berattaLar * (berattaInt + intelligens / berattaDiv)
  berattaInt: 0.5,
  berattaDiv: 20,
  ledTanke: 240, // ett samtal (inte gräl) får den vuxna att tänka på ledarskap i så här många sekunder (steg 3.5.1, teknik.ts)
  flirtAtt: 20, // attraktionen är den andras dragning (romCharm, 0 till 20) / flirtAtt, och romansen ökar med (ut + attraktion) * flirtRomOk
  flirtRomOk: 4,
  umgange: 0.06, // båda blir så här mycket mer sociala av ett samtal
  gavaMin: -0.5, // frågar man efter en gåva (mat, ved, redskap) om ut + like är över detta
  skiltRom: 10, // romansen är så här stor efter en separation ...
  skiltTanke: 0.15, // ... och båda mår så här mycket sämre i skiltDygn dygn
  skiltDygn: 1,
});

// ---------- samtalens slag (registret) ----------
// Vilket slag det blir väljs i converse, i den ordning som står i SAMTAL. v = vikten: relationen ändras med v gånger (ut + like).
// dela = talet i MINNE (minne.ts) som gör att man berättar mer om platser. lar = talet i TEKTAL (teknik.ts) som är chansen att
// lära ut en teknik; saknas det gäller larChans. Pratbubblans färg står i ui/manniskor.ts
export interface SamtalDef { v: number; dela?: 'delaBerattelse' | 'delaDjupt'; lar?: 'larChansBra' }
const SLAG = {
  'småprat': { v: SAMTAL.vSmaprat },
  'skämt': { v: SAMTAL.vSkamt },
  'djupt samtal': { v: SAMTAL.vDjupt, dela: 'delaDjupt', lar: 'larChansBra' },
  'tröst': { v: SAMTAL.vTrost },
  'berättelse': { v: SAMTAL.vBerattelse, dela: 'delaBerattelse', lar: 'larChansBra' },
  'flirt': { v: SAMTAL.vFlirt },
  'gräl': { v: 0 },
  'försoning': { v: SAMTAL.vForson }, // steg 16.1.180
} satisfies Record<string, SamtalDef>;
export type Samtalsslag = keyof typeof SLAG;
export const SAMTALSSLAG: Record<Samtalsslag, SamtalDef> = SLAG;

// ---------- samtal ----------
// vikten för att välja b att samtala med: relationen, kemin, partnern, bästa vännen och mentorn
// Ett barn väljer mer sällan den som barnet eller föräldrarna tror är våldsam (steg 10.8.4)
export const valVikt = (s: State, a: Person, b: Person) => { const r = getRel(s, a, b); return Math.max(SAMTAL.valMin, 1 + r.op / SAMTAL.valOp + r.chem * SAMTAL.valKemi + (b.partner === a.id ? SAMTAL.valPartner : 0)
  + (arBast(a, b) ? RELT.valBast : 0) + (arMentor(a, b) || arMentor(b, a) ? RELT.valMentor : 0) + skuldVal(a, b)) // den man gjort illa (steg 10.8.2)
  * (ageOf(a, s.now) < ALDER.vuxen ? dampning(s, a, b.id, 'barnSamtal') : 1); };
// den som väljer att samtala (handlingen samtal, val.ts) går fram till någon och ställer sig bredvid hen, ungefär en ruta
// isär (steg 4.5.6.7): bland dem som redan gör något socialt nära platsen, viktat som samtalen. Den andra blir kvar där
// hen är (den som tvinnar, rensar eller vaktar flyttar sig inte), och samtalar hen också vänder hen sig mot den som kom.
// Finns ingen, eller ingen plats bredvid, går man till platsen vid elden som förut
export function samtalMed(s: State, p: Person) {
  const t = p.task!, now = s.now;
  const kand = living(s).filter(q => q !== p && q.task?.phase === 'do' && kanPrata(s, q) && q.task.med === undefined && !ACTS[q.task.act].vandra && !ACTS[q.task.act].tur && !ACTS[q.task.act].radie && ageOf(q, now) >= ALDER.smabarn
    && Math.hypot(q.x - t.tx, q.y - t.ty) < SAMTAL.sokR);
  if (!kand.length) return;
  const q = pickViktat(s, kand, kand.map(b => valVikt(s, p, b)), 'samtal', p);
  // platsen bredvid q (steg 16.1.1): bland de åtta vinklarna den med minst trängsel (trangselVid, utan p och q), vid lika den första.
  // Står någon annan inom TRANGSEL.isar på alla, blir p kvar på platsen glesPlats valt, som när ingen fanns att prata med
  const andra = living(s).filter(o => o !== p && o !== q);
  const a0 = Math.atan2(p.y - q.y, p.x - q.x);
  let bast: { x: number; y: number } | undefined, bv = Infinity;
  for (let k = 0; k < 8; k++) {
    const ang = a0 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * Math.PI / 4, x = q.x + Math.cos(ang) * SAMTAL.isar, y = q.y + Math.sin(ang) * SAMTAL.isar;
    if (blocked(s, x, y) || stationAt(s, x, y) || sittAt(s, x, y)) continue;
    const v = trangselVid(andra, { x, y });
    if (v < bv) { bv = v; bast = { x, y }; }
    if (v === 0) break;
  }
  if (!bast || bv > 0) return;
  t.tx = bast.x; t.ty = bast.y; t.med = q.id;
  if (q.task!.act === 'samtal') q.task!.med = p.id;
  count(s, 'samtal bredvid');
}
// samtalet är slut (steg 4.5.6.7): man går ett par rutor bort från den man pratat med, åt var sitt håll, och står där en stund
// innan man väljer något annat. true = så blev det
export function skiljsAt(s: State, p: Person) {
  const t = p.task!, q = t.med !== undefined ? byId(s, t.med) : undefined;
  if (q?.task?.med === p.id) q.task.med = undefined;
  t.med = undefined;
  if (!q || !alive(q)) return false;
  const ang = Math.atan2(p.y - q.y, p.x - q.x);
  for (let k = 0; k < 6; k++) {
    const v = ang + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * Math.PI / 5, x = p.x + Math.cos(v) * SAMTAL.isarGa, y = p.y + Math.sin(v) * SAMTAL.isarGa;
    if (!inMap(x, y) || blocked(s, x, y) || stationAt(s, x, y) || sittAt(s, x, y)) continue; // inte på en stubbe vid bordet, och inte utanför kartan
    t.tx = x; t.ty = y; t.phase = 'go'; t.skiljs = 1; t.until = s.now + SAMTAL.isarTid * SEC; t.path = undefined; t.pk = undefined;
    count(s, 'samtal isar');
    return true;
  }
  return false;
}
// om p håller på med något socialt just nu (vid elden, i samtal); hur nära man ska vara för att prata står i SAMTAL.radie
export const isSocial = (p: Person) => !!p.task && p.task.phase === 'do' && !!ACTS[p.task.act].social;
// kan p prata just nu (steg 9.2.100)? En social aktivitet där registret inte säger att man är tyst
export const kanPrata = (s: State, p: Person) => isSocial(p) && !ACTS[p.task!.act].tyst && !(p.task!.act === 'sport' && tystISporten(s, p));
// hur länge ett samtal syns efteråt: bubblan i byn och ämnet i personrutan (sekunder i spelet, steg 3.10.3 och 4.5.3.3)
export const PRATAR_SEK = 20;
// står en hel vägg mellan a och b (steg 10.2.16)? En dörr eller en öppning gör det inte (isWall: bara väggens rutor)
export function vaggMellan(s: State, a: { x: number; y: number }, b: { x: number; y: number }) {
  const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / 0.25);
  if (n <= 1) return false;
  const solid = gridOf(s).solid; // väggarna hämtas en gång för hela sträckan (isWall frågar dem för varje punkt)
  for (let i = 1; i < n; i++) { const f = i / n, x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f; if (inMap(x, y) && solid[tileOf(x, y)] === 1) return true; }
  return false;
}
// två som kan höra varandra: nära (SAMTAL.radie) och utan vägg emellan. Varje samtal går genom frågan (steg 16.3.583): converse talar
// bara med dem som hör, och handlarens småprat (pratMedHandlare), som inte går genom converse, frågar själv
export const horHar = (s: State, a: Person, b: Person) => Math.hypot(b.x - a.x, b.y - a.y) < SAMTAL.radie && !vaggMellan(s, a, b);
// platsen bredvid q där man hör hen: den första fria av de fyra sidorna utan vägg emellan, annars där q står
function bredvid(s: State, q: Person) {
  for (const [dx, dy] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) { const at = { x: q.x + dx, y: q.y + dy }; if (inMap(at.x, at.y) && !blocked(s, at.x, at.y) && !vaggMellan(s, q, at)) return at; }
  return { x: q.x, y: q.y };
}
// p har valt att prata med q (gästen och rövaren, steg 16.3.583) och går fram tills hen står inom nara rutor och de hör varandra. ga =
// ett slags gång mot platsen, som svarar hur långt det är kvar (−1 = ingen väg). 'valjOm' när ingen väg finns eller hen är framme utan
// att de hör varandra: då väljer hen om
export function gaFram(s: State, p: Person, q: Person, nara: number, ga: (at: { x: number; y: number }) => number): 'hor' | 'gar' | 'valjOm' {
  const hor = () => Math.hypot(q.x - p.x, q.y - p.y) <= nara && horHar(s, p, q);
  if (hor()) return 'hor';
  return ga(bredvid(s, q)) > 0 || hor() ? 'gar' : 'valjOm';
}
export interface TalkEvent { a: number; b: number; kind: Samtalsslag; good: boolean; t: number; i?: string } // i: ämnets symbol (steg 3.9.5)
// ger den andra om samtalet blev ett gräl (steg 3.7.2: gräl kan bli slagsmål, strid.ts)
// chansen att a tar första steget mot att bli sams med b i det här samtalet (steg 16.1.180–16.1.181): 0 om de inte är osams, om
// någon av dem är på dåligt humör eller om grälet är för nära. Den empatiska försonas lättare, en by åt Förlikning lättare än en
// åt Fejd, och den vars tro förlåter (skalan förlåta över 70) lättare
export function forsonChans(s: State, a: Person, b: Person, r: Rel, mood = moodOf(a, s.now)) {
  if (r.op >= REL.osams || mood <= SAMTAL.forsonHumor || moodOf(b, s.now) <= SAMTAL.forsonHumor) return 0;
  if (r.gralT !== undefined && s.now - r.gralT < SAMTAL.forsonTim * HOUR) return 0;
  const tr = troOf(s, a.tro), forlat = tr && (skalaV(tr, 'forlat') ?? 0) > 70;
  return stat(a, 'empati', s.now) / SAMTAL.forsonEmpati * Math.max(0, 1 - SAMTAL.forsonSed * clamp(s.seder?.v.fejd ?? 0, -1, 1)) * (forlat ? 1 + SAMTAL.forsonTro : 1);
}
// hur lätt andra fäster sig vid p, 0 till 20: som vän (karisman väger tyngst) och som förälskelse (skönheten väger tyngst)
export const vanCharm = (p: Person, now: number) => stat(p, 'karisma', now) * SAMTAL.vanKarisma + stat(p, 'skonhet', now) * SAMTAL.vanSkonhet;
export const romCharm = (p: Person, now: number) => stat(p, 'karisma', now) * SAMTAL.romKarisma + stat(p, 'skonhet', now) * SAMTAL.romSkonhet;
// a samtalar med en av others, bland dem som hör hen
export function converse(s: State, a: Person, others: Person[], events?: TalkEvent[]): Person | undefined {
  const now = s.now;
  others = others.filter(o => horHar(s, a, o));
  if (!others.length) return;
  // välj samtalspartner viktad efter relation
  const b = pickViktat(s, others, others.map(o => valVikt(s, a, o)), 'samtal', a); // bästa vänner och mentorer (steg 3.1.1)
  fraktionSamtal(s, a, b); // viljan att byta ledare sprids (steg 8.3.11)
  const r = getRel(s, a, b), op0 = r.op;
  const aa = ageOf(a, now), ba = ageOf(b, now);
  const mood = moodOf(a, now);
  let kind: Samtalsslag;
  const canFlirt = aa >= ALDER.flirtFran && ba >= ALDER.flirtFran && a.sex !== b.sex && !isKin(a, b) && Math.abs(aa - ba) < ALDER.flirtSkillnad &&
    ((a.partner === undefined && b.partner === undefined) || a.partner === b.id);
  // med sin ärkefiende grälar man nästan alltid, med en rival lite oftare (steg 3.1.1)
  const gralExtra = arArke(a, b) ? RELT.arkeGral : arRivaler(a, b) ? RELT.rivalGral : 0;
  const ag = Math.max(SAMTAL.gralAggMin, 1 + SAMTAL.gralAgg * franMitt(a, 'aggression', now)) * (1 + RUS.gral * rusAv(a)); // den aggressiva grälar oftare (steg 3.7.6), och den berusade (steg 9.6.15)
  const fl = Math.max(SAMTAL.flirtMin, 1 + SAMTAL.flirtKar * franMitt(a, 'karisma', now)); // den karismatiska flirtar oftare (steg 16.3.342)
  if ((mood < SAMTAL.gralHumor && rnd(s, 'samtal', a) < SAMTAL.gralHumorChans * ag) || (r.op < REL.gral && rnd(s, 'samtal', a) < SAMTAL.gralOsamsChans * ag) || (gralExtra && rnd(s, 'samtal', a) < gralExtra * ag)) kind = 'gräl';
  else if (forsonChans(s, a, b, r, mood) > 0 && rnd(s, 'samtal', a) < forsonChans(s, a, b, r, mood)) kind = 'försoning';
  else if (a.task?.act === 'beratta') kind = 'berättelse';
  else if (canFlirt && rnd(s, 'samtal', a) < (SAMTAL.flirtBas + r.rom / SAMTAL.flirtRom + (r.chem > SAMTAL.flirtKemiGr ? SAMTAL.flirtKemi : 0) + RUS.flirt * rusAv(a)) * fl) kind = 'flirt';
  else if (moodOf(b, now) < SAMTAL.trostHumor && rnd(s, 'samtal', a) < stat(a, 'empati', now) / SAMTAL.trostEmpati) kind = 'tröst';
  else if (r.op > REL.van && rnd(s, 'samtal', a) < SAMTAL.djuptChans) kind = 'djupt samtal';
  else if (rnd(s, 'samtal', a) < SAMTAL.skamtChans) kind = 'skämt';
  else kind = 'småprat';

  // hur samtalet går: kemi, likhet och empati, och hur charmig och vacker den andra är. Den med låg karisma och
  // skönhet blir lättare illa omtyckt.
  let out = r.chem * SAMTAL.utKemi + similarity(s, a, b) * SAMTAL.utLikhet + (stat(a, 'empati', now) + stat(b, 'empati', now)) / SAMTAL.utEmpati - SAMTAL.utAvdrag + (rnd(s, 'samtal', a) - 0.5) * SAMTAL.utBrus;
  // charmen påverkar vänskapen, inte förälskelsen (den har egen dragning), och inte mellan par och släkt
  const like = a.partner === b.id || isKin(a, b) ? 0 : (vanCharm(b, now) - 8) / SAMTAL.charmDiv;
  if (isKin(a, b)) out += SAMTAL.slaktUt;
  if (kind === 'försoning') { // slagen och det onda den ena sagt om den andra sitter i (steg 16.1.180); går det illa blir det ett gräl
    out -= SAMTAL.forsonMinne * ((r.minns?.slag ?? 0) + (r.minns?.illa ?? 0));
    if (out + like <= 0) kind = 'gräl';
  }
  if (kind === 'gräl') {
    // ett gräl som bara kom av humöret säger mindre om relationen än ett av ovänskap (steg 16.1.178)
    const baraHumor = !(r.op < REL.gral) && !gralExtra;
    r.op -= (SAMTAL.gralOp + rnd(s, 'samtal', a) * SAMTAL.gralSpann) * (baraHumor ? SAMTAL.humorGralDel : 1);
    r.gralT = now;
    tanke(a, 'gralade', now, { namn: b.name, v: -SAMTAL.gralTankeEgen, tid: SAMTAL.gralTim * HOUR });
    tanke(b, 'gralAndra', now, { namn: a.name, v: -SAMTAL.gralTankeAndra, tid: SAMTAL.gralTim * HOUR });
    samtalAmne(s, a, b, kind); minnsRel(s, a, b, 'gral');
    if (a.partner === b.id) barnTill(s, a, b, 'gral'); // föräldrar som grälar ofta formar barnen (steg 3.1.2)
  } else {
    // vänskap växer allt långsammare ju närmare man redan är; ovänskap fördjupas lättare
    const d = SAMTALSSLAG[kind].v * (out + like) * (kind === 'skämt' && out < 0 ? SAMTAL.skamtOvan : 1);
    r.op += d;
    if (kind === 'försoning') {
      r.op += SAMTAL.forsonOp;
      tanke(a, 'blevSams', now, { namn: b.name, v: SAMTAL.forsonTanke, tid: SAMTAL.forsonTankeTim * HOUR });
      tanke(b, 'blevSams', now, { namn: a.name, v: SAMTAL.forsonTanke, tid: SAMTAL.forsonTankeTim * HOUR });
      minnsRel(s, a, b, 'forson');
    }
    if (kind === 'tröst' && out + like > SAMTAL.trostMin) tanke(b, 'troststes', now, { namn: a.name, v: SAMTAL.trostTanke, tid: SAMTAL.trostTim * HOUR });
    if (kind === 'berättelse') { a.skill.berattande = clamp(a.skill.berattande + SAMTAL.berattaLar * (SAMTAL.berattaInt + a.pot.intelligens / SAMTAL.berattaDiv), 0, 20); a.skill.skaldskap = clamp(a.skill.skaldskap + SAMTAL.skaldLar * SAMTAL.berattaLar * (SAMTAL.berattaInt + a.pot.intelligens / SAMTAL.berattaDiv), 0, 20); }
    if (kind === 'flirt') {
      const att = romCharm(b, now) / SAMTAL.flirtAtt;
      const d = out + att > 0 ? dampning(s, a, b.id, 'karlek') * dampning(s, b, a.id, 'karlek') : 1; // långsammare mot lögnaren och den våldsamma (steg 10.8.4)
      r.rom = clamp(r.rom + (out + att) * SAMTAL.flirtRomOk * d, 0, 100);
    }
    samtalBorjar(); // det som delas nu blir samtalets ämne (steg 3.9.5, berattelser.ts)
    share(s, a, b, r, SAMTALSSLAG[kind]); // man berättar vad man vet och lär ut vad man kan
    predika(s, a, b, r, kind); // och den som tror försöker övertyga (steg 4.1.2.2, religion.ts)
    gastPredika(s, a, b, kind); gastPredika(s, b, a, kind); // en gäst som kommer igen sprider sin hembys tro (steg 16.3.241)
    if (a.tek?.ledarskap) tankePa(s, a, 'lag', SAMTAL.ledTanke * SAMTAL.lagTanke); // och sedan på lag (steg 8.4.1)
    if (lonTankbar(s, a)) tankePa(s, a, 'lon', SAMTAL.ledTanke * SAMTAL.lonTanke); // och på lön, när byn tagit in nog i skatt (steg 10.5.9)
    tankePa(s, a, 'ledarskap', SAMTAL.ledTanke); // och kommer på vad som krävs för att leda (steg 3.5.1)
    talaForSed(s, a, b, r.op); // och avvikaren talar för sin sed (steg 13.9.4)
    berattaSmak(a, b, r.op); // och om sin favoritmat eller det man avskyr (steg 9.6.6)
    berattaSpecial(s, a, b, r.op); // och om byns egen rätt (steg 10.7.29)
    for (const g of samtalskrok) g(s, a, b); // och om företagen (steg 14.1.10)
    beOmForlatelse(s, a, b); // och den som gjort den andra illa ber om förlåtelse (steg 10.8.2)
    berattaBrist(a, b, now); // och vad man längtar efter ("jag längtar efter kött", steg 2.6.2)
    samtalAmne(s, a, b, kind);
    if (kind !== 'flirt' && out + like > SAMTAL.gavaMin) askForGift(s, a, b); // den som saknar något frågar efter det (mat, ved, redskap: behov.ts)
  }
  r.op = clamp(r.op, -100, 100);
  r.talks++;
  const am = a.prat; // ämnet samtalAmne nyss gav
  if (am) minnsSamtal(r, { t: now, slag: kind, k: am.k, ...(am.o ? { o: am.o } : {}), ...(am.i && am.i !== AMNEN[am.k].ikon ? { i: am.i } : {}), d: r.op - op0 }); // steg 16.3.344
  a.social = clamp(a.social + SAMTAL.umgange, 0, 1); b.social = clamp(b.social + SAMTAL.umgange, 0, 1);
  events?.push({ a: a.id, b: b.id, kind, good: kind !== 'gräl' && out > 0, t: now, i: a.prat?.i });

  if (r.op > REL.naraVan && !(r.flags & 1) && !isKin(a, b) && a.partner !== b.id) { r.flags |= 1; loggBer(s, 'l_vanner', a.id * 997 + b.id, { namn: a.name, med: b.name, ovanForr: !!(r.flags & 2), trost: kind === 'tröst', sida: !!r.minns?.sida, ggr: ganger(r.talks), mycketPrat: r.talks >= BERATT.mycketPrat, aldersSkillnad: Math.abs(ageOf(a, now) - ageOf(b, now)) >= BERATT.aldersSkillnad }, 'rel', [a.id, b.id]); } // vad vänskapen bygger på (steg 15.1.117)
  if (r.op < REL.ovan && !(r.flags & 2)) { const forr = !!(r.flags & 1); r.flags |= 2; loggBer(s, 'l_ovanner', a.id * 997 + b.id, { namn: a.name, med: b.name, forr, partner: a.partner === b.id, kin: isKin(a, b), slag: !!r.minns?.slag }, 'rel', [a.id, b.id]); }
  if (r.rom > REL.parRom && r.op > REL.van && a.partner === undefined && b.partner === undefined && canFlirt && !budTillfalle(s, 'par', a, b)) pair(s, a, b); // buden om giftermål (steg 8.6.6)
  if (a.partner === b.id && r.op < skiljGrans(r)) skiljas(s, a, b, r); // ett gift par håller mer (steg 3.1.1)
  return kind === 'gräl' ? b : undefined;
}
// paret a och b går isär (när relationen blivit för dålig, eller i ett utbrott, humor.ts). En skilsmässa tar hårdare
export function skiljas(s: State, a: Person, b: Person, r: Rel) {
  const gift = r.gift !== undefined, f = gift ? RELT.skiljTanke : 1, ord = gift ? 'Skilde sig från' : 'Gick skilda vägar med', now = s.now;
  a.partner = undefined; b.partner = undefined; r.rom = SAMTAL.skiltRom; r.par = undefined; r.gift = undefined;
  log(s, gift ? `${a.name} och ${b.name} skilde sig.` : `${a.name} och ${b.name} gick skilda vägar.`, 'rel', [a.id, b.id]);
  personHand(s, a, 'relation', gift ? `Skilde sig från ${b.name}.` : `Gick skilda vägar med ${b.name}.`, 'ont'); personHand(s, b, 'relation', gift ? `Skilde sig från ${a.name}.` : `Gick skilda vägar med ${a.name}.`, 'ont'); // steg 9.2.107
  if (gift) count(s, 'skilsmassa');
  barnTill(s, a, b, 'skilsmassa'); // barnen minns det (steg 3.1.2)
  upplev(s, b, 'lamnad', a.name); // den som blev lämnad (steg 4.1.1.2)
  tanke(a, 'skilda', now, { ord, namn: b.name, v: -SAMTAL.skiltTanke * f, tid: SAMTAL.skiltDygn * f * DAY }); tanke(b, 'skilda', now, { ord, namn: a.name, v: -SAMTAL.skiltTanke * f, tid: SAMTAL.skiltDygn * f * DAY });
}
import { berattaSmak, dampning } from './rykten';
import { RUS, rusAv } from './rus';
import { berattaSpecial } from './special';
import { beOmForlatelse, skuldVal } from './skuld';
import { tanke } from './tankar';
