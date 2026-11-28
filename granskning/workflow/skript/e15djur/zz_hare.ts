import './utc';
import * as SIM from '../sim';
import { lasBy } from './delby';
import { grupperOf, djurOf } from '../sim/djur';
import { takeFrom } from '../sim/fynd';
const s = lasBy(process.argv[2]);
const g = grupperOf(s).sort((a, b) => b.n0 - a.n0)[0];
const rad: string[] = [];
for (let k = 0; k <= 8; k++) {
  const h = grupperOf(s).find(q => q.id === g.id)!;
  const syns = djurOf(s).filter(d => Math.floor(d.id / 8) === g.id).length;
  rad.push(`${k} tagna: n=${h.n}/${h.n0} syns=${syns}`);
  takeFrom(s, 'jakt', h.x, h.y, SIM.DJUR.kanin.mat);
}
console.log(rad.join(' | '));
