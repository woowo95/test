// Kör en enda by och skriver nyckeltalen som JSON (används av balanskörningen).
//
// Ur den långa kodkartan (steg 16.1.47):
// En by med `korBy`: nyckeltal och vakter som JSON (för test, balans, jamfor och snabbkoll)
import './utc';
import { korBy, START } from './kor';
import { living } from '../sim';
import { troMatare } from './tromal';
const [seed, dagar] = process.argv.slice(2).map(Number);
// tron (steg 16.3.173, Tron får fäste): de tre målen mäts medan byn körs (tromal.ts)
const tm = troMatare(START);
const r = korBy(seed, dagar, tm.steg);
// stat och teknikerna som någon levande kan följer med, så att balanskörningen kan visa om varje nytt system används
const tek = [...new Set(living(r.s).flatMap(p => Object.keys(p.tek ?? {}).filter(k => (p.tek![k] ?? 0) >= 1)))].sort();
const tro = tm.ut(r.s);
console.log(JSON.stringify({ seed, n: r.n, vakter: r.vakter, stat: r.s.stat ?? {}, tek, tro }));
