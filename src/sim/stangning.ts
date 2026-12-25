// ---------- sälja och stänga (steg 14.1.13, Ekonomi och handel: Sälja och stänga, i fliken Människan) ----------
// Ägaren jämför vinsten de senaste åren med vad hen kunde tjäna på annat: kundernas pengar utöver varorna, minus timmarna vid
// disken och det huset är värt. Är den sämre länge säljs företaget på husmarknaden (kopHus i byggplan.ts), och ett gott rykte gör
// det värt mer än husen. Köparen räknar med samma poäng som den som startar ett nytt. Vill ingen köpa stängs det, och huset
// blir ägarens familjehus eller byns sovsal, som sedan följer behovet som alla andra hus. Varje verksamhet prövas också för
// sig, och den som går med förlust länge tas bort (steg 16.3.303).
import { DAY, type Person, type State } from './typer';
import { balans } from './balans';
import { ageOf, ALDER, byId, count, living, log } from './folk';
import { husById, husInne, type Hus } from './byggnad';
import { bytFn, husKostnad } from './byggnader';
import { husPris, husStar, kopHus, kopPris, PLAN } from './byggplan';
import { formogenheter } from './varde';
import { spelTid } from './ord';
import { kronikaBer } from './historik';
import { ledareOf } from './styre';
import { egetVarde } from './dagsarbete';
import { BYN } from './egendom';
import { dygnet, efterfragan, FORETAG, type Foretag, foretagare, foretagOf, foretagPlats, namnEfterVerk, saltAv, sortNamn, startPoang, VERKSAMHETER } from './foretag';
import { ryktet } from './foretagsrykte';
import { notis } from './notiser';
import { upplev, UPPV } from './uppvaxt';

