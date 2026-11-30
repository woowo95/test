// Scenarier för grupp 52 av fas 15: striden avgörs av kroppen, modet och avsikten (steg B.22–B.26).
import * as SIM from '../../sim';
import { SCENARIER } from './hjalp';

type K = SIM.Uppstallning['kampar'][number];
const mk = (id: number, sida: 0 | 1, vapen: SIM.Vapen, o: Partial<K> = {}, st: Partial<K['st']> = {}): K => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet: 10, mod: 10, smidighet: 10, skicklighet: 10, ...st }, vapen, klader: [], fart: 1, x: sida ? 11 : 9, y: 7, ...o });
// försöken i striderna: för kämpen id hur många anfall hen gjorde och hur många som träffade, och hur många anfall mot hen hen kom undan (parerade eller duckade)
function forsok(sts: SIM.Strid[], id: number) {
  let slag = 0, traff = 0, mot = 0, undan = 0;
  for (const st of sts) for (const h of SIM.slagen(st)) {
    if (h.kast) continue;
    if (h.fran === id) { slag++; if (h.utfall === 'traff' || h.utfall === 'tog') traff++; }
    if (h.mot === id) { mot++; if (h.utfall === 'parera' || h.utfall === 'duck') undan++; }
  }
  return { traff: traff / Math.max(1, slag), undan: undan / Math.max(1, mot), slag, mot };
}

SCENARIER.skadadkamp = {
  text: 'Steg B.22: striden har ingen egen ork. Den skadade träffar sämre, värjer sig sämre och slår svagare, efter smärtan och vilka delar som är skadade. En bybo med ett brutet ben mot en frisk som är lika skicklig, 300 gånger: den friska träffar oftare och kommer undan oftare',
  kor: () => {
    const sts: SIM.Strid[] = [];
    for (let i = 0; i < 300; i++) {
      const st = SIM.nyStrid({ avsikt: 'slagsmal', w: 20, h: 14, kampar: [mk(1, 0, 'hand', {}, { mod: 20 }), mk(2, 1, 'hand', {}, { mod: 20 })] }, i * 7919 + 3);
      st.kampar[0].skador.push({ d: 'benV', k: 'benbrott', g: 0.5, ny: 0 });
      for (let n = 0; n < 240 && !st.slut; n++) SIM.stridSteg(st); // en minut på klockan
      sts.push(st);
    }
    const sk = forsok(sts, 1), fr = forsok(sts, 2);
    const st = SIM.nyStrid({ avsikt: 'skada', w: 20, h: 14, kampar: [mk(1, 0, 'kniv'), mk(2, 1, 'kniv')] }, 1), [a, b] = st.kampar;
    const hel = SIM.kroppTraff(a);
    a.skador.push({ d: 'armH', k: 'krossar', g: 0.8, ny: 0 });
    const arm = SIM.kroppTraff(a), ben = SIM.kroppTraff(Object.assign(b, { skador: [{ d: 'benH', k: 'krossar', g: 0.8, ny: 0 }] }));
    return [
      ['striden har ingen ork längre (kämpen saknar talet)', !('ork' in st.kampar[0])],
      [`den friska träffar oftare (${(100 * fr.traff).toFixed(0)} % av ${fr.slag} anfall mot ${(100 * sk.traff).toFixed(0)} % av ${sk.slag})`, fr.traff > sk.traff && sk.slag > 100],
      [`den friska kommer undan oftare (${(100 * fr.undan).toFixed(0)} % av ${fr.mot} anfall mot ${(100 * sk.undan).toFixed(0)} % av ${sk.mot})`, fr.undan > sk.undan && sk.mot > 100],
      [`en skadad vapenarm träffar sämre än ett skadat ben, och ingen skada bäst (${hel.toFixed(2)}, ben ${ben.toFixed(2)}, arm ${arm.toFixed(2)})`, hel === 1 && arm < ben && ben < hel],
    ];
  },
};
