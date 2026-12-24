// En station är värd det som bara går att göra vid den (steg 16.3.456, Hur akut byn behöver arbete i fliken Människan).
// Medan byn inte har någon färdig station av sorten är dess vikt i projekten det största av den egna vikten och summan av
// vikten × bristen för de projekt som väntar på den (arvdVikt i projekt.ts läser s.stationsVikt). Summan räknas en gång i
// timmen (projektens brist i TAKTER) och har tre led: projekten vars arbete bara görs där (bara i STATIONER), och projekten
// som behöver något byn bara kan få genom dem (benlimmet från örtköket till pilbågen), och teknikerna som någon kunde pröva fram om
// stationen stod där (forsokUtanPlats i teknik.ts, steg 16.3.486), var och en med stationens egen vikt gånger försökets värde. Allt läses ur registren: receptet,
// tekniken och stationen för det projektet gör. Ett projekt räknas bara när det går att göra när stationen väl står: någon
// vuxen kan tekniken, och varje material, redskapet arbetet kräver och behållarna till vattnet och till det som kokas finns i byn
// eller går att skaffa med ett arbete eller ett projekt som någon kan.
// Ett fordon är värt det som bara det kan köra (steg 16.3.457): när byn kan bygga med byggsten men inte har något att köra den på räknar
// Byggplanen vad det bästa stenförslaget vore värt med det billigaste fordonet byn kan göra (stenensVarde i byggplan.ts), och det
// läggs till fordonets vikt (s.fordonsVarde, viktNu i projekt.ts). Det räknas i samma timme och före stationerna, så att stationen
// där fordonet görs räknar det med
import { nTools } from './agande';
import { BRANNINGAR } from './brann';
import { stenensVarde } from './byggplan';
import { DORRAR } from './byggnad';
import { stenFordon } from './byggsten';
import { foodDays } from './ekonomi';
import { woodDays } from './eld';
import { fargKrok } from './fargkrok';
import { FALLOR } from './fisk';
import { ALDER, ageOf, living } from './folk';
import { stationBrist } from './forradsmal';
import { ACTS } from './handlingar';
import { amountOf } from './lager';
import { GRODOR, faltOf } from './odling';
import { PROJEKT, PROJEKT_LIST, viktNu, type ProjektDef } from './projekt';
import { RECEPT } from './recept';
import { DJURARTER, GORS } from './redskap';
import { SAKER, gruppOf } from './saker';
import { STATIONER, STATION_LIST, StationDef, StationSlag, TILLBEHOR, harStation, isKlar, kanTek, stationDef, stationerOf } from './stationer';
import { TAMDJUR, TamArt, tamArt, tamdjurOf } from './tamdjur';
import { forsokUtanPlats, knows } from './teknik';
import { TILLVERKA, TILLVERKA_LIST } from './tillverka';
import { Act, State } from './typer';
import { ar_vatska, karFor, vatskaAv, receptKarl } from './vatskor';

// ett sätt att göra något: teknikerna (en i varje rad räcker), det som går åt eller behövs (en av sakerna i varje rad, så många)
// och behållarna (en egen för varje rad: vattnet står i en medan limmet hälls i en annan)
interface Satt { tek: readonly (readonly string[])[]; av: readonly (readonly [readonly string[], number])[]; karl?: readonly (readonly string[])[] }
const tekAv = (t?: string) => t ? [[t]] : [];
const avAv = (av?: Record<string, number>) => Object.entries(av ?? {}).map(([m, n]) => [[m], n] as const);
// saken k efter sin rad i SAKER
const sakSatt = (k: string): Satt => { const r = SAKER[k]!.skaffa!; return { tek: tekAv(r.tek), av: [...avAv(r.av), ...(r.eller ? [[r.eller.av, r.eller.n] as const] : []), ...(r.verktyg ? [[Object.keys(r.verktyg), 1] as const] : [])] }; };
// det projektet k ger: ett material kan ha flera projekt (lädret av varje hud), som delar en och samma brist
const gerAv = (k: string) => PROJEKT[k].arver ?? k;
// handlingen som gör projektet, och stationen den bara görs vid
const BARA = new Map<string, StationSlag>();
for (const k of STATION_LIST) for (const a of (STATIONER[k] as StationDef).bara ?? []) if (!BARA.has(a)) BARA.set(a, k);
const actAv = (k: string): string | undefined => PROJEKT[k].ko?.act ?? PROJEKT[k].arbete?.act ?? Object.values(BRANNINGAR).find(b => k in b.ut)?.act;

// redskapen arbetet a inte går att göra utan: det som ska ligga vid stationen (kraver i STATIONER, bensylen till vattensäcken) och ett
// av dem raden i ACTS kräver (kravs)
const redskapTill = (a: string | undefined): Satt['av'] => {
  if (a === undefined) return [];
  const k = BARA.get(a), vid = k && (STATIONER[k] as StationDef).kraver?.[a as Act], ks = Object.entries(ACTS[a as Act]?.redskap ?? {}).filter(([, q]) => q!.kravs).map(([j]) => j);
  return [...(vid ? [[[vid], 1] as const] : []), ...(ks.length ? [[ks, 1] as const] : [])];
};

