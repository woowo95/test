import { ELDARBETEN } from './eldarbeten';
import { eldForst, eldXY, narmasteEld } from './eld';
// Törst (steg 2.4.1 och 2.4.2). Törsten är ett eget behov (p.torst, 1 = släckt, 0 = uttorkad) och slås inte ihop med mättnaden.
// Man dricker vid vattnet och bär inte hem det. Vattnet är olika smutsigt på olika ställen (smutsOf i sjo.ts); smutsigt vatten
// ger ont i magen, och var vattnet är rent eller smutsigt blir lärdomar (slaget 'vatten' i minne.ts) som sprids i samtal.
// När isen ligger på sjön smälter man snö vid elden, eller hugger upp ett hål i isen (steg 2.11.3, is.ts). Den som är för varm (steg 2.3.4) eller arbetar tungt törstar fortare.
// Sätten att dricka står i registret DRICKA; val.ts väljer när, steg.ts räknar törsten och vad som händer när man dricker.
// En vuxen hämtar vatten åt den som inte kan gå och ligger hemma, den som hålls kvar av sitt sår (steg 16.3.468) och de små barnen (steg 2.10.1 och 10.2.35): i vattensäcken,
// i en lerkruka eller i händerna (det som ryms i händerna släcker bara en del av törsten). Inget vatten kommer ur tomma luften:
// spädbarnet dricker av sin mor (modern törstar för två), och de små barnen dricker byns drycker när en vuxen av familjen är nära
//
// Ur den långa kodkartan (steg 16.1.47):
// `torstDelar` (takten: sömnen långsammare, för varm och tungt arbete fortare; personrutan visar delarna) och
// `torstSteg` (i behovsstegen, små barn törstar inte). Registret `DRICKA`: att dricka vid vattnet (`dricka`) och att
// smälta snö vid elden i istiden (`smalta`); de vägs efter arbetet (`hellreSno`), så att man utan eld hugger upp isen. `drickVal`/`drickPlats` (val.ts:
// törstig under `TORST.torstig`, genast under `TORST.farligt`): den strandruta inom `TORST.sok` som är bäst när vägen
// och smutsen man tror finns vägs ihop (lärdomar av slaget `vatten` i minne.ts; okänt vatten gissas till `TORST.okant`). Den som vet om rövare
// väger också hotet på platsen och vägen dit (hotKrok.vag). Tär törsten eller hungern på hälsan (`tarPa`) växer dess vikt på Nöd med hälsan som är förlorad (`narDoden`).
// Törsten slut tär på hälsan (`halsaLage` 'torst', döden 'av törst' i liv.ts), och hälsan läker inte när man är mycket
// törstig. Vattensäcken (steg 2.10.1): saken `vattensack` (sys vid slöjdbänken med bensylen, `kraver` i STATIONER,
// tekniken efter skinnkläderna, `REDSKAP.vattensackar`). En vuxen som kan gå tar den och hämtar vatten åt den som inte
// kan gå och ligger hemma (`vattenVal` i needs i val.ts direkt efter vården; handlingen `vatten` med säcken som redskap:
// `vattenFylld` i KLAR vid vattnet, sedan fasen 'back' till den törstige, `vardMal` följer hen, och `vattenFram` i
// arrive; vattnets smuts följer med i `t.vatten`). Statistik: `drack`, `smalt sno`, `magont av vatten`, `bar vatten`;
// historiken `torst`. Scenarierna `torst` och `vattensack`
import { strandNu } from './sjo';
import { ACTS } from './handlingar';
import { karText } from './saker';
import { ALDER, KROPP, ageOf, alive, andraGor, byId, count, enTillDar, familjOf, forstaGang, isSick, living, log, paKartan } from './folk';
import { areaOf, findL, observe } from './minne';
import { magont, vattenSmuts } from './smuts';
import { getMap, perKarta } from './karta';
import { arBrygga, bitAt, gridOf } from './byggnad';
import { isKlar, stationRutor, stationerOf, vidStation } from './stationer';
import { groundOf } from './mark';
import { clamp, rnd } from './slump';
import { brunnFinns, brunnKrok, genomIsenVid, halMin, halVal, islagt, naVattnet, vakNabar } from './is';
import { Act, GRANNAR4, H, HOUR_S, Person, State, T, Task, W, inMap } from './typer';
import { balans } from './balans';
import { annanTrycker, hallsAvSar, hemma, hinnerGa, kanGa, kanInteHamta, kroppLust, tidKvar, tillkalla, trycker, tryckerSjalvSen, vardarNu, vardatSjuk } from './halsa';
import { GANG, kroppFart } from './gang';
import { hjalperFange } from './fangelse';
import { RECEPTVATTEN, Ting, freeTools, harMed, ingenHar, ledigtSom, tingOf, toolsOf, vattenI, vattenIByn } from './agande';
import { TILLVERKA, TILLVERKA_LIST } from './tillverka';
import { tillverkVill } from './forradsmal';
import { tingNas, amountOf, iHelaForradet } from './lager';
import { getable, isFamily } from './behov';
import { kanGoras } from './stationer';
import { knows } from './teknik';
import { wearUsed } from './redskap';
import { Falt, JORD, faltById, faltOf, faltRutor, torraRutor, borjaVattna } from './odling';
import { TORKA } from './torka';
import { SJUK, foljd, insjukna } from './sjukdom';

