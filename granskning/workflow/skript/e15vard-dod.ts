// eftertest15 vård: stega en sparad by (eller en ny by ur ett frö) n dygn och räkna döden, olyckorna och vården
import './utc';
import '../sim';
import { createState, step, living, ageOf, State, OLYCKOR } from '../sim';
import { BEAT, START, STEG_DYGN } from './kor';
import { lasBy, sparaBy } from './delby';
const [src, dagar] = [process.argv[2], Number(process.argv[3] ?? 20)];
const s: State = src.startsWith('seed:') ? createState(Number(src.slice(5)), START) : lasBy(src);
const t0 = s.now, st0 = { ...(s.stat ?? {}) } as Record<string, number>;
const fore = new Set(s.people.filter(p => !p.died).map(p => p.id));
const pop0 = living(s).length;
const farlig: Record<string, number> = {};
let minPop = pop0, maxPop = pop0;
const T0 = performance.now();
for (let d = 0; d < dagar; d++) {
  for (let i = 0; i < STEG_DYGN; i++) {
    step(s, BEAT);
    for (const p of living(s)) { const t = p.task; if (t && t.phase === 'do' && (OLYCKOR as any)[t.act]) farlig[t.act] = (farlig[t.act] ?? 0) + BEAT / 3600; }
  }
  const n = living(s).length; minPop = Math.min(minPop, n); maxPop = Math.max(maxPop, n);
}
const doda = s.people.filter(p => p.died !== undefined && p.died > t0).map(p => ({ namn: p.name, orsak: p.cause, alder: Math.floor(ageOf(p, p.died!)), dygn: +((p.died! - t0) / 864e5).toFixed(1), gast: !!p.gast, ute: p.ute !== undefined, varFore: fore.has(p.id) }));
const st = (s.stat ?? {}) as Record<string, number>;
const diff: Record<string, number> = {};
for (const k of Object.keys(st)) { const v = (st[k] ?? 0) - (st0[k] ?? 0); if (v && /^(dog |olyckor|infekt|kallbrand|amputerat|sytt|vardFel|avsnor|svimmat|sar tryckta|forband|infMot|fodda|doda|vard|benSatt|men$|förfrysn|skador$|bistick|delar)/.test(k)) diff[k] = +v.toFixed(2); }
console.log(JSON.stringify({ src, dagar, pop0, pop1: living(s).length, minPop, maxPop, ms: Math.round(performance.now() - T0), doda, diff, farligTim: Object.fromEntries(Object.entries(farlig).map(([k, v]) => [k, +v.toFixed(1)])) }));
if (process.argv[4]) sparaBy(process.argv[4], s);
