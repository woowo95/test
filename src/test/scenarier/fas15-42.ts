// Scenarier för fas 15, grupp 42 (steg 15.3.14–15.3.16): binamnen, de nya intrycken och yrkesnamnen.
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, testBy } from './hjalp';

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

type K = SIM.Uppstallning['kampar'][number];
const kampe = (id: number, sida: 0 | 1, x: number, y: number): K => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet: 10, mod: 10, smidighet: 10, skicklighet: 10 }, vapen: 'hand', klader: [], fart: 1, x, y });
// bärsärken (steg 15.3.16): ett slagsmål där kämpen 1 träffar kämpen 2 vid tiden t, och kämpen 2 föll vid tiden 1. Vittnet står bredvid
function barsarkProv(t: number, avsikt: SIM.Avsikt = 'skada') {
  const s = SIM.createState(3, START), [p, q, v] = SIM.living(s).filter(x => SIM.ageOf(x, s.now) >= SIM.ALDER.vuxen);
  for (const x of [p, q, v]) { x.x = p.x; x.y = p.y; x.task = undefined; }
  const st = SIM.nyStrid({ avsikt, w: 10, h: 8, kampar: [kampe(1, 0, 4, 4), kampe(2, 1, 5, 4)] }, 7), [a, b] = st.kampar;
  b.lage = 'nere'; b.fallT = 1; st.logg.push({ t: 1, h: 'nere', a: b.id }, { t, h: 'traff', a: a.id, b: b.id, d: 'bal', k: 'blamarke', g: 0.1, v: 'hand' });
  SIM.efterStrid(s, st, a, p, [q], [p], o => (o === a ? p : o === b ? q : undefined), false, 0);
  return { s, p, sett: SIM.intryckOm(v, p.id, 'barsark'), offer: SIM.intryckOm(q, p.id, 'barsark') };
}

SCENARIER.nyaintryck = {
  text: 'Steg 15.3.16: de nya intrycken med sina händelser och binamn. Bärsärk: den som slår vidare på den som redan ligger eller flyr får intrycket hos dem som ser det (inte när slaget kom innan den andra föll, och inte när striden gällde livet), och binamnen Bärsärken, den galne, Blodyxan och Ulvhednen',
  kor: async () => {
    const { hasIcon } = await import('../../ikoner');
    const efter = barsarkProv(2), fore = barsarkProv(0.5), doda = barsarkProv(2, 'doda');
    const namn = namnenFor('barsark');
    return [
      [`den som såg slaget mot den som låg tycker att ${efter.p.name} är en bärsärk (${efter.sett ? SIM.kortTal(efter.sett.v) : 'nej'})`, !!efter.sett],
      ['den som slogs ser det också', !!efter.offer],
      ['beviset säger vad som hände', !!efter.sett?.bev?.some(b => b.h === 'slogNere')],
      ['ett slag innan den andra föll ger inget', !fore.sett],
      ['inte när striden gällde livet', !doda.sett],
      [`binamnen (${[...namn].join(', ')})`, ['Bärsärken', 'Blodyxan', 'Ulvhednen'].every(n => namn.has(n)) && (namn.has('den galne') || namn.has('den galna'))],
      ['intrycket har sin bild', hasIcon('i_barsark')],
    ];
  },
};

// p försvarar byn mot rövarna n gånger medan de andra vuxna ser på, och byn ser efter nya namn efteråt
function forsvarar(vem: number, n: number) {
  const s = SIM.cloneState(testBy(5)), vuxna = SIM.living(s).filter(x => SIM.ageOf(x, s.now) >= SIM.ALDER.vuxen), p = vuxna[vem % vuxna.length]!;
  for (const x of SIM.living(s)) { x.x = p.x + 0.5; x.y = p.y; x.task = undefined; x.binamn = undefined; x.intryck = x.intryck?.filter(e => e.om !== p.id); }
  for (let i = 0; i < n; i++) { SIM.handelse(s, p, 'forsvarade'); s.now += SIM.DAY; }
  s.now = Math.ceil(s.now / (SIM.BERATT.timmar * SIM.HOUR)) * SIM.BERATT.timmar * SIM.HOUR;
  SIM.stepBerattelser(s);
  return { p, namn: p.binamn?.k === 'forsvarare' ? p.binamn.namn : undefined, vuxna: vuxna.length };
}

const RYKTEN_NYA: SIM.IntryckTyp[] = ['forsvarare', 'botare', 'daligLakare', 'scenBra', 'scenDalig', 'skrivkunnig', 'from', 'gudlos', 'suput', 'lurendrejare', 'hederlig', 'vittberest', 'brandslackare', 'djurvan', 'fangelsekund'];

SCENARIER.rykten3 = {
  text: 'Steg 15.3.15: rykten från de nya systemen har sina intryck, händelser och fyra binamn var i båda formerna, med namnen ur dokumentet. En som slogs mot rövarna och sedan försvarade byn igen får ett namn för det, och namnet kan vara Kämpen eller Sköldmön',
  kor: () => {
    const H = Object.values(SIM.HANDELSER) as { i: string }[];
    const utan = RYKTEN_NYA.filter(k => !SIM.INTRYCK[k] || !H.some(h => h.i === k) || SIM.BINAMN[k].namn.length !== 4);
    const en = forsvarar(0, 1), tva = Array.from({ length: 8 }, (_, i) => forsvarar(i, 2));
    const fick = tva.filter(r => r.namn), kampen = fick.filter(r => r.namn === 'Kämpen' || r.namn === 'Sköldmön');
    const rad = SIM.BINAMN.forsvarare.namn.map(([m, f]) => [m, f]).flat();
    return [
      [`alla femton intryck har händelse och fyra binamn (${utan.join(', ') || 'alla'})`, utan.length === 0],
      [`en gång räcker inte för ett namn (${en.namn ?? 'inget'})`, !en.namn],
      [`två gånger ger ett namn för försvaret (${fick.length} av ${tva.length}: ${fick.map(r => `${r.p.name} ${r.namn}`).join(', ')})`, fick.length === tva.length],
      [`namnen är försvararens (${rad.join(', ')})`, fick.every(r => rad.includes(r.namn!))],
      [`någon heter Kämpen eller Sköldmön (${kampen.length})`, kampen.length > 0],
      ['Kämpen för en man och Sköldmön för en kvinna', kampen.every(r => r.namn === (r.p.sex === 'm' ? 'Kämpen' : 'Sköldmön'))],
    ];
  },
};
