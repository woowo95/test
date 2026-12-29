// ett helt hus av timmer som spelet ritar det (ui/timmerbild.ts, rutBild) till korten f16_stenfot och f16_klinad i bildstilen (fas16.js):
// 8 × 6 rutor med två rum, en dörröppning ut och en inne, och en ruta gräs runt om. Foten och leran ritas ovanpå i korten.
// npx tsx bildstil/stenfot.ts, sedan node bildstil/bygg.cjs. Skriver stenfot.json: w, h, plan (en bokstav per ruta: W vägg,
// O dörröppning, G golv, . mark) och rader med ett tecken per punkt, där tecknet är platsen i farger och . är marken
import { writeFileSync } from 'fs';
import { type Bit, createState } from '../src/sim';
import { rutBild } from '../src/ui/timmerbild';

const PLAN = [
  '..........',
  '.WWWWWWWW.',
  '.WGGGGWGW.',
  '.WGGGGWGW.',
  '.WGGGGOGW.',
  '.WGGGGWGW.',
  '.WWWOWWWW.',
  '..........',
];
const SLAG = { W: ['vagg', 'timmer'], O: ['oppning', 'timmer'], G: ['golv', 'tra'] } as const;
const s = createState(3, 0), w = PLAN[0]!.length * 16, h = PLAN.length * 16;
s.byggen = PLAN.flatMap((rad, y) => [...rad].flatMap((c, x) => {
  const sl = SLAG[c as keyof typeof SLAG];
  return sl ? [{ id: y * 16 + x + 1, x, y, k: sl[0], m: sl[1], b: 1, mat: 0, c: 1 } as Bit] : [];
}));
s.byggV = (s.byggV ?? 0) + 1; // rutnätet räknas om
const TECKEN = '0123456789abcdefghijklmnopqrstuvwxyz', farger: string[] = [];
const ut = Array.from({ length: h }, () => new Array<string>(w).fill('.'));
for (const b of s.byggen) rutBild(s, b)?.punkter().forEach(({ col }, i) => {
  if (!col) return;
  if (!farger.includes(col)) farger.push(col);
  ut[b.y * 16 + (i >> 4)]![b.x * 16 + i % 16] = TECKEN[farger.indexOf(col)]!;
});
writeFileSync(new URL('./stenfot.json', import.meta.url), JSON.stringify({ w, h, plan: PLAN, farger, rader: ut.map(r => r.join('')) }));
