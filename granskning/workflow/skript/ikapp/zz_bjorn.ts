import './utc';
import { readFileSync } from 'node:fs';
import { DAY, HOUR, living, nastaSteg, step, storStridNu } from '../sim';
import { joinParts } from '../sim/steg';
import { tolkaText } from '../ui/lagring';
import { KOSTNAD, kostNoll } from '../sim/kostnad';
const D = '/tmp/claude-0/-home-user-test/83305725-47ce-525c-849f-73d62fd848ce/scratchpad/bjornby/data/users/me/';
const man = JSON.parse(readFileSync(D + 'byn.json', 'utf8')) as { slot: string; delar: Record<string, number> };
const txt = (d: string) => Array.from({ length: man.delar[d] }, (_, i) => JSON.parse(readFileSync(D + (d.startsWith('historik-') ? `${d}-${i}` : `del-${man.slot}-${d}-${i}`) + '.json', 'utf8')).t).join('');
const namn = Object.keys(man.delar).filter(d => d !== 'byn').sort();
const s = tolkaText(joinParts([txt('byn'), ...namn.map(txt)]))!;
const o: any = s;
console.log('v', o.v, 'tid', new Date(s.now).toISOString(), 'seed', s.seed, 'levande', living(s).length, 'gäster', living(s).filter((p: any) => p.gast).length, 'personer totalt', s.people.length);
for (const k of Object.keys(o)) { const n = JSON.stringify(o[k] ?? null).length; if (n > 50000) console.log('  fält', k, (n / 1e6).toFixed(2), 'MB'); }
const timmar = Number(process.argv[2] ?? 24);
KOSTNAD.pa = true; kostNoll();
const t0 = performance.now(), mal = s.now + timmar * HOUR; let slag = 0, kort = 0, strid = 0, nasta = s.now + HOUR;
while (s.now < mal) { const d = nastaSteg(s); if (d < 300) kort++; if (storStridNu(s)) strid++; step(s, d); slag++;
  if (s.now >= nasta) { console.log(`  ${((s.now - mal) / HOUR + timmar).toFixed(0)} h: ${((performance.now() - t0) / 1000).toFixed(0)} s, slag ${slag}, korta ${kort}, levande ${living(s).length}`); nasta += HOUR; } }
KOSTNAD.pa = false;
const ms = performance.now() - t0;
console.log(`${timmar} timmar i spelet tog ${(ms / 1000).toFixed(0)} s datortid; 5 dygn borta (${5 * 24 * 60 * 6 / 6} h? ) -> se nedan`);
// en minut verklig tid = 6 h i spelet; 5 dygn = 5*24*60 min = 7200 min = 43200 h i spelet
console.log(`slag ${slag} (korta ${kort}, strid ${strid}); 5 dygn borta = ${(ms / timmar * 120 / 60000).toFixed(1)} min datortid här`);
const r = [...KOSTNAD.ms].sort((a, b) => b[1] - a[1]), sum = r.reduce((a, x) => a + x[1], 0);
for (const [n, t] of r.slice(0, 20)) console.log(`  ${n}\t${(t / 1000).toFixed(1)} s\t${(t / sum * 100).toFixed(1)} %`);
