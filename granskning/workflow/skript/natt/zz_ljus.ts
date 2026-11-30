import './utc';
import { readFileSync } from 'node:fs';
import { MIN, living, nastaSteg, step, amountOf } from '../sim';
import { joinParts } from '../sim/steg';
import { tolkaText } from '../ui/lagring';
import { isLight } from '../sim/tid';
import { LJUSKALLOR, ljusAt, UPPSATT } from '../sim/ljus';
const D = '/tmp/claude-0/-home-user-test/83305725-47ce-525c-849f-73d62fd848ce/scratchpad/bjornby/data/users/me/';
const man = JSON.parse(readFileSync(D + 'byn.json', 'utf8')) as { slot: string; delar: Record<string, number> };
const txt = (d: string) => Array.from({ length: man.delar[d] }, (_, i) => JSON.parse(readFileSync(D + (d.startsWith('historik-') ? `${d}-${i}` : `del-${man.slot}-${d}-${i}`) + '.json', 'utf8')).t).join('');
const s = tolkaText(joinParts([txt('byn'), ...Object.keys(man.delar).filter(d => d !== 'byn').sort().map(txt)]))!;
const o: any = s;
const st0 = { ...(o.stat ?? {}) };
while (s.now < Date.UTC(2026, 10, 27, 18, 30)) step(s, nastaSteg(s));
const mal = Date.UTC(2026, 10, 28, 5, 0); let nasta = s.now, n = 0, iLjus = 0, iLjusUte = 0, ute = 0; const kall = new Map<string, number>(); let prov = 0;
while (s.now < mal) { step(s, nastaSteg(s)); if (s.now < nasta) continue; nasta = s.now + 10 * MIN; if (isLight(s.now)) continue; prov++;
  for (const [k, v] of Object.entries(LJUSKALLOR)) kall.set(k, (kall.get(k) ?? 0) + (v as any).kallor(s).length);
  for (const p of living(s)) { if ((p as any).gast) continue; const vaken = !(p.task?.act === 'sova' || p.task?.act === 'vila'); if (!vaken) continue; n++; const l = ljusAt(s, p.x, p.y) > 0; if (l) iLjus++; }
}
console.log('nattprov', prov, 'ljuskällor i snitt per prov:', [...kall].map(([k, v]) => `${k} ${(v / prov).toFixed(1)}`).join(', '));
console.log(`vakna på natten i ljus: ${(iLjus / n * 100).toFixed(0)} %`);
console.log('uppsatta nu', (o.uppsatta ?? []).length, 'mål (byPer × folk)', Math.ceil(UPPSATT.byPer * living(s).length), 'talgljus på bord', (o.ljus ?? []).length, 'facklor i förrådet', amountOf(s, 'fackla'), 'talgljus i förrådet', amountOf(s, 'talgljus'), 'talg', amountOf(s, 'talg'));
const d = (k: string) => ((o.stat?.[k] ?? 0) - (st0[k] ?? 0));
console.log('under körningen (ca 22 timmar):', ['uppsattaTanda', 'facklorBrunna'].map(k => `${k} ${d(k)}`).join(', '));
console.log('tekniker:', Object.keys(o.tek ?? {}).filter(k => /fackla|talg|ljus|lamp|olja|vax/.test(k)).join(','), 'personers tek:', [...new Set(living(s).flatMap((p: any) => Object.keys(p.tek ?? {}).filter((k: string) => /fackla|talg|ljus|lamp|olja|vax|uppsatt/.test(k) && p.tek[k] >= 1)))].join(','));
