// Scenarier för fas 15, grupp 21 av system 15.1 (klorna mot kläderna, stenarna vid larmet, vårdplatsen, vargarna och hunden, vakten som fryser, ringbrynjan i mittenstriden).
import * as SIM from '../../sim';
import { SCENARIER } from './hjalp';

type K = SIM.Uppstallning['kampar'][number];
// en kämpe i arenan
const kampe = (id: number, sida: 0 | 1, vapen: SIM.Vapen, x: number, y: number, o: Partial<K> = {}, st: Partial<K['st']> = {}): K => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet: 10, mod: 10, smidighet: 10, skicklighet: 10, ...st }, vapen, klader: [], fart: 1, x, y, ...o });

SCENARIER.klorskydd = {
  text: 'Steg 15.1.177: kläderna skyddar mot klorna som mot ett hugg. Björnens klor skadar den med ringbrynja mycket mindre än den utan, rocken tar lite, och plagget räknas bara som att det tog slaget när det skyddar mot det',
  kor: () => {
    // samma riv mot bålen många gånger: summan av graden på såren
    const riv = (klader: string[], sl: 'riv' | 'bett' = 'riv', del: SIM.Kroppsdel = 'bal') => {
      let sum = 0, kl = 0;
      SIM.TRAFFDEL_PROV.del = del;
      for (let i = 0; i < 200; i++) {
        const st = SIM.nyStrid({ avsikt: 'skada', w: 20, h: 10, hinder: [], kampar: [kampe(1, 0, 'bjornram', 9, 5), kampe(2, 1, 'hand', 10, 5, { klader })] }, 100 + i);
        const b = st.kampar[1], n = st.logg.length; SIM.traffa(st, st.kampar[0], b, 0.4, sl);
        sum += b.skador.reduce((a, x) => a + x.g, 0);
        if (st.logg.slice(n).some(r => (r as { kl?: string }).kl)) kl++;
      }
      SIM.TRAFFDEL_PROV.del = undefined;
      return { sum, kl };
    };
    const utan = riv([]), rock = riv(['rock_vargskinn']), brynja = riv(['ringbrynja_jarn']);
    const bettHjalm = riv(['jarnhjalm_jarn'], 'bett', 'huvud'); // järnhjälmen skyddar inte mot bett
    const kvot = (x: number) => (x / Math.max(1e-9, utan.sum)).toFixed(2);
    return [
      [`ringbrynjan tar det mesta av klorna (${kvot(brynja.sum)} av skadan utan)`, brynja.sum < 0.3 * utan.sum],
      [`rocken tar lite (${kvot(rock.sum)} av skadan utan)`, rock.sum < utan.sum && rock.sum > brynja.sum],
      [`brynjan räknas som att den tog klorna (${brynja.kl} av 200)`, brynja.kl > 150],
      [`järnhjälmen, som inte skyddar mot bett, räknas inte som att den tog ett bett (${bettHjalm.kl} gånger)`, bettHjalm.kl === 0],
      [`utan plagg tar inget plagg slaget (${utan.kl} gånger)`, utan.kl === 0],
    ];
  },
};