export const STANG = balans('stangning', {
  minne: 0.3, // så mycket av vinsten räknas från det senaste dygnet (ett år i spelet)
  prova: 5, // så många dygn (år i spelet) prövar ägaren innan hen jämför
  vanta: 3, // så många dygn är företaget till salu innan det stängs
  rykte: 1, // det bästa ryktet gör företaget värt så mycket mer än husen
  lart: 0.1, // så mycket av det byn lärt sig av ett stängt företag glöms per dygn
});
// det ägaren fått ut av företaget utöver vad hen kunde tjänat på annat, för ett dygn med så mycket vinst och så många kunder
export function dygnsResultat(s: State, f: Foretag, vinst: number, kunder: number) {
  const p = foretagare(s, f.ag), h = f.hus !== undefined ? husById(s, f.hus) : undefined;
  if (!h) return 0;
  // utan någon som driver det (byn utan ledare, kyrkan utan präst) kostar ingens timmar, men huset kostar ändå, så att ett
  // företag som ingen driver går med förlust och säljs eller stängs som de andra
  return vinst - (p ? kunder * FORETAG.timKund * egetVarde(s, p) : 0) - husKostnad(husInne(h)) / FORETAG.ar;
}
const ryktesVarde = (s: State, f: Foretag) => 1 + STANG.rykte * Math.max(0, ryktet(s, f) ?? 0);
export const foretagPris = (s: State, f: Foretag, h: Hus) => husPris(s, h) * ryktesVarde(s, f);
// köparens högsta: det företaget ger tills huset är betalt, aldrig mer än familjen äger. Köparen räknar utan det här företaget.
// Ett företag som är till salu och prövats (öppet längre än STANG.prova) räknas med det det självt sålt (steg 15.1.194)
export const provat = (s: State, f: Foretag) => f.salu !== undefined && f.oppnat !== undefined && s.now - f.oppnat >= STANG.prova * DAY;
export function foretagHogst(s: State, f: Foretag, ag: number): number {
  const alla = s.foretag, prov = provat(s, f) ? f : undefined;
  s.foretag = foretagOf(s).filter(q => q !== f);
  try { return kopPris(s, ag, Math.max(0, startPoang(s, ag, f.verk, 0, undefined, prov).poang) * FORETAG.ar * ryktesVarde(s, f) / PLAN.kopMax, f.ag); } finally { s.foretag = alla; }
}
// den som vill köpa: kan starta ett företag, och vinner på just det här
export function foretagKopare(s: State, f: Foretag, h: Hus): Person | undefined {
  const pris = foretagPris(s, f, h);
  let bast: Person | undefined, b = pris;
  const egen = formogenheter(s).egen;
  for (const p of living(s)) {
    if (p.gast || p.id === f.ag || ageOf(p, s.now) < ALDER.vuxen || (egen.get(p.id) ?? 0) < pris || foretagOf(s).some(q => q.ag === p.id)) continue;
    const v = foretagHogst(s, f, p.id);
    if (v >= b) { b = v; bast = p; }
  }
  return bast;
}
// byn lär sig av ett företag som stängs eller säljs (steg 15.1.21): hur stor del av den väntade efterfrågan, räknad utan
// företaget, som köptes (f.salt per dygn). Efterfrågan räknas redan med det byn lärt sig förut, så det nya är en del av den
function lar(s: State, f: Foretag, verk = f.verk) {
  const alla = s.foretag;
  s.foretag = foretagOf(s).filter(q => q !== f);
  try {
    for (const v of verk) {
      const e = efterfragan(s, v, f.ag).kunder, fore = s.foretagLart?.[v] ?? 1;
      if (e > 0) (s.foretagLart ??= {})[v] = Math.min(1, fore * (f.salt?.[v] ?? 0) * FORETAG.minne / e);
    }
  } finally { s.foretag = alla; }
}
// företagets namn mitt i en mening: byns eget har liten bokstav (steg 15.1.118)
const iMeningen = (namn: string) => /^Byns /.test(namn) ? 'b' + namn.slice(1) : namn;
export function saljForetag(s: State, f: Foretag, h: Hus, kop: Person, bud?: Person): boolean {
  const gammal = f.namn, salj = byId(s, f.ag);
  const n = kop.name, namn = `${/[sxz]$/i.test(n) ? n : n + 's'} ${sortNamn(f.verk).toLowerCase()}`;
  if (!kopHus(s, h, kop.id, bud, { salj: foretagPris(s, f, h), hog: foretagHogst(s, f, kop.id), fn: 'naringshus', namn })) return false;
  lar(s, f);
  f.ag = kop.id; f.namn = namn; f.salu = f.resultat = f.bra = undefined; f.oppnat = s.now; // den nya ägarens provtid börjar vid köpet (steg 16.1.66)
  count(s, 'foretagSaltHelt');
  const tx = `${kop.name} köpte ${iMeningen(gammal)}.`;
  log(s, tx, 'world', [kop.id, ...(salj ? [salj.id] : [])]); kronikaBer(s, 'k_foretagSalt', kop.id, { namn: kop.name, foretag: iMeningen(gammal), saljare: salj?.name, tid: spelTid(s.now - f.t) }); notis(s, 'foretagSalt', tx, [kop.id, ...(salj ? [salj.id] : [])], h); // (steg 15.2.7, 16.1.66)
  return true;
}
export function stangForetag(s: State, f: Foretag) {
  const h = f.hus !== undefined ? husById(s, f.hus) : undefined, p = foretagare(s, f.ag);
  // byn har sett hur många kunder det blev mot vad den räknat med
  lar(s, f);
  s.foretag = foretagOf(s).filter(q => q !== f);
  const ag = f.ag > BYN ? byId(s, f.ag) : undefined; // den som fått stänga sitt eget (steg 15.3.2)
  if (ag) upplev(s, ag, 'foretagStangt', f.namn);
  count(s, 'foretagStangt'); log(s, `${f.namn} stängde: det lönade sig inte.`, 'world', p ? [p.id] : []); kronikaBer(s, 'k_foretagStangt', f.id, { foretag: iMeningen(f.namn), tid: spelTid(s.now - f.t) });
  notis(s, 'foretagStanger', `${f.namn} stängde: det lönade sig inte.`, p ? [p.id] : [], h); // (steg 15.2.7)
  if (h && h.tro === undefined) bytFn(s, h, h.ag === undefined || f.ag === BYN ? 'sovsal' : 'familjehus');
}
// ---------- en verksamhet som går dåligt tas bort (steg 16.3.303) ----------
// Ägaren prövar varje verksamhet för sig, som hela företaget: dygnets vinst delas efter det var och en sålt (f.salt), minus
// timmarna vid disken för dess kunder och den del av huset bara den tar (golvet och stationen företaget klarar sig utan).
// Rummet blir kvar och kan få en annan verksamhet.
export function verkResultat(s: State, f: Foretag, h: Hus, v: string, vinst: number, kunder: number, kunderV: number) {
  const p = foretagare(s, f.ag), plats = foretagPlats(f.verk), utan = foretagPlats(f.verk.filter(q => q !== v));
  return (kunder > 0 ? vinst * kunderV / kunder : 0) - (p ? kunderV * FORETAG.timKund * egetVarde(s, p) : 0) - husKostnad(husInne(h)) * (plats - utan) / plats / FORETAG.ar;
}
export function taBortVerk(s: State, f: Foretag, v: string) {
  lar(s, f, [v]); // byn har sett hur många som köpte mot vad den räknat med, som när ett företag stängs
  const fore = f.verk, gammal = f.namn;
  f.verk = f.verk.filter(q => q !== v);
  // boken har kvar det verksamheten sålt sedan förra dygnet; det tas bort med den, så att nästa dygn räknar kunderna som stängningen
  if (f.bok) f.bok.kunder = Math.max(0, f.bok.kunder - (f.verkBok?.[v] ?? 0));
  for (const r of [f.salt, f.verkBok, f.verkRes, f.verkForlust, f.verkT]) if (r) delete r[v];
  if (f.vantat) for (const k in f.vantat) if (k === v || k.startsWith(v + ':')) delete f.vantat[k];
  const p = foretagare(s, f.ag), tx = `${gammal} slutade med ${VERKSAMHETER[v]?.namn.toLowerCase() ?? v}: det lönade sig inte${namnEfterVerk(s, f, fore)}.`;
  count(s, 'foretagVerkBort'); log(s, tx, 'world', p ? [p.id] : []);
}
function provaVerk(s: State, f: Foretag, h: Hus, vinst: number, kunder: number) {
  const res = (f.verkRes ??= {}), bok = (f.verkBok ??= {}), forlust = (f.verkForlust ??= {});
  for (const v of f.verk) {
    const salt = f.salt?.[v] ?? 0, r = verkResultat(s, f, h, v, vinst, kunder, salt - (bok[v] ?? 0));
    bok[v] = salt * (1 - FORETAG.minne);
    res[v] = res[v] === undefined ? r : res[v]! + (r - res[v]!) * STANG.minne;
    if (s.now - (f.verkT?.[v] ?? f.oppnat ?? s.now) < STANG.prova * DAY || res[v]! >= 0) delete forlust[v];
    else forlust[v] ??= s.now;
  }
  // ett företag med en verksamhet prövas som helhet (säljs eller stängs); annars tas den som gått sämst längst bort
  const bort = f.verk.filter(v => forlust[v] !== undefined && s.now - forlust[v]! >= STANG.vanta * DAY).sort((a, b) => res[a]! - res[b]!);
  for (const v of bort) if (f.verk.length > 1) taBortVerk(s, f, v);
}
// en gång per dygn: vinsten jämförs, och det som är till salu för länge stängs
dygnet.push(s => {
  for (const v in s.foretagLart) { s.foretagLart[v] += (1 - s.foretagLart[v]) * STANG.lart; if (s.foretagLart[v] > 0.98) delete s.foretagLart[v]; }
  for (const f of [...foretagOf(s)]) {
    const h = f.hus !== undefined ? husById(s, f.hus) : undefined;
    if (!h?.klar) continue;
    const kunder = saltAv(f), vinst = f.vinst ?? 0, b = f.bok ?? { vinst: 0, kunder: 0 };
    const r = dygnsResultat(s, f, vinst - b.vinst, kunder - b.kunder);
    f.bok = { vinst: vinst * (1 - FORETAG.minne), kunder: kunder * (1 - FORETAG.minne) }; // foretagDygn låter vinsten blekna med FORETAG.minne efter dygnet-raderna, så boken räknar med samma förfall
    f.resultat = f.resultat === undefined ? r : f.resultat + (r - f.resultat) * STANG.minne;
    provaVerk(s, f, h, vinst - b.vinst, kunder - b.kunder);
    if (f.oppnat === undefined) { // företaget har sitt hus och öppnar (steg 15.2.7)
      f.oppnat = s.now;
      const q = foretagare(s, f.ag);
      notis(s, 'foretagOppnar', `${f.namn} har öppnat.`, q ? [q.id] : [], h);
    }
    // ett företag som gått med vinst länge formar ägaren, en gång (steg 15.3.2)
    if (f.resultat < 0) f.bra = undefined;
    else if (f.bra === undefined) f.bra = s.now;
    else if (f.bra >= 0 && s.now - f.bra >= UPPV.foretagBra * DAY) { const ag = f.ag > BYN ? byId(s, f.ag) : undefined; if (ag) upplev(s, ag, 'foretagBra', f.namn); f.bra = -1; }
    if (s.now - f.oppnat < STANG.prova * DAY || f.resultat >= 0) { f.salu = undefined; continue; }
    if (f.salu === undefined) { f.salu = s.now; count(s, 'foretagTillSalu'); log(s, `${f.namn} är till salu.`, 'world', []); }
    else if (s.now - f.salu >= STANG.vanta * DAY) stangForetag(s, f);
  }
});
// varje timme: köparen och säljaren möts och gör bytet, som i alla stora byten. Huset ska stå färdigt, som när andra hus säljs
// (husStar i byggplan.ts). Kyrkans hus säljs inte
export function foretagMarknad(s: State) {
  for (const f of foretagOf(s)) {
    const h = f.salu !== undefined && f.hus !== undefined ? husById(s, f.hus) : undefined;
    if (!h || !husStar(h) || h.tro !== undefined) continue;
    const k = foretagKopare(s, f, h);
    if (!k || k.task?.act === 'sova') continue;
    const nara = (q?: Person) => !!q && q !== k && q.task?.act !== 'sova' && Math.hypot(q.x - k.x, q.y - k.y) <= PLAN.husMote;
    if (f.ag > 0) { if (nara(byId(s, f.ag))) saljForetag(s, f, h, k); continue; }
    const bud = [ledareOf(s), ...living(s)].find(q => nara(q) && ageOf(q!, s.now) >= ALDER.vuxen);
    if (bud) saljForetag(s, f, h, k, bud);
  }
}
