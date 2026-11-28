// eftertest15 vård: dödligheten i sjukdomarna med byns egna personer (deras näring), sover en tredjedel av tiden, arbetar inte
import './utc';
import '../sim';
import { living, ageOf, ALDER } from '../sim';
import { insjukna, sjukSteg, naringMot, SJUKDOMAR } from '../sim/sjukdom';
import { lasBy } from './delby';
const filer = process.argv.slice(3); const N = Number(process.argv[2] ?? 400);
const byar = filer.map(f => lasBy(f));
const nm: number[] = [];
for (const s of byar) for (const p of living(s)) nm.push(naringMot(p));
nm.sort((a, b) => a - b);
console.log('naringMot i byarna: n', nm.length, 'min', nm[0]?.toFixed(2), 'median', nm[nm.length >> 1]?.toFixed(2), 'max', nm[nm.length - 1]?.toFixed(2), 'med egen näring', byar.flatMap(s => living(s)).filter(p => p.naring).length);
for (const k of Object.keys(SJUKDOMAR) as any[]) {
  const res: Record<string, [number, number]> = { vuxen: [0, 0], barn: [0, 0], gammal: [0, 0] };
  for (let i = 0; i < N; i++) {
    const s = byar[i % byar.length]; const folk = living(s); const p = folk[(i * 7) % folk.length];
    const a = ageOf(p, s.now), grupp = a < ALDER.barnsjuk ? 'barn' : a >= 50 ? 'gammal' : a >= ALDER.vuxen ? 'vuxen' : '';
    if (!grupp) continue;
    const spar = { sjuk: p.sjuk, immun: p.immun, now: s.now, rngs: p.rngs };
    p.sjuk = undefined; p.immun = undefined; (p as any).rngs = { halsa: i * 2654435761 | 0, sjuk: i * 40503 | 0 };
    insjukna(s, p, k); if (!p.sjuk) { Object.assign(p, { sjuk: spar.sjuk, immun: spar.immun }); continue; }
    p.sjuk.tecken = s.now; let dog = false;
    for (let t = 0; t < 40 * 86400 && p.sjuk && p.sjuk.k === k; t += 120) { s.now += 120000; const r = sjukSteg(s, p, 120, (t % 86400) < 28800, false); if (r) { dog = true; break; } }
    res[grupp][0]++; if (dog) res[grupp][1]++;
    p.sjuk = spar.sjuk; p.immun = spar.immun; s.now = spar.now; p.rngs = spar.rngs;
  }
  console.log(String(k).padEnd(18), Object.entries(res).map(([g, [n, d]]) => `${g} ${n ? (d / n * 100).toFixed(0) : '-'} % (${d}/${n})`).join(', '), ' dokumentet dod:', JSON.stringify((SJUKDOMAR as any)[k].dod ?? ''));
}