// ---------- balanstal (regel 8) ----------
export const TORST = balans('torst', {
  tim: 9, // timmar från släckt törst till uttorkad för den som är vaken och inte arbetar tungt
  somn: 0.4, // i sömnen törstar man så här mycket långsammare
  varm: 1.5, // den som är varmare än idealet törstar 1 + varm × (värmen − 1) gånger fortare (steg 2.4.2) ...
  tungt: 1.5, // ... och den som arbetar tungt så här mycket fortare
  torstig: 0.45, // under detta går man och dricker (högre för den lata, lat) ...
  lat: 0.1,
  farligt: 0.15, // ... och under detta genast, före allt annat utom toa-nöden; det är också "mycket törstig" i historiken
  laker: 0.2, // hälsan läker bara när törsten är över detta
  tomTim: 6, // timmar som det tar att törsta ihjäl från full hälsa när törsten är slut
  drickMin: 3, // så många minuter man dricker vid vattnet ...
  snoMin: 15, // ... och så länge det tar att smälta snö vid elden
  // snö att äta (steg 9.6.18): den törstige äter snö när inget bättre finns nära; den släcker törsten sämre och kyler kroppen
  snoAtMin: 2, snoSlacker: 0.5, snoKyla: 0.06, snoNara: 10, // minuter, så mycket av törsten, så mycket kallare, och vatten längre bort än så här rutor är inte nära
  sok: 16, // man dricker vid stranden inom så här många rutor ...
  smutsPris: 25, // ... och går hellre så här många rutor längre än till vatten man tror är helt smutsigt
  okant: 0.3, // så smutsigt tror man att vatten man inte vet något om är
  mag: 0.2, // chansen att få ont i magen är vattnets smuts gånger detta (0,4 före balansen av fas 2, steg 2.12.1)
  fyllSek: 5, // så många sekunder det tar att fylla ett kärl vid vattnet (steg 12.1.37; Vätskor och behållare: Att fylla ett kärl), överallt där vatten hämtas
  hamtaR: 30, // man hämtar vatten åt den som inte kan gå och är högst så här många rutor bort
  hamtaTorst: 2, hamtaFalt: 1, hamtaKok: 0.3, // vattnets poäng (steg 10.2.37): gånger törsten, gånger hur torrt fältet är, och örtköket
  hamtaDjur: 1, // vattenhons poäng (steg 10.10.31): gånger hur tom hon är och hur många djur som dricker ur den
  hander: 0.35, // så mycket av törsten släcks av vattnet som bärs i händerna, utan säck eller kruka (steg 10.2.35)
  ammaAr: 1, // under så här många år dricker barnet av sin mor när hon är nära ...
  ammaNara: 6, // ... högst så här många rutor bort
  barnNara: 8, // det lilla barnet får dricka byns drycker av en vuxen i familjen som är högst så här många rutor bort
});

// p kan smälta snö om det finns en ledig kruka (steg 16.3.209): isen ligger, ingen brunn finns och elden är klar för det
const kanSmalta = (s: State, p: Person) => !!smaltElden(s, p)?.ok;
const smaltElden = (s: State, p: Person) => islagt(s) && !brunnFinns(s) ? eldForst(s, p, 'smalta') : undefined;
// att smälta snö eller hugga upp isen (steg 16.3.491): hen tar det som är minst arbete, i sekunder med vägen. Snön: krukan bärs till
// elden och fylls, och är elden släckt eller snart slut tänds den eller får ved först (eldForst). Isen: hålet huggs. Att snön smälter
// är väntan och inget arbete. Går isen inte att hugga upp, eller är vattnet långt bort när det ligger snö, är det bara snön
function snoArbete(s: State, p: Person, forst: number) {
  const k = dryckKrok.snoKruka(s, p), f = ELDARBETEN.smalta!.eld(s, p);
  if (!k || !f) return Infinity;
  const e = eldXY(s, f), bar = Math.hypot(k.x - e.x, k.y - e.y), dit = forst > 0 ? bar : Math.hypot(k.x + 0.5 - p.x, k.y + 0.5 - p.y); // den som skött elden går därifrån till krukan
  return forst + (dit + bar) / kroppFart(p, s.now) + TORST.fyllSek;
}
function halArbete(s: State, p: Person) {
  const v = vattnetNara(s, p, !!snoPlats(s, p));
  return v ? Math.hypot(v.spot.x - p.x, v.spot.y - p.y) / kroppFart(p, s.now) + halMin(s, p, v.spot.x, v.spot.y) * 60 : Infinity;
}
const hellreSno = (s: State, p: Person) => { const e = smaltElden(s, p); return !!e?.ok && !!dryckKrok.snoKruka(s, p) && snoArbete(s, p, e.tid ?? 0) <= halArbete(s, p); };
// den törstige p (också den late, som dricker tidigast) skulle smälta snö nu: hen har ingen dryck hemma och kan gå till elden
export const villSmalta = (s: State, p: Person) => torstig(p, 1) && kanGa(p) && !dryckKrok.finns(s) && kanSmalta(s, p);
// sätten att dricka (registret): handlingen, platsen den görs på, när den väljs och skälet
interface DrickaDef { act: Act; why: string; min: () => number; nar: (s: State, p: Person) => boolean; ur?: true /* ur vattnet, brunnen eller vaken: där fylls också gästens vattensäck (steg 16.3.594) */ }
export const DRICKA: DrickaDef[] = [
  // den som inte kan gå och är hemma väntar på den som bär vatten dit (vattenVal, steg 2.10.1 och 10.2.35)
  // en dryck hemma (steg 10.2.34): mjölk, saft eller kokt vatten ur byns krukor, en vald handling som tar en stund
  { act: 'dryck', why: 'Är törstig och dricker hemma', min: () => TORST.drickMin, nar: (s, p) => kanGa(p) && hemma(s, p) && !!dryckKrok.finns(s) },
  // isen ligger på sjön: man smälter snö i en lerkruka vid en brinnande eld (steg 10.2.50) eller hugger upp ett hål i isen, det som är minst arbete (hellreSno)
  { act: 'smalta', why: 'Är törstig och hämtar en kruka att smälta snö i', min: () => TORST.snoMin, nar: hellreSno }, // brunnens vatten fryser inte (steg 12.4.8)
  { act: 'dricka', why: 'Är törstig och går och dricker vid vattnet', min: () => TORST.drickMin, nar: () => true, ur: true },
  // snön (steg 9.6.18): väljs bara när inget bättre finns nära (drickVal), sämst av sätten att dricka
  { act: 'ata_sno', why: 'Är törstig och äter snö', min: () => TORST.snoAtMin, nar: () => false },
];
// snön smälter vid den närmaste elden som brinner, och elden ska brinna tills den smält (ELDARBETEN i eld.ts)
ELDARBETEN.smalta = { eld: (s, p) => narmasteEld(s, p), tim: () => TORST.snoMin / 60 };
export const DRICKA_ACTS = new Set<Act>(DRICKA.map(d => d.act));
// drycken hemma (vatskor.ts, satt där): finns någon, och att dricka den
// snön i en lerkruka (steg 10.2.50 och 16.3.211, vatskor.ts): krukan p kan smälta snö i och var den står, fyll den med snö där (ger
// krukans id), och drick ur den när snön smält vid elden
export const dryckKrok: { finns: (s: State) => boolean; drick: (s: State, p: Person, k?: string) => void; snoKruka: (s: State, p: Person) => { id: number; x: number; y: number } | undefined; krukSaknas: (s: State) => void; /* ingen kruka var ledig (steg 16.3.209) */ snoIn: (s: State, p: Person, id?: number) => number | undefined; snoDrick: (s: State, id: number) => boolean } = { finns: () => false, drick: () => undefined, snoKruka: () => undefined, krukSaknas: () => undefined, snoIn: () => undefined, snoDrick: () => false };
// så många minuter man dricker när man kommit fram (paborjat.ts: tiden räknas från framkomsten), med hålet i isen
export const drickMin = (s: State, p: Person, act: Act) => (DRICKA.find(d => d.act === act)?.min() ?? 0) + (act === 'dricka' && p.task ? halMin(s, p, p.task.tx, p.task.ty) : 0); // vid brunnen inget hål (steg 12.4.8)

