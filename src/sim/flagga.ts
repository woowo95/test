// ---------- byns flagga (steg 15.5.11, Striden i detalj: Byns flagga i fliken Människan) ----------
// Varje by har en flagga som syns. Flaggan sätts ihop av delar i registret FLAGGDELAR: formen, kanten, fältet och motivet;
// en ny del är en ny rad. Delarna väljs ur byns frö och historia (hash3, ingen slumpföljd dras), så två byar får sällan samma
// flagga och samma by får samma flagga i spelet och i ikappräkningen. Motivet väljs ur det byn minns och tror: djuret byn
// fällt, gudens djur i tron eller grundarens binamn, och annars ur fröet. Färgerna väljs bland dem vars växter byn
// har eller kan få (flaggVal), och flaggan får de valda vars växter finns i förrådet när banret vävs, så en by utan färgväxter har en ofärgad flagga; växterna är material som banret behöver (flaggVaxter).
// Byns flagga är s.flagga när banret vävts (steg 15.5.12: banret vävs med flaggan som den ser ut då), annars räknas den nu.
// Byarna i världen får sin flagga på samma sätt ur världens frö och radens nummer, tron och kunskapen (radFlagga).
// Bilden (16 punkter per ruta, platshållare tills Björn valt i bildstilen) ritas i ui/flaggbild.ts.
import { hemRad, type State } from './typer';
import type { Varlden } from './varlden';
import type { VarldRad } from './radtal';
import { hash3 } from './slump';
import { FARG_LIST, FARGER, type FargId } from './farg';
import { gudarOf, troOf, type GudOmr } from './religion';
import type { IntryckTyp } from './rykten';
import { alive, living } from './folk';
import { amountOf, iHelaForradet } from './lager';
import { knows } from './teknik';
import { FYND, vildNaraByn, type FyndId } from './fynd';
import { GRODOR, faltOf, rutorAv } from './odling';

// en del: namnet, och för motiven det i byns minne och tro som kan ge motivet
export interface FlaggDel { namn: string }
export interface MotivDel extends FlaggDel {
  fallt?: (s: State) => boolean; // byn har fällt djuret
  gud?: GudOmr[]; // en gud med det här området i byns största tro
  binamn?: IntryckTyp[]; // grundarens binamn
  ord?: string[]; // ord i trons namn (byarna i världen, som bara har trons namn)
}
export const FLAGGDELAR = {
  form: {
    trekant: { namn: 'Trekant' },
    kvarts: { namn: 'Kvarts cirkel' },
    vimpel: { namn: 'Smal vimpel' },
  } as Record<string, FlaggDel>,
  kant: {
    rak: { namn: 'Rak' },
    flikar: { namn: 'Med flikar' },
    fransar: { namn: 'Med fransar' },
  } as Record<string, FlaggDel>,
  falt: {
    en: { namn: 'En färg' },
    langs: { namn: 'Delad på längden' },
    tvars: { namn: 'Delad på tvären' },
    snett: { namn: 'Delad snett' },
  } as Record<string, FlaggDel>,
  motiv: {
    korp: { namn: 'Korp', gud: ['doden', 'kriget'], ord: ['Korp', 'Död', 'Natt'] },
    varg: { namn: 'Varg', gud: ['jakt'], binamn: ['vargdodare'], ord: ['Varg', 'Ulv'] },
    bjorn: { namn: 'Björn', fallt: s => s.bjornFalld !== undefined || (s.stat?.bjornDodadIStrid ?? 0) > 0, gud: ['atten'], binamn: ['bjorndodare'], ord: ['Björn'] },
    orm: { namn: 'Orm', ord: ['Orm'] },
    orn: { namn: 'Örn', gud: ['aska'], ord: ['Örn', 'Sky', 'Åsk'] },
    hjort: { namn: 'Hjort', gud: ['jakt'], ord: ['Hjort', 'Jakt'] },
    skepp: { namn: 'Skepp', gud: ['sjon'], ord: ['Sjö', 'Våg', 'Djup'] },
    yxa: { namn: 'Yxa', gud: ['kriget', 'hantverk'], binamn: ['stark'], ord: ['Yx', 'Strid', 'Hugg'] },
    sol: { namn: 'Sol', gud: ['solen', 'elden'], ord: ['Sol', 'Ljus', 'Eld'] },
    trad: { namn: 'Träd', gud: ['skord'], ord: ['Träd', 'Ask', 'Ek'] },
    runa: { namn: 'Runa', ord: ['Run'] },
  } as Record<string, MotivDel>,
};
export type FlaggDelSlag = keyof typeof FLAGGDELAR;
// en flagga: delarna och färgerna (undefined = ofärgad ylle)
export interface Flagga { form: string; kant: string; falt: string; motiv: string; f1?: FargId; f2?: FargId }

