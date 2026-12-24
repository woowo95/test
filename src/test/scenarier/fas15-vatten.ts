// Scenarier för vattnet på resorna och resten av resorna i världen (fas 15, system 15.1: steg 15.1.86, 15.1.87, 15.1.91,
// 15.1.93–15.1.95).
import * as SIM from '../../sim';
import { SCENARIER, testBy, utanFarder } from './hjalp';
import { paVagen, utanHandelser } from './fas15-11';

// en färd från en by i världen (inte huvudbyns rad) till en granne, som packat och gett sig av; byn har mat nog och kan sy
// vattensäckar och tält. g: varugruppen färden bär
export function radFard(s0: SIM.State, opt: { min?: number; pack?: Record<string, number>; syn?: true /* en by med förbindelse till huvudbyn och inom räckhåll för en flytt dit */ } = {}) {
  const s = SIM.cloneState(s0), vl = s.varld!;
  // grannarna längst bort först (en resa på några dygn), utom huvudbyn
  const par = (vl.rader ?? []).filter(r => r.nr !== vl.huvud && r.tal.folk >= 4 && (!opt.syn || !!r.syn && !!SIM.byPlats(vl, r.nr)?.grannar?.some(g => SIM.varldPlatsNr(vl, g.nr)?.by === vl.huvud && g.dygn <= SIM.FLYTT.dygn))).flatMap(r => (SIM.byPlats(vl, r.nr)?.grannar ?? [])
    .map(g => ({ r, q: SIM.varldPlatsNr(vl, g.nr)?.by, dygn: g.dygn })).filter(x => x.q !== undefined && x.q !== vl.huvud && !!SIM.radNr(vl, x.q)))
    .filter(x => x.dygn >= (opt.min ?? 1.5)).sort((a, b) => a.dygn - b.dygn);
  for (const { r, q } of par) {
    r.tal.mat = Math.max(r.tal.mat, 200);
    for (const k of ['vattensack', 'talt', 'ryggsack']) if (!r.tek.includes(k)) r.tek.push(k);
    const f: SIM.RadFard = { id: 99990, fran: r.nr, till: q!, g: 'mat', n: 0, t0: s.now, t1: s.now + SIM.DAY, besked: 'besked', folk: ['A', 'B', 'C'] };
    (vl.farder ??= []).push(f);
    const fore = r.tal.mat;
    SIM.packaFard(s, vl, f);
    if (opt.pack) { f.pack = { ...opt.pack }; f.behov = { matt: 1, vatska: 1, ork: 1, fulla: SIM.fullaKlunkar(f.pack), foder: 0 }; }
    if (!SIM.gaUt(s, vl, f, f.fran, f.till, 'ut')) { vl.farder = vl.farder.filter(x => x !== f); continue; }
    return { s, vl, r, f, fore };
  }
  return undefined;
}
// färden går tills den är hemma (eller dygnen tagit slut); svarar med dygnen den tog
// (dygnen den tog, maten den bar strax innan den kom hem, hur mycket byns mat steg när den kom hem och den lägsta mättnaden)
function fardHem(x: NonNullable<ReturnType<typeof radFard>>, dygn = 20) {
  const t0 = x.s.now;
  let kvar = 0, steg = 0, minMatt = 1;
  utanHandelser(() => {
    for (let m = 0; m < dygn * 24 * 6 && x.vl.farder!.includes(x.f); m++) {
      kvar = SIM.FOOD.reduce((a, k) => a + Math.floor(x.f.pack?.[k] ?? 0), 0); const fore = x.r.tal.mat;
      x.s.now += 10 * SIM.MIN; SIM.varldTill(x.s, x.s.now);
      minMatt = Math.min(minMatt, x.f.behov?.matt ?? 1);
      if (!x.vl.farder!.includes(x.f)) steg = x.r.tal.mat - fore;
    }
  });
  return { dygn: (x.s.now - t0) / SIM.DAY, kvar, steg, minMatt };
}

