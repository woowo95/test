import { AGES, DAY, State, WEEK } from './typer';
import { balans } from './balans';

// ---------- tidsåldrarna ----------
// Tidsåldrarna numreras som AGES i typer.ts. Istiden är kall och mager, och hösten är inför den: då sparar och bygger byn
// mer. Skriv aldrig ai === 0 eller ai === 3; fråga iIstiden, foreIstiden eller kallTid
export const ISTID = 0, VAR = 1, SOMMAR = 2, HOST = 3;
export const iIstiden = (ai: number) => ai === ISTID; // under istiden
export const foreIstiden = (ai: number) => ai === HOST; // hösten, inför istiden
export const kallTid = (ai: number) => foreIstiden(ai) || iIstiden(ai); // inför och under istiden
// Balanstalen (regel 8): hur tidsåldern påverkar byn. Faktorerna gäller i tiden som metoden i namnet säger, annars 1
export const ARSTID = balans('arstid', {
  // vad byn väljer (val.ts)
  // att skaffa och förvara
  grenarIstid: 0.6, // grenar går att samla så här mycket i istiden (eld.ts)
  tandIstid: 0.6, // chansen att tända elden är så här mycket av den vanliga i istiden (eld.ts)
  slitIstid: 1.5, // husen slits så här mycket fortare i istiden (bygg.ts)
  // hälsan: chansen per dygn att bli sjuk (steg.ts)
  sjukIstid: 0.12, // i istiden
  sjuk: 0.05, // annars
});

// ---------- tillfällets fönster ----------
// Ett tillfälle (nivån Tillfälle i arbetsordningen, val.ts) har ett tidsfönster från fran till till och något som står på spel
// (spel). Poängen är spel gånger hur nära fönstret stänger: 1 när det öppnar, 2 när det stänger (steg 16.3.86). Samma mått
// väger tillsynen vid milan (passaVikt i brann.ts) och raderna vargjakt, björnjakt, resa, sport, ritual, bön, handel och lyssna
// ivag: fönstret är tiden att ge sig av, inte att vara framme (jakterna): vägen dit räknas inte i det (kallelse.ts, steg 16.3.499)
export interface Fonster { spel: number; fran: number; till: number; ivag?: true }
export const fonsterVikt = (now: number, f: Fonster) => f.spel * (1 + Math.min(1, Math.max(0, (now - f.fran) / Math.max(1, f.till - f.fran))));

