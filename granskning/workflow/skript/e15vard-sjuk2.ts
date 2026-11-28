// eftertest15 vård: samma person med åldern satt (2, 30 och 60 år), full näring (naringMot 1) och med brist, sover en tredjedel
import './utc';
import '../sim';
import { living, DAY } from '../sim';
import { insjukna, sjukSteg, naringMot, SJUKDOMAR } from '../sim/sjukdom';
import { lasBy } from './delby';
const s = lasBy('test/facit-byar/1511-40.json.gz'); const N = Number(process.argv[2] ?? 500);
const p = living(s)[0]; const spar = { born: p.born, naring: p.naring, hunger: p.hunger };
function prov(k: any, alder: number, brist: boolean) {
  let d = 0, n = 0;
  for (let i = 0; i < N; i++) {
    const now0 = s.now; p.born = s.now - alder * DAY; p.sjuk = undefined; p.immun = undefined; (p as any).rngs = { halsa: i * 2654435761 | 0, sjuk: (i * 40503 + 7) | 0 };
    p.naring = brist ? { energi: 0.66, protein: 0, fett: 0, vitamin: 0.75, mineral: 0.72 } as any : { energi: 0.9, protein: 0.6, fett: 0.3, vitamin: 0.9, mineral: 0.7 } as any;
    insjukna(s, p, k); if (!p.sjuk) continue; p.sjuk.tecken = s.now; n++;
    for (let t = 0; t < 40 * 86400 && p.sjuk && p.sjuk.k === k; t += 120) { s.now += 120000; if (sjukSteg(s, p, 120, (t % 86400) < 28800, false)) { d++; break; } }
    s.now = now0;
  }
  return n ? (d / n * 100).toFixed(1) + ' %' : '-';
}

for (const k of ['magsjuka', 'svampforgiftning', 'lunginflammation', 'massling', 'koppor'] as any[]) console.log(k.padEnd(17), 'god näring: barn 2 år', prov(k, 2, false), '| vuxen 30', prov(k, 30, false), '| gammal 60', prov(k, 60, false), '|| utan protein (mot 0,4): barn', prov(k, 2, true), '| vuxen', prov(k, 30, true), '| dok', JSON.stringify((SJUKDOMAR as any)[k].dod));