SCENARIER.fardpack = {
  text: 'Steg 15.1.86: packningen och behoven för alla resor. En färd från en by i världen packar mat, vatten och tält ur byns förråd med samma packbehov som huvudbyns sällskap, i hela saker (vattensäckarna med åtta klunkar var, högst två per resenär), och äter, dricker och rastar på vägen som sällskapet. Det som inte går åt kommer hem till byns förråd. En färd som packat för lite får slut på maten och väljer som huvudbyns sällskap',
  kor: () => {
    const s0 = utanFarder(SIM.cloneState(testBy(3))), x = radFard(s0)!, st0 = { ...x.s.stat ?? {} }; // testbyns andra färder på vägen tas bort: det som räknas är den här färden
    const pack = { ...x.f.pack }, mat = SIM.FOOD.reduce((a, k) => a + (pack[k] ?? 0), 0), tog = x.fore - x.r.tal.mat;
    const hela = Object.values(pack).every(n => Number.isInteger(n));
    const h = fardHem(x), st = (k: string) => (x.s.stat?.[k] ?? 0) - (st0[k] ?? 0);
    // en färd med en portion: maten tar slut, och ledaren väger MATSLUT som huvudbyns ledare
    const lite = radFard(s0, { pack: { torrkott: 1 } })!, l0 = { ...lite.s.stat ?? {} };
    fardHem(lite);
    const matslut = Object.keys(lite.s.stat ?? {}).filter(k => k.startsWith('fard matslut ') && (lite.s.stat![k]! - (l0[k] ?? 0)) > 0);
    return [
      [`färden packade ${mat} portioner, ${pack.vattensack ?? 0} vattensäckar och ${pack.talt ?? 0} tält, i hela saker (${JSON.stringify(pack)})`, mat > 0 && hela && (pack.vattensack ?? 0) <= 3 * SIM.RESA.sackar],
      [`maten togs ur byns förråd (${tog} portioner)`, Math.abs(tog - mat) < 1e-6],
      [`färden åt på vägen (lägsta mättnaden ${h.minMatt.toFixed(2)}, ${mat - h.kvar} portioner uppätna) och kom hem efter ${h.dygn.toFixed(2)} dygn`, h.minMatt > 0 && h.kvar < mat && !x.vl.farder!.includes(x.f)],
      [`ingen törstade eller svalt ihjäl (${st('fard törstade ihjäl')}, ${st('fard svalt ihjäl')})`, !st('fard törstade ihjäl') && !st('fard svalt ihjäl')],
      [`det som inte gick åt kom hem till byns förråd (${h.kvar} portioner kvar, byns mat steg med ${h.steg.toFixed(1)})`, h.kvar > 0 && h.steg >= h.kvar - 1],
      [`en färd med en portion fick slut på maten och ledaren valde (${matslut.join(', ') || 'inget'})`, matslut.length > 0],
    ];
  },
};