// svaret på en fråga om k sparas
const minne = <T>(f: (k: string) => T) => { const m = new Map<string, T>(); return (k: string) => { let v = m.get(k); if (v === undefined) m.set(k, v = f(k)); return v; }; };

// summorna för byn just nu, en gång i timmen, med tre decimaler som bristen
export function stationsVardenRakna(s: State) {
  const G = garAttGora(s);
  s.fordonsVarde = fordonsVarden(s, G);
  const ut = Object.entries(stationsVantar(s, G)).map(([st, r]) => [st, Math.round(r.reduce((a, q) => a + q.v, 0) * 1000) / 1000] as const).filter(q => q[1] > 0);
  s.stationsVikt = ut.length ? Object.fromEntries(ut) : undefined;
}
// stenens värde på det billigaste fordon som kan köra den, som byn saknar och kan göra när materialet finns eller går att skaffa
function fordonsVarden(s: State, { projektGar }: GarAttGora): Record<string, number> | undefined {
  const f = stenFordon(s).map(q => ({ k: gruppOf(q.sak), lass: q.lass })).filter(q => PROJEKT[q.k]?.brist(s) > 0 && projektGar(q.k)).sort((a, b) => PROJEKT[a.k].kostnad(s) - PROJEKT[b.k].kostnad(s))[0];
  const v = f ? Math.round(stenensVarde(s, f.lass) * 1000) / 1000 : 0;
  return v > 0 ? { [f!.k]: v } : undefined;
}
// vad byn kan göra och skaffa just nu. Svaren gäller medan byn är som den är: en gång per räkning
type GarAttGora = ReturnType<typeof garAttGora>;
function garAttGora(s: State) {
  const vuxna = living(s).filter(p => !p.gast && ageOf(p, s.now) >= ALDER.vuxen), fara = { kyla: false, gras: 0 };
  const kanTeknik = minne(t => vuxna.some(p => knows(p, t)));
  const har = minne(m => ar_vatska(m) ? vatskaAv(s, m) : SAKER[m]?.redskap ? nTools(s, m) : amountOf(s, m));
  // act går att göra: ingen station krävs, byn har en färdig, eller någon kan bygga den (och den är inte utan)
  const klar = minne(a => stationerOf(s).some(t => isKlar(t) && !!stationDef(t.k)?.gor.includes(a as Act)));
  const kanByggas = minne(k => vuxna.some(p => kanTek(p, stationDef(k)!)));
  const platsFor = (a: string | undefined, utan?: string) => { const k = a === undefined ? undefined : BARA.get(a); return !k || klar(a!) || k !== utan && kanByggas(k); };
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
    const b = Object.values(BRANNINGAR).find(b => k in b.ut);
    if (b) return [{ tek: [[b.tek]], av: avAv(b.in) }];
    if (SAKER[k]?.skaffa?.av) return [sakSatt(k)];
    for (const p of vuxna) { const r = PROJEKT[k].recept?.(s, p, fara); if (r) return [{ tek: [], av: [...avAv(r.av), ...(r.verktyg ? [[[r.verktyg], 1] as const] : [])] }]; }
    return [];
  });
  // n av materialet (eller ett redskap) m finns i byn eller går att skaffa, utan stationen utan. vag: det som redan frågas efter, så
  // att en kedja som leder tillbaka till sig själv tar slut. Ett ja gäller alltid, ett nej bara när ingen kedja avbröts
  const svar = new Map<string, boolean>();
  const kan = (m: string, n: number, utan?: string, vag: readonly string[] = []): boolean => {
    if (har(m) >= n - 1e-9) return true;
    if (vag.includes(m)) return false;
    const nyckel = `${utan ?? ''}:${m}`, v0 = svar.get(nyckel);
    if (v0 !== undefined) return v0;
    const v = skaffas(m, utan, [...vag, m]);
    if (v || !vag.length) svar.set(nyckel, v);
    return v;
  };
  const alla = (av: Satt['av'], utan?: string, vag: readonly string[] = []) => av.every(([ms, n]) => ms.some(m => kan(m, n, utan, vag)));
  // en behållare till varje rad: de byn har, också en som är upptagen eller tom just nu, och är de för få en den kan skaffa
  const karlGar = (rader: readonly (readonly string[])[], utan?: string, vag: readonly string[] = []) => {
    const slag = [...new Set(rader.flat())];
    return alla(rader.map(ks => [ks, 1] as const), utan, vag) && (rader.length < 2 || slag.reduce((n, k) => n + har(k), 0) >= rader.length || slag.some(k => kan(k, Infinity, utan, vag)));
  };
  const gar = (q: Satt, utan?: string, vag: readonly string[] = []) => q.tek.every(ts => ts.some(kanTeknik)) && alla(q.av, utan, vag) && karlGar(q.karl ?? [], utan, vag);
  const projektGar = (k: string, utan?: string, vag: readonly string[] = []) => { const a = actAv(k); return platsFor(a, utan) && alla(redskapTill(a), utan, vag) && satten(k).some(q => gar(q, utan, vag)); };
  const tama = minne(a => tamdjurOf(s).some(t => t.art === a));
  function skaffas(m: string, utan: string | undefined, vag: readonly string[]): boolean {
    const g = gruppOf(m), r = SAKER[m]?.skaffa;
    // det som görs av ett projekt fås bara genom det
    const gor = GORS[g] ? [g] : Object.values(BRANNINGAR).some(b => m in b.ut) ? [m] : TILLVERKA_LIST.filter(k => TILLVERKA[k].ger === m);
    if (gor.length) return gor.some(k => projektGar(k, utan, vag));
    if (ar_vatska(m) && !karlGar([karFor(m)], utan, vag)) return false; // vätskan hämtas i något (mjölken)
    // det ett djur ger: när det slaktas (djuret jagas eller finns i byn), eller medan det lever
    for (const d of DJURARTER) if ((d.slakt[m] || Object.values(d.vinter ?? {}).includes(m)) && platsFor(d.act, utan) && alla(redskapTill(d.act), utan, vag) && (kan(d.sak, 1, utan, vag) || Object.entries(TAMDJUR as Record<string, TamArt>).some(([a, t]) => t.slaktas === d.sak && tama(a)))) return true;
    if (tamdjurOf(s).some(t => (tamArt(t.art) as unknown as Record<string, unknown>)[m])) return true; // fältet på artens rad heter som saken (ullen, mjölken)
    if (!r || r.tek && !kanTeknik(r.tek)) return false;
    if (r.act) return alla(redskapTill(r.act), utan, vag) && (!r.av || gar(sakSatt(m), utan, vag)); // samlas, jagas, fiskas eller huggs
    // en gröda: den växer på ett fält, eller byn har eller får utsädet
    const G = Object.entries(GRODOR).filter(([, q]) => q.sak === m || q.fro === m);
    if (G.length) return G.some(([id, q]) => faltOf(s).some(f => f.groda === id) || q.fro !== m && kan(q.fro, 1, utan, vag));
    // det som hämtas på en plats (leran, malmen) när projektet har en plats att gå till, och det som görs av något annat
    if (PROJEKT[m] && !PROJEKT[m].recept) return vuxna.some(p => !!PROJEKT[m].uppgift(s, p));
    return r.av ? gar(sakSatt(m), utan, vag) : r.tid !== undefined;
  }
  return { klar, kanByggas, satten, kan, projektGar };
}
// det som väntar på varje station byn saknar och någon vuxen kan bygga: projektets id, vikten × bristen och ledet (i led 3 teknikens id)
export interface StationsVantar { k: string; v: number; led: 1 | 2 | 3 }
export function stationsVantar(s: State, G = garAttGora(s)): Record<string, StationsVantar[]> {
  const { klar, kanByggas, satten, kan, projektGar } = G;
  // projektets vikt utan det den ärver (det som väntar på det räknas självt) gånger bristen, och om det alls går att göra
  const varde = minne(k => { const d: ProjektDef = PROJEKT[k], b = d.station ? stationBrist(s, d.arbete!.k as StationSlag, true) : d.brist(s); return b > 0 ? viktNu(s, d, undefined, true) * b : 0; });
  const garAlls = minne(k => projektGar(k));
  const ut: Record<string, StationsVantar[]> = {}, forsok = forsokUtanPlats(s, foodDays(s), woodDays(s), m => kan(m, 1));
  for (const st of STATION_LIST) {
    const provas = forsok.filter(f => f.vid.includes(st));
    if (!(STATIONER[st] as StationDef).bara && !provas.length || harStation(s, st) || !kanByggas(st)) continue;
    const har1 = PROJEKT_LIST.filter(k => { const a = actAv(k); return a !== undefined && BARA.get(a) === st && !klar(a) && garAlls(k); });
    // det byn bara kan få genom dem, och projekten som behöver något av det: varje sätt att göra dem går förbi stationen
    const nytt = new Set(har1.flatMap(k => [gerAv(k), ...(GORS[k] ?? [])]).filter(m => SAKER[m] || ar_vatska(m)));
    const nasta = !nytt.size ? [] : PROJEKT_LIST.filter(k => k !== st && !har1.includes(k) && satten(k).some(q => q.av.some(([ms, n]) => ms.some(m => nytt.has(m) && !kan(m, n, st)))) && varde(k) > 0 && garAlls(k) && !projektGar(k, st));
    // en rad per brist, så att lädret av nio sorters hudar räknas en gång
    const per = new Map<string, StationsVantar>();
    for (const k of [...har1, ...nasta]) { const v = varde(k), g = gerAv(k); if (v > (per.get(g)?.v ?? 0)) per.set(g, { k, v, led: har1.includes(k) ? 1 : 2 }); }
    const rader = [...per.values(), ...provas.map(f => ({ k: f.id, v: PROJEKT[st].vikt * f.b, led: 3 as const }))];
    if (rader.length) ut[st] = rader;
  }
  return ut;
}
