import '/home/user/wf-fange/src/test/svensktid';
import * as SIM from '/home/user/wf-fange/src/sim';
import { lasBy } from '/home/user/wf-fange/src/test/delby';
for (const fil of ['1-45', '1511-45', '4634-45', '1511-25']) {
  const s = lasBy('/home/user/wf-fange/test/facit-byar/' + fil + '.json.gz');
  console.log(fil, SIM.housesOf(s).map(h => `${h.id}:${h.fn}:${h.klar ? 'klar' : 'ej'}:${h.namn}`).join(', '));
  const v = SIM.living(s).filter(p => !p.gast && SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen);
  // fångens vilja att komma ut om hen satt in nu med 1 eller 5 dygn kvar, utan vakt och utan brand
  const u = (p: SIM.Person, d: number) => (SIM.stat(p, 'mod', s.now) - 10) * SIM.FANG.modV + (1 - SIM.moodOf(p, s.now)) * SIM.FANG.humorV + d * SIM.FANG.dygnV;
  console.log('  humör', v.map(p => SIM.moodOf(p, s.now).toFixed(2)).join(' '), '| utVilja 1 dygn', v.map(p => u(p, 1).toFixed(2)).join(' '), '| över', SIM.FANG.bryt, ':', v.filter(p => u(p, 1) >= SIM.FANG.bryt).length, '/', v.length, '(5 dygn:', v.filter(p => u(p, 5) >= SIM.FANG.bryt).length, ')');
}
