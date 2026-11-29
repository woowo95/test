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

SCENARIER.mittenstrid = {
  text: 'Steg 15.1.220: ringbrynjan i mittenstriden. Målet att slagen tar rent genom ringbrynjan (ett sår på minst 0,2 på en del brynjan täcker) högst 0,3 % av träffarna går före stridens längd, så striden får bli kortare; längden skrivs bara som information',
  kor: () => {
    // en strid mitt i byn: två bybor i ringbrynja mot två rövare med vapnen rövarna har, till slutet
    const VAP: SIM.Vapen[] = ['kniv', 'yxa', 'flintspjut', 'jarnspjut', 'svard', 'jarnyxa', 'jarnkniv'];
    let genom = 0, alla = 0, sek = 0, n = 0;
    for (let i = 0; i < 60; i++) {
      const v = VAP[i % VAP.length], br = ['ringbrynja_jarn'];
      const st = SIM.stridTillSlut(SIM.nyStrid({ avsikt: 'skada', w: 20, h: 10, kampar: [
        kampe(1, 0, 'yxa', 8, 4, { klader: br }, { mod: 18 }), kampe(2, 0, 'yxa', 8, 6, { klader: br }, { mod: 18 }),
        kampe(3, 1, v, 11, 4, {}, { mod: 18 }), kampe(4, 1, v, 11, 6, {}, { mod: 18 }),
      ] }, i * 7919 + 17));
      for (const r of st.logg) if ((r.b === 1 || r.b === 2) && r.sl && (r.h === 'traff' || r.h === 'tog') && r.d && SIM.SKYDD.ringbrynja_jarn!.delar.includes(r.d)) { alla++; if (r.h === 'traff' && (r.g ?? 0) >= 0.2) genom++; }
      sek += st.t; n++;
    }
    const andel = genom / Math.max(1, alla);
    return [
      [`slagen tar rent genom brynjan i ${(100 * andel).toFixed(2)} % av träffarna på den (${genom} av ${alla}), högst 0,3 %`, alla > 200 && andel <= 0.003],
      [`striden varar i snitt ${(sek / Math.max(1, n)).toFixed(0)} s (bara information: längden är inget krav)`, true],
    ];
  },
};
