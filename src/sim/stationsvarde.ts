// En station är värd det som bara går att göra vid den (steg 16.3.456, Hur akut byn behöver arbete i fliken Människan).
// Medan byn inte har någon färdig station av sorten är dess vikt i projekten det största av den egna vikten och summan av
// vikten × bristen för de projekt som väntar på den (arvdVikt i projekt.ts läser s.stationsVikt). Summan räknas en gång i
// timmen (projektens brist i TAKTER) och har fyra led: projekten vars arbete bara görs där (bara i STATIONER), och projekten
// som behöver något byn bara kan få genom dem (benlimmet från örtköket till pilbågen), och teknikerna som någon kunde pröva fram om
// stationen stod där (forsokUtanPlats i teknik.ts, steg 16.3.486), var och en med stationens egen vikt gånger försökets värde, och
// tiden stationen sparar i det byn redan gör men som går fortare där (stationsTid i projekt.ts, steg 16.3.548). Samma arbete räknas i ett
// led: en handling som väntar i led 1 eller 2, eller som inte går att göra alls utan en station byn saknar, sparar ingen tid. Allt läses ur registren: receptet,
// tekniken och stationen för det projektet gör. Ett projekt räknas bara när det går att göra när stationen väl står: någon
// vuxen kan tekniken, och varje material, redskapet arbetet kräver och behållarna till vattnet och till det som kokas finns i byn
// eller går att skaffa med ett arbete eller ett projekt som någon kan.
// Ett fordon är värt det som bara det kan köra (steg 16.3.457): när byn kan bygga med byggsten men inte har något att köra den på räknar
// Byggplanen vad det bästa stenförslaget vore värt med det billigaste fordonet byn kan göra (stenensVarde i byggplan.ts), och det
// läggs till fordonets vikt (s.fordonsVarde, viktNu i projekt.ts). Det räknas i samma timme och före stationerna, så att stationen
// där fordonet görs räknar det med
import { medFragor } from './fraga';
import { stenensVarde } from './byggplan';
import { stenFordon } from './byggsten';
import { foodDays } from './ekonomi';
import { woodDays } from './eld';
import { BARA, actAv, garAttGora, gerAv, minne, perBrist, redskapTill, utanStation, vantarVarde, type GarAttGora, type Om } from './gargora';
import { PROJEKT, PROJEKT_LIST, stationsTid } from './projekt';
import { GORS } from './redskap';
import { SAKER, gruppOf } from './saker';
import { STATIONER, STATION_LIST, StationDef, harStation } from './stationer';
import { forsokUtanPlats } from './teknik';
import { State } from './typer';
import { ar_vatska } from './vatskor';

// summorna för byn just nu, en gång i timmen, med tre decimaler som bristen
export function stationsVardenRakna(s: State) {
  const G = garAttGora(s);
  s.fordonsVarde = fordonsVarden(s, G);
  s.stationsVikt = stationsSummor(s, G);
}
// frågan som något vore annorlunda (steg 16.3.552): bara stationerna st, och som om någon vuxen kunde teknikerna tek. dygn = så länge
// maten och veden räcker, när den som frågar redan räknat det
export interface StationsFraga { st?: readonly string[]; tek?: readonly string[]; dygn?: readonly [mat: number, ved: number] }
export const dygnKvar = (s: State): [number, number] => [foodDays(s), woodDays(s)];
// summan för var och en av stationerna byn saknar
export function stationsSummor(s: State, G = garAttGora(s), fraga?: StationsFraga): Record<string, number> | undefined {
  const ut = Object.entries(stationsVantar(s, G, fraga)).map(([k, r]) => [k, Math.round(r.reduce((a, q) => a + q.v, 0) * 1000) / 1000] as const).filter(q => q[1] > 0);
  return ut.length ? Object.fromEntries(ut) : undefined;
}
// stenens värde på det billigaste fordon som kan köra den, som byn saknar och kan göra när materialet finns eller går att skaffa
function fordonsVarden(s: State, { projektGar }: GarAttGora): Record<string, number> | undefined {
  const f = stenFordon(s).map(q => ({ k: gruppOf(q.sak), lass: q.lass })).filter(q => PROJEKT[q.k]?.brist(s) > 0 && projektGar(q.k)).sort((a, b) => PROJEKT[a.k].kostnad(s) - PROJEKT[b.k].kostnad(s))[0];
  const v = f ? Math.round(stenensVarde(s, f.lass) * 1000) / 1000 : 0;
  return v > 0 ? { [f!.k]: v } : undefined;
}
// det som väntar på varje station byn saknar och någon vuxen kan bygga: projektets id, vikten × bristen och ledet (i led 3 teknikens id, i led 4 handlingen och tiden stationen sparar i den)
export interface StationsVantar { k: string; v: number; led: 1 | 2 | 3 | 4 }
export function stationsVantar(s: State, G = garAttGora(s), fraga: StationsFraga = {}): Record<string, StationsVantar[]> { return medFragor(s, () => stationsVantarNu(s, G, fraga)); }
function stationsVantarNu(s: State, G: GarAttGora, { st: bara, tek, dygn = dygnKvar(s) }: StationsFraga): Record<string, StationsVantar[]> {
  const { klar, kanByggas, satten, kan, projektGar } = G;
  const varde = vantarVarde(s);
  const kunna: Om | undefined = tek && { id: `kan ${tek.join()}`, tek };
  const garAlls = minne(k => projektGar(k, kunna)), kravs = minne(k => [redskapTill(actAv(k)), ...satten(k).map(q => q.av)]);
  const ut: Record<string, StationsVantar[]> = {}, forsok = forsokUtanPlats(s, ...dygn, m => kan(m, 1));
  for (const st of STATION_LIST) {
    if (bara && !bara.includes(st) || harStation(s, st)) continue;
    const om: Om = { ...utanStation(st), ...(tek ? { id: `${st} kan ${tek.join()}`, tek } : {}) }, provas = forsok.filter(f => f.vid.includes(st));
    const tid = stationsTid(s, st).filter(q => !BARA.has(q.act) || klar(q.act)); // utan en station där det bara görs finns inget arbete att spara tid i
    if (!(STATIONER[st] as StationDef).bara && !provas.length && !tid.length || !kanByggas(st, kunna)) continue;
    const har1 = PROJEKT_LIST.filter(k => { const a = actAv(k); return a !== undefined && BARA.get(a) === st && !klar(a) && garAlls(k); });
    // det byn bara kan få genom dem, och projekten som behöver något av det, som material eller som redskapet deras arbete kräver (steg 16.3.458): varje sätt att göra dem går förbi stationen
    const nytt = new Set(har1.flatMap(k => [gerAv(k), ...(GORS[k] ?? [])]).filter(m => SAKER[m] || ar_vatska(m)));
    const nasta = !nytt.size ? [] : PROJEKT_LIST.filter(k => k !== st && !har1.includes(k) && kravs(k).some(av => av.some(([ms, n]) => ms.some(m => nytt.has(m) && !kan(m, n, om)))) && varde(k) > 0 && garAlls(k) && !projektGar(k, om));
    const vantar = new Set([...har1, ...nasta].map(actAv));
    const rader: StationsVantar[] = [...perBrist([...har1, ...nasta], varde).map(q => ({ ...q, led: har1.includes(q.k) ? 1 as const : 2 as const })), ...provas.map(f => ({ k: f.id, v: PROJEKT[st].vikt * f.b, led: 3 as const })),
      ...tid.filter(q => !vantar.has(q.act)).map(q => ({ k: q.act, v: q.v, led: 4 as const }))];
    if (rader.length) ut[st] = rader;
  }
  return ut;
}