// törsten per timme just nu, och delarna den beror på (personrutan visar dem)
export function torstDelar(p: Person) {
  const pd = p.task && ACTS[p.task.act];
  const somn = p.task?.act === 'sova', varm = Math.max(0, p.warm - 1), tungt = !!pd?.tungt && p.task!.phase === 'do';
  const diarre = p.sjuk?.st !== undefined ? foljd(p, p.sjuk.tecken, 'diarre') : 0; // diarrén ökar törsten (steg 9.5.4)
  const takt = (somn ? TORST.somn : 1) * (1 + TORST.varm * varm) * (tungt ? TORST.tungt : 1) * (1 + SJUK.diarre * diarre) / TORST.tim;
  return { takt, somn, varm, tungt };
}
// törsten i behovsstegen (steg.ts). Spädbarnet dricker av sin mor, och de små barnen av byns drycker när en vuxen i familjen
// är nära (steg 10.2.35); annars hämtar en vuxen vatten åt dem (vattenVal)
export function torstSteg(s: State, p: Person, a: number, dtSec: number) {
  p.torst = clamp(p.torst - dtSec / HOUR_S * torstDelar(p).takt, 0, 1);
  if (a < ALDER.smabarn && torstig(p, 0)) smabarnDricker(s, p, a);
  if (p.torst < TORST.farligt) tanke(p, 'torstig', s.now);
}
function smabarnDricker(s: State, p: Person, a: number) {
  const mor = p.mother !== undefined ? byId(s, p.mother) : undefined;
  if (a < TORST.ammaAr && mor && paKartan(mor) && Math.hypot(mor.x - p.x, mor.y - p.y) <= TORST.ammaNara) { // modern törstar för två
    mor.torst = Math.max(0, mor.torst - (1 - p.torst) * KROPP.portionBarn); p.torst = 1; count(s, 'ammade'); return;
  }
  if (!hemma(s, p) || !dryckKrok.finns(s)) return;
  if (!living(s).some(q => q !== p && ageOf(q, s.now) >= ALDER.vuxen && isFamily(p, q) && Math.hypot(q.x - p.x, q.y - p.y) <= TORST.barnNara)) return;
  dryckKrok.drick(s, p); count(s, 'barnDrack');
}
export const torstig = (p: Person, lazy: number) => p.torst < TORST.torstig + TORST.lat * lazy;
// tär törsten eller hungern på hälsan nu (halsaLage i steg.ts)? Då dör man av den, och det väger mer ju mindre hälsa som är kvar (steg 16.3.531):
// behovet x delas med hälsan när det är slut
export const tarPa = (p: Person) => p.torst <= 0 || p.hunger <= 0;
export const narDoden = (p: Person, x: number) => x <= 0 ? 1 / Math.max(1e-9, p.health) : 1;
export const tortarFarligt = (p: Person) => p.torst < TORST.farligt;
// är törsten farligare än blodet (steg 16.3.468): den är farlig och dödar hen, som hen törstar nu, före såret om ingen trycker på det.
// Den som blöder lite går då och dricker, om hen kan, i stället för att trycka (raden blodar i val.ts). Den som vårdar en annan väger
// på samma sätt (vardarHamtar, steg 16.3.491): trycks = såret trycks fortfarande på när den som väger går. Då blöder det inte mer av
// att hen går, och törsten är det farliga
export const torstVarre = (p: Person, trycks = false) => tortarFarligt(p) && (trycks || p.torst / torstDelar(p).takt + p.health * TORST.tomTim < tidKvar(p, false));

