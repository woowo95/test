// Scenarier för fas 15, grupp 40 (steg 15.3.1–15.3.6).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER } from './hjalp';

// barnet vid hantverket (steg 15.3.1): kolmilan, vävstolen, sömnaden och färgbaden, som smedjan
SCENARIER.hantverksbarn = {
  text: 'Steg 15.3.1: ett barn som ofta är nära kolaren vid milan, eller när det vävs, sys eller färgas, får en upplevelse som ger lite mer flit (lusten till hantverk) och gör färdigheten lättare att lära senare, som Växte upp vid smedjan',
  kor: () => {
    const ut: [string, boolean][] = [];
    for (const [k, act, skill] of [['milan', 'kola', 'smide'], ['vaven', 'vava', 'vavning'], ['sommen', 'skjorta', 'somnad'], ['fargen', 'farga', 'hantverk']] as const) {
      const s = SIM.createState(5, START);
      const barn = SIM.living(s).find(p => SIM.ageOf(p, s.now) >= SIM.UPPV.fran && SIM.ageOf(p, s.now) < SIM.ALDER.vuxen)
        ?? (() => { const p = SIM.living(s)[0]; p.born = s.now - (SIM.UPPV.fran + 2) * SIM.DAY; return p; })();
      const vuxen = SIM.living(s).find(q => q !== barn && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
      for (const q of SIM.living(s)) if (q !== barn && q !== vuxen) { q.x = barn.x + 20; q.task = undefined; }
      const gor = (dx: number) => { vuxen.x = barn.x + dx; vuxen.y = barn.y; vuxen.task = { act, phase: 'do', tx: vuxen.x, ty: vuxen.y, until: s.now + SIM.HOUR, carry: 0, why: 'prov' }; };
      for (let i = 0; i < 500; i++) { gor(30); SIM.stepUppvaxt(s); }
      const langt = !barn.upp?.some(u => u.k === k);
      let timmar = 0;
      for (; timmar < 5000 && !barn.upp?.some(u => u.k === k); timmar++) { gor(2); SIM.stepUppvaxt(s); }
      const u = barn.upp?.find(x => x.k === k);
      const annan = 'samla' as const;
      barn.skill[skill] = barn.skill[annan] = 0; SIM.ovning(barn, skill, 0.01); SIM.ovning(barn, annan, 0.01);
      const kv = barn.skill[skill] / barn.skill[annan];
      ut.push(
        [`${act}: inget när den som arbetar är långt borta`, langt],
        [`${act}: nära fick barnet upplevelsen efter ${timmar} timmar (${u ? SIM.upplevelseText(u) : 'ingen'}), med flit ${JSON.stringify(u?.e ?? {})}`, !!u && (u.e.flit ?? 0) > 0 && !barn.upp!.some(x => x.k === 'smedjan')],
        [`${act}: ${skill} lärs ${kv.toFixed(2)} gånger så fort som ${annan}`, Math.abs(kv - SIM.UPPV.lar) < 1e-6],
      );
    }
    return ut;
  },
};
