import './utc';
import { readFileSync, writeFileSync } from 'node:fs';
import { nastaSteg, step } from '../sim';
import { joinParts, serializeParts } from '../sim/steg';
import { tolkaText } from '../ui/lagring';
const D = '/tmp/claude-0/-home-user-test/83305725-47ce-525c-849f-73d62fd848ce/scratchpad/bjornby/data/users/me/';
const UT = '/tmp/claude-0/-home-user-test/83305725-47ce-525c-849f-73d62fd848ce/scratchpad/spel/';
const man = JSON.parse(readFileSync(D + 'byn.json', 'utf8')) as { slot: string; delar: Record<string, number> };
const txt = (d: string) => Array.from({ length: man.delar[d] }, (_, i) => JSON.parse(readFileSync(D + (d.startsWith('historik-') ? `${d}-${i}` : `del-${man.slot}-${d}-${i}`) + '.json', 'utf8')).t).join('');
const s = tolkaText(joinParts([txt('byn'), ...Object.keys(man.delar).filter(d => d !== 'byn').sort().map(txt)]))!;
const spara = (namn: string) => { writeFileSync(UT + namn + '.json', JSON.stringify({ t: s.now, delar: serializeParts(s) })); console.log(namn, new Date(s.now).toISOString()); };
while (s.now < Date.UTC(2026, 10, 27, 10, 0)) step(s, nastaSteg(s)); spara('dag');   // 11:00 svensk tid
while (s.now < Date.UTC(2026, 10, 27, 20, 30)) step(s, nastaSteg(s)); spara('natt'); // 21:30 svensk tid
