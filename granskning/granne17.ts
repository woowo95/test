import './scenarier/storlek'; import './utc'; import './scenarier/alla';
import * as SIM from '../sim';
import { readFileSync } from 'node:fs';
const X = SIM as any; const s = SIM.cloneState(JSON.parse(readFileSync(process.argv[2]!, 'utf8')));
const R = (await import('../sim/behov') as any).RAKN; if (R) { R.n = 0; R.ms = 0; }
const t = performance.now(), b = X.bastaStart(s); console.log(process.argv[3], 'sek', ((performance.now() - t) / 1000).toFixed(2), 'startare', X.startare(s).length, R ? `payable ${R.n} à ${(R.ms / R.n).toFixed(2)} ms` : '', 'varor i affären', X.startare(s).slice(0, 5).map((a: number) => X.VERKSAMHETER.affar.varor(s, a).length).join(), 'svar', JSON.stringify(b));