SCENARIER.fardhandelser = {
  text: 'Steg 15.1.87: vägens händelser för alla resor. En färd från en by i världen går genom samma VAGHANDELSER som huvudbyns sällskap: oväder och att gå vilse kostar tid, sjukdom och olyckor räknas i hela personer, och rövare från ett läger nära vägen stoppar färden, som betalar, flyr eller slåss med byns utrustning. De som dör dras ur byns folk och färdens namn. Det som händer skrivs i färdens dagbok, och döden och rånet i världens krönika',
  kor: () => {
    const x = radFard(testBy(3))!, { s, vl, f } = x, sl = SIM.fardSom(f);
    // vägens händelser under tio dygn i spelet, var tionde minut
    const st0 = { ...s.stat ?? {} };
    for (let m = 0; m < 10 * 24 * 6; m++) SIM.vagHandelser(s, sl, s.now + m * 10 * SIM.MIN, 10 * SIM.MIN);
    const hande = Object.keys(s.stat ?? {}).filter(k => k.startsWith('resor by:') && k.includes(' h ') && (s.stat![k]! - (st0[k] ?? 0)) > 0);
    const dagbok = (f.dagbok ?? []).length;
    // ett rövarläger vid vägen: rövarna stoppar färden tills den har slagits, och de som dör är hela personer ur byn
    const r = vl.rader!.find(q => SIM.lever(vl, q) && q.sort === 'by' && q.nr !== f.fran && SIM.byPlats(vl, q.nr)?.grannar?.length)!;
    const L = SIM.nyttLager(s, vl, r, 30, s.now)!, lp = SIM.byPlats(vl, L.nr)!, w = SIM.varldMark(s)!.w;
    f.vg!.ruta = lp.y * w + lp.x; f.pack = {}; const som = SIM.fardSom(f); // inget att betala med: de flyr eller slåss
    const folk0 = x.r.tal.folk, namn0 = f.folk!.length, kr0 = vl.nastaHandelse ?? 0, st1 = { ...s.stat ?? {} };
    let i = 0;
    for (; i < 10; i++) SIM.VAGHANDELSER.ran!.gor(s, som, s.now); // inget att betala med: de betalar inget och får gå
    // en strid mot rövarna, som när färden inte kan betala: färdfolket slåss med byns utrustning
    let strider = 0, vann = 0;
    for (let j = 0; j < 20 && vl.farder!.includes(f) && f.folk!.length === namn0; j++) { const u = SIM.vagStrid(s, som, Array.from({ length: 6 }, () => SIM.rovarKampe(L)), 'rovare', s.now); strider++; if (u.vann) vann++; }
    if (f.folk!.length === namn0) SIM.FARDVAG.dor!(s, som, 2, 'drap', s.now); // föll ingen i striderna: två dör av såren
    const doda = namn0 - (f.folk?.length ?? 0), kron = (vl.kronika ?? []).filter(h => h.nr > kr0).map(h => h.k), val = ['betala', 'fly', 'slass'].map(k => `${k} ${(s.stat?.[`resa rån ${k}`] ?? 0) - (st1[`resa rån ${k}`] ?? 0)}`).join(', ');
    const ranText = (f.dagbok ?? []).some(([, , k]) => k === 'ran' || k === 'strid');
    return [
      [`färden råkade ut för vägens händelser på tio dygn (${hande.map(k => k.split(' h ')[1]).join(', ') || 'inga'}) och de står i dess dagbok (${dagbok})`, hande.length > 0 && dagbok > 0],
      [`rövarna stoppade färden (${i} gånger: ${val}) och det står i dagboken`, ranText],
      [`${strider} strider mot sex rövare (färden vann ${vann}); ${doda} av färdfolket dog, i hela personer ur byns folk (${folk0} → ${x.r.tal.folk}) och färdens namn`, doda > 0 && folk0 - x.r.tal.folk === doda && Number.isInteger(x.r.tal.folk)],
      [`världens krönika minns rånet och döden (${[...new Set(kron)].join(', ')})`, kron.includes('fardRan') && kron.includes('fardDod')],
    ];
  },
};

