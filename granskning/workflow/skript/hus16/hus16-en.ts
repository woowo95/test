// Granskningen av 16.3 (workflow-chatten): en by med den nya koden, och vad husen har blivit. Skriver JSON på sista raden.
// npx tsx src/test/hus16-en.ts seed dygn [sparad by i test/facit-byar/]
import './utc';
import { korBy, STEG_TIM } from './kor';
import { lasBy } from './delby';
import * as SIM from '../sim';

const [seedS, dagS, fil] = process.argv.slice(2);
const seed = Number(seedS), dagar = Number(dagS);
const fran = fil ? lasBy(new URL('../../test/facit-byar/' + fil, import.meta.url).pathname) : undefined;
const t0 = fran?.now;
const tid: Record<string, number> = {}; // första timmen något fanns
let steg = 0, tim = 0;
const forsta = (k: string, v: boolean) => { if (v && tid[k] === undefined) tid[k] = tim; };
const r = korBy(seed, dagar, s => {
  if (++steg % STEG_TIM) return;
  tim++;
  const hs = SIM.housesOf(s);
  forsta('husFlerRek', hs.some(h => h.klar && h.rek.length > 1));
  forsta('kokrum', hs.some(h => Object.values({ ...(h.rumFn ?? {}) }).includes('kok')));
  const bits = SIM.bitsOf(s);
  forsta('klinad', bits.some(b => (b.kl ?? 0) > 0));
  forsta('malad', bits.some(b => !!b.mal));
  forsta('pryd', bits.some(b => !!b.pryd));
  forsta('lergolv', bits.some(b => b.m === 'lergolv'));
  forsta('stengolv', bits.some(b => b.m === 'stengolv'));
  forsta('stenfot', bits.some(b => b.m === 'stenfot'));
  forsta('stockvag', bits.some(b => b.m === 'stockvag'));
}, fran);
const s = r.s;
const bits = SIM.bitsOf(s);
const cnt = (f: (b: SIM.Bit) => boolean) => bits.filter(f).length;
const husBits = (h: SIM.Hus) => bits.filter(b => b.hus === h.id);
const hus = SIM.housesOf(s).map(h => {
  const bb = husBits(h);
  const rum = SIM.gridOf(s).rooms.filter(q => q.hus === h.id);
  const m: Record<string, number> = {};
  for (const b of bb) if (b.k !== 'oppning') m[b.m] = (m[b.m] ?? 0) + 1;
  return { id: h.id, fn: h.fn ?? 'sovsal', ag: h.ag !== undefined, klar: !!h.klar, rek: h.rek.map(q => `${q.w}x${q.h}`).join('+'), rum: rum.map(q => `${SIM.rumFnId(s, q)}:${q.tiles.length}${(() => { try { const b = SIM.finBrist(s, q); return b > 0.01 ? ' brist ' + b.toFixed(2) : ''; } catch { return ''; } })()}`),
    rumFn: h.rumFn, rumNy: h.rumNy, mat: m, klinad: bb.filter(b => (b.kl ?? 0) > 0).length, malad: bb.filter(b => !!b.mal).length, pryd: bb.filter(b => !!b.pryd).map(b => b.pryd!.k + (b.pryd!.mal ? '+mal' : '')),
    golvQ: bb.filter(b => b.k === 'golv' && b.q !== undefined).map(b => b.q) };
});
const st = s.stat ?? {};
const re = /^(planera|planerat|planerad|klin|stenfot|stenVagg|forbGolv|forbRum|golvKv|byggt_|malat|malaMiste|prydnad|utbyggt|rivet|rasat|vagBytt|tekAntal_(lerklining|fargning)|gjort_(mala|pryda|dorrpost|gavel|blanda_farg|matta|klina))/;
const stat = Object.fromEntries(Object.entries(st).filter(([k]) => re.test(k)).map(([k, v]) => [k, Math.round(v as number)]));
const kan = (t: string) => SIM.living(s).filter(p => p.tek?.[t] && p.tek[t] >= 1).length;
const tek = Object.fromEntries(['lerklining', 'fargning', 'snickarbank', 'byggsten', 'klyvplats', 'stockvag', 'vavstol', 'matta', 'timmervagg'].map(t => [t, kan(t)]));
const stationer: Record<string, number> = {};
for (const t of SIM.stationerOf(s)) if (['matta', 'vavstol', 'snickarbank', 'ortkok', 'hylla'].some(k => t.k.startsWith(k)) || SIM.stationDef(t.k)?.golv) stationer[t.k] = (stationer[t.k] ?? 0) + 1;
const ting: Record<string, number> = {};
for (const k of ['malarfarg', 'dorrposter', 'gavelhuvud', 'lera', 'byggsten', 'virke', 'plankor', 'talg']) ting[k] = SIM.amountOf(s, k);
console.log(JSON.stringify({ seed, fil: fil ?? null, dygn: dagar, startDygn: t0 ? Math.round((t0 - s.founded) / SIM.DAY) : 0, pop: SIM.living(s).length, tid, hus, tek, stationer, ting, stat,
  vag: { stockvag: cnt(b => b.m === 'stockvag'), stenvag: cnt(b => b.m === 'stenvag'), nyttaRutor: Object.keys((s as any).vagnytta ?? {}).length },
  vakter: r.vakter }));