const valj = <T>(l: readonly T[], h: number): T => l[Math.min(l.length - 1, Math.floor(h * l.length))];
const delar = (k: FlaggDelSlag) => Object.keys(FLAGGDELAR[k]);
const MOTIV = FLAGGDELAR.motiv;

// högst två färger ur fröet a och b, bland farger
function valjFarger(a: number, b: number, farger: FargId[]): FargId[] {
  const h = (i: number) => hash3(a, b, i, 0x0f1a66a);
  if (!farger.length) return [];
  const f1 = valj(farger, h(5)), rest = farger.filter(f => f !== f1);
  return rest.length ? [f1, valj(rest, h(6))] : [f1];
}
const BYFLAGGA = 0x5eed; // huvudbyns b i fröet
// delarna ur fröet a och b, med motivet ur kandidaterna (det byn minns och tror) och de valda färgerna f1 och f2 (högst två)
function satt(a: number, b: number, kand: string[], [f1, f2]: FargId[]): Flagga {
  const h = (i: number) => hash3(a, b, i, 0x0f1a66a);
  const motiv = valj(kand.length ? kand : delar('motiv'), h(4));
  // en enda färg (eller ingen) ger ett fält i en färg, med två är det delat
  const falt = f2 === undefined && f1 !== undefined ? 'en' : valj(delar('falt'), h(3));
  return { form: valj(delar('form'), h(1)), kant: valj(delar('kant'), h(2)), falt, motiv, ...f1 ? { f1 } : {}, ...f2 ? { f2 } : {} };
}

// motiven ur huvudbyns minne och tro: djuret byn fällt, gudarna i byns största tro och grundarens binamn
export function flaggMotiv(s: State): string[] {
  const folk = s.people.filter(alive), n = new Map<number, number>();
  for (const p of folk) if (p.tro !== undefined) n.set(p.tro, (n.get(p.tro) ?? 0) + 1);
  const storst = [...n].sort((x, y) => y[1] - x[1] || x[0] - y[0])[0], tr = storst && troOf(s, storst[0]);
  const omr = new Set<string>(tr ? gudarOf(tr).flatMap(g => g.omr) : []);
  const grundare = s.people.filter(p => p.grundare).sort((x, y) => x.id - y.id)[0];
  const ut: string[] = [];
  for (const [k, d] of Object.entries(MOTIV)) {
    if (d.fallt?.(s) || d.gud?.some(g => omr.has(g)) || (grundare?.binamn && d.binamn?.includes(grundare.binamn.k))) ut.push(k);
  }
  return ut;
}
// färgerna som har ett eget bad (en by i världen som kan Färgning färgar med dem)
const BADFARGER = FARG_LIST.filter(f => (FARGER as Record<string, { av?: unknown }>)[f].av);
// det som finns i hela byns förråd, också när frågan ställs inom räckhåll för den som väver (iRackhall i lager.ts, steg 16.3.42)
const iForradet = (s: State, k: string) => iHelaForradet(() => amountOf(s, k));
// växer färgväxten k där byn kan få den (steg 16.3.42): på byns åkrar (en ruta som växer eller är mogen med en gröda i GRODOR som
// ger k), eller vild nära byn (värmekartan för k, vildNaraByn i fynd.ts)
const grodorFor = (k: string) => Object.keys(GRODOR).filter(g => (GRODOR as Record<string, { sak: string }>)[g].sak === k);
function vaxerNara(s: State, k: string) {
  const gr = grodorFor(k);
  if (gr.length && faltOf(s).some(f => rutorAv(f).some(r => (r.st === 'vaxer' || r.st === 'mogen') && !!r.g && gr.includes(r.g)))) return true;
  return k in FYND && vildNaraByn(s, k as FyndId);
}
// växterna till ett bad i färgen f som byn kan få: sättet som redan finns i förrådet, annars, när någon levande kan Färgning
// (samlar), det första där allt finns i förrådet eller växer på åkrarna eller vilt nära byn. undefined när färgen inte går att få
function badVaxter(s: State, f: FargId, samlar: boolean) {
  const alt = (FARGER as Record<string, { av?: Record<string, number>[] }>)[f].av!, har = ([k, n]: [string, number]) => iForradet(s, k) >= n;
  return alt.find(a => Object.entries(a).every(har)) ?? (samlar ? alt.find(a => Object.entries(a).every(x => har(x) || vaxerNara(s, x[0]))) : undefined);
}
const kanFargas = (s: State) => living(s).some(p => knows(p, 'fargning'));
// färgerna byn kan få (steg 16.1.83, 16.3.42): de med eget bad vars växter finns eller går att skörda eller samla (badVaxter)
export const flaggFarger = (s: State): FargId[] => { const samlar = kanFargas(s); return BADFARGER.filter(f => !!badVaxter(s, f, samlar)); };
// flaggans egna färger (steg 16.3.420): högst två, valda ur byns frö bland färgerna byn kan få, i badens ordning
export const flaggVal = (s: State): FargId[] => valjFarger(s.seed, BYFLAGGA, flaggFarger(s));
// färgväxterna banret behöver (steg 16.3.42 och 16.3.420, Striden i detalj: Byns flagga): när någon levande kan Färgning, växterna
// till ett bad i var och en av flaggans egna färger, summan när två bad tar samma växt. Banrets projekt (baner.ts) har dem i
// receptet, så att byn skördar eller samlar dem som annat material, och banret vävs när de finns
export function flaggVaxter(s: State): Record<string, number> {
  const ut: Record<string, number> = {};
  if (!kanFargas(s)) return ut;
  for (const f of flaggVal(s)) for (const [k, n] of Object.entries(badVaxter(s, f, true)!)) ut[k] = (ut[k] ?? 0) + n;
  return ut;
}
// växterna banret behöver finns i förrådet (steg 16.3.42)
export const flaggVaxterFinns = (s: State) => Object.entries(flaggVaxter(s)).every(([k, n]) => iForradet(s, k) >= n);
// huvudbyns flagga nu (utan banret): de valda färgerna vars växter finns i förrådet. valda = färgerna som redan är valda
export const flaggaNu = (s: State, valda = flaggVal(s)): Flagga => satt(s.seed, BYFLAGGA, flaggMotiv(s), valda.filter(f => !!badVaxter(s, f, false)));
// byns flagga: den på banret som vävts senast, annars som den skulle vävas nu; en väckt by har radens (steg 16.3.538)
export function byFlagga(s: State): Flagga {
  const vl = s.varld, r = s.vackt === undefined ? undefined : vl?.rader?.find(x => x.nr === s.vackt);
  return s.flagga ?? (vl && r ? radFlagga(vl, r) : flaggaNu(s));
}

