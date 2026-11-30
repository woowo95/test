// Scenarier för fas 15, grupp 49 (steg 15.7.2–15.7.4: världsgranskningen och spelgranskningens led)
import { readFileSync } from 'node:fs';
import * as SIM from '../../sim';
import { SCENARIER } from './hjalp';

SCENARIER.varldstat = {
  text: 'Steg 15.7.2: världens statistik (vl.stat) räknar när något i världens register händer: raderna i PERIODRADER, kön, platserna, byarnas handlingar och krönikans slag, så att npm run varldgranska kan visa täckningen utan att läsa loggen',
  kor: () => {
    const s = SIM.createState(1001, Date.UTC(2026, 0, 1)), vl = s.varld!;
    const platser0 = vl.stat?.['plats:by'] ?? 0;
    for (let d = 0; d < 6; d++) SIM.varldTill(s, s.now += SIM.DAY);
    const st = vl.stat ?? {}, rader = SIM.PERIODRADER.filter(r => r.period === 'dygn');
    const handlingar = Object.keys(SIM.BYHANDLINGAR).reduce((a, k) => a + (st['byhandling:' + k] ?? 0), 0), iByn = Object.keys(SIM.BYHANDLINGAR).reduce((a, k) => a + (s.stat?.['byhandling_' + k] ?? 0), 0);
    const kron = Object.keys(SIM.VARLDSHANDELSER).reduce((a, k) => a + (st['kronika:' + k] ?? 0), 0);
    return [
      [`varje rad för dygnet i PERIODRADER har räknats sex gånger (${rader.map(r => st['rad:' + r.namn] ?? 0).join(', ')})`, rader.every(r => (st['rad:' + r.namn] ?? 0) === 6)],
      [`byarnas platser räknas när de läggs: ${platser0} när världen skapades, ${st['plats:by'] ?? 0} nu, ${(vl.platser ?? []).filter(p => p.k === 'by').length} i världen`, platser0 > 0 && (st['plats:by'] ?? 0) >= (vl.platser ?? []).filter(p => p.k === 'by').length],
      [`byarnas handlingar räknas i världen som i byns statistik (${handlingar} och ${iByn})`, handlingar > 0 && handlingar === iByn],
      [`krönikans slag räknas också när de små raderna har ett tak (${kron} räknade, ${vl.kronika?.length ?? 0} i krönikan)`, kron >= (vl.kronika?.length ?? 0) && kron > 0],
    ];
  },
};

SCENARIER.granskflode = {
  text: 'Steg 15.7.3 och 15.7.4: arbetsflödena för världsgranskningen och spelgranskningen går att läsa, har de fem leden (läsarna, prövarna, lösaren, kritikern och vad som saknas), och varje agent hör till ett led som står i meta',
  kor: () => {
    const ut: [string, boolean][] = [];
    for (const fil of ['varldgranska', 'granska']) {
      const src = readFileSync(new URL(`../../../.claude/workflows/${fil}.js`, import.meta.url), 'utf8');
      let ok = true;
      try { new Function('args', 'agent', 'pipeline', 'parallel', 'log', `return (async () => { ${src.replace(/^export const meta/m, 'const meta')} })`); } catch { ok = false; }
      const meta = [...src.matchAll(/\{ title: '([^']+)'/g)].map(m => m[1]!), anvanda = [...new Set([...src.matchAll(/phase: '([^']+)'/g)].map(m => m[1]!))];
      ut.push([`${fil}.js går att läsa`, ok]);
      ut.push([`${fil}.js har leden Läs, Pröva, Lös, Kritik och Saknas (${meta.join(', ')})`, ['Läs', 'Pröva', 'Lös', 'Kritik', 'Saknas'].every(t => meta.includes(t))]);
      ut.push([`varje agent i ${fil}.js hör till ett led i meta (${anvanda.join(', ')})`, anvanda.every(t => meta.includes(t))]);
    }
    return ut;
  },
};
