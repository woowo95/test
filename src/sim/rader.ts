import { husIMening, liten } from './ord';
// Räderna från grannklanerna (system 8.8), som bygger på rövarflocken (rovare.ts). En räd är en flock från en klan byn känner, med ett skäl: plundra,
// personlig hämnd eller heligt krig. Skälet kommer ur handlingen byn valde (plundra, hämnas och heligt krig i BYHANDLINGAR, steg 16.3.271). Registret SKAL
// har en rad per skäl: när det gäller (`galler`) när flocken kommer fram, avsikten i striden och orden på världskartan.
// Talen står i balansregistret RADER. Dörrarna mot anfallare (system 8.9) står här också.
//
// Ur den långa kodkartan (steg 16.1.47):
// Flocken själv står i rovare.ts.
import { DAY, MIN, Person, SEC, State, W, fragMinne } from './typer';
import { iStrid, type Avsikt, type Spel } from './strid';
import { balans } from './balans';
import { chance, clamp, rnd } from './slump';
import { alive, byId, count, isKin, living, log } from './folk';
import { kronikaBer } from './historik';
import { notis } from './notiser';
import { Klan, dodHemma, glomDoda, klanById } from './klaner';
import { dodVikt } from './byrel';
import { radNr } from './radtal';
import { rikedom } from './varde';
import { ROVARE, Rovarflock, forsvarar, framme, rovarnaKommer, rovarFlockar, rovarTarTing } from './rovare';
import { gastAv, loggNamn } from './gast';
import { vanhelgaPlats } from './kultlatt';
import { andlighet, troNamn, troende } from './religion';
import { rivStation, stationerOf } from './stationer';
import { LARM, larma } from './rykten';
import { horsel } from './halsa';
import { tingNas, amountOf, addTo, iRackhall, ownsAmount } from './lager';
import { SAKER, SAK_LIST, viktOf } from './saker';
import { vaken } from './handlingar';
import { kartStridAv } from './kartstrid';
import { tingOf } from './agande';
import { heligtTingNamn } from './kyrka';
import { grundvarde } from './varde';
import { Bit, bitsOf, dorrDef, gridOf, husById, housesOf, klarDirekt, roomAt, touch } from './byggnad';
import { brinner, tand } from './brand';
import { bynsNamn } from './bynamn';

