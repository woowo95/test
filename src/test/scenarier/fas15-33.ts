// Scenarier för fas 15 (grupp 33: steg 15.2.5, 15.2.7, 15.2.8 och 15.2.13).
import * as SIM from '../../sim';
import { SCENARIER, testBy, utanFarder } from './hjalp';

SCENARIER.varldsrader = {
  text: 'Steg 15.2.5: vägen till kriget i världens krönika: ett ovänligt besked, en gåva och en handelsfärd mellan två byar skrivs som små rader när de kommer fram, med samma tak som de andra små',
  kor: () => {
    const s = utanFarder(SIM.cloneState(testBy(10))), vl = s.varld!;
    const r = vl.rader!.find(x => SIM.lever(vl, x) && x.nr !== vl.huvud && SIM.radGrannar(vl, x).some(g => g.nr !== vl.huvud && SIM.lever(vl, g)))!;
    const mot = SIM.radGrannar(vl, r).find(g => g.nr !== vl.huvud && SIM.lever(vl, g))!;
    if (!r || !mot) return [['två grannbyar i världen', false]];
    r.tal.folk = Math.max(r.tal.folk, 20); mot.tal.folk = Math.max(mot.tal.folk, 20); SIM.radVaror(r); SIM.radVaror(mot);
    const t0 = s.now, n0 = vl.nastaHandelse ?? 0;
    const fard = (i: number, o: Partial<SIM.RadFard>): SIM.RadFard => {
      const f = { id: (vl.nastaFard = (vl.nastaFard ?? 0) + 1), fran: r.nr, till: mot.nr, g: 'mat', n: 0, t0: t0 + i * SIM.HOUR, t1: t0 + (i + 1) * SIM.HOUR, ...o } as SIM.RadFard;
      (vl.farder ??= []).push(f); SIM.fardFramme(s, vl, f, f.t1); return f;
    };
    fard(0, { besked: 'ovanligt' });
    fard(1, { besked: 'besked' }); // det vänliga beskedet utan gåva skrivs inte
    fard(2, { g: 'virke', n: 4, gava: true });
    fard(3, { g: 'virke', n: 4 });
    const nya = (vl.kronika ?? []).filter(h => h.nr > n0), k = nya.map(h => h.k), text = nya.map(h => SIM.varldHandelseText(vl, h));
    const nm = (nr: number) => vl.rader!.find(x => x.nr === nr)!.namn;
    return [
      [`ett ovänligt besked, en gåva och en handelsfärd står i världens krönika, i den ordning de kom fram (${text.join(' / ')})`, k.join(',') === 'ovanligt,gava,handelsfard'],
      ['raderna nämner båda byarna', text.length === 3 && text.every(x => x.includes(nm(r.nr)) && x.includes(nm(mot.nr)))],
      ['raderna är små och har samma tak som de andra små', (['ovanligt', 'gava', 'handelsfard'] as const).every(x => !SIM.VARLDSHANDELSER[x].stor)],
    ];
  },
};