// stranden som går att nå till fots från elden (inte en ö), en gång per karta
const nabar = perKarta(seed => {
  const t = getMap(seed).tiles, f = getMap(seed).fire, ok = new Uint8Array(W * H), st = [Math.floor(f.y) * W + Math.floor(f.x)];
  ok[st[0]] = 1;
  while (st.length) {
    const j = st.pop()!, x = j % W, y = (j - x) / W;
    for (const [dx, dy] of GRANNAR4) {
      const xx = x + dx, yy = y + dy, k = yy * W + xx;
      if (inMap(xx, yy) && !ok[k] && t[k] !== T.Vatten) { ok[k] = 1; st.push(k); }
    }
  }
  return ok;
});
// de sammanhängande områdena man kan gå i, med samma regler som vägsökningen (vag.ts): inte genom vatten, väggar eller
// förvaring. Räknas om när något byggs (s.byggV). Ett hus vid vattnet kan stänga in en bit strand som ingen når; den som
// valde att dricka där kom aldrig fram, valde samma plats igen och törstade ihjäl (steg 2.12.6). 0 = går inte att stå på
const omraden = new WeakMap<State, { key: string; id: Int32Array }>();
function omradeOf(s: State) {
  stationRutor(s); gridOf(s); // väggarna och förvaringen i marken (groundOf) är aktuella
  const key = `${s.byggV ?? 0}:${s.stationer?.length ?? 0}`;
  let o = omraden.get(s);
  if (o?.key === key) return o.id;
  const g = groundOf(s), id = new Int32Array(W * H), stopp = (i: number) => g.tiles[i] === T.Vatten || g.solid?.[i] === 1 || g.hinder?.[i] === 1;
  let n = 0;
  for (let i0 = 0; i0 < W * H; i0++) {
    if (id[i0] || stopp(i0)) continue;
    id[i0] = ++n;
    const st = [i0];
    while (st.length) {
      const j = st.pop()!, x = j % W, y = (j - x) / W;
      for (const [dx, dy] of GRANNAR4) { const xx = x + dx, yy = y + dy, k = yy * W + xx; if (inMap(xx, yy) && !id[k] && !stopp(k)) { id[k] = n; st.push(k); } }
    }
  }
  omraden.set(s, { key, id });
  return id;
}
// områdena p står i (eller bredvid, om hen står i en dörr eller vid förvaringen)
function omradenVid(id: Int32Array, x: number, y: number) {
  const ut = new Set<number>(), i = y * W + x;
  if (inMap(x, y)) { if (id[i]) ut.add(id[i]); else for (const [dx, dy] of GRANNAR4) if (inMap(x + dx, y + dy) && id[i + dy * W + dx]) ut.add(id[i + dy * W + dx]); }
  return ut;
}
// kan p gå till det som står på rutan (x, y)? (krukan att smälta snö i, steg 16.3.211)
export function nasTill(s: State, p: Person, x: number, y: number) {
  const id = omradeOf(s), har = omradenVid(id, Math.floor(p.x), Math.floor(p.y));
  return !har.size || [...omradenVid(id, x, y)].some(q => har.has(q));
}
// hur smutsigt personen tror att vattnet är i ett område: det hen minns, och för resten en gissning
function tror(p: Person, a: number) {
  const l = findL(p, 'vatten', a);
  return l ? l.v * l.c + TORST.okant * (1 - l.c) : TORST.okant;
}
// var man dricker: den strandruta i närheten som är bäst när vägen dit och smutsen man tror finns vägs ihop. Utan strand i
// närheten den närmaste som går att nå. undefined = det finns inget vatten att nå.
// nara: den som inte ska dricka (brinner, brand.ts) tar det närmaste som godkänns inom r rutor, hur smutsigt det än är (steg 16.3.654)
export function drickPlats(s: State, p: Person, nara?: { r: number; ok: (x: number, y: number) => boolean }) {
  const sh = strandNu(s), nb = nabar(s.seed), m = getMap(s.seed).tiles, px = Math.floor(p.x), py = Math.floor(p.y), tro = new Map<number, number>();
  // området hen står i (eller bredvid, om hen står i en dörr eller vid förvaringen); utan något går hen rakt över som förut
  const id = omradeOf(s), mitt = omradenVid(id, px, py);
  let best: { x: number; y: number } | undefined, bs = Infinity;
  // den som vet om rövare tar det vatten som är säkrast att nå (steg 16.3.531): hotet på platsen och på vägen dit, som när man gömmer sig
  const hotPris = (x: number, y: number) => p.larm?.rovare ? LARMROLL.hotVikt * hotKrok.vag(s, p, x, y) : 0;
  const passar = (x: number, y: number) => !nara || Math.hypot(x - p.x, y - p.y) <= nara.r && nara.ok(Math.floor(x), Math.floor(y));
  const prova = (x: number, y: number, vagSmuts: boolean) => {
    const i = y * W + x;
    if (!inMap(x, y) || !sh[i] || !nb[i] && m[i] !== T.Vatten && !arBrygga(bitAt(s, x, y)) || bitAt(s, x, y) && !arBrygga(bitAt(s, x, y)) || (mitt.size && !mitt.has(id[i]))) return;
    if (!passar(x + 0.5, y + 0.5)) return;
    if (genomVak && !genomIsenVid(s, p, x + 0.5, y + 0.5)) return; // sjöns is är för tjock: bara där en vak går att hugga upp (steg 13.1.15)
    const a = areaOf(x, y);
    let t = tro.get(a);
    if (t === undefined) tro.set(a, t = tror(p, a));
    let v = nara ? Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y) : Math.hypot(x - px, y - py) + (vagSmuts ? t * TORST.smutsPris : 0);
    if (v < bs) v += hotPris(x + 0.5, y + 0.5);
    if (v < bs) { bs = v; best = { x: x + 0.5, y: y + 0.5 }; }
  };
  const genomVak = islagt(s) && !halVal(s, p), isen = genomVak && !vakNabar(s, p); // under isen utan något att hugga hål med: bara vakarna (steg 13.1.15) och brunnarna (steg 12.4.8)
  if (!isen) {
    for (let y = py - TORST.sok; y <= py + TORST.sok; y++) for (let x = px - TORST.sok; x <= px + TORST.sok; x++) prova(x, y, true);
    if (!best && !nara) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) prova(x, y, false); // längre bort: bara den närmaste
  }
  // brunnarna (steg 12.4.8): bredvid sjön och väljs efter avståndet och smutsen man tror finns där, som en strandruta
  for (const t of brunnarna(s)) {
    const at = vidStation(t), x = Math.floor(at.x), y = Math.floor(at.y), i = y * W + x;
    if (!inMap(x, y) || mitt.size && !mitt.has(id[i]) || !passar(at.x, at.y)) continue;
    const a = areaOf(x, y);
    let tr = tro.get(a);
    if (tr === undefined) tro.set(a, tr = tror(p, a));
    const v = Math.hypot(at.x - p.x, at.y - p.y) + (nara ? 0 : tr * TORST.smutsPris) + hotPris(at.x, at.y);
    if (v < bs) { bs = v; best = { x: at.x, y: at.y }; }
  }
  return best;
}
// brunnarna (steg 12.4.8, Arbetsstationer och möbler: Brunnen): en stensatt brunn i byn är en plats att dricka och hämta vatten
// som stranden (drickPlats), och vattnet fryser inte och sinar inte i torkan. Det är rent från början, men smutsen räknas som för
// en vattenruta (vattenSmuts i smuts.ts: latrinen och smutsen nära), så en latrin nära brunnen ger magsjuka
export const brunnarna = (s: State) => stationerOf(s).filter(t => t.k === 'brunn' && isKlar(t));
export const vidBrunn = (s: State, x: number, y: number) => brunnarna(s).some(t => { const at = vidStation(t); return Math.hypot(at.x - x, at.y - y) < 0.5; });
brunnKrok.vid = vidBrunn;
// det som väljs när man är törstig (val.ts): handlingen, skälet, hur länge och var. undefined = inget vatten att nå
// den närmaste rutan med snö på marken inom snoNara, där man kan stå (vid elden och husen har snön smält, steg 10.2.51)
export function snoPlats(s: State, p: Person): { x: number; y: number } | undefined {
  if (snoPaMarken(s) <= 0) return undefined;
  const m = getMap(s.seed).tiles, px = Math.floor(p.x), py = Math.floor(p.y);
  let best: { x: number; y: number } | undefined, bd = Infinity;
  for (let dy = -TORST.snoNara; dy <= TORST.snoNara; dy++) for (let dx = -TORST.snoNara; dx <= TORST.snoNara; dx++) {
    const x = px + dx, y = py + dy, d = Math.hypot(dx, dy);
    if (d >= bd || d > TORST.snoNara || !inMap(x, y) || m[y * W + x] === T.Vatten || bitAt(s, x, y) || snoVid(s, x, y) <= 0) continue;
    bd = d; best = dx === 0 && dy === 0 ? { x: p.x, y: p.y } : { x: x + 0.5, y: y + 0.5 };
  }
  return best;
}
// vattnet p går till, och vad isen huggs upp med där. undefined = isen är för tjock för det hen har, det finns inget vatten att nå, eller
// det är långt bort när det ligger snö nära (sno, steg 9.6.18)
function vattnetNara(s: State, p: Person, sno: boolean) {
  const h = halVal(s, p);
  if (islagt(s) && !h && !brunnFinns(s) && !vakNabar(s, p)) return undefined;
  const spot = drickPlats(s, p);
  if (!spot || sno && Math.hypot(spot.x - p.x, spot.y - p.y) > TORST.snoNara) return undefined;
  return { spot, hv: islagt(s) ? halVal(s, p, spot.x, spot.y) : h }; // vid en vak räknas vakens is (steg 13.1.15)
}
export function drickVal(s: State, p: Person) {
  const d = DRICKA.find(x => x.nar(s, p))!;
  if (!kanGa(p) && hemma(s, p)) return undefined; // väntar på den som bär vatten dit (vattenVal)
  if (d.act === 'smalta') { const k = dryckKrok.snoKruka(s, p)!; return { act: d.act as Act, why: d.why, min: d.min(), spot: { x: k.x + 0.5, y: k.y + 0.5 }, ref: k.id }; } // till krukan först (steg 16.3.211)
  if (d.act === 'dryck') return { act: d.act, why: d.why, min: d.min(), spot: { x: p.x, y: p.y } };
  if (!dryckKrok.snoKruka(s, p) && villSmalta(s, p)) dryckKrok.krukSaknas(s); // hen hade smält snö om en kruka varit ledig (steg 16.3.209)
  return uteVal(s, p);
}
// vattnet och snön ute, för den som inte har något att dricka med sig eller hemma: vattnet, brunnen eller vaken, eller snön när vattnet
// är långt bort eller isen inte går att hugga upp. Gästen med tom vattensäck frågar samma (gastUte i gastvardag.ts, steg 16.3.594)
export const VATTNET = DRICKA.find(d => d.ur)!;
export function uteVal(s: State, p: Person) {
  const d = VATTNET, sp = snoPlats(s, p), v = vattnetNara(s, p, !!sp); // den närmaste snön; vid elden har den smält (steg 10.2.51)
  const snon = () => ({ act: 'ata_sno' as Act, why: 'Är törstig och äter snö', min: TORST.snoAtMin, spot: sp! }); // steg 9.6.18
  if (!v) return sp ? snon() : undefined; // snön, om den ligger
  const { spot, hv } = v;
  const brunn = vidBrunn(s, spot.x, spot.y); // vid brunnen behövs inget hål i isen (steg 12.4.8)
  return { act: d.act, why: brunn ? 'Är törstig och går och dricker vid brunnen' : hv ? `Är törstig och hugger upp ett hål i isen med ${hv.namn} för att dricka` : d.why, min: d.min(), spot };
}
// framme: man dricker. Vid vattnet lär man sig hur smutsigt det är där, och smutsigt vatten kan ge ont i magen
export function drick(s: State, p: Person, t: Task) {
  if (t.act === 'dryck') { dryckKrok.drick(s, p, t.tool); return; }
  if (t.act === 'ata_sno') { p.torst = Math.min(1, p.torst + TORST.snoSlacker); p.warm = Math.max(0, p.warm - TORST.snoKyla); count(s, 'at sno'); if (forstaGang(s, 'atSno')) log(s, `${p.name} åt snö för att släcka törsten.`, 'world', [p.id]); return; } // snön (steg 9.6.18) släcker sämre och kyler
  const torstFore = p.torst;
  p.torst = 1;
  if (t.act === 'smalta') { if (t.ref !== undefined && dryckKrok.snoDrick(s, t.ref)) count(s, 'smalt sno'); else { p.torst = torstFore; count(s, 'smaltUtanKruka'); } return; } // snön har smält i krukan; krukan kan ha tagits
  count(s, 'drack');
  const x = Math.floor(t.tx), y = Math.floor(t.ty);
  observe(s, p, 'vatten', x, y);
  if (inMap(x, y)) smutsigt(s, p, y * W + x);
}
// vattnet från rutan i kan ge ont i magen, efter hur smutsigt det är där (med toa-smutsen i närheten, steg 2.7.2)
function smutsigt(s: State, p: Person, i: number) {
  const smuts = vattenSmuts(s, i);
  if (smuts > 0 && !isSick(p, s.now) && rnd(s, 'halsa', p) < smuts * TORST.mag * SJUK.vatten) {
    insjukna(s, p, 'magsjuka', 'av smutsigt vatten'); // steg 9.5.1
    tanke(p, 'ontVatten', s.now);
    count(s, 'magont av vatten');
    magont(s, i); // kom smutsen från toaletten lär sig byn något om hygien (smuts.ts)
  }
}

