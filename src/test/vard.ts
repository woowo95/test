// npm run vard: alla behandlingar i vårdregistret VARD (src/sim/halsa.ts, steg 9.5.6), mest brådskande först, med material,
// redskap, vätskan, förbandet, färdigheten i Läkekonst som krävs, tiden, risken och steget där de rader som inte används än börjar användas.
import './utc';
import '../sim';
import { VARD, VARD_LIST } from '../sim/halsa';

for (const k of [...VARD_LIST].sort((a, b) => VARD[b].bradska - VARD[a].bradska)) {
  const v = VARD[k];
  const mat = [...Object.entries(v.material ?? {}).map(([m, n]) => `${n} ${m}`), ...v.nagot ? [`1 ${v.nagot.join(' eller ')}`] : [], ...v.vatska ? [`1 ${v.vatska}`] : []].join(' + ') || '—';
  // fälten som vardKan läser (steg 16.3.106): redskapen (med stumpens storlek), bältets remsa och remsan ur ett plagg i nöd
  const redskap = v.redskap?.map(k => v.stump?.[k] !== undefined ? `${k} (stump ${v.stump[k]})` : k).join(' eller ');
  const extra = [redskap ? `redskap ${redskap}` : '', v.balte ? 'eller remsan i bältet' : '', v.riva ? 'i nöd en remsa ur ett plagg' : '', v.fardighet !== undefined ? `läkekonst ${v.fardighet}` : '', v.andra === 'inre' ? 'det som blöder inifrån bara på någon annan' : v.andra ? 'bara på någon annan' : ''].filter(Boolean).join(', ');
  console.log(`${v.namn.padEnd(14)} brådska ${v.bradska}  ${String(v.tid).padStart(3)} min  risk ${Math.round(v.risk * 100)} %  ${mat.padEnd(10)} ${extra}`);
  console.log(`  ${v.text}`);
}
