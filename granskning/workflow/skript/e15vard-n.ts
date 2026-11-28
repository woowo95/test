import './utc'; import '../sim'; import { living } from '../sim'; import { naringMot } from '../sim/sjukdom'; import { lasBy } from './delby';
for (const f of process.argv.slice(2)) { const s = lasBy(f); for (const p of living(s)) console.log(f.split('/').pop(), p.name, JSON.stringify(p.naring), 'hunger', p.hunger.toFixed(2), 'mot', naringMot(p).toFixed(2)); }
