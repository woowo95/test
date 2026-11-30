import './utc';
import { readFileSync } from 'node:fs';
import { HOUR, MIN, living, nastaSteg, step, ageOf, ALDER } from '../sim';
import { joinParts } from '../sim/steg';
import { tolkaText } from '../ui/lagring';
import { isLight } from '../sim/tid';
import { eldPlats } from '../sim/karta';
const D = '/tmp/claude-0/-home-user-test/83305725-47ce-525c-849f-73d62fd848ce/scratchpad/bjornby/data/users/me/';
const man = JSON.parse(readFileSync(D + 'byn.json', 'utf8')) as { slot: string; delar: Record<string, number> };
const txt = (d: string) => Array.from({ length: man.delar[d] }, (_, i) => JSON.parse(readFileSync(D + (d.startsWith('historik-') ? `${d}-${i}` : `del-${man.slot}-${d}-${i}`) + '.json', 'utf8')).t).join('');
const s = tolkaText(joinParts([txt('byn'), ...Object.keys(man.delar).filter(d => d !== 'byn').sort().map(txt)]))!;
const akt = new Map<string, number>(), aktDag = new Map<string, number>(), fas = new Map<string, number>(), why = new Map<string, number>();
const add = (m: Map<string, number>, k: string, v = 1) => m.set(k, (m.get(k) ?? 0) + v);
let prov = 0, provDag = 0, nn = 0, nnN = 0, eldD = 0, rorde = 0, rorN = 0; const nnHist = [0, 0, 0, 0, 0];
const start = Date.UTC(2026, 10, 27, 13, 0); while (s.now < start) step(s, nastaSteg(s));
const mal = Date.UTC(2026, 10, 28, 1, 0); let nasta = s.now, fore = new Map<number, { x: number; y: number }>();
while (s.now < mal) {
  step(s, nastaSteg(s));
  if (s.now < nasta) continue; nasta = s.now + 2 * MIN;
  const ppl = living(s).filter(p => !(p as any).gast), natt = !isLight(s.now);
  for (const p of ppl) {
    const a = `${p.task?.act ?? '-'}${ageOf(p, s.now) < ALDER.vuxen ? ' (barn)' : ''}`;
    if (!natt) { add(aktDag, a); provDag++; continue; }
    add(akt, a); add(fas, `${p.task?.act}:${p.task?.phase}`); add(why, `${p.task?.act}: ${(p.task as any)?.why ?? ''}`.slice(0, 80)); prov++;
    let m = Infinity; for (const q of ppl) if (q !== p) m = Math.min(m, Math.hypot(p.x - q.x, p.y - q.y));
    nn += m; nnN++; nnHist[Math.min(4, Math.floor(m / 0.5))]++;
    const e = eldPlats(s); if (e) eldD += Math.hypot(p.x - e.x, p.y - e.y);
    const f = fore.get(p.id); if (f) { rorN++; if (Math.hypot(p.x - f.x, p.y - f.y) > 0.3) rorde++; }
  }
  fore = new Map(ppl.map(p => [p.id, { x: p.x, y: p.y }]));
}
const pr = (m: Map<string, number>, n: number, k = 20) => [...m].sort((a, b) => b[1] - a[1]).slice(0, k).map(([a, v]) => `  ${(v / n * 100).toFixed(1)}% ${a}`).join('\n');
console.log(`Natt: ${prov} prov. Handlingar:\n${pr(akt, prov)}\nFaser:\n${pr(fas, prov, 12)}\nSkäl:\n${pr(why, prov, 15)}`);
console.log(`Dag: ${provDag} prov:\n${pr(aktDag, provDag, 12)}`);
console.log(`Natt: närmaste granne i snitt ${(nn / nnN).toFixed(2)} rutor; under 0,5: ${(nnHist[0] / nnN * 100).toFixed(0)}%, 0,5–1: ${(nnHist[1] / nnN * 100).toFixed(0)}%, 1–1,5: ${(nnHist[2] / nnN * 100).toFixed(0)}%, över 2: ${(nnHist[4] / nnN * 100).toFixed(0)}%. Avstånd till elden ${(eldD / nnN).toFixed(1)}. Rört sig sedan förra provet: ${(rorde / rorN * 100).toFixed(0)}%`);
