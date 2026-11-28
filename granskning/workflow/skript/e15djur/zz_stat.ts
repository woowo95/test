import './utc';
import { lasBy } from './delby';
import { grundvarde } from '../sim/varde';
import { bynKopAntal, bynBehov, brukAv } from '../sim/behov';
import { levAntal, djurMal } from '../sim/boskap';
import { ACTS } from '../sim/handlingar';
import { byPlats } from '../sim/landmarken';
console.log('grundvarde', ['vilt','radjur','vildsvin','fagel','abborre','ull','levfar','levget','levko'].map(k => k + '=' + grundvarde(k).toFixed(2)).join(' '));
const A = ACTS as unknown as Record<string, { fardighet?: string; kunna?: number; redskap?: unknown }>;
console.log('fardighet', ['mata','mjolka','klippa','valla','avliva','slatter','hamla','skatta'].map(k => k + '=' + (A[k]?.fardighet ?? '-')).join(' '));
console.log('jakt.redskap', JSON.stringify(A.jakt?.redskap));
for (const f of process.argv.slice(2)) {
  const s = lasBy(f), vl = s.varld!;
  const lev = ['levfar','levget','levko','levoxe','levhast','levhons'];
  console.log(f, lev.map(k => `${k}: n=${levAntal(s, k)} mal=${djurMal(s, k === 'levhons' ? 'hons' : ({levfar:'far',levget:'get',levko:'ko',levoxe:'oxe',levhast:'hast'} as Record<string,string>)[k] as never)} kop=${bynKopAntal(s, k)} beh=${bynBehov(s, k).toFixed(2)} bruk=${(brukAv(k) as {id?:string}).id ?? '?'}`).join(' | '));
  const byar = (vl.platser ?? []).filter(q => q.k === 'by');
  const h = byPlats(vl, vl.huvud)!.nr; const hos = byar.filter(q => q.grannar?.some(g => g.nr === h)).length;
  const ensidig = byar.reduce((n, p) => n + (p.grannar ?? []).filter(g => !byar.find(q => q.nr === g.nr)?.grannar?.some(x => x.nr === p.nr)).length, 0);
  console.log('  huvudbyn finns hos', hos, 'grannar; ensidiga länkar', ensidig, 'tamdjur', (s.tamdjur ?? []).filter(d => d.dog === undefined).map(d => d.art).join(','));
}
