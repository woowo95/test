import './utc';
import { readFileSync } from 'node:fs';
import { MIN, living, nastaSteg, step } from '../sim';
import { joinParts } from '../sim/steg';
import { tolkaText } from '../ui/lagring';
import { isLight } from '../sim/tid';
import { eldXY, eldarOf } from '../sim/eld';
const D = '/tmp/claude-0/-home-user-test/83305725-47ce-525c-849f-73d62fd848ce/scratchpad/bjornby/data/users/me/';
const man = JSON.parse(readFileSync(D + 'byn.json', 'utf8')) as { slot: string; delar: Record<string, number> };
const txt = (d: string) => Array.from({ length: man.delar[d] }, (_, i) => JSON.parse(readFileSync(D + (d.startsWith('historik-') ? `${d}-${i}` : `del-${man.slot}-${d}-${i}`) + '.json', 'utf8')).t).join('');
const s = tolkaText(joinParts([txt('byn'), ...Object.keys(man.delar).filter(d => d !== 'byn').sort().map(txt)]))!;
const o: any = s;
while (s.now < Date.UTC(2026, 10, 27, 18, 30)) step(s, nastaSteg(s));
let n = 0, tat = 0, under = 0, vidEld = 0, sum = 0; const per: number[] = []; let snap = 0;
const mal = Date.UTC(2026, 10, 28, 2, 0); let nasta = s.now;
while (s.now < mal) { step(s, nastaSteg(s)); if (s.now < nasta) continue; nasta = s.now + 5 * MIN; if (isLight(s.now)) continue;
  const eldar = eldarOf(s).filter(f => f.lit);
  const ppl = living(s).filter(p => !(p as any).gast);
  for (const f of eldar) {
    const e = eldXY(s, f), fx = e.x + 0.5, fy = e.y + 0.5;
    const vid = ppl.filter(p => Math.hypot(p.x - fx, p.y - fy) < 4.5);
    if (!vid.length) continue; per.push(vid.length);
    if (snap++ === 20) console.log('ögonblick', new Date(s.now).toISOString(), vid.map(p => `${p.name}:${p.task?.act}/${p.task?.phase} r=${Math.hypot(p.x - fx, p.y - fy).toFixed(1)}`).join(', '));
    for (const p of vid) { vidEld++; let m = Infinity; for (const q of vid) if (q !== p) m = Math.min(m, Math.hypot(p.x - q.x, p.y - q.y)); if (m < Infinity) { n++; sum += m; if (m < 1.05) tat++; if (m < 0.6) under++; } }
  }
}
per.sort((a, b) => a - b);
console.log(`vid en brinnande eld (inom 4,5 rutor): median ${per[per.length >> 1]} personer, flest ${per.at(-1)}; närmaste granne i snitt ${(sum / n).toFixed(2)} rutor; under 1,05 (trängselns gräns): ${(tat / n * 100).toFixed(0)} %; under 0,6: ${(under / n * 100).toFixed(0)} %`);

