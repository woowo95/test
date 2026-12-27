// Vad byn kan göra och skaffa just nu (steg 16.3.456 och 16.3.458): sätten att göra varje projekt, läst ur registret det hör till
// (receptet, tekniken, redskapet, behållarna och stationen), och om någon vuxen kan och allt finns eller går att skaffa med ett
// arbete eller ett projekt som någon kan. Det som väntar på en station (stationsvarde.ts), på ett redskap (arbetsvantan.ts) och på en
// teknik (teknikvarde.ts) frågar här
import { nTools } from './agande';
import { BRANNINGAR } from './brann';
import { DORRAR } from './byggnad';
import { fargKrok } from './fargkrok';
import { FALLOR } from './fisk';
import { ALDER, ageOf, living } from './folk';
import { stationBrist } from './forradsmal';
import { iFraga } from './fraga';
import { ACTS } from './handlingar';
import { amountOf } from './lager';
import { GRODOR, faltOf } from './odling';
import { PROJEKT, raknarBrist, viktNu } from './projekt';
import { RECEPT } from './recept';
import { DJURARTER, GORS } from './redskap';
import { SAKER, gruppOf } from './saker';
import { STATIONER, STATION_LIST, StationDef, StationSlag, TILLBEHOR, isKlar, kanTek, stationDef, stationerOf } from './stationer';
import { TAMDJUR, TamArt, tamArt, tamdjurOf } from './tamdjur';
import { knows } from './teknik';
import { TILLVERKA, TILLVERKA_LIST } from './tillverka';
import { Act, State } from './typer';
import { ar_vatska, karFor, receptKarl, vatskaAv } from './vatskor';

// ett sätt att göra något: teknikerna (en i varje rad räcker), det som går åt eller behövs (en av sakerna i varje rad, så många)
// och behållarna (en egen för varje rad: vattnet står i en medan limmet hälls i en annan)
export interface Satt { tek: readonly (readonly string[])[]; av: readonly (readonly [readonly string[], number])[]; karl?: readonly (readonly string[])[] }
const tekAv = (t?: string) => t ? [[t]] : [];
const avAv = (av?: Record<string, number>) => Object.entries(av ?? {}).map(([m, n]) => [[m], n] as const);
// saken k efter sin rad i SAKER
const sakSatt = (k: string): Satt => { const r = SAKER[k]!.skaffa!; return { tek: tekAv(r.tek), av: [...avAv(r.av), ...(r.eller ? [[r.eller.av, r.eller.n] as const] : []), ...(r.verktyg ? [[Object.keys(r.verktyg), 1] as const] : [])] }; };
// det projektet k ger: ett material kan ha flera projekt (lädret av varje hud), som delar en och samma brist
export const gerAv = (k: string) => PROJEKT[k].arver ?? k;
// handlingen som gör projektet, och stationen den bara görs vid
export const BARA = new Map<string, StationSlag>();
for (const k of STATION_LIST) for (const a of (STATIONER[k] as StationDef).bara ?? []) if (!BARA.has(a)) BARA.set(a, k);
// svaret på en fråga om k sparas
export const minne = <T>(f: (k: string) => T) => { const m = new Map<string, T>(); return (k: string) => { let v = m.get(k); if (v === undefined && !m.has(k)) m.set(k, v = f(k)); return v as T; }; };
// det registren säger om en sak är samma för alla byar och slås upp en gång: bränningen som ger den, det som tillverkas till den, djuren den kommer från och grödorna den växer på
const branningAv = minne(k => Object.values(BRANNINGAR).find(b => k in b.ut));
const tillverkasAv = minne(m => TILLVERKA_LIST.filter(k => TILLVERKA[k].ger === m));
const djurAv = minne(m => DJURARTER.filter(d => d.slakt[m] || Object.values(d.vinter ?? {}).includes(m)).map(d => ({ d, tama: Object.entries(TAMDJUR as Record<string, TamArt>).filter(([, t]) => t.slaktas === d.sak).map(([a]) => a) })));
const grodorAv = minne(m => Object.entries(GRODOR).filter(([, q]) => q.sak === m || q.fro === m));
export const actAv = (k: string): string | undefined => PROJEKT[k].ko?.act ?? PROJEKT[k].arbete?.act ?? branningAv(k)?.act;

