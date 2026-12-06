// Granskningen av ljuset på natten (workflow-chatten). JSON på sista raden.
// npx tsx src/test/ljus-en.ts seed dygn
import './utc';
import { korBy, STEG_TIM } from './kor';
import * as SIM from '../sim';
const S = SIM as any;
const [seed, dagar] = process.argv.slice(2).map(Number);
let st = 0, nattTim = 0, vaken = 0, ljus = 0, vakenIByn = 0, ljusIByn = 0, upp = 0, uppTand = 0, facklorTing = 0, talg = 0;
const perDygn: Record<number, { vaken: number; ljus: number }> = {};
const r = korBy(seed, dagar, s => {
  if (++st % STEG_TIM) return;
  if (S.lightLevel(s.now) > 0) return;
  nattTim++;
  const d = Math.floor((s.now - s.founded) / SIM.DAY), pd = (perDygn[Math.floor(d / 5) * 5] ??= { vaken: 0, ljus: 0 });
  for (const p of SIM.living(s)) {
    if (p.gast || p.task?.act === 'sova') continue;
    const l = S.ljusAt(s, p.x, p.y) > 0;
    vaken++; pd.vaken++; if (l) { ljus++; pd.ljus++; }
    if (S.iByn(s, p.x, p.y)) { vakenIByn++; if (l) ljusIByn++; }
  }
  upp += (s.uppsatta ?? []).length; uppTand += (s.uppsatta ?? []).filter((u: any) => u.tand).length;
  facklorTing += S.tingOf(s).filter((t: any) => t.k === 'fackla').length;
  talg += S.tingOf(s).filter((t: any) => t.k === 'talgljus').length;
});
const st2 = r.s.stat ?? {};
const stat = Object.fromEntries(Object.entries(st2).filter(([k]) => /fackla|uppsatt|talg|nattMorkt|morkt|ljus/i.test(k)).map(([k, v]) => [k, Math.round(v as number)]));
const a = (x: number, y: number) => y ? +(x / y).toFixed(2) : null;
console.log(JSON.stringify({ seed, nattTim, folk: SIM.living(r.s).filter(p => !p.gast).length, vakenAndelLjus: a(ljus, vaken), vakenPerNattTim: a(vaken, nattTim), iBynAndelLjus: a(ljusIByn, vakenIByn),
  uppsattaSnitt: a(upp, nattTim), uppsattaTandaSnitt: a(uppTand, nattTim), facklorSnitt: a(facklorTing, nattTim), talgljusSnitt: a(talg, nattTim),
  perFemDygn: Object.fromEntries(Object.entries(perDygn).map(([k, v]) => [k, a(v.ljus, v.vaken)])), stat, vakter: r.vakter.length }));
