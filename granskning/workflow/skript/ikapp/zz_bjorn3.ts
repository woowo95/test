import './utc';
import { readFileSync } from 'node:fs';
import { HOUR, living, nastaSteg, step } from '../sim';
import { joinParts } from '../sim/steg';
import { tolkaText } from '../ui/lagring';
import { faltSite } from '../sim/odling';
const D = '/tmp/claude-0/-home-user-test/83305725-47ce-525c-849f-73d62fd848ce/scratchpad/bjornby/data/users/me/';
const man = JSON.parse(readFileSync(D + 'byn.json', 'utf8')) as { slot: string; delar: Record<string, number> };
const txt = (d: string) => Array.from({ length: man.delar[d] }, (_, i) => JSON.parse(readFileSync(D + (d.startsWith('historik-') ? `${d}-${i}` : `del-${man.slot}-${d}-${i}`) + '.json', 'utf8')).t).join('');
const s = tolkaText(joinParts([txt('byn'), ...Object.keys(man.delar).filter(d => d !== 'byn').sort().map(txt)]))!;
const o: any = s;
console.log('fält', (o.falt ?? []).length, 'stackar', o.stackar?.length, 'byggV', o.byggV);
let t = performance.now(); const a = faltSite(s, 4, 16); const t1 = performance.now() - t;
t = performance.now(); faltSite(s, 4, 16); const t2 = performance.now() - t;
t = performance.now(); for (let i = 0; i < 10; i++) { faltSite(s, 4, 16); faltSite(s, 5, 16); } const t3 = (performance.now() - t) / 20;
console.log(`faltSite: första ${t1.toFixed(1)} ms (svar ${JSON.stringify(a)}), samma igen ${t2.toFixed(3)} ms, växlande bredd 4/5: ${t3.toFixed(1)} ms per anrop`);
// hur ofta ändras nyckelns delar under en timme
const mal = s.now + HOUR; let stack = o.stackar?.length, bv = o.byggV, nStack = 0, nBv = 0, slag = 0;
while (s.now < mal) { step(s, nastaSteg(s)); slag++; if (o.stackar?.length !== stack) { nStack++; stack = o.stackar?.length; } if (o.byggV !== bv) { nBv++; bv = o.byggV; } }
console.log(`på en timme (${slag} slag): antalet högar ändrades ${nStack} gånger, byggV ${nBv} gånger`);
