import '/home/user/wf-fange/src/test/svensktid';
import { lasBy } from '/home/user/wf-fange/src/test/delby';
for (const fil of ['1-45', '1511-45', '4634-45']) {
  const s = lasBy('/home/user/wf-fange/test/facit-byar/' + fil + '.json.gz');
  console.log(fil, Object.entries(s.stat ?? {}).filter(([k]) => /^straff|^brott|^lag_|holmgang|friad|rymning|kartStrid|rovar.*(strid|anfall)|^strid/.test(k)).map(([k, v]) => `${k}=${v}`).join(' '));
}