// redskapen arbetet a inte går att göra utan: det som ska ligga vid stationen (kraver i STATIONER, bensylen till vattensäcken) och ett
// av dem raden i ACTS kräver (kravs)
export const redskapTill = (a: string | undefined): Satt['av'] => a === undefined ? [] : redskapFor(a);
const redskapFor = minne((a): Satt['av'] => {
  const k = BARA.get(a), vid = k && (STATIONER[k] as StationDef).kraver?.[a as Act], ks = Object.entries(ACTS[a as Act]?.redskap ?? {}).filter(([, q]) => q!.kravs).map(([j]) => j);
  return [...(vid ? [[[vid], 1] as const] : []), ...(ks.length ? [[ks, 1] as const] : [])];
});

// vad byn kan göra och skaffa just nu. Svaren gäller medan byn är som den är: en gång per räkning
export type GarAttGora = ReturnType<typeof garAttGora>;
// Frågorna kan ställas som om något vore annorlunda (om): utan stationen, med redskapen finns, eller utan att kravet på något av
// redskapen saknas går att uppfylla (steg 16.3.458), eller som om de vuxna kunde teknikerna tek, och då samlar anv dem som något gick att göra genom (steg 16.3.552). id = ett eget namn för
// det som antas, så att svaren sparas var för sig
export interface Om { id: string; station?: string; finns?: readonly string[]; saknas?: readonly string[]; tek?: readonly string[]; anv?: Set<string> }
export const utanStation = (k: string): Om => ({ id: k, station: k });
// redskapen i en rad som kräver något av sakerna ms. Kravet är samma när redskapen är samma
export const redskapI = (ms: readonly string[]) => ms.filter(m => SAKER[m]?.redskap);
const sammaKrav = (ms: readonly string[], ks: readonly string[]) => { const r = redskapI(ms); return r.length === ks.length && r.every(k => ks.includes(k)); };
export function garAttGora(s: State) {
  const vuxna = living(s).filter(p => !p.gast && ageOf(p, s.now) >= ALDER.vuxen), fara = { kyla: false, gras: 0 };
  const kanNagon = minne(t => vuxna.some(p => knows(p, t))), kanTeknik = (t: string, om?: Om) => { if (kanNagon(t)) return true; const v = !!om?.tek?.includes(t); if (v) om!.anv?.add(t); return v; };
  const har = minne(m => ar_vatska(m) ? vatskaAv(s, m) : SAKER[m]?.redskap ? nTools(s, m) : amountOf(s, m));
  // act går att göra: ingen station krävs, byn har en färdig, eller någon kan bygga den (och frågan gäller inte att den fattas). När
  // frågan gäller ett redskap räknas också det stationen byggs med (kolmilan med spaden)
  const klar = minne(a => stationerOf(s).some(t => isKlar(t) && !!stationDef(t.k)?.gor.includes(a as Act)));
  const byggs = minne(k => vuxna.some(p => kanTek(p, stationDef(k)!)));
  const kanByggas = (k: string, om?: Om) => {
    const d = stationDef(k)! as StationDef, ts = byggs(k) ? undefined : om?.tek?.filter(t => d.tek.includes(t) || d.kravTek?.includes(t));
    if (!ts?.length || !vuxna.some(p => kanTek({ ...p, tek: { ...p.tek, ...Object.fromEntries(ts.map(t => [t, 1])) } }, d))) return byggs(k);
    for (const t of ts) if (!kanNagon(t)) om!.anv?.add(t);
    return true;
  };
  const platsFor = (a: string | undefined, om?: Om, vag: readonly string[] = []) => { const k = a === undefined ? undefined : BARA.get(a), v = om && !om.station && k && (STATIONER[k] as StationDef).verktyg; return !k || klar(a!) || k !== om?.station && kanByggas(k, om) && (!v || alla([[[v], 1]], om, vag)); };
  // sätten att göra projektet k, ur registret det hör till; annars ur projektets eget recept. Tomt när det inte har något
  const satten = minne((k): Satt[] => {
    const T = TILLVERKA[k];
    if (T) {
      const farg = T.farg ? fargKrok.malarAv(s, m => kan(m, 1) ? Infinity : har(m)) : undefined;
      if (T.farg && !farg) return [];
      return [{ tek: tekAv(T.tek), av: [...avAv(T.av), ...avAv(farg?.av), ...(T.eller ? [[T.eller.av, T.eller.n] as const] : []), ...(T.vatska ? [[[T.vatska.v], T.vatska.n] as const] : []), ...(T.verktyg ? [[[T.verktyg], 1] as const] : [])],
        karl: [...(T.vatten ? [receptKarl()] : []), ...(ar_vatska(T.ger) ? [karFor(T.ger)] : T.kruka ? [[T.kruka]] : [])] }];
    }
    if (GORS[k]) return GORS[k].map(sakSatt);
    const d = STATIONER[k as StationSlag] as StationDef | undefined;
    if (d) return d.vrak ? [] : [{ tek: [...(d.tek.length ? [d.tek] : []), ...(d.kravTek ?? []).map(t => [t])], av: [...avAv(d.av), ...(d.verktyg ? [[[d.verktyg], 1] as const] : [])] }];
    const t = (TILLBEHOR as Record<string, { tek: readonly string[]; av: Record<string, number> }>)[k] ?? (DORRAR as Record<string, { tek: readonly string[]; av: Record<string, number> }>)[k];
    if (t) return [{ tek: [t.tek], av: avAv(t.av) }];
    if (FALLOR[k]) return [{ tek: [[k]], av: avAv((RECEPT as Record<string, { av?: Record<string, number> }>)[k].av) }];
    const b = branningAv(k);
    if (b) return [{ tek: [[b.tek]], av: avAv(b.in) }];
    if (SAKER[k]?.skaffa?.av) return [sakSatt(k)];
    for (const p of vuxna) { const r = PROJEKT[k].recept?.(s, p, fara); if (r) return [{ tek: [], av: [...avAv(r.av), ...(r.verktyg ? [[[r.verktyg], 1] as const] : [])] }]; }
    return [];
  });
  // n av materialet (eller ett redskap) m finns i byn eller går att skaffa, som om om gällde. vag: det som redan frågas efter, så
  // att en kedja som leder tillbaka till sig själv tar slut. Ett ja gäller alltid, ett nej bara när ingen kedja avbröts
  const svar = new Map<string, boolean>();
  const kan = (m: string, n: number, om?: Om, vag: readonly string[] = []): boolean => {
    if (har(m) >= n - 1e-9) return true;
    if (om?.finns?.includes(m)) return true;
    if (vag.includes(m)) return false;
    const nyckel = `${om?.id ?? ''}:${m}`, v0 = svar.get(nyckel);
    if (v0 !== undefined) return v0;
    const v = skaffas(m, om, [...vag, m]);
    if (v || !vag.length) svar.set(nyckel, v);
    return v;
  };
  const alla = (av: Satt['av'], om?: Om, vag: readonly string[] = []) => av.every(([ms, n]) => ms.some(m => kan(m, n, om, vag) && !(om?.saknas?.includes(m) && sammaKrav(ms, om.saknas))));
  // en behållare till varje rad: de byn har, också en som är upptagen eller tom just nu, och är de för få en den kan skaffa
  const karlGar = (rader: readonly (readonly string[])[], om?: Om, vag: readonly string[] = []) => {
    const slag = [...new Set(rader.flat())];
    return alla(rader.map(ks => [ks, 1] as const), om, vag) && (rader.length < 2 || slag.reduce((n, k) => n + har(k), 0) >= rader.length || slag.some(k => kan(k, Infinity, om, vag)));
  };
  const gar = (q: Satt, om?: Om, vag: readonly string[] = []) => q.tek.every(ts => ts.some(t => kanTeknik(t, om))) && alla(q.av, om, vag) && karlGar(q.karl ?? [], om, vag);
  // arbetet act går att göra: stationen och redskapet det kräver finns eller går att få
  const actGar = (a: string | undefined, om?: Om, vag: readonly string[] = []) => platsFor(a, om, vag) && alla(redskapTill(a), om, vag);
  const projektGarNu = (k: string, om: Om | undefined, vag: readonly string[]) => { const a = actAv(k); return actGar(a, om, vag) && satten(k).some(q => gar(q, om, vag)); };
  // hela frågan (ingen kedja som avbryts, och ingen som samlar teknikerna) har ett svar per det som antas
  const projektSvar = new Map<string, boolean>();
  const projektGar = (k: string, om?: Om, vag: readonly string[] = []) => {
    if (vag.length || om?.anv) return projektGarNu(k, om, vag);
    const nyckel = `${om?.id ?? ''}:${k}`; let v = projektSvar.get(nyckel);
    if (v === undefined) projektSvar.set(nyckel, v = projektGarNu(k, om, vag));
    return v;
  };
  // ett projekt utan recept (malmen, virket, röjningen): uppgiften säger handlingen och platsen när det finns något att göra, och
  // handlingen kan kräva ett redskap
  const uppgiftAct = minne(k => { for (const p of vuxna) { const u = PROJEKT[k].uppgift(s, p); if (u) return u.act; } return ''; });
  const uppgiftGar = (k: string, om?: Om, vag: readonly string[] = []) => { const a = uppgiftAct(k); return !!a && alla(redskapTill(a), om, vag); };
  const tama = minne(a => tamdjurOf(s).some(t => t.art === a));
  function skaffas(m: string, om: Om | undefined, vag: readonly string[]): boolean {
    const g = gruppOf(m), r = SAKER[m]?.skaffa;
    // det som görs av ett projekt fås bara genom det
    const gor = GORS[g] ? [g] : branningAv(m) ? [m] : tillverkasAv(m);
    if (gor.length) return gor.some(k => projektGar(k, om, vag));
    if (ar_vatska(m) && !karlGar([karFor(m)], om, vag)) return false; // vätskan hämtas i något (mjölken)
    // det ett djur ger: när det slaktas (djuret jagas eller finns i byn), eller medan det lever
    for (const { d, tama: arter } of djurAv(m)) if (actGar(d.act, om, vag) && (kan(d.sak, 1, om, vag) || arter.some(tama))) return true;
    if (tamdjurOf(s).some(t => (tamArt(t.art) as unknown as Record<string, unknown>)[m])) return true; // fältet på artens rad heter som saken (ullen, mjölken)
    if (!r || r.tek && !kanTeknik(r.tek, om)) return false;
    if (r.act) return alla(redskapTill(r.act), om, vag) && (!r.av || gar(sakSatt(m), om, vag)); // samlas, jagas, fiskas eller huggs
    // en gröda: den växer på ett fält, eller byn har eller får utsädet
    const G = grodorAv(m);
    if (G.length) return G.some(([id, q]) => faltOf(s).some(f => f.groda === id) || q.fro !== m && kan(q.fro, 1, om, vag));
    // det som hämtas på en plats (leran, malmen) när projektet har en plats att gå till, och det som görs av något annat
    if (PROJEKT[m] && !PROJEKT[m].recept) return uppgiftGar(m, om, vag);
    return r.av ? gar(sakSatt(m), om, vag) : r.tid !== undefined;
  }
  // det varje sätt att göra k kräver: redskapen till arbetet, och det som går åt eller behövs
  const kravs = minne(k => [redskapTill(actAv(k)), ...satten(k).map(q => q.av)]);
  return { kravs, klar, kanByggas, satten, kan, actGar, projektGar, uppgiftGar, kanTeknik };
}
// det projektet är värt för den som väntar på något: vikten utan det den ärver (det som väntar på det räknas självt) gånger bristen
// Räknas en gång per fråga för alla som frågar
export const vantarVarde = (s: State) => iFraga(s, `vantarVarde${raknarBrist() ? ' raknas' : ''}`, () => vantarVardeNu(s));
const vantarVardeNu = (s: State) => minne(k => { const d = PROJEKT[k], b = d.station ? stationBrist(s, d.arbete!.k as StationSlag, true) : d.brist(s); return b > 0 ? viktNu(s, d, undefined, true) * b : 0; });
// en rad per brist, så att lädret av nio sorters hudar räknas en gång: projektet som är värt mest
export function perBrist(ks: readonly string[], varde: (k: string) => number) {
  const per = new Map<string, { k: string; v: number }>();
  for (const k of ks) { const v = varde(k), g = gerAv(k); if (v > (per.get(g)?.v ?? 0)) per.set(g, { k, v }); }
  return [...per.values()];
}