// ---------- vattensäcken (steg 2.10.1) ----------
// Den som inte kan gå och ligger hemma törstar. En vuxen som kan gå tar byns vattensäck, fyller den vid vattnet (där hen
// skulle ha druckit själv) och bär den till hen. Det väljs som vården, före förbättringarna (val.ts). Säcken slits en gång per tur
// fler kan bära vatten åt samma törstande, fält eller örtkök (steg 10.11.8): chansen att en till gör det faller med hur många som redan gör det
const hamtas = (s: State, p: Person, q: Person) => !enTillDar(s, 'vatten', p, t => !t.falt && !t.ho && t.ref === q.id, q.id);
// ägaren vattnar sitt fält när rutorna är torra, också under torkan (steg 3.8.2), om ingen annan redan gör det
const vattnas = (s: State, p: Person, f: Falt) => !enTillDar(s, 'vatten', p, t => !!t.falt && t.ref === f.id, f.id);
// ett fält som behöver vatten: rutor på familjens fält är torrare än det p vattnar till (steg 9.7.4); under torkan torkar de fortare
// hur torrt fältet är, 0 till 1: andelen torra rutor
const faltTorrt = (_s: State, p: Person, f: Falt) => torraRutor(f, p).length / Math.max(1, f.n);
const torrtFalt = (s: State, p: Person) => faltOf(s).find(f => (f.agare === p.id || familjOf(s, p.id).some(q => q.id === f.agare)) && f.vuxit !== undefined && !vattnas(s, p, f) && torraRutor(f, p).length >= JORD.karlRutor);
// örtköket behöver vatten (steg 7.6.6): ingen säck står fylld, ingen fyller en, och byn vill ha något som kokas med vatten och som
// någon kan göra. ref = FYLL i uppgiften: säcken fylls och blir stående fylld
const FYLL = 0;
// de andra recepten som tar vatten (steg 15.1.214): bryggningen, bakningen, färgningen och kokningen svarar med vattnet de skulle
// ta om det fanns (0 = inget). Varje fil lägger sin fråga här, så att vattnet hämtas till alla recept som tar vatten, tills byns
// behållare har så mycket som receptet som tar mest behöver (soppan tar mer än en säck, steg 16.3.100)
export const receptVattenKrok: { vill: ((s: State, p: Person) => number)[] } = { vill: [] };
const tillverkVatten = (s: State, p: Person) => TILLVERKA_LIST.some(k => {
  const d = TILLVERKA[k];
  return d.vatten && amountOf(s, d.ger) < tillverkVill(s, d) && kanGoras(s, d.act) && living(s).some(q => knows(q, d.tek)) && Object.entries(d.av).every(([m, n]) => getable(s, p, m) >= n);
}) ? RECEPTVATTEN : 0;
// kärlen vatten bärs i, det som tas först först (vattenKarl nedan), och om ett kärl har plats för mer (vatten i det, eller tomt)
const FYLLKARL = ['vattensack', 'lerkruka_mellan'];
// så mycket ett kärl rymmer (karRymmer, satt i vatskor.ts, som läses efter den här filen)
export const karKrok = { rymmer: (_t: Ting) => 1 };
const karRymmer = (t: Ting) => karKrok.rymmer(t);
const harPlats = (t: Ting) => !t.inne || t.inne.v === 'vatten' && t.inne.n < karRymmer(t);
const fyllKarl = (s: State, p: Person) => FYLLKARL.find(k => ledigtSom(s, p, k, harPlats));
const villFylla = (s: State, p: Person) => {
  if (!enTillDar(s, 'vatten', p, t => !t.falt && !t.ho && t.ref === FYLL, -1) || !fyllKarl(s, p)) return false;
  const har = vattenIByn(s);
  if (har < RECEPTVATTEN && tillverkVatten(s, p) > har) return true;
  return receptVattenKrok.vill.some(f => f(s, p) > har);
};
// det som väljs (val.ts): den törstigaste som behöver vatten och som ingen annan redan hämtar åt, och vattnet att fylla säcken vid
// det kärl p bär vatten i (steg 9.4.12): vattensäcken, eller annars en mellanstor lerkruka som i säcken
export const vattenKarl = (s: State, p: Person) => FYLLKARL.find(k => freeTools(s, p, k) >= 1);
// spädbarnet vars mor är nära dricker av henne och behöver inget vatten (smabarnDricker)
const ammas = (s: State, q: Person) => { const m = q.mother !== undefined ? byId(s, q.mother) : undefined; return !!m && paKartan(m) && Math.hypot(m.x - q.x, m.y - q.y) <= TORST.ammaNara; };
// slag: 'torst' är vattnet åt den som inte kan hämta själv (kanInteHamta i halsa.ts, det lilla barnet, gästen och fången) (Nöd, nivå 2), 'odla' fältet och örtköket (Försörjning, steg 13.8.3); sc är poängen
export function vattenVal(s: State, p: Person, slag: 'torst' | 'odla' = 'torst'): { spot: { x: number; y: number }; ref: number; why: string; falt?: true; karl?: string; sno?: true; sc: number } | undefined {
  const karl = vattenKarl(s, p); // utan säck eller kruka bärs vattnet i händerna, bara åt en törstig (steg 10.2.35)
  if (ageOf(p, s.now) < ALDER.vuxen || !kanGa(p)) return undefined;
  let best: Person | undefined, bd = Infinity;
  // gästen som stannar i byn (handlaren vid filten, besökaren) går inte själv till vattnet; när säcken är tom är hen törstig som en
  // bybo som inte kan gå, och byborna bär vatten åt hen (steg 12.1.228). Rövarna och fångarna får inget
  const gaster = gasterNu(s).filter(q => q.gast!.sort !== 'rovare' && q.gast!.sort !== 'fange' && (q.gast!.vatten ?? 1) < 1);
  if (slag === 'torst') for (const q of gaster.length ? [...living(s), ...gaster] : living(s)) {
    const qa = ageOf(q, s.now);
    // den som sitter i fängelset (steg 11.12.2): p går när fångens törst gånger närheten är stor nog (fangelse.ts)
    if (q.gast) { if (!torstig(q, 0)) continue; } // gästen får vattnet där hen stannar: filten ligger en bit utanför byn (filtPlats i handel.ts), och TORST.hamtaR säger hur långt
    else if (q.fange) { if (q === p || !hjalperFange(s, p, q, 1 - q.torst)) continue; }
    else if (q === p || !torstig(q, 0) || !kanInteHamta(s, q) && !(qa < ALDER.smabarn && hemma(s, q)) || qa < TORST.ammaAr && ammas(s, q)) continue;
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    // den törstigaste får vattnet först, och av två lika törstiga den närmaste (steg 16.3.468)
    if (d >= TORST.hamtaR || best && (q.torst > best.torst || q.torst === best.torst && d >= bd) || hamtas(s, p, q)) continue;
    best = q; bd = d;
  }
  // vem eller vad som får vattnet väljs med poäng (steg 10.2.37): den törstige efter hur törstig hen är, fältet efter hur torrt
  // det är och örtköket med ett fast tal; utan säck eller kruka bärs vattnet bara åt en törstig
  // fältet och örtköket brådskar inte: den som är skadad eller sjuk vill dem mindre, och den som hellre vilar inte alls (steg 12.1.46)
  const odla = slag === 'odla', ft = odla && karl ? torrtFalt(s, p) : undefined, kk = odla && villFylla(s, p), kl = kroppLust(p, s.now);
  const vp = best ? TORST.hamtaTorst * (1 - best.torst) : 0, vf = ft ? TORST.hamtaFalt * faltTorrt(s, p, ft) * kl : 0, vk = kk ? TORST.hamtaKok * kl : 0;
  if (best && vp < Math.max(vf, vk)) best = undefined;
  const f = !best && ft && vf > 0 && vf >= vk ? ft : undefined, kok = !best && !f && vk > 0;
  const spot = (best || f || kok) && naVattnet(s, p) && drickPlats(s, p); // genom isen bara med ett hål (is.ts)
  // isen är för tjock för det byn har och ingen brunn finns: den törstige får snö i händerna, som den som själv äter snö
  const sp = !spot && best && !naVattnet(s, p) ? snoPlats(s, p) : undefined;
  if (!spot) return sp ? { spot: sp, ref: best!.id, why: `Tar snö i händerna åt ${best!.name}`, sno: true, sc: vp } : undefined;
  const i = karl ? karText(karl, 'den') : 'händerna'; // vad kärlet heter i texten står på dess rad i SAKER (steg 16.3.140)
  if (kok) { const fk = fyllKarl(s, p); return { spot, ref: FYLL, why: `Fyller ${fk ? karText(fk, 'en') : 'händerna'} till örtköket`, karl: fk, sc: vk }; }
  return best ? { spot, ref: best.id, why: `Hämtar vatten i ${i} åt ${best.name}`, karl, sc: vp } : { spot, ref: f!.id, why: 'Hämtar vatten till sitt fält', falt: true, karl, sc: vf };
}
// säcken är fylld (KLAR i steg.ts): bär den till den törstige, eller låt den stå fylld till örtköket (FYLL). Utan säck i handen blir det inget
// vattenhon (steg 10.10.31): kärlet fylls och bärs dit, och vattnet hälls i (satt i djurtorst.ts, som läses efter den här filen)
// gästens säck fylls av den som bär vatten till hen (steg 12.1.228; satt i gastvardag.ts, som läses efter den här filen)
export const gastSackKrok = { fyll: (_q: Person) => undefined as void };
export const hoKrok = { fylld: (_s: State, _p: Person, _t: Task) => undefined as void, fram: (_s: State, _p: Person, _t: Task) => undefined as void };
export function vattenFylld(s: State, p: Person, t: Task) {
  if (t.vattnar) { // rutorna är vattnade (steg 16.3.199): kärlet slits för turen
    if (t.vattnar.gjort) count(s, 'vattnat'); // också under torkan (steg 12.1.79)
    wearUsed(s, p, 1); return;
  }
  if (t.ho) { hoKrok.fylld(s, p, t); return; } // till vattenhon (djurtorst.ts, steg 10.10.31)
  if (t.ref === FYLL && !t.falt) { // till örtköket: säcken står fylld tills någon kokar med den
    // kärlet i handen, eller annars ett med plats; aldrig ett kärl med något annat i. Vattnet läggs till det som redan finns i
    // kärlet, upp till det kärlet rymmer (steg 16.3.100)
    const karl = t.tool ?? 'vattensack', k = toolsOf(s, karl).find(q => q.hos === p.id && harPlats(q)) ?? toolsOf(s, karl).find(q => harPlats(q) && tingNas(s, q));
    // kärlet ställs ned fyllt, så att den som kokar kan ta vattnet eller koka i krukan (steg 16.3.100)
    if (t.tool && k) { k.inne = { v: 'vatten', n: Math.min(karRymmer(k), (k.inne?.n ?? 0) + 1) }; wearUsed(s, p, 1); count(s, 'sack fylld'); if (k.hos === p.id) k.hos = undefined; } // vattnet i säcken eller krukan (steg 9.4.14)
    return;
  }
  if (t.falt) { const f = faltById(s, t.ref); if (!t.tool || !f) return; const r = faltRutor(f), i = r[Math.floor(r.length / 2)]; t.phase = 'back'; t.tx = i % W + 0.5; t.ty = Math.floor(i / W) + 0.5; t.why = 'Vattnar sitt fält'; return; }
  const q = byId(s, t.ref);
  if (!q || !(alive(q) || gastLever(q))) return; // gästen får också vatten (steg 12.1.228) (i händerna, utan säck eller kruka, bärs vattnet ändå: steg 10.2.35)
  const x = Math.floor(t.tx), y = Math.floor(t.ty);
  if (!t.sno) observe(s, p, 'vatten', x, y);
  t.vatten = !t.sno && inMap(x, y) ? y * W + x : undefined;
  t.phase = 'back'; t.tx = q.x; t.ty = q.y; t.why = `Bär vatten till ${q.name}`;
}
// framme hos den törstige (arrive i steg.ts): hen dricker, och säcken slits
export function vattenFram(s: State, p: Person, t: Task) {
  if (t.ho) { hoKrok.fram(s, p, t); p.task = undefined; return; } // vattnet hälls i hon (djurtorst.ts, steg 10.10.31)
  if (t.falt) { borjaVattna(s, p, t, t.tool === 'lerkruka_mellan' ? JORD.karlRutor : TORKA.sackRutor); return; } // på fältet: hen vattnar en ruta i taget (odling.ts, steg 16.3.199), så många som kärlet räcker till
  const q = byId(s, t.ref);
  if (q && (paKartan(q) || gastLever(q)) && Math.hypot(q.x - p.x, q.y - p.y) <= 2) {
    vardatSjuk(s, p, q); // (steg 13.10.18)
    if (t.sno) { q.torst = Math.min(1, q.torst + TORST.snoSlacker); q.warm = Math.max(0, q.warm - TORST.snoKyla); count(s, 'bar sno'); tanke(q, 'gavVatten', s.now, { namn: p.name }); p.task = undefined; return; } // snön släcker och kyler som när man äter den själv
    q.torst = t.tool ? 1 : Math.min(1, q.torst + TORST.hander); // (forstaGang räknar 'bar vatten' varje gång)
    if (q.gast && t.tool) gastSackKrok.fyll(q); // gästen får också sin säck fylld, så att hen har vatten på vägen (steg 12.1.228)
    tanke(q, 'gavVatten', s.now, { namn: p.name }); count(s, t.tool ? 'bar vatten' : 'bar vatten i handerna');
    if (forstaGang(s, 'bar vatten')) log(s, `${p.name} bar vatten i ${t.tool ? karText(t.tool, 'den') : 'händerna'} till ${q.name}, ${q.gast ? 'som var gäst i byn' : ageOf(q, s.now) < ALDER.smabarn ? 'som var för liten att gå själv' : q.foder ? 'som födde barn' : hallsAvSar(s, q) ? 'som hölls kvar av sitt sår' : kanGa(q) ? 'som var för svag för att hämta själv' : 'som inte kunde gå'}.`, 'world', [p.id, q.id]);
    if (t.vatten !== undefined) smutsigt(s, q, t.vatten);
    if (t.tool) wearUsed(s, p, 1);
  }
  p.task = undefined;
}
// bär någon annan än g redan vatten till q?
const barsVatten = (s: State, g: Person, q: Person) => andraGor(s, 'vatten', g, t => !t.falt && !t.ho && t.ref === q.id) > 0;
// den som vårdar q väljer vatten före att vårda vidare (steg 16.3.491, varda i val.ts): hen har just gjort det som går att göra åt
// såret, törsten är farligare än det (torstVarre), ingen annan bär vatten dit, och hen hinner till vattnet och tillbaka innan q
// förblöder (hinnerGa; Hämta eller stanna). Raden vatten väljs då, och sedan vårdar hen igen
export function vardarHamtar(s: State, g: Person, q: Person) {
  if (!vardarNu(g, q) || q.task && DRICKA_ACTS.has(q.task.act)) return false; // q är inte på väg att dricka själv
  const trycks = trycker(s, q, q.id) || annanTrycker(s, q) && tryckerSjalvSen(q); // hen trycker själv när vårdaren släpper (steg 16.3.613)
  if (!torstVarre(q, trycks) || barsVatten(s, g, q)) return false;
  const d = vattenVal(s, g);
  if (d?.ref !== q.id) return false;
  const karl = d.karl ? toolsOf(s, d.karl).filter(k => k.x !== undefined && k.y !== undefined && tingNas(s, k)).map(k => ({ x: k.x!, y: k.y! })) : []; // hen går om det närmaste kärlet
  const till = Math.min(...(karl.length ? karl : [g]).map(k => Math.hypot(k.x - g.x, k.y - g.y) + Math.hypot(d.spot.x - k.x, d.spot.y - k.y)));
  return hinnerGa(q, ((till + Math.hypot(q.x - d.spot.x, q.y - d.spot.y)) / GANG.fart + TORST.fyllSek) / HOUR_S, trycks);
}
// den som vårdar en törstig ger hen vatten ur ett kärl hen har hos sig (steg 16.3.468, MEDAN.varda i steg.ts): i handen, i bältet eller
// stående inom räckhåll, som den skadade. En del släcker törsten, och kärlet blir kvar. Utan kärl ropar hen en gång per vård efter vatten
// när törsten är farlig: den närmaste som hör det och vill hämta (tillkalla i halsa.ts) går, så att vårdaren kan stanna (steg 16.3.491)
export function vardVatten(s: State, g: Person, t: Task) {
  const q = t.ref === g.id ? undefined : byId(s, t.ref);
  if (!q || !torstig(q, 0) || Math.hypot(q.x - g.x, q.y - g.y) > 2) return;
  const k = tingOf(s).find(x => vattenI(x) >= 1 && !(x.agare !== undefined && x.agare < 0) && (harMed(g, x) || ingenHar(x) && x.x !== undefined && x.y !== undefined && tingNas(s, x) && Math.hypot(x.x + 0.5 - g.x, x.y + 0.5 - g.y) <= 2)); // inte kyrkans kärl
  if (!k) {
    if (t.ropV || !tortarFarligt(q) || barsVatten(s, g, q)) return;
    t.ropV = true;
    if (iHelaForradet(() => tillkalla(s, q, o => vattenVal(s, o)?.ref === q.id))) count(s, 'ropade efter vatten');
    return;
  }
  k.inne!.n -= 1; if (k.inne!.n <= 0) k.inne = undefined;
  q.torst = 1; tanke(q, 'gavVatten', s.now, { namn: g.name }); count(s, 'vatten av vardaren');
}
import { LARMROLL, hotKrok } from './roller';
import { snoVid } from './brand';
import { snoPaMarken } from './vader';
import { tanke } from './tankar';
import { gasterNu, gastLever } from './gast';