SCENARIER.flyttmote = {
  text: 'Steg 15.1.91 (mötet): ett sällskap från huvudbyn möter några som flyttar från en by i nöd. De som inte har mat nog för vägen ber om mat, och ledaren väger varje portion med samma poäng som när maten tar slut: hungern hos dem som flyttar mot vad portionen är värd för det egna sällskapet. Det som ges är en gåva mellan byarna, och väger huvudbyn tyngre än målet följer de som flyttar med hem som nybyggare',
  kor: () => {
    const x = radFard(testBy(3), { pack: { torrkott: 1 }, min: 0 })!;
    x.f.flytt = 4; delete x.f.folk; delete x.f.besked;
    const vuxna = SIM.living(x.s).filter(q => SIM.ageOf(q, x.s.now) >= 20 && SIM.ageOf(q, x.s.now) < 50 && SIM.personFart(x.s, q) === 1);
    const mal = SIM.byPlats(x.vl, x.vl.huvud!)!.grannar![0]!.nr;
    const fore = (rik: boolean, trangt: boolean) => {
      const y = paVagen(x.s, [vuxna[0]!.id, vuxna[1]!.id], mal), vl = y.s.varld!, f = vl.farder!.find(q => q.id === x.f.id)!, r = SIM.radNr(vl, f.fran)!;
      y.sl.pack = rik ? { bar: 60 } : {}; // bär, som är värda mindre än hungern de stillar
      if (trangt) SIM.radNr(vl, f.till)!.tal.folk = 100000; // målet är fullt: huvudbyn väger tyngre
      const rel0 = SIM.relation(vl, r.nr, vl.huvud!) ?? 0, mat0 = SIM.FOOD.reduce((a, k) => a + Math.floor(f.pack![k] ?? 0), 0);
      SIM.flyttMote(y.s, vl, y.sl, f, y.folk, y.s.now);
      const mat = SIM.FOOD.reduce((a, k) => a + Math.floor(f.pack![k] ?? 0), 0);
      return { gav: mat - mat0, rel: (SIM.relation(vl, r.nr, vl.huvud!) ?? 0) - rel0, till: f.till, huvud: vl.huvud!, bad: (y.s.stat?.['resa bön om mat'] ?? 0) > 0, dagbok: y.sl.dagbok.map(d => d[1]).join(' ') };
    };
    const rik = fore(true, false), fattig = fore(false, false), hem = fore(true, true);
    return [
      [`de som flyttar bad om mat och fick ${rik.gav} portioner av ett sällskap med mycket mat; relationen steg med ${rik.rel}`, rik.bad && rik.gav > 0 && rik.rel > 0],
      [`ett sällskap utan mat att avvara gav inget (${fattig.gav}: ${fattig.dagbok})`, fattig.bad && fattig.gav === 0],
      [`de flyttar dit de skulle när målet väger tyngre (${rik.till === rik.huvud ? 'till huvudbyn' : 'till målet'})`, rik.till !== rik.huvud],
      [`och följer med hem som nybyggare när huvudbyn väger tyngre (${hem.till === hem.huvud ? 'till huvudbyn' : 'till målet'}: ${hem.dagbok})`, hem.till === hem.huvud],
    ];
  },
};

SCENARIER.ruttenresa = {
  text: 'Steg 15.1.93: maten ruttnar i packningen. Varje mat i packningen har sitt skick, som sjunker per timme efter hållbarheten och temperaturen, som i lagret utan tak, och det som ruttnat kastas. Den som packar räknar bara en portion som håller till dagen den äts, och väljer den som är värd minst för byn. En by med bara färsk fisk packar inte för en resa på en vecka, en by med torkat kött gör det, och färsk mat i packningen ruttnar fort i värmen och nästan inte i frost',
  kor: () => {
    const s = SIM.cloneState(testBy(3)), mat = Math.ceil(2 * SIM.matPerResenar() * 7 - 1e-9); // två resenärer i sju dygn
    const fisk = SIM.packaMat(s, 2, mat, k => k === 'fisk' ? 200 : 0), kott = SIM.packaMat(s, 2, mat, k => k === 'torrkott' ? 200 : 0);
    const bada = SIM.packaMat(s, 2, mat, k => k === 'torrkott' || k === 'fisk' ? 200 : 0);
    // färsk fisk i packningen två dygn, i sommarvärme och i frost
    const ett = (varm: boolean) => {
      const x = SIM.cloneState(s);
      const ok = (t: number) => varm ? SIM.temperature(x, t) >= 20 : Array.from({ length: 49 }, (_, h) => SIM.temperature(x, t + h * SIM.HOUR)).every(c => c <= 0); // i frost hela de två dygnen
      for (let d = 0; d < 1600 && !ok(x.now); d++) x.now += SIM.DAY / 8;
      const h: SIM.BehovHall = { pack: { fisk: 40 }, behov: { matt: 1, vatska: 1, ork: 1, fulla: 0, foder: 0 } };
      const t0 = x.now, temp = SIM.temperature(x, t0);
      for (let m = 0; m < 2 * 24 * 6; m++) { x.now += 10 * SIM.MIN; SIM.behovSteg(x, h, { n: 0, framme: true, djur: 0, matslut: () => {} }, x.now, 10 * SIM.MIN); }
      return { kvar: h.pack.fisk ?? 0, skick: h.skick?.fisk?.[0] ?? 0, temp };
    };
    const varm = ett(true), kall = ett(false);
    return [
      [`bara färsk fisk: ${fisk.tar.fisk ?? 0} av ${mat} portioner håller sju dygn (${fisk.saknas} saknas)`, fisk.saknas > mat / 2],
      [`torkat kött: allt packas (${kott.tar.torrkott ?? 0} av ${mat})`, kott.saknas === 0 && kott.tar.torrkott === mat],
      [`med båda tas fisken för de första dagarna och köttet för resten (${JSON.stringify(bada.tar)})`, bada.saknas === 0 && (bada.tar.fisk ?? 0) > 0 && (bada.tar.torrkott ?? 0) > 0],
      [`i värmen (${varm.temp.toFixed(0)} grader) ruttnade fisken på två dygn (${varm.kvar} kvar)`, varm.kvar === 0],
      [`i frost (${kall.temp.toFixed(0)} grader) håller den nästan helt (skicket ${kall.skick.toFixed(2)}, ${kall.kvar} kvar)`, kall.kvar === 40 && kall.skick > 0.85],
    ];
  },
};

