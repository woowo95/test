import '/home/user/wf-fange/src/test/svensktid';
import { readdirSync } from 'node:fs';
import * as SIM from '/home/user/wf-fange/src/sim';
import { lasBy } from '/home/user/wf-fange/src/test/delby';
const dir = '/home/user/wf-fange/test/facit-byar/';
const f = readdirSync(dir).map(x => /^(\d+)-(\d+)\.json\.gz$/.exec(x)!).filter(Boolean).sort((a, b) => +a[1] - +b[1] || +a[2] - +b[2]);
for (const m of f) {
  const s = lasBy(dir + m[0]);
  const st = Object.entries(s.stat ?? {}).filter(([k]) => /fange|fangelse|rymning|kuva|bar mat till fangen|eld at fangen|dorr_sonder/.test(k)).map(([k, v]) => `${k}=${v}`).join(' ');
  const hus = SIM.fangelseHus(s), klar = hus.filter(h => SIM.fangelseKlart(s, h)).length;
  const ratt = s.styre?.ratt ?? [];
  const straff = ratt.reduce((a: Record<string, number>, r: any) => { const k = String(r.steg); a[k] = (a[k] ?? 0) + 1; return a; }, {});
  console.log(`${m[1]}-${m[2]}: folk ${SIM.living(s).filter(p => !p.gast).length} ledare ${s.styre?.ledare !== undefined ? 'ja' : 'nej'} fängelsehus ${hus.length} (klara ${klar}) fångar nu ${SIM.fangar(s).length} vilja ${SIM.fangelseVilja(s).toFixed(2)} hårda ${SIM.hardaDomar(s)} domar ${ratt.length} ${JSON.stringify(straff)} | ${st}`);
}