// en by i världens flagga, ur världens frö och radens nummer, och motivet ur orden i trons namn (raden minns inget mer)
export function radFlagga(vl: Varlden, r: VarldRad): Flagga {
  const kand = r.tro ? Object.entries(MOTIV).filter(([, d]) => d.ord?.some(o => r.tro!.namn.includes(o))).map(([k]) => k) : [];
  const farger = r.tek.includes('fargning') ? BADFARGER : [];
  return satt(vl.fro, r.nr, kand, valjFarger(vl.fro, r.nr, farger));
}
// flaggan för världsplatsen nr: byns egen, annars radens. Huvudbyns flagga finns bara i huvudbyn: i en väckt by ges s = huvudbyn
export function platsFlagga(s: State, nr: number): Flagga | undefined {
  const vl = s.varld, p = vl?.platser?.find(q => q.nr === nr);
  if (!vl || p?.by === undefined) return undefined;
  if (p.by === hemRad(s)) return byFlagga(s);
  const r = vl.rader?.find(x => x.nr === p.by);
  return r ? radFlagga(vl, r) : undefined;
}
// flaggan för radens nummer (färderna bär sin bys flagga)
export function radensFlagga(s: State, nr: number): Flagga | undefined {
  const vl = s.varld;
  if (!vl) return undefined;
  if (nr === hemRad(s)) return byFlagga(s);
  const r = vl.rader?.find(x => x.nr === nr);
  return r ? radFlagga(vl, r) : undefined;
}
// en nyckel för flaggan (bilden sparas per flagga)
export const flaggNyckel = (f: Flagga) => `${f.form}.${f.kant}.${f.falt}.${f.motiv}.${f.f1 ?? ''}.${f.f2 ?? ''}`;
// flaggan i ord: "Björn på rött och blått"
export function flaggText(f: Flagga): string {
  const fn = (x?: FargId) => x ? FARGER[x].namn.toLowerCase() : 'ofärgat';
  return `${MOTIV[f.motiv]?.namn ?? f.motiv} på ${fn(f.f1)}${f.f2 ? ` och ${fn(f.f2)}` : ''}, ${FLAGGDELAR.form[f.form]?.namn.toLowerCase()}`;
}
