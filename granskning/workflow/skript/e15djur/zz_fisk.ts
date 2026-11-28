// fisket: var femte minut (en dryg timme i spelet) rikedomen där fiskarna står, den bästa plats de känner till (bestKnown)
// och rikedomen längs stranden inom 40 rutor från byns mitt; fiskeByter, försök och napp
import './utc';
import * as SIM from '../sim';
import { lasBy } from './delby';
import { richness, shoreOf } from '../sim/fynd';
import { bestKnown } from '../sim/minne';
import { W } from '../sim/typer';
import { tomtFor } from '../sim/val';
const [fil, dygn] = process.argv.slice(2); const s = lasBy(fil); const st0 = { ...(s.stat ?? {}) };
const rik: number[] = [], best: number[] = [], strand: number[] = []; let tomt = 0, n = 0;
const sh = shoreOf(s.seed) as unknown as ArrayLike<number> | { length: number }; 
for (let m = 0; m < Number(dygn) * 24 * 60; m++) {
  SIM.step(s, 60);
  if (m % 5) continue;
  for (const p of SIM.living(s)) if (!p.gast && p.task?.act === 'fiske' && p.task.phase === 'do') { const r = richness(s, 'fiske', p.task.tx, p.task.ty); rik.push(r); best.push(bestKnown(s, p, 'fiske')); n++; if (tomtFor(s, p, 'fiske', r)) tomt++; }
  if (m % 600 === 0) { const c = SIM.bynsMitt(s); for (let dy = -40; dy <= 40; dy += 3) for (let dx = -40; dx <= 40; dx += 3) { const x = Math.floor(c.x + dx), y = Math.floor(c.y + dy); const i = y * W + x; if ((sh as ArrayLike<number>)[i]) strand.push(richness(s, 'fiske', x + 0.5, y + 0.5)); } }
}
const med = (a: number[], q = 0.5) => { const b = [...a].sort((x, y) => x - y); return b.length ? +b[Math.floor(q * (b.length - 1))].toFixed(3) : NaN; };
const df = (k: string) => ((s.stat?.[k] as number) ?? 0) - ((st0[k] as number) ?? 0);
console.log(fil, dygn, 'dygn: prov', n, 'rik median', med(rik), 'p10', med(rik, 0.1), 'p90', med(rik, 0.9), '| bestKnown median', med(best), '| tomtFor sant', tomt, '| strand median', med(strand), 'p90', med(strand, 0.9), '| försök', df('fiskeForsok'), 'napp', df('fiskeNapp'), 'byter', df('fiskeByter'), 'fisk', df('prod_fiske'));
