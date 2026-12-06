// Granskningen av kläderna och ljuset (workflow-chatten): en sparad testby räknas framåt, och kläderna (en gång per dygn)
// och ljuset för de vakna på natten (en gång i timmen) mäts. JSON på sista raden.
// npx tsx src/test/sparad-en.ts /sökväg/by.json.gz dygn
import './utc';
import { korBy, STEG_TIM } from './kor';
import { lasBy } from './delby';
import * as SIM from '../sim';
const S = SIM as any;
const [fil, dagS] = process.argv.slice(2);
const s0 = lasBy(fil);
let st = 0, nattTim = 0, vaken = 0, ljus = 0, upp = 0, facklor = 0;
const dagar: any[] = [];
const klader = (s: SIM.State) => {
  const folk = SIM.living(s).filter(p => !p.gast), pa = new Map<number, string[]>();
  for (const t of S.tingOf(s)) if (t.bar !== undefined) { const r = S.kladAv(t.k); if (r) (pa.get(t.bar) ?? pa.set(t.bar, []).get(t.bar)!).push(S.PLAGG[r.plagg].plats); }
  const andel = (pl: string[]) => folk.length ? +(folk.filter(p => (pa.get(p.id) ?? []).some(x => pl.includes(x))).length / folk.length).toFixed(2) : null;
  const helt = folk.length ? +(folk.filter(p => ['yttre|inre', 'ben', 'fotter'].every(g => (pa.get(p.id) ?? []).some(x => g.split('|').includes(x)))).length / folk.length).toFixed(2) : null;
  return { folk: folk.length, kropp: andel(['yttre', 'inre']), ben: andel(['ben']), fotter: andel(['fotter']), heltKladd: helt, skinn: SIM.amountOf(s, 'skinn') };
};
const r = korBy(0, Number(dagS), s => {
  if (++st % STEG_TIM) return;
  if (st % (STEG_TIM * 24) === STEG_TIM) dagar.push(klader(s));
  if (S.lightLevel(s.now) > 0) return;
  nattTim++;
  for (const p of SIM.living(s)) { if (p.gast || p.task?.act === 'sova') continue; vaken++; if (S.ljusAt(s, p.x, p.y) > 0) ljus++; }
  upp += (s.uppsatta ?? []).length; facklor += S.tingOf(s).filter((t: any) => t.k === 'fackla').length;
}, s0);
dagar.push(klader(r.s));
const stat = Object.fromEntries(Object.entries(r.s.stat ?? {}).filter(([k]) => /fackla|uppsatt|talg|nattMorkt|kladerSlitna|_kaninskinn|_vargskinn|_radjur|jaktFangst|kaniner$|slaktat$/i.test(k)).map(([k, v]) => [k, Math.round(v as number)]));
const a = (x: number, y: number) => y ? +(x / y).toFixed(2) : null;
console.log(JSON.stringify({ fil, dagar, ljus: { vakenAndelLjus: a(ljus, vaken), uppsattaSnitt: a(upp, nattTim), facklorSnitt: a(facklor, nattTim) }, stat, vakter: r.vakter.length }));
