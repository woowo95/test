// Granskningen av kläderna (workflow-chatten): hur många som bär kläder, dygn för dygn. JSON på sista raden.
// npx tsx src/test/kl-en.ts seed dygn
import './utc';
import { korBy, STEG_DYGN } from './kor';
import * as SIM from '../sim';
const [seed, dagar] = process.argv.slice(2).map(Number);
const S = SIM as any;
const rader: any[] = [];
let st = 0;
const matt = (s: SIM.State) => {
  const folk = SIM.living(s).filter(p => !p.gast);
  const pa = new Map<number, string[]>();
  for (const t of S.tingOf(s)) if (t.bar !== undefined) { const r = S.kladAv(t.k); if (r) { const pl = S.PLAGG[r.plagg].plats; (pa.get(t.bar) ?? pa.set(t.bar, []).get(t.bar)!).push(pl); } }
  const har = (p: SIM.Person, pl: string[]) => (pa.get(p.id) ?? []).some(x => pl.includes(x));
  const n = folk.length || 1, vuxna = folk.filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen), barn = folk.filter(p => SIM.ageOf(p, s.now) < SIM.ALDER.vuxen);
  const andel = (g: SIM.Person[], pl: string[]) => g.length ? +(g.filter(p => har(p, pl)).length / g.length).toFixed(2) : null;
  const kan = (t: string) => folk.filter(p => SIM.knows(p, t)).length;
  return { dygn: Math.round((s.now - s.founded) / SIM.DAY), folk: folk.length, vuxna: vuxna.length, barn: barn.length,
    kropp: andel(folk, ['yttre', 'inre']), ben: andel(folk, ['ben']), fotter: andel(folk, ['fotter']), naken: andel(folk, ['yttre', 'inre', 'ben', 'fotter']) === null ? null : +(folk.filter(p => !(pa.get(p.id) ?? []).length).length / n).toFixed(2),
    kroppVuxna: andel(vuxna, ['yttre', 'inre']), kroppBarn: andel(barn, ['yttre', 'inre']),
    kanSkinnklader: kan('skinnklader'), kanKniv: kan('kniv'), skinn: SIM.amountOf(s, 'skinn'), vargskinn: SIM.amountOf(s, 'vargskinn'),
    lediga: S.tingOf(s).filter((t: any) => t.bar === undefined && S.kladAv(t.k)).length };
};
const r = korBy(seed, dagar, s => { if (++st % STEG_DYGN === 0 || st === 1) rader.push(matt(s)); });
const stat = Object.fromEntries(Object.entries(r.s.stat ?? {}).filter(([k]) => /skinn|klad|plagg|rock|byx|sko|mossa|syr|sydd|jakt|radjur|kanin|hare|slakt|stycka|vilt|snara|trasig/i.test(k)).map(([k, v]) => [k, Math.round(v as number)]));
console.log(JSON.stringify({ seed, rader, stat, vakter: r.vakter.length }));
