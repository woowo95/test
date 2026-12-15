// Tron får fäste mäts (steg 16.3.173): de tre målen i Tron får fäste (fliken Samhället) för en by, mätta medan byn körs,
// och raderna npm run balans visar för alla byar. Målen: en tro grundas i de flesta byar med minst 20 vuxna inom 35 dygn
// (35 år i spelet), minst nio av tio vuxna har en tro när byn haft en tro i 20 dygn (20 år i spelet), och flera
// trosriktningar finns i en del av byarna. Talen ses över i fasens Balans om målen inte nås, inte här.
import { DAY, vuxnaOf } from '../sim';
import type { State } from '../sim';

// målen, som de står i designdokumentet
export const TROMAL = { dygn: 35, vuxna: 20, tid: 20, andel: 0.9 };

export interface TroMal {
  vuxna: number; troende: number; tron: number; dygn: number; // när körningen slutar: de vuxna, de vuxna med en tro, de levande trosriktningarna och den äldsta levande trons ålder i dygn
  vuxna35?: number; // de vuxna när byn var TROMAL.dygn dygn gammal (saknas om körningen var kortare)
  forsta?: number; // dygn från grundandet till den första tron (saknas om ingen tro grundats)
  tjugo?: { vuxna: number; troende: number }; // de vuxna och de vuxna med en tro när byn haft en tro i TROMAL.tid dygn
}

// den första tron som grundats i byn, också en som tagit slut
const forstaTro = (s: State) => (s.tron ?? []).reduce((m, t) => Math.min(m, t.t), Infinity);

// mäter en by som grundades vid t0: steg(s) anropas efter varje slag, ut(s) när körningen slutar. Läser bara byn
export function troMatare(t0: number) {
  let vuxna35: number | undefined, tjugo: TroMal['tjugo'];
  const steg = (s: State) => {
    if (vuxna35 === undefined && s.now - t0 >= TROMAL.dygn * DAY) vuxna35 = vuxnaOf(s).length;
    const f = forstaTro(s);
    if (!tjugo && s.now - f >= TROMAL.tid * DAY) { const v = vuxnaOf(s); tjugo = { vuxna: v.length, troende: v.filter(p => p.tro !== undefined).length }; }
  };
  const ut = (s: State): TroMal => {
    steg(s); // det sista slaget, också om körningen slutar precis på ett mål
    const v = vuxnaOf(s), tron = (s.tron ?? []).filter(t => t.slut === undefined), f = forstaTro(s);
    return { vuxna: v.length, troende: v.filter(p => p.tro !== undefined).length, tron: tron.length, dygn: tron.length ? Math.max(...tron.map(t => (s.now - t.t) / DAY)) : 0,
      vuxna35, forsta: Number.isFinite(f) ? (f - t0) / DAY : undefined, tjugo };
  };
  return { steg, ut };
}

// de tre målen för byarna, en rad var (dagar: körningens längd i dygn)
export function troMalRader(rs: TroMal[], dagar: number): string[] {
  const { dygn, vuxna, tid, andel } = TROMAL;
  const stora = rs.filter(r => (r.vuxna35 ?? 0) >= vuxna), inom = (r: TroMal) => r.forsta !== undefined && r.forsta <= dygn;
  const rad1 = dagar < dygn ? `ej mätt (körningen är kortare än ${dygn} dygn)`
    : `${stora.filter(inom).length} av ${stora.length} byar med minst ${vuxna} vuxna (alla byar: ${rs.filter(inom).length} av ${rs.length})`;
  const andelar = rs.filter(r => r.tjugo?.vuxna).map(r => r.tjugo!.troende / r.tjugo!.vuxna).sort((a, b) => a - b);
  const rad2 = andelar.length ? `${andelar.map(a => Math.round(100 * a)).join(' ')} %, minst ${Math.round(100 * andel)} % i ${andelar.filter(a => a >= andel - 1e-9).length} av ${andelar.length} byar`
    : `ingen by har haft en tro i ${tid} dygn`;
  return [
    'Tron får fäste:',
    `  en tro inom ${dygn} dygn (målet: de flesta): ${rad1}`,
    `  vuxna med en tro när byn haft en tro i ${tid} dygn (målet: minst ${Math.round(100 * andel)} %): ${rad2}`,
    `  flera trosriktningar (målet: en del av byarna): ${rs.filter(r => r.tron > 1).length} av ${rs.length} byar`,
  ];
}
