import { Bit, MATERIAL, bitsOf, klarDirekt } from './byggnad';
import { fotas, treeOn } from './bygg';
import { SKOG, fallTid } from './skog';
import { stubbeOn } from './stubbar';
import { HOUR, MIN, State, W } from './typer';

// ---------- arbetet som återstår i ett hus (steg 16.3.540, Stubbar i fliken Världen) ----------
// Ett ställe säger hur mycket arbete som återstår innan ett hus är klart: bitarna som inte är färdiga, med foten under dem, och
// stubbarna och träden under dem, var sak med den tid den tar en ovan utan bättre redskap och utan det som redan är gjort. Den
// som vill veta hur stor del av huset en sak är delar sakens tid med husets (stubben, stubbHinder i skog.ts). Allt räknas i
// hela millisekunder, så att det som är hela resten är exakt 1.
// arbetet som är kvar på en bit: foten och väggen eller golvet
export function bitArbete(b: Bit) {
  if (b.b >= 1) return 0;
  const M = MATERIAL[b.m];
  return Math.round((M?.tim ?? 0) * HOUR * (1 - b.b)) + (fotas(b) ? Math.round(M.fot!.min * MIN * (1 - (b.fot ?? 0))) : 0);
}
// stubben och trädet under en bit, som ska bort: trädet också där biten är klar direkt, som en öppning (buildJob i bygg.ts fäller det)
export const STUBB_ARBETE = () => Math.round(SKOG.stubbeMin * MIN);
function underBit(s: State, b: Bit) {
  const i = b.y * W + b.x;
  return (b.b < 1 && stubbeOn(s, b.x, b.y) ? STUBB_ARBETE() : 0)
    + ((b.b < 1 || klarDirekt(b.m)) && treeOn(s, b) ? Math.max(0, Math.round(fallTid(s, i) - (s.halvfallt?.[i] ?? 0))) : 0);
}
// arbetet som återstår i varje hus (husets id -> ms), räknat på en gång för alla husen
export function husArbete(s: State): Map<number, number> {
  const ut = new Map<number, number>();
  for (const b of bitsOf(s)) if (b.hus !== undefined) { const t = bitArbete(b) + underBit(s, b); if (t > 0) ut.set(b.hus, (ut.get(b.hus) ?? 0) + t); }
  return ut;
}
// den del av huset som stubben under biten b är: dess egen tid av allt arbete som återstår. Biten på stubben är inget annat
// arbete att göra i stället (den går inte att börja på förrän stubben är borta) och räknas inte in, så att den enda stubben
// under ett hus där allt annat är klart är hela resten, 1. En bit utan hus (en väg, en brygga) väger som förut 1
export const stubbDel = (b: Bit, kvar: Map<number, number>) => b.hus === undefined ? 1 : STUBB_ARBETE() / (kvar.get(b.hus)! - bitArbete(b));
