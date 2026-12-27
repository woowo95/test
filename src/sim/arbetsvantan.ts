// Ett redskap är värt arbetet som inte går att göra utan det (steg 16.3.458, Hur akut byn behöver arbete i fliken Människan). Ett
// arbete som kräver ett redskap byn saknar får inga timmar, så tiden redskapet sparar är noll. Då räknas det som väntar på arbetet i
// stället: arbetsVantan läser registret VANTAR, där varje system svarar för sitt, och ger varje redskap summan av det som väntar på
// det. Redskapets vikt är det största av summan och tiden det sparar i de andra arbetena (redskapVikter i projekt.ts, timmens rad
// arbetstimmarna i TAKTER). När byn har ett av redskapen arbetet kräver väntar inget projekt, och vikten är bara tiden
import { iFraga, medFragor } from './fraga';
import { nTools } from './agande';
import { actAv, garAttGora, perBrist, redskapI, vantarVarde, type Om } from './gargora';
import { karlVantar } from './forradsmal';
import { ACTS } from './handlingar';
import { PROJEKT, PROJEKT_LIST, PROJEKT_TAL, koVikt, vantanKrok } from './projekt';
import { DJURARTER, djurKvar, slaktBitar } from './redskap';
import { SAKER } from './saker';
import { STATIONER, STATION_LIST, StationDef } from './stationer';
import { ageIndex } from './tid';
import { TILLVERKA, TILLVERKA_LIST } from './tillverka';
import { State } from './typer';
import { varuVarde } from './varde';

// k = det som väntar (projektets id), act = arbetet det är, redskap = redskapen det väntar på (vilket som helst av dem räcker), v = värdet
export interface Vantar { k: string; act?: string; redskap: readonly string[]; v: number }
// ett system per rad. Den får redskapen byn saknar helt, en rad för varje krav: vilket som helst av redskapen i raden räcker
export const VANTAR: Record<string, (s: State, saknas: readonly (readonly string[])[]) => Vantar[]> = {
  projekt: projektenVantar,
  resor: resornaVantar,
  djur: djurenVantar,
};

// kraven i registren: arbetena (kravs i ACTS), stationerna som byggs med ett redskap, det som tillverkas och sakerna som görs med ett.
// Bara redskap som väger sin tid (sparar i projekten); det som också går med något annat (en flinta) prövas av garAttGora
let krav: readonly (readonly string[])[] | undefined;
function kraven() {
  if (krav) return krav;
  const vager = new Set(PROJEKT_LIST.flatMap(k => PROJEKT[k].sparar ?? [])), ut = new Map<string, readonly string[]>();
  const lagg = (ks: readonly string[]) => { const r = redskapI(ks); if (r.some(k => vager.has(k))) ut.set([...r].sort().join(), r); };
  for (const d of Object.values(ACTS)) lagg(Object.entries(d.redskap ?? {}).filter(([, q]) => q!.kravs).map(([k]) => k));
  for (const k of STATION_LIST) { const v = (STATIONER[k] as StationDef).verktyg; if (v) lagg([v]); }
  for (const k of TILLVERKA_LIST) { const v = TILLVERKA[k].verktyg; if (v) lagg([v]); }
  for (const r of Object.values(SAKER)) lagg(Object.keys(r!.skaffa?.verktyg ?? {}));
  return krav = [...ut.values()];
}

// projekten: de vars arbete kräver redskapet, och de som behöver något byn bara kan få med det. De går att göra om redskapet fanns och
// går inte utan det. Vikten är projektets egen, eftersom det som i sin tur väntar på projektet räknas självt
const garMed = (G: ReturnType<typeof garAttGora>, varde: (k: string) => number, k: string, om: Om) => PROJEKT[k].recept ? G.projektGar(k, om) : varde(k) > 0 && G.uppgiftGar(k, om); // uppgiften letar plats: bara när den behövs
function projektenVantar(s: State, saknas: readonly (readonly string[])[]): Vantar[] {
  if (!saknas.length) return [];
  const G = iFraga(s, 'garAttGora', () => garAttGora(s)), varde = vantarVarde(s);
  const gar = (k: string, om: Om) => garMed(G, varde, k, om);
  return saknas.flatMap(redskap => {
    const id = redskap.join(), utan = { id: `utan ${id}`, saknas: redskap }, med = { id: `med ${id}`, finns: redskap };
    return perBrist(PROJEKT_LIST.filter(k => varde(k) > 0 && !gar(k, utan) && gar(k, med)), varde).map(q => ({ ...q, act: actAv(q.k), redskap }));
  });
}

