import './utc';
import * as SIM from '../sim';
const START = Date.UTC(2026, 0, 1, 6);
for (const seed of [22, 3, 7]) {
  const s = SIM.createState(seed, START);
  for (let h = 0; h < 12 * 24; h++) { const end = s.now + 3600e3; while (s.now < end) SIM.step(s, SIM.nastaSteg(s)); }
  const st = s.stat ?? {};
  const jh = Object.entries(st).filter(([k]) => /jakt/i.test(k)).map(([k, v]) => `${k}=${typeof v === 'number' ? Math.round(v) : v}`).join(' ');
  console.log(seed, jh);
}
