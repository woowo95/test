// hagarna och tamdjuren timme för timme (riktig tid): hageDygn, betet, vattnet, hon, djuren i hagen och deras törst
import './utc';
import * as SIM from '../sim';
import { lasBy } from './delby';
import { hagarOf, hageDygn, hageMat, djurIHagen, nyHageBehov } from '../sim/hage';
import { hageVidVatten, hoI } from '../sim/vattenho';
import { tamdjurOf, TAM } from '../sim/tamdjur';
import { hageHel } from '../sim/hage';
const [fil, fran, till] = process.argv.slice(2); const s = lasBy(fil); const t0 = s.now;
let prev = '';
for (let h = 0; h < Number(till) * 24; h++) {
  for (let m = 0; m < 60; m++) SIM.step(s, 60);
  if (h < Number(fran) * 24) continue;
  const hs = hagarOf(s).map(g => { const ds = djurIHagen(s, g), ho = hoI(s, g); return `#${g.id}${hageHel(s, g) ? '' : '(ej hel)'} ${g.w}x${g.h} dygn=${(+hageDygn(s, g).toFixed(1))} bete=${(hageMat(s, g) / Math.max(1, ds.length) / (TAM.hungerTim * 24)).toFixed(1)} vatten=${hageVidVatten(s, g) ? 'sjö' : ho ? `ho(${ho.kvar <= 0 ? 'klar' : 'bygg'},${ho.vatten ?? 0})` : 'inget'} djur=${ds.map(d => d.art).join(',')}`; });
  const tam = tamdjurOf(s).map(d => `${d.art}${d.agare !== undefined ? '(egen)' : ''} hage=${d.hage ?? '-'} torst=${(d.torstTim ?? 0).toFixed(0)}h`);
  const rad = `nyHage=${nyHageBehov(s)} | ${hs.join(' ; ')} | ${tam.join(' ; ')}`;
  if (rad !== prev) console.log(((s.now - t0) / SIM.DAY).toFixed(2), rad); prev = rad;
}
