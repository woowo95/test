// Scenarier för fas 15, grupp 42 (steg 15.3.14–15.3.16): binamnen, de nya intrycken och yrkesnamnen.
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, nyInvanare, testBy } from './hjalp';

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
// det fjärde namnet för intrycken som hade tre, och tiggarens första med stor bokstav (steg 16.3.283)
const NYA_16_3_283: [SIM.IntryckTyp, string][] = [['tigger', 'Tiggaren'], ['tigger', 'Dörrknackaren'], ['duglig', 'Styråran'], ['oduglig', 'Halmkungen'],
  ['olydig', 'Vildhästen'], ['medByn', 'Ledstjärnan'], ['utanByn', 'Vindtalaren']];

SCENARIER.binamn = {
  text: 'Steg 15.3.14: fler namn till intrycken som finns. Varje intryck har sina binamn i både mannens och kvinnans form, och de nya namnen (Bärsärken, Askefisen, Ormtungan, Ringgivaren, Lagsägaren, Ryggvändaren, Skatan, Ulvhednen, Stenlyftaren, Silverkistan) kan väljas. Steg 16.3.283: varje intryck har minst fyra olika namn i båda formerna, och ett namn utan "den" har stor bokstav',
  kor: () => {
    const k = Object.keys(SIM.INTRYCK) as SIM.IntryckTyp[];
    const utan = k.filter(x => !SIM.BINAMN[x]?.namn.length || SIM.BINAMN[x].namn.some(([m, f]) => !m || !f));
    // minst fyra olika namn i mannens form och minst fyra i kvinnans (steg 16.3.283)
    const farre = k.filter(x => [0, 1].some(kon => new Set((SIM.BINAMN[x]?.namn ?? []).map(n => n[kon]).filter(Boolean)).size < 4));
    const liten = k.flatMap(x => (SIM.BINAMN[x]?.namn ?? []).flat()).filter(n => !n.startsWith('den ') && !/^\p{Lu}/u.test(n));
    return [
      [`varje intryck har namn i båda formerna (${utan.join(', ') || 'alla'})`, utan.length === 0],
      [`varje intryck har minst fyra olika namn i båda formerna (${farre.join(', ') || 'alla'})`, k.length > 0 && farre.length === 0],
      [`ett namn utan "den" börjar med stor bokstav (${liten.join(', ') || 'alla'})`, liten.length === 0],
      ...[...NYA_15_3_14, ...NYA_16_3_283].map(([i, namn]): [string, boolean] => {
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
  const s = SIM.cloneState(testBy(5));
  while (SIM.living(s).filter(x => SIM.ageOf(x, s.now) >= SIM.ALDER.vuxen).length < SIM.BERATT.minVuxna + 2) nyInvanare(s, SIM.living(s).length % 2 ? 'm' : 'k', 30); // byn ger namn först när nog många andra vuxna ser
  const vuxna = SIM.living(s).filter(x => SIM.ageOf(x, s.now) >= SIM.ALDER.vuxen), p = vuxna[vem % vuxna.length]!;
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

// en by med vuxna som står samlade (vittnena), och den första vuxna
function samlad() {
  const s = SIM.cloneState(testBy(5));
  while (SIM.living(s).filter(x => SIM.ageOf(x, s.now) >= SIM.ALDER.vuxen).length < SIM.BERATT.minVuxna + 2) nyInvanare(s, SIM.living(s).length % 2 ? 'm' : 'k', 30); // byn ger namn först när nog många andra vuxna ser
  const vuxna = SIM.living(s).filter(x => SIM.ageOf(x, s.now) >= SIM.ALDER.vuxen), p = vuxna[0]!;
  for (const x of SIM.living(s)) { x.x = p.x + 0.5; x.y = p.y; x.task = undefined; x.intryck = x.intryck?.filter(e => e.om !== p.id); }
  return { s, p, andra: vuxna.filter(x => x !== p) };
}
const harIntryck = (andra: SIM.Person[], om: number, k: SIM.IntryckTyp) => andra.filter(q => SIM.intryckOm(q, om, k)).length;

// seglivad: sjukdomen hade kommit så här långt när hen blev frisk
function sjukFrisk(grad: number) {
  const { s, p, andra } = samlad();
  p.sjuk = { k: 'magsjuka', t0: s.now - SIM.DAY, tecken: s.now - SIM.DAY, grad, mot: 0.9999, r: 1, st: 0 };
  SIM.sjukSteg(s, p, 3600, true, false);
  return { frisk: !p.sjuk, n: harIntryck(andra, p.id, 'seglivad'), bev: SIM.intryckOm(andra[0]!, p.id, 'seglivad')?.bev?.[0] };
}
// seglivad: ett litet sår som läker medan blodet är så här lågt
function sarLaker(blod: number) {
  const { s, p, andra } = samlad();
  SIM.skada(s, p, 'armV', 'blamarke', 0.01, 'drap', 'i ett slagsmål');
  p.blod = blod;
  for (let i = 0; i < 48 && p.skador?.length; i++) SIM.halsaSteg(s, p, 3600);
  return { lakt: !p.skador?.length, n: harIntryck(andra, p.id, 'seglivad') };
}
// smed: p smider järnyxor med en färdighet i smide
function smider(smide: number, ganger: number) {
  const { s, p, andra } = samlad();
  for (const q of andra) q.intryck = undefined; // (minnet rymmer RYKTE.max intryck och det svagaste trängs undan: testbyns folk kan ha fullt med starkare)
  p.skill.smide = smide;
  let fina = 0;
  for (let i = 0; i < ganger; i++) {
    SIM.put(s, 'jarn', 5, {}); SIM.put(s, 'grenar', 5, {}); SIM.put(s, 'flinta', 5, {}); SIM.put(s, 'ved', 5, {});
    const fore = SIM.tingOf(s).filter(t => t.k === 'jarnyxa' && t.av === p.id).length;
    SIM.smidaKlar(s, p, { act: 'smida', tool: 'jarnyxa' } as SIM.Task);
    const ny = SIM.tingOf(s).filter(t => t.k === 'jarnyxa' && t.av === p.id);
    if (ny.length > fore && SIM.kvOf(ny[ny.length - 1]) >= SIM.FIN) fina++;
  }
  const e = SIM.intryckOm(andra[0]!, p.id, 'smed');
  return { fina, v: e ? e.v * e.c : 0, n: harIntryck(andra, p.id, 'smed') };
}
// gammal: g är gammal och har en jämnårig x; x dör
function sistaJamnarig() {
  const s = SIM.cloneState(testBy(5)), folk = SIM.living(s), [g, x] = folk;
  for (const q of folk) if (q !== g && q !== x) q.born = Math.min(q.born, s.now - 20 * SIM.DAY); // ingen annan är jämnårig
  for (const q of folk) if (q !== g && q !== x && Math.abs(q.born - (s.now - 70 * SIM.DAY)) < 10 * SIM.DAY) q.born = s.now - 30 * SIM.DAY;
  g.born = s.now - 70 * SIM.DAY; x.born = s.now - 71 * SIM.DAY;
  const fore = harIntryck(folk.filter(q => q !== g && q !== x), g.id, 'gammal');
  SIM.die(s, x, 'alderdom');
  const andra = SIM.living(s).filter(q => q !== g && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen);
  return { fore, n: harIntryck(andra, g.id, 'gammal'), av: andra.length };
}

SCENARIER.nyaintryck2 = {
  text: 'Steg 15.3.16: seglivad, smed och gammal. Den som blir frisk från en sjukdom som nästan dräpte hen, eller vars sår läker efter att blodet nästan tagit slut, får intrycket seglivad hos dem som ser det; den som smider många fina järnsaker blir en smed; den som överlever alla jämnåriga blir gammal hos byns vuxna. Alla har sina binamn',
  kor: () => {
    const sjuk = sjukFrisk(0.9), latt = sjukFrisk(0.3), sar = sarLaker(0.5), sarLatt = sarLaker(0.9);
    const en = smider(20, 1), manga = smider(20, 12), gam = sistaJamnarig();
    const namn = (k: SIM.IntryckTyp) => [...namnenFor(k)].join(', ');
    return [
      [`nästan dräpt av magsjukan och frisk: seglivad hos ${sjuk.n} (${sjuk.bev ? SIM.HANDELSER[sjuk.bev.h].text.replace('{sak}', sjuk.bev.sak ?? '') : '-'})`, sjuk.frisk && sjuk.n > 0],
      [`en lätt sjukdom ger inget (${latt.n})`, latt.frisk && latt.n === 0],
      [`såret läkte när blodet varit nere: seglivad hos ${sar.n}`, sar.lakt && sar.n > 0],
      [`ett sår utan stor blodförlust ger inget (${sarLatt.n})`, sarLatt.lakt && sarLatt.n === 0],
      [`en fin järnyxa räcker inte för att bli en smed (styrka ${SIM.kortTal(en.v)}, ${en.fina} fin)`, en.v < SIM.BERATT.stark],
      [`många fina järnsaker gör en smed (${manga.fina} fina, styrka ${SIM.kortTal(manga.v)} hos ${manga.n})`, manga.v >= SIM.BERATT.stark],
      [`den sista av sina jämnåriga blir gammal hos byns vuxna (${gam.n} av ${gam.av}, före: ${gam.fore})`, gam.fore === 0 && gam.n === gam.av && gam.av > 0],
      [`binamnen: ${namn('seglivad')}; ${namn('smed')}; ${namn('gammal')}`, ['Järnskinn', 'Völund', 'Mångvintrig'].every(n => namnenFor(n === 'Järnskinn' ? 'seglivad' : n === 'Völund' ? 'smed' : 'gammal').has(n))],
    ];
  },
};

// yrkesnamnen: p fiskar timme efter timme med de andra bredvid sig (de ser hen vid näten), med färdigheten fiske f och den näst bästas f2
function fiskar(f: number, f2: number, timmar: number, nara = true) {
  const { s, p, andra } = samlad();
  for (const q of SIM.living(s)) { q.skill.fiske = Math.min(q.skill.fiske ?? 0, 1); q.binamn = undefined; }
  p.skill.fiske = f; andra[0]!.skill.fiske = f2;
  if (!nara) for (const q of andra) q.x = p.x + 40;
  for (let h = 0; h < timmar; h++) { SIM.ovning(p, 'fiske', 0); s.now += SIM.HOUR; SIM.stepRykten(s, () => 0.6, 1); }
  s.now = Math.ceil(s.now / (SIM.BERATT.timmar * SIM.HOUR)) * SIM.BERATT.timmar * SIM.HOUR;
  if (!nara) for (const q of andra) q.x = p.x + 0.5;
  SIM.stepBerattelser(s);
  const e = SIM.intryckOm(andra[1]!, p.id, 'yrkeFiske');
  return { p, v: e ? e.v * e.c : 0, namn: p.binamn?.k === 'yrkeFiske' ? p.binamn.namn : undefined, annat: p.binamn && p.binamn.k !== 'yrkeFiske' ? p.binamn.k : undefined };
}

SCENARIER.yrkesnamn = {
  text: 'Steg 15.3.16: yrkesnamnen. Den som länge är tydligt bäst i byn på en färdighet och som de andra ser arbeta får ett intryck för just den färdigheten, en rad per färdighet i INTRYCK med namnen i BINAMN. Byns bästa fiskare som de andra ser vid näten får ett fiskarnamn; inte efter en timme, inte när hen inte är tydligt bäst och inte när ingen ser det',
  kor: () => {
    const lange = fiskar(12, 3, 72), kort = fiskar(12, 3, 1), jamn = fiskar(12, 11, 72), ensam = fiskar(12, 3, 72, false);
    const yrken = (Object.keys(SIM.INTRYCK) as SIM.IntryckTyp[]).filter(k => SIM.INTRYCK[k].yrke).map(k => SIM.INTRYCK[k].yrke!);
    const fiskarnamn = SIM.BINAMN.yrkeFiske.namn.flat();
    const doc = ['samla', 'jakt', 'fiske', 'ved', 'hantverk', 'berattande', 'matlagning', 'narstrid', 'traff', 'skaldskap', 'handel', 'lakekonst', 'odling', 'skotsel'];
    return [
      [`en rad per färdighet (${yrken.join(', ')})`, doc.every(k => yrken.includes(k as SIM.Skill)) && new Set(yrken).size === yrken.length],
      [`byns bästa fiskare som de andra ser vid näten får ett fiskarnamn (${lange.p.name} ${lange.namn ?? '-'}${lange.annat ? `, fick ${lange.annat}` : ''}, styrka ${SIM.kortTal(lange.v)})`, !!lange.namn && fiskarnamn.includes(lange.namn)],
      [`inte efter en timme (styrka ${SIM.kortTal(kort.v)})`, !kort.namn && kort.v < SIM.BERATT.stark],
      [`inte när den näst bästa är nästan lika bra (styrka ${SIM.kortTal(jamn.v)})`, !jamn.namn && jamn.v === 0],
      [`inte när ingen ser det (styrka ${SIM.kortTal(ensam.v)})`, !ensam.namn && ensam.v === 0],
    ];
  },
};