// ---------- kalendern ----------
// Ett år i spelet är ett dygn och byter vid midnatt. En tidsålder är en vecka, måndag 00.00 till söndag 24.00 (lokal tid).
// Bytet räknas efter kalendern, så sommartid flyttar det inte. Byns kalender (s.kal): tidsåldern a0 började t0 och slutar
// måndagen b0 (dagens nummer). En ny koloni börjar med vårtid fram till den måndag som ligger minst en vecka bort (7–13 dygn),
// och en äldre by kommer i fas när den läses in (inFas). Allt som frågar om tidsålder, dag eller år frågar kalender().
interface Kal { ai: number; dag: number; av: number; ar: number; start: number; slut: number } // dag av av i tidsåldern
// dygnets (årets i spelet) nummer, efter midnatt lokal tid som kalendern; heliga dagar, högtider och fester frågar här (steg 12.1.64)
export const dagNr = (t: number) => { const d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); };
const midnatt = (n: number, kl = 0) => { const d = new Date(n * DAY); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), kl).getTime(); }; // kl: timmen kl det dygnet i stället
// när dygnet (året i spelet) som tiden t ligger i började: midnatt, lokal tid (björnen, steg 6.6.4)
export const dygnStart = (t: number) => midnatt(dagNr(t));
// klockslaget kl (hel timme, lokal tid) kring tiden t: fran = när klockan senast slog kl, fore = gången före det och till = nästa
// gång (steg 16.3.380). Dygnet räknas från dygnStart, så en gång per dygn också när klockan ställs om (då är dygnet 23 eller 25
// timmar). Slaget frågar varje gång, så svaret sparas tills klockan slår nästa gång; byts tidszonen gäller det till dess, som kalendern
interface KlSlag { fore: number; fran: number; till: number }
const klMemo = new Map<number, KlSlag>();
export function klSlaget(t: number, kl: number): KlSlag {
  const m = klMemo.get(kl);
  if (m && t >= m.fran && t < m.till) return m;
  let n = dagNr(t); if (midnatt(n, kl) > t) n--;
  const k = { fore: midnatt(n - 1, kl), fran: midnatt(n, kl), till: midnatt(n + 1, kl) };
  klMemo.set(kl, k);
  return k;
}
const mandag = (n: number) => n + (7 - (n + 3) % 7) % 7; // första måndagen från dag n (dag 0, 1 januari 1970, var en torsdag)
// en ny koloni: tidsåldern a0 från t0 till måndagen minst en vecka bort
export function nyKalender(t0: number, a0 = VAR) {
  const n = dagNr(t0);
  return { t0, a0, b0: mandag(midnatt(n) === t0 ? n + 7 : n + 8) };
}
// en by från före kalendern: tidsåldern som pågår slutar den måndag som ligger närmast dess vanliga slut och inte redan varit
export function inFas(s: State) {
  const k = Math.floor((s.now - s.founded) / WEEK), slut = s.founded + (k + 1) * WEEK;
  const fore = mandag(dagNr(slut) - 6), efter = fore + 7;
  const b0 = midnatt(fore) > s.now && slut - midnatt(fore) <= midnatt(efter) - slut ? fore : efter;
  return { t0: s.founded + k * WEEK, a0: (((VAR + k) % 4) + 4) % 4, b0 };
}
// Kalendern frågas många gånger varje steg, så det senaste svaret sparas per by. Svaret beror bara på dagen och
// på om tiden är före t0, så det gäller från fran till till (dagen, eller den del av den som ligger på samma sida
// om t0) så länge byns kalender och grundande är desamma. Byts tidszonen medan spelet går (en resa, datorns inställning)
// gäller det sparade svaret den gamla zonens dag till dess midnatt, och sedan den nya zonens. Det godtas: kalendern följer
// ändå den lokala tiden, och att fråga efter zonen vid varje anrop skulle kosta det som sparandet sparar.
// En resa frågar efter timmarna flera dygn framåt, så varje by har plats för flera dagars svar, ett per dag (steg 16.3.415)
const KAL_DAGAR = 64;
const memo = new WeakMap<State, ({ fran: number; till: number; kal: State['kal']; founded: number; k: Kal } | undefined)[]>();
export function kalender(s: State, t = s.now): Kal {
  let l = memo.get(s);
  if (!l) memo.set(s, l = []);
  const plats = ((Math.floor(t / DAY) % KAL_DAGAR) + KAL_DAGAR) % KAL_DAGAR, m = l[plats];
  if (m && t >= m.fran && t < m.till && m.kal === s.kal && m.founded === s.founded) return m.k;
  const c = s.kal ??= inFas(s), d = dagNr(t), ar = d - dagNr(s.founded) + 1;
  let k: Kal;
  if (d < c.b0 && t >= c.t0) k = { ai: c.a0, dag: d - dagNr(c.t0) + 1, av: c.b0 - dagNr(c.t0), ar, start: c.t0, slut: midnatt(c.b0) };
  else {
    const w = Math.floor((d - c.b0) / 7), n = c.b0 + 7 * w;
    k = { ai: ((c.a0 + 1 + w) % 4 + 4) % 4, dag: d - n + 1, av: 7, ar, start: midnatt(n), slut: midnatt(n + 7) };
  }
  let fran = midnatt(d), till = midnatt(d + 1);
  if (c.t0 > fran && c.t0 < till) { if (t < c.t0) till = c.t0; else fran = c.t0; }
  l[plats] = { fran, till, kal: c, founded: s.founded, k };
  return k;
}
export const ageIndex = (s: State, t = s.now) => kalender(s, t).ai;
// dygn tills istiden börjar (0 i istiden), och dygnen kvar av istiden (dess längd innan den börjat; steg 15.4.3)
export function dygnTillIstid(s: State) {
  const k = kalender(s);
  if (iIstiden(k.ai)) return 0;
  return (k.slut - s.now) / DAY + ((ISTID - k.ai - 1 + 8) % 4) * 7;
}
export function dygnKvarAvIstid(s: State) { const k = kalender(s); return iIstiden(k.ai) ? (k.slut - s.now) / DAY : 7; }
export const yearNo = (s: State, t = s.now) => kalender(s, t).ar;
// var i året: 0 = istidens början, 1 = vårtidens början … (med bråkdelen av tidsåldern som gått)
export function yearPos(s: State, t = s.now) { const k = kalender(s, t); return k.ai + (t - k.start) / (k.slut - k.start); }
// när tidsåldern ai börjar första gången efter att byns kalender började (för tester)
export function ageStart(s: State, ai: number) {
  const c = s.kal ??= inFas(s);
  return ai === c.a0 ? c.t0 : midnatt(c.b0 + 7 * (((ai - c.a0 - 1) % 4 + 4) % 4));
}
// klockslaget i timmar (lokal tid). Det frågas efter samma tidpunkt många gånger i varje steg, så det sparas
let memoT = NaN, memoH = 0;
export function hourOf(t: number) {
  if (t !== memoT) { const d = new Date(t); memoT = t; memoH = d.getHours() + (d.getMinutes() + (d.getSeconds() + d.getMilliseconds() / 1000) / 60) / 60; } // med sekunderna: det som ska sluta ett klockslag (nattens vakt, matchen, marknaden) slutar då och inte upp till en minut senare
  return memoH;
}
// dagen är ljus från DAG_BORJAR till DAG_SLUTAR (klockslag); sporten slutar när det blir mörkt (sport.ts)
export const DAG_BORJAR = 7, DAG_SLUTAR = 19;
export function isLight(t: number) { const h = hourOf(t); return h >= DAG_BORJAR && h < DAG_SLUTAR; }
// när den senaste natten började (DAG_SLUTAR): under natten den som pågår, på dagen den som just varit (steg 16.3.329)
export function nattBorjade(t: number) {
  const d = new Date(t);
  if (hourOf(t) < DAG_SLUTAR) d.setDate(d.getDate() - 1);
  return d.setHours(DAG_SLUTAR, 0, 0, 0);
}
// kroppens klocka (steg 16.1.140): hur starkt kroppen vill sova av klockslaget, 0 till 1. Den följer ljuset med några timmars
// fördröjning: noll hela dagen och kvällen till klockan 21, starkast klockan 3 (SOMN_TOPP), och den ebbar ut till klockan 9
const SOMN_TOPP = 3;
export function kroppsklocka(t: number) { return Math.max(0, Math.cos((hourOf(t) - SOMN_TOPP) / 24 * 2 * Math.PI)); }
export function lightLevel(t: number) {
  const h = hourOf(t);
  if (h >= 7.5 && h < 18.5) return 1;
  if (h >= 6.5 && h < 7.5) return (h - 6.5);
  if (h >= 18.5 && h < 19.5) return 1 - (h - 18.5);
  return 0;
}
export function timeLabel(s: State, t: number) {
  if (t < s.founded) { const y = Math.ceil((s.founded - t) / DAY); return `${y} år före grundandet`; }
  return `År ${yearNo(s, t)}, ${AGES[ageIndex(s, t)].toLowerCase()}`;
}
