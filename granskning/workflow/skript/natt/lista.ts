import { lasBy } from '/home/user/wf-b6/src/test/delby';
import { soverNu, ageOf } from '/home/user/wf-b6/src/sim';
for (const f of ['1-30', '1-25', '1511-30', '1-35', '1-40']) { const s: any = lasBy(`/home/user/wf-b6/test/facit-byar/${f}.json.gz`);
  console.log(f, ((s.now / 3600000) % 24).toFixed(1), s.people.filter((p: any) => !p.dead && !p.gast).map((p: any) => `${p.name}:${p.task?.act ?? '-'}${(soverNu as any)(s, p) ? 'Z' : ''}`).join(' ')); }
