import './utc';
import { korBy, STEG_TIM } from './kor';
import { lasBy } from './delby';
import * as SIM from '../sim';
import { byggbehov, BYGGATGARDER, byggbart } from '../sim/byggplan';
import { harSak } from '../sim/teknik';
const [fil, dagS] = process.argv.slice(2);
const s0 = lasBy(new URL('../../test/facit-byar/' + fil, import.meta.url).pathname);
let st = 0; const n: Record<string, number> = {}; const ex: string[] = [];
const inc = (k: string) => { n[k] = (n[k] ?? 0) + 1; };
korBy(0, Number(dagS), s => {
  if (++st % STEG_TIM) return;
  inc('tim');
  if (!SIM.living(s).some(p => SIM.knows(p, 'lerklining'))) return; inc('kanKlina');
  if (!harSak(s, 'lera')) return; inc('harLera');
  const b = byggbehov(s);
  const byn = b.filter(q => q.a.ag === undefined && q.a.tro === undefined);
  if (byn.length) { inc('bynHarBehov'); for (const q of byn) inc('behov_' + q.fn); return; }
  if (SIM.housesOf(s).some(h => h.ag === undefined && h.tro === undefined && (!h.klar || h.ut))) { inc('bynBygger'); return; }
  if (SIM.bitsOf(s).some(q => q.forb)) { inc('forbPagar'); return; }
  inc('forbattraMojlig');
  const f = { fn: 'forbattra', a: { v: 1, plats: 0 }, sc: 0 } as any;
  const ok = byggbart(s).okAt;
  const sc: [string, number][] = [];
  for (const [k, d] of Object.entries(BYGGATGARDER)) for (const x of (d as any).foresla(s, f, ok)) sc.push([k, x.varde / Math.max(0.01, x.kostnad)]);
  sc.sort((a, c) => c[1] - a[1]);
  const kl = sc.find(x => x[0] === 'klinaA');
  if (!kl) { inc('ingetKlinaForslag'); return; }
  inc('klinaForslag'); if (sc[0][0] === 'klinaA') inc('klinaBast');
  if (ex.length < 6) ex.push(`${s.now} klina ${kl[1].toFixed(3)} bäst ${sc[0][0]} ${sc[0][1].toFixed(3)} (${sc.slice(0, 4).map(x => x[0] + ' ' + x[1].toFixed(2)).join(', ')})`);
}, s0);
console.log(JSON.stringify(n)); console.log(ex.join('\n'));
