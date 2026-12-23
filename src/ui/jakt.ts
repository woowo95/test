import { Djur, DjurBild, JAKTSYN, Person, SEC, SAKER, Task, VAPEN, arFagel, bestamd, flockArtAv, fagelUtseende, stridBild, taskName, taskText } from '../sim';
import { s, ui, vidNyBy } from './lage';
import { kastNu } from './stridbild';

// ---------- jakten som syns (omskriven i steg 4.5.4.1, 16.3.400 och 16.3.401) ----------
// Allt i jakten händer på kartan i simuleringen, och här visas det: smyget och vägen till det hen hämtar är vanliga gångar, och
// kastet, sticket och greppet är slag som i alla strider (ui/stridbild.ts). Bara djuret är med här: medan det är i striden med
// jägaren står det där kämpen är, vid tiden som visas (stridBild.djur, ett läge per stridssteg). Simuleringen ligger före bilden,
// så lägena sparas här tills tiden som visas har passerat dem
//
// Ur den långa kodkartan (steg 16.1.47):
// `jagade` ger djuren som jagas (sitter kvar, flyr med utropstecken eller ligger fällda) och det som är i luften, `jaktText` det
// jägaren gör. Bara bilden; simuleringen läser aldrig detta
const lagen = new Map<number, DjurBild[]>(); // per djur: lägena som inte visats än, och det senaste som visats
vidNyBy.push(() => { lagen.clear(); stridBild.djur.length = 0; });
const LARM_S = 2.5, KVAR_S = 0.5; // så länge syns utropstecknet, och så länge (sekunder) efter det sista läget syns djuret där

// varje bildruta: lägena som simuleringen lagt till tas emot, och de som visats klart tas bort
export function samlaJakt() {
  for (const d of stridBild.djur.splice(0)) { const l = lagen.get(d.id); if (l) l.push(d); else lagen.set(d.id, [d]); }
  for (const [id, l] of lagen) {
    while (l.length > 1 && l[1].t <= ui.nu && (l[0].lage !== 'flykt' || l[0].t < ui.nu - LARM_S * SEC)) l.shift();
    if (l[l.length - 1].t < ui.nu - KVAR_S * SEC) lagen.delete(id);
  }
}
type P = { x: number; y: number };
// djuret i de former texterna behöver: haren, rådjuret (steg 6.6.2) och fågeln (steg 6.6.3)
function djurOrd(f: { id: number }) {
  const fl = flockArtAv(f.id);
  return fl ? { best: `${fl.namn}et`, obest: `ett ${fl.namn}` } : arFagel(f.id) ? { best: 'fågeln', obest: 'en fågel' } : { best: 'haren', obest: 'en hare' };
}
// det jägaren gör just nu (Gör just nu, steg 4.5.4.1), ur uppgiften: smyger, siktar, hämtar eller väntar
function jaktText(t: Task): string | undefined {
  if (t.phase !== 'do') return undefined;
  if (t.smyg) return `smyger mot ${djurOrd(t.smyg).obest}`;
  if (!t.kast) return undefined;
  if (t.kast.strid !== undefined) return 'siktar';
  const m = t.kast.hamta[0], namn = m && (VAPEN[m.k as keyof typeof VAPEN]?.namn ?? bestamd(SAKER[m.k]!.namn)[0]);
  return m ? `hämtar ${namn.toLowerCase()}` : 'står stilla och väntar';
}
// symbolen över jägarens huvud: siktar, eller hämtar det hen kastat eller fällt
export const jaktMark = (t: Task) => t.kast && (t.kast.strid !== undefined ? 'a_sikta' : 'a_jaga');

// djuren som någon jagar just nu: var de syns, om de har fallit, och om de nyss såg jägaren (utropstecknet).
// Spjutet, stenen eller pilen i luften: från, till och hur långt det kommit
export interface JagadKanin { id: number; x: number; y: number; ligger: boolean; larm: boolean; art: Djur['art']; u?: number } // u: fågelns utseende
export function jagade(): { kaniner: JagadKanin[]; kast: { fran: P; till: P; k: number; sten: boolean }[] } {
  const kaniner: JagadKanin[] = [];
  for (const [id, l] of lagen) {
    let i = l.length - 1; while (i > 0 && l[i].t > ui.nu) i--;
    const a = l[i], b = l[i + 1] ?? a;
    if (a.art === 'varg' || a.art === 'bjorn' || a.t > ui.nu || a.lage === 'borta') continue;
    const u = b === a ? 0 : (ui.nu - a.t) / (b.t - a.t), flydde = l.find(d => d.lage === 'flykt');
    kaniner.push({ id, x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, ligger: a.lage === 'dod' || a.lage === 'nere', larm: !!flydde && flydde.t <= ui.nu && ui.nu < flydde.t + LARM_S * SEC, art: a.art as Djur['art'], ...(arFagel(id) ? { u: fagelUtseende(s, id, a.t) } : {}) });
  }
  return { kaniner, kast: kastNu(ui.nu, JAKTSYN.kastFart).map(({ h, k }) => ({ fran: { x: h.fx, y: h.fy }, till: { x: h.mx, y: h.my }, k, sten: !!(VAPEN[h.v as keyof typeof VAPEN] as { kast?: { mark?: true } })?.kast?.mark })) };
}
// texten under Gör just nu: det jägaren gör i bilden, annars uppgiftens text (handlingar.ts)
export const gorText = (p: Person, t: Task) => { const b = bytesNu(p); if (b) return b; const j = jaktText(t); return j ? `${taskName(t)}: ${j}` : taskText(t); };
// den som byter (steg 9.2.46): Köpslår medan hen förhandlar med handlaren, Byter medan filtarna med ett byte ligger ute, i
// stället för arbetet som avbröts
export function bytesNu(p: Person): string | undefined {
  const a = s.handlare?.affar;
  if (a && a.vem === p.id && a.fas !== 'hem') return a.fas === 'hamta' ? 'Köpslår: hämtar det hen ska bjuda' : 'Köpslår med handlaren';
  const f = (s.filtar ?? []).find(x => x.vem === p.id && x.byt !== undefined && x.handlare === undefined && ui.nu >= x.byt && ui.nu < x.slut);
  return f ? 'Byter' : undefined;
}
