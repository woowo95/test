import { liten } from './ord';
import { DAY, State } from './typer';
import { GUD_OMR, Tro, teckenText, tolkning, troende } from './religion';
import { HELIGA_PLATSER, heligaFor, hogtidNamn, prastSort } from './kult';
import { budNamn } from './kyrka';
import { troshusAv } from './troshus';
import { byId } from './folk';

// Trons berättelse växer med tron (steg 11.1.23) och står kvar (steg 16.3.325): ett stycke för varje sak tron har fått, så att en
// personlig tro har ett par meningar och en kyrka en hel berättelse. Varje rad i registret säger om tron har saken och skriver
// stycket i dåtid om hur det gick till. Den dag har() först stämmer skrivs texten och sparas på tron (Tro.stycken), och den ändras
// inte sedan: prästen kan dö och budet tas bort, men berättelsen minns dem. Ingen slump dras
const och = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} och ${xs[xs.length - 1]}`;
// de första av något tron har fått: den tidigaste och de som kom samma dygn
const forsta = <T extends { t: number }>(xs: T[]): T[] => { const t0 = Math.min(...xs.map(x => x.t)); return xs.filter(x => x.t - t0 < DAY); };
const NAMN = 5; // så många av de första troende nämns vid namn, de andra räknas
export interface SparatStycke { id: string; t: number; text: string }
export interface TroStycke { id: string; har(s: State, tr: Tro): boolean; text(s: State, tr: Tro): string }
const hogtiderna = (tr: Tro) => (tr.bud ?? []).filter(b => b.id === 'hogtid');
const husen = (s: State, tr: Tro) => troshusAv(s, tr).flatMap(h => h.klar ? [{ t: h.klar, namn: h.namn }] : []);
export const TROSTYCKEN: TroStycke[] = [
  // en tro som fick sitt namn utan att byn berättat om tecknet (ber) kom färdig utifrån (troUtifran i religion.ts)
  { id: 'tecknet', har: () => true, text: (_s, tr) => tr.namn && !tr.ber ? `Tron kom till byn utifrån år ${tr.ar}. Så här lärde den: ${tolkning(tr)}` : `Det började år ${tr.ar} med ${teckenText(tr.k, tr.om)}. Så här tolkade ${tr.gnamn} det: ${tolkning(tr)}` },
  { id: 'namnet', har: (_s, tr) => !!tr.namn, text: (s, tr) => {
    const n = [tr.gnamn, ...troende(s, tr).filter(p => p.id !== tr.grundare).map(p => p.name)], fler = n.length - NAMN;
    return `Tron fick heta ${tr.namn}, och ${n.length === 1 ? 'den' : 'de'} första troende i byn var ${och(fler > 1 ? [...n.slice(0, NAMN), `${fler} till`] : n)}.`;
  } },
  { id: 'gudarna', har: (_s, tr) => !!tr.gudar?.length, text: (_s, tr) => { const g = forsta(tr.gudar!); return g.length === 1 ? `${g[0].namn} blev dess första gud och rådde över ${GUD_OMR[g[0].omr[0]].om}.` : `${och(g.map(x => x.namn))} blev dess första gudar.`; } },
  { id: 'platsen', har: (s, tr) => heligaFor(s, tr).length > 0, text: (s, tr) => { const h = forsta(heligaFor(s, tr)); return `${och(h.map(x => HELIGA_PLATSER[x.k].namn))} blev ${h.length > 1 ? 'dess första heliga platser' : 'dess första heliga plats'}.`; } },
  { id: 'prasten', har: (s, tr) => !!byId(s, tr.prast), text: (s, tr) => { const p = byId(s, tr.prast)!; return `${p.name} blev dess första ${prastSort(tr, p.sex).toLowerCase()}.`; } },
  { id: 'buden', har: (_s, tr) => !!tr.bud?.length, text: (s, tr) => { const b = forsta(tr.bud!); return `De troende antog ${b.length === 1 ? 'sitt första bud' : 'sina första bud'}: ${och(b.map(x => liten(budNamn(s, x))))}.`; } },
  { id: 'hogtiden', har: (_s, tr) => hogtiderna(tr).length > 0, text: (_s, tr) => `De började fira ${och(forsta(hogtiderna(tr)).map(b => liten(hogtidNamn(b.v))))} varje år.` },
  { id: 'huset', har: (s, tr) => husen(s, tr).length > 0, text: (s, tr) => { const h = forsta(husen(s, tr)); return `Tron fick ${h.length === 1 ? 'sitt första hus' : 'sina första hus'}: ${och(h.map(x => x.namn))}.`; } },
  { id: 'helgonen', har: (_s, tr) => !!tr.helgon?.length, text: (_s, tr) => `${och(forsta(tr.helgon!).map(x => x.namn))} blev dess första helgon.` },
];
// skriver de stycken tron har fått men inte har skrivna än: när tron börjar (religion.ts) och en gång om dygnet (TAKTER)
export function skrivStycken(s: State, tr: Tro) {
  for (const d of TROSTYCKEN) if (!tr.stycken?.some(x => x.id === d.id) && d.har(s, tr)) (tr.stycken ??= []).push({ id: d.id, t: s.now, text: d.text(s, tr) });
}
export function troberattelseDygn(s: State) { for (const tr of s.tron ?? []) if (tr.slut === undefined) skrivStycken(s, tr); }
// styckena läggs sist när de skrivs, så listan står redan i tidsordning
export const trosBerattelse = (tr: Tro) => (tr.stycken ?? []).map(x => x.text).join(' ');
