// Provet bakom scenariot saltrad (steg 16.3.146), i en egen process: ett nytt köttslag läggs som en rad i SALTAS innan resten
// av spelet laddas, och ingen annan ändring görs. Handlingen (ACTS), raden i TILLVERKA och projektet byggs ur registret när
// filerna laddas, så raden måste finnas då. Svaret skrivs som JSON till filen i argumentet.
import { writeFileSync } from 'node:fs';
import { SALTAS, type SaltRad } from '../sim/recept';
import type { Act, Person, State, Task } from '../sim';

(SALTAS as unknown as SaltRad[]).push({ ra: 'braxkott', blir: 'saltfisk', namn: 'braxenkött', den: true });
const SIM = await import('../sim');
const { START } = await import('./kor');
const { setMat, vidForradet } = await import('./scenarier/hjalp');

const s = SIM.createState(1, START), folk = SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen), p = folk[0];
for (const q of SIM.living(s)) q.tek = { ...(q.tek ?? {}), tork: 1 };
vidForradet(s, p);
// mer braxenkött än byn hinner äta innan det ruttnar, och salt till två recept
setMat(s, { braxkott: 60 }); SIM.setAmount(s, 'salt', 2);
const t = SIM.TILLVERKA.salta_braxkott, a = (SIM.ACTS as Record<string, { namn?: string } | undefined>).salta_braxkott;
const fordelat = SIM.sparFordelning(s).salt.braxkott ?? 0;
const vill = t ? SIM.tillverkVill(s, t) : 0, saltVill = SIM.saltVill(s, 'saltfisk');
const brist = SIM.PROJEKT.salta_braxkott?.brist(s) ?? 0;
const u = SIM.projektNu(s, p, 'salta_braxkott', { kyla: false, gras: 0 });
// arbetet görs klart: braxenköttet och saltet går åt, och den saltade fisken läggs i förrådet
const fore = { brax: SIM.amountOf(s, 'braxkott'), salt: SIM.amountOf(s, 'salt'), saltfisk: SIM.amountOf(s, 'saltfisk') };
p.task = { act: 'salta_braxkott', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, why: '' } as unknown as Task;
(SIM.KLAR_FOR as Partial<Record<string, (s: State, p: Person, t: Task, n: number) => void>>)['salta_braxkott' as Act]?.(s, p, p.task, 0);
const efter = { brax: SIM.amountOf(s, 'braxkott'), salt: SIM.amountOf(s, 'salt'), saltfisk: SIM.amountOf(s, 'saltfisk') };
writeFileSync(process.argv[2], JSON.stringify({ act: a?.namn, rad: t && { ger: t.ger, n: t.n, av: t.av, min: t.min, text: t.text }, fordelat, vill, saltVill, brist, uppgift: u?.act, fore, efter }));
