import './utc';
import '../sim';
import { living, amountOf } from '../sim';
import { lasBy } from './delby';
for (const f of process.argv.slice(2)) { const s = lasBy(f); const l = living(s).map(p => p.skill.lakekonst).sort((a, b) => b - a);
  console.log(f.split('/').pop(), 'folk', l.length, 'Läkekonst bäst', l.slice(0, 3).map(x => x.toFixed(1)).join('/'), 'nål', amountOf(s, 'nal' as any).toFixed(2), 'rep', amountOf(s, 'rep' as any).toFixed(0), 'remsa', amountOf(s, 'remsa' as any).toFixed(0), 'mossa', amountOf(s, 'mossa' as any).toFixed(0), 'sytt', (s.stat as any)?.sytt ?? 0); }
