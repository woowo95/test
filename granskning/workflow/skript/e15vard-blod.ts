// eftertest15 vård: rent blodflöde utan vård (halsaSteg direkt, steg om 10 s spel)
import './utc';
import '../sim';
import { living, ageOf, ALDER } from '../sim';
import { skada, halsaSteg, blodning, HALSA } from '../sim/halsa';
import { lasBy } from './delby';
const fil = 'test/facit-byar/1511-20.json.gz';
function prov(namn: string, sar: [string, string, number][], blod0 = 1, maxH = 30) {
  const s = lasBy(fil); const p = living(s).find(q => ageOf(q, s.now) >= ALDER.vuxen && !q.skador?.length)!;
  p.skador = undefined; p.blod = blod0; p.task = undefined; p.svimmat = undefined;
  for (const [d, k, g] of sar) skada(s, p, d as any, k as any, g, 'olycka', 'prov');
  const flode0 = blodning(p); let t = 0, levr = -1, dod = '', till04 = -1; const dt = 10;
  while (t < maxH * 3600) {
    s.now += dt * 1000; t += dt; const r = halsaSteg(s, p, dt);
    if (r) { dod = r; break; }
    if (blod0 >= 0.7 && till04 < 0 && p.blod! < 0.4) till04 = t;
    if (levr < 0 && !(p.skador ?? []).some(w => w.b > 0)) { levr = t; break; }
  }
  const h = (x: number) => x < 0 ? '-' : (x / 3600).toFixed(2) + ' h (' + (x / 360).toFixed(0) + ' s riktig)';
  console.log(`${namn.padEnd(34)} flöde ${flode0.toFixed(3)}/h  ${dod ? 'DÖR efter ' + h(t) : 'levrat efter ' + h(levr)}  förlust ${(blod0 - (p.blod ?? 0)).toFixed(3)}  sår ${(p.skador ?? []).map(w => w.d + ':' + w.k + ':' + w.g.toFixed(2) + (w.n ? 'x' + w.n : '')).join(',')}`);
}
console.log('smaSar', HALSA.smaSar, 'storSar', HALSA.storSar, 'levrar', HALSA.levrar, 'medelLevrar', HALSA.medelLevrar, 'blodDod', HALSA.blodDod);
for (const g of [0.02, 0.1, 0.14, 0.15, 0.2, 0.29, 0.3, 0.4, 0.5, 0.59, 0.6, 0.8]) prov('skärsår ' + g + ' arm', [['armV', 'skarsar', g]]);
prov('sticksår 0,6 bål', [['bal', 'sticksar', 0.6]]);
prov('sticksår 0,3 bål', [['bal', 'sticksar', 0.3]]);
prov('bett 0,5 ben', [['benV', 'bett', 0.5]]);
prov('skärsår 0,6 från blod 0,7', [['armV', 'skarsar', 0.6]], 0.7);
prov('skärsår 0,45 från blod 0,7', [['armV', 'skarsar', 0.45]], 0.7);
prov('skärsår 0,3 från blod 0,7', [['armV', 'skarsar', 0.3]], 0.7);
for (const n of [5, 10, 20, 40]) prov(n + ' skråmor 0,02 samma arm', Array.from({ length: n }, () => ['armV', 'skarsar', 0.02] as [string, string, number]));
prov('20 skråmor olika delar', ['armV', 'armH', 'benV', 'benH', 'bal', 'huvud', 'handV', 'handH', 'fotV', 'fotH'].flatMap(d => [[d, 'skarsar', 0.02], [d, 'skarsar', 0.02]] as [string, string, number][]));
