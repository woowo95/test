// eftertest15 vård: tre svårt skadade i en sparad by (stegad ett dygn med den nya koden först), följda i steg om 30 s
import './utc';
import '../sim';
import { living, ageOf, ALDER, step, amountOf, State } from '../sim';
import { skada } from '../sim/halsa';
import { lasBy } from './delby';
import { BEAT, STEG_DYGN } from './kor';
const [fil, b0s, lage] = [process.argv[2], process.argv[3] ?? '0.68', process.argv[4] ?? 'vard'];
const blod0 = Number(b0s);
const s: State = lasBy(fil);
if (!fil.includes('-ny')) for (let i = 0; i < STEG_DYGN; i++) step(s, BEAT); // ett dygn (ett år i spelet) med den nya koden
const vuxna = living(s).filter(q => ageOf(q, s.now) >= ALDER.vuxen && ageOf(q, s.now) < 50 && !q.skador?.length && !q.sjuk && q.ute === undefined && !q.gast);
const SAR: [string, string, number][] = process.env.SAR ? process.env.SAR.split(';').map(x => { const [d, k, g] = x.split(','); return [d, k, Number(g)] as [string, string, number]; }) : [['bal', 'sticksar', 0.8], ['benV', 'skarsar', 0.85], ['armH', 'skarsar', 0.7]];
const fall = SAR.map(([d, k, g], i) => {
  const p = vuxna[i]!; p.skador = undefined; p.blod = blod0; p.task = undefined;
  skada(s, p, d as any, k as any, g, 'rovare', 'i provet');
  if (lage === 'utan') p.utanVard = s.now + 1e12;
  return { p, namn: p.name, sar: `${k} ${g} ${d}`, forst: -1, forstVem: '', forstLak: 0, sjalv: -1, tryckt: -1, forband: -1, stopp: -1, min: blod0, dod: -1, orsak: '', svimmat: -1, vardare: new Set<string>() };
});
const t0 = s.now; let t = 0;
const stat0 = { ...(s.stat ?? {}) } as Record<string, number>;
const MAX = 3 * 3600;
while (t < MAX && fall.some(f => f.dod < 0 && f.stopp < 0)) {
  step(s, 30); t = (s.now - t0) / 1000;
  for (const f of fall) {
    const p = f.p; if (f.dod >= 0 || f.stopp >= 0) continue;
    if (p.died) { f.dod = t; f.orsak = p.cause ?? ''; continue; }
    f.min = Math.min(f.min, p.blod ?? 1);
    if (p.svimmat && f.svimmat < 0) f.svimmat = t;
    if (p.task?.act === 'varda' && p.task.ref === p.id && f.sjalv < 0) f.sjalv = t;
    for (const o of living(s)) if (o !== p && o.task?.act === 'varda' && o.task.ref === p.id) { f.vardare.add(o.name); if (f.forst < 0 && Math.hypot(o.x - p.x, o.y - p.y) <= 2) { f.forst = t; f.forstVem = o.name; f.forstLak = o.skill.lakekonst; } }
    const w = p.skador ?? [];
    if (f.tryckt < 0 && w.some(x => x.tr !== undefined)) f.tryckt = t;
    if (f.forband < 0 && w.some(x => x.f)) f.forband = t;
    if (!w.some(x => x.b > 0 || x.av !== undefined)) f.stopp = t;
  }
}
const m = (x: number) => x < 0 ? '-' : (x / 60).toFixed(1) + 'min';
for (const f of fall) { const w = (f.p.skador ?? []).map(x => `${x.d}:${x.k}:${x.g.toFixed(2)} b${x.b.toFixed(2)} f${x.f ?? 0}${x.sydd ? ' sydd' : ''}${x.av !== undefined ? ' avsnört' : ''}`).join(', ');
  console.log(`${fil.split('/').pop()} blod0 ${blod0} ${lage} | ${f.namn} ${f.sar}: själv ${m(f.sjalv)}, annan framme ${m(f.forst)} ${f.forstVem}${f.forstVem ? ' (Läk ' + f.forstLak.toFixed(1) + ')' : ''}, tryck ${m(f.tryckt)}, förband ${m(f.forband)}, svimmat ${m(f.svimmat)}, stoppat ${m(f.stopp)}, lägst blod ${f.min.toFixed(2)}, ${f.dod >= 0 ? 'DOG ' + m(f.dod) + ' ' + f.orsak : 'lever'} | vårdare ${[...f.vardare].join('/') || '-'} | ${w}`); }
const st = (s.stat ?? {}) as Record<string, number>;
console.log('vuxna friska', vuxna.length, 'i byn', living(s).length); console.log('räknare', JSON.stringify(Object.fromEntries(Object.keys(st).filter(k => /vardFel|sytt|avsnor|forband|sar tryckta|vard av andra|svimmat/.test(k) && st[k] !== (stat0[k] ?? 0)).map(k => [k, st[k] - (stat0[k] ?? 0)]))));
console.log('förråd', ['remsa', 'mossa', 'rep', 'nal'].map(k => k + ' ' + amountOf(s, k as any).toFixed(2)).join(' '));