SCENARIER.resmat = {
  text: 'Steg 15.1.94: resorna visar behovet av mat som håller. När byn väger en resa och den mat som håller inte räcker, skrivs det som saknas upp som byns behov, vägt efter vad resan är värd. Behovet är ett förrådsmål för den torkade maten: det råa som byn annars äter färskt torkas upp till målet, och maten som håller är värd mer i handeln. En by som vill resa men bara har färsk mat torkar mer, och en by utan resor torkar som förut',
  kor: () => {
    const s0 = SIM.cloneState(testBy(3));
    const by = (resa: boolean) => {
      const s = SIM.cloneState(s0);
      for (const k of SIM.FOOD) if (SIM.arHallbar(k)) SIM.addTo(s, k, -Math.floor(SIM.amountOf(s, k))); // ingen mat som håller
      SIM.laggIn(s, 'fisk', 60, SIM.BYN); // färsk fisk
      const over0 = SIM.ratOverAv(s, ['fisk']), pris0 = SIM.byPaslag(s, 'torrfisk');
      if (resa) s.resMatBehov = [[s.now, 20]]; // en resa som är värd det saknade 20 portioner som håller
      return { over: SIM.ratOverAv(s, ['fisk']), over0, pris: SIM.byPaslag(s, 'torrfisk'), pris0, vill: SIM.resMatVill(s) };
    };
    const med = by(true), utan = by(false);
    // behovet skrivs upp när en resa vägs: en vuxen som vill resa långt i en by utan mat som håller
    const s = SIM.cloneState(s0); for (const k of SIM.FOOD) SIM.addTo(s, k, -Math.floor(SIM.amountOf(s, k))); SIM.laggIn(s, 'fisk', 1, SIM.BYN); // nästan ingen mat alls
    // en vuxen har hört talas om en plats bortom närområdet och vill se den
    const vl = s.varld!, v = SIM.varldMark(s)!, hp = SIM.byPlats(vl, vl.huvud!)!, p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= 20 && SIM.ageOf(q, s.now) < 50)!;
    const q = (vl.platser ?? []).filter(x => (SIM.RESMAL.se.mal as readonly string[]).includes(x.k) && x.k !== 'by').map(x => ({ x, d: SIM.vagDygn(s, hp.y * v.w + hp.x, x.y * v.w + x.x)?.dygn ?? 99 })).filter(x => x.d >= 1.5 && x.d <= 12 && SIM.kannerOrt(s, p, x.x.nr) === undefined).sort((a, b) => a.d - b.d)[0]!.x; // en plats hen inte känner till
    p.lardomar = (p.lardomar ?? []).filter(l => l.k !== 'uppdrag' && l.k !== 'ort');
    SIM.larOrt(s, p, q.nr, SIM.O_RYKTE, 1);
    SIM.resaPlan(s, p, 99, 99); // en fråga skriver inget (steg 16.3.492)
    const fragat = SIM.resMatVill(s);
    SIM.simulera(() => SIM.resaPlan(s, p, 99, 99)); // som i valet: klockan räknar
    const skrivet = SIM.resMatVill(s);
    return [
      [`resan saknade mat som håller: byn vill ha ${med.vill} portioner`, med.vill === 20 && utan.vill === 0],
      [`det råa som finns över för torkningen: ${med.over} med resan mot ${utan.over} utan (${utan.over0} före)`, med.over > utan.over && utan.over === utan.over0],
      [`maten som håller är värd mer (${med.pris.toFixed(2)} mot ${utan.pris.toFixed(2)})`, med.pris > utan.pris + 1e-6],
      [`när byn väger resorna skrivs det som saknas upp (${skrivet} portioner), men inte när någon bara frågar om resan (${fragat})`, skrivet > 0 && fragat === 0],
    ];
  },
};

