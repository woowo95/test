// npm run samma: utvecklas byarna exakt som förut? För ombyggnader som inte ska ändra något i spelet.
// Fem byar: tre i 30 dygn, en i 14 och en i 2. By 139 får tornado, översvämning och hård vinter och by 121 torka inom
// tiden, så att alla motgångar (MOTGANGAR) körs (kodgenomgången 3.10.25). Hela byns tillstånd jämförs med test/samma.json.
// npm run samma -- --spara sparar dagens utfall när en ändring i spelet är avsiktlig (görs också av npm run facit och av npm run
// koll när allt är grönt), men inte en krasch.
// Hashen gäller sparfilens innehåll med nycklarna sorterade, så den beror inte på i vilken ordning fälten lades till i byn
// (serialize får alltså anropas mitt i en körning som hashas).
//
// Ur den långa kodkartan (steg 16.1.47):
// `npm run samma`: hela tillståndet för fem egna byar som hash mot `test/samma.json`, för ombyggnad (spara med `--
// --spara` på koden före ombyggnaden). Det stora testet kör den inte: samma-kollen där är testbyarnas hash i facit
// (`test.ts`). En krasch sparas inte
import './utc';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createState, serialize, step } from '../sim';
import { BEAT, START } from './kor';
import { kanonisk, korSkript, LAG_PRIO, sek } from './pool';

const BYAR: [seed: number, dygn: number][] = [[42, 30], [1, 30], [3, 2], [139, 30], [121, 14]];
const FIL = fileURLToPath(new URL('../../test/samma.json', import.meta.url));
const namn = ([seed, dygn]: (typeof BYAR)[number]) => `by ${seed}, ${dygn} dygn`;

const i = process.argv.indexOf('--by');
if (i >= 0) { // en by i en egen process
  const [seed, dygn] = BYAR[Number(process.argv[i + 1])], dt = BEAT;
  const s = createState(seed, START);
  for (let k = 0; k < dygn * 86400 / dt; k++) step(s, dt);
  console.log(createHash('md5').update(kanonisk(serialize(s))).digest('hex').slice(0, 12));
} else {
  const t0 = Date.now();
  const nu = (await Promise.all(BYAR.map((_, k) => korSkript('samma.ts', ['--by', String(k)], {}, LAG_PRIO)))).map(u => u.code || !u.out.trim() ? 'KRASCH: ' + u.err.slice(-300) : u.out.trim());
  const krasch = BYAR.map((b, k) => nu[k].startsWith('KRASCH') ? `${namn(b)}: ${nu[k]}` : '').filter(x => x);
  if (process.argv.includes('--spara')) {
    if (krasch.length) { console.log(`Sparar inte, eftersom en by kraschade:\n${krasch.join('\n')}`); process.exitCode = 1; }
    else { writeFileSync(FIL, JSON.stringify(nu) + '\n'); console.log('Sparat.'); }
  } else {
    let forr: string[] = [];
    try { forr = JSON.parse(readFileSync(FIL, 'utf8')); } catch { /* inget sparat ännu */ }
    const olika = BYAR.map((b, k) => nu[k] === forr[k] ? '' : `${namn(b)}: ${forr[k] ?? '–'} → ${nu[k]}`).filter(x => x);
    // npm run koll ger --utkast och en fil: dagens utfall skrivs dit (inte en krasch), och koll sparar det när allt är grönt
    const utkast = process.argv.indexOf('--utkast');
    if (utkast >= 0 && !krasch.length) writeFileSync(process.argv[utkast + 1], JSON.stringify(nu) + '\n');
    console.log(olika.length ? `ANNAN UTVECKLING:\n${olika.join('\n')}` : 'Samma utveckling som förut.');
    if (olika.length) process.exitCode = 1;
  }
  console.log(`(${sek(t0)} s)`);
}