// resorna: den som inte blir av utan behållare för vattnet väntar på dem, tills byn har så många som den behöver (steg 16.3.557). Resan är värd
// sina arbetstimmar per dygn, som väger som timmarna ett redskap sparar (redskapVikt)
function resornaVantar(s: State): Vantar[] {
  return karlVantar(s).map(([k, v]) => ({ k: 'resa', act: 'resa', redskap: [k], v: v * PROJEKT_TAL.tidVarde }));
}

// djuren som väntar på ett arbete som byn inte kan göra alls (raden i ACTS kräver ett redskap, och byn har inget av dem): det de ger utöver
// maten när de slaktas (slaktBitar), i silver gånger PROJEKT_TAL.spel som det andra som står på spel (steg 16.3.598). Har byn ett är
// arbetet inte stoppat, och ett till väger bara tiden. Som för projekten räknas bara det som går att göra när redskapet finns
function djurenVantar(s: State, saknas: readonly (readonly string[])[]): Vantar[] {
  const G = iFraga(s, 'garAttGora', () => garAttGora(s));
  return [...new Set(DJURARTER.map(d => d.act))].flatMap(act => {
    const kravs = Object.entries(ACTS[act].redskap ?? {}).filter(([, q]) => q!.kravs).map(([k]) => k);
    const redskap = saknas.find(r => r.length === kravs.length && r.every(k => kravs.includes(k)));
    if (!redskap || !G.actGar(act, { id: `med ${redskap.join()}`, finns: redskap })) return []; // utan slaktbänk hjälper kniven inte
    const v = PROJEKT_TAL.spel * DJURARTER.reduce((a, d) => { const n = d.act === act ? djurKvar(s, d) : 0; return n > 0 ? a + n * varuVarde(slaktBitar(s, d, ageIndex(s)), 0) : a; }, 0);
    return v > 0 ? [{ k: `djur ${act}`, act, redskap, v }] : [];
  });
}

// allt som väntar på redskapen byn saknar, ur alla system
export function redskapVantar(s: State): Vantar[] {
  const saknas = kraven().filter(r => r.every(k => !nTools(s, k)));
  return Object.values(VANTAR).flatMap(f => f(s, saknas));
}
// kön till varje redskap som väger sin tid (koVikt i projekt.ts, steg 16.3.598): arbetet som redan väntar och går att göra med det
function koAv(s: State): Map<string, number> {
  const G = iFraga(s, 'garAttGora', () => garAttGora(s)), varde = vantarVarde(s);
  return new Map([...new Set(PROJEKT_LIST.flatMap(k => PROJEKT[k].sparar ?? []))].map((j): [string, number] => { const om = { id: `med ${j}`, finns: [j] }; return [j, koVikt(s, j, { projekt: k => garMed(G, varde, k, om), act: a => G.actGar(a, om) })]; }));
}
// summan för varje redskap, eller kön till det när den är mer, med tre decimaler som bristen. Kön och summan är samma väntan i två mått. Det som väntar räknas en gång per redskap, också när flera krav leder till det
export function arbetsVantan(s: State): Map<string, number> { return medFragor(s, () => arbetsVantanNu(s)); } // det byn kan göra räknas en gång för alla systemen
function arbetsVantanNu(s: State): Map<string, number> {
  const per = new Map<string, Map<string, number>>();
  for (const r of redskapVantar(s)) for (const j of r.redskap) { const m = per.get(j) ?? new Map<string, number>(); per.set(j, m.set(r.k, Math.max(m.get(r.k) ?? 0, r.v))); }
  const ko = koAv(s);
  return new Map([...new Set([...per.keys(), ...ko.keys()])].map(j => [j, Math.round(Math.max(ko.get(j) ?? 0, [...per.get(j)?.values() ?? []].reduce((a, v) => a + v, 0)) * 1000) / 1000]));
}
vantanKrok.pa = arbetsVantan;