export const RADER = balans('rader', {
  per: 150, // scenariernas räd: en anfallare för varje så här mycket i rikedom
  ifarten: 0.7, // chansen per sekund att den som flyr griper en sak hen passerar (steg 10.2.15: per tid, inte per steg)
  ifartenNara: 1, ifartenFri: 2, // ... när den ligger högst så här många rutor bort, och ingen som står emot är så här nära den (steg 16.3.379)
  anhorig: 0.7, // chansen att en till tre av anfallarna i en hämndräd är anhöriga till den döde
  hamndSaker: 2, // bytet i hämnd och heligt krig, saker per anfallare
  hittaNara: 3, // hämnden: så nära (rutor) måste en anfallare komma för att hitta den de söker när hen gömt sig ute (steg 8.8.5 och 16.3.376)
  troTapp: 30, troNy: 40, utanTro: 50, // den som ger upp i ett heligt krig: tappar så mycket i tron, och får anfallarnas tro som en dragning
  skandad: 20, // de troende tappar så mycket när deras heliga plats skändas
  overtygelse: 0.5, // i ett heligt krig läggs andligheten gånger tron till modet, upp till så här mycket
  storStrid: 4, // en räd med minst så här många anfallare är en stor strid, som stannar ikappräkningen (steg 8.8.9)
  krigiskFran: 70, // heligt krig: byns tro står över så här åt Krigisk (byhandling.ts)
  dorrMin: 20, dorrYxa: 8, dorrBom: 2, // så många minuter det tar att hugga sönder en stängd trädörr, med yxa, och gånger detta om den är bommad (steg 8.9.1)
  dorrNara: 1.8, // den som hugger står intill dörren, på rutan framför den eller snett framför: högst så här många rutor från den (steg 16.3.377)
  tandaPlundra: 0, tandaHeligt: 0.2, tandaHamnd: 0.4, // så mycket skälet lägger till viljan att tända ett hus (ROVARE.tandaBas, steg 16.3.378)
});
export type RadSkal = 'plundra' | 'hamnd' | 'heligt';
const perPerson = (s: State) => rikedom(s) / Math.max(1, living(s).length);
const klanPerPerson = (k: Klan) => k.resurser / Math.max(1, k.folk); // samma mått som byns: rikedom per person, med maten (steg 12.1.21 och 16.3.455)
// den som dödade lever och är kvar i byn
const lever = (s: State, id: number) => { const m = byId(s, id); return !!m && alive(m); };
// de av klanens folk som någon i huvudbyn har dödat, blekta med tiden (dodVikt i byrel.ts); den som själv är död eller borta räknas inte
export const klanDodade = (s: State, k: Klan | undefined, t: number) => (k?.doda ?? []).reduce((n, d) => lever(s, d.av) ? n + dodVikt(1, (t - d.t) / DAY) : n, 0);
// skälen (registret). galler = skälet gäller för klanen (steg 8.8.2, 8.8.4, 8.8.6)
// avsikt = vad gänget vill i striden (AVSIKTER i strid.ts, steg B.24), spel = vad som står på spel för det (STRIDSPEL, steg B.23)
// tanda = hur mycket skälet lägger till viljan att tända ett hus (steg 16.3.378): mest för den som vill döda, och ett skäl som vill utrota byn ska ha
// det högsta av alla, så att också den lugna tänder
// namn och varfor = färdens titel och ärende på världskartan; tas = skälet är uppfyllt och glöms när någon i den andra byn har dött för det
interface SkalDef { namn: string; varfor: (till: string) => string; galler(s: State, k: Klan): boolean; avsikt: Avsikt; spel?: Spel; tas?: true; tanda: number }
const SKAL: Record<RadSkal, SkalDef> = {
  plundra: { namn: 'Plundring', varfor: b => `Plundra ${b}`, avsikt: 'kuva', spel: 'byte', tanda: RADER.tandaPlundra, galler: (s, k) => klanPerPerson(k) < perPerson(s) / 2 },
  hamnd: { namn: 'Hämnd', varfor: b => `Hämnas sina döda på ${b}`, avsikt: 'doda', tas: true, tanda: RADER.tandaHamnd, galler: (s, k) => !!k.doda?.some(d => lever(s, d.av)) },
  heligt: { namn: 'Heligt krig', varfor: b => `Heligt krig mot ${b}`, avsikt: 'skada', spel: 'byte', tanda: RADER.tandaHeligt, galler: (_s, k) => (k.krigisk ?? 0) > RADER.krigiskFran },
};
export const skalAv = (skal: RadSkal = 'plundra'): SkalDef => SKAL[skal]; // skälet till en färds anfall (en färd ur en äldre sparning plundrar)
export const skalGaller = (s: State, k: Klan, skal: RadSkal) => SKAL[skal].galler(s, k); // scenarierna
export const skalTanda = (skal: RadSkal = 'plundra') => SKAL[skal].tanda; // (utan skäl plundrar gänget)
export const skalIStriden = (skal: RadSkal = 'plundra') => ({ avsikt: SKAL[skal].avsikt, spel: SKAL[skal].spel }); // gängets avsikt och det som står på spel (steg B.23 och B.24); utan skäl plundrar det
// en flock från klanen k kommer till byn (steg 11.6.20: världens anfall skickar den, byhandling.ts): n anfallare, med skälet ur
// handlingen byn valde (steg 16.3.271). Gäller det inte längre när flocken är framme (den de söker är död) plundrar den i stället
export function radKommer(s: State, k: Klan | undefined, n: number, skal: RadSkal = 'plundra', vilka?: ({ namn: string; sex: 'm' | 'k' } | undefined)[], ur?: import('./radtal').VarldRad): Rovarflock {
  const val: RadSkal = k && SKAL[skal].galler(s, k) ? skal : 'plundra';
  const forra = s.rovare;
  rovarnaKommer(s, n, false, k?.id ?? -1, vilka, ur);
  const f = forra ? s.rovareFler![s.rovareFler!.length - 1] : s.rovare!; // fanns redan en flock väntar den nya bland flockarna (steg 8.7.18)
  if (!k) return f;
  f.skal = val; f.rad = true; k.radT = s.now;
  if (val === 'hamnd') hamndForbered(s, f, k);
  count(s, 'rad'); count(s, 'rad_' + val);
  const text = { plundra: `${k.namn} kommer för att plundra ${bynsNamn(s)}.`, // grannklanen säger byns namn (steg 10.9.5)
    hamnd: `${k.namn} kommer för att hämnas.`, heligt: `${k.namn} kommer i sin guds namn.` }[val];
  log(s, text, 'world'); notis(s, 'anfall', text, []);
  return f;
}
// scenarierna: en räd med skälet skal från klanen k, så stor som byns rikedom drar
export function radDygn(s: State, skal: RadSkal, k: Klan) {
  radKommer(s, k, clamp(Math.round(rikedom(s) / RADER.per), 2, Math.max(2, k.styrka)), skal);
}
// personlig hämnd (steg 8.8.4): klanen minns sina döda med namn, och en till tre av anfallarna är anhöriga, med högst mod
function hamndForbered(s: State, f: Rovarflock, k: Klan) {
  const d = k.doda!.find(q => lever(s, q.av))!;
  f.mal = d.av;
  if (rnd(s, 'rovare') >= RADER.anhorig) return;
  const n = 1 + Math.floor(rnd(s, 'rovare') * 3), rel = ['syskon', 'barn', 'förälder'];
  f.folk.slice(0, n).forEach((id, i) => { const r = gastAv(s, id); if (!r) return; r.pot.mod = 20; r.gast!.anhorig = `${rel[i % 3]} till ${d.namn}, som ${byId(s, d.av)?.name} dödade`; });
}
// klanen minns den döde och vem som dödade (från stridSlut i rovare.ts)
export function klanMinns(s: State, f: Rovarflock, r: Person, av: number | undefined) {
  const k = klanById(s, f.klan);
  if (!k) return;
  k.styrka = Math.max(0, k.styrka - 1); k.folk = Math.max(1, k.folk - 1);
  dodHemma(s, r, av);
  if (f.mal !== undefined) { const m = byId(s, f.mal); if (!m || !alive(m)) glomDoda(k, f.mal); }
}
// flocken är framme och ingen står emot (steg 8.8.2 och 8.8.7): plundringen tar så mycket de bär, det heliga kriget högst två saker per anfallare.
// Hämnden avgörs i strid (hamndSteg och letaSteg i rovare.ts)
export function radSeger(s: State, f: Rovarflock): boolean {
  const k = klanById(s, f.klan);
  if (f.skal === 'heligt') { const tagna = taHeligaTing(s, f, k); riverHeligt(s, k); taMedSaker(s, f, undefined, tagna); return true; }
  return false;
}
// hämndens gång (steg 8.8.5 och 16.3.376): de som är över letar på platserna där folk brukar vara, byns mitt (BYMITT) och husen (letaSteg i
// rovare.ts). f.letar är de som ingen letat igenom än
export const BYMITT = -1;
export function borjaLeta(s: State, f: Rovarflock, m: Person | undefined) {
  f.letar = [BYMITT, ...housesOf(s).filter(h => h.klar).map(h => h.id)]; count(s, 'hamnd_letar');
  log(s, `${gastAv(s, f.folk[0] ?? 0)?.name ?? 'Anfallarna'} letar efter ${m?.name ?? 'den de söker'}, hus för hus.`, 'world', m ? [m.id] : []);
}
// hämnden är över: den de sökte är död (motte = hen föll efter striden med dem), kom undan eller hittades inte. Ingen dör här: det gör hen i
// striden (steg 16.3.376). De tar med sig högst två saker var, ur hens och familjens först
export function hamndKlar(s: State, f: Rovarflock, m: Person | undefined, motte: boolean) {
  const k = klanById(s, f.klan), vem = gastAv(s, f.folk[0] ?? 0)?.name ?? 'Anfallarna';
  if (m && alive(m)) { count(s, 'hamnd_miste'); log(s, motte ? `${m.name} kom undan, och ${vem} gav sig av.` : `${vem} hittade inte ${m.name} och gav sig av.`, 'world', [m.id]); }
  else if (m && motte) { count(s, 'hamnd_doda'); log(s, `${vem} hittade ${m.name} och hämnades.`, 'world', [m.id]); }
  if (k && (!m || !alive(m))) glomDoda(k, f.mal); // klanen glömmer den döde när hämnden är tagen
  taMedSaker(s, f, m);
}
function taMedSaker(s: State, f: Rovarflock, m?: Person, tagna?: Map<number, number>) {
  const familj = m ? living(s).filter(p => isKin(p, m) || p.partner === m.id) : [];
  for (const r of f.folk.map(id => gastAv(s, id)).filter(q => !!q && !q.gast!.flytt) as Person[]) { // inte den som redan flyr
    let n = RADER.hamndSaker - (tagna?.get(r.id) ?? 0); // det heliga tinget räknas som en av sakerna

    for (const k of SAK_LIST.filter(q => !SAKER[q]!.redskap).sort((a, b) => grundvarde(b) - grundvarde(a))) {
      while (n > 0 && amountOf(s, k) >= 1 && (familj.length === 0 || familj.some(p => ownsAmount(s, p, k) >= 1) || n === 1)) { addTo(s, k, -1); (r.gast!.bar ??= {})[k] = (r.gast!.bar![k] ?? 0) + 1; n--; }
      if (n <= 0) break;
    }
  }
}
// i ett heligt krig tar anfallarna de heliga tingen först (steg 10.3.20): en var, och tinget behåller kvalitet och berättelse hos den
// som tog det (s.gastTing). Budet faller när tinget inte finns kvar i byn (kyrka.ts); fälls hen ligger tinget kvar som ett vanligt mästerverk
function taHeligaTing(s: State, f: Rovarflock, k: Klan | undefined) {
  const tagna = new Map<number, number>(), folk = f.folk.map(id => gastAv(s, id)).filter(q => !!q && q.died === undefined) as Person[];
  const heliga = tingOf(s).filter(t => t.helig !== undefined && tingNas(s, t));
  for (let i = 0; i < heliga.length && folk.length; i++) {
    const t = heliga[i], r = folk[i % folk.length];
    if ((tagna.get(r.id) ?? 0) >= RADER.hamndSaker) break;
    s.ting = tingOf(s).filter(q => q !== t);
    (s.gastTing ??= []).push({ id: -(s.gastTingNr = (s.gastTingNr ?? 0) + 1), k: t.k, c: t.c, agare: r.id, ...(t.q !== undefined ? { q: t.q } : {}), ...(t.ber ? { ber: t.ber } : {}) });
    tagna.set(r.id, (tagna.get(r.id) ?? 0) + 1);
    count(s, 'heligtTingTaget');
    const tx = `${k?.namn ?? 'Anfallarna'} tog ${heligtTingNamn(t).toLowerCase()} från altaret.`;
    log(s, tx, 'world'); kronikaBer(s, 'k_heligtRov', t.id, { anfall: k?.namn ?? 'anfallarna', ting: liten(heligtTingNamn(t)), tro: liten(troNamn(s.tron!.find(q => q.id === t.helig)!, s)) });
  }
  return tagna;
}
// heligt krig river det heliga (steg 8.8.7): altaret och gudabilden slås sönder, heliga platser märks som skändade och de troende tappar i tro
function riverHeligt(s: State, k: Klan | undefined) {
  count(s, 'heligt_krig');
  for (const tr of s.tron ?? []) {
    // altaret och gudabilden i trons hus förstörs, och huset är inte klart förrän altaret står igen (steg 10.3.19)
    for (const st of stationerOf(s).filter(q => q.tro === tr.id && (q.k === 'altare' || q.k === 'gudabild'))) { const vad = st.k === 'altare' ? 'altaret' : 'gudabilden', tx = `${k?.namn ?? 'Anfallarna'} slog sönder ${vad} i ${troNamn(tr, s).toLowerCase()}s hus.`; rivStation(s, st, tx); kronikaBer(s, 'k_heligtKross', st.id, { anfall: k?.namn ?? 'anfallarna', vad, tro: liten(troNamn(tr, s)) }); }
    for (const p of troende(s, tr)) p.troStyrka = Math.max(0, (p.troStyrka ?? 0) - RADER.skandad);
  }
  for (const h of s.heliga ?? []) if (!h.skandad) vanhelgaPlats(s, h);
}
// den som ger upp i ett heligt krig svär trohet till anfallarnas gud (steg 8.8.6, 8.8.8)
export function svarTrohet(s: State, f: Rovarflock, p: Person) {
  if (f.skal !== 'heligt') return;
  const k = klanById(s, f.klan);
  count(s, 'svurit');
  if (p.tro === undefined) { p.drag = { namn: k?.namn ?? 'anfallarna', v: RADER.utanTro, t: s.now }; }
  else { p.troStyrka = Math.max(0, (p.troStyrka ?? 0) - RADER.troTapp); p.drag = { namn: k?.namn ?? 'anfallarna', v: RADER.troNy, t: s.now }; if (RADER.troNy > (p.troStyrka ?? 0)) { p.tro = undefined; count(s, 'svurit_bytt'); } }
  log(s, `${p.name} svor trohet till ${k?.namn ?? 'anfallarnas'} gud.`, 'rel', [p.id]);
}
// övertygelsen (steg 8.8.8): i ett heligt krig håller andligheten och trons styrka emot, så att den mest övertygade hellre faller än svär
export const overtygelse = (s: State, f: Rovarflock, p: Person) => f.skal !== 'heligt' ? 0 : RADER.overtygelse * andlighet(s, p) / 100 * (p.troStyrka ?? 0) / 100;
// saker i farten (steg 8.8.3 och 16.3.379): den som flyr med tomma händer griper en sak hen passerar, den mest värda av det som ligger framme, om ingen
// som står emot är nära saken: någon vaken som är kämpe eller med i en strid. Den som sover, gömmer sig eller ligger skadad hindrar inget
const hindrar = (s: State, q: Person) => alive(q) && vaken(q) && (forsvarar(q) || !!kartStridAv(s, q)?.st.kampar.some(k => k.pid === q.id && iStrid(k)));
export function iFarten(s: State, f: Rovarflock, r: Person, dtSec: number) {
  const g = r.gast!;
  if (g.grep || g.bar || !chance(s, RADER.ifarten, dtSec, 'rovare')) return;
  const nas = (a: { k: string; x: number; y: number }) => { const x = a.x + 0.5, y = a.y + 0.5; return Math.hypot(x - r.x, y - r.y) <= RADER.ifartenNara && grundvarde(a.k) > 0 && viktOf(a.k) <= ROVARE.bar && !dorrMellan(s, r, { x, y }); };
  const hogar = (s.stackar ?? []).filter(a => a.n >= 1 && !SAKER[a.k]?.redskap && nas(a) && iRackhall(r.x, r.y, () => amountOf(s, a.k), b => b === a) >= 1), ting = tingOf(s).filter(framme).filter(t => tingNas(s, t) && nas(t));
  if (!hogar.length && !ting.length) return;
  const emot = living(s).filter(q => !q.gast && hindrar(s, q)), fri = (a: { x: number; y: number }) => !emot.some(q => Math.hypot(q.x - a.x - 0.5, q.y - a.y - 0.5) <= RADER.ifartenFri);
  const bast = <A extends { k: string; x: number; y: number }>(l: A[]) => l.filter(fri).sort((a, b) => grundvarde(b.k) - grundvarde(a.k))[0], a = bast(hogar), t = bast(ting);
  if (!a && !t) return;
  if (t && (!a || grundvarde(t.k) > grundvarde(a.k))) rovarTarTing(s, f, r, t);
  else { iRackhall(r.x, r.y, () => addTo(s, a!.k, -1), b => b === a); g.bar = { [a!.k]: 1 }; (f.tagit ??= {})[a!.k] = (f.tagit[a!.k] ?? 0) + 1; }
  g.grep = 1; count(s, 'ifarten');
}
// ---------- dörrarna mot anfallare (system 8.9) ----------
// En stängd dörr (stanger i DORRAR) är ett hinder för den som anfaller (steg 16.3.377): det som ligger bakom den nås först när dörren är
// sönderhuggen. Det tar tid, fortare med yxa och långsammare om den är bommad, och det larmar byn. Tiden räknas in när rövaren väljer vad hen
// vill ta (taPlats och nastaHog i rovare.ts), så att det som ligger ute och i öppna hus oftast går före
// en dörr är bommad när någon är inne i huset (steg 8.9.1): de som är inne bommar den. Att hålla emot dörren kommer i 11.4.18
export const bommad = (s: State, b: Bit) => b.hus !== undefined && (!!dorrDef(b.dorr)?.last /* den låsta dörren också när huset är tomt (steg 12.5.6) */ || living(s).some(q => roomAt(s, q.x, q.y)?.hus === b.hus));
// Delarna av kartan som hänger ihop utan att gå genom en stängd dörr: utomhus (UTE) och rummen, där rum med en öppning mellan sig är en del.
// dorrar = de stängda dörrarna med delarna på var sida. undefined när ingen dörr är stängd
const UTE = -1;
interface Dorrkarta { dorrar: { b: Bit; i: number; a: number; c: number }[]; del: Map<number, number[]> /* rutan -> delen den ligger i: golvet, och öppningarna i väggen. En stängd dörr ligger i delarna på båda sidor */; bort: Map<number, Map<number, number>> /* delen -> hur många dörrar det är dit från de andra */ }
const dorrkartor = fragMinne<{ t: number; v: number; k?: Dorrkarta }>();
function dorrkarta(s: State): Dorrkarta | undefined {
  const m = dorrkartor.get(s), v = s.byggV ?? 0;
  if (m && m.t === s.now && m.v === v) return m.k;
  const opp = bitsOf(s).filter(b => klarDirekt(b.m)) /* öppningarna */, stangd = (b: Bit) => !!dorrDef(b.dorr)?.stanger;
  let k: Dorrkarta | undefined;
  if (opp.some(stangd)) {
    const rum = gridOf(s).rooms, vid = new Map<number, number[]>(opp.map(b => [b.y * W + b.x, []])), far = new Map<number, number>([[UTE, UTE], ...rum.map((r): [number, number] => [r.id, r.id])]);
    for (const r of rum) for (const i of r.walls) vid.get(i)?.push(r.id);
    const rot = (x: number): number => { while (far.get(x)! !== x) x = far.get(x)!; return x; };
    const sidor = (b: Bit) => { const l = vid.get(b.y * W + b.x)!; return l.length > 1 ? l : [...l, UTE]; }; // en öppning till ett enda rum leder ut
    for (const b of opp) if (!stangd(b)) { const l = sidor(b); for (const x of l) { const p = rot(l[0]!), q = rot(x); if (p !== q) far.set(Math.max(p, q), Math.min(p, q)); } } // UTE är minst och blir alltid roten
    const del = new Map(rum.flatMap(r => (r.golv ?? r.tiles).map((i): [number, number[]] => [i, [rot(r.id)]])));
    for (const b of opp) del.set(b.y * W + b.x, [...new Set(sidor(b).map(rot))]);
    k = { dorrar: opp.filter(stangd).map(b => { const l = sidor(b); return { b, i: b.y * W + b.x, a: rot(l[0]!), c: rot(l[1] ?? l[0]!) }; }).filter(d => d.a !== d.c), del, bort: new Map() };
  }
  dorrkartor.set(s, { t: s.now, v, k });
  return k;
}
// delarna den som står i p är i: den som står i en dörr är på båda sidor om den (steg 16.3.594)
const UTOMHUS = [UTE];
const delarVid = (k: Dorrkarta, p: { x: number; y: number }) => k.del.get(Math.floor(p.y) * W + Math.floor(p.x)) ?? UTOMHUS;
// hur många stängda dörrar det är från varje del till delen till
function dorrarDit(k: Dorrkarta, till: number) {
  let m = k.bort.get(till);
  if (!m) { k.bort.set(till, m = new Map([[till, 0]])); const ko = [till]; for (let x = ko.shift(); x !== undefined; x = ko.shift()) for (const d of k.dorrar) { const y = d.a === x ? d.c : d.c === x ? d.a : undefined; if (y !== undefined && !m.has(y)) { m.set(y, m.get(x)! + 1); ko.push(y); } } }
  return m;
}
// den som är inne öppnar dörrarna inifrån, rum för rum på väg ut. delarna hen når så från p, med dem hen står i: utifrån öppnas ingen
function nar(k: Dorrkarta, p: { x: number; y: number }) {
  const m = new Set(delarVid(k, p));
  for (const x of m) if (x !== UTE) for (const d of k.dorrar) if (d.a === x || d.c === x) m.add(d.a).add(d.c);
  return m;
}
const oppnar = (d: { a: number; c: number }, fran: Set<number>) => [d.a, d.c].some(x => x !== UTE && fran.has(x));
// rutorna med en stängd dörr som stoppar den som står i p (vägsökningen i gaMot), eller undefined
export function stangdaDorrar(s: State, p: { x: number; y: number }): Set<number> | undefined {
  const k = dorrkarta(s); if (!k?.dorrar.length) return undefined;
  const fran = nar(k, p);
  return new Set(k.dorrar.filter(d => !oppnar(d, fran)).map(d => d.i));
}
// den stängda dörren den som står i p måste hugga sönder för att komma till at: den närmaste av dem som leder dit, eller den hen redan valt
// (vald). n = hur många dörrar det är. undefined när ingen stängd dörr är i vägen
export function dorrMellan(s: State, p: { x: number; y: number }, at: { x: number; y: number }, vald?: number): { b: Bit; n: number } | undefined {
  const k = dorrkarta(s); if (!k?.dorrar.length) return undefined;
  const fran = nar(k, p), till = delarVid(k, at);
  if (till.some(x => fran.has(x))) return undefined;
  const kan = [...fran], bort = (m: Map<number, number>) => Math.min(...kan.map(x => m.get(x) ?? Infinity));
  const dit = till.map(x => dorrarDit(k, x)).reduce((a, b) => bort(b) < bort(a) ? b : a), n = bort(dit);
  if (!n || n === Infinity) return undefined;
  const l = k.dorrar.filter(d => !oppnar(d, fran) && kan.some(x => dit.get(x) === n && (d.a === x && dit.get(d.c) === n - 1 || d.c === x && dit.get(d.a) === n - 1)));
  const langt = (d: { b: Bit }) => Math.hypot(d.b.x + 0.5 - p.x, d.b.y + 0.5 - p.y);
  const d = l.find(q => q.b.id === vald) ?? l.sort((x, y) => langt(x) - langt(y))[0];
  return d && { b: d.b, n };
}
// tiden det tar att hugga sönder det som är kvar av dörren b, för dem som hugger (steg 8.9.1): med yxa när någon av dem bär en (steg 10.1.8)
function huggTid(s: State, f: Rovarflock | undefined, b: Bit, som: number[]) {
  const yxa = som.some(id => (s.gastTing ?? []).some(t => t.agare === id && iSlag(t.k, 'yxa')));
  return (yxa ? RADER.dorrYxa : RADER.dorrMin) * (bommad(s, b) ? RADER.dorrBom : 1) * MIN * (1 - (f?.dorrar?.find(d => d.bit === b.id)?.del ?? 0));
}
export const intillDorren = (r: { x: number; y: number }, b: Bit) => Math.hypot(b.x + 0.5 - r.x, b.y + 0.5 - r.y) <= RADER.dorrNara;
const vidDorren = (s: State, f: Rovarflock, b: Bit) => f.folk.filter(id => { const r = gastAv(s, id); return !!r && !r.gast!.flytt && intillDorren(r, b); });
// tiden (ms) rövaren r räknar med för dörrarna på vägen till en plats, 0 när ingen är i vägen. Varje dörr räknas en gång per svar
export function dorrTider(s: State, r: Person) {
  const tider = new Map<number, number>(), f = rovarFlockar(s).find(q => q.folk.includes(r.id));
  return (at: { x: number; y: number }) => {
    const d = dorrMellan(s, r, at); if (!d) return 0;
    let t = tider.get(d.b.id);
    if (t === undefined) tider.set(d.b.id, t = huggTid(s, f, d.b, [r.id, ...(f ? vidDorren(s, f, d.b) : [])]));
    return t * d.n;
  };
}
// flocken hugger på dörren b i dtSec sekunder. Svarar sant så länge dörren håller. Det som är avhugget är kvar när de går därifrån och kommer
// tillbaka; är de flera vid samma dörr hugger de i tur och ordning, med yxan om någon har en
export function huggDorr(s: State, f: Rovarflock, folk: Person[], b: Bit, dtSec = 0) {
  let d = f.dorrar?.find(q => q.bit === b.id);
  if (!d) {
    (f.dorrar ??= []).push(d = { bit: b.id, del: 0, t: s.now });
    count(s, bommad(s, b) ? 'dorr_bommad' : 'dorr_hugg');
    // den som är närmast dörren och hör hugget ropar, och larmet gäller gänget som hugger (steg 15.1.63)
    const dx = b.x + 0.5, dy = b.y + 0.5, ropar = folk.filter(q => alive(q) && !q.gast && horsel(q) >= LARM.dov && Math.hypot(q.x - dx, q.y - dy) <= LARM.hor).sort((a, c) => Math.hypot(a.x - dx, a.y - dy) - Math.hypot(c.x - dx, c.y - dy))[0];
    if (ropar) larma(s, 'rovare', f.folk.length, [ropar], false, [f.id]);
    return true;
  }
  const kvar = huggTid(s, f, b, vidDorren(s, f, b)), sedan = Math.min(s.now - d.t, dtSec * SEC);
  d.t = s.now;
  if (sedan < kvar) { d.del += (1 - d.del) * sedan / kvar; return true; }
  f.dorrar = f.dorrar!.filter(q => q !== d);
  b.dorr = undefined; touch(s); count(s, 'dorr_sonder'); log(s, 'Anfallarna högg sönder en dörr.', 'world');
  return false;
}
// anfallaren r tände byggbiten b (tandaSteg i rovare.ts, steg 16.3.378): väggen tar eld, och branden går sedan som andra bränder (brand.ts)
// byn eller lägret rövaren r kom från, eller undefined för den utan klan
const franBy = (s: State, r: Person) => { const f = rovarFlockar(s).find(q => q.folk.includes(r.id)); return klanById(s, f?.klan ?? r.gast?.klan)?.namn ?? (f?.ur !== undefined ? radNr(s.varld ?? {}, f.ur)?.namn : undefined); };
export function tandHus(s: State, r: Person, b: Bit) {
  const h = husById(s, b.hus), i = b.y * W + b.x;
  tand(s, i, 'anfall', 0);
  if (!h || !brinner(s, i)) return;
  count(s, 'hus_tant');
  log(s, `${loggNamn(r)} tände eld på ${husIMening(h.namn)}.`, 'world'); kronikaBer(s, 'k_husTant', h.id, { hus: husIMening(h.namn), by: franBy(s, r) });
}
export const storRad = (f: Rovarflock | undefined) => !!f?.rad && f.folk.length >= RADER.storStrid;
// pågår en stor strid med någon av flockarna (steg 8.8.9): den stannar ikappräkningen
export const storStridNu = (s: State) => rovarFlockar(s).some(f => storRad(f) && f!.gor === 'slass');
import { iSlag } from './saker';
