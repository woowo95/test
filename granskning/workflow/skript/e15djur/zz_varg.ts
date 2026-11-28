// vargförsök: ett får ute 30 rutor från byns mitt, en hungrig flock på fyra 22 rutor längre ut; hela step() i 180 riktiga minuter
// (ungefär sju dagar i spelet). Med och utan en lojal vakthund bredvid fåret. Räknar tagna djur, stöld och strider.
import './utc';
import * as SIM from '../sim';
import { lasBy } from './delby';
import { getMap } from '../sim/karta';
import { T, W as WW } from '../sim/typer';
const [fil, nStr] = process.argv.slice(2);
const bas = lasBy(fil); for (let i = 0; i < 60; i++) SIM.step(bas, 60); // en riktig timme med den nya koden först
const N = Number(nStr ?? 8); const W = WW;
const tiles = getMap(bas.seed).tiles;
const res: Record<string, { tagen: number; stal: number; strid: number; skydd: number; min: number[] }> = {};
for (const hund of [false, true]) for (let k = 0; k < N; k++) {
  const s = SIM.cloneState(bas); s.vargar = undefined;
  const c = SIM.bynsMitt(s);
  let ax = 0, ay = 0, fx = 0, fy = 0, ok = false;
  for (let tr = 0; tr < 50 && !ok; tr++) {
    const v = (k * 0.77 + tr * 1.3) % (Math.PI * 2);
    ax = c.x + Math.cos(v) * 30; ay = c.y + Math.sin(v) * 30; fx = ax + Math.cos(v) * 22; fy = ay + Math.sin(v) * 22;
    const i1 = Math.floor(ay) * W + Math.floor(ax), i2 = Math.floor(fy) * W + Math.floor(fx);
    ok = fx > 2 && fy > 2 && fx < W - 2 && fy < W - 2 && tiles[i1] !== T.Vatten && tiles[i2] !== T.Vatten;
  }
  const d = SIM.nyttTamdjur(s, 'far', ax, ay);
  if (hund) { const ag = SIM.living(s).find(p => !p.gast)!; const h = SIM.nyttTamdjur(s, 'hund', ax + 1, ay + 1, ag.id); h.lojal = 0.9; }
  const st0 = { ...(s.stat ?? {}) };
  (s.vargar ??= []).push({ id: s.vargNr = (s.vargNr ?? 0) + 1, vargar: [10_000_800 + k * 8, 10_000_801 + k * 8, 10_000_802 + k * 8, 10_000_803 + k * 8], x: fx, y: fy, mx: fx, my: fy, gar: s.now + 24 * SIM.HOUR, hunger: 0.9, gor: 'stryker' } as SIM.Vargflock);
  let m = 0; for (; m < 180 && SIM.tamdjurOf(s).includes(d); m++) { SIM.step(s, 60); if (process.env.TRACE && k === 0) { const f = s.vargar?.[0]; const nara = SIM.living(s).filter(q => q.task?.act !== 'sova' && Math.hypot(q.x - d.x, q.y - d.y) < 14).map(q => q.name + ':' + q.task?.act + ':' + Math.hypot(q.x - d.x, q.y - d.y).toFixed(0)); console.log(m, f ? `${f.gor} tam=${f.tam} hunger=${f.hunger.toFixed(2)} avst=${Math.hypot(f.x - d.x, f.y - d.y).toFixed(1)} n=${f.vargar.length}` : 'ingen flock', 'fåret', d.x.toFixed(0), d.y.toFixed(0), 'hage', d.hage, 'vakna<14:', nara.join(',')); } }
  const df = (key: string) => ((s.stat?.[key] as number) ?? 0) - ((st0[key] as number) ?? 0);
  const r = (res[hund ? 'hund' : 'utan'] ??= { tagen: 0, stal: 0, strid: 0, skydd: 0, min: [] });
  const hd = SIM.tamdjurOf(s).find(q => q.art === 'hund' && q.id > d.id); const tagen = !SIM.tamdjurOf(s).includes(d); if (hund) console.log('  hunden', hd ? `${Math.hypot(hd.x - d.x, hd.y - d.y).toFixed(0)} rutor från fåret, lojal ${hd.lojal}, fahus ${hd.fahus}, vaktar ${SIM.vakthundar(s).includes(hd)}` : 'borta'); if (tagen) { r.tagen++; r.min.push(m); }
  r.stal += df('vargStal'); r.strid += df('vargstrid'); r.skydd += df('vargSkydd');
  console.log(fil.split('/').pop(), hund ? 'hund' : 'utan', k, tagen ? `tagen efter ${m} min` : 'kvar', 'vargTogTam', df('vargTogTam'), 'smygerTam', df('vargSmygerTam'), 'stal', df('vargStal'), 'strid', df('vargstrid'));
}
console.log(JSON.stringify(res));
