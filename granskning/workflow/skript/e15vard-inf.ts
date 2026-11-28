// eftertest15 vård: infektionen utan vård (halsaSteg direkt, blodet hålls uppe så att ingen förblöder), N fall per rad
import './utc';
import '../sim';
import { living, ageOf, ALDER } from '../sim';
import { skada, halsaSteg } from '../sim/halsa';
import { naringMot } from '../sim/sjukdom';
import { lasBy } from './delby';
const bas = lasBy('test/facit-byar/1511-20.json.gz');
const json = JSON.stringify(bas);
const N = Number(process.argv[2] ?? 300);
function rad(namn: string, d: string, k: string, g: number, smuts = false, brist = false, vilar = false) {
  let inf = 0, dod = 0, botad = 0, kb = 0, tInf = 0, motVann = 0; let nm = 0;
  for (let i = 0; i < N; i++) {
    const s = JSON.parse(json); s.seed = 1000 + i; (s as any).rng = undefined;
    const p = living(s).find((q: any) => ageOf(q, s.now) >= ALDER.vuxen)!; p.skador = undefined; p.blod = 1; p.task = undefined; p.svimmat = undefined; (p as any).rngs = undefined; (p as any).rngs = undefined;
    if (brist) { (p as any).naring = undefined; p.hunger = 0.05; }
    s.now += i * 7919000; // olika slump
    skada(s, p, d as any, k as any, g, 'varg', 'prov'); const w = p.skador![p.skador!.length - 1]; if (smuts) w.smuts = 1; if (vilar) p.task = { act: 'vila', phase: 'do', tx: p.x, ty: p.y } as any;
    nm += naringMot(p);
    const st0 = { ...(s.stat ?? {}) }; let t = 0, harInf = false, harKb = false;
    for (; t < 240 * 3600; t += 60) { s.now += 60000; p.blod = 1; if (brist) p.hunger = 0.05; if (vilar && !p.task) p.task = { act: 'vila', phase: 'do', tx: p.x, ty: p.y } as any; const r = halsaSteg(s, p, 60);
      if (!harInf && (p.skador ?? []).some(x => x.inf !== undefined)) { harInf = true; inf++; tInf += t; }
      if (!harKb && (p.skador ?? []).some(x => (x.inf ?? 0) >= 0.6)) { harKb = true; kb++; }
      if (r) { if (r === 'kallbrand') dod++; break; }
      if (!p.skador?.length) break; }
    if (harInf && !p.died && (s.stat?.['infektioner botade'] ?? 0) > ((st0 as any)['infektioner botade'] ?? 0)) botad++;
    if (((s.stat as any)?.infMotVann ?? 0) > ((st0 as any).infMotVann ?? 0)) motVann++;
  }
  console.log(`${namn.padEnd(30)} infekterade ${(inf / N * 100).toFixed(0)} %, kallbrand ${(kb / N * 100).toFixed(0)} %, döda ${(dod / N * 100).toFixed(0)} % (${inf ? (dod / inf * 100).toFixed(0) : '-'} % av de infekterade), kroppen vann ${motVann}, börjar efter ${inf ? (tInf / inf / 3600).toFixed(1) : '-'} h riktig tid, naringMot ${(nm / N).toFixed(2)}`);
}
rad('bett 0,5 ben, vilar', 'benV', 'bett', 0.5, false, false, true);
rad('bett 0,5 ben, hungrig', 'benV', 'bett', 0.5, false, true);
//rad('bett 0,5 ben, blodig käft', 'benV', 'bett', 0.5, true);
//rad('sticksår 0,5 ben', 'benV', 'sticksar', 0.5);
//rad('skärsår 0,3 ben', 'benV', 'skarsar', 0.3);
//rad('skärsår 0,6 ben', 'benV', 'skarsar', 0.6);