SCENARIER.radhallbar = {
  text: 'Steg 15.1.95: mat som håller i världens byar. En del av radens mat håller när byn kan torka, röka eller syra, och det är den radens färder packar; en färd lång nog som bara har färsk mat packar det som håller till dagen det äts. Det radens färder saknar blir samma behov som i huvudbyn och lägger mer av radens arbete på maten som håller, i hela portioner',
  kor: () => {
    const x = radFard(testBy(3), { min: 2 })!, { s, vl, r } = x;
    // utan teknikerna blir inget mat som håller; med torkställningen blir en del det
    const prov = (tek: string[], behov: number) => {
      const q = { ...r, tek, tal: { ...r.tal, mat: 300 }, hallbar: undefined, resMat: behov ? [[s.now, behov]] as [number, number][] : undefined };
      for (let n = 0; n < 24 * 30; n++) SIM.radHallbar(vl, q, n, s.now); // tills arbetet nått målet: behovet höjer målet, inte takten (en liten by når det sent)
      return q.hallbar ?? 0;
    };
    const utan = prov([], 0), med = prov(['tork'], 0), behov = prov(['tork'], 100);
    // en färd från en by med bara färsk mat: den packar det som håller, och det som saknas blir radens behov
    const y = radFard(testBy(3), { min: 3 })!; delete y.r.hallbar; delete y.r.resMat; // en färd på några dygn, där färskt kött inte håller hela vägen
    const f2: SIM.RadFard = { id: 99991, fran: y.r.nr, till: y.f.till, g: 'mat', n: 0, t0: y.s.now, t1: y.s.now + SIM.DAY, besked: 'besked', folk: ['D', 'E'] };
    (y.vl.farder ??= []).push(f2); SIM.packaFard(y.s, y.vl, f2);
    const farsk = { ...f2.pack }, saknas = SIM.radResMat(y.r, y.s.now);
    // och från en by med mat som håller: torkat kött
    y.r.hallbar = 100; const f3: SIM.RadFard = { ...f2, id: 99992 }; (y.vl.farder ??= []).push(f3); SIM.packaFard(y.s, y.vl, f3);
    return [
      [`utan torkning, rökning och syrning håller inget (${utan}); med torkställningen ${med} av 300 portioner`, utan === 0 && med > 0 && med <= Math.ceil(300 * SIM.RAD.hallbarDel) && Number.isInteger(med)],
      [`färdernas behov lägger mer av arbetet på maten som håller (${behov} mot ${med})`, behov > med],
      [`en färd utan mat som håller packar färskt kött för de första dagarna (${JSON.stringify(farsk)}), och det som saknas blir radens behov (${saknas})`, (farsk.kott ?? 0) > 0 && !farsk.torrkott && saknas > 0],
      [`med mat som håller packar färden torkat kött (${JSON.stringify(f3.pack)})`, (f3.pack?.torrkott ?? 0) > 0],
    ];
  },
};

