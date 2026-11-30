import { readdirSync } from 'fs';
import { lasBy } from '/home/user/wf-b6/src/test/delby';
for (const f of readdirSync('/home/user/wf-b6/test/facit-byar').filter(f => f.endsWith('.json.gz'))) {
  try { const s: any = lasBy('/home/user/wf-b6/test/facit-byar/' + f);
  const g = (s.tron ?? []).map((t: any) => (t.gudar ?? []).length);
  console.log(f, s.people.length, JSON.stringify(g)); } catch (e) { console.log(f, 'fel', (e as Error).message); }
}
