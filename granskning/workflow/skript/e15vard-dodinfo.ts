import './utc'; import '../sim'; import { ageOf } from '../sim'; import { lasBy } from './delby';
const s = lasBy(process.argv[2]); const fran = Number(process.argv[3] ?? 0);
for (const p of s.people.filter(q => q.died !== undefined && q.died > s.now - fran * 864e5)) console.log(p.name, Math.floor(ageOf(p, p.died!)), p.cause, 'dygn före slutet', ((s.now - p.died!) / 864e5).toFixed(1), 'sår', JSON.stringify((p.skador ?? []).map(w => ({ d: w.d, k: w.k, g: +w.g.toFixed(2), g0: w.g0 && +w.g0.toFixed(2), b: +w.b.toFixed(2), f: w.f, o: w.o, inf: w.inf }))), 'blod', p.blod?.toFixed(2));
const logg = s.log.filter(l => /dog|olycka|föll|skadade|förblöder|svimmade/.test(l.text)).slice(-40).map(l => new Date(l.t ?? 0).toISOString().slice(0, 16) + ' ' + l.text); console.log(logg.join('\n'));