SCENARIER.vattenvag = {
  text: 'Steg 15.1.217: vägen går förbi vatten. Vägvalet för alla färder väger lite vatten längs vägen: en ruta långt från vatten väger lite mer, så att vägen hellre går förbi bäckar och sjöar när en sträcka annars blir för torr. Vattnet väger lite mot vägens längd, så omvägarna blir små, och vägens kostnad (restiden) är gångens. En färd utan vattensäck över en torr slätt går en kort omväg förbi en sjö och törstar inte ihjäl, och med en vattensäck går den nästan raka vägen',
  kor: () => {
    const s = SIM.cloneState(testBy(3)), vl = s.varld!, v = SIM.varldMark(s)!, w = v.w;
    // en torr slätt, tolv rutor bred (ett och ett halvt dygns gång), med en liten sjö tre rutor norr om mitten av den raka vägen
    const y0 = Math.floor(v.h / 2), x0 = Math.floor(w / 2) - 6, slatt = SIM.MARK_IDS.indexOf('slatt'), sjo = SIM.MARK_IDS.indexOf('sjo');
    for (let y = y0 - 10; y <= y0 + 10; y++) for (let x = x0 - 4; x <= x0 + 28; x++) { v.mark[y * w + x] = slatt; v.flod[y * w + x] = 0; }
    for (let y = y0 - 4; y <= y0 - 3; y++) for (let x = x0 + 5; x <= x0 + 7; x++) v.mark[y * w + x] = sjo;
    vl.platser = (vl.platser ?? []).filter(p => Math.abs(p.y - y0) > 12 || p.x < x0 - 6 || p.x > x0 + 30); // inga byar eller platser på slätten
    vl.ledVer = (vl.ledVer ?? 0) + 1; vl.vagar = [];
    const a = y0 * w + x0, b = y0 * w + x0 + 12;
    const vag = SIM.billigasteVag(vl, v, a, b, 'fots')!, rak = 12;
    const vd = SIM.vagDygn(s, a, b)!, utanSack = 1 / (SIM.drickPerResenar() * (1 - SIM.TORST.torstig)) + SIM.TORST.tomTim / 24; // det en resenär utan säck klarar utan vatten
    // den raka vägen längs slätten, som vägen gått utan vattnets vikt
    const rakVag = { rutor: Array.from({ length: rak + 1 }, (_, i) => a + i), kostnad: rak };
    const torrRak = (() => { let t = 0, m = 0; for (const i of rakVag.rutor.slice(1)) { const x = i % w, y = Math.floor(i / w); const vid = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => v.mark[(y + dy!) * w + x + dx!] === sjo); t = vid ? 0 : t + 1 / SIM.VARLD.gangPerDygn; m = Math.max(m, t); } return m; })();
    return [
      [`den raka vägen är torr i ${torrRak.toFixed(2)} dygn, mer än en resenär utan säck klarar (${utanSack.toFixed(2)})`, torrRak > utanSack],
      [`vägvalet går förbi sjön: den längsta torra sträckan är ${vd.torr.toFixed(2)} dygn, som en resenär utan säck klarar`, vd.torr < utanSack],
      [`omvägen är liten: ${vag.rutor.length - 1} steg mot ${rak} raka, och restiden är gångens (${vag.kostnad.toFixed(1)} mot ${rakVag.kostnad.toFixed(1)})`, vag.kostnad <= rakVag.kostnad * 1.25 && Math.abs(vd.dygn - vag.kostnad / SIM.VARLD.gangPerDygn) < 0.05],
      [`med en vattensäck räcker vattnet ändå för den nästan raka vägen (${(8 / SIM.drickPerResenar()).toFixed(1)} dygn i säcken)`, 8 / SIM.drickPerResenar() > torrRak],
    ];
  },
};
