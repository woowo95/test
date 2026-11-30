import './utc';
import { readFileSync } from 'node:fs';
import { HOUR, living, nastaSteg, step } from '../sim';
import { joinParts } from '../sim/steg';
import { tolkaText } from '../ui/lagring';
import { FAROR } from '../sim/efterstrid';
import { kartStrider } from '../sim/kartstrid';
import { SLAGHINDER } from '../sim/klocka';
const D = '/tmp/claude-0/-home-user-test/83305725-47ce-525c-849f-73d62fd848ce/scratchpad/bjornby/data/users/me/';
const man = JSON.parse(readFileSync(D + 'byn.json', 'utf8')) as { slot: string; delar: Record<string, number> };
const txt = (d: string) => Array.from({ length: man.delar[d] }, (_, i) => JSON.parse(readFileSync(D + (d.startsWith('historik-') ? `${d}-${i}` : `del-${man.slot}-${d}-${i}`) + '.json', 'utf8')).t).join('');
const s = tolkaText(joinParts([txt('byn'), ...Object.keys(man.delar).filter(d => d !== 'byn').sort().map(txt)]))!;
const o: any = s;
const hist = new Map<string, number>(), tid = new Map<string, number>(), orsak = new Map<string, number>();
const add = (m: Map<string, number>, k: string, v = 1) => m.set(k, (m.get(k) ?? 0) + v);
const mal = s.now + Number(process.argv[2] ?? 1) * HOUR;
let fore = ''; const sett = new Map<number, number>();
while (s.now < mal) {
  const d = nastaSteg(s); add(hist, String(d)); add(tid, String(d), d);
  if (d < 2) { const f = FAROR.map((f, i) => f(s) ? i : -1).filter(i => i >= 0); add(orsak, `fara:${kartStrider(s).length ? 'strid' : ''}${f.join(',')}`); }
  else if (d === 2) { const h = SLAGHINDER.map((h, i) => h(s) !== undefined && h(s)! <= 2 ? i : -1).filter(i => i >= 0); add(orsak, h.length ? `hinder:${h.join(',')}` : 'folk nära'); }
  const nu = `rovare=${(o.rovare ?? o.rovarFlockar ?? []).length ?? '?'} vargar=${(o.vargar ?? []).length} brand=${!!o.brand} gaster=${living(s).filter((p: any) => p.gast).length}`;
  if (nu !== fore) { console.log(new Date(s.now).toISOString().slice(11, 19), nu); fore = nu; }
  for (const g of kartStrider(s)) if (!sett.has(g.id)) { sett.set(g.id, s.now); console.log(new Date(s.now).toISOString().slice(11, 19), 'strid', g.id, g.orsak, g.efter?.typ, 'djur', JSON.stringify(g.djur ?? []), 'sidor', JSON.stringify((g.st as any).sidor?.map((x: any) => x.length) ?? Object.keys(g.st as any))); }
  for (const [id, t0] of sett) if (t0 > 0 && !kartStrider(s).some(g => g.id === id)) { console.log('  slut', id, ((s.now - t0) / 1000).toFixed(0), 's'); sett.set(id, -1); }
  step(s, d);
}
console.log('slaglängd: antal', [...hist], 'tid', [...tid].map(([k, v]) => [k, Math.round(v)]));
console.log('orsak', [...orsak].sort((a, b) => b[1] - a[1]));
console.log('FAROR-ordning: brand, varg, bin, rövare, björn? (push-ordning efter import)');
