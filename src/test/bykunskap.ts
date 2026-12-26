// En by för scenariot kunskap (grund.ts), i en egen process: tsx src/test/bykunskap.ts <frö>. En olycka långt från byn, och fyra dygn
import './scenarier/storlek';
import './utc';
import { createState, living } from '../sim';
import { START } from './kor';
import { kor } from './scenarier/hjalp';
import { olycka } from './scenarier/grund';
const s = createState(+process.argv[2], START), radda = olycka(s), genast = radda(); let radd = genast, hort = 0, led2 = 0;
kor(s, 4 * 24, s => { // hörda lärdomar och rädsla räknas under hela tiden eftersom de också glöms
  const l = living(s).flatMap(p => p.lardomar ?? []);
  led2 = Math.max(led2, l.filter(l => (l.led ?? 0) >= 2).length); hort = Math.max(hort, l.filter(l => l.src !== undefined).length);
  radd = Math.max(radd, radda());
});
console.log(JSON.stringify({ genast, radd, hort, led2 }));
