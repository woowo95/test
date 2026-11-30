// Scenarier för fas 15, grupp 42 (steg 15.3.14–15.3.16): binamnen, de nya intrycken och yrkesnamnen.
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER } from './hjalp';

// vilka namn byn ger intrycket k, prövat på många personer (namnet väljs efter personens nummer)
function namnenFor(k: SIM.IntryckTyp, n = 400) {
  const s = SIM.createState(3, START), x = SIM.living(s)[0]!, id0 = x.id, namn = new Set<string>();
  for (let id = 1; id <= n; id++) {
    x.id = 100000 + id; delete x.binamn;
    SIM.gebinamn(s, x, k, 1);
    const b = x.binamn as SIM.Binamn | undefined;
    if (b && !b.slakt) namn.add(b.namn);
  }
  x.id = id0;
  return namn;
}

const NYA_15_3_14: [SIM.IntryckTyp, string][] = [['valdsam', 'Bärsärken'], ['lat', 'Askefisen'], ['logn', 'Ormtungan'], ['generos', 'Ringgivaren'], ['rattvis', 'Lagsägaren'],
  ['feg', 'Ryggvändaren'], ['tjuv', 'Skatan'], ['vargdodare', 'Ulvhednen'], ['stark', 'Stenlyftaren'], ['rik', 'Silverkistan']];

SCENARIER.binamn = {
  text: 'Steg 15.3.14: fler namn till intrycken som finns. Varje intryck har sina binamn i både mannens och kvinnans form, och de nya namnen (Bärsärken, Askefisen, Ormtungan, Ringgivaren, Lagsägaren, Ryggvändaren, Skatan, Ulvhednen, Stenlyftaren, Silverkistan) kan väljas',
  kor: () => {
    const k = Object.keys(SIM.INTRYCK) as SIM.IntryckTyp[];
    const utan = k.filter(x => !SIM.BINAMN[x]?.namn.length || SIM.BINAMN[x].namn.some(([m, f]) => !m || !f));
    return [
      [`varje intryck har namn i båda formerna (${utan.join(', ') || 'alla'})`, utan.length === 0],
      ...NYA_15_3_14.map(([i, namn]): [string, boolean] => {
        const har = namnenFor(i);
        return [`${SIM.INTRYCK[i].namn}: ${namn} kan väljas (${[...har].join(', ')})`, har.has(namn)];
      }),
    ];
  },
};
